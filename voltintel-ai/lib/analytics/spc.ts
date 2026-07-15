export function calculateCpk(mean: number, standardDeviation: number, lowerSpecLimit: number, upperSpecLimit: number) {
  if (standardDeviation <= 0) return Number.POSITIVE_INFINITY;
  const cpu = (upperSpecLimit - mean) / (3 * standardDeviation);
  const cpl = (mean - lowerSpecLimit) / (3 * standardDeviation);
  return Math.min(cpu, cpl);
}

export function ewma(values: number[], lambda = 0.3) {
  if (values.length === 0) return [];
  return values.reduce<number[]>((series, value, index) => {
    if (index === 0) return [value];
    const previous = series[index - 1];
    series.push(lambda * value + (1 - lambda) * previous);
    return series;
  }, []);
}
