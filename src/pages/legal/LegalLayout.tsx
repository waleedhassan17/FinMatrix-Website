import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { Logo } from '@/components/brand/Logo';
import { CompanyAddress } from '@/features/landing/CompanyAddress';
import {
  COMPANY_EMAIL,
  COMPANY_NAME,
  COMPANY_PHONE,
  COMPANY_PHONE_DISPLAY,
  COMPANY_WEBSITE,
} from '@/features/landing/constants';

/**
 * The frame for FinMatrix's public legal pages (/privacy, /terms,
 * /data-deletion). Public on purpose: Google Play and Meta's WhatsApp Business
 * Platform need to open them without an account, and they are prerendered at
 * build time (scripts/prerender.mjs) so they read without JavaScript.
 *
 * Every page ends with who provides FinMatrix and how to reach them — the same
 * details as the Play Console trader declaration, from constants.ts.
 */
export function LegalLayout({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border-light bg-surface">
        <div className="mx-auto flex max-w-[760px] items-center justify-between px-lg py-md">
          <Link to="/" aria-label="FinMatrix home">
            <Logo tone="dark" />
          </Link>
          <nav className="flex gap-md text-body-sm text-text-secondary">
            <Link to="/privacy" className="hover:text-text-primary">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-text-primary">
              Terms
            </Link>
            <Link to="/data-deletion" className="hover:text-text-primary">
              Data deletion
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[760px] px-lg py-xxl">
        <h1 className="text-h1 text-text-primary">{title}</h1>
        <p className="mt-xs text-body-sm text-text-tertiary">Last updated {updated}</p>
        <div className="mt-xl flex flex-col gap-xl text-body-md text-text-secondary">{children}</div>
        <p className="mt-xxl border-t border-border-light pt-lg text-body-sm text-text-secondary">
          Questions about this page:{' '}
          <a className="text-primary underline" href={`mailto:${COMPANY_EMAIL}`}>
            {COMPANY_EMAIL}
          </a>
        </p>
        <CompanyLine />
      </main>
    </div>
  );
}

/** "FinMatrix is a product of Cron Technologies · email · phone" (+ address, once set). */
export function CompanyLine() {
  return (
    <div className="mt-md text-body-sm text-text-tertiary">
      <p>
        FinMatrix is a product of{' '}
        <a className="text-text-secondary underline" href={COMPANY_WEBSITE}>
          {COMPANY_NAME}
        </a>
        {' · '}
        <a className="text-text-secondary underline" href={`mailto:${COMPANY_EMAIL}`}>
          {COMPANY_EMAIL}
        </a>
        {' · '}
        <a className="text-text-secondary underline" href={`tel:${COMPANY_PHONE}`}>
          {COMPANY_PHONE_DISPLAY}
        </a>
      </p>
      <CompanyAddress className="mt-xxs not-italic" />
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-sm">
      <h2 className="text-h3 text-text-primary">{title}</h2>
      {children}
    </section>
  );
}
