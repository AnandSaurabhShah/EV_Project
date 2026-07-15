import type { LiveStatus } from "@/lib/sse/use-live-channel";

export function ConnectionPill({ status }: { status: LiveStatus }) {
  return <span className="rounded-lg border border-white/10 px-2 py-1 text-xs text-slate-300">{status}</span>;
}
