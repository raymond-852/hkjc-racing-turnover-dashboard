# HKJC Racing Turnover Monitor (100% Verified Real Public Data)

An interactive analytics dashboard tracking **8 seasons (`2018/19 – 2025/26`)** of Hong Kong Jockey Club (HKJC) horse racing wagering behaviour using **strictly verified official public data** from HKJC Annual Reports, HKJC Season-End Press Releases, HKJC World Pool Statistics, and Hong Kong Inland Revenue Department (IRD) Annual Reports — **with zero synthetic, modeled, or estimated numbers**.

## Five Analytical Views

1. **8-Season Channel Shift (`2018/19 – 2025/26`)** — Official season-by-season total handle, YoY growth, structural divergence between cooling domestic HK local handle (`HK$106.90B → HK$92.71B`) and surging global channels, empirical behavioural shift signals, and complete verified ledger (`N/A` where unpublished).
2. **Commingling & World Pool Expansion** — Inbound commingling surge (`HK$18.90B → HK$34.40B`, rising from `15.7%` to `27.1%` of local handle), Simulcast & World Pool race expansion (`299 → 492` races) vs. resilient Avg Handle per Simulcast Race, global World Pool milestones, and official **Top 5 World Pool Single-Race Records**.
3. **Attendance, Tourism & HK IRD Betting Duty Divergence** — Post-COVID crowd rebound (`1.221M → 1.824M`, `401,259` tourists) vs. falling Domestic Handle per Attendee, plus independent fiscal confirmation via **HK IRD Horse Race Betting Duty** (`HK$14.41B → HK$12.78B`) alongside the statutory `72.5%–75.0%` vs. `0%` non-local commingling duty schedule.
4. **Verified Marquee Racedays** — Actual published single-meeting turnovers, commingling records (`CNY 2026 HK$523.56M`, `HKIR 2026 HK$511.9M / 31.5%`), and attendance across Hong Kong's flagship fixtures.
5. **Custom Raw Data Lab** — Clean, intentionally blank bring-your-own CSV/JSON analyzer (100% client-side) for granular racemeeting, race, horse-class, and 14-pool files from commercial feeds or personal logs.

## Interactive Features
- **Click-to-Enlarge Chart Lightbox (`⤢` or double-click)** with interactive zoom/pan sliders and 2× PNG download on every chart.
- **`(i) Info` Pop-up Modal** on every chart and major table documenting Chart Objective, How to Read, Scope Boundaries, and direct clickable links to official HKJC / World Pool / HK IRD websites.
- Light/Dark HKJC Turf & Gold executive theme + one-click CSV exports.

## Local Development

```bash
npm install
npm run data:verify
npm run dev
npm run build
```
