/* The doors: hover cracks one open (the others step back, the wall describes
   what's inside), a click swings it wide and walks you through — the whole
   wall scales up around the lit gap until the room behind fills the screen,
   then the room takes over without a reload. Coming back reverses the trip.
   Phones: the wall pins in place and scrolling walks you along it. */

import { $, $$, canHover, coarse, reduced, stopScroll, startScroll } from './spring';
import type { Smooth } from './smooth';

interface DoorData { title: string; kicker: string; desc: string; check: string[] }

export function initDoors(smooth: Smooth): void {
  const doors = $('#works');
  const wall = doors?.querySelector<HTMLElement>('.doors__wall');
  const row = $('#doorsRow');
  const units = $$('.unit', doors ?? document);
  const dinfo = $('#dinfo');
  const badge = $('#dbadge');
  const dots = $('#doorDots');
  const hint = doors?.querySelector<HTMLElement>('.doors__hint');
  if (!doors || !wall || !row || units.length === 0) return;

  const rooms = units.map((_, i) => $(`#room-${i}`) as HTMLDialogElement | null);

  /* ---------- data ---------- */
  const data: DoorData[] = units.map((u) => {
    let check: string[] = [];
    try { check = JSON.parse(u.dataset.check ?? '[]') as string[]; } catch { check = []; }
    return {
      title: u.dataset.title ?? '',
      kicker: u.dataset.kicker ?? '',
      desc: u.dataset.desc ?? '',
      check,
    };
  });

  let openIdx = -1;          /* the door being walked through */
  let hoverIdx = -1;
  let roomOpen = -1;
  let zooming = false;

  const showDinfo = (i: number) => {
    if (!dinfo) return;
    const d = data[i];
    if (!d) return;
    dinfo.innerHTML = '';
    const h = document.createElement('h3');
    h.className = 'dinfo__h';
    h.textContent = d.title;
    const t = document.createElement('p');
    t.className = 'dinfo__t';
    t.textContent = d.kicker;
    const ul = document.createElement('ul');
    ul.className = 'dinfo__p';
    d.check.forEach((c) => {
      const li = document.createElement('li');
      li.textContent = c;
      ul.appendChild(li);
    });
    dinfo.append(h, t, ul);
    const accent = getComputedStyle(units[i]!).getPropertyValue('--door').trim() || '#6B5C5C';
    dinfo.style.setProperty('--dinfo-accent', accent);
    dinfo.classList.add('on');
  };
  const hideDinfo = () => dinfo?.classList.remove('on');

  const setDots = (i: number) => {
    if (!dots) return;
    Array.from(dots.children).forEach((el, k) => el.classList.toggle('on', k === i));
  };

  /* ---------- hover (desktop): crack the door, describe the room ---------- */
  const clearHover = () => {
    if (openIdx >= 0) return;
    units.forEach((u) => u.classList.remove('on'));
    doors.classList.remove('focus');
    hoverIdx = -1;
    hideDinfo();
  };
  if (canHover) {
    units.forEach((u, i) => {
      const doorway = u.querySelector<HTMLElement>('.doorway');
      if (!doorway) return;
      doorway.addEventListener('pointerenter', () => {
        if (roomOpen >= 0 || zooming || coarse) return;
        openHover(i);
      });
      doorway.addEventListener('pointerleave', () => {
        if (hoverIdx === i) clearHover();
      });
    });
    wall.addEventListener('pointerleave', clearHover);
    const openHover = (i: number) => {
      hoverIdx = i;
      units.forEach((u, k) => u.classList.toggle('on', k === i));
      doors.classList.add('focus');
      showDinfo(i);
      setDots(i);
    };
    /* keyboard: focus walks the wall too */
    units.forEach((u, i) => {
      u.addEventListener('focusin', () => { if (roomOpen < 0 && !zooming) openHover(i); });
      u.addEventListener('focusout', () => window.setTimeout(() => {
        if (!units.some((x) => x.contains(document.activeElement))) clearHover();
      }, 10));
    });
  }

  /* ---------- cursor badge ---------- */
  if (canHover && badge) {
    doors.addEventListener('pointermove', (e) => {
      const over = (e.target as HTMLElement).closest?.('.doorway');
      if (over && roomOpen < 0 && !zooming) {
        badge.classList.add('on');
        badge.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -140%)`;
      } else {
        badge.classList.remove('on');
      }
    });
    doors.addEventListener('pointerleave', () => badge.classList.remove('on'));
  }

  /* ---------- the walk-through ---------- */
  const zoomWall = (i: number) => {
    const room = units[i]?.querySelector<HTMLElement>('.gap');
    if (!room) return;
    const rect = room.getBoundingClientRect();
    const wr = wall.getBoundingClientRect();
    const ox = rect.left + rect.width / 2 - wr.left;
    const oy = rect.top + rect.height / 2 - wr.top;
    const s = Math.max(window.innerWidth / rect.width, window.innerHeight / rect.height) * 1.08;
    wall.style.transformOrigin = `${ox}px ${oy}px`;
    wall.style.transition = 'none';
    /* keep the gap centred while it grows */
    wall.style.transform = 'translate(0px, 0px) scale(1)';
    void wall.offsetWidth;
    wall.style.transition = reduced ? 'none' : 'transform 1.05s cubic-bezier(.5,.05,.5,.95)';
    wall.style.transform = `translate(${window.innerWidth / 2 - (rect.left + rect.width / 2)}px,${window.innerHeight / 2 - (rect.top + rect.height / 2)}px) scale(${s})`;
  };
  const resetWallInstant = (i: number) => {
    const room = units[i]?.querySelector<HTMLElement>('.gap');
    if (!room) { wall.style.transform = ''; return; }
    const rect = room.getBoundingClientRect();
    const wr = wall.getBoundingClientRect();
    const ox = rect.left + rect.width / 2 - wr.left;
    const oy = rect.top + rect.height / 2 - wr.top;
    const s = Math.max(window.innerWidth / rect.width, window.innerHeight / rect.height) * 1.08;
    wall.style.transition = 'none';
    wall.style.transformOrigin = `${ox}px ${oy}px`;
    wall.style.transform = `translate(${window.innerWidth / 2 - (rect.left + rect.width / 2)}px,${window.innerHeight / 2 - (rect.top + rect.height / 2)}px) scale(${s})`;
    void wall.offsetWidth;
  };

  const openRoom = (i: number) => {
    const room = rooms[i];
    if (!room) return;
    roomOpen = i;
    room.classList.remove('entered');
    room.classList.add('entering');
    room.showModal();
    /* the wall resets invisibly behind the room's dark */
    wall.style.transition = 'none';
    wall.style.transform = '';
    void wall.offsetWidth;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      room.classList.add('entered');
      room.classList.remove('entering');
    }));
    try { history.pushState({ rpRoom: i }, ''); } catch { /* ignore */ }
  };

  let closing = false;
  const closeRoom = (fromPop = false) => {
    const i = roomOpen;
    if (i < 0 || closing) return;
    closing = true;
    const room = rooms[i];
    if (room) room.close();
    roomOpen = -1;
    /* put the wall back where the room left it, then back out of the doorway */
    resetWallInstant(i);
    requestAnimationFrame(() => {
      wall.style.transition = reduced ? 'none' : 'transform 1s cubic-bezier(.5,.05,.5,.95)';
      wall.style.transform = '';
    });
    window.setTimeout(() => {
      units[i]?.classList.remove('open', 'on');
      doors.classList.remove('through');
      zooming = false;
      openIdx = -1;
      closing = false;
      startScroll();
      onScroll();
    }, reduced ? 40 : 900);
    if (!fromPop) { try { history.back(); } catch { /* ignore */ } }
  };

  const walkThrough = (i: number) => {
    if (zooming || roomOpen >= 0) return;
    const room = rooms[i];
    /* an engine without <dialog> support must never get the page scroll locked */
    if (!room || typeof room.showModal !== 'function') return;
    zooming = true;
    openIdx = i;
    clearHover();
    hoverIdx = -1;
    hideDinfo();
    badge?.classList.remove('on');
    units.forEach((u, k) => u.classList.toggle('on', k === i));
    units[i]?.classList.add('open');
    doors.classList.add('through');
    stopScroll();
    setDots(i);
    /* the door swings, then the wall scales up around the lit gap */
    window.setTimeout(() => zoomWall(i), reduced ? 60 : 520);
    window.setTimeout(() => openRoom(i), reduced ? 260 : 1620);
  };

  units.forEach((u, i) => {
    u.querySelector('.doorway')?.addEventListener('click', () => walkThrough(i));
  });

  rooms.forEach((room, i) => {
    if (!room) return;
    room.querySelectorAll('[data-exit-room]').forEach((b) =>
      b.addEventListener('click', () => closeRoom(false)));
    room.addEventListener('close', () => { if (roomOpen === i) closeRoom(false); });
    room.addEventListener('cancel', (e) => {
      /* Esc: let the dialog close, then run the exit trip */
      if (roomOpen !== i) return;
      roomOpen = i;
      room.close();
      closeRoom(false);
    });
  });
  window.addEventListener('popstate', () => {
    if (roomOpen >= 0) closeRoom(true);
  });

  /* ---------- links that open a door from elsewhere ---------- */
  document.querySelectorAll<HTMLElement>('[data-door]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const i = Number(el.dataset?.door ?? 0) || 0;
      if (roomOpen === i || zooming) return;
      if (roomOpen >= 0) { closeRoom(false); return; }
      const doorsTop = doors.getBoundingClientRect().top + window.scrollY + 2;
      const isMobile = matchMedia('(max-width:1023.98px)').matches;
      if (isMobile) {
        const pin = doors.querySelector<HTMLElement>('.doors__pin');
        if (pin) {
          const step = (pin.offsetHeight - window.innerHeight) / (units.length - 1);
          smooth.scrollTo(pin.getBoundingClientRect().top + window.scrollY + step * i + 4, { duration: 0.85 });
          window.setTimeout(() => walkThrough(i), reduced ? 100 : 1000);
          return;
        }
      }
      smooth.scrollTo(doorsTop, { duration: 0.85 });
      window.setTimeout(() => walkThrough(i), reduced ? 100 : 1000);
    });
  });

  /* ---------- phones: the wall pins, scrolling walks along it.
     The page only settles onto the nearest door once the finger is off the
     glass and the flick has stopped coasting — and only while the wall is
     fully pinned, so arriving and leaving are never fought. A sideways
     swipe steps exactly one door. ---------- */
  const isMobileLayout = () => matchMedia('(max-width:1023.98px)').matches;
  let touching = false;       /* a finger is on the glass */
  let snapTimer = 0;
  let lastNearest = -1;
  let swipeLock = 0;          /* a sideways swipe holds the settle off briefly */
  let swX = 0, swY = 0, swIdx = 0;

  /* shared touch state: never snap while a finger is down */
  document.addEventListener('touchstart', () => { touching = true; }, { capture: true, passive: true });
  document.addEventListener('touchend', () => { touching = false; }, { capture: true, passive: true });
  document.addEventListener('touchcancel', () => { touching = false; }, { capture: true, passive: true });

  const mobileStep = () => {
    const pin = doors.querySelector<HTMLElement>('.doors__pin');
    if (!pin) return { pin, step: 0 };
    const step = (pin.offsetHeight - window.innerHeight) / Math.max(1, units.length - 1);
    return { pin, step };
  };
  const wallProgress = () => {
    const { pin } = mobileStep();
    if (!pin) return 0;
    const span = pin.offsetHeight - window.innerHeight;
    if (span <= 0) return 0;
    return Math.max(0, Math.min(1, -pin.getBoundingClientRect().top / span));
  };
  const doorY = (i: number) => {
    const { pin, step } = mobileStep();
    if (!pin) return window.scrollY;
    return pin.getBoundingClientRect().top + window.scrollY + step * i + 4;
  };
  const snapTo = (top: number) => {
    if (smooth.enabled()) smooth.scrollTo(top, { duration: 0.6 });
    else window.scrollTo({ top, behavior: reduced || coarse ? 'auto' : 'smooth' });
  };

  const onScroll = () => {
    if (!isMobileLayout() || roomOpen >= 0) return;
    scheduleSettle();
    const { pin } = mobileStep();
    if (!pin) return;
    const vh = window.innerHeight;
    const pinTop = pin.getBoundingClientRect().top;
    const span = pin.offsetHeight - vh;
    if (span <= 0) return;
    const inView = pinTop < vh * 0.6 && pinTop > -span - vh * 0.6;
    if (!inView) return;
    const prog = Math.max(0, Math.min(1, -pinTop / span));
    const pos = prog * (units.length - 1);
    const u0 = units[0], u1 = units[1];
    if (!u0 || !u1) return;
    const stride = u1.offsetLeft - u0.offsetLeft;
    const wallLeft = wall.getBoundingClientRect().left;
    /* the row is the units' offsetParent (position:relative) and sits at the wall's
       padding edge, so wall-relative u0 center = row.offsetLeft + u0.offsetLeft + w/2 */
    const baseCenter = row.offsetLeft + u0.offsetLeft + u0.offsetWidth / 2;
    row.style.transition = 'transform .18s linear';
    row.style.transform = `translateX(${(window.innerWidth / 2 - wallLeft) - baseCenter - pos * stride}px)`;
    const nearest = Math.round(pos);
    if (nearest !== lastNearest) {
      lastNearest = nearest;
      setDots(nearest);
      showDinfo(nearest);
      /* a door cracks as the wall comes to rest on it */
      units.forEach((u, k) => u.classList.toggle('on', k === nearest && (touching || Math.abs(pos - nearest) < 0.35)));
      doors.classList.toggle('focus', Math.abs(pos - nearest) < 0.5);
    }
  };

  /* when the scrolling has fully come to rest, ease onto the nearest door —
     desktop-size viewports only. On touch the page must never fight the
     finger: pinning is pure CSS sticky, so native scrolling always wins and
     the wall can never feel stuck. */
  const settle = () => {
    if (touching) { snapTimer = window.setTimeout(settle, 120); return; }
    if (roomOpen >= 0 || zooming) return;
    if (performance.now() < swipeLock) return;
    const { pin, step } = mobileStep();
    if (!pin) return;
    const vh = window.innerHeight;
    const r = pin.getBoundingClientRect();
    if (r.top > 0 || r.bottom < vh) return;
    const target = Math.round(wallProgress() * (units.length - 1));
    const want = r.top + window.scrollY + step * target + 4;
    if (Math.abs(window.scrollY - want) > 2) snapTo(want);
  };
  const scheduleSettle = () => {
    if (coarse) return;   /* touch: never auto-snap, never touch the wheel of the user */
    window.clearTimeout(snapTimer);
    snapTimer = window.setTimeout(settle, 220);
  };

  window.addEventListener('scroll', onScroll, { passive: true });

  /* a sideways swipe steps exactly one door from where the finger landed —
     an explicit horizontal gesture, so it may move the page on purpose */
  doors.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    if (!t) return;
    swX = t.clientX; swY = t.clientY;
    swIdx = Math.round(wallProgress() * (units.length - 1));
  }, { passive: true });
  doors.addEventListener('touchend', (e) => {
    if (!isMobileLayout() || roomOpen >= 0 || zooming) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - swX, dy = t.clientY - swY;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    const to = Math.min(units.length - 1, Math.max(0, swIdx + (dx < 0 ? 1 : -1)));
    swipeLock = performance.now() + 700;
    snapTo(doorY(to));
  }, { passive: true });

  window.addEventListener('resize', () => {
    if (!isMobileLayout()) {
      row.style.transform = '';
      row.style.transition = '';
      lastNearest = -1;
    } else onScroll();
  });
  if (isMobileLayout()) {
    hint?.setAttribute('aria-hidden', 'false');
    window.setTimeout(onScroll, 60);
  }

  /* ---------- warm the rooms once the wall is near ---------- */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        rooms.forEach((r) => r?.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((im) => {
          im.loading = 'eager';
        }));
        io.disconnect();
      });
    }, { rootMargin: '600px 0px' });
    io.observe(doors);
  }
}
