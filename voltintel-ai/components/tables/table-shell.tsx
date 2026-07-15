export function TableShell({ children }: { children: React.ReactNode }) {
  return <div className="overflow-auto rounded-lg border border-white/10">{children}</div>;
}
