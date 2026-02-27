import { describe, expect, test } from "vitest";
import { computeBeatLengthMs, defaultTimingPolicy } from "../index";

describe("timing", () => {
  test("beat length decreases per turn and clamps to minimum", () => {
    const first = computeBeatLengthMs(0, defaultTimingPolicy);
    const later = computeBeatLengthMs(5, defaultTimingPolicy);
    expect(later).toBeLessThan(first);

    const beyondMin = computeBeatLengthMs(100, defaultTimingPolicy);
    expect(beyondMin).toBe(defaultTimingPolicy.beatMinMs);
  });
});
