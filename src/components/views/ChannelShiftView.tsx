import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import {
  Activity,
  BarChart3,
  ExternalLink,
  Globe2,
  Landmark,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type {
  EventCategory,
  HistoricalEvent,
  HistoricalRegime,
  VerifiedSeasonRecord,
} from '../../types/realData';
import type { ChartInfoId } from '../../data/chartInfo';
import type { ThemeMode } from '../../hooks/useTheme';
import {
  formatBillionsHKD,
  formatCount,
  formatDeltaPct,
  formatPct,
  formatPP,
} from '../../utils/format';
import { computeEmpiricalSignals } from '../../utils/realInsights';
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

interface ChannelShiftViewProps {
  seasons: VerifiedSeasonRecord[];
  allSeasons: VerifiedSeasonRecord[];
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

export function ChannelShiftView({
  seasons,
  allSeasons,
  events,
  regimes,
  showEvents,
  enabledCategories,
  onToggleCategory,
  highlightedEventId,
  onSelectEvent,
  theme,
  onOpenInfo,
}: ChannelShiftViewProps) {
  const tokens = getChartThemeTokens(theme);

  const visibleSeasonLabels = useMemo(() => seasons.map((s) => s.season), [seasons]);

  const tabEventsAllCats = useMemo(
    () => filterTabEvents(events, 'channels', visibleSeasonLabels, ALL_EVENT_CATEGORIES),
    [events, visibleSeasonLabels],
  );

  const activeEvents = useMemo(
    () =>
      showEvents
        ? filterTabEvents(events, 'channels', visibleSeasonLabels, enabledCategories)
        : [],
    [events, showEvents, visibleSeasonLabels, enabledCategories],
  );

  const countsByCategory = useMemo(() => {
    const out: Record<EventCategory, number> = { policy: 0, shock: 0, weather: 0, product: 0 };
    for (const e of tabEventsAllCats) out[e.category]++;
    return out;
  }, [tabEventsAllCats]);

  const chartMarkLine = useMemo(
    () => buildEventMarkLine(activeEvents, visibleSeasonLabels, theme, highlightedEventId),
    [activeEvents, visibleSeasonLabels, theme, highlightedEventId],
  );

  const chartMarkArea = useMemo(
    () =>
      showEvents
        ? buildRegimeMarkArea(regimes, 'channels', visibleSeasonLabels, enabledCategories, theme)
        : undefined,
    [showEvents, regimes, visibleSeasonLabels, enabledCategories, theme],
  );

  const kpis = useMemo(() => {
    const latest = seasons[seasons.length - 1];
    const prev = seasons.length >= 2 ? seasons[seasons.length - 2] : null;
    const first = seasons[0];

    const yoyTotal =
      latest && prev ? (latest.totalTurnoverB - prev.totalTurnoverB) / prev.totalTurnoverB : null;

    const withLocal = allSeasons.filter((s) => s.localHkTurnoverB !== null);
    const localPeak = [...withLocal].sort(
      (a, b) => (b.localHkTurnoverB ?? 0) - (a.localHkTurnoverB ?? 0),
    )[0];
    const localVsPeak =
      latest?.localHkTurnoverB != null && localPeak?.localHkTurnoverB
        ? (latest.localHkTurnoverB - localPeak.localHkTurnoverB) / localPeak.localHkTurnoverB
        : null;

    const latestLocalTot =
      latest && latest.localHkTurnoverB !== null && latest.localCommingleTurnoverB !== null
        ? latest.localHkTurnoverB + latest.localCommingleTurnoverB
        : null;
    const latestCmShare =
      latest?.localCommingleTurnoverB != null && latestLocalTot
        ? latest.localCommingleTurnoverB / latestLocalTot
        : null;

    const firstCmShare =
      first && first.localHkTurnoverB !== null && first.localCommingleTurnoverB !== null
        ? first.localCommingleTurnoverB / (first.localHkTurnoverB + first.localCommingleTurnoverB)
        : null;

    const latestSimTot =
      latest && latest.simulcastHkTurnoverB !== null
        ? latest.simulcastHkTurnoverB + (latest.simulcastWorldPoolTurnoverB ?? 0)
        : null;
    const prevSimTot =
      prev && prev.simulcastHkTurnoverB !== null
        ? prev.simulcastHkTurnoverB + (prev.simulcastWorldPoolTurnoverB ?? 0)
        : null;
    const yoySim =
      latestSimTot !== null && prevSimTot !== null ? (latestSimTot - prevSimTot) / prevSimTot : null;

    const latestAllCm =
      latest && latest.localCommingleTurnoverB !== null
        ? latest.localCommingleTurnoverB + (latest.simulcastWorldPoolTurnoverB ?? 0)
        : null;

    return {
      latest,
      localPeak,
      yoyTotal,
      localVsPeak,
      latestCmShare,
      cmShareShift:
        latestCmShare !== null && firstCmShare !== null ? latestCmShare - firstCmShare : null,
      latestSimTot,
      yoySim,
      latestAllCm,
      latestAllCmShare:
        latestAllCm !== null && latest ? latestAllCm / latest.totalTurnoverB : null,
      firstSeasonLabel: first?.season ?? '',
    };
  }, [seasons, allSeasons]);

  const signals = useMemo(() => computeEmpiricalSignals(seasons), [seasons]);

  // Chart 1: Total Racing Turnover & YoY %
  const trajectoryOption = useMemo<EChartsOption>(() => {
    const labels = seasons.map((s) => s.season);
    const totals = seasons.map((s) => Number(s.totalTurnoverB.toFixed(2)));
    const yoy = seasons.map((s) => {
      const idx = allSeasons.findIndex((a) => a.season === s.season);
      if (idx <= 0) return null;
      const prev = allSeasons[idx - 1];
      return Number((((s.totalTurnoverB - prev.totalTurnoverB) / prev.totalTurnoverB) * 100).toFixed(1));
    });

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
      },
      legend: { top: 0, textStyle: { color: tokens.textMuted, fontSize: 11 } },
      grid: { left: 54, right: 52, top: showEvents ? 92 : 58, bottom: 30 },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11 },
      },
      yAxis: [
        {
          type: 'value',
          name: 'Total (HK$B)',
          nameGap: showEvents ? 28 : 15,
          min: 100,
          max: 155,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { lineStyle: { color: tokens.splitLine } },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}B' },
        },
        {
          type: 'value',
          name: 'YoY %',
          nameGap: showEvents ? 28 : 15,
          min: -10,
          max: 15,
          interval: 5,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}%' },
        },
      ],
      series: [
        {
          name: 'Total Racing Handle (HK$B)',
          type: 'bar',
          barMaxWidth: 38,
          itemStyle: { color: tokens.turf, borderRadius: [5, 5, 0, 0] },
          label: {
            show: true,
            position: 'insideTop',
            distance: 8,
            fontSize: 10,
            fontWeight: 700,
            color: '#FFFFFF',
            formatter: (p: unknown) => {
              const v = (p as { value?: number }).value;
              return v != null ? `${v.toFixed(1)}B` : '';
            },
          },
          data: totals,
          markLine: chartMarkLine,
          markArea: chartMarkArea,
        },
        {
          name: 'YoY Growth (%)',
          type: 'line',
          yAxisIndex: 1,
          smooth: 0.25,
          symbolSize: 8,
          itemStyle: { color: tokens.gold },
          lineStyle: { width: 3 },
          data: yoy,
        },
      ],
    };
  }, [seasons, allSeasons, tokens, showEvents, chartMarkLine, chartMarkArea]);

  // Chart 2: Structural Channel Divergence (Local HK vs Inbound CM vs Simulcast+WP)
  const divergenceOption = useMemo<EChartsOption>(() => {
    const labels = seasons.map((s) => s.season);
    const localHk = seasons.map((s) => (s.localHkTurnoverB !== null ? Number(s.localHkTurnoverB.toFixed(2)) : null));
    const localCm = seasons.map((s) =>
      s.localCommingleTurnoverB !== null ? Number(s.localCommingleTurnoverB.toFixed(2)) : null,
    );
    const simTotal = seasons.map((s) =>
      s.simulcastHkTurnoverB !== null
        ? Number((s.simulcastHkTurnoverB + (s.simulcastWorldPoolTurnoverB ?? 0)).toFixed(2))
        : null,
    );

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        valueFormatter: (v) => (v == null ? 'N/A (unpublished)' : `HK$${Number(v).toFixed(2)}B`),
      },
      legend: { top: 0, textStyle: { color: tokens.textMuted, fontSize: 11 } },
      grid: { left: 54, right: 24, top: showEvents ? 92 : 58, bottom: 30 },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        name: 'Turnover (HK$B)',
        nameGap: showEvents ? 28 : 15,
        nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
        splitLine: { lineStyle: { color: tokens.splitLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}B' },
      },
      series: [
        {
          name: 'Local HK Customers',
          type: 'line',
          connectNulls: false,
          smooth: 0.2,
          symbolSize: 8,
          itemStyle: { color: tokens.turf },
          lineStyle: { width: 3 },
          data: localHk,
          markLine: chartMarkLine,
          markArea: chartMarkArea,
        },
        {
          name: 'Inbound Commingling',
          type: 'line',
          connectNulls: false,
          smooth: 0.2,
          symbolSize: 8,
          itemStyle: { color: tokens.gold },
          lineStyle: { width: 3 },
          data: localCm,
        },
        {
          name: 'Simulcast + World Pool',
          type: 'line',
          connectNulls: false,
          smooth: 0.2,
          symbolSize: 8,
          itemStyle: { color: tokens.blue },
          lineStyle: { width: 3 },
          data: simTotal,
        },
      ],
    };
  }, [seasons, tokens, showEvents, chartMarkLine, chartMarkArea]);

  return (
    <div className="space-y-6">
      {/* KPI Ribbon */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard
          label={`${kpis.latest?.season ?? ''} Total Racing Handle`}
          value={formatBillionsHKD(kpis.latest?.totalTurnoverB)}
          delta={formatDeltaPct(kpis.yoyTotal)}
          deltaPositive={kpis.yoyTotal !== null ? kpis.yoyTotal >= 0 : null}
          sublabel="Official season total (88 local meetings)"
          accent="turf"
          icon={<BarChart3 className="h-4 w-4" />}
        />
        <KpiCard
          label="Domestic HK Local Handle"
          value={formatBillionsHKD(kpis.latest?.localHkTurnoverB)}
          delta={formatDeltaPct(kpis.localVsPeak)}
          deltaPositive={kpis.localVsPeak !== null ? kpis.localVsPeak >= 0 : null}
          sublabel={`vs. ${kpis.localPeak?.season ?? ''} peak (${formatBillionsHKD(kpis.localPeak?.localHkTurnoverB)})`}
          accent="turf"
          icon={<Landmark className="h-4 w-4" />}
        />
        <KpiCard
          label="Inbound Commingling (Local)"
          value={formatBillionsHKD(kpis.latest?.localCommingleTurnoverB)}
          delta={formatPP(kpis.cmShareShift)}
          deltaPositive={kpis.cmShareShift !== null ? kpis.cmShareShift >= 0 : null}
          sublabel={`${formatPct(kpis.latestCmShare)} of local handle (since ${kpis.firstSeasonLabel})`}
          accent="gold"
          icon={<Globe2 className="h-4 w-4" />}
        />
        <KpiCard
          label="Simulcast + World Pool"
          value={formatBillionsHKD(kpis.latestSimTot)}
          delta={formatDeltaPct(kpis.yoySim)}
          deltaPositive={kpis.yoySim !== null ? kpis.yoySim >= 0 : null}
          sublabel={`${kpis.latest?.simulcastRaces ?? 'N/A'} simulcast · ${kpis.latest?.worldPoolRaces ?? 'N/A'} WP races`}
          accent="blue"
          icon={<Globe2 className="h-4 w-4" />}
        />
        <KpiCard
          label="All-In Global Commingling"
          value={formatBillionsHKD(kpis.latestAllCm)}
          sublabel={`${formatPct(kpis.latestAllCmShare)} of total handle (Local + WP CM)`}
          accent="violet"
          icon={<Activity className="h-4 w-4" />}
        />
      </div>

      {/* Empirical Behavioural Shift Signals */}
      {signals.length > 0 && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
          <div className="mb-3.5 flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#C8A24A]/18 text-[#94701E] dark:text-amber-300">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Empirical Betting Behaviour Shift Signals (100% Verified Data)
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Computed strictly from official HKJC, World Pool &amp; HK IRD disclosures — zero synthetic inputs
                </p>
              </div>
            </div>
            <ChartInfoButton
              chartTitle="Empirical Betting Behaviour Shift Signals"
              onClick={() => onOpenInfo('channels_signals')}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {signals.map((sig) => (
              <div
                key={sig.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#004B3E]/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#004B3E] uppercase dark:bg-emerald-500/15 dark:text-emerald-300">
                    {sig.category}
                  </span>
                  {sig.direction === 'up' && (
                    <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  )}
                  {sig.direction === 'down' && (
                    <TrendingDown className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                  )}
                  {sig.direction === 'shift' && (
                    <Activity className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  )}
                </div>
                <h3 className="mt-2 text-xs font-bold text-[var(--text-primary)]">{sig.headline}</h3>
                <p className="font-mono-num mt-1 text-xs font-semibold text-[#004B3E] dark:text-emerald-300">
                  {sig.metric}
                </p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {sig.detail}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Special Events & Policy Timeline Strip */}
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

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ChartCard
          title="8-Season HKJC Total Racing Turnover & YoY Growth"
          subtitle="Official racing season wagering totals (2018/19 – 2025/26) with year-over-year percentage change"
          option={trajectoryOption}
          theme={theme}
          height={340}
          zoomMode="x"
          onOpenInfo={() => onOpenInfo('channels_trajectory')}
        />

        <ChartCard
          title="Channel Structural Divergence: Local HK vs. Global Growth Engines"
          subtitle="Domestic local handle cooled -13.3% from its 2020/21 peak while Commingling & Simulcast surged"
          option={divergenceOption}
          theme={theme}
          height={340}
          zoomMode="x"
          onOpenInfo={() => onOpenInfo('channels_mix_divergence')}
        />
      </div>

      {/* Complete Verified Official Season Ledger */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Complete Verified Official Season Ledger (2018/19 – 2025/26)
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Every figure directly verified from official HKJC &amp; HK IRD reports; unpublished historical cells show N/A
            </p>
          </div>
          <ChartInfoButton
            chartTitle="Complete Verified Official Season Ledger"
            onClick={() => onOpenInfo('channels_ledger')}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[11px] font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                <th className="py-2 pr-3">Season</th>
                <th className="px-2 py-2 text-right">Total Handle</th>
                <th className="px-2 py-2 text-right">Local HK</th>
                <th className="px-2 py-2 text-right">Local CM</th>
                <th className="px-2 py-2 text-right">CM Share</th>
                <th className="px-2 py-2 text-right">Simulcast HK</th>
                <th className="px-2 py-2 text-right">World Pool CM</th>
                <th className="px-2 py-2 text-right">Attendance</th>
                <th className="px-2 py-2 text-right">IRD Duty</th>
                <th className="py-2 pl-2 text-right">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]/60">
              {seasons.map((s) => {
                const cmShare =
                  s.localHkTurnoverB !== null && s.localCommingleTurnoverB !== null
                    ? s.localCommingleTurnoverB / (s.localHkTurnoverB + s.localCommingleTurnoverB)
                    : null;
                return (
                  <tr key={s.season} className="hover:bg-[var(--surface-subtle)]/45">
                    <td className="py-2.5 pr-3 font-semibold text-[var(--text-primary)]">{s.season}</td>
                    <td className="font-mono-num px-2 py-2.5 text-right font-bold text-[var(--text-primary)]">
                      {formatBillionsHKD(s.totalTurnoverB)}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right text-[var(--text-secondary)]">
                      {formatBillionsHKD(s.localHkTurnoverB)}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right font-semibold text-[#004B3E] dark:text-emerald-300">
                      {formatBillionsHKD(s.localCommingleTurnoverB)}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right font-semibold text-amber-700 dark:text-amber-300">
                      {formatPct(cmShare)}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right text-blue-700 dark:text-blue-300">
                      {formatBillionsHKD(s.simulcastHkTurnoverB)}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right text-violet-700 dark:text-violet-300">
                      {formatBillionsHKD(s.simulcastWorldPoolTurnoverB)}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right text-[var(--text-secondary)]">
                      {formatCount(s.attendance)}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right text-[var(--text-secondary)]">
                      {s.irdBettingDutyM !== null ? `HK$${(s.irdBettingDutyM / 1000).toFixed(2)}B` : 'N/A'}
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      <a
                        href={s.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={s.sourceNote}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 hover:bg-emerald-500/20 dark:text-emerald-300"
                      >
                        <span>Official</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
