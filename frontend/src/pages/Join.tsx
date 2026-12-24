import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Snow, Stars } from '@/components/Snow';
import { Loader, Santa } from '@/components/Svg';
import { api, errMsg } from '@/lib/api';
import { burst } from '@/lib/confetti';
import { useMe } from '@/lib/hooks';
import { jingle } from '@/lib/sound';
import { useToast } from '@/lib/toast';
import { CIRCLE_META, CircleType } from '@/lib/types';

/** Landing for an invitation link. Survives the login redirect via returnTo. */
export default function Join() {
  const { token } = useParams();
  const me = useMe();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const preview = useQuery({ queryKey: ['invite', token], queryFn: () => api<{ circleName: string; circleType: CircleType; inviterName: string }>(`/invitations/${token}`), retry: false });
  const accept = useMutation({
    mutationFn: () => api<{ circleId: string; circleName: string }>(`/invitations/${token}/accept`, { method: 'POST' }),
    onSuccess: (r) => {
      burst(innerWidth / 2, innerHeight / 2); jingle(2);
      toast(`You're in! Welcome to ${r.circleName} 🧝`, '🎉');
      qc.invalidateQueries({ queryKey: ['circles'] });
      setTimeout(() => nav(`/app/circles/${r.circleId}`, { replace: true }), 900);
    },
  });

  const here = `/join/${token}`;
  return (
    <div className="min-h-screen relative overflow-hidden grid place-items-center px-5 py-10" style={{ background: 'linear-gradient(180deg,#0a1524,#182B40 60%,#2b4b6e)' }}>
      <Stars n={70} /><Snow density={0.0001} max={120} />
      <div className="relative card pillow !p-8 max-w-md w-full text-center">
        {preview.isLoading ? <Loader label="Reading your invitation…" /> : preview.isError ? (
          <>
            <Santa className="w-20" />
            <h1 className="text-2xl font-bold mt-2">This invitation has melted</h1>
            <p className="text-muted mt-2">{errMsg(preview.error)}</p>
            <Link to="/app" className="btn light mt-6">Go to my village</Link>
          </>
        ) : (
          <>
            <div className="text-6xl" aria-hidden="true">{CIRCLE_META[preview.data!.circleType].emoji}</div>
            <span className="eyebrow mt-3">You're invited</span>
            <h1 className="text-3xl font-bold mt-2">{preview.data!.circleName}</h1>
            <p className="text-muted mt-2"><b>{preview.data!.inviterName}</b> invited you to join their {CIRCLE_META[preview.data!.circleType].label.toLowerCase()} circle. Swap secret surprises and keep the memories.</p>
            {accept.isError && <p className="help err mt-3" role="alert">{errMsg(accept.error)}</p>}
            {me.isLoading ? null : me.data ? (
              <button className="btn mt-6 w-full" onClick={() => accept.mutate()} disabled={accept.isPending || accept.isSuccess}>
                {accept.isSuccess ? 'Welcome! 🎉' : accept.isPending ? 'Joining…' : `Join as ${me.data.name}`}
              </button>
            ) : (
              <Link to={`/login?returnTo=${encodeURIComponent(here)}`} className="btn mt-6 w-full">Sign in to join</Link>
            )}
          </>
        )}
      </div>
    </div>
  );
}

