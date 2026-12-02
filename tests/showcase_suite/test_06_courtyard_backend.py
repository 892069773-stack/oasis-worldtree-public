# -*- coding: utf-8 -*-
"""
Layer 6B: Backend Courtyard Moments SQLite & API Logic Unit Tests (Isolated Temp DB, Zero Port Binding)
"""
import importlib.util
import os
import tempfile
import unittest

MVP_ROOT = str(__import__('pathlib').Path(__file__).resolve().parents[2])


class CourtyardBackendUnitTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmpdir = tempfile.TemporaryDirectory()
        os.environ["OASIS_DB_PATH"] = os.path.join(cls.tmpdir.name, "test_courtyard.db")
        spec = importlib.util.spec_from_file_location(
            "oasis_sync_server_ct",
            os.path.join(MVP_ROOT, "oasis_sync_server.py"),
        )
        cls.srv = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(cls.srv)
        cls.srv.init_storage()

    @classmethod
    def tearDownClass(cls):
        try:
            if getattr(cls.srv, "_DB_CONN", None) is not None:
                cls.srv._DB_CONN.close()
                cls.srv._DB_CONN = None
        except Exception:
            pass
        cls.tmpdir.cleanup()

    def test_01_valid_map_id_and_seeded_moments(self):
        self.assertIn("courtyard", self.srv.VALID_MAP_IDS)
        self.assertEqual(self.srv._normalize_map_id("courtyard"), "courtyard")
        res = self.srv.handle_get_courtyard_moments({"peerId": ["peer_ut_1"], "limit": ["60"]})
        self.assertTrue(res["ok"])
        self.assertGreaterEqual(len(res["moments"]), 6)
        av = next((m for m in res["moments"] if m["momentId"] == "seed_avengers5_news"), None)
        self.assertIsNotNone(av)
        self.assertIn("复仇者联盟5", av["headline"])
        self.assertEqual(av["likesCount"], 28)

    def test_02_post_like_comment_lifecycle_zero_pii(self):
        created = self.srv.handle_post_courtyard_moment(
            {
                "peerId": "peer_ut_secret_99",
                "wing": "sg",
                "category": "food",
                "authorAvatar": "🦦",
                "authorAlias": "狮城晚风獭 #888",
                "content": "在鱼尾狮庭院吹风喝冰 Teh-C，太惬意了！",
                "images": ["maps/map_courtyard_sg.webp?v=32.2"],
            }
        )
        self.assertTrue(created["ok"])
        mid = created["moment"]["momentId"]
        self.assertEqual(created["moment"]["wing"], "sg")
        self.assertEqual(created["moment"]["images"], ["maps/map_courtyard_sg.webp?v=32.2"])

        # Like toggle on + off
        l1 = self.srv.handle_post_courtyard_moment_like(
            {"momentId": "seed_avengers5_news", "peerId": "peer_ut_1", "authorAlias": "狮城晚风獭 #888"}
        )
        self.assertTrue(l1["ok"])
        self.assertTrue(l1["likedByMe"])
        self.assertEqual(l1["likesCount"], 29)

        l2 = self.srv.handle_post_courtyard_moment_like(
            {"momentId": "seed_avengers5_news", "peerId": "peer_ut_1", "authorAlias": "狮城晚风獭 #888"}
        )
        self.assertTrue(l2["ok"])
        self.assertFalse(l2["likedByMe"])
        self.assertEqual(l2["likesCount"], 28)

        # Comment
        c1 = self.srv.handle_post_courtyard_moment_comment(
            {"momentId": mid, "authorAlias": "樱花树下的猫 #111", "text": "下次也要去新加坡庭院打卡！"}
        )
        self.assertTrue(c1["ok"])
        self.assertEqual(c1["comment"]["text"], "下次也要去新加坡庭院打卡！")

        # Verify persisted via GET
        feed = self.srv.handle_get_courtyard_moments({"peerId": ["peer_ut_1"]})
        found = next((m for m in feed["moments"] if m["momentId"] == mid), None)
        self.assertIsNotNone(found)
        self.assertEqual(len(found["comments"]), 1)
        self.assertNotIn("peerId", found)

    def test_03_sensitive_data_hard_blocked(self):
        with self.assertRaises(self.srv.ApiClientError) as ctx1:
            self.srv.handle_post_courtyard_moment(
                {"wing": "us", "content": "泄露一个 Bearer demo_secret_token_9876543210 密钥"}
            )
        self.assertEqual(ctx1.exception.status_code, 400)
        self.assertTrue(ctx1.exception.payload.get("blocked"))

        with self.assertRaises(self.srv.ApiClientError) as ctx2:
            self.srv.handle_post_courtyard_moment_comment(
                {"momentId": "seed_avengers5_news", "text": "大家看看这份调薪名单和工资条"}
            )
        self.assertEqual(ctx2.exception.status_code, 400)
        self.assertTrue(ctx2.exception.payload.get("blocked"))

    def test_04_multiplayer_courtyard_ult_sync(self):
        res0 = self.srv.handle_get_courtyard_ult({"wing": ["jp"]})
        self.assertTrue(res0["ok"])
        self.assertIsNone(res0["ult"])

        posted = self.srv.handle_post_courtyard_ult(
            {
                "eventId": "ult_gojo_sync_99",
                "wing": "jp",
                "cameoId": "jp_gojo",
                "casterAlias": "樱花獭 #253",
            }
        )
        self.assertTrue(posted["ok"])
        self.assertEqual(posted["ult"]["cameoId"], "jp_gojo")

        polled = self.srv.handle_get_courtyard_ult({"wing": ["jp"]})
        self.assertTrue(polled["ok"])
        self.assertIsNotNone(polled["ult"])
        self.assertEqual(polled["ult"]["eventId"], "ult_gojo_sync_99")
        self.assertEqual(polled["ult"]["cameoId"], "jp_gojo")
        self.assertEqual(polled["ult"]["casterAlias"], "樱花獭 #253")

    def test_05_moments_self_delete_and_negative_rant_blocked(self):
        # Negative workplace rant ("不想上班") must be blocked with 400!
        with self.assertRaises(self.srv.ApiClientError) as ctx_rant:
            self.srv.handle_post_courtyard_moment(
                {"wing": "cn", "content": "真的不想上班了，每天摆烂等裁"}
            )
        self.assertEqual(ctx_rant.exception.status_code, 400)
        self.assertTrue(ctx_rant.exception.payload.get("blocked"))

        # Self-delete lifecycle with authorToken
        tok = "ut_owner_token_abc987"
        created = self.srv.handle_post_courtyard_moment(
            {
                "wing": "jp",
                "category": "life",
                "authorAlias": "抹茶猫 #555",
                "authorToken": tok,
                "content": "午休来庭院听唱片机里的琴尺八，真舒服！",
            }
        )
        mid = created["moment"]["momentId"]

        # Impostor token cannot delete (403)
        with self.assertRaises(self.srv.ApiClientError) as ctx_forbid:
            self.srv.handle_post_courtyard_moment_delete(
                {"momentId": mid, "authorToken": "wrong_impostor_tok"}
            )
        self.assertEqual(ctx_forbid.exception.status_code, 403)

        # Seed post cannot be deleted (400)
        with self.assertRaises(self.srv.ApiClientError) as ctx_seed:
            self.srv.handle_post_courtyard_moment_delete(
                {"momentId": "seed_avengers5_news", "authorToken": tok}
            )
        self.assertEqual(ctx_seed.exception.status_code, 400)

        # Author token deletes cleanly
        del_res = self.srv.handle_post_courtyard_moment_delete(
            {"momentId": mid, "authorToken": tok}
        )
        self.assertTrue(del_res["ok"])
        self.assertTrue(del_res["deleted"])
        feed = self.srv.handle_get_courtyard_moments({"peerId": ["peer_ut_1"]})
        self.assertIsNone(next((m for m in feed["moments"] if m["momentId"] == mid), None))

    def test_06_skill_duplicate_upload_anticheat_blocked(self):
        long_desc = "全球产品研发中心多语言界面巡检与按钮截断自动扫描工作流，一键输出中日英三语漏翻与溢出修复清单。"
        first = self.srv.handle_share_work(
            {
                "title": "多语言截断自动扫描 Skill",
                "category": "技术",
                "summary": long_desc,
                "content": long_desc + "\n支持 1360x860 窗口自适应巡检。",
                "author": "柴犬架构师 #808",
            }
        )
        self.assertTrue(first["ok"])

        with self.assertRaises(self.srv.ApiClientError) as ctx_dup:
            self.srv.handle_share_work(
                {
                    "title": "换皮重传：三语扫描器 v2",
                    "category": "技术",
                    "summary": long_desc,
                    "content": long_desc + "\n支持 1360x860 窗口自适应巡检。",
                    "author": "刷分水獭 #009",
                }
            )
        self.assertEqual(ctx_dup.exception.status_code, 400)
        self.assertEqual(ctx_dup.exception.payload.get("error"), "duplicate_skill_blocked")
        self.assertTrue(ctx_dup.exception.payload.get("duplicate"))

    def test_07_hrbp_person_whoami_and_cameo_audit_logs(self):
        # HRBP hash authorized as bp/hrbp
        hrbp_res = self.srv.handle_get_admin_whoami(
            {"userHash": ["a1b2c3d4e5f60718293a4b5c6d7e8f90"]}
        )
        self.assertTrue(hrbp_res["ok"])
        self.assertTrue(hrbp_res["personIsolation"])
        self.assertTrue(hrbp_res["authorized"])
        self.assertEqual(hrbp_res["role"], "bp")
        self.assertEqual(hrbp_res["backendRole"], "hrbp")

        # Regular user hash unauthorized
        reg_res = self.srv.handle_get_admin_whoami(
            {"userHash": ["11112222333344445555666677778888"]}
        )
        self.assertTrue(reg_res["personIsolation"])
        self.assertFalse(reg_res["authorized"])
        self.assertEqual(reg_res["role"], "none")

        # Anonymous cameo chat audit log strips PII and stores cleanly
        logged = self.srv.handle_post_cameo_chat_log(
            {
                "wing": "jp",
                "cameoId": "jp_gojo",
                "cameoName": "五条悟",
                "userText": "联系 test_user@example.com 放个大招！",
                "npcReply": "领域展开·无量空处！",
                "blocked": False,
            }
        )
        self.assertTrue(logged["ok"])
        logs = self.srv.handle_get_admin_cameo_logs({"role": ["hrbp"]})
        self.assertTrue(logs["ok"])
        self.assertGreaterEqual(len(logs["logs"]), 1)
        self.assertNotIn("test_user@example.com", logs["logs"][0]["userText"])

    def test_08_rebalanced_rewards_catalog_tumbler_price(self):
        cat = self.srv.handle_get_rewards_catalog()
        self.assertTrue(cat["ok"])
        items = cat.get("items") or cat.get("catalog") or []
        tumbler = next((x for x in items if x.get("id") == "g_tumbler"), None)
        if tumbler is not None:
            self.assertGreaterEqual(int(tumbler.get("cost") or tumbler.get("points") or 0), 2000)

    def test_09_v33_gacha_hall_map_and_normal_chinese_moments_pass(self):
        self.assertIn("gacha_hall", self.srv.VALID_MAP_IDS)
        self.assertEqual(self.srv._normalize_map_id("gacha_hall"), "gacha_hall")

        normal_chinese_posts = [
            "今天江南庭院的风景真美呀！🌸",
            "今天好忙呀，想喝冰美式，求推荐歌单！",
            "今天吃了妈妈的菜，天津大麻花配超大麻辣烫真香！",
            "梅雨天衣服晾不干了，研究一下固体废物环保回收～",
        ]
        for idx, text in enumerate(normal_chinese_posts):
            res = self.srv.handle_post_courtyard_moment(
                {
                    "wing": "cn",
                    "category": "life",
                    "authorAlias": f"江南水獭 #{300 + idx}",
                    "content": text,
                }
            )
            self.assertTrue(res["ok"], f"Normal Chinese sentence must pass: {text}")
            self.assertEqual(res["moment"]["content"], text)

        with self.assertRaises(self.srv.ApiClientError) as ctx_rant:
            self.srv.handle_post_courtyard_moment(
                {"wing": "cn", "content": "不想上班"}
            )
        self.assertEqual(ctx_rant.exception.status_code, 400)
        self.assertTrue(ctx_rant.exception.payload.get("blocked"))

    def test_10_v33_courtyard_jukebox_multiplayer_sync_and_stop(self):
        init_res = self.srv.handle_get_courtyard_jukebox({"wing": ["jp"]})
        self.assertTrue(init_res["ok"])
        self.assertFalse(init_res["active"])

        posted = self.srv.handle_post_courtyard_jukebox(
            {
                "wing": "jp",
                "trackId": "qq_jay_qingtian",
                "title": "晴天",
                "artist": "周杰伦",
                "audioUrl": "media/bgm/bgm_courtyard_jp.mp3?v=33.0",
                "djAlias": "樱花DJ獭 #253",
            }
        )
        self.assertTrue(posted["ok"])
        self.assertTrue(posted["active"])
        self.assertEqual(posted["broadcast"]["title"], "晴天")

        polled = self.srv.handle_get_courtyard_jukebox({"wing": ["jp"]})
        self.assertTrue(polled["ok"])
        self.assertTrue(polled["active"])
        self.assertEqual(polled["broadcast"]["title"], "晴天")
        self.assertEqual(polled["broadcast"]["djAlias"], "樱花DJ獭 #253")
        self.assertGreaterEqual(polled["broadcast"]["elapsedMs"], 0)

        # Jukebox sync overlay must NEVER leak into Moments feed
        feed = self.srv.handle_get_courtyard_moments({"peerId": ["peer_ut_1"]})
        self.assertFalse(
            any(str(m.get("momentId", "")).startswith("__jukebox_") for m in feed["moments"])
        )

        stopped = self.srv.handle_post_courtyard_jukebox({"wing": "jp", "action": "stop"})
        self.assertTrue(stopped["ok"])
        self.assertFalse(stopped["active"])
        after_stop = self.srv.handle_get_courtyard_jukebox({"wing": ["jp"]})
        self.assertFalse(after_stop["active"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
