import { CheckCircle2, Database, Radio, ShieldCheck, X } from 'lucide-react';
import type { DataManifest, SeasonSummary } from '../../types/racing';
import { formatHKD, formatPct } from '../../utils/format';

interface MethodologyDrawerProps {
  open: boolean;
  onClose: () => void;
  manifest: DataManifest | null;
  seasonsSummary: SeasonSummary[];
}

export function MethodologyDrawer({
  open,
  onClose,
  manifest,
  seasonsSummary,
}: MethodologyDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-xl flex-col bg-[var(--surface-card)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-[#004B3E] dark:text-emerald-400" />
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Data Provenance &amp; Hybrid Architecture
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-sm text-[var(--text-secondary)]">
          <section className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-4">
            <div className="flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-300">
              <Radio className="h-4 w-4" />
              <span>1. Live HKJC GraphQL Collector (GitHub Actions)</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed">
              On HKJC race days (Wednesdays &amp; Sat/Sun),{' '}
              <code className="rounded bg-black/10 px-1 py-0.5 dark:bg-white/10">
                scripts/fetch_hkjc_live.py
              </code>{' '}
              queries{' '}
              <code className="rounded bg-black/10 px-1 py-0.5 dark:bg-white/10">
                info.cld.hkjc.com/graphql/base/
              </code>{' '}
              for active racemeetings, race metadata (horse class, distance, surface, field size),
              and closing pari-mutuel pool investments across all 14 official pools. Captured
              meetings are tagged <strong>Live GraphQL</strong>.
            </p>
          </section>

          <section className="rounded-xl border border-sky-500/25 bg-sky-500/8 p-4">
            <div className="flex items-center gap-2 font-semibold text-sky-800 dark:text-sky-300">
              <ShieldCheck className="h-4 w-4" />
              <span>2. Verified HKJC Official Season Benchmarks</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed">
              Historical macro totals for 2023/24, 2024/25, and 2025/26 reconcile exactly to HKJC
              published season-end figures (Local HK Customer handle, Local Inbound Commingling,
              Simulcast Outbound, and World Pool Commingling).
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-sky-500/20 text-[11px] uppercase">
                    <th className="py-1.5">Season</th>
                    <th className="py-1.5 text-right">Total</th>
                    <th className="py-1.5 text-right">Local CM</th>
                    <th className="py-1.5 text-right">Simulcast+WP</th>
                  </tr>
                </thead>
                <tbody className="font-mono-num">
                  {seasonsSummary.map((s) => (
                    <tr key={s.season} className="border-b border-sky-500/10">
                      <td className="py-1.5 font-sans font-semibold text-[var(--text-primary)]">
                        {s.season} {s.status === 'ytd' ? '(YTD)' : ''}
                      </td>
                      <td className="py-1.5 text-right">{formatHKD(s.totalTurnover)}</td>
                      <td className="py-1.5 text-right">
                        {formatHKD(s.localCommingleTurnover)} ({formatPct(s.localCommingleShare)})
                      </td>
                      <td className="py-1.5 text-right">
                        {formatHKD(s.simulcastHkTurnover + s.simulcastWorldPoolTurnover)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-xl border border-amber-500/25 bg-amber-500/8 p-4">
            <div className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>3. Calibrated Historical Granular Splits</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed">
              Because HKJC does not publish historical per-race/per-pool commingling dollar splits
              in a public archive, historical meeting/race/14-pool series are deterministically
              calibrated to domain liquidity factors (marquee events, horse class, field size, race
              sequence, Turf vs. AWT, and channel pool-mix preferences) and bottom-up reconciled to
              exact HKJC official season totals. These records carry the{' '}
              <strong>Calibrated Model</strong> badge.
            </p>
          </section>

          {manifest && (
            <section className="space-y-1.5 border-t border-[var(--border-subtle)] pt-4 text-xs">
              <div className="flex justify-between">
                <span>Compiled UTC</span>
                <span className="font-mono-num text-[var(--text-primary)]">
                  {new Date(manifest.generatedAtUtc).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Total Meetings / Races</span>
                <span className="font-mono-num text-[var(--text-primary)]">
                  {manifest.totalMeetings} / {manifest.totalRaces.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Live Captured Meetings</span>
                <span className="font-mono-num text-[var(--text-primary)]">
                  {manifest.liveCapturedMeetings.length}
                </span>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
