# Study & Adaptation Delta: `liquidglass.onemorethink.dev` → Google Liquid Glass

This reference documents what was studied in **`liquidglass.onemorethink.dev`** (`bilalgursen/liquid-glass`), why specific adjustments were made to align it with **Google Design Language (Material 3 Expressive)**, and how to optionally pair the upstream WebGL2 React library with Google Liquid Glass overrides.

---

## 1. What We Studied in `liquidglass.onemorethink.dev`

`liquidglass.onemorethink.dev` is a deeply crafted React 19 + Tailwind CSS v4 + WebGL2 UI system inspired by **Apple iOS 26 Liquid Glass** and **Vercel/Linear editorial craft**:

- **Shared WebGL2 SDF Engine (`engine.ts`):** One shared WebGL2 context renders every glass lens and blits into each control's 2D canvas, pausing completely when springs settle and degrading to plain CSS without WebGL2 or under `prefers-reduced-motion`.
- **Optical Constants (`physics.ts`, `glass-card.tsx`, `glass-dialog.tsx`):**
  - Clear controls use high rim refraction (`refraction: 37`, `bevelWidth: 62`, `dispersion: 0.12` chromatic split, `rimIntensity: 0.55`, `cursorLight: true`, ambient rim color mirroring `MIRROR`).
  - Frosted surfaces use radial edge bend (`bendDepth: 0.7`, `bendCurve: 12`, `saturation: 1.5`, `blur: 3px` for cards / `10.25px` for overlays, `tint: 0.85/0.62` or `0.60`, `0.3px` hairline rim).
- **Liquid Tactile Physics (`SPRINGS`, `PULL`, `COHESION`, `GOOEY`, `GLOW`):**
  - Out-of-phase jelly hover wobble (`hoverX: omega 17, zeta 0.42`; `hoverY: omega 12, zeta 0.34`).
  - Rubber-band pointer dragging (`PULL`) stretching buttons toward the pointer (`stretchMax: 0.12–0.20`).
  - Distance-field liquid cohesion (`COHESION`) melting buttons together under `6px` gaps, plus gooey droplet pinching (`GlassActionButton`, `GlassInput`, `GlassSearch`, `GlassSelect`).
  - Press-origin luminance flash (`GLOW` + `LIGHT`).
- **Editorial & Apple HIG Aesthetics (`styles.css`, `chrome.tsx`, `glass-dialog.tsx`):**
  - Monochrome cool neutrals (`#fbfbfc` / `#ececee` / `#08090a`), Apple `systemBlue` (`#0088ff` / `#3291ff`) and `systemRed` (`#ff383c`).
  - `Cal Sans` display + `Geist` UI (`font-semibold 600`) + `Geist Mono`.
  - Architectural `1320px` column with `1px` `--rail` vertical lines and `7px` square `.rivet` corner marks.
  - Strictly Apple HIG Alerts (`38px` concentric radius, `Cancel` left / `Solid` right, red text on soft grey button only for unintended loss, `Command-.` cancel), iOS wheel date picker, and Hugeicons.
- **Architectural Strengths We Preserved:**
  - **"Glass on the controls, plain panels"** material restraint.
  - **"One verb, one component"** zero-overlap taxonomy.
  - **Strict single-height control rows** (`32 / 40 / 48px`) and disciplined spacing.
  - **Travelling Glass Lens** tabs and zero-broken-fallback engineering.

---

## 2. Complete Transformation Matrix (Apple/Vercel → Google Design Language)

| Pillar | Original `liquidglass.onemorethink.dev` | Adapted `google-liquid-glass` | Design Rationale |
| :--- | :--- | :--- | :--- |
| **Color & Surfaces** | Achromatic `#fbfbfc`/`#08090a` + iOS `#0088ff` + hairline borders & rivets | Google Blue `#0B57D0` tonal palette + 5 cool-tinted `surface-container-*` steps + Dynamic Color re-seeding | Google builds depth through warm/cool tonal surfaces and whitespace rather than technical borders |
| **Optical Glass** | High chromatic dispersion (`0.12`), wet droplet bevel, ambient neighbor bleed | Calibrated tonal frosted glass (`dispersion ≈ 0` on text), directional top specular rim, WCAG AA guaranteed contrast | Preserves luminous glass depth while enforcing Google's clarity-first readability standard |
| **Typography** | `Cal Sans` + `Geist` (`600` semibold UI) + `Geist Mono` | **Google Sans Flex** (6 variable axes `wght/wdth/opsz/ROND/GRAD/slnt`), M3 Expressive 30-role scale, `500` medium UI weight, sentence case | Immediately recognizable Google geometric warmth; `GRAD` enables zero-reflow dark mode & active states |
| **Iconography** | Hugeicons | **Material Symbols Rounded** (`FILL 0` resting → `FILL 1` active) | Iconic Google state signaling with zero extra visual clutter |
| **Shape & Geometry** | Static full pills + `38px` concentric Apple alerts | Full M3 corner scale (`4px–48px + full`) + **Interactive Shape Morphing** (`full → 12px` on press/select) + `16px` FAB squircle + `28px` dialogs | Brings Material 3 Expressive tactile personality without losing pill elegance |
| **Motion Physics** | Out-of-phase jelly wobble, rubber-band button dragging, `< 6px` liquid melting, page-leaning toasts | **M3 Expressive Dual-Family Springs** (Spatial `k=800/380/200` for geometry; critically damped Effects `ζ=1.0` for color/opacity/elevation) | Eliminates novelty jelly wobble & color overshoot; feels crisp, human, and trustworthy in real web apps |
| **Press Feedback** | High-intensity `GLOW` flash + white `LIGHT` | **Material State Layers** (`8% / 10% / 16%`) fused with pointer-origin **Refractive Glass Ripple** | Upgrades Google's iconic ripple into a luminous optical light wave |
| **Components & UX** | Apple HIG Alerts, iOS Date Reel, Slide-to-Confirm | Material 3 Dialogs (trailing-right sentence-case verbs), Material 5-tier Buttons, Connected Button Groups, 56px Glass Search Pill, Glass FAB, Inverse Frosted Snackbars | Aligns every interaction with Google web product expectations (Workspace, Gemini, Cloud, Material) |
| **Stack Scope** | Locked to React 19 + Tailwind v4 + `@ui-sdk` + WebGL2 | **Framework-agnostic CSS + zero-dependency ES module** (works in Vanilla, React, Next.js, Vue, Svelte, Angular, Tailwind) | Usable for developing the frontend of **any** web app immediately |

---

## 3. Pairing with `bilalgursen/liquid-glass` (Optional WebGL2 React Mode)

If a project is specifically **React 19 + Tailwind CSS v4** and the user explicitly wants real WebGL2 refraction lenses via `bilalgursen/liquid-glass`, you can install upstream components and apply **Google Liquid Glass styling on top without editing `components/liquid-glass/`**:

1. **Install upstream components:**
   ```bash
   npx shadcn@4.24.1 add https://liquidglass.onemorethink.dev/r/button.json
   ```
2. **Apply Google Liquid Glass tokens & typography:** Load `resources/tokens.css`, Google Sans Flex, and Material Symbols Rounded. Set `--glass-surface: var(--md-sys-color-surface-container-low);` so clear WebGL lenses refract Google's cool tonal surface.
3. **Recalibrate optics & behavior via documented props (never edit engine files):**
   - Pass `pull={false}` on `GlassButton` to disable Apple-style rubber-band dragging.
   - Pass `tempo="quick"` (or call `setGlassTempo('quick')`) for snappy Material-paced transitions (`200–250ms`).
   - On `GlassCard` / `GlassDialogContent`, pass `optics={{ dispersion: 0, saturation: 1.45, tintColor: '#edf2fa', dark: { tintColor: '#222936' } }}` for Google tonal frost.
   - Style tinted buttons with Google Blue semantic classes (`className="bg-[#0b57d0] text-white font-medium dark:bg-[#a8c7fa] dark:text-[#062e6f]"`).
   - Use sentence-case labels and Material Symbols Rounded icons (`<span className="material-symbols-rounded">...</span>`).
   - Replace Apple-style `GlassDialog` button ordering with trailing-right Material layout or use the native Material Glass Dialog from [references/components.md](./components.md#8-rise--material-frosted-glass-dialog-glassdialog).
