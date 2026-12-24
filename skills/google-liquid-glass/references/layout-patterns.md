# Layout & Screen Architecture — Google Liquid Glass

How to architect complete web applications (workspaces, analytics consoles, AI studios, SaaS dashboards, and landing pages) that look unmistakably **Google Material 3 Expressive** while showcasing **Tier 1 WebGL2 optical Liquid Glass** without stacking glitches or glass-on-glass fatigue.

---

## 1. The Material Restraint Matrix

Never guess where optical glass belongs. Maintain this strict boundary between **structural M3 tonal surfaces** and **elevated glass surfaces**:

| Element | Material | Token / Component | Why |
| :--- | :--- | :--- | :--- |
| Page background / viewport canvas | **Plain Tonal Surface** | `--md-sys-color-surface` (`#F8FAFD` / `#0E1218`) | Airy Google blue-tinted canvas |
| Sidebar / Navigation Rail / Inspector | **Plain Tonal Surface** | `--md-sys-color-surface-container-low` | Calm structural anchor; never glass |
| Primary content pane / Workspace sheet | **Plain Tonal Surface** | `--md-sys-color-surface-container-lowest` (`rounded-[24px]`) | Signature Google Workspace elevated sheet |
| Data cards, tables, forms, settings | **Plain Tonal Surface** | `TonalCard` (`surface-container-lowest` / `surface-container`) | Crisp high-density legibility; never glass |
| Sticky Top App Bar | **Floating Glass Bar** | `.glg-glass-bar` (`64px`) | Reveals scroll depth cleanly behind header |
| Mobile Floating Navigation Dock | **Floating Glass Bar** | `.glg-glass-bar` (`rounded-full`, `< 768px`) | Tactile floating glass pill anchored at bottom |
| Global Search Pill | **Elevated Frosted Glass** | `GlassSearch` (`56px` pill + budding droplets) | Iconic Google focal anchor |
| Hero Buttons & Controls over rich visuals | **Clear Optical Glass** | `GlassButton` (`variant="glass"`) over `[data-glg-backdrop]` | Real Snell refraction + rim dispersion + adaptive tone |
| Primary CTA, Hero Commit & FAB | **Tinted Semantic Glass** | `GlassButton` (`filled`), `GlassActionPill`, `GlassFAB` | High-contrast Google Blue / Primary Container glass |
| Travelling Tabs Indicator | **Clear Refractive Lens** | `GlassTabs` + `GlassLens` | Fluid spring-driven refractive lens inside a tonal track |
| Hero KPI / Media / AI Widgets | **Frosted Card Glass** | `GlassCard` (`28px` radius) | **Exclusively** over vivid gradients, photography, maps, or canvas |
| Selects, Menus, Popovers, Dialogs | **High-Frost Overlay Glass** | `GlassPopup`, `GlassSelect`, `GlassMenu`, `GlassPopover`, `GlassDialog` | Floats cleanly above the inert workspace (`z-index: 40+`) |
| Stacking Notifications | **Inverse Frosted Glass** | `GlassToaster` (`inverse-surface` + subtle page-lean) | Unmistakable Google confirmation queue |

---

## 2. Signature Google Workspace Adaptive Shell

Use rounded `24px` tonal sheets inside a `surface-container-low` shell (tag the outer shell with `data-glg-page-shell` to opt into `GlassToaster`'s ultra-subtle arrival page-lean):

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ [≡] Brand   ╭────────────── 56px GlassSearch Pill ───────────────╮ [☀][◎] │ ← 64px Sticky Glass Top Bar
├──────┬──────────────────────────────────────────────────────────┬───────┤
│ [+ ] │  ╭────────────────────────────────────────────────────╮  │       │
│  ─── │  │  Main Content Sheet (surface-container-lowest)     │  │ Side  │
│  [◉] │  │  border-radius: 24px; padding: 24px–32px           │  │ Panel │
│  Home│  │  • Page Headline + Travelling GlassTabs            │  │ (opt) │
│  [○] │  │  • Vivid [data-glg-backdrop] Stage + GlassCard     │  │       │
│  Docs│  │  • Dense Tables / TonalCard Grid in tonal steps    │  │       │
│  [○] │  │                                                    │  │       │
│  Team│  ╰────────────────────────────────────────────────────╯  │       │
└──────┴──────────────────────────────────────────────────────────┴───────┘
  80px Nav Rail (expands to 256px Drawer)         Mobile (<768px) → Floating Glass Bottom Dock
```

### CSS Grid Blueprint (Stacking-Context Safe for Tier 1 WebGL2)

```css
.app-shell {
  display: grid;
  height: 100dvh;
  grid-template-columns: 80px minmax(0, 1fr);
  grid-template-rows: 64px minmax(0, 1fr);
  background: var(--md-sys-color-surface-container-low);
  /* IMPORTANT: Do NOT set isolation: isolate or z-index: 0 here! */
}

.app-shell[data-rail-expanded='true'] {
  grid-template-columns: 256px minmax(0, 1fr);
}

.app-topbar {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0 20px;
}

.app-rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 12px 8px;
}

.app-canvas {
  min-height: 0;
  overflow: auto;
  margin: 0 16px 16px 0;
  padding: 28px 32px;
  border-radius: 24px;
  background: var(--md-sys-color-surface-container-lowest);
}

@media (max-width: 768px) {
  .app-shell,
  .app-shell[data-rail-expanded='true'] {
    grid-template-columns: minmax(0, 1fr);
  }
  .app-rail {
    position: fixed;
    left: 16px;
    right: 16px;
    bottom: 16px;
    z-index: 40;
    flex-direction: row;
    justify-content: space-around;
    height: 64px;
    border-radius: 9999px;
    /* Add .glg-glass-bar on mobile for Floating Glass Bottom Dock */
  }
  .app-canvas {
    margin: 0;
    border-radius: 20px 20px 0 0;
    padding: 20px 16px 96px;
  }
}
```

### Navigation Rail Active Indicator
- Resting nav item: `56px × 32px` indicator box (`transparent`), `on-surface-variant` icon (`FILL 0`), `12px` Label Medium text below.
- Active nav item (`aria-current="page"`): pill expands cleanly into `--md-sys-color-secondary-container` (or `--md-sys-color-primary-container`) via `--glg-spring-spatial-fast`, shifting the Material Symbol smoothly to `FILL 1`.

---

## 3. Tier 1 WebGL2 Stacking Rules (Preventing Stacking Traps)

Because Tier 1 WebGL2 renders all refracted lenses on **one shared fixed `<canvas data-glg-engine-canvas>`** in the root stacking context, understanding the 4-layer stack guarantees crisp DOM text above every lens:

| Layer | `z-index` | Elements |
| :--- | :--- | :--- |
| **Layer 0** | `auto` / `0` | Page background, `[data-glg-backdrop]` hero stages, tonal shell, `TonalCard`, body prose |
| **Layer 1** | `1` (`--glg-canvas-z`) | Shared fixed WebGL2 `<canvas data-glg-engine-canvas>` (`pointer-events: none`) |
| **Layer 2** | `2` (`--glg-surface-z`) | Registered glass controls & cards automatically lifted via `[data-glg-static-lift='true']` / `[data-glg-z-lift='true']` so subpixel text & icons paint **above** the WebGL2 glass |
| **Layer 3** | `40+` (`--glg-z-popup`, `--glg-z-dialog`, `--glg-z-toaster`, `--glg-z-sweep`) | High-frost overlays (`[data-glg-surface="overlay"]`, dialogs, menus, popovers, toasters, mobile dock, `sweepPage` veil) |

### The `isolation: isolate` Stacking Trap (Critical!)

If an ancestor container wrapping glass controls (such as `.app-shell`, `.hero-banner`, `.section`, or `.card-grid`) creates a root-level stacking context at `z-index: 0` via:
- `isolation: isolate;`
- `position: relative; z-index: 0;`
- `transform: translateZ(0);` (or any non-`none` `transform` / `filter` / `will-change: transform`)
- `opacity: 0.99;` (any `< 1`)

then the glass inside it is **trapped below the canvas**. To keep the label readable, the engine drops that element to a simpler per-element lens, sets `data-glg-fallback="trapped"`, and warns in the console. You lose rim refraction, liquid merging, and pointer light, so the quality audit fails it.

Glass that floats above other glass (a sticky bar or dock with a `z-index` above 2) also renders per element, because it has to refract the controls scrolling beneath it. That is expected and passes.

**Required Rules:**
1. Keep layout containers, hero stage wrappers, and section grids **stacking-context-free** (`z-index: auto`, no `isolation: isolate`, no gratuitous `transform`/`opacity`).
2. Mark floating overlays that must sit above `z-index: 2` controls with `data-glg-surface="overlay"` (handled automatically by `GlassPopup`, `GlassSelect`, `GlassDialog`, `GlassPopover`, `GlassMenu`, `GlassDropdownMenu`)—they retain high-frost CSS backdrop-filter above `z: 2` while WebGL2 still renders SDF liquid necks seamlessly.
3. Never nest a registered glass surface inside another registered glass surface (`glass-on-glass`). `initGoogleLiquidGlass()` and `mountGlass()` automatically skip nested glass descendants unless explicitly overridden, and `tokens.css` strips double `backdrop-filter`.

---

## 4. Spatial Grid, Row Heights & Cohesion vs. Standalone Spacing

Follow a strict `4px` / `8px` spatial rhythm and enforce **one uniform height per horizontal control row**:

| Row Density | Height | Token | Matching Controls |
| :--- | :--- | :--- | :--- |
| **Compact** | `32px` | `--glg-row-sm` | `.glg-btn-sm`, `GlassBadge` filter chips, compact icon actions |
| **Default Desktop** | `40px` | `--glg-row-md` | `GlassButton`, `GlassButtonGroup`, `GlassTabs`, standard toolbars |
| **Touch / Prominent** | `48px` | `--glg-row-lg` | `.glg-btn-lg`, `GlassInput`, `GlassSelect`, dialog footers |
| **Hero / Search / FAB** | `56px` | `--glg-row-xl` | `GlassSearch`, `GlassFAB`, prominent landing CTAs |

### `< 6px` Intentional Cohesion vs. `≥ 8px` Standalone Gaps

Because our optical engine supports real SDF smooth-min (`smin`) liquid melting between coupled glass neighbors:

- **`< 6px` Intentional Cohesion Zone (`2px–5px`):** Use **only** when neighboring glass droplets are semantically coupled inside a `[data-glg-cohesion]` container (`attachCohesionGroup` / `<GlassCohesionGroup>`), `GlassCounter` (`-` / `+` buttons), `GlassActionPill` (button + loading droplet), or a cohesion drag-to-melt sandbox. When two `[data-glg-cohesion-item]` surfaces come within `< 6px`, they link via `linkGlassPair`, form a refractive SDF liquid neck, and pull elastically.
- **`≥ 8px` Standalone Control Gap (`--glg-gap-controls: 8px`):** Mandatory minimum spacing between **independent** buttons and standalone glass controls so unrelated actions never fuse visually or physically.
- **Between distinct control groups:** `16px–24px` (`--glg-gap-group`, always `≥ 2×` inner gap).
- **Inside cards & dialogs:** `20px–24px` (`--glg-pad-pane`); `16px` vertical section spacing; `68ch` max prose measure; `1280px–1440px` centered dashboard/marketing max-width.

---

## 5. High-Contrast Backdrop Staging for Clear Glass

Clear optical glass (`.glg-glass-clear`, `.glg-btn-glass`, `GlassCard`) needs visual energy behind it so Snell refraction, rim chromatic dispersion, and ambient neighbor color mirroring read immediately:

1. **Tag rich visual stages with `data-glg-backdrop`:** The live DOM backdrop snapshotter (`backdrop-snapshot.js`) captures CSS backgrounds, `<img>`, `<canvas>`, `<video>`, `<svg>`, and text (excluding glass surfaces themselves) into the WebGL2 backdrop texture.
2. **Design Google-palette chromatic backdrops:** Blend expressive Google Blue (`#1A73E8`), Indigo (`#6555EB`), Teal (`#00897B`), Emerald (`#188038`), or warm Amber/Coral light washes with crisp geometric shapes or photography so bevel refraction visibly bends lines along the glass edge while the flat center stays calm and readable.
3. **Let adaptive tone protect contrast:** Do not hardcode white or black text on clear glass over dynamic imagery—leave `adaptiveTone: true` (default) so the engine updates `[data-glg-tone="light|dark"]` automatically for WCAG AA `≥ 4.5:1` contrast.
4. **Over flat tonal sheets:** Skip clear glass and reach for `GlassButton` (`variant="filled"` or `variant="tonal"`) and `TonalCard`.

---

## 6. Good vs. Bad Composition Patterns

### Good Composition
- **Tonal separation, optical accents:** A `surface-container-lowest` (`24px` radius) content pane sits cleanly inside a `surface-container-low` workspace shell while `GlassSearch`, `GlassTabs`, `GlassFAB`, and hero media `GlassCard`s supply physical refractive focal points.
- **Clean stacking tree:** Layout wrappers omit `isolation: isolate` and `z-index: 0`, so Tier 1 WebGL2 renders crisp subpixel text on Layer 2 above the Layer 1 refractive canvas.
- **Intentional spacing discipline:** Standalone toolbar buttons sit `≥ 8px` apart (never merging accidentally), while `GlassCounter` and `[data-glg-cohesion]` droplet groups sit `< 6px` apart to showcase genuine liquid SDF bridging.
- **Edge-to-edge scroll discipline:** Viewport shells use `height: 100dvh`, `minmax(0, 1fr)`, and `min-height: 0; overflow: auto` on scrollable panes.

### Anti-Patterns to Avoid
- Wrapping entire sidebars, workspace canvases, or data tables in glass ("glass soup") or nesting `GlassCard` inside `GlassCard`.
- Adding `isolation: isolate`, `z-index: 0`, or `transform: translateZ(0)` to parent wrappers around Tier 1 WebGL2 glass controls.
- Putting clear translucent glass buttons directly over a plain white `#FFFFFF` sheet with no `[data-glg-backdrop]` contrast.
- Placing unrelated buttons `< 6px` apart inside a cohesion container, causing accidental liquid melting.
- Running a continuous idle `requestAnimationFrame` loop in page code (defeating the engine's `0%` idle GPU sleep architecture).
- Mixing `32px`, `40px`, and `48px` controls on the same horizontal toolbar row.
