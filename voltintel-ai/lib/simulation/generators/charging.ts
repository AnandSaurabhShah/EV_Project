import { chargingPriorityScore, type ChargingVehicle } from "@/lib/analytics/optimization";

export function chargingDemand(vehicle: ChargingVehicle) {
  return chargingPriorityScore(vehicle);
}
