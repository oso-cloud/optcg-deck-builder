// Phone layout check for WebKit (iPhone) and Chromium (Android widths).
//
//   npm install playwright && npx playwright install webkit chromium
//   node scripts/phone-layout.mjs
//
// iPhone runs simulate a home-screen safe area (Dynamic Island + home
// indicator) by overriding the CSS variables that are normally
// env(safe-area-inset-*). Android runs leave those at 0.
// Screenshots are written to ./phone-shots.

import { chromium, webkit, devices } from 'playwright';
import fs from 'fs';
import path from 'path';

// The page CSP blocks eval. Playwright's waitForFunction polls with eval in
// the page, so a condition that is not already true throws. Poll with evaluate.
function useDirectPoll(page) {
  page.waitForFunction = async (fn, arg, options) => {
    const timeout = options && typeof options.timeout === 'number' ? options.timeout : 30000;
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
      if (await page.evaluate(fn, arg)) return;
      await page.waitForTimeout(30);
    }
    throw new Error('waitForFunction timed out');
  };
}

const out = path.resolve('phone-shots');
fs.mkdirSync(out, { recursive: true });

const iphoneUA = devices['iPhone 15'].userAgent;
const deck = {
  cur: 'd1',
  decks: {
    d1: {
      name: 'Phone Deck',
      leader: 'OP18-001',
      cards: { 'OP18-003': 2, 'OP18-010': 1, 'EB05-001': 1 },
      notes: 'keep',
      matches: [{ r: 'W', o: 'Kaido', t: 1 }],
      updated: 1,
    },
  },
};

function seed(insets) {
  const json = JSON.stringify(JSON.stringify(deck));
  const insetJs = insets
    ? `const applyInsets = () => {
        const el = document.documentElement;
        if (!el) return;
        el.style.setProperty('--sat', '${insets.top}px');
        el.style.setProperty('--sab', '${insets.bottom}px');
        el.style.setProperty('--sal', '${insets.left}px');
        el.style.setProperty('--sar', '${insets.right}px');
      };
      applyInsets();
      document.addEventListener('DOMContentLoaded', applyInsets);`
    : '';
  return `${insetJs}
  try {
    localStorage.setItem('optcg_cards_v2', JSON.stringify({ t: Date.now(), d: [{ id: 'OP01-001', name: 'Stub', text: 'x', set: 'Romance Dawn', setId: 'OP-01', rarity: 'C', color: 'Red', type: 'Character', life: null, cost: 1, power: 1000, subs: '', counter: 1000, attr: 'Strike', img: '' }] }));
    localStorage.setItem('optcg_decks_v2', ${json});
  } catch (e) {}`;
}

const fails = [];
function check(cond, msg, extra) {
  if (!cond) fails.push(msg + (extra ? ' ' + JSON.stringify(extra) : ''));
}

// 2026-12-13 ST-37 / ST-38 full deck lists. English text is unofficial.
const DEC13_CARDS = {
  'ST37-002': { name: 'Usopp', includes: ['[Blocker]', 'new target of the attack', '[On K.O.]', '2000 power or less'], types: 'Alabasta Straw Hat Crew', tags: ['Character', 'Red', 'Cost 2', 'Power 1000', 'Counter +1000', 'Ranged', 'C'], img: 'st37/ST37-002.webp' },
  'ST37-003': { name: 'Sanji', includes: ['[On Play]', '{Alabasta}', 'base power of 4000 or less'], types: 'Alabasta Straw Hat Crew', tags: ['Character', 'Red', 'Cost 2', 'Power 3000', 'Counter +2000', 'Strike', 'C'], img: 'st37/ST37-003.webp' },
  'ST37-004': { name: 'Tony Tony.Chopper', exactText: '(no effect text)', types: 'Animal Alabasta Straw Hat Crew', tags: ['Character', 'Red', 'Cost 4', 'Power 6000', 'Counter +1000', 'Strike', 'C'], img: 'st37/ST37-004.webp' },
  'ST37-008': { name: 'Roronoa Zoro', includes: ['[DON!! x1]', '+1000 power'], types: 'Alabasta Straw Hat Crew', tags: ['Character', 'Red', 'Cost 2', 'Power 4000', 'Slash', 'C'], noCounter: true, img: 'st37/ST37-008.webp' },
  'ST37-009': { name: 'Igaram', includes: ['{Alabasta}', 'removed from the field', "bottom of its owner's deck"], types: 'Alabasta', tags: ['Character', 'Blue', 'Cost 1', 'Power 2000', 'Counter +2000', 'Ranged', 'C'], img: 'st37/ST37-009.webp' },
  'ST37-010': { name: 'Kohza', includes: ['[On Play] Draw 1 card', '[On K.O.]', 'trashes 1 card from their hand'], types: 'Alabasta', tags: ['Character', 'Blue', 'Cost 2', 'Power 3000', 'Counter +1000', 'Slash', 'C'], img: 'st37/ST37-010.webp' },
  'ST37-011': { name: 'Smoker', exactText: '(no effect text)', types: 'Alabasta Navy', tags: ['Character', 'Blue', 'Cost 6', 'Power 8000', 'Counter +1000', 'Special', 'C'], img: 'st37/ST37-011.webp' },
  'ST37-014': { name: 'Matsuge', includes: ['{Alabasta}', 'gains [Blocker]'], types: 'Animal Alabasta', tags: ['Character', 'Blue', 'Cost 1', 'Power 1000', 'Counter +1000', 'Strike', 'C'], img: 'st37/ST37-014.webp' },
  'ST37-017': { name: "I'll Surpass You!!!!", includes: ['[Main]', 'base power of 10000 or less', '[Trigger]', '−3000 power'], types: 'Alabasta Straw Hat Crew', tags: ['Event', 'Red', 'Cost 6', 'C'], noPower: true, noCounter: true, img: 'st37/ST37-017.webp' },
  'ST38-002': { name: 'Miss Wednesday', exactText: '(no effect text)', types: 'Baroque Works', tags: ['Character', 'Blue', 'Cost 5', 'Power 6000', 'Counter +2000', 'Slash', 'C'], img: 'st38/ST38-002.webp' },
  'ST38-006': { name: 'Miss Valentine (Mikita)', includes: ['[On K.O.]', '"Baroque Works"', 'draw 2 cards'], types: 'Baroque Works', tags: ['Character', 'Blue', 'Cost 4', 'Power 5000', 'Counter +1000', 'Strike', 'C'], img: 'st38/ST38-006.webp' },
  'ST38-007': { name: 'Miss Merry Christmas (Drophy)', includes: ['[Blocker]', '[On K.O.]', '4 or fewer cards', 'draw 1 card'], types: 'Baroque Works', tags: ['Character', 'Blue', 'Cost 3', 'Power 2000', 'Counter +1000', 'Slash', 'C'], img: 'st38/ST38-007.webp' },
  'ST38-009': { name: 'Mr.1 (Daz Bonez)', includes: ['10 or more cards in your trash', 'gains [Rush]'], types: 'Baroque Works', tags: ['Character', 'Black', 'Cost 5', 'Power 6000', 'Slash', 'C'], noCounter: true, img: 'st38/ST38-009.webp' },
  'ST38-012': { name: 'Mr.4 (Babe)', includes: ['[Activate: Main] [Once Per Turn]', '"Baroque Works"', '+2000 power', "opponent's next End Phase"], types: 'Baroque Works', tags: ['Character', 'Black', 'Cost 5', 'Power 6000', 'Counter +1000', 'Strike', 'C'], img: 'st38/ST38-012.webp' },
  'ST38-013': { name: 'Mr.5 (Gem)', includes: ['[On Play]', 'base cost of 4 or more', 'cost of 5 or less', '[On K.O.]', 'trashes 2 cards'], types: 'Baroque Works', tags: ['Character', 'Black', 'Cost 6', 'Power 7000', 'Counter +1000', 'Special', 'C'], img: 'st38/ST38-013.webp' },
  'ST38-014': { name: 'Mr.9', exactText: '(no effect text)', types: 'Baroque Works', tags: ['Character', 'Black', 'Cost 4', 'Power 6000', 'Counter +1000', 'Strike', 'C'], img: 'st38/ST38-014.webp' },
  'ST38-016': { name: 'Who the Hell Do You Think I Am!!!', includes: ['[Main]', 'rest 1 of your DON!!', '"Baroque Works"', '[Counter]', '+4000 power'], types: 'The Seven Warlords of the Sea Baroque Works', tags: ['Event', 'Black', 'Cost 1', 'C'], noPower: true, noCounter: true, img: 'st38/ST38-016.webp' },
};
const DEC13_IDS = Object.keys(DEC13_CARDS);

// 2026-12-16 EB-06 reveals. English text is unofficial. Officially revealed by Bandai JP.
const DEC16_CARDS = {
  'EB06-008': { name: 'Lucky.Roux', includes: ["[On Your Opponent's Attack]", '6000 power or less'], types: 'East Blue Red-Haired Pirates', tags: ['Character', 'Red', 'Cost 5', 'Power 5000', 'Counter +2000', 'Ranged', 'C'], img: 'eb06/EB06-008.webp' },
  'EB06-013': { name: 'Alvida', includes: ['{East Blue}', 'removed from the field', 'you may rest this Character instead', '[Blocker]'], types: 'East Blue Alvida Pirates', tags: ['Character', 'Green', 'Cost 2', 'Power 1000', 'Counter +1000', 'Strike', 'C'], img: 'eb06/EB06-013.webp' },
  'EB06-025': { name: 'Hatchan', includes: ['[On K.O.]', 'Draw 2 cards', 'trash 1 card from your hand', '[Activate: Main]', 'bottom of your deck'], types: 'Fish-Man East Blue Arlong Pirates', tags: ['Character', 'Blue', 'Cost 1', 'Power 2000', 'Counter +2000', 'Slash', 'C'], img: 'eb06/EB06-025.webp' },
};
const DEC16_IDS = Object.keys(DEC16_CARDS);

// 2026-12-19 EB-06 reveals. Six JP livestream cards use unofficial English.
// Crocus, Koby, and Jiron are official English reveals.
const DEC19_CARDS = {
  'EB06-002': { name: 'Sanji', includes: ['7000 base power', '[On Play]', '[Rush]', '−4000 power'], types: 'East Blue Straw Hat Crew', tags: ['Character', 'Red', 'Cost 4', 'Power 1000', 'Counter +2000', 'Strike', 'R'], img: 'eb06/EB06-002.webp', unofficial: true },
  'EB06-012': { name: 'Adio & Divine Breath', includes: ['[On Play]', '{ODYSSEY}', 'cost of 5 or less', 'Refresh Phase'], types: 'ODYSSEY', tags: ['Character', 'Green', 'Cost 9', 'Power 10000', 'Special', 'R'], noCounter: true, img: 'eb06/EB06-012.webp', unofficial: true },
  'EB06-027': { name: 'Lucy', includes: ['[Blocker]', '[On Play]', '{Dressrosa}', 'cost of 4 or less'], types: 'Dressrosa Revolutionary Army', tags: ['Character', 'Blue', 'Cost 6', 'Power 8000', 'Strike', 'R'], noCounter: true, img: 'eb06/EB06-027.webp', unofficial: true },
  'EB06-034': { name: 'Crocus', includes: ['"Roger Pirates"', '[Blocker]', '[On Play]', 'DON!! cards given'], types: 'Former Roger Pirates', tags: ['Character', 'Purple', 'Cost 2', 'Power 1000', 'Counter +1000', 'Wisdom', 'C'], img: 'eb06/EB06-034.webp', unofficial: false },
  'EB06-036': { name: 'Scopper Gaban', includes: ['[On Play]', 'DON!! cards given', "opponent's Life cards", '[When Attacking]', '6000 power or less'], types: 'Elbaph Former Roger Pirates', tags: ['Character', 'Purple', 'Cost 7', 'Power 9000', 'Slash', 'R'], noCounter: true, img: 'eb06/EB06-036.webp', unofficial: true },
  'EB06-044': { name: 'Koby', includes: ['[On Play]', '{Navy}', 'draw 4 cards'], types: 'East Blue Navy', tags: ['Character', 'Black', 'Cost 3', 'Power 4000', 'Counter +1000', 'Strike', 'C'], img: 'eb06/EB06-044.webp', unofficial: false },
  'EB06-047': { name: 'Monkey.D.Luffy', includes: ['[Activate: Main]', '[Monkey.D.Luffy]', '1000 power', 'from your trash'], types: 'East Blue Foosha Village', tags: ['Character', 'Black', 'Cost 1', 'Power 0', 'Counter +2000', 'Strike', 'R'], img: 'eb06/EB06-047.webp', unofficial: true },
  'EB06-053': { name: 'Gan.Fall & Pierre', includes: ['[Blocker]', '[On Play]', "opponent's Life cards"], types: 'Animal Sky Island', tags: ['Character', 'Yellow', 'Cost 4', 'Power 6000', 'Slash/Strike', 'R'], noCounter: true, img: 'eb06/EB06-053.webp', unofficial: true },
  'EB06-056': { name: 'Jiron', includes: ['[When Attacking]', '−3000 power', '[Trigger]', '{Revolutionary Army}', '5 or less Life cards'], types: 'Revolutionary Army', tags: ['Character', 'Yellow', 'Cost 4', 'Power 5000', 'Counter +1000', 'Strike', 'C'], img: 'eb06/EB06-056.webp', unofficial: false },
};
const DEC19_IDS = Object.keys(DEC19_CARDS);

// 2026-12-22 EB-06 reveals. Lim, Mr.Store, and Silvers Rayleigh are official English reveals.
const DEC22_CARDS = {
  'EB06-018': { name: 'Lim', includes: ['[On Play]/[On K.O.]', '{ODYSSEY}', '[Activate: Main]', '[Once Per Turn]', 'base cost of 5'], types: 'ODYSSEY', tags: ['Character', 'Green', 'Cost 5', 'Power 3000', 'Counter +1000', 'Wisdom', 'C'], img: 'eb06/EB06-018.webp', unofficial: false },
  'EB06-028': { name: 'Mr.Store', includes: ['every 4 Events', '[Once Per Turn]', "opponent's effect", 'trash 2 cards'], types: 'Dressrosa Blackbeard Pirates', tags: ['Character', 'Blue', 'Cost 4', 'Power 5000', 'Counter +1000', 'Strike', 'C'], img: 'eb06/EB06-028.webp', unofficial: false },
  'EB06-035': { name: 'Silvers Rayleigh', includes: ['[On Play]', 'DON!! cards given', '"Roger Pirates"', '7000 power or less', 'other than [Silvers Rayleigh]'], types: 'Former Roger Pirates', tags: ['Character', 'Purple', 'Cost 6', 'Power 7000', 'Counter +1000', 'Slash', 'C'], img: 'eb06/EB06-035.webp', unofficial: false },
};
const DEC22_IDS = Object.keys(DEC22_CARDS);

// 2026-12-25 EB-06 reveals. Higuma, Krieg, and Brook are official English reveals.
const DEC25_CARDS = {
  'EB06-004': { name: 'Higuma', includes: ['[On Play]', '2000 base power or less'], types: 'East Blue Mountain Bandits', tags: ['Character', 'Red', 'Cost 1', 'Power 1000', 'Counter +2000', 'Slash', 'R'], img: 'eb06/EB06-004.webp', unofficial: false },
  'EB06-015': { name: 'Krieg', includes: ['[Blocker]', 'new target of the attack', '[On Play]', '{East Blue}', 'Draw 2 cards', 'rested DON!!'], types: 'East Blue Krieg Pirates', tags: ['Character', 'Green', 'Cost 6', 'Power 8000', 'Slash', 'R'], noCounter: true, img: 'eb06/EB06-015.webp', unofficial: false },
  'EB06-046': { name: 'Brook', includes: ['[On Play]', 'cost of 2 or less', '[On K.O.]', '[Laboon]', 'cost of 5 or less'], types: 'Straw Hat Crew', tags: ['Character', 'Black', 'Cost 5', 'Power 6000', 'Counter +1000', 'Slash', 'C'], img: 'eb06/EB06-046.webp', unofficial: false },
};
const DEC25_IDS = Object.keys(DEC25_CARDS);

// 2026-12-28 EB-06 reveals. Lucy, Issho, and Gecko Moria are official English reveals.
const DEC28_CARDS = {
  'EB06-026': { name: 'Lucy', includes: ['[On Play]', '{Dressrosa}', '8000 base power or more', '[Sabo]', 'DON!! cards on your field'], types: 'Dressrosa Straw Hat Crew', tags: ['Character', 'Blue', 'Cost 2', 'Power 3000', 'Counter +2000', 'Strike', 'R'], img: 'eb06/EB06-026.webp', unofficial: false },
  'EB06-031': { name: 'Issho', includes: ['DON!! cards on your field', '{Navy}', '+3 cost', '[On Play]', 'DON!! −1', 'cost of 9 or less', 'Refresh Phase'], types: 'Dressrosa Admiral Navy', tags: ['Character', 'Purple', 'Cost 7', 'Power 8000', 'Slash', 'R'], noCounter: true, img: 'eb06/EB06-031.webp', unofficial: false },
  'EB06-043': { name: 'Gecko Moria', includes: ['+4 cost', '[On Play]', '{Thriller Bark Pirates}', 'cost of 4 or less', 'different card names', 'from your trash rested'], types: 'The Seven Warlords of the Sea Thriller Bark Pirates', tags: ['Character', 'Black', 'Cost 9', 'Power 8000', 'Special', 'R'], noCounter: true, img: 'eb06/EB06-043.webp', unofficial: false },
};
const DEC28_IDS = Object.keys(DEC28_CARDS);

// 2026-12-31 EB-06 reveals. Portgas.D.Ace, Gaimon, and Perona are official English reveals.
const DEC31_CARDS = {
  'EB06-005': { name: 'Portgas.D.Ace', includes: ['[On Play]', '[Portgas.D.Ace]', '[Monkey.D.Luffy]', '6000 power or less', '"Whitebeard Pirates"', 'cannot play Character cards'], types: 'Alabasta Whitebeard Pirates', tags: ['Character', 'Red', 'Cost 6', 'Power 8000', 'Special', 'R'], noCounter: true, img: 'eb06/EB06-005.webp', unofficial: false },
  'EB06-014': { name: 'Gaimon', includes: ['[On Play]', 'Look at 4 cards', '{East Blue}', 'bottom of your deck'], types: 'East Blue', tags: ['Character', 'Green', 'Cost 1', 'Power 0', 'Counter +2000', 'Wisdom', 'R'], img: 'eb06/EB06-014.webp', unofficial: false },
  'EB06-057': { name: 'Perona', includes: ['[On K.O.]', 'Draw 1 card', '[Activate: Main]', '[Once Per Turn]', "opponent's Life cards", 'rest this Character'], types: 'Thriller Bark Pirates', tags: ['Character', 'Yellow', 'Cost 2', 'Power 2000', 'Counter +2000', 'Special', 'R'], img: 'eb06/EB06-057.webp', unofficial: false },
};
const DEC31_IDS = Object.keys(DEC31_CARDS);

// 2027-01-01 EB-06 reveal. Tashigi is an official English reveal.
const JAN01_CARDS = {
  'EB06-038': { name: 'Tashigi', includes: ['[On Play]', 'DON!! card as rested', 'DON!! deck', '{Navy}', 'trash 1 card from your hand'], types: 'East Blue Navy', tags: ['Character', 'Purple', 'Cost 4', 'Power 5000', 'Counter +2000', 'Slash', 'R'], img: 'eb06/EB06-038.webp', unofficial: false },
};
const JAN01_IDS = Object.keys(JAN01_CARDS);

async function layout(page) {
  return page.evaluate(() => {
    const iw = innerWidth, ih = innerHeight;
    const cs = getComputedStyle(document.documentElement);
    const sat = parseFloat(cs.getPropertyValue('--sat')) || 0;
    const sab = parseFloat(cs.getPropertyValue('--sab')) || 0;
    const search = document.getElementById('search').getBoundingClientRect();
    const news = document.getElementById('btnNews').getBoundingClientRect();
    const refresh = document.getElementById('btnRefresh').getBoundingClientRect();
    const sort = document.getElementById('sort').getBoundingClientRect();
    const filters = document.getElementById('btnFilters').getBoundingClientRect();
    const deckBtn = document.getElementById('btnDeckPanel').getBoundingClientRect();
    const donBtn = document.getElementById('btnDonSim').getBoundingClientRect();
    const bar = document.getElementById('topbar');
    const barPad = parseFloat(getComputedStyle(bar).paddingTop);
    const gridPad = parseFloat(getComputedStyle(document.getElementById('grid')).paddingBottom);
    const kids = [search, news, refresh, sort, filters, deckBtn, donBtn];
    return {
      iw, ih, sat, sab, barPad, gridPad,
      searchTop: Math.round(search.top),
      searchFont: getComputedStyle(document.getElementById('search')).fontSize,
      sortFont: getComputedStyle(document.getElementById('sort')).fontSize,
      taFont: getComputedStyle(document.getElementById('exptext')).fontSize,
      newsTop: Math.round(news.top),
      refreshTop: Math.round(refresh.top),
      sameRow: Math.abs(news.top - refresh.top) < 4 && Math.abs(news.top - sort.top) < 8,
      inside: kids.every(r => r.left >= -1 && r.right <= iw + 1 && r.bottom <= ih + 1),
      overflowX: document.documentElement.scrollWidth > iw + 1,
      capable: document.querySelector('meta[name="apple-mobile-web-app-capable"]')?.content,
      statusBar: document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.content,
      viewport: document.querySelector('meta[name="viewport"]')?.content,
    };
  });
}

async function gridTiles(page, label, shots) {
  await page.waitForFunction(() => document.querySelectorAll('#grid .card .add-bar button').length >= 6);
  const imgDeadline = Date.now() + 8000;
  while (Date.now() < imgDeadline) {
    const loaded = await page.evaluate(() => [...document.querySelectorAll('#grid .card img')].slice(0, 9).filter(img => img.classList.contains('is-loaded') && img.naturalWidth > 0).length);
    if (loaded >= 3) break;
    await page.waitForTimeout(80);
  }
  const geom = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('#grid .card')];
    const sample = cards.slice(0, 12);
    const groups = new Map();
    for (const el of sample) {
      const top = Math.round(el.getBoundingClientRect().top);
      const key = [...groups.keys()].find(k => Math.abs(k - top) < 4);
      groups.set(key == null ? top : key, (groups.get(key == null ? top : key) || 0) + 1);
    }
    const cols = groups.size ? Math.max(...groups.values()) : 0;
    const tiles = cards.slice(0, 24).map(el => {
      const art = el.querySelector('.card-art');
      const img = el.querySelector('img');
      const bar = el.querySelector('.add-bar');
      const btn = bar && bar.querySelector('button');
      const name = el.querySelector('.cf-name');
      const ar = art.getBoundingClientRect();
      const br = bar.getBoundingClientRect();
      const ir = img.getBoundingClientRect();
      const nr = name.getBoundingClientRect();
      const bt = btn.getBoundingClientRect();
      const overlaps = (a, b) => a.height > 1 && b.height > 1 && a.bottom > b.top + 1 && a.top < b.bottom - 1 && a.right > b.left + 1 && a.left < b.right - 1;
      const buttons = [...bar.querySelectorAll('button')].map(b => {
        const r = b.getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height), text: (b.textContent || '').trim() };
      });
      return {
        id: el.dataset.id,
        name: name.textContent,
        artH: Math.round(ar.height),
        artW: Math.round(ar.width),
        tileH: Math.round(el.getBoundingClientRect().height),
        barTop: Math.round(br.top),
        artBottom: Math.round(ar.bottom),
        artCovered: overlaps(ar, br),
        imgCovered: ir.height > 2 && overlaps(ir, br),
        nameCovered: overlaps(nr, br),
        ratio: ar.width > 0 ? ar.height / ar.width : 0,
        buttons,
        inView: bt.width > 0 && el.getBoundingClientRect().right <= innerWidth + 1 && el.getBoundingClientRect().left >= -1,
      };
    });
    return { cols, n: cards.length, tiles };
  });
  check(geom.cols === 3 && geom.n >= 6, `${label} grid stays 3 columns`, { cols: geom.cols, n: geom.n });
  const bad = geom.tiles.filter(t =>
    t.artCovered || t.imgCovered || t.nameCovered ||
    t.barTop + 1 < t.artBottom ||
    t.ratio < 1.3 || t.ratio > 1.5 ||
    t.tileH > t.artH + 56 ||
    t.buttons.length < 1 ||
    t.buttons.some(b => b.h < 34 || b.w < 40)
  );
  check(bad.length === 0, `${label} controls sit below the card art`, bad.slice(0, 4));
  const wide = geom.tiles.filter(t => t.inView && t.buttons.length === 1 && t.buttons[0].w < t.artW * 0.7);
  check(wide.length === 0, `${label} leader control stays wide enough to tap`, wide.slice(0, 3));
  if (shots.tiles) await page.screenshot({ path: path.join(out, shots.tiles) });

  const saved = await page.evaluate(() => localStorage.getItem('optcg_decks_v2'));
  try {
    await page.fill('#search', 'OP18-003');
    await page.waitForFunction(() => {
      const el = document.querySelector('#grid .card[data-id="OP18-003"]');
      return !!(el && el.querySelector('.b-add') && el.querySelector('.b-rem'));
    });
    await page.click('#grid .card[data-id="OP18-003"] .b-add');
    await page.waitForFunction(() => {
      const store = JSON.parse(localStorage.getItem('optcg_decks_v2'));
      const badge = document.querySelector('#grid .card[data-id="OP18-003"] .qty-badge');
      return store.decks[store.cur].cards['OP18-003'] === 3 && badge && badge.textContent === '3';
    });
    const added = await page.evaluate(() => ({
      modal: document.getElementById('modal').classList.contains('open'),
      qty: JSON.parse(localStorage.getItem('optcg_decks_v2')).decks.d1.cards['OP18-003'],
    }));
    check(added.qty === 3 && !added.modal, `${label} tile + adds a copy`, added);
    await page.click('#grid .card[data-id="OP18-003"] .b-rem');
    await page.waitForFunction(() => {
      const store = JSON.parse(localStorage.getItem('optcg_decks_v2'));
      const badge = document.querySelector('#grid .card[data-id="OP18-003"] .qty-badge');
      return store.decks[store.cur].cards['OP18-003'] === 2 && badge && badge.textContent === '2';
    });
    check(true, `${label} tile − removes a copy`);

    await page.fill('#search', 'OP18-001');
    await page.waitForFunction(() => {
      const el = document.querySelector('#grid .card[data-id="OP18-001"]');
      return !!(el && el.querySelector('.add-bar .b-add'));
    });
    await page.click('#grid .card[data-id="OP18-001"] .add-bar .b-add');
    await page.waitForFunction(() => {
      const store = JSON.parse(localStorage.getItem('optcg_decks_v2'));
      return store.decks[store.cur].leader == null && !document.querySelector('#grid .card[data-id="OP18-001"] .qty-badge');
    });
    check(true, `${label} tile clears the leader`);
    await page.click('#grid .card[data-id="OP18-001"] .add-bar .b-add');
    await page.waitForFunction(() => {
      const store = JSON.parse(localStorage.getItem('optcg_decks_v2'));
      const badge = document.querySelector('#grid .card[data-id="OP18-001"] .qty-badge');
      return store.decks[store.cur].leader === 'OP18-001' && badge && badge.textContent === 'L';
    });
    check(true, `${label} tile sets the leader`);

    await page.fill('#search', 'OP18-006');
    await page.waitForFunction(() => !!document.querySelector('#grid .card[data-id="OP18-006"] .card-art'));
    await page.click('#grid .card[data-id="OP18-006"] .card-art');
    await page.waitForFunction(() => document.getElementById('modalbox')?.dataset.cardId === 'OP18-006');
    check(true, `${label} tile art still opens the card`);
    await page.click('.modalclose');
    await page.waitForFunction(() => !document.getElementById('modal').classList.contains('open'));
  } finally {
    await page.evaluate((raw) => {
      document.getElementById('modal')?.classList.remove('open');
      if (raw) {
        localStorage.setItem('optcg_decks_v2', raw);
        const savedStore = JSON.parse(raw);
        const d = savedStore.decks[savedStore.cur];
        deck.leader = d.leader ?? null;
        deck.cards = d.cards || {};
        deck.name = d.name;
        deck.notes = d.notes || '';
        deck.matches = d.matches || [];
        deck.updated = d.updated;
      }
      const search = document.getElementById('search');
      search.value = '';
      search.oninput({ target: search });
      renderDeck();
    }, saved);
  }
}

async function run(browserType, label, contextOpts, insets, shots) {
  const browser = await browserType.launch();
  const context = await browser.newContext(contextOpts);
  await context.addInitScript(seed(insets));
  const page = await context.newPage();
  useDirectPoll(page);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('#newsList .newsrow').length > 50, { timeout: 20000 });

  const sat = insets ? insets.top : 0;
  const sab = insets ? insets.bottom : 0;

  const newsBox = await page.evaluate(() => {
    const box = document.getElementById('newsbox').getBoundingClientRect();
    const close = document.getElementById('newsClose').getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(document.getElementById('newsbox')).paddingBottom);
    let expected = 0;
    const used = new Set();
    const batches = Array.isArray(window.CARD_NEWS) ? window.CARD_NEWS.slice().reverse() : [];
    for (const b of batches) {
      for (const id of b.ids || []) {
        if (typeof id === 'string' && !used.has(id) && byId.has(id)) { used.add(id); expected++; }
      }
    }
    return {
      closeTop: Math.round(close.top),
      closeIn: close.bottom <= innerHeight + 1 && close.right <= innerWidth + 1 && close.height >= 44,
      boxIn: box.left >= -1 && box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1,
      pad,
      n: document.querySelectorAll('.newsrow').length,
      expected,
    };
  });
  check(newsBox.n === newsBox.expected && newsBox.n > 0 && newsBox.boxIn && newsBox.closeIn && newsBox.closeTop >= sat - 1 && newsBox.pad + 0.5 >= sab, `${label} announcement clears safe area`, newsBox);
  const newsFit = await page.evaluate(() => {
    const iw = innerWidth;
    const bad = [];
    for (const el of document.querySelectorAll('.nname, .nmeta, .newsbatch, #newsTitle, #newsSub, #newsbox, #newsList')) {
      const r = el.getBoundingClientRect();
      const wide = r.right > iw + 1 || r.left < -1 || el.scrollWidth > el.clientWidth + 2;
      if (wide) bad.push((el.id || el.className) + ' ' + (el.textContent || '').trim().slice(0, 48));
    }
    return { bad, doc: document.documentElement.scrollWidth > iw + 1 };
  });
  check(!newsFit.doc && newsFit.bad.length === 0, `${label} news text fits`, newsFit);
  const newsHas = await page.evaluate((dec13) => {
    const rows = [...document.querySelectorAll('#newsList .newsrow')];
    const batch = (document.querySelector('#newsList .newsbatch')?.innerText || '').toLowerCase();
    const text = rows.map(r => r.innerText || '');
    const head = dec13.map(([id, name, color], i) => {
      const row = (text[i] || '').toLowerCase();
      return row.includes(id.toLowerCase()) && row.includes(name.toLowerCase()) && row.includes(color);
    });
    const priorIds = ['EB06-009', 'EB06-022', 'EB06-037', 'EB06-045', 'EB06-055', 'EB06-058', 'EB06-003', 'EB06-016', 'EB06-052', 'ST37-012', 'ST38-005', 'EB06-024', 'EB06-033', 'EB06-042', 'EB06-001', 'EB06-007', 'EB06-017', 'ST37-005', 'ST37-013', 'ST37-016', 'ST38-003', 'ST38-010', 'ST38-011', 'ST38-017', 'ST37-002', 'ST37-003', 'ST37-004', 'ST37-008', 'ST37-009', 'ST37-010', 'ST37-011', 'ST37-014', 'ST37-017', 'ST38-002', 'ST38-006', 'ST38-007', 'ST38-009', 'ST38-012', 'ST38-013', 'ST38-014', 'ST38-016', 'EB06-008', 'EB06-013', 'EB06-025', 'EB06-002', 'EB06-012', 'EB06-027', 'EB06-034', 'EB06-036', 'EB06-044', 'EB06-047', 'EB06-053', 'EB06-056', 'EB06-018', 'EB06-028', 'EB06-035', 'EB06-004', 'EB06-015', 'EB06-046', 'EB06-026', 'EB06-031', 'EB06-043', 'EB06-005', 'EB06-014', 'EB06-057'];
    return {
      headOk: head.every(Boolean),
      head: text.slice(0, dec13.length),
      batch,
      prior: priorIds.filter(id => text.some(t => t.includes(id))),
      priorWanted: priorIds.length,
    };
  }, [
    ['EB06-038', 'Tashigi', 'purple'],
  ]);
  check(newsHas.headOk && newsHas.prior.length === newsHas.priorWanted && newsHas.batch.includes('eb-06') && newsHas.batch.includes('tashigi') && !newsHas.batch.includes('unofficial'), `${label} news lists the 2027-01-01 cards`, newsHas);
  if (shots.news) await page.screenshot({ path: path.join(out, shots.news) });

  await page.click('#newsClose');
  const main = await layout(page);
  check(!errors.length, `${label} page errors`, errors);
  check(main.capable === 'yes' && main.statusBar === 'black-translucent', `${label} standalone meta`, main);
  check(main.viewport.includes('viewport-fit=cover'), `${label} viewport-fit`, main.viewport);
  check(!main.overflowX && main.inside && main.sameRow, `${label} top bar`, main);
  check(main.searchTop >= sat - 1 && main.barPad + 0.5 >= Math.max(8, sat), `${label} search below status bar`, main);
  check(main.gridPad + 0.5 >= Math.max(8, sab), `${label} grid above home indicator`, main);
  check(parseFloat(main.searchFont) >= 16 && parseFloat(main.sortFont) >= 16 && parseFloat(main.taFont) >= 16, `${label} inputs at least 16px`, main);
  if (shots.main) await page.screenshot({ path: path.join(out, shots.main) });
  console.log(label, 'searchTop', main.searchTop, 'barPad', main.barPad, 'gridPad', main.gridPad, 'fonts', main.searchFont);

  await gridTiles(page, label, shots);

  await page.click('#btnNews');
  await page.waitForSelector('#newsList .newsrow');
  await page.evaluate(() => document.querySelector('#newsList .newsrow').click());
  await page.waitForFunction(() => {
    const img = document.querySelector('#modalbox img');
    return img && img.complete && img.naturalWidth > 0;
  });
  const card = await page.evaluate(() => {
    const box = document.getElementById('modalbox').getBoundingClientRect();
    const img = document.querySelector('#modalbox img');
    const ir = img.getBoundingClientRect();
    const close = document.querySelector('.modalclose').getBoundingClientRect();
    return {
      boxIn: box.left >= -1 && box.top >= -1 && box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1,
      closeTop: Math.round(close.top),
      closeH: Math.round(close.height),
      imgIn: ir.bottom <= box.bottom + 1 && ir.right <= box.right + 1 && ir.height + 20 < img.naturalHeight,
    };
  });
  check(card.boxIn && card.imgIn && card.closeH >= 44 && card.closeTop >= sat - 1, `${label} card dialog`, card);
  if (shots.card) await page.screenshot({ path: path.join(out, shots.card) });
  await page.click('.modalclose');
  await page.click('#newsClose');

  // Long effect text, long names, and leaders, opened the same way a News row opens a card.
  for (const id of ['EB06-009', 'EB06-022', 'EB06-037', 'EB06-045', 'EB06-055', 'EB06-058', 'EB06-003', 'EB06-016', 'EB06-052', 'ST37-012', 'ST38-005', 'EB06-024', 'EB06-033', 'EB06-042', 'EB06-001', 'EB06-007', 'EB06-017', 'ST37-005', 'ST37-013', 'ST37-016', 'ST38-003', 'ST38-010', 'ST38-011', 'ST38-017', 'ST37-001', 'ST37-006', 'ST37-007', 'ST37-015', 'ST38-001', 'ST38-004', 'ST38-008', 'ST38-015', 'OP18-006', 'OP18-118', 'OP18-117', 'OP18-079', ...DEC13_IDS, ...DEC16_IDS, ...DEC19_IDS, ...DEC22_IDS, ...DEC25_IDS, ...DEC28_IDS, ...DEC31_IDS, ...JAN01_IDS]) {
    const opened = await page.evaluate((cardId) => {
      const c = byId.get(cardId);
      if (!c) return null;
      openModal(c, 'browse');
      return c.type;
    }, id);
    check(!!opened, `${label} can open ${id}`);
    if (!opened) continue;
    await page.waitForFunction((cardId) => {
      const img = document.querySelector('#modalbox img');
      if (!img || document.getElementById('modalbox')?.dataset.cardId !== cardId) return false;
      if (!img.complete || img.naturalWidth <= 0 || img.getBoundingClientRect().height < 80) return false;
      return true;
    }, id);
    await page.evaluate(() => {
      const img = document.querySelector('#modalbox img');
      return img && img.decode ? img.decode().catch(() => {}) : null;
    });
    const detail = await page.evaluate(() => {
      const iw = innerWidth;
      const ih = innerHeight;
      const box = document.getElementById('modalbox').getBoundingClientRect();
      const info = document.getElementById('modalinfo');
      const text = document.getElementById('modaltext');
      const name = info.querySelector('h3');
      const tags = [...info.querySelectorAll('.mtag')].map(t => t.textContent);
      const sticksOut = (el) => {
        const r = el.getBoundingClientRect();
        return r.left < -1 || r.right > iw + 1 || el.scrollWidth > el.clientWidth + 2;
      };
      return {
        id: document.getElementById('modalbox').dataset.cardId,
        boxIn: box.left >= -1 && box.top >= -1 && box.right <= iw + 1 && box.bottom <= ih + 1,
        doc: document.documentElement.scrollWidth > iw + 1,
        info: sticksOut(info),
        textWide: sticksOut(text),
        nameWide: sticksOut(name),
        tagWide: [...info.querySelectorAll('.mtag')].some(sticksOut),
        tags,
        types: (info.innerText.match(/Types: [^\n]+/) || [''])[0],
        text: text.textContent,
        name: name.textContent,
        imgSrc: document.querySelector('#modalbox img').getAttribute('src') || '',
        imgH: document.querySelector('#modalbox img').naturalHeight,
        imgShown: document.querySelector('#modalbox img').getBoundingClientRect().height,
        imgClipped: (() => {
          const img = document.querySelector('#modalbox img').getBoundingClientRect();
          const art = document.querySelector('.modal-art').getBoundingClientRect();
          return img.top < art.top - 1 || img.bottom > art.bottom + 1 || img.left < art.left - 1 || img.right > art.right + 1;
        })(),
      };
    });
    check(detail.boxIn && !detail.doc && !detail.info && !detail.textWide && !detail.nameWide && !detail.tagWide && detail.imgH > 400 && detail.imgShown > 80 && !detail.imgClipped, `${label} ${id} fits`, detail);
    if (id === 'EB06-001') {
      check(detail.name === 'Monkey.D.Luffy' && detail.text.includes('[Activate: Main]') && detail.text.includes('{East Blue}') && detail.text.includes("{Straw Hat Crew}") && detail.text.includes("opponent's Leader") && detail.types.includes('East Blue') && detail.types.includes('Straw Hat Crew') && detail.tags.includes('Leader') && detail.tags.includes('Red Black') && detail.tags.includes('Life 4') && detail.tags.includes('Power 5000') && detail.tags.includes('Strike') && detail.tags.includes('L') && !detail.tags.some(t => t.startsWith('Cost')) && !detail.tags.some(t => t.startsWith('Counter')) && detail.tags.some(t => t.includes('Unofficial English translation')) && detail.imgSrc.includes('eb06/EB06-001.webp'), `${label} EB06-001 text`, detail);
    }
    if (id === 'EB06-007') {
      check(detail.name === 'Yasopp' && detail.text.includes('[On Play]') && detail.text.includes('{Red-Haired Pirates}') && detail.text.includes('bottom of your deck') && detail.tags.includes('Character') && detail.tags.includes('Red') && detail.tags.includes('Cost 3') && detail.tags.includes('Power 4000') && detail.tags.includes('Counter +1000') && detail.tags.includes('Ranged') && detail.tags.includes('C') && detail.types.includes('East Blue') && detail.imgSrc.includes('eb06/EB06-007.webp'), `${label} EB06-007 text`, detail);
    }
    if (id === 'EB06-017') {
      check(detail.name === 'Makino' && detail.text.includes('cost of 3 or less') && detail.tags.includes('Character') && detail.tags.includes('Green') && detail.tags.includes('Cost 1') && detail.tags.includes('Power 0') && detail.tags.includes('Counter +2000') && detail.tags.includes('Wisdom') && detail.types.includes('Windmill Village') && detail.imgSrc.includes('eb06/EB06-017.webp'), `${label} EB06-017 text`, detail);
    }
    if (id === 'EB06-009') {
      check(detail.name === 'Roronoa Zoro' && detail.text.includes('[Once Per Turn]') && detail.text.includes('removed from the field') && detail.text.includes('[On Play]') && detail.text.includes('2000 power or less') && detail.text.includes('{Straw Hat Crew}') && detail.text.includes('draw 4 cards') && detail.types.includes('East Blue') && detail.types.includes('Straw Hat Crew') && detail.tags.includes('Character') && detail.tags.includes('Red') && detail.tags.includes('Cost 2') && detail.tags.includes('Power 1000') && detail.tags.includes('Counter +1000') && detail.tags.includes('Slash') && detail.tags.includes('SR') && detail.tags.some(t => t.includes('Unofficial English translation')) && detail.imgSrc.includes('eb06/EB06-009.webp'), `${label} EB06-009 text`, detail);
    }
    if (id === 'EB06-022') {
      check(detail.name === 'Arlong' && detail.text.includes('{Fish-Man}') && detail.text.includes('gains [Rush]') && detail.text.includes('[On Play]') && detail.text.includes('Draw 3 cards') && detail.text.includes('cost of 1') && detail.types.includes('Fish-Man') && detail.types.includes('East Blue') && detail.types.includes('Arlong Pirates') && detail.tags.includes('Character') && detail.tags.includes('Blue') && detail.tags.includes('Cost 7') && detail.tags.includes('Power 8000') && detail.tags.includes('Slash') && detail.tags.includes('SR') && !detail.tags.some(t => t.startsWith('Counter')) && detail.tags.some(t => t.includes('Unofficial English translation')) && detail.imgSrc.includes('eb06/EB06-022.webp'), `${label} EB06-022 text`, detail);
    }
    if (id === 'EB06-037') {
      check(detail.name === 'Smoker' && detail.text.includes('[Once Per Turn]') && detail.text.includes("K.O.'d") && detail.text.includes('DON!! −1') && detail.text.includes('[On Play]') && detail.text.includes('{Navy}') && detail.text.includes('Draw 2 cards') && detail.text.includes('set it as active') && detail.types.includes('East Blue') && detail.types.includes('Navy') && detail.tags.includes('Character') && detail.tags.includes('Purple') && detail.tags.includes('Cost 4') && detail.tags.includes('Power 5000') && detail.tags.includes('Counter +1000') && detail.tags.includes('Special') && detail.tags.includes('SR') && detail.tags.some(t => t.includes('Unofficial English translation')) && detail.imgSrc.includes('eb06/EB06-037.webp'), `${label} EB06-037 text`, detail);
    }
    if (id === 'EB06-045') {
      check(detail.name === 'Nami' && detail.text.includes('[On Play]') && detail.text.includes('{Straw Hat Crew}') && detail.text.includes('choose one:') && detail.text.includes('other than [Nami]') && detail.text.includes('cost of 4 or less') && detail.types.includes('East Blue') && detail.types.includes('Straw Hat Crew') && detail.tags.includes('Character') && detail.tags.includes('Black') && detail.tags.includes('Cost 5') && detail.tags.includes('Power 1000') && detail.tags.includes('Counter +1000') && detail.tags.includes('Wisdom') && detail.tags.includes('SR') && detail.tags.some(t => t.includes('Unofficial English translation')) && detail.imgSrc.includes('eb06/EB06-045.webp'), `${label} EB06-045 text`, detail);
    }
    if (id === 'EB06-055') {
      check(detail.name === 'Dracule Mihawk' && detail.text.includes('[On Play]') && detail.text.includes('3 cards with a [Trigger]') && detail.text.includes('Draw 3 cards') && detail.text.includes('[Trigger]') && detail.text.includes('Slash attribute') && detail.text.includes('cost of 5 or less') && detail.types.includes('East Blue') && detail.types.includes('The Seven Warlords of the Sea') && detail.tags.includes('Character') && detail.tags.includes('Yellow') && detail.tags.includes('Cost 7') && detail.tags.includes('Power 8000') && detail.tags.includes('Slash') && detail.tags.includes('SR') && !detail.tags.some(t => t.startsWith('Counter')) && detail.tags.some(t => t.includes('Unofficial English translation')) && detail.imgSrc.includes('eb06/EB06-055.webp'), `${label} EB06-055 text`, detail);
    }
    if (id === 'EB06-058') {
      const knownRarity = ['L', 'C', 'UC', 'R', 'SR', 'SEC', 'P', 'SP'];
      check(detail.name === 'Monkey.D.Dragon' && detail.text.includes('[Rush: Character]') && detail.text.includes('[On Play]') && detail.text.includes('[Monkey.D.Luffy]') && detail.text.includes('{Revolutionary Army}') && detail.text.includes('3 rested DON!!') && detail.text.includes("opponent's Life cards") && detail.types.includes('East Blue') && detail.types.includes('Revolutionary Army') && detail.tags.includes('Character') && detail.tags.includes('Yellow') && detail.tags.includes('Cost 9') && detail.tags.includes('Power 11000') && detail.tags.includes('Special') && !detail.tags.some(t => t.startsWith('Counter')) && !detail.tags.some(t => knownRarity.includes(t)) && detail.tags.some(t => t.includes('Unofficial English translation')) && detail.imgSrc.includes('eb06/EB06-058.webp'), `${label} EB06-058 text`, detail);
    }
    if (id === 'EB06-003') {
      check(detail.name === 'Shanks' && detail.text.includes('[On Play]') && detail.text.includes('{Red-Haired Pirates}') && detail.text.includes('7000 power') && detail.text.includes('[On Your Opponent\'s Attack]') && detail.text.includes('base power becomes 7000') && detail.types.includes('East Blue') && detail.types.includes('Red-Haired Pirates') && detail.tags.includes('Character') && detail.tags.includes('Red') && detail.tags.includes('Cost 7') && detail.tags.includes('Power 8000') && detail.tags.includes('Slash') && detail.tags.includes('SR') && !detail.tags.some(t => t.startsWith('Counter')) && detail.tags.some(t => t.includes('Unofficial English translation')) && detail.imgSrc.includes('eb06/EB06-003.webp'), `${label} EB06-003 text`, detail);
    }
    if (id === 'EB06-016') {
      check(detail.name === 'Kuro' && detail.text.includes('[End of Your Turn]') && detail.text.includes('{East Blue}') && detail.text.includes('[Activate: Main] [Once Per Turn]') && detail.text.includes('rested DON!!') && detail.types.includes('East Blue') && detail.types.includes('Black Cat Pirates') && detail.tags.includes('Character') && detail.tags.includes('Green') && detail.tags.includes('Cost 5') && detail.tags.includes('Power 6000') && detail.tags.includes('Counter +1000') && detail.tags.includes('Slash') && detail.tags.includes('SR') && detail.tags.some(t => t.includes('Unofficial English translation')) && detail.imgSrc.includes('eb06/EB06-016.webp'), `${label} EB06-016 text`, detail);
    }
    if (id === 'EB06-052') {
      check(detail.name === 'Ushiano' && detail.text.includes('[On K.O.]') && detail.text.includes('Life cards') && detail.text.includes('[Trigger]') && detail.text.includes('{Revolutionary Army}') && detail.text.includes('5 or less') && detail.types.includes('Minks') && detail.types.includes('Revolutionary Army') && detail.tags.includes('Character') && detail.tags.includes('Yellow') && detail.tags.includes('Cost 4') && detail.tags.includes('Power 5000') && detail.tags.includes('Counter +1000') && detail.tags.includes('Strike') && detail.tags.includes('C') && detail.tags.some(t => t.includes('Unofficial English translation')) && detail.imgSrc.includes('eb06/EB06-052.webp'), `${label} EB06-052 text`, detail);
    }
    if (id === 'ST37-012') {
      check(detail.name === 'Chaka & Pell' && detail.text.includes('[Rush]') && detail.text.includes('[On Your Opponent\'s Attack] [Once Per Turn]') && detail.text.includes('{Alabasta}') && detail.text.includes('attack target') && detail.types.includes('Alabasta') && detail.tags.includes('Character') && detail.tags.includes('Blue') && detail.tags.includes('Cost 5') && detail.tags.includes('Power 6000') && detail.tags.includes('Slash') && detail.tags.includes('C') && !detail.tags.some(t => t.startsWith('Counter')) && detail.tags.some(t => t.includes('Unofficial English translation')) && detail.imgSrc.includes('st37/ST37-012.webp'), `${label} ST37-012 text`, detail);
    }
    if (id === 'ST38-005') {
      check(detail.name === 'Miss Doublefinger (Zala)' && detail.text.includes('[Blocker]') && detail.text.includes('[On Play]/[On K.O.]') && detail.text.includes('draw 1 card') && detail.types === 'Types: Baroque Works' && detail.tags.includes('Character') && detail.tags.includes('Blue') && detail.tags.includes('Cost 4') && detail.tags.includes('Power 6000') && detail.tags.includes('Slash') && detail.tags.includes('C') && !detail.tags.some(t => t.startsWith('Counter')) && detail.tags.some(t => t.includes('Unofficial English translation')) && detail.imgSrc.includes('st38/ST38-005.webp'), `${label} ST38-005 text`, detail);
    }
    if (id === 'EB06-024') {
      check(detail.name === 'Buggy' && detail.text.includes('deals damage to your opponent by attacking') && detail.text.includes('trash 3 cards') && detail.text.includes('[On K.O.]') && detail.text.includes('trash 4 cards') && detail.types.includes('East Blue') && detail.types.includes('Buggy Pirates') && detail.tags.includes('Character') && detail.tags.includes('Blue') && detail.tags.includes('Cost 3') && detail.tags.includes('Power 5000') && detail.tags.includes('Slash') && detail.tags.includes('C') && !detail.tags.some(t => t.startsWith('Counter')) && detail.tags.some(t => t.includes('Unofficial English translation')) && detail.imgSrc.includes('eb06/EB06-024.webp'), `${label} EB06-024 text`, detail);
    }
    if (id === 'EB06-033') {
      check(detail.name === 'Kaya & Merry' && detail.text.includes('[On Play]') && detail.text.includes('Stage card') && detail.text.includes('bottom of your deck') && detail.types === 'Types: East Blue' && detail.tags.includes('Character') && detail.tags.includes('Purple') && detail.tags.includes('Cost 1') && detail.tags.includes('Power 0') && detail.tags.includes('Counter +1000') && detail.tags.includes('Wisdom') && detail.tags.includes('C') && detail.tags.some(t => t.includes('Unofficial English translation')) && detail.imgSrc.includes('eb06/EB06-033.webp'), `${label} EB06-033 text`, detail);
    }
    if (id === 'EB06-042') {
      check(detail.name === 'Usopp Pirates' && detail.text.includes('[Blocker]') && detail.text.includes('[Activate: Main]') && detail.text.includes('[Usopp]') && detail.text.includes('power of 1000') && detail.types.includes('East Blue') && detail.types.includes('Usopp Pirates') && detail.tags.includes('Character') && detail.tags.includes('Black') && detail.tags.includes('Cost 3') && detail.tags.includes('Power 0') && detail.tags.includes('Counter +1000') && detail.tags.includes('Wisdom') && detail.tags.includes('C') && detail.tags.some(t => t.includes('Unofficial English translation')) && detail.imgSrc.includes('eb06/EB06-042.webp'), `${label} EB06-042 text`, detail);
    }
    if (id === 'ST37-005') {
      check(detail.name === 'Nami' && detail.text.includes('[Activate: Main]') && detail.text.includes('−2000 power') && detail.tags.includes('Character') && detail.tags.includes('Red') && detail.tags.includes('Cost 1') && detail.tags.includes('Power 1000') && detail.tags.includes('Counter +2000') && detail.tags.includes('Wisdom') && detail.imgSrc.includes('st37/ST37-005.webp'), `${label} ST37-005 text`, detail);
    }
    if (id === 'ST37-013') {
      check(detail.name === 'Nefeltari Vivi & Karoo' && detail.text.includes('[On K.O.]') && detail.text.includes('[Activate: Main] [Once Per Turn]') && detail.text.includes('5 or more cards') && detail.types.includes('Animal') && detail.types.includes('Alabasta') && detail.tags.includes('Character') && detail.tags.includes('Blue') && detail.tags.includes('Cost 3') && detail.tags.includes('Power 0') && detail.tags.includes('Counter +1000') && detail.tags.includes('Slash/Strike') && detail.tags.includes('SR') && detail.imgSrc.includes('st37/ST37-013.webp'), `${label} ST37-013 text`, detail);
    }
    if (id === 'ST37-016') {
      check(detail.name === "You Don't Understand Anything...!!!" && detail.text.includes('[Main]') && detail.text.includes('base power of 3000 or less') && detail.text.includes('[Counter] Your Leader gains +3000 power') && detail.tags.includes('Event') && detail.tags.includes('Red') && detail.tags.includes('Cost 1') && detail.tags.includes('C') && !detail.tags.some(t => t.startsWith('Power')) && detail.types.includes('Alabasta') && detail.imgSrc.includes('st37/ST37-016.webp'), `${label} ST37-016 text`, detail);
    }
    if (id === 'ST38-003') {
      check(detail.name === 'Miss All Sunday' && detail.text.includes('[On Play]') && detail.text.includes('[On K.O.]') && detail.text.includes('other than [Miss All Sunday]') && detail.text.includes('−2000 power') && detail.types === 'Types: Baroque Works' && detail.tags.includes('Character') && detail.tags.includes('Blue') && detail.tags.includes('Cost 5') && detail.tags.includes('Power 6000') && detail.tags.includes('Strike') && detail.tags.includes('SR') && !detail.tags.some(t => t.startsWith('Counter')) && detail.imgSrc.includes('st38/ST38-003.webp'), `${label} ST38-003 text`, detail);
    }
    if (id === 'ST38-010') {
      check(detail.name === 'Mr.2 Bon Kurei (Bentham)' && detail.text.includes('[On K.O.]') && detail.text.includes('"Baroque Works"') && detail.types === 'Types: Baroque Works' && detail.tags.includes('Character') && detail.tags.includes('Black') && detail.tags.includes('Cost 4') && detail.tags.includes('Power 2000') && detail.tags.includes('Counter +2000') && detail.tags.includes('Strike') && detail.imgSrc.includes('st38/ST38-010.webp'), `${label} ST38-010 text`, detail);
    }
    if (id === 'ST38-011') {
      check(detail.name === 'Mr.3 (Galdino)' && detail.text.includes('[On Play] Draw 1 card') && detail.text.includes('cost of 2 or less') && detail.tags.includes('Character') && detail.tags.includes('Black') && detail.tags.includes('Cost 3') && detail.tags.includes('Power 2000') && detail.tags.includes('Counter +2000') && detail.tags.includes('Special') && detail.imgSrc.includes('st38/ST38-011.webp'), `${label} ST38-011 text`, detail);
    }
    if (id === 'ST38-017') {
      check(detail.name === "I've Won. The Poison Will Soon Course Through Your Body" && detail.text.includes('[Main]') && detail.text.includes('[Trigger] Activate this card\'s [Main] effect.') && detail.tags.includes('Event') && detail.tags.includes('Black') && detail.tags.includes('Cost 5') && !detail.tags.some(t => t.startsWith('Power')) && detail.types.includes('The Seven Warlords of the Sea') && detail.types.includes('Baroque Works') && detail.imgSrc.includes('st38/ST38-017.webp'), `${label} ST38-017 text`, detail);
    }
    if (id === 'ST37-001') {
      check(detail.name === 'Monkey.D.Luffy' && detail.text.includes('you may only include {Alabasta} type cards') && detail.text.includes('[When Attacking] Draw 2 cards') && detail.text.includes('7 cards in your hand') && detail.types.includes('Alabasta') && detail.types.includes('Straw Hat Crew') && detail.tags.includes('Leader') && detail.tags.includes('Red Blue') && detail.tags.includes('Life 3') && detail.tags.includes('Power 5000') && detail.tags.includes('Strike') && detail.tags.includes('L') && !detail.tags.some(t => t.startsWith('Cost')) && !detail.tags.some(t => t.startsWith('Counter')) && detail.tags.some(t => t.includes('Unofficial English translation')) && detail.imgSrc.includes('st37/ST37-001.webp'), `${label} ST37-001 text`, detail);
    }
    if (id === 'ST37-006') {
      check(detail.name === 'Portgas.D.Ace' && detail.text.includes('[Blocker]') && detail.text.includes('[On Play]') && detail.text.includes('−3000 power') && detail.types.includes('Alabasta') && detail.types.includes('Whitebeard Pirates') && detail.tags.includes('Character') && detail.tags.includes('Red') && detail.tags.includes('Cost 8') && detail.tags.includes('Power 8000') && detail.tags.includes('Special') && detail.tags.includes('C') && !detail.tags.some(t => t.startsWith('Counter')) && detail.imgSrc.includes('st37/ST37-006.webp'), `${label} ST37-006 text`, detail);
    }
    if (id === 'ST37-007') {
      check(detail.name === 'Monkey.D.Luffy' && detail.text.includes('[Rush]') && detail.text.includes('[Activate: Main] [Once Per Turn]') && detail.text.includes('10000 power or less') && detail.tags.includes('Character') && detail.tags.includes('Cost 7') && detail.tags.includes('Power 9000') && detail.tags.includes('Strike') && detail.tags.includes('SR') && !detail.tags.some(t => t.startsWith('Counter')), `${label} ST37-007 text`, detail);
    }
    if (id === 'ST37-015') {
      check(detail.name === "Oh yeah?! You're the one who's a minnow!!" && detail.text.includes('[Counter]') && detail.text.includes('{Alabasta} type Characters') && detail.text.includes('+4000 power') && detail.text.includes('[Trigger]') && detail.text.includes('5000 power or less') && detail.tags.includes('Event') && detail.tags.includes('Red') && detail.tags.includes('Cost 1') && detail.tags.includes('C') && !detail.tags.some(t => t.startsWith('Power')) && detail.imgSrc.includes('st37/ST37-015.webp'), `${label} ST37-015 text`, detail);
    }
    if (id === 'ST38-001') {
      check(detail.name === 'Mr.0 (Crocodile)' && detail.text.includes('[When Attacking]') && detail.text.includes('base cost of 3 or more') && detail.text.includes('"Baroque Works"') && detail.types.includes('The Seven Warlords of the Sea') && detail.types.includes('Baroque Works') && detail.tags.includes('Leader') && detail.tags.includes('Blue Black') && detail.tags.includes('Life 4') && detail.tags.includes('Power 5000') && detail.tags.includes('Special') && detail.imgSrc.includes('st38/ST38-001.webp'), `${label} ST38-001 text`, detail);
    }
    if (id === 'ST38-004') {
      check(detail.name === 'Miss Goldenweek (Marianne)' && detail.text.includes('[On Play]/[On K.O.]') && detail.text.includes('cost of 2 or less') && detail.types === 'Types: Baroque Works' && detail.tags.includes('Character') && detail.tags.includes('Blue') && detail.tags.includes('Cost 4') && detail.tags.includes('Power 5000') && detail.tags.includes('Counter +1000') && detail.tags.includes('Wisdom') && detail.tags.includes('C') && detail.imgSrc.includes('st38/ST38-004.webp'), `${label} ST38-004 text`, detail);
    }
    if (id === 'ST38-008') {
      check(detail.name === 'Mr.0 (Crocodile)' && detail.text.includes('Choose one:') && detail.text.includes('from your trash') && detail.text.includes('cost of 5 or less') && detail.tags.includes('Character') && detail.tags.includes('Black') && detail.tags.includes('Cost 7') && detail.tags.includes('Power 7000') && detail.tags.includes('Special') && detail.tags.includes('SR') && !detail.tags.some(t => t.startsWith('Counter')) && detail.imgSrc.includes('st38/ST38-008.webp'), `${label} ST38-008 text`, detail);
    }
    if (id === 'ST38-015') {
      check(detail.name === "Don't Be So Full of Yourself, Fishbait" && detail.text.includes('[Main]') && detail.text.includes("Leader's type includes \"Baroque Works\"") && detail.text.includes('[Counter] Your Leader gains +3000 power') && detail.tags.includes('Event') && detail.tags.includes('Blue') && detail.tags.includes('Cost 1') && !detail.tags.some(t => t.startsWith('Power')) && detail.types.includes('The Seven Warlords of the Sea') && detail.types.includes('Baroque Works') && detail.imgSrc.includes('st38/ST38-015.webp'), `${label} ST38-015 text`, detail);
    }
    if (id === 'OP18-006') {
      check(detail.name === 'Koza' && detail.text === 'If you have [Nefertari Vivi], this Character gains [Rush] and +1000 power. (This card can attack on the turn in which it is played.)' && detail.types.includes('Alabasta') && detail.tags.includes('Character') && detail.tags.includes('Red') && detail.tags.includes('Cost 3') && detail.tags.includes('Power 4000') && detail.tags.includes('Counter +2000') && detail.tags.includes('Slash') && detail.tags.includes('C') && detail.tags.some(t => t.includes('Unofficial English translation')) && detail.imgSrc.includes('op18/OP18-006.webp'), `${label} OP18-006 text`, detail);
    }
    if (id === 'OP18-118') {
      check(detail.text.includes('[On Play]') && detail.text.includes('3 of your DON!!') && detail.text.includes('{Water Seven}') && detail.text.includes('[End of Your Turn]') && detail.types.includes('Water Seven') && detail.types.includes('Straw Hat Crew') && detail.tags.includes('Character') && detail.tags.includes('Green') && detail.tags.includes('Cost 9') && detail.tags.includes('Power 10000') && detail.tags.includes('Strike') && detail.tags.includes('SEC') && !detail.tags.some(t => t.startsWith('Counter')) && detail.tags.some(t => t.includes('Unofficial English translation')), `${label} OP18-118 text`, { text: detail.text, tags: detail.tags, types: detail.types });
    }
    if (id === 'OP18-117') {
      check(detail.text.includes('[Spandam]') && detail.text.includes('{Vice Admiral}') && detail.tags.includes('Event') && detail.tags.some(t => t.includes('Unofficial English translation')), `${label} OP18-117 text`, { text: detail.text, tags: detail.tags });
    }
    if (id === 'OP18-079') {
      check(detail.tags.includes('Leader') && detail.tags.includes('Life 4') && detail.text.includes('[Activate: Main]'), `${label} OP18-079 leader`, { text: detail.text, tags: detail.tags });
    }
    const dec13 = DEC13_CARDS[id];
    if (dec13) {
      const textOk = dec13.exactText ? detail.text === dec13.exactText : dec13.includes.every(s => detail.text.includes(s));
      const typesOk = detail.types === 'Types: ' + dec13.types;
      const tagsOk = dec13.tags.every(t => detail.tags.includes(t));
      const noCounter = !dec13.noCounter || !detail.tags.some(t => t.startsWith('Counter'));
      const noPower = !dec13.noPower || !detail.tags.some(t => t.startsWith('Power'));
      const unofficial = detail.tags.some(t => t.includes('Unofficial English translation'));
      check(detail.name === dec13.name && textOk && typesOk && tagsOk && noCounter && noPower && unofficial && detail.imgSrc.includes(dec13.img), `${label} ${id} text`, detail);
    }
    const dec16 = DEC16_CARDS[id];
    if (dec16) {
      const textOk = dec16.includes.every(s => detail.text.includes(s));
      const typesOk = detail.types === 'Types: ' + dec16.types;
      const tagsOk = dec16.tags.every(t => detail.tags.includes(t));
      const unofficial = detail.tags.some(t => t.includes('Unofficial English translation'));
      check(detail.name === dec16.name && textOk && typesOk && tagsOk && unofficial && detail.imgSrc.includes(dec16.img), `${label} ${id} text`, detail);
    }
    const dec19 = DEC19_CARDS[id];
    if (dec19) {
      const textOk = dec19.includes.every(s => detail.text.includes(s));
      const typesOk = detail.types === 'Types: ' + dec19.types;
      const tagsOk = dec19.tags.every(t => detail.tags.includes(t));
      const noCounter = !dec19.noCounter || !detail.tags.some(t => t.startsWith('Counter'));
      const unofficial = detail.tags.some(t => t.includes('Unofficial English translation'));
      check(detail.name === dec19.name && textOk && typesOk && tagsOk && noCounter && unofficial === !!dec19.unofficial && detail.imgSrc.includes(dec19.img), `${label} ${id} text`, detail);
    }
    const dec22 = DEC22_CARDS[id];
    if (dec22) {
      const textOk = dec22.includes.every(s => detail.text.includes(s));
      const typesOk = detail.types === 'Types: ' + dec22.types;
      const tagsOk = dec22.tags.every(t => detail.tags.includes(t));
      const unofficial = detail.tags.some(t => t.includes('Unofficial English translation'));
      check(detail.name === dec22.name && textOk && typesOk && tagsOk && unofficial === !!dec22.unofficial && detail.imgSrc.includes(dec22.img), `${label} ${id} text`, detail);
    }
    const dec25 = DEC25_CARDS[id];
    if (dec25) {
      const textOk = dec25.includes.every(s => detail.text.includes(s));
      const typesOk = detail.types === 'Types: ' + dec25.types;
      const tagsOk = dec25.tags.every(t => detail.tags.includes(t));
      const noCounter = !dec25.noCounter || !detail.tags.some(t => t.startsWith('Counter'));
      const unofficial = detail.tags.some(t => t.includes('Unofficial English translation'));
      check(detail.name === dec25.name && textOk && typesOk && tagsOk && noCounter && unofficial === !!dec25.unofficial && detail.imgSrc.includes(dec25.img), `${label} ${id} text`, detail);
    }
    const dec28 = DEC28_CARDS[id];
    if (dec28) {
      const textOk = dec28.includes.every(s => detail.text.includes(s));
      const typesOk = detail.types === 'Types: ' + dec28.types;
      const tagsOk = dec28.tags.every(t => detail.tags.includes(t));
      const noCounter = !dec28.noCounter || !detail.tags.some(t => t.startsWith('Counter'));
      const unofficial = detail.tags.some(t => t.includes('Unofficial English translation'));
      check(detail.name === dec28.name && textOk && typesOk && tagsOk && noCounter && unofficial === !!dec28.unofficial && detail.imgSrc.includes(dec28.img), `${label} ${id} text`, detail);
    }
    const dec31 = DEC31_CARDS[id];
    if (dec31) {
      const textOk = dec31.includes.every(s => detail.text.includes(s));
      const typesOk = detail.types === 'Types: ' + dec31.types;
      const tagsOk = dec31.tags.every(t => detail.tags.includes(t));
      const noCounter = !dec31.noCounter || !detail.tags.some(t => t.startsWith('Counter'));
      const unofficial = detail.tags.some(t => t.includes('Unofficial English translation'));
      check(detail.name === dec31.name && textOk && typesOk && tagsOk && noCounter && unofficial === !!dec31.unofficial && detail.imgSrc.includes(dec31.img), `${label} ${id} text`, detail);
    }
    const jan01 = JAN01_CARDS[id];
    if (jan01) {
      const textOk = jan01.includes.every(s => detail.text.includes(s));
      const typesOk = detail.types === 'Types: ' + jan01.types;
      const tagsOk = jan01.tags.every(t => detail.tags.includes(t));
      const noCounter = !jan01.noCounter || !detail.tags.some(t => t.startsWith('Counter'));
      const unofficial = detail.tags.some(t => t.includes('Unofficial English translation'));
      check(detail.name === jan01.name && textOk && typesOk && tagsOk && noCounter && unofficial === !!jan01.unofficial && detail.imgSrc.includes(jan01.img), `${label} ${id} text`, detail);
    }
    if (shots[id]) await page.screenshot({ path: path.join(out, shots[id]) });
    await page.click('.modalclose');
  }

  // Search by name, open the card, add one copy, then put the seeded deck back.
  const deckBefore = await page.evaluate(() => localStorage.getItem('optcg_decks_v2'));
  await page.fill('#search', 'Koza');
  await page.waitForFunction(() => {
    const ids = [...document.querySelectorAll('#grid .card')].map(el => el.dataset.id);
    return ids.length === 1 && ids[0] === 'OP18-006';
  });
  const searched = await page.evaluate(() => {
    const el = document.querySelector('#grid .card');
    return { id: el?.dataset.id, alt: el?.querySelector('img')?.alt, n: document.querySelectorAll('#grid .card').length };
  });
  check(searched.id === 'OP18-006' && searched.alt === 'Koza' && searched.n === 1, `${label} search finds Koza`, searched);
  await page.click('#grid .card');
  await page.waitForFunction(() => document.getElementById('modalbox')?.dataset.cardId === 'OP18-006');
  await page.getByRole('button', { name: '+ Add to deck' }).click();
  await page.waitForFunction(() => (document.getElementById('modalbtns')?.innerText || '').includes('In deck: 1 / 4'));
  const added = await page.evaluate(() => {
    const store = JSON.parse(localStorage.getItem('optcg_decks_v2'));
    const d = store.decks[store.cur];
    const row = [...document.querySelectorAll('#decklist .drow')].find(r => r.querySelector('.dname')?.textContent === 'Koza');
    return {
      qty: d.cards['OP18-006'],
      leader: d.leader,
      notes: d.notes,
      name: d.name,
      row: row ? row.innerText.replace(/\s+/g, ' ') : '',
      inDeck: document.getElementById('modalbtns')?.innerText || '',
    };
  });
  check(added.qty === 1 && added.leader === 'OP18-001' && added.notes === 'keep' && added.name === 'Phone Deck' && added.row.includes('Koza') && added.row.includes('×1') && added.inDeck.includes('In deck: 1 / 4'), `${label} add Koza to deck`, added);
  await page.getByRole('button', { name: '− Remove' }).click();
  await page.waitForFunction(() => (document.getElementById('modalbtns')?.innerText || '').includes('In deck: 0 / 4'));
  const removed = await page.evaluate(() => {
    const store = JSON.parse(localStorage.getItem('optcg_decks_v2'));
    return {
      qty: store.decks[store.cur].cards['OP18-006'] || 0,
      row: [...document.querySelectorAll('#decklist .drow')].some(r => r.querySelector('.dname')?.textContent === 'Koza'),
    };
  });
  check(removed.qty === 0 && !removed.row, `${label} remove Koza`, removed);
  await page.evaluate((raw) => localStorage.setItem('optcg_decks_v2', raw), deckBefore);
  await page.click('.modalclose');
  await page.fill('#search', '');

  for (const id of ['EB06-009', 'EB06-022', 'EB06-037', 'EB06-045', 'EB06-055', 'EB06-058', 'EB06-003', 'EB06-016', 'EB06-052', 'ST37-012', 'ST38-005', 'EB06-024', 'EB06-033', 'EB06-042', 'EB06-001', 'EB06-007', 'EB06-017', 'ST37-005', 'ST37-013', 'ST37-016', 'ST38-003', 'ST38-010', 'ST38-011', 'ST38-017', 'ST37-001', 'ST38-001', ...DEC13_IDS, ...DEC16_IDS, ...DEC19_IDS, ...DEC22_IDS, ...DEC25_IDS, ...DEC28_IDS, ...DEC31_IDS, ...JAN01_IDS]) {
    await page.fill('#search', id);
    await page.waitForFunction((cardId) => {
      const el = document.querySelector('#grid .card');
      return el && el.dataset.id === cardId && el.querySelector('.add-bar button');
    }, id);
    const geom = await page.evaluate(() => {
      const el = document.querySelector('#grid .card');
      const art = el.querySelector('.card-art').getBoundingClientRect();
      const bar = el.querySelector('.add-bar').getBoundingClientRect();
      const name = el.querySelector('.cf-name').getBoundingClientRect();
      const overlaps = (a, b) => a.height > 1 && b.height > 1 && a.bottom > b.top + 1 && a.top < b.bottom - 1 && a.right > b.left + 1 && a.left < b.right - 1;
      const buttons = [...el.querySelectorAll('.add-bar button')].map(b => {
        const r = b.getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height), text: (b.textContent || '').trim() };
      });
      return {
        id: el.dataset.id,
        name: el.querySelector('.cf-name').textContent,
        artW: Math.round(art.width),
        nameCovered: overlaps(name, bar),
        artCovered: overlaps(art, bar),
        buttons,
      };
    });
    const leader = id === 'EB06-001' || id === 'ST37-001' || id === 'ST38-001';
    const names = { 'EB06-009': 'Roronoa Zoro', 'EB06-022': 'Arlong', 'EB06-037': 'Smoker', 'EB06-045': 'Nami', 'EB06-055': 'Dracule Mihawk', 'EB06-058': 'Monkey.D.Dragon', 'EB06-003': 'Shanks', 'EB06-016': 'Kuro', 'EB06-052': 'Ushiano', 'ST37-012': 'Chaka & Pell', 'ST38-005': 'Miss Doublefinger (Zala)', 'EB06-024': 'Buggy', 'EB06-033': 'Kaya & Merry', 'EB06-042': 'Usopp Pirates', 'ST37-001': 'Monkey.D.Luffy', 'ST38-001': 'Mr.0 (Crocodile)' };
    for (const [cardId, card] of Object.entries(DEC13_CARDS)) names[cardId] = card.name;
    for (const [cardId, card] of Object.entries(DEC16_CARDS)) names[cardId] = card.name;
    for (const [cardId, card] of Object.entries(DEC19_CARDS)) names[cardId] = card.name;
    for (const [cardId, card] of Object.entries(DEC22_CARDS)) names[cardId] = card.name;
    for (const [cardId, card] of Object.entries(DEC25_CARDS)) names[cardId] = card.name;
    for (const [cardId, card] of Object.entries(DEC28_CARDS)) names[cardId] = card.name;
    for (const [cardId, card] of Object.entries(DEC31_CARDS)) names[cardId] = card.name;
    for (const [cardId, card] of Object.entries(JAN01_CARDS)) names[cardId] = card.name;
    check(geom.id === id && !geom.nameCovered && !geom.artCovered && geom.buttons.length === (leader ? 1 : 2) && geom.buttons.every(b => b.h >= 34 && b.w >= 40) && (!names[id] || geom.name === names[id]), `${label} ${id} controls sit under the name`, geom);
    if (leader) check(geom.buttons[0].text.includes('Leader') && geom.buttons[0].w >= geom.artW * 0.7, `${label} leader control stays tappable`, geom);
  }

  await page.fill('#search', 'Kaya & Merry');
  await page.waitForFunction(() => {
    const ids = [...document.querySelectorAll('#grid .card')].map(el => el.dataset.id);
    return ids.length === 1 && ids[0] === 'EB06-033';
  });
  const kaya = await page.evaluate(() => {
    const el = document.querySelector('#grid .card');
    return { id: el?.dataset.id, alt: el?.querySelector('img')?.alt, n: document.querySelectorAll('#grid .card').length };
  });
  check(kaya.id === 'EB06-033' && kaya.alt === 'Kaya & Merry' && kaya.n === 1, `${label} search finds Kaya & Merry`, kaya);
  await page.fill('#search', 'Chaka & Pell');
  await page.waitForFunction(() => {
    const ids = [...document.querySelectorAll('#grid .card')].map(el => el.dataset.id);
    return ids.length === 1 && ids[0] === 'ST37-012';
  });
  const chaka = await page.evaluate(() => {
    const el = document.querySelector('#grid .card');
    return { id: el?.dataset.id, alt: el?.querySelector('img')?.alt, n: document.querySelectorAll('#grid .card').length };
  });
  check(chaka.id === 'ST37-012' && chaka.alt === 'Chaka & Pell' && chaka.n === 1, `${label} search finds Chaka & Pell`, chaka);
  await page.fill('#search', '');

  const longDeck = await page.evaluate(() => localStorage.getItem('optcg_decks_v2'));
  try {
    await page.fill('#search', 'ST38-017');
    await page.waitForFunction(() => document.querySelector('#grid .card[data-id="ST38-017"] .b-add'));
    await page.click('#grid .card[data-id="ST38-017"] .b-add');
    await page.fill('#search', 'ST37-016');
    await page.waitForFunction(() => document.querySelector('#grid .card[data-id="ST37-016"] .b-add'));
    await page.click('#grid .card[data-id="ST37-016"] .b-add');
    await page.fill('#search', 'ST37-017');
    await page.waitForFunction(() => document.querySelector('#grid .card[data-id="ST37-017"] .b-add'));
    await page.click('#grid .card[data-id="ST37-017"] .b-add');
    await page.fill('#search', 'ST38-016');
    await page.waitForFunction(() => document.querySelector('#grid .card[data-id="ST38-016"] .b-add'));
    await page.click('#grid .card[data-id="ST38-016"] .b-add');
    await page.waitForFunction(() => {
      const store = JSON.parse(localStorage.getItem('optcg_decks_v2'));
      const cards = store.decks[store.cur].cards;
      return cards['ST38-017'] === 1 && cards['ST37-016'] === 1 && cards['ST37-017'] === 1 && cards['ST38-016'] === 1;
    });
    await page.click('#btnDeckPanel');
    await page.waitForFunction(() => {
      const panel = document.getElementById('deckpanel');
      const r = panel.getBoundingClientRect();
      return panel.classList.contains('open') && r.left < innerWidth - 20 && r.right <= innerWidth + 1;
    });
    await page.locator('#decklist .dname', { hasText: 'Poison' }).scrollIntoViewIfNeeded();
    const rows = await page.evaluate(() => {
      const overlaps = (a, b) => a.height > 1 && b.height > 1 && a.bottom > b.top + 1 && a.top < b.bottom - 1 && a.right > b.left + 1 && a.left < b.right - 1;
      return [...document.querySelectorAll('#decklist .drow')].map(row => {
        const name = row.querySelector('.dname').getBoundingClientRect();
        const buttons = [...row.querySelectorAll('button')].map(b => b.getBoundingClientRect());
        return {
          name: row.querySelector('.dname').textContent,
          covered: buttons.some(b => overlaps(name, b)),
          wide: row.scrollWidth > row.clientWidth + 2,
        };
      });
    });
    check(rows.some(r => r.name.includes('Poison')) && rows.some(r => r.name.includes("Don't Understand")) && rows.some(r => r.name.includes('Surpass')) && rows.some(r => r.name.includes('Who the Hell')) && rows.every(r => !r.covered && !r.wide), `${label} deck names clear of +/-`, rows);
    if (shots.deckNew) await page.screenshot({ path: path.join(out, shots.deckNew) });
  } finally {
    await page.evaluate((raw) => {
      closePanels();
      if (raw) {
        localStorage.setItem('optcg_decks_v2', raw);
        const savedStore = JSON.parse(raw);
        const d = savedStore.decks[savedStore.cur];
        deck.leader = d.leader ?? null;
        deck.cards = d.cards || {};
        deck.name = d.name;
        deck.notes = d.notes || '';
        deck.matches = d.matches || [];
        deck.updated = d.updated;
      }
      renderDeck();
    }, longDeck);
    await page.fill('#search', '');
  }

  await page.evaluate(() => {
    const row = [...document.querySelectorAll('#decklist .drow')].find(r => r.querySelector('.dname')?.textContent.includes('Chopper'));
    row.click();
  });
  await page.waitForSelector('.decknav-row');
  const swipe = await page.evaluate(() => {
    const prev = document.querySelector('.deckprev').getBoundingClientRect();
    const close = document.querySelector('.modalclose').getBoundingClientRect();
    return { prevTop: Math.round(prev.top), prevH: Math.round(prev.height), closeTop: Math.round(close.top), id: document.getElementById('modalbox').dataset.cardId };
  });
  check(swipe.prevTop >= sat - 1 && swipe.prevH >= 44 && swipe.closeTop >= sat - 1, `${label} deck arrows below status bar`, swipe);
  await page.click('.modalclose');

  await page.click('#btnDeckPanel');
  await page.waitForFunction(() => {
    const panel = document.getElementById('deckpanel');
    const r = panel.getBoundingClientRect();
    return panel.classList.contains('open') && r.left < innerWidth - 20 && r.right <= innerWidth + 1;
  }, null, { timeout: 3000 });
  await page.waitForTimeout(250);
  const drawer = await page.evaluate(() => {
    const back = document.getElementById('btnDeckClose');
    const label = back.querySelector('.panelback-arrow').getBoundingClientRect();
    const foot = document.getElementById('deckfoot').getBoundingClientRect();
    const panel = document.getElementById('deckpanel').getBoundingClientRect();
    const footPad = parseFloat(getComputedStyle(document.getElementById('deckfoot')).paddingBottom);
    return {
      open: panel.left < innerWidth - 20 && panel.right <= innerWidth + 1,
      labelTop: Math.round(label.top),
      footBottom: Math.round(foot.bottom),
      footPad,
      ih: innerHeight,
    };
  });
  check(drawer.open && drawer.labelTop >= sat - 1 && drawer.footBottom <= drawer.ih + 1 && drawer.footPad + 0.5 >= Math.max(10, sab), `${label} deck drawer`, drawer);
  if (shots.deck) await page.screenshot({ path: path.join(out, shots.deck) });
  await page.click('#btnDeckClose');
  await page.waitForTimeout(250);

  await page.click('#btnFilters');
  await page.waitForTimeout(1000);
  const filters = await page.evaluate(() => {
    const h = document.querySelector('#sidebar h1').getBoundingClientRect();
    const side = document.getElementById('sidebar').getBoundingClientRect();
    return { top: Math.round(h.top), left: Math.round(side.left), bottomPad: parseFloat(getComputedStyle(document.getElementById('sidebar')).paddingBottom) };
  });
  check(filters.left >= -1 && filters.top >= sat - 1 && filters.bottomPad + 0.5 >= Math.max(14, sab), `${label} filter drawer`, filters);
  await page.evaluate(() => document.getElementById('scrim').click());

  const banner = await page.evaluate(() => {
    const b = document.getElementById('updateBanner');
    b.hidden = false;
    const r = b.getBoundingClientRect();
    const info = { top: Math.round(r.top), bottom: Math.round(r.bottom), ih: innerHeight, iw: innerWidth, right: Math.round(r.right) };
    b.hidden = true;
    return info;
  });
  check(banner.top >= sat - 1 && banner.bottom <= banner.ih - sab + 1 && banner.right <= banner.iw + 1, `${label} update banner`, banner);

  await simTurn(page, label, shots, sat, sab);

  const decks = await page.evaluate(() => localStorage.getItem('optcg_decks_v2'));
  check(decks === JSON.stringify(deck), `${label} decks untouched`);
  check(!errors.length, `${label} no page errors after DON sim`, errors);

  await browser.close();
}

async function setNum(page, dec, inc, read, target) {
  for (let i = 0; i < 14; i++) {
    const v = Number(await page.locator(read).innerText());
    if (v === target) return v;
    await page.click(v < target ? inc : dec);
  }
  return Number(await page.locator(read).innerText());
}
async function donNow(page) {
  return page.evaluate(() => {
    const n = id => Number(document.getElementById(id).textContent);
    const deckN = n('nDonDeck'), active = n('nDonActive'), rested = n('nDonRested'), attached = n('nDonAttached');
    return {
      deck: deckN, active, rested, attached,
      sum: deckN + active + rested + attached,
      text: document.getElementById('simDonSum').textContent,
    };
  });
}
async function assertDon(page, label, exp) {
  const d = await donNow(page);
  check(d.sum === 10 && d.deck === exp.deck && d.active === exp.active && d.rested === exp.rested && d.attached === exp.attached, `${label} DON`, d);
}
async function simFit(page, label, sat, sab) {
  return page.evaluate(() => {
    const iw = innerWidth;
    const close = document.getElementById('simClose').getBoundingClientRect();
    const scroll = document.getElementById('simScroll');
    const pad = parseFloat(getComputedStyle(scroll).paddingBottom) || 0;
    const bad = [];
    for (const el of document.querySelectorAll('#sim button, #sim select, #sim input, #sim .simcount, #sim .simrow, #sim .simpick')) {
      if (el.closest('[hidden]')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 && r.height < 1) continue;
      if (r.left < -1 || r.right > iw + 1) bad.push((el.id || el.className || el.tagName) + ' ' + Math.round(r.left) + '-' + Math.round(r.right));
    }
    const sheet = document.getElementById('simSheet');
    let sheetBox = null;
    if (sheet && !sheet.hidden) {
      const box = document.getElementById('simSheetBox').getBoundingClientRect();
      const boxPad = parseFloat(getComputedStyle(document.getElementById('simSheetBox')).paddingBottom) || 0;
      sheetBox = {
        in: box.left >= -1 && box.right <= iw + 1 && box.bottom <= innerHeight + 1,
        pad: boxPad,
        top: Math.round(box.top),
      };
    }
    return {
      closeTop: Math.round(close.top),
      closeH: Math.round(close.height),
      pad,
      bad: bad.slice(0, 6),
      doc: document.documentElement.scrollWidth > iw + 1,
      sheetBox,
    };
  }).then(fit => {
    check(fit.closeTop >= sat - 1 && fit.closeH >= 44 && fit.pad + 0.5 >= sab && !fit.doc && fit.bad.length === 0, `${label} sim fits`, fit);
    return fit;
  });
}
async function openRow(page, sel) {
  await page.locator(sel).click();
  await page.waitForSelector('#simSheet:not([hidden])');
}
async function sheetAct(page, act) {
  await page.locator(`#simSheet [data-act="${act}"]`).click();
  await page.waitForSelector('#simSheet', { state: 'hidden' });
}

async function simTurn(page, label, shots, sat, sab) {
  const decksBefore = await page.evaluate(() => localStorage.getItem('optcg_decks_v2'));
  await page.evaluate(() => {
    deck.cards['OP18-003'] = 4;
    deck.cards['OP18-020'] = 1;
    deck.cards['OP17-057'] = 1;
  });
  await page.click('#btnDonSim');
  await page.waitForSelector('#sim:not([hidden]) #simDeck');
  await page.waitForFunction(() => {
    const sel = document.getElementById('simDeck');
    const leader = document.getElementById('simLeaderPreview').innerText || '';
    return sel && sel.value === 'd1' && leader.includes('Karoo');
  });
  const field = await setNum(page, '#simDonFieldDec', '#simDonFieldInc', '#simDonField', 6);
  const rested = await setNum(page, '#simDonRestedDec', '#simDonRestedInc', '#simDonRested', 2);
  const preview = await page.locator('#simDonPreview').innerText();
  check(field === 6 && rested === 2 && preview.includes('Active 4') && preview.includes('Rested 2') && preview.includes('DON deck 4'), `${label} DON setup`, { field, rested, preview });

  await page.click('#simPick .simpick[data-id="EB05-001"] .sim-add');
  check(await page.locator('#simPick .simpick[data-id="EB05-001"] .simqty').innerText() === '1', `${label} copy limit`);
  check(await page.locator('#simPick .simpick[data-id="EB05-001"] .sim-add').isDisabled(), `${label} second copy disabled`);
  for (let i = 0; i < 4; i++) await page.click('#simPick .simpick[data-id="OP18-003"] .sim-add');
  await page.click('#simPick .simpick[data-id="OP18-010"] .sim-add');
  await page.click('#simPick .simpick[data-id="OP18-020"] .sim-add');
  check(await page.locator('#simHandCount').innerText() === '7 / 7', `${label} hand cap count`);
  check(await page.locator('#simPick .simpick[data-id="OP17-057"] .sim-add').isDisabled(), `${label} seventh card blocks another`);
  check(await page.locator('#simPick .simpick[data-id="OP18-003"] .sim-add').isDisabled(), `${label} sea cat add stops at the cap`);
  for (let i = 0; i < 3; i++) await page.click('#simPick .simpick[data-id="OP18-003"] .sim-rem');
  await page.click('#simPick .simpick[data-id="OP17-057"] .sim-add');
  const handCount = await page.locator('#simHandCount').innerText();
  check(handCount === '5 / 7', `${label} hand trimmed to five`, handCount);
  const fitSetup = await simFit(page, label + ' setup', sat, sab);
  check(fitSetup.closeTop >= sat - 1, `${label} sim setup below status bar`, fitSetup);
  if (shots.simSetup) {
    await page.evaluate(() => { document.getElementById('simScroll').scrollTop = 0; });
    await page.screenshot({ path: path.join(out, shots.simSetup) });
  }
  if (shots.simPick) {
    await page.locator('#simPick .simpick').first().scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(out, shots.simPick) });
  }

  await page.click('#simStart');
  await page.waitForSelector('#simPlay:not([hidden]) #simLeaderCard');
  await assertDon(page, `${label} start`, { deck: 4, active: 4, rested: 2, attached: 0 });
  const leader0 = await page.locator('#simLeaderCard').evaluate(el => ({
    text: el.innerText, power: el.dataset.power, id: el.dataset.id,
  }));
  check(leader0.id === 'OP18-001' && leader0.text.includes('Karoo') && leader0.power === '5000', `${label} leader on board`, leader0);

  await openRow(page, '#simLeaderCard');
  const leaderSheet = await page.evaluate(() => ({
    text: document.getElementById('simSheetText').textContent,
    meta: document.getElementById('simSheetMeta').textContent,
    name: document.getElementById('simSheetName').textContent,
  }));
  check(leaderSheet.name === 'Karoo' && leaderSheet.meta.includes('Power 5000') && leaderSheet.meta.includes('Life 4') && leaderSheet.text.includes('draw 1 card'), `${label} leader text`, leaderSheet);
  const fitSheet = await simFit(page, label + ' sheet', sat, sab);
  check(fitSheet.sheetBox && fitSheet.sheetBox.in && fitSheet.sheetBox.pad + 0.5 >= sab, `${label} action sheet`, fitSheet.sheetBox);
  if (shots.simSheet) await page.screenshot({ path: path.join(out, shots.simSheet) });
  await page.click('#simSheet [data-act="open-card"]');
  await page.waitForFunction(() => document.getElementById('modalbox')?.dataset.cardId === 'OP18-001');
  await page.click('.modalclose');
  await page.waitForFunction(() => !document.getElementById('modal').classList.contains('open'));
  check(await page.locator('#simSheet').isHidden() === false, `${label} sheet stays under the card dialog`);
  await sheetAct(page, 'close');

  await openRow(page, '#simHand .simrow[data-id="OP18-003"]');
  const short = await page.locator('#simSheetWarn').innerText();
  const playLabel = await page.locator('#simSheet [data-act="play-override"]').innerText();
  check(short.includes('Only 4 active DON') && short.includes('Cost is 5') && playLabel.includes('Play anyway'), `${label} cost warning`, { short, playLabel });
  await sheetAct(page, 'play-override');
  await assertDon(page, `${label} play short`, { deck: 4, active: 0, rested: 6, attached: 0 });
  check(await page.locator('#simChars .simrow[data-id="OP18-003"]').count() === 1, `${label} character on field`);
  check(await page.locator('#simRestDon').isDisabled(), `${label} cannot rest with no active DON`);

  await page.click('#simAddActive');
  await assertDon(page, `${label} add active`, { deck: 3, active: 1, rested: 6, attached: 0 });
  await openRow(page, '#simChars .simrow[data-id="OP18-003"]');
  await sheetAct(page, 'attach');
  await assertDon(page, `${label} attach character`, { deck: 3, active: 0, rested: 6, attached: 1 });
  const sea = await page.locator('#simChars .simrow[data-id="OP18-003"]').evaluate(el => ({ power: el.dataset.power, attached: el.dataset.attached, text: el.innerText }));
  check(sea.power === '7000' && sea.attached === '1' && sea.text.includes('7000'), `${label} attached power`, sea);

  await page.click('#simAddActive');
  await openRow(page, '#simLeaderCard');
  await sheetAct(page, 'attach');
  await assertDon(page, `${label} attach leader`, { deck: 2, active: 0, rested: 6, attached: 2 });
  check((await page.locator('#simLeaderCard').getAttribute('data-power')) === '6000', `${label} leader power 6000`);
  const fitPlay = await simFit(page, label + ' play', sat, sab);
  check(!fitPlay.doc && fitPlay.bad.length === 0, `${label} play layout`, fitPlay);
  if (shots.simPlay) {
    await page.waitForFunction(() => {
      const img = document.querySelector('#simLeaderCard img');
      return img && img.complete && img.naturalWidth > 0;
    });
    await page.screenshot({ path: path.join(out, shots.simPlay) });
  }

  await openRow(page, '#simLeaderCard');
  await sheetAct(page, 'rest');
  check((await page.locator('#simLeaderCard').getAttribute('data-rested')) === '1', `${label} leader rested`);
  await openRow(page, '#simLeaderCard');
  await sheetAct(page, 'stand');
  check((await page.locator('#simLeaderCard').getAttribute('data-rested')) === '0', `${label} leader re-stood`);

  await page.click('#simStandDon');
  await assertDon(page, `${label} re-stand DON`, { deck: 2, active: 1, rested: 5, attached: 2 });
  await page.click('#simRestDon');
  await assertDon(page, `${label} rest DON`, { deck: 2, active: 0, rested: 6, attached: 2 });

  await openRow(page, '#simLeaderCard');
  await sheetAct(page, 'minus-attached');
  await assertDon(page, `${label} DON minus attached`, { deck: 3, active: 0, rested: 6, attached: 1 });
  check((await page.locator('#simLeaderCard').getAttribute('data-power')) === '5000', `${label} leader power back`);
  await page.click('#simMinusRested');
  await assertDon(page, `${label} DON minus rested`, { deck: 4, active: 0, rested: 5, attached: 1 });

  await openRow(page, '#simChars .simrow[data-id="OP18-003"]');
  await sheetAct(page, 'ko');
  await assertDon(page, `${label} K.O. releases DON`, { deck: 4, active: 0, rested: 6, attached: 0 });
  check(await page.locator('#simChars .simrow').count() === 0, `${label} character left the field`);
  check(await page.locator('#simTrash .simrow[data-id="OP18-003"]').count() === 1, `${label} character in trash`);
  await openRow(page, '#simTrash .simrow[data-id="OP18-003"]');
  await sheetAct(page, 'to-hand');
  check(await page.locator('#simHand .simrow[data-id="OP18-003"]').count() === 1, `${label} returned to hand`);
  check(await page.locator('#simTrash .simrow').count() === 0, `${label} trash cleared`);

  await openRow(page, '#simHand .simrow[data-id="OP18-010"]');
  await sheetAct(page, 'play-override');
  await openRow(page, '#simChars .simrow[data-id="OP18-010"]');
  await sheetAct(page, 'rest');
  check((await page.locator('#simChars .simrow[data-id="OP18-010"]').getAttribute('data-rested')) === '1', `${label} character rested`);
  await openRow(page, '#simChars .simrow[data-id="OP18-010"]');
  await sheetAct(page, 'stand');
  await openRow(page, '#simChars .simrow[data-id="OP18-010"]');
  await sheetAct(page, 'to-hand');
  check(await page.locator('#simChars .simrow').count() === 0, `${label} character returned`);

  await openRow(page, '#simHand .simrow[data-id="OP18-020"]');
  const eventMeta = await page.locator('#simSheetMeta').innerText();
  check(eventMeta.includes('Event') && eventMeta.includes('Cost 1'), `${label} event details`, eventMeta);
  await sheetAct(page, 'play-override');
  check(await page.locator('#simTrash .simrow[data-id="OP18-020"]').count() === 1, `${label} event trashed`);
  check(await page.locator('#simHand .simrow[data-id="OP18-020"]').count() === 0, `${label} event left hand`);

  await openRow(page, '#simHand .simrow[data-id="OP17-057"]');
  await sheetAct(page, 'play-override');
  check(await page.locator('#simStages .simrow[data-id="OP17-057"]').count() === 1, `${label} stage played`);
  await openRow(page, '#simStages .simrow[data-id="OP17-057"]');
  await sheetAct(page, 'rest');
  check((await page.locator('#simStages .simrow[data-id="OP17-057"]').getAttribute('data-rested')) === '1', `${label} stage rested`);
  await openRow(page, '#simStages .simrow[data-id="OP17-057"]');
  await sheetAct(page, 'stand');
  await openRow(page, '#simStages .simrow[data-id="OP17-057"]');
  await sheetAct(page, 'trash');
  check(await page.locator('#simStages .simrow').count() === 0, `${label} stage trashed`);

  const beforeDraw = await page.evaluate(() => ({
    hand: document.querySelectorAll('#simHand .simrow').length,
    next: document.getElementById('simDeckInfo').textContent,
  }));
  check(beforeDraw.next.includes('Sea Cat'), `${label} next draw named`, beforeDraw);
  await page.click('#simDraw');
  const afterDraw = await page.locator('#simHand .simrow').count();
  check(afterDraw === beforeDraw.hand + 1, `${label} drew a card`, { before: beforeDraw.hand, after: afterDraw });
  await page.click('#simUndo');
  check(await page.locator('#simHand .simrow').count() === beforeDraw.hand, `${label} undo draw`);

  await page.click('#simDrawPick');
  await page.waitForSelector('#simSheet:not([hidden]) [data-act="draw-one"]');
  await sheetAct(page, 'draw-one');
  check(await page.locator('#simHand .simrow').count() === beforeDraw.hand + 1, `${label} chose a draw`);
  await page.click('#simUndo');

  await page.click('#simReset');
  await assertDon(page, `${label} reset`, { deck: 4, active: 4, rested: 2, attached: 0 });
  const resetHand = await page.evaluate(() => [...document.querySelectorAll('#simHand .simrow')].map(el => el.dataset.id).sort());
  check(resetHand.join() === ['EB05-001', 'OP17-057', 'OP18-003', 'OP18-010', 'OP18-020'].sort().join(), `${label} reset hand`, resetHand);
  check(await page.locator('#simChars .simrow').count() === 0 && await page.locator('#simTrash .simrow').count() === 0, `${label} reset board`);
  check(await page.locator('#simUndo').isDisabled(), `${label} undo cleared by reset`);

  await page.click('#simEditSetup');
  await page.waitForSelector('#simSetup:not([hidden])');
  await page.fill('#simScenarioName', 'Phone line');
  await page.click('#simSave');
  await page.waitForFunction(() => (document.getElementById('simScenarios').innerText || '').includes('Phone line'));
  await setNum(page, '#simDonFieldDec', '#simDonFieldInc', '#simDonField', 8);
  await page.click('#simScenarios .sim-load');
  await page.waitForFunction(() => document.getElementById('simDonField').textContent === '6' && document.getElementById('simDonRested').textContent === '2');
  check((await page.locator('#simHandCount').innerText()) === '5 / 7', `${label} loaded scenario hand`);
  await page.click('#simScenarios .sim-del');
  await page.waitForFunction(() => !(document.getElementById('simScenarios').innerText || '').includes('Phone line'));

  await page.click('#simResume');
  await page.waitForSelector('#simPlay:not([hidden])');
  await assertDon(page, `${label} resume`, { deck: 4, active: 4, rested: 2, attached: 0 });

  const fitEnd = await simFit(page, label + ' end', sat, sab);
  check(!fitEnd.doc && fitEnd.bad.length === 0 && fitEnd.closeTop >= sat - 1, `${label} sim still fits`, fitEnd);
  await page.click('#simClose');
  await page.waitForSelector('#sim', { state: 'hidden' });
  const closed = await page.evaluate(() => ({
    hidden: document.getElementById('sim').hidden,
    overflow: document.documentElement.scrollWidth > innerWidth + 1,
    decks: localStorage.getItem('optcg_decks_v2'),
  }));
  check(closed.hidden && !closed.overflow && closed.decks === decksBefore, `${label} sim closed without saving decks`, { hidden: closed.hidden, overflow: closed.overflow });

  await page.click('#btnNews');
  await page.waitForSelector('#newsList .newsrow');
  await page.click('#newsClose');
}

const iphone = (w, h, dsf) => ({
  userAgent: iphoneUA,
  viewport: { width: w, height: h },
  deviceScaleFactor: dsf,
  isMobile: true,
  hasTouch: true,
});
const island = { top: 59, bottom: 34, left: 0, right: 0 };

await run(webkit, 'webkit-iphone16', iphone(393, 852, 3), island, {
  news: 'webkit-iphone16-news.png',
  main: 'webkit-iphone16-main.png',
  tiles: 'webkit-iphone16-tiles.png',
  card: 'webkit-iphone16-card.png',
  deck: 'webkit-iphone16-deck.png',
  simSetup: 'webkit-iphone16-don-setup.png',
  simPick: 'webkit-iphone16-don-hand.png',
  simPlay: 'webkit-iphone16-don-play.png',
  simSheet: 'webkit-iphone16-don-sheet.png',
  'ST37-001': 'webkit-iphone16-st37-001.png',
  'ST37-006': 'webkit-iphone16-st37-006.png',
  'ST37-007': 'webkit-iphone16-st37-007.png',
  'ST37-015': 'webkit-iphone16-st37-015.png',
  'ST38-001': 'webkit-iphone16-st38-001.png',
  'ST38-004': 'webkit-iphone16-st38-004.png',
  'ST38-008': 'webkit-iphone16-st38-008.png',
  'ST38-015': 'webkit-iphone16-st38-015.png',
  'OP18-006': 'webkit-iphone16-op18-006.png',
  'OP18-118': 'webkit-iphone16-op18-118.png',
  'OP18-117': 'webkit-iphone16-op18-117.png',
  'OP18-079': 'webkit-iphone16-op18-079.png',
  'EB06-009': 'webkit-iphone16-eb06-009.png',
  'EB06-022': 'webkit-iphone16-eb06-022.png',
  'EB06-037': 'webkit-iphone16-eb06-037.png',
  'EB06-045': 'webkit-iphone16-eb06-045.png',
  'EB06-055': 'webkit-iphone16-eb06-055.png',
  'EB06-058': 'webkit-iphone16-eb06-058.png',
  'EB06-001': 'webkit-iphone16-eb06-001.png',
  'EB06-003': 'webkit-iphone16-eb06-003.png',
  'EB06-016': 'webkit-iphone16-eb06-016.png',
  'EB06-017': 'webkit-iphone16-eb06-017.png',
  'EB06-024': 'webkit-iphone16-eb06-024.png',
  'EB06-052': 'webkit-iphone16-eb06-052.png',
  'ST37-012': 'webkit-iphone16-st37-012.png',
  'ST38-005': 'webkit-iphone16-st38-005.png',
  'ST37-002': 'webkit-iphone16-st37-002.png',
  'ST37-004': 'webkit-iphone16-st37-004.png',
  'ST37-014': 'webkit-iphone16-st37-014.png',
  'ST37-017': 'webkit-iphone16-st37-017.png',
  'ST38-007': 'webkit-iphone16-st38-007.png',
  'ST38-009': 'webkit-iphone16-st38-009.png',
  'ST38-013': 'webkit-iphone16-st38-013.png',
  'ST38-016': 'webkit-iphone16-st38-016.png',
  'EB06-033': 'webkit-iphone16-eb06-033.png',
  'EB06-042': 'webkit-iphone16-eb06-042.png',
  'EB06-008': 'webkit-iphone16-eb06-008.png',
  'EB06-013': 'webkit-iphone16-eb06-013.png',
  'EB06-025': 'webkit-iphone16-eb06-025.png',
  'EB06-002': 'webkit-iphone16-eb06-002.png',
  'EB06-012': 'webkit-iphone16-eb06-012.png',
  'EB06-034': 'webkit-iphone16-eb06-034.png',
  'EB06-047': 'webkit-iphone16-eb06-047.png',
  'EB06-053': 'webkit-iphone16-eb06-053.png',
  'EB06-056': 'webkit-iphone16-eb06-056.png',
  'EB06-018': 'webkit-iphone16-eb06-018.png',
  'EB06-028': 'webkit-iphone16-eb06-028.png',
  'EB06-035': 'webkit-iphone16-eb06-035.png',
  'EB06-004': 'webkit-iphone16-eb06-004.png',
  'EB06-015': 'webkit-iphone16-eb06-015.png',
  'EB06-046': 'webkit-iphone16-eb06-046.png',
  'EB06-026': 'webkit-iphone16-eb06-026.png',
  'EB06-031': 'webkit-iphone16-eb06-031.png',
  'EB06-043': 'webkit-iphone16-eb06-043.png',
  'EB06-005': 'webkit-iphone16-eb06-005.png',
  'EB06-014': 'webkit-iphone16-eb06-014.png',
  'EB06-057': 'webkit-iphone16-eb06-057.png',
  'EB06-038': 'webkit-iphone16-eb06-038.png',
  'ST37-013': 'webkit-iphone16-st37-013.png',
  'ST37-016': 'webkit-iphone16-st37-016.png',
  'ST38-017': 'webkit-iphone16-st38-017.png',
  deckNew: 'webkit-iphone16-deck-new.png',
});
await run(webkit, 'webkit-iphone15', { ...devices['iPhone 15'] }, island, {});
await run(webkit, 'webkit-se', iphone(375, 667, 2), { top: 20, bottom: 0, left: 0, right: 0 }, {});
await run(webkit, 'webkit-promax', iphone(430, 932, 3), island, {});
const android = (w, h) => ({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await run(chromium, 'chromium-360', android(360, 740), null, {
  news: 'chromium-360-news.png',
  tiles: 'chromium-360-tiles.png',
  simSetup: 'chromium-360-don-setup.png',
  simPick: 'chromium-360-don-hand.png',
  simPlay: 'chromium-360-don-play.png',
  'ST37-001': 'chromium-360-st37-001.png',
  'ST37-015': 'chromium-360-st37-015.png',
  'ST38-001': 'chromium-360-st38-001.png',
  'ST38-004': 'chromium-360-st38-004.png',
  'ST38-015': 'chromium-360-st38-015.png',
  'OP18-006': 'chromium-360-op18-006.png',
  'OP18-118': 'chromium-360-op18-118.png',
  'OP18-117': 'chromium-360-op18-117.png',
  'OP18-079': 'chromium-360-op18-079.png',
  'EB06-009': 'chromium-360-eb06-009.png',
  'EB06-022': 'chromium-360-eb06-022.png',
  'EB06-037': 'chromium-360-eb06-037.png',
  'EB06-058': 'chromium-360-eb06-058.png',
  'EB06-001': 'chromium-360-eb06-001.png',
  'EB06-003': 'chromium-360-eb06-003.png',
  'EB06-016': 'chromium-360-eb06-016.png',
  'EB06-024': 'chromium-360-eb06-024.png',
  'EB06-052': 'chromium-360-eb06-052.png',
  'ST37-012': 'chromium-360-st37-012.png',
  'ST38-005': 'chromium-360-st38-005.png',
  'ST37-010': 'chromium-360-st37-010.png',
  'ST37-017': 'chromium-360-st37-017.png',
  'ST38-012': 'chromium-360-st38-012.png',
  'ST38-016': 'chromium-360-st38-016.png',
  'EB06-033': 'chromium-360-eb06-033.png',
  'EB06-042': 'chromium-360-eb06-042.png',
  'EB06-008': 'chromium-360-eb06-008.png',
  'EB06-025': 'chromium-360-eb06-025.png',
  'EB06-002': 'chromium-360-eb06-002.png',
  'EB06-053': 'chromium-360-eb06-053.png',
  'EB06-056': 'chromium-360-eb06-056.png',
  'EB06-018': 'chromium-360-eb06-018.png',
  'EB06-028': 'chromium-360-eb06-028.png',
  'EB06-035': 'chromium-360-eb06-035.png',
  'EB06-004': 'chromium-360-eb06-004.png',
  'EB06-015': 'chromium-360-eb06-015.png',
  'EB06-046': 'chromium-360-eb06-046.png',
  'EB06-026': 'chromium-360-eb06-026.png',
  'EB06-031': 'chromium-360-eb06-031.png',
  'EB06-043': 'chromium-360-eb06-043.png',
  'EB06-005': 'chromium-360-eb06-005.png',
  'EB06-014': 'chromium-360-eb06-014.png',
  'EB06-057': 'chromium-360-eb06-057.png',
  'EB06-038': 'chromium-360-eb06-038.png',
  'ST37-016': 'chromium-360-st37-016.png',
  'ST38-017': 'chromium-360-st38-017.png',
  deckNew: 'chromium-360-deck-new.png',
});
await run(chromium, 'chromium-390', android(390, 844), null, {
  main: 'chromium-390-main.png',
  tiles: 'chromium-390-tiles.png',
  simPlay: 'chromium-390-don-play.png',
  news: 'chromium-390-news.png',
  'ST37-015': 'chromium-390-st37-015.png',
  'ST38-008': 'chromium-390-st38-008.png',
  'ST38-015': 'chromium-390-st38-015.png',
  'OP18-006': 'chromium-390-op18-006.png',
  'OP18-118': 'chromium-390-op18-118.png',
  'OP18-117': 'chromium-390-op18-117.png',
  'EB06-045': 'chromium-390-eb06-045.png',
  'EB06-055': 'chromium-390-eb06-055.png',
  'EB06-058': 'chromium-390-eb06-058.png',
  'EB06-001': 'chromium-390-eb06-001.png',
  'EB06-003': 'chromium-390-eb06-003.png',
  'EB06-016': 'chromium-390-eb06-016.png',
  'EB06-024': 'chromium-390-eb06-024.png',
  'EB06-052': 'chromium-390-eb06-052.png',
  'ST37-012': 'chromium-390-st37-012.png',
  'ST38-005': 'chromium-390-st38-005.png',
  'ST37-004': 'chromium-390-st37-004.png',
  'ST38-007': 'chromium-390-st38-007.png',
  'ST38-013': 'chromium-390-st38-013.png',
  'EB06-033': 'chromium-390-eb06-033.png',
  'EB06-042': 'chromium-390-eb06-042.png',
  'EB06-013': 'chromium-390-eb06-013.png',
  'EB06-012': 'chromium-390-eb06-012.png',
  'EB06-044': 'chromium-390-eb06-044.png',
  'EB06-047': 'chromium-390-eb06-047.png',
  'EB06-018': 'chromium-390-eb06-018.png',
  'EB06-028': 'chromium-390-eb06-028.png',
  'EB06-035': 'chromium-390-eb06-035.png',
  'EB06-004': 'chromium-390-eb06-004.png',
  'EB06-015': 'chromium-390-eb06-015.png',
  'EB06-046': 'chromium-390-eb06-046.png',
  'EB06-026': 'chromium-390-eb06-026.png',
  'EB06-031': 'chromium-390-eb06-031.png',
  'EB06-043': 'chromium-390-eb06-043.png',
  'EB06-005': 'chromium-390-eb06-005.png',
  'EB06-014': 'chromium-390-eb06-014.png',
  'EB06-057': 'chromium-390-eb06-057.png',
  'EB06-038': 'chromium-390-eb06-038.png',
  'ST37-013': 'chromium-390-st37-013.png',
  'ST38-010': 'chromium-390-st38-010.png',
  deckNew: 'chromium-390-deck-new.png',
});
await run(chromium, 'chromium-412', android(412, 915), null, {
  news: 'chromium-412-news.png',
  tiles: 'chromium-412-tiles.png',
  simSetup: 'chromium-412-don-setup.png',
  simPlay: 'chromium-412-don-play.png',
  'ST37-001': 'chromium-412-st37-001.png',
  'ST37-015': 'chromium-412-st37-015.png',
  'ST38-001': 'chromium-412-st38-001.png',
  'ST38-015': 'chromium-412-st38-015.png',
  'OP18-006': 'chromium-412-op18-006.png',
  'OP18-118': 'chromium-412-op18-118.png',
  'OP18-117': 'chromium-412-op18-117.png',
  'OP18-079': 'chromium-412-op18-079.png',
  'EB06-009': 'chromium-412-eb06-009.png',
  'EB06-045': 'chromium-412-eb06-045.png',
  'EB06-055': 'chromium-412-eb06-055.png',
  'EB06-058': 'chromium-412-eb06-058.png',
  'EB06-001': 'chromium-412-eb06-001.png',
  'EB06-003': 'chromium-412-eb06-003.png',
  'EB06-007': 'chromium-412-eb06-007.png',
  'EB06-016': 'chromium-412-eb06-016.png',
  'EB06-024': 'chromium-412-eb06-024.png',
  'EB06-052': 'chromium-412-eb06-052.png',
  'ST37-012': 'chromium-412-st37-012.png',
  'ST38-005': 'chromium-412-st38-005.png',
  'ST37-008': 'chromium-412-st37-008.png',
  'ST37-017': 'chromium-412-st37-017.png',
  'ST38-016': 'chromium-412-st38-016.png',
  'EB06-033': 'chromium-412-eb06-033.png',
  'EB06-042': 'chromium-412-eb06-042.png',
  'EB06-008': 'chromium-412-eb06-008.png',
  'EB06-013': 'chromium-412-eb06-013.png',
  'EB06-025': 'chromium-412-eb06-025.png',
  'EB06-027': 'chromium-412-eb06-027.png',
  'EB06-036': 'chromium-412-eb06-036.png',
  'EB06-034': 'chromium-412-eb06-034.png',
  'EB06-018': 'chromium-412-eb06-018.png',
  'EB06-028': 'chromium-412-eb06-028.png',
  'EB06-035': 'chromium-412-eb06-035.png',
  'EB06-004': 'chromium-412-eb06-004.png',
  'EB06-015': 'chromium-412-eb06-015.png',
  'EB06-046': 'chromium-412-eb06-046.png',
  'EB06-026': 'chromium-412-eb06-026.png',
  'EB06-031': 'chromium-412-eb06-031.png',
  'EB06-043': 'chromium-412-eb06-043.png',
  'EB06-005': 'chromium-412-eb06-005.png',
  'EB06-014': 'chromium-412-eb06-014.png',
  'EB06-057': 'chromium-412-eb06-057.png',
  'EB06-038': 'chromium-412-eb06-038.png',
  'ST38-017': 'chromium-412-st38-017.png',
  deckNew: 'chromium-412-deck-new.png',
});

async function desktopTiles() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await context.addInitScript(seed(null));
  const page = await context.newPage();
  useDirectPoll(page);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto('http://127.0.0.1:8765/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('#newsList .newsrow').length > 50, { timeout: 20000 });
  await page.click('#newsClose');
  await page.waitForFunction(() => document.querySelectorAll('#grid .card').length >= 6);
  const rest = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('#grid .card')].slice(0, 12);
    const tops = cards.map(el => Math.round(el.getBoundingClientRect().top));
    const cols = tops.filter(t => Math.abs(t - tops[0]) < 4).length;
    const shown = cards.filter(el => getComputedStyle(el.querySelector('.add-bar')).display !== 'none');
    const covered = cards.filter(el => {
      const art = el.querySelector('.card-art').getBoundingClientRect();
      const bar = el.querySelector('.add-bar').getBoundingClientRect();
      return bar.height > 1 && bar.top < art.bottom - 1;
    });
    const tile = cards[0].getBoundingClientRect().height;
    const art = cards[0].querySelector('.card-art').getBoundingClientRect().height;
    return { cols, shown: shown.length, covered: covered.length, tile: Math.round(tile), art: Math.round(art) };
  });
  check(!errors.length && rest.cols >= 4 && rest.shown === 0 && rest.covered === 0 && rest.tile <= rest.art + 2, 'desktop controls stay hidden until hover', rest);
  await page.screenshot({ path: path.join(out, 'desktop-grid.png') });
  const saved = await page.evaluate(() => localStorage.getItem('optcg_decks_v2'));
  try {
    await page.fill('#search', 'OP18-003');
    await page.waitForFunction(() => !!document.querySelector('#grid .card[data-id="OP18-003"] .b-add'));
    await page.hover('#grid .card[data-id="OP18-003"]');
    const hover = await page.evaluate(() => getComputedStyle(document.querySelector('#grid .card[data-id="OP18-003"] .add-bar')).display);
    check(hover === 'flex', 'desktop hover shows the controls', hover);
    await page.click('#grid .card[data-id="OP18-003"] .b-add');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('optcg_decks_v2')).decks.d1.cards['OP18-003'] === 3);
    await page.click('#grid .card[data-id="OP18-003"] .b-rem');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('optcg_decks_v2')).decks.d1.cards['OP18-003'] === 2);
    check(true, 'desktop tile +/− still changes the count');
  } finally {
    await page.evaluate((raw) => { if (raw) localStorage.setItem('optcg_decks_v2', raw); }, saved);
  }
  await browser.close();
}
await desktopTiles();

console.log('FAILS', fails.length);
fails.forEach(f => console.log(' -', f));
if (fails.length) process.exit(1);
