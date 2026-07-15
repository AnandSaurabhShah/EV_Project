import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { prisma } from "@/lib/db/prisma";
import { getModuleDataset } from "./module-data";

export type ReportRequest = {
  type: string;
  format: "pdf" | "csv" | "xlsx";
  userId?: string;
};

function csvEscape(value: unknown) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

async function buildCsv(type: string) {
  const dataset = await getModuleDataset(type);
  const keys = Object.keys(dataset.rows[0] ?? { message: "No rows" });
  const lines = [keys.join(","), ...dataset.rows.map((row) => keys.map((key) => csvEscape(row[key])).join(","))];
  return Buffer.from(lines.join("\n"), "utf8");
}

async function buildPdf(type: string) {
  const dataset = await getModuleDataset(type);
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([612, 792]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  page.drawText(`VoltIntel AI - ${dataset.title}`, { x: 48, y: 736, size: 18, font, color: rgb(0.08, 0.12, 0.2) });
  dataset.kpis.slice(0, 4).forEach((kpi, index) => {
    page.drawText(`${kpi.label}: ${kpi.value} | ${kpi.action}`, { x: 48, y: 690 - index * 28, size: 10, font, color: rgb(0.08, 0.12, 0.2) });
  });
  dataset.recommendations.slice(0, 3).forEach((recommendation, index) => {
    page.drawText(`${recommendation.agent}: ${recommendation.reasoning.slice(0, 90)}`, { x: 48, y: 540 - index * 38, size: 10, font, color: rgb(0.08, 0.12, 0.2) });
  });
  return Buffer.from(await pdf.save());
}

async function buildXlsx(type: string) {
  const dataset = await getModuleDataset(type);
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(dataset.title.slice(0, 30));
  const keys = Object.keys(dataset.rows[0] ?? { message: "No rows" });
  sheet.addRow(keys);
  dataset.rows.forEach((row) => sheet.addRow(keys.map((key) => row[key])));
  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

export async function generateReport(request: ReportRequest) {
  const report = await prisma.report.create({
    data: {
      userId: request.userId,
      type: request.type,
      format: request.format,
      status: "generating"
    }
  });

  try {
    const content =
      request.format === "pdf" ? await buildPdf(request.type) : request.format === "xlsx" ? await buildXlsx(request.type) : await buildCsv(request.type);
    const extension = request.format;
    const mime =
      request.format === "pdf"
        ? "application/pdf"
        : request.format === "xlsx"
          ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          : "text/csv";
    return prisma.report.update({
      where: { id: report.id },
      data: {
        status: "ready",
        fileName: `voltintel-${request.type}-${report.id.slice(0, 8)}.${extension}`,
        fileMime: mime,
        fileData: content.toString("base64")
      }
    });
  } catch (error) {
    return prisma.report.update({
      where: { id: report.id },
      data: {
        status: "failed",
        error: error instanceof Error ? error.message : "Report generation failed."
      }
    });
  }
}

export async function getReport(id: string) {
  return prisma.report.findFirst({ where: { id, deletedAt: null } });
}
