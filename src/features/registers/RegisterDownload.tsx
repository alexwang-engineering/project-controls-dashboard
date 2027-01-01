import { Download } from "lucide-react";
import { downloadText, recordsToCsv } from "../../utils/downloadCsv";

/** Downloads the records shown in a register for use in a spreadsheet. */
export function RegisterDownload<Row extends object>({
  fileName,
  columns,
  records,
}: {
  fileName: string;
  columns: readonly (readonly [heading: string, key: keyof Row])[];
  records: readonly Row[];
}) {
  return (
    <button
      className="button button--secondary no-print"
      type="button"
      disabled={records.length === 0}
      onClick={() => downloadText(fileName, recordsToCsv(columns, records))}
    >
      <Download size={16} aria-hidden="true" /> Download as CSV
    </button>
  );
}
