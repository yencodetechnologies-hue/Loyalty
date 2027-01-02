import ExcelJS from "exceljs";
import { Response } from "express";

export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const escape = (value: unknown) => {
    const text = value == null ? "" : String(value);
    if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
    return text;
  };
  return `\uFEFF${[headers.join(","), ...rows.map((row) => headers.map((key) => escape(row[key])).join(","))].join("\r\n")}`;
}

export async function sendExport(
  res: Response,
  format: string,
  filename: string,
  rows: Record<string, unknown>[]
) {
  if (format === "xlsx") {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Report");
    if (rows.length) {
      const headers = Object.keys(rows[0]);
      sheet.columns = headers.map((key) => ({
        header: key,
        key,
        width: Math.min(
          48,
          Math.max(
            14,
            rows.reduce(
              (width, row) => Math.max(width, String(row[key] ?? "").length + 2),
              key.length + 2
            )
          )
        ),
      }));
      rows.forEach((row) => sheet.addRow(row));
      const header = sheet.getRow(1);
      header.font = { bold: true, color: { argb: "FFFFFFFF" } };
      header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF8735A5" } };
      header.alignment = { vertical: "middle" };
      header.height = 22;
      sheet.views = [{ state: "frozen", ySplit: 1 }];
      sheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: headers.length },
      };
    }
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}.xlsx"`);
    await workbook.xlsx.write(res);
    res.end();
    return;
  }
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}.csv"`);
  res.send(toCsv(rows));
}
