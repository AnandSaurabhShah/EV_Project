export type BatteryDegradationInput = {
  currentSoh: number;
  temperatureC: number;
  depthOfDischarge: number;
  fastChargeShare: number;
  cycleCountDelta: number;
  calendarDays: number;
};

export function estimateBatteryDegradation(input: BatteryDegradationInput) {
  const temperatureMultiplier = Math.exp(Math.max(0, input.temperatureC - 25) / 18);
  const calendarAging = input.calendarDays * 0.00012 * temperatureMultiplier;
  const cycleAging = input.cycleCountDelta * 0.0022 * Math.pow(input.depthOfDischarge, 2) * (1 + input.fastChargeShare * 0.55);
  const totalDecline = calendarAging + cycleAging;
  return {
    nextSoh: Math.max(0, input.currentSoh - totalDecline),
    totalDecline,
    calendarAging,
    cycleAging,
    temperatureMultiplier
  };
}
