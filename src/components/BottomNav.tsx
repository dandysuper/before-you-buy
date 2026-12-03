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

export default function BottomNav({ destinations, active, onSelect }: Props) {
  return (
    <nav
      aria-label="Main"
      className="sm:hidden fixed inset-x-0 bottom-0 z-20 bg-surface border-t border-contrast-low pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid h-[80px]" style={{ gridTemplateColumns: `repeat(${destinations.length}, 1fr)` }}>
        {destinations.map((d, i) => {
          const selected = i === active;
          return (
            <li key={d.label}>
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-current={selected ? 'page' : undefined}
                className="w-full h-full flex flex-col items-center justify-center gap-static-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-focus focus-visible:-outline-offset-4"
              >
                <span
                  className={`w-[64px] h-[32px] rounded-full flex items-center justify-center transition-colors duration-(--transition-duration-short) ${selected ? 'bg-contrast-low' : ''}`}
                >
                  <PIcon name={selected ? d.activeIcon : d.icon} size="small" color={selected ? 'primary' : 'contrast-high'} />
                </span>
                <span className={`prose-text-xs ${selected ? 'text-primary font-semibold' : 'text-contrast-high'}`}>{d.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
