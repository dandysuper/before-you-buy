import { PIcon } from '@porsche-design-system/components-react';
import type { PIconProps } from '@porsche-design-system/components-react';

type IconName = NonNullable<PIconProps['name']>;

export interface NavDestination {
  label: string;
  icon: IconName;
  activeIcon: IconName;
}

interface Props {
  destinations: NavDestination[];
  active: number;
  onSelect: (index: number) => void;
}

/** Floating glass tab bar (soft-glass design: detached from the edges, radius 20–24). */
export default function BottomNav({ destinations, active, onSelect }: Props) {
  return (
    <nav
      aria-label="Main"
      className="sm:hidden fixed inset-x-3 z-20 bottom-[calc(12px+env(safe-area-inset-bottom))]"
    >
      <ul
        className="glass-bar grid h-[68px] rounded-[24px] p-1.5"
        style={{ gridTemplateColumns: `repeat(${destinations.length}, 1fr)` }}
      >
        {destinations.map((d, i) => {
          const selected = i === active;
          return (
            <li key={d.label}>
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-current={selected ? 'page' : undefined}
                className={`pressable w-full h-full rounded-[18px] flex flex-col items-center justify-center gap-0.5 cursor-pointer focus-visible:outline-3 focus-visible:outline-glass-primary/60 ${
                  selected ? 'bg-white/80 shadow-[0_4px_12px_-6px_rgba(15,23,42,0.3)]' : ''
                }`}
              >
                <PIcon name={selected ? d.activeIcon : d.icon} size="small" color={selected ? 'primary' : 'contrast-high'} aria-hidden="true" />
                <span className={`text-[12px] leading-tight ${selected ? 'text-glass-primary-deep font-semibold' : 'text-ink-soft font-medium'}`}>
                  {d.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
