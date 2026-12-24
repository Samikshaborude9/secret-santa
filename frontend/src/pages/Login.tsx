import { FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Snow, Stars } from '@/components/Snow';
import { Santa } from '@/components/Svg';
import { API_BASE, api, errMsg } from '@/lib/api';
import { useMe } from '@/lib/hooks';
import { useToast } from '@/lib/toast';

/** Same-site relative destinations only. */
const safe = (v: string | null) => (v && v.startsWith('/') && !v.startsWith('//') ? v : '/app');

export default function Login() {
  const [sp] = useSearchParams();
  const returnTo = safe(sp.get('returnTo'));
  const me = useMe();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const cfg = useQuery({ queryKey: ['auth-config'], queryFn: () => api<{ google: boolean; devLogin: boolean }>('/auth/config') });
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  if (me.data) return <Navigate to={returnTo} replace />;

  const google = () => { window.location.href = `${API_BASE}/auth/google?returnTo=${encodeURIComponent(returnTo)}`; };
  const dev = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      await api('/auth/dev-login', { json: { email: email.trim(), name: name.trim() } });
      await qc.invalidateQueries({ queryKey: ['me'] });
      toast('Ho ho ho! Welcome back!', '🎅');
      nav(returnTo, { replace: true });
    } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen relative overflow-hidden grid place-items-center px-5 py-10 text-surface" style={{ background: 'linear-gradient(180deg,#0a1524,#182B40 60%,#2b4b6e)' }}>
      <Stars n={70} /><Snow density={0.0001} max={120} />
      <div className="relative w-full max-w-md">
        <div className="card pillow !p-8 text-ink text-center">
          <Santa className="w-20" wave />
          <h1 className="text-3xl font-bold mt-2">Ho ho ho! Welcome</h1>
          <p className="text-muted mt-1">Sign in to open your Christmas village.</p>

          <button onClick={google} disabled={cfg.data ? !cfg.data.google : false} className="btn light w-full mt-6" title={cfg.data && !cfg.data.google ? 'Google sign-in is not configured yet' : ''}>
            <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.5 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
            Continue with Google
          </button>
          {cfg.data && !cfg.data.google && <p className="help">Google sign-in isn't set up on this server yet.</p>}

          {cfg.data?.devLogin && (
            <form onSubmit={dev} className="text-left mt-6 pt-6 border-t-2 border-dashed border-line">
              <span className="chip wait">🛠 Development login</span>
              <div className="field mt-3"><label htmlFor="n">Your name</label><input id="n" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Maya" required maxLength={60} /></div>
              <div className="field mt-3"><label htmlFor="e">Email</label><input id="e" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="maya@example.com" required /></div>
              {err && <p className="help err" role="alert">{err}</p>}
              <button className="btn green w-full mt-4" disabled={busy}>{busy ? 'Opening the door…' : 'Sign in (dev)'}</button>
            </form>
          )}
        </div>
        <p className="text-center mt-5 text-sm text-[#aebccc]"><Link to="/" className="underline">← Back to the village</Link></p>
      </div>
    </div>
  );
}
