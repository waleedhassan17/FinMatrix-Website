import { Font } from '@react-pdf/renderer';
import roboto400 from '@fontsource/roboto/files/roboto-latin-400-normal.woff?url';
import roboto500 from '@fontsource/roboto/files/roboto-latin-500-normal.woff?url';
import roboto700 from '@fontsource/roboto/files/roboto-latin-700-normal.woff?url';
import robotoMono400 from '@fontsource/roboto-mono/files/roboto-mono-latin-400-normal.woff?url';
import robotoMono700 from '@fontsource/roboto-mono/files/roboto-mono-latin-700-normal.woff?url';

import { typography } from '@/theme/tokens';

/** The app's typeface, embedded so a PDF looks the same on every machine. */
export const PDF_FONT_FAMILY = 'Roboto';

/**
 * Receipts are fixed-width text, the way a receipt printer prints: columns line
 * up by character, and the app lays out the same lines (src/utils/receiptLines.ts).
 */
export const PDF_MONO_FAMILY = 'Roboto Mono';

let registered = false;

export function registerPdfFonts(): void {
  if (registered) return;
  registered = true;
  Font.register({
    family: PDF_FONT_FAMILY,
    fonts: [
      { src: roboto400, fontWeight: typography.bodySm.fontWeight },
      { src: roboto500, fontWeight: typography.labelSm.fontWeight },
      { src: roboto700, fontWeight: typography.h3.fontWeight },
    ],
  });
  Font.register({
    family: PDF_MONO_FAMILY,
    fonts: [
      // The receipt's two weights: pdfWeight.regular and pdfWeight.bold.
      { src: robotoMono400, fontWeight: typography.bodySm.fontWeight },
      { src: robotoMono700, fontWeight: typography.h3.fontWeight },
    ],
  });
  // Never hyphenate: a split invoice number or customer name reads as a typo.
  Font.registerHyphenationCallback((word) => [word]);
}
