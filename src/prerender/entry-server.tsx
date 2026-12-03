// ═══════════════════════════════════════════════════════
// FinMatrix Web — build-time prerender of the public pages
// ═══════════════════════════════════════════════════════
// Built by `vite build --ssr` and run by scripts/prerender.mjs after the client
// build. Renders the four public pages with react-dom/server so their full text
// is in the HTML a crawler, a store reviewer or a reader without JavaScript
// gets — Google Play and Meta open /privacy and /data-deletion that way.
//
// Each page renders inside a MemoryRouter rather than through router.tsx:
// createBrowserRouter needs a `document` the moment the module loads. The pages
// themselves are server-safe — browser APIs live in effects, Reveal only arms
// itself in the browser, and storage reads are guarded — so their output here
// is what the browser's first render draws, and main.tsx's createRoot replaces
// it with identical markup.

import type { ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { PRODUCT_SITE } from '@/features/landing/constants';
import LandingPage from '@/pages/LandingPage';
import DataDeletionPage from '@/pages/legal/DataDeletionPage';
import PrivacyPage from '@/pages/legal/PrivacyPage';
import TermsPage from '@/pages/legal/TermsPage';

export interface PrerenderPage {
  /** The route. */
  path: string;
  /** Where it is written, relative to dist/. */
  file: string;
  title: string;
  description: string;
  Page: ComponentType;
}

export const SITE = PRODUCT_SITE;

export const PAGES: PrerenderPage[] = [
  {
    path: '/',
    file: 'index.html',
    title: 'FinMatrix — Inventory, deliveries and accounting on one ledger',
    description:
      'FinMatrix runs inventory, purchasing, deliveries and accounting on one ledger, so your stock and your books hold the same number. Built for businesses that move physical goods.',
    Page: LandingPage,
  },
  {
    path: '/privacy',
    file: 'privacy/index.html',
    title: 'Privacy policy — FinMatrix',
    description:
      'What information FinMatrix, a product of Cron Technologies, holds, why, who it is shared with, and the choices you have.',
    Page: PrivacyPage,
  },
  {
    path: '/terms',
    file: 'terms/index.html',
    title: 'Terms of service — FinMatrix',
    description:
      'The terms for using FinMatrix, the business software provided by Cron Technologies.',
    Page: TermsPage,
  },
  {
    path: '/data-deletion',
    file: 'data-deletion/index.html',
    title: 'Deleting your data — FinMatrix',
    description: 'How to have your FinMatrix account and its data deleted, and what is kept.',
    Page: DataDeletionPage,
  },
];

/** The page's markup, for the inside of <div id="root">. */
export function render(page: PrerenderPage): string {
  const { Page } = page;
  return renderToString(
    <MemoryRouter initialEntries={[page.path]}>
      <Page />
    </MemoryRouter>,
  );
}
