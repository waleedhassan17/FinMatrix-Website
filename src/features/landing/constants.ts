// ═══════════════════════════════════════════════════════
// FinMatrix — public company and contact details
// ═══════════════════════════════════════════════════════
// THE ONE PLACE these live. FinMatrix is a product of Cron Technologies and is
// published on Google Play under that developer name, so every public page —
// the landing footer and FAQ, /privacy, /terms, /data-deletion, the sign-in
// footer — and the JSON-LD in index.html (injected from here by vite.config.ts)
// must show exactly these details, the same ones given in the Play Console
// trader declaration. Change them here and nowhere else.
//
// NO POSTAL ADDRESS AND NO PERSON'S NAME. The company is the contact; nothing
// here names who answers. When a postal address is published, set
// COMPANY_ADDRESS below — <CompanyAddress /> renders nothing while it is empty,
// and shows it on every page that renders it once it is set.

/** The company that provides FinMatrix. */
export const COMPANY_NAME = 'Cron Technologies';

/** The company's address for everything public. Spelled exactly as registered. */
export const COMPANY_EMAIL = 'crontechnolgies@gmail.com';

/** The business phone and WhatsApp, in E.164. */
export const COMPANY_PHONE = '+923124890176';

/** The same number grouped for reading. */
export const COMPANY_PHONE_DISPLAY = '+92 312 489 0176';

/** The company's own website. */
export const COMPANY_WEBSITE = 'https://www.crontechnologies.com';

/** Where FinMatrix itself lives — the origin for canonical URLs and the JSON-LD. */
export const PRODUCT_SITE = 'https://finmatrix.crontechnologies.com';

/**
 * The company's postal address. Empty on purpose until one is published:
 * <CompanyAddress /> renders nothing while this is empty.
 */
export const COMPANY_ADDRESS: string = '';

// ── The names the pages already import ────────────────────────────────────

/** Every public contact address, in display order. One: the company's. */
export const CONTACT_EMAILS = [COMPANY_EMAIL] as const;

/** Where a single link has to go — the legal pages, the FAQ card. */
export const CONTACT_EMAIL_PRIMARY = COMPANY_EMAIL;

/** Recipient list for a `mailto:`. */
export const CONTACT_EMAILS_MAILTO = CONTACT_EMAILS.join(',');

/** WhatsApp, in E.164 with the country code. The business number. */
export const CONTACT_WHATSAPP = COMPANY_PHONE;

/** The same number grouped for reading. */
export const CONTACT_WHATSAPP_DISPLAY = COMPANY_PHONE_DISPLAY;

/**
 * Where the company works from, stated quietly in the footer rather than the
 * hero. Not an address — a region.
 */
export const COMPANY_ORIGIN = 'Built in Pakistan · Working worldwide';
