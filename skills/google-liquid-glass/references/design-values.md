# Design values

The numbers that give Google Liquid Glass its look and feel: color, type, shape, spacing, glass materials, elevation, and motion. They are reference values. Reproduce the visual result using the platform's own units, color handling, and text rendering, and substitute only where the platform or accessibility requires it.

Sizes are logical units: CSS pixels on the web, density-independent pixels on Android, points on Apple platforms.

---

## 1. Color

Structure comes from five tonal surface container steps that carry a faint tint of the seed hue, not from grey boxes and hairlines. The default seed is Google Blue, #0B57D0.

### Surface and structural roles

| Role | Light | Dark | Purpose |
| :--- | :--- | :--- | :--- |
| Surface | #F8FAFD | #0E1218 | App canvas |
| Surface dim | #D8DCE4 | #0A0D12 | Recessed backdrop |
| Surface bright | #FFFFFF | #353D4C | Brightest emphasis |
| Surface container lowest | #FFFFFF | #080B10 | Primary content sheets, and cards placed directly on the shell |
| Surface container low | #F3F6FC | #131820 | Shell, sidebars, navigation rail, and cards on a content sheet |
| Surface container | #EDF2FA | #181E28 | List groups, input wells |
| Surface container high | #E6ECF6 | #222936 | Segmented tracks, the solid form of most glass |
| Surface container highest | #DDE4F0 | #2C3545 | Highest emphasis wells, switch tracks |
| On surface | #1F1F1F | #E3E3E3 | Primary ink |
| On surface variant | #444746 | #C4C7C5 | Secondary ink, labels, resting icons |
| Outline | #747775 | #8E918F | Outlined buttons, field borders |
| Outline variant | #C4C7C5 | #444746 | Subtle dividers, used sparingly |
| Inverse surface | #303030 | #E3E3E3 | Toasts |
| Inverse on surface | #F2F2F2 | #303030 | Ink on toasts |
| Inverse primary | #A8C7FA | #0B57D0 | Action text on the inverse surface, such as Undo |
| Scrim | #0B1526 at 32% | #000000 at 54% | Behind dialogs |

### Interactive and semantic roles

| Role | Light | Dark | Purpose |
| :--- | :--- | :--- | :--- |
| Primary | #0B57D0 | #A8C7FA | Filled actions, focus rings, active links |
| On primary | #FFFFFF | #062E6F | Ink on primary |
| Primary container | #D3E3FD | #0842A0 | Floating action button, featured chips |
| On primary container | #041E49 | #D3E3FD | Ink in primary containers |
| Secondary | #00639B | #7FCFFF | Secondary accents |
| On secondary | #FFFFFF | #003355 | Ink on secondary |
| Secondary container | #C2E7FF | #004A77 | Tonal buttons, current navigation item, selected item in a button group |
| On secondary container | #001D35 | #C2E7FF | Ink in secondary containers |
| Tertiary | #146C2E | #6DD58C | Success, confirmation |
| On tertiary | #FFFFFF | #0A3818 | Ink on tertiary |
| Tertiary container | #C4EED0 | #0F5223 | Success badges and callouts |
| On tertiary container | #072711 | #C4EED0 | Ink in tertiary containers |
| Error | #B3261E | #F2B8B5 | Destructive confirmations, validation errors |
| On error | #FFFFFF | #601410 | Ink on error |
| Error container | #F9DEDC | #8C1D18 | Error alerts |
| On error container | #410E0B | #F9DEDC | Ink in error containers |

### Dynamic color from any seed

A product with its own brand color keeps it. Derive the full light and dark palette from the seed in a perceptually uniform space with separate lightness, chroma, and hue, such as OKLCH, so that every role keeps the lightness it has in the default palette while taking the seed's hue. For Google Blue, use the tables above as they are; the rules below carry their character to any other seed.

- **Hues.** Primary uses the seed hue. Secondary sits 16 degrees before it. Tertiary sits 115 degrees before it. Error is fixed near 26 degrees. Neutral surfaces use the seed hue at very low chroma. A seed with almost no chroma is treated as neutral, with a hue of 255 degrees for the faint tint.
- **Chroma.** Primary uses the seed's chroma, kept between 0.11 and 0.21. Secondary uses about 58 percent of that, between 0.05 and 0.12. Tertiary uses about 72 percent, between 0.08 and 0.16. Error uses about 0.18. In dark themes primary and error relax to about 40 percent of these values. Surfaces carry only a trace, rising with the container step: 0.005 to 0.018 in light themes, 0.012 to 0.031 in dark. Containers use roughly half the chroma of their parent color.
- **Lightness, light theme.** Primary, secondary, tertiary, and error 0.47 to 0.50. Their containers 0.91 to 0.92. Ink in containers 0.22 to 0.25. Surface 0.985; container low 0.973; container 0.96; container high 0.94; container highest 0.917; surface dim 0.894; container lowest and surface bright white. On surface 0.24; on surface variant 0.395; outline 0.565; outline variant 0.83. Inverse surface 0.31; inverse on surface 0.96; inverse primary 0.825.
- **Lightness, dark theme.** Primary, secondary, tertiary, and error 0.79 to 0.83. Ink on them 0.30 to 0.325. Their containers 0.385 to 0.42; ink in containers 0.91 to 0.92. Surface 0.18; surface dim 0.16; container lowest 0.15; container low 0.21; container 0.235; container high 0.28; container highest 0.33; surface bright 0.36.
- **Contrast pass.** After generating, check every ink against its background and move the ink's lightness until the pair reaches at least 4.5:1. Aim slightly above, about 4.65:1, for inks on colored fills, and 7:1 or more for primary ink on surfaces. Map any color that falls outside the display's gamut back by reducing chroma, keeping hue.

Reference seeds:

| Seed | Color | Character |
| :--- | :--- | :--- |
| Google Blue, the default | #0B57D0 | Signature Workspace cool blue |
| Gemini violet | #6555EB | Indigo-violet for AI workspaces |
| Emerald | #146C2E | Nature, sustainability |
| Amber | #B06000 | Warm editorial |
| Crimson | #C5221F | High-energy media |
| Teal | #006A6A | Calm clinical, analytics |

### Accent sets

- **Four-color sweep.** Blue #1A73E8, red #D93025, yellow #F9AB00, green #188038, in that order, as a translucent diagonal veil at about 115 degrees. Used only for the page sweep.
- **AI gradient.** #1A73E8 to #6555EB at the midpoint to #A855F7, at 135 degrees. Reserved for AI triggers, sparkle badges, and prompt inputs. Never ordinary navigation.

---

## 2. Glass materials

Six materials. Each is a combination of how strongly the rim bends the backdrop, how much the backdrop is frosted, what translucent tint covers it, and how high it floats. Rim refraction multiplies a reference shift of 40 percent of the bevel width at the outer edge; rim dispersion compares the materials in the same way. See the real glass guide for the bevel itself. Elevation is a level from section 3.

| Material | Use | Rim refraction | Rim dispersion | Frost radius | Tint, light | Tint, dark | Elevation |
| :--- | :--- | :-: | :-: | :-: | :--- | :--- | :-: |
| Clear | Hero buttons and chips over rich backdrops | 0.95 | 0.65 | 6.5 | White at 24% | #212938 at 34% | 2 |
| Lens | Travelling lenses, thumbs, knobs, focal bars | 1.15 | 0.78 | 4.5 | White at 18% | #29364A at 28% | 3 |
| Tinted | Primary calls to action, action pill, floating action button, over any surface | 0.75 | 0.35 | 8 | The control's color at 78% | The control's color at 78% | 1 |
| Card | Media and hero cards over rich backdrops | 0.68 | 0.42 | 11 | #FCFEFF at 46% | #212936 at 56% | 2 |
| Bar | Floating top bars, search pill, bottom dock | 0.62 | 0.34 | 12 | #F5F9FF at 56% | #1A212E at 62% | 1 |
| Overlay | Selects, menus, popovers, dialogs, search results, toasts over rich backdrops | 0.55 | 0.28 | 14 | #F2F7FC at 64% | #212938 at 68% | Overlay |

The tinted material takes the color of its role: primary for a call to action, primary container for the floating action button, secondary container for a selected item in a coupled group, tertiary for a commit that has succeeded, error for destructive actions.

Overall calibration, as a feel to match rather than parameters to copy: glass with a refractive index near 1.48, like crown glass; dispersion at a little under half of what would be physically exaggerated; highlights strong but never blown out; rim reflection of nearby color at about three quarters strength.

### Rim, border, and light

| Detail | Light | Dark |
| :--- | :--- | :--- |
| Top rim highlight | White at 85% | White at 24% |
| Top rim over a bright backdrop, adaptive | White at 88% | White at 32% |
| Bottom rim, beneath the color it picks up from the backdrop | Primary at 8% | Light primary at 8% |
| Hairline border | On surface at 9% | White at 12% |
| Stronger border, overlays | On surface at 16% | White at 22% |
| Inner glow | White at 55% | Light primary at 12% |
| Press ripple | White at 65% | Light primary at 28% |

### Adaptive ink

Measure the brightness of what is actually behind each clear, lens, card, bar, or overlay surface, and choose the ink from it. Over a bright backdrop: ink #1F1F1F, muted ink #444746. Over a dark backdrop: ink #F3F6FC, muted ink #C4C7C5. Tinted glass uses the ink paired with its color role. Whatever is chosen must reach 4.5:1 against the composited result. Over mid-tones neither ink does so by itself, so deepen the tint behind the label, only as far as needed, until one does.

### Solid forms

Every material has a solid form, used as the fallback, inside another glass surface, and for thumbs and knobs at rest in a long list. Same shape, same spacing, same springs, no transparency.

| Glass | Solid form |
| :--- | :--- |
| Clear, card, bar, overlay | Surface container high, with a thin outline in outline variant |
| Tinted | Its own role color at full strength with the paired ink, so a primary action still looks primary |
| Travelling lens, focal bar | Secondary container, with its paired ink |
| Slider and slide to confirm thumbs | Primary, or error when destructive |
| Switch knob | Outline when off, on primary when on |

---

## 3. Elevation

Two-layer soft shadows, tinted slightly toward navy in light themes and plain black in dark themes. Each layer is written as vertical offset, blur, and opacity.

| Level | Light | Dark | Use |
| :--- | :--- | :--- | :--- |
| 1 | 1 / 2 at 6%, plus 1 / 3 with 1 spread at 4% | 1 / 2 at 35%, plus 1 / 3 with 1 spread at 22% | Bars, tinted controls, resting tonal cards |
| 2 | 2 / 6 at 7%, plus 6 / 16 at 6% | 3 / 8 at 40%, plus 8 / 20 at 28% | Clear controls, glass cards |
| 3 | 4 / 12 at 8%, plus 16 / 36 at 10% | 6 / 16 at 45%, plus 18 / 40 at 36% | Lenses, raised and dragged elements |
| Overlay | 8 / 24 at 10%, plus 24 / 56 at 14% | 12 / 28 at 50%, plus 28 / 64 at 48% | Menus, popovers, dialogs, toasts |

Light shadow color is #0F172A for levels 1 to 3 and #0B1526 for overlays.

---

## 4. Typography and icons

### Families

- **Interface text:** Google Sans Flex, a variable family. Where it is unavailable, fall back in this order: Google Sans, Plus Jakarta Sans, Inter, Roboto, then the system's interface font.
- **Numbers, code, and measurements:** JetBrains Mono, then Roboto Mono, then the system monospace. Use tabular numerals wherever digits change in place, such as counters, sliders, timers, and reels, so the layout never jitters.
- **Icons:** Material Symbols Rounded.

All three are published as open fonts by Google Fonts. Load them the way the platform normally loads fonts.

### Variable axes

- **Weight, 300 to 700.** 400 for display, headline, and body. 500 for buttons, tabs, and labels. 600 only for deliberately emphasized pairs. Not heavy weight everywhere.
- **Optical size, 6 to 144.** Match the rendered size: 64 for large display, 48 for medium display, 24 for headlines, 14 to 16 for body and interface text.
- **Roundness, 0 to 100.** 20 for interface text, 30 to 35 for expressive display headings.
- **Grade, minus 50 to 100.** 0 in light themes, minus 15 in dark themes, which counters the glow of light text on dark backgrounds without changing layout.

Where the platform cannot set an axis, use the nearest static style.

### Type scale

| Role | Size | Line height | Weight | Tracking |
| :--- | :-: | :-: | :-: | :-: |
| Display large | 57, scaling down to 40 on small screens | 1.12 | 400 | -0.02 em |
| Display medium | 45, scaling down to 32 | 1.15 | 400 | -0.015 em |
| Headline large | 32 | 1.25 | 400 | -0.01 em |
| Headline small | 24 | 1.33 | 400 | 0 |
| Title large | 22 | 1.27 | 400 | 0 |
| Title medium | 16 | 1.5 | 500 | 0.005 em |
| Title small | 14 | 1.43 | 500 | 0.006 em |
| Body large | 16 | 1.5 | 400 | 0 |
| Body medium | 14 | 1.43 | 400 | 0 |
| Body small | 12 | 1.33 | 400 | 0 |
| Label large | 14 | 1.43 | 500 | 0.007 em |
| Label medium | 12 | 1.33 | 500 | 0.02 em |
| Label small | 11 | 1.45 | 500 | 0.03 em |

Sentence case on every button, heading, tab, menu item, and dialog. Keep prose to about 68 characters per line.

### Icons

Resting: outlined, weight 400, optical size 24. Selected, current, or pressed-on: filled, weight 500. The change is a quick effects transition, not a swap.

---

## 5. Shape

| Step | Radius | Used for |
| :--- | :-: | :--- |
| None | 0 | Full-bleed edges |
| Extra small | 4 | Checkboxes, micro tags |
| Small | 8 | Menu items, inner corners of a button group |
| Medium | 12 | Pressed target of a pill, compact cards, text fields |
| Large | 16 | Compact floating action button, menus, toasts |
| Large increased | 20 | Tonal cards, popovers, pressed floating action button |
| Extra large | 28 | Dialogs, glass cards; content sheets use 24 |
| Extra extra large | 48 | Hero banners, large media stages |
| Full | Half the height | Buttons, extended floating action button, search pill, tabs and their lens, switch, navigation pills |

Pressing a pill morphs its corners from full toward medium, 12, and back on release. A floating action button moves toward 20 instead. This is a spatial motion and may overshoot.

---

## 6. Spacing and rows

A 4 and 8 unit rhythm throughout. Only fine details inside a control, such as a track's thickness or the gap in a coupled group, step by 2.

| Row | Height | Controls |
| :--- | :-: | :--- |
| Compact | 32 | Small buttons, filter chips, tabs inside a 40 track |
| Default | 40 | Buttons, button groups, tab tracks, toolbars, counters, menu items |
| Prominent | 48 | Large buttons, the action pill, dialog footers, touch-first layouts |
| Hero | 56 | Search pill, floating action button, text fields, slide to confirm |

- One height per horizontal row of controls. Do not mix 32, 40, and 48 on the same toolbar. Only the 56 search pill may stand taller than its companions.
- Independent controls: at least 8 apart. Merging belongs to a group, not to distance alone, so an independent control that swells or leans toward its neighbor never fuses with it.
- Coupled controls meant to melt together: 2 to 5 apart, always under 6, and only inside a deliberate group.
- Between distinct groups: 16 to 24, and at least twice the gap inside a group.
- Padding inside cards, panes, and dialogs: 20 to 24. Content sheets: 24 to 32, or 20 by 16 on small layouts.
- Touch targets: at least 44 on touch devices, even when the visual is smaller.
- Dashboards and marketing layouts: centered, at most 1280 to 1440 wide.

---

## 7. Motion

Motion is produced by damped springs with real velocity, so an interrupted motion continues smoothly from where it is. Two families, never mixed:

- **Spatial springs** move geometry: position, size, scale, corner shape. They are underdamped and overshoot slightly.
- **Effects springs** change color, opacity, elevation, and state layers. They are critically damped and never overshoot.

### Spring values

Mass is 1 throughout. The damping ratio is included so the feel can be reproduced on platforms that express springs differently. Settle is the time until the motion stays within half a percent of its target.

| Tuning | Spring | Stiffness | Damping | Damping ratio | Approximate settle |
| :--- | :--- | :-: | :-: | :-: | :-: |
| Fluid, the default | Spatial fast | 460 | 24 | 0.56 | 430 ms |
| | Spatial default | 320 | 20 | 0.56 | 520 ms |
| | Spatial slow | 210 | 18 | 0.62 | 620 ms |
| | Effects fast | 620 | 49.8 | 1.0 | 300 ms |
| | Effects default | 380 | 39.0 | 1.0 | 380 ms |
| | Effects slow | 240 | 31.0 | 1.0 | 480 ms |
| Calibrated, for dense tools | Spatial fast | 520 | 36 | 0.79 | 320 ms |
| | Spatial default | 380 | 30 | 0.77 | 370 ms |
| | Spatial slow | 240 | 25 | 0.81 | 470 ms |
| | Effects fast | 660 | 51.4 | 1.0 | 290 ms |
| | Effects default | 420 | 41.0 | 1.0 | 360 ms |
| | Effects slow | 260 | 32.2 | 1.0 | 460 ms |

Which spring for what:

- **Spatial fast:** button morph, switch knob, checkbox, chips, small popovers.
- **Spatial default:** travelling lens, dialogs, menus, floating action button, toasts.
- **Spatial slow:** navigation drawers, search expansion, accordion parting, the page sweep.
- **Effects fast:** hover and focus state layers, icon fill, text color.
- **Effects default:** elevation, tint, surface fills.
- **Effects slow:** scrims, theme cross-fade, ripple fade.

### Tactile tuning

| Behavior | Fluid | Calibrated |
| :--- | :-: | :-: |
| Hover swell, scale | 1.032 | 1.012 |
| Wobble impulse on hover entry, relative | 1.45 | 0.42 |
| Lean toward the pointer, maximum | 6.5 | 2.0 |
| Press scale | 0.945 | 0.975 |
| Stretch along the direction of travel, per unit of normalized speed | 0.055 | 0.018 |
| Coupling distance for liquid merging | Under 6 | Under 6 |
| Pull between coupled neighbors | 3.2 | 1.2 |

On press, the control compresses slightly more vertically than horizontally, which reads as squash. On hover it swells and receives a small impulse so it wobbles once.

A stiffer tuning that removes the swell, lean, and stretch is not Google Liquid Glass. If a product needs less motion than calibrated, the person's reduced motion preference is the mechanism for it.

### Rest and reduced motion

When every spring has settled, nothing animates and nothing is redrawn until the next input or backdrop change. With reduced motion requested, spatial springs jump to their targets, and swell, wobble, lean, shake, and the sweep are disabled. Color and opacity may still fade briefly.

---

## 8. State layers and focus

| State | Overlay of the content color |
| :--- | :-: |
| Hover | 8% |
| Focus | 10% |
| Pressed | 10% |
| Dragged | 16% |

- **Focus indicator:** a 2 unit ring in the primary color, offset 2 units outside the control, shown for keyboard and equivalent navigation.
- **Disabled:** container at 12% of the on surface color, ink at 38% of it. Not a general fade of the whole control.
- **Press ripple:** a light wave from the point of contact that briefly brightens and bends the glass as it passes, fading with the slow effects spring.
