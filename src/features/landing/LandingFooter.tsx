// ═══════════════════════════════════════════════════════
// FinMatrix Web — Footer
// ═══════════════════════════════════════════════════════
// The product's dark navy. Says who provides FinMatrix — Cron Technologies —
// and how to reach the company, with the details from constants.ts (the same
// ones as the Google Play trader declaration).
//
// Every link goes somewhere real. A footer full of href="#" placeholders looks
// complete in a screenshot and is broken the moment anyone clicks.

import { Globe2, Mail, MessageCircle, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Logo } from '@/components/brand/Logo';
import { CompanyAddress } from '@/features/landing/CompanyAddress';
import {
  COMPANY_NAME,
  COMPANY_ORIGIN,
  COMPANY_WEBSITE,
  CONTACT_EMAILS,
  CONTACT_WHATSAPP,
  CONTACT_WHATSAPP_DISPLAY,
} from '@/features/landing/constants';
import { normalizeWhatsappPhone } from '@/features/share/shareDocument';

const PRODUCT = [
  { label: 'Features', href: '#modules' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'How it holds up', href: '#how-it-holds-up' },
  // BILLING-DISABLED BUILD: dead anchor, see LandingPage.
  // { label: 'Pricing', href: '#pricing' },
  { label: 'Questions', href: '#faq' },
];

const linkClass = 'text-body-sm text-white/65 transition-colors hover:text-text-inverse';

/** Opens a chat with the number, country code first — wa.me wants no leading 0. */
const WHATSAPP_HREF = `https://wa.me/${normalizeWhatsappPhone(CONTACT_WHATSAPP) ?? ''}`;

export function LandingFooter() {
  return (
    <footer className="relative isolate overflow-hidden bg-header text-text-inverse">

      <div className="mx-auto max-w-[1280px] px-xl pt-xxxxl pb-xl lg:pt-section">
        <div className="grid gap-xxxl md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <Logo tone="light" />
            <p className="mt-lg max-w-[380px] text-body-sm text-white/65">
              Accounting, inventory, purchasing and deliveries on one ledger, for
              businesses that move physical stock.
            </p>
            {/* Origin, kept and kept quiet. It used to read "Built in Pakistan ·
                Prices in PKR" — a single currency stated as a fact is a hard
                ceiling on who the page is addressed to. */}
            <p className="mt-lg inline-flex items-center gap-xs rounded-full border border-white/10 bg-white/5 px-sm py-xxs text-label-sm text-white/70">
              <Globe2 className="size-3.5 text-success-bright" aria-hidden="true" />
              {COMPANY_ORIGIN}
            </p>
          </div>

          <nav aria-labelledby="footer-product">
            <p id="footer-product" className="text-overline text-white/45">
              Product
            </p>
            <ul className="mt-md flex flex-col gap-sm">
              {PRODUCT.map((link) => (
                <li key={link.label}>
                  <a href={link.href} className={linkClass}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-labelledby="footer-contact">
            <p id="footer-contact" className="text-overline text-white/45">
              Contact
            </p>
            {/* The company's email first, its business WhatsApp under it. No
                person is named: the company is the contact. */}
            <ul className="mt-md flex flex-col gap-sm">
              {CONTACT_EMAILS.map((email) => (
                <li key={email}>
                  <a
                    href={`mailto:${email}`}
                    className={`flex items-center gap-xs ${linkClass}`}
                  >
                    <Mail className="size-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{email}</span>
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={WHATSAPP_HREF}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Chat on WhatsApp: ${CONTACT_WHATSAPP_DISPLAY}`}
                  className={`flex items-center gap-xs ${linkClass}`}
                >
                  <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
                  <span className="tabular">{CONTACT_WHATSAPP_DISPLAY}</span>
                </a>
              </li>

              <li className="mt-xs flex flex-wrap items-center gap-x-md gap-y-xs">
                <Link to="/get-started" className={linkClass}>
                  Sign in
                </Link>
                <Link to="/register" className={linkClass}>
                  Create an account
                </Link>
              </li>
            </ul>
            {/* Renders nothing until constants.ts has an address. */}
            <CompanyAddress className="mt-md text-body-sm not-italic text-white/65" />
          </nav>
        </div>

        <div className="mt-xxxl flex flex-col gap-sm border-t border-white/10 pt-lg md:flex-row md:items-center md:justify-between">
          <p className="flex flex-wrap items-center gap-x-md gap-y-xs text-caption text-white/50">
            <span>
              © {new Date().getFullYear()}{' '}
              <a href={COMPANY_WEBSITE} className="underline-offset-2 hover:text-text-inverse hover:underline">
                {COMPANY_NAME}
              </a>
              . FinMatrix is a product of {COMPANY_NAME}.
            </span>
            <Link to="/privacy" className="hover:text-text-inverse">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-text-inverse">
              Terms
            </Link>
            <Link to="/data-deletion" className="hover:text-text-inverse">
              Data deletion
            </Link>
          </p>
          <p className="flex items-center gap-xs text-caption text-white/50">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Role-based access, enforced on the server
          </p>
        </div>
      </div>
    </footer>
  );
}

export default LandingFooter;
