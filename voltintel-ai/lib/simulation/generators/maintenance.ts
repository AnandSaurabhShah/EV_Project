import { weibullSurvival } from "@/lib/analytics/survival";

export function maintenanceRisk(accumulatedWear: number) {
  return weibullSurvival({ accumulatedWear });
}
