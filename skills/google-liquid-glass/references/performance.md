# Performance

Real glass costs more to draw than a flat surface, so speed has to be designed in from the first lens. A product that stutters does not feel like glass, however well it refracts. Read this before building, and check against it as glass is added.

The objectives are in section 4 of [SKILL.md](../SKILL.md). They are fixed. The techniques for reaching them are yours.

## 1. Reading the objectives

- **Which device.** Measure on the slowest device the product promises to support. If nobody has named one, assume a mid-range phone or a laptop with integrated graphics, whichever fits the product, and say which you assumed.
- **Stricter targets win.** If the project already has tighter performance targets, use those.
- **On time** means a frame appears at the display refresh it was meant for. Judge it over at least ten seconds of continuous interaction, not one lucky gesture.
- **Glass work** means everything glass adds to a frame: capturing the backdrop, frosting it, drawing the lenses, and tracking where they are. The other half of the frame belongs to the product.
- **Input is never blocked.** No single piece of work holds up input for longer than 50 ms. Split it, or move it off the path that handles input.
- **A playing backdrop is not rest.** While a video or animation plays behind glass, redraw only the glass over it, and no more often than it changes. When it stops or is hidden, the glass rests too.
- **Starting up.** Until the lenses are ready, show their solid forms in the same shape and place, so nothing shifts when the glass arrives.

## 2. What is not an optimization

These save time by giving up the thing this skill exists for:

- Replacing a lens with blur and tint, or with a painted rim.
- Updating the backdrop less often than the screen, so the image in the lens lags behind the content.
- Freezing the backdrop while something moves.
- Removing the springs, swell, or merging that make a control feel physical.
- Letting label contrast fall below 4.5:1.

Look for savings in work that nobody can see.

## 3. Where the time goes

Cost follows the area that glass covers and how often the backdrop is captured, more than the number of controls. Whatever the technique, most of the time goes to a few places.

| Cost | How to keep it low |
| :--- | :--- |
| Capturing the backdrop | Capture once per frame for all the glass in a layer, not once per control: one capture normally serves all of it, and another is needed only while glass lies beneath other glass, as when an overlay is open or a card scrolls under a bar. Capture again only when the backdrop has changed; a lens moving over a still backdrop can reuse the last one. Where the platform can group glass surfaces so that they share a capture, use that. |
| Frosting | Frosted detail is soft, so frost a half or quarter size copy of the backdrop. The heavier the frost, the smaller the copy can be. Prefer a method whose cost does not grow with the frost radius. |
| Drawing the lens | Draw only the area of the lens and its shadow. Bending and color separation are needed only in the bevel, so let the flat center skip them. Beyond 2 physical pixels per unit, extra detail in the glass is hard to see, so stop there. Labels sit above the glass and stay at full resolution. |
| Glass nobody sees | Skip lenses that are off screen, fully covered, or fully transparent. |
| Following the layout | Read all positions together, once per frame, before changing anything. Animate position and scale rather than properties that make the platform lay out the screen again. Where content has to reflow, as in an accordion, keep the affected area small. |
| Adaptive ink | Sample a few points behind each label about ten times a second while the backdrop moves, and once more when it stops. Do not make a frame wait for the answer. Leave a margin between switching to dark ink and switching back, so labels do not flicker. |
| Backdrop artwork | Draw it once, keep the result, and redraw only when it changes. |
| Setup and memory | Prepare rendering resources and fonts before the first interaction needs them, so the first hover or the first menu does not stall. Reuse resources rather than creating them every frame, and release them when their view goes away. |

Two habits keep motion steady when a frame does run late. Advance springs by the time that has really passed, so motion keeps its speed. And if the previous frame is still being drawn, skip one rather than queueing more work behind it.

## 4. When a target is missed

Work in this order, and stop as soon as the target is met.

1. **Find the cost.** Measure which row of section 3 dominates. Do not guess.
2. **Remove waste.** Repeated captures, redraws at rest, layout during motion, resources created every frame, glass that nobody sees.
3. **Use less glass.** Turn secondary glass into tonal surfaces and make large glass surfaces smaller. Keep the hero lens. This is often the best fix, and it usually improves the design as well.
4. **Lower quality where it cannot be seen.** A smaller frosted copy, fewer frost samples, a lower drawing density for heavily frosted surfaces. Compare before and after side by side. If you can see the difference, undo it.
5. **Fall back on the devices that still cannot keep up.** Use the solid forms from the [design values](./design-values.md), starting with the least important surfaces and ending with the hero lens. Decide from frame times measured on the device, not from its model name. Switch once, between interactions, so surfaces never flicker between the two. Disclose it.

If the primary target still misses after step 4, stop, show the user the numbers, and ask, as you would for a target that cannot bend live content at all.

## 5. Measuring

- **Use a release build.** Development builds and attached debugging tools distort timings.
- **Record individual frame times.** Report the share that were late and the longest gap. An average hides stutter.
- **Isolate the glass.** Run the same moment with every glass surface replaced by a solid one, and compare.
- **Check rest.** Count frames for several seconds after the last change. The count should be zero.
- **Check endurance.** Open and close an overlay fifty times, move between screens, and compare memory before and after. Then use the product for five minutes and confirm that the frame rate holds as the device warms up.

Measure the heaviest moments the product has, because the quiet ones always pass:

- content scrolling quickly beneath a floating bar;
- the hero lens dragged over the busiest backdrop, at the largest supported size;
- an overlay opening over a page that already has glass, the first time and again;
- a video or animation playing behind a lens;
- the page sweep, which bends the whole view.

**When you cannot measure on real hardware.** Many agent environments have no display, or draw graphics in software. Frame rates from such a place say nothing about the product, good or bad. Do not report them as results, and do not strip out glass or abandon a rendering route because of them. Report what holds anywhere instead: captures and draws per frame, the share of the screen that is glass, the number of frames at rest, and memory after repeated use. Then list the frame rate as unverified, and tell the user how to check it: which screen, which action, and which tool on their platform.
