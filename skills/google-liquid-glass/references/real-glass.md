# Real glass

Read this before designing a screen, and again before calling it finished. It applies equally to every platform and rendering technique.

## 1. What real glass does

A blurred, semi-transparent shape is not glass. Glass is recognizable by what it does to the things behind it. Every glass surface in a finished product shows all of the following, as strongly as its material calls for.

| Quality | What a person sees | What usually breaks it |
| :--- | :--- | :--- |
| Refraction | A line or edge that passes behind the lens bends as it crosses the curved rim, and straightens again in the flat center | No access to the live backdrop; a displacement applied to a copy that is not updated |
| Live backdrop | When the content behind moves, scrolls, plays, or changes, the bent image changes with it in the same frame | A captured image reused after the scene changed |
| Calm center | The middle of the lens is flat and undistorted, evenly frosted, with a sharp label on top | Distortion or color fringing applied across the whole shape |
| Rim-only color separation | A faint spectral fringe on high-contrast edges, only inside the bevel | Fringing in the center, or fringing so strong it reads as a glitch |
| Light | A bright upper rim, a soft grazing highlight that follows the pointer or touch, and a quiet lower rim that picks up nearby color | Painted static shine; borders and shadows that do not react |
| Weight | The control swells, leans, compresses, and springs back | Fixed-duration fades and scales |
| Liquidity | Lenses glide, droplets bud and merge, necks stretch and part | Shapes that cross-fade instead of joining |
| Rest | When nothing is happening, nothing moves and no rendering work continues | A permanent animation loop |

## 2. The defining check

Put a lens over something with crisp edges, then move the thing, not the lens. A line that crosses the rim must change direction at the rim and move as the backdrop moves. If the image inside the lens stays still, lags by a visible step, or shows something other than what is really behind it, the surface is not glass yet.

This check is the heart of the skill. Run it first on the primary target, before investing in screens, and run it again on the finished product.

## 3. What does not qualify

| Imitation | Why it fails |
| :--- | :--- |
| Blur and tint alone | Softens the backdrop but bends nothing. Edges behind the rim stay straight. |
| A painted gradient, shine, or border | Describes glass without behaving like it. Nothing responds to the backdrop. |
| A distortion of an unrelated texture | Bends something, but not the content that is actually behind the surface. |
| A frozen capture of a scene that keeps changing | Correct for one instant, then wrong. |
| A platform material named glass that only blurs | The name is not the test. The moving-backdrop check is. |
| Distortion everywhere | Glass bends at the curved edge. A warped center makes labels unreadable. |

No specific algorithm is required. A physically derived refraction, a displacement technique, and a native material are all acceptable when they produce the behavior in section 1, and none of them is acceptable when they do not.

## 4. What the effect is made of

Describe the lens to yourself in these terms, then realize it with whatever the platform offers.

- **Shape.** A rounded rectangle, most often a full pill. The edge is a convex bevel; the interior is flat.
- **Bevel.** The band where bending happens. Its width is about half of the shape's shorter half-dimension, never less than 7 units and never more than 24. Inside the band, displacement is strongest at the outer edge and falls smoothly to nothing where the flat interior begins.
- **Displacement.** Each point in the bevel shows the backdrop from a position shifted along the edge's inward direction, as a convex lens would. The reference shift at the outer edge is 40 percent of the bevel width. Each material multiplies it by its own strength, listed in the design values; clear glass lands just under the reference and the lens just over.
- **Dispersion.** The red and blue components are shifted slightly less and slightly more than green, so high-contrast edges gain a thin fringe. Keep it under about 2 units wide on the clear material, and at zero in the flat interior.
- **Frost.** The backdrop is softened inside the lens by a material-specific radius, then covered with a translucent tint. Clear materials are lightly frosted; overlays are heavily frosted so their content reads over anything.
- **Light.** A bright rim along the top edge, a dimmer one along the bottom that takes its color from the backdrop nearby, and a soft highlight that brightens the part of the rim nearest the pointer or touch. On devices without a pointer, the highlight may respond to touch position or stay at a fixed upper position.
- **Shadow.** A soft contact shadow just outside the edge, scaled by the material's elevation.
- **Merging.** When two coupled lenses come closer than 6 units, their outlines blend into one continuous shape with a smooth neck, and the bevel follows the joined outline.
- **Adaptive ink.** The label color is chosen from the brightness of what is actually behind the lens, switching between dark ink and light ink so contrast stays at or above 4.5:1 as the backdrop changes. Where neither ink is enough, the tint deepens until one is.
- **Rest.** Rendering is driven by change. When the lens, the backdrop, and all springs are still, no frames are produced.

## 5. Give the lens something to bend

A lens can only bend edges, so a flat color or a smooth gradient looks the same with or without it. In order of preference:

1. **The product itself:** a photo, map, video, chart, canvas, or artwork that the person came for.
2. **Quiet artwork in the brand palette,** when there is no such content.

Three starting points for quiet artwork. Change the colors, angle, and scale so that no two products look alike.

- **Bands.** Broad diagonal planes of the brand's primary color in three or four steps from deep to pale, with one warm accent band, separated by crisp seams and a thin light line repeating every 130 units or so.
- **Contours.** A pale field crossed by two families of thin concentric rings, like a topographic map, in the brand's tertiary and a neighboring hue at about half opacity. Calm and technical.
- **Night grid.** For dark interfaces: a near-black blue field with two large soft glows in violet and blue toward opposite corners, under a fine grid of pale lines about 36 units apart.

Over flat tonal surfaces, skip clear glass and use tinted glass or a tonal control instead. A lens that travels in a tonal track is at home there, because the track gives it something to bend: the fill, the ticks, and the labels it passes over.

If the backdrop comes from somewhere the renderer is not permitted to read, such as media from another origin without permission, the lens cannot see it. Arrange for access, or serve the media from a place the renderer can read.

## 6. Spend the effect where it counts

- **One hero moment per screen.** Decide which control or card the eye should land on, and give it the best backdrop.
- **At least one signature motion per product,** chosen because a task needs it: a travelling lens to switch views, a merging droplet for an asynchronous commit, a liquid neck for a choice, a coupled stepper or lens thumb for a quantity.
- **Restraint everywhere else.** Glass covers well under a third of the screen. The area it covers is also the main driver of its cost.
- **Entrances belong to the glass element itself.** Animating a container around glass often cuts the lens off from its backdrop for the duration, and sometimes afterward.

## 7. Fallbacks and honesty

Some situations call for something other than glass. Handle them deliberately and say what you did.

- **Reduced transparency.** When a person has asked the system for less transparency, replace every glass surface with its solid form from the [design values](./design-values.md). Keep shape, spacing, and behavior.
- **Reduced motion.** When a person has asked for less motion, state changes take effect immediately. No swell, lean, wobble, shake, or sweep. Position changes may use a short, non-bouncing fade or none at all.
- **A device that cannot bend live content.** Provide the same solid forms so the product remains usable, and disclose the limitation in your report. Do not substitute a blur and call it glass.
- **A device that bends live content too slowly.** Work through the order in the [performance guide](./performance.md) first. If the device still cannot keep up, give it the same solid forms and disclose it. Slowness is never a reason to substitute a blur.
- **No primary target can do it, or do it fast enough.** Stop and ask the user. The options are theirs: change the target, change the rendering route, or accept a tonal product that is not Google Liquid Glass. Do not decide this silently, and do not claim success.

A fallback is a correct, accessible product. It is not real glass, and reports must not describe it as such.
