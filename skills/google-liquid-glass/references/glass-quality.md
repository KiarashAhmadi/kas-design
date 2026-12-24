# Glass quality bar

Read this before designing a screen, and again before calling it finished. It applies equally to every language and framework.

## 1. What real glass does

A blurred, semi-transparent rectangle is not glass. The engine produces all of the following; your job is to give it the right conditions and stay out of its way.

| Quality | What you should see | What it needs from you |
| :--- | :--- | :--- |
| Refraction | Lines and shapes bend at the rim | Something with edges behind the glass |
| Clean center | Text stays sharp, frost is calm | No hard-coded text color on clear glass |
| Light | A bright top rim that follows the pointer | No borders or shadows of your own on glass |
| Weight | Hover swell, press squash, spring back | No `transform` or `transition` of your own on glass controls |
| Liquidity | Lenses glide, droplets merge, necks stretch | At least one signature component per app |
| Rest | Nothing moves and the GPU sleeps | No endless animation loops |

## 2. Shortcuts that fail the audit

| Shortcut | Do this instead |
| :--- | :--- |
| Writing `backdrop-filter`, `backdrop-blur-*`, or an SVG displacement filter yourself | Use a component or a `.glg-glass-*` class |
| Rewriting or trimming the shader, springs, or component code | Copy `resources/` unmodified; customize with tokens and options |
| `tier: 'css'`, `tier: 'svg'`, or `cssOnly` | `tier: 'auto'` |
| `preset: 'quick'`, `fluid: false` | `'fluid'`, or `'calibrated'` for dense tools |
| `hover:scale-105` or a CSS transition on a glass control | Let the spring controller move it |
| Clear glass on a flat color or a smooth gradient | Add detail behind it, or use `filled`, `tonal`, or `TonalCard` |
| Glass on sidebars, tables, forms, or whole pages | Tonal surfaces |
| A glass card inside a glass card | One glass layer; tonal or filled controls inside |

Users who ask their system for less motion or less transparency, and browsers without WebGL2, get a calmer version automatically. Do not build that yourself.

## 3. Give the lens something to bend

A lens can only bend edges, so a plain gradient looks the same with or without it. In order of preference:

1. **The product itself:** a photo, map, video, chart, or artwork the user came for.
2. **Quiet artwork** in the brand palette, when there is no such content.

Put `data-glg-backdrop` on the stage. Three starting points; change the colors, angle, and scale so that no two products look alike:

```css
/* Bands: broad color planes with crisp seams */
.stage-bands {
  background:
    repeating-linear-gradient(112deg, transparent 0 132px, rgb(255 255 255 / 0.55) 132px 134px),
    linear-gradient(112deg, #0b57d0 0 22%, #1a73e8 22% 41%, #7cacf8 41% 58%, #f6ad01 58% 66%, #e8f0fe 66%);
}

/* Contours: a calm technical field */
.stage-contours {
  background:
    repeating-radial-gradient(circle at 78% 18%, transparent 0 21px, rgb(20 108 46 / 0.5) 21px 22.5px),
    repeating-radial-gradient(circle at 8% 96%, transparent 0 27px, rgb(0 106 106 / 0.45) 27px 28.5px),
    linear-gradient(160deg, #f4fbf4, #d3ecdc);
}

/* Night grid: depth for dark interfaces */
.stage-night {
  background:
    radial-gradient(60% 70% at 80% 12%, rgb(101 85 235 / 0.75), transparent 70%),
    radial-gradient(50% 60% at 6% 92%, rgb(26 115 232 / 0.7), transparent 70%),
    linear-gradient(rgb(168 199 250 / 0.3) 1px, transparent 1px) 0 0 / 36px 36px,
    linear-gradient(90deg, rgb(168 199 250 / 0.3) 1px, transparent 1px) 0 0 / 36px 36px,
    #0a1022;
}
```

Images from another host must allow cross-origin reads (`Access-Control-Allow-Origin`), or the lens cannot see them. Serving them from your own origin always works.

## 4. Spend the effect where it counts

- **One hero moment per screen.** Decide which control or card the eye should land on and give that one the best backdrop.
- **At least one signature motion per app,** chosen because the task needs it: `GlassTabs` to switch views, `GlassActionPill` for an async commit, `GlassSelect` for a choice, `GlassCounter` or `GlassSlider` for a quantity.
- **Restraint everywhere else.** Glass should cover well under a third of the screen.
- **Entrances:** animate the glass element itself, with `animation-fill-mode: backwards`. A finished `forwards` or `both` animation on a wrapper leaves a stacking context that downgrades every lens inside it.

## 5. Finish line

Work is finished when both parts pass.

**Measured.** Run the app, then:

```bash
node "<skill-dir>/scripts/audit-glass.mjs" <project-dir> --url http://localhost:<port> [--url <another page>]
```

It needs Node 18+ and Chrome, Edge, or Chromium, whatever the project itself is written in. Exit code 0 means passed, 1 means something must be fixed, 2 means it could not run. Fix the cause of each failure. Never edit the audit, hide elements from it, or report success after a 1 or 2. If it cannot run in your environment, say so and list what you checked by hand.

**Seen.** Open the screenshots the audit saved and answer honestly:

- [ ] Can I see lines or shapes bend at the edge of the main glass element?
- [ ] Is there one clear focal point, or is everything competing?
- [ ] Is every label instantly readable, in light and in dark?
- [ ] Do spacing, row heights, and corner radii look deliberate?
- [ ] Does the backdrop belong to this product, or could it be any template?
- [ ] Does the phone layout look designed rather than squeezed?

A "no" is a defect. Fix it and run the audit again.
