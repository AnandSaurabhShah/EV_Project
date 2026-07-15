import { weibullSurvival } from "@/lib/analytics/survival";
import { prisma } from "@/lib/db/prisma";
import { type AgentContext, type DomainAgent, makeRecommendation } from "./base";

export const maintenanceAgent: DomainAgent = {
  name: "Maintenance Agent",
  async analyze(context: AgentContext = {}) {
    const prediction = context.metrics
      ? null
      : await prisma.failurePrediction.findFirst({ orderBy: [{ probability: "desc" }, { recordedAt: "desc" }] });
    const wear = context.metrics?.accumulatedWear ?? prediction?.probability ?? 0.58;
    const survival = weibullSurvival({ accumulatedWear: wear });
    return makeRecommendation({
      agent: this.name,
      subject: context.subject ?? { type: "vehicle", id: prediction?.vehicleId ?? "demo-vehicle" },
      reasoning: `Weibull survival is ${(survival.survival * 100).toFixed(1)}% with remaining useful life near ${survival.remainingUsefulLifeDays} days.`,
      confidence: prediction?.confidence ?? 0.8,
      evidence: [`hazard rate ${survival.hazardRate.toFixed(3)}`, `wear input ${wear.toFixed(2)}`],
      businessImpact: "Schedule service before the predicted hazard window intersects route commitments.",
      financialImpact: 18000,
      risk: wear > 0.7 ? "high" : "medium",
      alternatives: ["Reduce duty cycle until the next workshop slot", "Swap in a spare vehicle for high-load routes"],
      priority: wear > 0.7 ? "critical" : "high"
    });
  }
};
