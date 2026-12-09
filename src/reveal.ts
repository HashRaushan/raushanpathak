/* Scroll reveals: sections below the fold fade up once as they enter the
   viewport. Gated on an html.jss class set here, so content is never hidden
   if the script fails to run. Reduced motion: everything is shown at once. */

import { $$, reduced } from './spring';

export function initReveal(): void {
  const root = document.documentElement;
  root.classList.add('jss');

  const els = $$('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('rin'));
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      (en.target as HTMLElement).classList.add('rin');
      io.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -7% 0px', threshold: 0.08 });

  els.forEach((el) => io.observe(el));
}
