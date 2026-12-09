/* Footer: the name runs the full width, edge to edge (measured in JS),
   the clock ticks, and the floating back-to-top shows the scroll progress. */

import { $, root } from './spring';

export function initFooter(): void {
  /* fitted watermark name */
  const sf = $('#contact-footer');
  const word = $('#sfWord');
  if (sf && word) {
    const fit = () => {
      const spans = Array.from(word.querySelectorAll<HTMLElement>('span'));
      if (spans.length === 0) return;
      word.style.setProperty('--wf', '100px');
      const gap = 22; /* the .sf__word span+span margin-left at 100px is .22em */
      const total = spans.reduce((s, el) => s + el.getBoundingClientRect().width, 0) + gap * (spans.length - 1);
      /* the wordmark sits inside .sf__in's gutters — fit it to its own box, not the full-bleed footer */
      const k = (word.clientWidth * 0.98) / total;
      sf.style.setProperty('--wf', `${(100 * Math.max(0.4, k)).toFixed(2)}px`);
      word.style.removeProperty('--wf');
    };
    fit();
    window.addEventListener('resize', fit);
    if (document.fonts) document.fonts.ready.then(fit);
  }

  /* the year, always current */
  const yearEl = document.querySelectorAll('[data-fyear]');
  yearEl.forEach((el) => { el.textContent = String(new Date().getFullYear()); });

  /* floating back-to-top with a scroll progress ring */
  const totop = $('.totop');
  const ring = totop?.querySelector<SVGCircleElement>('circle');
  if (totop && ring) {
    const len = 2 * Math.PI * 24;
    totop.style.setProperty('--len', len.toFixed(2));
    const onScroll = () => {
      const max = root.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
      totop.style.setProperty('--prog', (len * (1 - p)).toFixed(2));
      totop.classList.toggle('on', window.scrollY > window.innerHeight * 1.1);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* local time */
  const tick = () => {
    const d = new Date(), h = d.getHours();
    const time = `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`;
    document.querySelectorAll('[data-time]').forEach((el) => { el.textContent = time; });
    document.querySelectorAll('[data-ftime]').forEach((el) => { el.textContent = time; });
  };
  tick();
  window.setInterval(tick, 20000);
}
