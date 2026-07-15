import { NextResponse } from "next/server";
import { withPermission } from "@/lib/auth/permissions";
import { getMaintenancePredictions } from "@/lib/services/domain-services";

export const runtime = "nodejs";

export const GET = withPermission("maintenance", "read", async () => NextResponse.json(await getMaintenancePredictions()));
