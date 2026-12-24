import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Body } from '@/components/Layout';
import { CountdownTiles } from '@/components/Countdown';
import { Avatar, ErrorBox, Loader } from '@/components/Svg';
import { api, ApiError, errMsg } from '@/lib/api';
import { burst } from '@/lib/confetti';
import { jingle } from '@/lib/sound';
import { useToast } from '@/lib/toast';
import { fmtDateTime } from '@/lib/format';
import { EventView, Reveal as RevealData } from '@/lib/types';

export default function Reveal() {
  const { id = '' } = useParams();
  const toast = useToast();
  const [flipped, setFlipped] = useState(false);
  const [thanks, setThanks] = useState('');
  const ev = useQuery({ queryKey: ['event', id], queryFn: () => api<EventView>(`/events/${id}`) });
  const q = useQuery({
    queryKey: ['reveal', id], queryFn: () => api<RevealData>(`/events/${id}/reveal`),
    retry: false, refetchInterval: (query) => (query.state.error instanceof ApiError && query.state.error.code === 'REVEAL_LOCKED' ? 15000 : false),
  });
  const thank = useMutation({
    mutationFn: () => api(`/events/${id}/reveal/thank`, { method: 'POST', json: { message: thanks.trim() || undefined } }),
    onSuccess: () => { toast('Your thank-you is on its way 💌', '🎅'); setThanks(''); },
  });

  const locked = q.error instanceof ApiError && q.error.code === 'REVEAL_LOCKED';
  const flip = () => { setFlipped(true); burst(innerWidth / 2, innerHeight / 2.5, 220); jingle(3); };

  return (
    <Body className="text-center">
      <Link to={`/app/events/${id}`} className="text-sm font-bold no-underline">← Back to {ev.data?.title ?? 'the exchange'}</Link>

      {q.isLoading ? <Loader label="Checking Santa's list…" /> : locked ? (
        <div className="max-w-xl mx-auto mt-8">
          <div className="text-6xl" aria-hidden="true">🔒</div>
          <h1 className="text-4xl mt-3">Not yet, little elf</h1>
          <p className="text-muted mt-2">Your Secret Santa opens {fmtDateTime((q.error as ApiError).data?.revealAt ?? ev.data?.revealAt ?? '', ev.data?.timezone)}.</p>
          <div className="mt-6 flex justify-center"><CountdownTiles target={(q.error as ApiError).data?.revealAt ?? ev.data?.revealAt ?? new Date()} /></div>
        </div>
      ) : q.isError ? (
        <div className="max-w-xl mx-auto mt-8"><ErrorBox message={errMsg(q.error)} onRetry={() => q.refetch()} /></div>
      ) : q.data && !flipped ? (
        <div className="max-w-md mx-auto mt-8">
          <p className="eyebrow">It's Christmas! 🎄</p>
          <h1 className="text-4xl mt-2">Someone has been thinking of you</h1>
          <button onClick={flip} className="mt-8 text-[120px] leading-none bg-transparent border-0 cursor-pointer float-slow" aria-label="Reveal your Secret Santa">🎁</button>
          <p className="font-bold">Tap to reveal your Secret Santa</p>
        </div>
      ) : q.data ? (
        <div className="max-w-xl mx-auto mt-8 pop-in">
          <p className="eyebrow">Your Secret Santa was</p>
          <div className="card pillow mt-4 !p-8">
            <Avatar name={q.data.giver.name} url={q.data.giver.avatarUrl} className="w-28 h-28 mx-auto text-4xl" />
            <h1 className="text-5xl mt-4">{q.data.giver.name}</h1>
            {q.data.guess && (
              <p className="mt-4 chip" role="status">{q.data.guess.correct ? `🎉 You guessed it! (${q.data.guess.guessedName})` : `You guessed ${q.data.guess.guessedName}. So close!`}</p>
            )}
          </div>
          {q.data.note && (
            <blockquote className="card mt-6 text-left !bg-blush font-hand text-2xl">
              “{q.data.note}”<footer className="text-sm font-sans text-muted mt-2">A note from your Santa</footer>
            </blockquote>
          )}
          <section className="card mt-6 text-left" aria-labelledby="ty">
            <h2 id="ty" className="text-2xl font-semibold">Say thank you 💌</h2>
            <div className="field mt-3"><label htmlFor="msg" className="sr-only">Message</label><textarea id="msg" className="input" rows={2} maxLength={300} value={thanks} onChange={(x) => setThanks(x.target.value)} placeholder="Loved it! (optional message)" /></div>
            <div className="flex flex-wrap gap-3 mt-3">
              <button className="btn" disabled={thank.isPending || thank.isSuccess} onClick={() => thank.mutate()}>{thank.isSuccess ? 'Sent ✓' : 'Send thanks'}</button>
              {ev.data && <Link to={`/app/circles/${ev.data.circleId}/memories`} className="btn light no-underline">📸 Add to memories</Link>}
            </div>
            {thank.isError && <p className="help err mt-2" role="alert">{errMsg(thank.error)}</p>}
          </section>
        </div>
      ) : null}
    </Body>
  );
}
