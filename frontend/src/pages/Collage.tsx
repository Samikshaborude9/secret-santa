import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Band, Body } from '@/components/Layout';
import { ErrorBox, Loader } from '@/components/Svg';
import { api, errMsg } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { Memory } from '@/lib/types';

const SIZE = 1080;
const RADIUS = 22;
const MAX_STICKERS = 12;
const ZOOM_MAX = 4;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

type Rect = [number, number, number, number]; // fractions: x, y, w, h
const LAYOUTS: Record<string, { label: string; min: number; rects: (n: number) => Rect[] }> = {
  grid: { label: 'Grid', min: 2, rects: (n) => { const c = n <= 4 ? 2 : 3, r = Math.ceil(n / c); return Array.from({ length: n }, (_, i) => [(i % c) / c, Math.floor(i / c) / r, 1 / c, 1 / r] as Rect); } },
  strip: { label: 'Film strip', min: 2, rects: (n) => Array.from({ length: n }, (_, i) => [i / n, 0, 1 / n, 1] as Rect) },
  hero: { label: 'Hero + row', min: 3, rects: (n) => [[0, 0, 1, 0.6], ...Array.from({ length: n - 1 }, (_, i) => [i / (n - 1), 0.6, 1 / (n - 1), 0.4] as Rect)] },
};
const FRAMES: Record<string, { label: string; bg: string; gap: number }> = {
  snow: { label: 'Snow', bg: '#ffffff', gap: 14 }, night: { label: 'Night', bg: '#182B40', gap: 14 }, candy: { label: 'Candy', bg: '#fff1f1', gap: 20 }, holly: { label: 'Holly', bg: '#e9f7ef', gap: 20 },
};
const STICKERS = ['🎄', '⭐', '🎁', '❄️', '🎅', '🦌', '🔔', '🍪'];

type Cell = { z: number; px: number; py: number }; // zoom (1 = fit), pan position 0..1 (0.5 = centred)
type Sticker = { id: string; e: string; x: number; y: number; size: number }; // x,y = centre as fraction of canvas
type Box = { x: number; y: number; w: number; h: number };
type Sel = { kind: 'cell' | 'sticker'; id: string } | null;
const DEF_CELL: Cell = { z: 1, px: 0.5, py: 0.5 };

function load(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.crossOrigin = 'use-credentials'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

/** Source rectangle of image `im` shown in a box at zoom/pan. */
function srcRect(im: HTMLImageElement, b: Box, c: Cell) {
  const s = Math.max(b.w / im.width, b.h / im.height) * c.z; // canvas px per source px
  const sw = b.w / s, sh = b.h / s;
  return { s, sw, sh, sx: (im.width - sw) * c.px, sy: (im.height - sh) * c.py };
}

export default function CollageStudio() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const toast = useToast();
  const cv = useRef<HTMLCanvasElement>(null);
  const [picked, setPicked] = useState<Memory[]>([]);
  const [layout, setLayout] = useState('grid');
  const [frame, setFrame] = useState('snow');
  const [stickers, setStickers] = useState<Sticker[]>([]);
  const [cells, setCells] = useState<Record<string, Cell>>({});
  const [sel, setSel] = useState<Sel>(null);
  const [title, setTitle] = useState('Christmas ' + new Date().getFullYear());
  const [imgs, setImgs] = useState<Record<string, HTMLImageElement>>({});

  const mem = useQuery({ queryKey: ['memories', id, 'collage'], queryFn: () => api<{ items: Memory[] }>(`/circles/${id}/memories?limit=60`) });

  // Load picked images
  useEffect(() => {
    let live = true;
    picked.filter((m) => !imgs[m.id]).forEach((m) => load(m.url).then((i) => live && setImgs((p) => ({ ...p, [m.id]: i }))).catch(() => undefined));
    return () => { live = false; };
  }, [picked, imgs]);

  const ready = picked.length >= LAYOUTS[layout].min && picked.every((m) => imgs[m.id]);
  const cellOf = (mid: string) => cells[mid] ?? DEF_CELL;

  /** Pixel boxes of each picked photo, in canvas space. */
  const boxes = useCallback((): Box[] => {
    const f = FRAMES[frame];
    return LAYOUTS[layout].rects(picked.length).map(([x, y, w, h]) => ({ x: x * SIZE + f.gap, y: y * SIZE + f.gap, w: w * SIZE - f.gap * 2, h: h * SIZE - f.gap * 2 }));
  }, [layout, frame, picked.length]);

  // Draw. `ui` adds selection outlines (never included in exports).
  const draw = useCallback((ui: boolean) => {
    const c = cv.current; if (!c) return;
    const g = c.getContext('2d')!; const f = FRAMES[frame];
    g.fillStyle = f.bg; g.fillRect(0, 0, SIZE, SIZE);
    if (ready) {
      const bs = boxes();
      picked.forEach((m, i) => {
        const im = imgs[m.id], b = bs[i], r = srcRect(im, b, cells[m.id] ?? DEF_CELL);
        g.save(); g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, RADIUS); g.clip();
        g.drawImage(im, r.sx, r.sy, r.sw, r.sh, b.x, b.y, b.w, b.h); g.restore();
        if (ui && sel?.kind === 'cell' && sel.id === m.id) {
          g.save(); g.strokeStyle = '#C8283D'; g.lineWidth = 6; g.beginPath(); g.roundRect(b.x + 3, b.y + 3, b.w - 6, b.h - 6, RADIUS); g.stroke(); g.restore();
        }
      });
    } else {
      g.fillStyle = '#6b7b8c'; g.font = '600 36px Nunito, sans-serif'; g.textAlign = 'center';
      g.fillText(`Pick ${LAYOUTS[layout].min}–9 photos`, SIZE / 2, SIZE / 2);
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    stickers.forEach((s) => {
      g.font = `${s.size}px serif`; g.fillText(s.e, s.x * SIZE, s.y * SIZE);
      if (ui && sel?.kind === 'sticker' && sel.id === s.id) {
        g.save(); g.strokeStyle = '#C8283D'; g.lineWidth = 4; g.setLineDash([12, 8]); g.beginPath(); g.roundRect(s.x * SIZE - s.size * 0.6, s.y * SIZE - s.size * 0.6, s.size * 1.2, s.size * 1.2, 16); g.stroke(); g.restore();
      }
    });
    g.textBaseline = 'alphabetic';
    g.fillStyle = frame === 'night' ? '#F5D98B' : '#C8283D'; g.font = '700 52px Caveat, cursive'; g.textAlign = 'center';
    g.fillText(title, SIZE / 2, SIZE - 22);
  }, [picked, imgs, cells, layout, frame, stickers, title, sel, ready, boxes]);

  useEffect(() => { draw(true); }, [draw]);

  // Latest state for native (non-React) listeners
  const live = useRef({ picked, imgs, cells, stickers, ready, boxes, sel });
  live.current = { picked, imgs, cells, stickers, ready, boxes, sel };

  const toCanvas = (e: { clientX: number; clientY: number }) => {
    const r = cv.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE };
  };
  const hitSticker = (p: { x: number; y: number }) => {
    const ss = live.current.stickers;
    for (let i = ss.length - 1; i >= 0; i--) { const s = ss[i]; if (Math.hypot(p.x - s.x * SIZE, p.y - s.y * SIZE) <= s.size * 0.6) return s; }
    return null;
  };
  const hitCell = (p: { x: number; y: number }) => {
    const L = live.current; if (!L.ready) return null;
    const bs = L.boxes();
    for (let i = 0; i < bs.length; i++) { const b = bs[i]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return L.picked[i]; }
    return null;
  };

  const setCell = (mid: string, patch: Partial<Cell>) => setCells((p) => ({ ...p, [mid]: { ...(p[mid] ?? DEF_CELL), ...patch } }));
  const patchSticker = (sid: string, patch: Partial<Sticker>) => setStickers((p) => p.map((s) => (s.id === sid ? { ...s, ...patch } : s)));

  // Gestures: drag sticker, pan photo, pinch to zoom/resize
  const drag = useRef<{ kind: 'cell' | 'sticker'; id: string; last: { x: number; y: number }; dx: number; dy: number } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; start: number } | null>(null);

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    cv.current!.setPointerCapture(e.pointerId);
    const p = toCanvas(e); pointers.current.set(e.pointerId, p);
    if (pointers.current.size === 2 && sel) { // start pinch on current selection
      const [a, b] = [...pointers.current.values()];
      const start = sel.kind === 'cell' ? cellOf(sel.id).z : live.current.stickers.find((s) => s.id === sel.id)?.size ?? 90;
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, start }; drag.current = null; return;
    }
    const s = hitSticker(p);
    if (s) {
      setSel({ kind: 'sticker', id: s.id });
      setStickers((a) => [...a.filter((x) => x.id !== s.id), a.find((x) => x.id === s.id)!]); // bring to front
      drag.current = { kind: 'sticker', id: s.id, last: p, dx: p.x - s.x * SIZE, dy: p.y - s.y * SIZE };
      return;
    }
    const m = hitCell(p);
    if (m) { setSel({ kind: 'cell', id: m.id }); drag.current = { kind: 'cell', id: m.id, last: p, dx: 0, dy: 0 }; } else setSel(null);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = toCanvas(e);
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, p);
    if (pinch.current && pointers.current.size >= 2 && sel) {
      const [a, b] = [...pointers.current.values()]; const k = (Math.hypot(a.x - b.x, a.y - b.y) || 1) / pinch.current.d;
      if (sel.kind === 'cell') setCell(sel.id, { z: clamp(pinch.current.start * k, 1, ZOOM_MAX) });
      else patchSticker(sel.id, { size: clamp(pinch.current.start * k, 40, 320) });
      return;
    }
    const d = drag.current;
    if (!d || !pointers.current.has(e.pointerId)) { cv.current!.style.cursor = hitSticker(p) || hitCell(p) ? 'grab' : 'default'; return; }
    cv.current!.style.cursor = 'grabbing';
    if (d.kind === 'sticker') {
      patchSticker(d.id, { x: clamp((p.x - d.dx) / SIZE, 0.02, 0.98), y: clamp((p.y - d.dy) / SIZE, 0.02, 0.98) });
    } else {
      const L = live.current, i = L.picked.findIndex((m) => m.id === d.id); if (i < 0) return;
      const im = L.imgs[d.id], b = L.boxes()[i], c = L.cells[d.id] ?? DEF_CELL, r = srcRect(im, b, c);
      const mx = im.width - r.sw, my = im.height - r.sh; // pannable range in source px
      // dragging right reveals the image's left side: source moves opposite to the pointer
      setCell(d.id, { px: mx > 0.5 ? clamp(c.px - (p.x - d.last.x) / r.s / mx, 0, 1) : c.px, py: my > 0.5 ? clamp(c.py - (p.y - d.last.y) / r.s / my, 0, 1) : c.py });
      d.last = p;
    }
  };

  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) { drag.current = null; cv.current!.style.cursor = 'default'; }
  };

  // Wheel: zoom the photo under the pointer, or resize the sticker under it
  useEffect(() => {
    const c = cv.current!;
    const onWheel = (e: WheelEvent) => {
      const p = toCanvas(e); const k = Math.exp(-e.deltaY * 0.0015);
      const s = hitSticker(p);
      if (s) { e.preventDefault(); setSel({ kind: 'sticker', id: s.id }); patchSticker(s.id, { size: clamp(s.size * k, 40, 320) }); return; }
      const m = hitCell(p);
      if (m) { e.preventDefault(); setSel({ kind: 'cell', id: m.id }); setCells((a) => ({ ...a, [m.id]: { ...(a[m.id] ?? DEF_CELL), z: clamp((a[m.id] ?? DEF_CELL).z * k, 1, ZOOM_MAX) } })); }
    };
    c.addEventListener('wheel', onWheel, { passive: false });
    return () => c.removeEventListener('wheel', onWheel);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Delete / arrow keys on the selected sticker
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement; if (/INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
      if (sel?.kind === 'sticker' && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); setStickers((p) => p.filter((s) => s.id !== sel.id)); setSel(null); }
      if (e.key === 'Escape') setSel(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sel]);

  const toggle = (m: Memory) => {
    setPicked((p) => (p.some((x) => x.id === m.id) ? p.filter((x) => x.id !== m.id) : p.length < 9 ? [...p, m] : p));
    setSel((s) => (s?.kind === 'cell' && s.id === m.id ? null : s));
  };
  const addSticker = (e: string) => {
    if (stickers.length >= MAX_STICKERS) return;
    const n = stickers.length, sid = Math.random().toString(36).slice(2);
    setStickers((p) => [...p, { id: sid, e, x: 0.5 + ((n % 4) - 1.5) * 0.08, y: 0.5 + (Math.floor(n / 4) - 1) * 0.08, size: 110 }]);
    setSel({ kind: 'sticker', id: sid });
  };
  const ok = ready;

  const blob = () => new Promise<Blob>((res, rej) => {
    draw(false); // render without selection outlines
    cv.current!.toBlob((b) => { draw(true); b ? res(b) : rej(new Error('export failed')); }, 'image/png');
  });

  const save = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append('title', title.trim() || 'Collage'); fd.append('layout', layout);
      fd.append('stateJson', JSON.stringify({ memoryIds: picked.map((m) => m.id), layout, frame, cells, stickers }));
      fd.append('file', await blob(), 'collage.png');
      return api(`/circles/${id}/collages`, { form: fd });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['collages', id] }); toast('Collage saved to your gallery 🖼️', '🎄'); },
  });
  const download = async () => { const a = document.createElement('a'); a.href = URL.createObjectURL(await blob()); a.download = `${title || 'collage'}.png`; a.click(); URL.revokeObjectURL(a.href); };

  const selCell = sel?.kind === 'cell' ? cellOf(sel.id) : null;
  const selSticker = sel?.kind === 'sticker' ? stickers.find((s) => s.id === sel.id) : undefined;

  return (
    <>
      <Band eyebrow="Collage studio" title="Make a Christmas collage" actions={<Link to={`/app/circles/${id}/memories`} className="btn light no-underline">← Gallery</Link>}>
        Choose 2–9 photos, a layout and a frame, then save it to your circle.
      </Band>
      <Body>
        <div className="grid lg:grid-cols-[1fr_1fr] gap-8 items-start">
          <div>
            <canvas ref={cv} width={SIZE} height={SIZE} style={{ touchAction: 'none' }} className="w-full h-auto rounded-lg2 border-2 border-line bg-white select-none"
              role="img" aria-label="Collage preview. Drag photos to reposition, scroll to zoom, drag stickers to move them."
              onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
            <p className="help mt-2">Drag a photo to reposition it · scroll or pinch to zoom · drag stickers anywhere.</p>

            {(selCell || selSticker) && (
              <div className="mt-3 p-3 rounded-lg2 border-2 border-line flex flex-wrap items-center gap-3" role="group" aria-label={selCell ? 'Photo zoom' : 'Sticker controls'}>
                {selCell && sel && (<>
                  <label htmlFor="zm" className="label m-0">🔍 Zoom</label>
                  <button className="chip cursor-pointer" aria-label="Zoom out" onClick={() => setCell(sel.id, { z: clamp(selCell.z - 0.25, 1, ZOOM_MAX) })}>−</button>
                  <input id="zm" type="range" min={1} max={ZOOM_MAX} step={0.01} value={selCell.z} onChange={(e) => setCell(sel.id, { z: Number(e.target.value) })} className="flex-1 min-w-32" />
                  <button className="chip cursor-pointer" aria-label="Zoom in" onClick={() => setCell(sel.id, { z: clamp(selCell.z + 0.25, 1, ZOOM_MAX) })}>+</button>
                  <span className="text-muted text-sm w-12">{Math.round(selCell.z * 100)}%</span>
                  <button className="chip wait cursor-pointer" onClick={() => setCell(sel.id, DEF_CELL)}>Reset</button>
                </>)}
                {selSticker && (<>
                  <label htmlFor="ss" className="label m-0">{selSticker.e} Size</label>
                  <input id="ss" type="range" min={40} max={320} step={1} value={selSticker.size} onChange={(e) => patchSticker(selSticker.id, { size: Number(e.target.value) })} className="flex-1 min-w-32" />
                  <button className="chip wait cursor-pointer" onClick={() => { setStickers((p) => p.filter((s) => s.id !== selSticker.id)); setSel(null); }}>🗑 Remove</button>
                </>)}
              </div>
            )}

            <div className="flex flex-wrap gap-3 mt-4">
              <button className="btn" disabled={!ok || save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : '💾 Save to circle'}</button>
              <button className="btn light" disabled={!ok} onClick={download}>⬇️ Download PNG</button>
            </div>
            {save.isError && <p className="help err mt-2" role="alert">{errMsg(save.error)}</p>}
          </div>

          <div className="grid gap-5">
            <div className="field"><label htmlFor="ct">Title</label><input id="ct" className="input" value={title} maxLength={40} onChange={(e) => setTitle(e.target.value)} /></div>
            <div><p className="label">Layout</p><div className="flex flex-wrap gap-2">{Object.entries(LAYOUTS).map(([k, l]) => <button key={k} className={`chip cursor-pointer ${layout === k ? 'red' : ''}`} aria-pressed={layout === k} onClick={() => setLayout(k)}>{l.label}</button>)}</div></div>
            <div><p className="label">Frame</p><div className="flex flex-wrap gap-2">{Object.entries(FRAMES).map(([k, f]) => <button key={k} className={`chip cursor-pointer ${frame === k ? 'red' : ''}`} aria-pressed={frame === k} onClick={() => setFrame(k)}>{f.label}</button>)}</div></div>
            <div><p className="label">Stickers <span className="text-muted font-normal">(tap to add, then drag on the collage)</span></p><div className="flex flex-wrap gap-2">{STICKERS.map((s) => <button key={s} className="chip cursor-pointer text-lg" aria-label={`Add ${s}`} onClick={() => addSticker(s)}>{s}</button>)}{stickers.length > 0 && <button className="chip wait cursor-pointer" onClick={() => { setStickers([]); setSel((s) => (s?.kind === 'sticker' ? null : s)); }}>Clear</button>}</div></div>
            <div>
              <p className="label">Photos ({picked.length}/9)</p>
              {mem.isLoading ? <Loader /> : mem.isError ? <ErrorBox message={errMsg(mem.error)} onRetry={() => mem.refetch()} /> : !mem.data!.items.length ? (
                <p className="text-muted">No photos yet. <Link to={`/app/circles/${id}/memories`}>Upload some first</Link>.</p>
              ) : (
                <div className="grid grid-cols-4 gap-2 max-h-72 overflow-auto p-1">
                  {mem.data!.items.map((m) => { const on = picked.some((x) => x.id === m.id); return (
                    <button key={m.id} aria-pressed={on} aria-label={m.caption ?? 'Photo'} onClick={() => toggle(m)} className={`p-0 border-0 bg-transparent cursor-pointer rounded-md2 overflow-hidden ${on ? 'ring-4 ring-primary' : ''}`}>
                      <img src={m.url} alt="" className="w-full aspect-square object-cover" loading="lazy" />
                    </button>); })}
                </div>
              )}
            </div>
          </div>
        </div>
      </Body>
    </>
  );
}
