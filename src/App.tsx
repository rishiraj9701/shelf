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
import { FolderPlus, GripVertical, ShieldCheck, X } from 'lucide-react';
import { useBookmarks } from './hooks/useBookmarks';
import { getDuplicateKey } from './data/curatedCatalog';
import type { Bookmark, BookmarkStore, Category } from './types/bookmark';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { CategorySection } from './components/CategorySection';
import { BookmarkTileVisual } from './components/BookmarkTile';
import { BookmarkModal } from './components/BookmarkModal';
import { CategoryModal } from './components/CategoryModal';
import { CuratedPackModal } from './components/CuratedPackModal';
import { OpenOnMobileModal } from './components/OpenOnMobileModal';
import { UndoToast } from './components/UndoToast';
import { decodeSyncToken, isShortSnapshotId, resolveShortSnapshot } from './utils/sync';

export default function App() {
  const {
    hadPersistedStore,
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
    toggleQuickPick,
    addCategory,
    renameCategory,
    deleteCategory,
    reorderCategories,
    moveBookmark,
    exportBookmarks,
    importBookmarks,
    resetToEmpty,
    resetToDefaults,
    applySyncedStore,
    mergeSyncedStore,
  } = useBookmarks();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(() => {
    const aiCategory = categories.find(
      (c) => c.id === 'cat-ai' || c.name.trim().toLowerCase() === 'ai'
    );
    return aiCategory?.id ?? categories[0]?.id ?? '';
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false);
  const [activeDragBookmark, setActiveDragBookmark] = useState<Bookmark | null>(null);
  const [activeDragCategory, setActiveDragCategory] = useState<Category | null>(null);
  const [dropTargetCategoryId, setDropTargetCategoryId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Bookmark modal state
  const [bookmarkModalOpen, setBookmarkModalOpen] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null);
  const [defaultCategoryId, setDefaultCategoryId] = useState<string | undefined>(undefined);

  // Category modal state
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  // Curated pack modal state
  const [browsingCategory, setBrowsingCategory] = useState<Category | null>(null);

  // Open on Mobile QR modal state
  const [mobileQrOpen, setMobileQrOpen] = useState(false);

  // Pending snapshot import prompt (prevents wiping existing mobile data unexpectedly)
  const [pendingImport, setPendingImport] = useState<BookmarkStore | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Import bookmarks when opened via `?s=<id>`, `#s=<token>`, `?sync=`, `#sync=`, `?sy=`, or `#sy=`
  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
    const hashStr = window.location.hash.replace(/^#/, '');
    const hashParams = new URLSearchParams(hashStr);

    const shortOrInlineS = hashParams.get('s') ?? queryParams.get('s');
    const legacyToken =
      queryParams.get('sync') ??
      hashParams.get('sync') ??
      queryParams.get('sy') ??
      hashParams.get('sy');

    if (!shortOrInlineS && !legacyToken) return;

    let cancelled = false;
    setStatusNotice('Importing Shelf snapshot...');

    const loadPromise =
      shortOrInlineS && isShortSnapshotId(shortOrInlineS)
        ? resolveShortSnapshot(shortOrInlineS)
        : decodeSyncToken(shortOrInlineS ?? legacyToken ?? '');

    loadPromise
      .then((imported) => {
        if (cancelled) return;
        // Strip query/hash cleanly so refreshes don't re-import
        window.history.replaceState({}, document.title, window.location.pathname);
        if (imported) {
          setStatusNotice(null);
          if (hadPersistedStore) {
            setPendingImport(imported);
          } else {
            applySyncedStore(imported);
          }
        } else {
          setStatusNotice('Could not read the snapshot link. It may be invalid or expired.');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Failed to import snapshot link:', err);
        window.history.replaceState({}, document.title, window.location.pathname);
        setStatusNotice('Could not read the snapshot link. It may be invalid or expired.');
      });

    return () => {
      cancelled = true;
    };
  }, [applySyncedStore, hadPersistedStore]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    })
  );

  // Close snapshot import confirmation on Escape
  useEffect(() => {
    if (!pendingImport) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPendingImport(null);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [pendingImport]);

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

      if (e.key === '/' && !isInputFocused && !bookmarkModalOpen && !categoryModalOpen && !browsingCategory && !mobileQrOpen && !pendingImport) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [bookmarkModalOpen, categoryModalOpen, browsingCategory, mobileQrOpen, pendingImport]);

  // Clear status notice automatically
  useEffect(() => {
    if (!statusNotice) return;
    const timer = window.setTimeout(() => setStatusNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [statusNotice]);

  // Keep selectedCategoryId pointing to a valid shelf when categories change
  useEffect(() => {
    if (categories.length === 0) {
      if (selectedCategoryId !== '') setSelectedCategoryId('');
      return;
    }
    if (!categories.some((c) => c.id === selectedCategoryId)) {
      setSelectedCategoryId(categories[0].id);
    }
  }, [categories, selectedCategoryId]);

  const quickPickUrlKeys = useMemo(() => {
    const qpCat = categories.find(
      (c) =>
        c.id === 'cat-quick-picks' ||
        c.name.trim().toLowerCase() === 'quick picks'
    );
    if (!qpCat) return new Set<string>();
    return new Set(
      bookmarks
        .filter((bm) => bm.categoryId === qpCat.id)
        .map((bm) => getDuplicateKey(bm.url))
    );
  }, [categories, bookmarks]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId) ?? categories[0] ?? null,
    [categories, selectedCategoryId]
  );

  const filteredBookmarks = useMemo(() => {
    if (isSearching) {
      return bookmarks.filter(
        (bm) =>
          bm.name.toLowerCase().includes(normalizedQuery) ||
          bm.url.toLowerCase().includes(normalizedQuery)
      );
    }
    if (!activeCategory) return [];
    return bookmarks.filter((bm) => bm.categoryId === activeCategory.id);
  }, [bookmarks, isSearching, normalizedQuery, activeCategory]);

  const searchResultCategories = useMemo(() => {
    if (!isSearching) return [];
    return categories.filter((c) =>
      filteredBookmarks.some((bm) => bm.categoryId === c.id)
    );
  }, [categories, isSearching, filteredBookmarks]);

  const handleSearchEnter = () => {
    if (filteredBookmarks.length > 0) {
      window.open(filteredBookmarks[0].url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    const activeId = String(event.active.id);
    if (activeId.startsWith('sidebar-cat:')) {
      const catId = activeId.replace('sidebar-cat:', '');
      const foundCat = categories.find((c) => c.id === catId) ?? null;
      setActiveDragCategory(foundCat);
      setActiveDragBookmark(null);
      setDropTargetCategoryId(null);
      return;
    }
    const found = bookmarks.find((bm) => bm.id === activeId) ?? null;
    setActiveDragBookmark(found);
    setActiveDragCategory(null);
    setDropTargetCategoryId(null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) {
      setDropTargetCategoryId(null);
      return;
    }
    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) {
      setDropTargetCategoryId(null);
      return;
    }

    // Categories reorder on dragEnd only
    if (activeId.startsWith('sidebar-cat:')) {
      setDropTargetCategoryId(null);
      return;
    }

    // Hovering a bookmark over a sidebar shelf highlights that shelf as a drop target
    if (overId.startsWith('sidebar-cat:')) {
      const targetCatId = overId.replace('sidebar-cat:', '');
      const draggedBm = bookmarks.find((bm) => bm.id === activeId);
      setDropTargetCategoryId(
        draggedBm && draggedBm.categoryId !== targetCatId ? targetCatId : null
      );
      return;
    }

    setDropTargetCategoryId(null);
    moveBookmark(activeId, overId);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over) {
      const activeId = String(active.id);
      const overId = String(over.id);
      if (activeId !== overId) {
        if (activeId.startsWith('sidebar-cat:')) {
          const sourceCatId = activeId.replace('sidebar-cat:', '');
          const targetCatId = overId.startsWith('sidebar-cat:')
            ? overId.replace('sidebar-cat:', '')
            : undefined;
          if (targetCatId && targetCatId !== sourceCatId) {
            reorderCategories(sourceCatId, targetCatId);
          }
        } else if (overId.startsWith('sidebar-cat:')) {
          const targetCatId = overId.replace('sidebar-cat:', '');
          moveBookmark(activeId, `category-drop:${targetCatId}`);
        } else {
          moveBookmark(activeId, overId);
        }
      }
    }
    setActiveDragBookmark(null);
    setActiveDragCategory(null);
    setDropTargetCategoryId(null);
  };

  const handleDragCancel = () => {
    setActiveDragBookmark(null);
    setActiveDragCategory(null);
    setDropTargetCategoryId(null);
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
    <div className="min-h-screen flex bg-outer text-text-primary">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        {/* Left Sidebar (Pure black outer rail, collapsible on desktop, drawer on mobile) */}
        <Sidebar
          categories={categories}
          bookmarks={bookmarks}
          activeCategoryId={activeCategory?.id ?? null}
          dropTargetCategoryId={dropTargetCategoryId}
          isOpenMobile={mobileSidebarOpen}
          isCollapsedDesktop={desktopSidebarCollapsed}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onToggleCollapseDesktop={() => setDesktopSidebarCollapsed((prev) => !prev)}
          onSelectCategory={(categoryId) => {
            setSelectedCategoryId(categoryId);
            if (searchQuery) setSearchQuery('');
          }}
          onAddCategory={handleOpenAddCategory}
        />

        {/* Right Floating Rounded Workspace Shell (matching reference frame) */}
        <div className="flex-1 min-w-0 flex flex-col min-h-screen md:p-2 md:pl-0">
          <div className="workspace-shell flex-1 flex flex-col min-w-0 md:rounded-[20px] md:border">
            <Header
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onSearchEnter={handleSearchEnter}
              searchInputRef={searchInputRef}
              onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
              onOpenMobileQr={() => setMobileQrOpen(true)}
              onExport={exportBookmarks}
              onImportFile={handleImportFile}
              onResetEmpty={resetToEmpty}
              onResetDefaults={resetToDefaults}
            />

            <main className="flex-1 w-full px-4 sm:px-6 lg:px-7 pt-5 sm:pt-6 pb-16">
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

              {/* Focused Active Shelf Card or Cross-Shelf Search Results */}
              {isSearching ? (
                searchResultCategories.length > 0 ? (
                  <div className="workspace-card rounded-[18px] p-5 sm:p-7">
                    <div className="mb-7 pb-5 border-b border-border-hairline">
                      <h1 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.03em] text-text-primary leading-tight">
                        Search Results
                      </h1>
                      <p className="mt-1 text-[13px] text-text-tertiary">
                        {filteredBookmarks.length}{' '}
                        {filteredBookmarks.length === 1 ? 'match' : 'matches'} across all shelves
                      </p>
                    </div>
                    <div className="space-y-9">
                      {searchResultCategories.map((category) => (
                        <CategorySection
                          key={category.id}
                          category={category}
                          bookmarks={filteredBookmarks.filter(
                            (bm) => bm.categoryId === category.id
                          )}
                          onAddLink={handleOpenAddBookmark}
                          onBrowseCategory={setBrowsingCategory}
                          onEditLink={handleOpenEditBookmark}
                          onDeleteLink={deleteBookmark}
                          onToggleQuickPick={toggleQuickPick}
                          quickPickUrlKeys={quickPickUrlKeys}
                          onRenameCategory={handleOpenRenameCategory}
                          onDeleteCategory={deleteCategory}
                          isSearching
                          compactHeader
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="workspace-card rounded-[18px] flex flex-col items-center justify-center py-24 text-center px-6">
                    <p className="text-[15px] font-medium text-text-primary mb-1">
                      No bookmarks match &ldquo;{searchQuery}&rdquo;
                    </p>
                    <p className="text-[13px] text-text-secondary mb-4">
                      Try a different keyword or clear your search filter.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="h-9 px-4 rounded-[10px] bg-surface-subtle border border-border-hairline text-[13px] font-medium text-text-primary hover:border-border-strong transition-colors"
                    >
                      Clear Search
                    </button>
                  </div>
                )
              ) : activeCategory ? (
                <CategorySection
                  category={activeCategory}
                  bookmarks={filteredBookmarks}
                  onAddLink={handleOpenAddBookmark}
                  onBrowseCategory={setBrowsingCategory}
                  onEditLink={handleOpenEditBookmark}
                  onDeleteLink={deleteBookmark}
                  onToggleQuickPick={toggleQuickPick}
                  quickPickUrlKeys={quickPickUrlKeys}
                  onRenameCategory={handleOpenRenameCategory}
                  onDeleteCategory={deleteCategory}
                />
              ) : (
                <div className="workspace-card rounded-[18px] flex flex-col items-center justify-center py-24 text-center px-6">
                  <div className="w-12 h-12 rounded-2xl bg-surface-subtle border border-border-hairline flex items-center justify-center mb-4 text-text-secondary">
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
                      className="h-9 px-4 rounded-[10px] bg-accent text-accent-text text-[13px] font-medium hover:opacity-85 transition-opacity"
                    >
                      New Category
                    </button>
                    <button
                      type="button"
                      onClick={resetToDefaults}
                      className="h-9 px-4 rounded-[10px] bg-surface-subtle border border-border-hairline text-[13px] font-medium text-text-primary hover:border-border-strong transition-colors"
                    >
                      Restore Starter Set
                    </button>
                  </div>
                </div>
              )}
            </main>
          </div>
        </div>

        <DragOverlay dropAnimation={null}>
          {activeDragBookmark ? (
            <BookmarkTileVisual
              name={activeDragBookmark.name}
              url={activeDragBookmark.url}
              isDragging
            />
          ) : activeDragCategory ? (
            <div className="sidebar-item-active inline-flex items-center gap-2 px-3.5 py-2 rounded-[11px] border">
              <GripVertical className="w-4 h-4 opacity-70" />
              <span className="text-[13.5px] font-medium">
                {activeDragCategory.name}
              </span>
              <span className="text-[11px] font-medium tabular-nums opacity-75">
                {bookmarks.filter((bm) => bm.categoryId === activeDragCategory.id).length}
              </span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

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

      <OpenOnMobileModal
        isOpen={mobileQrOpen}
        categories={categories}
        bookmarks={bookmarks}
        onClose={() => setMobileQrOpen(false)}
        onExportBackup={exportBookmarks}
      />

      {/* Safe Snapshot Import Confirmation (protects existing mobile bookmarks) */}
      {pendingImport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPendingImport(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-snapshot-title"
        >
          <div className="w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-surface border border-border-strong p-6 shadow-[var(--modal-shadow)]">
            <h2
              id="import-snapshot-title"
              className="text-[16px] font-semibold tracking-[-0.015em] text-text-primary"
            >
              Import Shelf Snapshot?
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-text-secondary">
              Found{' '}
              <span className="font-medium text-text-primary tabular-nums">
                {pendingImport.bookmarks.length}
              </span>{' '}
              {pendingImport.bookmarks.length === 1 ? 'bookmark' : 'bookmarks'} across{' '}
              <span className="font-medium text-text-primary tabular-nums">
                {pendingImport.categories.length}
              </span>{' '}
              {pendingImport.categories.length === 1 ? 'shelf' : 'shelves'}. Merge safely with your existing bookmarks or replace everything?
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  mergeSyncedStore(pendingImport);
                  setPendingImport(null);
                }}
                className="h-9 px-4 rounded-[10px] bg-accent text-accent-text text-[13px] font-medium hover:opacity-85 transition-opacity"
              >
                Merge with Existing
              </button>
              <button
                type="button"
                onClick={() => {
                  applySyncedStore(pendingImport);
                  setPendingImport(null);
                }}
                className="h-9 px-4 rounded-[10px] bg-surface-subtle border border-border-hairline text-[13px] font-medium text-text-primary hover:border-border-strong transition-colors"
              >
                Replace All (with Undo)
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="h-9 px-4 rounded-[10px] text-[13px] font-medium text-text-secondary hover:text-text-primary hover:bg-surface-subtle transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Undo Toast */}
      <UndoToast
        toast={undoToast}
        onUndo={undo}
        onDismiss={dismissUndo}
      />
    </div>
  );
}
