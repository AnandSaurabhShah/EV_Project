export function thermalRisk(temperatureC: number) {
  if (temperatureC > 45) return "critical";
  if (temperatureC > 40) return "warning";
  return "nominal";
}
