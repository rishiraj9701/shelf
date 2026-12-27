import { useEffect, useRef, useState } from 'react';
import {
  DatabaseBackup,
  Download,
  Github,
  Menu,
  Moon,
  RotateCcw,
  Search,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ThemeMode } from '../types/bookmark';
import { ShelfLogo } from './ShelfLogo';

const GITHUB_URL = 'https://github.com/rishiraj9701/shelf';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSearchEnter: () => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenMobileSidebar: () => void;
  onOpenMobileQr: () => void;
  onExport: () => void;
  onImportFile: (file: File) => void;
  onResetEmpty: () => void;
  onResetDefaults: () => void;
}

export function Header({
  searchQuery,
  onSearchChange,
  onSearchEnter,
  searchInputRef,
  theme,
  onToggleTheme,
  onOpenMobileSidebar,
  onOpenMobileQr,
  onExport,
  onImportFile,
  onResetEmpty,
  onResetDefaults,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportFile(file);
    }
    e.target.value = '';
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-20 w-full bg-canvas/85 backdrop-blur-md border-b border-border-hairline md:rounded-t-[20px]">
      <div className="w-full px-4 sm:px-6 lg:px-7 py-2.5 md:py-0 md:h-[60px] flex flex-wrap md:flex-nowrap items-center justify-between gap-y-2.5 gap-x-2 md:gap-x-4">
        {/* Left (mobile only): Hamburger + brand */}
        <div className="flex items-center gap-2.5 shrink-0 order-1 md:hidden">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            aria-label="Open shelves menu"
            className="flex items-center justify-center w-9 h-9 -ml-1 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-subtle transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 select-none">
            <ShelfLogo className="h-5 w-5" />
            <span className="text-[17px] font-semibold tracking-[-0.025em] leading-none text-text-primary">
              Shelf
            </span>
          </div>
        </div>

        {/* Search Input */}
        <div className="order-3 md:order-2 w-full md:flex-1 md:max-w-[300px] md:ml-auto min-w-0">
          <div className="relative flex items-center">
            <Search className="w-[14px] h-[14px] text-text-tertiary absolute left-3 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onSearchEnter();
                } else if (e.key === 'Escape') {
                  if (searchQuery) {
                    e.stopPropagation();
                    onSearchChange('');
                  } else {
                    searchInputRef.current?.blur();
                  }
                }
              }}
              placeholder="Search anything..."
              aria-label="Search bookmarks"
              className="w-full h-9 pl-9 pr-8 sm:pr-14 rounded-[10px] bg-surface border border-border-hairline text-base sm:text-[13px] font-normal text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-border-strong transition-colors duration-150"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-2 flex items-center justify-center w-5 h-5 rounded text-text-tertiary hover:text-text-primary transition-colors duration-150"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span
                aria-hidden="true"
                className="hidden sm:inline-flex items-center gap-1 absolute right-2 pointer-events-none select-none"
              >
                <kbd className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded bg-black/[0.05] dark:bg-white/[0.07] border border-border-hairline font-sans text-[10px] font-medium text-text-tertiary leading-none">
                  ⌘
                </kbd>
                <kbd className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded bg-black/[0.05] dark:bg-white/[0.07] border border-border-hairline font-sans text-[10px] font-medium text-text-tertiary leading-none">
                  K
                </kbd>
              </span>
            )}
          </div>
        </div>

        {/* Right: Global Controls */}
        <div className="flex items-center gap-1.5 shrink-0 order-2 md:order-3">
          {/* Open on Mobile (QR Sync) Button */}
          <button
            type="button"
            onClick={onOpenMobileQr}
            aria-label="Open on Mobile via QR code"
            title="Open on Mobile"
            className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-[10px] border border-border-hairline bg-surface text-[13px] font-medium text-text-primary hover:bg-surface-hover hover:border-border-strong transition-colors duration-150 shrink-0"
          >
            <Smartphone className="w-[14px] h-[14px] shrink-0" />
            <span className="hidden sm:inline">Mobile</span>
          </button>

          {/* GitHub Star Button */}
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Star Shelf on GitHub"
            title="Star on GitHub"
            className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-[10px] border border-border-hairline bg-surface text-[13px] font-medium text-text-primary hover:bg-surface-hover hover:border-border-strong transition-colors duration-150 shrink-0"
          >
            <Github className="w-[14px] h-[14px] shrink-0" />
            <span className="hidden min-[380px]:inline">Star</span>
          </a>

          {/* Backup Dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Backup and Restore"
              aria-expanded={menuOpen}
              title="Backup & Restore"
              className={`flex items-center justify-center w-9 h-9 rounded-[10px] border transition-colors duration-150 ${
                menuOpen
                  ? 'bg-surface-hover border-border-strong text-text-primary'
                  : 'bg-surface border-border-hairline text-text-secondary hover:text-text-primary hover:bg-surface-hover hover:border-border-strong'
              }`}
            >
              <DatabaseBackup className="w-[15px] h-[15px]" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-52 max-w-[calc(100vw-2rem)] rounded-xl bg-surface border border-border-strong py-1.5 shadow-[var(--modal-shadow)] z-50">
                <button
                  type="button"
                  onClick={() => {
                    onExport();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-[13px] font-medium text-text-primary hover:bg-surface-subtle transition-colors duration-150"
                >
                  <Download className="w-4 h-4 text-text-secondary" />
                  Download Backup
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-[13px] font-medium text-text-primary hover:bg-surface-subtle transition-colors duration-150"
                >
                  <Upload className="w-4 h-4 text-text-secondary" />
                  Restore Backup
                </button>
                <div className="my-1.5 h-px bg-border-hairline" />
                <button
                  type="button"
                  onClick={() => {
                    onResetDefaults();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-[13px] font-medium text-text-primary hover:bg-surface-subtle transition-colors duration-150"
                >
                  <RotateCcw className="w-4 h-4 text-text-secondary" />
                  Reset to Defaults
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetEmpty();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-[13px] font-medium text-red-600 dark:text-red-400 hover:bg-surface-subtle transition-colors duration-150"
                >
                  <Trash2 className="w-4 h-4" />
                  Clear All
                </button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            className="flex items-center justify-center w-9 h-9 rounded-[10px] border border-border-hairline bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover hover:border-border-strong transition-colors duration-150"
          >
            {theme === 'light' ? (
              <Moon className="w-[15px] h-[15px]" />
            ) : (
              <Sun className="w-[15px] h-[15px]" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
