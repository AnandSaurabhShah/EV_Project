import { describe, expect, test } from "vitest";
import { estimateBatteryDegradation } from "@/lib/analytics/battery";
import { calculateCpk } from "@/lib/analytics/spc";
import { scoreSupplier } from "@/lib/analytics/scoring";
import { weibullSurvival } from "@/lib/analytics/survival";

describe("analytics primitives", () => {
  test("battery degradation is monotonic under repeated identical inputs", () => {
    let soh = 96;
    for (let index = 0; index < 12; index += 1) {
      const next = estimateBatteryDegradation({
        currentSoh: soh,
        temperatureC: 38,
        depthOfDischarge: 0.65,
        fastChargeShare: 0.4,
        cycleCountDelta: 4,
        calendarDays: 1
      });
      expect(next.nextSoh).toBeLessThan(soh);
      soh = next.nextSoh;
    }
  });

  test("Weibull survival declines as accumulated wear rises", () => {
    const fresh = weibullSurvival({ accumulatedWear: 0.2 });
    const worn = weibullSurvival({ accumulatedWear: 0.8 });
    expect(worn.survival).toBeLessThan(fresh.survival);
    expect(worn.hazardRate).toBeGreaterThan(fresh.hazardRate);
  });

  test("SPC Cpk calculation is deterministic", () => {
    expect(calculateCpk(50, 1, 47, 53)).toBeCloseTo(1);
  });

  test("weighted supplier scorer is deterministic", () => {
    const score = scoreSupplier({
      reliabilityScore: 0.9,
      qualityScore: 0.8,
      costScore: 0.7,
      carbonScore: 0.6,
      riskScore: 0.2
    });
    expect(score).toBeCloseTo(0.78);
  });
});
