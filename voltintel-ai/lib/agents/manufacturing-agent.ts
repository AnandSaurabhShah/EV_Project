import { calculateCpk, ewma } from "@/lib/analytics/spc";
import { prisma } from "@/lib/db/prisma";
import { type AgentContext, type DomainAgent, makeRecommendation } from "./base";

export const manufacturingAgent: DomainAgent = {
  name: "Manufacturing Agent",
  async analyze(context: AgentContext = {}) {
    const batch = context.metrics ? null : await prisma.productionBatch.findFirst({ orderBy: { defectRate: "desc" } });
    const mean = context.metrics?.meanTorque ?? 50.8;
    const standardDeviation = context.metrics?.standardDeviation ?? (batch?.defectRate ?? 0.02) * 100;
    const cpk = calculateCpk(mean, Math.max(0.3, standardDeviation), 48, 53);
    const ewmaSeries = ewma([49.9, 50.2, 50.6, mean]);
    return makeRecommendation({
      agent: this.name,
      subject: context.subject ?? { type: "production-batch", id: batch?.id ?? "demo-batch" },
      reasoning: `Cpk is ${cpk.toFixed(2)} and EWMA ended at ${ewmaSeries.at(-1)?.toFixed(2)}, indicating ${cpk < 1.33 ? "process drift" : "controlled variation"}.`,
      confidence: cpk < 1.33 ? 0.84 : 0.72,
      evidence: [`defect rate ${((batch?.defectRate ?? 0.02) * 100).toFixed(2)}%`, `Cpk ${cpk.toFixed(2)}`],
      businessImpact: "Hold suspect batches and inspect compression tooling before the next shift.",
      financialImpact: 31000,
      risk: cpk < 1 ? "high" : "medium",
      alternatives: ["Increase inspection sampling", "Recalibrate torque station before release"],
      priority: cpk < 1 ? "critical" : "high"
    });
  }
};
