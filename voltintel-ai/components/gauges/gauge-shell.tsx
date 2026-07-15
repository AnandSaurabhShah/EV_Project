export function GaugeShell({ value }: { value: number }) {
  return <div className="tabular-number text-2xl font-semibold text-white">{Math.round(value)}%</div>;
}
