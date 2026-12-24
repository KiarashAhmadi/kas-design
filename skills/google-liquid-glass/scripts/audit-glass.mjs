#!/usr/bin/env node
/**
 * Google Liquid Glass — Quality Audit
 *
 * The finish line for anything built with this skill, in any language or framework. It scans the
 * project for shortcuts, then opens the running app in a real browser and measures the result: is
 * every surface drawn by the optical engine, is there something to refract, do controls respond with
 * springs, can text be read, does the page rest at 0% GPU.
 *
 *   node audit-glass.mjs <project-dir> --url http://localhost:3000 [--url …/settings] [--out <dir>]
 *   node audit-glass.mjs <project-dir>            Source scan only. Useful while coding; not the finish line.
 *
 * Exit codes: 0 passed · 1 failed · 2 could not run. Needs Node 18+ and a Chromium-based browser
 * (set CHROME_PATH if it is not found). No npm packages.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { findBrowser, launchBrowser, sleep } from './lib/browser.mjs';

const RESOURCES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'resources');
const ENGINE_FILES = [
  'tokens.css',
  'core/index.js', 'core/webgl-engine.js', 'core/backdrop-snapshot.js', 'core/css-backdrop-paint.js',
  'core/physics.js', 'core/svg-sdf-fallback.js', 'core/dynamic-color.js', 'core/a11y.js',
];
const COMPONENT_FILES = [
  'components/index.js', 'components/components.css',
  'components/actions.js', 'components/actions.css', 'components/inputs.js', 'components/inputs.css',
  'components/overlays.js', 'components/overlays.css',
];

const SKIP_DIRS = new Set([
  'node_modules', '.git', '.hg', '.svn', '.next', '.nuxt', '.output', '.svelte-kit', '.astro', '.angular', '.vite',
  '.turbo', '.cache', '.parcel-cache', '.venv', 'venv', '__pycache__', 'coverage', '.idea', '.vscode',
]);
const BUILD_DIRS = new Set(['dist', 'build', 'out', 'target', 'bin', 'obj', '_build', 'public/build', 'staticfiles']);
// Anything that can carry markup, styles, or view code, whatever the language
const SOURCE_EXT = new Set(
  ('html htm xhtml css scss sass less styl pcss js mjs cjs jsx ts mts cts tsx vue svelte astro mdx marko riot ' +
    'php phtml twig blade erb haml slim rb rhtml liquid jinja jinja2 j2 djhtml njk ejs hbs handlebars mustache pug jade ' +
    'cshtml razor vbhtml cs fs go tmpl gohtml templ py pyx rs java kt kts jsp jspx ftl scala clj cljs cljc edn ' +
    'ex exs eex heex leex sface erl elm purs re res ml dart lua cr nim zig swift hs lhs').split(' ')
);

// ── Source scan ──────────────────────────────────────────────────────────────

/** Formatters may re-indent or re-quote the copied engine; only real edits should count. */
const normalizeSource = (text) => text.replace(/["'`]/g, '"').replace(/[\s;,()]+/g, '');

function walk(dir, visit, root = dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  // A vendored copy of this skill is documentation and tooling, not part of the app
  if (dir !== root && entries.some((e) => e.name === 'SKILL.md') && fs.existsSync(path.join(dir, 'resources/core/webgl-engine.js'))) return;
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(full, visit, root);
    } else if (entry.isFile()) visit(full, path.relative(root, full).split(path.sep).join('/'));
  }
}

const SHORTCUTS = [
  {
    id: 'hand-made glass',
    fix: 'Delete it and use the matching component or .glg-glass-* class; the engine renders the glass.',
    patterns: [
      /(?<![\w-])(?:-webkit-)?backdrop-filter\s*:\s*(?!\s*(?:none|unset|initial|inherit|revert)\b)[^;}\n]+/i,
      /\b(?:webkit)?backdropFilter\s*[:=]\s*(?!\s*["'`]?(?:none|unset|initial|inherit)\b)["'`{$\w]/i,
      /(?<![\w-])(?:[\w[\]&>~+*=:-]+:)?backdrop-(?:blur|saturate|brightness|contrast)(?!-(?:none|0)\b)(?:-[\w.[\]()-]+)?(?![\w-])/,
      /<feDisplacementMap\b|createElementNS\([^)]*feDisplacementMap/i,
    ],
  },
  {
    id: 'forced lower optical tier',
    fix: 'Use tier: "auto". The engine already picks the best tier each browser supports.',
    patterns: [
      /\btier\s*[:=]\s*\{?\s*["'`](?:css|svg)["'`]/,
      /setOpticalTier\(\s*["'`](?:css|svg)["'`]/,
      /\bcssOnly\b(?!\s*[:=]\s*\{?\s*false)/,
      /\bregisterSurfaces\s*:\s*false/,
      /data-glg-surface\s*=\s*\{?\s*["'`]off["'`]/,
      /data-glg-engine-canvas[^{]*\{[^}]*(?:display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0)/i,
    ],
  },
  {
    id: 'physics switched off',
    fix: 'Keep preset: "fluid" (or "calibrated" for dense tools). Reduced-motion users are handled automatically.',
    patterns: [
      /\bpreset\s*[:=]\s*\{?\s*["'`]quick["'`]/,
      /setMotionPreset\(\s*["'`]quick["'`]/,
      /data-glg-preset\s*=\s*["'`]quick["'`]/,
      /data-(?:glg-)?fluid\s*=\s*\{?\s*["'`]?false/,
      /\bfluidControls\s*:\s*false/,
      /\bfluid\s*[:=]\s*\{?\s*false\b/,
    ],
  },
  {
    id: 'optics turned down to nothing',
    fix: 'Leave the calibrated optics alone, or tune them within refraction 0.8–1.4, dispersion 0.3–0.8, specular 0.6–1.1.',
    patterns: [/\b(?:refraction|refract|dispersion|specular|ambientMirror)\s*:\s*0(?:\.[01]\d*)?\s*[,}\n]/],
  },
  {
    id: 'fake hover physics on glass',
    fix: 'Remove the hover scale or transition; the spring controller already owns transform on glass controls.',
    patterns: [
      /\.glg-(?:btn|fab|glass)[\w-]*:hover[^{]*\{[^}]*\b(?:transform|scale)\s*:/i,
      /(?:glg-btn|glg-fab|Glass(?:Button|FAB|Card))[^\n]*\bhover:(?:-?translate|scale|rotate)-/,
    ],
  },
];

function auditSource(projectDir) {
  const checks = [];
  const files = [];
  const engineRoots = new Set();
  const adapterRoots = new Set();
  walk(projectDir, (full, rel) => {
    const base = path.basename(full);
    if (base === 'webgl-engine.js' && /Google Liquid Glass/.test(fs.readFileSync(full, 'utf8').slice(0, 400))) {
      engineRoots.add(path.dirname(path.dirname(full)));
    }
    if (base === 'glass-surface.tsx') adapterRoots.add(path.dirname(full));
    const ext = base.split('.').pop().toLowerCase();
    const inBuild = rel.split('/').some((part) => BUILD_DIRS.has(part));
    if (!inBuild && SOURCE_EXT.has(ext) && !/\.min\.\w+$/.test(base) && fs.statSync(full).size < 2_000_000) files.push([full, rel]);
  });

  // 1. The engine is present and unmodified
  if (engineRoots.size === 0) {
    checks.push({
      name: 'Engine files',
      status: 'fail',
      summary: 'the optical engine is not in this project',
      details: [`Copy ${RESOURCES} into the folder your stack serves or bundles, then call mountGlass().`],
    });
  } else {
    const problems = [];
    for (const root of engineRoots) {
      for (const file of [...ENGINE_FILES, ...COMPONENT_FILES]) {
        const copy = path.join(root, file);
        const label = path.relative(projectDir, copy).split(path.sep).join('/');
        if (!fs.existsSync(copy)) {
          if (ENGINE_FILES.includes(file)) problems.push(`${label} is missing`);
        } else if (
          normalizeSource(fs.readFileSync(copy, 'utf8')) !== normalizeSource(fs.readFileSync(path.join(RESOURCES, file), 'utf8'))
        ) {
          problems.push(`${label} differs from the skill's copy`);
        }
      }
    }
    checks.push({
      name: 'Engine files',
      status: problems.length ? 'fail' : 'pass',
      summary: problems.length ? 'edited, outdated, or incomplete' : 'complete and unmodified',
      details: problems.length ? [...problems, 'Re-copy the resources folder verbatim. Customize through tokens and options, not by editing the engine.'] : [],
    });
  }

  // 2. No shortcuts in the project's own code
  const own = files.filter(([full]) => ![...engineRoots, ...adapterRoots].some((root) => full.startsWith(root + path.sep)));
  const usesGlass = /\bglg-|google-liquid-glass|\bmountGlass\b|\bGlass(?:Provider|Button|Card|Tabs|Dialog|Surface)\b/;
  let starts = 0;
  let startsOnce = 0;
  const failures = [];
  const unrelated = [];
  for (const [full, rel] of own) {
    const text = fs.readFileSync(full, 'utf8');
    if (/\bmountGlass\s*\(|<GlassProvider\b/.test(text)) starts += 1;
    if (/\binitGoogleLiquidGlass\s*\(/.test(text)) startsOnce += 1;
    const glassFile = usesGlass.test(text);
    for (const shortcut of SHORTCUTS) {
      for (const pattern of shortcut.patterns) {
        const m = pattern.exec(text);
        if (!m) continue;
        const line = text.slice(0, m.index).split('\n').length;
        const snippet = m[0].replace(/\s+/g, ' ').trim().slice(0, 90);
        (glassFile ? failures : unrelated).push({ shortcut, text: `${rel}:${line}  ${snippet}` });
        break;
      }
    }
  }
  const grouped = new Map();
  for (const f of failures) grouped.set(f.shortcut, [...(grouped.get(f.shortcut) || []), f.text]);
  checks.push({
    name: 'Shortcuts in source',
    status: failures.length ? 'fail' : 'pass',
    summary: failures.length ? [...grouped.keys()].map((s) => s.id).join(', ') : 'none found',
    details: [...grouped].flatMap(([s, lines]) => [...lines.slice(0, 6), `→ ${s.fix}`]),
  });
  if (unrelated.length) {
    checks.push({
      name: 'Other blur effects',
      status: 'warn',
      summary: 'found in files that do not use this skill',
      details: [...unrelated.slice(0, 5).map((f) => f.text), '→ Fine if they predate this work. If you added them, use the engine instead.'],
    });
  }

  // 3. The engine is started, and in a way that keeps up with a dynamic app
  if (starts === 0) {
    checks.push({
      name: 'Startup call',
      status: startsOnce ? 'warn' : 'fail',
      summary: startsOnce ? 'initGoogleLiquidGlass() ignores DOM rendered later' : 'nothing starts the engine',
      details: ['→ Call mountGlass() once after the first render (or use <GlassProvider> with the React adapter).'],
    });
  }
  return checks;
}

// ── In-page probes (serialized and run inside the audited page) ──────────────

const GLASS_SELECTOR =
  '[data-glg-surface]:not([data-glg-surface="off"]), .glg-glass-clear, .glg-glass-card, .glg-glass-bar, .glg-glass-tinted, .glg-glass-overlay, .glg-btn-glass, .glg-btn-clear, .glg-fab';

/** Counts animation frames so idle work can be measured, whoever schedules it. */
function installFrameCounter() {
  window.__glassAuditFrames = 0;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (fn) => {
    window.__glassAuditFrames += 1;
    return raf(fn);
  };
}

function collectPage(glassSelector) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const label = (el) => {
    const id = el.id ? `#${el.id}` : '';
    const cls = !id && typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter((c) => !/^glg-(btn-(sm|md|lg)|z-)/.test(c)).slice(0, 2).map((c) => `.${c}`).join('') : '';
    const text = (el.getAttribute('aria-label') || el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 32);
    return `${el.tagName.toLowerCase()}${id || cls}${text ? ` “${text}”` : ''}`;
  };
  const visibleRect = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width < 4 || r.height < 4 || cs.visibility === 'hidden' || cs.display === 'none') return null;
    for (let p = el; p; p = p.parentElement) if (parseFloat(getComputedStyle(p).opacity) < 0.05) return null;
    if (r.bottom <= 0 || r.right <= 0 || r.top >= vh || r.left >= vw) return null;
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  };

  const canvas = document.querySelector('canvas[data-glg-engine-canvas]');
  const surfaces = [];
  for (const el of document.querySelectorAll(glassSelector)) {
    const rect = visibleRect(el);
    if (!rect) continue;
    surfaces.push({
      label: label(el),
      rect,
      variant: el.getAttribute('data-glg-surface') || '',
      active: el.getAttribute('data-glg-webgl-active') === 'true',
      registered: el.hasAttribute('data-glg-surface'),
      fallback: el.getAttribute('data-glg-fallback') || '',
      tonal: /\bglg-btn-(filled|tonal|tinted|error)\b/.test(el.className),
      nestedIn: (() => {
        const outer = el.parentElement?.closest('[data-glg-surface="card"], [data-glg-surface="bar"], [data-glg-surface="clear"], [data-glg-surface="overlay"]');
        const translucent = /^(card|bar|clear|overlay)$/.test(el.getAttribute('data-glg-surface') || '');
        // Parts of one component (a search pill and its results) are one object, not glass on glass
        const sameComponent = outer && outer.closest('[data-glg-component]') === el.closest('[data-glg-component]') && !outer.matches('[data-glg-component="card"]');
        return outer && translucent && !sameComponent && !el.hasAttribute('data-glg-allow-nested') ? label(outer) : '';
      })(),
    });
  }

  // Blur painted by anything that is not part of the kit
  const handMade = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    const filter = cs.backdropFilter || cs.webkitBackdropFilter;
    if (!filter || filter === 'none' || !visibleRect(el)) continue;
    if (el.hasAttribute('data-glg-surface') || /(^|\s)glg-/.test(el.getAttribute('class') || '')) continue;
    handMade.push(label(el));
  }

  // Icon ligatures that stayed text because the icon font never loaded
  const rawIcons = [];
  for (const el of document.querySelectorAll('.material-symbols-rounded, .material-symbols-outlined, .material-icons')) {
    const r = el.getBoundingClientRect();
    if (r.width > parseFloat(getComputedStyle(el).fontSize) * 1.6 && el.textContent.trim().length > 2) rawIcons.push(el.textContent.trim());
  }

  const signatures = [
    ['travelling lens', '[data-glg-component="tabs"], [data-glg-component="lens"], .glg-tabs'],
    ['droplet merge', '[data-glg-component="action-pill"], [data-glg-component="search"], .glg-action-pill-wrap'],
    ['liquid neck', '[data-glg-component="select"], [data-glg-liquid-neck="true"], .glg-select'],
    ['cohesion melting', '[data-glg-component="counter"], [data-glg-cohesion], .glg-counter, .glg-btn-group'],
    ['magnifying lens control', '[data-glg-component="slider"], [data-glg-component="switch"], [data-glg-component="slide-to-confirm"], [data-glg-component="date-reel"], .glg-slider, .glg-switch'],
    ['parting glass', '[data-glg-component="accordion"], [data-glg-component="carousel"], .glg-accordion, .glg-carousel'],
  ].filter(([, selector]) => document.querySelector(selector)).map(([name]) => name);

  const controls = [];
  for (const el of document.querySelectorAll('.glg-btn-glass, .glg-btn-clear, .glg-btn-tinted, .glg-btn-filled, .glg-fab, [data-glg-fluid]:not([data-glg-fluid="false"])')) {
    if (el.disabled || el.getAttribute('aria-disabled') === 'true' || el.closest('.glg-btn-group')) continue;
    const rect = visibleRect(el);
    if (!rect) continue;
    const x = rect.x + rect.w / 2;
    const y = rect.y + rect.h / 2;
    if (x < 4 || y < 4 || x > vw - 4 || y > vh - 4) continue;
    const top = document.elementFromPoint(x, y);
    if (top && (top === el || el.contains(top))) {
      el.setAttribute('data-glass-audit-control', String(controls.length));
      controls.push({ label: label(el), x, y, w: rect.w, h: rect.h });
    }
  }

  return {
    width: vw,
    height: vh,
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    tier: document.documentElement.getAttribute('data-glg-tier'),
    preset: document.documentElement.getAttribute('data-glg-preset'),
    canvas: Boolean(canvas && canvas.width > 1 && getComputedStyle(canvas).display !== 'none'),
    surfaces,
    handMade: [...new Set(handMade)],
    rawIcons: [...new Set(rawIcons)],
    signatures,
    controls,
  };
}

/** Text runs that sit on glass, with their resolved color and size. */
function collectGlassText(glassSelector) {
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const toRgba = (color) => {
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = color;
    probe.fillRect(0, 0, 1, 1);
    const d = probe.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  };
  const out = [];
  const seen = new Set();
  for (const surface of document.querySelectorAll(glassSelector)) {
    if (surface.disabled || surface.closest('[aria-disabled="true"], :disabled')) continue;
    const walker = document.createTreeWalker(surface, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (seen.has(node) || !/\S/.test(node.data)) continue;
      seen.add(node);
      const el = node.parentElement;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || el.closest('[aria-hidden="true"], .glg-sr-only, [aria-disabled="true"], :disabled')) continue;
      let opacity = 1;
      for (let p = el; p; p = p.parentElement) opacity *= parseFloat(getComputedStyle(p).opacity);
      const color = toRgba(cs.webkitTextFillColor || cs.color);
      if (opacity * color[3] < 0.2) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) {
        if (r.width < 6 || r.height < 6 || r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth) continue;
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const top = document.elementFromPoint(cx, cy);
        if (top && !(surface.contains(top) || top.contains(surface))) continue; // covered by something else
        const size = parseFloat(cs.fontSize);
        out.push({
          text: node.data.replace(/\s+/g, ' ').trim().slice(0, 40),
          x: r.left, y: r.top, w: r.width, h: r.height,
          color: [color[0], color[1], color[2], color[3] * opacity],
          large: size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight, 10) >= 700),
        });
      }
    }
  }
  return out;
}

function setAuditStyle(css) {
  document.getElementById('glass-audit-style')?.remove();
  if (!css) return;
  const style = document.createElement('style');
  style.id = 'glass-audit-style';
  style.textContent = css;
  document.head.append(style);
}

/** Records how a control moves while the audit drives the pointer over it. */
function watchControl(index) {
  const el = document.querySelector(`[data-glass-audit-control="${index}"]`);
  const samples = [];
  const read = () => {
    const t = getComputedStyle(el).transform;
    const m = t && t !== 'none' ? new DOMMatrix(t) : new DOMMatrix();
    const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    samples.push([m.a, m.d, m.e, m.f, radius, el.offsetWidth, el.offsetHeight].map((v) => Math.round(v * 1e4) / 1e4));
  };
  read();
  const timer = setInterval(read, 16);
  window.__glassAuditStop = () => {
    clearInterval(timer);
    read();
    return samples;
  };
  // Software rendering can run at a few frames per second, so phases wait for the motion itself
  const poses = () => new Set(samples.map((s) => s.slice(0, 4).join())).size;
  const last = () => samples[samples.length - 1];
  const phases = {
    hover: () => poses() >= 6,
    press: () => Math.min(...samples.map((s) => Math.min(s[0], s[1]))) < 0.985,
    rest: () => Math.abs(last()[0] - 1) < 0.002 && Math.abs(last()[1] - 1) < 0.002 && Math.hypot(last()[2], last()[3]) < 0.1,
  };
  window.__glassAuditWait = (phase, timeout) =>
    new Promise((resolve) => {
      const started = performance.now();
      const check = () => (phases[phase]() || performance.now() - started > timeout ? resolve(null) : setTimeout(check, 30));
      check();
    });
}

// ── Pixel measurements ───────────────────────────────────────────────────────

const luma = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];

const clampRect = (r, image, pad = 0) => {
  const x0 = Math.max(0, Math.floor(r.x - pad));
  const y0 = Math.max(0, Math.floor(r.y - pad));
  return { x0, y0, x1: Math.min(image.width, Math.ceil(r.x + r.w + pad)), y1: Math.min(image.height, Math.ceil(r.y + r.h + pad)) };
};

/**
 * Share of pixels that sit on a visible edge. A flat panel scores 0 and so does a smooth gradient:
 * a lens cannot visibly bend either one. Lines, shapes, photos, and patterns score well above 2%.
 */
function edgeDensity(image, rect) {
  const { x0, y0, x1, y1 } = clampRect(rect, image, 14);
  let edges = 0;
  let total = 0;
  for (let y = y0; y < y1 - 3; y += 1) {
    for (let x = x0; x < x1 - 3; x += 1) {
      const i = (y * image.width + x) * 4;
      const l = luma(image.data, i);
      const right = Math.abs(l - luma(image.data, i + 12));
      const down = Math.abs(l - luma(image.data, i + image.width * 12));
      if (right > 7 || down > 7) edges += 1;
      total += 1;
    }
  }
  return total ? edges / total : 0;
}

function meanDifference(a, b, rect) {
  const { x0, y0, x1, y1 } = clampRect(rect, a);
  let sum = 0;
  let n = 0;
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const i = (y * a.width + x) * 4;
      sum += Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]);
      n += 3;
    }
  }
  return n ? sum / n : 0;
}

const linear = (c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
const luminance = (r, g, b) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

/** WCAG contrast of a text run against the pixels really behind it, ignoring the best 85%. */
function worstContrast(image, run) {
  const { x0, y0, x1, y1 } = clampRect(run, image);
  const ratios = [];
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 2) {
      const i = (y * image.width + x) * 4;
      const bg = [image.data[i], image.data[i + 1], image.data[i + 2]];
      const [r, g, b, a] = run.color;
      const text = luminance(r * a + bg[0] * (1 - a), g * a + bg[1] * (1 - a), b * a + bg[2] * (1 - a));
      const back = luminance(...bg);
      ratios.push((Math.max(text, back) + 0.05) / (Math.min(text, back) + 0.05));
    }
  }
  ratios.sort((p, q) => p - q);
  return ratios.length ? ratios[Math.floor(ratios.length * 0.15)] : 21;
}

/** Share of the viewport covered by translucent glass. */
function glassCoverage(page) {
  const cell = 10;
  const cols = Math.ceil(page.width / cell);
  const rows = Math.ceil(page.height / cell);
  const grid = new Uint8Array(cols * rows);
  for (const s of page.surfaces) {
    if (s.tonal || s.variant === 'tinted' || s.variant === 'lens') continue;
    const x1 = Math.min(cols, Math.ceil((s.rect.x + s.rect.w) / cell));
    const y1 = Math.min(rows, Math.ceil((s.rect.y + s.rect.h) / cell));
    for (let y = Math.max(0, Math.floor(s.rect.y / cell)); y < y1; y += 1) {
      for (let x = Math.max(0, Math.floor(s.rect.x / cell)); x < x1; x += 1) grid[y * cols + x] = 1;
    }
  }
  return grid.reduce((n, v) => n + v, 0) / grid.length;
}

// ── Live audit ───────────────────────────────────────────────────────────────

const list = (items, max = 5) => [...items.slice(0, max), ...(items.length > max ? [`…and ${items.length - max} more`] : [])];

/** Waits for fonts, entrances, and the first snapshots to finish. */
async function settle(page, ms = 1200) {
  await page.run(() => Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 4000))]).then(() => null));
  await sleep(ms);
}

async function checkMotion(page, info) {
  const failures = [];
  // Prefer clear and hero controls; two are enough to prove the controller is alive
  const targets = info.controls.map((c, index) => ({ ...c, index })).sort((a, b) => b.w * b.h - a.w * a.h).slice(0, 2);
  if (!targets.length) return { status: 'fail', summary: 'no glass control on screen responds to touch', details: ['→ Use GlassButton, GlassFAB, or GlassActionPill for the main action, or add data-glg-fluid to a custom glass control.'] };

  for (const c of targets) {
    await page.mouse('mouseMoved', Math.max(1, c.x - c.w), Math.max(1, c.y - c.h));
    await sleep(120);
    await page.run(watchControl, c.index);
    await page.mouse('mouseMoved', c.x - c.w * 0.2, c.y);
    await sleep(120);
    await page.mouse('mouseMoved', c.x + c.w * 0.3, c.y + c.h * 0.2);
    await page.run(() => window.__glassAuditWait('hover', 3500));
    await page.mouse('mousePressed', c.x + c.w * 0.3, c.y + c.h * 0.2);
    await page.run(() => window.__glassAuditWait('press', 2500));
    // Release away from the control: this exercises the spring without triggering the action
    const away = { x: Math.max(1, c.x - c.w * 1.5 - 40), y: Math.max(1, c.y - c.h * 2 - 40) };
    await page.mouse('mouseMoved', away.x, away.y);
    await page.mouse('mouseReleased', away.x, away.y);
    await page.run(() => window.__glassAuditWait('rest', 5000));
    await sleep(700); // the corner radius settles last
    const samples = await page.run(() => window.__glassAuditStop());

    const poses = new Set(samples.map((s) => s.slice(0, 4).join()));
    const swell = Math.max(...samples.map((s) => Math.max(s[0], s[1])));
    const press = Math.min(...samples.map((s) => Math.min(s[0], s[1])));
    const [a, d, e, f, radius] = samples[samples.length - 1];
    const widest = Math.max(...samples.map((s) => Math.max(s[5] - samples[0][5], s[6] - samples[0][6])));
    const atRest = Math.abs(a - 1) < 0.01 && Math.abs(d - 1) < 0.01 && Math.hypot(e, f) < 1;
    if (poses.size < 5) failures.push(`${c.label} does not move under the pointer`);
    else if (swell < 1.004 || press > 0.995) failures.push(`${c.label} barely reacts (swell ${swell.toFixed(3)}, press ${press.toFixed(3)})`);
    else if (widest > 2) failures.push(`${c.label} changes size by ${Math.round(widest)}px while pressed, pushing the layout around`);
    else if (!atRest) failures.push(`${c.label} never returns to rest`);
    else if (Math.min(radius, c.h / 2) < Math.min(samples[0][4], c.h / 2) - 1.5) failures.push(`${c.label} keeps its pressed corner radius`);
  }
  return failures.length
    ? { status: 'fail', summary: 'controls are not driven by the spring engine', details: [...failures, '→ Mount them with data-glg-component (or data-glg-fluid) and remove your own transform or transition rules.'] }
    : { status: 'pass', summary: `${targets.length} control${targets.length > 1 ? 's' : ''} swell, press, and spring back`, details: [] };
}

async function checkLegibility(page, scheme) {
  const runs = await page.run(collectGlassText, GLASS_SELECTOR);
  await page.run(setAuditStyle, '* { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; caret-color: transparent !important; transition: none !important; }');
  await sleep(350);
  const image = await page.screenshot();
  await page.run(setAuditStyle, '');
  await sleep(250);
  return runs
    .map((run) => ({ ...run, ratio: worstContrast(image, run), need: run.large ? 3 : 4.5 }))
    .filter((run) => run.ratio < run.need)
    .map((run) => `“${run.text}” is ${run.ratio.toFixed(1)}:1 in the ${scheme} theme (needs ${run.need}:1)`);
}

async function auditPage(browser, url, outDir, name) {
  const checks = [];
  const add = (checkName, status, summary, details = []) => checks.push({ name: checkName, status, summary, details });
  const shot = (suffix) => path.join(outDir, `${name}-${suffix}.png`);
  const page = await browser.newPage({ width: 1280, height: 800 });
  await page.setColorScheme('light');
  await page.runBeforeLoad(`(${installFrameCounter})()`);
  await page.goto(url);
  await settle(page, 1800);
  const info = await page.run(collectPage, GLASS_SELECTOR);

  // 1. The engine draws the glass
  if (!info.canvas || info.tier !== 'webgl2') {
    add('Optical engine', 'fail', info.tier ? `running in the "${info.tier}" fallback tier` : 'not running on this page', [
      info.tier
        ? '→ This browser supports WebGL2, so something forces a lower tier or the lens failed to start (see messages below).'
        : '→ Load the engine and call mountGlass() after the first render. Without it the page only shows plain CSS blur.',
      ...page.messages.slice(0, 4).map((m) => m.text),
    ]);
  } else {
    add('Optical engine', 'pass', `WebGL2 lens, ${info.surfaces.filter((s) => s.active).length} of ${info.surfaces.length} visible surfaces`);
  }
  if (info.preset === 'quick') add('Motion preset', 'fail', '"quick" removes the glass physics', ['→ Use "fluid", or "calibrated" for dense tools.']);

  if (!info.surfaces.length) {
    add('Glass on screen', 'fail', 'no glass visible in the first viewport', ['→ Give the screen a glass focal point: a hero action, travelling tabs, or a card over artwork.']);
  }
  const flat = info.surfaces.filter((s) => !s.active && !s.fallback && s.variant !== 'overlay' && (!s.registered || info.tier === 'webgl2'));
  if (flat.length && info.canvas) {
    add('Every surface optical', 'fail', `${flat.length} surface${flat.length > 1 ? 's are' : ' is'} plain CSS blur`, [
      ...list(flat.map((s) => s.label)),
      '→ They were rendered after startup or never mounted. mountGlass() keeps up with dynamic DOM; initGoogleLiquidGlass() does not.',
    ]);
  }
  const trapped = info.surfaces.filter((s) => s.fallback === 'trapped');
  if (trapped.length) {
    add('Stacking', 'fail', `${trapped.length} surface${trapped.length > 1 ? 's' : ''} trapped below the glass canvas`, [
      ...list(trapped.map((s) => s.label)),
      ...list([...new Set(page.messages.filter((m) => /stacking context/.test(m.text)).map((m) => m.text.replace(/^\[Google Liquid Glass\] /, '').split(' Using the')[0]))], 2),
      '→ Remove isolation, z-index 0–1, transform, filter, or opacity from the wrapper. Entrances: animate the glass itself, with fill-mode "backwards".',
    ]);
  }
  if (info.handMade.length) {
    add('Hand-made glass', 'fail', 'backdrop-filter outside the kit', [...list(info.handMade), '→ Replace it with a component or a .glg-glass-* class.']);
  }

  // 2. There is something to refract, and the lens is really visible
  const withGlass = await page.screenshot(shot('light'));
  const clear = info.surfaces.filter((s) => /^(clear|card)$/.test(s.variant) && !s.tonal && s.fallback !== 'elevated');
  await page.run(setAuditStyle, `canvas[data-glg-engine-canvas] { visibility: hidden !important; } ${GLASS_SELECTOR.split(', ').map((s) => `${s}, ${s} *`).join(', ')} { visibility: hidden !important; transition: none !important; }`);
  await sleep(350);
  const withoutGlass = await page.screenshot();
  await page.run(setAuditStyle, '');
  await sleep(400);
  if (clear.length) {
    const dull = clear.filter((s) => edgeDensity(withoutGlass, s.rect) < 0.02);
    add('Something to refract', dull.length ? 'fail' : 'pass', dull.length ? `${dull.length} of ${clear.length} clear surfaces sit on a flat or smooth backdrop` : `${clear.length} clear surface${clear.length > 1 ? 's' : ''} over detailed backdrops`, dull.length ? [
      ...list(dull.map((s) => s.label)),
      '→ A lens can only bend edges. Put lines, shapes, a photo, a map, or a pattern behind it, or use variant="filled" / "tonal" / TonalCard there.',
    ] : []);
    const covered = clear.filter((s) => s.active && meanDifference(withGlass, withoutGlass, s.rect) < 0.6);
    if (covered.length) add('Glass visible', 'fail', 'something opaque paints over the lens', [...list(covered.map((s) => s.label)), '→ Remove the opaque layer between the glass canvas (z-index 1) and the element.']);
  }

  // 3. It feels like glass
  const motion = await checkMotion(page, info);
  add('Spring physics', motion.status, motion.summary, motion.details);
  if (info.controls.length) {
    const c = info.controls.slice().sort((a, b) => b.w * b.h - a.w * a.h)[0];
    await page.mouse('mouseMoved', c.x + c.w * 0.25, c.y - c.h * 0.15);
    await sleep(700);
    await page.screenshot(shot('hover'));
    await page.mouse('mouseMoved', 1, 1);
    await sleep(900);
  }

  // 4. Restraint
  const coverage = glassCoverage(info);
  const nested = info.surfaces.filter((s) => s.nestedIn);
  if (nested.length) add('Glass on glass', 'fail', 'translucent glass nested in translucent glass', [...list(nested.map((s) => `${s.label} inside ${s.nestedIn}`)), '→ Inside a glass card use filled, tonal, or outlined controls.']);
  if (coverage > 0.35) {
    add('Restraint', coverage > 0.5 ? 'fail' : 'warn', `glass covers ${Math.round(coverage * 100)}% of the screen`, ['→ Keep glass for what floats or is touched. Put data, forms, and navigation on tonal surfaces.']);
  }
  if (info.rawIcons.length) add('Icons', 'fail', 'icon names show as text because the icon font did not load', [info.rawIcons.slice(0, 6).join(', '), '→ Add the Material Symbols Rounded stylesheet to <head> (references/design-tokens.md, section 4).']);

  // 5. Legible in both themes
  const unreadable = await checkLegibility(page, 'light');
  await page.setColorScheme('dark');
  await settle(page, 900);
  await page.screenshot(shot('dark'));
  unreadable.push(...(await checkLegibility(page, 'dark')));
  add('Legibility', unreadable.length ? 'fail' : 'pass', unreadable.length ? `${unreadable.length} label${unreadable.length > 1 ? 's' : ''} on glass too faint` : 'text on glass meets WCAG AA, light and dark', unreadable.length ? [...list(unreadable), '→ Let the engine pick the ink (no hard-coded text colors on glass), or calm the artwork behind the text.'] : []);
  await page.setColorScheme('light');

  // 6. Rests at 0%
  await sleep(1500);
  const before = await page.run(() => window.__glassAuditFrames);
  await sleep(2000);
  const idle = (await page.run(() => window.__glassAuditFrames)) - before;
  add('Idle cost', idle > 12 ? 'fail' : 'pass', idle > 12 ? `${Math.round(idle / 2)} animation frames per second with nobody touching the page` : 'at rest: no animation frames', idle > 12 ? ['→ Stop the endless requestAnimationFrame loop or infinite animation that keeps the page awake.'] : []);

  // 7. Small screens
  await page.setViewport({ width: 390, height: 844, scale: 2, mobile: true });
  await settle(page, 1200);
  const small = await page.run(collectPage, GLASS_SELECTOR);
  await page.screenshot(shot('mobile'));
  if (small.overflowX > 1) add('Mobile layout', 'fail', `content is ${small.overflowX}px wider than a 390px screen`);

  const errors = page.messages.filter((m) => m.level === 'error' && !/favicon/.test(m.text));
  if (errors.length) add('Page errors', 'warn', `${errors.length} in the console`, list([...new Set(errors.map((m) => m.text))], 4));
  const refused = page.messages.filter((m) => /Glass cannot refract|Could not mount/.test(m.text));
  if (refused.length) add('Engine warnings', 'fail', 'the engine reported a problem', list([...new Set(refused.map((m) => m.text.replace(/^\[Google Liquid Glass\] /, '')))], 4));

  await page.close();
  return { checks, signatures: info.signatures };
}

// ── Report & CLI ─────────────────────────────────────────────────────────────

const MARK = { pass: 'PASS', fail: 'FAIL', warn: 'WARN' };

function print(title, checks) {
  console.log(`\n${title}`);
  for (const c of checks) {
    console.log(`  ${MARK[c.status]}  ${c.name.padEnd(22)} ${c.summary}`);
    for (const line of c.details) console.log(`        ${line}`);
  }
}

/**
 * Runs the audit. Returns `{ failed, checks, outDir }`; `outDir` is null for a source-only scan.
 */
export async function auditGlass({ projectDir, urls = [], outDir = null, log = true }) {
  const all = [];
  const report = (title, checks) => {
    all.push(...checks);
    if (log) print(title, checks);
  };
  if (projectDir) report(`Source — ${projectDir}`, auditSource(projectDir));

  let shots = null;
  if (urls.length) {
    const executable = findBrowser();
    if (!executable) {
      const error = new Error('No Chromium-based browser found. Install Chrome, Edge, or Chromium, or set CHROME_PATH.');
      error.code = 'NO_BROWSER';
      throw error;
    }
    shots = outDir || fs.mkdtempSync(path.join(os.tmpdir(), 'glass-audit-'));
    fs.mkdirSync(shots, { recursive: true });
    const browser = await launchBrowser(executable);
    const signatures = new Set();
    try {
      for (const [i, url] of urls.entries()) {
        const slug = new URL(url).pathname.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home';
        const result = await auditPage(browser, url, shots, urls.length > 1 ? `${i + 1}-${slug}` : slug);
        result.signatures.forEach((s) => signatures.add(s));
        report(`${url} — ${browser.version}`, result.checks);
      }
    } finally {
      await browser.close();
    }
    report('Whole app', [
      signatures.size
        ? { name: 'Signature effect', status: 'pass', summary: [...signatures].join(', '), details: [] }
        : { name: 'Signature effect', status: 'fail', summary: 'nothing on these screens moves like liquid', details: ['→ Add one where it fits: GlassTabs (travelling lens), GlassActionPill (droplet merge), GlassSelect (liquid neck), or GlassCounter (melting stepper).'] },
    ]);
  }
  return { failed: all.filter((c) => c.status === 'fail').length, checks: all, outDir: shots };
}

async function main(argv) {
  const urls = [];
  let outDir = null;
  let projectDir = null;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--url') urls.push(argv[(i += 1)]);
    else if (argv[i] === '--out') outDir = path.resolve(argv[(i += 1)] || '.');
    else if (argv[i] === '--help' || argv[i] === '-h' || argv[i].startsWith('--') || projectDir) {
      console.log('Usage: node audit-glass.mjs <project-dir> --url <http://localhost:PORT> [--url <another page>] [--out <dir>]');
      return argv[i] === '--help' || argv[i] === '-h' ? 0 : 2;
    } else projectDir = path.resolve(argv[i]);
  }
  if (!projectDir || !fs.existsSync(projectDir) || urls.some((u) => !/^https?:\/\//.test(u || ''))) {
    console.log('Usage: node audit-glass.mjs <project-dir> --url <http://localhost:PORT> [--url <another page>] [--out <dir>]');
    return 2;
  }

  const { failed, outDir: shots } = await auditGlass({ projectDir, urls, outDir });
  if (failed) {
    console.log(`\nNOT FINISHED — ${failed} check${failed > 1 ? 's' : ''} failed. Fix them and run the audit again.`);
  } else if (!urls.length) {
    console.log('\nSource scan passed. NOT FINISHED — run the app and audit it live with --url.');
  } else {
    console.log('\nMeasurements passed. One thing left that only eyes can judge:');
  }
  if (shots) {
    console.log(`Open the screenshots in ${shots} and compare them with the taste checklist in references/glass-quality.md.`);
  }
  return failed ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (error) => {
      console.error(`\nThe audit could not run: ${error.message}`);
      process.exit(2);
    }
  );
}
