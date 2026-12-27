import { useEffect, useMemo, useState } from 'react';
import { Check, CheckCircle2, Search, X } from 'lucide-react';
import type { Bookmark, Category } from '../types/bookmark';
import {
  getCuratedPackForCategory,
  getDuplicateKey,
  type CuratedApp,
} from '../data/curatedCatalog';
import { FaviconIcon } from './FaviconIcon';

interface CuratedPackModalProps {
  isOpen: boolean;
  category: Category | null;
  existingBookmarks: Bookmark[];
  onClose: () => void;
  onAddSelected: (apps: CuratedApp[], categoryId: string) => void;
}

export function CuratedPackModal({
  isOpen,
  category,
  existingBookmarks,
  onClose,
  onAddSelected,
}: CuratedPackModalProps) {
  const [query, setQuery] = useState('');
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setSelectedKeys(new Set());
  }, [isOpen, category?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const curatedApps = useMemo(() => {
    if (!category) return [];
    const pack = getCuratedPackForCategory(category);
    const isQuickPicks =
      category.id === 'cat-quick-picks' ||
      /(quick\s*pick|favorite|favourite|pinned)/i.test(category.name);
    if (!isQuickPicks) return pack;

    // Include custom bookmarks from other categories too so Quick Picks can pick any saved link
    const seen = new Set(pack.map((app) => getDuplicateKey(app.url)));
    const extras: CuratedApp[] = [];
    for (const bm of existingBookmarks) {
      if (bm.categoryId === category.id) continue;
      const key = getDuplicateKey(bm.url);
      if (seen.has(key)) continue;
      seen.add(key);
      extras.push({ name: bm.name, url: bm.url });
    }
    return [...extras, ...pack];
  }, [category, existingBookmarks]);

  const categoryBookmarks = useMemo(() => {
    if (!category) return [];
    return existingBookmarks.filter((bm) => bm.categoryId === category.id);
  }, [existingBookmarks, category]);

  const existingKeys = useMemo(() => {
    return new Set(categoryBookmarks.map((bm) => getDuplicateKey(bm.url)));
  }, [categoryBookmarks]);

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return curatedApps;
    return curatedApps.filter(
      (app) =>
        app.name.toLowerCase().includes(q) ||
        app.url.toLowerCase().includes(q)
    );
  }, [curatedApps, query]);

  // Split into Available (top) and Already Added (bottom), ensuring ALL bookmarks in this category appear under Already Added
  const { availableApps, addedApps } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const available: CuratedApp[] = [];
    const added: CuratedApp[] = [];
    const addedKeys = new Set<string>();

    for (const bm of categoryBookmarks) {
      const key = getDuplicateKey(bm.url);
      if (addedKeys.has(key)) continue;
      if (
        q &&
        !bm.name.toLowerCase().includes(q) &&
        !bm.url.toLowerCase().includes(q)
      ) {
        continue;
      }
      addedKeys.add(key);
      added.push({ name: bm.name, url: bm.url });
    }

    for (const app of filteredApps) {
      const key = getDuplicateKey(app.url);
      if (!existingKeys.has(key)) {
        available.push(app);
      } else if (!addedKeys.has(key)) {
        addedKeys.add(key);
        added.push(app);
      }
    }

    return { availableApps: available, addedApps: added };
  }, [categoryBookmarks, filteredApps, existingKeys, query]);

  const allAvailableSelected =
    availableApps.length > 0 &&
    availableApps.every((app) => selectedKeys.has(getDuplicateKey(app.url)));

  const allCuratedAlreadyAdded =
    curatedApps.length > 0 &&
    curatedApps.every((app) => existingKeys.has(getDuplicateKey(app.url)));

  if (!isOpen || !category) return null;

  const toggleApp = (app: CuratedApp) => {
    const key = getDuplicateKey(app.url);
    if (existingKeys.has(key)) return;
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const handleToggleAll = () => {
    if (allAvailableSelected) {
      setSelectedKeys(new Set());
    } else {
      setSelectedKeys((prev) => {
        const next = new Set(prev);
        for (const app of availableApps) {
          next.add(getDuplicateKey(app.url));
        }
        return next;
      });
    }
  };

  const handleSubmit = () => {
    const toAdd = curatedApps.filter(
      (app) =>
        selectedKeys.has(getDuplicateKey(app.url)) &&
        !existingKeys.has(getDuplicateKey(app.url))
    );
    if (toAdd.length === 0) return;
    onAddSelected(toAdd, category.id);
    onClose();
  };

  const selectedCount = selectedKeys.size;
  const hasSearch = query.trim().length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="curated-modal-title"
    >
      <div className="w-[calc(100%-2rem)] max-w-[660px] max-h-[85dvh] flex flex-col rounded-2xl bg-surface border border-border-strong shadow-[var(--modal-shadow)] overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-border-hairline shrink-0">
          <div>
            <h2
              id="curated-modal-title"
              className="text-[16px] font-semibold tracking-[-0.015em] text-text-primary"
            >
              Add to {category.name}
            </h2>
            <p className="text-[12.5px] text-text-secondary mt-0.5">
              Select apps from the curated library to add in one click.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close library"
            className="flex items-center justify-center w-7 h-7 rounded-full text-text-tertiary hover:text-text-primary hover:bg-surface-subtle transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="px-6 py-3.5 border-b border-border-hairline bg-canvas/60 shrink-0">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-text-tertiary absolute left-3 pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${category.name} apps...`}
              aria-label={`Search ${category.name} apps`}
              className="w-full h-9 pl-9 pr-9 rounded-[10px] bg-surface border border-border-hairline text-base sm:text-[13.5px] text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-focus focus:ring-2 focus:ring-focus/20 transition-all"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear filter"
                className="absolute right-2.5 flex items-center justify-center w-5 h-5 rounded-full text-text-tertiary hover:text-text-primary hover:bg-surface-subtle transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Sorted Squircle Grid: Available First, Already Added at Bottom */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {availableApps.length === 0 && addedApps.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-[14px] font-medium text-text-primary mb-1">
                No apps match &ldquo;{query}&rdquo;
              </p>
              <p className="text-[12.5px] text-text-secondary">
                Try another search or use &ldquo;+ Add Link&rdquo; for a custom URL.
              </p>
            </div>
          ) : (
            <>
              {/* Top Section: Available to Add */}
              {availableApps.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                  {availableApps.map((app) => {
                    const key = getDuplicateKey(app.url);
                    const isSelected = selectedKeys.has(key);

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleApp(app)}
                        aria-pressed={isSelected}
                        className={`relative flex flex-col items-center gap-2.5 px-2 py-3.5 rounded-2xl border text-center transition-all outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                          isSelected
                            ? 'bg-surface border-focus ring-1 ring-focus shadow-sm'
                            : 'bg-canvas/60 border-border-hairline hover:bg-surface hover:border-border-strong'
                        }`}
                      >
                        <span
                          className={`absolute top-2 right-2 flex items-center justify-center w-4 h-4 rounded-full border transition-colors ${
                            isSelected
                              ? 'bg-accent border-accent text-accent-text'
                              : 'bg-surface border-border-strong text-transparent'
                          }`}
                          aria-hidden="true"
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>

                        <div className="w-12 h-12 flex items-center justify-center shrink-0">
                          <FaviconIcon
                            name={app.name}
                            url={app.url}
                            fallbackTextClass="text-[16px]"
                          />
                        </div>

                        <span className="w-full text-[12px] font-medium text-text-primary leading-tight truncate px-0.5">
                          {app.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-6 px-4 rounded-xl bg-canvas/60 border border-border-hairline text-center">
                  <CheckCircle2 className="w-5 h-5 text-text-secondary mb-2" />
                  <p className="text-[13.5px] font-medium text-text-primary">
                    {allCuratedAlreadyAdded || !hasSearch
                      ? 'All curated apps are already in this category'
                      : `No new apps match "${query}"`}
                  </p>
                  <p className="text-[12px] text-text-secondary mt-0.5">
                    {allCuratedAlreadyAdded || !hasSearch
                      ? 'Use "+ Add Link" to add any custom website.'
                      : 'Matching apps already in this category are listed below.'}
                  </p>
                </div>
              )}

              {/* Bottom Section: Already Added */}
              {addedApps.length > 0 && (
                <div className="pt-5 border-t border-border-hairline">
                  <div className="flex items-center gap-2 mb-3.5">
                    <h3 className="text-[12px] font-medium text-text-tertiary">
                      Already in {category.name}
                    </h3>
                    <span className="text-[11px] font-medium text-text-tertiary/80 tabular-nums">
                      {addedApps.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                    {addedApps.map((app) => {
                      const key = getDuplicateKey(app.url);
                      return (
                        <div
                          key={key}
                          aria-disabled="true"
                          className="relative flex flex-col items-center gap-2.5 px-2 py-3.5 rounded-2xl border text-center opacity-55 cursor-not-allowed bg-canvas/40 border-border-hairline select-none"
                        >
                          <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-full bg-surface-subtle text-[10px] font-medium text-text-secondary leading-none">
                            Added
                          </span>

                          <div className="w-12 h-12 flex items-center justify-center shrink-0">
                            <FaviconIcon
                              name={app.name}
                              url={app.url}
                              fallbackTextClass="text-[16px]"
                            />
                          </div>

                          <span className="w-full text-[12px] font-medium text-text-secondary leading-tight truncate px-0.5">
                            {app.name}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 px-4 sm:px-6 py-3.5 sm:py-4 border-t border-border-hairline bg-surface shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={availableApps.length === 0}
              onClick={handleToggleAll}
              className="text-[13px] font-medium text-text-secondary hover:text-text-primary disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              {allAvailableSelected ? 'Clear' : 'Select All Available'}
            </button>
            {selectedCount > 0 && !allAvailableSelected && (
              <button
                type="button"
                onClick={() => setSelectedKeys(new Set())}
                className="text-[13px] font-medium text-text-tertiary hover:text-text-primary transition-colors"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-[10px] text-[13px] font-medium text-text-secondary hover:text-text-primary hover:bg-surface-subtle transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedCount === 0}
              onClick={handleSubmit}
              className="h-9 px-4 rounded-[10px] bg-accent text-accent-text text-[13px] font-medium hover:opacity-85 active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none transition-all"
            >
              Add Selected ({selectedCount})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
