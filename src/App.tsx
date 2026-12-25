import { useMemo, useState } from 'react';
import type { EventCategory, RealDashboardTab, SeasonWindowFilter } from './types/realData';
import type { ChartInfoId } from './data/chartInfo';
import { ALL_EVENT_CATEGORIES } from './utils/eventOverlays';
import { useTheme } from './hooks/useTheme';
import { useRealRacingData } from './hooks/useRealRacingData';
import { exportVerifiedSeasonsCsv } from './utils/csv';
import { Header } from './components/layout/Header';
import { RealFilterBar } from './components/layout/RealFilterBar';
import { MethodologyDrawer } from './components/layout/MethodologyDrawer';
import { ChartInfoModal } from './components/charts/ChartInfoModal';
import { ChannelShiftView } from './components/views/ChannelShiftView';
import { RacingOperationsView } from './components/views/RacingOperationsView';
import { CommingleWorldPoolView } from './components/views/CommingleWorldPoolView';
import { AttendanceDutyView } from './components/views/AttendanceDutyView';
import { MarqueeRecordsView } from './components/views/MarqueeRecordsView';
import { CustomDataLabView } from './components/views/CustomDataLabView';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<RealDashboardTab>('channels');
  const [windowFilter, setWindowFilter] = useState<SeasonWindowFilter>('ALL_8');
  const [showEvents, setShowEvents] = useState<boolean>(true);
  const [enabledCategories, setEnabledCategories] = useState<EventCategory[]>(ALL_EVENT_CATEGORIES);
  const [highlightedEventId, setHighlightedEventId] = useState<string | null>(null);
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [activeChartInfo, setActiveChartInfo] = useState<ChartInfoId | null>(null);

  const handleToggleCategory = (cat: EventCategory) => {
    setEnabledCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const {
    dataset,
    filteredSeasons,
    loading,
    error,
    customRows,
    customFilename,
    setCustomDataset,
    clearCustomDataset,
  } = useRealRacingData(windowFilter);

  const infoContext = useMemo(
    () => ({
      windowLabel:
        windowFilter === 'ALL_8'
          ? '8 Seasons (2018/19 – 2025/26)'
          : windowFilter === 'POST_COVID_4'
            ? 'Post-COVID 4 Seasons (2022/23 – 2025/26)'
            : 'Recent 3 Seasons (2023/24 – 2025/26)',
      seasonCount: filteredSeasons.length,
      lastVerifiedDate: dataset?.metadata.lastVerifiedDate ?? '2026-12-25',
    }),
    [windowFilter, filteredSeasons.length, dataset],
  );

  return (
    <div className="min-h-screen bg-[var(--surface-page)] text-[var(--text-primary)]">
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        onExportCsv={() => exportVerifiedSeasonsCsv(filteredSeasons)}
        onOpenMethodology={() => setMethodologyOpen(true)}
        customRowCount={customRows.length}
      />

      <RealFilterBar
        activeTab={activeTab}
        onTabChange={(t) => {
          setActiveTab(t);
          setHighlightedEventId(null);
        }}
        windowFilter={windowFilter}
        onWindowChange={setWindowFilter}
        seasonCount={filteredSeasons.length}
        customRowCount={customRows.length}
        showEvents={showEvents}
        onToggleEvents={() => setShowEvents((v) => !v)}
      />

      <main className="mx-auto max-w-[1480px] px-4 py-6 sm:px-6">
        {error && (
          <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
            <strong>Data Load Error:</strong> {error}
          </div>
        )}

        {loading || !dataset ? (
          <div className="flex h-80 flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)]">
            <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#004B3E] border-t-transparent dark:border-emerald-400" />
            <p className="text-sm font-medium text-[var(--text-secondary)]">
              Loading verified HKJC, World Pool &amp; HK IRD official datasets...
            </p>
          </div>
        ) : (
          <>
            {activeTab === 'channels' && (
              <ChannelShiftView
                seasons={filteredSeasons}
                allSeasons={dataset.seasons}
                events={dataset.events}
                regimes={dataset.regimes}
                showEvents={showEvents}
                enabledCategories={enabledCategories}
                onToggleCategory={handleToggleCategory}
                highlightedEventId={highlightedEventId}
                onSelectEvent={setHighlightedEventId}
                theme={theme}
                onOpenInfo={setActiveChartInfo}
              />
            )}

            {activeTab === 'operations' && (
              <RacingOperationsView
                seasons={filteredSeasons}
                allSeasons={dataset.seasons}
                venueProfiles={dataset.venueProfiles}
                raceClassHierarchy={dataset.raceClassHierarchy}
                events={dataset.events}
                regimes={dataset.regimes}
                showEvents={showEvents}
                enabledCategories={enabledCategories}
                onToggleCategory={handleToggleCategory}
                highlightedEventId={highlightedEventId}
                onSelectEvent={setHighlightedEventId}
                theme={theme}
                onOpenInfo={setActiveChartInfo}
              />
            )}

            {activeTab === 'commingle' && (
              <CommingleWorldPoolView
                seasons={filteredSeasons}
                milestones={dataset.worldPoolGlobalMilestones}
                topWorldPoolRaces={dataset.topWorldPoolRaces}
                events={dataset.events}
                regimes={dataset.regimes}
                showEvents={showEvents}
                enabledCategories={enabledCategories}
                onToggleCategory={handleToggleCategory}
                highlightedEventId={highlightedEventId}
                onSelectEvent={setHighlightedEventId}
                theme={theme}
                onOpenInfo={setActiveChartInfo}
              />
            )}

            {activeTab === 'attendance_duty' && (
              <AttendanceDutyView
                seasons={filteredSeasons}
                allSeasons={dataset.seasons}
                dutyStructure={dataset.bettingDutyStructure}
                events={dataset.events}
                regimes={dataset.regimes}
                showEvents={showEvents}
                enabledCategories={enabledCategories}
                onToggleCategory={handleToggleCategory}
                highlightedEventId={highlightedEventId}
                onSelectEvent={setHighlightedEventId}
                theme={theme}
                onOpenInfo={setActiveChartInfo}
              />
            )}

            {activeTab === 'marquee' && (
              <MarqueeRecordsView
                marqueeRacedays={dataset.marqueeRacedays}
                allSeasons={dataset.seasons}
                theme={theme}
                onOpenInfo={setActiveChartInfo}
              />
            )}

            {activeTab === 'custom_lab' && (
              <CustomDataLabView
                rows={customRows}
                filename={customFilename}
                onLoadFile={setCustomDataset}
                onClear={clearCustomDataset}
                theme={theme}
                onOpenInfo={setActiveChartInfo}
              />
            )}
          </>
        )}
      </main>

      <footer className="mt-10 border-t border-[var(--border-subtle)] bg-[var(--surface-card)]/60 py-5 text-center text-xs text-[var(--text-secondary)]">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
          <span>
            HKJC Racing Turnover Monitor · 100% Verified Official HKJC, World Pool &amp; HK IRD Data (2018/19 – 2025/26) · Zero Estimated Numbers
          </span>
          <button
            type="button"
            onClick={() => setMethodologyOpen(true)}
            className="font-semibold text-[#004B3E] hover:underline dark:text-emerald-400"
          >
            View Data Policy &amp; Official Sources
          </button>
        </div>
      </footer>

      <MethodologyDrawer
        open={methodologyOpen}
        onClose={() => setMethodologyOpen(false)}
        dataset={dataset}
      />

      <ChartInfoModal
        infoId={activeChartInfo}
        onClose={() => setActiveChartInfo(null)}
        context={infoContext}
      />
    </div>
  );
}
