import type { VerifiedSeasonRecord } from '../types/realData';
import { formatBillionsHKD, formatDeltaPct, formatPct, formatPP } from './format';

export interface EmpiricalSignal {
  id: string;
  category: 'Domestic Cooling' | 'Commingling Growth' | 'Simulcast Scaling' | 'Fiscal Decoupling' | 'Crowd Behaviour';
  direction: 'up' | 'down' | 'shift';
  headline: string;
  metric: string;
  detail: string;
}

export function computeEmpiricalSignals(seasons: VerifiedSeasonRecord[]): EmpiricalSignal[] {
  if (seasons.length < 2) return [];
  const signals: EmpiricalSignal[] = [];

  // 1. Domestic HK Local Handle vs Peak
  const withLocal = seasons.filter((s) => s.localHkTurnoverB !== null);
  if (withLocal.length >= 2) {
    const peak = [...withLocal].sort((a, b) => (b.localHkTurnoverB ?? 0) - (a.localHkTurnoverB ?? 0))[0];
    const latest = withLocal[withLocal.length - 1];
    const diff = ((latest.localHkTurnoverB! - peak.localHkTurnoverB!) / peak.localHkTurnoverB!);
    if (latest.season !== peak.season) {
      signals.push({
        id: 'local-cooling',
        category: 'Domestic Cooling',
        direction: diff >= 0 ? 'up' : 'down',
        headline: 'Domestic HK Local Handle Below Peak',
        metric: `${formatBillionsHKD(peak.localHkTurnoverB)} → ${formatBillionsHKD(latest.localHkTurnoverB)} (${formatDeltaPct(diff)})`,
        detail: `HK customer betting on local races slipped from its ${peak.season} peak to ${latest.season}, confirming flat-to-soft domestic demand.`,
      });
    }
  }

  // 2. Inbound Commingling Growth & Share Shift
  const withLocalAndCm = seasons.filter(
    (s) => s.localHkTurnoverB !== null && s.localCommingleTurnoverB !== null,
  );
  if (withLocalAndCm.length >= 2) {
    const first = withLocalAndCm[0];
    const last = withLocalAndCm[withLocalAndCm.length - 1];
    const cmGrowth = (last.localCommingleTurnoverB! - first.localCommingleTurnoverB!) / first.localCommingleTurnoverB!;
    const shareFirst = first.localCommingleTurnoverB! / (first.localHkTurnoverB! + first.localCommingleTurnoverB!);
    const shareLast = last.localCommingleTurnoverB! / (last.localHkTurnoverB! + last.localCommingleTurnoverB!);
    signals.push({
      id: 'commingle-surge',
      category: 'Commingling Growth',
      direction: 'up',
      headline: 'Inbound Commingling Carrying Growth',
      metric: `${formatPct(shareFirst)} → ${formatPct(shareLast)} (${formatPP(shareLast - shareFirst)})`,
      detail: `Commingling on HK races grew ${formatDeltaPct(cmGrowth)} (${formatBillionsHKD(first.localCommingleTurnoverB)} → ${formatBillionsHKD(last.localCommingleTurnoverB)}) from ${first.season} to ${last.season}.`,
    });
  }

  // 3. Simulcast + World Pool Scaling
  const withSim = seasons.filter((s) => s.simulcastHkTurnoverB !== null);
  if (withSim.length >= 2) {
    const first = withSim[0];
    const last = withSim[withSim.length - 1];
    const simFirst = first.simulcastHkTurnoverB! + (first.simulcastWorldPoolTurnoverB ?? 0);
    const simLast = last.simulcastHkTurnoverB! + (last.simulcastWorldPoolTurnoverB ?? 0);
    const mult = simLast / Math.max(0.01, simFirst);
    signals.push({
      id: 'simulcast-scaling',
      category: 'Simulcast Scaling',
      direction: 'up',
      headline: 'Simulcast & World Pool Expansion',
      metric: `${formatBillionsHKD(simFirst)} → ${formatBillionsHKD(simLast)} (${mult.toFixed(2)}×)`,
      detail: `Combined overseas simulcast & World Pool turnover expanded ${formatDeltaPct((simLast - simFirst) / simFirst)} from ${first.season} to ${last.season}.`,
    });
  }

  // 4. IRD Betting Duty Divergence OR Attendance vs Domestic Spend
  const withDuty = seasons.filter((s) => s.irdBettingDutyM !== null);
  const withAtt = seasons.filter((s) => s.attendance !== null && s.localHkTurnoverB !== null);

  if (withDuty.length >= 2) {
    const peakDuty = [...withDuty].sort((a, b) => (b.irdBettingDutyM ?? 0) - (a.irdBettingDutyM ?? 0))[0];
    const latestDuty = withDuty[withDuty.length - 1];
    const dutyChg = (latestDuty.irdBettingDutyM! - peakDuty.irdBettingDutyM!) / peakDuty.irdBettingDutyM!;
    if (latestDuty.season !== peakDuty.season) {
      signals.push({
        id: 'duty-divergence',
        category: 'Fiscal Decoupling',
        direction: 'shift',
        headline: 'HK Betting Duty Diverging From Handle',
        metric: `HK$${(peakDuty.irdBettingDutyM! / 1000).toFixed(2)}B → HK$${(latestDuty.irdBettingDutyM! / 1000).toFixed(2)}B (${formatDeltaPct(dutyChg)})`,
        detail: `IRD horse race duty fell from ${peakDuty.season} to ${latestDuty.season} because non-local commingling is 0% duty-exempt while domestic net stakes softened.`,
      });
    }
  } else if (withAtt.length >= 2) {
    const first = withAtt[0];
    const last = withAtt[withAtt.length - 1];
    const attGrowth = (last.attendance! - first.attendance!) / first.attendance!;
    const perAttFirst = (first.localHkTurnoverB! * 1e9) / first.attendance!;
    const perAttLast = (last.localHkTurnoverB! * 1e9) / last.attendance!;
    signals.push({
      id: 'crowd-shift',
      category: 'Crowd Behaviour',
      direction: 'shift',
      headline: 'Attendance Surging, Handle/Head Falling',
      metric: `Attendance ${formatDeltaPct(attGrowth)} | HK$${(perAttFirst / 1e3).toFixed(1)}K → HK$${(perAttLast / 1e3).toFixed(1)}K/head`,
      detail: `Crowds rebounded strongly from ${first.season} to ${last.season} led by racing tourism, while domestic handle per attendee declined.`,
    });
  }

  return signals.slice(0, 4);
}
