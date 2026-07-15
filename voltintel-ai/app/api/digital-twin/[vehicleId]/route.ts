import { NextResponse, type NextRequest } from "next/server";
import { withPermission } from "@/lib/auth/permissions";
import { getDigitalTwin } from "@/lib/services/domain-services";

export const runtime = "nodejs";

export const GET = withPermission<{ vehicleId: string }>("digital-twin", "read", async (_request: NextRequest, { params }) => {
  const twin = await getDigitalTwin(params.vehicleId);
  if (!twin) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Digital twin not found." } }, { status: 404 });
  return NextResponse.json(twin);
});
