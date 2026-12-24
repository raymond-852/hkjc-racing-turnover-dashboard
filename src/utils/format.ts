import type { ChannelFilter, MeetingRecord, ProvenanceType, RaceRecord } from '../types/racing';

export function formatHKD(value: number, compact = true): string {
  if (!Number.isFinite(value)) return 'HK$0';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (!compact) {
    return `${sign}HK$${Math.round(abs).toLocaleString('en-US')}`;
  }
  if (abs >= 1e9) {
    return `${sign}HK$${(abs / 1e9).toFixed(2)}B`;
  }
  if (abs >= 1e6) {
    return `${sign}HK$${(abs / 1e6).toFixed(1)}M`;
  }
  if (abs >= 1e3) {
    return `${sign}HK$${(abs / 1e3).toFixed(0)}K`;
  }
  return `${sign}HK$${Math.round(abs).toLocaleString('en-US')}`;
}

export function formatHKDShort(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e9) return `${sign}${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${sign}${(abs / 1e3).toFixed(0)}K`;
  return `${sign}${Math.round(abs)}`;
}

export function formatPct(ratio: number, digits = 1): string {
  if (!Number.isFinite(ratio)) return '0.0%';
  return `${(ratio * 100).toFixed(digits)}%`;
}

export function formatDeltaPct(deltaRatio: number | null, digits = 1): string {
  if (deltaRatio === null || !Number.isFinite(deltaRatio)) return 'N/A';
  const sign = deltaRatio > 0 ? '+' : '';
  return `${sign}${(deltaRatio * 100).toFixed(digits)}%`;
}

export function formatBps(deltaRatio: number): string {
  const bps = Math.round(deltaRatio * 10000);
  const sign = bps > 0 ? '+' : '';
  return `${sign}${bps} bps`;
}

export function getChannelTurnover(
  item: Pick<MeetingRecord | RaceRecord, 'totalTurnover' | 'localHkTurnover' | 'commingleTurnover'>,
  channel: ChannelFilter,
): number {
  if (channel === 'LOCAL_HK') return item.localHkTurnover;
  if (channel === 'COMMINGLE') return item.commingleTurnover;
  return item.totalTurnover;
}

export function getChannelScale(
  item: Pick<MeetingRecord | RaceRecord, 'totalTurnover' | 'localHkTurnover' | 'commingleTurnover'>,
  channel: ChannelFilter,
): number {
  if (channel === 'ALL' || item.totalTurnover <= 0) return 1;
  return getChannelTurnover(item, channel) / item.totalTurnover;
}

export function provenanceLabel(p: ProvenanceType): { text: string; badgeClass: string } {
  switch (p) {
    case 'live_captured':
      return {
        text: 'Live GraphQL',
        badgeClass:
          'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30',
      };
    case 'verified_public':
      return {
        text: 'Verified Public',
        badgeClass:
          'bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30',
      };
    case 'custom_import':
      return {
        text: 'Custom Upload',
        badgeClass:
          'bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/30',
      };
    default:
      return {
        text: 'Calibrated Model',
        badgeClass:
          'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30',
      };
  }
}
