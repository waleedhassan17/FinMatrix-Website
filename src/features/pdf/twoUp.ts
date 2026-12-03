// ═══════════════════════════════════════════════════════
// FinMatrix Web — Two half pages on one sheet
// ═══════════════════════════════════════════════════════
// A half-page document is printed on a printer holding A4 (or Letter) by
// placing it on the sheet — top half, then bottom — with a dashed line to cut
// along. One invoice takes the top half; invoices printed together take both,
// two to a sheet.
//
// pdf-lib is loaded on first use, like @react-pdf: nothing pays for it until
// someone prints a half page.

import { SHEET_POINTS, type PaperSheet } from '@/features/pdf/paper';

/** Pages in a PDF. */
export async function pageCount(pdf: Blob | Uint8Array): Promise<number> {
  const { PDFDocument } = await import('pdf-lib');
  const bytes = pdf instanceof Uint8Array ? pdf : new Uint8Array(await pdf.arrayBuffer());
  return (await PDFDocument.load(bytes)).getPageCount();
}

/** A part of the finished file: half pages to pair, or whole pages to keep as they are. */
export type SheetPart = { halves: Blob } | { whole: Blob };

/**
 * One PDF on `sheet`: the half pages of every `halves` part paired two to a
 * sheet in order, then every `whole` part's pages as they are. A last half
 * with no partner still gets its sheet, cut line and all.
 */
export async function composeSheets(parts: SheetPart[], sheet: PaperSheet): Promise<Blob> {
  const { PDFDocument, rgb } = await import('pdf-lib');
  const out = await PDFDocument.create();
  const [width, height] = SHEET_POINTS[sheet];
  const middle = height / 2;

  const halves = [];
  for (const part of parts) {
    if (!('halves' in part)) continue;
    const src = await PDFDocument.load(new Uint8Array(await part.halves.arrayBuffer()));
    halves.push(...(await out.embedPdf(src, src.getPageIndices())));
  }
  for (let i = 0; i < halves.length; i += 2) {
    const page = out.addPage([width, height]);
    const [top, bottom] = [halves[i], halves[i + 1]];
    // Each half is drawn at its own size, centred across the sheet's width.
    page.drawPage(top, { x: (width - top.width) / 2, y: middle });
    if (bottom) page.drawPage(bottom, { x: (width - bottom.width) / 2, y: middle - bottom.height });
    page.drawLine({
      start: { x: 14, y: middle },
      end: { x: width - 14, y: middle },
      thickness: 0.5,
      color: rgb(0.62, 0.66, 0.7),
      dashArray: [5, 4],
    });
  }

  for (const part of parts) {
    if (!('whole' in part)) continue;
    const src = await PDFDocument.load(new Uint8Array(await part.whole.arrayBuffer()));
    for (const page of await out.copyPages(src, src.getPageIndices())) out.addPage(page);
  }

  const bytes = await out.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

/** One PDF of every part's pages, one after another (receipts in a batch). */
export async function concatPdfs(parts: Blob[]): Promise<Blob> {
  const { PDFDocument } = await import('pdf-lib');
  const out = await PDFDocument.create();
  for (const part of parts) {
    const src = await PDFDocument.load(new Uint8Array(await part.arrayBuffer()));
    for (const page of await out.copyPages(src, src.getPageIndices())) out.addPage(page);
  }
  const bytes = await out.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
