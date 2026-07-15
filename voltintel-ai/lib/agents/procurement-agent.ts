import { scoreSupplier, supplierScoreWeights } from "@/lib/analytics/scoring";
import { prisma } from "@/lib/db/prisma";
import { type AgentContext, type DomainAgent, makeRecommendation } from "./base";

export const procurementAgent: DomainAgent = {
  name: "Procurement Agent",
  async analyze(context: AgentContext = {}) {
    const supplier = context.metrics
      ? null
      : await prisma.supplier.findFirst({ orderBy: [{ riskScore: "desc" }, { reliabilityScore: "asc" }] });
    const score = scoreSupplier({
      reliabilityScore: context.metrics?.reliabilityScore ?? supplier?.reliabilityScore ?? 0.78,
      qualityScore: context.metrics?.qualityScore ?? supplier?.qualityScore ?? 0.84,
      costScore: context.metrics?.costScore ?? supplier?.costScore ?? 0.71,
      carbonScore: context.metrics?.carbonScore ?? supplier?.carbonScore ?? 0.69,
      riskScore: context.metrics?.riskScore ?? supplier?.riskScore ?? 0.36
    });
    return makeRecommendation({
      agent: this.name,
      subject: context.subject ?? { type: "supplier", id: supplier?.id ?? "supplier-portfolio" },
      reasoning: `Weighted supplier score is ${(score * 100).toFixed(1)} using reliability ${supplierScoreWeights.reliability}, quality ${supplierScoreWeights.quality}, cost ${supplierScoreWeights.cost}, carbon ${supplierScoreWeights.carbon}, and risk ${supplierScoreWeights.risk}.`,
      confidence: 0.79,
      evidence: [`score ${(score * 100).toFixed(1)}`, `risk ${(context.metrics?.riskScore ?? supplier?.riskScore ?? 0.36).toFixed(2)}`],
      businessImpact: "Use dual sourcing for the next purchase order cycle.",
      financialImpact: 26000,
      carbonImpact: -2100,
      risk: score < 0.68 ? "high" : "medium",
      alternatives: ["Expedite current open order", "Substitute an approved lower-risk material"],
      priority: score < 0.68 ? "high" : "medium"
    });
  }
};
