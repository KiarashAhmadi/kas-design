# Design Tokens — Google Liquid Glass

Complete token architecture combining **Material 3 Expressive** (dynamic tonal surfaces, Google Sans Flex 6-axis variable type, expressive corner scale + morphing, dual-family springs, state layers) with **calibrated optical glass** derived from `liquidglass.onemorethink.dev`.

---

## 1. Color System (Google Blue `#0B57D0` Seed)

Unlike monochrome glass systems that rely on grey borders and rivets, Google Liquid Glass builds visual hierarchy through **5 tonal surface container steps** carrying a subtle cool-blue chroma tint.

### Surface & Structural Roles

| Semantic Token | Light Hex | Dark Hex | Structural Purpose |
| :--- | :--- | :--- | :--- |
| `--md-sys-color-surface` | `#F8FAFD` | `#0E1218` | App canvas / page background |
| `--md-sys-color-surface-container-lowest` | `#FFFFFF` | `#080B10` | Primary elevated content panes & data cards |
| `--md-sys-color-surface-container-low` | `#F3F6FC` | `#131820` | Secondary cards, sidebars, nav rails |
| `--md-sys-color-surface-container` | `#EDF2FA` | `#181E28` | Contained list groups, input wells |
| `--md-sys-color-surface-container-high` | `#E6ECF6` | `#222936` | Segmented tracks, glass overlay tint base |
| `--md-sys-color-surface-container-highest` | `#DDE4F0` | `#2C3545` | Highest emphasis structural wells, switches |
| `--md-sys-color-on-surface` | `#1F1F1F` | `#E3E3E3` | Primary ink (`> 12:1` contrast on surface) |
| `--md-sys-color-on-surface-variant` | `#444746` | `#C4C7C5` | Secondary ink, labels, resting icons (`> 7:1`) |
| `--md-sys-color-outline` | `#747775` | `#8E918F` | Outlined buttons, focused/default form inputs |
| `--md-sys-color-outline-variant` | `#C4C7C5` | `#444746` | Hairline dividers (use sparingly) |

### Interactive & Semantic Roles

| Semantic Token | Light Hex | Dark Hex | Usage |
| :--- | :--- | :--- | :--- |
| `--md-sys-color-primary` | `#0B57D0` | `#A8C7FA` | Primary filled actions, focus rings, active links |
| `--md-sys-color-on-primary` | `#FFFFFF` | `#062E6F` | Ink on primary filled controls |
| `--md-sys-color-primary-container` | `#D3E3FD` | `#0842A0` | Glass FAB, active nav rail pill, featured chips |
| `--md-sys-color-on-primary-container` | `#041E49` | `#D3E3FD` | Ink inside primary containers |
| `--md-sys-color-secondary-container` | `#C2E7FF` | `#004A77` | Filled Tonal buttons, active connected button group items |
| `--md-sys-color-on-secondary-container` | `#001D35` | `#C2E7FF` | Ink inside secondary containers |
| `--md-sys-color-tertiary` | `#146C2E` | `#6DD58C` | Positive / success states, confirmation accents |
| `--md-sys-color-tertiary-container` | `#C4EED0` | `#0F5223` | Success badges and callout containers |
| `--md-sys-color-error` | `#B3261E` | `#F2B8B5` | Destructive primary buttons, validation errors |
| `--md-sys-color-error-container` | `#F9DEDC` | `#8C1D18` | Error alerts and destructive soft containers |

### Dynamic Color Re-Seeding

When building a web app with its own brand color (e.g., emerald `#0F766E`, indigo `#4F46E5`, terracotta `#C2410C`):
1. Keep the **exact same semantic token names** (`--md-sys-color-*`).
2. Tint the 5 `surface-container-*` steps with **2–5% of the brand hue** (never pure grey `#F5F5F5` or pure `#000000` black).
3. Ensure `on-primary` / `primary` and `on-surface-variant` / `surface-container-*` always clear **WCAG AA ≥ 4.5:1**.
4. Reserve `--glg-ai-gradient` (`#1A73E8 → #6555EB → #A855F7`) strictly for AI/Gemini-style assistant triggers, sparkle badges, or prompt inputs — never for ordinary navigation chrome.

---

## 2. Calibrated Optical Glass Materials

All glass surfaces in this system use **tonal-calibrated translucency** rather than high-dispersion wet glass:

| Glass Material Class | Light Opacity & Base | Dark Opacity & Base | Blur / Saturate | Border & Specular Rim | Use For |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `.glg-glass-clear` | `62%` `#FFFFFF` | `56%` `#222936` | `14px` / `165%` | `1px` `9%/12%` edge + crisp `0.85/0.24` top specular rim | Hero buttons & travelling lens over rich imagery/gradients |
| `.glg-glass-tinted` | `92–96%` semantic `--glg-tint` | `92–96%` semantic `--glg-tint` | `12px` / `140%` | Tinted rim + `34%` top specular highlight + tinted drop shadow | Primary CTA buttons, async action pills, FABs |
| `.glg-glass-card` | `78%` `surface-container-lowest` | `68%` `surface-container-high` | `12px` / `150%` | `1px` hairline + soft top rim + `--glg-shadow-2` | Media widgets, hero KPI overlays over vivid backdrops |
| `.glg-glass-overlay` | `82%` `surface-container-high` | `78%` `surface-container-high` | `22px` / `150%` | `1px` stronger border + `--glg-shadow-overlay` | Dialogs, menus, popovers, dropdowns, expanded search sheets |
| `.glg-glass-bar` | `76%` `surface-container-low` | `74%` `surface-container` | `18px` / `160%` | `1px` hairline + top rim + `--glg-shadow-1` | Sticky top app bars, floating search pills, mobile bottom docks |

> **Accessibility Rule:** Under `@media (prefers-reduced-transparency: reduce)`, all glass classes automatically collapse to solid `--md-sys-color-surface-container-high` with `--md-sys-color-outline-variant` borders.

---

## 3. Typography & Icons

### Loading Google Sans Flex + Material Symbols Rounded

Add this block to `<head>` in any web app:

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Google+Sans+Flex:opsz,wght,GRAD,ROND@6..144,300..700,-50..100,0..100&family=JetBrains+Mono:wght@400;500&family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,400..600,0..1,-25..200&display=swap"
  rel="stylesheet"
/>
```

*(If Google Sans Flex is unavailable in an offline or restricted environment, `--glg-font-sans` gracefully cascades to `'Google Sans', 'Plus Jakarta Sans', 'Inter', 'Roboto', system-ui, sans-serif`.)*

### Using the 6 Google Sans Flex Variable Axes
- **`wght` (`300–700`)**: `400` for Display/Headline/Body; `500` (Medium) for Buttons, Tabs, and UI Labels; `600` for Material 3 Expressive **Emphasized** pairs.
- **`opsz` (`6–144`)**: Set `opsz` proportional to font size (`48–64` on Display, `24` on Headline, `14–16` on Body/UI).
- **`ROND` (`0–100`)**: Softens letter terminals to harmonize with M3 rounded containers (`20` baseline UI, `30–40` expressive display headings).
- **`GRAD` (`-50..100`)**: Use `-15` in dark mode to counter halation, and shift `+25` on active/selected labels to add emphasis **with zero horizontal layout reflow**.

### Material 3 Expressive Type Scale

| Role | Size | Line Height | Baseline Weight | Emphasized Weight | Tracking | Common Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Display Large | `57px` (`clamp(2.5rem,4.5vw,3.5625rem)`) | `1.12` | `400` | `500` | `-0.02em` | Hero landing titles |
| Display Medium | `45px` (`clamp(2rem,3.5vw,2.8125rem)`) | `1.15` | `400` | `500` | `-0.015em` | Feature section headlines |
| Headline Large | `32px` (`2rem`) | `1.25` | `400` | `500` | `-0.01em` | Page titles |
| Headline Small | `24px` (`1.5rem`) | `1.33` | `400` | `500` | `0` | Dialog titles, sub-page headings |
| Title Large | `22px` (`1.375rem`) | `1.27` | `400` | `500` | `0` | Top app bar title, major card headers |
| Title Medium | `16px` (`1rem`) | `1.5` | `500` | `600` | `+0.005em` | Card titles, dialog section titles |
| Title Small | `14px` (`0.875rem`) | `1.43` | `500` | `600` | `+0.006em` | Dense card headers, sidebar headings |
| Body Large | `16px` (`1rem`) | `1.5` | `400` | `500` | `0` | Long-form copy, search inputs |
| Body Medium | `14px` (`0.875rem`) | `1.43` | `400` | `500` | `0` | Default app prose, dialog descriptions |
| Body Small | `12px` (`0.75rem`) | `1.33` | `400` | `500` | `0` | Helper text, timestamps, captions |
| Label Large | `14px` (`0.875rem`) | `1.43` | `500` | `600` | `+0.007em` | Buttons, tabs, navigation items |
| Label Medium | `12px` (`0.75rem`) | `1.33` | `500` | `600` | `+0.02em` | Chips, nav rail labels, table headers |
| Label Small | `11px` (`0.6875rem`) | `1.45` | `500` | `600` | `+0.03em` | Micro badges, keyboard shortcuts |

### Material Symbols Rounded Rule
- Resting icons: `font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24`.
- Active / selected icons (`[aria-selected="true"]`, `[aria-current="page"]`, `[aria-pressed="true"]`): transition smoothly to `'FILL' 1, 'wght' 500`.
- Sizes: `18px` inside compact controls (`sm`), `20px` inside default controls (`md`/`lg`), `24px` inside navigation rails, top bars, and FABs.

---

## 4. Shape Scale & Interactive Morphing

| Token | Value | Primary Components |
| :--- | :--- | :--- |
| `--glg-shape-xs` | `4px` | Inner separators, micro tags |
| `--glg-shape-sm` | `8px` | Filter chips, compact inputs, inner corners of Connected Button Groups |
| `--glg-shape-md` | `12px` | Pressed/selected pill morph target, compact cards, menus |
| `--glg-shape-lg` | `16px` | Standard FAB (`56px`), standard cards, dropdown panels |
| `--glg-shape-lg-inc` | `20px` | Emphasized cards, snackbar pills with multi-line copy |
| `--glg-shape-xl` | `28px` | Dialogs, bottom sheets, GlassCards, large workspace content panes (`24px–28px`) |
| `--glg-shape-xxl` | `48px` | Hero expressive banners, oversized media frames |
| `--glg-shape-full` | `9999px` | Buttons, Search Pills, Tabs, Travelling Lens, Switches, Nav Rail active pills |

### Expressive Shape Morphing Pattern
- Resting button: `border-radius: var(--glg-shape-full)` (`9999px`).
- Pressed (`:active`) or toggled selected (`[aria-pressed="true"]`): morphs smoothly via `--glg-spring-spatial-fast` to `border-radius: var(--glg-shape-md)` (`12px`) and `scale(0.98)`.
- Connected Button Group item: resting inner corners are `8px`, outer ends are `9999px`; the selected item morphs all four corners to `9999px` with `secondary-container` tonal fill.

---

## 5. Motion Physics (Material 3 Expressive Dual-Family Springs)

Always split CSS transitions into **Spatial** (geometry) and **Effects** (appearance):

| Spring Token | Physics (`stiffness`, `damping`) | Settling Time | CSS Variable | Use Strictly For |
| :--- | :--- | :--- | :--- | :--- |
| **Fast Spatial** | `k=800`, `ζ=0.6` | `379ms` | `--glg-spring-spatial-fast` | Button shape morph, switches, checkboxes, chips, small popovers |
| **Default Spatial** | `k=380`, `ζ=0.8` | `431ms` | `--glg-spring-spatial-default` | Travelling tab lens, dialogs entering, menus, FABs, snackbars |
| **Slow Spatial** | `k=200`, `ζ=0.8` | `594ms` | `--glg-spring-spatial-slow` | Navigation drawers, search sheet expansion, accordion panels |
| **Fast Effects** | `k=3800`, `ζ=1.0` | `138ms` | `--glg-spring-effects-fast` | Hover/focus state layers, icon `FILL` shift, text color |
| **Default Effects** | `k=1600`, `ζ=1.0` | `212ms` | `--glg-spring-effects-default` | Elevation shadows, tint opacity, surface fills |
| **Slow Effects** | `k=800`, `ζ=1.0` | `300ms` | `--glg-spring-effects-slow` | Modal scrim fades, theme transitions, ripple dissipation |

---

## 6. State Layers & Refractive Light

Every interactive control pairs Material 3's **State Layer** (`::before` in `currentColor`) with pointer-origin **Refractive Glass Ripple** (`data-glg-ripple`):
- **Hover:** `8%` (`--md-sys-state-hover`)
- **Focus:** `10%` (`--md-sys-state-focus`) + `2px solid var(--md-sys-color-primary)` ring (`outline-offset: 2px`)
- **Pressed:** `10%` (`--md-sys-state-pressed`) + pointer-origin radial luminance wave (`.glg-ripple-wave`)
- **Dragged:** `16%` (`--md-sys-state-dragged`)
- **Disabled:** `12%` container / `38%` content (`on-surface`), never `opacity: 0.4` on interactive elements that still accept clicks.
