# Interaction patterns

The 22 patterns of Google Liquid Glass, described as needs, appearance, behavior, and accessibility. They are descriptions, not components: build each one with the platform's own controls and conventions, and keep what is written here observable in the result.

Use the patterns the product's tasks call for. Sizes are logical units. Keyboard keys are named for platforms that have a keyboard; elsewhere, provide the platform's equivalent, such as switch control, a remote, or assistive gestures.

Shared behavior for everything interactive:

- State layers, focus ring, and disabled treatment follow the design values.
- Every control shows state layers and a ripple. Glass controls also swell on hover, lean toward the pointer, compress on press with a pill-to-squircle corner morph, and spring back.
- Glass named here takes its solid form when the control sits inside another glass surface, as the composition guide describes.
- Every control has an accessible name. Icon-only controls carry a text name that is not shown.
- Labels are in sentence case.
- State changes that are not obvious from focus are announced politely to assistive technology.

---

## Actions and navigation

### 1. Press: button

- **Need.** A single action or a link.
- **Appearance.** A full pill, 40 tall by default, 32 small, 48 large, with 20 horizontal padding, an optional leading icon, an 8 gap, and a label large in weight 500. Five emphasis levels: filled in the primary color; tonal in the secondary container color; clear glass over rich backdrops; outlined; and text only. Two further forms: tinted glass in the primary color, and destructive in the error color. Icon-only buttons are circles, as wide as the row is tall.
- **Behavior.** Full tactile response on glass variants. A ripple from the point of contact. Toggle buttons show a pressed state with a filled icon.
- **Accessibility.** Activates with Enter and Space. Toggle buttons expose whether they are pressed.
- **Composition.** One filled button per group of actions. Independent buttons at least 8 apart, with one height per row.

### 2. Create: floating action button

- **Need.** The screen's primary creation action, such as compose or add.
- **Appearance.** Tinted glass in the primary container color. Compact: a 56 square with a 16 radius and one icon. Extended: a 56 pill with the icon, a 12 gap, and a label.
- **Behavior.** The extended form may collapse to compact as content scrolls, and expand again at the top. Pressing brings the corners toward 20 from either form: the compact one softens, the extended one tightens.
- **Accessibility.** Always has a text name, including when collapsed.
- **Composition.** One per screen, anchored at the bottom trailing corner, above the dock where there is one, or at the top of the navigation rail.

### 3. Commit: action pill

- **Need.** The single important asynchronous action on a screen, such as deploy, publish, or export.
- **Appearance.** A tinted glass pill, 48 tall and at least 112 wide, with an icon and a label. It holds a small glass droplet, 40 across, that stays merged and out of sight until there is work to show.
- **Behavior.** Four states: idle, working, succeeded, failed. On activation the droplet buds from the pill, joined by a liquid neck, and shows progress while the label changes to the present participle, such as Deploying. On success the droplet merges back, the pill takes the tertiary color, the label confirms, and the pill returns to idle. On failure the pill shakes briefly, takes the error color, and offers a retry, which stays until the person acts on it.
- **Accessibility.** While working it is marked busy and does not accept activation again, but keeps focus. Each state change is announced.
- **Composition.** At most one per screen.

### 4. Share: connected button group

- **Need.** Two to five closely related actions: a toolbar cluster, a segmented choice, or a split button.
- **Appearance.** Segments in one row with a 2 gap, 4 padding around the group. Outer corners are full; inner corners are 8. The selected segment becomes a full pill in the secondary container color, and its icon fills.
- **Behavior.** Over rich backdrops the segments are coupled glass that melts into one outline, with the selected segment tinted. Single selection, multiple selection, or plain actions.
- **Accessibility.** Exposed as a toolbar or a radio group as appropriate. One stop in the focus order; arrow keys move between segments, Home and End jump to the ends.

### 5. Travel: tabs with a travelling lens

- **Need.** Switch between two to five views, ranges, or modes in place.
- **Appearance.** A tonal pill track with 4 padding. Tabs are 32 tall with 16 horizontal padding, an optional icon, and a one or two word label in weight 500. A lens sits behind the selected label, which stays crisp above it.
- **Behavior.** On selection the lens glides to the new tab on the default spatial spring, stretching in the direction of travel in proportion to its speed and settling with a slight overshoot. The lens bends the track and the labels it passes on the way.
- **Accessibility.** A tab list with tabs and panels. Arrow keys move and select, Home and End jump. The selected tab is exposed as selected.

### 6. Tag: badge and filter chip

- **Need.** A short status, a count, or a filter that can be toggled or removed.
- **Appearance.** A full pill with 12 horizontal padding, 28 tall for a badge and 32 for a filter chip, label medium in weight 500, with an optional leading dot or icon. Tonal by default in the color role that matches its meaning; clear glass when it sits over rich media. Counts use tabular numerals.
- **Behavior.** Status badges are static. Filter chips toggle with the fast spatial spring and show a check or filled icon when on. Dismissible chips have a small remove control.
- **Accessibility.** Filter chips are toggle buttons that expose their state. The remove control is named for what it removes.
- **Copy.** One or two words.

### 7. Confirm: slide to confirm

- **Need.** Approval of a high-stakes action that cannot be undone.
- **Appearance.** A tonal pill track, 56 tall, 240 to 420 wide, with 4 padding, an instruction label centered in it, and a 48 lens thumb at the leading end. Destructive actions use the error color roles.
- **Behavior.** The thumb follows the drag, magnifying and bending the label as it passes over. The track fills behind it. Released before the end, it springs back elastically. Carried to the end, it locks, the label confirms, and the action runs once.
- **Accessibility.** Fully operable without dragging: focus the control and confirm with Enter or Space, or move with the arrow keys and End. Instructions are exposed to assistive technology and completion is announced.

### 8. Hold: glass card and tonal card

- **Need.** A container for grouped content.
- **Appearance.** Two kinds. The glass card is card glass with a 28 radius and 24 padding, and it exists only over rich backdrops: imagery, maps, artwork, or canvases. The tonal card has a 20 radius and 20 padding, for dashboards, tables, settings, and forms. It is one step away from what it sits on: surface container low on a content sheet, surface container lowest on the shell.
- **Behavior.** Non-interactive cards do not move. Interactive cards respond as one large control. A glass card's upper rim follows the pointer.
- **Accessibility.** An interactive card is a single link or button with a clear name.
- **Composition.** Never a glass card inside a glass card. Controls inside a glass card are solid.

---

## Inputs and controls

### 9. Flip: switch

- **Need.** An immediate on or off setting.
- **Appearance.** A tonal pill track, 56 by 32, with a lens knob inset by 4 and a visible text label beside it. The track fills with the primary color when on.
- **Behavior.** The knob travels on the fast spatial spring, stretching horizontally while moving or dragged, and bends the track edge and color beneath it. It can be dragged or tapped.
- **Accessibility.** Exposed as a switch with its state. Toggles with Space and Enter. Always has a visible label. Touch target at least 44 tall.

### 10. Tick: checkbox

- **Need.** Select several options, including a partly selected state for a parent.
- **Appearance.** A 20 square box with a 4 radius inside a 44 touch target, with a visible label. Unchecked: a 2 outline. Checked or mixed: filled in the primary color with a check or a dash.
- **Behavior.** The mark draws itself as a stroke. Pressing produces a brief refractive bloom around the box. The fill uses an effects spring; the mark uses a spatial one.
- **Accessibility.** Exposed as a checkbox with checked, unchecked, or mixed. Toggles with Space.

### 11. Slide: slider and counter

- **Need.** Adjust a continuous value, or a stepped count.
- **Slider appearance.** A tonal track 10 tall, filled in the primary color up to the value, with a lens thumb 28 by 24 and a label above. While adjusting, a small bubble shows the value in tabular numerals.
- **Slider behavior.** The thumb magnifies the track beneath it, tilts slightly with drag speed, and settles on release.
- **Slider accessibility.** Exposed as a slider with minimum, maximum, current value, and a readable value text. Arrow keys step, Page Up and Page Down step further, Home and End jump.
- **Counter appearance.** A decrease button and an increase button, each a 40 glass circle, coupled 4 apart so they melt into one outline, with the value in tabular numerals beside the pair.
- **Counter behavior.** Digits roll in the direction of change. At a limit, the corresponding button is disabled and the value gives a small rubber-band nudge.
- **Counter accessibility.** Exposed as a spin button with its range. Arrow keys step. The two buttons are named for what they do.

### 12. Type: text field

- **Need.** One line of text.
- **Appearance.** 56 tall with a 12 radius. Outlined, or filled as a tonal well. The label is always visible: it rests inside the empty field and floats to the top at 75 percent size when focused or filled. Optional helper text and character count below.
- **Behavior.** When there is text, a small droplet buds at the trailing end to clear it, tonal by default and clear glass when the field sits over rich media, and merges back when the field is empty. On a validation error, the field shakes with a short damped motion, takes the error color, and shows the message with an error icon.
- **Accessibility.** The label is a real label, never a placeholder alone. Errors mark the field invalid and are associated with it so they are read with it. The clear control is named.

### 13. Search: search pill

- **Need.** Find anything from one place.
- **Appearance.** A bar glass pill, 56 tall, with a leading search icon, the query, and trailing actions. Scope filters appear as small droplets that bud from the pill. Results appear in an overlay glass list beneath it.
- **Behavior.** Focusing expands the pill on the slow spatial spring and buds the scope droplets, which melt into the pill's outline. Choosing a scope tints its droplet. Results update as the person types and can be traversed without leaving the field.
- **Accessibility.** A search landmark containing a combo box that exposes whether results are open and which one is active. Arrow keys move through results, Enter chooses, Escape closes. A keyboard shortcut, commonly slash or the platform's command key with K, focuses it.

### 14. Roll: reel picker

- **Need.** Pick a date, time, or option by flicking through values.
- **Appearance.** One or more tonal drum columns, five rows visible at 40 each, with a lens bar across the center row. Values use tabular numerals. Rows fade and shrink toward the top and bottom, and bend as they roll under the rim of the bar. The value that lands in the center is drawn above the glass, crisp and slightly enlarged, as if magnified.
- **Behavior.** Columns scroll with momentum and snap to a row with a spring. Dependent columns, such as the days of a month, adjust when another column changes.
- **Accessibility.** Each column is a list of options with one selected. Arrow keys step, Page Up and Page Down step further, Home and End jump. The full selected value is announced when it changes.

---

## Overlays and transitions

All anchored overlays share one positioning behavior: they open beside their trigger, flip to the other side when there is no room, stay within the viewport, enter from the trigger's edge on a spatial spring, and close on Escape or on activation outside them, returning focus to the trigger.

### 15. Choose: select

- **Need.** Pick one option from six or more. For fewer, use a connected button group.
- **Appearance.** A pill trigger, 40 tall, showing the current value and a chevron. The options open in an overlay glass list with a 16 radius, 8 padding, and rows at least 40 tall with an 8 radius. The selected option carries a check.
- **Behavior.** As the list opens, it stays joined to the trigger by a liquid neck that stretches, thins, and parts. Typing jumps to matching options.
- **Accessibility.** A combo box with a list of options and a selected one. Arrow keys move, Enter chooses, Escape closes and returns focus to the trigger.

### 16. Command: menu

- **Need.** Run a command from a list attached to a trigger, or from a context menu.
- **Appearance.** An overlay glass list, 204 to 320 wide, with a 16 radius. Items are at least 40 tall with a leading icon, a label in weight 500, and an optional trailing shortcut in muted ink. Separators group items. Checkable items show their state. Destructive items use the error color.
- **Behavior.** Opens from the trigger, or at the pointer for a context menu. Submenus open to the side on hover or with the arrow key.
- **Accessibility.** A menu of menu items. Arrow keys move, Home and End jump, the right arrow opens a submenu and the left arrow closes it, Enter activates. Context menus also open from the keyboard.
- **Copy.** Commands are verbs in sentence case.

### 17. Unfold: popover

- **Need.** Richer controls or details beside a trigger, without blocking the page.
- **Appearance.** An overlay glass panel with a 20 radius and 20 padding, 240 to 380 wide, with a title medium heading and its content.
- **Behavior.** Lighter than a dialog: no scrim, and the page stays visible and bends beneath it.
- **Accessibility.** Focus moves into the popover on opening and returns to the trigger on closing. The trigger exposes whether it is open.

### 18. Rise: dialog

- **Need.** A focused decision or a short form.
- **Appearance.** Overlay glass, up to 448 wide, with a 28 radius and 24 padding, centered over a scrim. A headline small title, body medium text, and actions at the bottom.
- **Ergonomics.** Actions align to the trailing edge with an 8 gap. The dismissal, as a text button, comes before the primary action, which is filled, or in the error color when destructive. The primary action names what it does, such as Delete draft or Archive workspace. Never Yes and No, and never centered stacked actions.
- **Behavior.** Rises on the default spatial spring while the scrim fades on the slow effects spring. For actions that are easy to undo, skip the dialog and use a toast with an undo action instead. For high-stakes actions that cannot be undone, use slide to confirm.
- **Accessibility.** Modal: focus is contained within it, Escape cancels, and focus returns to where it was. Destructive confirmations are exposed as alert dialogs. Title and description are associated with the dialog.

### 19. Expand: accordion

- **Need.** Reveal detail progressively, as in questions, release notes, or inspector sections.
- **Appearance.** A stack of tonal tiles with an 8 radius between neighbors and 20 at the outer corners. Each header is at least 56 tall with a title in weight 500 and a chevron.
- **Behavior.** Opening a tile parts it from its neighbors with a gap, rounds its corners, and raises it, over rich backdrops into card glass. The panel's height follows the slow spatial spring, and the chevron turns. One tile open at a time, or several.
- **Accessibility.** Each header is a button that exposes whether its panel is expanded and which panel it controls. Arrow keys move between headers, Home and End jump.

### 20. Arrive: toast stack

- **Need.** Confirm a completed action without interrupting, and offer to undo it.
- **Appearance.** A stack anchored at the bottom leading corner, up to 388 wide and 24 from the edge; on small layouts it is centered above the dock and any floating action button. Each toast has a 16 radius and 12 by 16 padding, with a title, an optional description, and an optional action. It sits on the inverse surface with the action in inverse primary, or on overlay glass over rich backdrops with the action in primary. Up to three are visible, the older ones peeking about 12 behind the newest.
- **Behavior.** A new toast springs in and the stack shifts back. Glass controls nearby may lean by an almost imperceptible amount as it lands; the page itself holds still, so no lens is cut off from its backdrop. Hovering fans the stack out and pauses dismissal. Toasts dismiss after about 4.5 seconds, or by swiping. Error toasts stay until dismissed or acted upon.
- **Accessibility.** Announced politely as status; errors are announced as alerts. The action is reachable by keyboard, and dismissal timing pauses while focus is inside.

### 21. Browse: carousel

- **Need.** Move through a set of cards or media.
- **Appearance.** A row of slides, tonal or media, with previous and next controls, clear glass over media and tonal otherwise, each a 40 circle, and a row of 8 dots in which the current one stretches into a small pill.
- **Behavior.** Drag or swipe with momentum, snapping to a slide with a spring and a slight overshoot. May wrap from the last slide to the first, but never advances by itself.
- **Accessibility.** Exposed as a carousel with a name. Previous and next are named buttons, arrow keys move between slides, and the current position is announced, such as slide 2 of 5.

### 22. Sweep: page sweep

- **Need.** Mark a change of place, workspace, or theme.
- **Appearance.** A translucent veil in Google's four colors, blue, red, yellow, and green, that crosses the view as a diagonal band of liquid glass, wide enough to cover all of it, bending the page beneath.
- **Behavior.** Lasts about 860 milliseconds. The veil arrives on the slow spatial spring, with its overshoot falling outside the view, and leaves on the same spring. The change itself, such as the new route or theme, is applied at the midpoint, when the whole view lies beneath the veil. It is seen through color and bending glass, not hidden, so it reads as the page turning rather than cutting. Direction is chosen to match the navigation.
- **Accessibility.** An optional short message, such as Switching to dark theme, is announced. With reduced motion requested, the sweep is replaced by an immediate change or a brief neutral cross-fade.
- **Composition.** Reserved for significant transitions. Not for every navigation.
