import { RefObject, useEffect, useRef } from 'react';
import { motionOn } from '@/lib/motion';
import { SnowHandle } from './Snow';
import { sleighSvg } from './art';
import { Svg } from './Svg';

/** Santa's sleigh flies across the sky every 16s, leaving a sparkle trail. Occasional by design. */
export function Sleigh({ host, snow }: { host: RefObject<HTMLElement>; snow: RefObject<SnowHandle> }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let clock = 14.5, last = performance.now(), raf = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      const s = el.current, h = host.current;
      if (!s || !h) return;
      if (!motionOn() || document.hidden) { s.style.opacity = '0'; return; }
      clock += dt;
      const period = 16, dur = 9, k = clock % period;
      if (k > dur) { s.style.opacity = '0'; return; }
      const W = h.clientWidth, P = (p: number) => ({ x: -300 + p * (W + 600), y: 150 - Math.sin(p * Math.PI) * 70 + Math.sin(p * Math.PI * 5) * 7 });
      const p = k / dur, a = P(p), b = P(p + 0.004), ang = Math.atan2(b.y - a.y, b.x - a.x) * 57.3;
      s.style.opacity = '1';
      s.style.transform = `translate(${a.x}px,${a.y}px) rotate(${ang}deg)`;
      if (Math.random() < 0.9) snow.current?.sparkle(a.x + 12 + (Math.random() - 0.5) * 8, a.y + 70 + (Math.random() - 0.5) * 12);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [host, snow]);
  return <div ref={el} aria-hidden="true" className="absolute left-0 top-0 w-[270px] z-[1] opacity-0 pointer-events-none will-change-transform"><Svg html={sleighSvg()} className="block" /></div>;
}
