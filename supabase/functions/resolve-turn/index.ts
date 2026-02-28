import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { resolveTurn, MAX_WINS } from "../_shared/resolve.ts";

const TURN_GRACE_WINDOW_MS = Number(Deno.env.get("TURN_GRACE_WINDOW_MS") ?? "150");

const getServiceClient = () => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  return createClient(supabaseUrl, serviceKey);
};

Deno.serve(async (req) => {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const authHeader = req.headers.get("Authorization") ?? "";
    const cronSecret = Deno.env.get("SUPABASE_CRON_SECRET") ?? "";
    const isCron = req.headers.get("x-cron-secret") === cronSecret;

    let authUserId: string | null = null;
    if (!isCron) {
      const userClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: authData, error: authError } = await userClient.auth.getUser();
      if (authError || !authData.user) {
        return new Response("Unauthorized", { status: 401 });
      }
      authUserId = authData.user.id;
    }

    const { roomId, matchId, turnId } = await req.json();
    if (!roomId || !matchId || !turnId) {
      return new Response("Missing identifiers", { status: 400 });
    }

    const supabase = getServiceClient();

    const { data: turnRow } = await supabase
      .from("turns")
      .select("*")
      .eq("id", turnId)
      .single();
    if (!turnRow || turnRow.status !== "input_open") {
      return new Response("Turn already resolved", { status: 200 });
    }

    const { data: matchRow } = await supabase
      .from("matches")
      .select("*")
      .eq("id", matchId)
      .single();
    if (!matchRow) {
      return new Response("Match not found", { status: 404 });
    }
    if (authUserId && !(matchRow.player_ids ?? []).includes(authUserId)) {
      return new Response("Forbidden", { status: 403 });
    }

    const { data: submissions } = await supabase
      .from("submissions")
      .select("*")
      .eq("turn_id", turnId);

    const playerIds: string[] = matchRow.player_ids ?? [];
    if (playerIds.length < 2) {
      return new Response("Not enough players", { status: 400 });
    }

    const nowMs = Date.now();
    const lockDeadlineMs = Number(turnRow.lock_at_ms) + TURN_GRACE_WINDOW_MS;
    const submissionCount = submissions?.length ?? 0;
    if (submissionCount < 2 && nowMs < lockDeadlineMs) {
      return new Response("Waiting for submissions", { status: 200 });
    }

    const submissionMap: Record<string, any> = {};
    submissions?.forEach((item) => {
      submissionMap[item.player_id] = item;
    });

    const playerAId = playerIds[0];
    const playerBId = playerIds[1];
    const playerStates = matchRow.player_states ?? {};

    const { resolution, nextStates } = resolveTurn(
      {
        id: playerAId,
        state: playerStates[playerAId],
        action: submissionMap[playerAId]?.action,
      },
      {
        id: playerBId,
        state: playerStates[playerBId],
        action: submissionMap[playerBId]?.action,
      }
    );

    let updatedPlayerStates = { ...playerStates, ...nextStates };
    let matchStatus: string = "turn_input_open";
    let shouldStartNextTurn = true;

    if (resolution.status === "win" && resolution.winnerId) {
      const winnerState = updatedPlayerStates[resolution.winnerId];
      updatedPlayerStates = {
        ...updatedPlayerStates,
        [resolution.winnerId]: {
          ...winnerState,
          roundWins: winnerState.roundWins + 1,
        },
      };

      const maxWins = Math.max(
        ...Object.values(updatedPlayerStates).map((state: any) => state.roundWins)
      );

      if (maxWins >= MAX_WINS) {
        matchStatus = "match_result";
        shouldStartNextTurn = false;
      } else {
        matchStatus = "round_result";
        updatedPlayerStates = Object.fromEntries(
          Object.entries(updatedPlayerStates).map(([playerId, state]: any) => [
            playerId,
            { ...state, energy: 0 },
          ])
        );
      }
    }

    await supabase
      .from("turns")
      .update({
        status: "resolved",
        resolution,
        updated_at_ms: nowMs,
      })
      .eq("id", turnId);

    if (shouldStartNextTurn) {
      const nextIndex = matchRow.current_turn_index + 1;
        const timing = {
          beat_length_ms: Math.max(1000, 2000 - 50 * nextIndex),
        };
      const beatLengthMs = timing.beat_length_ms;
      const nextTurnId = `${matchId}-turn-${nextIndex}`;

      await supabase.from("turns").insert({
        id: nextTurnId,
        room_id: roomId,
        match_id: matchId,
        index: nextIndex,
        status: "input_open",
        beat_length_ms: beatLengthMs,
        starts_at_ms: nowMs,
        lock_at_ms: nowMs + beatLengthMs * 3,
        resolve_at_ms: nowMs + beatLengthMs * 4,
        created_at_ms: nowMs,
        updated_at_ms: nowMs,
      });

      await supabase
        .from("matches")
        .update({
          status: "turn_input_open",
          player_states: updatedPlayerStates,
          current_turn_id: nextTurnId,
          current_turn_index: nextIndex,
          updated_at_ms: nowMs,
        })
        .eq("id", matchId);
    } else {
      await supabase
        .from("matches")
        .update({
          status: matchStatus,
          player_states: updatedPlayerStates,
          updated_at_ms: nowMs,
        })
        .eq("id", matchId);

      if (resolution.status === "win" && resolution.winnerId && resolution.loserId) {
        const { data: winnerProfile } = await supabase
          .from("profiles")
          .select("stats_wins")
          .eq("id", resolution.winnerId)
          .single();
        const { data: loserProfile } = await supabase
          .from("profiles")
          .select("stats_losses")
          .eq("id", resolution.loserId)
          .single();

        await supabase
          .from("profiles")
          .update({ stats_wins: (winnerProfile?.stats_wins ?? 0) + 1 })
          .eq("id", resolution.winnerId);
        await supabase
          .from("profiles")
          .update({ stats_losses: (loserProfile?.stats_losses ?? 0) + 1 })
          .eq("id", resolution.loserId);

        await supabase
          .from("rooms")
          .update({
            status: "finished",
            rematch: {
              status: "idle",
              requestedBy: null,
              acceptedBy: [],
              decidedAtMs: nowMs,
            },
            updated_at_ms: nowMs,
          })
          .eq("id", roomId);

        await supabase
          .from("room_presence")
          .delete()
          .eq("room_id", roomId)
          .eq("match_id", matchId);
      }
    }

    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (err) {
    return new Response(String(err), { status: 500 });
  }
});
