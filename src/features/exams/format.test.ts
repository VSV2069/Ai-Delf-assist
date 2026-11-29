import { describe, expect, it } from "vitest";

import { formatMinuteRange, formatMinutes } from "./format";

describe("exam time formatting", () => {
  it("formats minutes and ranges", () => {
    expect(formatMinutes(2)).toBe("2 min");
    expect(formatMinutes(1.5)).toBe("1 min 30");
    expect(formatMinutes(0.5)).toBe("30 s");
    expect(formatMinuteRange({ min: 5, max: 7 })).toBe("5–7 min");
    expect(formatMinuteRange({ min: 2, max: 2 })).toBe("≈ 2 min");
    expect(formatMinuteRange({ min: 1, max: 1.5 })).toBe("1 min – 1 min 30");
  });
});
