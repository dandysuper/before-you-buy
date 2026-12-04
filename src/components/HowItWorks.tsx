function StepIcon({ kind }: { kind: 'paste' | 'search' | 'check' }) {
  if (kind === 'paste') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="6" y="5" width="12" height="15" rx="3" stroke="currentColor" strokeWidth="1.9" />
        <path d="M9.5 5V4.2A1.7 1.7 0 0 1 11.2 2.5h1.6a1.7 1.7 0 0 1 1.7 1.7V5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M9.5 11h5M9.5 15h3.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'search') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="6.2" stroke="currentColor" strokeWidth="1.9" />
        <path d="M15.3 15.3 20 20" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.9" />
      <path d="M8.5 12.2l2.3 2.3 4.8-5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const steps: { icon: 'paste' | 'search' | 'check'; title: string; text: string }[] = [
  { icon: 'paste', title: 'Paste a token address', text: 'Copy the address from wherever you saw the token, or pick one that is trending right now.' },
  { icon: 'search', title: 'We check the live data', text: 'We look at who owns it, how easy it is to sell, recent trading and hidden creator powers, using CoinGecko market data.' },
  { icon: 'check', title: 'Get a clear answer', text: 'You get one simple verdict with the reasons in everyday words, before you spend a cent.' },
];

export default function HowItWorks() {
  return (
    <section className="flex flex-col gap-3" id="how-it-works">
      <h2 className="text-[22px] leading-snug font-semibold tracking-tight text-ink px-1">How it works</h2>
      <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {steps.map((s, i) => (
          <li key={s.title} className="glass rounded-[22px] p-5 flex flex-col gap-2.5">
            <div className="flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-[14px] glass-inset text-glass-primary-deep flex items-center justify-center shrink-0">
                <StepIcon kind={s.icon} />
              </span>
              <span className="text-[12px] font-semibold uppercase tracking-wide text-glass-primary-deep">Step {i + 1}</span>
            </div>
            <h3 className="text-[17px] leading-snug font-semibold text-ink">{s.title}</h3>
            <p className="text-[15px] leading-relaxed text-ink-soft">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
