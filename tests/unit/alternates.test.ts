import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '../../src/i18n/languages';
import { alternates } from '../../src/site';

const codes = LANGUAGES.map((entry) => entry.code);

describe('hreflang', () => {
  it('names all nine languages and x-default, the same from every page', () => {
    expect(alternates(codes)).toEqual([
      ['en', '/'],
      ['es', '/es/'],
      ['pt-BR', '/pt-br/'],
      ['fr', '/fr/'],
      ['de', '/de/'],
      ['hi', '/hi/'],
      ['ja', '/ja/'],
      ['zh-Hans', '/zh-hans/'],
      ['ar', '/ar/'],
      ['x-default', '/'],
    ]);
  });

  it('follows a page into the languages that have it, and says nothing about an only one', () => {
    expect(alternates(['en', 'fr'], 'help/')).toEqual([
      ['en', '/help/'],
      ['fr', '/fr/help/'],
      ['x-default', '/help/'],
    ]);
    expect(alternates(['en'], 'help/')).toEqual([]);
  });
});
