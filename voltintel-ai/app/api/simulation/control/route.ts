import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { withPermission } from "@/lib/auth/permissions";
import { controlSimulation } from "@/lib/services/domain-services";

export const runtime = "nodejs";

const controlSchema = z.object({
  mode: z.enum(["demo", "normal", "training", "stress", "custom"]).optional(),
  speedMultiplier: z.number().min(1).max(100).optional(),
  running: z.boolean().optional()
});

export const POST = withPermission("simulation", "write", async (request: NextRequest) => {
  const parsed = controlSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: { code: "INVALID_CONTROL", message: "Invalid simulation control payload." } }, { status: 400 });
  return NextResponse.json(await controlSimulation(parsed.data));
});
