import {
  ALL_POOL_CODES,
  type MeetingRecord,
  type PoolCode,
  type PoolTotals,
  type TierTotals,
} from '../types/racing';

export function exportMeetingsToCsv(meetings: MeetingRecord[], filename = 'hkjc-turnover-meetings.csv'): void {
  const headers = [
    'date',
    'season',
    'venue',
    'meetingType',
    'slot',
    'eventName',
    'jurisdiction',
    'isWorldPool',
    'raceCount',
    'totalTurnoverHKD',
    'localHkTurnoverHKD',
    'commingleTurnoverHKD',
    'commingleSharePct',
    'avgPerRaceHKD',
    ...ALL_POOL_CODES,
    'provenance',
  ];

  const rows = meetings.map((m) => [
    m.date,
    m.season,
    m.venue,
    m.meetingType,
    m.slot,
    `"${(m.eventName || '').replace(/"/g, '""')}"`,
    `"${m.jurisdiction}"`,
    m.isWorldPool ? 'true' : 'false',
    m.raceCount,
    m.totalTurnover,
    m.localHkTurnover,
    m.commingleTurnover,
    (m.commingleShare * 100).toFixed(2),
    m.avgPerRace,
    ...ALL_POOL_CODES.map((p) => m.pools[p] ?? 0),
    m.provenance,
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadImportTemplateCsv(): void {
  const sample = [
    'date,season,venue,meetingType,slot,eventName,jurisdiction,isWorldPool,raceCount,totalTurnoverHKD,localHkTurnoverHKD,commingleTurnoverHKD,WIN,PLA,QIN,QPL,FCT,TCE,TRI,QTT_F4,DBL,TBL,DT,TT,6UP,JKC_TNC',
    '2026-12-27,2026/27,ST,Local,Day,"Sha Tin Custom Sample Day",Hong Kong,false,10,1520000000,1080000000,440000000,275000000,210000000,290000000,228000000,62000000,112000000,76000000,136000000,58000000,19000000,14000000,12000000,16000000,12000000',
  ].join('\n');
  const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'hkjc-import-template.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function buildDefaultPools(total: number): PoolTotals {
  const weights: Record<PoolCode, number> = {
    WIN: 0.185,
    PLA: 0.14,
    QIN: 0.19,
    QPL: 0.15,
    FCT: 0.04,
    TCE: 0.072,
    TRI: 0.05,
    QTT_F4: 0.088,
    DBL: 0.036,
    TBL: 0.011,
    DT: 0.009,
    TT: 0.009,
    '6UP': 0.011,
    JKC_TNC: 0.009,
  };
  const pools = {} as PoolTotals;
  let running = 0;
  ALL_POOL_CODES.forEach((p, idx) => {
    if (idx === ALL_POOL_CODES.length - 1) {
      pools[p] = Math.max(0, Math.round(total - running));
    } else {
      const v = Math.round(total * weights[p]);
      pools[p] = v;
      running += v;
    }
  });
  return pools;
}

function computeTierTotals(pools: PoolTotals): TierTotals {
  return {
    core_straight: pools.WIN + pools.PLA,
    pair: pools.QIN + pools.QPL,
    single_exotic: pools.FCT + pools.TCE + pools.TRI + pools.QTT_F4,
    multi_leg: pools.DBL + pools.TBL + pools.DT + pools.TT + pools['6UP'] + pools.JKC_TNC,
  };
}

export function parseUploadedMeetingsFile(content: string, filename: string): MeetingRecord[] {
  const trimmed = content.trim();
  if (!trimmed) throw new Error('Uploaded file is empty.');

  if (filename.toLowerCase().endsWith('.json') || trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    const arr = Array.isArray(parsed) ? parsed : parsed.meetings;
    if (!Array.isArray(arr) || arr.length === 0) {
      throw new Error('JSON must be an array of meeting objects or an object with a "meetings" array.');
    }
    return arr.map((item, idx) => normalizeUploadedRecord(item, idx));
  }

  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error('CSV must include a header row and at least one meeting row.');
  }
  const headers = splitCsvLine(lines[0]);
  return lines.slice(1).map((line, idx) => {
    const cols = splitCsvLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = cols[i] ?? '';
    });
    return normalizeUploadedRecord(obj, idx);
  });
}

function normalizeUploadedRecord(raw: Record<string, unknown>, idx: number): MeetingRecord {
  const date = String(raw.date || `2026-12-${String((idx % 28) + 1).padStart(2, '0')}`);
  const season = String(raw.season || '2026/27');
  const venueRaw = String(raw.venue || 'ST').toUpperCase();
  const venue: 'ST' | 'HV' | 'SIM' = venueRaw === 'HV' ? 'HV' : venueRaw === 'SIM' ? 'SIM' : 'ST';
  const meetingType: 'Local' | 'Simulcast' =
    String(raw.meetingType || '').toLowerCase() === 'simulcast' || venue === 'SIM' ? 'Simulcast' : 'Local';
  const slotRaw = String(raw.slot || (venue === 'HV' ? 'Night' : venue === 'SIM' ? 'Simulcast' : 'Day'));
  const slot: 'Day' | 'Night' | 'Simulcast' =
    slotRaw === 'Night' ? 'Night' : slotRaw === 'Simulcast' ? 'Simulcast' : 'Day';
  const raceCount = Math.max(1, Number(raw.raceCount || 10));

  const totalTurnover = Math.max(1, Number(raw.totalTurnoverHKD ?? raw.totalTurnover ?? 1_400_000_000));
  const commingleTurnover = Number(
    raw.commingleTurnoverHKD ?? raw.commingleTurnover ?? Math.round(totalTurnover * 0.28),
  );
  const localHkTurnover = Number(
    raw.localHkTurnoverHKD ?? raw.localHkTurnover ?? Math.max(0, totalTurnover - commingleTurnover),
  );

  const hasExplicitPools = ALL_POOL_CODES.some((p) => Number(raw[p] ?? 0) > 0);
  const pools: PoolTotals = hasExplicitPools
    ? (Object.fromEntries(ALL_POOL_CODES.map((p) => [p, Math.max(0, Math.round(Number(raw[p] ?? 0)))])) as PoolTotals)
    : buildDefaultPools(totalTurnover);

  const poolSum = Object.values(pools).reduce((a, b) => a + b, 0) || totalTurnover;

  return {
    id: String(raw.id || `CUSTOM_${date}_${venue}_${idx + 1}`),
    date,
    season,
    meetingIndex: Number(raw.meetingIndex || idx + 1),
    venue,
    venueName: venue === 'ST' ? 'Sha Tin' : venue === 'HV' ? 'Happy Valley' : 'Simulcast',
    meetingType,
    slot,
    isMarquee: String(raw.isMarquee).toLowerCase() === 'true',
    eventName: String(raw.eventName || `Custom Meeting (${date})`),
    isWorldPool: String(raw.isWorldPool).toLowerCase() === 'true',
    isJackpotMeeting: String(raw.isJackpotMeeting).toLowerCase() === 'true',
    jurisdiction: String(raw.jurisdiction || (venue === 'SIM' ? 'Overseas' : 'Hong Kong')),
    raceCount,
    totalTurnover: poolSum,
    localHkTurnover,
    commingleTurnover,
    commingleShare: Number((commingleTurnover / Math.max(1, poolSum)).toFixed(4)),
    avgPerRace: Math.round(poolSum / raceCount),
    tierTotals: computeTierTotals(pools),
    pools,
    provenance: 'custom_import',
  };
}
