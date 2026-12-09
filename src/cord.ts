/* The pull cord: a real rope, drawn on a canvas. Grab it, drag it, fling it —
   pull past the click point to switch the page between light and dark.
   Physics: gravity + verlet rope + a switch spring at the anchor.
   It sleeps when it hangs still (costs nothing) and wakes on touch/resize. */

import { $, root, reduced } from './spring';

const SEG = 20;                 /* rope segments */
const GRAV = 1600;              /* px/s^2 */
const DAMP = 0.994;
const CLICK_DROP = 92;          /* px past the rest point that toggles the mode */

export function initCord(afterIntro: Promise<void>): void {
  const cv = $('#cordCanvas') as HTMLCanvasElement | null;
  const knob = $('#cordKnob');
  if (!cv || !knob) return;
  const ctxMaybe = cv.getContext('2d');
  if (!ctxMaybe) return;
  const ctx = ctxMaybe;

  interface P { x: number; y: number; px: number; py: number }
  const pts: P[] = Array.from({ length: SEG + 1 }, () => ({ x: 0, y: 0, px: 0, py: 0 }));
  const anchor = { x: 0, y: -70 };
  let restY = 0;
  let grabbed = -1;             /* pointer id, -1 none */
  let grabX = 0, grabY = 0;
  let downT = 0, downX = 0, downY = 0;
  let sleeping = true;
  let raf = 0;
  let dropped = false;          /* finished its drop-in */
  let toggled = false;          /* yanking back to rest */
  let W = 0, H = 0, dpr = 1;
  let lastT = 0;

  const anchorX = () => W - Math.max(60, Math.min(108, W * 0.05));
  const switchLen = () => Math.max(150, Math.min(225, H * 0.2));

  const placeKnob = () => {
    const k = pts[SEG]!;
    knob.style.transform = `translate(${k.x - 23}px, ${k.y + 2}px)`;
  };

  const resize = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    anchor.x = anchorX();
    const newRest = anchor.y + switchLen();
    if (restY) { /* keep the rope's shape, shift it to the new anchor */ }
    restY = newRest;
    for (let i = 0; i <= SEG; i++) {
      const p = pts[i]!;
      if (!dropped && p.y === 0 && p.py === 0) {
        p.x = p.px = anchor.x;
        p.y = p.py = anchor.y + (switchLen() / SEG) * i;
      }
    }
    wake();
  };

  /* ---------- physics ---------- */
  const step = (dt: number) => {
    const kp = pts[SEG]!;
    if (grabbed < 0 && !toggled) {
      /* the switch spring pulls the knob toward its rest point */
      const tension = 130;
      const dy = kp.y - restY;
      const vy = kp.y - kp.py;
      const f = -tension * dy - 12 * vy / dt;
      kp.py -= f * dt * dt;
    } else if (grabbed >= 0) {
      /* while dragging: rope stretches toward the pointer */
      const g = pts[Math.max(1, Math.round(SEG * 0.8))]!;
      g.x += (grabX - g.x) * 0.4;
      g.y += (grabY - g.y) * 0.4;
    }
    if (toggled) {
      kp.y += (restY - kp.y) * 0.2;
      kp.x += (anchor.x - kp.x) * 0.2;
      if (Math.abs(kp.y - restY) < 1 && Math.abs(kp.x - anchor.x) < 1) toggled = false;
    }
    for (let i = 0; i <= SEG; i++) {
      const p = pts[i]!;
      if (i === 0) { p.x = anchor.x; p.y = anchor.y; p.px = p.x; p.py = p.y; continue; }
      if (grabbed >= 0 && i === SEG) { p.x = grabX; p.y = grabY; p.px = grabX; p.py = grabY; continue; }
      const vx = (p.x - p.px) * DAMP;
      const vy = (p.y - p.py) * DAMP;
      p.px = p.x; p.py = p.y;
      p.x += vx; p.y += vy + GRAV * dt * dt;
    }
    const segLen = (restY - anchor.y) / SEG * 1.03;
    for (let k = 0; k < 24; k++) {
      for (let i = 0; i < SEG; i++) {
        const p1 = pts[i]!, p2 = pts[i + 1]!;
        const dx = p2.x - p1.x, dy = p2.y - p1.y;
        const d = Math.hypot(dx, dy) || 1;
        const diff = (d - segLen) / d;
        const ox = dx * diff, oy = dy * diff;
        if (i === 0) { p2.x -= ox; p2.y -= oy; }
        else if (i === SEG - 1) { p1.x += ox * 0.85; p1.y += oy * 0.85; p2.x -= ox * 0.15; p2.y -= oy * 0.15; }
        else { p1.x += ox * 0.5; p1.y += oy * 0.5; p2.x -= ox * 0.5; p2.y -= oy * 0.5; }
      }
      const kp2 = pts[SEG]!;
      if (kp2.y > H - 26) kp2.y = H - 26;
    }
  };

  const energy = () => {
    let e = 0;
    for (let i = 1; i <= SEG; i++) {
      const p = pts[i]!;
      e += Math.abs(p.x - p.px) + Math.abs(p.y - p.py);
    }
    return e;
  };

  /* ---------- drawing ---------- */
  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (anchor.y < -20) return;
    const dark = root.dataset.mode === 'dark';

    /* cast shadow on the wall behind the rope */
    ctx.save();
    ctx.translate(7, 9);
    ctx.strokeStyle = dark ? 'rgba(0,0,0,.5)' : 'rgba(26,24,24,.13)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 6.5;
    ropePath();
    ctx.stroke();
    ctx.restore();

    /* braided cotton: dark edge, body, light side */
    braid(0, 7, dark ? '#262020' : '#4d443f');
    braid(-1.1, 4.2, dark ? '#8d7f76' : '#b7a79b');
    braid(-1.8, 1.8, dark ? '#c9bcb2' : '#efe6da');

    /* brass ferrule + wooden teardrop knob */
    const kp = pts[SEG]!;
    ctx.save();
    ctx.translate(kp.x, kp.y);
    const fg = ctx.createLinearGradient(-4, -8, 4, 4);
    fg.addColorStop(0, '#f2e3b2'); fg.addColorStop(0.55, '#c9a866'); fg.addColorStop(1, '#8a6a2c');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.roundRect(-3.4, -9, 6.8, 10, 2);
    ctx.fill();
    const wg = ctx.createRadialGradient(-3, 6, 2, 0, 10, 20);
    wg.addColorStop(0, dark ? '#a98d6f' : '#c9a271');
    wg.addColorStop(1, dark ? '#4c3a29' : '#77572f');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.bezierCurveTo(7.5, 3, 8, 12, 0, 17.5);
    ctx.bezierCurveTo(-8, 12, -7.5, 3, 0, -2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,252,240,.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-2.5, 2.5);
    ctx.quadraticCurveTo(-4, 8, -2, 13);
    ctx.stroke();
    ctx.restore();

    /* the ceiling rose at the anchor */
    ctx.save();
    ctx.translate(anchor.x, anchor.y);
    ctx.fillStyle = dark ? '#37302c' : '#cfc7c0';
    ctx.beginPath();
    ctx.ellipse(0, 2, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark ? '#221e1c' : '#a89e97';
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  function ropePath() {
    ctx.beginPath();
    ctx.moveTo(pts[0]!.x, pts[0]!.y);
    for (let i = 1; i <= SEG; i++) ctx.lineTo(pts[i]!.x, pts[i]!.y);
  }
  function braid(off: number, w: number, color: string) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ropePath();
    ctx.save();
    ctx.translate(off, 0);
    ctx.stroke();
    ctx.restore();
  }

  const loop = (t: number) => {
    raf = 0;
    const dt = Math.min(0.032, lastT ? (t - lastT) / 1000 : 0.016);
    lastT = t;
    if (!dropped) {
      /* the drop-in: the anchor travels down from above the viewport */
      anchor.y += (92 - anchor.y) * 0.1;
      restY = anchor.y + switchLen();
      if (anchor.y > 90.5) { anchor.y = 92; dropped = true; }
    }
    step(dt);
    draw();
    placeKnob();
    if (!dropped || grabbed >= 0 || toggled || energy() > 0.5) { wake(); return; }
    sleeping = true;
  };
  const wake = () => { sleeping = false; if (!raf) raf = requestAnimationFrame(loop); };

  /* ---------- mode toggle ---------- */
  const toggleMode = () => {
    const meta = document.querySelector('#metaTheme');
    const apply = () => {
      const dark = root.dataset.mode === 'dark';
      root.dataset.mode = dark ? 'light' : 'dark';
      if (meta) meta.setAttribute('content', dark ? '#E8E4E0' : '#1A1818');
      try { localStorage.setItem('rp-mode', root.dataset.mode); } catch { /* private mode */ }
    };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (!reduced && doc.startViewTransition) doc.startViewTransition(apply);
    else apply();
  };

  /* ---------- interactions ---------- */
  knob.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    grabbed = e.pointerId;
    grabX = downX = e.clientX; grabY = downY = e.clientY;
    downT = performance.now();
    try { knob.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    wake();
  });
  window.addEventListener('pointermove', (e) => {
    if (grabbed === e.pointerId) { grabX = e.clientX; grabY = e.clientY; wake(); return; }
    /* brushing past the hanging rope nudges it */
    if (grabbed < 0 && dropped) {
      for (let i = 2; i < SEG; i++) {
        const p = pts[i]!;
        if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 20) {
          const mvx = e.movementX || 0, mvy = e.movementY || 0;
          p.px -= mvx * 0.7; p.py -= mvy * 0.7;
          wake();
          break;
        }
      }
    }
  });
  const release = (e: PointerEvent) => {
    if (grabbed !== e.pointerId) return;
    const cleanTap = performance.now() - downT < 260 && Math.hypot(e.clientX - downX, e.clientY - downY) < 10;
    grabbed = -1;
    if (cleanTap) {
      /* a quick tap yanks the cord straight past the click point */
      const kp = pts[SEG]!;
      kp.py = kp.y;
      kp.y = restY + CLICK_DROP * 1.18;
      wake();
      window.setTimeout(() => { toggleMode(); toggled = true; }, 130);
      return;
    }
    const kp = pts[SEG]!;
    if (kp.y > restY + CLICK_DROP) { toggleMode(); toggled = true; }
    wake();
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  knob.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const kp = pts[SEG]!;
      kp.py = kp.y;
      kp.y = restY + CLICK_DROP * 1.18;
      wake();
      window.setTimeout(() => { toggleMode(); toggled = true; }, 130);
    }
  });

  resize();
  window.addEventListener('resize', () => { resize(); wake(); });

  /* folded up above the switch; drops and swings in once the intro has finished */
  afterIntro.then(() => window.setTimeout(wake, reduced ? 0 : 750));
}
