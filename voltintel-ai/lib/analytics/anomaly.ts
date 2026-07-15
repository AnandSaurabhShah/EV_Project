export function rollingZScore(values: number[], latest = values.at(-1) ?? 0) {
  if (values.length < 2) return { zScore: 0, mean: latest, standardDeviation: 0, anomalous: false };
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance = values.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / (values.length - 1);
  const standardDeviation = Math.sqrt(variance);
  const zScore = standardDeviation === 0 ? 0 : (latest - mean) / standardDeviation;
  return { zScore, mean, standardDeviation, anomalous: Math.abs(zScore) >= 3 };
}

export function iqrOutlier(values: number[], latest = values.at(-1) ?? 0) {
  if (values.length < 4) return { anomalous: false, lowerFence: latest, upperFence: latest };
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  return { anomalous: latest < lowerFence || latest > upperFence, lowerFence, upperFence };
}
