import { prisma } from "@/lib/db/prisma";
import { type AgentContext, type DomainAgent, makeRecommendation } from "./base";

export const fleetAgent: DomainAgent = {
  name: "Fleet Agent",
  async analyze(context: AgentContext = {}) {
    const summary = context.metrics
      ? null
      : await prisma.vehicle.aggregate({ _avg: { riskScore: true, stateOfCharge: true }, _count: true });
    const risk = context.metrics?.riskScore ?? summary?._avg.riskScore ?? 0.34;
    const soc = context.metrics?.stateOfCharge ?? summary?._avg.stateOfCharge ?? 71;
    return makeRecommendation({
      agent: this.name,
      subject: context.subject ?? { type: "fleet", id: "all" },
      reasoning: `Average fleet risk is ${(risk * 100).toFixed(1)}% and average SOC is ${soc.toFixed(1)}%, so dispatch should protect low-SOC routes first.`,
      confidence: 0.78,
      evidence: [`vehicle count ${summary?._count ?? 150}`, `average SOC ${soc.toFixed(1)}%`],
      businessImpact: "Improve on-time completion by rebalancing route assignments.",
      financialImpact: 15000,
      risk: risk > 0.55 ? "high" : "medium",
      alternatives: ["Reserve vehicles above 70% SOC for long routes", "Move lower-SOC vehicles into short urban loops"],
      priority: risk > 0.55 ? "high" : "medium"
    });
  }
};
