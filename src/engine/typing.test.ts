import { describe, expect, it } from 'vitest';
import {
  amountLimits,
  formatTyped,
  PERCENT_LIMITS,
  pressKey,
  typedFromValue,
  typedValue,
  type Key,
  type TypedLimits,
} from './typing';

const usd = amountLimits('USD');
const press = (keys: Key[], limits: TypedLimits = usd) =>
  keys.reduce((raw, key) => pressKey(raw, key, limits), '');

describe('keypad entry', () => {
  it('takes digits literally', () => {
    expect(press(['7', '9', '.', '9', '9'])).toBe('79.99');
    expect(typedValue('79.99', 2)).toBe(7999n);
    expect(typedValue('', 2)).toBe(0n);
  });

  it('handles zeros, the point and delete', () => {
    expect(press(['00'])).toBe('0');
    expect(press(['0', '5'])).toBe('5');
    expect(press(['8', '00'])).toBe('800');
    expect(press(['.', '5'])).toBe('0.5');
    expect(press(['1', '.', '.'])).toBe('1.');
    expect(press(['1', '.', '5', '00'])).toBe('1.50');
    expect(press(['1', '2', 'backspace'])).toBe('1');
    expect(press(['backspace'])).toBe('');
  });

  it('keeps to the currency and the limits', () => {
    expect(press(['5', '.', '1'], amountLimits('JPY'))).toBe('51');
    expect(press(['1', '.', '2', '3', '4', '5'], amountLimits('KWD'))).toBe('1.234');
    expect(press(['1', '0', '0', '.', '0', '0', '0', '1'], PERCENT_LIMITS)).toBe('100.000');
    expect(press(['1', '0', '1'], PERCENT_LIMITS)).toBe('10');
    expect(press(Array<Key>(12).fill('9'))).toBe('999999999');
  });

  it('turns values back into typed strings', () => {
    expect([typedFromValue(1250n, 2), typedFromValue(1200n, 2), typedFromValue(0n, 2)]).toEqual([
      '12.5',
      '12',
      '0',
    ]);
    expect(typedFromValue(100n, 0)).toBe('100');
  });

  it('shows the typed string in the local way', () => {
    expect(formatTyped('', 'en')).toBe('');
    expect(formatTyped('1299', 'en')).toBe('1,299');
    expect(formatTyped('1299.50', 'de')).toBe('1.299,50');
    expect(formatTyped('129999.', 'en-IN')).toBe('1,29,999.');
    expect(formatTyped('12.5', 'ar-EG')).toBe('١٢٫٥');
  });
});
