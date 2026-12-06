'use strict';
/* Bonsai deník. Data se ukládají lokálně v prohlížeči (IndexedDB). */

const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const MONTHS_GEN = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
const DAYS = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];
const SPECIES = ['Borovice lesní', 'Borovice kleč', 'Borovice černá', 'Borovice Thunbergova', 'Jalovec čínský', 'Jalovec obecný', 'Smrk ztepilý',
  'Modřín opadavý', 'Tis červený', 'Javor dlanitolistý', 'Javor babyka', 'Habr obecný', 'Buk lesní', 'Dub letní', 'Lípa srdčitá',
  'Jilm drobnolistý', 'Hloh obecný', 'Trnka obecná', 'Jabloň', 'Azalka Satsuki', 'Fíkus'];
const STYLES = ['Chokkan (formální vzpřímený)', 'Moyogi (volně vzpřímený)', 'Shakan (nakloněný)', 'Kengai (kaskáda)', 'Han-kengai (polokaskáda)',
  'Bunjin (literátský)', 'Fukinagashi (ve větru)', 'Hokidachi (koště)', 'Sokan (dvojkmen)', 'Kabudachi (vícekmen)', 'Yose-ue (lesík)', 'Ishizuki (na kameni)'];
const TASK_HINTS = ['Přesadit', 'Drátovat', 'Odstranit drát', 'Strukturální střih', 'Udržovací střih', 'Hnojit', 'Zimní postřik', 'Defoliace',
  'Lámání svíček', 'Čištění starého jehličí', 'Přesunout do zimoviště', 'Vyfotit'];
const CATEGORIES = ['Drátování', 'Stříhání', 'Přesazování', 'Hnojení', 'Zálivka', 'Ochrana a postřiky', 'Zimování', 'Yamadori', 'Nákupy a příprava', 'Jiné'];
const REPEATS = [['', 'Neopakovat'], ['1w', 'Každý týden'], ['2w', 'Každých 14 dní'], ['1m', 'Každý měsíc'], ['3m', 'Každé 3 měsíce'], ['6m', 'Každého půl roku'], ['1y', 'Každý rok']];
const REPEAT_SHORT = { '1w': 'týdně', '2w': 'po 14 dnech', '1m': 'měsíčně', '3m': 'po 3 měsících', '6m': 'půlročně', '1y': 'ročně' };
const SEASONS = [['jaro', 'Jaro'], ['leto', 'Léto'], ['podzim', 'Podzim'], ['zima', 'Zima']];
const SEASON_NAME = Object.fromEntries(SEASONS);
const seasonFromDate = s => { const m = Number(String(s).slice(5, 7)); return m >= 3 && m <= 5 ? 'jaro' : m >= 6 && m <= 8 ? 'leto' : m >= 9 && m <= 11 ? 'podzim' : 'zima'; };
const seasonOf = p => p.season || seasonFromDate(p.date);
const seasonOpts = sel => SEASONS.map(([v, l]) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${l}</option>`).join('');
const LOG_TYPES = ['Přesazení', 'Drátování', 'Odstranění drátu', 'Střih', 'Hnojení', 'Postřik', 'Poznámka'];
/* Sezónní rádce: [název období, co je vhodné, čemu se vyhnout] pro leden až prosinec. */
const SEASON = [
  ['Zimní klid', ['Kontrolujte vlhkost substrátu v zimovišti, nesmí úplně vyschnout.', 'Naplánujte přesazování a objednejte substráty a misky.', 'V bezmrazých dnech lze drátovat jehličnany.'],
    ['Nepřesazujte, kořeny teď nerostou.', 'Nezalévejte zmrzlý substrát a nehnojte.']],
  ['Příprava na sezónu', ['Připravte a prosejte substráty.', 'Sledujte pupeny, ke konci měsíce začíná přesazování raných druhů.', 'Vhodná doba na zimní postřik proti přezimujícím škůdcům.'],
    ['Nepřenášejte stromy předčasně do tepla, vyraší příliš brzy.', 'Nehnojte.']],
  ['Hlavní čas přesazování', ['Listnáče přesazujte, jakmile nalévají pupeny.', 'Strukturální střih proveďte ještě před rašením.', 'Čerstvě přesazené stromy chraňte před mrazíky a větrem.'],
    ['Nehnojte čerstvě přesazené stromy.', 'Nepřesazujte stromy, které už mají rozvinuté listy.']],
  ['Rašení', ['Dokončete přesazování borovic a jalovců.', 'S hnojením začněte zhruba měsíc po přesazení.', 'Hlídejte pozdní mrazy, mladé výhony jsou citlivé.'],
    ['Nepřesazujte listnáče v plném listu.', 'Nedávejte čerstvě přesazené stromy na plné slunce a vítr.']],
  ['Růst naplno', ['Zaštipujte nové výhony listnáčů pro jemnější větvení.', 'Hnojte pravidelně.', 'Kontrolujte mšice a další škůdce na mladých výhonech.'],
    ['Nepřesazujte, na většinu druhů je už pozdě.', 'Nedefoliujte slabé nebo loni přesazené stromy.']],
  ['Formování přírůstků', ['Defoliace jen u zdravých a silných listnáčů.', 'U borovic je čas na práci se svíčkami.', 'Kontrolujte dráty, v plném růstu rychle zarůstají.'],
    ['Nepřesazujte.', 'Nedělejte velké zásahy na oslabených stromech.']],
  ['Horko', ['V horku zalévejte i dvakrát denně, ideálně ráno a večer.', 'Citlivé druhy přistiňte před poledním sluncem.', 'Při vysokých teplotách hnojení omezte.'],
    ['Nepřesazujte a nedělejte silný střih.', 'Nenechávejte misky na rozpálené dlažbě, kořeny se přehřejí.']],
  ['Pozdní léto', ['Zálivka zůstává prioritou.', 'Znovu zkontrolujte zarůstající dráty.', 'Koncem měsíce přejděte na hnojivo s nižším obsahem dusíku.'],
    ['Nestříhejte silně, nové výhony by do zimy nevyzrály.', 'Koncem měsíce už nehnojte dusíkem.']],
  ['Podzimní příprava', ['Podzimní hnojení posiluje stromy před zimou.', 'Dobrá doba na drátování jehličnanů.', 'U borovic vyberte pupeny a proředte přehuštěná místa.'],
    ['Nehnojte dusíkatým hnojivem.', 'Nedělejte silný střih listnáčů.']],
  ['Barvení a opad', ['U borovic vyčistěte staré jehličí.', 'Po opadu listí je dobře vidět struktura, vhodná doba na drátování listnáčů.', 'Připravte zimoviště.'],
    ['Většinu druhů už nepřesazujte.', 'Nepřestávejte zalévat, i strom bez listí potřebuje vlhký substrát.']],
  ['Zazimování', ['Po prvních mrazících přesuňte stromy do zimoviště.', 'Chraňte kořenový bal: zapusťte misky do země nebo zamulčujte.', 'Listnáče lze po opadu listí stříhat, větší rány zatřete.'],
    ['Nenechávejte venkovní druhy v teple domova, potřebují zimní klid.', 'Nehnojte.']],
  ['Zimní klid', ['Občas zkontrolujte vlhkost substrátu.', 'Vyčistěte a nabruste nářadí.', 'Projděte fotky z roku a naplánujte další sezónu.'],
    ['Nepřelévejte, v chladu substrát vysychá pomalu.', 'Nepřenášejte stromy do vytápěné místnosti.']],
];

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const addDays = n => { const d = today(); d.setDate(d.getDate() + n); return d; };
const fmtDate = s => { const [y, m, d] = s.split('-').map(Number); return `${d}. ${m}. ${y}`; };
const days = n => n === 1 ? 'den' : n >= 2 && n <= 4 ? 'dny' : 'dní';
const plural = (n, one, few, many) => n === 1 ? one : n >= 2 && n <= 4 ? few : many;

let state = { trees: [], tasks: [], finds: [], demo: false };

/* ---------- Úložiště ---------- */
const store = {
  db: null, ok: true,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('bonsai-app', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  },
  async load() {
    try {
      this.db = await this.open();
      return await new Promise((res, rej) => {
        const q = this.db.transaction('kv').objectStore('kv').get('state');
        q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
      });
    } catch (e) { this.db = null; this.ok = false; return null; }
  },
  save() {
    if (cloud.user) return cloud.save(state);
    if (!this.db) return;
    try { this.db.transaction('kv', 'readwrite').objectStore('kv').put(state, 'state'); } catch (e) { this.ok = false; }
  },
};
const normState = s => ({ trees: s.trees, tasks: s.tasks, demo: !!s.demo,
  finds: (Array.isArray(s.finds) ? s.finds : []).map(f => ({ ...f, photos: Array.isArray(f.photos) ? f.photos : [] })) });
function commit(msg) { store.save(); render(); if (msg) toast(msg); }

/* ---------- Ukázková data ---------- */
function demoState() {
  const t = [
    { id: uid(), name: 'Borovice č. 2', species: 'Borovice lesní', style: STYLES[1], acquired: 2019, origin: 'Yamadori, Vysočina', pot: 'Neglazovaná oválná, 38 cm', notes: 'Silný spodní kmen, vrchol je potřeba ještě zahustit.\nPřesazena naposledy na jaře 2024.' },
    { id: uid(), name: 'Javor u branky', species: 'Javor dlanitolistý', style: STYLES[7], acquired: 2021, origin: 'Zahradnictví', pot: 'Modrá glazura, 30 cm', notes: 'Na podzim krásně barví. Hlídat úpal listů v létě.' },
    { id: uid(), name: 'Jalovec Itoigawa', species: 'Jalovec čínský', style: STYLES[2], acquired: 2022, origin: 'Bonsai školka', pot: 'Tokoname, 26 cm', notes: 'Na jaře 2026 nadrátován celý strom.' },
    { id: uid(), name: 'Habr z lesa', species: 'Habr obecný', style: STYLES[1], acquired: 2020, origin: 'Yamadori', pot: 'Pěstební nádoba', notes: '' },
    { id: uid(), name: 'Borovice č. 1', species: 'Borovice lesní', style: STYLES[5], acquired: 2018, origin: 'Yamadori, Jeseníky', pot: 'Kulatá neglazovaná, 22 cm', notes: 'Tenký elegantní kmen, minimum větví.' },
  ].map(x => ({ ...x, photos: [], log: [], coverId: null }));
  t[0].log.push({ id: uid(), type: 'Přesazení', date: '2024-03-16', note: 'Akadama, pemza, láva 1:1:1' }, { id: uid(), type: 'Drátování', date: iso(addDays(-40)), note: 'Hlavní větve, měděný drát' });
  t[2].log.push({ id: uid(), type: 'Drátování', date: '2026-04-11', note: 'Celý strom' });
  t[1].log.push({ id: uid(), type: 'Střih', date: iso(addDays(-12)), note: 'Po opadu listí, rány zatřeny' });
  const now = today(), ym = (add) => { const d = new Date(now.getFullYear(), now.getMonth() + add, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
  const tasks = [
    { title: 'Odstranit drát, začíná zarůstat', due: iso(addDays(-3)), scope: { type: 'tree', value: t[2].id }, note: '' },
    { title: 'Přesunout stromy do zimoviště', due: iso(addDays(5)), scope: { type: 'general' }, note: 'Po prvních mrazících' },
    { title: 'Zimní postřik', due: iso(addDays(20)), scope: { type: 'species', value: 'Borovice lesní' }, note: '' },
    { title: 'Objednat akadamu a pemzu', due: ym(2), scope: { type: 'general' }, note: '' },
    { title: 'Přesadit', due: ym(3), scope: { type: 'tree', value: t[0].id }, note: 'Připravit větší misku' },
    { title: 'Strukturální střih', due: ym(4), scope: { type: 'tree', value: t[1].id }, note: '' },
  ].map(x => ({ id: uid(), done: false, doneAt: null, logId: null, ...x }));
  tasks.push({ id: uid(), title: 'Vyčistit staré jehličí', due: iso(addDays(-20)), scope: { type: 'species', value: 'Borovice lesní' }, note: '', done: true, doneAt: iso(addDays(-22)), logId: null });
  const finds = [
    { name: 'Borovice na skalní hraně', species: 'Borovice lesní', status: 'prep', lat: 49.5632, lng: 15.9412, date: '2025-10-12', trunk: 'průměr asi 8 cm, výrazný pohyb', permission: 'yes', pickup: 'jaro 2027', notes: 'Na jaře podkopat kořeny z jedné strany, za rok vyzvednout s balem.' },
    { name: 'Habr u staré meze', species: 'Habr obecný', status: 'seen', lat: 49.7108, lng: 16.265, date: '2026-04-03', trunk: 'okousaný zvěří, hustý spodek', permission: 'asked', pickup: 'březen 2027', notes: 'Domluvit souhlas vlastníka pozemku.' },
    { name: 'Modřín v lomu', species: 'Modřín opadavý', status: 'seen', lat: 50.0871, lng: 17.1933, date: '2026-06-21', trunk: '', permission: '', pickup: '', notes: 'Roste v puklině, kořeny mělko. Ověřit, jestli půjde vyjmout s balem.' },
    { name: 'Borovice č. 1', species: 'Borovice lesní', status: 'dug', lat: 50.1342, lng: 17.0981, date: '2017-09-30', trunk: 'tenký literátský kmen', permission: 'yes', pickup: 'duben 2018', notes: 'Vyzvednuto, dnes ve sbírce.' },
  ].map(x => ({ id: uid(), treeId: null, photos: [], ...x }));
  return { trees: t, tasks, finds, demo: true };
}

/* ---------- Pomocné funkce pro úkoly ---------- */
const MON = ['led', 'úno', 'bře', 'dub', 'kvě', 'čvn', 'čvc', 'srp', 'zář', 'říj', 'lis', 'pro'];
function deadline(t) {
  if (!t.due) return null;
  const [y, m, d] = t.due.split('-').map(Number);
  return t.due.length === 7 ? new Date(y, m, 0) : new Date(y, m - 1, d);
}
/* Stav se vždy sděluje i slovem a značkou, ne jen barvou. */
function dueInfo(t) {
  if (!t.due) return { text: '', cls: '' };
  const diff = Math.round((deadline(t) - today()) / 864e5);
  if (diff < 0) return { text: t.due.length === 7 ? '▲ po termínu' : `▲ ${-diff} ${days(-diff)} po termínu`, cls: 'is-late' };
  if (t.due.length === 7) {
    const [y, m] = t.due.split('-').map(Number), n = today();
    return n.getFullYear() === y && n.getMonth() === m - 1 ? { text: '◆ tento měsíc', cls: 'is-soon' } : { text: '', cls: '' };
  }
  if (diff === 0) return { text: '◆ dnes', cls: 'is-soon' };
  if (diff === 1) return { text: '◆ zítra', cls: 'is-soon' };
  if (diff <= 14) return { text: `◆ za ${diff} ${days(diff)}`, cls: 'is-soon' };
  return { text: '', cls: '' };
}
/* Další termín opakovaného úkolu: od původního termínu, a kdyby vyšel do minulosti, tak ode dneška. */
function nextDue(t) {
  const n = parseInt(t.repeat, 10), unit = t.repeat.slice(-1), td = today();
  if (t.due && t.due.length === 7 && unit !== 'w') {
    const [y, m] = t.due.split('-').map(Number), add = unit === 'y' ? 12 * n : n, cur = new Date(td.getFullYear(), td.getMonth(), 1);
    let d = new Date(y, m - 1 + add, 1);
    if (d <= cur) d = new Date(cur.getFullYear(), cur.getMonth() + add, 1);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  }
  const step = d => { const x = new Date(d); if (unit === 'w') x.setDate(x.getDate() + 7 * n); else if (unit === 'm') x.setMonth(x.getMonth() + n); else x.setFullYear(x.getFullYear() + n); return x; };
  let base = td; if (t.due && t.due.length === 10) { const [y, m, d] = t.due.split('-').map(Number); base = new Date(y, m - 1, d); }
  let nx = step(base); if (nx <= td) nx = step(td);
  return iso(nx);
}
const dueText = s => !s ? 'bez termínu' : s.length === 7 ? `${MONTHS[Number(s.slice(5)) - 1]} ${s.slice(0, 4)}` : fmtDate(s);
const byDeadline = (a, b) => (deadline(a)?.getTime() ?? Infinity) - (deadline(b)?.getTime() ?? Infinity);
const tree = id => state.trees.find(t => t.id === id);
const speciesInUse = () => [...new Set(state.trees.map(t => t.species).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'cs'));
const tasksFor = t => state.tasks.filter(x => (x.scope.type === 'tree' && x.scope.value === t.id) || (x.scope.type === 'species' && x.scope.value === t.species));
function scopeTag(s) {
  if (s.type === 'tree') { const t = tree(s.value); return t ? `<a class="tag t" href="#strom-${t.id}" title="Úkol pro strom ${esc(t.name)}">${esc(t.name)}</a>` : '<span class="tag g">Smazaný strom</span>'; }
  if (s.type === 'species') return `<span class="tag s" title="Úkol pro všechny stromy druhu ${esc(s.value)}">${esc(s.value)}</span>`;
  return '<span class="tag g" title="Obecný úkol">Obecné</span>';
}
function whenCol(t) {
  const s = t.done && t.doneAt ? t.doneAt : t.due;
  if (!s) return '<span class="d word">—</span><span class="m">bez termínu</span>';
  const [y, m, d] = s.split('-').map(Number);
  return s.length === 7 ? `<span class="d word">${MONTHS[m - 1]}</span><span class="m">${y}</span>` : `<span class="d">${d}.</span><span class="m">${MON[m - 1]} ${y}</span>`;
}
function taskRow(t) {
  const d = t.done ? { text: '✓ hotovo', cls: 'is-done' } : dueInfo(t);
  return `<li class="entry ${d.cls}">
    <label class="tick" for="chk-${t.id}"><input type="checkbox" id="chk-${t.id}" data-change="toggle-task" data-id="${t.id}" ${t.done ? 'checked' : ''} aria-label="${t.done ? 'Vrátit mezi otevřené' : 'Označit jako hotové'}: ${esc(t.title)}"></label>
    <div class="when">${whenCol(t)}</div>
    <div class="what"><label for="chk-${t.id}">${esc(t.title)}</label>
      <div class="meta">${d.text ? `<span class="state">${d.text}</span>` : ''}${scopeTag(t.scope)}${t.category ? `<span class="cat">${esc(t.category)}</span>` : ''}${t.repeat && REPEAT_SHORT[t.repeat] ? `<span class="rep" title="Opakovaný úkol">↻ ${REPEAT_SHORT[t.repeat]}</span>` : ''}</div>
      ${t.note ? `<div class="memo">${esc(t.note)}</div>` : ''}</div>
    <button class="icon-btn" data-act="edit-task" data-id="${t.id}" aria-label="Upravit úkol ${esc(t.title)}" title="Upravit">⋯</button></li>`;
}
function taskList(tasks, emptyTitle, emptyText, limit) {
  let open = tasks.filter(t => !t.done).sort(byDeadline); const more = limit && open.length > limit ? open.length - limit : 0; if (more) open = open.slice(0, limit);
  const done = tasks.filter(t => t.done).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || ''));
  return (open.length ? `<ul class="entries">${open.map(taskRow).join('')}</ul>` : `<div class="blank"><strong>${emptyTitle}</strong><span>${emptyText}</span></div>`) +
    (more ? `<p class="more"><a href="#ukoly">Dalších ${more} ${plural(more, 'úkol', 'úkoly', 'úkolů')} na stránce Úkoly →</a></p>` : '') +
    (done.length ? `<details class="done-list"><summary>Splněné (${done.length})</summary><ul class="entries">${done.map(taskRow).join('')}</ul></details>` : '');
}

/* ---------- Obraz stromu: fotografie, nebo tušová kresba ---------- */
const POS = { top: '50% 10%', center: '50% 50%', bottom: '50% 90%' };
const illuCache = new Map();
function illustration(t) {
  const key = t.id + '|' + t.species;
  if (illuCache.has(key)) return illuCache.get(key);
  let seed = 7; for (const c of key) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const f = n => n.toFixed(1);
  const sp = (t.species || '').toLowerCase();
  const conifer = /borovic|jalovec|smrk|tis|modřín|jedle|cypři/.test(sp), maple = /javor/.test(sp);
  const lean = (rnd() - .5) * 30, n = 6, pts = [[200, 404]];
  for (let i = 1; i <= n; i++) { const p = pts[i - 1]; pts.push([p[0] + lean * (1 - i / n * 1.7) + (rnd() - .5) * 22, p[1] - 40 - rnd() * 6]); }
  let trunk = '', limbs = '', pads = '';
  const pad = (x, y, r) => { for (let k = 0; k < 6; k++) pads += `<ellipse cx="${f(x + (rnd() - .5) * r * 1.5)}" cy="${f(y + (rnd() - .65) * r * .6)}" rx="${f(r * (.5 + rnd() * .4))}" ry="${f(r * (conifer ? .26 : .42) * (.8 + rnd() * .4))}"/>`; };
  for (let i = 1; i <= n; i++) {
    const a = pts[i - 1], b = pts[i], w = 24 - (i - 1) * 3.6;
    trunk += `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke-width="${f(w)}"/>`;
    if (i >= 2 && i < n) {
      const side = i % 2 ? 1 : -1, len = (104 - i * 11) * (.75 + rnd() * .4), ex = b[0] + side * len, ey = b[1] - 4 - rnd() * 16;
      limbs += `<path d="M${f(b[0])} ${f(b[1])}Q${f(b[0] + side * len * .5)} ${f(b[1] + 8)} ${f(ex)} ${f(ey)}" stroke-width="${f(Math.max(2.500, w * .34))}"/>`;
      pad(ex, ey, 44 - i * 3);
    }
  }
  pad(pts[n][0], pts[n][1] - 2, 40);
  const deep = rnd() > .5, ph = deep ? 34 : 24;
  const svg = `<svg class="ink" viewBox="0 0 400 460" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Kresba místo fotografie: ${esc(t.name || t.species || 'strom')}">
    <circle cx="${rnd() > .5 ? 292 : 108}" cy="${f(150 + rnd() * 40)}" r="74" fill="var(--clay-wash)"/>
    <line x1="36" y1="${404 + ph + 6.500}" x2="364" y2="${404 + ph + 6.500}" stroke="var(--rule)" stroke-width="1"/>
    <g fill="var(--clay)"><path d="M116 404h168l-${deep ? 10 : 16} ${ph}h-${deep ? 148 : 136}z"/><rect x="142" y="${404 + ph}" width="20" height="6"/><rect x="238" y="${404 + ph}" width="20" height="6"/></g>
    <g fill="none" stroke="var(--ink)" stroke-linecap="round">${trunk}${limbs}</g>
    <g fill="${maple ? 'var(--clay)' : 'var(--moss)'}" opacity="${conifer ? .62 : .5}">${pads}</g></svg>`;
  illuCache.set(key, svg); return svg;
}
const EMPTY_POT = `<svg class="ink" viewBox="0 0 400 460" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Kresba prázdné misky">
  <circle cx="290" cy="170" r="74" fill="var(--clay-wash)"/><line x1="36" y1="434.500" x2="364" y2="434.500" stroke="var(--rule)"/>
  <g fill="var(--clay)"><path d="M116 404h168l-16 24h-136z"/><rect x="142" y="428" width="20" height="6"/><rect x="238" y="428" width="20" height="6"/></g>
  <path d="M200 404v-34" stroke="var(--ink)" stroke-width="3" stroke-linecap="round" fill="none"/>
  <g fill="var(--moss)" opacity=".6"><ellipse cx="188" cy="366" rx="14" ry="6" transform="rotate(-24 188 366)"/><ellipse cx="213" cy="362" rx="14" ry="6" transform="rotate(22 213 362)"/></g></svg>`;
const coverPhoto = t => t.photos.find(p => p.id === t.coverId) || [...t.photos].sort((a, b) => b.date.localeCompare(a.date))[0] || null;
function pic(t, p = coverPhoto(t), lazy = true) {
  return p && p.data ? `<img src="${p.data}" alt="${esc(p.caption || t.name)}" style="object-position:${POS[p.focus] || POS.center}" ${lazy ? 'loading="lazy"' : ''}>` : illustration(t) + '<span class="nophoto">bez fotografie</span>';
}
const catNo = t => 'N° ' + pad(state.trees.indexOf(t) + 1);

/* ---------- Ikony ---------- */
const ico = d => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  home: ico('<path d="M5 4h14v16H5zM9 4v16M12.500 9h3.500M12.500 13h3.500"/>'),
  tree: ico('<path d="M12 17v-5M7 17h10l-1 3H8zM12 12c-4 0-7-1.500-7-4.500S8 3 12 3s7 1.500 7 4.500S16 12 12 12z"/>'),
  list: ico('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 5.500l1 1 1.500-2M4 11.500l1 1 1.500-2M4 17.500l1 1 1.500-2"/>'),
  map: ico('<path d="M12 21s6-5.500 6-10.500a6 6 0 0 0-12 0C6 15.500 12 21 12 21z"/><circle cx="12" cy="10.500" r="2"/>'),
  coords: ico('<path d="M4 9h16M4 15h16M10 3.500 8 20.500M16 3.500l-2 17"/>'),
  locate: ico('<circle cx="12" cy="12" r="6.500"/><circle cx="12" cy="12" r="2"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3"/>'),
};
/* Znak Bonsai deníku: kruh s bonsají v misce. Barvy řídí --mark-bg a --mark-fg, na tmavém pásu se obrací. */
const SEAL = `<svg class="seal" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="var(--mark-bg)"/><g fill="var(--mark-fg)"><path d="M34 76C42 68 50 63 51 57 52 51 49 48 49.500 44 49.500 38 51 33 54 26H57.500C55.500 32 58.500 38 58.500 44 58.500 49 65.500 52 65.500 57.500 65.500 64 58 69 60 76Z"/><ellipse cx="38" cy="24" rx="9" ry="4.500"/><ellipse cx="47" cy="18.500" rx="10" ry="6"/><ellipse cx="58" cy="17.500" rx="9" ry="5"/><ellipse cx="68" cy="21.500" rx="9" ry="4.500"/><ellipse cx="53" cy="24.500" rx="24" ry="4"/><ellipse cx="14" cy="44" rx="7" ry="4.500"/><ellipse cx="23" cy="38.500" rx="10" ry="6"/><ellipse cx="35" cy="36" rx="10" ry="6"/><ellipse cx="46" cy="39" rx="9" ry="5"/><ellipse cx="33" cy="44.500" rx="25" ry="4.500"/><ellipse cx="71" cy="56" rx="6" ry="3.500"/><ellipse cx="79" cy="51.500" rx="8" ry="5"/><ellipse cx="87.500" cy="55" rx="6.500" ry="4"/><ellipse cx="80" cy="57" rx="13.500" ry="3.500"/><path d="M20 75H90Q91 75 90.300 76.200L84 84Q83.300 85 82 85H28Q26.700 85 26 84L19.700 76.200Q19 75 20 75ZM29 85H35V88H29ZM72 85H78V88H72Z"/></g><rect x="22" y="77.400" width="66" height=".8" fill="var(--mark-bg)"/></svg>`;
const WORDMARK = 'Bonsai <em>deník</em>';

/* ---------- Vykreslení ---------- */
function route() {
  const h = location.hash.replace('#', '');
  if (h.startsWith('strom-')) return { view: 'tree', id: h.slice(6) };
  return { view: ['sbirka', 'yamadori', 'ukoly'].includes(h) ? h : 'prehled' };
}
let filter = { q: '', species: '' };
function render() {
  if (cloud.client && !cloud.user) return;
  const r = route(), cur = v => (r.view === v || (v === 'sbirka' && r.view === 'tree')) ? 'aria-current="page"' : '';
  const body = r.view === 'tree' ? viewTree(r.id) : r.view === 'sbirka' ? viewCollection() : r.view === 'yamadori' ? viewYamadori() : r.view === 'ukoly' ? viewTasks() : viewDashboard();
  const link = (v, label, extra = '') => `<a href="#${v}" ${cur(v)}>${label}${extra}</a>`;
  $('#app').innerHTML = `<header class="top"><div class="top-in gut">
      <a class="brand" href="#prehled" aria-label="Bonsai deník, přehled">${SEAL}${r.view === 'prehled' ? '' : `<span>${WORDMARK}</span>`}</a>
      <nav class="links" aria-label="Hlavní navigace">${link('prehled', ICON.home + '<span>Přehled</span>')}${link('ukoly', ICON.list + '<span>Úkoly</span>')}${link('sbirka', ICON.tree + '<span>Moje sbírka</span>')}${link('yamadori', ICON.map + '<span>Yamadori</span>')}</nav>
      <span class="util-wrap">${cloud.user ? '<button class="sync" id="sync" data-act="retry-sync"></button>' : ''}<button class="util" data-act="settings">${cloud.user ? 'Účet a záloha' : 'Záloha a data'}</button></span></div></header>
    <main class="gut"><div class="wrap ${r.view === 'prehled' ? 'dash' : ''}">${body}</div></main>
    <nav class="tabs" aria-label="Hlavní navigace">${link('prehled', ICON.home + '<span>Přehled</span>')}${link('ukoly', ICON.list + '<span>Úkoly</span>')}${link('sbirka', ICON.tree + '<span>Sbírka</span>')}${link('yamadori', ICON.map + '<span>Yamadori</span>')}</nav>`;
  paintSync();
  if (r.view === 'yamadori') mountMap();
}
const strips = () => (pendingLocal ? `<div class="note-strip strip-wrap"><span>V tomto prohlížeči je uložený deník z dřívějška (${pendingLocal.trees.length} ${plural(pendingLocal.trees.length, 'strom', 'stromy', 'stromů')}, ${pendingLocal.tasks.length} ${plural(pendingLocal.tasks.length, 'úkol', 'úkoly', 'úkolů')}). Chcete ho přenést do účtu?</span><span class="btns"><button class="btn small primary" data-act="adopt-local">Přenést do účtu</button><button class="btn small quiet" data-act="skip-local">Nepřenášet</button></span></div>` : '') +
  (store.ok || cloud.user ? '' : '<div class="note-strip warn strip-wrap" role="alert"><span>Tento prohlížeč nepovolil ukládání. Změny vydrží jen do zavření stránky, proto si stáhněte zálohu.</span><button class="btn small quiet" data-act="settings">Záloha a data</button></div>') +
  (state.demo && !cloud.user ? '<div class="note-strip strip-wrap"><span>Deník je předvyplněný ukázkovými stromy a úkoly, abyste viděli, jak vypadá zaplněný.</span><button class="btn small quiet" data-act="clear-demo">Smazat ukázku a začít</button></div>' : '');

/* Sezónní panel: okno čtyř měsíců, které lze šipkami posouvat o měsíc dřív nebo později. */
let seasonOff = 0, seasonBusy = false;
const SEASON_MIN = -5, SEASON_MAX = 6;
function monthHtml(rel) {
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + rel);
  const m = d.getMonth(), [title, good, bad] = SEASON[m];
  const label = rel === 0 ? 'právě teď' : rel === -1 ? 'minulý měsíc' : rel === 1 ? 'příští měsíc' : rel > 1 ? `za ${rel} ${rel < 5 ? 'měsíce' : 'měsíců'}` : `před ${-rel} měsíci`;
  return `<section class="month ${rel === 0 ? 'now' : rel < 0 ? 'past' : ''}" ${rel === 0 ? 'aria-current="true"' : ''}>
    <p class="eyebrow"><span class="mname">${MONTHS[m]} ${d.getFullYear()}</span><span class="rel">${label}</span></p><h3>${title}</h3>
    <p class="kind">Vhodné</p><ul class="good">${good.map(x => `<li>${x}</li>`).join('')}</ul>
    <p class="kind">Nevhodné</p><ul class="bad">${bad.map(x => `<li>${x}</li>`).join('')}</ul></section>`;
}
const CHEV = up => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}"/></svg>`;
function seasonHtml() {
  return `<aside class="season" aria-label="Sezónní rádce"><div class="sec-head"><h2>Sezóna</h2><span class="side"><button class="btn small quiet" id="season-today" data-act="season-today" ${seasonOff ? '' : 'hidden'}>Zpět na dnešek</button><span id="season-hint" ${seasonOff ? 'hidden' : ''}>co dělat a čemu se vyhnout</span></span></div>
    <button class="season-arrow" id="season-up" data-act="season-shift" data-dir="-1" aria-label="O měsíc dřív" title="O měsíc dřív" ${seasonOff <= SEASON_MIN ? 'disabled' : ''}>${CHEV(true)}</button>
    <div class="season-view" id="season-view" aria-live="polite"><div class="season-track" id="season-track">${[-1, 0, 1, 2].map(i => monthHtml(seasonOff + i)).join('')}</div></div>
    <button class="season-arrow" id="season-down" data-act="season-shift" data-dir="1" aria-label="O měsíc později" title="O měsíc později" ${seasonOff >= SEASON_MAX ? 'disabled' : ''}>${CHEV(false)}</button></aside>`;
}
function paintSeasonCtl() {
  $('#season-up').disabled = seasonOff <= SEASON_MIN; $('#season-down').disabled = seasonOff >= SEASON_MAX;
  $('#season-today').hidden = !seasonOff; $('#season-hint').hidden = !!seasonOff;
}
function seasonShift(dir) {
  const next = seasonOff + dir, view = $('#season-view'), track = $('#season-track');
  if (seasonBusy || next < SEASON_MIN || next > SEASON_MAX) return;
  seasonOff = next; paintSeasonCtl();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { track.innerHTML = [-1, 0, 1, 2].map(i => monthHtml(seasonOff + i)).join(''); return; }
  seasonBusy = true;
  const GAP = 12, EASE = '.5s cubic-bezier(.22, .8, .24, 1)';
  view.style.height = view.offsetHeight + 'px';
  track.insertAdjacentHTML(dir > 0 ? 'beforeend' : 'afterbegin', monthHtml(seasonOff + (dir > 0 ? 2 : -1)));
  const kids = track.children, comes = dir > 0 ? kids[kids.length - 1] : kids[0], goes = dir > 0 ? kids[0] : kids[kids.length - 1];
  const dIn = comes.offsetHeight + GAP, dOut = goes.offsetHeight + GAP;
  comes.classList.add('entering');
  if (dir < 0) { track.style.transition = 'none'; track.style.transform = `translateY(${-dIn}px)`; }
  track.getBoundingClientRect();
  track.style.transition = 'transform ' + EASE; view.style.transition = 'height ' + EASE;
  track.style.transform = dir > 0 ? `translateY(${-dOut}px)` : 'translateY(0)';
  view.style.height = (track.offsetHeight - dOut) + 'px';
  goes.classList.add('leaving'); comes.classList.remove('entering');
  setTimeout(() => {
    goes.remove(); track.style.transition = 'none'; track.style.transform = ''; view.style.transition = ''; view.style.height = '';
    seasonBusy = false;
  }, 520);
}
function viewDashboard() {
  const n = new Date(), open = state.tasks.filter(t => !t.done), late = open.filter(t => dueInfo(t).cls === 'is-late').length;
  return `<div class="dash-main">
      <header class="lead-text band"><div class="band-id">${SEAL}<div><p class="eyebrow">${DAYS[n.getDay()]} ${n.getDate()}. ${MONTHS_GEN[n.getMonth()]} ${n.getFullYear()}</p><h1 class="display">${WORDMARK}</h1>
        <p class="summary"><strong>${state.trees.length}</strong> ${plural(state.trees.length, 'strom', 'stromy', 'stromů')} ve sbírce, <strong>${open.length}</strong> ${plural(open.length, 'otevřený úkol', 'otevřené úkoly', 'otevřených úkolů')}${late ? `, z toho <strong class="late">${late} po termínu</strong>` : ''}.</p></div></div>
        <button class="btn primary" data-act="new-task"><span class="plus">+</span> Přidat úkol</button></header>
      <section class="diary frame"><div class="sec-head"><h2>Nejbližší úkoly</h2><span class="side"><a href="#ukoly">Všechny úkoly →</a></span></div>
        ${taskList(state.tasks, 'Diář je prázdný.', 'Zapište první úkol tlačítkem Přidat úkol, třeba přesazení na jaře.', 8)}</section>
      ${strips()}
      <section class="catalog-sec"><div class="sec-head"><h2>Sbírka</h2><span class="side"><a href="#sbirka">Celý katalog →</a></span></div>
        ${state.trees.length ? `<div class="catalog compact" style="padding-top:18px">${state.trees.slice(0, 12).map(t => item(t, true)).join('')}</div>`
        : `<div class="blank"><strong>Zatím bez stromů.</strong><span>První strom přidáte v sekci Moje sbírka.</span><a class="btn small" href="#sbirka">Otevřít sbírku</a></div>`}</section>
    </div>
    ${seasonHtml()}`;
}

function item(t, compact) {
  const open = tasksFor(t).filter(x => !x.done).length, counts = [open ? `${open} ${plural(open, 'úkol', 'úkoly', 'úkolů')}` : '', t.photos.length ? `${t.photos.length} ${plural(t.photos.length, 'fotografie', 'fotografie', 'fotografií')}` : ''].filter(Boolean).join(' · ');
  return `<a class="item" href="#strom-${t.id}"><span class="plate">${pic(t)}</span>
    <span class="line"><span class="no">${catNo(t)}</span><h3>${esc(t.name)}</h3></span>
    <span class="sub">${esc(t.species || 'Druh neuveden')}</span>${!compact && counts ? `<span class="counts">${counts}</span>` : ''}</a>`;
}
function catalogHtml() {
  const q = filter.q.toLowerCase();
  const list = state.trees.filter(t => (!filter.species || t.species === filter.species) && (!q || (t.name + ' ' + t.species).toLowerCase().includes(q)));
  return list.length ? `<div class="catalog">${list.map(t => item(t)).join('')}</div>`
    : `<div class="blank"><strong>Nic nenalezeno.</strong><span>Hledání ani filtru neodpovídá žádný strom. Zkuste jiný název nebo druh.</span><button class="btn small" data-act="reset-filter">Zrušit filtr</button></div>`;
}
function viewCollection() {
  const sp = speciesInUse();
  if (!state.trees.length) return `<header class="page-head"><div><p class="eyebrow">Katalog</p><h1>Moje sbírka</h1></div></header>
    <div class="empty-shelf"><span class="plate">${EMPTY_POT}</span><div class="txt"><h2>Sbírka čeká na první strom</h2>
      <p class="muted">Každý strom dostane vlastní stránku s fotografiemi, poznámkami, úkoly a deníkem péče. Stačí název a druh, zbytek doplníte časem.</p>
      <button class="btn primary" data-act="new-tree"><span class="plus">+</span> Přidat první strom</button></div></div>`;
  return `<header class="page-head"><div><p class="eyebrow">Katalog · ${state.trees.length} ${plural(state.trees.length, 'strom', 'stromy', 'stromů')} · ${sp.length} ${plural(sp.length, 'druh', 'druhy', 'druhů')}</p><h1>Moje sbírka</h1></div>
      <button class="btn primary" data-act="new-tree"><span class="plus">+</span> Přidat strom</button></header>
    <div class="filters"><input type="search" id="flt-q" placeholder="Hledat podle názvu nebo druhu" value="${esc(filter.q)}" data-input="filter-q" aria-label="Hledat ve sbírce">
      <select id="flt-species" data-change="filter-species" aria-label="Filtr podle druhu"><option value="">Všechny druhy</option>${sp.map(s => `<option ${s === filter.species ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>
    <div id="cards">${catalogHtml()}</div>`;
}

function viewTree(id) {
  const t = tree(id);
  if (!t) return `<a class="back" href="#sbirka">← Moje sbírka</a><div class="blank"><strong>Tato stránka v deníku není.</strong><span>Strom byl nejspíš smazán nebo odkaz neplatí.</span><a class="btn small" href="#sbirka">Zpět do sbírky</a></div>`;
  const photos = [...t.photos].sort((a, b) => b.date.localeCompare(a.date));
  const log = [...t.log].sort((a, b) => b.date.localeCompare(a.date));
  const fact = (k, v) => v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '';
  return `<a class="back" href="#sbirka">← Moje sbírka</a>
    <article class="leaf"><div class="plate">${pic(t, coverPhoto(t), false)}</div>
      <div class="leaf-text"><header><p class="eyebrow">${catNo(t)} · ${esc(t.species || 'Druh neuveden')}</p><h1>${esc(t.name)}</h1></header>
        ${t.style || t.acquired || t.origin || t.pot ? `<dl class="facts">${fact('Styl', t.style)}${fact('Ve sbírce od', t.acquired)}${fact('Původ', t.origin)}${fact('Miska', t.pot)}</dl>` : ''}
        <div class="stack"><h2 class="notes-h">Pěstitelské poznámky</h2>
          ${t.notes ? `<p class="notes">${esc(t.notes)}</p>` : '<p class="muted">Zatím prázdné. Zapište si, co na stromě pozorujete a kam ho chcete vést.</p>'}</div>
        <div class="btns"><button class="btn" data-act="edit-tree" data-id="${t.id}">Upravit údaje a poznámky</button><button class="btn danger" data-act="del-tree" data-id="${t.id}">Smazat strom</button></div></div></article>
    <div class="spread even">
      <section><div class="sec-head"><h2>Úkoly</h2><button class="btn small primary" data-act="new-task" data-tree="${t.id}"><span class="plus">+</span> Přidat úkol</button></div>
        ${taskList(tasksFor(t), 'Nic naplánováno.', 'Úkol přidaný odsud dostane štítek tohoto stromu.')}</section>
      <section><div class="sec-head"><h2>Deník péče</h2><button class="btn small" data-act="new-log" data-id="${t.id}"><span class="plus">+</span> Záznam</button></div>
        ${log.length ? `<ul class="log">${log.map(l => `<li><time datetime="${l.date}">${fmtDate(l.date)}</time><div><div class="kind">${esc(l.type)}</div>${l.note ? `<div class="memo">${esc(l.note)}</div>` : ''}</div>
          <button class="icon-btn" data-act="del-log" data-id="${t.id}" data-log="${l.id}" aria-label="Smazat záznam ${esc(l.type)}" title="Smazat">×</button></li>`).join('')}</ul>`
        : '<div class="blank"><strong>Deník je zatím čistý.</strong><span>Zapisujte přesazení, drátování nebo střih. Splněné úkoly se sem zapisují samy.</span></div>'}</section>
    </div>
    ${photosSection(t)}`;
}
/* Fotografie na stránce stromu: filtr podle období a režim výběru pro porovnání. */
let photoUI = { tree: null, season: '', cmp: false, picks: [] };
const photoList = t => [...t.photos].filter(p => !photoUI.season || seasonOf(p) === photoUI.season).sort((a, b) => b.date.localeCompare(a.date));
function photosSection(t) {
  if (photoUI.tree !== t.id) photoUI = { tree: t.id, season: '', cmp: false, picks: [] };
  const u = photoUI, list = photoList(t), cnt = v => t.photos.filter(p => seasonOf(p) === v).length;
  const chip = (v, label, n) => `<button class="chipbtn" data-act="ph-filter" data-v="${v}" aria-pressed="${u.season === v}" ${n || !v ? '' : 'disabled'}>${label}<span class="num">${n}</span></button>`;
  return `<section id="photos-sec"><div class="sec-head"><h2>Fotografie</h2><span class="btns">
      ${t.photos.length > 1 ? `<button class="btn small ${u.cmp ? 'on' : ''}" data-act="cmp-toggle" aria-pressed="${u.cmp}">Porovnat</button>` : ''}
      <button class="btn small" data-act="pick-photos"><span class="plus">+</span> Přidat fotografie</button></span>
      <input type="file" id="photo-input" accept="image/*" multiple hidden data-change="add-photos" data-id="${t.id}"></div>
    ${t.photos.length ? `<div class="chiprow" role="group" aria-label="Filtr podle období">${chip('', 'Vše', t.photos.length)}${SEASONS.map(([v, l]) => chip(v, l, cnt(v))).join('')}</div>` : ''}
    ${u.cmp ? `<div class="note-strip cmp-bar" role="status"><span>Označte 2 až 4 fotografie, které chcete vidět vedle sebe. Vybráno: <strong>${u.picks.length}</strong></span>
      <span class="btns"><button class="btn small primary" data-act="cmp-open" ${u.picks.length < 2 ? 'disabled' : ''}>Porovnat vybrané</button><button class="btn small quiet" data-act="cmp-toggle">Zrušit</button></span></div>` : ''}
    ${list.length ? `<div class="shots">${list.map(p => { const k = u.picks.indexOf(p.id);
      return `<button class="shot ${k >= 0 ? 'picked' : ''}" data-act="${u.cmp ? 'cmp-pick' : 'open-photo'}" data-id="${t.id}" data-photo="${p.id}" ${u.cmp ? `aria-pressed="${k >= 0}"` : ''} aria-label="${u.cmp ? 'Vybrat k porovnání' : 'Otevřít'} fotografii z ${fmtDate(p.date)}">
        <span class="plate">${pic(t, p)}${k >= 0 ? `<span class="pickno">${k + 1}</span>` : ''}</span><span class="cap">${fmtDate(p.date)} · ${SEASON_NAME[seasonOf(p)]}${p.caption ? ' · ' + esc(p.caption) : ''}</span></button>`; }).join('')}</div>`
    : t.photos.length ? '<div class="blank"><strong>Z tohoto období tu fotografie není.</strong><span>Zvolte jiné období, nebo přidejte další snímek.</span></div>'
    : '<div class="blank"><strong>Zatím bez fotografie.</strong><span>Foťte strom ve stejném světle a ze stejného úhlu, nejlépe proti klidnému pozadí. Za pár let uvidíte jeho vývoj.</span></div>'}</section>`;
}
function repaintPhotos() { const t = tree(photoUI.tree), el = $('#photos-sec'); if (t && el) el.outerHTML = photosSection(t); }

let taskFilter = { status: 'open', cat: '', scope: '' };
function viewTasks() {
  const f = taskFilter, sp = speciesInUse();
  const match = t => (!f.cat || (f.cat === '-' ? !t.category : t.category === f.cat)) &&
    (!f.scope || (f.scope === 'g' ? t.scope.type === 'general' : f.scope[0] === 't' ? t.scope.type === 'tree' && t.scope.value === f.scope.slice(2) : t.scope.type === 'species' && t.scope.value === f.scope.slice(2)));
  const all = state.tasks.filter(match), open = all.filter(t => !t.done).sort(byDeadline);
  const count = { open: open.length, repeat: all.filter(t => !t.done && t.repeat).length, done: all.filter(t => t.done).length };
  const tab = (k, label) => `<button class="tabbtn" data-act="tf-status" data-v="${k}" ${f.status === k ? 'aria-pressed="true"' : 'aria-pressed="false"'}>${label}<span class="num">${count[k]}</span></button>`;
  const group = (title, list) => list.length ? `<section class="tgroup"><h2>${title}<span class="num">${list.length}</span></h2><ul class="entries">${list.map(taskRow).join('')}</ul></section>` : '';
  let body;
  if (f.status === 'done') { const d = all.filter(t => t.done).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || '')); body = group('Splněné', d); }
  else {
    const list = f.status === 'repeat' ? open.filter(t => t.repeat) : open, st = t => dueInfo(t).cls;
    body = group('Po termínu', list.filter(t => st(t) === 'is-late')) + group('Blíží se', list.filter(t => st(t) === 'is-soon')) +
      group('Později', list.filter(t => !st(t) && t.due)) + group('Bez termínu', list.filter(t => !t.due));
  }
  const filtered = f.cat || f.scope;
  return `<header class="page-head"><div><p class="eyebrow">Diář</p><h1>Úkoly</h1></div><button class="btn primary" data-act="new-task"><span class="plus">+</span> Přidat úkol</button></header>
    ${cloud.user && !cloud.extra ? '<div class="note-strip warn" role="alert"><span>Kategorie a opakování se zatím neukládají na server, databáze čeká na aktualizaci. Do té doby vydrží jen do obnovení stránky.</span></div>' : ''}
    <div class="tfilters"><div class="tabrow" role="group" aria-label="Stav úkolů">${tab('open', 'Otevřené')}${tab('repeat', 'Opakované')}${tab('done', 'Splněné')}</div>
      <select id="tf-cat" data-change="tf-cat" aria-label="Filtr podle kategorie"><option value="">Všechny kategorie</option>${CATEGORIES.map(c => `<option ${f.cat === c ? 'selected' : ''}>${c}</option>`).join('')}<option value="-" ${f.cat === '-' ? 'selected' : ''}>Bez kategorie</option></select>
      <select id="tf-scope" data-change="tf-scope" aria-label="Filtr podle štítku"><option value="">Všechny štítky</option><option value="g" ${f.scope === 'g' ? 'selected' : ''}>Obecné úkoly</option>
        ${state.trees.length ? `<optgroup label="Strom">${state.trees.map(t => `<option value="t:${t.id}" ${f.scope === 't:' + t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</optgroup>
        <optgroup label="Druh">${sp.map(s => `<option value="s:${esc(s)}" ${f.scope === 's:' + s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</optgroup>` : ''}</select></div>
    ${body || `<div class="blank"><strong>${filtered ? 'Filtru neodpovídá žádný úkol.' : f.status === 'done' ? 'Zatím nic splněného.' : f.status === 'repeat' ? 'Žádný opakovaný úkol.' : 'Diář je prázdný.'}</strong>
      <span>${filtered ? 'Zkuste jinou kategorii nebo štítek.' : f.status === 'repeat' ? 'Opakování nastavíte při zadání úkolu, třeba hnojení každých 14 dní nebo přesazení jednou za rok.' : 'Úkol přidáte tlačítkem nahoře.'}</span>
      ${filtered ? '<button class="btn small" data-act="tf-reset">Zrušit filtry</button>' : ''}</div>`}`;
}

/* ---------- Yamadori: soukromá mapa nálezů ---------- */
/* Klíč Mapy.com je veřejný, smí být v kódu. Funguje jen z domény aplikace (omezení v portálu Mapy.com). Jinde, třeba v náhledu, se použije OpenStreetMap. */
const MAPY_KEY = 'z2f8-kL7x48IWOtZK9AnlXN6Spj6OUrrkpxXXQn2cf4';
const MAPY_OK = ['tom161819.github.io', 'localhost'].includes(location.hostname);
const LAYERS = [['outdoor', 'Turistická'], ['basic', 'Základní'], ['aerial', 'Letecká']];
const FIND_STATUS = [['seen', 'Vyhlédnuto'], ['prep', 'Připravuji'], ['dug', 'Vyzvednuto'], ['gone', 'Zrušeno']];
const FIND_NAME = Object.fromEntries(FIND_STATUS);
const PERMISSION = [['', 'Nezjišťováno'], ['asked', 'Požádáno, čekám na odpověď'], ['yes', 'Vlastník souhlasí'], ['no', 'Vlastník nesouhlasí']];
const PERM_NAME = Object.fromEntries(PERMISSION);
/* Stav nálezu se pozná i bez barvy: kroužek, půlka, fajfka, křížek. */
const GLYPH = {
  seen: '<circle cx="12" cy="12" r="4.200" fill="none" stroke="currentColor" stroke-width="2.200"/>',
  prep: '<circle cx="12" cy="12" r="4.800" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.200a4.800 4.800 0 0 1 0 9.600z" fill="currentColor"/>',
  dug: '<path d="M7.600 12.400l3 3 5.800-6.800" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>',
  gone: '<path d="M8.600 8.600l6.800 6.800M15.400 8.600l-6.800 6.800" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>',
};
const stIcon = s => `<svg class="st-ico st-${s}" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="10.800" fill="var(--card)" stroke="currentColor" stroke-width="1.600"/>${GLYPH[s]}</svg>`;
const coordText = f => `${Math.abs(f.lat).toFixed(5)} ${f.lat >= 0 ? 'N' : 'S'} · ${Math.abs(f.lng).toFixed(5)} ${f.lng >= 0 ? 'E' : 'W'}`;
const findById = id => state.finds.find(f => f.id === id);
const findCover = f => [...f.photos].sort((a, b) => b.date.localeCompare(a.date))[0] || null;
const savedGet = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
const savedSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* jen pohodlí */ } };

let yam = { map: null, el: null, base: null, pins: null, me: null, markers: new Map(), mode: '', moveId: null, sel: null, status: '', layer: savedGet('bonsai-map-layer', 'outdoor') };

function viewYamadori() {
  const fs = state.finds, count = s => fs.filter(f => f.status === s).length;
  const noDb = !!cloud.user && !cloud.finds;
  const list = fs.filter(f => !yam.status || f.status === yam.status)
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || a.name.localeCompare(b.name, 'cs'));
  const chip = (v, label, n) => `<button class="chipbtn" data-act="find-filter" data-v="${v}" aria-pressed="${yam.status === v}" ${n || v === yam.status ? '' : 'disabled'}>${v ? stIcon(v) : ''}${label} <span class="num">${n}</span></button>`;
  return `<header class="page-head"><div><p class="eyebrow">Terénní zápisník · body vidíte jen vy</p><h1>Yamadori</h1></div>
      <div class="btns"><button class="btn primary" data-act="find-add" ${noDb ? 'disabled' : ''}><span class="plus">+</span> Přidat nález</button>
        <button class="btn" data-act="find-here" ${noDb ? 'disabled' : ''}>${ICON.locate}Na mé poloze</button>
        <button class="btn" data-act="find-coords" ${noDb ? 'disabled' : ''}>${ICON.coords}Zadat souřadnice</button></div></header>
    ${noDb ? '<div class="note-strip warn"><span>Nálezy zatím nejde ukládat: v databázi chybí tabulka. Spusťte jednou v Supabase skript <code>supabase/004_finds.sql</code> a stránku obnovte.</span></div>' : ''}
    <div class="yama">
      <div class="map-col">
        ${MAPY_OK ? `<div class="tabrow map-layers" role="group" aria-label="Podklad mapy">${LAYERS.map(([v, l]) => `<button class="tabbtn" data-act="map-layer" data-v="${v}" aria-pressed="${yam.layer === v}">${l}</button>`).join('')}</div>` : ''}
        <div class="map-wrap ${yam.mode ? 'picking' : ''}"><div id="mapslot" class="mapslot"></div>
          <div class="map-hint" id="map-hint" role="status" ${yam.mode ? '' : 'hidden'}><span id="map-hint-text">${hintText()}</span><button class="btn small" data-act="find-mode-off">Zrušit</button></div></div>
      </div>
      <aside class="find-col" aria-label="Seznam nálezů">
        <div class="sec-head"><h2>Nálezy</h2><span class="side">${fs.length} ${plural(fs.length, 'bod', 'body', 'bodů')}</span></div>
        ${fs.length ? `<div class="chips">${chip('', 'Vše', fs.length)}${FIND_STATUS.map(([v, l]) => chip(v, l, count(v))).join('')}</div>` : ''}
        ${list.length ? `<ul class="flist">${list.map(findRow).join('')}</ul>`
          : `<div class="blank"><strong>Zatím žádný nález.</strong><span>Klepněte na Přidat nález a pak do mapy na místo, kde strom roste. V terénu použijte Na mé poloze.</span></div>`}
      </aside>
    </div>`;
}
function findRow(f) {
  const c = findCover(f);
  return `<li><button class="frow ${yam.sel === f.id ? 'on' : ''}" data-act="find-pick" data-id="${f.id}">${stIcon(f.status)}
    <span class="fr-txt"><strong>${esc(f.name)}</strong><span>${esc(f.species || 'Druh neurčen')}</span><span class="fr-meta">${FIND_NAME[f.status]}${f.date ? ' · ' + fmtDate(f.date) : ''}</span></span>
    ${c && c.data ? `<img src="${esc(c.data)}" alt="" loading="lazy">` : ''}</button></li>`;
}
const hintText = () => yam.mode === 'move' ? `Klepněte do mapy na nové místo bodu „${esc((findById(yam.moveId) || {}).name || '')}“.` : 'Klepněte do mapy na místo, kde strom roste.';
function setMode(mode, id = null) {
  yam.mode = mode; yam.moveId = id;
  const w = $('.map-wrap'), h = $('#map-hint');
  if (w) w.classList.toggle('picking', !!mode);
  if (h) { h.hidden = !mode; $('#map-hint-text').innerHTML = hintText(); }
}

function baseLayer(id) {
  if (!MAPY_OK) return L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' });
  const hi = window.devicePixelRatio > 1 && id !== 'aerial';
  return L.tileLayer(`https://api.mapy.com/v1/maptiles/${id}/${hi ? '256@2x' : '256'}/{z}/{x}/{y}?apikey=${MAPY_KEY}`, {
    minZoom: 0, maxZoom: 19, attribution: '<a href="https://api.mapy.com/copyright" target="_blank" rel="noopener">&copy; Seznam.cz a.s. a další</a>' });
}
function setLayer(id) {
  if (MAPY_OK && !LAYERS.some(l => l[0] === id)) id = 'outdoor';
  if (yam.base) yam.map.removeLayer(yam.base);
  yam.layer = id; yam.base = baseLayer(id).addTo(yam.map); savedSet('bonsai-map-layer', id);
  document.querySelectorAll('[data-act="map-layer"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === id)));
}
function pinIcon(s, sel) {
  const w = sel ? 38 : 30, h = sel ? 50 : 40;
  return L.divIcon({ className: `pin st-${s}${sel ? ' sel' : ''}`, iconSize: [w, h], iconAnchor: [w / 2, h], popupAnchor: [0, -h + 4],
    html: `<svg viewBox="0 0 32 42" width="${w}" height="${h}" aria-hidden="true"><path d="M16 40.500S3.500 25.500 3.500 15.500a12.500 12.500 0 0 1 25 0C28.500 25.500 16 40.500 16 40.500z" fill="currentColor" stroke="var(--card)" stroke-width="2"/><circle cx="16" cy="15.500" r="8.600" fill="var(--card)"/><g transform="translate(4 3.500)">${GLYPH[s]}</g></svg>` });
}
function popupHtml(f) {
  const c = findCover(f);
  return `<div class="fpop">${c && c.data ? `<img src="${esc(c.data)}" alt="">` : ''}<p class="fp-st">${stIcon(f.status)}${FIND_NAME[f.status]}</p>
    <strong>${esc(f.name)}</strong><span>${esc(f.species || 'Druh neurčen')}</span><button class="btn small primary" data-act="find-open" data-id="${f.id}">Otevřít kartu</button></div>`;
}
function mountMap() {
  const slot = $('#mapslot'); if (!slot) return;
  if (!window.L) { slot.innerHTML = '<div class="blank map-off"><strong>Mapu se nepodařilo načíst.</strong><span>Zkontrolujte připojení k internetu a stránku obnovte. Seznam nálezů funguje i bez mapy.</span></div>'; return; }
  if (yam.map) { slot.append(yam.el); yam.map.invalidateSize(); return drawPins(); }
  yam.el = document.createElement('div'); yam.el.className = 'ymap'; slot.append(yam.el);
  yam.map = L.map(yam.el, { worldCopyJump: true });
  yam.map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
  if (MAPY_OK) {
    const logo = L.control({ position: 'bottomleft' });
    logo.onAdd = () => { const a = L.DomUtil.create('a', 'mapy-logo'); a.href = 'https://mapy.com/'; a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = '<img src="https://api.mapy.com/img/api/logo.svg" alt="Mapy.com">'; L.DomEvent.disableClickPropagation(a); return a; };
    logo.addTo(yam.map);
  }
  yam.pins = L.layerGroup().addTo(yam.map);
  setLayer(yam.layer);
  let v = null; try { v = JSON.parse(savedGet('bonsai-map-view', 'null')); } catch (e) { v = null; }
  if (state.finds.length && !v) yam.map.fitBounds(L.latLngBounds(state.finds.map(f => [f.lat, f.lng])).pad(.3), { maxZoom: 13 });
  else if (v && Number.isFinite(v.lat)) yam.map.setView([v.lat, v.lng], v.z);
  else yam.map.setView([49.8, 15.5], 7);
  yam.map.on('moveend', () => { const c = yam.map.getCenter(); savedSet('bonsai-map-view', JSON.stringify({ lat: c.lat, lng: c.lng, z: yam.map.getZoom() })); });
  yam.map.on('click', e => mapClick(e.latlng));
  drawPins();
}
function drawPins() {
  yam.pins.clearLayers(); yam.markers.clear();
  for (const f of state.finds) {
    if (yam.status && f.status !== yam.status) continue;
    const m = L.marker([f.lat, f.lng], { icon: pinIcon(f.status, f.id === yam.sel), title: f.name, alt: `${f.name}, ${FIND_NAME[f.status]}`, zIndexOffset: f.id === yam.sel ? 1000 : 0, riseOnHover: true });
    m.bindPopup(() => popupHtml(f), { autoPanPadding: [24, 24], maxWidth: 240 });
    m.on('click', () => markSel(f.id));
    m.addTo(yam.pins); yam.markers.set(f.id, m);
  }
}
function markSel(id) {
  const prev = yam.sel; yam.sel = id;
  for (const k of [prev, id]) {
    const m = k && yam.markers.get(k), f = k && findById(k);
    if (m && f) { m.setIcon(pinIcon(f.status, k === id)); m.setZIndexOffset(k === id ? 1000 : 0); }
  }
  document.querySelectorAll('.frow').forEach(b => b.classList.toggle('on', b.dataset.id === id));
}
function focusFind(id) {
  const f = findById(id), m = yam.markers.get(id); if (!f) return;
  markSel(id);
  if (!yam.map || !m) return findCard(f);
  if (matchMedia('(max-width: 900px)').matches) $('.map-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
  yam.map.once('moveend', () => m.openPopup());
  yam.map.flyTo([f.lat, f.lng], Math.max(yam.map.getZoom(), 15), { duration: .8 });
}
function mapClick(ll) {
  if (!yam.mode) return;
  const lat = +ll.lat.toFixed(6), lng = +L.Util.wrapNum(ll.lng, [-180, 180], true).toFixed(6);
  if (yam.mode === 'move') {
    const f = findById(yam.moveId); setMode('');
    if (f) { f.lat = lat; f.lng = lng; yam.sel = f.id; commit('Bod nálezu přesunut'); }
    return;
  }
  setMode(''); findDialog(null, { lat, lng });
}
function showMe(lat, lng, acc) {
  if (!yam.map) return;
  if (yam.me) yam.map.removeLayer(yam.me);
  yam.me = L.layerGroup([L.circle([lat, lng], { radius: acc, color: '#2B6FD6', weight: 1, fillOpacity: .12, interactive: false }), L.circleMarker([lat, lng], { radius: 7, color: '#fff', weight: 2.500, fillColor: '#2B6FD6', fillOpacity: 1, interactive: false })]).addTo(yam.map);
  yam.map.setView([lat, lng], Math.max(yam.map.getZoom(), 16));
}

/* Souřadnice vložené textem: 49.5632, 15.9412 · 49,5632 15,9412 · 49.5632N 15.9412E · N 49°33.787' E 15°56.472'
   · 49°33'47.5"N 15°56'28.3"E · odkazy z Google Map (@49.5,15.9 nebo q=49.5,15.9) a Mapy.com (x=15.9&y=49.5). */
function parseCoords(input) {
  let s = String(input || '').trim();
  if (!s) return null;
  if (/^https?:/i.test(s)) {
    const g = s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || s.match(/[?&](?:q|query|ll|destination|center)=(-?\d+(?:\.\d+)?)(?:,|%2C)\s*(-?\d+(?:\.\d+)?)/i);
    const x = s.match(/[?&]x=(-?\d+(?:\.\d+)?)/), y = s.match(/[?&]y=(-?\d+(?:\.\d+)?)/);
    if (/[?&]center=/i.test(s) && g) s = g[2] + ', ' + g[1]; // Mapy.com: center=délka,šířka
    else if (g) s = g[1] + ', ' + g[2];
    else if (x && y) s = y[1] + ', ' + x[1];
    else return null;
  }
  s = s.toUpperCase().replace(/(\d),(\d)/g, '$1.$2');
  const tok = s.match(/[NSEW]|-?\d+(?:\.\d+)?/g); if (!tok) return null;
  const nums = tok.filter(t => !/[NSEW]/.test(t)), letters = tok.filter(t => /[NSEW]/.test(t));
  let groups = [];
  if (letters.length === 2) {
    const prefix = /[NSEW]/.test(tok[0]); let cur = null;
    for (const t of tok) {
      if (/[NSEW]/.test(t)) { if (prefix) { cur = { h: t, n: [] }; groups.push(cur); } else { groups.push({ h: t, n: cur || [] }); cur = null; } }
      else if (prefix) { if (!cur) return null; cur.n.push(t); } else (cur = cur || []).push(t);
    }
  } else if (!letters.length && [2, 4, 6].includes(nums.length)) {
    const k = nums.length / 2; groups = [{ h: '', n: nums.slice(0, k) }, { h: '', n: nums.slice(k) }];
  } else return null;
  if (groups.length !== 2 || groups.some(g => !g.n.length || g.n.length > 3)) return null;
  const val = g => {
    const [d, m = 0, sec = 0] = g.n.map(Number);
    if (m < 0 || m >= 60 || sec < 0 || sec >= 60 || (g.n.length > 1 && !Number.isInteger(Math.abs(d)))) return NaN;
    const v = Math.abs(d) + m / 60 + sec / 3600;
    return (String(g.n[0]).startsWith('-') || g.h === 'S' || g.h === 'W') ? -v : v;
  };
  let [a, b] = groups;
  if (a.h && b.h) { if ('EW'.includes(a.h) && 'NS'.includes(b.h)) [a, b] = [b, a]; else if (!('NS'.includes(a.h) && 'EW'.includes(b.h))) return null; }
  const lat = val(a), lng = val(b);
  if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) return null;
  return { lat: +lat.toFixed(6), lng: +lng.toFixed(6) };
}
function coordsDialog() {
  openDialog(`<form class="dlg" novalidate>${head('Zadat souřadnice')}
    <p class="help">Vložte souřadnice z GPS, z Mapy.com nebo Google Map. Funguje desetinný zápis i stupně, minuty a vteřiny, případně celý odkaz z Google Map.</p>
    ${F('cd-text', 'Souřadnice', '<input type="text" id="cd-text" autocomplete="off" spellcheck="false" placeholder="např. 49.5632N, 15.9412E">')}
    <p class="cd-prev" id="cd-prev" aria-live="polite"></p>
    <ul class="cd-ex"><li>49.5632, 15.9412</li><li>49.5632N, 15.9412E</li><li>N 49°33.792' E 15°56.472'</li><li>49°33'47.5"N 15°56'28.3"E</li></ul>
    <div class="dlg-foot"><button type="button" class="btn quiet" data-act="close">Zrušit</button><button class="btn primary">Pokračovat k nálezu</button></div></form>`, {
    onSubmit() {
      const c = parseCoords($('#cd-text').value);
      if (!c) return fail('cd-text', $('#cd-text').value.trim() ? 'Tento zápis neumím přečíst. Zkuste tvar 49.5632, 15.9412 (šířka, délka).' : 'Vložte souřadnice nálezu.');
      closeDialog();
      if (yam.map) yam.map.setView([c.lat, c.lng], Math.max(yam.map.getZoom(), 15));
      findDialog(null, c);
    },
  });
  $('#cd-text').focus();
}
function findDialog(f, at) {
  const v = f || { name: '', species: '', status: 'seen', date: iso(today()), trunk: '', permission: '', pickup: '', notes: '', lat: at.lat, lng: at.lng };
  const tx = (id, label, val, extra = '') => F('fd-' + id, label, `<input type="text" id="fd-${id}" maxlength="80" value="${esc(val)}" autocomplete="off" ${extra}>`);
  const sel = (id, label, list, cur) => F('fd-' + id, label, `<select id="fd-${id}">${list.map(([k, l]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${l}</option>`).join('')}</select>`);
  openDialog(`<form class="dlg" novalidate>${head(f ? 'Upravit nález' : 'Nový nález')}
    <div class="row2">${tx('name', 'Název', v.name, 'placeholder="např. Borovice na skalní hraně"')}${tx('species', 'Druh', v.species, 'list="fd-species-list" placeholder="např. Borovice lesní"')}</div>
    <datalist id="fd-species-list">${[...new Set([...speciesInUse(), ...SPECIES])].map(s => `<option value="${esc(s)}">`).join('')}</datalist>
    <div class="row2">${sel('status', 'Stav', FIND_STATUS, v.status)}${F('fd-date', 'Datum nálezu', `<input type="date" id="fd-date" value="${esc(v.date)}">`)}</div>
    <div class="row2">${tx('trunk', 'Kmen', v.trunk, 'placeholder="např. průměr 8 cm, výška 60 cm"')}${tx('pickup', 'Plánované vyzvednutí', v.pickup, 'placeholder="např. jaro 2027"')}</div>
    ${sel('perm', 'Souhlas vlastníka pozemku', PERMISSION, v.permission)}
    <fieldset class="coords"><legend>Poloha</legend><div class="row2">${F('fd-lat', 'Zeměpisná šířka', `<input type="number" id="fd-lat" step="any" inputmode="decimal" value="${v.lat}">`)}${F('fd-lng', 'Zeměpisná délka', `<input type="number" id="fd-lng" step="any" inputmode="decimal" value="${v.lng}">`)}</div>
      ${at && at.acc ? `<p class="help">Poloha z telefonu, přesnost asi ${at.acc} m. Bod jde později přesunout na kartě nálezu.</p>` : ''}</fieldset>
    ${f ? '' : F('fd-photos', 'Fotografie (nepovinné)', '<input type="file" id="fd-photos" accept="image/*" multiple>')}
    ${F('fd-notes', 'Poznámky z terénu', `<textarea id="fd-notes" maxlength="2000" placeholder="přístup, terén, kořeny, co udělat před vyzvednutím">${esc(v.notes)}</textarea>`)}
    <div class="dlg-foot">${f ? `<button type="button" class="btn danger left" data-act="find-del" data-id="${f.id}">Smazat nález</button>` : ''}
      <button type="button" class="btn quiet" data-act="${f ? 'find-open' : 'close'}" ${f ? `data-id="${f.id}"` : ''}>Zrušit</button><button class="btn primary">${f ? 'Uložit nález' : 'Přidat na mapu'}</button></div></form>`, {
    async onSubmit() {
      const g = id => $('#fd-' + id).value.trim();
      const data = { name: g('name'), species: g('species'), status: g('status'), date: g('date'), trunk: g('trunk'), pickup: g('pickup'), permission: g('perm'), notes: g('notes'), lat: Number(g('lat')), lng: Number(g('lng')) };
      if (!data.name) return fail('fd-name', 'Dejte nálezu název, podle kterého ho na mapě poznáte.');
      if (!g('lat') || !(data.lat >= -90 && data.lat <= 90)) return fail('fd-lat', 'Zeměpisná šířka musí být číslo od -90 do 90.');
      if (!g('lng') || !(data.lng >= -180 && data.lng <= 180)) return fail('fd-lng', 'Zeměpisná délka musí být číslo od -180 do 180.');
      data.lat = +data.lat.toFixed(6); data.lng = +data.lng.toFixed(6);
      if (f) { Object.assign(f, data); yam.sel = f.id; commit('Nález uložen'); return findCard(f); }
      const nf = { id: uid(), treeId: null, photos: [], ...data }, files = [...$('#fd-photos').files];
      for (const file of files) {
        try { nf.photos.push({ id: uid(), data: await fileToDataURL(file), date: data.date || iso(today()), caption: '' }); }
        catch (e) { return fail('fd-photos', 'Některý soubor se nepodařilo načíst jako obrázek. Zkuste JPG nebo PNG.'); }
      }
      closeDialog(); state.finds.push(nf); yam.sel = nf.id;
      if (yam.status && yam.status !== nf.status) yam.status = '';
      commit('Nález přidán na mapu');
      const m = yam.markers.get(nf.id); if (m) m.openPopup();
    },
  });
}
function findCard(f) {
  const ph = [...f.photos].sort((a, b) => b.date.localeCompare(a.date));
  const fact = (k, val) => val ? `<div><dt>${k}</dt><dd>${val}</dd></div>` : '';
  const mapy = `https://mapy.com/fnc/v1/route?mapset=outdoor&end=${f.lng},${f.lat}&routeType=car_fast`;
  const gmaps = `https://www.google.com/maps/dir/?api=1&destination=${f.lat},${f.lng}`;
  openDialog(`<div class="dlg fcard">${head(esc(f.name))}
    <p class="fc-meta">${stIcon(f.status)}<span>${FIND_NAME[f.status]}</span><span class="muted">· ${esc(f.species || 'Druh neurčen')}</span></p>
    <div class="fc-photos">${ph.map(p => `<button class="fc-ph" data-act="find-photo" data-id="${f.id}" data-photo="${p.id}" aria-label="Fotografie z ${fmtDate(p.date)}"><img src="${esc(p.data)}" alt="" loading="lazy"></button>`).join('')}
      <button class="fc-add" data-act="find-pick-photos"><span class="plus">+</span>Přidat fotky</button>
      <input type="file" id="find-photo-input" accept="image/*" multiple hidden data-change="find-add-photos" data-id="${f.id}"></div>
    <dl class="facts">${fact('Nalezeno', f.date && fmtDate(f.date))}${fact('Poloha', `<span class="num">${coordText(f)}</span>`)}${fact('Kmen', esc(f.trunk))}
      ${fact('Vlastník', PERM_NAME[f.permission || ''])}${fact('Vyzvednutí', esc(f.pickup))}</dl>
    ${f.notes ? `<p class="notes">${esc(f.notes)}</p>` : ''}
    <div class="fc-nav"><span class="eyebrow">Navigovat</span><a class="btn small" href="${mapy}" target="_blank" rel="noopener">Mapy.com</a><a class="btn small" href="${gmaps}" target="_blank" rel="noopener">Google Mapy</a></div>
    <div class="dlg-foot"><button class="btn quiet left" data-act="find-show" data-id="${f.id}">Ukázat na mapě</button><button class="btn quiet" data-act="find-move" data-id="${f.id}">Přesunout bod</button>
      <button class="btn primary" data-act="find-edit" data-id="${f.id}">Upravit</button></div></div>`, { wide: true });
}
function findPhotoDialog(f, pid) {
  const p = f.photos.find(x => x.id === pid); if (!p) return findCard(f);
  openDialog(`<div class="dlg">${head(esc(f.name))}<img class="fph-big" src="${esc(p.data)}" alt="Fotografie nálezu ${esc(f.name)} z ${fmtDate(p.date)}">
    <p class="muted">${fmtDate(p.date)}${p.caption ? ' · ' + esc(p.caption) : ''}</p>
    <div class="dlg-foot"><button class="btn danger left" data-act="find-del-photo" data-id="${f.id}" data-photo="${p.id}">Smazat fotku</button><button class="btn primary" data-act="find-open" data-id="${f.id}">Zpět na kartu</button></div></div>`, { wide: true });
}

/* ---------- Dialogy ---------- */
const dlg = () => $('#dlg');
function openDialog(html, { wide = false, cls = '', onSubmit } = {}) {
  const d = dlg(); d.className = cls || (wide ? 'wide' : ''); d.innerHTML = html; d._submit = onSubmit;
  if (!d.open) d.showModal();
}
function closeDialog() { const d = dlg(); if (d.open) d.close(); d.innerHTML = ''; viewer = null; pendingPhotos = null; }
const head = title => `<div class="dlg-head"><h2>${title}</h2><button type="button" class="icon-btn" data-act="close" aria-label="Zavřít">×</button></div>`;
function confirmBox(title, text, yesLabel, onYes) {
  openDialog(`<form class="dlg" novalidate>${head(title)}<p>${text}</p><div class="dlg-foot"><button type="button" class="btn quiet" data-act="close">Ponechat</button><button class="btn primary">${yesLabel}</button></div></form>`,
    { onSubmit: () => { closeDialog(); onYes(); } });
}
let toastTimer;
function toast(msg, bad) { const el = $('#toast'); el.textContent = msg; el.className = bad ? 'bad' : ''; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, bad ? 4500 : 2200); }
const opts = (list, sel) => list.map(x => `<option ${x === sel ? 'selected' : ''}>${esc(x)}</option>`).join('');
const F = (id, label, control) => `<div class="field"><label for="${id}">${label}</label>${control}<p class="err" id="e-${id}" role="alert" hidden></p></div>`;
function fail(id, msg) { const el = $('#' + id), e = $('#e-' + id); el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'e-' + id); e.textContent = msg; e.hidden = false; el.focus(); }
function clearErr(el) { if (el.getAttribute('aria-invalid')) { el.removeAttribute('aria-invalid'); const e = $('#e-' + el.id); if (e) e.hidden = true; } }

function taskDialog(task, presetTree) {
  const t = task || { title: '', due: '', scope: presetTree ? { type: 'tree', value: presetTree } : { type: 'general' }, note: '', category: taskFilter.cat && taskFilter.cat !== '-' && route().view === 'ukoly' ? taskFilter.cat : '', repeat: '' };
  const prec = task ? (!t.due ? 'none' : t.due.length === 7 ? 'month' : 'day') : (presetTree ? 'month' : 'day');
  const n = today(), [my, mm] = t.due && t.due.length === 7 ? t.due.split('-').map(Number) : [n.getFullYear(), n.getMonth() + 1];
  const sp = speciesInUse(), noTrees = !state.trees.length;
  openDialog(`<form class="dlg" novalidate>${head(task ? 'Upravit úkol' : 'Nový úkol')}
    ${F('tk-title', 'Co je potřeba udělat', `<input type="text" id="tk-title" maxlength="120" list="tk-hints" value="${esc(t.title)}" placeholder="např. Přesadit" autocomplete="off">`)}
    <datalist id="tk-hints">${TASK_HINTS.map(h => `<option value="${h}">`).join('')}</datalist>
    <fieldset class="field"><legend>Termín</legend><div class="stack"><div class="seg">
      <label><input type="radio" name="prec" id="tk-prec-day" value="day" ${prec === 'day' ? 'checked' : ''}>Konkrétní den</label>
      <label><input type="radio" name="prec" id="tk-prec-month" value="month" ${prec === 'month' ? 'checked' : ''}>Celý měsíc</label>
      <label><input type="radio" name="prec" id="tk-prec-none" value="none" ${prec === 'none' ? 'checked' : ''}>Bez termínu</label></div>
      <input type="date" id="tk-date" aria-label="Datum" value="${t.due.length === 10 ? t.due : iso(n)}" ${prec === 'day' ? '' : 'hidden'}><p class="err" id="e-tk-date" role="alert" hidden></p>
      <div class="row2" id="tk-monthrow" ${prec === 'month' ? '' : 'hidden'}><select id="tk-month" aria-label="Měsíc">${MONTHS.map((m, i) => `<option value="${i + 1}" ${i + 1 === mm ? 'selected' : ''}>${m}</option>`).join('')}</select>
        <input type="number" id="tk-year" aria-label="Rok" inputmode="numeric" value="${my}"></div><p class="err" id="e-tk-year" role="alert" hidden></p></div></fieldset>
    <fieldset class="field"><legend>Štítek: čeho se úkol týká</legend><div class="stack">
      <select id="tk-scope" aria-label="Typ štítku"><option value="general" ${t.scope.type === 'general' ? 'selected' : ''}>Obecný úkol</option>
        <option value="tree" ${t.scope.type === 'tree' ? 'selected' : ''} ${noTrees ? 'disabled' : ''}>Konkrétní strom</option>
        <option value="species" ${t.scope.type === 'species' ? 'selected' : ''} ${noTrees ? 'disabled' : ''}>Všechny stromy jednoho druhu</option></select>
      <select id="tk-tree" aria-label="Strom" ${t.scope.type === 'tree' ? '' : 'hidden'}>${state.trees.map(x => `<option value="${x.id}" ${x.id === t.scope.value ? 'selected' : ''}>${esc(x.name)} (${esc(x.species)})</option>`).join('')}</select>
      <select id="tk-species" aria-label="Druh" ${t.scope.type === 'species' ? '' : 'hidden'}>${opts(sp, t.scope.value)}</select>
      ${noTrees ? '<p class="help">Štítek stromu nebo druhu půjde zvolit, jakmile bude ve sbírce první strom.</p>' : ''}</div></fieldset>
    <div class="row2">${F('tk-cat', 'Kategorie', `<select id="tk-cat"><option value="">Bez kategorie</option>${opts(CATEGORIES, t.category)}</select>`)}
      ${F('tk-repeat', 'Opakování', `<select id="tk-repeat">${REPEATS.map(([v, l]) => `<option value="${v}" ${v === (t.repeat || '') ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}</div>
    <p class="help" id="tk-repeat-help" ${t.repeat ? '' : 'hidden'}>Po odškrtnutí se úkol sám založí znovu s dalším termínem.</p>
    ${F('tk-note', 'Poznámka (nepovinná)', `<input type="text" id="tk-note" maxlength="200" value="${esc(t.note)}">`)}
    <div class="dlg-foot">${task ? `<button type="button" class="btn danger left" data-act="del-task" data-id="${task.id}">Smazat úkol</button>` : ''}
      <button type="button" class="btn quiet" data-act="close">Zrušit</button><button class="btn primary">${task ? 'Uložit úkol' : 'Přidat úkol'}</button></div></form>`, {
    onSubmit() {
      const p = $('input[name="prec"]:checked', dlg()).value, sc = $('#tk-scope').value, title = $('#tk-title').value.trim(), yr = Number($('#tk-year').value);
      if (!title) return fail('tk-title', 'Napište, co je potřeba udělat.');
      if (p === 'day' && !$('#tk-date').value) return fail('tk-date', 'Vyberte den, nebo zvolte termín na celý měsíc.');
      if (p === 'month' && !(yr >= 2000 && yr <= 2100)) return fail('tk-year', 'Zadejte rok mezi 2000 a 2100.');
      const due = p === 'day' ? $('#tk-date').value : p === 'month' ? `${yr}-${pad($('#tk-month').value)}` : '';
      const data = { title, due, note: $('#tk-note').value.trim(), category: $('#tk-cat').value, repeat: $('#tk-repeat').value,
        scope: sc === 'tree' ? { type: 'tree', value: $('#tk-tree').value } : sc === 'species' ? { type: 'species', value: $('#tk-species').value } : { type: 'general' } };
      if (task) Object.assign(task, data); else state.tasks.push({ id: uid(), done: false, doneAt: null, logId: null, ...data });
      closeDialog(); commit(task ? 'Úkol uložen' : 'Úkol přidán');
    },
  });
}

function treeDialog(t) {
  const v = t || { name: '', species: '', style: '', acquired: '', origin: '', pot: '', notes: '' };
  const tx = (id, label, val, extra = '') => F('tr-' + id, label, `<input type="text" id="tr-${id}" maxlength="80" value="${esc(val)}" autocomplete="off" ${extra}>`);
  openDialog(`<form class="dlg" novalidate>${head(t ? 'Upravit strom' : 'Nový strom')}
    <div class="row2">${tx('name', 'Název', v.name, 'placeholder="např. Borovice č. 2"')}${tx('species', 'Druh', v.species, 'list="tr-species-list" placeholder="např. Borovice lesní"')}</div>
    <datalist id="tr-species-list">${[...new Set([...speciesInUse(), ...SPECIES])].map(s => `<option value="${esc(s)}">`).join('')}</datalist>
    <div class="row2">${tx('style', 'Styl', v.style, 'list="tr-style-list"')}${F('tr-acquired', 'Ve sbírce od roku', `<input type="number" id="tr-acquired" inputmode="numeric" value="${esc(v.acquired)}">`)}</div>
    <datalist id="tr-style-list">${STYLES.map(s => `<option value="${esc(s)}">`).join('')}</datalist>
    <div class="row2">${tx('origin', 'Původ', v.origin, 'placeholder="yamadori, školka, semenáč"')}${tx('pot', 'Miska', v.pot)}</div>
    ${t ? '' : F('tr-photo', 'Fotografie (nepovinná)', '<input type="file" id="tr-photo" accept="image/*">')}
    ${F('tr-notes', 'Pěstitelské poznámky', `<textarea id="tr-notes" maxlength="2000">${esc(v.notes)}</textarea>`)}
    <div class="dlg-foot"><button type="button" class="btn quiet" data-act="close">Zrušit</button><button class="btn primary">${t ? 'Uložit strom' : 'Přidat strom'}</button></div></form>`, {
    async onSubmit() {
      const g = id => $('#tr-' + id).value.trim(), old = t && t.species;
      const data = { name: g('name'), species: g('species'), style: g('style'), acquired: g('acquired'), origin: g('origin'), pot: g('pot'), notes: g('notes') };
      if (!data.name) return fail('tr-name', 'Dejte stromu název, podle kterého ho poznáte.');
      if (!data.species) return fail('tr-species', 'Doplňte druh. Podle něj fungují druhové štítky úkolů.');
      if (data.acquired && !(data.acquired >= 1900 && data.acquired <= 2100)) return fail('tr-acquired', 'Zadejte rok mezi 1900 a 2100, nebo pole nechte prázdné.');
      if (t) { closeDialog(); Object.assign(t, data); if (old !== data.species) illuCache.delete(t.id + '|' + old); return commit('Strom uložen'); }
      const nt = { id: uid(), photos: [], log: [], coverId: null, ...data }, file = $('#tr-photo').files[0];
      if (file) {
        try { nt.photos.push({ id: uid(), data: await fileToDataURL(file), date: iso(today()), season: seasonFromDate(iso(today())), caption: '' }); }
        catch (e) { return fail('tr-photo', 'Soubor se nepodařilo načíst jako obrázek. Zkuste JPG nebo PNG.'); }
      }
      closeDialog(); state.trees.push(nt); store.save(); toast('Strom přidán do sbírky'); location.hash = 'strom-' + nt.id;
    },
  });
}

function logDialog(t) {
  openDialog(`<form class="dlg" novalidate>${head('Záznam do deníku')}
    <div class="row2">${F('lg-type', 'Co se dělalo', `<select id="lg-type">${opts(LOG_TYPES)}</select>`)}${F('lg-date', 'Kdy', `<input type="date" id="lg-date" value="${iso(today())}">`)}</div>
    ${F('lg-note', 'Poznámka (nepovinná)', '<input type="text" id="lg-note" maxlength="200" placeholder="např. složení substrátu">')}
    <div class="dlg-foot"><button type="button" class="btn quiet" data-act="close">Zrušit</button><button class="btn primary">Zapsat do deníku</button></div></form>`, {
    onSubmit() {
      if (!$('#lg-date').value) return fail('lg-date', 'Vyberte den, kdy jste na stromě pracovali.');
      t.log.push({ id: uid(), type: $('#lg-type').value, date: $('#lg-date').value, note: $('#lg-note').value.trim() }); closeDialog(); commit('Zapsáno do deníku');
    },
  });
}

/* Prohlížeč fotografií: šipky vedle snímku i na klávesnici procházejí právě zobrazený výběr. */
let viewer = null, pendingPhotos = null;
const ARROW = left => `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${left ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
function openViewer(t, photoId) { const ids = photoList(t).map(p => p.id); viewer = { tree: t.id, ids, i: Math.max(0, ids.indexOf(photoId)) }; paintViewer(); }
function paintViewer() {
  const v = viewer, t = tree(v.tree), p = t.photos.find(x => x.id === v.ids[v.i]), many = v.ids.length > 1, fo = p.focus || 'center';
  openDialog(`<form class="dlg light" novalidate>${head(`${esc(t.name)}${many ? `<span class="count">${v.i + 1} / ${v.ids.length}</span>` : ''}`)}
    <div class="stage">${many ? `<button type="button" class="nav prev" data-act="viewer-step" data-dir="-1" aria-label="Předchozí fotografie" title="Předchozí (šipka vlevo)">${ARROW(true)}</button>` : ''}
      <img src="${p.data}" alt="${esc(p.caption || t.name)}">
      ${many ? `<button type="button" class="nav next" data-act="viewer-step" data-dir="1" aria-label="Další fotografie" title="Další (šipka vpravo)">${ARROW(false)}</button>` : ''}</div>
    <div class="row2">${F('ph-caption', 'Popisek', `<input type="text" id="ph-caption" maxlength="80" value="${esc(p.caption)}" placeholder="např. po jarním střihu">`)}
      ${F('ph-date', 'Datum pořízení', `<input type="date" id="ph-date" value="${p.date}">`)}</div>
    <div class="row2">${F('ph-season', 'Období', `<select id="ph-season">${seasonOpts(seasonOf(p))}</select>`)}
      ${F('ph-focus', 'Výřez v katalogu', `<select id="ph-focus"><option value="top" ${fo === 'top' ? 'selected' : ''}>Koruna (horní část snímku)</option><option value="center" ${fo === 'center' ? 'selected' : ''}>Střed snímku</option><option value="bottom" ${fo === 'bottom' ? 'selected' : ''}>Miska a pata kmene (spodní část)</option></select>`)}</div>
    <div class="dlg-foot"><button type="button" class="btn danger left" data-act="del-photo" data-id="${t.id}" data-photo="${p.id}">Smazat fotografii</button>
      <button type="button" class="btn quiet" data-act="set-cover" data-id="${t.id}" data-photo="${p.id}">Nastavit jako titulní</button><button class="btn primary">Uložit</button></div></form>`, {
    wide: true, onSubmit() { if (!applyPhoto(p, true)) return; closeDialog(); commit('Fotografie uložena'); },
  });
  dlg().setAttribute('tabindex', '-1'); dlg().focus();
}
function applyPhoto(p, strict) {
  const d = $('#ph-date').value;
  if (!d) { if (strict) fail('ph-date', 'Doplňte datum pořízení, fotografie se podle něj řadí.'); return false; }
  const before = [p.caption, p.date, seasonOf(p), p.focus || 'center'].join('|');
  p.caption = $('#ph-caption').value.trim(); p.date = d; p.season = $('#ph-season').value; p.focus = $('#ph-focus').value;
  return before !== [p.caption, p.date, p.season, p.focus].join('|') ? 'changed' : 'same';
}
function viewerStep(dir) {
  const v = viewer; if (!v || v.ids.length < 2) return;
  const p = tree(v.tree).photos.find(x => x.id === v.ids[v.i]);
  if (applyPhoto(p, false) === 'changed') { store.save(); render(); }
  v.i = (v.i + dir + v.ids.length) % v.ids.length; paintViewer();
}
function compareDialog(t, ids) {
  const list = ids.map(id => t.photos.find(p => p.id === id)).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date));
  openDialog(`<div class="dlg">${head(`Porovnání<span class="count">${esc(t.name)}</span>`)}
    <div class="cmp-grid n${list.length}">${list.map(p => `<figure><img src="${p.data}" alt="${esc(p.caption || t.name)}"><figcaption><strong>${fmtDate(p.date)}</strong> · ${SEASON_NAME[seasonOf(p)]}${p.caption ? ' · ' + esc(p.caption) : ''}</figcaption></figure>`).join('')}</div>
    <div class="dlg-foot"><span class="help left">Seřazeno od nejstarší po nejnovější.</span><button type="button" class="btn primary" data-act="close">Zavřít</button></div></div>`, { cls: 'full' });
}
/* Vkládání: po výběru souborů se u každé fotografie rovnou nastaví datum pořízení, období a popisek. */
function newPhotosDialog(t) {
  const list = pendingPhotos.items, td = iso(today());
  openDialog(`<form class="dlg" novalidate>${head(list.length > 1 ? 'Nové fotografie' : 'Nová fotografie')}
    <p class="help">Datum je přednastavené na dnešek. U starších snímků ho přepište, období se podle něj upraví samo a jde změnit ručně, třeba u listnáče vyfoceného už bez listí.</p>
    <div class="pp-list">${list.map((ph, i) => `<div class="pp-row"><img src="${ph.data}" alt="Náhled fotografie ${i + 1}">
      <div class="pp-fields"><div class="row2">${F('pp-date-' + i, 'Datum pořízení', `<input type="date" id="pp-date-${i}" value="${td}">`)}${F('pp-season-' + i, 'Období', `<select id="pp-season-${i}">${seasonOpts(seasonFromDate(td))}</select>`)}</div>
        ${F('pp-cap-' + i, 'Popisek (nepovinný)', `<input type="text" id="pp-cap-${i}" maxlength="80" placeholder="např. po jarním střihu">`)}</div></div>`).join('')}</div>
    <div class="dlg-foot">${list.length > 1 ? '<button type="button" class="btn quiet left" data-act="pp-copy">Datum a období první fotky použít u všech</button>' : ''}
      <button type="button" class="btn quiet" data-act="close">Zrušit</button><button class="btn primary">${list.length > 1 ? `Přidat ${list.length} ${plural(list.length, 'fotografii', 'fotografie', 'fotografií')}` : 'Přidat fotografii'}</button></div></form>`, {
    wide: true, onSubmit() {
      for (let i = 0; i < list.length; i++) if (!$('#pp-date-' + i).value) return fail('pp-date-' + i, 'Doplňte datum pořízení, fotografie se podle něj řadí.');
      list.forEach((ph, i) => t.photos.push({ id: uid(), data: ph.data, date: $('#pp-date-' + i).value, season: $('#pp-season-' + i).value, caption: $('#pp-cap-' + i).value.trim() }));
      const n = list.length; closeDialog(); commit(`Přidáno: ${n} ${plural(n, 'fotografie', 'fotografie', 'fotografií')}`);
    },
  });
}

function settingsDialog() {
  const acct = cloud.user;
  openDialog(`<div class="dlg">${head(acct ? 'Účet a záloha' : 'Záloha a data')}
    ${acct ? `<div class="stack"><p class="eyebrow">Přihlášený účet</p><p style="overflow-wrap:anywhere">${esc(acct.email)}</p>
      <div class="btns"><button class="btn" data-act="sign-out">Odhlásit se</button><button class="btn quiet" data-act="change-pass">Změnit heslo</button></div></div>
      <p class="help" style="border-top:1px solid var(--rule);padding-top:18px">Deník se ukládá na server k vašemu účtu a vidíte ho jen vy. Zálohu do souboru si můžete stáhnout kdykoli.</p>`
    : '<p class="help">Deník je uložený jen v tomto prohlížeči. Zálohu si stahujte pravidelně, hlavně před výměnou telefonu nebo počítače.</p>'}
    <div class="btns"><button class="btn" data-act="export">Stáhnout zálohu</button><button class="btn" data-act="pick-import">Obnovit ze zálohy</button>
      <input type="file" id="import-input" accept="application/json,.json" hidden data-change="import"></div>
    <div class="btns" style="border-top:1px solid var(--rule);padding-top:18px">${acct ? '' : '<button class="btn quiet" data-act="load-demo">Načíst ukázková data</button>'}<button class="btn danger" data-act="wipe">Smazat všechna data</button></div></div>`);
}

/* ---------- Účet ---------- */
let pendingLocal = null, gate = { mode: 'in', note: '' };
const SYNC_TEXT = { saving: 'Ukládám…', saved: 'Uloženo', error: 'Neuloženo, zkusit znovu' };
function paintSync() { const el = $('#sync'); if (el) { el.textContent = SYNC_TEXT[cloud.status]; el.className = 'sync ' + cloud.status; el.disabled = cloud.status !== 'error'; } }
function authMsg(e) {
  const m = (e && (e.code || '') + ' ' + (e.message || '')).toLowerCase();
  if (m.includes('invalid login') || m.includes('invalid_credentials')) return 'E-mail nebo heslo nesedí. Zkuste to znovu, nebo si heslo obnovte.';
  if (m.includes('not confirmed')) return 'E-mail ještě není potvrzený. Klikněte na odkaz ve zprávě, kterou jsme vám poslali.';
  if (m.includes('already registered') || m.includes('user_already_exists')) return 'Účet s tímto e-mailem už existuje. Přihlaste se, nebo si obnovte heslo.';
  if (m.includes('rate limit') || m.includes('security purposes')) return 'Příliš mnoho pokusů za sebou. Počkejte chvíli a zkuste to znovu.';
  if (m.includes('weak') || m.includes('at least')) return 'Heslo je příliš slabé. Použijte aspoň 8 znaků.';
  if (m.includes('different from the old') || m.includes('same_password')) return 'Nové heslo musí být jiné než dosavadní.';
  if (m.includes('fetch') || m.includes('network')) return 'Server je nedostupný. Zkontrolujte připojení k internetu a zkuste to znovu.';
  return 'Nepodařilo se to. Zkuste to prosím za chvíli znovu.';
}
function renderGate() {
  const g = gate, title = { in: 'Přihlášení', up: 'Nový účet', reset: 'Obnova hesla' }[g.mode];
  $('#app').innerHTML = `<main class="gate gut"><div class="gate-in">
    <div class="gate-lead">${SEAL}<h1 class="display">${WORDMARK}</h1>
      <p class="summary">Osobní deník pěstitele: sbírka stromů, úkoly podle termínu, fotografie vývoje a poznámky. Svůj deník vidíte jen vy.</p></div>
    <form class="gate-form" id="gate-form" novalidate><h2>${title}</h2>
      ${g.note ? `<p class="gate-note" role="status">${g.note}</p>` : ''}
      ${F('au-email', 'E-mail', `<input type="text" inputmode="email" id="au-email" autocomplete="email" autocapitalize="none" spellcheck="false" value="${esc(g.email || '')}">`)}
      ${g.mode === 'reset' ? '' : F('au-pass', g.mode === 'up' ? 'Heslo (aspoň 8 znaků)' : 'Heslo', `<input type="password" id="au-pass" autocomplete="${g.mode === 'up' ? 'new-password' : 'current-password'}">`)}
      <p class="err" id="e-gate" role="alert" hidden></p>
      <button class="btn primary" id="au-submit">${{ in: 'Přihlásit se', up: 'Založit účet', reset: 'Poslat odkaz pro obnovu' }[g.mode]}</button>
      <div class="gate-links">${g.mode === 'in' ? '<button type="button" data-act="gate-mode" data-mode="up">Založit nový účet</button><button type="button" data-act="gate-mode" data-mode="reset">Zapomenuté heslo</button>'
        : '<button type="button" data-act="gate-mode" data-mode="in">Zpět na přihlášení</button>'}</div></form></div></main>`;
}
async function gateSubmit() {
  const email = $('#au-email').value.trim(), pass = $('#au-pass') ? $('#au-pass').value : '', here = location.origin + location.pathname, auth = cloud.client.auth;
  $('#e-gate').hidden = true;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('au-email', 'Zadejte e-mail ve tvaru jmeno@domena.cz.');
  if (gate.mode === 'in' && !pass) return fail('au-pass', 'Zadejte heslo.');
  if (gate.mode === 'up' && pass.length < 8) return fail('au-pass', 'Heslo musí mít aspoň 8 znaků.');
  const btn = $('#au-submit'); btn.disabled = true; gate.email = email;
  let res;
  try {
    res = gate.mode === 'in' ? await auth.signInWithPassword({ email, password: pass })
      : gate.mode === 'up' ? await auth.signUp({ email, password: pass, options: { emailRedirectTo: here } })
      : await auth.resetPasswordForEmail(email, { redirectTo: here });
  } catch (e) { res = { error: e }; }
  if (res.error) { btn.disabled = false; const el = $('#e-gate'); el.textContent = authMsg(res.error); el.hidden = false; return; }
  if (gate.mode === 'up' && !res.data.session) { gate = { mode: 'in', email, note: 'Účet je založený. Poslali jsme vám e-mail s potvrzovacím odkazem, po kliknutí se můžete přihlásit.' }; renderGate(); }
  if (gate.mode === 'reset') { gate = { mode: 'in', email, note: 'Pokud účet s tímto e-mailem existuje, přišel na něj odkaz pro nastavení nového hesla.' }; renderGate(); }
}
function passwordDialog(title) {
  openDialog(`<form class="dlg" novalidate>${head(title)}${F('np-pass', 'Nové heslo (aspoň 8 znaků)', '<input type="password" id="np-pass" autocomplete="new-password">')}
    <div class="dlg-foot"><button type="button" class="btn quiet" data-act="close">Zrušit</button><button class="btn primary">Uložit heslo</button></div></form>`, {
    async onSubmit() {
      const p = $('#np-pass').value;
      if (p.length < 8) return fail('np-pass', 'Heslo musí mít aspoň 8 znaků.');
      const { error } = await cloud.client.auth.updateUser({ password: p });
      if (error) return fail('np-pass', authMsg(error));
      closeDialog(); toast('Heslo změněno');
    },
  });
}
/* Místní data dostanou při přenosu do účtu nová jedinečná id. */
function reid(s) {
  const map = new Map(), n = id => { if (!map.has(id)) map.set(id, uid()); return map.get(id); };
  const trees = s.trees.map(t => ({ ...t, id: n(t.id), coverId: t.coverId ? n(t.coverId) : null,
    photos: (t.photos || []).filter(p => String(p.data).startsWith('data:')).map(p => ({ ...p, id: n(p.id), path: undefined })),
    log: (t.log || []).map(l => ({ ...l, id: n(l.id) })) }));
  const tasks = s.tasks.map(t => ({ ...t, id: n(t.id), logId: t.logId ? n(t.logId) : null, nextId: t.nextId ? n(t.nextId) : null, scope: t.scope.type === 'tree' ? { type: 'tree', value: n(t.scope.value) } : t.scope }));
  const finds = (s.finds || []).map(f => ({ ...f, id: n(f.id), treeId: null,
    photos: (f.photos || []).filter(p => String(p.data).startsWith('data:')).map(p => ({ ...p, id: n(p.id), path: undefined })) }));
  return { trees, tasks, finds, demo: false };
}
async function enter() {
  $('#app').innerHTML = '<main class="gate gut"><p class="eyebrow" role="status">Otevírám deník…</p></main>';
  try {
    state = await cloud.load();
    const local = await store.load();
    pendingLocal = local && !local.demo && Array.isArray(local.trees) && Array.isArray(local.tasks) && (local.trees.length || local.tasks.length || (local.finds || []).length) && !state.trees.length && !state.tasks.length && !state.finds.length
      && !localSkipped() ? local : null;
    render();
  } catch (e) {
    $('#app').innerHTML = `<main class="gate gut"><div class="blank" role="alert"><strong>Deník se nepodařilo načíst.</strong><span>${authMsg(e)}</span>
      <span class="btns"><button class="btn primary" data-act="reload">Zkusit znovu</button><button class="btn quiet" data-act="sign-out">Odhlásit se</button></span></div></main>`;
  }
}
const localSkipped = () => { try { return localStorage.getItem('bonsai-skip-local') === cloud.user.id; } catch (e) { return false; } };

async function fileToDataURL(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .84);
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- Akce ---------- */
const actions = {
  close: closeDialog,
  'tf-status': el => { taskFilter.status = el.dataset.v; render(); },
  'tf-reset': () => { taskFilter.cat = ''; taskFilter.scope = ''; render(); },
  'season-shift': el => seasonShift(Number(el.dataset.dir)),
  'season-today': () => { seasonOff = 0; const el = $('.season'); if (el) el.outerHTML = seasonHtml(); },
  'gate-mode': el => { gate = { mode: el.dataset.mode, email: $('#au-email') ? $('#au-email').value.trim() : '', note: '' }; renderGate(); },
  'sign-out': async () => { closeDialog(); await cloud.client.auth.signOut(); },
  'change-pass': () => passwordDialog('Změna hesla'),
  reload: () => enter(),
  'retry-sync': () => cloud.save(state),
  'adopt-local': () => { state = reid(pendingLocal); pendingLocal = null; commit('Deník se přenáší do účtu'); },
  'skip-local': () => { try { localStorage.setItem('bonsai-skip-local', cloud.user.id); } catch (e) { /* jen pohodlí */ } pendingLocal = null; render(); },
  'pick-photos': () => $('#photo-input').click(),
  'find-add': () => { if (!yam.map) return toast('Mapa není načtená. Zkontrolujte připojení a stránku obnovte.', true); closeDialog(); setMode(yam.mode === 'add' ? '' : 'add'); },
  'find-mode-off': () => setMode(''),
  'find-coords': () => { setMode(''); coordsDialog(); },
  'find-here': el => {
    if (!navigator.geolocation) return toast('Tento prohlížeč neumí zjistit polohu. Přidejte nález klepnutím do mapy.', true);
    setMode(''); el.disabled = true; toast('Zjišťuji polohu…');
    navigator.geolocation.getCurrentPosition(pos => {
      el.disabled = false;
      const { latitude: lat, longitude: lng, accuracy } = pos.coords;
      showMe(lat, lng, accuracy);
      findDialog(null, { lat: +lat.toFixed(6), lng: +lng.toFixed(6), acc: Math.round(accuracy) });
    }, err => {
      el.disabled = false;
      toast(err.code === 1 ? 'Přístup k poloze je zakázaný. Povolte ho prohlížeči v nastavení, nebo klepněte do mapy.' : 'Polohu se nepodařilo zjistit. Zkuste to znovu pod širým nebem, nebo klepněte do mapy.', true);
    }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 30000 });
  },
  'map-layer': el => setLayer(el.dataset.v),
  'find-filter': el => { yam.status = el.dataset.v; render(); },
  'find-pick': el => focusFind(el.dataset.id),
  'find-open': el => { const f = findById(el.dataset.id); if (f) findCard(f); },
  'find-edit': el => findDialog(findById(el.dataset.id)),
  'find-show': el => { closeDialog(); focusFind(el.dataset.id); },
  'find-move': el => { closeDialog(); const f = findById(el.dataset.id); if (!f || !yam.map) return; markSel(f.id); yam.map.setView([f.lat, f.lng], Math.max(yam.map.getZoom(), 15)); setMode('move', f.id); },
  'find-del': el => { const f = findById(el.dataset.id); confirmBox('Smazat nález?', `Bod „${esc(f.name)}“ zmizí z mapy i s fotografiemi a poznámkami. Tento krok nejde vrátit.`, 'Smazat nález', () => {
    state.finds = state.finds.filter(x => x !== f); if (yam.sel === f.id) yam.sel = null; closeDialog(); commit('Nález smazán'); }); },
  'find-photo': el => findPhotoDialog(findById(el.dataset.id), el.dataset.photo),
  'find-del-photo': el => { const f = findById(el.dataset.id); f.photos = f.photos.filter(p => p.id !== el.dataset.photo); commit('Fotka smazána'); findCard(f); },
  'find-pick-photos': () => $('#find-photo-input').click(),
  'pick-import': () => $('#import-input').click(),
  'reset-filter': () => { filter = { q: '', species: '' }; render(); },
  settings: settingsDialog,
  'new-task': el => taskDialog(null, el.dataset.tree),
  'edit-task': el => taskDialog(state.tasks.find(t => t.id === el.dataset.id)),
  'del-task': el => { state.tasks = state.tasks.filter(t => t.id !== el.dataset.id); closeDialog(); commit('Úkol smazán'); },
  'new-tree': () => treeDialog(),
  'edit-tree': el => treeDialog(tree(el.dataset.id)),
  'del-tree': el => { const t = tree(el.dataset.id); confirmBox('Smazat strom?', `Strom „${esc(t.name)}“ zmizí ze sbírky i s fotografiemi, deníkem a svými úkoly. Tento krok nejde vrátit.`, 'Smazat strom', () => {
    state.trees = state.trees.filter(x => x.id !== t.id); state.tasks = state.tasks.filter(x => !(x.scope.type === 'tree' && x.scope.value === t.id));
    store.save(); toast('Strom smazán'); location.hash = 'sbirka'; }); },
  'new-log': el => logDialog(tree(el.dataset.id)),
  'del-log': el => { const t = tree(el.dataset.id); t.log = t.log.filter(l => l.id !== el.dataset.log); commit('Záznam smazán'); },
  'open-photo': el => openViewer(tree(el.dataset.id), el.dataset.photo),
  'viewer-step': el => viewerStep(Number(el.dataset.dir)),
  'ph-filter': el => { photoUI.season = el.dataset.v; photoUI.picks = []; repaintPhotos(); },
  'cmp-toggle': () => { photoUI.cmp = !photoUI.cmp; photoUI.picks = []; repaintPhotos(); },
  'cmp-pick': el => { const k = photoUI.picks.indexOf(el.dataset.photo);
    if (k >= 0) photoUI.picks.splice(k, 1); else if (photoUI.picks.length < 4) photoUI.picks.push(el.dataset.photo); else return toast('Porovnat jdou nejvýš 4 fotografie najednou. Některou nejdřív odznačte.', true);
    repaintPhotos(); },
  'cmp-open': () => compareDialog(tree(photoUI.tree), photoUI.picks),
  'pp-copy': () => { const d = $('#pp-date-0').value, s = $('#pp-season-0').value; pendingPhotos.items.forEach((_, i) => { $('#pp-date-' + i).value = d; $('#pp-season-' + i).value = s; clearErr($('#pp-date-' + i)); }); },
  'del-photo': el => { const t = tree(el.dataset.id); t.photos = t.photos.filter(p => p.id !== el.dataset.photo); if (t.coverId === el.dataset.photo) t.coverId = null; closeDialog(); commit('Fotka smazána'); },
  'set-cover': el => { tree(el.dataset.id).coverId = el.dataset.photo; closeDialog(); commit('Titulní fotka nastavena'); },
  'clear-demo': () => confirmBox('Smazat ukázku?', 'Ukázkové stromy a úkoly zmizí a deník bude prázdný, připravený na vaši sbírku.', 'Smazat ukázku', () => { state = { trees: [], tasks: [], finds: [], demo: false }; commit('Ukázka smazána'); }),
  wipe: () => confirmBox('Smazat všechna data?', 'Zmizí všechny stromy, fotografie i úkoly. Tento krok nejde vrátit, proto si nejdřív stáhněte zálohu.', 'Smazat vše', () => { state = { trees: [], tasks: [], finds: [], demo: false }; commit('Data smazána'); }),
  'load-demo': () => confirmBox('Načíst ukázku?', 'Současný obsah deníku se nahradí ukázkovými stromy a úkoly.', 'Načíst ukázku', () => { state = demoState(); commit('Ukázková data načtena'); }),
  export: async () => {
    const copy = JSON.parse(JSON.stringify(state));
    try {
      for (const t of [...copy.trees, ...(copy.finds || [])]) for (const p of t.photos) if (p.data && !p.data.startsWith('data:')) {
        const blob = await (await fetch(p.data)).blob();
        p.data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
      }
    } catch (e) { return toast('Fotografie se nepodařilo stáhnout do zálohy. Zkontrolujte připojení a zkuste to znovu.', true); }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(copy)], { type: 'application/json' }));
    a.download = `bonsai-zaloha-${iso(today())}.json`; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Záloha připravena ke stažení');
  },
};
const changes = {
  'toggle-task': el => {
    const t = state.tasks.find(x => x.id === el.dataset.id); if (!t) return;
    t.done = el.checked; t.doneAt = t.done ? iso(today()) : null;
    const tr = t.scope.type === 'tree' ? tree(t.scope.value) : null;
    if (tr && t.done) { t.logId = uid(); tr.log.push({ id: t.logId, type: t.title, date: t.doneAt, note: 'Splněný úkol' }); }
    if (tr && !t.done && t.logId) { tr.log = tr.log.filter(l => l.id !== t.logId); t.logId = null; }
    let msg = t.done ? 'Hotovo' : 'Úkol vrácen mezi otevřené';
    if (t.done && t.repeat) {
      const nx = { id: uid(), title: t.title, due: nextDue(t), scope: { ...t.scope }, note: t.note, category: t.category || '', repeat: t.repeat, done: false, doneAt: null, logId: null, nextId: null };
      state.tasks.push(nx); t.nextId = nx.id; msg = `Hotovo, další termín ${dueText(nx.due)}`;
    }
    if (!t.done && t.nextId) { const nx = state.tasks.find(x => x.id === t.nextId); if (nx && !nx.done) state.tasks = state.tasks.filter(x => x !== nx); t.nextId = null; }
    commit(msg);
  },
  'tf-cat': el => { taskFilter.cat = el.value; render(); },
  'tf-scope': el => { taskFilter.scope = el.value; render(); },
  'filter-species': el => { filter.species = el.value; render(); },
  'add-photos': async el => {
    const t = tree(el.dataset.id), files = [...el.files]; if (!files.length) return;
    toast('Zpracovávám fotografie…'); const items = []; let bad = 0;
    for (const f of files) { try { items.push({ data: await fileToDataURL(f) }); } catch (e) { bad++; } }
    el.value = '';
    if (!items.length) return toast('Soubor se nepodařilo načíst jako obrázek. Zkuste JPG nebo PNG.', true);
    if (bad) toast(`${bad} ${plural(bad, 'soubor se nepodařilo', 'soubory se nepodařilo', 'souborů se nepodařilo')} načíst jako obrázek, ostatní jsou připravené.`, true);
    pendingPhotos = { tree: t.id, items }; newPhotosDialog(t);
  },
  'find-add-photos': async el => {
    const f = findById(el.dataset.id), files = [...el.files]; if (!f || !files.length) return;
    toast('Zpracovávám fotografie…'); let bad = 0, n = 0;
    for (const file of files) { try { f.photos.push({ id: uid(), data: await fileToDataURL(file), date: iso(today()), caption: '' }); n++; } catch (e) { bad++; } }
    if (!n) return toast('Soubor se nepodařilo načíst jako obrázek. Zkuste JPG nebo PNG.', true);
    commit(bad ? `Přidáno ${n}, ${bad} ${plural(bad, 'soubor nešel', 'soubory nešly', 'souborů nešlo')} načíst` : `Přidáno: ${n} ${plural(n, 'fotografie', 'fotografie', 'fotografií')}`);
    findCard(f);
  },
  import: async el => {
    try {
      const data = JSON.parse(await el.files[0].text());
      if (!Array.isArray(data.trees) || !Array.isArray(data.tasks)) throw new Error('format');
      state = cloud.user ? reid(data) : normState(data); closeDialog(); commit('Záloha obnovena');
    } catch (e) { toast('Tento soubor není záloha Bonsai deníku. Vyberte soubor bonsai-zaloha….json.', true); }
  },
};

document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (el && actions[el.dataset.act]) { e.preventDefault(); actions[el.dataset.act](el); } });
document.addEventListener('change', e => {
  const el = e.target.closest('[data-change]'); if (el && changes[el.dataset.change]) return changes[el.dataset.change](el);
  if (e.target.name === 'prec') { $('#tk-date').hidden = e.target.value !== 'day'; $('#tk-monthrow').hidden = e.target.value !== 'month'; }
  if (e.target.id.startsWith('pp-season-')) e.target.dataset.touched = '1';
  if (e.target.id.startsWith('pp-date-') && e.target.value) { const s = $('#pp-season-' + e.target.id.slice(8)); if (!s.dataset.touched) s.value = seasonFromDate(e.target.value); }
  if (e.target.id === 'ph-date' && e.target.value) $('#ph-season').value = seasonFromDate(e.target.value);
  if (e.target.id === 'tk-repeat') $('#tk-repeat-help').hidden = !e.target.value;
  if (e.target.id === 'tk-scope') { $('#tk-tree').hidden = e.target.value !== 'tree'; $('#tk-species').hidden = e.target.value !== 'species'; }
});
document.addEventListener('input', e => {
  clearErr(e.target);
  if (e.target.id === 'cd-text') { const c = parseCoords(e.target.value), el = $('#cd-prev');
    el.textContent = !e.target.value.trim() ? '' : c ? '→ ' + coordText(c) : 'Zatím nerozpoznáno…'; el.classList.toggle('ok', !!c); }
  if (e.target.dataset.input === 'filter-q') { filter.q = e.target.value; $('#cards').innerHTML = catalogHtml(); }
});
document.addEventListener('paste', e => {
  if (e.target.id !== 'fd-lat' && e.target.id !== 'fd-lng') return;
  const c = parseCoords((e.clipboardData || window.clipboardData).getData('text'));
  if (c && /[\s,;NSEW°]/i.test((e.clipboardData || window.clipboardData).getData('text').trim())) { e.preventDefault(); $('#fd-lat').value = c.lat; $('#fd-lng').value = c.lng; clearErr($('#fd-lat')); clearErr($('#fd-lng')); toast('Souřadnice doplněny'); }
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'gate-form') return gateSubmit(); const d = dlg(); if (d.contains(e.target) && d._submit) d._submit(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && yam.mode && !dlg().open) { e.preventDefault(); return setMode(''); }
  if (!viewer || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.target.matches && e.target.matches('input, select, textarea')) return;
  e.preventDefault(); viewerStep(e.key === 'ArrowLeft' ? -1 : 1);
});
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

(async function start() {
  if (!cloud.client) {
    const saved = await store.load();
    if (saved && Array.isArray(saved.trees) && Array.isArray(saved.tasks)) state = normState(saved);
    else { state = demoState(); store.save(); }
    return render();
  }
  cloud.onStatus = (status) => { paintSync(); if (status === 'error') toast('Změny se nepodařilo uložit na server. Zkontrolujte připojení.', true); };
  window.addEventListener('beforeunload', e => { if (cloud.user && cloud.status !== 'saved') e.preventDefault(); });
  cloud.client.auth.onAuthStateChange((event, session) => setTimeout(async () => {
    if (!session) { cloud.user = null; state = { trees: [], tasks: [], finds: [], demo: false }; closeDialog(); return renderGate(); }
    const fresh = !cloud.user || cloud.user.id !== session.user.id;
    cloud.user = session.user;
    if (fresh) await enter();
    if (event === 'PASSWORD_RECOVERY') passwordDialog('Nastavte si nové heslo');
  }, 0));
})();
