type IconName = 'search' | 'card' | 'star' | 'star-filled';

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

function NavIcon({ name, active }: { name: IconName; active: boolean }) {
  const sw = active ? 2.1 : 1.85;
  if (name === 'search') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="6.5" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? '0.14' : '0'} stroke="currentColor" strokeWidth={sw} />
        <path d="M15.5 15.5 20 20" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" />
      </svg>
    );
  }
  if (name === 'card') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="6" width="18" height="13" rx="3.5" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? '0.14' : '0'} stroke="currentColor" strokeWidth={sw} />
        <path d="M3 10h18" stroke="currentColor" strokeWidth={sw} />
        <circle cx="16.5" cy="14.5" r="1.4" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3.5l2.62 5.31 5.86.85-4.24 4.13 1 5.84L12 16.87l-5.24 2.76 1-5.84-4.24-4.13 5.86-.85L12 3.5Z"
        fill={name === 'star-filled' ? 'currentColor' : 'none'}
        fillOpacity={name === 'star-filled' ? '0.2' : '0'}
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinejoin="round"
      />
    </svg>
  );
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
                className={`pressable w-full h-full min-h-[44px] rounded-[18px] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  selected
                    ? 'bg-white/90 text-glass-primary-deep shadow-[0_4px_14px_-6px_rgba(37,99,235,0.32),0_1px_0_rgba(255,255,255,0.95)_inset]'
                    : 'text-ink-soft hover:text-ink'
                }`}
              >
                <NavIcon name={selected ? d.activeIcon : d.icon} active={selected} />
                <span className={`text-[12px] leading-tight ${selected ? 'font-semibold' : 'font-medium'}`}>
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
