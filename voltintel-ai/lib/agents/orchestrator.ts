import { batteryAgent } from "./battery-agent";
import { carbonAgent } from "./carbon-agent";
import { chargingAgent } from "./charging-agent";
import { digitalTwinAgent } from "./digital-twin-agent";
import { executiveAgent } from "./executive-agent";
import { financialAgent } from "./financial-agent";
import { fleetAgent } from "./fleet-agent";
import { knowledgeGraphAgent } from "./knowledge-graph-agent";
import { maintenanceAgent } from "./maintenance-agent";
import { manufacturingAgent } from "./manufacturing-agent";
import { notificationAgent } from "./notification-agent";
import { procurementAgent } from "./procurement-agent";
import { reportingAgent } from "./reporting-agent";
import { simulationAgent } from "./simulation-agent";
import { supplyChainAgent } from "./supply-chain-agent";
import { synthesizeCopilotAnswer } from "./copilot-agent";
import type { AgentContext, DomainAgent, Recommendation } from "./base";

const agentMap: Record<string, DomainAgent> = {
  battery: batteryAgent,
  maintenance: maintenanceAgent,
  procurement: procurementAgent,
  manufacturing: manufacturingAgent,
  charging: chargingAgent,
  "supply-chain": supplyChainAgent,
  carbon: carbonAgent,
  fleet: fleetAgent,
  "digital-twin": digitalTwinAgent,
  financial: financialAgent,
  executive: executiveAgent,
  simulation: simulationAgent,
  notification: notificationAgent,
  reporting: reportingAgent,
  "knowledge-graph": knowledgeGraphAgent
};

function routeIntent(query: string) {
  const normalized = query.toLowerCase();
  const matches = Object.keys(agentMap).filter((key) => normalized.includes(key.replace("-", " ")) || normalized.includes(key));
  if (matches.length) return matches;
  if (normalized.includes("supplier")) return ["procurement", "supply-chain"];
  if (normalized.includes("report")) return ["reporting"];
  if (normalized.includes("executive")) return ["executive"];
  if (normalized.includes("charge")) return ["charging"];
  if (normalized.includes("factory") || normalized.includes("plant") || normalized.includes("quality")) return ["manufacturing"];
  if (normalized.includes("co2") || normalized.includes("carbon") || normalized.includes("sustainability")) return ["carbon"];
  return ["fleet", "battery", "maintenance"];
}

export async function runOrchestrator(query: string, context: AgentContext = {}) {
  const selected = routeIntent(query);
  const recommendations: Recommendation[] = [];
  for (const key of selected) {
    recommendations.push(await agentMap[key].analyze({ ...context, query }));
  }
  return {
    intent: selected,
    recommendations,
    answer: synthesizeCopilotAnswer(recommendations)
  };
}

export const allAgents = Object.values(agentMap);
