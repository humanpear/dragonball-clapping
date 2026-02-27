import { describe, expect, test } from "vitest";
import { applyEnergyChange, resolveTurn } from "../index";
import type { PlayerState } from "@dragonball/shared-types";

const baseState = (playerId: string, energy: number): PlayerState => ({
  playerId,
  energy,
  roundWins: 0,
});

describe("energy", () => {
  test("ki increases energy by 1", () => {
    const state = baseState("A", 0);
    const next = applyEnergyChange(state, "ki");
    expect(next.energy).toBe(1);
    expect(next.lastAction).toBe("ki");
  });

  test("energy_blast consumes 2", () => {
    const state = baseState("A", 3);
    const next = applyEnergyChange(state, "energy_blast");
    expect(next.energy).toBe(1);
  });

  test("invalid action handling respects policy", () => {
    const input = {
      playerA: { id: "A", state: baseState("A", 0), action: "attack" as const },
      playerB: { id: "B", state: baseState("B", 0), action: "ki" as const },
    };

    const rejected = resolveTurn({
      ...input,
      invalidActionPolicy: "reject",
    });
    expect(rejected.resolution.status).toBe("invalid_input");
    expect(rejected.resolution.invalidActionsByPlayerId?.A).toBe("attack");
    expect(rejected.nextStates.A.energy).toBe(0);

    const coerced = resolveTurn({
      ...input,
      invalidActionPolicy: "coerce_to_ki",
    });
    expect(coerced.resolution.status).toBe("draw");
    expect(coerced.resolution.invalidActionsByPlayerId?.A).toBe("attack");
    expect(coerced.nextStates.A.energy).toBe(1);
    expect(coerced.nextStates.B.energy).toBe(1);
  });
});
