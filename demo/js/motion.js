// Damped springs. Every motion in the demo is driven from here, and the renderer steps them
// once per frame so glass and labels move together.

export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

const TUNINGS = {
  fluid: {
    spatialFast: [460, 24],
    spatial: [320, 20],
    spatialSlow: [210, 18],
    effectsFast: [620, 49.8],
    effects: [380, 39],
    effectsSlow: [240, 31],
    swell: 1.032,
    wobble: 1.45,
    pull: 6.5,
    press: 0.945,
    stretch: 0.055,
  },
  calibrated: {
    spatialFast: [520, 36],
    spatial: [380, 30],
    spatialSlow: [240, 25],
    effectsFast: [660, 51.4],
    effects: [420, 41],
    effectsSlow: [260, 32.2],
    swell: 1.012,
    wobble: 0.42,
    pull: 2,
    press: 0.975,
    stretch: 0.018,
  },
};

let tuningName = 'fluid';
let tuning = TUNINGS.fluid;
const active = new Set();

// Until a renderer takes over, springs run on their own frame loop. The demo's fallback, which
// has no renderer, keeps using it.
let raf = 0;
let last = 0;
let wake = () => {
  if (raf) return;
  raf = requestAnimationFrame(function tick(now) {
    const moving = stepSprings(last ? Math.min((now - last) / 1000, 0.05) : 1 / 60);
    last = moving ? now : 0;
    raf = moving ? requestAnimationFrame(tick) : 0;
  });
};

export const getTuning = () => tuning;
export const getTuningName = () => tuningName;

export function setTuning(name) {
  if (!TUNINGS[name]) return;
  tuningName = name;
  tuning = TUNINGS[name];
  writeCssSprings();
}

/** The renderer registers itself here so a spring that starts moving also starts the frame loop. */
export function onWake(fn) {
  wake = fn;
}

export class Spring {
  constructor(value = 0, kind = 'spatial', onChange = null, precision = 0.01) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.kind = kind;
    this.onChange = onChange;
    this.precision = precision;
  }

  // With reduced motion requested, geometry jumps to its target. Color and opacity may still fade.
  set(target, immediate = false) {
    this.target = target;
    if (immediate || (reduceMotion.matches && this.kind.startsWith('spatial'))) {
      this.value = target;
      this.velocity = 0;
      active.delete(this);
      this.onChange?.(target, 0);
    } else {
      active.add(this);
    }
    wake();
  }

  kick(velocity) {
    if (reduceMotion.matches) return;
    this.velocity += velocity;
    active.add(this);
    wake();
  }

  get moving() {
    return active.has(this);
  }
}

/** Advances every moving spring by dt seconds. Returns true while anything is still moving. */
export function stepSprings(dt) {
  if (!active.size) return false;
  const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / steps;
  for (const s of active) {
    const [k, c] = tuning[s.kind];
    for (let i = 0; i < steps; i++) {
      s.velocity += (-k * (s.value - s.target) - c * s.velocity) * h;
      s.value += s.velocity * h;
    }
    if (Math.abs(s.velocity) < s.precision * 12 && Math.abs(s.value - s.target) < s.precision) {
      s.value = s.target;
      s.velocity = 0;
      active.delete(s);
    }
    s.onChange?.(s.value, s.velocity);
  }
  return active.size > 0;
}

// Small layout properties (margins, corner radii, fills) animate with CSS transitions. Their
// easing curves are sampled from the same springs, so they share one feel.
function sampleSpring([k, c]) {
  let x = 0;
  let v = 0;
  let t = 0;
  const h = 1 / 600;
  const points = [];
  while (t < 2) {
    if (Math.round(t / h) % 12 === 0) points.push(x);
    v += (-k * (x - 1) - c * v) * h;
    x += v * h;
    t += h;
    if (Math.abs(v) < 0.01 && Math.abs(x - 1) < 0.002) break;
  }
  points.push(1);
  return { easing: `linear(${points.map((p) => +p.toFixed(3)).join(', ')})`, ms: Math.round(t * 1000) };
}

function writeCssSprings() {
  const root = document.documentElement.style;
  for (const [name, kind] of [
    ['spatial-fast', 'spatialFast'],
    ['spatial', 'spatial'],
    ['spatial-slow', 'spatialSlow'],
    ['effects-fast', 'effectsFast'],
    ['effects', 'effects'],
    ['effects-slow', 'effectsSlow'],
  ]) {
    const { easing, ms } = sampleSpring(tuning[kind]);
    root.setProperty(`--ease-${name}`, easing);
    root.setProperty(`--dur-${name}`, `${ms}ms`);
  }
}

writeCssSprings();
