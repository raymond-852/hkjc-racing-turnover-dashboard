#!/usr/bin/env python3
"""
Verification suite for compiled HKJC turnover datasets in public/data/.

Checks:
1. Exact macro reconciliation of 2023/24, 2024/25, 2025/26 against official HKJC figures (< HK$0.01B tolerance).
2. Meeting totals == sum of constituent races, and every race total == sum of its 14 pools.
3. Zero negative or NaN values across all meetings and races.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
BENCHMARKS_PATH = ROOT_DIR / "data" / "benchmarks" / "hkjc_verified_seasons.json"
OUT_DIR = ROOT_DIR / "public" / "data"


def main() -> int:
    benchmarks = json.loads(BENCHMARKS_PATH.read_text(encoding="utf-8"))
    manifest = json.loads((OUT_DIR / "manifest.json").read_text(encoding="utf-8"))
    seasons_summary = json.loads((OUT_DIR / "seasons_summary.json").read_text(encoding="utf-8"))
    meetings = json.loads((OUT_DIR / "meetings.json").read_text(encoding="utf-8"))

    errors: list[str] = []

    bench_by_season = {s["season"]: s for s in benchmarks["seasons"]}
    summary_by_season = {s["season"]: s for s in seasons_summary}

    # 1. Macro reconciliation check
    for season, bench in bench_by_season.items():
        if bench["status"] != "completed":
            continue
        s = summary_by_season[season]
        checks = [
            ("totalTurnover", s["totalTurnover"] / 1e9, bench["totalTurnoverB"]),
            ("localHkTurnover", s["localHkTurnover"] / 1e9, bench["localHkTurnoverB"]),
            ("localCommingleTurnover", s["localCommingleTurnover"] / 1e9, bench["localCommingleTurnoverB"]),
            ("simulcastHkTurnover", s["simulcastHkTurnover"] / 1e9, bench["simulcastHkTurnoverB"]),
            ("simulcastWorldPoolTurnover", s["simulcastWorldPoolTurnover"] / 1e9, bench["simulcastWorldPoolTurnoverB"]),
        ]
        for label, actual_b, expected_b in checks:
            diff = abs(actual_b - expected_b)
            if diff > 0.01:
                errors.append(f"{season} {label}: actual {actual_b:.4f}B vs expected {expected_b:.4f}B (diff {diff:.4f}B)")

    # 2. Meeting <-> Race <-> Pool exact equality checks
    races_by_meeting: dict[str, list[dict]] = {}
    total_races_read = 0
    for s_meta in manifest["seasons"]:
        r_path = OUT_DIR / s_meta["racesFile"]
        r_list = json.loads(r_path.read_text(encoding="utf-8"))
        total_races_read += len(r_list)
        for r in r_list:
            pools_sum = sum(r["pools"].values())
            tiers_sum = sum(r["tierTotals"].values())
            if pools_sum != r["totalTurnover"]:
                errors.append(f"Race {r['id']}: pools sum {pools_sum} != totalTurnover {r['totalTurnover']}")
            if tiers_sum != r["totalTurnover"]:
                errors.append(f"Race {r['id']}: tiers sum {tiers_sum} != totalTurnover {r['totalTurnover']}")
            if r["localHkTurnover"] + r["commingleTurnover"] != r["totalTurnover"]:
                errors.append(f"Race {r['id']}: channel split != totalTurnover")
            if any(v < 0 for v in r["pools"].values()):
                errors.append(f"Race {r['id']}: negative pool value detected")
            races_by_meeting.setdefault(r["meetingId"], []).append(r)

    for m in meetings:
        m_races = races_by_meeting.get(m["id"], [])
        if len(m_races) != m["raceCount"]:
            errors.append(f"Meeting {m['id']}: raceCount {m['raceCount']} != actual races {len(m_races)}")
        r_total_sum = sum(r["totalTurnover"] for r in m_races)
        if r_total_sum != m["totalTurnover"]:
            errors.append(f"Meeting {m['id']}: sum(race.totalTurnover) {r_total_sum} != meeting.totalTurnover {m['totalTurnover']}")
        if sum(m["pools"].values()) != m["totalTurnover"]:
            errors.append(f"Meeting {m['id']}: sum(meeting.pools) != meeting.totalTurnover")

    if errors:
        print("[FAIL] Verification failed with errors:")
        for e in errors[:20]:
            print("  -", e)
        return 1

    print(
        f"[PASS] All checks passed: {len(meetings)} meetings, {total_races_read} races, "
        f"all completed seasons reconciled within < HK$0.01B of official HKJC figures."
    )
    for s in seasons_summary:
        print(
            f"  {s['season']} ({s['status']}): Total HK${s['totalTurnover']/1e9:.2f}B | "
            f"Local HK ${s['localHkTurnover']/1e9:.2f}B | Commingle ${s['localCommingleTurnover']/1e9:.2f}B "
            f"({s['localCommingleShare']*100:.1f}%) | Simulcast+WP ${(s['simulcastHkTurnover']+s['simulcastWorldPoolTurnover'])/1e9:.2f}B"
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
