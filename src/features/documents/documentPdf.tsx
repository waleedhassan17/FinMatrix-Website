import type { DocumentModel } from '@/features/documents/documentModel';
import type { JournalEntryDocument } from '@/features/documents/receiptBuilders';
import { isReceipt, sheetLayout, type PrintSetup, type SheetLayout } from '@/features/pdf/paper';
import { renderPdfBlob, type PdfElement } from '@/features/pdf/renderPdf';
import type { ReportPdfData } from '@/features/reports/reportPdfTable';

/** "Sep 13, 2026, 4:05 PM" — when this copy was produced. */
export const generatedStamp = (now: Date = new Date()): string =>
  now.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });

// ─── How a print came out ───────────────────────────────

/**
 * Why a PDF came out other than as asked — a document too long for half a
 * page prints on a full one. Kept beside the Blob rather than changing what
 * every caller gets back; DocumentActions reads it and says so.
 */
const notes = new WeakMap<Blob, string>();
export const printNote = (blob: Blob): string | undefined => notes.get(blob);
const withNote = (blob: Blob, note: string): Blob => {
  notes.set(blob, note);
  return blob;
};

export const TOO_LONG_FOR_HALF = 'Too long for half a page, so it printed on a full page.';

/**
 * A sheet document at the size `setup` asks for: full page, or half. A half
 * page is the customer's copy only — the business's record is FinMatrix
 * itself — on the top half of the printer's sheet with a line to cut along,
 * or alone on A5. A document that runs past half a page prints full-page
 * instead, so nothing is cut off.
 */
async function sheetPdf(
  build: (layout: SheetLayout) => Promise<PdfElement> | PdfElement,
  setup: PrintSetup | undefined,
): Promise<Blob> {
  const sheet = setup?.sheet ?? 'a4';
  if (setup?.size === 'half') {
    const half = await renderPdfBlob(() => build(sheetLayout(sheet, 'half')));
    const { composeSheets, pageCount } = await import('@/features/pdf/twoUp');
    if ((await pageCount(half)) === 1) {
      return setup.halfPagePaper === 'shared' ? composeSheets([{ halves: half }], sheet) : half;
    }
    return withNote(await renderPdfBlob(() => build(sheetLayout(sheet, 'full'))), TOO_LONG_FOR_HALF);
  }
  return renderPdfBlob(() => build(sheetLayout(sheet, 'full')));
}

// ─── Documents ──────────────────────────────────────────

/**
 * A priced document or receipt as a PDF, at the size `setup` asks for (a full
 * A4 page when it does not say). The template and the renderer load on first
 * use.
 *
 * `linePhotos` puts each line's item photo beside it — for the documents a
 * customer receives (estimate, invoice, sales order), and only where the
 * company has inventory. The photos are fetched now and embedded. Receipts
 * carry no photos.
 */
export const documentPdfBlob = (
  doc: DocumentModel,
  opts: { linePhotos?: boolean; setup?: PrintSetup } = {},
): Promise<Blob> => {
  const { setup } = opts;
  if (setup && isReceipt(setup.size)) {
    const size = setup.size;
    return renderPdfBlob(async () => {
      const { ReceiptPdf } = await import('@/features/pdf/ReceiptPdf');
      return <ReceiptPdf doc={doc} size={size} generatedAt={generatedStamp()} />;
    });
  }
  // Fetched once, however many times the sheet is drawn.
  let withPhotos: Promise<DocumentModel> | null = null;
  const photos = () =>
    (withPhotos ??= opts.linePhotos
      ? import('@/features/documents/lineImages').then((m) => m.attachLinePhotos(doc))
      : Promise.resolve(doc));
  return sheetPdf(async (layout) => {
    const [{ TransactionPdf }, d] = await Promise.all([import('@/features/pdf/TransactionPdf'), photos()]);
    return <TransactionPdf doc={d} generatedAt={generatedStamp()} layout={layout} />;
  }, setup);
};

/**
 * Several invoices in one PDF, for printing a day's run at once: two to a
 * sheet at half size, one per page at full size, one after another as
 * receipts. A half-size invoice too long for its half prints full-page, after
 * the halves.
 */
export async function batchDocumentsPdfBlob(docs: DocumentModel[], setup: PrintSetup): Promise<Blob> {
  const at = generatedStamp();
  if (isReceipt(setup.size)) {
    const size = setup.size;
    return renderPdfBlob(async () => {
      const [{ Document }, { ReceiptPage }] = await Promise.all([
        import('@react-pdf/renderer'),
        import('@/features/pdf/ReceiptPdf'),
      ]);
      return (
        <Document title="Receipts" creator="FinMatrix" producer="FinMatrix">
          {docs.map((d, i) => (
            <ReceiptPage key={i} doc={d} size={size} generatedAt={at} />
          ))}
        </Document>
      );
    });
  }

  const sheets = (list: DocumentModel[], layout: SheetLayout) =>
    renderPdfBlob(async () => {
      const [{ PdfFile }, { TransactionSheet }] = await Promise.all([
        import('@/features/pdf/components'),
        import('@/features/pdf/TransactionPdf'),
      ]);
      return (
        <PdfFile title="Invoices" author={list[0]?.company.name ?? 'FinMatrix'}>
          {list.map((d, i) => (
            <TransactionSheet key={i} doc={d} generatedAt={at} layout={layout} />
          ))}
        </PdfFile>
      );
    });

  const { composeSheets, concatPdfs, pageCount } = await import('@/features/pdf/twoUp');
  // Each invoice rendered on its own, so its footer counts its own pages.
  const each = async (list: DocumentModel[], layout: SheetLayout) => {
    const files: Blob[] = [];
    for (const d of list) files.push(await sheets([d], layout));
    return files;
  };

  if (setup.size !== 'half') return concatPdfs(await each(docs, sheetLayout(setup.sheet, 'full')));

  const halves: Blob[] = [];
  const tooLong: DocumentModel[] = [];
  for (const d of docs) {
    const half = await sheets([d], sheetLayout(setup.sheet, 'half'));
    if ((await pageCount(half)) === 1) halves.push(half);
    else tooLong.push(d);
  }
  const full = await each(tooLong, sheetLayout(setup.sheet, 'full'));
  const blob =
    setup.halfPagePaper === 'shared'
      ? await composeSheets([...halves.map((h) => ({ halves: h })), ...full.map((f) => ({ whole: f }))], setup.sheet)
      : await concatPdfs([...halves, ...full]);
  return tooLong.length > 0
    ? withNote(
        blob,
        `${tooLong.length} ${tooLong.length === 1 ? 'invoice was' : 'invoices were'} too long for half a page and printed on full pages at the end.`,
      )
    : blob;
}

/** A journal entry as a PDF, on the company's sheet. */
export const journalEntryPdfBlob = (doc: JournalEntryDocument, setup?: PrintSetup): Promise<Blob> =>
  renderPdfBlob(async () => {
    const { JournalEntryPdf } = await import('@/features/pdf/JournalEntryPdf');
    return <JournalEntryPdf doc={doc} generatedAt={generatedStamp()} layout={sheetLayout(setup?.sheet)} />;
  });

/**
 * A report or statement as a PDF, on the company's sheet. Delivery notes can
 * also print half-page; the long reports only ever ask for a full page.
 */
export const reportPdfBlob = (data: ReportPdfData, setup?: PrintSetup): Promise<Blob> =>
  sheetPdf(async (layout) => {
    const { ReportPdf } = await import('@/features/pdf/ReportPdf');
    return <ReportPdf data={data} generatedAt={generatedStamp()} layout={layout} />;
  }, setup);
