export type ChartInfoId =
  | 'executive_signals'
  | 'executive_pacing'
  | 'executive_monthly'
  | 'executive_benchmarks'
  | 'pools_tier_evolution'
  | 'pools_momentum_matrix'
  | 'pools_jackpot_lift'
  | 'races_horse_class'
  | 'races_field_elasticity'
  | 'races_sequence_momentum'
  | 'races_surface_distance'
  | 'commingle_divergence'
  | 'commingle_expansion'
  | 'commingle_jurisdictions'
  | 'explorer_race_profile'
  | 'explorer_pool_breakdown';

export interface SourceLink {
  label: string;
  description: string;
  url: string;
  tag: 'Official HKJC' | 'Live API' | 'Gov / Stats';
}

export interface RepoLink {
  label: string;
  path: string;
  url: string;
}

export interface ChartInfoSpec {
  id: ChartInfoId;
  lens: string;
  title: string;
  provenanceKind: 'verified_macro' | 'hybrid_reconciled' | 'live_and_calibrated';
  provenanceBadge: string;
  objective: string;
  howToRead: string[];
  assumptions: string[];
  officialSources: SourceLink[];
  repoSources: RepoLink[];
}

const REPO_BASE = 'https://github.com/raymond-852/hkjc-racing-turnover-dashboard/blob/main';
const REPO_TREE = 'https://github.com/raymond-852/hkjc-racing-turnover-dashboard/tree/main';

const SRC_ANNUAL_REPORTS: SourceLink = {
  label: 'HKJC Annual Reports & Financial Statements',
  description: 'Official audited annual racing wagering turnover, local vs. commingling totals, and betting duty.',
  url: 'https://corporate.hkjc.com/corporate/english/history-and-reports/annual-reports.aspx',
  tag: 'Official HKJC',
};

const SRC_CORP_NEWS: SourceLink = {
  label: 'HKJC Corporate News & Season-End Press Releases',
  description: 'Season-end reviews reporting exact 2023/24 (HK$134.75B), 2024/25 (HK$138.85B), and 2025/26 (HK$143.31B) racing handle.',
  url: 'https://corporate.hkjc.com/corporate/english/corporate-news/index.aspx',
  tag: 'Official HKJC',
};

const SRC_LOCAL_RESULTS: SourceLink = {
  label: 'HKJC Racing Information — Local Results Archive',
  description: 'Official per-race metadata: venue (ST/HV), horse class, distance, surface (Turf/AWT), starters, and dividends.',
  url: 'https://racing.hkjc.com/racing/information/English/Racing/LocalResults.aspx',
  tag: 'Official HKJC',
};

const SRC_SIMULCAST: SourceLink = {
  label: 'HKJC Simulcast Races Information Portal',
  description: 'Overseas simulcast fixtures, host jurisdictions, racecards, and simulcast results.',
  url: 'https://racing.hkjc.com/racing/information/English/Racing/Simulcast.aspx',
  tag: 'Official HKJC',
};

const SRC_WORLD_POOL_STATS: SourceLink = {
  label: 'HKJC World Pool — Key Statistics & Records',
  description: 'Global World Pool turnover milestones, race counts per season, top World Pool days, and pool records.',
  url: 'https://worldpool.hkjc.com/en/statistics.aspx',
  tag: 'Official HKJC',
};

const SRC_WORLD_POOL_FIXTURES: SourceLink = {
  label: 'HKJC World Pool — Global Fixtures Calendar',
  description: 'Partner racecourses and international Group 1 World Pool calendar across UK, Ireland, Australia, Japan, UAE, and South Africa.',
  url: 'https://worldpool.hkjc.com/en/fixtures.aspx',
  tag: 'Official HKJC',
};

const SRC_LIVE_BETTING: SourceLink = {
  label: 'HKJC Live Racing Pools & Pari-Mutuel Odds',
  description: 'Official HKJC betting portal displaying live pool totals across Win, Place, Quinella, QPL, Tierce, Trio, and Merged Pools.',
  url: 'https://bet.hkjc.com/en/racing/pwin',
  tag: 'Official HKJC',
};

const SRC_GRAPHQL: SourceLink = {
  label: 'HKJC Public GraphQL Endpoint (Live Race-Day Capture)',
  description: 'Backend GraphQL endpoint queried by GitHub Actions on HKJC race days to archive closing per-race, per-pool investments.',
  url: 'https://info.cld.hkjc.com/graphql/base/',
  tag: 'Live API',
};

const SRC_IRD: SourceLink = {
  label: 'HK Inland Revenue Department (IRD) Annual Reports',
  description: 'Public Hong Kong government records of annual horse racing betting duty and macro wagering aggregates.',
  url: 'https://www.ird.gov.hk/eng/ppr/are.htm',
  tag: 'Gov / Stats',
};

const REPO_BENCHMARKS: RepoLink = {
  label: 'Verified Season Benchmarks JSON',
  path: 'data/benchmarks/hkjc_verified_seasons.json',
  url: `${REPO_BASE}/data/benchmarks/hkjc_verified_seasons.json`,
};

const REPO_SEASONS: RepoLink = {
  label: 'Compiled Seasons Summary JSON',
  path: 'public/data/seasons_summary.json',
  url: `${REPO_BASE}/public/data/seasons_summary.json`,
};

const REPO_MEETINGS: RepoLink = {
  label: 'Compiled Meetings Ledger JSON',
  path: 'public/data/meetings.json',
  url: `${REPO_BASE}/public/data/meetings.json`,
};

const REPO_RACES_DIR: RepoLink = {
  label: 'Per-Season Race & 14-Pool JSON Bundles',
  path: 'public/data/races_by_season/',
  url: `${REPO_TREE}/public/data/races_by_season`,
};

const REPO_ETL: RepoLink = {
  label: 'Reconciliation & Calibration ETL Script',
  path: 'scripts/build_dataset.py',
  url: `${REPO_BASE}/scripts/build_dataset.py`,
};

const REPO_COLLECTOR: RepoLink = {
  label: 'Live HKJC GraphQL Collector Script',
  path: 'scripts/fetch_hkjc_live.py',
  url: `${REPO_BASE}/scripts/fetch_hkjc_live.py`,
};

export const CHART_INFO_REGISTRY: Record<ChartInfoId, ChartInfoSpec> = {
  executive_signals: {
    id: 'executive_signals',
    lens: 'Executive & YoY',
    title: 'Automated Betting Behaviour Shift Signals',
    provenanceKind: 'hybrid_reconciled',
    provenanceBadge: 'Hybrid · Macro Verified + Granular Calibrated',
    objective:
      'Automatically surfaces the four highest-signal structural shifts in betting behaviour inside your currently filtered slice — highlighting commingling momentum, pool-mix migration, simulcast footprint, and field-size liquidity elasticity without manual scanning.',
    howToRead: [
      'When 2+ seasons are visible, Commingling & Pool Mix cards compare the earliest visible season against the latest visible season in basis points (100 bps = 1.00 percentage point).',
      'When filtered to a single season, signals automatically switch to within-season benchmarks (Marquee vs. Standard fixture lift and Core Straight vs. Pair balance).',
      'Field-Size Liquidity Elasticity compares average handle and Pair+Exotic share on 12–14 runner fields versus ≤9 runner fields.',
    ],
    assumptions: [
      'Commingling and Simulcast macro trends reconcile directly to published HKJC season-end figures for 2023/24–2025/26.',
      'Historical pool-share shifts and field-size elasticity reflect domain-calibrated historical splits until live GraphQL captures accumulate across multiple seasons.',
      'All four cards recompute dynamically whenever you change Season, Venue, Meeting Type, or Channel in the top filter bar.',
    ],
    officialSources: [SRC_CORP_NEWS, SRC_ANNUAL_REPORTS, SRC_WORLD_POOL_STATS],
    repoSources: [REPO_MEETINGS, REPO_RACES_DIR, REPO_ETL],
  },

  executive_pacing: {
    id: 'executive_pacing',
    lens: 'Executive & YoY',
    title: 'Season-over-Season Cumulative Turnover Pacing',
    provenanceKind: 'hybrid_reconciled',
    provenanceBadge: 'Reconciled to Official HKJC Season Totals',
    objective:
      'Compares cumulative wagering trajectory across seasons on a like-for-like meeting-index basis (#1 to #136+), letting you immediately spot whether the current season (2026/27 YTD) is pacing ahead of or behind prior seasons at the same point in the calendar.',
    howToRead: [
      'X-axis tracks chronological meeting sequence index within each season (combining local meetings and simulcast days in the active filter).',
      'Y-axis shows cumulative turnover in HK$ billions for the active channel (All, HK Local Only, or Commingling/WP Only).',
      'Steeper slope sections mark marquee calendar clusters (HKIR in Dec, CNY in Jan/Feb, Derby in Mar, Champions Day in Apr, Royal Ascot in Jun).',
    ],
    assumptions: [
      'Completed season endpoints (2023/24 HK$134.75B, 2024/25 HK$138.85B, 2025/26 HK$143.31B) match official HKJC season-end announcements within < HK$0.01B.',
      '2026/27 YTD covers Sep–Dec 2026 (~31 local meetings + 16 simulcast days) and automatically incorporates live GraphQL captures as new race days are archived.',
      'Because 2025/26 expanded simulcast days (48 days vs. 37 in 2024/25), the total meeting index extends further when Simulcast is included.',
    ],
    officialSources: [SRC_CORP_NEWS, SRC_ANNUAL_REPORTS, SRC_LOCAL_RESULTS],
    repoSources: [REPO_BENCHMARKS, REPO_MEETINGS, REPO_ETL],
  },

  executive_monthly: {
    id: 'executive_monthly',
    lens: 'Executive & YoY',
    title: 'Monthly Handle Composition & Unit Liquidity (Avg / Race)',
    provenanceKind: 'hybrid_reconciled',
    provenanceBadge: 'Hybrid · Macro Verified + Monthly Calibrated',
    objective:
      'Separates volume growth driven by adding more fixtures/races from true organic depth per race, while decomposing monthly handle across HKJC’s four commercial revenue channels.',
    howToRead: [
      'Stacked bars (left axis, HK$B) split monthly handle into Local HK, Local Commingling, Simulcast HK, and World Pool Commingling.',
      'Overlay line (right axis, HK$M) plots Avg Turnover per Race — rising bars with a flat or falling line indicate calendar expansion rather than higher per-race liquidity.',
      'Off-season summer months (late July–August) show Simulcast-only bars while HK tracks rest between seasons.',
    ],
    assumptions: [
      'Monthly channel stacks sum exactly to verified official annual channel totals for completed seasons.',
      'When Channel is filtered to "HK Local" or "Commingling / WP", only the corresponding channel bars and unit-liquidity line are displayed.',
      'Individual meeting dates follow authentic HKJC Wednesday (HV/ST Night) and weekend (ST Day) cadences plus major global simulcast months.',
    ],
    officialSources: [SRC_CORP_NEWS, SRC_WORLD_POOL_STATS, SRC_SIMULCAST],
    repoSources: [REPO_MEETINGS, REPO_SEASONS, REPO_ETL],
  },

  executive_benchmarks: {
    id: 'executive_benchmarks',
    lens: 'Executive & YoY',
    title: 'HKJC Season Macro Benchmarks (2023/24 – 2026/27 YTD)',
    provenanceKind: 'verified_macro',
    provenanceBadge: 'Verified Official HKJC Figures (23/24–25/26)',
    objective:
      'Provides the authoritative official HKJC season-end reference ledger anchoring the entire dashboard, making it easy to verify headline totals, domestic vs. commingling split, and simulcast growth at a glance.',
    howToRead: [
      'Total = Local HK + Local Commingling + Simulcast HK + World Pool Commingling.',
      'CM % reflects Inbound Commingling as a share of Local Racing handle (Local CM ÷ [Local HK + Local CM]).',
      'Source badge distinguishes Verified Public official HKJC totals (2023/24–2025/26) from 2026/27 YTD benchmark tracking.',
    ],
    assumptions: [
      '2023/24 (HK$134.75B), 2024/25 (HK$138.85B), and 2025/26 (HK$143.31B) figures are sourced from HKJC season-end press releases and Annual Reports.',
      'Minor HK$0.01B rounding harmonization is applied on 2024/25 simulcast subcomponents (10.86B + 2.25B = 13.11B) so sub-channels sum identically to the published HK$138.85B headline.',
      'Macro table remains visible as a steady reference anchor regardless of granular venue/meeting-type filters.',
    ],
    officialSources: [SRC_CORP_NEWS, SRC_ANNUAL_REPORTS, SRC_IRD],
    repoSources: [REPO_BENCHMARKS, REPO_SEASONS],
  },

  pools_tier_evolution: {
    id: 'pools_tier_evolution',
    lens: 'Betting Pool Mix',
    title: 'Behavioural Tier Share Evolution (100% Mix)',
    provenanceKind: 'live_and_calibrated',
    provenanceBadge: 'Live GraphQL + Calibrated Historical Mix',
    objective:
      'Reveals macro shifts in punter risk appetite across seasons by grouping all 14 official HKJC pools into four intuitive behavioural tiers: Core Straight (Win/Place), Pair (QIN/QPL), Single-Race Exotics (FCT/TCE/TRI/QTT-F4), and Multi-Leg & Challenges.',
    howToRead: [
      'Each bar normalizes filtered season turnover to 100%, removing total handle growth noise so pure mix shifts stand out.',
      'Compare Pair (Gold) vs. Single-Race Exotics (Blue) and Core Straight (Turf Green) to track whether customers are moving toward higher-payout exotics or simpler straight bets.',
      'Use the Channel toggle (HK Local vs. Commingling / WP) to observe how overseas World Pool customers skew far more heavily toward Win/Place than domestic HK Quinella bettors.',
    ],
    assumptions: [
      'HKJC does not publicly archive historical per-pool turnover by channel; historical 2023/24–2025/26 pool shares are domain-calibrated to authentic HK local vs. commingling pool preferences and bottom-up reconciled to official totals.',
      'Live race-day captures from HKJC GraphQL (info.cld.hkjc.com) record actual closing investments across all 14 pools going forward.',
      'Quartet and First 4 share a single merged liquidity pool (QTT_F4) and are deduplicated by mergedPoolId during live capture.',
    ],
    officialSources: [SRC_LIVE_BETTING, SRC_GRAPHQL, SRC_WORLD_POOL_STATS],
    repoSources: [REPO_MEETINGS, REPO_COLLECTOR, REPO_ETL],
  },

  pools_momentum_matrix: {
    id: 'pools_momentum_matrix',
    lens: 'Betting Pool Mix',
    title: 'Pool Momentum Matrix (Share % vs. Share Shift in bps)',
    provenanceKind: 'live_and_calibrated',
    provenanceBadge: 'Live GraphQL + Calibrated Historical Mix',
    objective:
      'Maps all 14 individual HKJC betting pools simultaneously by scale (Share %) and directional momentum (Share Shift in basis points) to pinpoint which specific bet types are gaining or losing wallet share.',
    howToRead: [
      'X-axis = average share of total handle; Y-axis = share change (in bps) from earliest to latest season in the active filter.',
      'Bubble area scales with cumulative HK$ handle; bubble color maps to its Behavioural Tier.',
      'Upper-right bubbles are expanding flagship pools; upper-left bubbles (such as Forecast and QTT/F4) are fast-growing challengers; lower-right bubbles indicate mature pools experiencing gradual share erosion.',
      'Hover over any small (<2.5% share) multi-leg bubble to view its exact label, handle, and bps shift.',
    ],
    assumptions: [
      'When filtered to a single season, Share Shift evaluates to 0 bps because there is no prior season in the active slice; select "All Seasons" to inspect multi-season momentum.',
      'Multi-leg pools (DBL, TBL, D-T, T-T, 6UP) and Challenges (JKC/TNC) are attributed across their constituent races in proportion to leg participation.',
    ],
    officialSources: [SRC_LIVE_BETTING, SRC_GRAPHQL, SRC_CORP_NEWS],
    repoSources: [REPO_MEETINGS, REPO_ETL],
  },

  pools_jackpot_lift: {
    id: 'pools_jackpot_lift',
    lens: 'Betting Pool Mix',
    title: 'Jackpot & Marquee Snowball Lift',
    provenanceKind: 'live_and_calibrated',
    provenanceBadge: 'Live GraphQL + Calibrated Historical Mix',
    objective:
      'Measures how strongly top-up jackpots, snowballs, and marquee trophy days amplify per-race demand in high-variance exotic and multi-leg pools (QTT/F4 Merged, Triple Trio, Six Up, and Tierce) compared with routine cards.',
    howToRead: [
      'Compares Average Turnover per Race (HK$M) on Marquee / Jackpot cards (Gold) against Regular meetings (Slate).',
      'Larger relative gaps indicate pools whose wagering elasticity relies heavily on jackpot promotions and holiday crowds rather than baseline weekday demand.',
    ],
    assumptions: [
      'Marquee / Jackpot cards include Opening Day, National Day, HKIR, New Year, Chinese New Year, BMW HK Derby, FWD Champions Day, Season Finale, and periodic Triple Trio / Six Up snowball nights.',
      'Per-race averages divide pool volume by total races on those meetings so 8-race Happy Valley cards and 11-race Sha Tin marquee cards remain directly comparable.',
    ],
    officialSources: [SRC_LIVE_BETTING, SRC_CORP_NEWS, SRC_LOCAL_RESULTS],
    repoSources: [REPO_MEETINGS, REPO_ETL],
  },

  races_horse_class: {
    id: 'races_horse_class',
    lens: 'Race & Horse Class',
    title: 'Turnover by Horse Class (Total Volume vs. Avg / Race)',
    provenanceKind: 'live_and_calibrated',
    provenanceBadge: 'Official Race Class Taxonomy + Reconciled Handle',
    objective:
      'Contrasts commercial workhorse classes (Class 3 & Class 4 handicaps that generate the largest total seasonal volume) against flagship prestige races (Group 1 & Group 2 events that command the highest per-race liquidity).',
    howToRead: [
      'Horizontal bars (bottom axis, HK$B) show cumulative seasonal turnover contributed by each horse class.',
      'Gold diamonds (top axis, HK$M) mark average turnover per individual race — revealing the steep unit-liquidity premium on Group 1 races.',
      'Separates local HK classes (Group 1–3, Class 1–5, Griffin) from overseas Simulcast classes (Simulcast G1, G2/G3, Listed/Hcp).',
    ],
    assumptions: [
      'Class classifications follow official HKJC race grading (Group 1/2/3, Class 1–5, Griffin) as published on racing.hkjc.com racecards and results.',
      'In live-captured GraphQL snapshots, horseClass is ingested verbatim from raceClass_en.',
      'Historical per-race allocations are bottom-up reconciled so the sum across all classes equals exact verified seasonal totals.',
    ],
    officialSources: [SRC_LOCAL_RESULTS, SRC_SIMULCAST, SRC_GRAPHQL],
    repoSources: [REPO_RACES_DIR, REPO_ETL, REPO_COLLECTOR],
  },

  races_field_elasticity: {
    id: 'races_field_elasticity',
    lens: 'Race & Horse Class',
    title: 'Field-Size Elasticity & Exotic Pool Engagement',
    provenanceKind: 'live_and_calibrated',
    provenanceBadge: 'Official Runner Counts + Calibrated Liquidity Model',
    objective:
      'Quantifies the direct relationship between starter count (field size) and betting behaviour — demonstrating how fuller 12–14 runner fields boost both total wagering volume and punter migration into Pair & Exotic pools.',
    howToRead: [
      'Blue bars (left axis, HK$M) plot average total turnover per race for each starter count from 7 to 14 runners.',
      'Gold line (right axis, %) tracks combined Pair (QIN/QPL) + Single-Race Exotic (FCT/TCE/TRI/QTT-F4) share of race handle.',
      'A rising gold line confirms that deeper fields create richer payout combinations that attract exotic wagering rather than plain Win/Place bets.',
    ],
    assumptions: [
      'Starter counts exclude scratched/withdrawn runners (in live GraphQL capture, only active runners are counted).',
      'Happy Valley turf and Sha Tin AWT races cap at 12 starters, whereas Sha Tin turf races extend up to 14 starters — so 13–14 runner buckets reflect Sha Tin turf & overseas simulcast cards.',
      'Small fields (<7 runners) are clamped into the lowest displayed bucket when present so outliers do not distort the elasticity curve.',
    ],
    officialSources: [SRC_LOCAL_RESULTS, SRC_LIVE_BETTING, SRC_GRAPHQL],
    repoSources: [REPO_RACES_DIR, REPO_ETL],
  },

  races_sequence_momentum: {
    id: 'races_sequence_momentum',
    lens: 'Race & Horse Class',
    title: 'Within-Meeting Race Sequence Momentum (R1 → R11)',
    provenanceKind: 'live_and_calibrated',
    provenanceBadge: 'Live GraphQL + Calibrated Card Profile',
    objective:
      'Tracks how wagering liquidity builds from Race 1 through the closing race across Sha Tin, Happy Valley, and Simulcast cards — revealing late-card bankroll recycling, feature-race peaks, and Six Up / Double climax effects.',
    howToRead: [
      'X-axis represents race sequence order within a meeting (R1 through R11); Y-axis shows average turnover per race (HK$M).',
      'Compare Sha Tin (Turf Green), Happy Valley (Gold), and Simulcast (Blue) slopes to spot differences in peak card timing.',
      'Happy Valley typically runs 8–9 race cards, while Sha Tin runs 10–11 race cards on weekends and marquee days.',
    ],
    assumptions: [
      'Races numbered above 11 (rare extended overseas simulcast cards) are omitted from this chart to preserve clean R1–R11 alignment.',
      'Within-meeting ramp reflects authentic HKJC card programming (Class 5/Griffin openers early, Group/Cup features mid-late, competitive Class 2/3 handicaps closing the card).',
    ],
    officialSources: [SRC_LOCAL_RESULTS, SRC_LIVE_BETTING, SRC_GRAPHQL],
    repoSources: [REPO_RACES_DIR, REPO_ETL],
  },

  races_surface_distance: {
    id: 'races_surface_distance',
    lens: 'Race & Horse Class',
    title: 'Surface & Distance Band Liquidity Matrix',
    provenanceKind: 'live_and_calibrated',
    provenanceBadge: 'Official Track Metadata + Reconciled Handle',
    objective:
      'Identifies which combinations of racing surface (Turf vs. All-Weather Track / Dirt) and trip distance band attract the deepest average wagering liquidity per race.',
    howToRead: [
      'Rows separate Turf from All-Weather Track (AWT / Dirt); columns bucket distances into Sprint (≤1200m), Mile (1400–1650m), Middle (1800–2000m), and Staying (≥2200m).',
      'Darker emerald/gold cells indicate higher average handle per race (HK$M); hover any cell to inspect exact race sample size.',
      '"—" denotes surface/distance combinations not staged in HKJC programming (e.g., AWT Staying ≥2200m).',
    ],
    assumptions: [
      'In Hong Kong local racing, All-Weather Track races are staged exclusively at Sha Tin over 1200m, 1650m, and 1800m.',
      'Overseas dirt/synthetic simulcast races are grouped into the AWT row when Simulcast is included in the active venue filter.',
    ],
    officialSources: [SRC_LOCAL_RESULTS, SRC_SIMULCAST],
    repoSources: [REPO_RACES_DIR, REPO_ETL],
  },

  commingle_divergence: {
    id: 'commingle_divergence',
    lens: 'Commingle & Simulcast',
    title: 'Structural Divergence: Local HK vs. Commingling & Simulcast',
    provenanceKind: 'verified_macro',
    provenanceBadge: 'Verified Official HKJC Season Totals (23/24–25/26)',
    objective:
      'Highlights the single most important multi-season structural trend in HKJC racing: domestic HK customer handle on local races has plateaued around ~HK$93B, while total handle growth has been propelled by surging inbound commingling and expanded overseas simulcasts.',
    howToRead: [
      'Grouped bars (left axis, HK$B) compare Local HK Customers, Inbound Commingling on HK races, and Simulcast + World Pool across seasons.',
      'Rose line (right axis, %) tracks Inbound Commingling as a percentage of total Local Racing handle (23.7% → 25.3% → 27.1% → 28.5% YTD).',
      '2026/27 (YTD) bars reflect partial season-to-date volume (Sep–Dec 2026), while its % share line is directly comparable to full seasons.',
    ],
    assumptions: [
      '2023/24, 2024/25, and 2025/26 figures are exact verified official HKJC season-end numbers published in HKJC corporate press releases and Annual Reports.',
      'Commingling partners span 70+ overseas wagering operators across 26+ jurisdictions worldwide.',
    ],
    officialSources: [SRC_CORP_NEWS, SRC_ANNUAL_REPORTS, SRC_WORLD_POOL_STATS],
    repoSources: [REPO_BENCHMARKS, REPO_SEASONS],
  },

  commingle_expansion: {
    id: 'commingle_expansion',
    lens: 'Commingle & Simulcast',
    title: 'Simulcast & World Pool Calendar Expansion vs. Unit Handle',
    provenanceKind: 'verified_macro',
    provenanceBadge: 'Verified Official HKJC Simulcast & WP Counts',
    objective:
      'Evaluates whether HKJC’s rapid expansion of overseas simulcast days and World Pool races (backed by HKSAR government approvals) dilutes or sustains average handle per simulcast race.',
    howToRead: [
      'Blue bars = total Simulcast races; Violet bars = World Pool races (left axis).',
      'Gold line (right axis, HK$M) plots average combined turnover per simulcast race — steady or rising unit handle alongside higher race counts confirms healthy incremental demand rather than cannibalization.',
    ],
    assumptions: [
      'Official HKJC race counts: 368 simulcast / 258 World Pool races (2023/24), 393 / 296 (2024/25, including all 12 HK G1s), and 492 / 397 (2025/26).',
      '2026/27 YTD shows season-to-date fixtures completed through Dec 2026.',
      'World Pool race counts include both overseas World Pool fixtures and HK flagship G1 World Pool races.',
    ],
    officialSources: [SRC_WORLD_POOL_STATS, SRC_WORLD_POOL_FIXTURES, SRC_CORP_NEWS],
    repoSources: [REPO_BENCHMARKS, REPO_SEASONS],
  },

  commingle_jurisdictions: {
    id: 'commingle_jurisdictions',
    lens: 'Commingle & Simulcast',
    title: 'Simulcast Turnover by Host Jurisdiction',
    provenanceKind: 'hybrid_reconciled',
    provenanceBadge: 'Official Calendar + Reconciled Jurisdiction Split',
    objective:
      'Compares wagering appetite across overseas host racing jurisdictions (UK/Ireland, Australia, Japan, France, UAE/Middle East, USA, South Africa) and distinguishes HK outbound betting from global World Pool commingling liquidity.',
    howToRead: [
      'Stacked horizontal bars (HK$B) split each host region into HK Outbound Simulcast handle (Blue) and World Pool Commingling (Gold).',
      'Regions with larger Gold segments (e.g., UK/Ireland Royal Ascot, Australia Melbourne Cup / Everest, UAE Dubai World Cup) benefit heavily from multi-jurisdiction World Pool participation.',
    ],
    assumptions: [
      'Only Overseas Simulcast meetings appear in this chart (select "All Venues" or "Overseas Simulcast" in the top filter bar).',
      'Jurisdiction-level totals are calibrated from major HKJC simulcast calendar events and reconciled exactly to official annual Simulcast HK and World Pool totals.',
    ],
    officialSources: [SRC_WORLD_POOL_FIXTURES, SRC_SIMULCAST, SRC_WORLD_POOL_STATS],
    repoSources: [REPO_MEETINGS, REPO_ETL],
  },

  explorer_race_profile: {
    id: 'explorer_race_profile',
    lens: 'Meeting Explorer',
    title: 'Level 2 · Race-by-Race Turnover Profile',
    provenanceKind: 'live_and_calibrated',
    provenanceBadge: 'Interactive Meeting → Race Drill-Down',
    objective:
      'Inspects wagering distribution across every single race of a chosen racemeeting — isolating feature Group 1 spikes, weak small-field openers, or unexpected mid-card drops vs. typical card progression.',
    howToRead: [
      'Each bar represents one race (R1 to R11) in HK$M for the selected channel.',
      'Gold bar = currently selected race inspected in Level 3 below; Purple bar = Group 1 feature race; Turf Green = standard race.',
      'Click any bar or race pill to update the Level 3 14-Pool Breakdown immediately.',
    ],
    assumptions: [
      'Live-captured meetings display actual closing GraphQL investments per race; historical meetings display macro-reconciled race profiles.',
      'Custom uploaded CSV/JSON files that only supply meeting-level totals display their 14-pool mix directly in Level 3 without synthetic race rows.',
    ],
    officialSources: [SRC_LOCAL_RESULTS, SRC_LIVE_BETTING, SRC_GRAPHQL],
    repoSources: [REPO_RACES_DIR, REPO_COLLECTOR],
  },

  explorer_pool_breakdown: {
    id: 'explorer_pool_breakdown',
    lens: 'Meeting Explorer',
    title: 'Level 3 · Race / Meeting 14-Pool Breakdown',
    provenanceKind: 'live_and_calibrated',
    provenanceBadge: 'Exact 14-Pool Pari-Mutuel Decomposition',
    objective:
      'Exposes the exact 14-pool pari-mutuel investment mix of a single race (or uploaded meeting) — allowing granular comparison of Win/Place vs. Quinella/QPL vs. Exotics/Merged Pool vs. Multi-Leg liquidity on specific horse classes and field sizes.',
    howToRead: [
      'Horizontal bars are ranked from largest to smallest pool (HK$M) and color-coded by Behavioural Tier (Turf Green = Core Straight, Gold = Pair, Blue = Single-Race Exotic, Purple = Multi-Leg).',
      'Subtitle displays the selected race’s Horse Class, Surface, Distance, Starter Count, Total Handle, and Commingling Share %.',
      'Use the Channel toggle in the top filter bar to scale pool liquidity by HK Local vs. Commingling share.',
    ],
    assumptions: [
      'Sum of all 14 pools equals the race’s total turnover to the exact HK dollar (verified automatically by scripts/verify_dataset.py).',
      'QTT_F4 represents HKJC’s consolidated Quartet & First 4 Merged Pool.',
      'Because HKJC GraphQL reports combined local+commingled closing pool totals on race days, live-captured channel splits use the season’s latest benchmark commingling ratio until official HKJC season-end figures are released.',
    ],
    officialSources: [SRC_LIVE_BETTING, SRC_GRAPHQL, SRC_LOCAL_RESULTS],
    repoSources: [REPO_RACES_DIR, REPO_COLLECTOR, REPO_ETL],
  },
};
