#!/usr/bin/env node
/**
 * Google Liquid Glass (`kas-design`) — Zero-Dependency Automated Verification Suite
 *
 * Uses ONLY Node built-ins (`node:fs`, `node:path`, `node:child_process`, `node:url`).
 * Verifies:
 *   1. `node --check` syntax validation on all `.js` / `.mjs` files in `skills/google-liquid-glass/` & `scripts/`
 *   2. Zero external package imports in `resources/core/*`, `resources/components/*`, `scripts/*`, & React 19 UI deps
 *   3. Live ESM import checks of `core/index.js`, `glass-motion.js`, and `components/index.js` (22 verbs & 27 symbols + critically-damped effects springs)
 *   4. 1:1 Sync Audit across:
 *      - `COMPONENT_VERBS` (22 verbs, 27 symbols)
 *      - `skills/google-liquid-glass/SKILL.md` (frontmatter, all verbs/symbols, no stale bans)
 *      - `skills/google-liquid-glass/references/*` & `README.md` (all verbs, symbols, slugs, tokens, stacking rules)
 *      - `registry/react/google-liquid-glass/*` (exports all symbols, delimiter balance sanity)
 *      - `registry/registry.json` & `registry/r/*.json` (shadcn schema, base URL, all 6 bundles + 25 component slugs, non-empty contents)
 *      - `llms.txt` & `llms-full.txt` (exist, non-empty, all 22 verbs, all symbols, registry URL)
 *      - `skills/google-liquid-glass/examples/showcase.{html,css,js}` (all 22 verbs + symbols, no continuous idle RAF loop)
 *   5. CSS brace balance & local `@import` resolution across all stylesheets + SVG filter check
 *   6. Live WCAG AA (>= 4.5:1) contrast verification across all 6 `GOOGLE_SEED_PRESETS` (Light & Dark, 240 dynamic pairs) + static `tokens.css` Light/Dark pairs
 *
 * Exits 0 on full pass, 1 on any failure.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const SKILL_ROOT = path.join(REPO_ROOT, 'skills', 'google-liquid-glass');
const RESOURCES_ROOT = path.join(SKILL_ROOT, 'resources');
const CORE_ROOT = path.join(RESOURCES_ROOT, 'core');
const COMPONENTS_ROOT = path.join(RESOURCES_ROOT, 'components');
const REFERENCES_ROOT = path.join(SKILL_ROOT, 'references');
const EXAMPLES_ROOT = path.join(SKILL_ROOT, 'examples');
const REGISTRY_ROOT = path.join(REPO_ROOT, 'registry');
const REACT_ROOT = path.join(REGISTRY_ROOT, 'react', 'google-liquid-glass');
const REGISTRY_ITEMS_ROOT = path.join(REGISTRY_ROOT, 'r');
const SCRIPTS_ROOT = path.join(REPO_ROOT, 'scripts');

const REGISTRY_BASE_URL = 'https://raw.githubusercontent.com/KiarashAhmadi/kas-design/main/registry/r/';

const EXPECTED_BUNDLES = ['core', 'tokens', 'actions', 'inputs', 'overlays', 'all'];
const EXPECTED_COMPONENT_SLUGS = [
  'glass-button',
  'glass-fab',
  'glass-action-pill',
  'glass-button-group',
  'glass-tabs',
  'glass-badge',
  'glass-slide-to-confirm',
  'glass-card',
  'glass-switch',
  'glass-checkbox',
  'glass-slider',
  'glass-counter',
  'glass-input',
  'glass-search',
  'glass-date-reel',
  'glass-popup',
  'glass-select',
  'glass-dropdown-menu',
  'glass-popover',
  'glass-menu',
  'glass-dialog',
  'glass-accordion',
  'glass-toaster',
  'glass-carousel',
  'sweep-page',
];

const EXPECTED_CORE_EXPORTS = [
  'prefersReducedMotion',
  'prefersReducedTransparency',
  'onPreferenceChange',
  'createFocusTrap',
  'attachRovingTabindex',
  'attachDismissable',
  'announce',
  'uid',
  'GOOGLE_SEED_PRESETS',
  'generateM3Palette',
  'applyDynamicSeed',
  'contrastRatio',
  'relativeLuminance',
  'hexToRgb',
  'rgbToHex',
  'createBackdropSnapshotter',
  'getBackdropSnapshotter',
  'invalidateBackdrop',
  'sampleElementBackdrop',
  'detectOpticalTier',
  'setOpticalTier',
  'getOpticalTier',
  'getRequestedOpticalTier',
  'onOpticalTierChange',
  'applySvgSdfFilter',
  'bakeSdfDisplacementPng',
  'supportsBackdropUrlFilter',
  'supportsWebGL2',
  'getOpticalEngine',
  'registerGlassSurface',
  'linkGlassPair',
  'setOpticalConfig',
  'getOpticalConfig',
  'getEngineStats',
  'SPRING_PRESETS',
  'createSpring',
  'setMotionPreset',
  'getMotionPreset',
  'onMotionPresetChange',
  'attachFluidPhysics',
  'attachCohesionGroup',
  'triggerShake',
  'triggerPageLean',
  'attachGlassRipple',
  'attachSpecularRim',
  'attachTravellingLens',
  'initGoogleLiquidGlass',
  'configureGlass',
  'createGlassScope',
  'hasFluidPhysics',
  'resolveCssColor',
];

// ── Utilities ────────────────────────────────────────────────────────────────

const results = [];

function record(id, name, passed, summary, errors = []) {
  results.push({ id, name, passed, summary, errors });
}

function rel(absPath) {
  return path.relative(REPO_ROOT, absPath).split(path.sep).join('/');
}

function existsFile(absPath) {
  try {
    return fs.statSync(absPath).isFile();
  } catch {
    return false;
  }
}

function readText(absPath) {
  return fs.readFileSync(absPath, 'utf8');
}

function walkFiles(dir, predicate, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, predicate, out);
    } else if (entry.isFile() && predicate(full)) {
      out.push(full);
    }
  }
  return out;
}

/**
 * Strips JS/TS `//` and `/* ... *\/` comments without breaking string/template literals.
 */
function stripJsComments(code) {
  let out = '';
  let i = 0;
  const n = code.length;
  let state = 'code'; // code | sq | dq | tpl | line | block

  while (i < n) {
    const ch = code[i];
    const next = code[i + 1];

    if (state === 'code') {
      if (ch === '/' && next === '/') {
        state = 'line';
        i += 2;
        continue;
      }
      if (ch === '/' && next === '*') {
        state = 'block';
        i += 2;
        continue;
      }
      if (ch === "'") {
        // Ignore apostrophes inside JSX text nodes (immediately preceded by identifier char)
        const prev = i > 0 ? code[i - 1] : '';
        if (!/[A-Za-z0-9_]/.test(prev)) {
          state = 'sq';
        }
        out += ch;
        i += 1;
        continue;
      }
      if (ch === '"') {
        state = 'dq';
        out += ch;
        i += 1;
        continue;
      }
      if (ch === '`') {
        state = 'tpl';
        out += ch;
        i += 1;
        continue;
      }
      out += ch;
      i += 1;
    } else if (state === 'line') {
      if (ch === '\n') {
        state = 'code';
        out += '\n';
      }
      i += 1;
    } else if (state === 'block') {
      if (ch === '*' && next === '/') {
        state = 'code';
        out += ' ';
        i += 2;
      } else {
        if (ch === '\n') out += '\n';
        i += 1;
      }
    } else if (state === 'sq') {
      out += ch;
      if (ch === '\\' && i + 1 < n) {
        out += code[i + 1];
        i += 2;
      } else {
        if (ch === "'" || ch === '\n') state = 'code';
        i += 1;
      }
    } else if (state === 'dq') {
      out += ch;
      if (ch === '\\' && i + 1 < n) {
        out += code[i + 1];
        i += 2;
      } else {
        if (ch === '"' || ch === '\n') state = 'code';
        i += 1;
      }
    } else if (state === 'tpl') {
      out += ch;
      if (ch === '\\' && i + 1 < n) {
        out += code[i + 1];
        i += 2;
      } else {
        if (ch === '`') state = 'code';
        i += 1;
      }
    }
  }
  return out;
}

/**
 * Tokenizes JS/TS source (stripping comments and template-literal text) and extracts
 * every real static `import`, `export ... from`, dynamic `import('...')`, and `require('...')`
 * module specifier without false-positiving on strings or template literals.
 */
function extractModuleSpecifiers(code) {
  const tokens = [];
  let i = 0;
  const n = code.length;
  // Stack of lexer states so template `${ ... }` expressions are tokenized cleanly.
  const modeStack = ['code']; // code | line | block | tpl
  const braceDepthAtTpl = [];
  let braceDepth = 0;

  while (i < n) {
    const mode = modeStack[modeStack.length - 1];
    const ch = code[i];
    const next = code[i + 1];

    if (mode === 'line') {
      if (ch === '\n') modeStack.pop();
      i += 1;
      continue;
    }
    if (mode === 'block') {
      if (ch === '*' && next === '/') {
        modeStack.pop();
        i += 2;
      } else {
        i += 1;
      }
      continue;
    }
    if (mode === 'tpl') {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '`') {
        modeStack.pop();
        tokens.push({ type: 'tpl', value: '' });
        i += 1;
        continue;
      }
      if (ch === '$' && next === '{') {
        braceDepthAtTpl.push(braceDepth);
        braceDepth += 1;
        modeStack.push('code');
        i += 2;
        continue;
      }
      i += 1;
      continue;
    }

    // mode === 'code'
    if (ch === '/' && next === '/') {
      modeStack.push('line');
      i += 2;
      continue;
    }
    if (ch === '/' && next === '*') {
      modeStack.push('block');
      i += 2;
      continue;
    }
    if (ch === '`') {
      modeStack.push('tpl');
      i += 1;
      continue;
    }
    if (ch === "'" || ch === '"') {
      const prev = i > 0 ? code[i - 1] : '';
      // Skip JSX text apostrophes immediately following identifier chars
      if (ch === "'" && /[A-Za-z0-9_]/.test(prev)) {
        i += 1;
        continue;
      }
      const quote = ch;
      let val = '';
      i += 1;
      while (i < n && code[i] !== quote && code[i] !== '\n') {
        if (code[i] === '\\' && i + 1 < n) {
          val += code[i + 1];
          i += 2;
        } else {
          val += code[i];
          i += 1;
        }
      }
      if (i < n && code[i] === quote) i += 1;
      tokens.push({ type: 'string', value: val });
      continue;
    }
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      let start = i;
      i += 1;
      while (i < n && /[A-Za-z0-9_$]/.test(code[i])) i += 1;
      tokens.push({ type: 'id', value: code.slice(start, i) });
      continue;
    }
    if (ch === '{') {
      braceDepth += 1;
      tokens.push({ type: 'punct', value: '{' });
      i += 1;
      continue;
    }
    if (ch === '}') {
      braceDepth = Math.max(0, braceDepth - 1);
      if (
        braceDepthAtTpl.length > 0 &&
        braceDepth === braceDepthAtTpl[braceDepthAtTpl.length - 1] &&
        modeStack.length >= 2 &&
        modeStack[modeStack.length - 2] === 'tpl'
      ) {
        braceDepthAtTpl.pop();
        modeStack.pop();
        i += 1;
        continue;
      }
      tokens.push({ type: 'punct', value: '}' });
      i += 1;
      continue;
    }
    tokens.push({ type: 'punct', value: ch });
    i += 1;
  }

  const specifiers = [];
  for (let t = 0; t < tokens.length; t += 1) {
    const tok = tokens[t];
    const prev = t > 0 ? tokens[t - 1] : null;
    if (tok.type !== 'id') continue;
    if (prev && prev.type === 'punct' && prev.value === '.') continue;

    // Dynamic import('...') or CommonJS require('...')
    if (
      (tok.value === 'import' || tok.value === 'require') &&
      tokens[t + 1]?.value === '(' &&
      tokens[t + 2]?.type === 'string' &&
      tokens[t + 3]?.value === ')'
    ) {
      specifiers.push(tokens[t + 2].value);
      t += 3;
      continue;
    }

    // Static import '...' or import ... from '...'
    if (tok.value === 'import') {
      if (tokens[t + 1]?.type === 'string') {
        specifiers.push(tokens[t + 1].value);
        t += 1;
        continue;
      }
      if (tokens[t + 1]?.value === '(') continue; // dynamic non-string import(...)
      for (let k = t + 1; k < Math.min(tokens.length, t + 120); k += 1) {
        if (tokens[k].value === ';') break;
        if (tokens[k].type === 'id' && tokens[k].value === 'from' && tokens[k + 1]?.type === 'string') {
          specifiers.push(tokens[k + 1].value);
          t = k + 1;
          break;
        }
      }
      continue;
    }

    // Static export * from '...' or export { ... } from '...'
    if (tok.value === 'export') {
      let k = t + 1;
      if (tokens[k]?.type === 'id' && tokens[k].value === 'type') k += 1;
      if (tokens[k]?.value === '*') {
        k += 1;
        if (tokens[k]?.type === 'id' && tokens[k].value === 'as') k += 2;
        if (tokens[k]?.type === 'id' && tokens[k].value === 'from' && tokens[k + 1]?.type === 'string') {
          specifiers.push(tokens[k + 1].value);
          t = k + 1;
        }
      } else if (tokens[k]?.value === '{') {
        while (k < tokens.length && tokens[k].value !== '}') k += 1;
        k += 1;
        if (tokens[k]?.type === 'id' && tokens[k].value === 'from' && tokens[k + 1]?.type === 'string') {
          specifiers.push(tokens[k + 1].value);
          t = k + 1;
        }
      }
    }
  }
  return specifiers;
}

/**
 * Checks balanced `{}`, `()`, `[]` in TS/TSX source while skipping comments, strings, and templates.
 */
function checkBalancedDelimiters(code, isTsx = false) {
  const stack = [];
  const pairs = { '{': '}', '(': ')', '[': ']' };
  const closers = { '}': '{', ')': '(', ']': '[' };
  let i = 0;
  const n = code.length;
  let line = 1;

  // Stack of states so template `${ ... }` expressions balance recursively.
  const modeStack = ['code']; // code | sq | dq | tpl | line | block

  const currentMode = () => modeStack[modeStack.length - 1];

  while (i < n) {
    const ch = code[i];
    const next = code[i + 1];
    const mode = currentMode();

    if (ch === '\n') line += 1;

    if (mode === 'line') {
      if (ch === '\n') modeStack.pop();
      i += 1;
      continue;
    }

    if (mode === 'block') {
      if (ch === '*' && next === '/') {
        modeStack.pop();
        i += 2;
      } else {
        i += 1;
      }
      continue;
    }

    if (mode === 'sq') {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === "'" || ch === '\n') modeStack.pop();
      i += 1;
      continue;
    }

    if (mode === 'dq') {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '"' || ch === '\n') modeStack.pop();
      i += 1;
      continue;
    }

    if (mode === 'tpl') {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '`') {
        modeStack.pop();
        i += 1;
        continue;
      }
      if (ch === '$' && next === '{') {
        stack.push({ ch: '${', line });
        modeStack.push('code');
        i += 2;
        continue;
      }
      i += 1;
      continue;
    }

    // mode === 'code'
    if (ch === '/' && next === '/') {
      modeStack.push('line');
      i += 2;
      continue;
    }
    if (ch === '/' && next === '*') {
      modeStack.push('block');
      i += 2;
      continue;
    }
    if (ch === "'") {
      const prev = i > 0 ? code[i - 1] : '';
      // In TSX text nodes, apostrophes (e.g. Don't, users') follow word chars.
      if (!(isTsx && /[A-Za-z0-9_]/.test(prev))) {
        modeStack.push('sq');
      }
      i += 1;
      continue;
    }
    if (ch === '"') {
      modeStack.push('dq');
      i += 1;
      continue;
    }
    if (ch === '`') {
      modeStack.push('tpl');
      i += 1;
      continue;
    }

    if (pairs[ch]) {
      stack.push({ ch, line });
    } else if (closers[ch]) {
      if (stack.length === 0) {
        return { ok: false, error: `Unexpected closing '${ch}' at line ${line}` };
      }
      const top = stack.pop();
      if (ch === '}' && top.ch === '${') {
        modeStack.pop(); // Return to enclosing template literal
      } else if (top.ch !== closers[ch]) {
        return {
          ok: false,
          error: `Mismatched '${ch}' at line ${line} (opened '${top.ch}' at line ${top.line})`,
        };
      }
    }
    i += 1;
  }

  if (stack.length > 0) {
    const unclosed = stack[stack.length - 1];
    return { ok: false, error: `Unclosed '${unclosed.ch}' opened at line ${unclosed.line}` };
  }
  return { ok: true };
}

/**
 * Checks CSS brace balance while skipping `/* ... *\/` comments and string literals.
 */
function checkCssBraces(css) {
  let depth = 0;
  let line = 1;
  let i = 0;
  const n = css.length;
  let state = 'code';

  while (i < n) {
    const ch = css[i];
    const next = css[i + 1];
    if (ch === '\n') line += 1;

    if (state === 'block') {
      if (ch === '*' && next === '/') {
        state = 'code';
        i += 2;
      } else {
        i += 1;
      }
      continue;
    }
    if (state === 'sq' || state === 'dq') {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if ((state === 'sq' && ch === "'") || (state === 'dq' && ch === '"')) {
        state = 'code';
      }
      i += 1;
      continue;
    }

    if (ch === '/' && next === '*') {
      state = 'block';
      i += 2;
      continue;
    }
    if (ch === "'") {
      state = 'sq';
      i += 1;
      continue;
    }
    if (ch === '"') {
      state = 'dq';
      i += 1;
      continue;
    }
    if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth < 0) {
        return { ok: false, error: `Unexpected '}' at line ${line}` };
      }
    }
    i += 1;
  }

  if (state === 'block') return { ok: false, error: 'Unclosed CSS comment /*' };
  if (depth !== 0) return { ok: false, error: `Unbalanced CSS braces: remaining depth ${depth}` };
  return { ok: true };
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWord(text, token) {
  const re = new RegExp(`(?<![A-Za-z0-9_])${escapeRegex(token)}(?![A-Za-z0-9_])`);
  return re.test(text);
}

// ── Check 1: JS/MJS Syntax (`node --check`) ──────────────────────────────────

function verifyJsSyntax() {
  const errors = [];
  const jsFiles = [
    ...walkFiles(SKILL_ROOT, (f) => f.endsWith('.js') || f.endsWith('.mjs')),
    ...walkFiles(SCRIPTS_ROOT, (f) => f.endsWith('.js') || f.endsWith('.mjs')),
  ].sort();

  const requiredFiles = [
    path.join(CORE_ROOT, 'index.js'),
    path.join(CORE_ROOT, 'webgl-engine.js'),
    path.join(CORE_ROOT, 'backdrop-snapshot.js'),
    path.join(CORE_ROOT, 'css-backdrop-paint.js'),
    path.join(SKILL_ROOT, 'scripts', 'audit-glass.mjs'),
    path.join(SKILL_ROOT, 'scripts', 'lib', 'browser.mjs'),
    path.join(CORE_ROOT, 'svg-sdf-fallback.js'),
    path.join(CORE_ROOT, 'physics.js'),
    path.join(CORE_ROOT, 'dynamic-color.js'),
    path.join(CORE_ROOT, 'a11y.js'),
    path.join(COMPONENTS_ROOT, 'index.js'),
    path.join(COMPONENTS_ROOT, 'actions.js'),
    path.join(COMPONENTS_ROOT, 'inputs.js'),
    path.join(COMPONENTS_ROOT, 'overlays.js'),
    path.join(RESOURCES_ROOT, 'glass-motion.js'),
    path.join(EXAMPLES_ROOT, 'showcase.js'),
    path.join(SCRIPTS_ROOT, 'build-artifacts.mjs'),
    path.join(SCRIPTS_ROOT, 'verify-skill.mjs'),
  ];

  for (const reqFile of requiredFiles) {
    if (!existsFile(reqFile)) {
      errors.push(`Missing required JS/MJS file: ${rel(reqFile)}`);
    }
  }

  for (const file of jsFiles) {
    try {
      execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    } catch (err) {
      const stderr = err.stderr ? err.stderr.toString().trim() : err.message;
      errors.push(`${rel(file)}: ${stderr}`);
    }
  }

  record(
    'js-syntax',
    'JS/MJS Syntax (`node --check`)',
    errors.length === 0,
    `${jsFiles.length} files checked`,
    errors
  );
}

// ── Check 2: Zero External Package Imports ───────────────────────────────────

function verifyZeroExternalImports() {
  const errors = [];
  const browserFiles = [
    ...walkFiles(CORE_ROOT, (f) => f.endsWith('.js')),
    ...walkFiles(COMPONENTS_ROOT, (f) => f.endsWith('.js')),
    path.join(RESOURCES_ROOT, 'glass-motion.js'),
  ].filter(existsFile);

  const scriptFiles = walkFiles(SCRIPTS_ROOT, (f) => f.endsWith('.js') || f.endsWith('.mjs'));
  const reactFiles = walkFiles(REACT_ROOT, (f) => f.endsWith('.ts') || f.endsWith('.tsx'));

  for (const file of browserFiles) {
    const specs = extractModuleSpecifiers(readText(file));
    for (const spec of specs) {
      if (!spec.startsWith('./') && !spec.startsWith('../')) {
        errors.push(`External/non-relative import '${spec}' in ${rel(file)}`);
      }
    }
  }

  for (const file of scriptFiles) {
    const specs = extractModuleSpecifiers(readText(file));
    for (const spec of specs) {
      if (!spec.startsWith('./') && !spec.startsWith('../') && !spec.startsWith('node:')) {
        errors.push(`External package import '${spec}' in ${rel(file)}`);
      }
    }
  }

  for (const file of reactFiles) {
    const specs = extractModuleSpecifiers(readText(file));
    for (const spec of specs) {
      const allowed =
        spec === 'react' ||
        spec === 'react-dom' ||
        spec.startsWith('react/') ||
        spec.startsWith('react-dom/') ||
        spec.startsWith('./') ||
        spec.startsWith('../') ||
        spec.startsWith('@/');
      if (!allowed) {
        errors.push(`Disallowed external UI dependency '${spec}' in ${rel(file)}`);
      }
    }
  }

  const totalFiles = browserFiles.length + scriptFiles.length + reactFiles.length;
  record(
    'zero-deps',
    'Zero External Package Imports',
    errors.length === 0,
    `${totalFiles} source files audited`,
    errors
  );
}

// ── Check 3: Live ESM Exports & Physics Invariants ───────────────────────────

async function verifyLiveEsmExports() {
  const errors = [];
  let coreMod = null;
  let shimMod = null;
  let compMod = null;

  try {
    coreMod = await import(pathToFileURL(path.join(CORE_ROOT, 'index.js')).href);
  } catch (err) {
    errors.push(`Failed importing core/index.js: ${err.message}`);
  }

  try {
    shimMod = await import(pathToFileURL(path.join(RESOURCES_ROOT, 'glass-motion.js')).href);
  } catch (err) {
    errors.push(`Failed importing glass-motion.js: ${err.message}`);
  }

  try {
    compMod = await import(pathToFileURL(path.join(COMPONENTS_ROOT, 'index.js')).href);
  } catch (err) {
    errors.push(`Failed importing components/index.js: ${err.message}`);
  }

  if (coreMod) {
    for (const sym of EXPECTED_CORE_EXPORTS) {
      if (!(sym in coreMod)) {
        errors.push(`Missing export '${sym}' in core/index.js`);
      }
    }

    if (typeof coreMod.getMotionPreset === 'function') {
      const defPreset = coreMod.getMotionPreset();
      if (defPreset !== 'fluid') {
        errors.push(`Default motion preset expected 'fluid', got '${defPreset}'`);
      }
    }

    // Verify critically-damped effects springs (zeta ≈ 1.0) across all 3 presets
    if (coreMod.SPRING_PRESETS) {
      for (const presetName of ['fluid', 'calibrated', 'quick']) {
        const preset = coreMod.SPRING_PRESETS[presetName];
        if (!preset) {
          errors.push(`Missing SPRING_PRESETS.${presetName}`);
          continue;
        }
        for (const key of ['effects', 'effectsFast', 'effectsSlow']) {
          const sp = preset[key];
          if (!sp) {
            errors.push(`Missing SPRING_PRESETS.${presetName}.${key}`);
            continue;
          }
          const zeta = sp.damping / (2 * Math.sqrt(sp.stiffness * (sp.mass || 1)));
          if (zeta < 0.98 || zeta > 1.02) {
            errors.push(
              `SPRING_PRESETS.${presetName}.${key} is not critically damped (zeta=${zeta.toFixed(3)}, expected ~1.0)`
            );
          }
        }
      }
    }
  }

  if (shimMod && coreMod) {
    for (const sym of ['initGoogleLiquidGlass', 'SPRING_PRESETS', 'GOOGLE_SEED_PRESETS', 'getOpticalEngine', 'setOpticalTier']) {
      if (!(sym in shimMod)) {
        errors.push(`glass-motion.js shim missing re-export '${sym}'`);
      }
    }
  }

  let verbs = [];
  let symbols = [];

  if (compMod) {
    for (const fn of ['mountGlass', 'getGlassInstance', 'initAllComponents', 'initActions', 'initInputs', 'initOverlays', 'COMPONENT_VERBS']) {
      if (!(fn in compMod)) {
        errors.push(`Missing export '${fn}' in components/index.js`);
      }
    }

    if (Array.isArray(compMod.COMPONENT_VERBS)) {
      verbs = compMod.COMPONENT_VERBS;
      if (verbs.length !== 22) {
        errors.push(`COMPONENT_VERBS expected 22 verbs, found ${verbs.length}`);
      }
      const seenVerbs = new Set();
      const symSet = new Set();
      for (const entry of verbs) {
        if (!entry || typeof entry.verb !== 'string' || !entry.verb.trim()) {
          errors.push('COMPONENT_VERBS contains entry with missing verb');
          continue;
        }
        if (seenVerbs.has(entry.verb)) {
          errors.push(`Duplicate verb '${entry.verb}' in COMPONENT_VERBS`);
        }
        seenVerbs.add(entry.verb);

        if (!Array.isArray(entry.components) || entry.components.length === 0) {
          errors.push(`Verb '${entry.verb}' has empty components array`);
          continue;
        }
        for (const c of entry.components) {
          symSet.add(c);
          if (!(c in compMod)) {
            errors.push(`COMPONENT_VERBS lists '${c}' (verb ${entry.verb}) but components/index.js does not export it`);
          }
        }
      }
      symbols = [...symSet];
    } else {
      errors.push('COMPONENT_VERBS is not an array');
    }
  }

  record(
    'live-esm',
    'Live ESM Exports & Spring Physics',
    errors.length === 0,
    `${EXPECTED_CORE_EXPORTS.length} core exports, ${verbs.length} verbs, ${symbols.length} symbols`,
    errors
  );

  return { coreMod, compMod, verbs, symbols };
}

// ── Check 4A: SKILL.md Sync ──────────────────────────────────────────────────

function verifySkillMd(verbs, symbols) {
  const errors = [];
  const skillPath = path.join(SKILL_ROOT, 'SKILL.md');

  if (!existsFile(skillPath)) {
    record('sync-skill', 'SKILL.md 1:1 Sync & Frontmatter', false, 'SKILL.md missing', [
      `Missing ${rel(skillPath)}`,
    ]);
    return;
  }

  const content = readText(skillPath);

  if (!/^---\r?\n[\s\S]*?name:\s*google-liquid-glass[\s\S]*?description:[\s\S]*?\r?\n---/.test(content)) {
    errors.push('SKILL.md missing valid YAML frontmatter with name: google-liquid-glass and description');
  }

  for (const entry of verbs) {
    if (!hasWord(content, entry.verb)) {
      errors.push(`SKILL.md missing verb '${entry.verb}'`);
    }
  }

  for (const sym of symbols) {
    if (!hasWord(content, sym)) {
      errors.push(`SKILL.md missing component symbol '${sym}'`);
    }
  }

  if (!content.includes(REGISTRY_BASE_URL)) {
    errors.push(`SKILL.md missing shadcn registry base URL ${REGISTRY_BASE_URL}`);
  }
  if (!content.includes('node scripts/verify-skill.mjs')) {
    errors.push('SKILL.md missing reference to `node scripts/verify-skill.mjs`');
  }

  const stalePhrases = [
    'never jelly-like wobble',
    'no jelly hover wobble',
    'no rubber-band button dragging',
    'no accidental melting between neighboring buttons',
  ];
  const lower = content.toLowerCase();
  for (const phrase of stalePhrases) {
    if (lower.includes(phrase)) {
      errors.push(`SKILL.md still contains stale pre-upgrade anti-fluidity ban: "${phrase}"`);
    }
  }

  record(
    'sync-skill',
    'SKILL.md 1:1 Sync & Frontmatter',
    errors.length === 0,
    `${verbs.length}/22 verbs, ${symbols.length}/${symbols.length} symbols`,
    errors
  );
}

// ── Check 4B: Reference Docs & README Sync ───────────────────────────────────

function verifyReferencesAndReadme(verbs, symbols, coreMod) {
  const errors = [];
  const compDocPath = path.join(REFERENCES_ROOT, 'components.md');
  const tokensDocPath = path.join(REFERENCES_ROOT, 'design-tokens.md');
  const layoutDocPath = path.join(REFERENCES_ROOT, 'layout-patterns.md');
  const readmePath = path.join(REPO_ROOT, 'README.md');

  for (const p of [compDocPath, tokensDocPath, layoutDocPath, readmePath]) {
    if (!existsFile(p) || readText(p).trim().length < 200) {
      errors.push(`Missing or empty documentation file: ${rel(p)}`);
    }
  }

  if (existsFile(compDocPath)) {
    const compDoc = readText(compDocPath);
    for (const entry of verbs) {
      if (!hasWord(compDoc, entry.verb)) {
        errors.push(`references/components.md missing verb '${entry.verb}'`);
      }
    }
    for (const sym of symbols) {
      if (!hasWord(compDoc, sym)) {
        errors.push(`references/components.md missing component '${sym}'`);
      }
    }
    for (const slug of EXPECTED_COMPONENT_SLUGS) {
      if (!compDoc.includes(slug)) {
        errors.push(`references/components.md missing shadcn slug '${slug}'`);
      }
    }
  }

  if (existsFile(tokensDocPath) && coreMod?.GOOGLE_SEED_PRESETS) {
    const tokensDoc = readText(tokensDocPath);
    for (const [presetKey, hex] of Object.entries(coreMod.GOOGLE_SEED_PRESETS)) {
      if (!tokensDoc.includes(presetKey) || !tokensDoc.toUpperCase().includes(hex.toUpperCase())) {
        errors.push(`references/design-tokens.md missing seed preset '${presetKey}' (${hex})`);
      }
    }
    for (const tier of ['webgl2', 'svg', 'css', 'solid']) {
      if (!tokensDoc.includes(tier)) {
        errors.push(`references/design-tokens.md missing optical tier '${tier}'`);
      }
    }
  }

  if (existsFile(layoutDocPath)) {
    const layoutDoc = readText(layoutDocPath);
    if (!layoutDoc.includes('isolation: isolate')) {
      errors.push('references/layout-patterns.md missing WebGL2 `isolation: isolate` stacking warning');
    }
    if (!layoutDoc.includes('6px') || !layoutDoc.includes('8px')) {
      errors.push('references/layout-patterns.md missing < 6px cohesion vs >= 8px standalone spacing rules');
    }
  }

  if (existsFile(readmePath)) {
    const readme = readText(readmePath);
    for (const needle of [
      REGISTRY_BASE_URL,
      'node scripts/build-artifacts.mjs',
      'node scripts/verify-skill.mjs',
      'llms.txt',
      'showcase.html',
    ]) {
      if (!readme.includes(needle)) {
        errors.push(`README.md missing expected reference: '${needle}'`);
      }
    }
  }

  record(
    'sync-docs',
    'References & README Sync',
    errors.length === 0,
    `4 docs verified (${symbols.length} symbols, ${EXPECTED_COMPONENT_SLUGS.length} slugs)`,
    errors
  );
}

// ── Check 4C: React 19 Layer Sync & Balance ──────────────────────────────────

function collectTsExportedSymbols(filePath, visited = new Set()) {
  const abs = path.resolve(filePath);
  if (visited.has(abs) || !existsFile(abs)) return new Set();
  visited.add(abs);

  const clean = stripJsComments(readText(abs));
  const exported = new Set();

  // Direct declarations: export [async] function|class|const|let|var NAME
  const declRe = /(?:^|[\s;{}])export\s+(?:async\s+)?(?:function|class|const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)/g;
  let m;
  while ((m = declRe.exec(clean)) !== null) {
    exported.add(m[1]);
  }

  // Named export lists: export { A, B as C } [from '...']
  const listRe = /(?:^|[\s;{}])export\s*\{([^}]+)\}(?:\s*from\s*['"]([^'"]+)['"])?/g;
  while ((m = listRe.exec(clean)) !== null) {
    const items = m[1].split(',');
    for (const raw of items) {
      const trimmed = raw.trim().replace(/^type\s+/, '');
      if (!trimmed) continue;
      const asMatch = trimmed.match(/^([A-Za-z_$][A-Za-z0-9_$]*)\s+as\s+([A-Za-z_$][A-Za-z0-9_$]*)$/);
      if (asMatch) {
        exported.add(asMatch[2]);
      } else if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(trimmed)) {
        exported.add(trimmed);
      }
    }
  }

  // Wildcard re-exports: export * from './actions'
  const starRe = /(?:^|[\s;{}])export\s+\*\s+from\s+['"]([^'"]+)['"]/g;
  while ((m = starRe.exec(clean)) !== null) {
    const targetSpec = m[1];
    if (targetSpec.startsWith('./') || targetSpec.startsWith('../')) {
      const base = path.resolve(path.dirname(abs), targetSpec);
      const candidates = [
        base,
        `${base}.ts`,
        `${base}.tsx`,
        `${base}.js`,
        base.replace(/\.js$/, '.ts'),
        base.replace(/\.js$/, '.tsx'),
      ];
      const found = candidates.find(existsFile);
      if (found) {
        for (const sym of collectTsExportedSymbols(found, visited)) {
          exported.add(sym);
        }
      }
    }
  }

  return exported;
}

function verifyReactLayer(symbols) {
  const errors = [];
  const expectedFiles = [
    'index.ts',
    'provider.tsx',
    'glass-surface.tsx',
    'actions.tsx',
    'inputs.tsx',
    'overlays.tsx',
  ];

  for (const name of expectedFiles) {
    const full = path.join(REACT_ROOT, name);
    if (!existsFile(full)) {
      errors.push(`Missing React 19 file: ${rel(full)}`);
    } else {
      const code = readText(full);
      const bal = checkBalancedDelimiters(code, name.endsWith('.tsx'));
      if (!bal.ok) {
        errors.push(`Syntax balance error in ${rel(full)}: ${bal.error}`);
      }
    }
  }

  const indexPath = path.join(REACT_ROOT, 'index.ts');
  let exportedCount = 0;
  if (existsFile(indexPath)) {
    const exported = collectTsExportedSymbols(indexPath);
    exportedCount = exported.size;
    const requiredReactSymbols = [
      ...symbols,
      'GlassProvider',
      'GlassSurface',
      'GlassCohesionGroup',
      'useGlassEngine',
      'useDynamicColor',
      'useOpticalTier',
      'useMotionPreset',
      'useOpticalConfig',
      'useToast',
      'COMPONENT_VERBS',
    ];
    for (const sym of requiredReactSymbols) {
      if (!exported.has(sym)) {
        errors.push(`registry/react/google-liquid-glass/index.ts does not export '${sym}'`);
      }
    }
  }

  record(
    'sync-react',
    'React 19 Layer Exports & Syntax',
    errors.length === 0,
    `${expectedFiles.length} TS/TSX files, ${exportedCount} barrel exports`,
    errors
  );
}

// ── Check 4D: shadcn Registry Manifest & Items ───────────────────────────────

function verifyShadcnRegistry() {
  const errors = [];
  const manifestPath = path.join(REGISTRY_ROOT, 'registry.json');
  const allExpectedSlugs = [...EXPECTED_BUNDLES, ...EXPECTED_COMPONENT_SLUGS];

  if (!existsFile(manifestPath)) {
    errors.push(`Missing ${rel(manifestPath)}`);
  } else {
    try {
      const manifest = JSON.parse(readText(manifestPath));
      if (!manifest.$schema || !String(manifest.$schema).includes('ui.shadcn.com/schema/registry.json')) {
        errors.push(`registry.json invalid $schema: ${manifest.$schema}`);
      }
      if (!manifest.name || !manifest.homepage) {
        errors.push('registry.json missing required name or homepage');
      }
      if (!Array.isArray(manifest.items)) {
        errors.push('registry.json items must be an array');
      } else {
        const itemNames = new Set(manifest.items.map((it) => it?.name));
        for (const slug of allExpectedSlugs) {
          if (!itemNames.has(slug)) {
            errors.push(`registry.json missing item '${slug}'`);
          }
        }
      }
    } catch (err) {
      errors.push(`registry.json invalid JSON: ${err.message}`);
    }
  }

  let validatedItems = 0;
  let totalEmbeddedFiles = 0;

  for (const slug of allExpectedSlugs) {
    const itemPath = path.join(REGISTRY_ITEMS_ROOT, `${slug}.json`);
    if (!existsFile(itemPath)) {
      errors.push(`Missing shadcn registry item: ${rel(itemPath)}`);
      continue;
    }

    let item;
    try {
      item = JSON.parse(readText(itemPath));
    } catch (err) {
      errors.push(`${rel(itemPath)} invalid JSON: ${err.message}`);
      continue;
    }

    validatedItems += 1;

    if (!item.$schema || !String(item.$schema).includes('ui.shadcn.com/schema/registry-item.json')) {
      errors.push(`${rel(itemPath)} invalid $schema: ${item.$schema}`);
    }
    if (item.name !== slug) {
      errors.push(`${rel(itemPath)} name '${item.name}' does not match filename slug '${slug}'`);
    }
    if (typeof item.type !== 'string' || !item.type.startsWith('registry:')) {
      errors.push(`${rel(itemPath)} invalid type '${item.type}'`);
    }
    if (!item.title || !item.description) {
      errors.push(`${rel(itemPath)} missing title or description`);
    }

    const files = Array.isArray(item.files) ? item.files : [];
    const deps = Array.isArray(item.registryDependencies) ? item.registryDependencies : [];

    if (slug !== 'all' && files.length === 0) {
      errors.push(`${rel(itemPath)} must embed at least one file`);
    }
    if (files.length === 0 && deps.length === 0) {
      errors.push(`${rel(itemPath)} has neither files nor registryDependencies`);
    }

    for (const f of files) {
      totalEmbeddedFiles += 1;
      if (!f || typeof f.path !== 'string' || !f.path.trim()) {
        errors.push(`${rel(itemPath)} contains file entry with missing path`);
      }
      if (!f || typeof f.type !== 'string' || !f.type.startsWith('registry:')) {
        errors.push(`${rel(itemPath)} contains file entry with invalid type '${f?.type}'`);
      }
      if (!f || typeof f.content !== 'string' || f.content.trim().length === 0) {
        errors.push(`${rel(itemPath)} file '${f?.path || '(unknown)'}' has empty content`);
      } else if (existsFile(path.join(REPO_ROOT, f.path)) && readText(path.join(REPO_ROOT, f.path)) !== f.content) {
        errors.push(`${rel(itemPath)} embeds an outdated ${f.path}; run node scripts/build-artifacts.mjs`);
      }
    }

    for (const dep of deps) {
      if (typeof dep !== 'string' || !dep.startsWith(REGISTRY_BASE_URL) || !dep.endsWith('.json')) {
        errors.push(
          `${rel(itemPath)} registryDependency '${dep}' must use base URL ${REGISTRY_BASE_URL}<slug>.json`
        );
      } else {
        const depSlug = dep.slice(REGISTRY_BASE_URL.length, -'.json'.length);
        const depPath = path.join(REGISTRY_ITEMS_ROOT, `${depSlug}.json`);
        if (!existsFile(depPath)) {
          errors.push(`${rel(itemPath)} references missing dependency ${rel(depPath)}`);
        }
      }
    }
  }

  record(
    'sync-registry',
    'shadcn Registry Manifest & Items',
    errors.length === 0,
    `${validatedItems}/${allExpectedSlugs.length} items, ${totalEmbeddedFiles} embedded files`,
    errors
  );
}

// ── Check 4E: llms.txt & llms-full.txt Sync ──────────────────────────────────

function verifyLlmsTxt(verbs, symbols) {
  const errors = [];
  const llmsPath = path.join(REPO_ROOT, 'llms.txt');
  const llmsFullPath = path.join(REPO_ROOT, 'llms-full.txt');

  let llms = '';
  let llmsFull = '';

  if (!existsFile(llmsPath)) {
    errors.push('Missing llms.txt at repo root');
  } else {
    llms = readText(llmsPath);
    if (llms.trim().length < 200) errors.push('llms.txt is unexpectedly short/empty');
  }

  if (!existsFile(llmsFullPath)) {
    errors.push('Missing llms-full.txt at repo root');
  } else {
    llmsFull = readText(llmsFullPath);
    if (llmsFull.trim().length < 1000) errors.push('llms-full.txt is unexpectedly short/empty');
  }

  if (llms && llmsFull && llmsFull.length <= llms.length) {
    errors.push('llms-full.txt should be larger than llms.txt');
  }

  if (llms) {
    if (!llms.includes(REGISTRY_BASE_URL)) {
      errors.push(`llms.txt missing registry base URL ${REGISTRY_BASE_URL}`);
    }
    for (const entry of verbs) {
      if (!hasWord(llms, entry.verb)) {
        errors.push(`llms.txt missing verb '${entry.verb}'`);
      }
    }
  }

  if (llmsFull) {
    if (!llmsFull.includes(REGISTRY_BASE_URL)) {
      errors.push(`llms-full.txt missing registry base URL ${REGISTRY_BASE_URL}`);
    }
    for (const entry of verbs) {
      if (!hasWord(llmsFull, entry.verb)) {
        errors.push(`llms-full.txt missing verb '${entry.verb}'`);
      }
    }
    for (const sym of symbols) {
      if (!hasWord(llmsFull, sym)) {
        errors.push(`llms-full.txt missing component symbol '${sym}'`);
      }
    }
  }

  record(
    'sync-llms',
    'llms.txt & llms-full.txt Sync',
    errors.length === 0,
    `llms.txt (${llms.length} B), llms-full.txt (${llmsFull.length} B)`,
    errors
  );
}

// ── Check 4F: Showcase 22-Verb Coverage & Zero Idle RAF ──────────────────────

function verifyShowcase(verbs, symbols) {
  const errors = [];
  const htmlPath = path.join(EXAMPLES_ROOT, 'showcase.html');
  const cssPath = path.join(EXAMPLES_ROOT, 'showcase.css');
  const jsPath = path.join(EXAMPLES_ROOT, 'showcase.js');

  for (const p of [htmlPath, cssPath, jsPath]) {
    if (!existsFile(p) || readText(p).trim().length < 100) {
      errors.push(`Missing or empty showcase file: ${rel(p)}`);
    }
  }

  let matchedVerbs = 0;
  let matchedSymbols = 0;

  if (existsFile(htmlPath) && existsFile(jsPath)) {
    const html = readText(htmlPath);
    const js = readText(jsPath);
    const combined = `${html}\n${js}`;

    for (const tag of ['<html', '</html>', '<head', '</head>', '<body', '</body>']) {
      if (!html.toLowerCase().includes(tag)) {
        errors.push(`showcase.html missing structural tag ${tag}`);
      }
    }
    if (!html.includes('showcase.css') || !html.includes('showcase.js')) {
      errors.push('showcase.html must load both showcase.css and showcase.js');
    }

    for (const entry of verbs) {
      const verbAttrRe = new RegExp(`data-showcase-verb\\s*=\\s*['"]${escapeRegex(entry.verb)}['"]`, 'i');
      if (verbAttrRe.test(combined)) {
        matchedVerbs += 1;
      } else {
        errors.push(`showcase missing data-showcase-verb="${entry.verb}" section`);
      }
    }

    for (const sym of symbols) {
      if (hasWord(combined, sym)) {
        matchedSymbols += 1;
      } else {
        errors.push(`showcase missing representation of component '${sym}'`);
      }
    }

    // Verify showcase.js does NOT run a continuous idle requestAnimationFrame loop
    const jsNoComments = stripJsComments(js);
    if (/\brequestAnimationFrame\s*\(/.test(jsNoComments)) {
      // Allow at most one-shot layout flush if NOT self-recursing; flag any recursive/looping RAF
      const fnLoopRe = /function\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\([^)]*\)\s*\{[\s\S]*?\brequestAnimationFrame\s*\(\s*\1\s*\)/g;
      const arrowLoopRe = /const\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*\([^)]*\)\s*=>\s*\{[\s\S]*?\brequestAnimationFrame\s*\(\s*\1\s*\)/g;
      if (fnLoopRe.test(jsNoComments) || arrowLoopRe.test(jsNoComments)) {
        errors.push('showcase.js contains a continuous self-scheduling requestAnimationFrame loop (violates 0% idle GPU)');
      } else {
        // Also check for any RAF inside telemetry/status polling or tick loops
        const rafMatches = [...jsNoComments.matchAll(/requestAnimationFrame\s*\(([^)]*)\)/g)];
        for (const m of rafMatches) {
          if (/\b(tick|loop|frame|animate|render|poll|telemetry)\b/i.test(m[1])) {
            errors.push(`showcase.js schedules continuous RAF callback '${m[1].trim()}' (violates 0% idle GPU)`);
          }
        }
      }
    }
  }

  record(
    'sync-showcase',
    'Showcase 22-Verb Coverage & 0% Idle RAF',
    errors.length === 0,
    `${matchedVerbs}/22 verbs, ${matchedSymbols}/${symbols.length} symbols`,
    errors
  );
}

// ── Check 4G: Stack Neutrality & Quality Gate ────────────────────────────────

function verifyNeutralityAndGate() {
  const errors = [];
  const docs = {
    'SKILL.md': path.join(SKILL_ROOT, 'SKILL.md'),
    'references/glass-quality.md': path.join(REFERENCES_ROOT, 'glass-quality.md'),
    'references/stack-integration.md': path.join(REFERENCES_ROOT, 'stack-integration.md'),
    'references/components.md': path.join(REFERENCES_ROOT, 'components.md'),
    'README.md': path.join(REPO_ROOT, 'README.md'),
    'llms.txt': path.join(REPO_ROOT, 'llms.txt'),
  };
  const stacks = 'react|next\\.js|vue|nuxt|svelte|angular|solid-?js|astro|vanilla|tailwind|shadcn|typescript|vite';
  const steering = [
    new RegExp(`\\b(?:${stacks})\\b[^\\n.]{0,60}\\b(?:recommended|preferred|by default|first choice)\\b`, 'i'),
    new RegExp(`\\b(?:recommended|preferred|prefer|default to)\\b[^\\n.]{0,40}\\b(?:${stacks})\\b`, 'i'),
  ];
  for (const [name, file] of Object.entries(docs)) {
    if (!existsFile(file)) {
      errors.push(`Missing ${name}`);
      continue;
    }
    const text = readText(file);
    for (const re of steering) {
      const m = re.exec(text);
      if (m) errors.push(`${name} steers agents toward one stack: "${m[0].trim()}"`);
    }
  }
  if (existsFile(docs['SKILL.md'])) {
    const skill = readText(docs['SKILL.md']);
    const named = skill.replace(/^- Optional typed wrappers.*$/m, '').match(new RegExp(`\\b(?:${stacks})\\b`, 'i'));
    if (named) errors.push(`SKILL.md names a specific stack ("${named[0]}"); keep stack details in references/stack-integration.md`);
    for (const needle of ['scripts/audit-glass.mjs', 'mountGlass', 'references/glass-quality.md', 'references/stack-integration.md']) {
      if (!skill.includes(needle)) errors.push(`SKILL.md no longer mentions ${needle}`);
    }
  }
  record(
    'neutral-gate',
    'Stack Neutrality & Quality Gate',
    errors.length === 0,
    `${Object.keys(docs).length} docs free of stack steering, audit required`,
    errors
  );
}

// ── Check 5: CSS Brace Balance, @import Resolution & SVG Filter ──────────────

function verifyCssAndSvg() {
  const errors = [];
  const cssFiles = [
    path.join(RESOURCES_ROOT, 'tokens.css'),
    path.join(COMPONENTS_ROOT, 'components.css'),
    path.join(COMPONENTS_ROOT, 'actions.css'),
    path.join(COMPONENTS_ROOT, 'inputs.css'),
    path.join(COMPONENTS_ROOT, 'overlays.css'),
    path.join(EXAMPLES_ROOT, 'showcase.css'),
  ];

  let checkedCss = 0;
  let checkedImports = 0;

  for (const file of cssFiles) {
    if (!existsFile(file)) {
      errors.push(`Missing CSS file: ${rel(file)}`);
      continue;
    }
    checkedCss += 1;
    const css = readText(file);
    const bal = checkCssBraces(css);
    if (!bal.ok) {
      errors.push(`${rel(file)}: ${bal.error}`);
    }

    // Resolve local @import rules
    const cssNoComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const importRe = /@import\s+(?:url\(\s*['"]?([^'")\s]+)['"]?\s*\)|['"]([^'"]+)['"])/g;
    let m;
    while ((m = importRe.exec(cssNoComments)) !== null) {
      const target = m[1] || m[2];
      if (!target || /^https?:\/\//i.test(target)) continue;
      checkedImports += 1;
      const resolved = path.resolve(path.dirname(file), target);
      if (!existsFile(resolved)) {
        errors.push(`${rel(file)}: unresolved @import '${target}' -> ${rel(resolved)}`);
      }
    }
  }

  const svgPath = path.join(RESOURCES_ROOT, 'glass-refraction.svg');
  if (!existsFile(svgPath)) {
    errors.push(`Missing SVG filter file: ${rel(svgPath)}`);
  } else {
    const svg = readText(svgPath);
    for (const id of ['glg-rim-refract', 'glg-card-refract']) {
      if (!svg.includes(`id="${id}"`) && !svg.includes(`id='${id}'`)) {
        errors.push(`${rel(svgPath)} missing filter #${id}`);
      }
    }
  }

  record(
    'css-svg',
    'CSS Braces, @imports & SVG Filters',
    errors.length === 0,
    `${checkedCss} stylesheets, ${checkedImports} local @imports, 2 SVG filters`,
    errors
  );
}

// ── Check 6: Live WCAG AA (>= 4.5:1) Contrast Verification ───────────────────

function parseCssHexTokens(blockText) {
  const vars = {};
  const re = /(--md-sys-color-[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{3,6})\s*;/g;
  let m;
  while ((m = re.exec(blockText)) !== null) {
    vars[m[1]] = m[2];
  }
  return vars;
}

function verifyWcagContrast(coreMod) {
  const errors = [];
  if (!coreMod || !coreMod.GOOGLE_SEED_PRESETS || !coreMod.generateM3Palette || !coreMod.contrastRatio) {
    record('wcag-aa', 'WCAG AA (>= 4.5:1) Contrast Audit', false, 'dynamic-color.js unavailable', [
      'Cannot run WCAG contrast check because dynamic-color exports failed to load',
    ]);
    return;
  }

  const { GOOGLE_SEED_PRESETS, generateM3Palette, contrastRatio } = coreMod;
  const presets = Object.entries(GOOGLE_SEED_PRESETS);

  if (presets.length !== 6) {
    errors.push(`Expected 6 GOOGLE_SEED_PRESETS, found ${presets.length}`);
  }

  const dynamicPairs = [
    ['onPrimary', 'primary'],
    ['onPrimaryContainer', 'primaryContainer'],
    ['onSecondary', 'secondary'],
    ['onSecondaryContainer', 'secondaryContainer'],
    ['onTertiary', 'tertiary'],
    ['onTertiaryContainer', 'tertiaryContainer'],
    ['onError', 'error'],
    ['onErrorContainer', 'errorContainer'],
    ['onSurface', 'surface'],
    ['onSurface', 'surfaceContainerLowest'],
    ['onSurface', 'surfaceContainerLow'],
    ['onSurface', 'surfaceContainer'],
    ['onSurface', 'surfaceContainerHigh'],
    ['onSurface', 'surfaceContainerHighest'],
    ['onSurfaceVariant', 'surface'],
    ['onSurfaceVariant', 'surfaceContainerLow'],
    ['onSurfaceVariant', 'surfaceContainerHigh'],
    ['onSurfaceVariant', 'surfaceContainerHighest'],
    ['inverseOnSurface', 'inverseSurface'],
    ['inversePrimary', 'inverseSurface'],
  ];

  let totalChecked = 0;
  let minRatio = Infinity;
  let minLabel = '';

  for (const [presetName, seedHex] of presets) {
    const palette = generateM3Palette(seedHex);
    for (const mode of ['light', 'dark']) {
      const scheme = palette[mode];
      for (const [fgKey, bgKey] of dynamicPairs) {
        const fg = scheme[fgKey];
        const bg = scheme[bgKey];
        if (!fg || !bg) {
          errors.push(`Missing token ${fgKey} or ${bgKey} in ${presetName}.${mode}`);
          continue;
        }
        const ratio = contrastRatio(fg, bg);
        totalChecked += 1;
        if (ratio < minRatio) {
          minRatio = ratio;
          minLabel = `${presetName}.${mode} ${fgKey}/${bgKey}`;
        }
        if (ratio < 4.5) {
          errors.push(
            `WCAG AA FAIL (${ratio.toFixed(2)}:1 < 4.5:1): ${presetName}.${mode} ${fgKey} (${fg}) on ${bgKey} (${bg})`
          );
        }
      }
    }
  }

  // Also verify static default Light & Dark CSS tokens in resources/tokens.css
  const tokensPath = path.join(RESOURCES_ROOT, 'tokens.css');
  if (existsFile(tokensPath)) {
    const tokensCss = readText(tokensPath);
    const lightMatch = tokensCss.match(/:root\s*\{([\s\S]*?)\n\}/);
    const darkMatch = tokensCss.match(/:root\[data-theme='dark'\]\s*\{([\s\S]*?)\n\}/);

    const staticPairs = [
      ['--md-sys-color-on-primary', '--md-sys-color-primary'],
      ['--md-sys-color-on-primary-container', '--md-sys-color-primary-container'],
      ['--md-sys-color-on-secondary', '--md-sys-color-secondary'],
      ['--md-sys-color-on-secondary-container', '--md-sys-color-secondary-container'],
      ['--md-sys-color-on-tertiary', '--md-sys-color-tertiary'],
      ['--md-sys-color-on-tertiary-container', '--md-sys-color-tertiary-container'],
      ['--md-sys-color-on-error', '--md-sys-color-error'],
      ['--md-sys-color-on-error-container', '--md-sys-color-error-container'],
      ['--md-sys-color-on-surface', '--md-sys-color-surface'],
      ['--md-sys-color-on-surface', '--md-sys-color-surface-container-highest'],
      ['--md-sys-color-on-surface-variant', '--md-sys-color-surface'],
      ['--md-sys-color-on-surface-variant', '--md-sys-color-surface-container-highest'],
      ['--md-sys-color-inverse-on-surface', '--md-sys-color-inverse-surface'],
      ['--md-sys-color-inverse-primary', '--md-sys-color-inverse-surface'],
    ];

    for (const [label, match] of [
      ['tokens.css:light', lightMatch],
      ['tokens.css:dark', darkMatch],
    ]) {
      if (!match) {
        errors.push(`Could not parse ${label} block in tokens.css`);
        continue;
      }
      const vars = parseCssHexTokens(match[1]);
      for (const [fgKey, bgKey] of staticPairs) {
        const fg = vars[fgKey];
        const bg = vars[bgKey];
        if (!fg || !bg) {
          errors.push(`Missing static token ${fgKey} or ${bgKey} in ${label}`);
          continue;
        }
        const ratio = contrastRatio(fg, bg);
        totalChecked += 1;
        if (ratio < minRatio) {
          minRatio = ratio;
          minLabel = `${label} ${fgKey}/${bgKey}`;
        }
        if (ratio < 4.5) {
          errors.push(
            `WCAG AA FAIL (${ratio.toFixed(2)}:1 < 4.5:1): ${label} ${fgKey} (${fg}) on ${bgKey} (${bg})`
          );
        }
      }
    }
  }

  record(
    'wcag-aa',
    'WCAG AA (>= 4.5:1) Contrast Audit',
    errors.length === 0,
    `${totalChecked} pairs verified (min ${Number.isFinite(minRatio) ? minRatio.toFixed(2) : 'N/A'}:1 @ ${minLabel})`,
    errors
  );
}

// ── Reporting ────────────────────────────────────────────────────────────────

function printReport() {
  const colCheck = 42;
  const colStatus = 8;
  const colDetail = 56;
  const divider = '-'.repeat(colCheck + colStatus + colDetail + 10);

  console.log('\nGoogle Liquid Glass (`kas-design`) — Verification Report');
  console.log(divider);
  console.log(
    `| ${'Check'.padEnd(colCheck)} | ${'Status'.padEnd(colStatus)} | ${'Details'.padEnd(colDetail)} |`
  );
  console.log(divider);

  let passedCount = 0;
  for (const r of results) {
    if (r.passed) passedCount += 1;
    const status = r.passed ? 'PASS' : 'FAIL';
    const detail = r.summary.length > colDetail ? `${r.summary.slice(0, colDetail - 1)}…` : r.summary;
    console.log(
      `| ${r.name.padEnd(colCheck)} | ${status.padEnd(colStatus)} | ${detail.padEnd(colDetail)} |`
    );
  }
  console.log(divider);

  const failed = results.filter((r) => !r.passed);
  if (failed.length > 0) {
    console.log(`\nFailures (${failed.length}/${results.length} checks failed):`);
    for (const f of failed) {
      console.log(`\n  [FAIL] ${f.name}`);
      for (const e of f.errors) {
        console.log(`    - ${e}`);
      }
    }
    console.log('');
    return false;
  }

  console.log(`\nAll ${passedCount}/${results.length} verification checks passed.\n`);
  return true;
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  verifyJsSyntax();
  verifyZeroExternalImports();
  const { coreMod, verbs, symbols } = await verifyLiveEsmExports();
  verifySkillMd(verbs, symbols);
  verifyReferencesAndReadme(verbs, symbols, coreMod);
  verifyReactLayer(symbols);
  verifyShadcnRegistry();
  verifyLlmsTxt(verbs, symbols);
  verifyShowcase(verbs, symbols);
  verifyNeutralityAndGate();
  verifyCssAndSvg();
  verifyWcagContrast(coreMod);

  const allPassed = printReport();
  process.exit(allPassed ? 0 : 1);
}

main().catch((err) => {
  console.error('Unexpected verifier failure:', err);
  process.exit(1);
});
