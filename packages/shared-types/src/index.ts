export type Id = string;
export type Milliseconds = number;

export type PlayerId = Id;
export type RoomId = Id;
export type MatchId = Id;
export type RoundId = Id;
export type TurnId = Id;

export type ActionType =
  | "ki"
  | "attack"
  | "energy_blast"
  | "block"
  | "teleport";

export type RoomStatus =
  | "idle"
  | "waiting"
  | "ready"
  | "in_match"
  | "finished"
  | "closed";

export type MatchStatus =
  | "preparing"
  | "turn_input_open"
  | "turn_locked"
  | "resolving"
  | "round_result"
  | "match_result"
  | "rematch_waiting";

export type RoundStatus = "in_progress" | "completed";
export type TurnStatus = "input_open" | "locked" | "resolving" | "resolved";

export type RematchStatus = "idle" | "pending" | "accepted" | "declined";

export interface UserProfile {
  uid: PlayerId;
  nickname: string;
  photoURL?: string;
  lastSeenAtMs: Milliseconds;
  stats: {
    wins: number;
    losses: number;
  };
}

export interface PlayerState {
  playerId: PlayerId;
  energy: number;
  roundWins: number;
  lastAction?: ActionType;
  isConnected?: boolean;
}

export interface ActionSubmission {
  playerId: PlayerId;
  action: ActionType;
  submittedAtMs: Milliseconds;
  clientTimeMs?: Milliseconds;
}

export interface TurnResolution {
  status: "resolved" | "draw" | "win" | "invalid_input";
  winnerId?: PlayerId;
  loserId?: PlayerId;
  reason?: "rule" | "timeout" | "invalid_action";
  actions: Record<PlayerId, ActionType>;
  timedOutPlayerIds?: PlayerId[];
  invalidActionsByPlayerId?: Partial<Record<PlayerId, ActionType>>;
}

export interface Turn {
  id: TurnId;
  index: number;
  beatLengthMs: Milliseconds;
  startsAtMs: Milliseconds;
  lockAtMs: Milliseconds;
  resolveAtMs: Milliseconds;
  status: TurnStatus;
  submissions: ActionSubmission[];
  resolution?: TurnResolution;
}

export interface Round {
  id: RoundId;
  index: number;
  status: RoundStatus;
  winnerId?: PlayerId;
  turns: Turn[];
}

export interface Match {
  id: MatchId;
  roomId: RoomId;
  status: MatchStatus;
  playerIds: PlayerId[];
  playerStates: Record<PlayerId, PlayerState>;
  rounds: Round[];
  currentRoundIndex: number;
  createdAtMs: Milliseconds;
  updatedAtMs: Milliseconds;
}

export interface MatchResult {
  matchId: MatchId;
  winnerId: PlayerId;
  loserId: PlayerId;
  endedAtMs: Milliseconds;
  reason: "score" | "forfeit" | "disconnect";
}

export interface RematchState {
  status: RematchStatus;
  requestedBy?: PlayerId;
  acceptedBy?: PlayerId[];
  decidedAtMs?: Milliseconds;
}

export interface Room {
  id: RoomId;
  code: string;
  status: RoomStatus;
  hostId: PlayerId;
  playerIds: PlayerId[];
  currentMatchId?: MatchId;
  createdAtMs: Milliseconds;
  updatedAtMs: Milliseconds;
  rematch?: RematchState;
}

export interface TimingPolicy {
  beatStartMs: Milliseconds;
  beatStepMs: Milliseconds;
  beatMinMs: Milliseconds;
  graceWindowMs: Milliseconds;
}

export interface ClockSyncState {
  // serverTimeMs ~= localTimeMs + offsetMs
  offsetMs: Milliseconds;
  measuredAtMs: Milliseconds;
}

export interface MatchDoc {
  id: MatchId;
  roomId: RoomId;
  status: MatchStatus;
  playerIds: PlayerId[];
  currentTurnId?: TurnId;
  currentTurnIndex: number;
  playerStates: Record<PlayerId, PlayerState>;
  createdAtMs: Milliseconds;
  updatedAtMs: Milliseconds;
}

export interface TurnDoc {
  id: TurnId;
  index: number;
  status: TurnStatus;
  beatLengthMs: Milliseconds;
  startsAtMs: Milliseconds;
  lockAtMs: Milliseconds;
  resolveAtMs: Milliseconds;
  createdAtMs: Milliseconds;
  updatedAtMs: Milliseconds;
  resolution?: TurnResolution;
}

export type TurnSubmissionDoc = ActionSubmission;
