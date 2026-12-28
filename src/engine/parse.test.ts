import { describe, expect, it } from 'vitest';
import { parseAmount, parsePercent } from './parse';

type Case = [text: string, locale: string, currency: string, expected: bigint | null];

// prettier-ignore
const amounts: Case[] = [
  ['1,299.00', 'en-US', 'USD', 129_900n],
  ['1.299,00', 'de-DE', 'EUR', 129_900n],
  ['1 299,00', 'fr-FR', 'EUR', 129_900n],
  ['1\u00a0299,00', 'fr-FR', 'EUR', 129_900n],
  ['1\u202f299,00 €', 'fr-FR', 'EUR', 129_900n],
  ['1’299.00', 'de-CH', 'CHF', 129_900n],
  ["CHF 1'299.00", 'de-CH', 'CHF', 129_900n],
  ['1,29,999', 'en-IN', 'INR', 12_999_900n],
  ['₹1,29,999.00', 'en-IN', 'INR', 12_999_900n],
  ['12,99,999', 'en-IN', 'INR', 129_999_900n],
  ['$1,299.00', 'en-US', 'USD', 129_900n],
  ['1.299,00 €', 'en-US', 'USD', 129_900n],
  ['US$ 1,299', 'en-US', 'USD', 129_900n],
  ['USD 12', 'en', 'USD', 1200n],
  ['12 EUR', 'en', 'USD', 1200n],
  ['£5', 'en', 'USD', 500n],
  ['HK$5', 'en', 'HKD', 500n],
  ['Rs. 500', 'en', 'PKR', 500n],
  ['R$ 1.299,90', 'pt-BR', 'BRL', 129_990n],
  ['١٬٢٩٩٫٥٠', 'ar-EG', 'EGP', 129_950n],
  ['\u061c١٢٫٥٠ ج.م.\u200f', 'ar-EG', 'EGP', 1250n],
  ['۱۲۹۹', 'fa-IR', 'IRR', 1299n],
  ['12٫5', 'en', 'USD', 1250n],
  ['০.০০$', 'bn-BD', 'USD', 0n],
  ['१२९९', 'hi-IN', 'INR', 129_900n],
  ['１２', 'ja-JP', 'JPY', 12n],
  ['1,299', 'en-US', 'USD', 129_900n],
  ['1.299', 'de-DE', 'EUR', 129_900n],
  ['1.299', 'fr-FR', 'EUR', 129_900n],
  ['1.299', 'en-US', 'USD', null],
  ['1,299', 'de-DE', 'EUR', null],
  ['12,99', 'en-US', 'USD', 1299n],
  ['12.34', 'de-DE', 'EUR', 1234n],
  ['1299,000', 'de-DE', 'EUR', 129_900n],
  ['0,750', 'en', 'KWD', 750n],
  ['0.750', 'de', 'KWD', 750n],
  ['12.750', 'de-DE', 'KWD', 12_750n],
  ['12.750', 'en', 'KWD', 12_750n],
  ['1,299', 'en', 'KWD', 1_299_000n],
  ['12,750', 'fr-FR', 'KWD', 12_750n],
  ['1,980', 'ja-JP', 'JPY', 1980n],
  ['1.980', 'en', 'JPY', 1980n],
  ['1,980', 'de-DE', 'JPY', 1980n],
  ['¥1,980.00', 'ja-JP', 'JPY', 1980n],
  ['19.8', 'ja-JP', 'JPY', null],
  ['1.299.000', 'en', 'USD', 129_900_000n],
  ['1,299.', 'en', 'USD', 129_900n],
  ['.5', 'en', 'USD', 50n],
  ['Rp 12.499.000,00', 'id-ID', 'IDR', 12_499_000n],
  ['Rp 12.499.000,00', 'en-US', 'IDR', 12_499_000n],
  ['Rp\u00a012.499.000', 'id-ID', 'IDR', 12_499_000n],
  ['12.499,50', 'id-ID', 'IDR', null],
  ['1,299.00', 'en', 'HUF', 1299n],
  ['1299,5', 'hu-HU', 'HUF', null],
  ['007', 'en', 'USD', 700n],
  ['999,999,999.99', 'en', 'USD', 99_999_999_999n],
  ['1,000,000,000', 'en', 'USD', null],
];

describe('parseAmount', () => {
  it.each(amounts)('%j in %s %s', (text, locale, currency, expected) => {
    expect(parseAmount(text, { locale, currency })).toBe(expected);
  });

  it.each([
    '', ' ', 'abc', '$', '-5', '−$24.00', '$-5', '(5)', '12 30', '12\n300', '5 for 10', '1-2', '1e3',
    '1,2,3', '12.34.56', '1,299.00.1', '1.299,0,0', '1 299.000,0', "1'299 000", '01,299.00',
    '1,29,99', '1.234', '1,234,56.7', '.', ',', '12..5', '1'.repeat(70), '$$5', '50%',
  ])('rejects %j', (text) => {
    expect(parseAmount(text, { locale: 'en-US', currency: 'USD' })).toBeNull();
  });
});

describe('parsePercent', () => {
  it.each([
    ['30', 'en', 30_000n],
    ['30%', 'en', 30_000n],
    ['%30', 'tr', 30_000n],
    ['14.975 %', 'en', 14_975n],
    ['14.975', 'de', 14_975n],
    ['8,875%', 'en', 8875n],
    ['٨٫٢٥٪', 'ar-EG', 8250n],
    ['100', 'en', 100_000n],
    ['100.001', 'en', null],
    ['8.87500', 'en', 8875n],
    ['8.8755', 'en', null],
    ['1.2.3', 'en', null],
    ['1 00', 'en', null],
    ['-5%', 'en', null],
    ['%', 'en', null],
  ] as const)('%j in %s', (text, locale, expected) => {
    expect(parsePercent(text, { locale })).toBe(expected);
  });
});
