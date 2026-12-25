import { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { Download, ExternalLink, Flame, TrendingDown, TrendingUp, Trophy, Users } from 'lucide-react';
import type { VerifiedMarqueeRaceday, VerifiedSeasonRecord } from '../../types/realData';
import type { ChartInfoId } from '../../data/chartInfo';
import type { ThemeMode } from '../../hooks/useTheme';
import { formatBillionsHKD, formatCount, formatMillionsHKD, formatPct } from '../../utils/format';
import { exportMarqueeRacedaysCsv } from '../../utils/csv';
import { getChartThemeTokens } from '../charts/EChart';
import { ChartCard } from '../charts/ChartCard';
import { KpiCard } from '../charts/KpiCard';

interface MarqueeRecordsViewProps {
  marqueeRacedays: VerifiedMarqueeRaceday[];
  allSeasons: VerifiedSeasonRecord[];
  theme: ThemeMode;
  onOpenInfo: (id: ChartInfoId) => void;
}

type TrendMode = 'raw' | 'indexed';

interface RecurringFixtureMeta {
  group: string;
  shortLabel: string;
  colorKey: 'gold' | 'cyan' | 'turf' | 'blue' | 'violet' | 'rose';
}

const RECURRING_FIXTURES: RecurringFixtureMeta[] = [
  { group: 'Chinese New Year Raceday', shortLabel: 'CNY Raceday', colorKey: 'gold' },
  { group: 'Sha Tin Season Finale', shortLabel: 'Sha Tin Finale', colorKey: 'cyan' },
  { group: 'LONGINES HKIR', shortLabel: 'LONGINES HKIR', colorKey: 'turf' },
  { group: 'FWD Champions Day', shortLabel: 'Champions Day', colorKey: 'blue' },
  { group: 'BMW Hong Kong Derby', shortLabel: 'BMW HK Derby', colorKey: 'violet' },
  { group: 'Season Opening Raceday', shortLabel: 'Season Opening', colorKey: 'rose' },
];

function parseSeasonStartYear(season: string): number {
  const yr = Number.parseInt(season.slice(0, 4), 10);
  return Number.isNaN(yr) ? 0 : yr;
}

export function MarqueeRecordsView({
  marqueeRacedays,
  allSeasons,
  theme,
  onOpenInfo,
}: MarqueeRecordsViewProps) {
  const [groupFilter, setGroupFilter] = useState<string>('ALL');
  const [trendMode, setTrendMode] = useState<TrendMode>('raw');
  const [tableSort, setTableSort] = useState<'handle' | 'date'>('handle');
  const tokens = getChartThemeTokens(theme);

  const fixtureColorMap = useMemo<Record<string, string>>(
    () => ({
      'Chinese New Year Raceday': tokens.gold,
      'Sha Tin Season Finale': tokens.cyan,
      'LONGINES HKIR': tokens.turf,
      'FWD Champions Day': tokens.blue,
      'BMW Hong Kong Derby': tokens.violet,
      'Season Opening Raceday': tokens.rose,
    }),
    [tokens],
  );

  const eventGroups = useMemo(
    () => Array.from(new Set(marqueeRacedays.map((m) => m.eventGroup))),
    [marqueeRacedays],
  );

  const visibleRacedays = useMemo(
    () =>
      (groupFilter === 'ALL'
        ? marqueeRacedays
        : marqueeRacedays.filter((m) => m.eventGroup === groupFilter)
      )
        .slice()
        .sort((a, b) =>
          tableSort === 'handle'
            ? b.totalTurnoverB - a.totalTurnoverB
            : b.date.localeCompare(a.date),
        ),
    [marqueeRacedays, groupFilter, tableSort],
  );

  // Horizontal bar chart slice: top 12 when ALL so bars stay crisp; all editions when filtered to one group
  const rankingRacedays = useMemo(() => {
    const byHandle = (
      groupFilter === 'ALL'
        ? marqueeRacedays
        : marqueeRacedays.filter((m) => m.eventGroup === groupFilter)
    )
      .slice()
      .sort((a, b) => b.totalTurnoverB - a.totalTurnoverB);
    return groupFilter === 'ALL' ? byHandle.slice(0, 12) : byHandle;
  }, [marqueeRacedays, groupFilter]);

  const commingleRecords = useMemo(
    () =>
      marqueeRacedays
        .filter((m) => m.commingleTurnoverM !== null)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [marqueeRacedays],
  );

  const topTotal = useMemo(
    () =>
      (groupFilter === 'ALL'
        ? marqueeRacedays
        : marqueeRacedays.filter((m) => m.eventGroup === groupFilter)
      )
        .slice()
        .sort((a, b) => b.totalTurnoverB - a.totalTurnoverB)[0],
    [marqueeRacedays, groupFilter],
  );

  const topCommingle = [...commingleRecords].sort(
    (a, b) => (b.commingleTurnoverM ?? 0) - (a.commingleTurnoverM ?? 0),
  )[0];
  const topAttendance = [...marqueeRacedays]
    .filter((m) => m.attendance !== null)
    .sort((a, b) => (b.attendance ?? 0) - (a.attendance ?? 0))[0];

  // Chronological season axis across the 5 recurring marquee fixtures
  const recurringGroupsSet = useMemo(
    () => new Set(RECURRING_FIXTURES.map((f) => f.group)),
    [],
  );

  const trendSeasons = useMemo(() => {
    const set = new Set<string>();
    for (const m of marqueeRacedays) {
      if (recurringGroupsSet.has(m.eventGroup)) {
        set.add(m.season);
      }
    }
    return Array.from(set).sort((a, b) => parseSeasonStartYear(a) - parseSeasonStartYear(b));
  }, [marqueeRacedays, recurringGroupsSet]);

  // Season average local meeting handle (HK$B) = (localHkTurnoverB + localCommingleTurnoverB) / localMeetings
  const seasonAvgMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of allSeasons) {
      if (
        s.localHkTurnoverB !== null &&
        s.localCommingleTurnoverB !== null &&
        s.localMeetings > 0
      ) {
        map.set(s.season, Number(((s.localHkTurnoverB + s.localCommingleTurnoverB) / s.localMeetings).toFixed(3)));
      }
    }
    return map;
  }, [allSeasons]);

  // Lookup map: group -> season -> VerifiedMarqueeRaceday
  const fixtureSeasonLookup = useMemo(() => {
    const map = new Map<string, Map<string, VerifiedMarqueeRaceday>>();
    for (const f of RECURRING_FIXTURES) {
      map.set(f.group, new Map());
    }
    for (const m of marqueeRacedays) {
      const sub = map.get(m.eventGroup);
      if (sub) {
        sub.set(m.season, m);
      }
    }
    return map;
  }, [marqueeRacedays]);

  // Compact 5-fixture Peak & Latest YoY summary cards
  const fixtureSummaries = useMemo(() => {
    return RECURRING_FIXTURES.map((meta) => {
      const editions = marqueeRacedays
        .filter((m) => m.eventGroup === meta.group)
        .sort((a, b) => parseSeasonStartYear(a.season) - parseSeasonStartYear(b.season));
      const peak = editions.reduce<VerifiedMarqueeRaceday | null>(
        (best, cur) => (!best || cur.totalTurnoverB > best.totalTurnoverB ? cur : best),
        null,
      );
      const latest = editions[editions.length - 1] ?? null;
      const prev = editions.length >= 2 ? editions[editions.length - 2] : null;
      const isConsecutive =
        latest && prev
          ? parseSeasonStartYear(latest.season) - parseSeasonStartYear(prev.season) === 1
          : false;
      const latestYoY =
        latest && prev && isConsecutive
          ? (latest.totalTurnoverB - prev.totalTurnoverB) / prev.totalTurnoverB
          : null;
      const matchingSeasonAvg = latest ? seasonAvgMap.get(latest.season) ?? null : null;
      const premiumVsAvg =
        latest && matchingSeasonAvg
          ? (latest.totalTurnoverB - matchingSeasonAvg) / matchingSeasonAvg
          : null;

      return {
        ...meta,
        color: fixtureColorMap[meta.group],
        count: editions.length,
        peak,
        latest,
        latestYoY,
        premiumVsAvg,
      };
    });
  }, [marqueeRacedays, seasonAvgMap, fixtureColorMap]);

  const isRecurringIsolated = recurringGroupsSet.has(groupFilter);

  // Chart 0 (Primary): Marquee Raceday Total Turnover Over Seasons
  const trendOption = useMemo<EChartsOption>(() => {
    const activeFixtures = isRecurringIsolated
      ? RECURRING_FIXTURES.filter((f) => f.group === groupFilter)
      : RECURRING_FIXTURES;

    const avgSeriesData = trendSeasons.map((season) => seasonAvgMap.get(season) ?? null);
    const benchmarkColor = tokens.isDark ? '#94A3B8' : '#64748B';

    const fixtureSeries = activeFixtures.map((meta) => {
      const bySeason = fixtureSeasonLookup.get(meta.group);
      const sortedEditions = trendSeasons
        .map((season) => bySeason?.get(season) ?? null)
        .filter((m): m is VerifiedMarqueeRaceday => m !== null);
      const baseVal = sortedEditions[0]?.totalTurnoverB ?? null;
      const color = fixtureColorMap[meta.group];

      const values = trendSeasons.map((season) => {
        const rec = bySeason?.get(season);
        if (!rec) return null;
        if (trendMode === 'raw') {
          return Number(rec.totalTurnoverB.toFixed(3));
        }
        if (!baseVal) return null;
        return Number(((rec.totalTurnoverB / baseVal) * 100).toFixed(1));
      });

      return {
        name: meta.shortLabel,
        type: 'line' as const,
        connectNulls: false,
        smooth: false,
        symbol: 'circle',
        symbolSize: isRecurringIsolated ? 9 : 7,
        lineStyle: {
          width: isRecurringIsolated ? 3.5 : 2.5,
          color,
        },
        itemStyle: {
          color,
          borderWidth: 2,
          borderColor: tokens.isDark ? '#111C1A' : '#FFFFFF',
        },
        emphasis: {
          focus: 'series' as const,
        },
        label: isRecurringIsolated
          ? {
              show: true,
              position: 'top' as const,
              distance: 8,
              fontSize: 10,
              fontWeight: 700,
              color: tokens.textPrimary,
              formatter: (p: unknown) => {
                const v = (p as { value?: number | null }).value;
                if (v === null || v === undefined) return '';
                return trendMode === 'raw' ? `HK$${Number(v).toFixed(2)}B` : `${Number(v).toFixed(1)}`;
              },
            }
          : undefined,
        data: values,
      };
    });

    const allSeries =
      trendMode === 'raw'
        ? [
            ...fixtureSeries,
            {
              name: 'Season Avg Local Meeting',
              type: 'line' as const,
              connectNulls: false,
              smooth: false,
              symbol: 'diamond',
              symbolSize: 5,
              lineStyle: {
                width: 2,
                type: 'dashed' as const,
                color: benchmarkColor,
              },
              itemStyle: {
                color: benchmarkColor,
              },
              data: avgSeriesData,
            },
          ]
        : fixtureSeries;

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        formatter: (params: unknown) => {
          const items = (params as Array<{
            axisValueLabel?: string;
            seriesName?: string;
            value?: number | null;
            color?: string;
            dataIndex?: number;
          }>) ?? [];
          if (!items.length) return '';
          const season = items[0].axisValueLabel ?? '';
          const seasonIdx = items[0].dataIndex ?? 0;
          const prevSeason = seasonIdx > 0 ? trendSeasons[seasonIdx - 1] : null;
          const avgHandle = seasonAvgMap.get(season) ?? null;

          const rows: string[] = [
            `<div style="font-weight:700;margin-bottom:5px;border-bottom:1px solid ${tokens.tooltipBorder};padding-bottom:3px">${season} Season</div>`,
          ];

          for (const it of items) {
            if (it.value === null || it.value === undefined) continue;
            const dot = `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${it.color};margin-right:6px"></span>`;
            if (it.seriesName === 'Season Avg Local Meeting') {
              rows.push(
                `<div style="display:flex;justify-content:space-between;gap:14px;opacity:0.85;margin-top:3px;padding-top:3px;border-top:1px dashed ${tokens.tooltipBorder}">
                  <span>${dot}Season Avg Local Meeting</span>
                  <b>HK$${Number(it.value).toFixed(2)}B</b>
                </div>`,
              );
              continue;
            }

            const meta = RECURRING_FIXTURES.find((f) => f.shortLabel === it.seriesName);
            const rec = meta ? fixtureSeasonLookup.get(meta.group)?.get(season) : undefined;
            const prevRec =
              meta && prevSeason ? fixtureSeasonLookup.get(meta.group)?.get(prevSeason) : undefined;
            const yoy =
              rec && prevRec
                ? ((rec.totalTurnoverB - prevRec.totalTurnoverB) / prevRec.totalTurnoverB) * 100
                : null;
            const yoyText =
              yoy !== null
                ? ` <span style="font-size:11px;color:${yoy >= 0 ? '#10B981' : '#F43F5E'}">(${yoy >= 0 ? '+' : ''}${yoy.toFixed(1)}% YoY)</span>`
                : '';
            const premText =
              trendMode === 'raw' && rec && avgHandle
                ? ` <span style="font-size:10px;opacity:0.75">[${((rec.totalTurnoverB / avgHandle - 1) * 100) >= 0 ? '+' : ''}${((rec.totalTurnoverB / avgHandle - 1) * 100).toFixed(0)}% vs avg]</span>`
                : '';

            const valStr =
              trendMode === 'raw'
                ? `HK$${Number(it.value).toFixed(3)}B`
                : `${Number(it.value).toFixed(1)} (HK$${rec ? rec.totalTurnoverB.toFixed(2) : '--'}B)`;

            rows.push(
              `<div style="display:flex;justify-content:space-between;gap:14px;margin:2px 0">
                <span>${dot}${it.seriesName}</span>
                <span><b>${valStr}</b>${yoyText}${premText}</span>
              </div>`,
            );

            if (isRecurringIsolated && rec) {
              rows.push(
                `<div style="margin-top:4px;font-size:11px;opacity:0.85;max-width:340px;white-space:normal">
                  <div>Date: ${rec.date} · ${rec.venue}</div>
                  ${rec.commingleTurnoverM ? `<div>Commingling: <b>HK$${rec.commingleTurnoverM.toFixed(2)}M</b></div>` : ''}
                  ${rec.attendance ? `<div>Attendance: <b>${rec.attendance.toLocaleString()}+</b></div>` : ''}
                  <div style="margin-top:2px">${rec.notes}</div>
                </div>`,
              );
            }
          }

          return rows.join('');
        },
      },
      legend: {
        top: 0,
        left: 'center',
        itemGap: 14,
        textStyle: { color: tokens.textMuted, fontSize: 11 },
      },
      grid: {
        left: 58,
        right: 28,
        top: 52,
        bottom: 34,
      },
      xAxis: {
        type: 'category',
        data: trendSeasons,
        boundaryGap: true,
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textPrimary, fontSize: 11, fontWeight: 600 },
      },
      yAxis:
        trendMode === 'raw'
          ? {
              type: 'value',
              name: 'Total Turnover (HK$B)',
              min: 1.1,
              max: 2.2,
              interval: 0.2,
              nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
              splitLine: { lineStyle: { color: tokens.splitLine } },
              axisLabel: {
                color: tokens.textMuted,
                fontSize: 10,
                formatter: (v: number) => `HK$${v.toFixed(1)}B`,
              },
            }
          : {
              type: 'value',
              name: 'Index (First Verified Season = 100)',
              min: 70,
              max: 120,
              interval: 10,
              nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
              splitLine: { lineStyle: { color: tokens.splitLine } },
              axisLabel: { color: tokens.textMuted, fontSize: 10, formatter: '{value}' },
            },
      series: allSeries,
    };
  }, [
    isRecurringIsolated,
    groupFilter,
    trendSeasons,
    seasonAvgMap,
    fixtureSeasonLookup,
    fixtureColorMap,
    trendMode,
    tokens,
  ]);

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
          const m = rankingRacedays[idx];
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
        data: rankingRacedays.map((m) => m.eventName),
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
          data: rankingRacedays.map((m) => ({
            value: Number(m.totalTurnoverB.toFixed(3)),
            itemStyle: {
              color:
                m.eventGroup === 'Chinese New Year Raceday'
                  ? tokens.gold
                  : m.eventGroup === 'Sha Tin Season Finale'
                    ? tokens.cyan
                    : m.eventGroup === 'Happy Valley Season Finale'
                      ? tokens.turfLight
                      : m.eventGroup === 'Royal Ascot World Pool'
                        ? tokens.violet
                        : m.eventGroup === 'FWD Champions Day'
                          ? tokens.blue
                          : m.eventGroup === 'Season Opening Raceday'
                            ? tokens.rose
                            : tokens.turf,
              borderRadius: [0, 5, 5, 0],
            },
          })),
        },
      ],
    };
  }, [rankingRacedays, tokens]);

  // Chart 2: Verified Single-Meeting Commingling Records & Share %
  const cmRecordOption = useMemo<EChartsOption>(() => {
    const labels = commingleRecords.map((m) =>
      m.eventName.replace('LONGINES ', '').replace('Year of the Horse ', ''),
    );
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

  const trendModeToggle = (
    <div
      className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-page)] p-0.5 text-[11px] font-semibold"
      role="group"
      aria-label="Marquee trend chart unit mode"
    >
      <button
        type="button"
        onClick={() => setTrendMode('raw')}
        className={`rounded-md px-2 py-0.5 transition ${
          trendMode === 'raw'
            ? 'bg-[#004B3E] text-white dark:bg-emerald-500/30 dark:text-emerald-200'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
        }`}
      >
        Raw Handle (HK$B)
      </button>
      <button
        type="button"
        onClick={() => setTrendMode('indexed')}
        className={`rounded-md px-2 py-0.5 transition ${
          trendMode === 'indexed'
            ? 'bg-[#004B3E] text-white dark:bg-emerald-500/30 dark:text-emerald-200'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
        }`}
      >
        Indexed (Base = 100)
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <KpiCard
          label="Highest Verified Single-Day Handle"
          value={formatBillionsHKD(topTotal?.totalTurnoverB, 3)}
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
          {eventGroups.map((grp) => {
            const count = marqueeRacedays.filter((m) => m.eventGroup === grp).length;
            return (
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
                {grp} ({count})
              </button>
            );
          })}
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

      {/* Compact 6-Fixture Peak & Latest YoY Summary Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
        {fixtureSummaries.map((fx) => {
          const active = groupFilter === fx.group;
          return (
            <button
              key={fx.group}
              type="button"
              onClick={() => setGroupFilter((prev) => (prev === fx.group ? 'ALL' : fx.group))}
              title={active ? 'Click to show all 6 marquee fixtures' : `Click to isolate ${fx.group}`}
              className={`group rounded-xl border p-3 text-left transition ${
                active
                  ? 'border-[#004B3E] bg-[#004B3E]/8 ring-1 ring-[#004B3E]/30 dark:border-emerald-400 dark:bg-emerald-500/12 dark:ring-emerald-400/30'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-card)] hover:border-[#004B3E]/50 dark:hover:border-emerald-400/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: fx.color }}
                  />
                  <span className="truncate text-xs font-bold text-[var(--text-primary)]">
                    {fx.shortLabel}
                  </span>
                </div>
                <span className="shrink-0 rounded-full bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)]">
                  {fx.count} yrs
                </span>
              </div>

              <div className="mt-2 flex items-baseline justify-between gap-1">
                <div>
                  <div className="text-[10px] font-medium text-[var(--text-secondary)] uppercase">
                    Latest ({fx.latest?.season ?? '—'})
                  </div>
                  <div className="font-mono-num text-base font-extrabold text-[var(--text-primary)]">
                    {formatBillionsHKD(fx.latest?.totalTurnoverB)}
                  </div>
                </div>

                {fx.latestYoY !== null && (
                  <span
                    className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      fx.latestYoY >= 0
                        ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {fx.latestYoY >= 0 ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )}
                    {fx.latestYoY >= 0 ? '+' : ''}
                    {(fx.latestYoY * 100).toFixed(1)}%
                  </span>
                )}
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-1 border-t border-[var(--border-subtle)]/60 pt-1.5 text-[10px] text-[var(--text-secondary)]">
                <span className="whitespace-nowrap">
                  Peak <strong className="font-mono-num text-[var(--text-primary)]">{formatBillionsHKD(fx.peak?.totalTurnoverB)}</strong>{' '}
                  ({fx.peak?.season.replace(/^20/, "'") ?? '—'})
                </span>
                {fx.premiumVsAvg !== null && (
                  <span className="whitespace-nowrap font-mono-num font-semibold text-[#004B3E] dark:text-emerald-300">
                    {fx.premiumVsAvg >= 0 ? '+' : ''}
                    {(fx.premiumVsAvg * 100).toFixed(0)}% avg
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Primary Multi-Season Trend Chart */}
      <ChartCard
        title={
          isRecurringIsolated
            ? `${groupFilter} — Multi-Season Turnover Trajectory`
            : 'Marquee Raceday Total Turnover Over Seasons'
        }
        subtitle={
          trendMode === 'raw'
            ? isRecurringIsolated
              ? 'Actual verified single-day handle (HK$B) vs. dashed Season Avg Local Meeting benchmark — unpublished editions left blank'
              : 'Verified single-raceday actuals (2019/20 – 2026/27) vs. Season Avg Local Meeting (~HK$1.39B–1.48B) · Click any fixture card or pill to isolate'
            : 'Indexed to each fixture’s earliest verified season = 100 to compare relative multi-season growth trajectories (unverified years left unplotted)'
        }
        option={trendOption}
        theme={theme}
        height={380}
        zoomMode="x"
        headerControls={trendModeToggle}
        onOpenInfo={() => onOpenInfo('marquee_season_trends')}
        footer={
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)]/60 pt-2.5 text-[11px] text-[var(--text-secondary)]">
            <span>
              <strong>Zero-Interpolation Rule:</strong> Gaps (e.g., BMW Hong Kong Derby 2023/24) remain intentionally broken rather than estimated.
              {!isRecurringIsolated && groupFilter !== 'ALL' && (
                <> Showing all 6 comparable Sha Tin marquee fixtures above because <em>{groupFilter}</em> is tracked separately in the ledger below.</>
              )}
            </span>
            {isRecurringIsolated && (
              <button
                type="button"
                onClick={() => setGroupFilter('ALL')}
                className="font-semibold text-[#004B3E] hover:underline dark:text-emerald-400"
              >
                Reset to All 6 Fixtures
              </button>
            )}
          </div>
        }
      />

      {/* Secondary Benchmark & Commingling Charts */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <ChartCard
          title="Verified Marquee Single-Raceday Total Turnover Benchmarks"
          subtitle={
            groupFilter === 'ALL'
              ? `Top 12 of ${marqueeRacedays.length} verified events by handle (select a fixture pill to view all its editions; full ledger below)`
              : `All ${rankingRacedays.length} verified editions of ${groupFilter} ranked by published total turnover`
          }
          option={rankingOption}
          theme={theme}
          height={420}
          className="xl:col-span-7"
          onOpenInfo={() => onOpenInfo('marquee_handle_ranking')}
        />

        <ChartCard
          title="Verified Single-Meeting Commingling Records & Share %"
          subtitle="Tracks single-day commingling crossing HK$500M and reaching 31.5% of total handle at HKIR 2025"
          option={cmRecordOption}
          theme={theme}
          height={420}
          className="xl:col-span-5"
          onOpenInfo={() => onOpenInfo('marquee_commingle_records')}
        />
      </div>

      {/* Verified Marquee Ledger */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Verified Single-Raceday Actuals Registry ({visibleRacedays.length} Events)
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Every figure published by HKJC or major Hong Kong racing media; undisclosed sub-metrics remain N/A
            </p>
          </div>

          <div className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-page)] p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setTableSort('handle')}
              className={`rounded-md px-2.5 py-1 transition ${
                tableSort === 'handle'
                  ? 'bg-[#004B3E] text-white dark:bg-emerald-500/30 dark:text-emerald-200'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Sort: Highest Handle
            </button>
            <button
              type="button"
              onClick={() => setTableSort('date')}
              className={`rounded-md px-2.5 py-1 transition ${
                tableSort === 'date'
                  ? 'bg-[#004B3E] text-white dark:bg-emerald-500/30 dark:text-emerald-200'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Sort: Latest Date
            </button>
          </div>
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
