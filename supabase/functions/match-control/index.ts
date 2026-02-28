import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { MAX_WINS } from "../_shared/resolve.ts";

type MatchControlAction = "forfeit" | "request_rematch";

const getServiceClient = () => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  return createClient(supabaseUrl, serviceKey);
};

const updateProfileStatsForFinish = async (
  supabase: ReturnType<typeof getServiceClient>,
  winnerId: string,
  loserId: string
) => {
  const { data: winnerProfile } = await supabase
    .from("profiles")
    .select("stats_wins")
    .eq("id", winnerId)
    .single();
  const { data: loserProfile } = await supabase
    .from("profiles")
    .select("stats_losses")
    .eq("id", loserId)
    .single();

  await supabase
    .from("profiles")
    .update({ stats_wins: (winnerProfile?.stats_wins ?? 0) + 1 })
    .eq("id", winnerId);
  await supabase
    .from("profiles")
    .update({ stats_losses: (loserProfile?.stats_losses ?? 0) + 1 })
    .eq("id", loserId);
};

Deno.serve(async (req) => {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const authHeader = req.headers.get("Authorization") ?? "";
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) {
      return new Response("Unauthorized", { status: 401 });
    }

    const authUserId = authData.user.id;
    const { action, roomId, matchId } = await req.json();
    if (!action || !roomId || !matchId) {
      return new Response("Missing identifiers", { status: 400 });
    }
    if (action !== "forfeit" && action !== "request_rematch") {
      return new Response("Invalid action", { status: 400 });
    }

    const supabase = getServiceClient();

    const { data: roomRow } = await supabase
      .from("rooms")
      .select("*")
      .eq("id", roomId)
      .single();
    if (!roomRow) {
      return new Response("Room not found", { status: 404 });
    }

    const { data: matchRow } = await supabase
      .from("matches")
      .select("*")
      .eq("id", matchId)
      .single();
    if (!matchRow) {
      return new Response("Match not found", { status: 404 });
    }

    const playerIds: string[] = matchRow.player_ids ?? [];
    if (!playerIds.includes(authUserId)) {
      return new Response("Forbidden", { status: 403 });
    }
    if (playerIds.length < 2) {
      return new Response("Not enough players", { status: 400 });
    }

    const opponentId = playerIds.find((id) => id !== authUserId);
    if (!opponentId) {
      return new Response("Opponent missing", { status: 400 });
    }

    if ((action as MatchControlAction) === "forfeit") {
      if (matchRow.status === "match_result") {
        return new Response(JSON.stringify({ ok: true, status: "already_finished" }), {
          status: 200,
        });
      }

      const nowMs = Date.now();
      const nextStates = { ...(matchRow.player_states ?? {}) };
      const winnerState = nextStates[opponentId] ?? {
        playerId: opponentId,
        energy: 0,
        roundWins: 0,
      };
      nextStates[opponentId] = { ...winnerState, roundWins: MAX_WINS };

      await supabase
        .from("matches")
        .update({
          status: "match_result",
          player_states: nextStates,
          updated_at_ms: nowMs,
        })
        .eq("id", matchId);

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

      await updateProfileStatsForFinish(supabase, opponentId, authUserId);

      return new Response(
        JSON.stringify({
          ok: true,
          status: "match_result",
          winnerId: opponentId,
          loserId: authUserId,
          reason: "forfeit",
        }),
        { status: 200 }
      );
    }

    if (matchRow.status !== "match_result") {
      return new Response("Rematch allowed only after match result", { status: 400 });
    }

    const { data: rematchResult, error: rematchError } = await supabase.rpc(
      "request_rematch",
      {
        room_id_input: roomId,
        match_id_input: matchId,
        player_id_input: authUserId,
      }
    );
    if (rematchError) {
      return new Response(rematchError.message, { status: 400 });
    }

    return new Response(JSON.stringify(rematchResult ?? { ok: false }), { status: 200 });
  } catch (err) {
    return new Response(String(err), { status: 500 });
  }
});
