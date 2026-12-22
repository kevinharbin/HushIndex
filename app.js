import { loadTests, sourceOf } from './data.js';
import { score } from './formula.js';

const $ = id => document.getElementById(id);
const filters = $('filters');
const fmt = s => (s === null ? '–' : s.toFixed(1));

const COLS = [
  ['suppressor', 'Suppressor'], ['ear_score', 'Ear score', 'score'], ['muzzle_score', 'Muzzle score', 'score'],
  ['ammo', 'Ammo'], ['host', 'Host'], ['test_date', 'Test date'], ['tester', 'Tester'],
  ['ear_unwarned', 'Ear unwarned', 'ahu'], ['ear_warned', 'Ear warned', 'ahu'],
  ['muzzle_unwarned', 'Muzzle unwarned', 'ahu'], ['muzzle_warned', 'Muzzle warned', 'ahu'],
];

// Each ammo's place here picks its color (style.css) and shape (mark) on the graph, so add new ones
// at the end. Ammo that isn't listed is drawn as "Other".
const AMMO = ['5.56 NATO', '.308 Win', '.300 BLK SUB', '.300 Win Mag', '9mm', '.22 LR'];
const MULTI = ['ammo', 'host', 'tester'];   // filters that take several choices
const WRAP = ['suppressor', 'host'];   // may take two lines

let tests = [], shown = [];
let sort = { key: 'ear_score', dir: -1 };   // same as DEFAULT_SORT
let axisMax = 100;
let marks = [];

function el(tag, props = {}, ...children) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
}
function svg(tag, attrs = {}, text) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  return e;
}

const scored = t => t.ear_score !== null || t.muzzle_score !== null;
// Tested at one position only: the graph uses that score on both axes, with an asterisk.
const oneSided = t => scored(t) && (t.ear_score === null || t.muzzle_score === null);
const scoreText = t => `Ear ${fmt(t.ear_score)}, muzzle ${fmt(t.muzzle_score)}${oneSided(t) ? '*' : ''}`;

// The filters, sort and view are kept in the address, so a link reopens the same view.
const DEFAULT_SORT = 'ear_score';
function viewUrl() {
  const p = new URLSearchParams([...new FormData(filters)].filter(([, v]) => v.trim()));
  if (sort.key !== DEFAULT_SORT || sort.dir !== firstDir(sort.key)) {
    p.set('sort', sort.key);
    p.set('order', sort.dir > 0 ? 'asc' : 'desc');
  }
  const url = new URL(location);
  url.search = p;
  return url.href;
}
let saving;
function saveView() {
  $('copy-link').hidden = !new URL(viewUrl()).search;   // nothing to share until something is filtered or sorted
  // short wait, because browsers limit how often the address can change
  clearTimeout(saving);
  saving = setTimeout(() => history.replaceState(null, '', viewUrl()), 250);
}
function openView() {
  filters.reset();   // some browsers refill the form on reload
  const p = new URLSearchParams(location.search);
  for (const field of filters.querySelectorAll('input')) {
    if (field.type === 'checkbox') field.checked = p.getAll(field.name).includes(field.value);
    else field.value = p.get(field.name) ?? '';
  }
  const key = p.get('sort');
  if (COLS.some(([k]) => k === key)) sort = { key, dir: { asc: 1, desc: -1 }[p.get('order')] ?? firstDir(key) };
}

function applyFilters() {
  const data = new FormData(filters);
  const f = Object.fromEntries(data);
  const picked = Object.fromEntries(MULTI.map(k => [k, data.getAll(k)]));
  const q = f.q.trim().toLowerCase().replace(/[“”″]/g, '"');   // phones type curly quotes
  const atLeast = (value, min) => min === '' || (value !== null && value >= Number(min));
  shown = tests.filter(t =>
    (!q || `${t.suppressor} ${t.load} ${t.host} ${t.tester}`.toLowerCase().includes(q)) &&
    MULTI.every(k => !picked[k].length || picked[k].includes(t[k])) &&
    (!f.from || t.test_date >= f.from) &&
    (!f.to || t.test_date <= f.to) &&
    atLeast(t.ear_score, f.ear) && atLeast(t.muzzle_score, f.muzzle));
  for (const k of MULTI) {
    const n = picked[k].length;
    filters.querySelector(`[data-key=${k}] b`).textContent = n > 1 ? `${n} selected` : picked[k][0] ?? 'All';
  }
  const active = ['ammo', 'host', 'tester', 'from', 'to', 'ear', 'muzzle'].filter(k => f[k]).length;
  $('more-filters').textContent = active ? `Filters (${active})` : 'Filters';
  $('count').textContent = `${shown.length} of ${tests.length} tests, ${shown.filter(scored).length} with scores`;
  const sources = [...new Set(shown.filter(scored).map(t => sourceOf(t.tester) ?? t.tester))];
  $('mixed').hidden = sources.length < 2;
  $('mixed-names').textContent = sources.join(', ');
  render();
  saveView();
}

function render() {
  const graph = location.hash === '#graph';
  $('table-view').hidden = graph;
  $('sorter').hidden = graph;
  $('graph-view').hidden = !graph;
  $('show-table').setAttribute('aria-pressed', !graph);
  $('show-graph').setAttribute('aria-pressed', graph);
  graph ? renderGraph() : renderTable();
}

function cell(t, k, type) {
  if (k === 'ammo') return el('td', { className: 'wrap ammo' }, t.ammo, t.load && el('span', { className: 'load' }, t.load));
  if (k === 'tester') return el('td', { className: 'wrap' }, el('a', { href: t.test_url, target: '_blank', rel: 'noopener noreferrer' }, t.tester));
  if (type === 'score') return el('td', { className: 'num score' }, fmt(t[k]));
  if (type === 'ahu') return el('td', { className: 'num' }, t[k] === null ? '–' : t[k].toFixed(2));
  return el('td', { className: WRAP.includes(k) ? `wrap ${k}` : '' }, t[k] || '–');
}

// Scores and dates start with the highest or newest; everything else starts from the lowest.
const firstDir = key => (key.endsWith('_score') || key === 'test_date' ? -1 : 1);

function setSort(key, dir) {
  sort = { key, dir };
  renderTable();
  saveView();
}

function renderTable() {
  const { key, dir } = sort;
  $('sort-key').value = key;
  $('sort-dir').textContent = dir > 0 ? '↑' : '↓';
  $('sort-dir').ariaLabel = dir > 0 ? 'Lowest first. Switch to highest first' : 'Highest first. Switch to lowest first';
  const sorted = [...shown].sort((a, b) => {
    const value = t => (key === 'ammo' ? `${t.ammo} ${t.load}` : t[key]);
    const x = value(a), y = value(b);
    if (x === null || y === null) return (x === null) - (y === null);   // blanks last
    return dir * (typeof x === 'number' ? x - y : x.localeCompare(y, undefined, { numeric: true }));
  });
  for (const th of $('head').children) {
    const on = th.dataset.key === key;
    on ? th.setAttribute('aria-sort', dir > 0 ? 'ascending' : 'descending') : th.removeAttribute('aria-sort');
    th.querySelector('span').textContent = on ? (dir > 0 ? '\u00a0↑' : '\u00a0↓') : '';
  }
  $('body').replaceChildren(...sorted.map(t => el('tr', {}, ...COLS.map(([k, label, type]) => {
    const td = cell(t, k, type);
    td.dataset.key = k;
    td.dataset.label = label;
    td.classList.toggle('blank', t[k] === null || t[k] === '');
    return td;
  }))));
  if (!sorted.length) $('body').append(el('tr', {}, el('td', { colSpan: COLS.length }, 'No tests match these filters.')));
}

const slot = t => { const i = AMMO.indexOf(t.ammo); return i < 0 ? AMMO.length : i; };

function mark(i, x, y, size = 1) {   // shape as well as color, so color is never the only cue
  const d = [
    'M-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0Z',
    'M-5.5-5.5h11v11h-11Z',
    'M0-7L7 5.5H-7Z',
    'M0-7L7 0L0 7L-7 0Z',
    'M-2.4-7h4.8v4.6H7v4.8H2.4V7h-4.8V2.4H-7v-4.8h4.6Z',
    'M0-8L2.2-2.8L7.8-2.4L3.5 1.2L4.8 6.7L0 3.8L-4.8 6.7L-3.5 1.2L-7.8-2.4L-2.2-2.8Z',
    'M-3.5-6h7L7 0L3.5 6h-7L-7 0Z',
  ][i];
  return svg('path', { d, class: `mark c${i}`, transform: `translate(${x} ${y}) scale(${size})` });
}

// Grid lines for one axis. Both normally run from 0 to axisMax. A minimum score filter zooms its own
// axis in, from the grid line below the minimum to the one above the highest score in the data.
function axisTicks(name) {
  const min = Number(filters.elements[name].value);
  let from = 0, to = axisMax, step = 10;
  if (min > 0) {
    const best = Math.max(0, ...tests.map(t => t[`${name}_score`] ?? 0));
    const span = best - min;
    step = span > 40 ? 10 : span > 15 ? 5 : 2;
    to = Math.min(100, Math.floor(best / step) * step + step);
    from = Math.max(0, Math.min(to - 2 * step, Math.floor(min / step) * step));
  }
  return Array.from({ length: (to - from) / step + 1 }, (_, i) => from + i * step);
}

function renderGraph() {
  const points = shown.filter(scored);
  const missing = shown.length - points.length;
  $('unplotted').textContent = missing
    ? `${missing} matching ${missing === 1 ? 'test is' : 'tests are'} not plotted because they have no AHAAH results.` : '';

  const used = new Set(tests.map(slot));
  $('legend').replaceChildren(...[...AMMO, 'Other'].map((n, i) => {
    if (!used.has(i)) return '';
    const key = svg('svg', { width: 16, height: 16, viewBox: '-8 -8 16 16', 'aria-hidden': 'true' });
    key.append(mark(i, 0, 0));
    return el('li', {}, key, n);
  }));

  $('star-note').hidden = !points.some(oneSided);

  hideTip();
  $('plot').querySelector('svg')?.remove();
  const W = $('plot').clientWidth, H = Math.max(340, Math.min(560, W * 0.6));
  const m = { l: 52, r: 20, t: 20, b: 48 };
  const xs = axisTicks('muzzle'), ys = axisTicks('ear');
  const x = v => m.l + ((v - xs[0]) / (xs.at(-1) - xs[0])) * (W - m.l - m.r);
  const y = v => H - m.b - ((v - ys[0]) / (ys.at(-1) - ys[0])) * (H - m.t - m.b);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'group', 'aria-label': 'Ear score (vertical) against muzzle score (horizontal)' });
  for (const v of xs) s.append(
    svg('line', { x1: x(v), x2: x(v), y1: H - m.b, y2: m.t, class: v === xs[0] ? 'axis' : 'grid' }),
    svg('text', { x: x(v), y: H - m.b + 18, 'text-anchor': 'middle' }, v));
  for (const v of ys) s.append(
    svg('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: v === ys[0] ? 'axis' : 'grid' }),
    svg('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, v));
  s.append(
    svg('text', { x: (m.l + W - m.r) / 2, y: H - 8, 'text-anchor': 'middle' }, 'Muzzle score (higher = less hazard)'),
    svg('text', { transform: `translate(14 ${(m.t + H - m.b) / 2}) rotate(-90)`, 'text-anchor': 'middle' }, 'Ear score (higher = less hazard)'));
  if (!points.length) s.append(svg('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle' }, shown.length ? 'No matching tests have scores.' : 'No tests match these filters.'));

  const stars = [];   // drawn last, so other marks can't cover them
  marks = points.map(t => {
    const p = { t, x: x(t.muzzle_score ?? t.ear_score), y: y(t.ear_score ?? t.muzzle_score) };
    p.node = mark(slot(t), p.x, p.y, W < 600 ? 0.65 : 1);   // smaller on phones, where points crowd
    p.node.setAttribute('tabindex', 0);
    p.node.setAttribute('role', 'img');
    p.node.setAttribute('aria-label', `${t.suppressor}, ${t.ammo}, ${scoreText(t)}`);
    p.node.addEventListener('focus', () => showTip(p));
    p.node.addEventListener('blur', hideTip);
    s.append(p.node);
    if (oneSided(t)) stars.push(svg('text', { x: p.x + 7, y: p.y - 1, class: 'star', 'aria-hidden': 'true' }, '*'));
    return p;
  });
  s.append(...stars);
  const track = e => {
    const box = s.getBoundingClientRect();
    const dist = p => Math.hypot(p.x - (e.clientX - box.left), p.y - (e.clientY - box.top));
    const near = marks.reduce((a, b) => (a && dist(a) <= dist(b) ? a : b), null);
    near && dist(near) < 24 ? showTip(near) : hideTip();
  };
  s.addEventListener('pointermove', track);
  s.addEventListener('pointerdown', track);
  s.addEventListener('pointerleave', hideTip);
  $('plot').prepend(s);
}

function showTip(p) {
  hideTip();
  const same = marks.filter(o => Math.hypot(o.x - p.x, o.y - p.y) < 3);   // overlapping points
  same.forEach(o => o.node.classList.add('on'));
  const items = same.slice(0, 5).map(({ t }) => el('div', {},
    el('strong', {}, t.suppressor),
    el('span', {}, scoreText(t)),
    el('span', {}, [t.ammo, t.load, t.host].filter(Boolean).join(', ')), el('span', {}, `${t.tester}, ${t.test_date}`)));
  if (same.length > 5) items.push(el('div', {}, `and ${same.length - 5} more here`));
  const tip = $('tip');
  tip.replaceChildren(...items);
  tip.hidden = false;
  const W = $('plot').clientWidth;
  const left = p.x + 14 + tip.offsetWidth > W ? p.x - 14 - tip.offsetWidth : p.x + 14;
  tip.style.left = `${Math.max(4, left)}px`;
  tip.style.top = `${Math.max(4, Math.min(p.y - tip.offsetHeight / 2, $('plot').clientHeight - tip.offsetHeight - 4))}px`;
}
function hideTip() {
  $('tip').hidden = true;
  marks.forEach(o => o.node.classList.remove('on'));
}

function setup() {
  const byName = (a, b) => a.localeCompare(b, undefined, { numeric: true });
  // Based on all tests, not the filtered ones. Only the minimum score filters change the axes (axisTicks).
  const best = Math.max(0, ...tests.flatMap(t => [t.ear_score ?? 0, t.muzzle_score ?? 0]));
  axisMax = best ? Math.min(100, Math.floor(best / 10) * 10 + 10) : 100;
  if (!tests.some(scored)) sort = { key: 'suppressor', dir: 1 };

  const menus = [...filters.querySelectorAll('.multi')];
  for (const menu of menus) {
    const { key } = menu.dataset;
    const values = [...new Set(tests.map(t => t[key]))].sort(byName);
    menu.querySelector('.options').append(...values.map(value =>
      el('label', {}, el('input', { type: 'checkbox', name: key, value }), value)));
    menu.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !menu.open) return;
      menu.open = false;
      menu.querySelector('summary').focus();
    });
  }
  // On phones an open menu pushes the page down, so closing it here would move what's being tapped.
  const phone = matchMedia('(max-width: 720px)');
  const closeMenus = e => menus.forEach(menu => { if (!phone.matches && !menu.contains(e.target)) menu.open = false; });
  addEventListener('pointerdown', closeMenus);
  addEventListener('focusin', closeMenus);
  $('head').append(...COLS.map(([key, label, type]) => {
    const button = el('button', { type: 'button' }, label, el('span', { ariaHidden: 'true' }));
    button.onclick = () => {
      setSort(key, sort.key === key ? -sort.dir : firstDir(key));
    };
    const th = el('th', { scope: 'col', className: type ? 'num' : '' }, button);
    if (type === 'score') {
      const note = el('a', { href: '#how-scores', className: 'ref', title: 'How scores are calculated', ariaLabel: 'Note 1: how scores are calculated' }, '1');
      note.onclick = () => { $('how-scores').open = true; };
      th.replaceChildren(el('div', { className: 'noted' }, button, note));
    }
    th.dataset.key = key;
    return th;
  }));

  if (location.hash === '#how-scores') $('how-scores').open = true;
  $('sort-key').append(...COLS.map(([key, label]) => new Option(label, key)));
  $('sort-key').onchange = e => setSort(e.target.value, firstDir(e.target.value));
  $('sort-dir').onclick = () => setSort(sort.key, -sort.dir);
  $('copy-link').onclick = async () => {
    const button = $('copy-link'), label = 'Copy link';
    try {
      await navigator.clipboard.writeText(viewUrl());
      button.textContent = 'Link copied';
      setTimeout(() => { button.textContent = label; }, 2000);
    } catch {
      prompt('Copy this link:', viewUrl());
    }
  };
  $('more-filters').onclick = () => {
    const open = filters.classList.toggle('open');
    $('more-filters').setAttribute('aria-expanded', open);
  };
  openView();
  filters.addEventListener('input', applyFilters);
  filters.addEventListener('reset', () => setTimeout(applyFilters));
  filters.addEventListener('submit', e => e.preventDefault());
  $('show-table').onclick = () => { location.hash = 'table'; };
  $('show-graph').onclick = () => { location.hash = 'graph'; };
  addEventListener('hashchange', render);
  addEventListener('resize', () => { if (location.hash === '#graph') renderGraph(); });
  applyFilters();
}

function showErrors(title, list = []) {
  $('errors').replaceChildren(el('p', {}, el('strong', {}, title)), ...list.map(e => el('p', {}, e)));
  $('errors').hidden = false;
}

$('equation').textContent = score.toString();
try {
  const res = await fetch('data/tests.csv', { cache: 'no-cache' });
  if (!res.ok) throw new Error(`data/tests.csv returned ${res.status}`);
  const { rows, errors } = loadTests(await res.text());
  tests = rows;
  if (errors.length) showErrors('Some rows in data/tests.csv were skipped:', errors);
  setup();
} catch (e) {
  showErrors('The test data could not be loaded.', [e.message]);
}
