import { ReactNode, useEffect, useRef } from 'react';

/** Accessible modal: Escape closes, focus moves in and returns on close, backdrop click closes. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>('input,textarea,select,button')?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; prev?.focus(); };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-4 bg-night/70 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={box} role="dialog" aria-modal="true" aria-label={title} className="pop-in card pillow !p-7 w-full max-w-lg max-h-[90vh] overflow-auto">
        <div className="flex items-start justify-between gap-4 mb-4">
          <h2 className="text-2xl font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full bg-surface border-2 border-line font-extrabold cursor-pointer">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
