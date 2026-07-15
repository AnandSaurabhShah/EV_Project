import { describe, expect, test } from "vitest";
import { allAgents } from "@/lib/agents/orchestrator";

describe("agents", () => {
  test("every agent returns a valid Recommendation shape", async () => {
    for (const agent of allAgents) {
      const recommendation = await agent.analyze({
        subject: { type: "test", id: agent.name },
        metrics: {
          stateOfHealth: 91,
          temperatureC: 39,
          riskScore: 0.4,
          accumulatedWear: 0.52,
          reliabilityScore: 0.84,
          qualityScore: 0.82,
          costScore: 0.76,
          carbonScore: 0.7,
          speedMultiplier: 1
        },
        evidence: ["unit test evidence"]
      });
      expect(recommendation.agent).toBe(agent.name);
      expect(recommendation.reasoning.length).toBeGreaterThan(0);
      expect(recommendation.evidence.length).toBeGreaterThan(0);
      expect(recommendation.alternatives.length).toBeGreaterThan(0);
      expect(recommendation.confidence).toBeGreaterThanOrEqual(0);
      expect(recommendation.confidence).toBeLessThanOrEqual(1);
    }
  });
});
