#!/usr/bin/env python3
"""
Live HKJC GraphQL Race-Day Collector.

Queries the Hong Kong Jockey Club public GraphQL endpoint
(https://info.cld.hkjc.com/graphql/base/) for active/recent racemeetings,
race metadata (class, distance, surface, runners), and closing pool investments
(WIN, PLA, QIN, QPL, FCT, TCE, TRI, F-F/QTT, DBL, TBL, D-T, T-T, 6UP, JKC, TNC).

Designed to run safely inside GitHub Actions on HKJC race days (Wednesday nights,
Saturday/Sunday evenings HKT) or manually via workflow_dispatch.
On non-racedays or when no active meetings carry closing pool data, it exits cleanly (0).
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

GRAPHQL_ENDPOINT = "https://info.cld.hkjc.com/graphql/base/"
RAW_LIVE_DIR = Path(__file__).resolve().parent.parent / "data" / "raw" / "live"

ACTIVE_MEETINGS_QUERY = """
query raceMeetings($date: String, $venueCode: String) {
  raceMeetings(date: $date, venueCode: $venueCode) {
    id
    status
    venueCode
    date
    totalNumberOfRace
    currentNumberOfRace
    meetingTrack
    races {
      id
      no
      status
      raceName_en
      raceClass_en
      distance
      raceTrack {
        description_en
      }
      raceCourse {
        description_en
      }
      runners {
        id
        no
        status
      }
    }
  }
}
"""

POOL_INVESTMENTS_QUERY = """
query racingPools($date: String, $venueCode: String, $raceNo: Int, $oddsTypes: [OddsType]) {
  raceMeetings(date: $date, venueCode: $venueCode) {
    id
    venueCode
    date
    pmPools(oddsTypes: $oddsTypes, raceNo: $raceNo) {
      id
      status
      sellStatus
      oddsType
      investment
      mergedPoolId
      leg {
        number
        races
      }
    }
  }
}
"""

HKJC_ODDS_TYPES = [
    "WIN",
    "PLA",
    "QIN",
    "QPL",
    "FCT",
    "TCE",
    "TRI",
    "F-F",
    "QTT",
    "DBL",
    "TBL",
    "D-T",
    "T-T",
    "6UP",
    "JKC",
    "TNC",
]


def post_graphql(query: str, variables: dict[str, Any], timeout: int = 20) -> dict[str, Any]:
    payload = json.dumps({"query": query, "variables": variables}).encode("utf-8")
    req = urllib.request.Request(
        GRAPHQL_ENDPOINT,
        data=payload,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "Origin": "https://bet.hkjc.com",
            "Referer": "https://bet.hkjc.com/",
            "User-Agent": (
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
            ),
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8")
        return json.loads(raw)


def normalize_pool_code(odds_type: str) -> str | None:
    mapping = {
        "WIN": "WIN",
        "PLA": "PLA",
        "QIN": "QIN",
        "QPL": "QPL",
        "FCT": "FCT",
        "TCE": "TCE",
        "TRI": "TRI",
        "F-F": "QTT_F4",
        "QTT": "QTT_F4",
        "DBL": "DBL",
        "TBL": "TBL",
        "D-T": "DT",
        "T-T": "TT",
        "6UP": "6UP",
        "JKC": "JKC_TNC",
        "TNC": "JKC_TNC",
    }
    return mapping.get(odds_type.upper())


def fetch_active_meetings(target_date: str | None = None) -> list[dict[str, Any]]:
    variables: dict[str, Any] = {}
    if target_date:
        variables["date"] = target_date
    res = post_graphql(ACTIVE_MEETINGS_QUERY, variables)
    if "errors" in res and not res.get("data"):
        raise RuntimeError(f"GraphQL errors: {res['errors']}")
    meetings = (res.get("data") or {}).get("raceMeetings") or []
    return [m for m in meetings if m]


def fetch_meeting_pools(meeting: dict[str, Any]) -> dict[str, Any]:
    date_str = meeting.get("date")
    venue_code = meeting.get("venueCode")
    races = meeting.get("races") or []
    enriched_races: list[dict[str, Any]] = []
    total_meeting_investment = 0.0

    for race in races:
        race_no = int(race.get("no") or 0)
        if race_no <= 0:
            continue
        pool_totals: dict[str, float] = {}
        try:
            pool_res = post_graphql(
                POOL_INVESTMENTS_QUERY,
                {
                    "date": date_str,
                    "venueCode": venue_code,
                    "raceNo": race_no,
                    "oddsTypes": HKJC_ODDS_TYPES,
                },
            )
            rm_list = (pool_res.get("data") or {}).get("raceMeetings") or []
            pools = (rm_list[0].get("pmPools") or []) if rm_list else []
            seen_merged: set[str] = set()
            for pool in pools:
                odds_type = str(pool.get("oddsType") or "")
                code = normalize_pool_code(odds_type)
                if not code:
                    continue
                inv_raw = pool.get("investment")
                if inv_raw is None:
                    continue
                inv_val = float(str(inv_raw).replace(",", ""))
                merged_id = pool.get("mergedPoolId")
                # Avoid double-counting QTT and F-F when sharing a mergedPoolId
                if code == "QTT_F4" and merged_id:
                    if str(merged_id) in seen_merged:
                        continue
                    seen_merged.add(str(merged_id))
                pool_totals[code] = round(pool_totals.get(code, 0.0) + inv_val, 2)
        except Exception as exc:  # noqa: BLE001
            print(f"[warn] Could not fetch pools for {date_str} {venue_code} R{race_no}: {exc}")

        race_inv = round(sum(pool_totals.values()), 2)
        total_meeting_investment += race_inv
        active_runners = [
            r for r in (race.get("runners") or [])
            if str(r.get("status") or "").upper() not in {"SCRATCHED", "WITHDRAWN"}
        ]
        enriched_races.append(
            {
                "raceNo": race_no,
                "raceName": race.get("raceName_en") or f"Race {race_no}",
                "horseClass": race.get("raceClass_en") or "Class 4",
                "distance": int(race.get("distance") or 1200),
                "surface": (race.get("raceTrack") or {}).get("description_en") or "Turf",
                "course": (race.get("raceCourse") or {}).get("description_en") or "",
                "fieldSize": len(active_runners) or len(race.get("runners") or []) or 12,
                "status": race.get("status") or "DEFINED",
                "poolsHkd": pool_totals,
                "totalTurnoverHkd": race_inv,
            }
        )

    return {
        "capturedAtUtc": dt.datetime.now(dt.timezone.utc).isoformat(),
        "source": GRAPHQL_ENDPOINT,
        "provenance": "live_captured",
        "meetingId": meeting.get("id") or f"{date_str}_{venue_code}",
        "date": date_str,
        "venueCode": venue_code,
        "status": meeting.get("status"),
        "totalTurnoverHkd": round(total_meeting_investment, 2),
        "races": enriched_races,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Capture live HKJC racemeeting pool investments.")
    parser.add_argument("--date", help="Optional target date YYYY-MM-DD (defaults to HKJC active meetings)")
    parser.add_argument("--dry-run", action="store_true", help="Print payload summary without writing files")
    parser.add_argument("--min-hkd", type=float, default=1_000_000.0, help="Minimum meeting investment HKD to save")
    args = parser.parse_args()

    try:
        meetings = fetch_active_meetings(args.date)
    except urllib.error.URLError as exc:
        print(f"[info] HKJC GraphQL endpoint unreachable in current environment: {exc}")
        return 0
    except Exception as exc:  # noqa: BLE001
        print(f"[warn] Active meeting fetch skipped: {exc}")
        return 0

    if not meetings:
        print("[info] No active HKJC racemeetings returned for today. Exiting cleanly.")
        return 0

    RAW_LIVE_DIR.mkdir(parents=True, exist_ok=True)
    saved = 0

    for meeting in meetings:
        snapshot = fetch_meeting_pools(meeting)
        total_hkd = snapshot["totalTurnoverHkd"]
        venue = snapshot["venueCode"] or "UNK"
        date_str = snapshot["date"] or dt.date.today().isoformat()
        print(
            f"[info] Fetched {date_str} ({venue}): {len(snapshot['races'])} races, "
            f"HK${total_hkd / 1e6:.2f}M total captured investment"
        )
        if total_hkd < args.min_hkd:
            print(f"[info] Skipping {date_str} ({venue}) — below minimum threshold HK${args.min_hkd / 1e6:.1f}M.")
            continue
        if args.dry_run:
            continue
        out_path = RAW_LIVE_DIR / f"{date_str}_{venue}.json"
        out_path.write_text(json.dumps(snapshot, indent=2), encoding="utf-8")
        print(f"[ok] Saved live snapshot to {out_path}")
        saved += 1

    print(f"[done] Live collection complete. Snapshots saved: {saved}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
