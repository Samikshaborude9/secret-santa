import { HTMLAttributes, memo } from 'react';
import { santaSvg, snowmanSvg } from './art';

/** Renders one of our own static SVG strings (never user input). */
export const Svg = memo(function Svg({ html, className, ...rest }: { html: string } & HTMLAttributes<HTMLSpanElement>) {
  return <span className={className} aria-hidden="true" {...rest} dangerouslySetInnerHTML={{ __html: html }} />;
});

export const Santa = ({ className = 'w-12', wave = false }: { className?: string; wave?: boolean }) => (
  <Svg className={`inline-block ${className}`} html={santaSvg(wave ? 'wave' : '')} />
);
export const Snowman = ({ className = 'w-24' }: { className?: string }) => <Svg className={`inline-block ${className}`} html={snowmanSvg()} />;

export const Avatar = ({ name, url, className = '', tone = 0 }: { name: string; url?: string | null; className?: string; tone?: number }) => {
  const tones = ['', 'bg-mint !text-secondary', 'bg-ice !text-info', 'bg-[#fff1cc] !text-warning'];
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('') || '?';
  return <span className={`avatar ${tones[tone % 4]} ${className}`} title={name}>{url ? <img src={url} alt="" referrerPolicy="no-referrer" /> : ini}</span>;
};

export const Loader = ({ label = 'The elves are preparing…' }: { label?: string }) => (
  <div className="flex flex-col items-center gap-3 py-16" role="status">
    <div className="flex gap-2">
      {['#B82032', '#F5D98B', '#145C42'].map((c, i) => (
        <i key={i} className="w-4 h-4 rounded-full" style={{ background: `radial-gradient(circle at 30% 30%,rgba(255,255,255,.7),transparent 35%),${c}`, animation: `balls .9s cubic-bezier(.65,0,.35,1) ${i * 0.12}s infinite` }} />
      ))}
    </div>
    <p className="text-muted font-bold text-sm">{label}</p>
  </div>
);

export const Empty = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <div className="text-center py-10 px-4">
    <Snowman className="w-24" />
    <h3 className="text-xl font-semibold mt-2">{title}</h3>
    {children && <div className="text-muted mt-1">{children}</div>}
  </div>
);

export const ErrorBox = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <div className="card text-center">
    <p className="font-display text-lg font-semibold">Oh no, a snowdrift got in the way.</p>
    <p className="text-muted mt-1">{message}</p>
    {onRetry && <button className="btn light sm mt-4" onClick={onRetry}>Try again</button>}
  </div>
);
