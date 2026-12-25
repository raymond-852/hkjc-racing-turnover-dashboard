import { useEffect, useRef, type MutableRefObject } from 'react';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';
import type { ThemeMode } from '../../hooks/useTheme';

interface EChartProps {
  option: EChartsOption;
  theme: ThemeMode;
  height?: number | string;
  className?: string;
  onChartClick?: (params: Record<string, unknown>) => void;
  chartRef?: MutableRefObject<echarts.ECharts | null>;
}

export function EChart({
  option,
  theme,
  height = 340,
  className = '',
  onChartClick,
  chartRef,
}: EChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    instanceRef.current = chart;
    if (chartRef) chartRef.current = chart;

    let rafId = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        chart.resize();
      });
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      chart.dispose();
      instanceRef.current = null;
      if (chartRef) chartRef.current = null;
    };
  }, [chartRef]);

  useEffect(() => {
    const chart = instanceRef.current;
    if (!chart) return;

    const isDark = theme === 'dark';
    const mergedOption: EChartsOption = {
      backgroundColor: 'transparent',
      textStyle: {
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        color: isDark ? '#CBD9D5' : '#263935',
      },
      ...option,
    };

    chart.setOption(mergedOption, { notMerge: true });
  }, [option, theme]);

  useEffect(() => {
    const chart = instanceRef.current;
    if (!chart || !onChartClick) return;
    const handler = (params: unknown) => {
      onChartClick(params as Record<string, unknown>);
    };
    chart.on('click', handler);
    return () => {
      chart.off('click', handler);
    };
  }, [onChartClick]);

  return (
    <div
      ref={containerRef}
      style={{ height: typeof height === 'number' ? `${height}px` : height, width: '100%' }}
      className={className}
    />
  );
}

export function getChartThemeTokens(theme: ThemeMode) {
  const isDark = theme === 'dark';
  return {
    isDark,
    textPrimary: isDark ? '#ECF3F1' : '#0F1F1C',
    textMuted: isDark ? '#94ACA6' : '#566A65',
    splitLine: isDark ? 'rgba(148, 172, 166, 0.14)' : 'rgba(15, 31, 28, 0.08)',
    axisLine: isDark ? 'rgba(148, 172, 166, 0.28)' : 'rgba(15, 31, 28, 0.18)',
    tooltipBg: isDark ? 'rgba(15, 25, 23, 0.96)' : 'rgba(255, 255, 255, 0.97)',
    tooltipBorder: isDark ? '#2B423D' : '#D2DDD8',
    turf: isDark ? '#10B981' : '#004B3E',
    turfLight: isDark ? '#34D399' : '#0F766E',
    gold: isDark ? '#F5B942' : '#C8A24A',
    blue: isDark ? '#60A5FA' : '#2563EB',
    violet: isDark ? '#A78BFA' : '#7C3AED',
    rose: isDark ? '#FB7185' : '#E11D48',
    cyan: isDark ? '#22D3EE' : '#0891B2',
  };
}
