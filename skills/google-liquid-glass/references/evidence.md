# Evidence

This skill does not ship a test suite, a fixed scene, a runner, or a required toolchain. You built the product, so you know what would prove it works. Design tests that fit the product and its platform, run them against the running result, look at the result yourself, and report what you saw.

The outcomes below are fixed. The methods are yours.

## 1. What the evidence must cover

For each area, the question is what a skeptical reviewer would need to see to believe it. The examples show the kind of observation that answers the question; they are not a procedure, and better ones may exist for your product.

### Live refraction

Show that lenses bend the content that is really behind them, as it changes.

- A crisp edge behind a lens changes direction at the rim and is straight in the center.
- When the backdrop moves and the lens does not, the image inside the lens changes with it.
- Color fringing appears only in the rim, and labels in the center are sharp.
- Coupled lenses join into one outline when close, and separate cleanly.

Examples of what could demonstrate this: captures of the same lens before and after the backdrop moves, compared inside the rim and in the center; a measurement that pixels inside the bevel differ from the undisturbed backdrop while pixels in the flat center, apart from frost and tint, track it; a recording of a line sweeping behind a lens.

### Motion and settling

Show that motion is spring-driven, responds to input, and stops.

- Hover, press, drag, and release produce visible swell, compression, and return, with overshoot on geometry and none on color or opacity.
- Signature motions that the product uses, such as a travelling lens or a merging droplet, complete and settle.
- After the last interaction, rendering and animation work fall to nothing within about a second, and stay there.
- With reduced motion requested, state changes are immediate or a brief fade, and nothing travels or bounces.

Examples: sampled positions or sizes over time that overshoot and converge; a count of frames or draws produced while idle; a comparison of the same interaction with and without the reduced motion preference.

### Performance

Show that the glass keeps up, against each objective in section 4 of [SKILL.md](../SKILL.md).

- In the product's heaviest moments, frames arrive on time and glass leaves at least half of each frame free.
- Input gets a prompt visible response, and a dragged lens stays with the pointer or finger.
- The first useful content does not wait for glass.
- Repeated use does not grow memory or slow the frame rate.
- The build that was timed is the same build that passed the refraction check, so speed was not bought with a blur or a stale backdrop.

Examples: frame times recorded over ten seconds of dragging, with the share that were late and the longest gap; the same interaction with glass replaced by solid surfaces; memory before and after opening an overlay fifty times. The [performance guide](./performance.md) covers how to measure, and what to report when real hardware is not available.

### Visual fidelity

Show that the product matches the design values and composition rules across the layouts and themes it supports.

- Colors, type, shapes, row heights, and gaps match the reference values, or those derived from the project's own brand, in light and dark.
- Structure is tonal, glass is limited to the roles listed in the composition guide, and no glass sits inside glass.
- Small and large layouts both look designed rather than squeezed or stretched.

Examples: captures at each supported size and theme reviewed against the values; measured dimensions and colors of representative controls; a count of how much of the screen is glass.

### Accessibility

Show that everyone can use it.

- Text over glass reaches at least 4.5:1 against the composited backdrop behind it, at its worst point, in light and dark.
- Every interaction can be completed with a keyboard or the platform's equivalent, with a visible focus indicator and a sensible order.
- Names, roles, and states are exposed to assistive technology, and changes are announced.
- Every gesture has a non-gesture alternative.
- Reduced transparency produces the solid form of every glass surface, with selected and primary controls still easy to tell apart.

Examples: contrast computed from captured pixels rather than from nominal colors; a keyboard-only pass through each flow; an inspection of the accessibility tree; captures with each system preference enabled.

### Fallbacks

Wherever a fallback is in use, show which surfaces use it and on which targets, and show that it is usable. Keep this evidence separate from the refraction evidence, so that a tonal fallback is never counted as glass.

## 2. What does not count

- A successful build, a passing type check, or tests that never look at rendered glass.
- A single still image of a lens over a static background. It cannot distinguish glass from a painting of glass.
- Nominal contrast computed from token values while the real backdrop is a photograph.
- A statement that a platform material is glass, without the moving-backdrop check.
- Results from a target other than the one the product ships on.
- An average frame rate with no record of late frames, or timings taken from a development build or a software renderer.

## 3. Whether to keep the tests

Follow the project. Where the project keeps automated tests, add yours beside them in its conventions. For a prototype or a one-off, tests you ran and reported are enough. Either way, the tests are written for this product; do not look for a suite to import.

## 4. Look at it

Measurements cannot judge taste. Before finishing, look at the running product, or at captures of it, and answer honestly:

- Can I see lines or shapes bend at the edge of the main glass element?
- Is there one clear focal point, or is everything competing?
- Is every label instantly readable, in light and in dark?
- Does everything stay smooth when I drag, scroll, and open things quickly?
- Do spacing, row heights, and corner shapes look deliberate?
- Does the backdrop belong to this product, or could it be any template?
- Does the smallest layout look designed rather than squeezed?

A no is a defect. Fix it and check again.

## 5. Report

Tell the user, briefly:

1. The stack and the reason for it, and the rendering route that produces the glass.
2. For each area in section 1: what you tested, how, and what you observed.
3. Where fallbacks apply.
4. What you could not verify, and why. If your environment could not run the product, render graphics, or capture output, say exactly that, and list what remains unverified. Do not report success for anything you did not observe.
