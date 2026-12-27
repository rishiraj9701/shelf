interface ShelfLogoProps {
  className?: string;
}

export function ShelfLogo({ className = 'w-6 h-6' }: ShelfLogoProps) {
  return (
    <img
      src="/logo.png"
      alt="Shelf"
      width={24}
      height={24}
      draggable={false}
      className={`${className} object-contain select-none shrink-0 invert dark:invert-0`}
    />
  );
}
