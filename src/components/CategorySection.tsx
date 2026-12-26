import { useDroppable } from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  GripVertical,
  LayoutGrid,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Bookmark, Category } from '../types/bookmark';
import { BookmarkTile } from './BookmarkTile';

interface CategorySectionProps {
  category: Category;
  bookmarks: Bookmark[];
  onAddLink: (categoryId: string) => void;
  onBrowseCategory: (category: Category) => void;
  onEditLink: (bookmark: Bookmark) => void;
  onDeleteLink: (id: string) => void;
  onRenameCategory: (category: Category) => void;
  onDeleteCategory: (id: string) => void;
  onMoveCategory: (categoryId: string, direction: 'up' | 'down') => void;
  onPopupBlocked: (urls: string[]) => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  disableCategorySort?: boolean;
  isSearching?: boolean;
}

export function CategorySection({
  category,
  bookmarks,
  onAddLink,
  onBrowseCategory,
  onEditLink,
  onDeleteLink,
  onRenameCategory,
  onDeleteCategory,
  onMoveCategory,
  onPopupBlocked,
  canMoveUp,
  canMoveDown,
  disableCategorySort = false,
  isSearching = false,
}: CategorySectionProps) {
  const sortId = `cat-sort:${category.id}`;
  const {
    attributes: sortAttributes,
    listeners: sortListeners,
    setNodeRef: setSortNodeRef,
    transform: sortTransform,
    transition: sortTransition,
    isDragging: isCategoryDragging,
  } = useSortable({
    id: sortId,
    disabled: disableCategorySort,
    data: {
      type: 'category-section',
      category,
    },
  });

  const droppableId = `category-drop:${category.id}`;
  const { setNodeRef: setDropNodeRef, isOver } = useDroppable({
    id: droppableId,
    data: {
      type: 'category',
      categoryId: category.id,
    },
  });

  const sectionStyle: React.CSSProperties = {
    transform: CSS.Translate.toString(sortTransform),
    transition: sortTransition,
    opacity: isCategoryDragging ? 0.4 : 1,
  };

  const handleOpenAll = () => {
    const openViaAnchor = (url: string) => {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
    };

    if (bookmarks.length === 0) return;

    // Open the first tab via a synchronous anchor dispatch with noopener/noreferrer
    openViaAnchor(bookmarks[0].url);

    // For remaining tabs, open synchronously and check window.open without `noopener`
    // in the features string (since `noopener` forces browsers to return null even on success).
    let blockedCount = 0;
    for (let i = 1; i < bookmarks.length; i += 1) {
      const url = bookmarks[i].url;
      const win = window.open(url, '_blank');
      if (win) {
        try {
          win.opener = null;
        } catch {
          // Cross-origin opener clearing fallback
        }
      } else {
        blockedCount += 1;
        openViaAnchor(url);
      }
    }

    if (blockedCount > 0) {
      onPopupBlocked(bookmarks.map((bm) => bm.url));
    }
  };

  return (
    <section
      ref={setSortNodeRef}
      style={sectionStyle}
      aria-labelledby={`heading-${category.id}`}
      className="group/section"
    >
      {/* Section Header */}
      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2 gap-y-2 mb-4 sm:mb-5 pb-2.5 border-b border-border-hairline">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          {!disableCategorySort && (
            <button
              type="button"
              {...sortAttributes}
              {...sortListeners}
              aria-label={`Drag to reorder ${category.name}`}
              title="Drag to reorder"
              className="flex items-center justify-center w-5 h-6 -ml-1 rounded text-text-tertiary/60 hover:text-text-primary hover:bg-surface-subtle cursor-grab active:cursor-grabbing opacity-60 sm:opacity-0 sm:group-hover/section:opacity-100 focus:opacity-100 transition-all shrink-0 touch-none"
            >
              <GripVertical className="w-3.5 h-3.5" />
            </button>
          )}
          <h2
            id={`heading-${category.id}`}
            className="text-[15px] font-semibold tracking-[-0.015em] text-text-primary truncate"
          >
            {category.name}
          </h2>
          <span className="text-[12px] font-medium text-text-tertiary tabular-nums ml-1">
            {bookmarks.length}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!disableCategorySort && (canMoveUp || canMoveDown) && (
            <div className="flex items-center gap-0.5 mr-0.5 opacity-70 sm:opacity-0 sm:group-hover/section:opacity-100 focus-within:opacity-100 transition-opacity">
              <button
                type="button"
                disabled={!canMoveUp}
                onClick={() => onMoveCategory(category.id, 'up')}
                aria-label={`Move ${category.name} up`}
                title="Move up"
                className="flex items-center justify-center w-6 h-6 rounded-md text-text-tertiary hover:text-text-primary hover:bg-surface-subtle disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!canMoveDown}
                onClick={() => onMoveCategory(category.id, 'down')}
                aria-label={`Move ${category.name} down`}
                title="Move down"
                className="flex items-center justify-center w-6 h-6 rounded-md text-text-tertiary hover:text-text-primary hover:bg-surface-subtle disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => onBrowseCategory(category)}
            className="inline-flex items-center gap-1 sm:gap-1.5 h-7 px-2 sm:px-2.5 rounded-lg text-[12px] font-medium text-text-secondary dark:text-[#D6CFC7] hover:text-brand hover:bg-brand-tint transition-colors"
            title={`Browse curated apps for ${category.name}`}
          >
            <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
            <span>Browse</span>
          </button>
          {bookmarks.length > 0 && (
            <button
              type="button"
              onClick={handleOpenAll}
              className="inline-flex items-center gap-1 h-7 px-2 sm:px-2.5 rounded-lg text-[12px] font-medium text-text-secondary dark:text-[#D6CFC7] hover:text-brand hover:bg-brand-tint transition-colors whitespace-nowrap"
            >
              <span>Open All</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onRenameCategory(category)}
            aria-label={`Rename ${category.name}`}
            title="Rename category"
            className="flex items-center justify-center w-7 h-7 rounded-lg text-text-tertiary hover:text-text-primary hover:bg-surface-subtle transition-colors opacity-70 sm:opacity-0 sm:group-hover/section:opacity-100 focus:opacity-100"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteCategory(category.id)}
            aria-label={`Delete ${category.name}`}
            title="Delete category"
            className="flex items-center justify-center w-7 h-7 rounded-lg text-text-tertiary hover:text-red-600 dark:hover:text-red-400 hover:bg-surface-subtle transition-colors opacity-70 sm:opacity-0 sm:group-hover/section:opacity-100 focus:opacity-100"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Responsive Squircle Tile Grid */}
      <div
        ref={setDropNodeRef}
        className={`grid grid-cols-3 min-[400px]:grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-9 gap-x-2.5 min-[400px]:gap-x-3 sm:gap-x-4 gap-y-5 sm:gap-y-6 justify-items-center sm:justify-items-start rounded-2xl p-1 -m-1 transition-colors ${
          isOver ? 'bg-surface-subtle/60 ring-1 ring-border-strong' : ''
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
              disableDrag={isSearching}
            />
          ))}
        </SortableContext>

        {!isSearching && (
          <button
            type="button"
            onClick={() => onAddLink(category.id)}
            aria-label={`Add link to ${category.name}`}
            className="group flex flex-col items-center gap-2 sm:gap-2.5 w-full max-w-[92px] outline-none"
          >
            <span className="squircle-add flex items-center justify-center text-text-tertiary group-hover:text-brand">
              <Plus className="w-5 h-5 stroke-[1.75]" />
            </span>
            <span className="text-[13px] font-medium leading-tight text-text-tertiary group-hover:text-brand transition-colors">
              Add Link
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
