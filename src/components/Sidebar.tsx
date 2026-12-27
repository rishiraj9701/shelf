import { useEffect } from 'react';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Code2,
  Folder,
  Github,
  GripVertical,
  Layers,
  Palette,
  PanelLeft,
  PlayCircle,
  Plus,
  Sparkles,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { Bookmark, Category } from '../types/bookmark';
import { ShelfLogo } from './ShelfLogo';

const GITHUB_URL = 'https://github.com/rishiraj9701/shelf';
const PORTFOLIO_URL = 'https://rishirajshukla.in';

export function getCategoryIcon(category: Category): LucideIcon {
  const key = `${category.id} ${category.name}`.toLowerCase();
  if (key.includes('quick') || key.includes('pick') || key.includes('pin') || key.includes('fav')) return Zap;
  if (key.includes('ai') || key.includes('llm') || key.includes('gpt')) return Sparkles;
  if (key.includes('dev') || key.includes('code') || key.includes('engineer')) return Code2;
  if (key.includes('job') || key.includes('career') || key.includes('work') || key.includes('hire')) return Briefcase;
  if (key.includes('design') || key.includes('inspir') || key.includes('ui') || key.includes('art')) return Palette;
  if (key.includes('media') || key.includes('daily') || key.includes('video') || key.includes('music')) return PlayCircle;
  if (key.includes('productiv') || key.includes('tool')) return Layers;
  if (key.includes('read') || key.includes('doc') || key.includes('note') || key.includes('learn')) return BookOpen;
  return Folder;
}

interface SidebarShelfItemProps {
  category: Category;
  count: number;
  isActive: boolean;
  isDropTarget: boolean;
  isCollapsed: boolean;
  onSelect: (categoryId: string) => void;
}

function SidebarShelfItem({
  category,
  count,
  isActive,
  isDropTarget,
  isCollapsed,
  onSelect,
}: SidebarShelfItemProps) {
  const sortId = `sidebar-cat:${category.id}`;
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: sortId,
    data: {
      type: 'category-section',
      category,
    },
  });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.45 : 1,
  };

  const Icon = getCategoryIcon(category);

  if (isCollapsed) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="flex justify-center"
      >
        <button
          type="button"
          {...attributes}
          {...listeners}
          onClick={() => onSelect(category.id)}
          aria-current={isActive ? 'page' : undefined}
          aria-label={category.name}
          title={`${category.name} (${count})`}
          className={`flex items-center justify-center w-10 h-10 rounded-[11px] border transition-all duration-150 touch-none ${
            isDropTarget
              ? 'border-black/40 dark:border-white/50 bg-black/[0.06] dark:bg-white/[0.10] ring-1 ring-black/20 dark:ring-white/30'
              : isActive
                ? 'sidebar-item-active'
                : 'border-transparent text-[#666670] dark:text-[#7E7E87] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] hover:text-text-primary'
          }`}
        >
          <Icon
            className={`w-[18px] h-[18px] shrink-0 transition-colors duration-150 ${
              isActive ? 'text-[#09090B] dark:text-white' : ''
            }`}
            strokeWidth={isActive ? 2 : 1.75}
          />
        </button>
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex items-center gap-1.5 w-full px-2.5 py-2.5 rounded-[11px] border transition-all duration-150 ${
        isDropTarget
          ? 'border-black/40 dark:border-white/50 bg-black/[0.06] dark:bg-white/[0.10] ring-1 ring-black/20 dark:ring-white/30'
          : isActive
            ? 'sidebar-item-active'
            : 'border-transparent text-text-secondary hover:bg-black/[0.04] dark:hover:bg-white/[0.045] hover:text-text-primary'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(category.id)}
        aria-current={isActive ? 'page' : undefined}
        className="flex items-center gap-2.5 flex-1 min-w-0 text-left rounded-lg focus-visible:outline-none"
      >
        <Icon
          className={`w-[17px] h-[17px] shrink-0 transition-colors duration-150 ${
            isActive
              ? 'text-[#09090B] dark:text-white'
              : 'text-[#666670] dark:text-[#7E7E87] group-hover:text-text-primary'
          }`}
          strokeWidth={isActive ? 2 : 1.75}
        />
        <span
          className={`flex-1 min-w-0 text-[13.5px] leading-snug break-words tracking-[-0.01em] transition-colors duration-150 ${
            isActive
              ? 'font-medium text-[#09090B] dark:text-white'
              : 'font-normal'
          }`}
        >
          {category.name}
        </span>
        <span
          className={`text-[11px] font-medium tabular-nums px-1.5 py-0.5 rounded-md shrink-0 transition-colors duration-150 ${
            isActive
              ? 'bg-black/[0.09] text-[#09090B] dark:bg-white/[0.12] dark:text-white'
              : 'bg-black/[0.04] dark:bg-white/[0.05] text-text-tertiary group-hover:text-text-secondary'
          }`}
        >
          {count}
        </span>
      </button>

      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Drag to reorder ${category.name}`}
        title="Drag to reorder"
        className={`flex items-center justify-center w-5 h-6 -mr-1 rounded-md shrink-0 cursor-grab active:cursor-grabbing touch-none transition-all duration-150 ${
          isActive
            ? 'text-black/40 hover:text-black/80 dark:text-white/40 dark:hover:text-white/90'
            : 'text-text-tertiary/40 opacity-60 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 hover:text-text-primary'
        }`}
      >
        <GripVertical className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

interface SidebarProps {
  categories: Category[];
  bookmarks: Bookmark[];
  activeCategoryId: string | null;
  dropTargetCategoryId: string | null;
  isOpenMobile: boolean;
  isCollapsedDesktop: boolean;
  onCloseMobile: () => void;
  onToggleCollapseDesktop: () => void;
  onSelectCategory: (categoryId: string) => void;
  onAddCategory: () => void;
}

export function Sidebar({
  categories,
  bookmarks,
  activeCategoryId,
  dropTargetCategoryId,
  isOpenMobile,
  isCollapsedDesktop,
  onCloseMobile,
  onToggleCollapseDesktop,
  onSelectCategory,
  onAddCategory,
}: SidebarProps) {
  const countsByCategory = new Map<string, number>();
  for (const bm of bookmarks) {
    countsByCategory.set(bm.categoryId, (countsByCategory.get(bm.categoryId) ?? 0) + 1);
  }

  useEffect(() => {
    if (!isOpenMobile) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpenMobile, onCloseMobile]);

  const handleSelect = (categoryId: string) => {
    onSelectCategory(categoryId);
    onCloseMobile();
  };

  const isCompact = isCollapsedDesktop && !isOpenMobile;

  const sidebarContent = (
    <div className="relative flex flex-col h-full bg-outer text-text-primary">
      {/* Subtle dot-matrix texture behind top brand header */}
      <div
        aria-hidden="true"
        className="sidebar-dot-pattern absolute top-0 left-0 right-0 h-44 pointer-events-none overflow-hidden"
      />

      {/* Top Brand Header */}
      <div
        className={`relative h-16 flex items-center shrink-0 ${
          isCompact ? 'justify-center px-0' : 'justify-between px-5'
        }`}
      >
        {isCompact ? (
          <button
            type="button"
            onClick={onToggleCollapseDesktop}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="flex items-center justify-center w-10 h-10 rounded-[11px] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors"
          >
            <ShelfLogo className="h-6 w-6" />
          </button>
        ) : (
          <>
            <div className="flex items-center gap-2.5 select-none">
              <ShelfLogo className="h-6 w-6" />
              <span className="text-[19px] font-semibold tracking-[-0.03em] leading-none text-text-primary">
                Shelf
              </span>
            </div>

            {/* Desktop Collapse Button */}
            <button
              type="button"
              onClick={onToggleCollapseDesktop}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="hidden md:flex items-center justify-center w-7 h-7 rounded-lg text-text-tertiary hover:text-text-primary hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors"
            >
              <PanelLeft className="w-[17px] h-[17px]" strokeWidth={1.75} />
            </button>

            {/* Mobile Close Button */}
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="md:hidden flex items-center justify-center w-8 h-8 rounded-lg text-text-secondary hover:text-text-primary hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* Section Label (hidden when collapsed to icon rail) */}
      {!isCompact && (
        <div className="relative px-5 pt-2 pb-2 shrink-0">
          <p className="text-[10.5px] font-medium uppercase tracking-[0.09em] text-text-tertiary select-none">
            Shelves &bull; Drag to reorder
          </p>
        </div>
      )}

      {/* Category List (independently scrollable) */}
      <nav
        aria-label="Shelves"
        className={`relative flex-1 overflow-y-auto pb-4 no-scrollbar ${
          isCompact ? 'px-0 pt-2 space-y-1.5' : 'px-3 space-y-1'
        }`}
      >
        <SortableContext
          items={categories.map((c) => `sidebar-cat:${c.id}`)}
          strategy={verticalListSortingStrategy}
        >
          {categories.map((category) => (
            <SidebarShelfItem
              key={category.id}
              category={category}
              count={countsByCategory.get(category.id) ?? 0}
              isActive={activeCategoryId === category.id}
              isDropTarget={dropTargetCategoryId === category.id}
              isCollapsed={isCompact}
              onSelect={handleSelect}
            />
          ))}
        </SortableContext>

        {isCompact ? (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={onAddCategory}
              aria-label="Add Category"
              title="Add Category"
              className="flex items-center justify-center w-10 h-10 rounded-[11px] border border-dashed border-black/15 dark:border-white/[0.14] text-text-tertiary hover:text-text-primary hover:border-black/30 dark:hover:border-white/30 hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-colors"
            >
              <Plus className="w-4 h-4 shrink-0" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              onAddCategory();
              onCloseMobile();
            }}
            className="mt-2.5 w-full flex items-center justify-center gap-1.5 h-9 px-3 rounded-[11px] border border-dashed border-black/15 dark:border-white/[0.12] text-[13px] font-medium text-text-tertiary hover:text-text-primary hover:border-black/30 dark:hover:border-white/25 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Add Category</span>
          </button>
        )}
      </nav>

      {/* Bottom Section: Promo Card + Profile */}
      <div className={`relative shrink-0 ${isCompact ? 'px-0 py-3' : 'px-3 pt-2 pb-3.5 space-y-3'}`}>
        {/* Feature Promo Card (expanded mode only) */}
        {!isCompact && (
          <div className="sidebar-promo-card relative overflow-hidden rounded-[16px] p-4">
            {/* Subtle sparkle dust overlay */}
            <div
              aria-hidden="true"
              className="sidebar-promo-sparkles absolute inset-0 pointer-events-none"
            />
            <div className="relative">
              <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-text-primary leading-tight">
                Free &amp; Open Source
              </h3>
              <p className="mt-1.5 text-[12px] leading-relaxed text-text-secondary">
                Private local-first bookmarks with zero signup or tracking.
              </p>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 h-9 px-3 rounded-[10px] bg-black/[0.06] dark:bg-white/[0.10] hover:bg-black/[0.11] dark:hover:bg-white/[0.16] border border-black/[0.10] dark:border-white/[0.16] text-[12.5px] font-medium text-text-primary backdrop-blur-sm transition-colors"
              >
                <Github className="w-3.5 h-3.5 shrink-0" />
                <span>Star on GitHub</span>
              </a>
            </div>
          </div>
        )}

        {/* Bottom Developer Credit Row */}
        {isCompact ? (
          <div className="flex justify-center pt-1">
            <a
              href={PORTFOLIO_URL}
              target="_blank"
              rel="noopener noreferrer"
              title="Developed by Rishi Raj Shukla"
              aria-label="Developed by Rishi Raj Shukla"
              className="flex items-center justify-center w-9 h-9 rounded-full bg-black/[0.07] dark:bg-white/[0.10] border border-black/[0.08] dark:border-white/[0.14] text-[11px] font-semibold tracking-tight text-text-primary hover:bg-black/[0.12] dark:hover:bg-white/[0.16] transition-colors"
            >
              RS
            </a>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 px-1.5 pt-1">
            <a
              href={PORTFOLIO_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Rishi Raj Shukla portfolio"
              className="flex items-center justify-center w-9 h-9 rounded-full bg-black/[0.07] dark:bg-white/[0.10] border border-black/[0.08] dark:border-white/[0.14] text-[11px] font-semibold tracking-tight text-text-primary hover:bg-black/[0.12] dark:hover:bg-white/[0.16] transition-colors shrink-0"
            >
              RS
            </a>
            <div className="min-w-0">
              <p className="text-[11px] text-text-tertiary leading-tight">
                Developed by
              </p>
              <a
                href={PORTFOLIO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group/author inline-flex items-center gap-1 text-[13px] font-medium text-text-primary hover:underline underline-offset-2 leading-tight truncate mt-0.5 transition-colors"
              >
                <span className="truncate">Rishi Raj Shukla</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-text-tertiary group-hover/author:text-text-primary shrink-0 transition-colors" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-[2px] md:hidden"
        />
      )}

      {/* Single Responsive Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[252px] max-w-[82vw] h-screen shrink-0 shadow-2xl transition-[width,transform] duration-200 ease-out md:sticky md:top-0 md:z-30 md:max-w-none md:shadow-none md:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        } ${
          isCollapsedDesktop ? 'md:w-[68px]' : 'md:w-[252px]'
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
}
