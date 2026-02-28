import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const getServiceClient = () => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  return createClient(supabaseUrl, serviceKey);
};

const DISCONNECT_TIMEOUT_MS = Number(
  Deno.env.get("DISCONNECT_TIMEOUT_MS") ?? "15000"
);

Deno.serve(async (_req) => {
  const supabase = getServiceClient();
  const nowMs = Date.now();

  const { data: matches } = await supabase
    .from("matches")
    .select("*")
    .in("status", ["turn_input_open", "round_result"])
    .limit(100);

  if (!matches || matches.length === 0) {
    return new Response(
      JSON.stringify({ ok: true, monitored: 0, singleDisconnected: 0, doubleDisconnected: 0 }),
      { status: 200 }
    );
  }

  let monitored = 0;
  let singleDisconnected = 0;
  let doubleDisconnected = 0;

  for (const matchRow of matches) {
    const playerIds: string[] = matchRow.player_ids ?? [];
    if (playerIds.length < 2) continue;

    const { data: presences } = await supabase
      .from("room_presence")
      .select("*")
      .eq("match_id", matchRow.id);

    const lastSeenByPlayerId: Record<string, number> = {};
    (presences ?? []).forEach((item) => {
      lastSeenByPlayerId[item.player_id] = item.last_seen_at_ms;
    });

    const disconnected = playerIds.filter((playerId) => {
      const lastSeenAtMs = lastSeenByPlayerId[playerId];
      if (typeof lastSeenAtMs === "number") {
        return nowMs - lastSeenAtMs > DISCONNECT_TIMEOUT_MS;
      }
      return nowMs - (matchRow.created_at_ms ?? nowMs) > DISCONNECT_TIMEOUT_MS;
    });

    monitored += 1;
    if (disconnected.length === 1) {
      singleDisconnected += 1;
      continue;
    }
    if (disconnected.length >= 2) {
      doubleDisconnected += 1;
      continue;
    }
  }

  // TODO: disconnected 처리 정책 확정 전까지는 모니터링만 수행한다.
  // TODO: 양쪽 동시 disconnect(disconnected.length >= 2) 처리 규칙 확정 필요.
  return new Response(
    JSON.stringify({
      ok: true,
      monitored,
      singleDisconnected,
      doubleDisconnected,
      policy: "monitor_only",
    }),
    { status: 200 }
  );
});
