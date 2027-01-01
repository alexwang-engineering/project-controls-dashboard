import { encodeCsv, type CsvCellTrust } from "./safeCsvExport";

export function downloadText(fileName: string, text: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

/** One line per record. Text is made safe for a spreadsheet; numbers stay numbers. */
export function recordsToCsv<Row extends object>(
  columns: readonly (readonly [heading: string, key: keyof Row])[],
  records: readonly Row[],
): string {
  const isNumber = (key: keyof Row) =>
    records.every((row) => row[key] === undefined || typeof row[key] === "number");
  return encodeCsv(
    [
      columns.map(([heading]) => heading),
      ...records.map((row) => columns.map(([, key]) => String(row[key] ?? ""))),
    ],
    { columnTrust: columns.map(([, key]): CsvCellTrust => (isNumber(key) ? "trusted-scalar" : "untrusted-text")) },
  );
}
