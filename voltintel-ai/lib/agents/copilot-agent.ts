import { type Recommendation } from "./base";

export function synthesizeCopilotAnswer(recommendations: Recommendation[]) {
  if (recommendations.length === 0) {
    return "I do not have enough structured recommendations to answer yet.";
  }
  const [top] = [...recommendations].sort((a, b) => {
    const order = { critical: 4, high: 3, medium: 2, low: 1 };
    return order[b.priority] - order[a.priority];
  });
  return [
    `${top.agent} recommends: ${top.businessImpact}`,
    `Reasoning: ${top.reasoning}`,
    `Confidence: ${Math.round(top.confidence * 100)}%.`,
    `Alternative: ${top.alternatives[0]}.`
  ].join(" ");
}
