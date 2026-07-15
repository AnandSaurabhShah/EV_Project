export function routeStress(distanceKm: number, traffic: number) {
  return Math.min(1, distanceKm / 240 + traffic * 0.35);
}
