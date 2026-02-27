import { describe, expect, test } from "vitest";
import { resetMatchForRematch, resetPlayerStateForRematch } from "../index";
import type { Match, PlayerState } from "@dragonball/shared-types";

const basePlayerState = (playerId: string, energy: number, roundWins: number): PlayerState => ({
  playerId,
  energy,
  roundWins,
  lastAction: "attack",
});

const baseMatch = (): Match => ({
  id: "match-1",
  roomId: "room-1",
  status: "match_result",
  playerIds: ["player", "cpu"],
  playerStates: {
    player: basePlayerState("player", 2, 3),
    cpu: basePlayerState("cpu", 1, 1),
  },
  rounds: [
    {
      id: "round-1",
      index: 0,
      status: "completed",
      winnerId: "player",
      turns: [],
    },
  ],
  currentRoundIndex: 0,
  createdAtMs: 1000,
  updatedAtMs: 2000,
});

describe("rematch", () => {
  test("resetPlayerStateForRematch clears energy/wins/lastAction", () => {
    const next = resetPlayerStateForRematch(basePlayerState("player", 2, 3));
    expect(next.energy).toBe(0);
    expect(next.roundWins).toBe(0);
    expect(next.lastAction).toBeUndefined();
  });

  test("resetMatchForRematch resets match data with new id", () => {
    const next = resetMatchForRematch({
      previousMatch: baseMatch(),
      nextMatchId: "match-2",
      nowMs: 3000,
    });

    expect(next.id).toBe("match-2");
    expect(next.status).toBe("preparing");
    expect(next.rounds.length).toBe(0);
    expect(next.currentRoundIndex).toBe(0);
    expect(next.createdAtMs).toBe(3000);
    expect(next.playerStates.player.energy).toBe(0);
    expect(next.playerStates.cpu.energy).toBe(0);
  });
});
