'use client';

/**
 * Google Liquid Glass — React 19 Provider, Optical/Physics Hooks & Utilities
 *
 * Zero external UI/a11y dependencies. Wraps the shared framework-agnostic core
 * engine (`@/lib/google-liquid-glass/core/index.js`) with SSR/hydration-safe
 * React 19 state and StrictMode-clean effect teardowns.
 */

import * as React from 'react';
import {
  GOOGLE_SEED_PRESETS,
  SPRING_PRESETS,
  applyDynamicSeed,
  contrastRatio,
  generateM3Palette,
  getEngineStats,
  getMotionPreset,
  getOpticalConfig,
  getOpticalEngine,
  getOpticalTier,
  getRequestedOpticalTier,
  initGoogleLiquidGlass,
  invalidateBackdrop,
  linkGlassPair,
  onMotionPresetChange,
  onOpticalTierChange,
  onPreferenceChange,
  prefersReducedMotion,
  prefersReducedTransparency,
  registerGlassSurface,
  setMotionPreset,
  setOpticalConfig,
  setOpticalTier,
} from '@/lib/google-liquid-glass/core/index.js';

// ============================================================================
// Types
// ============================================================================

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export type MotionPreset = 'fluid' | 'calibrated' | 'quick';
export type OpticalTierRequest = 'auto' | 'webgl2' | 'svg' | 'css';
export type OpticalTier = 'webgl2' | 'svg' | 'css' | 'solid';
export type GlassSurfaceVariant = 'clear' | 'tinted' | 'card' | 'overlay' | 'bar' | 'lens';

export interface OpticalConfig {
  refraction: number;
  dispersion: number;
  blur: number;
  specular: number;
  ambientMirror: number;
  ior: number;
  adaptiveTone: boolean;
  maxSurfaces: number;
}

export interface EngineStats {
  tier: OpticalTier;
  requestedTier: OpticalTierRequest;
  webglSupported: boolean;
  contextCount: number;
  surfaceCount: number;
  visibleCount: number;
  pairCount: number;
  isIdle: boolean;
  rafActive: boolean;
  framesRendered: number;
  backdropVersion: number;
  config: OpticalConfig;
}

export interface GlassSurfaceHandle {
  id: string;
  update: (nextOpts?: Record<string, unknown>) => void;
  setPair: (other: HTMLElement | GlassSurfaceHandle | string | null, pairOpts?: GlassPairOptions) => void;
  setStretch: (sx?: number, sy?: number) => void;
  pulse: (xOrOpts?: number | { clientX?: number; clientY?: number; x?: number; y?: number; duration?: number }, maybeY?: number) => void;
  setTone: (tone: 'light' | 'dark' | 'auto') => void;
  destroy: () => void;
}

export interface GlassPairOptions {
  k?: number;
  strength?: number;
  maxDistance?: number;
}

export interface M3ColorScheme {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  surface: string;
  surfaceDim: string;
  surfaceBright: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;
  [token: string]: string;
}

export interface M3Palette {
  seed: string;
  hue: number;
  chroma: number;
  light: M3ColorScheme;
  dark: M3ColorScheme;
  cssVars: {
    light: Record<string, string>;
    dark: Record<string, string>;
  };
}

export interface GlassProviderProps {
  /** Color theme applied to `document.documentElement[data-theme]`. Default `'system'`. */
  theme?: ThemeMode;
  /** Material 3 Dynamic Color seed hex or `GOOGLE_SEED_PRESETS` key. Default `'#0B57D0'`. */
  seedColor?: string;
  /** Global spring & fluid physics preset. Default `'fluid'`. */
  preset?: MotionPreset;
  /** Optical rendering tier preference (`'auto'` degrades WebGL2 -> SDF SVG -> CSS -> Solid). */
  tier?: OpticalTierRequest;
  /** Global optical shader tuning (refraction, dispersion, blur, specular, ambientMirror, ior, adaptiveTone). */
  optics?: Partial<OpticalConfig>;
  /** Optional: run declarative `initGoogleLiquidGlass(document)` for non-React DOM descendants. */
  autoInit?: boolean;
  children: React.ReactNode;
}

// ============================================================================
// Lightweight Zero-Dep Tailwind v4 Class & React 19 Ref Helpers
// ============================================================================

export type ClassValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | ClassValue[]
  | Record<string, boolean | null | undefined>;

/**
 * Zero-dependency className merger designed for combining `.glg-*` optical
 * classes with Tailwind v4 utility classes.
 */
export function cn(...inputs: ClassValue[]): string {
  const classes: string[] = [];

  const push = (val: ClassValue): void => {
    if (!val && val !== 0) return;
    if (typeof val === 'string' || typeof val === 'number') {
      const trimmed = String(val).trim();
      if (trimmed) classes.push(trimmed);
      return;
    }
    if (Array.isArray(val)) {
      for (const item of val) push(item);
      return;
    }
    if (typeof val === 'object') {
      for (const [key, enabled] of Object.entries(val)) {
        if (enabled) classes.push(key);
      }
    }
  };

  for (const input of inputs) push(input);
  return classes.join(' ');
}

/**
 * Composes multiple React 19 refs (object refs and callback refs, including
 * React 19 ref cleanup callbacks) into a single stable ref callback.
 */
export function mergeRefs<T>(
  ...refs: Array<React.Ref<T> | undefined | null>
): React.RefCallback<T> {
  return (node: T | null) => {
    const cleanups: Array<() => void> = [];

    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === 'function') {
        const result = ref(node);
        if (typeof result === 'function') {
          cleanups.push(result);
        }
      } else if (typeof ref === 'object' && 'current' in ref) {
        (ref as React.MutableRefObject<T | null>).current = node;
      }
    }

    if (cleanups.length > 0) {
      return () => {
        for (const fn of cleanups) fn();
      };
    }
    return undefined;
  };
}

// ============================================================================
// Defaults & Context
// ============================================================================

export const DEFAULT_OPTICAL_CONFIG: Readonly<OpticalConfig> = Object.freeze({
  refraction: 1.0,
  dispersion: 0.45,
  blur: 1.0,
  specular: 0.85,
  ambientMirror: 0.75,
  ior: 1.48,
  adaptiveTone: true,
  maxSurfaces: 48,
});

interface GlassContextValue {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (next: ThemeMode) => void;
  seedColor: string;
  setSeedColor: (next: string) => void;
  palette: M3Palette;
  preset: MotionPreset;
  setPreset: (next: MotionPreset) => void;
  tier: OpticalTier;
  requestedTier: OpticalTierRequest;
  setTier: (next: OpticalTierRequest) => void;
  optics: OpticalConfig;
  setOptics: (partial: Partial<OpticalConfig>) => void;
  resetOptics: () => void;
  reducedMotion: boolean;
  reducedTransparency: boolean;
  stats: EngineStats;
  refreshStats: () => EngineStats;
}

const GlassContext = React.createContext<GlassContextValue | null>(null);

const isBrowser = () => typeof window !== 'undefined' && typeof document !== 'undefined';

function getSsrSafeStats(
  tier: OpticalTier,
  requestedTier: OpticalTierRequest,
  config: OpticalConfig
): EngineStats {
  return {
    tier,
    requestedTier,
    webglSupported: false,
    contextCount: 0,
    surfaceCount: 0,
    visibleCount: 0,
    pairCount: 0,
    isIdle: true,
    rafActive: false,
    framesRendered: 0,
    backdropVersion: 0,
    config,
  };
}

// ============================================================================
// GlassProvider
// ============================================================================

export function GlassProvider({
  theme: themeProp = 'system',
  seedColor: seedColorProp,
  preset: presetProp = 'fluid',
  tier: tierProp = 'auto',
  optics: opticsProp,
  autoInit = false,
  children,
}: GlassProviderProps) {
  // Deterministic SSR-safe initial state (client preferences sync inside useEffect)
  const [theme, setThemeState] = React.useState<ThemeMode>(themeProp);
  const [resolvedTheme, setResolvedTheme] = React.useState<ResolvedTheme>(
    themeProp === 'dark' ? 'dark' : 'light'
  );
  const [seedColor, setSeedColorState] = React.useState<string>(
    seedColorProp ?? GOOGLE_SEED_PRESETS.googleBlue
  );
  const [seedAppliedExplicitly, setSeedAppliedExplicitly] = React.useState<boolean>(
    seedColorProp !== undefined
  );
  const [preset, setPresetState] = React.useState<MotionPreset>(presetProp);
  const [requestedTier, setRequestedTierState] = React.useState<OpticalTierRequest>(tierProp);
  const [tier, setTierState] = React.useState<OpticalTier>(
    tierProp === 'auto' ? 'css' : tierProp
  );
  const [optics, setOpticsState] = React.useState<OpticalConfig>(() => ({
    ...DEFAULT_OPTICAL_CONFIG,
    ...opticsProp,
  }));
  const [reducedMotion, setReducedMotion] = React.useState<boolean>(false);
  const [reducedTransparency, setReducedTransparency] = React.useState<boolean>(false);
  const [stats, setStats] = React.useState<EngineStats>(() =>
    getSsrSafeStats(tierProp === 'auto' ? 'css' : tierProp, tierProp, {
      ...DEFAULT_OPTICAL_CONFIG,
      ...opticsProp,
    })
  );

  // Sync controlled props when parent updates them
  React.useEffect(() => {
    setThemeState(themeProp);
  }, [themeProp]);

  React.useEffect(() => {
    if (seedColorProp !== undefined) {
      setSeedColorState(seedColorProp);
      setSeedAppliedExplicitly(true);
    }
  }, [seedColorProp]);

  React.useEffect(() => {
    setPresetState(presetProp);
  }, [presetProp]);

  React.useEffect(() => {
    setRequestedTierState(tierProp);
  }, [tierProp]);

  // Serialize opticsProp primitives so inline objects do not re-trigger needlessly
  const opticsRefraction = opticsProp?.refraction;
  const opticsDispersion = opticsProp?.dispersion;
  const opticsBlur = opticsProp?.blur;
  const opticsSpecular = opticsProp?.specular;
  const opticsAmbientMirror = opticsProp?.ambientMirror;
  const opticsIor = opticsProp?.ior;
  const opticsAdaptiveTone = opticsProp?.adaptiveTone;
  const opticsMaxSurfaces = opticsProp?.maxSurfaces;

  React.useEffect(() => {
    if (
      opticsRefraction === undefined &&
      opticsDispersion === undefined &&
      opticsBlur === undefined &&
      opticsSpecular === undefined &&
      opticsAmbientMirror === undefined &&
      opticsIor === undefined &&
      opticsAdaptiveTone === undefined &&
      opticsMaxSurfaces === undefined
    ) {
      return;
    }
    const patch: Partial<OpticalConfig> = {};
    if (opticsRefraction !== undefined) patch.refraction = opticsRefraction;
    if (opticsDispersion !== undefined) patch.dispersion = opticsDispersion;
    if (opticsBlur !== undefined) patch.blur = opticsBlur;
    if (opticsSpecular !== undefined) patch.specular = opticsSpecular;
    if (opticsAmbientMirror !== undefined) patch.ambientMirror = opticsAmbientMirror;
    if (opticsIor !== undefined) patch.ior = opticsIor;
    if (opticsAdaptiveTone !== undefined) patch.adaptiveTone = opticsAdaptiveTone;
    if (opticsMaxSurfaces !== undefined) patch.maxSurfaces = opticsMaxSurfaces;
    setOpticsState((prev) => ({ ...prev, ...patch }));
  }, [
    opticsRefraction,
    opticsDispersion,
    opticsBlur,
    opticsSpecular,
    opticsAmbientMirror,
    opticsIor,
    opticsAdaptiveTone,
    opticsMaxSurfaces,
  ]);

  const palette = React.useMemo<M3Palette>(
    () => generateM3Palette(seedColor) as M3Palette,
    [seedColor]
  );

  // 1. Apply document theme + restore cleanly on unmount (StrictMode safe)
  React.useEffect(() => {
    if (!isBrowser()) return;
    const root = document.documentElement;
    const hadAttr = root.hasAttribute('data-theme');
    const prevAttr = root.getAttribute('data-theme');

    const computeResolved = (): ResolvedTheme => {
      if (theme === 'light' || theme === 'dark') return theme;
      return window.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light';
    };

    if (theme === 'system') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', theme);
    }
    setResolvedTheme(computeResolved());
    invalidateBackdrop(true);

    return () => {
      if (hadAttr && prevAttr !== null) {
        root.setAttribute('data-theme', prevAttr);
      } else {
        root.removeAttribute('data-theme');
      }
    };
  }, [theme]);

  // 2. Apply Dynamic Color seed when configured or updated via hook
  React.useEffect(() => {
    if (!isBrowser() || !seedAppliedExplicitly) return;
    const { cleanup } = applyDynamicSeed(seedColor, document.documentElement);
    return () => {
      cleanup();
    };
  }, [seedColor, seedAppliedExplicitly]);

  // 3. Sync optical tier with core engine
  React.useEffect(() => {
    if (!isBrowser()) return;
    const resolved = setOpticalTier(requestedTier) as OpticalTier;
    setTierState(resolved);
    setStats(getEngineStats() as EngineStats);
  }, [requestedTier]);

  // 4. Sync motion preset with core physics
  React.useEffect(() => {
    if (!isBrowser()) return;
    const applied = setMotionPreset(preset) as MotionPreset;
    setPresetState(applied);
  }, [preset]);

  // 5. Sync optical shader configuration
  React.useEffect(() => {
    if (!isBrowser()) return;
    setOpticalConfig(optics);
    setStats(getEngineStats() as EngineStats);
  }, [optics]);

  // 6. Optional auto-init for declarative non-React DOM children
  React.useEffect(() => {
    if (!isBrowser() || !autoInit) return;
    const cleanup = initGoogleLiquidGlass(document, {
      tier: requestedTier,
      preset,
      optics,
      registerSurfaces: true,
      fluidControls: true,
    });
    return () => {
      cleanup();
    };
    // Only toggle declarative auto-init when autoInit flag changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoInit]);

  // 7. Subscribe to live core tier, preset, and accessibility preference changes
  React.useEffect(() => {
    if (!isBrowser()) return;

    setReducedMotion(prefersReducedMotion());
    setReducedTransparency(prefersReducedTransparency());
    setTierState(getOpticalTier() as OpticalTier);
    setStats(getEngineStats() as EngineStats);

    const unsubTier = onOpticalTierChange((nextTier: string, nextRequested: string) => {
      setTierState(nextTier as OpticalTier);
      setRequestedTierState(nextRequested as OpticalTierRequest);
      setStats(getEngineStats() as EngineStats);
    });

    const unsubPreset = onMotionPresetChange((nextPreset: string) => {
      setPresetState(nextPreset as MotionPreset);
    });

    const unsubPref = onPreferenceChange(
      (pref: { reducedMotion: boolean; reducedTransparency: boolean; colorScheme: ResolvedTheme }) => {
        setReducedMotion(pref.reducedMotion);
        setReducedTransparency(pref.reducedTransparency);
        if (theme === 'system') {
          setResolvedTheme(pref.colorScheme);
        }
        setTierState(getOpticalTier() as OpticalTier);
        setStats(getEngineStats() as EngineStats);
      }
    );

    return () => {
      unsubTier();
      unsubPreset();
      unsubPref();
    };
  }, [theme]);

  const setTheme = React.useCallback((next: ThemeMode) => {
    setThemeState(next);
  }, []);

  const setSeedColor = React.useCallback((next: string) => {
    setSeedColorState(next);
    setSeedAppliedExplicitly(true);
  }, []);

  const setPreset = React.useCallback((next: MotionPreset) => {
    setPresetState(next);
    if (isBrowser()) setMotionPreset(next);
  }, []);

  const setTier = React.useCallback((next: OpticalTierRequest) => {
    setRequestedTierState(next);
    if (isBrowser()) {
      const resolved = setOpticalTier(next) as OpticalTier;
      setTierState(resolved);
      setStats(getEngineStats() as EngineStats);
    }
  }, []);

  const setOptics = React.useCallback((partial: Partial<OpticalConfig>) => {
    setOpticsState((prev) => {
      const merged = { ...prev, ...partial };
      if (isBrowser()) {
        setOpticalConfig(merged);
        setStats(getEngineStats() as EngineStats);
      }
      return merged;
    });
  }, []);

  const resetOptics = React.useCallback(() => {
    const next = { ...DEFAULT_OPTICAL_CONFIG };
    setOpticsState(next);
    if (isBrowser()) {
      setOpticalConfig(next);
      setStats(getEngineStats() as EngineStats);
    }
  }, []);

  const refreshStats = React.useCallback((): EngineStats => {
    const current = isBrowser()
      ? (getEngineStats() as EngineStats)
      : getSsrSafeStats(tier, requestedTier, optics);
    setStats(current);
    return current;
  }, [tier, requestedTier, optics]);

  const value = React.useMemo<GlassContextValue>(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      seedColor,
      setSeedColor,
      palette,
      preset,
      setPreset,
      tier,
      requestedTier,
      setTier,
      optics,
      setOptics,
      resetOptics,
      reducedMotion,
      reducedTransparency,
      stats,
      refreshStats,
    }),
    [
      theme,
      resolvedTheme,
      setTheme,
      seedColor,
      setSeedColor,
      palette,
      preset,
      setPreset,
      tier,
      requestedTier,
      setTier,
      optics,
      setOptics,
      resetOptics,
      reducedMotion,
      reducedTransparency,
      stats,
      refreshStats,
    ]
  );

  return <GlassContext.Provider value={value}>{children}</GlassContext.Provider>;
}

// ============================================================================
// Hooks
// ============================================================================

/**
 * Access the shared WebGL2 / SDF Optical Engine, live telemetry stats,
 * backdrop invalidation, surface registration, pair linking, and theme state.
 */
export function useGlassEngine() {
  const ctx = React.useContext(GlassContext);

  const fallbackRefresh = React.useCallback((): EngineStats => {
    return isBrowser()
      ? (getEngineStats() as EngineStats)
      : getSsrSafeStats('css', 'auto', { ...DEFAULT_OPTICAL_CONFIG });
  }, []);

  const fallbackSetTheme = React.useCallback((next: ThemeMode) => {
    if (!isBrowser()) return;
    if (next === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', next);
    invalidateBackdrop(true);
  }, []);

  return React.useMemo(
    () => ({
      engine: isBrowser() ? getOpticalEngine() : null,
      stats: ctx ? ctx.stats : fallbackRefresh(),
      refreshStats: ctx ? ctx.refreshStats : fallbackRefresh,
      invalidateBackdrop: (immediate = false) => {
        if (isBrowser()) invalidateBackdrop(immediate);
      },
      registerSurface: (el: HTMLElement | null, opts?: Record<string, unknown>) =>
        registerGlassSurface(el, opts) as GlassSurfaceHandle,
      linkPair: (
        elA: HTMLElement | GlassSurfaceHandle | string,
        elB: HTMLElement | GlassSurfaceHandle | string,
        opts?: GlassPairOptions
      ) => linkGlassPair(elA, elB, opts) as () => void,
      reducedMotion: ctx ? ctx.reducedMotion : false,
      reducedTransparency: ctx ? ctx.reducedTransparency : false,
      theme: ctx ? ctx.theme : ('system' as ThemeMode),
      resolvedTheme: ctx ? ctx.resolvedTheme : ('light' as ResolvedTheme),
      setTheme: ctx ? ctx.setTheme : fallbackSetTheme,
    }),
    [ctx, fallbackRefresh, fallbackSetTheme]
  );
}

/**
 * Read and update the Material 3 Dynamic Color seed and WCAG-verified Light/Dark palette.
 */
export function useDynamicColor() {
  const ctx = React.useContext(GlassContext);
  const [localSeed, setLocalSeed] = React.useState<string>(GOOGLE_SEED_PRESETS.googleBlue);

  const activeSeed = ctx ? ctx.seedColor : localSeed;
  const fallbackPalette = React.useMemo<M3Palette>(
    () => generateM3Palette(activeSeed) as M3Palette,
    [activeSeed]
  );

  const setSeedColor = React.useCallback(
    (next: string) => {
      if (ctx) {
        ctx.setSeedColor(next);
        return;
      }
      setLocalSeed(next);
      if (isBrowser()) {
        applyDynamicSeed(next, document.documentElement);
      }
    },
    [ctx]
  );

  return React.useMemo(
    () => ({
      seedColor: activeSeed,
      setSeedColor,
      palette: ctx ? ctx.palette : fallbackPalette,
      presets: GOOGLE_SEED_PRESETS,
      contrastRatio,
    }),
    [activeSeed, setSeedColor, ctx, fallbackPalette]
  );
}

/**
 * Read and override the active optical degradation tier (`webgl2` -> `svg` -> `css` -> `solid`).
 */
export function useOpticalTier() {
  const ctx = React.useContext(GlassContext);
  const [localTier, setLocalTier] = React.useState<OpticalTier>('css');
  const [localRequested, setLocalRequested] = React.useState<OpticalTierRequest>('auto');

  React.useEffect(() => {
    if (ctx || !isBrowser()) return;
    setLocalTier(getOpticalTier() as OpticalTier);
    setLocalRequested(getRequestedOpticalTier() as OpticalTierRequest);
    return onOpticalTierChange((nextTier: string, nextRequested: string) => {
      setLocalTier(nextTier as OpticalTier);
      setLocalRequested(nextRequested as OpticalTierRequest);
    });
  }, [ctx]);

  const setTier = React.useCallback(
    (next: OpticalTierRequest) => {
      if (ctx) {
        ctx.setTier(next);
        return;
      }
      setLocalRequested(next);
      if (isBrowser()) {
        setLocalTier(setOpticalTier(next) as OpticalTier);
      }
    },
    [ctx]
  );

  return React.useMemo(
    () => ({
      tier: ctx ? ctx.tier : localTier,
      requestedTier: ctx ? ctx.requestedTier : localRequested,
      setTier,
    }),
    [ctx, localTier, localRequested, setTier]
  );
}

/**
 * Read and update the global fluid physics preset (`'fluid'`, `'calibrated'`, or `'quick'`).
 */
export function useMotionPreset() {
  const ctx = React.useContext(GlassContext);
  const [localPreset, setLocalPreset] = React.useState<MotionPreset>('fluid');

  React.useEffect(() => {
    if (ctx || !isBrowser()) return;
    setLocalPreset(getMotionPreset() as MotionPreset);
    return onMotionPresetChange((next: string) => {
      setLocalPreset(next as MotionPreset);
    });
  }, [ctx]);

  const setPreset = React.useCallback(
    (next: MotionPreset) => {
      if (ctx) {
        ctx.setPreset(next);
        return;
      }
      setLocalPreset(next);
      if (isBrowser()) {
        setMotionPreset(next);
      }
    },
    [ctx]
  );

  return React.useMemo(
    () => ({
      preset: ctx ? ctx.preset : localPreset,
      setPreset,
      springPresets: SPRING_PRESETS,
    }),
    [ctx, localPreset, setPreset]
  );
}

/**
 * Read and tune live WebGL2 shader optical parameters (refraction, dispersion,
 * blur, specular, ambientMirror, ior, adaptiveTone).
 */
export function useOpticalConfig() {
  const ctx = React.useContext(GlassContext);
  const [localOptics, setLocalOptics] = React.useState<OpticalConfig>({
    ...DEFAULT_OPTICAL_CONFIG,
  });

  React.useEffect(() => {
    if (ctx || !isBrowser()) return;
    setLocalOptics(getOpticalConfig() as OpticalConfig);
  }, [ctx]);

  const setOptics = React.useCallback(
    (partial: Partial<OpticalConfig>) => {
      if (ctx) {
        ctx.setOptics(partial);
        return;
      }
      setLocalOptics((prev) => {
        const next = { ...prev, ...partial };
        if (isBrowser()) setOpticalConfig(next);
        return next;
      });
    },
    [ctx]
  );

  const resetOptics = React.useCallback(() => {
    if (ctx) {
      ctx.resetOptics();
      return;
    }
    const next = { ...DEFAULT_OPTICAL_CONFIG };
    setLocalOptics(next);
    if (isBrowser()) setOpticalConfig(next);
  }, [ctx]);

  return React.useMemo(
    () => ({
      optics: ctx ? ctx.optics : localOptics,
      setOptics,
      resetOptics,
    }),
    [ctx, localOptics, setOptics, resetOptics]
  );
}
