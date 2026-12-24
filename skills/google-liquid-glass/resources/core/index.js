/**
 * Google Liquid Glass — Unified Tiered Optical & Fluid Physics Core
 *
 * Zero-dependency ES module barrel exporting:
 *  - Tier 1 Shared WebGL2 SDF Lens Engine (`webgl-engine.js`)
 *  - Live DOM Backdrop Snapshotter (`backdrop-snapshot.js`)
 *  - Tier 2 Dynamic SDF SVG & Tier 3 Calibrated CSS Fallbacks (`svg-sdf-fallback.js`)
 *  - Full Fluid Physics by Default + Springs & Cohesion (`physics.js`)
 *  - Perceptual M3 Dynamic Color Seed Generator (`dynamic-color.js`)
 *  - Shared Zero-Dependency ARIA & Focus Core (`a11y.js`)
 *  - Declarative Auto-Initializer (`initGoogleLiquidGlass`)
 */

export {
  prefersReducedMotion,
  prefersReducedTransparency,
  onPreferenceChange,
  createFocusTrap,
  attachRovingTabindex,
  attachDismissable,
  announce,
  uid,
} from './a11y.js';

export {
  GOOGLE_SEED_PRESETS,
  generateM3Palette,
  applyDynamicSeed,
  contrastRatio,
  relativeLuminance,
  hexToRgb,
  rgbToHex,
} from './dynamic-color.js';

export {
  createBackdropSnapshotter,
  getBackdropSnapshotter,
  invalidateBackdrop,
  sampleElementBackdrop,
} from './backdrop-snapshot.js';

export {
  detectOpticalTier,
  setOpticalTier,
  getOpticalTier,
  getRequestedOpticalTier,
  onOpticalTierChange,
  applySvgSdfFilter,
  bakeSdfDisplacementPng,
  supportsBackdropUrlFilter,
  supportsWebGL2,
} from './svg-sdf-fallback.js';

export {
  getOpticalEngine,
  registerGlassSurface,
  linkGlassPair,
  setOpticalConfig,
  getOpticalConfig,
  getEngineStats,
} from './webgl-engine.js';

export {
  SPRING_PRESETS,
  createSpring,
  setMotionPreset,
  getMotionPreset,
  onMotionPresetChange,
  attachFluidPhysics,
  attachCohesionGroup,
  triggerShake,
  triggerPageLean,
  attachGlassRipple,
  attachSpecularRim,
  attachTravellingLens,
} from './physics.js';

import { applyDynamicSeed } from './dynamic-color.js';
import { invalidateBackdrop } from './backdrop-snapshot.js';
import { setOpticalTier } from './svg-sdf-fallback.js';
import { getOpticalEngine, registerGlassSurface, setOpticalConfig } from './webgl-engine.js';
import {
  attachCohesionGroup,
  attachFluidPhysics,
  attachGlassRipple,
  attachSpecularRim,
  attachTravellingLens,
  setMotionPreset,
} from './physics.js';

const AUTO_SURFACE_SELECTOR = [
  '[data-glg-surface]',
  '[data-glg-refract]',
  '.glg-glass-clear',
  '.glg-glass-tinted',
  '.glg-glass-card',
  '.glg-glass-overlay',
  '.glg-glass-bar',
  '.glg-btn-glass',
  '.glg-fab',
].join(',');

/**
 * Auto-initializes the Google Liquid Glass optical engine, motion preset, optional dynamic
 * color seed, and all declarative interactive primitives under `root`.
 *
 * Returns an idempotent teardown function safe for SPA unmounts and React StrictMode.
 *
 * @param {Document | HTMLElement} [root=document]
 * @param {{
 *   tier?: 'auto' | 'webgl2' | 'svg' | 'css',
 *   preset?: 'fluid' | 'calibrated' | 'quick',
 *   seed?: string,
 *   optics?: Record<string, any>,
 *   powerPreference?: 'low-power' | 'default' | 'high-performance',
 *   pointerWakePad?: number,
 *   destroyEngineOnCleanup?: boolean,
 *   registerSurfaces?: boolean,
 *   fluidControls?: boolean,
 * }} [opts]
 * @returns {() => void} cleanup function
 */
export function initGoogleLiquidGlass(
  root = typeof document !== 'undefined' ? document : null,
  opts = {}
) {
  const cleanups = [];

  const opticalPartial = {};
  if (opts.optics && typeof opts.optics === 'object') {
    Object.assign(opticalPartial, opts.optics);
  }
  if (opts.powerPreference !== undefined) {
    opticalPartial.powerPreference = opts.powerPreference;
  }
  if (opts.pointerWakePad !== undefined) {
    opticalPartial.pointerWakePad = opts.pointerWakePad;
  }
  if (Object.keys(opticalPartial).length > 0) {
    setOpticalConfig(opticalPartial);
  }

  setOpticalTier(opts.tier || 'auto');
  setMotionPreset(opts.preset || 'fluid');

  if (opts.seed) {
    const seedRes = applyDynamicSeed(opts.seed);
    cleanups.push(seedRes.cleanup);
  }

  if (opts.destroyEngineOnCleanup) {
    cleanups.push(() => getOpticalEngine().destroy());
  }

  if (!root || typeof root.querySelectorAll !== 'function') {
    return () => {
      cleanups.forEach((fn) => fn());
    };
  }

  const registeredEls = new Set();
  const fluidBoundEls = new Set();

  // 1. Register declarative glass surfaces (guarding against nested glass-on-glass)
  if (opts.registerSurfaces !== false) {
    const candidates = Array.from(root.querySelectorAll(AUTO_SURFACE_SELECTOR));
    for (const el of candidates) {
      if (el.getAttribute('data-glg-surface') === 'off') continue;

      let nestedInGlass = false;
      if (!el.hasAttribute('data-glg-allow-nested')) {
        let parent = el.parentElement;
        while (parent) {
          if (registeredEls.has(parent)) {
            nestedInGlass = true;
            break;
          }
          parent = parent.parentElement;
        }
      }
      if (nestedInGlass) continue;

      registeredEls.add(el);
      const handle = registerGlassSurface(el, {
        refractMode: el.getAttribute('data-glg-refract') || undefined,
      });
      cleanups.push(() => handle.destroy());
    }
  }

  // 2. Attach full fluid physics to opted-in or glass control elements
  const fluidSelector =
    opts.fluidControls !== false
      ? '[data-glg-fluid]:not([data-glg-fluid="false"]), .glg-btn-glass:not([data-glg-fluid="false"]), .glg-fab:not([data-glg-fluid="false"])'
      : '[data-glg-fluid]:not([data-glg-fluid="false"])';

  root.querySelectorAll(fluidSelector).forEach((el) => {
    fluidBoundEls.add(el);
    cleanups.push(attachFluidPhysics(el));
  });

  // 3. Attach < 6px neighbor cohesion melting groups
  root.querySelectorAll('[data-glg-cohesion]').forEach((el) => {
    cleanups.push(attachCohesionGroup(el));
  });

  // 4. Attach refractive ripples (avoid duplicating when fluid physics already attached ripple)
  root.querySelectorAll('[data-glg-ripple]').forEach((el) => {
    if (fluidBoundEls.has(el)) return;
    cleanups.push(attachGlassRipple(el));
  });

  // 5. Attach travelling glass lens tabs
  root.querySelectorAll('[data-glg-tabs]').forEach((el) => {
    cleanups.push(attachTravellingLens(el));
  });

  // 6. Attach cursor specular rim highlights
  root.querySelectorAll('[data-glg-specular]').forEach((el) => {
    if (fluidBoundEls.has(el)) return;
    cleanups.push(attachSpecularRim(el));
  });

  // Trigger an initial backdrop snapshot once surfaces are registered
  if (registeredEls.size > 0) {
    invalidateBackdrop(false);
  }

  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    for (let i = cleanups.length - 1; i >= 0; i -= 1) {
      try {
        cleanups[i]();
      } catch {
        // Isolate teardown errors
      }
    }
  };
}
