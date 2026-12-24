import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Band, Body } from '@/components/Layout';
import { Avatar, Loader } from '@/components/Svg';
import { api, errMsg } from '@/lib/api';
import { useMe } from '@/lib/hooks';
import { useToast } from '@/lib/toast';
import { Me } from '@/lib/types';

export default function Profile() {
  const me = useMe();
  const qc = useQueryClient();
  const nav = useNavigate();
  const toast = useToast();
  const [name, setName] = useState('');
  useEffect(() => { if (me.data) setName(me.data.name); }, [me.data]);

  const save = useMutation({
    mutationFn: (p: Pick<Me, 'name'>) => api<Me>('/me', { method: 'PATCH', json: p }),
    onSuccess: (u) => { qc.setQueryData(['me'], u); toast('Saved ✓', '🎅'); },
  });
  const out = useMutation({ mutationFn: () => api('/auth/logout', { method: 'POST' }), onSettled: () => { qc.clear(); nav('/login'); } });
  const submit = (e: FormEvent) => { e.preventDefault(); save.mutate({ name: name.trim() }); };

  if (!me.data) return <Body><Loader /></Body>;
  const u = me.data;
  return (
    <>
      <Band eyebrow="Profile" title="Your corner of the village" />
      <Body>
        <div className="max-w-xl grid gap-6">
          <div className="card flex items-center gap-4">
            <Avatar name={u.name} url={u.avatarUrl} className="w-16 h-16 text-xl" />
            <div className="min-w-0"><p className="font-display text-xl font-semibold truncate">{u.name}</p><p className="text-muted truncate">{u.email}</p></div>
          </div>
          <form onSubmit={submit} className="card grid gap-4">
            <div className="field"><label htmlFor="n">Display name</label><input id="n" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required /><p className="help">This is what your circle sees, and what appears in the reveal.</p></div>
            <div><button className="btn" disabled={save.isPending || !name.trim() || name.trim() === u.name}>Save</button></div>
          </form>
          {save.isError && <p className="help err" role="alert">{errMsg(save.error)}</p>}
          <div><button className="btn light" disabled={out.isPending} onClick={() => out.mutate()}>Sign out</button></div>
        </div>
      </Body>
    </>
  );
}
