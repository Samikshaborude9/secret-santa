import { Link } from 'react-router-dom';
import { CircleCard } from '@/components/Cards';
import { Band, Body } from '@/components/Layout';
import { Empty, ErrorBox, Loader } from '@/components/Svg';
import { useCircles } from '@/lib/hooks';

export default function MemoriesHub() {
  const q = useCircles();
  return (
    <>
      <Band eyebrow="Memories" title="Christmas memories">Every circle keeps its own gallery, year after year.</Band>
      <Body>
        {q.isLoading ? <Loader /> : q.isError ? <ErrorBox message="We couldn't load your circles." onRetry={() => q.refetch()} /> : !q.data!.length ? (
          <div className="card"><Empty title="No circles yet">Create or join a circle to start a gallery.</Empty></div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {q.data!.map((c) => <div key={c.id} className="relative">
              <CircleCard c={c} />
              <Link to={`/app/circles/${c.id}/memories`} className="btn sm absolute right-4 top-4 no-underline">Open 📸</Link>
            </div>)}
          </div>
        )}
      </Body>
    </>
  );
}
