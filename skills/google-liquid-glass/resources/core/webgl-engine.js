/**
 * Google Liquid Glass — Tier 1 Shared WebGL2 SDF Lens Engine
 *
 * Architecture guarantees:
 *  - Zero external dependencies.
 *  - Exactly ONE shared fixed overlay <canvas> + ONE WebGL2 context across the document.
 *  - Strict 0% idle GPU / 0 idle RAF: sleeps immediately when all interactions/springs settle,
 *    waking strictly on demand (pointer, scroll, resize, mutation, theme/seed change, requestRender).
 *  - Single-pass GLSL ES 3.00 fragment shader via std140 UBO supporting up to 48 visible surfaces
 *    with viewport culling, exact rounded-box SDF, Snell refraction of live DOM backdrop texture,
 *    clean-center / vibrant-rim chromatic dispersion, Fresnel grazing speculars + pointer light,
 *    ambient neighbor color mirroring, real SDF smooth-min (smin) liquid droplet/neck morphing,
 *    and WCAG-safe adaptive light/dark tone flags.
 */

import { prefersReducedMotion, prefersReducedTransparency, onPreferenceChange, uid } from './a11y.js';
import { getBackdropSnapshotter } from './backdrop-snapshot.js';
import {
  applySvgSdfFilter,
  getCachedWebGL2Support,
  getOpticalTier,
  getRequestedOpticalTier,
  onOpticalTierChange,
  setCachedWebGL2Support,
  setOpticalTier,
  supportsWebGL2,
} from './svg-sdf-fallback.js';

const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';

const MAX_SURFACES = 48;
const MAX_PAIRS = 16;
// UBO layout: 6 vec4 arrays of 48 + 1 vec4 array of 16 = 304 vec4s = 1216 floats = 4864 bytes
const UBO_FLOAT_COUNT = (MAX_SURFACES * 6 + MAX_PAIRS) * 4;

// ── GLSL ES 3.00 Shaders ─────────────────────────────────────────────────────

const VERTEX_SHADER_SRC = `#version 300 es
out vec2 vUv;
void main() {
  // Fullscreen triangle via gl_VertexID (zero VBO allocations)
  vec2 pos = vec2(
    float((gl_VertexID & 1) << 2) - 1.0,
    float((gl_VertexID & 2) << 1) - 1.0
  );
  vUv = pos * 0.5 + 0.5;
  gl_Position = vec4(pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uBackdrop;
uniform vec2 uViewport;      // CSS px (width, height)
uniform vec2 uBackdropSize;  // CSS px (width, height + 2 * overscanY)
uniform float uOverscanY;    // CSS px
uniform vec2 uScrollDelta;   // CSS px (currentScroll - capturedScroll)
uniform vec2 uPointer;       // CSS px (clientX, clientY), negative if inactive
uniform vec4 uGlobalOptics;  // (refraction, dispersion, specular, ambientMirror)
uniform vec4 uGlobalExtra;   // (blurScale, ior, timeSec, pointerActive)
uniform int uSurfaceCount;
uniform int uPairCount;

layout(std140) uniform SurfaceBlock {
  vec4 uRect[${MAX_SURFACES}];     // (cx, cy, halfW, halfH)
  vec4 uParams[${MAX_SURFACES}];   // (radius, refractStrength, dispersion, blurPx)
  vec4 uTint[${MAX_SURFACES}];     // (r, g, b, alpha)
  vec4 uAmbient[${MAX_SURFACES}];  // (ambR, ambG, ambB, toneFlag: 0=light, 1=dark)
  vec4 uInteract[${MAX_SURFACES}]; // (stretchX, stretchY, pulseProgress, pointerMix)
  vec4 uPulsePos[${MAX_SURFACES}]; // (pulseX, pulseY, elevationPx, variantFlag)
  vec4 uPairs[${MAX_PAIRS}];       // (idxA, idxB, smoothK, bridgeAlpha)
};

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

// Polynomial smooth-min returning (blendedDistance, blendFactor h in [0..1])
vec2 sminPoly(float a, float b, float k) {
  float kk = max(k, 0.001);
  float h = max(kk - abs(a - b), 0.0) / kk;
  float m = h * h * 0.5;
  float s = m * kk * 0.5;
  return (a < b) ? vec2(a - s, m) : vec2(b - s, 1.0 - m);
}

float evalSurfaceSdf(vec2 pos, int idx) {
  vec4 rc = uRect[idx];
  vec4 pr = uParams[idx];
  vec4 inter = uInteract[idx];
  vec2 local = pos - rc.xy;
  // Subtle anisotropic rubber-band stretch around center
  vec2 invStretch = vec2(1.0 / max(0.75, 1.0 + inter.x), 1.0 / max(0.75, 1.0 + inter.y));
  local *= invStretch;
  float r = min(pr.x, min(rc.z, rc.w));
  return sdRoundedBox(local, rc.zw, r);
}

// Converts CSS pixel viewport coordinate -> backdrop texture UV (respecting overscan + scroll delta)
vec2 cssToBackdropUv(vec2 cssPos) {
  float bx = clamp(cssPos.x + uScrollDelta.x, 0.0, uBackdropSize.x);
  float by = clamp(cssPos.y + uOverscanY + uScrollDelta.y, 0.0, uBackdropSize.y);
  return vec2(bx / max(1.0, uBackdropSize.x), 1.0 - (by / max(1.0, uBackdropSize.y)));
}

// Fast 9-tap Vogel disc frosted optical sample
vec3 sampleBlurredBackdrop(vec2 uv, float blurPx) {
  if (blurPx < 0.6) {
    return texture(uBackdrop, clamp(uv, 0.001, 0.999)).rgb;
  }
  vec2 texel = blurPx / max(vec2(1.0), uBackdropSize);
  vec3 acc = texture(uBackdrop, clamp(uv, 0.001, 0.999)).rgb * 0.22;
  const float wRing = 0.0975;
  acc += texture(uBackdrop, clamp(uv + texel * vec2( 0.35,  0.00), 0.001, 0.999)).rgb * wRing;
  acc += texture(uBackdrop, clamp(uv + texel * vec2(-0.35,  0.00), 0.001, 0.999)).rgb * wRing;
  acc += texture(uBackdrop, clamp(uv + texel * vec2( 0.00,  0.35), 0.001, 0.999)).rgb * wRing;
  acc += texture(uBackdrop, clamp(uv + texel * vec2( 0.00, -0.35), 0.001, 0.999)).rgb * wRing;
  acc += texture(uBackdrop, clamp(uv + texel * vec2( 0.72,  0.52), 0.001, 0.999)).rgb * wRing;
  acc += texture(uBackdrop, clamp(uv + texel * vec2(-0.72,  0.52), 0.001, 0.999)).rgb * wRing;
  acc += texture(uBackdrop, clamp(uv + texel * vec2( 0.72, -0.52), 0.001, 0.999)).rgb * wRing;
  acc += texture(uBackdrop, clamp(uv + texel * vec2(-0.72, -0.52), 0.001, 0.999)).rgb * wRing;
  return acc;
}

vec3 adjustSaturation(vec3 col, float sat) {
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  return clamp(mix(vec3(luma), col, sat), 0.0, 1.0);
}

void main() {
  if (uSurfaceCount <= 0) discard;

  // CSS pixel space: origin top-left, Y downward
  vec2 pos = vec2(vUv.x * uViewport.x, (1.0 - vUv.y) * uViewport.y);

  float dMin = 1e6;
  int winA = -1;
  int winB = -1;
  float winMix = 0.0;
  float winK = 0.0;

  // 1. Evaluate individual glass surfaces with fast padded AABB culling
  for (int i = 0; i < ${MAX_SURFACES}; i++) {
    if (i >= uSurfaceCount) break;
    vec4 rc = uRect[i];
    vec2 diff = abs(pos - rc.xy);
    if (diff.x > rc.z + 28.0 || diff.y > rc.w + 28.0) continue;
    float d = evalSurfaceSdf(pos, i);
    if (d < dMin) {
      dMin = d;
      winA = i;
      winB = -1;
      winMix = 0.0;
    }
  }

  // 2. Evaluate linked smooth-min (smin) liquid droplet / neck pairs
  for (int p = 0; p < ${MAX_PAIRS}; p++) {
    if (p >= uPairCount) break;
    vec4 pair = uPairs[p];
    int ia = int(pair.x + 0.5);
    int ib = int(pair.y + 0.5);
    float k = pair.z * pair.w;
    if (ia < 0 || ib < 0 || ia >= uSurfaceCount || ib >= uSurfaceCount || k < 0.5) continue;

    vec4 ra = uRect[ia];
    vec4 rb = uRect[ib];
    float pad = k + 26.0;
    vec2 bMin = min(ra.xy - ra.zw, rb.xy - rb.zw) - vec2(pad);
    vec2 bMax = max(ra.xy + ra.zw, rb.xy + rb.zw) + vec2(pad);
    if (pos.x < bMin.x || pos.x > bMax.x || pos.y < bMin.y || pos.y > bMax.y) continue;

    float da = evalSurfaceSdf(pos, ia);
    float db = evalSurfaceSdf(pos, ib);
    vec2 sm = sminPoly(da, db, k);
    if (sm.x < dMin) {
      dMin = sm.x;
      winA = ia;
      winB = ib;
      winMix = sm.y;
      winK = k;
    }
  }

  if (winA < 0 || dMin > 16.0) discard;

  // Blend surface properties cleanly across smin liquid bridges
  vec4 rc = uRect[winA];
  vec4 pr = uParams[winA];
  vec4 tint = uTint[winA];
  vec4 amb = uAmbient[winA];
  vec4 inter = uInteract[winA];
  vec4 ppos = uPulsePos[winA];

  if (winB >= 0) {
    rc = mix(rc, uRect[winB], winMix);
    pr = mix(pr, uParams[winB], winMix);
    tint = mix(tint, uTint[winB], winMix);
    amb = mix(amb, uAmbient[winB], winMix);
    inter = mix(inter, uInteract[winB], winMix);
    ppos = mix(ppos, uPulsePos[winB], winMix);
  }

  float toneDark = amb.w;
  float elevation = max(1.0, ppos.z);

  // Soft calibrated contact + elevation drop shadow outside the glass edge
  float shadowDist = dMin;
  if (dMin > -1.0) {
    vec2 shadowPos = pos - vec2(0.0, elevation * 0.42);
    float dSh = evalSurfaceSdf(shadowPos, winA);
    if (winB >= 0) {
      dSh = sminPoly(dSh, evalSurfaceSdf(shadowPos, winB), winK).x;
    }
    shadowDist = max(0.0, dSh);
  }
  float shadowSpread = 4.5 + elevation * 1.15;
  float shadowAlpha = exp(-(shadowDist * shadowDist) / (shadowSpread * shadowSpread * 0.55));
  shadowAlpha *= mix(0.11, 0.28, toneDark) * smoothstep(14.0, 0.0, shadowDist);

  if (dMin > 1.2) {
    if (shadowAlpha < 0.004) discard;
    fragColor = vec4(0.04, 0.07, 0.13, shadowAlpha);
    return;
  }

  // 3. Compute accurate 2D SDF outward gradient (works seamlessly over smin liquid necks)
  const float eps = 1.0;
  float dx;
  float dy;
  if (winB >= 0) {
    dx = sminPoly(evalSurfaceSdf(pos + vec2(eps, 0.0), winA), evalSurfaceSdf(pos + vec2(eps, 0.0), winB), winK).x - dMin;
    dy = sminPoly(evalSurfaceSdf(pos + vec2(0.0, eps), winA), evalSurfaceSdf(pos + vec2(0.0, eps), winB), winK).x - dMin;
  } else {
    dx = evalSurfaceSdf(pos + vec2(eps, 0.0), winA) - dMin;
    dy = evalSurfaceSdf(pos + vec2(0.0, eps), winA) - dMin;
  }
  vec2 grad = normalize(vec2(dx, dy) + vec2(1e-5));

  // 4. Optical Convex Bevel Profile (Steep lens curvature at rim, flat distortion-free center!)
  float depth = max(0.0, -dMin);
  float minHalf = min(rc.z, rc.w);
  float bevelW = clamp(minHalf * 0.52, 7.0, 24.0);
  float t = clamp(depth / bevelW, 0.0, 1.0); // 0 = rim edge, 1 = flat readable interior
  float invT = 1.0 - t;
  float domeZ = sqrt(max(0.04, 1.0 - invT * invT));
  float slope = invT / max(domeZ, 0.24); // strictly 0.0 inside flat text region!

  float refractPower = pr.y * uGlobalOptics.x;
  vec2 normalXY = grad * slope * refractPower * 0.92;

  // Refractive press caustic ripple wave
  float causticGlow = 0.0;
  float pulseProg = inter.z;
  if (pulseProg > 0.001 && pulseProg < 0.999) {
    vec2 fromPulse = pos - ppos.xy;
    float pDist = length(fromPulse);
    float maxR = length(rc.zw) * 2.1 + 16.0;
    float ringR = pulseProg * maxR;
    float band = exp(-pow((pDist - ringR) / 14.0, 2.0));
    float fade = (1.0 - pulseProg) * smoothstep(0.0, 0.08, pulseProg);
    vec2 pDir = fromPulse / max(1.0, pDist);
    normalXY += pDir * band * fade * 0.42;
    causticGlow = band * fade * 0.26;
  }

  vec3 N = normalize(vec3(normalXY, 1.0));

  // 5. Snell's Law Optical Refraction + Rim-Only Chromatic Dispersion
  float ior = max(1.05, uGlobalExtra.y);
  vec3 refractedRay = refract(vec3(0.0, 0.0, -1.0), N, 1.0 / ior);
  float opticalThickness = 26.0 * (0.45 + 0.55 * refractPower);
  vec2 offsetCss = refractedRay.xy * opticalThickness;

  // Rim dispersion strictly vanishes at center (invT -> 0) so UI typography stays 100% legible
  float rimFactor = pow(invT, 2.15);
  float dispStrength = pr.z * uGlobalOptics.y * rimFactor * 0.36;

  float effBlur = pr.w * uGlobalExtra.x;
  vec2 uvG = cssToBackdropUv(pos + offsetCss);
  vec3 refrCol;
  if (dispStrength > 0.003) {
    vec2 uvR = cssToBackdropUv(pos + offsetCss * (1.0 - dispStrength));
    vec2 uvB = cssToBackdropUv(pos + offsetCss * (1.0 + dispStrength));
    float cR = sampleBlurredBackdrop(uvR, effBlur * 0.85).r;
    float cG = sampleBlurredBackdrop(uvG, effBlur).g;
    float cB = sampleBlurredBackdrop(uvB, effBlur * 0.85).b;
    refrCol = vec3(cR, cG, cB);
  } else {
    refrCol = sampleBlurredBackdrop(uvG, effBlur);
  }
  refrCol = adjustSaturation(refrCol, 1.24);

  // 6. Ambient Neighbor Color Mirroring along the Grazing Fresnel Rim
  float fresnel = pow(1.0 - clamp(N.z, 0.0, 1.0), 2.5);
  vec2 neighborUv = cssToBackdropUv(pos + grad * 10.0);
  vec3 neighborCol = texture(uBackdrop, clamp(neighborUv, 0.001, 0.999)).rgb;
  vec3 mirrorCol = mix(amb.rgb, neighborCol, 0.62);
  float mirrorWeight = fresnel * uGlobalOptics.w * 0.46;
  vec3 glassCol = mix(refrCol, adjustSaturation(mirrorCol, 1.32), mirrorWeight);

  // 7. Adaptive Light / Dark Tonal Surface Tint (preserves M3 contrast under DOM text)
  vec3 tinted = mix(glassCol, tint.rgb, clamp(tint.a, 0.0, 0.92));

  // 8. Fresnel Grazing Speculars + Key Light + Live Pointer Light Tracking
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 keyLight = normalize(vec3(-0.32, -0.68, 0.66));
  vec3 keyHalf = normalize(keyLight + viewDir);
  float keySpec = pow(max(dot(N, keyHalf), 0.0), 34.0) * (0.28 + 0.72 * rimFactor);

  // Top-edge luminous rim catchlight (iconic physical glass bevel)
  float topRim = smoothstep(2.6, 0.0, depth) * clamp(-grad.y * 0.68 + 0.36, 0.0, 1.0);
  float bottomRim = smoothstep(2.2, 0.0, depth) * clamp(grad.y * 0.55 + 0.2, 0.0, 1.0);

  float ptrSpec = 0.0;
  float ptrSheen = 0.0;
  if (uGlobalExtra.w > 0.5 && uPointer.x >= 0.0) {
    vec2 toPtr = uPointer - pos;
    float ptrDist = length(toPtr);
    float proximity = exp(-ptrDist / 160.0);
    vec3 ptrLight = normalize(vec3(toPtr / max(24.0, ptrDist), 0.72));
    vec3 ptrHalf = normalize(ptrLight + viewDir);
    ptrSpec = pow(max(dot(N, ptrHalf), 0.0), 28.0) * proximity * (0.45 + 0.55 * inter.w);
    ptrSheen = exp(-ptrDist / 110.0) * 0.14 * (0.35 + 0.65 * inter.w);
  }

  float specScale = uGlobalOptics.z;
  vec3 specColor = mix(vec3(1.0, 1.0, 1.0), vec3(0.84, 0.92, 1.0), toneDark);
  vec3 finalCol = tinted;
  finalCol += specColor * (keySpec * 0.48 + ptrSpec * 0.52 + ptrSheen + causticGlow) * specScale;
  finalCol += specColor * topRim * mix(0.68, 0.34, toneDark) * specScale;
  finalCol += mix(amb.rgb, specColor, 0.45) * bottomRim * mix(0.18, 0.22, toneDark);

  // Subtle crisp 1px outer glass edge hairline for optical definition
  float edgeLine = smoothstep(1.35, 0.0, abs(dMin));
  vec3 hairlineCol = mix(vec3(1.0), vec3(0.78, 0.88, 1.0), toneDark);
  finalCol = mix(finalCol, hairlineCol, edgeLine * mix(0.32, 0.22, toneDark));

  // Anti-aliased SDF boundary coverage + seamless blend into soft contact shadow outside
  float coverage = smoothstep(0.95, -0.65, dMin);
  vec3 shadowRgb = vec3(0.04, 0.07, 0.13);
  vec3 outRgb = mix(shadowRgb, clamp(finalCol, 0.0, 1.0), coverage);
  float outAlpha = max(coverage, shadowAlpha * (1.0 - coverage));

  if (outAlpha < 0.003) discard;
  fragColor = vec4(outRgb, outAlpha);
}
`;

// ── Variant Optical Presets ──────────────────────────────────────────────────

const VARIANT_PRESETS = {
  clear: {
    refract: 0.95,
    dispersion: 0.65,
    blur: 6.5,
    elevation: 4,
    lightTint: [1.0, 1.0, 1.0, 0.24],
    darkTint: [0.13, 0.16, 0.22, 0.34],
  },
  lens: {
    refract: 1.15,
    dispersion: 0.78,
    blur: 4.5,
    elevation: 5,
    lightTint: [1.0, 1.0, 1.0, 0.18],
    darkTint: [0.16, 0.21, 0.29, 0.28],
  },
  tinted: {
    refract: 0.75,
    dispersion: 0.35,
    blur: 8.0,
    elevation: 3,
    lightTint: [0.043, 0.341, 0.816, 0.78],
    darkTint: [0.659, 0.78, 0.98, 0.78],
  },
  card: {
    refract: 0.68,
    dispersion: 0.42,
    blur: 11.0,
    elevation: 4,
    lightTint: [0.99, 0.995, 1.0, 0.46],
    darkTint: [0.13, 0.16, 0.21, 0.56],
  },
  overlay: {
    refract: 0.55,
    dispersion: 0.28,
    blur: 14.0,
    elevation: 8,
    lightTint: [0.95, 0.97, 0.99, 0.64],
    darkTint: [0.13, 0.16, 0.22, 0.68],
  },
  bar: {
    refract: 0.62,
    dispersion: 0.34,
    blur: 12.0,
    elevation: 3,
    lightTint: [0.96, 0.975, 1.0, 0.56],
    darkTint: [0.1, 0.13, 0.18, 0.62],
  },
};

function inferVariant(el, optsVariant) {
  if (optsVariant && VARIANT_PRESETS[optsVariant]) return optsVariant;
  if (!el || !el.classList) return 'clear';
  const attr = el.getAttribute?.('data-glg-surface');
  if (attr && VARIANT_PRESETS[attr]) return attr;
  if (el.classList.contains('glg-tabs-lens')) return 'lens';
  if (
    el.classList.contains('glg-glass-tinted') ||
    el.classList.contains('glg-btn-tinted') ||
    el.classList.contains('glg-btn-filled') ||
    el.classList.contains('glg-btn-tonal') ||
    el.classList.contains('glg-btn-error') ||
    el.classList.contains('glg-action-pill') ||
    el.classList.contains('glg-fab')
  ) {
    return 'tinted';
  }
  if (el.classList.contains('glg-glass-overlay')) return 'overlay';
  if (el.classList.contains('glg-glass-bar')) return 'bar';
  if (el.classList.contains('glg-glass-card')) return 'card';
  return 'clear';
}

function parseRgbCss(str) {
  if (!str) return null;
  const m = str.match(/rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)/i);
  if (m) {
    return [
      parseFloat(m[1]) / 255,
      parseFloat(m[2]) / 255,
      parseFloat(m[3]) / 255,
      m[4] !== undefined ? parseFloat(m[4]) : 1,
    ];
  }
  const h = str.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (h) {
    const hex = h[1].length === 3
      ? h[1][0] + h[1][0] + h[1][1] + h[1][1] + h[1][2] + h[1][2]
      : h[1];
    return [
      parseInt(hex.slice(0, 2), 16) / 255,
      parseInt(hex.slice(2, 4), 16) / 255,
      parseInt(hex.slice(4, 6), 16) / 255,
      1,
    ];
  }
  return null;
}

function resolveTintedFill(el, cs) {
  const cl = el?.classList;
  const candidates = [
    cs.getPropertyValue('--glg-tint').trim(),
    cs.getPropertyValue('--glg-pill-tint').trim(),
    cs.getPropertyValue('--glg-btn-tint-bg').trim(),
  ];
  if (cl) {
    if (cl.contains('glg-btn-error')) {
      candidates.push(cs.getPropertyValue('--md-sys-color-error').trim());
    } else if (cl.contains('glg-btn-tonal')) {
      candidates.push(cs.getPropertyValue('--md-sys-color-secondary-container').trim());
    } else if (cl.contains('glg-fab-tertiary')) {
      candidates.push(cs.getPropertyValue('--md-sys-color-tertiary-container').trim());
    } else if (cl.contains('glg-fab-surface')) {
      candidates.push(cs.getPropertyValue('--md-sys-color-surface-container-high').trim());
    } else if (cl.contains('glg-fab-primary')) {
      candidates.push(cs.getPropertyValue('--md-sys-color-primary').trim());
    } else if (cl.contains('glg-btn-tinted') || cl.contains('glg-fab')) {
      candidates.push(cs.getPropertyValue('--md-sys-color-primary-container').trim());
    }
  }
  candidates.push(cs.getPropertyValue('--md-sys-color-primary').trim());
  for (const raw of candidates) {
    const parsed = parseRgbCss(raw);
    if (parsed) return [parsed[0], parsed[1], parsed[2], 0.88];
  }
  return null;
}

function isModalCovered(el) {
  if (!el || !el.closest) return false;
  return Boolean(el.closest('[aria-modal="true"], .glg-dialog-scrim'));
}

function isDarkDocument() {
  const attr = document.documentElement?.getAttribute('data-theme');
  if (attr === 'dark') return true;
  if (attr === 'light') return false;
  return Boolean(window.matchMedia?.('(prefers-color-scheme: dark)')?.matches);
}

/**
 * Merges overlapping axis-aligned bounding boxes into disjoint rects so scissored
 * fullscreen-triangle draws never double-blend overlapping surface margins.
 */
function mergeScissorRects(rects) {
  if (rects.length <= 1) return rects;
  const merged = rects.map((r) => ({ x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1 }));
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < merged.length; i += 1) {
      const a = merged[i];
      for (let j = i + 1; j < merged.length; j += 1) {
        const b = merged[j];
        if (a.x0 <= b.x1 && a.x1 >= b.x0 && a.y0 <= b.y1 && a.y1 >= b.y0) {
          a.x0 = Math.min(a.x0, b.x0);
          a.y0 = Math.min(a.y0, b.y0);
          a.x1 = Math.max(a.x1, b.x1);
          a.y1 = Math.max(a.y1, b.y1);
          merged.splice(j, 1);
          changed = true;
          j -= 1;
        }
      }
    }
  }
  return merged;
}

// ── Shared Singleton Engine ──────────────────────────────────────────────────

class OpticalEngine {
  constructor() {
    this.canvas = null;
    this.gl = null;
    this.program = null;
    this.ubo = null;
    this.uboData = new Float32Array(UBO_FLOAT_COUNT);
    this.backdropTex = null;
    this.uniforms = {};
    this.contextCount = 0;
    this.contextLost = false;
    this.webglReady = false;

    this.surfaces = new Map(); // id -> record
    this.elToSurface = new WeakMap(); // HTMLElement -> record
    this.pairs = new Map(); // pairKey -> { idA, idB, k, maxDistance, strength, ownedIds }

    this.rafId = null;
    this.lastTickTime = 0;
    this.dirty = false;
    this.framesRendered = 0;
    this.lastVisibleCount = 0;
    this.uploadedBackdropVersion = -1;

    this.pointer = { x: -9999, y: -9999, active: false };
    this.lastScrollOrWheelTime = -1e9;
    this.isDestroying = false;
    this.config = {
      refraction: 1.0,
      dispersion: 0.45,
      blur: 1.0,
      specular: 0.85,
      ambientMirror: 0.75,
      ior: 1.48,
      adaptiveTone: true,
      maxSurfaces: MAX_SURFACES,
      powerPreference: 'low-power',
      pointerWakePad: 48,
    };

    this.snapshotter = null;
    this.snapshotterUnsub = null;
    this.cleanups = [];
    this.initialized = false;
  }

  hasAdaptiveBackdropSurface() {
    if (!this.config.adaptiveTone) return false;
    for (const rec of this.surfaces.values()) {
      const isBackdropDriven =
        rec.variant === 'clear' || rec.variant === 'card' || rec.variant === 'bar';
      const adaptive =
        rec.opts.adaptiveTone !== undefined ? rec.opts.adaptiveTone : isBackdropDriven;
      if (adaptive) return true;
    }
    return false;
  }

  getRegisteredSurfaceRects() {
    const rects = [];
    for (const rec of this.surfaces.values()) {
      if (!rec?.el || !rec.el.isConnected) continue;
      if (rec.el.style.opacity === '0') continue;
      const r = rec.el.getBoundingClientRect();
      if (r.width >= 1 && r.height >= 1) {
        rec.lastRect = r;
        rects.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
      }
    }
    return rects;
  }

  ensureSnapshotter() {
    if (!isBrowser) return null;
    if (this.snapshotter) return this.snapshotter;
    const tier = getOpticalTier();
    if (tier !== 'webgl2' && !this.hasAdaptiveBackdropSurface()) return null;
    if (this.surfaces.size === 0) return null;
    this.snapshotter = getBackdropSnapshotter();
    this.snapshotter.setSurfaceRectsProvider?.(() => this.getRegisteredSurfaceRects());
    this.snapshotterUnsub = this.snapshotter.subscribe(() => {
      this.refreshAllSamples();
      if (this.surfaces.size > 0) this.requestRender('backdrop');
    });
    return this.snapshotter;
  }

  detachSnapshotter() {
    if (this.snapshotterUnsub) {
      this.snapshotterUnsub();
      this.snapshotterUnsub = null;
    }
    this.snapshotter = null;
  }

  ensureInitialized() {
    if (this.initialized || !isBrowser) return;
    this.initialized = true;

    this.cleanups.push(
      onOpticalTierChange(() => {
        this.syncTierState();
      })
    );

    this.cleanups.push(
      onPreferenceChange(() => {
        setOpticalTier(getRequestedOpticalTier());
        this.syncTierState();
      })
    );

    const onPointerMove = (e) => {
      if (this.surfaces.size === 0 || document.hidden) return;
      if (getOpticalTier() !== 'webgl2') return;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (now - this.lastScrollOrWheelTime < 120) return;
      if (
        e.movementX === 0 &&
        e.movementY === 0 &&
        this.pointer.x === e.clientX &&
        this.pointer.y === e.clientY
      ) {
        return;
      }
      this.pointer.x = e.clientX;
      this.pointer.y = e.clientY;
      this.pointer.active = true;

      const pad = Math.max(0, Number(this.config.pointerWakePad) || 0);
      let nearAny = false;
      for (const rec of this.surfaces.values()) {
        const r = rec.lastRect;
        if (!r || r.width < 1 || r.height < 1) continue;
        const inside =
          e.clientX >= r.left - pad &&
          e.clientX <= r.right + pad &&
          e.clientY >= r.top - pad &&
          e.clientY <= r.bottom + pad;
        if (inside) {
          nearAny = true;
          const over =
            e.clientX >= r.left &&
            e.clientX <= r.right &&
            e.clientY >= r.top &&
            e.clientY <= r.bottom;
          rec.pointerMixTarget = over ? 1 : 0.35;
        } else if (rec.pointerMixTarget > 0) {
          rec.pointerMixTarget = 0;
          nearAny = true;
        }
      }
      if (nearAny) this.requestRender('pointer');
    };

    const onPointerLeave = () => {
      this.pointer.active = false;
      this.pointer.x = -9999;
      this.pointer.y = -9999;
      let changed = false;
      for (const rec of this.surfaces.values()) {
        if (rec.pointerMixTarget > 0 || rec.pointerMix > 0.01) {
          rec.pointerMixTarget = 0;
          changed = true;
        }
      }
      if (changed) this.requestRender('pointerleave');
    };

    const onWheel = () => {
      this.lastScrollOrWheelTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    };

    const onScroll = () => {
      this.lastScrollOrWheelTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (this.surfaces.size > 0 && getOpticalTier() === 'webgl2') this.requestRender('scroll');
    };

    const onResize = () => {
      this.resizeCanvas();
      this.invalidateStyleCaches();
      if (this.surfaces.size > 0 && getOpticalTier() === 'webgl2') this.requestRender('resize');
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        this.stopRaf();
      } else if (this.dirty && this.surfaces.size > 0 && getOpticalTier() === 'webgl2') {
        this.requestRender('visible');
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    this.cleanups.push(() => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    });

    this.syncTierState();
  }

  ensureWebGLContext() {
    if (!isBrowser || this.webglReady || this.contextLost) return this.webglReady;
    const cachedSupport = getCachedWebGL2Support();
    if (cachedSupport === false) return false;

    let createdCanvas = false;
    if (!this.canvas) {
      let existing = document.querySelector('canvas[data-glg-engine-canvas]');
      if (!existing) {
        existing = document.createElement('canvas');
        existing.setAttribute('data-glg-engine-canvas', 'true');
        existing.setAttribute('aria-hidden', 'true');
        createdCanvas = true;
      }
      this.canvas = existing;
    }

    const pref = this.config.powerPreference;
    const powerPreference =
      pref === 'high-performance' || pref === 'default' || pref === 'low-power'
        ? pref
        : 'low-power';

    const gl = this.canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference,
    });

    setCachedWebGL2Support(Boolean(gl));
    if (!gl) {
      if (createdCanvas) this.canvas = null;
      return false;
    }
    if (createdCanvas && !this.canvas.isConnected) {
      (document.body || document.documentElement).appendChild(this.canvas);
    }
    this.gl = gl;
    this.contextCount = 1;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(sh);
        gl.deleteShader(sh);
        throw new Error(`GLG WebGL2 shader compile failed: ${log}`);
      }
      return sh;
    };

    try {
      const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
      const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        throw new Error(`GLG WebGL2 program link failed: ${gl.getProgramInfoLog(prog)}`);
      }
      this.program = prog;

      // Bind std140 UBO block to binding point 0
      const blockIndex = gl.getUniformBlockIndex(prog, 'SurfaceBlock');
      gl.uniformBlockBinding(prog, blockIndex, 0);
      this.ubo = gl.createBuffer();
      gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo);
      gl.bufferData(gl.UNIFORM_BUFFER, this.uboData.byteLength, gl.DYNAMIC_DRAW);

      this.uniforms = {
        uBackdrop: gl.getUniformLocation(prog, 'uBackdrop'),
        uViewport: gl.getUniformLocation(prog, 'uViewport'),
        uBackdropSize: gl.getUniformLocation(prog, 'uBackdropSize'),
        uOverscanY: gl.getUniformLocation(prog, 'uOverscanY'),
        uScrollDelta: gl.getUniformLocation(prog, 'uScrollDelta'),
        uPointer: gl.getUniformLocation(prog, 'uPointer'),
        uGlobalOptics: gl.getUniformLocation(prog, 'uGlobalOptics'),
        uGlobalExtra: gl.getUniformLocation(prog, 'uGlobalExtra'),
        uSurfaceCount: gl.getUniformLocation(prog, 'uSurfaceCount'),
        uPairCount: gl.getUniformLocation(prog, 'uPairCount'),
      };

      // Shared backdrop texture
      this.backdropTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.backdropTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      // Seed 1×1 neutral texture until first backdrop capture uploads
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([248, 250, 253, 255])
      );

      const ownedCanvas = this.canvas;
      ownedCanvas.addEventListener('webglcontextlost', (e) => {
        if (this.isDestroying || this.canvas !== ownedCanvas) return;
        e.preventDefault();
        this.contextLost = true;
        this.webglReady = false;
        this.stopRaf();
        this.syncSurfaceDomModes();
      });

      ownedCanvas.addEventListener('webglcontextrestored', () => {
        if (this.isDestroying || this.canvas !== ownedCanvas) return;
        this.contextLost = false;
        this.uploadedBackdropVersion = -1;
        this.ensureWebGLContext();
        this.syncTierState();
      });

      this.resizeCanvas();
      this.webglReady = true;
      return true;
    } catch {
      this.webglReady = false;
      return false;
    }
  }

  resizeCanvas() {
    if (!isBrowser || !this.canvas) return;
    const vw = Math.max(1, window.innerWidth || 1280);
    const vh = Math.max(1, window.innerHeight || 720);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(vw * dpr);
    const ph = Math.round(vh * dpr);
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
  }

  syncTierState() {
    const tier = getOpticalTier();
    if (tier === 'webgl2' && !prefersReducedTransparency()) {
      const ok = this.ensureWebGLContext();
      if (!ok) {
        setOpticalTier('svg');
        return;
      }
      if (this.canvas) this.canvas.style.display = 'block';
      if (this.surfaces.size > 0) this.ensureSnapshotter();
      this.invalidateStyleCaches();
      this.syncSurfaceDomModes();
      if (this.surfaces.size > 0) this.requestRender('tier-webgl2');
    } else {
      this.stopRaf();
      if (!this.hasAdaptiveBackdropSurface()) {
        this.detachSnapshotter();
      }
      if (this.canvas) {
        this.canvas.style.display = 'none';
        if (this.gl && !this.contextLost) {
          this.gl.disable(this.gl.SCISSOR_TEST);
          this.gl.clearColor(0, 0, 0, 0);
          this.gl.clear(this.gl.COLOR_BUFFER_BIT);
        }
      }
      this.invalidateStyleCaches();
      this.syncSurfaceDomModes();
    }
  }

  applySurfaceDomMode(rec) {
    if (!isBrowser || !rec?.el) return;
    const tier = getOpticalTier();
    const el = rec.el;

    // Tear down any previous SVG filter
    if (rec.svgCleanup) {
      rec.svgCleanup();
      rec.svgCleanup = null;
    }

    const canUseWebGL =
      tier === 'webgl2' &&
      this.webglReady &&
      !this.contextLost &&
      !prefersReducedTransparency() &&
      !rec.opts.cssOnly &&
      !isModalCovered(el);

    // Always strip our own lift attributes before measuring computed position/zIndex so
    // repeated tier switches (e.g. Auto -> WebGL2 -> SVG -> CSS -> Auto) remain 100% idempotent.
    el.removeAttribute('data-glg-static-lift');
    el.removeAttribute('data-glg-z-lift');

    if (canUseWebGL) {
      el.setAttribute('data-glg-webgl-active', 'true');
      const cs = window.getComputedStyle(el);
      const pos = cs.position;
      if (pos === 'static') {
        el.setAttribute('data-glg-static-lift', 'true');
      } else {
        const zNum = parseInt(cs.zIndex, 10);
        // Lift positioned glass surfaces whose natural z-index is auto or < 2 so text/icons stay
        // above the z-index: 1 shared WebGL2 canvas (skip decorative lenses like .glg-tabs-lens).
        if (rec.variant !== 'lens' && (cs.zIndex === 'auto' || Number.isNaN(zNum) || zNum < 2)) {
          el.setAttribute('data-glg-z-lift', 'true');
        }
      }
    } else {
      el.removeAttribute('data-glg-webgl-active');
      if (tier === 'svg' && !prefersReducedTransparency()) {
        rec.svgCleanup = applySvgSdfFilter(el, {
          mode: rec.opts.refractMode || el.getAttribute('data-glg-refract') || 'convex',
          blur: rec.opts.blur ?? VARIANT_PRESETS[rec.variant]?.blur ?? 12,
        });
      }
    }
  }

  syncSurfaceDomModes() {
    for (const rec of this.surfaces.values()) {
      this.applySurfaceDomMode(rec);
    }
  }

  invalidateStyleCaches() {
    for (const rec of this.surfaces.values()) {
      rec.cachedStyle = null;
    }
  }

  readSurfaceStyle(rec) {
    const isDark = rec.tone === 'dark';
    const docTheme = document.documentElement?.getAttribute('data-theme') || '';
    if (
      rec.cachedStyle &&
      rec.cachedStyle.isDark === isDark &&
      rec.cachedStyle.docTheme === docTheme
    ) {
      return rec.cachedStyle;
    }
    const cs = window.getComputedStyle(rec.el);
    const hidden =
      cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.02;
    const cssRadius = parseFloat(cs.borderTopLeftRadius);
    const preset = VARIANT_PRESETS[rec.variant] || VARIANT_PRESETS.clear;
    let tint = isDark ? preset.darkTint : preset.lightTint;
    if (rec.opts.tint) {
      const parsed = Array.isArray(rec.opts.tint) ? rec.opts.tint : parseRgbCss(rec.opts.tint);
      if (parsed) tint = parsed;
    } else if (rec.variant === 'tinted') {
      const resolved = resolveTintedFill(rec.el, cs);
      if (resolved) tint = resolved;
    }
    const style = {
      isDark,
      docTheme,
      hidden,
      cssRadius: Number.isFinite(cssRadius) ? cssRadius : NaN,
      tint,
    };
    rec.cachedStyle = style;
    return style;
  }

  sampleSurface(rec) {
    if (!isBrowser || !rec?.el) return;
    rec.cachedStyle = null;

    // Adaptive backdrop-luminance tone applies only to translucent backdrop-driven surfaces
    // (clear, card, bar). Semantic tinted/filled/action-pill/FAB buttons, overlays, and lenses
    // preserve their own WCAG-guaranteed M3 container/ink tokens unless explicitly opted in.
    const isBackdropDriven =
      rec.variant === 'clear' || rec.variant === 'card' || rec.variant === 'bar';
    const adaptive =
      rec.opts.adaptiveTone !== undefined
        ? rec.opts.adaptiveTone
        : isBackdropDriven
          ? this.config.adaptiveTone
          : false;

    const isDark = isDarkDocument();
    const tier = getOpticalTier();
    // Skip synchronous getImageData sampling for tinted surfaces without adaptive tone
    // or whenever the snapshotter is dormant (non-WebGL2, non-adaptive).
    const needsAmbientSample =
      adaptive || (tier === 'webgl2' && rec.variant !== 'tinted' && this.config.ambientMirror > 0);
    const snapshotter = needsAmbientSample ? this.ensureSnapshotter() : null;

    if (snapshotter) {
      const sample = snapshotter.sampleElementBackdrop(rec.el);
      rec.ambientRgb = [
        sample.ambientRgb[0] / 255,
        sample.ambientRgb[1] / 255,
        sample.ambientRgb[2] / 255,
      ];
      rec.el.style.setProperty('--glg-ambient-rgb', sample.ambientRgb.join(', '));
      rec.el.style.setProperty('--glg-ambient-border', sample.borderHex);

      if (rec.lockedTone) {
        rec.tone = rec.lockedTone;
        rec.el.setAttribute('data-glg-tone', rec.lockedTone);
      } else if (adaptive) {
        rec.tone = sample.tone;
        rec.el.setAttribute('data-glg-tone', sample.tone);
      } else {
        rec.el.removeAttribute('data-glg-tone');
        rec.tone = isDark ? 'dark' : 'light';
      }
      return;
    }

    rec.ambientRgb = isDark ? [0.1, 0.13, 0.18] : [0.95, 0.97, 1.0];
    if (rec.lockedTone) {
      rec.tone = rec.lockedTone;
      rec.el.setAttribute('data-glg-tone', rec.lockedTone);
    } else {
      rec.el.removeAttribute('data-glg-tone');
      rec.tone = isDark ? 'dark' : 'light';
    }
  }

  refreshAllSamples() {
    for (const rec of this.surfaces.values()) {
      this.sampleSurface(rec);
    }
  }

  getSurfaceForElement(el) {
    return el ? this.elToSurface.get(el) || null : null;
  }

  registerSurface(el, opts = {}) {
    if (!el) {
      return {
        id: uid('glg-noop'),
        update() {},
        setPair() {},
        setStretch() {},
        pulse() {},
        setTone() {},
        destroy() {},
      };
    }

    this.ensureInitialized();

    // Reuse existing registration if called twice on same element
    const existing = this.elToSurface.get(el);
    if (existing) {
      existing.handle.update(opts);
      return existing.handle;
    }

    const id = uid('glg-surf');
    const variant = inferVariant(el, opts.variant);
    const rec = {
      id,
      el,
      variant,
      opts: { ...opts },
      lockedTone: opts.tone === 'light' || opts.tone === 'dark' ? opts.tone : null,
      tone: opts.tone === 'dark' ? 'dark' : 'light',
      ambientRgb: [0.95, 0.97, 1.0],
      stretchX: 0,
      stretchY: 0,
      stretchTargetX: 0,
      stretchTargetY: 0,
      pointerMix: 0,
      pointerMixTarget: 0,
      pulseActive: false,
      pulseStart: 0,
      pulseDuration: 560,
      pulseX: 0,
      pulseY: 0,
      lastRect: null,
      cachedStyle: null,
      svgCleanup: null,
      directPairCleanup: null,
      ro: null,
      handle: null,
    };

    this.surfaces.set(id, rec);
    this.elToSurface.set(el, rec);

    if (isBrowser) {
      if (!el.getAttribute('data-glg-surface') || opts.variant) {
        el.setAttribute('data-glg-surface', variant);
      }
      this.applySurfaceDomMode(rec);
      if (getOpticalTier() === 'webgl2') {
        const hadCapture = Boolean(this.snapshotter && this.snapshotter.version > 0);
        this.ensureSnapshotter();
        if (hadCapture) this.snapshotter.invalidate(false);
      }
      this.sampleSurface(rec);

      if (typeof ResizeObserver !== 'undefined') {
        rec.ro = new ResizeObserver(() => {
          rec.cachedStyle = null;
          if (getOpticalTier() === 'webgl2') this.requestRender('surface-resize');
        });
        rec.ro.observe(el);
      }
    }

    const handle = {
      id,
      update: (nextOpts) => {
        rec.cachedStyle = null;
        if (nextOpts && Object.keys(nextOpts).length > 0) {
          Object.assign(rec.opts, nextOpts);
          if (nextOpts.variant) {
            rec.variant = inferVariant(el, nextOpts.variant);
            if (isBrowser) el.setAttribute('data-glg-surface', rec.variant);
          }
          if (nextOpts.tone === 'light' || nextOpts.tone === 'dark') {
            rec.lockedTone = nextOpts.tone;
          } else if (nextOpts.tone === 'auto') {
            rec.lockedTone = null;
          }
          this.applySurfaceDomMode(rec);
          this.sampleSurface(rec);
        }
        this.requestRender('surface-update');
      },
      setPair: (other, pairOpts = {}) => {
        if (rec.directPairCleanup) {
          rec.directPairCleanup();
          rec.directPairCleanup = null;
        }
        if (other) {
          rec.directPairCleanup = this.linkPair(el, other, pairOpts);
        }
      },
      setStretch: (sx = 0, sy = 0) => {
        rec.stretchTargetX = Math.max(-0.22, Math.min(0.22, Number(sx) || 0));
        rec.stretchTargetY = Math.max(-0.22, Math.min(0.22, Number(sy) || 0));
        this.requestRender('stretch');
      },
      pulse: (xOrOpts, maybeY) => {
        if (prefersReducedMotion()) return;
        const rect = isBrowser ? el.getBoundingClientRect() : { left: 0, top: 0, width: 80, height: 40 };
        let px = rect.left + rect.width * 0.5;
        let py = rect.top + rect.height * 0.5;
        if (typeof xOrOpts === 'number' && typeof maybeY === 'number') {
          px = xOrOpts;
          py = maybeY;
        } else if (xOrOpts && typeof xOrOpts === 'object') {
          if (typeof xOrOpts.clientX === 'number') px = xOrOpts.clientX;
          if (typeof xOrOpts.clientY === 'number') py = xOrOpts.clientY;
          if (typeof xOrOpts.x === 'number') px = xOrOpts.x;
          if (typeof xOrOpts.y === 'number') py = xOrOpts.y;
          if (typeof xOrOpts.duration === 'number') rec.pulseDuration = xOrOpts.duration;
        }
        rec.pulseX = px;
        rec.pulseY = py;
        rec.pulseStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
        rec.pulseActive = true;
        this.requestRender('pulse');
      },
      setTone: (tone) => {
        if (tone === 'light' || tone === 'dark') {
          rec.lockedTone = tone;
          rec.tone = tone;
          if (isBrowser) el.setAttribute('data-glg-tone', tone);
        } else {
          rec.lockedTone = null;
          this.sampleSurface(rec);
        }
        this.requestRender('tone');
      },
      destroy: () => {
        if (!this.surfaces.has(id)) return;
        rec.directPairCleanup?.();
        rec.svgCleanup?.();
        rec.ro?.disconnect();

        // Remove any pairs referencing this surface
        for (const [pkey, p] of this.pairs.entries()) {
          if (p.idA === id || p.idB === id) {
            this.pairs.delete(pkey);
          }
        }

        if (isBrowser) {
          el.removeAttribute('data-glg-webgl-active');
          el.removeAttribute('data-glg-static-lift');
          el.removeAttribute('data-glg-z-lift');
        }
        this.surfaces.delete(id);
        this.elToSurface.delete(el);
        this.requestRender('surface-destroy');
      },
    };

    rec.handle = handle;
    this.requestRender('register');
    return handle;
  }

  resolveSurfaceId(target, ownedHandles) {
    if (!target) return null;
    if (typeof target === 'string') return this.surfaces.has(target) ? target : null;
    if (typeof target === 'object' && typeof target.id === 'string' && this.surfaces.has(target.id)) {
      return target.id;
    }
    if (isBrowser && target instanceof Element) {
      const existing = this.elToSurface.get(target);
      if (existing) return existing.id;
      const handle = this.registerSurface(target, { variant: inferVariant(target) });
      ownedHandles.push(handle);
      return handle.id;
    }
    return null;
  }

  linkPair(targetA, targetB, opts = {}) {
    this.ensureInitialized();
    const ownedHandles = [];
    const idA = this.resolveSurfaceId(targetA, ownedHandles);
    const idB = this.resolveSurfaceId(targetB, ownedHandles);
    if (!idA || !idB || idA === idB) {
      ownedHandles.forEach((h) => h.destroy());
      return () => {};
    }

    const pairKey = idA < idB ? `${idA}::${idB}` : `${idB}::${idA}`;
    this.pairs.set(pairKey, {
      idA,
      idB,
      k: opts.k ?? 22,
      strength: opts.strength ?? 1.0,
      maxDistance: opts.maxDistance ?? 56,
    });
    this.requestRender('link-pair');

    let unlinked = false;
    return () => {
      if (unlinked) return;
      unlinked = true;
      this.pairs.delete(pairKey);
      ownedHandles.forEach((h) => h.destroy());
      this.requestRender('unlink-pair');
    };
  }

  setConfig(partial = {}) {
    Object.assign(this.config, partial);
    if ('adaptiveTone' in partial) {
      this.refreshAllSamples();
    }
    if (this.surfaces.size > 0) {
      this.requestRender('config');
    }
    return this.getConfig();
  }

  getConfig() {
    return { ...this.config };
  }

  getStats() {
    return {
      tier: getOpticalTier(),
      requestedTier: getRequestedOpticalTier(),
      webglSupported: supportsWebGL2(),
      contextCount: this.contextCount,
      surfaceCount: this.surfaces.size,
      visibleCount: this.lastVisibleCount,
      pairCount: this.pairs.size,
      isIdle: this.rafId === null,
      rafActive: this.rafId !== null,
      framesRendered: this.framesRendered,
      backdropVersion: this.snapshotter ? this.snapshotter.version : 0,
      config: this.getConfig(),
    };
  }

  stopRaf() {
    if (this.rafId !== null && isBrowser) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.lastTickTime = 0;
  }

  requestRender() {
    if (!isBrowser || this.contextLost || this.isDestroying) return;
    if (getOpticalTier() !== 'webgl2' || prefersReducedTransparency()) return;
    if (document.hidden) {
      this.dirty = true;
      return;
    }
    if (!this.webglReady && !this.ensureWebGLContext()) return;

    this.dirty = true;
    if (this.rafId === null) {
      this.rafId = window.requestAnimationFrame((now) => this.tick(now));
    }
  }

  uploadBackdropIfNeeded() {
    if (!this.gl || !this.backdropTex) return;
    const snapshotter = this.ensureSnapshotter();
    if (!snapshotter) return;
    const source = snapshotter.getTextureSource();
    if (!source || snapshotter.version === this.uploadedBackdropVersion) return;
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.backdropTex);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      this.uploadedBackdropVersion = snapshotter.version;
    } catch {
      // Ignore cross-origin tainted texture upload gracefully
    }
  }

  tick(now) {
    // Strictly clear rafId first — guarantees 0% idle RAF when settled!
    this.rafId = null;
    if (!this.webglReady || this.contextLost || !this.gl || getOpticalTier() !== 'webgl2') {
      this.lastTickTime = 0;
      return;
    }
    if (document.hidden) {
      this.dirty = true;
      this.lastTickTime = 0;
      return;
    }

    const dt =
      this.lastTickTime > 0
        ? Math.min(0.25, Math.max(0.004, (now - this.lastTickTime) / 1000))
        : 1 / 60;
    this.lastTickTime = now;
    // Frame-rate-independent exponential damping (~220ms settle at both 60fps and low-FPS GPUs)
    const stretchLerp = 1 - Math.exp(-dt * 20);
    const pointerLerp = 1 - Math.exp(-dt * 16);

    const gl = this.gl;
    this.resizeCanvas();
    this.uploadBackdropIfNeeded();

    const vw = Math.max(1, window.innerWidth || 1280);
    const vh = Math.max(1, window.innerHeight || 720);

    let keepAwake = false;
    const visible = [];
    const idToSlot = new Map();
    const maxCount = Math.min(MAX_SURFACES, this.config.maxSurfaces || MAX_SURFACES);

    for (const rec of this.surfaces.values()) {
      if (visible.length >= maxCount) break;
      if (!rec.el || !rec.el.isConnected) continue;
      if (rec.el.getAttribute('data-glg-webgl-active') !== 'true') continue;
      if (rec.el.style.opacity === '0' || rec.el.style.display === 'none') {
        rec.lastRect = null;
        continue;
      }

      const rect = rec.el.getBoundingClientRect();
      rec.lastRect = rect;

      // Offscreen viewport & hidden-ancestor culling (display:none returns 0x0)
      if (
        rect.width < 1 ||
        rect.height < 1 ||
        rect.bottom < -36 ||
        rect.top > vh + 36 ||
        rect.right < -36 ||
        rect.left > vw + 36
      ) {
        continue;
      }

      const style = this.readSurfaceStyle(rec);
      if (style.hidden) continue;

      // Frame-rate-independent smooth damped interpolation for stretch & pointer specular mix
      const dsx = rec.stretchTargetX - rec.stretchX;
      const dsy = rec.stretchTargetY - rec.stretchY;
      if (Math.abs(dsx) > 0.0015 || Math.abs(dsy) > 0.0015) {
        rec.stretchX += dsx * stretchLerp;
        rec.stretchY += dsy * stretchLerp;
        keepAwake = true;
      } else {
        rec.stretchX = rec.stretchTargetX;
        rec.stretchY = rec.stretchTargetY;
      }

      const dpm = rec.pointerMixTarget - rec.pointerMix;
      if (Math.abs(dpm) > 0.008) {
        rec.pointerMix += dpm * pointerLerp;
        keepAwake = true;
      } else {
        rec.pointerMix = rec.pointerMixTarget;
      }

      // Press refractive pulse progression
      let pulseProgress = 0;
      if (rec.pulseActive) {
        pulseProgress = (now - rec.pulseStart) / rec.pulseDuration;
        if (pulseProgress >= 1) {
          rec.pulseActive = false;
          pulseProgress = 0;
        } else {
          keepAwake = true;
        }
      }

      const slot = visible.length;
      idToSlot.set(rec.id, slot);
      visible.push({ rec, rect, style, pulseProgress });
    }

    this.lastVisibleCount = visible.length;

    gl.disable(gl.SCISSOR_TEST);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (visible.length === 0) {
      this.dirty = false;
      this.lastTickTime = 0;
      this.framesRendered += 1;
      return;
    }

    // Pack visible surfaces into std140 UBO buffer & collect padded scissor rects
    const buf = this.uboData;
    const offRect = 0;
    const offParams = MAX_SURFACES * 4;
    const offTint = MAX_SURFACES * 8;
    const offAmbient = MAX_SURFACES * 12;
    const offInteract = MAX_SURFACES * 16;
    const offPulse = MAX_SURFACES * 20;
    const offPairs = MAX_SURFACES * 24;
    const scissorRects = [];

    for (let i = 0; i < visible.length; i += 1) {
      const { rec, rect, style, pulseProgress } = visible[i];
      const preset = VARIANT_PRESETS[rec.variant] || VARIANT_PRESETS.clear;
      const isDark = rec.tone === 'dark';
      const base = i * 4;

      const halfW = rect.width * 0.5;
      const halfH = rect.height * 0.5;
      const cx = rect.left + halfW;
      const cy = rect.top + halfH;
      const radius = Number.isFinite(rec.opts.borderRadius)
        ? rec.opts.borderRadius
        : Number.isFinite(style.cssRadius)
          ? style.cssRadius
          : Math.min(halfW, halfH);

      buf[offRect + base] = cx;
      buf[offRect + base + 1] = cy;
      buf[offRect + base + 2] = halfW;
      buf[offRect + base + 3] = halfH;

      buf[offParams + base] = Math.min(radius, Math.min(halfW, halfH));
      buf[offParams + base + 1] = rec.opts.refract ?? preset.refract;
      buf[offParams + base + 2] = rec.opts.dispersion ?? preset.dispersion;
      buf[offParams + base + 3] = rec.opts.blur ?? preset.blur;

      const tint = style.tint;
      buf[offTint + base] = tint[0];
      buf[offTint + base + 1] = tint[1];
      buf[offTint + base + 2] = tint[2];
      buf[offTint + base + 3] = tint[3];

      buf[offAmbient + base] = rec.ambientRgb[0];
      buf[offAmbient + base + 1] = rec.ambientRgb[1];
      buf[offAmbient + base + 2] = rec.ambientRgb[2];
      buf[offAmbient + base + 3] = isDark ? 1.0 : 0.0;

      buf[offInteract + base] = rec.stretchX;
      buf[offInteract + base + 1] = rec.stretchY;
      buf[offInteract + base + 2] = pulseProgress;
      buf[offInteract + base + 3] = rec.pointerMix;

      const elevation = rec.opts.elevation ?? preset.elevation;
      buf[offPulse + base] = rec.pulseX;
      buf[offPulse + base + 1] = rec.pulseY;
      buf[offPulse + base + 2] = elevation;
      buf[offPulse + base + 3] = rec.variant === 'tinted' ? 1.0 : 0.0;

      const padX = halfW * (1 + Math.max(0, rec.stretchX)) + 28;
      const padY = halfH * (1 + Math.max(0, rec.stretchY)) + 28;
      scissorRects.push({ x0: cx - padX, y0: cy - padY, x1: cx + padX, y1: cy + padY });
    }

    // Pack active visible pairs for SDF smooth-min (smin) liquid bridging
    let pairCount = 0;
    for (const pair of this.pairs.values()) {
      if (pairCount >= MAX_PAIRS) break;
      const slotA = idToSlot.get(pair.idA);
      const slotB = idToSlot.get(pair.idB);
      if (slotA === undefined || slotB === undefined) continue;

      const rA = visible[slotA].rect;
      const rB = visible[slotB].rect;
      const gapX = Math.max(0, Math.max(rA.left - rB.right, rB.left - rA.right));
      const gapY = Math.max(0, Math.max(rA.top - rB.bottom, rB.top - rA.bottom));
      const edgeGap = Math.hypot(gapX, gapY);
      const maxD = Math.max(8, pair.maxDistance || 56);
      if (edgeGap > maxD) continue;

      const proximity = 1 - edgeGap / maxD;
      const bridgeAlpha = Math.max(0, Math.min(1, proximity * proximity * (3 - 2 * proximity))) * pair.strength;
      if (bridgeAlpha < 0.02) continue;

      const pbase = offPairs + pairCount * 4;
      buf[pbase] = slotA;
      buf[pbase + 1] = slotB;
      buf[pbase + 2] = pair.k;
      buf[pbase + 3] = bridgeAlpha;
      pairCount += 1;

      const pairPad = pair.k * bridgeAlpha + 28;
      scissorRects.push({
        x0: Math.min(rA.left, rB.left) - pairPad,
        y0: Math.min(rA.top, rB.top) - pairPad,
        x1: Math.max(rA.right, rB.right) + pairPad,
        y1: Math.max(rA.bottom, rB.bottom) + pairPad,
      });
    }

    gl.useProgram(this.program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo);
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, buf);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.backdropTex);
    gl.uniform1i(this.uniforms.uBackdrop, 0);

    const overscanY = this.snapshotter ? this.snapshotter.overscanY : 160;
    const bdW = this.snapshotter ? this.snapshotter.width : vw;
    const bdH = (this.snapshotter ? this.snapshotter.height : vh) + overscanY * 2;
    const scrollDx = (window.scrollX || 0) - (this.snapshotter ? this.snapshotter.capturedScrollX : 0);
    const scrollDy = (window.scrollY || 0) - (this.snapshotter ? this.snapshotter.capturedScrollY : 0);

    gl.uniform2f(this.uniforms.uViewport, vw, vh);
    gl.uniform2f(this.uniforms.uBackdropSize, bdW, bdH);
    gl.uniform1f(this.uniforms.uOverscanY, overscanY);
    gl.uniform2f(this.uniforms.uScrollDelta, scrollDx, scrollDy);
    gl.uniform2f(this.uniforms.uPointer, this.pointer.x, this.pointer.y);
    gl.uniform4f(
      this.uniforms.uGlobalOptics,
      this.config.refraction,
      this.config.dispersion,
      this.config.specular,
      this.config.ambientMirror
    );
    gl.uniform4f(
      this.uniforms.uGlobalExtra,
      this.config.blur,
      this.config.ior,
      now * 0.001,
      this.pointer.active ? 1.0 : 0.0
    );
    gl.uniform1i(this.uniforms.uSurfaceCount, visible.length);
    gl.uniform1i(this.uniforms.uPairCount, pairCount);

    // Restrict fragment shading to disjoint padded bounding boxes around visible surfaces.
    const merged = mergeScissorRects(scissorRects);
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const scaleX = cw / vw;
    const scaleY = ch / vh;
    let coveredArea = 0;
    for (let i = 0; i < merged.length; i += 1) {
      const r = merged[i];
      const w = Math.max(0, Math.min(vw, r.x1) - Math.max(0, r.x0));
      const h = Math.max(0, Math.min(vh, r.y1) - Math.max(0, r.y0));
      coveredArea += w * h;
    }

    if (coveredArea > vw * vh * 0.7 || merged.length === 0) {
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else {
      gl.enable(gl.SCISSOR_TEST);
      for (let i = 0; i < merged.length; i += 1) {
        const r = merged[i];
        const sx = Math.max(0, Math.floor(r.x0 * scaleX));
        const ex = Math.min(cw, Math.ceil(r.x1 * scaleX));
        const sy = Math.max(0, Math.floor(ch - r.y1 * scaleY));
        const ey = Math.min(ch, Math.ceil(ch - r.y0 * scaleY));
        if (ex > sx && ey > sy) {
          gl.scissor(sx, sy, ex - sx, ey - sy);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
      }
      gl.disable(gl.SCISSOR_TEST);
    }

    this.dirty = false;
    this.framesRendered += 1;

    // Sleep immediately at 0% idle GPU if no active animation/transition remains!
    if (keepAwake) {
      this.rafId = window.requestAnimationFrame((t) => this.tick(t));
    } else {
      this.lastTickTime = 0;
    }
  }

  destroy() {
    this.isDestroying = true;
    this.stopRaf();
    for (const rec of Array.from(this.surfaces.values())) {
      rec.handle?.destroy();
    }
    this.stopRaf();
    this.pairs.clear();
    if (this.snapshotterUnsub) {
      this.snapshotterUnsub();
      this.snapshotterUnsub = null;
    }
    if (this.snapshotter) {
      this.snapshotter.destroy();
      this.snapshotter = null;
    }
    this.cleanups.forEach((fn) => fn());
    this.cleanups = [];
    if (this.gl && !this.contextLost) {
      if (this.ubo) this.gl.deleteBuffer(this.ubo);
      if (this.backdropTex) this.gl.deleteTexture(this.backdropTex);
      if (this.program) this.gl.deleteProgram(this.program);
      this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    if (this.canvas) {
      this.canvas.width = 0;
      this.canvas.height = 0;
      this.canvas.remove();
    }
    this.canvas = null;
    this.gl = null;
    this.program = null;
    this.ubo = null;
    this.backdropTex = null;
    this.contextCount = 0;
    this.contextLost = false;
    this.webglReady = false;
    this.uploadedBackdropVersion = -1;
    this.dirty = false;
    this.lastVisibleCount = 0;
    this.initialized = false;
    this.isDestroying = false;
  }
}

let singletonEngine = null;

/**
 * Returns the singleton Tier 1 shared WebGL2 Optical Engine.
 */
export function getOpticalEngine() {
  if (!singletonEngine) {
    singletonEngine = new OpticalEngine();
  }
  return singletonEngine;
}

/**
 * Registers a glass DOM element with the shared optical engine.
 * Automatically handles Tier 1 WebGL2 -> Tier 2 SDF SVG -> Tier 3 CSS -> Solid degradation.
 *
 * @param {HTMLElement} el
 * @param {object} [opts]
 * @returns {{ id: string, update: Function, setPair: Function, setStretch: Function, pulse: Function, setTone: Function, destroy: Function }}
 */
export function registerGlassSurface(el, opts = {}) {
  return getOpticalEngine().registerSurface(el, opts);
}

/**
 * Links two glass elements/surfaces so the WebGL2 SDF shader forms a smooth liquid
 * neck/droplet merge (`smin`) whenever they are close or budding apart.
 *
 * @param {HTMLElement | { id: string } | string} elA
 * @param {HTMLElement | { id: string } | string} elB
 * @param {{ k?: number, strength?: number, maxDistance?: number }} [opts]
 * @returns {() => void} unlink function
 */
export function linkGlassPair(elA, elB, opts = {}) {
  return getOpticalEngine().linkPair(elA, elB, opts);
}

/**
 * Updates global optical shader configuration (refraction, dispersion, blur, specular, ambientMirror, ior, adaptiveTone).
 * @param {Partial<{ refraction: number, dispersion: number, blur: number, specular: number, ambientMirror: number, ior: number, adaptiveTone: boolean, maxSurfaces: number }>} partial
 */
export function setOpticalConfig(partial) {
  return getOpticalEngine().setConfig(partial);
}

/**
 * Returns a snapshot of the global optical configuration.
 */
export function getOpticalConfig() {
  return getOpticalEngine().getConfig();
}

/**
 * Returns live diagnostic stats (tier, contextCount, surfaceCount, visibleCount, isIdle, framesRendered, etc.).
 */
export function getEngineStats() {
  return getOpticalEngine().getStats();
}
