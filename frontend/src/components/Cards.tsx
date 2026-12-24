import { Link } from 'react-router-dom';
import { budgetText, fmtDate } from '@/lib/format';
import { Circle, CIRCLE_META, EventView } from '@/lib/types';

/** Friendly status chip for an exchange, from the viewer's point of view. */
export function EventChip({ e }: { e: EventView }) {
  const revealed = new Date(e.revealAt) <= new Date();
  if (e.status === 'DRAFT') return <span className="chip wait">✏️ Draft</span>;
  if (e.status === 'OPEN') return e.me.joined ? <span className="chip">✓ You're in</span> : <span className="chip wait">⏳ Open to join</span>;
  if (e.status === 'MATCHED' || e.status === 'REVEALED') {
    if (!e.me.matched) return <span className="chip blue">🎁 Drawn</span>;
    if (revealed) return <span className="chip red">🎄 Reveal is ready</span>;
    return e.me.opened ? <span className="chip blue">🤫 Gifting in secret</span> : <span className="chip red">🎁 Unwrap me</span>;
  }
  return <span className="chip blue">Closed</span>;
}

export function EventCard({ e, showCircle = true }: { e: EventView; showCircle?: boolean }) {
  return (
    <Link to={`/app/events/${e.id}`} className="card lift block no-underline text-ink">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {showCircle && e.circleName && <p className="text-xs font-extrabold uppercase tracking-wider text-muted truncate">{e.circleName}</p>}
          <h3 className="text-xl font-semibold truncate">{e.title}</h3>
        </div>
        <EventChip e={e} />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div><dt className="text-muted font-bold">Budget</dt><dd className="font-extrabold">{budgetText(e.budgetMin, e.budgetMax, e.currency)}</dd></div>
        <div><dt className="text-muted font-bold">Reveal</dt><dd className="font-extrabold">{fmtDate(e.revealAt, { day: 'numeric', month: 'short' })}</dd></div>
        <div><dt className="text-muted font-bold">Helpers</dt><dd className="font-extrabold">{e.counts.confirmed} joined</dd></div>
      </dl>
    </Link>
  );
}

export function CircleCard({ c }: { c: Circle }) {
  const m = CIRCLE_META[c.type];
  return (
    <Link to={`/app/circles/${c.id}`} className="card lift block no-underline text-ink">
      <div className={`w-14 h-14 rounded-md2 grid place-items-center text-3xl ${m.tint}`} aria-hidden="true">{c.logoUrl && c.logoUrl.length <= 4 ? c.logoUrl : m.emoji}</div>
      <h3 className="text-xl font-semibold mt-3 truncate">{c.name}</h3>
      <p className="text-muted text-sm">{m.label}{c.myRole !== 'MEMBER' && ` · ${c.myRole.toLowerCase()}`}</p>
      {c._count && (
        <p className="text-sm mt-3 font-bold text-muted">
          {c._count.members} {c._count.members === 1 ? 'member' : 'members'} · {c._count.events} {c._count.events === 1 ? 'exchange' : 'exchanges'} · {c._count.memories} 📸
        </p>
      )}
    </Link>
  );
}
