/* Certificates: the gallery dialog (with issuer filters) and the lightbox
   viewer (arrow keys, Esc, backdrop). All 21 certificates, exactly as the
   old portfolio showed them. */

import { $, $$ } from './spring';

interface CertBtn { btn: HTMLButtonElement; cat: string; }

export function initCerts(): void {
  const gal = $('#certsgal') as HTMLDialogElement | null;
  const lbox = $('#lightbox') as HTMLDialogElement | null;
  if (!gal || !lbox) return;

  const items = $$('.certitem', gal);
  const buttons: CertBtn[] = items.map((fig) => ({
    btn: fig.querySelector<HTMLButtonElement>('.certbtn')!,
    cat: fig.dataset.cat ?? 'all',
  })).filter((b) => b.btn);

  const status = $('.fstatus', gal);
  const filters = $$('.fbtn', gal);
  let filter: string = 'all';

  /* ---------- filtering ---------- */
  const visibleButtons = (): HTMLButtonElement[] =>
    buttons.filter((b) => filter === 'all' || b.cat === filter).map((b) => b.btn);

  const applyFilter = (f: string): void => {
    filter = f;
    buttons.forEach((b) => {
      const show = f === 'all' || b.cat === f;
      (b.btn.closest('.certitem') as HTMLElement).hidden = !show;
    });
    filters.forEach((fb) => {
      const on = (fb.dataset.filter ?? '') === f;
      fb.classList.toggle('is-on', on);
      fb.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (status) {
      const n = visibleButtons().length;
      status.textContent =
        f === 'all' ? `Showing all ${n} certificates`
        : f === 'linkedin' ? `Showing ${n} LinkedIn Learning certificates`
        : `Showing ${n} Ernst & Young certificates`;
    }
  };
  filters.forEach((fb) => fb.addEventListener('click', () => applyFilter(fb.dataset.filter ?? 'all')));

  /* ---------- open / close ---------- */
  let lastTrigger: HTMLElement | null = null;
  document.querySelectorAll('[data-certs]').forEach((b) => {
    b.addEventListener('click', () => {
      lastTrigger = b as HTMLElement;
      if (gal.open) return;
      applyFilter('all');
      gal.showModal();
    });
  });
  gal.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => gal.close()));
  gal.addEventListener('close', () => {
    lastTrigger?.focus({ preventScroll: true });
    lastTrigger = null;
  });

  /* ---------- lightbox ---------- */
  const img = $('#lbImg') as HTMLImageElement | null;
  const cap = $('#lbCap');
  const count = $('#lbCount');
  const prev = $('.lbox__prev', lbox);
  const next = $('.lbox__next', lbox);
  let list: HTMLButtonElement[] = [];
  let idx = 0;
  let opener: HTMLButtonElement | null = null;

  const show = (i: number): void => {
    if (list.length === 0 || !img) return;
    idx = (i + list.length) % list.length;
    const b = list[idx]!;
    const source = b.querySelector('img');
    img.src = b.dataset.full ?? '';
    img.alt = source?.alt ?? '';
    if (cap) cap.textContent = b.dataset.caption ?? '';
    if (count) count.textContent = list.length > 1 ? `${idx + 1} / ${list.length}` : '';
  };

  const openLbox = (b: HTMLButtonElement): void => {
    list = visibleButtons();
    opener = b;
    show(list.indexOf(b));
    lbox.showModal();
  };

  buttons.forEach(({ btn }) => btn.addEventListener('click', () => openLbox(btn)));

  prev?.addEventListener('click', () => show(idx - 1));
  next?.addEventListener('click', () => show(idx + 1));

  lbox.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); }
  });

  lbox.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => lbox.close()));
  /* click the dark backdrop (the dialog element itself) to close */
  lbox.addEventListener('click', (e) => {
    if (e.target === lbox) lbox.close();
  });
  lbox.addEventListener('close', () => {
    if (img) img.src = '';
    opener?.focus({ preventScroll: true });
    opener = null;
  });
}
