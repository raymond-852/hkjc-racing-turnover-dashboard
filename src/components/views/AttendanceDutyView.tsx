import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { ExternalLink, Landmark, Plane, Scale, Users } from 'lucide-react';
import type {
  BettingDutyStructure,
  EventCategory,
  HistoricalEvent,
  HistoricalRegime,
  VerifiedSeasonRecord,
} from '../../types/realData';
import type { ChartInfoId } from '../../data/chartInfo';
import type { ThemeMode } from '../../hooks/useTheme';
import { formatCount, formatDeltaPct } from '../../utils/format';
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

interface AttendanceDutyViewProps {
  seasons: VerifiedSeasonRecord[];
  allSeasons: VerifiedSeasonRecord[];
  dutyStructure: BettingDutyStructure;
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

export function AttendanceDutyView({
  seasons,
  allSeasons,
  dutyStructure,
  events,
  regimes,
  showEvents,
  enabledCategories,
  onToggleCategory,
  highlightedEventId,
  onSelectEvent,
  theme,
  onOpenInfo,
}: AttendanceDutyViewProps) {
  const tokens = getChartThemeTokens(theme);

  const visibleSeasonLabels = useMemo(() => seasons.map((s) => s.season), [seasons]);

  const tabEventsAllCats = useMemo(
    () => filterTabEvents(events, 'attendance_duty', visibleSeasonLabels, ALL_EVENT_CATEGORIES),
    [events, visibleSeasonLabels],
  );

  const activeEvents = useMemo(
    () =>
      showEvents
        ? filterTabEvents(events, 'attendance_duty', visibleSeasonLabels, enabledCategories)
        : [],
    [events, showEvents, visibleSeasonLabels, enabledCategories],
  );

  const countsByCategory = useMemo(() => {
    const out: Record<EventCategory, number> = { policy: 0, shock: 0, weather: 0, product: 0 };
    for (const e of tabEventsAllCats) out[e.category]++;
    return out;
  }, [tabEventsAllCats]);

  const kpis = useMemo(() => {
    const withAtt = seasons.filter((s) => s.attendance !== null && s.localHkTurnoverB !== null);
    const firstAtt = withAtt[0];
    const latestAtt = withAtt[withAtt.length - 1];
    const attGrowth =
      firstAtt && latestAtt && firstAtt.season !== latestAtt.season
        ? (latestAtt.attendance! - firstAtt.attendance!) / firstAtt.attendance!
        : null;

    const spendFirstK = firstAtt ? (firstAtt.localHkTurnoverB! * 1e9) / firstAtt.attendance! / 1e3 : null;
    const spendLatestK = latestAtt ? (latestAtt.localHkTurnoverB! * 1e9) / latestAtt.attendance! / 1e3 : null;
    const spendDrop =
      spendFirstK !== null && spendLatestK !== null ? (spendLatestK - spendFirstK) / spendFirstK : null;

    const latestTourists = [...allSeasons].reverse().find((s) => s.touristAttendance !== null);

    const withDuty = allSeasons.filter((s) => s.irdBettingDutyM !== null);
    const peakDuty = [...withDuty].sort((a, b) => (b.irdBettingDutyM ?? 0) - (a.irdBettingDutyM ?? 0))[0];
    const latestDuty = withDuty[withDuty.length - 1];
    const dutyVsPeak =
      peakDuty && latestDuty
        ? (latestDuty.irdBettingDutyM! - peakDuty.irdBettingDutyM!) / peakDuty.irdBettingDutyM!
        : null;

    return {
      firstAtt,
      latestAtt,
      attGrowth,
      spendFirstK,
      spendLatestK,
      spendDrop,
      latestTourists,
      peakDuty,
      latestDuty,
      dutyVsPeak,
    };
  }, [seasons, allSeasons]);

  // Chart 1: Attendance vs Domestic Handle per Attendee
  const attendanceOption = useMemo<EChartsOption>(() => {
    const valid = seasons.filter((s) => s.attendance !== null && s.localHkTurnoverB !== null);
    const labels = valid.map((s) => s.season);
    const attM = valid.map((s) => Number((s.attendance! / 1_000_000).toFixed(3)));
    const handlePerHeadK = valid.map((s) =>
      Number(((s.localHkTurnoverB! * 1e9) / s.attendance! / 1e3).toFixed(1)),
    );
    const attMarkLine = buildEventMarkLine(activeEvents, labels, theme, highlightedEventId);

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
          name: 'Attendance (M)',
          nameGap: showEvents ? 28 : 15,
          min: 0.8,
          max: 2.0,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { lineStyle: { color: tokens.splitLine } },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}M' },
        },
        {
          type: 'value',
          name: 'Local HK / Head',
          nameGap: showEvents ? 28 : 15,
          min: 40,
          max: 95,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '${value}K' },
        },
      ],
      series: [
        {
          name: 'Racecourse Attendance (M)',
          type: 'bar',
          barMaxWidth: 42,
          itemStyle: { color: tokens.turf, borderRadius: [5, 5, 0, 0] },
          data: attM,
          markLine: attMarkLine,
        },
        {
          name: 'Local HK Handle / Attendee (HK$K)',
          type: 'line',
          yAxisIndex: 1,
          smooth: 0.25,
          symbolSize: 8,
          itemStyle: { color: tokens.gold },
          lineStyle: { width: 3 },
          data: handlePerHeadK,
        },
      ],
    };
  }, [seasons, tokens, showEvents, activeEvents, theme, highlightedEventId]);

  // Chart 2: HK IRD Betting Duty vs Effective Duty / Total Turnover Ratio
  const dutyOption = useMemo<EChartsOption>(() => {
    const valid = seasons.filter((s) => s.irdBettingDutyM !== null);
    const labels = valid.map((s) => s.season);
    const dutyB = valid.map((s) => Number((s.irdBettingDutyM! / 1000).toFixed(2)));
    const dutyRatioPct = valid.map((s) =>
      Number((((s.irdBettingDutyM! / 1000) / s.totalTurnoverB) * 100).toFixed(2)),
    );
    const dutyMarkLine = buildEventMarkLine(activeEvents, labels, theme, highlightedEventId);
    const dutyMarkArea = showEvents
      ? buildRegimeMarkArea(regimes, 'attendance_duty', labels, enabledCategories, theme)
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
          min: 11,
          max: 15,
          interval: 1,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { lineStyle: { color: tokens.splitLine } },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}B' },
        },
        {
          type: 'value',
          name: 'Duty / Handle (%)',
          nameGap: showEvents ? 28 : 15,
          min: 8.5,
          max: 11,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}%' },
        },
      ],
      series: [
        {
          name: 'IRD Horse Race Duty (HK$B)',
          type: 'bar',
          barMaxWidth: 38,
          itemStyle: { color: tokens.blue, borderRadius: [5, 5, 0, 0] },
          data: dutyB,
          markLine: dutyMarkLine,
          markArea: dutyMarkArea,
        },
        {
          name: 'Effective Duty / Total Handle (%)',
          type: 'line',
          yAxisIndex: 1,
          smooth: 0.25,
          symbolSize: 8,
          itemStyle: { color: tokens.rose },
          lineStyle: { width: 3 },
          data: dutyRatioPct,
        },
      ],
    };
  }, [seasons, tokens, showEvents, activeEvents, regimes, enabledCategories, theme, highlightedEventId]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label={`${kpis.latestAtt?.season ?? ''} Total Attendance`}
          value={formatCount(kpis.latestAtt?.attendance)}
          delta={formatDeltaPct(kpis.attGrowth)}
          deltaPositive={true}
          sublabel={`Avg ~20.7K per meeting (up from ${formatCount(kpis.firstAtt?.attendance)} in ${kpis.firstAtt?.season ?? ''})`}
          accent="turf"
          icon={<Users className="h-4 w-4" />}
        />
        <KpiCard
          label="Record Tourist Attendance"
          value={formatCount(kpis.latestTourists?.touristAttendance)}
          sublabel={`${kpis.latestTourists?.season ?? ''} Mainland & overseas visitors (doubled YoY)`}
          accent="gold"
          icon={<Plane className="h-4 w-4" />}
        />
        <KpiCard
          label="Local HK Handle / Attendee"
          value={kpis.spendLatestK !== null ? `HK$${kpis.spendLatestK.toFixed(1)}K` : 'N/A'}
          delta={formatDeltaPct(kpis.spendDrop)}
          deltaPositive={false}
          sublabel={`Down from HK$${kpis.spendFirstK?.toFixed(1) ?? 'N/A'}K (${kpis.firstAtt?.season ?? ''})`}
          accent="gold"
          icon={<Scale className="h-4 w-4" />}
        />
        <KpiCard
          label={`HK IRD Duty (${kpis.latestDuty?.season ?? ''})`}
          value={
            kpis.latestDuty?.irdBettingDutyM != null
              ? `HK$${(kpis.latestDuty.irdBettingDutyM / 1000).toFixed(2)}B`
              : 'N/A'
          }
          delta={formatDeltaPct(kpis.dutyVsPeak)}
          deltaPositive={false}
          sublabel={`vs. ${kpis.peakDuty?.season ?? ''} peak (HK$${((kpis.peakDuty?.irdBettingDutyM ?? 0) / 1000).toFixed(2)}B)`}
          accent="blue"
          icon={<Landmark className="h-4 w-4" />}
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
          title="On-Course Crowd Rebound vs. Domestic Handle per Attendee"
          subtitle="Official HKJC attendance (ST + HV) surged +49.4% while domestic handle per visit declined"
          option={attendanceOption}
          theme={theme}
          height={340}
          onOpenInfo={() => onOpenInfo('attendance_crowd_vs_spend')}
        />

        <ChartCard
          title="Fiscal Decoupling: HK IRD Betting Duty vs. Effective Duty Ratio"
          subtitle="IRD horse race duty declined as 0%-dutiable inbound commingling grew faster than domestic bets"
          option={dutyOption}
          theme={theme}
          height={340}
          zoomMode="x"
          onOpenInfo={() => onOpenInfo('attendance_duty_divergence')}
        />
      </div>

      {/* Statutory Betting Duty Mechanics + IRD Audit Table */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5 xl:col-span-5">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Statutory HK Betting Duty Mechanics (HK IRD)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Explains why global commingling growth decouples HKJC handle from HK betting duty
              </p>
            </div>
            <ChartInfoButton
              chartTitle="Statutory HK Horse Racing Betting Duty Structure"
              onClick={() => onOpenInfo('attendance_duty_brackets')}
            />
          </div>

          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {dutyStructure.basis}
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-blue-500/25 bg-blue-500/8 p-3">
              <div className="text-[10px] font-bold text-blue-800 uppercase dark:text-blue-300">
                Local Bets on Simulcasts
              </div>
              <div className="font-mono-num mt-1 text-lg font-bold text-[var(--text-primary)]">
                {dutyStructure.localOnSimulcastRatePct.toFixed(1)}%
              </div>
              <div className="text-[10px] text-[var(--text-secondary)]">Flat on Net Stake Receipts</div>
            </div>
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
              <div className="text-[10px] font-bold text-emerald-800 uppercase dark:text-emerald-300">
                Non-Local Commingling
              </div>
              <div className="font-mono-num mt-1 text-lg font-bold text-emerald-700 dark:text-emerald-300">
                {dutyStructure.nonLocalComminglingRatePct.toFixed(1)}%
              </div>
              <div className="text-[10px] text-[var(--text-secondary)]">Not chargeable to HK duty</div>
            </div>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[10px] font-semibold text-[var(--text-secondary)] uppercase">
                  <th className="py-1.5">Local Bets on Local Races (Net Stake Tier)</th>
                  <th className="py-1.5 text-right">Statutory Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]/50">
                {dutyStructure.localOnLocalBrackets.map((b) => (
                  <tr key={b.tier}>
                    <td className="py-1.5 text-[var(--text-primary)]">{b.tier}</td>
                    <td className="font-mono-num py-1.5 text-right font-semibold text-[var(--text-primary)]">
                      {b.ratePct.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5 xl:col-span-7">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Verified HK IRD Annual Report Audit Trail
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Official HKSAR fiscal-year horse race betting duty collections vs. HKJC season totals
              </p>
            </div>
            <a
              href={dutyStructure.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#004B3E] hover:underline dark:text-emerald-400"
            >
              <span>ird.gov.hk</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] uppercase">
                  <th className="py-2 pr-3">Fiscal / Season</th>
                  <th className="px-2 py-2 text-right">IRD Betting Duty</th>
                  <th className="px-2 py-2 text-right">Duty / Handle</th>
                  <th className="py-2 pl-3">Official Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]/60">
                {allSeasons.map((s) => (
                  <tr key={s.season} className="hover:bg-[var(--surface-subtle)]/40">
                    <td className="py-2.5 pr-3 font-semibold text-[var(--text-primary)]">{s.season}</td>
                    <td className="font-mono-num px-2 py-2.5 text-right font-bold text-[var(--text-primary)]">
                      {s.irdBettingDutyM !== null ? `HK$${s.irdBettingDutyM.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 })}M` : 'N/A'}
                    </td>
                    <td className="font-mono-num px-2 py-2.5 text-right font-semibold text-blue-700 dark:text-blue-300">
                      {s.irdBettingDutyM !== null
                        ? `${(((s.irdBettingDutyM / 1000) / s.totalTurnoverB) * 100).toFixed(2)}%`
                        : 'N/A'}
                    </td>
                    <td className="py-2.5 pl-3 text-[11px] text-[var(--text-secondary)]">
                      {s.irdNote}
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
