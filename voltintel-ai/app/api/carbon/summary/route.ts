import { NextResponse } from "next/server";
import { withPermission } from "@/lib/auth/permissions";
import { getCarbonSummary } from "@/lib/services/domain-services";

export const runtime = "nodejs";

export const GET = withPermission("carbon", "read", async () => NextResponse.json(await getCarbonSummary()));
