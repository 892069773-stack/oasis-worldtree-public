#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
One-Click Real Organization Roster & Clean-DB Script (`v32.0.0-v1-mvp`)

Applies BP's real department names, O-3 / O-4 manager mappings, and member counts
to `data/oasis_live.db` (`dept_roster_config`) AND writes `data/real_org_active.json`
so `oasis_sync_server.py` automatically hydrates the real organization at startup.

Usage:
  python3 scripts/apply_real_org_roster.py --config data/real_org_config.json
  python3 scripts/apply_real_org_roster.py --config data/real_org_config.json --wipe-test-data
  python3 scripts/apply_real_org_roster.py --config data/real_org_config.json --wipe-test-data --keep-demo-seeds
  python3 scripts/apply_real_org_roster.py --config data/real_org_config.example.json --db /tmp/test.db --wipe-test-data
"""

import argparse
from datetime import datetime, timedelta, timezone
import json
import os
import re
import sqlite3
import sys
import time

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_DB_PATH = os.path.join(REPO_ROOT, "data", "oasis_live.db")
FOG_PRIVACY_MIN_MEMBERS = 7
SG_TZ = timezone(timedelta(hours=8))

DEPT_ID_RE = re.compile(r"^[a-z0-9_]{2,48}$")
PII_KEYS = frozenset(
    {"phone", "mobile", "email", "empid", "employeeid", "realname", "idcard", "salary"}
)


def _clean_text(val, max_len=64, default=""):
    if val is None:
        return default
    s = " ".join(str(val).split()).strip()
    return s[:max_len] if s else default


def load_and_validate_config(config_path):
    if not os.path.isfile(config_path):
        raise FileNotFoundError(f"Config file not found: {config_path}")

    with open(config_path, "r", encoding="utf-8") as fh:
        raw = json.load(fh)

    if not isinstance(raw, dict):
        raise ValueError("Root of org config JSON must be an object.")

    fog_min = raw.get("fogPrivacyMinMembers", FOG_PRIVACY_MIN_MEMBERS)
    try:
        fog_min_int = int(fog_min)
    except (TypeError, ValueError) as exc:
        raise ValueError("fogPrivacyMinMembers must be an integer >= 7.") from exc
    if fog_min_int < FOG_PRIVACY_MIN_MEMBERS:
        raise ValueError(
            f"Privacy redline violation: fogPrivacyMinMembers ({fog_min_int}) cannot be < {FOG_PRIVACY_MIN_MEMBERS}."
        )

    raw_depts = raw.get("departments")
    if not isinstance(raw_depts, list) or not raw_depts:
        raise ValueError("`departments` must be a non-empty JSON array.")

    replace_defaults = bool(raw.get("replaceDefaults", True))
    org_name = _clean_text(raw.get("orgName"), 80, "绿洲组织架构")

    seen_ids = set()
    normalized_depts = []
    has_pilot = False

    for idx, item in enumerate(raw_depts):
        if not isinstance(item, dict):
            raise ValueError(f"departments[{idx}] must be an object.")

        did = _clean_text(item.get("id") or item.get("deptId") or item.get("dept_id"), 48, "").lower()
        if not did or not DEPT_ID_RE.match(did):
            raise ValueError(
                f"departments[{idx}].id `{did}` is invalid (must match ^[a-z0-9_]{{2,48}}$)."
            )
        if did in seen_ids:
            raise ValueError(f"Duplicate department id `{did}` in config.")
        seen_ids.add(did)

        name = _clean_text(item.get("name") or item.get("deptName"), 64, "")
        if not name:
            raise ValueError(f"departments[{idx}] (`{did}`) is missing `name`.")

        o3 = _clean_text(item.get("o3Leader") or item.get("lead"), 48, "")
        o4 = _clean_text(item.get("o4Leader"), 48, "")
        lead_title = o3 or o4 or "部门负责人"
        group = _clean_text(item.get("group") or item.get("deptGroup"), 32, "O-3部门")

        mc_raw = item.get("memberCount")
        if isinstance(mc_raw, bool) or mc_raw is None:
            raise ValueError(f"departments[{idx}] (`{did}`) must provide integer `memberCount` >= 1.")
        try:
            mc = int(mc_raw)
        except (TypeError, ValueError) as exc:
            raise ValueError(f"departments[{idx}] (`{did}`).memberCount must be an integer.") from exc
        if mc < 1 or mc > 50000:
            raise ValueError(f"departments[{idx}] (`{did}`).memberCount ({mc}) out of valid range 1..50000.")

        is_pilot = bool(item.get("isPilot", False))
        if is_pilot:
            has_pilot = True

        extra_cfg = {}
        if isinstance(item.get("baseConfig"), dict):
            for k, v in item["baseConfig"].items():
                if str(k).lower() in PII_KEYS:
                    continue
                extra_cfg[str(k)[:48]] = v

        normalized_depts.append(
            {
                "id": did,
                "name": name,
                "group": group,
                "o3Leader": o3,
                "o4Leader": o4,
                "lead": lead_title,
                "memberCount": mc,
                "isPilot": is_pilot,
                "fogMasked": bool(mc < FOG_PRIVACY_MIN_MEMBERS),
                "baseConfig": extra_cfg,
            }
        )

    if not has_pilot and normalized_depts:
        normalized_depts[0]["isPilot"] = True

    return {
        "orgName": org_name,
        "fogPrivacyMinMembers": FOG_PRIVACY_MIN_MEMBERS,
        "replaceDefaults": replace_defaults,
        "appliedAt": datetime.now(SG_TZ).strftime("%Y-%m-%d %H:%M:%S+08:00"),
        "departments": normalized_depts,
    }


def _table_exists(conn, table_name):
    row = conn.execute(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?", (table_name,)
    ).fetchone()
    return row is not None


def _wipe_test_records(conn, keep_demo_seeds=False):
    report = {}

    always_wipe_tables = (
        "peers",
        "peers_checkpoint",
        "raid_events",
        "live_friendships",
        "live_messages",
        "friend_requests",
        "pet_guard_daily",
        "bp_nudges",
        "admin_assignments",
        "admin_dismissals",
        "daily_mood_checkins",
        "skill_downloads",
        "skill_ratings",
        "redemption_codes",
        "tree_wishing_pool",
        "tree_state_overrides",
        "pet_fusion_eggs",
    )
    for tbl in always_wipe_tables:
        if not _table_exists(conn, tbl):
            continue
        before = int(conn.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0])
        conn.execute(f"DELETE FROM {tbl}")
        report[tbl] = {"deleted": before, "remaining": 0}

    if keep_demo_seeds:
        selective_rules = (
            (
                "shared_works",
                "DELETE FROM shared_works WHERE work_id NOT LIKE 'wk_seed_%'",
            ),
            (
                "tree_posts",
                "DELETE FROM tree_posts WHERE post_id NOT LIKE 'tp_seed_%'",
            ),
            (
                "tree_comments",
                "DELETE FROM tree_comments WHERE post_id NOT LIKE 'tp_seed_%'",
            ),
            (
                "bp_whispers",
                "DELETE FROM bp_whispers WHERE ticket_code NOT LIKE 'BP-SG-%' AND ticket_code NOT LIKE 'BP-MM-%'",
            ),
            (
                "pizza_kitchen_orders",
                "DELETE FROM pizza_kitchen_orders WHERE id NOT LIKE 'pizza_seed_%'",
            ),
            (
                "jukebox_queue",
                "DELETE FROM jukebox_queue WHERE id NOT LIKE 'jb_seed_%'",
            ),
        )
        for tbl, sql in selective_rules:
            if not _table_exists(conn, tbl):
                continue
            before = int(conn.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0])
            conn.execute(sql)
            after = int(conn.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0])
            report[tbl] = {"deleted": before - after, "remaining": after}
    else:
        full_wipe_tables = (
            "shared_works",
            "shared_pads",
            "tree_posts",
            "tree_comments",
            "manager_replies",
            "bp_whispers",
            "pizza_kitchen_orders",
        )
        for tbl in full_wipe_tables:
            if not _table_exists(conn, tbl):
                continue
            before = int(conn.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0])
            conn.execute(f"DELETE FROM {tbl}")
            report[tbl] = {"deleted": before, "remaining": 0}

    return report


def apply_roster(config_data, db_path, wipe_test_data=False, keep_demo_seeds=False, dry_run=False):
    db_abs = os.path.abspath(db_path)
    db_dir = os.path.dirname(db_abs)
    active_json_path = os.path.join(db_dir, "real_org_active.json")
    now_ts = time.time()

    if dry_run:
        return {
            "dryRun": True,
            "dbPath": db_abs,
            "activeJsonPath": active_json_path,
            "departments": config_data["departments"],
            "wipeReport": {},
        }

    os.makedirs(db_dir, exist_ok=True)
    conn = sqlite3.connect(db_abs, timeout=5.0)
    try:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA busy_timeout=3000;")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS dept_roster_config (
                dept_id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                dept_group TEXT DEFAULT 'O-3部门',
                lead_title TEXT DEFAULT '部门负责人',
                is_pilot INTEGER DEFAULT 0,
                member_count INTEGER NOT NULL DEFAULT 10,
                base_config_json TEXT DEFAULT '{}',
                updated_at REAL
            )
            """
        )

        if config_data.get("replaceDefaults", True):
            conn.execute("DELETE FROM dept_roster_config")

        for dept in config_data["departments"]:
            bc = dict(dept.get("baseConfig") or {})
            bc["o3Leader"] = dept["o3Leader"]
            bc["o4Leader"] = dept["o4Leader"]
            bc["realOrgActive"] = True
            conn.execute(
                """
                INSERT INTO dept_roster_config (
                    dept_id, name, dept_group, lead_title, is_pilot, member_count, base_config_json, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(dept_id) DO UPDATE SET
                    name = excluded.name,
                    dept_group = excluded.dept_group,
                    lead_title = excluded.lead_title,
                    is_pilot = excluded.is_pilot,
                    member_count = excluded.member_count,
                    base_config_json = excluded.base_config_json,
                    updated_at = excluded.updated_at
                """,
                (
                    dept["id"],
                    dept["name"],
                    dept["group"],
                    dept["lead"],
                    1 if dept["isPilot"] else 0,
                    dept["memberCount"],
                    json.dumps(bc, ensure_ascii=False),
                    now_ts,
                ),
            )

        wipe_report = {}
        if wipe_test_data:
            wipe_report = _wipe_test_records(conn, keep_demo_seeds=keep_demo_seeds)

        conn.commit()
        try:
            conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
        except sqlite3.OperationalError:
            pass
    finally:
        conn.close()

    with open(active_json_path, "w", encoding="utf-8") as fh:
        json.dump(config_data, fh, ensure_ascii=False, indent=2)
        fh.write("\n")

    return {
        "dryRun": False,
        "dbPath": db_abs,
        "activeJsonPath": active_json_path,
        "departments": config_data["departments"],
        "wipeReport": wipe_report,
    }


def print_summary(config_data, result, wipe_test_data, keep_demo_seeds):
    depts = result["departments"]
    total_hc = sum(d["memberCount"] for d in depts)
    fog_depts = [d for d in depts if d["fogMasked"]]

    print("=" * 72)
    print(f"Oasis Worldtree Real Organization Roster Applied (v32.0.0-v1-mvp)")
    print("=" * 72)
    print(f"Organization     : {config_data['orgName']}")
    print(f"Mode             : {'DRY RUN (no changes written)' if result['dryRun'] else 'APPLIED'}")
    print(f"Target SQLite DB : {result['dbPath']}")
    print(f"Active JSON File : {result['activeJsonPath']}")
    print(f"Departments      : {len(depts)} total | Headcount: {total_hc} | Fog-Masked (<7): {len(fog_depts)}")
    print("-" * 72)
    print(f"{'DEPT ID':<22} {'NAME':<20} {'O-3 LEADER':<14} {'O-4 LEADER':<14} {'HC':>4} {'FOG'}")
    for d in depts:
        fog_tag = "FOG(<7)" if d["fogMasked"] else "OK"
        pilot_mark = "*" if d["isPilot"] else " "
        print(
            f"{pilot_mark}{d['id']:<21} {d['name']:<20} {(d['o3Leader'] or '-'):<14} {(d['o4Leader'] or '-'):<14} {d['memberCount']:>4} {fog_tag}"
        )
    if wipe_test_data:
        print("-" * 72)
        seed_mode = "keep curated demo seeds" if keep_demo_seeds else "full clean blank slate"
        print(f"Test Data Wipe Summary ({seed_mode}):")
        if not result["wipeReport"]:
            print("  (dry-run or no runtime tables present yet)")
        else:
            total_del = sum(v["deleted"] for v in result["wipeReport"].values())
            for tbl, stats in sorted(result["wipeReport"].items()):
                if stats["deleted"] > 0 or stats["remaining"] > 0:
                    print(f"  - {tbl:<24}: deleted={stats['deleted']:<5} remaining={stats['remaining']}")
            print(f"  Total synthetic/test rows removed: {total_del}")
    print("=" * 72)


def main(argv=None):
    parser = argparse.ArgumentParser(
        description="Apply real organization roster & optionally wipe synthetic test data in Oasis Worldtree."
    )
    parser.add_argument(
        "--config",
        required=True,
        help="Path to real organization JSON config (see data/real_org_config.example.json).",
    )
    parser.add_argument(
        "--db",
        default=DEFAULT_DB_PATH,
        help=f"Target SQLite database path (default: {DEFAULT_DB_PATH}).",
    )
    parser.add_argument(
        "--wipe-test-data",
        action="store_true",
        help="Cleanly wipe synthetic test/QA/bot runtime records from the SQLite database.",
    )
    parser.add_argument(
        "--keep-demo-seeds",
        action="store_true",
        help="When combined with --wipe-test-data, preserve curated demo seed works/posts (wk_seed_*, tp_seed_*).",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate config and preview changes without modifying SQLite or writing real_org_active.json.",
    )
    args = parser.parse_args(argv)

    try:
        cfg = load_and_validate_config(args.config)
        res = apply_roster(
            cfg,
            db_path=args.db,
            wipe_test_data=args.wipe_test_data,
            keep_demo_seeds=args.keep_demo_seeds,
            dry_run=args.dry_run,
        )
    except Exception as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1

    print_summary(cfg, res, args.wipe_test_data, args.keep_demo_seeds)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
