import { NextResponse, type NextRequest } from "next/server";
import { withPermission } from "@/lib/auth/permissions";
import { getBatteryHealth } from "@/lib/services/domain-services";

export const runtime = "nodejs";

export const GET = withPermission<{ packId: string }>("battery", "read", async (_request: NextRequest, { params }) => {
  const result = await getBatteryHealth(params.packId);
  if (!result.pack) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Battery pack not found." } }, { status: 404 });
  return NextResponse.json(result);
});
