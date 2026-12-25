// The demo's glass renderer.
//
// Glass is drawn in three layers, from back to front, so each one bends what is really beneath it:
//
//   page   The base canvas, behind the page. It draws the artwork, every tonal plate, and the glass
//          that sits on the page.
//   fixed  The bars canvas, above the page. While a page scrolls beneath the top row and the dock,
//          they are drawn here and bend the page's glass and text too. Over the bare wallpaper
//          there is nothing else to bend, so they join the page layer and save a capture.
//   over   The over canvas, above everything. Menus, dialogs, toasts, and the page sweep.
//
// Rendering is driven by change. A layer's backdrop is captured once for all of its glass, and
// again only when that backdrop changes. When nothing moves, no frames are produced.

import { ART_FRAGMENT, hexToRgb } from './art.js';
import { contrast } from './color.js';
import { Spring, stepSprings, reduceMotion, onWake } from './motion.js';

// Rim refraction, rim dispersion, frost radius, elevation level, and tints per material.
const MATERIALS = {
  clear: { refract: 0.95, disp: 0.65, frost: 6.5, level: 2, light: [1, 1, 1, 0.24], dark: [0.13, 0.16, 0.22, 0.34], probe: 'ink' },
  lens: { refract: 1.15, disp: 0.78, frost: 4.5, level: 3, light: [1, 1, 1, 0.18], dark: [0.16, 0.21, 0.29, 0.28], probe: 'tone', mag: 1.12 },
  tinted: { refract: 0.75, disp: 0.35, frost: 8, level: 1, own: 0.78, probe: 'own' },
  card: { refract: 0.68, disp: 0.42, frost: 11, level: 2, light: [0.99, 0.995, 1, 0.46], dark: [0.13, 0.16, 0.21, 0.56], probe: 'ink' },
  bar: { refract: 0.62, disp: 0.34, frost: 12, level: 1, light: [0.96, 0.975, 1, 0.56], dark: [0.1, 0.13, 0.18, 0.62], probe: 'ink' },
  overlay: { refract: 0.55, disp: 0.28, frost: 14, level: 4, light: [0.95, 0.97, 0.99, 0.64], dark: [0.13, 0.16, 0.22, 0.68], probe: 'roles' },
};
// Two shadow layers per elevation level: vertical offset, blur, spread, opacity.
const SHADOWS = {
  light: [null, [1, 2, 0, 0.06, 1, 3, 1, 0.04], [2, 6, 0, 0.07, 6, 16, 0, 0.06], [4, 12, 0, 0.08, 16, 36, 0, 0.1], [8, 24, 0, 0.1, 24, 56, 0, 0.14]],
  dark: [null, [1, 2, 0, 0.35, 1, 3, 1, 0.22], [3, 8, 0, 0.4, 8, 20, 0, 0.28], [6, 16, 0, 0.45, 18, 40, 0, 0.36], [12, 28, 0, 0.5, 28, 64, 0, 0.48]],
};
const INK_DARK = [0.122, 0.122, 0.122];
const INK_LIGHT = [0.953, 0.965, 0.988];
const MAX_MEMBERS = 6;
const MAX_PROBES = 64;
const GRID = 5; // probe points per side
// The heavier frosts of the fixed and over layers hide the detail of a full-size backdrop.
const HALF = 0.5;

const VERT = `#version 300 es
in vec2 aPos;
uniform vec4 uQuad;
uniform vec2 uRes;
out vec2 vPx;
void main() {
  vPx = uQuad.xy + aPos * uQuad.zw;
  vec2 c = vPx / uRes * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
}`;

const SDF = `
float sdBox(vec2 p, vec2 b, vec4 r) {
  float rad = p.x > 0.0 ? (p.y > 0.0 ? r.z : r.y) : (p.y > 0.0 ? r.w : r.x);
  vec2 q = abs(p) - b + rad;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - rad;
}`;

// Flat fills: tonal plates, windows onto the artwork, and texture copies.
const PLATE_FRAG = `#version 300 es
precision highp float;
in vec2 vPx;
out vec4 o;
uniform vec2 uRes;
uniform vec4 uRect;
uniform vec4 uRad;
uniform vec4 uColor;
uniform vec4 uMap;        // where the texture lies: x, y, width, height
uniform sampler2D uTex;
uniform int uUseTex;
${SDF}
void main() {
  float cov = clamp(0.5 - sdBox(vPx - uRect.xy, uRect.zw, uRad), 0.0, 1.0);
  if (cov <= 0.0) discard;
  vec4 c = uUseTex == 1 ? texture(uTex, vec2(vPx.x - uMap.x, uMap.y + uMap.w - vPx.y) / uMap.zw) : uColor;
  o = c * cov;
}`;

// One liquid shape made of up to six rounded rectangles, or the page sweep band.
const GLASS_FRAG = `#version 300 es
precision highp float;
in vec2 vPx;
out vec4 o;
uniform sampler2D uScene;
uniform vec2 uRes;
uniform float uDpr;
uniform int uCount;
uniform vec4 uRect[${MAX_MEMBERS}];
uniform vec4 uRad[${MAX_MEMBERS}];
uniform vec4 uTint[${MAX_MEMBERS}];
uniform float uK;
uniform vec2 uTilt[${MAX_MEMBERS}];      // cosine and sine of each member's lean
uniform vec4 uMat;       // rim refraction, rim dispersion, frost radius, half of the smaller side
uniform vec4 uShadow[2]; // offset, blur, spread, opacity
uniform vec3 uShadowInk;
uniform float uScale;    // backdrop pixels per screen pixel
uniform float uMag;
uniform float uAlpha;
uniform float uDark;
uniform vec2 uPointer;
uniform vec4 uRipple;    // x, y, radius, strength
uniform int uMode;       // 0 shape, 1 sweep band
uniform vec4 uSweep;     // direction x, direction y, band start, band end
uniform float uMirror;   // 1 when the band crosses from the right
${SDF}
float smin(float a, float b, float k) {
  if (k <= 0.0) return min(a, b);
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float member(vec2 p, int i) {
  vec2 q = p - uRect[i].xy;
  q = vec2(q.x * uTilt[i].x + q.y * uTilt[i].y, q.y * uTilt[i].x - q.x * uTilt[i].y);
  return sdBox(q, uRect[i].zw, uRad[i]);
}
float along(vec2 p) {
  return dot(uMirror > 0.5 ? vec2(uRes.x - p.x, p.y) : p, uSweep.xy);
}
float sdf(vec2 p) {
  if (uMode == 1) { float s = along(p); return max(uSweep.z - s, s - uSweep.w); }
  float d = 1e6;
  for (int i = 0; i < ${MAX_MEMBERS}; i++) {
    if (i >= uCount) break;
    float di = member(p, i);
    d = i == 0 ? di : smin(d, di, uK);
  }
  return d;
}
// Tint, lens center, and bevel width, blended across merged members.
void info(vec2 p, out vec4 tint, out vec2 center, out float bevel) {
  if (uMode == 1) {
    float u = clamp(along(p) / dot(uRes, uSweep.xy), 0.0, 1.0) * 3.0;
    vec3 blue = vec3(0.102, 0.451, 0.910), red = vec3(0.851, 0.188, 0.145);
    vec3 yellow = vec3(0.976, 0.671, 0.0), green = vec3(0.094, 0.502, 0.220);
    vec3 c = u < 1.0 ? mix(blue, red, u) : u < 2.0 ? mix(red, yellow, u - 1.0) : mix(yellow, green, u - 2.0);
    tint = vec4(c, 0.48); center = p; bevel = 72.0 * uDpr;
    return;
  }
  float ds[${MAX_MEMBERS}];
  float dm = 1e6;
  for (int i = 0; i < ${MAX_MEMBERS}; i++) {
    if (i >= uCount) break;
    ds[i] = member(p, i);
    dm = min(dm, ds[i]);
  }
  float soft = max(uK * 0.5, 1.0), ws = 0.0;
  tint = vec4(0.0); center = vec2(0.0); bevel = 0.0;
  for (int i = 0; i < ${MAX_MEMBERS}; i++) {
    if (i >= uCount) break;
    float w = exp(-(ds[i] - dm) / soft);
    ws += w; tint += uTint[i] * w; center += uRect[i].xy * w;
    bevel += clamp(min(uRect[i].z, uRect[i].w) * 0.52, 7.0 * uDpr, 24.0 * uDpr) * w;
  }
  tint /= ws; center /= ws; bevel /= ws;
}
vec3 scene(vec2 p, float lod) {
  return textureLod(uScene, vec2(p.x, uRes.y - p.y) / uRes, lod).rgb;
}
// One soft shadow layer: a blurred edge, thinner beneath a shape narrower than its blur.
float shade(vec2 p, vec4 s) {
  float d = sdf(p - vec2(0.0, s.x)) - s.z;
  float k = 3.4 / s.y;
  return s.w * (1.0 / (1.0 + exp(d * k)) - 1.0 / (1.0 + exp((d + uMat.w * 2.0) * k)));
}
void main() {
  vec2 p = vPx;
  float d = sdf(p);
  float cov = clamp(0.5 - d, 0.0, 1.0);
  float shadow = 0.0;
  if (uMode == 0 && cov < 1.0) shadow = 1.0 - (1.0 - shade(p, uShadow[0])) * (1.0 - shade(p, uShadow[1]));
  if (cov <= 0.0) {
    if (shadow < 0.002) discard;
    o = vec4(uShadowInk, 1.0) * shadow * uAlpha;
    return;
  }
  vec4 tint; vec2 center; float bevel;
  info(p, tint, center, bevel);
  float edge = 1.0 - clamp(-d / bevel, 0.0, 1.0);   // 1 at the rim, 0 in the flat center
  // The flat center bends nothing, so it skips the work of finding the rim's direction.
  vec2 n = vec2(0.0);
  if (edge > 0.0) {
    n = vec2(sdf(p + vec2(1.0, 0.0)) - sdf(p - vec2(1.0, 0.0)), sdf(p + vec2(0.0, 1.0)) - sdf(p - vec2(0.0, 1.0)));
    n /= max(length(n), 1e-4);
  }

  // Refraction: inside the bevel, show the backdrop from a point shifted inward.
  vec2 base = center + (p - center) / uMag;
  vec2 rp = p - uRipple.xy;
  float rl = length(rp);
  float rr = (rl - uRipple.z) / (16.0 * uDpr);
  float ring = uRipple.w * exp(-rr * rr);
  base -= rp / max(rl, 1.0) * ring * 8.0 * uDpr;
  vec2 off = -n * 0.4 * uMat.x * bevel * pow(edge, 1.5);

  // Frost, with the color channels separated only where the rim bends.
  float frost = max(uMat.z * uDpr, 0.5);
  float lod = max(log2(frost * uScale) - 1.0, 0.0);
  float spread = 0.14 * uMat.y;
  bool fringe = dot(off, off) > 0.05;
  vec3 col = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 2.39996;
    vec2 q = base + vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 8.0) * frost;
    if (fringe) {
      col.r += scene(q + off * (1.0 - spread), lod).r;
      col.g += scene(q + off, lod).g;
      col.b += scene(q + off * (1.0 + spread), lod).b;
    } else {
      col += scene(q + off, lod);
    }
  }
  col /= 8.0;
  col = mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, 1.12);
  col = mix(col, tint.rgb, tint.a);

  // Light: a bright upper rim, a lower rim that picks up nearby color, and a highlight that
  // follows the pointer.
  float up = max(-n.y, 0.0), down = max(n.y, 0.0);
  float rim = smoothstep(1.8 * uDpr, 0.0, -d);
  float band = edge * edge;
  vec2 pd = (p - uPointer) / (130.0 * uDpr);
  float glow = exp(-dot(pd, pd));
  if (down * band > 0.0) col = mix(col, scene(p + n * bevel * 1.3, max(4.0 + log2(uScale), 0.0)), down * band * 0.26);
  col += band * (up * 0.1 - down * 0.05) + glow * band * 0.12 + ring * 0.1;
  col = mix(col, vec3(1.0), clamp(rim * (pow(up, 1.5) * mix(0.85, 0.3, uDark) + 0.08 + glow * 0.5), 0.0, 1.0));

  float ga = cov * uAlpha;
  float sa = shadow * uAlpha * (1.0 - cov);
  o = vec4(col * ga + uShadowInk * sa * (1.0 - ga), ga + sa * (1.0 - ga));
}`;

// Reads the backdrop behind each glass surface at a grid of points, for adaptive ink.
const PROBE_FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uScene;
uniform vec2 uScreen;
uniform float uLod;
uniform vec4 uP[${MAX_PROBES}];
void main() {
  ivec2 t = ivec2(gl_FragCoord.xy);
  vec4 r = uP[t.y];
  vec2 g = (vec2(float(t.x % ${GRID}), float(t.x / ${GRID})) / ${(GRID - 1) / 2}.0 - 1.0) * 0.76;
  vec2 p = r.xy + g * r.zw;
  o = textureLod(uScene, vec2(p.x, uScreen.y - p.y) / uScreen, uLod);
}`;

// Programs are all sent to the compiler at once and collected when they are ready, so the page is
// usable, on its solid forms, while they compile.
function program(gl, vs, fs) {
  const p = gl.createProgram();
  const shaders = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
    return s;
  });
  gl.bindAttribLocation(p, 0, 'aPos');
  gl.linkProgram(p);
  return { gl, p, u: null, shaders };
}

function compiled({ gl, p }) {
  const ext = gl.getExtension('KHR_parallel_shader_compile');
  return !ext || gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR);
}

function finish(prog) {
  if (prog.u) return;
  const { gl, p, shaders } = prog;
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || shaders.map((s) => gl.getShaderInfoLog(s)).join('\n'));
  for (const s of shaders) gl.deleteShader(s);
  prog.u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(p, i).name;
    prog.u[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
  }
}

function context(canvas, attrs) {
  const gl = canvas.getContext('webgl2', attrs);
  if (!gl) return null;
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return { gl, plate: program(gl, VERT, PLATE_FRAG), glass: program(gl, VERT, GLASS_FRAG), probe: program(gl, VERT, PROBE_FRAG) };
}

function texture(gl, mips) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

function target(gl, mips) {
  return { tex: texture(gl, mips), fbo: gl.createFramebuffer(), w: 0, h: 0 };
}

function sizeTarget(gl, t, w, h) {
  if (t.w === w && t.h === h) return;
  t.w = w;
  t.h = h;
  gl.bindTexture(gl.TEXTURE_2D, t.tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
}

export function parseColor(str) {
  const n = str.match(/-?[\d.]+(e-?\d+)?/g)?.map(Number) || [0, 0, 0, 0];
  const unit = str.startsWith('color(') ? 1 : 255;
  return [n[0] / unit, n[1] / unit, n[2] / unit, n[3] ?? 1];
}

const mix = (c, t, a) => [c[0] + (t[0] - c[0]) * a, c[1] + (t[1] - c[1]) * a, c[2] + (t[2] - c[2]) * a];

// The smallest tint strength at which every ink reaches 4.5:1 over every sampled backdrop point.
function guard(samples, tint, inks, from) {
  for (let a = from; a < 0.96; a += 0.04) {
    if (samples.every((s) => inks.every((ink) => contrast(mix(s, tint, a), ink) >= 4.6))) return a;
  }
  return 0.96;
}

// CSS changes that move or reshape something the renderer draws.
const MOVES = /radius|margin|padding|width|height|transform|translate|scale|opacity|column-rule/;

export function createGlass({ base, bars, over, app, scrim, onFail, onSlow }) {
  const root = document.documentElement;
  const B = context(base, { alpha: false, antialias: false, depth: false, stencil: false });
  const O = B && context(over, { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!B || !O) {
    root.classList.add('no-canvas');
    return null;
  }
  const gl = B.gl;
  const og = O.gl;
  const barsCtx = bars.getContext('2d');
  const artProgram = program(gl, VERT, ART_FRAGMENT);
  const programs = [B.plate, B.glass, B.probe, O.plate, O.glass, O.probe, artProgram];
  const artT = target(gl, false);
  const sceneT = target(gl, true);
  const fixedT = target(og, true);
  const overT = target(og, true);
  const baseCopy = texture(og, false);
  const paints = { pageInk: createPaint(B), fixedInk: createPaint(O), page: createPaint(O), labels: createPaint(O) };
  const probers = { page: createProber(B), fixed: createProber(O), over: createProber(O) };
  const solidQuery = matchMedia('(prefers-reduced-transparency: reduce)');

  const states = new WeakMap();
  const stats = { frames: 0, captures: 0, active: false };
  let ready = false;
  let started = false;
  let failed = false;
  let forceSolid = false;
  let dpr = 1;
  let W = 0;
  let H = 0;
  let art = null;
  let artDirty = true;
  let paintDirty = true;
  let labelsDirty = true;
  let copyStale = true;
  let pointer = [-1e5, -1e5];
  let sweep = null;
  let listed = null;
  let cards = new Map();
  let layers = { page: layer(), fixed: layer(), over: layer() };
  let seen = {};
  let hadInk = { page: false, fixed: false };
  let lifted = false;
  let overDrawn = false;
  let barBoxes = [];
  let probeDue = false;
  let raf = 0;
  let until = 0;
  let last = 0;
  let lastProbe = 0;
  let pace = { n: 0, late: 0 };

  function layer() {
    return { items: [], plates: [], blobs: [], inks: [], regions: [] };
  }
  const stateOf = (el) => {
    let s = states.get(el);
    if (!s) states.set(el, (s = { cs: getComputedStyle(el) }));
    return s;
  };
  const isDark = () => root.dataset.theme === 'dark';
  const isSolid = () => forceSolid || solidQuery.matches;
  const rootStyle = getComputedStyle(root);
  const role = (name) => hexToRgb(rootStyle.getPropertyValue(`--${name}`).trim());

  function fail(error) {
    if (failed) return;
    failed = true;
    root.classList.add('solid', 'plain', 'no-canvas');
    root.dataset.render = 'rest';
    console.error('The glass renderer stopped, so the page is showing its solid forms.', error);
    onFail?.();
  }

  // Finishes setting up once every program has compiled. Pass true to wait for them.
  function prepare(wait = false) {
    if (ready || failed) return ready;
    if (!wait && !programs.every(compiled)) return false;
    try {
      programs.forEach(finish);
      ready = true;
    } catch (error) {
      fail(error);
    }
    return ready;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(innerWidth * dpr));
    const h = Math.max(1, Math.round(innerHeight * dpr));
    if (w === W && h === H) return;
    W = w;
    H = h;
    base.width = over.width = w;
    base.height = over.height = h;
    sizeTarget(gl, artT, w, h);
    sizeTarget(gl, sceneT, w, h);
    sizeTarget(og, fixedT, Math.ceil(w * HALF), Math.ceil(h * HALF));
    sizeTarget(og, overT, Math.ceil(w * HALF), Math.ceil(h * HALF));
    barBoxes = [];
    seen = {};
    artDirty = paintDirty = labelsDirty = copyStale = true;
  }

  // ── Reading the page ───────────────────────────────────────────────────────────────────────

  // Everything the renderer draws, listed once and again only when the page's structure changes.
  function list() {
    if (listed) return listed;
    const place = (el) => {
      const clips = [];
      for (let c = el.closest('[data-clip]'); c; c = c.parentElement?.closest('[data-clip]')) clips.push(c);
      return {
        el,
        clips,
        card: el.closest('[data-prune]'),
        melt: el.closest('[data-melt]'),
        track: el.closest('[data-track]'),
        layer: el.closest('[data-over]') ? 'over' : el.closest('[data-fixed]') ? 'fixed' : 'page',
      };
    };
    return (listed = {
      surfaces: [...document.querySelectorAll('[data-plate],[data-glass]')].map(place),
      inks: [...document.querySelectorAll('[data-ink]')].map(place),
    });
  }

  function collect(now, dt) {
    const next = { page: layer(), fixed: layer(), over: layer() };
    const groups = new Map();
    const clips = new Map();
    const lenses = [];
    const solid = isSolid();
    const themeTone = isDark() ? 'dark' : 'light';
    const vw = innerWidth;
    const vh = innerHeight;
    const ease = 1 - Math.exp(-dt * 16);
    let moving = false;
    lifted = root.dataset.view === 'playground';
    cards = new Map();

    // A card that is off screen is skipped whole, so the cost follows what can be seen.
    const cardShown = (card) => {
      let c = cards.get(card);
      if (!c) {
        const r = card.getBoundingClientRect();
        cards.set(card, (c = { r, shown: r.width > 0 && r.bottom > -64 && r.top < vh + 64 }));
      }
      return c.shown;
    };
    // Scrolling containers clip what is drawn inside them; nested ones intersect.
    const clipOf = (chain) => {
      let clip = null;
      for (const c of chain) {
        let r = clips.get(c);
        if (!r) clips.set(c, (r = c.getBoundingClientRect()));
        clip = clip ? { left: Math.max(clip.left, r.left), top: Math.max(clip.top, r.top), right: Math.min(clip.right, r.right), bottom: Math.min(clip.bottom, r.bottom) } : r;
      }
      return clip;
    };

    const all = list();
    for (const entry of all.surfaces) {
      const { el } = entry;
      if (entry.card && !cardShown(entry.card)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 0.5 || r.height < 0.5 || r.bottom < -64 || r.top > vh + 64 || r.right < -64 || r.left > vw + 64) continue;
      const s = stateOf(el);
      const cs = s.cs;
      if (cs.visibility === 'hidden') continue;
      const alpha = +cs.opacity;
      if (alpha < 0.004) continue;
      const clip = clipOf(entry.clips);
      if (clip && (r.bottom <= clip.top || r.top >= clip.bottom || r.right <= clip.left || r.left >= clip.right)) continue;

      const k = el.offsetWidth ? r.width / el.offsetWidth : 1;
      const maxR = Math.min(r.width, r.height) / 2;
      const corner = (v) => (v.endsWith('%') ? maxR : Math.min((parseFloat(v) || 0) * k, maxR)) * dpr;
      const rad = [corner(cs.borderTopLeftRadius), corner(cs.borderTopRightRadius), corner(cs.borderBottomRightRadius), corner(cs.borderBottomLeftRadius)];
      const rect = [(r.left + r.width / 2) * dpr, (r.top + r.height / 2) * dpr, (r.width / 2) * dpr, (r.height / 2) * dpr];
      const name = entry.layer === 'fixed' && !lifted ? 'page' : entry.layer;
      const into = next[name];
      const kind = el.dataset.glass;
      if (name !== 'page') into.regions.push([r.left - 80, r.top - 80, r.right + 80, r.bottom + 80]);
      const plate = (color) => {
        const item = { type: 'plate', rect, rad, clip, color: color && [color[0] * alpha, color[1] * alpha, color[2] * alpha, color[3] * alpha] };
        into.items.push(item);
        into.plates.push(item);
      };

      if (kind === undefined) {
        const c = el.dataset.plate === 'art' ? null : parseColor(cs.columnRuleColor);
        plate(c && [c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]]);
        continue;
      }

      const mat = MATERIALS[kind] || MATERIALS.clear;
      if (solid) {
        // The same shape in its solid form, whose color the stylesheet gives.
        const c = parseColor(cs.columnRuleColor);
        plate([c[0], c[1], c[2], 1]);
        if (mat.probe === 'ink' && el.dataset.tone !== themeTone) el.dataset.tone = s.tone = themeTone;
        s.tint = null;
        continue;
      }

      let goal;
      if (mat.own) {
        const c = parseColor(cs.columnRuleColor);
        goal = [c[0], c[1], c[2], Math.max(mat.own, s.guard || 0)];
      } else {
        const t = mat[mat.probe === 'roles' ? themeTone : s.tone || themeTone];
        goal = [t[0], t[1], t[2], Math.max(t[3], s.guard || 0)];
      }
      // An element can ask for a stronger tint, such as a closed accordion tile that reads as tonal.
      goal[3] = Math.max(goal[3], +el.dataset.tintAlpha || 0);
      if (!s.tint) s.tint = goal;
      else {
        let diff = 0;
        s.tint = s.tint.map((v, i) => {
          diff = Math.max(diff, Math.abs(goal[i] - v));
          return v + (goal[i] - v) * ease;
        });
        if (diff < 0.004) s.tint = goal;
        else moving = true;
      }

      let ripple = null;
      if (s.ripple) {
        const t = (now - s.ripple.t0) / 650;
        if (t >= 1) s.ripple = null;
        else {
          ripple = [s.ripple.x * dpr, s.ripple.y * dpr, t * Math.max(r.width, r.height) * 1.1 * dpr, (1 - t) * (1 - t)];
          moving = true;
        }
      }

      const key = entry.melt || el;
      let blob = groups.get(key);
      if (!blob || blob.members.length >= MAX_MEMBERS) {
        blob = { type: 'blob', members: [], k: entry.melt ? (parseFloat(entry.melt.dataset.melt) || 10) * dpr : 0, clip, alpha: 0, ripple: null };
        groups.set(key, blob);
        into.items.push(blob);
        into.blobs.push(blob);
      }
      blob.members.push({ el, s, rect, rad, mat, tilt: s.tilt || 0 });
      blob.alpha = Math.max(blob.alpha, alpha);
      blob.ripple = ripple || blob.ripple;
      if (kind === 'lens' && entry.track) lenses.push({ track: entry.track, r, radius: rad[0] / dpr, into });
    }

    // Labels that a lens is passing over. They are painted into its backdrop, where they bend, and
    // cut away from the page wherever the lens covers them. See applyCuts.
    for (const { el, track, card } of all.inks) {
      const lens = lenses.find((l) => l.track === track);
      if (!lens || (card && !cardShown(card))) continue;
      const q = el.getBoundingClientRect();
      const inset = +el.dataset.ink || 2;
      const { r } = lens;
      if (!q.width || q.right <= r.left || q.left >= r.right || q.bottom - inset <= r.top || q.top + inset >= r.bottom) continue;
      const k = el.offsetWidth ? q.width / el.offsetWidth : 1;
      lens.into.inks.push({ el, region: [r.left - 24, r.top - 24, r.right + 24, r.bottom + 24], cut: cutPath((r.left - q.left) / k, (r.top - q.top) / k, r.width / k, r.height / k, lens.radius / k) });
    }
    layers = next;
    return moving;
  }

  // Everything except a rounded rectangle, in an element's own coordinates.
  function cutPath(x, y, w, h, r) {
    const f = (v) => v.toFixed(1);
    const a = `A${f(r)} ${f(r)} 0 0 1`;
    return `path(evenodd, "M-200 -200H2000V2000H-200Z M${f(x + r)} ${f(y)}H${f(x + w - r)}${a}${f(x + w)} ${f(y + r)}V${f(y + h - r)}${a}${f(x + w - r)} ${f(y + h)}H${f(x + r)}${a}${f(x)} ${f(y + h - r)}V${f(y + r)}${a}${f(x + r)} ${f(y)}Z")`;
  }

  let cut = new Map();
  function applyCuts() {
    const next = new Map([...layers.page.inks, ...layers.fixed.inks].map((ink) => [ink.el, ink.cut]));
    for (const el of cut.keys()) if (!next.has(el)) el.style.clipPath = '';
    for (const [el, path] of next) if (cut.get(el) !== path) el.style.clipPath = path;
    cut = next;
  }

  // ── Painting the page's own content, for glass that floats above it ────────────────────────

  function createPaint(c) {
    const canvas = document.createElement('canvas');
    return { c, canvas, ctx: canvas.getContext('2d'), tex: texture(c.gl, false), box: null, regions: [] };
  }

  // True while everything in the regions was already covered by the last painting.
  const covers = (paint, regions) => regions.every((g) => paint.regions.some((p) => p[0] <= Math.max(g[0], 0) && p[1] <= Math.max(g[1], 0) && p[2] >= Math.min(g[2], innerWidth) && p[3] >= Math.min(g[3], innerHeight)));

  const baselines = new Map();

  function paint(target, roots, regions, scale = 1) {
    const { canvas, ctx, c } = target;
    // Painted a little wider than asked, so an overlay that is still growing stays inside.
    target.regions = regions;
    const x0 = Math.max(0, Math.floor(Math.min(...regions.map((g) => g[0]))));
    const y0 = Math.max(0, Math.floor(Math.min(...regions.map((g) => g[1]))));
    const x1 = Math.min(innerWidth, Math.ceil(Math.max(...regions.map((g) => g[2]))));
    const y1 = Math.min(innerHeight, Math.ceil(Math.max(...regions.map((g) => g[3]))));
    target.box = null;
    if (x1 <= x0 || y1 <= y0) return;
    const w = Math.round((x1 - x0) * scale);
    const h = Math.round((y1 - y0) * scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
    ctx.textBaseline = 'alphabetic';
    const hit = (r) => regions.some((g) => r.right > g[0] && r.left < g[2] && r.bottom > g[1] && r.top < g[3]);
    const range = document.createRange();
    const walk = (el, inherited) => {
      if (el === bars || el.classList.contains('sr')) return;
      const r = el.getBoundingClientRect();
      if (el.hasAttribute('data-prune') && !hit(r)) return;
      const cs = getComputedStyle(el);
      const alpha = inherited * +cs.opacity;
      if (cs.display === 'none' || cs.visibility === 'hidden' || alpha < 0.03) return;
      const clips = r.width && cs.overflowY !== 'visible';
      if (clips && !hit(r)) return;
      ctx.globalAlpha = alpha;
      if (clips) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(r.left, r.top, r.width, r.height);
        ctx.clip();
      }
      if (r.width && hit(r)) {
        if (parseColor(cs.backgroundColor)[3] > 0.02) {
          ctx.fillStyle = cs.backgroundColor;
          ctx.beginPath();
          ctx.roundRect(r.left, r.top, r.width, r.height, Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.height / 2));
          ctx.fill();
        }
        if (el.tagName === 'IMG') {
          try {
            ctx.drawImage(el, r.left, r.top, r.width, r.height);
          } catch {
            /* an image that cannot be read is left out */
          }
        }
      }
      for (const node of el.childNodes) {
        if (node.nodeType === 1) walk(node, alpha);
        else if (node.nodeType === 3 && /\S/.test(node.data)) {
          let k = el.offsetWidth ? r.width / el.offsetWidth : 1;
          if (Math.abs(k - 1) < 0.02) k = 1;
          const font = `${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize) * k}px ${cs.fontFamily}`;
          ctx.font = font;
          ctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
          ctx.fillStyle = cs.color;
          ctx.globalAlpha = alpha;
          let rise = baselines.get(font);
          if (!rise) {
            const m = ctx.measureText('x');
            baselines.set(font, (rise = m.fontBoundingBoxAscent / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)));
          }
          for (const m of node.data.matchAll(/\S+/g)) {
            range.setStart(node, m.index);
            range.setEnd(node, m.index + m[0].length);
            const q = range.getBoundingClientRect();
            if (q.width && hit(q)) ctx.fillText(m[0], q.left, q.top + q.height * rise);
          }
        }
      }
      if (clips) ctx.restore();
    };
    for (const el of roots) walk(el, 1);
    target.box = [x0 * dpr, y0 * dpr, (x1 - x0) * dpr, (y1 - y0) * dpr];
    c.gl.bindTexture(c.gl.TEXTURE_2D, target.tex);
    c.gl.texImage2D(c.gl.TEXTURE_2D, 0, c.gl.RGBA, c.gl.RGBA, c.gl.UNSIGNED_BYTE, canvas);
  }

  const paintInk = (target, inks) => paint(target, inks.map((i) => i.el), inks.map((i) => i.region), dpr);

  // ── Drawing ────────────────────────────────────────────────────────────────────────────────

  // Points a context at the screen or at a capture. Drawing always uses screen coordinates.
  function aim(c, t) {
    const g = c.gl;
    g.bindFramebuffer(g.FRAMEBUFFER, t ? t.fbo : null);
    c.w = t ? t.w : W;
    c.h = t ? t.h : H;
    g.viewport(0, 0, c.w, c.h);
    g.disable(g.SCISSOR_TEST);
  }

  function scissor(c, clip) {
    const g = c.gl;
    if (!clip) return g.disable(g.SCISSOR_TEST);
    g.enable(g.SCISSOR_TEST);
    const kx = (dpr * c.w) / W;
    const ky = (dpr * c.h) / H;
    const x = Math.max(0, Math.floor(clip.left * kx));
    const y = Math.max(0, Math.floor(clip.top * ky));
    g.scissor(x, Math.max(0, c.h - Math.ceil(clip.bottom * ky)), Math.max(0, Math.ceil(clip.right * kx) - x), Math.max(0, Math.ceil(clip.bottom * ky) - y));
  }

  function drawTexture(c, tex, [x, y, w, h] = [0, 0, W, H]) {
    const g = c.gl;
    const { p, u } = c.plate;
    g.useProgram(p);
    g.uniform2f(u.uRes, W, H);
    g.uniform4f(u.uQuad, x, y, w, h);
    g.uniform4f(u.uRect, x + w / 2, y + h / 2, w, h);
    g.uniform4f(u.uRad, 0, 0, 0, 0);
    g.uniform4f(u.uMap, x, y, w, h);
    g.uniform1i(u.uUseTex, 1);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, tex);
    g.uniform1i(u.uTex, 0);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  }

  const drawPaint = (target) => target.box && drawTexture(target.c, target.tex, target.box);

  function drawPlate(c, item) {
    const g = c.gl;
    const { p, u } = c.plate;
    const [cx, cy, hw, hh] = item.rect;
    scissor(c, item.clip);
    g.useProgram(p);
    g.uniform2f(u.uRes, W, H);
    g.uniform4f(u.uQuad, cx - hw - 1, cy - hh - 1, hw * 2 + 2, hh * 2 + 2);
    g.uniform4f(u.uRect, cx, cy, hw, hh);
    g.uniform4fv(u.uRad, item.rad);
    if (item.color) {
      g.uniform1i(u.uUseTex, 0);
      g.uniform4fv(u.uColor, item.color);
    } else {
      // A window onto the artwork. Only the page layer has these.
      g.uniform1i(u.uUseTex, 1);
      g.uniform4f(u.uMap, 0, 0, W, H);
      g.activeTexture(g.TEXTURE0);
      g.bindTexture(g.TEXTURE_2D, artT.tex);
      g.uniform1i(u.uTex, 0);
    }
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  }

  const rects = new Float32Array(MAX_MEMBERS * 4);
  const rads = new Float32Array(MAX_MEMBERS * 4);
  const tints = new Float32Array(MAX_MEMBERS * 4);
  const tilts = new Float32Array(MAX_MEMBERS * 2);

  function glassUniforms(c, scene) {
    const g = c.gl;
    const { p, u } = c.glass;
    g.useProgram(p);
    g.uniform2f(u.uRes, W, H);
    g.uniform1f(u.uDpr, dpr);
    g.uniform1f(u.uScale, scene.w / W);
    g.uniform1f(u.uDark, isDark() ? 1 : 0);
    g.uniform2f(u.uPointer, pointer[0] * dpr, pointer[1] * dpr);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, scene.tex);
    g.uniform1i(u.uScene, 0);
    return u;
  }

  function drawBlob(c, blob, scene) {
    const g = c.gl;
    const u = glassUniforms(c, scene);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    let refract = 0, disp = 0, frost = 0, level = 1, mag = 1, half = 1e9;
    const n = blob.members.length;
    blob.members.forEach((m, i) => {
      rects.set(m.rect, i * 4);
      rads.set(m.rad, i * 4);
      tints.set(m.s.tint, i * 4);
      tilts.set([Math.cos(m.tilt), Math.sin(m.tilt)], i * 2);
      x0 = Math.min(x0, m.rect[0] - m.rect[2]);
      y0 = Math.min(y0, m.rect[1] - m.rect[3]);
      x1 = Math.max(x1, m.rect[0] + m.rect[2]);
      y1 = Math.max(y1, m.rect[1] + m.rect[3]);
      refract += m.mat.refract / n;
      disp += m.mat.disp / n;
      frost += m.mat.frost / n;
      level = Math.max(level, m.mat.level);
      mag = Math.max(mag, m.mat.mag || 1);
      half = Math.min(half, m.rect[2], m.rect[3]);
    });
    const shadow = SHADOWS[isDark() ? 'dark' : 'light'][level].map((v, i) => (i % 4 === 3 ? v : v * dpr));
    const margin = Math.max(shadow[1] + shadow[2], shadow[5] + shadow[6]) + 4 * dpr + blob.k;
    const drop = Math.max(shadow[0], shadow[4]);
    scissor(c, blob.clip);
    g.uniform1i(u.uMode, 0);
    g.uniform4f(u.uQuad, x0 - margin, y0 - margin, x1 - x0 + margin * 2, y1 - y0 + margin * 2 + drop);
    g.uniform1i(u.uCount, n);
    g.uniform4fv(u.uRect, rects);
    g.uniform4fv(u.uRad, rads);
    g.uniform4fv(u.uTint, tints);
    g.uniform2fv(u.uTilt, tilts);
    g.uniform1f(u.uK, blob.k);
    g.uniform4f(u.uMat, refract, disp, frost, half);
    g.uniform4fv(u.uShadow, shadow);
    if (isDark()) g.uniform3f(u.uShadowInk, 0, 0, 0);
    else if (level === 4) g.uniform3f(u.uShadowInk, 0.043, 0.082, 0.149);
    else g.uniform3f(u.uShadowInk, 0.059, 0.09, 0.165);
    g.uniform1f(u.uMag, mag);
    g.uniform1f(u.uAlpha, blob.alpha);
    g.uniform4fv(u.uRipple, blob.ripple || [0, 0, 0, 0]);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  }

  function drawArt(w, h) {
    const { p, u } = artProgram;
    gl.useProgram(p);
    gl.uniform2f(u.uRes, w, h);
    gl.uniform4f(u.uQuad, 0, 0, w, h);
    gl.uniform3f(u.uView, art.view.x, art.view.y, art.view.zoom);
    gl.uniform1i(u.uDesign, art.design);
    gl.uniform3fv(u.uPal, art.colors.flatMap(hexToRgb));
    gl.uniform4f(u.uParams, art.seed, art.detail, (art.angle * Math.PI) / 180, art.grain ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // ── Drawing only what changed ──────────────────────────────────────────────────────────────

  // What a set of items looks like, as numbers. The pointer counts only where its light reaches.
  function signature(items) {
    const out = [];
    for (const it of items) {
      if (it.clip) out.push(it.clip.left, it.clip.top, it.clip.right, it.clip.bottom);
      if (it.type === 'plate') {
        out.push(...it.rect, ...it.rad, ...(it.color || [-1]));
        continue;
      }
      let near = false;
      for (const m of it.members) {
        out.push(...m.rect, ...m.rad, ...m.s.tint, m.tilt);
        near ||= Math.abs(pointer[0] * dpr - m.rect[0]) < m.rect[2] + 320 * dpr && Math.abs(pointer[1] * dpr - m.rect[1]) < m.rect[3] + 320 * dpr;
      }
      out.push(it.alpha, ...(it.ripple || [0]), ...(near ? pointer : [0]));
    }
    return out;
  }

  function changed(name, values) {
    const was = seen[name];
    seen[name] = values;
    return !was || was.length !== values.length || values.some((v, i) => v !== was[i]);
  }

  function capture(c, t) {
    c.gl.bindTexture(c.gl.TEXTURE_2D, t.tex);
    c.gl.generateMipmap(c.gl.TEXTURE_2D);
    stats.captures++;
  }

  // The artwork, the tonal plates, and the page's glass. Returns true when it drew anything.
  function renderPage(force) {
    const { plates, blobs, inks } = layers.page;
    const platesMoved = changed('plates', signature(plates));
    const glassMoved = changed('blobs', signature(blobs));
    const recapture = artDirty || platesMoved || inks.length > 0 || hadInk.page;
    if (!recapture && !glassMoved && !force) return false;
    hadInk.page = inks.length > 0;
    gl.disable(gl.BLEND);
    if (artDirty) {
      aim(B, artT);
      drawArt(W, H);
      artDirty = false;
    }
    if (recapture) {
      aim(B, sceneT);
      drawTexture(B, artT.tex);
      gl.enable(gl.BLEND);
      for (const item of plates) drawPlate(B, item);
      gl.disable(gl.BLEND);
    }
    aim(B, null);
    drawTexture(B, sceneT.tex);
    gl.enable(gl.BLEND);
    if (recapture) {
      // Labels under a passing lens belong to its backdrop only. The page still shows the rest.
      if (inks.length) {
        paintInk(paints.pageInk, inks);
        aim(B, sceneT);
        drawPaint(paints.pageInk);
      }
      capture(B, sceneT);
      aim(B, null);
    }
    for (const blob of blobs) drawBlob(B, blob, sceneT);
    gl.disable(gl.SCISSOR_TEST);
    return true;
  }

  // The top row and the dock, bending the page that scrolls beneath them.
  function renderFixed(beneath) {
    const { items, plates, blobs, inks, regions } = layers.fixed;
    const moved = changed('fixed', signature(items));
    if (!items.length) {
      if (!barBoxes.length) return false;
      barsCtx.clearRect(0, 0, bars.width, bars.height);
      barBoxes = [];
      bars.width = bars.height = 1;
      return true;
    }
    if (!moved && !beneath && !inks.length && !hadInk.fixed) return false;
    hadInk.fixed = inks.length > 0;
    aim(O, fixedT);
    og.disable(og.BLEND);
    drawTexture(O, baseCopy);
    og.enable(og.BLEND);
    drawPaint(paints.page);
    for (const item of plates) drawPlate(O, item);
    if (inks.length) {
      og.disable(og.SCISSOR_TEST);
      paintInk(paints.fixedInk, inks);
      drawPaint(paints.fixedInk);
    }
    capture(O, fixedT);
    clearOver();
    drawFixed();
    // Only the strips that hold something are copied across.
    if (bars.width !== W || bars.height !== H) {
      bars.width = W;
      bars.height = H;
    }
    const strips = [regions.filter((g) => g[1] + g[3] < innerHeight), regions.filter((g) => g[1] + g[3] >= innerHeight)].filter((s) => s.length).map((s) => {
      const y0 = Math.max(0, Math.floor(Math.min(...s.map((g) => g[1])) * dpr));
      return [y0, Math.min(H, Math.ceil(Math.max(...s.map((g) => g[3])) * dpr)) - y0];
    });
    for (const [y, h] of [...barBoxes, ...strips]) barsCtx.clearRect(0, y, W, h);
    for (const [y, h] of strips) barsCtx.drawImage(over, 0, y, W, h, 0, y, W, h);
    barBoxes = strips;
    return true;
  }

  function drawFixed() {
    for (const item of layers.fixed.plates) drawPlate(O, item);
    for (const blob of layers.fixed.blobs) drawBlob(O, blob, fixedT);
    og.disable(og.SCISSOR_TEST);
  }

  function clearOver() {
    aim(O, null);
    og.clearColor(0, 0, 0, 0);
    og.clear(og.COLOR_BUFFER_BIT);
  }

  // Overlays and the sweep, bending everything: the page, the fixed glass, their labels, the scrim.
  function renderOver(beneath, usedCanvas) {
    const { items } = layers.over;
    const moved = changed('over', signature(items));
    if (!items.length && !sweep) {
      if (overDrawn || usedCanvas) clearOver();
      overDrawn = false;
      return false;
    }
    const sc = getComputedStyle(scrim);
    const dim = parseColor(sc.backgroundColor);
    const da = dim[3] * +sc.opacity;
    const dimmed = changed('scrim', [...dim, da]);
    const recapture = beneath || dimmed || !overDrawn;
    if (!recapture && !moved && !usedCanvas && !sweep) return false;
    if (recapture) {
      aim(O, overT);
      og.disable(og.BLEND);
      drawTexture(O, baseCopy);
      og.enable(og.BLEND);
      drawPaint(paints.page);
      if (lifted) {
        drawFixed();
        drawPaint(paints.labels);
      }
      if (da > 0.003) drawPlate(O, { rect: [W / 2, H / 2, W, H], rad: [0, 0, 0, 0], color: [dim[0] * da, dim[1] * da, dim[2] * da, da] });
      capture(O, overT);
    }
    clearOver();
    og.enable(og.BLEND);
    for (const item of items) item.type === 'plate' ? drawPlate(O, item) : drawBlob(O, item, overT);
    og.disable(og.SCISSOR_TEST);
    if (sweep) drawSweep();
    overDrawn = true;
    return true;
  }

  function render() {
    const { fixed, over: above } = layers;
    const covered = above.items.length > 0 || sweep;
    const floats = lifted || covered;
    const pageDrawn = renderPage(floats && copyStale);
    if (pageDrawn) {
      copyStale = true;
      fence(B);
    }
    if (!floats && !overDrawn && !barBoxes.length) return pageDrawn;

    if (floats && copyStale) {
      og.bindTexture(og.TEXTURE_2D, baseCopy);
      og.texImage2D(og.TEXTURE_2D, 0, og.RGBA, og.RGBA, og.UNSIGNED_BYTE, base);
      copyStale = false;
    }
    const whole = [[0, 0, innerWidth, innerHeight]];
    const under = sweep ? whole : above.regions;
    let painted = false;
    const wanted = lifted && !sweep ? [...fixed.regions, ...under] : under;
    if (floats && wanted.length && (paintDirty || !covers(paints.page, wanted))) {
      paint(paints.page, lifted ? app.querySelectorAll('.view:not([hidden])') : [app], wanted);
      paintDirty = false;
      painted = true;
    }
    const fixedDrawn = renderFixed(pageDrawn || painted);
    if (lifted && covered && under.length && (labelsDirty || !covers(paints.labels, under))) {
      paint(paints.labels, app.querySelectorAll('[data-fixed]'), under);
      labelsDirty = false;
      painted = true;
    }
    const overDrew = renderOver(pageDrawn || painted || fixedDrawn, fixedDrawn);
    if (fixedDrawn || overDrew) fence(O);
    return pageDrawn || fixedDrawn || overDrew;
  }

  // ── The page sweep ─────────────────────────────────────────────────────────────────────────

  // The veil arrives on the slow spatial spring, the change happens beneath it, and it leaves on
  // the same spring. The change waits for a frame that was drawn fully covered, however slow
  // frames are, and is applied before the page is read so everything changes in the same frame.
  function advanceSweep(now) {
    if (sweep.turned) {
      if (sweep.tail.value < 0.999) return;
      // The veil has passed out of view, so what is left of its spring has nothing to show.
      const { resolve } = sweep;
      sweep.lead.set(1, true);
      sweep.tail.set(1, true);
      sweep = null;
      resolve();
      return;
    }
    if (now - sweep.t0 < sweep.ms / 2 || sweep.lead.value < 0.99) return;
    if (!sweep.covered) {
      sweep.covered = true;
      return;
    }
    sweep.turned = true;
    sweep.tail.set(1);
    sweep.midpoint?.();
    listed = null;
    paintDirty = labelsDirty = artDirty = true;
  }

  function drawSweep() {
    const dir = [Math.cos(0.44), Math.sin(0.44)];
    const far = W * dir[0] + H * dir[1];
    const pad = 90 * dpr;
    const u = glassUniforms(O, overT);
    og.uniform1i(u.uMode, 1);
    og.uniform1f(u.uMirror, sweep.reverse ? 1 : 0);
    og.uniform4f(u.uQuad, 0, 0, W, H);
    og.uniform4f(u.uSweep, dir[0], dir[1], -pad * 3 + (far + pad * 4) * sweep.tail.value, -pad + (far + pad * 2) * sweep.lead.value);
    og.uniform4f(u.uMat, 0.9, 0.7, 9, 0);
    og.uniform1f(u.uMag, 1);
    og.uniform1f(u.uAlpha, 1);
    og.uniform4f(u.uRipple, 0, 0, 0, 0);
    og.drawArrays(og.TRIANGLE_STRIP, 0, 4);
  }

  // ── Adaptive ink ───────────────────────────────────────────────────────────────────────────

  function createProber(c) {
    const g = c.gl;
    const t = target(g, false);
    sizeTarget(g, t, GRID * GRID, MAX_PROBES);
    return { c, t, pbo: g.createBuffer(), fence: null, members: [] };
  }

  const probeData = new Float32Array(MAX_PROBES * 4);
  const probePixels = new Uint8Array(GRID * GRID * MAX_PROBES * 4);

  // Asks what is behind each labelled glass surface. The answer arrives a frame or two later, so
  // no frame waits for it.
  function askProbe(prober, items, scene) {
    if (prober.fence) return;
    const members = items.flatMap((it) => (it.type === 'plate' ? [] : it.members)).slice(0, MAX_PROBES);
    if (!members.length) return;
    members.forEach((m, i) => probeData.set(m.rect, i * 4));
    const { c, t } = prober;
    const g = c.gl;
    const { p, u } = c.probe;
    g.bindFramebuffer(g.FRAMEBUFFER, t.fbo);
    g.viewport(0, 0, t.w, t.h);
    g.disable(g.SCISSOR_TEST);
    g.disable(g.BLEND);
    g.useProgram(p);
    g.uniform2f(u.uRes, t.w, t.h);
    g.uniform4f(u.uQuad, 0, 0, t.w, t.h);
    g.uniform2f(u.uScreen, W, H);
    g.uniform1f(u.uLod, 3 + Math.log2(scene.w / W));
    g.uniform4fv(u.uP, probeData);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, scene.tex);
    g.uniform1i(u.uScene, 0);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    g.bindBuffer(g.PIXEL_PACK_BUFFER, prober.pbo);
    g.bufferData(g.PIXEL_PACK_BUFFER, GRID * GRID * MAX_PROBES * 4, g.STREAM_READ);
    g.readPixels(0, 0, t.w, members.length, g.RGBA, g.UNSIGNED_BYTE, 0);
    g.bindBuffer(g.PIXEL_PACK_BUFFER, null);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    prober.fence = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0);
    g.flush();
    prober.members = members;
  }

  // Overlays hold text in several color roles, so each one present has to read.
  function rolesIn(el, ink) {
    const inks = [ink];
    if (el.querySelector('.muted, .menu-hint, .toast-text span, kbd')) inks.push(role('on-surface-variant'));
    if (el.querySelector('.btn-text')) inks.push(role('primary'));
    if (el.querySelector('.danger')) inks.push(role('error'));
    return inks;
  }

  // Picks the ink and the tint strength that keep each label at 4.5:1. True when any changed.
  function hearProbe(prober) {
    const g = prober.c.gl;
    if (!prober.fence || g.clientWaitSync(prober.fence, 0, 0) === g.TIMEOUT_EXPIRED) return false;
    g.deleteSync(prober.fence);
    prober.fence = null;
    g.bindBuffer(g.PIXEL_PACK_BUFFER, prober.pbo);
    g.getBufferSubData(g.PIXEL_PACK_BUFFER, 0, probePixels, 0, GRID * GRID * 4 * prober.members.length);
    g.bindBuffer(g.PIXEL_PACK_BUFFER, null);

    const themeTone = isDark() ? 'dark' : 'light';
    let any = false;
    prober.members.forEach(({ s, mat, el }, i) => {
      if (!s.tint || !el.isConnected) return;
      const samples = [];
      for (let j = 0; j < GRID * GRID; j++) {
        const o = (i * GRID * GRID + j) * 4;
        samples.push([probePixels[o] / 255, probePixels[o + 1] / 255, probePixels[o + 2] / 255]);
      }
      let tone = s.tone || themeTone;
      let g = 0;
      if (mat.probe === 'own') {
        g = guard(samples, parseColor(s.cs.columnRuleColor), [parseColor(s.cs.color)], mat.own);
      } else if (mat.probe === 'roles') {
        tone = themeTone;
        g = guard(samples, mat[tone], rolesIn(el, parseColor(s.cs.color)), mat[tone][3]);
      } else if (mat.probe === 'tone') {
        const mean = samples.reduce((a, c) => a + 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], 0) / samples.length;
        if (tone === 'light' && mean < 0.4) tone = 'dark';
        else if (tone === 'dark' && mean > 0.6) tone = 'light';
      } else {
        // Prefer the theme's own tone; leave it only when the other needs clearly less tint.
        const need = { light: guard(samples, mat.light, [INK_DARK], mat.light[3]), dark: guard(samples, mat.dark, [INK_LIGHT], mat.dark[3]) };
        const other = themeTone === 'light' ? 'dark' : 'light';
        if (el.hasAttribute('data-tone-lock')) tone = themeTone;
        else if (tone === themeTone) {
          if (need[other] + 0.07 < need[themeTone]) tone = other;
        } else if (need[themeTone] <= need[other] + 0.02) tone = themeTone;
        g = need[tone];
      }
      if (mat.probe !== 'own' && tone !== s.tone) {
        s.tone = tone;
        el.dataset.tone = tone;
        any = true;
      }
      if (Math.abs(g - (s.guard || 0)) > 0.01) {
        s.guard = g;
        any = true;
      }
    });
    return any;
  }

  // ── Frame loop ─────────────────────────────────────────────────────────────────────────────

  function setActive(on) {
    if (stats.active === on) return;
    stats.active = on;
    root.dataset.render = on ? 'rendering' : 'rest';
  }

  // Back-pressure: a fence marks the end of each frame's drawing. While the graphics system is
  // still working through the previous frame, the next one is skipped instead of queued behind it.
  function drawing() {
    for (const c of [B, O]) {
      if (!c.fence) continue;
      if (c.gl.clientWaitSync(c.fence, 0, 0) === c.gl.TIMEOUT_EXPIRED) return true;
      c.gl.deleteSync(c.fence);
      c.fence = null;
    }
    return false;
  }

  function fence(c) {
    if (c.fence) c.gl.deleteSync(c.fence);
    c.fence = c.gl.fenceSync(c.gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    c.gl.flush();
  }

  // Notices a device that cannot keep up, from its own frame times, once it is at rest again.
  function keepPace(gap) {
    pace.n++;
    if (gap > 0.05) pace.late++;
    if (pace.n < 120) return;
    if (pace.late > pace.n / 2) pace.slow = true;
    pace.n = pace.late = 0;
  }

  function frame(now) {
    raf = 0;
    if (failed) return void stepOnly(now);
    if (drawing()) {
      raf = requestAnimationFrame(frame);
      return;
    }
    // Springs advance by real elapsed time, so motion keeps its speed when frames are slow.
    const gap = last ? (now - last) / 1000 : 0;
    const dt = last ? Math.min(gap, 0.2) : 1 / 60;
    last = now;
    let moving = stepSprings(dt);
    if (!prepare()) {
      raf = requestAnimationFrame(frame);
      return;
    }
    resize();
    if (sweep) advanceSweep(now);
    for (const prober of Object.values(probers)) moving = hearProbe(prober) || moving;
    moving = collect(now, dt) || moving;
    const drew = render();
    applyCuts();
    if (drew) {
      stats.frames++;
      probeDue = true;
      if (gap && started) keepPace(gap);
    }
    if (!started) {
      // The first lenses are on screen, so the solid forms that stood in for them can go.
      started = true;
      root.classList.remove('plain');
      syncSolid();
    }
    moving ||= !!sweep;
    if (probeDue && (now - lastProbe > 110 || !moving)) {
      lastProbe = now;
      probeDue = false;
      askProbe(probers.page, layers.page.items, sceneT);
      askProbe(probers.fixed, layers.fixed.items, fixedT);
      askProbe(probers.over, layers.over.items, overT);
    }
    if (moving || now < until || Object.values(probers).some((p) => p.fence)) {
      if (!raf) raf = requestAnimationFrame(frame);
      setActive(true);
      return;
    }
    last = 0;
    setActive(false);
    if (pace.slow && !isSolid()) {
      pace = { n: -1e9, late: 0 };
      onSlow?.();
    }
  }

  // After a failure the springs still run, so the solid forms keep their motion.
  function stepOnly(now) {
    const moving = stepSprings(last ? Math.min((now - last) / 1000, 0.05) : 1 / 60);
    last = moving ? now : 0;
    if (moving && !raf) raf = requestAnimationFrame(frame);
  }

  function wake(ms = 0) {
    until = Math.max(until, performance.now() + ms);
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function syncSolid() {
    if (started) root.classList.toggle('solid', isSolid());
    seen = {};
    artDirty = paintDirty = labelsDirty = true;
    wake(100);
  }

  onWake(wake);
  addEventListener('pointermove', (e) => {
    pointer = [e.clientX, e.clientY];
    wake();
  }, { passive: true });
  addEventListener('pointerout', (e) => {
    if (e.relatedTarget) return;
    pointer = [-1e5, -1e5];
    wake();
  });
  addEventListener('scroll', () => {
    paintDirty = true;
    wake();
  }, { capture: true, passive: true });
  addEventListener('resize', () => wake(100));
  // Frames run exactly as long as a transition that moves something does.
  document.addEventListener('transitionrun', (e) => {
    if (e.pseudoElement || !MOVES.test(e.propertyName)) return;
    const running = e.target.getAnimations().find((a) => a.transitionProperty === e.propertyName);
    wake((running?.effect.getComputedTiming().endTime ?? 400) + 34);
  });
  document.addEventListener('transitionend', (e) => {
    if (e.pseudoElement) return;
    paintDirty = labelsDirty = true;
    wake();
  });
  document.addEventListener('animationstart', (e) => e.animationName === 'flash' && wake(1300));

  const structural = (r) => r.type === 'childList' || /^data-(glass|plate|ink|melt)$/.test(r.attributeName);
  // The renderer's own notes on an element, and labels following a lens, are not page changes.
  const own = (r) => r.attributeName === 'data-tone' || (r.attributeName === 'style' && r.target.hasAttribute('data-ink'));
  new MutationObserver((records) => {
    records = records.filter((r) => !own(r));
    if (!records.length) return;
    if (records.some(structural)) listed = null;
    const regions = [...layers.fixed.regions, ...layers.over.regions];
    for (const { target: node } of records) {
      const el = node.nodeType === 1 ? node : node.parentElement;
      if (el?.closest('[data-fixed]')) labelsDirty = true;
      // A change inside a card matters to the glass above the page only where that glass is.
      const r = cards.get(el?.closest('[data-prune]'))?.r;
      if (!r || regions.some((g) => r.right > g[0] && r.left < g[2] && r.bottom > g[1] && r.top < g[3])) paintDirty = true;
    }
    wake();
  }).observe(app, { subtree: true, childList: true, attributes: true, characterData: true });
  new MutationObserver((records) => {
    if (records.some(structural)) listed = null;
    if (records.some((r) => !own(r))) wake();
  }).observe(over.parentElement, { subtree: true, childList: true, attributes: true, characterData: true });
  solidQuery.addEventListener('change', syncSolid);
  document.fonts?.ready.then(() => {
    baselines.clear();
    paintDirty = labelsDirty = true;
    wake(100);
  });
  for (const canvas of [base, over]) canvas.addEventListener('webglcontextlost', () => fail(new Error('The graphics context was lost')));
  wake();

  return {
    stats,
    wake,
    get failed() {
      return failed;
    },
    /** Shows every surface in its solid form, or as glass again. */
    setSolid(on) {
      forceSolid = on;
      syncSolid();
    },
    get solid() {
      return isSolid();
    },
    /** Sets the artwork to draw: design index, five colors, seed, detail, angle, grain, and view. */
    setArt(next) {
      art = next;
      artDirty = true;
      wake();
    },
    /** Call after anything the renderer cannot observe changes, such as the theme. */
    refresh() {
      seen = {};
      artDirty = paintDirty = labelsDirty = true;
      wake(100);
    },
    /** Starts a refractive ripple on a glass element from a point in client coordinates. */
    ripple(el, x, y) {
      stateOf(el).ripple = { x, y, t0: performance.now() };
      wake();
    },
    /** Leans a lens that has no label of its own, in radians. */
    tilt(el, angle) {
      stateOf(el).tilt = angle;
    },
    /** Renders the current artwork at any size and returns it as a canvas. */
    exportArt(w, h) {
      if (!prepare(true)) throw new Error('Rendering is unavailable');
      const max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      const scale = Math.min(1, max / w, max / h);
      w = Math.round(w * scale);
      h = Math.round(h * scale);
      const t = target(gl, false);
      sizeTarget(gl, t, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
      gl.viewport(0, 0, w, h);
      gl.disable(gl.SCISSOR_TEST);
      gl.disable(gl.BLEND);
      drawArt(w, h);
      const pixels = new Uint8ClampedArray(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(t.fbo);
      gl.deleteTexture(t.tex);
      const out = document.createElement('canvas');
      out.width = w;
      out.height = h;
      const ctx = out.getContext('2d');
      ctx.putImageData(new ImageData(pixels, w, h), 0, 0);
      // The framebuffer's first row is the bottom of the picture.
      ctx.globalCompositeOperation = 'copy';
      ctx.scale(1, -1);
      ctx.drawImage(out, 0, -h);
      wake();
      return out;
    },
    /** Crosses the view with the four-color veil and calls midpoint while the view is covered. */
    sweep({ midpoint, reverse = false, ms = 860 } = {}) {
      if (reduceMotion.matches || sweep || failed) {
        midpoint?.();
        this.refresh();
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        const spring = () => new Spring(0, 'spatialSlow', null, 0.001);
        sweep = { t0: performance.now(), ms, midpoint, reverse, resolve, lead: spring(), tail: spring(), covered: false, turned: false };
        sweep.lead.set(1);
        paintDirty = labelsDirty = true;
        wake();
      });
    },
  };
}
