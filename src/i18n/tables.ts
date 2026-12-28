// Every language's strings, for the build only: a page carries its own language's in a data block.
import ar from './ar.json';
import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import hi from './hi.json';
import ja from './ja.json';
import ptBR from './pt-BR.json';
import zhHans from './zh-Hans.json';

export const TABLES: Record<string, Record<string, string>> = {
  en,
  es,
  'pt-BR': ptBR,
  fr,
  de,
  hi,
  ja,
  'zh-Hans': zhHans,
  ar,
};
