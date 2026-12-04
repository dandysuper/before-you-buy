import type { Verdict } from '../lib/api';
import { levelMeta } from '../lib/verdict';

const glow: Record<Verdict['level'], string> = {
  ok: 'bg-emerald-400/55',
  careful: 'bg-amber-300/65',
  risky: 'bg-red-400/50',
};

const labelTone: Record<Verdict['level'], string> = {
  ok: 'text-glass-ok',
  careful: 'text-glass-warn',
  risky: 'text-glass-bad',
};

const badgeTone: Record<Verdict['level'], string> = {
  ok: 'bg-emerald-500/15 border-emerald-700/20 text-glass-ok',
  careful: 'bg-amber-400/25 border-amber-700/25 text-glass-warn',
  risky: 'bg-red-500/15 border-red-700/20 text-glass-bad',
};

const meterFill: Record<Verdict['level'], string> = {
  ok: 'bg-gradient-to-r from-emerald-500 to-emerald-600',
  careful: 'bg-gradient-to-r from-amber-400 to-amber-500',
  risky: 'bg-gradient-to-r from-red-500 to-red-600',
};

function VerdictIcon({ level, label }: { level: Verdict['level']; label: string }) {
  if (level === 'ok') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" role="img" aria-label={label}>
        <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="2" />
        <path d="M8.5 12.2l2.3 2.3 4.8-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (level === 'careful') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" role="img" aria-label={label}>
        <path d="M12 3.8 21 19.5H3L12 3.8Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <path d="M12 10v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="16.8" r="1.1" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" role="img" aria-label={label}>
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="2" />
      <path d="M12 8v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="16.2" r="1.15" fill="currentColor" />
    </svg>
  );
}

export default function VerdictCard({ verdict, name }: { verdict: Verdict; name: string }) {
  const m = levelMeta[verdict.level];
  return (
    <section className="glass-elevated rounded-[28px] p-5 sm:p-6 flex flex-col gap-3.5 relative overflow-hidden rise-in" aria-live="polite">
      <div aria-hidden="true" className={`absolute -top-20 -right-12 w-64 h-64 rounded-full blur-3xl opacity-65 pointer-events-none ${glow[verdict.level]}`} />
      <div className="relative flex items-center gap-2.5">
        <span className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 ${badgeTone[verdict.level]}`}>
          <VerdictIcon level={verdict.level} label={m.label} />
        </span>
        <span className="text-[14px] font-semibold text-ink-soft">
          Our verdict on {name}
        </span>
      </div>
      <h2 className={`relative text-[30px] leading-tight font-bold tracking-tight ${labelTone[verdict.level]}`}>
        {m.label}
      </h2>
      <p className="relative text-[16px] leading-relaxed text-ink">
        {verdict.reason}
      </p>
      <div className="relative flex flex-col gap-1.5 pt-1">
        <div className="flex justify-between items-baseline">
          <span className="text-[13px] font-medium text-ink-soft">Safety score</span>
          <span className="text-[14px] font-bold text-ink tabular-nums">{verdict.score} / 100</span>
        </div>
        <div
          className="h-2.5 rounded-full bg-slate-900/[0.08] p-[1px] overflow-hidden"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={verdict.score}
          aria-label="Safety score"
        >
          <div
            className={`h-full rounded-full ${meterFill[verdict.level]} transition-[width] duration-300 ease-out`}
            style={{ width: `${Math.max(4, verdict.score)}%` }}
          />
        </div>
      </div>
    </section>
  );
}
