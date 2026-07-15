export function trafficMultiplier(tick: number) {
  return 0.8 + (tick % 6) * 0.07;
}
