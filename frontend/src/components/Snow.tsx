import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { motionOn } from '@/lib/motion';

export interface SnowHandle { sparkle: (x: number, y: number, c?: string) => void; wind: (v: number) => void }

interface Flake { x: number; y: number; r: number; z: number; vy: number; ph: number; sw: number }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; r: number; c: string }

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) {
  ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - r * 2);
  ctx.quadraticCurveTo(x, y, x + r * 2, y); ctx.quadraticCurveTo(x, y, x, y + r * 2);
  ctx.quadraticCurveTo(x, y, x - r * 2, y); ctx.quadraticCurveTo(x, y, x, y - r * 2); ctx.fill();
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * Canvas snowfall: depth via size/speed, gentle sway, optional wind + sparkles.
 * Pauses off-screen and in background tabs; static when motion is off.
 */
export const Snow = forwardRef<SnowHandle, { density?: number; max?: number; className?: string }>(function Snow({ density = 0.00012, max = 180, className = '' }, ref) {
  const cv = useRef<HTMLCanvasElement>(null);
  const api = useRef<SnowHandle>({ sparkle: () => {}, wind: () => {} });
  useImperativeHandle(ref, () => ({ sparkle: (...a) => api.current.sparkle(...a), wind: (v) => api.current.wind(v) }), []);

  useEffect(() => {
    const c = cv.current!, ctx = c.getContext('2d')!;
    let w = 0, h = 0, flakes: Flake[] = [], sparks: Spark[] = [], wind = 0, windT = 0, visible = true, raf = 0, last = performance.now();
    const make = (any: boolean): Flake => { const z = Math.random(); return { x: Math.random() * w, y: any ? Math.random() * h : -6, r: 0.8 + z * 2.4, z, vy: 14 + z * 40, ph: rnd(0, 6.28), sw: rnd(0.5, 1.8) }; };
    const draw = () => {
      ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#fff';
      for (const p of flakes) { ctx.globalAlpha = 0.3 + p.z * 0.65; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
      for (const s of sparks) { ctx.globalAlpha = Math.max(0, s.life / 0.9); star(ctx, s.x, s.y, s.r, s.c); }
      ctx.globalAlpha = 1;
    };
    const resize = () => {
      const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      w = r.width; h = r.height; c.width = w * d; c.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      flakes = Array.from({ length: Math.min(max, Math.round(w * h * density)) }, () => make(true));
      draw();
    };
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      if (!visible || document.hidden || !motionOn()) return;
      wind += (windT - wind) * Math.min(1, dt * 2); windT *= 1 - dt * 1.2;
      for (const p of flakes) {
        p.ph += dt * p.sw; p.y += p.vy * dt; p.x += (Math.sin(p.ph) * 12 * p.z + wind * (18 + 50 * p.z)) * dt;
        if (p.y > h + 6) Object.assign(p, make(false));
        if (p.x > w + 6) p.x = -6; else if (p.x < -6) p.x = w + 6;
      }
      for (const s of sparks) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 26 * dt; }
      sparks = sparks.filter((s) => s.life > 0);
      draw();
    };
    api.current = {
      sparkle: (x, y, col) => { if (motionOn()) sparks.push({ x, y, vx: rnd(-20, 20), vy: rnd(-24, 10), life: 0.9, r: rnd(1.6, 3.4), c: col ?? (Math.random() < 0.75 ? '#F5D98B' : '#fff') }); },
      wind: (v) => { windT = Math.max(-2.5, Math.min(2.5, v)); },
    };
    const ro = new ResizeObserver(resize); ro.observe(c);
    const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; }); io.observe(c);
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [density, max]);

  return <canvas ref={cv} aria-hidden="true" className={`absolute inset-0 w-full h-full pointer-events-none ${className}`} />;
});

/** Static twinkling stars for night skies. */
export function Stars({ n = 80, className = '' }: { n?: number; className?: string }) {
  const items = useRefStars(n);
  return (
    <div aria-hidden="true" className={`absolute inset-0 pointer-events-none ${className}`}>
      {items.map((s, i) => <i key={i} className={`star-dot ${s.big ? 'big' : ''}`} style={{ left: `${s.x}%`, top: `${s.y}%`, animationDelay: `-${s.d}s`, animationDuration: `${s.t}s` }} />)}
    </div>
  );
}
function useRefStars(n: number) {
  return useMemo(() => Array.from({ length: n }, () => ({ x: rnd(0, 100), y: rnd(0, 62), d: rnd(0, 3), t: rnd(2, 4.5), big: Math.random() < 0.12 })), [n]);
}
