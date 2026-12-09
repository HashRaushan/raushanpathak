/* Contact: the modal carries the same contact rows as the old portfolio —
   phone, email (with a copy button), LinkedIn and location. Nothing is sent
   from the page itself, nothing is stored. */

import { $, toast } from './spring';

const EMAIL = 'email.raushanpathak@gmail.com';

export function initContact(): void {
  const modal = $('#contact') as HTMLDialogElement | null;
  if (!modal) return;

  let lastTrigger: HTMLElement | null = null;

  /* openers */
  document.querySelectorAll('[data-contact]').forEach((b) => {
    b.addEventListener('click', () => {
      lastTrigger = b as HTMLElement;
      if (modal.open) return;
      modal.showModal();
    });
  });

  /* closers */
  modal.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => modal.close()));
  modal.addEventListener('close', () => {
    lastTrigger?.focus({ preventScroll: true });
    lastTrigger = null;
  });

  /* copy the address anywhere it appears */
  document.querySelectorAll('[data-copy-email]').forEach((b) => {
    b.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(EMAIL);
        toast('Email copied — ' + EMAIL);
      } catch {
        toast(EMAIL);
      }
    });
  });
}
