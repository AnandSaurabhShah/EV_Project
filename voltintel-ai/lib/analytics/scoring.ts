export type SupplierScoreInput = {
  reliabilityScore: number;
  qualityScore: number;
  costScore: number;
  carbonScore: number;
  riskScore: number;
};

export const supplierScoreWeights = {
  reliability: 0.3,
  quality: 0.24,
  cost: 0.18,
  carbon: 0.16,
  risk: 0.12
};

export function scoreSupplier(input: SupplierScoreInput) {
  return (
    input.reliabilityScore * supplierScoreWeights.reliability +
    input.qualityScore * supplierScoreWeights.quality +
    input.costScore * supplierScoreWeights.cost +
    input.carbonScore * supplierScoreWeights.carbon +
    (1 - input.riskScore) * supplierScoreWeights.risk
  );
}
