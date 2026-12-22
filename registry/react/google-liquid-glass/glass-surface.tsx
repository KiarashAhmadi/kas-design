'use client';

/**
 * Google Liquid Glass — Polymorphic GlassSurface Primitive & Cohesion Group
 *
 * Registers optical surfaces directly with the shared zero-dep WebGL2 / SDF SVG /
 * CSS core engine (`registerGlassSurface`), wires full fluid spring physics
 * (`attachFluidPhysics`), and enables `< 6px` smooth-min (`smin`) liquid droplet
 * melting via `GlassCohesionGroup` (`attachCohesionGroup`).
 */

import * as React from 'react';
import {
  attachCohesionGroup,
  attachFluidPhysics,
  attachGlassRipple,
  attachSpecularRim,
  registerGlassSurface,
} from '@/lib/google-liquid-glass/core/index.js';
import {
  cn,
  mergeRefs,
  type GlassSurfaceHandle,
  type GlassSurfaceVariant,
} from './provider';

// ============================================================================
// Contexts (Cohesion Group + Anti-Glass-on-Glass Guard)
// ============================================================================

interface CohesionGroupContextValue {
  groupName?: string;
  refresh: () => void;
}

const CohesionGroupContext = React.createContext<CohesionGroupContextValue | null>(null);
const InsideGlassSurfaceContext = React.createContext<boolean>(false);

const VARIANT_CLASS_MAP: Record<GlassSurfaceVariant, string> = {
  clear: 'glg-glass-clear',
  tinted: 'glg-glass-tinted',
  card: 'glg-glass-card',
  overlay: 'glg-glass-overlay',
  bar: 'glg-glass-bar',
  lens: 'glg-tabs-lens',
};

// ============================================================================
// GlassSurface
// ============================================================================

export interface FluidPhysicsOptions {
  pull?: boolean;
  swell?: boolean;
  press?: boolean;
  morphRadius?: boolean;
  ripple?: boolean;
  strength?: number;
}

export type GlassSurfaceOwnProps<E extends React.ElementType = 'div'> = {
  /** Polymorphic tag or component. Defaults to `'div'`. */
  as?: E;
  /** Optical glass material tier. Defaults to `'clear'`. */
  variant?: GlassSurfaceVariant;
  /** Attach full fluid spring physics (hover swell wobble, pointer pull, press bloom). */
  fluid?: boolean;
  /** Fine-grained tuning forwarded to `attachFluidPhysics`. */
  fluidOptions?: FluidPhysicsOptions;
  /** Attach pointer-origin refractive glass ripple when `fluid` is disabled. */
  ripple?: boolean;
  /** Attach cursor-aimed specular rim highlight when `fluid` is disabled. */
  specular?: boolean;
  /** Mark this element as a participant in a parent `<GlassCohesionGroup>` (`< 6px` liquid melt). */
  cohesionItem?: boolean;
  /** Optional named cohesion group key matching `<GlassCohesionGroup name="...">`. */
  cohesionGroup?: string;
  /** Override per-surface Snell refraction multiplier. */
  refract?: number;
  /** Override per-surface rim-only chromatic dispersion intensity. */
  dispersion?: number;
  /** Override per-surface frost blur radius in px. */
  blur?: number;
  /** Override per-surface shadow elevation in px. */
  elevation?: number;
  /** Override SDF corner radius in px (auto-read from computed CSS border-radius by default). */
  borderRadius?: number;
  /** Optional custom tint CSS color or normalized RGBA tuple `[r, g, b, a]`. */
  tint?: string | [number, number, number, number];
  /** Adaptive or locked foreground contrast tone (`'auto' | 'light' | 'dark'`). */
  tone?: 'auto' | 'light' | 'dark';
  /** Enable/disable automatic backdrop luminance text tone adaptation. */
  adaptiveTone?: boolean;
  /** Force CSS-only rendering (skips WebGL2 canvas registration for this surface). */
  cssOnly?: boolean;
  /** Tier 2 SVG bevel profile (`'convex' | 'radial' | 'lip'`). */
  refractMode?: 'convex' | 'radial' | 'lip';
  /** Explicitly opt-in to nested glass registration (by default nested glass-on-glass is prevented). */
  allowNested?: boolean;
  /** Imperative access to the registered core surface handle (`pulse`, `setStretch`, `setTone`, `update`). */
  surfaceRef?: React.RefObject<GlassSurfaceHandle | null>;
  /** React 19 ref-as-prop forwarded to the rendered host element. */
  ref?: React.Ref<HTMLElement>;
  className?: string;
  children?: React.ReactNode;
};

export type GlassSurfaceProps<E extends React.ElementType = 'div'> = GlassSurfaceOwnProps<E> &
  Omit<React.ComponentPropsWithoutRef<E>, keyof GlassSurfaceOwnProps<E>>;

export function GlassSurface<E extends React.ElementType = 'div'>({
  as,
  variant = 'clear',
  fluid = false,
  fluidOptions,
  ripple = false,
  specular = false,
  cohesionItem = false,
  cohesionGroup,
  refract,
  dispersion,
  blur,
  elevation,
  borderRadius,
  tint,
  tone,
  adaptiveTone,
  cssOnly = false,
  refractMode,
  allowNested = false,
  surfaceRef,
  ref,
  className,
  children,
  ...rest
}: GlassSurfaceProps<E>) {
  const Component = (as ?? 'div') as React.ElementType;
  const hostRef = React.useRef<HTMLElement | null>(null);
  const handleRef = React.useRef<GlassSurfaceHandle | null>(null);

  const insideGlass = React.useContext(InsideGlassSurfaceContext);
  const cohesionCtx = React.useContext(CohesionGroupContext);

  const isCohesionParticipant = Boolean(cohesionItem || cohesionGroup);
  const shouldSkipNestedGlass = insideGlass && !allowNested && variant !== 'lens';

  // Build stable optical options object
  const tintKey = Array.isArray(tint) ? tint.join(',') : (tint ?? '');
  const opticalOpts = React.useMemo(() => {
    const opts: Record<string, unknown> = { variant };
    if (refract !== undefined) opts.refract = refract;
    if (dispersion !== undefined) opts.dispersion = dispersion;
    if (blur !== undefined) opts.blur = blur;
    if (elevation !== undefined) opts.elevation = elevation;
    if (borderRadius !== undefined) opts.borderRadius = borderRadius;
    if (tint !== undefined) opts.tint = tint;
    if (tone !== undefined) opts.tone = tone;
    if (adaptiveTone !== undefined) opts.adaptiveTone = adaptiveTone;
    if (cssOnly) opts.cssOnly = true;
    if (refractMode) opts.refractMode = refractMode;
    return opts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    variant,
    refract,
    dispersion,
    blur,
    elevation,
    borderRadius,
    tintKey,
    tone,
    adaptiveTone,
    cssOnly,
    refractMode,
  ]);

  // Register / destroy glass surface cleanly (StrictMode double-mount safe)
  React.useEffect(() => {
    const el = hostRef.current;
    if (!el || shouldSkipNestedGlass) return;

    const handle = registerGlassSurface(el, opticalOpts) as GlassSurfaceHandle;
    handleRef.current = handle;
    if (surfaceRef) surfaceRef.current = handle;

    if (isCohesionParticipant) {
      cohesionCtx?.refresh();
    }

    return () => {
      handle.destroy();
      handleRef.current = null;
      if (surfaceRef && surfaceRef.current === handle) {
        surfaceRef.current = null;
      }
      if (isCohesionParticipant) {
        cohesionCtx?.refresh();
      }
    };
    // Register once per mount/nesting change; live prop updates handled in effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldSkipNestedGlass, isCohesionParticipant, cohesionGroup]);

  // Update optical parameters without tearing down the registered surface
  React.useEffect(() => {
    if (!handleRef.current) return;
    handleRef.current.update(opticalOpts);
  }, [opticalOpts]);

  // Attach fluid physics / ripple / specular rim with StrictMode teardown
  const fluidPull = fluidOptions?.pull;
  const fluidSwell = fluidOptions?.swell;
  const fluidPress = fluidOptions?.press;
  const fluidMorphRadius = fluidOptions?.morphRadius;
  const fluidRipple = fluidOptions?.ripple;
  const fluidStrength = fluidOptions?.strength;

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const cleanups: Array<() => void> = [];

    if (fluid) {
      cleanups.push(
        attachFluidPhysics(el, {
          pull: fluidPull,
          swell: fluidSwell,
          press: fluidPress,
          morphRadius: fluidMorphRadius,
          ripple: fluidRipple,
          strength: fluidStrength,
          surfaceHandle: handleRef.current ?? undefined,
        })
      );
    } else {
      if (ripple) cleanups.push(attachGlassRipple(el));
      if (specular) cleanups.push(attachSpecularRim(el));
    }

    return () => {
      for (const fn of cleanups) fn();
    };
  }, [
    fluid,
    fluidPull,
    fluidSwell,
    fluidPress,
    fluidMorphRadius,
    fluidRipple,
    fluidStrength,
    ripple,
    specular,
  ]);

  const resolvedClassName = cn(
    shouldSkipNestedGlass ? 'glg-tonal-card glg-tonal-card-low' : VARIANT_CLASS_MAP[variant],
    className
  );

  const dataAttrs: Record<string, string | undefined> = {
    'data-glg-surface': shouldSkipNestedGlass ? 'off' : variant,
    'data-glg-refract': refractMode,
    'data-glg-allow-nested': allowNested ? 'true' : undefined,
    'data-glg-fluid': fluid ? 'true' : undefined,
    'data-glg-ripple': ripple || (fluid && fluidRipple !== false) ? '' : undefined,
    'data-glg-specular': specular || fluid ? '' : undefined,
    'data-glg-cohesion-item': isCohesionParticipant ? '' : undefined,
    'data-glg-cohesion-group': cohesionGroup ?? cohesionCtx?.groupName,
  };

  return (
    <InsideGlassSurfaceContext.Provider value={true}>
      <Component
        ref={mergeRefs(hostRef, ref)}
        className={resolvedClassName}
        {...dataAttrs}
        {...rest}
      >
        {children}
      </Component>
    </InsideGlassSurfaceContext.Provider>
  );
}

// ============================================================================
// GlassCohesionGroup
// ============================================================================

export type GlassCohesionGroupOwnProps<E extends React.ElementType = 'div'> = {
  /** Polymorphic container tag. Defaults to `'div'`. */
  as?: E;
  /** Optional cohesion group name matching child `<GlassSurface cohesionGroup="..." />`. */
  name?: string;
  /** Custom CSS selector for participating items (default `[data-glg-cohesion-item]`). */
  selector?: string;
  /** Maximum edge gap in px that triggers SDF smooth-min liquid melting. Default `6`. */
  gapThreshold?: number;
  /** Smooth-min (`smin`) liquid neck radius in px. Default `22`. */
  k?: number;
  /** Maximum bridge distance in px for smooth fade-out. Default `32`. */
  maxDistance?: number;
  /** Enable subtle elastic attraction toward hovered neighboring items. Default `true`. */
  elasticAttract?: boolean;
  /** React 19 ref-as-prop forwarded to the container element. */
  ref?: React.Ref<HTMLElement>;
  className?: string;
  children?: React.ReactNode;
};

export type GlassCohesionGroupProps<E extends React.ElementType = 'div'> =
  GlassCohesionGroupOwnProps<E> &
    Omit<React.ComponentPropsWithoutRef<E>, keyof GlassCohesionGroupOwnProps<E>>;

/**
 * Container wiring `< 6px` optical SDF smooth-min (`smin`) liquid melting and
 * elastic attraction between neighboring glass items via `attachCohesionGroup`.
 */
export function GlassCohesionGroup<E extends React.ElementType = 'div'>({
  as,
  name,
  selector,
  gapThreshold = 6,
  k = 22,
  maxDistance = 32,
  elasticAttract = true,
  ref,
  className,
  children,
  ...rest
}: GlassCohesionGroupProps<E>) {
  const Component = (as ?? 'div') as React.ElementType;
  const containerRef = React.useRef<HTMLElement | null>(null);
  const cleanupRef = React.useRef<((() => void) & { refresh?: () => void }) | null>(null);

  const effectiveSelector =
    selector ??
    (name ? `[data-glg-cohesion-group="${name}"]` : '[data-glg-cohesion-item]');

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const cleanup = attachCohesionGroup(el, {
      selector: effectiveSelector,
      gapThreshold,
      k,
      maxDistance,
      elasticAttract,
    }) as (() => void) & { refresh?: () => void };

    cleanupRef.current = cleanup;

    return () => {
      cleanup();
      if (cleanupRef.current === cleanup) {
        cleanupRef.current = null;
      }
    };
  }, [effectiveSelector, gapThreshold, k, maxDistance, elasticAttract]);

  const refresh = React.useCallback(() => {
    cleanupRef.current?.refresh?.();
  }, []);

  const ctxValue = React.useMemo<CohesionGroupContextValue>(
    () => ({ groupName: name, refresh }),
    [name, refresh]
  );

  return (
    <CohesionGroupContext.Provider value={ctxValue}>
      <Component
        ref={mergeRefs(containerRef, ref)}
        data-glg-cohesion={name ?? 'true'}
        className={cn('inline-flex items-center', className)}
        {...rest}
      >
        {children}
      </Component>
    </CohesionGroupContext.Provider>
  );
}
