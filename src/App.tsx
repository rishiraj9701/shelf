import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Check, Copy, FolderPlus, GripVertical, ShieldCheck, X } from 'lucide-react';
import { useBookmarks } from './hooks/useBookmarks';
import { useTheme } from './hooks/useTheme';
import type { Bookmark, Category } from './types/bookmark';
import { Header } from './components/Header';
import { CategoryPills } from './components/CategoryPills';
import { CategorySection } from './components/CategorySection';
import { BookmarkTileVisual } from './components/BookmarkTile';
import { BookmarkModal } from './components/BookmarkModal';
import { CategoryModal } from './components/CategoryModal';
import { CuratedPackModal } from './components/CuratedPackModal';
import { UndoToast } from './components/UndoToast';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const {
    categories,
    bookmarks,
    undoToast,
    bannerDismissed,
    dismissBanner,
    undo,
    dismissUndo,
    addBookmark,
    addBookmarksBulk,
    updateBookmark,
    deleteBookmark,
    addCategory,
    renameCategory,
    deleteCategory,
    reorderCategories,
    moveCategoryByOffset,
    moveBookmark,
    exportBookmarks,
    importBookmarks,
    resetToEmpty,
    resetToDefaults,
  } = useBookmarks();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | 'all'>('all');
  const [activeDragBookmark, setActiveDragBookmark] = useState<Bookmark | null>(null);
  const [activeDragCategory, setActiveDragCategory] = useState<Category | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [popupBlockedUrls, setPopupBlockedUrls] = useState<string[] | null>(null);
  const [copiedUrls, setCopiedUrls] = useState(false);

  // Bookmark modal state
  const [bookmarkModalOpen, setBookmarkModalOpen] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null);
  const [defaultCategoryId, setDefaultCategoryId] = useState<string | undefined>(undefined);

  // Category modal state
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  // Curated pack modal state
  const [browsingCategory, setBrowsingCategory] = useState<Category | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    })
  );

  // Global keyboard shortcuts: `/` or `Cmd/Ctrl + K` focuses search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (e.key === '/' && !isInputFocused && !bookmarkModalOpen && !categoryModalOpen && !browsingCategory) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [bookmarkModalOpen, categoryModalOpen, browsingCategory]);

  // Clear status notice automatically
  useEffect(() => {
    if (!statusNotice) return;
    const timer = window.setTimeout(() => setStatusNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [statusNotice]);

  // Clear pop-up blocked toast automatically
  useEffect(() => {
    if (!popupBlockedUrls) return;
    setCopiedUrls(false);
    const timer = window.setTimeout(() => setPopupBlockedUrls(null), 9000);
    return () => window.clearTimeout(timer);
  }, [popupBlockedUrls]);

  const handleCopyBlockedUrls = async () => {
    if (!popupBlockedUrls || popupBlockedUrls.length === 0) return;
    try {
      await navigator.clipboard.writeText(popupBlockedUrls.join('\n'));
      setCopiedUrls(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedUrls(false);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      // Ignore clipboard write errors
    }
  };

  // Keep selectedCategoryId valid if a category is deleted
  useEffect(() => {
    if (
      selectedCategoryId !== 'all' &&
      !categories.some((c) => c.id === selectedCategoryId)
    ) {
      setSelectedCategoryId('all');
    }
  }, [categories, selectedCategoryId]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  const filteredBookmarks = useMemo(() => {
    return bookmarks.filter((bm) => {
      if (selectedCategoryId !== 'all' && bm.categoryId !== selectedCategoryId) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        bm.name.toLowerCase().includes(normalizedQuery) ||
        bm.url.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [bookmarks, selectedCategoryId, normalizedQuery]);

  const visibleCategories = useMemo(() => {
    const base =
      selectedCategoryId === 'all'
        ? categories
        : categories.filter((c) => c.id === selectedCategoryId);

    if (!isSearching) return base;
    return base.filter((c) =>
      filteredBookmarks.some((bm) => bm.categoryId === c.id)
    );
  }, [categories, selectedCategoryId, isSearching, filteredBookmarks]);

  const handleSearchEnter = () => {
    if (filteredBookmarks.length > 0) {
      window.open(filteredBookmarks[0].url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    const activeId = String(event.active.id);
    if (activeId.startsWith('cat-sort:')) {
      const catId = activeId.replace('cat-sort:', '');
      const foundCat = categories.find((c) => c.id === catId) ?? null;
      setActiveDragCategory(foundCat);
      setActiveDragBookmark(null);
      return;
    }
    const found = bookmarks.find((bm) => bm.id === activeId) ?? null;
    setActiveDragBookmark(found);
    setActiveDragCategory(null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    // Only move bookmarks during dragOver; categories reorder on dragEnd
    if (activeId.startsWith('cat-sort:')) return;
    if (overId.startsWith('cat-sort:')) return;
    moveBookmark(activeId, overId);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over) {
      const activeId = String(active.id);
      const overId = String(over.id);
      if (activeId !== overId) {
        if (activeId.startsWith('cat-sort:')) {
          const sourceCatId = activeId.replace('cat-sort:', '');
          const targetCatId = overId.startsWith('cat-sort:')
            ? overId.replace('cat-sort:', '')
            : overId.startsWith('category-drop:')
              ? overId.replace('category-drop:', '')
              : bookmarks.find((bm) => bm.id === overId)?.categoryId;
          if (targetCatId && targetCatId !== sourceCatId) {
            reorderCategories(sourceCatId, targetCatId);
          }
        } else if (!overId.startsWith('cat-sort:')) {
          moveBookmark(activeId, overId);
        }
      }
    }
    setActiveDragBookmark(null);
    setActiveDragCategory(null);
  };

  const handleOpenAddBookmark = (categoryId?: string) => {
    if (categories.length === 0) {
      const created = addCategory('General');
      setDefaultCategoryId(created?.id);
    } else {
      setDefaultCategoryId(categoryId ?? categories[0].id);
    }
    setEditingBookmark(null);
    setBookmarkModalOpen(true);
  };

  const handleOpenEditBookmark = (bookmark: Bookmark) => {
    setEditingBookmark(bookmark);
    setDefaultCategoryId(bookmark.categoryId);
    setBookmarkModalOpen(true);
  };

  const handleSaveBookmark = (data: {
    id?: string;
    name: string;
    url: string;
    categoryId: string;
  }) => {
    if (data.id) {
      updateBookmark(data.id, data.name, data.url, data.categoryId);
    } else {
      addBookmark(data.name, data.url, data.categoryId);
    }
  };

  const handleOpenAddCategory = () => {
    setEditingCategory(null);
    setCategoryModalOpen(true);
  };

  const handleOpenRenameCategory = (category: Category) => {
    setEditingCategory(category);
    setCategoryModalOpen(true);
  };

  const handleSaveCategory = (name: string, id?: string) => {
    if (id) {
      renameCategory(id, name);
    } else {
      addCategory(name);
    }
  };

  const handleImportFile = async (file: File) => {
    const result = await importBookmarks(file);
    if (!result.ok) {
      setStatusNotice(result.error ?? 'Failed to import backup.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-text-primary">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchEnter={handleSearchEnter}
        searchInputRef={searchInputRef}
        theme={theme}
        onToggleTheme={toggleTheme}
        onAddCategory={handleOpenAddCategory}
        onExport={exportBookmarks}
        onImportFile={handleImportFile}
        onResetEmpty={resetToEmpty}
        onResetDefaults={resetToDefaults}
      />

      <main className="flex-1 mx-auto w-full max-w-[1160px] px-4 sm:px-6 lg:px-8 pt-6 pb-24">
        {/* Subtle, dismissible privacy onboarding banner */}
        {!bannerDismissed && (
          <div className="mb-5 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-surface border border-border-hairline text-[12.5px] text-text-secondary">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-text-primary shrink-0" />
              <p className="truncate sm:whitespace-normal">
                Everything is saved locally in your browser. Customize freely or{' '}
                <button
                  type="button"
                  onClick={resetToEmpty}
                  className="font-medium text-text-primary underline underline-offset-2 decoration-border-strong hover:decoration-text-primary transition-colors"
                >
                  Reset to Empty
                </button>
                .
              </p>
            </div>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Dismiss privacy notice"
              className="flex items-center justify-center w-6 h-6 rounded-full text-text-tertiary hover:text-text-primary hover:bg-surface-subtle shrink-0 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Import error / status notice */}
        {statusNotice && (
          <div
            role="alert"
            className="mb-5 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-[13px] text-red-700 dark:text-red-300"
          >
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              aria-label="Dismiss notice"
              className="p-0.5 rounded hover:bg-red-500/10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Category Filter Pills */}
        {categories.length > 0 && (
          <div className="mb-8">
            <CategoryPills
              categories={categories}
              bookmarks={bookmarks}
              selectedCategoryId={selectedCategoryId}
              onSelect={setSelectedCategoryId}
            />
          </div>
        )}

        {/* Categorized Grid Sections with Drag & Drop */}
        {visibleCategories.length > 0 ? (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={visibleCategories.map((c) => `cat-sort:${c.id}`)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-11">
                {visibleCategories.map((category, index) => {
                  const items = filteredBookmarks.filter(
                    (bm) => bm.categoryId === category.id
                  );
                  const disableCategorySort =
                    isSearching || selectedCategoryId !== 'all' || visibleCategories.length < 2;
                  return (
                    <CategorySection
                      key={category.id}
                      category={category}
                      bookmarks={items}
                      onAddLink={handleOpenAddBookmark}
                      onBrowseCategory={setBrowsingCategory}
                      onEditLink={handleOpenEditBookmark}
                      onDeleteLink={deleteBookmark}
                      onRenameCategory={handleOpenRenameCategory}
                      onDeleteCategory={deleteCategory}
                      onMoveCategory={moveCategoryByOffset}
                      onPopupBlocked={(urls) => setPopupBlockedUrls(urls)}
                      canMoveUp={index > 0}
                      canMoveDown={index < visibleCategories.length - 1}
                      disableCategorySort={disableCategorySort}
                      isSearching={isSearching}
                    />
                  );
                })}
              </div>
            </SortableContext>

            <DragOverlay dropAnimation={null}>
              {activeDragBookmark ? (
                <BookmarkTileVisual
                  name={activeDragBookmark.name}
                  url={activeDragBookmark.url}
                  isDragging
                />
              ) : activeDragCategory ? (
                <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-border-strong shadow-[var(--tile-shadow-dragging)]">
                  <GripVertical className="w-4 h-4 text-text-tertiary" />
                  <span className="text-[14px] font-semibold tracking-[-0.015em] text-text-primary">
                    {activeDragCategory.name}
                  </span>
                  <span className="text-[12px] font-medium text-text-tertiary tabular-nums">
                    {bookmarks.filter((bm) => bm.categoryId === activeDragCategory.id).length}
                  </span>
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        ) : isSearching ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <p className="text-[15px] font-medium text-text-primary mb-1">
              No bookmarks match &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="text-[13px] text-text-secondary mb-4">
              Try a different keyword or clear your search filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategoryId('all');
              }}
              className="h-9 px-4 rounded-[10px] bg-surface border border-border-hairline text-[13px] font-medium text-text-primary hover:border-border-strong transition-colors"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-12 h-12 rounded-2xl bg-surface border border-border-hairline flex items-center justify-center mb-4 text-text-secondary shadow-sm">
              <FolderPlus className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-medium text-text-primary mb-1">
              Your startpage is empty
            </p>
            <p className="text-[13px] text-text-secondary mb-5 max-w-xs">
              Create your first category or restore the starter set to get going quickly.
            </p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleOpenAddCategory}
                className="h-9 px-4 rounded-[10px] bg-accent text-accent-text text-[13px] font-medium hover:opacity-90 transition-opacity"
              >
                New Category
              </button>
              <button
                type="button"
                onClick={resetToDefaults}
                className="h-9 px-4 rounded-[10px] bg-surface border border-border-hairline text-[13px] font-medium text-text-primary hover:border-border-strong transition-colors"
              >
                Restore Starter Set
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      <BookmarkModal
        isOpen={bookmarkModalOpen}
        categories={categories}
        defaultCategoryId={defaultCategoryId}
        editingBookmark={editingBookmark}
        onClose={() => setBookmarkModalOpen(false)}
        onSave={handleSaveBookmark}
      />

      <CategoryModal
        isOpen={categoryModalOpen}
        editingCategory={editingCategory}
        onClose={() => setCategoryModalOpen(false)}
        onSave={handleSaveCategory}
      />

      <CuratedPackModal
        isOpen={browsingCategory !== null}
        category={browsingCategory}
        existingBookmarks={bookmarks}
        onClose={() => setBrowsingCategory(null)}
        onAddSelected={addBookmarksBulk}
      />

      {/* Undo Toast */}
      <UndoToast
        toast={undoToast}
        onUndo={undo}
        onDismiss={dismissUndo}
      />

      {/* Pop-up Blocker Toast */}
      {popupBlockedUrls && !undoToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-wrap sm:flex-nowrap items-center gap-3 py-2.5 pl-4 pr-2.5 rounded-2xl sm:rounded-full bg-[#141414] dark:bg-[#191512] text-white dark:text-[#F5F4F2] border border-transparent dark:border-white/10 shadow-[var(--modal-shadow)] max-w-[calc(100vw-2rem)]"
        >
          <span className="text-[12.5px] font-medium leading-snug">
            Your browser blocked multiple tabs. Click the pop-up icon in your address bar and select &lsquo;Always allow&rsquo; for Shelf, then try again.
          </span>
          <div className="flex items-center gap-1.5 shrink-0 ml-auto">
            <button
              type="button"
              onClick={handleCopyBlockedUrls}
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg sm:rounded-full bg-[#D96B16] dark:bg-[#E67E22] hover:bg-[#B8560D] dark:hover:bg-[#F08C32] text-white dark:text-[#0B0908] text-[12px] font-semibold transition-colors whitespace-nowrap"
            >
              {copiedUrls ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy All URLs
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setPopupBlockedUrls(null)}
              aria-label="Dismiss notification"
              className="flex items-center justify-center w-6 h-6 rounded-full opacity-70 hover:opacity-100 transition-opacity shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
