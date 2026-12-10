# kas-design

A framework-agnostic frontend design system and reusable AI agent skill (**`google-liquid-glass`**) combining **Google Material 3 Expressive** with **calibrated optical glass**.

> **Design thesis:** Tonal surfaces structure the workspace; calibrated optical glass elevates controls, travelling lenses, and floating overlays.

## Highlights

- **Material 3 Tonal Hierarchy** — Cool Google Blue-seeded (`#0B57D0`) light and dark surface containers with Dynamic Color re-seeding support.
- **Calibrated Optical Glass** — Clear, tinted, frosted card, floating bar, and high-frost overlay materials engineered for WCAG AA (`≥ 4.5:1`) contrast, with automatic `prefers-reduced-transparency` fallbacks.
- **Google Typography & Icons** — **Google Sans Flex** variable font (`wght`, `wdth`, `opsz`, `ROND`, `GRAD`, `slnt`) paired with **Material Symbols Rounded** (`FILL 0 → 1` on active states).
- **Expressive Shape & Spring Physics** — Interactive pill-to-squircle shape morphing and mathematically sampled CSS `linear()` dual-family springs (**Spatial** springs for geometry, critically damped **Effects** springs for color and opacity).
- **Framework-Agnostic** — Ships drop-in CSS and a zero-dependency ES module that work with plain HTML, React, Next.js, Vue, Svelte, Angular, or Tailwind CSS.

## Repository Structure

```text
kas-design/
├── .agents/skills.json
└── skills/google-liquid-glass/
    ├── SKILL.md                     # Agent runbook, component matrix & QA checklist
    ├── references/
    │   ├── design-tokens.md         # Palette, typography, shapes, springs & glass optics
    │   ├── components.md            # Component cookbook, UX writing & accessibility
    │   └── layout-patterns.md       # Adaptive Workspace shell, density & glass restraint
    ├── resources/
    │   ├── tokens.css               # Drop-in tokens, themes, springs & component classes
    │   ├── glass-motion.js          # Zero-dependency ripple, travelling lens & specular rim
    │   └── glass-refraction.svg     # Optional calibrated SVG optical refraction filter
    └── examples/
        └── showcase.html            # Live interactive reference page
```

## Quick Start

### Preview the showcase
Open [`skills/google-liquid-glass/examples/showcase.html`](skills/google-liquid-glass/examples/showcase.html) via any local HTTP server (required for ES modules):

```bash
python3 -m http.server 8000
# Visit http://localhost:8000/skills/google-liquid-glass/examples/showcase.html
```

### Use the skill across any web project

**Global setup (all workspaces):**
Clone this repo and point `~/.gemini/config/skills.json` to its `skills/` folder:

```bash
gh repo clone KiarashAhmadi/kas-design
```

```json
{
  "entries": [
    { "path": "/path/to/kas-design/skills" }
  ]
}
```

**Single-project setup:**
Copy `skills/google-liquid-glass/` into `.agents/skills/google-liquid-glass/` inside your project.

Then prompt your agent:
> *"Use the `google-liquid-glass` skill to build the frontend for this web app."*
