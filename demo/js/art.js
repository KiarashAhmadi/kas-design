// Procedural wallpaper artwork: three designs, six palettes, drawn by one fragment shader so it
// stays sharp at any zoom and any export size.

export const DESIGNS = [
  { id: 'landscape', label: 'Landscapes', name: 'Paper landscape' },
  { id: 'ribbons', label: 'Ribbons', name: 'Flowing ribbons' },
  { id: 'prints', label: 'Prints', name: 'Geometric print' },
];

// Each palette runs deep, mid, light, pale, accent. The seed re-tints the interface.
export const PALETTES = [
  { id: 'blue', label: 'Google blue', seed: '#0B57D0', colors: ['#0B57D0', '#1A73E8', '#7CACF8', '#E8F0FE', '#F9AB00'] },
  { id: 'violet', label: 'Gemini violet', seed: '#6555EB', colors: ['#3B2FA8', '#6555EB', '#A79BFF', '#EEEAFF', '#F28B82'] },
  { id: 'emerald', label: 'Emerald', seed: '#146C2E', colors: ['#0D5223', '#188038', '#6DD58C', '#E6F4EA', '#FBBC04'] },
  { id: 'amber', label: 'Amber', seed: '#B06000', colors: ['#8A4B00', '#E37400', '#FDD663', '#FEF7E0', '#1A73E8'] },
  { id: 'crimson', label: 'Crimson', seed: '#C5221F', colors: ['#8C1D18', '#D93025', '#F6AEA9', '#FCE8E6', '#F9AB00'] },
  { id: 'teal', label: 'Teal', seed: '#006A6A', colors: ['#004F4F', '#00897B', '#80CBC4', '#E0F2F1', '#FF8A65'] },
];

export const EXPORT_SIZES = [
  { id: 'window', label: 'This window', size: null },
  { id: 'desktop', label: 'Desktop, 2560 × 1440', size: [2560, 1440] },
  { id: 'uhd', label: '4K, 3840 × 2160', size: [3840, 2160] },
  { id: 'phone', label: 'Phone, 1170 × 2532', size: [1170, 2532] },
  { id: 'tablet', label: 'Tablet, 2048 × 2732', size: [2048, 2732] },
  { id: 'square', label: 'Square, 2048 × 2048', size: [2048, 2048] },
];

export const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

// One art unit is the height of the view at zoom 1, so a design frames the same way on screen and
// in an export of any size.
export const ART_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPx;
out vec4 o;
uniform vec2 uRes;
uniform vec3 uView;     // center x, center y, zoom
uniform int uDesign;
uniform vec3 uPal[5];
uniform vec4 uParams;   // seed, detail 0..1, angle in radians, grain 0..1

float hash1(float n) { return fract(sin(n) * 43758.5453123); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float noise1(float x) {
  float i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(hash1(i), hash1(i + 1.0), f);
}
float fbm1(float x) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++) { s += a * noise1(x); x = x * 2.03 + 17.1; a *= 0.5; }
  return s;
}
vec3 pick(float h) { return uPal[int(clamp(h, 0.0, 0.999) * 5.0)]; }

vec3 landscape(vec2 uv, float px) {
  float seed = uParams.x, detail = uParams.y;
  vec3 col = mix(uPal[3], mix(uPal[3], uPal[2], 0.6), smoothstep(0.35, -0.55, uv.y));
  vec2 sun = vec2(0.34 - 0.5 * hash1(seed * 3.7), -0.2);
  float sd = length(uv - sun);
  col = mix(col, uPal[4], smoothstep(px, -px, sd - 0.12));
  col = mix(col, uPal[4], 0.6 * smoothstep(px, -px, abs(sd - 0.19) - 0.003));
  col = mix(col, uPal[4], 0.35 * smoothstep(px, -px, abs(sd - 0.27) - 0.002));
  int layers = 5 + int(detail * 4.0);
  for (int i = 0; i < 9; i++) {
    if (i >= layers) break;
    float fi = float(i) / float(layers - 1);
    float h = mix(-0.04, 0.44, fi)
      - mix(0.09, 0.2, fi) * (0.7 + 0.6 * detail) * (fbm1(uv.x * mix(1.7, 0.9, fi) + seed * 7.3 + float(i) * 13.7) - 0.5) * 2.0;
    float d = uv.y - h;
    col = mix(col, col * mix(vec3(0.5), uPal[0], 0.45), 0.36 * smoothstep(-0.02, 0.0, d) * step(d, 0.0));
    vec3 lc = mix(mix(uPal[2], uPal[1], smoothstep(0.0, 0.5, fi)), uPal[0], smoothstep(0.5, 1.0, fi));
    lc *= 1.0 - 0.1 * smoothstep(0.0, 0.5, d);
    float inside = smoothstep(-px, px, d);
    col = mix(col, lc, inside);
    float line = smoothstep(px * 1.5, 0.0, abs(d - 0.007) - 0.0014);
    col = mix(col, mix(lc, vec3(1.0), 0.5), line * inside * 0.8);
  }
  return col;
}

vec3 ribbonColor(float i, float seed) {
  float h = hash1(i * 7.31 + seed * 3.3);
  if (h < 0.14) return uPal[4];
  return uPal[int(mod(i + floor(h * 3.0), 4.0))];
}

vec3 ribbons(vec2 uv, float px) {
  float seed = uParams.x, detail = uParams.y;
  float bands = mix(5.0, 14.0, detail) * 0.55;
  float w = uv.y + 0.22 * sin(uv.x * 1.7 + seed * 3.1) + 0.1 * sin(uv.x * 3.9 - seed * 5.7 + uv.y * 1.3);
  float v = w * bands;
  float i = floor(v), f = fract(v);
  float aa = px * bands * 1.8;
  vec3 col = mix(ribbonColor(i - 1.0, seed), ribbonColor(i, seed), smoothstep(0.0, aa, f));
  col *= 1.0 - 0.2 * smoothstep(0.3, 0.0, f) * smoothstep(0.0, aa, f);
  float line = smoothstep(aa, 0.0, abs(f - 0.88) - 0.012);
  return mix(col, vec3(1.0), line * 0.38);
}

vec3 prints(vec2 uv, float px) {
  float seed = uParams.x, detail = uParams.y;
  float cells = mix(3.0, 8.0, detail);
  vec2 g = uv * cells;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float cpx = px * cells;
  float h = hash2(id + seed * 17.0);
  float h2 = hash2(id * 1.7 + 3.1 + seed);
  float h3 = hash2(id * 2.3 + 9.2 + seed);
  float bgIndex = floor(h2 * 5.0);
  vec3 bg = uPal[int(bgIndex)];
  vec3 fg = uPal[int(mod(bgIndex + 1.0 + floor(h3 * 4.0), 5.0))];
  float sx = h2 > 0.5 ? 0.5 : -0.5;
  float sy = h3 > 0.5 ? 0.5 : -0.5;
  float d;
  int motif = int(h * 5.0);
  if (motif == 0) d = length(f - vec2(sx, sy)) - 1.0;
  else if (motif == 1) d = length(f - vec2(0.0, sy)) - 0.5;
  else if (motif == 2) d = (f.x + f.y * sx * 2.0) * 0.7071;
  else if (motif == 3) { float r = length(f); d = max(abs(mod(r, 0.25) - 0.125) - 0.0625, r - 0.5); }
  else d = length(f) - 0.28;
  return mix(bg, fg, smoothstep(cpx, -cpx, d));
}

void main() {
  vec2 uv = (vPx - 0.5 * uRes) / uRes.y / uView.z;
  float ca = cos(uParams.z), sa = sin(uParams.z);
  uv = mat2(ca, sa, -sa, ca) * uv + uView.xy;
  float px = 1.0 / (uRes.y * uView.z);
  vec3 col = uDesign == 0 ? landscape(uv, px) : uDesign == 1 ? ribbons(uv, px) : prints(uv, px);
  col += (hash2(floor(vPx)) - 0.5) * 0.04 * uParams.w;
  o = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
