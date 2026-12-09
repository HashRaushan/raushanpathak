/* Loader: the discipline colours stack up while the page really loads,
   then slide away like doors to open the site. Fail-open at 9 s. */

import { $ } from './spring';

export interface LoaderHandle {
  done: Promise<void>;
}

interface PillSpec { c: string; t: string; }

const PILLS: PillSpec[] = [
  { c: '#22304a', t: 'Marketing' },
  { c: '#4a3540', t: 'Brand Strategy' },
  { c: '#7a8670', t: 'Business Development' },
  { c: '#a4552c', t: 'Operations' },
];

export function initLoader(): LoaderHandle {
  const loader = $('#loader');
  const num = $('#ldNum');
  const status = $('#ldStatus');
  let doneResolve: () => void = () => {};
  const done = new Promise<void>((res) => { doneResolve = res; });

  if (!loader || !num || !status) {
    document.body.classList.add('ready');
    return { done: Promise.resolve() };
  }

  /* build the stack */
  const stack = document.createElement('div');
  stack.className = 'ld__stack';
  stack.setAttribute('aria-hidden', 'true');
  PILLS.forEach((p, i) => {
    const pill = document.createElement('i');
    pill.className = 'ld__pill';
    pill.style.setProperty('--c', p.c);
    pill.style.setProperty('--t', i >= 2 ? '#F0ECE9' : '#EDEAE4');
    pill.style.setProperty('--k', String(i));
    pill.style.setProperty('--dir', i % 2 === 0 ? '1' : '-1');
    const span = document.createElement('span');
    span.textContent = p.t;
    pill.appendChild(span);
    stack.appendChild(pill);
  });
  loader.appendChild(stack);
  const pills = Array.from(stack.children) as HTMLElement[];

  /* real progress: fonts first, then the page's images */
  const images = Array.from(document.images).filter((im) => im.loading !== 'lazy' || im.complete);
  const watchImages = Array.from(document.images);
  let imgsDone = watchImages.filter((im) => im.complete).length;
  const imgsTotal = Math.max(watchImages.length, 1);
  let fontsDone = document.fonts ? document.fonts.status === 'loaded' : true;

  const paint = () => {
    const p = (fontsDone ? 0.25 : 0.05) + 0.75 * (imgsDone / imgsTotal);
    const pct = Math.min(100, Math.round(p * 100));
    num.textContent = pct + '%';
    const band = Math.min(PILLS.length, Math.floor(p * PILLS.length + 0.0001) + (p >= 1 ? 0 : 1));
    pills.forEach((el, i) => { el.classList.toggle('on', i < band); });
    status.textContent = !fontsDone ? 'Warming the fonts…' : p < 0.6 ? 'Fonts, then images…' : 'Almost there…';
    return p;
  };
  paint();

  const track = (im: HTMLImageElement) => {
    const fin = () => { if (im.complete) { imgsDone = Math.min(imgsDone + 1, imgsTotal); paint(); } };
    if (im.complete) return;
    im.addEventListener('load', fin, { once: true });
    im.addEventListener('error', fin, { once: true });
  };
  watchImages.forEach(track);

  let opened = false;
  const open = () => {
    if (opened) return;
    opened = true;
    num.textContent = '100%';
    pills.forEach((el) => el.classList.add('on'));
    const go = () => {
      loader.classList.add('out');
      document.body.classList.add('ready');
      window.setTimeout(() => { loader.remove(); }, 1000);
      window.setTimeout(() => { doneResolve(); }, 150);
    };
    if (document.documentElement.dataset.skipIntro === '1') { go(); return; }
    window.setTimeout(go, 620);
  };

  const failOpen = window.setTimeout(open, 9000);

  if (document.fonts) {
    document.fonts.ready.then(() => { fontsDone = true; paint(); if (paint() >= 1) { window.clearTimeout(failOpen); open(); } });
  }
  window.addEventListener('load', () => {
    fontsDone = true; imgsDone = imgsTotal;
    if (paint() >= 1) { window.clearTimeout(failOpen); open(); }
  });
  /* also poll: some images may resolve between events */
  const poll = window.setInterval(() => {
    if (opened) { window.clearInterval(poll); return; }
    if (paint() >= 1) { window.clearInterval(poll); window.clearTimeout(failOpen); open(); }
  }, 180);

  return { done };
}
