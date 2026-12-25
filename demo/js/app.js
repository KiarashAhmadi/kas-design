// Wallpaper studio: state, artwork, and the wiring between the studio's controls.

import { createGlass } from './glass.js';
import { DESIGNS, PALETTES, EXPORT_SIZES } from './art.js';
import { applySeed } from './color.js';
import { Spring, setTuning, getTuningName } from './motion.js';
import * as ui from './controls.js';
import { buildPlayground } from './playground.js';

const { h, icon } = ui;
const $ = (selector) => document.querySelector(selector);
const root = document.documentElement;
const small = matchMedia('(max-width: 767px)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const store = {
  get(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage may be unavailable; the studio still works for this visit */
    }
  },
};

const DEFAULTS = { design: 0, palette: 0, seed: 1.37, detail: 50, angle: 0, grain: true, size: 'desktop', x: 0, y: 0, zoom: 100 };
const state = { ...DEFAULTS, ...store.get('glg.studio', {}) };
let favorites = store.get('glg.favorites', []);
let theme = store.get('glg.theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
root.dataset.theme = theme;

// Where glass cannot be drawn, the studio runs on its solid forms and says so.
const saySolid = () => ui.toast({ title: 'Showing solid surfaces', desc: 'This browser cannot draw real glass.', duration: 9000 });
const glass = createGlass({
  base: $('#base'), bars: $('#bars'), over: $('#over'), app: $('#app'), scrim: $('#scrim'),
  onFail: saySolid,
  // A device that cannot keep up is offered the solid forms, once, and only while at rest.
  onSlow() {
    if (store.get('glg.surfaces', null)) return;
    ui.toast({ title: 'Glass is running slowly here', desc: 'Solid surfaces will feel smoother on this device.', duration: 12000, action: { label: 'Use solid', run: () => setSurfaces('solid') } });
  },
});
ui.bindGlass(glass);

// ── Artwork ──────────────────────────────────────────────────────────────────────────────────────

// The view glides on springs; dragging and scrolling set it directly.
const viewX = new Spring(state.x, 'spatialSlow', pushArt, 0.0004);
const viewY = new Spring(state.y, 'spatialSlow', pushArt, 0.0004);
const viewZoom = new Spring(state.zoom / 100, 'spatialSlow', pushArt, 0.0005);

function pushArt() {
  glass?.setArt({
    design: state.design,
    colors: PALETTES[state.palette].colors,
    seed: state.seed,
    detail: state.detail / 100,
    angle: state.angle,
    grain: state.grain,
    view: { x: viewX.value, y: viewY.value, zoom: Math.max(0.05, viewZoom.value) },
  });
}

function describe() {
  const name = `${DESIGNS[state.design].name} · ${PALETTES[state.palette].label}`;
  $('#art-name').textContent = name;
  $('#artboard').setAttribute('aria-label', `Wallpaper: ${DESIGNS[state.design].name} in ${PALETTES[state.palette].label}, at ${state.zoom}% zoom`);
}

function commit() {
  pushArt();
  describe();
  store.set('glg.studio', state);
}

function setView(x, y, zoom, immediate = false) {
  state.x = x;
  state.y = y;
  state.zoom = Math.round(clamp(zoom, 50, 400));
  viewX.set(x, immediate);
  viewY.set(y, immediate);
  viewZoom.set(state.zoom / 100, immediate);
  controls.zoom.set(state.zoom, { silent: true, exact: true });
  describe();
  store.set('glg.studio', state);
}

/** Applies a whole saved state, or part of one, and brings every control in line with it. */
function load(next) {
  Object.assign(state, next);
  controls.designs.select(String(state.design), { silent: true });
  controls.palettes.set(String(state.palette));
  controls.detail.set(state.detail, { silent: true });
  controls.angle.set(state.angle, { silent: true });
  controls.grain.set(state.grain);
  controls.size.set(state.size);
  applySeed(PALETTES[state.palette].seed, theme === 'dark');
  setView(state.x, state.y, state.zoom);
  commit();
  glass?.refresh();
}

// ── Controls ─────────────────────────────────────────────────────────────────────────────────────

const paletteBox = $('#palettes');
PALETTES.forEach((p, i) => {
  paletteBox.append(h('button', { class: 'chip', type: 'button', role: 'radio', 'data-value': String(i), 'aria-checked': String(i === state.palette) }, h('span', { class: 'swatch', style: `background:${p.seed}` }), p.label));
});
$('#detail').dataset.value = state.detail;
$('#angle').dataset.value = state.angle;
$('#zoom').dataset.value = state.zoom;
$('#grain input').checked = state.grain;
for (const tab of $('#designs').querySelectorAll('[role=radio]')) tab.setAttribute('aria-checked', String(+tab.dataset.value === state.design));

const mounted = ui.mount(document);
const controls = {
  nav: mounted.get($('#nav')),
  designs: mounted.get($('#designs')),
  families: mounted.get($('#families')),
  detail: mounted.get($('#detail')),
  angle: mounted.get($('#angle')),
  grain: mounted.get($('#grain')),
  zoom: mounted.get($('#zoom')),
  tuning: mounted.get($('#tuning')),
  palettes: ui.Group(paletteBox),
  size: ui.Select($('#size'), { options: EXPORT_SIZES, value: state.size }),
};
ui.initToasts();
if (!glass) saySolid();

$('#designs').addEventListener('change', (e) => {
  state.design = +e.detail.value;
  commit();
});
paletteBox.addEventListener('change', (e) => {
  state.palette = +e.detail.value;
  applySeed(PALETTES[state.palette].seed, theme === 'dark');
  commit();
  glass?.refresh();
});
$('#detail').addEventListener('change', (e) => {
  state.detail = e.detail.value;
  commit();
});
$('#angle').addEventListener('change', (e) => {
  state.angle = e.detail.value;
  commit();
});
$('#grain input').addEventListener('change', (e) => {
  state.grain = e.target.checked;
  commit();
});
$('#size').addEventListener('change', (e) => {
  state.size = e.detail.value;
  commit();
});
$('#zoom').addEventListener('change', (e) => setView(state.x, state.y, e.detail.value));
$('#reset-btn').addEventListener('click', () => setView(0, 0, 100));

function newVariation() {
  state.seed = +(Math.random() * 20).toFixed(3);
  commit();
  viewZoom.kick(-0.9);
  ui.announce('New variation');
}
$('#new-btn').addEventListener('click', newVariation);

// ── Moving around the wallpaper ──────────────────────────────────────────────────────────────────

const board = $('#artboard');

// Screen pixels to art units, following the artwork's rotation.
function toArt(dx, dy, zoom) {
  const a = (state.angle * Math.PI) / 180;
  const k = 1 / (innerHeight * zoom);
  return [(Math.cos(a) * dx - Math.sin(a) * dy) * k, (Math.sin(a) * dx + Math.cos(a) * dy) * k];
}

// One pointer pans. Two pointers pinch to zoom.
const touches = new Map();
let pan = null;
let pinch = null;
const spread = () => {
  const [a, b] = [...touches.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
};
const startPan = (x, y) => (pan = { px: x, py: y, x: state.x, y: state.y });
board.addEventListener('pointerdown', (e) => {
  if (e.button) return;
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  board.setPointerCapture(e.pointerId);
  board.dataset.panning = 'true';
  if (touches.size === 2) {
    pan = null;
    pinch = { spread: spread(), zoom: state.zoom };
  } else if (touches.size === 1) startPan(e.clientX, e.clientY);
});
board.addEventListener('pointermove', (e) => {
  if (!touches.has(e.pointerId)) return;
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && touches.size === 2) setView(state.x, state.y, (pinch.zoom * spread()) / Math.max(1, pinch.spread), true);
  else if (pan) {
    const [dx, dy] = toArt(e.clientX - pan.px, e.clientY - pan.py, state.zoom / 100);
    setView(pan.x - dx, pan.y - dy, state.zoom, true);
  }
});
for (const type of ['pointerup', 'pointercancel']) {
  board.addEventListener(type, (e) => {
    touches.delete(e.pointerId);
    pinch = pan = null;
    // Lifting one finger of a pinch carries on as a pan with the other.
    if (touches.size === 1) startPan(...Object.values([...touches.values()][0]));
    else if (!touches.size) delete board.dataset.panning;
  });
}
board.addEventListener('wheel', (e) => {
  e.preventDefault();
  const before = state.zoom / 100;
  const after = clamp(before * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), 0.5, 4);
  // Keep the point under the pointer where it is.
  const ox = e.clientX - innerWidth / 2;
  const oy = e.clientY - innerHeight / 2;
  const [bx, by] = toArt(ox, oy, before);
  const [ax, ay] = toArt(ox, oy, after);
  setView(state.x + bx - ax, state.y + by - ay, after * 100, true);
}, { passive: false });
board.addEventListener('keydown', (e) => {
  const stepPx = 60;
  const move = { ArrowLeft: [-stepPx, 0], ArrowRight: [stepPx, 0], ArrowUp: [0, -stepPx], ArrowDown: [0, stepPx] }[e.key];
  if (move) {
    const [dx, dy] = toArt(move[0], move[1], state.zoom / 100);
    setView(state.x + dx, state.y + dy, state.zoom);
  } else if (e.key === '+' || e.key === '=') setView(state.x, state.y, state.zoom + 25);
  else if (e.key === '-') setView(state.x, state.y, state.zoom - 25);
  else if (e.key === '0') setView(0, 0, 100);
  else return;
  e.preventDefault();
});

// ── Favorites ────────────────────────────────────────────────────────────────────────────────────

const favoritesBtn = $('#favorites-btn');

function showFavoriteCount() {
  const badge = $('#favorites-count');
  badge.hidden = !favorites.length;
  badge.textContent = favorites.length;
  favoritesBtn.setAttribute('aria-label', favorites.length ? `Favorites, ${favorites.length} saved` : 'Favorites');
}

function setFavorites(next) {
  favorites = next;
  store.set('glg.favorites', favorites);
  showFavoriteCount();
  favoritesPopover.refresh();
}

// Removing favorites is easy to undo, so it needs no dialog, only a way back.
function removeFavorites(which, title, desc) {
  const before = favorites;
  setFavorites(favorites.filter((f) => !which(f)));
  ui.toast({ title, desc, action: { label: 'Undo', run: () => setFavorites(before) } });
}

function saveFavorite() {
  if (!glass) return;
  const before = favorites;
  const name = `${PALETTES[state.palette].label} ${DESIGNS[state.design].label.toLowerCase()}`;
  setFavorites([{ id: Date.now(), name, state: { ...state }, thumb: glass.exportArt(288, 180).toDataURL('image/jpeg', 0.82) }, ...favorites].slice(0, 12));
  ui.toast({ title: 'Saved to favorites', desc: name, action: { label: 'Undo', run: () => setFavorites(before) } });
}
$('#save-btn').addEventListener('click', saveFavorite);

const favoritesPopover = ui.Popover(favoritesBtn, {
  label: 'Favorites',
  build(el, api) {
    el.append(h('h2', { class: 'title-m', text: 'Favorites' }));
    if (!favorites.length) {
      el.append(h('p', { class: 'empty' }, icon('favorite'), 'Nothing saved yet. Press Save to keep a wallpaper here.'));
      return;
    }
    el.append(
      h('div', { class: 'fav-grid' }, favorites.map((f) =>
        h('div', { class: 'fav' },
          h('button', { class: 'fav-pick', type: 'button', 'aria-label': `Open ${f.name}`, onclick: () => (api.close(), load(f.state)) }, h('img', { src: f.thumb, alt: '' })),
          h('button', { class: 'fav-remove', type: 'button', 'aria-label': `Remove ${f.name}`, onclick: () => removeFavorites((o) => o === f, 'Favorite removed', f.name) }, icon('close')),
        ),
      )),
      h('div', { class: 'popover-foot' },
        h('button', {
          class: 'btn btn-sm btn-text', type: 'button', text: 'Clear favorites',
          onclick() {
            const n = favorites.length;
            api.close();
            removeFavorites(() => true, 'Favorites cleared', `${n} ${n === 1 ? 'wallpaper' : 'wallpapers'} removed`);
          },
        }),
      ),
    );
  },
});

// ── Export ───────────────────────────────────────────────────────────────────────────────────────

async function exportWallpaper() {
  if (!glass) throw new Error('Rendering is unavailable');
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const [w, ht] = EXPORT_SIZES.find((s) => s.id === state.size).size || [Math.round(innerWidth * ratio), Math.round(innerHeight * ratio)];
  const canvas = glass.exportArt(w, ht);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const link = h('a', { href: URL.createObjectURL(blob), download: `${DESIGNS[state.design].id}-${PALETTES[state.palette].id}-${canvas.width}x${canvas.height}.png` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  ui.toast({ title: 'Wallpaper exported', desc: `${canvas.width} × ${canvas.height} PNG` });
}

ui.ActionPill($('#export'), {
  labels: { idle: 'Export', working: 'Exporting…', success: 'Exported', error: 'Try again', failed: 'The export failed.' },
  icons: { idle: 'download', working: 'downloading', success: 'check', error: 'error' },
  run: exportWallpaper,
});

// ── Search ───────────────────────────────────────────────────────────────────────────────────────

const catalog = [
  ...DESIGNS.flatMap((d, design) => PALETTES.map((p, palette) => ({ label: `${p.label} ${d.label.toLowerCase()}`, hint: d.name, icon: 'wallpaper', kind: 'designs', apply: { design, palette } }))),
  ...PALETTES.map((p, palette) => ({ label: p.label, hint: 'Palette', icon: 'palette', kind: 'palettes', apply: { palette } })),
];

const topbar = $('#topbar');
const searchBtn = $('#search-btn');
const search = ui.Search($('#search'), {
  shortcut: true,
  // On small layouts the pill takes the top bar's place while it is open.
  reveal: () => small.matches && setSearching(true),
  onClose() {
    if (topbar.dataset.searching === undefined) return;
    setSearching(false);
    searchBtn.focus({ preventScroll: true });
  },
  placeholder: 'Search designs and palettes',
  scopes: [{ id: 'all', label: 'All' }, { id: 'designs', label: 'Designs' }, { id: 'palettes', label: 'Palettes' }],
  provider(query, scope) {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return catalog.filter((it) => (scope === 'all' || it.kind === scope) && words.every((w) => it.label.toLowerCase().includes(w))).slice(0, 6);
  },
  onSelect(item) {
    load(item.apply);
    ui.announce(`Showing ${item.label}`);
  },
});

function setSearching(on) {
  topbar.toggleAttribute('data-searching', on);
  dressTopbar();
}
searchBtn.addEventListener('click', () => search.focus());

// Wide layouts float separate pieces of glass across a row that has no surface of its own. Small
// layouts use one pane of bar glass, so the controls inside it are plain.
function dressTopbar() {
  const pane = small.matches && topbar.dataset.searching === undefined;
  const dress = (el, on) => (on ? (el.dataset.glass = 'bar') : delete el.dataset.glass);
  dress(topbar, pane);
  dress($('.brand'), !small.matches);
  dress($('#top-actions'), !small.matches);
}

// ── Theme, views, and menus ──────────────────────────────────────────────────────────────────────

const themeBtn = $('#theme-btn');

function applyTheme(next) {
  theme = next;
  // Every color changes at once, so nothing is caught halfway between themes.
  root.classList.add('switching');
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('switching')));
  root.dataset.theme = theme;
  store.set('glg.theme', theme);
  applySeed(PALETTES[state.palette].seed, theme === 'dark');
  themeBtn.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`);
  themeBtn.querySelector('.ms').textContent = theme === 'dark' ? 'light_mode' : 'dark_mode';
  glass?.refresh();
}

/** Changes something significant under the four-color sweep, or directly where glass is unavailable. */
function transition(midpoint, message, reverse = false) {
  ui.announce(message);
  return glass ? glass.sweep({ midpoint, reverse }) : Promise.resolve(midpoint());
}

const toggleTheme = () => transition(() => applyTheme(theme === 'dark' ? 'light' : 'dark'), `Switching to ${theme === 'dark' ? 'light' : 'dark'} theme`);
themeBtn.addEventListener('click', toggleTheme);

const dock = $('#dock');

function showView(name) {
  $('#studio').hidden = name !== 'studio';
  $('#playground').hidden = name !== 'playground';
  root.dataset.view = name;
  for (const item of dock.children) item.toggleAttribute('aria-current', item.dataset.value === name);
  dock.querySelector('[aria-current]').setAttribute('aria-current', 'page');
  ui.setToastSurface(name === 'studio');
  history.replaceState(null, '', name === 'studio' ? location.pathname : '#playground');
  glass?.refresh();
}
// The sweep crosses in the direction of travel: forward to the playground, back to the studio.
function goTo(name) {
  controls.nav.select(name, { silent: true });
  return transition(() => showView(name), `Opening the ${name}`, name === 'studio');
}
$('#nav').addEventListener('change', (e) => goTo(e.detail.value));
dock.addEventListener('click', (e) => {
  const item = e.target.closest('.nav-item');
  if (item && item.dataset.value !== root.dataset.view) goTo(item.dataset.value);
});

/** Real glass, or the solid form of every surface. Kept for the next visit. */
function setSurfaces(name) {
  store.set('glg.surfaces', name);
  glass?.setSolid(name === 'solid');
}

function setMotion(name) {
  setTuning(name);
  controls.tuning.set(name);
  store.set('glg.motion', name);
}
$('#tuning').addEventListener('change', (e) => setMotion(e.detail.value));

const actions = {
  new: newVariation,
  save: saveFavorite,
  reset: () => setView(0, 0, 100),
  palette: () => load({ palette: (state.palette + 1 + Math.floor(Math.random() * (PALETTES.length - 1))) % PALETTES.length }),
  export() {
    // The export button lives in the design settings, so they open to show its progress.
    setInspector(true);
    $('#export button').click();
  },
  theme: () => toggleTheme(),
  fluid: () => setMotion('fluid'),
  calibrated: () => setMotion('calibrated'),
  glass: () => setSurfaces('glass'),
  solid: () => setSurfaces('solid'),
};
const run = (item) => actions[item.id]?.();

$('#more-btn').addEventListener('click', (e) => {
  ui.openMenu({
    anchor: e.currentTarget,
    placement: 'bottom-end',
    label: 'More options',
    onSelect: run,
    items: [
      // On small screens the theme button gives up its place in the bar and lives here.
      themeBtn.offsetParent ? null : { id: 'theme', label: `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`, icon: theme === 'dark' ? 'light_mode' : 'dark_mode' },
      { id: 'reset', label: 'Reset view', icon: 'center_focus_strong', shortcut: '0' },
      { id: 'palette', label: 'Surprise me with a palette', icon: 'palette' },
      { separator: true },
      {
        label: 'Motion', icon: 'animation',
        children: [
          { id: 'fluid', label: 'Fluid', checked: getTuningName() === 'fluid' },
          { id: 'calibrated', label: 'Calibrated', checked: getTuningName() === 'calibrated' },
        ],
      },
      glass && !glass.failed ? {
        label: 'Surfaces', icon: 'layers',
        children: [
          { id: 'glass', label: 'Real glass', checked: !glass.solid },
          { id: 'solid', label: 'Solid', checked: glass.solid },
        ],
      } : null,
    ].filter(Boolean),
  });
});

ui.contextMenu(board, () => [
  { id: 'new', label: 'New variation', icon: 'auto_awesome' },
  { id: 'save', label: 'Save to favorites', icon: 'favorite' },
  { id: 'reset', label: 'Reset view', icon: 'center_focus_strong', shortcut: '0' },
  { separator: true },
  { id: 'export', label: 'Export wallpaper', icon: 'download' },
], run, 'Wallpaper actions');

// On small screens the design settings open on request.
const tuneBtn = $('#tune-btn');
const inspector = $('#inspector');
function setInspector(open) {
  inspector.hidden = small.matches && !open;
  // On small screens the settings take the place of the tools beneath them.
  $('#studio').toggleAttribute('data-tuning', small.matches && open);
  tuneBtn.setAttribute('aria-expanded', String(!inspector.hidden));
}
function closeInspector() {
  setInspector(false);
  tuneBtn.focus({ preventScroll: true });
}
tuneBtn.addEventListener('click', () => {
  setInspector(true);
  $('#inspector-close').focus({ preventScroll: true });
});
$('#inspector-close').addEventListener('click', closeInspector);
inspector.addEventListener('keydown', (e) => e.key === 'Escape' && small.matches && closeInspector());

function layOut() {
  topbar.removeAttribute('data-searching');
  dressTopbar();
  setInspector(false);
}
small.addEventListener('change', layOut);
layOut();

// ── Start ────────────────────────────────────────────────────────────────────────────────────────

buildPlayground({ glass, ui, toggleTheme, openStudio: () => goTo('studio'), families: controls.families });
if (store.get('glg.surfaces', null) === 'solid') glass?.setSolid(true);
setMotion(store.get('glg.motion', 'fluid'));
applyTheme(theme);
showFavoriteCount();
commit();
if (location.hash === '#playground') {
  controls.nav.select('playground', { silent: true });
  showView('playground');
}
