import { Body, Band } from '@/components/Layout';
import { EventCard } from '@/components/Cards';
import { Empty, ErrorBox, Loader } from '@/components/Svg';
import { useMyEvents } from '@/lib/hooks';

export default function Santa() {
  const q = useMyEvents();
  const now = new Date();
  const live = (q.data ?? []).filter((e) => !(e.status === 'REVEALED' && e.me.revealOpened) && e.status !== 'CLOSED');
  const done = (q.data ?? []).filter((e) => !live.includes(e));
  return (
    <>
      <Band eyebrow="Secret Santa" title="My gift exchanges">Join, unwrap and reveal, all your exchanges across every circle.</Band>
      <Body>
        {q.isLoading ? <Loader /> : q.isError ? <ErrorBox message="We couldn't load your exchanges." onRetry={() => q.refetch()} /> : !q.data!.length ? (
          <div className="card"><Empty title="Nothing to unwrap yet">When someone starts a Secret Santa in one of your circles, it appears here.</Empty></div>
        ) : (
          <>
            <h2 className="text-2xl font-semibold mb-4">Happening now</h2>
            {live.length ? <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">{live.map((e) => <EventCard key={e.id} e={e} />)}</div> : <p className="text-muted">All caught up! 🎉</p>}
            {done.length > 0 && <>
              <h2 className="text-2xl font-semibold mt-12 mb-4">Past exchanges</h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">{done.map((e) => <EventCard key={e.id} e={e} />)}</div>
            </>}
          </>
        )}
        <span className="sr-only">{now.getFullYear()}</span>
      </Body>
    </>
  );
}
