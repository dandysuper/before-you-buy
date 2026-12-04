export default function Attribution({ className = '' }: { className?: string }) {
  return (
    <p className={`text-[13px] leading-snug text-ink-soft flex items-center gap-1 flex-wrap ${className}`}>
      <span>Powered by</span>
      <a
        href="https://www.coingecko.com/en/api"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center min-h-[28px] font-semibold text-glass-primary-deep underline decoration-glass-primary/45 underline-offset-2 hover:decoration-glass-primary rounded-sm"
      >
        CoinGecko API
      </a>
    </p>
  );
}
