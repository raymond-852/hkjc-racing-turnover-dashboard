import { CalendarClock, ExternalLink, X } from 'lucide-react';
import type { EventCategory, HistoricalEvent } from '../../types/realData';
import { ALL_EVENT_CATEGORIES, EVENT_CATEGORY_META } from '../../utils/eventOverlays';

interface EventTimelineStripProps {
  events: HistoricalEvent[];
  allTabEventsCountByCategory: Record<EventCategory, number>;
  enabledCategories: EventCategory[];
  onToggleCategory: (cat: EventCategory) => void;
  highlightedEventId: string | null;
  onSelectEvent: (id: string | null) => void;
}

export function EventTimelineStrip({
  events,
  allTabEventsCountByCategory,
  enabledCategories,
  onToggleCategory,
  highlightedEventId,
  onSelectEvent,
}: EventTimelineStripProps) {
  const selectedEvent = events.find((e) => e.id === highlightedEventId) ?? null;

  return (
    <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-[#004B3E] dark:text-emerald-400" />
          <div>
            <h2 className="font-display text-xs font-bold tracking-wide text-[var(--text-primary)] uppercase">
              Special Events &amp; Government Policy Overlays ({events.length})
            </h2>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Click any event badge to highlight its vertical marker on the charts and inspect its verified impact
            </p>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {ALL_EVENT_CATEGORIES.map((cat) => {
            const count = allTabEventsCountByCategory[cat] ?? 0;
            if (count === 0) return null;
            const meta = EVENT_CATEGORY_META[cat];
            const active = enabledCategories.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onToggleCategory(cat)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  active
                    ? meta.pillClass
                    : 'border-[var(--border-subtle)] bg-[var(--surface-page)] text-[var(--text-secondary)] opacity-55 hover:opacity-85'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                <span>{meta.label}</span>
                <span className="font-mono-num text-[10px] opacity-75">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Event Chips */}
      {events.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {events.map((ev) => {
            const meta = EVENT_CATEGORY_META[ev.category];
            const isSelected = ev.id === highlightedEventId;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => onSelectEvent(isSelected ? null : ev.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                  isSelected
                    ? `${meta.pillClass} ring-2 ring-[#004B3E]/40 dark:ring-emerald-400/50`
                    : 'border-[var(--border-subtle)] bg-[var(--surface-page)] text-[var(--text-primary)] hover:border-[#004B3E] dark:hover:border-emerald-400'
                }`}
              >
                <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dotClass}`} />
                <span className="font-mono-num text-[10px] font-bold text-[var(--text-secondary)]">
                  {ev.season}
                </span>
                <span className="font-semibold">{ev.shortLabel}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="mt-2.5 text-xs text-[var(--text-secondary)]">
          No events enabled in the active season window — toggle a category pill above to display markers.
        </p>
      )}

      {/* Selected Event Detail Banner */}
      {selectedEvent && (
        <div className="mt-3 flex items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] p-3.5 text-xs">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                  EVENT_CATEGORY_META[selectedEvent.category].pillClass
                }`}
              >
                {EVENT_CATEGORY_META[selectedEvent.category].label}
              </span>
              <span className="font-mono-num text-[11px] font-semibold text-[var(--text-secondary)]">
                {selectedEvent.season} · {selectedEvent.dateLabel}
              </span>
            </div>
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              {selectedEvent.title}
            </h3>
            <p className="leading-relaxed text-[var(--text-secondary)]">
              {selectedEvent.impactSummary}
            </p>
            <div className="pt-0.5">
              <a
                href={selectedEvent.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#004B3E] hover:underline dark:text-emerald-400"
              >
                <span>Source: {selectedEvent.sourceLabel}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectEvent(null)}
            aria-label="Clear selected event"
            className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </section>
  );
}
