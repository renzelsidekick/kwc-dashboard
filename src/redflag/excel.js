// Excel reading and writing, loaded only when needed so the rest of the site stays quick.
import { parseWorkbook } from './logic.js';

const loadXlsx = () => import('xlsx');

export async function readReport(file) {
  const XLSX = await loadXlsx();
  return parseWorkbook(XLSX, await file.arrayBuffer(), file.name, file.lastModified);
}

// rows: array of arrays, first row is the header.
export async function downloadSheet(rows, fileName, sheetName = 'Clients') {
  const XLSX = await loadXlsx();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = rows[0].map((h) => ({ wch: Math.max(12, String(h).length + 2) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, fileName.replace(/[\\/:*?"<>|]/g, ''));
}
