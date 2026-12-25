import {
  ALL_POOL_CODES,
  type CustomRawRow,
  type PoolCode,
  type VerifiedMarqueeRaceday,
  type VerifiedSeasonRecord,
} from '../types/realData';

export function exportVerifiedSeasonsCsv(seasons: VerifiedSeasonRecord[]): void {
  const headers = [
    'season',
    'totalTurnoverB_HKD',
    'localHkTurnoverB_HKD',
    'localCommingleTurnoverB_HKD',
    'simulcastHkTurnoverB_HKD',
    'simulcastWorldPoolTurnoverB_HKD',
    'localMeetings',
    'simulcastDays',
    'simulcastRaces',
    'worldPoolRaces',
    'attendance',
    'touristAttendance',
    'irdBettingDutyM_HKD',
    'sourceUrl',
  ];

  const rows = seasons.map((s) => [
    s.season,
    s.totalTurnoverB,
    s.localHkTurnoverB ?? '',
    s.localCommingleTurnoverB ?? '',
    s.simulcastHkTurnoverB ?? '',
    s.simulcastWorldPoolTurnoverB ?? '',
    s.localMeetings,
    s.simulcastDays ?? '',
    s.simulcastRaces ?? '',
    s.worldPoolRaces ?? '',
    s.attendance ?? '',
    s.touristAttendance ?? '',
    s.irdBettingDutyM ?? '',
    s.sourceUrl,
  ]);

  triggerDownload([headers.join(','), ...rows.map((r) => r.join(','))].join('\n'), 'hkjc-verified-seasons-2018-2026.csv');
}

export function exportMarqueeRacedaysCsv(racedays: VerifiedMarqueeRaceday[]): void {
  const headers = [
    'date',
    'season',
    'eventGroup',
    'eventName',
    'venue',
    'totalTurnoverB_HKD',
    'commingleTurnoverM_HKD',
    'attendance',
    'touristAttendance',
    'sourceLabel',
    'sourceUrl',
  ];

  const rows = racedays.map((m) => [
    m.date,
    m.season,
    `"${m.eventGroup}"`,
    `"${m.eventName.replace(/"/g, '""')}"`,
    `"${m.venue}"`,
    m.totalTurnoverB,
    m.commingleTurnoverM ?? '',
    m.attendance ?? '',
    m.touristAttendance ?? '',
    `"${m.sourceLabel}"`,
    m.sourceUrl,
  ]);

  triggerDownload([headers.join(','), ...rows.map((r) => r.join(','))].join('\n'), 'hkjc-verified-marquee-racedays.csv');
}

export function downloadCustomLabTemplateCsv(): void {
  const headers = [
    'date',
    'season',
    'venue',
    'slot',
    'surface',
    'raceNo',
    'horseClass',
    'eventName',
    'totalTurnoverHKD',
    'localHkTurnoverHKD',
    'commingleTurnoverHKD',
    ...ALL_POOL_CODES,
  ].join(',');

  const sampleRows = [
    '2026-12-27,2026/27,ST,Day,Turf,1,Class 4,"Sha Tin Day Race 1 (Sample Row — Replace With Your Real Data)",112500000,81000000,31500000,21000000,15500000,23500000,18500000,4500000,8200000,6100000,10200000,5000000,0,0,0,0,0',
    '2026-12-27,2026/27,ST,Day,Turf,7,Group 3,"Sha Tin Day Race 7 (Sample Row — Replace With Your Real Data)",186400000,124000000,62400000,39000000,27000000,34000000,26400000,8500000,14200000,10300000,17500000,9500000,0,0,0,0,0',
    '2026-12-30,2026/27,HV,Night,Turf,6,Class 3,"Happy Valley Night Race 6 (Sample Row — Replace With Your Real Data)",138200000,99500000,38700000,25500000,19200000,29500000,23500000,5800000,10100000,7400000,11400000,5800000,0,0,0,0,0',
  ];

  triggerDownload([headers, ...sampleRows].join('\n'), 'hkjc-custom-raw-data-template.csv');
}

function triggerDownload(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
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

function parseOptionalNumber(val: unknown): number | null {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(String(val).replace(/,/g, ''));
  return Number.isFinite(num) ? num : null;
}

export function parseCustomRawFile(content: string, filename: string): CustomRawRow[] {
  const trimmed = content.trim();
  if (!trimmed) throw new Error('Uploaded file is empty.');

  let rawObjects: Record<string, unknown>[];
  if (filename.toLowerCase().endsWith('.json') || trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    const arr = Array.isArray(parsed) ? parsed : parsed.rows ?? parsed.meetings ?? parsed.races;
    if (!Array.isArray(arr) || arr.length === 0) {
      throw new Error('JSON must be a non-empty array of records (or an object containing rows/meetings/races).');
    }
    rawObjects = arr;
  } else {
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      throw new Error('CSV must include a header row and at least one data row.');
    }
    const headers = splitCsvLine(lines[0]);
    rawObjects = lines.slice(1).map((line) => {
      const cols = splitCsvLine(line);
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = cols[i] ?? '';
      });
      return obj;
    });
  }

  return rawObjects.map((raw, idx) => {
    const pools: Partial<Record<PoolCode, number>> = {};
    let poolSum = 0;
    for (const code of ALL_POOL_CODES) {
      const v = parseOptionalNumber(raw[code]);
      if (v !== null && v > 0) {
        pools[code] = v;
        poolSum += v;
      }
    }

    const explicitTotal = parseOptionalNumber(
      raw.totalTurnoverHKD ?? raw.totalTurnover ?? raw.turnover ?? raw.investment,
    );
    const totalTurnoverHKD = explicitTotal ?? poolSum;
    if (!totalTurnoverHKD || totalTurnoverHKD <= 0) {
      throw new Error(`Row ${idx + 1} is missing a positive totalTurnoverHKD or pool values.`);
    }

    return {
      id: String(raw.id || `ROW_${idx + 1}`),
      date: String(raw.date || `Row ${idx + 1}`),
      season: String(raw.season || 'Custom'),
      venue: String(raw.venue || 'ST').toUpperCase(),
      slot: String(raw.slot || (String(raw.venue || '').toUpperCase() === 'HV' ? 'Night' : 'Day')),
      surface: String(raw.surface || 'Turf'),
      raceNo: parseOptionalNumber(raw.raceNo),
      horseClass: String(raw.horseClass || 'Unspecified'),
      eventName: String(raw.eventName || `${raw.venue || 'Meeting'} ${raw.date || idx + 1}`),
      totalTurnoverHKD,
      localHkTurnoverHKD: parseOptionalNumber(raw.localHkTurnoverHKD ?? raw.localHkTurnover),
      commingleTurnoverHKD: parseOptionalNumber(raw.commingleTurnoverHKD ?? raw.commingleTurnover),
      pools,
    };
  });
}
