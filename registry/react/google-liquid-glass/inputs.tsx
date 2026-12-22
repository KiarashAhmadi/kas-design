'use client';

/**
 * Google Liquid Glass — React 19 Inputs & Controls Components (6 Verbs, 7 Components)
 *
 * Wraps `@/lib/google-liquid-glass/components/inputs.js` with zero external UI/a11y
 * dependencies, full controlled AND uncontrolled React 19 props, ref-as-prop,
 * Tailwind v4 `cn(...)` class merging, SSR safety, and StrictMode cleanups:
 *   - Flip:          GlassSwitch
 *   - Tick:          GlassCheckbox
 *   - Slide:         GlassSlider
 *   - Slide / Count: GlassCounter
 *   - Type:          GlassInput
 *   - Search:        GlassSearch
 *   - Roll:          GlassDateReel
 */

import * as React from 'react';
import {
  GlassCheckbox as VanillaGlassCheckbox,
  GlassCounter as VanillaGlassCounter,
  GlassDateReel as VanillaGlassDateReel,
  GlassInput as VanillaGlassInput,
  GlassSearch as VanillaGlassSearch,
  GlassSlider as VanillaGlassSlider,
  GlassSwitch as VanillaGlassSwitch,
} from '@/lib/google-liquid-glass/components/inputs.js';
import { cn, mergeRefs } from './provider';

// ============================================================================
// 1. GlassSwitch (Verb: Flip)
// ============================================================================

export interface GlassSwitchProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultChecked'> {
  /** Controlled checked state. */
  checked?: boolean;
  /** Uncontrolled initial checked state. Default `false`. */
  defaultChecked?: boolean;
  /** Fired whenever the switch toggles via click, drag, or keyboard. */
  onCheckedChange?: (checked: boolean) => void;
  /** Alias for `onCheckedChange`. */
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  description?: string;
  name?: string;
  value?: string;
  /** Show checkmark icon inside the magnifying refractive lens knob. Default `true`. */
  showIcon?: boolean;
  id?: string;
  ref?: React.Ref<HTMLDivElement>;
}

export function GlassSwitch({
  checked,
  defaultChecked = false,
  onCheckedChange,
  onChange,
  disabled = false,
  label = '',
  description = '',
  name = '',
  value = 'on',
  showIcon = true,
  id,
  className,
  ref,
  ...rest
}: GlassSwitchProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassSwitch | null>(null);
  const controlledRef = React.useRef(checked);
  controlledRef.current = checked;
  const callbacksRef = React.useRef({ onCheckedChange, onChange });
  callbacksRef.current = { onCheckedChange, onChange };

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassSwitch(el, {
      checked: checked ?? defaultChecked,
      disabled,
      label,
      description,
      name,
      value,
      showIcon,
      id,
      onChange: (next: boolean) => {
        callbacksRef.current.onCheckedChange?.(next);
        callbacksRef.current.onChange?.(next);
        // If controlled and parent doesn't re-render to match, sync effect enforces truth
        if (controlledRef.current !== undefined && controlledRef.current !== next) {
          queueMicrotask(() => {
            if (
              instanceRef.current === instance &&
              controlledRef.current !== undefined &&
              instance.checked !== controlledRef.current
            ) {
              instance.setChecked(controlledRef.current, { emit: false });
            }
          });
        }
      },
    });
    instanceRef.current = instance;

    return () => {
      instance.destroy();
      el.replaceChildren();
      instanceRef.current = null;
    };
    // Structural mount dependencies only; dynamic state synced imperatively below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label, description, name, value, showIcon, id]);

  React.useEffect(() => {
    if (checked !== undefined && instanceRef.current && instanceRef.current.checked !== checked) {
      instanceRef.current.setChecked(checked, { emit: false });
    }
  }, [checked]);

  React.useEffect(() => {
    instanceRef.current?.setDisabled(disabled);
  }, [disabled]);

  return (
    <div
      ref={mergeRefs(hostRef, ref)}
      data-glg-component="switch"
      className={cn('glg-switch', className)}
      {...rest}
    />
  );
}

// ============================================================================
// 2. GlassCheckbox (Verb: Tick)
// ============================================================================

export interface GlassCheckboxProps
  extends Omit<React.LabelHTMLAttributes<HTMLLabelElement>, 'onChange' | 'defaultChecked'> {
  /** Controlled checked state. */
  checked?: boolean;
  /** Uncontrolled initial checked state. Default `false`. */
  defaultChecked?: boolean;
  /** Indeterminate (`aria-checked="mixed"`) state. */
  indeterminate?: boolean;
  /** Fired whenever checked state changes. */
  onCheckedChange?: (checked: boolean) => void;
  /** Alias for `onCheckedChange`. */
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  description?: string;
  name?: string;
  value?: string;
  id?: string;
  ref?: React.Ref<HTMLLabelElement>;
}

export function GlassCheckbox({
  checked,
  defaultChecked = false,
  indeterminate = false,
  onCheckedChange,
  onChange,
  disabled = false,
  label = '',
  description = '',
  name = '',
  value = 'on',
  id,
  className,
  ref,
  ...rest
}: GlassCheckboxProps) {
  const hostRef = React.useRef<HTMLLabelElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassCheckbox | null>(null);
  const controlledRef = React.useRef(checked);
  controlledRef.current = checked;
  const callbacksRef = React.useRef({ onCheckedChange, onChange });
  callbacksRef.current = { onCheckedChange, onChange };

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassCheckbox(el, {
      checked: checked ?? defaultChecked,
      indeterminate,
      disabled,
      label,
      description,
      name,
      value,
      id,
      onChange: (next: boolean) => {
        callbacksRef.current.onCheckedChange?.(next);
        callbacksRef.current.onChange?.(next);
        if (controlledRef.current !== undefined && controlledRef.current !== next) {
          queueMicrotask(() => {
            if (
              instanceRef.current === instance &&
              controlledRef.current !== undefined &&
              instance.checked !== controlledRef.current
            ) {
              instance.setChecked(controlledRef.current, { emit: false });
            }
          });
        }
      },
    });
    instanceRef.current = instance;

    return () => {
      instance.destroy();
      el.replaceChildren();
      instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label, description, name, value, id]);

  React.useEffect(() => {
    if (checked !== undefined && instanceRef.current && instanceRef.current.checked !== checked) {
      instanceRef.current.setChecked(checked, { emit: false });
    }
  }, [checked]);

  React.useEffect(() => {
    if (instanceRef.current && instanceRef.current.indeterminate !== indeterminate) {
      instanceRef.current.setIndeterminate(indeterminate, { emit: false });
    }
  }, [indeterminate]);

  React.useEffect(() => {
    instanceRef.current?.setDisabled(disabled);
  }, [disabled]);

  return (
    <label
      ref={mergeRefs(hostRef, ref)}
      data-glg-component="checkbox"
      className={cn('glg-checkbox', className)}
      {...rest}
    />
  );
}

// ============================================================================
// 3. GlassSlider (Verb: Slide)
// ============================================================================

export interface GlassSliderProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'onInput' | 'defaultValue'> {
  min?: number;
  max?: number;
  step?: number;
  largeStep?: number;
  /** Controlled numeric value. */
  value?: number;
  /** Uncontrolled initial numeric value. */
  defaultValue?: number;
  /** Fired continuously during drag/scrub and keyboard stepping. */
  onValueChange?: (value: number) => void;
  /** Fired when user finishes dragging or commits via keyboard. */
  onValueCommit?: (value: number) => void;
  /** Alias for `onValueChange`. */
  onInput?: (value: number) => void;
  /** Alias for `onValueCommit`. */
  onChange?: (value: number) => void;
  disabled?: boolean;
  label?: string;
  unit?: string;
  name?: string;
  showTicks?: boolean;
  showValue?: boolean;
  formatValue?: (value: number) => string;
  id?: string;
  ref?: React.Ref<HTMLDivElement>;
}

export function GlassSlider({
  min = 0,
  max = 100,
  step = 1,
  largeStep,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  onInput,
  onChange,
  disabled = false,
  label = '',
  unit = '',
  name = '',
  showTicks = false,
  showValue = true,
  formatValue,
  id,
  className,
  ref,
  ...rest
}: GlassSliderProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassSlider | null>(null);
  const callbacksRef = React.useRef({ onValueChange, onValueCommit, onInput, onChange, formatValue });
  callbacksRef.current = { onValueChange, onValueCommit, onInput, onChange, formatValue };

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassSlider(el, {
      min,
      max,
      step,
      largeStep,
      value: value ?? defaultValue ?? min + (max - min) * 0.5,
      disabled,
      label,
      unit,
      name,
      showTicks,
      showValue,
      formatValue: (v: number) =>
        callbacksRef.current.formatValue
          ? callbacksRef.current.formatValue(v)
          : unit
            ? `${v}${unit}`
            : String(v),
      id,
      onInput: (next: number) => {
        callbacksRef.current.onValueChange?.(next);
        callbacksRef.current.onInput?.(next);
      },
      onChange: (next: number) => {
        callbacksRef.current.onValueCommit?.(next);
        callbacksRef.current.onChange?.(next);
      },
    });
    instanceRef.current = instance;

    return () => {
      instance.destroy();
      el.replaceChildren();
      instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label, unit, name, showTicks, showValue, id, largeStep]);

  React.useEffect(() => {
    instanceRef.current?.setRange(min, max, step);
  }, [min, max, step]);

  React.useEffect(() => {
    if (value !== undefined && instanceRef.current && instanceRef.current.value !== value) {
      instanceRef.current.setValue(value, { emit: false });
    }
  }, [value]);

  React.useEffect(() => {
    instanceRef.current?.setDisabled(disabled);
  }, [disabled]);

  return (
    <div
      ref={mergeRefs(hostRef, ref)}
      data-glg-component="slider"
      className={cn('glg-slider', className)}
      {...rest}
    />
  );
}

// ============================================================================
// 4. GlassCounter (Verb: Slide / Count)
// ============================================================================

export interface GlassCounterProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  min?: number;
  max?: number;
  step?: number;
  /** Controlled numeric value. */
  value?: number;
  /** Uncontrolled initial numeric value. */
  defaultValue?: number;
  /** Fired whenever the stepped value changes. */
  onValueChange?: (value: number) => void;
  /** Alias for `onValueChange`. */
  onChange?: (value: number) => void;
  disabled?: boolean;
  label?: string;
  unit?: string;
  name?: string;
  formatValue?: (value: number) => string;
  id?: string;
  ref?: React.Ref<HTMLDivElement>;
}

export function GlassCounter({
  min = 0,
  max = 99,
  step = 1,
  value,
  defaultValue,
  onValueChange,
  onChange,
  disabled = false,
  label = '',
  unit = '',
  name = '',
  formatValue,
  id,
  className,
  ref,
  ...rest
}: GlassCounterProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassCounter | null>(null);
  const callbacksRef = React.useRef({ onValueChange, onChange, formatValue });
  callbacksRef.current = { onValueChange, onChange, formatValue };

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassCounter(el, {
      min,
      max,
      step,
      value: value ?? defaultValue ?? min,
      disabled,
      label,
      unit,
      name,
      formatValue: (v: number) =>
        callbacksRef.current.formatValue ? callbacksRef.current.formatValue(v) : String(v),
      id,
      onChange: (next: number) => {
        callbacksRef.current.onValueChange?.(next);
        callbacksRef.current.onChange?.(next);
      },
    });
    instanceRef.current = instance;

    return () => {
      instance.destroy();
      el.replaceChildren();
      instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [min, max, step, label, unit, name, id]);

  React.useEffect(() => {
    if (value !== undefined && instanceRef.current && instanceRef.current.value !== value) {
      instanceRef.current.setValue(value, { emit: false });
    }
  }, [value]);

  React.useEffect(() => {
    instanceRef.current?.setDisabled(disabled);
  }, [disabled]);

  return (
    <div
      ref={mergeRefs(hostRef, ref)}
      data-glg-component="counter"
      className={cn('glg-counter', className)}
      {...rest}
    />
  );
}

// ============================================================================
// 5. GlassInput (Verb: Type)
// ============================================================================

export interface GlassInputHandle {
  focus: () => void;
  clear: (opts?: { focus?: boolean }) => void;
  setError: (message: string) => void;
  clearError: () => void;
  getValue: () => string;
}

export interface GlassInputProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'onInput' | 'defaultValue'> {
  /** M3 text field surface style (`'outlined'` or `'filled'`). Default `'outlined'`. */
  variant?: 'outlined' | 'filled';
  /** Field height (`'md'` 48px or `'lg'` 56px). Default `'lg'`. */
  size?: 'md' | 'lg';
  type?: React.HTMLInputTypeAttribute;
  label?: string;
  placeholder?: string;
  /** Controlled text value. */
  value?: string;
  /** Uncontrolled initial text value. */
  defaultValue?: string;
  helper?: string;
  /** Error message (setting a new non-empty string triggers damped invalid shake). */
  error?: string;
  name?: string;
  autoComplete?: string;
  leadingIcon?: string;
  trailingIcon?: string;
  /** Show budding optical droplet clear button when non-empty. Default `true`. */
  clearable?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  maxLength?: number;
  id?: string;
  /** Fired continuously on every keystroke or clear. */
  onValueChange?: (value: string) => void;
  /** Alias for `onValueChange` (live input). */
  onInput?: (value: string) => void;
  /** Fired on native change commit or clear. */
  onChange?: (value: string) => void;
  /** Fired when user taps the budding droplet clear button. */
  onClear?: () => void;
  inputRef?: React.RefObject<GlassInputHandle | null>;
  ref?: React.Ref<HTMLDivElement>;
}

export function GlassInput({
  variant = 'outlined',
  size = 'lg',
  type = 'text',
  label = '',
  placeholder = '',
  value,
  defaultValue = '',
  helper = '',
  error = '',
  name = '',
  autoComplete = '',
  leadingIcon = '',
  trailingIcon = '',
  clearable = true,
  disabled = false,
  readOnly = false,
  required = false,
  maxLength,
  id,
  onValueChange,
  onInput,
  onChange,
  onClear,
  inputRef,
  className,
  ref,
  ...rest
}: GlassInputProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassInput | null>(null);
  const lastErrorRef = React.useRef<string>(error);
  const callbacksRef = React.useRef({ onValueChange, onInput, onChange, onClear });
  callbacksRef.current = { onValueChange, onInput, onChange, onClear };

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassInput(el, {
      variant,
      size,
      type,
      label,
      placeholder,
      value: value ?? defaultValue,
      helper,
      error,
      name,
      autocomplete: autoComplete,
      leadingIcon,
      trailingIcon,
      clearable,
      disabled,
      readOnly,
      required,
      maxLength,
      id,
      onInput: (next: string) => {
        callbacksRef.current.onValueChange?.(next);
        callbacksRef.current.onInput?.(next);
      },
      onChange: (next: string) => {
        callbacksRef.current.onChange?.(next);
      },
      onClear: () => {
        callbacksRef.current.onClear?.();
      },
    });
    instanceRef.current = instance;
    lastErrorRef.current = error;

    if (inputRef) {
      inputRef.current = {
        focus: () => instance.focus(),
        clear: (opts) => instance.clear(opts),
        setError: (msg) => instance.setError(msg),
        clearError: () => instance.clearError(),
        getValue: () => instance.value,
      };
    }

    return () => {
      instance.destroy();
      el.replaceChildren();
      instanceRef.current = null;
      if (inputRef) inputRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    variant,
    size,
    type,
    label,
    placeholder,
    helper,
    name,
    autoComplete,
    leadingIcon,
    trailingIcon,
    clearable,
    readOnly,
    required,
    maxLength,
    id,
  ]);

  React.useEffect(() => {
    if (value !== undefined && instanceRef.current && instanceRef.current.value !== value) {
      instanceRef.current.setValue(value, { emit: false });
    }
  }, [value]);

  React.useEffect(() => {
    if (!instanceRef.current || error === lastErrorRef.current) return;
    lastErrorRef.current = error;
    if (error) instanceRef.current.setError(error);
    else instanceRef.current.clearError();
  }, [error]);

  React.useEffect(() => {
    instanceRef.current?.setDisabled(disabled);
  }, [disabled]);

  return (
    <div
      ref={mergeRefs(hostRef, ref)}
      data-glg-component="input"
      className={cn(
        'glg-input-field',
        `glg-input-field--${variant}`,
        `glg-input-field--${size}`,
        className
      )}
      {...rest}
    />
  );
}

// ============================================================================
// 6. GlassSearch (Verb: Search)
// ============================================================================

export interface GlassSearchItem {
  id?: string;
  label: string;
  subtitle?: string;
  badge?: string;
  description?: string;
  category?: string;
  scope?: string;
  icon?: string;
  shortcut?: string;
  [key: string]: unknown;
}

export interface GlassSearchScope {
  id: string;
  label: string;
  icon?: string;
}

export interface GlassSearchHandle {
  open: () => void;
  close: () => void;
  clear: (opts?: { focus?: boolean }) => void;
  focus: () => void;
  setScope: (scopeId: string) => void;
}

export interface GlassSearchProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSelect' | 'defaultValue'> {
  placeholder?: string;
  label?: string;
  /** Controlled search query string. */
  value?: string;
  /** Uncontrolled initial search query string. */
  defaultValue?: string;
  /** Quick-result entries filtered automatically unless `onSearch` returns custom items. */
  items?: GlassSearchItem[];
  /** Budding scope filter chips shown inside the search droplet layer. */
  scopes?: GlassSearchScope[];
  /** Controlled active scope id. */
  activeScope?: string;
  /** Uncontrolled initial active scope id. */
  defaultScope?: string;
  emptyText?: string;
  openOnFocus?: boolean;
  maxResults?: number;
  id?: string;
  /** Fired when query text updates. */
  onValueChange?: (query: string) => void;
  /** Optional sync or async query handler returning matching `GlassSearchItem[]`. */
  onSearch?: (query: string, scope: string) => GlassSearchItem[] | Promise<GlassSearchItem[]>;
  /** Fired when a quick result is selected via click or Enter. */
  onSelect?: (item: GlassSearchItem) => void;
  /** Fired when the active budding scope chip changes. */
  onScopeChange?: (scopeId: string) => void;
  searchRef?: React.RefObject<GlassSearchHandle | null>;
  ref?: React.Ref<HTMLDivElement>;
}

export function GlassSearch({
  placeholder = 'Search workspace…',
  label = 'Search',
  value,
  defaultValue = '',
  items = [],
  scopes = [],
  activeScope,
  defaultScope,
  emptyText = 'No matching results',
  openOnFocus = true,
  maxResults = 8,
  id,
  onValueChange,
  onSearch,
  onSelect,
  onScopeChange,
  searchRef,
  className,
  ref,
  ...rest
}: GlassSearchProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassSearch | null>(null);
  const callbacksRef = React.useRef({ onValueChange, onSearch, onSelect, onScopeChange });
  callbacksRef.current = { onValueChange, onSearch, onSelect, onScopeChange };

  const hasOnSearch = Boolean(onSearch);

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassSearch(el, {
      placeholder,
      label,
      value: value ?? defaultValue,
      items,
      scopes,
      activeScope: activeScope ?? defaultScope ?? scopes[0]?.id ?? 'all',
      emptyText,
      openOnFocus,
      maxResults,
      id,
      onSearch: hasOnSearch
        ? (q: string, scope: string) => callbacksRef.current.onSearch!(q, scope)
        : undefined,
      onSelect: (item: GlassSearchItem) => callbacksRef.current.onSelect?.(item),
      onScopeChange: (scopeId: string) => callbacksRef.current.onScopeChange?.(scopeId),
    });
    instanceRef.current = instance;

    if (searchRef) {
      searchRef.current = {
        open: () => instance.open(),
        close: () => instance.close(),
        clear: (opts) => instance.clear(opts),
        focus: () => instance.focus(),
        setScope: (scopeId) => instance.setScope(scopeId),
      };
    }

    const onSearchEvt = (e: Event) => {
      const detail = (e as CustomEvent<{ query: string }>).detail;
      if (detail) callbacksRef.current.onValueChange?.(detail.query);
    };
    el.addEventListener('search', onSearchEvt);

    return () => {
      el.removeEventListener('search', onSearchEvt);
      instance.destroy();
      el.replaceChildren();
      instanceRef.current = null;
      if (searchRef) searchRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeholder, label, emptyText, openOnFocus, maxResults, id, hasOnSearch]);

  React.useEffect(() => {
    instanceRef.current?.setItems(items);
  }, [items]);

  React.useEffect(() => {
    instanceRef.current?.setScopes(scopes);
  }, [scopes]);

  React.useEffect(() => {
    if (activeScope !== undefined && instanceRef.current) {
      instanceRef.current.setScope(activeScope);
    }
  }, [activeScope]);

  React.useEffect(() => {
    if (value === undefined || !instanceRef.current) return;
    const inputEl = hostRef.current?.querySelector<HTMLInputElement>('.glg-search-input');
    if (inputEl && inputEl.value !== value) {
      inputEl.value = value;
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }, [value]);

  return (
    <div
      ref={mergeRefs(hostRef, ref)}
      data-glg-component="search"
      className={cn('glg-search-root', className)}
      {...rest}
    />
  );
}

// ============================================================================
// 7. GlassDateReel (Verb: Roll)
// ============================================================================

export interface GlassDateReelColumn {
  key: string;
  label?: string;
  items: Array<string | number | { value: string | number; label?: string }>;
  value?: string | number;
}

export interface GlassDateReelChangeDetail {
  date: Date | null;
  values: Record<string, string | number>;
  formatted: string;
}

export interface GlassDateReelHandle {
  getDate: () => Date | null;
  setDate: (date: Date | string, opts?: { emit?: boolean; snap?: boolean }) => void;
  setColumnValue: (key: string, val: string | number, opts?: { emit?: boolean; snap?: boolean }) => void;
}

export interface GlassDateReelProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** Picker mode (`'date'`, `'time'`, or `'custom'`). Default `'date'`. */
  mode?: 'date' | 'time' | 'custom';
  /** Controlled Date or ISO string value (for `'date'` / `'time'` modes). */
  value?: Date | string;
  /** Alias for `value`. */
  date?: Date | string;
  /** Uncontrolled initial Date or ISO string value. */
  defaultValue?: Date | string;
  /** Custom reel columns when `mode="custom"`. */
  columns?: GlassDateReelColumn[];
  title?: string;
  showHeader?: boolean;
  minYear?: number;
  maxYear?: number;
  hour24?: boolean;
  minuteStep?: number;
  itemHeight?: number;
  disabled?: boolean;
  id?: string;
  /** Fired when any wheel snaps to a new value. */
  onValueChange?: (detail: GlassDateReelChangeDetail) => void;
  /** Alias for `onValueChange`. */
  onChange?: (detail: GlassDateReelChangeDetail) => void;
  reelRef?: React.RefObject<GlassDateReelHandle | null>;
  ref?: React.Ref<HTMLDivElement>;
}

export function GlassDateReel({
  mode = 'date',
  value,
  date,
  defaultValue,
  columns,
  title,
  showHeader = true,
  minYear,
  maxYear,
  hour24 = false,
  minuteStep = 1,
  itemHeight = 40,
  disabled = false,
  id,
  onValueChange,
  onChange,
  reelRef,
  className,
  ref,
  ...rest
}: GlassDateReelProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassDateReel | null>(null);
  const callbacksRef = React.useRef({ onValueChange, onChange });
  callbacksRef.current = { onValueChange, onChange };

  const controlledDate = value ?? date;
  const columnsKey = columns ? JSON.stringify(columns) : '';

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassDateReel(el, {
      mode,
      date: controlledDate ?? defaultValue,
      columns,
      title,
      showHeader,
      minYear,
      maxYear,
      hour24,
      minuteStep,
      itemHeight,
      disabled,
      id,
      onChange: (detail: GlassDateReelChangeDetail) => {
        callbacksRef.current.onValueChange?.(detail);
        callbacksRef.current.onChange?.(detail);
      },
    });
    instanceRef.current = instance;

    if (reelRef) {
      reelRef.current = {
        getDate: () => instance.getDate(),
        setDate: (d, opts) => instance.setDate(d, opts),
        setColumnValue: (k, v, opts) => instance.setColumnValue(k, v, opts),
      };
    }

    return () => {
      instance.destroy();
      el.replaceChildren();
      instanceRef.current = null;
      if (reelRef) reelRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, columnsKey, title, showHeader, minYear, maxYear, hour24, minuteStep, itemHeight, id]);

  const controlledTimestamp =
    controlledDate !== undefined ? new Date(controlledDate).getTime() : Number.NaN;

  React.useEffect(() => {
    if (Number.isNaN(controlledTimestamp) || !instanceRef.current) return;
    const current = instanceRef.current.getDate();
    if (!current || Math.abs(current.getTime() - controlledTimestamp) >= 1000) {
      instanceRef.current.setDate(new Date(controlledTimestamp), { emit: false });
    }
  }, [controlledTimestamp]);

  React.useEffect(() => {
    instanceRef.current?.setDisabled(disabled);
  }, [disabled]);

  return (
    <div
      ref={mergeRefs(hostRef, ref)}
      data-glg-component="date-reel"
      className={cn('glg-date-reel', className)}
      {...rest}
    />
  );
}
