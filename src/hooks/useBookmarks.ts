import { useCallback, useEffect, useRef, useState } from 'react';
import { arrayMove } from '@dnd-kit/sortable';
import {
  AI_CATEGORY,
  AI_STARTER_BOOKMARKS,
  DEFAULT_BOOKMARKS,
  EMPTY_BOOKMARKS,
  JOBS_CATEGORY,
  JOBS_STARTER_BOOKMARKS,
  QUICK_PICKS_CATEGORY,
  isLegacyQuickPickStarterId,
  STORE_VERSION,
} from '../data/defaultBookmarks';
import { getDuplicateKey } from '../data/curatedCatalog';
import type {
  Bookmark,
  BookmarkStore,
  Category,
  UndoToastState,
} from '../types/bookmark';
import { isSafeHttpUrl, normalizeUrl } from '../utils/favicon';

const STORAGE_KEY = 'shelf-bookmarks-v1';
const BANNER_DISMISSED_KEY = 'shelf-privacy-banner-dismissed';
const UNDO_DURATION_MS = 5000;

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function isValidStore(value: unknown): value is BookmarkStore {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  if (!Array.isArray(candidate.categories) || !Array.isArray(candidate.bookmarks)) {
    return false;
  }
  const categoryIds = new Set<string>();
  for (const c of candidate.categories) {
    if (
      !c ||
      typeof c !== 'object' ||
      typeof (c as Category).id !== 'string' ||
      !(c as Category).id.trim() ||
      typeof (c as Category).name !== 'string' ||
      categoryIds.has((c as Category).id)
    ) {
      return false;
    }
    categoryIds.add((c as Category).id);
  }

  const bookmarkIds = new Set<string>();
  for (const b of candidate.bookmarks) {
    if (
      !b ||
      typeof b !== 'object' ||
      typeof (b as Bookmark).id !== 'string' ||
      !(b as Bookmark).id.trim() ||
      typeof (b as Bookmark).name !== 'string' ||
      typeof (b as Bookmark).url !== 'string' ||
      typeof (b as Bookmark).categoryId !== 'string' ||
      !categoryIds.has((b as Bookmark).categoryId) ||
      bookmarkIds.has((b as Bookmark).id) ||
      !isSafeHttpUrl((b as Bookmark).url)
    ) {
      return false;
    }
    bookmarkIds.add((b as Bookmark).id);
  }
  return true;
}

function migrateStore(parsed: BookmarkStore): BookmarkStore {
  const version = typeof parsed.version === 'number' ? parsed.version : 1;
  if (version >= STORE_VERSION) return parsed;

  let nextCategories = [...parsed.categories];
  let nextBookmarks = [...parsed.bookmarks];

  // Safe migration v1 -> v2: introduce AI category if missing
  if (version < 2) {
    const hasAiCategory = nextCategories.some(
      (c) => c.id === AI_CATEGORY.id || c.name.trim().toLowerCase() === 'ai'
    );
    if (!hasAiCategory) {
      const devIndex = nextCategories.findIndex((c) => c.id === 'cat-development');
      if (devIndex !== -1) {
        nextCategories.splice(devIndex + 1, 0, AI_CATEGORY);
      } else {
        nextCategories.push(AI_CATEGORY);
      }
      nextBookmarks = [...nextBookmarks, ...AI_STARTER_BOOKMARKS];
    }
  }

  // Safe migration v2 -> v3: introduce Job Portals category if missing
  if (version < 3) {
    const hasJobsCategory = nextCategories.some(
      (c) => c.id === JOBS_CATEGORY.id || c.name.trim().toLowerCase() === 'job portals'
    );
    if (!hasJobsCategory) {
      const aiIndex = nextCategories.findIndex((c) => c.id === AI_CATEGORY.id);
      if (aiIndex !== -1) {
        nextCategories.splice(aiIndex + 1, 0, JOBS_CATEGORY);
      } else {
        nextCategories.push(JOBS_CATEGORY);
      }
      nextBookmarks = [...nextBookmarks, ...JOBS_STARTER_BOOKMARKS];
    }
  }

  // Safe migration v3 -> v4: introduce empty Quick Picks category at the very top if missing
  if (version < 4) {
    const hasQuickPicks = nextCategories.some(
      (c) =>
        c.id === QUICK_PICKS_CATEGORY.id ||
        c.name.trim().toLowerCase() === 'quick picks'
    );
    if (!hasQuickPicks) {
      nextCategories.unshift(QUICK_PICKS_CATEGORY);
    }
  }

  // Safe migration v4 -> v5: clear only the temporary pre-seeded Quick Picks starter links
  if (version < 5) {
    nextBookmarks = nextBookmarks.filter((bm) => !isLegacyQuickPickStarterId(bm.id));
  }

  // Safe migration v5 -> v6: set default shelf order
  if (version < 6) {
    const preferredOrder = [
      'cat-quick-picks',
      'cat-ai',
      'cat-productivity',
      'cat-development',
      'cat-jobs',
      'cat-design',
      'cat-daily',
    ];
    nextCategories.sort((a, b) => {
      const ia = preferredOrder.indexOf(a.id);
      const ib = preferredOrder.indexOf(b.id);
      if (ia === -1 && ib === -1) return 0;
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
  }

  return {
    version: STORE_VERSION,
    categories: nextCategories,
    bookmarks: nextBookmarks,
  };
}

function loadInitialStore(): BookmarkStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_BOOKMARKS;
    const parsed: unknown = JSON.parse(raw);
    if (isValidStore(parsed)) return migrateStore(parsed);
  } catch {
    // Fallback to default bookmarks if storage is unavailable or corrupted
  }
  return DEFAULT_BOOKMARKS;
}

function loadBannerDismissed(): boolean {
  try {
    return localStorage.getItem(BANNER_DISMISSED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function useBookmarks() {
  const [hadPersistedStore] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) !== null;
    } catch {
      return false;
    }
  });
  const [store, setStore] = useState<BookmarkStore>(loadInitialStore);
  const [undoToast, setUndoToast] = useState<UndoToastState | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(loadBannerDismissed);
  const undoTimerRef = useRef<number | null>(null);
  const storeRef = useRef<BookmarkStore>(store);

  useEffect(() => {
    storeRef.current = store;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore quota or privacy mode errors
    }
  }, [store]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const showUndoToast = useCallback((message: string, previousState: BookmarkStore) => {
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
    }
    setUndoToast({
      id: generateId('toast'),
      message,
      previousState,
    });
    undoTimerRef.current = window.setTimeout(() => {
      setUndoToast(null);
      undoTimerRef.current = null;
    }, UNDO_DURATION_MS);
  }, []);

  const dismissUndo = useCallback(() => {
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setUndoToast(null);
  }, []);

  const undo = useCallback(() => {
    if (!undoToast) return;
    setStore(undoToast.previousState);
    dismissUndo();
  }, [undoToast, dismissUndo]);

  const dismissBanner = useCallback(() => {
    setBannerDismissed(true);
    try {
      localStorage.setItem(BANNER_DISMISSED_KEY, 'true');
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const addBookmark = useCallback(
    (name: string, url: string, categoryId: string) => {
      const cleanName = name.trim();
      const cleanUrl = normalizeUrl(url);
      if (!cleanName || !cleanUrl) return;
      setStore((prev) => ({
        ...prev,
        bookmarks: [
          ...prev.bookmarks,
          {
            id: generateId('bm'),
            name: cleanName,
            url: cleanUrl,
            categoryId,
          },
        ],
      }));
    },
    []
  );

  const addBookmarksBulk = useCallback(
    (items: { name: string; url: string }[], categoryId: string) => {
      if (items.length === 0) return;
      setStore((prev) => {
        const existingKeys = new Set(
          prev.bookmarks
            .filter((bm) => bm.categoryId === categoryId)
            .map((bm) => getDuplicateKey(bm.url))
        );

        const toAdd: Bookmark[] = [];
        for (const item of items) {
          const cleanName = item.name.trim();
          const cleanUrl = normalizeUrl(item.url);
          if (!cleanName || !cleanUrl) continue;
          const key = getDuplicateKey(cleanUrl);
          if (existingKeys.has(key)) continue;
          existingKeys.add(key);
          toAdd.push({
            id: generateId('bm'),
            name: cleanName,
            url: cleanUrl,
            categoryId,
          });
        }

        if (toAdd.length === 0) return prev;
        return {
          ...prev,
          bookmarks: [...prev.bookmarks, ...toAdd],
        };
      });
    },
    []
  );

  const updateBookmark = useCallback(
    (id: string, name: string, url: string, categoryId: string) => {
      const cleanName = name.trim();
      const cleanUrl = normalizeUrl(url);
      if (!cleanName || !cleanUrl) return;
      setStore((prev) => ({
        ...prev,
        bookmarks: prev.bookmarks.map((bm) =>
          bm.id === id
            ? { ...bm, name: cleanName, url: cleanUrl, categoryId }
            : bm
        ),
      }));
    },
    []
  );

  const deleteBookmark = useCallback(
    (id: string) => {
      const prev = storeRef.current;
      const target = prev.bookmarks.find((bm) => bm.id === id);
      if (!target) return;
      showUndoToast(`Deleted "${target.name}"`, prev);
      setStore({
        ...prev,
        bookmarks: prev.bookmarks.filter((bm) => bm.id !== id),
      });
    },
    [showUndoToast]
  );

  const toggleQuickPick = useCallback(
    (bookmark: Bookmark) => {
      const prev = storeRef.current;
      const targetKey = getDuplicateKey(bookmark.url);
      let qpCategory = prev.categories.find(
        (c) =>
          c.id === QUICK_PICKS_CATEGORY.id ||
          c.name.trim().toLowerCase() === 'quick picks'
      );

      if (qpCategory) {
        const existingInQp = prev.bookmarks.find(
          (bm) =>
            bm.categoryId === qpCategory!.id &&
            getDuplicateKey(bm.url) === targetKey
        );
        if (existingInQp) {
          showUndoToast(`Removed "${bookmark.name}" from Quick Picks`, prev);
          setStore({
            ...prev,
            bookmarks: prev.bookmarks.filter((bm) => bm.id !== existingInQp.id),
          });
          return;
        }
      }

      const nextCategories = qpCategory
        ? prev.categories
        : [QUICK_PICKS_CATEGORY, ...prev.categories];
      const qpId = qpCategory ? qpCategory.id : QUICK_PICKS_CATEGORY.id;

      showUndoToast(`Added "${bookmark.name}" to Quick Picks`, prev);
      setStore({
        ...prev,
        categories: nextCategories,
        bookmarks: [
          ...prev.bookmarks,
          {
            id: generateId('bm-qp'),
            name: bookmark.name,
            url: bookmark.url,
            categoryId: qpId,
          },
        ],
      });
    },
    [showUndoToast]
  );

  const addCategory = useCallback((name: string): Category | null => {
    const cleanName = name.trim();
    if (!cleanName) return null;
    const newCategory: Category = {
      id: generateId('cat'),
      name: cleanName,
    };
    setStore((prev) => ({
      ...prev,
      categories: [...prev.categories, newCategory],
    }));
    return newCategory;
  }, []);

  const renameCategory = useCallback((id: string, name: string) => {
    const cleanName = name.trim();
    if (!cleanName) return;
    setStore((prev) => ({
      ...prev,
      categories: prev.categories.map((cat) =>
        cat.id === id ? { ...cat, name: cleanName } : cat
      ),
    }));
  }, []);

  const deleteCategory = useCallback(
    (id: string) => {
      const prev = storeRef.current;
      const target = prev.categories.find((cat) => cat.id === id);
      if (!target) return;
      const count = prev.bookmarks.filter((bm) => bm.categoryId === id).length;
      const label =
        count > 0
          ? `Deleted "${target.name}" (${count} ${count === 1 ? 'link' : 'links'})`
          : `Deleted "${target.name}"`;
      showUndoToast(label, prev);
      setStore({
        ...prev,
        categories: prev.categories.filter((cat) => cat.id !== id),
        bookmarks: prev.bookmarks.filter((bm) => bm.categoryId !== id),
      });
    },
    [showUndoToast]
  );

  const reorderCategories = useCallback((activeId: string, overId: string) => {
    if (activeId === overId) return;
    setStore((prev) => {
      const oldIndex = prev.categories.findIndex((c) => c.id === activeId);
      const newIndex = prev.categories.findIndex((c) => c.id === overId);
      if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return prev;
      return {
        ...prev,
        categories: arrayMove(prev.categories, oldIndex, newIndex),
      };
    });
  }, []);

  const moveBookmark = useCallback(
    (activeId: string, overId: string) => {
      if (activeId === overId) return;
      setStore((prev) => {
        const activeIndex = prev.bookmarks.findIndex((b) => b.id === activeId);
        if (activeIndex === -1) return prev;
        const activeItem = prev.bookmarks[activeIndex];

        // Dropped onto a category container (id prefixed with 'category-drop:')
        if (overId.startsWith('category-drop:')) {
          const targetCategoryId = overId.replace('category-drop:', '');
          const exists = prev.categories.some((c) => c.id === targetCategoryId);
          if (!exists || activeItem.categoryId === targetCategoryId) return prev;
          const updated = prev.bookmarks.filter((b) => b.id !== activeId);
          updated.push({ ...activeItem, categoryId: targetCategoryId });
          return { ...prev, bookmarks: updated };
        }

        const overIndex = prev.bookmarks.findIndex((b) => b.id === overId);
        if (overIndex === -1) return prev;
        const overItem = prev.bookmarks[overIndex];

        if (activeItem.categoryId === overItem.categoryId) {
          return {
            ...prev,
            bookmarks: arrayMove(prev.bookmarks, activeIndex, overIndex),
          };
        }

        // Moving across categories: update categoryId and place at overItem's position
        const nextBookmarks = prev.bookmarks.map((b) =>
          b.id === activeId ? { ...b, categoryId: overItem.categoryId } : b
        );
        return {
          ...prev,
          bookmarks: arrayMove(nextBookmarks, activeIndex, overIndex),
        };
      });
    },
    []
  );

  const exportBookmarks = useCallback(() => {
    const payload: BookmarkStore = {
      version: STORE_VERSION,
      categories: store.categories,
      bookmarks: store.bookmarks,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bookmarks-backup.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [store]);

  const importBookmarks = useCallback(
    async (file: File): Promise<{ ok: boolean; error?: string }> => {
      try {
        const text = await file.text();
        const parsed: unknown = JSON.parse(text);
        if (!isValidStore(parsed)) {
          return {
            ok: false,
            error: 'Invalid backup file. Expected categories and bookmarks arrays.',
          };
        }
        const prev = storeRef.current;
        showUndoToast(`Imported ${parsed.bookmarks.length} bookmarks`, prev);
        setStore({
          version: STORE_VERSION,
          categories: parsed.categories,
          bookmarks: parsed.bookmarks,
        });
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not read JSON file.' };
      }
    },
    [showUndoToast]
  );

  const resetToEmpty = useCallback(() => {
    const prev = storeRef.current;
    showUndoToast('Cleared all bookmarks', prev);
    setStore(EMPTY_BOOKMARKS);
  }, [showUndoToast]);

  const resetToDefaults = useCallback(() => {
    const prev = storeRef.current;
    showUndoToast('Restored starter bookmarks', prev);
    setStore(DEFAULT_BOOKMARKS);
  }, [showUndoToast]);

  const applySyncedStore = useCallback(
    (incoming: BookmarkStore) => {
      const prev = storeRef.current;
      showUndoToast(`Synced ${incoming.bookmarks.length} bookmarks from link`, prev);
      setStore(migrateStore(incoming));
    },
    [showUndoToast]
  );

  const mergeSyncedStore = useCallback(
    (incoming: BookmarkStore) => {
      const prev = storeRef.current;
      const migrated = migrateStore(incoming);

      const nextCategories = [...prev.categories];
      const catIdByKey = new Map<string, string>();
      const catNameToId = new Map<string, string>();
      for (const c of nextCategories) {
        catIdByKey.set(c.id, c.id);
        catNameToId.set(c.name.trim().toLowerCase(), c.id);
      }

      const incomingCatMap = new Map<string, string>();
      for (const cat of migrated.categories) {
        const byId = catIdByKey.get(cat.id);
        const byName = catNameToId.get(cat.name.trim().toLowerCase());
        if (byId) {
          incomingCatMap.set(cat.id, byId);
        } else if (byName) {
          incomingCatMap.set(cat.id, byName);
        } else {
          const id = catIdByKey.has(cat.id) ? generateId('cat') : cat.id;
          nextCategories.push({ id, name: cat.name });
          catIdByKey.set(id, id);
          catNameToId.set(cat.name.trim().toLowerCase(), id);
          incomingCatMap.set(cat.id, id);
        }
      }

      const existingPairs = new Set(
        prev.bookmarks.map((b) => `${b.categoryId}::${getDuplicateKey(b.url)}`)
      );
      const nextBookmarks = [...prev.bookmarks];
      let addedCount = 0;

      for (const bm of migrated.bookmarks) {
        const targetCatId = incomingCatMap.get(bm.categoryId);
        if (!targetCatId) continue;
        const pairKey = `${targetCatId}::${getDuplicateKey(bm.url)}`;
        if (existingPairs.has(pairKey)) continue;
        existingPairs.add(pairKey);
        nextBookmarks.push({
          id: generateId('bm'),
          name: bm.name,
          url: bm.url,
          categoryId: targetCatId,
        });
        addedCount++;
      }

      if (addedCount === 0 && nextCategories.length === prev.categories.length) {
        showUndoToast('Already up to date — no new bookmarks to add', prev);
        return;
      }

      showUndoToast(
        `Merged ${addedCount} new ${addedCount === 1 ? 'bookmark' : 'bookmarks'}`,
        prev
      );
      setStore({
        version: STORE_VERSION,
        categories: nextCategories,
        bookmarks: nextBookmarks,
      });
    },
    [showUndoToast]
  );

  return {
    hadPersistedStore,
    categories: store.categories,
    bookmarks: store.bookmarks,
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
  };
}
