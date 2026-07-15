import { NextResponse } from "next/server";
import { withPermission } from "@/lib/auth/permissions";
import { rankSuppliers } from "@/lib/services/domain-services";

export const runtime = "nodejs";

export const GET = withPermission("procurement", "read", async () => NextResponse.json(await rankSuppliers()));
