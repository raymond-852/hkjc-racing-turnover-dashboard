import { useEffect } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  Database,
  ExternalLink,
  GitBranch,
  Info,
  Target,
  X,
} from 'lucide-react';
import { CHART_INFO_REGISTRY, type ChartInfoId } from '../../data/chartInfo';
import type { DashboardFilters, MeetingRecord, RaceRecord } from '../../types/racing';

export interface ActiveSliceContext {
  filters: DashboardFilters;
  meetingCount: number;
  raceCount: number;
  liveCount: number;
  calibratedCount: number;
  customCount: number;
  selectedMeeting?: MeetingRecord | null;
  selectedRace?: RaceRecord | null;
}

interface ChartInfoButtonProps {
  onClick: () => void;
  chartTitle: string;
}

export function ChartInfoButton({ onClick, chartTitle }: ChartInfoButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`About ${chartTitle}`}
      title="View chart objective, assumptions & direct data sources"
      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-page)] px-2 py-1 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-[#004B3E] hover:bg-[#004B3E]/8 hover:text-[#004B3E] dark:hover:border-emerald-400 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-300"
    >
      <Info className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">Info</span>
    </button>
  );
}

interface ChartInfoModalProps {
  infoId: ChartInfoId | null;
  onClose: () => void;
  context: ActiveSliceContext;
}

function buildDirectHkjcRaceUrl(meeting: MeetingRecord, race?: RaceRecord | null): string | null {
  if (meeting.meetingType !== 'Local') return null;
  const slashDate = meeting.date.replace(/-/g, '/');
  const raceNo = race?.raceNo ?? 1;
  return `https://racing.hkjc.com/racing/information/English/Racing/LocalResults.aspx?RaceDate=${slashDate}&Racecourse=${meeting.venue}&RaceNo=${raceNo}`;
}

export function ChartInfoModal({ infoId, onClose, context }: ChartInfoModalProps) {
  useEffect(() => {
    if (!infoId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [infoId, onClose]);

  if (!infoId) return null;
  const spec = CHART_INFO_REGISTRY[infoId];

  const provenanceStyle =
    spec.provenanceKind === 'verified_macro'
      ? 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/30'
      : spec.provenanceKind === 'hybrid_reconciled'
        ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30'
        : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30';

  const venueLabel =
    context.filters.venue === 'ALL'
      ? 'All Venues'
      : context.filters.venue === 'ST'
        ? 'Sha Tin'
        : context.filters.venue === 'HV'
          ? 'Happy Valley'
          : 'Simulcast';

  const channelLabel =
    context.filters.channel === 'ALL'
      ? 'All Channels'
      : context.filters.channel === 'LOCAL_HK'
        ? 'HK Local Only'
        : 'Commingling / WP Only';

  const directRaceUrl =
    (infoId === 'explorer_race_profile' || infoId === 'explorer_pool_breakdown') &&
    context.selectedMeeting
      ? buildDirectHkjcRaceUrl(context.selectedMeeting, context.selectedRace)
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chart-info-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#004B3E] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase dark:bg-emerald-500/25 dark:text-emerald-200">
                {spec.lens}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${provenanceStyle}`}
              >
                {spec.provenanceBadge}
              </span>
            </div>
            <h2
              id="chart-info-modal-title"
              className="font-display mt-1.5 text-base font-bold text-[var(--text-primary)] sm:text-lg"
            >
              {spec.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close chart information"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live Active-Filter Context Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-page)] px-5 py-2.5 text-[11px] text-[var(--text-secondary)]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-[var(--text-primary)]">Active Slice:</span>
            <span>{context.filters.season === 'ALL' ? 'All 4 Seasons' : `Season ${context.filters.season}`}</span>
            <span>·</span>
            <span>{venueLabel}</span>
            <span>·</span>
            <span>{channelLabel}</span>
          </div>
          <div className="font-mono-num flex flex-wrap items-center gap-2 text-[11px]">
            <span className="font-semibold text-[var(--text-primary)]">
              {context.meetingCount} meetings / {context.raceCount.toLocaleString()} races
            </span>
            <span className="opacity-40">|</span>
            <span>
              {context.liveCount} Live · {context.calibratedCount} Calibrated
              {context.customCount > 0 ? ` · ${context.customCount} Custom` : ''}
            </span>
          </div>
        </div>

        {/* Scrollable 4-Section Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 text-xs leading-relaxed text-[var(--text-secondary)]">
          {/* 1. Objective */}
          <section className="rounded-xl border border-[#004B3E]/20 bg-[#004B3E]/5 p-4 dark:border-emerald-500/25 dark:bg-emerald-500/8">
            <div className="flex items-center gap-2 font-display text-xs font-bold tracking-wide text-[#004B3E] uppercase dark:text-emerald-300">
              <Target className="h-4 w-4" />
              <span>1. Chart Objective</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-primary)]">
              {spec.objective}
            </p>
          </section>

          {/* 2. How to Read / Metric Definition */}
          <section>
            <div className="flex items-center gap-2 font-display text-xs font-bold tracking-wide text-[var(--text-primary)] uppercase">
              <BookOpenCheck className="h-4 w-4 text-[#004B3E] dark:text-emerald-400" />
              <span>2. How to Read &amp; Metric Definition</span>
            </div>
            <ul className="mt-2 space-y-1.5 pl-4">
              {spec.howToRead.map((item, idx) => (
                <li key={idx} className="list-disc text-[var(--text-secondary)]">
                  {item}
                </li>
              ))}
            </ul>
          </section>

          {/* 3. Special Notes & Assumptions */}
          <section className="rounded-xl border border-amber-500/25 bg-amber-500/8 p-4">
            <div className="flex items-center gap-2 font-display text-xs font-bold tracking-wide text-amber-800 uppercase dark:text-amber-300">
              <AlertTriangle className="h-4 w-4" />
              <span>3. Special Notes &amp; Assumptions</span>
            </div>
            <ul className="mt-2 space-y-1.5 pl-4">
              {spec.assumptions.map((note, idx) => (
                <li key={idx} className="list-disc text-[var(--text-primary)]/90">
                  {note}
                </li>
              ))}
            </ul>
          </section>

          {/* 4. Direct Data Sources */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 font-display text-xs font-bold tracking-wide text-[var(--text-primary)] uppercase">
              <Database className="h-4 w-4 text-[#004B3E] dark:text-emerald-400" />
              <span>4. Direct Data Sources &amp; Official Links</span>
            </div>

            {directRaceUrl && context.selectedMeeting && (
              <a
                href={directRaceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 transition hover:bg-emerald-500/16"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-900 dark:text-emerald-200">
                    <span>
                      Direct HKJC Official Result Page: {context.selectedMeeting.date}{' '}
                      ({context.selectedMeeting.venue})
                      {context.selectedRace ? ` · Race ${context.selectedRace.raceNo}` : ''}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate font-mono text-[10px] text-emerald-800/80 dark:text-emerald-300/80">
                    {directRaceUrl}
                  </p>
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
              </a>
            )}

            <div className="space-y-2">
              {spec.officialSources.map((src) => (
                <a
                  key={src.url}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] p-3 transition hover:border-[#004B3E] hover:bg-[var(--surface-subtle)]/70 dark:hover:border-emerald-400"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-[var(--text-primary)] group-hover:text-[#004B3E] dark:group-hover:text-emerald-300">
                        {src.label}
                      </span>
                      <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-[var(--text-secondary)] uppercase">
                        {src.tag}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      {src.description}
                    </p>
                    <p className="mt-1 truncate font-mono text-[10px] text-[#004B3E]/85 dark:text-emerald-400/85">
                      {src.url}
                    </p>
                  </div>
                  <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-secondary)] group-hover:text-[#004B3E] dark:group-hover:text-emerald-300" />
                </a>
              ))}
            </div>

            {/* Compiled Dataset & ETL Audit Links */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--text-primary)]">
                <GitBranch className="h-3.5 w-3.5 text-[#C8A24A]" />
                <span>Repository Data &amp; ETL Audit Trail (GitHub)</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {spec.repoSources.map((repo) => (
                  <a
                    key={repo.url}
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-primary)] transition hover:border-[#004B3E] hover:text-[#004B3E] dark:hover:border-emerald-400 dark:hover:text-emerald-300"
                  >
                    <span>{repo.label}</span>
                    <code className="text-[10px] text-[var(--text-secondary)]">{repo.path}</code>
                    <ExternalLink className="h-3 w-3 opacity-70" />
                  </a>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/40 px-5 py-3">
          <span className="text-[11px] text-[var(--text-secondary)]">
            Press <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] px-1.5 py-0.5 font-mono text-[10px]">Esc</kbd> or click outside to close
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#004B3E] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#003b31] dark:bg-emerald-500 dark:text-slate-950"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
