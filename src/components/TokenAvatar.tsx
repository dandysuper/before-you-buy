interface Props {
  image: string | null;
  symbol: string;
  size?: 'xs' | 'sm' | 'lg';
}

const sizes = { xs: 'w-static-md h-static-md', sm: 'w-static-lg h-static-lg', lg: 'w-static-xl h-static-xl' };

export default function TokenAvatar({ image, symbol, size = 'sm' }: Props) {
  const dims = sizes[size];
  if (image) {
    return <img src={image} alt="" className={`${dims} rounded-full object-cover bg-surface shrink-0`} loading="lazy" />;
  }
  return (
    <span className={`${dims} rounded-full bg-surface text-contrast-high prose-text-xs flex items-center justify-center shrink-0`} aria-hidden="true">
      {symbol.slice(0, 2).toUpperCase() || '?'}
    </span>
  );
}
