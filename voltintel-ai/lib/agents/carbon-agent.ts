import { exponentialSmoothing } from "@/lib/analytics/forecasting";
import { prisma } from "@/lib/db/prisma";
import { type AgentContext, type DomainAgent, makeRecommendation } from "./base";

export const carbonAgent: DomainAgent = {
  name: "Carbon Agent",
  async analyze(context: AgentContext = {}) {
    const records = context.metrics
      ? []
      : await prisma.emissionRecord.findMany({ take: 14, orderBy: { recordedAt: "desc" } });
    const values = records.length ? records.map((record) => record.co2eKg).reverse() : [4200, 4100, 4050, 3900, 3860];
    const forecast = exponentialSmoothing(values, 0.3, 1)[0] ?? 3900;
    return makeRecommendation({
      agent: this.name,
      subject: context.subject ?? { type: "carbon", id: "charging-energy" },
      reasoning: `Smoothed emissions forecast is ${forecast.toFixed(0)} kg CO2e, with charging energy as the largest controllable source.`,
      confidence: 0.75,
      evidence: [`records ${values.length}`, `forecast ${forecast.toFixed(0)} kg CO2e`],
      businessImpact: "Shift flexible charging into cleaner grid windows.",
      financialImpact: 9000,
      carbonImpact: -3200,
      risk: "medium",
      alternatives: ["Retire verified credits for residual scope-2 load", "Reassign routes to depots with lower grid intensity"],
      priority: "medium"
    });
  }
};
