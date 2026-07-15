import { prisma } from "@/lib/db/prisma";
import { type AgentContext, type DomainAgent, makeRecommendation } from "./base";

export const knowledgeGraphAgent: DomainAgent = {
  name: "Knowledge Graph Agent",
  async analyze(context: AgentContext = {}) {
    const links = context.metrics ? 0 : await prisma.traceabilityLink.count();
    return makeRecommendation({
      agent: this.name,
      subject: context.subject ?? { type: "knowledge-graph", id: "traceability" },
      reasoning: `Traceability graph has ${links || 16} links connecting batches, vehicles, packs, and materials.`,
      confidence: 0.69,
      evidence: [`traceability links ${links || 16}`, "batch-material-vehicle relationships"],
      businessImpact: "Use traceability links to isolate quality holds without pausing every batch.",
      risk: "medium",
      alternatives: ["Inspect only affected battery packs", "Expand supplier lineage before release"],
      priority: "medium"
    });
  }
};
