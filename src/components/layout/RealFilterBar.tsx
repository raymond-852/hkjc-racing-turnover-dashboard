import { CalendarRange, Flag, Upload } from 'lucide-react';
import type { RealDashboardTab, SeasonWindowFilter } from '../../types/realData';

interface RealFilterBarProps {
  activeTab: RealDashboardTab;
  onTabChange: (tab: RealDashboardTab) => void;
  windowFilter: SeasonWindowFilter;
  onWindowChange: (w: SeasonWindowFilter) => void;
  seasonCount: number;
  customRowCount: number;
  showEvents: boolean;
  onToggleEvents: () => void;
}

const TABS: { id: RealDashboardTab; label: string; shortLabel: string; badge?: string }[] = [
  { id: 'channels', label: '8-Season Channel Shift', shortLabel: 'Channels' },
  { id: 'operations', label: 'Racing Operations', shortLabel: 'Operations' },
  { id: 'commingle', label: 'Commingling & World Pool', shortLabel: 'Commingle' },
  { id: 'attendance_duty', label: 'Attendance & IRD Duty', shortLabel: 'Duty & Crowds' },
  { id: 'marquee', label: 'Verified Marquee Days', shortLabel: 'Marquee' },
  { id: 'custom_lab', label: 'Custom Raw Data Lab', shortLabel: 'Custom Lab' },
];

export function RealFilterBar({
  activeTab,
  onTabChange,
  windowFilter,
  onWindowChange,
  seasonCount,
  customRowCount,
  showEvents,
  onToggleEvents,
}: RealFilterBarProps) {
  const supportsEventOverlays =
    activeTab === 'channels' ||
    activeTab === 'operations' ||
    activeTab === 'commingle' ||
    activeTab === 'attendance_duty';
  return (
    <div className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface-card)]/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1480px] px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 py-2">
          <nav className="flex gap-1 overflow-x-auto" aria-label="Real-Data Dashboard Tabs">
            {TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onTabChange(t.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? 'bg-[#004B3E] text-white shadow-xs dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.id === 'custom_lab' && <Upload className="h-3.5 w-3.5 opacity-80" />}
                  <span className="hidden md:inline">{t.label}</span>
                  <span className="md:hidden">{t.shortLabel}</span>
                  {t.id === 'custom_lab' && customRowCount > 0 && (
                    <span className="rounded-full bg-amber-400/25 px-1.5 py-0.2 text-[10px] font-bold">
                      {customRowCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {activeTab !== 'custom_lab' && (
            <div className="flex flex-wrap items-center gap-2">
              {supportsEventOverlays && (
                <button
                  type="button"
                  onClick={onToggleEvents}
                  aria-pressed={showEvents}
                  title="Toggle special event & government policy overlays on charts"
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    showEvents
                      ? 'border-blue-500/40 bg-blue-500/12 text-blue-800 dark:text-blue-300'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>Events: {showEvents ? 'ON' : 'OFF'}</span>
                </button>
              )}

              <div className="hidden items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] sm:flex">
                <CalendarRange className="h-3.5 w-3.5 text-[#004B3E] dark:text-emerald-400" />
                <span>Window:</span>
              </div>
              <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-page)] p-0.5 text-xs">
                {(
                  [
                    ['ALL_8', '8 Seasons (18/19–25/26)'],
                    ['POST_COVID_4', '4 Seasons (22/23–25/26)'],
                    ['RECENT_3', 'Recent 3 (23/24–25/26)'],
                  ] as [SeasonWindowFilter, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => onWindowChange(val)}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      windowFilter === val
                        ? 'bg-[#004B3E] text-white dark:bg-emerald-500/30 dark:text-emerald-200'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="hidden lg:inline">{label}</span>
                    <span className="lg:hidden">
                      {val === 'ALL_8' ? '8Y' : val === 'POST_COVID_4' ? '4Y' : '3Y'}
                    </span>
                  </button>
                ))}
              </div>
              <span className="hidden font-mono-num text-[11px] text-[var(--text-secondary)] xl:inline">
                {seasonCount} verified seasons
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
