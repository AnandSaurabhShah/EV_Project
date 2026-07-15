export function ActionableEmpty({ title, action }: { title: string; action: string }) {
  return (
    <div className="rounded-xl border border-dashed border-white/15 p-6 text-center">
      <h3 className="text-base font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm text-slate-400">{action}</p>
    </div>
  );
}
