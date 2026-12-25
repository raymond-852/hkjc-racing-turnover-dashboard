export interface VerifiedSource {
  id: string;
  name: string;
  url: string;
}

export interface VerifiedSeasonRecord {
  season: string;
  totalTurnoverB: number;
  localHkTurnoverB: number | null;
  localCommingleTurnoverB: number | null;
  simulcastHkTurnoverB: number | null;
  simulcastWorldPoolTurnoverB: number | null;
  localMeetings: number;
  localRaces: number | null;
  simulcastDays: number | null;
  simulcastRaces: number | null;
  worldPoolRaces: number | null;
  attendance: number | null;
  touristAttendance: number | null;
  irdBettingDutyM: number | null;
  irdDayNetStakeM: number | null;
  irdNightNetStakeM: number | null;
  irdDayDutyM: number | null;
  irdNightDutyM: number | null;
  irdNote: string;
  sourceNote: string;
  sourceUrl: string;
}

export interface DutyBracket {
  tier: string;
  ratePct: number;
}

export interface BettingDutyStructure {
  basis: string;
  localOnLocalBrackets: DutyBracket[];
  localOnSimulcastRatePct: number;
  nonLocalComminglingRatePct: number;
  sourceUrl: string;
}

export interface WorldPoolMilestone {
  year: string;
  overseasWorldPoolTurnoverB: number;
  overseasRacedays: number;
  ukIrelandTurnoverB: number;
  totalWorldPoolRaces: number | null;
  notes: string;
  sourceUrl: string;
}

export interface TopWorldPoolRace {
  rank: number;
  raceName: string;
  track: string;
  jurisdiction: string;
  date: string;
  turnoverM: number;
  highlight: string;
  sourceUrl: string;
}

export interface VerifiedMarqueeRaceday {
  id: string;
  eventGroup: string;
  eventName: string;
  season: string;
  date: string;
  venue: string;
  totalTurnoverB: number;
  commingleTurnoverM: number | null;
  attendance: number | null;
  touristAttendance: number | null;
  notes: string;
  sourceLabel: string;
  sourceUrl: string;
}

export type EventCategory = 'policy' | 'shock' | 'weather' | 'product';

export type EventAffectedTab = 'channels' | 'operations' | 'commingle' | 'attendance_duty';

export interface VenueOperationalProfile {
  code: 'ST' | 'HV';
  name: string;
  typicalMeetingsRange: string;
  primaryFormat: string;
  surfaces: string;
  maxFieldSize: string;
  cardSize: string;
  roleInWagering: string;
  sourceUrl: string;
}

export interface RaceClassTier {
  tier: string;
  category: 'Pattern' | 'Handicap' | 'Juvenile';
  ratingBand: string;
  racesPerSeason: string;
  prizeSprintM: number;
  prizeMiddleM: number;
  prizeLabel: string;
  notes: string;
  sourceUrl: string;
}

export interface HistoricalRegime {
  id: string;
  label: string;
  startSeason: string;
  endSeason: string;
  category: EventCategory;
  summary: string;
  affectedTabs: EventAffectedTab[];
}

export interface HistoricalEvent {
  id: string;
  season: string;
  dateLabel: string;
  shortLabel: string;
  title: string;
  category: EventCategory;
  impactSummary: string;
  affectedTabs: EventAffectedTab[];
  sourceLabel: string;
  sourceUrl: string;
}

export interface HkjcRealDataset {
  metadata: {
    title: string;
    policy: string;
    currency: string;
    lastVerifiedDate: string;
    sources: VerifiedSource[];
  };
  seasons: VerifiedSeasonRecord[];
  bettingDutyStructure: BettingDutyStructure;
  worldPoolGlobalMilestones: WorldPoolMilestone[];
  topWorldPoolRaces: TopWorldPoolRace[];
  marqueeRacedays: VerifiedMarqueeRaceday[];
  venueProfiles: VenueOperationalProfile[];
  raceClassHierarchy: RaceClassTier[];
  regimes: HistoricalRegime[];
  events: HistoricalEvent[];
}

export type RealDashboardTab =
  | 'channels'
  | 'operations'
  | 'commingle'
  | 'attendance_duty'
  | 'marquee'
  | 'custom_lab';

export type SeasonWindowFilter = 'ALL_8' | 'POST_COVID_4' | 'RECENT_3';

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

export interface CustomRawRow {
  id: string;
  date: string;
  season: string;
  venue: string;
  slot: string;
  surface: string;
  raceNo: number | null;
  horseClass: string;
  eventName: string;
  totalTurnoverHKD: number;
  localHkTurnoverHKD: number | null;
  commingleTurnoverHKD: number | null;
  pools: Partial<Record<PoolCode, number>>;
}
