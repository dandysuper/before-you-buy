interface Props {
  image: string | null;
  symbol: string;
  size?: 'xs' | 'sm' | 'lg';
}

const sizes = {
  xs: 'w-5 h-5 text-[10px]',
  sm: 'w-9 h-9 text-[12px]',
  lg: 'w-14 h-14 text-[16px]',
};

export default function TokenAvatar({ image, symbol, size = 'sm' }: Props) {
  const dims = sizes[size];
  if (image) {
    return (
      <img
        src={image}
        alt=""
        className={`${dims} rounded-full object-cover bg-white/80 ring-1 ring-white/90 shadow-[0_2px_8px_-4px_rgba(15,23,42,0.22)] shrink-0`}
        loading="lazy"
      />
    );
  }
  return (
    <span
      className={`${dims} rounded-full bg-white/80 ring-1 ring-white/90 text-ink-soft font-semibold flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      {symbol.slice(0, 2).toUpperCase() || '?'}
    </span>
  );
}
