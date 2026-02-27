type ActionType = "ki" | "attack" | "energy_blast" | "block" | "teleport";
type PlayerState = {
  playerId: string;
  energy: number;
  roundWins: number;
  lastAction?: ActionType;
};
type TurnResolution = {
  status: "resolved" | "draw" | "win" | "invalid_input";
  winnerId?: string;
  loserId?: string;
  reason?: "rule" | "timeout" | "invalid_action";
  actions: Record<string, ActionType>;
  timedOutPlayerIds?: string[];
  invalidActionsByPlayerId?: Partial<Record<string, ActionType>>;
};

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

const MAX_ROUND_WINS = 3;

const resolveActionPair = (a: ActionType, b: ActionType) => {
  if (a === b) return { outcome: "draw" as const };
  if (a === "ki" && b === "attack") return { outcome: "win" as const, winner: "B" as const };
  if (a === "ki" && b === "energy_blast") return { outcome: "win" as const, winner: "B" as const };
  if (a === "ki" && b === "block") return { outcome: "draw" as const };
  if (a === "ki" && b === "teleport") return { outcome: "draw" as const };

  if (a === "attack" && b === "ki") return { outcome: "win" as const, winner: "A" as const };
  if (a === "attack" && b === "energy_blast") return { outcome: "win" as const, winner: "B" as const };
  if (a === "attack" && b === "block") return { outcome: "draw" as const };
  if (a === "attack" && b === "teleport") return { outcome: "draw" as const };

  if (a === "energy_blast" && b === "ki") return { outcome: "win" as const, winner: "A" as const };
  if (a === "energy_blast" && b === "attack") return { outcome: "win" as const, winner: "A" as const };
  if (a === "energy_blast" && b === "block") return { outcome: "win" as const, winner: "A" as const };
  if (a === "energy_blast" && b === "teleport") return { outcome: "draw" as const };

  if (a === "block" && b === "ki") return { outcome: "draw" as const };
  if (a === "block" && b === "attack") return { outcome: "draw" as const };
  if (a === "block" && b === "energy_blast") return { outcome: "win" as const, winner: "B" as const };
  if (a === "block" && b === "teleport") return { outcome: "draw" as const };

  if (a === "teleport" && b === "ki") return { outcome: "draw" as const };
  if (a === "teleport" && b === "attack") return { outcome: "draw" as const };
  if (a === "teleport" && b === "energy_blast") return { outcome: "draw" as const };
  if (a === "teleport" && b === "block") return { outcome: "draw" as const };

  return { outcome: "draw" as const };
};

const isActionAvailable = (state: PlayerState, action: ActionType) =>
  state.energy >= ACTION_COST[action];

const applyEnergyChange = (state: PlayerState, action: ActionType): PlayerState => ({
  ...state,
  energy: Math.max(0, state.energy - ACTION_COST[action]) + ACTION_GAIN[action],
  lastAction: action,
});

const normalizeAction = (
  state: PlayerState,
  action: ActionType | undefined
) => {
  if (!action) {
    return { action: "ki" as const, timedOut: true };
  }
  if (isActionAvailable(state, action)) {
    return { action };
  }
  return { action, invalid: action };
};

export const resolveTurn = (
  playerA: { id: string; state: PlayerState; action?: ActionType },
  playerB: { id: string; state: PlayerState; action?: ActionType }
): { resolution: TurnResolution; nextStates: Record<string, PlayerState> } => {
  const a = normalizeAction(playerA.state, playerA.action);
  const b = normalizeAction(playerB.state, playerB.action);

  if (a.invalid || b.invalid) {
    return {
      resolution: {
        status: "invalid_input",
        reason: "invalid_action",
        actions: { [playerA.id]: a.action, [playerB.id]: b.action },
        invalidActionsByPlayerId: {
          ...(a.invalid ? { [playerA.id]: a.invalid } : {}),
          ...(b.invalid ? { [playerB.id]: b.invalid } : {}),
        },
      },
      nextStates: {
        [playerA.id]: { ...playerA.state },
        [playerB.id]: { ...playerB.state },
      },
    };
  }

  const pair = resolveActionPair(a.action, b.action);
  const timedOutPlayerIds: string[] = [];
  if ((a as any).timedOut) timedOutPlayerIds.push(playerA.id);
  if ((b as any).timedOut) timedOutPlayerIds.push(playerB.id);

  let resolution: TurnResolution = {
    status: pair.outcome === "draw" ? "draw" : "win",
    reason: timedOutPlayerIds.length > 0 ? "timeout" : "rule",
    actions: {
      [playerA.id]: a.action,
      [playerB.id]: b.action,
    },
  };

  if (pair.outcome === "win") {
    const winnerId = pair.winner === "A" ? playerA.id : playerB.id;
    const loserId = pair.winner === "A" ? playerB.id : playerA.id;
    resolution = { ...resolution, winnerId, loserId };
  }

  if (timedOutPlayerIds.length > 0) {
    resolution.timedOutPlayerIds = timedOutPlayerIds;
  }

  const nextStates = {
    [playerA.id]: applyEnergyChange(playerA.state, a.action),
    [playerB.id]: applyEnergyChange(playerB.state, b.action),
  };

  return { resolution, nextStates };
};

export const MAX_WINS = MAX_ROUND_WINS;
