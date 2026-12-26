# Working on this repository

This file is for changing the skill or the demo. To build a product with the skill, read [SKILL.md](skills/google-liquid-glass/SKILL.md) instead.

The skill loads automatically here through `.agents/skills.json`. In this repository it is the thing being edited, so its order of work and finish line do not apply to editing its text.

## What is here

| Path | Role |
| --- | --- |
| `skills/google-liquid-glass/` | The skill, a written specification. This folder is what people install. |
| `demo/` | One browser implementation of the specification, and the only code in the repository. |
| `llms.txt` | A summary of the skill for agents that find the repository on the web. |
| `README.md` | The introduction for people. |
| `decisions.md` | Why things are this way, and what was rejected. |
| `LICENSE` | The Apache License 2.0 covering this repository. |

**The specification leads and the demo follows.** Where they disagree, the demo is wrong, unless the user decides to change the specification. Change the specification first, then the demo.

**Read [decisions.md](decisions.md) before changing direction,** such as adding code to the skill, relaxing what counts as glass, or restructuring the demo. Add an entry when you make a choice that someone might reasonably undo later.

## Rules for the skill

- **Markdown only.** No code, components, engine, scripts, or tests, and no fenced code samples. An earlier version bundled all of these and they were removed on purpose.
- **No preferred platform.** Describe what the result looks like and how it behaves, not the technique that produces it. Name a platform or technology only as one example among several.
- **No dependence on the demo.** The skill may mention the demo as something to look at, never as source to copy or a technique to follow.
- **Nothing for maintainers in the skill folder.** It ships to everyone who installs the skill. Notes about developing it belong in this file.
- **One home for each fact.** Put a value where the table below says it lives, and link to it from elsewhere. Repeat it only where a reader would act wrongly without it.
- **Plain writing.** Short sentences, sentence case headings, and sizes in logical units with no platform suffix.

## What changes together

Before finishing, search for the old value or name everywhere: `grep -rn "old value" README.md llms.txt skills demo`

| When you change | It lives in | Also update |
| --- | --- | --- |
| The set, names, or order of patterns | `SKILL.md` section 5 and `interaction-patterns.md` | The table in `llms.txt`, `demo/js/playground.js`, and the count of 22 in `README.md`, `llms.txt`, and the skill, including the description at the top of `SKILL.md` |
| The material a pattern uses | `interaction-patterns.md` | `SKILL.md` section 5, `composition.md` section 1, the demo |
| A design rule | `SKILL.md` section 3 | The reference that details it, the rules in `llms.txt` |
| A performance objective | `SKILL.md` section 4 | `performance.md`, `evidence.md`, the rules in `llms.txt` |
| A color | `design-values.md` section 1 | `demo/styles.css` for the default palette, `demo/js/color.js` for derived palettes |
| A glass material | `design-values.md` section 2 | `MATERIALS` in `demo/js/glass.js` |
| A spring or tactile value | `design-values.md`, "Spring values" and "Tactile tuning" | `TUNINGS` in `demo/js/motion.js` |
| Contrast, merge distance, or glass coverage limits | `SKILL.md` section 3 | The references that repeat them; `real-glass.md` repeats all three |
| A reference file or a section number | The file itself | `SKILL.md` sections 1 and 7, the tables in `README.md` and `llms.txt`, and any "section N" mention |

## Rules for the demo

- **Plain HTML, CSS, and JavaScript modules.** No packages and no build step. Web fonts are the only thing it loads from elsewhere.
- **No frames at rest.** Rendering is driven by change. Do not add a loop that runs while nothing moves.
- **Every surface has a solid form.** A new glass element must also work, and look finished, with solid surfaces.
- **Scroll containers set `overscroll-behavior: none`.** Without it, a bounce at the scroll limit pulls labels off the glass, which is drawn on fixed canvases.

## Checking your work

**Skill:** reread every file you touched next to the ones in its table row, and confirm that they agree and that links and section numbers still resolve.

**Demo:** run `python3 -m http.server 8000` from the repository root, then open http://localhost:8000/demo/ and http://localhost:8000/demo/#playground. Look at what you changed in each of these, with no console errors:

- light and dark themes
- real glass and solid surfaces, and fluid and calibrated motion, all under More options
- a wide window, and one narrower than 768 pixels
- keyboard only, and with reduced motion requested

Headless browsers often lack real graphics hardware, so do not report frame rates measured in one. If you could not look at the result, say so.
