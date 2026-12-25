import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { Award, ExternalLink, Globe, Radio, TrendingUp } from 'lucide-react';
import type {
  EventCategory,
  HistoricalEvent,
  HistoricalRegime,
  TopWorldPoolRace,
  VerifiedSeasonRecord,
  WorldPoolMilestone,
} from '../../types/realData';
import type { ChartInfoId } from '../../data/chartInfo';
import type { ThemeMode } from '../../hooks/useTheme';
import { formatBillionsHKD, formatDeltaPct, formatPct } from '../../utils/format';
import {
  ALL_EVENT_CATEGORIES,
  buildEventMarkLine,
  buildRegimeMarkArea,
  filterTabEvents,
} from '../../utils/eventOverlays';
import { getChartThemeTokens } from '../charts/EChart';
import { ChartCard } from '../charts/ChartCard';
import { KpiCard } from '../charts/KpiCard';
import { EventTimelineStrip } from '../charts/EventTimelineStrip';

interface CommingleWorldPoolViewProps {
  seasons: VerifiedSeasonRecord[];
  milestones: WorldPoolMilestone[];
  topWorldPoolRaces: TopWorldPoolRace[];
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

export function CommingleWorldPoolView({
  seasons,
  milestones,
  topWorldPoolRaces,
  events,
  regimes,
  showEvents,
  enabledCategories,
  onToggleCategory,
  highlightedEventId,
  onSelectEvent,
  theme,
  onOpenInfo,
}: CommingleWorldPoolViewProps) {
  const tokens = getChartThemeTokens(theme);

  const visibleSeasonLabels = useMemo(() => seasons.map((s) => s.season), [seasons]);

  const tabEventsAllCats = useMemo(
    () => filterTabEvents(events, 'commingle', visibleSeasonLabels, ALL_EVENT_CATEGORIES),
    [events, visibleSeasonLabels],
  );

  const activeEvents = useMemo(
    () =>
      showEvents
        ? filterTabEvents(events, 'commingle', visibleSeasonLabels, enabledCategories)
        : [],
    [events, showEvents, visibleSeasonLabels, enabledCategories],
  );

  const countsByCategory = useMemo(() => {
    const out: Record<EventCategory, number> = { policy: 0, shock: 0, weather: 0, product: 0 };
    for (const e of tabEventsAllCats) out[e.category]++;
    return out;
  }, [tabEventsAllCats]);

  const cmMarkLine = useMemo(
    () => buildEventMarkLine(activeEvents, visibleSeasonLabels, theme, highlightedEventId),
    [activeEvents, visibleSeasonLabels, theme, highlightedEventId],
  );

  const cmMarkArea = useMemo(
    () =>
      showEvents
        ? buildRegimeMarkArea(regimes, 'commingle', visibleSeasonLabels, enabledCategories, theme)
        : undefined,
    [showEvents, regimes, visibleSeasonLabels, enabledCategories, theme],
  );

  const kpis = useMemo(() => {
    const withCm = seasons.filter((s) => s.localCommingleTurnoverB !== null);
    const firstCm = withCm[0];
    const latestCm = withCm[withCm.length - 1];
    const cmGrowth =
      firstCm && latestCm && firstCm.season !== latestCm.season
        ? (latestCm.localCommingleTurnoverB! - firstCm.localCommingleTurnoverB!) /
          firstCm.localCommingleTurnoverB!
        : null;

    const latestLocalShare =
      latestCm && latestCm.localHkTurnoverB !== null
        ? latestCm.localCommingleTurnoverB! /
          (latestCm.localHkTurnoverB + latestCm.localCommingleTurnoverB!)
        : null;

    const withRaces = seasons.filter((s) => s.simulcastRaces !== null && s.simulcastHkTurnoverB !== null);
    const latestSim = withRaces[withRaces.length - 1];
    const latestSimTot = latestSim
      ? latestSim.simulcastHkTurnoverB! + (latestSim.simulcastWorldPoolTurnoverB ?? 0)
      : null;
    const latestUnitSimM =
      latestSim && latestSimTot !== null
        ? (latestSimTot * 1000) / latestSim.simulcastRaces!
        : null;

    const latestMilestone = milestones[milestones.length - 1];

    return {
      firstCm,
      latestCm,
      cmGrowth,
      latestLocalShare,
      latestSim,
      latestSimTot,
      latestUnitSimM,
      latestMilestone,
    };
  }, [seasons, milestones]);

  // Chart 1: Inbound Commingling Volume & Local Share %
  const commingleOption = useMemo<EChartsOption>(() => {
    const labels = seasons.map((s) => s.season);
    const cmB = seasons.map((s) =>
      s.localCommingleTurnoverB !== null ? Number(s.localCommingleTurnoverB.toFixed(2)) : null,
    );
    const sharePct = seasons.map((s) => {
      if (s.localHkTurnoverB === null || s.localCommingleTurnoverB === null) return null;
      return Number(
        ((s.localCommingleTurnoverB / (s.localHkTurnoverB + s.localCommingleTurnoverB)) * 100).toFixed(1),
      );
    });

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
      },
      legend: { top: 0, textStyle: { color: tokens.textMuted, fontSize: 11 } },
      grid: { left: 54, right: 54, top: showEvents ? 92 : 58, bottom: 30 },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11 },
      },
      yAxis: [
        {
          type: 'value',
          name: 'Commingling (HK$B)',
          nameGap: showEvents ? 28 : 15,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { lineStyle: { color: tokens.splitLine } },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}B' },
        },
        {
          type: 'value',
          name: 'Share of Local (%)',
          nameGap: showEvents ? 28 : 15,
          min: 12,
          max: 32,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}%' },
        },
      ],
      series: [
        {
          name: 'Inbound Commingling (HK$B)',
          type: 'bar',
          barMaxWidth: 36,
          itemStyle: { color: tokens.gold, borderRadius: [5, 5, 0, 0] },
          data: cmB,
          markLine: cmMarkLine,
          markArea: cmMarkArea,
        },
        {
          name: 'Commingling % of Local Handle',
          type: 'line',
          yAxisIndex: 1,
          connectNulls: false,
          smooth: 0.25,
          symbolSize: 8,
          itemStyle: { color: tokens.rose },
          lineStyle: { width: 3 },
          data: sharePct,
        },
      ],
    };
  }, [seasons, tokens, showEvents, cmMarkLine, cmMarkArea]);

  // Chart 2: Simulcast & World Pool Race Expansion vs Avg Handle / Race
  const scalingOption = useMemo<EChartsOption>(() => {
    const valid = seasons.filter((s) => s.simulcastRaces !== null && s.simulcastHkTurnoverB !== null);
    const labels = valid.map((s) => s.season);
    const simRaces = valid.map((s) => s.simulcastRaces!);
    const wpRaces = valid.map((s) => s.worldPoolRaces ?? 0);
    const unitHandleM = valid.map((s) => {
      const totB = s.simulcastHkTurnoverB! + (s.simulcastWorldPoolTurnoverB ?? 0);
      return Number(((totB * 1000) / s.simulcastRaces!).toFixed(1));
    });
    const scalingMarkLine = buildEventMarkLine(activeEvents, labels, theme, highlightedEventId);

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
      },
      legend: { top: 0, textStyle: { color: tokens.textMuted, fontSize: 11 } },
      grid: { left: 52, right: 54, top: showEvents ? 92 : 62, bottom: 30 },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11 },
      },
      yAxis: [
        {
          type: 'value',
          name: 'Official Race Count',
          nameGap: showEvents ? 28 : 15,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { lineStyle: { color: tokens.splitLine } },
          axisLabel: { color: tokens.textMuted, fontSize: 11 },
        },
        {
          type: 'value',
          name: 'Avg / Sim Race (M)',
          nameGap: showEvents ? 28 : 15,
          min: 20,
          max: 46,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}M' },
        },
      ],
      series: [
        {
          name: 'Simulcast Races',
          type: 'bar',
          barMaxWidth: 32,
          itemStyle: { color: tokens.blue, borderRadius: [4, 4, 0, 0] },
          data: simRaces,
          markLine: scalingMarkLine,
        },
        {
          name: 'World Pool Races',
          type: 'bar',
          barMaxWidth: 32,
          itemStyle: { color: tokens.violet, borderRadius: [4, 4, 0, 0] },
          data: wpRaces,
        },
        {
          name: 'Avg Handle / Sim Race (HK$M)',
          type: 'line',
          yAxisIndex: 1,
          smooth: 0.25,
          symbolSize: 8,
          itemStyle: { color: tokens.gold },
          lineStyle: { width: 3 },
          data: unitHandleM,
        },
      ],
    };
  }, [seasons, tokens, showEvents, activeEvents, theme, highlightedEventId]);

  // Chart 3: Top 5 World Pool Single Races
  const topRacesOption = useMemo<EChartsOption>(() => {
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        formatter: (params: unknown) => {
          const idx = (params as { dataIndex: number }[])[0]?.dataIndex ?? 0;
          const r = topWorldPoolRaces[idx];
          if (!r) return '';
          return `
            <div style="font-weight:700;margin-bottom:3px">#${r.rank} ${r.raceName}</div>
            <div>${r.track}, ${r.jurisdiction} (${r.date})</div>
            <div>Single-Race World Pool: <b>HK$${r.turnoverM.toFixed(2)}M</b></div>
            <div style="margin-top:3px;opacity:0.85">${r.highlight}</div>
          `;
        },
      },
      grid: { left: 14, right: 72, top: 18, bottom: 34, containLabel: true },
      yAxis: {
        type: 'category',
        inverse: true,
        data: topWorldPoolRaces.map((r) => `${r.raceName} (${r.date.slice(0, 4)})`),
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textPrimary, fontSize: 11, fontWeight: 500 },
      },
      xAxis: {
        type: 'value',
        name: 'Single-Race World Pool (HK$M)',
        nameLocation: 'middle',
        nameGap: 20,
        nameTextStyle: { color: tokens.textMuted, fontSize: 10 },
        splitLine: { lineStyle: { color: tokens.splitLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 10, formatter: '{value}M' },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 22,
          label: {
            show: true,
            position: 'right',
            fontSize: 11,
            fontWeight: 700,
            color: tokens.textPrimary,
            formatter: (p: unknown) => `HK$${Number((p as { value?: number }).value ?? 0).toFixed(2)}M`,
          },
          data: topWorldPoolRaces.map((r, i) => ({
            value: r.turnoverM,
            itemStyle: {
              color: i === 0 ? tokens.gold : tokens.turf,
              borderRadius: [0, 5, 5, 0],
            },
          })),
        },
      ],
    };
  }, [topWorldPoolRaces, tokens]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label={`${kpis.latestCm?.season ?? ''} Inbound Commingling`}
          value={formatBillionsHKD(kpis.latestCm?.localCommingleTurnoverB)}
          delta={formatDeltaPct(kpis.cmGrowth)}
          deltaPositive={true}
          sublabel={`Growth since ${kpis.firstCm?.season ?? ''} · 70+ partners in 26 countries`}
          accent="gold"
          icon={<Globe className="h-4 w-4" />}
        />
        <KpiCard
          label="Commingling Share of Local"
          value={formatPct(kpis.latestLocalShare)}
          sublabel="Up from 15.7% in 2018/19 to 27.1% in 2025/26"
          accent="turf"
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <KpiCard
          label="Avg Handle / Simulcast Race"
          value={kpis.latestUnitSimM !== null ? `HK$${kpis.latestUnitSimM.toFixed(1)}M` : 'N/A'}
          sublabel={`${formatBillionsHKD(kpis.latestSimTot)} across ${kpis.latestSim?.simulcastRaces ?? 'N/A'} races (${kpis.latestSim?.season ?? ''})`}
          accent="blue"
          icon={<Radio className="h-4 w-4" />}
        />
        <KpiCard
          label={`${kpis.latestMilestone?.year ?? ''} Overseas World Pool`}
          value={formatBillionsHKD(kpis.latestMilestone?.overseasWorldPoolTurnoverB, 1)}
          sublabel={`${kpis.latestMilestone?.overseasRacedays ?? 'N/A'} overseas days · UK/IRE ${formatBillionsHKD(kpis.latestMilestone?.ukIrelandTurnoverB, 1)}`}
          accent="violet"
          icon={<Award className="h-4 w-4" />}
        />
      </div>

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

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ChartCard
          title="Inbound Commingling Volume & Share of Local Racing Handle"
          subtitle="Verified HKJC commingling growth from HK$18.90B (2018/19) to HK$34.40B (2025/26)"
          option={commingleOption}
          theme={theme}
          height={340}
          zoomMode="x"
          onOpenInfo={() => onOpenInfo('commingle_share_growth')}
        />

        <ChartCard
          title="Simulcast & World Pool Calendar Expansion vs. Avg Handle / Race"
          subtitle="Tests liquidity dilution as simulcast races scaled +64.5% (299 → 492 races across 2022/23–2025/26)"
          option={scalingOption}
          theme={theme}
          height={340}
          onOpenInfo={() => onOpenInfo('commingle_simulcast_scaling')}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <ChartCard
          title="Official Top 5 World Pool Single-Race Turnover Records"
          subtitle="Published single-race World Pool records highlighting the HK star-runner liquidity lift"
          option={topRacesOption}
          theme={theme}
          height={290}
          className="xl:col-span-7"
          onOpenInfo={() => onOpenInfo('commingle_world_pool_records')}
        />

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5 xl:col-span-5">
          <div className="mb-3">
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Verified Global World Pool Milestones (2024 vs. 2025)
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Official annual World Pool summary figures from worldpool.hkjc.com
            </p>
          </div>
          <div className="space-y-3">
            {milestones.map((m) => (
              <div
                key={m.year}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#004B3E] px-2 py-0.5 text-xs font-bold text-white dark:bg-emerald-500/25 dark:text-emerald-200">
                    Calendar Year {m.year}
                  </span>
                  <a
                    href={m.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#004B3E] hover:underline dark:text-emerald-400"
                  >
                    <span>worldpool.hkjc.com</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  <div>
                    <div className="text-[10px] text-[var(--text-secondary)] uppercase">Overseas WP</div>
                    <div className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
                      HK${m.overseasWorldPoolTurnoverB.toFixed(1)}B
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[var(--text-secondary)] uppercase">Racedays</div>
                    <div className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
                      {m.overseasRacedays} days
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[var(--text-secondary)] uppercase">UK &amp; Ireland</div>
                    <div className="font-mono-num text-sm font-bold text-amber-700 dark:text-amber-300">
                      HK${m.ukIrelandTurnoverB.toFixed(1)}B
                    </div>
                  </div>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {m.notes}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
