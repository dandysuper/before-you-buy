import { PTag } from '@porsche-design-system/components-react';
import type { Level } from '../lib/api';
import { levelMeta } from '../lib/verdict';

export default function VerdictTag({ level }: { level: Level }) {
  const m = levelMeta[level];
  return (
    <PTag variant={m.variant} icon={m.icon} compact className="shrink-0">
      {m.label}
    </PTag>
  );
}
