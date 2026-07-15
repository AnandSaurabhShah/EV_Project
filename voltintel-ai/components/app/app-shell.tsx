"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, RefreshCw } from "lucide-react";
import { useLive } from "./live-provider";
import { modules } from "@/lib/modules/catalog";
import type { AppUser } from "@/lib/auth/session";

function statusLabel(status: string) {
  if (status === "open") return "SSE open";
  if (status === "connecting") return "reconnecting...";
  return "SSE error";
}

export function AppShell({ user, children }: { user: AppUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const live = useLive();
  const visibleModules = modules.filter((moduleItem) => user.permissions.includes(`${moduleItem.resource}:read`) || user.permissions.includes(`${moduleItem.resource}:admin`));

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen bg-background text-slate-100">
      <aside className="hidden w-72 shrink-0 border-r border-white/10 bg-surface/95 p-4 lg:block">
        <div className="mb-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <div className="text-xl font-semibold text-white">VoltIntel AI</div>
          <div className="mt-1 text-sm text-slate-400">{user.role}</div>
        </div>
        <nav className="space-y-1">
          {visibleModules.map((moduleItem) => {
            const Icon = moduleItem.icon;
            const href = `/${moduleItem.slug}`;
            const active = pathname === href;
            return (
              <Link
                key={moduleItem.slug}
                href={href}
                className={`flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                  active ? "bg-accent text-white shadow-resting" : "text-slate-300 hover:bg-white/5"
                }`}
              >
                <Icon size={18} />
                <span className="truncate">{moduleItem.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      <section className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b border-white/10 bg-background/95 px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-slate-400">{user.name}</p>
              <h1 className="text-xl font-semibold text-white sm:text-2xl">{modules.find((moduleItem) => `/${moduleItem.slug}` === pathname)?.label ?? "VoltIntel AI"}</h1>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex min-h-8 items-center gap-2 rounded-lg border px-3 text-xs font-semibold ${
                  live.status === "open"
                    ? "border-success/30 bg-success/10 text-success"
                    : live.status === "connecting"
                      ? "border-warning/30 bg-warning/10 text-warning"
                      : "border-critical/30 bg-critical/10 text-red-100"
                }`}
              >
                {live.status === "connecting" ? <RefreshCw className="animate-spin" size={14} /> : null}
                {statusLabel(live.status)}
              </span>
              <button onClick={logout} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 transition hover:bg-white/5" title="Sign out">
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </header>
        <div className="p-4 sm:p-6">{children}</div>
      </section>
    </main>
  );
}
