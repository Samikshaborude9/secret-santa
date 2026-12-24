import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';

const Ctx = createContext<{ motion: boolean; toggle: () => void }>({ motion: true, toggle: () => {} });
const KEY = 'sc-motion';

/** Motion preference: OS reduced-motion by default, overridable with the ✨ toggle. */
export function MotionProvider({ children }: { children: ReactNode }) {
  const [motion, setMotion] = useState(() => {
    const saved = localStorage.getItem(KEY);
    if (saved) return saved === '1';
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  useEffect(() => { document.documentElement.dataset.motion = motion ? 'on' : 'off'; }, [motion]);
  const toggle = useCallback(() => setMotion((m) => { localStorage.setItem(KEY, m ? '0' : '1'); return !m; }), []);
  return <Ctx.Provider value={{ motion, toggle }}>{children}</Ctx.Provider>;
}
export const useMotion = () => useContext(Ctx);

/** WAAPI helper that collapses to an instant jump when motion is off. */
export const motionOn = () => document.documentElement.dataset.motion !== 'off';
export function animate(el: Element, kf: Keyframe[], opts: number | KeyframeAnimationOptions) {
  const o: KeyframeAnimationOptions = typeof opts === 'number' ? { duration: opts } : { ...opts };
  if (!motionOn()) { o.duration = 1; o.delay = 0; o.iterations = 1; }
  if (!o.fill) o.fill = 'both';
  return el.animate(kf, o);
}
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, motionOn() ? ms : 0));
export const SPRING = 'cubic-bezier(.34,1.56,.64,1)';
export const OUT = 'cubic-bezier(.22,1,.36,1)';
export const INOUT = 'cubic-bezier(.65,0,.35,1)';
