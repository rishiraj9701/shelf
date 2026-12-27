import { useEffect, useRef, useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ExternalLink, Pencil, Trash2, Zap } from 'lucide-react';
import type { Bookmark } from '../types/bookmark';
import { FaviconIcon } from './FaviconIcon';

interface BookmarkTileVisualProps {
  name: string;
  url: string;
  isDragging?: boolean;
}

export function BookmarkTileVisual({
  name,
  url,
  isDragging = false,
}: BookmarkTileVisualProps) {
  return (
    <div className="flex flex-col items-center gap-2.5 w-full max-w-[112px] select-none">
      <div
        className={`squircle-tile flex items-center justify-center ${
          isDragging ? 'squircle-dragging' : ''
        }`}
      >
        <FaviconIcon name={name} url={url} size={46} />
      </div>
      <span className="w-full text-center text-[13px] sm:text-[13.5px] font-medium leading-tight text-text-primary truncate px-0.5">
        {name || 'Untitled'}
      </span>
    </div>
  );
}

interface BookmarkTileProps {
  bookmark: Bookmark;
  onEdit: (bookmark: Bookmark) => void;
  onDelete: (id: string) => void;
  onToggleQuickPick?: (bookmark: Bookmark) => void;
  isInQuickPicks?: boolean;
  isQuickPicksCategory?: boolean;
  disableDrag?: boolean;
}

export function BookmarkTile({
  bookmark,
  onEdit,
  onDelete,
  onToggleQuickPick,
  isInQuickPicks = false,
  isQuickPicksCategory = false,
  disableDrag = false,
}: BookmarkTileProps) {
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(
    null
  );
  const menuRef = useRef<HTMLDivElement>(null);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: bookmark.id,
    disabled: disableDrag,
    data: {
      type: 'bookmark',
      bookmark,
    },
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  useEffect(() => {
    if (!contextMenu) return;
    const handleClose = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return;
      if (
        e instanceof MouseEvent &&
        menuRef.current &&
        menuRef.current.contains(e.target as Node)
      ) {
        return;
      }
      setContextMenu(null);
    };
    const handleScroll = () => setContextMenu(null);
    window.addEventListener('mousedown', handleClose);
    window.addEventListener('keydown', handleClose);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      window.removeEventListener('mousedown', handleClose);
      window.removeEventListener('keydown', handleClose);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [contextMenu]);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  };

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        {...attributes}
        {...listeners}
        onContextMenu={handleContextMenu}
        className="group relative flex flex-col items-center w-full max-w-[112px] outline-none"
      >
        {/* Subtle hover actions */}
        <div
          className="absolute -top-1.5 -right-0.5 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-150"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {onToggleQuickPick && !isQuickPicksCategory && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleQuickPick(bookmark);
              }}
              aria-label={
                isInQuickPicks
                  ? `Remove ${bookmark.name} from Quick Picks`
                  : `Add ${bookmark.name} to Quick Picks`
              }
              title={
                isInQuickPicks
                  ? 'Remove from Quick Picks'
                  : 'Add to Quick Picks'
              }
              className={`flex items-center justify-center w-6 h-6 rounded-full border shadow-sm transition-colors ${
                isInQuickPicks
                  ? 'bg-accent border-accent text-accent-text hover:opacity-85'
                  : 'bg-surface border-border-strong text-text-secondary hover:text-text-primary'
              }`}
            >
              <Zap
                className={`w-3 h-3 ${isInQuickPicks ? 'fill-current' : ''}`}
              />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onEdit(bookmark);
            }}
            aria-label={`Edit ${bookmark.name}`}
            title="Edit"
            className="flex items-center justify-center w-6 h-6 rounded-full bg-surface border border-border-strong text-text-secondary hover:text-text-primary shadow-sm transition-colors"
          >
            <Pencil className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onDelete(bookmark.id);
            }}
            aria-label={`Delete ${bookmark.name}`}
            title="Delete"
            className="flex items-center justify-center w-6 h-6 rounded-full bg-surface border border-border-strong text-text-secondary hover:text-red-600 dark:hover:text-red-400 shadow-sm transition-colors"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>

        <a
          href={bookmark.url}
          target="_blank"
          rel="noopener noreferrer"
          draggable={false}
          className="flex flex-col items-center gap-2.5 w-full rounded-[24px] focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-4"
        >
          <div className="squircle-tile flex items-center justify-center">
            <FaviconIcon name={bookmark.name} url={bookmark.url} size={46} />
          </div>
          <span className="w-full text-center text-[13px] sm:text-[13.5px] font-medium leading-tight text-text-primary truncate px-0.5">
            {bookmark.name}
          </span>
        </a>
      </div>

      {contextMenu && (
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            top: Math.min(contextMenu.y, window.innerHeight - 140),
            left: Math.min(contextMenu.x, window.innerWidth - 180),
            zIndex: 100,
          }}
          className="min-w-[160px] rounded-xl bg-surface border border-border-strong py-1.5 shadow-[var(--modal-shadow)]"
        >
          <a
            href={bookmark.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setContextMenu(null)}
            className="flex items-center gap-2.5 px-3 py-1.5 text-[13px] text-text-primary hover:bg-surface-subtle transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-text-secondary" />
            Open in new tab
          </a>
          {onToggleQuickPick && !isQuickPicksCategory && (
            <button
              type="button"
              onClick={() => {
                setContextMenu(null);
                onToggleQuickPick(bookmark);
              }}
              className="flex w-full items-center gap-2.5 px-3 py-1.5 text-[13px] text-text-primary hover:bg-surface-subtle transition-colors"
            >
              <Zap
                className={`w-3.5 h-3.5 ${
                  isInQuickPicks
                    ? 'text-text-primary fill-current'
                    : 'text-text-secondary'
                }`}
              />
              {isInQuickPicks ? 'Remove from Quick Picks' : 'Add to Quick Picks'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setContextMenu(null);
              onEdit(bookmark);
            }}
            className="flex w-full items-center gap-2.5 px-3 py-1.5 text-[13px] text-text-primary hover:bg-surface-subtle transition-colors"
          >
            <Pencil className="w-3.5 h-3.5 text-text-secondary" />
            Edit
          </button>
          <div className="my-1 h-px bg-border-hairline" />
          <button
            type="button"
            onClick={() => {
              setContextMenu(null);
              onDelete(bookmark.id);
            }}
            className="flex w-full items-center gap-2.5 px-3 py-1.5 text-[13px] text-red-600 dark:text-red-400 hover:bg-surface-subtle transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
        </div>
      )}
    </>
  );
}
