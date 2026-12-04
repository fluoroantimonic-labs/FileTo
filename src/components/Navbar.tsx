import { ArrowRightLeft, Moon, Sun } from 'lucide-react';
import type { FileFormat } from '../types/converter';

interface NavbarProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onSelectPreset: (target: FileFormat, scrollId?: string) => void;
  onOpenEditor: () => void;
}

export function Navbar({ isDark, onToggleTheme, onSelectPreset, onOpenEditor }: NavbarProps) {
  return (
    <header className="w-full border-b border-black/8 dark:border-white/8 bg-[#fafaf8]/85 dark:bg-[#13120f]/85 backdrop-blur-md sticky top-0 z-40">
      <div className="w-full px-6 sm:px-10 lg:px-16 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-md"
        >
          <span className="w-7 h-7 rounded-md bg-emerald-600/15 dark:bg-emerald-500/20 border border-emerald-600/30 dark:border-emerald-500/35 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
            <ArrowRightLeft className="w-4 h-4" />
          </span>
          <span className="text-base font-semibold tracking-tight text-stone-900 dark:text-stone-100">
            FileTo
          </span>
        </a>

        {/* Zone 2: 4–5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm text-stone-600 dark:text-stone-300">
          <button
            type="button"
            onClick={() => onSelectPreset('docx')}
            className="hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Markdown to Word
          </button>
          <button
            type="button"
            onClick={() => onSelectPreset('pdf')}
            className="hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Markdown to PDF
          </button>
          <button
            type="button"
            onClick={() => onSelectPreset('csv', 'tools-directory')}
            className="hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Data Tools
          </button>
          <button
            type="button"
            onClick={() => onSelectPreset('webp', 'tools-directory')}
            className="hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Image Tools
          </button>
          <a
            href="#tools-directory"
            className="hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            All Formats
          </a>
        </nav>

        {/* Zone 3: Primary action + theme toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="p-2 rounded-lg text-stone-600 dark:text-stone-300 hover:text-stone-950 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/8 transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenEditor}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Live Editor
          </button>
        </div>
      </div>
    </header>
  );
}
