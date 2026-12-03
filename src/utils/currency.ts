// ═══════════════════════════════════════════════════════
// FinMatrix — The company's currency
// ═══════════════════════════════════════════════════════
// FinMatrix serves businesses in any country, and every amount a company sees
// is in its home currency (companies.home_currency, ISO 4217), which the
// session carries. It is set once at sign-in (and on session restore, company
// creation and a Company Profile save) so formatCurrency and the field labels
// follow it without every screen passing it.
//
//   PKR  "Rs 1,250.00"   unchanged for Pakistani companies
//   AED  "AED 1,250.00"  the ISO code everywhere else — unambiguous where "$"
//                        could be any of a dozen dollars
//   JPY  "JPY 1,250"     each currency with its own decimal places
//
// The app (src/utils/currency.ts) and the server (common/utils/
// currency-format.ts) apply the same rule.

export const DEFAULT_HOME_CURRENCY = 'PKR';

/** Currencies with no minor unit (ISO 4217 exponent 0). */
const ZERO_DECIMAL = new Set([
  'BIF', 'CLP', 'DJF', 'GNF', 'ISK', 'JPY', 'KMF', 'KRW', 'PYG', 'RWF',
  'UGX', 'UYI', 'VND', 'VUV', 'XAF', 'XOF', 'XPF',
]);

/** Currencies with three decimal places (ISO 4217 exponent 3). */
const THREE_DECIMAL = new Set(['BHD', 'IQD', 'JOD', 'KWD', 'LYD', 'OMR', 'TND']);

/** Where large amounts are read in lakh and crore rather than millions. */
const LAKH_CRORE = new Set(['PKR', 'INR', 'BDT', 'NPR', 'LKR']);

let current = DEFAULT_HOME_CURRENCY;

/** A valid ISO code, upper-cased; the default for anything else. */
export const normalizeCurrency = (code?: string | null): string => {
  const c = (code ?? '').trim().toUpperCase();
  return /^[A-Z]{3}$/.test(c) ? c : DEFAULT_HOME_CURRENCY;
};

/** Called when the session's company is known; reset (no argument) on sign-out. */
export const setHomeCurrency = (code?: string | null): void => {
  current = normalizeCurrency(code);
};

/** The signed-in company's currency, e.g. "AED". */
export const homeCurrency = (): string => current;

/** "Rs" for PKR, otherwise the ISO code — for labels such as "Debit (AED)". */
export const currencyLabel = (code: string = current): string =>
  code === 'PKR' ? 'Rs' : code;

/** The prefix an amount is written with: "Rs " or "AED ". */
export const currencyPrefix = (code: string = current): string =>
  `${currencyLabel(code)} `;

/** Decimal places the currency is written with: 0, 2 or 3. */
export const minorUnits = (code: string = current): number =>
  ZERO_DECIMAL.has(code) ? 0 : THREE_DECIMAL.has(code) ? 3 : 2;

/** True where large amounts are read in lakh and crore. */
export const readsLakhCrore = (code: string = current): boolean => LAKH_CRORE.has(code);
