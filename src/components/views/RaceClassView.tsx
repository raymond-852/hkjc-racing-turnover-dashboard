import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { Award, Compass, Gauge, Users } from 'lucide-react';
import type { ChannelFilter, RaceRecord } from '../../types/racing';
import type { ThemeMode } from '../../hooks/useTheme';
import {
  formatDeltaPct,
  formatHKD,
  formatPct,
  getChannelTurnover,
} from '../../utils/format';
import { EChart, getChartThemeTokens } from '../charts/EChart';
import { KpiCard } from '../charts/KpiCard';
import { ChartInfoButton } from '../charts/ChartInfoModal';
import type { ChartInfoId } from '../../data/chartInfo';

interface RaceClassViewProps {
  races: RaceRecord[];
  loadingRaces: boolean;
  channel: ChannelFilter;
  theme: ThemeMode;
  onOpenInfo: (id: ChartInfoId) => void;
}

const CLASS_ORDER = [
  'Group 1',
  'Group 2',
  'Group 3',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Griffin',
  'Simulcast G1',
  'Simulcast G2/G3',
  'Simulcast Listed/Hcp',
];

function distanceBand(dist: number): string {
  if (dist <= 1200) return 'Sprint (≤1200m)';
  if (dist <= 1650) return 'Mile (1400–1650m)';
  if (dist <= 2000) return 'Middle (1800–2000m)';
  return 'Staying (≥2200m)';
}

export function RaceClassView({ races, loadingRaces, channel, theme, onOpenInfo }: RaceClassViewProps) {
  const tokens = getChartThemeTokens(theme);

  const analytics = useMemo(() => {
    // 1. By Horse Class
    const classMap = new Map<string, { total: number; count: number; cm: number; exotic: number }>();
    for (const r of races) {
      const cur = classMap.get(r.horseClass) || { total: 0, count: 0, cm: 0, exotic: 0 };
      const val = getChannelTurnover(r, channel);
      cur.total += val;
      cur.count += 1;
      cur.cm += r.commingleTurnover;
      cur.exotic += r.tierTotals.single_exotic;
      classMap.set(r.horseClass, cur);
    }

    const classRows = Array.from(classMap.entries())
      .map(([cls, v]) => ({
        horseClass: cls,
        total: v.total,
        count: v.count,
        avgPerRace: v.total / Math.max(1, v.count),
      }))
      .sort((a, b) => {
        const ia = CLASS_ORDER.indexOf(a.horseClass);
        const ib = CLASS_ORDER.indexOf(b.horseClass);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      });

    // 2. Field-size elasticity (runners 7..14)
    const fieldMap = new Map<number, { total: number; count: number; pairExotic: number; allTot: number }>();
    for (const r of races) {
      const fs = Math.min(14, Math.max(7, r.fieldSize));
      const cur = fieldMap.get(fs) || { total: 0, count: 0, pairExotic: 0, allTot: 0 };
      cur.total += getChannelTurnover(r, channel);
      cur.count += 1;
      cur.pairExotic += r.tierTotals.pair + r.tierTotals.single_exotic;
      cur.allTot += r.totalTurnover;
      fieldMap.set(fs, cur);
    }
    const fieldRows = [7, 8, 9, 10, 11, 12, 13, 14]
      .filter((fs) => fieldMap.has(fs))
      .map((fs) => {
        const v = fieldMap.get(fs)!;
        return {
          runners: fs,
          avgPerRace: v.total / Math.max(1, v.count),
          pairExoticShare: v.pairExotic / Math.max(1, v.allTot),
          count: v.count,
        };
      });

    // 3. Within-meeting race sequence (R1..R11) split by ST, HV, SIM
    const seqData: Record<'ST' | 'HV' | 'SIM', Map<number, { tot: number; cnt: number }>> = {
      ST: new Map(),
      HV: new Map(),
      SIM: new Map(),
    };
    for (const r of races) {
      if (r.raceNo > 11) continue;
      const m = seqData[r.venue];
      const cur = m.get(r.raceNo) || { tot: 0, cnt: 0 };
      cur.tot += getChannelTurnover(r, channel);
      cur.cnt += 1;
      m.set(r.raceNo, cur);
    }

    // 4. Surface x Distance Band heatmap
    const bands = ['Sprint (≤1200m)', 'Mile (1400–1650m)', 'Middle (1800–2000m)', 'Staying (≥2200m)'];
    const surfaces: ('Turf' | 'AWT')[] = ['Turf', 'AWT'];
    const heatMap = new Map<string, { tot: number; cnt: number }>();
    for (const r of races) {
      const key = `${r.surface}__${distanceBand(r.distance)}`;
      const cur = heatMap.get(key) || { tot: 0, cnt: 0 };
      cur.tot += getChannelTurnover(r, channel);
      cur.cnt += 1;
      heatMap.set(key, cur);
    }

    // KPI summaries
    const topClassByAvg = [...classRows].sort((a, b) => b.avgPerRace - a.avgPerRace)[0];
    const topClassByVol = [...classRows].sort((a, b) => b.total - a.total)[0];
    const turfRaces = races.filter((r) => r.surface === 'Turf');
    const awtRaces = races.filter((r) => r.surface === 'AWT');
    const turfAvg = turfRaces.reduce((a, r) => a + getChannelTurnover(r, channel), 0) / Math.max(1, turfRaces.length);
    const awtAvg = awtRaces.reduce((a, r) => a + getChannelTurnover(r, channel), 0) / Math.max(1, awtRaces.length);
    const turfPremium = awtRaces.length > 0 ? (turfAvg - awtAvg) / Math.max(1, awtAvg) : 0;

    const f14 = fieldRows.find((f) => f.runners === 14);
    const f8 = fieldRows.find((f) => f.runners === 8) ?? fieldRows[0];
    const fieldLift = f14 && f8 ? (f14.avgPerRace - f8.avgPerRace) / Math.max(1, f8.avgPerRace) : 0;

    return {
      classRows,
      fieldRows,
      seqData,
      bands,
      surfaces,
      heatMap,
      topClassByAvg,
      topClassByVol,
      turfPremium,
      fieldLift,
    };
  }, [races, channel]);

  // Chart 1: Horse Class Total Volume vs Avg Turnover / Race
  const classOption = useMemo<EChartsOption>(() => {
    const rows = analytics.classRows;
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
      },
      legend: { top: 0, textStyle: { color: tokens.textMuted, fontSize: 11 } },
      grid: { left: 118, right: 24, top: 66, bottom: 42 },
      yAxis: {
        type: 'category',
        inverse: true,
        data: rows.map((r) => r.horseClass),
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 11 },
      },
      xAxis: [
        {
          type: 'value',
          name: 'Total Turnover (HK$B)',
          nameLocation: 'middle',
          nameGap: 24,
          nameTextStyle: { color: tokens.textMuted, fontSize: 10 },
          splitLine: { lineStyle: { color: tokens.splitLine } },
          axisLabel: { color: tokens.textMuted, fontSize: 10, formatter: '{value}B' },
        },
        {
          type: 'value',
          name: 'Avg Handle / Race (HK$M)',
          nameLocation: 'middle',
          nameGap: 22,
          nameTextStyle: { color: tokens.textMuted, fontSize: 10 },
          splitLine: { show: false },
          axisLabel: { color: tokens.textMuted, fontSize: 10, formatter: '{value}M' },
        },
      ],
      series: [
        {
          name: 'Total Turnover (HK$B)',
          type: 'bar',
          barMaxWidth: 16,
          itemStyle: { color: tokens.turf, borderRadius: [0, 4, 4, 0] },
          data: rows.map((r) => Number((r.total / 1e9).toFixed(2))),
        },
        {
          name: 'Avg / Race (HK$M)',
          type: 'scatter',
          xAxisIndex: 1,
          symbol: 'diamond',
          symbolSize: 11,
          itemStyle: { color: tokens.gold },
          data: rows.map((r) => Number((r.avgPerRace / 1e6).toFixed(1))),
        },
      ],
    };
  }, [analytics.classRows, tokens]);

  // Chart 2: Field Size Elasticity
  const fieldOption = useMemo<EChartsOption>(() => {
    const rows = analytics.fieldRows;
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
      },
      legend: { top: 0, textStyle: { color: tokens.textMuted, fontSize: 11 } },
      grid: { left: 54, right: 54, top: 60, bottom: 34 },
      xAxis: {
        type: 'category',
        name: 'Starters / Field Size',
        nameLocation: 'middle',
        nameGap: 22,
        nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
        data: rows.map((r) => `${r.runners} runners`),
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 10 },
      },
      yAxis: [
        {
          type: 'value',
          name: 'Avg HK$M / Race',
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { lineStyle: { color: tokens.splitLine } },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}M' },
        },
        {
          type: 'value',
          name: 'Pair+Exotic %',
          min: 45,
          max: 70,
          nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
          splitLine: { show: false },
          axisLabel: { color: tokens.textMuted, fontSize: 11, formatter: '{value}%' },
        },
      ],
      series: [
        {
          name: 'Avg Turnover / Race (HK$M)',
          type: 'bar',
          barWidth: '48%',
          itemStyle: { color: tokens.blue, borderRadius: [5, 5, 0, 0] },
          data: rows.map((r) => Number((r.avgPerRace / 1e6).toFixed(1))),
        },
        {
          name: 'Pair + Exotic Share (%)',
          type: 'line',
          yAxisIndex: 1,
          smooth: 0.3,
          symbolSize: 7,
          itemStyle: { color: tokens.gold },
          lineStyle: { width: 3 },
          data: rows.map((r) => Number((r.pairExoticShare * 100).toFixed(1))),
        },
      ],
    };
  }, [analytics.fieldRows, tokens]);

  // Chart 3: Within-Meeting Race Sequence Momentum (R1..R11)
  const seqOption = useMemo<EChartsOption>(() => {
    const raceNos = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    const buildSeries = (venue: 'ST' | 'HV' | 'SIM', name: string, color: string) => {
      const m = analytics.seqData[venue];
      if (m.size === 0) return null;
      return {
        name,
        type: 'line' as const,
        smooth: 0.28,
        symbolSize: 6,
        itemStyle: { color },
        lineStyle: { width: 2.5 },
        data: raceNos.map((rn) => {
          const item = m.get(rn);
          return item && item.cnt > 0 ? Number((item.tot / item.cnt / 1e6).toFixed(1)) : null;
        }),
      };
    };

    const series = [
      buildSeries('ST', 'Sha Tin (ST)', tokens.turf),
      buildSeries('HV', 'Happy Valley (HV)', tokens.gold),
      buildSeries('SIM', 'Simulcast (SIM)', tokens.blue),
    ].filter((s): s is NonNullable<typeof s> => s !== null);

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        valueFormatter: (v) => (v == null ? '—' : `HK$${Number(v).toFixed(1)}M`),
      },
      legend: { top: 0, textStyle: { color: tokens.textMuted, fontSize: 11 } },
      grid: { left: 54, right: 20, top: 56, bottom: 28 },
      xAxis: {
        type: 'category',
        data: raceNos.map((n) => `R${n}`),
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
      series,
    };
  }, [analytics.seqData, tokens]);

  // Chart 4: Surface x Distance Band Heatmap
  const heatmapOption = useMemo<EChartsOption>(() => {
    const data: [number, number, number][] = [];
    let maxVal = 0;
    analytics.surfaces.forEach((surf, yIdx) => {
      analytics.bands.forEach((band, xIdx) => {
        const entry = analytics.heatMap.get(`${surf}__${band}`);
        const avgM = entry && entry.cnt > 0 ? Number((entry.tot / entry.cnt / 1e6).toFixed(1)) : 0;
        if (avgM > maxVal) maxVal = avgM;
        data.push([xIdx, yIdx, avgM]);
      });
    });

    return {
      tooltip: {
        position: 'top',
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        formatter: (params: unknown) => {
          const [x, y, val] = (params as { data: [number, number, number] }).data;
          const surf = analytics.surfaces[y];
          const band = analytics.bands[x];
          const entry = analytics.heatMap.get(`${surf}__${band}`);
          return `<b>${surf} · ${band}</b><br/>Avg Turnover: <b>HK$${val}M / race</b><br/>Sample: ${entry?.cnt ?? 0} races`;
        },
      },
      grid: { left: 66, right: 24, top: 20, bottom: 52 },
      xAxis: {
        type: 'category',
        data: analytics.bands,
        axisLabel: { color: tokens.textMuted, fontSize: 10 },
        splitArea: { show: true },
      },
      yAxis: {
        type: 'category',
        data: analytics.surfaces,
        axisLabel: { color: tokens.textMuted, fontSize: 11, fontWeight: 600 },
        splitArea: { show: true },
      },
      visualMap: {
        min: 0,
        max: Math.max(50, Math.ceil(maxVal)),
        orient: 'horizontal',
        left: 'center',
        bottom: 0,
        inRange: {
          color: tokens.isDark
            ? ['#122421', '#0D6E5E', '#10B981', '#E5B952']
            : ['#ECF5F1', '#74C0A9', '#0D6E5E', '#004B3E'],
        },
        textStyle: { color: tokens.textMuted, fontSize: 10 },
      },
      series: [
        {
          name: 'Avg Turnover/Race',
          type: 'heatmap',
          data,
          label: {
            show: true,
            formatter: (p: unknown) => {
              const arr = (p as { data?: [number, number, number] | null }).data;
              const v = Array.isArray(arr) ? arr[2] : 0;
              return v > 0 ? `$${v}M` : '—';
            },
            color: '#FFFFFF',
            textBorderColor: tokens.isDark ? 'rgba(10, 17, 16, 0.85)' : 'rgba(0, 52, 43, 0.78)',
            textBorderWidth: 3,
            fontWeight: 700,
            fontSize: 11,
          },
          itemStyle: { borderColor: tokens.isDark ? '#0A1110' : '#FFFFFF', borderWidth: 3, borderRadius: 6 },
        },
      ],
    };
  }, [analytics, tokens]);

  if (loadingRaces && races.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] text-sm text-[var(--text-secondary)]">
        Loading race-level horse class &amp; pool telemetry...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Peak Handle Class (Avg/Race)"
          value={analytics.topClassByAvg?.horseClass ?? '—'}
          sublabel={
            analytics.topClassByAvg ? `${formatHKD(analytics.topClassByAvg.avgPerRace)} / race (${analytics.topClassByAvg.count} races)` : ''
          }
          accent="gold"
          icon={<Award className="h-4 w-4" />}
        />
        <KpiCard
          label="Highest Total Volume Class"
          value={analytics.topClassByVol?.horseClass ?? '—'}
          sublabel={
            analytics.topClassByVol
              ? `${formatHKD(analytics.topClassByVol.total)} across ${analytics.topClassByVol.count} races`
              : ''
          }
          accent="turf"
          icon={<Gauge className="h-4 w-4" />}
        />
        <KpiCard
          label="Full-Field Liquidity Lift"
          value={formatDeltaPct(analytics.fieldLift)}
          sublabel="14-runner vs. 8-runner average race handle"
          accent="blue"
          icon={<Users className="h-4 w-4" />}
        />
        <KpiCard
          label="Turf vs. AWT Premium"
          value={formatDeltaPct(analytics.turfPremium)}
          sublabel={`Avg per-race liquidity advantage (${formatPct(races.filter((r) => r.surface === 'Turf').length / Math.max(1, races.length))} Turf races)`}
          accent="turf"
          icon={<Compass className="h-4 w-4" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Turnover by Horse Class (Total Volume vs. Avg / Race)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Bars = cumulative handle (HK$B); Gold diamonds = unit handle per race (HK$M)
              </p>
            </div>
            <ChartInfoButton
              chartTitle="Turnover by Horse Class"
              onClick={() => onOpenInfo('races_horse_class')}
            />
          </div>
          <EChart option={classOption} theme={theme} height={360} />
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Field-Size Elasticity &amp; Exotic Pool Engagement
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Larger starter counts lift both total race handle and punter appetite for Pair &amp; Exotic pools
              </p>
            </div>
            <ChartInfoButton
              chartTitle="Field-Size Elasticity & Exotic Pool Engagement"
              onClick={() => onOpenInfo('races_field_elasticity')}
            />
          </div>
          <EChart option={fieldOption} theme={theme} height={360} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Within-Meeting Race Sequence Momentum (R1 → R11)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Illustrates wagering build-up from early Class 5 openers into feature &amp; Six Up climax races
              </p>
            </div>
            <ChartInfoButton
              chartTitle="Within-Meeting Race Sequence Momentum"
              onClick={() => onOpenInfo('races_sequence_momentum')}
            />
          </div>
          <EChart option={seqOption} theme={theme} height={300} />
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Surface &amp; Distance Band Liquidity Matrix (Avg HK$M / Race)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Compares Turf vs. All-Weather Track (AWT) depth across Sprint, Mile, Middle, and Staying trips
              </p>
            </div>
            <ChartInfoButton
              chartTitle="Surface & Distance Band Liquidity Matrix"
              onClick={() => onOpenInfo('races_surface_distance')}
            />
          </div>
          <EChart option={heatmapOption} theme={theme} height={300} />
        </div>
      </div>
    </div>
  );
}
