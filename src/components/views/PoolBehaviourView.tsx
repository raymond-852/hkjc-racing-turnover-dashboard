import { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { Flame, Layers, PieChart, TrendingUp } from 'lucide-react';
import {
  ALL_POOL_CODES,
  ALL_TIER_KEYS,
  POOL_LABELS,
  POOL_SHORT_LABELS,
  TIER_META,
  type ChannelFilter,
  type MeetingRecord,
  type PoolCode,
  type PoolTierKey,
} from '../../types/racing';
import type { ThemeMode } from '../../hooks/useTheme';
import {
  formatBps,
  formatDeltaPct,
  formatHKD,
  formatPct,
  getChannelScale,
} from '../../utils/format';
import { EChart, getChartThemeTokens } from '../charts/EChart';
import { KpiCard } from '../charts/KpiCard';
import { ChartInfoButton } from '../charts/ChartInfoModal';
import type { ChartInfoId } from '../../data/chartInfo';

interface PoolBehaviourViewProps {
  meetings: MeetingRecord[];
  channel: ChannelFilter;
  theme: ThemeMode;
  onOpenInfo: (id: ChartInfoId) => void;
}

export function PoolBehaviourView({ meetings, channel, theme, onOpenInfo }: PoolBehaviourViewProps) {
  const [selectedTier, setSelectedTier] = useState<PoolTierKey | 'ALL'>('ALL');
  const tokens = getChartThemeTokens(theme);

  const poolStats = useMemo(() => {
    const seasons = Array.from(new Set(meetings.map((m) => m.season))).sort();
    const totalRaces = meetings.reduce((a, m) => a + m.raceCount, 0);

    const poolTotals: Record<PoolCode, number> = Object.fromEntries(
      ALL_POOL_CODES.map((p) => [p, 0]),
    ) as Record<PoolCode, number>;
    const tierTotals: Record<PoolTierKey, number> = {
      core_straight: 0,
      pair: 0,
      single_exotic: 0,
      multi_leg: 0,
    };

    const bySeasonPool: Record<string, Record<PoolCode, number>> = {};
    const bySeasonTier: Record<string, Record<PoolTierKey, number>> = {};
    const bySeasonTotal: Record<string, number> = {};

    for (const s of seasons) {
      bySeasonPool[s] = Object.fromEntries(ALL_POOL_CODES.map((p) => [p, 0])) as Record<PoolCode, number>;
      bySeasonTier[s] = { core_straight: 0, pair: 0, single_exotic: 0, multi_leg: 0 };
      bySeasonTotal[s] = 0;
    }

    let grandTotal = 0;
    for (const m of meetings) {
      const scale = getChannelScale(m, channel);
      const mScaled = m.totalTurnover * scale;
      grandTotal += mScaled;
      bySeasonTotal[m.season] += mScaled;

      for (const t of ALL_TIER_KEYS) {
        const tv = m.tierTotals[t] * scale;
        tierTotals[t] += tv;
        bySeasonTier[m.season][t] += tv;
      }
      for (const p of ALL_POOL_CODES) {
        const pv = m.pools[p] * scale;
        poolTotals[p] += pv;
        bySeasonPool[m.season][p] += pv;
      }
    }

    const firstSeason = seasons[0];
    const lastSeason = seasons[seasons.length - 1];

    const poolRows = ALL_POOL_CODES.map((code) => {
      const tier = ALL_TIER_KEYS.find((t) => TIER_META[t].pools.includes(code))!;
      const vol = poolTotals[code];
      const share = vol / Math.max(1, grandTotal);
      const shareFirst = firstSeason
        ? bySeasonPool[firstSeason][code] / Math.max(1, bySeasonTotal[firstSeason])
        : share;
      const shareLast = lastSeason
        ? bySeasonPool[lastSeason][code] / Math.max(1, bySeasonTotal[lastSeason])
        : share;
      const shareShift = shareLast - shareFirst;
      return {
        code,
        label: POOL_LABELS[code],
        shortLabel: POOL_SHORT_LABELS[code],
        tier,
        tierLabel: TIER_META[tier].label,
        volume: vol,
        share,
        shareFirst,
        shareLast,
        shareShift,
        avgPerRace: vol / Math.max(1, totalRaces),
      };
    }).sort((a, b) => b.volume - a.volume);

    const topTier = [...ALL_TIER_KEYS].sort((a, b) => tierTotals[b] - tierTotals[a])[0];
    const fastestGrowingPool = [...poolRows].sort((a, b) => b.shareShift - a.shareShift)[0];

    // Jackpot / Marquee lift on QTT_F4 + TT + 6UP
    const jackpotMeetings = meetings.filter((m) => m.isJackpotMeeting || m.isMarquee);
    const regularMeetings = meetings.filter((m) => !m.isJackpotMeeting && !m.isMarquee);
    const jpPools: PoolCode[] = ['QTT_F4', 'TT', '6UP', 'TCE'];
    const jpAvg = (list: MeetingRecord[], p: PoolCode) => {
      const rSum = list.reduce((a, m) => a + m.raceCount, 0);
      const vSum = list.reduce((a, m) => a + m.pools[p] * getChannelScale(m, channel), 0);
      return vSum / Math.max(1, rSum);
    };
    const jackpotComparison = jpPools.map((p) => {
      const j = jpAvg(jackpotMeetings, p);
      const r = jpAvg(regularMeetings, p);
      return { pool: POOL_SHORT_LABELS[p], jackpot: j, regular: r, lift: (j - r) / Math.max(1, r) };
    });

    const exoticShift =
      seasons.length >= 2
        ? bySeasonTier[lastSeason].single_exotic / Math.max(1, bySeasonTotal[lastSeason]) -
          bySeasonTier[firstSeason].single_exotic / Math.max(1, bySeasonTotal[firstSeason])
        : 0;

    return {
      seasons,
      grandTotal,
      tierTotals,
      bySeasonTier,
      bySeasonTotal,
      poolRows,
      topTier,
      fastestGrowingPool,
      jackpotComparison,
      exoticShift,
      firstSeason,
      lastSeason,
    };
  }, [meetings, channel]);

  // Chart 1: 100% Stacked Behavioural Tier Share Across Seasons
  const tierTrendOption = useMemo<EChartsOption>(() => {
    const { seasons, bySeasonTier, bySeasonTotal } = poolStats;
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        valueFormatter: (v) => `${Number(v).toFixed(2)}%`,
      },
      legend: { top: 0, textStyle: { color: tokens.textMuted, fontSize: 11 } },
      grid: { left: 48, right: 20, top: 40, bottom: 28 },
      xAxis: {
        type: 'category',
        data: seasons,
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        max: 100,
        splitLine: { lineStyle: { color: tokens.splitLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}%' },
      },
      series: ALL_TIER_KEYS.map((tier) => ({
        name: TIER_META[tier].label,
        type: 'bar',
        stack: 'share',
        barWidth: '48%',
        itemStyle: {
          color: tokens.isDark ? TIER_META[tier].darkColor : TIER_META[tier].color,
        },
        label: {
          show: true,
          position: 'inside',
          fontSize: 10,
          color: '#fff',
          formatter: (p: { value?: unknown }) => {
            const num = Number(p.value ?? 0);
            return num >= 8 ? `${num.toFixed(1)}%` : '';
          },
        },
        data: seasons.map((s) =>
          Number(((bySeasonTier[s][tier] / Math.max(1, bySeasonTotal[s])) * 100).toFixed(2)),
        ),
      })),
    };
  }, [poolStats, tokens]);

  // Chart 2: Pool Share vs Multi-Season Shift Quadrant (Bubble)
  const bubbleOption = useMemo<EChartsOption>(() => {
    const maxVol = Math.max(...poolStats.poolRows.map((r) => r.volume), 1);
    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        formatter: (params: unknown) => {
          const d = (params as { data: { row: (typeof poolStats.poolRows)[number] } }).data.row;
          return `
            <div style="font-weight:700;margin-bottom:4px">${d.label}</div>
            <div>Tier: ${d.tierLabel}</div>
            <div>Handle: <b>${formatHKD(d.volume)}</b></div>
            <div>Share: <b>${formatPct(d.share, 2)}</b></div>
            <div>Shift (${poolStats.firstSeason}→${poolStats.lastSeason}): <b>${formatBps(d.shareShift)}</b></div>
          `;
        },
      },
      legend: { top: 0, textStyle: { color: tokens.textMuted, fontSize: 11 } },
      grid: { left: 54, right: 26, top: 52, bottom: 38 },
      xAxis: {
        type: 'value',
        min: -0.5,
        name: 'Pool Share (%)',
        nameLocation: 'middle',
        nameGap: 24,
        nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
        splitLine: { lineStyle: { color: tokens.splitLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}%' },
      },
      yAxis: {
        type: 'value',
        name: 'Share Shift (bps)',
        nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
        splitLine: { lineStyle: { color: tokens.splitLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11 },
      },
      series: ALL_TIER_KEYS.map((tier) => ({
        name: TIER_META[tier].shortLabel,
        type: 'scatter',
        itemStyle: {
          color: tokens.isDark ? TIER_META[tier].darkColor : TIER_META[tier].color,
          opacity: 0.85,
        },
        label: {
          show: true,
          position: 'top',
          fontSize: 10,
          color: tokens.textPrimary,
          formatter: (p: unknown) => {
            const d = (p as { data?: { name?: string; row?: { share?: number } } | null }).data;
            if (!d?.name) return '';
            return (d.row?.share ?? 0) >= 0.025 ? d.name : '';
          },
        },
        emphasis: {
          label: {
            show: true,
            formatter: (p: unknown) => {
              const d = (p as { data?: { name?: string } | null }).data;
              return d?.name ?? '';
            },
          },
        },
        data: poolStats.poolRows
          .filter((r) => r.tier === tier)
          .map((r) => ({
            name: r.shortLabel,
            value: [
              Number((r.share * 100).toFixed(2)),
              Math.round(r.shareShift * 10000),
              r.volume,
            ],
            symbolSize: 14 + Math.sqrt(r.volume / maxVol) * 34,
            row: r,
          })),
      })),
    };
  }, [poolStats, tokens]);

  // Chart 3: Jackpot / Marquee vs Standard Meeting Per-Race Lift
  const jackpotOption = useMemo<EChartsOption>(() => {
    const rows = poolStats.jackpotComparison;
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        valueFormatter: (v) => `HK$${Number(v).toFixed(2)}M / race`,
      },
      legend: { top: 0, textStyle: { color: tokens.textMuted, fontSize: 11 } },
      grid: { left: 54, right: 20, top: 64, bottom: 28 },
      xAxis: {
        type: 'category',
        data: rows.map((r) => r.pool),
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        name: 'Avg HK$M / Race',
        nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
        splitLine: { lineStyle: { color: tokens.splitLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}M' },
      },
      series: [
        {
          name: 'Regular Meetings',
          type: 'bar',
          itemStyle: { color: tokens.isDark ? '#475569' : '#94A3B8', borderRadius: [4, 4, 0, 0] },
          data: rows.map((r) => Number((r.regular / 1e6).toFixed(2))),
        },
        {
          name: 'Marquee / Jackpot Meetings',
          type: 'bar',
          itemStyle: { color: tokens.gold, borderRadius: [4, 4, 0, 0] },
          data: rows.map((r) => Number((r.jackpot / 1e6).toFixed(2))),
        },
      ],
    };
  }, [poolStats, tokens]);

  const visiblePoolRows = useMemo(
    () =>
      selectedTier === 'ALL'
        ? poolStats.poolRows
        : poolStats.poolRows.filter((r) => r.tier === selectedTier),
    [poolStats.poolRows, selectedTier],
  );

  return (
    <div className="space-y-6">
      {/* KPI Ribbon */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Dominant Behavioural Tier"
          value={TIER_META[poolStats.topTier].shortLabel}
          sublabel={`${formatPct(poolStats.tierTotals[poolStats.topTier] / Math.max(1, poolStats.grandTotal))} of filtered turnover (${formatHKD(poolStats.tierTotals[poolStats.topTier])})`}
          accent="gold"
          icon={<PieChart className="h-4 w-4" />}
        />
        <KpiCard
          label="Single-Race Exotics Shift"
          value={formatBps(poolStats.exoticShift)}
          delta={formatPct(poolStats.tierTotals.single_exotic / Math.max(1, poolStats.grandTotal))}
          deltaPositive={poolStats.exoticShift >= 0}
          sublabel={`FCT, TCE, TRI & QTT/F4 Merged (${poolStats.firstSeason}→${poolStats.lastSeason})`}
          accent="blue"
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <KpiCard
          label="Fastest Share Gainer"
          value={poolStats.fastestGrowingPool?.shortLabel ?? '—'}
          delta={
            poolStats.fastestGrowingPool ? formatBps(poolStats.fastestGrowingPool.shareShift) : null
          }
          deltaPositive={true}
          sublabel={poolStats.fastestGrowingPool?.label}
          accent="turf"
          icon={<Layers className="h-4 w-4" />}
        />
        <KpiCard
          label="Merged Pool Jackpot Lift"
          value={formatDeltaPct(poolStats.jackpotComparison[0]?.lift ?? 0)}
          sublabel="QTT/First 4 avg handle/race on Marquee vs Regular cards"
          accent="violet"
          icon={<Flame className="h-4 w-4" />}
        />
      </div>

      {/* Tier Trend & Quadrant Row */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Behavioural Tier Share Evolution (100% Mix)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Tracks structural rebalancing across Straight, Pair, Single-Race Exotic, and Multi-Leg tiers
              </p>
            </div>
            <ChartInfoButton
              chartTitle="Behavioural Tier Share Evolution"
              onClick={() => onOpenInfo('pools_tier_evolution')}
            />
          </div>
          <EChart option={tierTrendOption} theme={theme} height={320} />
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Pool Momentum Matrix (Share % vs. Share Shift in bps)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Upper-right = core growth engines; upper-left = fast-rising niche exotics (e.g. Forecast, QTT/F4)
              </p>
            </div>
            <ChartInfoButton
              chartTitle="Pool Momentum Matrix"
              onClick={() => onOpenInfo('pools_momentum_matrix')}
            />
          </div>
          <EChart option={bubbleOption} theme={theme} height={320} />
        </div>
      </div>

      {/* Interactive Two-Level Tier -> Individual Pool Table + Jackpot Lift */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5 xl:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Two-Level Betting Pool Drill-Down (4 Tiers → 14 HKJC Pools)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Click a behavioural tier pill to inspect its underlying pari-mutuel pools
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedTier('ALL')}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  selectedTier === 'ALL'
                    ? 'bg-[#004B3E] text-white dark:bg-emerald-500/30 dark:text-emerald-200'
                    : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                All 14 Pools
              </button>
              {ALL_TIER_KEYS.map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setSelectedTier(tier)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    selectedTier === tier
                      ? 'bg-[#004B3E] text-white dark:bg-emerald-500/30 dark:text-emerald-200'
                      : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {TIER_META[tier].shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] uppercase">
                  <th className="py-2 pr-3">Betting Pool</th>
                  <th className="px-2 py-2">Tier</th>
                  <th className="px-2 py-2 text-right">Total Turnover</th>
                  <th className="px-2 py-2 text-right">Avg / Race</th>
                  <th className="px-2 py-2 text-right">Share %</th>
                  <th className="py-2 pl-2 text-right">Shift (bps)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]/60">
                {visiblePoolRows.map((row) => (
                  <tr key={row.code} className="hover:bg-[var(--surface-subtle)]/40">
                    <td className="py-2 pr-3 font-semibold text-[var(--text-primary)]">
                      {row.label}
                    </td>
                    <td className="px-2 py-2">
                      <span
                        className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            backgroundColor: tokens.isDark
                              ? TIER_META[row.tier].darkColor
                              : TIER_META[row.tier].color,
                          }}
                        />
                        {TIER_META[row.tier].shortLabel}
                      </span>
                    </td>
                    <td className="font-mono-num px-2 py-2 text-right font-semibold text-[var(--text-primary)]">
                      {formatHKD(row.volume)}
                    </td>
                    <td className="font-mono-num px-2 py-2 text-right text-[var(--text-secondary)]">
                      {formatHKD(row.avgPerRace)}
                    </td>
                    <td className="font-mono-num px-2 py-2 text-right font-semibold text-[var(--text-primary)]">
                      {formatPct(row.share, 2)}
                    </td>
                    <td
                      className={`font-mono-num py-2 pl-2 text-right font-semibold ${
                        row.shareShift > 0.0005
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : row.shareShift < -0.0005
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {formatBps(row.shareShift)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5 xl:col-span-4">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Jackpot &amp; Marquee Snowball Lift
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Per-race exotic handle spike on Marquee / Jackpot cards vs. Regular cards
              </p>
            </div>
            <ChartInfoButton
              chartTitle="Jackpot & Marquee Snowball Lift"
              onClick={() => onOpenInfo('pools_jackpot_lift')}
            />
          </div>
          <EChart option={jackpotOption} theme={theme} height={340} />
        </div>
      </div>
    </div>
  );
}
