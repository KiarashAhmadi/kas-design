# Component Cookbook — Google Liquid Glass (22-Verb Kit)

Complete reference for **all 22 interaction verbs and 27 exported component/utility symbols** in `COMPONENT_VERBS`. Every component owns **one clear verb**, shares our zero-dependency ARIA/focus core (`resources/core/a11y.js`), runs full fluid physics by default, and renders through the shared Tiered Optical Engine (`webgl2` → `svg` → `css` → `solid`).

> **Install / Copy Verbatim:** Never rebuild these components from scratch.
> - **Vanilla / Vue / Svelte / Angular:** Load `resources/components/components.css`, then call `initGoogleLiquidGlass()` + `initAllComponents()` from `resources/core/index.js` and `resources/components/index.js`.
> - **React 19 + Tailwind v4:** Install verbatim via `npx shadcn@latest add https://kiarashahmadi.github.io/kas-design/r/<slug>.json` (or `all.json` for the complete kit).

### Global Bootstrap

```js
// Vanilla ES Modules (zero build required)
import { initGoogleLiquidGlass } from './resources/core/index.js';
import { initAllComponents } from './resources/components/index.js';

const stopEngine = initGoogleLiquidGlass(document, { tier: 'auto', preset: 'fluid' });
const stopComponents = initAllComponents(document);
```

```tsx
// React 19 + Tailwind v4
import { GlassProvider } from '@/components/google-liquid-glass';

export function Providers({ children }: { children: React.ReactNode }) {
  return <GlassProvider preset="fluid" tier="auto">{children}</GlassProvider>;
}
```

---

## Part A — Actions & Navigation (8 Verbs, 10 Components)

### 1. Press — `GlassButton`
- **shadcn slug:** `glass-button` (`npx shadcn@latest add https://kiarashahmadi.github.io/kas-design/r/glass-button.json`)
- **Use for:** Single actions or links across 5 Material 3 emphasis tiers (`filled`, `tonal`, `glass`/`clear`, `outlined`, `text`, plus `tinted` and destructive `error`), sizes `sm` (`32px`), `md` (`40px`), `lg` (`48px`).
- **Declarative HTML:**
```html
<button class="glg-btn glg-btn-filled" data-glg-component="button" data-variant="filled">
  <span class="material-symbols-rounded" aria-hidden="true">add</span>
  New workspace
</button>
<button class="glg-btn glg-btn-glass" data-glg-component="button" data-variant="glass">
  <span class="material-symbols-rounded" aria-hidden="true">play_arrow</span>
  Watch overview
</button>
```
- **Vanilla ES:** `const btn = GlassButton.mount(el, { variant: 'glass', size: 'md', fluid: true, toggle: false, onClick });`
- **React 19 JSX:**
```tsx
<GlassButton variant="filled" size="md" icon="add">New workspace</GlassButton>
<GlassButton variant="glass" size="md" icon="play_arrow">Watch overview</GlassButton>
<GlassButton variant="error" size="md">Delete draft</GlassButton>
```
- **ARIA & UX Copy:** Sentence case always (`Save changes`, not `SAVE CHANGES`). Icon-only buttons (`glg-btn-icon`) require `aria-label`. Keep `≥ 8px` gaps between standalone buttons; align heights within any row.

### 2. Create — `GlassFAB`
- **shadcn slug:** `glass-fab`
- **Use for:** The primary screen creation action (`Compose`, `New doc`, `Add`), `56px` squircle (`16px` corner radius) or Extended FAB pill that can collapse on scroll.
- **Declarative HTML:**
```html
<button class="glg-fab glg-fab-extended" data-glg-component="fab" data-extended="true" aria-label="Compose message">
  <span class="material-symbols-rounded" aria-hidden="true">edit</span>
  <span class="glg-fab-label">Compose</span>
</button>
```
- **Vanilla ES:** `const fab = GlassFAB.mount(el, { extended: true, tone: 'primary-container', pinned: false, onClick });`
- **React 19 JSX:**
```tsx
<GlassFAB icon="edit" label="Compose" extended onClick={handleCompose} />
```
- **ARIA & UX Copy:** Always provide `aria-label` when collapsed/icon-only. Limit to 1 primary FAB per screen.

### 3. Commit — `GlassActionPill`
- **shadcn slug:** `glass-action-pill`
- **Use for:** The single hero async commit on a screen (`Deploy → Deploying… → Deployed`) featuring an SDF `smin` budding droplet that merges smoothly during `loading`, turns `tertiary` on `success`, and shakes gently on `error`.
- **Declarative HTML:**
```html
<div class="glg-action-pill-wrap" data-glg-component="action-pill" data-state="idle">
  <button class="glg-action-pill" type="button">
    <span class="material-symbols-rounded glg-action-pill-icon" aria-hidden="true">rocket_launch</span>
    <span class="glg-action-pill-label">Deploy release</span>
  </button>
  <span class="glg-action-droplet" aria-hidden="true"></span>
</div>
```
- **Vanilla ES:**
```js
const pill = GlassActionPill.mount(el, {
  labels: { idle: 'Deploy release', loading: 'Deploying…', success: 'Deployed', error: 'Retry deploy' },
  onAction: async () => await deployRelease(),
});
// Programmatic control: pill.setState('loading'); pill.setState('success'); pill.reset();
```
- **React 19 JSX:**
```tsx
<GlassActionPill
  labels={{ idle: 'Deploy release', loading: 'Deploying…', success: 'Deployed' }}
  onAction={deployRelease}
/>
```
- **ARIA & UX Copy:** Max 1 per screen. Sets `aria-busy="true"` & `aria-disabled="true"` (preserving keyboard focus) during `loading` and announces state changes via `announce()` (`role="status"`).

### 4. Share — `GlassButtonGroup`
- **shadcn slug:** `glass-button-group`
- **Use for:** 2–5 closely related toolbar, segmented toggle, or split actions. Outer corners stay `rounded-full`; inner corners are `8px` (`2px` gap) and morph to `rounded-full` when active.
- **Declarative HTML:**
```html
<div class="glg-btn-group" role="toolbar" aria-label="Text alignment" data-glg-component="button-group" data-selection="single">
  <button class="glg-btn glg-btn-icon" data-value="left" aria-pressed="true" aria-label="Align left">
    <span class="material-symbols-rounded" aria-hidden="true">format_align_left</span>
  </button>
  <button class="glg-btn glg-btn-icon" data-value="center" aria-pressed="false" aria-label="Align center">
    <span class="material-symbols-rounded" aria-hidden="true">format_align_center</span>
  </button>
  <button class="glg-btn glg-btn-icon" data-value="right" aria-pressed="false" aria-label="Align right">
    <span class="material-symbols-rounded" aria-hidden="true">format_align_right</span>
  </button>
</div>
```
- **Vanilla ES:**
```js
const group = GlassButtonGroup.mount(el, { mode: 'connected', selection: 'single', cohesion: true });
el.addEventListener('change', (e) => console.log(e.detail.value));
```
- **React 19 JSX:**
```tsx
<GlassButtonGroup
  aria-label="Text alignment"
  value={align}
  onValueChange={setAlign}
  items={[
    { value: 'left', icon: 'format_align_left', label: 'Align left' },
    { value: 'center', icon: 'format_align_center', label: 'Align center' },
    { value: 'right', icon: 'format_align_right', label: 'Align right' },
  ]}
/>
```
- **ARIA & UX Copy:** Uses `role="toolbar"` + `attachRovingTabindex` (`ArrowLeft`/`ArrowRight`/`Home`/`End`). Active icons shift `FILL 0 → 1`.

### 5. Travel — `GlassTabs` & `GlassLens`
- **shadcn slug:** `glass-tabs` (includes both `GlassTabs` and standalone `GlassLens`)
- **Use for:** Switching 2–5 views, ranges, or modes in place (`Day / Week / Month`) with a spring-driven refractive travelling clear glass lens (`GlassLens`) that stretches dynamically with glide velocity.
- **Declarative HTML:**
```html
<div class="glg-tabs" role="tablist" aria-label="Timeframe" data-glg-component="tabs">
  <button class="glg-tab" role="tab" data-value="day" aria-selected="true">
    <span class="material-symbols-rounded" aria-hidden="true">today</span>
    Day
  </button>
  <button class="glg-tab" role="tab" data-value="week" aria-selected="false">
    <span class="material-symbols-rounded" aria-hidden="true">date_range</span>
    Week
  </button>
  <button class="glg-tab" role="tab" data-value="month" aria-selected="false">
    <span class="material-symbols-rounded" aria-hidden="true">calendar_month</span>
    Month
  </button>
</div>
```
- **Vanilla ES:**
```js
const tabs = GlassTabs.mount(el, { activation: 'automatic' });
el.addEventListener('change', (e) => console.log(e.detail.value));
// Standalone refractive travelling lens indicator:
const lens = GlassLens.create({ container: trackEl });
lens.moveTo(targetTabEl);
```
- **React 19 JSX:**
```tsx
<GlassTabs
  aria-label="Timeframe"
  value={range}
  onValueChange={setRange}
  tabs={[
    { value: 'day', label: 'Day', icon: 'today' },
    { value: 'week', label: 'Week', icon: 'date_range' },
    { value: 'month', label: 'Month', icon: 'calendar_month' },
  ]}
/>
```
- **ARIA & UX Copy:** Full WAI-ARIA `tablist`/`tab`/`tabpanel` keyboard navigation (`ArrowLeft`/`ArrowRight`/`Home`/`End`). Keep tab labels 1–2 concise sentence-case words.

### 6. Tag — `GlassBadge`
- **shadcn slug:** `glass-badge`
- **Use for:** Short sentence-case status indicators, selectable filter chips, dismissible tags, or tabular numeric counters.
- **Declarative HTML:**
```html
<span class="glg-badge glg-badge-tertiary" data-glg-component="badge" data-variant="tertiary">
  <span class="glg-badge-dot" aria-hidden="true"></span>
  <span class="glg-badge-label">Live</span>
</span>
```
- **Vanilla ES:** `const badge = GlassBadge.mount(el, { variant: 'tonal', selectable: true, dismissible: true, glass: false });`
- **React 19 JSX:**
```tsx
<GlassBadge variant="tertiary" dot>Live</GlassBadge>
<GlassBadge variant="tonal" selectable selected={isPinned} onSelectedChange={setIsPinned}>Pinned</GlassBadge>
```
- **ARIA & UX Copy:** Sentence case, 1–2 words max. Interactive filter chips render as `<button aria-pressed="true|false">` with visible dismiss button `aria-label="Remove <label>"`.

### 7. Confirm — `GlassSlideToConfirm`
- **shadcn slug:** `glass-slide-to-confirm`
- **Use for:** High-stakes irreversible confirmation (`Slide to purge production cache`, `Slide to wire transfer`) using a magnifying clear glass lens thumb with elastic snap-back if released early.
- **Declarative HTML:**
```html
<div class="glg-slide-confirm" data-glg-component="slide-to-confirm" data-label="Slide to deploy" data-confirmed-label="Deployed"></div>
```
- **Vanilla ES:**
```js
const slide = GlassSlideToConfirm.mount(el, {
  label: 'Slide to deploy',
  confirmedLabel: 'Deployed',
  destructive: false,
  onConfirm: () => triggerDeploy(),
});
```
- **React 19 JSX:**
```tsx
<GlassSlideToConfirm
  label="Slide to delete cluster"
  confirmedLabel="Cluster deleted"
  destructive
  onConfirm={handleDelete}
/>
```
- **ARIA & UX Copy:** Fully keyboard-operable (`Enter`/`Space` or `ArrowRight` / `End` to confirm) with screen-reader instructions and `announce()` status feedback.

### 8. Hold — `GlassCard` & `TonalCard`
- **shadcn slug:** `glass-card` (exports both `GlassCard` and `TonalCard`)
- **Use for:**
  - **`GlassCard`:** Hero KPI, media, or AI widgets floating **exclusively over rich backdrops, gradients, photography, or maps** (`[data-glg-backdrop]`).
  - **`TonalCard`:** Structured dashboards, tables, settings, and forms over tonal workspace canvases (**never glass**).
- **Declarative HTML:**
```html
<!-- Over rich backdrop only -->
<article class="glg-glass-card" data-glg-component="card" data-variant="frosted">
  <h3 class="glg-title-medium">Optical throughput</h3>
  <p class="glg-body-medium">60 fps active, 0% idle GPU.</p>
</article>

<!-- Structured workspace data (no glass) -->
<section class="glg-tonal-card glg-tonal-card-lowest" data-glg-component="tonal-card">
  <h3 class="glg-title-medium">Workspace quotas</h3>
  <p class="glg-body-medium">Clean M3 tonal elevation with zero backdrop-filter fatigue.</p>
</section>
```
- **Vanilla ES:** `GlassCard.mount(cardEl, { interactive: false })` and `TonalCard.mount(tonalEl, { level: 'lowest', interactive: true })`.
- **React 19 JSX:**
```tsx
<GlassCard variant="frosted" className="p-6">…</GlassCard>
<TonalCard level="lowest" className="p-6">…</TonalCard>
```
- **ARIA & UX Copy:** Never nest `GlassCard` inside `GlassCard`. Keep non-clickable cards stationary; interactive cards use semantic link/button semantics.

---

## Part B — Inputs & Controls (6 Verbs, 7 Components)

### 9. Flip — `GlassSwitch`
- **shadcn slug:** `glass-switch`
- **Use for:** Immediate on/off binary settings (`Dark theme`, `Auto-save`) with a magnifying clear glass lens knob that stretches horizontally during pointer drag or toggle.
- **Declarative HTML:**
```html
<div class="glg-switch" data-glg-component="switch" data-label="Adaptive glass tone" data-checked="true"></div>
```
- **Vanilla ES:** `const sw = GlassSwitch.mount(el, { label: 'Adaptive glass tone', checked: true, onChange: (checked) => {} });`
- **React 19 JSX:**
```tsx
<GlassSwitch label="Adaptive glass tone" checked={adaptive} onCheckedChange={setAdaptive} />
```
- **ARIA & UX Copy:** Native checkbox or `role="switch"` with `aria-checked`, Space/Enter toggle, and visible `<label>` (never icon-only without label).

### 10. Tick — `GlassCheckbox`
- **shadcn slug:** `glass-checkbox`
- **Use for:** Multi-select checklists and tri-state (`checked`, `unchecked`, `indeterminate`) table selection with animated SVG stroke draw and refractive press bloom.
- **Declarative HTML:**
```html
<div class="glg-checkbox" data-glg-component="checkbox" data-label="Include analytics export" data-indeterminate="false"></div>
```
- **Vanilla ES:** `const cb = GlassCheckbox.mount(el, { label: 'Include analytics export', checked: false, indeterminate: false, onChange });`
- **React 19 JSX:**
```tsx
<GlassCheckbox label="Include analytics export" checked={checked} indeterminate={isPartial} onCheckedChange={setChecked} />
```
- **ARIA & UX Copy:** `18px` visual box inside a `40px × 40px` touch target; syncs native `input.indeterminate` and `aria-checked="mixed"`.

### 11. Slide — `GlassSlider` & `GlassCounter`
- **shadcn slugs:** `glass-slider`, `glass-counter`
- **Use for:**
  - **`GlassSlider`:** Continuous numeric ranges (refraction, dispersion, volume) with a magnifying optical glass thumb, subtle velocity tilt, and floating tabular-nums value bubble.
  - **`GlassCounter`:** Stepped numeric quantities (seats, copies, zoom %) pairing `< 6px` cohesive liquid glass `-` / `+` buttons (`[data-glg-cohesion-item]`) with rolling tabular digits.
- **Declarative HTML:**
```html
<div class="glg-slider" data-glg-component="slider" data-label="Rim dispersion" data-min="0" data-max="100" data-value="45" data-unit="%"></div>
<div class="glg-counter" data-glg-component="counter" data-label="Team seats" data-min="1" data-max="50" data-value="8"></div>
```
- **Vanilla ES:**
```js
const slider = GlassSlider.mount(sliderEl, { min: 0, max: 100, step: 1, value: 45, label: 'Rim dispersion', onChange });
const counter = GlassCounter.mount(counterEl, { min: 1, max: 50, step: 1, value: 8, label: 'Team seats', onChange });
```
- **React 19 JSX:**
```tsx
<GlassSlider label="Rim dispersion" min={0} max={100} value={dispersion} onValueChange={setDispersion} unit="%" />
<GlassCounter label="Team seats" min={1} max={50} value={seats} onValueChange={setSeats} />
```
- **ARIA & UX Copy:** `GlassSlider` exposes `role="slider"`, `aria-valuemin/max/now/valuetext`, Arrow/PageUp/PageDown/Home/End keys. `GlassCounter` uses `role="spinbutton"` + `tabular-nums` so digits never jitter horizontally.

### 12. Type — `GlassInput`
- **shadcn slug:** `glass-input`
- **Use for:** Single-line form text entry (`outlined` or `filled` M3 tonal style) with persistent visible label, organically budding droplet clear button, character count, and damped invalid `triggerShake()` feedback.
- **Declarative HTML:**
```html
<div class="glg-input-field" data-glg-component="input" data-label="Project name" data-placeholder="Q4 launch workspace" data-helper="Visible to invited collaborators" data-clearable="true"></div>
```
- **Vanilla ES:**
```js
const field = GlassInput.mount(el, { label: 'Project name', variant: 'outlined', clearable: true, onInput });
field.setError('Project name must be at least 3 characters'); // triggers damped shake + aria-invalid
```
- **React 19 JSX:**
```tsx
<GlassInput
  label="Project name"
  variant="outlined"
  value={name}
  onValueChange={setName}
  helper="Visible to invited collaborators"
  error={nameError}
  clearable
/>
```
- **ARIA & UX Copy:** Always render a visible `<label>` (never placeholder-only). Error state sets `aria-invalid="true"`, binds helper/error via `aria-describedby`, and pairs `--md-sys-color-error` with the `error` Material Symbol.

### 13. Search — `GlassSearch`
- **shadcn slug:** `glass-search`
- **Use for:** Primary `56px` Google Glass Search Pill in the Top App Bar with organically budding scope filter droplets and an elevated quick-results listbox.
- **Declarative HTML:**
```html
<div class="glg-search-root" data-glg-component="search" data-placeholder="Search files, people, and projects"></div>
```
- **Vanilla ES:**
```js
const search = GlassSearch.mount(el, {
  placeholder: 'Search files, people, and projects',
  scopes: [{ id: 'all', label: 'All' }, { id: 'docs', label: 'Docs', icon: 'description' }],
  items: [{ id: '1', label: 'Design tokens', subtitle: 'references/design-tokens.md', scope: 'docs' }],
  onSelect: (item) => navigate(item),
});
```
- **React 19 JSX:**
```tsx
<GlassSearch
  placeholder="Search files, people, and projects"
  scopes={scopes}
  items={items}
  onSelect={handleSelect}
/>
```
- **ARIA & UX Copy:** Uses `role="search"` + combobox `aria-expanded` / `aria-activedescendant`, `ArrowUp`/`ArrowDown`/`Enter`/`Escape` keyboard selection, and `⌘K` / `/` shortcut support.

### 14. Roll — `GlassDateReel`
- **shadcn slug:** `glass-date-reel`
- **Use for:** Momentum scroll-wheel date, time, or multi-column option picker featuring a central magnifying clear glass focal bar and crisp `tabular-nums`.
- **Declarative HTML:**
```html
<div class="glg-date-reel" data-glg-component="date-reel" data-title="Schedule release"></div>
```
- **Vanilla ES:**
```js
const reel = GlassDateReel.mount(el, {
  title: 'Schedule release',
  date: new Date(2026, 9, 15),
  onChange: ({ date, formatted }) => console.log(formatted),
});
```
- **React 19 JSX:**
```tsx
<GlassDateReel title="Schedule release" value={date} onValueChange={setDate} />
```
- **ARIA & UX Copy:** Each wheel column supports `ArrowUp`/`ArrowDown`/`PageUp`/`PageDown`/`Home`/`End` and `role="listbox"` with live readout announcements.

---

## Part C — Overlays & Transitions (8 Verbs, 10 Symbols)

### Shared Foundation — `GlassPopup`
- **shadcn slug:** `glass-popup`
- **Use for:** The unified anchored overlay positioning engine powering `GlassSelect`, `GlassDropdownMenu`, `GlassPopover`, and `GlassMenu`. Automatically handles viewport flipping, collision clamping, spatial spring entrance from the anchor edge, `Escape` / outside-click dismiss, and optional **SDF `smin` liquid neck stretch** (`liquidNeck: true`) bridging the trigger pill and overlay surface.
- **Vanilla ES:** `const popup = new GlassPopup(surfaceEl, { anchor: trigger, placement: 'bottom-start', liquidNeck: true });`
- **React 19 JSX:** `<GlassPopup open={open} onOpenChange={setOpen} placement="bottom-start" liquidNeck trigger={…}>{…}</GlassPopup>`

### 15. Choose — `GlassSelect`
- **shadcn slug:** `glass-select`
- **Use for:** Single-option selection from 5+ items with an animated SDF liquid neck stretching smoothly from the trigger pill into the `.glg-glass-overlay` listbox + typeahead search.
- **Declarative HTML:**
```html
<div class="glg-select" data-glg-component="select" data-glg-liquid-neck="true" data-label="Deployment region" data-placeholder="Choose region">
  <select>
    <option value="us-central1">Iowa (us-central1)</option>
    <option value="europe-west4">Netherlands (europe-west4)</option>
    <option value="asia-northeast1">Tokyo (asia-northeast1)</option>
  </select>
</div>
```
- **Vanilla ES:** `const sel = GlassSelect.mount(el, { liquidNeck: true, onChange: (val) => {} });`
- **React 19 JSX:**
```tsx
<GlassSelect
  label="Deployment region"
  value={region}
  onValueChange={setRegion}
  liquidNeck
  options={[
    { value: 'us-central1', label: 'Iowa (us-central1)' },
    { value: 'europe-west4', label: 'Netherlands (europe-west4)' },
  ]}
/>
```
- **ARIA & UX Copy:** `role="combobox"` + `role="listbox"` + `role="option"` (`aria-selected`), typeahead filtering, `Escape` returns focus to trigger.

### 16. Command — `GlassDropdownMenu` & `GlassMenu`
- **shadcn slugs:** `glass-dropdown-menu`, `glass-menu`
- **Use for:**
  - **`GlassDropdownMenu`:** Trigger-anchored command list (`Export PDF`, `Duplicate`, `Delete`) with leading Material Symbols, trailing muted shortcuts (`⌘D`), separators, checkbox/radio items, and destructive item styling.
  - **`GlassMenu`:** Right-click (`contextmenu`) or `Shift+F10` context menu and cascading hover/keyboard submenus (`ArrowRight` opens submenu, `ArrowLeft` closes).
- **Declarative HTML:**
```html
<div class="glg-dropdown" data-glg-component="dropdown-menu">
  <button class="glg-btn glg-btn-tonal" data-glg-dropdown-trigger>
    Actions
    <span class="material-symbols-rounded" aria-hidden="true">expand_more</span>
  </button>
  <div class="glg-menu glg-glass-overlay" role="menu">
    <button class="glg-menu-item" role="menuitem" data-value="duplicate">Duplicate</button>
    <button class="glg-menu-item" role="menuitem" data-value="delete" data-glg-variant="destructive">Delete draft</button>
  </div>
</div>
```
- **Vanilla ES:**
```js
const dd = GlassDropdownMenu.mount(dropdownEl, { onSelect: (item) => {} });
const ctx = GlassMenu.create({ mode: 'context', target: canvasEl, items: [ /* supports children: [...] submenus */ ] });
```
- **React 19 JSX:**
```tsx
<GlassDropdownMenu
  trigger={<GlassButton variant="tonal">Actions</GlassButton>}
  items={[
    { id: 'duplicate', label: 'Duplicate', icon: 'content_copy', shortcut: '⌘D' },
    { id: 'delete', label: 'Delete draft', icon: 'delete', variant: 'destructive' },
  ]}
  onSelect={handleCommand}
/>
<GlassMenu mode="context" items={contextItems} onSelect={handleCommand}>
  <div className="p-6">Right-click or press Shift+F10</div>
</GlassMenu>
```
- **ARIA & UX Copy:** `role="menu"`, `role="menuitem"`, roving focus (`ArrowUp`/`ArrowDown`/`Home`/`End`), sentence-case verb commands.

### 17. Unfold — `GlassPopover`
- **shadcn slug:** `glass-popover`
- **Use for:** Rich contextual panels anchored to a button (optics settings, collaborator details, mini-forms) that remain lightweight compared to a blocking modal dialog.
- **Declarative HTML:**
```html
<div class="glg-popover-root" data-glg-component="popover" data-glg-placement="bottom-end">
  <button class="glg-btn glg-btn-outlined" data-glg-popover-trigger>Share settings</button>
  <div class="glg-popover glg-glass-overlay" data-glg-popover-surface>
    <h3 class="glg-title-medium">Link access</h3>
    <p class="glg-body-medium">Anyone in your organization can view.</p>
  </div>
</div>
```
- **Vanilla ES:** `const pop = GlassPopover.mount(el, { placement: 'bottom-end', liquidNeck: false });`
- **React 19 JSX:**
```tsx
<GlassPopover
  placement="bottom-end"
  trigger={<GlassButton variant="outlined">Share settings</GlassButton>}
  title="Link access"
>
  <p className="glg-body-medium">Anyone in your organization can view.</p>
</GlassPopover>
```
- **ARIA & UX Copy:** Manages focus cleanly on open, dismisses on `Escape` or outside click, and returns focus to trigger.

### 18. Rise — `GlassDialog`
- **shadcn slug:** `glass-dialog`
- **Use for:** Focused modal decisions or short forms (`28px` `.glg-glass-overlay` + `--md-sys-color-scrim`).
- **Google M3 Ergonomics (Non-Negotiable):**
  - Actions align **trailing-right** (`justify-content: flex-end; gap: 8px`).
  - Secondary dismissal (`Cancel`, `.glg-btn-text`) sits to the **left** of the primary explicit verb (`.glg-btn-filled` or `.glg-btn-error`).
  - Use sentence-case explicit verbs (`Delete draft`, `Archive workspace`) — **never `Yes`/`No`**.
  - For easily undoable actions, skip the dialog and dispatch a `GlassToaster` notification with `Undo`.
- **Declarative HTML:**
```html
<div class="glg-dialog-backdrop" data-glg-open="false">
  <div class="glg-dialog glg-glass-overlay" data-glg-component="dialog" role="alertdialog" aria-labelledby="dlg-t" aria-describedby="dlg-d">
    <h2 id="dlg-t" class="glg-headline-small">Delete “Q4 roadmap”?</h2>
    <p id="dlg-d" class="glg-body-medium">This permanently removes the draft and its revision history.</p>
    <div class="glg-dialog-actions">
      <button class="glg-btn glg-btn-text" data-glg-dialog-action="cancel">Cancel</button>
      <button class="glg-btn glg-btn-error" data-glg-dialog-action="confirm">Delete draft</button>
    </div>
  </div>
</div>
```
- **Vanilla ES:**
```js
const result = await GlassDialog.confirm({
  title: 'Delete “Q4 roadmap”?',
  description: 'This permanently removes the draft and its revision history.',
  confirmLabel: 'Delete draft',
  cancelLabel: 'Cancel',
  destructive: true,
});
```
- **React 19 JSX:**
```tsx
<GlassDialog
  open={open}
  onOpenChange={setOpen}
  title="Delete “Q4 roadmap”?"
  description="This permanently removes the draft and its revision history."
  cancelLabel="Cancel"
  confirmLabel="Delete draft"
  destructive
  onConfirm={handleDelete}
/>
```
- **ARIA & UX Copy:** Uses `createFocusTrap` from `a11y.js`, `aria-modal="true"`, `role="dialog"` (or `alertdialog` when destructive), restores focus on close.

### 19. Expand — `GlassAccordion`
- **shadcn slug:** `glass-accordion`
- **Use for:** Progressive disclosure FAQ, release notes, or inspector sections whose active card physically **parts away** from neighbors and morphs from M3 tonal surface into elevated frosted glass.
- **Declarative HTML:**
```html
<div class="glg-accordion" data-glg-component="accordion" data-glg-multiple="false">
  <div class="glg-accordion-item" data-glg-accordion-id="tier1" data-glg-expanded="true">
    <button class="glg-accordion-trigger" aria-expanded="true">How does 0% idle GPU work?</button>
    <div class="glg-accordion-panel"><div class="glg-accordion-panel-inner">The WebGL2 loop sleeps immediately once all springs settle.</div></div>
  </div>
</div>
```
- **Vanilla ES:** `const acc = GlassAccordion.mount(el, { multiple: false });`
- **React 19 JSX:**
```tsx
<GlassAccordion
  multiple={false}
  items={[
    { id: 'tier1', title: 'How does 0% idle GPU work?', content: 'The WebGL2 loop sleeps immediately once all springs settle.' },
  ]}
/>
```
- **ARIA & UX Copy:** `aria-expanded` + `aria-controls` on button headers, `ArrowUp`/`ArrowDown`/`Home`/`End` header focus cycling.

### 20. Arrive — `GlassToaster` (React: `GlassToaster` + `useToast`)
- **shadcn slug:** `glass-toaster`
- **Use for:** Low-friction confirmation of completed actions (`Draft saved`, `Archived · Undo`) rendered as an inverse/frosted glass stacking queue that fans out on hover, supports swipe-to-dismiss, and triggers an ultra-subtle `triggerPageLean()` on `[data-glg-page-shell]` (disabled automatically under `prefers-reduced-motion`).
- **Declarative HTML:**
```html
<div class="glg-toaster" data-glg-component="toaster" data-glg-position="bottom-start" data-glg-tone="inverse"></div>
```
- **Vanilla ES:**
```js
const toaster = GlassToaster.getDefault({ position: 'bottom-start', tone: 'inverse' });
toaster.toast({
  title: 'Workspace archived',
  description: 'Available in Settings for 30 days.',
  actionLabel: 'Undo',
  onAction: () => restoreWorkspace(),
});
```
- **React 19 JSX:**
```tsx
const { toast } = useToast();
toast({ title: 'Workspace archived', actionLabel: 'Undo', onAction: restoreWorkspace });
```
- **ARIA & UX Copy:** Uses `role="status"` (`aria-live="polite"`), or `role="alert"` for error toasts (which do not auto-dismiss while requiring action).

### 21. Browse — `GlassCarousel`
- **shadcn slug:** `glass-carousel`
- **Use for:** Spring-snapping horizontal card or media gallery with touch/pointer swipe momentum, clear optical glass previous/next controls, and pill-lens dot indicators.
- **Declarative HTML:**
```html
<div class="glg-carousel" data-glg-component="carousel" data-glg-loop="true" aria-roledescription="carousel" aria-label="Featured templates">
  <div class="glg-carousel-viewport">
    <div class="glg-carousel-track">
      <div class="glg-carousel-slide">Slide 1</div>
      <div class="glg-carousel-slide">Slide 2</div>
    </div>
  </div>
</div>
```
- **Vanilla ES:** `const carousel = GlassCarousel.mount(el, { loop: true, slidesPerView: 1, onSlide: (idx) => {} });`
- **React 19 JSX:**
```tsx
<GlassCarousel loop aria-label="Featured templates" slides={slides} />
```
- **ARIA & UX Copy:** `aria-roledescription="carousel"`, keyboard `ArrowLeft`/`ArrowRight` navigation, labelled Previous/Next buttons, and tabular slide announcements.

### 22. Sweep — `sweepPage`
- **shadcn slug:** `sweep-page`
- **Use for:** Expressive 4-color Google Blue/Red/Yellow/Green (`#1A73E8`, `#D93025`, `#F9AB00`, `#188038`) translucent liquid-glass veil transition across route, workspace, or theme switches, invoking `onMidpoint()` at peak veil coverage.
- **Vanilla ES & React 19:**
```js
import { sweepPage } from './resources/components/index.js';
// (or from '@/components/google-liquid-glass' in React 19)

await sweepPage({
  direction: 'left-to-right', // 'left-to-right' | 'right-to-left' | 'top-to-bottom' | 'bottom-to-top'
  duration: 860,
  label: 'Switching to Dark theme',
  onMidpoint: () => {
    document.documentElement.dataset.theme = 'dark';
  },
});
```
- **ARIA & UX Copy:** Announces `label` politely if provided; degrades automatically to an instant neutral crossfade under `prefers-reduced-motion: reduce`.
