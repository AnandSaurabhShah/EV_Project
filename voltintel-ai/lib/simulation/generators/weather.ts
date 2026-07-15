export function weatherAdjustment(tick: number) {
  return { ambientTemperatureC: 24 + (tick % 8), precipitationRisk: (tick % 5) / 10 };
}
