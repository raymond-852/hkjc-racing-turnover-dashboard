import type { ChannelFilter, MeetingRecord, RaceRecord } from '../types/racing';
import { formatBps, formatDeltaPct, formatHKD, formatPct, getChannelTurnover } from './format';

export interface BehaviouralSignal {
  id: string;
  category: 'Commingling' | 'Pool Mix' | 'Simulcast' | 'Field Liquidity';
  direction: 'up' | 'down' | 'shift';
  headline: string;
  metric: string;
  detail: string;
}

export function computeBehaviouralSignals(
  meetings: MeetingRecord[],
  races: RaceRecord[],
  channel: ChannelFilter,
): BehaviouralSignal[] {
  if (meetings.length === 0) return [];
  const signals: BehaviouralSignal[] = [];

  // Group by season chronologically
  const seasons = Array.from(new Set(meetings.map((m) => m.season))).sort();
  const firstSeason = seasons[0];
  const latestFullOrActive = seasons[seasons.length - 1];

  const bySeason = new Map<string, MeetingRecord[]>();
  for (const m of meetings) {
    const arr = bySeason.get(m.season) || [];
    arr.push(m);
    bySeason.set(m.season, arr);
  }

  // 1. Commingling share shift across earliest vs latest visible season
  if (seasons.length >= 2) {
    const s0 = bySeason.get(firstSeason) || [];
    const s1 = bySeason.get(latestFullOrActive) || [];
    const s0Tot = s0.reduce((a, m) => a + m.totalTurnover, 0);
    const s0Cm = s0.reduce((a, m) => a + m.commingleTurnover, 0);
    const s1Tot = s1.reduce((a, m) => a + m.totalTurnover, 0);
    const s1Cm = s1.reduce((a, m) => a + m.commingleTurnover, 0);
    const share0 = s0Cm / Math.max(1, s0Tot);
    const share1 = s1Cm / Math.max(1, s1Tot);
    const diff = share1 - share0;

    signals.push({
      id: 'commingle-shift',
      category: 'Commingling',
      direction: diff >= 0 ? 'up' : 'down',
      headline: diff >= 0 ? 'Inbound Commingling Share Expanding' : 'Commingling Share Easing',
      metric: `${formatPct(share0)} → ${formatPct(share1)} (${formatBps(diff)})`,
      detail: `From ${firstSeason} to ${latestFullOrActive}, cross-border commingling & World Pool share shifted by ${formatBps(diff)} across filtered meetings.`,
    });

    // 2. Single-Race Exotics (FCT + QTT/F4 + TCE + TRI) vs Pair (QIN/QPL) shift
    const exotic0 = s0.reduce((a, m) => a + m.tierTotals.single_exotic, 0) / Math.max(1, s0Tot);
    const exotic1 = s1.reduce((a, m) => a + m.tierTotals.single_exotic, 0) / Math.max(1, s1Tot);
    const pair0 = s0.reduce((a, m) => a + m.tierTotals.pair, 0) / Math.max(1, s0Tot);
    const pair1 = s1.reduce((a, m) => a + m.tierTotals.pair, 0) / Math.max(1, s1Tot);
    const exDiff = exotic1 - exotic0;
    signals.push({
      id: 'pool-migration',
      category: 'Pool Mix',
      direction: 'shift',
      headline: exDiff >= 0 ? 'Migration Into Single-Race Exotics' : 'Pair Pools Holding Share',
      metric: `Exotics ${formatBps(exDiff)} | Pair ${formatBps(pair1 - pair0)}`,
      detail: `Forecast & Quartet/First 4 Merged Pool share rose from ${formatPct(exotic0)} to ${formatPct(exotic1)}, offsetting gradual softening in traditional Quinella/QPL share.`,
    });
  } else {
    // Single-season view: compare Marquee vs Standard meetings
    const marquee = meetings.filter((m) => m.isMarquee);
    const standard = meetings.filter((m) => !m.isMarquee);
    if (marquee.length > 0 && standard.length > 0) {
      const mAvg = marquee.reduce((a, m) => a + getChannelTurnover(m, channel) / m.raceCount, 0) / marquee.length;
      const sAvg = standard.reduce((a, m) => a + getChannelTurnover(m, channel) / m.raceCount, 0) / standard.length;
      const lift = (mAvg - sAvg) / Math.max(1, sAvg);
      signals.push({
        id: 'marquee-lift',
        category: 'Commingling',
        direction: 'up',
        headline: 'Marquee Fixture Per-Race Premium',
        metric: `${formatDeltaPct(lift)} vs Standard`,
        detail: `Marquee/Trophy meetings average ${formatHKD(mAvg)}/race compared with ${formatHKD(sAvg)}/race on regular cards in ${firstSeason}.`,
      });
    }

    const totalT = meetings.reduce((a, m) => a + m.totalTurnover, 0);
    const pairShare = meetings.reduce((a, m) => a + m.tierTotals.pair, 0) / Math.max(1, totalT);
    const straightShare = meetings.reduce((a, m) => a + m.tierTotals.core_straight, 0) / Math.max(1, totalT);
    signals.push({
      id: 'single-season-mix',
      category: 'Pool Mix',
      direction: 'shift',
      headline: 'Core Straight vs Pair Pool Balance',
      metric: `Pair ${formatPct(pairShare)} vs Straight ${formatPct(straightShare)}`,
      detail: `In ${firstSeason}, Quinella & QPL capture ${formatPct(pairShare)} of handle while Win & Place capture ${formatPct(straightShare)}.`,
    });
  }

  // 3. Simulcast / World Pool per-race yield or share signal
  const simMeetings = meetings.filter((m) => m.meetingType === 'Simulcast');
  const locMeetings = meetings.filter((m) => m.meetingType === 'Local');
  if (simMeetings.length > 0 && locMeetings.length > 0) {
    const simTot = simMeetings.reduce((a, m) => a + getChannelTurnover(m, channel), 0);
    const allTot = meetings.reduce((a, m) => a + getChannelTurnover(m, channel), 0);
    const wpSim = simMeetings.filter((m) => m.isWorldPool);
    const wpPerRace = wpSim.length
      ? wpSim.reduce((a, m) => a + getChannelTurnover(m, channel), 0) / wpSim.reduce((a, m) => a + m.raceCount, 0)
      : 0;
    signals.push({
      id: 'simulcast-scale',
      category: 'Simulcast',
      direction: 'up',
      headline: 'Simulcast & World Pool Footprint',
      metric: `${formatPct(simTot / Math.max(1, allTot))} of Filtered Handle`,
      detail: `${simMeetings.length} overseas simulcast days (${wpSim.length} World Pool) generated ${formatHKD(simTot)}, averaging ${formatHKD(wpPerRace)} per World Pool race.`,
    });
  }

  // 4. Field-Size Elasticity from loaded races
  if (races.length > 20) {
    const bigFields = races.filter((r) => r.fieldSize >= 12);
    const smallFields = races.filter((r) => r.fieldSize <= 9);
    if (bigFields.length > 5 && smallFields.length > 5) {
      const bigAvg = bigFields.reduce((a, r) => a + getChannelTurnover(r, channel), 0) / bigFields.length;
      const smallAvg = smallFields.reduce((a, r) => a + getChannelTurnover(r, channel), 0) / smallFields.length;
      const lift = (bigAvg - smallAvg) / Math.max(1, smallAvg);
      const bigEx =
        bigFields.reduce((a, r) => a + r.tierTotals.single_exotic + r.tierTotals.pair, 0) /
        Math.max(1, bigFields.reduce((a, r) => a + r.totalTurnover, 0));
      const smallEx =
        smallFields.reduce((a, r) => a + r.tierTotals.single_exotic + r.tierTotals.pair, 0) /
        Math.max(1, smallFields.reduce((a, r) => a + r.totalTurnover, 0));

      signals.push({
        id: 'field-elasticity',
        category: 'Field Liquidity',
        direction: lift >= 0 ? 'up' : 'down',
        headline: 'Full-Field Liquidity & Exotic Elasticity',
        metric: `${formatDeltaPct(lift)} Handle (12+ vs ≤9 Runners)`,
        detail: `Fields of 12–14 runners average ${formatHKD(bigAvg)}/race with ${formatBps(bigEx - smallEx)} higher Pair + Exotic share than ≤9-runner races.`,
      });
    }
  }

  return signals.slice(0, 4);
}
