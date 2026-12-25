import { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ALL_POOL_CODES,
  POOL_LABELS,
  type CustomRawRow,
  type PoolCode,
} from '../../types/realData';
import type { ChartInfoId } from '../../data/chartInfo';
import type { ThemeMode } from '../../hooks/useTheme';
import { formatHKD, formatPct } from '../../utils/format';
import { downloadCustomLabTemplateCsv, parseCustomRawFile } from '../../utils/csv';
import { getChartThemeTokens } from '../charts/EChart';
import { ChartCard } from '../charts/ChartCard';
import { KpiCard } from '../charts/KpiCard';
import { ChartInfoButton } from '../charts/ChartInfoModal';

interface CustomDataLabViewProps {
  rows: CustomRawRow[];
  filename: string | null;
  onLoadFile: (rows: CustomRawRow[], filename: string) => void;
  onClear: () => void;
  theme: ThemeMode;
  onOpenInfo: (id: ChartInfoId) => void;
}

export function CustomDataLabView({
  rows,
  filename,
  onLoadFile,
  onClear,
  theme,
  onOpenInfo,
}: CustomDataLabViewProps) {
  const [error, setError] = useState<string | null>(null);
  const tokens = getChartThemeTokens(theme);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      const parsed = parseCustomRawFile(text, file.name);
      onLoadFile(parsed, file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse uploaded file.');
    }
  };

  const analytics = useMemo(() => {
    const totalTurnover = rows.reduce((a, r) => a + r.totalTurnoverHKD, 0);
    const totalCm = rows.reduce((a, r) => a + (r.commingleTurnoverHKD ?? 0), 0);
    const hasCm = rows.some((r) => r.commingleTurnoverHKD !== null);

    // Horse class aggregation
    const classMap = new Map<string, { tot: number; cnt: number }>();
    for (const r of rows) {
      const cur = classMap.get(r.horseClass) || { tot: 0, cnt: 0 };
      cur.tot += r.totalTurnoverHKD;
      cur.cnt += 1;
      classMap.set(r.horseClass, cur);
    }
    const classRows = Array.from(classMap.entries())
      .map(([name, v]) => ({ name, total: v.tot, count: v.cnt, avg: v.tot / v.cnt }))
      .sort((a, b) => b.total - a.total);

    // Pool aggregation (strictly from uploaded pool columns)
    const poolSums: { code: PoolCode; label: string; value: number }[] = [];
    for (const code of ALL_POOL_CODES) {
      const sum = rows.reduce((a, r) => a + (r.pools[code] ?? 0), 0);
      if (sum > 0) {
        poolSums.push({ code, label: POOL_LABELS[code], value: sum });
      }
    }
    poolSums.sort((a, b) => b.value - a.value);

    // Venue (Sha Tin / Happy Valley / Simulcast) & Day/Night aggregation
    const venueMap = new Map<string, { tot: number; cnt: number }>();
    const slotMap = new Map<string, { tot: number; cnt: number }>();
    for (const r of rows) {
      const vLabel =
        r.venue === 'ST' ? 'Sha Tin (ST)' : r.venue === 'HV' ? 'Happy Valley (HV)' : r.venue;
      const vc = venueMap.get(vLabel) || { tot: 0, cnt: 0 };
      vc.tot += r.totalTurnoverHKD;
      vc.cnt += 1;
      venueMap.set(vLabel, vc);

      const sc = slotMap.get(r.slot) || { tot: 0, cnt: 0 };
      sc.tot += r.totalTurnoverHKD;
      sc.cnt += 1;
      slotMap.set(r.slot, sc);
    }
    const venueRows = Array.from(venueMap.entries())
      .map(([name, v]) => ({ name, total: v.tot, count: v.cnt }))
      .sort((a, b) => b.total - a.total);
    const slotRows = Array.from(slotMap.entries())
      .map(([name, v]) => ({ name, total: v.tot, count: v.cnt }))
      .sort((a, b) => b.total - a.total);

    return { totalTurnover, totalCm, hasCm, classRows, poolSums, venueRows, slotRows };
  }, [rows]);

  const rowChartOption = useMemo<EChartsOption>(() => {
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        valueFormatter: (v) => `HK$${Number(v).toFixed(2)}M`,
      },
      grid: { left: 54, right: 20, top: 24, bottom: 44 },
      xAxis: {
        type: 'category',
        data: rows.map((r) => (r.raceNo ? `${r.date} R${r.raceNo}` : r.eventName.slice(0, 22))),
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 10, rotate: 16 },
      },
      yAxis: {
        type: 'value',
        name: 'Turnover (HK$M)',
        nameTextStyle: { color: tokens.textMuted, fontSize: 11 },
        splitLine: { lineStyle: { color: tokens.splitLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 10, formatter: '{value}M' },
      },
      series: [
        {
          name: 'Uploaded Turnover',
          type: 'bar',
          barMaxWidth: 34,
          itemStyle: { color: tokens.turf, borderRadius: [5, 5, 0, 0] },
          data: rows.map((r) => Number((r.totalTurnoverHKD / 1e6).toFixed(2))),
        },
      ],
    };
  }, [rows, tokens]);

  const poolChartOption = useMemo<EChartsOption>(() => {
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        valueFormatter: (v) => `HK$${Number(v).toFixed(2)}M`,
      },
      grid: { left: 148, right: 24, top: 16, bottom: 26 },
      yAxis: {
        type: 'category',
        inverse: true,
        data: analytics.poolSums.map((p) => p.label),
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textPrimary, fontSize: 10 },
      },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: tokens.splitLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 10, formatter: '{value}M' },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 18,
          itemStyle: { color: tokens.gold, borderRadius: [0, 4, 4, 0] },
          data: analytics.poolSums.map((p) => Number((p.value / 1e6).toFixed(2))),
        },
      ],
    };
  }, [analytics.poolSums, tokens]);

  const classChartOption = useMemo<EChartsOption>(() => {
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        valueFormatter: (v) => `HK$${Number(v).toFixed(2)}M`,
      },
      grid: { left: 108, right: 24, top: 16, bottom: 26 },
      yAxis: {
        type: 'category',
        inverse: true,
        data: analytics.classRows.map((c) => c.name),
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textPrimary, fontSize: 11 },
      },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: tokens.splitLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 10, formatter: '{value}M' },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 20,
          itemStyle: { color: tokens.blue, borderRadius: [0, 4, 4, 0] },
          data: analytics.classRows.map((c) => Number((c.total / 1e6).toFixed(2))),
        },
      ],
    };
  }, [analytics.classRows, tokens]);

  const venueSlotChartOption = useMemo<EChartsOption>(() => {
    const combinedLabels = [
      ...analytics.venueRows.map((v) => v.name),
      ...analytics.slotRows.map((s) => `${s.name} Cards`),
    ];
    const combinedValues = [
      ...analytics.venueRows.map((v) => ({
        value: Number((v.total / 1e6).toFixed(2)),
        itemStyle: { color: tokens.turf, borderRadius: [0, 4, 4, 0] },
      })),
      ...analytics.slotRows.map((s) => ({
        value: Number((s.total / 1e6).toFixed(2)),
        itemStyle: { color: tokens.gold, borderRadius: [0, 4, 4, 0] },
      })),
    ];
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.tooltipBg,
        borderColor: tokens.tooltipBorder,
        textStyle: { color: tokens.textPrimary, fontSize: 12 },
        valueFormatter: (v) => `HK$${Number(v).toFixed(2)}M`,
      },
      grid: { left: 16, right: 24, top: 16, bottom: 26, containLabel: true },
      yAxis: {
        type: 'category',
        inverse: true,
        data: combinedLabels,
        axisLine: { lineStyle: { color: tokens.axisLine } },
        axisLabel: { color: tokens.textPrimary, fontSize: 11 },
      },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: tokens.splitLine } },
        axisLabel: { color: tokens.textMuted, fontSize: 10, formatter: '{value}M' },
      },
      series: [{ type: 'bar', barMaxWidth: 20, data: combinedValues }],
    };
  }, [analytics.venueRows, analytics.slotRows, tokens]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-[#004B3E] dark:text-emerald-400" />
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Custom Raw Data Lab (Bring Your Own Real Race / Pool CSV or JSON)
              </h2>
            </div>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[var(--text-secondary)]">
              This lab starts <strong>intentionally empty</strong> — zero estimated numbers are
              preloaded. If you acquire real per-meeting, per-race, horse-class, or 14-pool files
              (for example from a commercial feed such as Renavon or Horsorion, or your own race-day
              logs), drop the file below to analyze it instantly in your browser.
            </p>
          </div>
          <ChartInfoButton
            chartTitle="Bring-Your-Own Real Data Granular Analyzer"
            onClick={() => onOpenInfo('custom_lab_overview')}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#004B3E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#003b31] dark:bg-emerald-500 dark:text-slate-950">
            <Upload className="h-4 w-4" />
            <span>{rows.length > 0 ? 'Load Another CSV / JSON' : 'Upload Real CSV / JSON File'}</span>
            <input
              type="file"
              accept=".csv,.json"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </label>

          <button
            type="button"
            onClick={downloadCustomLabTemplateCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[#004B3E] dark:hover:border-emerald-400"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download CSV Schema Template</span>
          </button>

          {rows.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-500/20 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Uploaded Data</span>
            </button>
          )}
        </div>

        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {rows.length === 0 ? (
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border-subtle)] bg-[var(--surface-card)] px-6 py-16 text-center transition hover:border-[#004B3E] dark:hover:border-emerald-400">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#004B3E]/10 text-[#004B3E] dark:bg-emerald-500/15 dark:text-emerald-300">
            <Upload className="h-6 w-6" />
          </div>
          <p className="font-display mt-3 text-sm font-bold text-[var(--text-primary)]">
            No Custom Raw File Loaded Yet
          </p>
          <p className="mt-1 max-w-md text-xs text-[var(--text-secondary)]">
            Click here to select a <code className="font-mono">.csv</code> or{' '}
            <code className="font-mono">.json</code> file with real HKJC meeting, venue (
            <code className="font-mono">ST/HV</code>), <code className="font-mono">Day/Night</code>{' '}
            slot, race, horse class, and betting pool columns (
            <code className="font-mono">WIN, PLA, QIN, QPL, FCT, TCE, TRI, QTT_F4, DBL, ...</code>).
          </p>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>100% Client-Side Processing — Your Files Never Leave Your Browser</span>
          </div>
          <input
            type="file"
            accept=".csv,.json"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </label>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Uploaded Records"
              value={rows.length.toLocaleString()}
              sublabel={filename ?? 'Custom file'}
              accent="turf"
            />
            <KpiCard
              label="Total Uploaded Turnover"
              value={formatHKD(analytics.totalTurnover)}
              sublabel="Exact sum of uploaded records"
              accent="gold"
            />
            <KpiCard
              label="Avg Turnover / Row"
              value={formatHKD(analytics.totalTurnover / Math.max(1, rows.length))}
              sublabel="Mean handle across uploaded rows"
              accent="blue"
            />
            <KpiCard
              label="Uploaded Commingling Share"
              value={
                analytics.hasCm
                  ? formatPct(analytics.totalCm / Math.max(1, analytics.totalTurnover))
                  : 'N/A'
              }
              sublabel={analytics.hasCm ? formatHKD(analytics.totalCm) : 'No commingle column in file'}
              accent="violet"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <ChartCard
              title="Uploaded Records — Turnover Profile"
              subtitle={`Exact values parsed from ${filename ?? 'uploaded file'}`}
              option={rowChartOption}
              theme={theme}
              height={320}
              zoomMode="x"
              onOpenInfo={() => onOpenInfo('custom_lab_overview')}
            />

            <ChartCard
              title="Uploaded Horse Class Breakdown"
              subtitle="Grouped strictly by the horseClass column in your file"
              option={classChartOption}
              theme={theme}
              height={320}
              onOpenInfo={() => onOpenInfo('custom_lab_overview')}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <ChartCard
              title="Uploaded Venue (ST / HV) & Day vs. Night Breakdown"
              subtitle="Turf Green = Venue totals; Gold = Day vs. Night slot totals from your uploaded file"
              option={venueSlotChartOption}
              theme={theme}
              height={300}
              onOpenInfo={() => onOpenInfo('custom_lab_overview')}
            />

            {analytics.poolSums.length > 0 && (
              <ChartCard
                title="Uploaded Betting Pool Mix (Exact Pool Columns)"
                subtitle="Summed strictly from non-zero HKJC pool columns in your uploaded dataset"
                option={poolChartOption}
                theme={theme}
                height={Math.max(300, analytics.poolSums.length * 26 + 50)}
                onOpenInfo={() => onOpenInfo('custom_lab_overview')}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
