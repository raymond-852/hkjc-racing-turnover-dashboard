# HKJC Racing Turnover Monitor

An interactive multi-perspective wagering analytics dashboard for monitoring Hong Kong Jockey Club (HKJC) racemeeting turnover across **betting pools, horse classes, race sequences, overseas simulcasts, and commingling / World Pool channels** (`2023/24 – 2026/27 YTD`).

## Analytical Perspectives

1. **Executive & Season YoY Overview** — Season-over-season cumulative turnover pacing, monthly channel composition vs. Avg/Race liquidity, verified HKJC macro benchmarks, and dynamically computed **Betting Behaviour Shift Signals**.
2. **Betting Pool Mix & Exotic Shift** — Two-level hierarchy spanning **4 Behavioural Tiers** (`Core Straight`, `Pair`, `Single-Race Exotics`, `Multi-Leg & Challenges`) drilling down to **14 official HKJC pools** (`WIN`, `PLA`, `QIN`, `QPL`, `FCT`, `TCE`, `TRI`, `QTT/F4 Merged`, `DBL`, `TBL`, `D-T`, `T-T`, `6UP`, `JKC/TNC`), plus Pool Momentum Matrix and Marquee/Jackpot snowball lift.
3. **Race & Horse Class Breakdown** — Turnover volume vs. per-race depth across `Group 1–3`, `Class 1–5`, `Griffin`, and `Simulcast` races, **Field-Size Elasticity** (7–14 starters vs. handle & exotic share), within-meeting race sequence build-up (`R1 → R11`), and **Turf vs. AWT × Distance Band** liquidity heatmap.
4. **Commingle & Simulcast / World Pool** — Structural divergence between domestic HK handle and surging inbound commingling (`23.7% → 27.1%+` of local handle), simulcast/World Pool race expansion (`368 → 492` races), host jurisdiction breakdown, and flagship World Pool fixture leaderboard.
5. **Racemeeting Drill-Down Explorer** — Searchable, sortable ledger with venue-baseline variance badges and 3-level interactive drill-down (`Meeting → Race-by-Race → 14-Pool Breakdown`), plus one-click CSV export and an in-browser CSV/JSON uploader for ad-hoc raw files.

## Hybrid Data Pipeline & Provenance

- **Live Race-Day Collection (`scripts/fetch_hkjc_live.py`)**: Scheduled via `.github/workflows/collect-hkjc.yml` on HKJC race days to snapshot live closing pool investments & race cards from HKJC's GraphQL endpoint (`info.cld.hkjc.com/graphql/base/`). Captured records are tagged `Live GraphQL`.
- **Verified Official Benchmarks (`data/benchmarks/hkjc_verified_seasons.json`)**: Official HKJC season-end macro anchors for `2023/24` (HK$134.75B), `2024/25` (HK$138.85B), and `2025/26` (HK$143.31B).
- **Reconciliation ETL (`scripts/build_dataset.py` & `scripts/verify_dataset.py`)**: Zero-dependency Python ETL that merges live snapshots with macro-reconciled historical series and verifies exact equality across `Pool → Race → Meeting → Season` hierarchies.

## Local Development

```bash
# Install frontend dependencies
npm install

# Rebuild & verify compiled JSON datasets in public/data/
npm run data:build

# Start interactive dev server
npm run dev

# Build production bundle
npm run build
```
