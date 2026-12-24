import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { CountdownTiles } from '@/components/Countdown';
import { Toggles } from '@/components/Layout';
import { Lights } from '@/components/Lights';
import { Sleigh } from '@/components/Sleigh';
import { Snow, SnowHandle, Stars } from '@/components/Snow';
import { SnowGlobe } from '@/components/SnowGlobe';
import { Santa, Svg } from '@/components/Svg';
import { moonSvg, villageSvgInner } from '@/components/art';
import { nextChristmas } from '@/lib/format';
import { useMe } from '@/lib/hooks';
import { useMemo } from 'react';

function MagicalWord() {
  const word = 'magical';
  return (
    <span className="relative inline-block text-accent whitespace-nowrap">
      <span className="sr-only">{word}</span>
      {[...word].map((ch, i) => (
        <span key={i} aria-hidden="true" className="inline-block" style={{ animation: `hop 3.2s cubic-bezier(.65,0,.35,1) ${i * 90}ms infinite`, textShadow: '0 0 24px rgba(245,217,139,.45)' }}>{ch}</span>
      ))}
      <svg aria-hidden="true" className="absolute left-0 right-0 -bottom-3.5 w-full h-[18px] overflow-visible" viewBox="0 0 300 18" preserveAspectRatio="none">
        <path d="M4 12 Q 30 2 56 10 T 108 10 T 160 10 T 212 10 T 264 10 T 296 8" stroke="#F5D98B" strokeWidth="5" fill="none" strokeLinecap="round" style={{ strokeDasharray: 420, strokeDashoffset: 420, animation: 'draw 1.4s cubic-bezier(.22,1,.36,1) .8s forwards' }} />
      </svg>
    </span>
  );
}

const STEPS = [
  { emoji: '🏡', title: 'Organise', body: 'Create a circle for your company, team, friends or family and invite everyone with a link. Draw names in one tap.', tint: 'bg-ice' },
  { emoji: '🎁', title: 'Celebrate', body: 'Everyone secretly unwraps who they are gifting, reads a "Dear Santa" wishlist and keeps the budget in mind.', tint: 'bg-blush' },
  { emoji: '📸', title: 'Remember', body: 'On 25 December find out who your Santa was, then fill a shared scrapbook with photos and Christmas collages.', tint: 'bg-mint' },
];

export default function Landing() {
  const heroRef = useRef<HTMLElement>(null);
  const snow = useRef<SnowHandle>(null);
  const me = useMe();
  const loggedIn = !!me.data;
  const village = useMemo(() => villageSvgInner(), []);
  const target = nextChristmas();

  return (
    <div className="bg-surface">
      <section
        ref={heroRef}
        className="relative overflow-hidden text-surface isolate min-h-[max(760px,min(100vh,960px))]"
        style={{ background: 'linear-gradient(180deg,#0a1524 0%,#152740 42%,#2b4b6e 100%)' }}
        onPointerMove={(e) => {
          snow.current?.wind(e.movementX * 0.06);
          const r = heroRef.current!.getBoundingClientRect();
          if (Math.random() < 0.5) snow.current?.sparkle(e.clientX - r.left, e.clientY - r.top);
        }}
      >
        <Stars n={90} />
        <div className="absolute top-[150px] right-[2.5%] w-[92px] z-[1] hidden sm:block" style={{ filter: 'drop-shadow(0 0 40px rgba(255,241,196,.55))', animation: 'moonbob 7s ease-in-out infinite' }}>
          <Svg html={moonSvg()} />
          {[0, 2].map((d) => <span key={d} className="absolute top-2.5 -right-2 font-display font-bold text-lg text-[#fff7da] opacity-0" style={{ animation: `zz 4s ease-in-out ${d}s infinite` }}>z</span>)}
        </div>
        <Sleigh host={heroRef} snow={snow} />
        <svg className="village absolute inset-x-0 bottom-0 w-full h-[270px] z-[2]" viewBox="0 0 1440 270" preserveAspectRatio="xMidYMax slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: village }} />
        <Snow ref={snow} density={0.00013} max={200} className="z-[3]" />
        <Lights className="top-[72px]" />

        <nav className="absolute inset-x-0 top-0 z-[6] flex items-center justify-between gap-4 px-5 sm:px-7 py-4" aria-label="Main">
          <Link to="/" className="flex items-center gap-2.5 font-display font-bold text-2xl text-white no-underline"><Santa className="w-[38px]" wave /> Secret Santa</Link>
          <div className="flex items-center gap-3">
            <Toggles />
            <Link to={loggedIn ? '/app' : '/login'} className="btn gold sm">{loggedIn ? 'Open my village' : 'Sign in'}</Link>
          </div>
        </nav>

        <div className="relative z-[4] max-w-6xl mx-auto px-5 grid lg:grid-cols-[1.1fr_.9fr] gap-8 items-center pt-[170px] pb-[240px]">
          <div>
            <span className="eyebrow !text-accent">Secret Santa for teams &amp; friends</span>
            <h1 className="mt-4 text-[clamp(40px,6vw,72px)] font-bold tracking-tight leading-[1.02]">
              Make Christmas a little more <MagicalWord />.
            </h1>
            <p className="mt-7 mb-8 text-lg sm:text-xl text-[#d1dbe6] max-w-[46ch]">
              Bring your circle together, swap surprises in secret, and find out who your Santa was on Christmas morning.
            </p>
            <div className="flex flex-wrap gap-3.5">
              <Link to="/app/circles/new" className="btn"><span aria-hidden="true">🎀</span> Create your Secret Santa</Link>
              <Link to="/app/circles" className="btn ghost">Join a circle</Link>
            </div>
            <div className="mt-9 flex items-center gap-3.5 flex-wrap">
              <CountdownTiles target={target} />
              <span className="font-bold text-sm text-[#aebccc]">until the big reveal 🎄</span>
            </div>
          </div>
          <SnowGlobe />
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-5 py-20" aria-labelledby="how">
        <span className="eyebrow">How it works</span>
        <h2 id="how" className="text-[clamp(30px,4.4vw,46px)] font-bold mt-3">Organise. Celebrate. Remember.</h2>
        <div className="grid md:grid-cols-3 gap-5 mt-9">
          {STEPS.map((s, i) => (
            <div key={s.title} className={`card lift ${s.tint}`}>
              <div className="text-4xl" aria-hidden="true">{s.emoji}</div>
              <div className="font-display text-sm font-semibold text-muted mt-2">Step {i + 1}</div>
              <h3 className="text-2xl font-semibold mt-1">{s.title}</h3>
              <p className="text-muted mt-2">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-5 pb-20">
        <div className="max-w-4xl mx-auto bg-night text-surface rounded-xl2 p-8 sm:p-12 text-center relative overflow-hidden">
          <Stars n={30} />
          <div className="relative">
            <div className="text-5xl" aria-hidden="true">🤫</div>
            <h2 className="text-3xl sm:text-4xl font-bold mt-3">Shh. Only <span className="text-accent">you</span> know who you're gifting.</h2>
            <p className="text-[#c3cfdc] mt-3 max-w-[56ch] mx-auto">
              Matches are private. Not even the organiser can see who got whom. Your Santa stays a secret until 25 December, and that's enforced on our server, not just hidden on screen.
            </p>
            <Link to="/app/circles/new" className="btn gold mt-7">Start a Secret Santa</Link>
          </div>
        </div>
      </section>

      <footer className="text-center text-muted text-sm pb-12">
        <Santa className="w-12" /><p className="font-display font-semibold text-ink text-lg mt-1">Ho ho ho! Memories made, magic saved.</p>
        <p className="mt-1">Secret Santa · Organise · Celebrate · Remember</p>
      </footer>
    </div>
  );
}
