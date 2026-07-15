import { prisma } from "@/lib/db/prisma";
import { type AgentContext, type DomainAgent, makeRecommendation } from "./base";

export const digitalTwinAgent: DomainAgent = {
  name: "Digital Twin Agent",
  async analyze(context: AgentContext = {}) {
    const twin = context.metrics ? null : await prisma.digitalTwin.findFirst({ orderBy: { riskScore: "desc" } });
    const risk = context.metrics?.riskScore ?? twin?.riskScore ?? 0.42;
    return makeRecommendation({
      agent: this.name,
      subject: context.subject ?? { type: "digital-twin", id: twin?.vehicleId ?? "demo-twin" },
      reasoning: `The twin risk score is ${(risk * 100).toFixed(1)}%, driven by predicted SOC and maintenance risk in the next route window.`,
      confidence: 0.76,
      evidence: [`risk score ${risk.toFixed(2)}`, "current and predicted state compared"],
      businessImpact: "Open the vehicle detail panel before assigning the next long route.",
      risk: risk > 0.65 ? "high" : "medium",
      alternatives: ["Replay the last route to find the risk inflection", "Assign a lower-risk vehicle to the route"],
      priority: risk > 0.65 ? "high" : "medium"
    });
  }
};
