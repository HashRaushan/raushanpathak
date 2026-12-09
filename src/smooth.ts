/* Smooth wheel scrolling (desktop, fine pointer, motion allowed).
   Touch keeps native momentum; keyboards and anchors stay native. */

import { reduced, coarse, root } from './spring';

export interface Smooth {
  scrollTo(top: number, opts?: { duration?: number; immediate?: boolean }): void;
  enabled(): boolean;
}

export function initSmooth(): Smooth {
  const active = !reduced && !coarse;
  let target = window.scrollY;
  let current = target;
  let raf = 0;
  let animating = false;

  const apply = () => { window.scrollTo(0, current); };

  const loop = () => {
    const d = target - current;
    if (Math.abs(d) < 0.5) { current = target; apply(); raf = 0; animating = false; return; }
    current += d * 0.16;
    apply();
    raf = requestAnimationFrame(loop);
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(loop); };

  const syncFromNative = () => {
    /* keep the loop honest if something else scrolled the page */
    if (!animating && Math.abs(window.scrollY - current) > 1.5) {
      current = target = window.scrollY;
    }
  };

  if (active) {
    window.addEventListener(
      'wheel',
      (e: WheelEvent) => {
        if (document.querySelector('dialog[open]')) return; // rooms/modals scroll themselves
        if (e.ctrlKey) return; // pinch zoom
        if (e.defaultPrevented) return;
        e.preventDefault();
        const max = root.scrollHeight - window.innerHeight;
        animating = false;
        const dy = Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY) * 1.05, 220);
        target = Math.max(0, Math.min(max, target + dy));
        wake();
      },
      { passive: false },
    );
    window.addEventListener('scroll', syncFromNative, { passive: true });
  }

  return {
    scrollTo(top: number, opts) {
      const max = root.scrollHeight - window.innerHeight;
      top = Math.max(0, Math.min(max, top));
      if (!active || opts?.immediate) {
        animating = false; current = target = top;
        window.scrollTo({ top, behavior: opts?.immediate ? 'auto' : reduced ? 'auto' : 'smooth' });
        return;
      }
      const duration = opts?.duration ?? 0.9;
      const from = current;
      const dist = top - from;
      if (Math.abs(dist) < 2) return;
      animating = true;
      const t0 = performance.now();
      const tick = () => {
        const t = Math.min(1, (performance.now() - t0) / (duration * 1000));
        const e = 1 - Math.pow(1 - t, 3);
        current = from + dist * e;
        if (t >= 1) { current = from + dist; animating = false; }
        apply();
        if (t < 1) requestAnimationFrame(tick); else raf = 0;
      };
      if (!raf) raf = requestAnimationFrame(tick);
    },
    enabled: () => active,
  };
}
