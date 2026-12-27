import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Category } from '../types/bookmark';

interface CategoryModalProps {
  isOpen: boolean;
  editingCategory?: Category | null;
  onClose: () => void;
  onSave: (name: string, id?: string) => void;
}

export function CategoryModal({
  isOpen,
  editingCategory,
  onClose,
  onSave,
}: CategoryModalProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setName(editingCategory?.name ?? '');
    setError('');
  }, [isOpen, editingCategory]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a category name.');
      return;
    }
    onSave(trimmed, editingCategory?.id);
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
      aria-labelledby="category-modal-title"
    >
      <div className="w-[calc(100%-2rem)] max-w-[380px] max-h-[85dvh] overflow-y-auto rounded-2xl bg-surface border border-border-strong p-5 sm:p-6 shadow-[var(--modal-shadow)]">
        <div className="flex items-center justify-between mb-5">
          <h2
            id="category-modal-title"
            className="text-[16px] font-semibold tracking-[-0.015em] text-text-primary"
          >
            {editingCategory ? 'Rename Category' : 'New Category'}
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="cat-name"
              className="block text-[12.5px] font-medium text-text-secondary mb-1.5"
            >
              Category Name
            </label>
            <input
              id="cat-name"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="e.g., Reading List"
              className="w-full h-10 px-3 rounded-[10px] bg-canvas border border-border-hairline text-base sm:text-[14px] text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-focus focus:ring-2 focus:ring-focus/20 transition-all"
            />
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
              {editingCategory ? 'Save' : 'Create Category'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
