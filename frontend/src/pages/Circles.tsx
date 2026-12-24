import { Link } from 'react-router-dom';
import { Body, Band } from '@/components/Layout';
import { CircleCard } from '@/components/Cards';
import { Empty, ErrorBox, Loader } from '@/components/Svg';
import { useCircles } from '@/lib/hooks';

export default function Circles() {
  const q = useCircles();
  return (
    <>
      <Band eyebrow="Your circles" title="My Christmas Villages" actions={<Link to="/app/circles/new" className="btn">+ New circle</Link>}>
        Companies, teams, friend groups and families, each with its own exchanges and memories.
      </Band>
      <Body>
        {q.isLoading ? <Loader /> : q.isError ? <ErrorBox message="We couldn't load your circles." onRetry={() => q.refetch()} /> :
          q.data!.length === 0 ? (
            <div className="card"><Empty title="No circles yet">Create one, or open an invitation link someone sent you.<br /><Link to="/app/circles/new" className="btn mt-4">Create a circle</Link></Empty></div>
          ) : <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">{q.data!.map((c) => <CircleCard key={c.id} c={c} />)}</div>}
      </Body>
    </>
  );
}
