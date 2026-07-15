import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { withPermission } from "@/lib/auth/permissions";
import { injectSimulation } from "@/lib/services/domain-services";

export const runtime = "nodejs";

const injectSchema = z.object({
  type: z.string().min(2),
  payload: z.record(z.unknown()).optional()
});

export const POST = withPermission("simulation", "write", async (request: NextRequest) => {
  const parsed = injectSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: { code: "INVALID_INJECTION", message: "Invalid injection payload." } }, { status: 400 });
  return NextResponse.json(await injectSimulation(parsed.data.type, parsed.data.payload ?? {}));
});
