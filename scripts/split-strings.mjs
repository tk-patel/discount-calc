// en.json stays the one list of strings. In the browser build, those only the sheets show are left
// out of the first load and travel with the sheets' chunk, as `virtual:sheet-strings`.
import { readFileSync } from 'node:fs';

const EN = new URL('../src/i18n/en.json', import.meta.url);
const VIRTUAL = 'virtual:sheet-strings';
/** Keys only components inside Sheets.svelte use. */
const SHEET_ONLY =
  /^(sheet|country|province|menu|share)\.|^deals\.(title|set|other|quantity|percentOff|about)$/;

/** @param {string} json @param {boolean} sheets */
const pick = (json, sheets) =>
  JSON.stringify(
    Object.fromEntries(Object.entries(JSON.parse(json)).filter(([key]) => SHEET_ONLY.test(key) === sheets)),
  );

/** @returns {import('vite').Plugin} */
export function splitStrings() {
  return {
    name: 'split-strings',
    enforce: 'pre',
    resolveId(id) {
      return id === VIRTUAL ? `\0${VIRTUAL}` : null;
    },
    load(id) {
      return id === `\0${VIRTUAL}` ? `export default ${pick(readFileSync(EN, 'utf8'), true)};` : null;
    },
    transform(code, id) {
      // The server's build keeps everything: it draws no sheet, and loses nothing by it.
      if (this.environment.name !== 'client' || !id.endsWith('/src/i18n/en.json')) return null;
      return { code: pick(code, false), map: null };
    },
  };
}
