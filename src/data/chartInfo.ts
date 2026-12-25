export type ChartInfoId =
  | 'channels_signals'
  | 'channels_trajectory'
  | 'channels_mix_divergence'
  | 'channels_ledger'
  | 'commingle_share_growth'
  | 'commingle_simulcast_scaling'
  | 'commingle_world_pool_records'
  | 'attendance_crowd_vs_spend'
  | 'attendance_duty_divergence'
  | 'attendance_duty_brackets'
  | 'marquee_handle_ranking'
  | 'marquee_commingle_records'
  | 'custom_lab_overview';

export interface OfficialSourceLink {
  label: string;
  description: string;
  url: string;
  tag: 'Official HKJC' | 'World Pool' | 'HK IRD Gov';
}

export interface ChartInfoSpec {
  id: ChartInfoId;
  lens: string;
  title: string;
  provenanceBadge: string;
  objective: string;
  howToRead: string[];
  assumptions: string[];
  officialSources: OfficialSourceLink[];
}

const SRC_HKJC_NEWS: OfficialSourceLink = {
  label: 'HKJC Corporate News & Season-End Press Releases',
  description: 'Official season-end reviews reporting exact racing handle, local vs. commingling splits, simulcast counts, attendance, and marquee raceday records.',
  url: 'https://corporate.hkjc.com/corporate/english/corporate-news/index.aspx',
  tag: 'Official HKJC',
};

const SRC_HKJC_ANNUAL: OfficialSourceLink = {
  label: 'HKJC Annual Reports & Financial Statements',
  description: 'Audited annual wagering and lottery turnover summaries across 2018/19 – 2025/26.',
  url: 'https://corporate.hkjc.com/corporate/english/history-and-reports/annual-reports.aspx',
  tag: 'Official HKJC',
};

const SRC_WORLD_POOL_STATS: OfficialSourceLink = {
  label: 'HKJC World Pool — Key Statistics & Records',
  description: 'Official World Pool turnover milestones, overseas raceday totals, and Top 5 single-race turnover records.',
  url: 'https://worldpool.hkjc.com/en/statistics.aspx',
  tag: 'World Pool',
};

const SRC_WORLD_POOL_FIXTURES: OfficialSourceLink = {
  label: 'HKJC World Pool — Global Fixtures Calendar',
  description: 'Partner racecourses and global Group 1 World Pool fixtures across UK, Ireland, Australia, Japan, UAE, and South Africa.',
  url: 'https://worldpool.hkjc.com/en/fixtures.aspx',
  tag: 'World Pool',
};

const SRC_IRD: OfficialSourceLink = {
  label: 'Hong Kong Inland Revenue Department (IRD) Annual Reports',
  description: 'Official HKSAR Government horse race betting duty collections (Schedule 11) and statutory progressive Net Stake Receipts tax brackets.',
  url: 'https://www.ird.gov.hk/eng/ppr/are.htm',
  tag: 'HK IRD Gov',
};

const SRC_LOCAL_RESULTS: OfficialSourceLink = {
  label: 'HKJC Racing Information Portal',
  description: 'Official local & simulcast racecards, horse classes, runners, and official pool dividends.',
  url: 'https://racing.hkjc.com/',
  tag: 'Official HKJC',
};

export const CHART_INFO_REGISTRY: Record<ChartInfoId, ChartInfoSpec> = {
  channels_signals: {
    id: 'channels_signals',
    lens: '8-Season Channel Shift',
    title: 'Empirical Betting Behaviour Shift Signals',
    provenanceBadge: '100% Verified Official Data',
    objective:
      'Summarizes the four strongest empirical shifts observed strictly in verified HKJC, World Pool, and HK IRD datasets across the selected season window — with zero modeled or estimated inputs.',
    howToRead: [
      'Each card compares verified official endpoints inside your selected time window (8-Season, Post-COVID 4-Season, or Recent 3-Season).',
      'Percentage-point (pp) shifts highlight structural share reallocation rather than headline dollar growth alone.',
    ],
    assumptions: [
      'Zero interpolation is performed: calculations automatically use only seasons where the relevant official figure was published.',
      'Where an older season lacks a sub-channel split (e.g., 2019/20 Local HK sub-total), that season is omitted from that specific ratio rather than guessed.',
    ],
    officialSources: [SRC_HKJC_NEWS, SRC_HKJC_ANNUAL, SRC_IRD],
  },

  channels_trajectory: {
    id: 'channels_trajectory',
    lens: '8-Season Channel Shift',
    title: '8-Season HKJC Total Racing Turnover & YoY Growth',
    provenanceBadge: '100% Verified Official Data',
    objective:
      'Tracks the complete 8-season wagering arc from pre-COVID (2018/19) through pandemic off-course surges (2020/21–2022/23), post-pandemic macro adjustment (2023/24), and the global commingling/simulcast rebound (2024/25–2025/26).',
    howToRead: [
      'Turf Green bars (left axis, HK$B) show exact official racing season turnover.',
      'Gold line (right axis, %) plots year-over-year percentage growth rate.',
    ],
    assumptions: [
      'All figures are HKJC racing season totals (September–July, 88 local meetings per season), which differ slightly from HKJC’s July–June financial year reporting.',
      'No projections or estimated current-season YTD totals are added to the chart.',
    ],
    officialSources: [SRC_HKJC_NEWS, SRC_HKJC_ANNUAL],
  },

  channels_mix_divergence: {
    id: 'channels_mix_divergence',
    lens: '8-Season Channel Shift',
    title: 'Channel Structural Divergence: Domestic Local HK vs. Global Growth Engines',
    provenanceBadge: '100% Verified Official Data',
    objective:
      'Exposes the core behavioural shift in Hong Kong horse racing: domestic HK customer betting on local races peaked at HK$106.90B (2020/21) and has cooled to HK$92.71B (-13.3%), while Inbound Commingling and Simulcast/World Pool drove 100% of recent net growth.',
    howToRead: [
      'Compare the declining/flat Turf Green line (Local HK Customers) against the rising Gold (Inbound Commingling) and Blue (Simulcast + World Pool) lines.',
      '2019/20 Local HK is intentionally left as a gap because HKJC’s 2019/20 public recap reported total handle, commingling, and simulcast without an audited standalone Local HK split.',
    ],
    assumptions: [
      'Simulcast + World Pool combines HK outbound simulcast bets and World Pool commingling turnover where reported.',
      'Every plotted data point comes directly from official HKJC season-end press releases and Annual Reports.',
    ],
    officialSources: [SRC_HKJC_NEWS, SRC_HKJC_ANNUAL, SRC_WORLD_POOL_STATS],
  },

  channels_ledger: {
    id: 'channels_ledger',
    lens: '8-Season Channel Shift',
    title: 'Complete Verified Official Season Ledger (2018/19 – 2025/26)',
    provenanceBadge: '100% Verified Official Data',
    objective:
      'Provides the transparent, auditable master table of every verified official metric across all 8 seasons so analysts can inspect exact raw numbers alongside explicit N/A cells where HKJC or IRD did not publish a breakdown.',
    howToRead: [
      'Every numeric cell is an actual published figure from HKJC or HK IRD.',
      'N/A cells denote metrics not published in official releases for that season (never filled with estimates).',
    ],
    assumptions: [
      'Minor HK$0.01B–0.1B differences between headline totals and 1-decimal sub-channel sums in earlier seasons (e.g., 2020/21–2022/23) reflect HKJC’s published rounding precision.',
    ],
    officialSources: [SRC_HKJC_NEWS, SRC_HKJC_ANNUAL, SRC_IRD],
  },

  commingle_share_growth: {
    id: 'commingle_share_growth',
    lens: 'Commingling & World Pool',
    title: 'Inbound Commingling Volume & Share of Local Racing Handle',
    provenanceBadge: '100% Verified Official Data',
    objective:
      'Quantifies how international pari-mutuel liquidity from 70+ overseas partners across 26 countries has grown from a 15.7% supplement (2018/19) into 27.1% of all Hong Kong local racing handle (2025/26).',
    howToRead: [
      'Gold bars (left axis, HK$B) show exact annual Inbound Commingling turnover on HK races.',
      'Rose line (right axis, %) plots Commingling ÷ (Local HK + Local Commingling) for every season with both figures published.',
    ],
    assumptions: [
      '2019/20 share % is omitted (gap) because standalone Local HK turnover is not transcribed for 2019/20; its verified commingling volume (HK$23.58B) is plotted.',
      'Inbound commingling reflects bets placed via overseas partner operators pooled directly into HKJC’s local pools.',
    ],
    officialSources: [SRC_HKJC_NEWS, SRC_WORLD_POOL_STATS],
  },

  commingle_simulcast_scaling: {
    id: 'commingle_simulcast_scaling',
    lens: 'Commingling & World Pool',
    title: 'Simulcast & World Pool Calendar Expansion vs. Avg Handle / Race',
    provenanceBadge: '100% Verified Official Data',
    objective:
      'Tests a critical wagering-behaviour question: as HKSAR approved expanding simulcast races from 299 (2022/23) to 492 (2025/26), did adding more overseas races dilute betting per race or sustain unit liquidity?',
    howToRead: [
      'Blue & Violet bars (left axis) track official Simulcast race counts and World Pool race counts.',
      'Gold line (right axis, HK$M) plots Total Simulcast Turnover ÷ Simulcast Races — demonstrating that unit handle held firmly around HK$33M–HK$39M/race despite +64.5% race volume expansion.',
    ],
    assumptions: [
      'Restricted to 2022/23–2025/26 where HKJC published exact annual Simulcast and World Pool race counts.',
      '2024/25 marked the first season in which all 12 Hong Kong Group 1 races were integrated into World Pool.',
    ],
    officialSources: [SRC_HKJC_NEWS, SRC_WORLD_POOL_STATS, SRC_WORLD_POOL_FIXTURES],
  },

  commingle_world_pool_records: {
    id: 'commingle_world_pool_records',
    lens: 'Commingling & World Pool',
    title: 'Official Top 5 World Pool Single-Race Turnover Records',
    provenanceBadge: '100% Verified World Pool Records',
    objective:
      'Highlights which global Group 1 races achieve peak international pari-mutuel liquidity — notably revealing the massive "Hong Kong Star Effect" when top HK horses (Ka Ying Rising, Wellington) travel overseas.',
    howToRead: [
      'Horizontal bars plot exact single-race World Pool turnover in HK$ millions published by worldpool.hkjc.com.',
      'Notice how Randwick’s 2025 The Everest (HK$83.02M) shattered the prior Ascot record by +25.4% when Hong Kong champion Ka Ying Rising competed.',
    ],
    assumptions: [
      'Figures reflect total combined global World Pool turnover on that single race across all participating partner jurisdictions.',
    ],
    officialSources: [SRC_WORLD_POOL_STATS, SRC_WORLD_POOL_FIXTURES],
  },

  attendance_crowd_vs_spend: {
    id: 'attendance_crowd_vs_spend',
    lens: 'Attendance & Betting Duty',
    title: 'On-Course Crowd Rebound vs. Domestic Handle per Attendee',
    provenanceBadge: '100% Verified Official Data',
    objective:
      'Reveals a major post-pandemic behavioural divergence: total racecourse attendance rebounded +49.4% (1.221M → 1.824M, powered by 401,259 tourists in 2025/26), while Local HK turnover per attendee fell from HK$85.2K to HK$50.8K.',
    howToRead: [
      'Turf Green bars (left axis, Millions) show total combined Sha Tin + Happy Valley seasonal attendance.',
      'Gold line (right axis, HK$K) divides total Local HK Customer Turnover by seasonal Attendance — a proxy for domestic wagering intensity per racecourse visit.',
    ],
    assumptions: [
      'Domestic Handle per Attendee is a macro ratio (Total Local HK Handle ÷ On-Course Attendance); it includes off-course/digital domestic bets and therefore measures overall domestic spend intensity relative to physical crowd size, not strictly cash wagered on-course.',
      'Plotted for 2022/23–2025/26 where official full-season attendance figures are published.',
    ],
    officialSources: [SRC_HKJC_NEWS, SRC_HKJC_ANNUAL],
  },

  attendance_duty_divergence: {
    id: 'attendance_duty_divergence',
    lens: 'Attendance & Betting Duty',
    title: 'Fiscal Decoupling: HKJC Total Handle vs. HK IRD Horse Race Betting Duty',
    provenanceBadge: '100% Verified HKJC + HK IRD Data',
    objective:
      'Provides independent government-verified proof of the shift from domestic to cross-border wagering: HK IRD betting duty fell -11.3% (HK$14.41B in FY21/22 → HK$12.78B in FY24/25) even as HKJC total handle stayed near record levels.',
    howToRead: [
      'Blue bars (left axis, HK$B) plot actual Horse Race Betting Duty collected by the Hong Kong Inland Revenue Department (IRD).',
      'Gold line (right axis, %) plots Effective Duty-to-Total-Turnover Ratio (IRD Duty ÷ HKJC Total Turnover), declining as 0%-dutiable overseas commingling captures a larger share of total handle.',
    ],
    assumptions: [
      'HK IRD reports on the HKSAR fiscal year (April–March), whereas HKJC reports on the racing season (September–July); year-over-year directional trends remain directly aligned.',
      'FY2019/20 (not transcribed) and FY2025/26 (pending IRD publication) are omitted cleanly rather than estimated.',
    ],
    officialSources: [SRC_IRD, SRC_HKJC_ANNUAL],
  },

  attendance_duty_brackets: {
    id: 'attendance_duty_brackets',
    lens: 'Attendance & Betting Duty',
    title: 'Statutory HK Horse Racing Betting Duty Structure',
    provenanceBadge: '100% Verified HK IRD Ordinance',
    objective:
      'Explains the statutory tax mechanics behind the fiscal divergence chart: why a HK$1B shift from domestic local bets to overseas inbound commingling leaves HKJC headline turnover unchanged while reducing HKSAR betting duty.',
    howToRead: [
      'Local bets on local HK races pay progressive rates of 72.5% to 75.0% on Net Stake Receipts.',
      'Local bets on overseas simulcast races pay a flat 72.5% on Net Stake Receipts.',
      'Non-local inbound commingling bets on HK races are 0% (not chargeable to HK betting duty).',
    ],
    assumptions: [
      'Net Stake Receipts = Total bets minus total dividends and rebates (per Betting Duty Amendment Ordinance 2006).',
    ],
    officialSources: [SRC_IRD],
  },

  marquee_handle_ranking: {
    id: 'marquee_handle_ranking',
    lens: 'Verified Marquee Racedays',
    title: 'Verified Marquee Single-Raceday Total Turnover Benchmarks',
    provenanceBadge: '100% Verified Published Actuals',
    objective:
      'Compares actual reported turnover across Hong Kong’s premier flagship fixtures (Chinese New Year, FWD Champions Day, LONGINES HKIR, BMW HK Derby, HKSAR Reunification Day, Opening Day, and Royal Ascot World Pool) to track event-level demand trends.',
    howToRead: [
      'Bars rank verified actual single-meeting turnovers in HK$ billions (note Royal Ascot 2025 reflects its 5-day World Pool cumulative total of HK$1.574B).',
      'Compare multi-year entries of the same fixture (e.g., HKIR 2022–2026 or CNY 2025–2026) to spot headline stability vs. commingling share shifts.',
    ],
    assumptions: [
      'Only fixtures with explicitly verified public turnover reports are included; unreported regular meetings are not fabricated.',
      'Some fixtures report exact rounded press milestones (e.g., "exceeded HK$1.70B" for 2025 BMW HK Derby) — exact context is preserved in the notes column.',
    ],
    officialSources: [SRC_HKJC_NEWS, SRC_WORLD_POOL_STATS, SRC_LOCAL_RESULTS],
  },

  marquee_commingle_records: {
    id: 'marquee_commingle_records',
    lens: 'Verified Marquee Racedays',
    title: 'Verified Single-Meeting Commingling Records & Share %',
    provenanceBadge: '100% Verified Published Actuals',
    objective:
      'Demonstrates the rapid acceleration of global commingling on marquee days — crossing HK$500M in a single meeting for the first time at CNY 2025 (HK$510.4M) and breaking records again at CNY 2026 (HK$523.56M) and HKIR 2026 (HK$511.9M, 31.5% of total day handle).',
    howToRead: [
      'Gold bars (left axis, HK$M) plot exact single-meeting commingling turnover.',
      'Turf Green markers/line (right axis, %) show commingling’s share of that day’s total turnover — jumping from 25.3% at HKIR 2023 to 31.5% at HKIR 2026.',
    ],
    assumptions: [
      'Only marquee meetings where HKJC publicly disclosed both exact total handle and exact commingling handle are plotted.',
    ],
    officialSources: [SRC_HKJC_NEWS, SRC_WORLD_POOL_STATS],
  },

  custom_lab_overview: {
    id: 'custom_lab_overview',
    lens: 'Custom Raw Data Lab',
    title: 'Bring-Your-Own Real Data Granular Analyzer',
    provenanceBadge: '100% User-Uploaded Raw Data',
    objective:
      'Provides a clean, zero-fake-data environment to analyze granular racemeeting, individual race, horse class, and 14-pool turnover whenever you upload your own real CSV or JSON export (e.g., from a commercial vendor like Renavon/Horsorion or personal race-day logs).',
    howToRead: [
      'Download the CSV template to see supported columns (date, venue, raceNo, horseClass, totalTurnoverHKD, localHkTurnoverHKD, commingleTurnoverHKD, and WIN..JKC_TNC pools).',
      'All charts in this tab remain completely empty until you drop in a file — ensuring zero estimated numbers ever enter the dashboard.',
    ],
    assumptions: [
      'Files are parsed strictly client-side in your browser and never uploaded to any external server.',
      'Pool charts appear automatically only if your uploaded file contains non-zero betting pool columns.',
    ],
    officialSources: [SRC_LOCAL_RESULTS, SRC_HKJC_NEWS],
  },
};
