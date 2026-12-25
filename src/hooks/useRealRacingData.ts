import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  CustomRawRow,
  HkjcRealDataset,
  SeasonWindowFilter,
  VerifiedSeasonRecord,
} from '../types/realData';

interface UseRealRacingDataResult {
  dataset: HkjcRealDataset | null;
  filteredSeasons: VerifiedSeasonRecord[];
  loading: boolean;
  error: string | null;
  customRows: CustomRawRow[];
  customFilename: string | null;
  setCustomDataset: (rows: CustomRawRow[], filename: string) => void;
  clearCustomDataset: () => void;
}

export function useRealRacingData(windowFilter: SeasonWindowFilter): UseRealRacingDataResult {
  const [dataset, setDataset] = useState<HkjcRealDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [customRows, setCustomRows] = useState<CustomRawRow[]>([]);
  const [customFilename, setCustomFilename] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        const res = await fetch('./data/hkjc_real_data.json');
        if (!res.ok) throw new Error('Failed to load verified HKJC dataset (./data/hkjc_real_data.json).');
        const json = (await res.json()) as HkjcRealDataset;
        if (!cancelled) {
          setDataset(json);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unknown loading error');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredSeasons = useMemo(() => {
    const all = dataset?.seasons ?? [];
    if (windowFilter === 'RECENT_3') return all.slice(-3);
    if (windowFilter === 'POST_COVID_4') return all.slice(-4);
    return all;
  }, [dataset, windowFilter]);

  const setCustomDataset = useCallback((rows: CustomRawRow[], filename: string) => {
    setCustomRows(rows);
    setCustomFilename(filename);
  }, []);

  const clearCustomDataset = useCallback(() => {
    setCustomRows([]);
    setCustomFilename(null);
  }, []);

  return {
    dataset,
    filteredSeasons,
    loading,
    error,
    customRows,
    customFilename,
    setCustomDataset,
    clearCustomDataset,
  };
}
