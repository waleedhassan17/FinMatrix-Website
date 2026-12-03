import { describe, expect, it } from 'vitest';

import { invoiceDocument } from '@/features/documents/documentBuilders';
import { companyForDocument } from '@/features/documents/documentModel';
import { fitParts, leftRight, receiptLines, wrapText } from '@/features/documents/receiptLines';
import type { Invoice } from '@/models/invoice';

const company = companyForDocument(
  {
    name: 'Al-Noor Traders',
    phone: '+92 42 3577 1234',
    email: 'sales@alnoor.pk',
    website: 'alnoor.pk',
    taxId: '1234567-8',
    address: { street: '14 Circular Road', city: 'Lahore', country: 'Pakistan' },
  } as never,
  'Al-Noor Traders',
);

const invoice = (over: Partial<Invoice> = {}): Invoice =>
  ({
    invoiceNumber: 'INV-2026-0047',
    customerName: 'Faisal General Store',
    issueDate: '2026-12-03',
    dueDate: '2026-12-10',
    status: 'sent',
    lines: [
      {
        id: 'l1',
        itemId: '',
        itemName: 'Basmati Rice 5kg (Super Kernel)',
        description: 'Basmati Rice 5kg (Super Kernel)',
        quantity: 2,
        unitPrice: 2450,
        taxRate: 0,
        amount: 4900,
      },
    ],
    subtotal: 4900,
    taxAmount: 0,
    discountType: 'none',
    discountValue: 0,
    discountAmount: 0,
    total: 4900,
    amountPaid: 0,
    balance: 4900,
    notes: '',
    ...over,
  }) as unknown as Invoice;

describe('wrapText', () => {
  it('breaks at spaces and never lets a line run past the width', () => {
    expect(wrapText('Goods once sold are not returnable.', 20)).toEqual(['Goods once sold are', 'not returnable.']);
    expect(wrapText('ABCDEFGHIJKLMNOPQRSTUVWXYZ', 10)).toEqual(['ABCDEFGHIJ', 'KLMNOPQRST', 'UVWXYZ']);
  });

  it('keeps a blank line as one empty line', () => {
    expect(wrapText('', 10)).toEqual(['']);
  });
});

describe('leftRight', () => {
  it('puts the label left and the value right, exactly the width', () => {
    const [line] = leftRight('Total', 'Rs 4,900.00', 32);
    expect(line).toHaveLength(32);
    expect(line.startsWith('Total')).toBe(true);
    expect(line.endsWith('Rs 4,900.00')).toBe(true);
  });

  it('keeps an indented label indented', () => {
    expect(leftRight('  2 x 2,450.00', '4,900.00', 32)[0].startsWith('  2 x')).toBe(true);
  });

  it('wraps a label too long to share the line, the value on its last line', () => {
    const lines = leftRight('Discount on the festival bulk order', 'Rs 125.00', 24);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.every((l) => l.length <= 24)).toBe(true);
    expect(lines[lines.length - 1].endsWith('Rs 125.00')).toBe(true);
  });
});

describe('fitParts', () => {
  it('breaks a letterhead line at its separators, not in the middle of one', () => {
    expect(fitParts('+92 42 3577 1234 · sales@alnoor.pk', 32)).toEqual(['+92 42 3577 1234', 'sales@alnoor.pk']);
    expect(fitParts('alnoor.pk · NTN 1234567-8', 32)).toEqual(['alnoor.pk · NTN 1234567-8']);
  });
});

describe('receiptLines', () => {
  for (const width of [42, 32]) {
    it(`never prints a line wider than ${width} characters`, () => {
      const lines = receiptLines(invoiceDocument(invoice(), company, null), width, 'Dec 3, 2026, 4:05 PM');
      expect(lines.every((l) => l.text.length <= width)).toBe(true);
    });
  }

  it('prints the company, the document, the line, the totals and a close', () => {
    const text = receiptLines(invoiceDocument(invoice(), company, null), 42)
      .map((l) => l.text)
      .join('\n');
    expect(text).toContain('Al-Noor Traders');
    expect(text).toContain('NTN 1234567-8');
    expect(text).toContain('INVOICE');
    expect(text).toContain('INV-2026-0047');
    expect(text).toContain('Bill to: Faisal General Store');
    expect(text).toContain('Basmati Rice 5kg (Super Kernel)');
    expect(text).toMatch(/2 x 2,450\.00 +4,900\.00/);
    expect(text).toMatch(/Balance due +Rs 4,900\.00/);
    expect(text).toContain('Thank you');
  });

  it('sets the totals the reader acts on in bold', () => {
    const lines = receiptLines(invoiceDocument(invoice(), company, null), 42);
    const bold = lines.filter((l) => l.bold).map((l) => l.text.trim());
    expect(bold.some((t) => t.startsWith('Total'))).toBe(true);
    expect(bold.some((t) => t.startsWith('Balance due'))).toBe(true);
  });

  it('writes Paid, Void and Draft as a line, since a faint stamp does not print on thermal paper', () => {
    const status = (s: string) =>
      receiptLines(invoiceDocument(invoice({ status: s as Invoice['status'] }), company, null), 42)
        .map((l) => l.text)
        .join('\n');
    expect(status('paid')).toContain('*** PAID ***');
    expect(status('void')).toContain('*** VOID ***');
    expect(status('draft')).toContain('*** DRAFT ***');
    expect(status('sent')).not.toContain('***');
  });
});
