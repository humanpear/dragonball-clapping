import type {
  ActionType,
  ClockSyncState,
  Match,
  MatchId,
  Milliseconds,
  PlayerId,
  PlayerState,
  TimingPolicy,
  TurnResolution,
} from "@dragonball/shared-types";

export type ActionOutcome = "win" | "draw";

export interface ActionPairResolution {
  outcome: ActionOutcome;
  winner?: "A" | "B";
}

export type InvalidActionPolicy = "reject" | "coerce_to_ki";

export interface ResolveTurnInput {
  playerA: { id: PlayerId; state: PlayerState; action?: ActionType };
  playerB: { id: PlayerId; state: PlayerState; action?: ActionType };
  invalidActionPolicy: InvalidActionPolicy;
}

export interface ResolveTurnOutput {
  resolution: TurnResolution;
  nextStates: Record<PlayerId, PlayerState>;
}

export const defaultTimingPolicy: TimingPolicy = {
  beatStartMs: 2000,
  beatStepMs: 50,
  beatMinMs: 1000,
  graceWindowMs: 150,
};

export const defaultInvalidActionPolicy: InvalidActionPolicy = "reject";

const ACTION_COST: Record<ActionType, number> = {
  ki: 0,
  attack: 1,
  energy_blast: 2,
  block: 0,
  teleport: 1,
};

const ACTION_GAIN: Record<ActionType, number> = {
  ki: 1,
  attack: 0,
  energy_blast: 0,
  block: 0,
  teleport: 0,
};

export function computeBeatLengthMs(
  turnIndex: number,
  policy: TimingPolicy = defaultTimingPolicy
): Milliseconds {
  const raw = policy.beatStartMs - policy.beatStepMs * turnIndex;
  return Math.max(policy.beatMinMs, raw);
}

export interface TurnTiming {
  beatLengthMs: Milliseconds;
  startsAtMs: Milliseconds;
  lockAtMs: Milliseconds;
  resolveAtMs: Milliseconds;
}

export function computeTurnTiming(
  turnIndex: number,
  startsAtMs: Milliseconds,
  policy: TimingPolicy = defaultTimingPolicy
): TurnTiming {
  const beatLengthMs = computeBeatLengthMs(turnIndex, policy);
  const lockAtMs = startsAtMs + beatLengthMs * 3;
  const resolveAtMs = startsAtMs + beatLengthMs * 4;

  return {
    beatLengthMs,
    startsAtMs,
    lockAtMs,
    resolveAtMs,
  };
}

export function isActionAvailable(
  state: PlayerState,
  action: ActionType
): boolean {
  return state.energy >= ACTION_COST[action];
}

export function applyEnergyChange(
  state: PlayerState,
  action: ActionType
): PlayerState {
  const nextEnergy = Math.max(0, state.energy - ACTION_COST[action]) +
    ACTION_GAIN[action];
  return {
    ...state,
    energy: nextEnergy,
    lastAction: action,
  };
}

export function resolveActionPair(
  a: ActionType,
  b: ActionType
): ActionPairResolution {
  if (a === b) {
    return { outcome: "draw" };
  }

  if (a === "ki" && b === "attack") return { outcome: "win", winner: "B" };
  if (a === "ki" && b === "energy_blast") return { outcome: "win", winner: "B" };
  if (a === "ki" && b === "block") return { outcome: "draw" };
  if (a === "ki" && b === "teleport") return { outcome: "draw" };

  if (a === "attack" && b === "ki") return { outcome: "win", winner: "A" };
  if (a === "attack" && b === "energy_blast") return { outcome: "win", winner: "B" };
  if (a === "attack" && b === "block") return { outcome: "draw" };
  if (a === "attack" && b === "teleport") return { outcome: "draw" };

  if (a === "energy_blast" && b === "ki") return { outcome: "win", winner: "A" };
  if (a === "energy_blast" && b === "attack") return { outcome: "win", winner: "A" };
  if (a === "energy_blast" && b === "block") return { outcome: "win", winner: "A" };
  if (a === "energy_blast" && b === "teleport") return { outcome: "draw" };

  if (a === "block" && b === "ki") return { outcome: "draw" };
  if (a === "block" && b === "attack") return { outcome: "draw" };
  if (a === "block" && b === "energy_blast") return { outcome: "win", winner: "B" };
  if (a === "block" && b === "teleport") return { outcome: "draw" };

  if (a === "teleport" && b === "ki") return { outcome: "draw" };
  if (a === "teleport" && b === "attack") return { outcome: "draw" };
  if (a === "teleport" && b === "energy_blast") return { outcome: "draw" };
  if (a === "teleport" && b === "block") return { outcome: "draw" };

  return { outcome: "draw" };
}

function normalizeAction(
  state: PlayerState,
  action: ActionType | undefined,
  invalidActionPolicy: InvalidActionPolicy
): { action: ActionType; invalid?: ActionType; timedOut?: boolean } {
  if (!action) {
    return { action: "ki", timedOut: true };
  }

  if (isActionAvailable(state, action)) {
    return { action };
  }

  if (invalidActionPolicy === "coerce_to_ki") {
    return { action: "ki", invalid: action };
  }

  return { action, invalid: action };
}

export function resolveTurn(input: ResolveTurnInput): ResolveTurnOutput {
  const a = normalizeAction(
    input.playerA.state,
    input.playerA.action,
    input.invalidActionPolicy
  );
  const b = normalizeAction(
    input.playerB.state,
    input.playerB.action,
    input.invalidActionPolicy
  );

  if (
    input.invalidActionPolicy === "reject" &&
    (a.invalid || b.invalid)
  ) {
    return {
      resolution: {
        status: "invalid_input",
        reason: "invalid_action",
        actions: {
          [input.playerA.id]: a.action,
          [input.playerB.id]: b.action,
        },
        invalidActionsByPlayerId: {
          ...(a.invalid ? { [input.playerA.id]: a.invalid } : {}),
          ...(b.invalid ? { [input.playerB.id]: b.invalid } : {}),
        },
      },
      nextStates: {
        [input.playerA.id]: { ...input.playerA.state },
        [input.playerB.id]: { ...input.playerB.state },
      },
    };
  }

  const pair = resolveActionPair(a.action, b.action);
  const timedOutPlayerIds: PlayerId[] = [];
  if (a.timedOut) timedOutPlayerIds.push(input.playerA.id);
  if (b.timedOut) timedOutPlayerIds.push(input.playerB.id);

  const actionsById: Record<PlayerId, ActionType> = {
    [input.playerA.id]: a.action,
    [input.playerB.id]: b.action,
  };

  let resolution: TurnResolution = {
    status: pair.outcome === "draw" ? "draw" : "win",
    reason: timedOutPlayerIds.length > 0 ? "timeout" : "rule",
    actions: actionsById,
  };

  if (pair.outcome === "win") {
    const winnerId = pair.winner === "A" ? input.playerA.id : input.playerB.id;
    const loserId = pair.winner === "A" ? input.playerB.id : input.playerA.id;
    resolution = {
      ...resolution,
      winnerId,
      loserId,
    };
  }

  if (timedOutPlayerIds.length > 0) {
    resolution.timedOutPlayerIds = timedOutPlayerIds;
  }

  if (a.invalid || b.invalid) {
    resolution.invalidActionsByPlayerId = {
      ...(a.invalid ? { [input.playerA.id]: a.invalid } : {}),
      ...(b.invalid ? { [input.playerB.id]: b.invalid } : {}),
    };
  }

  const nextStates: Record<PlayerId, PlayerState> = {
    [input.playerA.id]: applyEnergyChange(input.playerA.state, a.action),
    [input.playerB.id]: applyEnergyChange(input.playerB.state, b.action),
  };

  return { resolution, nextStates };
}

export function applyClockOffset(
  localTimeMs: Milliseconds,
  sync: ClockSyncState
): Milliseconds {
  return localTimeMs + sync.offsetMs;
}

export function resetPlayerStateForRematch(
  state: PlayerState
): PlayerState {
  return {
    ...state,
    energy: 0,
    roundWins: 0,
    lastAction: undefined,
  };
}

export interface RematchResetInput {
  previousMatch: Match;
  nextMatchId: MatchId;
  nowMs: Milliseconds;
}

export function resetMatchForRematch(
  input: RematchResetInput
): Match {
  const playerStates: Match["playerStates"] = {};
  for (const playerId of input.previousMatch.playerIds) {
    const prev = input.previousMatch.playerStates[playerId];
    playerStates[playerId] = resetPlayerStateForRematch(prev ?? {
      playerId,
      energy: 0,
      roundWins: 0,
    });
  }

  return {
    ...input.previousMatch,
    id: input.nextMatchId,
    status: "preparing",
    rounds: [],
    currentRoundIndex: 0,
    playerStates,
    createdAtMs: input.nowMs,
    updatedAtMs: input.nowMs,
  };
}
