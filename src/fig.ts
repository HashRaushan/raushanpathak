/* The portrait: a transparent cut-out, black & white by default; the cursor
   paints the colour back on with a soft round brush that follows the pointer
   and then dissolves on its own. The mask accumulates brush stamps and decays
   every frame, so the glow trails the mouse and fades away ~2s after it
   stops. Touch screens and narrow viewports keep the plain black & white
   photo, no reveal. */

import { $, reduced } from './spring';

export function initFig(): void {
  const fig = $('#fig');
  const base = $('#figBase') as HTMLImageElement | null;
  const cv = $('#figCanvas') as HTMLCanvasElement | null;
  if (!fig || !base || !cv) return;

  /* touch screens and narrow viewports: the black & white photo, no reveal */
  if (matchMedia('(max-width:1023.98px), (hover: none)').matches || reduced) {
    cv.remove();
    return;
  }

  const ctx = cv.getContext('2d');
  if (!ctx) { cv.remove(); return; }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const mk = (): [HTMLCanvasElement, CanvasRenderingContext2D] => {
    const c = document.createElement('canvas');
    const x = c.getContext('2d');
    if (!x) throw new Error('canvas 2d unavailable');
    return [c, x];
  };
  const [bwC, bwX] = mk(), [colC, colX] = mk(), [maskC, mX] = mk(), [tmpC, tX] = mk();
  const bwImg = new Image(), colImg = new Image();
  bwImg.src = base.currentSrc || base.src;
  colImg.src = 'assets/portrait-cut.webp';
  const brushRadius = 143;
  let W = 1, H = 1, radius = brushRadius * dpr;
  const points: Array<{ x: number; y: number }> = [];
  let last: { x: number; y: number } | null = null;
  let idle = 999, running = false, showing = false;

  /* object-fit: contain + object-position 50% 100% — matches #figBase exactly */
  const fitDraw = (x: CanvasRenderingContext2D, img: HTMLImageElement): void => {
    x.clearRect(0, 0, W, H);
    if (!img.naturalWidth) return;
    const s = Math.min(W / img.naturalWidth, H / img.naturalHeight);
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    x.drawImage(img, (W - dw) / 2, H - dh, dw, dh);
  }
  const measure = (): void => {
    const r = fig.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width * dpr));
    H = Math.max(1, Math.round(r.height * dpr));
    for (const c of [cv, bwC, colC, maskC, tmpC]) { c.width = W; c.height = H; }
    radius = brushRadius * dpr;
    fitDraw(bwX, bwImg); fitDraw(colX, colImg);
    hide();
  }
  bwImg.onload = () => fitDraw(bwX, bwImg);
  colImg.onload = () => fitDraw(colX, colImg);

  const stamp = (x: number, y: number): void => {
    const g = mX.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.55, 'rgba(255,255,255,.82)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    mX.globalCompositeOperation = 'source-over';
    mX.fillStyle = g;
    mX.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  /* the canvas shows bw·(1−mask) + colour·mask (added with 'lighter'), so the
     colour glows over the black & white base wherever the light has passed */
  const render = (): void => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(bwC, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(maskC, 0, 0);
    tX.globalCompositeOperation = 'source-over';
    tX.clearRect(0, 0, W, H);
    tX.drawImage(colC, 0, 0);
    tX.globalCompositeOperation = 'destination-in';
    tX.drawImage(maskC, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(tmpC, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }
  const show = (): void => {
    if (!showing) { showing = true; render(); base.style.visibility = 'hidden'; }
  }
  const hide = (): void => {
    showing = false; base.style.visibility = '';
    ctx.clearRect(0, 0, W, H); mX.clearRect(0, 0, W, H);
  }
  const frame = (): void => {
    const drawing = points.length > 0;
    if (drawing) idle = 0; else idle++;
    if (idle >= 120) { hide(); running = false; return; }
    /* the glow fades slowly while being painted, faster once the cursor rests */
    const fade = drawing ? 0.016 : Math.min(0.016 + idle * 0.004, 0.5);
    mX.globalCompositeOperation = 'destination-out';
    mX.fillStyle = `rgba(0,0,0,${fade})`;
    mX.fillRect(0, 0, W, H);
    if (drawing) { for (const p of points) stamp(p.x, p.y); points.length = 0; }
    render(); show();
    requestAnimationFrame(frame);
  }
  window.addEventListener('pointermove', (e) => {
    if (!colImg.naturalWidth || !bwImg.naturalWidth) return;
    const r = fig.getBoundingClientRect();
    const x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr;
    if (x < -radius || y < -radius || x > W + radius || y > H + radius) { last = null; return; }
    if (last) {
      const dx = x - last.x, dy = y - last.y, dist = Math.hypot(dx, dy);
      const step = Math.max(radius * 0.3, 1), n = Math.min(Math.ceil(dist / step), 60);
      for (let i = 1; i <= n; i++) points.push({ x: last.x + dx * i / n, y: last.y + dy * i / n });
    } else points.push({ x, y });
    last = { x, y };
    if (!running) { running = true; idle = 0; requestAnimationFrame(frame); }
  }, { passive: true });
  new ResizeObserver(measure).observe(fig);
  measure();
}
