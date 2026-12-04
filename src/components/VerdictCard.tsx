import { PHeading, PIcon, PText } from '@porsche-design-system/components-react';
import type { Verdict } from '../lib/api';
import { levelMeta } from '../lib/verdict';

const glow: Record<Verdict['level'], string> = {
  ok: 'bg-emerald-400/60',
  careful: 'bg-amber-300/70',
  risky: 'bg-red-400/55',
};

const labelTone: Record<Verdict['level'], string> = {
  ok: 'text-glass-ok',
  careful: 'text-glass-warn',
  risky: 'text-glass-bad',
};

export default function VerdictCard({ verdict, name }: { verdict: Verdict; name: string }) {
  const m = levelMeta[verdict.level];
  return (
    <section className="glass-elevated rounded-[28px] p-5 flex flex-col gap-3 relative overflow-hidden rise-in" aria-live="polite">
      <div aria-hidden="true" className={`absolute -top-20 -right-12 w-64 h-64 rounded-full blur-3xl opacity-60 ${glow[verdict.level]}`} />
      <div className="relative flex items-center gap-static-sm">
        <PIcon name={m.icon} size="medium" color={`notification-${m.variant}` as 'notification-success'} aria={{ 'aria-label': m.label }} />
        <PText size="small" weight="semi-bold" color="contrast-high" tag="span">
          Our verdict on {name}
        </PText>
      </div>
      <PHeading size="x-large" tag="h2" className={`relative ${labelTone[verdict.level]}`}>
        {m.label}
      </PHeading>
      <PText size="medium" className="relative">{verdict.reason}</PText>
      <div className="relative flex flex-col gap-static-xs">
        <div className="flex justify-between">
          <PText size="x-small" color="contrast-high" tag="span">Safety score</PText>
          <PText size="x-small" weight="semi-bold" tag="span">{verdict.score} / 100</PText>
        </div>
        <div className="h-static-sm rounded-full bg-white/70 overflow-hidden" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={verdict.score} aria-label="Safety score">
          <div className={`h-full rounded-full ${m.bar} transition-[width] duration-(--transition-duration-long) ease-in-out`} style={{ width: `${verdict.score}%` }} />
        </div>
      </div>
    </section>
  );
}
