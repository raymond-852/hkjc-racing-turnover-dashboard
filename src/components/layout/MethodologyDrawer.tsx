import { ExternalLink, ShieldCheck, Upload, X } from 'lucide-react';
import type { HkjcRealDataset } from '../../types/realData';

interface MethodologyDrawerProps {
  open: boolean;
  onClose: () => void;
  dataset: HkjcRealDataset | null;
}

export function MethodologyDrawer({ open, onClose, dataset }: MethodologyDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-xl flex-col bg-[var(--surface-card)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#004B3E] dark:text-emerald-400" />
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              100% Real-Data Policy &amp; Official Sources
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close data policy drawer"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-xs leading-relaxed text-[var(--text-secondary)]">
          <section className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 p-4">
            <h3 className="font-display text-xs font-bold text-emerald-900 uppercase dark:text-emerald-300">
              Strict Zero-Estimation Guarantee
            </h3>
            <p className="mt-1.5 text-[var(--text-primary)]">
              Every figure displayed in Tabs 1–4 is an <strong>actual, publicly verified number</strong>{' '}
              published by The Hong Kong Jockey Club (HKJC), HKJC World Pool, or the Hong Kong Inland
              Revenue Department (IRD). Zero synthetic, simulated, or interpolated figures are used.
              Where an older season did not publish a specific sub-metric, the dashboard displays{' '}
              <strong>N/A</strong>.
            </p>
          </section>

          <section className="rounded-xl border border-amber-500/25 bg-amber-500/8 p-4">
            <h3 className="font-display text-xs font-bold text-amber-900 uppercase dark:text-amber-300">
              Why Per-Race &amp; Per-Pool Turnover Is Separate
            </h3>
            <p className="mt-1.5 text-[var(--text-primary)]">
              HKJC does not provide a free public historical archive of individual race turnover or
              14-pool investment dollar splits (its live GraphQL API blocks unwhitelisted queries, and
              historical pages archive dividends rather than pool volumes). To keep the default
              dashboard 100% real, granular race/pool analysis lives exclusively in{' '}
              <strong>Tab 5 · Custom Raw Data Lab</strong>, which stays blank until you upload your own
              real CSV/JSON files (e.g. from commercial feeds like Renavon/Horsorion or personal logs).
            </p>
          </section>

          <section className="space-y-2.5">
            <div className="flex items-center gap-2 font-display text-xs font-bold text-[var(--text-primary)] uppercase">
              <Upload className="h-3.5 w-3.5 text-[#C8A24A]" />
              <span>Primary Official Source Portals</span>
            </div>
            <div className="space-y-2">
              {(dataset?.metadata.sources ?? []).map((src) => (
                <a
                  key={src.id}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] p-3 transition hover:border-[#004B3E] dark:hover:border-emerald-400"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--text-primary)]">{src.name}</div>
                    <div className="mt-0.5 truncate font-mono text-[10px] text-[#004B3E] dark:text-emerald-400">
                      {src.url}
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                </a>
              ))}
            </div>
          </section>

          {dataset && (
            <section className="space-y-1 border-t border-[var(--border-subtle)] pt-4 text-[11px]">
              <div className="flex justify-between">
                <span>Verified Seasons</span>
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {dataset.seasons.length} ({dataset.seasons[0]?.season} –{' '}
                  {dataset.seasons[dataset.seasons.length - 1]?.season})
                </span>
              </div>
              <div className="flex justify-between">
                <span>Verified Marquee Racedays</span>
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {dataset.marqueeRacedays.length}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Top World Pool Single Races</span>
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {dataset.topWorldPoolRaces.length}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Last Verified Date</span>
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {dataset.metadata.lastVerifiedDate}
                </span>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
