#!/usr/bin/env node
/**
 * Google Liquid Glass — Dependency-Free Artifact Builder
 *
 * Zero external npm packages (`node:fs`, `node:path`, `node:url` only).
 * Generates from one source of truth:
 *   1. Official shadcn registry index: `registry/registry.json`
 *   2. 31 shadcn registry items:       `registry/r/*.json` (6 bundles + 25 component slugs)
 *   3. Agent index file:               `llms.txt`
 *   4. Agent full compendium:          `llms-full.txt`
 *
 * Usage:
 *   node scripts/build-artifacts.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { COMPONENT_VERBS } from '../skills/google-liquid-glass/resources/components/index.js';
import { GOOGLE_SEED_PRESETS } from '../skills/google-liquid-glass/resources/core/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const REGISTRY_SCHEMA = 'https://ui.shadcn.com/schema/registry.json';
const REGISTRY_ITEM_SCHEMA = 'https://ui.shadcn.com/schema/registry-item.json';
const REGISTRY_BASE_URL = 'https://raw.githubusercontent.com/KiarashAhmadi/kas-design/main/registry/r';
const REPO_URL = 'https://github.com/KiarashAhmadi/kas-design';
const HOMEPAGE_URL = REPO_URL;
const AUTHOR = 'Kiarash Ahmadi (kas-design)';

const REGISTRY_DIR = path.join(ROOT_DIR, 'registry');
const REGISTRY_ITEMS_DIR = path.join(REGISTRY_DIR, 'r');

// ============================================================================
// File Helpers
// ============================================================================

function toPosix(relPath) {
  return relPath.split(path.sep).join('/');
}

function readRepoFile(relPath) {
  const fullPath = path.join(ROOT_DIR, relPath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Missing required source file: ${relPath}`);
  }
  const content = fs.readFileSync(fullPath, 'utf8');
  if (!content.trim()) {
    throw new Error(`Source file is empty: ${relPath}`);
  }
  return content;
}

function depUrl(slug) {
  return `${REGISTRY_BASE_URL}/${slug}.json`;
}

function fileSpec(repoRelPath, type, target) {
  return {
    path: toPosix(repoRelPath),
    type,
    target: toPosix(target),
  };
}

function embedFileContent(spec) {
  return {
    path: spec.path,
    type: spec.type,
    target: spec.target,
    content: readRepoFile(spec.path),
  };
}

function stripFrontmatter(markdown) {
  const normalized = markdown.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) return normalized.trim();
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) return normalized.trim();
  return normalized.slice(endIdx + 5).trim();
}

// ============================================================================
// Shared File Sets (1:1 Mirror into User's lib/ + components/)
// ============================================================================

const TOKEN_FILES = [
  fileSpec(
    'skills/google-liquid-glass/resources/tokens.css',
    'registry:file',
    'lib/google-liquid-glass/tokens.css'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/glass-refraction.svg',
    'registry:file',
    'lib/google-liquid-glass/glass-refraction.svg'
  ),
];

const CORE_FILES = [
  fileSpec(
    'skills/google-liquid-glass/resources/core/css-backdrop-paint.js',
    'registry:lib',
    'lib/google-liquid-glass/core/css-backdrop-paint.js'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/core/index.d.ts',
    'registry:lib',
    'lib/google-liquid-glass/core/index.d.ts'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/components/component.d.ts',
    'registry:lib',
    'lib/google-liquid-glass/components/component.d.ts'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/core/a11y.js',
    'registry:lib',
    'lib/google-liquid-glass/core/a11y.js'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/core/backdrop-snapshot.js',
    'registry:lib',
    'lib/google-liquid-glass/core/backdrop-snapshot.js'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/core/dynamic-color.js',
    'registry:lib',
    'lib/google-liquid-glass/core/dynamic-color.js'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/core/physics.js',
    'registry:lib',
    'lib/google-liquid-glass/core/physics.js'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/core/svg-sdf-fallback.js',
    'registry:lib',
    'lib/google-liquid-glass/core/svg-sdf-fallback.js'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/core/webgl-engine.js',
    'registry:lib',
    'lib/google-liquid-glass/core/webgl-engine.js'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/core/index.js',
    'registry:lib',
    'lib/google-liquid-glass/core/index.js'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/glass-motion.js',
    'registry:lib',
    'lib/google-liquid-glass/glass-motion.js'
  ),
  fileSpec(
    'registry/react/google-liquid-glass/provider.tsx',
    'registry:component',
    'components/google-liquid-glass/provider.tsx'
  ),
  fileSpec(
    'registry/react/google-liquid-glass/glass-surface.tsx',
    'registry:component',
    'components/google-liquid-glass/glass-surface.tsx'
  ),
];

const ACTIONS_FILES = [
  fileSpec(
    'skills/google-liquid-glass/resources/components/actions.d.ts',
    'registry:lib',
    'lib/google-liquid-glass/components/actions.d.ts'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/components/actions.js',
    'registry:lib',
    'lib/google-liquid-glass/components/actions.js'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/components/actions.css',
    'registry:file',
    'lib/google-liquid-glass/components/actions.css'
  ),
  fileSpec(
    'registry/react/google-liquid-glass/actions.tsx',
    'registry:component',
    'components/google-liquid-glass/actions.tsx'
  ),
];

const INPUTS_FILES = [
  fileSpec(
    'skills/google-liquid-glass/resources/components/inputs.d.ts',
    'registry:lib',
    'lib/google-liquid-glass/components/inputs.d.ts'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/components/inputs.js',
    'registry:lib',
    'lib/google-liquid-glass/components/inputs.js'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/components/inputs.css',
    'registry:file',
    'lib/google-liquid-glass/components/inputs.css'
  ),
  fileSpec(
    'registry/react/google-liquid-glass/inputs.tsx',
    'registry:component',
    'components/google-liquid-glass/inputs.tsx'
  ),
];

const OVERLAYS_FILES = [
  fileSpec(
    'skills/google-liquid-glass/resources/components/overlays.d.ts',
    'registry:lib',
    'lib/google-liquid-glass/components/overlays.d.ts'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/components/overlays.js',
    'registry:lib',
    'lib/google-liquid-glass/components/overlays.js'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/components/overlays.css',
    'registry:file',
    'lib/google-liquid-glass/components/overlays.css'
  ),
  fileSpec(
    'registry/react/google-liquid-glass/overlays.tsx',
    'registry:component',
    'components/google-liquid-glass/overlays.tsx'
  ),
];

const ALL_BARREL_FILES = [
  fileSpec(
    'skills/google-liquid-glass/resources/components/index.d.ts',
    'registry:lib',
    'lib/google-liquid-glass/components/index.d.ts'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/components/index.js',
    'registry:lib',
    'lib/google-liquid-glass/components/index.js'
  ),
  fileSpec(
    'skills/google-liquid-glass/resources/components/components.css',
    'registry:file',
    'lib/google-liquid-glass/components/components.css'
  ),
  fileSpec(
    'registry/react/google-liquid-glass/index.ts',
    'registry:component',
    'components/google-liquid-glass/index.ts'
  ),
];

// ============================================================================
// Registry Item Catalog (6 Bundles + 25 Component Slugs = 31 Items)
// ============================================================================

const BUNDLE_ITEMS = [
  {
    name: 'tokens',
    type: 'registry:style',
    title: 'Google Liquid Glass Tokens & SVG Bevels',
    description:
      'Material 3 Google Blue light/dark tonal tokens, optical tier hooks, dual-family spring tokens, and calibrated SDF SVG refraction filters.',
    registryDependencies: [],
    categories: ['bundle', 'tokens'],
    files: TOKEN_FILES,
    docs: 'Import `@/lib/google-liquid-glass/tokens.css` in your global stylesheet before component styles.',
  },
  {
    name: 'core',
    type: 'registry:lib',
    title: 'Google Liquid Glass Core Engine & React 19 Provider',
    description:
      'Zero-dependency Tier 1 WebGL2 SDF lens engine (0% idle GPU), live DOM backdrop snapshotter, Tier 2/3 fallbacks, fluid spring physics, OKLCH Dynamic Color generator, shared a11y core, GlassProvider, GlassSurface, and GlassCohesionGroup.',
    registryDependencies: ['tokens'],
    categories: ['bundle', 'core'],
    files: CORE_FILES,
    docs: 'Wrap your app root with `<GlassProvider preset="fluid" tier="auto">` from `@/components/google-liquid-glass/provider` and import `@/lib/google-liquid-glass/tokens.css`.',
  },
  {
    name: 'actions',
    type: 'registry:ui',
    title: 'Google Liquid Glass Actions & Navigation Bundle',
    description:
      'All 10 Actions & Navigation components (8 verbs): GlassButton, GlassFAB, GlassActionPill, GlassButtonGroup, GlassTabs, GlassLens, GlassBadge, GlassSlideToConfirm, GlassCard, and TonalCard.',
    registryDependencies: ['core', 'tokens'],
    categories: ['bundle', 'actions'],
    files: ACTIONS_FILES,
    docs: 'Import `@/lib/google-liquid-glass/tokens.css` and `@/lib/google-liquid-glass/components/actions.css`, then import React components from `@/components/google-liquid-glass/actions`.',
  },
  {
    name: 'inputs',
    type: 'registry:ui',
    title: 'Google Liquid Glass Inputs & Controls Bundle',
    description:
      'All 7 Inputs & Controls components (6 verbs): GlassSwitch, GlassCheckbox, GlassSlider, GlassCounter, GlassInput, GlassSearch, and GlassDateReel.',
    registryDependencies: ['core', 'tokens'],
    categories: ['bundle', 'inputs'],
    files: INPUTS_FILES,
    docs: 'Import `@/lib/google-liquid-glass/tokens.css` and `@/lib/google-liquid-glass/components/inputs.css`, then import React components from `@/components/google-liquid-glass/inputs`.',
  },
  {
    name: 'overlays',
    type: 'registry:ui',
    title: 'Google Liquid Glass Overlays & Transitions Bundle',
    description:
      'All Overlays & Transitions (8 verbs): GlassPopup, GlassSelect, GlassDropdownMenu, GlassPopover, GlassMenu, GlassDialog, GlassAccordion, GlassToaster + useToast, GlassCarousel, and 4-color Google sweepPage.',
    registryDependencies: ['core', 'tokens'],
    categories: ['bundle', 'overlays'],
    files: OVERLAYS_FILES,
    docs: 'Import `@/lib/google-liquid-glass/tokens.css` and `@/lib/google-liquid-glass/components/overlays.css`, then import React components from `@/components/google-liquid-glass/overlays`.',
  },
  {
    name: 'all',
    type: 'registry:block',
    title: 'Google Liquid Glass Complete 22-Verb Kit',
    description:
      'Installs the complete Google Liquid Glass design system: optical WebGL2/SVG/CSS engine, fluid physics, Dynamic Color, shared a11y core, tokens, all 22 verbs / 25 components, and unified React 19 barrel.',
    registryDependencies: ['tokens', 'core', 'actions', 'inputs', 'overlays'],
    categories: ['bundle', 'all'],
    files: ALL_BARREL_FILES,
    docs: 'Import `@/lib/google-liquid-glass/components/components.css` in your global stylesheet, wrap your app in `<GlassProvider>`, and import any component from `@/components/google-liquid-glass`.',
  },
];

const COMPONENT_ITEMS = [
  // ── Actions & Navigation (8 slugs) ──
  {
    name: 'glass-button',
    title: 'GlassButton',
    verb: 'Press',
    components: ['GlassButton'],
    category: 'actions',
    description:
      'Single action or CTA link across Material 3 + optical glass emphasis tiers (clear, tinted, filled, tonal, outlined, text, error) with pill-to-squircle morphing and fluid physics.',
    files: ACTIONS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/actions.css',
    reactImport: '@/components/google-liquid-glass/actions',
  },
  {
    name: 'glass-fab',
    title: 'GlassFAB',
    verb: 'Create',
    components: ['GlassFAB'],
    category: 'actions',
    description:
      'Primary screen creation action (56px squircle with 16px radius or Extended FAB pill with collapse-on-scroll) in tinted primary-container optical glass.',
    files: ACTIONS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/actions.css',
    reactImport: '@/components/google-liquid-glass/actions',
  },
  {
    name: 'glass-action-pill',
    title: 'GlassActionPill',
    verb: 'Commit',
    components: ['GlassActionPill'],
    category: 'actions',
    description:
      'Single hero async commit pill (idle -> loading -> success | error) with real WebGL2 SDF smooth-min droplet merge and ARIA live status announcements.',
    files: ACTIONS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/actions.css',
    reactImport: '@/components/google-liquid-glass/actions',
  },
  {
    name: 'glass-button-group',
    title: 'GlassButtonGroup',
    verb: 'Share',
    components: ['GlassButtonGroup'],
    category: 'actions',
    description:
      'Connected segmented toolbar or split-button group (2–5 related actions) with outer full and morphing inner corners, cohesion linking, and roving keyboard navigation.',
    files: ACTIONS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/actions.css',
    reactImport: '@/components/google-liquid-glass/actions',
  },
  {
    name: 'glass-tabs',
    title: 'GlassTabs & GlassLens',
    verb: 'Travel',
    components: ['GlassTabs', 'GlassLens'],
    category: 'actions',
    description:
      'Switch 2–5 views or timeframes in place with a spring-driven clear refractive travelling glass lens and velocity-coupled liquid stretch.',
    files: ACTIONS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/actions.css',
    reactImport: '@/components/google-liquid-glass/actions',
  },
  {
    name: 'glass-badge',
    title: 'GlassBadge',
    verb: 'Tag',
    components: ['GlassBadge'],
    category: 'actions',
    description:
      'Concise sentence-case status badge, selectable/dismissible 8px filter chip, or tabular numeric counter pill (99+ cap) with optional clear optical glass.',
    files: ACTIONS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/actions.css',
    reactImport: '@/components/google-liquid-glass/actions',
  },
  {
    name: 'glass-slide-to-confirm',
    title: 'GlassSlideToConfirm',
    verb: 'Confirm',
    components: ['GlassSlideToConfirm'],
    category: 'actions',
    description:
      'High-stakes drag-to-confirm track with magnifying clear refractive glass lens thumb, spring snap-back below threshold, and accessible keyboard slider contract.',
    files: ACTIONS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/actions.css',
    reactImport: '@/components/google-liquid-glass/actions',
  },
  {
    name: 'glass-card',
    title: 'GlassCard & TonalCard',
    verb: 'Hold',
    components: ['GlassCard', 'TonalCard'],
    category: 'actions',
    description:
      'Optical refractive GlassCard (with automatic nested glass-on-glass downgrade) for vivid backdrops, paired with Material 3 TonalCard for structured workspace data.',
    files: ACTIONS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/actions.css',
    reactImport: '@/components/google-liquid-glass/actions',
  },

  // ── Inputs & Controls (7 slugs) ──
  {
    name: 'glass-switch',
    title: 'GlassSwitch',
    verb: 'Flip',
    components: ['GlassSwitch'],
    category: 'inputs',
    description:
      'Immediate binary toggle (`role="switch"`) with drag-to-toggle support and a stretchable magnifying clear refractive lens knob.',
    files: INPUTS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/inputs.css',
    reactImport: '@/components/google-liquid-glass/inputs',
  },
  {
    name: 'glass-checkbox',
    title: 'GlassCheckbox',
    verb: 'Tick',
    components: ['GlassCheckbox'],
    category: 'inputs',
    description:
      'Checked, unchecked, and indeterminate (`aria-checked="mixed"`) selection control with morphing tonal border, animated SVG stroke, and refractive press bloom.',
    files: INPUTS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/inputs.css',
    reactImport: '@/components/google-liquid-glass/inputs',
  },
  {
    name: 'glass-slider',
    title: 'GlassSlider',
    verb: 'Slide',
    components: ['GlassSlider'],
    category: 'inputs',
    description:
      'Continuous range slider (`role="slider"`) with magnifying clear refractive lens thumb, velocity-tilting floating value bubble, and optional step ticks.',
    files: INPUTS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/inputs.css',
    reactImport: '@/components/google-liquid-glass/inputs',
  },
  {
    name: 'glass-counter',
    title: 'GlassCounter',
    verb: 'Slide',
    components: ['GlassCounter'],
    category: 'inputs',
    description:
      'Stepped numeric counter (`role="spinbutton"`) with rolling tabular-nums digits, < 6px cohesive glass buttons (`attachCohesionGroup`), and elastic min/max bounce.',
    files: INPUTS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/inputs.css',
    reactImport: '@/components/google-liquid-glass/inputs',
  },
  {
    name: 'glass-input',
    title: 'GlassInput',
    verb: 'Type',
    components: ['GlassInput'],
    category: 'inputs',
    description:
      'Material 3 outlined/filled text field with floating label, budding clear droplet clear button (`linkGlassPair`), and damped horizontal invalid shake.',
    files: INPUTS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/inputs.css',
    reactImport: '@/components/google-liquid-glass/inputs',
  },
  {
    name: 'glass-search',
    title: 'GlassSearch',
    verb: 'Search',
    components: ['GlassSearch'],
    category: 'inputs',
    description:
      '56px Google search pill (`role="combobox"`) with organically budding scope-chip droplets and quick-result listbox supporting sync/async queries.',
    files: INPUTS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/inputs.css',
    reactImport: '@/components/google-liquid-glass/inputs',
  },
  {
    name: 'glass-date-reel',
    title: 'GlassDateReel',
    verb: 'Roll',
    components: ['GlassDateReel'],
    category: 'inputs',
    description:
      'Momentum scroll-wheel date, time, and custom-column picker with central magnifying clear glass lens bar, tabular-nums, and 0% idle RAF spring snap.',
    files: INPUTS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/inputs.css',
    reactImport: '@/components/google-liquid-glass/inputs',
  },

  // ── Overlays & Transitions (10 slugs) ──
  {
    name: 'glass-popup',
    title: 'GlassPopup',
    verb: 'Unfold',
    components: ['GlassPopup'],
    category: 'overlays',
    description:
      'Unified anchored floating overlay engine with 12 placements, collision flip + viewport shift, Escape/outside dismiss, focus restore, and SDF liquid neck stretch.',
    files: OVERLAYS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/overlays.css',
    reactImport: '@/components/google-liquid-glass/overlays',
  },
  {
    name: 'glass-select',
    title: 'GlassSelect',
    verb: 'Choose',
    components: ['GlassSelect'],
    category: 'overlays',
    description:
      'Single-option combobox/listbox built on GlassPopup with SDF liquid neck bridge connecting trigger pill to options list and buffered typeahead.',
    files: OVERLAYS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/overlays.css',
    reactImport: '@/components/google-liquid-glass/overlays',
  },
  {
    name: 'glass-dropdown-menu',
    title: 'GlassDropdownMenu',
    verb: 'Command',
    components: ['GlassDropdownMenu'],
    category: 'overlays',
    description:
      'Anchored command dropdown menu (`role="menu"`) with icons, keyboard shortcuts, checkbox/radio items, destructive styling, and roving keyboard navigation.',
    files: OVERLAYS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/overlays.css',
    reactImport: '@/components/google-liquid-glass/overlays',
  },
  {
    name: 'glass-popover',
    title: 'GlassPopover',
    verb: 'Unfold',
    components: ['GlassPopover'],
    category: 'overlays',
    description:
      'Contextual high-frost glass floating panel for rich controls, details, and focused mini-forms with optional header, close button, and focus trap.',
    files: OVERLAYS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/overlays.css',
    reactImport: '@/components/google-liquid-glass/overlays',
  },
  {
    name: 'glass-menu',
    title: 'GlassMenu',
    verb: 'Command',
    components: ['GlassMenu'],
    category: 'overlays',
    description:
      'Right-click / Shift+F10 context menu and cascading submenus with hover-intent timing, ArrowRight/ArrowLeft navigation, and clean dismissal.',
    files: OVERLAYS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/overlays.css',
    reactImport: '@/components/google-liquid-glass/overlays',
  },
  {
    name: 'glass-dialog',
    title: 'GlassDialog',
    verb: 'Rise',
    components: ['GlassDialog'],
    category: 'overlays',
    description:
      'Focused 28px high-frost modal dialog + scrim with keyboard focus trap and strict Google Material 3 trailing-right sentence-case action verbs.',
    files: OVERLAYS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/overlays.css',
    reactImport: '@/components/google-liquid-glass/overlays',
  },
  {
    name: 'glass-accordion',
    title: 'GlassAccordion',
    verb: 'Expand',
    components: ['GlassAccordion'],
    category: 'overlays',
    description:
      'Progressive disclosure stack whose expanded tonal card parts apart and morphs into elevated optical frosted glass with spring height animation.',
    files: OVERLAYS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/overlays.css',
    reactImport: '@/components/google-liquid-glass/overlays',
  },
  {
    name: 'glass-toaster',
    title: 'GlassToaster & useToast',
    verb: 'Arrive',
    components: ['GlassToaster', 'useToast'],
    category: 'overlays',
    description:
      'Stacking inverse/frosted glass notification queue with hover fan-out, timer pause, swipe-to-dismiss, Undo action, error persistence, subtle page-lean, and React useToast hook.',
    files: OVERLAYS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/overlays.css',
    reactImport: '@/components/google-liquid-glass/overlays',
  },
  {
    name: 'glass-carousel',
    title: 'GlassCarousel',
    verb: 'Browse',
    components: ['GlassCarousel'],
    category: 'overlays',
    description:
      'Spring-snapping horizontal card carousel with pointer momentum drag, edge rubber-band, clear optical glass nav controls, and pill-lens indicators.',
    files: OVERLAYS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/overlays.css',
    reactImport: '@/components/google-liquid-glass/overlays',
  },
  {
    name: 'sweep-page',
    title: 'sweepPage',
    verb: 'Sweep',
    components: ['sweepPage'],
    category: 'overlays',
    description:
      'Four-color Google Blue/Red/Yellow/Green translucent optical glass veil transition calling `onMidpoint()` at peak coverage, with instant crossfade under reduced motion.',
    files: OVERLAYS_FILES,
    cssImport: '@/lib/google-liquid-glass/components/overlays.css',
    reactImport: '@/components/google-liquid-glass/overlays',
  },
];

// ============================================================================
// Build Registry JSON Files
// ============================================================================

function buildRegistryArtifacts() {
  fs.mkdirSync(REGISTRY_ITEMS_DIR, { recursive: true });

  const allItems = [
    ...BUNDLE_ITEMS.map((item) => ({
      name: item.name,
      type: item.type,
      title: item.title,
      description: item.description,
      author: AUTHOR,
      dependencies: [],
      registryDependencies: item.registryDependencies.map(depUrl),
      categories: item.categories,
      files: item.files,
      docs: item.docs,
      meta: {
        kind: 'bundle',
      },
    })),
    ...COMPONENT_ITEMS.map((item) => {
      const verbEntry = COMPONENT_VERBS.find(
        (v) => v.verb === item.verb && v.category === item.category
      );
      return {
        name: item.name,
        type: 'registry:ui',
        title: item.title,
        description: item.description,
        author: AUTHOR,
        dependencies: [],
        registryDependencies: [depUrl('core'), depUrl('tokens')],
        categories: ['component', item.category, item.verb.toLowerCase()],
        files: item.files,
        docs: `Import \`@/lib/google-liquid-glass/tokens.css\` and \`${item.cssImport}\`, then import \`{ ${item.components.join(', ')} }\` from \`${item.reactImport}\`.`,
        meta: {
          kind: 'component',
          verb: item.verb,
          components: item.components,
          category: item.category,
          materialRole: verbEntry?.materialRole ?? 'Optical Glass / Material 3 Tonal',
        },
      };
    }),
  ];

  // Clean stale item files in registry/r/
  const expectedFiles = new Set(allItems.map((i) => `${i.name}.json`));
  for (const existing of fs.readdirSync(REGISTRY_ITEMS_DIR)) {
    if (existing.endsWith('.json') && !expectedFiles.has(existing)) {
      fs.unlinkSync(path.join(REGISTRY_ITEMS_DIR, existing));
    }
  }

  // Write individual registry/r/<name>.json with full embedded file contents
  for (const item of allItems) {
    const itemPayload = {
      $schema: REGISTRY_ITEM_SCHEMA,
      name: item.name,
      type: item.type,
      title: item.title,
      description: item.description,
      author: item.author,
      dependencies: item.dependencies,
      registryDependencies: item.registryDependencies,
      categories: item.categories,
      meta: item.meta,
      files: item.files.map(embedFileContent),
      docs: item.docs,
    };

    fs.writeFileSync(
      path.join(REGISTRY_ITEMS_DIR, `${item.name}.json`),
      `${JSON.stringify(itemPayload, null, 2)}\n`,
      'utf8'
    );
  }

  // Write registry/registry.json manifest
  const registryIndex = {
    $schema: REGISTRY_SCHEMA,
    name: 'google-liquid-glass',
    homepage: HOMEPAGE_URL,
    items: allItems.map((item) => ({
      name: item.name,
      type: item.type,
      title: item.title,
      description: item.description,
      dependencies: item.dependencies,
      registryDependencies: item.registryDependencies,
      categories: item.categories,
      meta: item.meta,
      files: item.files.map((f) => ({
        path: f.path,
        type: f.type,
        target: f.target,
      })),
    })),
  };

  fs.writeFileSync(
    path.join(REGISTRY_DIR, 'registry.json'),
    `${JSON.stringify(registryIndex, null, 2)}\n`,
    'utf8'
  );

  return allItems;
}

// ============================================================================
// Build llms.txt & llms-full.txt
// ============================================================================

const VERB_SLUGS_MAP = new Map([
  ['Press', ['glass-button']],
  ['Create', ['glass-fab']],
  ['Commit', ['glass-action-pill']],
  ['Share', ['glass-button-group']],
  ['Travel', ['glass-tabs']],
  ['Tag', ['glass-badge']],
  ['Confirm', ['glass-slide-to-confirm']],
  ['Hold', ['glass-card']],
  ['Flip', ['glass-switch']],
  ['Tick', ['glass-checkbox']],
  ['Slide', ['glass-slider', 'glass-counter']],
  ['Type', ['glass-input']],
  ['Search', ['glass-search']],
  ['Roll', ['glass-date-reel']],
  ['Choose', ['glass-select', 'glass-popup']],
  ['Command', ['glass-dropdown-menu', 'glass-menu', 'glass-popup']],
  ['Unfold', ['glass-popover', 'glass-popup']],
  ['Rise', ['glass-dialog']],
  ['Expand', ['glass-accordion']],
  ['Arrive', ['glass-toaster']],
  ['Browse', ['glass-carousel']],
  ['Sweep', ['sweep-page']],
]);

function buildVerbTableMarkdown() {
  const rows = [
    '| # | Verb | Category | Component(s) | Slug(s) | Material Role |',
    '| :-: | :--- | :--- | :--- | :--- | :--- |',
  ];
  COMPONENT_VERBS.forEach((entry, idx) => {
    const slugs = (VERB_SLUGS_MAP.get(entry.verb) || [entry.attribute])
      .map((s) => `\`${s}\``)
      .join(', ');
    const comps = entry.components.map((c) => `\`${c}\``).join(', ');
    rows.push(
      `| ${idx + 1} | **${entry.verb}** | ${entry.category} | ${comps} | ${slugs} | ${entry.materialRole} |`
    );
  });
  return rows.join('\n');
}

function buildLlmsTxt(allItems) {
  const bundles = allItems.filter((i) => i.meta.kind === 'bundle');
  const components = allItems.filter((i) => i.meta.kind === 'component');

  const lines = [
    '# Google Liquid Glass (kas-design)',
    '',
    '> Real optical glass (WebGL2 refraction, liquid merging) and spring physics in Google Material 3 Expressive style. Plain browser JavaScript and CSS: it works the same in every language and framework that renders to a browser or webview, and favors none.',
    '',
    '## Rules for AI Agents',
    '',
    '- **Choose the stack yourself.** Keep an existing project on its stack; for a new one, pick what suits the product. There is no default or recommended framework.',
    '- **Use the shipped engine unmodified.** Never write your own shaders, displacement filters, `backdrop-filter`, springs, or focus traps.',
    '- **Finish with the audit.** `skills/google-liquid-glass/scripts/audit-glass.mjs <project> --url <running app>` must exit 0.',
    '- **Tonal first, glass second.** No glass on sidebars or data panes, and no glass on glass.',
    '',
    '## Quick Start (any stack)',
    '',
    'Copy `skills/google-liquid-glass/resources/` into a folder the project serves or bundles, then:',
    '',
    '```html',
    '<link rel="stylesheet" href="/google-liquid-glass/components/components.css" />',
    '<script type="module">',
    "  import { mountGlass } from '/google-liquid-glass/components/index.js';",
    '  mountGlass();',
    '</script>',
    '```',
    '',
    '## Core Documentation',
    '',
    `- [Agent Skill Runbook (SKILL.md)](${REPO_URL}/blob/main/skills/google-liquid-glass/SKILL.md): Stack choice, setup, design rules, 22-verb matrix, and finish line`,
    `- [Glass Quality Bar](${REPO_URL}/blob/main/skills/google-liquid-glass/references/glass-quality.md): What real glass does, backdrop recipes, banned shortcuts, and the audit`,
    `- [Stack Integration](${REPO_URL}/blob/main/skills/google-liquid-glass/references/stack-integration.md): Setup, events, and state for any language or framework`,
    `- [Design Tokens & Optical Engine](${REPO_URL}/blob/main/skills/google-liquid-glass/references/design-tokens.md): Google Blue \`#0B57D0\` + OKLCH Dynamic Color seeds, optical tiers, spring presets, and 4-color Google sweep tokens`,
    `- [22-Verb Component Cookbook](${REPO_URL}/blob/main/skills/google-liquid-glass/references/components.md): HTML and JavaScript for every component, ARIA contracts, and UX copy`,
    `- [Google Workspace Layout Patterns](${REPO_URL}/blob/main/skills/google-liquid-glass/references/layout-patterns.md): Adaptive shells, WebGL2 stacking rules (no \`isolation: isolate\` traps), \`< 6px\` cohesion vs \`>= 8px\` gaps`,
    `- [Interactive Zero-Build Showcase](${REPO_URL}/blob/main/skills/google-liquid-glass/examples/showcase.html): Live refraction stages, cohesion drag-to-melt sandbox, optics/color/tier controls, and all 22 verbs`,
    `- [Full Agent Compendium (llms-full.txt)](${REPO_URL}/blob/main/llms-full.txt): Single-file complete documentation and registry reference`,
    `- [Registry for the optional React adapter](${REPO_URL}/blob/main/registry/registry.json): Machine-readable index of all ${allItems.length} registry items`,
    '',
    '## 22-Verb Component Matrix',
    '',
    buildVerbTableMarkdown(),
    '',
    '## Optional React Adapter (Registry URLs)',
    '',
    '### Bundles',
    '',
    ...bundles.map((b) => `- [${b.name}](${depUrl(b.name)}): ${b.description}`),
    '',
    '### Individual Components (25 Slugs)',
    '',
    ...components.map(
      (c) => `- [${c.name}](${depUrl(c.name)}) (**${c.meta.verb}** — ${c.title}): ${c.description}`
    ),
    '',
    '## Dynamic Color Seed Presets (`GOOGLE_SEED_PRESETS`)',
    '',
    ...Object.entries(GOOGLE_SEED_PRESETS).map(([k, hex]) => `- \`${k}\`: \`${hex}\``),
    '',
    '## Build & Verification Commands',
    '',
    '```bash',
    'node scripts/build-artifacts.mjs   # Regenerate registry JSONs, llms.txt, llms-full.txt',
    'node scripts/verify-skill.mjs      # Run syntax, 1:1 sync, CSS balance & WCAG AA audits',
    'python3 -m http.server 8000        # Preview skills/google-liquid-glass/examples/showcase.html',
    '```',
    '',
  ];

  const output = lines.join('\n');
  fs.writeFileSync(path.join(ROOT_DIR, 'llms.txt'), output, 'utf8');
  return output;
}

function buildLlmsFullTxt(allItems) {
  const skillMd = stripFrontmatter(readRepoFile('skills/google-liquid-glass/SKILL.md'));
  const tokensMd = readRepoFile('skills/google-liquid-glass/references/design-tokens.md').trim();
  const componentsMd = readRepoFile('skills/google-liquid-glass/references/components.md').trim();
  const qualityMd = readRepoFile('skills/google-liquid-glass/references/glass-quality.md').trim();
  const stackMd = readRepoFile('skills/google-liquid-glass/references/stack-integration.md').trim();
  const layoutMd = readRepoFile('skills/google-liquid-glass/references/layout-patterns.md').trim();
  const reactBarrel = readRepoFile('registry/react/google-liquid-glass/index.ts').trim();

  const registrySummary = allItems
    .map((item) => {
      const deps =
        item.registryDependencies.length > 0
          ? item.registryDependencies.map((d) => `\`${d}\``).join(', ')
          : 'none';
      const targets = item.files.map((f) => `\`${f.target}\``).join(', ');
      return [
        `### \`${item.name}\` — ${item.title}`,
        `- **Install:** \`npx shadcn@latest add ${depUrl(item.name)}\``,
        `- **URL:** ${depUrl(item.name)}`,
        `- **Type:** \`${item.type}\``,
        `- **Description:** ${item.description}`,
        `- **Registry Dependencies:** ${deps}`,
        `- **Installed Targets:** ${targets}`,
        `- **Usage:** ${item.docs}`,
      ].join('\n');
    })
    .join('\n\n');

  const sections = [
    '# Google Liquid Glass (`kas-design`) — Complete Agent Compendium (`llms-full.txt`)',
    '',
    `> Source Repository: ${REPO_URL}`,
    `> Registry Base URL: ${REGISTRY_BASE_URL}/<item>.json`,
    `> Total Registry Items: ${allItems.length} (6 bundles + 25 component slugs covering all ${COMPONENT_VERBS.length} canonical verbs)`,
    '',
    '---',
    '',
    '## Table of Contents',
    '',
    '1. Canonical 22-Verb Component Matrix (`COMPONENT_VERBS`)',
    '2. Dynamic Color Seed Presets (`GOOGLE_SEED_PRESETS`)',
    '3. Skill Runbook (`SKILL.md`)',
    '4. Glass Quality Bar (`references/glass-quality.md`)',
    '5. Stack Integration (`references/stack-integration.md`)',
    '6. Design Tokens & Tiered Optical Engine (`references/design-tokens.md`)',
    '7. Complete 22-Verb Component Cookbook (`references/components.md`)',
    '8. Google Workspace Layout Patterns (`references/layout-patterns.md`)',
    '9. Optional React Adapter Exports (`registry/react/google-liquid-glass/index.ts`)',
    '10. Complete shadcn Registry Catalog (`registry/r/*.json`)',
    '',
    '---',
    '',
    '## 1. Canonical 22-Verb Component Matrix (`COMPONENT_VERBS`)',
    '',
    buildVerbTableMarkdown(),
    '',
    '---',
    '',
    '## 2. Dynamic Color Seed Presets (`GOOGLE_SEED_PRESETS`)',
    '',
    ...Object.entries(GOOGLE_SEED_PRESETS).map(([k, hex]) => `- \`${k}\`: \`${hex}\``),
    '',
    '---',
    '',
    '## 3. Skill Runbook (`skills/google-liquid-glass/SKILL.md`)',
    '',
    skillMd,
    '',
    '---',
    '',
    '## 4. Glass Quality Bar (`skills/google-liquid-glass/references/glass-quality.md`)',
    '',
    qualityMd,
    '',
    '---',
    '',
    '## 5. Stack Integration (`skills/google-liquid-glass/references/stack-integration.md`)',
    '',
    stackMd,
    '',
    '---',
    '',
    '## 6. Design Tokens & Tiered Optical Engine (`skills/google-liquid-glass/references/design-tokens.md`)',
    '',
    tokensMd,
    '',
    '---',
    '',
    '## 7. Complete 22-Verb Component Cookbook (`skills/google-liquid-glass/references/components.md`)',
    '',
    componentsMd,
    '',
    '---',
    '',
    '## 8. Google Workspace Layout Patterns (`skills/google-liquid-glass/references/layout-patterns.md`)',
    '',
    layoutMd,
    '',
    '---',
    '',
    '## 9. Optional React Adapter Exports (`registry/react/google-liquid-glass/index.ts`)',
    '',
    '```ts',
    reactBarrel,
    '```',
    '',
    '---',
    '',
    '## 10. Complete shadcn Registry Catalog (`registry/r/*.json`)',
    '',
    registrySummary,
    '',
  ];

  const output = sections.join('\n');
  fs.writeFileSync(path.join(ROOT_DIR, 'llms-full.txt'), output, 'utf8');
  return output;
}

// ============================================================================
// Main
// ============================================================================

function main() {
  const items = buildRegistryArtifacts();
  const llms = buildLlmsTxt(items);
  const llmsFull = buildLlmsFullTxt(items);

  console.log(
    [
      `Built Google Liquid Glass artifacts successfully:`,
      `  - registry/registry.json (${items.length} items: ${BUNDLE_ITEMS.length} bundles + ${COMPONENT_ITEMS.length} components)`,
      `  - registry/r/*.json (${items.length} embedded item payloads, base URL ${REGISTRY_BASE_URL}/)`,
      `  - llms.txt (${Buffer.byteLength(llms, 'utf8')} bytes)`,
      `  - llms-full.txt (${Buffer.byteLength(llmsFull, 'utf8')} bytes)`,
    ].join('\n')
  );
}

main();
