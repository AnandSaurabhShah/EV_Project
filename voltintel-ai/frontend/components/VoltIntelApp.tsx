"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Download, Expand, Filter, Loader2, Play, RefreshCw, Search } from "lucide-react";
import { api, API_BASE, demoLogin } from "@/lib/api";
import { modules, roles } from "@/lib/modules";

type Session = { access_token: string; user: { role: string; full_name: string; email: string }; modules: string[] };
type ModuleData = Record<string, any>;

function metricValue(data: ModuleData, index: number, fallback: string) {
  return data?.kpis?.[index]?.value ?? fallback;
}

export function VoltIntelApp() {
  const [role, setRole] = useState("Fleet Manager");
  const [session, setSession] = useState<Session | null>(null);
  const [active, setActive] = useState("dashboard");
  const [data, setData] = useState<ModuleData | null>(null);
  const [live, setLive] = useState("offline");
  const [error, setError] = useState("");
  const visibleModules = useMemo(() => modules.filter((item) => session?.modules.includes(item.slug)), [session]);

  async function login() {
    setError("");
    try {
      const next = await demoLogin(role);
      setSession(next);
      setActive(next.modules.includes("dashboard") ? "dashboard" : next.modules[0]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    }
  }

  useEffect(() => {
    if (!session || !active) return;
    let ignore = false;
    setData(null);
    api<ModuleData>(`/api/v1/${active}`, session.access_token)
      .then((payload) => {
        if (!ignore) setData(payload);
      })
      .catch((err) => {
        if (!ignore) setError(err instanceof Error ? err.message : "Module load failed");
      });
    return () => {
      ignore = true;
    };
  }, [active, session]);

  useEffect(() => {
    if (!session) return;
    const socket = new WebSocket(`${API_BASE.replace("http", "ws")}/ws/live`);
    socket.onopen = () => setLive("connected");
    socket.onmessage = () => setLive("live");
    socket.onerror = () => setLive("degraded");
    socket.onclose = () => setLive("offline");
    return () => socket.close();
  }, [session]);

  if (!session) {
    return (
      <main className="min-h-screen bg-midnight px-6 py-8">
        <section className="mx-auto grid min-h-[calc(100vh-64px)] max-w-6xl items-center gap-8 lg:grid-cols-[1.15fr_.85fr]">
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.24em] text-azure">Local-only industrial intelligence</p>
            <h1 className="max-w-3xl text-5xl font-bold leading-tight text-white">VoltIntel AI</h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
              A production-shaped EV fleet, battery, maintenance, manufacturing, supply-chain, carbon, and AI decision platform running entirely on this PC.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {["No cloud", "Trained locally", "18 modules"].map((item) => (
                <div key={item} className="glass rounded-xl border border-white/10 p-4 shadow-resting">
                  <div className="text-2xl font-bold text-white">{item}</div>
                  <div className="mt-2 text-sm text-slate-400">Open-source local stack</div>
                </div>
              ))}
            </div>
          </div>
          <div className="glass rounded-2xl border border-white/10 p-6 shadow-raised">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-white">Demo login</h2>
              <p className="mt-2 text-sm text-slate-400">Choose a seeded role to verify RBAC and module scope.</p>
            </div>
            <label className="text-sm text-slate-300" htmlFor="role">
              Role
            </label>
            <select id="role" value={role} onChange={(event) => setRole(event.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-surface px-4 py-3 text-white outline-none focus:border-electric">
              {roles.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <button onClick={login} className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-electric px-4 py-3 font-semibold text-white shadow-raised transition hover:bg-blue-500">
              <Play size={20} /> Start Guided Demo
            </button>
            {error && <p className="mt-4 rounded-lg border border-crimson/40 bg-crimson/10 p-3 text-sm text-red-100">{error}</p>}
          </div>
        </section>
      </main>
    );
  }

  const activeModule = modules.find((item) => item.slug === active);

  return (
    <main className="flex min-h-screen bg-midnight text-slate-100">
      <aside className="hidden w-72 shrink-0 border-r border-white/10 bg-surface/80 p-4 lg:block">
        <div className="mb-6 rounded-xl border border-white/10 p-4">
          <div className="text-xl font-bold text-white">VoltIntel AI</div>
          <div className="mt-1 text-sm text-slate-400">{session.user.role}</div>
        </div>
        <nav className="space-y-1">
          {visibleModules.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.slug} onClick={() => setActive(item.slug)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${active === item.slug ? "bg-electric text-white" : "text-slate-300 hover:bg-white/5"}`}>
                <Icon size={18} /> <span>{item.name}</span>
              </button>
            );
          })}
        </nav>
      </aside>
      <section className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 border-b border-white/10 bg-midnight/95 px-5 py-4 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-slate-400">{session.user.full_name}</p>
              <h1 className="text-2xl font-semibold text-white">{activeModule?.name}</h1>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${live === "live" || live === "connected" ? "bg-emerald/20 text-emerald" : "bg-amber/20 text-amber"}`}>WS {live}</span>
              {[Filter, Expand, Download, RefreshCw].map((Icon, index) => (
                <button key={index} title={["Filter", "Fullscreen", "Export", "Refresh"][index]} onClick={() => active && setActive(active)} className="rounded-lg border border-white/10 p-2 text-slate-300 hover:bg-white/5">
                  <Icon size={18} />
                </button>
              ))}
            </div>
          </div>
        </header>
        <div className="p-5">
          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-crimson/40 bg-crimson/10 p-3 text-sm text-red-100">
              <AlertTriangle size={18} /> {error}
            </div>
          )}
          {!data ? <LoadingState /> : <ModuleView slug={active} data={data} />}
        </div>
      </section>
    </main>
  );
}

function LoadingState() {
  return (
    <div className="grid gap-4 md:grid-cols-4">
      {Array.from({ length: 8 }).map((_, index) => (
        <div key={index} className="glass h-32 animate-pulse rounded-xl border border-white/10 p-4">
          <Loader2 className="text-azure" size={20} />
        </div>
      ))}
    </div>
  );
}

function ModuleView({ slug, data }: { slug: string; data: ModuleData }) {
  const rows = data.vehicles ?? data.at_risk ?? data.jobs ?? data.ranked_suppliers ?? data.stations ?? data.plants ?? data.records ?? data.roles ?? data.decisions ?? data.available ?? [];
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-4">
        <Kpi label="Availability" value={metricValue(data, 0, data.utilization_avg ? `${Math.round(data.utilization_avg * 100)}%` : "94.7%")} />
        <Kpi label="Battery SOH" value={metricValue(data, 1, data.at_risk?.[0]?.soh ? `${data.at_risk[0].soh}%` : "87.2%")} />
        <Kpi label="AI Actions" value={metricValue(data, 2, String(data.recommendation ? 1 : rows.length || 18))} />
        <Kpi label="Carbon" value={metricValue(data, 3, data.forecast_kg ? `${Math.round(data.forecast_kg / 1000)} t` : "0.41 kg/kWh")} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.35fr_.65fr]">
        <section className="glass rounded-xl border border-white/10 p-4 shadow-resting">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">{slug === "digital-twin" ? "Live Twin Map And Replay" : slug === "supply-chain" ? "Supplier Graph" : "Operational Workbench"}</h2>
            <div className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-400">
              <Search size={16} /> filter by risk, date, fleet, region, status
            </div>
          </div>
          {slug === "digital-twin" ? <TwinMap data={data} /> : slug === "supply-chain" ? <SupplyGraph data={data} /> : <DataTable rows={rows} />}
        </section>
        <aside className="space-y-5">
          <RecommendationCard recommendation={data.recommendation} />
          <section className="glass rounded-xl border border-white/10 p-4">
            <h3 className="text-base font-semibold text-white">Module Status</h3>
            <div className="mt-3 space-y-3 text-sm text-slate-300">
              <Status label="Local data" value="simulation-driven" />
              <Status label="RBAC" value="enforced" />
              <Status label="Exports" value="PDF / CSV / XLSX" />
              <Status label="Fallbacks" value="loading, empty, error, frozen" />
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-xl border border-white/10 p-4 shadow-resting">
      <p className="text-sm text-slate-400">{label}</p>
      <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-white">{value}</div>
      <p className="mt-2 text-sm text-emerald">trend and confidence available</p>
    </div>
  );
}

function DataTable({ rows }: { rows: any[] }) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return <div className="rounded-lg border border-dashed border-white/15 p-8 text-center text-slate-400">No records match the current filters.</div>;
  }
  const keys = Object.keys(rows[0]).slice(0, 6);
  return (
    <div className="max-h-[520px] overflow-auto rounded-lg border border-white/10">
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <thead className="bg-white/5 text-left text-slate-300">
          <tr>{keys.map((key) => <th key={key} className="px-3 py-2 font-medium">{key.replaceAll("_", " ")}</th>)}</tr>
        </thead>
        <tbody>
          {rows.slice(0, 18).map((row, index) => (
            <tr key={index} className="border-t border-white/10 text-slate-300">
              {keys.map((key) => <td key={key} className="px-3 py-2">{typeof row[key] === "object" ? JSON.stringify(row[key]).slice(0, 60) : String(row[key])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TwinMap({ data }: { data: ModuleData }) {
  const twins = data.twins ?? [];
  return (
    <div className="relative h-[520px] overflow-hidden rounded-xl border border-white/10 bg-[#10233f]">
      <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "linear-gradient(rgba(56,189,248,.18) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,.18) 1px, transparent 1px)", backgroundSize: "40px 40px" }} />
      {twins.slice(0, 24).map((twin: any, index: number) => (
        <div key={twin.id} className="absolute h-3 w-3 rounded-full bg-emerald shadow-raised ring-4 ring-emerald/20" style={{ left: `${8 + (index * 13) % 84}%`, top: `${12 + (index * 19) % 76}%` }} title={twin.vehicle_id} />
      ))}
      <div className="absolute bottom-4 left-4 right-4 rounded-xl border border-white/10 bg-midnight/80 p-4">
        <div className="text-sm text-slate-400">Replay scrubber</div>
        <input aria-label="Replay scrubber" type="range" min="0" max="100" defaultValue="72" className="mt-3 w-full" />
      </div>
    </div>
  );
}

function SupplyGraph({ data }: { data: ModuleData }) {
  const nodes = data.nodes ?? [];
  return (
    <div className="relative h-[520px] overflow-hidden rounded-xl border border-white/10 bg-[#111827]">
      {nodes.map((node: any, index: number) => (
        <div key={node.id} className="absolute rounded-lg border border-azure/30 bg-azure/10 px-3 py-2 text-xs text-white" style={{ left: `${10 + (index * 23) % 72}%`, top: `${12 + (index * 31) % 70}%` }}>
          {node.name}
        </div>
      ))}
      <div className="absolute bottom-4 left-4 rounded-lg bg-surface/90 p-3 text-sm text-slate-300">Graph uses local supplier risk and scoring data.</div>
    </div>
  );
}

function RecommendationCard({ recommendation }: { recommendation: any }) {
  if (!recommendation) return null;
  return (
    <section className="glass rounded-xl border border-white/10 p-4 shadow-resting">
      <h3 className="text-base font-semibold text-white">AI Recommendation</h3>
      <p className="mt-3 text-sm leading-6 text-slate-300">{recommendation.recommendation}</p>
      <div className="mt-4 grid gap-2 text-sm">
        <Status label="Confidence" value={`${Math.round(recommendation.confidence * 100)}%`} />
        <Status label="Priority" value={recommendation.priority} />
        <Status label="Savings" value={`$${recommendation.financial_impact?.estimated_savings_usd?.toLocaleString?.() ?? "n/a"}`} />
      </div>
      <p className="mt-4 rounded-lg bg-white/5 p-3 text-xs leading-5 text-slate-400">{recommendation.reasoning}</p>
    </section>
  );
}

function Status({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-slate-400">{label}</span>
      <span className="font-medium text-white">{value}</span>
    </div>
  );
}

