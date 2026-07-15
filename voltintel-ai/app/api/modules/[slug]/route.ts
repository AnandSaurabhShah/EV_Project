import { NextResponse, type NextRequest } from "next/server";
import { moduleBySlug } from "@/lib/modules/catalog";
import { getModuleDataset } from "@/lib/services/module-data";
import { withPermission } from "@/lib/auth/permissions";

export const runtime = "nodejs";

export const GET = withPermission<{ slug: string }>("dashboard", "read", async (_request: NextRequest, { params, user }) => {
  const moduleItem = moduleBySlug(params.slug);
  if (!moduleItem) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Module not found." } }, { status: 404 });
  if (!user.permissions.includes(`${moduleItem.resource}:read`) && !user.permissions.includes(`${moduleItem.resource}:admin`)) {
    return NextResponse.json({ error: { code: "PERMISSION_DENIED", message: "This role cannot open that module." } }, { status: 403 });
  }
  return NextResponse.json(await getModuleDataset(params.slug));
});
