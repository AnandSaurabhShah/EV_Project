export type Recommendation = {
  agent: string;
  subject: { type: string; id: string };
  reasoning: string;
  confidence: number;
  evidence: string[];
  businessImpact: string;
  financialImpact?: number;
  carbonImpact?: number;
  risk: "low" | "medium" | "high";
  alternatives: string[];
  priority: "low" | "medium" | "high" | "critical";
};

export type AgentContext = {
  subject?: { type: string; id: string };
  metrics?: Record<string, number>;
  evidence?: string[];
  query?: string;
};

export type DomainAgent = {
  name: string;
  analyze(context?: AgentContext): Promise<Recommendation>;
};

export function clampConfidence(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function makeRecommendation(input: Recommendation): Recommendation {
  return {
    ...input,
    confidence: clampConfidence(input.confidence),
    evidence: input.evidence.length ? input.evidence : ["Structured local data met the agent rule threshold."],
    alternatives: input.alternatives.length ? input.alternatives : ["Monitor trend for one more simulation cycle."]
  };
}
