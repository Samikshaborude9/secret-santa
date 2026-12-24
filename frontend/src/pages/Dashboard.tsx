import { Link } from 'react-router-dom';
import { Body, Band } from '@/components/Layout';
import { CircleCard, EventCard } from '@/components/Cards';
import { CountdownText } from '@/components/Countdown';
import { Empty, ErrorBox, Loader } from '@/components/Svg';
import { useCircles, useMe, useMyEvents } from '@/lib/hooks';
import { EventView } from '@/lib/types';

/** The most useful single thing to do next, picked from the viewer's exchanges. */
function nextAction(events: EventView[]) {
  const now = new Date();
  const mine = events.filter((e) => e.status !== 'CLOSED');
  const reveal = mine.find((e) => e.me.matched && new Date(e.revealAt) <= now && !e.me.revealOpened);
  if (reveal) return { tone: 'bg-night text-surface', emoji: '🎄', title: 'Your Secret Santa is ready to be revealed!', sub: reveal.title, to: `/app/events/${reveal.id}/reveal`, cta: 'Reveal my Santa', ctaCls: 'gold' };
  const unwrap = mine.find((e) => e.me.matched && !e.me.opened);
  if (unwrap) return { tone: 'bg-primary text-white', emoji: '🎁', title: 'Your Secret Santa surprise is ready!', sub: unwrap.title, to: `/app/events/${unwrap.id}/unwrap`, cta: 'Unwrap your gift', ctaCls: 'gold' };
  const join = mine.find((e) => e.status === 'OPEN' && !e.me.joined);
  if (join) return { tone: 'bg-accent text-night', emoji: '🧝', title: `Join ${join.title}`, sub: `Closes ${new Date(join.joinDeadline).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`, to: `/app/events/${join.id}`, cta: 'Take me there', ctaCls: '' };
  const wait = mine.filter((e) => e.me.matched && new Date(e.revealAt) > now).sort((a, b) => +new Date(a.revealAt) - +new Date(b.revealAt))[0];
  if (wait) return { tone: 'bg-mint text-secondary', emoji: '⏳', title: 'Your Santa is a secret… for now', sub: wait.title, to: `/app/events/${wait.id}`, cta: 'See details', ctaCls: 'green', countdown: wait.revealAt };
  return null;
}

export default function Dashboard() {
  const me = useMe();
  const circles = useCircles();
  const events = useMyEvents();
  const next = events.data ? nextAction(events.data) : null;
  const count = (k: 'members' | 'events' | 'memories') => (circles.data ?? []).reduce((n, c) => n + (c._count?.[k] ?? 0), 0);
  const stats = [
    { emoji: '🏡', label: 'Christmas Villages', val: circles.data?.length ?? 0, tint: 'bg-blush', to: '/app/circles' },
    { emoji: '🎁', label: 'Gift Exchanges', val: events.data?.length ?? 0, tint: 'bg-[#fff1cc]', to: '/app/santa' },
    { emoji: '📸', label: 'Memories', val: count('memories'), tint: 'bg-ice', to: '/app/memories' },
  ];

  return (
    <>
      <Band eyebrow="Santa's workshop is getting busy" title={`Hi ${me.data?.name.split(' ')[0] ?? 'there'} 👋`}
        actions={<Link to="/app/circles/new" className="btn">+ Prepare a celebration</Link>} />
      <Body>
        {next && (
          <Link to={next.to} className={`pop-in flex flex-wrap items-center gap-5 rounded-xl2 p-6 mb-8 no-underline shadow-pillow ${next.tone}`}>
            <span className="text-5xl" aria-hidden="true">{next.emoji}</span>
            <div className="flex-1 min-w-[200px]">
              <p className="font-display text-2xl font-semibold leading-tight">{next.title}</p>
              <p className="opacity-80 font-bold">{next.sub}{'countdown' in next && next.countdown && <> · reveals in <CountdownText target={next.countdown} /></>}</p>
            </div>
            <span className={`btn ${next.ctaCls}`}>{next.cta}</span>
          </Link>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((s) => (
            <Link key={s.label} to={s.to} className={`card lift no-underline text-ink ${s.tint}`}>
              <div className="text-3xl" aria-hidden="true">{s.emoji}</div>
              <p className="font-display text-4xl font-bold leading-none mt-2">{s.val}</p>
              <p className="text-sm font-extrabold text-muted mt-1">{s.label}</p>
            </Link>
          ))}
        </div>

        <h2 className="text-2xl font-semibold mt-12 mb-4">Gift exchanges</h2>
        {events.isLoading ? <Loader /> : events.isError ? <ErrorBox message="We couldn't load your exchanges." onRetry={() => events.refetch()} /> :
          events.data!.length === 0 ? (
            <div className="card"><Empty title="No gift exchanges yet">Create a circle, invite your people and start a Secret Santa.</Empty></div>
          ) : <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">{events.data!.slice(0, 6).map((e) => <EventCard key={e.id} e={e} />)}</div>}

        <div className="flex items-end justify-between mt-12 mb-4">
          <h2 className="text-2xl font-semibold">My Christmas Villages</h2>
          <Link to="/app/circles" className="font-bold text-secondary underline">See all</Link>
        </div>
        {circles.isLoading ? <Loader /> : circles.isError ? <ErrorBox message="We couldn't load your circles." onRetry={() => circles.refetch()} /> :
          circles.data!.length === 0 ? (
            <div className="card"><Empty title="Your village is waiting to be built"><Link to="/app/circles/new" className="btn mt-3">Create your first circle</Link></Empty></div>
          ) : <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">{circles.data!.slice(0, 6).map((c) => <CircleCard key={c.id} c={c} />)}</div>}
      </Body>
    </>
  );
}
