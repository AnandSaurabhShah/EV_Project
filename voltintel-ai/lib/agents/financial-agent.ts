import { type AgentContext, type DomainAgent, makeRecommendation } from "./base";

export const financialAgent: DomainAgent = {
  name: "Financial Agent",
  async analyze(context: AgentContext = {}) {
    const savings = context.metrics?.savings ?? 48000;
    return makeRecommendation({
      agent: this.name,
      subject: context.subject ?? { type: "financial", id: "portfolio" },
      reasoning: `The combined maintenance, charging, and procurement actions have estimated savings of $${savings.toLocaleString()}.`,
      confidence: 0.71,
      evidence: ["maintenance avoided cost", "charging demand charge reduction", "supplier variance reduction"],
      businessImpact: "Prioritize actions with payback inside the current quarter.",
      financialImpact: savings,
      risk: "low",
      alternatives: ["Defer low-confidence actions", "Bundle supplier and carbon actions into one approval"],
      priority: "medium"
    });
  }
};
