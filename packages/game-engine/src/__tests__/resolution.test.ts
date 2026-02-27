import { describe, expect, test } from "vitest";
import { resolveActionPair, resolveTurn } from "../index";
import type { PlayerState } from "@dragonball/shared-types";

const baseState = (playerId: string, energy: number): PlayerState => ({
  playerId,
  energy,
  roundWins: 0,
});

describe("resolveActionPair", () => {
  const cases: Array<[string, Parameters<typeof resolveActionPair>, "win" | "draw", "A" | "B" | undefined]> = [
    ["attack vs ki => attack wins", ["attack", "ki"], "win", "A"],
    ["ki vs attack => attack wins", ["ki", "attack"], "win", "B"],
    ["energy_blast vs block => energy_blast wins", ["energy_blast", "block"], "win", "A"],
    ["block vs energy_blast => energy_blast wins", ["block", "energy_blast"], "win", "B"],
    ["teleport vs attack => draw", ["teleport", "attack"], "draw", undefined],
    ["attack vs teleport => draw", ["attack", "teleport"], "draw", undefined],
    ["energy_blast vs teleport => draw", ["energy_blast", "teleport"], "draw", undefined],
    ["ki vs ki => draw", ["ki", "ki"], "draw", undefined],
  ];

  for (const [name, args, outcome, winner] of cases) {
    test(name, () => {
      const result = resolveActionPair(...args);
      expect(result.outcome).toBe(outcome);
      expect(result.winner).toBe(winner);
    });
  }
});

describe("resolveTurn", () => {
  test("timeout defaults to ki and marks timedOutPlayerIds", () => {
    const result = resolveTurn({
      playerA: { id: "A", state: baseState("A", 0), action: undefined },
      playerB: { id: "B", state: baseState("B", 0), action: "ki" },
      invalidActionPolicy: "reject",
    });

    expect(result.resolution.status).toBe("draw");
    expect(result.resolution.timedOutPlayerIds).toEqual(["A"]);
    expect(result.resolution.actions.A).toBe("ki");
    expect(result.nextStates.A.energy).toBe(1);
  });
});
