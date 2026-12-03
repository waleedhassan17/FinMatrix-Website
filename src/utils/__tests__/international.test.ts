// Amounts follow the signed-in company's home currency; phones take any
// country's number. Mirrors the app's src/utils/__tests__/international.test.ts.

import { afterEach, describe, expect, it } from 'vitest';

import { countryByCode, COUNTRIES } from '@/config/countries';
import { currencyLabel, setHomeCurrency } from '@/utils/currency';
import { amountWords, compactMoney, formatMoney, parenNegative } from '@/utils/money';
import { isValidPhone, joinPhone } from '@/utils/phone';

afterEach(() => setHomeCurrency(null));

describe('amounts in the company currency', () => {
  it('is unchanged for a Pakistani company (and by default)', () => {
    expect(formatMoney(1234.567)).toBe('Rs 1,234.57');
    expect(formatMoney(-40)).toBe('-Rs 40.00');
    expect(amountWords(1150000)).toBe('11 lakh 50 thousand');
  });

  it('follows the company: ISO code, its decimals, millions', () => {
    setHomeCurrency('AED');
    expect(formatMoney(1250.5)).toBe('AED 1,250.50');
    expect(parenNegative(-10)).toBe('(AED 10.00)');
    expect(compactMoney(2500000)).toBe('AED 2.5M');
    expect(currencyLabel()).toBe('AED');
    expect(amountWords(1150000)).toBe('1 million 150 thousand');

    setHomeCurrency('JPY');
    expect(formatMoney('1250.4')).toBe('JPY 1,250');
    setHomeCurrency('BHD');
    expect(formatMoney(12.5)).toBe('BHD 12.500');
  });
});

describe('phones and countries', () => {
  it('accepts any country, keeps Pakistan strict', () => {
    expect(isValidPhone('+971 50 123 4567')).toBe(true);
    expect(isValidPhone('0312 4890176')).toBe(true);
    expect(isValidPhone('12345')).toBe(false);
    expect(joinPhone('+44', '07911 123456')).toBe('+447911123456');
  });

  it('carries every country with its defaults', () => {
    expect(COUNTRIES.length).toBeGreaterThan(200);
    expect(countryByCode('AE')).toMatchObject({ currency: 'AED', taxIdLabel: 'TRN', dialCode: '+971' });
    expect(countryByCode('PK')).toMatchObject({ currency: 'PKR', taxIdLabel: 'NTN', fiscalYearStartMonth: 7 });
  });
});
