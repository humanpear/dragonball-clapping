"use client";

import type {
  ActionType,
  MatchDoc,
  PlayerState,
  RematchState,
  Room,
  TurnDoc,
  TurnSubmissionDoc,
} from "@dragonball/shared-types";
import { computeTurnTiming, defaultTimingPolicy } from "@dragonball/game-engine";
import { getSupabaseClient, isSupabaseConfigured } from "./supabaseClient";

const CODE_LENGTH = 6;
const MAX_ATTEMPTS = 5;

type RoomRow = {
  id: string;
  code: string;
  status: Room["status"];
  host_id: string;
  player_ids: string[] | null;
  current_match_id: string | null;
  rematch: unknown;
  created_at_ms: number;
  updated_at_ms: number;
};

type MatchRow = {
  id: string;
  room_id: string;
  status: MatchDoc["status"];
  player_ids: string[] | null;
  current_turn_id: string | null;
  current_turn_index: number | null;
  player_states: Record<string, PlayerState> | null;
  created_at_ms: number;
  updated_at_ms: number;
};

type TurnRow = {
  id: string;
  index: number;
  status: TurnDoc["status"];
  beat_length_ms: number;
  starts_at_ms: number;
  lock_at_ms: number;
  resolve_at_ms: number;
  created_at_ms: number;
  updated_at_ms: number;
  resolution: TurnDoc["resolution"] | null;
};

const makeCode = () => {
  const max = 10 ** CODE_LENGTH;
  return String(Math.floor(Math.random() * max)).padStart(CODE_LENGTH, "0");
};

const parseRematchState = (value: unknown): RematchState | undefined => {
  if (!value || typeof value !== "object") {
    return undefined;
  }
  const rematch = value as Record<string, unknown>;
  const acceptedBy = Array.isArray(rematch.acceptedBy)
    ? rematch.acceptedBy.filter((item): item is string => typeof item === "string")
    : [];
  const status = rematch.status;
  if (
    status !== "idle" &&
    status !== "pending" &&
    status !== "accepted" &&
    status !== "declined"
  ) {
    return undefined;
  }

  return {
    status,
    requestedBy: typeof rematch.requestedBy === "string" ? rematch.requestedBy : undefined,
    acceptedBy,
    decidedAtMs: typeof rematch.decidedAtMs === "number" ? rematch.decidedAtMs : undefined,
  };
};

const toRoom = (row: RoomRow): Room => ({
  id: row.id,
  code: row.code,
  status: row.status,
  hostId: row.host_id,
  playerIds: row.player_ids ?? [],
  currentMatchId: row.current_match_id ?? undefined,
  rematch: parseRematchState(row.rematch),
  createdAtMs: row.created_at_ms,
  updatedAtMs: row.updated_at_ms,
});

const toMatch = (row: MatchRow): MatchDoc => ({
  id: row.id,
  roomId: row.room_id,
  status: row.status,
  playerIds: row.player_ids ?? [],
  currentTurnId: row.current_turn_id ?? undefined,
  currentTurnIndex: row.current_turn_index ?? 0,
  playerStates: row.player_states ?? {},
  createdAtMs: row.created_at_ms,
  updatedAtMs: row.updated_at_ms,
});

const toTurn = (row: TurnRow): TurnDoc => ({
  id: row.id,
  index: row.index,
  status: row.status,
  beatLengthMs: row.beat_length_ms,
  startsAtMs: row.starts_at_ms,
  lockAtMs: row.lock_at_ms,
  resolveAtMs: row.resolve_at_ms,
  createdAtMs: row.created_at_ms,
  updatedAtMs: row.updated_at_ms,
  resolution: row.resolution ?? undefined,
});

export async function createRoom(hostId: string): Promise<Room> {
  if (!isSupabaseConfigured) {
    throw new Error("Supabase 환경 변수가 설정되지 않았습니다.");
  }
  const supabase = getSupabaseClient();
  let attempt = 0;

  while (attempt < MAX_ATTEMPTS) {
    const code = makeCode();
    const nowMs = Date.now();
    const { data, error } = await supabase
      .from("rooms")
      .insert({
        id: code,
        code,
        status: "waiting",
        host_id: hostId,
        player_ids: [hostId],
        created_at_ms: nowMs,
        updated_at_ms: nowMs,
      })
      .select("*")
      .single();

    if (!error && data) {
      return toRoom(data as RoomRow);
    }

    attempt += 1;
  }

  throw new Error("방 코드 생성에 실패했습니다. 다시 시도해주세요.");
}

export async function quickMatch(playerId: string): Promise<Room> {
  if (!isSupabaseConfigured) {
    throw new Error("Supabase 환경 변수가 설정되지 않았습니다.");
  }
  const supabase = getSupabaseClient();
  const { data } = await supabase
    .from("rooms")
    .select("*")
    .eq("status", "waiting")
    .limit(1);

  if (data && data.length > 0) {
    const room = toRoom(data[0]);
    if (room.playerIds.length < 2) {
      return joinRoom(room.code, playerId);
    }
  }

  return createRoom(playerId);
}

export async function joinRoom(code: string, playerId: string): Promise<Room> {
  if (!isSupabaseConfigured) {
    throw new Error("Supabase 환경 변수가 설정되지 않았습니다.");
  }
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .rpc("join_room", { room_code: code, player_id: playerId })
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "방 참여 실패");
  }

  return toRoom(data as RoomRow);
}

export function subscribeRoom(
  code: string,
  onChange: (room: Room | null) => void
) {
  if (!isSupabaseConfigured) {
    onChange(null);
    return () => undefined;
  }
  const supabase = getSupabaseClient();
  const channel = supabase
    .channel(`room-${code}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "rooms", filter: `code=eq.${code}` },
      (payload) => {
        onChange(payload.new ? toRoom(payload.new as RoomRow) : null);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export async function createMatch(
  roomCode: string,
  playerIds: string[]
): Promise<{ match: MatchDoc; turn: TurnDoc }> {
  if (!isSupabaseConfigured) {
    throw new Error("Supabase 환경 변수가 설정되지 않았습니다.");
  }
  const supabase = getSupabaseClient();
  const matchId = `match-${Date.now()}`;
  const nowMs = Date.now();
  const timing = computeTurnTiming(0, nowMs, defaultTimingPolicy);
  const turnId = `${matchId}-turn-0`;

  const matchPayload = {
    id: matchId,
    room_id: roomCode,
    status: "turn_input_open",
    player_ids: playerIds,
    current_turn_id: turnId,
    current_turn_index: 0,
    player_states: Object.fromEntries(
      playerIds.map((playerId) => [
        playerId,
        { playerId, energy: 0, roundWins: 0 },
      ])
    ),
    created_at_ms: nowMs,
    updated_at_ms: nowMs,
  };

  const turnPayload = {
    id: turnId,
    room_id: roomCode,
    match_id: matchId,
    index: 0,
    status: "input_open",
    beat_length_ms: timing.beatLengthMs,
    starts_at_ms: timing.startsAtMs,
    lock_at_ms: timing.lockAtMs,
    resolve_at_ms: timing.resolveAtMs,
    created_at_ms: nowMs,
    updated_at_ms: nowMs,
  };

  const { data: matchRow, error: matchError } = await supabase
    .from("matches")
    .insert(matchPayload)
    .select("*")
    .single();

  if (matchError || !matchRow) {
    throw new Error(matchError?.message ?? "매치 생성 실패");
  }

  const { data: turnRow, error: turnError } = await supabase
    .from("turns")
    .insert(turnPayload)
    .select("*")
    .single();

  if (turnError || !turnRow) {
    throw new Error(turnError?.message ?? "턴 생성 실패");
  }

  await supabase
    .from("rooms")
    .update({ status: "in_match", current_match_id: matchId, updated_at_ms: nowMs })
    .eq("code", roomCode);

  return { match: toMatch(matchRow as MatchRow), turn: toTurn(turnRow as TurnRow) };
}

export function subscribeMatch(
  roomCode: string,
  matchId: string,
  onChange: (match: MatchDoc | null) => void
) {
  if (!isSupabaseConfigured) {
    onChange(null);
    return () => undefined;
  }
  const supabase = getSupabaseClient();
  const channel = supabase
    .channel(`match-${matchId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "matches", filter: `id=eq.${matchId}` },
      (payload) => {
        onChange(payload.new ? toMatch(payload.new as MatchRow) : null);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export function subscribeTurn(
  roomCode: string,
  matchId: string,
  turnId: string,
  onChange: (turn: TurnDoc | null) => void
) {
  if (!isSupabaseConfigured) {
    onChange(null);
    return () => undefined;
  }
  const supabase = getSupabaseClient();
  const channel = supabase
    .channel(`turn-${turnId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "turns", filter: `id=eq.${turnId}` },
      (payload) => {
        onChange(payload.new ? toTurn(payload.new as TurnRow) : null);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export function subscribeSubmissions(
  roomCode: string,
  matchId: string,
  turnId: string,
  onChange: (submissions: TurnSubmissionDoc[]) => void
) {
  if (!isSupabaseConfigured) {
    onChange([]);
    return () => undefined;
  }
  const supabase = getSupabaseClient();
  const channel = supabase
    .channel(`submissions-${turnId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "submissions", filter: `turn_id=eq.${turnId}` },
      async () => {
        const { data } = await supabase
          .from("submissions")
          .select("*")
          .eq("turn_id", turnId);
        onChange((data ?? []) as TurnSubmissionDoc[]);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export async function submitTurnAction(
  roomCode: string,
  matchId: string,
  turnId: string,
  submission: Pick<TurnSubmissionDoc, "playerId" | "action">
    & Partial<Pick<TurnSubmissionDoc, "submittedAtMs" | "clientTimeMs">>
): Promise<void> {
  if (!isSupabaseConfigured) {
    throw new Error("Supabase 환경 변수가 설정되지 않았습니다.");
  }
  const supabase = getSupabaseClient();
  const submittedAtMs = submission.submittedAtMs ?? Date.now();
  const clientTimeMs = submission.clientTimeMs ?? submittedAtMs;
  const { error } = await supabase
    .from("submissions")
    .upsert(
      {
        room_id: roomCode,
        match_id: matchId,
        turn_id: turnId,
        player_id: submission.playerId,
        action: submission.action as ActionType,
        submitted_at_ms: submittedAtMs,
        client_time_ms: clientTimeMs,
      },
      { onConflict: "room_id,match_id,turn_id,player_id" }
    );

  if (error) {
    throw new Error(error.message);
  }

  const { error: invokeError } = await supabase.functions.invoke("resolve-turn", {
    body: { roomId: roomCode, matchId, turnId },
  });
  if (invokeError) {
    throw new Error(invokeError.message);
  }
}

type MatchControlResponse = {
  ok: boolean;
  status: string;
  nextMatchId?: string;
  winnerId?: string;
  loserId?: string;
};

async function callMatchControl(
  action: "forfeit" | "request_rematch",
  roomId: string,
  matchId: string
): Promise<MatchControlResponse> {
  if (!isSupabaseConfigured) {
    throw new Error("Supabase 환경 변수가 설정되지 않았습니다.");
  }
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.functions.invoke("match-control", {
    body: { action, roomId, matchId },
  });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? { ok: false, status: "unknown_error" }) as MatchControlResponse;
}

export async function forfeitMatch(
  roomId: string,
  matchId: string
): Promise<MatchControlResponse> {
  return callMatchControl("forfeit", roomId, matchId);
}

export async function requestRematch(
  roomId: string,
  matchId: string
): Promise<MatchControlResponse> {
  return callMatchControl("request_rematch", roomId, matchId);
}
