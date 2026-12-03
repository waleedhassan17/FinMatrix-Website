// ═══════════════════════════════════════════════════════
// FinMatrix — Phone validation + normalisation (any country)
// ═══════════════════════════════════════════════════════
// Mirror of the backend's src/common/validation/phone.ts and the app's
// src/utils/phone.ts (this is a copy). Keep the three in sync:
// the client validates so the user gets an instant, friendly message in the
// form, and normalises so the server is only ever sent the canonical shape it
// stores — E.164 (+<country code><number>, e.g. +971501234567).
//
// FinMatrix serves businesses in any country. Pakistani numbers keep their
// strict mobile/landline rules and every way they are typed:
//   03124890176 · +923124890176 · 923124890176 · 0312-4890176 · +92 312 4890176
// Any other country's number is valid E.164; the registration forms build it
// from a dial-code picker and the national number (joinPhone).

import { COUNTRIES } from '../config/countries';

/** Canonical mobile: +92 3XX XXXXXXX (Pakistani mobiles always start with 3). */
const PK_MOBILE_CANONICAL = /^\+923\d{9}$/;

/** Canonical landline: +92 <area, never starting with 3> <subscriber>. */
const PK_LANDLINE_CANONICAL = /^\+92(?!3)[2-9]\d{8,10}$/;

/**
 * Reduce anything the user typed to `+92XXXXXXXXXX`.
 *
 * Returns `undefined` for blank input so callers can omit the field entirely
 * rather than posting `''` — an empty string is not `undefined`, so the
 * server's `@IsOptional()` would not skip it and a blank optional phone
 * would fail validation.
 *
 * Unrecognised input comes back stripped but otherwise unchanged, so the
 * validators below can reject it with a friendly message instead of the
 * value being silently mangled.
 */
export function normalizePkPhone(raw: string | null | undefined): string | undefined {
  if (typeof raw !== 'string') return undefined;

  const stripped = raw.replace(/[\s\-().]/g, '');
  if (stripped === '') return undefined;

  if (/^0\d+$/.test(stripped)) return `+92${stripped.slice(1)}`;
  if (/^92\d+$/.test(stripped)) return `+${stripped}`;
  return stripped;
}

/** True for a valid Pakistani MOBILE number in any accepted input format. */
export function isValidPkMobile(raw: string | null | undefined): boolean {
  const n = normalizePkPhone(raw);
  return n !== undefined && PK_MOBILE_CANONICAL.test(n);
}

/** True for a valid Pakistani mobile OR landline in any accepted input format. */
export function isValidPkPhone(raw: string | null | undefined): boolean {
  const n = normalizePkPhone(raw);
  return (
    n !== undefined &&
    (PK_MOBILE_CANONICAL.test(n) || PK_LANDLINE_CANONICAL.test(n))
  );
}

/**
 * Canonical form → a readable local form for display only.
 *   +923124890176 → 0312 4890176
 *   +924235761234 → 042 35761234
 * Anything not recognisably Pakistani is returned untouched.
 */
export function formatPkPhoneForDisplay(raw: string | null | undefined): string {
  const n = normalizePkPhone(raw);
  if (!n) return '';
  if (PK_MOBILE_CANONICAL.test(n)) {
    const nsn = n.slice(3); // 3124890176
    return `0${nsn.slice(0, 3)} ${nsn.slice(3)}`;
  }
  if (PK_LANDLINE_CANONICAL.test(n)) {
    const nsn = n.slice(3);
    // Area codes are 2 digits for the big cities (21/42/51), 3 otherwise.
    const areaLen = ['21', '42', '51'].includes(nsn.slice(0, 2)) ? 2 : 3;
    return `0${nsn.slice(0, areaLen)} ${nsn.slice(areaLen)}`;
  }
  return raw ?? '';
}

/** The message to show when a mobile-only field fails. */
export const PK_MOBILE_MESSAGE =
  'Enter a valid Pakistani mobile number (e.g. 0312 3456789)';

/** The message to show when a field accepting landlines fails. */
export const PK_PHONE_MESSAGE =
  'Enter a valid Pakistani phone number (e.g. 0312 3456789 or 042 35761234)';

// ── Any country ────────────────────────────────────────────────────────────

/** Any country's number: "+", then 7-15 digits, never starting with 0. */
const E164 = /^\+[1-9]\d{6,14}$/;

/**
 * Reduce what the user typed to E.164. Like normalizePkPhone, plus the
 * international dialling prefix: "00 971 50…" is "+971 50…". A bare local
 * number starting with 0 is still read as Pakistani, as it always was.
 */
export function normalizePhone(raw: string | null | undefined): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const stripped = raw.replace(/[\s\-().]/g, '');
  if (stripped === '') return undefined;
  if (/^00[1-9]\d+$/.test(stripped)) return `+${stripped.slice(2)}`;
  return normalizePkPhone(stripped);
}

/**
 * True for a valid number from any country. +92 numbers must pass the
 * Pakistani rules (mobile only unless `allowLandline`); every other country's
 * number must be E.164.
 */
export function isValidPhone(
  raw: string | null | undefined,
  opts: { allowLandline?: boolean } = {},
): boolean {
  const n = normalizePhone(raw);
  if (!n) return false;
  if (n.startsWith('+92')) {
    return PK_MOBILE_CANONICAL.test(n) || (!!opts.allowLandline && PK_LANDLINE_CANONICAL.test(n));
  }
  return E164.test(n);
}

/** Dial codes, longest first, so "+1 868" (Trinidad) is not read as "+1". */
const DIAL_CODES = [...new Set(COUNTRIES.map(c => c.dialCode))].sort((a, b) => b.length - a.length);

/** Countries where the national number keeps its leading 0 after the code. */
const KEEPS_TRUNK_ZERO = new Set(['+39', '+378', '+379']);

/**
 * A dial code ("+971") and the number as typed locally ("050 123 4567") →
 * E.164 ("+971501234567"). The local trunk 0 is dropped, as it is when
 * dialling from abroad (Italy keeps it). Undefined when no number was typed.
 */
export function joinPhone(dialCode: string, national: string | null | undefined): string | undefined {
  let digits = (national ?? '').replace(/\D/g, '');
  if (!digits) return undefined;
  const code = dialCode.startsWith('+') ? dialCode : `+${dialCode}`;
  // Someone may type the whole international number into the local box.
  const codeDigits = code.slice(1);
  if ((national ?? '').trim().startsWith('+') && digits.startsWith(codeDigits)) {
    digits = digits.slice(codeDigits.length);
  }
  if (!KEEPS_TRUNK_ZERO.has(code)) digits = digits.replace(/^0+/, '');
  return `${code}${digits}`;
}

/**
 * A stored number split back into the dial code and the local part, for a
 * form that edits it: "+971501234567" → { dialCode: "+971", national:
 * "501234567" }. A number that matches no code keeps `fallbackDialCode`.
 */
export function splitPhone(
  raw: string | null | undefined,
  fallbackDialCode: string,
): { dialCode: string; national: string } {
  const n = normalizePhone(raw);
  if (!n || !n.startsWith('+')) return { dialCode: fallbackDialCode, national: (raw ?? '').trim() };
  // The fallback first: "+1" is shared by the US, Canada and the Caribbean.
  if (n.startsWith(fallbackDialCode)) return { dialCode: fallbackDialCode, national: n.slice(fallbackDialCode.length) };
  const code = DIAL_CODES.find(c => n.startsWith(c));
  return code ? { dialCode: code, national: n.slice(code.length) } : { dialCode: fallbackDialCode, national: n };
}

/**
 * A stored number for display: Pakistani numbers in the local form people
 * know ("0312 4890176"), every other country as "+971 501234567".
 */
export function formatPhoneForDisplay(raw: string | null | undefined): string {
  const n = normalizePhone(raw);
  if (!n) return '';
  if (n.startsWith('+92')) return formatPkPhoneForDisplay(n);
  const code = DIAL_CODES.find(c => n.startsWith(c));
  return code && E164.test(n) ? `${code} ${n.slice(code.length)}` : raw ?? '';
}

/** The message to show when a mobile-only field fails. */
export const MOBILE_MESSAGE = 'Enter a valid mobile number, with its country code if outside Pakistan';

/** The message to show when a field accepting landlines fails. */
export const PHONE_MESSAGE = 'Enter a valid phone number, with its country code if outside Pakistan';
