export function formatBillionsHKD(valueB: number | null | undefined, digits = 2): string {
  if (valueB === null || valueB === undefined || !Number.isFinite(valueB)) return 'N/A';
  return `HK$${valueB.toFixed(digits)}B`;
}

export function formatMillionsHKD(valueM: number | null | undefined, digits = 1): string {
  if (valueM === null || valueM === undefined || !Number.isFinite(valueM)) return 'N/A';
  if (Math.abs(valueM) >= 1000) {
    return `HK$${(valueM / 1000).toFixed(2)}B`;
  }
  return `HK$${valueM.toFixed(digits)}M`;
}

export function formatHKD(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'N/A';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e9) return `${sign}HK$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}HK$${(abs / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${sign}HK$${(abs / 1e3).toFixed(1)}K`;
  return `${sign}HK$${Math.round(abs).toLocaleString('en-US')}`;
}

export function formatCount(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'N/A';
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 10_000) return `${(value / 1_000).toFixed(1)}K`;
  return Math.round(value).toLocaleString('en-US');
}

export function formatPct(ratio: number | null | undefined, digits = 1): string {
  if (ratio === null || ratio === undefined || !Number.isFinite(ratio)) return 'N/A';
  return `${(ratio * 100).toFixed(digits)}%`;
}

export function formatDeltaPct(deltaRatio: number | null | undefined, digits = 1): string {
  if (deltaRatio === null || deltaRatio === undefined || !Number.isFinite(deltaRatio)) return 'N/A';
  const sign = deltaRatio > 0 ? '+' : '';
  return `${sign}${(deltaRatio * 100).toFixed(digits)}%`;
}

export function formatPP(deltaRatio: number | null | undefined, digits = 1): string {
  if (deltaRatio === null || deltaRatio === undefined || !Number.isFinite(deltaRatio)) return 'N/A';
  const sign = deltaRatio > 0 ? '+' : '';
  return `${sign}${(deltaRatio * 100).toFixed(digits)}pp`;
}
