import { type AgentContext, type DomainAgent, makeRecommendation } from "./base";

export const simulationAgent: DomainAgent = {
  name: "Simulation Agent",
  async analyze(context: AgentContext = {}) {
    const speed = context.metrics?.speedMultiplier ?? 1;
    return makeRecommendation({
      agent: this.name,
      subject: context.subject ?? { type: "simulation", id: "default" },
      reasoning: `Simulation speed is ${speed}x; stress testing should only be used when operators are watching live alerts.`,
      confidence: 0.7,
      evidence: [`speed multiplier ${speed}x`, "in-process singleton is running"],
      businessImpact: "Use controlled scenarios to verify pages update through SSE.",
      risk: speed > 20 ? "high" : "low",
      alternatives: ["Run demo mode at 1x", "Inject one supplier delay instead of full stress mode"],
      priority: speed > 20 ? "high" : "low"
    });
  }
};
