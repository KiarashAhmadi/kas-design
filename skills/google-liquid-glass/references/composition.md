# Composition

How to arrange complete screens so they read as Google Material 3 Expressive and show real glass to advantage: where glass belongs, the adaptive shell, layering, spacing, and what good and bad compositions look like.

---

## 1. Where glass belongs

Do not guess. Structure is tonal; glass is for what floats and what is touched.

| Element | Material | Why |
| :--- | :--- | :--- |
| Page background | Tonal: surface | An airy canvas with a faint tint of the seed hue |
| Shell, sidebar, navigation rail, inspector | Tonal: surface container low | A calm structural anchor. Never glass. |
| Primary content pane | Tonal: surface container lowest, 24 radius | The signature elevated workspace sheet |
| Data cards, tables, forms, settings | Tonal card | Dense content needs crisp legibility. Never glass. |
| Floating top bar with no glass inside it | Bar glass, 64 tall | Shows scroll depth passing behind it |
| Floating bottom dock on small screens | Bar glass, full pill | A tactile floating anchor |
| Global search | Bar glass, 56 pill, with budding droplets | The steady anchor of the shell |
| Hero buttons and controls over rich visuals | Clear glass | Visible refraction, dispersion, and adaptive ink |
| Primary call to action, hero commit, floating action button | Tinted glass | High contrast over any surface |
| Selected-view indicator in tabs | Lens glass on a tonal track | A travelling lens |
| Hero, media, and AI cards | Card glass, 28 radius | Only over vivid imagery, maps, artwork, or canvases |
| Selects, menus, popovers, dialogs | Overlay glass | Float above the workspace and stay readable over anything |
| Notifications | Inverse surface, or overlay glass over rich backdrops | A recognizable confirmation queue |

Two absolutes: no glass on structural panes, and no glass inside glass.

The small lens in a control's thumb or knob belongs to the control, not to the surface it sits on. Where the control sits decides how it behaves:

- **On a tonal surface,** such as a settings card or a form, thumbs and knobs are lenses. The card stays tonal.
- **Repeated down a long list,** a thumb or knob rests in its solid form and turns to glass only while it is touched. The person gets the lens under their finger, and the list stays quiet.
- **Inside a glass surface,** such as a card, popover, or dialog, everything is solid: tonal or filled buttons, and thumbs and knobs in their solid forms. They keep their shape and their springs.

The solid forms are in the design values.

---

## 2. The adaptive shell

For workspaces, consoles, studios, and dashboards. Products that are mostly media or mostly a single canvas may instead run the content edge to edge with floating glass controls, which follows the same rules.

**Wide layouts.**

- The shell fills the viewport on a surface container low background.
- A top row, 64 tall, spans the full width: menu and brand at the leading edge, above the rail; a 56 search pill centered; theme and account actions at the trailing edge. The row has no surface of its own. The search pill and the group of trailing actions are separate pieces of bar glass, so no glass sits inside a glass bar. They stay in place while content scrolls beneath them.
- A navigation rail, 80 wide, runs down the leading edge. It expands in place to a 256 drawer. The primary creation action sits at its top.
- The main content sheet fills the rest: surface container lowest, 24 radius, 24 to 32 padding, with a 16 margin from the trailing and bottom edges. It rests just below the top row, and its scroll area reaches up behind the row, so the sheet slides beneath the glass as it scrolls. It scrolls on its own; the shell does not.
- An optional side panel sits at the trailing edge in surface container low.

Inside the content sheet, a typical page holds a headline, a tab track with a travelling lens, one vivid stage with a glass card or hero controls, and tonal cards and tables below.

**Small layouts, under 768 wide.**

- A single column. The rail becomes a floating bottom dock: bar glass, a full pill 64 tall, inset 16 from the sides and bottom, with items spread evenly.
- The content sheet runs to the side edges with a 20 radius on its top corners only, 20 by 16 padding, and enough bottom padding, about 96, to clear the dock.
- A top bar, where there is one, is a single pane of bar glass with a title and plain icon buttons. Search opens from one of them, and the pill takes the bar's place while it is open.
- A floating action button and any toasts sit above the dock, never over it.
- Row heights move up one step for touch. The 56 hero row stays as it is.

**Navigation items.**

- Resting: a 56 by 32 indicator area with no fill, an outlined icon in the on surface variant color, and a label medium caption beneath.
- Current: the indicator fills with the secondary container color as a pill, growing from the center on the fast spatial spring, and the icon becomes filled.

Design the small layout deliberately. It is a layout of its own, not the wide one compressed.

---

## 3. Layering

Whatever technique draws the glass, the visual order from back to front is always the same:

1. The canvas, backdrops, tonal shell, tonal cards, control tracks, and body content.
2. Glass on the page: cards, controls, and lenses, bending everything in layer 1 that lies behind them.
3. Labels and icons of glass controls, crisp and unaffected by the lens beneath them.
4. Fixed glass: the top bar, search pill, bottom dock, and floating action button, with their own labels. It bends the page as it scrolls beneath, including any glass from layers 2 and 3.
5. Overlays: menus, popovers, dialogs, toasts, and the page sweep. Overlay glass bends everything beneath it, fixed glass included.

Rules that follow from this:

- **Labels are never drawn through the lens.** The text and icons that belong to a glass control sit above the glass and stay sharp. What a moving lens passes over is backdrop, and bends: the instruction under a sliding thumb, or the neighboring tabs as the lens travels by.
- **Overlays see everything under them.** A menu that opens over a glass button frosts and bends that button, not just the page behind it.
- **A floating bar bends what scrolls beneath it,** continuously, as it scrolls.
- **No glass inside glass.** Fixed glass and overlays float above the page's glass; they are never set into it.

**Check that containers do not cut a lens off from its backdrop.** On most platforms, some container properties make a subtree render in isolation, into its own cached or offscreen layer: clipping groups, opacity below full, transforms, filters, and explicit isolation or rasterization. A lens inside such a container can lose access to what is really behind it and show a flat fill, a stale image, or nothing. The symptom is glass that stops reacting to the backdrop in one part of the screen. Keep the containers around glass plain, and put entrance animation on the glass element itself.

---

## 4. Spacing and coupling

Row heights and gaps are in the design values. Three points govern composition.

- **One height per row of controls.** A toolbar is 32, or 40, or 48 throughout. The one exception is the 56 search pill, which may stand taller than its companions; they still share one height.
- **Coupled or independent, never in between.** Controls that belong together as one liquid group, such as the two halves of a stepper, an action pill and its droplet, or the segments of a button group, sit 2 to 5 apart and, where they are glass, melt into one outline. Everything else sits at least 8 apart so unrelated actions never fuse.
- **Groups are farther apart than their members:** 16 to 24 between groups.

Scrolling belongs to panes, not to the whole shell. Let each scrollable pane size itself to the space that remains.

---

## 5. Staging backdrops for clear glass

Clear glass needs visual energy behind it so that refraction, dispersion, and rim color are visible at once.

1. **Stage it over the product's own imagery** where there is any: photos, maps, video, charts, artwork.
2. **Otherwise design a backdrop in the brand palette** with crisp geometry, so the rim visibly bends lines while the flat center stays calm. The real glass guide describes three starting points.
3. **Let adaptive ink protect contrast.** Do not fix white or black text on clear glass over changing imagery.
4. **Over flat tonal sheets, skip clear glass.** Use a filled, tinted, or tonal control, and a tonal card. Lenses in tonal tracks are fine: the track is their backdrop.

---

## 6. Good and bad compositions

**Good.**

- Tonal separation with optical accents: a content sheet at surface container lowest inside a shell at surface container low, with the search pill, tab lens, floating action button, and one media card providing the glass.
- A single vivid stage per screen, with the hero control over it.
- Standalone toolbar buttons 8 or more apart; a stepper's halves under 6 apart and visibly joined.
- Panes that scroll independently beneath a fixed glass bar.

**Avoid.**

- Wrapping whole sidebars, canvases, or tables in glass, or nesting a glass card in a glass card.
- Glass on every row of a long list, or on anything repeated many times down a scrolling page. Use tonal items there, with thumbs and knobs that turn to glass only when touched.
- Clear glass over a plain white or flat tonal sheet, where there is nothing to bend.
- Unrelated buttons close enough to melt together.
- Mixed control heights on one row.
- Containers that isolate their contents around glass.
- Any animation that runs continuously while the product is idle.
- Heavy weight and capital letters on every label.
