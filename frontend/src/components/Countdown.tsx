import { useEffect, useState } from 'react';
import { pad, parts } from '@/lib/format';

/** Live countdown to a target date. `variant="tiles"` is the glass flip-style row used on night skies. */
export function useCountdown(target: Date | string) {
  const t = typeof target === 'string' ? new Date(target) : target;
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  const ms = t.getTime() - now;
  return { ms, done: ms <= 0, ...parts(ms) };
}

export function CountdownTiles({ target, labels = ['sleeps', 'hrs', 'mins', 'secs'] }: { target: Date | string; labels?: string[] }) {
  const c = useCountdown(target);
  const vals = [c.d, c.h, c.m, c.s];
  return (
    <div className="flex gap-2" role="timer" aria-label="Countdown">
      {vals.map((v, i) => (
        <div key={i} className="w-[62px] sm:w-[66px] pt-2.5 pb-2 text-center rounded-[14px] bg-white/10 border border-white/15 backdrop-blur">
          <b className="block font-display font-semibold text-[26px] sm:text-[30px] leading-none text-accent">{pad(v)}</b>
          <small className="font-extrabold text-[10px] leading-none tracking-[.1em] uppercase text-[#aebccc]">{labels[i]}</small>
        </div>
      ))}
    </div>
  );
}

export function CountdownText({ target }: { target: Date | string }) {
  const c = useCountdown(target);
  return <>{c.done ? 'now' : c.d > 0 ? `${c.d}d ${c.h}h ${c.m}m` : `${pad(c.h)}:${pad(c.m)}:${pad(c.s)}`}</>;
}
