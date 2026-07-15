import { NextResponse, type NextRequest } from "next/server";
import { withPermission } from "@/lib/auth/permissions";
import { encodeSse, getInitialSnapshot, registerSseClient } from "@/lib/sse/broadcaster";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withPermission("dashboard", "read", async (request: NextRequest) => {
  const encoder = new TextEncoder();
  const channels = (request.nextUrl.searchParams.get("channels") ?? "fleet,alerts,simulation")
    .split(",")
    .map((channel) => channel.trim())
    .filter(Boolean);

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (eventName: string, data: unknown) => {
        controller.enqueue(encoder.encode(encodeSse(eventName, data)));
      };
      const unregister = registerSseClient(channels, send);
      send("snapshot", await getInitialSnapshot(channels));
      const ping = setInterval(() => {
        controller.enqueue(encoder.encode(`event: ping\ndata: ${JSON.stringify({ at: new Date().toISOString() })}\n\n`));
      }, 15000);
      request.signal.addEventListener("abort", () => {
        clearInterval(ping);
        unregister();
      });
    },
    cancel() {
      // The abort listener handles cleanup because it has access to the client callback.
    }
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive"
    }
  });
});
