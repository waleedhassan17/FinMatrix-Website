// ═══════════════════════════════════════════════════════
// FinMatrix Web — Paper sizes for printed documents
// ═══════════════════════════════════════════════════════
// A company chooses how its documents print (company_settings.print_preferences
// on the server: FinMatrix-Backend src/common/pdf/paper-size.ts). The app has
// the same values in src/utils/documentPaper.ts — change all three together.
//
//   sheet          the paper an ordinary printer holds: A4, or US Letter
//   size           full sheet · half sheet · 80 mm / 58 mm receipt roll
//   halfPagePaper  a half page on the top half of the printer's sheet with a
//                  line to cut along ('shared'), or alone on A5 ('own')
//
// A half page is the customer's copy only: the business keeps its record in
// FinMatrix. Printed several at once (the invoices list), half pages fill both
// halves of a sheet. Receipts are exactly as long as their content.

import { countryByCode, countryByName } from '@/config/countries';

export type PaperSheet = 'a4' | 'letter';
export type DocumentSize = 'full' | 'half' | 'receipt80' | 'receipt58';
export type HalfPagePaper = 'shared' | 'own';
export type ReceiptSize = Extract<DocumentSize, 'receipt80' | 'receipt58'>;

/** company_settings.print_preferences. Every field optional: unset = default. */
export interface PrintPreferences {
  sheet?: PaperSheet;
  /** Default for invoices, payment receipts and credit memos. */
  salesSize?: DocumentSize;
  halfPagePaper?: HalfPagePaper;
}

/** Every size, for the documents handed over at a counter. */
export const SALES_SIZES: readonly DocumentSize[] = ['full', 'half', 'receipt80', 'receipt58'];
/** Full and half page, for documents a receipt would not suit. */
export const SHEET_SIZES: readonly DocumentSize[] = ['full', 'half'];
/** Full page only: long tables that half a page would cut up. */
export const FULL_ONLY: readonly DocumentSize[] = ['full'];

export const SIZE_LABEL: Record<DocumentSize, string> = {
  full: 'Full page',
  half: 'Half page',
  receipt80: 'Receipt · 80 mm',
  receipt58: 'Receipt · 58 mm',
};

const SIZE_HINT: Record<DocumentSize, string> = {
  full: 'A whole sheet. For long or formal documents.',
  half: "The customer's copy on half a sheet; cut along the line.",
  receipt80: 'A receipt-printer roll, only as long as the document.',
  receipt58: 'A small receipt roll, for handheld printers.',
};

/** One line on what a size prints — the half page as the company prints it. */
export const sizeHint = (size: DocumentSize, halfPagePaper: HalfPagePaper = 'shared'): string =>
  size === 'half' && halfPagePaper === 'own' ? 'Half a sheet, on its own A5 page.' : SIZE_HINT[size];

export const SHEET_LABEL: Record<PaperSheet, string> = {
  a4: 'A4',
  letter: 'Letter',
};

export const HALF_PAGE_LABEL: Record<HalfPagePaper, string> = {
  shared: 'Half of a full sheet',
  own: 'On A5 paper',
};

/** Width × height of each sheet, in points. */
export const SHEET_POINTS: Record<PaperSheet, readonly [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

/** Receipt roll widths in points (80 mm and 58 mm). */
export const RECEIPT_WIDTH: Record<ReceiptSize, number> = {
  receipt80: 226.77,
  receipt58: 164.41,
};

/** Characters per receipt line: the 48 / 32 a thermal printer prints, less the margins. */
export const RECEIPT_COLUMNS: Record<ReceiptSize, number> = {
  receipt80: 42,
  receipt58: 32,
};

export const isReceipt = (size: DocumentSize): size is ReceiptSize => size === 'receipt80' || size === 'receipt58';

/** The page a full or half sheet is laid out on: half keeps the width, halves the height. */
export const pagePoints = (sheet: PaperSheet, size: 'full' | 'half'): [number, number] => {
  const [w, h] = SHEET_POINTS[sheet];
  return size === 'half' ? [w, Math.round((h / 2) * 100) / 100] : [w, h];
};

/** How a full or half sheet is laid out: its page, and whether spacing is tightened. */
export interface SheetLayout {
  page: [number, number];
  /** Half a sheet: the same width, so the same columns — tighter vertical spacing. */
  compact: boolean;
}

export const sheetLayout = (sheet: PaperSheet = 'a4', size: 'full' | 'half' = 'full'): SheetLayout => ({
  page: pagePoints(sheet, size),
  compact: size === 'half',
});

/** Countries whose offices use US Letter rather than A4 (ISO codes). */
const LETTER_COUNTRIES = new Set([
  'US', 'CA', 'MX', 'PH', 'CL', 'CO', 'VE', 'GT', 'DO', 'CR', 'PA', 'SV', 'NI', 'HN', 'PR',
]);

/** The sheet a country's printers hold: Letter across most of the Americas, A4 elsewhere. */
export function defaultSheetFor(country: string | null | undefined): PaperSheet {
  const code = (countryByName(country) ?? countryByCode(country))?.code;
  return code && LETTER_COUNTRIES.has(code) ? 'letter' : 'a4';
}

/** What prints, once the device's choice, the company's and the defaults are weighed. */
export interface PrintSetup {
  sheet: PaperSheet;
  size: DocumentSize;
  halfPagePaper: HalfPagePaper;
}

const SIZES: readonly DocumentSize[] = SALES_SIZES;
const known = <T extends string>(v: unknown, of: readonly T[]): v is T =>
  typeof v === 'string' && (of as readonly string[]).includes(v);

/**
 * The size a document prints at: this device's last choice for the kind, else
 * the company's sales default (for the kinds that take it), else full page —
 * and never a size the document does not offer.
 */
export function resolvePrintSetup(input: {
  allowed: readonly DocumentSize[];
  /** This device's last choice for the document kind. */
  device?: DocumentSize | null;
  company?: PrintPreferences | null;
  /** Invoices, payment receipts and credit memos follow the company's sales size. */
  salesDocument?: boolean;
  country?: string | null;
}): PrintSetup {
  const { allowed, device, company } = input;
  const chosenSheet = company?.sheet;
  const sheet = known(chosenSheet, ['a4', 'letter'] as const) ? chosenSheet : defaultSheetFor(input.country);
  const chosenHalf = company?.halfPagePaper;
  const halfPagePaper = known(chosenHalf, ['shared', 'own'] as const) ? chosenHalf : 'shared';
  const candidates = [device, input.salesDocument ? company?.salesSize : undefined, 'full'];
  const size = candidates.find((c): c is DocumentSize => known(c, SIZES) && allowed.includes(c)) ?? 'full';
  return { sheet, size, halfPagePaper };
}
