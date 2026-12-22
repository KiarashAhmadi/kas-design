---
name: google-liquid-glass
description: >-
  Builds web app frontends using Google Liquid Glass — a framework-agnostic optical Liquid
  Glass design system combining a shared zero-dependency WebGL2 SDF refraction engine
  (0% idle GPU, tiered WebGL2 → Dynamic SDF SVG → Calibrated CSS → Solid degradation),
  full fluid spring physics by default, and a complete 22-verb component kit (Vanilla ES
  modules + React 19 / Tailwind v4 / shadcn registry) with Google's Material 3 Expressive
  identity (Google Blue + OKLCH Dynamic Color tonal surfaces, Google Sans Flex typography,
  Material Symbols Rounded, expressive shape morphing, and Google Workspace layout shells).
  Use whenever the user asks to design, build, restyle, or prototype the frontend of any
  web app (HTML/CSS/JS, React 19, Next.js, Vue, Svelte, Angular, Tailwind v4) with a
  modern Google-style liquid glass aesthetic, Material 3 Expressive glass UI, or this
  design system.
---

# Google Liquid Glass — Frontend Design Skill

A framework-agnostic frontend design system combining **true optical WebGL2 Liquid Glass** and **full fluid spring physics** with **Google's Material 3 Expressive** identity.

> **Core Aesthetic Thesis:** *Tonal surfaces structure the workspace; true optical Liquid Glass elevates interactive controls, travelling lenses, and floating overlays.* Warm, physical, responsive, and WCAG AA legible — real Snell refraction at the rim, razor-sharp typography in the center, zero glass-on-glass noise, and zero idle GPU burn.

> **Golden Workflow Rule — Install or Copy Verbatim:** **NEVER** re-implement GLSL shaders, SVG displacement filters, spring solvers, ARIA focus traps, or glass CSS from prose. Always install the shadcn registry items (React 19 + Tailwind v4) or copy `resources/` verbatim (Vanilla / Vue / Svelte / Angular) and compose the shipped 22-verb components.

---

## 1. Five Non-Negotiable Design Rules

1. **Tonal Hierarchy First, Glass Second.**
   Build structural architecture (viewport canvas, navigation rails, sidebars, inspectors, workspace content sheets, dense data tables, and forms) with **Material 3 Tonal Surface Containers** (`surface` → `surface-container-lowest`…`highest`). Reserve optical glass strictly for **interactive controls**, **floating navigation bars/docks**, **search pills**, **hero cards over rich color/media**, and **transient overlays** (selects, menus, popovers, dialogs, toasts). **Never** apply glass to structural sidebars/panes, and **never** nest glass inside glass (`glass-on-glass`).
2. **True Optical Liquid Glass with Tiered Degradation (`0%` Idle GPU).**
   Use the shared zero-dependency optical engine (`1` shared fixed overlay `<canvas>` + `1` WebGL2 context across the entire document, sleeping immediately to `0%` idle GPU / `0` idle RAF when settled). Let the runtime degrade automatically across browsers and accessibility modes:
   - **Tier 1 (`webgl2`):** Single-pass GLSL ES 3.00 SDF lens shader with Snell refraction of the live DOM backdrop snapshot, rim-only chromatic dispersion, Fresnel grazing speculars + pointer light, ambient neighbor color mirroring, SDF smooth-min (`smin`) liquid droplet/neck morphing, and automatic `data-glg-tone="light|dark"` ink switching.
   - **Tier 2 (`svg`):** Dynamic per-element RGBA SDF bevel displacement PNG for Chromium (`backdrop-filter: url(#...)`), explicitly guarded away from Safari/Firefox so `blur() saturate()` never drops.
   - **Tier 3 (`css`):** Calibrated `backdrop-filter: blur() saturate()` + layered specular rims and ambient rim borders.
   - **Solid (`solid`):** Automatic M3 tonal container fallback under `prefers-reduced-transparency: reduce`.
   Keep chromatic dispersion strictly on the optical bevel rim (flat `#808080` / zero-aberration center) so UI text remains razor-sharp and always clears **WCAG AA `≥ 4.5:1`** in Light, Dark, and all Dynamic Color themes. Stage clear glass over rich color, imagery, or `[data-glg-backdrop]` artwork; over flat tonal panels use **Tinted Glass** or **Filled Tonal** controls.
3. **Google Typography & Icon Discipline.**
   Use **Google Sans Flex** (6-axis variable font; fallback `'Google Sans', 'Plus Jakarta Sans', 'Inter', 'Roboto', system-ui, sans-serif`) paired with **JetBrains Mono** / **Roboto Mono** and `font-variant-numeric: tabular-nums` for metrics, counters, sliders, and reels. Use `font-weight: 500` (Medium) for buttons, tabs, and UI labels (never heavy 600 everywhere), `GRAD -15` in dark mode to counter halation, **sentence case** on all buttons, headings, and dialogs, and **Material Symbols Rounded** transitioning cleanly from `FILL 0` (resting) to `FILL 1` (active/selected).
4. **Fluid Physics by Default + Expressive Shape Morphing.**
   Ship **full fluid physics by default** (`preset: 'fluid'`): real damped harmonic springs, tactile hover swell wobble, rubber-band pointer pull/stretch, press bloom + M3 pill-to-squircle (`9999px → 12px`) corner morphing, and intentional **`< 6px` neighbor cohesion melting** (`[data-glg-cohesion]` / `linkGlassPair`) for coupled controls like `GlassCounter`, `GlassActionPill` droplets, and cohesion sandboxes. Enforce **`≥ 8px` gaps** (`--glg-gap-controls`) between unrelated standalone glass buttons so independent controls never fuse accidentally. Provide opt-in calm presets (`setMotionPreset('calibrated' | 'quick')`) when denser productivity workflows call for restraint. Strictly split **Dual-Family Springs**: underdamped **Spatial Springs** for geometry/position/scale/shape, and critically damped **Effects Springs** (`ζ = 1.0`, zero overshoot) for color, opacity, elevation, and state layers. Motion automatically snaps cleanly under `prefers-reduced-motion: reduce`.
5. **Unified State Layers, Shared A11y & M3 Dialog Ergonomics.**
   Pair Material 3 semantic state layers (`hover 8%`, `focus 10%`, `pressed 10%`, `dragged 16%`) with pointer-origin **Refractive Glass Ripples** and a `2px` primary `:focus-visible` ring (`outline-offset: 2px`). Use our shared zero-dependency `a11y.js` core (focus trap, roving tabindex, Escape/outside dismiss, ARIA live announcer) across both Vanilla and React 19 — no Radix or Base UI required. In dialogs (`GlassDialog`), align actions **trailing-right** with `Cancel` to the left of the explicit sentence-case verb (`Delete draft`, `Archive workspace`) and semantic `--md-sys-color-error` fill for destructive confirmations — never Apple-style centered stacked `Yes/No` alerts.

---

## 2. Quick-Start Workflow (Install / Copy Verbatim)

Choose the path matching the target project's stack. **Do not rewrite engine or component internals from scratch.**

### Path A — React 19 + Tailwind v4 (shadcn Registry — Recommended)

Install verbatim from the hosted shadcn-compatible registry (`https://kiarashahmadi.github.io/kas-design/r/`):

```bash
# Install the entire optical engine, tokens, provider, and all 22-verb components:
npx shadcn@latest add https://kiarashahmadi.github.io/kas-design/r/all.json

# Or install only the optical core + provider + GlassSurface, then add specific verbs:
npx shadcn@latest add https://kiarashahmadi.github.io/kas-design/r/core.json
npx shadcn@latest add https://kiarashahmadi.github.io/kas-design/r/glass-button.json
npx shadcn@latest add https://kiarashahmadi.github.io/kas-design/r/glass-tabs.json
npx shadcn@latest add https://kiarashahmadi.github.io/kas-design/r/glass-dialog.json
```

*(Bundle slugs: `all`, `core`, `tokens`, `actions`, `inputs`, `overlays`. Offline or local repo? Copy `registry/react/google-liquid-glass/` alongside `skills/google-liquid-glass/resources/{core,components,tokens.css,glass-refraction.svg}` verbatim.)*

Wrap the app root in `<GlassProvider>` (configured with `preset="fluid"`, `tier="auto"`, optional `seedColor` from `GOOGLE_SEED_PRESETS`, and `theme`):

```tsx
import { GlassProvider, GlassButton, GlassTabs, GlassToaster } from '@/components/google-liquid-glass';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <GlassProvider preset="fluid" tier="auto" seedColor="#0B57D0">
      {children}
      <GlassToaster position="bottom-start" />
    </GlassProvider>
  );
}
```

### Path B — Vanilla HTML / Vue / Svelte / Angular (Copy Verbatim)

1. Load **Google Sans Flex**, **JetBrains Mono**, and **Material Symbols Rounded** in `<head>` (exact `<link>` in [references/design-tokens.md](./references/design-tokens.md#4-typography--icons)).
2. Copy the `resources/` files verbatim into your project:
   - `resources/tokens.css`
   - `resources/glass-refraction.svg` *(optional static Tier 2 SVG fallback)*
   - `resources/core/*` (`webgl-engine.js`, `backdrop-snapshot.js`, `svg-sdf-fallback.js`, `physics.js`, `dynamic-color.js`, `a11y.js`, `index.js`)
   - `resources/components/*` (`components.css`, `actions.{css,js}`, `inputs.{css,js}`, `overlays.{css,js}`, `index.js`)
3. Link `resources/components/components.css` (which imports `tokens.css` + all 3 component stylesheets) and initialize once on mount (`DOMContentLoaded`, Vue `onMounted`, Svelte `onMount`, Angular `afterNextRender`):

```js
import { initGoogleLiquidGlass, GOOGLE_SEED_PRESETS } from './resources/core/index.js';
import { initAllComponents } from './resources/components/index.js';

const cleanupEngine = initGoogleLiquidGlass(document, {
  tier: 'auto',           // 'auto' | 'webgl2' | 'svg' | 'css'
  preset: 'fluid',        // 'fluid' (default) | 'calibrated' | 'quick'
  seed: GOOGLE_SEED_PRESETS.googleBlue,
});
const cleanupComponents = initAllComponents(document);

// On SPA unmount:
// cleanupComponents();
// cleanupEngine();
```

### Step 2 — Architect the Screen Shell

Read [references/layout-patterns.md](./references/layout-patterns.md) before laying out multi-panel screens:
- Use the **Google Workspace Adaptive Shell**: `80px` desktop Navigation Rail (collapsible to `256px` drawer; Floating Glass Bottom Pill Dock below `768px`), `64px` sticky glass Top App Bar with centered `56px` `GlassSearch`, and `24px` rounded `surface-container-lowest` content panes floating on a `surface-container-low` canvas.
- **Avoid WebGL2 stacking traps:** Never put `isolation: isolate`, `z-index: 0`, `transform`, or `opacity < 1` on ancestor layout wrappers containing glass controls—doing so traps child text underneath the root `z-index: 1` WebGL2 canvas.
- Enforce **one uniform height per control row** (`32px sm`, `40px md`, `48px lg`, `56px xl`), **`≥ 8px` gaps** between standalone buttons, and **`< 6px` gaps** strictly inside intentional `[data-glg-cohesion]` coupled groups.

---

## 3. Complete 22-Verb Decision Matrix (Zero Overlap)

Every interaction maps 1:1 to `COMPONENT_VERBS` in [resources/components/index.js](./resources/components/index.js). Read [references/components.md](./references/components.md) for exact Vanilla ES, declarative `data-glg-component`, and React 19 snippets, ARIA contracts, and UX copy rules.

| # | Verb | User Need | Vanilla / React Component(s) | shadcn Slug | Material Role |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | **Press** | Single action or CTA link across 5 emphasis tiers + destructive | `GlassButton` | `glass-button` | Clear / Tinted Optical Glass or M3 Tonal |
| 2 | **Create** | Primary screen creation action (`56px` squircle or Extended FAB) | `GlassFAB` | `glass-fab` | Tinted Primary Container Glass |
| 3 | **Commit** | Single hero async commit (`Deploy → Deploying… → Deployed`) with SDF droplet merge | `GlassActionPill` | `glass-action-pill` | Filled Tinted Glass (SDF Droplet Merge, max 1/screen) |
| 4 | **Share** | 2–5 closely related toolbar, segmented, or split actions | `GlassButtonGroup` | `glass-button-group` | Unified Connected Glass / Tonal Track |
| 5 | **Travel** | Switch 2–5 views or timeframes in place with a refractive gliding lens | `GlassTabs`, `GlassLens` | `glass-tabs` | Tonal Track + Clear Refractive Travelling Lens |
| 6 | **Tag** | Short sentence-case status badge, filter chip, or numeric pill | `GlassBadge` | `glass-badge` | Tonal Container / Clear Glass Chip |
| 7 | **Confirm** | High-stakes drag-to-confirm action with magnifying lens thumb | `GlassSlideToConfirm` | `glass-slide-to-confirm` | Tonal Track + Magnifying Glass Lens Thumb |
| 8 | **Hold** | Media/KPI widget over rich backdrop vs. structured workspace data card | `GlassCard`, `TonalCard` | `glass-card` | Frosted Card Glass (Media) or M3 Surface Container (Data) |
| 9 | **Flip** | Immediate binary toggle with stretchable clear glass lens knob | `GlassSwitch` | `glass-switch` | Tonal Track + Magnifying Refractive Lens Knob |
| 10 | **Tick** | Checked, unchecked, and indeterminate multi-select option | `GlassCheckbox` | `glass-checkbox` | Morphing Tonal Border + Refractive Press Bloom |
| 11 | **Slide** | Continuous range adjustment or stepped `< 6px` cohesive numeric count | `GlassSlider`, `GlassCounter` | `glass-slider`, `glass-counter` | Tonal Track + Magnifying Lens Thumb / Cohesion Stepper |
| 12 | **Type** | Form text entry with visible label, budding clear droplet, & error shake | `GlassInput` | `glass-input` | M3 Outlined / Filled Tonal Well + Budding Clear Droplet |
| 13 | **Search** | `56px` global Google search pill with budding scope droplets & results | `GlassSearch` | `glass-search` | Elevated Frosted Glass Pill + Budding Droplet Layer |
| 14 | **Roll** | Momentum scroll-wheel date/time/option picker with tabular numerals | `GlassDateReel` | `glass-date-reel` | Tonal Drum + Central Magnifying Clear Glass Lens Bar |
| 15 | **Choose** | Pick 1 option from a list (5+ items) with SDF liquid neck stretch | `GlassSelect`, `GlassPopup` | `glass-select`, `glass-popup` | High-Frost Overlay Glass + SDF Liquid Neck Stretch |
| 16 | **Command** | Anchored command dropdown, right-click context menu, or submenu | `GlassDropdownMenu`, `GlassMenu`, `GlassPopup` | `glass-dropdown-menu`, `glass-menu`, `glass-popup` | High-Frost Overlay Glass |
| 17 | **Unfold** | Contextual floating panel for rich controls, details, or mini-forms | `GlassPopover`, `GlassPopup` | `glass-popover`, `glass-popup` | High-Frost Overlay Glass |
| 18 | **Rise** | Focused modal decision or short form (`28px` radius + scrim) | `GlassDialog` | `glass-dialog` | High-Frost Overlay Glass (`28px`) + Scrim |
| 19 | **Expand** | Progressive disclosure list whose active tile parts into elevated glass | `GlassAccordion` | `glass-accordion` | M3 Tonal Cards → Parted Elevated Frosted Glass |
| 20 | **Arrive** | Stacking notification queue with hover fan-out, `Undo`, & subtle page-lean | `GlassToaster` | `glass-toaster` | Inverse / Frosted Glass Stack + Subtle Page-Lean |
| 21 | **Browse** | Spring-snapping horizontal card carousel with swipe momentum & glass nav | `GlassCarousel` | `glass-carousel` | Tonal / Media Slides + Clear Optical Glass Nav Controls |
| 22 | **Sweep** | 4-color Google Blue/Red/Yellow/Green optical veil route/theme transition | `sweepPage` | `sweep-page` | 4-Color Google Translucent Optical Glass Veil |

*(Shared React 19 utilities bundled with `core`: `GlassProvider`, `GlassSurface`, `GlassCohesionGroup`, `useGlassEngine`, `useDynamicColor`, `useOpticalTier`, `useMotionPreset`, `useOpticalConfig`, and `useToast` with `glass-toaster`.)*

---

## 4. Before You Finish — Verification Audit

Inspect every generated screen and codebase change against this strict checklist before delivering. When working inside this repository, always run `node scripts/verify-skill.mjs` to enforce automated sync, syntax, and WCAG AA checks.

| Mistake to Catch | Required Fix | Why |
| :--- | :--- | :--- |
| Glass applied to sidebars, page backgrounds, data tables, or nested inside another glass card | Replace structural chrome with `surface-container-low` / `surface-container-lowest`; remove nested glass (`glass-on-glass`) | Tonal surfaces carry hierarchy; glass-on-glass creates murky double-blur and visual fatigue |
| Hand-written ad-hoc GLSL shaders, copy-pasted CSS glass hacks, or custom spring/focus code | Install verbatim via `npx shadcn@latest add https://kiarashahmadi.github.io/kas-design/r/<slug>.json` or copy `resources/{core,components}` | Preserves 1-context WebGL2 UBO batching, Safari/Firefox SVG guards, `0%` idle GPU, and shared ARIA contracts |
| `isolation: isolate`, `z-index: 0`, `transform`, or `opacity < 1` on parent wrappers around Tier 1 WebGL2 glass controls | Remove stacking-context traps from ancestor layout shells; keep root canvas at `z: 1` (`--glg-canvas-z`) and lifted glass text at `z: 2` (`--glg-surface-z`) | Trapped ancestors paint *underneath* the fixed `z-index: 1` WebGL2 canvas, washing out button labels and icons |
| Continuous idle `requestAnimationFrame` loop in app or demo code | Rely on `core/webgl-engine.js` & `core/physics.js` on-demand scheduling; verify `getEngineStats().rafActive === false` at rest | Maintains the strict `0%` idle GPU / `0` idle RAF battery and performance budget |
| Chromatic dispersion blurring center UI text or text failing WCAG AA `≥ 4.5:1` contrast | Keep dispersion rim-only (`dispersion <= 0.6`), honor adaptive `data-glg-tone="light|dark"`, and verify Dynamic Color seeds via `generateM3Palette` / `contrastRatio` | Optical beauty must never compromise WCAG AA legibility |
| Clear glass placed over a flat white or plain grey panel | Stage vivid `[data-glg-backdrop]` color/imagery behind clear glass, or switch to `.glg-btn-filled` / `.glg-btn-tonal` / `TonalCard` | Clear glass over flat panels looks muddy and loses refracted depth |
| Accidental `< 6px` spacing between unrelated standalone buttons | Use `≥ 8px` (`--glg-gap-controls`) for standalone buttons; reserve `< 6px` exclusively for intentional `[data-glg-cohesion]` / `GlassCounter` coupled droplets | Prevents unintended SDF `smin` liquid fusion between unrelated actions |
| Underdamped spatial spring applied to color, opacity, state layers, or shadows | Split transitions: `--glg-spring-spatial-*` strictly for geometry/scale/shape; critically damped `--glg-spring-effects-*` (`ζ = 1.0`) for color/opacity/elevation | Color and opacity must never bounce or overshoot |
| Apple-style alert dialogs (centered stacked buttons, `Cancel` below, `Title Case`, `Yes/No`) | Use `GlassDialog`: trailing-right actions, `Cancel` left of sentence-case verb (`Delete draft`), semantic `error` fill for destructive confirmations | Preserves Google Material 3 UX writing and ergonomics |
| Missing dark mode, static icons, mixed row heights, or broken a11y fallbacks | Verify `[data-theme="dark"]`, Material Symbols `FILL 0 → 1`, uniform row height (`32/40/48/56px`), `2px` `:focus-visible` ring, `prefers-reduced-motion`, and `prefers-reduced-transparency` | Guarantees first-class polish across all user devices and accessibility preferences |
| Unverified repository edits or out-of-sync registry/docs | Run `node scripts/build-artifacts.mjs` (if registry/docs changed) and verify `node scripts/verify-skill.mjs` exits `0` | Prevents silent drift across Vanilla, React 19, shadcn JSON items, `llms.txt`, and showcase |

---

## 5. Reference & Resource Map

- **Tokens, Dynamic Color, Optical Tiers & Spring Presets:** [references/design-tokens.md](./references/design-tokens.md)
- **22-Verb Component Cookbook (Vanilla + React 19 + shadcn):** [references/components.md](./references/components.md)
- **Google Workspace Shell, WebGL2 Stacking & Cohesion Layout Rules:** [references/layout-patterns.md](./references/layout-patterns.md)
- **Drop-In Foundation & 22-Verb Stylesheets:** [resources/tokens.css](./resources/tokens.css), [resources/components/components.css](./resources/components/components.css)
- **Tiered Optical & Fluid Physics Core:** [resources/core/index.js](./resources/core/index.js) *(backwards-compat shim: [resources/glass-motion.js](./resources/glass-motion.js))*
- **Complete 22-Verb Vanilla Component Barrel:** [resources/components/index.js](./resources/components/index.js)
- **Static Tier 2 SDF Rim Refraction Filters:** [resources/glass-refraction.svg](./resources/glass-refraction.svg)
- **Zero-Build Interactive Showcase:** [examples/showcase.html](./examples/showcase.html)
- **React 19 + Tailwind v4 Source & shadcn Registry:** `registry/react/google-liquid-glass/`, `registry/registry.json`, `registry/r/*.json`
- **Build & Automated Verification:** `node scripts/build-artifacts.mjs`, `node scripts/verify-skill.mjs`
