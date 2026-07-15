import { NextResponse } from "next/server";
import { withPermission } from "@/lib/auth/permissions";
import { getSupplyChainGraph } from "@/lib/services/domain-services";

export const runtime = "nodejs";

export const GET = withPermission("supply-chain", "read", async () => NextResponse.json(await getSupplyChainGraph()));
