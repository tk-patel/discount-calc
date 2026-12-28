// Draws every mockup: `node design/build.mjs`
// Writes design/screens/*.html (one static page per state) and design/index.html (all of them).
// Mockups only. The sums here exist so no picture shows a wrong number; the real engine is Phase 2.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
const here = new URL('./', import.meta.url);

// --- sums, whole cents, half up, as PLAN.md section 5
const pct = (m, p) => Math.floor((m * Math.round(p * 1000) * 2 + 100000) / 200000);
const usd = { f: c => '$' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2 }), at: 'US $' };
const cad = { ...usd, at: 'CA $' };
const eur = { f: c => '€' + (c / 100).toFixed(2), at: 'FR €' };
const deu = { f: c => (c / 100).toFixed(2).replace('.', ',') + ' €', at: 'DE €' };
const jpy = { f: c => '¥' + c.toLocaleString('en-US'), at: 'JP ¥' };
const sar = { f: c => `<bdi dir="ltr">${(c / 100).toFixed(2)}</bdi> ر.س`, at: 'SA ر.س' };
const idr = { f: c => 'Rp ' + c.toLocaleString('de-DE'), at: 'ID Rp' };
function sum({ price, qty = 1, deal = 0, cuts = [], tax = 0, mode }) {
  let left = price * qty - deal; const gross = price * qty, took = [];
  for (const c of cuts) { const d = c.pct ? pct(left, c.pct) : Math.min(c.amt, left); took.push(d); left -= d; }
  const t = mode === 'added' ? pct(left, tax) : mode === 'included' ? Math.floor((left * tax * 2 + 100 + tax) / (2 * (100 + tax))) : 0;
  const pay = mode === 'added' ? left + t : left, net = mode === 'included' ? left - t : left;
  return { gross, took, t, net, pay, saved: gross - left, eff: gross ? +(((gross - left) / gross) * 100).toFixed(1) : 0 };
}

// --- parts
const icon = {
  menu: '<svg width="22" height="22" aria-hidden="true"><path d="M4 7h14M4 15h14"/></svg>',
  del: '<svg width="26" height="22" aria-hidden="true"><path d="M9 4h14v14H9l-7-7zM13 8.5l5 5M18 8.5l-5 5"/></svg>',
  x: '<svg width="22" height="22" aria-hidden="true"><path d="M5 5l12 12M17 5L5 17"/></svg>',
  swap: '<svg width="18" height="20" aria-hidden="true"><path d="M5 17V3M2 6l3-3 3 3M13 3v14M10 14l3 3 3-3"/></svg>',
};
const row = (l, r, c = '', extra = '') => `<button class="row${c && ' ' + c}"><span><span>${l}</span>${extra && `<span>${extra}</span>`}</span>${r ? `<i></i><span>${r}</span>` : ''}</button>`;
const sub = (l, r) => `<div class="row sub"><span><span>${l}</span></span><i></i><span>${r}</span></div>`;
const sel = s => `<span class="sel">${s}</span>`, typing = s => `<span class="typing">${s}</span>`, found = s => `<span class="found">${s}</span>`;
const bar = (at, extra = '') => `<header class="bar"><button aria-label="Country and currency">${at}${extra}</button><button aria-label="Menu">${icon.menu}</button></header>`;
const chips = on => `<div class="chips">${[5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90].map(n => `<button${n === on ? ' class="on" aria-pressed="true"' : ''}>${n}%</button>`).join('')}</div>`;
const modes = (list, on) => `<div class="modes" role="radiogroup">${list.map((m, i) => `<button role="radio" aria-checked="${i === on}"${i === on ? ' class="on"' : ''}>${m}</button>`).join('')}</div>`;
const TAX = ['Added at checkout', 'In the price', 'No tax'], FIND = ['Find % off', 'Find original price'];
const keys = ({ dot = '.', unit = '%', cur = '$', next = 'Next', fresh = 'New' } = {}) => {
  const u = unit === '%' ? `<b>%</b> / ${cur}` : unit ? `% / <b>${cur}</b>` : `% / ${cur}`;
  return `<div class="keys"><button>1</button><button>2</button><button>3</button><button class="fn" aria-label="Delete">${icon.del}</button><button>4</button><button>5</button><button>6</button><button class="fn">${u}</button><button>7</button><button>8</button><button>9</button><button class="fn">${next}</button>${dot ? `<button>${dot}</button>` : '<button class="none" tabindex="-1" aria-hidden="true"></button>'}<button>0</button><button>00</button><button class="fn">${fresh}</button></div>`;
};
const len = s => s.replace(/<[^>]+>/g, '').length;
const ADD = ['+ Discount', '+ Deal', '+ Tax'];
function main(o) {
  const m = o.cur ?? usd, adds = o.adds ?? ADD.slice(0, 2);
  return `${bar(m.at, o.bar)}
<main class="feed">${o.hint ?? ''}<div class="paper">
<div class="lines${o.more ? ' more' : ''}">${o.lines.join('\n')}</div>
${adds.length ? `<div class="adds">${adds.map(a => `<button>${a}</button>`).join('')}</div>` : ''}
<div class="total${o.each ? ' each' : ''}"><button class="pay"><span>${o.payLabel ?? 'You pay'}${o.each ? `<small>${o.each}</small>` : ''}</span><b class="${o.payClass ?? ''}" style="--n:${len(o.pay)}">${o.pay}</b></button>
<div class="under">${o.under}</div></div>
</div></main>
<div class="slot"></div>
${o.strip ?? chips(o.chip)}
${keys(o.keys)}`;
}
const save = (m, s) => `<span class="save">You save ${m.f(s.saved)}, ${s.eff}% off</span>`;
const note = (t, strong) => `<p class="note${strong ? ' strong' : ''}">${t}</p>`;
const taxLine = (m, s, r) => [`Tax ${r}%`, '+' + m.f(s.t), '', 'on ' + m.f(s.net)];
const sheet = (title, body, at = 'US $') => `${bar(at)}<section class="sheet" role="dialog" aria-label="${title}"><header><h2>${title}</h2><button aria-label="Close">${icon.x}</button></header>${body}</section>`;
const less = (m, n) => '−' + m.f(n);

// --- screens
const S = [];
const add = (group, id, title, about, html, o = {}) => S.push({ group, id, title, about, html, w: 375, h: 667, ...o });
const two = sum({ price: 8000, cuts: [{ pct: 30 }, { pct: 20 }], tax: 8.25, mode: 'added' });
const vec2 = (o = {}) => main({ lines: [row('Price', usd.f(8000)), row('30% off', less(usd, two.took[0])), row(`Extra ${sel('20%')} off`, less(usd, two.took[1])), row(...taxLine(usd, two, 8.25))], pay: usd.f(two.pay), under: save(usd, two), chip: 20, ...o });
const start = (o = {}) => main({ lines: [row('Price', typing('$'))], adds: ADD, pay: '$0.00', payClass: 'zero', under: note('Type the price, then tap a discount'), keys: { unit: '' }, ...o });

let g = 'Everyday use';
add(g, 'empty', 'First visit', 'Ready to type. No welcome screen, no question about country.', start());
{ const s = sum({ price: 7999 });
  add(g, 'price-only', 'Price typed', 'Digits appear exactly as typed. The total follows every key.', main({ lines: [row('Price', typing('$79.99'))], adds: ADD, pay: usd.f(s.pay), under: note('Tap a discount'), keys: { unit: '' } })); }
{ const s = sum({ price: 8000, cuts: [{ pct: 30 }] });
  add(g, 'one-discount', 'One discount, no tax', 'Three taps: 8, 0, 30%. Price stays active, so the next item can be typed straight away.', main({ lines: [row('Price', sel('$80')), row('30% off', less(usd, s.took[0]))], adds: ADD, pay: usd.f(s.pay), under: save(usd, s), chip: 30, keys: { unit: '' } })); }
add(g, 'stacked', 'Two discounts and tax', 'The approved screen. The tax line now also shows the amount before tax.', vec2());
{ const cuts = [{ pct: 30 }, { pct: 20 }, { pct: 10 }, { amt: 1000 }, { pct: 5 }], s = sum({ price: 20000, cuts, tax: 8.25, mode: 'added' });
  const L = ['30% off', 'Extra 20% off', 'Extra 10% off', 'Extra $10.00 off', `Extra ${sel('5%')} off`];
  add(g, 'five-discounts', 'Five discounts (the most allowed)', 'Only the lines scroll. They fade at the top to show there is more. “+ Discount” is gone at the limit.', main({ more: true, lines: [row('Price', usd.f(20000)), ...L.map((l, i) => row(l, less(usd, s.took[i]))), row(...taxLine(usd, s, 8.25))], adds: ADD.slice(1, 2), pay: usd.f(s.pay), under: save(usd, s) })); }

g = 'Changing a line';
{ const s = sum({ price: 8000, cuts: [{ pct: 33 }] });
  add(g, 'custom-percent', 'Typing your own percentage', 'Any number up to three decimals. No chip is lit because 33 isn’t one of them.', main({ lines: [row('Price', '$80.00'), row(`${typing('33')}% off`, less(usd, s.took[0]))], adds: ADD, pay: usd.f(s.pay), under: save(usd, s) })); }
{ const s = sum({ price: 8000, cuts: [{ amt: 1500 }] });
  add(g, 'amount-off', 'Money off instead of percent', 'The “% / $” key switches this line. The side in use is underlined.', main({ lines: [row('Price', '$80.00'), row(`${typing('$15')} off`, less(usd, s.took[0]))], adds: ADD, pay: usd.f(s.pay), under: save(usd, s), keys: { unit: '$' } })); }
{ const s = sum({ price: 8000, cuts: [{ pct: 20 }, { amt: 1000 }] }), r = sum({ price: 8000, cuts: [{ amt: 1000 }, { pct: 20 }] });
  add(g, 'swap-order', 'When order matters', 'Appears only if swapping the two discounts changes the total, and shows what it would become.', main({ lines: [row('Price', '$80.00'), row('20% off', less(usd, s.took[0])), row(`Extra ${sel('$10.00')} off`, less(usd, s.took[1])), `<button class="swap">${icon.swap}<span>Other way round</span><b>${usd.f(r.pay)}</b></button>`], adds: ADD, pay: usd.f(s.pay), under: save(usd, s), keys: { unit: '$' } })); }

g = 'Tax';
{ const s = sum({ price: 8000, cuts: [{ pct: 30 }] });
  add(g, 'tax-first-time', 'Adding a tax rate for the first time', 'Asked once, then remembered. The strip above the keys now switches how tax works.', main({ lines: [row('Price', '$80.00'), row('30% off', less(usd, s.took[0])), row(`Tax ${typing('')}%`, '+$0.00')], pay: usd.f(s.pay), under: note('Your rate is on any recent receipt'), strip: modes(TAX, 0), keys: { unit: '' } })); }
add(g, 'tax-added', 'Tax added at checkout', 'Shows the amount before tax, the tax, and the total.', main({ lines: [row('Price', '$80.00'), row('30% off', less(usd, two.took[0])), row('Extra 20% off', less(usd, two.took[1])), row(`Tax ${sel('8.25%')}`, '+' + usd.f(two.t), '', 'on ' + usd.f(two.net))], pay: usd.f(two.pay), under: save(usd, two), strip: modes(TAX, 0), keys: { unit: '' } }));
{ const s = sum({ price: 8000, cuts: [{ pct: 30 }, { pct: 20 }], tax: 20, mode: 'included' });
  const o = { cur: eur, pay: eur.f(s.pay), under: save(eur, s) }, L = [row('Price', eur.f(8000)), row('30% off', less(eur, s.took[0]))];
  add(g, 'tax-included', 'Tax already in the price', 'Most countries start here. The tax line is quieter because it adds nothing to the total.', main({ ...o, lines: [...L, row(`Extra ${sel('20%')} off`, less(eur, s.took[1])), row('Includes 20% tax', eur.f(s.t), 'quiet')], chip: 20, keys: { cur: '€' } }));
  add(g, 'tax-included-open', 'Tapping an included tax', 'One more line appears: the price without tax.', main({ ...o, lines: [...L, row('Extra 20% off', less(eur, s.took[1])), row(`Includes ${sel('20%')} tax`, eur.f(s.t)), sub('Without tax', eur.f(s.net))], strip: modes(TAX, 1), keys: { unit: '', cur: '€' } })); }
add(g, 'province', 'Choosing a Canadian province', 'Shown the first time “+ Tax” is tapped in Canada.', sheet('Your province', `<div class="scroll">${[['Alberta', 5], ['British Columbia', 12], ['Manitoba', 12], ['New Brunswick', 15], ['Newfoundland and Labrador', 15], ['Northwest Territories', 5], ['Nova Scotia', 14], ['Nunavut', 5], ['Ontario', 13], ['Prince Edward Island', 15], ['Quebec', 14.975], ['Saskatchewan', 11], ['Yukon', 5]].map(([n, r]) => row(n, r + '%')).join('')}${row('Type my own rate', '')}</div>`, 'CA $'));

g = 'Working backwards';
{ const s = sum({ price: 8000, cuts: [{ amt: 2800 }] });
  add(g, 'find-percent', 'How good is this deal?', 'Tap “You pay” and type the sale price. The boxed value is the one we worked out.', main({ lines: [row('Price', '$80.00'), row(`${found('= 35%')} off`, less(usd, 2800))], adds: ADD, pay: usd.f(s.pay), payClass: 'sel', under: save(usd, s), strip: modes(FIND, 0), keys: { unit: '' } }));
  add(g, 'find-price', 'What did it cost before?', 'Same screen, other switch. Now the price is worked out.', main({ lines: [row('Price', found('= $80.00')), row('35% off', less(usd, 2800))], adds: ADD, pay: usd.f(s.pay), payClass: 'sel', under: save(usd, s), strip: modes(FIND, 1), keys: { unit: '' } })); }
{ const s = sum({ price: 13197, cuts: [{ pct: 30 }], tax: 8.25, mode: 'added' });
  add(g, 'budget', 'What can I afford with $100?', 'Look for a tag price up to the boxed amount.', main({ lines: [row('Price', found('= $131.97')), row('30% off', less(usd, s.took[0])), row(...taxLine(usd, s, 8.25))], pay: usd.f(s.pay), payClass: 'sel', under: save(usd, s), strip: modes(FIND, 1), keys: { unit: '' } })); }
{ const s = sum({ price: 9242, tax: 8.25, mode: 'added' });
  add(g, 'nearest', 'When no exact answer exists', 'No price in whole cents gives $100.05 here, so we show the nearest and say so.', main({ lines: [row('Price', found('≈ $92.42')), row(...taxLine(usd, s, 8.25))], pay: '$100.05', payClass: 'sel', under: note(`Nearest price. It comes to ${usd.f(s.pay)}`), strip: modes(['Find original price'], 0), keys: { unit: '' } })); }
add(g, 'too-high', 'Paying more than the price', 'Plain words, no red, and never a negative discount.', main({ lines: [row('Price', '$80.00'), row('Discount', 'None')], adds: ADD, pay: '$95.00', payClass: 'sel', under: note('That’s more than the original price', 1), strip: modes(FIND, 0), keys: { unit: '' } }));

g = 'Deals';
add(g, 'deal-list', 'Choosing a deal', 'Each one shows its true discount before you pick it.', sheet('Deals', `<div class="scroll">${row('Buy 1, get 1 free', '50% off')}${row('Buy 1, get 1 half price', '25% off')}${row('3 for the price of 2', '33.3% off')}${row('2 for a set price', '')}${row('Another deal', '')}${row('No deal, just more than one', '')}<p class="about">The percentages are the real saving across everything you take home.</p></div>`));
{ const s = sum({ price: 4000, qty: 2, deal: 2000 });
  add(g, 'deal-on', 'Buy one, get one half price', 'Price per item sits under “You pay”.', main({ lines: [row(`${sel('$40.00')} × 2`, usd.f(s.gross)), row('Buy 1, get 1 half price', less(usd, 2000))], adds: ['+ Discount', '+ Tax'], each: usd.f(s.pay / 2) + ' each', pay: usd.f(s.pay), under: save(usd, s), keys: { unit: '' } })); }
{ const s = sum({ price: 4000, qty: 2, deal: 2000, cuts: [{ pct: 10 }], tax: 8.25, mode: 'added' });
  add(g, 'deal-everything', 'Deal, discount and tax together', 'The deal always comes first, then discounts, then tax.', main({ lines: [row('$40.00 × 2', usd.f(s.gross)), row('Buy 1, get 1 half price', less(usd, 2000)), row(`Extra ${sel('10%')} off`, less(usd, s.took[0])), row(...taxLine(usd, s, 8.25))], adds: ['+ Discount'], each: usd.f(s.pay / 2) + ' each', pay: usd.f(s.pay), under: save(usd, s), chip: 10 })); }
{ const s = sum({ price: 1500, qty: 5, deal: 1500 });
  add(g, 'deal-custom', 'Making your own deal', 'The deal is filled in as receipt lines, with the usual keys and a live total.', main({ lines: [row('Buy', '2'), row('Get', '1'), row('Discount on those', sel('100%')), row('How many you’re buying', '5')], adds: ['Done', 'Remove deal'], each: usd.f(s.pay / 5) + ' each', pay: usd.f(s.pay), under: save(usd, s), strip: modes(['Buy some, get some', 'Set price'], 0), keys: { unit: '%' } })); }
{ const s = sum({ price: 1800, qty: 2, deal: 600 });
  add(g, 'deal-set-price', 'Two for a set price', 'The other half of the same screen.', main({ lines: [row('Buy', '2'), row('For', typing('$30')), row('How many you’re buying', '2')], adds: ['Done', 'Remove deal'], each: usd.f(s.pay / 2) + ' each', pay: usd.f(s.pay), under: save(usd, s), strip: modes(['Buy some, get some', 'Set price'], 1), keys: { unit: '' } })); }
add(g, 'deal-no-saving', 'A deal that isn’t one', 'Two at $14.00 already cost less than “2 for $30”.', main({ lines: [row(`${sel('$14.00')} × 2`, '$28.00'), row('2 for $30.00', '$0.00')], adds: ['+ Discount', '+ Tax'], each: '$14.00 each', pay: '$28.00', under: note('No saving with this deal', 1), keys: { unit: '' } }));

g = 'Everything else';
add(g, 'country', 'Country and currency', 'Search matches country, currency name and code.', sheet('Where are you shopping?', `<input class="search" id="country-search" aria-label="Search countries" placeholder="Country or currency"><div class="scroll"><p class="group">Now</p>${row('United States', 'USD $', 'at')}<p class="group">All countries</p>${[['Argentina', 'ARS $'], ['Australia', 'AUD $'], ['Austria', 'EUR €'], ['Bahrain', 'BHD'], ['Bangladesh', 'BDT ৳'], ['Belgium', 'EUR €'], ['Brazil', 'BRL R$'], ['Canada', 'CAD $']].map(c => row(...c)).join('')}</div>`));
add(g, 'menu', 'Menu', 'Everything that isn’t the sum lives here.', sheet('Menu', `<div class="scroll">${row('Share this receipt', '')}${row('Country and currency', 'US $')}${row('Add to Home Screen', '')}${row('How the sums work', '')}${row('Privacy', '')}${row('Send feedback', '')}<p class="about">No ads. No account. Your prices stay on your phone unless you share them.</p></div>`));
add(g, 'share', 'Share', 'On phones, “Send link” opens the phone’s own share menu.', sheet('Share this receipt', `<div class="scroll"><div class="slip">Price        $80.00
30% off     −$24.00
Extra 20%   −$11.20
Tax 8.25%    +$3.70
You pay      $48.50
You save $35.20, 44% off</div><button class="do main">Send link</button><button class="do">Copy link</button><button class="do">Copy as text</button><p class="about">The link itself holds the prices. We never see them, but anyone with the link can.</p></div>`));
add(g, 'undo', 'After tapping New', 'Undo takes the place of the hint for 5 seconds. Nothing pops up over the keys.', start({ under: '<p class="note">Receipt cleared <button class="undo">Undo</button></p>' }));
add(g, 'install', 'Suggesting the Home Screen', 'From the second visit, once, and only above an empty receipt.', start({ hint: '<div class="hint"><p>Keep this on your Home Screen? It works without signal.</p><div><button>Show me how</button><button>No thanks</button></div></div>' }));
add(g, 'offline', 'No signal', 'One word in the corner. Everything still works.', vec2({ bar: '<small>Offline</small>' }));

g = 'Countries and languages';
{ const s = sum({ price: 1980, cuts: [{ pct: 20 }], tax: 10, mode: 'included' });
  add(g, 'yen', 'Currency without decimals', 'The decimal key disappears.', main({ cur: jpy, lines: [row('Price', sel(jpy.f(1980))), row('20% off', less(jpy, s.took[0])), row('Includes 10% tax', jpy.f(s.t), 'quiet')], pay: jpy.f(s.pay), under: save(jpy, s), chip: 20, keys: { dot: '', unit: '', cur: '¥' } })); }
{ const s = sum({ price: 17855714, cuts: [{ pct: 30 }], tax: 11, mode: 'included' });
  add(g, 'long-total', 'Very long totals', 'The total shrinks to stay on one line.', main({ cur: idr, lines: [row('Price', sel(idr.f(17855714))), row('30% off', less(idr, s.took[0])), row('Includes 11% tax', idr.f(s.t), 'quiet')], pay: idr.f(s.pay), under: save(idr, s), chip: 30, keys: { dot: '', unit: '', cur: 'Rp' } })); }
{ const s = sum({ price: 8000, cuts: [{ pct: 30 }, { pct: 20 }], tax: 19, mode: 'included' });
  add(g, 'german', 'Longer words (German)', 'Placeholder translation, to test the space. Not checked by a native speaker.', main({ cur: deu, lines: [row('Preis', deu.f(8000)), row('30 % Rabatt', less(deu, s.took[0])), row(`Zusätzlich ${sel('20 %')} Rabatt`, less(deu, s.took[1])), row('Enthält 19 % MwSt.', deu.f(s.t), 'quiet')], adds: ['+ Rabatt', '+ Angebot'], payLabel: 'Zu zahlen', pay: deu.f(s.pay), under: `<span class="save">Sie sparen ${deu.f(s.saved)}, ${s.eff} %</span>`, chip: 20, keys: { dot: ',', cur: '€', next: 'Weiter', fresh: 'Neu' } }), { lang: 'de' }); }
{ const s = sum({ price: 8000, cuts: [{ pct: 30 }, { pct: 20 }], tax: 15, mode: 'included' });
  add(g, 'arabic', 'Right to left (Arabic)', 'Lines mirror, number keys don’t. Placeholder translation, not checked by a native speaker.', main({ cur: sar, lines: [row('السعر', sar.f(8000)), row('خصم <bdi>30%</bdi>', '<bdi dir="ltr">−' + (s.took[0] / 100).toFixed(2) + '</bdi> ر.س'), row(`خصم إضافي ${sel('<bdi dir="ltr">20%</bdi>')}`, '<bdi dir="ltr">−' + (s.took[1] / 100).toFixed(2) + '</bdi> ر.س'), row('يشمل ضريبة <bdi>15%</bdi>', sar.f(s.t), 'quiet')], adds: ['+ خصم', '+ عرض'], payLabel: 'تدفع', pay: sar.f(s.pay), under: `<span class="save">وفّرت ${sar.f(s.saved)}، <bdi>${s.eff}%</bdi></span>`, chip: 20, keys: { cur: 'ر.س', next: 'التالي', fresh: 'جديد' } }), { lang: 'ar', dir: 'rtl' }); }

g = 'Screen sizes';
add(g, 'size-320', 'Smallest phone, 320 × 568', 'The add buttons move to the top bar.', vec2(), { w: 320, h: 568 });
add(g, 'size-553', 'Small iPhone with Safari’s bars, 375 × 553', 'Every line, the total and all keys fit without scrolling.', vec2(), { h: 553 });
add(g, 'size-844', 'Large phone, 390 × 844', 'Lines, total and keys all grow.', vec2(), { w: 390, h: 844 });
add(g, 'size-landscape', 'Phone on its side, 667 × 375', 'Receipt left, keys right.', vec2(), { w: 667, h: 375 });
add(g, 'size-tablet', 'Tablet, 768 × 1024', 'The same till, centred.', vec2(), { w: 768, h: 1024 });
add(g, 'size-desktop', 'Desktop, 1280 × 800', 'The physical keyboard works too.', vec2(), { w: 1280, h: 800 });

// --- output
const font = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Martian+Mono:wdth,wght@75,400..700&display=swap">';
const app = (s, theme) => `<div class="app"${theme ? ` data-theme="${theme}"` : ''}${s.lang ? ` lang="${s.lang}"` : ''}${s.dir ? ` dir="${s.dir}"` : ''}><div class="till">${s.html}</div></div>`;
rmSync(new URL('screens/', here), { recursive: true, force: true });
mkdirSync(new URL('screens/', here));
S.forEach((s, i) => {
  s.file = String(i + 1).padStart(2, '0') + '-' + s.id + '.html';
  writeFileSync(new URL('screens/' + s.file, here), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${s.title}</title>
<!-- Made by design/build.mjs. Designed at ${s.w} × ${s.h}. Add ?theme=dark or ?theme=light to force a theme. -->
${font}
<link rel="stylesheet" href="../tokens.css">
<link rel="stylesheet" href="../receipt.css">
<style>body{margin:0}</style>
</head>
<body>
${app(s)}
<script>{const t=new URLSearchParams(location.search).get('theme');if(t)document.documentElement.dataset.theme=t;const c=document.querySelector('.chips');if(c)c.scrollLeft=${s.dir ? -53 : 53}}</script>
</body>
</html>
`);
});
const css = f => readFileSync(new URL(f, here), 'utf8');
const groups = [...new Set(S.map(s => s.group))], slug = t => t.toLowerCase().replace(/\W+/g, '-');
writeFileSync(new URL('index.html', here), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Till receipt screens</title>
<!-- Made by design/build.mjs. Edit that, tokens.css or receipt.css, then run it again. -->
${font}
<style>
${css('tokens.css')}
${css('receipt.css')}
body{margin:0;background:#e3e4e8;color:#161a30;font:16px/1.5 system-ui,sans-serif}
.top,.group-of{padding-inline:max(16px,4vw)}.top{padding-top:36px}
.top h1{font-size:34px;line-height:1.1;margin:0 0 8px;letter-spacing:-.02em}.top p{margin:0;max-width:62ch}
nav{position:sticky;top:0;z-index:2;background:#e3e4e8;padding:8px max(16px,4vw);display:flex;gap:4px 20px;overflow-x:auto;align-items:center;margin-top:14px}
nav a{flex:none;color:inherit;line-height:44px}nav label{flex:none;display:flex;gap:8px;align-items:center;height:44px;font-weight:600}nav input{width:20px;height:20px}
.group-of{padding-bottom:20px;scroll-margin-top:64px}.group-of h2{font-size:24px;margin:28px 0 16px}
.wall{display:flex;flex-wrap:wrap;gap:32px 24px;align-items:flex-start}
figure{margin:0;max-width:100%}figcaption{max-width:375px;min-height:92px;font-size:15px;line-height:1.45}figcaption b{display:block;font-size:16px}
.wide{overflow-x:auto;max-width:100%}.wide .app{border-radius:18px;overflow:hidden}
</style>
</head>
<body>
<div class="top"><h1>Till receipt screens</h1><p>All ${S.length} states of the calculator. These are pictures: the buttons don’t work yet, but every sum is correct.</p></div>
<nav><label><input type="checkbox" id="dark"> Dark</label>${groups.map(x => `<a href="#${slug(x)}">${x}</a>`).join('')}</nav>
${groups.map(x => `<section class="group-of" id="${slug(x)}"><h2>${x}</h2><div class="wall">${S.filter(s => s.group === x).map(s => `<figure><figcaption><b>${s.title}</b>${s.about}</figcaption><div class="wide">${app(s, 'light').replace('class="app"', `class="app" style="width:${s.w}px;height:${s.h}px"`)}</div></figure>`).join('')}</div></section>`).join('\n')}
<script>
{
  const dark = document.getElementById('dark');
  dark.addEventListener('change', () => { for (const a of document.querySelectorAll('.app')) a.dataset.theme = dark.checked ? 'dark' : 'light'; });
  for (const l of document.querySelectorAll('.lines.more')) l.scrollTop = l.scrollHeight;
  for (const c of document.querySelectorAll('.chips')) c.scrollLeft = c.closest('[dir=rtl]') ? -53 : 53;
}
</script>
</body>
</html>
`);
writeFileSync(new URL('screens/list.json', here), JSON.stringify(S.map(({ file, id, w, h }) => ({ file, id, w, h }))));
console.log(S.length + ' screens');
