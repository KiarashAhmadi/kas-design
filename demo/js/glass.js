// The demo's glass renderer.
//
// Two canvases. The base canvas sits behind the page and draws the artwork, every tonal plate,
// and every glass surface that floats over them. Because all of that is drawn here, a lens always
// bends what is really behind it, in the frame it changes. The over canvas sits above the page
// and draws overlays (menus, dialogs, toasts, the page sweep). Its backdrop is the base canvas
// plus a paint of the page's own text and filled controls, so overlays bend those too.
//
// Rendering is driven by change. When nothing moves, no frames are produced.

import { ART_FRAGMENT, hexToRgb } from './art.js';
import { contrast } from './color.js';
import { stepSprings, reduceMotion, onWake } from './motion.js';

// Rim refraction, rim dispersion, frost radius, elevation, and tints per material.
const MATERIALS = {
  clear: { refract: 0.95, disp: 0.65, frost: 6.5, elev: 4, light: [1, 1, 1, 0.24], dark: [0.13, 0.16, 0.22, 0.34], probe: 'ink' },
  lens: { refract: 1.15, disp: 0.78, frost: 4.5, elev: 5, light: [1, 1, 1, 0.18], dark: [0.16, 0.21, 0.29, 0.28], probe: 'tone', mag: 1.12 },
  card: { refract: 0.68, disp: 0.42, frost: 11, elev: 4, light: [0.99, 0.995, 1, 0.46], dark: [0.13, 0.16, 0.21, 0.56], probe: 'ink' },
  bar: { refract: 0.62, disp: 0.34, frost: 12, elev: 3, light: [0.96, 0.975, 1, 0.56], dark: [0.1, 0.13, 0.18, 0.62], probe: 'ink' },
  overlay: { refract: 0.55, disp: 0.28, frost: 14, elev: 8, light: [0.95, 0.97, 0.99, 0.64], dark: [0.13, 0.16, 0.22, 0.68] },
  tinted: { refract: 0.75, disp: 0.35, frost: 8, elev: 3, own: 0.78, probe: 'own' },
  toast: { refract: 0.55, disp: 0.28, frost: 14, elev: 8, own: 0.88 },
};
const INK_DARK = [0.122, 0.122, 0.122];
const INK_LIGHT = [0.953, 0.965, 0.988];
const MAX_MEMBERS = 6;
const MAX_PROBES = 64;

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
uniform sampler2D uTex;
uniform int uUseTex;
${SDF}
void main() {
  float cov = clamp(0.5 - sdBox(vPx - uRect.xy, uRect.zw, uRad), 0.0, 1.0);
  if (cov <= 0.0) discard;
  vec4 c = uUseTex == 1 ? texture(uTex, vec2(vPx.x, uRes.y - vPx.y) / uRes) : uColor;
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
uniform vec4 uMat;       // rim refraction, rim dispersion, frost radius, elevation
uniform float uMag;
uniform float uAlpha;
uniform float uDark;
uniform vec2 uPointer;
uniform vec4 uRipple;    // x, y, radius, strength
uniform int uMode;       // 0 shape, 1 sweep band
uniform vec4 uSweep;     // direction x, direction y, band start, band end
${SDF}
float smin(float a, float b, float k) {
  if (k <= 0.0) return min(a, b);
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float sdf(vec2 p) {
  if (uMode == 1) { float s = dot(p, uSweep.xy); return max(uSweep.z - s, s - uSweep.w); }
  float d = 1e6;
  for (int i = 0; i < ${MAX_MEMBERS}; i++) {
    if (i >= uCount) break;
    float di = sdBox(p - uRect[i].xy, uRect[i].zw, uRad[i]);
    d = i == 0 ? di : smin(d, di, uK);
  }
  return d;
}
// Tint, lens center, and bevel width, blended across merged members.
void info(vec2 p, out vec4 tint, out vec2 center, out float bevel) {
  if (uMode == 1) {
    float u = clamp(dot(p, uSweep.xy) / dot(uRes, abs(uSweep.xy)), 0.0, 1.0) * 3.0;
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
    ds[i] = sdBox(p - uRect[i].xy, uRect[i].zw, uRad[i]);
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
void main() {
  vec2 p = vPx;
  float d = sdf(p);
  float elev = uMat.w * uDpr;
  float shadow = 0.0;
  if (uMode == 0 && elev > 0.0) {
    float ds = max(sdf(p - vec2(0.0, elev * 0.45)), 0.0);
    shadow = mix(0.15, 0.42, uDark) * exp(-ds / (elev * 1.6));
  }
  float cov = clamp(0.5 - d, 0.0, 1.0);
  if (cov <= 0.0) {
    if (shadow < 0.004) discard;
    o = vec4(mix(vec3(0.06, 0.09, 0.16), vec3(0.0), uDark), 1.0) * shadow * uAlpha;
    return;
  }
  vec4 tint; vec2 center; float bevel;
  info(p, tint, center, bevel);
  vec2 n = vec2(sdf(p + vec2(1.0, 0.0)) - sdf(p - vec2(1.0, 0.0)), sdf(p + vec2(0.0, 1.0)) - sdf(p - vec2(0.0, 1.0)));
  n /= max(length(n), 1e-4);
  float edge = 1.0 - clamp(-d / bevel, 0.0, 1.0);   // 1 at the rim, 0 in the flat center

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
  float lod = max(log2(frost) - 1.0, 0.0);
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
  vec3 nearby = scene(p + n * bevel * 1.3, 4.0);
  col = mix(col, nearby, down * band * 0.26);
  col += band * (up * 0.1 - down * 0.05) + glow * band * 0.12 + ring * 0.1;
  col = mix(col, vec3(1.0), clamp(rim * (pow(up, 1.5) * mix(0.85, 0.3, uDark) + 0.08 + glow * 0.5), 0.0, 1.0));

  float ga = cov * uAlpha;
  float sa = shadow * uAlpha * (1.0 - cov);
  o = vec4(col * ga + mix(vec3(0.06, 0.09, 0.16), vec3(0.0), uDark) * sa * (1.0 - ga), ga + sa * (1.0 - ga));
}`;

// Reads the backdrop behind each glass surface at nine points, for adaptive ink.
const PROBE_FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uScene;
uniform vec2 uScreen;
uniform vec4 uP[${MAX_PROBES}];
void main() {
  ivec2 t = ivec2(gl_FragCoord.xy);
  vec4 r = uP[t.y];
  vec2 g = vec2(float(t.x % 3) - 1.0, float(t.x / 3) - 1.0) * 0.6;
  vec2 p = r.xy + g * r.zw;
  o = textureLod(uScene, vec2(p.x, uScreen.y - p.y) / uScreen, 3.0);
}`;

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, 'aPos');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(p, i).name;
    u[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
  }
  return { p, u };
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
  return { gl, plate: program(gl, VERT, PLATE_FRAG), glass: program(gl, VERT, GLASS_FRAG) };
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

// The smallest tint strength at which the ink reaches 4.5:1 over every sampled backdrop point.
function guard(samples, tint, ink, from) {
  for (let a = from; a < 0.96; a += 0.04) {
    if (samples.every((s) => contrast(mix(s, tint, a), ink) >= 4.6)) return a;
  }
  return 0.96;
}

export function createGlass({ base, over, app, scrim }) {
  const root = document.documentElement;
  const B = context(base, { alpha: false, antialias: false, depth: false, stencil: false });
  const O = B && context(over, { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!B || !O) {
    root.classList.add('no-glass');
    return null;
  }
  const gl = B.gl;
  const og = O.gl;
  const artProgram = program(gl, VERT, ART_FRAGMENT);
  const probeProgram = program(gl, VERT, PROBE_FRAG);
  const artT = target(gl, false);
  const sceneT = target(gl, true);
  const probeT = target(gl, false);
  sizeTarget(gl, probeT, 9, MAX_PROBES);
  const overSceneT = target(og, true);
  const baseCopy = texture(og, false);
  const paintTex = texture(og, false);
  const paint = document.createElement('canvas');
  const paintCtx = paint.getContext('2d');
  const solidQuery = matchMedia('(prefers-reduced-transparency: reduce)');

  const states = new WeakMap();
  const stats = { frames: 0, active: false };
  let dpr = 1;
  let W = 0;
  let H = 0;
  let art = null;
  let artDirty = true;
  let paintDirty = true;
  let pointer = [-1e5, -1e5];
  let sweep = null;
  let frameItems = { plates: [], blobs: [], over: [] };
  let overDrawn = false;
  let raf = 0;
  let until = 0;
  let last = 0;
  let lastProbe = 0;

  const stateOf = (el) => {
    let s = states.get(el);
    if (!s) states.set(el, (s = { cs: getComputedStyle(el) }));
    return s;
  };
  const isDark = () => root.dataset.theme === 'dark';
  const isSolid = () => solidQuery.matches;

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
    sizeTarget(og, overSceneT, w, h);
    artDirty = paintDirty = true;
  }

  // ── Reading the page ───────────────────────────────────────────────────────────────────────

  function collect(now, dt) {
    const plates = [];
    const blobs = [];
    const overItems = [];
    const groups = new Map();
    const clips = new Map();
    const solid = isSolid();
    const themeTone = isDark() ? 'dark' : 'light';
    const vw = innerWidth;
    const vh = innerHeight;
    const ease = 1 - Math.exp(-dt * 16);
    let moving = false;

    for (const el of document.querySelectorAll('[data-plate],[data-glass]')) {
      const r = el.getBoundingClientRect();
      if (r.width < 0.5 || r.height < 0.5 || r.bottom < -64 || r.top > vh + 64 || r.right < -64 || r.left > vw + 64) continue;
      const s = stateOf(el);
      const cs = s.cs;
      if (cs.visibility === 'hidden') continue;
      const alpha = +cs.opacity;
      if (alpha < 0.004) continue;

      const k = el.offsetWidth ? r.width / el.offsetWidth : 1;
      const maxR = Math.min(r.width, r.height) / 2;
      const corner = (v) => (v.endsWith('%') ? maxR : Math.min((parseFloat(v) || 0) * k, maxR)) * dpr;
      const rad = [corner(cs.borderTopLeftRadius), corner(cs.borderTopRightRadius), corner(cs.borderBottomRightRadius), corner(cs.borderBottomLeftRadius)];
      const rect = [(r.left + r.width / 2) * dpr, (r.top + r.height / 2) * dpr, (r.width / 2) * dpr, (r.height / 2) * dpr];
      // Scrolling containers clip what is drawn inside them; nested ones intersect.
      let clip = null;
      for (let c = el.closest('[data-clip]'); c; c = c.parentElement?.closest('[data-clip]')) {
        let r = clips.get(c);
        if (!r) clips.set(c, (r = c.getBoundingClientRect()));
        clip = clip ? { left: Math.max(clip.left, r.left), top: Math.max(clip.top, r.top), right: Math.min(clip.right, r.right), bottom: Math.min(clip.bottom, r.bottom) } : r;
      }
      const isOver = !!el.closest('[data-over]');
      const kind = el.dataset.glass;

      if (kind === undefined) {
        const c = el.dataset.plate === 'art' ? null : parseColor(cs.columnRuleColor);
        const item = { type: 'plate', rect, rad, clip, color: c && [c[0] * c[3] * alpha, c[1] * c[3] * alpha, c[2] * c[3] * alpha, c[3] * alpha] };
        (isOver ? overItems : plates).push(item);
        continue;
      }

      const mat = MATERIALS[kind] || MATERIALS.clear;
      let goal;
      if (mat.own) {
        const c = parseColor(cs.columnRuleColor);
        goal = [c[0], c[1], c[2], Math.max(mat.own, s.guard || 0)];
      } else {
        const t = mat[mat.probe ? s.tone || themeTone : themeTone];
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

      if (solid) {
        // Reduced transparency: the same shapes as solid tonal surfaces.
        const c = mat.own ? s.tint : hexToRgb(getComputedStyle(root).getPropertyValue('--sc-high').trim());
        const item = { type: 'plate', rect, rad, clip, color: [c[0] * alpha, c[1] * alpha, c[2] * alpha, alpha] };
        (isOver ? overItems : plates).push(item);
        if (mat.probe === 'ink' && el.dataset.tone !== themeTone) el.dataset.tone = themeTone;
        continue;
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

      const meltEl = el.closest('[data-melt]');
      const key = meltEl || el;
      let blob = groups.get(key);
      if (!blob || blob.members.length >= MAX_MEMBERS) {
        blob = { type: 'blob', members: [], k: meltEl ? (parseFloat(meltEl.dataset.melt) || 10) * dpr : 0, clip, alpha: 0, ripple: null };
        groups.set(key, blob);
        (isOver ? overItems : blobs).push(blob);
      }
      blob.members.push({ el, s, rect, rad, mat });
      blob.alpha = Math.max(blob.alpha, alpha);
      blob.ripple = ripple || blob.ripple;
    }
    frameItems = { plates, blobs, over: overItems };
    return moving;
  }

  // ── Drawing ────────────────────────────────────────────────────────────────────────────────

  function scissor(g, clip) {
    if (!clip) return g.disable(g.SCISSOR_TEST);
    g.enable(g.SCISSOR_TEST);
    const x = Math.max(0, Math.floor(clip.left * dpr));
    const y = Math.max(0, Math.floor(clip.top * dpr));
    g.scissor(x, Math.max(0, H - Math.ceil(clip.bottom * dpr)), Math.max(0, Math.ceil(clip.right * dpr) - x), Math.max(0, Math.ceil(clip.bottom * dpr) - y));
  }

  function drawTexture(c, tex, w = W, h = H) {
    const g = c.gl;
    const { p, u } = c.plate;
    g.useProgram(p);
    g.uniform2f(u.uRes, w, h);
    g.uniform4f(u.uQuad, 0, 0, w, h);
    g.uniform4f(u.uRect, w / 2, h / 2, w, h);
    g.uniform4f(u.uRad, 0, 0, 0, 0);
    g.uniform1i(u.uUseTex, 1);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, tex);
    g.uniform1i(u.uTex, 0);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  }

  function drawPlate(c, item, artTex) {
    const g = c.gl;
    const { p, u } = c.plate;
    const [cx, cy, hw, hh] = item.rect;
    scissor(g, item.clip);
    g.useProgram(p);
    g.uniform2f(u.uRes, W, H);
    g.uniform4f(u.uQuad, cx - hw - 1, cy - hh - 1, hw * 2 + 2, hh * 2 + 2);
    g.uniform4f(u.uRect, cx, cy, hw, hh);
    g.uniform4fv(u.uRad, item.rad);
    if (item.color) {
      g.uniform1i(u.uUseTex, 0);
      g.uniform4fv(u.uColor, item.color);
    } else {
      g.uniform1i(u.uUseTex, 1);
      g.activeTexture(g.TEXTURE0);
      g.bindTexture(g.TEXTURE_2D, artTex);
      g.uniform1i(u.uTex, 0);
    }
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  }

  const rects = new Float32Array(MAX_MEMBERS * 4);
  const rads = new Float32Array(MAX_MEMBERS * 4);
  const tints = new Float32Array(MAX_MEMBERS * 4);

  function glassUniforms(c, sceneTex) {
    const g = c.gl;
    const { p, u } = c.glass;
    g.useProgram(p);
    g.uniform2f(u.uRes, W, H);
    g.uniform1f(u.uDpr, dpr);
    g.uniform1f(u.uDark, isDark() ? 1 : 0);
    g.uniform2f(u.uPointer, pointer[0] * dpr, pointer[1] * dpr);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, sceneTex);
    g.uniform1i(u.uScene, 0);
    return u;
  }

  function drawBlob(c, blob, sceneTex) {
    const g = c.gl;
    const u = glassUniforms(c, sceneTex);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    let refract = 0, disp = 0, frost = 0, elev = 0, mag = 1;
    const n = blob.members.length;
    blob.members.forEach((m, i) => {
      rects.set(m.rect, i * 4);
      rads.set(m.rad, i * 4);
      tints.set(m.s.tint, i * 4);
      x0 = Math.min(x0, m.rect[0] - m.rect[2]);
      y0 = Math.min(y0, m.rect[1] - m.rect[3]);
      x1 = Math.max(x1, m.rect[0] + m.rect[2]);
      y1 = Math.max(y1, m.rect[1] + m.rect[3]);
      refract += m.mat.refract / n;
      disp += m.mat.disp / n;
      frost += m.mat.frost / n;
      elev += m.mat.elev / n;
      mag = Math.max(mag, m.mat.mag || 1);
    });
    const margin = (elev * 7 + 4) * dpr + blob.k;
    scissor(g, blob.clip);
    g.uniform1i(u.uMode, 0);
    g.uniform4f(u.uQuad, x0 - margin, y0 - margin, x1 - x0 + margin * 2, y1 - y0 + margin * 2);
    g.uniform1i(u.uCount, n);
    g.uniform4fv(u.uRect, rects);
    g.uniform4fv(u.uRad, rads);
    g.uniform4fv(u.uTint, tints);
    g.uniform1f(u.uK, blob.k);
    g.uniform4f(u.uMat, refract, disp, frost, elev);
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

  function renderBase() {
    gl.viewport(0, 0, W, H);
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND);
    if (artDirty && art) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, artT.fbo);
      drawArt(W, H);
      artDirty = false;
    }
    // The scene every base lens bends: artwork, then tonal plates in page order.
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneT.fbo);
    drawTexture(B, artT.tex);
    gl.enable(gl.BLEND);
    for (const item of frameItems.plates) drawPlate(B, item, artT.tex);
    gl.disable(gl.SCISSOR_TEST);
    gl.bindTexture(gl.TEXTURE_2D, sceneT.tex);
    gl.generateMipmap(gl.TEXTURE_2D);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.BLEND);
    drawTexture(B, sceneT.tex);
    gl.enable(gl.BLEND);
    for (const blob of frameItems.blobs) drawBlob(B, blob, sceneT.tex);
    gl.disable(gl.SCISSOR_TEST);
  }

  // The page's own text, icons, images, and filled controls, painted where overlays can see them.
  function paintPage() {
    const w = innerWidth;
    const h = innerHeight;
    if (paint.width !== w || paint.height !== h) {
      paint.width = w;
      paint.height = h;
    }
    const ctx = paintCtx;
    ctx.clearRect(0, 0, w, h);
    ctx.textBaseline = 'middle';
    const regions = sweep
      ? [[0, 0, w, h]]
      : frameItems.over.flatMap((it) =>
          it.type === 'blob' ? it.members.map((m) => m.el.getBoundingClientRect()).map((r) => [r.left - 48, r.top - 48, r.right + 48, r.bottom + 48]) : [],
        );
    const hit = (r) => regions.some((g) => r.right > g[0] && r.left < g[2] && r.bottom > g[1] && r.top < g[3]);
    const range = document.createRange();
    const walk = (el) => {
      if (el.classList.contains('sr')) return;
      const r = el.getBoundingClientRect();
      if (el.hasAttribute('data-prune') && !hit(r)) return;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return;
      if (r.width && hit(r)) {
        if (parseColor(cs.backgroundColor)[3] > 0.02) {
          ctx.fillStyle = cs.backgroundColor;
          ctx.beginPath();
          ctx.roundRect(r.left, r.top, r.width, r.height, Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.height / 2));
          ctx.fill();
        }
        if (el.tagName === 'IMG' || el.tagName === 'CANVAS') {
          try {
            ctx.drawImage(el, r.left, r.top, r.width, r.height);
          } catch {
            /* an image that cannot be read is left out */
          }
        }
      }
      for (const node of el.childNodes) {
        if (node.nodeType === 1) walk(node);
        else if (node.nodeType === 3 && /\S/.test(node.data)) {
          ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          ctx.fillStyle = cs.color;
          for (const m of node.data.matchAll(/\S+/g)) {
            range.setStart(node, m.index);
            range.setEnd(node, m.index + m[0].length);
            const q = range.getBoundingClientRect();
            if (q.width && hit(q)) ctx.fillText(m[0], q.left, q.top + q.height / 2);
          }
        }
      }
    };
    walk(app);
    og.bindTexture(og.TEXTURE_2D, paintTex);
    og.texImage2D(og.TEXTURE_2D, 0, og.RGBA, og.RGBA, og.UNSIGNED_BYTE, paint);
  }

  // The veil covers the view, the change happens beneath it, and the veil leaves. The change waits
  // for a frame that was drawn fully covered, however slow frames are, and is applied before the
  // page is read so the page and the canvases change in the same frame.
  function advanceSweep(now) {
    if (sweep.turned) {
      sweep.t = 0.5 + Math.min(0.5, (now - sweep.t1) / sweep.ms);
      return;
    }
    sweep.t = Math.min(0.5, (now - sweep.t0) / sweep.ms);
    if (sweep.t < 0.5) return;
    if (!sweep.covered) {
      sweep.covered = true;
      return;
    }
    sweep.turned = true;
    sweep.t1 = now;
    sweep.midpoint?.();
    paintDirty = artDirty = true;
  }

  function sweepBand() {
    const t = sweep.t;
    const easeIO = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
    const dir = [Math.cos(0.44), Math.sin(0.44)];
    const far = W * dir[0] + H * dir[1];
    const pad = 90 * dpr;
    const lead = -pad + (far + pad * 2) * easeIO(Math.min(1, t * 2));
    const tail = -pad * 3 + (far + pad * 4) * easeIO(Math.max(0, t * 2 - 1));
    return { t, dir, lead, tail };
  }

  function renderOver(now) {
    const items = frameItems.over;
    if (!items.length && !sweep) {
      if (overDrawn) {
        og.bindFramebuffer(og.FRAMEBUFFER, null);
        og.clearColor(0, 0, 0, 0);
        og.clear(og.COLOR_BUFFER_BIT);
        overDrawn = false;
      }
      return false;
    }
    og.viewport(0, 0, W, H);
    og.disable(og.SCISSOR_TEST);
    // The scene overlays bend: this frame of the base canvas, the page paint, and the scrim.
    og.bindTexture(og.TEXTURE_2D, baseCopy);
    og.texImage2D(og.TEXTURE_2D, 0, og.RGBA, og.RGBA, og.UNSIGNED_BYTE, base);
    if (paintDirty) {
      paintPage();
      paintDirty = false;
    }
    og.bindFramebuffer(og.FRAMEBUFFER, overSceneT.fbo);
    og.disable(og.BLEND);
    drawTexture(O, baseCopy);
    og.enable(og.BLEND);
    drawTexture(O, paintTex);
    const sc = getComputedStyle(scrim);
    const dim = parseColor(sc.backgroundColor);
    const da = dim[3] * +sc.opacity;
    if (da > 0.003) drawPlate(O, { rect: [W / 2, H / 2, W, H], rad: [0, 0, 0, 0], color: [dim[0] * da, dim[1] * da, dim[2] * da, da] });
    og.bindTexture(og.TEXTURE_2D, overSceneT.tex);
    og.generateMipmap(og.TEXTURE_2D);

    og.bindFramebuffer(og.FRAMEBUFFER, null);
    og.clearColor(0, 0, 0, 0);
    og.clear(og.COLOR_BUFFER_BIT);
    for (const item of items) {
      if (item.type === 'plate') drawPlate(O, item, baseCopy);
      else drawBlob(O, item, overSceneT.tex);
    }
    og.disable(og.SCISSOR_TEST);
    let moving = false;
    if (sweep) {
      const band = sweepBand();
      const u = glassUniforms(O, overSceneT.tex);
      og.uniform1i(u.uMode, 1);
      og.uniform4f(u.uQuad, 0, 0, W, H);
      og.uniform4f(u.uSweep, band.dir[0], band.dir[1], band.tail, band.lead);
      og.uniform4f(u.uMat, 0.9, 0.7, 9, 0);
      og.uniform1f(u.uMag, 1);
      og.uniform1f(u.uAlpha, 1);
      og.uniform4f(u.uRipple, 0, 0, 0, 0);
      og.drawArrays(og.TRIANGLE_STRIP, 0, 4);
      moving = true;
      if (band.t >= 1) {
        const done = sweep.resolve;
        sweep = null;
        done();
      }
    }
    overDrawn = true;
    return moving;
  }

  // ── Adaptive ink ───────────────────────────────────────────────────────────────────────────

  const probeData = new Float32Array(MAX_PROBES * 4);
  const probePixels = new Uint8Array(9 * MAX_PROBES * 4);

  // Samples what is behind each labelled glass surface, then picks the ink and the tint strength
  // that keep its label at 4.5:1. Returns true when something changed.
  function probe() {
    const members = [];
    for (const blob of frameItems.blobs) for (const m of blob.members) if (m.mat.probe && members.length < MAX_PROBES) members.push(m);
    if (!members.length) return false;
    members.forEach((m, i) => probeData.set(m.rect, i * 4));
    const { p, u } = probeProgram;
    gl.bindFramebuffer(gl.FRAMEBUFFER, probeT.fbo);
    gl.viewport(0, 0, 9, MAX_PROBES);
    gl.disable(gl.BLEND);
    gl.useProgram(p);
    gl.uniform2f(u.uRes, 9, MAX_PROBES);
    gl.uniform4f(u.uQuad, 0, 0, 9, MAX_PROBES);
    gl.uniform2f(u.uScreen, W, H);
    gl.uniform4fv(u.uP, probeData);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sceneT.tex);
    gl.uniform1i(u.uScene, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.readPixels(0, 0, 9, members.length, gl.RGBA, gl.UNSIGNED_BYTE, probePixels);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.BLEND);

    const themeTone = isDark() ? 'dark' : 'light';
    let changed = false;
    members.forEach((m, i) => {
      const samples = [];
      for (let j = 0; j < 9; j++) {
        const o = (i * 9 + j) * 4;
        samples.push([probePixels[o] / 255, probePixels[o + 1] / 255, probePixels[o + 2] / 255]);
      }
      const { s, mat, el } = m;
      let tone = s.tone || themeTone;
      let g = 0;
      if (mat.probe === 'own') {
        g = guard(samples, s.tint, parseColor(s.cs.color), mat.own);
      } else if (mat.probe === 'tone') {
        const mean = samples.reduce((a, c) => a + 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], 0) / 9;
        if (tone === 'light' && mean < 0.4) tone = 'dark';
        else if (tone === 'dark' && mean > 0.6) tone = 'light';
      } else {
        // Prefer the theme's own tone; leave it only when the other needs clearly less tint.
        const need = { light: guard(samples, mat.light, INK_DARK, mat.light[3]), dark: guard(samples, mat.dark, INK_LIGHT, mat.dark[3]) };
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
        changed = true;
      }
      if (Math.abs(g - (s.guard || 0)) > 0.01) {
        s.guard = g;
        changed = true;
      }
    });
    return changed;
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
    c.fence = c.gl.fenceSync(c.gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    c.gl.flush();
  }

  function frame(now) {
    raf = 0;
    if (drawing()) {
      raf = requestAnimationFrame(frame);
      return;
    }
    // Springs advance by real elapsed time, so motion keeps its speed when frames are slow.
    const dt = last ? Math.min((now - last) / 1000, 0.2) : 1 / 60;
    last = now;
    let moving = stepSprings(dt);
    resize();
    if (sweep) advanceSweep(now);
    moving = collect(now, dt) || moving;
    renderBase();
    fence(B);
    const overWas = overDrawn;
    moving = renderOver(now) || moving;
    if (overDrawn || overWas) fence(O);
    stats.frames++;
    if (now - lastProbe > 110 || (!moving && now >= until)) {
      lastProbe = now;
      if (probe()) moving = true;
    }
    if (moving || now < until) {
      raf = requestAnimationFrame(frame);
      setActive(true);
    } else {
      last = 0;
      setActive(false);
    }
  }

  function wake(ms = 0) {
    until = Math.max(until, performance.now() + ms);
    if (!raf) raf = requestAnimationFrame(frame);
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
  for (const type of ['transitionrun', 'animationstart']) document.addEventListener(type, () => wake(1000));
  for (const type of ['transitionend', 'transitioncancel', 'animationend']) document.addEventListener(type, () => wake(80));
  new MutationObserver(() => {
    paintDirty = true;
    wake();
  }).observe(app, { subtree: true, childList: true, attributes: true, characterData: true });
  new MutationObserver(() => wake()).observe(over.parentElement, { subtree: true, childList: true, attributes: true, characterData: true });
  solidQuery.addEventListener('change', () => wake(100));
  document.fonts?.ready.then(() => wake(100));

  return {
    stats,
    wake,
    /** Sets the artwork to draw: design index, five colors, seed, detail, angle, grain, and view. */
    setArt(next) {
      art = next;
      artDirty = true;
      wake();
    },
    /** Call after anything the renderer cannot observe changes, such as the theme. */
    refresh() {
      artDirty = paintDirty = true;
      wake(100);
    },
    /** Starts a refractive ripple on a glass element from a point in client coordinates. */
    ripple(el, x, y) {
      stateOf(el).ripple = { x, y, t0: performance.now() };
      wake();
    },
    /** Renders the current artwork at any size and returns it as a canvas. */
    exportArt(w, h) {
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
    sweep({ midpoint, ms = 860 } = {}) {
      if (reduceMotion.matches || sweep) {
        midpoint?.();
        paintDirty = artDirty = true;
        wake(100);
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        sweep = { t0: performance.now(), t1: 0, t: 0, ms, midpoint, resolve, covered: false, turned: false };
        paintDirty = true;
        wake(ms * 2);
      });
    },
  };
}
