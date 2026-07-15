import { NextResponse, type NextRequest } from "next/server";
import { withPermission } from "@/lib/auth/permissions";
import { listFleet } from "@/lib/services/domain-services";

export const runtime = "nodejs";

export const GET = withPermission("fleet", "read", async () => NextResponse.json(await listFleet()));
