# -*- coding: utf-8 -*-
"""
Layer 1: Backend Unit & API Contract Test Suite (Python unittest)
Target: Oasis Studio Global Product Division Intranet Version (v32.1-mvp) — oasis_sync_server.py & import_org_roster.py
Runs against an isolated ephemeral SQLite DB on a dedicated test port (never mutates live data!).
"""
import importlib.util
import json
import os
import socket
import subprocess
import sys
import tempfile
import time
import unittest
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TEST_PORT = 0
BASE_URL = ""


def _pick_free_port():
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def http_json(method, path, body=None, headers=None):
    hdrs = {"Accept": "application/json"}
    data = None
    if body is not None:
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        hdrs["Content-Type"] = "application/json; charset=utf-8"
    if headers:
        hdrs.update(headers)
    req = urllib.request.Request(BASE_URL + path, data=data, headers=hdrs, method=method)
    try:
        with urllib.request.urlopen(req, timeout=8) as r:
            return r.status, json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", errors="replace")
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"raw": raw}


class IntranetBackendUnitTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        global TEST_PORT, BASE_URL
        TEST_PORT = _pick_free_port()
        BASE_URL = f"http://127.0.0.1:{TEST_PORT}"
        cls._tmp = tempfile.TemporaryDirectory(prefix="oasis_ut_")
        env = os.environ.copy()
        env["HOST"] = "127.0.0.1"
        env["PORT"] = str(TEST_PORT)
        env["OASIS_DB_PATH"] = os.path.join(cls._tmp.name, "test_oasis.db")
        env["OASIS_CLEAN_GRAYSCALE"] = "1"
        cls._proc = subprocess.Popen(
            [sys.executable, str(ROOT / "oasis_sync_server.py")],
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        try:
            for _ in range(40):
                if cls._proc.poll() is not None:
                    err = (cls._proc.stderr.read() or b"").decode("utf-8", errors="replace")
                    raise RuntimeError(f"Isolated test server exited early (code={cls._proc.returncode}): {err}")
                try:
                    st, body = http_json("GET", "/api/oasis/health")
                    if st == 200 and body.get("ok"):
                        return
                except Exception:
                    time.sleep(0.2)
            raise RuntimeError("Isolated test server failed to start on port " + str(TEST_PORT))
        except Exception:
            cls.tearDownClass()
            raise

    @classmethod
    def tearDownClass(cls):
        if getattr(cls, "_proc", None):
            cls._proc.terminate()
            try:
                cls._proc.wait(timeout=5)
            except Exception:
                cls._proc.kill()
        if getattr(cls, "_tmp", None):
            cls._tmp.cleanup()

    def test_01_roster_importer_zero_pii_and_hmac_determinism(self):
        """UT-01: Salted HMAC-SHA256 irreversibility, determinism, and <7 fog flag calculation."""
        spec = importlib.util.spec_from_file_location("imp_mod", str(ROOT / "scripts" / "import_org_roster.py"))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)

        h1 = mod.hmac_token("test-salt-1", "email", "alice@example.invalid")
        h2 = mod.hmac_token("test-salt-1", "email", "ALICE@example.invalid")
        h3 = mod.hmac_token("test-salt-2", "email", "alice@example.invalid")
        self.assertEqual(h1, h2, "Case-insensitive email hashing must be deterministic")
        self.assertNotEqual(h1, h3, "Different salts must produce distinct hashes")
        self.assertEqual(len(h1), 32)

        sample_records = [
            {"emp_id": f"E{i:04d}", "emp_name": f"User{i}", "email": f"u{i}@example.invalid", "o3": "大部门A", "manager": "经理甲", "o4": "团队1", "o5": ""}
            for i in range(10)
        ] + [
            {"emp_id": f"E900{i}", "emp_name": f"Small{i}", "email": f"s{i}@example.invalid", "o3": "小微部B", "manager": "经理乙", "o4": "微组1", "o5": ""}
            for i in range(4)
        ]
        bundle = mod.build_roster_bundle(sample_records, salt="unit-salt", is_mock=True)
        raw_str = json.dumps(bundle, ensure_ascii=False)
        self.assertNotIn("User0", raw_str)
        self.assertNotIn("u0@example.invalid", raw_str)
        self.assertNotIn("E0000", raw_str)
        by_name = {d["name"]: d for d in bundle["departments"]}
        self.assertFalse(by_name["大部门A"]["fogMasked"])
        self.assertTrue(by_name["小微部B"]["fogMasked"])

    def test_02_health_and_departments_real_o3_trilingual_contract(self):
        """UT-02: /api/oasis/health & /api/oasis/departments return 11 real O-3 depts (CN/EN/JA), 15 managers, 0 PII."""
        st, health = http_json("GET", "/api/oasis/health")
        self.assertEqual(st, 200)
        self.assertTrue(health["ok"])

        st, data = http_json("GET", "/api/oasis/departments")
        self.assertEqual(st, 200)
        self.assertTrue(data["ok"])
        self.assertEqual(len(data["departments"]), 11)
        self.assertEqual(len(data["managers"]), 15)
        self.assertTrue(data["rosterMeta"]["piiFree"])
        self.assertEqual(data["totalHeadcountAll"], 326)

        fog_depts = [d for d in data["departments"] if d.get("fogMasked")]
        self.assertEqual(len(fog_depts), 2)
        for d in data["departments"]:
            ni = d.get("nameI18n") or {}
            self.assertTrue(ni.get("zh") and ni.get("en") and ni.get("ja"), f"Missing i18n on {d['id']}")
        blob = json.dumps(data, ensure_ascii=False)
        self.assertNotIn("@oasis-studio.example", blob.lower())
        self.assertNotIn("memberIndex", blob)

    def test_03_world_tree_crud_xss_and_boundary_validation(self):
        """UT-03: World Tree post -> wall read -> +1 resonance -> comment + empty/XSS boundary validation."""
        # Empty post rejected 400
        st_bad, _ = http_json("POST", "/api/oasis/tree_post", {"deptId": "dept_o3_01", "text": "   "})
        self.assertEqual(st_bad, 400)

        # Valid post with XSS-like text safely stored/escaped
        st, created = http_json("POST", "/api/oasis/tree_post", {
            "peerId": "ut_peer_tree_1",
            "deptId": "dept_o3_01",
            "category": "AI工具与提效",
            "text": "建议提供统一的模型测试配额池 <script>alert(1)</script>",
            "visibility": "public",
        })
        self.assertEqual(st, 200)
        self.assertTrue(created["ok"])
        pid = created["post"].get("postId") or created["post"].get("id")
        self.assertTrue(pid, f"Missing postId in response: {created['post']}")

        # Read back from wall
        st_w, wall = http_json("GET", "/api/oasis/tree_wall?deptId=dept_o3_01&scope=dept")
        self.assertEqual(st_w, 200)
        self.assertTrue(any((p.get("postId") or p.get("id")) == pid for p in wall["posts"]))

        # +1 Resonance
        st_l, liked = http_json("POST", "/api/oasis/tree_like", {"postId": pid, "peerId": "ut_peer_tree_2"})
        self.assertEqual(st_l, 200)
        self.assertGreaterEqual(int(liked.get("resonance", 0)), 2)

        # Comment
        st_c, cm = http_json("POST", "/api/oasis/tree_comment", {"postId": pid, "peerId": "ut_peer_tree_2", "text": "非常同意！"})
        self.assertEqual(st_c, 200)
        self.assertTrue(cm["ok"])

    def test_04_daily_mood_checkin_antifarm_and_validation(self):
        """UT-04: Daily mood rejects invalid mood (400), awards +25 once/day, 0 on duplicate same-day submission."""
        peer = "ut_peer_mood_01"
        st_bad, _ = http_json("POST", "/api/oasis/daily_checkin", {"peerId": peer, "mood": "unknown_xyz"})
        self.assertEqual(st_bad, 400)

        st1, r1 = http_json("POST", "/api/oasis/daily_checkin", {"peerId": peer, "deptId": "dept_o3_02", "mood": "good"})
        self.assertEqual(st1, 200)
        self.assertTrue(r1["ok"])
        self.assertGreater(int(r1.get("starlightAwarded", 0)), 0)

        st2, r2 = http_json("POST", "/api/oasis/daily_checkin", {"peerId": peer, "deptId": "dept_o3_02", "mood": "good"})
        self.assertEqual(st2, 200)
        self.assertEqual(int(r2.get("starlightAwarded", 0)), 0, "Repeat check-in same day must award 0 starlight")

    def test_05_bp_whisper_and_strict_rbac_isolation(self):
        """UT-05: Private BP whispers NEVER leak to Director or Dept Lead overviews; ONLY HRBP sees them."""
        st, w = http_json("POST", "/api/oasis/bp_whisper", {
            "peerId": "ut_peer_bp_01",
            "deptId": "dept_o3_02",
            "tag": "成长支持",
            "text": "这是一条仅 HRBP 可见的私密心理支持测试消息",
        })
        self.assertEqual(st, 200)
        self.assertTrue(w["ok"])
        tc = w["whisper"]["ticketCode"]

        # Employee own Echo Box can see own whisper
        st_e, echo = http_json("GET", "/api/oasis/bp_echo_box?peerId=ut_peer_bp_01")
        self.assertEqual(st_e, 200)
        self.assertTrue(any(x["ticketCode"] == tc for x in echo["whispers"]))

        # Director overview MUST NOT contain bpWhispers
        st_d, ov_dir = http_json("GET", "/api/oasis/admin/overview?role=director&deptId=all_bu")
        self.assertEqual(st_d, 200)
        self.assertEqual(ov_dir["bpWhispers"], [])
        self.assertNotIn(tc, json.dumps(ov_dir, ensure_ascii=False))

        # Dept Lead overview MUST NOT contain bpWhispers
        st_m, ov_mgr = http_json("GET", "/api/oasis/admin/overview?role=manager&deptId=dept_o3_02")
        self.assertEqual(st_m, 200)
        self.assertEqual(ov_mgr["bpWhispers"], [])
        self.assertNotIn(tc, json.dumps(ov_mgr, ensure_ascii=False))

        # HRBP overview MUST receive bpWhispers
        st_b, ov_bp = http_json("GET", "/api/oasis/admin/overview?role=hrbp&deptId=all_bu")
        self.assertEqual(st_b, 200)
        self.assertTrue(any(x["ticketCode"] == tc for x in ov_bp["bpWhispers"]))

    def test_06_admin_auth_gate_and_password_rotation(self):
        """UT-06: Admin role login rejects wrong pwd (401), accepts defaults, and rotates password cleanly."""
        st_fail, _ = http_json("POST", "/api/oasis/admin/auth", {"role": "director", "password": "wrong-password"})
        self.assertEqual(st_fail, 401)

        for role, pwd in [("director", "oasis-director"), ("dept_lead", "oasis-lead"), ("bp", "oasis-hrbp")]:
            st_ok, res = http_json("POST", "/api/oasis/admin/auth", {"role": role, "password": pwd})
            self.assertEqual(st_ok, 200, f"Login failed for {role}")
            self.assertTrue(res["ok"] and res.get("token"))

        # Rotate dept_lead password in isolated test DB
        st_ch, ch = http_json("POST", "/api/oasis/admin/auth/change_password", {
            "role": "dept_lead",
            "oldPassword": "oasis-lead",
            "newPassword": "oasis-lead-new99",
        })
        self.assertEqual(st_ch, 200)
        self.assertTrue(ch["ok"])

        st_old, _ = http_json("POST", "/api/oasis/admin/auth", {"role": "dept_lead", "password": "oasis-lead"})
        self.assertEqual(st_old, 401)
        st_new, _ = http_json("POST", "/api/oasis/admin/auth", {"role": "dept_lead", "password": "oasis-lead-new99"})
        self.assertEqual(st_new, 200)

    def test_07_fog_privacy_both_org_and_manager_views_and_trends(self):
        """UT-07: <7 headcount forces fogMasked=True on BOTH O-3 depts (dept_o3_10/11) AND managers (mgr_10..15) + trends 200 OK."""
        # Fog O-3 dept (<7)
        st1, ov_fog_org = http_json("GET", "/api/oasis/admin/overview?role=director&scopeType=org&deptId=dept_o3_10")
        self.assertEqual(st1, 200)
        self.assertTrue(ov_fog_org["fogMasked"])
        self.assertTrue(all(d["score"] is None and d["fogMasked"] for d in ov_fog_org["dimensions"]))
        self.assertTrue(ov_fog_org["dailyMoodSummary"]["fogMasked"])

        # Standard cross-O-3 manager (>=7)
        st2, ov_mgr1 = http_json("GET", "/api/oasis/admin/overview?role=director&scopeType=manager&deptId=mgr_01")
        self.assertEqual(st2, 200)
        self.assertFalse(ov_mgr1["fogMasked"])
        self.assertTrue(ov_mgr1["deptInfo"].get("isManagerScope"))
        self.assertGreater(int(ov_mgr1["deptInfo"].get("o3Count", 0)), 1)

        # Fog manager (<7)
        st3, ov_fog_mgr = http_json("GET", "/api/oasis/admin/overview?role=director&scopeType=manager&deptId=mgr_10")
        self.assertEqual(st3, 200)
        self.assertTrue(ov_fog_mgr["fogMasked"])
        self.assertTrue(all(d["score"] is None for d in ov_fog_mgr["dimensions"]))

        # Trends API supports mgr_01 (200 non-fog) and mgr_10 (200 fogMasked)
        st4, tr1 = http_json("GET", "/api/oasis/admin/trends?granularity=month&role=director&deptId=mgr_01")
        self.assertEqual(st4, 200)
        self.assertTrue(tr1["ok"] and not tr1.get("fogMasked"))

        st5, tr2 = http_json("GET", "/api/oasis/admin/trends?granularity=month&role=director&deptId=mgr_10")
        self.assertEqual(st5, 200)
        self.assertTrue(tr2["ok"] and tr2.get("fogMasked"))

    def test_08_skill_upload_secret_guardrail_and_redemption_code(self):
        """UT-08: Skill upload blocks leaked API keys / salary secrets (400) & Starlight redemption issues unique anonymous code."""
        st_blk, blk = http_json("POST", "/api/oasis/share_work", {
            "peerId": "ut_peer_sk_1",
            "deptId": "dept_o3_01",
            "title": "危险测试脚本",
            "body": "const apiKey = 'Bearer demo_secret_token_9876543210';",
            "category": "技术",
        })
        self.assertIn(st_blk, (400, 422), f"API key leakage in Skill must be blocked, got {st_blk}: {blk}")
        self.assertEqual(blk.get("error"), "sensitive_data_blocked")

        st_hr, hr_blk = http_json("POST", "/api/oasis/share_work", {
            "peerId": "ut_peer_sk_2",
            "deptId": "dept_o3_01",
            "title": "薪资表汇总模板",
            "skillMd": "用于导出全员底薪与工资条明细",
            "category": "运营",
        })
        self.assertIn(st_hr, (400, 422), f"HR salary leakage in Skill must be blocked, got {st_hr}: {hr_blk}")

        # Starlight reward catalog & anonymous redemption code
        st_cat, cat = http_json("GET", "/api/oasis/rewards/catalog")
        self.assertEqual(st_cat, 200)
        self.assertTrue(cat["ok"])
        items = cat.get("catalog") or cat.get("items") or []
        if items:
            st_red, red = http_json("POST", "/api/oasis/rewards/redeem", {
                "peerId": "ut_peer_red_1",
                "rewardId": items[0].get("id"),
                "points": 9999,
            })
            self.assertEqual(st_red, 200)
            code = (red.get("voucher") or {}).get("code") or red.get("code") or ""
            self.assertTrue(code.startswith("OASIS-"), f"Expected OASIS- code, got {code}")


if __name__ == "__main__":
    unittest.main(verbosity=2)
