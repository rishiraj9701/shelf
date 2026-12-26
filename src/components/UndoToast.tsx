import { Undo2, X } from 'lucide-react';
import type { UndoToastState } from '../types/bookmark';

interface UndoToastProps {
  toast: UndoToastState | null;
  onUndo: () => void;
  onDismiss: () => void;
}

export function UndoToast({ toast, onUndo, onDismiss }: UndoToastProps) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 sm:gap-3 min-h-11 py-1.5 pl-4 pr-2 rounded-full bg-accent text-accent-text shadow-[var(--modal-shadow)] max-w-[calc(100vw-2rem)]"
    >
      <span className="text-[13px] font-medium truncate">
        {toast.message}
      </span>
      <button
        type="button"
        onClick={onUndo}
        className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-accent-text/15 hover:bg-accent-text/25 text-[12.5px] font-semibold transition-colors"
      >
        <Undo2 className="w-3.5 h-3.5" />
        Undo
      </button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="flex items-center justify-center w-6 h-6 rounded-full opacity-70 hover:opacity-100 transition-opacity"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
