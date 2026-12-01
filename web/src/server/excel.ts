import ExcelJS from "exceljs";

export type ExportColumn<T> = { header: string; value: (row: T) => string | number | null | undefined; width?: number };

export async function toXlsx<T>(sheet: string, columns: ExportColumn<T>[], rows: T[]) {
  const book = new ExcelJS.Workbook();
  const ws = book.addWorksheet(sheet);
  ws.columns = columns.map((c) => ({ header: c.header, width: c.width ?? 18 }));
  ws.getRow(1).font = { bold: true };
  for (const row of rows) ws.addRow(columns.map((c) => c.value(row) ?? ""));
  return Buffer.from(await book.xlsx.writeBuffer()).toString("base64");
}
