import { estimateBatteryDegradation } from "@/lib/analytics/battery";

export function batteryTick(currentSoh: number, temperatureC: number) {
  return estimateBatteryDegradation({
    currentSoh,
    temperatureC,
    depthOfDischarge: 0.62,
    fastChargeShare: 0.4,
    cycleCountDelta: 1,
    calendarDays: 1
  });
}
