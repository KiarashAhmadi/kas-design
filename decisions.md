# Decisions

Why this repository is the way it is, and what was considered and turned down. Read it before proposing a change of direction. The current rules and values live in the [skill](skills/google-liquid-glass/SKILL.md) and in [AGENTS.md](AGENTS.md); this file records only the reasons.

**Adding an entry.** Add one when a choice rules out a reasonable alternative that someone might propose again. Give the date, the choice, the reason, what was rejected, and the commit if there is one. If the reason is not known, say so. Do not repeat values that live in the skill. When a decision is reversed, keep the old entry, mark it as superseded, and link to the new one.

## Made by the owner

Do not reverse these without asking.

### The skill is a specification with no code

2026-12-24, `01738e1`. Reaffirmed 2026-12-25.

- **Choice.** The skill is Markdown only, and the demo is the only code in the repository.
- **Why.** The skill should be truly free of code and neutral about frameworks, while what people build with it still uses real glass and keeps the same look and feel. The library it replaced required agents to copy one browser engine.
- **Rejected.** Keeping the component library elsewhere in the repository. Keeping the demo inside the skill folder.
- **Replaces.** The engine, component kit, and React registry of 2026-12-22 (`5c3565d`), and the version of 2026-12-24 that was neutral about stacks but still shipped the engine (`98f00e8`).

### Any platform, and no preferred stack

2026-12-24, `98f00e8` for stacks and `01738e1` for platforms.

- **Choice.** Agents keep the stack of an existing project, and choose one for a new project from what the product needs. Web, native, desktop, and custom renderers all count.
- **Why.** Each agent should pick what suits the work. The earlier skill listed React first and called it recommended, which steered new projects toward it.
- **Rejected.** Staying with browsers and webviews only.

### Real glass is judged by what it visibly does

2026-12-24, `01738e1`.

- **Choice.** The live backdrop must visibly bend at the rim. Any technique that achieves this qualifies.
- **Why.** Quality has to hold on every platform without prescribing an algorithm.
- **Rejected.** Requiring a physically based refraction model, which would rule out convincing displacement and native materials. Accepting a platform's standard glass when it only blurs and tints.

### Fallbacks are solid and disclosed

2026-12-24, `01738e1`.

- **Choice.** Where glass cannot be drawn, use solid tonal surfaces and say so. If no primary target can show real glass, ask the user.
- **Why.** A fallback should be usable and honest, and never pass for glass.
- **Rejected.** A frosted approximation, even when labeled as a fallback. Stopping to ask before every fallback on a secondary device.

### Agents design their own tests

2026-12-24, `01738e1`.

- **Choice.** The skill says what must be demonstrated. The agent designs the tests, runs them, and reports what it observed.
- **Why.** Agents should not be held to a test that ships with the skill. The bundled audit also needed Node and a Chromium browser, whatever the project was written in.
- **Rejected.** Keeping the audit but blocking only on measured facts. Replacing it with a helper inside the engine that reports on itself. Requiring automated tests to be committed to every project, prototypes included. Stating a quality bar but asking for no report.

### The exact look is kept, as a reference

2026-12-24, `01738e1`.

- **Choice.** The palette, type, shapes, spacing, materials, springs, and every interaction pattern were carried over from the library as written values. Equivalent units and a product's own brand are allowed.
- **Why.** Removing the code must not loosen the look and feel.
- **Rejected.** Making the numbers mandatory even for a product with its own design system. Keeping only the general character and letting agents choose proportions and motion.

### The demo is new, and only a reference

2026-12-24, `f510b61` and `01738e1`.

- **Choice.** The demo was written from scratch, with its own renderer and controls. Agents may watch it, but must not copy, import, or depend on it.
- **Why.** The old showcase did not feel polished, and it existed to hand out code.
- **Rejected.** Reusing the old optics and springs inside the new demo. Letting agents adapt the demo's source. Hiding the demo from agents altogether.

### The demo is a wallpaper studio with a separate playground

2026-12-24, `f510b61`.

- **Choice.** The studio uses only the patterns that making a wallpaper needs. The playground shows all of them. The artwork is drawn by code.
- **Why.** Moving crisp artwork under the controls makes refraction easy to see, and the studio works without an account. A separate playground keeps the editor uncluttered. Generated artwork can be recolored and exported sharply at any size.
- **Rejected.** A music player, a photo editor, a gallery of patterns, and an optics lab. Fitting every pattern into the studio. Illustrations or photographs as the artwork.

### Performance objectives are requirements

2026-12-25, `d84451b`.

- **Choice.** The skill sets numeric targets, as firm as its design rules. A blur or a stale backdrop is never an accepted way to meet them.
- **Why.** Without targets, agents forget about performance. Until then the skill only asked that glass stop drawing at rest.
- **Open to tuning.** The limits on response time, blocked input, and time to useful content follow Google's published web performance guidance. The share of frames on time, the glass share of each frame, the lag of a dragged lens, and the delay before live lenses appear are judgment calls.

## Made while editing

An agent chose these while carrying out a broader request, and the work was accepted without being discussed point by point. Change one if you have a better answer, and record it here.

The entries from `b579044` come from a request to fix every contradiction in the skill with the most tasteful solution that keeps its spirit.

### The top row has no surface of its own

2026-12-25, `b579044`. On wide layouts, the search pill and the trailing actions are separate pieces of glass in an invisible row. A glass pill inside a glass bar broke the rule against glass inside glass.

### Thumbs and knobs depend on where they sit

2026-12-25, `b579044`. They are lenses on tonal surfaces, solid at rest in long lists, and always solid inside glass. Settings and long lists were meant to have no glass, yet switches and sliders have lens thumbs. This keeps the lens under the finger and the list quiet.

### A moving lens bends what it passes over

2026-12-25, `b579044`. A control's own label stays sharp, and everything else under a moving lens is backdrop. The skill had said that labels are never drawn through a lens, while slide to confirm bent its instruction.

### Each material has its own solid form

2026-12-25, `b579044`. One shared fallback color made the selected tab disappear into its track and turned primary buttons gray.

### The tint deepens until the label is readable

2026-12-25, `b579044`. Over mid-tones, neither dark nor light ink has enough contrast by itself. Rejected: raising the tint of the whole material.

### The page sweep runs on a spring

2026-12-25, `b579044`. A fixed duration contradicted the rule that motion comes from springs.

### The page holds still when a toast lands

2026-12-25, `b579044`. Only nearby glass leans. Tilting the whole page cut lenses off from the backdrop behind them.

### Demo scroll containers turn overscroll off completely

2026-12-24, `e168f58`. Rejected: `overscroll-behavior: contain`, which was tried first. It stops scrolling from passing to the parent but still allows the bounce that pulls labels off the glass.

### The specification leads, and notes for maintainers stay at the root

2026-12-25, `f19c928`. The demo is updated to match the skill, not the other way around. `AGENTS.md` and this file sit outside the skill folder, because everything in that folder is installed with the skill.
