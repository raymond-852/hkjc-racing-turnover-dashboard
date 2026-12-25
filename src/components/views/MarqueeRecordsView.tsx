import { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { Download, ExternalLink, Flame, Trophy, Users } from 'lucide-react';
import type { VerifiedMarqueeRaceday } from '../../types/realData';
import type { ChartInfoId } from '../../data/chartInfo';
import type { ThemeMode } from '../../hooks/useTheme';
import { formatBillionsHKD, formatCount, formatMillionsHKD, formatPct } from '../../utils/format';
import { exportMarqueeRacedaysCsv } from '../../utils/csv';
import { getChartThemeTokens } from '../charts/EChart';
import { ChartCard } from '../charts/ChartCard';
import { KpiCard } from '../charts/KpiCard';

interface MarqueeRecordsViewProps {
  marqueeRacedays: VerifiedMarqueeRaceday[];
  theme: ThemeMode;
  onOpenInfo: (id: ChartInfoId) => void;
}

export function MarqueeRecordsView({
  marqueeRacedays,
  theme,
  onOpenInfo,
}: MarqueeRecordsViewProps) {
  const [groupFilter, setGroupFilter] = useState<string>('ALL');
  const tokens = getChartThemeTokens(theme);

  const eventGroups = useMemo(
    () => Array.from(new Set(marqueeRacedays.map((m) => m.eventGroup))),
    [marqueeRacedays],
  );

  const visibleRacedays = useMemo(
    () =>
      (groupFilter === 'ALL'
        ? marqueeRacedays
        : marqueeRacedays.filter((m) => m.eventGroup === groupFilter)
      ).slice().sort((a, b) => b.totalTurnoverB - a.totalTurnoverB),
    [marqueeRacedays, groupFilter],
  );

  const commingleRecords = useMemo(
    () =>
      marqueeRacedays
        .filter((m) => m.commingleTurnoverM !== null)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [marqueeRacedays],
  );

  const topTotal = visibleRacedays[0];
  const topCommingle = [...commingleRecords].sort(
    (a, b) => (b.commingleTurnoverM ?? 0) - (a.commingleTurnoverM ?? 0),
  )[0];
  const topAttendance = [...marqueeRacedays]
    .filter((m) => m.attendance !== null)
    .sort((a, b) => (b.attendance ?? 0) - (a.attendance ?? 0))[0];

  // Chart 1: Ranked Verified Marquee Single-Raceday Total Turnover
  const rankingOption = useMemo<EChartsOption>(() => {
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        formatter: (params: unknown) => {
          const idx = (params as { dataIndex: number }[])[0]?.dataIndex ?? 0;
          const m = visibleRacedays[idx];
          if (!m) return '';
          return `
            <div style="font-weight:700;margin-bottom:3px">${m.eventName}</div>
            <div>Date: ${m.date} · ${m.venue} (${m.season})</div>
            <div>Reported Handle: <b>HK$${m.totalTurnoverB.toFixed(3)}B</b></div>
            ${m.commingleTurnoverM ? `<div>Commingling: <b>HK$${m.commingleTurnoverM.toFixed(2)}M</b></div>` : ''}
            ${m.attendance ? `<div>Attendance: <b>${m.attendance.toLocaleString()}+</b></div>` : ''}
            <div style="margin-top:3px;opacity:0.85">${m.sourceLabel}</div>
          `;
        },
      },
      grid: { left: 14, right: 72, top: 18, bottom: 34, containLabel: true },
      yAxis: {
        type: 'category',
        inverse: true,
        data: visibleRacedays.map((m) => m.eventName),
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textPrimary, fontSize: 11 },
      },
      xAxis: {
        type: 'value',
        name: 'Verified Reported Turnover (HK$B)',
        nameLocation: 'middle',
        nameGap: 20,
        nameTextStyle: { color: tokens.textMuted, fontSize: 10 },
        splitLine: { lineStyle: { color: tokens.splitLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 10, formatter: '{value}B' },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 20,
          label: {
            show: true,
            position: 'right',
            fontSize: 10,
            fontWeight: 700,
            color: tokens.textPrimary,
            formatter: (p: unknown) => `HK$${Number((p as { value?: number }).value ?? 0).toFixed(2)}B`,
          },
          data: visibleRacedays.map((m) => ({
            value: Number(m.totalTurnoverB.toFixed(3)),
            itemStyle: {
              color:
                m.eventGroup === 'Chinese New Year Raceday'
                  ? tokens.gold
                  : m.eventGroup === 'Royal Ascot World Pool'
                    ? tokens.violet
                    : tokens.turf,
              borderRadius: [0, 5, 5, 0],
            },
          })),
        },
      ],
    };
  }, [visibleRacedays, tokens]);

  // Chart 2: Verified Single-Meeting Commingling Records & Share %
  const cmRecordOption = useMemo<EChartsOption>(() => {
    const labels = commingleRecords.map((m) => m.eventName.replace('LONGINES ', '').replace('Year of the Horse ', ''));
    const cmM = commingleRecords.map((m) => Number((m.commingleTurnoverM ?? 0).toFixed(2)));
    const sharePct = commingleRecords.map((m) =>
      Number((((m.commingleTurnoverM ?? 0) / (m.totalTurnoverB * 1000)) * 100).toFixed(1)),
    );

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
      },
      legend: { top: 0, textStyle: { color: tokens.textMuted, fontSize: 11 } },
      grid: { left: 56, right: 54, top: 58, bottom: 44 },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 10, interval: 0, rotate: 12 },
      },
      yAxis: [
        {
          type: 'value',
          name: 'Commingling (HK$M)',
          min: 350,
          max: 550,
          interval: 50,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { lineStyle: { color: tokens.splitLine } },
          axisLabel: { color: tokens.textMuted, fontSize: 10, formatter: '{value}M' },
        },
        {
          type: 'value',
          name: 'Share of Day (%)',
          min: 20,
          max: 35,
          interval: 5,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: { color: tokens.textMuted, fontSize: 10, formatter: '{value}%' },
        },
      ],
      series: [
        {
          name: 'Single-Day Commingling (HK$M)',
          type: 'bar',
          barMaxWidth: 44,
          itemStyle: { color: tokens.gold, borderRadius: [5, 5, 0, 0] },
          label: {
            show: true,
            position: 'top',
            fontSize: 10,
            fontWeight: 700,
            color: tokens.textPrimary,
            formatter: (p: unknown) => `${Number((p as { value?: number }).value ?? 0).toFixed(1)}M`,
          },
          data: cmM,
        },
        {
          name: 'Commingling Share of Day (%)',
          type: 'line',
          yAxisIndex: 1,
          symbolSize: 9,
          itemStyle: { color: tokens.turf },
          lineStyle: { width: 3 },
          data: sharePct,
        },
      ],
    };
  }, [commingleRecords, tokens]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <KpiCard
          label="Highest Verified Single-Day Handle"
          value={formatBillionsHKD(topTotal?.totalTurnoverB)}
          sublabel={`${topTotal?.eventName ?? ''} (${topTotal?.date ?? ''})`}
          accent="turf"
          icon={<Trophy className="h-4 w-4" />}
        />
        <KpiCard
          label="Record Single-Day Commingling"
          value={formatMillionsHKD(topCommingle?.commingleTurnoverM, 2)}
          sublabel={`${topCommingle?.eventName ?? ''} (${topCommingle?.date ?? ''})`}
          accent="gold"
          icon={<Flame className="h-4 w-4" />}
        />
        <KpiCard
          label="Highest Verified Raceday Crowd"
          value={topAttendance?.attendance ? `${topAttendance.attendance.toLocaleString()}+` : 'N/A'}
          sublabel={`${topAttendance?.eventName ?? ''} (${topAttendance?.date ?? ''})`}
          accent="blue"
          icon={<Users className="h-4 w-4" />}
        />
      </div>

      {/* Event Group Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setGroupFilter('ALL')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              groupFilter === 'ALL'
                ? 'bg-[#004B3E] text-white dark:bg-emerald-500/30 dark:text-emerald-200'
                : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            All Verified Marquee Days ({marqueeRacedays.length})
          </button>
          {eventGroups.map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => setGroupFilter(grp)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                groupFilter === grp
                  ? 'bg-[#004B3E] text-white dark:bg-emerald-500/30 dark:text-emerald-200'
                  : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {grp}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => exportMarqueeRacedaysCsv(visibleRacedays)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-page)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[#004B3E] dark:hover:border-emerald-400"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export Table CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <ChartCard
          title="Verified Marquee Single-Raceday Total Turnover Benchmarks"
          subtitle="Actual published turnovers across Hong Kong's premier fixtures (Gold = CNY, Purple = Royal Ascot 5-Day WP)"
          option={rankingOption}
          theme={theme}
          height={420}
          className="xl:col-span-7"
          onOpenInfo={() => onOpenInfo('marquee_handle_ranking')}
        />

        <ChartCard
          title="Verified Single-Meeting Commingling Records & Share %"
          subtitle="Tracks single-day commingling crossing HK$500M and reaching 31.5% of total handle at HKIR 2026"
          option={cmRecordOption}
          theme={theme}
          height={420}
          className="xl:col-span-5"
          onOpenInfo={() => onOpenInfo('marquee_commingle_records')}
        />
      </div>

      {/* Verified Marquee Ledger */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
        <div className="mb-3">
          <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Verified Single-Raceday Actuals Registry ({visibleRacedays.length} Events)
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Every figure published by HKJC or major Hong Kong racing media; undisclosed sub-metrics remain N/A
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] uppercase">
                <th className="py-2 pr-3">Fixture</th>
                <th className="px-2 py-2">Date / Season</th>
                <th className="px-2 py-2 text-right">Total Handle</th>
                <th className="px-2 py-2 text-right">Commingling</th>
                <th className="px-2 py-2 text-right">CM %</th>
                <th className="px-2 py-2 text-right">Attendance</th>
                <th className="px-2 py-2">Reported Notes</th>
                <th className="py-2 pl-2 text-right">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]/60">
              {visibleRacedays.map((m) => {
                const cmShare =
                  m.commingleTurnoverM !== null
                    ? m.commingleTurnoverM / (m.totalTurnoverB * 1000)
                    : null;
                return (
                  <tr key={m.id} className="hover:bg-[var(--surface-subtle)]/40">
                    <td className="py-2.5 pr-3 font-semibold text-[var(--text-primary)]">
                      {m.eventName}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-[var(--text-secondary)]">
                      {m.date} · {m.season}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right font-bold text-[var(--text-primary)]">
                      {formatBillionsHKD(m.totalTurnoverB, 3)}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right font-semibold text-amber-700 dark:text-amber-300">
                      {formatMillionsHKD(m.commingleTurnoverM, 2)}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right text-[#004B3E] dark:text-emerald-300">
                      {formatPct(cmShare)}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right text-[var(--text-secondary)]">
                      {m.attendance ? `${formatCount(m.attendance)}+` : 'N/A'}
                    </td>
                    <td className="max-w-[300px] px-2 py-2.5 text-[11px] text-[var(--text-secondary)]">
                      {m.notes}
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      <a
                        href={m.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#004B3E] hover:underline dark:text-emerald-400"
                      >
                        <span className="whitespace-nowrap">{m.sourceLabel}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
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
