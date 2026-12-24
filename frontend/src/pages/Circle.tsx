import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Body, Band } from '@/components/Layout';
import { EventCard } from '@/components/Cards';
import { InviteModal } from '@/components/InviteModal';
import { Avatar, Empty, ErrorBox, Loader } from '@/components/Svg';
import { api, errMsg } from '@/lib/api';
import { useMe } from '@/lib/hooks';
import { useToast } from '@/lib/toast';
import { Circle as C, CIRCLE_META, EventView, Member, Role } from '@/lib/types';

const TABS = [['overview', 'Overview'], ['members', 'Members'], ['exchanges', 'Exchanges']] as const;

export default function Circle() {
  const { id = '' } = useParams();
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') ?? 'overview';
  const [invite, setInvite] = useState(false);
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const myId = useMe().data?.id;

  const circle = useQuery({ queryKey: ['circle', id], queryFn: () => api<C>(`/circles/${id}`), retry: false });
  const members = useQuery({ queryKey: ['members', id], queryFn: () => api<Member[]>(`/circles/${id}/members`), enabled: circle.isSuccess });
  const events = useQuery({ queryKey: ['events', id], queryFn: () => api<EventView[]>(`/circles/${id}/events`), enabled: circle.isSuccess });

  const refresh = () => { qc.invalidateQueries({ queryKey: ['members', id] }); qc.invalidateQueries({ queryKey: ['circle', id] }); qc.invalidateQueries({ queryKey: ['circles'] }); };
  const leave = useMutation({
    mutationFn: (userId: string) => api(`/circles/${id}/members/${userId}`, { method: 'DELETE' }),
    onSuccess: () => { refresh(); toast('Member removed', '👋'); },
    onError: (e) => toast(errMsg(e), '⚠️'),
  });
  const setRole = useMutation({
    mutationFn: (v: { userId: string; role: Role }) => api(`/circles/${id}/members/${v.userId}`, { method: 'PATCH', json: { role: v.role } }),
    onSuccess: refresh, onError: (e) => toast(errMsg(e), '⚠️'),
  });
  const del = useMutation({ mutationFn: () => api(`/circles/${id}`, { method: 'DELETE' }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['circles'] }); nav('/app/circles'); } });

  if (circle.isLoading) return <Loader />;
  if (circle.isError) return <Body><ErrorBox message={errMsg(circle.error)} /><Link to="/app/circles" className="btn light mt-4">Back to my circles</Link></Body>;
  const c = circle.data!;
  const isAdmin = c.myRole === 'OWNER' || c.myRole === 'ADMIN';
  const meta = CIRCLE_META[c.type];
  const emblem = c.logoUrl && c.logoUrl.length <= 4 ? c.logoUrl : meta.emoji;

  return (
    <>
      <Band eyebrow={`${meta.label} circle`} title={<span className="flex items-center gap-3"><span className="text-4xl" aria-hidden="true">{emblem}</span>{c.name}</span>}
        actions={<>
          {isAdmin && <button className="btn gold" onClick={() => setInvite(true)}>✉️ Invite</button>}
          {isAdmin && <Link to={`/app/circles/${id}/events/new`} className="btn">🎁 New exchange</Link>}
        </>}>
        {c.description}
      </Band>
      <Body>
        <div role="tablist" className="flex gap-1.5 p-1.5 rounded-full bg-white border-2 border-line w-max max-w-full overflow-auto mb-8">
          {TABS.map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setSp({ tab: k })}
              className={`px-5 py-2 rounded-full font-display font-semibold text-[15px] cursor-pointer border-0 whitespace-nowrap ${tab === k ? 'bg-secondary text-white' : 'bg-transparent text-muted hover:bg-mint'}`}>{label}</button>
          ))}
          <Link to={`/app/circles/${id}/memories`} className="px-5 py-2 rounded-full font-display font-semibold text-[15px] no-underline text-muted hover:bg-blush whitespace-nowrap">📸 Memories</Link>
        </div>

        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              {[['👥', c._count?.members ?? 0, 'Members'], ['🎁', c._count?.events ?? 0, 'Exchanges'], ['📸', c._count?.memories ?? 0, 'Memories']].map(([e, n, l]) => (
                <div key={l as string} className="card"><div className="text-3xl" aria-hidden="true">{e}</div><p className="font-display text-4xl font-bold mt-1">{n}</p><p className="text-sm font-extrabold text-muted">{l}</p></div>
              ))}
            </div>
            <div>
              <h2 className="text-2xl font-semibold mb-4">Gift exchanges</h2>
              {events.isLoading ? <Loader /> : !events.data?.length ? (
                <div className="card"><Empty title="No gift exchanges yet">{isAdmin ? <Link to={`/app/circles/${id}/events/new`} className="btn mt-3">Prepare a celebration</Link> : 'An organiser will start one soon.'}</Empty></div>
              ) : <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">{events.data.map((e) => <EventCard key={e.id} e={e} showCircle={false} />)}</div>}
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Link to={`/app/circles/${id}/memories`} className="card lift no-underline text-ink bg-ice"><div className="text-3xl">📸</div><h3 className="text-xl font-semibold mt-2">Christmas Memories</h3><p className="text-muted">Photos from every year, in one scrapbook.</p></Link>
              <Link to={`/app/circles/${id}/collage`} className="card lift no-underline text-ink bg-blush"><div className="text-3xl">🖼️</div><h3 className="text-xl font-semibold mt-2">Collage Studio</h3><p className="text-muted">Turn memories into a Christmas collage.</p></Link>
            </div>
            {c.myRole === 'OWNER' && (
              <details className="card"><summary className="font-display font-semibold cursor-pointer">Danger zone</summary>
                <p className="text-muted mt-2">Deleting a circle removes its exchanges, photos and collages for everyone.</p>
                <button className="btn light sm mt-3 !text-danger" onClick={() => { if (confirm(`Delete "${c.name}" for everyone? This cannot be undone.`)) del.mutate(); }}>Delete this circle</button>
              </details>
            )}
          </div>
        )}

        {tab === 'members' && (
          members.isLoading ? <Loader /> : (
            <div className="card !p-2">
              {members.data!.map((m, i) => (
                <MemberRow key={m.userId} m={m} i={i} canManage={isAdmin} setRole={(role) => setRole.mutate({ userId: m.userId, role })} remove={() => { if (confirm(`Remove ${m.name} from ${c.name}?`)) leave.mutate(m.userId); }} />
              ))}
            </div>
          )
        )}

        {tab === 'exchanges' && (
          events.isLoading ? <Loader /> : !events.data?.length ? <div className="card"><Empty title="No gift exchanges yet" /></div> :
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">{events.data.map((e) => <EventCard key={e.id} e={e} showCircle={false} />)}</div>
        )}
      </Body>
      {invite && <InviteModal circleId={id} onClose={() => setInvite(false)} />}
    </>
  );
}

function MemberRow({ m, i, canManage, setRole, remove }: { m: Member; i: number; canManage: boolean; setRole: (r: Role) => void; remove: () => void }) {
  const me = useMe().data;
  const isMe = me?.id === m.userId;
  return (
    <div className="flex items-center gap-3 p-3 rounded-md2 hover:bg-surface">
      <Avatar name={m.name} url={m.avatarUrl} tone={i} className="!w-11 !h-11" />
      <div className="min-w-0 flex-1">
        <p className="font-extrabold truncate">{m.name}{isMe && <span className="text-muted font-bold"> (you)</span>}</p>
      </div>
      <span className={`chip ${m.role === 'OWNER' ? 'wait' : m.role === 'ADMIN' ? 'blue' : ''}`}>{m.role === 'OWNER' ? '👑 Owner' : m.role === 'ADMIN' ? 'Admin' : 'Member'}</span>
      {canManage && m.role !== 'OWNER' && !isMe && (
        <div className="flex gap-1.5">
          <button className="btn light sm !px-3" onClick={() => setRole(m.role === 'ADMIN' ? 'MEMBER' : 'ADMIN')}>{m.role === 'ADMIN' ? 'Make member' : 'Make admin'}</button>
          <button className="btn light sm !px-3 !text-danger" onClick={remove} aria-label={`Remove ${m.name}`}>✕</button>
        </div>
      )}
    </div>
  );
}
