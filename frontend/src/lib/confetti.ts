import { motionOn } from './motion';

// One shared full-screen canvas, created on first use.
interface P { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: string; life: number; star: boolean }
const COLORS = ['#B82032', '#F5D98B', '#145C42', '#ffffff', '#7cc4ff', '#ff9aa2'];
let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D;
let parts: P[] = [];
let running = false;
let last = 0;

function ensure() {
  if (canvas) return;
  canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '70' });
  document.body.appendChild(canvas);
  ctx = canvas.getContext('2d')!;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); canvas!.width = innerWidth * d; canvas!.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
  size();
  addEventListener('resize', size);
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function sparkle(x: number, y: number, r: number, c: string) {
  ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - r * 2);
  ctx.quadraticCurveTo(x, y, x + r * 2, y); ctx.quadraticCurveTo(x, y, x, y + r * 2);
  ctx.quadraticCurveTo(x, y, x - r * 2, y); ctx.quadraticCurveTo(x, y, x, y - r * 2); ctx.fill();
}

function frame(t: number) {
  const dt = Math.min(0.05, (t - last) / 1000); last = t;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  for (const p of parts) {
    p.vy += 900 * dt; p.vx *= 1 - 1.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.life -= dt;
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    if (p.star) sparkle(p.x, p.y, 4, p.c);
    else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 1.5))); ctx.restore(); }
  }
  ctx.globalAlpha = 1;
  parts = parts.filter((p) => p.life > 0 && p.y < innerHeight + 40);
  if (parts.length) requestAnimationFrame(frame);
  else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
}

export function burst(x: number, y: number, n = 110) {
  if (!motionOn()) return;
  ensure();
  for (let i = 0; i < n; i++) {
    const a = rnd(-Math.PI, 0), sp = rnd(250, 750);
    parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, r: rnd(0, 6.28), vr: rnd(-10, 10), w: rnd(6, 11), h: rnd(8, 15), c: COLORS[i % COLORS.length], life: rnd(1.6, 2.6), star: i % 6 === 0 });
  }
  if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
}
export function burstAt(el: Element, n = 110) {
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, n);
}
