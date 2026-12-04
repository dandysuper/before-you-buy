import type { Level } from '../lib/api';
import { levelMeta } from '../lib/verdict';

const tone: Record<Level, string> = {
  ok: 'bg-emerald-500/15 border-emerald-700/20 text-glass-ok',
  careful: 'bg-amber-400/25 border-amber-700/25 text-glass-warn',
  risky: 'bg-red-500/15 border-red-700/20 text-glass-bad',
};

function VerdictGlyph({ level }: { level: Level }) {
  if (level === 'ok') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="2" />
        <path d="M8.5 12.2l2.3 2.3 4.8-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (level === 'careful') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3.8 21 19.5H3L12 3.8Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <path d="M12 10v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="16.8" r="1" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="2" />
      <path d="M12 8v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="16.2" r="1.1" fill="currentColor" />
    </svg>
  );
}

export default function VerdictTag({ level }: { level: Level }) {
  const m = levelMeta[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[12px] font-semibold whitespace-nowrap shrink-0 ${tone[level]}`}
    >
      <VerdictGlyph level={level} />
      {m.label}
    </span>
  );
}
