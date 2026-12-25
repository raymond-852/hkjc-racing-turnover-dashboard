import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';
import { Download, Maximize2, X, ZoomIn } from 'lucide-react';
import type { ThemeMode } from '../../hooks/useTheme';
import { EChart, getChartThemeTokens } from './EChart';
import { ChartInfoButton } from './ChartInfoModal';

export type LightboxZoomMode = 'none' | 'x' | 'xy';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  option: EChartsOption;
  theme: ThemeMode;
  height?: number;
  className?: string;
  zoomMode?: LightboxZoomMode;
  onOpenInfo?: () => void;
  onChartClick?: (params: Record<string, unknown>) => void;
  headerControls?: ReactNode;
  emptyState?: ReactNode;
  footer?: ReactNode;
  headingLevel?: 'h2' | 'h4';
}

function buildEnlargedOption(
  option: EChartsOption,
  zoomMode: LightboxZoomMode,
  theme: ThemeMode,
): EChartsOption {
  const tokens = getChartThemeTokens(theme);
  const baseGrid = Array.isArray(option.grid) ? option.grid[0] : option.grid;

  if (zoomMode === 'none') {
    return {
      ...option,
      grid: baseGrid
        ? {
            ...baseGrid,
            bottom: Math.max(Number(baseGrid.bottom ?? 34), 40),
          }
        : undefined,
    };
  }

  const sliderStyle = {
    borderColor: tokens.axisLine,
    fillerColor: tokens.isDark ? 'rgba(16, 185, 129, 0.22)' : 'rgba(0, 75, 62, 0.16)',
    handleStyle: {
      color: tokens.turf,
      borderColor: tokens.turf,
    },
    textStyle: {
      color: tokens.textMuted,
      fontSize: 11,
    },
  };

  if (zoomMode === 'xy') {
    return {
      ...option,
      grid: baseGrid
        ? {
            ...baseGrid,
            bottom: Math.max(Number(baseGrid.bottom ?? 38), 72),
            right: Math.max(Number(baseGrid.right ?? 26), 44),
          }
        : undefined,
      dataZoom: [
        { type: 'inside', xAxisIndex: 0, filterMode: 'none' },
        { type: 'inside', yAxisIndex: 0, filterMode: 'none' },
        {
          type: 'slider',
          xAxisIndex: 0,
          height: 22,
          bottom: 8,
          filterMode: 'none',
          ...sliderStyle,
        },
      ],
    };
  }

  // zoomMode === 'x'
  return {
    ...option,
    grid: baseGrid
      ? {
          ...baseGrid,
          bottom: Math.max(Number(baseGrid.bottom ?? 32), 72),
        }
      : undefined,
    dataZoom: [
      { type: 'inside', xAxisIndex: 0 },
      {
        type: 'slider',
        xAxisIndex: 0,
        height: 22,
        bottom: 8,
        ...sliderStyle,
      },
    ],
  };
}

function slugifyFilename(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'hkjc-chart'
  );
}

export function ChartCard({
  title,
  subtitle,
  option,
  theme,
  height = 330,
  className = '',
  zoomMode = 'none',
  onOpenInfo,
  onChartClick,
  headerControls,
  emptyState,
  footer,
  headingLevel = 'h2',
}: ChartCardProps) {
  const [enlarged, setEnlarged] = useState(false);
  const lightboxChartRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!enlarged) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // If the ChartInfoModal is currently stacked on top, let it consume Escape first
      if (document.querySelector('[data-chart-info="true"]')) return;
      setEnlarged(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enlarged]);

  const enlargedOption = useMemo(
    () => (enlarged ? buildEnlargedOption(option, zoomMode, theme) : option),
    [enlarged, option, zoomMode, theme],
  );

  const handleDownloadPng = () => {
    const chart = lightboxChartRef.current;
    if (!chart) return;
    const dataUrl = chart.getDataURL({
      type: 'png',
      pixelRatio: 2,
      backgroundColor: theme === 'dark' ? '#111C1A' : '#FFFFFF',
    });
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${slugifyFilename(title)}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const HeadingTag = headingLevel;

  return (
    <>
      <div
        className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5 ${className}`}
      >
        <div
          className="mb-2 flex items-start justify-between gap-2"
          onDoubleClick={() => {
            if (!emptyState) setEnlarged(true);
          }}
        >
          <div className="min-w-0">
            <HeadingTag className="font-display text-sm font-bold text-[var(--text-primary)]">
              {title}
            </HeadingTag>
            {subtitle && <p className="text-xs text-[var(--text-secondary)]">{subtitle}</p>}
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
            {headerControls}
            {onOpenInfo && <ChartInfoButton chartTitle={title} onClick={onOpenInfo} />}
            {!emptyState && (
              <button
                type="button"
                onClick={() => setEnlarged(true)}
                aria-label={`Enlarge ${title}`}
                title="Enlarge chart (or double-click chart)"
                className="inline-flex h-[26px] items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-page)] px-2 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-[#004B3E] hover:bg-[#004B3E]/8 hover:text-[#004B3E] dark:hover:border-emerald-400 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-300"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {emptyState ? (
          emptyState
        ) : (
          <div
            onDoubleClick={() => setEnlarged(true)}
            title="Double-click to enlarge chart"
          >
            <EChart
              option={option}
              theme={theme}
              height={height}
              onChartClick={onChartClick}
            />
          </div>
        )}

        {footer}
      </div>

      {enlarged &&
        !emptyState &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs sm:p-6"
            role="dialog"
            aria-modal="true"
            data-chart-lightbox="true"
            aria-labelledby="chart-lightbox-title"
            onClick={() => setEnlarged(false)}
          >
            <div
              className="flex h-[84vh] w-[94vw] max-w-[1440px] flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Lightbox Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-5 py-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id="chart-lightbox-title"
                      className="font-display text-base font-bold text-[var(--text-primary)] sm:text-lg"
                    >
                      {title}
                    </h2>
                    {zoomMode !== 'none' && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
                        <ZoomIn className="h-3 w-3" />
                        Scroll / Drag to Zoom
                      </span>
                    )}
                  </div>
                  {subtitle && (
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{subtitle}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {headerControls}
                  {onOpenInfo && <ChartInfoButton chartTitle={title} onClick={onOpenInfo} />}

                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#C8A24A]/50 bg-[#C8A24A]/15 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-[#C8A24A]/25 dark:text-amber-200"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download PNG</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEnlarged(false)}
                    aria-label="Close enlarged chart"
                    className="rounded-lg p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Enlarged Chart Canvas */}
              <div className="flex-1 p-4 sm:p-6">
                <EChart
                  option={enlargedOption}
                  theme={theme}
                  height="100%"
                  chartRef={lightboxChartRef}
                  onChartClick={onChartClick}
                />
              </div>

              {/* Footer hint */}
              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/35 px-5 py-2.5 text-[11px] text-[var(--text-secondary)]">
                <span>
                  {zoomMode !== 'none'
                    ? 'Tip: Use the bottom slider or mouse wheel to zoom and pan across the chart.'
                    : 'Tip: Click legend items to toggle series visibility, or download a 2× high-res PNG.'}
                </span>
                <span>
                  Press{' '}
                  <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] px-1.5 py-0.5 font-mono text-[10px]">
                    Esc
                  </kbd>{' '}
                  to exit
                </span>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
