---
name: google-liquid-glass
description: >-
  Builds web interfaces with Google Liquid Glass: real optical glass (WebGL2 Snell refraction, rim
  dispersion, liquid merging) and spring physics, in Google's Material 3 Expressive style, with 22
  ready-made interaction patterns. Works the same in any language or framework that renders to a
  browser or webview (plain HTML, any JavaScript framework, any server-side language, WebAssembly)
  and never favors one. Use whenever the user asks to design, build, restyle, or prototype a web
  frontend with a liquid glass look, Material 3 Expressive glass UI, or this design system.
---

# Google Liquid Glass

Real optical glass and fluid spring physics with Google's Material 3 Expressive identity, for any web stack.

> **Core idea:** Tonal surfaces structure the workspace; optical glass lifts the few things people touch. Warm, physical, readable, and at rest when nobody is touching it.

Two rules outrank everything below:

1. **The stack is your decision.** This skill has no default, preferred, or recommended language or framework. The glass is identical in all of them.
2. **The glass is not negotiable.** Every result uses the shipped engine, unmodified, and passes the quality audit. A CSS blur that resembles glass is a failed result, however quick it was.

---

## 1. Choose the stack

**Existing project:** use its language, framework, and conventions. Do not add or migrate to another one.

**New project:** if the user named a stack, use it. Otherwise choose from the product's needs, before thinking about glass:

- What does it do: mostly content, a form or two, a highly interactive tool, offline use, a desktop shell?
- Where do its data and logic live, and which language suits that work?
- How will it be deployed, and who will maintain it?
- What is the least machinery that serves those answers well? A single HTML file and a full application framework are both legitimate.

State your choice and the reason in one or two sentences. Reasons that do not count: the order of examples in these docs, the existence of an adapter, or habit.

The only limit is that the interface must render in a browser or webview. For native toolkits such as SwiftUI, Jetpack Compose, or Flutter's canvas, tell the user this skill does not apply.

---

## 2. Build it

1. **Read [references/glass-quality.md](./references/glass-quality.md)** for the quality bar, backdrop recipes, and banned shortcuts.
2. **Install the engine** by copying `resources/` unmodified into a folder the project serves or bundles.
3. **Load the stylesheet and start it once,** in the browser, after the first render:

```html
<link rel="stylesheet" href="/google-liquid-glass/components/components.css" />
<script type="module">
  import { mountGlass } from '/google-liquid-glass/components/index.js';
  mountGlass();
</script>
```

4. **Write HTML.** An element with `data-glg-component` becomes that component, including elements rendered later by a framework, a router, or a server. Markup is in [references/components.md](./references/components.md).

[references/stack-integration.md](./references/stack-integration.md) shows where these lines go in each stack, plus events, state, and hydration. Load the fonts from [references/design-tokens.md](./references/design-tokens.md#4-typography--icons).

**Never** write your own shaders, displacement filters, `backdrop-filter`, springs, or focus traps, and never edit the copied engine. Customize through tokens, `seed`, `preset`, and component options.

### Lay out the screen

Read [references/layout-patterns.md](./references/layout-patterns.md) before laying out multi-panel screens:
- Use the **Google Workspace Adaptive Shell**: `80px` desktop Navigation Rail (collapsible to `256px` drawer; Floating Glass Bottom Pill Dock below `768px`), `64px` sticky glass Top App Bar with centered `56px` `GlassSearch`, and `24px` rounded `surface-container-lowest` content panes floating on a `surface-container-low` canvas.
- **Avoid stacking traps:** Never put `isolation: isolate`, `z-index: 0`, `transform`, `filter`, or `opacity < 1` on wrappers around glass. The engine keeps the label readable by falling back to a simpler per-element lens there, and the audit fails it.
- Enforce **one uniform height per control row** (`32px sm`, `40px md`, `48px lg`, `56px xl`), **`≥ 8px` gaps** between standalone buttons, and **`< 6px` gaps** strictly inside intentional `[data-glg-cohesion]` coupled groups.

---

## 3. Five design rules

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
   Ship **full fluid physics by default** (`preset: 'fluid'`): real damped harmonic springs, tactile hover swell wobble, rubber-band pointer pull/stretch, press bloom + M3 pill-to-squircle (`9999px → 12px`) corner morphing, and intentional **`< 6px` neighbor cohesion melting** (`[data-glg-cohesion]` / `linkGlassPair`) for coupled controls like `GlassCounter`, `GlassActionPill` droplets, and cohesion sandboxes. Enforce **`≥ 8px` gaps** (`--glg-gap-controls`) between unrelated standalone glass buttons so independent controls never fuse accidentally. Use the calmer `'calibrated'` preset when dense productivity workflows call for restraint; `'quick'` removes most of the physics and fails the audit. Strictly split **Dual-Family Springs**: underdamped **Spatial Springs** for geometry/position/scale/shape, and critically damped **Effects Springs** (`ζ = 1.0`, zero overshoot) for color, opacity, elevation, and state layers. Motion automatically snaps cleanly under `prefers-reduced-motion: reduce`.
5. **Unified State Layers, Shared A11y & M3 Dialog Ergonomics.**
   Pair Material 3 semantic state layers (`hover 8%`, `focus 10%`, `pressed 10%`, `dragged 16%`) with pointer-origin **Refractive Glass Ripples** and a `2px` primary `:focus-visible` ring (`outline-offset: 2px`). Use our shared zero-dependency `a11y.js` core (focus trap, roving tabindex, Escape/outside dismiss, ARIA live announcer) in every stack — no third-party UI library required. In dialogs (`GlassDialog`), align actions **trailing-right** with `Cancel` to the left of the explicit sentence-case verb (`Delete draft`, `Archive workspace`) and semantic `--md-sys-color-error` fill for destructive confirmations — never Apple-style centered stacked `Yes/No` alerts.

---

## 4. The 22 verbs

Each interaction has one component. Set the attribute value on the host element, or call `ComponentName.mount(el, options)`.

| # | Verb | User Need | Component(s) | `data-glg-component` | Material Role |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | **Press** | Single action or CTA link across 5 emphasis tiers + destructive | `GlassButton` | `button` | Clear / Tinted Optical Glass or M3 Tonal |
| 2 | **Create** | Primary screen creation action (`56px` squircle or Extended FAB) | `GlassFAB` | `fab` | Tinted Primary Container Glass |
| 3 | **Commit** | Single hero async commit (`Deploy → Deploying… → Deployed`) with SDF droplet merge | `GlassActionPill` | `action-pill` | Filled Tinted Glass (SDF Droplet Merge, max 1/screen) |
| 4 | **Share** | 2–5 closely related toolbar, segmented, or split actions | `GlassButtonGroup` | `button-group` | Unified Connected Glass / Tonal Track |
| 5 | **Travel** | Switch 2–5 views or timeframes in place with a refractive gliding lens | `GlassTabs`, `GlassLens` | `tabs`, `lens` | Tonal Track + Clear Refractive Travelling Lens |
| 6 | **Tag** | Short sentence-case status badge, filter chip, or numeric pill | `GlassBadge` | `badge` | Tonal Container / Clear Glass Chip |
| 7 | **Confirm** | High-stakes drag-to-confirm action with magnifying lens thumb | `GlassSlideToConfirm` | `slide-to-confirm` | Tonal Track + Magnifying Glass Lens Thumb |
| 8 | **Hold** | Media/KPI widget over rich backdrop vs. structured workspace data card | `GlassCard`, `TonalCard` | `card`, `tonal-card` | Frosted Card Glass (Media) or M3 Surface Container (Data) |
| 9 | **Flip** | Immediate binary toggle with stretchable clear glass lens knob | `GlassSwitch` | `switch` | Tonal Track + Magnifying Refractive Lens Knob |
| 10 | **Tick** | Checked, unchecked, and indeterminate multi-select option | `GlassCheckbox` | `checkbox` | Morphing Tonal Border + Refractive Press Bloom |
| 11 | **Slide** | Continuous range adjustment or stepped `< 6px` cohesive numeric count | `GlassSlider`, `GlassCounter` | `slider`, `counter` | Tonal Track + Magnifying Lens Thumb / Cohesion Stepper |
| 12 | **Type** | Form text entry with visible label, budding clear droplet, & error shake | `GlassInput` | `input` | M3 Outlined / Filled Tonal Well + Budding Clear Droplet |
| 13 | **Search** | `56px` global Google search pill with budding scope droplets & results | `GlassSearch` | `search` | Elevated Frosted Glass Pill + Budding Droplet Layer |
| 14 | **Roll** | Momentum scroll-wheel date/time/option picker with tabular numerals | `GlassDateReel` | `date-reel` | Tonal Drum + Central Magnifying Clear Glass Lens Bar |
| 15 | **Choose** | Pick 1 option from a list (5+ items) with SDF liquid neck stretch | `GlassSelect`, `GlassPopup` | `select` | High-Frost Overlay Glass + SDF Liquid Neck Stretch |
| 16 | **Command** | Anchored command dropdown, right-click context menu, or submenu | `GlassDropdownMenu`, `GlassMenu`, `GlassPopup` | `dropdown-menu`, `menu` | High-Frost Overlay Glass |
| 17 | **Unfold** | Contextual floating panel for rich controls, details, or mini-forms | `GlassPopover`, `GlassPopup` | `popover` | High-Frost Overlay Glass |
| 18 | **Rise** | Focused modal decision or short form (`28px` radius + scrim) | `GlassDialog` | `dialog` | High-Frost Overlay Glass (`28px`) + Scrim |
| 19 | **Expand** | Progressive disclosure list whose active tile parts into elevated glass | `GlassAccordion` | `accordion` | M3 Tonal Cards → Parted Elevated Frosted Glass |
| 20 | **Arrive** | Stacking notification queue with hover fan-out, `Undo`, & subtle page-lean | `GlassToaster` | `toaster` | Inverse / Frosted Glass Stack + Subtle Page-Lean |
| 21 | **Browse** | Spring-snapping horizontal card carousel with swipe momentum & glass nav | `GlassCarousel` | `carousel` | Tonal / Media Slides + Clear Optical Glass Nav Controls |
| 22 | **Sweep** | 4-color Google Blue/Red/Yellow/Green optical veil route/theme transition | `sweepPage` | call `sweepPage()` | 4-Color Google Translucent Optical Glass Veil |

---

## 5. Finish line

Do not report the work as done until this passes against the running app:

```bash
node "<skill-dir>/scripts/audit-glass.mjs" <project-dir> --url http://localhost:<port> [--url <another page>]
```

It opens the app in Chrome and measures it: engine present and unmodified, every surface drawn by the lens, something to refract, springs that respond and settle, readable text in light and dark, no idle GPU work, and a usable phone layout. The project can be in any language; the audit itself needs Node 18+ and a Chromium-based browser.

- **Exit 1:** fix the causes and run it again. Do not work around a check.
- **Exit 2:** it could not run. Tell the user, and say what you verified by hand instead.
- **Exit 0:** open the saved screenshots and go through the taste checklist in [references/glass-quality.md](./references/glass-quality.md#5-finish-line). Measurements cannot judge taste; you can.

Then tell the user which stack you chose and why, and what the audit reported.

---

## 6. Reference map

- [references/glass-quality.md](./references/glass-quality.md): quality bar, backdrop recipes, shortcuts, finish line
- [references/stack-integration.md](./references/stack-integration.md): setup, events, and state in any stack
- [references/components.md](./references/components.md): markup, options, and accessibility for every component
- [references/layout-patterns.md](./references/layout-patterns.md): app shell, stacking, spacing
- [references/design-tokens.md](./references/design-tokens.md): color, type, shape, optics, springs
- [examples/showcase.html](./examples/showcase.html): every component, live
- Optional typed wrappers for React projects: [stack-integration.md, section 4](./references/stack-integration.md#4-optional-the-react-adapter), from `https://raw.githubusercontent.com/KiarashAhmadi/kas-design/main/registry/r/`

**Working on this skill's own repository?** Run `node scripts/build-artifacts.mjs`, then `node scripts/verify-skill.mjs`.
