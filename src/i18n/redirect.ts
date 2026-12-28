// Runs in the head of "/" only, before anything is drawn: it goes to the visitor's language.
// A saved choice wins, then the language a Home Screen icon was made in, then the browser's list.
// "?lang=en" is English chosen where the choice couldn't be saved. Only "/" ever moves anyone, and
// never to itself, so it can't loop. Kept small: it counts as first-load JavaScript.

export const LANGUAGE_KEY = 'dc.lang';

export function redirectScript(codes: string[]): string {
  // Primary subtag to language: "pt-PT" is served by pt-BR for now.
  const map = Object.fromEntries(codes.map((code) => [code.split('-')[0], code]));
  return (
    `var d=document,l=location,M=${JSON.stringify(map)},C=Object.values(M),L=navigator.languages||[],s,t,g,i=0,c;` +
    `try{s=localStorage.getItem('${LANGUAGE_KEY}')}catch(e){}` +
    `s=/[?&]lang=en\\b/.test(l.search)?'en':s;` +
    // Chosen by the shopper, which the manifest below needs to know.
    `c=s=='en';` +
    `s=s||(/[?&]pwa=([\\w-]+)/.exec(l.search)||0)[1];` +
    `if(C.indexOf(s)<0)for(s=0;!s&&i<L.length;i++){t=L[i].toLowerCase();g=t.split('-')[0];` +
    // Traditional Chinese reads English until there is a Traditional page.
    `s=g=='zh'&&!/-hans\\b/.test(t)&&/-(hant|tw|hk|mo)\\b/.test(t)?'en':C.indexOf(M[g])<0?0:M[g]}` +
    `if(s&&s!='en'){d.documentElement.hidden=true;l.replace('/'+s.toLowerCase()+'/'+l.search+l.hash)}` +
    // A Home Screen icon has its own storage on iPhone, so English chosen here goes with it.
    `else if(c)d.querySelector('link[rel=manifest]').href='/manifests/en.webmanifest'`
  );
}
