import { useDroppable } from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable';
import {
  LayoutGrid,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Bookmark, Category } from '../types/bookmark';
import { getDuplicateKey } from '../data/curatedCatalog';
import { BookmarkTile } from './BookmarkTile';

interface CategorySectionProps {
  category: Category;
  bookmarks: Bookmark[];
  onAddLink: (categoryId: string) => void;
  onBrowseCategory: (category: Category) => void;
  onEditLink: (bookmark: Bookmark) => void;
  onDeleteLink: (id: string) => void;
  onToggleQuickPick: (bookmark: Bookmark) => void;
  quickPickUrlKeys: Set<string>;
  onRenameCategory: (category: Category) => void;
  onDeleteCategory: (id: string) => void;
  isSearching?: boolean;
  compactHeader?: boolean;
}

export function CategorySection({
  category,
  bookmarks,
  onAddLink,
  onBrowseCategory,
  onEditLink,
  onDeleteLink,
  onToggleQuickPick,
  quickPickUrlKeys,
  onRenameCategory,
  onDeleteCategory,
  isSearching = false,
  compactHeader = false,
}: CategorySectionProps) {
  const isQuickPicksCategory =
    category.id === 'cat-quick-picks' ||
    category.name.trim().toLowerCase() === 'quick picks';
  const droppableId = `category-drop:${category.id}`;
  const { setNodeRef: setDropNodeRef, isOver } = useDroppable({
    id: droppableId,
    data: {
      type: 'category',
      categoryId: category.id,
    },
  });

  return (
    <section
      aria-labelledby={`heading-${category.id}`}
      className={compactHeader ? 'w-full' : 'workspace-card rounded-[18px] p-5 sm:p-7'}
    >
      {compactHeader ? (
        <div className="flex items-center justify-between gap-4 mb-5 pb-2.5 border-b border-border-hairline">
          <div className="flex items-center gap-2 min-w-0">
            <h2
              id={`heading-${category.id}`}
              className="text-[16px] font-semibold tracking-[-0.015em] text-text-primary leading-snug break-words"
            >
              {category.name}
            </h2>
            <span className="text-[12px] font-medium text-text-tertiary tabular-nums shrink-0">
              {bookmarks.length}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between mb-7 pb-5 border-b border-border-hairline">
          <div className="min-w-0">
            <div className="flex items-baseline gap-3 flex-wrap">
              <h1
                id={`heading-${category.id}`}
                className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.03em] text-text-primary leading-tight break-words"
              >
                {category.name}
              </h1>
              <span className="text-[12px] font-medium text-text-tertiary tabular-nums px-2 py-0.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] border border-border-hairline">
                {bookmarks.length} {bookmarks.length === 1 ? 'link' : 'links'}
              </span>
            </div>
            <p className="mt-1 text-[13px] text-text-tertiary">
              Opens instantly in a new tab &bull; Zero raw URLs visible
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onBrowseCategory(category)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[10px] bg-black/[0.03] dark:bg-[#1A1A1E] border border-border-hairline text-[13px] font-medium text-text-primary hover:bg-surface-hover hover:border-border-strong transition-colors"
              title={`Browse curated apps for ${category.name}`}
            >
              <LayoutGrid className="w-[15px] h-[15px] text-text-secondary shrink-0" />
              <span>Browse</span>
            </button>

            <button
              type="button"
              onClick={() => onRenameCategory(category)}
              aria-label={`Rename ${category.name}`}
              title="Rename category"
              className="flex items-center justify-center w-9 h-9 rounded-[10px] bg-black/[0.03] dark:bg-[#1A1A1E] border border-border-hairline text-text-secondary hover:text-text-primary hover:bg-surface-hover hover:border-border-strong transition-colors"
            >
              <Pencil className="w-[15px] h-[15px]" />
            </button>

            <button
              type="button"
              onClick={() => onDeleteCategory(category.id)}
              aria-label={`Delete ${category.name}`}
              title="Delete category"
              className="flex items-center justify-center w-9 h-9 rounded-[10px] bg-black/[0.03] dark:bg-[#1A1A1E] border border-border-hairline text-text-secondary hover:text-red-600 dark:hover:text-red-400 hover:border-red-500/40 transition-colors"
            >
              <Trash2 className="w-[15px] h-[15px]" />
            </button>
          </div>
        </div>
      )}

      {/* Spacious Squircle App Grid */}
      <div
        ref={setDropNodeRef}
        className={`grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-x-4 sm:gap-x-6 lg:gap-x-7 gap-y-6 sm:gap-y-8 justify-items-center sm:justify-items-start rounded-2xl p-2 -m-2 transition-colors ${
          isOver ? 'bg-black/[0.03] dark:bg-white/[0.04] ring-1 ring-border-strong' : ''
        }`}
      >
        <SortableContext
          items={bookmarks.map((b) => b.id)}
          strategy={rectSortingStrategy}
        >
          {bookmarks.map((bookmark) => (
            <BookmarkTile
              key={bookmark.id}
              bookmark={bookmark}
              onEdit={onEditLink}
              onDelete={onDeleteLink}
              onToggleQuickPick={onToggleQuickPick}
              isInQuickPicks={quickPickUrlKeys.has(getDuplicateKey(bookmark.url))}
              isQuickPicksCategory={isQuickPicksCategory}
              disableDrag={isSearching}
            />
          ))}
        </SortableContext>

        {!isSearching && (
          <button
            type="button"
            onClick={() => onAddLink(category.id)}
            aria-label={`Add link to ${category.name}`}
            className="group flex flex-col items-center gap-2.5 w-full max-w-[112px] outline-none"
          >
            <span className="squircle-add flex items-center justify-center text-text-tertiary group-hover:text-text-primary">
              <Plus className="w-6 h-6 stroke-[1.75]" />
            </span>
            <span className="text-[13px] sm:text-[13.5px] font-medium leading-tight text-text-tertiary group-hover:text-text-primary transition-colors">
              Add Link
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
