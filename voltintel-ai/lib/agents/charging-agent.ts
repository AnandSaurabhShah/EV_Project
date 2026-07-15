import { scheduleCharging } from "@/lib/analytics/optimization";
import { prisma } from "@/lib/db/prisma";
import { type AgentContext, type DomainAgent, makeRecommendation } from "./base";

export const chargingAgent: DomainAgent = {
  name: "Charging Agent",
  async analyze(context: AgentContext = {}) {
    const vehicles = context.metrics
      ? []
      : await prisma.vehicle.findMany({ take: 5, orderBy: { stateOfCharge: "asc" } });
    const stations = context.metrics
      ? []
      : await prisma.chargingStation.findMany({ take: 3, orderBy: { availablePorts: "asc" } });
    const schedule = scheduleCharging(
      vehicles.length
        ? vehicles.map((vehicle) => ({ id: vehicle.id, stateOfCharge: vehicle.stateOfCharge, routeUrgency: 0.7, riskScore: vehicle.riskScore }))
        : [{ id: "demo-vehicle", stateOfCharge: context.metrics?.stateOfCharge ?? 28, routeUrgency: 0.8, riskScore: 0.35 }],
      stations.length
        ? stations.map((station) => ({ id: station.id, availableAtMinute: station.availablePorts > 0 ? 0 : 30, powerKw: station.capacityKw }))
        : [{ id: "demo-charger", availableAtMinute: 0, powerKw: 150 }]
    );
    const first = schedule[0];
    return makeRecommendation({
      agent: this.name,
      subject: { type: "charging-plan", id: first.vehicleId },
      reasoning: `The greedy queue assigns vehicle ${first.vehicleId.slice(0, 8)} to charger ${first.chargerId.slice(0, 8)} at minute ${first.startMinute} using state-of-charge, route urgency, and risk score.`,
      confidence: 0.77,
      evidence: [`priority score ${first.priorityScore.toFixed(1)}`, `duration ${first.durationMinutes} minutes`],
      businessImpact: "Reduce departure misses without needing an external optimizer.",
      financialImpact: 12000,
      carbonImpact: -700,
      risk: "low",
      alternatives: ["Delay non-urgent charging until renewable window", "Reserve one fast charger for high-risk routes"],
      priority: "medium"
    });
  }
};
