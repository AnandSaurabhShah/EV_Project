"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { LogIn, Play, Zap } from "lucide-react";
import { seededRoles } from "@/lib/modules/catalog";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

type LoginValues = z.infer<typeof loginSchema>;

async function postJson(path: string, body: unknown) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "The request could not be completed.");
  }
  return payload;
}

export default function LoginPage() {
  const [role, setRole] = useState("Fleet Manager");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "fleet-manager@voltintel.ai",
      password: "VoltIntel!2026"
    }
  });

  function completeLogin(action: () => Promise<unknown>) {
    setError("");
    startTransition(async () => {
      try {
        await action();
        window.location.assign("/dashboard");
      } catch (nextError) {
        setError(nextError instanceof Error ? nextError.message : "Login failed.");
      }
    });
  }

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-slate-100 sm:px-6">
      <section className="mx-auto grid min-h-[calc(100vh-64px)] max-w-7xl items-center gap-8 lg:grid-cols-[1.15fr_.85fr]">
        <div>
          <div className="mb-6 inline-flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-info">
            <Zap size={16} /> One Next.js process, local SQLite, live SSE
          </div>
          <h1 className="max-w-3xl text-5xl font-semibold leading-tight tracking-normal text-white sm:text-6xl">VoltIntel AI</h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
            EV fleet, battery, manufacturing, supply-chain, carbon, and AI decision intelligence running as one local application.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              ["18", "operational modules"],
              ["SSE", "native live stream"],
              ["15", "seeded RBAC roles"]
            ].map(([value, label]) => (
              <div key={label} className="glass-panel rounded-xl border border-white/10 p-4 shadow-resting">
                <div className="tabular-number text-3xl font-semibold text-white">{value}</div>
                <div className="mt-2 text-sm text-slate-400">{label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-xl border border-white/10 p-5 shadow-raised">
          <div className="mb-5">
            <h2 className="text-2xl font-semibold text-white">Sign in</h2>
            <p className="mt-2 text-sm text-slate-400">Use the seeded password or start a role-specific demo session.</p>
          </div>

          <form className="space-y-4" onSubmit={form.handleSubmit((values) => completeLogin(() => postJson("/api/auth/login", values)))}>
            <label className="block text-sm text-slate-300">
              Email
              <input className="mt-2 w-full rounded-lg border border-white/10 bg-surface px-3 py-3 text-white outline-none focus:border-accent" {...form.register("email")} />
            </label>
            <label className="block text-sm text-slate-300">
              Password
              <input type="password" className="mt-2 w-full rounded-lg border border-white/10 bg-surface px-3 py-3 text-white outline-none focus:border-accent" {...form.register("password")} />
            </label>
            <button className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-3 font-semibold text-white shadow-resting transition hover:bg-blue-500" disabled={pending}>
              <LogIn size={20} /> Sign in
            </button>
          </form>

          <div className="mt-6 border-t border-white/10 pt-5">
            <label className="block text-sm text-slate-300">
              Demo role
              <select value={role} onChange={(event) => setRole(event.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-surface px-3 py-3 text-white outline-none focus:border-accent">
                {seededRoles.map((roleName) => (
                  <option key={roleName}>{roleName}</option>
                ))}
              </select>
            </label>
            <button onClick={() => completeLogin(() => postJson("/api/auth/demo-login", { role }))} className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 px-4 py-3 font-semibold text-white transition hover:bg-white/5" disabled={pending}>
              <Play size={20} /> Start demo
            </button>
          </div>

          {error ? <div className="mt-4 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-amber-100">{error}</div> : null}
        </div>
      </section>
    </main>
  );
}
