import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import {
  Activity,
  BarChart3,
  Globe2,
  Layers,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type {
  ChannelFilter,
  MeetingRecord,
  RaceRecord,
  SeasonSummary,
} from '../../types/racing';
import type { ThemeMode } from '../../hooks/useTheme';
import {
  formatDeltaPct,
  formatHKD,
  formatHKDShort,
  formatPct,
  getChannelTurnover,
  provenanceLabel,
} from '../../utils/format';
import { computeBehaviouralSignals } from '../../utils/insights';
import { EChart, getChartThemeTokens } from '../charts/EChart';
import { KpiCard } from '../charts/KpiCard';
import { ChartInfoButton } from '../charts/ChartInfoModal';
import type { ChartInfoId } from '../../data/chartInfo';

interface ExecutiveOverviewProps {
  meetings: MeetingRecord[];
  allMeetings: MeetingRecord[];
  races: RaceRecord[];
  seasonsSummary: SeasonSummary[];
  selectedSeason: string;
  channel: ChannelFilter;
  theme: ThemeMode;
  onSelectMeeting: (meeting: MeetingRecord) => void;
  onOpenInfo: (id: ChartInfoId) => void;
}

export function ExecutiveOverview({
  meetings,
  allMeetings,
  races,
  seasonsSummary,
  selectedSeason,
  channel,
  theme,
  onSelectMeeting,
  onOpenInfo,
}: ExecutiveOverviewProps) {
  const tokens = getChartThemeTokens(theme);

  const kpis = useMemo(() => {
    const totalTurnover = meetings.reduce((a, m) => a + getChannelTurnover(m, channel), 0);
    const totalRaces = meetings.reduce((a, m) => a + m.raceCount, 0);
    const localM = meetings.filter((m) => m.meetingType === 'Local');
    const simM = meetings.filter((m) => m.meetingType === 'Simulcast');

    const totalAllChan = meetings.reduce((a, m) => a + m.totalTurnover, 0);
    const totalCommingle = meetings.reduce((a, m) => a + m.commingleTurnover, 0);
    const totalSimulcast = simM.reduce((a, m) => a + getChannelTurnover(m, channel), 0);

    // Compute YoY delta from completed seasons (2025/26 vs 2024/25) or selected season vs prior
    let yoyTurnover: number | null = null;
    let yoyCmShare: number | null = null;
    const bySeason = new Map<string, MeetingRecord[]>();
    for (const m of allMeetings) {
      const list = bySeason.get(m.season) || [];
      list.push(m);
      bySeason.set(m.season, list);
    }

    const compareSeason = selectedSeason === 'ALL' ? '2025/26' : selectedSeason;
    const seasonOrder = ['2023/24', '2024/25', '2025/26', '2026/27'];
    const idx = seasonOrder.indexOf(compareSeason);
    if (idx > 0) {
      const prevSeason = seasonOrder[idx - 1];
      const curList = (bySeason.get(compareSeason) || []).filter((m) =>
        meetings.some((fm) => fm.id === m.id) || selectedSeason === 'ALL',
      );
      const prevList = bySeason.get(prevSeason) || [];
      if (curList.length > 0 && prevList.length > 0) {
        // Match meeting count for fair YTD pacing when comparing YTD season
        const limit = compareSeason === '2026/27' ? curList.length : prevList.length;
        const prevSlice = compareSeason === '2026/27' ? prevList.slice(0, limit) : prevList;
        const curTot = curList.reduce((a, m) => a + getChannelTurnover(m, channel), 0);
        const prevTot = prevSlice.reduce((a, m) => a + getChannelTurnover(m, channel), 0);
        if (prevTot > 0) yoyTurnover = (curTot - prevTot) / prevTot;

        const curCm = curList.reduce((a, m) => a + m.commingleTurnover, 0) / Math.max(1, curList.reduce((a, m) => a + m.totalTurnover, 0));
        const prevCm = prevSlice.reduce((a, m) => a + m.commingleTurnover, 0) / Math.max(1, prevSlice.reduce((a, m) => a + m.totalTurnover, 0));
        yoyCmShare = curCm - prevCm;
      }
    }

    return {
      totalTurnover,
      meetingCount: meetings.length,
      localCount: localM.length,
      simCount: simM.length,
      avgPerMeeting: totalTurnover / Math.max(1, meetings.length),
      avgPerRace: totalTurnover / Math.max(1, totalRaces),
      commingleShare: totalCommingle / Math.max(1, totalAllChan),
      simulcastShare: totalSimulcast / Math.max(1, totalTurnover),
      yoyTurnover,
      yoyCmShare,
      compareLabel:
        selectedSeason === 'ALL'
          ? '25/26 vs 24/25'
          : selectedSeason === '2026/27'
            ? 'YTD vs 25/26 YTD'
            : `vs Prior Season`,
    };
  }, [meetings, allMeetings, selectedSeason, channel]);

  const signals = useMemo(
    () => computeBehaviouralSignals(meetings, races, channel),
    [meetings, races, channel],
  );

  // Chart 1: Season Cumulative Pacing Curve (by local/filtered meeting sequence index)
  const pacingOption = useMemo<EChartsOption>(() => {
    const seasonColors: Record<string, string> = {
      '2023/24': '#94A3B8',
      '2024/25': tokens.blue,
      '2025/26': tokens.turf,
      '2026/27': tokens.gold,
    };

    const seasons = ['2023/24', '2024/25', '2025/26', '2026/27'];
    const grouped = new Map<string, MeetingRecord[]>();
    for (const m of meetings) {
      const arr = grouped.get(m.season) || [];
      arr.push(m);
      grouped.set(m.season, arr);
    }

    let maxLen = 0;
    const series = seasons
      .filter((s) => (grouped.get(s)?.length ?? 0) > 0)
      .map((s) => {
        const list = [...(grouped.get(s) || [])].sort((a, b) => a.date.localeCompare(b.date));
        maxLen = Math.max(maxLen, list.length);
        let cum = 0;
        const data = list.map((m) => {
          cum += getChannelTurnover(m, channel);
          return Number((cum / 1e9).toFixed(3));
        });
        return {
          name: s === '2026/27' ? '2026/27 (YTD)' : s,
          type: 'line' as const,
          smooth: 0.25,
          showSymbol: false,
          lineStyle: {
            width: s === '2026/27' || s === '2025/26' ? 3 : 2,
            type: s === '2023/24' ? ('dashed' as const) : ('solid' as const),
          },
          itemStyle: { color: seasonColors[s] || tokens.turf },
          data,
        };
      });

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        valueFormatter: (v) => `HK$${Number(v).toFixed(2)}B`,
      },
      legend: {
        top: 0,
        textStyle: { color: tokens.textMuted, fontSize: 11 },
      },
      grid: { left: 56, right: 20, top: 54, bottom: 36 },
      xAxis: {
        type: 'category',
        name: 'Meeting # in Season',
        nameLocation: 'middle',
        nameGap: 22,
        nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
        data: Array.from({ length: Math.max(1, maxLen) }, (_, i) => `#${i + 1}`),
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        name: 'Cumulative HK$B',
        nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
        splitLine: { lineStyle: { color: tokens.splitLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: (v: number) => `${v}B` },
      },
      series,
    };
  }, [meetings, channel, tokens]);

  // Chart 2: Monthly Turnover Composition + Avg Per Race Line
  const monthlyOption = useMemo<EChartsOption>(() => {
    const monthMap = new Map<
      string,
      { localHk: number; localCm: number; simHk: number; simWp: number; races: number; tot: number }
    >();

    for (const m of meetings) {
      const ym = m.date.slice(0, 7);
      const cur = monthMap.get(ym) || {
        localHk: 0,
        localCm: 0,
        simHk: 0,
        simWp: 0,
        races: 0,
        tot: 0,
      };
      if (m.meetingType === 'Local') {
        if (channel !== 'COMMINGLE') cur.localHk += m.localHkTurnover;
        if (channel !== 'LOCAL_HK') cur.localCm += m.commingleTurnover;
      } else {
        if (channel !== 'COMMINGLE') cur.simHk += m.localHkTurnover;
        if (channel !== 'LOCAL_HK') cur.simWp += m.commingleTurnover;
      }
      cur.races += m.raceCount;
      cur.tot += getChannelTurnover(m, channel);
      monthMap.set(ym, cur);
    }

    const months = Array.from(monthMap.keys()).sort();
    const toB = (v: number) => Number((v / 1e9).toFixed(3));
    const avgPerRaceM = months.map((ym) => {
      const v = monthMap.get(ym)!;
      return Number((v.tot / Math.max(1, v.races) / 1e6).toFixed(1));
    });

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
      },
      legend: {
        top: 0,
        textStyle: { color: tokens.textMuted, fontSize: 11 },
      },
      grid: { left: 54, right: 58, top: 66, bottom: 30 },
      xAxis: {
        type: 'category',
        data: months,
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 10 },
      },
      yAxis: [
        {
          type: 'value',
          name: 'Monthly HK$B',
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { lineStyle: { color: tokens.splitLine } },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: (v: number) => `${v}B` },
        },
        {
          type: 'value',
          name: 'Avg/Race (M)',
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: (v: number) => `${v}M` },
        },
      ],
      series: [
        {
          name: 'Local HK',
          type: 'bar',
          stack: 'total',
          itemStyle: { color: tokens.turf },
          data: months.map((ym) => toB(monthMap.get(ym)!.localHk)),
        },
        {
          name: 'Local Commingling',
          type: 'bar',
          stack: 'total',
          itemStyle: { color: tokens.gold },
          data: months.map((ym) => toB(monthMap.get(ym)!.localCm)),
        },
        {
          name: 'Simulcast HK',
          type: 'bar',
          stack: 'total',
          itemStyle: { color: tokens.blue },
          data: months.map((ym) => toB(monthMap.get(ym)!.simHk)),
        },
        {
          name: 'World Pool CM',
          type: 'bar',
          stack: 'total',
          itemStyle: { color: tokens.violet },
          data: months.map((ym) => toB(monthMap.get(ym)!.simWp)),
        },
        {
          name: 'Avg / Race (HK$M)',
          type: 'line',
          yAxisIndex: 1,
          smooth: 0.3,
          symbolSize: 5,
          itemStyle: { color: tokens.rose },
          lineStyle: { width: 2 },
          data: avgPerRaceM,
        },
      ],
    };
  }, [meetings, channel, tokens]);

  // Top 6 standout meetings in the active slice for quick jump to Explorer
  const topMeetings = useMemo(
    () =>
      [...meetings]
        .sort((a, b) => getChannelTurnover(b, channel) - getChannelTurnover(a, channel))
        .slice(0, 6),
    [meetings, channel],
  );

  return (
    <div className="space-y-6">
      {/* KPI Ribbon */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard
          label="Filtered Turnover"
          value={formatHKD(kpis.totalTurnover)}
          delta={kpis.yoyTurnover !== null ? formatDeltaPct(kpis.yoyTurnover) : null}
          deltaPositive={kpis.yoyTurnover !== null ? kpis.yoyTurnover >= 0 : null}
          sublabel={`${kpis.localCount} local · ${kpis.simCount} sim · ${kpis.compareLabel}`}
          accent="turf"
          icon={<BarChart3 className="h-4 w-4" />}
        />
        <KpiCard
          label="Avg Per Meeting"
          value={formatHKD(kpis.avgPerMeeting)}
          sublabel="Blended across active filter slice"
          accent="turf"
          icon={<Activity className="h-4 w-4" />}
        />
        <KpiCard
          label="Avg Per Race"
          value={formatHKD(kpis.avgPerRace)}
          sublabel="Unit wagering depth per race card slot"
          accent="gold"
          icon={<Layers className="h-4 w-4" />}
        />
        <KpiCard
          label="Commingling Share"
          value={formatPct(kpis.commingleShare)}
          delta={
            kpis.yoyCmShare !== null
              ? `${kpis.yoyCmShare >= 0 ? '+' : ''}${(kpis.yoyCmShare * 100).toFixed(1)}pp`
              : null
          }
          deltaPositive={kpis.yoyCmShare !== null ? kpis.yoyCmShare >= 0 : null}
          sublabel="Inbound local CM + World Pool share"
          accent="gold"
          icon={<Globe2 className="h-4 w-4" />}
        />
        <KpiCard
          label="Simulcast Footprint"
          value={formatPct(kpis.simulcastShare)}
          sublabel={`${kpis.simCount} overseas simulcast fixtures`}
          accent="blue"
          icon={<Globe2 className="h-4 w-4" />}
        />
      </div>

      {/* Automated Behavioural Shift Signals */}
      {signals.length > 0 && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#C8A24A]/18 text-[#94701E] dark:text-amber-300">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Automated Betting Behaviour Shift Signals
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Dynamically recomputed from the active season, venue, and channel filters
                </p>
              </div>
            </div>
            <ChartInfoButton
              chartTitle="Automated Betting Behaviour Shift Signals"
              onClick={() => onOpenInfo('executive_signals')}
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

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Season-over-Season Cumulative Turnover Pacing
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Tracks cumulative handle by meeting index (#1 to #136) to compare seasonal trajectory
              </p>
            </div>
            <ChartInfoButton
              chartTitle="Season-over-Season Cumulative Turnover Pacing"
              onClick={() => onOpenInfo('executive_pacing')}
            />
          </div>
          <EChart option={pacingOption} theme={theme} height={330} />
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Monthly Handle Composition &amp; Unit Liquidity (Avg / Race)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Stacked channel breakdown (Local HK, Commingling, Simulcast, World Pool) vs. Avg Handle/Race
              </p>
            </div>
            <ChartInfoButton
              chartTitle="Monthly Handle Composition & Unit Liquidity"
              onClick={() => onOpenInfo('executive_monthly')}
            />
          </div>
          <EChart option={monthlyOption} theme={theme} height={330} />
        </div>
      </div>

      {/* Bottom Row: Official Season Summary + Standout Meetings */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5 xl:col-span-7">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                HKJC Season Macro Benchmarks (2023/24 – 2026/27 YTD)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Official HKJC season totals reconciled across Local, Commingling &amp; Simulcast products
              </p>
            </div>
            <ChartInfoButton
              chartTitle="HKJC Season Macro Benchmarks"
              onClick={() => onOpenInfo('executive_benchmarks')}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[11px] font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                  <th className="py-2 pr-3">Season</th>
                  <th className="px-2 py-2 text-right">Total</th>
                  <th className="px-2 py-2 text-right">Local HK</th>
                  <th className="px-2 py-2 text-right">Local CM</th>
                  <th className="px-2 py-2 text-right">CM %</th>
                  <th className="px-2 py-2 text-right">Simulcast+WP</th>
                  <th className="py-2 pl-2 text-right">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]/60">
                {seasonsSummary.map((s) => {
                  const badge = provenanceLabel(s.provenance);
                  return (
                    <tr key={s.season} className="hover:bg-[var(--surface-subtle)]/50">
                      <td className="py-2.5 pr-3 font-semibold text-[var(--text-primary)]">
                        {s.season}{' '}
                        {s.status === 'ytd' && (
                          <span className="ml-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-700 dark:text-amber-300">
                            YTD
                          </span>
                        )}
                      </td>
                      <td className="font-mono-num px-2 py-2.5 text-right font-bold text-[var(--text-primary)]">
                        {formatHKD(s.totalTurnover)}
                      </td>
                      <td className="font-mono-num px-2 py-2.5 text-right text-[var(--text-secondary)]">
                        {formatHKD(s.localHkTurnover)}
                      </td>
                      <td className="font-mono-num px-2 py-2.5 text-right font-semibold text-[#004B3E] dark:text-emerald-300">
                        {formatHKD(s.localCommingleTurnover)}
                      </td>
                      <td className="font-mono-num px-2 py-2.5 text-right font-semibold text-amber-700 dark:text-amber-300">
                        {formatPct(s.localCommingleShare)}
                      </td>
                      <td className="font-mono-num px-2 py-2.5 text-right text-blue-700 dark:text-blue-300">
                        {formatHKD(s.simulcastHkTurnover + s.simulcastWorldPoolTurnover)}
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.badgeClass}`}>
                          {badge.text}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5 xl:col-span-5">
          <div className="mb-3">
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Highest-Turnover Meetings in Active Slice
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Click any meeting to open its full Race &amp; 14-Pool drill-down
            </p>
          </div>
          <div className="space-y-2">
            {topMeetings.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMeeting(m)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] px-3.5 py-2.5 text-left transition hover:border-[#004B3E] hover:bg-[var(--surface-subtle)] dark:hover:border-emerald-400"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-[11px] font-bold text-[#C8A24A]">
                      #{idx + 1}
                    </span>
                    <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {m.eventName}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                    <span className="font-mono-num">{m.date}</span>
                    <span>·</span>
                    <span>{m.venueName}</span>
                    <span>·</span>
                    <span>CM {formatPct(m.commingleShare)}</span>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-mono-num text-xs font-bold text-[#004B3E] dark:text-emerald-300">
                    {formatHKDShort(getChannelTurnover(m, channel))}
                  </div>
                  <div className="font-mono-num text-[10px] text-[var(--text-secondary)]">
                    {m.raceCount} races
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
