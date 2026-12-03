// Where the sign-in pages' help and privacy links go. Help is the company's
// public address (constants.ts) — it was support@finmatrix.pk, a domain nobody
// owns, so every message to it bounced.
import { COMPANY_EMAIL, PRODUCT_SITE } from '@/features/landing/constants';

export const AUTH_LINKS = {
  help: `mailto:${COMPANY_EMAIL}`,
  privacy: `${PRODUCT_SITE}/privacy`,
} as const;
