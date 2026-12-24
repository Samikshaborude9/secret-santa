import { createContext, ReactNode, useCallback, useContext, useRef, useState } from 'react';

interface T { id: number; msg: string; icon: string }
const Ctx = createContext<(msg: string, icon?: string) => void>(() => {});

/** Santa-voice toasts, announced politely to screen readers. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<T[]>([]);
  const id = useRef(0);
  const push = useCallback((msg: string, icon = '🎄') => {
    const n = ++id.current;
    setItems((x) => [...x, { id: n, msg, icon }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== n)), 3600);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div aria-live="polite" className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-[80] flex flex-col gap-2 items-center pointer-events-none">
        {items.map((t) => (
          <div key={t.id} className="pop-in flex items-center gap-2.5 bg-night text-surface px-5 py-3 rounded-md2 font-bold text-[15px] shadow-pillow">
            <span>{t.icon}</span>{t.msg}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
export const useToast = () => useContext(Ctx);
