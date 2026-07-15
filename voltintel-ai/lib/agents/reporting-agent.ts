import { type AgentContext, type DomainAgent, makeRecommendation } from "./base";

export const reportingAgent: DomainAgent = {
  name: "Reporting Agent",
  async analyze(context: AgentContext = {}) {
    return makeRecommendation({
      agent: this.name,
      subject: context.subject ?? { type: "report", id: "operations" },
      reasoning: "The operations report should include live KPI deltas, open recommendations, and evidence links.",
      confidence: 0.72,
      evidence: context.evidence ?? ["report request", "recommendation evidence", "module KPI summary"],
      businessImpact: "Generate a ready-to-share report without blocking the live event loop.",
      risk: "low",
      alternatives: ["Export CSV for analysis", "Generate an executive PDF summary"],
      priority: "medium"
    });
  }
};
