# Stack integration

The engine is plain browser JavaScript and CSS. It has no framework, no package, and no build step, so it behaves identically under every language and framework. No stack gets better glass than another. Pick the stack for the product, then follow the same three steps.

## 1. The three steps

**Copy the engine, unmodified,** into a folder your stack serves or bundles:

```bash
cp -R "<skill-dir>/resources" "<project>/<assets>/google-liquid-glass"
```

`<assets>` is whatever fits: `public/`, `static/`, `wwwroot/`, `app/assets/`, `src/lib/`. Keep the folder structure; the files import each other by relative path.

**Load the styles** in `<head>`, plus the fonts from [design-tokens.md, section 4](./design-tokens.md#4-typography--icons):

```html
<link rel="stylesheet" href="/google-liquid-glass/components/components.css" />
```

**Call `mountGlass()` once,** in the browser, after the first render:

```html
<script type="module">
  import { mountGlass } from '/google-liquid-glass/components/index.js';
  mountGlass();
</script>
```

That is the whole integration. Markup is the HTML in [components.md](./components.md): an element with `data-glg-component` becomes that component. With a bundler, import the same two files from source instead (`import './google-liquid-glass/components/components.css'`). Strict TypeScript works as is; type declarations ship next to the code.

`mountGlass(root = document, options)` accepts `{ preset, seed, tier, optics }` and returns an unmount function. Leave `tier` at `'auto'`.

### Why one call is enough

`mountGlass()` watches the page. Conditional blocks, list items, route changes, and HTML swapped in by a server are mounted when they appear and torn down when they leave, even when a router replaces `<body>`. You do not need per-component lifecycle code.

The older pair `initGoogleLiquidGlass()` + `initAllComponents()` only handles elements that exist when you call it. Anything rendered later silently stays flat CSS blur. Use `mountGlass()`.

## 2. Where the call goes

Listed alphabetically. The snippet never changes, only its place.

| Stack | Put the engine in | Call `mountGlass()` |
| :--- | :--- | :--- |
| Angular | `src/google-liquid-glass`, styles in `angular.json` | `afterNextRender(() => mountGlass())` in the root component |
| Astro | `public/` | Module script in the base layout |
| Django, Flask, FastAPI | `static/` | Module script in the base template |
| Electron, Tauri, Wails, Capacitor | The web app inside the shell | As for that web app |
| Express, Go, Rust, Java, Kotlin, or any other server | The static folder | Module script in the base template |
| HTMX, Alpine, Unpoly | Wherever static files live | Module script in the page; swaps are picked up |
| Laravel, Livewire | `public/` | Module script in the layout |
| Lit and web components | `src/` | `firstUpdated()`. Render into light DOM: `createRenderRoot() { return this; }` |
| Next.js, Remix, and other hydrated React | `src/lib/` or `public/` | `useEffect(() => mountGlass(), [])` in a client component |
| Phoenix LiveView | `assets/vendor` or `priv/static` | In `app.js`, after `liveSocket.connect()` |
| Plain HTML | Next to the page | Module script before `</body>` |
| Preact, React | `src/` | `useEffect(() => mountGlass(), [])` in the root component |
| Rails, Hotwire | `app/assets` or `public/` | Module script in the layout; Turbo navigation is picked up |
| Solid | `src/` | `onMount(() => onCleanup(mountGlass()))` |
| Svelte, SvelteKit | `src/lib/` | `onMount(() => mountGlass())` in the root layout |
| Vue, Nuxt | `src/` or `public/` | `onMounted(() => { unmount = mountGlass(); })` in the root component |
| WebAssembly (Blazor, Leptos, Yew, Dioxus) | The served static folder | Module script in the host HTML page; it mounts whatever the WASM app renders |

**Hydrated pages (SSR):** render the glass markup on the server, but call `mountGlass()` only after hydration, from the framework's mounted hook. Components add their own nodes, and doing that earlier causes hydration mismatches.

**Not a fit:** interfaces that never touch a browser engine, such as SwiftUI, Jetpack Compose, or Flutter's own canvas. Say so instead of imitating the look with a blur.

## 3. State and events, without a framework adapter

Components speak DOM. Listen on the host element, and call methods on the instance:

```js
import { getGlassInstance } from './google-liquid-glass/components/index.js';

volumeEl.addEventListener('change', (event) => save(event.detail.value));
getGlassInstance(volumeEl).setValue(40);
```

| Component | Event | `event.detail` | Useful methods |
| :--- | :--- | :--- | :--- |
| `button` (toggle) | `change` | `{ pressed }` | `setPressed()`, `setDisabled()`, `setLabel()` |
| `action-pill` | `statechange`, `success`, `error` | `{ state }` | `setState('loading')`, `reset()` |
| `button-group` | `change` | `{ value, values, index }` | `setValue()` |
| `tabs` | `change` | `{ value, index, previousIndex }` | `select(valueOrIndex)` |
| `badge` | `change`, `dismiss` | `{ selected }` | `toggle()`, `dismiss()` |
| `slide-to-confirm` | `confirm`, `reset` | `{ confirmed }` | `reset()` |
| `switch` | `change` | `{ checked, value }` | `setChecked()` |
| `checkbox` | `change` | `{ checked, indeterminate }` | `setChecked()`, `setIndeterminate()` |
| `slider` | `input`, `change` | `{ value, percent, formatted }` | `setValue()` |
| `counter` | `change` | `{ value, delta }` | `setValue()` |
| `input` | `input`, `change`, `clear` | `{ value }` | `setValue()`, `setError()` |
| `search` | `input`, `search`, `select`, `scopechange` | `{ query, scope }` or `{ item }` | `setItems()`, `open()`, `close()` |
| `date-reel` | `change` | `{ values, formatted, date }` | `setDate()` |
| `select` | `change` | `{ value, option, index }` | `select()`, `setOptions()` |
| `dropdown-menu`, `menu` | `glg:select` | `{ id, item, index }` | `open()`, `close()`, `setItems()` |
| `popover` | `glg:open`, `glg:close` | `{ popover, reason }` | `open()`, `close()` |
| `dialog` | `glg:confirm`, `glg:cancel`, `glg:close` | `{ dialog, result }` | `open()`, `close()` |
| `accordion` | `glg:change` | `{ expanded, id }` | `expand()`, `collapse()` |
| `carousel` | `glg:slide` | `{ index, count }` | `next()`, `prev()`, `goTo()` |

Native `input` and `change` events from fields inside a component bubble through the host too and carry no `detail`. Read `event.detail?.value` where both can arrive.

Three rules keep a framework and a component from fighting over the same element:

- Keep `class` static on a component host. The component adds state classes to it.
- Leave these hosts empty; they build their own content: `switch`, `checkbox`, `slider`, `counter`, `input`, `search`, `date-reel`, `slide-to-confirm`, `toaster`.
- `data-*` options are read once, at mount. Afterwards change state with methods.

## 4. Optional: the React adapter

React projects can use typed wrapper components instead of the HTML attributes. They are thin wrappers over the same engine and render the same glass, so this is a matter of taste, not quality. They need React 19 and the `@/` import alias; Tailwind is not required.

```bash
npx shadcn@latest add https://raw.githubusercontent.com/KiarashAhmadi/kas-design/main/registry/r/all.json
```

Wrap the app in `<GlassProvider>` and do not call `mountGlass()` as well. Import `@/lib/google-liquid-glass/components/components.css` globally. JSX for every component is in [components.md](./components.md). Offline, copy `registry/react/google-liquid-glass/` from the skill's repository to `components/google-liquid-glass/` and `resources/` to `lib/google-liquid-glass/`.
