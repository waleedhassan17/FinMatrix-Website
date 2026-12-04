import { Document, Page, Text } from '@react-pdf/renderer';

import type { DocumentModel } from '@/features/documents/documentModel';
import { receiptLines } from '@/features/documents/receiptLines';
import { PDF_MONO_FAMILY } from '@/features/pdf/fonts';
import { RECEIPT_COLUMNS, RECEIPT_WIDTH, type ReceiptSize } from '@/features/pdf/paper';
import { pdfWeight } from '@/features/pdf/pdfTheme';
import { colors } from '@/theme/tokens';

/** Roboto Mono's advance width, as a fraction of the font size. */
const MONO_ADVANCE = 0.6;

/** Side margin of the roll, in points: about 3.5 mm on 80 mm, 2.8 mm on 58 mm. */
const MARGIN: Record<ReceiptSize, number> = { receipt80: 10, receipt58: 8 };

/**
 * The line as drawn. @react-pdf drops leading spaces, which centre a line and
 * indent a quantity, so they become no-break spaces (the same width in a
 * monospace face). A blank line still takes its height.
 */
const printable = (text: string): string =>
  text.length === 0 ? '\u00a0' : text.replace(/^ +/, (lead) => '\u00a0'.repeat(lead.length));

/** The font size at which a line of `columns` characters fills the printable width. */
const receiptFontSize = (size: ReceiptSize): number => {
  const usable = RECEIPT_WIDTH[size] - 2 * MARGIN[size];
  // A hair under, so a full line never wraps on rounding.
  return Math.floor((usable / (RECEIPT_COLUMNS[size] * MONO_ADVANCE)) * 0.99 * 100) / 100;
};

/**
 * A document on an 80 mm or 58 mm receipt roll. The page has a width and no
 * height, so @react-pdf makes it exactly as long as its lines: a one-item sale
 * is a few centimetres of paper, not a sheet.
 */
export function ReceiptPdf({
  doc,
  size,
  generatedAt,
}: {
  doc: DocumentModel;
  size: ReceiptSize;
  generatedAt: string;
}) {
  return (
    <Document title={`${doc.kind} ${doc.number}`.trim()} author={doc.company.name} creator="FinMatrix" producer="FinMatrix">
      <ReceiptPage doc={doc} size={size} generatedAt={generatedAt} />
    </Document>
  );
}

/** One receipt — several of them, one after another, make a batch. */
export function ReceiptPage({
  doc,
  size,
  generatedAt,
}: {
  doc: DocumentModel;
  size: ReceiptSize;
  generatedAt: string;
}) {
  const lines = receiptLines(doc, RECEIPT_COLUMNS[size], generatedAt);
  return (
    <Page
      size={{ width: RECEIPT_WIDTH[size] }}
      style={{
        fontFamily: PDF_MONO_FAMILY,
        fontSize: receiptFontSize(size),
        lineHeight: 1.3,
        color: colors.receiptInk,
        backgroundColor: colors.receiptPaper,
        paddingHorizontal: MARGIN[size],
        paddingTop: 10,
        // The tear-off: a receipt printer cuts a little below the last line.
        paddingBottom: 18,
      }}
    >
      {lines.map((line, i) => (
        <Text key={i} style={{ fontWeight: line.bold ? pdfWeight.bold : pdfWeight.regular }}>
          {printable(line.text)}
        </Text>
      ))}
    </Page>
  );
}

export default ReceiptPdf;
