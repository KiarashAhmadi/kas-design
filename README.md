# kas-design

**Google Liquid Glass (`google-liquid-glass`)** — a framework-agnostic optical Liquid Glass design system, React 19 + Tailwind v4 shadcn registry, and reusable Google Antigravity skill pairing **true WebGL2 optical refraction & full fluid physics** with **Google Material 3 Expressive** identity.

> **Design thesis:** Tonal surfaces structure the workspace; true optical Liquid Glass elevates interactive controls, travelling lenses, and floating overlays — with `0%` idle GPU burn and guaranteed WCAG AA `≥ 4.5:1` contrast.

---

## Highlights

- **Tiered Optical Liquid Glass Engine (`0%` Idle GPU)** — Zero-dependency single-context **Tier 1 WebGL2 SDF lens shader** (Snell refraction of live DOM backdrops, rim-only chromatic dispersion keeping center UI text razor-sharp, Fresnel grazing speculars + pointer light, ambient neighbor color mirroring, SDF `smin` liquid droplet/neck morphing, adaptive light/dark text tone) that sleeps immediately to `0` idle RAFs when settled and degrades automatically: **WebGL2 → Tier 2 Dynamic Per-Element SDF SVG (Chromium) → Tier 3 Calibrated CSS → Solid M3 Tonal (`prefers-reduced-transparency`)**.
- **Full Fluid Physics by Default** — Damped harmonic springs with hover swell wobble, rubber-band pointer pull/stretch, `< 6px` intentional neighbor cohesion melting (`[data-glg-cohesion]`), press bloom + M3 pill-to-squircle morphing, and dual-family Spatial vs. critically damped (`ζ = 1.0`, zero overshoot) Effects springs — plus opt-in `calibrated` & `quick` presets and automatic `prefers-reduced-motion` support.
- **Material 3 Expressive + OKLCH Dynamic Color** — Cool Google Blue (`#0B57D0`) light and dark tonal containers plus a perceptual OKLCH seed generator (`GOOGLE_SEED_PRESETS`: `googleBlue`, `geminiViolet`, `emerald`, `amber`, `crimson`, `teal`) mathematically guaranteeing **WCAG AA `≥ 4.5:1`** contrast across every foreground/container pair.
- **Complete 22-Verb Component Kit (27 Symbols)** — Zero-dependency Vanilla ES modules + drop-in CSS covering every UI verb (`GlassButton`, `GlassFAB`, `GlassActionPill`, `GlassButtonGroup`, `GlassTabs`/`GlassLens`, `GlassBadge`, `GlassSlideToConfirm`, `GlassCard`/`TonalCard`, `GlassSwitch`, `GlassCheckbox`, `GlassSlider`/`GlassCounter`, `GlassInput`, `GlassSearch`, `GlassDateReel`, `GlassPopup`, `GlassSelect`, `GlassDropdownMenu`, `GlassPopover`, `GlassMenu`, `GlassDialog`, `GlassAccordion`, `GlassToaster`, `GlassCarousel`, and 4-color Google `sweepPage`).
- **React 19 + Tailwind v4 Layer & shadcn Registry** — Copy-paste React 19 components wrapping the shared core & zero-dependency `a11y.js` (no Radix, Base UI, or framer-motion), installable verbatim via `npx shadcn@latest add https://kiarashahmadi.github.io/kas-design/r/<item>.json`.
- **Agent-Ready Discovery & Zero-Build Showcase** — Ships `llms.txt` / `llms-full.txt`, a live zero-build showcase (`examples/showcase.html`) with cohesion drag-to-melt sandbox and real-time optics/tier/seed controls, and a zero-dependency automated verification suite (`scripts/verify-skill.mjs`).

---

## Repository Structure

```text
kas-design/
├── .agents/skills.json
├── README.md
├── llms.txt                                 # Concise LLM/agent discovery index & registry URLs
├── llms-full.txt                            # Complete generated agent compendium
├── registry/
│   ├── registry.json                        # Official shadcn registry manifest
│   ├── r/                                   # Hosted shadcn JSON items (bundles + 25 component slugs)
│   │   ├── all.json                         # Complete 22-verb kit + core + tokens
│   │   ├── core.json                        # Optical engine, GlassProvider, GlassSurface
│   │   ├── tokens.json                      # Tokens & stylesheets
│   │   ├── actions.json / inputs.json / overlays.json
│   │   └── glass-*.json / sweep-page.json   # 25 individual component registry items
│   └── react/google-liquid-glass/           # React 19 + Tailwind v4 component layer
│       ├── index.ts
│       ├── provider.tsx
│       ├── glass-surface.tsx
│       ├── actions.tsx
│       ├── inputs.tsx
│       └── overlays.tsx
├── scripts/
│   ├── build-artifacts.mjs                  # Zero-dep generator for registry/r/*.json & llms*.txt
│   └── verify-skill.mjs                     # Zero-dep syntax, sync, CSS, & WCAG AA verifier
└── skills/google-liquid-glass/
    ├── SKILL.md                             # Agent runbook, install-verbatim rules, 22-verb matrix & QA
    ├── references/
    │   ├── design-tokens.md                 # Google Blue, Dynamic Color, optical tiers & springs
    │   ├── components.md                    # Full 22-verb Vanilla + React 19 + shadcn cookbook
    │   └── layout-patterns.md               # Workspace shell, WebGL2 stacking & cohesion spacing
    ├── resources/
    │   ├── tokens.css                       # M3 tonal tokens, themes, springs & optical tier hooks
    │   ├── glass-motion.js                  # Backwards-compat shim re-exporting ./core/index.js
    │   ├── glass-refraction.svg             # Static Tier 2 SDF rim refraction filters
    │   ├── core/                            # Tiered WebGL2/SVG/CSS engine, snapshotter, physics, OKLCH, a11y
    │   │   ├── index.js
    │   │   ├── webgl-engine.js
    │   │   ├── backdrop-snapshot.js
    │   │   ├── svg-sdf-fallback.js
    │   │   ├── physics.js
    │   │   ├── dynamic-color.js
    │   │   └── a11y.js
    │   └── components/                      # Complete 22-verb Vanilla ES modules + stylesheets
    │       ├── index.js
    │       ├── components.css
    │       ├── actions.{css,js}
    │       ├── inputs.{css,js}
    │       └── overlays.{css,js}
    └── examples/
        ├── showcase.html                    # Zero-build interactive 22-verb showcase
        ├── showcase.css
        └── showcase.js
```

---

## Install & Use

### 1. React 19 + Tailwind v4 (shadcn CLI — Recommended)

Install the full kit or individual verbs verbatim from GitHub Pages:

```bash
# Install everything (optical core, tokens, provider, all 22 verbs)
npx shadcn@latest add https://kiarashahmadi.github.io/kas-design/r/all.json

# Or install only the core engine + specific verbs
npx shadcn@latest add https://kiarashahmadi.github.io/kas-design/r/core.json
npx shadcn@latest add https://kiarashahmadi.github.io/kas-design/r/glass-button.json
npx shadcn@latest add https://kiarashahmadi.github.io/kas-design/r/glass-tabs.json
npx shadcn@latest add https://kiarashahmadi.github.io/kas-design/r/glass-dialog.json
```

### 2. Vanilla HTML / Vue / Svelte / Angular (Zero Build)

Copy `skills/google-liquid-glass/resources/` verbatim into your project, link `resources/components/components.css`, and initialize once on mount:

```html
<link rel="stylesheet" href="./resources/components/components.css" />
<script type="module">
  import { initGoogleLiquidGlass } from './resources/core/index.js';
  import { initAllComponents } from './resources/components/index.js';

  initGoogleLiquidGlass(document, { tier: 'auto', preset: 'fluid' });
  initAllComponents(document);
</script>
```

### 3. Install as a Google Antigravity Skill

Works across **Antigravity App**, **Antigravity IDE**, and **Antigravity CLI**.

#### Global install (recommended, all workspaces)

```bash
git clone https://github.com/KiarashAhmadi/kas-design.git
mkdir -p ~/.gemini/config/skills
ln -s "$(pwd)/kas-design/skills/google-liquid-glass" ~/.gemini/config/skills/google-liquid-glass
```

*(Prefer registering without symlinks? Add `"entries": [{ "path": "/path/to/kas-design/skills" }]` to `~/.gemini/config/skills.json`. Run `git pull` inside `kas-design` anytime to update.)*

#### Single-project install (team sharing & Remote Agents)

```bash
mkdir -p .agents/skills
cp -r /path/to/kas-design/skills/google-liquid-glass .agents/skills/
```

Trigger the skill via `/google-liquid-glass <prompt>` or by asking for a Google Liquid Glass / Material 3 Expressive web frontend.

---

## Preview the Showcase Locally

Serve the repository over local HTTP (required for ES modules) — zero build step needed:

```bash
python3 -m http.server 8000
# Open http://localhost:8000/skills/google-liquid-glass/examples/showcase.html
```

Test real WebGL2 Snell refraction, rim chromatic dispersion, the `< 6px` cohesion drag-to-melt sandbox, live optical & Dynamic Color sliders, tier overrides (`auto`/`webgl2`/`svg`/`css`), `0%` idle RAF telemetry, all 22 verbs, and copyable HTML / React 19 / shadcn snippets.

---

## Build Artifacts & Automated Verification

Both scripts are 100% zero-dependency Node.js ES modules:

```bash
# Regenerate registry/registry.json, registry/r/*.json, llms.txt, and llms-full.txt
node scripts/build-artifacts.mjs

# Run full syntax, import, 22-verb 1:1 sync, registry schema, CSS, and WCAG AA contrast checks
node scripts/verify-skill.mjs
```
