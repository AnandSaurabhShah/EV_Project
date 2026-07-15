import { NextResponse, type NextRequest } from "next/server";
import { withPermission } from "@/lib/auth/permissions";
import { getReport } from "@/lib/services/report-service";

export const runtime = "nodejs";

export const GET = withPermission<{ id: string }>("reports", "read", async (request: NextRequest, { params }) => {
  const report = await getReport(params.id);
  if (!report) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Report not found." } }, { status: 404 });
  if (request.nextUrl.searchParams.get("download") === "1") {
    if (!report.fileData || !report.fileMime || !report.fileName) {
      return NextResponse.json({ error: { code: "REPORT_NOT_READY", message: "Report is not ready yet." } }, { status: 409 });
    }
    return new NextResponse(Buffer.from(report.fileData, "base64"), {
      headers: {
        "Content-Type": report.fileMime,
        "Content-Disposition": `attachment; filename="${report.fileName}"`
      }
    });
  }
  return NextResponse.json({
    id: report.id,
    type: report.type,
    format: report.format,
    status: report.status,
    fileName: report.fileName,
    downloadUrl: report.status === "ready" ? `/api/reports/${report.id}?download=1` : null,
    error: report.error
  });
});
