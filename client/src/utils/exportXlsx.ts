/**
 * exportXlsx.ts — client-side OUTR workbook fallback
 * Full implementation will be added when the Spreadsheet View page is built.
 * This stub keeps type-imports valid across the codebase.
 */

/** Trigger a browser download of a Uint8Array blob as an .xlsx file */
export function downloadXlsx(data: Uint8Array, filename: string): void {
  const bytes = new Uint8Array(data);
  const blob = new Blob([bytes.buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
