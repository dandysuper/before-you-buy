import { PHeading, PIcon, PText } from '@porsche-design-system/components-react';
import type { PIconProps } from '@porsche-design-system/components-react';

const steps: { icon: NonNullable<PIconProps['name']>; title: string; text: string }[] = [
  { icon: 'paste', title: 'Paste a token address', text: 'Copy the address from wherever you saw the token, or pick one that is trending right now.' },
  { icon: 'search', title: 'We check the live data', text: 'We look at who owns it, how easy it is to sell, recent trading and hidden creator powers, using CoinGecko market data.' },
  { icon: 'success', title: 'Get a clear answer', text: 'You get one simple verdict with the reasons in everyday words, before you spend a cent.' },
];

export default function HowItWorks() {
  return (
    <section className="flex flex-col gap-fluid-sm" id="how-it-works">
      <PHeading size="large" tag="h2">How it works</PHeading>
      <ol className="grid grid-cols-1 sm:grid-cols-3 gap-fluid-sm">
        {steps.map((s, i) => (
          <li key={s.title} className="bg-surface rounded-lg p-fluid-md flex flex-col gap-static-sm">
            <div className="flex items-center gap-static-sm">
              <span className="w-static-lg h-static-lg rounded-full bg-canvas flex items-center justify-center">
                <PIcon name={s.icon} size="small" />
              </span>
              <PText size="x-small" color="contrast-medium" tag="span">Step {i + 1}</PText>
            </div>
            <PText size="medium" weight="semi-bold">{s.title}</PText>
            <PText size="small" color="contrast-high">{s.text}</PText>
          </li>
        ))}
      </ol>
    </section>
  );
}
