/* Shared helpers: springs, declarative hovers, environment flags. */

export const $ = (s: string, r: ParentNode = document): HTMLElement | null =>
  r.querySelector<HTMLElement>(s);
export const $$ = (s: string, r: ParentNode = document): HTMLElement[] =>
  Array.from(r.querySelectorAll<HTMLElement>(s));

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
export const coarse = matchMedia('(pointer: coarse)').matches;
export const root = document.documentElement;

/* ---------- spring helper (mass 1, semi-implicit Euler) ---------- */
export interface Spring {
  set(t: number): void;
  p(): number;
}

export function spring(tension: number, friction: number, render: (x: number) => void): Spring {
  let x = 0, v = 0, target = 0, raf = 0;
  const step = () => {
    const dt = 1 / 60;
    const a = tension * (target - x) - friction * v;
    v += a * dt; x += v * dt;
    render(x);
    if (Math.abs(target - x) < 0.001 && Math.abs(v) < 0.001) {
      x = target; v = 0; render(x); raf = 0; return;
    }
    raf = requestAnimationFrame(step);
  };
  render(0);
  return {
    set(t: number) { target = t; if (!raf) raf = requestAnimationFrame(step); },
    p() { return x; },
  };
}

/* declarative hovers: data-h="s 1 1.04|y 0 -2|o .8 1"  data-hs="tension friction"  data-ht="closest trigger" */
export function bindHovers(scope: ParentNode = document): void {
  $$('[data-h]', scope).forEach((el) => {
    if ((el as HTMLElement & { _h?: boolean })._h) return;
    (el as HTMLElement & { _h?: boolean })._h = true;
    const props = (el.dataset.h ?? '').split('|').map((p) => {
      const parts = p.trim().split(/\s+/);
      const [k, a, b] = [parts[0] ?? '', Number(parts[1] ?? 0), Number(parts[2] ?? 0)];
      return { k, a, b };
    });
    const nums = (el.dataset.hs || '320 18').split(/\s+/).map(Number);
    const tension = nums[0] ?? 320;
    const friction = nums[1] ?? 18;
    const trig = (el.dataset.ht ? el.closest(el.dataset.ht) : el) as HTMLElement | null ?? el;
    const render = (p: number) => {
      const v = { s: 1, x: 0, y: 0, r: 0 };
      let o: number | null = null;
      props.forEach(({ k, a, b }) => {
        const val = a + (b - a) * p;
        if (k === 'o') o = val; else v[k as 's' | 'x' | 'y' | 'r'] = val;
      });
      el.style.transform = `translate(${v.x}px,${v.y}px) rotate(${v.r}deg) scale(${v.s})`;
      if (o !== null) el.style.opacity = String(o);
    };
    const s = spring(tension, friction, render);
    if (!canHover || reduced) return;
    trig.addEventListener('mouseenter', () => s.set(1));
    trig.addEventListener('mouseleave', () => s.set(0));
    trig.addEventListener('focusin', () => s.set(1));
    trig.addEventListener('focusout', () => s.set(0));
  });
}

/* ---------- scroll lock ---------- */
let locks = 0;
export function stopScroll(): void {
  locks++;
  Object.assign(root.style, { position: 'relative' as const, overflow: 'hidden', height: '100%' });
}
export function startScroll(): void {
  locks = Math.max(0, locks - 1);
  if (locks) return;
  root.style.removeProperty('position');
  root.style.removeProperty('overflow');
  root.style.removeProperty('height');
}

/* ---------- toast ---------- */
let toastTimer = 0;
export function toast(msg: string): void {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  el.classList.remove('toast');
  void el.offsetWidth; // restart animation
  el.classList.add('toast');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { el.hidden = true; }, 2400);
}
