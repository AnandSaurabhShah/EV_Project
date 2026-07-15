import { NextResponse, type NextRequest } from "next/server";
import { withPermission } from "@/lib/auth/permissions";
import { getDigitalTwinHistory } from "@/lib/services/domain-services";

export const runtime = "nodejs";

export const GET = withPermission<{ vehicleId: string }>("digital-twin", "read", async (request: NextRequest, { params }) => {
  return NextResponse.json(
    await getDigitalTwinHistory(params.vehicleId, request.nextUrl.searchParams.get("from"), request.nextUrl.searchParams.get("to"))
  );
});
