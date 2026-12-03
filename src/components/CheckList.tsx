import { PAccordion, PIcon, PText } from '@porsche-design-system/components-react';
import { useState } from 'react';
import type { TokenCheck } from '../lib/api';
import { statusMeta } from '../lib/verdict';

function CheckRow({ check }: { check: TokenCheck }) {
  const [open, setOpen] = useState(false);
  const m = statusMeta[check.status];
  return (
    <li className="bg-canvas rounded-lg border border-contrast-low p-fluid-sm flex gap-static-md">
      <PIcon name={m.icon} color={m.color} aria={{ 'aria-label': m.label }} className="shrink-0 mt-static-xs" />
      <div className="flex-1 min-w-0 flex flex-col gap-static-xs">
        <PText size="small" weight="semi-bold">{check.title}</PText>
        <PText size="small" color="contrast-high">{check.summary}</PText>
        <PAccordion heading="What does this mean?" headingTag="h4" compact open={open} onUpdate={(e) => setOpen(e.detail.open)}>
          <PText size="small" color="contrast-high">{check.explainer}</PText>
        </PAccordion>
      </div>
    </li>
  );
}

export default function CheckList({ checks }: { checks: TokenCheck[] }) {
  const order = { bad: 0, warn: 1, unknown: 2, good: 3 } as const;
  const sorted = [...checks].sort((a, b) => order[a.status] - order[b.status]);
  return (
    <ul className="flex flex-col gap-static-sm">
      {sorted.map((c) => (
        <CheckRow key={c.id} check={c} />
      ))}
    </ul>
  );
}
