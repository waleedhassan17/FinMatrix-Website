// ═══════════════════════════════════════════════════════
// FinMatrix Web — Onboarding step 1: the company
// ═══════════════════════════════════════════════════════
// POST /companies, then store the id before anything else happens. That ordering
// is load-bearing: the axios interceptor reads x-company-id out of localStorage,
// so the very next request — fetching plans for this company — is unscoped
// without it.
//
// FinMatrix serves businesses in any country. The country comes first and fills
// in what differs by country — home currency, time zone, the month the
// financial year starts, what the tax number is called and the phone's dial
// code — each editable. Mirrors the app's Company details screen.

import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/Button';
import { Combobox } from '@/components/ui/Combobox';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import {
  COUNTRIES,
  CURRENCIES,
  countryByCode,
  timeZoneCity,
  type Country,
} from '@/config/countries';
import { deviceCountryCode } from '@/utils/deviceRegion';
import { isValidPhone, joinPhone, PHONE_MESSAGE } from '@/utils/phone';
import { StartPathChooser } from '@/features/launch/StartPathChooser';
import { OnboardingShell } from '@/features/onboarding/OnboardingShell';
import { createCompany } from '@/networks/companies/companiesNetwork';
import { setStoredCompanyId } from '@/networks/network/apiHelpers';
import { authMe, authRefreshSession } from '@/networks/auth/authNetwork';
import { selectCompany, selectCompanyStatus, setIdentity } from '@/store/authSlice';
import { useAppDispatch, useAppSelector } from '@/store/store';
import { readSignupPrefill } from '@/features/launch/signupPrefill';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your business name.'),
  industry: z.string().trim(),
  // Required, as in the app. It is on invoices, and a free trial is tied to it
  // (one trial per phone number). Typed locally; joined with the dial code and
  // checked in onSubmit, where the chosen country is known.
  phone: z.string().trim().min(1, 'Enter your business phone number.'),
  email: z.string().trim(),
  taxId: z.string().trim(),
  street: z.string().trim(),
  city: z.string().trim(),
  stateProv: z.string().trim(),
  postalCode: z.string().trim(),
});

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
].map((label, i) => ({ label, value: String(i + 1) }));

const COUNTRY_OPTIONS = COUNTRIES.map((c) => ({ label: c.name, value: c.code }));
const DIAL_OPTIONS = COUNTRIES.map((c) => ({ label: `${c.name} (${c.dialCode})`, value: c.code }));
const CURRENCY_OPTIONS = CURRENCIES.map((c) => ({ label: `${c.code} — ${c.name}`, value: c.code }));

/** The country-driven choices, each reset when the country changes. */
interface Locale {
  country: Country;
  currency: string;
  timeZone: string;
  fiscalMonth: string;
  phoneCountry: string;
}

const localeFor = (country: Country): Locale => ({
  country,
  currency: country.currency,
  timeZone: country.timeZones[0],
  fiscalMonth: String(country.fiscalYearStartMonth),
  phoneCountry: country.code,
});

type FormValues = z.infer<typeof schema>;

export default function CompanySetupPage() {
  const dispatch = useAppDispatch();
  const [formError, setFormError] = useState('');
  // A draft company already exists (created here, or before a reload): the
  // only step left is choosing how to start.
  const existing = useAppSelector(selectCompany);
  const existingStatus = useAppSelector(selectCompanyStatus);
  const [createdId, setCreatedId] = useState<string | null>(
    existing?.id && existingStatus === 'draft' ? existing.id : null,
  );
  const prefill = readSignupPrefill();
  const [locale, setLocale] = useState<Locale>(() =>
    localeFor(countryByCode(deviceCountryCode()) ?? COUNTRIES[0]),
  );
  const setL = (patch: Partial<Locale>) => setLocale((l) => ({ ...l, ...patch }));
  const dialCode = countryByCode(locale.phoneCountry)?.dialCode ?? locale.country.dialCode;

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: prefill.business ?? '',
      industry: '',
      phone: prefill.phone ?? '',
      email: '',
      taxId: '',
      street: '',
      city: '',
      stateProv: '',
      postalCode: '',
    },
  });

  const onSubmit = async (values: FormValues) => {
    setFormError('');
    const phone = joinPhone(dialCode, values.phone);
    if (!isValidPhone(phone, { allowLandline: true })) {
      setError('phone', { message: PHONE_MESSAGE });
      return;
    }
    try {
      const company = await createCompany({
        name: values.name,
        industry: values.industry,
        // The live catalogue publishes warehouse plans only; sending a type the
        // server has no plans for would leave the next step with an empty grid.
        companyType: 'warehouse',
        phone,
        email: values.email,
        taxId: values.taxId,
        address: {
          street: values.street,
          city: values.city,
          state: values.stateProv,
          postalCode: values.postalCode,
          country: locale.country.name,
        },
        homeCurrency: locale.currency,
        timezone: locale.timeZone,
        taxIdLabel: locale.country.taxIdLabel,
        fiscalYearStartMonth: Number(locale.fiscalMonth),
      });

      // Before anything else: every later request is scoped by this.
      setStoredCompanyId(company.id);

      // The session was minted before this company existed, so its token names
      // none. Re-issue it now: the server fills the company in.
      await authRefreshSession();

      // Re-read identity so the guards stop treating this owner as company-less.
      // Non-fatal — the company exists either way and the next step can proceed.
      try {
        dispatch(setIdentity(await authMe()));
      } catch {
        /* /account-status re-reads it anyway */
      }

      // Last step: how to start — the free trial, or account approval.
      setCreatedId(company.id);
    } catch (e) {
      setFormError(
        e instanceof Error ? e.message : 'Something went wrong. Please try again.',
      );
    }
  };

  if (createdId) {
    return (
      <OnboardingShell step={1} title="Almost there" subtitle="Your company is set up.">
        <div className="max-w-[880px] rounded-xl border border-border-light bg-surface p-xl shadow-sm sm:p-xxl">
          <StartPathChooser companyId={createdId} />
        </div>
      </OnboardingShell>
    );
  }

  return (
    <OnboardingShell
      step={1}
      title="Tell us about your business"
      subtitle="Your country sets the currency, time zone and tax details your books use."
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="max-w-[720px] rounded-xl border border-border-light bg-surface p-xl shadow-sm sm:p-xxl"
      >
        {formError && (
          <div
            role="alert"
            className="mb-lg flex items-start gap-xs rounded-md bg-danger-lighter p-sm"
          >
            <AlertCircle className="mt-[2px] size-4 shrink-0 text-danger" />
            <span className="text-body-sm text-danger">{formError}</span>
          </div>
        )}

        <div className="flex flex-col gap-md">
          <Input
            label="Business name"
            autoFocus
            autoComplete="organization"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Industry (optional)"
            error={errors.industry?.message}
            {...register('industry')}
          />

          <h2 className="mt-md text-h4 text-text-primary">Location</h2>
          <Combobox
            label="Country"
            value={locale.country.code}
            onChange={(code) => {
              const next = countryByCode(code);
              if (next) setLocale(localeFor(next));
            }}
            options={COUNTRY_OPTIONS}
            searchPlaceholder="Search countries"
          />
          <Input
            label="Street address (optional)"
            autoComplete="street-address"
            error={errors.street?.message}
            {...register('street')}
          />
          <div className="grid gap-md sm:grid-cols-3">
            <Input label="City (optional)" error={errors.city?.message} {...register('city')} />
            <Input
              label="State / region (optional)"
              error={errors.stateProv?.message}
              {...register('stateProv')}
            />
            <Input
              label="Postal code (optional)"
              autoComplete="postal-code"
              error={errors.postalCode?.message}
              {...register('postalCode')}
            />
          </div>

          <h2 className="mt-md text-h4 text-text-primary">Accounting</h2>
          <div className="grid gap-md sm:grid-cols-2">
            <Combobox
              label="Home currency"
              value={locale.currency}
              onChange={(currency) => setL({ currency })}
              options={CURRENCY_OPTIONS}
              searchPlaceholder="Search currencies"
              hint="Every amount is kept in this currency. It can't change once transactions are recorded."
            />
            <Select
              label="Financial year starts in"
              value={locale.fiscalMonth}
              onChange={(fiscalMonth) => setL({ fiscalMonth })}
              options={MONTHS}
            />
          </div>
          <div className="grid gap-md sm:grid-cols-2">
            {locale.country.timeZones.length > 1 ? (
              <Combobox
                label="Time zone"
                value={locale.timeZone}
                onChange={(timeZone) => setL({ timeZone })}
                options={locale.country.timeZones.map((z) => ({
                  label: `${timeZoneCity(z)} (${z})`,
                  value: z,
                }))}
                hint="Sets which day a transaction is dated."
              />
            ) : (
              <Input
                label="Time zone"
                value={`${timeZoneCity(locale.timeZone)} (${locale.timeZone})`}
                readOnly
                hint="Sets which day a transaction is dated."
              />
            )}
            <Input
              label={`${locale.country.taxIdLabel} (optional)`}
              error={errors.taxId?.message}
              {...register('taxId')}
            />
          </div>

          <h2 className="mt-md text-h4 text-text-primary">Contact</h2>
          <div className="grid gap-md sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <Combobox
              label="Country code"
              value={locale.phoneCountry}
              onChange={(phoneCountry) => setL({ phoneCountry })}
              options={DIAL_OPTIONS}
              searchPlaceholder="Search countries"
            />
            <Input
              label={`Business phone (${dialCode})`}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              error={errors.phone?.message}
              {...register('phone')}
            />
          </div>
          <Input
            label="Business email (optional)"
            type="text"
            inputMode="email"
            autoComplete="email"
            error={errors.email?.message}
            {...register('email')}
          />
        </div>

        <Button type="submit" size="lg" className="mt-xxl" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : 'Continue'}
        </Button>
      </form>
    </OnboardingShell>
  );
}
