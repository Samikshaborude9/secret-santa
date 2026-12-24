import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Band, Body } from '@/components/Layout';
import { Empty, ErrorBox, Loader } from '@/components/Svg';
import { api, errMsg } from '@/lib/api';
import { jingle } from '@/lib/sound';
import { useToast } from '@/lib/toast';
import { Wish, WishKind } from '@/lib/types';

const KINDS: { v: WishKind; label: string; hint: string }[] = [
  { v: 'GIFT_IDEA', label: '🎁 Gift idea', hint: 'A cosy scarf in blue' },
  { v: 'LIKE', label: '❤️ I like', hint: 'Dark chocolate, plants, jazz' },
  { v: 'HOBBY', label: '🎨 Hobby', hint: 'I paint on weekends' },
  { v: 'LINK', label: '🔗 Link', hint: 'Something I saw online' },
  { v: 'NOTE', label: '📝 Note', hint: "I'm allergic to nuts" },
];

export default function Wishlist() {
  const qc = useQueryClient();
  const toast = useToast();
  const [kind, setKind] = useState<WishKind>('GIFT_IDEA');
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const q = useQuery({ queryKey: ['wishlist'], queryFn: () => api<Wish[]>('/me/wishlist') });

  const add = useMutation({
    mutationFn: () => api('/me/wishlist', { json: { kind, text: text.trim(), url: url.trim() || undefined } }),
    onSuccess: () => { setText(''); setUrl(''); qc.invalidateQueries({ queryKey: ['wishlist'] }); jingle(1); toast('Added to your letter ✉️', '🎅'); },
  });
  const del = useMutation({ mutationFn: (id: string) => api(`/me/wishlist/${id}`, { method: 'DELETE' }), onSuccess: () => qc.invalidateQueries({ queryKey: ['wishlist'] }) });
  const submit = (e: FormEvent) => { e.preventDefault(); add.mutate(); };
  const cur = KINDS.find((k) => k.v === kind)!;

  return (
    <>
      <Band eyebrow="Dear Santa" title="Your letter to Santa">Your Secret Santa will see this list, and nobody else will. They'll never know it's you who wrote what.</Band>
      <Body>
        <div className="grid lg:grid-cols-[1fr_1.2fr] gap-8 items-start">
          <form onSubmit={submit} className="card grid gap-4" aria-label="Add a wish">
            <h2 className="text-2xl font-semibold">Add to the letter</h2>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Kind of wish">
              {KINDS.map((k) => <button type="button" key={k.v} role="radio" aria-checked={kind === k.v} className={`chip cursor-pointer ${kind === k.v ? 'red' : ''}`} onClick={() => setKind(k.v)}>{k.label}</button>)}
            </div>
            <div className="field"><label htmlFor="w">What would make you smile?</label><input id="w" className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={cur.hint} maxLength={200} required /></div>
            <div className="field"><label htmlFor="u">Link <span className="text-muted font-medium">(optional)</span></label><input id="u" className="input" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" /></div>
            {add.isError && <p className="help err" role="alert">{errMsg(add.error)}</p>}
            <div><button className="btn" disabled={add.isPending || !text.trim()}>Add to my letter</button></div>
          </form>

          <section aria-labelledby="letter" className="card !bg-[#fffaf0] !border-accent">
            <h2 id="letter" className="font-hand text-4xl">Dear Santa,</h2>
            {q.isLoading ? <Loader /> : q.isError ? <ErrorBox message="We couldn't load your letter." onRetry={() => q.refetch()} /> : !q.data!.length ? (
              <Empty title="The page is blank">Add a wish and it will appear here.</Empty>
            ) : (
              <ul className="grid gap-3 list-none p-0 mt-4">
                {q.data!.map((w) => (
                  <li key={w.id} className="flex items-start gap-3 font-hand text-2xl">
                    <span aria-hidden="true">{KINDS.find((k) => k.v === w.kind)?.label.split(' ')[0]}</span>
                    <span className="flex-1 min-w-0 break-words">{w.text}{w.url && <> <a href={w.url} target="_blank" rel="noopener noreferrer" className="font-sans text-sm">link</a></>}</span>
                    <button className="w-8 h-8 rounded-full border-2 border-line bg-surface cursor-pointer font-sans text-sm" aria-label={`Remove ${w.text}`} onClick={() => del.mutate(w.id)}>✕</button>
                  </li>
                ))}
              </ul>
            )}
            <p className="font-hand text-3xl mt-6 text-right">With love ❤️</p>
          </section>
        </div>
      </Body>
    </>
  );
}
