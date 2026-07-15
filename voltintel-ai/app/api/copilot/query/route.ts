import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { withPermission } from "@/lib/auth/permissions";
import { askCopilot } from "@/lib/services/domain-services";

export const runtime = "nodejs";

const querySchema = z.object({ query: z.string().min(2) });

export const POST = withPermission("copilot", "read", async (request: NextRequest) => {
  const parsed = querySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: { code: "INVALID_QUERY", message: "Enter a Copilot question." } }, { status: 400 });
  return NextResponse.json(await askCopilot(parsed.data.query));
});
