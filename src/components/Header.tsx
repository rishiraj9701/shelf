import { useEffect, useRef, useState } from 'react';
import {
  DatabaseBackup,
  Download,
  Github,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ThemeMode } from '../types/bookmark';
import { ShelfLogo } from './ShelfLogo';

const GITHUB_REPO = 'rishiraj9701/shelf';
const GITHUB_URL = `https://github.com/${GITHUB_REPO}`;
const STARS_CACHE_KEY = `shelf-gh-stars:${GITHUB_REPO}`;

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSearchEnter: () => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAddCategory: () => void;
  onExport: () => void;
  onImportFile: (file: File) => void;
  onResetEmpty: () => void;
  onResetDefaults: () => void;
}

function formatStarCount(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1).replace(/\.0$/, '')}k`;
  }
  return String(count);
}

export function Header({
  searchQuery,
  onSearchChange,
  onSearchEnter,
  searchInputRef,
  theme,
  onToggleTheme,
  onAddCategory,
  onExport,
  onImportFile,
  onResetEmpty,
  onResetDefaults,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [starCount, setStarCount] = useState<number | null>(() => {
    try {
      const cached = sessionStorage.getItem(STARS_CACHE_KEY);
      if (cached !== null) {
        const parsed = Number(cached);
        if (Number.isFinite(parsed) && parsed >= 0) return parsed;
      }
    } catch {
      // Ignore sessionStorage access errors
    }
    return null;
  });

  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Skip API request until the placeholder repository slug is replaced
    if (starCount !== null || GITHUB_REPO.includes('YOUR_REPO_NAME')) return;
    let cancelled = false;

    fetch(`https://api.github.com/repos/${GITHUB_REPO}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { stargazers_count?: unknown } | null) => {
        if (cancelled || !data || typeof data.stargazers_count !== 'number') return;
        setStarCount(data.stargazers_count);
        try {
          sessionStorage.setItem(STARS_CACHE_KEY, String(data.stargazers_count));
        } catch {
          // Ignore storage write errors
        }
      })
      .catch(() => {
        // Silently ignore network or rate-limit errors
      });

    return () => {
      cancelled = true;
    };
  }, [starCount]);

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
    <header className="sticky top-0 z-40 w-full h-14 bg-[#FFF7EE] dark:bg-[#0B0908]/90 border-b border-[#E9DAC8] dark:border-white/[0.08]">
      <div className="mx-auto max-w-[1160px] h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sm:gap-6">
        {/* Left: Brand Mark */}
        <div className="flex items-center gap-2 select-none shrink-0">
          <ShelfLogo className="h-6 w-6" />
          <span className="text-[18px] font-semibold tracking-tight leading-none text-[#141414] dark:text-[#F5F4F2] hidden sm:inline">
            Shelf
          </span>
        </div>

        {/* Center: Flat Command Search */}
        <div className="flex-1 max-w-sm min-w-0">
          <div className="relative flex items-center">
            <Search className="w-[14px] h-[14px] text-[#8C7E70] absolute left-3 pointer-events-none" />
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
              placeholder="Search bookmarks..."
              aria-label="Search bookmarks"
              className="w-full h-9 pl-9 pr-8 sm:pr-11 rounded-lg bg-white dark:bg-[#14110F] border border-[#E4D5C3] dark:border-white/10 text-[13px] font-medium text-[#141414] dark:text-[#F5F4F2] placeholder:font-normal placeholder:text-[#8C7E70] dark:placeholder:text-[#A8A098] focus:outline-none focus:border-[#D96B16] dark:focus:border-[#E67E22] transition-colors duration-150"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-2 flex items-center justify-center w-5 h-5 rounded text-[#8C7E70] hover:text-[#141414] dark:hover:text-[#F5F4F2] transition-colors duration-150"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span
                aria-hidden="true"
                className="hidden sm:inline font-mono text-[11px] text-[#8C7E70] absolute right-3 pointer-events-none select-none"
              >
                ⌘K
              </span>
            )}
          </div>
        </div>

        {/* Right: Disciplined Action Group */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* GitHub Star Button */}
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Star Shelf on GitHub"
            title="Star on GitHub"
            className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-lg border border-[#E4D5C3] dark:border-white/10 bg-white dark:bg-[#14110F] text-[13px] font-medium text-[#141414] dark:text-[#D6CFC7] hover:border-[#C9B6A0] dark:hover:text-[#F5F4F2] dark:hover:border-[rgba(230,126,34,0.35)] transition-colors duration-150 shrink-0"
          >
            <Github className="w-[14px] h-[14px] shrink-0" />
            <span className="hidden sm:inline">Star</span>
            {starCount !== null && (
              <span className="border-l border-[#E4D5C3] dark:border-white/10 pl-2 ml-0.5 text-[#6E6256] dark:text-[#A69B90] tabular-nums">
                {formatStarCount(starCount)}
              </span>
            )}
          </a>

          {/* Backup Dropdown (Ghost Icon Button) */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Backup and Restore"
              aria-expanded={menuOpen}
              title="Backup & Restore"
              className={`flex items-center justify-center w-9 h-9 rounded-lg text-[13px] font-medium transition-colors duration-150 ${
                menuOpen
                  ? 'bg-black/[0.06] dark:bg-white/[0.08] text-[#141414] dark:text-[#F5F4F2]'
                  : 'text-[#5C534A] hover:text-[#141414] hover:bg-black/[0.05] dark:text-[#D6CFC7] dark:hover:text-[#F5F4F2] dark:hover:bg-white/[0.06]'
              }`}
            >
              <DatabaseBackup className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-lg bg-white dark:bg-[#191512] border border-[#E4D5C3] dark:border-white/10 py-1.5 shadow-[var(--modal-shadow)] z-50">
                <button
                  type="button"
                  onClick={() => {
                    onExport();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-[13px] font-medium text-[#141414] dark:text-[#F5F4F2] hover:bg-[#F7EAE0] dark:hover:bg-white/[0.06] transition-colors duration-150"
                >
                  <Download className="w-4 h-4 text-[#5C534A] dark:text-[#A8A098]" />
                  Download Backup
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-[13px] font-medium text-[#141414] dark:text-[#F5F4F2] hover:bg-[#F7EAE0] dark:hover:bg-white/[0.06] transition-colors duration-150"
                >
                  <Upload className="w-4 h-4 text-[#5C534A] dark:text-[#A8A098]" />
                  Restore Backup
                </button>
                <div className="my-1.5 h-px bg-[#E9DAC8] dark:bg-white/10" />
                <button
                  type="button"
                  onClick={() => {
                    onResetDefaults();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-[13px] font-medium text-[#141414] dark:text-[#F5F4F2] hover:bg-[#F7EAE0] dark:hover:bg-white/[0.06] transition-colors duration-150"
                >
                  <RotateCcw className="w-4 h-4 text-[#5C534A] dark:text-[#A8A098]" />
                  Reset to Defaults
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetEmpty();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-[13px] font-medium text-red-600 dark:text-red-400 hover:bg-[#F7EAE0] dark:hover:bg-white/[0.06] transition-colors duration-150"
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

          {/* Theme Toggle (Ghost Icon Button) */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            className="flex items-center justify-center w-9 h-9 rounded-lg text-[#5C534A] hover:text-[#141414] hover:bg-black/[0.05] dark:text-[#D6CFC7] dark:hover:text-[#F5F4F2] dark:hover:bg-white/[0.06] transition-colors duration-150"
          >
            {theme === 'light' ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4" />
            )}
          </button>

          {/* Subtle Divider */}
          <span
            className="h-4 w-px bg-[#E4D5C3] dark:bg-white/10 mx-1"
            aria-hidden="true"
          />

          {/* Primary CTA: + Add Category */}
          <button
            type="button"
            onClick={onAddCategory}
            aria-label="Add Category"
            title="Add Category"
            className="inline-flex items-center justify-center gap-1.5 h-9 w-9 sm:w-auto px-0 sm:px-3 rounded-lg bg-[#141414] dark:bg-[#F5F4F2] text-white dark:text-[#0B0908] text-[13px] font-medium hover:bg-[#D96B16] dark:hover:bg-[#E67E22] hover:text-white dark:hover:text-[#0B0908] transition-colors duration-150 shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline whitespace-nowrap">Add Category</span>
          </button>
        </div>
      </div>
    </header>
  );
}
