// Dynamic color: derives the interface palette from a seed in OKLCH, keeping every role at its
// reference lightness and adjusting inks until each pair reaches 4.5:1.

const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

export function luminance([r, g, b]) {
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function hexToOklch(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(a, bb), (Math.atan2(bb, a) * 180) / Math.PI];
}

function oklchToRgb(L, C, H) {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

// Out-of-gamut colors are mapped back by reducing chroma, which keeps the hue.
function toSrgb(L, C, H) {
  let c = C;
  for (let i = 0; i < 24; i++) {
    const rgb = oklchToRgb(L, c, H);
    if (rgb.every((v) => v >= -0.0005 && v <= 1.0005)) break;
    c *= 0.9;
  }
  return oklchToRgb(L, c, H).map((v) => gam(Math.min(1, Math.max(0, v))));
}

const toHex = (rgb) => '#' + rgb.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');

function roles(pc, dark) {
  const sc = Math.max(0.05, Math.min(0.12, pc * 0.58));
  const tc = Math.max(0.08, Math.min(0.16, pc * 0.72));
  // Surfaces carry a trace of the hue that grows with each container step. A neutral seed keeps
  // only a hint of it.
  const n = pc < 0.02 ? 0.4 : 1;
  // name: [hue offset, lightness, chroma, background to check against]
  return dark
    ? {
        primary: [0, 0.825, pc * 0.4],
        'on-primary': [0, 0.32, pc * 0.6, 'primary'],
        'primary-container': [0, 0.405, pc * 0.62],
        'on-primary-container': [0, 0.912, pc * 0.2, 'primary-container'],
        secondary: [-16, 0.82, sc * 0.86],
        'secondary-container': [-16, 0.395, sc * 0.82],
        'on-secondary-container': [-16, 0.91, sc * 0.43, 'secondary-container'],
        tertiary: [-115, 0.8, tc * 0.95],
        'on-tertiary': [-115, 0.3, tc * 0.55, 'tertiary'],
        'tertiary-container': [-115, 0.386, tc * 0.75],
        'on-tertiary-container': [-115, 0.911, tc * 0.45, 'tertiary-container'],
        surface: [0, 0.18, 0.014 * n],
        'sc-lowest': [0, 0.15, 0.012 * n],
        'sc-low': [0, 0.21, 0.018 * n],
        sc: [0, 0.235, 0.021 * n],
        'sc-high': [0, 0.28, 0.026 * n],
        'sc-highest': [0, 0.33, 0.031 * n],
        'on-surface': [0, 0.916, 0.004 * n, 'sc-highest'],
        'on-surface-variant': [0, 0.827, 0.008 * n, 'sc-highest'],
        outline: [0, 0.654, 0.008 * n],
        'outline-variant': [0, 0.395, 0.008 * n],
        'inverse-surface': [0, 0.916, 0.004 * n],
        'inverse-on-surface': [0, 0.31, 0.004 * n, 'inverse-surface'],
        'inverse-primary': [0, 0.49, pc, 'inverse-surface'],
      }
    : {
        primary: [0, 0.49, pc, 'surface'],
        'on-primary': [0, 1, 0, 'primary'],
        'primary-container': [0, 0.912, pc * 0.36],
        'on-primary-container': [0, 0.245, pc * 0.45, 'primary-container'],
        secondary: [-16, 0.48, sc, 'surface'],
        'secondary-container': [-16, 0.91, sc * 0.46],
        'on-secondary-container': [-16, 0.224, sc * 0.5, 'secondary-container'],
        tertiary: [-115, 0.47, tc, 'surface'],
        'on-tertiary': [-115, 1, 0, 'tertiary'],
        'tertiary-container': [-115, 0.911, tc * 0.45],
        'on-tertiary-container': [-115, 0.243, tc * 0.45, 'tertiary-container'],
        surface: [0, 0.985, 0.005 * n],
        'sc-lowest': [0, 1, 0],
        'sc-low': [0, 0.973, 0.009 * n],
        sc: [0, 0.96, 0.012 * n],
        'sc-high': [0, 0.94, 0.015 * n],
        'sc-highest': [0, 0.917, 0.018 * n],
        'on-surface': [0, 0.24, 0.004 * n, 'sc-highest'],
        'on-surface-variant': [0, 0.395, 0.008 * n, 'sc-highest'],
        outline: [0, 0.565, 0.008 * n],
        'outline-variant': [0, 0.83, 0.008 * n],
        'inverse-surface': [0, 0.31, 0.004 * n],
        'inverse-on-surface': [0, 0.96, 0.002 * n, 'inverse-surface'],
        'inverse-primary': [0, 0.825, pc * 0.4, 'inverse-surface'],
      };
}

/** Returns role name to hex for the given seed and theme. */
export function paletteFromSeed(seedHex, dark) {
  const [, rawC, rawH] = hexToOklch(seedHex);
  const neutral = rawC < 0.02;
  const H = neutral ? 255 : rawH;
  const pc = neutral ? 0.015 : Math.max(0.11, Math.min(0.21, rawC));
  const table = roles(pc, dark);
  const out = {};
  for (const [name, [dh, L, C]] of Object.entries(table)) out[name] = toSrgb(L, C, (H + dh + 360) % 360);
  // Contrast pass: move each ink away from its background until the pair reaches 4.65:1.
  for (const [name, [dh, L, C, against]] of Object.entries(table)) {
    if (!against) continue;
    let l = L;
    const step = luminance(out[against]) > 0.3 ? -0.015 : 0.015;
    for (let i = 0; i < 40 && contrast(out[name], out[against]) < 4.65; i++) {
      l = Math.min(1, Math.max(0, l + step));
      out[name] = toSrgb(l, C, (H + dh + 360) % 360);
    }
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, toHex(v)]));
}

let applied = [];

/** Re-tints the interface. The default seed uses the exact reference palette in the stylesheet. */
export function applySeed(seedHex, dark) {
  const style = document.documentElement.style;
  for (const name of applied) style.removeProperty(`--${name}`);
  applied = [];
  if (seedHex.toUpperCase() === '#0B57D0') return;
  for (const [name, hex] of Object.entries(paletteFromSeed(seedHex, dark))) {
    style.setProperty(`--${name}`, hex);
    applied.push(name);
  }
}
