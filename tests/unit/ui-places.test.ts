import { describe, expect, it } from 'vitest';
import { packZones } from '../../src/components/place-data';
import { unpackZones } from '../../src/components/places';
import timezones from '../../src/data/timezones.json';

describe('time zones in the page', () => {
  it('come back exactly as they were packed', () => {
    expect(unpackZones(packZones(timezones))).toEqual(timezones);
  });
});
