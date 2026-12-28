import { describe, expect, it } from 'vitest';
import { locate } from './locate';

const data = {
  timezones: { 'Europe/London': 'GB', 'Asia/Tokyo': 'JP', 'Etc/Nowhere': 'ZZ' },
  currencies: { GB: 'GBP', JP: 'JPY', IN: 'INR', US: 'USD' },
};

describe('locate', () => {
  it('prefers the saved choice, with its currency if it has one', () => {
    expect(locate({ country: 'JP' }, 'Europe/London', ['en-IN'], data)).toEqual({
      country: 'JP',
      currency: 'JPY',
      source: 'saved',
    });
    expect(locate({ country: 'JP', currency: 'EUR' }, undefined, [], data).currency).toBe('EUR');
    expect(locate({ country: 'QQ', currency: 'EUR' }, undefined, [], data).source).toBe('saved');
  });

  it('then the time zone, before the language', () => {
    expect(locate(null, 'Europe/London', ['en-US'], data)).toEqual({
      country: 'GB',
      currency: 'GBP',
      source: 'timezone',
    });
  });

  it('then the first language region it knows', () => {
    expect(locate(undefined, 'Etc/Nowhere', ['en', '!!', 'es-419', 'hi-IN'], data)).toEqual({
      country: 'IN',
      currency: 'INR',
      source: 'language',
    });
  });

  it('falls back to US dollars', () => {
    const fallback = { country: 'US', currency: 'USD', source: 'default' };
    expect(locate(null, undefined, [], data)).toEqual(fallback);
    expect(locate({ country: 'xx' }, 'constructor', ['en'], data)).toEqual(fallback);
    expect(locate({ country: 7 }, 'Mars/Base', ['en-QQ'], data)).toEqual(fallback);
    expect(locate({ country: 'QQ', currency: 'bad' }, undefined, [], data)).toEqual(fallback);
  });
});
