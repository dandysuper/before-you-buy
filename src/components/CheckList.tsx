import { useId, useState } from 'react';
import type { CheckStatus, TokenCheck } from '../lib/api';
import { statusMeta } from '../lib/verdict';

const badgeStyle: Record<CheckStatus, string> = {
  good: 'bg-emerald-500/15 border-emerald-700/20 text-glass-ok',
  warn: 'bg-amber-400/25 border-amber-700/25 text-glass-warn',
  bad: 'bg-red-500/15 border-red-700/20 text-glass-bad',
  unknown: 'bg-slate-500/12 border-slate-600/20 text-ink-soft',
};

function StatusIcon({ status, label }: { status: CheckStatus; label: string }) {
  if (status === 'good') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" role="img" aria-label={label}>
        <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="2" />
        <path d="M8.5 12.2l2.3 2.3 4.8-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (status === 'warn') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" role="img" aria-label={label}>
        <path d="M12 3.8 21 19.5H3L12 3.8Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <path d="M12 10v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="16.8" r="1.1" fill="currentColor" />
      </svg>
    );
  }
  if (status === 'bad') {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" role="img" aria-label={label}>
        <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="2" />
        <path d="M12 8v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="16.2" r="1.15" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" role="img" aria-label={label}>
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="2" />
      <path d="M9.6 9.4a2.5 2.5 0 0 1 4.6 1.2c0 1.5-2.2 1.8-2.2 3.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="16.8" r="1.1" fill="currentColor" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
    >
      <path d="M6 9.5 12 15.5 18 9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckRow({ check }: { check: TokenCheck }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const m = statusMeta[check.status];
  return (
    <li className="glass rounded-[20px] p-4 flex flex-col gap-3">
      <div className="flex gap-3 items-start">
        <span className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${badgeStyle[check.status]}`}>
          <StatusIcon status={check.status} label={m.label} />
        </span>
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <h3 className="text-[16px] leading-snug font-semibold text-ink">{check.title}</h3>
          <p className="text-[15px] leading-relaxed text-ink-soft">{check.summary}</p>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={panelId}
          className="pressable w-full min-h-[44px] px-3.5 py-2 rounded-[14px] glass-inset flex items-center justify-between gap-2 text-[14px] font-semibold text-glass-primary-deep cursor-pointer hover:bg-white/75"
        >
          <span>What does this mean?</span>
          <ChevronIcon open={open} />
        </button>
        {open && (
          <div id={panelId} className="px-2 pt-0.5 pb-1 rise-in">
            <p className="text-[14px] leading-relaxed text-ink-soft">{check.explainer}</p>
          </div>
        )}
      </div>
    </li>
  );
}

export default function CheckList({ checks }: { checks: TokenCheck[] }) {
  const order = { bad: 0, warn: 1, unknown: 2, good: 3 } as const;
  const sorted = [...checks].sort((a, b) => order[a.status] - order[b.status]);
  return (
    <ul className="flex flex-col gap-3">
      {sorted.map((c) => (
        <CheckRow key={c.id} check={c} />
      ))}
    </ul>
  );
}
