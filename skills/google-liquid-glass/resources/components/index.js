/**
 * Google Liquid Glass — Complete 22-Verb Component Kit Barrel
 *
 * Re-exports all framework-agnostic vanilla components from:
 *  - ./actions.js  (8 verbs, 10 classes + initActions)
 *  - ./inputs.js   (6 verbs, 7 classes + initInputs)
 *  - ./overlays.js (8 verbs, 9 classes + sweepPage + initOverlays)
 *
 * Plus `initAllComponents(root = document)` and the canonical `COMPONENT_VERBS`
 * 22-verb metadata registry.
 */

import {
  GlassButton,
  GlassFAB,
  GlassActionPill,
  GlassButtonGroup,
  GlassTabs,
  GlassLens,
  GlassBadge,
  GlassSlideToConfirm,
  GlassCard,
  TonalCard,
  initActions,
} from './actions.js';

import {
  GlassSwitch,
  GlassCheckbox,
  GlassSlider,
  GlassCounter,
  GlassInput,
  GlassSearch,
  GlassDateReel,
  initInputs,
} from './inputs.js';

import {
  GlassPopup,
  GlassSelect,
  GlassDropdownMenu,
  GlassPopover,
  GlassMenu,
  GlassDialog,
  GlassAccordion,
  GlassToaster,
  GlassCarousel,
  sweepPage,
  initOverlays,
} from './overlays.js';

export {
  // Phase 2A — Actions & Navigation
  GlassButton,
  GlassFAB,
  GlassActionPill,
  GlassButtonGroup,
  GlassTabs,
  GlassLens,
  GlassBadge,
  GlassSlideToConfirm,
  GlassCard,
  TonalCard,
  initActions,

  // Phase 2B — Inputs & Controls
  GlassSwitch,
  GlassCheckbox,
  GlassSlider,
  GlassCounter,
  GlassInput,
  GlassSearch,
  GlassDateReel,
  initInputs,

  // Phase 2C — Overlays & Transitions
  GlassPopup,
  GlassSelect,
  GlassDropdownMenu,
  GlassPopover,
  GlassMenu,
  GlassDialog,
  GlassAccordion,
  GlassToaster,
  GlassCarousel,
  sweepPage,
  initOverlays,
};

/**
 * Canonical 22-verb Google Liquid Glass component taxonomy.
 * Maps every one-verb interaction -> component class name(s) -> category -> material role.
 */
export const COMPONENT_VERBS = Object.freeze([
  // ── Actions & Navigation (8 verbs) ──
  Object.freeze({
    verb: 'Press',
    components: ['GlassButton'],
    category: 'actions',
    materialRole: 'Clear / Tinted Optical Glass or M3 Tonal',
    attribute: 'button',
    description: 'Single action or CTA link across 5 Material 3 emphasis tiers with pill-to-squircle morphing.',
  }),
  Object.freeze({
    verb: 'Create',
    components: ['GlassFAB'],
    category: 'actions',
    materialRole: 'Tinted Primary Container Glass',
    attribute: 'fab',
    description: 'Primary screen creation action (56px squircle or Extended FAB pill).',
  }),
  Object.freeze({
    verb: 'Commit',
    components: ['GlassActionPill'],
    category: 'actions',
    materialRole: 'Filled Tinted Glass (SDF Droplet Merge)',
    attribute: 'action-pill',
    description: 'Single hero async commit showing idle, pending droplet merge, and success/error states.',
  }),
  Object.freeze({
    verb: 'Share',
    components: ['GlassButtonGroup'],
    category: 'actions',
    materialRole: 'Unified Connected Glass / Tonal Track',
    attribute: 'button-group',
    description: '2–5 closely related toolbar or split actions with outer full and morphing inner corners.',
  }),
  Object.freeze({
    verb: 'Travel',
    components: ['GlassTabs', 'GlassLens'],
    category: 'actions',
    materialRole: 'Tonal Track + Clear Refractive Travelling Lens',
    attribute: 'tabs',
    description: 'Switch 2–5 views or timeframes in place with a spring-driven refractive travelling glass lens.',
  }),
  Object.freeze({
    verb: 'Tag',
    components: ['GlassBadge'],
    category: 'actions',
    materialRole: 'Tonal Container / Clear Glass Chip',
    attribute: 'badge',
    description: 'Concise sentence-case status badge, filter chip, or numeric counter pill.',
  }),
  Object.freeze({
    verb: 'Confirm',
    components: ['GlassSlideToConfirm'],
    category: 'actions',
    materialRole: 'Tonal Track + Magnifying Glass Lens Thumb',
    attribute: 'slide-to-confirm',
    description: 'High-stakes drag-to-confirm track with magnifying lens thumb and spring snap-back.',
  }),
  Object.freeze({
    verb: 'Hold',
    components: ['GlassCard', 'TonalCard'],
    category: 'actions',
    materialRole: 'Frosted Card Glass (Media) or M3 Surface Container (Data)',
    attribute: 'card',
    description: 'GlassCard over rich media/gradients; TonalCard for structured dashboards and data panes.',
  }),

  // ── Inputs & Controls (6 verbs) ──
  Object.freeze({
    verb: 'Flip',
    components: ['GlassSwitch'],
    category: 'inputs',
    materialRole: 'Tonal Track + Magnifying Refractive Lens Knob',
    attribute: 'switch',
    description: 'Immediate binary toggle with stretchable clear glass lens knob.',
  }),
  Object.freeze({
    verb: 'Tick',
    components: ['GlassCheckbox'],
    category: 'inputs',
    materialRole: 'Morphing Tonal Border + Refractive Press Bloom',
    attribute: 'checkbox',
    description: 'Checked, unchecked, and indeterminate selection control with animated SVG stroke.',
  }),
  Object.freeze({
    verb: 'Slide',
    components: ['GlassSlider', 'GlassCounter'],
    category: 'inputs',
    materialRole: 'Tonal Track + Magnifying Glass Lens Thumb / Cohesion Stepper',
    attribute: 'slider',
    description: 'Continuous range slider (GlassSlider) and stepped numeric counter (GlassCounter).',
  }),
  Object.freeze({
    verb: 'Type',
    components: ['GlassInput'],
    category: 'inputs',
    materialRole: 'M3 Outlined / Filled Tonal Well + Budding Clear Droplet',
    attribute: 'input',
    description: 'Text input with visible label, budding droplet clear button, and damped invalid shake.',
  }),
  Object.freeze({
    verb: 'Search',
    components: ['GlassSearch'],
    category: 'inputs',
    materialRole: 'Elevated Frosted Glass Pill + Budding Droplet Layer',
    attribute: 'search',
    description: '56px Google search pill with organically budding scope chips and quick-result dropdown.',
  }),
  Object.freeze({
    verb: 'Roll',
    components: ['GlassDateReel'],
    category: 'inputs',
    materialRole: 'Tonal Drum + Central Magnifying Clear Glass Lens Bar',
    attribute: 'date-reel',
    description: 'Momentum scroll-wheel picker with tabular-nums and magnifying optical focal lens.',
  }),

  // ── Overlays & Transitions (8 verbs) ──
  Object.freeze({
    verb: 'Choose',
    components: ['GlassSelect', 'GlassPopup'],
    category: 'overlays',
    materialRole: 'High-Frost Overlay Glass + SDF Liquid Neck Stretch',
    attribute: 'select',
    description: 'Single-option combobox/listbox with liquid neck bridge connecting trigger pill to list.',
  }),
  Object.freeze({
    verb: 'Command',
    components: ['GlassDropdownMenu', 'GlassMenu', 'GlassPopup'],
    category: 'overlays',
    materialRole: 'High-Frost Overlay Glass',
    attribute: 'dropdown-menu',
    description: 'Anchored command dropdowns, right-click context menus, and cascading submenus.',
  }),
  Object.freeze({
    verb: 'Unfold',
    components: ['GlassPopover', 'GlassPopup'],
    category: 'overlays',
    materialRole: 'High-Frost Overlay Glass',
    attribute: 'popover',
    description: 'Contextual floating panel for rich interactive controls, details, and focused mini-forms.',
  }),
  Object.freeze({
    verb: 'Rise',
    components: ['GlassDialog'],
    category: 'overlays',
    materialRole: 'High-Frost Overlay Glass (28px) + Scrim',
    attribute: 'dialog',
    description: 'Focused modal confirmation or short form with M3 trailing-right sentence-case verbs.',
  }),
  Object.freeze({
    verb: 'Expand',
    components: ['GlassAccordion'],
    category: 'overlays',
    materialRole: 'M3 Tonal Cards -> Parted Elevated Frosted Glass',
    attribute: 'accordion',
    description: 'Progressive disclosure stack whose expanded card parts apart and morphs into elevated glass.',
  }),
  Object.freeze({
    verb: 'Arrive',
    components: ['GlassToaster'],
    category: 'overlays',
    materialRole: 'Inverse / Frosted Glass Stack + Subtle Page-Lean',
    attribute: 'toaster',
    description: 'Stacking notification queue with hover fan-out, Undo action, and subtle page-lean.',
  }),
  Object.freeze({
    verb: 'Browse',
    components: ['GlassCarousel'],
    category: 'overlays',
    materialRole: 'Tonal / Media Slides + Clear Optical Glass Nav Controls',
    attribute: 'carousel',
    description: 'Spring-snapping horizontal card carousel with swipe momentum and pill-lens indicators.',
  }),
  Object.freeze({
    verb: 'Sweep',
    components: ['sweepPage'],
    category: 'overlays',
    materialRole: '4-Color Google Translucent Optical Glass Veil',
    attribute: 'sweep',
    description: 'Four-color Google Blue/Red/Yellow/Green optical veil transition with midpoint swap hook.',
  }),
]);

/**
 * Auto-mounts all declarative Actions, Inputs, and Overlays components under `root`.
 * Returns a single teardown `cleanup()` function safe for SPA unmount and React StrictMode.
 */
export function initAllComponents(root = typeof document !== 'undefined' ? document : null) {
  if (!root) return () => {};
  const cleanups = [initActions(root), initInputs(root), initOverlays(root)];
  return () => {
    cleanups.forEach((fn) => {
      if (typeof fn === 'function') fn();
    });
  };
}
