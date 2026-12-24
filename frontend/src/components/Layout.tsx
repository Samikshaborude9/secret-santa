import { ReactNode, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { isUnauthed, useMe } from '@/lib/hooks';
import { useMotion } from '@/lib/motion';
import { setSound, soundOn, jingle } from '@/lib/sound';
import { useToast } from '@/lib/toast';
import { Lights } from './Lights';
import { Snow, Stars } from './Snow';
import { Loader, Santa, Avatar } from './Svg';

const NAV = [
  { to: '/app', label: 'Home', icon: '🏠', end: true },
  { to: '/app/circles', label: 'Circles', icon: '🏡' },
  { to: '/app/santa', label: 'Santa', icon: '🎁' },
  { to: '/app/memories', label: 'Memories', icon: '📸' },
  { to: '/app/me', label: 'Me', icon: '🧑‍🎄' },
];

export function Toggles({ dark = true }: { dark?: boolean }) {
  const { motion, toggle } = useMotion();
  const [snd, setSnd] = useState(soundOn());
  const cls = (on: boolean) =>
    `inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-[13px] font-extrabold cursor-pointer ${
      on ? 'bg-accent text-night border-accent' : dark ? 'bg-white/10 text-white border-white/25' : 'bg-white text-ink border-line'
    }`;
  return (
    <div className="flex gap-2">
      <button className={cls(motion)} aria-pressed={motion} onClick={toggle} title="Toggle animations">✨ <span className="hidden sm:inline">Motion</span></button>
      <button className={cls(snd)} aria-pressed={snd} onClick={() => { const n = !snd; setSnd(n); setSound(n); if (n) jingle(); }} title="Toggle sleigh-bell sounds">🔔 <span className="hidden sm:inline">Sound</span></button>
    </div>
  );
}

/** Authenticated shell: night nav strip on desktop, bottom tab bar on mobile. */
export function AppShell() {
  const me = useMe();
  const loc = useLocation();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();

  if (me.isLoading) return <div className="min-h-screen bg-surface grid place-items-center"><Loader label="Ho ho ho! Checking your name on the list…" /></div>;
  if (isUnauthed(me.error) || !me.data) return <Navigate to={`/login?returnTo=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;

  const logout = async () => {
    toast('See you soon! Santa waves goodbye 👋', '🎅');
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    qc.clear();
    nav('/');
  };

  return (
    <div className="min-h-screen bg-surface pb-24 md:pb-0">
      <header className="bg-night text-surface relative overflow-hidden">
        <Lights className="top-0 opacity-90" />
        <div className="relative z-10 max-w-6xl mx-auto px-5 pt-[76px] pb-3 flex items-center justify-between gap-4">
          <Link to="/app" className="flex items-center gap-2 font-display font-bold text-2xl text-white no-underline">
            <Santa className="w-9" wave /> Secret Santa
          </Link>
          <nav aria-label="Main" className="hidden md:flex gap-0.5 p-1 rounded-full bg-white/10 border border-white/15 backdrop-blur">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `px-4 py-2 rounded-full font-display font-semibold text-sm no-underline transition-colors ${isActive ? 'bg-secondary text-white' : 'text-[#dfe7ef] hover:bg-white/15'}`}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Toggles />
            <button onClick={logout} className="hidden sm:inline-flex items-center gap-2 h-9 pl-1 pr-3 rounded-full bg-white/10 border border-white/20 text-white text-[13px] font-extrabold cursor-pointer" title="Sign out">
              <Avatar name={me.data.name} url={me.data.avatarUrl} className="!w-7 !h-7 !text-xs" /> Sign out
            </button>
          </div>
        </div>
      </header>
      <Outlet context={{ me: me.data }} />
      <nav aria-label="Main" className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t-2 border-line grid grid-cols-5 pb-[env(safe-area-inset-bottom)]">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] font-extrabold no-underline ${isActive ? 'text-secondary' : 'text-muted'}`}>
            <span className="text-xl leading-none">{n.icon}</span>{n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

/** Night title band that flows into the cream page. */
export function Band({ eyebrow, title, children, actions, snow = true }: { eyebrow?: string; title: ReactNode; children?: ReactNode; actions?: ReactNode; snow?: boolean }) {
  return (
    <section className="relative bg-night text-surface overflow-hidden">
      <Stars n={40} />
      {snow && <Snow density={0.00007} max={60} />}
      <div className="relative max-w-6xl mx-auto px-5 pt-6 pb-16 flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0">
          {eyebrow && <span className="eyebrow !text-accent">{eyebrow}</span>}
          <h1 className="text-[clamp(28px,4.4vw,44px)] font-bold tracking-tight mt-2">{title}</h1>
          {children && <div className="text-[#c3cfdc] mt-2 max-w-[60ch]">{children}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
    </section>
  );
}

/** Cream content area overlapping the band. */
export function Body({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className="bg-surface rounded-t-[32px] -mt-8 relative">
      <div className={`max-w-6xl mx-auto px-5 pt-9 pb-16 ${className}`}>{children}</div>
    </div>
  );
}
