# Layout & Screen Architecture — Google Liquid Glass

How to compose complete web apps (dashboards, productivity tools, AI workspaces, SaaS consoles, and marketing pages) that feel unmistakably **Google** while showcasing **calibrated Liquid Glass** depth.

---

## 1. The Material Restraint Matrix

Never guess where glass goes. Follow this strict boundary:

| Element | Material | Token / Class | Why |
| :--- | :--- | :--- | :--- |
| Page background / viewport canvas | **Plain Tonal Surface** | `--md-sys-color-surface` (`#F8FAFD` / `#0E1218`) | Quiet, cool-tinted Google airiness |
| Sidebar / Navigation Rail / Inspector | **Plain Tonal Surface** | `--md-sys-color-surface-container-low` | Grounded workspace structure; zero visual fatigue |
| Primary content pane / Workspace sheet | **Plain Tonal Surface** | `--md-sys-color-surface-container-lowest` (`rounded-[24px]`) | Signature Google Workspace rounded white/deep-slate sheet |
| Data cards, tables, form sections | **Plain Tonal Surface** | `surface-container-lowest` or `surface-container` | Crisp legibility for high-density reading |
| Top App Bar (sticky over scrolling content) | **Floating Glass Bar** | `.glg-glass-bar` | Subtle translucency reveals scroll depth behind the header |
| Mobile Floating Navigation Dock | **Floating Glass Bar** | `.glg-glass-bar` (`rounded-full`) | Tactile floating glass pill anchored over content |
| Global Search Pill | **Elevated Frosted Glass** | `.glg-search` (`56px` pill) | Iconic Google focal anchor |
| Hero Buttons & Controls over imagery/gradients | **Clear Optical Glass** | `.glg-btn-glass` (`data-glg-specular`) | Lets rich backdrop bend and glow through the control |
| Primary CTA & FAB | **Tinted Semantic Glass** | `.glg-btn-filled` / `.glg-fab` | High-contrast Google Blue / Primary Container glass |
| Travelling Tabs Indicator | **Clear Refractive Lens** | `.glg-tabs` + `.glg-tabs-lens` | Signature Liquid Glass motion inside a tonal M3 track |
| Hero KPI / Media / Weather Widgets | **Frosted Card Glass** | `.glg-glass-card` (`28px` radius) | Only over gradients, imagery, maps, or canvas |
| Dialogs, Popovers, Menus, Search Results | **High-Frost Overlay Glass** | `.glg-glass-overlay` (`28px` / `16px`) | Clearly floats above the inert workspace |
| Snackbars / Toasts | **Inverse Frosted Glass** | `inverse-surface` at `90%` + `blur(18px)` | Unmistakable Google confirmation pill |

---

## 2. Signature Google Workspace Adaptive Shell

Replace cold border-rail frames and corner rivets with **rounded tonal panes** nested inside a `surface-container-low` workspace shell:

```
┌─────────────────────────────────────────────────────────────────────────┐
│ [≡] Brand   ╭────────────── 56px Glass Search Pill ──────────────╮  [☀][◎] │ ← 64px Sticky Glass Top Bar
├──────┬──────────────────────────────────────────────────────────┬───────┤
│ [+ ] │  ╭────────────────────────────────────────────────────╮  │       │
│  ─── │  │  Main Content Sheet (surface-container-lowest)     │  │ Side  │
│  [◉] │  │  border-radius: 24px; padding: 24px–32px           │  │ Panel │
│  Home│  │  • Page Headline + Travelling Glass Lens Tabs      │  │ (opt) │
│  [○] │  │  • Hero Glass Banner (if visual/AI) OR Tonal Grid  │  │       │
│  Docs│  │  • Dense Tables / Cards in clean tonal steps       │  │       │
│  [○] │  │                                                    │  │       │
│  Team│  ╰────────────────────────────────────────────────────╯  │       │
└──────┴──────────────────────────────────────────────────────────┴───────┘
  80px Nav Rail (expands to 256px Drawer)         Mobile → Floating Glass Bottom Pill Dock
```

### CSS Grid Blueprint (Desktop + Responsive)

```css
.app-shell {
  display: grid;
  height: 100dvh;
  grid-template-columns: 80px minmax(0, 1fr);
  grid-template-rows: 64px minmax(0, 1fr);
  background: var(--md-sys-color-surface-container-low);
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
  .app-shell {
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
    /* Apply .glg-glass-bar on mobile for floating glass dock */
  }
  .app-canvas {
    margin: 0;
    border-radius: 20px 20px 0 0;
    padding: 20px 16px 96px;
  }
}
```

### Navigation Rail Active Indicator (Signature M3)
- Resting nav item: `56px × 32px` indicator box (`transparent`), `on-surface-variant` icon (`FILL 0`), `12px` Label Medium text below.
- Active nav item (`aria-current="page"`): indicator pill fills with `--md-sys-color-secondary-container` (or `--md-sys-color-primary-container`), smoothly expanding horizontally via `--glg-spring-spatial-fast`, while icon shifts to `FILL 1` in `on-secondary-container`.

---

## 3. Spatial Grid & Row-Height Rhythm

Follow a strict `4px` / `8px` spacing grid and enforce **one uniform height per control row**:

| Row Density | Height | Matching Controls |
| :--- | :--- | :--- |
| **Compact** | `32px` | `.glg-btn-sm`, filter chips, compact icon actions |
| **Default Desktop** | `40px` | `.glg-btn`, `.glg-btn-group`, `.glg-tabs`, standard toolbars |
| **Touch / Prominent** | `48px` | `.glg-btn-lg`, spacious form fields, selects, primary dialog footers |
| **Hero / Search / FAB** | `56px` | `.glg-search`, `.glg-fab`, prominent landing CTAs |

### Spacing Scale
- **Within a control group:** `2px` (Connected Button Group) or `4px` (Tabs track).
- **Between standalone controls in a row:** `8px` (`--glg-gap-controls`) minimum.
- **Between distinct control groups:** `16px`–`24px` (always `≥ 2×` inner gap).
- **Inside cards and dialogs:** `20px`–`24px` padding; `16px` vertical gap between sections.
- **Between layout panels/cards:** `16px`–`20px` gutter.
- **Content max measure:** `68ch` for prose; `1280px`–`1440px` centered max-width for marketing/dashboard grids.

---

## 4. Good vs. Bad Composition Patterns

### Good Composition
- **Tonal contrast separates regions:** A `surface-container-lowest` (`#FFFFFF`) workspace pane rests effortlessly inside a `surface-container-low` (`#F3F6FC`) rail shell — no hard `1px` black borders required.
- **Clear glass earns its place:** A hero AI overview banner uses a rich soft Google-blue/indigo/teal radial mesh backdrop so the clear glass action buttons and floating metrics card visibly refract color behind them.
- **Uniform toolbar rhythm:** All buttons, tabs, and button groups in the header share `40px` height, separated cleanly with `8px` inside groups and `16px` between groups.
- **Edge-to-edge scrolling discipline:** Viewport shells use `height: 100dvh`, `minmax(0, 1fr)`, and `min-height: 0; overflow: auto` inside panes so panels reach the bottom cleanly without dead voids.

### Anti-Patterns to Avoid
- Wrapping the entire page, sidebar, or data tables in `backdrop-filter: blur(...)` ("glass soup").
- Nesting a glass card inside another glass card.
- Placing clear translucent white buttons over a plain white `#FFFFFF` page (they vanish into pale grey pills — use Filled Tonal or Filled Primary instead).
- Using empty `flex: 1` voids across a top bar when a centered Search Pill or contextual control belongs there.
- Mixing `32px`, `40px`, and `48px` controls on the same toolbar row.
- Relying on Apple-style hairline border boxes with decorative square rivets on every section.
