# Component Cookbook — Google Liquid Glass

Every component owns **one clear verb** (preserving Liquid Glass UI's zero-overlap discipline) while adopting **Google Material 3 Expressive** visual hierarchy, sentence-case UX writing, and accessibility conventions.

All snippets work in plain HTML + `tokens.css` + `glass-motion.js`, and map 1:1 to React/Vue/Svelte/Tailwind CSS v4.

---

## 1. Press — Buttons (5 Emphasis Tiers)

**Use for:** Single actions and CTA links. Always pick the lowest emphasis tier that still communicates hierarchy.
**Not for:** Toggling view modes (use Travelling Lens Tabs) or grouping 3+ toolbar tools (use Connected Button Group).

| Emphasis | Class | When to Use |
| :--- | :--- | :--- |
| **Highest (1 per view)** | `.glg-btn .glg-btn-filled` | Primary commit CTA (`Create project`, `Save changes`, `Share`) |
| **High (over media)** | `.glg-btn .glg-btn-glass` | Action floating directly over imagery, gradients, video, or map canvas |
| **Medium** | `.glg-btn .glg-btn-tonal` | Secondary meaningful actions (`Export`, `Invite team`, `Duplicate`) |
| **Low-Medium** | `.glg-btn .glg-btn-outlined` | Supporting actions needing a clear boundary (`Compare`, `Filter`) |
| **Lowest** | `.glg-btn .glg-btn-text` | Dialog cancellations (`Cancel`), inline card links (`Learn more`) |
| **Destructive** | `.glg-btn .glg-btn-error` | Final irreversible confirmation (`Delete project`, `Revoke key`) |

```html
<button class="glg-btn glg-btn-filled" data-glg-ripple>
  <span class="material-symbols-rounded" aria-hidden="true">add</span>
  New workspace
</button>

<button class="glg-btn glg-btn-tonal" data-glg-ripple>Share</button>

<!-- Only use Clear Glass over vivid backdrops, photography, or gradients -->
<button class="glg-btn glg-btn-glass" data-glg-ripple data-glg-specular>
  <span class="material-symbols-rounded" aria-hidden="true">play_arrow</span>
  Watch overview
</button>
```

**UX & Accessibility Rules:**
- **Sentence case always** (`Create report`, not `Create Report` or `CREATE REPORT`).
- Match heights across any horizontal row (`32px sm`, `40px md`, `48px lg`).
- Keep `≥ 8px` gap between standalone buttons.
- Icon-only buttons (`class="glg-btn glg-btn-icon"`) **must** include `aria-label` and a tooltip on hover/focus.

---

## 2. Commit — Async Action Pill (`GlassActionPill`)

**Use for:** The single hero async commit on a screen (`Deploy`, `Publish`, `Send invite`) where progress and confirmation live directly on the control.
**Not for:** Instant local UI actions or multiple buttons per view (limit to **1 per screen**).

- **Idle:** Filled primary tinted glass pill (`rounded-full`) with leading or trailing icon.
- **Pending:** Sets `aria-busy="true"` and `aria-disabled="true"` (preserves focus), morphs smoothly to `rounded-xl` (`12px`), swaps icon to a clean circular Material indeterminate spinner, announces status via `role="status"` live region (`Deploying…`).
- **Success:** Transitions to `--md-sys-color-tertiary` tinted glass with `check_circle` (`FILL 1`) and `Deployed` label, then resets after `2400ms` if repeatable.
- **Error:** Returns to idle with error snackbar or inline retry label — never leaves the user trapped in a spinner.

---

## 3. Create — Glass FAB (`GlassFAB`)

**Use for:** The single most frequent creation action on a Google Workspace-style app (`Compose`, `New`, `Add item`), pinned at bottom-end (`24px` inset) or at the top of a Navigation Rail.

```html
<button class="glg-fab" data-glg-ripple aria-label="Compose message">
  <span class="material-symbols-rounded" aria-hidden="true">edit</span>
  <span>Compose</span>
</button>
```

- Standard FAB: `56px × 56px`, `16px` corner radius (`--glg-shape-lg`), tinted `primary-container` glass.
- Extended FAB: `56px` height, `16px` corner radius, `16px` leading / `20px` trailing padding, collapses cleanly to icon-only on scroll down.

---

## 4. Travel — Travelling Glass Lens Tabs (`GlassTabs`)

**Use for:** Switching views, timeframes, or layout modes in place (`Day / Week / Month`, `Overview / Activity / Settings`) — 2 to 5 concise options.
**Not for:** Full page route navigation (use Navigation Rail) or 6+ options (use Select or scrollable Tabs).

```html
<div class="glg-tabs" role="tablist" aria-label="Timeframe" data-glg-tabs>
  <button class="glg-tab" role="tab" aria-selected="true" data-glg-ripple>
    <span class="material-symbols-rounded" aria-hidden="true">today</span>
    Day
  </button>
  <button class="glg-tab" role="tab" aria-selected="false" data-glg-ripple>
    <span class="material-symbols-rounded" aria-hidden="true">date_range</span>
    Week
  </button>
  <button class="glg-tab" role="tab" aria-selected="false" data-glg-ripple>
    <span class="material-symbols-rounded" aria-hidden="true">calendar_month</span>
    Month
  </button>
</div>
```

- `glass-motion.js` automatically injects `.glg-tabs-lens` and glides it across options using `--glg-spring-spatial-default` (`431ms`, gentle `1.015` settle) while also wiring `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard navigation.
- Active tab icon automatically shifts from `FILL 0` → `FILL 1`.

---

## 5. Share — Connected Button Group (`ConnectedButtonGroup`)

**Use for:** 2 to 5 closely related formatting, view, or toolbar actions (Align Left/Center/Right, Undo/Redo, Split Action).
**Rules:**
- Outer ends carry `rounded-full`; inner adjacent corners carry `8px` (`--glg-shape-sm`), separated by a `2px` gap.
- Active/selected item morphs all four corners to `rounded-full` with `secondary-container` fill.
- Implement roving `tabindex` (`role="toolbar"` + `aria-label`).

```html
<div class="glg-btn-group" role="toolbar" aria-label="Text alignment">
  <button class="glg-btn glg-btn-icon" aria-pressed="true" aria-label="Align left" data-glg-ripple>
    <span class="material-symbols-rounded" aria-hidden="true">format_align_left</span>
  </button>
  <button class="glg-btn glg-btn-icon" aria-pressed="false" aria-label="Align center" data-glg-ripple>
    <span class="material-symbols-rounded" aria-hidden="true">format_align_center</span>
  </button>
  <button class="glg-btn glg-btn-icon" aria-pressed="false" aria-label="Align right" data-glg-ripple>
    <span class="material-symbols-rounded" aria-hidden="true">format_align_right</span>
  </button>
</div>
```

---

## 6. Search — Google Glass Search Pill (`GlassSearchPill`)

**Use for:** Primary global or workspace search in the Top App Bar.

```html
<search class="glg-search" role="search">
  <span class="material-symbols-rounded" style="color: var(--md-sys-color-on-surface-variant)" aria-hidden="true">search</span>
  <input type="search" placeholder="Search files, people, and projects" aria-label="Search workspace" />
  <button class="glg-btn glg-btn-icon glg-btn-sm glg-btn-text" aria-label="Filter options" data-glg-ripple>
    <span class="material-symbols-rounded" aria-hidden="true">tune</span>
  </button>
</search>
```

- `56px` tall (`--glg-row-xl`), `max-width: 720px`, `rounded-full`.
- On focus, elevates smoothly via `--glg-spring-effects-default` to `surface-container-lowest` with a subtle primary ring; optional results sheet opens directly underneath in `.glg-glass-overlay` (`28px` radius).

---

## 7. Hold — Tonal Cards vs. Frosted Glass Cards

**Critical Material Discipline:**
- **Structured App Data (dashboards, lists, forms, settings, metrics on plain canvas):** Use a **Tonal Card** (`.glg-surface-lowest` with `border-radius: 20px–24px` on a `surface-container-low` canvas, or `1px solid var(--md-sys-color-outline-variant)` for outlined cards). **Do not use glass here.**
- **Hero Media / Vivid Canvas / Ambient Gradients / Maps:** Use **`.glg-glass-card`** (`28px` radius, `78%/68%` tonal tint, `12px` blur, crisp top specular highlight). Cards stay stationary on hover unless the entire card is a clickable navigation link (in which case shift elevation subtly with `--glg-spring-effects-default`, never wobble).

---

## 8. Rise — Material Frosted Glass Dialog (`GlassDialog`)

**Google Material Adaptation (Replaces Apple HIG Alert Pattern):**
- Container: `.glg-glass-overlay` (`28px` radius, `24px` padding, `min(448px, calc(100vw - 32px))` for standard dialogs, `320px–360px` for simple confirmations).
- Scrim: `--md-sys-color-scrim`, fading with `--glg-spring-effects-slow`.
- Entrance: scales from `0.94 → 1` with `--glg-spring-spatial-default` while opacity fades in with `--glg-spring-effects-default`.
- Header: Optional `24px` Material Symbol above or leading the `24px` Headline Small title (`sentence case`).
- Supporting text: `14px` Body Medium in `--md-sys-color-on-surface-variant`, concise and direct.
- **Footer Actions (Trailing-Right Aligned):**
  - Place secondary dismissal (`Cancel`, `.glg-btn-text`) to the **left** of the primary confirmation (`.glg-btn-filled` or `.glg-btn-error`) at the **trailing end** (`justify-content: flex-end; gap: 8px`).
  - Use explicit verb labels (`Delete draft`, `Discard changes`, `Save`) — **never `Yes` / `No`**.
  - For undoable actions (e.g., archiving an item), skip the dialog entirely: perform the action immediately and show a **Glass Snackbar** with `Undo`.

```html
<dialog class="glg-glass-overlay" aria-labelledby="dlg-title" aria-describedby="dlg-desc"
  style="padding: 24px; max-width: 448px; width: calc(100% - 32px); border-radius: 28px;">
  <h2 id="dlg-title" class="glg-headline-small" style="margin: 0 0 12px;">Archive “Q4 launch”?</h2>
  <p id="dlg-desc" class="glg-body-medium" style="margin: 0 0 24px; color: var(--md-sys-color-on-surface-variant);">
    Team members can still view archived workspaces in read-only mode. You can restore it anytime from settings.
  </p>
  <div style="display: flex; justify-content: flex-end; gap: 8px;">
    <button class="glg-btn glg-btn-text" value="cancel" data-glg-ripple>Cancel</button>
    <button class="glg-btn glg-btn-filled" value="confirm" data-glg-ripple>Archive workspace</button>
  </div>
</dialog>
```

---

## 9. Arrive — Material Glass Snackbar (`GlassSnackbar`)

**Use for:** Low-friction confirmation of completed actions (`Draft saved`, `Link copied`, `Archived · Undo`).
- Anchored bottom-start (`24px` inset on desktop) or bottom-center (`16px` inset on mobile).
- Styled in inverse frosted glass: `background: color-mix(in srgb, var(--md-sys-color-inverse-surface) 90%, transparent)`, `color: var(--md-sys-color-inverse-on-surface)`, `backdrop-filter: blur(18px)`, `border-radius: 14px` (or `full` for single-line), action button in `--md-sys-color-inverse-primary`.
- Enters cleanly via `translateY(16px) → 0` (`--glg-spring-spatial-default`) without warping or leaning the underlying page.
- Never auto-dismisses an error snackbar that requires user intervention; uses `role="status"` (`aria-live="polite"`).

---

## 10. Type, Flip, Slide, Tick — Form Controls

### Text Field (`GlassField`)
- Prefer **Material Outlined** (`48px` compact / `56px` comfortable, `12px` corner radius, `1px solid var(--md-sys-color-outline)` → `2px solid var(--md-sys-color-primary)` on focus) or **Filled Tonal** (`surface-container-highest` with rounded top corners or `12px` container radius).
- Always render a visible `<label>` (never rely solely on `placeholder`), inline helper text (`12px` `on-surface-variant`), and crisp semantic error messaging (`--md-sys-color-error` border + leading `error` symbol + `aria-describedby` + `aria-invalid="true"`).

### Switch, Checkbox, Slider
- **Switch:** `52px × 32px` pill track (`surface-container-highest` + `outline` off → `primary` on). The thumb morphs in diameter (`16px` off → `24px` on → `28px` pressed lens) using `--glg-spring-spatial-fast`, with an optional `check` symbol inside the active thumb.
- **Checkbox:** `18px × 18px` visual box (`4px` radius) inside a `40px × 40px` touch target with circular state-layer hover halo.
- **Range Slider:** `4px` / `6px` rounded track (`secondary-container` inactive, `primary` active) with a crisp vertical pill handle (`4px × 28px` M3 Expressive stop-gap handle) or clear glass lens thumb while dragging, plus value bubble tooltip above the handle.

---

## 11. Choose & Unfold — Menus, Selects & Popovers

- Surface: `.glg-glass-overlay` (`16px` radius for menus/selects, `20px` for rich popovers), `8px` padding, `min-width: 180px`.
- Menu items: `40px`–`44px` tall, `8px` inner corner radius, `12px` horizontal padding, leading `20px` Material Symbol, trailing muted keyboard shortcut (`⌘K`), `8%` hover state layer, and `secondary-container` fill on the selected option.
- Enter from anchor edge with `scale(0.96) translateY(-4px) → scale(1) translateY(0)` using `--glg-spring-spatial-fast` (geometry) and `--glg-spring-effects-fast` (opacity). Always close on `Escape` and outside press, returning focus to the trigger.
