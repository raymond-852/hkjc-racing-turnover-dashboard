import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  DashboardFilters,
  DataManifest,
  MeetingRecord,
  RaceRecord,
  SeasonSummary,
} from '../types/racing';

interface UseRacingDataResult {
  manifest: DataManifest | null;
  seasonsSummary: SeasonSummary[];
  allMeetings: MeetingRecord[];
  filteredMeetings: MeetingRecord[];
  filteredRaces: RaceRecord[];
  racesByMeetingId: Map<string, RaceRecord[]>;
  loadingBase: boolean;
  loadingRaces: boolean;
  error: string | null;
  customMeetingsCount: number;
  addCustomMeetings: (custom: MeetingRecord[]) => void;
  clearCustomMeetings: () => void;
}

export function useRacingData(filters: DashboardFilters): UseRacingDataResult {
  const [manifest, setManifest] = useState<DataManifest | null>(null);
  const [seasonsSummary, setSeasonsSummary] = useState<SeasonSummary[]>([]);
  const [baseMeetings, setBaseMeetings] = useState<MeetingRecord[]>([]);
  const [customMeetings, setCustomMeetings] = useState<MeetingRecord[]>([]);
  const [racesCache, setRacesCache] = useState<Record<string, RaceRecord[]>>({});
  const [loadingBase, setLoadingBase] = useState(true);
  const [loadingRaces, setLoadingRaces] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initial base load: manifest, seasons_summary, meetings
  useEffect(() => {
    let cancelled = false;
    async function loadBase() {
      try {
        setLoadingBase(true);
        const [mRes, sRes, meetRes] = await Promise.all([
          fetch('./data/manifest.json'),
          fetch('./data/seasons_summary.json'),
          fetch('./data/meetings.json'),
        ]);
        if (!mRes.ok || !sRes.ok || !meetRes.ok) {
          throw new Error('Failed to load HKJC dataset JSON bundles from ./data/.');
        }
        const [mJson, sJson, meetJson] = await Promise.all([
          mRes.json() as Promise<DataManifest>,
          sRes.json() as Promise<SeasonSummary[]>,
          meetRes.json() as Promise<MeetingRecord[]>,
        ]);
        if (!cancelled) {
          setManifest(mJson);
          setSeasonsSummary(sJson);
          setBaseMeetings(meetJson);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unknown data loading error');
        }
      } finally {
        if (!cancelled) setLoadingBase(false);
      }
    }
    loadBase();
    return () => {
      cancelled = true;
    };
  }, []);

  // Lazy-load race files needed for the selected season (or all seasons when ALL)
  useEffect(() => {
    if (!manifest) return;
    const neededSeasons =
      filters.season === 'ALL'
        ? manifest.seasons
        : manifest.seasons.filter((s) => s.season === filters.season);

    const missing = neededSeasons.filter((s) => !racesCache[s.season]);
    if (missing.length === 0) return;

    let cancelled = false;
    async function loadMissingRaces() {
      setLoadingRaces(true);
      try {
        const fetched = await Promise.all(
          missing.map(async (s) => {
            const res = await fetch(`./data/${s.racesFile}`);
            if (!res.ok) throw new Error(`Failed loading ${s.racesFile}`);
            const data = (await res.json()) as RaceRecord[];
            return [s.season, data] as const;
          }),
        );
        if (!cancelled) {
          setRacesCache((prev) => {
            const next = { ...prev };
            for (const [season, data] of fetched) {
              next[season] = data;
            }
            return next;
          });
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Race bundle load error:', err);
        }
      } finally {
        if (!cancelled) setLoadingRaces(false);
      }
    }
    loadMissingRaces();
    return () => {
      cancelled = true;
    };
  }, [manifest, filters.season, racesCache]);

  const allMeetings = useMemo(() => {
    if (customMeetings.length === 0) return baseMeetings;
    return [...baseMeetings, ...customMeetings].sort((a, b) => a.date.localeCompare(b.date));
  }, [baseMeetings, customMeetings]);

  const filteredMeetings = useMemo(() => {
    return allMeetings.filter((m) => {
      if (filters.season !== 'ALL' && m.season !== filters.season) return false;
      if (filters.venue !== 'ALL' && m.venue !== filters.venue) return false;
      if (filters.meetingType === 'LOCAL_DAY' && !(m.meetingType === 'Local' && m.slot === 'Day')) return false;
      if (filters.meetingType === 'LOCAL_NIGHT' && !(m.meetingType === 'Local' && m.slot === 'Night')) return false;
      if (filters.meetingType === 'MARQUEE' && !m.isMarquee) return false;
      if (filters.meetingType === 'WORLD_POOL' && !m.isWorldPool) return false;
      return true;
    });
  }, [allMeetings, filters.season, filters.venue, filters.meetingType]);

  const filteredMeetingIds = useMemo(
    () => new Set(filteredMeetings.map((m) => m.id)),
    [filteredMeetings],
  );

  const allLoadedRaces = useMemo(() => {
    const list: RaceRecord[] = [];
    for (const seasonRaces of Object.values(racesCache)) {
      list.push(...seasonRaces);
    }
    return list;
  }, [racesCache]);

  const filteredRaces = useMemo(
    () => allLoadedRaces.filter((r) => filteredMeetingIds.has(r.meetingId)),
    [allLoadedRaces, filteredMeetingIds],
  );

  const racesByMeetingId = useMemo(() => {
    const map = new Map<string, RaceRecord[]>();
    for (const r of allLoadedRaces) {
      const arr = map.get(r.meetingId) || [];
      arr.push(r);
      map.set(r.meetingId, arr);
    }
    return map;
  }, [allLoadedRaces]);

  const addCustomMeetings = useCallback((custom: MeetingRecord[]) => {
    setCustomMeetings((prev) => [...prev, ...custom]);
  }, []);

  const clearCustomMeetings = useCallback(() => {
    setCustomMeetings([]);
  }, []);

  return {
    manifest,
    seasonsSummary,
    allMeetings,
    filteredMeetings,
    filteredRaces,
    racesByMeetingId,
    loadingBase,
    loadingRaces,
    error,
    customMeetingsCount: customMeetings.length,
    addCustomMeetings,
    clearCustomMeetings,
  };
}
