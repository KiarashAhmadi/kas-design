# kas-design

Google Liquid Glass is a set of web components and an Antigravity skill for building interfaces in Google’s Material 3 Expressive style. Buttons, tabs, and menus bend the background like glass and spring back when you release them.

Use it with plain HTML or any web framework. No build step required.

## Try the demo

```bash
git clone https://github.com/KiarashAhmadi/kas-design.git
cd kas-design
python3 -m http.server 8000
```

Open the [interactive demo](http://localhost:8000/skills/google-liquid-glass/examples/showcase.html) to try the controls, change colors, and copy examples.

## Use it in Antigravity

From the repository root, install the skill for all your projects:

```bash
mkdir -p ~/.gemini/config/skills
ln -s "$PWD/skills/google-liquid-glass" ~/.gemini/config/skills/google-liquid-glass
```

Then try this prompt:

> /google-liquid-glass Build a music player with a floating play button and a volume slider.

## Add a glass button to your site

Copy the [resources folder](skills/google-liquid-glass/resources/) into your site’s public directory and rename it `google-liquid-glass`. Then add this to your page:

```html
<link rel="stylesheet" href="/google-liquid-glass/components/components.css" />

<button class="glg-btn glg-btn-glass" data-glg-component="button" data-variant="glass">
  Play
</button>

<script type="module">
  import { mountGlass } from '/google-liquid-glass/components/index.js';
  mountGlass();
</script>
```

Place the button over a photo or gradient to see the glass effect. Call `mountGlass()` only once. It also picks up components added later.

[Component examples](skills/google-liquid-glass/references/components.md) · [Framework setup](skills/google-liquid-glass/references/stack-integration.md) · [React registry](https://raw.githubusercontent.com/KiarashAhmadi/kas-design/main/registry/r/all.json) · [Agent guide](llms.txt)

## Contributing

After editing the skill, rebuild the registry and run the checks:

```bash
node scripts/build-artifacts.mjs
node scripts/verify-skill.mjs
```
