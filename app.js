import { loadTests, sourceOf } from './data.js';
import { score } from './formula.js';
import { searchable, searchFor } from './search.js';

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
const AMMO = ['5.56 NATO', '.308 Win', '.300 BLK SUB', '.300 Win Mag', '9mm SUB', '.22 LR'];
const MULTI = ['ammo', 'host', 'tester'];   // filters that take several choices
const WRAP = ['suppressor', 'host'];   // may take two lines

let tests = [], shown = [];
let sort = { key: 'ear_score', dir: -1 };   // same as DEFAULT_SORT
let axisMax = 100;
let zoom = { muzzle: null, ear: null };   // [lowest, highest] score on that graph axis, or null for all of it
let picks = [];   // suppressors highlighted on the graph, numbered in the order they were picked
let marks = [];
let pinned = null;   // the graph point whose details were clicked open, so its links can be used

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
  for (const k in zoom) if (zoom[k]) p.set(`${k}_range`, zoom[k].join('-'));
  for (const name of picks) p.append('highlight', name);
  const url = new URL(location);
  url.search = p;
  return url.href;
}
let saving;
function saveView() {
  // nothing to share or reset until something is filtered, sorted, zoomed or highlighted
  $('copy-link').hidden = $('reset-view').hidden = !new URL(viewUrl()).search;
  // short wait, because browsers limit how often the address can change
  clearTimeout(saving);
  saving = setTimeout(() => history.replaceState(null, '', viewUrl()), 250);
}
function openView() {
  filters.reset();   // some browsers refill the form on reload
  const p = new URLSearchParams(location.search);
  if (!tests.some(t => t.ammo === '9mm')) for (const v of p.getAll('ammo')) if (v === '9mm') p.append('ammo', '9mm SUB');   // links shared before the 9mm tests were relabelled
  for (const field of filters.querySelectorAll('input')) {
    if (field.type === 'checkbox') field.checked = p.getAll(field.name).includes(field.value);
    else field.value = p.get(field.name) ?? '';
  }
  for (const k in zoom) {
    const [, lo, hi] = /^(\d+)-(\d+)$/.exec(p.get(`${k}_range`)) ?? [];
    if (lo !== undefined && hi - lo >= MIN_SPAN && hi <= axisMax) setZoom(k, Number(lo), Number(hi));
  }
  const names = p.getAll('highlight').map(sameName);
  const boxes = [...$('highlight').querySelectorAll('[type=checkbox]')];
  for (const box of boxes) box.checked = names.includes(sameName(box.value));
  picks = boxes.filter(b => b.checked).map(b => b.value).sort((a, b) => names.indexOf(sameName(a)) - names.indexOf(sameName(b)));
  const key = p.get('sort');
  if (COLS.some(([k]) => k === key)) sort = { key, dir: { asc: 1, desc: -1 }[p.get('order')] ?? firstDir(key) };
}

function applyFilters() {
  const data = new FormData(filters);
  const f = Object.fromEntries(data);
  const picked = Object.fromEntries(MULTI.map(k => [k, data.getAll(k)]));
  const found = searchFor(f.q);
  const atLeast = (value, min) => min === '' || (value !== null && value >= Number(min));
  shown = tests.filter(t =>
    found(t.words) &&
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
  const withScores = shown.filter(scored).length;
  $('count').textContent = (shown.length < tests.length ? `${shown.length} of ${tests.length} tests` : `${tests.length} tests`)
    + (withScores < shown.length ? `, ${withScores} with scores` : '');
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

const testLink = t => el('a', { href: t.test_url, target: '_blank', rel: 'noopener noreferrer' }, t.tester);

function cell(t, k, type) {
  if (k === 'ammo') return el('td', { className: 'wrap ammo' }, t.ammo, t.load && el('span', { className: 'load' }, t.load));
  if (k === 'tester') return el('td', { className: 'wrap tester' }, testLink(t));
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

// Grips beside each axis zoom the graph. They don't filter: tests outside the range are just not drawn.
const MIN_SPAN = 5;
const range = k => zoom[k] ?? [0, axisMax];
const inZoom = p => ['muzzle', 'ear'].every(k => p[k] >= range(k)[0] && p[k] <= range(k)[1]);
function setZoom(k, lo, hi) {
  zoom[k] = lo <= 0 && hi >= axisMax ? null : [lo, hi];
}
let drawing;
function zoomTo(k, lo, hi) {
  setZoom(k, lo, hi);
  cancelAnimationFrame(drawing);
  drawing = requestAnimationFrame(() => { renderGraph(); saveView(); });
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function moveGrip(k, end, v) {
  const [lo, hi] = range(k);
  v = Math.round(v);
  end ? zoomTo(k, lo, clamp(v, lo + MIN_SPAN, axisMax)) : zoomTo(k, clamp(v, 0, hi - MIN_SPAN), hi);
}

function setupZoom() {
  for (const k in zoom) {
    const track = el('div', { className: `zoom ${k}` });
    const scoreAt = e => {
      const b = track.getBoundingClientRect();
      return axisMax * (k === 'ear' ? (b.bottom - e.clientY) / b.height : (e.clientX - b.left) / b.width);
    };
    const drag = (node, start, move) => {
      node.onpointerdown = e => {
        if (e.button) return;
        const from = start(e);
        node.setPointerCapture(e.pointerId);
        node.onpointermove = ev => move(ev, from);
      };
      node.onpointerup = node.onpointercancel = () => { node.onpointermove = null; };
    };
    // The bar between the grips slides the whole range along.
    const bar = el('div', { className: 'span' });
    drag(bar, e => ({ at: scoreAt(e), was: range(k) }), (e, { at, was: [lo, hi] }) => {
      const by = clamp(Math.round(scoreAt(e) - at), -lo, axisMax - hi);
      zoomTo(k, lo + by, hi + by);
    });
    const grips = ['Lowest', 'Highest'].map((name, end) => {
      const grip = el('div', { className: 'grip', tabIndex: 0, title: `Drag to zoom the ${k} axis` });
      grip.setAttribute('role', 'slider');
      grip.setAttribute('aria-label', `${name} ${k} score on the graph`);
      grip.setAttribute('aria-orientation', k === 'ear' ? 'vertical' : 'horizontal');
      drag(grip, e => scoreAt(e) - range(k)[end], (e, off) => moveGrip(k, end, scoreAt(e) - off));
      grip.onkeydown = e => {
        const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10, Home: -999, End: 999 }[e.key];
        if (!by) return;
        e.preventDefault();
        moveGrip(k, end, range(k)[end] + by);
      };
      return grip;
    });
    track.append(bar, ...grips);
    $('plot').append(track);
  }
  $('reset-zoom').onclick = () => {
    zoom = { muzzle: null, ear: null };
    renderGraph();
    saveView();
  };
}

function placeGrips(W, H, m) {
  for (const k in zoom) {
    const track = $('plot').querySelector(`.zoom.${k}`), [lo, hi] = range(k);
    const pct = v => `${(v / axisMax) * 100}%`;
    const up = k === 'ear';
    Object.assign(track.style, up
      ? { left: '4px', top: `${m.t}px`, height: `${H - m.t - m.b}px` }
      : { left: `${m.l}px`, top: `${H - 26}px`, width: `${W - m.l - m.r}px` });
    const [bar, ...grips] = track.children;
    bar.style.pointerEvents = zoom[k] ? '' : 'none';   // nothing to slide, so let swipes scroll the page
    Object.assign(bar.style, up ? { bottom: pct(lo), height: pct(hi - lo) } : { left: pct(lo), width: pct(hi - lo) });
    grips.forEach((g, end) => {
      g.style[up ? 'bottom' : 'left'] = pct([lo, hi][end]);
      g.setAttribute('aria-valuemin', end ? lo + MIN_SPAN : 0);
      g.setAttribute('aria-valuemax', end ? axisMax : hi - MIN_SPAN);
      g.setAttribute('aria-valuenow', [lo, hi][end]);
    });
  }
}

// Highlighting fades every other suppressor. It doesn't filter: the rest stay on the graph in gray.
const sameName = s => s.toLowerCase();   // testers capitalize some names differently from year to year
const pickOf = t => picks.findIndex(name => sameName(name) === sameName(t.suppressor));
function setupHighlight(byName) {
  const menu = $('highlight'), find = menu.querySelector('[type=search]');
  const names = new Map(tests.filter(scored).map(t => [sameName(t.suppressor), t.suppressor]));
  const labels = [...names.values()].sort(byName).map(value =>
    el('label', {}, el('input', { type: 'checkbox', value }), value));
  const words = labels.map(label => searchable(label.textContent));
  const none = el('p', { className: 'hint', hidden: true }, 'No suppressors match.');
  menu.querySelector('.options').append(...labels, none);
  find.oninput = () => {
    const found = searchFor(find.value);
    labels.forEach((label, i) => { label.hidden = !found(words[i]); });
    none.hidden = labels.some(label => !label.hidden);
  };
  menu.onchange = e => { if (e.target.type === 'checkbox') pick(e.target.value, e.target.checked); };
}
function pick(name, on) {
  picks = on ? [...picks, name] : picks.filter(n => n !== name);
  for (const box of $('highlight').querySelectorAll('[type=checkbox]')) if (box.value === name) box.checked = on;
  renderGraph();
  saveView();
}
function renderPicks(points) {
  $('highlight').querySelector('b').textContent = picks.length > 1 ? `${picks.length} selected` : picks[0] ?? 'None';
  $('picks').replaceChildren(...picks.map((name, i) => {
    const n = points.filter(p => pickOf(p.t) === i).length;
    const button = el('button', { type: 'button', title: 'Remove highlight' },
      el('strong', {}, i + 1), ` ${name} `, el('span', {}, n ? `${n} ${n === 1 ? 'test' : 'tests'}` : 'none in this view'), el('span', { ariaHidden: 'true' }, ' ×'));
    button.setAttribute('aria-label', `${button.textContent.replace(' ×', '')}. Remove highlight`);
    button.onclick = () => { pick(name, false); ($('picks').querySelector('button') ?? $('highlight').querySelector('summary')).focus(); };
    return el('li', {}, button);
  }));
}
// Puts each number on whichever side of its mark is least crowded by other highlighted marks and numbers.
function numberPicks(list, W, H, m) {
  const taken = list.map(p => [p.x, p.y]);
  return list.map(p => {
    const n = String(pickOf(p.t) + 1);
    const spots = [[13, 0], [-13, 0], [0, -14], [0, 14], [11, -11], [-11, -11], [11, 11], [-11, 11]].map(([dx, dy]) => [p.x + dx, p.y + dy]);
    const crowd = ([x, y]) => (x < m.l + 5 || x > W - 5 || y < 8 || y > H - m.b - 6 ? 99 : 0) +
      taken.reduce((sum, [a, b]) => sum + Math.max(0, 14 - Math.hypot(a - x, b - y)), 0);
    const best = spots.reduce((a, b) => (crowd(b) < crowd(a) - 0.01 ? b : a));
    taken.push(best);
    return svg('text', { x: best[0], y: best[1] + 4.5, 'text-anchor': 'middle', class: 'number', 'aria-hidden': 'true' }, n);
  });
}

function axisTicks([lo, hi]) {
  const span = hi - lo, step = span > 40 ? 10 : span > 15 ? 5 : span > 8 ? 2 : 1;
  const ticks = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v);
  return ticks;
}

function renderGraph() {
  const all = shown.filter(scored).map(t => ({ t, muzzle: t.muzzle_score ?? t.ear_score, ear: t.ear_score ?? t.muzzle_score }));
  const points = all.filter(inZoom);
  const missing = shown.length - all.length, outside = all.length - points.length;
  $('zoomed').hidden = !zoom.ear && !zoom.muzzle;
  $('outside').textContent = outside ? `${outside} matching ${outside === 1 ? 'test is' : 'tests are'} outside the zoomed range.` : 'Zoomed in.';
  $('unplotted').textContent = missing
    ? `${missing} matching ${missing === 1 ? 'test is' : 'tests are'} not plotted because they have no AHAAH results.` : '';

  const used = new Set(tests.map(slot));
  $('legend').replaceChildren(...[...AMMO, 'Other'].map((n, i) => {
    if (!used.has(i)) return '';
    const key = svg('svg', { width: 16, height: 16, viewBox: '-8 -8 16 16', 'aria-hidden': 'true' });
    key.append(mark(i, 0, 0));
    return el('li', {}, key, n);
  }));

  renderPicks(points);
  if (picks.length) points.sort((a, b) => (pickOf(a.t) >= 0) - (pickOf(b.t) >= 0));   // highlighted ones drawn on top
  $('star-note').hidden = !points.some(p => oneSided(p.t));

  unpin();
  $('plot').querySelector('svg')?.remove();
  const W = $('plot').clientWidth, H = Math.max(340, Math.min(560, W * 0.6));
  const m = { l: 78, r: 20, t: 20, b: 76 };   // the left and bottom have room for the zoom grips
  const [x0, x1] = range('muzzle'), [y0, y1] = range('ear');
  const x = v => m.l + ((v - x0) / (x1 - x0)) * (W - m.l - m.r);
  const y = v => H - m.b - ((v - y0) / (y1 - y0)) * (H - m.t - m.b);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'group', 'aria-label': 'Ear score (vertical) against muzzle score (horizontal)' });
  for (const v of axisTicks([x0, x1])) s.append(
    svg('line', { x1: x(v), x2: x(v), y1: H - m.b, y2: m.t, class: 'grid' }),
    svg('text', { x: x(v), y: H - m.b + 18, 'text-anchor': 'middle' }, v));
  for (const v of axisTicks([y0, y1])) s.append(
    svg('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: 'grid' }),
    svg('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, v));
  s.append(
    svg('line', { x1: m.l, x2: m.l, y1: H - m.b, y2: m.t, class: 'axis' }),
    svg('line', { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b, class: 'axis' }));
  s.append(
    svg('text', { x: (m.l + W - m.r) / 2, y: H - 38, 'text-anchor': 'middle' }, 'Muzzle score (higher = less hazard)'),
    svg('text', { transform: `translate(42 ${(m.t + H - m.b) / 2}) rotate(-90)`, 'text-anchor': 'middle' }, 'Ear score (higher = less hazard)'));
  if (!points.length) s.append(svg('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle' }, outside ? 'All matching tests are outside the zoomed range.' : shown.length ? 'No matching tests have scores.' : 'No tests match these filters.'));

  const stars = [];   // drawn last, so other marks can't cover them
  marks = points.map(({ t, muzzle, ear }) => {
    const p = { t, x: x(muzzle), y: y(ear) };
    p.faded = picks.length > 0 && pickOf(t) < 0;
    p.node = mark(slot(t), p.x, p.y, W >= 600 ? 1 : picks.length && !p.faded ? 0.9 : 0.65);   // smaller on phones, where points crowd
    p.node.classList.toggle('faded', p.faded);
    p.node.setAttribute('tabindex', 0);
    p.node.setAttribute('role', 'button');
    p.node.setAttribute('aria-label', `${t.suppressor}, ${t.ammo}, ${scoreText(t)}`);
    p.node.addEventListener('focus', () => { if (pinned !== p) { unpin(); showTip(p); } });
    p.node.addEventListener('blur', hideTip);
    p.node.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      pin(p);
      $('tip').querySelector('a').focus();
    });
    s.append(p.node);
    if (oneSided(t)) stars.push(svg('text', { x: p.x + 7, y: p.y - 1, class: p.faded ? 'star faded' : 'star', 'aria-hidden': 'true' }, '*'));
    return p;
  });
  s.append(...stars, ...numberPicks(picks.length ? marks.filter(p => !p.faded) : [], W, H, m));
  const nearest = e => {
    const box = s.getBoundingClientRect();
    const dist = p => Math.hypot(p.x - (e.clientX - box.left), p.y - (e.clientY - box.top));
    const near = marks.reduce((a, b) => (a && dist(a) <= dist(b) ? a : b), null);
    return near && dist(near) < 24 ? near : null;
  };
  const track = e => { const near = nearest(e); near ? showTip(near) : hideTip(); };
  s.addEventListener('pointermove', track);
  s.addEventListener('pointerdown', track);
  s.addEventListener('pointerleave', hideTip);
  s.addEventListener('click', e => { const near = nearest(e); if (near) pin(near); });
  $('plot').prepend(s);
  placeGrips(W, H, m);
}

// Hovering shows a point's details. Clicking keeps them open until the next click elsewhere.
function pin(p) {
  unpin();
  showTip(p);
  pinned = p;
  $('tip').classList.add('pinned');
}
function unpin() {
  pinned = null;
  $('tip').classList.remove('pinned');
  hideTip();
}

function showTip(p) {
  if (pinned) return;
  hideTip();
  const same = marks.filter(o => Math.hypot(o.x - p.x, o.y - p.y) < 3)   // overlapping points
    .sort((a, b) => a.faded - b.faded);
  same.forEach(o => o.node.classList.add('on'));
  const items = same.slice(0, 5).map(({ t }) => el('div', {},
    el('strong', {}, t.suppressor),
    el('span', {}, scoreText(t)),
    el('span', {}, [t.ammo, t.load, t.host].filter(Boolean).join(', ')), el('span', {}, testLink(t), `, ${t.test_date}`)));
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
  if (pinned) return;
  $('tip').hidden = true;
  marks.forEach(o => o.node.classList.remove('on'));
}

function setup() {
  for (const t of tests) t.words = searchable(t.suppressor, t.ammo, t.load, t.host);
  const byName = (a, b) => a.localeCompare(b, undefined, { numeric: true });
  // Based on all tests, not the filtered ones, so filtering never moves a point.
  const best = Math.max(0, ...tests.flatMap(t => [t.ear_score ?? 0, t.muzzle_score ?? 0]));
  axisMax = best ? Math.min(100, Math.floor(best / 10) * 10 + 10) : 100;
  if (!tests.some(scored)) sort = { key: 'suppressor', dir: 1 };
  const startSort = { ...sort };

  setupHighlight(byName);
  for (const menu of filters.querySelectorAll('.multi')) {
    const { key } = menu.dataset;
    const values = [...new Set(tests.map(t => t[key]))].sort(byName);
    menu.querySelector('.options').append(...values.map(value =>
      el('label', {}, el('input', { type: 'checkbox', name: key, value }), value)));
  }
  const menus = [...document.querySelectorAll('.multi')];
  for (const menu of menus) {
    menu.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !menu.open) return;
      menu.open = false;
      menu.querySelector('summary').focus();
    });
  }
  // On phones an open menu pushes the page down, so closing it here would move what's being tapped.
  const phone = matchMedia('(max-width: 1000px)');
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
  $('reset-view').onclick = () => {
    sort = { ...startSort };
    zoom = { muzzle: null, ear: null };
    picks = [];
    for (const box of $('highlight').querySelectorAll('[type=checkbox]')) box.checked = false;
    filters.reset();   // redraws
    $(location.hash === '#graph' ? 'show-graph' : 'show-table').focus();   // this button is about to be hidden
  };
  $('more-filters').onclick = () => {
    const open = filters.classList.toggle('open');
    $('more-filters').setAttribute('aria-expanded', open);
  };
  setupZoom();
  openView();
  filters.addEventListener('input', applyFilters);
  filters.addEventListener('reset', () => setTimeout(applyFilters));
  filters.addEventListener('submit', e => e.preventDefault());
  $('show-table').onclick = () => { location.hash = 'table'; };
  $('show-graph').onclick = () => { location.hash = 'graph'; };
  addEventListener('pointerdown', e => { if (pinned && !$('tip').contains(e.target)) unpin(); }, true);
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !pinned) return;
    const { node } = pinned;
    unpin();
    node.focus();
  });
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
