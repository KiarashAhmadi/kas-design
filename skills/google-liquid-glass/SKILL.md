---
name: google-liquid-glass
description: >-
  Builds web app frontends using Google Liquid Glass — a framework-agnostic design
  language fusing the optical refraction, physical depth, and one-verb clarity of
  Liquid Glass UI (liquidglass.onemorethink.dev) with Google's Material 3 Expressive
  design language (Google Blue tonal surfaces, Google Sans Flex typography, Material
  Symbols Rounded, shape morphing, spatial/effects spring physics, and Google Workspace
  layout patterns). Use whenever the user asks to design, build, restyle, or prototype
  the frontend of any web app (HTML/CSS/JS, React, Next.js, Vue, Svelte, Tailwind) with
  a modern Google-style glass aesthetic, Material 3 Expressive glass UI, or this design system.
---

# Google Liquid Glass — Frontend Design Skill

A framework-agnostic frontend design system fusing the calibrated optical craft of **Liquid Glass UI** (`liquidglass.onemorethink.dev`) with **Google's Material 3 Expressive** design language.

> **Core Aesthetic Thesis:** *Tonal surfaces structure the workspace; calibrated optical glass elevates the controls and floating surfaces.* Warm, legible, geometric, human, and physically responsive — never wet Apple jelly, never cold Vercel hairlines, never glass-on-glass visual noise.

---

## 1. Five Non-Negotiable Design Rules

1. **Tonal Hierarchy First, Glass Second.**
   Build page architecture (backgrounds, sidebars, panels, inspectors, table shells) with **Material 3 Tonal Surface Containers** (`surface` → `surface-container-lowest`…`highest`), not monochrome borders or rivets. Reserve glass strictly for **interactive controls**, **floating navigation bars/docks**, **search pills**, **hero cards over rich color/media**, and **transient overlays** (dialogs, menus, popovers, snackbars). Never place glass inside glass.
2. **Calibrated Optical Glass (Legibility Always Wins).**
   Unlike high-dispersion Apple liquid glass, tint frosted glass with Google's tonal surface (`surface-container-high` mixed at 68–82% opacity), keep chromatic aberration near zero on text-bearing surfaces, draw a crisp `1px` top-edge specular highlight + subtle `outline-variant` hairline, and guarantee WCAG AA `≥ 4.5:1` text contrast in both light and dark modes. Give clear glass rich color, imagery, or tonal contrast behind it; over flat panels use **Tinted Glass** or **Filled Tonal** controls.
3. **Google Typography & Icon Discipline.**
   Use **Google Sans Flex** (fallback: `'Plus Jakarta Sans', 'Inter', 'Roboto', system-ui, sans-serif`) across the Material 3 Expressive type scale, paired with **JetBrains Mono** / **Roboto Mono** for code and tabular figures (`font-variant-numeric: tabular-nums`). Prefer `font-weight: 500` (Medium) on buttons, tabs, and UI labels (never heavy Apple 600 everywhere), use **sentence case** in all buttons, headings, and dialogs, and use **Material Symbols Rounded** transitioning from `FILL 0` (resting) to `FILL 1` (selected/active).
4. **Expressive Shape Morphing + Dual-Family Springs.**
   Use M3 corner tokens (`4px` to `48px` + `full`). Pill controls (`rounded-full`) subtly morph toward a soft rounded rectangle (`12px–16px`) when pressed or toggled active — no jelly hover wobble, no rubber-band button dragging, and no accidental melting between neighboring buttons. Animate geometry/position/shape with **Spatial Springs** (gentle bounce) and animate color/opacity/elevation/state layers exclusively with critically damped **Effects Springs** (`damping: 1.0`, zero overshoot).
5. **Unified State Layers + Refractive Press Light.**
   Combine Material 3 semantic state layers (`hover: 8%`, `focus: 10%`, `pressed: 10%`, `dragged: 16%`) with a pointer-origin **Refractive Glass Ripple** glow inside glass controls. Every interactive element must provide a clear `2px` focus-visible ring in primary blue (`outline-offset: 2px`), full keyboard operability, and graceful degradation under `prefers-reduced-motion` and `prefers-reduced-transparency`.

---

## 2. Quick-Start Workflow (Any Web App Stack)

Follow this sequence whenever building or restyling a web app frontend:

### Step 1 — Load Typography, Icons & Design Tokens
1. Include **Google Sans Flex** and **Material Symbols Rounded** in the document `<head>` (exact snippets in [references/design-tokens.md](./references/design-tokens.md#3-typography--icons)).
2. Copy [resources/tokens.css](./resources/tokens.css) into the project (e.g., `src/styles/google-liquid-glass.css`) and import it before component styles.
   - If the app has a custom brand color, re-seed the `--md-sys-color-primary*` and tonal surface variables following the Dynamic Color rules in [references/design-tokens.md](./references/design-tokens.md#dynamic-color-re-seeding). Default seed is **Google Blue (`#0B57D0`)**.
   - Support both light and dark modes via `<html data-theme="light|dark">` (with automatic `prefers-color-scheme` fallback).
3. Copy [resources/glass-motion.js](./resources/glass-motion.js) and call `initGoogleLiquidGlass()` once on mount (in `DOMContentLoaded`, React `useEffect`, Vue `onMounted`, or Svelte `onMount`) to wire Refractive Glass Ripples, Travelling Lens Tabs, and subtle hero Specular Rim tracking.
4. *(Optional)* Inline [resources/glass-refraction.svg](./resources/glass-refraction.svg) once at the end of `<body>` if using calibrated SVG rim refraction on hero glass surfaces.

### Step 2 — Architect the Screen Shell
Read [references/layout-patterns.md](./references/layout-patterns.md) before authoring multi-panel screens.
- Use a Google Workspace adaptive shell: **Navigation Rail** (`80px` desktop, collapsible to `256px` drawer; **Floating Glass Bottom Dock** on mobile), **Top App Bar** (`64px`) with a centered **56px Glass Search Pill** when search is central, and rounded `24px` `surface-container-lowest` content panes floating on a `surface-container-low` canvas.
- Enforce **one height per control row** (`40px` default desktop, `48px` touch/prominent, `56px` search/FAB, `32px` compact) and keep `≥ 8px` gaps between standalone glass controls.

### Step 3 — Pick Components by Verb (Zero Overlap)
Read [references/components.md](./references/components.md) for exact markup, CSS/Tailwind classes, ARIA patterns, and copy rules.

| Verb | User Need | Component Pattern | Material Role |
| :--- | :--- | :--- | :--- |
| **Press** | Trigger an action or link | `GlassButton` (5 tiers: Elevated Glass, Filled, Tonal, Outlined, Text) | Clear / Tinted Glass or Tonal |
| **Commit** | One primary async action showing progress & result (`Deploy → Deploying… → Deployed`) | `GlassActionPill` (shape-morphs & transitions label cleanly) | Filled Tinted Glass (max 1/screen) |
| **Create** | Primary screen creation action (Compose, New doc, Add) | `GlassFAB` (56px squircle `16px` radius, or Extended FAB pill) | Tinted Primary Container Glass |
| **Travel** | Switch views/ranges in place (2–5 short options) | `GlassTabs` / Segmented Control with Travelling Glass Lens | Tonal Track + Clear Refractive Lens |
| **Share** | 2–5 closely related toolbar or split actions | `ConnectedButtonGroup` (outer `full`, inner `4px–8px` morphing radii) | Single Unified Glass/Tonal Body |
| **Search** | Query across app entities / live results | `GlassSearchPill` (`56px` pill morphing smoothly into results sheet) | Elevated Frosted Tonal Glass |
| **Hold** | Highlighted widget/media card over vivid color or imagery | `GlassCard` (for rich backdrops) or `TonalCard` (for structured data) | Frosted Radial Glass or Surface Container |
| **Rise** | Focused modal decision or short form | `GlassDialog` (`28px` radius, trailing-right sentence-case actions) | High-Frost Overlay Glass + Scrim |
| **Arrive** | Transient confirmation + optional `Undo` action | `GlassSnackbar` (bottom-start/bottom-center floating glass pill) | Dark/Inverse Frosted Glass |
| **Choose** | Pick 1 option from a list (5+ items) | `GlassSelect` / Menu anchored cleanly with spatial spring | High-Frost Overlay Glass |
| **Unfold** | Contextual details/controls tied to one button | `GlassPopover` / `GlassMenu` | High-Frost Overlay Glass |
| **Type** | Form text entry with label, helper & error feedback | `GlassField` (Outlined or Filled Tonal, `48px–56px`) | Tonal Surface + Focus Outline |
| **Flip / Tick / Slide** | Immediate binary, list, or continuous setting | `GlassSwitch`, `GlassCheckbox`, `GlassSlider` (lens thumb on drag) | Tonal Track + Clear Lens Thumb |
| **Expand** | Progressive disclosure list / FAQ | `GlassAccordion` (tonal cards that part & morph corner radii) | Surface Container → Elevated Glass |
| **Tag** | Short 1-word status or filter label | `GlassChip` / `StatusBadge` (sentence case, `8px` or `full` radius) | Tonal Container (optional glass over media) |

> **Using React 19 + WebGL2?** If the project explicitly wants real WebGL2 shaders via `bilalgursen/liquid-glass`, read [references/liquid-glass-delta.md](./references/liquid-glass-delta.md#3-pairing-with-bilalgursenliquid-glass-optional-webgl2-react-mode) for the exact `optics`, color, typography, and UX overrides that convert it into Google Liquid Glass.

---

## 3. Before You Finish — Verification Audit

Inspect every generated screen against this table and fix any mismatch before finishing:

| Mistake to Catch | Required Fix | Why |
| :--- | :--- | :--- |
| Glass applied to sidebars, whole pages, or nested inside another glass card | Replace structural chrome with `surface-container-low` / `surface-container-lowest` | Glass belongs on controls and floating surfaces, never glass-on-glass |
| Monochrome `#000`/`#fff` backgrounds with hairline borders and rivets | Use Google Blue-seeded tonal surface steps (`--md-sys-color-surface-container-*`) | Google Design Language separates hierarchy via tonal depth and whitespace |
| Clear glass placed over a flat white/grey panel | Switch to `glg-glass-tinted`, Filled Primary, or Filled Tonal button | Clear glass without backdrop contrast looks muddy and low-contrast |
| Chromatic RGB dispersion or heavy blur over dense UI text | Keep `dispersion` off/minimal on text surfaces; verify `≥ 4.5:1` WCAG AA contrast | Readability always outranks optical effects |
| Bouncy spatial spring applied to color, opacity, or shadow transitions | Split animations: `--glg-spring-spatial-*` for geometry, `--glg-spring-effects-*` for color/opacity | Color/opacity must never overshoot (`damping = 1.0`) |
| Jelly hover wobble, rubber-band button dragging, or melting button gaps (`< 6px`) | Use M3 shape-morphing press (`rounded-full` → `12px`), `≥ 8px` gaps, and Refractive Ripple | Keeps physics tactile and grounded like Material 3 Expressive |
| Apple-style alert layout (centered stacked buttons, `Cancel` left, `Title Case` verbs, `Yes/No`) | Align actions trailing-right, sentence case (`Delete draft`), semantic `error` fill for destructive confirmation | Aligns with Google UX writing and Material 3 dialog ergonomics |
| Static icons or mismatched icon sets | Use Material Symbols Rounded, switching `FILL` from `0` (inactive) to `1` (active) | Signature Material 3 state communication |
| Mixed button heights in one toolbar or custom `opacity-40` disabled hacks | Align rows strictly to `40px` or `48px` and use semantic `disabled` (`38%` text / `12%` container) | Preserves clean spatial rhythm and assistive-tech semantics |
| Missing dark mode, focus rings, or reduced-motion/transparency fallbacks | Verify `[data-theme="dark"]`, `:focus-visible`, `prefers-reduced-motion`, and `prefers-reduced-transparency` | Every web app must feel polished and accessible in all user environments |

---

## 4. Reference & Resource Map

- **Tokens, Color, Type, Shape & Springs:** [references/design-tokens.md](./references/design-tokens.md)
- **Component Cookbook & Accessibility:** [references/components.md](./references/components.md)
- **Google Workspace & Adaptive Layouts:** [references/layout-patterns.md](./references/layout-patterns.md)
- **Liquid Glass → Google Design Language Delta & WebGL2 Bridge:** [references/liquid-glass-delta.md](./references/liquid-glass-delta.md)
- **Drop-In Stylesheet:** [resources/tokens.css](./resources/tokens.css)
- **Zero-Dependency Motion & Ripple Runtime:** [resources/glass-motion.js](./resources/glass-motion.js)
- **Calibrated SVG Rim Refraction Filter:** [resources/glass-refraction.svg](./resources/glass-refraction.svg)
- **Live Interactive Reference App:** [examples/showcase.html](./examples/showcase.html)
