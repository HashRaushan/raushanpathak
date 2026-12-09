/* Raushan Pathak — portfolio v2.
   Boot order: loader (real progress) → reveals → the rest of the machinery. */

import { $, root, bindHovers, reduced } from './spring';
import { initLoader } from './loader';
import { initSmooth } from './smooth';
import { initCalendar } from './calendar';
import { initFig } from './fig';
import { initCord } from './cord';
import { initDoors } from './doors';
import { initStory } from './story';
import { initFooter } from './footer';
import { initContact } from './contact';
import { initCerts } from './certs';
import { initReveal } from './reveal';
import { initNav } from './nav';

(function boot(): void {
  /* the remembered mode, before first paint of the rest */
  try {
    const saved = localStorage.getItem('rp-mode');
    if (saved === 'dark' || saved === 'light') root.dataset.mode = saved;
    else if (matchMedia('(prefers-color-scheme: dark)').matches) root.dataset.mode = 'dark';
  } catch { /* private mode */ }
  const meta = $('#metaTheme');
  if (meta) meta.setAttribute('content', root.dataset.mode === 'dark' ? '#1A1818' : '#E8E4E0');

  /* back from a room's dialog with the browser's Back: skip the intro */
  if (('' + (history.state?.rpRoom ?? '')) !== '' || window.location.hash) {
    root.dataset.skipIntro = '1';
  }

  const loader = initLoader();
  const smooth = initSmooth();

  initCalendar();
  initFig();
  initStory();
  initFooter();
  initContact();
  initCerts();
  initReveal();
  initDoors(smooth);
  initNav(smooth);
  initCord(loader.done);

  bindHovers(document);

  if (reduced) document.body.classList.add('ready');
})();
