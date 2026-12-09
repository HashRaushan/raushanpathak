/* The story: a timeline you scroll through naturally. The year rolls on
   split-flap digit columns, the meter counts chapters, and a glowing dot
   rides the line on the browser's own scrolling (sticky, so it never shakes). */

import { $, $$, root } from './spring';

export function initStory(): void {
  const story = $('#about');
  const list = story?.querySelector<HTMLElement>('.story__list');
  const chapters = $$('.ch', story ?? document);
  const dgs = $$('.dg', story ?? document);
  const when = story?.querySelector<HTMLElement>('.story__when');
  const count = story?.querySelector<HTMLElement>('.story__count');
  const barFill = story?.querySelector<HTMLElement>('.story__bar b');
  const dot = story?.querySelector<HTMLElement>('.story__dot');
  const tail = story?.querySelector<HTMLElement>('.story__tail');
  const dtrack = story?.querySelector<HTMLElement>('.story__dtrack');
  const ttrack = story?.querySelector<HTMLElement>('.story__ttrack');
  if (!story || !list || chapters.length === 0) return;

  const n = chapters.length;
  let active = -1;
  let year = '';

  const setYear = (y: string) => {
    if (y === year) return;
    year = y;
    const pad = y.padStart(4, '0');
    dgs.forEach((dg, i) => {
      const col = dg.querySelector<HTMLElement>('.dg__c');
      const d = Number(pad[i] ?? 0);
      if (col) col.style.transform = `translateY(${-d}em)`;
    });
  };

  const setActive = (i: number) => {
    if (i === active || i < 0 || i >= n) return;
    active = i;
    const ch = chapters[i]!;
    chapters.forEach((c, k) => c.classList.toggle('ch--now', k === 0));
    setYear(ch.dataset.y ?? '2026');
    if (when) when.textContent = ch.dataset.when ?? '';
    if (count) count.textContent = String(i + 1).padStart(2, '0');
    if (barFill) barFill.style.width = `${((i + 1) / n) * 100}%`;
  };

  const onScroll = () => {
    /* the chapter whose middle is closest to the reading line */
    const line = window.innerHeight * 0.42;
    let best = -1, bestD = Infinity;
    chapters.forEach((ch, i) => {
      const r = ch.getBoundingClientRect();
      const d = Math.abs(r.top + r.height * 0.5 - line);
      if (d < bestD) { bestD = d; best = i; }
    });
    setActive(best);
    /* the travelled tail stops exactly at the dot */
    if (dot && tail && dtrack && ttrack) {
      const dr = dtrack.getBoundingClientRect();
      const dotR = dot.getBoundingClientRect();
      const y = dotR.top - dr.top + dotR.height / 2;
      tail.style.height = `${Math.max(0, Math.min(y, dr.height))}px`;
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
  void root; void list; void ttrack;
}
