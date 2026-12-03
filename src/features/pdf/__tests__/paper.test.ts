import { describe, expect, it } from 'vitest';

import {
  defaultSheetFor,
  FULL_ONLY,
  pagePoints,
  resolvePrintSetup,
  SALES_SIZES,
  SHEET_SIZES,
} from '@/features/pdf/paper';
import { mapPrintPreferences } from '@/networks/settings/printNetwork';

describe('paper', () => {
  it('uses Letter across the Americas listed and A4 elsewhere, by name or code', () => {
    expect(defaultSheetFor('United States')).toBe('letter');
    expect(defaultSheetFor('US')).toBe('letter');
    expect(defaultSheetFor('Canada')).toBe('letter');
    expect(defaultSheetFor('Pakistan')).toBe('a4');
    expect(defaultSheetFor('United Arab Emirates')).toBe('a4');
    expect(defaultSheetFor(null)).toBe('a4');
  });

  it('halves the sheet height and keeps its width', () => {
    expect(pagePoints('a4', 'full')).toEqual([595.28, 841.89]);
    expect(pagePoints('a4', 'half')).toEqual([595.28, 420.95]);
    expect(pagePoints('letter', 'half')).toEqual([612, 396]);
  });
});

describe('resolvePrintSetup', () => {
  it("prefers this device's choice, then the company's sales size, then full page", () => {
    const company = { salesSize: 'half' as const };
    expect(resolvePrintSetup({ allowed: SALES_SIZES, device: 'receipt80', company, salesDocument: true }).size).toBe(
      'receipt80',
    );
    expect(resolvePrintSetup({ allowed: SALES_SIZES, company, salesDocument: true }).size).toBe('half');
    expect(resolvePrintSetup({ allowed: SALES_SIZES }).size).toBe('full');
  });

  it('applies the sales size only to sales documents', () => {
    expect(resolvePrintSetup({ allowed: SHEET_SIZES, company: { salesSize: 'half' } }).size).toBe('full');
  });

  it('never picks a size the document does not offer', () => {
    expect(resolvePrintSetup({ allowed: SHEET_SIZES, device: 'receipt58' }).size).toBe('full');
    expect(
      resolvePrintSetup({ allowed: FULL_ONLY, company: { salesSize: 'receipt80' }, salesDocument: true }).size,
    ).toBe('full');
  });

  it("takes the company's sheet, else its country's", () => {
    expect(resolvePrintSetup({ allowed: FULL_ONLY, country: 'United States' }).sheet).toBe('letter');
    expect(resolvePrintSetup({ allowed: FULL_ONLY, company: { sheet: 'a4' }, country: 'United States' }).sheet).toBe(
      'a4',
    );
    expect(resolvePrintSetup({ allowed: FULL_ONLY }).halfPagePaper).toBe('shared');
  });
});

describe('mapPrintPreferences', () => {
  it('keeps the choices it knows and drops the rest', () => {
    expect(mapPrintPreferences({ sheet: 'letter', salesSize: 'tiny', halfPagePaper: 'own' })).toEqual({
      sheet: 'letter',
      halfPagePaper: 'own',
    });
    expect(mapPrintPreferences(null)).toEqual({});
  });
});
