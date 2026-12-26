import type { Bookmark, Category } from '../types/bookmark';

interface CategoryPillsProps {
  categories: Category[];
  bookmarks: Bookmark[];
  selectedCategoryId: string | 'all';
  onSelect: (categoryId: string | 'all') => void;
}

export function CategoryPills({
  categories,
  bookmarks,
  selectedCategoryId,
  onSelect,
}: CategoryPillsProps) {
  const countsByCategory = new Map<string, number>();
  for (const bm of bookmarks) {
    countsByCategory.set(bm.categoryId, (countsByCategory.get(bm.categoryId) ?? 0) + 1);
  }

  return (
    <nav
      aria-label="Filter by category"
      className="flex flex-nowrap items-center gap-2 overflow-x-auto no-scrollbar whitespace-nowrap -mx-4 px-4 sm:mx-0 sm:px-0 py-1"
    >
      <button
        type="button"
        onClick={() => onSelect('all')}
        className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors border ${
          selectedCategoryId === 'all'
            ? 'bg-accent text-accent-text border-transparent hover:bg-brand hover:text-white dark:hover:text-[#0B0908]'
            : 'bg-surface dark:bg-[#14110F] text-text-secondary dark:text-[#D6CFC7] border-border-hairline hover:text-text-primary hover:border-border-strong'
        }`}
      >
        <span>All</span>
        <span
          className={`text-[11.5px] tabular-nums ${
            selectedCategoryId === 'all' ? 'opacity-70' : 'text-text-tertiary'
          }`}
        >
          {bookmarks.length}
        </span>
      </button>

      {categories.map((cat) => {
        const count = countsByCategory.get(cat.id) ?? 0;
        const active = selectedCategoryId === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelect(cat.id)}
            className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors border ${
              active
                ? 'bg-accent text-accent-text border-transparent hover:bg-brand hover:text-white dark:hover:text-[#0B0908]'
                : 'bg-surface dark:bg-[#14110F] text-text-secondary dark:text-[#D6CFC7] border-border-hairline hover:text-text-primary hover:border-border-strong'
            }`}
          >
            <span>{cat.name}</span>
            <span
              className={`text-[11.5px] tabular-nums ${
                active ? 'opacity-70' : 'text-text-tertiary'
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
