# kas-design

Google Liquid Glass is a design system for interfaces in Google's Material 3 Expressive style, where controls are real optical glass: they bend the live content behind them and spring back when you let go.

This repository holds two things:

- **A skill** that teaches an AI coding agent to design and build in this style. It is a written specification with no code, engine, or test suite, so it applies to any platform, language, or framework.
- **An interactive demo,** a wallpaper studio with a playground of all 22 interaction patterns, so you can see and feel what the skill describes.

## Try the demo

```bash
git clone https://github.com/KiarashAhmadi/kas-design.git
cd kas-design
python3 -m http.server 8000
```

Open http://localhost:8000/demo/ in a current browser.

- **Studio.** Drag to move the wallpaper, scroll or pinch to zoom, and watch every control bend what passes behind it. Change the design and palette, save favorites, and export the wallpaper as a PNG at desktop, phone, or tablet sizes.
- **Playground.** Try all 22 patterns, each over your wallpaper. Scroll, and the top row bends the page as it passes beneath.
- **More options.** Switch the motion between fluid and calibrated, and the surfaces between real glass and their solid forms.

The demo needs WebGL2 for the glass. Without it, and when your system asks for reduced transparency, it shows solid tonal surfaces instead and says so.

## Use the skill in Antigravity

From the repository root, install the skill for all your projects:

```bash
mkdir -p ~/.gemini/config/skills
ln -s "$PWD/skills/google-liquid-glass" ~/.gemini/config/skills/google-liquid-glass
```

Then try a prompt such as:

> /google-liquid-glass Build a music player with a floating play button and a volume slider.

The agent chooses the stack that suits your project, writes its own implementation, designs and runs its own tests, and reports what it observed.

## What the skill contains

| File | What it covers |
| --- | --- |
| [SKILL.md](skills/google-liquid-glass/SKILL.md) | The order of work, the five design rules, the performance objectives, the 22 patterns, and the finish line |
| [real-glass.md](skills/google-liquid-glass/references/real-glass.md) | What qualifies as glass, what does not, backdrops, and honest fallbacks |
| [performance.md](skills/google-liquid-glass/references/performance.md) | Where the time goes, what to do when a target is missed, and how to measure |
| [composition.md](skills/google-liquid-glass/references/composition.md) | Where glass belongs, the adaptive shell, layering, and spacing |
| [design-values.md](skills/google-liquid-glass/references/design-values.md) | Color, type, shape, materials, elevation, and spring values |
| [interaction-patterns.md](skills/google-liquid-glass/references/interaction-patterns.md) | Each pattern's appearance, behavior, and accessibility |
| [evidence.md](skills/google-liquid-glass/references/evidence.md) | What an agent must demonstrate before finishing |

## How the skill and the demo relate

The skill does not depend on the demo's source, and nothing built with the skill should either. The demo is one way to meet the specification in a browser; a native app or a different renderer meets it in its own way. If you are building with the skill, watch the demo for the look and the motion, and write your own implementation.

The demo is plain HTML, CSS, and JavaScript modules with no dependencies and no build step. Its code lives in [demo](demo/), and is the only code in this repository.

## License

Copyright 2026 Kiarash Ahmadi. Licensed under the [Apache License 2.0](LICENSE).
