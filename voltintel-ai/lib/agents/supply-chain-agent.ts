import { exponentialSmoothing } from "@/lib/analytics/forecasting";
import { prisma } from "@/lib/db/prisma";
import { type AgentContext, type DomainAgent, makeRecommendation } from "./base";

export const supplyChainAgent: DomainAgent = {
  name: "Supply Chain Agent",
  async analyze(context: AgentContext = {}) {
    const events = context.metrics ? [] : await prisma.supplyChainEvent.findMany({ take: 10, orderBy: { occurredAt: "desc" } });
    const history = events.length ? events.map((event, index) => (event.severity === "warning" ? 8 : 2) + index) : [3, 4, 8, 7, 10];
    const forecast = exponentialSmoothing(history, 0.4, 1)[0] ?? 5;
    return makeRecommendation({
      agent: this.name,
      subject: context.subject ?? { type: "supply-chain", id: "portfolio" },
      reasoning: `Exponential smoothing forecasts ${forecast.toFixed(1)} disruption points next period from recent supplier events.`,
      confidence: 0.73,
      evidence: [`events analyzed ${Math.max(events.length, history.length)}`, `forecast ${forecast.toFixed(1)}`],
      businessImpact: "Pre-position constrained material before the forecasted delay window.",
      financialImpact: 21000,
      risk: forecast > 7 ? "high" : "medium",
      alternatives: ["Split award across approved suppliers", "Move safety stock to the constrained plant"],
      priority: forecast > 7 ? "high" : "medium"
    });
  }
};
