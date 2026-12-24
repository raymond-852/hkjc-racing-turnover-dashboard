import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { Globe, Landmark, Radio, Trophy } from 'lucide-react';
import type { MeetingRecord, SeasonSummary } from '../../types/racing';
import type { ThemeMode } from '../../hooks/useTheme';
import { formatHKD, formatHKDShort, formatPct } from '../../utils/format';
import { EChart, getChartThemeTokens } from '../charts/EChart';
import { KpiCard } from '../charts/KpiCard';
import { ChartInfoButton } from '../charts/ChartInfoModal';
import type { ChartInfoId } from '../../data/chartInfo';

interface CommingleSimulcastViewProps {
  meetings: MeetingRecord[];
  seasonsSummary: SeasonSummary[];
  theme: ThemeMode;
  onSelectMeeting: (meeting: MeetingRecord) => void;
  onOpenInfo: (id: ChartInfoId) => void;
}

export function CommingleSimulcastView({
  meetings,
  seasonsSummary,
  theme,
  onSelectMeeting,
  onOpenInfo,
}: CommingleSimulcastViewProps) {
  const tokens = getChartThemeTokens(theme);

  const stats = useMemo(() => {
    const localM = meetings.filter((m) => m.meetingType === 'Local');
    const simM = meetings.filter((m) => m.meetingType === 'Simulcast');
    const wpM = meetings.filter((m) => m.isWorldPool);

    const localTot = localM.reduce((a, m) => a + m.totalTurnover, 0);
    const localCm = localM.reduce((a, m) => a + m.commingleTurnover, 0);
    const simTot = simM.reduce((a, m) => a + m.totalTurnover, 0);
    const simWp = simM.reduce((a, m) => a + m.commingleTurnover, 0);
    const totalCmAll = localCm + simWp;

    // Jurisdiction breakdown for overseas simulcasts
    const jurMap = new Map<string, { hk: number; wp: number; days: number; races: number }>();
    for (const m of simM) {
      const cur = jurMap.get(m.jurisdiction) || { hk: 0, wp: 0, days: 0, races: 0 };
      cur.hk += m.localHkTurnover;
      cur.wp += m.commingleTurnover;
      cur.days += 1;
      cur.races += m.raceCount;
      jurMap.set(m.jurisdiction, cur);
    }
    const jurisdictions = Array.from(jurMap.entries())
      .map(([name, v]) => ({
        name,
        total: v.hk + v.wp,
        hk: v.hk,
        wp: v.wp,
        days: v.days,
        races: v.races,
        wpShare: v.wp / Math.max(1, v.hk + v.wp),
      }))
      .sort((a, b) => b.total - a.total);

    // Top Commingling / World Pool Marquee meetings
    const leaderboard = [...meetings]
      .filter((m) => m.isWorldPool || m.isMarquee)
      .sort((a, b) => b.commingleTurnover - a.commingleTurnover)
      .slice(0, 10);

    return {
      totalCmAll,
      localCmShare: localCm / Math.max(1, localTot),
      simTot,
      simCount: simM.length,
      simRaces: simM.reduce((a, m) => a + m.raceCount, 0),
      wpCount: wpM.length,
      jurisdictions,
      leaderboard,
    };
  }, [meetings]);

  // Chart 1: Structural Divergence — Local HK vs Inbound Commingling & Simulcast across Seasons
  const divergenceOption = useMemo<EChartsOption>(() => {
    const completed = seasonsSummary;
    const labels = completed.map((s) => (s.status === 'ytd' ? `${s.season} (YTD)` : s.season));
    const toB = (v: number) => Number((v / 1e9).toFixed(2));
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
      },
      legend: { top: 0, textStyle: { color: tokens.textMuted, fontSize: 11 } },
      grid: { left: 54, right: 54, top: 68, bottom: 28 },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11 },
      },
      yAxis: [
        {
          type: 'value',
          name: 'Turnover (HK$B)',
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { lineStyle: { color: tokens.splitLine } },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}B' },
        },
        {
          type: 'value',
          name: 'Local CM Share',
          min: 18,
          max: 34,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}%' },
        },
      ],
      series: [
        {
          name: 'Local HK',
          type: 'bar',
          itemStyle: { color: tokens.turf, borderRadius: [4, 4, 0, 0] },
          data: completed.map((s) => toB(s.localHkTurnover)),
        },
        {
          name: 'Inbound CM',
          type: 'bar',
          itemStyle: { color: tokens.gold, borderRadius: [4, 4, 0, 0] },
          data: completed.map((s) => toB(s.localCommingleTurnover)),
        },
        {
          name: 'Simulcast + WP',
          type: 'bar',
          itemStyle: { color: tokens.blue, borderRadius: [4, 4, 0, 0] },
          data: completed.map((s) => toB(s.simulcastHkTurnover + s.simulcastWorldPoolTurnover)),
        },
        {
          name: 'Local CM %',
          type: 'line',
          yAxisIndex: 1,
          smooth: 0.25,
          symbolSize: 8,
          itemStyle: { color: tokens.rose },
          lineStyle: { width: 3 },
          data: completed.map((s) => Number((s.localCommingleShare * 100).toFixed(1))),
        },
      ],
    };
  }, [seasonsSummary, tokens]);

  // Chart 2: Simulcast & World Pool Race Expansion
  const expansionOption = useMemo<EChartsOption>(() => {
    const labels = seasonsSummary.map((s) => (s.status === 'ytd' ? `${s.season} (YTD)` : s.season));
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
      },
      legend: { top: 0, textStyle: { color: tokens.textMuted, fontSize: 11 } },
      grid: { left: 52, right: 54, top: 66, bottom: 28 },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11 },
      },
      yAxis: [
        {
          type: 'value',
          name: 'Race Count',
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { lineStyle: { color: tokens.splitLine } },
          axisLabel: { color: tokens.textMuted, fontSize: 11 },
        },
        {
          type: 'value',
          name: 'Avg / Sim Race (M)',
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
          data: seasonsSummary.map((s) => s.simulcastRaces),
        },
        {
          name: 'World Pool Races',
          type: 'bar',
          barMaxWidth: 32,
          itemStyle: { color: tokens.violet, borderRadius: [4, 4, 0, 0] },
          data: seasonsSummary.map((s) => s.worldPoolRaces),
        },
        {
          name: 'Avg Handle / Sim Race (HK$M)',
          type: 'line',
          yAxisIndex: 1,
          smooth: 0.25,
          symbolSize: 8,
          itemStyle: { color: tokens.gold },
          lineStyle: { width: 3 },
          data: seasonsSummary.map((s) =>
            Number(
              (
                (s.simulcastHkTurnover + s.simulcastWorldPoolTurnover) /
                Math.max(1, s.simulcastRaces) /
                1e6
              ).toFixed(1),
            ),
          ),
        },
      ],
    };
  }, [seasonsSummary, tokens]);

  // Chart 3: Simulcast Jurisdiction Breakdown
  const jurisdictionOption = useMemo<EChartsOption>(() => {
    const rows = stats.jurisdictions;
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        valueFormatter: (v) => `HK$${Number(v).toFixed(2)}B`,
      },
      legend: { top: 0, textStyle: { color: tokens.textMuted, fontSize: 11 } },
      grid: { left: 116, right: 24, top: 38, bottom: 26 },
      yAxis: {
        type: 'category',
        inverse: true,
        data: rows.map((r) => r.name),
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11 },
      },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: tokens.splitLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}B' },
      },
      series: [
        {
          name: 'HK Outbound Simulcast',
          type: 'bar',
          stack: 'jur',
          barMaxWidth: 20,
          itemStyle: { color: tokens.blue },
          data: rows.map((r) => Number((r.hk / 1e9).toFixed(2))),
        },
        {
          name: 'World Pool Commingling',
          type: 'bar',
          stack: 'jur',
          barMaxWidth: 20,
          itemStyle: { color: tokens.gold, borderRadius: [0, 4, 4, 0] },
          data: rows.map((r) => Number((r.wp / 1e9).toFixed(2))),
        },
      ],
    };
  }, [stats.jurisdictions, tokens]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Commingling & WP"
          value={formatHKD(stats.totalCmAll)}
          sublabel="Combined inbound local CM + World Pool handle"
          accent="gold"
          icon={<Globe className="h-4 w-4" />}
        />
        <KpiCard
          label="Local Racing CM Share"
          value={formatPct(stats.localCmShare)}
          sublabel="Expanded steadily from 23.7% (23/24) to 28.5% YTD"
          accent="turf"
          icon={<Landmark className="h-4 w-4" />}
        />
        <KpiCard
          label="Simulcast Product Handle"
          value={formatHKD(stats.simTot)}
          sublabel={`${stats.simCount} overseas fixtures · ${stats.simRaces} simulcast races`}
          accent="blue"
          icon={<Radio className="h-4 w-4" />}
        />
        <KpiCard
          label="World Pool Fixtures"
          value={`${stats.wpCount}`}
          sublabel="Marquee global G1 & HK flagship World Pool days"
          accent="violet"
          icon={<Trophy className="h-4 w-4" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Structural Divergence: Local HK vs. Commingling &amp; Simulcast
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Official HKJC macro trend showing flat domestic handle offset by surging global commingling &amp; simulcasts
              </p>
            </div>
            <ChartInfoButton
              chartTitle="Structural Divergence: Local HK vs. Commingling & Simulcast"
              onClick={() => onOpenInfo('commingle_divergence')}
            />
          </div>
          <EChart option={divergenceOption} theme={theme} height={330} />
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Simulcast &amp; World Pool Calendar Expansion vs. Unit Handle
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Tracks race-count scaling (368 → 492 simulcast races) alongside average handle per simulcast race
              </p>
            </div>
            <ChartInfoButton
              chartTitle="Simulcast & World Pool Calendar Expansion"
              onClick={() => onOpenInfo('commingle_expansion')}
            />
          </div>
          <EChart option={expansionOption} theme={theme} height={330} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5 xl:col-span-5">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Simulcast Turnover by Host Jurisdiction
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Overseas simulcast volume split between HK outbound bets and World Pool commingling
              </p>
            </div>
            <ChartInfoButton
              chartTitle="Simulcast Turnover by Host Jurisdiction"
              onClick={() => onOpenInfo('commingle_jurisdictions')}
            />
          </div>
          {stats.jurisdictions.length > 0 ? (
            <EChart option={jurisdictionOption} theme={theme} height={320} />
          ) : (
            <div className="flex h-64 items-center justify-center text-xs text-[var(--text-secondary)]">
              Select “All Venues” or “Overseas Simulcast” in the top filter bar to view host jurisdictions.
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5 xl:col-span-7">
          <div className="mb-3">
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Top Commingling &amp; World Pool Flagship Fixtures
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Ranked by commingling turnover — click any fixture to inspect its race-by-race breakdown
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] uppercase">
                  <th className="py-2 pr-2">Fixture</th>
                  <th className="px-2 py-2">Date</th>
                  <th className="px-2 py-2">Origin</th>
                  <th className="px-2 py-2 text-right">Commingling</th>
                  <th className="px-2 py-2 text-right">Total</th>
                  <th className="py-2 pl-2 text-right">CM Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]/60">
                {stats.leaderboard.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => onSelectMeeting(m)}
                    className="cursor-pointer transition hover:bg-[var(--surface-subtle)]/60"
                  >
                    <td className="py-2 pr-2 font-semibold text-[var(--text-primary)]">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate max-w-[230px]">{m.eventName}</span>
                        {m.isWorldPool && (
                          <span className="shrink-0 rounded bg-violet-500/15 px-1.5 py-0.5 text-[9px] font-bold text-violet-700 dark:text-violet-300">
                            WP
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="font-mono-num px-2 py-2 text-[var(--text-secondary)]">{m.date}</td>
                    <td className="px-2 py-2 text-[var(--text-secondary)]">{m.jurisdiction}</td>
                    <td className="font-mono-num px-2 py-2 text-right font-bold text-amber-700 dark:text-amber-300">
                      {formatHKDShort(m.commingleTurnover)}
                    </td>
                    <td className="font-mono-num px-2 py-2 text-right text-[var(--text-primary)]">
                      {formatHKDShort(m.totalTurnover)}
                    </td>
                    <td className="font-mono-num py-2 pl-2 text-right font-semibold text-[#004B3E] dark:text-emerald-300">
                      {formatPct(m.commingleShare)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
