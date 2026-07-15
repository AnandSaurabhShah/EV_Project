"use client";

import { createContext, useContext } from "react";
import { useLiveChannel, type LiveStatus } from "@/lib/sse/use-live-channel";

type LiveContextValue = {
  data: Record<string, unknown>;
  status: LiveStatus;
  error: string | null;
};

const LiveContext = createContext<LiveContextValue | null>(null);

export function LiveProvider({ children }: { children: React.ReactNode }) {
  const live = useLiveChannel(["fleet", "alerts", "simulation", "notifications"]);
  return <LiveContext.Provider value={live}>{children}</LiveContext.Provider>;
}

export function useLive() {
  const context = useContext(LiveContext);
  if (!context) throw new Error("useLive must be used inside LiveProvider");
  return context;
}
