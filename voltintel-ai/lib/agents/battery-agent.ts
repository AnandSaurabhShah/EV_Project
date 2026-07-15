import { estimateBatteryDegradation } from "@/lib/analytics/battery";
import { prisma } from "@/lib/db/prisma";
import { type AgentContext, type DomainAgent, makeRecommendation } from "./base";

export const batteryAgent: DomainAgent = {
  name: "Battery Agent",
  async analyze(context: AgentContext = {}) {
    const pack = context.metrics
      ? null
      : await prisma.batteryPack.findFirst({ orderBy: [{ stateOfHealth: "asc" }, { temperatureC: "desc" }] });
    const currentSoh = context.metrics?.stateOfHealth ?? pack?.stateOfHealth ?? 91;
    const temperatureC = context.metrics?.temperatureC ?? pack?.temperatureC ?? 38;
    const degradation = estimateBatteryDegradation({
      currentSoh,
      temperatureC,
      depthOfDischarge: context.metrics?.depthOfDischarge ?? 0.62,
      fastChargeShare: context.metrics?.fastChargeShare ?? 0.44,
      cycleCountDelta: context.metrics?.cycleCountDelta ?? 6,
      calendarDays: 7
    });
    return makeRecommendation({
      agent: this.name,
      subject: context.subject ?? { type: "battery-pack", id: pack?.id ?? "demo-pack" },
      reasoning: `Projected SOH decline is ${degradation.totalDecline.toFixed(2)} points; ${degradation.cycleAging.toFixed(2)} comes from cycle aging and ${degradation.calendarAging.toFixed(2)} from calendar aging.`,
      confidence: temperatureC > 42 ? 0.88 : 0.74,
      evidence: [`temperature multiplier ${degradation.temperatureMultiplier.toFixed(2)}`, `current SOH ${currentSoh.toFixed(1)}%`, `next SOH ${degradation.nextSoh.toFixed(1)}%`],
      businessImpact: "Prioritize thermal checks for packs with high fast-charge exposure.",
      financialImpact: 42000,
      carbonImpact: -1600,
      risk: temperatureC > 44 || currentSoh < 84 ? "high" : "medium",
      alternatives: ["Shift fast charging to lower-current depot sessions", "Swap the pack to a lower-duty route"],
      priority: temperatureC > 44 || currentSoh < 84 ? "critical" : "high"
    });
  }
};
