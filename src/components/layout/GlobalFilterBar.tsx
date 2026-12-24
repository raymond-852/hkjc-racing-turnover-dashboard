import { Filter, RotateCcw } from 'lucide-react';
import type {
  ChannelFilter,
  DashboardFilters,
  DashboardTab,
  MeetingTypeFilter,
  VenueFilter,
} from '../../types/racing';

interface GlobalFilterBarProps {
  filters: DashboardFilters;
  onChange: (next: DashboardFilters) => void;
  seasons: string[];
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
  filteredMeetingCount: number;
  filteredRaceCount: number;
}

const TABS: { id: DashboardTab; label: string; shortLabel: string }[] = [
  { id: 'executive', label: 'Executive & YoY', shortLabel: 'Executive' },
  { id: 'pools', label: 'Betting Pool Mix', shortLabel: 'Pools' },
  { id: 'races', label: 'Race & Horse Class', shortLabel: 'Class & Race' },
  { id: 'commingle', label: 'Commingle & Simulcast', shortLabel: 'Commingle' },
  { id: 'explorer', label: 'Meeting Explorer', shortLabel: 'Explorer' },
];

export function GlobalFilterBar({
  filters,
  onChange,
  seasons,
  activeTab,
  onTabChange,
  filteredMeetingCount,
  filteredRaceCount,
}: GlobalFilterBarProps) {
  const isDirty =
    filters.season !== 'ALL' ||
    filters.venue !== 'ALL' ||
    filters.meetingType !== 'ALL' ||
    filters.channel !== 'ALL';

  const reset = () =>
    onChange({
      season: 'ALL',
      venue: 'ALL',
      meetingType: 'ALL',
      channel: 'ALL',
    });

  return (
    <div className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface-card)]/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1480px] px-4 sm:px-6">
        {/* Top Row: Navigation Tabs */}
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)]/70">
          <nav className="-mb-px flex gap-1 overflow-x-auto py-1" aria-label="Dashboard Lenses">
            {TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onTabChange(t.id)}
                  className={`relative shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? 'bg-[#004B3E] text-white shadow-xs dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="hidden md:inline">{t.label}</span>
                  <span className="md:hidden">{t.shortLabel}</span>
                </button>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2 text-xs text-[var(--text-secondary)] lg:flex">
            <span className="font-mono-num font-semibold text-[var(--text-primary)]">
              {filteredMeetingCount}
            </span>
            <span>meetings</span>
            <span className="opacity-40">·</span>
            <span className="font-mono-num font-semibold text-[var(--text-primary)]">
              {filteredRaceCount.toLocaleString()}
            </span>
            <span>races</span>
          </div>
        </div>

        {/* Bottom Row: Global Cross-Filters */}
        <div className="flex flex-wrap items-center gap-2.5 py-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
            <Filter className="h-3.5 w-3.5 text-[#004B3E] dark:text-emerald-400" />
            <span>Slice:</span>
          </div>

          <select
            aria-label="Season filter"
            value={filters.season}
            onChange={(e) => onChange({ ...filters, season: e.target.value })}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-page)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:border-[#004B3E] focus:outline-none dark:focus:border-emerald-400"
          >
            <option value="ALL">All Seasons (23/24 – 26/27 YTD)</option>
            {seasons.map((s) => (
              <option key={s} value={s}>
                Season {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Venue filter"
            value={filters.venue}
            onChange={(e) => onChange({ ...filters, venue: e.target.value as VenueFilter })}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-page)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:border-[#004B3E] focus:outline-none dark:focus:border-emerald-400"
          >
            <option value="ALL">All Venues (ST + HV + Simulcast)</option>
            <option value="ST">Sha Tin (ST)</option>
            <option value="HV">Happy Valley (HV)</option>
            <option value="SIM">Overseas Simulcast (SIM)</option>
          </select>

          <select
            aria-label="Meeting type filter"
            value={filters.meetingType}
            onChange={(e) =>
              onChange({ ...filters, meetingType: e.target.value as MeetingTypeFilter })
            }
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-page)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:border-[#004B3E] focus:outline-none dark:focus:border-emerald-400"
          >
            <option value="ALL">All Meeting Types</option>
            <option value="LOCAL_DAY">Local Day Cards</option>
            <option value="LOCAL_NIGHT">Local Night Cards</option>
            <option value="MARQUEE">Marquee / Trophy Days</option>
            <option value="WORLD_POOL">World Pool Fixtures</option>
          </select>

          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-page)] p-0.5 text-xs">
            {(
              [
                ['ALL', 'All Channels'],
                ['LOCAL_HK', 'HK Local'],
                ['COMMINGLE', 'Commingling / WP'],
              ] as [ChannelFilter, string][]
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => onChange({ ...filters, channel: val })}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  filters.channel === val
                    ? 'bg-[#004B3E] text-white dark:bg-emerald-500/30 dark:text-emerald-200'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {isDirty && (
            <button
              type="button"
              onClick={reset}
              className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
