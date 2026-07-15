export type WeibullInput = {
  accumulatedWear: number;
  shape?: number;
  scale?: number;
};

export function weibullSurvival(input: WeibullInput) {
  const shape = input.shape ?? 1.8;
  const scale = input.scale ?? 1;
  const wear = Math.max(0, input.accumulatedWear);
  const survival = Math.exp(-Math.pow(wear / scale, shape));
  const hazardRate = (shape / scale) * Math.pow(Math.max(wear, 0.0001) / scale, shape - 1);
  const remainingUsefulLifeDays = Math.max(1, Math.round((survival / Math.max(hazardRate, 0.0001)) * 30));
  return { survival, hazardRate, remainingUsefulLifeDays };
}
