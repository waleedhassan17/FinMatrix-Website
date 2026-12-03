import { describe, expect, it, vi } from 'vitest';

// The browser build embeds fonts from Vite asset URLs, which Node cannot fetch.
// The sizes and the pairing, not the typeface, are under test here.
vi.mock('@/features/pdf/fonts', () => ({
  PDF_FONT_FAMILY: 'Helvetica',
  PDF_MONO_FAMILY: 'Courier',
  registerPdfFonts: () => undefined,
}));

import { PDFDict, PDFDocument, PDFName } from 'pdf-lib';

import { invoiceDocument } from '@/features/documents/documentBuilders';
import {
  batchDocumentsPdfBlob,
  documentPdfBlob,
  printNote,
  TOO_LONG_FOR_HALF,
} from '@/features/documents/documentPdf';
import { companyForDocument } from '@/features/documents/documentModel';
import type { PrintSetup } from '@/features/pdf/paper';
import type { Invoice } from '@/models/invoice';

const company = companyForDocument(null, 'Warehouse Co');

const line = (i: number) => ({
  id: `l${i}`,
  itemId: '',
  itemName: `Item ${i + 1}`,
  description: `Item ${i + 1}`,
  quantity: 1,
  unitPrice: 100,
  taxRate: 0,
  amount: 100,
});

const invoice = (lines: number, number = 'INV-1'): Invoice =>
  ({
    invoiceNumber: number,
    customerName: 'Faisal Traders',
    issueDate: '2026-12-03',
    dueDate: '2026-12-03',
    status: 'sent',
    lines: Array.from({ length: lines }, (_, i) => line(i)),
    subtotal: lines * 100,
    taxAmount: 0,
    discountType: 'none',
    discountValue: 0,
    discountAmount: 0,
    total: lines * 100,
    amountPaid: 0,
    balance: lines * 100,
    notes: '',
  }) as unknown as Invoice;

const doc = (lines: number, number?: string) => invoiceDocument(invoice(lines, number), company, null);
const setup = (over: Partial<PrintSetup>): PrintSetup => ({ sheet: 'a4', size: 'full', halfPagePaper: 'shared', ...over });

/** [width, height] of every page, rounded to a point. */
const pages = async (blob: Blob) => {
  const pdf = await PDFDocument.load(new Uint8Array(await blob.arrayBuffer()));
  return pdf.getPages().map((p) => [Math.round(p.getWidth()), Math.round(p.getHeight())]);
};

describe('print sizes', () => {
  it('prints a full page on A4, or on Letter', async () => {
    expect(await pages(await documentPdfBlob(doc(1), { setup: setup({}) }))).toEqual([[595, 842]]);
    expect(await pages(await documentPdfBlob(doc(1), { setup: setup({ sheet: 'letter' }) }))).toEqual([[612, 792]]);
  });

  it("prints a short invoice — the customer's copy only — on half of one sheet", async () => {
    const blob = await documentPdfBlob(doc(2), { setup: setup({ size: 'half' }) });
    expect(await pages(blob)).toEqual([[595, 842]]);
    expect(printNote(blob)).toBeUndefined();
    // One invoice drawn on the sheet, not a customer and an office copy.
    const pdf = await PDFDocument.load(new Uint8Array(await blob.arrayBuffer()));
    const xObjects = pdf.getPages()[0].node.Resources()?.lookup(PDFName.of('XObject'), PDFDict);
    expect(xObjects?.keys()).toHaveLength(1);
  });

  it('prints a half page alone on A5 when the printer holds A5', async () => {
    const blob = await documentPdfBlob(doc(2), { setup: setup({ size: 'half', halfPagePaper: 'own' }) });
    expect(await pages(blob)).toEqual([[595, 421]]);
  });

  it('prints an invoice too long for half a page on a full page, and says so', async () => {
    const blob = await documentPdfBlob(doc(40), { setup: setup({ size: 'half' }) });
    const sizes = await pages(blob);
    expect(sizes.every(([w, h]) => w === 595 && h === 842)).toBe(true);
    expect(printNote(blob)).toBe(TOO_LONG_FOR_HALF);
  });

  it('makes a receipt as long as its lines, on an 80 or 58 mm roll', async () => {
    const [[w80, short]] = await pages(await documentPdfBlob(doc(1), { setup: setup({ size: 'receipt80' }) }));
    const [[, long]] = await pages(await documentPdfBlob(doc(20), { setup: setup({ size: 'receipt80' }) }));
    const [[w58]] = await pages(await documentPdfBlob(doc(1), { setup: setup({ size: 'receipt58' }) }));
    expect(w80).toBe(227);
    expect(w58).toBe(164);
    expect(short).toBeLessThan(420);
    expect(long).toBeGreaterThan(short + 300);
  });
});

describe('printing several invoices', () => {
  it('pairs short invoices two to a sheet', async () => {
    const blob = await batchDocumentsPdfBlob([doc(1, 'A'), doc(2, 'B'), doc(1, 'C')], setup({ size: 'half' }));
    expect(await pages(blob)).toEqual([
      [595, 842],
      [595, 842],
    ]);
  });

  it('prints the long ones full-page after the pairs, and says so', async () => {
    const blob = await batchDocumentsPdfBlob([doc(1, 'A'), doc(40, 'B'), doc(1, 'C')], setup({ size: 'half' }));
    const sizes = await pages(blob);
    expect(sizes[0]).toEqual([595, 842]);
    expect(sizes.length).toBeGreaterThan(1);
    expect(printNote(blob)).toMatch(/1 invoice was too long/);
  });

  it('prints receipts one after another', async () => {
    const blob = await batchDocumentsPdfBlob([doc(1, 'A'), doc(1, 'B')], setup({ size: 'receipt58' }));
    expect((await pages(blob)).map(([w]) => w)).toEqual([164, 164]);
  });

  it('prints full pages one invoice to a page', async () => {
    const blob = await batchDocumentsPdfBlob([doc(1, 'A'), doc(1, 'B')], setup({}));
    expect(await pages(blob)).toEqual([
      [595, 842],
      [595, 842],
    ]);
  });
});
