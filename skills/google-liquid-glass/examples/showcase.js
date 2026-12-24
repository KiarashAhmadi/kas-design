/**
 * Google Liquid Glass — Zero-Build Interactive Showcase Runtime
 *
 * Strictly zero external dependencies and ZERO continuous animation-frame polling loops
 * so the shared WebGL2 optical engine genuinely rests at 0% idle RAF / 0% idle GPU.
 */

import {
  initGoogleLiquidGlass,
  getOpticalEngine,
  registerGlassSurface,
  linkGlassPair,
  setOpticalConfig,
  getOpticalConfig,
  getEngineStats,
  setOpticalTier,
  getOpticalTier,
  getRequestedOpticalTier,
  onOpticalTierChange,
  setMotionPreset,
  getMotionPreset,
  attachFluidPhysics,
  attachCohesionGroup,
  GOOGLE_SEED_PRESETS,
  applyDynamicSeed,
  contrastRatio,
  invalidateBackdrop,
  prefersReducedMotion,
  prefersReducedTransparency,
} from '../resources/core/index.js';

import {
  COMPONENT_VERBS,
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
  GlassSwitch,
  GlassCheckbox,
  GlassSlider,
  GlassCounter,
  GlassInput,
  GlassSearch,
  GlassDateReel,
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
} from '../resources/components/index.js';

const REGISTRY_BASE = 'https://raw.githubusercontent.com/KiarashAhmadi/kas-design/main/registry/r';

const DEFAULT_OPTICS = Object.freeze({
  refraction: 1.0,
  dispersion: 0.45,
  specular: 0.85,
  ambientMirror: 0.75,
  blur: 1.0,
});

const SEED_META = [
  { key: 'googleBlue', label: 'Google Blue', hex: GOOGLE_SEED_PRESETS.googleBlue },
  { key: 'geminiViolet', label: 'Gemini Violet', hex: GOOGLE_SEED_PRESETS.geminiViolet },
  { key: 'emerald', label: 'Emerald', hex: GOOGLE_SEED_PRESETS.emerald },
  { key: 'amber', label: 'Amber', hex: GOOGLE_SEED_PRESETS.amber },
  { key: 'crimson', label: 'Crimson', hex: GOOGLE_SEED_PRESETS.crimson },
  { key: 'teal', label: 'Teal', hex: GOOGLE_SEED_PRESETS.teal },
];

const VERB_SLUGS = Object.freeze({
  Press: 'glass-button',
  Create: 'glass-fab',
  Commit: 'glass-action-pill',
  Share: 'glass-button-group',
  Travel: 'glass-tabs',
  Tag: 'glass-badge',
  Confirm: 'glass-slide-to-confirm',
  Hold: 'glass-card',
  Flip: 'glass-switch',
  Tick: 'glass-checkbox',
  Slide: 'glass-slider',
  Type: 'glass-input',
  Search: 'glass-search',
  Roll: 'glass-date-reel',
  Choose: 'glass-select',
  Command: 'glass-dropdown-menu',
  Unfold: 'glass-popover',
  Rise: 'glass-dialog',
  Expand: 'glass-accordion',
  Arrive: 'glass-toaster',
  Browse: 'glass-carousel',
  Sweep: 'sweep-page',
});

// ============================================================================
// 1. Initialize Shared Optical & Physics Engine + Global Toaster
// ============================================================================

initGoogleLiquidGlass(document, {
  tier: 'auto',
  preset: 'fluid',
});

const root = document.documentElement;
const appShell = document.getElementById('appShell');
const mainCanvas = document.getElementById('mainCanvas');
const topbar = document.getElementById('topbar');

const toaster = GlassToaster.create({
  position: 'bottom-end',
  tone: 'inverse',
  maxVisible: 4,
  duration: 4200,
  pageLean: true,
  leanStrength: 0.32,
  leanTarget: mainCanvas,
});

// Clipboard helper with graceful fallback
async function copyText(text, label = 'Snippet') {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    toaster.toast({
      title: `Copied ${label}`,
      description: 'Ready to paste verbatim into your project.',
      variant: 'success',
      duration: 2800,
    });
  } catch {
    toaster.toast({
      title: 'Clipboard unavailable',
      description: 'Select the code text manually to copy.',
      variant: 'warning',
      duration: 3200,
    });
  }
}

// ============================================================================
// 2. High-Contrast Procedural Optical Backdrop Artwork (Zero RAF!)
// ============================================================================

let activeSeedHex = GOOGLE_SEED_PRESETS.googleBlue;

function isDarkTheme() {
  if (root.dataset.theme === 'dark') return true;
  if (root.dataset.theme === 'light') return false;
  return Boolean(window.matchMedia?.('(prefers-color-scheme: dark)')?.matches);
}

function paintOpticalBackdropCanvas(canvas, variant = 'hero') {
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(320, Math.round(rect.width || 960));
  const h = Math.max(240, Math.round(rect.height || 380));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const dark = isDarkTheme();

  // Deep luminous base canvas so refraction & rim dispersion pop dramatically
  const baseGrad = ctx.createLinearGradient(0, 0, w, h);
  if (variant === 'sandbox') {
    baseGrad.addColorStop(0, dark ? '#050d21' : '#0b1e48');
    baseGrad.addColorStop(0.5, dark ? '#121036' : '#1b2668');
    baseGrad.addColorStop(1, dark ? '#052224' : '#0b3838');
  } else {
    baseGrad.addColorStop(0, dark ? '#061129' : '#0a2152');
    baseGrad.addColorStop(0.52, dark ? '#13163c' : '#1d2b6c');
    baseGrad.addColorStop(1, dark ? '#07222b' : '#0c3846');
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Vivid Google chromatic optical blooms (Blue, Violet, Red, Yellow, Green)
  const orbs =
    variant === 'sandbox'
      ? [
          { x: 0.14, y: 0.25, r: 0.44, color: 'rgba(26, 115, 232, 0.92)' },
          { x: 0.44, y: 0.78, r: 0.42, color: 'rgba(217, 48, 37, 0.78)' },
          { x: 0.72, y: 0.22, r: 0.44, color: 'rgba(249, 171, 0, 0.85)' },
          { x: 0.9, y: 0.74, r: 0.46, color: 'rgba(24, 128, 56, 0.88)' },
          { x: 0.54, y: 0.34, r: 0.34, color: 'rgba(101, 85, 235, 0.82)' },
        ]
      : [
          { x: 0.12, y: 0.2, r: 0.52, color: 'rgba(26, 115, 232, 0.95)' },
          { x: 0.86, y: 0.16, r: 0.46, color: 'rgba(101, 85, 235, 0.88)' },
          { x: 0.76, y: 0.86, r: 0.46, color: 'rgba(24, 128, 56, 0.82)' },
          { x: 0.48, y: 0.94, r: 0.4, color: 'rgba(249, 171, 0, 0.80)' },
          { x: 0.92, y: 0.54, r: 0.35, color: 'rgba(217, 48, 37, 0.72)' },
        ];

  for (const orb of orbs) {
    const cx = w * orb.x;
    const cy = h * orb.y;
    const rad = Math.max(w, h) * orb.r;
    const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    rg.addColorStop(0, orb.color);
    rg.addColorStop(0.55, orb.color.replace(/[\d.]+\)$/, '0.32)'));
    rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
  }

  // High-contrast diagonal chromatic glass-prism ribbons (makes Snell lens bending crystal clear!)
  ctx.save();
  ctx.translate(w * 0.52, h * 0.5);
  ctx.rotate(variant === 'sandbox' ? -0.24 : -0.32);
  const ribbons = [
    { y: -115, h: 24, color: 'rgba(66, 133, 244, 0.65)' },
    { y: -76, h: 18, color: 'rgba(255, 255, 255, 0.24)' },
    { y: -40, h: 26, color: 'rgba(234, 67, 53, 0.62)' },
    { y: 4, h: 22, color: 'rgba(251, 188, 4, 0.66)' },
    { y: 46, h: 26, color: 'rgba(52, 168, 83, 0.64)' },
    { y: 92, h: 16, color: 'rgba(168, 199, 250, 0.35)' },
  ];
  for (const r of ribbons) {
    ctx.fillStyle = r.color;
    ctx.fillRect(-w, r.y, w * 2, r.h);
  }
  ctx.restore();

  // Sharp architectural optical grid + concentric refraction target rings
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1;
  const step = variant === 'sandbox' ? 28 : 34;
  ctx.beginPath();
  for (let x = step; x < w; x += step) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
  }
  for (let y = step; y < h; y += step) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
  }
  ctx.stroke();

  // Concentric optical lens calibration rings behind glass widgets
  const ringCx = variant === 'sandbox' ? w * 0.5 : w * 0.74;
  const ringCy = variant === 'sandbox' ? h * 0.48 : h * 0.44;
  for (let i = 1; i <= 5; i += 1) {
    ctx.beginPath();
    ctx.arc(ringCx, ringCy, i * 44, 0, Math.PI * 2);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.28)' : 'rgba(168, 199, 250, 0.22)';
    ctx.lineWidth = i === 2 ? 2 : 1;
    ctx.stroke();
  }

  // Crisp high-contrast geometric accent dots & active seed ribbon
  ctx.fillStyle = activeSeedHex;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.arc(w * 0.22, h * 0.74, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.restore();
}

const heroArtCanvas = document.getElementById('heroArtCanvas');
const sandboxArtCanvas = document.getElementById('sandboxArtCanvas');

function repaintAllOpticalCanvases() {
  paintOpticalBackdropCanvas(heroArtCanvas, 'hero');
  paintOpticalBackdropCanvas(sandboxArtCanvas, 'sandbox');
  invalidateBackdrop(false);
}

repaintAllOpticalCanvases();

let resizeRepaintTimer = null;
window.addEventListener(
  'resize',
  () => {
    clearTimeout(resizeRepaintTimer);
    resizeRepaintTimer = window.setTimeout(() => {
      repaintAllOpticalCanvases();
      if (typeof clampOrRelayoutDroplets === 'function') clampOrRelayoutDroplets();
    }, 120);
  },
  { passive: true }
);

// ============================================================================
// 3. Google Workspace Shell: Theme, Collapsible Rail, Topbar Search & Scroll-Spy
// ============================================================================

const themeToggleBtn = document.getElementById('themeToggleBtn');
const themeIcon = document.getElementById('themeIcon');

function syncThemeUI() {
  const dark = isDarkTheme();
  themeIcon.textContent = dark ? 'light_mode' : 'dark_mode';
  themeToggleBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
}

function toggleTheme(silent = false) {
  root.dataset.theme = isDarkTheme() ? 'light' : 'dark';
  syncThemeUI();
  repaintAllOpticalCanvases();
  if (!silent) {
    toaster.toast({
      title: `Switched to ${isDarkTheme() ? 'Dark' : 'Light'} theme`,
      description: 'Optical tint, adaptive contrast, and M3 tonal surfaces updated.',
      duration: 2400,
    });
  }
}

syncThemeUI();
themeToggleBtn.addEventListener('click', () => toggleTheme(false));

// Collapsible Navigation Rail (80px <-> 256px drawer) + Rail GlassFAB
const railToggleBtn = document.getElementById('railToggleBtn');
const railFabSlot = document.getElementById('railFabSlot');

const railFab = GlassFAB.create({
  icon: 'add',
  label: 'New demo',
  extended: true,
  collapsed: true,
  ariaLabel: 'Trigger quick action toast',
  onClick: () => {
    toaster.toast({
      title: 'Workspace draft created',
      description: 'GlassFAB squircle + elevation bloom triggered.',
      variant: 'success',
      actionLabel: 'Undo',
      onAction: () => {
        toaster.toast({ title: 'Draft creation undone', duration: 2000 });
      },
    });
  },
});
railFabSlot.appendChild(railFab.el);
// Rail is sticky at z:20 above the z:1 WebGL2 canvas; keep rail FAB on CSS optical glass so
// its + icon and label are never occluded by the shared fixed canvas.
registerGlassSurface(railFab.el, { cssOnly: true, variant: 'overlay' });

railToggleBtn.addEventListener('click', () => {
  const next = appShell.dataset.railExpanded !== 'true';
  appShell.dataset.railExpanded = String(next);
  railToggleBtn.setAttribute('aria-expanded', String(next));
  railToggleBtn.setAttribute('aria-label', next ? 'Collapse navigation drawer' : 'Expand navigation drawer');
  railFab.setCollapsed(!next);
  window.setTimeout(() => {
    repaintAllOpticalCanvases();
    getOpticalEngine().requestRender();
  }, 360);
});

// Topbar scrolled shadow cue (passive listener, zero RAF)
window.addEventListener(
  'scroll',
  () => {
    topbar.dataset.scrolled = String(window.scrollY > 8);
  },
  { passive: true }
);

// Scroll-spy for Navigation Rail items
const railLinks = Array.from(document.querySelectorAll('.sc-rail-item[data-nav-target]'));
function setActiveRailNav(id) {
  for (const link of railLinks) {
    if (link.dataset.navTarget === id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

if (typeof IntersectionObserver !== 'undefined') {
  const sections = railLinks
    .map((l) => document.getElementById(l.dataset.navTarget))
    .filter(Boolean);
  const io = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (visible[0]?.target?.id) {
        setActiveRailNav(visible[0].target.id);
      }
    },
    { rootMargin: '-18% 0px -58% 0px', threshold: [0.05, 0.2, 0.4] }
  );
  sections.forEach((s) => io.observe(s));
}

// Jump & highlight helper for search and telemetry links
let highlightTimer = null;
function jumpToSection(el) {
  if (!el) return;
  el.scrollIntoView({ behavior: root.dataset.glgReducedMotion === 'true' ? 'auto' : 'smooth', block: 'center' });
  document.querySelectorAll('.sc-verb-card[data-highlighted="true"]').forEach((c) => {
    c.dataset.highlighted = 'false';
  });
  if (el.classList.contains('sc-verb-card')) {
    el.dataset.highlighted = 'true';
    clearTimeout(highlightTimer);
    highlightTimer = window.setTimeout(() => {
      el.dataset.highlighted = 'false';
    }, 2200);
  }
}

// Top App Bar 56px GlassSearch pill (live jump-to-verb search + budding scope droplets!)
const globalSearchItems = [
  {
    id: 'jump-optics',
    label: 'Live Optics & Dynamic Color Lab',
    subtitle: 'Refraction, dispersion, Fresnel, ambient mirror, 6 Google seeds, tiers & telemetry',
    icon: 'tune',
    scope: 'lab',
    category: 'Lab',
    targetId: 'controls-dock',
  },
  {
    id: 'jump-cohesion',
    label: 'Cohesion Drag-to-Melt Sandbox',
    subtitle: 'Drag droplets within < 6px for real WebGL2 SDF smooth-min liquid necks',
    icon: 'water_drop',
    scope: 'lab',
    category: 'Lab',
    targetId: 'cohesion-lab',
  },
  ...COMPONENT_VERBS.map((entry) => ({
    id: `verb-${entry.verb.toLowerCase()}`,
    label: `${entry.verb} — ${entry.components.join(', ')}`,
    subtitle: entry.description,
    icon:
      entry.category === 'actions'
        ? 'touch_app'
        : entry.category === 'inputs'
          ? 'toggle_on'
          : 'layers',
    scope: entry.category,
    category: entry.category,
    badge: entry.verb,
    targetId: `verb-${entry.verb.toLowerCase()}`,
  })),
];

const globalSearch = GlassSearch.create({
  placeholder: 'Jump to any of the 22 verbs, components, or optics lab…',
  label: 'Search 22 Google Liquid Glass verbs and components',
  maxResults: 10,
  scopes: [
    { id: 'all', label: 'All (22)', icon: 'apps' },
    { id: 'actions', label: 'Actions', icon: 'touch_app' },
    { id: 'inputs', label: 'Inputs', icon: 'toggle_on' },
    { id: 'overlays', label: 'Overlays', icon: 'layers' },
    { id: 'lab', label: 'Optics Lab', icon: 'science' },
  ],
  items: globalSearchItems,
  onSelect: (item) => {
    const target = document.getElementById(item.targetId);
    jumpToSection(target);
  },
});
document.getElementById('globalSearchHost').appendChild(globalSearch.el);
// Topbar is sticky at z:30 above the z:1 WebGL2 canvas; keep the search pill's frosted CSS
// material intact by registering it as an overlay variant instead of bar.
const topbarSearchPill = globalSearch.el.querySelector('.glg-search-pill');
if (topbarSearchPill) {
  registerGlassSurface(topbarSearchPill, { cssOnly: true, variant: 'overlay' });
}

// Quick Topbar Telemetry & Sweep buttons
document.getElementById('telemetryPillBtn').addEventListener('click', () => {
  jumpToSection(document.getElementById('controls-dock'));
});

document.getElementById('quickSweepBtn').addEventListener('click', () => {
  void sweepPage({
    direction: 'left-to-right',
    duration: 840,
    label: 'Toggling color theme via 4-color Google sweep',
    onMidpoint: () => toggleTheme(true),
  });
});

// Hero controls & Install Verbatim buttons
const heroActionPill = GlassActionPill.create({
  labels: {
    idle: 'Deploy preview',
    loading: 'Deploying…',
    success: 'Deployed',
    error: 'Retry deploy',
  },
  icons: {
    idle: 'rocket_launch',
    success: 'check_circle',
    error: 'error',
  },
  autoResetMs: 2500,
  onAction: () =>
    new Promise((resolve) => {
      window.setTimeout(() => {
        toaster.toast({
          title: 'Preview live on staging',
          description: 'SDF droplet merged cleanly back into the primary pill.',
          variant: 'success',
          duration: 3200,
        });
        resolve();
      }, 1150);
    }),
});
document.getElementById('heroActionPillHost').appendChild(heroActionPill.el);

document.getElementById('heroRefractBtn').addEventListener('click', () => {
  toaster.toast({
    title: 'Fluid spring physics active',
    description: `Current preset: ${getMotionPreset()} · Active tier: ${getOpticalTier().toUpperCase()}`,
    duration: 2800,
  });
});

const QUICK_START = `<link rel="stylesheet" href="/google-liquid-glass/components/components.css" />
<script type="module">
  import { mountGlass } from '/google-liquid-glass/components/index.js';
  mountGlass();
</script>`;

document.getElementById('copyInstallAllBtn').addEventListener('click', () => {
  void copyText(QUICK_START, 'Quick start for any stack');
});

document.getElementById('copyVanillaImportBtn').addEventListener('click', () => {
  void copyText(`npx shadcn@latest add ${REGISTRY_BASE}/all.json`, 'Optional React adapter command');
});

// ============================================================================
// 4. Live Optics, Dynamic Color, Motion Preset, Tier & A11y Control Dock
// ============================================================================

const opticsSlidersHost = document.getElementById('opticsSlidersHost');
const opticControls = {};

const OPTIC_SLIDER_SPECS = [
  { key: 'refraction', label: 'Refraction', min: 0, max: 2, step: 0.05, value: DEFAULT_OPTICS.refraction },
  { key: 'dispersion', label: 'Rim dispersion', min: 0, max: 2, step: 0.05, value: DEFAULT_OPTICS.dispersion },
  { key: 'specular', dataOptic: 'fresnel', label: 'Fresnel specular', min: 0, max: 2, step: 0.05, value: DEFAULT_OPTICS.specular },
  { key: 'ambientMirror', label: 'Ambient mirror', min: 0, max: 2, step: 0.05, value: DEFAULT_OPTICS.ambientMirror },
  { key: 'blur', label: 'Frost blur', min: 0, max: 2.2, step: 0.05, value: DEFAULT_OPTICS.blur },
];

for (const spec of OPTIC_SLIDER_SPECS) {
  const slider = GlassSlider.create({
    label: spec.label,
    min: spec.min,
    max: spec.max,
    step: spec.step,
    value: spec.value,
    formatValue: (v) => `${Number(v).toFixed(2)}×`,
    onInput: (v) => {
      setOpticalConfig({ [spec.key]: Number(v) });
    },
    onChange: (v) => {
      setOpticalConfig({ [spec.key]: Number(v) });
    },
  });
  slider.el.dataset.optic = spec.dataOptic || spec.key;
  opticsSlidersHost.appendChild(slider.el);
  opticControls[spec.key] = slider;
}

// Dynamic Color Seed Swatches (all 6 GOOGLE_SEED_PRESETS + custom color picker)
const seedSwatchesHost = document.getElementById('seedSwatchesHost');
const customSeedPicker = document.getElementById('customSeedPicker');
const activeSeedHexEl = document.getElementById('activeSeedHex');
const seedContrastBadge = document.getElementById('seedContrastBadge');
const seedButtons = new Map();

function selectDynamicSeed(hex, silent = false) {
  const { palette } = applyDynamicSeed(hex);
  activeSeedHex = palette.seed;
  customSeedPicker.value = palette.seed;
  activeSeedHexEl.textContent = palette.seed;

  const ratioLight = contrastRatio(palette.light.primary, palette.light.surface);
  const ratioDark = contrastRatio(palette.dark.primary, palette.dark.surface);
  seedContrastBadge.textContent = `AA ${Math.min(ratioLight, ratioDark).toFixed(1)}:1+`;

  for (const [presetHex, btn] of seedButtons.entries()) {
    btn.setAttribute('aria-pressed', String(presetHex.toLowerCase() === palette.seed.toLowerCase()));
  }

  repaintAllOpticalCanvases();
  if (!silent) {
    toaster.toast({
      title: `Dynamic Color seeded from ${palette.seed}`,
      description: `Light & Dark M3 palettes verified WCAG AA (${ratioLight.toFixed(1)}:1 / ${ratioDark.toFixed(1)}:1).`,
      duration: 2800,
    });
  }
}

for (const seed of SEED_META) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'sc-seed-btn';
  btn.dataset.seedKey = seed.key;
  btn.setAttribute('aria-pressed', String(seed.key === 'googleBlue'));
  btn.innerHTML = `<span class="sc-seed-dot" style="background: ${seed.hex};" aria-hidden="true"></span><span>${seed.label}</span>`;
  btn.addEventListener('click', () => selectDynamicSeed(seed.hex, false));
  seedSwatchesHost.appendChild(btn);
  seedButtons.set(seed.hex, btn);
}

customSeedPicker.addEventListener('input', (e) => {
  selectDynamicSeed(e.target.value, true);
});
customSeedPicker.addEventListener('change', (e) => {
  selectDynamicSeed(e.target.value, false);
});

// Initialize seed readout silently with Google Blue
selectDynamicSeed(GOOGLE_SEED_PRESETS.googleBlue, true);

// Motion Preset Segmented Tabs (fluid / calibrated / quick)
const motionPresetTabs = GlassTabs.create({
  ariaLabel: 'Motion preset selector',
  tabs: [
    { label: 'Fluid', value: 'fluid', selected: true },
    { label: 'Calibrated', value: 'calibrated' },
    { label: 'Quick', value: 'quick' },
  ],
});
motionPresetTabs.el.addEventListener('change', (e) => {
  const preset = e.detail?.value;
  if (!preset) return;
  setMotionPreset(preset);
  toaster.toast({
    title: `Motion preset: ${preset}`,
    description:
      preset === 'fluid'
        ? 'Full fluid springs, hover swell wobble, and rubber-band pull enabled.'
        : preset === 'calibrated'
          ? 'Restrained Material 3 spatial bounce with tighter damping.'
          : 'Snappy minimal transitions for high-density workflows.',
    duration: 2600,
  });
});
document.getElementById('motionPresetTabsHost').appendChild(motionPresetTabs.el);

// Optical Tier Override Segmented Tabs (auto / webgl2 / svg / css)
let savedRequestedTier = 'auto';
let simulatedReducedTransparency = false;

const opticalTierTabs = GlassTabs.create({
  ariaLabel: 'Optical rendering tier override',
  tabs: [
    { label: 'Auto', value: 'auto', selected: true },
    { label: 'WebGL2', value: 'webgl2' },
    { label: 'SVG', value: 'svg' },
    { label: 'CSS', value: 'css' },
  ],
});
opticalTierTabs.el.addEventListener('change', (e) => {
  const requested = e.detail?.value || 'auto';
  savedRequestedTier = requested;
  if (simulatedReducedTransparency) {
    toaster.toast({
      title: 'Reduced Transparency simulation is active',
      description: 'Turn off Reduced Transparency to preview optical tiers.',
      duration: 2800,
    });
    return;
  }
  const active = setOpticalTier(requested);
  toaster.toast({
    title: `Optical tier: ${active.toUpperCase()}`,
    description:
      active === 'webgl2'
        ? 'Tier 1 shared WebGL2 SDF lens shader active.'
        : active === 'svg'
          ? 'Tier 2 dynamic per-element SDF SVG displacement active.'
          : 'Tier 3 calibrated CSS backdrop-filter + specular rims active.',
    duration: 2800,
  });
  updateTelemetryUI();
});
document.getElementById('opticalTierTabsHost').appendChild(opticalTierTabs.el);

// Live A11y Simulation Switches (data-glg-reduced-motion & data-glg-reduced-transparency)
const simReducedMotionSwitch = GlassSwitch.create({
  label: 'Simulate Reduced Motion',
  description: 'Sets data-glg-reduced-motion="true"',
  checked: prefersReducedMotion(),
  onChange: (checked) => {
    root.dataset.glgReducedMotion = String(checked);
    toaster.toast({
      title: checked ? 'Reduced Motion simulated' : 'Fluid motion restored',
      description: checked
        ? 'Springs & transitions snap crisply (mirrors prefers-reduced-motion: reduce).'
        : 'Dual-family spatial & effects springs active.',
      duration: 2600,
    });
  },
});
document.getElementById('simReducedMotionHost').appendChild(simReducedMotionSwitch.el);

const simReducedTransparencySwitch = GlassSwitch.create({
  label: 'Simulate Reduced Transparency',
  description: 'Sets data-glg-reduced-transparency="true"',
  checked: prefersReducedTransparency(),
  onChange: (checked) => {
    simulatedReducedTransparency = checked;
    root.dataset.glgReducedTransparency = String(checked);
    if (checked) {
      setOpticalTier('css');
      root.setAttribute('data-glg-tier', 'solid');
    } else {
      setOpticalTier(savedRequestedTier);
    }
    updateTelemetryUI();
    toaster.toast({
      title: checked ? 'Solid M3 fallback active' : 'Optical glass restored',
      description: checked
        ? 'All translucent glass elevated to opaque solid M3 surfaces (mirrors prefers-reduced-transparency).'
        : `Resumed ${getOpticalTier().toUpperCase()} optical rendering.`,
      duration: 2800,
    });
  },
});
document.getElementById('simReducedTransparencyHost').appendChild(simReducedTransparencySwitch.el);

// Reset Defaults button
document.getElementById('resetOpticsBtn').addEventListener('click', () => {
  setOpticalConfig({ ...DEFAULT_OPTICS });
  for (const spec of OPTIC_SLIDER_SPECS) {
    opticControls[spec.key]?.setValue(spec.value, { emit: false });
  }
  selectDynamicSeed(GOOGLE_SEED_PRESETS.googleBlue, true);
  setMotionPreset('fluid');
  motionPresetTabs.select('fluid', { silent: true });
  simulatedReducedTransparency = false;
  savedRequestedTier = 'auto';
  delete root.dataset.glgReducedMotion;
  delete root.dataset.glgReducedTransparency;
  simReducedMotionSwitch.setChecked(false, { emit: false });
  simReducedTransparencySwitch.setChecked(false, { emit: false });
  setOpticalTier('auto');
  opticalTierTabs.select('auto', { silent: true });
  updateTelemetryUI();
  toaster.toast({ title: 'Optics & calibration reset to Google defaults', duration: 2400 });
});

// Live Engine Telemetry Readout (low-frequency 500ms interval — NEVER wakes WebGL2 RAF!)
const teleTier = document.getElementById('teleTier');
const teleContexts = document.getElementById('teleContexts');
const teleSurfaces = document.getElementById('teleSurfaces');
const telePairs = document.getElementById('telePairs');
const teleFrames = document.getElementById('teleFrames');
const teleRaf = document.getElementById('teleRaf');
const telemetryPillDot = document.getElementById('telemetryPillDot');
const telemetryPillText = document.getElementById('telemetryPillText');

// Writes only what changed: DOM edits near glass make the engine re-check what it refracts
function setText(el, text) {
  if (el.textContent !== text) el.textContent = text;
}

function updateTelemetryUI() {
  const stats = getEngineStats();
  const displayTier = simulatedReducedTransparency ? 'solid (sim)' : stats.tier;
  const rafActive = Boolean(stats.rafActive) && !simulatedReducedTransparency;
  const rafLabel = rafActive ? 'RAF: ACTIVE' : 'RAF: IDLE (0% GPU)';

  setText(teleTier, displayTier.toUpperCase());
  setText(teleContexts, String(stats.contextCount));
  setText(teleSurfaces, `${stats.surfaceCount} (${stats.visibleCount})`);
  setText(telePairs, String(stats.pairCount));
  setText(teleFrames, String(stats.framesRendered));
  setText(teleRaf, rafLabel);
  teleRaf.dataset.state = rafActive ? 'active' : 'idle';

  telemetryPillDot.dataset.active = String(rafActive);
  setText(telemetryPillText, `${displayTier.toUpperCase()} · ${stats.surfaceCount} surf · ${rafLabel}`);
}

onOpticalTierChange(() => updateTelemetryUI());
updateTelemetryUI();
window.setInterval(updateTelemetryUI, 500);

// ============================================================================
// 5. Interactive Cohesion Drag-to-Melt Sandbox (< 6px SDF smin necks)
// ============================================================================

const cohesionStage = document.getElementById('cohesionStage');
const sandboxStatus = document.getElementById('sandboxStatus');
const sandboxStatusText = document.getElementById('sandboxStatusText');
const droplets = ['dropA', 'dropB', 'dropC', 'dropD']
  .map((id) => document.getElementById(id))
  .filter(Boolean);

const dropletHandles = new Map();
for (const el of droplets) {
  const handle = registerGlassSurface(el, {
    variant: 'clear',
    refract: 1.22,
    dispersion: 0.78,
    blur: 5.0,
    elevation: 6,
  });
  dropletHandles.set(el, handle);
}

const cohesionCleanup = attachCohesionGroup(cohesionStage, {
  selector: '[data-glg-cohesion-item]',
  gapThreshold: 6,
  k: 28,
  maxDistance: 44,
  elasticAttract: true,
});

let lastSandboxMode = 'separate';

function layoutDroplets(mode = 'separate', animate = true) {
  lastSandboxMode = mode;
  const stageRect = cohesionStage.getBoundingClientRect();
  const stageW = Math.max(240, Math.round(stageRect.width || 358));
  const stageH = Math.max(220, Math.round(stageRect.height || 320));

  const widths = droplets.map((el) => el.offsetWidth || 104);
  const heights = droplets.map((el) => el.offsetHeight || 50);
  const gap = mode === 'melted' ? 3 : mode === 'reset' ? 28 : 22;

  const totalSingleRowW = widths.reduce((sum, w) => sum + w, 0) + gap * (droplets.length - 1);
  const useTwoRows = totalSingleRowW > stageW - 24;

  if (useTwoRows) {
    // 2x2 centered cluster on compact mobile screens (guarantees zero horizontal overflow
    // and crisp < 6px horizontal + vertical smin liquid melting in 'melted' mode)
    const row1W = widths[0] + widths[1] + gap;
    const row2W = (widths[2] || 0) + (widths[3] || 0) + gap;
    const maxRowH = Math.max(heights[0] || 48, heights[1] || 48);
    const totalH = maxRowH * 2 + gap;
    const startY = Math.max(14, (stageH - 44 - totalH) * 0.5);

    const coords = [
      { x: Math.max(10, (stageW - row1W) * 0.5), y: startY },
      { x: Math.max(10, (stageW - row1W) * 0.5) + widths[0] + gap, y: startY },
      { x: Math.max(10, (stageW - row2W) * 0.5), y: startY + maxRowH + gap },
      { x: Math.max(10, (stageW - row2W) * 0.5) + (widths[2] || 0) + gap, y: startY + maxRowH + gap },
    ];

    droplets.forEach((el, idx) => {
      const c = coords[idx] || { x: 12, y: 16 };
      const x = Math.max(8, Math.min(stageW - widths[idx] - 8, c.x));
      const y = Math.max(12, Math.min(stageH - heights[idx] - 46, c.y));
      if (animate && root.dataset.glgReducedMotion !== 'true') el.dataset.animating = 'true';
      else delete el.dataset.animating;
      el.style.left = `${Math.round(x)}px`;
      el.style.top = `${Math.round(y)}px`;
    });
  } else {
    let cursorX = Math.max(16, (stageW - totalSingleRowW) * 0.5);

    droplets.forEach((el, idx) => {
      const h = heights[idx];
      const yOffset = mode === 'melted' ? 0 : idx % 2 === 0 ? -18 : 18;
      const x = Math.max(12, Math.min(stageW - widths[idx] - 12, cursorX));
      const y = Math.max(16, Math.min(stageH - h - 52, (stageH - h) * 0.48 + yOffset));

      if (animate && root.dataset.glgReducedMotion !== 'true') {
        el.dataset.animating = 'true';
      } else {
        delete el.dataset.animating;
      }

      el.style.left = `${Math.round(x)}px`;
      el.style.top = `${Math.round(y)}px`;
      cursorX += widths[idx] + gap;
    });
  }

  cohesionCleanup.refresh?.();
  getOpticalEngine().requestRender();
  measureSandboxCohesion();

  if (animate && root.dataset.glgReducedMotion !== 'true') {
    // Bounded 460ms transition sync timer (clears automatically so idle GPU returns to 0%)
    let ticks = 0;
    const syncTimer = window.setInterval(() => {
      ticks += 1;
      cohesionCleanup.refresh?.();
      getOpticalEngine().requestRender();
      measureSandboxCohesion();
      if (ticks >= 16) {
        window.clearInterval(syncTimer);
        droplets.forEach((el) => delete el.dataset.animating);
        cohesionCleanup.refresh?.();
        getOpticalEngine().requestRender();
        measureSandboxCohesion();
      }
    }, 28);
  }
}

function measureSandboxCohesion() {
  let minGap = Infinity;
  let meltedPairs = 0;
  for (let i = 0; i < droplets.length; i += 1) {
    const rA = droplets[i].getBoundingClientRect();
    for (let j = i + 1; j < droplets.length; j += 1) {
      const rB = droplets[j].getBoundingClientRect();
      const gx = Math.max(0, Math.max(rA.left - rB.right, rB.left - rA.right));
      const gy = Math.max(0, Math.max(rA.top - rB.bottom, rB.top - rA.bottom));
      const gap = Math.hypot(gx, gy);
      if (gap < minGap) minGap = gap;
      if (gap <= 6) meltedPairs += 1;
    }
  }
  const safeGap = Number.isFinite(minGap) ? minGap : 0;
  const isMelted = meltedPairs > 0;
  sandboxStatus.dataset.melted = String(isMelted);
  sandboxStatusText.textContent = isMelted
    ? `Min gap: ${safeGap.toFixed(1)}px · MELTED (${meltedPairs} smin ${meltedPairs === 1 ? 'neck' : 'necks'})`
    : `Min gap: ${Math.round(safeGap)}px · SEPARATE`;
}

// Pointer drag-to-melt wiring with elastic tension & snap separation
for (const el of droplets) {
  let dragging = false;
  let startPtrX = 0;
  let startPtrY = 0;
  let startLeft = 0;
  let startTop = 0;
  let lastX = 0;
  let lastY = 0;

  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true;
    delete el.dataset.animating;
    el.dataset.dragging = 'true';
    startPtrX = e.clientX;
    startPtrY = e.clientY;
    startLeft = parseFloat(el.style.left) || 0;
    startTop = parseFloat(el.style.top) || 0;
    lastX = e.clientX;
    lastY = e.clientY;

    dropletHandles.get(el)?.pulse(e.clientX, e.clientY);
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
  });

  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const stageRect = cohesionStage.getBoundingClientRect();
    const maxL = Math.max(8, stageRect.width - el.offsetWidth - 8);
    const maxT = Math.max(8, stageRect.height - el.offsetHeight - 44);

    const nextL = Math.max(8, Math.min(maxL, startLeft + (e.clientX - startPtrX)));
    const nextT = Math.max(8, Math.min(maxT, startTop + (e.clientY - startPtrY)));
    el.style.left = `${nextL.toFixed(1)}px`;
    el.style.top = `${nextT.toFixed(1)}px`;

    // Directional optical elastic stretch proportional to drag velocity
    const vx = Math.max(-18, Math.min(18, e.clientX - lastX));
    const vy = Math.max(-18, Math.min(18, e.clientY - lastY));
    lastX = e.clientX;
    lastY = e.clientY;

    const handle = dropletHandles.get(el);
    if (handle && root.dataset.glgReducedMotion !== 'true') {
      handle.setStretch(Math.abs(vx) * 0.008 - Math.abs(vy) * 0.003, Math.abs(vy) * 0.008 - Math.abs(vx) * 0.003);
    }

    cohesionCleanup.refresh?.();
    getOpticalEngine().requestRender();
    measureSandboxCohesion();
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    delete el.dataset.dragging;
    try {
      if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    dropletHandles.get(el)?.setStretch(0, 0);
    cohesionCleanup.refresh?.();
    getOpticalEngine().requestRender();
    measureSandboxCohesion();
  };

  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);
}

// Keyboard nudge support for draggable droplets
for (const el of droplets) {
  el.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 24 : 6;
    let dx = 0;
    let dy = 0;
    if (e.key === 'ArrowLeft') dx = -step;
    else if (e.key === 'ArrowRight') dx = step;
    else if (e.key === 'ArrowUp') dy = -step;
    else if (e.key === 'ArrowDown') dy = step;
    else return;
    e.preventDefault();
    const stageRect = cohesionStage.getBoundingClientRect();
    const nextL = Math.max(8, Math.min(stageRect.width - el.offsetWidth - 8, (parseFloat(el.style.left) || 0) + dx));
    const nextT = Math.max(8, Math.min(stageRect.height - el.offsetHeight - 44, (parseFloat(el.style.top) || 0) + dy));
    el.style.left = `${nextL}px`;
    el.style.top = `${nextT}px`;
    cohesionCleanup.refresh?.();
    getOpticalEngine().requestRender();
    measureSandboxCohesion();
  });
}

document.getElementById('sandboxMeltBtn').addEventListener('click', () => layoutDroplets('melted', true));
document.getElementById('sandboxSeparateBtn').addEventListener('click', () => layoutDroplets('separate', true));
document.getElementById('sandboxResetBtn').addEventListener('click', () => layoutDroplets('reset', true));

function clampOrRelayoutDroplets() {
  const stageRect = cohesionStage.getBoundingClientRect();
  if (!stageRect.width) return;
  const anyOverflow = droplets.some((el) => {
    const l = parseFloat(el.style.left) || 0;
    const w = el.offsetWidth || 100;
    return l + w > stageRect.width - 8;
  });
  if (anyOverflow || stageRect.width < 520) {
    layoutDroplets(lastSandboxMode, false);
  }
}

if (typeof ResizeObserver !== 'undefined') {
  let stageRoTimer = null;
  const stageRo = new ResizeObserver(() => {
    clearTimeout(stageRoTimer);
    stageRoTimer = window.setTimeout(() => {
      paintOpticalBackdropCanvas(sandboxArtCanvas, 'sandbox');
      clampOrRelayoutDroplets();
      invalidateBackdrop(false);
    }, 80);
  });
  stageRo.observe(cohesionStage);
}

layoutDroplets('separate', false);

// ============================================================================
// 6. All 22 Verbs Interactively Mounted (100% COMPONENT_VERBS Coverage)
// ============================================================================

// ── 1. Press (GlassButton) ──
const btnOpticalHost = document.getElementById('demoButtonOpticalHost');
const btnTonalHost = document.getElementById('demoButtonTonalHost');
const btnSizesHost = document.getElementById('demoButtonSizesHost');

[
  { tier: 'clear', icon: 'diamond', label: 'Clear optical' },
  { tier: 'tinted', icon: 'auto_awesome', label: 'Tinted glass' },
  { tier: 'clear', icon: 'bookmark', ariaLabel: 'Toggle bookmark', toggle: true, pressed: false, iconOnly: true },
].forEach((cfg) => {
  const b = GlassButton.create({
    ...cfg,
    onClick: () => toaster.toast({ title: `Pressed ${cfg.label || 'Bookmark toggle'}`, duration: 1900 }),
  });
  btnOpticalHost.appendChild(b.el);
});

[
  { tier: 'filled', icon: 'check', label: 'Save changes' },
  { tier: 'tonal', icon: 'share', label: 'Share' },
  { tier: 'outlined', label: 'Compare' },
  { tier: 'text', label: 'Cancel' },
  { tier: 'error', icon: 'delete', label: 'Delete draft' },
  { tier: 'filled', label: 'Disabled', disabled: true },
].forEach((cfg) => {
  const b = GlassButton.create({
    ...cfg,
    onClick: () => toaster.toast({ title: `Clicked "${cfg.label}" (${cfg.tier})`, duration: 1900 }),
  });
  btnTonalHost.appendChild(b.el);
});

[
  { tier: 'tonal', size: 'sm', label: 'Compact 32px' },
  { tier: 'tonal', size: 'md', label: 'Standard 40px' },
  { tier: 'tonal', size: 'lg', label: 'Prominent 48px' },
].forEach((cfg) => {
  btnSizesHost.appendChild(GlassButton.create(cfg).el);
});

// ── 2. Create (GlassFAB) ──
const demoFabHost = document.getElementById('demoFabHost');
const squircleFab = GlassFAB.create({
  icon: 'add',
  ariaLabel: 'Create new file',
  onClick: () => toaster.toast({ title: 'New file created', variant: 'success', duration: 2200 }),
});
const extendedFab = GlassFAB.create({
  icon: 'edit',
  label: 'Compose',
  extended: true,
  tone: 'primary',
  onClick: () => toaster.toast({ title: 'Compose editor opened', duration: 2200 }),
});
const surfaceFab = GlassFAB.create({
  icon: 'bolt',
  tone: 'surface',
  size: 'sm',
  ariaLabel: 'Smart assist',
  onClick: () => toaster.toast({ title: 'Gemini Optical Assist ready', duration: 2200 }),
});
demoFabHost.append(squircleFab.el, extendedFab.el, surfaceFab.el);

const toggleFabCollapseBtn = document.getElementById('toggleFabCollapseBtn');
let fabCollapsed = false;
toggleFabCollapseBtn.addEventListener('click', () => {
  fabCollapsed = !fabCollapsed;
  extendedFab.setCollapsed(fabCollapsed);
  toggleFabCollapseBtn.querySelector('span:last-child').textContent = fabCollapsed
    ? 'Expand extended FAB'
    : 'Collapse extended FAB';
});

// ── 3. Commit (GlassActionPill) ──
const demoActionPill = GlassActionPill.create({
  labels: {
    idle: 'Deploy',
    loading: 'Deploying…',
    success: 'Deployed',
    error: 'Retry deploy',
  },
  icons: {
    idle: 'cloud_upload',
    success: 'check_circle',
    error: 'error',
  },
  autoResetMs: 2600,
  onAction: () =>
    new Promise((resolve) => {
      window.setTimeout(() => {
        toaster.toast({
          title: 'Release deployed to production',
          description: 'Status droplet budded at 4px and merged back via linkGlassPair.',
          variant: 'success',
          duration: 3000,
        });
        resolve();
      }, 1250);
    }),
});
document.getElementById('demoActionPillHost').appendChild(demoActionPill.el);

document.getElementById('triggerPillErrorBtn').addEventListener('click', () => {
  demoActionPill.setState('error', { message: 'Retry deploy' });
});
document.getElementById('resetPillBtn').addEventListener('click', () => {
  demoActionPill.setState('idle');
});

// ── 4. Share (GlassButtonGroup) ──
const btnGroupStatus = document.getElementById('btnGroupStatus');
const segmentedGroup = GlassButtonGroup.create({
  ariaLabel: 'Text alignment toolbar',
  selection: 'single',
  items: [
    { icon: 'format_align_left', ariaLabel: 'Align left', value: 'Align left', pressed: true },
    { icon: 'format_align_center', ariaLabel: 'Align center', value: 'Align center' },
    { icon: 'format_align_right', ariaLabel: 'Align right', value: 'Align right' },
    { icon: 'format_align_justify', ariaLabel: 'Justify', value: 'Justify' },
  ],
});
segmentedGroup.el.addEventListener('change', (e) => {
  btnGroupStatus.textContent = `Active: ${e.detail?.value || 'Align left'}`;
});
document.getElementById('demoBtnGroupSegmentedHost').appendChild(segmentedGroup.el);

const splitGroup = GlassButtonGroup.create({
  mode: 'split',
  variant: 'filled',
  primaryIcon: 'share',
  primaryLabel: 'Share link',
  menuLabel: 'More share options',
});
splitGroup.el.addEventListener('primaryaction', () => {
  toaster.toast({ title: 'Share link copied', variant: 'success', duration: 2200 });
});
splitGroup.el.addEventListener('menutoggle', (e) => {
  toaster.toast({
    title: e.detail?.expanded ? 'Share options expanded' : 'Share options closed',
    duration: 1800,
  });
});
document.getElementById('demoBtnGroupSplitHost').appendChild(splitGroup.el);

// ── 5. Travel (GlassTabs + GlassLens) ──
const tabDescriptions = {
  day: 'Day view: Showing live hourly refraction telemetry and active workspace sessions.',
  week: 'Week view: 7-day rolling dynamic color contrast audit across 14 screens.',
  month: 'Month view: 30-day frame budget report — 99.8% idle 0% GPU rest.',
  quarter: 'Quarter view: Cross-browser tier telemetry (WebGL2, SVG SDF, CSS).',
};
const demoTabsPreview = document.getElementById('demoTabsPreview');
const demoTabs = GlassTabs.create({
  ariaLabel: 'Analytics time range',
  tabs: [
    { label: 'Day', icon: 'today', value: 'day', selected: true },
    { label: 'Week', icon: 'date_range', value: 'week' },
    { label: 'Month', icon: 'calendar_month', value: 'month' },
    { label: 'Quarter', icon: 'event_note', value: 'quarter' },
  ],
});
demoTabs.el.addEventListener('change', (e) => {
  const key = e.detail?.value || 'day';
  demoTabsPreview.innerHTML = `<strong>${key[0].toUpperCase() + key.slice(1)} view:</strong> ${
    tabDescriptions[key]?.replace(/^[^:]+:\s*/, '') || ''
  }`;
});
document.getElementById('demoTabsHost').appendChild(demoTabs.el);

// Ensure GlassLens class is explicitly referenced (GlassTabs mounts GlassLens internally)
void GlassLens;

// ── 6. Tag (GlassBadge) ──
const demoBadgesStatusHost = document.getElementById('demoBadgesStatusHost');
const demoBadgesFilterHost = document.getElementById('demoBadgesFilterHost');
const demoBadgesGlassHost = document.getElementById('demoBadgesGlassHost');

[
  { label: 'Live', variant: 'success', dot: true },
  { label: 'Beta', variant: 'primary', icon: 'science' },
  { label: 'Pending review', variant: 'warning', dot: true },
  { label: 'Blocked', variant: 'error', icon: 'report' },
  { shape: 'counter', count: 7 },
  { shape: 'counter', count: 142, max: 99 },
].forEach((cfg) => demoBadgesStatusHost.appendChild(GlassBadge.create(cfg).el));

['WebGL2', 'Fluid physics', 'Dynamic Color'].forEach((lbl, idx) => {
  const chip = GlassBadge.create({
    label: lbl,
    shape: 'chip',
    selectable: true,
    selected: idx === 0,
  });
  demoBadgesFilterHost.appendChild(chip.el);
});

function mountDismissibleChip() {
  const chip = GlassBadge.create({
    label: 'Dismissible tag',
    shape: 'chip',
    variant: 'secondary',
    dismissible: true,
    autoRemove: true,
  });
  chip.el.addEventListener('dismiss', () => {
    toaster.toast({
      title: 'Removed "Dismissible tag"',
      actionLabel: 'Restore',
      onAction: () => mountDismissibleChip(),
    });
  });
  demoBadgesFilterHost.appendChild(chip.el);
}
mountDismissibleChip();

[
  { label: 'Clear optical chip', variant: 'clear', icon: 'lens_blur' },
  { label: 'HDR 1.48 IOR', variant: 'clear', dot: true },
].forEach((cfg) => demoBadgesGlassHost.appendChild(GlassBadge.create(cfg).el));

// ── 7. Confirm (GlassSlideToConfirm) ──
const slideConfirm = GlassSlideToConfirm.create({
  label: 'Slide to publish v2.0 release',
  confirmedLabel: 'Release published',
  icon: 'arrow_forward',
  confirmedIcon: 'check',
  onConfirm: () => {
    toaster.toast({
      title: 'v2.0 release published',
      description: 'High-stakes drag confirmation completed.',
      variant: 'success',
    });
  },
});
document.getElementById('demoSlideConfirmHost').appendChild(slideConfirm.el);
document.getElementById('resetSlideConfirmBtn').addEventListener('click', () => slideConfirm.reset());

// ── 8. Hold (GlassCard & TonalCard) ──
const glassCardDemo = GlassCard.create({
  variant: 'frosted',
  interactive: true,
  title: 'GlassCard over vibrant media',
  subtitle: 'Optical refraction + specular rim tracking',
  body: 'Use GlassCard strictly when colorful artwork, photography, or chromatic stages sit directly behind it so refraction adds real depth.',
  onClick: () => toaster.toast({ title: 'GlassCard clicked', duration: 1800 }),
});
glassCardDemo.el.style.width = '100%';
document.getElementById('demoGlassCardHost').appendChild(glassCardDemo.el);

const ladderEl = document.createElement('div');
ladderEl.innerHTML = `
  <p style="margin: 0 0 12px; color: var(--md-sys-color-on-surface-variant);">
    Use TonalCard for structured dashboards, inspectors, and tables. Hierarchy comes from M3 tonal steps &mdash; zero glass soup.
  </p>
  <div class="sc-swatch-ladder" aria-label="Material 3 tonal surface container steps">
    <div class="sc-swatch-step glg-surface-lowest">Low0</div>
    <div class="sc-swatch-step glg-surface-low">Low</div>
    <div class="sc-swatch-step glg-surface">Base</div>
    <div class="sc-swatch-step glg-surface-high">High</div>
    <div class="sc-swatch-step glg-surface-highest">Max</div>
  </div>
`;
const tonalCardDemo = TonalCard.create({
  level: 'lowest',
  title: 'TonalCard for structured data',
  subtitle: 'Five M3 surface container steps (zero backdrop-filter)',
  body: ladderEl,
});
tonalCardDemo.el.style.width = '100%';
document.getElementById('demoTonalCardHost').appendChild(tonalCardDemo.el);

// ── 9. Flip (GlassSwitch) ──
const demoSwitchHost = document.getElementById('demoSwitchHost');
[
  { label: 'Optical rim dispersion', description: 'Chromatic split strictly along curved bevel', checked: true },
  { label: 'Adaptive text tone', description: 'Auto dark/light ink over bright or dark media', checked: true },
  { label: 'Disabled toggle', description: 'Semantic M3 38% ink / 12% track', checked: false, disabled: true },
].forEach((cfg) => {
  const sw = GlassSwitch.create({
    ...cfg,
    onChange: (checked) => {
      toaster.toast({ title: `${cfg.label}: ${checked ? 'On' : 'Off'}`, duration: 1800 });
    },
  });
  demoSwitchHost.appendChild(sw.el);
});

// ── 10. Tick (GlassCheckbox — checked / unchecked / indeterminate tree) ──
const childCheckboxes = [];
const parentCheckbox = GlassCheckbox.create({
  label: 'Enable all optical tiers',
  description: 'Tri-state indeterminate when subset selected',
  checked: false,
  indeterminate: true,
  onChange: (checked) => {
    childCheckboxes.forEach((c) => c.setChecked(checked, { emit: false }));
  },
});
document.getElementById('demoCheckboxParentHost').appendChild(parentCheckbox.el);

function syncParentCheckbox() {
  const checkedCount = childCheckboxes.filter((c) => c.checked).length;
  if (checkedCount === 0) {
    parentCheckbox.setIndeterminate(false);
    parentCheckbox.setChecked(false, { emit: false });
  } else if (checkedCount === childCheckboxes.length) {
    parentCheckbox.setIndeterminate(false);
    parentCheckbox.setChecked(true, { emit: false });
  } else {
    parentCheckbox.setChecked(false, { emit: false });
    parentCheckbox.setIndeterminate(true);
  }
}

const childrenHost = document.getElementById('demoCheckboxChildrenHost');
[
  { label: 'Tier 1 WebGL2 SDF lens shader', checked: true },
  { label: 'Tier 2 Dynamic SVG displacement (Chromium)', checked: true },
  { label: 'Tier 3 Calibrated CSS fallback (Safari / Firefox)', checked: false },
].forEach((cfg) => {
  const cb = GlassCheckbox.create({
    label: cfg.label,
    checked: cfg.checked,
    onChange: () => syncParentCheckbox(),
  });
  childCheckboxes.push(cb);
  childrenHost.appendChild(cb.el);
});
syncParentCheckbox();

// ── 11. Slide (GlassSlider & GlassCounter) ──
const demoSlider = GlassSlider.create({
  label: 'Lens bevel curvature',
  min: 0,
  max: 100,
  step: 10,
  value: 60,
  unit: '%',
  showTicks: true,
});
document.getElementById('demoSliderHost').appendChild(demoSlider.el);

const demoCounter = GlassCounter.create({
  label: 'Workspace seats (< 6px cohesive stepper)',
  min: 1,
  max: 24,
  step: 1,
  value: 6,
  unit: 'seats',
});
document.getElementById('demoCounterHost').appendChild(demoCounter.el);

// ── 12. Type (GlassInput) ──
const demoInputOutlined = GlassInput.create({
  variant: 'outlined',
  label: 'Workspace domain',
  value: 'liquid-glass',
  placeholder: 'Enter workspace slug',
  helper: 'Clear droplet buds organically when text is present.',
  leadingIcon: 'language',
  clearable: true,
});
document.getElementById('demoInputOutlinedHost').appendChild(demoInputOutlined.el);

const demoInputFilled = GlassInput.create({
  variant: 'filled',
  label: 'Project display name',
  value: 'Material 3 Optical Lab',
  placeholder: 'Project name',
  leadingIcon: 'folder',
  clearable: true,
});
document.getElementById('demoInputFilledHost').appendChild(demoInputFilled.el);

document.getElementById('triggerInputShakeBtn').addEventListener('click', () => {
  demoInputOutlined.setError('Domain "liquid-glass" is already reserved — try another.');
});
document.getElementById('clearInputErrorBtn').addEventListener('click', () => {
  demoInputOutlined.setError('');
});

// ── 13. Search (GlassSearch) ──
const demoSearchSelection = document.getElementById('demoSearchSelection');
const demoSearch = GlassSearch.create({
  placeholder: 'Search optical tokens, springs, or colors…',
  label: 'Demo token search',
  scopes: [
    { id: 'all', label: 'All', icon: 'search' },
    { id: 'optics', label: 'Optics', icon: 'lens_blur' },
    { id: 'motion', label: 'Motion', icon: 'animation' },
    { id: 'color', label: 'Color', icon: 'palette' },
  ],
  items: [
    { id: 'snell', label: 'Snell Refraction (IOR 1.48)', subtitle: 'Tier 1 WebGL2 convex bevel lens', icon: 'diamond', scope: 'optics', badge: 'WebGL2' },
    { id: 'dispersion', label: 'Rim Chromatic Dispersion', subtitle: 'Clean distortion-free center text', icon: 'gradient', scope: 'optics', badge: 'Rim' },
    { id: 'smin', label: 'SDF Smooth-Min Cohesion', subtitle: '< 6px elastic liquid neck morphing', icon: 'water_drop', scope: 'motion', badge: 'smin' },
    { id: 'spatial', label: 'M3 Spatial Spring (Fluid)', subtitle: 'Stiffness 320, damping 20 underdamped', icon: 'waves', scope: 'motion', badge: 'Spatial' },
    { id: 'effects', label: 'M3 Effects Spring (ζ = 1.0)', subtitle: 'Critically damped zero-overshoot color', icon: 'blur_on', scope: 'motion', badge: 'Effects' },
    { id: 'blue', label: 'Google Blue Seed (#0B57D0)', subtitle: 'OKLCH tonal surface generator (>= 4.5:1)', icon: 'palette', scope: 'color', badge: 'AA+' },
  ],
  onSelect: (item) => {
    demoSearchSelection.textContent = `Selected: ${item.label} — ${item.subtitle}`;
    toaster.toast({ title: `Opened ${item.label}`, duration: 2200 });
  },
});
document.getElementById('demoSearchHost').appendChild(demoSearch.el);

// ── 14. Roll (GlassDateReel) ──
const demoDateReel = GlassDateReel.create({
  mode: 'date',
  title: 'Schedule launch date',
  date: new Date(2026, 9, 14),
  minYear: 2024,
  maxYear: 2030,
});
document.getElementById('demoDateReelHost').appendChild(demoDateReel.el);

// ── 15. Choose (GlassSelect + GlassPopup) ──
const demoSelectReadout = document.getElementById('demoSelectReadout');
const demoSelect = GlassSelect.create({
  label: 'Cloud deployment region',
  value: 'us-central1',
  liquidNeck: true,
  options: [
    { value: 'us-central1', label: 'us-central1 (Iowa)', description: 'Low latency · 100% renewable', icon: 'cloud_done' },
    { value: 'us-west1', label: 'us-west1 (Oregon)', description: 'Pacific edge optical CDN', icon: 'public' },
    { value: 'europe-west4', label: 'europe-west4 (Netherlands)', description: 'EU sovereign region', icon: 'shield' },
    { value: 'asia-northeast1', label: 'asia-northeast1 (Tokyo)', description: 'APAC high-throughput hub', icon: 'bolt' },
    { value: 'southamerica-east1', label: 'southamerica-east1 (São Paulo)', description: 'LatAm low-jitter node', icon: 'hub' },
  ],
  onChange: (value, opt) => {
    demoSelectReadout.textContent = `Selected region: ${value} — ${opt?.label || ''}`;
  },
});
document.getElementById('demoSelectHost').appendChild(demoSelect.el);

// Explicitly reference GlassPopup so zero-warning imports reflect direct usage
void GlassPopup;

// ── 16. Command (GlassDropdownMenu & GlassMenu) ──
const demoDropdown = GlassDropdownMenu.create({
  triggerLabel: 'Workspace actions',
  triggerIcon: 'more_horiz',
  triggerVariant: 'tonal',
  showChevron: true,
  items: [
    { type: 'label', label: 'Document' },
    { id: 'duplicate', label: 'Duplicate workspace', icon: 'content_copy', shortcut: '⌘D' },
    { id: 'share', label: 'Share with team', icon: 'group_add', shortcut: '⇧⌘S' },
    { id: 'grid', type: 'checkbox', label: 'Snap to 8px grid', checked: true, closeOnSelect: false },
    { type: 'separator' },
    { id: 'delete', label: 'Delete draft', icon: 'delete', variant: 'destructive', shortcut: '⌫' },
  ],
  onSelect: (item) => {
    toaster.toast({
      title: `Command: ${item.label}`,
      variant: item.variant === 'destructive' ? 'warning' : 'default',
      duration: 2200,
    });
  },
});
document.getElementById('demoDropdownHost').appendChild(demoDropdown.el);

const cascadeItems = [
  { id: 'inspect', label: 'Inspect optical layer', icon: 'visibility' },
  {
    id: 'export',
    label: 'Export asset as',
    icon: 'ios_share',
    children: [
      { id: 'exp-svg', label: 'SVG vector', icon: 'polyline' },
      { id: 'exp-png', label: '2× PNG bitmap', icon: 'image' },
      { id: 'exp-json', label: 'Design tokens JSON', icon: 'data_object' },
    ],
  },
  {
    id: 'move',
    label: 'Move to collection',
    icon: 'drive_file_move',
    children: [
      { id: 'col-prod', label: 'Production systems', icon: 'verified' },
      { id: 'col-exp', label: 'Optical experiments', icon: 'science' },
    ],
  },
  { type: 'separator' },
  { id: 'remove', label: 'Remove item', icon: 'delete_outline', variant: 'destructive' },
];

const demoCascadeTrigger = GlassMenu.create({
  mode: 'trigger',
  triggerLabel: 'Cascading menu',
  triggerIcon: 'account_tree',
  triggerVariant: 'outlined',
  liquidNeck: true,
  items: cascadeItems,
  onSelect: (item) => toaster.toast({ title: `Selected submenu item: ${item.label}`, duration: 2200 }),
});
document.getElementById('demoCascadeTriggerHost').appendChild(demoCascadeTrigger.el);

const demoContextMenu = GlassMenu.create({
  mode: 'context',
  zoneLabel: 'Right-click anywhere here (or focus & press Shift+F10) to open the context GlassMenu with submenus.',
  items: cascadeItems,
  onSelect: (item) => toaster.toast({ title: `Context action: ${item.label}`, duration: 2200 }),
});
document.getElementById('demoContextMenuHost').appendChild(demoContextMenu.el);

// ── 17. Unfold (GlassPopover) ──
const popoverBody = document.createElement('div');
popoverBody.style.display = 'flex';
popoverBody.style.flexDirection = 'column';
popoverBody.style.gap = '10px';
popoverBody.innerHTML = `<p style="margin: 0;">Configure live snapshot calibration without leaving the current canvas. Press <kbd class="glg-mono">Esc</kbd> or click outside to dismiss.</p>`;
const popoverSw = GlassSwitch.create({
  label: 'Auto-invalidate on font load',
  checked: true,
});
popoverBody.appendChild(popoverSw.el);

const popoverFooter = document.createElement('div');
popoverFooter.className = 'sc-row';
const popoverDoneBtn = GlassButton.create({
  tier: 'filled',
  size: 'sm',
  label: 'Apply',
  onClick: () => {
    demoPopover.close();
    toaster.toast({ title: 'Inspector preferences saved', variant: 'success', duration: 2200 });
  },
});
popoverFooter.appendChild(popoverDoneBtn.el);

const demoPopover = GlassPopover.create({
  triggerLabel: 'Inspect calibration',
  triggerIcon: 'info',
  triggerVariant: 'tonal',
  title: 'Optical snapshotter',
  subtitle: 'Shared backdrop texture · 1440px cap',
  icon: 'lens_blur',
  content: popoverBody,
  footer: popoverFooter,
  liquidNeck: true,
});
document.getElementById('demoPopoverHost').appendChild(demoPopover.el);

// ── 18. Rise (GlassDialog — M3 trailing-right sentence-case verbs) ──
document.getElementById('openDestructiveDialogBtn').addEventListener('click', async () => {
  const confirmed = await GlassDialog.confirm({
    title: 'Delete draft?',
    description:
      'This removes "Q4 Optical System Spec" permanently from your workspace. Sentence-case verbs sit trailing-right per Material 3.',
    icon: 'delete_forever',
    cancelLabel: 'Cancel',
    confirmLabel: 'Delete draft',
    destructive: true,
  });
  if (confirmed) {
    toaster.toast({
      title: 'Draft deleted',
      actionLabel: 'Undo',
      onAction: () => toaster.toast({ title: 'Draft restored', variant: 'success', duration: 2200 }),
    });
  }
});

document.getElementById('openStandardDialogBtn').addEventListener('click', async () => {
  const confirmed = await GlassDialog.confirm({
    title: 'Archive workspace?',
    description: 'Collaborators can still browse archived design tokens in read-only mode and restore at any time.',
    icon: 'inventory_2',
    cancelLabel: 'Cancel',
    confirmLabel: 'Archive workspace',
    destructive: false,
  });
  if (confirmed) {
    toaster.toast({
      title: 'Workspace archived',
      variant: 'success',
      actionLabel: 'Undo',
      onAction: () => toaster.toast({ title: 'Workspace restored', duration: 2000 }),
    });
  }
});

// ── 19. Expand (GlassAccordion — parting tonal tiles morphing to elevated glass) ──
const demoAccordion = GlassAccordion.create({
  multiple: false,
  items: [
    {
      id: 'gpu',
      title: 'How does the engine achieve 0% idle GPU?',
      subtitle: 'Demand-driven WebGL2 render scheduling',
      icon: 'bolt',
      expanded: true,
      content:
        'OpticalEngine.tick() clears its RAF handle at the start of every frame and only schedules another frame while a spring, stretch interpolation, or press pulse is actively moving. When interactions settle, zero frames run.',
    },
    {
      id: 'cohesion',
      title: 'When do glass surfaces melt versus stay separate?',
      subtitle: '< 6px coupled cohesion vs. >= 8px standalone spacing',
      icon: 'water_drop',
      content:
        'Coupled controls (GlassCounter steppers, GlassActionPill status droplets, and Cohesion Lab droplets) opt in to linkGlassPair / attachCohesionGroup at < 6px gaps. Standalone toolbar buttons always maintain >= 8px gaps so they never accidentally merge.',
    },
    {
      id: 'fallbacks',
      title: 'How does Safari & Firefox fallback work?',
      subtitle: 'Tier 1 WebGL2 -> Tier 2 Dynamic SDF SVG -> Tier 3 CSS -> Solid',
      icon: 'devices',
      content:
        'WebGL2 works across modern Chrome, Edge, Safari, and Firefox. When WebGL2 is unavailable or overridden, Chromium uses dynamically baked SDF SVG displacement maps while Safari/Firefox cleanly bypass url(#...) and render calibrated CSS blur + saturate + specular rims.',
    },
  ],
});
document.getElementById('demoAccordionHost').appendChild(demoAccordion.el);

// ── 20. Arrive (GlassToaster) ──
document.getElementById('toastUndoBtn').addEventListener('click', () => {
  toaster.toast({
    title: 'Design token archived',
    description: 'Hover the toast stack to fan out notifications.',
    variant: 'success',
    actionLabel: 'Undo',
    onAction: () => toaster.toast({ title: 'Token restored to active set', duration: 2200 }),
  });
});

document.getElementById('toastStackBtn').addEventListener('click', () => {
  toaster.toast({ title: '1/3 · Backdrop texture captured', description: 'Live DOM snapshot uploaded to WebGL2.' });
  window.setTimeout(() => {
    toaster.toast({ title: '2/3 · Dynamic Color verified', description: 'All 360 WCAG AA pairs >= 4.95:1.', variant: 'success' });
  }, 180);
  window.setTimeout(() => {
    toaster.toast({ title: '3/3 · Hover stack to expand', description: 'Swipe horizontally on any card to dismiss.' });
  }, 360);
});

document.getElementById('toastErrorBtn').addEventListener('click', () => {
  toaster.toast({
    title: 'Sync paused — offline mode',
    description: 'Error toasts remain visible until dismissed per Material 3.',
    variant: 'error',
    actionLabel: 'Retry',
    onAction: () => toaster.toast({ title: 'Connection restored', variant: 'success', duration: 2200 }),
  });
});

// ── 21. Browse (GlassCarousel) ──
const carouselSlides = [
  {
    badge: 'Tier 1 · GLSL ES 3.00',
    gradient: 'linear-gradient(135deg, #0b57d0 0%, #4285f4 55%, #6555eb 100%)',
    title: 'Shared WebGL2 SDF Refraction',
    subtitle: 'One fixed fullscreen canvas renders up to 48 culled surfaces via a single std140 UBO draw call.',
  },
  {
    badge: 'Fluid Physics Default',
    gradient: 'linear-gradient(135deg, #146c2e 0%, #188038 52%, #006a6a 100%)',
    title: 'Dual-Family Damped Springs',
    subtitle: 'Underdamped spatial springs drive geometry and wobble while critically damped (ζ = 1.0) effects springs drive ink & opacity.',
  },
  {
    badge: 'OKLCH Dynamic Color',
    gradient: 'linear-gradient(135deg, #b06000 0%, #f9ab00 55%, #d93025 100%)',
    title: 'Guaranteed WCAG AA >= 4.5:1',
    subtitle: 'Re-seed the entire workspace from any brand color while mathematically preserving crisp readable contrast in Light & Dark.',
  },
  {
    badge: 'Zero External Deps',
    gradient: 'linear-gradient(135deg, #6555eb 0%, #a855f7 55%, #0b57d0 100%)',
    title: 'Any language, any framework',
    subtitle: 'Plain browser JavaScript and CSS. No packages, no bundler, and identical glass everywhere.',
  },
].map((s) => {
  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <div class="sc-carousel-slide-art" style="background: ${s.gradient};">${s.badge}</div>
    <h3 class="glg-title-medium" style="margin: 0 0 6px;">${s.title}</h3>
    <p class="glg-body-medium" style="margin: 0; color: var(--md-sys-color-on-surface-variant);">${s.subtitle}</p>
  `;
  return wrap;
});

const demoCarousel = GlassCarousel.create({
  label: 'Google Liquid Glass architecture highlights',
  slides: carouselSlides,
  slidesPerView: window.innerWidth >= 900 ? 2 : 1,
  gap: 16,
  loop: true,
});
document.getElementById('demoCarouselHost').appendChild(demoCarousel.el);

// ── 22. Sweep (sweepPage — 4-color Google optical transition) ──
let sweepDirection = 'left-to-right';
const sweepDirectionTabs = GlassTabs.create({
  ariaLabel: 'Sweep transition direction',
  tabs: [
    { label: 'Left → Right', value: 'left-to-right', selected: true },
    { label: 'Right → Left', value: 'right-to-left' },
    { label: 'Bottom → Top', value: 'bottom-to-top' },
  ],
});
sweepDirectionTabs.el.addEventListener('change', (e) => {
  if (e.detail?.value) sweepDirection = e.detail.value;
});
document.getElementById('sweepDirectionTabsHost').appendChild(sweepDirectionTabs.el);

document.getElementById('sweepThemeBtn').addEventListener('click', () => {
  void sweepPage({
    direction: sweepDirection,
    duration: 860,
    label: 'Switching theme with 4-color Google optical sweep',
    onMidpoint: () => toggleTheme(true),
  });
});

let seedCycleIdx = 0;
document.getElementById('sweepSeedBtn').addEventListener('click', () => {
  seedCycleIdx = (seedCycleIdx + 1) % SEED_META.length;
  const nextSeed = SEED_META[seedCycleIdx];
  void sweepPage({
    direction: sweepDirection,
    duration: 860,
    label: `Switching Dynamic Color seed to ${nextSeed.label}`,
    onMidpoint: () => {
      selectDynamicSeed(nextSeed.hex, true);
      toaster.toast({
        title: `Swept to ${nextSeed.label} (${nextSeed.hex})`,
        duration: 2400,
      });
    },
  });
});

// ============================================================================
// 7. Copyable Snippets (HTML / React 19 / shadcn CLI) on Every Verb Card
// ============================================================================

function buildVerbSnippets(entry) {
  const slug = VERB_SLUGS[entry.verb] || 'all';
  const primaryComp = entry.components[0];

  const htmlSnippets = {
    Press: `<button class="glg-btn glg-btn-clear" data-glg-component="button" data-tier="clear">
  <span class="material-symbols-rounded">diamond</span>
  <span>Clear optical</span>
</button>`,
    Create: `<button class="glg-fab glg-fab-extended" data-glg-component="fab">
  <span class="material-symbols-rounded">edit</span>
  <span class="glg-fab-label">Compose</span>
</button>`,
    Commit: `import { GlassActionPill } from './resources/components/index.js';

const pill = GlassActionPill.create({
  labels: { idle: 'Deploy', loading: 'Deploying…', success: 'Deployed' },
  onAction: async () => await deployRelease(),
});`,
    Share: `import { GlassButtonGroup } from './resources/components/index.js';

const group = GlassButtonGroup.create({
  mode: 'split',
  variant: 'filled',
  primaryIcon: 'share',
  primaryLabel: 'Share link',
});`,
    Travel: `<div class="glg-tabs" role="tablist" data-glg-component="tabs">
  <button class="glg-tab" role="tab" aria-selected="true">Day</button>
  <button class="glg-tab" role="tab" aria-selected="false">Week</button>
  <button class="glg-tab" role="tab" aria-selected="false">Month</button>
</div>`,
    Tag: `import { GlassBadge } from './resources/components/index.js';

const chip = GlassBadge.create({ label: 'WebGL2', shape: 'chip', selectable: true });`,
    Confirm: `import { GlassSlideToConfirm } from './resources/components/index.js';

const track = GlassSlideToConfirm.create({
  label: 'Slide to publish release',
  confirmedLabel: 'Release published',
  onConfirm: () => publishRelease(),
});`,
    Hold: `<!-- Over vivid artwork: GlassCard. For data panes: TonalCard -->
<article class="glg-glass-card" data-glg-component="card">…</article>
<section class="glg-tonal-card glg-tonal-card-lowest" data-glg-component="tonal-card">…</section>`,
    Flip: `import { GlassSwitch } from './resources/components/index.js';

const sw = GlassSwitch.create({ label: 'Optical refraction', checked: true });`,
    Tick: `import { GlassCheckbox } from './resources/components/index.js';

const cb = GlassCheckbox.create({ label: 'Select all', indeterminate: true });`,
    Slide: `import { GlassSlider, GlassCounter } from './resources/components/index.js';

const slider = GlassSlider.create({ label: 'Bevel', min: 0, max: 100, step: 10, showTicks: true });
const counter = GlassCounter.create({ label: 'Seats', min: 1, max: 24, value: 6 });`,
    Type: `import { GlassInput } from './resources/components/index.js';

const input = GlassInput.create({ label: 'Workspace domain', clearable: true });
// Trigger damped invalid shake:
input.setError('Domain already reserved');`,
    Search: `import { GlassSearch } from './resources/components/index.js';

const search = GlassSearch.create({
  placeholder: 'Search workspace…',
  scopes: [{ id: 'all', label: 'All' }, { id: 'optics', label: 'Optics' }],
  items: results,
});`,
    Roll: `import { GlassDateReel } from './resources/components/index.js';

const reel = GlassDateReel.create({ mode: 'date', title: 'Schedule launch' });`,
    Choose: `import { GlassSelect } from './resources/components/index.js';

const select = GlassSelect.create({
  label: 'Region',
  liquidNeck: true,
  options: [{ value: 'us-central1', label: 'us-central1 (Iowa)' }],
});`,
    Command: `import { GlassDropdownMenu, GlassMenu } from './resources/components/index.js';

const menu = GlassMenu.create({
  mode: 'context',
  items: [{ label: 'Export', children: [{ label: 'SVG vector' }] }],
});`,
    Unfold: `import { GlassPopover } from './resources/components/index.js';

const pop = GlassPopover.create({
  triggerLabel: 'Inspect calibration',
  title: 'Optical snapshotter',
  liquidNeck: true,
});`,
    Rise: `import { GlassDialog } from './resources/components/index.js';

const ok = await GlassDialog.confirm({
  title: 'Delete draft?',
  cancelLabel: 'Cancel',
  confirmLabel: 'Delete draft',
  destructive: true,
});`,
    Expand: `import { GlassAccordion } from './resources/components/index.js';

const acc = GlassAccordion.create({
  items: [{ title: 'How does 0% idle GPU work?', content: 'Demand-driven WebGL2 RAF.' }],
});`,
    Arrive: `import { GlassToaster } from './resources/components/index.js';

const toaster = GlassToaster.create({ position: 'bottom-end', pageLean: true });
toaster.toast({ title: 'Draft archived', actionLabel: 'Undo', onAction: restore });`,
    Browse: `import { GlassCarousel } from './resources/components/index.js';

const carousel = GlassCarousel.create({ slides: slideElements, slidesPerView: 2, loop: true });`,
    Sweep: `import { sweepPage } from './resources/components/index.js';

await sweepPage({
  direction: 'left-to-right',
  onMidpoint: () => navigate('/next-route'),
});`,
  };

  const reactSnippets = {
    Press: `import { GlassButton } from '@/components/google-liquid-glass';

export function Actions() {
  return <GlassButton tier="clear" icon="diamond">Clear optical</GlassButton>;
}`,
    Create: `import { GlassFAB } from '@/components/google-liquid-glass';

export function ComposeFAB() {
  return <GlassFAB icon="edit" label="Compose" extended tone="primary" />;
}`,
    Commit: `import { GlassActionPill } from '@/components/google-liquid-glass';

export function DeployButton() {
  return (
    <GlassActionPill
      labels={{ idle: 'Deploy', loading: 'Deploying…', success: 'Deployed' }}
      onAction={async () => await deployRelease()}
    />
  );
}`,
    Share: `import { GlassButtonGroup } from '@/components/google-liquid-glass';

export function AlignmentBar() {
  return <GlassButtonGroup mode="split" variant="filled" primaryLabel="Share link" />;
}`,
    Travel: `import { GlassTabs } from '@/components/google-liquid-glass';

export function TimeRangeTabs({ value, onValueChange }) {
  return (
    <GlassTabs
      value={value}
      onValueChange={onValueChange}
      tabs={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }]}
    />
  );
}`,
    Tag: `import { GlassBadge } from '@/components/google-liquid-glass';

export function StatusTags() {
  return <GlassBadge variant="clear" icon="lens_blur" selectable>WebGL2</GlassBadge>;
}`,
    Confirm: `import { GlassSlideToConfirm } from '@/components/google-liquid-glass';

export function PublishTrack() {
  return <GlassSlideToConfirm label="Slide to publish" onConfirm={publishRelease} />;
}`,
    Hold: `import { GlassCard, TonalCard } from '@/components/google-liquid-glass';

export function Cards() {
  return (
    <>
      <GlassCard>
        <h3 className="glg-card-title">Over vivid artwork</h3>
        <p className="glg-card-body">Refractive glass widget</p>
      </GlassCard>
      <TonalCard level="lowest">
        <h3 className="glg-card-title">Structured data</h3>
        <p className="glg-card-body">M3 tonal pane</p>
      </TonalCard>
    </>
  );
}`,
    Flip: `import { GlassSwitch } from '@/components/google-liquid-glass';

export function RefractionToggle({ checked, onChange }) {
  return <GlassSwitch label="Optical refraction" checked={checked} onChange={onChange} />;
}`,
    Tick: `import { GlassCheckbox } from '@/components/google-liquid-glass';

export function TierSelect({ indeterminate, onChange }) {
  return <GlassCheckbox label="All tiers" indeterminate={indeterminate} onChange={onChange} />;
}`,
    Slide: `import { GlassSlider, GlassCounter } from '@/components/google-liquid-glass';

export function CalibrationControls() {
  return (
    <>
      <GlassSlider label="Bevel" min={0} max={100} step={10} showTicks />
      <GlassCounter label="Seats" min={1} max={24} defaultValue={6} />
    </>
  );
}`,
    Type: `import { GlassInput } from '@/components/google-liquid-glass';

export function DomainField({ error }) {
  return <GlassInput label="Workspace domain" leadingIcon="language" clearable error={error} />;
}`,
    Search: `import { GlassSearch } from '@/components/google-liquid-glass';

export function WorkspaceSearch({ items }) {
  return (
    <GlassSearch
      placeholder="Search workspace…"
      scopes={[{ id: 'all', label: 'All' }, { id: 'optics', label: 'Optics' }]}
      items={items}
    />
  );
}`,
    Roll: `import { GlassDateReel } from '@/components/google-liquid-glass';

export function LaunchPicker({ onChange }) {
  return <GlassDateReel mode="date" title="Schedule launch" onChange={onChange} />;
}`,
    Choose: `import { GlassSelect } from '@/components/google-liquid-glass';

export function RegionSelect({ options }) {
  return <GlassSelect label="Region" liquidNeck options={options} />;
}`,
    Command: `import { GlassDropdownMenu, GlassMenu } from '@/components/google-liquid-glass';

export function Commands({ items }) {
  return <GlassDropdownMenu triggerLabel="Workspace actions" items={items} />;
}`,
    Unfold: `import { GlassPopover } from '@/components/google-liquid-glass';

export function InspectorPopover() {
  return (
    <GlassPopover triggerLabel="Inspect" title="Optical snapshotter" liquidNeck>
      Configure live backdrop calibration.
    </GlassPopover>
  );
}`,
    Rise: `import { GlassDialog } from '@/components/google-liquid-glass';

export function DeleteDraftDialog({ open, onClose }) {
  return (
    <GlassDialog
      open={open}
      title="Delete draft?"
      cancelLabel="Cancel"
      confirmLabel="Delete draft"
      destructive
      onClose={onClose}
    />
  );
}`,
    Expand: `import { GlassAccordion } from '@/components/google-liquid-glass';

export function ArchitectureFaq({ items }) {
  return <GlassAccordion items={items} />;
}`,
    Arrive: `import { GlassToaster, useToast } from '@/components/google-liquid-glass';

export function SaveButton() {
  const { toast } = useToast();
  return <button onClick={() => toast({ title: 'Saved', actionLabel: 'Undo' })}>Save</button>;
}`,
    Browse: `import { GlassCarousel } from '@/components/google-liquid-glass';

export function FeatureDeck({ slides }) {
  return <GlassCarousel slides={slides} slidesPerView={2} loop />;
}`,
    Sweep: `import { sweepPage } from '@/components/google-liquid-glass';

export async function switchTheme(toggle) {
  await sweepPage({ direction: 'left-to-right', onMidpoint: toggle });
}`,
  };

  const cliExtra =
    entry.verb === 'Slide'
      ? `\n# Cohesive stepper counter:\nnpx shadcn@latest add ${REGISTRY_BASE}/glass-counter.json`
      : entry.verb === 'Command'
        ? `\n# Context & cascading submenu:\nnpx shadcn@latest add ${REGISTRY_BASE}/glass-menu.json`
        : entry.verb === 'Choose'
          ? `\n# Shared popup liquid-neck engine:\nnpx shadcn@latest add ${REGISTRY_BASE}/glass-popup.json`
          : '';

  const cliSnippet = `# Install ${primaryComp} verbatim (includes shared core optical engine + tokens):
npx shadcn@latest add ${REGISTRY_BASE}/${slug}.json${cliExtra}

# Or install the complete 22-verb kit:
npx shadcn@latest add ${REGISTRY_BASE}/all.json`;

  return {
    html: htmlSnippets[entry.verb] || '',
    react: reactSnippets[entry.verb] || '',
    cli: cliSnippet,
  };
}

for (const entry of COMPONENT_VERBS) {
  const card = document.querySelector(`[data-showcase-verb="${entry.verb}"]`);
  if (!card) continue;

  const head = card.querySelector('.sc-verb-head');
  if (!head) continue;

  const snippets = buildVerbSnippets(entry);
  let activeLang = 'html';

  const panel = document.createElement('div');
  panel.className = 'sc-snippet-panel';
  panel.hidden = true;

  const bar = document.createElement('div');
  bar.className = 'sc-snippet-bar';

  const tabsWrap = document.createElement('div');
  tabsWrap.className = 'sc-snippet-tabs';
  tabsWrap.setAttribute('role', 'tablist');
  tabsWrap.setAttribute('aria-label', `${entry.verb} code format`);

  const pre = document.createElement('pre');
  pre.className = 'sc-snippet-pre';
  pre.textContent = snippets.html;

  const tabSpecs = [
    { key: 'html', label: 'Any stack' },
    { key: 'react', label: 'React adapter' },
    { key: 'cli', label: 'Adapter install' },
  ];

  const tabBtns = tabSpecs.map((spec) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sc-snippet-tab';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(spec.key === activeLang));
    b.textContent = spec.label;
    b.addEventListener('click', () => {
      activeLang = spec.key;
      tabBtns.forEach((tb, idx) => tb.setAttribute('aria-selected', String(tabSpecs[idx].key === activeLang)));
      pre.textContent = snippets[activeLang];
    });
    tabsWrap.appendChild(b);
    return b;
  });

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'glg-btn glg-btn-tonal glg-btn-sm';
  copyBtn.innerHTML = `<span class="material-symbols-rounded" aria-hidden="true">content_copy</span><span>Copy</span>`;
  copyBtn.addEventListener('click', () => {
    const labelMap = { html: 'HTML', react: 'React adapter', cli: 'adapter install' };
    void copyText(snippets[activeLang], `${entry.components[0]} ${labelMap[activeLang]} snippet`);
  });

  bar.append(tabsWrap, copyBtn);
  panel.append(bar, pre);
  card.appendChild(panel);

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'glg-btn glg-btn-text glg-btn-sm sc-code-toggle';
  toggleBtn.setAttribute('aria-expanded', 'false');
  toggleBtn.innerHTML = `<span class="material-symbols-rounded" aria-hidden="true">code</span><span>Code</span>`;
  toggleBtn.addEventListener('click', () => {
    const nextOpen = panel.hidden;
    panel.hidden = !nextOpen;
    toggleBtn.setAttribute('aria-expanded', String(nextOpen));
    getOpticalEngine().requestRender();
  });
  head.appendChild(toggleBtn);
}

// Re-capture backdrop once fonts finish loading so crisp text & geometry upload to WebGL2
if (document.fonts && typeof document.fonts.ready?.then === 'function') {
  document.fonts.ready.then(() => {
    repaintAllOpticalCanvases();
    updateTelemetryUI();
  });
}

// Expose lightweight debug handle for automated browser visual QA without polling loops
window.__GLG_SHOWCASE__ = {
  getEngineStats,
  getOpticalConfig,
  setOpticalConfig,
  setOpticalTier,
  setMotionPreset,
  applyDynamicSeed,
  layoutDroplets,
  verbs: COMPONENT_VERBS.map((v) => v.verb),
};
