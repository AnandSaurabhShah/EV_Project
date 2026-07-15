export function driverEfficiency(safetyScore: number) {
  return 0.92 + safetyScore * 0.1;
}
