import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Body } from '@/components/Layout';
import { Avatar, ErrorBox, Loader, Santa } from '@/components/Svg';
import { api, errMsg } from '@/lib/api';
import { burstAt } from '@/lib/confetti';
import { animate, OUT, SPRING, wait } from '@/lib/motion';
import { jingle } from '@/lib/sound';
import { EventView, Recipient, Wish } from '@/lib/types';

interface Result { recipient: Recipient; wishlist: Wish[] }
const KIND: Record<string, string> = { GIFT_IDEA: '🎁 Gift idea', LIKE: '❤️ Likes', HOBBY: '🎨 Hobby', LINK: '🔗 Link', NOTE: '📝 Note' };

export default function Unwrap() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const box = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);

  const ev = useQuery({ queryKey: ['event', id], queryFn: () => api<EventView>(`/events/${id}`) });
  const already = ev.data?.me.opened;
  // If already unwrapped, the name can be fetched without a new unwrap action.
  const prior = useQuery({ queryKey: ['assignment', id], queryFn: () => api<Result>(`/events/${id}/my-assignment`), enabled: !!already && !shown });
  const unwrap = useMutation({ mutationFn: () => api<Result>(`/events/${id}/my-assignment/unwrap`, { method: 'POST' }) });

  const tap = async () => {
    if (busy || !box.current) return;
    setBusy(true);
    try {
      const wobble = animate(box.current, [{ transform: 'rotate(-6deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(0)' }], { duration: 500, easing: OUT });
      const [r] = await Promise.all([unwrap.mutateAsync(), wobble?.finished?.catch(() => undefined)]);
      burstAt(box.current, 160); jingle(3);
      await animate(box.current, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 350, easing: SPRING })?.finished?.catch(() => undefined);
      await wait(50);
      setShown(r);
      qc.invalidateQueries({ queryKey: ['event', id] }); qc.invalidateQueries({ queryKey: ['my-events'] });
    } catch { /* surfaced through unwrap.error */ } finally { setBusy(false); }
  };

  if (ev.isLoading) return <Body><Loader /></Body>;
  if (ev.isError || !ev.data) return <Body><ErrorBox message="We couldn't find this gift exchange." onRetry={() => ev.refetch()} /></Body>;
  const e = ev.data;
  const result = shown ?? prior.data ?? null;

  return (
    <Body className="text-center">
      <Link to={`/app/events/${id}`} className="text-sm font-bold no-underline">← Back to {e.title}</Link>

      {!e.me.matched ? (
        <div className="card max-w-lg mx-auto mt-8"><p>The draw hasn't happened yet, or you aren't part of it.</p></div>
      ) : result ? (
        <div className="max-w-xl mx-auto mt-8 pop-in">
          <p className="eyebrow">Your person this year</p>
          <div className="card pillow mt-4 !p-8">
            <Avatar name={result.recipient.name} url={result.recipient.avatarUrl} className="w-24 h-24 mx-auto text-3xl" />
            <h1 className="text-4xl mt-4">{result.recipient.name}</h1>
            <p className="text-muted mt-1">Budget {e.budgetMin || e.budgetMax ? `${e.currency} ${e.budgetMin ?? 0}–${e.budgetMax ?? '∞'}` : 'is up to you'} · keep it a secret until the reveal 🤫</p>
          </div>
          <section className="card mt-6 text-left" aria-labelledby="dear">
            <h2 id="dear" className="text-2xl font-semibold mb-3">Their letter to Santa</h2>
            {result.wishlist.length ? (
              <ul className="grid gap-3 list-none p-0 m-0">
                {result.wishlist.map((w) => (
                  <li key={w.id} className="p-3 rounded-md2 bg-surface border-2 border-line">
                    <span className="chip blue">{KIND[w.kind]}</span>
                    <p className="mt-2 font-bold">{w.text}</p>
                    {w.url && <a href={w.url} target="_blank" rel="noopener noreferrer" className="text-sm break-all">{w.url}</a>}
                  </li>
                ))}
              </ul>
            ) : <p className="text-muted">They haven't written a letter yet. Think of something thoughtful! 🎁</p>}
          </section>
        </div>
      ) : (
        <div className="max-w-md mx-auto mt-8">
          <Santa className="w-24 mx-auto" wave />
          <h1 className="text-4xl mt-4">{e.title}</h1>
          <p className="text-muted mt-2">Santa has a gift tag for you. Only you can see it.</p>
          <button ref={box} onClick={tap} disabled={busy} aria-label="Unwrap your gift tag" className="mt-8 text-[110px] leading-none bg-transparent border-0 cursor-pointer float-slow">🎁</button>
          <p className="font-bold mt-2">{busy ? 'Unwrapping…' : 'Tap the gift to unwrap'}</p>
          {(unwrap.isError || prior.isError) && <p className="help err mt-3" role="alert">{errMsg(unwrap.error ?? prior.error)}</p>}
        </div>
      )}
    </Body>
  );
}
