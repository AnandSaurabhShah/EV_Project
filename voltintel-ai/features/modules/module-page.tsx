"use client";

import { useMemo, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { flexRender, getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, useReactTable, type SortingState } from "@tanstack/react-table";
import { AlertTriangle, Bot, Download, FileDown, Filter, Play, RefreshCw, Send, SlidersHorizontal } from "lucide-react";
import { motion } from "framer-motion";
import { useLive } from "@/components/app/live-provider";
import { moduleBySlug, type ModuleSlug } from "@/lib/modules/catalog";
import type { Kpi, ModuleDataset } from "@/lib/services/module-data";
import type { Recommendation } from "@/lib/agents/base";

const ReactECharts = dynamic(() => import("echarts-for-react"), { ssr: false });

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "This request could not be completed.");
  }
  return payload;
}

export function ModulePage({ slug }: { slug: ModuleSlug }) {
  const live = useLive();
  const query = useQuery({
    queryKey: ["module", slug],
    queryFn: () => fetchJson<ModuleDataset>(`/api/modules/${slug}`)
  });

  if (query.isLoading) return <ModuleSkeleton />;
  if (query.isError) return <RecoverableError message={query.error.message} onRetry={() => query.refetch()} />;
  if (!query.data) return <EmptyState title="No data available" action="Refresh this module after setup completes." onRetry={() => query.refetch()} />;

  const dataset = enhanceWithLiveData(query.data, live.data.fleet);

  return (
    <div className="space-y-5">
      {live.error ? <div className="inline-flex rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning">{live.error}</div> : null}
      <KpiGrid kpis={dataset.kpis} />
      <div className="grid gap-5 xl:grid-cols-[1.45fr_.75fr]">
        <section className="space-y-5">
          <FilterBar filters={dataset.filters} />
          <PrimaryVisual dataset={dataset} />
          <DataWorkbench rows={dataset.rows} />
        </section>
        <aside className="space-y-5">
          <RecommendationPanel recommendations={dataset.recommendations as Recommendation[]} />
          {slug === "copilot" ? <CopilotPanel /> : null}
          {slug === "reports" ? <ReportsPanel /> : null}
          {slug === "simulation" ? <SimulationPanel /> : null}
          <ModuleHealth slug={slug} status={live.status} />
        </aside>
      </div>
    </div>
  );
}

function enhanceWithLiveData(dataset: ModuleDataset, liveFleet: unknown): ModuleDataset {
  if (!liveFleet || typeof liveFleet !== "object") return dataset;
  const live = liveFleet as Record<string, number>;
  if (!("averageStateOfHealth" in live)) return dataset;
  return {
    ...dataset,
    kpis: dataset.kpis.map((kpi, index) => {
      if (index === 0) return { ...kpi, value: `${Math.round(94 - (live.averageRisk ?? 0) * 8)}%`, trend: "live", confidence: 0.88 };
      if (index === 1) return { ...kpi, value: `${Number(live.averageStateOfHealth ?? 0).toFixed(1)}%`, trend: "live", confidence: 0.86 };
      if (index === 2) return { ...kpi, value: String(live.openRecommendations ?? 0), trend: "live", confidence: 0.8 };
      return kpi;
    })
  };
}

function KpiGrid({ kpis }: { kpis: Kpi[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {kpis.map((kpi, index) => (
        <motion.div
          key={`${kpi.label}-${index}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: "easeOut", delay: index * 0.03 }}
          className="glass-panel rounded-xl border border-white/10 p-4 shadow-resting"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm text-slate-400">{kpi.label}</p>
            <span className="rounded-lg bg-white/[0.05] px-2 py-1 text-xs text-info">{Math.round(kpi.confidence * 100)}%</span>
          </div>
          <div className="tabular-number mt-2 text-3xl font-semibold text-white">{kpi.value}</div>
          <div className="mt-2 text-sm text-secondary">{kpi.trend}</div>
          <p className="mt-3 text-sm leading-5 text-slate-300">{kpi.action}</p>
        </motion.div>
      ))}
    </div>
  );
}

function FilterBar({ filters }: { filters: string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3">
      <Filter size={18} className="text-info" />
      {filters.map((filter) => (
        <button key={filter} className="inline-flex min-h-8 items-center rounded-lg border border-white/10 px-3 text-sm text-slate-300 transition hover:bg-white/5">
          {filter}
        </button>
      ))}
      <button className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 transition hover:bg-white/5" title="Table controls">
        <SlidersHorizontal size={18} />
      </button>
    </div>
  );
}

function PrimaryVisual({ dataset }: { dataset: ModuleDataset }) {
  if (dataset.graph) return <GraphPanel graph={dataset.graph} />;
  if (dataset.map) return <MapPanel points={dataset.map} />;
  return <ChartPanel dataset={dataset} />;
}

function ChartPanel({ dataset }: { dataset: ModuleDataset }) {
  const chart = dataset.chart as { labels?: string[]; values?: number[] } | undefined;
  const labels = chart?.labels ?? dataset.kpis.map((kpi) => kpi.label);
  const values = chart?.values ?? dataset.kpis.map((kpi) => Number.parseFloat(kpi.value) || 0);
  return (
    <section className="glass-panel rounded-xl border border-white/10 p-4 shadow-resting">
      <h2 className="mb-4 text-lg font-semibold text-white">Operational Trend</h2>
      <div className="h-72">
        <ReactECharts
          style={{ height: "100%", width: "100%" }}
          option={{
            backgroundColor: "transparent",
            tooltip: { trigger: "axis" },
            grid: { left: 36, right: 16, top: 24, bottom: 32 },
            xAxis: { type: "category", data: labels, axisLabel: { color: "#94A3B8" }, axisLine: { lineStyle: { color: "rgba(255,255,255,0.12)" } } },
            yAxis: { type: "value", axisLabel: { color: "#94A3B8" }, splitLine: { lineStyle: { color: "rgba(255,255,255,0.08)" } } },
            series: [{ data: values, type: "line", smooth: true, areaStyle: { opacity: 0.12 }, lineStyle: { color: "#3B82F6", width: 3 }, itemStyle: { color: "#10B981" } }]
          }}
        />
      </div>
    </section>
  );
}

function MapPanel({ points }: { points: Record<string, unknown>[] }) {
  return (
    <section className="relative h-80 overflow-hidden rounded-xl border border-white/10 bg-[#0d2438] shadow-resting">
      <div className="absolute inset-0 opacity-40" style={{ backgroundImage: "linear-gradient(rgba(56,189,248,.2) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,.2) 1px, transparent 1px)", backgroundSize: "44px 44px" }} />
      {points.slice(0, 48).map((point, index) => {
        const risk = Number(point.riskScore ?? 0.2);
        return (
          <span
            key={String(point.id ?? index)}
            className={`absolute h-3 w-3 rounded-full ring-4 ${risk > 0.65 ? "bg-critical ring-critical/20" : risk > 0.4 ? "bg-warning ring-warning/20" : "bg-secondary ring-secondary/20"}`}
            style={{ left: `${8 + (index * 17) % 84}%`, top: `${12 + (index * 23) % 72}%` }}
            title={String(point.vin ?? point.name ?? point.id)}
          />
        );
      })}
      <div className="absolute bottom-4 left-4 right-4 rounded-xl border border-white/10 bg-background/85 p-3 backdrop-blur-xl">
        <div className="text-sm text-slate-400">Live position layer</div>
        <input aria-label="Replay scrubber" type="range" min="0" max="100" defaultValue="72" className="mt-3 w-full accent-blue-500" />
      </div>
    </section>
  );
}

function GraphPanel({ graph }: { graph: NonNullable<ModuleDataset["graph"]> }) {
  return (
    <section className="relative h-80 overflow-hidden rounded-xl border border-white/10 bg-[#101827] shadow-resting">
      {graph.nodes.slice(0, 22).map((node, index) => (
        <div
          key={String(node.id)}
          className="absolute max-w-40 rounded-lg border border-info/30 bg-info/10 px-3 py-2 text-xs text-white"
          style={{ left: `${8 + (index * 29) % 76}%`, top: `${10 + (index * 19) % 68}%` }}
        >
          {String(node.label)}
        </div>
      ))}
      <div className="absolute bottom-4 left-4 rounded-lg border border-white/10 bg-background/85 p-3 text-sm text-slate-300">
        {graph.nodes.length} nodes, {graph.edges.length} relationships
      </div>
    </section>
  );
}

function DataWorkbench({ rows }: { rows: Record<string, unknown>[] }) {
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const columns = useMemo(() => {
    const keys = Object.keys(rows[0] ?? { status: "No records" }).slice(0, 8);
    return keys.map((key) => ({
      accessorKey: key,
      header: key.replaceAll(/([A-Z])/g, " $1").replaceAll("_", " "),
      cell: (info: { getValue: () => unknown }) => {
        const value = info.getValue();
        return typeof value === "object" ? JSON.stringify(value).slice(0, 80) : String(value ?? "");
      }
    }));
  }, [rows]);
  const table = useReactTable({
    data: rows.length ? rows : [{ status: "No records match the current filters" }],
    columns,
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel()
  });

  return (
    <section className="glass-panel rounded-xl border border-white/10 p-4 shadow-resting">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-white">Operational Workbench</h2>
        <div className="flex items-center gap-2">
          <input value={globalFilter} onChange={(event) => setGlobalFilter(event.target.value)} placeholder="Filter rows" className="h-9 rounded-lg border border-white/10 bg-surface px-3 text-sm text-white outline-none focus:border-accent" />
          <button className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/5" title="Export table">
            <Download size={17} />
          </button>
        </div>
      </div>
      <div className="overflow-auto rounded-lg border border-white/10">
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead className="bg-white/[0.05] text-left text-slate-300">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th key={header.id} className="px-3 py-2 font-medium capitalize">
                    <button onClick={header.column.getToggleSortingHandler()}>{flexRender(header.column.columnDef.header, header.getContext())}</button>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="border-t border-white/10 text-slate-300">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="max-w-64 px-3 py-2 align-top">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RecommendationPanel({ recommendations }: { recommendations: Recommendation[] }) {
  if (!recommendations.length) return <EmptyState title="No recommendations yet" action="The next simulation tick will create evidence." />;
  return (
    <section className="space-y-3">
      {recommendations.map((recommendation) => (
        <div key={`${recommendation.agent}-${recommendation.subject.id}`} className="glass-panel rounded-xl border border-white/10 p-4 shadow-resting">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-base font-semibold text-white">{recommendation.agent}</h3>
            <span className="rounded-lg bg-accent/15 px-2 py-1 text-xs text-info">{Math.round(recommendation.confidence * 100)}%</span>
          </div>
          <p className="mt-3 text-sm leading-6 text-slate-300">{recommendation.reasoning}</p>
          <p className="mt-3 text-sm text-secondary">{recommendation.businessImpact}</p>
          <div className="mt-3 rounded-lg bg-white/[0.04] p-3 text-xs leading-5 text-slate-400">
            Evidence: {recommendation.evidence.join("; ")}
            <br />
            Alternative: {recommendation.alternatives[0]}
          </div>
        </div>
      ))}
    </section>
  );
}

function CopilotPanel() {
  const [query, setQuery] = useState("What should I do about battery and supplier risk today?");
  const [answer, setAnswer] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  return (
    <section className="glass-panel rounded-xl border border-white/10 p-4 shadow-resting">
      <h3 className="flex items-center gap-2 text-base font-semibold text-white">
        <Bot size={18} /> Copilot
      </h3>
      <textarea value={query} onChange={(event) => setQuery(event.target.value)} className="mt-3 min-h-24 w-full rounded-lg border border-white/10 bg-surface p-3 text-sm text-white outline-none focus:border-accent" />
      <button
        onClick={() =>
          startTransition(async () => {
            setError("");
            try {
              const result = await fetchJson<{ answer: string }>("/api/copilot/query", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query }) });
              setAnswer(result.answer);
            } catch (nextError) {
              setError(nextError instanceof Error ? nextError.message : "Copilot failed.");
            }
          })
        }
        className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-lg bg-accent px-3 text-sm font-semibold text-white disabled:opacity-60"
        disabled={pending}
      >
        <Send size={16} /> Ask
      </button>
      {answer ? <p className="mt-3 rounded-lg bg-white/[0.04] p-3 text-sm leading-6 text-slate-300">{answer}</p> : null}
      {error ? <p className="mt-3 text-sm text-warning">{error}</p> : null}
    </section>
  );
}

function ReportsPanel() {
  const [format, setFormat] = useState<"pdf" | "csv" | "xlsx">("pdf");
  const [status, setStatus] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <section className="glass-panel rounded-xl border border-white/10 p-4 shadow-resting">
      <h3 className="flex items-center gap-2 text-base font-semibold text-white">
        <FileDown size={18} /> Generate Report
      </h3>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {(["pdf", "csv", "xlsx"] as const).map((item) => (
          <button key={item} onClick={() => setFormat(item)} className={`min-h-9 rounded-lg border px-3 text-sm uppercase ${format === item ? "border-accent bg-accent text-white" : "border-white/10 text-slate-300"}`}>
            {item}
          </button>
        ))}
      </div>
      <button
        onClick={() =>
          startTransition(async () => {
            setStatus("generating");
            const created = await fetchJson<{ reportId: string; status: string }>("/api/reports/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "dashboard", format }) });
            const report = await fetchJson<{ status: string; downloadUrl: string | null }>(`/api/reports/${created.reportId}`);
            setStatus(report.status);
            setDownloadUrl(report.downloadUrl ?? "");
          })
        }
        disabled={pending}
        className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-lg bg-accent px-3 text-sm font-semibold text-white disabled:opacity-60"
      >
        <Play size={16} /> Generate
      </button>
      {status ? <p className="mt-3 text-sm text-slate-300">Status: {status}</p> : null}
      {downloadUrl ? (
        <a href={downloadUrl} className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-white hover:bg-white/5">
          <Download size={16} /> Download
        </a>
      ) : null}
    </section>
  );
}

function SimulationPanel() {
  const [status, setStatus] = useState("");
  const [pending, startTransition] = useTransition();
  async function post(path: string, body: unknown) {
    const result = await fetchJson<Record<string, unknown>>(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setStatus(JSON.stringify(result));
  }
  return (
    <section className="glass-panel rounded-xl border border-white/10 p-4 shadow-resting">
      <h3 className="text-base font-semibold text-white">Simulation Control</h3>
      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={() => startTransition(() => post("/api/simulation/control", { running: true, mode: "demo", speedMultiplier: 1 }))} disabled={pending} className="rounded-lg border border-white/10 px-3 py-2 text-sm text-white hover:bg-white/5">
          1x
        </button>
        <button onClick={() => startTransition(() => post("/api/simulation/control", { running: true, mode: "stress", speedMultiplier: 10 }))} disabled={pending} className="rounded-lg border border-white/10 px-3 py-2 text-sm text-white hover:bg-white/5">
          Stress
        </button>
        <button onClick={() => startTransition(() => post("/api/simulation/inject", { type: "supplier-delay", payload: { source: "ui" } }))} disabled={pending} className="rounded-lg border border-white/10 px-3 py-2 text-sm text-white hover:bg-white/5">
          Inject delay
        </button>
      </div>
      {status ? <p className="mt-3 break-words rounded-lg bg-white/[0.04] p-3 text-xs text-slate-400">{status}</p> : null}
    </section>
  );
}

function ModuleHealth({ slug, status }: { slug: string; status: string }) {
  const moduleItem = moduleBySlug(slug);
  return (
    <section className="glass-panel rounded-xl border border-white/10 p-4 shadow-resting">
      <h3 className="text-base font-semibold text-white">Module Status</h3>
      <div className="mt-3 space-y-3 text-sm">
        <div className="flex justify-between gap-4"><span className="text-slate-400">Source</span><span className="text-white">Prisma + SSE</span></div>
        <div className="flex justify-between gap-4"><span className="text-slate-400">Live</span><span className="text-white">{status}</span></div>
        <div className="flex justify-between gap-4"><span className="text-slate-400">RBAC</span><span className="text-white">{moduleItem?.resource}:read</span></div>
      </div>
    </section>
  );
}

function ModuleSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, index) => (
        <div key={index} className="h-36 rounded-xl border border-white/10 skeleton-shimmer" />
      ))}
    </div>
  );
}

function RecoverableError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="glass-panel rounded-xl border border-warning/30 p-5">
      <div className="flex items-center gap-3 text-warning">
        <AlertTriangle size={20} />
        <h2 className="text-lg font-semibold">Module needs a retry</h2>
      </div>
      <p className="mt-3 text-sm text-slate-300">{message}</p>
      <button onClick={onRetry} className="mt-4 inline-flex min-h-9 items-center gap-2 rounded-lg bg-accent px-3 text-sm font-semibold text-white">
        <RefreshCw size={16} /> Retry
      </button>
    </div>
  );
}

function EmptyState({ title, action, onRetry }: { title: string; action: string; onRetry?: () => void }) {
  return (
    <div className="glass-panel rounded-xl border border-white/10 p-6 text-center">
      <h2 className="text-lg font-semibold text-white">{title}</h2>
      <p className="mt-2 text-sm text-slate-400">{action}</p>
      {onRetry ? (
        <button onClick={onRetry} className="mt-4 inline-flex min-h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-white hover:bg-white/5">
          <RefreshCw size={16} /> Retry
        </button>
      ) : null}
    </div>
  );
}
