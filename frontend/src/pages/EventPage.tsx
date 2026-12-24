import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Band, Body } from '@/components/Layout';
import { Avatar, ErrorBox, Loader } from '@/components/Svg';
import { CountdownText } from '@/components/Countdown';
import { Modal } from '@/components/Modal';
import { EventChip } from '@/components/Cards';
import { api, errMsg } from '@/lib/api';
import { budgetText, fmtDate, fmtDateTime } from '@/lib/format';
import { burst } from '@/lib/confetti';
import { jingle } from '@/lib/sound';
import { useToast } from '@/lib/toast';
import { useMe } from '@/lib/hooks';
import { EventView, Participant } from '@/lib/types';

export default function EventPage() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const myId = useMe().data?.id;
  const [confirmMatch, setConfirmMatch] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const ev = useQuery({ queryKey: ['event', id], queryFn: () => api<EventView>(`/events/${id}`) });
  const people = useQuery({ queryKey: ['participants', id], queryFn: () => api<Participant[]>(`/events/${id}/participants`) });
  const e = ev.data;
  const matched = e?.status === 'MATCHED' || e?.status === 'REVEALED';
  const revealPassed = !!e && new Date(e.revealAt) <= new Date();
  const canGuess = !!e && e.status === 'MATCHED' && e.me.matched && !revealPassed;

  const guess = useQuery({ queryKey: ['guess', id], queryFn: () => api<{ guessedParticipantId: string | null }>(`/events/${id}/my-guess`), enabled: canGuess });
  const note = useQuery({ queryKey: ['note', id], queryFn: () => api<{ body: string | null }>(`/events/${id}/my-gift-note`), enabled: canGuess });
  const [draft, setDraft] = useState('');
  useEffect(() => { if (note.data?.body != null) setDraft(note.data.body); }, [note.data?.body]);

  const refresh = () => { qc.invalidateQueries({ queryKey: ['event', id] }); qc.invalidateQueries({ queryKey: ['participants', id] }); qc.invalidateQueries({ queryKey: ['my-events'] }); };

  const join = useMutation({ mutationFn: () => api(`/events/${id}/join`, { method: 'POST' }), onSuccess: () => { refresh(); burst(innerWidth / 2, innerHeight / 3); jingle(2); toast("You're in! 🎅", '🎁'); } });
  const leave = useMutation({ mutationFn: () => api(`/events/${id}/leave`, { method: 'POST' }), onSuccess: refresh });
  const open = useMutation({ mutationFn: () => api(`/events/${id}/open`, { method: 'POST' }), onSuccess: () => { refresh(); toast('Invitations sent!', '✉️'); } });
  const match = useMutation({
    mutationFn: async () => { const [r] = await Promise.all([api<{ matchedCount: number }>(`/events/${id}/match`, { method: 'POST' }), new Promise((r) => setTimeout(r, 1600))]); return r; },
    onSuccess: (r) => { setConfirmMatch(false); refresh(); burst(innerWidth / 2, innerHeight / 3, 200); jingle(3); toast(`${r.matchedCount} gifts matched. Nobody can see the pairs, not even you.`, '🤫'); },
  });
  const rematch = useMutation({ mutationFn: () => api(`/events/${id}/rematch`, { method: 'POST' }), onSuccess: () => { refresh(); toast('Drawn again.', '🔁'); } });
  const revealNow = useMutation({ mutationFn: () => api(`/events/${id}/admin/reveal-now`, { method: 'POST' }), onSuccess: () => { refresh(); toast('The reveal is open.', '🎄'); } });
  const del = useMutation({ mutationFn: () => api(`/events/${id}`, { method: 'DELETE' }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-events'] }); nav(`/app/circles/${e!.circleId}`); } });
  const setGuess = useMutation({ mutationFn: (pid: string) => api(`/events/${id}/my-guess`, { method: 'PUT', json: { guessedParticipantId: pid } }), onSuccess: () => { guess.refetch(); toast('Guess locked in. Shh! 🤫', '🔮'); } });
  const saveNote = useMutation({ mutationFn: () => api(`/events/${id}/my-gift-note`, { method: 'PUT', json: { body: draft.trim() } }), onSuccess: () => { note.refetch(); toast('Your anonymous note is tucked in the gift.', '💌'); } });

  if (ev.isLoading) return <Body><Loader /></Body>;
  if (ev.isError || !e) return <Body><ErrorBox message="We couldn't find this gift exchange." onRetry={() => ev.refetch()} /></Body>;

  const list = people.data ?? [];
  const joinClosed = new Date(e.joinDeadline) < new Date();
  const err = [join, leave, open, match, rematch, revealNow, del, setGuess, saveNote].find((m) => m.isError)?.error;

  return (
    <>
      <Band eyebrow={e.circleName} title={e.title} actions={<EventChip e={e} />}>
        {budgetText(e.budgetMin, e.budgetMax, e.currency)} · reveal {fmtDateTime(e.revealAt, e.timezone)}
      </Band>
      <Body>
        {err != null && <p className="help err mb-4" role="alert">{errMsg(err)}</p>}

        <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6 items-start">
          <div className="grid gap-6">
            {/* Participant view */}
            <section className="card" aria-labelledby="mine">
              <h2 id="mine" className="text-2xl font-semibold mb-3">Your part</h2>
              {e.status === 'DRAFT' && <p className="text-muted">This exchange is still a draft. {e.isAdmin ? 'Open it when you are ready.' : 'The organiser will open it soon.'}</p>}

              {e.status === 'OPEN' && !e.me.joined && (
                <>
                  <p>Join before <b>{fmtDate(e.joinDeadline)}</b>. {!joinClosed && <span className="text-muted">(<CountdownText target={e.joinDeadline} /> left)</span>}</p>
                  <button className="btn mt-4" disabled={join.isPending || joinClosed} onClick={() => join.mutate()}>{join.isPending ? 'Adding you…' : "🎁 I'm in!"}</button>
                </>
              )}
              {e.status === 'OPEN' && e.me.joined && (
                <>
                  <p>✓ You're in! The draw happens once the organiser starts it. Meanwhile, tell your Santa what you like.</p>
                  <div className="flex flex-wrap gap-3 mt-4">
                    <Link to="/app/wishlist" className="btn light no-underline">✍️ Write to Santa</Link>
                    <button className="btn light" disabled={leave.isPending} onClick={() => leave.mutate()}>Leave</button>
                  </div>
                </>
              )}

              {matched && !e.me.joined && <p className="text-muted">The draw is done. You were not part of this one.</p>}
              {matched && e.me.joined && !e.me.matched && <p className="text-muted">The draw is done, but we couldn't find a match for you. Please talk to the organiser.</p>}
              {matched && e.me.matched && !revealPassed && (
                <>
                  <p>{e.me.opened ? '🤫 You know who you are gifting. Keep it secret until the reveal.' : '🎁 Your gift tag is ready. Tap to see who you are gifting.'}</p>
                  <div className="flex flex-wrap gap-3 mt-4">
                    <Link to={`/app/events/${id}/unwrap`} className="btn no-underline">{e.me.opened ? '👀 See my person again' : '🎅 Unwrap'}</Link>
                    <Link to="/app/wishlist" className="btn light no-underline">✍️ My letter to Santa</Link>
                  </div>
                </>
              )}
              {matched && e.me.matched && revealPassed && (
                <>
                  <p>🎄 The reveal is ready. Find out who your Secret Santa was!</p>
                  <Link to={`/app/events/${id}/reveal`} className="btn mt-4 no-underline">Reveal my Santa</Link>
                </>
              )}
            </section>

            {/* Guess + note */}
            {canGuess && (
              <section className="card" aria-labelledby="game">
                <h2 id="game" className="text-2xl font-semibold">Who is your Santa? 🔮</h2>
                <p className="text-muted mb-4">Take a guess. On 25 December we'll tell you if you were right. Only you can see it.</p>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Guess your Santa">
                  {list.filter((p) => p.userId !== myId).map((p) => (
                    <button key={p.participantId} role="radio" aria-checked={guess.data?.guessedParticipantId === p.participantId}
                      className={`chip cursor-pointer ${guess.data?.guessedParticipantId === p.participantId ? 'red' : ''}`}
                      onClick={() => setGuess.mutate(p.participantId)} disabled={setGuess.isPending}>{p.name}</button>
                  ))}
                </div>
                <div className="field mt-6">
                  <label htmlFor="note">Leave an anonymous note for your person <span className="text-muted font-medium">(shown at the reveal)</span></label>
                  <textarea id="note" className="input" rows={3} maxLength={400} value={draft} onChange={(ev2) => setDraft(ev2.target.value)} placeholder="Hope this made you smile!" />
                  <button className="btn light sm mt-3" disabled={saveNote.isPending || !draft.trim()} onClick={() => saveNote.mutate()}>Save note</button>
                </div>
              </section>
            )}

            {/* Organiser */}
            {e.isAdmin && (
              <section className="card" aria-labelledby="org">
                <h2 id="org" className="text-2xl font-semibold mb-1">Organiser</h2>
                <p className="text-muted mb-4">Pairs are never shown to anyone, including you.</p>
                <div className="flex flex-wrap gap-3">
                  {e.status === 'DRAFT' && <button className="btn" disabled={open.isPending} onClick={() => open.mutate()}>Open for joining</button>}
                  {e.status === 'OPEN' && <button className="btn" disabled={e.counts.confirmed < 3} onClick={() => setConfirmMatch(true)}>🎲 Match everyone</button>}
                  {e.status === 'MATCHED' && <button className="btn light" disabled={rematch.isPending} onClick={() => rematch.mutate()}>🔁 Draw again</button>}
                  {e.status === 'MATCHED' && e.allowEarlyReveal && <button className="btn light" disabled={revealNow.isPending} onClick={() => revealNow.mutate()}>🎄 Reveal now</button>}
                  {e.status !== 'MATCHED' && e.status !== 'REVEALED' && <button className="btn light" onClick={() => setConfirmDelete(true)}>Delete</button>}
                </div>
                {e.status === 'OPEN' && e.counts.confirmed < 3 && <p className="help mt-3">You need at least 3 people to draw names.</p>}
                {e.status === 'MATCHED' && <p className="help mt-3">Drawing again is only possible until someone unwraps.</p>}
              </section>
            )}
          </div>

          {/* Participants */}
          <aside className="card" aria-labelledby="who">
            <h2 id="who" className="text-2xl font-semibold mb-3">Who's in <span className="text-muted text-lg">({list.length})</span></h2>
            {people.isLoading ? <Loader /> : !list.length ? <p className="text-muted">Nobody yet. Be the first!</p> : (
              <ul className="grid gap-2 list-none p-0 m-0">
                {list.map((p, i) => (
                  <li key={p.participantId} className="flex items-center gap-3">
                    <Avatar name={p.name} url={p.avatarUrl} tone={i} className="w-9 h-9" />
                    <span className="font-bold flex-1 truncate">{p.name}</span>
                    {e.isAdmin && matched && <span className="chip blue">{p.opened ? 'unwrapped' : 'waiting'}</span>}
                  </li>
                ))}
              </ul>
            )}
            {e.exchangeDate && <p className="text-sm text-muted mt-4">Gift exchange day: <b>{fmtDate(e.exchangeDate)}</b></p>}
          </aside>
        </div>
      </Body>

      {confirmMatch && (
        <Modal title="Ready to match everyone?" onClose={() => !match.isPending && setConfirmMatch(false)}>
          <p>{e.counts.confirmed} people will each get one person to gift. <b>You won't see the pairs</b> and neither will anyone else.</p>
          {match.isPending && <p className="mt-4 font-bold" role="status">🧝 The elves are shuffling the names…</p>}
          <div className="flex gap-3 mt-5">
            <button className="btn" disabled={match.isPending} onClick={() => match.mutate()}>Yes, match</button>
            <button className="btn light" disabled={match.isPending} onClick={() => setConfirmMatch(false)}>Not yet</button>
          </div>
        </Modal>
      )}
      {confirmDelete && (
        <Modal title="Delete this gift exchange?" onClose={() => setConfirmDelete(false)}>
          <p>This removes the exchange for everyone. It can't be undone.</p>
          <div className="flex gap-3 mt-5"><button className="btn" disabled={del.isPending} onClick={() => del.mutate()}>Delete</button><button className="btn light" onClick={() => setConfirmDelete(false)}>Keep it</button></div>
        </Modal>
      )}
    </>
  );
}
