# Google Liquid Glass — Design Language & Reusable Antigravity Skill

A framework-agnostic frontend design system and Antigravity skill that studies **`liquidglass.onemorethink.dev`** (`bilalgursen/liquid-glass`) and adapts its optical craft into **Google's Material 3 Expressive** design language.

## Core Thesis

> **Tonal surfaces structure the workspace; calibrated optical glass elevates controls, travelling lenses, and floating overlays.**

### Key Changes from Liquid Glass UI → Google Design Language

1. **Color & Surface Architecture:** Replaced achromatic `#fbfbfc`/`#08090a` backgrounds, hairline border rails, and corner rivets with Google Blue (`#0B57D0`) seeded **Material 3 Tonal Surface Containers** (5 light + 5 dark cool-tinted steps) and Dynamic Color re-seeding rules.
2. **Calibrated Optical Glass:** Kept clear/tinted/frosted depth and directional specular rims while removing high-dispersion chromatic aberration over text, tinting frosted glass with tonal surface tokens, and guaranteeing WCAG AA `≥ 4.5:1` contrast + `prefers-reduced-transparency` fallbacks.
3. **Typography & Icons:** Replaced `Cal Sans` + `Geist` (`600` semibold UI) + Hugeicons with **Google Sans Flex** (6 variable axes including `ROND` & `GRAD` for zero-reflow dark mode), the M3 Expressive type scale (`500` Medium UI weight, sentence case), and **Material Symbols Rounded** (`FILL 0 → 1` on active state).
4. **Shape Morphing & Dual-Family Springs:** Replaced out-of-phase jelly hover wobble, rubber-band button dragging, and `< 6px` liquid melting with M3 Expressive **shape morphing** (`rounded-full → 12px` on press/active) and mathematically computed CSS `linear()` **Spatial** (lively bounce) vs. **Effects** (critically damped, zero overshoot) springs.
5. **Google UX Patterns & Framework Independence:** Replaced Apple HIG alerts and React 19/WebGL2-only lock-in with trailing-right sentence-case Material Dialogs, 5-tier Buttons, Connected Button Groups, 56px Glass Search Pill, Glass FAB, Inverse Glass Snackbars, and drop-in CSS + zero-dependency ES module motion that works in **any web app**.

## Repository & Skill Structure

```text
kas-design/
├── .agents/skills.json                                  # Registers ./skills in this workspace
└── skills/
    └── google-liquid-glass/
        ├── SKILL.md                                     # Main Antigravity skill runbook
        ├── references/
        │   ├── design-tokens.md                         # Colors, Google Sans Flex, shapes, springs, optics
        │   ├── components.md                            # One-verb component cookbook & accessibility
        │   ├── layout-patterns.md                       # Google Workspace adaptive shells & glass restraint
        │   └── liquid-glass-delta.md                    # Exact teardown of liquidglass.onemorethink.dev + WebGL2 bridge
        ├── resources/
        │   ├── tokens.css                               # Drop-in framework-agnostic CSS tokens & glass classes
        │   ├── glass-motion.js                          # Zero-dependency Refractive Ripple, Travelling Lens & Specular Rim
        │   └── glass-refraction.svg                     # Optional calibrated SVG optical refraction filter
        └── examples/
            └── showcase.html                            # Interactive reference showcase
```

## Using the Skill in Any Web App

### Option A — Use globally across all projects (Antigravity)
Clone this repository and register its `skills/` directory in `~/.gemini/config/skills.json`:

```bash
gh repo clone KiarashAhmadi/kas-design
```

```json
{
  "entries": [
    {
      "path": "/path/to/kas-design/skills"
    }
  ]
}
```

### Option B — Use inside a specific project
Copy `skills/google-liquid-glass/` into `.agents/skills/google-liquid-glass/` in your web app repository (or reference it from `.agents/skills.json`).

Then ask your agent in any web project:
> *"Use the `google-liquid-glass` skill to build the frontend for this web app."*
