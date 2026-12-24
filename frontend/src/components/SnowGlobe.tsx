import { useEffect, useRef, useState } from 'react';
import { animate, INOUT, motionOn, SPRING } from '@/lib/motion';
import { jingle } from '@/lib/sound';
import { Svg } from './Svg';

const SCENE = `<svg viewBox="0 0 340 340" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%">
<path d="M0 236 Q80 214 170 230 T340 226 V340 H0Z" fill="#c9dcec"/>
<g transform="translate(76 156)"><rect x="-6" y="88" width="12" height="16" rx="2" fill="#7a4a2a"/>
<path d="M0 0 L28 42 H-28Z" fill="#145C42" stroke="#145C42" stroke-width="8" stroke-linejoin="round"/>
<path d="M0 24 L36 68 H-36Z" fill="#145C42" stroke="#145C42" stroke-width="8" stroke-linejoin="round"/>
<path d="M0 48 L44 92 H-44Z" fill="#145C42" stroke="#145C42" stroke-width="8" stroke-linejoin="round"/>
<path d="M-20 44 q20 8 40 0 M-28 70 q28 10 56 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".9"/>
<circle cx="-12" cy="58" r="4" fill="#B82032"/><circle cx="14" cy="36" r="4" fill="#F5D98B"/><circle cx="18" cy="80" r="4" fill="#F5D98B"/><circle cx="-22" cy="84" r="4" fill="#B82032"/>
<path d="M0 -14 l4 9 10 1 -7 7 2 10 -9 -5 -9 5 2 -10 -7 -7 10 -1z" fill="#F5D98B"/></g>
<g transform="translate(180 164)"><rect x="64" y="-4" width="15" height="26" fill="#8a3a2a"/><rect x="0" y="32" width="96" height="66" fill="#F7F3E9"/>
<path d="M-10 36 L48 -6 L106 36Z" fill="#B82032"/><path d="M-10 36 L48 -6 L106 36" stroke="#fff" stroke-width="7" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
<rect class="win-glow" x="12" y="48" width="22" height="20" rx="4" fill="#F5D98B"/><path d="M23 48v20M12 58h22" stroke="#e0b452" stroke-width="2"/>
<rect x="56" y="60" width="24" height="38" rx="12" fill="#145C42"/><circle cx="68" cy="72" r="5" fill="none" stroke="#2f8a63" stroke-width="3"/></g>
<g transform="translate(140 222)"><circle cx="0" cy="22" r="15" fill="#fff"/><circle cx="0" cy="0" r="11" fill="#fff"/>
<circle cx="-4" cy="-2" r="1.6" fill="#182B40"/><circle cx="4" cy="-2" r="1.6" fill="#182B40"/><path d="M0 2 l7 2 -7 2z" fill="#F08A24"/>
<path d="M-10 9 q10 6 20 0" stroke="#B82032" stroke-width="4" fill="none" stroke-linecap="round"/>
<rect x="-8" y="-17" width="16" height="9" rx="2" fill="#182B40"/><rect x="-11" y="-9" width="22" height="3" rx="1.5" fill="#182B40"/></g>
<rect x="112" y="244" width="16" height="14" rx="2" fill="#B82032"/><rect x="118" y="244" width="4" height="14" fill="#F5D98B"/>
<path d="M0 256 Q90 244 170 254 T340 252 V340 H0Z" fill="#fff"/></svg>`;

interface F { x: number; y: number; vx: number; vy: number; r: number; settled: boolean; ph: number }

/** Interactive snow globe: tap, press Enter, or drag to shake it. Physics-based flakes settle on the ground. */
export function SnowGlobe({ className = '' }: { className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const impulse = useRef<(ix: number, iy: number, swirl: number) => void>(() => {});
  const [hint, setHint] = useState(true);

  useEffect(() => {
    const c = cv.current!, ctx = c.getContext('2d')!;
    let s = 0, f: F[] | null = null, visible = true, raf = 0, last = performance.now(), drewStill = false;
    const ground = (x: number) => s * 0.755 + Math.sin((x / s) * 9.4) * 3;
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const draw = () => {
      ctx.clearRect(0, 0, s, s); ctx.fillStyle = '#fff';
      for (const p of f!) { ctx.globalAlpha = p.settled ? 0.95 : 0.85; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
      ctx.globalAlpha = 1;
    };
    const resize = () => {
      const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      s = r.width; c.width = c.height = s * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      f ??= Array.from({ length: 170 }, (_, i) => { const x = rnd(s * 0.12, s * 0.88); return { x, y: i < 120 ? ground(x) - rnd(0, 5) : rnd(s * 0.2, s * 0.7), vx: 0, vy: 0, r: rnd(1.1, 2.8), settled: i < 120, ph: rnd(0, 6) }; });
      draw();
    };
    impulse.current = (ix, iy, swirl) => {
      const cc = s / 2;
      for (const p of f ?? []) {
        p.settled = false;
        p.vx += ix * rnd(0.4, 1.1) + rnd(-swirl, swirl) - (p.y - cc) * swirl * 0.004;
        p.vy += iy * rnd(0.4, 1.1) - rnd(0, swirl) + (p.x - cc) * swirl * 0.004;
      }
    };
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      if (!visible || !f || document.hidden) return;
      if (!motionOn()) { if (!drewStill) { draw(); drewStill = true; } return; }
      drewStill = false;
      const cc = s / 2, R = s / 2 - 8;
      for (const p of f) {
        if (p.settled) continue;
        p.ph += dt * 2; p.vy += 46 * dt; p.vx *= 1 - 1.9 * dt; p.vy *= 1 - 1.9 * dt;
        p.x += (p.vx + Math.sin(p.ph) * 6) * dt; p.y += p.vy * dt;
        const dx = p.x - cc, dy = p.y - cc, dd = Math.hypot(dx, dy);
        if (dd > R) { const nx = dx / dd, ny = dy / dd, dot = p.vx * nx + p.vy * ny; p.x = cc + nx * R; p.y = cc + ny * R; if (dot > 0) { p.vx -= 1.7 * dot * nx; p.vy -= 1.7 * dot * ny; } }
        const g = ground(p.x);
        if (p.y >= g) { if (p.vy < 70) { p.y = g - rnd(0, 5); p.settled = true; p.vx = p.vy = 0; } else { p.y = g; p.vy *= -0.35; } }
      }
      draw();
    };
    const ro = new ResizeObserver(resize); ro.observe(c);
    const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; }); io.observe(c);
    raf = requestAnimationFrame(tick);
    const t = setTimeout(() => motionOn() && impulse.current(0, -110, 90), 900);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); clearTimeout(t); };
  }, []);

  const shake = () => {
    animate(inner.current!, [{ transform: 'rotate(0)' }, { transform: 'rotate(-12deg)' }, { transform: 'rotate(10deg)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(0)' }], { duration: 900, easing: INOUT, fill: 'none' });
    impulse.current(0, -150, 140); jingle(); setHint(false);
  };

  const drag = useRef<{ x: number; y: number; t: number; rot: number; moved: boolean } | null>(null);
  return (
    <div
      ref={root}
      role="button" tabIndex={0} aria-label="Snow globe. Press or drag to shake it."
      className={`relative w-[min(340px,78vw)] mx-auto cursor-grab active:cursor-grabbing touch-none select-none ${className}`}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); shake(); } }}
      onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, t: performance.now(), rot: 0, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => {
        const d = drag.current; if (!d) return;
        const dx = e.clientX - d.x, dy = e.clientY - d.y, dt = Math.max(16, performance.now() - d.t);
        if (Math.abs(dx) + Math.abs(dy) > 2) d.moved = true;
        impulse.current((dx / dt) * 70, (dy / dt) * 70, 26);
        d.rot = Math.max(-16, Math.min(16, d.rot + dx * 0.25));
        inner.current!.style.transform = `rotate(${d.rot}deg)`;
        d.x = e.clientX; d.y = e.clientY; d.t = performance.now();
      }}
      onPointerUp={() => {
        const d = drag.current; if (!d) return; drag.current = null;
        inner.current!.style.transform = '';
        if (d.moved) { animate(inner.current!, [{ transform: `rotate(${d.rot}deg)` }, { transform: 'rotate(0)' }], { duration: 700, easing: SPRING, fill: 'none' }); setHint(false); }
        else shake();
      }}
    >
      <div ref={inner} style={{ transformOrigin: '50% 100%' }}>
        <div className="relative w-full aspect-square rounded-full overflow-hidden" style={{ background: 'radial-gradient(circle at 50% 30%,#2f5884 0%,#183152 60%,#10223a 100%)', boxShadow: 'inset 0 0 0 6px rgba(255,255,255,.18),inset 0 -30px 60px rgba(0,0,0,.25),0 30px 60px rgba(0,0,0,.35)' }}>
          <Svg html={SCENE} className="contents" />
          <canvas ref={cv} aria-hidden="true" className="absolute inset-0 w-full h-full" />
          <div className="absolute inset-0 rounded-full pointer-events-none" style={{ background: 'radial-gradient(ellipse 36% 22% at 32% 22%,rgba(255,255,255,.55),transparent 70%),radial-gradient(ellipse 12% 8% at 74% 70%,rgba(255,255,255,.25),transparent 70%)' }} />
        </div>
        <div className="relative w-[78%] h-[74px] mx-auto -mt-6 -z-10 rounded-t-[18px] rounded-b-[34px] grid place-items-center" style={{ background: 'linear-gradient(180deg,#c42a3e,#8e1626)', boxShadow: 'inset 0 6px 0 rgba(255,255,255,.18),0 18px 30px rgba(0,0,0,.35)' }}>
          <i className="absolute left-0 right-0 top-5 h-[9px] bg-accent" />
          <span className="relative mt-5 font-display font-semibold text-[13px] tracking-[.08em] text-[#fff3d1]">SECRET SANTA · 2026</span>
        </div>
      </div>
      <div className={`absolute -right-1.5 top-1.5 bg-white text-ink px-3.5 py-2 rounded-[16px_16px_16px_4px] font-display font-semibold text-sm shadow-pillow transition-opacity duration-500 ${hint ? 'opacity-100' : 'opacity-0'}`} style={{ animation: 'bob 2.4s ease-in-out infinite' }}>✋ Shake me!</div>
    </div>
  );
}
