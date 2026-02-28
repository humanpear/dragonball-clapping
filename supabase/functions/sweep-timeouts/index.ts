import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { resolveTurn, MAX_WINS } from "../_shared/resolve.ts";

const TURN_GRACE_WINDOW_MS = Number(Deno.env.get("TURN_GRACE_WINDOW_MS") ?? "150");

const getServiceClient = () => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  return createClient(supabaseUrl, serviceKey);
};

Deno.serve(async (_req) => {
  const supabase = getServiceClient();
  const nowMs = Date.now();
  const lockCutoffMs = nowMs - TURN_GRACE_WINDOW_MS;

  const { data: turns } = await supabase
    .from("turns")
    .select("*")
    .eq("status", "input_open")
    .lte("lock_at_ms", lockCutoffMs)
    .limit(50);

  if (!turns || turns.length === 0) {
    return new Response(JSON.stringify({ ok: true, resolved: 0 }), { status: 200 });
  }

  let resolvedCount = 0;

  for (const turn of turns) {
    const { data: matchRow } = await supabase
      .from("matches")
      .select("*")
      .eq("id", turn.match_id)
      .single();
    if (!matchRow) continue;

    const { data: submissions } = await supabase
      .from("submissions")
      .select("*")
      .eq("turn_id", turn.id);

    const playerIds: string[] = matchRow.player_ids ?? [];
    if (playerIds.length < 2) continue;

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
      .eq("id", turn.id);

    if (shouldStartNextTurn) {
      const nextIndex = matchRow.current_turn_index + 1;
      const beatLengthMs = Math.max(1000, 2000 - 50 * nextIndex);
      const nextTurnId = `${matchRow.id}-turn-${nextIndex}`;

      await supabase.from("turns").insert({
        id: nextTurnId,
        room_id: matchRow.room_id,
        match_id: matchRow.id,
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
        .eq("id", matchRow.id);
    } else {
      await supabase
        .from("matches")
        .update({
          status: matchStatus,
          player_states: updatedPlayerStates,
          updated_at_ms: nowMs,
        })
        .eq("id", matchRow.id);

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
          .eq("id", matchRow.room_id);

        await supabase
          .from("room_presence")
          .delete()
          .eq("room_id", matchRow.room_id)
          .eq("match_id", matchRow.id);
      }
    }

    resolvedCount += 1;
  }

  return new Response(JSON.stringify({ ok: true, resolved: resolvedCount }), {
    status: 200,
  });
});
