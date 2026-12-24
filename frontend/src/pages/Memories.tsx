import { ChangeEvent, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Band, Body } from '@/components/Layout';
import { Modal } from '@/components/Modal';
import { Empty, ErrorBox, Loader } from '@/components/Svg';
import { api, errMsg } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { Circle, Collage, Memory, MemoryKind } from '@/lib/types';

interface Page { items: Memory[]; nextCursor: string | null; years: number[] }
const KINDS: { v: MemoryKind | ''; label: string }[] = [
  { v: '', label: 'All' }, { v: 'PHOTO', label: '📸 Photos' }, { v: 'GIFT_RECEIVED', label: '🎁 Gifts received' },
  { v: 'GIFT_GIVEN', label: '🎀 Gifts given' }, { v: 'DECOR', label: '🎄 Decor' }, { v: 'TEAM', label: '🧝 Team' },
];

/** Read the natural size so the masonry layout does not jump. */
const dims = (f: File) => new Promise<{ width?: number; height?: number }>((res) => {
  const url = URL.createObjectURL(f); const img = new Image();
  img.onload = () => { res({ width: img.naturalWidth, height: img.naturalHeight }); URL.revokeObjectURL(url); };
  img.onerror = () => { res({}); URL.revokeObjectURL(url); };
  img.src = url;
});

export default function Memories() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [year, setYear] = useState('');
  const [kind, setKind] = useState<MemoryKind | ''>('');
  const [uploadKind, setUploadKind] = useState<MemoryKind>('PHOTO');
  const [view, setView] = useState<Memory | null>(null);

  const circle = useQuery({ queryKey: ['circle', id], queryFn: () => api<Circle>(`/circles/${id}`) });
  const collages = useQuery({ queryKey: ['collages', id], queryFn: () => api<Collage[]>(`/circles/${id}/collages`) });
  const list = useInfiniteQuery({
    queryKey: ['memories', id, year, kind],
    initialPageParam: '' as string,
    queryFn: ({ pageParam }) => {
      const p = new URLSearchParams({ limit: '30' });
      if (year) p.set('year', year); if (kind) p.set('kind', kind); if (pageParam) p.set('cursor', pageParam);
      return api<Page>(`/circles/${id}/memories?${p}`);
    },
    getNextPageParam: (l) => l.nextCursor ?? undefined,
  });

  const upload = useMutation({
    mutationFn: async (files: File[]) => {
      for (const f of files) {
        const fd = new FormData(); const d = await dims(f);
        fd.append('kind', uploadKind); if (d.width) fd.append('width', String(d.width)); if (d.height) fd.append('height', String(d.height));
        fd.append('file', f);
        await api(`/circles/${id}/memories`, { form: fd });
      }
      return files.length;
    },
    onSuccess: (n) => { qc.invalidateQueries({ queryKey: ['memories', id] }); toast(`${n} memor${n > 1 ? 'ies' : 'y'} tucked into the album 📸`, '🎄'); },
  });
  const del = useMutation({ mutationFn: (m: Memory) => api(`/memories/${m.id}`, { method: 'DELETE' }), onSuccess: () => { setView(null); qc.invalidateQueries({ queryKey: ['memories', id] }); } });

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = '';
    if (files.length) upload.mutate(files);
  };

  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const years = list.data?.pages[0]?.years ?? [];

  return (
    <>
      <Band eyebrow={circle.data?.name} title="Christmas memories" actions={<Link to={`/app/circles/${id}/collage`} className="btn light no-underline">🖼️ Collage studio</Link>}>
        Photos from every year, kept safe for your circle.
      </Band>
      <Body>
        <div className="card flex flex-wrap items-end gap-4 mb-6">
          <div className="field"><label htmlFor="uk">Add photos as</label>
            <select id="uk" className="input" value={uploadKind} onChange={(e) => setUploadKind(e.target.value as MemoryKind)}>{KINDS.filter((k) => k.v).map((k) => <option key={k.v} value={k.v}>{k.label}</option>)}</select>
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={pick} aria-label="Choose photos" />
          <button className="btn" disabled={upload.isPending} onClick={() => fileRef.current?.click()}>{upload.isPending ? 'Uploading…' : '📸 Upload photos'}</button>
          {upload.isError && <p className="help err" role="alert">{errMsg(upload.error)}</p>}
        </div>

        <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Filters">
          {KINDS.map((k) => <button key={k.v} className={`chip cursor-pointer ${kind === k.v ? 'red' : ''}`} aria-pressed={kind === k.v} onClick={() => setKind(k.v)}>{k.label}</button>)}
          {years.length > 0 && <select className="input !w-auto !min-h-0 !py-1.5" aria-label="Year" value={year} onChange={(e) => setYear(e.target.value)}><option value="">Every year</option>{years.map((y) => <option key={y}>{y}</option>)}</select>}
        </div>

        {list.isLoading ? <Loader /> : list.isError ? <ErrorBox message={errMsg(list.error)} onRetry={() => list.refetch()} /> : !items.length ? (
          <div className="card text-center"><Empty title="The first memory is waiting">Upload a photo of the tree, a gift, or the whole gang.</Empty></div>
        ) : (
          <div className="columns-2 md:columns-3 lg:columns-4 gap-4">
            {items.map((m) => (
              <button key={m.id} className="block w-full mb-4 p-0 border-0 bg-transparent cursor-pointer break-inside-avoid text-left" onClick={() => setView(m)} aria-label={m.caption ?? `Photo by ${m.uploaderName}`}>
                <img src={m.url} alt={m.caption ?? `Memory from ${m.year}`} loading="lazy" width={m.width ?? undefined} height={m.height ?? undefined} className="w-full h-auto rounded-md2 border-2 border-line bg-surface" />
              </button>
            ))}
          </div>
        )}
        {list.hasNextPage && <div className="text-center mt-6"><button className="btn light" disabled={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>Load more</button></div>}

        {!!collages.data?.length && (
          <section className="mt-12" aria-labelledby="col">
            <h2 id="col" className="text-2xl font-semibold mb-4">Collages</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{collages.data.map((c) => <a key={c.id} href={c.url} target="_blank" rel="noopener noreferrer"><img src={c.url} alt={c.title} loading="lazy" className="w-full rounded-md2 border-2 border-line" /></a>)}</div>
          </section>
        )}
      </Body>

      {view && (
        <Modal title={view.caption ?? `From ${view.year}`} onClose={() => setView(null)}>
          <img src={view.url} alt={view.caption ?? 'Memory'} className="w-full rounded-md2" />
          <p className="text-muted text-sm mt-3">Shared by {view.uploaderName} · {view.year}</p>
          {view.canDelete && <button className="btn light sm mt-4" disabled={del.isPending} onClick={() => { if (confirm('Remove this photo?')) del.mutate(view); }}>Remove</button>}
        </Modal>
      )}
    </>
  );
}
