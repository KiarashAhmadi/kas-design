'use client';

/**
 * Google Liquid Glass — React 19 Overlays & Transitions (8 Verbs, 10 Components + useToast)
 *
 * Zero external UI/a11y dependencies (NO Radix, NO Base UI, NO framer-motion).
 * Wraps `@/lib/google-liquid-glass/components/overlays.js` & core `a11y.js` directly,
 * using React `createPortal` cleanly so React reconciler & vanilla optical engine
 * never collide on portaled DOM nodes:
 *   - Unified Engine:     GlassPopup
 *   - Choose:             GlassSelect
 *   - Command:            GlassDropdownMenu, GlassMenu
 *   - Unfold:             GlassPopover
 *   - Rise:               GlassDialog (M3 trailing-right sentence-case verbs!)
 *   - Expand:             GlassAccordion
 *   - Arrive:             GlassToaster + useToast
 *   - Browse:             GlassCarousel
 *   - Sweep:              sweepPage
 */

import * as React from 'react';
import { createPortal } from 'react-dom';
import { attachGlassRipple } from '@/lib/google-liquid-glass/core/index.js';
import {
  GlassAccordion as VanillaGlassAccordion,
  GlassCarousel as VanillaGlassCarousel,
  GlassDialog as VanillaGlassDialog,
  GlassDropdownMenu as VanillaGlassDropdownMenu,
  GlassMenu as VanillaGlassMenu,
  GlassPopover as VanillaGlassPopover,
  GlassPopup as VanillaGlassPopup,
  GlassSelect as VanillaGlassSelect,
  GlassToaster as VanillaGlassToaster,
  sweepPage as vanillaSweepPage,
} from '@/lib/google-liquid-glass/components/overlays.js';
import { cn, mergeRefs } from './provider';

function useHydrated(): boolean {
  const [hydrated, setHydrated] = React.useState(false);
  React.useEffect(() => {
    setHydrated(true);
  }, []);
  return hydrated;
}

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
// Shared Overlay Types
// ============================================================================

export type PopupPlacement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'left'
  | 'left-start'
  | 'left-end'
  | 'right'
  | 'right-start'
  | 'right-end';

export interface GlassMenuItem {
  id?: string;
  type?: 'item' | 'checkbox' | 'radio' | 'separator' | 'label';
  label?: string;
  icon?: string;
  shortcut?: string;
  variant?: 'default' | 'destructive' | 'error';
  checked?: boolean;
  disabled?: boolean;
  closeOnSelect?: boolean;
  children?: GlassMenuItem[];
  onSelect?: (item: GlassMenuItem, index: number) => void;
}

// ============================================================================
// 1. GlassPopup (Unified Anchored Overlay Engine)
// ============================================================================

export interface GlassPopupHandle {
  open: (virtualPoint?: { x: number; y: number; width?: number; height?: number } | null) => void;
  close: (opts?: { reason?: string; restoreFocus?: boolean }) => void;
  toggle: () => void;
  reposition: () => void;
  isOpen: () => boolean;
}

export interface GlassPopupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, reason?: string) => void;
  /** Inline trigger element (alternative to external `anchorRef`). */
  trigger?: React.ReactNode;
  /** External anchor element ref when trigger is rendered separately. */
  anchorRef?: React.RefObject<HTMLElement | null>;
  placement?: PopupPlacement;
  offset?: number;
  viewportPadding?: number;
  flip?: boolean;
  shift?: boolean;
  matchWidth?: boolean;
  triggerMode?: 'click' | 'hover' | 'focus' | 'manual';
  openDelay?: number;
  closeDelay?: number;
  dismissOnOutside?: boolean;
  dismissOnEscape?: boolean;
  restoreFocus?: boolean;
  /** Portal floating surface into `document.body` via React `createPortal`. Default `true`. */
  portal?: boolean;
  /** Enable WebGL2 `smin` + SVG optical liquid neck bridge to the anchor. */
  liquidNeck?: boolean;
  neckStrength?: number;
  zIndex?: number;
  surfaceClassName?: string;
  role?: React.AriaRole;
  popupRef?: React.RefObject<GlassPopupHandle | null>;
  ref?: React.Ref<HTMLDivElement>;
}

export function GlassPopup({
  open,
  defaultOpen = false,
  onOpenChange,
  trigger,
  anchorRef,
  placement = 'bottom-start',
  offset = 8,
  viewportPadding = 12,
  flip = true,
  shift = true,
  matchWidth = false,
  triggerMode = 'click',
  openDelay = 80,
  closeDelay = 140,
  dismissOnOutside = true,
  dismissOnEscape = true,
  restoreFocus = true,
  portal = true,
  liquidNeck = false,
  neckStrength = 0.78,
  zIndex,
  surfaceClassName,
  role,
  popupRef,
  className,
  children,
  ref,
  ...rest
}: GlassPopupProps) {
  const hydrated = useHydrated();
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const triggerWrapRef = React.useRef<HTMLSpanElement | null>(null);
  const surfaceRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassPopup | null>(null);
  const onOpenChangeRef = React.useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;

  React.useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;

    const anchorEl =
      anchorRef?.current ??
      (triggerWrapRef.current?.firstElementChild as HTMLElement | null) ??
      triggerWrapRef.current;

    const instance = new VanillaGlassPopup(rootRef.current ?? surface, {
      anchor: anchorEl,
      surface,
      placement,
      offset,
      viewportPadding,
      flip,
      shift,
      matchWidth,
      triggerMode,
      openDelay,
      closeDelay,
      dismissOnOutside,
      dismissOnEscape,
      restoreFocus,
      portal: false, // React createPortal owns body mounting safely
      liquidNeck,
      neckStrength,
      zIndex,
      role,
      onOpen: () => onOpenChangeRef.current?.(true, 'open'),
      onClose: (_popup: unknown, reason?: string) => onOpenChangeRef.current?.(false, reason),
    });
    instanceRef.current = instance;

    if (popupRef) {
      popupRef.current = {
        open: (pt) => instance.open(pt),
        close: (opts) => instance.close(opts),
        toggle: () => instance.toggle(),
        reposition: () => instance.reposition(),
        isOpen: () => instance.isOpen,
      };
    }

    if (open ?? defaultOpen) {
      instance.open();
    }

    return () => {
      instance.destroy();
      instanceRef.current = null;
      if (popupRef) popupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    hydrated,
    placement,
    offset,
    viewportPadding,
    flip,
    shift,
    matchWidth,
    triggerMode,
    openDelay,
    closeDelay,
    dismissOnOutside,
    dismissOnEscape,
    restoreFocus,
    portal,
    liquidNeck,
    neckStrength,
    zIndex,
    role,
  ]);

  React.useEffect(() => {
    if (open === undefined || !instanceRef.current) return;
    if (open && !instanceRef.current.isOpen) instanceRef.current.open();
    else if (!open && instanceRef.current.isOpen) instanceRef.current.close({ reason: 'prop' });
  }, [open]);

  const surfaceNode = (
    <div
      ref={surfaceRef}
      role={role}
      data-glg-popup-surface=""
      className={cn('glg-popup-surface glg-glass-overlay', surfaceClassName)}
    >
      {children}
    </div>
  );

  return (
    <div
      ref={mergeRefs(rootRef, ref)}
      data-glg-component="popup"
      className={cn('glg-popup-root', className)}
      {...rest}
    >
      {trigger !== undefined && (
        <span ref={triggerWrapRef} data-glg-popup-trigger="" className="inline-flex">
          {trigger}
        </span>
      )}
      {portal && hydrated ? createPortal(surfaceNode, document.body) : surfaceNode}
    </div>
  );
}

// ============================================================================
// 2. GlassSelect (Verb: Choose)
// ============================================================================

export interface GlassSelectOption {
  value: string;
  label: string;
  icon?: string;
  description?: string;
  disabled?: boolean;
}

export interface GlassSelectProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  options: Array<string | GlassSelectOption>;
  /** Controlled selected value. */
  value?: string;
  /** Uncontrolled initial selected value. */
  defaultValue?: string;
  onValueChange?: (value: string, option: GlassSelectOption, index: number) => void;
  /** Alias for `onValueChange`. */
  onChange?: (value: string, option: GlassSelectOption, index: number) => void;
  label?: string;
  placeholder?: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg';
  placement?: PopupPlacement;
  liquidNeck?: boolean;
  disabled?: boolean;
  ref?: React.Ref<HTMLDivElement>;
}

export function GlassSelect({
  options,
  value,
  defaultValue,
  onValueChange,
  onChange,
  label,
  placeholder = 'Select an option',
  name = '',
  size = 'md',
  placement = 'bottom-start',
  liquidNeck = true,
  disabled = false,
  className,
  ref,
  ...rest
}: GlassSelectProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassSelect | null>(null);
  const syncingRef = React.useRef(false);
  const callbacksRef = React.useRef({ onValueChange, onChange });
  callbacksRef.current = { onValueChange, onChange };

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    if (label) {
      const labelEl = document.createElement('span');
      labelEl.className = 'glg-select-label';
      labelEl.textContent = label;
      el.appendChild(labelEl);
    }

    const instance = new VanillaGlassSelect(el, {
      options,
      value: value ?? defaultValue,
      placeholder,
      placement,
      liquidNeck,
      disabled,
      name,
      onChange: (nextVal: string, option: GlassSelectOption, idx: number) => {
        if (syncingRef.current) return;
        callbacksRef.current.onValueChange?.(nextVal, option, idx);
        callbacksRef.current.onChange?.(nextVal, option, idx);
      },
    });
    instanceRef.current = instance;

    return () => {
      instance.destroy();
      el.replaceChildren();
      instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label, placeholder, placement, liquidNeck, name]);

  React.useEffect(() => {
    instanceRef.current?.setOptions(options);
  }, [options]);

  React.useEffect(() => {
    if (value === undefined || !instanceRef.current) return;
    if (instanceRef.current.getValue() !== value) {
      syncingRef.current = true;
      try {
        instanceRef.current.select(value);
      } finally {
        syncingRef.current = false;
      }
    }
  }, [value]);

  React.useEffect(() => {
    instanceRef.current?.setDisabled(disabled);
  }, [disabled]);

  return (
    <div
      ref={mergeRefs(hostRef, ref)}
      data-glg-component="select"
      className={cn(
        'glg-select',
        size === 'sm' && 'glg-select-sm',
        size === 'lg' && 'glg-select-lg',
        className
      )}
      {...rest}
    />
  );
}

// ============================================================================
// 3. GlassDropdownMenu (Verb: Command)
// ============================================================================

export interface GlassDropdownMenuProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  items: GlassMenuItem[];
  /** Custom trigger element; omit to render a styled M3 glass/tonal button from `triggerLabel`. */
  trigger?: React.ReactNode;
  triggerLabel?: string;
  triggerIcon?: string;
  triggerVariant?: 'clear' | 'tinted' | 'filled' | 'tonal' | 'outlined' | 'text';
  showChevron?: boolean;
  placement?: PopupPlacement;
  liquidNeck?: boolean;
  closeOnSelect?: boolean;
  onSelect?: (item: GlassMenuItem, index: number) => void;
  menuClassName?: string;
  ref?: React.Ref<HTMLDivElement>;
}

export function GlassDropdownMenu({
  items,
  trigger,
  triggerLabel = 'Actions',
  triggerIcon,
  triggerVariant = 'tonal',
  showChevron = true,
  placement = 'bottom-start',
  liquidNeck = true,
  closeOnSelect = true,
  onSelect,
  menuClassName,
  className,
  ref,
  ...rest
}: GlassDropdownMenuProps) {
  const hydrated = useHydrated();
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const triggerSlotRef = React.useRef<HTMLSpanElement | null>(null);
  const menuRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassDropdownMenu | null>(null);
  const onSelectRef = React.useRef(onSelect);
  onSelectRef.current = onSelect;

  React.useEffect(() => {
    const root = rootRef.current;
    const menu = menuRef.current;
    if (!root || !menu) return;

    const triggerEl =
      (triggerSlotRef.current?.querySelector('button, a, [role="button"]') as HTMLElement | null) ??
      (triggerSlotRef.current?.firstElementChild as HTMLElement | null);

    const instance = new VanillaGlassDropdownMenu(root, {
      trigger: triggerEl,
      menu,
      items,
      placement,
      liquidNeck,
      closeOnSelect,
      onSelect: (item: GlassMenuItem, idx: number) => onSelectRef.current?.(item, idx),
    });
    instanceRef.current = instance;

    return () => {
      instance.destroy();
      menu.replaceChildren();
      instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, placement, liquidNeck, closeOnSelect]);

  React.useEffect(() => {
    instanceRef.current?.setItems(items);
  }, [items]);

  const menuNode = (
    <div
      ref={menuRef}
      role="menu"
      className={cn('glg-menu glg-glass-overlay', menuClassName)}
    />
  );

  return (
    <div
      ref={mergeRefs(rootRef, ref)}
      data-glg-component="dropdown-menu"
      className={cn('glg-dropdown', className)}
      {...rest}
    >
      <span ref={triggerSlotRef} className="inline-flex">
        {trigger ?? (
          <button
            type="button"
            data-glg-dropdown-trigger=""
            className={cn('glg-btn', `glg-btn-${triggerVariant}`)}
          >
            {renderMaterialIcon(triggerIcon)}
            <span>{triggerLabel}</span>
            {showChevron && renderMaterialIcon('expand_more')}
          </button>
        )}
      </span>
      {hydrated ? createPortal(menuNode, document.body) : null}
    </div>
  );
}

// ============================================================================
// 4. GlassPopover (Verb: Unfold)
// ============================================================================

export interface GlassPopoverProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  triggerLabel?: string;
  triggerIcon?: string;
  triggerVariant?: 'clear' | 'tinted' | 'filled' | 'tonal' | 'outlined' | 'text';
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  closable?: boolean;
  footer?: React.ReactNode;
  placement?: PopupPlacement;
  triggerMode?: 'click' | 'hover' | 'focus' | 'manual';
  liquidNeck?: boolean;
  autoFocus?: boolean;
  trapFocus?: boolean;
  surfaceClassName?: string;
  ref?: React.Ref<HTMLDivElement>;
}

export function GlassPopover({
  open,
  defaultOpen = false,
  onOpenChange,
  trigger,
  triggerLabel = 'Details',
  triggerIcon,
  triggerVariant = 'outlined',
  title,
  subtitle,
  icon,
  closable = true,
  footer,
  placement = 'bottom-start',
  triggerMode = 'click',
  liquidNeck = true,
  autoFocus = true,
  trapFocus = false,
  surfaceClassName,
  className,
  children,
  ref,
  ...rest
}: GlassPopoverProps) {
  const hydrated = useHydrated();
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const triggerSlotRef = React.useRef<HTMLSpanElement | null>(null);
  const surfaceRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassPopover | null>(null);
  const titleId = React.useId();
  const onOpenChangeRef = React.useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;

  React.useEffect(() => {
    const root = rootRef.current;
    const surface = surfaceRef.current;
    if (!root || !surface) return;

    const triggerEl =
      (triggerSlotRef.current?.querySelector('button, a, [role="button"]') as HTMLElement | null) ??
      (triggerSlotRef.current?.firstElementChild as HTMLElement | null);

    // Leave title/content blank so VanillaGlassPopover preserves React JSX children cleanly
    const instance = new VanillaGlassPopover(root, {
      trigger: triggerEl,
      surface,
      placement,
      triggerMode,
      liquidNeck,
      autoFocus,
      trapFocus,
      title: '',
      subtitle: '',
      content: null,
      footer: null,
    });
    instanceRef.current = instance;

    const onOpenEvt = () => onOpenChangeRef.current?.(true);
    const onCloseEvt = () => onOpenChangeRef.current?.(false);
    surface.addEventListener('glg:open', onOpenEvt);
    surface.addEventListener('glg:close', onCloseEvt);

    if (open ?? defaultOpen) {
      instance.open();
    }

    return () => {
      surface.removeEventListener('glg:open', onOpenEvt);
      surface.removeEventListener('glg:close', onCloseEvt);
      instance.destroy();
      instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, placement, triggerMode, liquidNeck, autoFocus, trapFocus]);

  React.useEffect(() => {
    if (open === undefined || !instanceRef.current) return;
    if (open && !instanceRef.current.isOpen) instanceRef.current.open();
    else if (!open && instanceRef.current.isOpen) instanceRef.current.close();
  }, [open]);

  const surfaceNode = (
    <div
      ref={surfaceRef}
      data-glg-popover-surface=""
      aria-labelledby={title ? titleId : undefined}
      className={cn('glg-popover glg-glass-overlay', surfaceClassName)}
    >
      {(title || subtitle || closable) && (
        <div className="glg-popover-header">
          <div className="glg-popover-heading">
            {renderMaterialIcon(icon, 'glg-popover-icon')}
            <div>
              {title && (
                <h3 id={titleId} className="glg-popover-title">
                  {title}
                </h3>
              )}
              {subtitle && <p className="glg-popover-subtitle">{subtitle}</p>}
            </div>
          </div>
          {closable && (
            <button
              type="button"
              className="glg-popover-close"
              data-glg-popover-close=""
              aria-label="Close popover"
            >
              {renderMaterialIcon('close')}
            </button>
          )}
        </div>
      )}
      <div className="glg-popover-body">{children}</div>
      {footer && <div className="glg-popover-footer">{footer}</div>}
    </div>
  );

  return (
    <div
      ref={mergeRefs(rootRef, ref)}
      data-glg-component="popover"
      className={cn('glg-popover-root', className)}
      {...rest}
    >
      <span ref={triggerSlotRef} className="inline-flex">
        {trigger ?? (
          <button
            type="button"
            data-glg-popover-trigger=""
            className={cn('glg-btn', `glg-btn-${triggerVariant}`)}
          >
            {renderMaterialIcon(triggerIcon)}
            <span>{triggerLabel}</span>
          </button>
        )}
      </span>
      {hydrated ? createPortal(surfaceNode, document.body) : null}
    </div>
  );
}

// ============================================================================
// 5. GlassMenu (Verb: Command — Context Menu + Cascading Submenus)
// ============================================================================

export interface GlassMenuProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  /** `'context'` (right-click / Shift+F10 on children zone) or `'trigger'`. Default `'context'`. */
  mode?: 'context' | 'trigger';
  items: GlassMenuItem[];
  placement?: PopupPlacement;
  liquidNeck?: boolean;
  hoverOpenDelay?: number;
  hoverCloseDelay?: number;
  onSelect?: (item: GlassMenuItem, index: number) => void;
  triggerLabel?: string;
  triggerIcon?: string;
  triggerVariant?: 'clear' | 'tinted' | 'filled' | 'tonal' | 'outlined' | 'text';
  zoneLabel?: string;
  ref?: React.Ref<HTMLDivElement>;
}

export function GlassMenu({
  mode = 'context',
  items,
  placement = 'bottom-start',
  liquidNeck = false,
  hoverOpenDelay = 110,
  hoverCloseDelay = 180,
  onSelect,
  triggerLabel = 'Menu',
  triggerIcon,
  triggerVariant = 'tonal',
  zoneLabel = 'Right-click or press Shift+F10 to open menu',
  className,
  children,
  ref,
  ...rest
}: GlassMenuProps) {
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassMenu | null>(null);
  const onSelectRef = React.useRef(onSelect);
  onSelectRef.current = onSelect;

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const instance = new VanillaGlassMenu(el, {
      mode,
      items,
      placement,
      liquidNeck,
      hoverOpenDelay,
      hoverCloseDelay,
      onSelect: (item: GlassMenuItem, idx: number) => onSelectRef.current?.(item, idx),
    });
    instanceRef.current = instance;

    return () => {
      const createdMenu = instance.rootMenu;
      instance.destroy();
      createdMenu?.remove?.();
      instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, placement, liquidNeck, hoverOpenDelay, hoverCloseDelay]);

  React.useEffect(() => {
    instanceRef.current?.setItems(items);
  }, [items]);

  return (
    <div
      ref={mergeRefs(rootRef, ref)}
      data-glg-component="menu"
      data-glg-menu-mode={mode}
      tabIndex={mode === 'context' ? 0 : undefined}
      className={cn(mode === 'context' ? 'glg-context-zone' : 'glg-menu-root', className)}
      {...rest}
    >
      {children ? (
        children
      ) : mode === 'trigger' ? (
        <button
          type="button"
          data-glg-menu-trigger=""
          className={cn('glg-btn', `glg-btn-${triggerVariant}`)}
        >
          {renderMaterialIcon(triggerIcon)}
          <span>{triggerLabel}</span>
        </button>
      ) : (
        zoneLabel
      )}
    </div>
  );
}

// ============================================================================
// 6. GlassDialog (Verb: Rise — M3 Trailing-Right Sentence-Case Verbs)
// ============================================================================

export interface GlassDialogAction {
  label: string;
  variant?: 'text' | 'outlined' | 'tonal' | 'filled' | 'error' | 'clear' | 'tinted';
  value?: string;
  icon?: string;
  closeOnClick?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export interface GlassDialogProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. */
  defaultOpen?: boolean;
  /** Fired whenever open state changes (Escape, scrim click, or action buttons). */
  onOpenChange?: (open: boolean, result?: string) => void;
  /** Dialog heading in sentence case (e.g. `'Delete draft?'`). */
  title?: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  size?: 'compact' | 'standard' | 'wide';
  /** Enables `role="alertdialog"` and semantic M3 error fill on the trailing-right confirm verb. */
  destructive?: boolean;
  /** Allow dismissing via Escape key. Default `true`. */
  dismissable?: boolean;
  /** Allow dismissing by clicking the backdrop scrim. Default `true`. */
  closeOnBackdrop?: boolean;
  /** Secondary cancel action label (left side of trailing-right row). Set `false` to omit. Default `'Cancel'`. */
  cancelLabel?: string | false;
  /** Primary sentence-case verb label placed trailing-right (e.g. `'Delete draft'`, `'Save changes'`). */
  confirmLabel?: string;
  /** Custom trailing-right action descriptors overriding default Cancel / Confirm pair. */
  actions?: GlassDialogAction[];
  /** Custom footer node replacing the default trailing-right action row. */
  footer?: React.ReactNode;
  onConfirm?: () => void;
  onCancel?: () => void;
  onClose?: (result: string) => void;
  ref?: React.Ref<HTMLDivElement>;
}

export function GlassDialog({
  open,
  defaultOpen = false,
  onOpenChange,
  title,
  description,
  icon,
  size = 'standard',
  destructive = false,
  dismissable = true,
  closeOnBackdrop = true,
  cancelLabel = 'Cancel',
  confirmLabel,
  actions,
  footer,
  onConfirm,
  onCancel,
  onClose,
  className,
  children,
  ref,
  ...rest
}: GlassDialogProps) {
  const hydrated = useHydrated();
  const backdropRef = React.useRef<HTMLDivElement | null>(null);
  const dialogRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassDialog | null>(null);
  const titleId = React.useId();
  const descId = React.useId();

  const callbacksRef = React.useRef({ onOpenChange, onConfirm, onCancel, onClose });
  callbacksRef.current = { onOpenChange, onConfirm, onCancel, onClose };

  React.useEffect(() => {
    const backdrop = backdropRef.current;
    if (!backdrop) return;

    const instance = new VanillaGlassDialog(backdrop, {
      size,
      destructive,
      dismissable,
      closeOnBackdrop,
      onOpen: () => callbacksRef.current.onOpenChange?.(true, 'open'),
      onConfirm: () => callbacksRef.current.onConfirm?.(),
      onCancel: () => callbacksRef.current.onCancel?.(),
      onClose: (result: string) => {
        callbacksRef.current.onClose?.(result);
        callbacksRef.current.onOpenChange?.(false, result);
      },
    });
    instanceRef.current = instance;

    // Attach refractive ripple to React-owned dialog action buttons cleanly
    const rippleCleanups: Array<() => void> = [];
    backdrop.querySelectorAll<HTMLElement>('[data-glg-react-dialog-action]').forEach((btn) => {
      rippleCleanups.push(attachGlassRipple(btn));
    });

    if (open ?? defaultOpen) {
      instance.open();
    }

    return () => {
      rippleCleanups.forEach((fn) => fn());
      instance.destroy();
      instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, size, destructive, dismissable, closeOnBackdrop]);

  React.useEffect(() => {
    if (open === undefined || !instanceRef.current) return;
    if (open && !instanceRef.current.isOpen) instanceRef.current.open();
    else if (!open && instanceRef.current.isOpen) instanceRef.current.close('prop');
  }, [open]);

  // Strict Material 3 trailing-right sentence-case verb ordering: Cancel left, primary/destructive right
  const resolvedActions: GlassDialogAction[] = React.useMemo(() => {
    if (actions) return actions;
    const list: GlassDialogAction[] = [];
    if (cancelLabel !== false && cancelLabel) {
      list.push({ label: cancelLabel, variant: 'text', value: 'cancel' });
    }
    if (confirmLabel) {
      list.push({
        label: confirmLabel,
        variant: destructive ? 'error' : 'filled',
        value: 'confirm',
      });
    }
    return list;
  }, [actions, cancelLabel, confirmLabel, destructive]);

  if (!hydrated) return null;

  return createPortal(
    <div ref={backdropRef} className="glg-dialog-backdrop" data-glg-open="false">
      <div
        ref={mergeRefs(dialogRef, ref)}
        role={destructive ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descId : undefined}
        data-glg-component="dialog"
        data-glg-open="false"
        data-glg-destructive={destructive ? 'true' : undefined}
        className={cn(
          'glg-dialog glg-glass-overlay',
          size === 'compact' && 'glg-dialog-compact',
          size === 'wide' && 'glg-dialog-wide',
          className
        )}
        {...rest}
      >
        {(title || icon) && (
          <div className="glg-dialog-header">
            {renderMaterialIcon(icon, 'glg-dialog-icon')}
            {title && (
              <h2 id={titleId} className="glg-dialog-title">
                {title}
              </h2>
            )}
          </div>
        )}
        {description && (
          <p id={descId} className="glg-dialog-description">
            {description}
          </p>
        )}
        {children !== undefined && <div className="glg-dialog-body">{children}</div>}
        {footer ? (
          <div className="glg-dialog-actions">{footer}</div>
        ) : (
          resolvedActions.length > 0 && (
            <div className="glg-dialog-actions">
              {resolvedActions.map((act) => (
                <button
                  key={`${act.value ?? act.label}`}
                  type="button"
                  className={cn('glg-btn', `glg-btn-${act.variant ?? 'text'}`)}
                  data-glg-react-dialog-action={act.value ?? 'action'}
                  data-glg-ripple=""
                  onClick={(e) => {
                    act.onClick?.(e);
                    if (act.value === 'confirm') callbacksRef.current.onConfirm?.();
                    else if (act.value === 'cancel') callbacksRef.current.onCancel?.();
                    if (act.closeOnClick !== false) {
                      instanceRef.current?.close(act.value ?? 'action');
                    }
                  }}
                >
                  {renderMaterialIcon(act.icon)}
                  <span>{act.label}</span>
                </button>
              ))}
            </div>
          )
        )}
      </div>
    </div>,
    document.body
  );
}

// ============================================================================
// 7. GlassAccordion (Verb: Expand)
// ============================================================================

export interface GlassAccordionItem {
  id: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  content: React.ReactNode;
  disabled?: boolean;
  expanded?: boolean;
}

export interface GlassAccordionProps extends React.HTMLAttributes<HTMLDivElement> {
  items?: GlassAccordionItem[];
  /** Allow multiple cards expanded simultaneously. Default `false`. */
  multiple?: boolean;
  /** Allow collapsing the last open card. Default `true`. */
  collapsible?: boolean;
  /** Controlled expanded item IDs. */
  expanded?: string[];
  /** Uncontrolled initially expanded item IDs. */
  defaultExpanded?: string[];
  onExpandedChange?: (expandedIds: string[], changedId: string | null) => void;
  ref?: React.Ref<HTMLDivElement>;
}

export function GlassAccordion({
  items,
  multiple = false,
  collapsible = true,
  expanded,
  defaultExpanded,
  onExpandedChange,
  className,
  children,
  ref,
  ...rest
}: GlassAccordionProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassAccordion | null>(null);
  const onExpandedChangeRef = React.useRef(onExpandedChange);
  onExpandedChangeRef.current = onExpandedChange;

  const initialExpandedSet = React.useMemo(
    () => new Set(expanded ?? defaultExpanded ?? []),
    // Initial set used for SSR and initial mount only
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassAccordion(el, {
      multiple,
      collapsible,
      onChange: (ids: string[], changedId: string | null) => {
        onExpandedChangeRef.current?.(ids, changedId);
      },
    });
    instanceRef.current = instance;

    return () => {
      instance.destroy();
      instanceRef.current = null;
    };
  }, [multiple, collapsible, items?.length]);

  const expandedKey = expanded ? expanded.join('|') : null;
  React.useEffect(() => {
    if (!expanded || !instanceRef.current) return;
    const current = new Set<string>(instanceRef.current.getExpanded());
    const target = new Set(expanded);
    for (const id of target) {
      if (!current.has(id)) instanceRef.current.expand(id);
    }
    for (const id of current) {
      if (!target.has(id)) instanceRef.current.collapse(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expandedKey]);

  return (
    <div
      ref={mergeRefs(hostRef, ref)}
      data-glg-component="accordion"
      data-glg-multiple={multiple ? 'true' : undefined}
      className={cn('glg-accordion', className)}
      {...rest}
    >
      {children
        ? children
        : (items ?? []).map((item) => {
            const isExpanded = Boolean(item.expanded || initialExpandedSet.has(item.id));
            return (
              <div
                key={item.id}
                className="glg-accordion-item"
                data-glg-accordion-id={item.id}
                data-glg-expanded={isExpanded ? 'true' : 'false'}
              >
                <h3 className="glg-accordion-header">
                  <button
                    type="button"
                    className="glg-accordion-trigger"
                    aria-expanded={isExpanded}
                    disabled={item.disabled}
                  >
                    <span className="glg-accordion-title-wrap">
                      {renderMaterialIcon(item.icon, 'glg-accordion-icon')}
                      <span className="glg-accordion-text">
                        <span>{item.title}</span>
                        {item.subtitle && (
                          <span className="glg-accordion-subtitle">{item.subtitle}</span>
                        )}
                      </span>
                    </span>
                    {renderMaterialIcon('expand_more', 'glg-accordion-chevron')}
                  </button>
                </h3>
                <div className="glg-accordion-panel" hidden={!isExpanded}>
                  <div className="glg-accordion-panel-inner">{item.content}</div>
                </div>
              </div>
            );
          })}
    </div>
  );
}

// ============================================================================
// 8. GlassToaster & useToast (Verb: Arrive)
// ============================================================================

export type ToastVariant = 'default' | 'info' | 'success' | 'warning' | 'error';
export type ToasterPosition =
  | 'bottom-end'
  | 'bottom-center'
  | 'bottom-start'
  | 'top-end'
  | 'top-center'
  | 'top-start';

export interface ToastOptions {
  id?: string;
  title: string;
  description?: string;
  variant?: ToastVariant;
  icon?: string;
  /** Auto-dismiss delay in ms (`0` persists until dismissed; errors persist by default). */
  duration?: number;
  actionLabel?: string;
  onAction?: (e: MouseEvent, id: string) => void;
  dismissOnAction?: boolean;
  dismissible?: boolean;
  onDismiss?: (id: string) => void;
}

export interface GlassToasterProps extends React.HTMLAttributes<HTMLDivElement> {
  position?: ToasterPosition;
  tone?: 'inverse' | 'frosted';
  maxVisible?: number;
  duration?: number;
  pageLean?: boolean;
  leanStrength?: number;
  leanTarget?: HTMLElement | string | null;
  gap?: number;
  ariaLabel?: string;
  /** Portal into `document.body`. Default `true`. */
  portal?: boolean;
  ref?: React.Ref<HTMLDivElement>;
}

const activeToasters = new Set<VanillaGlassToaster>();

function resolveActiveToaster(): VanillaGlassToaster | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  let latest: VanillaGlassToaster | null = null;
  for (const inst of activeToasters) latest = inst;
  return latest ?? VanillaGlassToaster.getDefault();
}

export function GlassToaster({
  position = 'bottom-end',
  tone = 'inverse',
  maxVisible = 3,
  duration = 4500,
  pageLean = true,
  leanStrength = 0.35,
  leanTarget = null,
  gap = 10,
  ariaLabel = 'Notifications',
  portal = true,
  className,
  ref,
  ...rest
}: GlassToasterProps) {
  const hydrated = useHydrated();
  const hostRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassToaster(el, {
      position,
      tone,
      maxVisible,
      duration,
      pageLean,
      leanStrength,
      leanTarget,
      gap,
      ariaLabel,
    });
    activeToasters.add(instance);

    return () => {
      activeToasters.delete(instance);
      instance.destroy();
      el.replaceChildren();
    };
  }, [hydrated, position, tone, maxVisible, duration, pageLean, leanStrength, leanTarget, gap, ariaLabel]);

  const node = (
    <div
      ref={mergeRefs(hostRef, ref)}
      data-glg-component="toaster"
      data-glg-position={position}
      data-glg-tone={tone}
      className={cn('glg-toaster', className)}
      {...rest}
    />
  );

  if (portal) {
    return hydrated ? createPortal(node, document.body) : null;
  }
  return node;
}

/**
 * Trigger stacking optical notifications with optional `Undo` action and subtle page-lean.
 * Works anywhere in the tree alongside `<GlassToaster />` (or auto-provisions default toaster).
 */
export function useToast() {
  return React.useMemo(() => {
    const toast = (input: string | ToastOptions): string | null => {
      const toaster = resolveActiveToaster();
      return toaster ? (toaster.toast(input) as string | null) : null;
    };

    const withVariant = (variant: ToastVariant) => (input: string | Omit<ToastOptions, 'variant'>) =>
      toast(typeof input === 'string' ? { title: input, variant } : { ...input, variant });

    return {
      toast,
      info: withVariant('info'),
      success: withVariant('success'),
      warning: withVariant('warning'),
      error: withVariant('error'),
      update: (id: string, patch: Partial<ToastOptions>) => {
        resolveActiveToaster()?.update(id, patch);
      },
      dismiss: (id: string) => {
        resolveActiveToaster()?.dismiss(id);
      },
      dismissAll: () => {
        resolveActiveToaster()?.dismissAll();
      },
      getToasts: () => resolveActiveToaster()?.getToasts() ?? [],
    };
  }, []);
}

// ============================================================================
// 9. GlassCarousel (Verb: Browse)
// ============================================================================

export interface GlassCarouselSlide {
  id?: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  content?: React.ReactNode;
  ariaLabel?: string;
}

export interface GlassCarouselHandle {
  goTo: (index: number, opts?: { animate?: boolean; velocity?: number; silent?: boolean }) => void;
  next: () => void;
  prev: () => void;
  getIndex: () => number;
  getCount: () => number;
  refresh: () => void;
}

export interface GlassCarouselProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Slide descriptors (or pass slide elements directly as `children`). */
  slides?: GlassCarouselSlide[];
  /** Controlled active slide index. */
  index?: number;
  /** Uncontrolled initial slide index. Default `0`. */
  defaultIndex?: number;
  onSlideChange?: (index: number, previousIndex: number) => void;
  loop?: boolean;
  gap?: number;
  slidesPerView?: number;
  /** Autoplay interval in ms (`0` disables autoplay). Default `0`. */
  autoplay?: number;
  showControls?: boolean;
  showIndicators?: boolean;
  label?: string;
  carouselRef?: React.RefObject<GlassCarouselHandle | null>;
  ref?: React.Ref<HTMLDivElement>;
}

export function GlassCarousel({
  slides,
  index,
  defaultIndex = 0,
  onSlideChange,
  loop = false,
  gap = 16,
  slidesPerView = 1,
  autoplay = 0,
  showControls = true,
  showIndicators = true,
  label = 'Carousel',
  carouselRef,
  className,
  children,
  ref,
  ...rest
}: GlassCarouselProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const instanceRef = React.useRef<VanillaGlassCarousel | null>(null);
  const onSlideChangeRef = React.useRef(onSlideChange);
  onSlideChangeRef.current = onSlideChange;

  const childSlides = React.Children.toArray(children);
  const slideCount = slides ? slides.length : childSlides.length;

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const instance = new VanillaGlassCarousel(el, {
      loop,
      gap,
      slidesPerView,
      autoplay,
      showControls,
      showIndicators,
      label,
      initialIndex: index ?? defaultIndex,
      onSlide: (nextIdx: number, prevIdx: number) => {
        onSlideChangeRef.current?.(nextIdx, prevIdx);
      },
    });
    instanceRef.current = instance;

    if (carouselRef) {
      carouselRef.current = {
        goTo: (idx, opts) => instance.goTo(idx, opts),
        next: () => instance.next(),
        prev: () => instance.prev(),
        getIndex: () => instance.getIndex(),
        getCount: () => instance.getCount(),
        refresh: () => instance.refresh(),
      };
    }

    return () => {
      instance.destroy();
      // Remove vanilla-generated controls/dots so React StrictMode remount stays clean
      el.querySelectorAll('.glg-carousel-controls, .glg-carousel-dots').forEach((n) => n.remove());
      instanceRef.current = null;
      if (carouselRef) carouselRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loop, gap, slidesPerView, autoplay, showControls, showIndicators, label, slideCount]);

  React.useEffect(() => {
    if (index !== undefined && instanceRef.current && instanceRef.current.getIndex() !== index) {
      instanceRef.current.goTo(index, { silent: true });
    }
  }, [index]);

  return (
    <div
      ref={mergeRefs(hostRef, ref)}
      data-glg-component="carousel"
      aria-label={label}
      className={cn('glg-carousel', className)}
      {...rest}
    >
      <div className="glg-carousel-stage">
        <div className="glg-carousel-viewport">
          <div className="glg-carousel-track">
            {slides
              ? slides.map((s, idx) => (
                  <div
                    key={s.id ?? idx}
                    className="glg-carousel-slide"
                    aria-label={s.ariaLabel}
                  >
                    {s.title && <h3 className="glg-title-medium mb-1.5">{s.title}</h3>}
                    {s.subtitle && (
                      <p className="glg-body-medium text-[var(--md-sys-color-on-surface-variant)]">
                        {s.subtitle}
                      </p>
                    )}
                    {s.content}
                  </div>
                ))
              : childSlides.map((child, idx) => (
                  <div key={idx} className="glg-carousel-slide">
                    {child}
                  </div>
                ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 10. sweepPage (Verb: Sweep — 4-Color Google Optical Veil Transition)
// ============================================================================

export interface SweepPageOptions {
  /** Async or sync callback executed at peak veil coverage to swap route/theme/state cleanly. */
  onMidpoint?: () => void | Promise<void>;
  /** Sweep travel direction. Default `'left-to-right'`. */
  direction?: 'left-to-right' | 'right-to-left' | 'bottom-to-top' | 'top-to-bottom';
  /** Total duration in ms. Default `860`. */
  duration?: number;
  /** Four hex ribbon colors. Defaults to Google Blue/Red/Yellow/Green. */
  colors?: [string, string, string, string];
  /** Frost blur radius in px. Default `18`. */
  blur?: number;
  /** Optional scoped container element or selector (defaults to fullscreen `document.body`). */
  container?: HTMLElement | string | null;
  /** Optional ARIA announcement read at midpoint. */
  label?: string;
}

/**
 * Triggers a 4-color Google Blue/Red/Yellow/Green translucent optical glass veil
 * transition, calling `onMidpoint()` at peak coverage (degrades to a brief instant
 * crossfade under `prefers-reduced-motion`).
 */
export function sweepPage(options: SweepPageOptions = {}): Promise<void> {
  return vanillaSweepPage(options);
}
