/* Header, mobile nav, and in-page routing. */

import { $ } from './spring';
import type { Smooth } from './smooth';

export function initNav(smooth: Smooth): void {
  /* sticky header backing */
  const hdr = $('.hdr');
  const updHdr = () => hdr?.classList.toggle('stuck', window.scrollY > 24);
  window.addEventListener('scroll', updHdr, { passive: true });
  updHdr();

  /* in-page routing */
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest?.('a[data-go], button[data-go]') as HTMLElement | null;
    if (!a) return;
    const id = a.dataset.go;
    if (!id) return;
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    if (id === 'home') smooth.scrollTo(0, { duration: 1.1 });
    else smooth.scrollTo(el.getBoundingClientRect().top + window.scrollY + 2, { duration: 0.95 });
    closeNavm();
  });

  /* plain hash anchors (a[href="#…"]) route through the same smooth scroll */
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest?.('a[href^="#"]') as HTMLAnchorElement | null;
    if (!a || a.dataset.go || a.dataset.door !== undefined) return;
    const id = a.getAttribute('href')!.slice(1);
    const el = id && document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    smooth.scrollTo(el.getBoundingClientRect().top + window.scrollY + 2, { duration: 0.95 });
    closeNavm();
  });

  /* mobile nav sheet */
  const navmBtn = $('#navmBtn');
  const navm = $('#navm');
  let navmOpen = false;
  function openNavm() {
    if (!navm || !navmBtn) return;
    navmOpen = true;
    navm.hidden = false;
    requestAnimationFrame(() => navm.classList.add('on'));
    navmBtn.setAttribute('aria-expanded', 'true');
    navm.querySelector<HTMLElement>('a,button')?.focus({ preventScroll: true });
  }
  function closeNavm() {
    if (!navm || !navmBtn) return;
    if (!navmOpen) return;
    navmOpen = false;
    navm.classList.remove('on');
    navmBtn.setAttribute('aria-expanded', 'false');
    window.setTimeout(() => { if (!navmOpen) navm.hidden = true; }, 450);
  }
  navmBtn?.addEventListener('click', () => (navmOpen ? closeNavm() : openNavm()));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeNavm(); });
  navm?.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('[data-contact]')) closeNavm();
  });

  /* the My-card chip */
  const holoOpen = $('#holoOpen');
  const hcard = $('#hcard') as HTMLDialogElement | null;
  if (holoOpen && hcard) {
    holoOpen.addEventListener('click', () => hcard.showModal());
    hcard.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => hcard.close()));
    hcard.addEventListener('close', () => holoOpen.focus({ preventScroll: true }));
  }
}
