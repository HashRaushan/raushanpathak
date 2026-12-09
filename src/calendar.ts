/* Flip calendar: the roles cycle on an endless desk-calendar flip.
   The leaf swings over the top with the Web Animations API, slips away
   behind the stack instead of hanging over the text, and the page below
   catches the light as it takes over — the motion stays smooth because
   every part of the flip is a composited transform/opacity animation. */

import { $, reduced } from './spring';

const WORDS = ['Marketing', 'Brand Strategy', 'Business Development', 'Operations'];
const HOLD = 1700;
const FLIP = 1250;

export function initCalendar(): void {
  const cal = $('#cal');
  if (!cal) return;
  const body = cal.querySelector<HTMLElement>('.cal__body');
  const leaf = cal.querySelector<HTMLElement>('.cal__leaf');
  const face = cal.querySelector<HTMLElement>('.cal__face');
  const under = cal.querySelector<HTMLElement>('.cal__page[data-under]');
  const measure = cal.querySelector<HTMLElement>('.cal__measure');
  const rings = cal.querySelector<HTMLElement>('.cal__rings');
  if (!leaf || !face || !under) return;

  const n = WORDS.length;
  let i = 0;
  let timer = 0;
  let fitT = 0;
  let started = false;

  const paint = (page: HTMLElement, k: number) => {
    const word = page.querySelector<HTMLElement>('.cal__word');
    const no = page.querySelector<HTMLElement>('.cal__no');
    if (word) word.textContent = WORDS[k] ?? '';
    if (no) no.textContent = `${String(k + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
  };
  paint(face, 0);
  paint(under, 1);

  /* size the page to the longest word, shrink the whole calendar if the
     column is too narrow; spiral rings + punched holes spaced across the width */
  const fit = () => {
    cal.style.fontSize = '';
    const fs = parseFloat(getComputedStyle(cal).fontSize);
    let max = 0;
    if (measure) {
      for (const w of WORDS) {
        measure.textContent = w;
        max = Math.max(max, measure.getBoundingClientRect().width);
      }
    }
    const wEm = max / fs + 0.8 + 0.06;
    if (body) body.style.setProperty('--cal-w', `${wEm.toFixed(3)}em`);
    cal.style.setProperty('--cal-w', `${wEm.toFixed(3)}em`);
    const h1 = cal.closest('.h1');
    if (h1) {
      const avail = h1.getBoundingClientRect().width - fs * 0.25;
      const need = wEm * fs;
      if (need > avail && need > 0) cal.style.fontSize = `${(fs * avail / need).toFixed(2)}px`;
    }
    const count = Math.max(5, Math.round((wEm - 0.64) / 0.7) + 1);
    if (rings) rings.innerHTML = '<i></i>'.repeat(count);
    cal.querySelectorAll('.cal__holes').forEach((h) => { h.innerHTML = '<i></i>'.repeat(count); });
  };
  fit();
  if (document.fonts) document.fonts.ready.then(fit);
  window.addEventListener('resize', () => { clearTimeout(fitT); fitT = window.setTimeout(fit, 120); });

  const flip = () => {
    if (document.hidden) { timer = window.setTimeout(flip, 600); return; }
    const next = (i + 1) % n;
    if (reduced) {
      i = next;
      paint(face, i);
      paint(under, (i + 1) % n);
      timer = window.setTimeout(flip, HOLD + 700);
      return;
    }
    const timing: KeyframeAnimationOptions = { duration: FLIP, easing: 'cubic-bezier(.5,.05,.2,1)', fill: 'forwards' };
    /* the face blanks the instant the page passes over the top */
    face.animate([{ opacity: 1 }, { opacity: 1, offset: .285 }, { opacity: 0, offset: .295 }, { opacity: 0 }], { duration: FLIP, easing: 'linear', fill: 'forwards' });
    /* the back of the page catches the light over the top, then falls into shadow behind the stack */
    const rear = leaf.querySelector<HTMLElement>('.cal__rear');
    if (rear) rear.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.02)', offset: .29 }, { filter: 'brightness(.96)', offset: .45 }, { filter: 'brightness(.9)' }], { duration: FLIP, easing: 'linear', fill: 'forwards' });
    const a = leaf.animate([
      { transform: 'translateZ(.004em) rotateX(0deg)' },
      { transform: 'translateZ(.004em) rotateX(352deg)' },
    ], timing);
    const faceShade = face.querySelector<HTMLElement>('.cal__shade');
    if (faceShade) faceShade.animate([{ opacity: 0 }, { opacity: .45, offset: .2 }, { opacity: 0, offset: .275 }, { opacity: 0 }], { duration: FLIP, easing: 'linear', fill: 'forwards' });
    const underShade = under.querySelector<HTMLElement>('.cal__shade');
    if (underShade) underShade.animate([{ opacity: .7 }, { opacity: 0 }], { duration: FLIP * .9, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' });
    a.onfinish = () => {
      i = next;
      paint(face, i);                       /* the leaf now shows what was underneath… */
      leaf.getAnimations({ subtree: true }).forEach((x) => x.cancel());
      cal.querySelectorAll('.cal__shade').forEach((sh) => sh.getAnimations().forEach((x) => x.cancel()));
      paint(under, (i + 1) % n);            /* …and the next role waits below */
      timer = window.setTimeout(flip, HOLD);
    };
  };

  /* first flip shortly after the intro hands the page over (body.ready) */
  const start = () => { if (started) return; started = true; timer = window.setTimeout(flip, 1300); };
  if (document.body.classList.contains('ready')) start();
  else {
    const mo = new MutationObserver(() => {
      if (document.body.classList.contains('ready')) { mo.disconnect(); start(); }
    });
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
}
