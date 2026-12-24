import { useEffect, useRef, useState } from 'react';
import { jingle } from '@/lib/sound';
import { lightsSvgInner } from './art';

/** Hanging fairy lights. Click a bulb to switch it off (and back on). */
export function Lights({ className = '' }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [w, setW] = useState(1200);
  useEffect(() => {
    const el = ref.current!;
    const ro = new ResizeObserver(() => setW(el.clientWidth || window.innerWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <svg
      ref={ref}
      aria-hidden="true"
      viewBox={`0 0 ${w} 74`}
      className={`absolute left-0 right-0 w-full h-[74px] overflow-visible z-[5] ${className}`}
      onClick={(e) => {
        const g = (e.target as Element).closest('.bulb');
        if (g) { g.classList.toggle('off'); jingle(1); }
      }}
      dangerouslySetInnerHTML={{ __html: lightsSvgInner(w) }}
    />
  );
}
