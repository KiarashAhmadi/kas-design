/**
 * Google Liquid Glass — Live DOM Backdrop Snapshotter
 *
 * Zero-dependency viewport compositor that captures visible underlying page visuals
 * (backgrounds, CSS linear/radial/conic gradients, <img>, <canvas>, <svg>, colored blocks,
 * and backdrop typography — excluding glass surfaces themselves) into an offscreen 2D canvas
 * for WebGL2 Snell refraction and ambient neighbor rim sampling.
 */

import { rgbToHex } from './dynamic-color.js';

const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';

const GLASS_SKIP_SELECTOR = [
  '[data-glg-engine-canvas]',
  '[data-glg-surface]',
  '[data-glg-webgl-active="true"]',
  '[data-glg-backdrop-ignore]',
  '.glg-glass-clear',
  '.glg-glass-tinted',
  '.glg-glass-card',
  '.glg-glass-overlay',
  '.glg-glass-bar',
  '.glg-btn-glass',
  '.glg-tabs-lens',
  '.glg-tab',
  '[role="tab"]',
  '.glg-ripple-wave',
].join(',');

const COMPLEX_SVG_SELECTOR =
  'defs, linearGradient, radialGradient, filter, image, text, use, clipPath, mask, pattern, foreignObject';

function isComplexSvg(svgEl, w, h) {
  if (w <= 32 && h <= 32) {
    return Boolean(svgEl.querySelector?.(COMPLEX_SVG_SELECTOR));
  }
  return true;
}

function isGlassOnlyMutation(mutation) {
  const allGlass = (nodes) => {
    for (let i = 0; i < nodes.length; i += 1) {
      const n = nodes[i];
      if (n.nodeType !== 1) return false;
      if (!n.matches?.(GLASS_SKIP_SELECTOR)) return false;
    }
    return true;
  };
  return (
    (mutation.addedNodes.length > 0 || mutation.removedNodes.length > 0) &&
    allGlass(mutation.addedNodes) &&
    allGlass(mutation.removedNodes)
  );
}

// ── Color & CSS Gradient Parsing ─────────────────────────────────────────────

const COLOR_SCRATCH = new Map();

function parseCssColor(raw) {
  if (!raw || raw === 'transparent' || raw === 'none') return [0, 0, 0, 0];
  const cached = COLOR_SCRATCH.get(raw);
  if (cached) return cached;

  const rgbaMatch = raw.match(
    /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i
  );
  if (rgbaMatch) {
    let a = 1;
    if (rgbaMatch[4] !== undefined) {
      a = rgbaMatch[4].endsWith('%') ? parseFloat(rgbaMatch[4]) / 100 : parseFloat(rgbaMatch[4]);
    }
    const out = [
      Math.round(parseFloat(rgbaMatch[1])),
      Math.round(parseFloat(rgbaMatch[2])),
      Math.round(parseFloat(rgbaMatch[3])),
      Number.isFinite(a) ? a : 1,
    ];
    if (COLOR_SCRATCH.size < 256) COLOR_SCRATCH.set(raw, out);
    return out;
  }

  const hexMatch = raw.trim().match(/^#([0-9a-f]{3,8})$/i);
  if (hexMatch) {
    const h = hexMatch[1];
    let r = 0;
    let g = 0;
    let b = 0;
    let a = 1;
    if (h.length === 3 || h.length === 4) {
      r = parseInt(h[0] + h[0], 16);
      g = parseInt(h[1] + h[1], 16);
      b = parseInt(h[2] + h[2], 16);
      if (h.length === 4) a = parseInt(h[3] + h[3], 16) / 255;
    } else if (h.length === 6 || h.length === 8) {
      r = parseInt(h.slice(0, 2), 16);
      g = parseInt(h.slice(2, 4), 16);
      b = parseInt(h.slice(4, 6), 16);
      if (h.length === 8) a = parseInt(h.slice(6, 8), 16) / 255;
    }
    const out = [r, g, b, a];
    if (COLOR_SCRATCH.size < 256) COLOR_SCRATCH.set(raw, out);
    return out;
  }

  return [0, 0, 0, 0];
}

function splitTopLevelCommas(str) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      parts.push(str.slice(start, i).trim());
      start = i + 1;
    }
  }
  const tail = str.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function parseColorStops(tokens) {
  const stops = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i].trim();
    if (!token) continue;
    // Separate color expression from optional trailing percentage/length stop(s).
    const match = token.match(/^(.*?)(?:\s+(-?[\d.]+%|-?[\d.]+px))(?:\s+(-?[\d.]+%|-?[\d.]+px))?$/);
    const color = (match ? match[1] : token).trim();
    if (!color) continue;
    let offset = null;
    if (match && match[2] && match[2].endsWith('%')) {
      offset = Math.max(0, Math.min(1, parseFloat(match[2]) / 100));
    }
    stops.push({ color, offset });
    if (match && match[3] && match[3].endsWith('%')) {
      stops.push({ color, offset: Math.max(0, Math.min(1, parseFloat(match[3]) / 100)) });
    }
  }
  if (!stops.length) return [];
  if (stops[0].offset === null) stops[0].offset = 0;
  if (stops[stops.length - 1].offset === null) stops[stops.length - 1].offset = 1;

  // Fill evenly for missing intermediate stops.
  for (let i = 1; i < stops.length - 1; i += 1) {
    if (stops[i].offset === null) {
      let nextIdx = i + 1;
      while (nextIdx < stops.length && stops[nextIdx].offset === null) nextIdx += 1;
      const prevOff = stops[i - 1].offset;
      const nextOff = stops[nextIdx].offset;
      const step = (nextOff - prevOff) / (nextIdx - (i - 1));
      stops[i].offset = prevOff + step;
    }
  }
  return stops;
}

function parseAngleDeg(dirToken) {
  const t = dirToken.trim().toLowerCase();
  if (t.endsWith('deg')) return parseFloat(t);
  if (t.endsWith('turn')) return parseFloat(t) * 360;
  if (t.endsWith('rad')) return (parseFloat(t) * 180) / Math.PI;
  if (t.startsWith('to ')) {
    const dir = t.slice(3).trim();
    const map = {
      top: 0,
      'top right': 45,
      'right top': 45,
      right: 90,
      'bottom right': 135,
      'right bottom': 135,
      bottom: 180,
      'bottom left': 225,
      'left bottom': 225,
      left: 270,
      'top left': 315,
      'left top': 315,
    };
    if (dir in map) return map[dir];
  }
  return null;
}

function paintGradientLayer(ctx, layerStr, x, y, w, h) {
  const fnMatch = layerStr.match(/^(linear-gradient|radial-gradient|conic-gradient)\((.*)\)$/i);
  if (!fnMatch) return;
  const kind = fnMatch[1].toLowerCase();
  const args = splitTopLevelCommas(fnMatch[2]);
  if (!args.length) return;

  try {
    if (kind === 'linear-gradient') {
      let angleDeg = 180;
      let stopStart = 0;
      const parsedAngle = parseAngleDeg(args[0]);
      if (parsedAngle !== null && Number.isFinite(parsedAngle)) {
        angleDeg = parsedAngle;
        stopStart = 1;
      }
      const rad = ((angleDeg - 90) * Math.PI) / 180;
      const cx = x + w * 0.5;
      const cy = y + h * 0.5;
      const halfSpan = (Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad))) * 0.5;
      const grad = ctx.createLinearGradient(
        cx - Math.cos(rad) * halfSpan,
        cy - Math.sin(rad) * halfSpan,
        cx + Math.cos(rad) * halfSpan,
        cy + Math.sin(rad) * halfSpan
      );
      const stops = parseColorStops(args.slice(stopStart));
      for (const s of stops) grad.addColorStop(s.offset, s.color);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);
    } else if (kind === 'radial-gradient') {
      let cx = x + w * 0.5;
      let cy = y + h * 0.5;
      let stopStart = 0;
      const head = args[0];
      if (/circle|ellipse|at\s|closest|farthest/i.test(head)) {
        stopStart = 1;
        const atMatch = head.match(/at\s+([\d.]+%|left|center|right)(?:\s+([\d.]+%|top|center|bottom))?/i);
        if (atMatch) {
          const mapPos = (tok, size) => {
            const v = tok.toLowerCase();
            if (v === 'left' || v === 'top') return 0;
            if (v === 'center') return size * 0.5;
            if (v === 'right' || v === 'bottom') return size;
            if (v.endsWith('%')) return (parseFloat(v) / 100) * size;
            return size * 0.5;
          };
          cx = x + mapPos(atMatch[1], w);
          cy = y + mapPos(atMatch[2] || 'center', h);
        }
      }
      const maxR = Math.hypot(Math.max(cx - x, x + w - cx), Math.max(cy - y, y + h - cy));
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, maxR));
      const stops = parseColorStops(args.slice(stopStart));
      for (const s of stops) grad.addColorStop(s.offset, s.color);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);
    } else if (kind === 'conic-gradient' && typeof ctx.createConicGradient === 'function') {
      let startAngle = -Math.PI / 2;
      let cx = x + w * 0.5;
      let cy = y + h * 0.5;
      let stopStart = 0;
      if (/from\s|at\s/i.test(args[0])) {
        stopStart = 1;
        const fromMatch = args[0].match(/from\s+([\d.]+)deg/i);
        if (fromMatch) startAngle = ((parseFloat(fromMatch[1]) - 90) * Math.PI) / 180;
        const atMatch = args[0].match(/at\s+([\d.]+)%\s+([\d.]+)%/i);
        if (atMatch) {
          cx = x + (parseFloat(atMatch[1]) / 100) * w;
          cy = y + (parseFloat(atMatch[2]) / 100) * h;
        }
      }
      const grad = ctx.createConicGradient(startAngle, cx, cy);
      const stops = parseColorStops(args.slice(stopStart));
      for (const s of stops) grad.addColorStop(s.offset, s.color);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);
    }
  } catch {
    // Ignore malformed CSS color values gracefully
  }
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawImageFitted(ctx, img, x, y, w, h, fit = 'fill') {
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;
  if (!nw || !nh) return;

  if (fit === 'cover' || fit === 'contain') {
    const imgAspect = nw / nh;
    const boxAspect = w / h;
    let sx = 0;
    let sy = 0;
    let sw = nw;
    let sh = nh;
    let dx = x;
    let dy = y;
    let dw = w;
    let dh = h;

    if (fit === 'cover') {
      if (imgAspect > boxAspect) {
        sw = nh * boxAspect;
        sx = (nw - sw) * 0.5;
      } else {
        sh = nw / boxAspect;
        sy = (nh - sh) * 0.5;
      }
    } else if (imgAspect > boxAspect) {
      dh = w / imgAspect;
      dy = y + (h - dh) * 0.5;
    } else {
      dw = h * imgAspect;
      dx = x + (w - dw) * 0.5;
    }
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  } else {
    ctx.drawImage(img, x, y, w, h);
  }
}

function drawSvgFallbackShapes(ctx, svgEl, x, y, w, h) {
  const vb = (svgEl.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  const vbW = vb.length === 4 && vb[2] > 0 ? vb[2] : w;
  const vbH = vb.length === 4 && vb[3] > 0 ? vb[3] : h;
  const vbX = vb.length === 4 ? vb[0] : 0;
  const vbY = vb.length === 4 ? vb[1] : 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w / vbW, h / vbH);
  ctx.translate(-vbX, -vbY);

  const shapes = svgEl.querySelectorAll('rect, circle, ellipse, line, polygon, path');
  for (const node of shapes) {
    const tag = node.tagName.toLowerCase();
    const cs = window.getComputedStyle(node);
    const fill = node.getAttribute('fill') || cs.fill;
    const stroke = node.getAttribute('stroke') || cs.stroke;
    const sw = parseFloat(node.getAttribute('stroke-width') || cs.strokeWidth || '0');
    const op = parseFloat(node.getAttribute('opacity') || cs.opacity || '1');
    ctx.save();
    ctx.globalAlpha *= Number.isFinite(op) ? op : 1;

    const hasFill = fill && fill !== 'none' && !fill.startsWith('url(');
    const hasStroke = stroke && stroke !== 'none' && sw > 0 && !stroke.startsWith('url(');

    if (tag === 'rect') {
      const rx = parseFloat(node.getAttribute('x') || '0');
      const ry = parseFloat(node.getAttribute('y') || '0');
      const rw = parseFloat(node.getAttribute('width') || '0');
      const rh = parseFloat(node.getAttribute('height') || '0');
      const rad = parseFloat(node.getAttribute('rx') || '0');
      drawRoundedRectPath(ctx, rx, ry, rw, rh, rad);
    } else if (tag === 'circle') {
      ctx.beginPath();
      ctx.arc(
        parseFloat(node.getAttribute('cx') || '0'),
        parseFloat(node.getAttribute('cy') || '0'),
        parseFloat(node.getAttribute('r') || '0'),
        0,
        Math.PI * 2
      );
    } else if (tag === 'ellipse') {
      ctx.beginPath();
      ctx.ellipse(
        parseFloat(node.getAttribute('cx') || '0'),
        parseFloat(node.getAttribute('cy') || '0'),
        parseFloat(node.getAttribute('rx') || '0'),
        parseFloat(node.getAttribute('ry') || '0'),
        0,
        0,
        Math.PI * 2
      );
    } else if (tag === 'line') {
      ctx.beginPath();
      ctx.moveTo(parseFloat(node.getAttribute('x1') || '0'), parseFloat(node.getAttribute('y1') || '0'));
      ctx.lineTo(parseFloat(node.getAttribute('x2') || '0'), parseFloat(node.getAttribute('y2') || '0'));
    } else if (tag === 'path' && typeof Path2D !== 'undefined') {
      const d = node.getAttribute('d');
      if (d) {
        const p2d = new Path2D(d);
        if (hasFill) {
          ctx.fillStyle = fill;
          ctx.fill(p2d);
        }
        if (hasStroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = sw;
          ctx.stroke(p2d);
        }
        ctx.restore();
        continue;
      }
    } else {
      ctx.restore();
      continue;
    }

    if (hasFill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (hasStroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = sw;
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawTextLines(ctx, el, rect, cs, oy) {
  const raw = (el.textContent || '').replace(/\s+/g, ' ').trim();
  if (!raw || raw.length > 140) return;

  const fontSize = parseFloat(cs.fontSize) || 16;
  if (fontSize < 12) return;

  const x = rect.left;
  const y = rect.top + oy;
  const w = rect.width;
  const h = rect.height;

  ctx.save();
  ctx.font = `${cs.fontWeight || '500'} ${fontSize}px ${cs.fontFamily || 'sans-serif'}`;
  ctx.fillStyle = cs.color || '#1f1f1f';
  ctx.textBaseline = 'middle';

  const align = cs.textAlign || 'left';
  let tx = x;
  if (align === 'center') {
    ctx.textAlign = 'center';
    tx = x + w * 0.5;
  } else if (align === 'right' || align === 'end') {
    ctx.textAlign = 'right';
    tx = x + w;
  } else {
    ctx.textAlign = 'left';
  }

  ctx.beginPath();
  ctx.rect(x - 2, y - 2, w + 4, h + 4);
  ctx.clip();
  ctx.fillText(raw, tx, y + h * 0.5, w);
  ctx.restore();
}

function srgbChannelLuminance(c) {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function computeSampleResult(r, g, b, prevTone = null) {
  const luminance =
    0.2126 * srgbChannelLuminance(r) +
    0.7152 * srgbChannelLuminance(g) +
    0.0722 * srgbChannelLuminance(b);

  // Hysteresis band around 0.44 prevents flicker near mid-luminance transitions.
  let tone;
  if (prevTone === 'light') tone = luminance < 0.38 ? 'dark' : 'light';
  else if (prevTone === 'dark') tone = luminance > 0.48 ? 'light' : 'dark';
  else tone = luminance >= 0.43 ? 'light' : 'dark';

  const mix = tone === 'light' ? 0.35 : 0.45;
  const target = tone === 'light' ? 255 : 235;
  const br = Math.round(r * (1 - mix) + target * mix);
  const bg = Math.round(g * (1 - mix) + target * mix);
  const bb = Math.round(b * (1 - mix) + target * mix);

  return {
    luminance: Number(luminance.toFixed(4)),
    tone,
    ambientRgb: [Math.round(r), Math.round(g), Math.round(b)],
    borderHex: rgbToHex(br, bg, bb),
  };
}

function fallbackSampleFromAncestors(el) {
  if (!isBrowser || !el) {
    return computeSampleResult(248, 250, 253, null);
  }
  let node = el.parentElement;
  while (node) {
    const cs = window.getComputedStyle(node);
    const [r, g, b, a] = parseCssColor(cs.backgroundColor);
    if (a > 0.25) {
      return computeSampleResult(r, g, b, el.dataset?.glgTone || null);
    }
    node = node.parentElement;
  }
  const bodyCs = window.getComputedStyle(document.body || document.documentElement);
  const [r, g, b, a] = parseCssColor(bodyCs.backgroundColor);
  if (a > 0.1) return computeSampleResult(r, g, b, el.dataset?.glgTone || null);
  const isDark =
    document.documentElement?.getAttribute('data-theme') === 'dark' ||
    (document.documentElement?.getAttribute('data-theme') !== 'light' &&
      Boolean(window.matchMedia?.('(prefers-color-scheme: dark)')?.matches));
  return computeSampleResult(isDark ? 14 : 248, isDark ? 18 : 250, isDark ? 24 : 253, el.dataset?.glgTone || null);
}

// ── Snapshotter Factory ──────────────────────────────────────────────────────

let singletonSnapshotter = null;

/**
 * Creates a live DOM backdrop snapshotter backed by an offscreen 2D canvas.
 * @param {{ overscanY?: number, maxScale?: number, onUpdate?: (snapshotter: any) => void }} [opts]
 */
export function createBackdropSnapshotter(opts = {}) {
  const overscanY = opts.overscanY ?? 160;
  const maxScale = opts.maxScale ?? 1.25;
  const listeners = new Set();
  if (typeof opts.onUpdate === 'function') listeners.add(opts.onUpdate);

  const canvas = isBrowser ? document.createElement('canvas') : null;
  const ctx = canvas ? canvas.getContext('2d', { willReadFrequently: true }) : null;
  const svgCache = new WeakMap();
  const bgUrlCache = new Map();

  let version = 0;
  let tainted = false;
  let dirty = true;
  let viewportWidth = isBrowser ? window.innerWidth : 1280;
  let viewportHeight = isBrowser ? window.innerHeight : 720;
  let scale = 1;
  let capturedScrollX = isBrowser ? window.scrollX : 0;
  let capturedScrollY = isBrowser ? window.scrollY : 0;
  let pendingTimer = null;
  let lastCaptureTime = 0;
  let surfaceRectsProvider = typeof opts.getSurfaceRects === 'function' ? opts.getSurfaceRects : null;
  let destroyed = false;

  const MIN_CAPTURE_INTERVAL_MS = 64;

  const notify = () => {
    for (const fn of listeners) {
      try {
        fn(api);
      } catch {
        // Isolate subscriber errors
      }
    }
  };

  const scheduleCapture = (delayMs = 32) => {
    if (!isBrowser || destroyed) return;
    dirty = true;
    if (pendingTimer !== null) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const sinceLast = now - lastCaptureTime;
    const wait = Math.max(delayMs, lastCaptureTime > 0 ? MIN_CAPTURE_INTERVAL_MS - sinceLast : 0);
    pendingTimer = window.setTimeout(() => {
      pendingTimer = null;
      if (!destroyed && dirty) capture();
    }, Math.max(0, wait));
  };

  const resolveRootBgColor = () => {
    const htmlBg = window.getComputedStyle(document.documentElement).backgroundColor;
    const bodyBg = document.body ? window.getComputedStyle(document.body).backgroundColor : '';
    const [, , , ba] = parseCssColor(bodyBg);
    if (ba > 0.1) return bodyBg;
    const [, , , ha] = parseCssColor(htmlBg);
    if (ha > 0.1) return htmlBg;
    const surfaceVar = window.getComputedStyle(document.documentElement).getPropertyValue('--md-sys-color-surface').trim();
    return surfaceVar || '#f8fafd';
  };

  const paintBackgroundImage = (bgImage, x, y, w, h) => {
    if (!bgImage || bgImage === 'none') return;
    const layers = splitTopLevelCommas(bgImage).reverse(); // Paint bottom-most CSS layer first
    for (const layer of layers) {
      const trimmed = layer.trim();
      if (/^(linear|radial|conic)-gradient\(/i.test(trimmed)) {
        paintGradientLayer(ctx, trimmed, x, y, w, h);
      } else {
        const urlMatch = trimmed.match(/^url\(["']?([^"')]+)["']?\)$/i);
        if (urlMatch) {
          const src = urlMatch[1];
          let img = bgUrlCache.get(src);
          if (!img) {
            img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => scheduleCapture(16);
            img.src = src;
            bgUrlCache.set(src, img);
          }
          if (img.complete && img.naturalWidth > 0) {
            try {
              drawImageFitted(ctx, img, x, y, w, h, 'cover');
            } catch {
              tainted = true;
            }
          }
        }
      }
    }
  };

  const isInsideGlass = (el) => {
    if (!el || el === document.body || el === document.documentElement) return false;
    return Boolean(el.closest && el.closest(GLASS_SKIP_SELECTOR));
  };

  function capture() {
    if (!isBrowser || !canvas || !ctx || destroyed) return version;
    if (document.hidden) {
      dirty = true;
      return version;
    }

    if (pendingTimer !== null) {
      window.clearTimeout(pendingTimer);
      pendingTimer = null;
    }

    viewportWidth = Math.max(1, window.innerWidth || 1280);
    viewportHeight = Math.max(1, window.innerHeight || 720);
    const minY = -overscanY - 20;
    const maxY = viewportHeight + overscanY + 20;

    // Optional surface-region culling: when a provider supplies active glass rects,
    // skip painting & SVG-serializing DOM subtrees outside their padded envelopes.
    let targetRegions = null;
    if (surfaceRectsProvider) {
      try {
        const rawRects = surfaceRectsProvider();
        if (Array.isArray(rawRects)) {
          if (rawRects.length === 0) {
            dirty = true;
            lastCaptureTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
            return version;
          }
          const docEl = document.documentElement;
          const canScrollY = docEl ? docEl.scrollHeight > viewportHeight + 2 : false;
          const canScrollX = docEl ? docEl.scrollWidth > viewportWidth + 2 : false;
          const padX = canScrollX ? 120 : 48;
          const padY = canScrollY ? overscanY + 48 : 48;
          targetRegions = rawRects.map((r) => ({
            left: Math.max(-20, r.left - padX),
            top: Math.max(minY, r.top - padY),
            right: Math.min(viewportWidth + 20, r.right + padX),
            bottom: Math.min(maxY, r.bottom + padY),
          }));
        }
      } catch {
        targetRegions = null;
      }
    }

    const overlapsTargets = (rect) => {
      if (!targetRegions) return true;
      for (let i = 0; i < targetRegions.length; i += 1) {
        const t = targetRegions[i];
        if (
          rect.right >= t.left &&
          rect.left <= t.right &&
          rect.bottom >= t.top &&
          rect.top <= t.bottom
        ) {
          return true;
        }
      }
      return false;
    };

    const dpr = Math.min(window.devicePixelRatio || 1, maxScale);
    const totalH = viewportHeight + overscanY * 2;
    const maxDim = 1440;
    const fitScale = Math.min(1, maxDim / Math.max(viewportWidth * dpr, totalH * dpr));
    scale = Math.max(0.5, dpr * fitScale);

    const pixelW = Math.max(1, Math.round(viewportWidth * scale));
    const pixelH = Math.max(1, Math.round(totalH * scale));
    if (canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.width = pixelW;
      canvas.height = pixelH;
    }

    capturedScrollX = window.scrollX || 0;
    capturedScrollY = window.scrollY || 0;
    tainted = false;

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, viewportWidth, totalH);

    // 1. Base page surface color & root/body background gradients
    ctx.fillStyle = resolveRootBgColor();
    ctx.fillRect(0, 0, viewportWidth, totalH);

    if (document.body) {
      const bodyCs = window.getComputedStyle(document.body);
      paintBackgroundImage(bodyCs.backgroundImage, 0, 0, viewportWidth, totalH);
    }

    // 2. Walk visible DOM nodes in paint order (skipping glass surfaces)
    const rootNode = document.body;
    if (rootNode) {
      let paintedNodes = 0;
      const MAX_PAINT_NODES = 320;

      const walk = (el, inBackdropStage) => {
        if (!el || paintedNodes >= MAX_PAINT_NODES) return;
        const tag = el.tagName;
        if (
          !tag ||
          tag === 'SCRIPT' ||
          tag === 'STYLE' ||
          tag === 'NOSCRIPT' ||
          tag === 'TEMPLATE' ||
          tag === 'LINK' ||
          tag === 'META'
        ) {
          return;
        }
        if (el.matches && el.matches(GLASS_SKIP_SELECTOR)) return;

        const cs = window.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') return;
        const opacity = parseFloat(cs.opacity);
        if (opacity <= 0.01) return;

        const rect = el.getBoundingClientRect();
        const isStage = inBackdropStage || el.hasAttribute('data-glg-backdrop');

        const inViewport =
          rect.width >= 2 &&
          rect.height >= 2 &&
          rect.bottom >= minY &&
          rect.top <= maxY &&
          rect.right >= -20 &&
          rect.left <= viewportWidth + 20;
        const hitsTarget = inViewport && overlapsTargets(rect);

        // Skip entire subtree when clipped outside viewport or outside all target surface envelopes
        if (
          rect.width > 0 &&
          rect.height > 0 &&
          (!inViewport || !hitsTarget) &&
          cs.overflow !== 'visible' &&
          cs.overflowY !== 'visible'
        ) {
          return;
        }

        const isVisibleRect = hitsTarget;

        if (isVisibleRect) {
          const x = rect.left;
          const y = rect.top + overscanY;
          const w = rect.width;
          const h = rect.height;
          const radius = parseFloat(cs.borderTopLeftRadius) || 0;
          const bgColor = cs.backgroundColor;
          const bgImage = cs.backgroundImage;
          const [, , , bgAlpha] = parseCssColor(bgColor);
          const hasBg = bgAlpha > 0.02 || (bgImage && bgImage !== 'none');

          if (hasBg || tag === 'IMG' || tag === 'CANVAS' || tag === 'SVG' || tag === 'svg') {
            paintedNodes += 1;
            ctx.save();
            if (opacity < 0.99) ctx.globalAlpha *= opacity;
            if (radius > 0.5) {
              drawRoundedRectPath(ctx, x, y, w, h, radius);
              ctx.clip();
            }

            if (bgAlpha > 0.02) {
              ctx.fillStyle = bgColor;
              ctx.fillRect(x, y, w, h);
            }
            if (bgImage && bgImage !== 'none') {
              paintBackgroundImage(bgImage, x, y, w, h);
            }

            if (tag === 'IMG' && el.complete && el.naturalWidth > 0) {
              try {
                drawImageFitted(ctx, el, x, y, w, h, cs.objectFit || 'fill');
              } catch {
                tainted = true;
              }
            } else if (tag === 'CANVAS' && el !== canvas) {
              try {
                ctx.drawImage(el, x, y, w, h);
              } catch {
                tainted = true;
              }
            } else if (tag === 'SVG' || tag === 'svg') {
              const cachedSvg = svgCache.get(el);
              if (cachedSvg && cachedSvg.complete && cachedSvg.naturalWidth > 0) {
                try {
                  ctx.drawImage(cachedSvg, x, y, w, h);
                } catch {
                  drawSvgFallbackShapes(ctx, el, x, y, w, h);
                }
              } else {
                drawSvgFallbackShapes(ctx, el, x, y, w, h);
                if (!cachedSvg && typeof XMLSerializer !== 'undefined' && isComplexSvg(el, w, h)) {
                  try {
                    const xml = new XMLSerializer().serializeToString(el);
                    const img = new Image();
                    img.onload = () => scheduleCapture(48);
                    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
                    svgCache.set(el, img);
                  } catch {
                    // Synchronous fallback already painted
                  }
                }
              }
            }

            ctx.restore();
          }

          // Paint crisp high-contrast headings/labels inside backdrop stages so clear glass refracts text!
          if (
            isStage &&
            (el.hasAttribute('data-glg-backdrop-text') ||
              (el.children.length === 0 && /^(H1|H2|H3|H4|P|SPAN|STRONG|DIV|LABEL)$/.test(tag)))
          ) {
            drawTextLines(ctx, el, rect, cs, overscanY);
          }
        }

        if (tag === 'SVG' || tag === 'svg') return;

        for (let child = el.firstElementChild; child; child = child.nextElementSibling) {
          walk(child, isStage);
        }
      };

      for (let child = rootNode.firstElementChild; child; child = child.nextElementSibling) {
        walk(child, child.hasAttribute('data-glg-backdrop'));
      }
    }

    version += 1;
    dirty = false;
    lastCaptureTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    notify();
    return version;
  }

  /**
   * Samples the backdrop immediately behind `el` for ambient rim mirroring & adaptive WCAG text tone.
   * @param {HTMLElement} el
   * @returns {{ luminance: number, tone: 'light' | 'dark', ambientRgb: [number, number, number], borderHex: string }}
   */
  function sampleElementBackdrop(el) {
    if (!isBrowser || !el || !canvas || !ctx) {
      return fallbackSampleFromAncestors(el);
    }
    if (dirty || version === 0) capture();
    if (tainted) return fallbackSampleFromAncestors(el);

    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) {
      return fallbackSampleFromAncestors(el);
    }

    const scrollDeltaY = (window.scrollY || 0) - capturedScrollY;
    const left = Math.max(0, Math.min(viewportWidth - 1, rect.left));
    const top = Math.max(0, Math.min(viewportHeight + overscanY * 2 - 1, rect.top + overscanY + scrollDeltaY));
    const right = Math.max(left + 1, Math.min(viewportWidth, rect.right));
    const bottom = Math.max(top + 1, Math.min(viewportHeight + overscanY * 2, rect.bottom + overscanY + scrollDeltaY));

    const sx = Math.max(0, Math.floor(left * scale));
    const sy = Math.max(0, Math.floor(top * scale));
    const sw = Math.max(1, Math.min(canvas.width - sx, Math.ceil((right - left) * scale)));
    const sh = Math.max(1, Math.min(canvas.height - sy, Math.ceil((bottom - top) * scale)));

    try {
      const data = ctx.getImageData(sx, sy, sw, sh).data;
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let count = 0;
      const stepX = Math.max(1, Math.floor(sw / 5));
      const stepY = Math.max(1, Math.floor(sh / 5));

      for (let py = 0; py < sh; py += stepY) {
        for (let px = 0; px < sw; px += stepX) {
          const idx = (py * sw + px) * 4;
          rSum += data[idx];
          gSum += data[idx + 1];
          bSum += data[idx + 2];
          count += 1;
        }
      }

      if (count > 0) {
        return computeSampleResult(
          rSum / count,
          gSum / count,
          bSum / count,
          el.dataset?.glgTone || null
        );
      }
    } catch {
      tainted = true;
    }

    return fallbackSampleFromAncestors(el);
  }

  // ── Lifecycle Listeners (Zero-polling, wake only on changes) ──
  const onResize = () => {
    if (!isBrowser) return;
    const nw = Math.max(1, window.innerWidth || 1280);
    const nh = Math.max(1, window.innerHeight || 720);
    if (nw === viewportWidth && nh === viewportHeight) return;
    if (version === 0 && !dirty) return;
    scheduleCapture(80);
  };
  const onSeedChange = () => scheduleCapture(16);
  const onMediaLoad = (e) => {
    if (e.target && e.target.tagName === 'IMG' && !isInsideGlass(e.target)) {
      scheduleCapture(32);
    }
  };
  const onVisibilityChange = () => {
    if (!document.hidden && dirty && !destroyed) {
      scheduleCapture(16);
    }
  };

  let themeObserver = null;
  let scrollSettleTimer = null;

  const onScroll = () => {
    const dy = Math.abs((window.scrollY || 0) - capturedScrollY);
    if (dy > overscanY * 0.65) {
      // Never block scroll with a synchronous DOM walk; throttle via scheduleCapture.
      scheduleCapture(48);
    } else {
      if (scrollSettleTimer) window.clearTimeout(scrollSettleTimer);
      scrollSettleTimer = window.setTimeout(() => {
        scrollSettleTimer = null;
        if (!destroyed && Math.abs((window.scrollY || 0) - capturedScrollY) > 4) {
          scheduleCapture(0);
        }
      }, 140);
    }
  };

  if (isBrowser) {
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('glg:seedchange', onSeedChange);
    document.addEventListener('load', onMediaLoad, true);
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (typeof MutationObserver !== 'undefined') {
      themeObserver = new MutationObserver((mutations) => {
        for (const m of mutations) {
          if (m.type === 'attributes') {
            scheduleCapture(16);
            return;
          }
          if (m.type === 'childList') {
            if (isGlassOnlyMutation(m)) continue;
            const target = m.target instanceof Element ? m.target : null;
            if (target && !isInsideGlass(target) && (target.hasAttribute('data-glg-backdrop') || target.closest?.('[data-glg-backdrop]'))) {
              scheduleCapture(32);
              return;
            }
          }
        }
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme', 'data-glg-seed', 'class'],
      });
      if (document.body) {
        themeObserver.observe(document.body, {
          childList: true,
          subtree: true,
        });
      }
    }
  }

  const api = {
    get canvas() {
      return canvas;
    },
    get width() {
      return viewportWidth;
    },
    get height() {
      return viewportHeight;
    },
    get overscanY() {
      return overscanY;
    },
    get scale() {
      return scale;
    },
    get version() {
      return version;
    },
    get capturedScrollX() {
      return capturedScrollX;
    },
    get capturedScrollY() {
      return capturedScrollY;
    },
    capture,
    setSurfaceRectsProvider(fn) {
      surfaceRectsProvider = typeof fn === 'function' ? fn : null;
    },
    invalidate(immediate = false) {
      dirty = true;
      if (immediate) return capture();
      scheduleCapture(16);
      return version;
    },
    sampleElementBackdrop,
    getTextureSource() {
      if (dirty || version === 0) capture();
      return canvas;
    },
    subscribe(fn) {
      if (typeof fn === 'function') listeners.add(fn);
      return () => listeners.delete(fn);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (pendingTimer !== null) {
        window.clearTimeout(pendingTimer);
        pendingTimer = null;
      }
      if (scrollSettleTimer !== null) {
        window.clearTimeout(scrollSettleTimer);
        scrollSettleTimer = null;
      }
      if (isBrowser) {
        window.removeEventListener('resize', onResize);
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('glg:seedchange', onSeedChange);
        document.removeEventListener('load', onMediaLoad, true);
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      themeObserver?.disconnect();
      themeObserver = null;
      listeners.clear();
      surfaceRectsProvider = null;
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      if (singletonSnapshotter === api) {
        singletonSnapshotter = null;
      }
    },
  };

  return api;
}

/**
 * Returns the shared singleton backdrop snapshotter.
 */
export function getBackdropSnapshotter() {
  if (!singletonSnapshotter) {
    singletonSnapshotter = createBackdropSnapshotter();
  }
  return singletonSnapshotter;
}

/**
 * Marks the live DOM backdrop snapshot dirty and triggers a re-capture + WebGL2 upload.
 * @param {boolean} [immediate=false]
 */
export function invalidateBackdrop(immediate = false) {
  if (!singletonSnapshotter) return 0;
  return singletonSnapshotter.invalidate(immediate);
}

/**
 * Samples the underlying backdrop behind `el` for ambient rim mirroring & adaptive light/dark tone.
 * @param {HTMLElement} el
 * @returns {{ luminance: number, tone: 'light' | 'dark', ambientRgb: [number, number, number], borderHex: string }}
 */
export function sampleElementBackdrop(el) {
  return getBackdropSnapshotter().sampleElementBackdrop(el);
}
