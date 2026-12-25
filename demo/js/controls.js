// The interaction patterns. Each function wires one pattern onto existing markup or builds it,
// with its states, spring motion, keyboard behavior, and accessibility semantics.

import { Spring, getTuning, reduceMotion } from './motion.js';

const app = document.getElementById('app');
const layer = document.getElementById('layer');
const scrim = document.getElementById('scrim');
const live = document.getElementById('live');
let glass = null;
let uid = 0;

export const bindGlass = (g) => (glass = g);
// Overlays go beneath the toast stack, so notifications always stay on top.
const addOverlay = (el) => layer.insertBefore(el, document.getElementById('toasts'));
const id = (prefix) => `${prefix}-${++uid}`;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const emit = (el, name, detail) => el.dispatchEvent(new CustomEvent(name, { detail, bubbles: true }));

/** Creates an element. Keys starting with "on" are listeners; "text" sets text content. */
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter((kid) => kid != null && kid !== false));
  return el;
}

export const icon = (name, cls = '') => h('span', { class: `ms ${cls}`.trim(), 'aria-hidden': 'true', text: name });

/** Announces a message politely to assistive technology. */
export function announce(text) {
  live.textContent = '';
  requestAnimationFrame(() => (live.textContent = text));
}

function roving(items, e, { vertical = false, wrap = true } = {}) {
  const i = items.indexOf(document.activeElement);
  if (i < 0) return null;
  const next = vertical ? 'ArrowDown' : 'ArrowRight';
  const prev = vertical ? 'ArrowUp' : 'ArrowLeft';
  let n = { [next]: i + 1, [prev]: i - 1, Home: 0, End: items.length - 1 }[e.key];
  if (n === undefined) return null;
  e.preventDefault();
  n = wrap ? (n + items.length) % items.length : clamp(n, 0, items.length - 1);
  items[n].focus();
  return items[n];
}

// ── Tactile response for glass controls: swell, lean, press, corner morph, ripple ───────────────

const leaning = new Map();

export function tactile(el) {
  if (el._tactile) return el;
  el._tactile = true;
  const apply = () => {
    const rest = !tx.value && !ty.value && sx.value === 1 && sy.value === 1;
    el.style.transform = rest ? '' : `translate(${tx.value.toFixed(2)}px, ${ty.value.toFixed(2)}px) scale(${sx.value.toFixed(4)}, ${sy.value.toFixed(4)})`;
  };
  const tx = new Spring(0, 'spatial', apply, 0.02);
  const ty = new Spring(0, 'spatial', apply, 0.02);
  const sx = new Spring(1, 'spatialFast', apply, 0.0004);
  const sy = new Spring(1, 'spatialFast', apply, 0.0004);
  leaning.set(el, ty);
  let r0 = 0;
  let r1 = 0;
  const morph = new Spring(0, 'spatialFast', (v) => {
    el.style.borderRadius = !morph.moving && v === 0 ? '' : `${Math.max(0, r0 + (r1 - r0) * v)}px`;
  }, 0.002);
  let hover = false;
  let down = false;
  const settle = () => {
    // With reduced motion requested, the control stays still and only its state layer responds.
    const calm = reduceMotion.matches;
    const t = getTuning();
    const s = calm ? 1 : down ? t.press : hover ? t.swell : 1;
    sx.set(down && !calm ? s * 1.02 : s);
    sy.set(down && !calm ? s * 0.985 : s);
    if (!hover || calm) {
      tx.set(0);
      ty.set(0);
    }
    morph.set(down && !calm ? 1 : 0);
  };
  const press = () => {
    if (!el.style.borderRadius) {
      r0 = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, el.offsetHeight / 2);
      // A pill tightens to 12. A floating action button meets 20 from either of its forms.
      r1 = el.classList.contains('fab') ? 20 : r0 > 12 ? 12 : r0;
    }
    down = true;
    settle();
  };
  el.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse' || el.disabled) return;
    hover = true;
    settle();
    const w = getTuning().wobble;
    sx.kick(w * 0.35);
    sy.kick(-w * 0.25);
  });
  el.addEventListener('pointermove', (e) => {
    if (!hover || down || reduceMotion.matches) return;
    const r = el.getBoundingClientRect();
    const pull = getTuning().pull * 0.5;
    tx.set(clamp((e.clientX - r.left - r.width / 2) / (r.width / 2), -1, 1) * pull);
    ty.set(clamp((e.clientY - r.top - r.height / 2) / (r.height / 2), -1, 1) * pull);
  });
  el.addEventListener('pointerleave', () => {
    hover = down = false;
    settle();
  });
  el.addEventListener('pointerdown', (e) => {
    if (el.disabled || e.button) return;
    press();
    glass?.ripple(el, e.clientX, e.clientY);
  });
  for (const type of ['pointerup', 'pointercancel']) {
    el.addEventListener(type, () => {
      down = false;
      settle();
    });
  }
  el.addEventListener('keydown', (e) => {
    if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat || el.disabled) return;
    press();
    setTimeout(() => {
      down = false;
      settle();
    }, 130);
  });
  return el;
}

// Every other control answers a press with a light wave of its own, from the point of contact.
const TONAL = '.btn, .chip, .seg, .tab, .select-trigger, .menu-item, .acc-head, .nav-item';
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest?.(TONAL);
  if (!el || e.button || el.disabled || el.hasAttribute('data-glass')) return;
  const r = el.getBoundingClientRect();
  const x = e.clientX - r.left;
  const y = e.clientY - r.top;
  const size = 2 * Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
  const wave = h('span', { style: `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px` });
  const box = h('span', { class: 'ripple', 'aria-hidden': 'true' }, wave);
  el.append(box);
  const ease = getComputedStyle(document.documentElement).getPropertyValue('--ease-effects-slow') || 'ease-out';
  const from = reduceMotion.matches ? 1 : 0.2;
  wave.animate([{ scale: from, opacity: 0.16 }, { scale: 1, opacity: 0 }], { duration: 620, easing: ease }).onfinish = () => box.remove();
}, { passive: true });

// ── 5. Travel: tabs with a travelling lens ──────────────────────────────────────────────────────

export function Tabs(el) {
  const radio = el.getAttribute('role') === 'radiogroup';
  const attr = radio ? 'aria-checked' : 'aria-selected';
  const tabs = [...el.querySelectorAll(radio ? '[role=radio]' : '[role=tab]')];
  const lens = el.querySelector('.lens');
  // Labels sit above the glass, but the ones the lens passes on its way belong to its backdrop.
  el.setAttribute('data-track', '');
  for (const t of tabs) t.replaceChildren(h('span', { class: 'tab-label' }, ...t.childNodes));
  const mark = () => {
    for (const t of tabs) t.firstElementChild.toggleAttribute('data-ink', t.getAttribute(attr) !== 'true');
  };
  const place = () => {
    const k = 1 + getTuning().stretch * Math.min(Math.abs(x.velocity) / 400, 6);
    const w = Math.max(0, width.value) * k;
    lens.style.width = `${w}px`;
    lens.style.transform = `translateX(${x.value - (w - width.value) / 2}px)`;
  };
  const x = new Spring(0, 'spatial', place, 0.05);
  const width = new Spring(0, 'spatial', place, 0.05);
  const current = () => tabs.find((t) => t.getAttribute(attr) === 'true') || tabs[0];
  const measure = (immediate) => {
    const t = current();
    x.set(t.offsetLeft, immediate);
    width.set(t.offsetWidth, immediate);
  };
  const select = (tab, { silent = false, focus = false } = {}) => {
    for (const t of tabs) {
      t.setAttribute(attr, String(t === tab));
      t.tabIndex = t === tab ? 0 : -1;
    }
    mark();
    measure(false);
    if (focus) tab.focus();
    if (!silent) emit(el, 'change', { value: tab.dataset.value });
  };
  el.addEventListener('click', (e) => {
    const t = e.target.closest('[role=tab],[role=radio]');
    if (t && t.getAttribute(attr) !== 'true') select(t);
  });
  el.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    const n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (i < 0 || n === undefined) return;
    e.preventDefault();
    select(tabs[(n + tabs.length) % tabs.length], { focus: true });
  });
  for (const t of tabs) t.tabIndex = t === current() ? 0 : -1;
  mark();
  new ResizeObserver(() => measure(true)).observe(el);
  document.fonts?.ready.then(() => measure(true));
  measure(true);
  return {
    select(value, opts) {
      const t = tabs.find((tab) => tab.dataset.value === value);
      if (t) select(t, opts);
    },
    get value() {
      return current().dataset.value;
    },
  };
}

// ── 4. Share: connected button group (also used for single-choice chips) ────────────────────────

export function Group(el) {
  const single = el.getAttribute('role') === 'radiogroup';
  const attr = single ? 'aria-checked' : 'aria-pressed';
  const items = [...el.querySelectorAll(single ? '[role=radio]' : `[${attr}]`)];
  const melts = el.hasAttribute('data-melt');
  const sync = () => {
    let anyOn = false;
    for (const it of items) {
      const on = it.getAttribute(attr) === 'true';
      anyOn ||= on;
      if (melts) it.dataset.glass = on ? 'tinted' : 'clear';
      it.tabIndex = (single ? on : it === items[0]) ? 0 : -1;
    }
    if (single && !anyOn) items[0].tabIndex = 0;
  };
  const choose = (it) => {
    if (single) for (const o of items) o.setAttribute(attr, String(o === it));
    else it.setAttribute(attr, String(it.getAttribute(attr) !== 'true'));
    sync();
    emit(el, 'change', single ? { value: it.dataset.value } : { values: items.filter((o) => o.getAttribute(attr) === 'true').map((o) => o.dataset.value) });
  };
  el.addEventListener('click', (e) => {
    const it = e.target.closest(single ? '[role=radio]' : `[${attr}]`);
    if (it && !(single && it.getAttribute(attr) === 'true')) choose(it);
  });
  el.addEventListener('keydown', (e) => {
    const it = roving(items, e);
    if (it && single) choose(it);
  });
  if (melts) items.forEach(tactile);
  sync();
  return {
    set(value) {
      for (const o of items) o.setAttribute(attr, String(o.dataset.value === value));
      sync();
    },
  };
}

// ── 6. Tag: filter chip ─────────────────────────────────────────────────────────────────────────

export function Chip(el) {
  if (el.hasAttribute('data-glass')) tactile(el);
  el.prepend(icon('check', 'chip-check'));
  el.addEventListener('click', () => {
    const on = el.getAttribute('aria-pressed') !== 'true';
    el.setAttribute('aria-pressed', String(on));
    emit(el, 'change', { pressed: on });
  });
}

// ── 3. Commit: action pill with a merging droplet ───────────────────────────────────────────────

export function ActionPill(el, { labels, icons, run }) {
  const glyph = icon(icons.idle);
  const label = h('span', { text: labels.idle });
  const btn = tactile(h('button', { class: 'pill-btn', type: 'button', 'data-glass': 'tinted' }, glyph, label));
  const drop = h('span', { class: 'pill-drop', 'data-glass': 'tinted', 'aria-hidden': 'true' }, h('span', { class: 'spinner' }));
  el.setAttribute('data-melt', '14');
  el.append(drop, btn);
  const axis = el.dataset.bud === 'start' ? 'X' : 'Y';
  const bud = new Spring(0, 'spatial', (v) => {
    drop.style.transform = `translate${axis}(${(1 - v) * 44}px) scale(${clamp(0.35 + v * 0.65, 0, 1.15)})`;
    drop.style.visibility = v < 0.03 ? 'hidden' : 'visible';
  }, 0.002);
  const shake = new Spring(0, 'spatialFast', (v) => (el.style.translate = v ? `${v.toFixed(2)}px 0` : ''), 0.05);
  let state = 'idle';
  const set = (next) => {
    state = next;
    el.dataset.state = next;
    label.textContent = labels[next];
    glyph.textContent = icons[next] || icons.idle;
    btn.setAttribute('aria-busy', String(next === 'working'));
    btn.setAttribute('aria-disabled', String(next === 'working'));
    bud.set(next === 'working' ? 1 : 0);
    if (next !== 'idle') announce(next === 'error' ? `${labels.failed} ${labels.error}` : labels[next]);
  };
  btn.addEventListener('click', async () => {
    if (state === 'working' || state === 'success') return;
    set('working');
    const started = performance.now();
    try {
      await run();
      await new Promise((r) => setTimeout(r, Math.max(0, 1100 - (performance.now() - started))));
      set('success');
      setTimeout(() => set('idle'), 1900);
    } catch {
      // The offer to retry stays until the person takes it.
      set('error');
      shake.kick(900);
    }
  });
  bud.set(0, true);
}

// ── 11. Slide: counter and slider ───────────────────────────────────────────────────────────────

export function Counter(el) {
  const { label, unit = '' } = el.dataset;
  const min = +el.dataset.min;
  const max = +el.dataset.max;
  const step = +(el.dataset.step || 1);
  let value = +el.dataset.value;
  const dec = tactile(h('button', { class: 'counter-btn', type: 'button', 'data-glass': 'clear', 'aria-label': `Decrease ${label.toLowerCase()}` }, icon('remove')));
  const inc = tactile(h('button', { class: 'counter-btn', type: 'button', 'data-glass': 'clear', 'aria-label': `Increase ${label.toLowerCase()}` }, icon('add')));
  const digits = h('span', { class: 'roll' });
  const out = h('span', { class: 'counter-value mono', role: 'spinbutton', tabindex: '0', 'aria-label': label, 'aria-valuemin': min, 'aria-valuemax': max, 'data-glass': el.dataset.valueGlass }, digits);
  el.append(h('div', { class: 'counter-btns', 'data-melt': '9' }, dec, inc), out);
  const roll = new Spring(0, 'spatialFast', (v) => {
    digits.style.transform = v ? `translateY(${v.toFixed(2)}px)` : '';
    digits.style.opacity = String(1 - Math.min(1, Math.abs(v) / 14));
  }, 0.05);
  const nudge = new Spring(0, 'spatialFast', (v) => (digits.style.translate = v ? `${v.toFixed(2)}px 0` : ''), 0.05);
  const render = () => {
    digits.textContent = `${value}${unit}`;
    out.setAttribute('aria-valuenow', value);
    out.setAttribute('aria-valuetext', `${value}${unit}`);
    dec.disabled = value <= min;
    inc.disabled = value >= max;
  };
  const set = (v, { silent = false, exact = false, dir = 0 } = {}) => {
    v = clamp(exact ? Math.round(v) : Math.round(v / step) * step, min, max);
    if (v === value) {
      if (dir) nudge.kick(dir * 240);
      return;
    }
    const d = dir || Math.sign(v - value);
    value = v;
    render();
    if (!exact) {
      roll.set(d * 12, true);
      roll.set(0);
    }
    if (!silent) emit(el, 'change', { value });
  };
  dec.addEventListener('click', () => set(value - step, { dir: -1 }));
  inc.addEventListener('click', () => set(value + step, { dir: 1 }));
  out.addEventListener('keydown', (e) => {
    const d = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, PageUp: step * 2, PageDown: -step * 2 }[e.key];
    if (d) set(Math.round(value / step) * step + d, { dir: Math.sign(d) });
    else if (e.key === 'Home') set(min);
    else if (e.key === 'End') set(max);
    else return;
    e.preventDefault();
  });
  render();
  return { set, get value() { return value; } };
}

export function Slider(el) {
  const { label, unit = '' } = el.dataset;
  const min = +el.dataset.min;
  const max = +el.dataset.max;
  const step = +(el.dataset.step || 1);
  let value = +el.dataset.value;
  const lid = id('slider');
  const out = h('output', { class: 'mono' });
  const fill = h('span', { class: 'slider-fill', 'data-plate': true });
  const thumb = h('span', { class: 'slider-thumb', 'data-glass': 'lens', role: 'slider', tabindex: '0', 'aria-labelledby': lid, 'aria-valuemin': min, 'aria-valuemax': max });
  const bubble = h('span', { class: 'slider-bubble mono', 'aria-hidden': 'true' });
  const body = h('div', { class: 'slider-body' }, h('span', { class: 'slider-track', 'data-plate': true }, fill), thumb, bubble);
  el.append(h('div', { class: 'slider-head' }, h('span', { id: lid, text: label }), out), body);
  let grow = 1;
  const place = () => {
    const x = clamp(pos.value, -0.04, 1.04) * (body.clientWidth - 28);
    thumb.style.transform = `translateX(${x.toFixed(2)}px) scale(${grow.toFixed(3)})`;
    bubble.style.left = `${x + 14}px`;
    fill.style.width = `${clamp(x + 14, 0, body.clientWidth)}px`;
  };
  const pos = new Spring(0, 'spatialFast', place, 0.0005);
  const size = new Spring(1, 'spatialFast', (v) => {
    grow = v;
    place();
  }, 0.001);
  const frac = () => (value - min) / (max - min);
  const render = (immediate) => {
    out.textContent = bubble.textContent = `${value}${unit}`;
    thumb.setAttribute('aria-valuenow', value);
    thumb.setAttribute('aria-valuetext', `${value}${unit}`);
    pos.set(frac(), immediate);
  };
  const set = (v, { silent = false, immediate = false } = {}) => {
    v = clamp(Math.round(v / step) * step, min, max);
    if (v === value) return;
    value = v;
    render(immediate);
    if (!silent) emit(el, 'change', { value });
  };
  // The thumb leans with the speed of the drag and rights itself when the pointer pauses.
  const lean = new Spring(0, 'spatialFast', (v) => glass?.tilt(thumb, v), 0.002);
  let lastX = 0;
  let lastT = 0;
  let pause = 0;
  const leanWith = (e) => {
    const now = performance.now();
    const speed = (e.clientX - lastX) / Math.max(4, now - lastT);
    lastX = e.clientX;
    lastT = now;
    if (reduceMotion.matches) return;
    lean.set(clamp(speed * 0.16, -0.3, 0.3));
    clearTimeout(pause);
    pause = setTimeout(() => lean.set(0), 70);
  };
  const fromPointer = (e, immediate) => {
    const r = body.getBoundingClientRect();
    set(min + clamp((e.clientX - r.left - 14) / (r.width - 28), 0, 1) * (max - min), { immediate });
  };
  let dragging = false;
  body.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    dragging = true;
    body.setPointerCapture(e.pointerId);
    el.dataset.dragging = 'true';
    size.set(1.14);
    lastX = e.clientX;
    lastT = performance.now();
    fromPointer(e, false);
    thumb.focus({ preventScroll: true });
    e.preventDefault();
  });
  body.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    leanWith(e);
    fromPointer(e, true);
  });
  for (const type of ['pointerup', 'pointercancel']) {
    body.addEventListener(type, () => {
      dragging = false;
      delete el.dataset.dragging;
      size.set(1);
      lean.set(0);
    });
  }
  thumb.addEventListener('keydown', (e) => {
    const big = Math.max(step, (max - min) / 10);
    const d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: big, PageDown: -big }[e.key];
    if (d) set(value + d);
    else if (e.key === 'Home') set(min);
    else if (e.key === 'End') set(max);
    else return;
    e.preventDefault();
  });
  new ResizeObserver(() => pos.set(frac(), true)).observe(body);
  render(true);
  return { set, get value() { return value; } };
}

// ── 9. Flip: switch ─────────────────────────────────────────────────────────────────────────────

export function Switch(el) {
  const input = el.querySelector('input');
  const knob = el.querySelector('.switch-knob');
  const pos = new Spring(input.checked ? 1 : 0, 'spatialFast', (v, vel) => {
    const stretch = Math.min(Math.abs(vel) * 2.4, 9);
    knob.style.width = `${24 + stretch}px`;
    knob.style.transform = `translateX(${(clamp(v, -0.06, 1.06) * 24 - stretch / 2).toFixed(2)}px)`;
  }, 0.001);
  input.addEventListener('change', () => pos.set(input.checked ? 1 : 0));
  pos.set(input.checked ? 1 : 0, true);
  // The knob can be dragged as well as tapped.
  const track = knob.parentElement;
  let drag = null;
  track.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    drag = { x: e.clientX, from: input.checked ? 1 : 0, moved: false };
    track.setPointerCapture(e.pointerId);
  });
  track.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 4) return;
    drag.moved = true;
    el.dataset.dragging = 'true';
    pos.set(clamp(drag.from + dx / 24, 0, 1), true);
  });
  for (const type of ['pointerup', 'pointercancel']) {
    track.addEventListener(type, () => {
      if (!drag?.moved) return (drag = null);
      drag = null;
      delete el.dataset.dragging;
      const on = pos.value > 0.5;
      // The click that follows a drag would toggle the switch a second time.
      el.addEventListener('click', (e) => e.preventDefault(), { once: true, capture: true });
      if (on === input.checked) pos.set(on ? 1 : 0);
      else {
        input.checked = on;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
  }
  return {
    set(on) {
      input.checked = on;
      pos.set(on ? 1 : 0);
    },
    get checked() {
      return input.checked;
    },
  };
}

// ── 10. Tick: checkbox ──────────────────────────────────────────────────────────────────────────

export function Check(el) {
  const input = el.querySelector('input');
  const bloom = h('span', { class: 'check-bloom', 'data-glass': 'lens', 'aria-hidden': 'true' });
  el.querySelector('.check-box').prepend(bloom);
  const s = new Spring(0, 'spatialFast', (v) => {
    bloom.style.transform = `scale(${clamp(v, 0, 1.3).toFixed(3)})`;
    bloom.style.opacity = String(clamp(v * 1.5, 0, 1));
  }, 0.002);
  s.set(0, true);
  const pulse = () => {
    s.set(1);
    setTimeout(() => s.set(0), 180);
  };
  el.addEventListener('pointerdown', () => s.set(1));
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(type, () => s.set(0));
  input.addEventListener('keydown', (e) => e.key === ' ' && !e.repeat && pulse());
  const sync = () => (el.dataset.mixed = String(input.indeterminate));
  input.addEventListener('change', sync);
  sync();
  return { input, sync };
}

// ── 12. Type: text field ────────────────────────────────────────────────────────────────────────

export function Field(el) {
  const { label, helper = '', max } = el.dataset;
  const fid = id('field');
  const input = h('input', { id: fid, class: 'field-input', type: 'text', autocomplete: 'off', placeholder: ' ', maxlength: max, 'aria-describedby': `${fid}-help` });
  const clear = h('button', { class: 'field-clear', type: 'button', 'aria-label': `Clear ${label.toLowerCase()}` }, icon('close'));
  const help = h('span', { id: `${fid}-help`, class: 'field-help', text: helper });
  const count = max ? h('span', { class: 'field-count mono', 'aria-hidden': 'true' }) : null;
  const well = h('div', { class: 'field-well', 'data-plate': true }, h('label', { class: 'field-label', for: fid, text: label }), input, clear);
  el.append(well, h('div', { class: 'field-foot' }, help, count));
  const bud = new Spring(0, 'spatialFast', (v) => {
    clear.style.transform = `scale(${clamp(v, 0, 1.2).toFixed(3)})`;
    clear.style.visibility = v < 0.03 ? 'hidden' : '';
  }, 0.002);
  const shake = new Spring(0, 'spatialFast', (v) => (well.style.translate = v ? `${v.toFixed(2)}px 0` : ''), 0.05);
  const sync = () => {
    el.dataset.filled = String(!!input.value);
    bud.set(input.value ? 1 : 0);
    if (count) count.textContent = `${input.value.length}/${max}`;
  };
  const setError = (message) => {
    if (message) el.dataset.error = 'true';
    else delete el.dataset.error;
    input.setAttribute('aria-invalid', String(!!message));
    help.textContent = message || helper;
    if (message) {
      shake.kick(800);
      announce(message);
    }
  };
  input.addEventListener('input', () => {
    sync();
    if (el.dataset.error) setError('');
  });
  clear.addEventListener('click', () => {
    input.value = '';
    sync();
    setError('');
    input.focus();
  });
  bud.set(0, true);
  sync();
  return { input, setError };
}

// ── 7. Confirm: slide to confirm ────────────────────────────────────────────────────────────────

export function SlideConfirm(el, { onConfirm } = {}) {
  const { label, done } = el.dataset;
  const fill = h('span', { class: 'slide-fill', 'data-plate': true });
  // The thumb bends the instruction as it passes over it.
  const words = h('span', { 'data-ink': '2', text: label });
  const text = h('span', { class: 'slide-label' }, words);
  const glyph = icon('chevron_right');
  const thumb = h('button', { class: 'slide-thumb', type: 'button', 'data-glass': 'lens', role: 'slider', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 0, 'aria-valuetext': 'Not confirmed' }, glyph);
  el.setAttribute('data-plate', '');
  el.setAttribute('data-track', '');
  el.append(fill, text, thumb);
  let p = 0;
  let confirmed = false;
  const pos = new Spring(0, 'spatial', (v) => {
    const room = el.clientWidth - 56;
    const x = clamp(v * room, -3, room + 3);
    thumb.style.transform = `translateX(${x.toFixed(2)}px)`;
    fill.style.width = `${Math.min(x + 56, el.clientWidth)}px`;
  }, 0.001);
  const reset = () => {
    confirmed = false;
    p = 0;
    delete el.dataset.confirmed;
    words.textContent = label;
    glyph.textContent = 'chevron_right';
    thumb.setAttribute('aria-valuenow', 0);
    thumb.setAttribute('aria-valuetext', 'Not confirmed');
    pos.set(0);
  };
  const confirm = () => {
    if (confirmed) return;
    confirmed = true;
    p = 1;
    el.dataset.confirmed = 'true';
    words.textContent = done;
    glyph.textContent = 'check';
    thumb.setAttribute('aria-valuenow', 100);
    thumb.setAttribute('aria-valuetext', done);
    pos.set(1);
    announce(done);
    onConfirm?.();
    setTimeout(reset, 2600);
  };
  let drag = null;
  thumb.addEventListener('pointerdown', (e) => {
    if (confirmed || e.button) return;
    drag = { x: e.clientX, p };
    el.dataset.dragging = 'true';
    thumb.setPointerCapture(e.pointerId);
    glass?.ripple(thumb, e.clientX, e.clientY);
  });
  thumb.addEventListener('pointermove', (e) => {
    if (!drag) return;
    p = clamp(drag.p + (e.clientX - drag.x) / (el.clientWidth - 56), 0, 1);
    pos.set(p, true);
  });
  for (const type of ['pointerup', 'pointercancel']) {
    thumb.addEventListener(type, () => {
      if (!drag) return;
      drag = null;
      delete el.dataset.dragging;
      if (p > 0.92) confirm();
      else {
        p = 0;
        pos.set(0);
      }
    });
  }
  thumb.addEventListener('keydown', (e) => {
    if (confirmed) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'End') confirm();
    else if (e.key === 'ArrowRight') {
      p = Math.min(1, p + 0.25);
      p >= 1 ? confirm() : pos.set(p);
    } else if (e.key === 'ArrowLeft' || e.key === 'Home') {
      p = e.key === 'Home' ? 0 : Math.max(0, p - 0.25);
      pos.set(p);
    } else return;
    thumb.setAttribute('aria-valuenow', Math.round(p * 100));
    e.preventDefault();
  });
  thumb.addEventListener('click', (e) => e.preventDefault());
  pos.set(0, true);
}

// ── 13. Search: search pill with budding scope droplets and results ─────────────────────────────

/** `reveal` shows the pill where it is kept behind a button; `shortcut` gives it the / and K keys. */
export function Search(el, { placeholder, scopes, provider, onSelect, reveal, onClose, shortcut = false }) {
  const lid = id('results');
  const input = h('input', { class: 'search-input', type: 'text', role: 'combobox', enterkeyhint: 'search', placeholder, 'aria-label': placeholder, 'aria-expanded': 'false', 'aria-controls': lid, 'aria-autocomplete': 'list', autocomplete: 'off', spellcheck: 'false' });
  const pill = h('div', { class: 'search-pill', 'data-glass': 'bar' }, icon('search'), input, shortcut ? h('kbd', { class: 'mono', 'aria-hidden': 'true', text: '/' }) : null);
  if (reveal) pill.append(h('button', { class: 'btn btn-icon search-close', type: 'button', 'aria-label': 'Close search', onclick: () => leave() }, icon('close')));
  const chips = scopes.map((s, i) => h('button', { class: 'scope', type: 'button', 'data-glass': i ? 'bar' : 'tinted', 'aria-pressed': String(!i), 'data-id': s.id, text: s.label }));
  el.setAttribute('role', 'search');
  el.setAttribute('data-melt', '12');
  el.append(pill, h('div', { class: 'scope-row', role: 'group', 'aria-label': 'Search in' }, chips));
  const buds = chips.map((chip) => new Spring(0, 'spatial', (v) => {
    chip.style.transform = `translateY(${((1 - v) * -34).toFixed(2)}px) scale(${clamp(v, 0, 1.12).toFixed(3)})`;
    chip.style.visibility = v < 0.03 ? 'hidden' : '';
  }, 0.002));
  buds.forEach((b) => b.set(0, true));
  let open = false;
  let scope = scopes[0].id;
  let results = [];
  let active = -1;
  let list = null;
  // The pill rests a little narrower than its place and expands into it.
  const widen = new Spring(0, 'spatialSlow', (v) => (pill.style.marginInline = `${((1 - v) * 24).toFixed(2)}px`), 0.002);
  widen.set(0, true);
  const drop = new Spring(0, 'spatial', (v) => list && (list.style.transform = `translateY(${((1 - v) * -12).toFixed(2)}px)`), 0.002);
  const fade = new Spring(0, 'effectsFast', (v) => {
    if (!list) return;
    list.style.opacity = String(clamp(v, 0, 1));
    if (v < 0.02 && !open) {
      list.remove();
      list = null;
    }
  }, 0.01);
  const setActive = (i) => {
    active = i;
    list?.querySelectorAll('[role=option]').forEach((o, j) => o.setAttribute('aria-selected', String(j === i)));
    if (i >= 0) input.setAttribute('aria-activedescendant', `${lid}-${i}`);
    else input.removeAttribute('aria-activedescendant');
  };
  const choose = (item) => {
    input.value = '';
    setOpen(false);
    input.blur();
    onSelect(item);
  };
  const refresh = () => {
    results = provider(input.value.trim(), scope);
    if (!list) {
      list = h('div', { class: 'menu search-list', id: lid, role: 'listbox', 'aria-label': 'Results', 'data-glass': 'overlay' });
      list.addEventListener('pointerdown', (e) => e.preventDefault());
      addOverlay(list);
    }
    list.replaceChildren(
      ...(results.length
        ? results.map((item, i) => {
            const row = h('div', { class: 'menu-item', role: 'option', id: `${lid}-${i}`, 'aria-selected': 'false' }, icon(item.icon), h('span', { class: 'menu-label', text: item.label }), h('span', { class: 'menu-hint', text: item.hint }));
            row.addEventListener('click', () => choose(item));
            row.addEventListener('pointermove', () => active !== i && setActive(i));
            return row;
          })
        : [h('div', { class: 'menu-empty', text: 'No designs match. Try a color or a style.' })]),
    );
    const r = el.getBoundingClientRect();
    const row = el.querySelector('.scope-row').getBoundingClientRect();
    list.style.left = `${r.left}px`;
    list.style.top = `${row.bottom + 8}px`;
    list.style.width = `${r.width}px`;
    input.setAttribute('aria-expanded', 'true');
    setActive(results.length && input.value.trim() ? 0 : -1);
    fade.set(1);
    drop.set(1);
  };
  function leave() {
    input.value = '';
    input.blur();
    setOpen(false);
    onClose?.();
  }
  function setOpen(on) {
    if (open === on) return;
    open = on;
    el.dataset.open = String(on);
    widen.set(on ? 1 : 0);
    buds.forEach((b, i) => setTimeout(() => b.set(open ? 1 : 0), on ? 40 + i * 45 : 0));
    if (on) {
      drop.set(0, true);
      refresh();
    }
    else {
      input.setAttribute('aria-expanded', 'false');
      setActive(-1);
      fade.set(0);
    }
  }
  input.addEventListener('focus', () => setOpen(true));
  input.addEventListener('input', () => (open ? refresh() : setOpen(true)));
  el.addEventListener('focusout', (e) => {
    if (el.contains(e.relatedTarget)) return;
    setOpen(false);
    onClose?.();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) return setOpen(true);
      if (results.length) setActive((active + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
    } else if (e.key === 'Enter' && results[Math.max(active, 0)]) {
      e.preventDefault();
      choose(results[Math.max(active, 0)]);
    } else if (e.key === 'Escape') {
      if (input.value) {
        input.value = '';
        refresh();
      } else leave();
    }
  });
  for (const chip of chips) {
    tactile(chip);
    chip.addEventListener('click', () => {
      scope = chip.dataset.id;
      for (const c of chips) {
        c.setAttribute('aria-pressed', String(c === chip));
        c.dataset.glass = c === chip ? 'tinted' : 'bar';
      }
      refresh();
      input.focus();
    });
  }
  const focus = () => {
    reveal?.();
    input.focus();
  };
  if (shortcut) document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) {
      if (app.inert) return;
      e.preventDefault();
      focus();
    }
  });
  return { input, focus };
}

// ── 14. Roll: reel picker ───────────────────────────────────────────────────────────────────────

export function Reel(el, { columns, format, onChange }) {
  const ROW = 40;
  const out = h('output', { class: 'reel-out mono', 'aria-live': 'polite' });
  const cols = columns.map((col) => {
    const box = h('div', { class: 'reel-col', role: 'listbox', tabindex: '0', 'aria-label': col.label });
    const items = col.items.map((text, i) => h('div', { class: 'reel-item', role: 'option', id: id('reel'), 'aria-selected': 'false', text }));
    box.append(h('div', { class: 'reel-pad' }), ...items, h('div', { class: 'reel-pad' }));
    const state = { box, items, index: col.index || 0, count: items.length };
    const paint = () => {
      const c = box.scrollTop / ROW;
      items.forEach((it, i) => {
        const d = Math.min(1, Math.abs(i - c) / 2.4);
        it.style.transform = `scale(${(1.16 - d * 0.3).toFixed(3)})`;
        it.style.opacity = String(1 - d * 0.72);
      });
      const index = clamp(Math.round(c), 0, state.count - 1);
      if (index !== state.index || !box.hasAttribute('aria-activedescendant')) {
        state.index = index;
        items.forEach((it, i) => {
          it.setAttribute('aria-selected', String(i === index));
          // The value in the center is drawn above the bar. The others bend as they roll under it.
          if (i === index) it.removeAttribute('data-ink');
          else it.setAttribute('data-ink', '10');
        });
        box.setAttribute('aria-activedescendant', items[index].id);
        update();
      }
    };
    state.paint = paint;
    state.go = (i, smooth = true) => box.scrollTo({ top: clamp(i, 0, state.count - 1) * ROW, behavior: smooth ? 'smooth' : 'instant' });
    let queued = false;
    box.addEventListener('scroll', () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        paint();
      });
    });
    box.addEventListener('keydown', (e) => {
      const d = { ArrowDown: 1, ArrowUp: -1, PageDown: 3, PageUp: -3 }[e.key];
      if (d) state.go(state.index + d);
      else if (e.key === 'Home') state.go(0);
      else if (e.key === 'End') state.go(state.count - 1);
      else return;
      e.preventDefault();
    });
    box.addEventListener('click', (e) => {
      const i = items.indexOf(e.target.closest('.reel-item'));
      if (i >= 0) state.go(i);
    });
    return state;
  });
  let ready = false;
  function update() {
    if (!ready) return;
    const values = cols.map((c) => c.index);
    onChange?.(values, api);
    out.textContent = format(values);
  }
  const api = {
    /** Limits a column to its first n items, for dependent columns such as days in a month. */
    limit(col, n) {
      const c = cols[col];
      c.count = n;
      c.items.forEach((it, i) => (it.hidden = i >= n));
      if (c.index >= n) c.go(n - 1);
    },
  };
  el.setAttribute('data-plate', '');
  el.append(h('div', { class: 'reel-cols', 'data-track': true }, h('span', { class: 'reel-lens', 'data-glass': 'lens', 'aria-hidden': 'true' }), ...cols.map((c) => c.box)), out);
  const init = () => {
    cols.forEach((c) => {
      c.go(c.index, false);
      c.paint();
    });
    ready = true;
    update();
  };
  // Scroll positions only apply once the reel is laid out.
  new ResizeObserver(() => el.offsetHeight && !ready && init()).observe(el);
  return api;
}

// ── Anchored overlays: shared positioning, entrance, dismissal, and focus return ───────────────

const popups = [];

function position(el, anchor, placement, gap) {
  const a = anchor instanceof Element ? anchor.getBoundingClientRect() : anchor;
  const w = el.offsetWidth;
  const ht = el.offsetHeight;
  const vw = innerWidth;
  const vh = innerHeight;
  let [side, align] = placement.split('-');
  if (side === 'bottom' && a.bottom + gap + ht > vh - 8 && a.top - gap - ht > 8) side = 'top';
  else if (side === 'top' && a.top - gap - ht < 8) side = 'bottom';
  else if (side === 'right' && a.right + gap + w > vw - 8) side = 'left';
  else if (side === 'left' && a.left - gap - w < 8) side = 'right';
  const vertical = side === 'bottom' || side === 'top';
  let left = vertical ? (align === 'end' ? a.right - w : align === 'center' ? a.left + a.width / 2 - w / 2 : a.left) : side === 'right' ? a.right + gap : a.left - gap - w;
  let top = vertical ? (side === 'bottom' ? a.bottom + gap : a.top - gap - ht) : align === 'end' ? a.bottom - ht : a.top;
  left = clamp(left, 8, Math.max(8, vw - w - 8));
  top = clamp(top, 8, Math.max(8, vh - ht - 8));
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
  const ox = clamp(a.left + a.width / 2 - left, 0, w);
  const oy = vertical ? (side === 'bottom' ? 0 : ht) : clamp(a.top + a.height / 2 - top, 0, ht);
  el.style.transformOrigin = `${ox}px ${oy}px`;
  return { side, left, top, a, w, ht };
}

export function openPopup(el, { anchor, placement = 'bottom-start', gap = 8, neck = false, onClose, focus = true } = {}) {
  const wrap = h('div', { class: 'popup-wrap', 'data-melt': '18' }, el);
  addOverlay(wrap);
  const pos = position(el, anchor, placement, gap);
  // The liquid neck joins the overlay to its trigger while it opens, then thins and parts.
  const neckEl = neck && (pos.side === 'bottom' || pos.side === 'top') ? h('span', { class: 'neck', 'data-glass': 'overlay', 'aria-hidden': 'true' }) : null;
  if (neckEl) wrap.prepend(neckEl);
  const grow = new Spring(0, 'spatial', (v) => {
    el.style.transform = `scale(${(0.8 + 0.2 * v).toFixed(4)})`;
    if (!neckEl) return;
    const w = Math.max(0, 52 * (1 - v));
    const cx = clamp(pos.a.left + pos.a.width / 2, pos.left + 20, pos.left + pos.w - 20);
    neckEl.style.cssText = `left:${cx - w / 2}px;top:${pos.side === 'bottom' ? pos.a.bottom - 6 : pos.a.top - gap - 6}px;width:${w}px;height:${gap + 12}px;display:${w < 1.5 ? 'none' : 'block'}`;
  }, 0.002);
  const fade = new Spring(0, 'effectsFast', (v) => {
    el.style.opacity = String(clamp(v, 0, 1));
    if (closed && v < 0.02) wrap.remove();
  }, 0.01);
  let closed = false;
  const prev = document.activeElement;
  const api = {
    el,
    close(returnFocus = true) {
      if (closed) return;
      closed = true;
      // Close any overlay opened from this one first.
      for (const p of popups.slice(popups.indexOf(api) + 1)) p.close(false);
      popups.splice(popups.indexOf(api), 1);
      document.removeEventListener('pointerdown', onPointer, true);
      document.removeEventListener('keydown', onKey, true);
      removeEventListener('resize', onResize);
      removeEventListener('scroll', onScroll, true);
      fade.set(0);
      onClose?.();
      if (returnFocus && prev?.isConnected) prev.focus({ preventScroll: true });
    },
  };
  const inLater = (target) => popups.slice(popups.indexOf(api)).some((p) => p.el.parentElement.contains(target));
  const onPointer = (e) => {
    if (inLater(e.target) || (anchor instanceof Element && anchor.contains(e.target))) return;
    api.close(false);
  };
  const onKey = (e) => {
    if (e.key !== 'Escape' || popups[popups.length - 1] !== api) return;
    e.preventDefault();
    e.stopPropagation();
    api.close();
  };
  const onResize = () => api.close(false);
  const onScroll = (e) => !wrap.contains(e.target) && api.close(false);
  popups.push(api);
  grow.set(0, true);
  fade.set(0, true);
  grow.set(1);
  fade.set(1);
  // Deferred so the event that opened the overlay does not immediately dismiss it.
  setTimeout(() => {
    if (closed) return;
    document.addEventListener('pointerdown', onPointer, true);
    document.addEventListener('keydown', onKey, true);
    addEventListener('resize', onResize);
    addEventListener('scroll', onScroll, true);
  });
  if (focus) (el.querySelector('button:not([disabled]), [href], input, [tabindex]:not([tabindex="-1"])') || el).focus({ preventScroll: true });
  return api;
}

// ── 16. Command: menu, context menu, and submenus ──────────────────────────────────────────────

export function openMenu({ anchor, placement = 'bottom-start', gap = 8, items, label, onSelect, neck = false, parent = null, focus = true }) {
  const el = h('div', { class: 'menu', role: 'menu', 'aria-label': label, 'data-glass': 'overlay', tabindex: '-1' });
  const rows = [];
  let sub = null;
  let api = null;
  const closeAll = () => (parent ? parent() : api.close());
  for (const it of items) {
    if (it.separator) {
      el.append(h('hr', { role: 'separator' }));
      continue;
    }
    const checkable = it.checked !== undefined;
    const row = h(
      'button',
      { class: `menu-item${it.danger ? ' danger' : ''}`, type: 'button', role: checkable ? 'menuitemradio' : 'menuitem', tabindex: '-1', 'aria-checked': checkable ? String(it.checked) : null, 'aria-haspopup': it.children ? 'menu' : null, 'aria-expanded': it.children ? 'false' : null },
      icon(checkable ? (it.checked ? 'check' : '') : it.icon || ''),
      h('span', { class: 'menu-label', text: it.label }),
      it.children ? icon('chevron_right') : it.shortcut ? h('kbd', { class: 'mono', text: it.shortcut }) : null,
    );
    const openSub = (focusSub) => {
      if (sub?.row === row) return;
      sub?.menu.close(false);
      row.setAttribute('aria-expanded', 'true');
      const menu = openMenu({ anchor: row, placement: 'right-start', gap: 4, items: it.children, label: it.label, onSelect, parent: closeAll, focus: focusSub });
      sub = { row, menu };
      const close = menu.close;
      menu.close = (f) => {
        row.setAttribute('aria-expanded', 'false');
        if (sub?.menu === menu) sub = null;
        close(f);
      };
    };
    row.addEventListener('click', () => {
      if (it.children) return openSub(true);
      closeAll();
      onSelect?.(it);
    });
    row.addEventListener('pointerenter', () => {
      row.focus({ preventScroll: true });
      if (it.children) openSub(false);
      else sub?.menu.close(false);
    });
    row.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' || !it.children) return;
      e.preventDefault();
      e.stopPropagation();
      openSub(true);
    });
    el.append(row);
    rows.push(row);
  }
  el.addEventListener('keydown', (e) => {
    if (roving(rows, e, { vertical: true })) return;
    if (e.key === 'ArrowLeft' && parent) {
      e.preventDefault();
      e.stopPropagation();
      api.close();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      closeAll();
    }
  });
  api = openPopup(el, { anchor, placement, gap, neck, focus: false });
  if (focus) rows[0]?.focus({ preventScroll: true });
  return api;
}

/** Opens a menu at the pointer on right-click, and from the keyboard with Shift+F10 or the menu key. */
export function contextMenu(target, getItems, onSelect, label) {
  const open = (x, y) => openMenu({ anchor: { left: x, right: x, top: y, bottom: y, width: 0, height: 0 }, gap: 2, items: getItems(), label, onSelect });
  target.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    open(e.clientX, e.clientY);
  });
  target.addEventListener('keydown', (e) => {
    if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey)) return;
    e.preventDefault();
    const r = target.getBoundingClientRect();
    open(r.left + Math.min(r.width / 2, 200), r.top + Math.min(r.height / 2, 160));
  });
}

// ── 15. Choose: select with a liquid neck ───────────────────────────────────────────────────────

export function Select(el, { options, value, glassy = false }) {
  const lid = id('select');
  const shown = h('span', { class: 'select-value', id: `${lid}-value` });
  const btn = h('button', { class: 'select-trigger', type: 'button', role: 'combobox', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-labelledby': `${lid} ${lid}-value`, 'data-glass': glassy ? 'clear' : null }, shown, icon('expand_more'));
  el.append(h('span', { class: 'select-label', id: lid, text: el.dataset.label }), btn);
  let current = value ?? options[0].id;
  let pop = null;
  const render = () => (shown.textContent = options.find((o) => o.id === current).label);
  const open = () => {
    const list = h('div', { class: 'menu', role: 'listbox', 'aria-labelledby': lid, 'data-glass': 'overlay', tabindex: '-1' });
    const rows = options.map((o) => {
      const row = h('button', { class: 'menu-item', type: 'button', role: 'option', tabindex: '-1', 'aria-selected': String(o.id === current) }, icon(o.id === current ? 'check' : ''), h('span', { class: 'menu-label', text: o.label }));
      row.addEventListener('click', () => {
        current = o.id;
        render();
        pop.close();
        emit(el, 'change', { value: current });
      });
      row.addEventListener('pointerenter', () => row.focus({ preventScroll: true }));
      return row;
    });
    list.append(...rows);
    list.style.minWidth = `${btn.offsetWidth}px`;
    let typed = '';
    let timer = 0;
    list.addEventListener('keydown', (e) => {
      if (roving(rows, e, { vertical: true })) return;
      if (e.key === 'Tab') {
        e.preventDefault();
        pop.close();
      } else if (e.key.length === 1 && /\S/.test(e.key)) {
        typed += e.key.toLowerCase();
        clearTimeout(timer);
        timer = setTimeout(() => (typed = ''), 600);
        rows[options.findIndex((o) => o.label.toLowerCase().startsWith(typed))]?.focus();
      }
    });
    btn.setAttribute('aria-expanded', 'true');
    pop = openPopup(list, {
      anchor: btn,
      neck: true,
      focus: false,
      onClose: () => {
        btn.setAttribute('aria-expanded', 'false');
        pop = null;
      },
    });
    (rows.find((r) => r.getAttribute('aria-selected') === 'true') || rows[0]).focus({ preventScroll: true });
  };
  btn.addEventListener('click', () => (pop ? pop.close() : open()));
  btn.addEventListener('keydown', (e) => {
    if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || pop) return;
    e.preventDefault();
    open();
  });
  if (glassy) tactile(btn);
  render();
  return {
    set(v) {
      current = v;
      render();
    },
    get value() {
      return current;
    },
  };
}

// ── 17. Unfold: popover ─────────────────────────────────────────────────────────────────────────

export function Popover(trigger, { label, placement = 'bottom-end', build }) {
  let pop = null;
  let el = null;
  const api = {
    get open() {
      return !!pop;
    },
    close: () => pop?.close(),
    /** Rebuilds the content in place, for popovers whose content changes while open. */
    refresh() {
      if (!el) return;
      el.replaceChildren();
      build(el, api);
    },
  };
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.addEventListener('click', () => {
    if (pop) return pop.close();
    el = h('div', { class: 'popover', role: 'dialog', 'aria-label': label, 'data-glass': 'overlay', tabindex: '-1' });
    build(el, api);
    trigger.setAttribute('aria-expanded', 'true');
    pop = openPopup(el, {
      anchor: trigger,
      placement,
      onClose: () => {
        trigger.setAttribute('aria-expanded', 'false');
        pop = el = null;
      },
    });
  });
  return api;
}

// ── 18. Rise: dialog ────────────────────────────────────────────────────────────────────────────

export function confirmDialog({ title, body, confirm, cancel = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    const tid = id('dialog');
    const no = h('button', { class: 'btn btn-text', type: 'button', text: cancel });
    const yes = h('button', { class: `btn ${danger ? 'btn-error' : 'btn-filled'}`, type: 'button', text: confirm });
    const el = h(
      'div',
      { class: 'dialog', role: danger ? 'alertdialog' : 'dialog', 'aria-modal': 'true', 'aria-labelledby': tid, 'aria-describedby': `${tid}-body`, 'data-glass': 'overlay', tabindex: '-1' },
      h('h2', { id: tid, class: 'headline-s', text: title }),
      h('p', { id: `${tid}-body`, class: 'body-m', text: body }),
      h('div', { class: 'dialog-actions' }, no, yes),
    );
    const prev = document.activeElement;
    for (const p of [...popups]) p.close(false);
    app.inert = true;
    scrim.classList.add('on');
    addOverlay(el);
    let closed = false;
    const dim = new Spring(0, 'effectsSlow', (v) => (scrim.style.opacity = String(clamp(v, 0, 1))), 0.01);
    const rise = new Spring(0, 'spatial', (v) => (el.style.transform = `translate(-50%, calc(-50% + ${((1 - v) * 28).toFixed(2)}px)) scale(${(0.94 + 0.06 * v).toFixed(4)})`), 0.002);
    const fade = new Spring(0, 'effectsFast', (v) => {
      el.style.opacity = String(clamp(v, 0, 1));
      if (closed && v < 0.02) el.remove();
    }, 0.01);
    const done = (result) => {
      if (closed) return;
      closed = true;
      scrim.removeEventListener('click', onScrim);
      scrim.classList.remove('on');
      app.inert = false;
      fade.set(0);
      dim.set(0);
      if (prev?.isConnected) prev.focus({ preventScroll: true });
      resolve(result);
    };
    const onScrim = () => done(false);
    scrim.addEventListener('click', onScrim);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        done(false);
      } else if (e.key === 'Tab') {
        // Focus stays inside the dialog.
        e.preventDefault();
        (document.activeElement === no ? yes : no).focus();
      }
    });
    no.addEventListener('click', () => done(false));
    yes.addEventListener('click', () => done(true));
    rise.set(0, true);
    fade.set(0, true);
    rise.set(1);
    fade.set(1);
    dim.set(1);
    (danger ? no : yes).focus({ preventScroll: true });
  });
}

// ── 19. Expand: accordion ───────────────────────────────────────────────────────────────────────

export function Accordion(el) {
  const multiple = el.hasAttribute('data-multiple');
  const items = [...el.querySelectorAll('.acc-item')].map((item) => {
    const head = item.querySelector('.acc-head');
    const panel = item.querySelector('.acc-panel');
    const height = new Spring(0, 'spatialSlow', (v) => (panel.style.height = `${Math.max(0, v).toFixed(1)}px`), 0.3);
    const it = {
      head,
      set(open, immediate = false) {
        head.setAttribute('aria-expanded', String(open));
        item.dataset.open = String(open);
        // A closed tile is fully tinted, so it reads as tonal. Open, it clears into card glass.
        if (item.dataset.glass) item.dataset.tintAlpha = open ? '' : '1';
        panel.inert = !open;
        height.set(open ? panel.firstElementChild.offsetHeight : 0, immediate);
      },
    };
    // The answer's height is unknown while its page is hidden, and changes when text wraps anew.
    new ResizeObserver(() => {
      const full = panel.firstElementChild.offsetHeight;
      if (item.dataset.open === 'true' && height.target !== full) height.set(full, true);
    }).observe(panel.firstElementChild);
    head.addEventListener('click', () => {
      const open = head.getAttribute('aria-expanded') !== 'true';
      if (open && !multiple) for (const other of items) if (other !== it) other.set(false);
      it.set(open);
    });
    return it;
  });
  for (const it of items) it.set(it.head.getAttribute('aria-expanded') === 'true', true);
  el.addEventListener('keydown', (e) => roving(items.map((it) => it.head), e, { vertical: true }));
}

// ── 20. Arrive: toast stack ─────────────────────────────────────────────────────────────────────

const toasts = [];
let fanned = false;

// Over the wallpaper, toasts are overlay glass. Over the playground's tonal sheet, where there is
// little to bend, they sit on the inverse surface.
let onGlass = true;
function dressToast(el) {
  el.classList.toggle('inverse', !onGlass);
  if (onGlass) el.dataset.glass = 'overlay';
  else delete el.dataset.glass;
}
export function setToastSurface(glassy) {
  onGlass = glassy;
  for (const t of toasts) dressToast(t.el);
}

// Glass controls near a landing toast lean by a hair. The page itself holds still.
function nudgeNearby(box) {
  const r = box.getBoundingClientRect();
  for (const [el, spring] of leaning) {
    if (!el.offsetParent) continue;
    const q = el.getBoundingClientRect();
    const away = Math.hypot(Math.max(0, q.left - r.right, r.left - q.right), Math.max(0, q.top - r.bottom, r.top - q.bottom));
    if (away < 240) spring.kick(-34 * (1 - away / 240));
  }
}

function layoutToasts() {
  let offset = 0;
  toasts.forEach((t, i) => {
    t.el.style.zIndex = String(100 - i);
    t.y.set(t.leaving ? t.y.target : fanned ? -offset : -12 * Math.min(i, 3));
    t.s.set(fanned ? 1 : 1 - 0.05 * Math.min(i, 3));
    t.o.set(t.leaving ? 0 : fanned || i < 3 ? 1 : 0);
    t.el.inert = !fanned && i > 0;
    t.el.classList.toggle('behind', !fanned && i > 0);
    offset += t.el.offsetHeight + 8;
  });
}

export function toast({ title, desc, action, error = false, duration = 4500 }) {
  const box = document.getElementById('toasts');
  const t = { leaving: false, remaining: error ? Infinity : duration, timer: 0, started: 0 };
  const dismiss = () => {
    if (t.leaving) return;
    t.leaving = true;
    clearTimeout(t.timer);
    t.y.set(t.y.target + 18);
    layoutToasts();
  };
  t.el = h(
    'div',
    { class: 'toast', role: error ? 'alert' : 'status' },
    icon(error ? 'error' : 'check_circle', 'fill'),
    h('div', { class: 'toast-text' }, h('strong', { text: title }), desc ? h('span', { text: desc }) : null),
    action ? h('button', { class: 'btn btn-sm btn-text toast-action', type: 'button', text: action.label, onclick: () => (action.run(), dismiss()) }) : null,
    h('button', { class: 'btn btn-sm btn-icon toast-close', type: 'button', 'aria-label': 'Dismiss notification', onclick: dismiss }, icon('close')),
  );
  dressToast(t.el);
  const place = () => (t.el.style.transform = `translate(${t.x.value.toFixed(2)}px, ${t.y.value.toFixed(2)}px) scale(${t.s.value.toFixed(4)})`);
  t.x = new Spring(0, 'spatial', place, 0.05);
  t.y = new Spring(28, 'spatial', place, 0.05);
  t.s = new Spring(1, 'spatial', place, 0.001);
  t.o = new Spring(0, 'effectsFast', (v) => {
    t.el.style.opacity = String(clamp(v, 0, 1));
    if (t.leaving && v < 0.02) {
      t.el.remove();
      toasts.splice(toasts.indexOf(t), 1);
      layoutToasts();
    }
  }, 0.01);
  t.run = () => {
    if (!isFinite(t.remaining) || t.leaving) return;
    t.started = performance.now();
    t.timer = setTimeout(dismiss, t.remaining);
  };
  t.pause = () => {
    if (!isFinite(t.remaining) || !t.started) return;
    clearTimeout(t.timer);
    t.remaining = Math.max(800, t.remaining - (performance.now() - t.started));
    t.started = 0;
  };
  let drag = null;
  t.el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    drag = { x: e.clientX };
    t.el.setPointerCapture(e.pointerId);
  });
  t.el.addEventListener('pointermove', (e) => drag && t.x.set(e.clientX - drag.x, true));
  for (const type of ['pointerup', 'pointercancel']) {
    t.el.addEventListener(type, () => {
      if (!drag) return;
      drag = null;
      if (Math.abs(t.x.value) > 80) {
        t.x.set(Math.sign(t.x.value) * 420);
        dismiss();
      } else t.x.set(0);
    });
  }
  place();
  t.o.set(0, true);
  box.append(t.el);
  toasts.unshift(t);
  layoutToasts();
  t.run();
  nudgeNearby(t.el);
  return { dismiss };
}

export function initToasts() {
  const box = document.getElementById('toasts');
  const fan = (on) => {
    if (fanned === on) return;
    fanned = on;
    for (const t of toasts) on ? t.pause() : t.run();
    layoutToasts();
  };
  box.addEventListener('pointerenter', () => fan(true));
  box.addEventListener('pointerleave', () => !box.contains(document.activeElement) && fan(false));
  box.addEventListener('focusin', () => fan(true));
  box.addEventListener('focusout', (e) => !box.contains(e.relatedTarget) && !box.matches(':hover') && fan(false));
}

// ── 21. Browse: carousel ────────────────────────────────────────────────────────────────────────

export function Carousel(el) {
  const view = el.querySelector('.car-view');
  const track = el.querySelector('.car-track');
  const slides = [...track.children];
  const prev = tactile(el.querySelector('.car-prev'));
  const next = tactile(el.querySelector('.car-next'));
  const dots = h('div', { class: 'car-dots', 'aria-hidden': 'true' }, slides.map(() => h('span')));
  el.append(dots);
  let index = 0;
  const x = new Spring(0, 'spatial', (v) => (track.style.transform = `translateX(${v.toFixed(2)}px)`), 0.05);
  const step = () => slides[0].offsetWidth + 12;
  const go = (i, silent = false) => {
    const was = index;
    index = clamp(i, 0, slides.length - 1);
    x.set(-index * step());
    [...dots.children].forEach((d, j) => d.classList.toggle('on', j === index));
    slides.forEach((s, j) => s.setAttribute('aria-hidden', String(j !== index)));
    prev.disabled = index === 0;
    next.disabled = index === slides.length - 1;
    if (!silent && was !== index) announce(`Slide ${index + 1} of ${slides.length}`);
  };
  prev.addEventListener('click', () => go(index - 1));
  next.addEventListener('click', () => go(index + 1));
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') go(index - 1);
    else if (e.key === 'ArrowRight') go(index + 1);
    else return;
    e.preventDefault();
  });
  let drag = null;
  view.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    drag = { x: e.clientX, start: x.value, last: e.clientX, t: performance.now(), v: 0 };
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const now = performance.now();
    drag.v = (e.clientX - drag.last) / Math.max(1, now - drag.t);
    drag.last = e.clientX;
    drag.t = now;
    let nx = drag.start + e.clientX - drag.x;
    const min = -(slides.length - 1) * step();
    // Past either end, the track resists.
    if (nx > 0) nx *= 0.35;
    else if (nx < min) nx = min + (nx - min) * 0.35;
    x.set(nx, true);
  });
  for (const type of ['pointerup', 'pointercancel']) {
    view.addEventListener(type, () => {
      if (!drag) return;
      const projected = x.value + drag.v * 180;
      x.velocity = drag.v * 1000;
      drag = null;
      go(Math.round(-projected / step()));
    });
  }
  new ResizeObserver(() => x.set(-index * step(), true)).observe(view);
  go(0, true);
}

// ── Declarative wiring for patterns that need no options ───────────────────────────────────────

export function mount(root = document) {
  const made = new Map();
  for (const el of root.querySelectorAll('[data-c]')) {
    const make = { tabs: Tabs, group: Group, chip: Chip, counter: Counter, slider: Slider, switch: Switch, check: Check, field: Field, accordion: Accordion, carousel: Carousel }[el.dataset.c];
    if (make && !el._mounted) {
      el._mounted = true;
      made.set(el, make(el));
    }
  }
  for (const el of root.querySelectorAll('.btn[data-glass], .fab, .tactile')) tactile(el);
  return made;
}
