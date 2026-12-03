import { Link } from 'react-router-dom';

import {
  COMPANY_EMAIL,
  COMPANY_NAME,
  COMPANY_PHONE,
  COMPANY_PHONE_DISPLAY,
  COMPANY_WEBSITE,
} from '@/features/landing/constants';

import { LegalLayout, LegalSection } from './LegalLayout';

const list = 'flex list-disc flex-col gap-xs pl-lg';
const link = 'text-primary underline';

/**
 * /terms. Plain terms for a business tool, written to promise only what the
 * team can keep by hand: no uptime figure, no automatic refunds, no backup
 * guarantee. Billing is disabled in this build, so payment terms stay generic.
 * When the service changes in a way these terms describe, change this page and
 * its date with it.
 */
export default function TermsPage() {
  const email = (
    <a className={link} href={`mailto:${COMPANY_EMAIL}`}>
      {COMPANY_EMAIL}
    </a>
  );
  const phone = (
    <a className={link} href={`tel:${COMPANY_PHONE}`}>
      {COMPANY_PHONE_DISPLAY}
    </a>
  );
  return (
    <LegalLayout title="Terms of service" updated="3 December 2026">
      <p>
        These terms apply to FinMatrix: the website, web app, mobile app and WhatsApp messaging that give businesses
        accounting, inventory, purchasing, payroll and delivery tools. By creating an account or using FinMatrix, you
        agree to them on behalf of yourself and the business you use it for.
      </p>

      <LegalSection title="Who provides FinMatrix">
        <p>
          FinMatrix is provided by{' '}
          <a className={link} href={COMPANY_WEBSITE}>
            {COMPANY_NAME}
          </a>{' '}
          (&ldquo;we&rdquo;, &ldquo;us&rdquo;). You can reach us at {email} or {phone}.
        </p>
      </LegalSection>

      <LegalSection title="Accounts and roles">
        <ul className={list}>
          <li>
            A business&apos;s account is opened by its owner. The owner can add team members and delivery riders and
            decides what each of them can see and do.
          </li>
          <li>
            The owner is responsible for who has access to the business&apos;s account, for removing people who should
            no longer have it, and for what is done in the account by the people they let in.
          </li>
          <li>
            Keep sign-in details private. If you think someone else has used your account, change your password and tell
            us.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Your data">
        <p>
          The business records you keep in FinMatrix &mdash; customers, suppliers, stock, transactions and the rest
          &mdash; belong to your business. We store and process them on your behalf, to provide FinMatrix to you, as
          described in our{' '}
          <Link className={link} to="/privacy">
            privacy policy
          </Link>
          . You are responsible for having the right to put that information into FinMatrix.
        </p>
      </LegalSection>

      <LegalSection title="Using FinMatrix">
        <p>Use FinMatrix lawfully and for your business&apos;s own records. Do not:</p>
        <ul className={list}>
          <li>try to reach accounts, data or parts of the service you have not been given access to;</li>
          <li>interfere with FinMatrix, overload it, or probe it for weaknesses without our written permission;</li>
          <li>use FinMatrix messaging to send spam or messages people have not agreed to receive;</li>
          <li>resell or copy the service, or use it to build a competing product.</li>
        </ul>
        <p>We may suspend an account that breaks these rules, and we will tell the owner why.</p>
      </LegalSection>

      <LegalSection title="Availability and backups">
        <p>
          We work to keep FinMatrix available and your data safe, but we do not promise that it will always be available
          or free of errors. It may be unavailable during maintenance or because of problems outside our control.
        </p>
        <p>
          Export the reports and records you are required to keep, or cannot do without, and keep your own copies.
          FinMatrix lets an owner download the company&apos;s data at any time.
        </p>
      </LegalSection>

      <LegalSection title="Subscriptions and payments">
        <p>
          Some or all of FinMatrix may require a paid plan after a free trial. If a plan applies to your business, its
          price, period and how to pay are shown to you or agreed with you before you pay. Fees already paid are not
          refundable unless we agree otherwise or the law requires it. If a plan ends without being renewed, the account
          may be paused until it is renewed; the owner can still download the company&apos;s data while it is paused.
        </p>
      </LegalSection>

      <LegalSection title="Ending your account">
        <p>
          You can stop using FinMatrix at any time. An owner can ask us to delete the business&apos;s account and data as
          described on our{' '}
          <Link className={link} to="/data-deletion">
            data deletion page
          </Link>
          . We may close an account that breaks these terms or stays unused and unpaid for a long time; we will tell the
          owner first where we can, so they can export their records.
        </p>
      </LegalSection>

      <LegalSection title="Limitation of liability">
        <p>
          FinMatrix is provided &ldquo;as is&rdquo;. You remain responsible for your business&apos;s accounts, tax filings
          and decisions, and for checking the figures you rely on. To the extent the law allows, we are not liable for
          indirect or consequential loss, such as lost profits, lost business or lost data, and our total liability to
          you for any claim is limited to the fees your business paid us for FinMatrix in the 12 months before the
          claim. Nothing in these terms limits liability that cannot be limited by law.
        </p>
      </LegalSection>

      <LegalSection title="Changes to these terms">
        <p>
          We may update these terms as FinMatrix changes. The date at the top shows when they last changed. If a change
          matters to how you use FinMatrix, we will tell account owners before it takes effect. Using FinMatrix after
          that means you accept the updated terms.
        </p>
      </LegalSection>

      <LegalSection title="Governing law">
        <p>These terms are governed by the laws of Pakistan, and its courts deal with any dispute about them.</p>
      </LegalSection>

      <LegalSection title="Contact us">
        <p>
          Questions about these terms: {email} or {phone}.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
