import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { withPermission } from "@/lib/auth/permissions";
import { generateReport } from "@/lib/services/report-service";

export const runtime = "nodejs";

const reportSchema = z.object({
  type: z.string().min(2).default("dashboard"),
  format: z.enum(["pdf", "csv", "xlsx"]).default("pdf")
});

export const POST = withPermission("reports", "export", async (request: NextRequest, { user }) => {
  const parsed = reportSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: { code: "INVALID_REPORT", message: "Invalid report request." } }, { status: 400 });
  const report = await generateReport({ ...parsed.data, userId: user.sub });
  return NextResponse.json({ reportId: report.id, status: report.status });
});
