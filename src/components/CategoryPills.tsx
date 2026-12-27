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
            ? 'bg-accent text-accent-text border-transparent hover:bg-blue-600 hover:text-white'
            : 'bg-white dark:bg-[#101423] text-slate-600 dark:text-[#94A3B8] border-slate-200 dark:border-[#1E2644] hover:text-slate-900 hover:bg-slate-50 hover:border-blue-400/50 dark:hover:bg-[#161C33] dark:hover:text-[#F1F5F9] dark:hover:border-blue-500/40'
        }`}
      >
        <span>All</span>
        <span
          className={`text-[11.5px] tabular-nums ${
            selectedCategoryId === 'all' ? 'opacity-80' : 'text-text-tertiary'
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
                ? 'bg-accent text-accent-text border-transparent hover:bg-blue-600 hover:text-white'
                : 'bg-white dark:bg-[#101423] text-slate-600 dark:text-[#94A3B8] border-slate-200 dark:border-[#1E2644] hover:text-slate-900 hover:bg-slate-50 hover:border-blue-400/50 dark:hover:bg-[#161C33] dark:hover:text-[#F1F5F9] dark:hover:border-blue-500/40'
            }`}
          >
            <span>{cat.name}</span>
            <span
              className={`text-[11.5px] tabular-nums ${
                active ? 'opacity-80' : 'text-text-tertiary'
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
