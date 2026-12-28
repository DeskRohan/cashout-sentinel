import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, validateSettings } from "./settings";

describe("validateSettings", () => {
  it("accepts documented default settings", () => {
    expect(validateSettings(DEFAULT_SETTINGS).ok).toBe(true);
  });

  it("rejects invalid threshold order", () => {
    const bad = structuredClone(DEFAULT_SETTINGS);
    bad.bandCutoffs.medium = 75;
    bad.bandCutoffs.high = 70;
    const res = validateSettings(bad);
    expect(res.ok).toBe(false);
    expect(res.error).toContain("low < medium < high < critical");
  });

  it("rejects out-of-range weight", () => {
    const bad = structuredClone(DEFAULT_SETTINGS);
    bad.weights.rapid_layering = 120;
    const res = validateSettings(bad);
    expect(res.ok).toBe(false);
    expect(res.error).toContain("0 and 100");
  });
});
