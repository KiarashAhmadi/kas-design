'use client';

/**
 * Google Liquid Glass — React 19 Actions & Navigation Components (8 Verbs, 10 Components)
 *
 * Wraps `@/lib/google-liquid-glass/components/actions.js` with zero external UI
 * dependencies, idiomatic React 19 ref-as-prop, Tailwind v4 `cn(...)` class
 * merging, SSR/hydration safety, and StrictMode-clean teardowns:
 *   - Press:   GlassButton
 *   - Create:  GlassFAB
 *   - Commit:  GlassActionPill
 *   - Share:   GlassButtonGroup
 *   - Travel:  GlassTabs, GlassLens
 *   - Tag:     GlassBadge
 *   - Confirm: GlassSlideToConfirm
 *   - Hold:    GlassCard, TonalCard
 */

import * as React from 'react';
import {
  GlassActionPill as VanillaGlassActionPill,
  GlassBadge as VanillaGlassBadge,
  GlassButton as VanillaGlassButton,
  GlassButtonGroup as VanillaGlassButtonGroup,
  GlassCard as VanillaGlassCard,
  GlassFAB as VanillaGlassFAB,
  GlassLens as VanillaGlassLens,
  GlassSlideToConfirm as VanillaGlassSlideToConfirm,
  GlassTabs as VanillaGlassTabs,
  TonalCard as VanillaTonalCard,
} from '@/lib/google-liquid-glass/components/actions.js';
import { cn, mergeRefs } from './provider';

function renderMaterialIcon(icon?: React.ReactNode, extraClass?: string) {
  if (!icon) return null;
  if (typeof icon === 'string') {
    return (
      <span className={cn('material-symbols-rounded', extraClass)} aria-hidden="true">
        {icon}
      </span>
    );
  }
  return icon;
}

// ============================================================================
// 1. GlassButton (Verb: Press)
// ============================================================================

export type GlassButtonTier =
  | 'clear'
  | 'glass'
  | 'tinted'
  | 'filled'
  | 'tonal'
  | 'outlined'
  | 'text'
  | 'error';

export type GlassButtonSize = 'sm' | 'md' | 'lg';

export interface GlassButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Material 3 + optical glass emphasis tier. Default `'filled'`. */
  tier?: GlassButtonTier;
  /** Alias for `tier`. */
  variant?: GlassButtonTier;
  /** Control row height (`sm: 32px`, `md: 40px`, `lg: 48px`). Default `'md'`. */
  size?: GlassButtonSize;
  /** Render as an `<a>` link when provided. */
  href?: string;
  target?: string;
  rel?: string;
  /** Leading Material Symbol icon name or custom icon node. */
  icon?: React.ReactNode;
  /** Trailing Material Symbol icon name or custom icon node. */
  trailingIcon?: React.ReactNode;
  /** Accessible square/circular icon-only button styling. */
  iconOnly?: boolean;
  /** Optional text label alternative to `children`. */
  label?: React.ReactNode;
  /** Enable toggle button semantics (`aria-pressed`). */
  toggle?: boolean;
  /** Controlled pressed state (implies `toggle`). */
  pressed?: boolean;
  /** Initial uncontrolled pressed state. */
  defaultPressed?: boolean;
  /** Callback when toggle state changes. */
  onPressedChange?: (pressed: boolean) => void;
  /** Enable fluid spring physics (hover swell wobble, pull, morphing radius). Default `true`. */
  fluid?: boolean;
  /** Enable pointer-origin refractive ripple. Default `true`. */
  ripple?: boolean;
  /** Enable cursor-aimed specular rim highlight. */
  specular?: boolean;
  /** React 19 ref-as-prop forwarded to the rendered `<button>` or `<a>`. */
  ref?: React.Ref<HTMLButtonElement | HTMLAnchorElement>;
  children?: React.ReactNode;
}

export function GlassButton({
  tier,
  variant,
  size = 'md',
  href,
  target,
  rel,
  icon,
  trailingIcon,
  iconOnly,
  label,
  toggle,
  pressed,
  defaultPressed,
  onPressedChange,
  fluid = true,
  ripple = true,
  specular,
  disabled = false,
  type = 'button',
  className,
  onClick,
  ref,
  children,
  ...rest
}: GlassButtonProps) {
  const hostRef = React.useRef<HTMLElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassButton | null>(null);
  const onPressedChangeRef = React.useRef(onPressedChange);
  onPressedChangeRef.current = onPressedChange;

  const rawTier = tier ?? variant ?? 'filled';
  const normalizedTier = rawTier === 'glass' ? 'clear' : rawTier;
  const isControlled = pressed !== undefined;
  const isToggleable = Boolean(toggle || isControlled || defaultPressed !== undefined);
  const [uncontrolledPressed, setUncontrolledPressed] = React.useState(Boolean(defaultPressed));
  const currentPressed = isControlled ? pressed : uncontrolledPressed;

  const content = children ?? label;
  const resolvedIconOnly = iconOnly ?? (Boolean(icon) && !content && !trailingIcon);

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassButton(el, {
      tier: normalizedTier,
      size,
      toggle: false, // React handles toggle state & onClick cleanly without double-firing
      fluid,
      ripple,
      specular,
      iconOnly: resolvedIconOnly,
      disabled,
    });
    instanceRef.current = instance;

    return () => {
      instance.destroy();
      instanceRef.current = null;
    };
    // Mount per core physics config; tier/size/disabled synced imperatively below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fluid, ripple, specular, resolvedIconOnly]);

  React.useEffect(() => {
    instanceRef.current?.setTier(normalizedTier);
  }, [normalizedTier]);

  React.useEffect(() => {
    instanceRef.current?.setSize(size);
  }, [size]);

  React.useEffect(() => {
    instanceRef.current?.setDisabled(disabled);
  }, [disabled]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) {
      e.preventDefault();
      return;
    }
    if (isToggleable) {
      const next = !currentPressed;
      if (!isControlled) setUncontrolledPressed(next);
      onPressedChangeRef.current?.(next);
    }
    onClick?.(e);
  };

  const classes = cn(
    'glg-btn',
    `glg-btn-${normalizedTier}`,
    normalizedTier === 'clear' && 'glg-btn-glass',
    `glg-btn-${size}`,
    resolvedIconOnly && 'glg-btn-icon',
    className
  );

  const inner = (
    <>
      {renderMaterialIcon(icon)}
      {content !== undefined && content !== null && content !== '' && (
        <span className="glg-btn-label">{content}</span>
      )}
      {renderMaterialIcon(trailingIcon)}
    </>
  );

  if (href) {
    return (
      <a
        ref={mergeRefs(hostRef, ref as React.Ref<HTMLElement>)}
        href={disabled ? undefined : href}
        target={target}
        rel={rel}
        aria-disabled={disabled ? 'true' : undefined}
        aria-pressed={isToggleable ? currentPressed : undefined}
        data-glg-component="button"
        className={classes}
        onClick={handleClick as unknown as React.MouseEventHandler<HTMLAnchorElement>}
        {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {inner}
      </a>
    );
  }

  return (
    <button
      ref={mergeRefs(hostRef, ref as React.Ref<HTMLElement>)}
      type={type}
      disabled={disabled}
      aria-disabled={disabled ? 'true' : undefined}
      aria-pressed={isToggleable ? currentPressed : undefined}
      data-glg-component="button"
      className={classes}
      onClick={handleClick}
      {...rest}
    >
      {inner}
    </button>
  );
}

// ============================================================================
// 2. GlassFAB (Verb: Create)
// ============================================================================

export type GlassFABSize = 'sm' | 'md' | 'lg';
export type GlassFABTone = 'primary-container' | 'primary' | 'tertiary' | 'surface' | 'clear';

export interface GlassFABProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Material Symbol icon name or custom icon node. Default `'add'`. */
  icon?: React.ReactNode;
  /** Extended FAB text label (sentence case, e.g. `'Compose'`). */
  label?: React.ReactNode;
  /** Size (`sm`, `md` 56px squircle, `lg`). Default `'md'`. */
  size?: GlassFABSize;
  /** Tonal / optical variant. Default `'primary-container'`. */
  tone?: GlassFABTone;
  /** Explicitly toggle Extended FAB pill styling. */
  extended?: boolean;
  /** Collapse an extended FAB down to its compact squircle. */
  collapsed?: boolean;
  /** Automatically collapse extended FAB label while scrolling down. */
  collapseOnScroll?: boolean;
  /** Pin FAB fixed to the bottom-end viewport corner. */
  pinned?: boolean;
  /** Enable fluid spring physics. Default `true`. */
  fluid?: boolean;
  ref?: React.Ref<HTMLButtonElement>;
}

export function GlassFAB({
  icon = 'add',
  label,
  size = 'md',
  tone = 'primary-container',
  extended,
  collapsed = false,
  collapseOnScroll = false,
  pinned = false,
  fluid = true,
  type = 'button',
  className,
  children,
  ref,
  'aria-label': ariaLabel,
  ...rest
}: GlassFABProps) {
  const hostRef = React.useRef<HTMLButtonElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassFAB | null>(null);

  const labelContent = label ?? children;
  const isExtended = extended ?? Boolean(labelContent);

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassFAB(el, {
      size,
      tone,
      extended: isExtended,
      collapsed,
      collapseOnScroll,
      pinned,
      fluid,
      ariaLabel,
    });
    instanceRef.current = instance;

    return () => {
      instance.destroy();
      instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, tone, collapseOnScroll, pinned, fluid]);

  React.useEffect(() => {
    instanceRef.current?.setExtended(isExtended);
  }, [isExtended]);

  React.useEffect(() => {
    instanceRef.current?.setCollapsed(collapsed);
  }, [collapsed]);

  const classes = cn(
    'glg-fab',
    isExtended && 'glg-fab-extended',
    pinned && 'glg-fab-pinned',
    size === 'sm' && 'glg-fab-sm',
    size === 'lg' && 'glg-fab-lg',
    tone === 'primary' && 'glg-fab-primary',
    tone === 'tertiary' && 'glg-fab-tertiary',
    (tone === 'surface' || tone === 'clear') && 'glg-fab-surface',
    className
  );

  return (
    <button
      ref={mergeRefs(hostRef, ref)}
      type={type}
      aria-label={ariaLabel ?? (typeof labelContent === 'string' ? labelContent : 'Create')}
      data-glg-component="fab"
      data-collapsed={collapsed ? 'true' : undefined}
      className={classes}
      {...rest}
    >
      {renderMaterialIcon(icon)}
      {labelContent !== undefined && labelContent !== null && labelContent !== '' && (
        <span className="glg-fab-label">{labelContent}</span>
      )}
    </button>
  );
}

// ============================================================================
// 3. GlassActionPill (Verb: Commit)
// ============================================================================

export type ActionPillState = 'idle' | 'loading' | 'success' | 'error';

export interface GlassActionPillHandle {
  run: (asyncFn?: () => Promise<unknown> | unknown) => Promise<unknown>;
  setState: (state: ActionPillState, opts?: { message?: string; silent?: boolean; animate?: boolean }) => void;
  reset: () => void;
  getState: () => ActionPillState;
}

export interface GlassActionPillProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'onError'> {
  /** Controlled state (`'idle' | 'loading' | 'success' | 'error'`). */
  state?: ActionPillState;
  /** Uncontrolled initial state. Default `'idle'`. */
  defaultState?: ActionPillState;
  /** Async action invoked on click (automatically manages `idle -> loading -> success | error` + SDF droplet merge). */
  onAction?: () => Promise<unknown> | unknown;
  /** Fired whenever the pill transitions states. */
  onStateChange?: (state: ActionPillState, previous: ActionPillState) => void;
  /** Fired when `onAction` resolves cleanly. */
  onSuccess?: (result: unknown) => void;
  /** Fired when `onAction` rejects. */
  onError?: (error: unknown) => void;
  /** Shorthand idle label (overridden by `labels.idle`). */
  label?: string;
  /** Per-state sentence-case labels (`Deploy -> Deploying… -> Deployed`). */
  labels?: Partial<Record<ActionPillState, string>>;
  /** Per-state Material Symbol icon names. */
  icons?: Partial<Record<'idle' | 'success' | 'error', string>>;
  /** Custom ARIA live region announcements per state. */
  announcements?: Partial<Record<ActionPillState, string>>;
  /** Auto-reset delay in ms after success (`0` disables auto-reset). Default `2400`. */
  autoResetMs?: number;
  /** Auto-reset delay in ms after error (`0` stays in Retry state). Default `0`. */
  errorResetMs?: number;
  /** Enable fluid physics. Default `true`. */
  fluid?: boolean;
  disabled?: boolean;
  /** Imperative handle ref (`run`, `setState`, `reset`, `getState`). */
  actionRef?: React.RefObject<GlassActionPillHandle | null>;
  ref?: React.Ref<HTMLSpanElement>;
}

export function GlassActionPill({
  state,
  defaultState = 'idle',
  onAction,
  onStateChange,
  onSuccess,
  onError,
  label,
  labels,
  icons,
  announcements,
  autoResetMs = 2400,
  errorResetMs = 0,
  fluid = true,
  disabled = false,
  actionRef,
  className,
  ref,
  ...rest
}: GlassActionPillProps) {
  const wrapRef = React.useRef<HTMLSpanElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassActionPill | null>(null);
  const callbacksRef = React.useRef({ onAction, onStateChange, onSuccess, onError });
  callbacksRef.current = { onAction, onStateChange, onSuccess, onError };

  const idleLabel = labels?.idle ?? label ?? 'Deploy';
  const loadingLabel = labels?.loading ?? 'Deploying…';
  const successLabel = labels?.success ?? 'Deployed';
  const errorLabel = labels?.error ?? 'Retry';
  const idleIcon = icons?.idle ?? 'rocket_launch';
  const successIcon = icons?.success ?? 'check_circle';
  const errorIcon = icons?.error ?? 'error';

  const hasOnAction = Boolean(onAction);

  React.useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const instance = new VanillaGlassActionPill(wrap, {
      state: state ?? defaultState,
      labels: {
        idle: idleLabel,
        loading: loadingLabel,
        success: successLabel,
        error: errorLabel,
      },
      icons: {
        idle: idleIcon,
        success: successIcon,
        error: errorIcon,
      },
      announcements,
      autoResetMs,
      errorResetMs,
      fluid,
      onAction: hasOnAction ? () => callbacksRef.current.onAction?.() : undefined,
    });
    instanceRef.current = instance;

    if (actionRef) {
      actionRef.current = {
        run: (fn) => instance.run(fn ?? callbacksRef.current.onAction),
        setState: (s, opts) => instance.setState(s, opts),
        reset: () => instance.reset(),
        getState: () => instance.getState() as ActionPillState,
      };
    }

    const onStateEvt = (e: Event) => {
      const detail = (e as CustomEvent<{ state: ActionPillState; previous: ActionPillState }>).detail;
      if (detail) callbacksRef.current.onStateChange?.(detail.state, detail.previous);
    };
    const onSuccessEvt = (e: Event) => {
      const detail = (e as CustomEvent<{ result: unknown }>).detail;
      callbacksRef.current.onSuccess?.(detail?.result);
    };
    const onErrorEvt = (e: Event) => {
      const detail = (e as CustomEvent<{ error: unknown }>).detail;
      callbacksRef.current.onError?.(detail?.error);
    };

    wrap.addEventListener('statechange', onStateEvt);
    wrap.addEventListener('success', onSuccessEvt);
    wrap.addEventListener('error', onErrorEvt);

    return () => {
      wrap.removeEventListener('statechange', onStateEvt);
      wrap.removeEventListener('success', onSuccessEvt);
      wrap.removeEventListener('error', onErrorEvt);
      instance.destroy();
      instanceRef.current = null;
      if (actionRef) actionRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idleLabel, loadingLabel, successLabel, errorLabel, idleIcon, successIcon, errorIcon, autoResetMs, errorResetMs, fluid, hasOnAction]);

  React.useEffect(() => {
    if (state !== undefined && instanceRef.current && instanceRef.current.getState() !== state) {
      instanceRef.current.setState(state, { silent: true });
    }
  }, [state]);

  return (
    <span
      ref={mergeRefs(wrapRef, ref)}
      data-glg-component="action-pill"
      className={cn('glg-action-pill-wrap', className)}
      {...rest}
    >
      <button
        type="button"
        className="glg-action-pill"
        disabled={disabled}
        suppressHydrationWarning
      >
        <span className="glg-action-pill-icon" aria-hidden="true" suppressHydrationWarning>
          {idleIcon && <span className="material-symbols-rounded">{idleIcon}</span>}
        </span>
        <span className="glg-action-pill-label" suppressHydrationWarning>
          {idleLabel}
        </span>
      </button>
      <span className="glg-action-droplet" aria-hidden="true" suppressHydrationWarning />
    </span>
  );
}

// ============================================================================
// 4. GlassButtonGroup (Verb: Share)
// ============================================================================

export interface GlassButtonGroupItem {
  value: string;
  label?: string;
  icon?: string;
  ariaLabel?: string;
  disabled?: boolean;
  pressed?: boolean;
}

export interface GlassButtonGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** `'connected'` segmented toolbar or `'split'` primary + menu button. Default `'connected'`. */
  mode?: 'connected' | 'split';
  /** Visual track material. Default `'tonal'` (or `'filled'` in split mode). */
  variant?: 'tonal' | 'filled' | 'glass' | 'clear';
  /** Layout axis. Default `'horizontal'`. */
  orientation?: 'horizontal' | 'vertical';
  /** Selection mode in connected groups. Default `'single'`. */
  selection?: 'single' | 'multiple' | 'none';
  /** Declarative button descriptors (or pass custom `<button className="glg-btn">` children). */
  items?: GlassButtonGroupItem[];
  /** Controlled selected value (string for `'single'`, string[] for `'multiple'`). */
  value?: string | string[] | null;
  /** Initial uncontrolled value. */
  defaultValue?: string | string[];
  /** Called when selection changes. */
  onValueChange?: (value: string | string[] | null) => void;
  /** Enable `< 6px` optical SDF cohesion linking across group buttons. Default `true`. */
  cohesion?: boolean;
  ariaLabel?: string;
  /** Split mode props */
  primaryLabel?: string;
  primaryIcon?: string;
  menuLabel?: string;
  expanded?: boolean;
  onPrimaryAction?: () => void;
  onMenuToggle?: (expanded: boolean) => void;
  ref?: React.Ref<HTMLDivElement>;
}

export function GlassButtonGroup({
  mode = 'connected',
  variant,
  orientation = 'horizontal',
  selection,
  items,
  value,
  defaultValue,
  onValueChange,
  cohesion = true,
  ariaLabel,
  primaryLabel = 'Save',
  primaryIcon,
  menuLabel = 'More options',
  expanded,
  onPrimaryAction,
  onMenuToggle,
  className,
  children,
  ref,
  ...rest
}: GlassButtonGroupProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassButtonGroup | null>(null);
  const syncingRef = React.useRef(false);
  const callbacksRef = React.useRef({ onValueChange, onPrimaryAction, onMenuToggle });
  callbacksRef.current = { onValueChange, onPrimaryAction, onMenuToggle };

  const resolvedVariant = variant ?? (mode === 'split' ? 'filled' : 'tonal');
  const resolvedSelection = selection ?? (mode === 'split' ? 'none' : 'single');

  const isPressedInitial = (item: GlassButtonGroupItem, idx: number): boolean => {
    const active = value ?? defaultValue;
    if (Array.isArray(active)) return active.includes(item.value);
    if (typeof active === 'string') return active === item.value;
    return Boolean(item.pressed ?? (resolvedSelection === 'single' && idx === 0));
  };

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassButtonGroup(el, {
      mode,
      variant: resolvedVariant,
      orientation,
      selection: resolvedSelection,
      cohesion,
      ariaLabel,
    });
    instanceRef.current = instance;

    const initialVal = value ?? defaultValue;
    if (initialVal !== undefined && initialVal !== null && resolvedSelection !== 'none') {
      syncingRef.current = true;
      try {
        instance.setValue(initialVal);
      } finally {
        syncingRef.current = false;
      }
    }

    const onChangeEvt = (e: Event) => {
      if (syncingRef.current) return;
      const detail = (e as CustomEvent<{ value: string | string[] | null }>).detail;
      callbacksRef.current.onValueChange?.(detail?.value ?? null);
    };
    const onPrimaryEvt = () => callbacksRef.current.onPrimaryAction?.();
    const onMenuEvt = (e: Event) => {
      const detail = (e as CustomEvent<{ expanded: boolean }>).detail;
      callbacksRef.current.onMenuToggle?.(Boolean(detail?.expanded));
    };

    el.addEventListener('change', onChangeEvt);
    el.addEventListener('primaryaction', onPrimaryEvt);
    el.addEventListener('menutoggle', onMenuEvt);

    return () => {
      el.removeEventListener('change', onChangeEvt);
      el.removeEventListener('primaryaction', onPrimaryEvt);
      el.removeEventListener('menutoggle', onMenuEvt);
      instance.destroy();
      instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, resolvedVariant, orientation, resolvedSelection, cohesion, items?.length]);

  React.useEffect(() => {
    if (value === undefined || !instanceRef.current || resolvedSelection === 'none') return;
    syncingRef.current = true;
    try {
      instanceRef.current.setValue(value);
    } finally {
      syncingRef.current = false;
    }
  }, [value, resolvedSelection]);

  React.useEffect(() => {
    if (expanded !== undefined && mode === 'split') {
      instanceRef.current?.setExpanded(expanded);
    }
  }, [expanded, mode]);

  const classes = cn(
    'glg-btn-group',
    mode === 'split' && 'glg-btn-group-split',
    (resolvedVariant === 'glass' || resolvedVariant === 'clear') && 'glg-btn-group-glass',
    orientation === 'vertical' && 'glg-btn-group-vertical',
    className
  );

  return (
    <div
      ref={mergeRefs(hostRef, ref)}
      role={mode === 'split' ? 'group' : 'toolbar'}
      aria-label={ariaLabel ?? (mode === 'split' ? 'Split action' : 'Action group')}
      aria-orientation={orientation}
      data-glg-component="button-group"
      data-variant={resolvedVariant}
      className={classes}
      {...rest}
    >
      {children ? (
        children
      ) : mode === 'split' ? (
        <>
          <button type="button" className="glg-btn" data-glg-cohesion-item="">
            {renderMaterialIcon(primaryIcon)}
            <span>{primaryLabel}</span>
          </button>
          <button
            type="button"
            className="glg-btn glg-btn-icon"
            aria-haspopup="menu"
            aria-expanded={Boolean(expanded)}
            aria-label={menuLabel}
            data-glg-cohesion-item=""
          >
            {renderMaterialIcon('keyboard_arrow_down')}
          </button>
        </>
      ) : (
        (items ?? []).map((item, idx) => (
          <button
            key={item.value}
            type="button"
            className={item.label ? 'glg-btn' : 'glg-btn glg-btn-icon'}
            data-value={item.value}
            data-glg-cohesion-item=""
            aria-label={item.ariaLabel}
            aria-pressed={resolvedSelection !== 'none' ? isPressedInitial(item, idx) : undefined}
            disabled={item.disabled}
          >
            {renderMaterialIcon(item.icon)}
            {item.label && <span>{item.label}</span>}
          </button>
        ))
      )}
    </div>
  );
}

// ============================================================================
// 5. GlassLens (Verb: Travel)
// ============================================================================

export interface GlassLensHandle {
  moveTo: (targetEl: HTMLElement | null, opts?: { container?: HTMLElement | null; immediate?: boolean }) => void;
  moveToRect: (x: number, width: number, opts?: { immediate?: boolean }) => void;
  show: () => void;
  hide: () => void;
  pulse: (x?: number, y?: number) => void;
}

export interface GlassLensProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Spring preset key (`'spatial'` or `'snap'`). Default `'spatial'`. */
  springPreset?: 'spatial' | 'snap';
  /** Velocity-to-stretch coupling multiplier. Default `0.00022`. */
  stretchFactor?: number;
  /** Maximum horizontal stretch ratio. Default `0.14`. */
  maxStretch?: number;
  /** Optional target element ref to track automatically. */
  targetRef?: React.RefObject<HTMLElement | null>;
  /** Change trigger key (e.g. active index/value) that moves the lens to `targetRef`. */
  activeKey?: string | number;
  /** Imperative lens control ref. */
  lensRef?: React.RefObject<GlassLensHandle | null>;
  ref?: React.Ref<HTMLSpanElement>;
}

export function GlassLens({
  springPreset = 'spatial',
  stretchFactor,
  maxStretch,
  targetRef,
  activeKey,
  lensRef,
  className,
  ref,
  ...rest
}: GlassLensProps) {
  const hostRef = React.useRef<HTMLSpanElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassLens | null>(null);
  const hasMovedRef = React.useRef(false);

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassLens(el, {
      springPreset,
      stretchFactor,
      maxStretch,
    });
    instanceRef.current = instance;

    if (lensRef) {
      lensRef.current = {
        moveTo: (targetEl, opts) => instance.moveTo(targetEl, opts),
        moveToRect: (x, width, opts) => instance.moveToRect(x, width, opts),
        show: () => instance.show(),
        hide: () => instance.hide(),
        pulse: (x, y) => instance.pulse(x, y),
      };
    }

    return () => {
      instance.destroy();
      instanceRef.current = null;
      hasMovedRef.current = false;
      if (lensRef) lensRef.current = null;
    };
  }, [springPreset, stretchFactor, maxStretch, lensRef]);

  React.useEffect(() => {
    if (!targetRef?.current || !instanceRef.current) return;
    instanceRef.current.moveTo(targetRef.current, { immediate: !hasMovedRef.current });
    hasMovedRef.current = true;
  }, [targetRef, activeKey]);

  return (
    <span
      ref={mergeRefs(hostRef, ref)}
      aria-hidden="true"
      data-glg-component="lens"
      className={cn('glg-tabs-lens', className)}
      {...rest}
    />
  );
}

// ============================================================================
// 6. GlassTabs (Verb: Travel)
// ============================================================================

export interface GlassTabItem {
  value: string;
  label: string;
  icon?: string;
  panelId?: string;
  disabled?: boolean;
}

export interface GlassTabsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** Tab descriptors (2–5 short options), or pass custom `<button role="tab" className="glg-tab">` children. */
  tabs?: GlassTabItem[];
  /** Controlled active tab value (or numeric index). */
  value?: string | number;
  /** Uncontrolled initial active tab value or index. */
  defaultValue?: string | number;
  /** Fired whenever the active tab changes. */
  onValueChange?: (value: string, index: number) => void;
  /** Track material (`'tonal'` default, or `'glass'`/`'clear'` over media). */
  variant?: 'tonal' | 'glass' | 'clear';
  /** Track height (`'md'` or `'lg'`). Default `'md'`. */
  size?: 'md' | 'lg';
  /** Keyboard activation mode (`'automatic'` or `'manual'`). Default `'automatic'`. */
  activation?: 'automatic' | 'manual';
  ariaLabel?: string;
  ref?: React.Ref<HTMLDivElement>;
}

export function GlassTabs({
  tabs,
  value,
  defaultValue,
  onValueChange,
  variant = 'tonal',
  size = 'md',
  activation = 'automatic',
  ariaLabel,
  className,
  children,
  ref,
  ...rest
}: GlassTabsProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassTabs | null>(null);
  const onValueChangeRef = React.useRef(onValueChange);
  onValueChangeRef.current = onValueChange;

  const initialKey = value ?? defaultValue ?? tabs?.[0]?.value ?? 0;

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassTabs(el, {
      variant,
      size,
      activation,
      ariaLabel,
      activeValue: typeof initialKey === 'string' ? initialKey : undefined,
      activeIndex: typeof initialKey === 'number' ? initialKey : undefined,
    });
    instanceRef.current = instance;

    const onChangeEvt = (e: Event) => {
      const detail = (e as CustomEvent<{ value: string; index: number }>).detail;
      if (detail) {
        onValueChangeRef.current?.(detail.value ?? String(detail.index), detail.index);
      }
    };
    el.addEventListener('change', onChangeEvt);

    return () => {
      el.removeEventListener('change', onChangeEvt);
      instance.destroy();
      instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant, size, activation, tabs?.length]);

  React.useEffect(() => {
    if (value === undefined || !instanceRef.current) return;
    const current =
      typeof value === 'number'
        ? instanceRef.current.getActiveIndex()
        : instanceRef.current.getActiveValue();
    if (current !== value) {
      instanceRef.current.select(value, { silent: true });
    }
  }, [value]);

  const classes = cn(
    'glg-tabs',
    (variant === 'glass' || variant === 'clear') && 'glg-tabs-glass',
    size === 'lg' && 'glg-tabs-lg',
    className
  );

  return (
    <div
      ref={mergeRefs(hostRef, ref)}
      role="tablist"
      aria-label={ariaLabel}
      data-glg-component="tabs"
      className={classes}
      {...rest}
    >
      <span className="glg-tabs-lens" aria-hidden="true" />
      {children
        ? children
        : (tabs ?? []).map((tab, idx) => {
            const isSelected =
              typeof initialKey === 'number' ? idx === initialKey : tab.value === initialKey;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                className="glg-tab"
                data-value={tab.value}
                aria-selected={isSelected}
                aria-controls={tab.panelId}
                disabled={tab.disabled}
              >
                {renderMaterialIcon(tab.icon)}
                <span>{tab.label}</span>
              </button>
            );
          })}
    </div>
  );
}

// ============================================================================
// 7. GlassBadge (Verb: Tag)
// ============================================================================

export type GlassBadgeVariant =
  | 'tonal'
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'success'
  | 'warning'
  | 'error'
  | 'clear';

export interface GlassBadgeProps extends React.HTMLAttributes<HTMLElement> {
  /** Shape token (`'pill'` status, `'chip'` 8px filter chip, `'counter'` numeric badge). */
  shape?: 'pill' | 'chip' | 'counter';
  /** Semantic color or optical clear glass variant. Default `'tonal'`. */
  variant?: GlassBadgeVariant;
  /** Shorthand to render clear optical glass over imagery/color. */
  glass?: boolean;
  /** Leading status indicator dot. */
  dot?: boolean;
  /** Leading Material Symbol icon name or custom icon node. */
  icon?: React.ReactNode;
  /** Numeric counter value (auto-caps at `max`, e.g. `99+`). */
  count?: number;
  /** Maximum counter display cap. Default `99`. */
  max?: number;
  /** Enable selectable filter chip toggle semantics. */
  selectable?: boolean;
  /** Controlled selected state. */
  selected?: boolean;
  /** Uncontrolled initial selected state. */
  defaultSelected?: boolean;
  /** Callback when selectable chip toggles. */
  onSelectedChange?: (selected: boolean) => void;
  /** Show dismiss `×` button (React owns unmounting via `onDismiss`). */
  dismissible?: boolean;
  /** Fired when user clicks dismiss button. */
  onDismiss?: () => void;
  label?: React.ReactNode;
  ref?: React.Ref<HTMLElement>;
}

export function GlassBadge({
  shape = 'pill',
  variant = 'tonal',
  glass = false,
  dot = false,
  icon,
  count,
  max = 99,
  selectable = false,
  selected,
  defaultSelected = false,
  onSelectedChange,
  dismissible = false,
  onDismiss,
  label,
  className,
  children,
  ref,
  ...rest
}: GlassBadgeProps) {
  const hostRef = React.useRef<HTMLElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassBadge | null>(null);
  const callbacksRef = React.useRef({ onSelectedChange, onDismiss });
  callbacksRef.current = { onSelectedChange, onDismiss };

  const effectiveVariant: GlassBadgeVariant = glass ? 'clear' : variant;
  const isButtonTag = selectable && !dismissible;

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassBadge(el, {
      shape,
      variant: effectiveVariant,
      glass,
      selectable,
      selected: selected ?? defaultSelected,
      dismissible,
      autoRemove: false, // Let React handle unmounting safely on dismiss
      max,
      count,
    });
    instanceRef.current = instance;

    const onChangeEvt = (e: Event) => {
      const detail = (e as CustomEvent<{ selected: boolean }>).detail;
      if (detail) callbacksRef.current.onSelectedChange?.(Boolean(detail.selected));
    };
    const onDismissEvt = () => {
      callbacksRef.current.onDismiss?.();
    };

    el.addEventListener('change', onChangeEvt);
    el.addEventListener('dismiss', onDismissEvt);

    return () => {
      el.removeEventListener('change', onChangeEvt);
      el.removeEventListener('dismiss', onDismissEvt);
      instance.destroy();
      instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape, effectiveVariant, glass, selectable, dismissible, max]);

  React.useEffect(() => {
    if (selected !== undefined && instanceRef.current) {
      if (instanceRef.current.isSelected() !== selected) {
        instanceRef.current.setSelected(selected, { silent: true });
      }
    }
  }, [selected]);

  React.useEffect(() => {
    if (count !== undefined) {
      instanceRef.current?.setCount(count);
    }
  }, [count]);

  const formattedCount =
    count !== undefined ? (count > max ? `${max}+` : String(count)) : undefined;
  const displayContent = formattedCount ?? children ?? label;

  const classes = cn(
    'glg-badge',
    shape === 'chip' && 'glg-badge-chip',
    shape === 'counter' && 'glg-badge-counter',
    selectable && 'glg-badge-selectable',
    effectiveVariant !== 'tonal' && `glg-badge-${effectiveVariant}`,
    effectiveVariant === 'clear' && 'glg-badge-glass',
    className
  );

  const dismissAriaLabel =
    typeof displayContent === 'string' && displayContent.trim()
      ? `Remove ${displayContent.trim()}`
      : 'Remove tag';

  const inner = (
    <>
      {selectable && (
        <span className="glg-badge-check" aria-hidden="true">
          <span className="material-symbols-rounded">check</span>
        </span>
      )}
      {dot && <span className="glg-badge-dot" aria-hidden="true" />}
      {renderMaterialIcon(icon)}
      <span className="glg-badge-label">{displayContent}</span>
      {dismissible && (
        <button type="button" className="glg-badge-dismiss" aria-label={dismissAriaLabel}>
          <span className="material-symbols-rounded" aria-hidden="true">
            close
          </span>
        </button>
      )}
    </>
  );

  if (isButtonTag) {
    return (
      <button
        ref={mergeRefs(hostRef, ref)}
        type="button"
        data-glg-component="badge"
        aria-pressed={selected ?? defaultSelected}
        className={classes}
        {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)}
      >
        {inner}
      </button>
    );
  }

  return (
    <span
      ref={mergeRefs(hostRef, ref)}
      data-glg-component="badge"
      className={classes}
      {...rest}
    >
      {inner}
    </span>
  );
}

// ============================================================================
// 8. GlassSlideToConfirm (Verb: Confirm)
// ============================================================================

export interface GlassSlideToConfirmHandle {
  confirm: (source?: string) => void;
  reset: () => void;
  getProgress: () => number;
  isConfirmed: () => boolean;
}

export interface GlassSlideToConfirmProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Resting instruction text (sentence case, e.g. `'Slide to deploy'`). */
  label?: string;
  /** Label shown after confirmation. Default `'Confirmed'`. */
  confirmedLabel?: string;
  /** Resting thumb Material Symbol icon. Default `'arrow_forward'`. */
  icon?: string;
  /** Confirmed thumb Material Symbol icon. Default `'check'`. */
  confirmedIcon?: string;
  /** Completion threshold ratio `[0.5..0.98]`. Default `0.85`. */
  threshold?: number;
  /** Use semantic M3 destructive error styling. */
  destructive?: boolean;
  /** Render frosted optical glass track instead of tonal track. */
  glass?: boolean;
  disabled?: boolean;
  /** Trigger navigator vibration feedback if supported. Default `true`. */
  haptic?: boolean;
  /** Optional controlled confirmed state (setting `false` resets the slider). */
  confirmed?: boolean;
  onConfirm?: (detail: { confirmed: true; source: string }) => void;
  onReset?: () => void;
  slideRef?: React.RefObject<GlassSlideToConfirmHandle | null>;
  ref?: React.Ref<HTMLDivElement>;
}

export function GlassSlideToConfirm({
  label = 'Slide to confirm',
  confirmedLabel = 'Confirmed',
  icon = 'arrow_forward',
  confirmedIcon = 'check',
  threshold = 0.85,
  destructive = false,
  glass = false,
  disabled = false,
  haptic = true,
  confirmed,
  onConfirm,
  onReset,
  slideRef,
  className,
  ref,
  ...rest
}: GlassSlideToConfirmProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassSlideToConfirm | null>(null);
  const callbacksRef = React.useRef({ onConfirm, onReset });
  callbacksRef.current = { onConfirm, onReset };

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassSlideToConfirm(el, {
      label,
      confirmedLabel,
      icon,
      confirmedIcon,
      threshold,
      destructive,
      glass,
      disabled,
      haptic,
      onConfirm: (detail: { confirmed: true; source: string }) => {
        callbacksRef.current.onConfirm?.(detail);
      },
    });
    instanceRef.current = instance;

    if (slideRef) {
      slideRef.current = {
        confirm: (src) => instance.confirm(src),
        reset: () => instance.reset(),
        getProgress: () => instance.getProgress(),
        isConfirmed: () => instance.isConfirmed(),
      };
    }

    const onResetEvt = () => callbacksRef.current.onReset?.();
    el.addEventListener('reset', onResetEvt);

    return () => {
      el.removeEventListener('reset', onResetEvt);
      instance.destroy();
      el.replaceChildren();
      instanceRef.current = null;
      if (slideRef) slideRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label, confirmedLabel, icon, confirmedIcon, threshold, destructive, glass, haptic]);

  React.useEffect(() => {
    instanceRef.current?.setDisabled(disabled);
  }, [disabled]);

  React.useEffect(() => {
    if (confirmed === undefined || !instanceRef.current) return;
    if (confirmed && !instanceRef.current.isConfirmed()) {
      instanceRef.current.confirm('prop');
    } else if (!confirmed && instanceRef.current.isConfirmed()) {
      instanceRef.current.reset();
    }
  }, [confirmed]);

  return (
    <div
      ref={mergeRefs(hostRef, ref)}
      data-glg-component="slide-to-confirm"
      className={cn(
        'glg-slide-confirm',
        destructive && 'glg-slide-confirm-destructive',
        glass && 'glg-slide-confirm-glass',
        className
      )}
      {...rest}
    />
  );
}

// ============================================================================
// 9. GlassCard (Verb: Hold — Media / Rich Backdrop)
// ============================================================================

export type GlassCardOwnProps<E extends React.ElementType = 'article'> = {
  as?: E;
  /** `'frosted'` (default balanced card glass) or `'clear'` (high optical refraction over vivid media). */
  variant?: 'frosted' | 'clear';
  /** Make card keyboard/pointer interactive with press pulse & ripple. */
  interactive?: boolean;
  /** Cursor-tracked specular rim highlight. Default `true`. */
  specular?: boolean;
  /** Allow explicit opt-in inside another glass container (auto-downgrades to tonal otherwise). */
  allowNested?: boolean;
  ariaLabel?: string;
  ref?: React.Ref<HTMLElement>;
  className?: string;
  children?: React.ReactNode;
};

export type GlassCardProps<E extends React.ElementType = 'article'> = GlassCardOwnProps<E> &
  Omit<React.ComponentPropsWithoutRef<E>, keyof GlassCardOwnProps<E>>;

export function GlassCard<E extends React.ElementType = 'article'>({
  as,
  variant = 'frosted',
  interactive = false,
  specular = true,
  allowNested = false,
  ariaLabel,
  className,
  children,
  ref,
  ...rest
}: GlassCardProps<E>) {
  const Component = (as ?? 'article') as React.ElementType;
  const hostRef = React.useRef<HTMLElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassCard | null>(null);

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassCard(el, {
      variant,
      interactive,
      specular,
      allowNested,
      ariaLabel,
    });
    instanceRef.current = instance;

    return () => {
      instance.destroy();
      instanceRef.current = null;
    };
  }, [variant, interactive, specular, allowNested, ariaLabel]);

  return (
    <Component
      ref={mergeRefs(hostRef, ref)}
      data-glg-component="card"
      aria-label={ariaLabel}
      className={cn(
        'glg-glass-card',
        variant === 'clear' && 'glg-glass-card-clear',
        interactive && 'glg-glass-card-interactive',
        className
      )}
      {...rest}
    >
      {children}
    </Component>
  );
}

// ============================================================================
// 10. TonalCard (Verb: Hold — Structured Data / Dashboard Panes)
// ============================================================================

export type TonalCardLevel = 'lowest' | 'low' | 'surface' | 'high' | 'outlined';

export type TonalCardOwnProps<E extends React.ElementType = 'section'> = {
  as?: E;
  /** Material 3 tonal surface container elevation step. Default `'low'`. */
  level?: TonalCardLevel;
  /** Make card interactive with focus ring and ripple feedback. */
  interactive?: boolean;
  ariaLabel?: string;
  ref?: React.Ref<HTMLElement>;
  className?: string;
  children?: React.ReactNode;
};

export type TonalCardProps<E extends React.ElementType = 'section'> = TonalCardOwnProps<E> &
  Omit<React.ComponentPropsWithoutRef<E>, keyof TonalCardOwnProps<E>>;

export function TonalCard<E extends React.ElementType = 'section'>({
  as,
  level = 'low',
  interactive = false,
  ariaLabel,
  className,
  children,
  ref,
  ...rest
}: TonalCardProps<E>) {
  const Component = (as ?? 'section') as React.ElementType;
  const hostRef = React.useRef<HTMLElement | null>(null);
  const instanceRef = React.useRef<VanillaTonalCard | null>(null);

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaTonalCard(el, {
      level,
      interactive,
      ariaLabel,
    });
    instanceRef.current = instance;

    return () => {
      instance.destroy();
      instanceRef.current = null;
    };
  }, [level, interactive, ariaLabel]);

  return (
    <Component
      ref={mergeRefs(hostRef, ref)}
      data-glg-component="tonal-card"
      aria-label={ariaLabel}
      className={cn(
        'glg-tonal-card',
        `glg-tonal-card-${level}`,
        interactive && 'glg-tonal-card-interactive',
        className
      )}
      {...rest}
    >
      {children}
    </Component>
  );
}
