import {
  BookOpen,
  Download,
  Moon,
  Sun,
  Trophy,
  Upload,
} from 'lucide-react';
import type { DataManifest } from '../../types/racing';
import type { ThemeMode } from '../../hooks/useTheme';

interface HeaderProps {
  manifest: DataManifest | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onExportCsv: () => void;
  onOpenImport: () => void;
  onOpenMethodology: () => void;
  customMeetingsCount: number;
  onClearCustom: () => void;
}

export function Header({
  manifest,
  theme,
  onToggleTheme,
  onExportCsv,
  onOpenImport,
  onOpenMethodology,
  customMeetingsCount,
  onClearCustom,
}: HeaderProps) {
  const liveCount = manifest?.liveCapturedMeetings.length ?? 0;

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
              <span className="rounded-full border border-[#C8A24A]/40 bg-[#C8A24A]/15 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#F2D58B] uppercase">
                2023/24 – 2026/27 YTD
              </span>
              {liveCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  {liveCount} Live Captured
                </span>
              )}
              {customMeetingsCount > 0 && (
                <button
                  type="button"
                  onClick={onClearCustom}
                  className="inline-flex items-center gap-1 rounded-full bg-violet-400/25 px-2 py-0.5 text-[10px] font-semibold text-violet-100 hover:bg-violet-400/40"
                  title="Click to remove imported custom meetings"
                >
                  +{customMeetingsCount} Custom Rows ×
                </button>
              )}
            </div>
            <p className="text-xs text-emerald-100/75">
              Multi-Perspective Wagering &amp; Betting Behaviour Analytics · Pools · Horse Class · Simulcast · Commingling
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
            <span>Data &amp; Sources</span>
          </button>

          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-medium text-emerald-50 transition hover:bg-white/15"
          >
            <Upload className="h-3.5 w-3.5 text-[#E5C878]" />
            <span className="hidden sm:inline">Import CSV/JSON</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C8A24A]/50 bg-[#C8A24A]/20 px-3 py-1.5 text-xs font-semibold text-[#F8DF9C] transition hover:bg-[#C8A24A]/30"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export CSV</span>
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
