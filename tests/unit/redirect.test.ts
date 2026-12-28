// The script at the top of "/", run against a stand-in browser.
import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '../../src/i18n/languages';
import { redirectScript } from '../../src/i18n/redirect';

const script = redirectScript(LANGUAGES.map((l) => l.code));

function run(
  languages: string[],
  { saved, search = '', hash = '', blocked = false }: { saved?: string; search?: string; hash?: string; blocked?: boolean } = {},
) {
  const done = { to: null as string | null, hidden: false, manifest: null as string | null };
  const document = {
    documentElement: {
      set hidden(value: boolean) {
        done.hidden = value;
      },
    },
    querySelector: () => ({
      set href(value: string) {
        done.manifest = value;
      },
    }),
  };
  const location = { search, hash, replace: (url: string) => (done.to = url) };
  const localStorage = {
    getItem() {
      if (blocked) throw new Error('blocked');
      return saved ?? null;
    },
  };
  new Function('document', 'location', 'navigator', 'localStorage', script)(
    document,
    location,
    { languages },
    localStorage,
  );
  return done;
}

describe('the move from "/"', () => {
  it.each([
    [['es-MX'], '/es/'],
    [['es'], '/es/'],
    [['pt-BR'], '/pt-br/'],
    [['pt-PT'], '/pt-br/'],
    [['fr-CA', 'en'], '/fr/'],
    [['de-CH'], '/de/'],
    [['hi-IN'], '/hi/'],
    [['ja'], '/ja/'],
    [['zh-CN'], '/zh-hans/'],
    [['zh-SG'], '/zh-hans/'],
    [['zh-Hans-HK'], '/zh-hans/'],
    [['zh'], '/zh-hans/'],
    [['ar-EG'], '/ar/'],
    [['nl', 'de-DE', 'en'], '/de/'],
  ])('%j goes to %s', (languages, path) => {
    expect(run(languages)).toMatchObject({ to: path, hidden: true });
  });

  it.each([[['en-US']], [['en', 'fr']], [['zh-TW', 'zh']], [['zh-Hant']], [['zh-HK', 'zh-CN']], [['nl']], [[]], [['constructor', 'x-default']]])(
    '%j stays in English',
    (languages) => expect(run(languages)).toMatchObject({ to: null, hidden: false, manifest: null }),
  );

  it('keeps the part after "#", and the query', () => {
    expect(run(['fr'], { search: '?ref=a', hash: '#v=1&c=USD&p=80' }).to).toBe('/fr/?ref=a#v=1&c=USD&p=80');
  });

  it('lets a saved choice win, and never moves from a saved English', () => {
    expect(run(['fr'], { saved: 'ja' }).to).toBe('/ja/');
    expect(run(['fr'], { saved: 'en' })).toMatchObject({ to: null, manifest: '/manifests/en.webmanifest' });
  });

  it('ignores a saved value it does not know', () => {
    expect(run(['de'], { saved: 'toString' }).to).toBe('/de/');
  });

  it('works with storage blocked, and "?lang=en" holds English there', () => {
    expect(run(['de'], { blocked: true }).to).toBe('/de/');
    expect(run(['de'], { blocked: true, search: '?lang=en' }).to).toBeNull();
  });

  it('opens a Home Screen icon in its language unless one is saved', () => {
    expect(run(['en-US'], { search: '?pwa=fr' }).to).toBe('/fr/?pwa=fr');
    expect(run(['de'], { search: '?pwa=en' }).to).toBeNull();
    expect(run(['de'], { saved: 'es', search: '?pwa=fr' }).to).toBe('/es/?pwa=fr');
  });
});
