import { useMemo, useState } from 'react';
import type { DashboardFilters, DashboardTab, MeetingRecord, RaceRecord } from './types/racing';
import type { ChartInfoId } from './data/chartInfo';
import { useTheme } from './hooks/useTheme';
import { useRacingData } from './hooks/useRacingData';
import { exportMeetingsToCsv } from './utils/csv';
import { Header } from './components/layout/Header';
import { GlobalFilterBar } from './components/layout/GlobalFilterBar';
import { MethodologyDrawer } from './components/layout/MethodologyDrawer';
import { ImportModal } from './components/layout/ImportModal';
import { ChartInfoModal } from './components/charts/ChartInfoModal';
import { ExecutiveOverview } from './components/views/ExecutiveOverview';
import { PoolBehaviourView } from './components/views/PoolBehaviourView';
import { RaceClassView } from './components/views/RaceClassView';
import { CommingleSimulcastView } from './components/views/CommingleSimulcastView';
import { MeetingExplorerView } from './components/views/MeetingExplorerView';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<DashboardTab>('executive');
  const [filters, setFilters] = useState<DashboardFilters>({
    season: 'ALL',
    venue: 'ALL',
    meetingType: 'ALL',
    channel: 'ALL',
  });
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null);
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [activeChartInfo, setActiveChartInfo] = useState<ChartInfoId | null>(null);
  const [explorerContext, setExplorerContext] = useState<{
    meeting?: MeetingRecord | null;
    race?: RaceRecord | null;
  }>({});

  const {
    manifest,
    seasonsSummary,
    allMeetings,
    filteredMeetings,
    filteredRaces,
    racesByMeetingId,
    loadingBase,
    loadingRaces,
    error,
    customMeetingsCount,
    addCustomMeetings,
    clearCustomMeetings,
  } = useRacingData(filters);

  const seasons = manifest?.seasons.map((s) => s.season) ?? ['2023/24', '2024/25', '2025/26', '2026/27'];

  const sliceContext = useMemo(() => {
    let liveCount = 0;
    let calibratedCount = 0;
    let customCount = 0;
    for (const m of filteredMeetings) {
      if (m.provenance === 'live_captured') liveCount++;
      else if (m.provenance === 'custom_import') customCount++;
      else calibratedCount++;
    }
    return {
      filters,
      meetingCount: filteredMeetings.length,
      raceCount: filteredMeetings.reduce((a, m) => a + m.raceCount, 0),
      liveCount,
      calibratedCount,
      customCount,
      selectedMeeting: explorerContext.meeting ?? null,
      selectedRace: explorerContext.race ?? null,
    };
  }, [filters, filteredMeetings, explorerContext]);

  const handleOpenChartInfo = (
    id: ChartInfoId,
    extra?: { meeting?: MeetingRecord | null; race?: RaceRecord | null },
  ) => {
    setExplorerContext(extra ?? {});
    setActiveChartInfo(id);
  };

  const handleJumpToMeeting = (meeting: MeetingRecord) => {
    setSelectedMeetingId(meeting.id);
    setActiveTab('explorer');
  };

  const handleExportCsv = () => {
    const suffix = filters.season === 'ALL' ? 'all-seasons' : filters.season.replace('/', '-');
    exportMeetingsToCsv(filteredMeetings, `hkjc-turnover-${suffix}.csv`);
  };

  return (
    <div className="min-h-screen bg-[var(--surface-page)] text-[var(--text-primary)]">
      <Header
        manifest={manifest}
        theme={theme}
        onToggleTheme={toggleTheme}
        onExportCsv={handleExportCsv}
        onOpenImport={() => setImportOpen(true)}
        onOpenMethodology={() => setMethodologyOpen(true)}
        customMeetingsCount={customMeetingsCount}
        onClearCustom={clearCustomMeetings}
      />

      <GlobalFilterBar
        filters={filters}
        onChange={setFilters}
        seasons={seasons}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        filteredMeetingCount={filteredMeetings.length}
        filteredRaceCount={filteredMeetings.reduce((a, m) => a + m.raceCount, 0)}
      />

      <main className="mx-auto max-w-[1480px] px-4 py-6 sm:px-6">
        {error && (
          <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
            <strong>Data Load Error:</strong> {error}
          </div>
        )}

        {loadingBase ? (
          <div className="flex h-80 flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)]">
            <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#004B3E] border-t-transparent dark:border-emerald-400" />
            <p className="text-sm font-medium text-[var(--text-secondary)]">
              Loading HKJC racing turnover telemetry...
            </p>
          </div>
        ) : (
          <>
            {activeTab === 'executive' && (
              <ExecutiveOverview
                meetings={filteredMeetings}
                allMeetings={allMeetings}
                races={filteredRaces}
                seasonsSummary={seasonsSummary}
                selectedSeason={filters.season}
                channel={filters.channel}
                theme={theme}
                onSelectMeeting={handleJumpToMeeting}
                onOpenInfo={handleOpenChartInfo}
              />
            )}

            {activeTab === 'pools' && (
              <PoolBehaviourView
                meetings={filteredMeetings}
                channel={filters.channel}
                theme={theme}
                onOpenInfo={handleOpenChartInfo}
              />
            )}

            {activeTab === 'races' && (
              <RaceClassView
                races={filteredRaces}
                loadingRaces={loadingRaces}
                channel={filters.channel}
                theme={theme}
                onOpenInfo={handleOpenChartInfo}
              />
            )}

            {activeTab === 'commingle' && (
              <CommingleSimulcastView
                meetings={filteredMeetings}
                seasonsSummary={seasonsSummary}
                theme={theme}
                onSelectMeeting={handleJumpToMeeting}
                onOpenInfo={handleOpenChartInfo}
              />
            )}

            {activeTab === 'explorer' && (
              <MeetingExplorerView
                meetings={filteredMeetings}
                racesByMeetingId={racesByMeetingId}
                channel={filters.channel}
                theme={theme}
                selectedMeetingId={selectedMeetingId}
                onSelectMeetingId={setSelectedMeetingId}
                onOpenInfo={handleOpenChartInfo}
              />
            )}
          </>
        )}
      </main>

      <footer className="mt-10 border-t border-[var(--border-subtle)] bg-[var(--surface-card)]/60 py-5 text-center text-xs text-[var(--text-secondary)]">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
          <span>
            HKJC Racing Turnover Monitor · Verified 2023/24–2025/26 Macro Benchmarks + Live GraphQL Race-Day Pipeline
          </span>
          <button
            type="button"
            onClick={() => setMethodologyOpen(true)}
            className="font-semibold text-[#004B3E] hover:underline dark:text-emerald-400"
          >
            View Provenance &amp; Methodology
          </button>
        </div>
      </footer>

      <MethodologyDrawer
        open={methodologyOpen}
        onClose={() => setMethodologyOpen(false)}
        manifest={manifest}
        seasonsSummary={seasonsSummary}
      />

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={(records) => {
          addCustomMeetings(records);
          setActiveTab('explorer');
          if (records[0]) setSelectedMeetingId(records[0].id);
        }}
      />

      <ChartInfoModal
        infoId={activeChartInfo}
        onClose={() => setActiveChartInfo(null)}
        context={sliceContext}
      />
    </div>
  );
}
