"use client";

import { useEffect, useMemo, useState } from "react";

export type LiveStatus = "connecting" | "open" | "error";

export type LivePayload = Record<string, unknown>;

export function useLiveChannel(channels: string[]) {
  const channelKey = useMemo(() => channels.join(","), [channels]);
  const [data, setData] = useState<LivePayload>({});
  const [status, setStatus] = useState<LiveStatus>("connecting");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setStatus("connecting");
    setError(null);
    const source = new EventSource(`/api/live?channels=${encodeURIComponent(channelKey)}`);

    source.onopen = () => {
      setStatus("open");
      setError(null);
    };

    source.onerror = () => {
      setStatus(source.readyState === EventSource.CLOSED ? "error" : "connecting");
      setError("reconnecting...");
    };

    source.addEventListener("snapshot", (event) => {
      setData(JSON.parse((event as MessageEvent).data));
    });

    source.addEventListener("update", (event) => {
      const message = JSON.parse((event as MessageEvent).data) as { channel: string; payload: unknown };
      setData((current) => ({ ...current, [message.channel]: message.payload }));
    });

    return () => {
      source.close();
    };
  }, [channelKey]);

  return { data, status, error };
}
