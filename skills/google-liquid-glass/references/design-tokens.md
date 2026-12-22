# Design Tokens — Google Liquid Glass

Complete token architecture combining **Google Material 3 Expressive** (Google Blue `#0B57D0` tonal surfaces, OKLCH perceptual Dynamic Color, Google Sans Flex 6-axis variable typography, expressive shape morphing, dual-family springs, state layers) with **tiered optical Liquid Glass** materials (`webgl2` → `svg` → `css` → `solid`).

All tokens ship verbatim in [resources/tokens.css](../resources/tokens.css) and are programmatically driven by [resources/core/dynamic-color.js](../resources/core/dynamic-color.js), [resources/core/webgl-engine.js](../resources/core/webgl-engine.js), [resources/core/svg-sdf-fallback.js](../resources/core/svg-sdf-fallback.js), and [resources/core/physics.js](../resources/core/physics.js).

---

## 1. Color System (Google Blue `#0B57D0` Seed & Dynamic Color)

Unlike monochrome glass systems that rely on grey hairline boxes and decorative rivets, Google Liquid Glass structures layouts through **5 tonal surface container steps** carrying a cool-blue chroma tint (or the active brand seed's hue).

### Surface & Structural Roles (Default Google Blue `#0B57D0`)

| Semantic Token | Light Hex | Dark Hex | Structural Purpose |
| :--- | :--- | :--- | :--- |
| `--md-sys-color-surface` | `#F8FAFD` | `#0E1218` | App canvas / viewport background |
| `--md-sys-color-surface-dim` | `#D8DCE4` | `#0A0D12` | Recessed background backdrop |
| `--md-sys-color-surface-bright` | `#FFFFFF` | `#2E3440` | Brightest surface emphasis |
| `--md-sys-color-surface-container-lowest` | `#FFFFFF` | `#080B10` | Primary elevated workspace content sheets & data cards |
| `--md-sys-color-surface-container-low` | `#F3F6FC` | `#131820` | Sidebars, navigation rails, secondary cards |
| `--md-sys-color-surface-container` | `#EDF2FA` | `#181E28` | Contained list groups, input wells |
| `--md-sys-color-surface-container-high` | `#E6ECF6` | `#222936` | Segmented tracks, glass overlay tint base, solid fallback |
| `--md-sys-color-surface-container-highest` | `#DDE4F0` | `#2C3545` | Highest emphasis structural wells, switch tracks |
| `--md-sys-color-on-surface` | `#1F1F1F` | `#E3E3E3` | Primary ink (`> 12:1` contrast on surface) |
| `--md-sys-color-on-surface-variant` | `#444746` | `#C4C7C5` | Secondary ink, labels, resting icons (`> 7:1`) |
| `--md-sys-color-outline` | `#747775` | `#8E918F` | Outlined buttons, default form borders |
| `--md-sys-color-outline-variant` | `#C4C7C5` | `#444746` | Subtle hairline dividers (use sparingly) |
| `--md-sys-color-inverse-surface` | `#303030` | `#E3E3E3` | Inverse toasts / snackbar pills |
| `--md-sys-color-inverse-on-surface` | `#F2F2F2` | `#303030` | Ink inside inverse toasts |
| `--md-sys-color-inverse-primary` | `#A8C7FA` | `#0B57D0` | Action links (`Undo`) inside inverse toasts |
| `--md-sys-color-scrim` | `rgba(11, 21, 38, 0.32)` | `rgba(0, 0, 0, 0.54)` | Modal dialog scrim |

### Interactive & Semantic Roles

| Semantic Token | Light Hex | Dark Hex | Usage |
| :--- | :--- | :--- | :--- |
| `--md-sys-color-primary` | `#0B57D0` | `#A8C7FA` | Primary filled actions, focus rings, active links |
| `--md-sys-color-on-primary` | `#FFFFFF` | `#062E6F` | Ink on primary filled controls |
| `--md-sys-color-primary-container` | `#D3E3FD` | `#0842A0` | `GlassFAB`, active nav rail pill, featured chips |
| `--md-sys-color-on-primary-container` | `#041E49` | `#D3E3FD` | Ink inside primary containers |
| `--md-sys-color-secondary` | `#00639B` | `#7FCFFF` | Secondary semantic accents |
| `--md-sys-color-on-secondary` | `#FFFFFF` | `#003355` | Ink on secondary controls |
| `--md-sys-color-secondary-container` | `#C2E7FF` | `#004A77` | Filled Tonal buttons, active connected button group items |
| `--md-sys-color-on-secondary-container` | `#001D35` | `#C2E7FF` | Ink inside secondary containers |
| `--md-sys-color-tertiary` | `#146C2E` | `#6DD58C` | Positive / success states, confirmation accents |
| `--md-sys-color-on-tertiary` | `#FFFFFF` | `#0A3818` | Ink on tertiary controls |
| `--md-sys-color-tertiary-container` | `#C4EED0` | `#0F5223` | Success badges and callout containers |
| `--md-sys-color-on-tertiary-container` | `#072711` | `#C4EED0` | Ink inside tertiary containers |
| `--md-sys-color-error` | `#B3261E` | `#F2B8B5` | Destructive primary confirmations, validation errors |
| `--md-sys-color-on-error` | `#FFFFFF` | `#601410` | Ink on error filled controls |
| `--md-sys-color-error-container` | `#F9DEDC` | `#8C1D18` | Error alerts and soft destructive containers |
| `--md-sys-color-on-error-container` | `#410E0B` | `#F9DEDC` | Ink inside error containers |

### Dynamic Color OKLCH Seed Generator (`dynamic-color.js`)

Re-seed the entire Light & Dark M3 token set at runtime from any hex color via our zero-dependency perceptual OKLCH/HCT-inspired generator (`resources/core/dynamic-color.js`). Every generated scheme automatically adjusts lightness in OKLCH space with hue-preserving gamut mapping to **mathematically guarantee WCAG AA `≥ 4.5:1` contrast** across all foreground/container pairs (`onPrimary`/`primary`, `onPrimaryContainer`/`primaryContainer`, `onSecondary*`, `onTertiary*`, `onError*`, `onSurface*`/`surface*`, and `inverseOnSurface`/`inverseSurface`).

#### Built-In `GOOGLE_SEED_PRESETS`

| Preset Key | Seed Hex | Character |
| :--- | :--- | :--- |
| `googleBlue` *(default)* | `#0B57D0` | Signature Google Workspace cool blue |
| `geminiViolet` | `#6555EB` | AI / Gemini indigo-violet workspace |
| `emerald` | `#146C2E` | Nature / sustainability / Sheets green |
| `amber` | `#B06000` | Warm editorial / Keep amber |
| `crimson` | `#C5221F` | High-energy media / YouTube crimson |
| `teal` | `#006A6A` | Calm clinical / cloud analytics teal |

```js
import {
  GOOGLE_SEED_PRESETS,
  generateM3Palette,
  applyDynamicSeed,
  contrastRatio,
} from './resources/core/index.js';

// Apply a seed to :root (updates both Light & Dark schemes and dispatches 'glg:seedchange')
const { palette, cleanup } = applyDynamicSeed(GOOGLE_SEED_PRESETS.geminiViolet);

// Verify WCAG AA contrast programmatically
console.log(contrastRatio(palette.light.onPrimary, palette.light.primary)); // >= 4.65
```

In React 19, pass `seedColor` to `<GlassProvider seedColor="#6555EB">` or switch dynamically via `useDynamicColor()`.

---

## 2. Tiered Optical Glass Tokens & Degradation

The shared optical runtime manages rendering quality automatically via `<html data-glg-tier="webgl2 | svg | css | solid">` and exposes live parameters via `setOpticalConfig(...)` / `getOpticalConfig()`.

### Rendering Tiers

| Tier (`data-glg-tier`) | Engine / Mechanism | Capabilities | Browser / Accessibility Condition |
| :--- | :--- | :--- | :--- |
| **`webgl2`** *(Tier 1)* | Shared single-context GLSL ES 3.00 overlay (`canvas[data-glg-engine-canvas]`, `z-index: var(--glg-canvas-z, 1)`) | Snell refraction of live DOM backdrop texture, rim-only chromatic dispersion, Fresnel grazing speculars + pointer light, ambient neighbor mirroring, SDF `smin` liquid droplet/neck morphing, adaptive tone; **`0%` idle GPU / `0` idle RAF** | Any WebGL2-capable browser (Chrome, Edge, Safari, Firefox) unless overridden |
| **`svg`** *(Tier 2)* | Dynamic per-element RGBA SDF displacement PNG (`bakeSdfDisplacementPng`) + `backdrop-filter: url(#...)` *(or static `glass-refraction.svg` `#glg-rim-refract` / `#glg-card-refract`)* | Exact width × height × border-radius convex/radial/lip bevel refraction with neutral `#808080` center for razor-sharp UI text | Chromium Blink when WebGL2 is unavailable or `setOpticalTier('svg')` is requested (explicitly guarded off in Safari/Firefox so `blur()` never drops) |
| **`css`** *(Tier 3)* | Calibrated `backdrop-filter: blur() saturate()` + layered specular rims + `--glg-ambient-border` | Tonal frosted glass with crisp top specular highlight and ambient rim tinting | Safari/Firefox fallback when WebGL2 is unavailable, or explicit `setOpticalTier('css')` |
| **`solid`** *(A11y)* | Hides WebGL2 canvas; collapses glass surfaces to `--md-sys-color-surface-container-high` + `--md-sys-color-outline-variant` | Full solid Material 3 tonal hierarchy with zero transparency blur | Automatic under `@media (prefers-reduced-transparency: reduce)` |

### Global WebGL2 Optical Configuration Defaults (`getOpticalConfig()`)

| Option | Default | Range / Type | Optical Effect |
| :--- | :--- | :--- | :--- |
| `refraction` | `1.0` | `0.0 – 2.0` | Snell optical refraction intensity at the SDF bevel |
| `dispersion` | `0.45` | `0.0 – 1.5` | Rim-only RGB chromatic dispersion (zero in flat center so text stays crisp) |
| `blur` | `1.0` | `0.0 – 2.0` | Multiplier on per-surface 9-tap Vogel disc frosted backdrop blur |
| `specular` | `0.85` | `0.0 – 1.5` | Fresnel grazing rim highlight + pointer specular intensity |
| `ambientMirror` | `0.75` | `0.0 – 1.5` | Ambient neighbor backdrop color mirroring along glass bevel |
| `ior` | `1.48` | `1.1 – 1.8` | Optical index of refraction (crown glass ≈ `1.48–1.52`) |
| `adaptiveTone` | `true` | `boolean` | Automatically computes `data-glg-tone="light|dark"` per surface |
| `maxSurfaces` | `48` | `1 – 48` | Maximum visible viewport-culled surfaces batched in the single UBO pass |

### Glass Material Classes & CSS Tokens

| Glass Material Class | Light Base Token | Dark Base Token | Blur / Saturate | Border & Specular Rim | Use For |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `.glg-glass-clear` | `--glg-glass-clear-bg` (`62%` `#FFF`) | `56%` `#222936` | `14px` / `165%` | `--glg-glass-border` + `--glg-glass-rim-top` (`0.85/0.24`) | Hero buttons & travelling lenses over vivid `[data-glg-backdrop]` stages |
| `.glg-glass-tinted` | `92–96%` `--glg-tint` | `92–96%` `--glg-tint` | `12px` / `140%` | Tinted rim + `34%` top specular + tinted shadow | Primary CTAs, `GlassActionPill`, `GlassFAB` over any surface |
| `.glg-glass-card` | `--glg-glass-card-bg` (`78%` `surface-container-lowest`) | `68%` `surface-container-high` | `12px` / `150%` | `1px` hairline + top rim + `--glg-shadow-2` | Media widgets & hero KPI overlays over rich gradients/imagery |
| `.glg-glass-overlay` | `--glg-glass-overlay-bg` (`82%` `surface-container-high`) | `78%` `surface-container-high` | `22px` / `150%` | `--glg-glass-border-strong` + `--glg-shadow-overlay` | `GlassSelect`, menus, popovers, `GlassDialog`, search results |
| `.glg-glass-bar` | `--glg-glass-bar-bg` (`76%` `surface-container-low`) | `74%` `surface-container` | `18px` / `160%` | `1px` hairline + top rim + `--glg-shadow-1` | Sticky top app bars, floating search pills, mobile glass bottom docks |

### Stacking, Ambient Rim & Adaptive Tone Tokens

- **WebGL2 Layering:** `--glg-canvas-z: 1` (shared fixed overlay canvas), `--glg-surface-z: 2` (automatically applied via `[data-glg-static-lift='true']` or `[data-glg-z-lift='true']` so crisp DOM text renders above the refracted lens). When Tier 1 WebGL2 is active, `:root[data-glg-tier='webgl2'] [data-glg-webgl-active='true']:not([data-glg-surface='overlay'])` strips redundant CSS `backdrop-filter` to eliminate murky double-blur.
- **Ambient Rim Mirroring (Tier 2 & 3):** `--glg-ambient-border` is populated from `sampleElementBackdrop(el).borderHex` so CSS/SVG tiers echo neighboring backdrop colors cleanly.
- **Adaptive Tone (`data-glg-tone`):** The backdrop snapshotter measures local luminance behind each non-tinted glass surface and sets `data-glg-tone="light"` (`--glg-adaptive-ink: #1f1f1f`, `--glg-adaptive-ink-muted: #444746`, `--glg-adaptive-rim: rgba(255,255,255,0.88)`) or `data-glg-tone="dark"` (`--glg-adaptive-ink: #f3f6fc`, `--glg-adaptive-ink-muted: #c4c7c5`, `--glg-adaptive-rim: rgba(255,255,255,0.32)`) so text clears WCAG AA `≥ 4.5:1` over both bright clouds and dark photography.

---

## 3. Google 4-Color Sweep & Gemini AI Accent Tokens

| Token | Value | Purpose |
| :--- | :--- | :--- |
| `--glg-sweep-blue` / `--glg-accent-blue` | `#1A73E8` | Google Blue band in `sweepPage` optical transition |
| `--glg-sweep-red` / `--glg-accent-red` | `#D93025` | Google Red band in `sweepPage` optical transition |
| `--glg-sweep-yellow` / `--glg-accent-yellow` | `#F9AB00` | Google Yellow band in `sweepPage` optical transition |
| `--glg-sweep-green` / `--glg-accent-green` | `#188038` | Google Green band in `sweepPage` optical transition |
| `--glg-sweep-gradient` | `linear-gradient(115deg, blue → red → yellow → green)` | Translucent 4-color optical veil gradient for `sweepPage` |
| `--glg-ai-gradient` | `linear-gradient(135deg, #1A73E8 0%, #6555EB 52%, #A855F7 100%)` | Reserved strictly for AI/Gemini triggers, sparkle badges, or prompt inputs — never ordinary navigation chrome |

---

## 4. Typography & Icons

### Loading Google Sans Flex, JetBrains Mono & Material Symbols Rounded

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Google+Sans+Flex:opsz,wght,GRAD,ROND@6..144,300..700,-50..100,0..100&family=JetBrains+Mono:wght@400;500&family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,400..600,0..1,-25..200&display=swap"
  rel="stylesheet"
/>
```

*(`--glg-font-sans` cascades cleanly to `'Google Sans', 'Plus Jakarta Sans', 'Inter', 'Roboto', ui-sans-serif, system-ui, sans-serif`; `--glg-font-mono` cascades to `'JetBrains Mono', 'Roboto Mono', ui-monospace, monospace` with `font-variant-numeric: tabular-nums` via `.glg-mono` / `.glg-tabular`.)*

### Google Sans Flex Variable Axes
- **`wght` (`300–700`):** `400` for Display/Headline/Body; **`500` (Medium)** for Buttons, Tabs, and UI Labels; `600` (`.glg-emphasized`) for Material 3 Expressive emphasized pairs.
- **`opsz` (`6–144`):** Match visual size (`64` Display Large, `48` Display Medium, `24` Headline, `14–16` Body/UI).
- **`ROND` (`0–100`):** `--glg-font-round: 20` baseline UI; `30–35` expressive display headings.
- **`GRAD` (`-50..100`):** `--glg-font-grade: 0` in light mode, automatically `-15` in dark mode to eliminate dark-mode halation without layout shift.

### Material 3 Expressive Type Scale

| Utility Class | Role | Size | Line Height | Weight | Tracking |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `.glg-display-large` | Display Large | `clamp(2.5rem, 4.5vw, 3.5625rem)` (`57px`) | `1.12` | `400` | `-0.02em` |
| `.glg-display-medium` | Display Medium | `clamp(2rem, 3.5vw, 2.8125rem)` (`45px`) | `1.15` | `400` | `-0.015em` |
| `.glg-headline-large` | Headline Large | `2rem` (`32px`) | `1.25` | `400` | `-0.01em` |
| `.glg-headline-small` | Headline Small | `1.5rem` (`24px`) | `1.33` | `400` | `0` |
| `.glg-title-large` | Title Large | `1.375rem` (`22px`) | `1.27` | `400` | `0` |
| `.glg-title-medium` | Title Medium | `1rem` (`16px`) | `1.5` | `500` | `+0.005em` |
| `.glg-title-small` | Title Small | `0.875rem` (`14px`) | `1.43` | `500` | `+0.006em` |
| `.glg-body-large` | Body Large | `1rem` (`16px`) | `1.5` | `400` | `0` |
| `.glg-body-medium` | Body Medium | `0.875rem` (`14px`) | `1.43` | `400` | `0` |
| `.glg-body-small` | Body Small | `0.75rem` (`12px`) | `1.33` | `400` | `0` |
| `.glg-label-large` | Label Large | `0.875rem` (`14px`) | `1.43` | `500` | `+0.007em` |
| `.glg-label-medium` | Label Medium | `0.75rem` (`12px`) | `1.33` | `500` | `+0.02em` |
| `.glg-label-small` | Label Small | `0.6875rem` (`11px`) | `1.45` | `500` | `+0.03em` |

### Material Symbols Rounded Rule
- Resting: `font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24`.
- Active (`[aria-selected="true"]`, `[aria-current="page"]`, `[aria-pressed="true"]`, `.glg-icon-filled`): transitions cleanly via `--glg-spring-effects-fast` to `'FILL' 1, 'wght' 500`.

---

## 5. Shape Scale & Expressive Morphing

| Token | Value | Primary Components |
| :--- | :--- | :--- |
| `--glg-shape-none` | `0px` | Full-bleed viewport edges |
| `--glg-shape-xs` | `4px` | Checkboxes, micro tags, inner dividers |
| `--glg-shape-sm` | `8px` | Filter chips, menu items, inner corners of `GlassButtonGroup` |
| `--glg-shape-md` | `12px` | Pressed/active pill morph target, compact cards, text inputs |
| `--glg-shape-lg` | `16px` | `GlassFAB` (`56px` squircle), dropdown menus, standard cards |
| `--glg-shape-lg-inc` | `20px` | Emphasized cards, popovers, pressed FAB |
| `--glg-shape-xl` | `28px` | `GlassDialog`, `GlassCard`, workspace sheets (`24px–28px`) |
| `--glg-shape-xxl` | `48px` | Hero expressive banners, oversized media stages |
| `--glg-shape-full` | `9999px` | Buttons, `GlassSearch`, `GlassTabs` + `GlassLens`, `GlassSwitch`, nav rail active pills |

---

## 6. Motion Physics — Fluid by Default + Dual-Family Springs

Google Liquid Glass ships **Full Fluid Physics by Default** (`data-glg-preset="fluid"`) with opt-in `calibrated` and `quick` presets controlled via `setMotionPreset('fluid' | 'calibrated' | 'quick')` (or `<GlassProvider preset="...">`).

### JS Spring Solver Presets (`SPRING_PRESETS` in `core/physics.js`)

All **Effects** springs satisfy `damping ≈ 2 × √(stiffness × mass)` (`ζ = 1.0`, critically damped, **zero overshoot**).

| Preset (`data-glg-preset`) | Spatial (`k`, `c`) | Effects (`k`, `c`, `ζ=1.0`) | Hover Swell | Wobble Impulse | Pointer Pull | Press Scale | Stretch | Cohesion Gap |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`fluid`** *(default)* | `320`, `20` (fast `460/24`, slow `210/18`) | `380`, `39.0` (fast `620/49.8`, slow `240/31.0`) | `1.032` | `1.45` | `6.5px` | `0.945` | `0.055` | `< 6px` (`3.2px` pull) |
| **`calibrated`** *(opt-in)* | `380`, `30` (fast `520/36`, slow `240/25`) | `420`, `41.0` (fast `660/51.4`, slow `260/32.2`) | `1.012` | `0.42` | `2.0px` | `0.975` | `0.018` | `< 6px` (`1.2px` pull) |
| **`quick`** *(opt-in)* | `680`, `48` (fast `860/55`, slow `440/40`) | `760`, `55.1` (fast `960/62.0`, slow `480/43.8`) | `1.006` | `0.16` | `0.8px` | `0.985` | `0.008` | `< 4px` (`0.5px` pull) |

### CSS Dual-Family `linear()` Spring Tokens (`tokens.css`)

| CSS Variable | `fluid` Duration | `calibrated` Duration | `quick` Duration | Use Strictly For |
| :--- | :--- | :--- | :--- | :--- |
| `--glg-spring-spatial-fast` / `--glg-dur-spatial-fast` | `420ms` | `379ms` | `210ms` | Button morph, switch knob, checkbox, chips, small popovers |
| `--glg-spring-spatial-default` / `--glg-dur-spatial-default` | `490ms` | `431ms` | `260ms` | `GlassLens` glide, dialogs, menus, FABs, toasts |
| `--glg-spring-spatial-slow` / `--glg-dur-spatial-slow` | `640ms` | `594ms` | `340ms` | Navigation drawers, search expansion, accordion parting |
| `--glg-spring-effects-fast` / `--glg-dur-effects-fast` | `138ms` | `138ms` | `95ms` | Hover/focus state layers, icon `FILL`, text color (`ζ = 1.0`) |
| `--glg-spring-effects-default` / `--glg-dur-effects-default` | `212ms` | `212ms` | `140ms` | Elevation shadows, tint opacity, surface fills (`ζ = 1.0`) |
| `--glg-spring-effects-slow` / `--glg-dur-effects-slow` | `300ms` | `300ms` | `200ms` | Modal scrims, theme crossfade, ripple dissipation (`ζ = 1.0`) |

---

## 7. State Layers, Refractive Light & Accessibility Safeguards

- **State Layers:** `--md-sys-state-hover: 0.08`, `--md-sys-state-focus: 0.10`, `--md-sys-state-pressed: 0.10`, `--md-sys-state-dragged: 0.16`.
- **Focus Ring:** Universal `2px solid var(--md-sys-color-primary)` with `outline-offset: 2px` on `:focus-visible`.
- **Disabled Controls:** `12%` `on-surface` container / `38%` `on-surface` ink (never ad-hoc `opacity: 0.4` on clickable buttons).
- **Reduced Motion (`prefers-reduced-motion: reduce`):** All CSS transitions/animations collapse to `0.01ms`, `createSpring().set()` snaps immediately without scheduling RAFs, fluid wobble/pull/shake/page-lean disable automatically, and `sweepPage` degrades to an instant neutral crossfade.
- **Reduced Transparency (`prefers-reduced-transparency: reduce`):** Automatically activates `:root[data-glg-tier="solid"]`, hides `canvas[data-glg-engine-canvas]`, removes `backdrop-filter`, and renders solid `--md-sys-color-surface-container-high` containers with `--md-sys-color-outline-variant` borders.
