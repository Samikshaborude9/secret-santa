import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Body, Band } from '@/components/Layout';
import { api, errMsg } from '@/lib/api';
import { burst } from '@/lib/confetti';
import { jingle } from '@/lib/sound';
import { useToast } from '@/lib/toast';
import { Circle, CIRCLE_META, CircleType } from '@/lib/types';

const EMOJIS = ['🏢', '🧝', '🎉', '🏡', '🎄', '⛄', '🦌', '🎅'];

export default function CircleNew() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [type, setType] = useState<CircleType>('COMPANY');
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [emoji, setEmoji] = useState('');
  const create = useMutation({
    mutationFn: () => api<Circle>('/circles', { json: { name: name.trim(), type, description: desc.trim() || undefined, logoUrl: emoji || undefined } }),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: ['circles'] });
      burst(innerWidth / 2, innerHeight / 3); jingle(2);
      toast('Your Christmas village appears! 🏡', '✨');
      nav(`/app/circles/${c.id}`);
    },
  });
  const submit = (e: FormEvent) => { e.preventDefault(); if (name.trim().length >= 2) create.mutate(); };

  return (
    <>
      <Band eyebrow="Step 1" title="Build your Christmas village">Pick what kind of group this is. You can run many Secret Santas inside one circle, year after year.</Band>
      <Body>
        <form onSubmit={submit} className="max-w-3xl">
          <fieldset>
            <legend className="font-display text-xl font-semibold mb-3">What kind of circle?</legend>
            <div className="grid sm:grid-cols-2 gap-3" role="radiogroup">
              {(Object.keys(CIRCLE_META) as CircleType[]).map((t) => {
                const m = CIRCLE_META[t], on = type === t;
                return (
                  <button type="button" role="radio" aria-checked={on} key={t} onClick={() => setType(t)}
                    className={`text-left card !p-4 flex items-center gap-4 cursor-pointer transition ${on ? '!border-secondary ring-4 ring-secondary/15 ' + m.tint : ''}`}>
                    <span className={`w-14 h-14 rounded-md2 grid place-items-center text-3xl ${m.tint}`} aria-hidden="true">{m.emoji}</span>
                    <span><b className="font-display text-lg block">{m.label}</b><span className="text-muted text-sm">{m.blurb}</span></span>
                    {on && <span className="ml-auto chip">✓</span>}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="field mt-8">
            <label htmlFor="name">Name your circle</label>
            <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={type === 'COMPANY' ? 'ABC Technologies' : type === 'FAMILY' ? 'The Sharma Family' : 'Dev Team Elves'} maxLength={60} required minLength={2} />
          </div>
          <div className="field mt-5">
            <label htmlFor="desc">Short description <span className="text-muted font-medium">(optional)</span></label>
            <input id="desc" className="input" value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={300} placeholder="Our yearly office gift swap" />
          </div>
          <div className="mt-5">
            <span className="label">Pick an emblem <span className="text-muted font-medium">(optional)</span></span>
            <div className="flex flex-wrap gap-2">
              {EMOJIS.map((em) => (
                <button type="button" key={em} onClick={() => setEmoji(emoji === em ? '' : em)} aria-pressed={emoji === em} aria-label={`Emblem ${em}`}
                  className={`w-12 h-12 rounded-md2 text-2xl border-2 cursor-pointer bg-white ${emoji === em ? 'border-secondary ring-4 ring-secondary/15' : 'border-line'}`}>{em}</button>
              ))}
            </div>
          </div>

          {create.isError && <p className="help err mt-4" role="alert">{errMsg(create.error)}</p>}
          <button className="btn mt-8" disabled={create.isPending || name.trim().length < 2}>{create.isPending ? 'The elves are building…' : 'Create my village'}</button>
        </form>
      </Body>
    </>
  );
}
