import type { MarkAreaComponentOption, MarkLineComponentOption } from 'echarts';
import type {
  EventAffectedTab,
  EventCategory,
  HistoricalEvent,
  HistoricalRegime,
} from '../types/realData';
import type { ThemeMode } from '../hooks/useTheme';

export const ALL_EVENT_CATEGORIES: EventCategory[] = ['policy', 'shock', 'weather', 'product'];

export const EVENT_CATEGORY_META: Record<
  EventCategory,
  {
    label: string;
    shortLabel: string;
    colorLight: string;
    colorDark: string;
    pillClass: string;
    dotClass: string;
  }
> = {
  policy: {
    label: 'Gov Policy',
    shortLabel: 'Policy',
    colorLight: '#2563EB',
    colorDark: '#60A5FA',
    pillClass:
      'border-blue-500/35 bg-blue-500/12 text-blue-800 dark:text-blue-300',
    dotClass: 'bg-blue-600 dark:bg-blue-400',
  },
  shock: {
    label: 'COVID / Macro Shock',
    shortLabel: 'Shock',
    colorLight: '#E11D48',
    colorDark: '#FB7185',
    pillClass:
      'border-rose-500/35 bg-rose-500/12 text-rose-800 dark:text-rose-300',
    dotClass: 'bg-rose-600 dark:bg-rose-400',
  },
  weather: {
    label: 'Typhoon / Weather',
    shortLabel: 'Typhoon',
    colorLight: '#D97706',
    colorDark: '#FBBF24',
    pillClass:
      'border-amber-500/35 bg-amber-500/14 text-amber-900 dark:text-amber-300',
    dotClass: 'bg-amber-500 dark:bg-amber-400',
  },
  product: {
    label: 'HKJC Product',
    shortLabel: 'Product',
    colorLight: '#7C3AED',
    colorDark: '#A78BFA',
    pillClass:
      'border-violet-500/35 bg-violet-500/12 text-violet-800 dark:text-violet-300',
    dotClass: 'bg-violet-600 dark:bg-violet-400',
  },
};

export function filterTabEvents(
  events: HistoricalEvent[],
  tab: EventAffectedTab,
  visibleSeasons: string[],
  enabledCategories: EventCategory[],
): HistoricalEvent[] {
  const seasonSet = new Set(visibleSeasons);
  const catSet = new Set(enabledCategories);
  return events.filter(
    (e) =>
      e.affectedTabs.includes(tab) &&
      seasonSet.has(e.season) &&
      catSet.has(e.category),
  );
}

export function buildEventMarkLine(
  events: HistoricalEvent[],
  visibleSeasons: string[],
  theme: ThemeMode,
  highlightedEventId: string | null,
): MarkLineComponentOption | undefined {
  if (events.length === 0 || visibleSeasons.length === 0) return undefined;

  const isDark = theme === 'dark';
  const seasonSet = new Set(visibleSeasons);
  const bySeason = new Map<string, HistoricalEvent[]>();

  for (const ev of events) {
    if (!seasonSet.has(ev.season)) continue;
    const list = bySeason.get(ev.season) || [];
    list.push(ev);
    bySeason.set(ev.season, list);
  }

  if (bySeason.size === 0) return undefined;

  const data = Array.from(bySeason.entries()).map(([season, list]) => {
    const highlighted = highlightedEventId
      ? list.find((e) => e.id === highlightedEventId) ?? null
      : null;
    const primary = highlighted ?? list[0];
    const meta = EVENT_CATEGORY_META[primary.category];
    const color = isDark ? meta.colorDark : meta.colorLight;

    const compactTag =
      list.length === 1
        ? meta.shortLabel
        : `${meta.shortLabel} +${list.length - 1}`;

    const tagText = highlighted ? highlighted.shortLabel : compactTag;

    return {
      xAxis: season,
      name: tagText,
      lineStyle: {
        color,
        width: highlighted ? 2.4 : 1.3,
        type: highlighted ? ('solid' as const) : ('dashed' as const),
        opacity: highlighted ? 0.95 : 0.65,
      },
      label: {
        show: true,
        position: 'end' as const,
        distance: 5,
        formatter: tagText,
        color,
        fontSize: highlighted ? 10 : 9,
        fontWeight: highlighted ? 700 : 600,
        backgroundColor: isDark ? 'rgba(17, 28, 26, 0.92)' : 'rgba(255, 255, 255, 0.94)',
        borderColor: color,
        borderWidth: highlighted ? 1.2 : 0.7,
        borderRadius: 4,
        padding: [2, 4],
      },
      tooltip: {
        formatter: () =>
          list
            .map(
              (ev) =>
                `<div style="margin-bottom:6px;max-width:300px;white-space:normal">` +
                `<div style="font-weight:700">${ev.season} · ${ev.title}</div>` +
                `<div style="font-size:11px;opacity:0.85;margin-top:2px">${ev.impactSummary}</div>` +
                `</div>`,
            )
            .join(''),
      },
    };
  });

  return {
    symbol: ['none', 'circle'],
    symbolSize: 5,
    silent: false,
    animation: false,
    data,
  };
}

export function buildRegimeMarkArea(
  regimes: HistoricalRegime[],
  tab: EventAffectedTab,
  visibleSeasons: string[],
  enabledCategories: EventCategory[],
  theme: ThemeMode,
): MarkAreaComponentOption | undefined {
  if (regimes.length === 0 || visibleSeasons.length < 2) return undefined;

  const isDark = theme === 'dark';
  const catSet = new Set(enabledCategories);
  const areas: NonNullable<MarkAreaComponentOption['data']> = [];

  for (const reg of regimes) {
    if (!reg.affectedTabs.includes(tab) || !catSet.has(reg.category)) continue;
    // Clamp regime span to visible seasons on this chart
    const startIdx = visibleSeasons.findIndex((s) => s >= reg.startSeason);
    let endIdx = -1;
    for (let i = visibleSeasons.length - 1; i >= 0; i--) {
      if (visibleSeasons[i] <= reg.endSeason) {
        endIdx = i;
        break;
      }
    }
    if (startIdx === -1 || endIdx === -1 || startIdx >= endIdx) continue;

    areas.push([
      {
        name: 'COVID-19 Era',
        xAxis: visibleSeasons[startIdx],
        itemStyle: {
          color: isDark ? 'rgba(251, 113, 133, 0.08)' : 'rgba(225, 29, 72, 0.055)',
        },
        label: {
          show: true,
          position: 'insideBottom',
          distance: 5,
          color: isDark ? '#FDA4AF' : '#BE123C',
          backgroundColor: isDark ? 'rgba(17, 28, 26, 0.88)' : 'rgba(255, 255, 255, 0.9)',
          borderRadius: 4,
          padding: [1, 5],
          fontSize: 9.5,
          fontWeight: 700,
        },
      },
      {
        xAxis: visibleSeasons[endIdx],
      },
    ]);
  }

  if (areas.length === 0) return undefined;

  return {
    silent: true,
    data: areas,
  };
}
