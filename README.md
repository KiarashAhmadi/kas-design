# kas-design

A framework-agnostic frontend design system and reusable Google Antigravity skill (**`google-liquid-glass`**) combining **Google Material 3 Expressive** with **calibrated optical glass**.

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

## Install in Google Antigravity

Works across **Antigravity App**, **Antigravity IDE**, and **Antigravity CLI**.

### Option 1 — Global install (recommended, all workspaces)

Clone this repository and link (or copy) the skill into `~/.gemini/config/skills/`:

```bash
git clone https://github.com/KiarashAhmadi/kas-design.git
mkdir -p ~/.gemini/config/skills
ln -s "$(pwd)/kas-design/skills/google-liquid-glass" ~/.gemini/config/skills/google-liquid-glass
```

*(Prefer registering without symlinks? Add `"entries": [{ "path": "/path/to/kas-design/skills" }]` to `~/.gemini/config/skills.json`. Run `git pull` inside `kas-design` anytime to update.)*

### Option 2 — Single-project install (team sharing & Remote Agents)

Copy the skill folder into your project's `.agents/skills/` directory and commit it:

```bash
mkdir -p .agents/skills
cp -r /path/to/kas-design/skills/google-liquid-glass .agents/skills/
```

For personal use in remote sessions, you can also upload the skill under **Customizations → Skills**.

### Verify installation

- **Antigravity App / IDE:** Open **Customizations → Skills** in the sidebar and confirm `google-liquid-glass` appears.
- **Antigravity CLI:** Run `/skills reload` (or start a new conversation) to register the slash command.

## Use in Google Antigravity

Once installed, trigger the skill in any web app conversation:

- **Slash command (App & CLI):**
  ```text
  /google-liquid-glass Build a responsive analytics dashboard with light and dark mode
  ```
- **Prompt mention (all surfaces):**
  > *"Use the `google-liquid-glass` skill to design and build the frontend for this web app."*
- **Automatic activation:** Ask for a Google-style glass or Material 3 Expressive frontend—Antigravity discovers the skill from its description and loads it automatically.

## Preview the Showcase Locally

Serve the repository with any local HTTP server (required for ES modules) to interact with the reference showcase:

```bash
python3 -m http.server 8000
# Open http://localhost:8000/skills/google-liquid-glass/examples/showcase.html
```
