import { describe, expect, test } from "vitest";
import { computeTurnTiming, defaultTimingPolicy } from "../index";

describe("turn lock", () => {
  test("lockAt is at end of beat3 and resolveAt at end of beat4", () => {
    const startsAtMs = 1_000;
    const timing = computeTurnTiming(0, startsAtMs, defaultTimingPolicy);
    const beat = timing.beatLengthMs;

    expect(timing.lockAtMs).toBe(startsAtMs + beat * 3);
    expect(timing.resolveAtMs).toBe(startsAtMs + beat * 4);
  });
});
