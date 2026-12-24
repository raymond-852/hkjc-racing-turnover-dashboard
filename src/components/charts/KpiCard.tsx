import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

interface KpiCardProps {
  label: string;
  value: string;
  sublabel?: string;
  delta?: string | null;
  deltaPositive?: boolean | null;
  accent?: 'turf' | 'gold' | 'blue' | 'violet';
  icon?: ReactNode;
}

export function KpiCard({
  label,
  value,
  sublabel,
  delta,
  deltaPositive,
  accent = 'turf',
  icon,
}: KpiCardProps) {
  const accentRing = {
    turf: 'border-t-emerald-700 dark:border-t-emerald-400',
    gold: 'border-t-amber-500 dark:border-t-amber-400',
    blue: 'border-t-blue-600 dark:border-t-blue-400',
    violet: 'border-t-violet-600 dark:border-t-violet-400',
  }[accent];

  const badgeTone =
    deltaPositive === true
      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
      : deltaPositive === false
        ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
        : 'bg-slate-500/12 text-slate-600 dark:text-slate-300';

  return (
    <div
      className={`rounded-xl border border-[var(--border-subtle)] border-t-[3px] ${accentRing} bg-[var(--surface-card)] px-4 py-3.5 shadow-xs transition-shadow hover:shadow-sm`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
          {label}
        </span>
        {icon && <span className="text-[var(--text-secondary)] opacity-75">{icon}</span>}
      </div>
      <div className="mt-1.5 flex items-baseline justify-between gap-2">
        <span className="font-mono-num text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          {value}
        </span>
        {delta && (
          <span
            className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${badgeTone}`}
          >
            {deltaPositive === true && <ArrowUpRight className="h-3 w-3" />}
            {deltaPositive === false && <ArrowDownRight className="h-3 w-3" />}
            {deltaPositive === null && <Minus className="h-3 w-3" />}
            {delta}
          </span>
        )}
      </div>
      {sublabel && (
        <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">{sublabel}</p>
      )}
    </div>
  );
}
