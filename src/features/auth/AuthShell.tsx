// ═══════════════════════════════════════════════════════
// FinMatrix Web — Auth frame
// ═══════════════════════════════════════════════════════
// Every unauthenticated screen sits in this: sign-in (both doors), signup,
// password reset, email verification, account status and the role picker.
//
// TWO LAYOUTS, chosen by `width`:
//
//   'sm'  SPLIT SCREEN. A flat navy brand panel (~44%) beside the form — the
//         same navy as the app's headers. Below `lg` the panel is hidden and a
//         navy band sits behind the top of the card instead.
//   'lg'  A navy band with the card lifted over its edge. The role picker lays
//         two large cards side by side and needs its full 880px.
//
// `accent` picks the panel's copy: the owner's door or the staff workspace;
// the eyebrow above the form title names the portal. One navy throughout: no
// glows, grid lines or grain, no invented dashboard figures, no coloured
// stripe on the staff card. The submit button stays navy — the product has one
// action colour.
//
// THE BRAND PANEL IS BOUND BY TWO TESTS, and neither is obvious:
//
//   - It contains NO routes. roleSelect.test.tsx asserts its page has exactly one;
//     loginPortals.test.tsx asserts the staff door has none at all. The help
//     and privacy links (AuthLegal) are external — mail and the policy page.
//   - jsdom applies no CSS, so the `hidden lg:flex` panel is still in the DOM and
//     its text is still in `textContent`. The staff door bans /forgot/, /sign ?up/,
//     /create … account/, /invite/, /join/, /new to finmatrix/ and
//     /start a business/ — and `getByText(/team member portal/i)` throws on a
//     second match, so the teal panel must not repeat the eyebrow's phrase.

import { Check } from 'lucide-react';
import type { ReactNode } from 'react';

import { Logo } from '@/components/brand/Logo';
import { cn } from '@/lib/cn';

import { AUTH_LINKS } from './authLinks';

type Accent = 'navy' | 'teal';

const PANEL: Record<Accent, { overline: string; title: string; points: string[] }> = {
  navy: {
    overline: 'Warehouse and distribution',
    title: 'Your stock and your books, finally the same number.',
    points: [
      'Inventory tied to the ledger',
      'Approvals before anything posts',
      'Web and Android, one set of records',
    ],
  },
  teal: {
    overline: 'Staff workspace',
    title: 'Everything your role needs, and nothing it doesn’t.',
    points: [
      'Sales, stock and deliveries in one place',
      'Anything that moves money goes to your owner',
      'Your owner manages your account and password',
    ],
  },
};

/** Always drawn on the navy ground in this frame. Deliberately not a link. */
function Wordmark() {
  return <Logo tone="light" />;
}

/**
 * © year · Help · Privacy. External only (mail and the policy page), so the
 * doors' "no route out" rules still hold — see the tests named above.
 */
export function AuthLegal({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const link =
    tone === 'dark'
      ? 'text-white/75 hover:text-white'
      : 'text-text-secondary hover:text-text-primary';
  return (
    <p
      className={cn(
        'flex flex-wrap items-center gap-x-sm gap-y-xxs text-caption',
        tone === 'dark' ? 'text-white/55' : 'text-text-tertiary',
      )}
    >
      <span>© {new Date().getFullYear()} FinMatrix</span>
      <span aria-hidden="true">·</span>
      <a className={cn('underline-offset-2 hover:underline', link)} href={AUTH_LINKS.help}>
        Help
      </a>
      <span aria-hidden="true">·</span>
      <a
        className={cn('underline-offset-2 hover:underline', link)}
        href={AUTH_LINKS.privacy}
        target="_blank"
        rel="noopener noreferrer"
      >
        Privacy
      </a>
    </p>
  );
}

function BrandPanel({ accent }: { accent: Accent }) {
  const copy = PANEL[accent];

  return (
    <aside
      className={cn(
        'relative hidden overflow-hidden bg-header text-text-inverse',
        'lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:justify-between lg:gap-xxl lg:p-xxxxl',
      )}
    >
      <Wordmark />

      <div className="max-w-[440px]">
        <p className="text-label-md text-white/70">{copy.overline}</p>
        {/* A <p>, not a heading: the page's <h1> is the form's title. */}
        <p className="mt-sm text-display-sm text-text-inverse">{copy.title}</p>

        <ul className="mt-xl flex flex-col gap-md">
          {copy.points.map((point) => (
            <li key={point} className="flex items-start gap-sm text-body-md text-white/80">
              <Check className="mt-[3px] size-4 shrink-0 text-white/60" aria-hidden="true" />
              {point}
            </li>
          ))}
        </ul>
      </div>

      <AuthLegal tone="dark" />
    </aside>
  );
}

function CardHeading({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: ReactNode;
  title: string;
  subtitle?: ReactNode;
}) {
  return (
    <>
      {eyebrow && <p className="mb-xxs text-label-md text-text-secondary">{eyebrow}</p>}
      <h1 className="text-display-sm text-text-primary">{title}</h1>
      {subtitle && <p className="mt-xs text-body-md text-text-secondary">{subtitle}</p>}
    </>
  );
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  eyebrow,
  accent = 'navy',
  width = 'sm',
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** Small label above the title — names the portal on the staff door. */
  eyebrow?: ReactNode;
  accent?: Accent;
  width?: 'sm' | 'lg';
}) {
  if (width === 'lg') {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        {/* The app's navy header band, with the card lifted over its edge. */}
        <div className="bg-header px-lg pt-xl pb-[120px]">
          <div className="mx-auto max-w-[880px]">
            <Wordmark />
          </div>
        </div>

        <main className="-mt-[88px] w-full flex-1 px-lg pb-xxl">
          <div className="mx-auto max-w-[880px]">
            <div className="rounded-xl border border-border-light bg-surface p-xl shadow-sm sm:p-xxl">
              <CardHeading eyebrow={eyebrow} title={title} subtitle={subtitle} />
              <div className="mt-xl">{children}</div>
            </div>

            {footer && (
              <div className="mt-lg text-center text-body-sm text-text-secondary">{footer}</div>
            )}
            <div className="mt-xl flex justify-center">
              <AuthLegal />
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[minmax(0,11fr)_minmax(0,14fr)]">
      <BrandPanel accent={accent} />

      <main className="relative flex min-h-screen flex-col lg:items-center lg:justify-center lg:px-xxxxl lg:py-xxxl">
        {/* Phones and tablets: the panel is hidden, so the app's navy header
            band sits behind the top of the card instead. */}
        <div className="bg-header px-lg pt-xl pb-[104px] lg:hidden">
          <Wordmark />
        </div>

        <div className="relative -mt-[72px] w-full px-lg pb-xxl sm:mx-auto sm:max-w-[488px] lg:mt-0 lg:max-w-[440px] lg:px-0 lg:pb-0">
          <div className="rounded-xl border border-border-light bg-surface p-xl shadow-sm sm:p-xxl">
            <CardHeading eyebrow={eyebrow} title={title} subtitle={subtitle} />
            <div className="mt-xl">{children}</div>
          </div>

          {footer && (
            <div className="mt-lg text-center text-body-sm text-text-secondary">{footer}</div>
          )}
          {/* On a phone the brand panel (and its legal line) is hidden. */}
          <div className="mt-xl flex justify-center lg:hidden">
            <AuthLegal />
          </div>
        </div>
      </main>
    </div>
  );
}

export default AuthShell;
