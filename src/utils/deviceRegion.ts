// The country this device is probably in, for a sensible first guess on the
// registration forms (dial code, country, currency). Only a default: every
// field it fills stays editable.
//
// The device's time zone is the better signal (a phone set to English in
// Dubai still says Asia/Dubai); the locale's region is the fallback.

import { COUNTRIES, countryFromLocale } from '../config/countries';

export function deviceCountryCode(fallback = 'PK'): string {
  try {
    const { timeZone, locale } = Intl.DateTimeFormat().resolvedOptions();
    const byZone = timeZone ? COUNTRIES.find(c => c.timeZones.includes(timeZone)) : undefined;
    if (byZone) return byZone.code;
    const byLocale = countryFromLocale(locale);
    if (byLocale) return byLocale.code;
  } catch {
    // An engine without Intl time zones: use the fallback.
  }
  return fallback;
}
