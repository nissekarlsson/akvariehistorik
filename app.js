'use strict';
const KEY = 'akvariehistorik.data.v1';
const KEY_BACKUP = 'akvariehistorik.senasteKopia';
const ACTIONS = {
  vatten: 'Vattenbyte', filterbyte: 'Filterbyte', filterrengoring: 'Filterrengöring',
  rengoring: 'Rengöring', godsling: 'Gödsling', vaxter: 'Växtskötsel',
  fiskar: 'Nya djur', nyavaxter: 'Nya växter', medicin: 'Medicinering',
  utrustning: 'Utrustning', omstart: 'Omstart', annat: 'Annat',
};
// Bara emojier som även äldre Samsung-telefoner kan visa.
const ACTION_ICONS = {
  vatten: '💧', filterbyte: '🔄', filterrengoring: '🌀', rengoring: '🧽', godsling: '🌱', vaxter: '✂️',
  fiskar: '🐟', nyavaxter: '🌿', medicin: '💊', utrustning: '💡', omstart: '♻️', annat: '⭐',
};
const AQ_ICONS = ['🐠', '🐟', '🐡', '🦐', '🦀', '🐌', '🌿', '🐙', '🦈', '🐢', '🐸', '🐚'];
// k är nyckeln i sparad data: byt aldrig (dh = GH av historiska skäl). De MAIN första visas alltid i formuläret.
const MAIN = 6;
const PARAMS = [
  { k: 'ph', icon: '🧪', name: 'pH', sub: 'Surhetsgrad', unit: '', max: 14, minSpan: 1 },
  { k: 'dh', icon: '💎', name: 'GH', sub: 'Total hårdhet', unit: '°', max: 50, minSpan: 4 },
  { k: 'kh', icon: '🔷', name: 'KH', sub: 'Karbonathårdhet', unit: '°', max: 50, minSpan: 4 },
  { k: 'temp', icon: '🌡️', name: 'Temp', sub: 'Temperatur', unit: ' °C', max: 50, minSpan: 4 },
  { k: 'no2', icon: '🔴', name: 'NO₂', sub: 'Nitrit', unit: ' mg/l', max: 100, minSpan: 0.1 },
  { k: 'no3', icon: '🔶', name: 'NO₃', sub: 'Nitrat', unit: ' mg/l', max: 1000, minSpan: 10 },
  { k: 'nh4', icon: '💛', name: 'NH₃/NH₄', sub: 'Ammoniak/ammonium', unit: ' mg/l', max: 100, minSpan: 0.1 },
  { k: 'po4', icon: '🔵', name: 'PO₄', sub: 'Fosfat', unit: ' mg/l', max: 100, minSpan: 0.5 },
  { k: 'fe', icon: '🔩', name: 'Fe', sub: 'Järn', unit: ' mg/l', max: 50, minSpan: 0.1 },
  { k: 'k', icon: '🍌', name: 'K', sub: 'Kalium', unit: ' mg/l', max: 2000, minSpan: 10 },
  { k: 'mg', icon: '✨', name: 'Mg', sub: 'Magnesium', unit: ' mg/l', max: 5000, minSpan: 10 },
  { k: 'ca', icon: '🐚', name: 'Ca', sub: 'Kalcium', unit: ' mg/l', max: 2000, minSpan: 20 },
  { k: 'co2', icon: '☁️', name: 'CO₂', sub: 'Koldioxid', unit: ' mg/l', max: 500, minSpan: 10 },
  { k: 'o2', icon: '💨', name: 'O₂', sub: 'Syre', unit: ' mg/l', max: 50, minSpan: 4 },
  { k: 'cl', icon: '🏊', name: 'Cl₂', sub: 'Klor', unit: ' mg/l', max: 50, minSpan: 0.1 },
  { k: 'cu', icon: '🥉', name: 'Cu', sub: 'Koppar', unit: ' mg/l', max: 50, minSpan: 0.1 },
  { k: 'si', icon: '🔘', name: 'SiO₂', sub: 'Kisel (silikat)', unit: ' mg/l', max: 200, minSpan: 1 },
  { k: 'ec', icon: '⚡', name: 'EC', sub: 'Ledningsförmåga', unit: ' µS/cm', max: 100000, minSpan: 100 },
  { k: 'tds', icon: '🔬', name: 'TDS', sub: 'Lösta ämnen', unit: ' ppm', max: 100000, minSpan: 50 },
  { k: 'sal', icon: '🧂', name: 'Salt', sub: 'Salthalt', unit: ' ‰', max: 100, minSpan: 2 },
];
const unitOf = p => p.unit === '°' ? '°dH' : p.unit.trim();
const DAY = 864e5;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ico = i => `<span class="ico" aria-hidden="true">${i}</span>`;
const num = (n, d = 3) => n.toLocaleString('sv-SE', { maximumFractionDigits: d });
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const ms = iso => Date.parse(iso + 'T00:00:00Z');
const isoOf = t => new Date(t).toISOString().slice(0, 10);
const days = (a, b) => Math.round((ms(b) - ms(a)) / DAY);
const fmtDate = (iso, o = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Date(ms(iso)).toLocaleDateString('sv-SE', { ...o, timeZone: 'UTC' });
const plural = (n, one, many) => `${num(n)} ${n === 1 ? one : many}`;
const ago = iso => { const n = days(iso, today());
  return n === 0 ? 'i dag' : n === 1 ? 'i går' : n === -1 ? 'i morgon' : n < 0 ? `om ${-n} dagar` : `för ${n} dagar sedan`; };
const age = iso => {
  const n = Math.max(0, days(iso, today()));
  return n < 60 ? plural(n, 'dag', 'dagar') : n < 730 ? plural(Math.floor(n / 30.44), 'månad', 'månader') : `${num(n / 365.25, 1)} år`;
};
const ICON = {
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
};

/* ---------- Data ---------- */
const validDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(ms(s)) && isoOf(ms(s)) === s;
// Kastar fel om innehållet inte är giltig akvariedata; används både vid start och återställning.
function clean(raw) {
  if (!raw || !Array.isArray(raw.aquariums)) throw new Error('format');
  const n = (v, max) => typeof v === 'number' && v >= 0 && v <= max ? v : null;
  return { aquariums: raw.aquariums.map(a => {
    if (!a || typeof a.name !== 'string' || !validDate(a.start) || !Array.isArray(a.entries)) throw new Error('format');
    return {
      id: String(a.id || crypto.randomUUID()), name: a.name, desc: String(a.desc ?? ''), start: a.start,
      icon: AQ_ICONS.includes(a.icon) ? a.icon : AQ_ICONS[0],
      entries: a.entries.map(e => {
        if (!e || !validDate(e.date)) throw new Error('format');
        return {
          id: String(e.id || crypto.randomUUID()), date: e.date,
          actions: (Array.isArray(e.actions) ? e.actions : []).filter(x => Object.hasOwn(ACTIONS, x)),
          other: String(e.other ?? ''), pct: n(e.pct, 100),
          ...Object.fromEntries(PARAMS.map(p => [p.k, n(e[p.k], p.max)])), note: String(e.note ?? ''),
        };
      }),
    };
  }) };
}
function load() {
  const s = localStorage.getItem(KEY);
  if (!s) return { aquariums: [] };
  try { return clean(JSON.parse(s)); }
  catch { localStorage.setItem(KEY + '.skadad', s); return { aquariums: [] }; }
}
let db = load();
function save(next) {
  try { localStorage.setItem(KEY, JSON.stringify(next)); }
  catch { throw new Error('Kunde inte spara – telefonens lagring är full eller blockerad.'); }
  db = next;
  navigator.storage?.persist?.().catch(() => {});
}
const copy = () => structuredClone(db);
// Datum spärras aldrig mot varandra (fel ska gå att rätta), så historik kan ligga före start eller i framtiden.
const firstDate = a => [a.start, ...a.entries.map(e => e.date)].sort()[0];
const lastDate = a => [today(), ...a.entries.map(e => e.date)].sort().at(-1);
const find = (id, d = db) => d.aquariums.find(a => a.id === id);
// Nyast först; inom samma dag senast inlagd först.
const sorted = a => a.entries.map((e, i) => [e, i]).sort((x, y) => y[0].date.localeCompare(x[0].date) || y[1] - x[1]).map(x => x[0]);
const labels = e => e.actions.map(k => ico(ACTION_ICONS[k]) + esc(
  k === 'annat' && e.other ? e.other : k === 'vatten' && e.pct != null ? `Vattenbyte ${num(e.pct)} %` : ACTIONS[k]));

/* ---------- Vyer ---------- */
let period = 'all';
let installEvt = null;
function route() {
  const [, , id, tab] = location.hash.split('/');
  const a = id && find(decodeURIComponent(id));
  if (id && !a) { location.replace('#/'); return; }
  document.title = a ? `${a.name} – Akvariehistorik` : 'Akvariehistorik';
  if (!a) dashboard(); else detail(a, tab === 'statistik');
}
const go = (a, tab = '') => `#/a/${encodeURIComponent(a.id)}${tab}`;

function dashboard() {
  $('#top').innerHTML = `<div><h1>${ico('🐠')}Akvariehistorik</h1><button class="icon" data-do="menu" aria-label="Meny">${ICON.menu}</button></div>`;
  const list = db.aquariums;
  $('#main').innerHTML = (installEvt ? '<button class="btn wide" data-do="install" style="margin-bottom:12px">Installera appen på telefonen</button>' : '') +
    (list.length ? `<p class="muted">${plural(list.length, 'akvarium', 'akvarier')}</p><div id="list">${list.map(a => {
      const es = sorted(a);
      // De senaste åtgärderna, nyast först. Hela historiken finns inne i akvariet.
      const acts = es.flatMap(e => labels(e).map(l => `<li>${l} <span class="muted">${ago(e.date)}</span></li>`)).slice(0, 5);
      // Bara värden som faktiskt har fyllts i, inga platshållare.
      const vals = PARAMS.map(p => { const e = es.find(e => e[p.k] != null);
        return e ? `<div><span>${ico(p.icon)}${p.name}</span><b>${num(e[p.k])}<small>${p.unit}</small></b></div>` : ''; }).join('');
      return `<article class="card"><a href="${esc(go(a))}">
        <div class="who"><span class="badge" aria-hidden="true" style="--h:${(AQ_ICONS.indexOf(a.icon) * 150 + 190) % 360}">${a.icon}</span><div><h2>${esc(a.name)}</h2>${a.desc ? `<p class="muted">${esc(a.desc)}</p>` : ''}</div></div>
        ${acts.length ? `<ul class="acts">${acts.join('')}</ul>` : ''}
        ${vals ? `<div class="vals">${vals}</div>` : ''}
        <p class="muted">${ico('📅')}Startat ${fmtDate(a.start)} (${age(a.start)})</p></a>
        <button class="btn wide" data-do="entry" data-id="${esc(a.id)}" aria-label="Ny åtgärd i ${esc(a.name)}">+ Ny åtgärd</button></article>`;
    }).join('')}</div>` : `<div class="card empty"><div class="big" aria-hidden="true">🐠</div><h2>Inga akvarier ännu</h2><p class="muted">Lägg till ditt första akvarium för att börja föra historik.</p></div>`) +
    '<button class="btn primary fab" data-do="aquarium">+ Akvarium</button>';
}

function detail(a, stats) {
  $('#top').innerHTML = `<div><a class="icon" href="#/" aria-label="Tillbaka till alla akvarier">${ICON.back}</a><h1>${ico(a.icon)}${esc(a.name)}</h1>
    <button class="icon" data-do="aquarium" data-id="${esc(a.id)}" aria-label="Redigera akvarium">${ICON.edit}</button></div>`;
  $('#main').innerHTML = `<div class="info">${a.desc ? `<p>${esc(a.desc)}</p>` : ''}<p class="muted">Startat ${fmtDate(a.start)} (${age(a.start)})</p></div>
    <nav class="tabs"><a href="${esc(go(a))}" ${stats ? '' : 'aria-current="page"'}>${ico('📖')}Historik</a><a href="${esc(go(a, '/statistik'))}" ${stats ? 'aria-current="page"' : ''}>${ico('📊')}Statistik</a></nav>
    <div id="body"></div><button class="btn primary fab" data-do="entry" data-id="${esc(a.id)}">+ Ny åtgärd</button>`;
  if (stats) statistics(a); else history_(a);
}

// En kompakt rad per dag, datum som ÅÅMMDD. Lång rad skrollas i sidled. Varje åtgärd är en klickbar del av raden.
const ymd = iso => iso.slice(2).replaceAll('-', '');
function history_(a) {
  const byDay = [];
  sorted(a).reverse().forEach(e => { const d = byDay.at(-1); if (d?.date === e.date) d.es.push(e); else byDay.push({ date: e.date, es: [e] }); });
  const text = e => [...labels(e), ...PARAMS.filter(p => e[p.k] != null).map(p => `${ico(p.icon)}${p.name} ${num(e[p.k])}${p.unit}`)].join(' · ')
    + (e.note ? `${e.actions.length || PARAMS.some(p => e[p.k] != null) ? ' · ' : ''}<span class="muted">${esc(e.note)}</span>` : '');
  const attrs = e => `data-do="entry" data-id="${esc(a.id)}" data-entry="${esc(e.id)}"`;
  $('#body').innerHTML = a.entries.length ? `<div class="card log">${byDay.reverse().map(({ date, es }) =>
    `<div class="day"><time datetime="${date}">${ymd(date)}</time><div class="line">${es.map(e => `<button class="ent" ${attrs(e)}>${text(e)}</button>`).join('')}</div></div>`).join('')}</div>`
    : '<div class="card empty"><div class="big" aria-hidden="true">📖</div><h2>Ingen historik ännu</h2><p class="muted">Lägg till ett vattenbyte, ett mätvärde eller en kommentar.</p></div>';
}

/* ---------- Statistik ---------- */
const avg = v => v.reduce((s, x) => s + x, 0) / v.length;
let charts = [];
function statistics(a) {
  const now = today();
  const from = period === 'all' ? firstDate(a) : [isoOf(ms(now) - (period - 1) * DAY), firstDate(a)].sort()[1];
  const es = sorted(a).reverse().filter(e => e.date >= from);
  const water = es.filter(e => e.actions.includes('vatten'));
  const wd = [...new Set(water.map(e => e.date))];
  const gap = wd.length > 1 ? days(wd[0], wd.at(-1)) / (wd.length - 1) : null;
  const pcts = water.filter(e => e.pct != null).map(e => e.pct);
  const lastW = sorted(a).find(e => e.actions.includes('vatten') && e.date <= now);
  const tile = (l, v, s) => `<div class="card"><span class="muted">${l}</span><b>${v}</b><span class="muted">${s}</span></div>`;
  charts = [];
  const W = Math.max(200, Math.min(innerWidth, 720) - 54);

  let h = `<div class="tabs" role="group" aria-label="Tidsperiod">${[['90', '90 dagar'], ['365', '1 år'], ['all', 'Allt']].map(([v, l]) =>
    `<button data-do="period" data-v="${v}" aria-pressed="${String(period) === v}">${l}</button>`).join('')}</div>
  <div class="tiles">
    ${tile(ico('💧') + 'Vattenbyten', water.length, period === 'all' ? 'sedan start' : `senaste ${period === 365 ? 'året' : '90 dagarna'}`)}
    ${tile(ico('📅') + 'Snittintervall', gap ? num(gap, 1) : '–', gap ? 'dagar mellan byten' : 'kräver minst två byten')}
    ${tile(ico('⏰') + 'Senaste byte', lastW ? days(lastW.date, now) : '–', lastW ? `dagar sedan, ${fmtDate(lastW.date, { day: 'numeric', month: 'short' })}` : 'inget ännu')}
    ${tile(ico('🌊') + 'Vatten per byte', pcts.length ? `${num(avg(pcts), 0)} %` : '–', pcts.length ? 'i genomsnitt' : 'ingen procent angiven')}
  </div>`;

  for (const p of PARAMS) {
    const pts = es.filter(e => e[p.k] != null).map(e => ({ d: e.date, v: e[p.k] }));
    if (!pts.length && PARAMS.indexOf(p) > 2) continue;
    h += `<section class="card"><h2 class="sect">${ico(p.icon)}${p.name}</h2><p class="muted">${p.sub}${p.unit ? `, ${unitOf(p)}` : ''}</p>`;
    if (!pts.length) h += '<p class="muted">Inga mätvärden under perioden.</p>';
    else {
      const v = pts.map(x => x.v), lo = Math.min(...v), hi = Math.max(...v);
      h += `<div class="range">${lo === hi ? num(lo) : `${num(lo)} – ${num(hi)}`}${p.unit}</div>
        <p class="muted">Lägst – högst. Snitt ${num(avg(v), hi < 1 ? 3 : 2)}${p.unit}, senast ${num(v.at(-1))}${p.unit}, ${plural(v.length, 'mätning', 'mätningar')}.</p>`;
      if (pts.length > 1) h += lineChart(p, pts, lo, hi, W);
    }
    h += '</section>';
  }

  if (water.length) h += `<section class="card">${monthChart(water, from, lastDate(a), W)}</section>`;

  const count = {}, icons = {};
  es.forEach(e => e.actions.forEach(k => { const l = k === 'annat' && e.other ? e.other : ACTIONS[k]; count[l] = (count[l] || 0) + 1; icons[l] = ACTION_ICONS[k]; }));
  const rows = Object.entries(count).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0], 'sv'));
  if (rows.length) h += `<section class="card"><h2 class="sect">Åtgärder</h2><p class="muted">Antal per typ</p>${rows.map(([l, n]) =>
    `<div class="hbar"><span>${ico(icons[l])}${esc(l)}</span><div><i style="width:${n / rows[0][1] * 82}%"></i>${n}</div></div>`).join('')}</section>`;

  const meas = es.filter(e => PARAMS.some(p => e[p.k] != null)).reverse();
  const cols = PARAMS.filter(p => meas.some(e => e[p.k] != null));
  if (meas.length) h += `<details class="card"><summary>Alla mätvärden i tabell</summary><div class="scroll" tabindex="0"><table><thead><tr><th>Datum</th>${cols.map(p => `<th>${p.name}</th>`).join('')}</tr></thead><tbody>${meas.map(e =>
    `<tr><td>${fmtDate(e.date)}</td>${cols.map(p => `<td>${e[p.k] != null ? num(e[p.k]) : '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  $('#body').innerHTML = h;
}

const niceStep = r => { const m = 10 ** Math.floor(Math.log10(r)), f = r / m; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * m; };
function lineChart(p, pts, lo, hi, W) {
  const H = 170, R = 14, T = 28, B = 24;
  const span = Math.max(hi - lo, p.minSpan), mid = (hi + lo) / 2, step = niceStep(span / 3);
  const y0 = Math.max(0, Math.floor((mid - span / 2) / step + 1e-9) * step);
  const y1 = Math.ceil((mid + span / 2) / step - 1e-9) * step;
  const L = 12 + 7 * Math.max(...[y0, y0 + step, y1].map(v => num(v).length), 3);
  const t0 = ms(pts[0].d), t1 = ms(pts.at(-1).d);
  const x = d => t1 === t0 ? (L + W - R) / 2 : L + 6 + (ms(d) - t0) / (t1 - t0) * (W - L - R - 6);
  const y = v => T + (y1 - v) / (y1 - y0) * (H - T - B);
  const q = pts.map(o => ({ x: x(o.d), y: y(o.v), t: `${fmtDate(o.d)}: ${p.name} ${num(o.v)}${p.unit}` }));
  let g = '';
  for (let i = 0; y0 + i * step <= y1 + 1e-9; i++) { const v = y0 + i * step;
    g += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--grid)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${num(v)}</text>`; }
  const dots = pts.length <= 40 ? q : [q.at(-1)];
  charts.push(q);
  const yr = { day: 'numeric', month: 'short', year: '2-digit' };
  return `<div class="chart" data-c="${charts.length - 1}" tabindex="0" role="img" aria-label="${p.name} över tid, från ${num(lo)} till ${num(hi)}. Värdena finns i tabellen längst ned."><svg viewBox="0 0 ${W} ${H}">${g}
    <line class="cross" y1="${T}" y2="${H - B}" stroke="var(--axis)" visibility="hidden"/>
    <polyline points="${q.map(o => `${o.x},${o.y}`).join(' ')}" fill="none" stroke="var(--series)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    ${dots.map(o => `<circle cx="${o.x}" cy="${o.y}" r="4" fill="var(--series)" stroke="var(--surface)" stroke-width="2" paint-order="stroke"/>`).join('')}
    ${t1 === t0 ? `<text x="${(L + W) / 2}" y="${H - 5}" text-anchor="middle">${fmtDate(pts[0].d, yr)}</text>`
      : `<text x="${L}" y="${H - 5}">${fmtDate(pts[0].d, yr)}</text><text x="${W - 2}" y="${H - 5}" text-anchor="end">${fmtDate(pts.at(-1).d, yr)}</text>`}
    </svg><div class="tip" hidden></div></div>`;
}

function monthChart(water, from, to, W) {
  const idx = s => +s.slice(0, 4) * 12 + +s.slice(5, 7) - 1;
  const byYear = idx(to) - idx(from) >= 24;
  const k = s => byYear ? +s.slice(0, 4) : idx(s);
  const a = k(from), b = k(to), n = b - a + 1;
  const vals = Array(n).fill(0);
  water.forEach(e => { vals[k(e.date) - a]++; });
  const H = 150, T = 28, B = 24, max = Math.max(...vals), slot = W / n, bw = Math.min(24, Math.max(3, slot - 2));
  const name = (i, long) => byYear ? String(a + i) : fmtDate(`${Math.floor((a + i) / 12)}-${pad((a + i) % 12 + 1)}-01`, long ? { month: 'long', year: 'numeric' } : { month: 'short' }).replace('.', '');
  const every = Math.ceil(34 / slot);
  let s = '';
  const q = vals.map((v, i) => {
    const cx = slot * (i + .5), h = v / max * (H - T - B), top = H - B - h, r = Math.min(4, bw / 2, h);
    if (v) s += `<path d="M${cx - bw / 2} ${H - B}V${top + r}q0 ${-r} ${r} ${-r}H${cx + bw / 2 - r}q${r} 0 ${r} ${r}V${H - B}z" fill="var(--series)"/>`;
    if (v && slot >= 14) s += `<text class="v" x="${cx}" y="${top - 5}" text-anchor="middle">${v}</text>`;
    if ((n - 1 - i) % every === 0 && (n === 1 || cx >= 12)) s += `<text x="${Math.min(cx, W - 13)}" y="${H - 6}" text-anchor="middle">${name(i)}</text>`;
    return { x: cx, y: top, t: `${name(i, true)}: ${plural(v, 'byte', 'byten')}` };
  });
  charts.push(q);
  return `<h2 class="sect">${ico('💧')}Vattenbyten per ${byYear ? 'år' : 'månad'}</h2><div class="chart" data-c="${charts.length - 1}" tabindex="0" role="img" aria-label="${esc(q.map(o => o.t).join(', '))}">
    <svg viewBox="0 0 ${W} ${H}"><line x1="0" x2="${W}" y1="${H - B}" y2="${H - B}" stroke="var(--axis)"/>${s}</svg><div class="tip" hidden></div></div>`;
}

function showTip(c, i) {
  const q = charts[c.dataset.c], svg = $('svg', c), sc = svg.clientWidth / svg.viewBox.baseVal.width;
  i = Math.max(0, Math.min(q.length - 1, i));
  c.dataset.i = i;
  const tip = $('.tip', c), cross = $('.cross', c);
  tip.textContent = q[i].t; tip.hidden = false;
  tip.style.left = Math.max(0, Math.min(c.clientWidth - tip.offsetWidth, q[i].x * sc - tip.offsetWidth / 2)) + 'px';
  if (cross) { cross.setAttribute('x1', q[i].x); cross.setAttribute('x2', q[i].x); cross.setAttribute('visibility', 'visible'); }
}
function hideTips() {
  document.querySelectorAll('.chart').forEach(c => { $('.tip', c).hidden = true; $('.cross', c)?.setAttribute('visibility', 'hidden'); });
}
function pointTip(e) {
  const c = e.target.closest?.('.chart');
  if (!c) return hideTips();
  const svg = $('svg', c), r = svg.getBoundingClientRect(), x = (e.clientX - r.left) * svg.viewBox.baseVal.width / r.width;
  const q = charts[c.dataset.c];
  let best = 0; q.forEach((o, i) => { if (Math.abs(o.x - x) < Math.abs(q[best].x - x)) best = i; });
  hideTips(); showTip(c, best);
}
addEventListener('pointermove', pointTip);
addEventListener('pointerdown', pointTip);
addEventListener('keydown', e => {
  const c = e.target.closest?.('.chart');
  if (c && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); showTip(c, +(c.dataset.i ?? -1) + (e.key === 'ArrowRight' ? 1 : -1)); }
});

/* ---------- Dialoger ---------- */
const dlg = $('#dlg');
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); }
function open_(html, onSubmit) {
  dlg.innerHTML = html;
  const f = $('form', dlg);
  if (f) f.onsubmit = ev => {
    ev.preventDefault();
    try { onSubmit(f); dlg.close(); route(); }
    catch (x) { const er = $('.err', f); er.textContent = x.message; er.hidden = false; er.scrollIntoView({ block: 'nearest' }); }
  };
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
const buttons = '<p class="err" role="alert" hidden></p><div class="row"><button type="button" class="btn" data-do="close">Avbryt</button><button class="btn primary">Spara</button></div>';

function aquariumForm(a) {
  const icon = a?.icon || AQ_ICONS[db.aquariums.length % AQ_ICONS.length];
  open_(`<form novalidate><h2>${a ? 'Redigera akvarium' : 'Nytt akvarium'}</h2>
    <div class="f"><label for="n">Namn</label><input id="n" maxlength="80" autocomplete="off" value="${esc(a?.name)}"></div>
    <div class="f"><label for="de">Kort beskrivning</label><textarea id="de" maxlength="500" placeholder="T.ex. 180 liter, sällskapsakvarium">${esc(a?.desc)}</textarea></div>
    <fieldset><legend>Ikon</legend><div class="chips pick">${AQ_ICONS.map((x, i) =>
      `<label><input type="radio" name="icon" value="${x}" aria-label="Ikon ${i + 1}" ${x === icon ? 'checked' : ''}>${x}</label>`).join('')}</div></fieldset>
    <div class="f"><label for="s">Startdatum</label><input id="s" type="date" value="${a?.start || today()}"></div>
    ${buttons}${a ? `<button type="button" class="btn danger wide" style="margin-top:10px" data-do="delAq" data-id="${esc(a.id)}">Ta bort akvarium</button>` : ''}</form>`, f => {
    const icon = $('[name=icon]:checked', f).value, name = $('#n', f).value.trim(), desc = $('#de', f).value.trim(), start = $('#s', f).value;
    if (!name) throw new Error('Ange ett namn.');
    if (!validDate(start)) throw new Error('Ange ett giltigt startdatum.');
    const d = copy();
    if (a) Object.assign(find(a.id, d), { name, desc, start, icon });
    else d.aquariums.push({ id: crypto.randomUUID(), name, desc, start, icon, entries: [] });
    save(d); toast('Sparat');
  });
}

// Kalender i stället för datumfält: ett klick på en dag räcker. Datumet ligger i ett dolt fält med samma id.
function calendar(c) {
  const v = $('input', c).value, [y, m] = c.dataset.m.split('-').map(Number), t = today();
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const nav = (st, l, txt) => `<button type="button" data-do="calNav" data-step="${st}" aria-label="${l}">${txt}</button>`;
  let g = '';
  for (let d = 1; d <= n; d++) { const iso = `${y}-${pad(m)}-${pad(d)}`;
    g += `<button type="button" data-do="calDay" data-v="${iso}" aria-label="${fmtDate(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}" aria-pressed="${iso === v}"${iso === t ? ' aria-current="date"' : ''}${d === 1 && lead ? ` style="grid-column:${lead + 1}"` : ''}>${d}</button>`; }
  $('.calbody', c).innerHTML = `<div class="head">${nav(-12, 'Föregående år', '«')}${nav(-1, 'Föregående månad', '‹')}<b aria-live="polite">${fmtDate(`${y}-${pad(m)}-01`, { month: 'long', year: 'numeric' })}</b>${nav(1, 'Nästa månad', '›')}${nav(12, 'Nästa år', '»')}</div>
    <div class="grid">${['må', 'ti', 'on', 'to', 'fr', 'lö', 'sö'].map(x => `<span aria-hidden="true">${x}</span>`).join('')}${g}</div>`;
  $('.calval', c.parentNode).textContent = fmtDate(v, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
function calStep(c, st) {
  const [y, m] = c.dataset.m.split('-').map(Number), i = y * 12 + m - 1 + st;
  c.dataset.m = `${String(Math.floor(i / 12)).padStart(4, '0')}-${pad(i % 12 + 1)}`;
  calendar(c);
}

function entryForm(a, e) {
  const field = p => `<div><label for="${p.k}">${ico(p.icon)}${p.name}<small>${p.sub}${p.unit ? `, ${unitOf(p)}` : ''}</small></label><input id="${p.k}" inputmode="decimal" autocomplete="off" value="${e?.[p.k] != null ? String(e[p.k]).replace('.', ',') : ''}"></div>`;
  open_(`<form novalidate><h2>${e ? 'Redigera åtgärd' : 'Ny åtgärd'}</h2><p class="muted" style="margin:-10px 0 12px">${esc(a.name)}</p>
    <div class="f" role="group" aria-labelledby="dl"><span class="lbl" id="dl">Datum: <span class="calval"></span></span>
      <div class="cal" data-m="${(e?.date || today()).slice(0, 7)}"><input type="hidden" id="d" value="${e?.date || today()}"><div class="calbody"></div></div>
      <button type="button" class="btn today" data-do="calToday">I dag</button></div>
    <fieldset><legend>Vad gjorde du?</legend><div class="chips">${Object.entries(ACTIONS).map(([k, l]) =>
      `<label><input type="checkbox" name="act" value="${k}" ${e?.actions.includes(k) ? 'checked' : ''}>${ico(ACTION_ICONS[k])}${l}</label>`).join('')}</div></fieldset>
    <div class="f" id="pf"><label for="pct">Hur mycket vatten byttes? (%, valfritt)</label><input id="pct" inputmode="decimal" autocomplete="off" value="${e?.pct != null ? num(e.pct) : ''}"></div>
    <div class="f" id="of"><label for="ot">Egen åtgärd (valfritt)</label><input id="ot" maxlength="60" autocomplete="off" value="${esc(e?.other)}"></div>
    <fieldset><legend>Mätvärden (valfritt)</legend><div class="two">${PARAMS.slice(0, MAIN).map(field).join('')}</div>
      <details class="more" ${PARAMS.slice(MAIN).some(p => e?.[p.k] != null) ? 'open' : ''}><summary>Fler mätvärden</summary><div class="two">${PARAMS.slice(MAIN).map(field).join('')}</div></details></fieldset>
    <div class="f"><label for="no">Kommentar</label><textarea id="no" maxlength="5000">${esc(e?.note)}</textarea></div>
    ${buttons}${e ? `<button type="button" class="btn danger wide" style="margin-top:10px" data-do="delEn" data-id="${esc(a.id)}" data-entry="${esc(e.id)}">Ta bort åtgärd</button>` : ''}</form>`, f => {
    const read = (id, name, max) => {
      const s = $('#' + id, f).value.trim().replace(',', '.');
      if (!s) return null;
      if (!/^\d+(\.\d+)?$/.test(s) || +s > max) throw new Error(`${name} ska vara ett tal mellan 0 och ${num(max)}.`);
      return Math.round(+s * 1000) / 1000;
    };
    const date = $('#d', f).value;
    if (!validDate(date)) throw new Error('Ange ett giltigt datum.');
    const actions = [...f.querySelectorAll('[name=act]:checked')].map(x => x.value);
    const n = { date, actions, other: actions.includes('annat') ? $('#ot', f).value.trim() : '',
      pct: actions.includes('vatten') ? read('pct', 'Vattenmängd', 100) : null, note: $('#no', f).value.trim() };
    PARAMS.forEach(p => { n[p.k] = read(p.k, p.name, p.max); });
    if (!actions.length && !n.note && PARAMS.every(p => n[p.k] == null)) throw new Error('Välj en åtgärd eller fyll i ett mätvärde eller en kommentar.');
    const d = copy(), t = find(a.id, d);
    if (e) Object.assign(t.entries.find(x => x.id === e.id), n);
    else t.entries.push({ id: crypto.randomUUID(), ...n });
    save(d); toast('Sparat');
  });
  const f = $('form', dlg), sync = () => {
    $('#pf').hidden = !$('[value=vatten]', f).checked; $('#of').hidden = !$('[value=annat]', f).checked;
  };
  f.onchange = sync; sync();
  calendar($('.cal', f));
}

function menu() {
  const last = localStorage.getItem(KEY_BACKUP);
  open_(`<h2>Säkerhetskopiering</h2><p class="muted" style="margin-bottom:14px">Allt sparas bara i den här telefonen. Spara en kopia ibland, så att du inte förlorar historiken om du byter telefon eller rensar webbläsarens data.<br><br>Senaste kopia: ${validDate(last) ? fmtDate(last) : 'aldrig'}</p>
    <div class="stack"><button class="btn primary" data-do="export">Spara kopia till fil</button><button class="btn" data-do="import">Återställ från fil</button><button class="btn" data-do="close">Stäng</button></div>
    <input type="file" id="file" accept=".json,application/json" hidden>`);
  $('#file').onchange = async ev => {
    const file = ev.target.files[0]; ev.target.value = '';
    if (!file) return;
    let d; try { d = clean(JSON.parse(await file.text())); } catch { toast('Filen är inte en giltig säkerhetskopia'); return; }
    const c = x => `${plural(x.aquariums.length, 'akvarium', 'akvarier')} och ${plural(x.aquariums.reduce((s, a) => s + a.entries.length, 0), 'åtgärd', 'åtgärder')}`;
    if (db.aquariums.length && !confirm(`Kopian innehåller ${c(d)}.\n\nDen ersätter allt i appen (${c(db)}). Fortsätta?`)) return;
    try { save(d); dlg.close(); route(); toast('Återställt'); } catch (x) { toast(x.message); }
  };
}
function exportFile() {
  const u = URL.createObjectURL(new Blob([JSON.stringify({ app: 'akvariehistorik', version: 1, ...db }, null, 1)], { type: 'application/json' }));
  const l = document.createElement('a'); l.href = u; l.download = `akvariehistorik-${today()}.json`;
  document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000);
  try { localStorage.setItem(KEY_BACKUP, today()); } catch {}
  dlg.close(); toast('Kopian sparas i Hämtade filer');
}

addEventListener('click', async ev => {
  const b = ev.target.closest('[data-do]'); if (!b) return;
  const a = b.dataset.id && find(b.dataset.id), e = a && b.dataset.entry && a.entries.find(x => x.id === b.dataset.entry);
  switch (b.dataset.do) {
    case 'menu': menu(); break;
    case 'close': dlg.close(); break;
    case 'calNav': { const c = b.closest('.cal'); calStep(c, +b.dataset.step); $(`[data-step="${b.dataset.step}"]`, c).focus(); break; }
    case 'calDay': case 'calToday': { const c = $('.cal', b.closest('.f')), v = b.dataset.v || today();
      $('input', c).value = v; c.dataset.m = v.slice(0, 7); calendar(c); $(`[data-v="${v}"]`, c).focus(); break; }
    case 'aquarium': aquariumForm(a); break;
    case 'entry': entryForm(a, e); break;
    case 'period': period = b.dataset.v === 'all' ? 'all' : +b.dataset.v; { const y = scrollY; route(); scrollTo(0, y); } break;
    case 'export': exportFile(); break;
    case 'import': $('#file').click(); break;
    case 'install': { const p = installEvt; installEvt = null; await p.prompt(); route(); break; }
    case 'delAq':
      if (confirm(`Ta bort ${a.name} och all dess historik (${plural(a.entries.length, 'åtgärd', 'åtgärder')})? Det går inte att ångra.`))
        try { const d = copy(); d.aquariums = d.aquariums.filter(x => x.id !== a.id); save(d); dlg.close(); location.replace('#/'); toast('Borttaget'); } catch (x) { toast(x.message); }
      break;
    case 'delEn':
      if (confirm(`Ta bort åtgärden från ${fmtDate(e.date)}?`))
        try { const d = copy(), t = find(a.id, d); t.entries = t.entries.filter(x => x.id !== e.id); save(d); dlg.close(); route(); toast('Borttagen'); } catch (x) { toast(x.message); }
      break;
  }
});
addEventListener('hashchange', () => { if (dlg.open) dlg.close(); route(); scrollTo(0, 0); });
let lastW = innerWidth;
addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; route(); } });
addEventListener('storage', e => { if (e.key === KEY) { db = load(); if (!dlg.open) route(); } });
// Appen kan ligga öppen över midnatt; "för x dagar sedan" ska stämma när man kommer tillbaka.
document.addEventListener('visibilitychange', () => { if (!document.hidden && !dlg.open) route(); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!dlg.open) route(); });
addEventListener('appinstalled', () => { installEvt = null; if (!dlg.open) route(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
route();
