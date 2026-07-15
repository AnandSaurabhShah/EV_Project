export function exponentialSmoothing(values: number[], alpha = 0.35, periods = 3) {
  if (values.length === 0) return [];
  let level = values[0];
  for (const value of values.slice(1)) {
    level = alpha * value + (1 - alpha) * level;
  }
  return Array.from({ length: periods }, () => level);
}
