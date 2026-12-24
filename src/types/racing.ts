export type ProvenanceType = 'live_captured' | 'verified_public' | 'modeled_calibrated' | 'custom_import';

export type PoolTierKey = 'core_straight' | 'pair' | 'single_exotic' | 'multi_leg';

export type PoolCode =
  | 'WIN'
  | 'PLA'
  | 'QIN'
  | 'QPL'
  | 'FCT'
  | 'TCE'
  | 'TRI'
  | 'QTT_F4'
  | 'DBL'
  | 'TBL'
  | 'DT'
  | 'TT'
  | '6UP'
  | 'JKC_TNC';

export type TierTotals = Record<PoolTierKey, number>;
export type PoolTotals = Record<PoolCode, number>;

export interface ManifestSeason {
  season: string;
  slug: string;
  status: 'completed' | 'ytd';
  racesFile: string;
}

export interface DataManifest {
  generatedAtUtc: string;
  seasons: ManifestSeason[];
  totalMeetings: number;
  totalRaces: number;
  liveCapturedMeetings: string[];
  provenanceCounts: Record<string, number>;
  poolTaxonomy: Record<PoolTierKey, { label: string; pools: PoolCode[] }>;
  sources: string[];
}

export interface SeasonSummary {
  season: string;
  slug: string;
  status: 'completed' | 'ytd';
  startDate: string;
  endDate: string;
  totalTurnover: number;
  localHkTurnover: number;
  localCommingleTurnover: number;
  simulcastHkTurnover: number;
  simulcastWorldPoolTurnover: number;
  localMeetings: number;
  simulcastDays: number;
  totalRaces: number;
  simulcastRaces: number;
  worldPoolRaces: number;
  localCommingleShare: number;
  totalCommingleShare: number;
  simulcastShare: number;
  avgPerLocalMeeting: number;
  avgPerRace: number;
  tierTotals: TierTotals;
  pools: PoolTotals;
  highlights: string[];
  provenance: ProvenanceType;
}

export interface MeetingRecord {
  id: string;
  date: string;
  season: string;
  meetingIndex: number;
  venue: 'ST' | 'HV' | 'SIM';
  venueName: string;
  meetingType: 'Local' | 'Simulcast';
  slot: 'Day' | 'Night' | 'Simulcast';
  isMarquee: boolean;
  eventName: string;
  isWorldPool: boolean;
  isJackpotMeeting: boolean;
  jurisdiction: string;
  raceCount: number;
  totalTurnover: number;
  localHkTurnover: number;
  commingleTurnover: number;
  commingleShare: number;
  avgPerRace: number;
  tierTotals: TierTotals;
  pools: PoolTotals;
  provenance: ProvenanceType;
}

export interface RaceRecord {
  id: string;
  meetingId: string;
  date: string;
  season: string;
  venue: 'ST' | 'HV' | 'SIM';
  meetingType: 'Local' | 'Simulcast';
  jurisdiction: string;
  raceNo: number;
  raceCount: number;
  horseClass: string;
  surface: 'Turf' | 'AWT';
  distance: number;
  fieldSize: number;
  isWorldPool: boolean;
  hasMergedPool: boolean;
  totalTurnover: number;
  localHkTurnover: number;
  commingleTurnover: number;
  tierTotals: TierTotals;
  pools: PoolTotals;
  provenance: ProvenanceType;
}

export type VenueFilter = 'ALL' | 'ST' | 'HV' | 'SIM';
export type MeetingTypeFilter = 'ALL' | 'LOCAL_DAY' | 'LOCAL_NIGHT' | 'MARQUEE' | 'WORLD_POOL';
export type ChannelFilter = 'ALL' | 'LOCAL_HK' | 'COMMINGLE';

export interface DashboardFilters {
  season: string; // 'ALL' or '2023/24', etc.
  venue: VenueFilter;
  meetingType: MeetingTypeFilter;
  channel: ChannelFilter;
}

export type DashboardTab = 'executive' | 'pools' | 'races' | 'commingle' | 'explorer';

export const POOL_LABELS: Record<PoolCode, string> = {
  WIN: 'Win (WIN)',
  PLA: 'Place (PLA)',
  QIN: 'Quinella (QIN)',
  QPL: 'Quinella Place (QPL)',
  FCT: 'Forecast (FCT)',
  TCE: 'Tierce (TCE)',
  TRI: 'Trio (TRI)',
  QTT_F4: 'Quartet & First 4 Merged',
  DBL: 'Double (DBL)',
  TBL: 'Treble (TBL)',
  DT: 'Double Trio (D-T)',
  TT: 'Triple Trio (T-T)',
  '6UP': 'Six Up (6UP)',
  JKC_TNC: 'Jockey / Trainer Challenge',
};

export const POOL_SHORT_LABELS: Record<PoolCode, string> = {
  WIN: 'WIN',
  PLA: 'PLA',
  QIN: 'QIN',
  QPL: 'QPL',
  FCT: 'FCT',
  TCE: 'TCE',
  TRI: 'TRI',
  QTT_F4: 'QTT/F4',
  DBL: 'DBL',
  TBL: 'TBL',
  DT: 'D-T',
  TT: 'T-T',
  '6UP': '6UP',
  JKC_TNC: 'JKC/TNC',
};

export const TIER_META: Record<
  PoolTierKey,
  { label: string; shortLabel: string; color: string; darkColor: string; pools: PoolCode[] }
> = {
  core_straight: {
    label: 'Core Straight',
    shortLabel: 'Straight',
    color: '#005A4B',
    darkColor: '#10B981',
    pools: ['WIN', 'PLA'],
  },
  pair: {
    label: 'Pair (QIN / QPL)',
    shortLabel: 'Pair',
    color: '#C8A24A',
    darkColor: '#F59E0B',
    pools: ['QIN', 'QPL'],
  },
  single_exotic: {
    label: 'Single-Race Exotics',
    shortLabel: 'Exotics',
    color: '#2563EB',
    darkColor: '#60A5FA',
    pools: ['FCT', 'TCE', 'TRI', 'QTT_F4'],
  },
  multi_leg: {
    label: 'Multi-Leg & Challenges',
    shortLabel: 'Multi-Leg',
    color: '#7C3AED',
    darkColor: '#A78BFA',
    pools: ['DBL', 'TBL', 'DT', 'TT', '6UP', 'JKC_TNC'],
  },
};

export const ALL_POOL_CODES: PoolCode[] = [
  'WIN',
  'PLA',
  'QIN',
  'QPL',
  'FCT',
  'TCE',
  'TRI',
  'QTT_F4',
  'DBL',
  'TBL',
  'DT',
  'TT',
  '6UP',
  'JKC_TNC',
];

export const ALL_TIER_KEYS: PoolTierKey[] = [
  'core_straight',
  'pair',
  'single_exotic',
  'multi_leg',
];
