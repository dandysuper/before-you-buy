import { PHeading, PIcon, PText } from '@porsche-design-system/components-react';
import type { Verdict } from '../lib/api';
import { levelMeta } from '../lib/verdict';

export default function VerdictCard({ verdict, name }: { verdict: Verdict; name: string }) {
  const m = levelMeta[verdict.level];
  return (
    <section className={`${m.soft} rounded-lg p-fluid-md flex flex-col gap-fluid-sm`} aria-live="polite">
      <div className="flex items-center gap-static-sm">
        <PIcon name={m.icon} size="medium" color={`notification-${m.variant}` as 'notification-success'} aria={{ 'aria-label': m.label }} />
        <PText size="small" weight="semi-bold" color="contrast-high" tag="span">
          Our verdict on {name}
        </PText>
      </div>
      <PHeading size="x-large" tag="h2">
        {m.label}
      </PHeading>
      <PText size="medium">{verdict.reason}</PText>
      <div className="flex flex-col gap-static-xs">
        <div className="flex justify-between">
          <PText size="x-small" color="contrast-high" tag="span">Safety score</PText>
          <PText size="x-small" weight="semi-bold" tag="span">{verdict.score} / 100</PText>
        </div>
        <div className="h-static-sm rounded-full bg-canvas overflow-hidden" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={verdict.score} aria-label="Safety score">
          <div className={`h-full rounded-full ${m.bar} transition-[width] duration-(--transition-duration-long) ease-in-out`} style={{ width: `${verdict.score}%` }} />
        </div>
      </div>
    </section>
  );
}
