/**
 * Google Liquid Glass — Zero-Dependency Motion & Optical Interaction Runtime
 *
 * Provides three calibrated interactions that bridge Liquid Glass tactile optics
 * with Material 3 Expressive motion physics:
 *  1. Refractive Glass Ripple ([data-glg-ripple]): pointer-origin luminous wave.
 *  2. Travelling Glass Lens ([data-glg-tabs]): spring-driven refracting active pill.
 *  3. Subtle Specular Rim ([data-glg-specular]): calm cursor-aimed inner highlight.
 *
 * Framework-agnostic ES module: call initGoogleLiquidGlass() on mount (or in useEffect).
 */

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * 1. Pointer-origin Refractive Glass Ripple Glow.
 * Works on mouse, touch, and keyboard activation (Enter/Space).
 */
export function attachGlassRipple(el) {
  const spawn = (clientX, clientY) => {
    if (prefersReducedMotion() || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const x = clientX !== null ? clientX - rect.left : rect.width / 2;
    const y = clientY !== null ? clientY - rect.top : rect.height / 2;
    const maxDist = Math.hypot(
      Math.max(x, rect.width - x),
      Math.max(y, rect.height - y)
    );
    const diameter = Math.max(rect.width, rect.height) * 0.5 + maxDist * 2;

    const wave = document.createElement('span');
    wave.className = 'glg-ripple-wave';
    wave.setAttribute('aria-hidden', 'true');
    wave.style.left = `${x}px`;
    wave.style.top = `${y}px`;
    wave.style.width = `${diameter}px`;
    wave.style.height = `${diameter}px`;
    el.appendChild(wave);

    wave.addEventListener('animationend', () => wave.remove(), { once: true });
    window.setTimeout(() => wave.remove(), 700);
  };

  const onPointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    spawn(e.clientX, e.clientY);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') spawn(null, null);
  };

  el.addEventListener('pointerdown', onPointerDown);
  el.addEventListener('keydown', onKeyDown);

  return () => {
    el.removeEventListener('pointerdown', onPointerDown);
    el.removeEventListener('keydown', onKeyDown);
  };
}

/**
 * 2. Travelling Glass Lens for Segmented Controls / Tabs.
 * Expects child elements matching [role="tab"] or [role="radio"] with aria-selected="true" / aria-checked="true".
 */
export function attachTravellingLens(container) {
  let lens = container.querySelector(':scope > .glg-tabs-lens');
  if (!lens) {
    lens = document.createElement('span');
    lens.className = 'glg-tabs-lens';
    lens.setAttribute('aria-hidden', 'true');
    container.prepend(lens);
  }

  const getActive = () =>
    container.querySelector('[aria-selected="true"], [aria-checked="true"], [data-active="true"]');

  const sync = (immediate = false) => {
    const active = getActive();
    if (!active) {
      lens.style.opacity = '0';
      return;
    }
    const cRect = container.getBoundingClientRect();
    const aRect = active.getBoundingClientRect();
    const x = aRect.left - cRect.left - container.clientLeft;
    const w = aRect.width;

    if (immediate) lens.style.transition = 'none';
    container.style.setProperty('--glg-lens-x', `${x.toFixed(2)}px`);
    container.style.setProperty('--glg-lens-w', `${w.toFixed(2)}px`);
    lens.style.opacity = '1';
    if (immediate) {
      lens.getBoundingClientRect();
      lens.style.transition = '';
    }
  };

  // Initial layout placement without jump animation
  sync(true);

  const observer = new MutationObserver(() => sync(false));
  observer.observe(container, {
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-selected', 'aria-checked', 'data-active'],
  });

  const ro = new ResizeObserver(() => sync(true));
  ro.observe(container);

  const onKeyDown = (e) => {
    const tabs = Array.from(container.querySelectorAll('[role="tab"], [role="radio"]')).filter(
      (t) => !t.disabled
    );
    if (!tabs.length) return;
    const idx = tabs.indexOf(document.activeElement);
    if (idx === -1) return;

    let next = -1;
    if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;

    if (next !== -1) {
      e.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    }
  };
  container.addEventListener('keydown', onKeyDown);

  return () => {
    observer.disconnect();
    ro.disconnect();
    container.removeEventListener('keydown', onKeyDown);
  };
}

/**
 * 3. Calm Specular Rim Highlight on opted-in hero glass surfaces ([data-glg-specular]).
 */
export function attachSpecularRim(el) {
  const onMove = (e) => {
    if (prefersReducedMotion() || e.pointerType !== 'mouse') return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--glg-light-x', `${(e.clientX - rect.left).toFixed(1)}px`);
    el.style.setProperty('--glg-light-y', `${(e.clientY - rect.top).toFixed(1)}px`);
    el.style.setProperty('--glg-spec-opacity', '1');
  };

  const onLeave = () => {
    el.style.setProperty('--glg-spec-opacity', '0');
  };

  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerleave', onLeave);

  return () => {
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerleave', onLeave);
  };
}

/**
 * Auto-initializes all Google Liquid Glass interactive primitives under `root`.
 * Returns a teardown function safe for SPA unmount / React StrictMode.
 */
export function initGoogleLiquidGlass(root = document) {
  const cleanups = [];

  root.querySelectorAll('[data-glg-ripple]').forEach((el) => {
    cleanups.push(attachGlassRipple(el));
  });

  root.querySelectorAll('[data-glg-tabs]').forEach((el) => {
    cleanups.push(attachTravellingLens(el));
  });

  root.querySelectorAll('[data-glg-specular]').forEach((el) => {
    cleanups.push(attachSpecularRim(el));
  });

  return () => cleanups.forEach((fn) => fn());
}
