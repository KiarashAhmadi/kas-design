---
name: google-liquid-glass
description: >-
  Designs and builds interfaces in the Google Liquid Glass style: real optical glass that bends the
  live content behind it, fluid spring motion, and Material 3 Expressive structure, across 22
  interaction patterns. A design specification with no code, engine, or test suite, so it applies
  equally to any platform, language, framework, or renderer (web, native mobile, desktop, custom).
  Use whenever the user asks to design, build, restyle, or prototype an interface with a liquid
  glass look, a Material 3 Expressive glass UI, or this design system.
---

# Google Liquid Glass

Real optical glass and fluid spring motion with Google's Material 3 Expressive identity, on any platform.

> **Core idea:** Tonal surfaces structure the workspace; optical glass lifts the few things people touch. Warm, physical, readable, and at rest when nobody is touching it.

This skill is a design specification. It contains no code, no components, no engine, and no tests, and it has no preferred platform, language, framework, or graphics technique. It describes what the result must look like, how it must behave, and what you must be able to show before you call it finished. How you get there is your engineering decision.

Four commitments hold everything else together:

1. **The implementation is yours.** Use the project's stack and conventions. Write the rendering, motion, and interaction code yourself, or use what the platform or the project already provides. Nothing here needs to be installed, copied, or imported.
2. **The glass is real.** A lens bends the actual content behind it, live. A blur that resembles glass is not a faster way to the same result; it is a different result, and it does not meet this skill.
3. **The glass keeps up.** It meets the performance objectives in section 4 on the devices the product ships to. Slow glass is a defect, and fake glass is not the fix.
4. **The proof is yours.** You design the tests for the product you built, run them, and report what you observed. This skill sets the outcomes and leaves the method to you.

All sizes in this skill are logical units: CSS pixels on the web, density-independent pixels on Android, points on Apple platforms, and the equivalent elsewhere.

---

## 1. Work in this order

1. **Read [references/real-glass.md](./references/real-glass.md) and [references/performance.md](./references/performance.md).** The first defines what qualifies as glass and what does not. The second explains how to keep it fast.
2. **Choose the stack** (section 2).
3. **Prove the lens before designing screens.** On the primary target, get one clear lens working over a detailed backdrop that moves, and compare it with the bar. If you are running on real graphics hardware, time it as well: a single lens that already fills the glass share of the frame leaves no room for a screen of them. This is the cheapest moment to learn that a rendering route cannot bend live content, or cannot do it fast enough. If no route on the primary target can do both, stop and ask the user before changing scope.
4. **Compose the screens** with [references/composition.md](./references/composition.md).
5. **Apply the look** with [references/design-values.md](./references/design-values.md).
6. **Build the interactions** the product needs from [references/interaction-patterns.md](./references/interaction-patterns.md). Recheck the frame time as you add glass, while the cause of a slowdown is still obvious.
7. **Verify with tests you design,** following [references/evidence.md](./references/evidence.md), and report the evidence.

---

## 2. Choose the stack

**Existing project:** use its platform, language, framework, and conventions. Do not add or migrate to another one. If it already has a brand color or a design system, keep the brand and apply this skill's structure, materials, and motion to it; the dynamic color section of the design values shows how to derive the full palette from any seed.

**New project:** if the user named a stack, use it. Otherwise choose from the product's needs before thinking about glass:

- What does it do: mostly content, a form or two, a highly interactive tool, offline use, a device feature?
- Where will people use it: a browser, a phone, a desktop, an embedded screen?
- Where do its data and logic live, and what suits that work?
- Who will maintain it, and how will it be shipped?
- What is the least machinery that serves those answers well?

State the choice and the reason in one or two sentences. Habit, and the order in which platforms happen to be mentioned in these documents, are not reasons.

Then find the rendering route. Real glass needs three things from the target: access to the pixels behind a surface as they are right now, a way to displace them per pixel along a curved edge, and a way to redraw when either the lens or the backdrop changes. Platforms offer this in different forms, such as programmable shaders, layer or backdrop effects that accept a displacement, or a native material that already refracts. Any of them is acceptable if the result meets the bar, and none is acceptable merely because it is called glass. Between routes that meet the bar, prefer the one that leaves the most room in the frame.

---

## 3. Five design rules

1. **Tonal hierarchy first, glass second.**
   Build the structure from Material 3 tonal surfaces: the canvas, navigation, sidebars, inspectors, content sheets, tables, and forms. Reserve glass for interactive controls, floating navigation, the search pill, cards over rich media, and transient overlays such as menus, popovers, dialogs, and toasts. Never apply glass to structural panes, and never place glass inside glass: overlays may float above glass, but a control inside a glass surface is solid. Glass should cover well under a third of any screen, with one focal point.

2. **Real optical glass, with honest fallbacks.**
   The live backdrop bends at the curved rim. The center stays flat and calm so labels remain sharp. Color separation is subtle and confined to the rim. Highlights respond to interaction, and the rim picks up nearby color. Text over glass keeps at least 4.5:1 contrast against what is actually behind it, in light and dark. Where a person asks for reduced transparency, or a device cannot bend live content, use solid tonal surfaces and say so. A fallback is never described as glass.

3. **Google typography and icon discipline.**
   Google Sans Flex for interface text, a monospaced companion with tabular numerals for anything that counts or measures, and Material Symbols Rounded for icons, outlined at rest and filled when selected. Medium weight for buttons, tabs, and labels rather than heavy weight everywhere. Sentence case on every button, heading, and dialog. A product that already has its own typeface or icon set keeps it, with these weights and habits.

4. **Fluid physics by default.**
   Motion comes from damped springs, not fixed curves. Geometry (position, size, shape) may overshoot and settle; color, opacity, and elevation never overshoot. Glass controls swell under the pointer, lean toward it, compress when pressed, and morph from pill toward squircle. Coupled glass controls placed closer than 6 units melt into one liquid shape; independent controls stay at least 8 units apart so they never fuse by accident. Use the calmer tuning for dense productivity tools. When motion settles, all glass-related animation and rendering work stops. Where a person asks for reduced motion, movement gives way to an immediate, stable change or a brief fade.

5. **Unified states, shared accessibility, and Material dialog ergonomics.**
   Every interactive element shows hover, focus, pressed, and dragged states with the same state layer opacities and a visible focus ring. Every pattern is fully operable by keyboard or the platform's equivalent, exposes its name, role, and state to assistive technology, and offers a non-gesture way to complete any gesture. In dialogs, actions align to the trailing edge with the dismissal before an explicit verb, such as Cancel then Delete draft. Never a centered Yes and No.

---

## 4. Performance objectives

These are requirements, as firm as the design rules. They apply on the slowest device the product promises to support.

| Objective | Target |
| :--- | :--- |
| **Smooth** | At least 60 frames per second whenever anything moves, aiming for the display's full rate where it is higher. At least 99 percent of frames on time, and no gap over 50 ms. |
| **Room to spare** | Glass takes no more than half of each frame: about 8 ms at 60 frames per second, 4 ms at 120. |
| **Responsive** | A visible response to every press, key, or drag within 100 ms. A dragged lens is never more than two frames behind the finger or pointer. |
| **At rest** | No frames within a second of the last change, and none while the product is hidden. |
| **Quick to start** | Useful content within 2.5 seconds on a typical device and connection, never held up by glass. Live lenses within half a second after that, with no shift in layout. |
| **Steady** | Memory returns to about where it began after repeated use, and the frame rate does not decline. |
| **Scalable** | Frame time follows the glass on screen, not the length of the page or list. |

When a target is missed, find the cost and remove waste, then use less glass, then lower quality where nobody can see it, and only then fall back to solid tonal surfaces on the devices that need it. Never trade refraction for a blur, and never let the image in a lens lag behind the content.

[references/performance.md](./references/performance.md) explains where the time goes, how to recover it, and how to measure, including what to report when you cannot run on real hardware.

---

## 5. The 22 interaction patterns

Each need has one pattern. Use the ones the product's tasks call for; a product is not a gallery. Appearance, states, motion, and accessibility for each are in [references/interaction-patterns.md](./references/interaction-patterns.md).

| # | Verb | The person needs to | Pattern | Material |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **Press** | Take a single action or follow a link | Button, in five emphasis levels, plus tinted glass and destructive forms | Clear or tinted glass, or tonal |
| 2 | **Create** | Start the screen's primary new thing | Floating action button, compact or extended | Tinted glass |
| 3 | **Commit** | Run the one important asynchronous action | Action pill with a merging droplet, one per screen | Tinted glass, liquid merge |
| 4 | **Share** | Choose among 2 to 5 closely related actions | Connected button group | Coupled glass or tonal track |
| 5 | **Travel** | Switch between 2 to 5 views in place | Tabs with a travelling lens | Tonal track, travelling lens |
| 6 | **Tag** | Read a status, or toggle a filter | Badge and filter chip | Tonal, or clear glass chip |
| 7 | **Confirm** | Approve something that cannot be undone | Slide to confirm | Tonal track, lens thumb |
| 8 | **Hold** | Read grouped content | Glass card over media, tonal card for data | Card glass, or tonal |
| 9 | **Flip** | Turn a setting on or off immediately | Switch | Tonal track, lens knob |
| 10 | **Tick** | Select several options, including a mixed state | Checkbox | Tonal, refractive press bloom |
| 11 | **Slide** | Adjust a continuous value or a stepped count | Slider and counter | Tonal track, lens thumb; coupled glass stepper |
| 12 | **Type** | Enter a line of text | Text field | Tonal well, budding droplet |
| 13 | **Search** | Find anything from one place | Search pill with scope droplets and results | Bar glass, liquid droplets |
| 14 | **Roll** | Pick a date, time, or option by momentum | Reel picker | Tonal drum, lens bar |
| 15 | **Choose** | Pick one option from six or more | Select with a liquid neck | Overlay glass, liquid neck |
| 16 | **Command** | Run a command from a list or context menu | Menu, with submenus | Overlay glass |
| 17 | **Unfold** | Reach richer controls without leaving the page | Popover | Overlay glass |
| 18 | **Rise** | Make a focused decision | Dialog with scrim | Overlay glass |
| 19 | **Expand** | Reveal detail progressively | Accordion whose open tile parts from its neighbors | Tonal, parting into card glass over rich media |
| 20 | **Arrive** | Learn that something happened, and undo it | Toast stack | Inverse surface, or overlay glass |
| 21 | **Browse** | Move through a set of cards | Carousel with spring snapping | Tonal or media slides, clear glass controls over media |
| 22 | **Sweep** | Feel a change of place or theme | Four-color page sweep | Translucent four-color veil |

---

## 6. Finish line

Do not report the work as done until you have designed and run your own tests against the running product and looked at the result yourself. [references/evidence.md](./references/evidence.md) lists what the evidence must cover: live refraction, motion and settling, performance, visual fidelity, and accessibility. A build that compiles, or a test suite that passes without looking at glass, is not evidence of glass. If your environment cannot run or show the product, hand it over as built but unverified, never as done.

Then tell the user:

- which stack you chose and why, and which rendering route produces the glass;
- what you tested, how, and what you observed for each area;
- how it performed against each objective in section 4, on which device and build, and which objectives were missed or could not be measured;
- where a fallback is in use and what it looks like;
- anything you could not verify, named plainly.

---

## 7. Reference map

- [references/real-glass.md](./references/real-glass.md): what qualifies as glass, what does not, backdrops, and fallbacks
- [references/performance.md](./references/performance.md): where the time goes, what to do when a target is missed, and how to measure
- [references/composition.md](./references/composition.md): where glass belongs, the adaptive shell, layering, and spacing
- [references/design-values.md](./references/design-values.md): color, type, shape, materials, elevation, and spring values
- [references/interaction-patterns.md](./references/interaction-patterns.md): the 22 patterns in detail
- [references/evidence.md](./references/evidence.md): what to demonstrate before finishing, and how to report it

An interactive demo, a wallpaper studio with a playground of all 22 patterns, lives in the demo folder of https://github.com/KiarashAhmadi/kas-design. It is an optional reference for how the look and motion feel. Watch it if that helps; do not copy, import, or depend on its source, and do not treat its technique as the required one.
