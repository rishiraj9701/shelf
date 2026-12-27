import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Bookmark, Category } from '../types/bookmark';
import { inferSiteName, isValidUrl, normalizeUrl } from '../utils/favicon';
import { BookmarkTileVisual } from './BookmarkTile';

interface BookmarkModalProps {
  isOpen: boolean;
  categories: Category[];
  defaultCategoryId?: string;
  editingBookmark?: Bookmark | null;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    name: string;
    url: string;
    categoryId: string;
  }) => void;
}

export function BookmarkModal({
  isOpen,
  categories,
  defaultCategoryId,
  editingBookmark,
  onClose,
  onSave,
}: BookmarkModalProps) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [error, setError] = useState('');
  const [nameTouched, setNameTouched] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingBookmark) {
      setName(editingBookmark.name);
      setUrl(editingBookmark.url);
      setCategoryId(editingBookmark.categoryId);
      setNameTouched(true);
    } else {
      setName('');
      setUrl('');
      setCategoryId(defaultCategoryId || categories[0]?.id || '');
      setNameTouched(false);
    }
    setError('');
  }, [isOpen, editingBookmark, defaultCategoryId, categories]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleUrlChange = (value: string) => {
    setUrl(value);
    setError('');
    if (!nameTouched) {
      const inferred = inferSiteName(value);
      if (inferred) setName(inferred);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setError('Please enter a website URL.');
      return;
    }
    if (!isValidUrl(trimmedUrl)) {
      setError('Please enter a valid URL (e.g., github.com).');
      return;
    }
    const finalName = name.trim() || inferSiteName(trimmedUrl) || 'Untitled';
    const targetCategoryId = categoryId || categories[0]?.id;
    if (!targetCategoryId) {
      setError('Please create a category first.');
      return;
    }
    onSave({
      id: editingBookmark?.id,
      name: finalName,
      url: normalizeUrl(trimmedUrl),
      categoryId: targetCategoryId,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bookmark-modal-title"
    >
      <div className="w-[calc(100%-2rem)] max-w-[420px] max-h-[85dvh] overflow-y-auto rounded-2xl bg-surface border border-border-strong p-5 sm:p-6 shadow-[var(--modal-shadow)]">
        <div className="flex items-center justify-between mb-5">
          <h2
            id="bookmark-modal-title"
            className="text-[16px] font-semibold tracking-[-0.015em] text-text-primary"
          >
            {editingBookmark ? 'Edit Bookmark' : 'Add Bookmark'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex items-center justify-center w-7 h-7 rounded-full text-text-tertiary hover:text-text-primary hover:bg-surface-subtle transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Squircle Preview */}
        <div className="flex flex-col items-center justify-center py-5 mb-5 rounded-xl bg-canvas border border-border-hairline">
          <BookmarkTileVisual
            name={name.trim() || inferSiteName(url) || 'Preview'}
            url={url}
          />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="bm-url"
              className="block text-[12.5px] font-medium text-text-secondary mb-1.5"
            >
              Website URL
            </label>
            <input
              id="bm-url"
              type="text"
              autoFocus
              value={url}
              onChange={(e) => handleUrlChange(e.target.value)}
              placeholder="github.com"
              className="w-full h-10 px-3 rounded-[10px] bg-canvas border border-border-hairline text-base sm:text-[14px] text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-focus focus:ring-2 focus:ring-focus/20 transition-all"
            />
          </div>

          <div>
            <label
              htmlFor="bm-name"
              className="block text-[12.5px] font-medium text-text-secondary mb-1.5"
            >
              Name
            </label>
            <input
              id="bm-name"
              type="text"
              value={name}
              onChange={(e) => {
                setNameTouched(true);
                setName(e.target.value);
              }}
              placeholder="GitHub"
              className="w-full h-10 px-3 rounded-[10px] bg-canvas border border-border-hairline text-base sm:text-[14px] text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-focus focus:ring-2 focus:ring-focus/20 transition-all"
            />
          </div>

          <div>
            <label
              htmlFor="bm-category"
              className="block text-[12.5px] font-medium text-text-secondary mb-1.5"
            >
              Category
            </label>
            <select
              id="bm-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full h-10 px-3 rounded-[10px] bg-canvas border border-border-hairline text-base sm:text-[14px] text-text-primary focus:outline-none focus:border-focus focus:ring-2 focus:ring-focus/20 transition-all"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <p className="text-[12.5px] text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-[10px] text-[13px] font-medium text-text-secondary hover:text-text-primary hover:bg-surface-subtle transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-[10px] bg-accent text-accent-text text-[13px] font-medium hover:bg-blue-600 hover:text-white active:scale-[0.98] transition-all"
            >
              {editingBookmark ? 'Save Changes' : 'Add Bookmark'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
