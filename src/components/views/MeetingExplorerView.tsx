import { useEffect, useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { ArrowUpDown, ChevronRight, Search, Sparkles } from 'lucide-react';
import {
  ALL_POOL_CODES,
  ALL_TIER_KEYS,
  POOL_SHORT_LABELS,
  TIER_META,
  type ChannelFilter,
  type MeetingRecord,
  type RaceRecord,
} from '../../types/racing';
import type { ThemeMode } from '../../hooks/useTheme';
import {
  formatDeltaPct,
  formatHKD,
  formatHKDShort,
  formatPct,
  getChannelScale,
  getChannelTurnover,
  provenanceLabel,
} from '../../utils/format';
import { EChart, getChartThemeTokens } from '../charts/EChart';
import { ChartInfoButton } from '../charts/ChartInfoModal';
import type { ChartInfoId } from '../../data/chartInfo';

interface MeetingExplorerViewProps {
  meetings: MeetingRecord[];
  racesByMeetingId: Map<string, RaceRecord[]>;
  channel: ChannelFilter;
  theme: ThemeMode;
  selectedMeetingId: string | null;
  onSelectMeetingId: (id: string) => void;
  onOpenInfo: (
    id: ChartInfoId,
    extra?: { meeting?: MeetingRecord | null; race?: RaceRecord | null },
  ) => void;
}

type SortKey = 'date_desc' | 'turnover_desc' | 'commingle_desc' | 'variance_desc';

export function MeetingExplorerView({
  meetings,
  racesByMeetingId,
  channel,
  theme,
  selectedMeetingId,
  onSelectMeetingId,
  onOpenInfo,
}: MeetingExplorerViewProps) {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('date_desc');
  const [selectedRaceNo, setSelectedRaceNo] = useState<number>(1);
  const tokens = getChartThemeTokens(theme);

  // Compute baseline average per (season, venue) to detect meeting anomalies
  const baselineBySeasonVenue = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>();
    for (const m of meetings) {
      const k = `${m.season}__${m.venue}`;
      const cur = map.get(k) || { sum: 0, count: 0 };
      cur.sum += getChannelTurnover(m, channel);
      cur.count += 1;
      map.set(k, cur);
    }
    const out = new Map<string, number>();
    for (const [k, v] of map.entries()) {
      out.set(k, v.sum / Math.max(1, v.count));
    }
    return out;
  }, [meetings, channel]);

  const enrichedMeetings = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = meetings
      .map((m) => {
        const val = getChannelTurnover(m, channel);
        const base = baselineBySeasonVenue.get(`${m.season}__${m.venue}`) || val;
        const variance = (val - base) / Math.max(1, base);
        return { meeting: m, val, variance };
      })
      .filter(({ meeting: m }) => {
        if (!q) return true;
        return (
          m.eventName.toLowerCase().includes(q) ||
          m.date.includes(q) ||
          m.venueName.toLowerCase().includes(q) ||
          m.jurisdiction.toLowerCase().includes(q) ||
          m.season.includes(q)
        );
      });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'turnover_desc':
          return b.val - a.val;
        case 'commingle_desc':
          return b.meeting.commingleShare - a.meeting.commingleShare;
        case 'variance_desc':
          return b.variance - a.variance;
        default:
          return b.meeting.date.localeCompare(a.meeting.date);
      }
    });
    return list;
  }, [meetings, channel, baselineBySeasonVenue, query, sortBy]);

  const activeMeeting = useMemo(() => {
    if (selectedMeetingId) {
      const found = meetings.find((m) => m.id === selectedMeetingId);
      if (found) return found;
    }
    return enrichedMeetings[0]?.meeting ?? null;
  }, [meetings, selectedMeetingId, enrichedMeetings]);

  const activeRaces = useMemo(() => {
    if (!activeMeeting) return [];
    return [...(racesByMeetingId.get(activeMeeting.id) || [])].sort((a, b) => a.raceNo - b.raceNo);
  }, [activeMeeting, racesByMeetingId]);

  useEffect(() => {
    if (activeRaces.length > 0 && !activeRaces.some((r) => r.raceNo === selectedRaceNo)) {
      // Auto-select peak race in the meeting for immediate interest
      const peak = [...activeRaces].sort((a, b) => b.totalTurnover - a.totalTurnover)[0];
      setSelectedRaceNo(peak.raceNo);
    }
  }, [activeRaces, selectedRaceNo]);

  const activeRace = useMemo(
    () => activeRaces.find((r) => r.raceNo === selectedRaceNo) ?? activeRaces[0] ?? null,
    [activeRaces, selectedRaceNo],
  );

  // Level 2 Chart: Race-by-Race Turnover within Selected Meeting
  const raceBarOption = useMemo<EChartsOption>(() => {
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        formatter: (params: unknown) => {
          const idx = (params as { dataIndex: number }[])[0]?.dataIndex ?? 0;
          const r = activeRaces[idx];
          if (!r) return '';
          return `
            <div style="font-weight:700;margin-bottom:3px">Race ${r.raceNo} · ${r.horseClass}</div>
            <div>${r.surface} · ${r.distance}m · ${r.fieldSize} runners${r.isWorldPool ? ' · <b>World Pool</b>' : ''}</div>
            <div>Total: <b>${formatHKD(r.totalTurnover)}</b></div>
            <div>Local HK: ${formatHKD(r.localHkTurnover)} | CM: ${formatHKD(r.commingleTurnover)}</div>
          `;
        },
      },
      grid: { left: 50, right: 16, top: 20, bottom: 26 },
      xAxis: {
        type: 'category',
        data: activeRaces.map((r) => `R${r.raceNo}`),
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: tokens.splitLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 10, formatter: '{value}M' },
      },
      series: [
        {
          name: 'Race Turnover',
          type: 'bar',
          barMaxWidth: 28,
          data: activeRaces.map((r) => ({
            value: Number((getChannelTurnover(r, channel) / 1e6).toFixed(1)),
            itemStyle: {
              color:
                r.raceNo === activeRace?.raceNo
                  ? tokens.gold
                  : r.horseClass.includes('Group 1') || r.horseClass.includes('G1')
                    ? tokens.violet
                    : tokens.turf,
              borderRadius: [5, 5, 0, 0],
            },
          })),
        },
      ],
    };
  }, [activeRaces, activeRace, channel, tokens]);

  // Level 3 Chart: 14-Pool Breakdown for Selected Race (or Meeting if custom import has no race rows)
  const poolDrillOption = useMemo<EChartsOption>(() => {
    const sourcePools = activeRace ? activeRace.pools : activeMeeting?.pools;
    const scale = activeRace
      ? getChannelScale(activeRace, channel)
      : activeMeeting
        ? getChannelScale(activeMeeting, channel)
        : 1;

    if (!sourcePools) return {};

    const sortedPools = [...ALL_POOL_CODES]
      .map((code) => {
        const tier = ALL_TIER_KEYS.find((t) => TIER_META[t].pools.includes(code))!;
        return {
          code,
          label: POOL_SHORT_LABELS[code],
          valM: Number(((sourcePools[code] * scale) / 1e6).toFixed(2)),
          color: tokens.isDark ? TIER_META[tier].darkColor : TIER_META[tier].color,
        };
      })
      .sort((a, b) => b.valM - a.valM);

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        valueFormatter: (v) => `HK$${Number(v).toFixed(2)}M`,
      },
      grid: { left: 66, right: 20, top: 12, bottom: 24 },
      yAxis: {
        type: 'category',
        inverse: true,
        data: sortedPools.map((p) => p.label),
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 10 },
      },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: tokens.splitLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 10, formatter: '{value}M' },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 14,
          data: sortedPools.map((p) => ({
            value: p.valM,
            itemStyle: { color: p.color, borderRadius: [0, 4, 4, 0] },
          })),
        },
      ],
    };
  }, [activeRace, activeMeeting, channel, tokens]);

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Left Column: Searchable Racemeeting Ledger */}
      <div className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs xl:col-span-6">
        <div className="border-b border-[var(--border-subtle)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Racemeeting Ledger ({enrichedMeetings.length})
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Select any meeting to drill down into Races &amp; 14 Betting Pools
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search event, date, Sha Tin, Ascot..."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-page)] py-1.5 pr-3 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[#004B3E] focus:outline-none dark:focus:border-emerald-400"
              />
            </div>

            <div className="flex items-center gap-1">
              <ArrowUpDown className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              <select
                aria-label="Sort meetings"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-page)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none"
              >
                <option value="date_desc">Latest Date</option>
                <option value="turnover_desc">Highest Turnover</option>
                <option value="commingle_desc">Highest CM Share</option>
                <option value="variance_desc">Peak vs Baseline</option>
              </select>
            </div>
          </div>
        </div>

        <div className="max-h-[680px] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 z-10 bg-[var(--surface-subtle)] text-[10px] font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
              <tr>
                <th className="px-3.5 py-2.5">Meeting / Date</th>
                <th className="px-2 py-2.5 text-right">Handle</th>
                <th className="px-2 py-2.5 text-right">vs Base</th>
                <th className="px-2 py-2.5 text-right">CM %</th>
                <th className="w-6 py-2.5 pr-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]/60">
              {enrichedMeetings.slice(0, 140).map(({ meeting: m, val, variance }) => {
                const isSelected = activeMeeting?.id === m.id;
                return (
                  <tr
                    key={m.id}
                    onClick={() => onSelectMeetingId(m.id)}
                    className={`cursor-pointer transition ${
                      isSelected
                        ? 'bg-[#004B3E]/10 dark:bg-emerald-500/15'
                        : 'hover:bg-[var(--surface-subtle)]/50'
                    }`}
                  >
                    <td className="px-3.5 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-[var(--text-primary)] line-clamp-1">
                          {m.eventName}
                        </span>
                        {m.isMarquee && (
                          <Sparkles className="h-3 w-3 shrink-0 text-[#C8A24A]" />
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--text-secondary)]">
                        <span className="font-mono-num">{m.date}</span>
                        <span>·</span>
                        <span>{m.venue}</span>
                        <span>·</span>
                        <span>{m.raceCount}R</span>
                        {m.isWorldPool && (
                          <span className="rounded bg-violet-500/15 px-1 text-[9px] font-bold text-violet-700 dark:text-violet-300">
                            WP
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right font-bold text-[var(--text-primary)]">
                      {formatHKDShort(val)}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right">
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                          variance >= 0.12
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : variance <= -0.12
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {formatDeltaPct(variance, 0)}
                      </span>
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right text-[var(--text-secondary)]">
                      {formatPct(m.commingleShare)}
                    </td>
                    <td className="py-2.5 pr-2 text-[var(--text-secondary)]">
                      <ChevronRight className={`h-4 w-4 ${isSelected ? 'text-[#004B3E] dark:text-emerald-300' : 'opacity-40'}`} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Column: 3-Level Drill-Down (Meeting -> Race -> 14 Pools) */}
      <div className="space-y-4 xl:col-span-6">
        {activeMeeting ? (
          <>
            {/* Level 1: Meeting Header */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#004B3E] px-2 py-0.5 text-[10px] font-bold text-white dark:bg-emerald-500/30 dark:text-emerald-200">
                      {activeMeeting.season}
                    </span>
                    <span className="font-mono-num text-xs text-[var(--text-secondary)]">
                      {activeMeeting.date} · {activeMeeting.venueName} ({activeMeeting.slot})
                    </span>
                  </div>
                  <h3 className="font-display mt-1.5 text-base font-bold text-[var(--text-primary)]">
                    {activeMeeting.eventName}
                  </h3>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                    provenanceLabel(activeMeeting.provenance).badgeClass
                  }`}
                >
                  {provenanceLabel(activeMeeting.provenance).text}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-[var(--surface-page)] p-3">
                <div>
                  <div className="text-[10px] font-semibold text-[var(--text-secondary)] uppercase">
                    Total Handle
                  </div>
                  <div className="font-mono-num mt-0.5 text-base font-bold text-[var(--text-primary)]">
                    {formatHKD(activeMeeting.totalTurnover)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-[var(--text-secondary)] uppercase">
                    HK Local
                  </div>
                  <div className="font-mono-num mt-0.5 text-base font-bold text-[#004B3E] dark:text-emerald-300">
                    {formatHKD(activeMeeting.localHkTurnover)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-[var(--text-secondary)] uppercase">
                    Commingling ({formatPct(activeMeeting.commingleShare)})
                  </div>
                  <div className="font-mono-num mt-0.5 text-base font-bold text-amber-700 dark:text-amber-300">
                    {formatHKD(activeMeeting.commingleTurnover)}
                  </div>
                </div>
              </div>
            </div>

            {/* Level 2: Race-by-Race Profile */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-display text-sm font-bold text-[var(--text-primary)]">
                    Level 2 · Race-by-Race Turnover Profile
                  </h4>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Click any race bar or pill below to inspect its 14-pool wagering mix (Gold = selected; Purple = G1)
                  </p>
                </div>
                <ChartInfoButton
                  chartTitle="Level 2 Race-by-Race Turnover Profile"
                  onClick={() =>
                    onOpenInfo('explorer_race_profile', {
                      meeting: activeMeeting,
                      race: activeRace,
                    })
                  }
                />
              </div>

              {activeRaces.length > 0 ? (
                <>
                  <EChart
                    option={raceBarOption}
                    theme={theme}
                    height={210}
                    onChartClick={(params) => {
                      const idx = Number(params.dataIndex ?? -1);
                      if (idx >= 0 && activeRaces[idx]) {
                        setSelectedRaceNo(activeRaces[idx].raceNo);
                      }
                    }}
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {activeRaces.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setSelectedRaceNo(r.raceNo)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                          r.raceNo === activeRace?.raceNo
                            ? 'bg-[#C8A24A] text-slate-950 shadow-xs'
                            : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        R{r.raceNo} · {r.horseClass.replace('Simulcast ', 'Sim ')}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="rounded-xl bg-[var(--surface-page)] p-4 text-xs text-[var(--text-secondary)]">
                  Race-level rows are not included for this custom uploaded meeting; Level 3 below displays its meeting-level 14-pool breakdown.
                </div>
              )}
            </div>

            {/* Level 3: Individual Race 14-Pool Breakdown */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-display text-sm font-bold text-[var(--text-primary)]">
                    {activeRace
                      ? `Level 3 · Race ${activeRace.raceNo} (${activeRace.horseClass}) — 14-Pool Breakdown`
                      : 'Level 3 · Meeting 14-Pool Breakdown'}
                  </h4>
                  {activeRace && (
                    <p className="text-xs text-[var(--text-secondary)]">
                      {activeRace.surface} · {activeRace.distance}m · {activeRace.fieldSize} runners ·
                      Handle {formatHKD(activeRace.totalTurnover)} (CM{' '}
                      {formatPct(activeRace.commingleTurnover / Math.max(1, activeRace.totalTurnover))})
                    </p>
                  )}
                </div>
                <ChartInfoButton
                  chartTitle="Level 3 Race 14-Pool Breakdown"
                  onClick={() =>
                    onOpenInfo('explorer_pool_breakdown', {
                      meeting: activeMeeting,
                      race: activeRace,
                    })
                  }
                />
              </div>
              <EChart option={poolDrillOption} theme={theme} height={310} />
            </div>
          </>
        ) : (
          <div className="flex h-64 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] text-sm text-[var(--text-secondary)]">
            No meetings match the active filters.
          </div>
        )}
      </div>
    </div>
  );
}
