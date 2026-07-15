import { type AgentContext, type DomainAgent, makeRecommendation } from "./base";

export const notificationAgent: DomainAgent = {
  name: "Notification Agent",
  async analyze(context: AgentContext = {}) {
    return makeRecommendation({
      agent: this.name,
      subject: context.subject ?? { type: "notification-policy", id: "operators" },
      reasoning: "Notify only the owning role for high-priority events to prevent alert fatigue.",
      confidence: 0.74,
      evidence: context.evidence ?? ["open critical alerts", "RBAC role ownership", "event channel severity"],
      businessImpact: "Route urgent actions to the team that can close them.",
      risk: "low",
      alternatives: ["Batch medium-priority notifications", "Escalate only after two missed pings"],
      priority: "medium"
    });
  }
};
