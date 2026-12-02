#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Oasis Worldtree — Confidential Org Roster Importer, Mock Generator & Zero-Leak Auditor
Pure Python 3 standard library (no pip dependencies required).

Security & Privacy Iron Laws:
  1. Real HR spreadsheets (*.xlsx) and real runtime outputs MUST live only in
     gitignored/surgeignored `local_secrets/` (or a controlled intranet server).
  2. Output runtime JSON NEVER stores plaintext employee names, employee IDs,
     email addresses, or real manager names — only salted HMAC-SHA256 hashes
     for server-side authentication/role lookup and aggregated department trees.
  3. Teams with memberCount < 7 are strictly marked `fogMasked: true` and
     `mergeIntoParent: true` (enforcing `fogPrivacyMinMembers >= 7`).
  4. All organizational names carry trilingual fields (`zh`, `en`, `ja`).

Examples:
  # Generate 1:1 structural synthetic mock JSON + mock Excel (safe for GitHub):
  python3 scripts/import_org_roster.py --generate-mock

  # Convert a confidential real HR Excel locally into gitignored local_secrets/:
  python3 scripts/import_org_roster.py \\
      --input /path/to/组织-管理者表.xlsx \\
      --i18n-map local_secrets/org_i18n_map.json \\
      --output local_secrets/org_roster.runtime.json

  # Audit repository to prove ZERO real PII/org names exist outside local_secrets/:
  python3 scripts/import_org_roster.py --audit-repo --real-xlsx /path/to/组织-管理者表.xlsx
"""

from __future__ import annotations

import argparse
from collections import defaultdict
from datetime import datetime, timezone
import hashlib
import hmac
import json
import os
from pathlib import Path
import secrets
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from xml.sax.saxutils import escape as xml_escape
import xml.etree.ElementTree as ET
import zipfile

SCHEMA_VERSION = "1.0.0"
FOG_PRIVACY_MIN_MEMBERS = 7
EXPECTED_HEADERS = (
    "员工编号",
    "员工姓名",
    "邮箱地址",
    "O-3组织",
    "经理",
    "O-4组织",
    "O-5组织",
)

HEADER_ALIASES = {
    "员工编号": "emp_id",
    "工号": "emp_id",
    "employee_id": "emp_id",
    "emp_id": "emp_id",
    "员工姓名": "emp_name",
    "姓名": "emp_name",
    "name": "emp_name",
    "邮箱地址": "email",
    "邮箱": "email",
    "email": "email",
    "O-3组织": "o3",
    "o3": "o3",
    "O-3": "o3",
    "经理": "manager",
    "manager": "manager",
    "O-4组织": "o4",
    "o4": "o4",
    "O-4": "o4",
    "O-5组织": "o5",
    "o5": "o5",
    "O-5": "o5",
}

ROLE_LEAD_I18N = {
    "zh": "部门负责人",
    "en": "Department Lead",
    "ja": "部門責任者",
}

GROUP_O3_I18N = {
    "zh": "O-3 部门",
    "en": "O-3 Division",
    "ja": "O-3 部門",
}

GROUP_O3_FOG_I18N = {
    "zh": "直属小队（雾中保护）",
    "en": "Direct Squad (Fog Protected)",
    "ja": "直属チーム（霧中保護）",
}

# 1:1 structural replica of the real org topology (11 O-3, 27 O-4, 3 O-5, 326 total,
# 2 O-3s <7, 7 O-4s <7, 2 O-5s <7) using 100% synthetic placeholder names.
MOCK_TOPOLOGY = [
    {
        "id": "dept_o3_01",
        "slot": 1,
        "isPilot": True,
        "zh": "星云智能体研发部（示例）",
        "en": "Nebula Agent Engineering (Mock)",
        "ja": "ネビュラ・エージェント開発部（サンプル）",
        "o4": [
            {"zh": "星云核心框架组", "en": "Nebula Core Framework", "ja": "コアフレームワーク組", "count": 33, "o5": [
                {"zh": "推理编排小组", "en": "Reasoning Orchestration Pod", "ja": "推論オーケストレーション班", "count": 14},
                {"zh": "工具协议小组", "en": "Tool Protocol Pod", "ja": "ツールプロトコル班", "count": 5},
            ]},
            {"zh": "多端交互体验组", "en": "Cross-Platform Experience", "ja": "クロスプラットフォーム体験組", "count": 27},
            {"zh": "评测与基准组", "en": "Evaluation & Benchmarks", "ja": "評価・ベンチマーク組", "count": 11},
            {"zh": "前沿探索小队", "en": "Frontier Exploration Pod", "ja": "先端探索チーム", "count": 2},
            {"zh": "-", "en": "-", "ja": "-", "count": 1},
        ],
    },
    {
        "id": "dept_o3_02",
        "slot": 2,
        "isPilot": False,
        "zh": "极光平台架构部（示例）",
        "en": "Aurora Platform Architecture (Mock)",
        "ja": "オーロラ基盤アーキテクチャ部（サンプル）",
        "o4": [
            {"zh": "分布式引擎组", "en": "Distributed Engine", "ja": "分散エンジン組", "count": 22},
            {"zh": "实时网关组", "en": "Realtime Gateway", "ja": "リアルタイムGW組", "count": 11},
            {"zh": "云原生运维组", "en": "Cloud-Native SRE", "ja": "クラウドネイティブSRE組", "count": 10},
            {"zh": "存储与检索组", "en": "Storage & Retrieval", "ja": "ストレージ検索組", "count": 8},
            {"zh": "效能工具链组", "en": "Developer Productivity", "ja": "開発生産性ツール組", "count": 7},
            {"zh": "容量规划小队", "en": "Capacity Planning Pod", "ja": "キャパシティ計画班", "count": 4},
            {"zh": "-", "en": "-", "ja": "-", "count": 2},
        ],
    },
    {
        "id": "dept_o3_03",
        "slot": 3,
        "isPilot": False,
        "zh": "苍穹多模态实验室（示例）",
        "en": "Skyline Multimodal Lab (Mock)",
        "ja": "スカイライン・マルチモーダル研（サンプル）",
        "o4": [
            {"zh": "视觉生成组", "en": "Visual Generation", "ja": "視覚生成組", "count": 21, "o5": [
                {"zh": "渲染管线小组", "en": "Rendering Pipeline Pod", "ja": "描画パイプライン班", "count": 8},
            ]},
            {"zh": "语音交互组", "en": "Speech Interaction", "ja": "音声インタラクション組", "count": 12},
            {"zh": "跨模态理解组", "en": "Cross-Modal Understanding", "ja": "クロスモーダル理解組", "count": 7},
            {"zh": "数据标注小队", "en": "Data Curation Pod", "ja": "データキュレーション班", "count": 6},
            {"zh": "-", "en": "-", "ja": "-", "count": 1},
        ],
    },
    {
        "id": "dept_o3_04",
        "slot": 4,
        "isPilot": False,
        "zh": "海风国际产品部（示例）",
        "en": "Seabreeze Global Product (Mock)",
        "ja": "シーブリーズ国際プロダクト部（サンプル）",
        "o4": [
            {"zh": "核心产品设计组", "en": "Core Product Design", "ja": "コアプロダクト設計組", "count": 18},
            {"zh": "本地化体验组", "en": "Localization Experience", "ja": "ローカライズ体験組", "count": 8},
            {"zh": "用户研究组", "en": "User Research", "ja": "ユーザーリサーチ組", "count": 7},
            {"zh": "原型孵化小队", "en": "Prototype Incubation Pod", "ja": "プロトタイプ開発班", "count": 4},
            {"zh": "-", "en": "-", "ja": "-", "count": 1},
        ],
    },
    {
        "id": "dept_o3_05",
        "slot": 5,
        "isPilot": False,
        "zh": "晨曦商业增长部（示例）",
        "en": "Dawn Commercial Growth (Mock)",
        "ja": "ドーン商業グロース部（サンプル）",
        "o4": [
            {"zh": "增长策略组", "en": "Growth Strategy", "ja": "グロース戦略組", "count": 21},
            {"zh": "渠道合作组", "en": "Channel Partnerships", "ja": "チャネル連携組", "count": 7},
        ],
    },
    {
        "id": "dept_o3_06",
        "slot": 6,
        "isPilot": False,
        "zh": "青岚数据智能部（示例）",
        "en": "Breeze Data Intelligence (Mock)",
        "ja": "ブリーズ・データインテリジェンス部（サンプル）",
        "o4": [
            {"zh": "指标治理组", "en": "Metrics Governance", "ja": "指標ガバナンス組", "count": 8},
            {"zh": "实验平台组", "en": "Experimentation Platform", "ja": "実験プラットフォーム組", "count": 7},
            {"zh": "商业分析小队", "en": "BI Analytics Pod", "ja": "BI分析班", "count": 6},
            {"zh": "-", "en": "-", "ja": "-", "count": 4},
        ],
    },
    {
        "id": "dept_o3_07",
        "slot": 7,
        "isPilot": False,
        "zh": "灯塔安全合规部（示例）",
        "en": "Lighthouse Trust & Safety (Mock)",
        "ja": "ライトハウス安全コンプライアンス部（サンプル）",
        "o4": [
            {"zh": "隐私与合规组", "en": "Privacy & Compliance", "ja": "プライバシー・法令対応組", "count": 13},
            {"zh": "风控护栏组", "en": "Safety Guardrails", "ja": "セーフティガードレール組", "count": 9},
        ],
    },
    {
        "id": "dept_o3_08",
        "slot": 8,
        "isPilot": False,
        "zh": "晴空亚太运营部（示例）",
        "en": "ClearSky APAC Operations (Mock)",
        "ja": "クリアスカイAPAC運営部（サンプル）",
        "o4": [
            {"zh": "-", "en": "-", "ja": "-", "count": 11},
        ],
    },
    {
        "id": "dept_o3_09",
        "slot": 9,
        "isPilot": False,
        "zh": "微光开发者生态部（示例）",
        "en": "Glimmer Developer Ecosystem (Mock)",
        "ja": "グリマー開発者エコシステム部（サンプル）",
        "o4": [
            {"zh": "-", "en": "-", "ja": "-", "count": 8},
        ],
    },
    {
        "id": "dept_o3_10",
        "slot": 10,
        "isPilot": False,
        "zh": "森屿创新孵化组（示例·雾中）",
        "en": "ForestIsle Incubation Pod (Mock · Fog)",
        "ja": "フォレスト新規企画チーム（サンプル・霧中）",
        "o4": [
            {"zh": "-", "en": "-", "ja": "-", "count": 6},
        ],
    },
    {
        "id": "dept_o3_11",
        "slot": 11,
        "isPilot": False,
        "zh": "星港直属专项组（示例·雾中）",
        "en": "Starport Direct Taskforce (Mock · Fog)",
        "ja": "スターポート直属タスクフォース（サンプル・霧中）",
        "o4": [
            {"zh": "-", "en": "-", "ja": "-", "count": 3},
        ],
    },
]


def _col_ref_to_idx(ref: str) -> int:
    col = "".join(ch for ch in ref if ch.isalpha()).upper()
    idx = 0
    for ch in col:
        idx = idx * 26 + (ord(ch) - 64)
    return idx - 1


def _idx_to_col_letter(idx: int) -> str:
    n = idx + 1
    out = []
    while n > 0:
        n, rem = divmod(n - 1, 26)
        out.append(chr(65 + rem))
    return "".join(reversed(out))


def _norm_org(val: str) -> str:
    s = (val or "").strip()
    if s in ("", "-", "—", "无", "N/A", "null", "None"):
        return ""
    return s


def read_xlsx_rows(xlsx_path: Path) -> list[dict[str, str]]:
    """Read first worksheet of an .xlsx file using pure Python stdlib."""
    ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with zipfile.ZipFile(xlsx_path, "r") as zf:
        shared_strings: list[str] = []
        if "xl/sharedStrings.xml" in zf.namelist():
            ss_root = ET.fromstring(zf.read("xl/sharedStrings.xml"))
            for si in ss_root.findall("m:si", ns):
                shared_strings.append("".join(t.text or "" for t in si.findall(".//m:t", ns)))

        sheet_name = "xl/worksheets/sheet1.xml"
        if sheet_name not in zf.namelist():
            candidates = sorted(n for n in zf.namelist() if n.startswith("xl/worksheets/sheet") and n.endswith(".xml"))
            if not candidates:
                raise ValueError(f"No worksheet XML found in {xlsx_path}")
            sheet_name = candidates[0]

        root = ET.fromstring(zf.read(sheet_name))
        xml_rows = root.findall(".//m:sheetData/m:row", ns)
        if not xml_rows:
            return []

        def parse_row(r_el: ET.Element) -> list[str]:
            cells: dict[int, str] = {}
            max_idx = -1
            for c in r_el.findall("m:c", ns):
                ref = c.attrib.get("r", "")
                idx = _col_ref_to_idx(ref) if ref else (max_idx + 1)
                max_idx = max(max_idx, idx)
                c_type = c.attrib.get("t", "")
                v_el = c.find("m:v", ns)
                if v_el is None:
                    is_el = c.find("m:is", ns)
                    val = "".join(t.text or "" for t in is_el.findall(".//m:t", ns)) if is_el is not None else ""
                elif c_type == "s":
                    val = shared_strings[int(v_el.text)]
                else:
                    val = v_el.text or ""
                cells[idx] = val.strip()
            return [cells.get(i, "") for i in range(max_idx + 1)]

        raw_headers = parse_row(xml_rows[0])
        col_map: dict[int, str] = {}
        for idx, h in enumerate(raw_headers):
            key = HEADER_ALIASES.get(h.strip()) or HEADER_ALIASES.get(h.strip().lower())
            if key:
                col_map[idx] = key

        required = {"emp_id", "emp_name", "email", "o3", "manager"}
        missing = required - set(col_map.values())
        if missing:
            raise ValueError(f"Missing required columns in {xlsx_path}: {sorted(missing)} (found headers: {raw_headers})")

        records: list[dict[str, str]] = []
        for r_el in xml_rows[1:]:
            vals = parse_row(r_el)
            if not any(v.strip() for v in vals):
                continue
            rec = {"emp_id": "", "emp_name": "", "email": "", "o3": "", "manager": "", "o4": "", "o5": ""}
            for idx, key in col_map.items():
                if idx < len(vals):
                    rec[key] = vals[idx].strip()
            if rec["o3"]:
                records.append(rec)
        return records


def write_simple_xlsx(xlsx_path: Path, headers: tuple[str, ...], rows: list[list[str]]) -> None:
    """Write a clean, Office-compatible .xlsx file using pure Python stdlib."""
    xlsx_path.parent.mkdir(parents=True, exist_ok=True)
    all_rows = [list(headers)] + rows

    sheet_rows_xml = []
    for r_num, row in enumerate(all_rows, start=1):
        cells_xml = []
        for c_idx, val in enumerate(row):
            col_ref = f"{_idx_to_col_letter(c_idx)}{r_num}"
            cells_xml.append(f'<c r="{col_ref}" t="inlineStr"><is><t>{xml_escape(str(val))}</t></is></c>')
        sheet_rows_xml.append(f'<row r="{r_num}">{"".join(cells_xml)}</row>')

    sheet_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        f'<sheetData>{"".join(sheet_rows_xml)}</sheetData>'
        "</worksheet>"
    )
    workbook_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        '<sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets>'
        "</workbook>"
    )
    wb_rels_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
        "</Relationships>"
    )
    root_rels_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
        "</Relationships>"
    )
    content_types_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        "</Types>"
    )

    with zipfile.ZipFile(xlsx_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", content_types_xml)
        zf.writestr("_rels/.rels", root_rels_xml)
        zf.writestr("xl/workbook.xml", workbook_xml)
        zf.writestr("xl/_rels/workbook.xml.rels", wb_rels_xml)
        zf.writestr("xl/worksheets/sheet1.xml", sheet_xml)


def load_or_create_salt(salt_path: Path, ephemeral: bool = False) -> str:
    env_salt = os.environ.get("OASIS_ROSTER_SALT", "").strip()
    if env_salt:
        return env_salt
    if ephemeral:
        return "mock-only-non-secret-salt-v1"
    if salt_path.exists():
        return salt_path.read_text(encoding="utf-8").strip()
    salt_path.parent.mkdir(parents=True, exist_ok=True)
    salt = secrets.token_hex(32)
    salt_path.write_text(salt + "\n", encoding="utf-8")
    os.chmod(salt_path, 0o600)
    return salt


def hmac_token(salt: str, namespace: str, value: str) -> str:
    raw = f"{namespace}:{value.strip().lower()}".encode("utf-8")
    return hmac.new(salt.encode("utf-8"), raw, hashlib.sha256).hexdigest()[:32]


def resolve_i18n(zh_name: str, i18n_map: dict[str, dict[str, str]], fallback_prefix: str) -> dict[str, str]:
    entry = i18n_map.get(zh_name)
    if isinstance(entry, dict):
        return {
            "zh": entry.get("zh") or zh_name,
            "en": entry.get("en") or f"{fallback_prefix} (EN pending)",
            "ja": entry.get("ja") or f"{fallback_prefix}（日本語翻訳待ち）",
        }
    return {
        "zh": zh_name,
        "en": f"{fallback_prefix} (EN pending)",
        "ja": f"{fallback_prefix}（日本語翻訳待ち）",
    }


def build_roster_bundle(
    records: list[dict[str, str]],
    salt: str,
    is_mock: bool,
    i18n_map: dict[str, dict[str, str]] | None = None,
    pilot_o3_name: str | None = None,
) -> dict:
    """Convert raw rows into a ZERO-PII runtime bundle + roster_sync payload."""
    i18n_lookup = i18n_map or {}

    # Identify which employee names appear as managers (by normalized name) so we can set isManager
    manager_names = {r["manager"].strip() for r in records if _norm_org(r["manager"])}

    # Group employees into O-3 -> O-4 -> O-5 hierarchy
    o3_buckets: dict[str, list[dict[str, str]]] = defaultdict(list)
    for r in records:
        o3_buckets[r["o3"].strip()].append(r)

    sorted_o3 = sorted(o3_buckets.items(), key=lambda kv: (-len(kv[1]), kv[0]))

    departments = []
    sync_departments = []
    member_index = []
    o4_total = 0
    o5_total = 0
    o3_fog_count = 0
    o4_fog_count = 0
    o5_fog_count = 0

    for idx_o3, (o3_name, o3_rows) in enumerate(sorted_o3, start=1):
        dept_id = f"dept_o3_{idx_o3:02d}"
        o3_count = len(o3_rows)
        o3_fog = o3_count < FOG_PRIVACY_MIN_MEMBERS
        if o3_fog:
            o3_fog_count += 1

        is_pilot = (o3_name == pilot_o3_name) if pilot_o3_name else (idx_o3 == 1)
        o3_i18n = resolve_i18n(o3_name, i18n_lookup, f"Division {idx_o3:02d}")
        group_i18n = GROUP_O3_FOG_I18N if o3_fog else GROUP_O3_I18N

        # Bucket O-4s (skipping '-' which represents direct reports under O-3)
        o4_buckets: dict[str, list[dict[str, str]]] = defaultdict(list)
        direct_o3_rows: list[dict[str, str]] = []
        for row in o3_rows:
            o4_clean = _norm_org(row.get("o4", ""))
            if o4_clean:
                o4_buckets[o4_clean].append(row)
            else:
                direct_o3_rows.append(row)

        sub_teams_o4 = []
        row_to_o4_id: dict[int, str | None] = {}
        row_to_o5_id: dict[int, str | None] = {}

        for idx_o4, (o4_name, o4_rows) in enumerate(
            sorted(o4_buckets.items(), key=lambda kv: (-len(kv[1]), kv[0])), start=1
        ):
            o4_total += 1
            o4_id = f"{dept_id}_o4_{idx_o4:02d}"
            o4_count = len(o4_rows)
            o4_fog = o4_count < FOG_PRIVACY_MIN_MEMBERS
            if o4_fog:
                o4_fog_count += 1
            o4_i18n = resolve_i18n(o4_name, i18n_lookup, f"Team {idx_o3:02d}-{idx_o4:02d}")

            o5_buckets: dict[str, list[dict[str, str]]] = defaultdict(list)
            for row in o4_rows:
                row_to_o4_id[id(row)] = o4_id
                o5_clean = _norm_org(row.get("o5", ""))
                if o5_clean:
                    o5_buckets[o5_clean].append(row)

            sub_teams_o5 = []
            for idx_o5, (o5_name, o5_rows) in enumerate(
                sorted(o5_buckets.items(), key=lambda kv: (-len(kv[1]), kv[0])), start=1
            ):
                o5_total += 1
                o5_id = f"{o4_id}_o5_{idx_o5:02d}"
                o5_count = len(o5_rows)
                o5_fog = o5_count < FOG_PRIVACY_MIN_MEMBERS
                if o5_fog:
                    o5_fog_count += 1
                o5_i18n = resolve_i18n(o5_name, i18n_lookup, f"Pod {idx_o3:02d}-{idx_o4:02d}-{idx_o5:02d}")
                for row in o5_rows:
                    row_to_o5_id[id(row)] = o5_id
                sub_teams_o5.append(
                    {
                        "id": o5_id,
                        "level": "O-5",
                        "parentId": o4_id,
                        "name": o5_i18n["zh"],
                        "nameI18n": o5_i18n,
                        "memberCount": o5_count,
                        "fogMasked": o5_fog,
                        "mergeIntoParent": o5_fog,
                    }
                )

            sub_teams_o4.append(
                {
                    "id": o4_id,
                    "level": "O-4",
                    "parentId": dept_id,
                    "name": o4_i18n["zh"],
                    "nameI18n": o4_i18n,
                    "memberCount": o4_count,
                    "fogMasked": o4_fog,
                    "mergeIntoParent": o4_fog,
                    "subTeams": sub_teams_o5,
                }
            )

        # Build salted zero-PII member lookup records
        for row in o3_rows:
            emp_name = row["emp_name"].strip()
            mgr_name = _norm_org(row["manager"])
            member_index.append(
                {
                    "empIdHash": hmac_token(salt, "emp_id", row["emp_id"]),
                    "emailHash": hmac_token(salt, "email", row["email"]),
                    "deptId": dept_id,
                    "o4Id": row_to_o4_id.get(id(row)),
                    "o5Id": row_to_o5_id.get(id(row)),
                    "managerHash": hmac_token(salt, "manager", mgr_name) if mgr_name else None,
                    "isManager": emp_name in manager_names,
                    "role": "manager" if emp_name in manager_names else "employee",
                }
            )

        dept_obj = {
            "id": dept_id,
            "level": "O-3",
            "gardenMapSlot": ((idx_o3 - 1) % 11) + 1,
            "name": o3_i18n["zh"],
            "nameI18n": o3_i18n,
            "group": group_i18n["zh"],
            "groupI18n": group_i18n,
            "lead": ROLE_LEAD_I18N["zh"],
            "leadI18n": ROLE_LEAD_I18N,
            "memberCount": o3_count,
            "directMemberCount": len(direct_o3_rows),
            "fogMasked": o3_fog,
            "mergeIntoParent": o3_fog,
            "isPilot": is_pilot,
            "baseConfig": {
                "dailyWorkTarget": 2,
                "gardenMapSlot": ((idx_o3 - 1) % 11) + 1,
            },
            "subTeams": sub_teams_o4,
        }
        departments.append(dept_obj)

        # Exact schema accepted by POST /api/oasis/admin/roster_sync (no PII!)
        sync_departments.append(
            {
                "id": dept_id,
                "name": o3_i18n["zh"],
                "nameI18n": o3_i18n,
                "group": group_i18n["zh"],
                "groupI18n": group_i18n,
                "lead": ROLE_LEAD_I18N["zh"],
                "leadI18n": ROLE_LEAD_I18N,
                "memberCount": o3_count,
                "fogMasked": o3_fog,
                "isPilot": is_pilot,
                "baseConfig": {
                    "dailyWorkTarget": 2,
                    "gardenMapSlot": ((idx_o3 - 1) % 11) + 1,
                },
            }
        )

    return {
        "meta": {
            "schemaVersion": SCHEMA_VERSION,
            "isMock": is_mock,
            "piiFree": True,
            "hashAlgorithm": "HMAC-SHA256-32hex",
            "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "locales": ["zh", "en", "ja"],
            "fogPrivacyMinMembers": FOG_PRIVACY_MIN_MEMBERS,
            "stats": {
                "totalEmployees": len(records),
                "o3Count": len(departments),
                "o3FogCount": o3_fog_count,
                "o4Count": o4_total,
                "o4FogCount": o4_fog_count,
                "o5Count": o5_total,
                "o5FogCount": o5_fog_count,
                "managerRoleCount": sum(1 for m in member_index if m["isManager"]),
            },
        },
        "departments": departments,
        "rosterSyncPayload": {
            "fogPrivacyMinMembers": FOG_PRIVACY_MIN_MEMBERS,
            "departments": sync_departments,
        },
        "memberIndex": member_index,
    }


def generate_mock_assets(repo_root: Path) -> None:
    """Generate 100% synthetic mock JSON + mock Excel matching the 1:1 org topology."""
    rows: list[list[str]] = []
    i18n_map: dict[str, dict[str, str]] = {}
    emp_seq = 1
    mgr_seq = 1

    for dept in MOCK_TOPOLOGY:
        i18n_map[dept["zh"]] = {"zh": dept["zh"], "en": dept["en"], "ja": dept["ja"]}
        dept_mgr_name = f"示例负责人{mgr_seq:02d}"
        mgr_seq += 1
        dept_first_row = True

        for o4 in dept["o4"]:
            o4_zh = o4["zh"]
            if o4_zh != "-":
                i18n_map[o4_zh] = {"zh": o4_zh, "en": o4["en"], "ja": o4["ja"]}

            o5_list = o4.get("o5", [])
            assigned_o5 = 0
            for o5 in o5_list:
                o5_zh = o5["zh"]
                i18n_map[o5_zh] = {"zh": o5_zh, "en": o5["en"], "ja": o5["ja"]}
                for _ in range(o5["count"]):
                    emp_name = dept_mgr_name if dept_first_row else f"演示成员{emp_seq:03d}"
                    mgr_col = "示例业务总监" if dept_first_row else dept_mgr_name
                    dept_first_row = False
                    rows.append(
                        [
                            f"MOCK-{emp_seq:04d}",
                            emp_name,
                            f"demo.member{emp_seq:03d}@example.invalid",
                            dept["zh"],
                            mgr_col,
                            o4_zh,
                            o5_zh,
                        ]
                    )
                    emp_seq += 1
                    assigned_o5 += 1

            remaining = o4["count"] - assigned_o5
            for _ in range(remaining):
                emp_name = dept_mgr_name if dept_first_row else f"演示成员{emp_seq:03d}"
                mgr_col = "示例业务总监" if dept_first_row else dept_mgr_name
                dept_first_row = False
                rows.append(
                    [
                        f"MOCK-{emp_seq:04d}",
                        emp_name,
                        f"demo.member{emp_seq:03d}@example.invalid",
                        dept["zh"],
                        mgr_col,
                        o4_zh,
                        "-",
                    ]
                )
                emp_seq += 1

    mock_xlsx = repo_root / "config" / "org_roster_mock.xlsx"
    write_simple_xlsx(mock_xlsx, EXPECTED_HEADERS, rows)

    parsed_rows = read_xlsx_rows(mock_xlsx)
    bundle = build_roster_bundle(
        parsed_rows,
        salt=load_or_create_salt(repo_root / "local_secrets" / ".roster_salt", ephemeral=True),
        is_mock=True,
        i18n_map=i18n_map,
    )
    mock_json = repo_root / "config" / "org_roster.mock.json"
    mock_json.parent.mkdir(parents=True, exist_ok=True)
    mock_json.write_text(json.dumps(bundle, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"[OK] Generated synthetic mock Excel: {mock_xlsx} ({len(rows)} rows)")
    print(f"[OK] Generated synthetic mock JSON:  {mock_json}")
    print("[STATS]", json.dumps(bundle["meta"]["stats"], ensure_ascii=False))


def export_i18n_skeleton(records: list[dict[str, str]], out_path: Path) -> None:
    """Create or merge a local-only trilingual org translation map (NEVER commit to Git!)."""
    existing: dict[str, dict[str, str]] = {}
    if out_path.exists():
        existing = json.loads(out_path.read_text(encoding="utf-8"))

    org_names: list[tuple[str, str]] = []
    seen: set[str] = set()
    for r in records:
        for level, col in (("O-3", "o3"), ("O-4", "o4"), ("O-5", "o5")):
            name = _norm_org(r.get(col, ""))
            if name and name not in seen:
                seen.add(name)
                org_names.append((level, name))

    merged: dict[str, dict[str, str]] = {}
    for level, name in org_names:
        prev = existing.get(name, {})
        merged[name] = {
            "level": level,
            "zh": prev.get("zh") or name,
            "en": prev.get("en") or "",
            "ja": prev.get("ja") or "",
        }

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(merged, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.chmod(out_path, 0o600)
    print(f"[OK] Exported local-only i18n skeleton: {out_path} ({len(merged)} unique org nodes)")


def push_to_server(base_url: str, payload: dict, allow_remote: bool) -> None:
    parsed = urllib.parse.urlparse(base_url)
    if parsed.hostname not in ("127.0.0.1", "localhost", "::1") and not allow_remote:
        raise ValueError(
            f"Refusing to push roster to non-localhost URL '{base_url}' without --allow-remote."
        )
    url = base_url.rstrip("/") + "/api/oasis/admin/roster_sync"
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json; charset=utf-8"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        body = resp.read().decode("utf-8", errors="replace")
        print(f"[OK] Synced aggregated departments to {url} -> HTTP {resp.status}: {body[:240]}")


def audit_repository(repo_root: Path, real_xlsx: Path | None, only_paths: list[str] | None = None) -> int:
    """Verify ZERO real employee PII or org names appear in Git-visible files."""
    proc = subprocess.run(
        ["git", "-C", str(repo_root), "ls-files", "--cached", "--others", "--exclude-standard"],
        capture_output=True,
        text=True,
        check=True,
    )
    visible_files = [line.strip() for line in proc.stdout.splitlines() if line.strip()]
    if only_paths:
        prefixes = [p.rstrip("/") for p in only_paths]
        visible_files = [
            f for f in visible_files
            if any(f == p or f.startswith(p + "/") for p in prefixes)
        ]

    forbidden_tokens: list[tuple[str, str]] = []
    if real_xlsx is not None:
        records = read_xlsx_rows(real_xlsx)
        seen_tok: set[str] = set()
        for r in records:
            for kind, key in (
                ("emp_id", "emp_id"),
                ("emp_name", "emp_name"),
                ("email", "email"),
                ("manager", "manager"),
                ("o3", "o3"),
                ("o4", "o4"),
                ("o5", "o5"),
            ):
                val = _norm_org(r.get(key, ""))
                # Ignore ultra-short 1-char tokens to avoid false positives, check >=2 chars
                if len(val) >= 2 and val not in seen_tok:
                    seen_tok.add(val)
                    forbidden_tokens.append((kind, val))

    findings: list[tuple[str, str]] = []
    checked_files = 0
    for rel in visible_files:
        fp = repo_root / rel
        if not fp.is_file():
            continue
        if rel.startswith("local_secrets/"):
            findings.append((rel, "local_secrets/ file is NOT ignored by Git!"))
            continue
        # Only scan text-like files + mock xlsx
        if fp.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp", ".mp4", ".docx", ".db", ".pyc"}:
            continue
        checked_files += 1
        try:
            if fp.suffix.lower() == ".xlsx":
                content = "\n".join(json.dumps(x, ensure_ascii=False) for x in read_xlsx_rows(fp))
            else:
                content = fp.read_text(encoding="utf-8", errors="ignore")
        except Exception:
            continue
        for kind, tok in forbidden_tokens:
            if tok in content:
                findings.append((rel, f"matched confidential {kind} token (len={len(tok)})"))
                break

    if findings:
        print(f"[FAIL] Zero-leak audit found {len(findings)} issue(s) across {checked_files} Git-visible files:")
        for rel, msg in findings:
            print(f"  - {rel}: {msg}")
        return 1

    print(
        f"[PASS] Zero-leak audit passed! Scanned {checked_files} Git-visible files "
        f"against {len(forbidden_tokens)} confidential tokens -> 0 leaks."
    )
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Oasis Worldtree confidential org roster converter, mock generator & auditor."
    )
    parser.add_argument("--generate-mock", action="store_true", help="Generate 1:1 synthetic mock JSON + Excel in config/")
    parser.add_argument("--input", type=Path, help="Path to real HR Excel (.xlsx) for local-only conversion")
    parser.add_argument("--i18n-map", type=Path, help="Optional local-only JSON map of org zh -> {zh, en, ja}")
    parser.add_argument("--export-i18n-skeleton", type=Path, help="Export local-only org i18n skeleton JSON")
    parser.add_argument("--output", type=Path, default=Path("local_secrets/org_roster.runtime.json"), help="Output JSON path (must be gitignored)")
    parser.add_argument("--pilot-o3", type=str, default=None, help="Optional O-3 org name to mark isPilot=true")
    parser.add_argument("--push-local-server", type=str, default=None, help="Optional server URL to POST rosterSyncPayload")
    parser.add_argument("--allow-remote", action="store_true", help="Allow --push-local-server to target non-localhost URL")
    parser.add_argument("--audit-repo", action="store_true", help="Audit all Git-visible files for accidental PII/org leaks")
    parser.add_argument("--real-xlsx", type=Path, help="Real Excel used as ground-truth blocklist for --audit-repo")
    parser.add_argument("--paths", nargs="*", help="Optional relative file/dir paths to scope --audit-repo")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent

    if args.generate_mock:
        generate_mock_assets(repo_root)
        return 0

    if args.audit_repo:
        return audit_repository(repo_root, args.real_xlsx, args.paths)

    if args.input:
        records = read_xlsx_rows(args.input)
        if not records:
            raise ValueError(f"No data rows found in {args.input}")

        if args.export_i18n_skeleton:
            out_i18n = args.export_i18n_skeleton
            if not out_i18n.is_absolute():
                out_i18n = repo_root / out_i18n
            export_i18n_skeleton(records, out_i18n)

        i18n_map: dict[str, dict[str, str]] = {}
        if args.i18n_map:
            i18n_path = args.i18n_map if args.i18n_map.is_absolute() else (repo_root / args.i18n_map)
            if i18n_path.exists():
                i18n_map = json.loads(i18n_path.read_text(encoding="utf-8"))

        out_path = args.output if args.output.is_absolute() else (repo_root / args.output)
        if "local_secrets" not in out_path.parts:
            raise ValueError(
                f"Safety guard: real runtime output '{out_path}' MUST be placed inside gitignored 'local_secrets/'."
            )

        salt = load_or_create_salt(repo_root / "local_secrets" / ".roster_salt")
        bundle = build_roster_bundle(
            records,
            salt=salt,
            is_mock=False,
            i18n_map=i18n_map,
            pilot_o3_name=args.pilot_o3,
        )
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps(bundle, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        os.chmod(out_path, 0o600)

        print(f"[OK] Converted confidential workbook -> {out_path} (chmod 600, ZERO plaintext PII)")
        print("[STATS]", json.dumps(bundle["meta"]["stats"], ensure_ascii=False))

        if args.push_local_server:
            push_to_server(args.push_local_server, bundle["rosterSyncPayload"], args.allow_remote)
        return 0

    parser.print_help()
    return 0


if __name__ == "__main__":
    sys.exit(main())
