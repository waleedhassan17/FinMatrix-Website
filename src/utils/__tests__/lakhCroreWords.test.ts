import { describe, expect, it } from 'vitest';

import { amountWords } from '@/utils/money';

describe('amountWords', () => {
  it('says a large amount the way it is counted here', () => {
    expect(amountWords(6_000_000)).toBe('60 lakh');
    expect(amountWords('10000000')).toBe('1 crore');
    expect(amountWords(12_500_000)).toBe('1 crore 25 lakh');
    expect(amountWords(250_000)).toBe('2 lakh 50 thousand');
    expect(amountWords(1_234_567.5)).toBe('12 lakh 34 thousand 567.5');
  });

  it('stays quiet below a thousand and on nothing', () => {
    expect(amountWords(999)).toBeNull();
    expect(amountWords('')).toBeNull();
    expect(amountWords(undefined)).toBeNull();
  });
});
