import { BookOpen, Download, Moon, ShieldCheck, Sun, Trophy } from 'lucide-react';
import type { ThemeMode } from '../../hooks/useTheme';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onExportCsv: () => void;
  onOpenMethodology: () => void;
  customRowCount: number;
}

export function Header({
  theme,
  onToggleTheme,
  onExportCsv,
  onOpenMethodology,
  customRowCount,
}: HeaderProps) {
  return (
    <header className="border-b border-[var(--border-subtle)] bg-[#003D33] text-white dark:bg-[#0B1715]">
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#C8A24A] to-[#9A7828] text-[#052922] shadow-md">
            <Trophy className="h-5 w-5 stroke-[2.3]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
                HKJC Racing Turnover Monitor
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-400/15 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-200 uppercase">
                <ShieldCheck className="h-3 w-3" />
                100% Verified Public Data
              </span>
              <span className="rounded-full border border-[#C8A24A]/40 bg-[#C8A24A]/15 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#F2D58B] uppercase">
                2018/19 – 2025/26
              </span>
              {customRowCount > 0 && (
                <span className="rounded-full bg-violet-400/25 px-2 py-0.5 text-[10px] font-semibold text-violet-100">
                  Custom Lab: {customRowCount} Rows
                </span>
              )}
            </div>
            <p className="text-xs text-emerald-100/75">
              Official HKJC, World Pool &amp; HK IRD Wagering Behaviour Analytics · Zero Estimated Numbers
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenMethodology}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-medium text-emerald-50 transition hover:bg-white/15"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#E5C878]" />
            <span>Data Policy &amp; Sources</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C8A24A]/50 bg-[#C8A24A]/20 px-3 py-1.5 text-xs font-semibold text-[#F8DF9C] transition hover:bg-[#C8A24A]/30"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export Verified CSV</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle Light and Dark theme"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/8 text-emerald-50 transition hover:bg-white/15"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
