import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { Award, Calendar, ExternalLink, Layers, MapPin, MoonStar } from 'lucide-react';
import type {
  EventCategory,
  HistoricalEvent,
  HistoricalRegime,
  RaceClassTier,
  VenueOperationalProfile,
  VerifiedSeasonRecord,
} from '../../types/realData';
import type { ChartInfoId } from '../../data/chartInfo';
import type { ThemeMode } from '../../hooks/useTheme';
import { formatDeltaPct, formatPct, formatPP } from '../../utils/format';
import {
  ALL_EVENT_CATEGORIES,
  buildEventMarkLine,
  buildRegimeMarkArea,
  filterTabEvents,
} from '../../utils/eventOverlays';
import { getChartThemeTokens } from '../charts/EChart';
import { ChartCard } from '../charts/ChartCard';
import { KpiCard } from '../charts/KpiCard';
import { ChartInfoButton } from '../charts/ChartInfoModal';
import { EventTimelineStrip } from '../charts/EventTimelineStrip';

interface RacingOperationsViewProps {
  seasons: VerifiedSeasonRecord[];
  allSeasons: VerifiedSeasonRecord[];
  venueProfiles: VenueOperationalProfile[];
  raceClassHierarchy: RaceClassTier[];
  events: HistoricalEvent[];
  regimes: HistoricalRegime[];
  showEvents: boolean;
  enabledCategories: EventCategory[];
  onToggleCategory: (cat: EventCategory) => void;
  highlightedEventId: string | null;
  onSelectEvent: (id: string | null) => void;
  theme: ThemeMode;
  onOpenInfo: (id: ChartInfoId) => void;
}

export function RacingOperationsView({
  seasons,
  allSeasons,
  venueProfiles,
  raceClassHierarchy,
  events,
  regimes,
  showEvents,
  enabledCategories,
  onToggleCategory,
  highlightedEventId,
  onSelectEvent,
  theme,
  onOpenInfo,
}: RacingOperationsViewProps) {
  const tokens = getChartThemeTokens(theme);

  const visibleSeasonLabels = useMemo(() => seasons.map((s) => s.season), [seasons]);

  const tabEventsAllCats = useMemo(
    () => filterTabEvents(events, 'operations', visibleSeasonLabels, ALL_EVENT_CATEGORIES),
    [events, visibleSeasonLabels],
  );

  const activeEvents = useMemo(
    () =>
      showEvents
        ? filterTabEvents(events, 'operations', visibleSeasonLabels, enabledCategories)
        : [],
    [events, showEvents, visibleSeasonLabels, enabledCategories],
  );

  const countsByCategory = useMemo(() => {
    const out: Record<EventCategory, number> = { policy: 0, shock: 0, weather: 0, product: 0 };
    for (const e of tabEventsAllCats) out[e.category]++;
    return out;
  }, [tabEventsAllCats]);

  const kpis = useMemo(() => {
    const withRaces = allSeasons.filter((s) => s.localRaces !== null && s.simulcastRaces !== null);
    const firstR = withRaces[0];
    const latestR = withRaces[withRaces.length - 1];

    const firstTotalRaces = firstR ? firstR.localRaces! + firstR.simulcastRaces! : null;
    const latestTotalRaces = latestR ? latestR.localRaces! + latestR.simulcastRaces! : null;
    const raceGrowth =
      firstTotalRaces && latestTotalRaces
        ? (latestTotalRaces - firstTotalRaces) / firstTotalRaces
        : null;

    const latestLocalHandleB =
      latestR && latestR.localHkTurnoverB !== null && latestR.localCommingleTurnoverB !== null
        ? latestR.localHkTurnoverB + latestR.localCommingleTurnoverB
        : null;
    const latestAvgPerLocalRaceM =
      latestLocalHandleB !== null && latestR?.localRaces
        ? (latestLocalHandleB * 1000) / latestR.localRaces
        : null;
    const latestRacesPerMtg =
      latestR?.localRaces ? latestR.localRaces / latestR.localMeetings : null;

    const withDayNight = allSeasons.filter(
      (s) => s.irdDayDutyM !== null && s.irdNightDutyM !== null,
    );
    const firstDN = withDayNight[0];
    const latestDN = withDayNight[withDayNight.length - 1];
    const firstNightShare = firstDN
      ? firstDN.irdNightDutyM! / (firstDN.irdDayDutyM! + firstDN.irdNightDutyM!)
      : null;
    const latestNightShare = latestDN
      ? latestDN.irdNightDutyM! / (latestDN.irdDayDutyM! + latestDN.irdNightDutyM!)
      : null;

    return {
      firstR,
      latestR,
      latestTotalRaces,
      raceGrowth,
      latestAvgPerLocalRaceM,
      latestRacesPerMtg,
      firstDN,
      latestDN,
      latestNightShare,
      nightShiftPP:
        firstNightShare !== null && latestNightShare !== null
          ? latestNightShare - firstNightShare
          : null,
    };
  }, [allSeasons]);

  // Chart 1: Local + Simulcast Race Supply vs Avg Handle per Local Race
  const supplyYieldOption = useMemo<EChartsOption>(() => {
    const valid = seasons.filter(
      (s) =>
        s.localRaces !== null &&
        s.simulcastRaces !== null &&
        s.localHkTurnoverB !== null &&
        s.localCommingleTurnoverB !== null,
    );
    const labels = valid.map((s) => s.season);
    const localR = valid.map((s) => s.localRaces!);
    const simR = valid.map((s) => s.simulcastRaces!);
    const avgLocalRaceM = valid.map((s) =>
      Number((((s.localHkTurnoverB! + s.localCommingleTurnoverB!) * 1000) / s.localRaces!).toFixed(1)),
    );
    const markLine = buildEventMarkLine(activeEvents, labels, theme, highlightedEventId);

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
      },
      legend: { top: 0, textStyle: { color: tokens.textMuted, fontSize: 11 } },
      grid: { left: 54, right: 58, top: showEvents ? 92 : 62, bottom: 30 },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11 },
      },
      yAxis: [
        {
          type: 'value',
          name: 'Total Races',
          nameGap: showEvents ? 28 : 15,
          min: 0,
          max: 1500,
          interval: 300,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { lineStyle: { color: tokens.splitLine } },
          axisLabel: { color: tokens.textMuted, fontSize: 11 },
        },
        {
          type: 'value',
          name: 'Avg / Local Race',
          nameGap: showEvents ? 28 : 15,
          min: 135,
          max: 160,
          interval: 5,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '${value}M' },
        },
      ],
      series: [
        {
          name: 'Local HK Races',
          type: 'bar',
          stack: 'supply',
          barMaxWidth: 42,
          itemStyle: { color: tokens.turf },
          data: localR,
          markLine,
        },
        {
          name: 'Simulcast Races',
          type: 'bar',
          stack: 'supply',
          barMaxWidth: 42,
          itemStyle: { color: tokens.blue, borderRadius: [5, 5, 0, 0] },
          data: simR,
        },
        {
          name: 'Avg Local Handle / Race (HK$M)',
          type: 'line',
          yAxisIndex: 1,
          smooth: 0.25,
          symbolSize: 8,
          itemStyle: { color: tokens.gold },
          lineStyle: { width: 3 },
          data: avgLocalRaceM,
        },
      ],
    };
  }, [seasons, tokens, showEvents, activeEvents, theme, highlightedEventId]);

  // Chart 2: Day vs Night Meetings Wagering Shift (HK IRD Schedule 11)
  const dayNightOption = useMemo<EChartsOption>(() => {
    const valid = seasons.filter((s) => s.irdDayDutyM !== null && s.irdNightDutyM !== null);
    const labels = valid.map((s) => s.season);
    const dayB = valid.map((s) => Number((s.irdDayDutyM! / 1000).toFixed(2)));
    const nightB = valid.map((s) => Number((s.irdNightDutyM! / 1000).toFixed(2)));
    const nightSharePct = valid.map((s) =>
      Number(((s.irdNightDutyM! / (s.irdDayDutyM! + s.irdNightDutyM!)) * 100).toFixed(1)),
    );

    const markLine = buildEventMarkLine(activeEvents, labels, theme, highlightedEventId);
    const markArea = showEvents
      ? buildRegimeMarkArea(regimes, 'operations', labels, enabledCategories, theme)
      : undefined;

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
      },
      legend: { top: 0, textStyle: { color: tokens.textMuted, fontSize: 11 } },
      grid: { left: 54, right: 56, top: showEvents ? 92 : 62, bottom: 30 },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11 },
      },
      yAxis: [
        {
          type: 'value',
          name: 'IRD Duty (HK$B)',
          nameGap: showEvents ? 28 : 15,
          min: 0,
          max: 16,
          interval: 4,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { lineStyle: { color: tokens.splitLine } },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}B' },
        },
        {
          type: 'value',
          name: 'Night Share (%)',
          nameGap: showEvents ? 28 : 15,
          min: 38,
          max: 50,
          interval: 3,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}%' },
        },
      ],
      series: [
        {
          name: 'Day Meetings Duty (HK$B)',
          type: 'bar',
          stack: 'duty',
          barMaxWidth: 38,
          itemStyle: { color: tokens.turf },
          data: dayB,
          markLine,
          markArea,
        },
        {
          name: 'Night Meetings Duty (HK$B)',
          type: 'bar',
          stack: 'duty',
          barMaxWidth: 38,
          itemStyle: { color: tokens.gold, borderRadius: [5, 5, 0, 0] },
          data: nightB,
        },
        {
          name: 'Night Share of Domestic Duty (%)',
          type: 'line',
          yAxisIndex: 1,
          smooth: 0.25,
          symbolSize: 8,
          itemStyle: { color: tokens.rose },
          lineStyle: { width: 3 },
          data: nightSharePct,
        },
      ],
    };
  }, [seasons, tokens, showEvents, activeEvents, regimes, enabledCategories, theme, highlightedEventId]);

  // Chart 3: Official HKJC Horse Race Class & Pattern Prize Structure (2025/26)
  const classPrizeOption = useMemo<EChartsOption>(() => {
    const domesticAndPattern = raceClassHierarchy.filter((c) => c.tier !== 'Group 1');
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        formatter: (params: unknown) => {
          const idx = (params as { dataIndex: number }[])[0]?.dataIndex ?? 0;
          const row = domesticAndPattern[idx];
          if (!row) return '';
          return `
            <div style="font-weight:700;margin-bottom:3px">${row.tier} (${row.category})</div>
            <div>Rating Band: <b>${row.ratingBand}</b></div>
            <div>Official Purse: <b>${row.prizeLabel}</b></div>
            <div style="margin-top:3px;max-width:260px;white-space:normal;opacity:0.85">${row.notes}</div>
          `;
        },
      },
      legend: { top: 0, textStyle: { color: tokens.textMuted, fontSize: 11 } },
      grid: { left: 16, right: 24, top: 44, bottom: 28, containLabel: true },
      yAxis: {
        type: 'category',
        inverse: true,
        data: domesticAndPattern.map((c) => `${c.tier} (${c.ratingBand.split(' ')[0]})`),
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textPrimary, fontSize: 11 },
      },
      xAxis: {
        type: 'value',
        name: 'Official 2025/26 Purse (HK$M)',
        nameLocation: 'middle',
        nameGap: 20,
        nameTextStyle: { color: tokens.textMuted, fontSize: 10 },
        splitLine: { lineStyle: { color: tokens.splitLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 10, formatter: '${value}M' },
      },
      series: [
        {
          name: 'Standard / ≤1400m (HK$M)',
          type: 'bar',
          barMaxWidth: 14,
          itemStyle: { color: tokens.turf, borderRadius: [0, 4, 4, 0] },
          data: domesticAndPattern.map((c) => c.prizeSprintM),
        },
        {
          name: '1600m–2400m Tier (HK$M)',
          type: 'bar',
          barMaxWidth: 14,
          itemStyle: { color: tokens.gold, borderRadius: [0, 4, 4, 0] },
          data: domesticAndPattern.map((c) => c.prizeMiddleM),
        },
      ],
    };
  }, [raceClassHierarchy, tokens]);

  const group1Tier = raceClassHierarchy.find((c) => c.tier === 'Group 1');

  return (
    <div className="space-y-6">
      {/* KPI Ribbon */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard
          label={`${kpis.latestR?.season ?? ''} Total Wagering Races`}
          value={kpis.latestTotalRaces ? kpis.latestTotalRaces.toLocaleString() : 'N/A'}
          delta={formatDeltaPct(kpis.raceGrowth)}
          deltaPositive={true}
          sublabel={`${kpis.latestR?.localRaces ?? 'N/A'} local + ${kpis.latestR?.simulcastRaces ?? 'N/A'} sim`}
          accent="turf"
          icon={<Layers className="h-4 w-4" />}
        />
        <KpiCard
          label="Local Races / Meeting"
          value={kpis.latestRacesPerMtg ? kpis.latestRacesPerMtg.toFixed(2) : 'N/A'}
          sublabel={`${kpis.latestR?.localRaces ?? 'N/A'} races / 88 meetings`}
          accent="turf"
          icon={<Calendar className="h-4 w-4" />}
        />
        <KpiCard
          label="Avg Local Handle / Race"
          value={kpis.latestAvgPerLocalRaceM ? `HK$${kpis.latestAvgPerLocalRaceM.toFixed(1)}M` : 'N/A'}
          sublabel={`${kpis.latestR?.season ?? ''} local handle ÷ ${kpis.latestR?.localRaces ?? 'N/A'}R`}
          accent="gold"
          icon={<Award className="h-4 w-4" />}
        />
        <KpiCard
          label={`Night Share (${kpis.latestDN?.season ?? ''})`}
          value={formatPct(kpis.latestNightShare)}
          delta={formatPP(kpis.nightShiftPP)}
          deltaPositive={true}
          sublabel={`IRD duty vs ${kpis.firstDN?.season ?? ''} (41.4%)`}
          accent="gold"
          icon={<MoonStar className="h-4 w-4" />}
        />
        <KpiCard
          label="Avg Field Size & Pattern"
          value="12.0–12.2"
          sublabel="Starters/race · 31 Group races (12 G1)"
          accent="blue"
          icon={<MapPin className="h-4 w-4" />}
        />
      </div>

      {/* Event Timeline Strip */}
      {showEvents && (
        <EventTimelineStrip
          events={activeEvents}
          allTabEventsCountByCategory={countsByCategory}
          enabledCategories={enabledCategories}
          onToggleCategory={onToggleCategory}
          highlightedEventId={highlightedEventId}
          onSelectEvent={onSelectEvent}
        />
      )}

      {/* Primary Multi-Season Operational Charts */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ChartCard
          title="Total Race Supply (Local + Simulcast) vs. Avg Handle per Local Race"
          subtitle="Tracks race inventory growth (1,134 → 1,357 races) alongside per-race local wagering liquidity"
          option={supplyYieldOption}
          theme={theme}
          height={350}
          zoomMode="x"
          onOpenInfo={() => onOpenInfo('ops_supply_yield')}
        />

        <ChartCard
          title="Day vs. Night Meetings Wagering Shift (HK IRD Schedule 11)"
          subtitle="Audited HKSAR betting duty shows Night Meetings climbing from 41.4% (18/19) to 45.9%–46.5%"
          option={dayNightOption}
          theme={theme}
          height={350}
          zoomMode="x"
          onOpenInfo={() => onOpenInfo('ops_day_night_shift')}
        />
      </div>

      {/* Sha Tin vs Happy Valley + Race Class Hierarchy */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Venue Operational Profiles */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5 xl:col-span-5">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Sha Tin vs. Happy Valley Operational Profile
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Official track capacities, surfaces &amp; Day/Night allocation within the 88-meeting cap
              </p>
            </div>
            <ChartInfoButton
              chartTitle="Sha Tin vs. Happy Valley Operational Capacity"
              onClick={() => onOpenInfo('ops_venue_structure')}
            />
          </div>

          <div className="space-y-3">
            {venueProfiles.map((v) => (
              <div
                key={v.code}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                        v.code === 'ST'
                          ? 'bg-[#004B3E] text-white dark:bg-emerald-500/25 dark:text-emerald-200'
                          : 'bg-[#C8A24A]/25 text-amber-900 dark:text-amber-200'
                      }`}
                    >
                      {v.code}
                    </span>
                    <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                      {v.name}
                    </h3>
                  </div>
                  <span className="font-mono-num text-xs font-semibold text-[#004B3E] dark:text-emerald-300">
                    {v.typicalMeetingsRange} meetings
                  </span>
                </div>

                <dl className="mt-2.5 grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-2">
                  <div>
                    <dt className="font-semibold text-[var(--text-secondary)]">Primary Format</dt>
                    <dd className="text-[var(--text-primary)]">{v.primaryFormat}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[var(--text-secondary)]">Max Field Capacity</dt>
                    <dd className="text-[var(--text-primary)]">{v.maxFieldSize}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[var(--text-secondary)]">Surfaces</dt>
                    <dd className="text-[var(--text-primary)]">{v.surfaces}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[var(--text-secondary)]">Typical Card Size</dt>
                    <dd className="text-[var(--text-primary)]">{v.cardSize}</dd>
                  </div>
                </dl>

                <p className="mt-2 border-t border-[var(--border-subtle)]/70 pt-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {v.roleInWagering}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Official Race Class & Pattern Structure Chart */}
        <div className="space-y-3 xl:col-span-7">
          <ChartCard
            title="HKJC Horse Race Class & Pattern Structure (Official 2025/26 Purses)"
            subtitle="Group 2/3 & Class 1–5 + Griffin official purses (HK$M); Group 1 flagship tier (HK$13M–HK$40M) summarized below"
            option={classPrizeOption}
            theme={theme}
            height={330}
            onOpenInfo={() => onOpenInfo('ops_class_hierarchy')}
            footer={
              group1Tier && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C8A24A]/35 bg-[#C8A24A]/10 px-3.5 py-2.5 text-xs">
                  <div>
                    <span className="font-bold text-amber-900 dark:text-amber-200">
                      Group 1 Elite Tier ({group1Tier.racesPerSeason}):
                    </span>{' '}
                    <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                      {group1Tier.prizeLabel}
                    </span>
                    <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      {group1Tier.notes}
                    </p>
                  </div>
                </div>
              )
            }
          />
        </div>
      </div>

      {/* Verified Operational Supply & Unit Yield Ledger */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Verified Operational Supply &amp; Unit Wagering Yield Ledger
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Official HKJC fixture/race counts paired with unit local handle &amp; HK IRD Day vs. Night duty split
            </p>
          </div>
          <ChartInfoButton
            chartTitle="Verified Operational Supply & Unit Wagering Yield Ledger"
            onClick={() => onOpenInfo('ops_ledger')}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] uppercase">
                <th className="py-2 pr-3">Season</th>
                <th className="px-2 py-2 text-right">Local Mtgs</th>
                <th className="px-2 py-2 text-right">Local Races</th>
                <th className="px-2 py-2 text-right">Races/Mtg</th>
                <th className="px-2 py-2 text-right">Sim Races</th>
                <th className="px-2 py-2 text-right">Avg Local/Mtg</th>
                <th className="px-2 py-2 text-right">Avg Local/Race</th>
                <th className="px-2 py-2 text-right">IRD Day Duty</th>
                <th className="px-2 py-2 text-right">IRD Night Duty</th>
                <th className="py-2 pl-2 text-right">Night %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]/60">
              {seasons.map((s) => {
                const localTotB =
                  s.localHkTurnoverB !== null && s.localCommingleTurnoverB !== null
                    ? s.localHkTurnoverB + s.localCommingleTurnoverB
                    : null;
                const avgMtgB = localTotB !== null ? localTotB / s.localMeetings : null;
                const avgRaceM =
                  localTotB !== null && s.localRaces ? (localTotB * 1000) / s.localRaces : null;
                const nightShare =
                  s.irdDayDutyM !== null && s.irdNightDutyM !== null
                    ? s.irdNightDutyM / (s.irdDayDutyM + s.irdNightDutyM)
                    : null;

                return (
                  <tr key={s.season} className="hover:bg-[var(--surface-subtle)]/45">
                    <td className="py-2.5 pr-3 font-semibold text-[var(--text-primary)]">{s.season}</td>
                    <td className="font-mono-num px-2 py-2.5 text-right text-[var(--text-primary)]">
                      {s.localMeetings}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right font-semibold text-[var(--text-primary)]">
                      {s.localRaces ?? 'N/A'}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right text-[var(--text-secondary)]">
                      {s.localRaces ? (s.localRaces / s.localMeetings).toFixed(2) : 'N/A'}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right text-blue-700 dark:text-blue-300">
                      {s.simulcastRaces ?? 'N/A'}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right text-[var(--text-primary)]">
                      {avgMtgB !== null ? `HK$${avgMtgB.toFixed(2)}B` : 'N/A'}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right font-semibold text-[#004B3E] dark:text-emerald-300">
                      {avgRaceM !== null ? `HK$${avgRaceM.toFixed(1)}M` : 'N/A'}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right text-[var(--text-secondary)]">
                      {s.irdDayDutyM !== null ? `HK$${(s.irdDayDutyM / 1000).toFixed(2)}B` : 'N/A'}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right text-amber-700 dark:text-amber-300">
                      {s.irdNightDutyM !== null ? `HK$${(s.irdNightDutyM / 1000).toFixed(2)}B` : 'N/A'}
                    </td>
                    <td className="font-mono-num py-2.5 pl-2 text-right font-bold text-rose-700 dark:text-rose-300">
                      {formatPct(nightShare)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)]/60 pt-2.5 text-[11px] text-[var(--text-secondary)]">
          <span>Sources: HKJC Season Reviews &amp; Hong Kong IRD Annual Reports (Schedule 11)</span>
          <a
            href="https://www.ird.gov.hk/eng/ppr/are.htm"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#004B3E] hover:underline dark:text-emerald-400"
          >
            <span>Verify on ird.gov.hk</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </section>
    </div>
  );
}
