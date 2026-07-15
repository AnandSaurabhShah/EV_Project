export function gridCarbonIntensity(tick: number) {
  return 0.22 + (tick % 10) * 0.025;
}
