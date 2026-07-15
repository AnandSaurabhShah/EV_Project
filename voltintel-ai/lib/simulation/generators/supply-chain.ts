export function supplierDelayRisk(riskScore: number, leadTimeVarianceDays: number) {
  return Math.min(1, riskScore + Math.max(0, leadTimeVarianceDays) / 30);
}
