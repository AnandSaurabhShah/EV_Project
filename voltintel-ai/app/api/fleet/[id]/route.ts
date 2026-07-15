import { NextResponse, type NextRequest } from "next/server";
import { withPermission } from "@/lib/auth/permissions";
import { getFleetVehicle } from "@/lib/services/domain-services";

export const runtime = "nodejs";

export const GET = withPermission<{ id: string }>("fleet", "read", async (_request: NextRequest, { params }) => {
  const vehicle = await getFleetVehicle(params.id);
  if (!vehicle) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Vehicle not found." } }, { status: 404 });
  return NextResponse.json(vehicle);
});
