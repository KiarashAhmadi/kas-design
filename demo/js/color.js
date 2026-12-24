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
  const nc = Math.min(0.014, pc * 0.075);
  const nv = Math.min(0.02, pc * 0.11);
  // name: [hue offset, lightness, chroma, background to check against]
  return dark
    ? {
        primary: [0, 0.81, Math.min(pc * 0.58, 0.105)],
        'on-primary': [0, 0.26, Math.min(pc * 0.85, 0.13), 'primary'],
        'primary-container': [0, 0.37, Math.min(pc * 0.78, 0.14)],
        'on-primary-container': [0, 0.92, Math.min(pc * 0.34, 0.06), 'primary-container'],
        secondary: [-16, 0.82, Math.min(sc * 0.78, 0.095)],
        'secondary-container': [-16, 0.36, Math.min(sc * 0.82, 0.095)],
        'on-secondary-container': [-16, 0.92, Math.min(sc * 0.45, 0.055), 'secondary-container'],
        tertiary: [-115, 0.82, Math.min(tc * 0.68, 0.115)],
        'on-tertiary': [-115, 0.26, Math.min(tc * 0.8, 0.095), 'tertiary'],
        'tertiary-container': [-115, 0.36, Math.min(tc * 0.75, 0.11)],
        'on-tertiary-container': [-115, 0.92, Math.min(tc * 0.42, 0.06), 'tertiary-container'],
        surface: [0, 0.175, nc * 1.15],
        'sc-lowest': [0, 0.135, nc * 1.05],
        'sc-low': [0, 0.205, nc * 1.15],
        sc: [0, 0.232, nc * 1.2],
        'sc-high': [0, 0.272, nc * 1.25],
        'sc-highest': [0, 0.312, nc * 1.3],
        'on-surface': [0, 0.91, nv * 0.4, 'sc-highest'],
        'on-surface-variant': [0, 0.82, nv * 0.65, 'sc-highest'],
        outline: [0, 0.65, nv * 0.6],
        'outline-variant': [0, 0.39, nv * 0.5],
        'inverse-surface': [0, 0.91, nc * 0.8],
        'inverse-on-surface': [0, 0.3, nc * 0.3, 'inverse-surface'],
        'inverse-primary': [0, 0.47, pc, 'inverse-surface'],
      }
    : {
        primary: [0, 0.47, pc, 'surface'],
        'on-primary': [0, 1, 0, 'primary'],
        'primary-container': [0, 0.905, Math.min(pc * 0.42, 0.072)],
        'on-primary-container': [0, 0.24, Math.min(pc * 0.8, 0.14), 'primary-container'],
        secondary: [-16, 0.48, sc, 'surface'],
        'secondary-container': [-16, 0.91, Math.min(sc * 0.55, 0.068)],
        'on-secondary-container': [-16, 0.23, Math.min(sc * 0.9, 0.1), 'secondary-container'],
        tertiary: [-115, 0.47, tc, 'surface'],
        'on-tertiary': [-115, 1, 0, 'tertiary'],
        'tertiary-container': [-115, 0.91, Math.min(tc * 0.48, 0.072)],
        'on-tertiary-container': [-115, 0.24, Math.min(tc * 0.8, 0.11), 'tertiary-container'],
        surface: [0, 0.985, nc * 0.85],
        'sc-lowest': [0, 1, 0],
        'sc-low': [0, 0.972, nc * 0.95],
        sc: [0, 0.956, nc * 1.05],
        'sc-high': [0, 0.938, nc * 1.15],
        'sc-highest': [0, 0.916, nc * 1.25],
        'on-surface': [0, 0.22, nv * 0.4, 'sc-highest'],
        'on-surface-variant': [0, 0.39, nv * 0.65, 'sc-highest'],
        outline: [0, 0.56, nv * 0.6],
        'outline-variant': [0, 0.82, nv * 0.5],
        'inverse-surface': [0, 0.29, nc * 0.8],
        'inverse-on-surface': [0, 0.96, nc * 0.3, 'inverse-surface'],
        'inverse-primary': [0, 0.81, Math.min(pc * 0.62, 0.11), 'inverse-surface'],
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
