import { FormEvent, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Body, Band } from '@/components/Layout';
import { api, errMsg } from '@/lib/api';
import { burst } from '@/lib/confetti';
import { jingle } from '@/lib/sound';
import { useToast } from '@/lib/toast';
import { Circle, EventView } from '@/lib/types';

const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

export default function EventNew() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const circle = useQuery({ queryKey: ['circle', id], queryFn: () => api<Circle>(`/circles/${id}`) });

  const week = new Date(Date.now() + 7 * 864e5); week.setHours(18, 0, 0, 0);
  const [title, setTitle] = useState('');
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [deadline, setDeadline] = useState(localInput(week));
  const [exchange, setExchange] = useState('');
  const [reveal, setReveal] = useState('');
  const [early, setEarly] = useState(false);
  const [openNow, setOpenNow] = useState(true);
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';

  const create = useMutation({
    mutationFn: async () => {
      const e = await api<EventView>(`/circles/${id}/events`, {
        json: {
          title: title.trim(), currency,
          budgetMin: min ? Number(min) : undefined, budgetMax: max ? Number(max) : undefined,
          joinDeadline: new Date(deadline).toISOString(),
          exchangeDate: exchange ? new Date(exchange).toISOString() : undefined,
          revealAt: reveal ? new Date(reveal).toISOString() : undefined,
          timezone: tz, allowEarlyReveal: early,
        },
      });
      if (openNow) await api(`/events/${e.id}/open`, { method: 'POST' });
      return e;
    },
    onSuccess: (e) => {
      qc.invalidateQueries({ queryKey: ['events', id] }); qc.invalidateQueries({ queryKey: ['my-events'] });
      burst(innerWidth / 2, innerHeight / 3); jingle(2);
      toast('Gift boxes are appearing! 🎁', '✨');
      nav(`/app/events/${e.id}`);
    },
  });
  const submit = (e: FormEvent) => { e.preventDefault(); create.mutate(); };

  return (
    <>
      <Band eyebrow={circle.data?.name} title="Prepare a celebration">Set the budget and dates. The reveal defaults to 25 December, midnight.</Band>
      <Body>
        <form onSubmit={submit} className="max-w-3xl grid gap-6">
          <div className="field"><label htmlFor="t">What shall we call it?</label><input id="t" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Office Secret Santa 2026" required minLength={2} maxLength={80} /></div>

          <fieldset className="card !p-5">
            <legend className="font-display text-lg font-semibold px-2">Gift budget <span className="text-muted font-medium text-sm">(optional)</span></legend>
            <div className="grid grid-cols-[1fr_1fr_110px] gap-3">
              <div className="field"><label htmlFor="mn">Minimum</label><input id="mn" className="input" inputMode="numeric" type="number" min={0} value={min} onChange={(e) => setMin(e.target.value)} placeholder="300" /></div>
              <div className="field"><label htmlFor="mx">Maximum</label><input id="mx" className="input" inputMode="numeric" type="number" min={0} value={max} onChange={(e) => setMax(e.target.value)} placeholder="500" /></div>
              <div className="field"><label htmlFor="cu">Currency</label><select id="cu" className="input" value={currency} onChange={(e) => setCurrency(e.target.value)}>{['INR', 'USD', 'EUR', 'GBP', 'AED'].map((c) => <option key={c}>{c}</option>)}</select></div>
            </div>
          </fieldset>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="field"><label htmlFor="d">Join by</label><input id="d" type="datetime-local" className="input" value={deadline} onChange={(e) => setDeadline(e.target.value)} required /></div>
            <div className="field"><label htmlFor="x">Gift exchange day <span className="text-muted font-medium">(optional)</span></label><input id="x" type="date" className="input" value={exchange} onChange={(e) => setExchange(e.target.value)} /></div>
          </div>

          <div className="card !bg-night !text-surface !border-night-raised !shadow-none flex items-center gap-4">
            <span className="text-4xl" aria-hidden="true">🎄</span>
            <div><p className="font-display text-lg font-semibold">The big reveal: 25 December, midnight</p><p className="text-[#c3cfdc] text-sm">Everyone finds out who their Secret Santa was. Time zone: {tz}.</p></div>
          </div>

          <details className="card !p-5">
            <summary className="font-display font-semibold cursor-pointer">Advanced</summary>
            <div className="field mt-4"><label htmlFor="r">Reveal at a different time</label><input id="r" type="datetime-local" className="input" value={reveal} onChange={(e) => setReveal(e.target.value)} /><p className="help">Leave empty for 25 December.</p></div>
            <label className="flex items-start gap-3 mt-4 cursor-pointer"><input type="checkbox" className="mt-1.5 w-5 h-5 accent-secondary" checked={early} onChange={(e) => setEarly(e.target.checked)} /><span><b>Allow the organiser to reveal early</b><br /><span className="text-muted text-sm">Off by default. Useful for testing.</span></span></label>
          </details>

          <label className="flex items-start gap-3 cursor-pointer"><input type="checkbox" className="mt-1.5 w-5 h-5 accent-secondary" checked={openNow} onChange={(e) => setOpenNow(e.target.checked)} /><span><b>Open it for joining right away</b></span></label>

          {create.isError && <p className="help err" role="alert">{errMsg(create.error)}</p>}
          <div><button className="btn" disabled={create.isPending || title.trim().length < 2}>{create.isPending ? 'The elves are wrapping…' : 'Create gift exchange'}</button></div>
        </form>
      </Body>
    </>
  );
}
