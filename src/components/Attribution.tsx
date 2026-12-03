import { PLinkPure, PText } from '@porsche-design-system/components-react';

export default function Attribution({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-static-xs flex-wrap ${className}`}>
      <PText size="x-small" color="contrast-medium" tag="span">
        Data provided by
      </PText>
      <PLinkPure href="https://www.coingecko.com/en/api" target="_blank" rel="noopener noreferrer" size="x-small" icon="external" alignLabel="start">
        CoinGecko
      </PLinkPure>
    </div>
  );
}
