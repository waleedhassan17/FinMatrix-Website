// ═══════════════════════════════════════════════════════
// FinMatrix Web — How the company's documents print
// ═══════════════════════════════════════════════════════
// company_settings.print_preferences, through GET / PATCH /settings. Anyone in
// the company reads it (staff print too); only an owner changes it. The server
// merges a PATCH into what is stored, so a save sends only what changed.

import type { DocumentSize, HalfPagePaper, PaperSheet, PrintPreferences } from '@/features/pdf/paper';
import { api, toApiError, unwrapEnvelope } from '@/networks/network/apiHelpers';

const SHEETS: readonly PaperSheet[] = ['a4', 'letter'];
const SIZES: readonly DocumentSize[] = ['full', 'half', 'receipt80', 'receipt58'];
const HALVES: readonly HalfPagePaper[] = ['shared', 'own'];

const pick = <T extends string>(v: unknown, of: readonly T[]): T | undefined =>
  typeof v === 'string' && (of as readonly string[]).includes(v) ? (v as T) : undefined;

/** Only the choices the company actually made, each one known. */
export const mapPrintPreferences = (raw: unknown): PrintPreferences => {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const out: PrintPreferences = {};
  const sheet = pick(r.sheet, SHEETS);
  const salesSize = pick(r.salesSize, SIZES);
  const halfPagePaper = pick(r.halfPagePaper, HALVES);
  if (sheet) out.sheet = sheet;
  if (salesSize) out.salesSize = salesSize;
  if (halfPagePaper) out.halfPagePaper = halfPagePaper;
  return out;
};

const fromSettings = (data: unknown): PrintPreferences =>
  mapPrintPreferences((unwrapEnvelope(data) as Record<string, unknown> | null)?.printPreferences);

export const getPrintPreferences = async (): Promise<PrintPreferences> => {
  try {
    const response = await api.get('/settings');
    return fromSettings(response.data);
  } catch (e) {
    throw toApiError(e);
  }
};

/** Owner only. Sends just the choices that change; the server keeps the rest. */
export const savePrintPreferences = async (changes: PrintPreferences): Promise<PrintPreferences> => {
  try {
    const response = await api.patch('/settings', { printPreferences: changes });
    return fromSettings(response.data);
  } catch (e) {
    throw toApiError(e);
  }
};
