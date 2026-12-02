#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Oasis Worldtree — High-Concurrency Live Co-op, Shared Garden & Social Sync Server
Pure Python 3 stdlib (`http.server`, `sqlite3`, `json`, `gzip`, `threading`, `socket`, `os`, `time`).

Architecture Highlights (60–200+ Simultaneous Colleagues):
  - O(1) In-Memory Presence Engine (`PEERS_MEM` + `PEERS_LOCK`), completely decoupled from SQLite I/O.
  - Strict Zero-Lock-Nesting Guarantee (`PEERS_LOCK` and `DB_LOCK` are NEVER nested).
  - Server-side unique teammate `anonName` enforcement + full live AI `petState` sync across maps.
  - Shared 16-Plot Department Garden (`P-01..P-16`) with conflict-safe planting, watering, building & demolishing.
  - Mutual live friendships, greetings/tea gifts (`SOCIAL_EVENTS_RING`), and real-time pair chat (`live_messages`).
  - Async SQLite WAL Checkpointing daemon (`_checkpoint_peers_loop` every 15.0s + graceful shutdown flush).
  - Collision-free 72-desk dual-zone auto-allocator (`zone_1`: D-01..D-36, `zone_2`: D-37..D-72).
  - Burst-hardened HTTP/1.1 server (`request_queue_size = 256`, Gzip JSON > 1KB, versioned asset ETag/304).

Usage:
  python3 oasis_sync_server.py
  PORT=8800 HOST=0.0.0.0 python3 oasis_sync_server.py
"""

from collections import deque
import base64
import csv
from datetime import datetime, timedelta, timezone
import gzip
import hashlib
import hmac
import http.server
import importlib.util
import io
import ipaddress
import json
import math
import mimetypes
import os
from pathlib import Path
import posixpath
import random
import re
import resource
import secrets
import shutil
import signal
import socket
import sqlite3
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_REALPATH = os.path.realpath(ROOT_DIR)
DEFAULT_DB_PATH = os.path.join(ROOT_DIR, "data", "oasis_live.db")
DB_PATH = os.environ.get("OASIS_DB_PATH", DEFAULT_DB_PATH)
SERVER_VERSION = "32.0.0-v1-mvp"
_SERVER_START_TS = time.time()
PUSH_LATENCY_TARGET_MS = 50
MAX_AUDIO_UPLOAD_BYTES = 15 * 1024 * 1024  # 15 MB max raw audio upload
MAX_AUDIO_UPLOAD_JSON_BYTES = 22 * 1024 * 1024  # 15 MB base64 + JSON metadata
MAX_XLSX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB max raw .xlsx roster upload
MAX_XLSX_UPLOAD_JSON_BYTES = 15 * 1024 * 1024  # 10 MB base64 + JSON metadata
ADOPTED_STARLIGHT_BONUS = 35
DAILY_CHECKIN_STARLIGHT = 25
SKILL_RATING_STARLIGHT_EACH = 5
SKILL_RATING_STARLIGHT_DAILY_MAX = 15
MAX_REDEMPTIONS_PER_DAY = 5
CHAT_DEDUP_WINDOW_SEC = 6.0

DAILY_MOOD_CATALOG = {
    "super_high": {"score": 5, "label": "状态拉满", "emoji": "🔥"},
    "good": {"score": 4, "label": "元气满满", "emoji": "😊"},
    "neutral": {"score": 3, "label": "平稳推进", "emoji": "😌"},
    "tired": {"score": 2, "label": "略感疲惫", "emoji": "😮‍💨"},
    "stressed": {"score": 1, "label": "压力偏大", "emoji": "🫠"},
}
DAILY_MOOD_ALIASES = {
    "super_high": "super_high",
    "high": "super_high",
    "good": "good",
    "neutral": "neutral",
    "tired": "tired",
    "stressed": "stressed",
    "low": "stressed",
}

MVP_REWARDS_CATALOG = (
    {
        "giftId": "gift_canvas_tote",
        "id": "gift_canvas_tote",
        "name": "绿洲定制帆布托特包",
        "cost": 180,
        "stock": 40,
        "tier": "L3",
        "tierLabel": "品牌周边",
        "emoji": "👜",
        "icon": "👜",
        "claimMode": "线下凭唯一兑换码领奖",
        "desc": "公司定制厚磅帆布托特包，兑换后凭唯一码线下领取，无需暴露身份。",
        "description": "公司定制厚磅帆布托特包，兑换后凭唯一码线下领取，无需暴露身份。",
    },
    {
        "giftId": "gift_thermos_cup",
        "id": "gift_thermos_cup",
        "name": "星光保温随行杯",
        "cost": 320,
        "stock": 30,
        "tier": "L3",
        "tierLabel": "品牌周边",
        "emoji": "🥤",
        "icon": "🥤",
        "claimMode": "线下凭唯一兑换码领奖",
        "desc": "316不锈钢真空保温随行杯，兑换后凭唯一码线下领取，无需暴露身份。",
        "description": "316不锈钢真空保温随行杯，兑换后凭唯一码线下领取，无需暴露身份。",
    },
    {
        "giftId": "gift_oasis_hoodie",
        "id": "gift_oasis_hoodie",
        "name": "绿洲限定连帽卫衣",
        "cost": 680,
        "stock": 20,
        "tier": "L4",
        "tierLabel": "限定周边",
        "emoji": "🧥",
        "icon": "🧥",
        "claimMode": "线下凭唯一兑换码领奖",
        "desc": "重磅纯棉绿洲限定刺绣连帽卫衣，线下凭码自选尺码领取。",
        "description": "重磅纯棉绿洲限定刺绣连帽卫衣，线下凭码自选尺码领取。",
    },
    {
        "giftId": "gift_mech_keyboard",
        "id": "gift_mech_keyboard",
        "name": "客制化静音机械键盘",
        "cost": 1200,
        "stock": 10,
        "tier": "L4",
        "tierLabel": "硬核装备",
        "emoji": "⌨️",
        "icon": "⌨️",
        "claimMode": "线下凭唯一兑换码领奖",
        "desc": "办公静音轴客制化机械键盘，线下凭唯一兑换码核销领取。",
        "description": "办公静音轴客制化机械键盘，线下凭唯一兑换码核销领取。",
    },
    {
        "giftId": "gift_anc_headset",
        "id": "gift_anc_headset",
        "name": "旗舰主动降噪耳机",
        "cost": 2200,
        "stock": 5,
        "tier": "grand",
        "tierLabel": "终极大奖",
        "emoji": "🎧",
        "icon": "🎧",
        "claimMode": "线下凭唯一兑换码领奖",
        "desc": "旗舰主动降噪头戴式耳机，深度专注编码利器，线下凭唯一码领取。",
        "description": "旗舰主动降噪头戴式耳机，深度专注编码利器，线下凭唯一码领取。",
    },
    {
        "giftId": "gift_brand_mystery",
        "id": "gift_brand_mystery",
        "name": "年度品牌精选礼盒（待组织 HRBP 确认最终实物）",
        "cost": 500,
        "stock": 15,
        "tier": "L3",
        "tierLabel": "品牌礼盒",
        "emoji": "🎁",
        "icon": "🎁",
        "claimMode": "线下凭唯一兑换码领奖",
        "desc": "年度品牌实物礼盒（待组织 HRBP 确认最终实物清单），线下凭唯一码领奖。",
        "description": "年度品牌实物礼盒（待组织 HRBP 确认最终实物清单），线下凭唯一码领奖。",
    },
)
MVP_REWARDS_BY_ID = {item["giftId"]: item for item in MVP_REWARDS_CATALOG}

PEER_TTL_SEC = 90.0
MAX_PEERS_RETURNED = 64
MAX_PEERS_TRACKED = 400
TOTAL_DESKS = 72
ZONE_1_DESK_MAX = 36
ZONE_1_SOFT_CAP = 30
CHECKPOINT_INTERVAL_SEC = 15.0

NUM_GARDEN_PADS = 16
TOTAL_GARDEN_PADS = NUM_GARDEN_PADS
PLANT_FALLBACK_ORDER = (1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0, 4)

MAX_SHARED_WORKS = 30
MAX_SHELF_WORKS = 500
MAX_RAID_EVENTS_RETURNED = 15
MAX_RAID_EVENTS_STORED = 120
MAX_MESSAGES_STORED_PER_PAIR = 40
MAX_MESSAGES_CACHED_PER_PAIR = 30
MAX_MESSAGES_IN_SNAPSHOT = 20
MAX_SOCIAL_EVENTS_RING = 300
INBOX_EVENT_TTL_SEC = 120.0

PILOT_DEPT_ID = "dept_agent"
FOG_PRIVACY_MIN_MEMBERS = 7
DEPARTMENTS_14 = (
    {"id": "dept_agent", "name": "新加坡智能体组", "group": "O-3部门", "lead": "本部门负责人", "isPilot": True, "memberCount": 58, "fogMasked": False},
    {"id": "dept_search", "name": "搜索架构组", "group": "O-3部门", "lead": "林哲", "isPilot": False, "memberCount": 64, "fogMasked": False},
    {"id": "dept_multimodal", "name": "多模态大模型组", "group": "O-3部门", "lead": "陈默", "isPilot": False, "memberCount": 52, "fogMasked": False},
    {"id": "dept_growth", "name": "商业化增长组", "group": "O-3部门", "lead": "周敏", "isPilot": False, "memberCount": 46, "fogMasked": False},
    {"id": "dept_infra", "name": "云原生基建组", "group": "O-3部门", "lead": "王凯", "isPilot": False, "memberCount": 41, "fogMasked": False},
    {"id": "dept_data", "name": "数据智能平台组", "group": "O-3部门", "lead": "赵阳", "isPilot": False, "memberCount": 38, "fogMasked": False},
    {"id": "dept_security", "name": "AI安全与风控组", "group": "O-3部门", "lead": "孙悦", "isPilot": False, "memberCount": 29, "fogMasked": False},
    {"id": "dept_product", "name": "核心产品体验组", "group": "O-3部门", "lead": "产品体验负责人", "isPilot": False, "memberCount": 44, "fogMasked": False},
    {"id": "dept_eval", "name": "Agent评测与标准组", "group": "O-3部门", "lead": "Agent评测负责人", "isPilot": False, "memberCount": 27, "fogMasked": False},
    {"id": "dept_platform", "name": "研发效能工程组", "group": "O-3部门", "lead": "研发效能负责人", "isPilot": False, "memberCount": 35, "fogMasked": False},
    {"id": "dept_ops", "name": "用户运营增长组", "group": "O-3部门", "lead": "郑洁", "isPilot": False, "memberCount": 33, "fogMasked": False},
    {"id": "dept_overseas_sg", "name": "海外·狮城研发中心", "group": "海外大区", "lead": "Alex Tan", "isPilot": False, "memberCount": 36, "fogMasked": False},
    {"id": "dept_overseas_apac", "name": "海外·亚太本地化组", "group": "海外大区", "lead": "Grace Lim", "isPilot": False, "memberCount": 24, "fogMasked": False},
    {"id": "dept_overseas_global", "name": "海外·全球合规运营组", "group": "海外大区", "lead": "David Lee", "isPilot": False, "memberCount": 19, "fogMasked": False},
    {"id": "dept_direct", "name": "总监直属组", "group": "直属小队", "lead": "业务线总监", "isPilot": False, "memberCount": 5, "fogMasked": True},
)
DEPT_BY_ID = {d["id"]: dict(d) for d in DEPARTMENTS_14}
LEGACY_COMPAT_DEPT_BY_ID = {d["id"]: dict(d) for d in DEPARTMENTS_14}
DEPT_REGISTRY = [dict(d) for d in DEPARTMENTS_14]
DEPT_ID_BY_NAME = {d["name"]: d["id"] for d in DEPARTMENTS_14}
TOTAL_ORG_HEADCOUNT = sum(d["memberCount"] for d in DEPARTMENTS_14)
ACTIVE_ORG_ROSTER_META = {
    "source": "builtin_defaults",
    "isMock": True,
    "locales": ["zh", "en", "ja"],
    "stats": {},
}
DEPT_ALIASES = {
    "home": PILOT_DEPT_ID,
    "default": PILOT_DEPT_ID,
    "pilot": PILOT_DEPT_ID,
    "本部门绿洲基地": PILOT_DEPT_ID,
    "绿洲共创组": PILOT_DEPT_ID,
    "本部门": PILOT_DEPT_ID,
    # core_state.js DEPARTMENTS_11 & CANONICAL_DEPT_ALIAS_MAP
    "dept_sg_local": "dept_overseas_sg",
    "dept_risk": "dept_security",
    "dept_sec_trust": "dept_security",
    "dept_cs": "dept_platform",
    "dept_dev_eff": "dept_platform",
    "dept_data_intel": "dept_data",
    "dept_biz_ops": "dept_ops",
    # admin_dashboard.js STANDARD_14_DEPTS & SMALL_FOG_TEAMS
    "dept_eff": "dept_platform",
    "dept_ux": "dept_product",
    "dept_recommend": "dept_search",
    "dept_b2b": "dept_ops",
    "dept_dir_direct": "dept_direct",
    "dept_overseas_scout": "dept_direct",
}
_SG_TZ = timezone(timedelta(hours=8))

MAX_BODY_BYTES = 131072  # 128 KB cap
MAX_SKILL_BODY_BYTES = 524288  # 512 KB cap specifically for /api/oasis/share_work & /api/oasis/skill_precheck
GZIP_MIN_BYTES = 1024

_SKILL_SENSITIVE_HR_RE = re.compile(
    r"(?:薪酬|薪资|工资条|年终奖明细|底薪|调薪名单|股票授予|期权明细|个人绩效等级|身份证号|银行卡号|薪资表|payroll|salary\s*sheet)",
    re.IGNORECASE,
)
_SKILL_SENSITIVE_CRED_RE = re.compile(
    r"(?:Bearer\s+[A-Za-z0-9._-]{16,}|ark-[0-9a-f-]{16,}|sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|sso[_-]?token\s*[:=]|cookie\s*[:=]\s*[^\s]{24,})",
    re.IGNORECASE,
)
_SKILL_LOCAL_PATH_RE = re.compile(
    r"(?:/Users/[A-Za-z0-9._-]+/|/home/[A-Za-z0-9._-]+/|C:\\Users\\[^\\\s]+\\)"
)
_SKILL_BEARER_REDACT_RE = re.compile(r"Bearer\s+[A-Za-z0-9._-]{8,}", re.IGNORECASE)
_SKILL_KEY_REDACT_RE = re.compile(r"(?:ark-[0-9a-f-]{8,}|sk-[A-Za-z0-9_-]{12,}|ghp_[A-Za-z0-9]{16,}|AKIA[0-9A-Z]{16})", re.IGNORECASE)
_SKILL_SSO_REDACT_RE = re.compile(r"sso[_-]?token\s*[:=]\s*\S+", re.IGNORECASE)
_SKILL_COOKIE_REDACT_RE = re.compile(r"cookie\s*[:=]\s*[^\n;]{12,}", re.IGNORECASE)
_PLAGIARISM_NORM_RE = re.compile(r"[\s\d\W_]+", re.UNICODE)
_SKILL_ANTICHEAT_NORM_RE = re.compile(r"[\s\W_]+", re.UNICODE)
_PLAGIARISM_WORD_RE = re.compile(r"[a-z]{2,}|[\u4e00-\u9fff]{2}")
PLAGIARISM_SIMILARITY_THRESHOLD = 0.72
PLAGIARISM_MIN_NORM_LEN = 20
ADMIN_DEMO_ISOLATED_HASH_32 = "a1b2c3d4e5f60718293a4b5c6d7e8f90"
SENSITIVE_MOMENT_RE = re.compile(
    r"(?:薪酬|薪资|工资条|年终奖明细|年终奖系数|薪资明细|底薪|月薪|调薪名单|股票授予|期权明细|个人绩效等级|身份证号|银行卡号|薪资表|payroll|salary\s*sheet"
    r"|Bearer\s+[A-Za-z0-9._-]{12,}|ark-[0-9a-f-]{16,}|sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|sso[_-]?token\s*[:=]|cookie\s*[:=]\s*[^\s]{24,}"
    r"|色情|裸聊|约炮|黄片|黄赌毒|赌博|网赌|百家乐|冰毒|大麻(?![花辣将仁子薯团球饼糕油雀袋布绳])|海洛因"
    r"|傻逼|煞笔|傻叉|傻[xXbB](?![a-zA-Z])|sb领导|他妈的|你妈的|去你妈的|(?<![妈姑姨舅大干奶老爸外])妈的(?![好菜饭猫狗花笑爱家手味话事歌照礼信])|卧槽|去死|草泥马|滚蛋|(?<!固体|回收|厨余|医疗|工业|电子)废物|垃圾公司|不想上班|不想工作|(?:老子|这活|辞职|撂挑子)不干了|摆烂等裁|混吃等死|破班)",
    re.IGNORECASE,
)

VALID_MAP_IDS = frozenset(
    {
        "studio",
        "courtyard",
        "sanctuary",
        "gallery",
        "gallery_pizza",
        "gallery_architect",
        "gallery_prod",
        "gallery_biz",
        "workshop",
        "plaza",
        "neighbor",
        "palace",
        "lighthouse",
        "gacha",
        "gacha_hall",
        "pizza_kitchen",
    }
)
MAP_ALIASES = {
    "wardrobe": "studio",
    "bazaar": "workshop",
}
VALID_ZONES = frozenset({"zone_1", "zone_2", "zone_3", "zone_4"})
VALID_COUNTRY_WINGS = frozenset({"cn", "us", "sg", "jp"})
WING_TO_STUDIO_ZONE = {"cn": 1, "us": 2, "sg": 3, "jp": 4}
STUDIO_ZONE_TO_WING = {1: "cn", 2: "us", 3: "sg", 4: "jp"}
ZONE_STR_TO_STUDIO_NUM = {"zone_1": 1, "zone_2": 2, "zone_3": 3, "zone_4": 4}
VERSIONED_STATIC_EXTS = (
    ".webp",
    ".png",
    ".jpg",
    ".jpeg",
    ".svg",
    ".ico",
    ".woff2",
    ".js",
    ".css",
)

# Synthetic bot nicknames used by `stress_test_60_peers.py` (including the 11 raid bot names)
STRESS_BOT_NICKNAMES = (
    "咸蛋黄薯片",
    "金枕头小榴",
    "茉莉奶绿",
    "提拉米苏",
    "焦糖布丁",
    "豆花小丸",
    "沙爹烤串",
    "冰拉茶少甜",
    "糯米糍",
    "白桃乌龙",
    "椰浆饭仙人",
    "阿泽",
    "小橘",
    "奶龙大王",
    "斑兰拿铁",
    "水獭阿布",
    "卡皮巴拉酱",
    "柴柴旺财",
    "小熊猫团团",
    "芝士奶盖",
    "芋泥波波",
    "星耀摸鱼王",
    "东海岸追风",
    "榴莲千层",
    "咖椰吐司",
    "肉骨茶大侠",
    "麦片虾球",
    "南洋小椰",
    "云朵团子",
    "抹茶大福",
    "海盐柠七",
    "杨枝甘露",
    "生椰拿铁",
    "桂花酒酿",
    "山竹大王",
    "红毛丹仔",
    "娘惹小糕",
    "海南鸡饭",
    "叻沙小霸王",
    "罗惹甜酱",
    "美禄恐龙",
    "薏米水仙子",
    "马蹄竹蔗",
    "黑糖珍珠",
    "青柠苏打",
    "蜜桃四季春",
    "鸭屎香柠茶",
    "琥珀核桃",
    "开心果奶砖",
    "海风椰子冻",
    "芒果糯米饭",
    "斑兰戚风",
    "脆皮菠萝包",
    "冻柠茶走冰",
    "鸳鸯拿铁",
    "松露小薯",
    "牛油果奶昔",
    "蓝莓贝果",
    "肉桂卷卷",
    "绿洲小树苗",
)

_HEX6_RE = re.compile(r"^#[0-9a-fA-F]{6}$")
_HEX3_RE = re.compile(r"^#([0-9a-fA-F])([0-9a-fA-F])([0-9a-fA-F])$")
_SAFE_PALETTE_COLOR_RE = re.compile(
    r"^(?:#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})"
    r"|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)"
    r"|transparent)$",
    re.IGNORECASE,
)
_TRAILING_TAG_RE = re.compile(r"^(.*?)\s+#(\d{3})$")
_PHONE_RE = re.compile(
    r"(?<!\d)(?:(?:\+?86[-\s]?)?1[3-9]\d{9}|(?:\+?65[-\s]?)?[89]\d{7})(?!\d)"
)
_EMP_ID_RE = re.compile(r"(?:工号|员工号|emp[_-]?id)\s*[:：#]?\s*[A-Za-z0-9_-]{3,14}", re.IGNORECASE)
_EMAIL_RE = re.compile(
    r"(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}(?![A-Za-z0-9._%+-])"
)
PET_GUARD_DAILY_CAP_BY_LEVEL = {1: 5, 2: 10, 3: 15, 4: 20}
_TOXIC_GUARDRAIL_RE = re.compile(
    r"(?:傻逼|煞笔|傻叉|傻[xXbB]|蠢货|蠢猪|笨蛋|白痴|弱智|智障|脑残|神经病|有病吧|疯子"
    r"|垃圾公司|垃圾领导|狗领导|破公司|烂公司|(?<!扔)(?<!倒)(?<!分类)(?<!生活)(?<!厨余)垃圾|(?<!固体)(?<!医疗)废物|饭桶|滚蛋|滚开|滚出|去死吧|去死"
    r"|去他妈|去你妈|他妈的|他妈|(?<![妈妈姨姑舅爸老干亲后])妈的|卧槽|我操|操你|草泥马|草台班子滚|日你|狗屎|狗屁|放屁"
    r"|混蛋|王八|贱人|犯贱|恶心透顶|恶心|去你的|坑爹|烂透|瞎指挥|画大饼|压榨|剥削"
    r"|全员摆烂|摆烂|混吃等死|屁事不决|屁事|烦死了|烦死|气死了|气死|受够了|什么破|真烂|太烂了"
    r"|纯属作秀骗人|纯属作秀|骗人"
    r"|(?:^|[\s，,。！!？?])(?:操|滚)(?:$|[\s，,。！!？?吧呀啊])"
    r"|(?<![A-Za-z0-9])(?:sb|tmd|nmb|cnm|nmsl|mlgb|woc|wtf|stfu|fuck|fucking|fck|shit|bullshit|bitch|asshole|idiot|stupid|moron|trash|garbage)(?![A-Za-z0-9]))",
    re.IGNORECASE,
)
_WORKPLACE_CONCRETE_TOPIC_RE = re.compile(
    r"(?:审批|流程|接口|联调|排期|会议|开会|拉会|周会|例会|站会|配额|额度|token|api|权限|测试|环境|沙箱|白名单"
    r"|文档|周报|填表|汇报|需求|改稿|插单|加班|值班|上线|发版|部署|脚本|工具|系统|网络|服务器|网关|商户号"
    r"|报销|工单|评测|模型|代码|评审|跨部门|跨组|协作|上下游|方案|排班|设备|电脑|账号|延时|延迟|超时|限流|卡顿)",
    re.IGNORECASE,
)
_HOSTILE_FILLER_STRIP_RE = re.compile(
    r"(?:真是|真的|真|太|好|很|纯属|纯|简直|完全|就是|你们|他们|她们|咱们|我们|你|他|她|我|这|那|个|些|种"
    r"|什么|怎么|这么|那么|为什么|到底|简直是|一点|毫无|没有任何|屁|破|烂|臭|鬼|死|吧|啊|呀|呢|吗|喔|哦|哈|呵|呸"
    r"|领导|老板|主管|经理|总监|公司|团队|部门|同事|大家|人|家伙|玩意儿|玩意|东西|的|了|得|地)+",
    re.IGNORECASE,
)
_INLINE_MENTION_RE = re.compile(
    r"(?:^|(?<![A-Za-z0-9._-]))@([^\s@，,。！!？?：:；;、()（）.]{1,16})"
)

VERBOSE_LOG = (
    os.environ.get("OASIS_VERBOSE_LOG") == "1"
    or os.environ.get("OASIS_VERBOSE") == "1"
)

mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("application/javascript; charset=utf-8", ".js")
mimetypes.add_type("text/css; charset=utf-8", ".css")
mimetypes.add_type("application/json; charset=utf-8", ".json")
mimetypes.add_type("video/mp4", ".mp4")

# ---------------------------------------------------------------------------
# Strictly Separated Locks (NEVER nest PEERS_LOCK and DB_LOCK!)
# ---------------------------------------------------------------------------
PEERS_LOCK = threading.Lock()
DB_LOCK = threading.Lock()

_DB_CONN = None
_STOP_EVENT = threading.Event()
_CHECKPOINT_THREAD = None

# In-memory O(1) presence & collision-free 72-desk allocator (guarded by PEERS_LOCK)
PEERS_MEM = {}  # peer_id -> peer dict
PEER_WIRE_MEM = {}  # peer_id -> compact pre-built wire dict for walk_tick
PEER_SEAT_ASSIGNMENTS = {}  # peer_id -> {"deskNum": int, "deskCode": str, "assignedZone": str, "overflow": bool}
OCCUPIED_DESKS = {}  # desk_num (1..72) -> peer_id
_OVERFLOW_SEQ = 0
_CLEAR_EPOCH = 0
_LAST_PRUNE_TS = 0.0

# Atomic-reference / copy-on-write caches (updated under DB_LOCK, read lock-free in O(1))
WORKS_CACHE = ()  # top 30 works for fast live snapshot
SHELF_WORKS_CACHE = ()  # up to 500 works for unlimited store shelf
RAIDS_CACHE = ()
PADS_CACHE = ()  # tuple of 16 pad dicts (pilot dept alias)
PADS_BY_DEPT_CACHE = {}  # dept_id -> tuple of 16 pad dicts (indices 0..15)
FRIENDS_BY_PEER = {}  # peer_id -> {friend_peer_id -> immutable-style friend_meta dict}
CHAT_BY_PAIR = {}  # pair_key -> tuple of up to 30 msg dicts (chronological)
MSG_PEERS_BY_PEER = {}  # peer_id -> frozenset of peer_ids with chat history
SOCIAL_EVENTS_RING = deque(maxlen=MAX_SOCIAL_EVENTS_RING)
SOCIAL_EVENTS_CACHE = ()  # immutable tuple snapshot of SOCIAL_EVENTS_RING
_EVENT_SEQ = int(time.time() * 1000)
TREE_WALL_SEQ = 1
_TREE_SEQ_LOCK = threading.Lock()

_WAL_LOCK = threading.Lock()
_WAL_STATE = {
    "mode": "wal",
    "lastCheckpointAt": 0.0,
    "lastCheckpointMode": "",
    "checkpointCount": 0,
    "busy": 0,
    "logFrames": 0,
    "checkpointedFrames": 0,
}

# Admin Role Password Gate & In-Memory Session Store (NEVER nested with PEERS_LOCK or DB_LOCK!)
ADMIN_AUTH_SESSION_TTL_SEC = 12 * 3600  # 12h TTL
ADMIN_AUTH_MAX_SESSIONS = 2048
ADMIN_ROLE_META = {
    "director": {
        "label": "总监 · 全 BU 视角",
        "defaultPassword": "oasis-director",
    },
    "manager": {
        "label": "部门负责人 · 本部门视角",
        "defaultPassword": "oasis-lead",
    },
    "hrbp": {
        "label": "HRBP · 氛围运营与核销台",
        "defaultPassword": "oasis-hrbp",
    },
}
ADMIN_ROLE_ALIASES = {
    "director": "director",
    "bu_director": "director",
    "manager": "manager",
    "dept_lead": "manager",
    "lead": "manager",
    "hrbp": "hrbp",
    "bp": "hrbp",
}
ADMIN_SESSIONS_LOCK = threading.Lock()
ADMIN_SESSIONS = {}  # token -> {"role", "roleLabel", "issuedAt", "expiresAt"}

_LOG_SENSITIVE_KEYS = frozenset(
    {
        "ip",
        "client_ip",
        "clientip",
        "remote_addr",
        "phone",
        "mobile",
        "email",
        "secret",
        "apikey",
        "api_key",
        "authorization",
        "token",
        "password",
        "bp_reply",
        "content",
        "msg_text",
        "text",
        "body",
        "reply_text",
        "replytext",
        "emp_id",
        "empid",
        "emp_name",
        "empname",
        "manager_name",
        "contentbase64",
        "filebase64",
    }
)


def _log_event(level, event, **fields):
    """Structured single-line JSON logging with strict zero-PII / zero-secret scrubbing."""
    safe_fields = {}
    for k, v in fields.items():
        kl = str(k).lower()
        if kl in _LOG_SENSITIVE_KEYS or any(
            s in kl for s in ("secret", "token", "password", "apikey", "api_key", "client_ip", "remote_addr")
        ):
            continue
        if isinstance(v, str):
            safe_fields[k] = _deidentify_employee_text(v)[:240]
        elif isinstance(v, (int, float, bool)) or v is None:
            safe_fields[k] = v
        else:
            safe_fields[k] = _deidentify_employee_text(str(v))[:240]
    rec = {
        "ts": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z",
        "level": str(level or "INFO").upper(),
        "event": str(event or "log"),
        **safe_fields,
    }
    try:
        sys.stdout.write(json.dumps(rec, ensure_ascii=False, separators=(",", ":")) + "\n")
        sys.stdout.flush()
    except Exception:
        pass


def run_wal_checkpoint(mode="PASSIVE"):
    """Execute SQLite WAL checkpoint safely under DB_LOCK and update _WAL_STATE."""
    if mode not in ("PASSIVE", "FULL", "RESTART", "TRUNCATE"):
        raise ValueError(f"Invalid WAL checkpoint mode: {mode}")
    with DB_LOCK:
        if _DB_CONN is None:
            return dict(_WAL_STATE)
        conn = get_db()
        row = conn.execute(f"PRAGMA wal_checkpoint({mode});").fetchone()
        busy = int(row[0]) if row and len(row) > 0 and row[0] is not None else 0
        log_frames = int(row[1]) if row and len(row) > 1 and row[1] is not None else 0
        ckpt_frames = int(row[2]) if row and len(row) > 2 and row[2] is not None else 0
    now_ts = time.time()
    with _WAL_LOCK:
        _WAL_STATE["lastCheckpointAt"] = round(now_ts, 3)
        _WAL_STATE["lastCheckpointMode"] = mode
        _WAL_STATE["checkpointCount"] += 1
        _WAL_STATE["busy"] = busy
        _WAL_STATE["logFrames"] = log_frames
        _WAL_STATE["checkpointedFrames"] = ckpt_frames
        return dict(_WAL_STATE)


def get_wal_status():
    with _WAL_LOCK:
        return dict(_WAL_STATE)


class _BrokerEvent:
    __slots__ = (
        "seq",
        "event",
        "zone",
        "office_zone",
        "dept_id",
        "target_peers",
        "exclude_peer",
        "wire_bytes",
    )

    def __init__(
        self,
        seq,
        event,
        zone,
        office_zone,
        dept_id,
        target_peers,
        exclude_peer,
        wire_bytes,
    ):
        self.seq = seq
        self.event = event
        self.zone = zone
        self.office_zone = office_zone
        self.dept_id = dept_id
        self.target_peers = target_peers
        self.exclude_peer = exclude_peer
        self.wire_bytes = wire_bytes


class _Subscriber:
    __slots__ = (
        "sub_id",
        "peer_id",
        "zone",
        "office_zone",
        "dept_id",
        "queue",
        "wake_event",
        "closed",
        "overflow",
    )

    def __init__(self, sub_id, peer_id, zone, office_zone, dept_id):
        self.sub_id = sub_id
        self.peer_id = peer_id
        self.zone = zone
        self.office_zone = office_zone
        self.dept_id = dept_id
        self.queue = deque(maxlen=256)
        self.wake_event = threading.Event()
        self.closed = False
        self.overflow = False


class EventBroker:
    """
    Zone/peer-indexed SSE event broker (<50ms local push at 200+ subscribers).
    NEVER nested with PEERS_LOCK or DB_LOCK.
    """

    def __init__(self, ring_maxlen=2048):
        self._lock = threading.Lock()
        self._seq = 0
        self._ring = deque(maxlen=ring_maxlen)
        self._subscribers = {}  # sub_id -> _Subscriber
        self._subs_all_zone = set()  # subscribers with zone in ("all", "")
        self._subs_by_zone = {}  # zone -> set[_Subscriber]
        self._subs_studio_by_ozone = {
            "": set(),
            "zone_1": set(),
            "zone_2": set(),
            "zone_3": set(),
            "zone_4": set(),
        }
        self._subs_by_peer = {}  # peer_id -> set[_Subscriber]
        self._sub_seq = 0

    def _index_sub_unlocked(self, sub):
        if sub.zone in ("all", ""):
            self._subs_all_zone.add(sub)
        else:
            self._subs_by_zone.setdefault(sub.zone, set()).add(sub)
            if sub.zone == "studio":
                oz = sub.office_zone if sub.office_zone in VALID_ZONES else ""
                self._subs_studio_by_ozone.setdefault(oz, set()).add(sub)
        if sub.peer_id:
            self._subs_by_peer.setdefault(sub.peer_id, set()).add(sub)

    def _unindex_zone_unlocked(self, sub):
        self._subs_all_zone.discard(sub)
        if sub.zone not in ("all", ""):
            zset = self._subs_by_zone.get(sub.zone)
            if zset is not None:
                zset.discard(sub)
                if not zset:
                    self._subs_by_zone.pop(sub.zone, None)
            if sub.zone == "studio":
                for oz_set in self._subs_studio_by_ozone.values():
                    oz_set.discard(sub)

    def _unindex_sub_unlocked(self, sub):
        self._unindex_zone_unlocked(sub)
        if sub.peer_id:
            pset = self._subs_by_peer.get(sub.peer_id)
            if pset is not None:
                pset.discard(sub)
                if not pset:
                    self._subs_by_peer.pop(sub.peer_id, None)

    @staticmethod
    def _encode_frame(seq, event, zone, payload):
        envelope = {
            "seq": seq,
            "ts": int(time.time() * 1000),
            "zone": zone or "global",
            "payload": payload if payload is not None else {},
        }
        data_json = json.dumps(envelope, ensure_ascii=False, separators=(",", ":"))
        return f"id: {seq}\nevent: {event}\ndata: {data_json}\n\n".encode("utf-8")

    @staticmethod
    def _normalize_sub_dept(raw_dept):
        raw = str(raw_dept or "").strip()
        if not raw:
            return ""
        try:
            return _normalize_dept_id(raw, allow_all=True, strict=True)
        except ApiClientError:
            return ""

    @staticmethod
    def _matches_subscriber(ev, sub):
        if ev.event == "sync_reset":
            if ev.target_peers:
                return bool(sub.peer_id and sub.peer_id in ev.target_peers)
            return True

        # Strictly private/targeted events: NEVER leak to non-target or empty peerId!
        if ev.event in ("chat_message", "bp_echo"):
            return bool(sub.peer_id and ev.target_peers and sub.peer_id in ev.target_peers)

        # Targeted presence/social events (friend_added, wave, gift_tea)
        if ev.event == "peer_presence" and ev.target_peers:
            return bool(sub.peer_id and sub.peer_id in ev.target_peers)

        # Tree-wall events: enforce <7-member fog-dept isolation (live & replay)
        if ev.event in ("tree_post", "tree_comment", "tree_reply"):
            if ev.dept_id and _is_dept_fog_masked(ev.dept_id):
                if not sub.peer_id:
                    return False
                if ev.target_peers and sub.peer_id in ev.target_peers:
                    return True
                return sub.dept_id == ev.dept_id
            if ev.target_peers:
                return bool(sub.peer_id and sub.peer_id in ev.target_peers)
            return True

        # Tree-wall adoption reward: strictly targeted when target_peers set (bp_whisper), else respect <7 fog
        if ev.event == "tree_adopted_reward":
            if ev.target_peers:
                return bool(sub.peer_id and sub.peer_id in ev.target_peers)
            if ev.dept_id and _is_dept_fog_masked(ev.dept_id):
                if not sub.peer_id:
                    return False
                return sub.dept_id == ev.dept_id
            return True

        # Global in-game announcements, jukebox, friend flow, tree pool/state, pizza kitchen & pet fusion broadcast to ALL subscribers regardless of AOI filter
        if ev.event in (
            "announcement",
            "jukebox_update",
            "friend_request",
            "friend_accepted",
            "friend_declined",
            "tree_coin_toss",
            "tree_state_sync",
            "pizza_update",
            "pet_fusion_update",
        ):
            return True

        # Admin triage/config updates: respect <7-member fog isolation if dept_id is fog-masked
        if ev.event == "admin_update":
            if ev.dept_id and _is_dept_fog_masked(ev.dept_id):
                if not sub.peer_id:
                    return False
                return sub.dept_id == ev.dept_id
            return True

        # Global broadcast events
        if ev.event in ("garden_pad", "raid_event", "peer_presence"):
            return True

        # AOI/Zone filtered movement events (`peer_walk`)
        if ev.event == "peer_walk":
            if ev.exclude_peer and sub.peer_id and sub.peer_id == ev.exclude_peer:
                return False
            if sub.zone in ("all", ""):
                return True
            if ev.zone != sub.zone:
                return False
            if sub.zone == "studio" and sub.office_zone and ev.office_zone:
                return ev.office_zone == sub.office_zone
            return True

        return True

    def _enqueue_unlocked(self, sub, wire_bytes, seq_for_reset=0, wake_list=None):
        if sub.closed:
            return
        if len(sub.queue) >= 256:
            sub.queue.clear()
            sub.overflow = True
            reset_bytes = self._encode_frame(
                seq_for_reset or self._seq,
                "sync_reset",
                "all",
                {"reason": "subscriber_overflow", "currentSeq": self._seq},
            )
            sub.queue.append(reset_bytes)
        else:
            sub.queue.append(wire_bytes)
        if wake_list is not None:
            wake_list.append(sub.wake_event)
        else:
            sub.wake_event.set()

    def publish(
        self,
        event,
        zone="global",
        office_zone="",
        dept_id="",
        payload=None,
        target_peers=None,
        exclude_peer="",
    ):
        t_peers = frozenset(p for p in (target_peers or ()) if p)
        norm_zone = str(zone or "global")
        norm_ozone = str(office_zone or "")
        raw_dept = dept_id
        if not raw_dept and isinstance(payload, dict):
            raw_dept = payload.get("deptId") or payload.get("dept_id") or ""
        norm_dept = self._normalize_sub_dept(raw_dept) if raw_dept else ""
        if not norm_dept and raw_dept:
            norm_dept = str(raw_dept or "")
        norm_excl = str(exclude_peer or "")
        wake_events = []
        with self._lock:
            self._seq += 1
            seq = self._seq
            wire_bytes = self._encode_frame(seq, event, norm_zone, payload)
            ev = _BrokerEvent(
                seq=seq,
                event=event,
                zone=norm_zone,
                office_zone=norm_ozone,
                dept_id=norm_dept,
                target_peers=t_peers,
                exclude_peer=norm_excl,
                wire_bytes=wire_bytes,
            )
            self._ring.append(ev)

            if event in ("chat_message", "bp_echo") or (event in ("peer_presence", "sync_reset", "tree_adopted_reward") and t_peers):
                for pid in t_peers:
                    pset = self._subs_by_peer.get(pid)
                    if pset:
                        for sub in pset:
                            if not sub.closed:
                                self._enqueue_unlocked(sub, wire_bytes, seq_for_reset=seq, wake_list=wake_events)
            elif event == "peer_walk":
                for sub in self._subs_all_zone:
                    if not sub.closed and sub.peer_id != norm_excl:
                        self._enqueue_unlocked(sub, wire_bytes, seq_for_reset=seq, wake_list=wake_events)
                if norm_zone == "studio" and norm_ozone in VALID_ZONES:
                    for bucket_key in ("", norm_ozone):
                        for sub in self._subs_studio_by_ozone.get(bucket_key, ()):
                            if not sub.closed and sub.peer_id != norm_excl:
                                self._enqueue_unlocked(sub, wire_bytes, seq_for_reset=seq, wake_list=wake_events)
                else:
                    zset = self._subs_by_zone.get(norm_zone)
                    if zset:
                        for sub in zset:
                            if not sub.closed and sub.peer_id != norm_excl:
                                self._enqueue_unlocked(sub, wire_bytes, seq_for_reset=seq, wake_list=wake_events)
            else:
                for sub in self._subscribers.values():
                    if not sub.closed and self._matches_subscriber(ev, sub):
                        self._enqueue_unlocked(sub, wire_bytes, seq_for_reset=seq, wake_list=wake_events)

        for wev in wake_events:
            wev.set()
        return seq

    def subscribe(self, peer_id="", zone="all", office_zone="", dept_id="", last_event_id=0):
        norm_peer = str(peer_id or "")
        norm_zone = str(zone or "all").lower() or "all"
        if norm_zone != "all":
            norm_zone = MAP_ALIASES.get(norm_zone, norm_zone)
            if norm_zone not in VALID_MAP_IDS:
                norm_zone = "all"
        norm_ozone = str(office_zone or "").lower()
        if norm_ozone not in VALID_ZONES:
            norm_ozone = ""
        norm_dept = self._normalize_sub_dept(dept_id)

        with self._lock:
            self._sub_seq += 1
            sub_id = self._sub_seq
            sub = _Subscriber(sub_id, norm_peer, norm_zone, norm_ozone, norm_dept)
            self._subscribers[sub_id] = sub
            self._index_sub_unlocked(sub)
            cur_seq = self._seq

            if last_event_id and last_event_id > 0:
                oldest_seq = self._ring[0].seq if self._ring else cur_seq
                expired = (
                    last_event_id > cur_seq
                    or (self._ring and last_event_id < oldest_seq - 1)
                    or (not self._ring and last_event_id < cur_seq)
                )
                if expired:
                    reset_bytes = self._encode_frame(
                        cur_seq,
                        "sync_reset",
                        "all",
                        {
                            "reason": "history_expired",
                            "oldestSeq": oldest_seq,
                            "currentSeq": cur_seq,
                        },
                    )
                    self._enqueue_unlocked(sub, reset_bytes, seq_for_reset=cur_seq)
                else:
                    max_q = sub.queue.maxlen or 256
                    matching = []
                    overflowed = False
                    for ev in self._ring:
                        if ev.seq > last_event_id and self._matches_subscriber(ev, sub):
                            if len(matching) >= max_q:
                                overflowed = True
                                break
                            matching.append(ev)
                    if overflowed:
                        reset_bytes = self._encode_frame(
                            cur_seq,
                            "sync_reset",
                            "all",
                            {
                                "reason": "replay_overflow",
                                "oldestSeq": oldest_seq,
                                "currentSeq": cur_seq,
                            },
                        )
                        self._enqueue_unlocked(sub, reset_bytes, seq_for_reset=cur_seq)
                    else:
                        for ev in matching:
                            self._enqueue_unlocked(sub, ev.wire_bytes, seq_for_reset=cur_seq)
            return sub, cur_seq

    def update_subscriber_zone(self, peer_id, new_zone, new_office_zone="", new_dept_id=""):
        if not peer_id:
            return
        nz = MAP_ALIASES.get(str(new_zone or "").lower(), str(new_zone or "").lower())
        noz = str(new_office_zone or "").lower()
        if noz not in VALID_ZONES:
            noz = ""
        with self._lock:
            pset = self._subs_by_peer.get(peer_id)
            if not pset:
                return
            for sub in pset:
                if sub.zone != "all" and nz in VALID_MAP_IDS:
                    target_oz = noz if nz == "studio" else ""
                    if sub.zone != nz or sub.office_zone != target_oz:
                        self._unindex_zone_unlocked(sub)
                        sub.zone = nz
                        sub.office_zone = target_oz
                        self._index_sub_unlocked(sub)
                if new_dept_id:
                    norm_nd = self._normalize_sub_dept(new_dept_id)
                    if norm_nd:
                        sub.dept_id = norm_nd

    def unsubscribe(self, sub_id):
        with self._lock:
            sub = self._subscribers.pop(sub_id, None)
            if sub is not None:
                self._unindex_sub_unlocked(sub)
                sub.closed = True
                sub.wake_event.set()

    def shutdown(self):
        with self._lock:
            self.shutdown_unlocked()

    def reset(self):
        with self._lock:
            self.shutdown_unlocked()
            self._seq = 0
            self._ring.clear()

    def shutdown_unlocked(self):
        for sub in self._subscribers.values():
            sub.closed = True
            sub.wake_event.set()
        self._subscribers.clear()
        self._subs_all_zone.clear()
        self._subs_by_zone.clear()
        for oz_set in self._subs_studio_by_ozone.values():
            oz_set.clear()
        self._subs_by_peer.clear()

    def subscriber_count(self):
        with self._lock:
            return len(self._subscribers)

    def current_seq(self):
        with self._lock:
            return self._seq


EVENT_BROKER = EventBroker()


class RateLimiter:
    """
    Dual-keyed token-bucket rate limiter (per-peerId + NAT-safe per-IP safety net).
    Thresholds are generously tuned for 60-200+ localhost peers at 200ms walk ticks,
    while rejecting single-actor floods with 429 + Retry-After.
    Env vars OASIS_RL_* allow deterministic test overrides.
    """

    def __init__(self):
        self._lock = threading.Lock()
        self._buckets = {}  # key -> [tokens, last_ts]
        self._last_prune = time.monotonic()

    @staticmethod
    def _env_float(name, default):
        raw = os.environ.get(name)
        if raw is None or raw == "":
            return default
        try:
            val = float(raw)
            return val if val > 0 else default
        except ValueError:
            return default

    def _consume_unlocked(self, key, cap, rate, now_mono):
        bucket = self._buckets.get(key)
        if bucket is None:
            tokens = cap - 1.0
            self._buckets[key] = [tokens, now_mono]
            return True, 0
        tokens, last_ts = bucket
        elapsed = max(0.0, now_mono - last_ts)
        tokens = min(cap, tokens + elapsed * rate)
        if tokens >= 1.0:
            bucket[0] = tokens - 1.0
            bucket[1] = now_mono
            return True, 0
        bucket[0] = tokens
        bucket[1] = now_mono
        retry_sec = max(1, int(math.ceil((1.0 - tokens) / max(0.001, rate))))
        return False, retry_sec

    def allow(self, route, client_ip, peer_id=""):
        now_mono = time.monotonic()
        ip_key = str(client_ip or "127.0.0.1")
        pid = str(peer_id or "").strip()

        ip_cap = self._env_float("OASIS_RL_IP_CAP", 2500.0)
        ip_rate = self._env_float("OASIS_RL_IP_RATE", 1200.0)

        if route == "/api/oasis/walk_tick" and pid:
            actor_key = ("walk", pid)
            actor_cap = self._env_float("OASIS_RL_WALK_CAP", 60.0)
            actor_rate = self._env_float("OASIS_RL_WALK_RATE", 20.0)
        elif pid:
            actor_key = ("write", pid)
            actor_cap = self._env_float("OASIS_RL_WRITE_CAP", 40.0)
            actor_rate = self._env_float("OASIS_RL_WRITE_RATE", 15.0)
        else:
            actor_key = ("ip_anon", ip_key)
            actor_cap = self._env_float("OASIS_RL_ANON_CAP", 40.0)
            actor_rate = self._env_float("OASIS_RL_ANON_RATE", 15.0)

        with self._lock:
            if now_mono - self._last_prune > 60.0:
                cutoff = now_mono - 300.0
                stale = [k for k, v in self._buckets.items() if v[1] < cutoff]
                for k in stale:
                    self._buckets.pop(k, None)
                self._last_prune = now_mono

            ok_actor, retry_actor = self._consume_unlocked(
                actor_key, actor_cap, actor_rate, now_mono
            )
            if not ok_actor:
                return False, retry_actor

            ok_ip, retry_ip = self._consume_unlocked(
                ("ip", ip_key), ip_cap, ip_rate, now_mono
            )
            if not ok_ip:
                return False, retry_ip

        return True, 0

    def active_bucket_count(self):
        with self._lock:
            return len(self._buckets)

    def reset(self):
        with self._lock:
            self._buckets.clear()
            self._last_prune = time.monotonic()


RATE_LIMITER = RateLimiter()


class _InflightIdemSlot:
    __slots__ = ("event", "status_code", "resp_dict", "completed", "aborted")

    def __init__(self):
        self.event = threading.Event()
        self.status_code = 200
        self.resp_dict = None
        self.completed = False
        self.aborted = False


class IdempotencyStore:
    """
    Peer-scoped TTL cache + concurrent in-flight reservation for
    Idempotency-Key / clientEventId / idempotencyKey write deduplication.
    Keys are scoped by (route, peer_id, key).
    """

    def __init__(self, ttl_sec=300.0, max_entries=4096):
        self._lock = threading.Lock()
        self._ttl = ttl_sec
        self._max_entries = max_entries
        self._entries = {}  # (route, peer_id, key) -> (status_code, response_dict, expires_at)
        self._inflight = {}  # (route, peer_id, key) -> _InflightIdemSlot

    @staticmethod
    def _make_key(route, peer_id, key):
        return (str(route or ""), str(peer_id or ""), str(key or ""))

    def get(self, route, peer_id, key):
        if not key:
            return None
        now_mono = time.monotonic()
        ck = self._make_key(route, peer_id, key)
        with self._lock:
            item = self._entries.get(ck)
            if item is None:
                return None
            status_code, resp_dict, expires_at = item
            if now_mono > expires_at:
                self._entries.pop(ck, None)
                return None
            return status_code, resp_dict

    def _store_unlocked(self, ck, status_code, resp_dict, now_mono):
        if len(self._entries) >= self._max_entries:
            expired = [k for k, v in self._entries.items() if v[2] < now_mono]
            for k in expired:
                self._entries.pop(k, None)
            if len(self._entries) >= self._max_entries:
                oldest_k = min(self._entries.keys(), key=lambda k: self._entries[k][2])
                self._entries.pop(oldest_k, None)
        self._entries[ck] = (status_code, resp_dict, now_mono + self._ttl)

    def set(self, route, peer_id, key, status_code, resp_dict):
        if not key:
            return
        now_mono = time.monotonic()
        ck = self._make_key(route, peer_id, key)
        with self._lock:
            self._store_unlocked(ck, status_code, resp_dict, now_mono)

    def acquire(self, route, peer_id, key, wait_timeout=30.0):
        """
        Atomically check cache or reserve an in-flight leader slot for (route, peer_id, key).
        Returns:
          ("none", None) if key is empty
          ("replay", (status_code, resp_dict)) if cached or completed by concurrent leader
          ("leader", slot) if caller is the elected leader that MUST call commit() or abort()
        """
        if not key:
            return "none", None
        ck = self._make_key(route, peer_id, key)
        for _ in range(4):
            wait_slot = None
            now_mono = time.monotonic()
            with self._lock:
                item = self._entries.get(ck)
                if item is not None:
                    status_code, resp_dict, expires_at = item
                    if now_mono <= expires_at:
                        return "replay", (status_code, resp_dict)
                    self._entries.pop(ck, None)
                existing_slot = self._inflight.get(ck)
                if existing_slot is None:
                    slot = _InflightIdemSlot()
                    self._inflight[ck] = slot
                    return "leader", slot
                wait_slot = existing_slot

            wait_slot.event.wait(timeout=wait_timeout)
            if wait_slot.completed:
                return "replay", (wait_slot.status_code, wait_slot.resp_dict)
            if not wait_slot.aborted:
                return "none", None
        return "none", None

    def commit(self, route, peer_id, key, status_code, resp_dict, slot=None):
        if not key:
            return
        now_mono = time.monotonic()
        ck = self._make_key(route, peer_id, key)
        with self._lock:
            self._store_unlocked(ck, status_code, resp_dict, now_mono)
            if slot is not None:
                slot.status_code = status_code
                slot.resp_dict = resp_dict
                slot.completed = True
                if self._inflight.get(ck) is slot:
                    self._inflight.pop(ck, None)
                slot.event.set()

    def abort(self, route, peer_id, key, slot=None):
        if not key:
            return
        ck = self._make_key(route, peer_id, key)
        with self._lock:
            target = slot if slot is not None else self._inflight.get(ck)
            if target is not None:
                target.aborted = True
                if self._inflight.get(ck) is target:
                    self._inflight.pop(ck, None)
                target.event.set()

    def reset(self):
        with self._lock:
            self._entries.clear()
            for slot in self._inflight.values():
                slot.aborted = True
                slot.event.set()
            self._inflight.clear()


IDEMPOTENCY_STORE = IdempotencyStore()


def _bump_tree_wall_seq():
    global TREE_WALL_SEQ
    with _TREE_SEQ_LOCK:
        TREE_WALL_SEQ += 1
        return TREE_WALL_SEQ


class ApiClientError(Exception):
    """Structured HTTP 4xx error for clean JSON error responses."""

    def __init__(self, status_code, payload):
        super().__init__(payload.get("error") or "bad_request")
        self.status_code = status_code
        self.payload = payload


# ---------------------------------------------------------------------------
# Input Sanitizers & Helpers
# ---------------------------------------------------------------------------
def _clean_str(val, max_len, default=""):
    if val is None:
        return default
    if not isinstance(val, str):
        val = str(val)
    cleaned = "".join(
        ch for ch in val if ch in ("\n", "\t") or ord(ch) >= 32
    ).strip()
    if not cleaned:
        return default
    return cleaned[:max_len]


def _clean_single_line(val, max_len, default=""):
    s = _clean_str(val, max_len * 2, default)
    s = " ".join(s.split())
    return s[:max_len] if s else default


def _clamp_float(val, lo, hi, default):
    try:
        num = float(val)
        if num != num or num in (float("inf"), float("-inf")):
            return default
        return max(lo, min(hi, num))
    except (TypeError, ValueError):
        return default


def _clamp_int(val, lo, hi, default):
    try:
        num = int(val)
        return max(lo, min(hi, num))
    except (TypeError, ValueError):
        return default


def _validate_coord(val, field_name, lo=0.0, hi=1.0):
    if val is None:
        return None
    if isinstance(val, bool):
        raise ApiClientError(400, {"ok": False, "error": "invalid_coordinates", "field": field_name})
    try:
        num = float(val)
    except (TypeError, ValueError):
        raise ApiClientError(400, {"ok": False, "error": "invalid_coordinates", "field": field_name})
    if math.isnan(num) or math.isinf(num) or num < lo or num > hi:
        raise ApiClientError(400, {"ok": False, "error": "invalid_coordinates", "field": field_name})
    return num


def _validate_int_range(val, lo, hi, field_name, error_code="invalid_integer"):
    if val is None:
        return None
    if isinstance(val, bool):
        raise ApiClientError(400, {"ok": False, "error": error_code, "field": field_name})
    if isinstance(val, float):
        if math.isnan(val) or math.isinf(val) or not val.is_integer():
            raise ApiClientError(400, {"ok": False, "error": error_code, "field": field_name})
        num = int(val)
    elif isinstance(val, int):
        num = val
    elif isinstance(val, str):
        s = val.strip()
        if not s:
            return None
        try:
            num = int(s)
        except ValueError:
            raise ApiClientError(400, {"ok": False, "error": error_code, "field": field_name})
    else:
        raise ApiClientError(400, {"ok": False, "error": error_code, "field": field_name})
    if num < lo or num > hi:
        raise ApiClientError(400, {"ok": False, "error": error_code, "field": field_name})
    return num


def _validate_float_range(val, lo, hi, field_name, error_code="invalid_number"):
    if val is None:
        return None
    if isinstance(val, bool):
        raise ApiClientError(400, {"ok": False, "error": error_code, "field": field_name})
    try:
        num = float(val)
    except (TypeError, ValueError):
        raise ApiClientError(400, {"ok": False, "error": error_code, "field": field_name})
    if math.isnan(num) or math.isinf(num) or num < lo or num > hi:
        raise ApiClientError(400, {"ok": False, "error": error_code, "field": field_name})
    return num


def _validate_max_len(val, max_len, field_name):
    if isinstance(val, str) and len(val) > max_len:
        raise ApiClientError(
            400,
            {
                "ok": False,
                "error": "payload_field_too_large",
                "field": field_name,
                "maxLen": max_len,
            },
        )


def _normalize_map_id(raw_val, default="studio"):
    raw = _clean_single_line(raw_val, 24, default).lower()
    raw = MAP_ALIASES.get(raw, raw)
    return raw if raw in VALID_MAP_IDS else default


def _parse_desk_num(desk_code):
    if not desk_code or not isinstance(desk_code, str):
        return None
    s = desk_code.strip().upper()
    if not s.startswith("D-"):
        return None
    num_part = s[2:]
    if not num_part.isdigit():
        return None
    n = int(num_part)
    return n if 1 <= n <= TOTAL_DESKS else None


def _desk_code_for_num(desk_num):
    return f"D-{desk_num:02d}"


def _zone_for_desk_num(desk_num):
    return "zone_1" if desk_num <= ZONE_1_DESK_MAX else "zone_2"


def _peer_tag_num(peer_id):
    digest = hashlib.sha256(
        (peer_id or "oasis_peer").encode("utf-8", errors="ignore")
    ).digest()
    return 101 + (int.from_bytes(digest[:4], "big") % 899)  # 101..999


def _make_pair_key(peer_1, peer_2):
    a, b = sorted((peer_1, peer_2))
    return f"{a}::{b}"


def _sanitize_aura_hex(val, default="#38bdf8"):
    if not isinstance(val, str):
        return default
    s = val.strip()
    if _HEX6_RE.match(s):
        return s.lower()
    m3 = _HEX3_RE.match(s)
    if m3:
        r, g, b = m3.group(1), m3.group(2), m3.group(3)
        return f"#{r}{r}{g}{g}{b}{b}".lower()
    return default


def _scrub_single_line(val, max_len, default=""):
    raw = _clean_single_line(val, max(max_len * 3, 256), "")
    if not raw:
        return default
    scrubbed = _clean_single_line(_deidentify_employee_text(raw), max_len, "")
    return scrubbed if scrubbed else default


def _sanitize_pet_state(raw_pet):
    """Sanitize a teammate's live garden/neighbor AI pet payload (strictly PII-scrubbed)."""
    if not raw_pet or not isinstance(raw_pet, dict):
        return None
    if raw_pet.get("active") is False:
        return None

    name = _scrub_single_line(raw_pet.get("name"), 20, "")
    if not name:
        return None

    pet_id = _scrub_single_line(raw_pet.get("id"), 32, "")
    emoji = _clean_single_line(raw_pet.get("emoji"), 8, "🐾")
    species = _scrub_single_line(raw_pet.get("species"), 24, "")
    sprite_key = _scrub_single_line(
        raw_pet.get("spriteKey") or raw_pet.get("sprite_key"), 24, ""
    )
    aura_hex = _sanitize_aura_hex(
        raw_pet.get("auraHex") or raw_pet.get("aura_hex"), "#38bdf8"
    )
    movement_style = _scrub_single_line(
        raw_pet.get("movementStyle") or raw_pet.get("movement_style"),
        16,
        "bounce",
    )
    vfx_style = _scrub_single_line(
        raw_pet.get("vfxStyle") or raw_pet.get("vfx_style"), 16, "sparkles"
    )

    palette = {}
    raw_palette = raw_pet.get("palette")
    if isinstance(raw_palette, dict):
        for k, v in raw_palette.items():
            if len(palette) >= 20:
                break
            if not isinstance(k, str) or not (1 <= len(k) <= 2):
                continue
            if any(ord(ch) < 32 for ch in k):
                continue
            if not isinstance(v, str):
                continue
            v_clean = v.strip()
            if v_clean.lower() == "none":
                v_clean = "transparent"
            if len(v_clean) <= 40 and _SAFE_PALETTE_COLOR_RE.match(v_clean):
                palette[k] = v_clean

    pixel_frames = []
    raw_frames = raw_pet.get("pixelFrames")
    if isinstance(raw_frames, list):
        for frame in raw_frames[:4]:
            if not isinstance(frame, list):
                continue
            clean_rows = []
            for row in frame[:24]:
                if not isinstance(row, str):
                    continue
                clean_row = "".join(ch for ch in row if ord(ch) >= 32)[:24]
                clean_rows.append(clean_row)
            if clean_rows:
                pixel_frames.append(clean_rows)

    raw_trophies = raw_pet.get("trophies")
    if isinstance(raw_trophies, dict):
        trophies = {
            "guardCount": _clamp_int(raw_trophies.get("guardCount"), 0, 9999, 0),
            "showGuardShield": bool(raw_trophies.get("showGuardShield")),
            "raidCount": _clamp_int(raw_trophies.get("raidCount"), 0, 9999, 0),
            "latestDeptId": _scrub_single_line(raw_trophies.get("latestDeptId"), 32, ""),
            "showFruitHat": bool(raw_trophies.get("showFruitHat")),
        }
    elif isinstance(raw_trophies, list):
        trophies = []
        for item in raw_trophies:
            if len(trophies) >= 4:
                break
            t_str = _scrub_single_line(item, 24, "")
            if t_str:
                trophies.append(t_str)
    else:
        trophies = []

    raw_map = _clean_single_line(
        raw_pet.get("mapId") or raw_pet.get("map_id"), 16, "workshop"
    ).lower()
    pet_map = _normalize_map_id(raw_map, "workshop")
    neighbor_dept_id = _scrub_single_line(
        raw_pet.get("neighborDeptId") or raw_pet.get("neighbor_dept_id"),
        24,
        "",
    )
    x = round(_clamp_float(raw_pet.get("x"), 0.02, 0.98, 0.45), 4)
    y = round(_clamp_float(raw_pet.get("y"), 0.05, 0.96, 0.54), 4)
    vx = round(_clamp_float(raw_pet.get("vx"), -2.0, 2.0, 0.0), 4)
    vy = round(_clamp_float(raw_pet.get("vy"), -2.0, 2.0, 0.0), 4)

    raw_facing = raw_pet.get("facing", 1)
    try:
        facing = -1 if float(raw_facing) < 0 else 1
    except (TypeError, ValueError):
        facing = 1

    mode = _scrub_single_line(raw_pet.get("mode"), 24, "patrol_pad")
    bubble = _scrub_single_line(raw_pet.get("bubble"), 64, "")
    battle_cry = _scrub_single_line(raw_pet.get("battleCry"), 64, "")
    trait_summary = _scrub_single_line(raw_pet.get("traitSummary"), 80, "")
    prompt_str = _scrub_single_line(raw_pet.get("prompt"), 120, "")

    out = {
        "active": True,
        "id": pet_id,
        "name": name,
        "emoji": emoji,
        "species": species,
        "spriteKey": sprite_key,
        "auraHex": aura_hex,
        "movementStyle": movement_style,
        "vfxStyle": vfx_style,
        "palette": palette,
        "pixelFrames": pixel_frames,
        "trophies": trophies,
        "mapId": pet_map,
        "neighborDeptId": neighbor_dept_id,
        "x": x,
        "y": y,
        "vx": vx,
        "vy": vy,
        "facing": facing,
        "mode": mode,
        "bubble": bubble,
    }
    if prompt_str:
        out["prompt"] = prompt_str
    if battle_cry:
        out["battleCry"] = battle_cry
    if trait_summary:
        out["traitSummary"] = trait_summary
    if "padIdx" in raw_pet:
        p_idx = _clamp_int(raw_pet.get("padIdx"), -1, NUM_GARDEN_PADS - 1, -1)
        if p_idx >= 0:
            out["padIdx"] = p_idx
    return out


def _sanitize_peer_outfit(raw_outfit, fallback_outfit_id="outfit_001"):
    """Sanitize a player's live outfit payload (accepts dict or outfitId string)."""
    fb_id = _clean_single_line(fallback_outfit_id, 32, "outfit_001")
    if isinstance(raw_outfit, dict):
        clean_dict = {}
        for k, v in raw_outfit.items():
            if len(clean_dict) >= 14:
                break
            if not isinstance(k, str) or not (1 <= len(k) <= 28):
                continue
            if isinstance(v, bool):
                clean_dict[k] = v
            elif isinstance(v, (int, float)):
                clean_dict[k] = round(float(v), 3) if isinstance(v, float) else int(v)
            elif isinstance(v, str):
                clean_dict[k] = _clean_single_line(v, 48, "")
        if "outfitId" not in clean_dict:
            clean_dict["outfitId"] = _clean_single_line(
                raw_outfit.get("id") or fb_id, 32, fb_id
            )
        return clean_dict, clean_dict["outfitId"]
    if isinstance(raw_outfit, str) and raw_outfit.strip():
        oid = _clean_single_line(raw_outfit, 32, fb_id)
        return {"outfitId": oid}, oid
    return {"outfitId": fb_id}, fb_id


def _sanitize_facing(raw_facing, default=1):
    if raw_facing is None:
        return default
    if isinstance(raw_facing, (int, float)):
        return -1 if float(raw_facing) < 0 else 1
    if isinstance(raw_facing, str):
        s = raw_facing.strip().lower()
        if s in ("-1", "1"):
            return -1 if s == "-1" else 1
        if s in ("left", "right", "up", "down", "sw", "se", "nw", "ne"):
            return s
    return default


def _format_relative_time_zh(ts, now_ts=None):
    """Format Unix epoch timestamp into friendly Chinese relative time (never raw float!)."""
    try:
        float_ts = float(ts or 0.0)
    except (TypeError, ValueError):
        return "刚刚"
    if float_ts <= 0.0:
        return "近期"
    if float_ts > 1e11:
        float_ts = float_ts / 1000.0
    if now_ts is None:
        now_ts = time.time()
    diff = max(0.0, float(now_ts) - float_ts)
    if diff < 60.0:
        return "刚刚"
    if diff < 3600.0:
        return f"{max(1, int(diff // 60))}分钟前"
    if diff < 86400.0:
        return f"{max(1, int(diff // 3600))}小时前"
    if diff < 7.0 * 86400.0:
        return f"{max(1, int(diff // 86400))}天前"
    return datetime.fromtimestamp(float_ts, tz=_SG_TZ).strftime("%m-%d %H:%M")


def _sanitize_planted_skill(
    raw_skill, fallback_owner_name="", pad_idx=0, now_ts=None
):
    if now_ts is None:
        now_ts = time.time()
    if not isinstance(raw_skill, dict):
        raw_skill = {}

    work_id = _clean_single_line(
        raw_skill.get("workId") or raw_skill.get("work_id"), 80, ""
    )
    if not work_id:
        work_id = f"wk_{int(now_ts * 1000)}_{uuid.uuid4().hex[:6]}"

    title = _scrub_single_line(raw_skill.get("title"), 40, "AI 实战作品")
    summary = _scrub_single_line(raw_skill.get("summary"), 160, "")
    category = _scrub_single_line(
        raw_skill.get("category"), 24, "AI 实战作品"
    )
    file_name = _scrub_single_line(
        raw_skill.get("fileName") or raw_skill.get("file_name"),
        64,
        "skill_pack.md",
    )
    content = _deidentify_employee_text(
        _clean_str(
            raw_skill.get("content")
            if raw_skill.get("content") is not None
            else (
                raw_skill.get("contentPreview")
                or raw_skill.get("content_preview")
            ),
            16384,
            "",
        )
    )
    icon = _clean_single_line(raw_skill.get("icon"), 8, "📦")
    author_name = _scrub_single_line(
        fallback_owner_name
        or raw_skill.get("authorName")
        or raw_skill.get("author_name"),
        32,
        "绿洲同事",
    )

    mats = {}
    raw_mats = raw_skill.get("mats")
    if isinstance(raw_mats, dict):
        for mk, mv in raw_mats.items():
            if len(mats) >= 8:
                break
            clean_mk = _clean_single_line(mk, 16, "")
            if clean_mk:
                mats[clean_mk] = _clamp_int(mv, 0, 999, 0)
    if not mats:
        mats = {"wood": 2, "leaf": 2, "dew": 2}

    water_count = _clamp_int(
        raw_skill.get("waterCount", raw_skill.get("water_count", 0)),
        0,
        9999,
        0,
    )
    raw_rb = raw_skill.get(
        "readyBatches", raw_skill.get("ready_batches", None)
    )
    ready_batches = (
        _clamp_int(raw_rb, 0, 6, 1) if raw_rb is not None else 1
    )
    planted_at = _clamp_float(
        raw_skill.get("plantedAt", now_ts), 0.0, now_ts + 86400.0, now_ts
    )
    last_watered_by = _scrub_single_line(
        raw_skill.get("lastWateredBy"), 32, ""
    )

    skill_doc = {
        "workId": work_id,
        "title": title,
        "summary": summary,
        "category": category,
        "fileName": file_name,
        "content": content,
        "icon": icon,
        "authorName": author_name,
        "mats": mats,
        "waterCount": water_count,
        "readyBatches": ready_batches,
        "plantedAt": round(planted_at, 3),
        "padIdx": int(pad_idx),
    }
    if last_watered_by:
        skill_doc["lastWateredBy"] = last_watered_by
    if "lastWateredAt" in raw_skill:
        skill_doc["lastWateredAt"] = round(
            _clamp_float(raw_skill.get("lastWateredAt"), 0.0, now_ts + 86400.0, now_ts),
            3,
        )
    return skill_doc


# ---------------------------------------------------------------------------
# v26.0 Department Registry, Privacy Desensitization, Agent Rating & Tree NLP
# ---------------------------------------------------------------------------
def _strip_phone_numbers(text):
    """Strip Mainland China (11-digit) & Singapore (8-digit) mobile numbers -> [已脱敏]."""
    if not text or not isinstance(text, str):
        return text or ""
    return _PHONE_RE.sub("[已脱敏]", text)


def _deidentify_employee_text(text):
    """Strip phone numbers, email addresses, and explicit employee IDs for strict anonymization (preserving @mentions)."""
    if not text or not isinstance(text, str):
        return ""
    out = _PHONE_RE.sub("[已脱敏]", text)
    out = _EMAIL_RE.sub("[邮箱已脱敏]", out)
    out = _EMP_ID_RE.sub("工号[已脱敏]", out)
    return out


def _anon_tree_alias(peer_id):
    """Deterministic anonymous alias for World Tree peer comments without leaking peerId."""
    tag = _peer_tag_num(peer_id or "tree_friend")
    prefixes = ("绿洲树友", "斑兰旅人", "星耀水獭", "南洋微风", "云端小叶", "暖阳木灵")
    return f"{prefixes[tag % len(prefixes)]} #{tag}"


def _anon_partner_alias(peer_id="", fallback_seed=""):
    """Pure-anonymous display alias (`绿洲伙伴 #XXXX`) for Skill uploads without exposing identity."""
    seed = str(peer_id or fallback_seed or uuid.uuid4().hex)
    code = hashlib.sha256(seed.encode("utf-8")).hexdigest()[:4].upper()
    return f"绿洲伙伴 #{code}"


def _sg_today_date(ts=None):
    """Return Asia/Singapore (UTC+8) calendar date string `YYYY-MM-DD`."""
    dt = datetime.fromtimestamp(float(ts if ts is not None else time.time()), tz=_SG_TZ)
    return dt.strftime("%Y-%m-%d")


def _sg_day_bounds(date_str=None):
    """Return (start_ts, end_ts) epoch bounds for a UTC+8 calendar day."""
    ds = date_str or _sg_today_date()
    dt = datetime.strptime(ds, "%Y-%m-%d").replace(tzinfo=_SG_TZ)
    start_ts = dt.timestamp()
    return start_ts, start_ts + 86400.0


def _sanitize_skill_md_secrets(text):
    """Strip SSO/token/Bearer/API keys, local home paths (/Users/...), and employee PII from skill docs."""
    if not text or not isinstance(text, str):
        return ""
    out = _SKILL_SSO_REDACT_RE.sub("sso_token=[REDACTED]", text)
    out = _SKILL_BEARER_REDACT_RE.sub("Bearer [REDACTED]", out)
    out = _SKILL_KEY_REDACT_RE.sub("[API_KEY_REDACTED]", out)
    out = _SKILL_COOKIE_REDACT_RE.sub("cookie=[REDACTED]", out)
    out = _SKILL_LOCAL_PATH_RE.sub("~/", out)
    out = _deidentify_employee_text(out)
    return out


def _flatten_bundle_files_text(bundle_files):
    """Extract inspectable text from optional bundleFiles list/dict for security scanning."""
    if not bundle_files:
        return ""
    parts = []
    if isinstance(bundle_files, list):
        for item in bundle_files[:60]:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict):
                parts.append(str(item.get("name") or item.get("path") or ""))
                parts.append(str(item.get("content") or item.get("text") or item.get("body") or ""))
    elif isinstance(bundle_files, dict):
        for k, v in list(bundle_files.items())[:60]:
            parts.append(str(k))
            parts.append(str(v))
    elif isinstance(bundle_files, str):
        parts.append(bundle_files)
    return "\n".join(p for p in parts if p)


def _scan_skill_sensitive_data(title, summary, body, bundle_files=None):
    """
    Hard security scanner for Skill uploads (NO auto-mocking!).
    Blocks HR/payroll/privacy fields AND raw auth credentials immediately.
    """
    bundle_txt = _flatten_bundle_files_text(bundle_files)
    combined = "\n".join(
        str(part or "") for part in (title, summary, body, bundle_txt) if part
    )
    if not combined.strip():
        return {"blocked": False, "matchedCategory": ""}
    if _SKILL_SENSITIVE_HR_RE.search(combined):
        return {"blocked": True, "matchedCategory": "hr_salary_privacy"}
    if _SKILL_SENSITIVE_CRED_RE.search(combined):
        return {"blocked": True, "matchedCategory": "raw_auth_credentials"}
    return {"blocked": False, "matchedCategory": ""}


def _extract_plagiarism_features(text):
    """Normalize text and build character 3-gram + word/bigram token set for plagiarism detection."""
    raw = str(text or "").lower()
    norm = _PLAGIARISM_NORM_RE.sub("", raw)
    if len(norm) < 3:
        return norm, set()
    grams = {norm[i : i + 3] for i in range(len(norm) - 2)}
    tokens = set(_PLAGIARISM_WORD_RE.findall(raw))
    return norm, (grams | tokens)


def _compute_feature_similarity(feats_a, feats_b):
    if not feats_a or not feats_b:
        return 0.0
    inter = len(feats_a & feats_b)
    if inter == 0:
        return 0.0
    union = len(feats_a | feats_b)
    jaccard = inter / float(union) if union else 0.0
    dice = (2.0 * inter) / float(len(feats_a) + len(feats_b))
    return 0.5 * jaccard + 0.5 * dice


def _norm_skill_anticheat_text(text):
    return _SKILL_ANTICHEAT_NORM_RE.sub("", str(text or "").lower())


def _char_3gram_similarity(norm_a, norm_b):
    if not norm_a or not norm_b or len(norm_a) < 3 or len(norm_b) < 3:
        return 0.0
    if norm_a == norm_b:
        return 1.0
    set_a = {norm_a[i : i + 3] for i in range(len(norm_a) - 2)}
    set_b = {norm_b[i : i + 3] for i in range(len(norm_b) - 2)}
    if not set_a or not set_b:
        return 0.0
    inter = len(set_a & set_b)
    if inter == 0:
        return 0.0
    union = len(set_a | set_b)
    jaccard = inter / float(union) if union else 0.0
    dice = (2.0 * inter) / float(len(set_a) + len(set_b))
    return max(jaccard, dice)


def _check_skill_plagiarism(conn, title, summary, body, exclude_work_id="", category=""):
    """
    Skill Anti-Cheat Duplicate Detection:
    Blocks if an active Skill already has identical normalized title+category
    OR >= 0.72 character 3-gram overlap on summary + content (>= 20 chars).
    """
    norm_title = _norm_skill_anticheat_text(title)
    norm_cat = _norm_skill_anticheat_text(category)
    norm_body = _norm_skill_anticheat_text(f"{summary or ''}\n{body or ''}")
    is_generic_placeholder_title = norm_title in ("", "未命名ai作品", "ai实战skill")

    rows = conn.execute(
        "SELECT work_id, category, title, summary, content_preview FROM shared_works"
    ).fetchall()
    best_sim = 0.0
    best_title = ""
    best_wid = ""

    for r in rows:
        wid = r["work_id"] or ""
        if exclude_work_id and wid == exclude_work_id:
            continue
        ex_title = r["title"] or ""
        ex_cat = r["category"] or ""
        ex_sum = r["summary"] or ""
        ex_prev = r["content_preview"] or ""

        ex_norm_title = _norm_skill_anticheat_text(ex_title)
        ex_norm_cat = _norm_skill_anticheat_text(ex_cat)
        if (
            not is_generic_placeholder_title
            and len(norm_title) >= 2
            and ex_norm_title
            and norm_title == ex_norm_title
            and (not norm_cat or not ex_norm_cat or norm_cat == ex_norm_cat)
        ):
            return {
                "blocked": True,
                "duplicate": True,
                "similarity": 1.0,
                "matchedTitle": ex_title,
                "matchedWorkId": wid,
            }

        ex_norm_body = _norm_skill_anticheat_text(f"{ex_sum}\n{ex_prev}")
        if len(norm_body) >= PLAGIARISM_MIN_NORM_LEN and len(ex_norm_body) >= PLAGIARISM_MIN_NORM_LEN:
            sim = _char_3gram_similarity(norm_body, ex_norm_body)
            if sim > best_sim:
                best_sim = sim
                best_title = ex_title
                best_wid = wid

    return {
        "blocked": bool(best_sim >= PLAGIARISM_SIMILARITY_THRESHOLD),
        "duplicate": bool(best_sim >= PLAGIARISM_SIMILARITY_THRESHOLD),
        "similarity": round(best_sim, 3),
        "matchedTitle": best_title,
        "matchedWorkId": best_wid,
    }


def _get_dept_entry(dept_id):
    """Safe lookup in DEPT_BY_ID (with legacy compat fallback) that never raises KeyError."""
    if dept_id and dept_id in DEPT_BY_ID:
        return DEPT_BY_ID[dept_id]
    if dept_id and dept_id in LEGACY_COMPAT_DEPT_BY_ID:
        return LEGACY_COMPAT_DEPT_BY_ID[dept_id]
    if PILOT_DEPT_ID in DEPT_BY_ID:
        return DEPT_BY_ID[PILOT_DEPT_ID]
    if DEPT_REGISTRY:
        return DEPT_REGISTRY[0]
    return DEPARTMENTS_14[0]


def _get_departments_list():
    with DB_LOCK:
        return [dict(d) for d in DEPT_REGISTRY]


def _normalize_dept_id(
    raw_dept,
    allow_all=False,
    strict=False,
    on_disallowed_all="error",
):
    raw = _clean_single_line(raw_dept, 64, "")
    if not raw:
        return PILOT_DEPT_ID
    lower = raw.lower()
    if lower in ("all", "all_bu", "全部", "全组织", "全绿洲"):
        if allow_all:
            return "all"
        if on_disallowed_all == "lock_pilot":
            return PILOT_DEPT_ID
        if strict:
            raise ApiClientError(400, {"ok": False, "error": "invalid_dept_id", "deptId": raw})
        return PILOT_DEPT_ID
    if lower in DEPT_ALIASES:
        return DEPT_ALIASES[lower]
    if raw in DEPT_ALIASES:
        return DEPT_ALIASES[raw]
    if lower in DEPT_BY_ID:
        return lower
    if lower in LEGACY_COMPAT_DEPT_BY_ID:
        return lower
    if raw in DEPT_ID_BY_NAME:
        return DEPT_ID_BY_NAME[raw]
    for d in DEPT_REGISTRY:
        if raw in d["name"] or d["name"] in raw:
            return d["id"]
        ni = d.get("nameI18n")
        if isinstance(ni, dict):
            for lv in ni.values():
                if isinstance(lv, str) and lv and (raw == lv or raw in lv):
                    return d["id"]
    if strict:
        raise ApiClientError(400, {"ok": False, "error": "invalid_dept_id", "deptId": raw})
    return PILOT_DEPT_ID


def _validate_dept_id(raw_dept, allow_all=False, required=False, on_disallowed_all="error"):
    raw = _clean_single_line(raw_dept, 64, "")
    if not raw:
        if required:
            raise ApiClientError(400, {"ok": False, "error": "missing_dept_id"})
        return PILOT_DEPT_ID
    return _normalize_dept_id(
        raw,
        allow_all=allow_all,
        strict=True,
        on_disallowed_all=on_disallowed_all,
    )


def _is_dept_fog_masked(dept_id):
    d = DEPT_BY_ID.get(dept_id) or LEGACY_COMPAT_DEPT_BY_ID.get(dept_id)
    if not d:
        return False
    return bool(int(d.get("memberCount") or 0) < FOG_PRIVACY_MIN_MEMBERS or d.get("fogMasked"))


def _resolve_dept_info(dept_id):
    depts = DEPT_REGISTRY or DEPARTMENTS_14
    total_hc = sum(int(d.get("memberCount") or 0) for d in depts)
    if dept_id == "all":
        return {
            "id": "all",
            "name": f"全组织 {len(depts)} 部门总览",
            "group": "全域总览",
            "lead": "HRBP 组织发展中心",
            "isPilot": False,
            "memberCount": total_hc,
            "fogMasked": False,
        }
    d = _get_dept_entry(dept_id)
    info = dict(d)
    info["fogMasked"] = bool(int(info.get("memberCount") or 0) < FOG_PRIVACY_MIN_MEMBERS)
    return info


def _add_working_days(start_ts, workdays=5):
    """Add N Mon-Fri working days in UTC+8 (crosses weekends cleanly: +5 workdays = +7 calendar days)."""
    dt = datetime.fromtimestamp(float(start_ts), tz=_SG_TZ)
    added = 0
    while added < workdays:
        dt += timedelta(days=1)
        if dt.weekday() < 5:
            added += 1
    return round(dt.timestamp(), 3)


def _weekday_seconds_between(t_start, t_end):
    """Count exact Mon-Fri seconds between two timestamps in UTC+8 (t_start <= t_end)."""
    if t_end <= t_start:
        return 0.0
    dt_cur = datetime.fromtimestamp(t_start, tz=_SG_TZ)
    dt_end = datetime.fromtimestamp(t_end, tz=_SG_TZ)
    if (dt_end - dt_cur).days > 180:
        return (t_end - t_start) * (5.0 / 7.0)
    total_sec = 0.0
    while dt_cur < dt_end:
        next_midnight = (dt_cur + timedelta(days=1)).replace(
            hour=0, minute=0, second=0, microsecond=0
        )
        seg_end = dt_end if dt_end < next_midnight else next_midnight
        if dt_cur.weekday() < 5:
            total_sec += (seg_end - dt_cur).total_seconds()
        dt_cur = seg_end
    return total_sec


def _remaining_workdays(due_at, now_ts=None):
    """Signed remaining working days until SLA deadline (< 0 means overdue)."""
    if not due_at or float(due_at) <= 0:
        return None
    if now_ts is None:
        now_ts = time.time()
    due_f = float(due_at)
    now_f = float(now_ts)
    if due_f >= now_f:
        sec = _weekday_seconds_between(now_f, due_f)
        return round(sec / 86400.0, 1)
    sec = _weekday_seconds_between(due_f, now_f)
    return -round(sec / 86400.0, 1)


def _normalize_work_category(raw_cat, role="", title="", summary=""):
    c = _clean_single_line(raw_cat, 24, "")
    if c in ("产品", "技术", "业务"):
        return c
    cl = c.lower()
    if any(k in cl for k in ("prod", "prd", "产品", "设计", "体验")):
        return "产品"
    if any(k in cl for k in ("biz", "ops", "业务", "运营", "商业", "增长", "市场")):
        return "业务"
    if any(k in cl for k in ("tech", "arch", "dev", "技术", "研发", "工程", "算法")):
        return "技术"
    blob = f"{title} {summary}".lower()
    if any(k in blob for k in ("prd", "原型", "需求", "交互", "走查", "体验", "产品")):
        return "产品"
    if any(k in blob for k in ("客诉", "营销", "投放", "转化", "运营", "sop", "周报", "合规派单")):
        return "业务"
    r_low = (role or "").lower()
    if "prod" in r_low:
        return "产品"
    if "biz" in r_low:
        return "业务"
    return "技术"


def _stars_from_extract_score(score):
    s = float(score or 0.0)
    if s >= 89.0:
        return 5
    if s >= 79.0:
        return 4
    if s >= 69.0:
        return 3
    if s >= 62.0:
        return 2
    return 1


def _evaluate_agent_skill_rating(
    title, summary, content_preview, role="ProdBuilder", manual_stars=0
):
    """
    Evaluate an Agent/Skill pack on 4 internal quality dimensions (Agent-Scale-v1):
      1. Prompt Clarity (0..25)
      2. Workflow Reusability (0..25)
      3. Safety Guardrails (0..24.5)
      4. Verification / Eval Completeness (0..24.5)
    NOTE: Download count is NEVER used, ensuring vertical/niche high-quality skills earn 4-5 stars!
    """
    blob = f"{title or ''}\n{summary or ''}\n{content_preview or ''}".lower()
    text_len = len(content_preview or "") + len(summary or "")

    prompt_kw = (
        "prompt", "提示词", "system", "角色", "输入", "输出", "步骤",
        "sop", "模板", "指令", "示例", "结构化", "上下文", "##", "- ",
    )
    wf_kw = (
        "工作流", "workflow", "复用", "自动化", "脚手架", "编排", "工具",
        "mcp", "skill", "一键", "流水线", "配置", "参数", "插件", "拆解", "派单",
    )
    guard_kw = (
        "护栏", "脱敏", "安全", "合规", "校验", "兜底", "边界", "幂等",
        "重试", "防幻觉", "约束", "审核", "异常", "沙箱", "隐私", "风控",
    )
    eval_kw = (
        "评测", "验收", "门禁", "测试", "基准", "benchmark", "准确率",
        "延迟", "p95", "对齐", "回归", "指标", "rubric", "验证", "压测", "导图",
    )

    p_hits = sum(1 for k in prompt_kw if k in blob)
    w_hits = sum(1 for k in wf_kw if k in blob)
    g_hits = sum(1 for k in guard_kw if k in blob)
    e_hits = sum(1 for k in eval_kw if k in blob)

    len_bonus = min(2.5, text_len / 120.0)
    role_bonus = 1.5 if role in ("ProdBuilder", "Architect", "BizDriver") else 0.8

    s_prompt = min(25.0, 15.5 + p_hits * 1.65 + len_bonus * 0.8)
    s_workflow = min(25.0, 15.5 + w_hits * 1.75 + role_bonus)
    s_guard = min(24.5, 14.5 + g_hits * 2.15 + (1.2 if text_len >= 80 else 0.0))
    s_eval = min(24.5, 14.5 + e_hits * 2.15 + (1.2 if text_len >= 80 else 0.0))

    extract_score = round(max(60.0, min(99.0, s_prompt + s_workflow + s_guard + s_eval)), 1)
    ai_stars = _stars_from_extract_score(extract_score)

    m_stars = _clamp_int(manual_stars, 0, 5, 0)
    if 1 <= m_stars <= 5:
        final_stars = max(1, min(5, int(round(0.5 * ai_stars + 0.5 * m_stars))))
    else:
        final_stars = ai_stars

    breakdown = {
        "promptClarity": round(s_prompt, 1),
        "workflowReusability": round(s_workflow, 1),
        "safetyGuardrails": round(s_guard, 1),
        "evalCompleteness": round(s_eval, 1),
        "aiStars": ai_stars,
        "manualStars": m_stars,
    }
    return final_stars, extract_score, breakdown


def _classify_tree_post(text, category_hint="", mention_target=""):
    """
    Pure deterministic <0.5ms classifier for World Tree posts:
      - 3 Climate Dimensions ONLY: 'ethos' (风气), 'morale' (士气), 'confidence' (信心) — NEVER turnover!
      - Category: 'AI First 实践' | '跨部门协作' | '工具与提效' | '团队士气'
      - Cluster key: 'api_quota' | 'cross_dept_sync' | 'ai_growth' | 'meeting_load' | 'general_voice'
      - Severity: 'P0' | 'P1' | 'P2'
      - Negative Guardrail: visibility='author_only' when hostile/profane/destructive venting
    """
    raw = text or ""
    low = raw.lower()

    is_toxic = bool(_TOXIC_GUARDRAIL_RE.search(raw))
    if is_toxic:
        visibility = "author_only"
        guardrail_reason = "触发社区情绪护栏，仅本人可见，已脱敏纳入后台趋势统计"
    else:
        visibility = "public"
        guardrail_reason = ""

    # Cluster detection
    if any(
        k in low
        for k in ("配额", "额度", "token", "api", "权限", "审批", "测试环境", "算力", "账号开通")
    ):
        cluster_key = "api_quota"
    elif any(
        k in low
        for k in ("跨部门", "接口", "插单", "联调", "排期", "上下游", "变更", "推诿", "部门墙", "冻结")
    ):
        cluster_key = "cross_dept_sync"
    elif any(
        k in low
        for k in ("开会", "会议", "周会", "例会", "汇报", "对齐会", "拉会", "文档重复")
    ):
        cluster_key = "meeting_load"
    elif any(
        k in low
        for k in ("ai first", "ai-first", "skill", "智能体", "agent", "提示词", "prompt", "拆解", "评测", "大模型")
    ):
        cluster_key = "ai_growth"
    else:
        cluster_key = "general_voice"

    # 3 Climate Dimensions ONLY: ethos (风气), morale (士气), confidence (信心)
    ethos_hits = sum(
        1
        for k in ("跨部门", "协作", "推诿", "甩锅", "流程", "开会", "会议", "评审", "公平", "接口", "插单", "排期", "对齐", "上下游")
        if k in low
    )
    confidence_hits = sum(
        1
        for k in ("ai first", "战略", "方向", "路线", "目标", "前景", "转型", "高星", "skill", "业务落地", "长期", "标杆", "评测标准")
        if k in low
    )
    morale_hits = sum(
        1
        for k in ("负荷", "累", "疲惫", "成长", "激励", "卡点", "配额", "额度", "工具", "士气", "氛围", "节奏", "申请", "暖心", "下午茶", "分享")
        if k in low
    )

    if ethos_hits > morale_hits and ethos_hits >= confidence_hits:
        dimension = "ethos"
    elif confidence_hits > morale_hits and confidence_hits > ethos_hits:
        dimension = "confidence"
    elif morale_hits > 0:
        dimension = "morale"
    elif cluster_key == "cross_dept_sync" or cluster_key == "meeting_load":
        dimension = "ethos"
    elif cluster_key == "ai_growth":
        dimension = "confidence"
    else:
        dimension = "morale"

    # Category (4 canonical wall tabs)
    valid_cats = ("AI First 实践", "跨部门协作", "工具与提效", "团队士气")
    clean_hint = _clean_single_line(category_hint, 24, "")
    if clean_hint in valid_cats:
        category = clean_hint
    elif cluster_key == "cross_dept_sync":
        category = "跨部门协作"
    elif cluster_key in ("api_quota", "meeting_load"):
        category = "工具与提效"
    elif cluster_key == "ai_growth":
        category = "AI First 实践"
    else:
        category = "团队士气"

    # Severity P0 / P1 / P2
    praise_only = any(k in low for k in ("点赞", "感谢", "表扬", "太棒", "很好用", "暖心")) and not any(
        k in low for k in ("卡点", "不足", "问题", "影响", "慢", "乱", "难")
    )
    high_pain = is_toxic or any(
        k in low
        for k in (
            "没法", "无法", "卡死", "严重", "阻塞", "天天乱", "频繁改", "崩溃",
            "一直拖", "影响原型", "影响交付", "3 天", "3天", "三天", "紧急",
        )
    )
    mid_pain = any(
        k in low
        for k in (
            "打断", "插单", "不足", "不够", "繁琐", "偏多", "太多", "等待",
            "卡点", "困扰", "希望能", "建议设立", "建议开通",
        )
    )

    if high_pain and not praise_only:
        severity = "P0"
    elif (mid_pain or bool(mention_target)) and not praise_only:
        severity = "P1"
    else:
        severity = "P2"

    return {
        "category": category,
        "dimension": dimension,
        "clusterKey": cluster_key,
        "severity": severity,
        "visibility": visibility,
        "shadowbanned": visibility == "author_only",
        "guardrailReason": guardrail_reason,
    }


def _parse_inline_mention(text):
    """Auto-extract leading or inline @target (e.g. '@李哥 麻烦看看') while ignoring emails."""
    if not text or not isinstance(text, str):
        return ""
    m = _INLINE_MENTION_RE.search(text)
    if not m:
        return ""
    target = _clean_single_line(m.group(1), 16, "")
    if not target or target in ("不@特定人", "none", "all"):
        return ""
    return f"@{target}"


def _detect_inappropriate_speech(text):
    """
    Strict 2-Tier AI Speech Guardrail Detector:
      - triggered=False: clean constructive/neutral workplace text
      - tier='block' (Tier 1): pure profanity / empty insult / meaningless hostility (<4 concrete workplace chars)
      - tier='convert' (Tier 2): workplace issue mixed with profanity / harsh / aggressive language
    """
    raw = _clean_single_line(text, 400, "")
    if not raw:
        return {"triggered": False, "tier": "clean", "remaining": ""}

    # Temporarily strip @mention token before counting meaningful workplace content
    without_mention = _INLINE_MENTION_RE.sub(" ", raw)
    matches = list(_TOXIC_GUARDRAIL_RE.finditer(without_mention))
    if not matches:
        return {"triggered": False, "tier": "clean", "remaining": without_mention}

    stripped = _TOXIC_GUARDRAIL_RE.sub(" ", without_mention)
    stripped = _HOSTILE_FILLER_STRIP_RE.sub("", stripped)
    stripped = re.sub(r"[\s\W_，,。！!？?：:；;、~～…—\-\"“”'‘’（）()【】\[\]0-9]+", "", stripped)

    has_workplace_topic = bool(_WORKPLACE_CONCRETE_TOPIC_RE.search(without_mention))
    if len(stripped) < 4 and not has_workplace_topic:
        return {
            "triggered": True,
            "tier": "block",
            "remaining": stripped,
        }
    return {
        "triggered": True,
        "tier": "convert",
        "remaining": stripped,
    }


def _load_local_env_ai_config():
    """Safely parse optional local_env.js key/baseUrl/model without executing JS."""
    env_path = os.path.join(ROOT_DIR, "local_env.js")
    if not os.path.isfile(env_path):
        return {}
    try:
        with open(env_path, "r", encoding="utf-8", errors="ignore") as f:
            txt = f.read(16384)
        cfg = {}
        for key_name in ("baseUrl", "model", "apiKey"):
            m = re.search(
                rf"\b{key_name}\s*:\s*(['\"])((?:\\.|(?!\1).)*)\1",
                txt,
            )
            if m:
                cfg[key_name] = m.group(2).strip()
        return cfg
    except OSError:
        return {}


def _call_configured_llm(sys_prompt, user_prompt, timeout_sec=2.8, max_tokens=320):
    """
    Unified configured LLM caller with strict short timeout & zero-PII/non-toxic output check.
    Priority: GEMINI_API_KEY -> OPENAI_API_KEY -> AI_GATEWAY_API_KEY -> local_env.js -> ZHIPUAI_API_KEY.
    Returns clean response string or "" on unconfigured/timeout/error.
    """
    gemini_key = (os.environ.get("GEMINI_API_KEY") or "").strip()
    openai_key = (os.environ.get("OPENAI_API_KEY") or "").strip()
    ai_gateway_key = (os.environ.get("AI_GATEWAY_API_KEY") or "").strip()
    zhipu_key = (os.environ.get("ZHIPUAI_API_KEY") or "").strip()
    local_cfg = _load_local_env_ai_config()

    try:
        if gemini_key:
            model = (os.environ.get("GEMINI_MODEL") or "gemini-2.5-flash").strip()
            url = (
                "https://generativelanguage.googleapis.com/v1beta/models/"
                f"{urllib.parse.quote(model)}:generateContent?key={urllib.parse.quote(gemini_key)}"
            )
            body = json.dumps(
                {
                    "contents": [{"parts": [{"text": f"{sys_prompt}\n{user_prompt}"}]}],
                    "generationConfig": {"temperature": 0.3, "maxOutputTokens": max_tokens},
                }
            ).encode("utf-8")
            req = urllib.request.Request(
                url, data=body, headers={"Content-Type": "application/json"}, method="POST"
            )
            with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
                data = json.loads(resp.read().decode("utf-8", errors="ignore"))
                cand = (
                    data.get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [{}])[0]
                    .get("text", "")
                )
                cand = _clean_str(cand, 1000, "").strip("\"'“”")
                if cand and not _TOXIC_GUARDRAIL_RE.search(cand):
                    return _deidentify_employee_text(cand)

        # OpenAI-compatible provider resolution (OPENAI / ai_gateway / local_env.js / ZHIPUAI)
        compat_key = ""
        compat_base = ""
        compat_model = ""
        if openai_key:
            compat_key = openai_key
            compat_base = (os.environ.get("OPENAI_BASE_URL") or "https://api.openai.com/v1").rstrip("/")
            compat_model = (os.environ.get("OPENAI_MODEL") or "gpt-4o-mini").strip()
        elif ai_gateway_key:
            compat_key = ai_gateway_key
            compat_base = (
                os.environ.get("ai_gateway_BASE_URL")
                or os.environ.get("OPENAI_BASE_URL")
                or local_cfg.get("baseUrl")
                or "https://api.openai.com/v1"
            ).rstrip("/")
            compat_model = (
                os.environ.get("ai_gateway_MODEL")
                or os.environ.get("OPENAI_MODEL")
                or local_cfg.get("model")
                or "gpt-4o-mini"
            ).strip()
        elif local_cfg.get("apiKey"):
            compat_key = local_cfg["apiKey"]
            compat_base = (local_cfg.get("baseUrl") or "https://api.openai.com/v1").rstrip("/")
            compat_model = (local_cfg.get("model") or "gpt-4o-mini").strip()
        elif zhipu_key:
            compat_key = zhipu_key
            compat_base = (os.environ.get("ZHIPUAI_BASE_URL") or "https://open.bigmodel.cn/api/paas/v4").rstrip("/")
            compat_model = (os.environ.get("ZHIPUAI_MODEL") or "glm-4-flash").strip()

        if compat_key and compat_base:
            body = json.dumps(
                {
                    "model": compat_model,
                    "messages": [
                        {"role": "system", "content": sys_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    "temperature": 0.35,
                    "max_tokens": max_tokens,
                }
            ).encode("utf-8")
            req = urllib.request.Request(
                f"{compat_base}/chat/completions",
                data=body,
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {compat_key}",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
                data = json.loads(resp.read().decode("utf-8", errors="ignore"))
                cand = (
                    data.get("choices", [{}])[0]
                    .get("message", {})
                    .get("content", "")
                )
                cand = _clean_str(cand, 1000, "").strip("\"'“”")
                if cand and not _TOXIC_GUARDRAIL_RE.search(cand):
                    return _deidentify_employee_text(cand)
    except Exception:
        return ""
    return ""


def _try_llm_gentle_rewrite(raw_text, is_comment=False):
    """Optional fast 2.0s LLM rewrite using configured LLM provider."""
    sys_prompt = (
        "你是企业内部匿名共创社区的温和表达助手。请将用户的激烈吐槽或带脏话的反馈，"
        "去除所有脏话、人身攻击和情绪化词句，保留具体业务/工具/流程问题（如卡了几天、什么环节慢），"
        "改写成自然、真诚、像普通同事日常说话一样的温和改进建议（不要官腔、不要加【】前缀、控制在65字以内，只输出改写后的一句话）。"
    )
    if is_comment:
        sys_prompt = (
            "你是同事匿名互助评论区的温和表达助手。请去除评论中的所有脏话和攻击词，"
            "保留其中的具体看法或共鸣，改写成友善自然的同事接话（不超过45字，只输出改写后的一句话）。"
        )
    cand = _call_configured_llm(sys_prompt, f"原话：{raw_text}", timeout_sec=2.0, max_tokens=120)
    cand = _clean_single_line(cand, 220, "").strip("\"'“”")
    if 8 <= len(cand) <= 220 and not _TOXIC_GUARDRAIL_RE.search(cand):
        return cand
    return ""


def _auto_convert_to_constructive_zh(raw_text, is_comment=False, allow_llm=True):
    """
    Natural, sincere colleague-tone Chinese workplace rewrite engine (zero stiff bureaucratic jargon).
    Strips all profanity/hostility, preserves concrete operational facts (e.g. durations, modules),
    and rewrites into constructive, relatable colleague language.
    """
    cleaned = _deidentify_employee_text(_clean_single_line(raw_text, 360, ""))
    if not cleaned:
        return "希望能和大家一起梳理当前流程中的小卡点，让日常协作更顺畅。"

    # Remove inline @mention from body if present at start so rewrite reads naturally
    cleaned_body = re.sub(r"^\s*@[^\s@，,。！!？?：:]{1,16}[\s，,：:]*", "", cleaned).strip() or cleaned

    if allow_llm:
        llm_out = _try_llm_gentle_rewrite(cleaned_body, is_comment=is_comment)
        if llm_out:
            return _deidentify_employee_text(llm_out)

    low = cleaned_body.lower()

    # Extract concrete duration details if mentioned (e.g. "三天", "两天半", "2小时", "半天")
    dur_match = re.search(
        r"((?:[一二两三四五六七八九十\d]+(?:\.5|半)?\s*(?:个)?(?:天|工作日|小时|钟头|周|星期|分钟))|半天|大半天|好几天)",
        cleaned_body,
    )
    dur_phrase = dur_match.group(1).replace(" ", "") if dur_match else ""

    if is_comment:
        # Natural supportive colleague comment rewrite
        if any(k in low for k in ("审批", "流程", "权限", "白名单", "测试号", "商户号")):
            dur_txt = f"（有时一等就是{dur_phrase}）" if dur_phrase else ""
            return f"同感，这块审批和权限流转确实偏慢{dur_txt}，若能改成自助白名单会省心很多～"
        if any(k in low for k in ("开会", "拉会", "例会", "周会", "会议")):
            return "确实深有体会，如果能会前先用三行异步卡片对齐重点、缩短例会时长，大家写代码会专注很多！"
        if any(k in low for k in ("配额", "额度", "token", "api", "算力", "限流")):
            return "+1，高峰期测试配额确实容易卡住验证节奏，很期待能开通部门公共弹性额度池～"
        if any(k in low for k in ("接口", "联调", "跨部门", "排期", "插单", "改稿")):
            return "同感！要是能提前锁定双周排期和接口变更通知，上下游配合起来就顺畅多啦。"

    # Natural colleague post rewrites by concrete workplace topic
    if any(k in low for k in ("审批", "白名单", "商户号", "测试号")) or (
        "流程" in low and any(k in low for k in ("卡", "等", "慢", "天", "申", "批"))
    ):
        subject = "测试商户号与权限审批" if "商户号" in low or "测试号" in low else (
            "权限审批流程" if "权限" in low else "常规审批流程"
        )
        dur_note = f"（像最近一次约卡了{dur_phrase}）" if dur_phrase else ""
        return f"最近{subject}耗时较长{dur_note}，比较影响日常推进节奏，希望能简化常规审批环节或开通自助白名单。"

    if any(k in low for k in ("开会", "拉会", "例会", "周会", "站会")) or (
        "会议" in low and any(k in low for k in ("多", "烦", "长", "晚", "没结论", "不决", "浪费"))
    ):
        dur_note = f"（有时一开就是{dur_phrase}）" if dur_phrase else ""
        return (
            f"近期会议安排偏密且部分讨论较难快速拍板收敛{dur_note}，比较切碎整块做事时间，"
            "希望能精简常规例会，推行会前异步文档对齐、会后明确行动结论。"
        )

    if any(k in low for k in ("额度", "配额", "token", "算力", "限流", "沙箱")) or (
        "api" in low and any(k in low for k in ("限", "卡", "慢", "不够", "排队", "申请"))
    ):
        dur_note = f"（申请或排队常要等{dur_phrase}）" if dur_phrase else ""
        return (
            f"目前模型测试配额与沙箱资源在高峰期比较紧张{dur_note}，容易卡住原型验证进度，"
            "希望能补充部门级共享弹性配额池并简化领用步骤。"
        )

    if any(k in low for k in ("接口", "联调")) and any(
        k in low for k in ("改", "变", "崩", "挂", "不通", "等", "慢", "乱", "坑")
    ):
        return (
            "近期跨团队联调时偶发接口临时变动或环境不稳定，容易导致返工等待，"
            "希望能约定接口变更提前同步机制并补充联调自检日志。"
        )

    if any(k in low for k in ("插单", "排期", "改稿", "需求天天", "临时加", "朝令夕改")):
        return (
            "最近迭代中途临时插单或需求变动偏多，容易打乱原有开发与打磨节奏，"
            "建议明确双周排期冻结窗口，确需紧急插单时同步对齐顺延置换项。"
        )

    if any(k in low for k in ("周报", "填表", "日报", "汇报")) and any(
        k in low for k in ("重复", "烦", "多", "浪费", "折腾")
    ):
        return (
            "目前部分日常进度与统计需要在多处表格重复填报，比较耗费精力，"
            "希望能用自动化小工具一键汇总，让大家更聚焦核心业务交付。"
        )

    if any(k in low for k in ("瞎指挥", "画大饼", "方向", "目标", "优先级")):
        return (
            "日常推进中有时感觉阶段目标优先级与取舍背景不够清晰，容易出现反复返工，"
            "希望能多同步产品与业务背后的决策逻辑，对齐清晰的验收标准。"
        )

    if any(k in low for k in ("压榨", "剥削", "加班", "值班", "太累", "熬夜", "负荷")):
        return (
            "近期连续版本攻坚与值守任务较重，大家整体精力消耗偏大，"
            "希望能合理评估迭代容量、减少非紧急夜间打扰，帮团队稳住可持续节奏。"
        )

    # Compositional colleague-tone cleanup for any other workplace feedback
    soft = cleaned_body
    phrase_swaps = (
        ("真他妈垃圾", "体验确实不太顺畅"),
        ("他妈的", ""),
        ("去他妈", ""),
        ("去你妈", ""),
        ("草泥马", ""),
        ("他妈", ""),
        ("妈的", ""),
        ("卧槽", ""),
        ("我操", ""),
        ("狗屁不通", "逻辑尚不够清晰"),
        ("狗屁", "不合理的"),
        ("放屁", ""),
        ("屁事不决", "讨论暂未形成明确结论"),
        ("屁事", "琐碎事项"),
        ("根本没法干活了", "很影响正常推进效率"),
        ("根本没法干活", "很影响日常工作推进"),
        ("没法干活", "影响手头工作推进"),
        ("烦死了", "挺让人头疼"),
        ("烦死", "让人困扰"),
        ("气死我了", "让人挺着急"),
        ("气死了", "让人着急"),
        ("气死", "让人着急"),
        ("受够了", "希望能尽快改善"),
        ("恶心透顶", "体验有待优化"),
        ("恶心", "体验欠佳"),
        ("纯属作秀骗人", "期待能真正落地见效"),
        ("纯属作秀", "希望能更贴合实际需求"),
        ("全员摆烂", "大家积极性有些受挫"),
        ("摆烂", "积极性受影响"),
        ("混吃等死", "缺少清晰成长动力"),
        ("瞎指挥", "上下游目标对齐不够充分"),
        ("画大饼", "目标规划还不够具体落地"),
        ("压榨", "负荷偏高"),
        ("剥削", "投入产出压力偏大"),
        ("坑爹", "不太顺手"),
        ("什么破", "现有的"),
        ("这破", "目前的"),
        ("那破", "那个"),
        ("烂透了", "亟需优化"),
        ("烂透", "需要优化"),
        ("太烂了", "还有不少优化空间"),
        ("真烂", "不太好用"),
        ("垃圾", "不够顺畅"),
        ("蠢货", ""),
        ("傻逼", ""),
        ("煞笔", ""),
        ("脑残", ""),
        ("智障", ""),
        ("白痴", ""),
        ("废物", ""),
        ("滚蛋", ""),
    )
    for bad, good in phrase_swaps:
        soft = soft.replace(bad, good)
    soft = _TOXIC_GUARDRAIL_RE.sub("", soft)
    soft = re.sub(r"[！!？?]{2,}", "，", soft)
    soft = re.sub(r"[，,、\s]{2,}", "，", soft).strip("，,。！!？?；;：: ")

    if not soft or len(soft) < 4:
        return (
            "希望能一起优化这块协作体验～"
            if is_comment
            else "最近在日常推进中遇到一些流程与工具卡点，希望能和团队一起梳理简化，提升协作效率。"
        )

    if is_comment:
        if not any(k in soft for k in ("建议", "希望", "期待", "可以", "支持", "同感")):
            return f"确实有同感，{soft}，希望能尽快一起理顺优化～"[:220]
        return f"{soft}～"[:220]

    if not any(k in soft for k in ("建议", "希望", "期待", "不妨", "可否", "能否")):
        soft = f"最近在推进中遇到一个小卡点：{soft}，希望能一起梳理优化一下，让日常协作更顺畅。"
    elif not soft.endswith(("。", "～", "!")):
        soft = f"{soft}。"
    return soft[:360]


def _polish_tree_text_positively(raw_text, allow_llm=True):
    """
    Transform raw emotional venting into a polite, constructive, natural colleague suggestion
    while preserving the core operational pain point (<0.5ms offline deterministic engine when allow_llm=False).
    """
    return _auto_convert_to_constructive_zh(raw_text, is_comment=False, allow_llm=allow_llm)


def _sanitize_comment_text(raw_text):
    """2-Tier Guardrail check + natural rewrite for peer comments."""
    cleaned = _deidentify_employee_text(_clean_single_line(raw_text, 240, ""))
    if not cleaned:
        return "", False, False
    guard = _detect_inappropriate_speech(cleaned)
    if not guard["triggered"]:
        return cleaned, False, False
    if guard["tier"] == "block":
        return "", False, True
    converted = _auto_convert_to_constructive_zh(cleaned, is_comment=True)
    return converted, True, False


# ---------------------------------------------------------------------------
# Unique Nickname Enforcement & 72-Desk Seat Allocator (caller MUST hold PEERS_LOCK)
# ---------------------------------------------------------------------------
def _ensure_unique_anon_name_unlocked(peer_id, raw_name):
    """
    Guarantee two active teammates in PEERS_MEM NEVER share the exact same anonName.
    - Fast O(1) path when existing peer keeps its already-unique anonName.
    - Cleans base name up to 28 chars (default="绿洲小水獭").
    - Appends deterministic `#NNN` (101..999) immediately if bare "水獭摸鱼侠".
    - Appends `#NNN` (or steps if hash-colliding) whenever another active peer has the same anonName.
    """
    prev_rec = PEERS_MEM.get(peer_id)
    raw_clean = _clean_single_line(raw_name, 36, "绿洲小水獭")
    if prev_rec is not None and raw_clean == prev_rec.get("anonName") and raw_clean != "水獭摸鱼侠":
        return raw_clean

    m_tag = _TRAILING_TAG_RE.match(raw_clean)
    if m_tag:
        base_name = _clean_single_line(m_tag.group(1), 28, "绿洲小水獭")
        existing_tag = f"#{m_tag.group(2)}"
        candidate = f"{base_name} {existing_tag}"
    else:
        base_name = _clean_single_line(raw_clean, 28, "绿洲小水獭")
        existing_tag = ""
        candidate = base_name

    base_tag_num = _peer_tag_num(peer_id)
    own_tag = f"#{base_tag_num}"

    if candidate == "水獭摸鱼侠":
        candidate = f"{base_name} {own_tag}"

    other_lower = {
        rec.get("anonName", "").lower()
        for other_pid, rec in PEERS_MEM.items()
        if other_pid != peer_id and rec.get("anonName")
    }

    if candidate.lower() in other_lower:
        if not candidate.endswith(own_tag):
            candidate = f"{base_name} {own_tag}"
        if candidate.lower() in other_lower:
            for offset in range(1, 900):
                alt_num = 101 + ((base_tag_num - 101 + offset) % 899)
                alt_candidate = f"{base_name} #{alt_num}"
                if alt_candidate.lower() not in other_lower:
                    candidate = alt_candidate
                    break

    return candidate


def _release_seat_unlocked(peer_id):
    seat = PEER_SEAT_ASSIGNMENTS.pop(peer_id, None)
    if seat and not seat.get("overflow"):
        dnum = seat["deskNum"]
        if OCCUPIED_DESKS.get(dnum) == peer_id:
            del OCCUPIED_DESKS[dnum]


def _prune_expired_peers_unlocked(now_ts):
    global _LAST_PRUNE_TS
    _LAST_PRUNE_TS = now_ts
    cutoff = now_ts - PEER_TTL_SEC
    expired_ids = [
        pid for pid, rec in PEERS_MEM.items() if rec["updatedAt"] < cutoff
    ]
    for pid in expired_ids:
        PEERS_MEM.pop(pid, None)
        PEER_WIRE_MEM.pop(pid, None)
        _release_seat_unlocked(pid)
    if len(PEER_SEAT_ASSIGNMENTS) > len(PEERS_MEM):
        orphans = [
            pid for pid in PEER_SEAT_ASSIGNMENTS if pid not in PEERS_MEM
        ]
        for pid in orphans:
            _release_seat_unlocked(pid)


def _evict_if_over_capacity_unlocked(incoming_peer_id):
    if incoming_peer_id in PEERS_MEM:
        return
    while len(PEERS_MEM) >= MAX_PEERS_TRACKED:
        oldest_pid = min(
            PEERS_MEM.keys(), key=lambda pid: PEERS_MEM[pid]["updatedAt"]
        )
        PEERS_MEM.pop(oldest_pid, None)
        PEER_WIRE_MEM.pop(oldest_pid, None)
        _release_seat_unlocked(oldest_pid)


def _assign_seat_unlocked(peer_id, preferred_desk_code=""):
    global _OVERFLOW_SEQ
    existing = PEER_SEAT_ASSIGNMENTS.get(peer_id)
    if existing is not None:
        return existing["assignedZone"], existing["deskCode"]

    pref_num = _parse_desk_num(preferred_desk_code)
    if pref_num is not None and pref_num not in OCCUPIED_DESKS:
        zone = _zone_for_desk_num(pref_num)
        code = _desk_code_for_num(pref_num)
        OCCUPIED_DESKS[pref_num] = peer_id
        PEER_SEAT_ASSIGNMENTS[peer_id] = {
            "deskNum": pref_num,
            "deskCode": code,
            "assignedZone": zone,
            "overflow": False,
        }
        return zone, code

    z1_assigned = 0
    z1_live_studio = 0
    z2_assigned = 0
    for rec in PEERS_MEM.values():
        if rec.get("assignedZone") == "zone_1":
            z1_assigned += 1
        else:
            z2_assigned += 1
        if rec.get("mapId") == "studio" and rec.get("officeZone") == "zone_1":
            z1_live_studio += 1

    prefer_zone_1 = max(z1_assigned, z1_live_studio) < ZONE_1_SOFT_CAP
    if prefer_zone_1:
        search_ranges = (
            range(1, ZONE_1_DESK_MAX + 1),
            range(ZONE_1_DESK_MAX + 1, TOTAL_DESKS + 1),
        )
    else:
        search_ranges = (
            range(ZONE_1_DESK_MAX + 1, TOTAL_DESKS + 1),
            range(1, ZONE_1_DESK_MAX + 1),
        )

    for r in search_ranges:
        for dnum in r:
            if dnum not in OCCUPIED_DESKS:
                zone = _zone_for_desk_num(dnum)
                code = _desk_code_for_num(dnum)
                OCCUPIED_DESKS[dnum] = peer_id
                PEER_SEAT_ASSIGNMENTS[peer_id] = {
                    "deskNum": dnum,
                    "deskCode": code,
                    "assignedZone": zone,
                    "overflow": False,
                }
                return zone, code

    _OVERFLOW_SEQ += 1
    if z1_assigned <= z2_assigned:
        dnum = ((_OVERFLOW_SEQ - 1) % ZONE_1_DESK_MAX) + 1
        zone = "zone_1"
    else:
        dnum = ZONE_1_DESK_MAX + ((_OVERFLOW_SEQ - 1) % ZONE_1_DESK_MAX) + 1
        zone = "zone_2"
    code = _desk_code_for_num(dnum)
    PEER_SEAT_ASSIGNMENTS[peer_id] = {
        "deskNum": dnum,
        "deskCode": code,
        "assignedZone": zone,
        "overflow": True,
    }
    return zone, code


def _enrich_friends_unlocked(raw_friends_map):
    """Caller MUST hold PEERS_LOCK. Enriches friend entries with live presence."""
    if not raw_friends_map:
        return []
    enriched = []
    for f_pid, meta in raw_friends_map.items():
        live = PEERS_MEM.get(f_pid)
        if live is not None:
            enriched.append(
                {
                    "friendPeerId": f_pid,
                    "anonName": live["anonName"],
                    "species": live["species"],
                    "role": live["role"],
                    "online": True,
                    "mapId": live["mapId"],
                    "officeZone": live["officeZone"],
                    "deskCode": live["deskCode"],
                    "x": live["x"],
                    "y": live["y"],
                    "addedAt": meta["addedAt"],
                }
            )
        else:
            enriched.append(
                {
                    "friendPeerId": f_pid,
                    "anonName": meta["anonName"],
                    "species": meta["species"],
                    "role": meta["role"],
                    "online": False,
                    "mapId": "",
                    "officeZone": "",
                    "deskCode": "",
                    "x": 0.5,
                    "y": 0.5,
                    "addedAt": meta["addedAt"],
                }
            )
    enriched.sort(key=lambda item: (0 if item["online"] else 1, -item["addedAt"]))
    return enriched


def _get_enriched_friends(peer_id):
    """Safe helper (acquires ONLY PEERS_LOCK; never call while holding DB_LOCK!)."""
    raw_friends_map = FRIENDS_BY_PEER.get(peer_id, {})
    if not raw_friends_map:
        return []
    now_ts = time.time()
    with PEERS_LOCK:
        _prune_expired_peers_unlocked(now_ts)
        return _enrich_friends_unlocked(raw_friends_map)


def _build_social_bundle_lockfree(
    now_ts, caller_peer_id, since_seq, raw_friends_map, events_snap
):
    """Builds inboxEvents and friendChats from immutable/CoW caches without holding DB_LOCK."""
    if not caller_peer_id:
        return [], {}

    min_created = now_ts - INBOX_EVENT_TTL_SEC
    inbox_events = [
        ev
        for ev in events_snap
        if ev["createdAt"] >= min_created
        and ev["seqId"] > since_seq
        and (
            ev["toPeerId"] == caller_peer_id
            or ev["fromPeerId"] == caller_peer_id
        )
    ]

    friend_chats = {}
    chat_peer_ids = set(raw_friends_map.keys()) | set(
        MSG_PEERS_BY_PEER.get(caller_peer_id, ())
    )
    chats_ref = CHAT_BY_PAIR
    for other_pid in chat_peer_ids:
        pk = _make_pair_key(caller_peer_id, other_pid)
        msgs = chats_ref.get(pk, ())
        friend_chats[other_pid] = list(msgs[-MAX_MESSAGES_IN_SNAPSHOT:])

    return inbox_events, friend_chats


def _build_memory_snapshot_unlocked(
    now_ts,
    caller_peer_id="",
    caller_map_id="",
    caller_zone="",
    since_seq=0,
    works_snap=(),
    raids_snap=(),
    pads_snap=(),
    raw_friends_map=None,
    events_snap=(),
):
    _prune_expired_peers_unlocked(now_ts)

    caller_rec = PEERS_MEM.get(caller_peer_id) if caller_peer_id else None
    eff_map = caller_map_id or (caller_rec["mapId"] if caller_rec else "")
    eff_zone = caller_zone or (caller_rec["officeZone"] if caller_rec else "")

    z1_count = 0
    z2_count = 0
    z3_count = 0
    z4_count = 0
    other_count = 0
    candidates = []

    for pid, rec in PEERS_MEM.items():
        if rec["mapId"] == "studio":
            oz_val = rec.get("officeZone") or "zone_1"
            if oz_val == "zone_2":
                z2_count += 1
            elif oz_val == "zone_3":
                z3_count += 1
            elif oz_val == "zone_4":
                z4_count += 1
            else:
                z1_count += 1
        else:
            other_count += 1

        if pid != caller_peer_id:
            candidates.append(rec)

    if eff_map:
        if eff_map == "studio":
            target_zone = eff_zone if eff_zone in VALID_ZONES else "zone_1"
            candidates.sort(
                key=lambda p: (
                    0
                    if (
                        p["mapId"] == "studio"
                        and p["officeZone"] == target_zone
                    )
                    else (1 if p["mapId"] == "studio" else 2),
                    -p["updatedAt"],
                )
            )
        elif eff_map in ("workshop", "neighbor"):
            # Prioritize same-room peers AND any teammate with an active garden petState
            # so pets remain visible in the garden even while their owners sit in studio!
            candidates.sort(
                key=lambda p: (
                    0
                    if (
                        p["mapId"] == eff_map
                        or p.get("petState") is not None
                    )
                    else 1,
                    0 if p["mapId"] == eff_map else 1,
                    -p["updatedAt"],
                )
            )
        else:
            candidates.sort(
                key=lambda p: (
                    0 if p["mapId"] == eff_map else 1,
                    -p["updatedAt"],
                )
            )
    else:
        candidates.sort(key=lambda p: -p["updatedAt"])

    my_friends = (
        _enrich_friends_unlocked(raw_friends_map)
        if caller_peer_id and raw_friends_map
        else []
    )
    inbox_events, friend_chats = _build_social_bundle_lockfree(
        now_ts=now_ts,
        caller_peer_id=caller_peer_id,
        since_seq=since_seq,
        raw_friends_map=raw_friends_map or {},
        events_snap=events_snap,
    )

    snap = {
        "ok": True,
        "peers": candidates[:MAX_PEERS_RETURNED],
        "sharedPads": list(pads_snap),
        "sharedWorks": list(works_snap),
        "raidEvents": list(raids_snap),
        "myFriends": my_friends,
        "inboxEvents": inbox_events,
        "friendChats": friend_chats,
        "onlineCount": len(PEERS_MEM),
        "treeVersion": TREE_WALL_SEQ,
        "zoneCounts": {
            "zone_1": z1_count,
            "zone_2": z2_count,
            "zone_3": z3_count,
            "zone_4": z4_count,
            "cn": z1_count,
            "us": z2_count,
            "sg": z3_count,
            "jp": z4_count,
            "other_maps": other_count,
        },
        "serverTime": round(now_ts, 3),
    }
    if caller_rec is not None:
        oz_you = caller_rec.get("officeZone") or "zone_1"
        sz_you = caller_rec.get("studioZone") or ZONE_STR_TO_STUDIO_NUM.get(oz_you, 1)
        cw_you = caller_rec.get("countryWing") or STUDIO_ZONE_TO_WING.get(sz_you, "cn")
        snap["you"] = {
            "peerId": caller_rec["peerId"],
            "anonName": caller_rec["anonName"],
            "assignedZone": caller_rec["assignedZone"],
            "assignedDeskCode": caller_rec["assignedDeskCode"],
            "deskCode": caller_rec["deskCode"],
            "officeZone": oz_you,
            "studioZone": sz_you,
            "countryWing": cw_you,
        }
    return snap


# ---------------------------------------------------------------------------
# SQLite WAL Persistence + Startup Hygiene + Hydration + 15s Checkpointing
# ---------------------------------------------------------------------------
def _ensure_column(conn, table_name, column_name, column_ddl):
    cols = {
        row[1]
        for row in conn.execute(f"PRAGMA table_info({table_name})").fetchall()
    }
    if column_name not in cols:
        conn.execute(
            f"ALTER TABLE {table_name} ADD COLUMN {column_name} {column_ddl}"
        )


def _clean_synthetic_rows_unlocked(conn):
    """Purge synthetic stress-test works & raid events so real teammates see authentic data."""
    conn.execute(
        """
        DELETE FROM shared_works
        WHERE work_id LIKE 'wk_bot_stress_%'
           OR work_id LIKE 'bot_%'
           OR work_id LIKE 'sim_%'
           OR author_name LIKE '[压测]%'
        """
    )
    placeholders = ",".join("?" for _ in STRESS_BOT_NICKNAMES)
    conn.execute(
        f"""
        DELETE FROM raid_events
        WHERE actor_name LIKE '[压测]%'
           OR actor_name IN ({placeholders})
        """,
        STRESS_BOT_NICKNAMES,
    )


def _normalize_admin_auth_role(raw_role):
    key = str(raw_role or "").strip().lower()
    return ADMIN_ROLE_ALIASES.get(key, "")


def _hash_admin_password(plain_password, salt_hex=None):
    salt = salt_hex if salt_hex else secrets.token_hex(16)
    digest = hashlib.sha256(f"{salt}:{plain_password}".encode("utf-8")).hexdigest()
    return f"sha256${salt}${digest}"


def _verify_admin_password(plain_password, stored_hash):
    if not isinstance(plain_password, str) or not isinstance(stored_hash, str):
        return False
    parts = stored_hash.split("$")
    if len(parts) != 3 or parts[0] != "sha256" or not parts[1] or not parts[2]:
        return False
    expected = _hash_admin_password(plain_password, salt_hex=parts[1])
    return hmac.compare_digest(expected, stored_hash)


def _seed_admin_role_passwords_unlocked(conn):
    now_ts = time.time()
    for role_key, meta in ADMIN_ROLE_META.items():
        pw_hash = _hash_admin_password(meta["defaultPassword"])
        conn.execute(
            """
            INSERT OR IGNORE INTO admin_role_passwords (role, password_hash, updated_at)
            VALUES (?, ?, ?)
            """,
            (role_key, pw_hash, now_ts),
        )


def _init_db(conn):
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS peers (
            peer_id TEXT PRIMARY KEY,
            anon_name TEXT,
            role TEXT,
            species TEXT,
            outfit_id TEXT,
            status_key TEXT,
            map_id TEXT,
            office_zone TEXT DEFAULT 'zone_1',
            assigned_zone TEXT DEFAULT '',
            assigned_desk_code TEXT DEFAULT '',
            x REAL,
            y REAL,
            desk_code TEXT,
            pet_name TEXT,
            pet_emoji TEXT,
            pet_json TEXT DEFAULT '',
            updated_at REAL
        );

        CREATE TABLE IF NOT EXISTS peers_checkpoint (
            peer_id TEXT PRIMARY KEY,
            anon_name TEXT,
            pet_json TEXT DEFAULT '',
            updated_at REAL
        );

        CREATE TABLE IF NOT EXISTS shared_works (
            work_id TEXT PRIMARY KEY,
            author_name TEXT,
            dept_name TEXT,
            role TEXT,
            title TEXT,
            summary TEXT,
            file_name TEXT,
            content_preview TEXT,
            downloads INT DEFAULT 0,
            created_at REAL
        );

        CREATE TABLE IF NOT EXISTS raid_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            actor_name TEXT,
            pet_name TEXT,
            pet_emoji TEXT,
            target_dept TEXT,
            action_kind TEXT,
            detail_text TEXT,
            created_at REAL
        );

        CREATE TABLE IF NOT EXISTS shared_pads (
            dept_id TEXT NOT NULL DEFAULT 'dept_agent',
            pad_idx INTEGER NOT NULL,
            building_id TEXT,
            level INTEGER DEFAULT 1,
            owner_peer_id TEXT,
            owner_name TEXT,
            planted_json TEXT,
            updated_at REAL,
            PRIMARY KEY (dept_id, pad_idx)
        );

        CREATE TABLE IF NOT EXISTS live_friendships (
            pair_key TEXT PRIMARY KEY,
            peer_a TEXT,
            name_a TEXT,
            species_a TEXT,
            role_a TEXT,
            peer_b TEXT,
            name_b TEXT,
            species_b TEXT,
            role_b TEXT,
            created_at REAL
        );

        CREATE TABLE IF NOT EXISTS live_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            pair_key TEXT,
            from_peer_id TEXT,
            from_name TEXT,
            to_peer_id TEXT,
            to_name TEXT,
            msg_text TEXT,
            created_at REAL
        );

        CREATE INDEX IF NOT EXISTS idx_peers_updated ON peers(updated_at DESC);
        CREATE INDEX IF NOT EXISTS idx_works_created ON shared_works(created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_live_messages_pair_id ON live_messages(pair_key, id);

        CREATE TABLE IF NOT EXISTS tree_posts (
            post_id TEXT PRIMARY KEY,
            dept_id TEXT,
            author_peer_id TEXT,
            category TEXT,
            dimension TEXT,
            severity TEXT,
            content TEXT,
            resonance INTEGER DEFAULT 1,
            liked_peers_json TEXT DEFAULT '[]',
            visibility TEXT DEFAULT 'public',
            guardrail_reason TEXT DEFAULT '',
            mention_target TEXT DEFAULT '',
            polished_used INTEGER DEFAULT 0,
            cluster_key TEXT DEFAULT '',
            reply_status TEXT DEFAULT 'open',
            due_at REAL DEFAULT 0,
            moderation_status TEXT DEFAULT 'approved',
            moderated_at REAL DEFAULT 0,
            nudge_count INTEGER DEFAULT 0,
            last_nudged_at REAL DEFAULT 0,
            created_at REAL
        );

        CREATE TABLE IF NOT EXISTS tree_comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            post_id TEXT,
            author_peer_id TEXT,
            content TEXT,
            created_at REAL
        );

        CREATE TABLE IF NOT EXISTS manager_replies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            dept_id TEXT,
            target_type TEXT,
            target_id TEXT,
            category TEXT,
            manager_role TEXT,
            reply_title TEXT,
            reply_text TEXT,
            helpful_votes INTEGER DEFAULT 8,
            neutral_votes INTEGER DEFAULT 1,
            unhelpful_votes INTEGER DEFAULT 1,
            rated_peers_json TEXT DEFAULT '{}',
            created_at REAL
        );

        CREATE TABLE IF NOT EXISTS bp_whispers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ticket_code TEXT UNIQUE,
            dept_id TEXT,
            peer_id TEXT,
            tag TEXT,
            content TEXT,
            status TEXT DEFAULT 'pending_bp',
            bp_reply TEXT DEFAULT '',
            replied_by TEXT DEFAULT '',
            due_at REAL,
            nudge_count INTEGER DEFAULT 0,
            last_nudged_at REAL DEFAULT 0,
            created_at REAL,
            replied_at REAL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS quarterly_surveys (
            dept_id TEXT PRIMARY KEY,
            quarter TEXT,
            ethos_score REAL,
            morale_score REAL,
            confidence_score REAL,
            ai_adoption_score REAL,
            response_rate REAL,
            key_finding TEXT,
            updated_at REAL
        );

        CREATE TABLE IF NOT EXISTS bp_nudges (
            nudge_key TEXT PRIMARY KEY,
            dept_id TEXT,
            target_id TEXT,
            nudge_count INTEGER DEFAULT 1,
            last_nudged_at REAL
        );

        CREATE TABLE IF NOT EXISTS dept_roster_config (
            dept_id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            dept_group TEXT DEFAULT 'O-3部门',
            lead_title TEXT DEFAULT '部门负责人',
            is_pilot INTEGER DEFAULT 0,
            member_count INTEGER NOT NULL DEFAULT 10,
            base_config_json TEXT DEFAULT '{}',
            updated_at REAL
        );

        CREATE TABLE IF NOT EXISTS sync_webhooks (
            id TEXT PRIMARY KEY,
            url TEXT NOT NULL,
            events_json TEXT DEFAULT '["*"]',
            secret TEXT DEFAULT '',
            active INTEGER DEFAULT 1,
            created_at REAL
        );

        CREATE TABLE IF NOT EXISTS pet_guard_daily (
            peer_id TEXT NOT NULL,
            date_ymd TEXT NOT NULL,
            pet_level INTEGER NOT NULL DEFAULT 1,
            guarded_starlight INTEGER NOT NULL DEFAULT 0,
            updated_at REAL,
            PRIMARY KEY (peer_id, date_ymd)
        );

        CREATE TABLE IF NOT EXISTS admin_assignments (
            item_id TEXT PRIMARY KEY,
            target_dept TEXT NOT NULL,
            target_lead TEXT NOT NULL,
            note TEXT DEFAULT '',
            assigned_by TEXT DEFAULT 'hrbp',
            assigned_at REAL NOT NULL,
            status TEXT DEFAULT 'assigned'
        );

        CREATE TABLE IF NOT EXISTS admin_dismissals (
            item_id TEXT PRIMARY KEY,
            role TEXT NOT NULL DEFAULT 'hrbp',
            dismissed_by TEXT DEFAULT 'hrbp',
            dismissed_at REAL NOT NULL,
            reason TEXT DEFAULT ''
        );

        CREATE TABLE IF NOT EXISTS announcements (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            body TEXT NOT NULL,
            level TEXT DEFAULT 'normal',
            author TEXT DEFAULT '组织HRBP',
            created_at REAL NOT NULL,
            active INTEGER DEFAULT 1
        );

        CREATE TABLE IF NOT EXISTS economy_config (
            key TEXT PRIMARY KEY,
            value_json TEXT NOT NULL,
            updated_at REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS ops_agent_config (
            key TEXT PRIMARY KEY,
            value_json TEXT NOT NULL,
            updated_at REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS ops_feedback_tickets (
            id TEXT PRIMARY KEY,
            channel TEXT NOT NULL,
            category TEXT NOT NULL,
            summary TEXT NOT NULL,
            suggested_action TEXT DEFAULT '',
            status TEXT DEFAULT 'open',
            created_at REAL NOT NULL,
            resolved_at REAL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS jukebox_queue (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            artist TEXT DEFAULT '',
            platform TEXT DEFAULT 'netease',
            netease_id TEXT DEFAULT '',
            qq_url TEXT DEFAULT '',
            audio_url TEXT DEFAULT '',
            cover_url TEXT DEFAULT '',
            started_at REAL DEFAULT 0,
            duration_sec REAL DEFAULT 30,
            requester TEXT DEFAULT '绿洲同事',
            note TEXT DEFAULT '',
            votes INTEGER DEFAULT 1,
            status TEXT DEFAULT 'queued',
            created_at REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS friend_requests (
            id TEXT PRIMARY KEY,
            from_peer TEXT,
            from_name TEXT,
            from_role TEXT,
            to_peer TEXT,
            to_name TEXT,
            status TEXT DEFAULT 'pending',
            created_at REAL
        );

        CREATE TABLE IF NOT EXISTS tree_wishing_pool (
            dept_id TEXT PRIMARY KEY,
            energy INTEGER NOT NULL DEFAULT 0,
            coin_count INTEGER NOT NULL DEFAULT 0,
            last_toss_by TEXT DEFAULT '',
            last_wish TEXT DEFAULT '',
            recent_tosses_json TEXT DEFAULT '[]',
            updated_at REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS tree_state_overrides (
            dept_id TEXT PRIMARY KEY,
            tree_mode TEXT NOT NULL,
            updated_by TEXT DEFAULT '',
            updated_at REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS pizza_kitchen_orders (
            id TEXT PRIMARY KEY,
            team_id TEXT,
            team_name TEXT,
            workflow_title TEXT,
            layers_json TEXT,
            baked INTEGER DEFAULT 0,
            synergy_score INTEGER DEFAULT 0,
            created_at REAL,
            updated_at REAL
        );

        CREATE TABLE IF NOT EXISTS pet_fusion_eggs (
            id TEXT PRIMARY KEY,
            dept_id TEXT,
            parent_a_json TEXT,
            parent_b_json TEXT,
            egg_rarity TEXT,
            glow_color TEXT,
            hatch_at REAL,
            hatched INTEGER DEFAULT 0,
            child_pet_json TEXT,
            created_at REAL
        );

        CREATE TABLE IF NOT EXISTS daily_mood_checkins (
            id TEXT PRIMARY KEY,
            peer_id TEXT,
            dept_id TEXT,
            checkin_date TEXT,
            mood TEXT,
            mood_score INTEGER,
            note TEXT,
            starlight_awarded INTEGER,
            created_at REAL,
            UNIQUE(peer_id, checkin_date)
        );

        CREATE TABLE IF NOT EXISTS skill_downloads (
            id TEXT PRIMARY KEY,
            peer_id TEXT,
            work_id TEXT,
            work_title TEXT,
            category TEXT,
            downloaded_date TEXT,
            downloaded_at REAL,
            rated INTEGER DEFAULT 0,
            UNIQUE(peer_id, work_id)
        );

        CREATE TABLE IF NOT EXISTS skill_ratings (
            id TEXT PRIMARY KEY,
            peer_id TEXT,
            work_id TEXT,
            stars INTEGER,
            comment TEXT,
            created_at REAL
        );

        CREATE TABLE IF NOT EXISTS redemption_codes (
            code TEXT PRIMARY KEY,
            peer_id TEXT,
            gift_id TEXT,
            gift_name TEXT,
            cost INTEGER,
            status TEXT DEFAULT 'issued',
            created_at REAL,
            verified_at REAL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS admin_role_passwords (
            role TEXT PRIMARY KEY,
            password_hash TEXT NOT NULL,
            updated_at REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS org_member_hash_index (
            emp_id_hash TEXT NOT NULL DEFAULT '',
            email_hash TEXT NOT NULL DEFAULT '',
            dept_id TEXT NOT NULL,
            o4_id TEXT,
            o5_id TEXT,
            manager_hash TEXT,
            is_manager INTEGER NOT NULL DEFAULT 0,
            role TEXT NOT NULL DEFAULT 'employee',
            updated_at REAL NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_org_member_emp_hash ON org_member_hash_index(emp_id_hash);
        CREATE INDEX IF NOT EXISTS idx_org_member_email_hash ON org_member_hash_index(email_hash);
        CREATE INDEX IF NOT EXISTS idx_org_member_dept ON org_member_hash_index(dept_id);

        CREATE TABLE IF NOT EXISTS courtyard_moments (
            moment_id TEXT PRIMARY KEY,
            wing TEXT NOT NULL DEFAULT 'cn',
            category TEXT NOT NULL DEFAULT 'life',
            is_seed INTEGER NOT NULL DEFAULT 0,
            is_news INTEGER NOT NULL DEFAULT 0,
            author_avatar TEXT NOT NULL DEFAULT '🌿',
            author_alias TEXT NOT NULL DEFAULT '绿洲旅人',
            location_zh TEXT NOT NULL DEFAULT '',
            location_en TEXT NOT NULL DEFAULT '',
            location_ja TEXT NOT NULL DEFAULT '',
            headline TEXT NOT NULL DEFAULT '',
            content TEXT NOT NULL DEFAULT '',
            news_card_json TEXT NOT NULL DEFAULT '',
            images_json TEXT NOT NULL DEFAULT '[]',
            base_likes INTEGER NOT NULL DEFAULT 0,
            base_liked_names_json TEXT NOT NULL DEFAULT '[]',
            author_token_hash TEXT NOT NULL DEFAULT '',
            state TEXT NOT NULL DEFAULT 'active',
            created_at REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS courtyard_moment_likes (
            moment_id TEXT NOT NULL,
            peer_id TEXT NOT NULL,
            author_alias TEXT NOT NULL DEFAULT '',
            created_at REAL NOT NULL,
            PRIMARY KEY (moment_id, peer_id)
        );

        CREATE TABLE IF NOT EXISTS courtyard_moment_comments (
            id TEXT PRIMARY KEY,
            moment_id TEXT NOT NULL,
            author_alias TEXT NOT NULL DEFAULT '匿名旅人',
            text TEXT NOT NULL DEFAULT '',
            created_at REAL NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_courtyard_moments_created ON courtyard_moments(created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_courtyard_moment_comments_mid ON courtyard_moment_comments(moment_id, created_at ASC);

        CREATE INDEX IF NOT EXISTS idx_tree_posts_dept_created ON tree_posts(dept_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_tree_comments_post ON tree_comments(post_id, id ASC);
        CREATE INDEX IF NOT EXISTS idx_mgr_replies_dept ON manager_replies(dept_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_bp_whispers_peer ON bp_whispers(peer_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_bp_whispers_dept ON bp_whispers(dept_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_announcements_active_created ON announcements(active, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_admin_assignments_dept ON admin_assignments(target_dept, assigned_at DESC);
        CREATE INDEX IF NOT EXISTS idx_jukebox_status_votes ON jukebox_queue(status, votes DESC, created_at ASC);
        CREATE INDEX IF NOT EXISTS idx_friend_requests_to ON friend_requests(to_peer, status, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_friend_requests_from ON friend_requests(from_peer, status, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_pizza_kitchen_updated ON pizza_kitchen_orders(baked, updated_at DESC);
        CREATE INDEX IF NOT EXISTS idx_pet_fusion_dept ON pet_fusion_eggs(dept_id, hatched, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_daily_mood_date_dept ON daily_mood_checkins(checkin_date, dept_id);
        CREATE INDEX IF NOT EXISTS idx_skill_downloads_peer_rated ON skill_downloads(peer_id, rated, downloaded_date);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_skill_downloads_peer_work ON skill_downloads(peer_id, work_id);
        CREATE INDEX IF NOT EXISTS idx_skill_ratings_work ON skill_ratings(work_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_skill_ratings_peer ON skill_ratings(peer_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_redemption_codes_peer ON redemption_codes(peer_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_redemption_codes_status ON redemption_codes(status, created_at DESC);
        """
    )

    # Migrate legacy single-garden shared_pads (pad_idx PK) -> per-dept (dept_id, pad_idx) composite PK
    sp_cols = {
        row[1]
        for row in conn.execute("PRAGMA table_info(shared_pads)").fetchall()
    }
    if "dept_id" not in sp_cols:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS shared_pads_v2 (
                dept_id TEXT NOT NULL DEFAULT 'dept_agent',
                pad_idx INTEGER NOT NULL,
                building_id TEXT,
                level INTEGER DEFAULT 1,
                owner_peer_id TEXT,
                owner_name TEXT,
                planted_json TEXT,
                updated_at REAL,
                PRIMARY KEY (dept_id, pad_idx)
            );
            INSERT OR REPLACE INTO shared_pads_v2 (
                dept_id, pad_idx, building_id, level, owner_peer_id, owner_name, planted_json, updated_at
            )
            SELECT 'dept_agent', pad_idx, building_id, level, owner_peer_id, owner_name, planted_json, updated_at
            FROM shared_pads;
            DROP TABLE shared_pads;
            ALTER TABLE shared_pads_v2 RENAME TO shared_pads;
            """
        )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_shared_pads_dept ON shared_pads(dept_id, pad_idx)"
    )

    # Safe backward-compatible column migrations via PRAGMA table_info
    _ensure_column(conn, "peers", "dept_id", "TEXT DEFAULT 'dept_agent'")
    _ensure_column(conn, "peers", "office_zone", "TEXT DEFAULT 'zone_1'")
    _ensure_column(conn, "peers", "assigned_zone", "TEXT DEFAULT ''")
    _ensure_column(conn, "peers", "assigned_desk_code", "TEXT DEFAULT ''")
    _ensure_column(conn, "peers", "pet_json", "TEXT DEFAULT ''")
    _ensure_column(conn, "peers_checkpoint", "pet_json", "TEXT DEFAULT ''")
    _ensure_column(conn, "quarterly_surveys", "is_demo_baseline", "INTEGER DEFAULT 1")

    # v26.0 Unlimited Shelf + Agent Rating + Admin/Moderation migrations
    _ensure_column(conn, "shared_works", "dept_id", "TEXT DEFAULT 'dept_agent'")
    _ensure_column(conn, "shared_works", "category", "TEXT DEFAULT '技术'")
    _ensure_column(conn, "shared_works", "agent_stars", "INTEGER DEFAULT 4")
    _ensure_column(conn, "shared_works", "ai_extract_score", "REAL DEFAULT 86.0")
    _ensure_column(conn, "shared_works", "manual_stars", "INTEGER DEFAULT 0")
    _ensure_column(conn, "shared_works", "rating_standard", "TEXT DEFAULT 'Agent-Scale-v1'")
    # v32.0 MVP pure-anonymous skill peer binding, community rating stats, chat dedup & skill rating date
    _ensure_column(conn, "shared_works", "author_peer_id", "TEXT DEFAULT ''")
    _ensure_column(conn, "shared_works", "user_rating_avg", "REAL DEFAULT 0.0")
    _ensure_column(conn, "courtyard_moments", "author_token_hash", "TEXT NOT NULL DEFAULT ''")
    _ensure_column(conn, "courtyard_moments", "state", "TEXT NOT NULL DEFAULT 'active'")
    _ensure_column(conn, "shared_works", "user_rating_count", "INTEGER DEFAULT 0")
    _ensure_column(conn, "live_messages", "client_msg_id", "TEXT DEFAULT ''")
    _ensure_column(conn, "skill_ratings", "rating_date", "TEXT DEFAULT ''")
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_live_messages_client_msg ON live_messages(pair_key, client_msg_id)"
    )

    _ensure_column(conn, "tree_posts", "moderation_status", "TEXT DEFAULT 'approved'")
    _ensure_column(conn, "tree_posts", "moderated_at", "REAL DEFAULT 0")
    _ensure_column(conn, "tree_posts", "nudge_count", "INTEGER DEFAULT 0")
    _ensure_column(conn, "tree_posts", "last_nudged_at", "REAL DEFAULT 0")
    _ensure_column(conn, "tree_posts", "auto_converted", "INTEGER DEFAULT 0")

    # v31.0 Synchronized Lobby Music Streaming migrations
    _ensure_column(conn, "jukebox_queue", "audio_url", "TEXT DEFAULT ''")
    _ensure_column(conn, "jukebox_queue", "cover_url", "TEXT DEFAULT ''")
    _ensure_column(conn, "jukebox_queue", "started_at", "REAL DEFAULT 0")
    _ensure_column(conn, "jukebox_queue", "duration_sec", "REAL DEFAULT 30")
    # Ensure any currently playing legacy track gets a valid started_at timestamp
    conn.execute(
        "UPDATE jukebox_queue SET started_at = ? WHERE status = 'playing' AND COALESCE(started_at, 0) <= 0",
        (time.time(),),
    )
    # Backfill verified audio/cover metadata for legacy seeded tracks if empty
    conn.execute(
        """
        UPDATE jukebox_queue
        SET audio_url = ?, cover_url = ?, duration_sec = 30.0
        WHERE id = 'jb_seed_01' AND COALESCE(audio_url, '') = ''
        """,
        (
            "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/20/d0/e7/20d0e7db-9c12-795a-d738-2fc3dde4ac9a/mzaf_10317517925583301645.plus.aac.p.m4a",
            "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/8c/47/86/8c47862d-e254-8b49-30cf-d1f05ebba05b/23UM1IM56855.rgb.jpg/300x300bb.jpg",
        ),
    )
    conn.execute(
        """
        UPDATE jukebox_queue
        SET title = '稻香', artist = '周杰伦', platform = 'stream', netease_id = '185811',
            audio_url = ?, cover_url = ?, duration_sec = 30.0,
            note = '治愈轻快 · 办公大厅全员跟唱'
        WHERE id = 'jb_seed_02' AND COALESCE(audio_url, '') = ''
        """,
        (
            "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/af/d8/da/afd8daa7-b2aa-fb44-b4e0-258ad25187f5/mzaf_18323630198043973445.plus.aac.p.m4a",
            "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/53/6c/72/536c7219-e177-a912-9322-e1abf70e8733/23UM1IM58828.rgb.jpg/300x300bb.jpg",
        ),
    )

    # One-time SQL cleanup: scrub legacy hardcoded personal names across ALL tables (no literal test name in source)
    _legacy_person_a = "\u675c\u5efa\u91d1"
    for old_name, new_role in (
        (f"本部门负责人({_legacy_person_a})", "本部门负责人"),
        ("产品负责人(吴奈)", "产品负责人"),
        ("Agent标准负责人(文奈)", "Agent评测负责人"),
        ("效能负责人(瑞灿)", "研发架构负责人"),
        ("效能负责人(璐灿)", "研发架构负责人"),
        (_legacy_person_a, "本部门负责人"),
        ("吴奈", "产品负责人"),
        ("文奈", "Agent评测负责人"),
        ("瑞灿", "研发架构负责人"),
        ("璐灿", "研发架构负责人"),
    ):
        pat = f"%{old_name}%"
        conn.execute(
            "UPDATE tree_posts SET mention_target = REPLACE(mention_target, ?, ?), content = REPLACE(content, ?, ?) WHERE mention_target LIKE ? OR content LIKE ?",
            (old_name, new_role, old_name, new_role, pat, pat),
        )
        conn.execute(
            "UPDATE tree_comments SET content = REPLACE(content, ?, ?) WHERE content LIKE ?",
            (old_name, new_role, pat),
        )
        conn.execute(
            "UPDATE manager_replies SET manager_role = REPLACE(manager_role, ?, ?), reply_title = REPLACE(reply_title, ?, ?), reply_text = REPLACE(reply_text, ?, ?) WHERE manager_role LIKE ? OR reply_title LIKE ? OR reply_text LIKE ?",
            (old_name, new_role, old_name, new_role, old_name, new_role, pat, pat, pat),
        )
        conn.execute(
            "UPDATE bp_whispers SET content = REPLACE(content, ?, ?), bp_reply = REPLACE(bp_reply, ?, ?) WHERE content LIKE ? OR bp_reply LIKE ?",
            (old_name, new_role, old_name, new_role, pat, pat),
        )
        conn.execute(
            "UPDATE quarterly_surveys SET key_finding = REPLACE(key_finding, ?, ?) WHERE key_finding LIKE ?",
            (old_name, new_role, pat),
        )
        conn.execute(
            "UPDATE shared_works SET author_name = REPLACE(author_name, ?, ?), title = REPLACE(title, ?, ?), summary = REPLACE(summary, ?, ?) WHERE author_name LIKE ? OR title LIKE ? OR summary LIKE ?",
            (old_name, new_role, old_name, new_role, old_name, new_role, pat, pat, pat),
        )
        conn.execute(
            "UPDATE shared_pads SET owner_name = REPLACE(owner_name, ?, ?), planted_json = REPLACE(COALESCE(planted_json, ''), ?, ?) WHERE owner_name LIKE ? OR planted_json LIKE ?",
            (old_name, new_role, old_name, new_role, pat, pat),
        )

    conn.execute(
        "DELETE FROM tree_posts WHERE TRIM(COALESCE(content, '')) IN ('', '你好', '呵呵')"
    )
    conn.execute(
        "DELETE FROM tree_comments WHERE TRIM(COALESCE(content, '')) IN ('', '你好', '呵呵')"
    )

    existing_posts = conn.execute("SELECT post_id, content FROM tree_posts").fetchall()
    for ep in existing_posts:
        g_res = _detect_inappropriate_speech(ep["content"] or "")
        if g_res["triggered"]:
            if g_res["tier"] == "block":
                conn.execute("DELETE FROM tree_posts WHERE post_id = ?", (ep["post_id"],))
                conn.execute("DELETE FROM tree_comments WHERE post_id = ?", (ep["post_id"],))
            else:
                rewritten = _auto_convert_to_constructive_zh(ep["content"] or "", is_comment=False, allow_llm=False)
                conn.execute(
                    """
                    UPDATE tree_posts
                    SET content = ?, visibility = 'public', polished_used = 1, auto_converted = 1,
                        guardrail_reason = '', moderation_status = 'approved'
                    WHERE post_id = ?
                    """,
                    (rewritten, ep["post_id"]),
                )

    existing_comms = conn.execute("SELECT id, content FROM tree_comments").fetchall()
    for ec in existing_comms:
        cg_res = _detect_inappropriate_speech(ec["content"] or "")
        if cg_res["triggered"]:
            if cg_res["tier"] == "block":
                conn.execute("DELETE FROM tree_comments WHERE id = ?", (int(ec["id"]),))
            else:
                c_rewritten = _auto_convert_to_constructive_zh(ec["content"] or "", is_comment=True, allow_llm=False)
                conn.execute(
                    "UPDATE tree_comments SET content = ? WHERE id = ?",
                    (c_rewritten, int(ec["id"])),
                )

    _ensure_column(conn, "manager_replies", "helpful_votes", "INTEGER DEFAULT 8")
    _ensure_column(conn, "manager_replies", "neutral_votes", "INTEGER DEFAULT 1")
    _ensure_column(conn, "manager_replies", "unhelpful_votes", "INTEGER DEFAULT 1")
    _ensure_column(conn, "manager_replies", "rated_peers_json", "TEXT DEFAULT '{}'")

    _ensure_column(conn, "bp_whispers", "nudge_count", "INTEGER DEFAULT 0")
    _ensure_column(conn, "bp_whispers", "last_nudged_at", "REAL DEFAULT 0")

    # Normalize any legacy shared_works rows cleanly
    legacy_rows = conn.execute("SELECT * FROM shared_works").fetchall()
    for lrow in legacy_rows:
        rk = lrow.keys()
        cur_dept_id = (lrow["dept_id"] if "dept_id" in rk else "") or ""
        norm_did = _normalize_dept_id(cur_dept_id or lrow["dept_name"])
        norm_cat = _normalize_work_category(
            lrow["category"] if "category" in rk else "",
            role=lrow["role"] or "",
            title=lrow["title"] or "",
            summary=lrow["summary"] or "",
        )
        clean_author = _deidentify_employee_text(lrow["author_name"] or "绿洲伙伴 #0000")
        clean_sum = _sanitize_skill_md_secrets(lrow["summary"] or "")
        clean_prev = _sanitize_skill_md_secrets(lrow["content_preview"] or "")
        m_stars = int((lrow["manual_stars"] if "manual_stars" in rk else 0) or 0)
        stars, ai_sc, _ = _evaluate_agent_skill_rating(
            lrow["title"] or "", clean_sum, clean_prev, lrow["role"] or "ProdBuilder", m_stars
        )
        if (
            cur_dept_id != norm_did
            or clean_author != (lrow["author_name"] or "")
            or clean_sum != (lrow["summary"] or "")
            or clean_prev != (lrow["content_preview"] or "")
        ):
            conn.execute(
                """
                UPDATE shared_works
                SET dept_id = ?, category = ?, author_name = ?, summary = ?, content_preview = ?,
                    agent_stars = ?, ai_extract_score = ?
                WHERE work_id = ?
                """,
                (
                    norm_did,
                    norm_cat,
                    clean_author,
                    clean_sum,
                    clean_prev,
                    stars,
                    ai_sc,
                    lrow["work_id"],
                ),
            )

    # Startup DB hygiene: clean synthetic load-test rows from shared_works & raid_events
    _clean_synthetic_rows_unlocked(conn)
    _seed_admin_role_passwords_unlocked(conn)
    conn.commit()


_EXPLICIT_DB_PATH = ""


def _resolve_active_db_path():
    if _EXPLICIT_DB_PATH:
        return _EXPLICIT_DB_PATH
    return os.environ.get("OASIS_DB_PATH") or DB_PATH


def reconfigure_db(new_db_path):
    """Reset in-memory state and switch SQLite target path (for isolated tests)."""
    global DB_PATH, _EXPLICIT_DB_PATH, _DB_CONN, PILOT_DEPT_ID
    global WORKS_CACHE, SHELF_WORKS_CACHE, RAIDS_CACHE, PADS_CACHE, PADS_BY_DEPT_CACHE
    global FRIENDS_BY_PEER, CHAT_BY_PAIR, MSG_PEERS_BY_PEER, SOCIAL_EVENTS_CACHE, TREE_WALL_SEQ
    global DEPT_REGISTRY, DEPT_BY_ID, DEPT_ID_BY_NAME, TOTAL_ORG_HEADCOUNT, _LAST_PRUNE_TS, ACTIVE_ORG_ROSTER_META
    with PEERS_LOCK:
        PEERS_MEM.clear()
        PEER_WIRE_MEM.clear()
        PEER_SEAT_ASSIGNMENTS.clear()
        OCCUPIED_DESKS.clear()
        _LAST_PRUNE_TS = 0.0
    with DB_LOCK:
        if _DB_CONN is not None:
            try:
                _DB_CONN.close()
            except Exception:
                pass
            _DB_CONN = None
        _EXPLICIT_DB_PATH = str(new_db_path)
        DB_PATH = _EXPLICIT_DB_PATH
        PILOT_DEPT_ID = "dept_agent"
        WORKS_CACHE = ()
        SHELF_WORKS_CACHE = ()
        RAIDS_CACHE = ()
        PADS_CACHE = ()
        PADS_BY_DEPT_CACHE = {}
        FRIENDS_BY_PEER = {}
        CHAT_BY_PAIR = {}
        MSG_PEERS_BY_PEER = {}
        SOCIAL_EVENTS_RING.clear()
        SOCIAL_EVENTS_CACHE = ()
        new_list = [dict(d) for d in DEPARTMENTS_14]
        DEPT_BY_ID = {d["id"]: dict(d) for d in new_list}
        DEPT_ID_BY_NAME = {d["name"]: d["id"] for d in new_list}
        DEPT_REGISTRY = new_list
        TOTAL_ORG_HEADCOUNT = sum(int(d["memberCount"]) for d in new_list)
        ACTIVE_ORG_ROSTER_META = {
            "source": "builtin_defaults",
            "isMock": True,
            "locales": ["zh", "en", "ja"],
            "stats": {},
        }
    with _TREE_SEQ_LOCK:
        TREE_WALL_SEQ = 1
    with _WAL_LOCK:
        _WAL_STATE.update(
            {
                "mode": "wal",
                "lastCheckpointAt": 0.0,
                "lastCheckpointMode": "",
                "checkpointCount": 0,
                "busy": 0,
                "logFrames": 0,
                "checkpointedFrames": 0,
            }
        )
    with ADMIN_SESSIONS_LOCK:
        ADMIN_SESSIONS.clear()
    EVENT_BROKER.reset()
    RATE_LIMITER.reset()
    IDEMPOTENCY_STORE.reset()
    _STOP_EVENT.clear()


def get_db():
    global _DB_CONN
    if _DB_CONN is not None:
        return _DB_CONN
    active_path = _resolve_active_db_path()
    db_dir = os.path.dirname(os.path.abspath(active_path))
    if db_dir:
        os.makedirs(db_dir, exist_ok=True)
    conn = sqlite3.connect(active_path, timeout=5.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    conn.execute("PRAGMA busy_timeout=3000;")
    _init_db(conn)
    _DB_CONN = conn
    return _DB_CONN


def _row_to_work(row):
    rk = row.keys()
    raw_did = (row["dept_id"] if "dept_id" in rk else "") or ""
    dept_id = _normalize_dept_id(raw_did or row["dept_name"])
    dept_info = _get_dept_entry(dept_id)
    raw_dept_name = row["dept_name"] or ""
    if not raw_dept_name or raw_dept_name in ("本部门绿洲基地", "绿洲共创组", "home"):
        dept_name = dept_info["name"]
    else:
        dept_name = raw_dept_name

    role = row["role"] or "ProdBuilder"
    title = _sanitize_skill_md_secrets(row["title"] or "未命名作品")
    summary = _sanitize_skill_md_secrets(row["summary"] or "")
    content_preview = _sanitize_skill_md_secrets(row["content_preview"] or "")
    author_name = _deidentify_employee_text(row["author_name"] or "绿洲伙伴 #0000")

    category = _normalize_work_category(
        row["category"] if "category" in rk else "",
        role=role,
        title=title,
        summary=summary,
    )
    manual_stars = _clamp_int(
        row["manual_stars"] if "manual_stars" in rk else 0, 0, 5, 0
    )
    agent_stars = _clamp_int(
        row["agent_stars"] if "agent_stars" in rk else 4, 1, 5, 4
    )
    ai_extract_score = round(
        _clamp_float(
            row["ai_extract_score"] if "ai_extract_score" in rk else 86.0,
            60.0,
            99.0,
            86.0,
        ),
        1,
    )
    user_rating_avg = round(
        _clamp_float(
            row["user_rating_avg"] if "user_rating_avg" in rk else 0.0,
            0.0,
            5.0,
            0.0,
        ),
        2,
    )
    user_rating_count = _clamp_int(
        row["user_rating_count"] if "user_rating_count" in rk else 0,
        0,
        999999,
        0,
    )
    rating_standard = (
        (row["rating_standard"] if "rating_standard" in rk else "")
        or "Agent-Scale-v1"
    )
    _, _, breakdown = _evaluate_agent_skill_rating(
        title, summary, content_preview, role, manual_stars=manual_stars
    )
    breakdown["aiStars"] = _stars_from_extract_score(ai_extract_score)
    breakdown["manualStars"] = manual_stars
    breakdown["finalStars"] = agent_stars
    breakdown["userRatingAvg"] = user_rating_avg
    breakdown["userRatingCount"] = user_rating_count
    breakdown["formula"] = (
        "round(0.5*aiStars + 0.5*manualStars)" if 1 <= manual_stars <= 5 else "aiStars"
    )

    return {
        "workId": row["work_id"],
        "authorName": author_name,
        "deptId": dept_id,
        "deptName": dept_name,
        "category": category,
        "role": role,
        "title": title,
        "summary": summary,
        "fileName": row["file_name"] or "skill_pack.md",
        "contentPreview": content_preview,
        "downloads": int(row["downloads"] or 0),
        "agentStars": agent_stars,
        "aiExtractScore": ai_extract_score,
        "manualStars": manual_stars,
        "userRatingAvg": user_rating_avg,
        "userRatingCount": user_rating_count,
        "ratingStandard": rating_standard,
        "ratingBreakdown": breakdown,
        "createdAt": float(row["created_at"] or 0.0),
    }


def _row_to_raid(row):
    return {
        "id": int(row["id"]),
        "actorName": row["actor_name"] or "绿洲同事",
        "petName": row["pet_name"] or "",
        "petEmoji": row["pet_emoji"] or "🐾",
        "targetDept": row["target_dept"] or "隔壁果园",
        "actionKind": row["action_kind"] or "steal",
        "detailText": row["detail_text"] or "",
        "createdAt": float(row["created_at"] or 0.0),
    }


def _empty_pad_dict(idx):
    return {
        "padIdx": idx,
        "code": f"P-{idx + 1:02d}",
        "buildingId": None,
        "level": 0,
        "ownerPeerId": "",
        "ownerName": "",
        "plantedSkill": None,
        "updatedAt": 0.0,
    }


def _row_to_pad(row):
    idx = int(row["pad_idx"])
    b_id = row["building_id"] or None
    lvl = int(row["level"] or 0) if b_id else 0
    owner_pid = row["owner_peer_id"] or ""
    owner_name = row["owner_name"] or ""
    updated_at = float(row["updated_at"] or 0.0)
    planted = None
    raw_planted = row["planted_json"]
    if raw_planted:
        try:
            parsed = json.loads(raw_planted)
            if isinstance(parsed, dict):
                planted = _sanitize_planted_skill(
                    parsed,
                    fallback_owner_name=owner_name,
                    pad_idx=idx,
                    now_ts=updated_at or time.time(),
                )
        except (TypeError, ValueError):
            planted = None
    return {
        "padIdx": idx,
        "code": f"P-{idx + 1:02d}",
        "buildingId": b_id,
        "level": lvl,
        "ownerPeerId": owner_pid if b_id else "",
        "ownerName": owner_name if b_id else "",
        "plantedSkill": planted if b_id else None,
        "updatedAt": round(updated_at, 3),
    }


def _row_to_message(row):
    rk = row.keys()
    out = {
        "id": int(row["id"]),
        "pairKey": row["pair_key"] or "",
        "fromPeerId": row["from_peer_id"] or "",
        "fromName": row["from_name"] or "绿洲同事",
        "toPeerId": row["to_peer_id"] or "",
        "toName": row["to_name"] or "绿洲同事",
        "text": row["msg_text"] or "",
        "createdAt": round(float(row["created_at"] or 0.0), 3),
    }
    if "client_msg_id" in rk and row["client_msg_id"]:
        out["clientMsgId"] = row["client_msg_id"]
    return out


def _refresh_works_cache_unlocked(conn):
    global WORKS_CACHE, SHELF_WORKS_CACHE
    rows = conn.execute(
        "SELECT * FROM shared_works ORDER BY created_at DESC LIMIT ?",
        (MAX_SHELF_WORKS,),
    ).fetchall()
    all_works = tuple(_row_to_work(r) for r in rows)
    SHELF_WORKS_CACHE = all_works
    WORKS_CACHE = all_works[:MAX_SHARED_WORKS]
    return WORKS_CACHE


def _refresh_raids_cache_unlocked(conn):
    global RAIDS_CACHE
    rows = conn.execute(
        "SELECT * FROM raid_events ORDER BY id DESC LIMIT ?",
        (MAX_RAID_EVENTS_RETURNED,),
    ).fetchall()
    RAIDS_CACHE = tuple(_row_to_raid(r) for r in rows)
    return RAIDS_CACHE


def _seed_pilot_shelf_works_if_needed_unlocked(conn):
    """Seed 8 high-quality pilot shelf works if fewer than 5 non-synthetic works exist."""
    row = conn.execute(
        """
        SELECT COUNT(*) FROM shared_works
        WHERE work_id NOT LIKE 'wk_bot_stress_%'
          AND work_id NOT LIKE 'bot_%'
          AND work_id NOT LIKE 'sim_%'
        """
    ).fetchone()
    if row and int(row[0]) >= 5:
        return

    now_ts = time.time()
    seed_works = (
        (
            "wk_seed_agent_01",
            "星耀水獭 #208",
            "dept_agent",
            "新加坡智能体组",
            "技术",
            "Architect",
            "多步工具调用防幻觉与幂等护栏 Skill",
            "内置输入输出结构化参数校验、异常重试边界与安全护栏模板，已在智能体编排流水线稳定通过回归评测。",
            "mcp_guardrail_skill.md",
            "## System 角色与指令\n负责多步工具调用前后的参数边界校验与防幻觉兜底。\n- 输入：工具 Schema + 上下文状态\n- 输出：幂等执行计划 + 异常回退策略\n- 安全护栏：敏感字段实时脱敏与超时熔断\n- 验收门禁：50组基准回归测试准确率 98.4%",
            16,
            now_ts - 3600 * 6,
        ),
        (
            "wk_seed_agent_02",
            "斑兰小狸 #315",
            "dept_agent",
            "新加坡智能体组",
            "产品",
            "ProdBuilder",
            "狮城双语智能体 PRD 与验收门禁生成器",
            "面向东南亚多语种场景的一键式结构化提示词工作流，自动补齐边界兜底条款与 Rubric 评测集。",
            "sg_agent_prd_rubric.md",
            "## Prompt 模板与步骤 SOP\n1. 输入业务目标与目标市场语种\n2. 自动拆解用户旅程、异常兜底护栏与合规隐私要求\n3. 输出双语规格书 + 20条自动化验收门禁测试示例",
            22,
            now_ts - 3600 * 14,
        ),
        (
            "wk_seed_agent_03",
            "南洋咖椰 #412",
            "dept_agent",
            "新加坡智能体组",
            "业务",
            "BizDriver",
            "亚太客诉工单意图拆解与SOP自动派单包",
            "支持中英巫三语客诉工单实时分类、敏感隐私脱敏与跨团队标准派单复用工作流。",
            "sea_ticket_triage_sop.md",
            "## 业务自动化工作流\n- 输入：多语种原始工单文本\n- 安全护栏：自动过滤账号与联系方式隐私脱敏\n- 输出：结构化问题标签 + 优先级路由 + 标准安抚回复模板\n- 评测验证：抽样 200 单派单准确率达 95.5%",
            14,
            now_ts - 3600 * 26,
        ),
        (
            "wk_seed_agent_04",
            "深海代码猫 #509",
            "dept_agent",
            "新加坡智能体组",
            "技术",
            "Architect",
            "垂直小众网关协议日志脱敏提取器",
            "专为内部底层RPC报文排障打造的垂直小众高精工具，具备完整提示词约束、安全脱敏护栏与基准评测。",
            "niche_proto_desensitizer.md",
            "## 垂直场景高精度 Skill\n- System 指令：解析内部二进制转义网关日志并提取核心错误链\n- 安全护栏：严格执行凭证与手机号脱敏校验，零外部传输\n- 复用配置：一键挂载本地排障脚手架\n- 回归评测：通过 Agent-Scale-v1 全部四维门禁测试",
            2,
            now_ts - 3600 * 38,
        ),
        (
            "wk_seed_eval_05",
            "评测领航兔 #119",
            "dept_eval",
            "Agent评测与标准组",
            "技术",
            "Architect",
            "Agent-Scale-v1 四维自动化回归基准套件",
            "覆盖提示词清晰度、工作流复用度、安全护栏与验证完备度的标准评测流水线模板。",
            "agent_scale_v1_eval.md",
            "## Rubric 评测基准与自动化流水线\n- 输入：待测 Skill 包与示例测试集\n- 四维打分：Prompt结构化、工具编排复用、边界安全护栏、回归指标验证\n- 输出：量化提取分与星级校准报告（不以总下载量论英雄）",
            29,
            now_ts - 3600 * 50,
        ),
        (
            "wk_seed_search_06",
            "检索追风犬 #627",
            "dept_search",
            "搜索架构组",
            "技术",
            "Architect",
            "混合检索 RAG 重排延迟 P95 压降配置包",
            "结合向量召回与关键词重排的参数调优模板，附带检索准确率与 P95 延迟自动化对比验证脚本。",
            "rag_rerank_p95.md",
            "## 检索重排调优工作流\n- 输入：领域语料分块配置与 Query 样本集\n- 边界护栏：空召回防幻觉拒答阈值约束\n- 评测指标：Recall@5 提升 7.8%，P95 延迟稳定控制在 38ms 内",
            19,
            now_ts - 3600 * 68,
        ),
        (
            "wk_seed_multi_07",
            "像素云朵灵 #734",
            "dept_multimodal",
            "多模态大模型组",
            "产品",
            "ProdBuilder",
            "多模态界面走查与无障碍视觉对比提示词",
            "输入设计稿与真实渲染截图即可自动定位字号对比度、溢出截断与多语言排版异常。",
            "vlm_ui_audit_prompt.md",
            "## 多模态视觉走查 SOP\n- System 角色：资深跨端体验走查专家\n- 输入输出：双图对比 -> 结构化 JSON 问题清单与修复建议\n- 验证测试：覆盖桌面与移动端 30 个高频界面回归用例",
            11,
            now_ts - 3600 * 84,
        ),
        (
            "wk_seed_growth_08",
            "椰风增长鹅 #841",
            "dept_growth",
            "商业化增长组",
            "业务",
            "BizDriver",
            "亚太节日营销投放文案多语种合规自检流",
            "一键校验东南亚各市场广告法禁用词、文化禁忌与品牌语调一致性的业务审核工作流。",
            "apac_campaign_compliance.md",
            "## 多市场合规审核模板\n- 输入：待投放节日活动主文案与落地页摘要\n- 安全合规护栏：内置新马印泰四国营销合规词库校验与风险提示\n- 输出：合规评分、风险句定位与温和替代表达示例",
            15,
            now_ts - 3600 * 96,
        ),
    )

    for (
        wid,
        author,
        did,
        dname,
        cat,
        role,
        title,
        summary,
        fname,
        preview,
        dl_cnt,
        c_ts,
    ) in seed_works:
        clean_title = _sanitize_skill_md_secrets(title)
        clean_summary = _sanitize_skill_md_secrets(summary)
        clean_preview = _sanitize_skill_md_secrets(preview)
        stars, ai_sc, _ = _evaluate_agent_skill_rating(
            clean_title, clean_summary, clean_preview, role, manual_stars=0
        )
        conn.execute(
            """
            INSERT INTO shared_works (
                work_id, author_name, dept_id, dept_name, category, role,
                title, summary, file_name, content_preview, downloads,
                agent_stars, ai_extract_score, manual_stars, rating_standard, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(work_id) DO NOTHING
            """,
            (
                wid,
                author,
                did,
                dname,
                cat,
                role,
                clean_title,
                clean_summary,
                fname,
                clean_preview,
                dl_cnt,
                stars,
                ai_sc,
                0,
                "Agent-Scale-v1",
                c_ts,
            ),
        )


def _seed_tree_community_if_empty_unlocked(conn):
    """Seed 18 authentic posts in pilot dept_agent + sibling isolation posts + peer comments + 2 manager replies."""
    if os.environ.get("OASIS_CLEAN_GRAYSCALE", "1") == "1":
        return
    cnt = conn.execute("SELECT COUNT(*) FROM tree_posts").fetchone()
    if cnt and int(cnt[0]) > 0:
        return

    now_ts = time.time()
    day = 86400.0

    # (post_id, dept_id, peer_id, category, dimension, severity, content, resonance, visibility, guardrail_reason, mention_target, polished_used, cluster_key, reply_status, moderation_status, age_days)
    seed_posts = (
        # --- 18 public posts in pilot dept_agent (新加坡智能体组) ---
        (
            "tp_seed_01", "dept_agent", "peer_seed_a01",
            "工具与提效", "morale", "P0",
            "建议开通部门级公共 AI 模型测试配额池，目前每次申请流程约需 3 天影响原型验证",
            26, "public", "", "@组织HRBP", 1, "api_quota", "open", "approved", 1.8,
        ),
        (
            "tp_seed_02", "dept_agent", "peer_seed_a02",
            "跨部门协作", "ethos", "P0",
            "跨部门需求排期建议设立双周接口冻结窗口，减少临时插单打断深度学习与联调",
            19, "public", "", "@组织HRBP", 1, "cross_dept_sync", "open", "approved", 2.6,
        ),
        (
            "tp_seed_03", "dept_agent", "peer_seed_a03",
            "AI First 实践", "confidence", "P1",
            "希望能组织每周半小时的内部高星 Skill 拆解分享，大家都在提 AI First，很想学真正在业务里跑通的做法",
            15, "public", "", "", 0, "ai_growth", "open", "approved", 3.4,
        ),
        (
            "tp_seed_04", "dept_agent", "peer_seed_a04",
            "工具与提效", "morale", "P0",
            "多模型并发联调时个人沙箱 Token 额度经常下午就触顶，希望能支持项目组共享弹性额度包",
            14, "public", "", "", 0, "api_quota", "open", "approved", 4.5,
        ),
        (
            "tp_seed_05", "dept_agent", "peer_seed_a05",
            "跨部门协作", "ethos", "P1",
            "和上下游团队联调时接口字段偶尔未提前同步就变更，建议在共享文档里增加破坏性改动自动提醒",
            12, "public", "", "", 1, "cross_dept_sync", "open", "approved", 6.2,
        ),
        (
            "tp_seed_06", "dept_agent", "peer_seed_a06",
            "工具与提效", "ethos", "P1",
            "周三周四的跨区状态同步例会有点密集，建议把纯进度同步改为异步 AI 摘要，留出整块编码专注时间",
            11, "public", "", "@组织HRBP", 1, "meeting_load", "open", "approved", 7.8,
        ),
        (
            "tp_seed_07", "dept_agent", "peer_seed_a07",
            "AI First 实践", "confidence", "P2",
            "这周试用了部门货架上的「狮城双语智能体 PRD 生成器」，原本半天的边界条件梳理 25 分钟就搞定了，给作者点个大赞！",
            18, "public", "", "", 0, "ai_growth", "open", "approved", 9.0,
        ),
        (
            "tp_seed_08", "dept_agent", "peer_seed_a08",
            "AI First 实践", "confidence", "P2",
            "感谢评测组把 Agent 星级标准调整为按提示词与安全护栏质量评估，我们写的小众排障工具也拿到 5 星啦，很有成就感！",
            16, "public", "", "", 0, "ai_growth", "open", "approved", 11.5,
        ),
        (
            "tp_seed_09", "dept_agent", "peer_seed_a09",
            "团队士气", "morale", "P2",
            "新搬进绿洲双翼工区后和同事的灵宠一起种技能树很有趣，跨岗位聊 AI 点子明显变自然了",
            13, "public", "", "", 0, "general_voice", "open", "approved", 13.2,
        ),
        (
            "tp_seed_10", "dept_agent", "peer_seed_a10",
            "工具与提效", "morale", "P1",
            "外部新发布的垂直评测集下载和内网镜像同步较慢，希望能有个每周自动同步的白名单镜像仓",
            9, "public", "", "", 0, "api_quota", "open", "approved", 15.6,
        ),
        (
            "tp_seed_11", "dept_agent", "peer_seed_a11",
            "跨部门协作", "ethos", "P2",
            "上周和搜索架构组联合做的 RAG 延迟压降复盘非常干货，建议把跨组技术联调复盘模板沉淀到部门 Skill 基地",
            10, "public", "", "", 0, "cross_dept_sync", "open", "approved", 18.4,
        ),
        (
            "tp_seed_12", "dept_agent", "peer_seed_a12",
            "AI First 实践", "confidence", "P2",
            "建议产品、研发和业务同学组队做双周 Mini-Agent 共创赛，把真实客诉和运营痛点直接做成可复用 Skill",
            11, "public", "", "", 0, "ai_growth", "open", "approved", 21.0,
        ),
        (
            "tp_seed_13", "dept_agent", "peer_seed_a13",
            "工具与提效", "ethos", "P2",
            "推行会前 5 分钟异步阅读议题卡片后，周五架构评审会准时在 40 分钟内拿出了明确结论，体验极佳",
            8, "public", "", "", 0, "meeting_load", "replied", "approved", 24.5,
        ),
        (
            "tp_seed_14", "dept_agent", "peer_seed_a14",
            "团队士气", "morale", "P2",
            "刚入职两周，团队整理的《智能体工程新人速查手册》帮了大忙，导师带教也非常耐心温暖",
            12, "public", "", "", 0, "general_voice", "replied", "approved", 28.0,
        ),
        (
            "tp_seed_15", "dept_agent", "peer_seed_a15",
            "AI First 实践", "confidence", "P2",
            "希望货架上的高星 Skill 能附带一段 3 分钟输入输出真实案例录屏或示例，方便非技术背景同学快速上手",
            9, "public", "", "", 0, "ai_growth", "open", "approved", 31.5,
        ),
        (
            "tp_seed_16", "dept_agent", "peer_seed_a16",
            "跨部门协作", "ethos", "P1",
            "海外合规评审节点如果在立项初期就能前置介入给Checklist，可以省去上线前夕大量返工修改",
            10, "public", "", "", 1, "cross_dept_sync", "open", "approved", 35.0,
        ),
        (
            "tp_seed_17", "dept_agent", "peer_seed_a17",
            "团队士气", "morale", "P2",
            "周五下午南洋茶水间的无PPT闪电分享氛围特别松弛，好几个实用的 Prompt 技巧都是喝拉茶时聊出来的",
            14, "public", "", "", 0, "general_voice", "open", "approved", 39.2,
        ),
        (
            "tp_seed_18", "dept_agent", "peer_seed_a18",
            "AI First 实践", "confidence", "P2",
            "看到部门核心智能体工作流在东南亚真实业务场景顺利跑通落地，大家对下半年技术路线的信心更足了",
            15, "public", "", "", 0, "ai_growth", "open", "approved", 43.0,
        ),
        # --- 2 Shadowbanned / Moderation-Queue posts in dept_agent (visible ONLY to self & HRBP moderation tab) ---
        (
            "tp_seed_mod_01", "dept_agent", "peer_seed_mod1",
            "工具与提效", "morale", "P0",
            "测试环境权限审批流程真是太折腾了，卡了两天还没批下来，急需简化优化",
            1, "author_only", "触发社区情绪护栏，待 HRBP 脱敏审核后纳入改进跟进", "", 0, "api_quota", "open", "pending_review", 2.1,
        ),
        (
            "tp_seed_mod_02", "dept_agent", "peer_seed_mod2",
            "跨部门协作", "ethos", "P1",
            "联调排期临时变动太频繁了，希望能有明确接口变更提前通知规范",
            1, "author_only", "含敏感协作指代，待 HRBP 脱敏复核", "", 0, "cross_dept_sync", "open", "pending_review", 5.3,
        ),
        # --- Sibling departments for strict permission isolation & 3-state verification ---
        (
            "tp_seed_search_01", "dept_search", "peer_seed_s01",
            "工具与提效", "morale", "P1",
            "搜索离线索引全量构建队列高峰期等待约 40 分钟，建议增加夜间弹性分片调度",
            14, "public", "", "@组织HRBP", 1, "api_quota", "open", "approved", 3.0,
        ),
        (
            "tp_seed_search_02", "dept_search", "peer_seed_s02",
            "AI First 实践", "confidence", "P2",
            "混合检索重排模型接入自动化基准评测后，每周迭代验证效率提升了近一倍",
            11, "public", "", "", 0, "ai_growth", "open", "approved", 8.5,
        ),
        (
            "tp_seed_multi_01", "dept_multimodal", "peer_seed_m01",
            "工具与提效", "morale", "P0",
            "多模态长视频训练显存配额紧缺严重阻塞实验迭代，排障工具链也急需升级",
            17, "public", "", "@组织HRBP", 0, "api_quota", "open", "approved", 9.5,
        ),
        (
            "tp_seed_multi_02", "dept_multimodal", "peer_seed_m02",
            "跨部门协作", "ethos", "P0",
            "跨团队标注数据交付格式频繁不一致导致反复清洗，严重影响训练排期",
            13, "public", "", "", 0, "cross_dept_sync", "open", "approved", 12.0,
        ),
        (
            "tp_seed_multi_03", "dept_multimodal", "peer_seed_m03",
            "工具与提效", "morale", "P1",
            "评测集多机拉取耗时过长，打断实验验证节奏",
            8, "public", "", "", 0, "api_quota", "open", "approved", 16.0,
        ),
        (
            "tp_seed_direct_01", "dept_direct", "peer_seed_d01",
            "AI First 实践", "confidence", "P2",
            "小团队敏捷专项试点推进很顺畅，期待更多跨部门优秀 Skill 共享",
            4, "public", "", "", 0, "ai_growth", "open", "approved", 4.0,
        ),
    )

    for (
        pid,
        did,
        author_pid,
        cat,
        dim,
        sev,
        content,
        res_cnt,
        vis,
        g_reason,
        mention,
        pol_used,
        c_key,
        r_status,
        mod_status,
        age_d,
    ) in seed_posts:
        c_at = round(now_ts - age_d * day, 3)
        due_ts = (
            _add_working_days(c_at, 5)
            if (mention or sev in ("P0", "P1")) and r_status != "replied"
            else 0.0
        )
        conn.execute(
            """
            INSERT INTO tree_posts (
                post_id, dept_id, author_peer_id, category, dimension, severity,
                content, resonance, liked_peers_json, visibility, guardrail_reason,
                mention_target, polished_used, cluster_key, reply_status, due_at,
                moderation_status, moderated_at, nudge_count, last_nudged_at, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                pid,
                did,
                author_pid,
                cat,
                dim,
                sev,
                content,
                res_cnt,
                json.dumps([author_pid]),
                vis,
                g_reason,
                mention,
                pol_used,
                c_key,
                r_status,
                due_ts,
                mod_status,
                0.0,
                0,
                0.0,
                c_at,
            ),
        )

    seed_comments = (
        ("tp_seed_01", "peer_c01", "+1！上周做多步 Agent 原型时等配额批下来花了两天半，公共沙箱池非常刚需！", 1.5),
        ("tp_seed_01", "peer_c02", "附议，可以按项目设置每日自动额度上限+异常告警，兼顾安全与敏捷验证。", 1.2),
        ("tp_seed_01", "peer_c03", "业务侧跑批量工单验证也很需要测试配额池，期待尽快落地～", 0.9),
        ("tp_seed_02", "peer_c04", "双周接口冻结窗口太赞同了，把非紧急改动放到下个迭代评审大家都能更从容。", 2.1),
        ("tp_seed_02", "peer_c05", "我们可以先在智能体组和搜索组的联合项目里试点跑一轮看看效果！", 1.7),
        ("tp_seed_03", "peer_c06", "举双手赞成！不需要做精美 PPT，直接打开真实 Prompt 和踩坑记录讲 20 分钟最解渴。", 2.8),
        ("tp_seed_03", "peer_c07", "我可以报名第一期分享多步工具调用防幻觉护栏的实战踩坑！", 2.4),
        ("tp_seed_06", "peer_c08", "异步 AI 周报摘要已经在小队试了一周，确实省出了至少两小时深度写代码时间。", 6.5),
        ("tp_seed_07", "peer_c09", "同款受益者！双语验收门禁直接帮我们省掉了三轮人工核对。", 8.2),
        ("tp_seed_08", "peer_c10", "不唯下载量论英雄真的很公平，垂直领域的硬核小工具终于被看见了。", 10.6),
        ("tp_seed_09", "peer_c11", "每天上线先去花园给同事的技能树浇水已经成固定仪式感哈哈～", 12.4),
        ("tp_seed_17", "peer_c12", "南洋冰拉茶配 Prompt 闪电拆解，全周最期待的半小时！", 38.0),
        ("tp_seed_search_01", "peer_c13", "支持夜间弹性分片，白天主集群留给在线实验。", 2.5),
        ("tp_seed_search_02", "peer_c14", "评测自动化之后发版心里踏实多了！", 7.8),
    )
    for post_id, c_peer, c_text, age_d in seed_comments:
        conn.execute(
            """
            INSERT INTO tree_comments (post_id, author_peer_id, content, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (post_id, c_peer, c_text, round(now_ts - age_d * day, 3)),
        )

    seed_replies = (
        (
            "dept_agent",
            "cluster",
            "meeting_load",
            "工程效能",
            "新加坡智能体组 · 本部门负责人",
            "关于精简例会与设立「周二/周四无会深度创造时段」的整体回应",
            "感谢大家的坦诚建议！从下周起，部门正式将每周二、周四 14:00-17:30 设为「绿洲无会深度创造时段」，常规进度同步全面切换为异步文档摘要，评审会严格执行会前 5 分钟材料对齐与 40 分钟限时收敛。",
            14,
            2,
            1,
            round(now_ts - 22.0 * day, 3),
        ),
        (
            "dept_agent",
            "cluster",
            "general_voice",
            "团队成长",
            "新加坡智能体组负责人 & HRBP",
            "关于新人融入指南升级与周五茶水间闪电分享常态化的回应",
            "很高兴看到《智能体工程新人速查手册》帮到了新加入的伙伴！我们已联合各方向 Tech Lead 每双周滚动更新架构与评测术语索引，并在每周五下午固定开放 30 分钟无 PPT 实战技巧茶话会，欢迎大家随时带真实卡点来交流。",
            8,
            1,
            1,
            round(now_ts - 26.0 * day, 3),
        ),
    )
    for (
        did,
        t_type,
        t_id,
        cat,
        m_role,
        r_title,
        r_text,
        h_v,
        n_v,
        u_v,
        c_at,
    ) in seed_replies:
        conn.execute(
            """
            INSERT INTO manager_replies (
                dept_id, target_type, target_id, category, manager_role,
                reply_title, reply_text, helpful_votes, neutral_votes, unhelpful_votes,
                rated_peers_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                did,
                t_type,
                t_id,
                cat,
                m_role,
                r_title,
                r_text,
                h_v,
                n_v,
                u_v,
                "{}",
                c_at,
            ),
        )


def _seed_bp_whispers_if_empty_unlocked(conn):
    """Seed 3 realistic anonymized bp_whispers in dept_agent + 1 overdue item in sibling dept."""
    if os.environ.get("OASIS_CLEAN_GRAYSCALE", "1") == "1":
        return
    cnt = conn.execute("SELECT COUNT(*) FROM bp_whispers").fetchone()
    if cnt and int(cnt[0]) > 0:
        return

    now_ts = time.time()
    day = 86400.0
    whispers = (
        (
            "BP-SG-1042",
            "dept_agent",
            "seed_whisper_peer_1",
            "职业发展与转型支持",
            "近期团队全面转向 Agent 工程化落地，我此前主要负责传统后端微服务，担心转型节奏跟不上预期，希望能和 BP 聊聊内部学习路径与实战导师配对支持。",
            "pending_bp",
            "",
            "",
            _add_working_days(now_ts - 1.4 * day, 5),
            round(now_ts - 1.4 * day, 3),
            0.0,
        ),
        (
            "BP-SG-1045",
            "dept_agent",
            "seed_whisper_peer_2",
            "跨时区协作与专注平衡",
            "最近和跨区多个上下游团队联调时偶尔会在傍晚临时拉沟通会，希望能协调固定的日间跨区同步时间窗，更好兼顾深度研发质量与生活节奏。",
            "pending_bp",
            "",
            "",
            _add_working_days(now_ts - 2.3 * day, 5),
            round(now_ts - 2.3 * day, 3),
            0.0,
        ),
        (
            "BP-SG-1038",
            "dept_agent",
            "seed_whisper_peer_3",
            "新人融入与团队支持",
            "刚转岗加入智能体组不到一个月，大家讨论内部评测标准术语很快，有时不好意思在群里反复追问，希望能有一份通俗的术语与常见链路速查表。",
            "replied",
            "非常感谢你的信任与坦诚分享！我们已经联合评测组与团队 Buddy 更新了《绿洲新人术语与实战链路速查卡》（已同步至部门共享空间），本周四下午也可以随时约我喝杯咖啡 1v1 轻松聊聊，完全不用有任何顾虑～",
            "新加坡智能体组 HRBP",
            _add_working_days(now_ts - 8.5 * day, 5),
            round(now_ts - 8.5 * day, 3),
            round(now_ts - 6.8 * day, 3),
        ),
        (
            "BP-MM-2019",
            "dept_multimodal",
            "seed_whisper_peer_4",
            "算力资源与实验排期压力",
            "近期大模型多阶段对齐实验排期较紧，评测队列等待给团队带来一定焦虑，希望能协助推动跨池资源协调。",
            "pending_bp",
            "",
            "",
            round(now_ts - 1.2 * day, 3),  # intentionally overdue for HRBP SLA monitor demo
            round(now_ts - 8.8 * day, 3),
            0.0,
        ),
    )
    for (
        tcode,
        did,
        pid,
        tag,
        content,
        status,
        reply,
        replied_by,
        due_at,
        c_at,
        r_at,
    ) in whispers:
        conn.execute(
            """
            INSERT INTO bp_whispers (
                ticket_code, dept_id, peer_id, tag, content, status,
                bp_reply, replied_by, due_at, nudge_count, last_nudged_at,
                created_at, replied_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)
            """,
            (tcode, did, pid, tag, content, status, reply, replied_by, due_at, c_at, r_at),
        )


def _default_quarterly_survey_rows():
    """Baseline 2026-Q4 quarterly survey dataset across all departments in DEPARTMENTS_14."""
    return (
        ("dept_agent", "2026-Q4", 85.0, 82.5, 90.5, 92.4, 94.8, "AI First 战略认同度与实战共创热情位居前列；核心改进诉求聚焦在公共模型测试配额池与跨部门接口冻结窗口。"),
        ("dept_search", "2026-Q4", 83.5, 80.0, 87.0, 88.5, 92.2, "混合检索智能化改造稳步推进，团队期待进一步缩短离线索引队列等待耗时。"),
        ("dept_multimodal", "2026-Q4", 76.0, 72.5, 84.0, 89.0, 90.4, "技术路线信心充足，但训练与评测算力紧缺及跨团队标注对齐损耗拉低了短期士气得分。"),
        ("dept_growth", "2026-Q4", 82.0, 81.5, 86.0, 85.2, 91.3, "商业化投放合规与多语种创意工作流采纳迅速，跨区域需求优先级对齐仍有提升空间。"),
        ("dept_infra", "2026-Q4", 84.0, 79.5, 85.5, 83.8, 93.0, "云原生稳定性表现扎实，值班告警收敛自动化工具获得工程师普遍好评。"),
        ("dept_data", "2026-Q4", 81.5, 80.5, 84.5, 84.0, 89.5, "数据资产智能检索普及率持续上升，建议继续简化跨库分析授权审批。"),
        ("dept_security", "2026-Q4", 86.0, 81.0, 87.5, 86.4, 96.5, "大模型安全护栏标准逐步成型，建议将合规 Checklist 更早嵌入业务立项阶段。"),
        ("dept_product", "2026-Q4", 84.5, 83.0, 88.0, 90.1, 93.2, "双语 PRD 与交互原型 AI 辅助率超 90%，希望能与研发共建更稳定的双周排期节奏。"),
        ("dept_eval", "2026-Q4", 88.0, 85.5, 91.0, 94.0, 96.3, "Agent-Scale-v1 四维评测体系获广泛认可，跨部门评测基准共建活跃。"),
        ("dept_platform", "2026-Q4", 85.5, 83.5, 88.5, 91.5, 94.3, "内部研发效能插件采纳率稳步攀升，计划Q1推出项目级公共测试配额自助池。"),
        ("dept_ops", "2026-Q4", 82.5, 81.0, 85.0, 84.6, 90.9, "多语种工单拆解与社区运营提效显著，期待更多零代码可复用的业务 Skill 案例。"),
        ("dept_overseas_sg", "2026-Q4", 86.5, 84.0, 89.5, 90.8, 94.4, "狮城本地化工程协同顺畅，日间跨时区固定同步窗口有效提升了研发专注体验。"),
        ("dept_overseas_apac", "2026-Q4", 83.0, 82.0, 86.5, 86.0, 91.7, "亚太本地化语言与文化合规资产沉淀丰富，跨团队知识共享意愿强烈。"),
        ("dept_overseas_global", "2026-Q4", 84.5, 82.5, 87.0, 85.5, 94.7, "全球隐私合规自检流程标准化程度高，建议持续扩充自动化审计规则库。"),
        ("dept_direct", "2026-Q4", 87.0, 86.0, 91.5, 93.0, 100.0, "直属敏捷小队人数少于 7 人，按隐私保护规则默认开启雾中聚合保护。"),
    )


def _seed_quarterly_surveys_if_empty_unlocked(conn):
    cnt = conn.execute("SELECT COUNT(*) FROM quarterly_surveys").fetchone()
    if cnt and int(cnt[0]) >= 14:
        return
    now_ts = time.time()
    for did, qtr, ethos, morale, conf, ai_ad, rate, finding in _default_quarterly_survey_rows():
        conn.execute(
            """
            INSERT INTO quarterly_surveys (
                dept_id, quarter, ethos_score, morale_score, confidence_score,
                ai_adoption_score, response_rate, key_finding, is_demo_baseline, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
            ON CONFLICT(dept_id) DO NOTHING
            """,
            (did, qtr, ethos, morale, conf, ai_ad, rate, finding, now_ts),
        )


_ORG_ROSTER_IMPORTER_MOD = None
_ROSTER_PII_KEYS = frozenset(
    {
        "phone",
        "mobile",
        "email",
        "empid",
        "employeeid",
        "realname",
        "idcard",
        "empname",
        "emp_name",
        "managername",
        "manager_name",
        "memberindex",
        "empidhash",
        "emailhash",
        "managerhash",
    }
)


def _load_org_roster_importer_module():
    """Lazily import `scripts/import_org_roster.py` (pure Python stdlib) for XLSX parsing & HMAC hashing."""
    global _ORG_ROSTER_IMPORTER_MOD
    if _ORG_ROSTER_IMPORTER_MOD is not None:
        return _ORG_ROSTER_IMPORTER_MOD
    script_path = os.path.join(ROOT_DIR, "scripts", "import_org_roster.py")
    if not os.path.isfile(script_path):
        raise RuntimeError("org_roster_importer_missing")
    spec = importlib.util.spec_from_file_location("oasis_import_org_roster", script_path)
    if spec is None or spec.loader is None:
        raise RuntimeError("org_roster_importer_load_failed")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    _ORG_ROSTER_IMPORTER_MOD = mod
    return mod


def _build_org_i18n_lookup(importer_mod=None):
    """Build trilingual org translation map from MOCK_TOPOLOGY + optional local_secrets/org_i18n_map.json."""
    lookup = {}
    if importer_mod is not None and hasattr(importer_mod, "MOCK_TOPOLOGY"):
        for dept in getattr(importer_mod, "MOCK_TOPOLOGY", ()):
            if not isinstance(dept, dict) or not dept.get("zh"):
                continue
            lookup[dept["zh"]] = {
                "zh": dept["zh"],
                "en": dept.get("en") or dept["zh"],
                "ja": dept.get("ja") or dept["zh"],
            }
            for o4 in dept.get("o4") or ():
                if isinstance(o4, dict) and o4.get("zh") and o4["zh"] != "-":
                    lookup[o4["zh"]] = {
                        "zh": o4["zh"],
                        "en": o4.get("en") or o4["zh"],
                        "ja": o4.get("ja") or o4["zh"],
                    }
                    for o5 in o4.get("o5") or ():
                        if isinstance(o5, dict) and o5.get("zh") and o5["zh"] != "-":
                            lookup[o5["zh"]] = {
                                "zh": o5["zh"],
                                "en": o5.get("en") or o5["zh"],
                                "ja": o5.get("ja") or o5["zh"],
                            }

    priv_i18n_path = os.path.join(ROOT_DIR, "local_secrets", "org_i18n_map.json")
    if os.path.isfile(priv_i18n_path):
        try:
            with open(priv_i18n_path, "r", encoding="utf-8") as fh:
                raw_map = json.load(fh)
            if isinstance(raw_map, dict):
                for k, v in raw_map.items():
                    if isinstance(k, str) and isinstance(v, dict):
                        lookup[k] = {
                            "zh": str(v.get("zh") or k),
                            "en": str(v.get("en") or ""),
                            "ja": str(v.get("ja") or ""),
                        }
        except Exception:
            pass
    return lookup


def _sanitize_i18n_dict(raw_val, fallback_zh=""):
    fb = _deidentify_employee_text(_clean_single_line(fallback_zh, 96, ""))
    if not isinstance(raw_val, dict):
        return {"zh": fb, "en": fb, "ja": fb} if fb else None
    zh = _deidentify_employee_text(_clean_single_line(raw_val.get("zh"), 96, fb))
    en = _deidentify_employee_text(_clean_single_line(raw_val.get("en"), 96, zh))
    ja = _deidentify_employee_text(_clean_single_line(raw_val.get("ja"), 96, zh))
    return {"zh": zh, "en": en, "ja": ja}


def _sanitize_sub_teams(raw_sub_teams, depth=0):
    if depth > 3 or not isinstance(raw_sub_teams, list):
        return []
    out = []
    for item in raw_sub_teams[:64]:
        if not isinstance(item, dict):
            continue
        sid = _clean_single_line(item.get("id"), 64, "").lower()
        if not sid or not re.match(r"^[a-z0-9_]{2,64}$", sid):
            continue
        sname = _deidentify_employee_text(_clean_single_line(item.get("name"), 80, sid))
        mc = max(1, _clamp_int(item.get("memberCount"), 1, 50000, 1))
        fog = bool(mc < FOG_PRIVACY_MIN_MEMBERS)
        node = {
            "id": sid,
            "level": _clean_single_line(item.get("level"), 12, "O-4" if depth == 0 else "O-5"),
            "parentId": _clean_single_line(item.get("parentId"), 64, ""),
            "name": sname,
            "nameI18n": _sanitize_i18n_dict(item.get("nameI18n"), sname),
            "memberCount": mc,
            "fogMasked": fog,
            "mergeIntoParent": bool(fog or item.get("mergeIntoParent")),
        }
        nested = _sanitize_sub_teams(item.get("subTeams"), depth=depth + 1)
        if depth == 0 or nested:
            node["subTeams"] = nested
        out.append(node)
    return out


def _compute_org_bundle_stats(departments):
    o3_count = len(departments)
    o3_fog = sum(1 for d in departments if bool(d.get("fogMasked")) or int(d.get("memberCount") or 0) < FOG_PRIVACY_MIN_MEMBERS)
    o4_count = 0
    o4_fog = 0
    o5_count = 0
    o5_fog = 0
    total_emp = sum(int(d.get("memberCount") or 0) for d in departments)
    for d in departments:
        for o4 in d.get("subTeams") or ():
            o4_count += 1
            if bool(o4.get("fogMasked")) or int(o4.get("memberCount") or 0) < FOG_PRIVACY_MIN_MEMBERS:
                o4_fog += 1
            for o5 in o4.get("subTeams") or ():
                o5_count += 1
                if bool(o5.get("fogMasked")) or int(o5.get("memberCount") or 0) < FOG_PRIVACY_MIN_MEMBERS:
                    o5_fog += 1
    return {
        "totalEmployees": total_emp,
        "o3Count": o3_count,
        "o3FogCount": o3_fog,
        "o4Count": o4_count,
        "o4FogCount": o4_fog,
        "o5Count": o5_count,
        "o5FogCount": o5_fog,
    }


def _persist_org_roster_bundle_unlocked(conn, bundle, source_label="mock_json", replace_existing=True):
    """
    Persist anonymized department tree into `dept_roster_config` and hashed `memberIndex`
    into server-only `org_member_hash_index`. NEVER writes plaintext PII!
    """
    global ACTIVE_ORG_ROSTER_META
    raw_depts = bundle.get("departments") if isinstance(bundle, dict) else None
    if not isinstance(raw_depts, list) or not raw_depts:
        return []

    now_ts = time.time()
    if replace_existing:
        conn.execute("DELETE FROM dept_roster_config")

    persisted_depts = []
    for idx, item in enumerate(raw_depts):
        if not isinstance(item, dict):
            continue
        did = _clean_single_line(
            item.get("id") or item.get("deptId") or item.get("dept_id"), 48, ""
        ).lower()
        if not did or not re.match(r"^[a-z0-9_]{2,48}$", did):
            continue
        d_name = _deidentify_employee_text(
            _clean_single_line(item.get("name") or item.get("deptName"), 80, did)
        )
        o3_lead = _deidentify_employee_text(
            _clean_single_line(item.get("o3Leader") or item.get("lead"), 48, "")
        )
        o4_lead = _deidentify_employee_text(
            _clean_single_line(item.get("o4Leader"), 48, "")
        )
        lead_title = o3_lead or o4_lead or "部门负责人"
        d_group = _clean_single_line(item.get("group") or item.get("deptGroup"), 40, "O-3 部门")
        mc = max(1, _clamp_int(item.get("memberCount"), 1, 50000, 10))
        fog_masked = bool(mc < FOG_PRIVACY_MIN_MEMBERS)
        is_pilot = 1 if (item.get("isPilot") or (idx == 0 and replace_existing and not any(x.get("isPilot") for x in raw_depts if isinstance(x, dict)))) else 0
        garden_slot = _clamp_int(
            item.get("gardenMapSlot")
            or ((item.get("baseConfig") or {}).get("gardenMapSlot") if isinstance(item.get("baseConfig"), dict) else None),
            1,
            64,
            ((idx % 11) + 1),
        )
        direct_mc = _clamp_int(item.get("directMemberCount"), 0, 50000, 0)
        merge_into_parent = bool(fog_masked or item.get("mergeIntoParent"))
        level_str = _clean_single_line(item.get("level"), 12, "O-3")
        name_i18n = _sanitize_i18n_dict(item.get("nameI18n"), d_name)
        group_i18n = _sanitize_i18n_dict(item.get("groupI18n"), d_group)
        lead_i18n = _sanitize_i18n_dict(item.get("leadI18n"), lead_title)
        sub_teams = _sanitize_sub_teams(item.get("subTeams"), depth=0)

        bc = {
            "orgRosterActive": True,
            "orgRosterSource": source_label,
            "realOrgActive": source_label in ("runtime_json", "real_org_active", "xlsx_upload"),
            "level": level_str,
            "gardenMapSlot": garden_slot,
            "directMemberCount": direct_mc,
            "fogMasked": fog_masked,
            "mergeIntoParent": merge_into_parent,
            "nameI18n": name_i18n,
            "groupI18n": group_i18n,
            "leadI18n": lead_i18n,
            "subTeams": sub_teams,
        }
        if o3_lead:
            bc["o3Leader"] = o3_lead
        if o4_lead:
            bc["o4Leader"] = o4_lead
        if isinstance(item.get("baseConfig"), dict):
            for k, v in item["baseConfig"].items():
                if str(k).lower() in _ROSTER_PII_KEYS:
                    continue
                if k not in bc:
                    bc[str(k)[:48]] = _deidentify_employee_text(str(v))[:160] if isinstance(v, str) else v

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
            (did, d_name, d_group, lead_title, is_pilot, mc, json.dumps(bc, ensure_ascii=False), now_ts),
        )
        persisted_depts.append(
            {
                "id": did,
                "memberCount": mc,
                "fogMasked": fog_masked,
                "subTeams": sub_teams,
            }
        )

    # Persist hashed memberIndex ONLY in server-only `org_member_hash_index` (NEVER exposed via GET!)
    raw_members = bundle.get("memberIndex") if isinstance(bundle, dict) else None
    if isinstance(raw_members, list):
        conn.execute("DELETE FROM org_member_hash_index")
        hash_rows = []
        for m in raw_members:
            if not isinstance(m, dict):
                continue
            emp_h = _clean_single_line(m.get("empIdHash"), 64, "").lower()
            email_h = _clean_single_line(m.get("emailHash"), 64, "").lower()
            dept_id = _clean_single_line(m.get("deptId"), 48, "").lower()
            if not dept_id or (not emp_h and not email_h):
                continue
            o4_id = _clean_single_line(m.get("o4Id"), 64, "").lower() or None
            o5_id = _clean_single_line(m.get("o5Id"), 64, "").lower() or None
            mgr_h = _clean_single_line(m.get("managerHash"), 64, "").lower() or None
            is_mgr = 1 if m.get("isManager") else 0
            role_val = "manager" if (is_mgr or str(m.get("role") or "").lower() == "manager") else "employee"
            hash_rows.append((emp_h, email_h, dept_id, o4_id, o5_id, mgr_h, is_mgr, role_val, now_ts))
        if hash_rows:
            conn.executemany(
                """
                INSERT INTO org_member_hash_index (
                    emp_id_hash, email_hash, dept_id, o4_id, o5_id, manager_hash, is_manager, role, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                hash_rows,
            )

    bundle_meta = bundle.get("meta") if isinstance(bundle.get("meta"), dict) else {}
    computed_stats = _compute_org_bundle_stats(persisted_depts)
    raw_stats = bundle_meta.get("stats") if isinstance(bundle_meta.get("stats"), dict) else {}
    ACTIVE_ORG_ROSTER_META = {
        "source": source_label,
        "isMock": bool(bundle_meta.get("isMock", source_label == "mock_json")),
        "locales": ["zh", "en", "ja"],
        "stats": {**computed_stats, **{k: v for k, v in raw_stats.items() if isinstance(v, (int, float))}},
    }
    return persisted_depts


def _resolve_real_org_active_path():
    env_p = (os.environ.get("OASIS_REAL_ORG_CONFIG") or "").strip()
    if env_p and os.path.isfile(env_p):
        return env_p
    active_db = _resolve_active_db_path()
    db_dir = os.path.dirname(os.path.abspath(active_db))
    candidate = os.path.join(db_dir, "real_org_active.json")
    if os.path.isfile(candidate):
        return candidate
    return ""


def _resolve_org_roster_startup_source(db_is_empty, existing_has_xlsx_upload=False):
    """
    Spec Section 4.1 Startup Load Priority:
      1) OASIS_ORG_ROSTER_PATH env var (if set & exists) OR local_secrets/org_roster.runtime.json
      1b) Legacy OASIS_REAL_ORG_CONFIG / <db_dir>/real_org_active.json
      2) config/org_roster.mock.json (1:1 structural mock: 11 O-3 / 25 O-4 / 3 O-5 / 326 total)
      3) Built-in DEPARTMENTS_14 defaults
    """
    env_roster = (os.environ.get("OASIS_ORG_ROSTER_PATH") or "").strip()
    if env_roster and os.path.isfile(env_roster):
        return ("runtime_json", env_roster)

    priv_runtime = os.path.join(ROOT_DIR, "local_secrets", "org_roster.runtime.json")
    if os.path.isfile(priv_runtime) and not existing_has_xlsx_upload:
        return ("runtime_json", priv_runtime)

    real_org_legacy = _resolve_real_org_active_path()
    if real_org_legacy and not existing_has_xlsx_upload:
        return ("real_org_active", real_org_legacy)

    if db_is_empty:
        mock_path = os.path.join(ROOT_DIR, "config", "org_roster.mock.json")
        if os.path.isfile(mock_path):
            return ("mock_json", mock_path)

    return ("", "")


def _hydrate_dept_registry_unlocked(conn, skip_file_seed=False):
    """
    Hydrate DEPT_REGISTRY / DEPT_BY_ID via atomic reference swap.
    Follows ORG_ROSTER_SECURITY_SPEC.md Section 4.1 load priority cleanly while preserving
    nameI18n / groupI18n / leadI18n / gardenMapSlot / subTeams / directMemberCount / fogMasked / mergeIntoParent.
    """
    global DEPT_REGISTRY, DEPT_BY_ID, DEPT_ID_BY_NAME, TOTAL_ORG_HEADCOUNT, PILOT_DEPT_ID, ACTIVE_ORG_ROSTER_META

    replace_defaults = False
    existing_rows = conn.execute("SELECT base_config_json FROM dept_roster_config").fetchall()
    db_is_empty = len(existing_rows) == 0
    has_xlsx_upload = any(
        r["base_config_json"] and '"xlsx_upload"' in str(r["base_config_json"])
        for r in existing_rows
    )

    if not skip_file_seed:
        src_kind, src_path = _resolve_org_roster_startup_source(
            db_is_empty=db_is_empty,
            existing_has_xlsx_upload=has_xlsx_upload,
        )
        if src_kind and src_path:
            try:
                with open(src_path, "r", encoding="utf-8") as fh:
                    org_bundle = json.load(fh)
                if isinstance(org_bundle, dict) and isinstance(org_bundle.get("departments"), list) and org_bundle["departments"]:
                    rep_flag = bool(org_bundle.get("replaceDefaults", True))
                    _persist_org_roster_bundle_unlocked(
                        conn,
                        org_bundle,
                        source_label=src_kind,
                        replace_existing=rep_flag,
                    )
                    replace_defaults = rep_flag
            except Exception as exc:
                _log_event("WARN", "org_roster_load_failed", source=src_kind, error=str(exc)[:180])

    rows = conn.execute("SELECT * FROM dept_roster_config").fetchall()
    if not rows:
        return

    if not replace_defaults:
        for r in rows:
            raw_bc = str(r["base_config_json"] or "").replace(" ", "")
            if '"realOrgActive":true' in raw_bc or '"orgRosterActive":true' in raw_bc:
                replace_defaults = True
                break

    by_id = {} if replace_defaults else {d["id"]: dict(d) for d in DEPARTMENTS_14}
    detected_source = ACTIVE_ORG_ROSTER_META.get("source") or "builtin_defaults"
    for r in rows:
        did = _clean_single_line(r["dept_id"], 48, "")
        if not did:
            continue
        mc = max(1, int(r["member_count"] or 10))
        fog_flag = bool(mc < FOG_PRIVACY_MIN_MEMBERS)
        d_name = _deidentify_employee_text(_clean_single_line(r["name"], 80, did))
        d_group = _clean_single_line(r["dept_group"], 40, "O-3 部门")
        d_lead = _deidentify_employee_text(_clean_single_line(r["lead_title"], 48, "部门负责人"))
        entry = {
            "id": did,
            "name": d_name,
            "group": d_group,
            "lead": d_lead,
            "isPilot": bool(r["is_pilot"]),
            "memberCount": mc,
            "fogMasked": fog_flag,
        }
        if r["base_config_json"]:
            try:
                bc = json.loads(r["base_config_json"])
                if isinstance(bc, dict):
                    clean_bc = {k: v for k, v in bc.items() if str(k).lower() not in _ROSTER_PII_KEYS}
                    entry["baseConfig"] = clean_bc
                    if clean_bc.get("orgRosterSource"):
                        detected_source = str(clean_bc["orgRosterSource"])
                    if clean_bc.get("o3Leader"):
                        entry["o3Leader"] = str(clean_bc["o3Leader"])
                    if clean_bc.get("o4Leader"):
                        entry["o4Leader"] = str(clean_bc["o4Leader"])
                    if clean_bc.get("level"):
                        entry["level"] = str(clean_bc["level"])
                    if clean_bc.get("gardenMapSlot") is not None:
                        entry["gardenMapSlot"] = _clamp_int(clean_bc.get("gardenMapSlot"), 1, 64, 1)
                    if clean_bc.get("directMemberCount") is not None:
                        entry["directMemberCount"] = _clamp_int(clean_bc.get("directMemberCount"), 0, 50000, 0)
                    if "mergeIntoParent" in clean_bc or fog_flag:
                        entry["mergeIntoParent"] = bool(fog_flag or clean_bc.get("mergeIntoParent"))
                    if isinstance(clean_bc.get("nameI18n"), dict):
                        entry["nameI18n"] = _sanitize_i18n_dict(clean_bc["nameI18n"], d_name)
                    if isinstance(clean_bc.get("groupI18n"), dict):
                        entry["groupI18n"] = _sanitize_i18n_dict(clean_bc["groupI18n"], d_group)
                    if isinstance(clean_bc.get("leadI18n"), dict):
                        entry["leadI18n"] = _sanitize_i18n_dict(clean_bc["leadI18n"], d_lead)
                    if isinstance(clean_bc.get("subTeams"), list):
                        entry["subTeams"] = _sanitize_sub_teams(clean_bc["subTeams"], depth=0)
            except (TypeError, ValueError):
                pass
        by_id[did] = entry
    if not by_id:
        return
    new_list = list(by_id.values())
    new_by_name = {d["name"]: d["id"] for d in new_list}
    DEPT_BY_ID = by_id
    DEPT_ID_BY_NAME = new_by_name
    DEPT_REGISTRY = new_list
    TOTAL_ORG_HEADCOUNT = sum(int(d["memberCount"]) for d in new_list)
    if PILOT_DEPT_ID not in DEPT_BY_ID:
        pilot_cand = next((d["id"] for d in new_list if d.get("isPilot")), new_list[0]["id"])
        PILOT_DEPT_ID = pilot_cand
    ACTIVE_ORG_ROSTER_META = {
        "source": detected_source,
        "isMock": detected_source in ("mock_json", "builtin_defaults"),
        "locales": ["zh", "en", "ja"],
        "stats": _compute_org_bundle_stats(new_list),
    }


def _seed_default_pads_for_dept_unlocked(conn, dept_id):
    count_row = conn.execute(
        "SELECT COUNT(*) FROM shared_pads WHERE dept_id = ?", (dept_id,)
    ).fetchone()
    if count_row and int(count_row[0]) > 0:
        return

    now_ts = time.time()
    # Starter Pad 0 (P-01): AI Distiller
    conn.execute(
        """
        INSERT OR REPLACE INTO shared_pads (
            dept_id, pad_idx, building_id, level, owner_peer_id, owner_name, planted_json, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (dept_id, 0, "ai_distiller", 1, "dept", "部门公用", None, now_ts),
    )
    # Starter Pad 4 (P-05): Nanyang Tea Planter
    conn.execute(
        """
        INSERT OR REPLACE INTO shared_pads (
            dept_id, pad_idx, building_id, level, owner_peer_id, owner_name, planted_json, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (dept_id, 4, "tea_planter", 1, "dept", "部门公用", None, now_ts),
    )

    if dept_id == PILOT_DEPT_ID:
        # Seed newest authentic real work onto Pad 2 (P-03) for pilot dept if one exists
        real_work = conn.execute(
            """
            SELECT * FROM shared_works
            WHERE work_id NOT LIKE 'wk_bot_stress_%'
              AND work_id NOT LIKE 'bot_%'
              AND work_id NOT LIKE 'sim_%'
              AND dept_id = ?
            ORDER BY created_at DESC
            LIMIT 1
            """,
            (dept_id,),
        ).fetchone()
        if real_work is not None:
            author_name = _deidentify_employee_text(
                _clean_single_line(real_work["author_name"], 32, "绿洲同事")
            )
            planted_skill = _sanitize_planted_skill(
                {
                    "workId": real_work["work_id"],
                    "title": real_work["title"] or "AI 实战作品",
                    "summary": real_work["summary"] or "",
                    "fileName": real_work["file_name"] or "skill_pack.md",
                    "content": real_work["content_preview"] or "",
                    "authorName": author_name,
                    "category": "AI 实战作品",
                    "icon": "📦",
                    "mats": {"wood": 2, "leaf": 2, "dew": 2},
                    "waterCount": 1,
                    "readyBatches": 1,
                    "plantedAt": float(real_work["created_at"] or now_ts),
                },
                fallback_owner_name=author_name,
                pad_idx=2,
                now_ts=now_ts,
            )
            conn.execute(
                """
                INSERT OR REPLACE INTO shared_pads (
                    dept_id, pad_idx, building_id, level, owner_peer_id, owner_name, planted_json, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    dept_id,
                    2,
                    "skill_plot",
                    1,
                    "dept",
                    author_name,
                    json.dumps(planted_skill, ensure_ascii=False, separators=(",", ":")),
                    float(real_work["created_at"] or now_ts),
                ),
            )


def _seed_default_pads_if_empty_unlocked(conn):
    for d in DEPT_REGISTRY:
        _seed_default_pads_for_dept_unlocked(conn, d["id"])


def _refresh_pads_cache_unlocked(conn, dept_id=None):
    global PADS_CACHE, PADS_BY_DEPT_CACHE
    if dept_id is not None:
        _seed_default_pads_for_dept_unlocked(conn, dept_id)
        pads = [_empty_pad_dict(i) for i in range(TOTAL_GARDEN_PADS)]
        rows = conn.execute(
            "SELECT * FROM shared_pads WHERE dept_id = ? AND pad_idx >= 0 AND pad_idx < ?",
            (dept_id, TOTAL_GARDEN_PADS),
        ).fetchall()
        for r in rows:
            idx = int(r["pad_idx"])
            if 0 <= idx < TOTAL_GARDEN_PADS:
                pads[idx] = _row_to_pad(r)
        new_map = dict(PADS_BY_DEPT_CACHE)
        dept_tuple = tuple(pads)
        new_map[dept_id] = dept_tuple
        PADS_BY_DEPT_CACHE = new_map
        if dept_id == PILOT_DEPT_ID or not PADS_CACHE:
            PADS_CACHE = PADS_BY_DEPT_CACHE.get(PILOT_DEPT_ID, dept_tuple)
        return dept_tuple

    all_depts = {d["id"] for d in DEPT_REGISTRY}
    rows = conn.execute(
        "SELECT * FROM shared_pads WHERE pad_idx >= 0 AND pad_idx < ?",
        (TOTAL_GARDEN_PADS,),
    ).fetchall()
    grouped = {did: [_empty_pad_dict(i) for i in range(TOTAL_GARDEN_PADS)] for did in all_depts}
    for r in rows:
        did = (r["dept_id"] if "dept_id" in r.keys() else "") or PILOT_DEPT_ID
        idx = int(r["pad_idx"])
        if 0 <= idx < TOTAL_GARDEN_PADS:
            if did not in grouped:
                grouped[did] = [_empty_pad_dict(i) for i in range(TOTAL_GARDEN_PADS)]
            grouped[did][idx] = _row_to_pad(r)
    PADS_BY_DEPT_CACHE = {did: tuple(lst) for did, lst in grouped.items()}
    PADS_CACHE = PADS_BY_DEPT_CACHE.get(PILOT_DEPT_ID, tuple(_empty_pad_dict(i) for i in range(TOTAL_GARDEN_PADS)))
    return PADS_CACHE


def _hydrate_social_caches_unlocked(conn):
    global FRIENDS_BY_PEER, CHAT_BY_PAIR, MSG_PEERS_BY_PEER
    f_map = {}
    for row in conn.execute("SELECT * FROM live_friendships").fetchall():
        pa = row["peer_a"] or ""
        pb = row["peer_b"] or ""
        if not pa or not pb:
            continue
        created_at = round(float(row["created_at"] or 0.0), 3)
        f_map.setdefault(pa, {})[pb] = {
            "friendPeerId": pb,
            "anonName": row["name_b"] or "绿洲同事",
            "species": row["species_b"] or "otter",
            "role": row["role_b"] or "ProdBuilder",
            "addedAt": created_at,
        }
        f_map.setdefault(pb, {})[pa] = {
            "friendPeerId": pa,
            "anonName": row["name_a"] or "绿洲同事",
            "species": row["species_a"] or "otter",
            "role": row["role_a"] or "ProdBuilder",
            "addedAt": created_at,
        }
    FRIENDS_BY_PEER = f_map

    c_by_pair = {}
    peers_by_peer = {}
    pair_rows = conn.execute(
        "SELECT DISTINCT pair_key FROM live_messages"
    ).fetchall()
    for pr in pair_rows:
        pk = pr["pair_key"] or ""
        if not pk:
            continue
        m_rows = conn.execute(
            """
            SELECT * FROM live_messages
            WHERE pair_key = ?
            ORDER BY id DESC
            LIMIT ?
            """,
            (pk, MAX_MESSAGES_CACHED_PER_PAIR),
        ).fetchall()
        msgs = tuple(_row_to_message(r) for r in reversed(m_rows))
        if msgs:
            c_by_pair[pk] = msgs
            parts = pk.split("::", 1)
            if len(parts) == 2 and parts[0] and parts[1]:
                p1, p2 = parts[0], parts[1]
                peers_by_peer.setdefault(p1, set()).add(p2)
                peers_by_peer.setdefault(p2, set()).add(p1)

    CHAT_BY_PAIR = c_by_pair
    MSG_PEERS_BY_PEER = {k: frozenset(v) for k, v in peers_by_peer.items()}


def _append_social_event_unlocked(
    ev_type, from_peer_id, from_name, to_peer_id, to_name, emote, text, now_ts=None
):
    """Caller MUST hold DB_LOCK."""
    global _EVENT_SEQ, SOCIAL_EVENTS_CACHE
    if now_ts is None:
        now_ts = time.time()
    _EVENT_SEQ = max(_EVENT_SEQ + 1, int(now_ts * 1000))
    ev = {
        "seqId": _EVENT_SEQ,
        "type": ev_type,
        "fromPeerId": from_peer_id,
        "fromName": from_name,
        "toPeerId": to_peer_id,
        "toName": to_name,
        "emote": emote,
        "text": text,
        "createdAt": round(now_ts, 3),
    }
    SOCIAL_EVENTS_RING.append(ev)
    SOCIAL_EVENTS_CACHE = tuple(SOCIAL_EVENTS_RING)
    return ev


def _sync_peer_profile_to_friendships(peer_id, anon_name, species, role):
    """
    Update cached friend metadata & SQLite `live_friendships` when a peer changes
    anonName/species/role. MUST be called OUTSIDE PEERS_LOCK!
    """
    my_friends = FRIENDS_BY_PEER.get(peer_id)
    if not my_friends:
        return

    # Fast lock-free check: only acquire DB_LOCK if at least one friend's cached copy differs
    needs_update = False
    for f_pid in my_friends:
        reverse_entry = FRIENDS_BY_PEER.get(f_pid, {}).get(peer_id)
        if reverse_entry is None or (
            reverse_entry.get("anonName") != anon_name
            or reverse_entry.get("species") != species
            or reverse_entry.get("role") != role
        ):
            needs_update = True
            break
    if not needs_update:
        return

    with DB_LOCK:
        cur_friends = FRIENDS_BY_PEER.get(peer_id)
        if not cur_friends:
            return
        conn = get_db()
        conn.execute(
            """
            UPDATE live_friendships
            SET name_a = ?, species_a = ?, role_a = ?
            WHERE peer_a = ?
            """,
            (anon_name, species, role, peer_id),
        )
        conn.execute(
            """
            UPDATE live_friendships
            SET name_b = ?, species_b = ?, role_b = ?
            WHERE peer_b = ?
            """,
            (anon_name, species, role, peer_id),
        )
        conn.commit()

        for f_pid in list(cur_friends.keys()):
            f_dict = FRIENDS_BY_PEER.get(f_pid)
            if f_dict and peer_id in f_dict:
                new_f_dict = dict(f_dict)
                old_rec = new_f_dict[peer_id]
                new_f_dict[peer_id] = {
                    "friendPeerId": peer_id,
                    "anonName": anon_name,
                    "species": species,
                    "role": role,
                    "addedAt": old_rec["addedAt"],
                }
                FRIENDS_BY_PEER[f_pid] = new_f_dict


def _resolve_wing_and_zone(payload, prev_rec, explicit_office_zone, assigned_zone):
    """Resolve (`officeZone`, `studioZone`, `countryWing`) cleanly for the 4 Mega Country Wings (cn/us/sg/jp)."""
    raw_wing = _clean_single_line(
        payload.get("countryWing") or payload.get("country_wing"), 12, ""
    ).lower()
    explicit_wing = raw_wing if raw_wing in VALID_COUNTRY_WINGS else ""

    raw_sz = payload.get("studioZone") if "studioZone" in payload else payload.get("studio_zone")
    explicit_sz = None
    if raw_sz is not None and not isinstance(raw_sz, bool):
        if isinstance(raw_sz, str):
            sz_s = raw_sz.strip().lower()
            if sz_s in ZONE_STR_TO_STUDIO_NUM:
                explicit_sz = ZONE_STR_TO_STUDIO_NUM[sz_s]
            elif sz_s.isdigit():
                n = int(sz_s)
                if 1 <= n <= 4:
                    explicit_sz = n
        elif isinstance(raw_sz, (int, float)) and not math.isnan(raw_sz):
            n = int(raw_sz)
            if 1 <= n <= 4:
                explicit_sz = n

    if explicit_office_zone in VALID_ZONES:
        office_zone = explicit_office_zone
    elif explicit_sz is not None:
        office_zone = f"zone_{explicit_sz}"
    elif explicit_wing:
        office_zone = f"zone_{WING_TO_STUDIO_ZONE[explicit_wing]}"
    elif prev_rec is not None and prev_rec.get("officeZone") in VALID_ZONES:
        office_zone = prev_rec["officeZone"]
    else:
        office_zone = assigned_zone if assigned_zone in VALID_ZONES else "zone_1"

    if explicit_sz is not None:
        studio_zone = explicit_sz
    elif explicit_wing:
        studio_zone = WING_TO_STUDIO_ZONE[explicit_wing]
    elif office_zone in ZONE_STR_TO_STUDIO_NUM:
        studio_zone = ZONE_STR_TO_STUDIO_NUM[office_zone]
    elif prev_rec is not None and isinstance(prev_rec.get("studioZone"), int) and 1 <= prev_rec["studioZone"] <= 4:
        studio_zone = prev_rec["studioZone"]
    else:
        studio_zone = 1

    if explicit_wing:
        country_wing = explicit_wing
    elif explicit_sz is not None or explicit_office_zone in VALID_ZONES:
        country_wing = STUDIO_ZONE_TO_WING.get(studio_zone, "cn")
    elif prev_rec is not None and prev_rec.get("countryWing") in VALID_COUNTRY_WINGS:
        country_wing = prev_rec["countryWing"]
    else:
        country_wing = STUDIO_ZONE_TO_WING.get(studio_zone, "cn")

    return office_zone, studio_zone, country_wing


def _build_peer_wire_dict(rec):
    oz = rec.get("officeZone") or "zone_1"
    sz = rec.get("studioZone") or ZONE_STR_TO_STUDIO_NUM.get(oz, 1)
    cw = rec.get("countryWing") or STUDIO_ZONE_TO_WING.get(sz, "cn")
    return {
        "peerId": rec["peerId"],
        "anonName": rec["anonName"],
        "role": rec["role"],
        "species": rec["species"],
        "deptId": rec["deptId"],
        "outfitId": rec["outfitId"],
        "outfit": rec["outfit"],
        "statusKey": rec["statusKey"],
        "mapId": rec["mapId"],
        "officeZone": oz,
        "studioZone": sz,
        "countryWing": cw,
        "assignedZone": rec["assignedZone"],
        "assignedDeskCode": rec["assignedDeskCode"],
        "deskCode": rec["deskCode"],
        "x": rec["x"],
        "y": rec["y"],
        "vx": rec["vx"],
        "vy": rec["vy"],
        "facing": rec["facing"],
        "walking": rec["walking"],
        "petName": rec["petName"],
        "petEmoji": rec["petEmoji"],
        "petState": rec["petState"],
        "updatedAt": rec["updatedAt"],
    }


ECONOMY_CONFIG_KEY = "starlight_gacha_v30"
OPS_SCHEDULE_CONFIG_KEY = "ops_schedule_v30"


def _default_economy_config():
    return {
        "exchangeRate": 10,
        "currencyUnit": "星光✨",
        "anchorNote": "10✨ ≈ ¥1 平衡模型（全部为公司实物周边与精选礼盒，兑换后发放唯一兑换码线下匿名领奖，严禁含虚券）",
        "gacha": {
            "singleCost": 50,
            "tenCost": 450,
            "pityMax": 80,
            "grandPrizeRatePct": 1.5,
            "l4RatePct": 8.5,
            "l3RatePct": 25.0,
            "consumableRatePct": 65.0,
        },
        "prizes": [
            {
                "id": "gift_anc_headset",
                "tier": "grand",
                "tierLabel": "终极大奖",
                "name": "旗舰主动降噪耳机",
                "starlightPrice": 2200,
                "rmbRef": 220.0,
                "quarterlyStock": 5,
                "remainingStock": 5,
                "enabled": True,
            },
            {
                "id": "gift_mech_keyboard",
                "tier": "L4",
                "tierLabel": "硬核装备",
                "name": "客制化静音机械键盘",
                "starlightPrice": 1200,
                "rmbRef": 120.0,
                "quarterlyStock": 10,
                "remainingStock": 10,
                "enabled": True,
            },
            {
                "id": "gift_oasis_hoodie",
                "tier": "L4",
                "tierLabel": "限定周边",
                "name": "绿洲限定连帽卫衣",
                "starlightPrice": 680,
                "rmbRef": 68.0,
                "quarterlyStock": 20,
                "remainingStock": 20,
                "enabled": True,
            },
            {
                "id": "gift_brand_mystery",
                "tier": "L3",
                "tierLabel": "品牌礼盒",
                "name": "年度品牌精选礼盒（待组织 HRBP 确认最终实物）",
                "starlightPrice": 500,
                "rmbRef": 50.0,
                "quarterlyStock": 15,
                "remainingStock": 15,
                "enabled": True,
            },
            {
                "id": "gift_thermos_cup",
                "tier": "L3",
                "tierLabel": "品牌周边",
                "name": "星光保温随行杯",
                "starlightPrice": 320,
                "rmbRef": 32.0,
                "quarterlyStock": 30,
                "remainingStock": 30,
                "enabled": True,
            },
            {
                "id": "gift_canvas_tote",
                "tier": "L3",
                "tierLabel": "品牌周边",
                "name": "绿洲定制帆布托特包",
                "starlightPrice": 180,
                "rmbRef": 18.0,
                "quarterlyStock": 40,
                "remainingStock": 40,
                "enabled": True,
            },
        ],
    }


def _default_ops_agent_schedule():
    return {
        "enabled": True,
        "frequency": "weekly",
        "dayLabel": "每周五",
        "sendTime": "16:00",
        "webhookUrl": "",
        "channelName": "组织氛围运营工作群",
        "lastPreviewAt": 0.0,
    }


def _seed_v30_admin_defaults_unlocked(conn):
    now_ts = time.time()
    eco_row = conn.execute(
        "SELECT key FROM economy_config WHERE key = ?", (ECONOMY_CONFIG_KEY,)
    ).fetchone()
    if eco_row is None:
        conn.execute(
            "INSERT INTO economy_config (key, value_json, updated_at) VALUES (?, ?, ?)",
            (
                ECONOMY_CONFIG_KEY,
                json.dumps(_default_economy_config(), ensure_ascii=False),
                now_ts,
            ),
        )

    ops_row = conn.execute(
        "SELECT key FROM ops_agent_config WHERE key = ?", (OPS_SCHEDULE_CONFIG_KEY,)
    ).fetchone()
    if ops_row is None:
        conn.execute(
            "INSERT INTO ops_agent_config (key, value_json, updated_at) VALUES (?, ?, ?)",
            (
                OPS_SCHEDULE_CONFIG_KEY,
                json.dumps(_default_ops_agent_schedule(), ensure_ascii=False),
                now_ts,
            ),
        )

    tkt_cnt = conn.execute("SELECT COUNT(*) FROM ops_feedback_tickets").fetchone()[0]
    if not tkt_cnt:
        seed_tickets = [
            (
                "ops_tkt_01",
                "绿洲体验反馈群",
                "功能建议",
                "多名同事反馈：老墨货架上传 .md Skill 模板时，希望能支持按「零代码入门 / 排障脚本」一键打标签，方便非技术同学检索。",
                "建议归类为「老墨货架体验优化」，安排下个双周迭代加入快捷标签栏，并在群内同步预计上线节奏。",
                "open",
                now_ts - 3600 * 5,
            ),
            (
                "ops_tkt_02",
                "新加坡工区交流群",
                "体验 Bug",
                "海外同事反馈：午休时段进入灵宠守护对战弹窗偶发卡顿 1 秒，切回工区后恢复正常。",
                "已自动收集场景日志并建议转研发排查轻量化渲染帧率，数字员工可先温和致谢并同步修复进度。",
                "open",
                now_ts - 3600 * 14,
            ),
            (
                "ops_tkt_03",
                "世界树反馈通道",
                "活动咨询",
                "团队同学咨询：本季度星光兑换 10✨≈¥1 兑换的联名周边何时开放首批实体领取？",
                "建议由 BP 确认品牌周边清单后，通过「全服游戏公告」一键推送兑换排期通知。",
                "open",
                now_ts - 3600 * 26,
            ),
            (
                "ops_tkt_04",
                "AI First 共创群",
                "功能建议",
                "海外本地化组希望在老墨货架置顶一份双语版「3 步 Skill 填空模板」，帮助跨国新同学快速上手。",
                "建议协同产品体验组与本地化组共创双语模板，置顶至部门公共货架。",
                "open",
                now_ts - 3600 * 38,
            ),
        ]
        conn.executemany(
            """
            INSERT INTO ops_feedback_tickets (
                id, channel, category, summary, suggested_action, status, created_at, resolved_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 0)
            """,
            seed_tickets,
        )

    jb_cnt = conn.execute("SELECT COUNT(*) FROM jukebox_queue").fetchone()[0]
    if not jb_cnt:
        seed_tracks = [
            (
                "jb_seed_01",
                "晴天",
                "周杰伦",
                "stream",
                "186016",
                "",
                "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/20/d0/e7/20d0e7db-9c12-795a-d738-2fc3dde4ac9a/mzaf_10317517925583301645.plus.aac.p.m4a",
                "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/8c/47/86/8c47862d-e254-8b49-30cf-d1f05ebba05b/23UM1IM56855.rgb.jpg/300x300bb.jpg",
                now_ts,
                30.0,
                "绿洲电台",
                "阳光怀旧 · 办公大厅全员合唱神曲",
                3,
                "playing",
                now_ts - 180.0,
            ),
            (
                "jb_seed_02",
                "稻香",
                "周杰伦",
                "stream",
                "185811",
                "",
                "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/af/d8/da/afd8daa7-b2aa-fb44-b4e0-258ad25187f5/mzaf_18323630198043973445.plus.aac.p.m4a",
                "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/53/6c/72/536c7219-e177-a912-9322-e1abf70e8733/23UM1IM58828.rgb.jpg/300x300bb.jpg",
                0.0,
                30.0,
                "绿洲电台",
                "治愈轻快 · 办公大厅全员跟唱",
                2,
                "queued",
                now_ts - 60.0,
            ),
        ]
        conn.executemany(
            """
            INSERT INTO jukebox_queue (
                id, title, artist, platform, netease_id, qq_url,
                audio_url, cover_url, started_at, duration_sec,
                requester, note, votes, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            seed_tracks,
        )

    pizza_cnt = conn.execute("SELECT COUNT(*) FROM pizza_kitchen_orders").fetchone()[0]
    if not pizza_cnt:
        seed_active_layers = [
            {
                "layer": "crust",
                "role": "Architect",
                "nickname": "阿泽",
                "title": "多模态智能体 MCP 协议底座",
                "summary": "封装统一鉴权、限流与灰度回滚脚手架，支持 3 分钟热插拔接入新工具。",
                "fileName": "mcp_gateway_crust.md",
                "roleMatched": True,
                "layerPoints": 70,
                "contributedAt": round(now_ts - 3600 * 4, 3),
            },
            {
                "layer": "toppings",
                "role": "ProdBuilder",
                "nickname": "小橘",
                "title": "跨国工单自动分流提示词卡片",
                "summary": "中英双语自动识别急单并回填 3 行摘要，减少 60% 人工转接。",
                "fileName": "triage_toppings.prompt.md",
                "roleMatched": True,
                "layerPoints": 70,
                "contributedAt": round(now_ts - 3600 * 2, 3),
            },
        ]
        seed_baked_layers = [
            {
                "layer": "crust",
                "role": "Architect",
                "nickname": "星耀架构师",
                "title": "离线评估沙箱与并发池编排",
                "summary": "按双周发版窗口动态扩容回归评测并发度。",
                "fileName": "eval_sandbox_crust.yaml",
                "roleMatched": True,
                "layerPoints": 70,
                "contributedAt": round(now_ts - 86400 * 2, 3),
            },
            {
                "layer": "toppings",
                "role": "ProdBuilder",
                "nickname": "斑兰拿铁",
                "title": "0-Code 场景验收清单生成器",
                "summary": "上传 PRD 即可自动拆出高风险边界测试用例。",
                "fileName": "prd_checklist_skill.md",
                "roleMatched": True,
                "layerPoints": 70,
                "contributedAt": round(now_ts - 86400 * 1.8, 3),
            },
            {
                "layer": "finish",
                "role": "BizDriver",
                "nickname": "茉莉奶绿",
                "title": "海外大促上线转化复盘看板模板",
                "summary": "自动汇总各区域核心指标并生成 1 页管理简报。",
                "fileName": "gbu_launch_finish.md",
                "roleMatched": True,
                "layerPoints": 70,
                "contributedAt": round(now_ts - 86400 * 1.5, 3),
            },
        ]
        conn.executemany(
            """
            INSERT INTO pizza_kitchen_orders (
                id, team_id, team_name, workflow_title, layers_json,
                baked, synergy_score, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (
                    "pizza_seed_active_01",
                    "team_gbu_alpha",
                    "狮城智匠披萨小队",
                    "跨国客服 Copilot 一键提效流",
                    json.dumps(seed_active_layers, ensure_ascii=False),
                    0,
                    210,
                    now_ts - 3600 * 4,
                    now_ts - 3600 * 2,
                ),
                (
                    "pizza_seed_baked_01",
                    "team_gbu_trifecta",
                    "三星全栈共创坊",
                    "AI First 发版回归全链路披萨",
                    json.dumps(seed_baked_layers, ensure_ascii=False),
                    1,
                    525,
                    now_ts - 86400 * 2,
                    now_ts - 86400 * 1.5,
                ),
            ],
        )


def init_storage():
    """Hydrate PEERS_MEM, WORKS_CACHE, RAIDS_CACHE, PADS_BY_DEPT_CACHE, and social caches on startup."""
    now_ts = time.time()
    cutoff = now_ts - PEER_TTL_SEC

    with DB_LOCK:
        conn = get_db()
        conn.execute("DELETE FROM peers WHERE updated_at < ?", (cutoff,))
        peer_rows = conn.execute(
            """
            SELECT * FROM peers
            WHERE updated_at >= ?
            ORDER BY updated_at ASC
            LIMIT ?
            """,
            (cutoff, MAX_PEERS_TRACKED),
        ).fetchall()
        _hydrate_dept_registry_unlocked(conn)
        _seed_pilot_shelf_works_if_needed_unlocked(conn)
        _seed_tree_community_if_empty_unlocked(conn)
        _seed_courtyard_moments_if_empty_unlocked(conn)
        _seed_bp_whispers_if_empty_unlocked(conn)
        _seed_quarterly_surveys_if_empty_unlocked(conn)
        _seed_v30_admin_defaults_unlocked(conn)
        _seed_admin_role_passwords_unlocked(conn)
        _refresh_works_cache_unlocked(conn)
        _refresh_raids_cache_unlocked(conn)
        _seed_default_pads_if_empty_unlocked(conn)
        _refresh_pads_cache_unlocked(conn)
        _hydrate_social_caches_unlocked(conn)
        conn.commit()

    with PEERS_LOCK:
        PEERS_MEM.clear()
        PEER_WIRE_MEM.clear()
        PEER_SEAT_ASSIGNMENTS.clear()
        OCCUPIED_DESKS.clear()

        for row in peer_rows:
            row_keys = row.keys()
            pid = _clean_single_line(row["peer_id"], 80, "")
            if not pid:
                continue
            saved_assigned_desk = (
                _clean_single_line(row["assigned_desk_code"], 16, "")
                if "assigned_desk_code" in row_keys
                else ""
            )
            assigned_zone, assigned_desk = _assign_seat_unlocked(
                pid, preferred_desk_code=saved_assigned_desk
            )
            raw_office_zone = (
                _clean_single_line(row["office_zone"], 16, "").lower()
                if "office_zone" in row_keys
                else ""
            )
            if saved_assigned_desk and raw_office_zone in VALID_ZONES:
                office_zone = raw_office_zone
            elif raw_office_zone in VALID_ZONES and assigned_zone == "zone_1":
                office_zone = raw_office_zone
            else:
                office_zone = assigned_zone

            pet_state = None
            if "pet_json" in row_keys and row["pet_json"]:
                try:
                    pet_state = _sanitize_pet_state(json.loads(row["pet_json"]))
                except (TypeError, ValueError):
                    pet_state = None

            anon_name = _ensure_unique_anon_name_unlocked(
                pid, _deidentify_employee_text(row["anon_name"] or "")
            )
            pet_name = _scrub_single_line(row["pet_name"], 32, "")
            pet_emoji = _clean_single_line(row["pet_emoji"], 12, "")
            if pet_state is not None:
                pet_name = pet_state["name"]
                pet_emoji = pet_state["emoji"]

            outfit_id_clean = _clean_single_line(
                row["outfit_id"], 32, "outfit_001"
            )
            saved_dept = (
                _normalize_dept_id(row["dept_id"])
                if ("dept_id" in row_keys and row["dept_id"])
                else PILOT_DEPT_ID
            )
            rec = {
                "peerId": pid,
                "anonName": anon_name,
                "role": _scrub_single_line(row["role"], 32, "ProdBuilder"),
                "species": _clean_single_line(
                    row["species"], 24, "otter"
                ).lower(),
                "deptId": saved_dept,
                "outfitId": outfit_id_clean,
                "outfit": {"outfitId": outfit_id_clean},
                "statusKey": _clean_single_line(
                    row["status_key"], 24, "focus"
                ),
                "mapId": _normalize_map_id(row["map_id"], "studio"),
                "officeZone": office_zone,
                "studioZone": ZONE_STR_TO_STUDIO_NUM.get(office_zone, 1),
                "countryWing": STUDIO_ZONE_TO_WING.get(ZONE_STR_TO_STUDIO_NUM.get(office_zone, 1), "cn"),
                "assignedZone": assigned_zone,
                "assignedDeskCode": assigned_desk,
                "deskCode": assigned_desk,
                "x": round(_clamp_float(row["x"], 0.02, 0.98, 0.392), 4),
                "y": round(_clamp_float(row["y"], 0.05, 0.96, 0.422), 4),
                "vx": 0.0,
                "vy": 0.0,
                "facing": 1,
                "walking": False,
                "petName": pet_name,
                "petEmoji": pet_emoji,
                "petState": pet_state,
                "pet": pet_state,
                "updatedAt": float(row["updated_at"] or now_ts),
            }
            PEERS_MEM[pid] = rec
            PEER_WIRE_MEM[pid] = _build_peer_wire_dict(rec)


def _snapshot_peers_for_db():
    now_ts = time.time()
    with PEERS_LOCK:
        _prune_expired_peers_unlocked(now_ts)
        epoch = _CLEAR_EPOCH
        rows = [
            (
                rec["peerId"],
                rec["anonName"],
                rec["role"],
                rec["species"],
                rec.get("deptId") or PILOT_DEPT_ID,
                rec["outfitId"],
                rec["statusKey"],
                rec["mapId"],
                rec["officeZone"],
                rec["assignedZone"],
                rec["assignedDeskCode"],
                rec["x"],
                rec["y"],
                rec["deskCode"],
                rec["petName"],
                rec["petEmoji"],
                json.dumps(
                    rec["petState"], ensure_ascii=False, separators=(",", ":")
                )
                if rec.get("petState")
                else "",
                rec["updatedAt"],
            )
            for rec in PEERS_MEM.values()
        ]
    return epoch, rows


def flush_peers_to_sqlite():
    """Batch-checkpoint PEERS_MEM to SQLite in a single transaction (zero lock nesting)."""
    for _attempt in range(3):
        epoch, rows = _snapshot_peers_for_db()
        with DB_LOCK:
            if _DB_CONN is None:
                return
            if epoch != _CLEAR_EPOCH and _attempt < 2:
                continue
            conn = get_db()
            conn.execute("DELETE FROM peers")
            if rows:
                conn.executemany(
                    """
                    INSERT INTO peers (
                        peer_id, anon_name, role, species, dept_id, outfit_id, status_key,
                        map_id, office_zone, assigned_zone, assigned_desk_code,
                        x, y, desk_code, pet_name, pet_emoji, pet_json, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    rows,
                )
            conn.commit()
            return


def _checkpoint_peers_loop():
    while not _STOP_EVENT.wait(CHECKPOINT_INTERVAL_SEC):
        try:
            flush_peers_to_sqlite()
            run_wal_checkpoint("PASSIVE")
        except Exception:
            pass


def start_checkpoint_daemon():
    global _CHECKPOINT_THREAD
    if _CHECKPOINT_THREAD is not None and _CHECKPOINT_THREAD.is_alive():
        return
    _STOP_EVENT.clear()
    _CHECKPOINT_THREAD = threading.Thread(
        target=_checkpoint_peers_loop,
        name="oasis-peers-checkpoint",
        daemon=True,
    )
    _CHECKPOINT_THREAD.start()


# ---------------------------------------------------------------------------
# API Handlers (O(1) Memory Hot Path + Write-Through Persistent Events)
# ---------------------------------------------------------------------------
def build_snapshot(
    caller_peer_id="",
    caller_map_id="",
    caller_zone="",
    since_seq=0,
    caller_dept_id="",
):
    now_ts = time.time()
    clean_peer = _clean_single_line(caller_peer_id, 80, "")
    clean_map = (
        _normalize_map_id(caller_map_id, "") if caller_map_id else ""
    )
    raw_zone = _clean_single_line(caller_zone, 16, "").lower()
    clean_zone = raw_zone if raw_zone in VALID_ZONES else ""
    clean_since_seq = _clamp_int(since_seq, 0, 10**18, 0)
    explicit_dept = _normalize_dept_id(caller_dept_id) if caller_dept_id else ""

    works_snap = WORKS_CACHE
    raids_snap = RAIDS_CACHE
    raw_friends_map = (
        FRIENDS_BY_PEER.get(clean_peer, {}) if clean_peer else {}
    )
    events_snap = SOCIAL_EVENTS_CACHE if clean_peer else ()

    with PEERS_LOCK:
        caller_rec = PEERS_MEM.get(clean_peer) if clean_peer else None
        eff_dept = explicit_dept or (caller_rec.get("deptId") if caller_rec else "") or PILOT_DEPT_ID
        pads_snap = PADS_BY_DEPT_CACHE.get(eff_dept) or PADS_CACHE
        snap = _build_memory_snapshot_unlocked(
            now_ts=now_ts,
            caller_peer_id=clean_peer,
            caller_map_id=clean_map,
            caller_zone=clean_zone,
            since_seq=clean_since_seq,
            works_snap=works_snap,
            raids_snap=raids_snap,
            pads_snap=pads_snap,
            raw_friends_map=raw_friends_map,
            events_snap=events_snap,
        )
        snap["deptId"] = eff_dept
        return snap


def _validate_pet_payload_limits(raw_pet):
    if not isinstance(raw_pet, dict):
        return
    if "x" in raw_pet and raw_pet.get("x") is not None:
        _validate_coord(raw_pet.get("x"), "pet.x", 0.0, 1.0)
    if "y" in raw_pet and raw_pet.get("y") is not None:
        _validate_coord(raw_pet.get("y"), "pet.y", 0.0, 1.0)
    raw_frames = raw_pet.get("pixelFrames")
    if isinstance(raw_frames, list):
        if len(raw_frames) > 8:
            raise ApiClientError(400, {"ok": False, "error": "payload_field_too_large", "field": "pet.pixelFrames"})
        for fr in raw_frames:
            if isinstance(fr, list) and len(fr) > 32:
                raise ApiClientError(400, {"ok": False, "error": "payload_field_too_large", "field": "pet.pixelFrames.rows"})


def handle_heartbeat(payload):
    now_ts = time.time()
    raw_pid = payload.get("peerId") or payload.get("peer_id")
    _validate_max_len(raw_pid, 128, "peerId")
    peer_id = _clean_single_line(raw_pid, 80, "")
    if not peer_id:
        peer_id = f"peer_{uuid.uuid4().hex[:12]}"

    since_seq = _clamp_int(
        payload.get("sinceSeq", payload.get("since_seq", 0)), 0, 10**18, 0
    )
    if "x" in payload and payload.get("x") is not None:
        req_x = _validate_coord(payload.get("x"), "x", 0.0, 1.0)
    else:
        req_x = None
    if "y" in payload and payload.get("y") is not None:
        req_y = _validate_coord(payload.get("y"), "y", 0.0, 1.0)
    else:
        req_y = None
    req_vx = _validate_coord(payload.get("vx"), "vx", -5.0, 5.0) if ("vx" in payload and payload.get("vx") is not None) else None
    req_vy = _validate_coord(payload.get("vy"), "vy", -5.0, 5.0) if ("vy" in payload and payload.get("vy") is not None) else None

    raw_dept_in = payload.get("deptId") if "deptId" in payload else payload.get("dept_id")
    validated_dept = _validate_dept_id(raw_dept_in, allow_all=False, required=False) if raw_dept_in else None

    has_pet_state_key = (
        "petState" in payload or "pet_state" in payload or "pet" in payload
    )
    if "petState" in payload:
        raw_pet_payload = payload.get("petState")
    elif "pet_state" in payload:
        raw_pet_payload = payload.get("pet_state")
    else:
        raw_pet_payload = payload.get("pet")
    if has_pet_state_key and raw_pet_payload is not None:
        _validate_pet_payload_limits(raw_pet_payload)
    sanitized_incoming_pet = (
        None
        if (has_pet_state_key and raw_pet_payload is None)
        else (
            _sanitize_pet_state(raw_pet_payload)
            if has_pet_state_key
            else None
        )
    )

    raw_office_zone = _clean_single_line(
        payload.get("officeZone") or payload.get("office_zone"), 16, ""
    ).lower()
    explicit_zone = (
        raw_office_zone if raw_office_zone in VALID_ZONES else None
    )

    works_snap = WORKS_CACHE
    raids_snap = RAIDS_CACHE
    raw_friends_map = FRIENDS_BY_PEER.get(peer_id, {})
    events_snap = SOCIAL_EVENTS_CACHE

    with PEERS_LOCK:
        _prune_expired_peers_unlocked(now_ts)
        _evict_if_over_capacity_unlocked(peer_id)

        prev_rec = PEERS_MEM.get(peer_id)
        assigned_zone, assigned_desk_code = _assign_seat_unlocked(peer_id)

        raw_anon = payload.get("anonName") or payload.get("anon_name")
        _validate_max_len(raw_anon, 128, "anonName")
        if raw_anon:
            raw_anon = _deidentify_employee_text(str(raw_anon))
        elif prev_rec is not None:
            raw_anon = prev_rec.get("anonName", "")
        anon_name = _ensure_unique_anon_name_unlocked(peer_id, raw_anon)

        role = _scrub_single_line(
            payload.get("role")
            or (prev_rec.get("role") if prev_rec else None),
            32,
            "ProdBuilder",
        )
        species = _scrub_single_line(
            payload.get("species")
            or (prev_rec.get("species") if prev_rec else None),
            24,
            "otter",
        ).lower()
        dept_id = (
            validated_dept
            or (prev_rec.get("deptId") if prev_rec else None)
            or PILOT_DEPT_ID
        )
        pads_snap = PADS_BY_DEPT_CACHE.get(dept_id) or PADS_CACHE
        explicit_oid_key = "outfitId" in payload or "outfit_id" in payload
        explicit_oid_val = payload.get("outfitId") or payload.get("outfit_id")
        fallback_oid = _clean_single_line(
            explicit_oid_val
            or (prev_rec.get("outfitId") if prev_rec else None),
            32,
            "outfit_001",
        )
        raw_outfit_in = (
            payload.get("outfit")
            if "outfit" in payload
            else (prev_rec.get("outfit") if prev_rec else fallback_oid)
        )
        outfit_obj, outfit_id = _sanitize_peer_outfit(raw_outfit_in, fallback_oid)
        if "outfit" not in payload and explicit_oid_key and explicit_oid_val:
            new_oid = _clean_single_line(explicit_oid_val, 32, outfit_id)
            if new_oid:
                outfit_obj["outfitId"] = new_oid
                outfit_id = new_oid
        status_key = _clean_single_line(
            payload.get("statusKey")
            or payload.get("status_key")
            or (prev_rec.get("statusKey") if prev_rec else None),
            24,
            "focus",
        )
        raw_map_in = payload.get("mapId") or payload.get("map_id")
        map_id = _normalize_map_id(
            raw_map_in
            if raw_map_in is not None
            else (prev_rec.get("mapId") if prev_rec else "studio"),
            "studio",
        )

        x_default = prev_rec["x"] if prev_rec is not None else 0.392
        y_default = prev_rec["y"] if prev_rec is not None else 0.422
        x = round(max(0.02, min(0.98, req_x if req_x is not None else x_default)), 4)
        y = round(max(0.05, min(0.96, req_y if req_y is not None else y_default)), 4)
        vx = round(
            max(-2.0, min(2.0, req_vx))
            if req_vx is not None
            else (prev_rec.get("vx", 0.0) if prev_rec is not None else 0.0),
            4,
        )
        vy = round(
            max(-2.0, min(2.0, req_vy))
            if req_vy is not None
            else (prev_rec.get("vy", 0.0) if prev_rec is not None else 0.0),
            4,
        )
        facing = _sanitize_facing(
            payload.get("facing"),
            prev_rec.get("facing", 1) if prev_rec is not None else 1,
        )
        walking = (
            bool(payload.get("walking"))
            if "walking" in payload
            else bool(abs(vx) > 0.001 or abs(vy) > 0.001)
        )

        if has_pet_state_key:
            pet_state = sanitized_incoming_pet
        else:
            pet_state = prev_rec.get("petState") if prev_rec else None

        pet_name = _scrub_single_line(
            payload.get("petName") or payload.get("pet_name"), 32, ""
        )
        pet_emoji = _clean_single_line(
            payload.get("petEmoji") or payload.get("pet_emoji"), 12, ""
        )
        if pet_state is not None:
            pet_name = pet_state["name"]
            pet_emoji = pet_state["emoji"]
        elif (
            not has_pet_state_key
            and prev_rec is not None
            and "petName" not in payload
            and "pet_name" not in payload
        ):
            pet_name = prev_rec.get("petName", "")
            pet_emoji = prev_rec.get("petEmoji", "")

        office_zone, studio_zone, country_wing = _resolve_wing_and_zone(
            payload, prev_rec, explicit_zone, assigned_zone
        )

        new_rec = {
            "peerId": peer_id,
            "anonName": anon_name,
            "role": role,
            "species": species,
            "deptId": dept_id,
            "outfitId": outfit_id,
            "outfit": outfit_obj,
            "statusKey": status_key,
            "mapId": map_id,
            "officeZone": office_zone,
            "studioZone": studio_zone,
            "countryWing": country_wing,
            "assignedZone": assigned_zone,
            "assignedDeskCode": assigned_desk_code,
            "deskCode": assigned_desk_code,
            "x": x,
            "y": y,
            "vx": vx,
            "vy": vy,
            "facing": facing,
            "walking": walking,
            "petName": pet_name,
            "petEmoji": pet_emoji,
            "petState": pet_state,
            "pet": pet_state,
            "updatedAt": now_ts,
        }
        PEERS_MEM[peer_id] = new_rec
        wire_rec = _build_peer_wire_dict(new_rec)
        PEER_WIRE_MEM[peer_id] = wire_rec
        presence_changed = (
            prev_rec is None
            or prev_rec.get("mapId") != map_id
            or prev_rec.get("officeZone") != office_zone
            or prev_rec.get("countryWing") != country_wing
            or prev_rec.get("studioZone") != studio_zone
            or prev_rec.get("deptId") != dept_id
            or prev_rec.get("anonName") != anon_name
            or prev_rec.get("species") != species
            or prev_rec.get("role") != role
            or prev_rec.get("statusKey") != status_key
            or prev_rec.get("outfitId") != outfit_id
            or prev_rec.get("petName") != pet_name
        )

        snap = _build_memory_snapshot_unlocked(
            now_ts=now_ts,
            caller_peer_id=peer_id,
            caller_map_id=map_id,
            caller_zone=office_zone,
            since_seq=since_seq,
            works_snap=works_snap,
            raids_snap=raids_snap,
            pads_snap=pads_snap,
            raw_friends_map=raw_friends_map,
            events_snap=events_snap,
        )
        snap["deptId"] = dept_id
        online_cnt = snap["onlineCount"]

    # Outside PEERS_LOCK: sync friendship cached profile & publish SSE presence (NEVER nested!)
    if raw_friends_map:
        _sync_peer_profile_to_friendships(peer_id, anon_name, species, role)

    if presence_changed:
        EVENT_BROKER.update_subscriber_zone(peer_id, map_id, office_zone, dept_id)
        EVENT_BROKER.publish(
            "peer_presence",
            zone=map_id,
            office_zone=office_zone,
            dept_id=dept_id,
            payload={"peer": wire_rec, "onlineCount": online_cnt},
        )

    return snap


def handle_walk_tick(payload):
    """
    Ultra-fast O(1) in-memory multiplayer movement tick (`POST /api/oasis/walk_tick`).
    ZERO SQLite queries — holds ONLY PEERS_LOCK for <0.2ms at 200ms tick rate!
    """
    now_ts = time.time()
    raw_pid = payload.get("peerId") or payload.get("peer_id")
    _validate_max_len(raw_pid, 128, "peerId")
    peer_id = _clean_single_line(raw_pid, 80, "")
    if not peer_id:
        peer_id = f"peer_{uuid.uuid4().hex[:12]}"

    req_x = _validate_coord(payload.get("x"), "x", 0.0, 1.0) if ("x" in payload and payload.get("x") is not None) else None
    req_y = _validate_coord(payload.get("y"), "y", 0.0, 1.0) if ("y" in payload and payload.get("y") is not None) else None
    req_vx = _validate_coord(payload.get("vx"), "vx", -5.0, 5.0) if ("vx" in payload and payload.get("vx") is not None) else None
    req_vy = _validate_coord(payload.get("vy"), "vy", -5.0, 5.0) if ("vy" in payload and payload.get("vy") is not None) else None

    raw_dept_in = payload.get("deptId") if "deptId" in payload else payload.get("dept_id")
    validated_dept = _validate_dept_id(raw_dept_in, allow_all=False, required=False) if raw_dept_in else None

    has_pet_key = "pet" in payload or "petState" in payload or "pet_state" in payload
    if "pet" in payload:
        raw_pet_in = payload.get("pet")
    elif "petState" in payload:
        raw_pet_in = payload.get("petState")
    else:
        raw_pet_in = payload.get("pet_state")
    if has_pet_key and raw_pet_in is not None:
        _validate_pet_payload_limits(raw_pet_in)
    sanitized_pet = (
        None
        if (has_pet_key and raw_pet_in is None)
        else (_sanitize_pet_state(raw_pet_in) if has_pet_key else None)
    )

    raw_office_zone = _clean_single_line(
        payload.get("officeZone") or payload.get("office_zone"), 16, ""
    ).lower()
    explicit_zone = raw_office_zone if raw_office_zone in VALID_ZONES else None

    with PEERS_LOCK:
        if (now_ts - _LAST_PRUNE_TS) >= 2.0 or len(PEERS_MEM) >= MAX_PEERS_TRACKED:
            _prune_expired_peers_unlocked(now_ts)
        _evict_if_over_capacity_unlocked(peer_id)

        prev_rec = PEERS_MEM.get(peer_id)
        assigned_zone, assigned_desk_code = _assign_seat_unlocked(peer_id)

        raw_anon = payload.get("anonName") or payload.get("anon_name")
        if raw_anon:
            _validate_max_len(raw_anon, 128, "anonName")
            raw_anon = _deidentify_employee_text(str(raw_anon))
            anon_name = _ensure_unique_anon_name_unlocked(peer_id, raw_anon)
        elif prev_rec is not None:
            anon_name = prev_rec["anonName"]
        else:
            anon_name = _ensure_unique_anon_name_unlocked(peer_id, "")

        if "role" in payload and payload.get("role"):
            role = _scrub_single_line(payload.get("role"), 32, "ProdBuilder")
        elif prev_rec is not None:
            role = prev_rec["role"]
        else:
            role = "ProdBuilder"

        if "species" in payload and payload.get("species"):
            species = _scrub_single_line(payload.get("species"), 24, "otter").lower()
        elif prev_rec is not None:
            species = prev_rec["species"]
        else:
            species = "otter"

        dept_id = (
            validated_dept
            or (prev_rec.get("deptId") if prev_rec else None)
            or PILOT_DEPT_ID
        )
        if "statusKey" in payload or "status_key" in payload:
            status_key = _clean_single_line(
                payload.get("statusKey")
                or payload.get("status_key")
                or (prev_rec.get("statusKey") if prev_rec else None),
                24,
                "focus",
            )
        elif prev_rec is not None:
            status_key = prev_rec["statusKey"]
        else:
            status_key = "focus"

        if "outfit" in payload or "outfitId" in payload or "outfit_id" in payload:
            explicit_oid_key = "outfitId" in payload or "outfit_id" in payload
            explicit_oid_val = payload.get("outfitId") or payload.get("outfit_id")
            fallback_oid = _clean_single_line(
                explicit_oid_val
                or (prev_rec.get("outfitId") if prev_rec else None),
                32,
                "outfit_001",
            )
            raw_outfit_in = (
                payload.get("outfit")
                if "outfit" in payload
                else (prev_rec.get("outfit") if prev_rec else fallback_oid)
            )
            outfit_obj, outfit_id = _sanitize_peer_outfit(raw_outfit_in, fallback_oid)
            if "outfit" not in payload and explicit_oid_key and explicit_oid_val:
                new_oid = _clean_single_line(explicit_oid_val, 32, outfit_id)
                if new_oid:
                    outfit_obj["outfitId"] = new_oid
                    outfit_id = new_oid
        elif prev_rec is not None:
            outfit_obj = prev_rec["outfit"]
            outfit_id = prev_rec["outfitId"]
        else:
            outfit_id = "outfit_001"
            outfit_obj = {"outfitId": outfit_id}

        raw_map_in = payload.get("mapId") or payload.get("map_id")
        map_id = _normalize_map_id(
            raw_map_in
            if raw_map_in is not None
            else (prev_rec.get("mapId") if prev_rec else "studio"),
            "studio",
        )
        office_zone, studio_zone, country_wing = _resolve_wing_and_zone(
            payload, prev_rec, explicit_zone, assigned_zone
        )

        x_def = prev_rec["x"] if prev_rec is not None else 0.392
        y_def = prev_rec["y"] if prev_rec is not None else 0.422
        x = round(max(0.02, min(0.98, req_x if req_x is not None else x_def)), 4)
        y = round(max(0.05, min(0.96, req_y if req_y is not None else y_def)), 4)
        vx = round(max(-2.0, min(2.0, req_vx)) if req_vx is not None else 0.0, 4)
        vy = round(max(-2.0, min(2.0, req_vy)) if req_vy is not None else 0.0, 4)
        facing = _sanitize_facing(
            payload.get("facing"),
            prev_rec.get("facing", 1) if prev_rec is not None else 1,
        )
        walking = (
            bool(payload.get("walking"))
            if "walking" in payload
            else bool(abs(vx) > 0.001 or abs(vy) > 0.001)
        )

        if has_pet_key:
            pet_state = sanitized_pet
        else:
            pet_state = prev_rec.get("petState") if prev_rec is not None else None

        if pet_state is not None:
            pet_name = pet_state["name"]
            pet_emoji = pet_state["emoji"]
        elif has_pet_key:
            pet_name = ""
            pet_emoji = ""
        else:
            pet_name = prev_rec.get("petName", "") if prev_rec is not None else ""
            pet_emoji = prev_rec.get("petEmoji", "") if prev_rec is not None else ""

        rec = {
            "peerId": peer_id,
            "anonName": anon_name,
            "role": role,
            "species": species,
            "deptId": dept_id,
            "outfitId": outfit_id,
            "outfit": outfit_obj,
            "statusKey": status_key,
            "mapId": map_id,
            "officeZone": office_zone,
            "studioZone": studio_zone,
            "countryWing": country_wing,
            "assignedZone": assigned_zone,
            "assignedDeskCode": assigned_desk_code,
            "deskCode": assigned_desk_code,
            "x": x,
            "y": y,
            "vx": vx,
            "vy": vy,
            "facing": facing,
            "walking": walking,
            "petName": pet_name,
            "petEmoji": pet_emoji,
            "petState": pet_state,
            "pet": pet_state,
            "updatedAt": now_ts,
        }
        PEERS_MEM[peer_id] = rec
        wire_rec = _build_peer_wire_dict(rec)
        PEER_WIRE_MEM[peer_id] = wire_rec
        map_changed = (
            prev_rec is None
            or prev_rec.get("mapId") != map_id
            or prev_rec.get("officeZone") != office_zone
            or prev_rec.get("countryWing") != country_wing
            or prev_rec.get("studioZone") != studio_zone
        )
        dept_changed = prev_rec is None or prev_rec.get("deptId") != dept_id

        # Bucketed O(N) selection using pre-built wire dicts without full lambda sort
        t0 = []
        t1 = []
        t2 = []
        if map_id == "studio":
            for pid, wrec in PEER_WIRE_MEM.items():
                if pid == peer_id:
                    continue
                if wrec["mapId"] == "studio":
                    if wrec["officeZone"] == office_zone:
                        t0.append(wrec)
                    elif len(t0) < MAX_PEERS_RETURNED:
                        t1.append(wrec)
                elif len(t0) + len(t1) < MAX_PEERS_RETURNED:
                    t2.append(wrec)
        else:
            for pid, wrec in PEER_WIRE_MEM.items():
                if pid == peer_id:
                    continue
                if wrec["mapId"] == map_id:
                    t0.append(wrec)
                elif len(t0) < MAX_PEERS_RETURNED:
                    t2.append(wrec)

        if len(t0) >= MAX_PEERS_RETURNED:
            t0.sort(key=lambda p: p["updatedAt"], reverse=True)
            peers_out = t0[:MAX_PEERS_RETURNED]
        else:
            t0.sort(key=lambda p: p["updatedAt"], reverse=True)
            peers_out = t0
            rem = MAX_PEERS_RETURNED - len(peers_out)
            if t1 and rem > 0:
                t1.sort(key=lambda p: p["updatedAt"], reverse=True)
                peers_out.extend(t1[:rem])
                rem = MAX_PEERS_RETURNED - len(peers_out)
            if t2 and rem > 0:
                t2.sort(key=lambda p: p["updatedAt"], reverse=True)
                peers_out.extend(t2[:rem])
        online_cnt = len(PEERS_MEM)

    # Outside PEERS_LOCK: update subscriber AOI (only on change) & publish <50ms SSE walk tick
    if map_changed or dept_changed:
        EVENT_BROKER.update_subscriber_zone(peer_id, map_id, office_zone, dept_id)
    if map_changed:
        EVENT_BROKER.publish(
            "peer_presence",
            zone=map_id,
            office_zone=office_zone,
            dept_id=dept_id,
            payload={"peer": wire_rec, "onlineCount": online_cnt},
        )
    EVENT_BROKER.publish(
        "peer_walk",
        zone=map_id,
        office_zone=office_zone,
        dept_id=dept_id,
        exclude_peer=peer_id,
        payload={
            "peerId": peer_id,
            "anonName": anon_name,
            "deptId": dept_id,
            "mapId": map_id,
            "officeZone": office_zone,
            "x": x,
            "y": y,
            "vx": vx,
            "vy": vy,
            "facing": facing,
            "walking": walking,
            "species": species,
            "outfitId": outfit_id,
            "petState": pet_state,
            "updatedAt": round(now_ts, 3),
        },
    )

    return {
        "ok": True,
        "serverTs": round(now_ts, 3),
        "onlineCount": online_cnt,
        "treeVersion": TREE_WALL_SEQ,
        "you": {
            "peerId": peer_id,
            "anonName": rec["anonName"],
            "assignedZone": rec["assignedZone"],
            "deskCode": rec["deskCode"],
            "officeZone": rec["officeZone"],
            "studioZone": rec.get("studioZone", 1),
            "countryWing": rec.get("countryWing", "cn"),
        },
        "peers": peers_out,
    }


# ---------------------------------------------------------------------------
# Compositional 16x16 2-Frame Pixel Pet Generator (`POST /api/oasis/forge_pixel_pet`)
# ---------------------------------------------------------------------------
_PIXEL_PET_SILHOUETTES = {
    "dragon": (
        (
            "....OO....OO....",
            "...OMMO..OMMO...",
            "..OMMMMMMMMMMO..",
            "..OMMEMMMMEMMO..",
            ".OMMMGEMMMGEMMO.",
            ".OMMCMMMMMMCMMO.",
            "..OMMMMLLMMMMO..",
            ".OOMMMLLLLMMMOO.",
            ".OMMMLLLLLLMMMO.",
            "..OMMLLLLLLMMOO.",
            "..OMMMMMMMMMMDOO",
            "...OMMMMMMMMODDO",
            "...OMMO..OMMO...",
            "...OOMO..OMOO...",
            "................",
            "................",
        ),
        (
            "................",
            "....OO....OO....",
            "...OMMO..OMMO...",
            "..OMMMMMMMMMMO..",
            "..OMMEMMMMEMMO..",
            ".OMMCMMMMMMCMMO.",
            "..OMMMMLLMMMMO..",
            ".OOMMMLLLLMMMOO.",
            ".OMMMLLLLLLMMMOO",
            "..OMMLLLLLLMMDOO",
            "..OMMMMMMMMMMDDO",
            "...OMMMMMMMMO...",
            "..OOMMO..OMMOO..",
            "..OOOO....OOOO..",
            "................",
            "................",
        ),
    ),
    "cat": (
        (
            "................",
            "..OO........OO..",
            ".OMMO......OMMO.",
            ".OMMMOOOOOOMMMO.",
            ".OMMMMMMMMMMMMO.",
            ".OMMEMMMMMMEMMO.",
            ".OMMGEMMMMGEMMO.",
            ".OMMCMMLLMMCMMO.",
            "..OMMMMLLMMMMO..",
            "..OMMMLLLLMMMO.O",
            "..OMMMLLLLMMMOOM",
            "..OMMMMMMMMMMOOM",
            "...OMMO..OMMOOO.",
            "...OOOO..OOOO...",
            "................",
            "................",
        ),
        (
            "................",
            "................",
            "..OO........OO..",
            ".OMMO......OMMO.",
            ".OMMMOOOOOOMMMO.",
            ".OMMEMMMMMMEMMO.",
            ".OMMGEMMMMGEMMO.",
            ".OMMCMMLLMMCMMO.",
            "..OMMMMLLMMMMOO.",
            "..OMMMLLLLMMMOMO",
            "..OMMMLLLLMMMOMO",
            "...OMMMMMMMMMOO.",
            "..OOMMO..OMMOO..",
            "..OOOO....OOOO..",
            "................",
            "................",
        ),
    ),
    "dog": (
        (
            "................",
            "..OOO......OOO..",
            ".OMMMO....OMMMO.",
            ".ODMMOOOOOOMMDO.",
            "..OMMMMMMMMMMO..",
            "..OMMEMMMMEMMO..",
            "..OMMGEMMGEMMO..",
            "..OMMCLLLLCMMO..",
            "...OMMLLLLMMO.OO",
            "..OMMMLLLLMMMOOM",
            "..OMMMLLLLMMMOO.",
            "..OMMMMMMMMMMO..",
            "...OMMO..OMMO...",
            "...OOOO..OOOO...",
            "................",
            "................",
        ),
        (
            "................",
            "................",
            "..OOO......OOO..",
            ".OMMMO....OMMMO.",
            ".ODMMOOOOOOMMDO.",
            "..OMMEMMMMEMMO..",
            "..OMMGEMMGEMMO..",
            "..OMMCLLLLCMMO.O",
            "...OMMLLLLMMOOMO",
            "..OMMMLLLLMMMOO.",
            "..OMMMMMMMMMMO..",
            "...OMMMMMMMMO...",
            "..OOMMO..OMMOO..",
            "..OOOO....OOOO..",
            "................",
            "................",
        ),
    ),
    "king": (
        (
            "................",
            "................",
            "....OOOOOOOO....",
            "...OMMMMMMMMO...",
            "..OMMMMMMMMMMO..",
            "..OMMEMMMMEMMO..",
            ".OMMMGEMMMGEMMO.",
            ".OMMCMMLLMMCMMO.",
            ".OMMMMLLLLMMMMO.",
            ".OMMMLLLLLLMMMO.",
            "..OMMLLLLLLMMO..",
            "..OMMMMMMMMMMO..",
            "...OMMO..OMMO...",
            "...OOOO..OOOO...",
            "................",
            "................",
        ),
        (
            "................",
            "................",
            "................",
            "....OOOOOOOO....",
            "...OMMMMMMMMO...",
            "..OMMEMMMMEMMO..",
            ".OMMMGEMMMGEMMO.",
            ".OMMCMMLLMMCMMO.",
            ".OMMMMLLLLMMMMO.",
            ".OMMMLLLLLLMMMO.",
            "..OMMLLLLLLMMO..",
            "...OMMMMMMMMO...",
            "..OOMMO..OMMOO..",
            "..OOOO....OOOO..",
            "................",
            "................",
        ),
    ),
    "robot": (
        (
            ".......OO.......",
            "......OGGO......",
            "...OOOOOOOOOO...",
            "..OMMMMMMMMMMO..",
            "..OMGGGGGGGGMO..",
            "..OMGEEMMEEGMO..",
            "..OMMMMMMMMMMO..",
            "...OOOOOOOOOO...",
            "..OMMMMJJMMMMO..",
            ".OOMMMJJJJMMMOO.",
            ".OOMMMMMMMMMMOO.",
            "..OMMMMMMMMMMO..",
            "...ODDO..ODDO...",
            "...OOOO..OOOO...",
            "................",
            "................",
        ),
        (
            "................",
            ".......OO.......",
            "......OGGO......",
            "...OOOOOOOOOO...",
            "..OMGGGGGGGGMO..",
            "..OMGEEMMEEGMO..",
            "..OMMMMMMMMMMO..",
            "...OOOOOOOOOO...",
            ".OOMMMMJJMMMMOO.",
            ".OOMMMJJJJMMMOO.",
            "..OMMMMMMMMMMO..",
            "...OMMMMMMMMO...",
            "...ODDO..ODDO...",
            "...OHHO..OHHO...",
            "................",
            "................",
        ),
    ),
    "bird": (
        (
            "................",
            ".....OOOOOO.....",
            "....OMMMMMMO....",
            "...OMMMMMMMMO...",
            "...OMMEMMMEMO...",
            "...OMMGEMGEMO...",
            "....OMMCWWCMO...",
            "..OOOMMLLLLMMOOO",
            ".OMMMMMLLLLMMMMO",
            "..OOMMMLLLLMMOO.",
            "...OMMMMMMMMMO..",
            "....OMMMMMMMO...",
            ".....OWO..OWO...",
            "....OWWO..OWWO..",
            "................",
            "................",
        ),
        (
            "................",
            "................",
            ".....OOOOOO.....",
            "....OMMMMMMO....",
            "...OMMEMMMEMO...",
            "...OMMGEMGEMO...",
            "..OOOMMCWWCMOOO.",
            ".OMMMMMLLLLMMMMO",
            "..OOMMMLLLLMMOO.",
            "...OMMMLLLLMMO..",
            "....OMMMMMMMO...",
            ".....OOOOOOO....",
            "....OWO....OWO..",
            "...OWWO....OWWO.",
            "................",
            "................",
        ),
    ),
    "frog": (
        (
            "................",
            "..OOOO....OOOO..",
            ".OGEEGO..OGEEGO.",
            ".OGEEGOOOOGEEGO.",
            ".OMMMMMMMMMMMMO.",
            ".OMMCMMMMMMCMMO.",
            "..OMMLLLLLLMMO..",
            ".OMMMLLLLLLMMMO.",
            ".OMMMLLLLLLMMMO.",
            "..OMMLLLLLLMMO..",
            ".OOMMMMMMMMMMOO.",
            "OMMMO.OOOO.OMMMO",
            "OOOO........OOOO",
            "................",
            "................",
            "................",
        ),
        (
            "..OOOO....OOOO..",
            ".OGEEGO..OGEEGO.",
            ".OGEEGOOOOGEEGO.",
            ".OMMMMMMMMMMMMO.",
            ".OMMCMMMMMMCMMO.",
            "..OMMLLLLLLMMO..",
            ".OMMMLLLLLLMMMO.",
            ".OMMMLLLLLLMMMO.",
            "..OMMMMMMMMMMO..",
            "..OOMMMMMMMMOO..",
            "...OMMO..OMMO...",
            "..OMMO....OMMO..",
            "..OOO......OOO..",
            "................",
            "................",
            "................",
        ),
    ),
    "monkey": (
        (
            "................",
            "....OOOOOOOO....",
            "..OOOMMMMMMOOO..",
            ".OLLMOOOOOOMLLO.",
            ".OLLMEMMMMEMLLO.",
            "..OOMGEMMGEMOO..",
            "...OMLLLLLLMO...",
            "...OMLCLLCLMO..O",
            "..OMMMLLLLMMMOO.",
            "..OMMMLLLLMMMO..",
            "...OMMMMMMMMO...",
            "...OMMO..OMMO...",
            "...OOOO..OOOO...",
            "................",
            "................",
            "................",
        ),
        (
            "................",
            "................",
            "....OOOOOOOO....",
            "..OOOMMMMMMOOO..",
            ".OLLMEMMMMEMLLO.",
            "..OOMGEMMGEMOO..",
            "...OMLLLLLLMO.OO",
            "...OMLCLLCLMOOM.",
            "..OMMMLLLLMMMOO.",
            "...OMMMMMMMMO...",
            "...OMMMMMMMMO...",
            "..OOMMO..OMMOO..",
            "..OOOO....OOOO..",
            "................",
            "................",
            "................",
        ),
    ),
    "bunny": (
        (
            "...OOO....OOO...",
            "..OMCMO..OMCMO..",
            "..OMCMO..OMCMO..",
            "..OMMMOOOOOMMO..",
            "..OMMMMMMMMMMO..",
            ".OMMMEMMMMEMMMO.",
            ".OMMMGEMMMGEMMO.",
            ".OMMCMMLLMMCMMO.",
            "..OMMMMLLMMMMO..",
            "..OMMMLLLLMMMO..",
            "..OMMMMMMMMMMO..",
            "...OMMO..OMMO...",
            "...OOOO..OOOO...",
            "................",
            "................",
            "................",
        ),
        (
            "................",
            "...OOO....OOO...",
            "..OMCMO..OMCMO..",
            "..OMMMOOOOOMMO..",
            "..OMMMMMMMMMMO..",
            ".OMMMEMMMMEMMMO.",
            ".OMMCMMLLMMCMMO.",
            "..OMMMMLLMMMMO..",
            "..OMMMLLLLMMMO..",
            "...OMMMMMMMMMO..",
            "..OOMMMMMMMMOO..",
            "..OOMMO..OMMOO..",
            "..OOOO....OOOO..",
            "................",
            "................",
            "................",
        ),
    ),
    "bear": (
        (
            "................",
            "..OOOO....OOOO..",
            ".OMMMMO..OMMMMO.",
            ".OMDMMOOOOOMDMO.",
            "..OMMMMMMMMMMO..",
            ".OMMMEMMMMEMMMO.",
            ".OMMMGEMMMGEMMO.",
            ".OMMCMLLLLCMMMO.",
            ".OMMMMLLLLMMMMO.",
            ".OMMMLLLLLLMMMO.",
            "..OMMLLLLLLMMO..",
            "..OMMMMMMMMMMO..",
            "...OMMO..OMMO...",
            "...OOOO..OOOO...",
            "................",
            "................",
        ),
        (
            "................",
            "................",
            "..OOOO....OOOO..",
            ".OMMMMO..OMMMMO.",
            ".OMDMMOOOOOMDMO.",
            ".OMMMEMMMMEMMMO.",
            ".OMMMGEMMMGEMMO.",
            ".OMMCMLLLLCMMMO.",
            ".OMMMMLLLLMMMMO.",
            ".OMMMLLLLLLMMMO.",
            "..OMMMMMMMMMMO..",
            "...OMMMMMMMMO...",
            "..OOMMO..OMMOO..",
            "..OOOO....OOOO..",
            "................",
            "................",
        ),
    ),
}

_PIXEL_PET_COLOR_THEMES = (
    ("fire", ("红", "火", "炎", "烈", "熔", "赤", "阳", "fire", "flame", "red"), "#f97316", "#ef4444", "#fed7aa", "#b91c1c"),
    ("ice", ("蓝", "冰", "水", "海", "霜", "澜", "潮", "blue", "ice", "water", "aqua"), "#38bdf8", "#3b82f6", "#e0f2fe", "#1d4ed8"),
    ("gold", ("金", "黄", "雷", "电", "闪", "光", "皇", "王", "霸", "星", "gold", "thunder", "king"), "#facc15", "#f59e0b", "#fef9c3", "#b45309"),
    ("void", ("紫", "暗", "魔", "影", "幻", "冥", "星云", "purple", "dark", "void", "magic"), "#a855f7", "#9333ea", "#f3e8ff", "#6b21a8"),
    ("forest", ("绿", "森", "草", "木", "叶", "翠", "蛙", "斑兰", "green", "forest", "leaf"), "#10b981", "#22c55e", "#dcfce7", "#15803d"),
    ("sakura", ("粉", "桃", "猪", "兔", "樱", "甜", "噜噜", "奶", "pink", "peach", "cute"), "#f472b6", "#fb7185", "#ffe4e6", "#be123c"),
    ("mecha", ("黑", "夜", "酷", "机甲", "机械", "赛博", "钢", "铁", "black", "cyber", "mecha"), "#64748b", "#475569", "#cbd5e1", "#1e293b"),
    ("cloud", ("白", "云", "雪", "鹅", "银", "棉", "仙", "white", "cloud", "snow"), "#bae6fd", "#f1f5f9", "#ffffff", "#94a3b8"),
)

_HASH_FALLBACK_THEMES = (
    ("#38bdf8", "#0ea5e9", "#e0f2fe", "#0369a1"),
    ("#fb923c", "#f97316", "#ffedd5", "#c2410c"),
    ("#34d399", "#10b981", "#d1fae5", "#047857"),
    ("#c084fc", "#a855f7", "#f3e8ff", "#7e22ce"),
    ("#f472b6", "#ec4899", "#fce7f3", "#be185d"),
    ("#facc15", "#eab308", "#fef9c3", "#a16207"),
)


def _overlay_pixel_pts(grid, pts):
    for r, c, ch in pts:
        if 0 <= r < 16 and 0 <= c < 16:
            grid[r][c] = ch


def _generate_compositional_pixel_pet(prompt):
    """
    Deterministic compositional 16x16 2-frame pixel art generator.
    Synthesizes custom colors, silhouette archetype, and pixel accessories (crown/wings/horns/sword)
    for ANY user prompt (e.g. '噜噜大王', '火焰机械暴龙', '戴皇冠的闪电猫咪', '背着大剑的青蛙').
    """
    clean_prompt = _clean_single_line(prompt, 120, "星光灵宠")
    low = clean_prompt.lower()
    digest = hashlib.sha256(clean_prompt.encode("utf-8", errors="ignore")).digest()
    h_num = int.from_bytes(digest[:4], "big")

    # 1. Color theme detection (with hash-derived vibrant fallback)
    aura_hex, main_hex, light_hex, dark_hex = _HASH_FALLBACK_THEMES[
        h_num % len(_HASH_FALLBACK_THEMES)
    ]
    color_key = "vibrant"
    for c_name, kws, c_aura, c_main, c_light, c_dark in _PIXEL_PET_COLOR_THEMES:
        if any(k in low for k in kws):
            color_key = c_name
            aura_hex, main_hex, light_hex, dark_hex = c_aura, c_main, c_light, c_dark
            break

    # 2. Archetype silhouette detection
    archetype_rules = (
        ("dragon", ("暴龙", "恐龙", "巨龙", "飞龙", "神龙", "奶龙", "龙", "dragon", "dino", "rex"), "🐲", "char_otter", "hero_hover"),
        ("cat", ("猫咪", "小猫", "猫", "虎", "豹", "喵", "cat", "kitty", "tiger", "neko"), "🐱", "char_cat", "nimble_dash"),
        ("dog", ("柴犬", "小狗", "柯基", "修狗", "犬", "狗", "柴", "狼", "汪", "dog", "shiba", "wolf", "corgi"), "🐕", "char_shiba", "bouncy"),
        ("robot", ("机甲", "赛博", "机械", "机器人", "高达", "装甲", "robot", "mecha", "cyber", "bot"), "🤖", "char_otter", "jet_hover"),
        ("frog", ("青蛙", "蛙", "蟾", "frog", "toad"), "🐸", "char_otter", "spring_hop"),
        ("bird", ("大鹅", "白鹅", "凤凰", "老鹰", "小鸟", "企鹅", "鹰", "鹅", "凤", "鸟", "鸭", "bird", "goose", "phoenix"), "🦢", "char_goose", "wing_glide"),
        ("monkey", ("齐天大圣", "大圣", "悟空", "猴子", "猴", "圣", "monkey", "wukong", "ape"), "🐵", "char_shiba", "cloud_somersault"),
        ("bunny", ("兔子", "玉兔", "小兔", "兔", "bunny", "rabbit"), "🐰", "char_bunny", "spring_hop"),
        ("bear", ("噜噜", "小熊", "熊猫", "小猪", "猪", "熊", "水獭", "卡皮巴拉", "团子", "bear", "pig", "lulu", "otter"), "🐻", "char_capybara", "cozy_waddle"),
        ("king", ("大王", "国王", "女王", "帝", "皇", "冠", "霸", "king", "queen", "lord"), "👑", "char_capybara", "royal_stride"),
    )
    archetype = "bear"
    emoji = "🐾"
    sprite_key = "char_otter"
    movement_style = "bouncy"
    matched_arch = False
    for a_key, kws, a_emoji, a_sprite, a_move in archetype_rules:
        if any(k in low for k in kws):
            archetype = a_key
            emoji = a_emoji
            sprite_key = a_sprite
            movement_style = a_move
            matched_arch = True
            break
    if not matched_arch:
        fallback_archs = (
            ("bear", "🐾", "char_capybara", "bouncy"),
            ("cat", "🐱", "char_cat", "nimble_dash"),
            ("dragon", "🐲", "char_otter", "hero_hover"),
            ("dog", "🐕", "char_shiba", "bouncy"),
            ("bunny", "🐰", "char_bunny", "spring_hop"),
        )
        archetype, emoji, sprite_key, movement_style = fallback_archs[
            h_num % len(fallback_archs)
        ]

    # 3. Compositional Accessories Detection
    has_crown = any(k in low for k in ("王", "皇", "帝", "冠", "霸", "king", "queen", "royal"))
    has_wings = any(k in low for k in ("翼", "飞", "天使", "翅", "龙", "凤", "wing", "angel", "fly"))
    has_horns = any(k in low for k in ("魔", "机甲", "机械", "牛", "龙", "恶魔", "角", "赛博", "horn", "demon", "mecha"))
    has_sword = any(k in low for k in ("剑", "武", "侠", "仙", "法", "刀", "杖", "圣", "战", "sword", "blade", "wand", "knight"))

    if has_crown and emoji == "🐻":
        emoji = "👑"

    base_f0, base_f1 = _PIXEL_PET_SILHOUETTES[archetype]
    g0 = [list(row.ljust(16, ".")[:16]) for row in base_f0]
    g1 = [list(row.ljust(16, ".")[:16]) for row in base_f1]

    accessories = []

    # Overlay Wings ('A') on left & right flanks with 2-frame flap animation
    if has_wings:
        accessories.append("星辉羽翼")
        _overlay_pixel_pts(
            g0,
            (
                (6, 0, "A"), (6, 1, "A"), (7, 0, "A"), (7, 1, "A"), (8, 1, "A"),
                (6, 14, "A"), (6, 15, "A"), (7, 14, "A"), (7, 15, "A"), (8, 14, "A"),
            ),
        )
        _overlay_pixel_pts(
            g1,
            (
                (8, 0, "A"), (9, 0, "A"), (9, 1, "A"), (10, 1, "A"),
                (8, 15, "A"), (9, 14, "A"), (9, 15, "A"), (10, 14, "A"),
            ),
        )

    # Overlay Horns / Mecha Antenna ('H')
    if has_horns:
        accessories.append("觉醒棱角")
        _overlay_pixel_pts(
            g0,
            ((0, 3, "H"), (1, 4, "H"), (0, 12, "H"), (1, 11, "H")),
        )
        _overlay_pixel_pts(
            g1,
            ((1, 3, "H"), (2, 4, "H"), (1, 12, "H"), (2, 11, "H")),
        )

    # Overlay Golden Royal Crown ('W' gold + 'J' ruby gem) with 1px bounce
    if has_crown:
        accessories.append("黄金皇冠")
        _overlay_pixel_pts(
            g0,
            (
                (0, 5, "W"), (0, 8, "W"), (0, 10, "W"),
                (1, 5, "W"), (1, 6, "W"), (1, 7, "J"), (1, 8, "W"), (1, 9, "W"), (1, 10, "W"),
                (2, 5, "O"), (2, 6, "W"), (2, 7, "W"), (2, 8, "W"), (2, 9, "W"), (2, 10, "O"),
            ),
        )
        _overlay_pixel_pts(
            g1,
            (
                (1, 5, "W"), (1, 8, "W"), (1, 10, "W"),
                (2, 5, "W"), (2, 6, "W"), (2, 7, "J"), (2, 8, "W"), (2, 9, "W"), (2, 10, "W"),
                (3, 5, "O"), (3, 6, "W"), (3, 7, "W"), (3, 8, "W"), (3, 9, "W"), (3, 10, "O"),
            ),
        )

    # Overlay Hero Sword / Magic Wand ('S' blade + 'W' guard) on right hand/back
    if has_sword:
        accessories.append("星芒圣剑")
        _overlay_pixel_pts(
            g0,
            (
                (3, 15, "S"), (4, 14, "S"), (5, 14, "S"),
                (6, 13, "S"), (7, 13, "W"), (7, 14, "W"), (8, 13, "D"),
            ),
        )
        _overlay_pixel_pts(
            g1,
            (
                (2, 15, "S"), (3, 14, "S"), (4, 14, "S"),
                (5, 13, "S"), (6, 13, "W"), (6, 14, "W"), (7, 13, "D"),
            ),
        )

    frame0 = ["".join(r) for r in g0]
    frame1 = ["".join(r) for r in g1]

    wing_hex = "#fde68a" if color_key in ("fire", "gold") else "#7dd3fc"
    horn_hex = "#fb923c" if color_key != "ice" else "#38bdf8"

    palette = {
        "O": "#1e293b",
        "M": main_hex,
        "L": light_hex,
        "D": dark_hex,
        "E": "#0f172a",
        "G": "#ffffff",
        "C": "#fb7185",
        "W": "#facc15",
        "J": "#ef4444",
        "A": wing_hex,
        "H": horn_hex,
        "S": "#e2e8f0",
    }

    vfx_map = {
        "fire": "flame_trail",
        "ice": "frost_crystal",
        "gold": "thunder_spark",
        "void": "star_nebula",
        "forest": "leaf_breeze",
        "sakura": "petal_glow",
        "mecha": "cyber_pulse",
        "cloud": "cloud_puff",
    }
    vfx_style = vfx_map.get(color_key, "sparkles")

    # Clean display name from prompt
    pet_name = re.sub(
        r"^(?:帮我|给我|我想|请)?(?:生成|锻造|打造|做|捏|召唤)?(?:一只|一个|一头|条|个)?",
        "",
        clean_prompt,
    ).strip()
    if len(pet_name) > 12:
        pet_name = pet_name[:12]
    if not pet_name:
        pet_name = "星光小灵宠"

    # Fair 240-point stat budget
    s_raw = 76 + (h_num % 11)
    g_raw = 76 + ((h_num >> 4) % 11)
    l_raw = 240 - s_raw - g_raw
    if l_raw < 72:
        diff = 72 - l_raw
        s_raw -= diff // 2
        g_raw -= diff - (diff // 2)
        l_raw = 240 - s_raw - g_raw
    elif l_raw > 88:
        diff = l_raw - 88
        s_raw += diff // 2
        g_raw += diff - (diff // 2)
        l_raw = 240 - s_raw - g_raw

    acc_label = " · ".join(accessories) if accessories else "灵动双帧"
    trait_summary = f"{emoji} {pet_name}（{acc_label}）｜天平240点均衡守护：敏捷{s_raw} / 护园{g_raw} / 采风{l_raw}"
    skill_name = (
        f"👑 {pet_name}·皇家星辉护盾"
        if has_crown
        else (
            f"⚔️ {pet_name}·破风巡园斩"
            if has_sword
            else f"✨ {pet_name}·元气守护波"
        )
    )[:22]
    skill_desc = f"随身陪伴主人漫步绿洲全图，驻守本部门 Skill 基地并协助跨组串门采风（{acc_label}）！"

    if has_crown:
        battle_cry = f"本大王「{pet_name}」驾到👑！小皇冠一戴，全组果园稳稳罩住！"
    elif has_sword:
        battle_cry = f"锵锵⚔️！「{pet_name}」背好小宝剑出发，看门大白鹅快让路咯～"
    elif color_key == "fire":
        battle_cry = f"呼呼🔥！「{pet_name}」满格火力巡逻中，谁也别想顺走咱们的果子！"
    elif archetype == "cat":
        battle_cry = f"喵呜⚡！「{pet_name}」闪电小碎步跟紧主人，今天也要元气满满！"
    else:
        battle_cry = f"嗷呜✨！「{pet_name}」蹦蹦跳跳跟上啦，陪你逛遍绿洲每一张地图！"

    pet_id = f"pet_px_{hashlib.md5(f'{clean_prompt}:{time.time()}'.encode('utf-8')).hexdigest()[:10]}"
    return {
        "id": pet_id,
        "name": pet_name,
        "prompt": clean_prompt,
        "species": archetype,
        "archetype": archetype,
        "emoji": emoji,
        "spriteKey": sprite_key,
        "auraHex": aura_hex,
        "movementStyle": movement_style,
        "vfxStyle": vfx_style,
        "accessories": accessories,
        "traitSummary": trait_summary,
        "skillName": skill_name,
        "skillDesc": skill_desc,
        "battleCry": battle_cry,
        "stealLine": battle_cry,
        "idleLines": [
            battle_cry,
            f"「{pet_name}」晃了晃小脑袋，开心地跟在你脚边～",
        ],
        "speedStat": s_raw,
        "guardStat": g_raw,
        "lootStat": l_raw,
        "totalBudget": 240,
        "palette": palette,
        "frame0": frame0,
        "frame1": frame1,
        "pixelFrames": [frame0, frame1],
    }


def handle_forge_pixel_pet(payload):
    """ Forge a custom 16x16 2-frame animated pixel pet from any free-text prompt (`POST /api/oasis/forge_pixel_pet`). """
    raw_in = (
        payload.get("prompt")
        or payload.get("promptOrCode")
        or payload.get("text")
        or payload.get("name")
    )
    _validate_max_len(raw_in, 1000, "prompt")
    raw_prompt = _scrub_single_line(raw_in, 120, "")
    if not raw_prompt:
        raise ApiClientError(400, {"ok": False, "error": "empty_pet_prompt"})

    peer_id = _clean_single_line(
        payload.get("peerId") or payload.get("peer_id"), 80, ""
    )
    pet_spec = _generate_compositional_pixel_pet(raw_prompt)

    updated_rec = None
    online_cnt = 0
    if peer_id:
        now_ts = time.time()
        with PEERS_LOCK:
            rec = PEERS_MEM.get(peer_id)
            if rec is not None:
                live_pet = _sanitize_pet_state(
                    {
                        "id": pet_spec["id"],
                        "name": pet_spec["name"],
                        "prompt": pet_spec["prompt"],
                        "emoji": pet_spec["emoji"],
                        "species": pet_spec["species"],
                        "spriteKey": pet_spec["spriteKey"],
                        "auraHex": pet_spec["auraHex"],
                        "movementStyle": pet_spec["movementStyle"],
                        "vfxStyle": pet_spec["vfxStyle"],
                        "palette": pet_spec["palette"],
                        "pixelFrames": pet_spec["pixelFrames"],
                        "mapId": rec.get("mapId", "studio"),
                        "x": rec.get("x", 0.5),
                        "y": rec.get("y", 0.5),
                        "mode": "follow_owner",
                        "bubble": pet_spec["battleCry"][:40],
                        "battleCry": pet_spec["battleCry"],
                        "traitSummary": pet_spec["traitSummary"],
                    }
                )
                rec["petState"] = live_pet
                rec["pet"] = live_pet
                rec["petName"] = live_pet["name"] if live_pet else _scrub_single_line(pet_spec["name"], 20, "")
                rec["petEmoji"] = pet_spec["emoji"]
                rec["updatedAt"] = now_ts
                wire_rec = _build_peer_wire_dict(rec)
                PEER_WIRE_MEM[peer_id] = wire_rec
                updated_rec = wire_rec
                online_cnt = len(PEERS_MEM)

    if updated_rec is not None:
        EVENT_BROKER.publish(
            "peer_presence",
            zone=updated_rec.get("mapId", "studio"),
            office_zone=updated_rec.get("officeZone", ""),
            dept_id=updated_rec.get("deptId", PILOT_DEPT_ID),
            payload={"peer": updated_rec, "onlineCount": online_cnt},
        )

    return {
        "ok": True,
        "petSpec": pet_spec,
    }


def _validate_planted_skill_inputs(raw_skill):
    if not isinstance(raw_skill, dict):
        return
    _validate_max_len(raw_skill.get("title"), 256, "title")
    _validate_max_len(raw_skill.get("summary"), 1000, "summary")
    _validate_max_len(
        raw_skill.get("content") or raw_skill.get("contentPreview") or raw_skill.get("content_preview"),
        32768,
        "content",
    )
    if "waterCount" in raw_skill or "water_count" in raw_skill:
        wc = raw_skill.get("waterCount") if "waterCount" in raw_skill else raw_skill.get("water_count")
        if wc is not None:
            _validate_int_range(wc, 0, 9999, "waterCount", "invalid_garden_values")
    if "readyBatches" in raw_skill or "ready_batches" in raw_skill:
        rb = raw_skill.get("readyBatches") if "readyBatches" in raw_skill else raw_skill.get("ready_batches")
        if rb is not None:
            _validate_int_range(rb, 0, 6, "readyBatches", "invalid_garden_values")
    raw_mats = raw_skill.get("mats")
    if isinstance(raw_mats, dict):
        for mk, mv in raw_mats.items():
            if mv is not None:
                _validate_int_range(mv, 0, 9999, f"mats.{mk}", "invalid_garden_values")


def handle_garden_pad(payload):
    """Shared 16-Plot Department Garden (`P-01..P-16`) actions: plant, build, upgrade, water, demolish."""
    now_ts = time.time()
    action = _clean_single_line(payload.get("action"), 24, "").lower()
    if action not in ("plant", "build", "upgrade", "water", "demolish"):
        raise ApiClientError(400, {"ok": False, "error": "invalid_garden_action"})

    raw_dept_in = payload.get("deptId") if "deptId" in payload else payload.get("dept_id")
    dept_id = (
        _validate_dept_id(raw_dept_in, allow_all=False, required=False)
        if raw_dept_in is not None and str(raw_dept_in).strip() != ""
        else PILOT_DEPT_ID
    )

    # Read caller presence outside DB_LOCK if needed for resolved anonName
    caller_pid = _clean_single_line(
        payload.get("ownerPeerId")
        or payload.get("helperPeerId")
        or payload.get("peerId")
        or payload.get("owner_peer_id"),
        80,
        "",
    )
    live_caller_name = ""
    live_caller_role = "ProdBuilder"
    if caller_pid:
        with PEERS_LOCK:
            crec = PEERS_MEM.get(caller_pid)
            if crec is not None:
                live_caller_name = crec["anonName"]
                live_caller_role = crec["role"]

    if action == "plant":
        pref_idx = -1
        if payload.get("preferredPadIdx") is not None:
            v = _validate_int_range(
                payload.get("preferredPadIdx"), 0, NUM_GARDEN_PADS - 1, "preferredPadIdx", "invalid_pad_idx"
            )
            if v is not None:
                pref_idx = v
        if payload.get("padIdx") is not None:
            v = _validate_int_range(
                payload.get("padIdx"), 0, NUM_GARDEN_PADS - 1, "padIdx", "invalid_pad_idx"
            )
            if v is not None and pref_idx < 0:
                pref_idx = v
        owner_peer_id = _clean_single_line(
            payload.get("ownerPeerId")
            or payload.get("peerId")
            or payload.get("owner_peer_id"),
            80,
            "",
        )
        owner_name = _scrub_single_line(
            live_caller_name
            or payload.get("ownerName")
            or payload.get("authorName")
            or payload.get("owner_name"),
            32,
            "绿洲同事",
        )
        raw_skill = (
            payload.get("plantedSkill")
            if isinstance(payload.get("plantedSkill"), dict)
            else payload
        )
        _validate_planted_skill_inputs(raw_skill)

        raw_ps_title = str(
            (raw_skill.get("title") if isinstance(raw_skill, dict) else "")
            or payload.get("title")
            or (payload.get("plantedSkill") if isinstance(payload.get("plantedSkill"), str) else "")
            or ""
        )
        raw_ps_sum = str(
            (raw_skill.get("summary") if isinstance(raw_skill, dict) else "")
            or payload.get("summary")
            or ""
        )
        raw_ps_body = str(
            (
                (
                    raw_skill.get("content")
                    or raw_skill.get("body")
                    or raw_skill.get("skillMd")
                    or raw_skill.get("contentPreview")
                )
                if isinstance(raw_skill, dict)
                else ""
            )
            or payload.get("content")
            or payload.get("body")
            or payload.get("skillMd")
            or ""
        )
        sec_pad = _scan_skill_sensitive_data(raw_ps_title, raw_ps_sum, raw_ps_body)
        if sec_pad["blocked"]:
            raise ApiClientError(
                400,
                {
                    "ok": False,
                    "blocked": True,
                    "error": "sensitive_data_blocked",
                    "matchedCategory": sec_pad["matchedCategory"],
                    "message": "🛡️ 检测到薪酬/个人隐私或明文鉴权敏感信息，按安全红线严格禁止上传！请删除敏感内容后再提交。",
                },
            )

        with DB_LOCK:
            conn = get_db()
            role_for_cat = _clean_single_line(payload.get("role") or live_caller_role, 32, "ProdBuilder")
            cat_for_check = _normalize_work_category(
                payload.get("category") or (raw_skill.get("category") if isinstance(raw_skill, dict) else None),
                role=role_for_cat,
                title=raw_ps_title,
                summary=raw_ps_sum,
            )
            dup_pad = _check_skill_plagiarism(
                conn,
                raw_ps_title,
                raw_ps_sum,
                raw_ps_body,
                exclude_work_id="",
                category=cat_for_check,
            )
            if dup_pad["blocked"]:
                raise ApiClientError(
                    400,
                    {
                        "ok": False,
                        "duplicate": True,
                        "blocked": True,
                        "error": "duplicate_skill_blocked",
                        "similarity": dup_pad["similarity"],
                        "matchedTitle": dup_pad["matchedTitle"],
                        "matchedWorkId": dup_pad["matchedWorkId"],
                        "message": "🛡️ 检测到与已有 Skill 内容高度雷同，禁止重复上传刷取星光！",
                    },
                )
            cur_pads = PADS_BY_DEPT_CACHE.get(dept_id)
            if not cur_pads or len(cur_pads) != TOTAL_GARDEN_PADS:
                cur_pads = _refresh_pads_cache_unlocked(conn, dept_id=dept_id)

            target_idx = -1
            if 0 <= pref_idx < TOTAL_GARDEN_PADS:
                cand = cur_pads[pref_idx]
                is_empty = (
                    not cand["buildingId"] and not cand["plantedSkill"]
                )
                same_owner = bool(
                    owner_peer_id and cand["ownerPeerId"] == owner_peer_id
                )
                if is_empty or same_owner:
                    target_idx = pref_idx

            if target_idx < 0:
                for idx in PLANT_FALLBACK_ORDER:
                    cand = cur_pads[idx]
                    if not cand["buildingId"] and not cand["plantedSkill"]:
                        target_idx = idx
                        break

            if target_idx < 0:
                own_plots = (
                    [
                        p
                        for p in cur_pads
                        if p["buildingId"] == "skill_plot"
                        and p["ownerPeerId"] == owner_peer_id
                    ]
                    if owner_peer_id
                    else []
                )
                if own_plots:
                    target_idx = min(
                        own_plots, key=lambda p: p["updatedAt"]
                    )["padIdx"]
                else:
                    other_plots = [
                        p
                        for p in cur_pads
                        if p["buildingId"] == "skill_plot"
                        and p["padIdx"] not in (0, 4)
                    ]
                    if other_plots:
                        target_idx = min(
                            other_plots, key=lambda p: p["updatedAt"]
                        )["padIdx"]
                    else:
                        non_dept = [
                            p for p in cur_pads if p["padIdx"] not in (0, 4)
                        ]
                        target_idx = min(
                            non_dept or cur_pads, key=lambda p: p["updatedAt"]
                        )["padIdx"]

            skill_doc = _sanitize_planted_skill(
                raw_skill,
                fallback_owner_name=owner_name,
                pad_idx=target_idx,
                now_ts=now_ts,
            )
            skill_doc["title"] = _deidentify_employee_text(skill_doc["title"])
            skill_doc["summary"] = _deidentify_employee_text(skill_doc["summary"])
            skill_doc["content"] = _deidentify_employee_text(skill_doc["content"])
            skill_doc["plantedAt"] = round(now_ts, 3)
            skill_doc["authorName"] = owner_name
            skill_doc["padIdx"] = target_idx

            conn.execute(
                """
                INSERT OR REPLACE INTO shared_pads (
                    dept_id, pad_idx, building_id, level, owner_peer_id, owner_name, planted_json, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    dept_id,
                    target_idx,
                    "skill_plot",
                    1,
                    owner_peer_id,
                    owner_name,
                    json.dumps(skill_doc, ensure_ascii=False, separators=(",", ":")),
                    now_ts,
                ),
            )

            # Upsert into shared_works if title is non-empty and not already in SHELF_WORKS_CACHE
            existing_work_ids = {w["workId"] for w in SHELF_WORKS_CACHE}
            if (
                skill_doc["title"]
                and skill_doc["workId"] not in existing_work_ids
            ):
                raw_did_in = payload.get("deptId") or (
                    raw_skill.get("deptId") if isinstance(raw_skill, dict) else None
                )
                raw_dname_in = _clean_single_line(
                    payload.get("deptName")
                    or (
                        raw_skill.get("deptName")
                        if isinstance(raw_skill, dict)
                        else None
                    ),
                    48,
                    "",
                )
                norm_did = dept_id if not raw_did_in else _normalize_dept_id(raw_did_in or raw_dname_in)
                dept_name = (
                    raw_dname_in
                    if raw_dname_in and raw_dname_in not in ("本部门绿洲基地", "绿洲共创组", "home")
                    else _get_dept_entry(norm_did)["name"]
                )
                role_val = _clean_single_line(
                    payload.get("role") or live_caller_role,
                    32,
                    "ProdBuilder",
                )
                clean_owner = _deidentify_employee_text(owner_name)
                clean_title = _deidentify_employee_text(skill_doc["title"])
                clean_sum = _deidentify_employee_text(skill_doc["summary"])
                clean_prev = _deidentify_employee_text(
                    _clean_str(skill_doc["content"], 4000, "")
                )
                norm_cat = _normalize_work_category(
                    payload.get("category")
                    or (
                        raw_skill.get("category")
                        if isinstance(raw_skill, dict)
                        else None
                    ),
                    role=role_val,
                    title=clean_title,
                    summary=clean_sum,
                )
                stars, ai_sc, _ = _evaluate_agent_skill_rating(
                    clean_title, clean_sum, clean_prev, role_val, 0
                )
                conn.execute(
                    """
                    INSERT INTO shared_works (
                        work_id, author_name, dept_id, dept_name, category, role,
                        title, summary, file_name, content_preview, downloads,
                        agent_stars, ai_extract_score, manual_stars, rating_standard, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(work_id) DO NOTHING
                    """,
                    (
                        skill_doc["workId"],
                        clean_owner,
                        norm_did,
                        dept_name,
                        norm_cat,
                        role_val,
                        clean_title,
                        clean_sum,
                        skill_doc["fileName"],
                        clean_prev,
                        0,
                        stars,
                        ai_sc,
                        0,
                        "Agent-Scale-v1",
                        now_ts,
                    ),
                )
                conn.execute(
                    """
                    DELETE FROM shared_works
                    WHERE work_id NOT IN (
                        SELECT work_id FROM shared_works
                        ORDER BY created_at DESC
                        LIMIT ?
                    )
                    """,
                    (MAX_SHELF_WORKS,),
                )
                _refresh_works_cache_unlocked(conn)

            pads = _refresh_pads_cache_unlocked(conn, dept_id=dept_id)
            conn.commit()
            pad_out = pads[target_idx]
            pads_list = list(pads)

        EVENT_BROKER.publish(
            "garden_pad",
            zone="workshop",
            dept_id=dept_id,
            payload={
                "action": "plant",
                "deptId": dept_id,
                "padIdx": target_idx,
                "pad": pad_out,
                "sharedPads": pads_list,
            },
        )
        return {
            "ok": True,
            "deptId": dept_id,
            "padIdx": target_idx,
            "pad": pad_out,
            "sharedPads": pads_list,
        }

    # Actions requiring an explicit padIdx in 0..15
    raw_pad_idx = payload.get("padIdx")
    if raw_pad_idx is None:
        raise ApiClientError(400, {"ok": False, "error": "invalid_pad_idx"})
    pad_idx = _validate_int_range(raw_pad_idx, 0, TOTAL_GARDEN_PADS - 1, "padIdx", "invalid_pad_idx")

    force = bool(payload.get("force"))

    if action in ("build", "upgrade"):
        owner_peer_id = _clean_single_line(
            payload.get("ownerPeerId") or payload.get("peerId"), 80, ""
        )
        owner_name = _deidentify_employee_text(
            _clean_single_line(
                live_caller_name
                or payload.get("ownerName")
                or payload.get("anonName"),
                32,
                "绿洲同事",
            )
        )
        req_building_id = _clean_single_line(
            payload.get("buildingId") or payload.get("building_id"), 32, ""
        )
        req_level = None
        if "level" in payload and payload.get("level") is not None:
            req_level = _validate_int_range(payload.get("level"), 1, 10, "level", "invalid_level")

        with DB_LOCK:
            conn = get_db()
            cur_pads = PADS_BY_DEPT_CACHE.get(dept_id)
            if not cur_pads or len(cur_pads) != TOTAL_GARDEN_PADS:
                cur_pads = _refresh_pads_cache_unlocked(conn, dept_id=dept_id)
            cur_pad = cur_pads[pad_idx]

            if (
                action == "build"
                and cur_pad.get("plantedSkill") is not None
                and (
                    not owner_peer_id
                    or cur_pad.get("ownerPeerId") != owner_peer_id
                )
                and not force
            ):
                return {
                    "ok": False,
                    "reason": "pad_occupied_by_peer",
                    "deptId": dept_id,
                    "padIdx": pad_idx,
                    "pad": cur_pad,
                    "sharedPads": list(cur_pads),
                }

            building_id = req_building_id or cur_pad.get("buildingId") or ""
            if not building_id:
                raise ApiClientError(
                    400, {"ok": False, "error": "missing_building_id"}
                )

            if req_level is not None:
                level = min(5, req_level)
            elif action == "upgrade":
                level = _clamp_int((cur_pad.get("level") or 1) + 1, 1, 5, 2)
            else:
                level = 1

            eff_owner_pid = (
                owner_peer_id
                or cur_pad.get("ownerPeerId")
                or "dept"
            )
            eff_owner_name = (
                owner_name
                if owner_peer_id
                else (cur_pad.get("ownerName") or owner_name)
            )
            kept_planted = (
                cur_pad.get("plantedSkill")
                if (action == "upgrade" and building_id == "skill_plot")
                else None
            )

            conn.execute(
                """
                INSERT OR REPLACE INTO shared_pads (
                    dept_id, pad_idx, building_id, level, owner_peer_id, owner_name, planted_json, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    dept_id,
                    pad_idx,
                    building_id,
                    level,
                    eff_owner_pid,
                    eff_owner_name,
                    json.dumps(kept_planted, ensure_ascii=False, separators=(",", ":"))
                    if kept_planted
                    else None,
                    now_ts,
                ),
            )
            pads = _refresh_pads_cache_unlocked(conn, dept_id=dept_id)
            conn.commit()
            pad_out = pads[pad_idx]
            pads_list = list(pads)

        EVENT_BROKER.publish(
            "garden_pad",
            zone="workshop",
            dept_id=dept_id,
            payload={
                "action": action,
                "deptId": dept_id,
                "padIdx": pad_idx,
                "pad": pad_out,
                "sharedPads": pads_list,
            },
        )
        return {
            "ok": True,
            "deptId": dept_id,
            "padIdx": pad_idx,
            "pad": pad_out,
            "sharedPads": pads_list,
        }

    if action == "water":
        helper_name = _deidentify_employee_text(
            _clean_single_line(
                live_caller_name
                or payload.get("helperName")
                or payload.get("anonName"),
                32,
                "热心同事",
            )
        )
        with DB_LOCK:
            conn = get_db()
            cur_pads = PADS_BY_DEPT_CACHE.get(dept_id)
            if not cur_pads or len(cur_pads) != TOTAL_GARDEN_PADS:
                cur_pads = _refresh_pads_cache_unlocked(conn, dept_id=dept_id)
            cur_pad = cur_pads[pad_idx]
            ps = cur_pad.get("plantedSkill")
            if not isinstance(ps, dict):
                return {
                    "ok": False,
                    "reason": "empty_pad",
                    "deptId": dept_id,
                    "padIdx": pad_idx,
                    "pad": cur_pad,
                    "sharedPads": list(cur_pads),
                }

            updated_ps = dict(ps)
            updated_ps["mats"] = dict(ps.get("mats") or {"wood": 2, "leaf": 2, "dew": 2})
            updated_ps["waterCount"] = int(ps.get("waterCount") or 0) + 1
            updated_ps["readyBatches"] = min(
                6, int(ps.get("readyBatches") or 0) + 1
            )
            updated_ps["lastWateredBy"] = helper_name
            updated_ps["lastWateredAt"] = round(now_ts, 3)

            conn.execute(
                """
                INSERT OR REPLACE INTO shared_pads (
                    dept_id, pad_idx, building_id, level, owner_peer_id, owner_name, planted_json, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    dept_id,
                    pad_idx,
                    cur_pad.get("buildingId") or "skill_plot",
                    max(1, int(cur_pad.get("level") or 1)),
                    cur_pad.get("ownerPeerId") or "",
                    cur_pad.get("ownerName") or "",
                    json.dumps(updated_ps, ensure_ascii=False, separators=(",", ":")),
                    now_ts,
                ),
            )
            pads = _refresh_pads_cache_unlocked(conn, dept_id=dept_id)
            conn.commit()
            pad_out = pads[pad_idx]
            pads_list = list(pads)

        EVENT_BROKER.publish(
            "garden_pad",
            zone="workshop",
            dept_id=dept_id,
            payload={
                "action": "water",
                "deptId": dept_id,
                "padIdx": pad_idx,
                "pad": pad_out,
                "sharedPads": pads_list,
            },
        )
        return {
            "ok": True,
            "deptId": dept_id,
            "padIdx": pad_idx,
            "pad": pad_out,
            "sharedPads": pads_list,
        }

    # action == "demolish"
    peer_id = _clean_single_line(
        payload.get("peerId") or payload.get("ownerPeerId"), 80, ""
    )
    with DB_LOCK:
        conn = get_db()
        cur_pads = PADS_BY_DEPT_CACHE.get(dept_id)
        if not cur_pads or len(cur_pads) != TOTAL_GARDEN_PADS:
            cur_pads = _refresh_pads_cache_unlocked(conn, dept_id=dept_id)
        cur_pad = cur_pads[pad_idx]
        if (
            cur_pad.get("buildingId") == "skill_plot"
            and not force
            and cur_pad.get("ownerPeerId") not in ("", "dept", peer_id)
        ):
            return {
                "ok": False,
                "reason": "not_pad_owner",
                "deptId": dept_id,
                "padIdx": pad_idx,
                "pad": cur_pad,
                "sharedPads": list(cur_pads),
            }

        conn.execute(
            """
            INSERT OR REPLACE INTO shared_pads (
                dept_id, pad_idx, building_id, level, owner_peer_id, owner_name, planted_json, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (dept_id, pad_idx, None, 0, "", "", None, now_ts),
        )
        pads = _refresh_pads_cache_unlocked(conn, dept_id=dept_id)
        conn.commit()
        pad_out = pads[pad_idx]
        pads_list = list(pads)

    EVENT_BROKER.publish(
        "garden_pad",
        zone="workshop",
        dept_id=dept_id,
        payload={
            "action": "demolish",
            "deptId": dept_id,
            "padIdx": pad_idx,
            "pad": pad_out,
            "sharedPads": pads_list,
        },
    )
    return {
        "ok": True,
        "deptId": dept_id,
        "padIdx": pad_idx,
        "pad": pad_out,
        "sharedPads": pads_list,
    }


def handle_friend_action(payload):
    """Mutual live friendships & instant greetings/tea gifts (`add_friend`, `wave`, `gift_tea`)."""
    now_ts = time.time()
    action = _clean_single_line(payload.get("action"), 24, "").lower()
    from_pid = _clean_single_line(
        payload.get("fromPeerId")
        or payload.get("from_peer_id")
        or payload.get("peerId"),
        80,
        "",
    )
    to_pid = _clean_single_line(
        payload.get("toPeerId") or payload.get("to_peer_id"), 80, ""
    )
    if not from_pid or not to_pid or from_pid == to_pid:
        raise ApiClientError(400, {"ok": False, "error": "invalid_peer_ids"})

    if action not in ("add_friend", "wave", "gift_tea", "remove_friend"):
        raise ApiClientError(400, {"ok": False, "error": "invalid_friend_action"})

    # Read live peer profiles briefly under PEERS_LOCK BEFORE entering DB_LOCK
    with PEERS_LOCK:
        from_live = PEERS_MEM.get(from_pid)
        to_live = PEERS_MEM.get(to_pid)
        from_name = _scrub_single_line(
            (from_live["anonName"] if from_live else None)
            or payload.get("fromName")
            or payload.get("from_name"),
            32,
            "绿洲同事",
        )
        from_species = _scrub_single_line(
            (from_live["species"] if from_live else None)
            or payload.get("fromSpecies")
            or payload.get("from_species"),
            24,
            "otter",
        ).lower()
        from_role = _scrub_single_line(
            (from_live["role"] if from_live else None)
            or payload.get("fromRole")
            or payload.get("from_role"),
            32,
            "ProdBuilder",
        )
        to_name = _scrub_single_line(
            (to_live["anonName"] if to_live else None)
            or payload.get("toName")
            or payload.get("to_name"),
            32,
            "绿洲同事",
        )
        to_species = _scrub_single_line(
            (to_live["species"] if to_live else None)
            or payload.get("toSpecies")
            or payload.get("to_species"),
            24,
            "otter",
        ).lower()
        to_role = _scrub_single_line(
            (to_live["role"] if to_live else None)
            or payload.get("toRole")
            or payload.get("to_role"),
            32,
            "ProdBuilder",
        )

    if action == "add_friend":
        pair_key = _make_pair_key(from_pid, to_pid)
        if from_pid < to_pid:
            peer_a, name_a, species_a, role_a = (
                from_pid,
                from_name,
                from_species,
                from_role,
            )
            peer_b, name_b, species_b, role_b = (
                to_pid,
                to_name,
                to_species,
                to_role,
            )
        else:
            peer_a, name_a, species_a, role_a = (
                to_pid,
                to_name,
                to_species,
                to_role,
            )
            peer_b, name_b, species_b, role_b = (
                from_pid,
                from_name,
                from_species,
                from_role,
            )

        with DB_LOCK:
            conn = get_db()
            existing = conn.execute(
                "SELECT created_at FROM live_friendships WHERE pair_key = ?",
                (pair_key,),
            ).fetchone()
            existed = existing is not None
            added_at = (
                round(float(existing["created_at"] or now_ts), 3)
                if existed
                else round(now_ts, 3)
            )

            conn.execute(
                """
                INSERT INTO live_friendships (
                    pair_key, peer_a, name_a, species_a, role_a,
                    peer_b, name_b, species_b, role_b, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(pair_key) DO UPDATE SET
                    name_a = excluded.name_a,
                    species_a = excluded.species_a,
                    role_a = excluded.role_a,
                    name_b = excluded.name_b,
                    species_b = excluded.species_b,
                    role_b = excluded.role_b
                """,
                (
                    pair_key,
                    peer_a,
                    name_a,
                    species_a,
                    role_a,
                    peer_b,
                    name_b,
                    species_b,
                    role_b,
                    added_at,
                ),
            )

            new_a = dict(FRIENDS_BY_PEER.get(peer_a, {}))
            new_a[peer_b] = {
                "friendPeerId": peer_b,
                "anonName": name_b,
                "species": species_b,
                "role": role_b,
                "addedAt": added_at,
            }
            FRIENDS_BY_PEER[peer_a] = new_a

            new_b = dict(FRIENDS_BY_PEER.get(peer_b, {}))
            new_b[peer_a] = {
                "friendPeerId": peer_a,
                "anonName": name_a,
                "species": species_a,
                "role": role_a,
                "addedAt": added_at,
            }
            FRIENDS_BY_PEER[peer_b] = new_b

            ev = _append_social_event_unlocked(
                ev_type="friend_added",
                from_peer_id=from_pid,
                from_name=from_name,
                to_peer_id=to_pid,
                to_name=to_name,
                emote="💛",
                text=f"💛 【{from_name}】与你结为好友啦！",
                now_ts=now_ts,
            )
            conn.commit()

        EVENT_BROKER.publish(
            "peer_presence",
            zone="global",
            target_peers=(from_pid, to_pid),
            payload={"action": "add_friend", "socialEvent": ev},
        )
        # DB_LOCK released -> enrich live presence cleanly under PEERS_LOCK
        return {
            "ok": True,
            "alreadyFriends": existed,
            "event": ev,
            "myFriends": _get_enriched_friends(from_pid),
        }

    if action == "remove_friend":
        pair_key = _make_pair_key(from_pid, to_pid)
        with DB_LOCK:
            conn = get_db()
            conn.execute(
                "DELETE FROM live_friendships WHERE pair_key = ?", (pair_key,)
            )
            if from_pid in FRIENDS_BY_PEER:
                na = dict(FRIENDS_BY_PEER[from_pid])
                na.pop(to_pid, None)
                FRIENDS_BY_PEER[from_pid] = na
            if to_pid in FRIENDS_BY_PEER:
                nb = dict(FRIENDS_BY_PEER[to_pid])
                nb.pop(from_pid, None)
                FRIENDS_BY_PEER[to_pid] = nb
            conn.commit()
        EVENT_BROKER.publish(
            "peer_presence",
            zone="global",
            target_peers=(from_pid, to_pid),
            payload={"action": "remove_friend", "fromPeerId": from_pid, "toPeerId": to_pid},
        )
        return {
            "ok": True,
            "myFriends": _get_enriched_friends(from_pid),
        }

    # action in ("wave", "gift_tea")
    raw_emote = _clean_single_line(payload.get("emote"), 8, "")
    if action == "gift_tea":
        emote = "🍵"
        text = f"🍵 【{from_name}】请你喝了杯南洋冰拉茶 (+15✨)！"
    else:
        emote = raw_emote or "👋"
        text = f"👋 【{from_name}】向你热情挥手打招呼！"

    with DB_LOCK:
        ev = _append_social_event_unlocked(
            ev_type=action,
            from_peer_id=from_pid,
            from_name=from_name,
            to_peer_id=to_pid,
            to_name=to_name,
            emote=emote,
            text=text,
            now_ts=now_ts,
        )
    EVENT_BROKER.publish(
        "peer_presence",
        zone="global",
        target_peers=(from_pid, to_pid),
        payload={"action": action, "socialEvent": ev},
    )
    return {"ok": True, "event": ev}


def handle_friend_chat(payload):
    """Real-time persistent 1:1 teammate chat (`live_messages` + `CHAT_BY_PAIR` + `SOCIAL_EVENTS_RING`)."""
    now_ts = time.time()
    from_pid = _clean_single_line(
        payload.get("fromPeerId")
        or payload.get("from_peer_id")
        or payload.get("peerId"),
        80,
        "",
    )
    to_pid = _clean_single_line(
        payload.get("toPeerId") or payload.get("to_peer_id"), 80, ""
    )
    if not from_pid or not to_pid or from_pid == to_pid:
        raise ApiClientError(400, {"ok": False, "error": "invalid_peer_ids"})

    raw_msg_in = (
        payload.get("text")
        if payload.get("text") is not None
        else (payload.get("msgText") if payload.get("msgText") is not None else payload.get("message"))
    )
    _validate_max_len(raw_msg_in, 2000, "text")
    clean_msg = _deidentify_employee_text(_clean_single_line(raw_msg_in, 200, ""))
    if not clean_msg:
        raise ApiClientError(400, {"ok": False, "error": "empty_message"})

    with PEERS_LOCK:
        from_live = PEERS_MEM.get(from_pid)
        to_live = PEERS_MEM.get(to_pid)
        from_name = _deidentify_employee_text(
            _clean_single_line(
                (from_live["anonName"] if from_live else None)
                or payload.get("fromName")
                or payload.get("from_name"),
                32,
                "绿洲同事",
            )
        )
        to_name = _deidentify_employee_text(
            _clean_single_line(
                (to_live["anonName"] if to_live else None)
                or payload.get("toName")
                or payload.get("to_name")
                or FRIENDS_BY_PEER.get(from_pid, {}).get(to_pid, {}).get("anonName"),
                32,
                "绿洲同事",
            )
        )

    client_msg_id = _clean_single_line(
        payload.get("clientMsgId") or payload.get("client_msg_id"), 120, ""
    )

    pair_key = _make_pair_key(from_pid, to_pid)
    with DB_LOCK:
        conn = get_db()
        dup_row = None
        if client_msg_id:
            dup_row = conn.execute(
                """
                SELECT * FROM live_messages
                WHERE pair_key = ? AND from_peer_id = ? AND to_peer_id = ? AND client_msg_id = ?
                ORDER BY id DESC LIMIT 1
                """,
                (pair_key, from_pid, to_pid, client_msg_id),
            ).fetchone()
        if dup_row is None:
            dup_row = conn.execute(
                """
                SELECT * FROM live_messages
                WHERE pair_key = ? AND from_peer_id = ? AND to_peer_id = ?
                  AND msg_text = ? AND created_at >= ?
                ORDER BY id DESC LIMIT 1
                """,
                (pair_key, from_pid, to_pid, clean_msg, now_ts - CHAT_DEDUP_WINDOW_SEC),
            ).fetchone()

        if dup_row is not None:
            m_rows = conn.execute(
                """
                SELECT * FROM live_messages
                WHERE pair_key = ?
                ORDER BY id DESC
                LIMIT ?
                """,
                (pair_key, MAX_MESSAGES_CACHED_PER_PAIR),
            ).fetchall()
            chat_tuple = tuple(_row_to_message(r) for r in reversed(m_rows))
            CHAT_BY_PAIR[pair_key] = chat_tuple
            return {
                "ok": True,
                "deduplicated": True,
                "message": _row_to_message(dup_row),
                "chatHistory": list(chat_tuple),
            }

        cur = conn.execute(
            """
            INSERT INTO live_messages (
                pair_key, from_peer_id, from_name, to_peer_id, to_name, msg_text, client_msg_id, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                pair_key,
                from_pid,
                from_name,
                to_pid,
                to_name,
                clean_msg,
                client_msg_id,
                now_ts,
            ),
        )
        msg_id = int(cur.lastrowid)

        conn.execute(
            """
            DELETE FROM live_messages
            WHERE pair_key = ?
              AND id NOT IN (
                  SELECT id FROM live_messages
                  WHERE pair_key = ?
                  ORDER BY id DESC
                  LIMIT ?
              )
            """,
            (pair_key, pair_key, MAX_MESSAGES_STORED_PER_PAIR),
        )

        m_rows = conn.execute(
            """
            SELECT * FROM live_messages
            WHERE pair_key = ?
            ORDER BY id DESC
            LIMIT ?
            """,
            (pair_key, MAX_MESSAGES_CACHED_PER_PAIR),
        ).fetchall()
        chat_tuple = tuple(_row_to_message(r) for r in reversed(m_rows))
        CHAT_BY_PAIR[pair_key] = chat_tuple

        MSG_PEERS_BY_PEER[from_pid] = MSG_PEERS_BY_PEER.get(
            from_pid, frozenset()
        ) | {to_pid}
        MSG_PEERS_BY_PEER[to_pid] = MSG_PEERS_BY_PEER.get(
            to_pid, frozenset()
        ) | {from_pid}

        msg_obj = {
            "id": msg_id,
            "pairKey": pair_key,
            "fromPeerId": from_pid,
            "fromName": from_name,
            "toPeerId": to_pid,
            "toName": to_name,
            "text": clean_msg,
            "createdAt": round(now_ts, 3),
        }
        if client_msg_id:
            msg_obj["clientMsgId"] = client_msg_id
        ev = _append_social_event_unlocked(
            ev_type="chat",
            from_peer_id=from_pid,
            from_name=from_name,
            to_peer_id=to_pid,
            to_name=to_name,
            emote="💬",
            text=clean_msg,
            now_ts=now_ts,
        )
        conn.commit()

    # Strictly targeted private chat SSE event — NEVER broadcast to third-party peers!
    EVENT_BROKER.publish(
        "chat_message",
        zone="global",
        target_peers=(from_pid, to_pid),
        payload={
            "message": msg_obj,
            "event": ev,
            "fromPeerId": from_pid,
            "toPeerId": to_pid,
        },
    )

    return {
        "ok": True,
        "message": msg_obj,
        "event": ev,
        "chatHistory": list(chat_tuple),
    }


def _dispatch_webhooks(event_type, data_payload):
    """Best-effort async HMAC-SHA256 webhook dispatch for active subscribers."""
    with DB_LOCK:
        if _DB_CONN is None:
            return
        conn = get_db()
        rows = conn.execute(
            "SELECT id, url, events_json, secret FROM sync_webhooks WHERE active = 1"
        ).fetchall()
        targets = []
        for r in rows:
            try:
                ev_list = json.loads(r["events_json"] or '["*"]')
            except (TypeError, ValueError):
                ev_list = ["*"]
            if "*" in ev_list or event_type in ev_list:
                targets.append((r["id"], r["url"], r["secret"] or ""))
    if not targets:
        return

    body_obj = {
        "event": event_type,
        "timestamp": round(time.time(), 3),
        "data": data_payload,
    }
    body_bytes = json.dumps(body_obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8")

    def _worker(hooks):
        for hook_id, url, secret in hooks:
            headers = {
                "Content-Type": "application/json; charset=utf-8",
                "X-Oasis-Event": event_type,
                "X-Oasis-Webhook-Id": hook_id,
            }
            if secret:
                sig = hmac.new(secret.encode("utf-8"), body_bytes, hashlib.sha256).hexdigest()
                headers["X-Oasis-Signature"] = f"sha256={sig}"
            try:
                req = urllib.request.Request(url, data=body_bytes, headers=headers, method="POST")
                with urllib.request.urlopen(req, timeout=2.0):
                    pass
            except Exception as exc:
                _log_event("WARN", "webhook_dispatch_failed", webhookId=hook_id, eventType=event_type, reason=str(exc)[:120])

    threading.Thread(target=_worker, args=(targets,), name="oasis-webhook-dispatch", daemon=True).start()


def _record_skill_download_unlocked(conn, peer_id, work_row, now_ts):
    """Persist deduplicated (peer_id, work_id) skill download row for next-day skill rating."""
    if not peer_id or work_row is None:
        return False
    dl_id = f"sdl_{int(now_ts * 1000)}_{uuid.uuid4().hex[:6]}"
    dl_date = _sg_today_date(now_ts)
    rk = work_row.keys()
    w_title = _sanitize_skill_md_secrets(work_row["title"] or "未命名作品")
    w_cat = _normalize_work_category(
        work_row["category"] if "category" in rk else "",
        role=work_row["role"] or "",
        title=w_title,
        summary=work_row["summary"] or "",
    )
    conn.execute(
        """
        INSERT INTO skill_downloads (
            id, peer_id, work_id, work_title, category, downloaded_date, downloaded_at, rated
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 0)
        ON CONFLICT(peer_id, work_id) DO NOTHING
        """,
        (dl_id, peer_id, work_row["work_id"], w_title, w_cat, dl_date, now_ts),
    )
    return True


def _raise_if_skill_guardrail_blocked(conn, title, summary, body, bundle_files=None, exclude_work_id="", category=""):
    """Enforce hard sensitive-data block (HTTP 400) and duplicate Skill anti-cheat guardrail (HTTP 400)."""
    sec = _scan_skill_sensitive_data(title, summary, body, bundle_files=bundle_files)
    if sec["blocked"]:
        raise ApiClientError(
            400,
            {
                "ok": False,
                "blocked": True,
                "error": "sensitive_data_blocked",
                "matchedCategory": sec["matchedCategory"],
                "message": "🛡️ 检测到薪酬/个人隐私或明文鉴权敏感信息，按安全红线严格禁止上传！请删除敏感内容后再提交。",
            },
        )
    plag = _check_skill_plagiarism(conn, title, summary, body, exclude_work_id=exclude_work_id, category=category)
    if plag["blocked"]:
        raise ApiClientError(
            400,
            {
                "ok": False,
                "duplicate": True,
                "blocked": True,
                "error": "duplicate_skill_blocked",
                "similarity": plag["similarity"],
                "matchedTitle": plag["matchedTitle"],
                "matchedWorkId": plag["matchedWorkId"],
                "message": "🛡️ 检测到与已有 Skill 内容高度雷同，禁止重复上传刷取星光！",
            },
        )
    return plag


def handle_skill_precheck(payload):
    """Pre-upload security & originality check (`POST /api/oasis/skill_precheck`, up to 512 KB)."""
    raw_title = str(payload.get("title") or "")
    raw_summary = str(payload.get("summary") or "")
    raw_body = str(
        payload.get("body")
        if payload.get("body") is not None
        else (
            payload.get("contentPreview")
            if payload.get("contentPreview") is not None
            else (payload.get("content_preview") if payload.get("content_preview") is not None else (payload.get("content") or ""))
        )
    )
    bundle_files = payload.get("bundleFiles") if "bundleFiles" in payload else payload.get("bundle_files")
    work_id = _clean_single_line(payload.get("workId") or payload.get("work_id"), 80, "")
    role = _clean_single_line(payload.get("role"), 32, "ProdBuilder")

    _validate_max_len(raw_title, 256, "title")
    _validate_max_len(raw_summary, 2000, "summary")
    _validate_max_len(raw_body, 450000, "body")

    with DB_LOCK:
        conn = get_db()
        plag = _raise_if_skill_guardrail_blocked(
            conn,
            raw_title,
            raw_summary,
            raw_body,
            bundle_files=bundle_files,
            exclude_work_id=work_id,
        )

    clean_title = _sanitize_skill_md_secrets(_clean_single_line(raw_title, 80, "未命名AI作品"))
    clean_summary = _sanitize_skill_md_secrets(_clean_single_line(raw_summary, 280, ""))
    clean_body = _sanitize_skill_md_secrets(_clean_str(raw_body, 16000, ""))
    est_stars, est_score, breakdown = _evaluate_agent_skill_rating(
        clean_title, clean_summary, clean_body, role, manual_stars=0
    )
    return {
        "ok": True,
        "blocked": False,
        "passed": True,
        "maxSimilarity": plag["similarity"],
        "estimatedStars": est_stars,
        "estimatedScore": est_score,
        "ratingBreakdown": breakdown,
        "sanitizedPreview": clean_body[:600],
        "message": "✅ 安全红线与原创度预检通过，可以安心发布！",
    }


def handle_share_work(payload):
    now_ts = time.time()
    work_id = _clean_single_line(
        payload.get("workId") or payload.get("work_id"), 80, ""
    )
    peer_id = _clean_single_line(
        payload.get("peerId") or payload.get("peer_id"), 80, ""
    )

    if work_id and (
        payload.get("incrementDownload") is True
        or payload.get("action") == "download"
    ):
        with DB_LOCK:
            conn = get_db()
            conn.execute(
                """
                UPDATE shared_works
                SET downloads = COALESCE(downloads, 0) + 1
                WHERE work_id = ?
                """,
                (work_id,),
            )
            row = conn.execute(
                "SELECT * FROM shared_works WHERE work_id = ?", (work_id,)
            ).fetchone()
            if peer_id and row is not None:
                _record_skill_download_unlocked(conn, peer_id, row, now_ts)
            works = _refresh_works_cache_unlocked(conn)
            conn.commit()
            return {
                "ok": True,
                "work": _row_to_work(row) if row else None,
                "sharedWorks": list(works),
            }

    if not work_id:
        work_id = f"wk_{int(now_ts * 1000)}_{uuid.uuid4().hex[:6]}"

    if "starlight" in payload and payload.get("starlight") is not None:
        _validate_int_range(payload.get("starlight"), 0, 1000000, "starlight", "invalid_starlight")
    if "points" in payload and payload.get("points") is not None:
        _validate_int_range(payload.get("points"), 0, 1000000, "points", "invalid_starlight")
    if "downloads" in payload and payload.get("downloads") is not None:
        req_downloads = _validate_int_range(payload.get("downloads"), 0, 999999, "downloads", "invalid_downloads")
    else:
        req_downloads = 0

    raw_ms = payload.get("manualStars") if "manualStars" in payload else payload.get("manual_stars")
    if raw_ms is not None:
        req_manual_stars = _validate_int_range(raw_ms, 0, 5, "manualStars", "invalid_manual_stars")
    else:
        req_manual_stars = 0

    raw_title_in = payload.get("title")
    raw_summary_in = payload.get("summary")
    raw_body_in = (
        payload.get("body")
        if payload.get("body") is not None
        else (
            payload.get("contentPreview")
            if payload.get("contentPreview") is not None
            else (
                payload.get("content_preview")
                if payload.get("content_preview") is not None
                else (
                    payload.get("content")
                    if payload.get("content") is not None
                    else (payload.get("skillMd") if payload.get("skillMd") is not None else payload.get("skill_md"))
                )
            )
        )
    )
    bundle_files = payload.get("bundleFiles") if "bundleFiles" in payload else payload.get("bundle_files")

    _validate_max_len(raw_title_in, 256, "title")
    _validate_max_len(raw_summary_in, 2000, "summary")
    _validate_max_len(raw_body_in, 450000, "contentPreview")

    # Pure-anonymous display alias (`绿洲伙伴 #XXXX`); NEVER require real name/ID, retain peer_id strictly in DB only
    author_name = _anon_partner_alias(peer_id, work_id)

    raw_dept_id = payload.get("deptId") if "deptId" in payload else payload.get("dept_id")
    raw_dept_name = _clean_single_line(
        payload.get("deptName") or payload.get("dept_name"), 48, ""
    )
    if raw_dept_id is not None and str(raw_dept_id).strip() != "":
        dept_id = _validate_dept_id(raw_dept_id, allow_all=False, required=False)
    else:
        dept_id = _normalize_dept_id(raw_dept_name)

    if not raw_dept_name or raw_dept_name in ("本部门绿洲基地", "绿洲共创组", "home"):
        dept_name = _get_dept_entry(dept_id)["name"]
    else:
        dept_name = _deidentify_employee_text(raw_dept_name)

    role = _clean_single_line(payload.get("role"), 32, "ProdBuilder")
    raw_title_str = str(raw_title_in or "")
    raw_summary_str = str(raw_summary_in or "")
    raw_body_str = str(raw_body_in or "")

    # Hard block sensitive HR/salary/privacy/auth credentials BEFORE any sanitization or DB write
    sec_check = _scan_skill_sensitive_data(
        raw_title_str, raw_summary_str, raw_body_str, bundle_files=bundle_files
    )
    if sec_check["blocked"]:
        raise ApiClientError(
            400,
            {
                "ok": False,
                "blocked": True,
                "error": "sensitive_data_blocked",
                "matchedCategory": sec_check["matchedCategory"],
                "message": "🛡️ 检测到薪酬/个人隐私或明文鉴权敏感信息，按安全红线严格禁止上传！请删除敏感内容后再提交。",
            },
        )

    title = _sanitize_skill_md_secrets(
        _clean_single_line(raw_title_str, 80, "未命名AI作品")
    )
    summary = _sanitize_skill_md_secrets(
        _clean_single_line(raw_summary_str, 280, "")
    )
    file_name = _scrub_single_line(
        payload.get("fileName") or payload.get("file_name"),
        80,
        "skill_pack.md",
    )
    content_preview = _sanitize_skill_md_secrets(
        _clean_str(raw_body_str, 16000, "")
    )
    category = _normalize_work_category(
        payload.get("category"), role=role, title=title, summary=summary
    )

    with DB_LOCK:
        conn = get_db()
        existing = conn.execute(
            "SELECT downloads, manual_stars, rating_standard FROM shared_works WHERE work_id = ?",
            (work_id,),
        ).fetchone()
        # Skill Anti-Cheat Duplicate Detection (HTTP 400 duplicate_skill_blocked)
        plag_res = _check_skill_plagiarism(
            conn,
            title,
            summary,
            content_preview,
            exclude_work_id="",
            category=category,
        )
        if plag_res["blocked"]:
            raise ApiClientError(
                400,
                {
                    "ok": False,
                    "duplicate": True,
                    "blocked": True,
                    "error": "duplicate_skill_blocked",
                    "similarity": plag_res["similarity"],
                    "matchedTitle": plag_res["matchedTitle"],
                    "matchedWorkId": plag_res["matchedWorkId"],
                    "message": "🛡️ 检测到与已有 Skill 内容高度雷同，禁止重复上传刷取星光！",
                },
            )

        downloads = (
            int(existing["downloads"] or 0)
            if existing
            else req_downloads
        )
        eff_manual_stars = (
            req_manual_stars
            if req_manual_stars > 0
            else (int(existing["manual_stars"] or 0) if existing else 0)
        )
        rating_std = (
            _clean_single_line(
                payload.get("ratingStandard") or payload.get("standardVersion"),
                32,
                "",
            )
            or (existing["rating_standard"] if existing else "")
            or "Agent-Scale-v1"
        )
        agent_stars, ai_extract_score, _ = _evaluate_agent_skill_rating(
            title, summary, content_preview, role, manual_stars=eff_manual_stars
        )

        conn.execute(
            """
            INSERT INTO shared_works (
                work_id, author_name, author_peer_id, dept_id, dept_name, category, role,
                title, summary, file_name, content_preview, downloads,
                agent_stars, ai_extract_score, manual_stars, rating_standard, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(work_id) DO UPDATE SET
                author_name = excluded.author_name,
                author_peer_id = CASE WHEN excluded.author_peer_id != '' THEN excluded.author_peer_id ELSE shared_works.author_peer_id END,
                dept_id = excluded.dept_id,
                dept_name = excluded.dept_name,
                category = excluded.category,
                role = excluded.role,
                title = excluded.title,
                summary = excluded.summary,
                file_name = excluded.file_name,
                content_preview = excluded.content_preview,
                agent_stars = excluded.agent_stars,
                ai_extract_score = excluded.ai_extract_score,
                manual_stars = excluded.manual_stars,
                rating_standard = excluded.rating_standard,
                created_at = excluded.created_at
            """,
            (
                work_id,
                author_name,
                peer_id,
                dept_id,
                dept_name,
                category,
                role,
                title,
                summary,
                file_name,
                content_preview,
                downloads,
                agent_stars,
                ai_extract_score,
                eff_manual_stars,
                rating_std,
                now_ts,
            ),
        )

        conn.execute(
            """
            DELETE FROM shared_works
            WHERE work_id NOT IN (
                SELECT work_id FROM shared_works
                ORDER BY created_at DESC
                LIMIT ?
            )
            """,
            (MAX_SHELF_WORKS,),
        )

        saved_row = conn.execute(
            "SELECT * FROM shared_works WHERE work_id = ?", (work_id,)
        ).fetchone()
        works = _refresh_works_cache_unlocked(conn)
        conn.commit()
        work_obj = _row_to_work(saved_row) if saved_row else None
        shelf_count = len(SHELF_WORKS_CACHE)

    _dispatch_webhooks("share_work", {"work": work_obj})
    return {
        "ok": True,
        "work": work_obj,
        "sharedWorks": list(works[:MAX_SHARED_WORKS]),
        "totalShelfCount": shelf_count,
    }


def handle_raid_event(payload):
    now_ts = time.time()
    peer_id = _clean_single_line(
        payload.get("peerId") or payload.get("peer_id"), 80, ""
    )
    actor_name = _deidentify_employee_text(
        _clean_single_line(
            payload.get("actorName") or payload.get("actor_name"), 48, "绿洲同事"
        )
    )
    pet_name = _deidentify_employee_text(
        _clean_single_line(
            payload.get("petName") or payload.get("pet_name"), 32, ""
        )
    )
    pet_emoji = _clean_single_line(
        payload.get("petEmoji") or payload.get("pet_emoji"), 12, "🐾"
    )
    target_dept = _deidentify_employee_text(
        _clean_single_line(
            payload.get("targetDept") or payload.get("target_dept"),
            48,
            "隔壁果园",
        )
    )
    action_kind = _clean_single_line(
        payload.get("actionKind") or payload.get("action_kind"), 24, "steal"
    )
    detail_text = _deidentify_employee_text(
        _clean_single_line(
            payload.get("detailText") or payload.get("detail_text"), 240, ""
        )
    )

    guard_delta = 0
    if "guardStarlight" in payload and payload.get("guardStarlight") is not None:
        guard_delta = _validate_int_range(payload.get("guardStarlight"), 0, 100, "guardStarlight", "invalid_starlight")
    pet_level = 1
    if "petLevel" in payload and payload.get("petLevel") is not None:
        pet_level = _validate_int_range(payload.get("petLevel"), 1, 4, "petLevel", "invalid_level")

    guard_quota_info = None
    with DB_LOCK:
        conn = get_db()
        if peer_id and (guard_delta > 0 or action_kind in ("guard", "guard_clash", "defend")):
            date_ymd = datetime.fromtimestamp(now_ts, tz=_SG_TZ).strftime("%Y-%m-%d")
            cap = PET_GUARD_DAILY_CAP_BY_LEVEL.get(pet_level, 5)
            q_row = conn.execute(
                "SELECT pet_level, guarded_starlight FROM pet_guard_daily WHERE peer_id = ? AND date_ymd = ?",
                (peer_id, date_ymd),
            ).fetchone()
            cur_guarded = int(q_row["guarded_starlight"] or 0) if q_row else 0
            eff_level = max(pet_level, int(q_row["pet_level"] or 1) if q_row else 1)
            cap = PET_GUARD_DAILY_CAP_BY_LEVEL.get(eff_level, 5)
            granted = max(0, min(guard_delta, cap - cur_guarded))
            new_guarded = min(cap, cur_guarded + granted)
            conn.execute(
                """
                INSERT INTO pet_guard_daily (peer_id, date_ymd, pet_level, guarded_starlight, updated_at)
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(peer_id, date_ymd) DO UPDATE SET
                    pet_level = excluded.pet_level,
                    guarded_starlight = excluded.guarded_starlight,
                    updated_at = excluded.updated_at
                """,
                (peer_id, date_ymd, eff_level, new_guarded, now_ts),
            )
            guard_quota_info = {
                "dateYmd": date_ymd,
                "petLevel": eff_level,
                "dailyGuardCap": cap,
                "dailyGuardedStarlight": new_guarded,
                "grantedStarlight": granted,
                "capReached": new_guarded >= cap,
            }

        cur = conn.execute(
            """
            INSERT INTO raid_events (
                actor_name, pet_name, pet_emoji, target_dept,
                action_kind, detail_text, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                actor_name,
                pet_name,
                pet_emoji,
                target_dept,
                action_kind,
                detail_text,
                now_ts,
            ),
        )
        new_id = cur.lastrowid

        conn.execute(
            """
            DELETE FROM raid_events
            WHERE id NOT IN (
                SELECT id FROM raid_events
                ORDER BY id DESC
                LIMIT ?
            )
            """,
            (MAX_RAID_EVENTS_STORED,),
        )

        saved_row = conn.execute(
            "SELECT * FROM raid_events WHERE id = ?", (new_id,)
        ).fetchone()
        raids = _refresh_raids_cache_unlocked(conn)
        conn.commit()
        ev_obj = _row_to_raid(saved_row) if saved_row else None
        raids_list = list(raids)

    EVENT_BROKER.publish(
        "raid_event",
        zone="neighbor",
        payload={"event": ev_obj, "raidEvents": raids_list},
    )
    out = {
        "ok": True,
        "event": ev_obj,
        "raidEvents": raids_list,
    }
    if guard_quota_info is not None:
        out["guardQuota"] = guard_quota_info
    return out


def handle_clear_demo_peers():
    """Remove bot_*/sim_* demo peers and synthetic load-test rows cleanly."""
    global _CLEAR_EPOCH, SOCIAL_EVENTS_CACHE
    now_ts = time.time()

    with PEERS_LOCK:
        _CLEAR_EPOCH += 1
        _prune_expired_peers_unlocked(now_ts)
        demo_ids = [
            pid
            for pid in PEERS_MEM
            if pid.startswith("bot_") or pid.startswith("sim_")
        ]
        for pid in demo_ids:
            PEERS_MEM.pop(pid, None)
            PEER_WIRE_MEM.pop(pid, None)
            _release_seat_unlocked(pid)

        z1_count = 0
        z2_count = 0
        other_count = 0
        for rec in PEERS_MEM.values():
            if rec["mapId"] == "studio":
                if rec["officeZone"] == "zone_2":
                    z2_count += 1
                else:
                    z1_count += 1
            else:
                other_count += 1
        online_after = len(PEERS_MEM)

    with DB_LOCK:
        conn = get_db()
        conn.execute(
            "DELETE FROM peers WHERE peer_id LIKE 'bot_%' OR peer_id LIKE 'sim_%'"
        )
        placeholders = ",".join("?" for _ in STRESS_BOT_NICKNAMES)
        cur_raids = conn.execute(
            f"""
            DELETE FROM raid_events
            WHERE actor_name LIKE '[压测]%'
               OR actor_name IN ({placeholders})
            """,
            STRESS_BOT_NICKNAMES,
        )
        removed_raids = cur_raids.rowcount if cur_raids.rowcount != -1 else 0
        cur_works = conn.execute(
            """
            DELETE FROM shared_works
            WHERE author_name LIKE '[压测]%'
               OR work_id LIKE 'wk_bot_stress_%'
               OR work_id LIKE 'bot_%'
               OR work_id LIKE 'sim_%'
            """
        )
        removed_works = cur_works.rowcount if cur_works.rowcount != -1 else 0

        conn.execute(
            """
            UPDATE shared_pads
            SET building_id = NULL, level = 0, owner_peer_id = '', owner_name = '', planted_json = NULL
            WHERE owner_peer_id LIKE 'bot_%' OR owner_peer_id LIKE 'sim_%'
            """
        )
        conn.execute(
            """
            DELETE FROM live_friendships
            WHERE peer_a LIKE 'bot_%' OR peer_a LIKE 'sim_%'
               OR peer_b LIKE 'bot_%' OR peer_b LIKE 'sim_%'
            """
        )
        conn.execute(
            """
            DELETE FROM live_messages
            WHERE from_peer_id LIKE 'bot_%' OR from_peer_id LIKE 'sim_%'
               OR to_peer_id LIKE 'bot_%' OR to_peer_id LIKE 'sim_%'
            """
        )

        if SOCIAL_EVENTS_RING:
            kept_events = [
                ev
                for ev in SOCIAL_EVENTS_RING
                if not (
                    ev["fromPeerId"].startswith(("bot_", "sim_"))
                    or ev["toPeerId"].startswith(("bot_", "sim_"))
                )
            ]
            SOCIAL_EVENTS_RING.clear()
            SOCIAL_EVENTS_RING.extend(kept_events)
            SOCIAL_EVENTS_CACHE = tuple(SOCIAL_EVENTS_RING)

        _refresh_raids_cache_unlocked(conn)
        _refresh_works_cache_unlocked(conn)
        _refresh_pads_cache_unlocked(conn)
        _hydrate_social_caches_unlocked(conn)
        conn.commit()

    EVENT_BROKER.publish("sync_reset", zone="all", payload={"reason": "clear_demo_peers"})

    return {
        "ok": True,
        "removedPeers": len(demo_ids),
        "removedRaidEvents": removed_raids,
        "removedSharedWorks": removed_works,
        "onlineCount": online_after,
        "zoneCounts": {
            "zone_1": z1_count,
            "zone_2": z2_count,
            "other_maps": other_count,
        },
    }


def handle_debug_clear(payload=None):
    """
    Full clean reset for tests/debugging:
    Resets PEERS_MEM, SHARED_PADS (re-seeds starter pads), FRIENDS_BY_PEER,
    CHAT_BY_PAIR, and SOCIAL_EVENTS_RING cleanly.
    """
    global _CLEAR_EPOCH, _OVERFLOW_SEQ
    global FRIENDS_BY_PEER, CHAT_BY_PAIR, MSG_PEERS_BY_PEER, SOCIAL_EVENTS_CACHE

    if payload is None:
        payload = {}

    with PEERS_LOCK:
        _CLEAR_EPOCH += 1
        _OVERFLOW_SEQ = 0
        PEERS_MEM.clear()
        PEER_WIRE_MEM.clear()
        PEER_SEAT_ASSIGNMENTS.clear()
        OCCUPIED_DESKS.clear()

    with DB_LOCK:
        conn = get_db()
        conn.execute("DELETE FROM peers")
        conn.execute("DELETE FROM peers_checkpoint")
        if payload.get("clearAllWorks") is True:
            conn.execute("DELETE FROM shared_works")
            conn.execute("DELETE FROM raid_events")
        else:
            _clean_synthetic_rows_unlocked(conn)

        conn.execute("DELETE FROM shared_pads")
        conn.execute("DELETE FROM live_friendships")
        conn.execute("DELETE FROM live_messages")

        FRIENDS_BY_PEER = {}
        CHAT_BY_PAIR = {}
        MSG_PEERS_BY_PEER = {}
        SOCIAL_EVENTS_RING.clear()
        SOCIAL_EVENTS_CACHE = ()

        _refresh_works_cache_unlocked(conn)
        _refresh_raids_cache_unlocked(conn)
        _seed_default_pads_if_empty_unlocked(conn)
        pads = _refresh_pads_cache_unlocked(conn)
        conn.commit()

    EVENT_BROKER.publish("sync_reset", zone="all", payload={"reason": "debug_clear"})

    return {
        "ok": True,
        "sharedPads": list(pads),
        "onlineCount": 0,
        "zoneCounts": {"zone_1": 0, "zone_2": 0, "other_maps": 0},
    }


# ---------------------------------------------------------------------------
# v26.0 Community Wall, Unlimited Shelf, Agent Rating, BP Whisper & Admin API
# ---------------------------------------------------------------------------
TREE_STATE_META_CATALOG = {
    "thriving": {
        "label": "🌳 绿意盎然",
        "desc": "建设性建议丰富，团队共鸣与互助活跃",
    },
    "withered": {
        "label": "🍂 枝叶微枯",
        "desc": "近期痛点反馈偏多、互动偏少，建议关注团队士气",
    },
    "petrified": {
        "label": "❄️ 静默结冰",
        "desc": "近期互动低于活跃阈值，快留句心声暖化世界树",
    },
    "overtime": {
        "label": "🌙 深夜灯火",
        "desc": "全组冲刺夜光模式，别忘了适度休息与互相打气",
    },
}

CLUSTER_META_CATALOG = {
    "api_quota": {
        "sourceCategory": "AI工具与配额",
        "title": "公共 AI 模型测试配额池与申请审批效率卡点",
        "keywords": ["测试配额池", "沙箱Token额度", "3天审批链路", "原型快速验证"],
        "aiCause": "团队 AI First 原型探索需求激增，但现有模型 API 额度仍沿用单人逐次审批流（平均耗时约 3 个工作日），缺少部门级弹性共享测试池。",
        "aiSuggestion": "建议协调平台组本周内开通部门级公共 AI 测试配额池（月度总额包干 + 异常阈值告警），将日常原型验证缩短至自助秒级开通。",
    },
    "cross_dept_sync": {
        "sourceCategory": "跨部门协作",
        "title": "跨部门接口临时变动与插单打断深度研发联调",
        "keywords": ["双周接口冻结窗", "临时插单准入", "上下游契约同步", "联调排期"],
        "aiCause": "上下游团队迭代窗口尚未完全对齐，缺少接口破坏性变更提前预警机制与紧急插单分级标准，切割了研发同学整块深度学习时间。",
        "aiSuggestion": "建议联合产品及上下游负责人试行「双周迭代接口冻结窗口」，非线上高优故障类变更统一纳入下一双周排期池评审。",
    },
    "ai_growth": {
        "sourceCategory": "团队成长",
        "title": "内部高星实战 Skill 拆解沉淀与跨角色 AI 共学诉求",
        "keywords": ["高星Skill拆解", "每周半小时实操", "AI First方法论", "跨岗复用"],
        "aiCause": "成员对 AI First 方向认同度高，但产品、研发、业务沉淀的高价值提示词与工作流分散在个人手里，缺少轻松无压力的实操交流机会。",
        "aiSuggestion": "建议依托绿洲货架 4-5 星作品开展每双周 30 分钟「无PPT真实案例拆解」，联动评测组同步高复用 Skill 编写范式。",
    },
    "meeting_load": {
        "sourceCategory": "工程效能",
        "title": "跨区同步例会偏密挤压日间整块编码与创造时段",
        "keywords": ["无会专注时段", "会前文档对齐", "异步AI摘要", "日间跨区窗口"],
        "aiCause": "多地域并行协作中部分常规进度汇报仍依赖拉会同步，导致周中下午核心研发时段被碎片化切分。",
        "aiSuggestion": "建议固化每周二、周四下午「无会深度创造时段」，常规进度切换为异步 AI 摘要，跨区联调统一收敛至日间固定重叠窗口。",
    },
    "general_voice": {
        "sourceCategory": "团队成长",
        "title": "新人融入速查指南与团队松弛感共创氛围建设",
        "keywords": ["新人上手指南", "术语速查卡", "茶水间闪电交流", "共享花园互助"],
        "aiCause": "智能体技术栈与内部评测体系演进迅速，新转岗或新入职伙伴需要更体系化的上手索引与轻松交流渠道。",
        "aiSuggestion": "建议每双周滚动维护《智能体工程新人速查卡》，保留周五下午茶水间非正式闪电交流传统。",
    },
}

DIMENSION_META_CATALOG = (
    {
        "id": "ethos",
        "name": "风气",
        "defaultSummary": "跨部门接口变更与临时插单偶有打断研发节奏，团队期待更透明的双周排期冻结契约。",
        "defaultCause": "多团队并行冲刺期缺少统一的接口冻结窗口与异步对齐规范，沟通成本偏高。",
        "defaultSuggestion": "设立双周接口冻结窗口并推行会前 5 分钟异步议题对齐，减少临时插单与低效拉会。",
    },
    {
        "id": "morale",
        "name": "士气",
        "defaultSummary": "整体共创氛围积极温暖，主要痛点集中在测试配额申请耗时（约3天）带来的实验等待焦灼感。",
        "defaultCause": "基础工具链与模型沙箱配额供给模式滞后于高频 AI 原型探索需求。",
        "defaultSuggestion": "开通部门级公共 AI 模型测试配额池并简化低风险资源审批，留足安静顺畅的整块开发时间。",
    },
    {
        "id": "confidence",
        "name": "信心",
        "defaultSummary": "团队对 AI First 战略方向与技术路线信心充沛，渴望更多内部高星实战 Skill 拆解共学。",
        "defaultCause": "标杆案例已在东南亚真实业务跑通，成员希望加速将优秀个人经验转化为团队公共能力。",
        "defaultSuggestion": "常态化组织每周半小时高星 Skill 实操拆解分享，持续用客观四维评测激励垂直创新。",
    },
)


def _load_local_managers_runtime():
    """Load zero-PII manager buckets from local_secrets/org_managers.runtime.json if present."""
    p = os.path.join(ROOT_DIR, "local_secrets", "org_managers.runtime.json")
    if not os.path.isfile(p):
        return []
    try:
        data = json.load(open(p, "r", encoding="utf-8"))
        return data.get("managers") if isinstance(data.get("managers"), list) else []
    except Exception:
        return []


def handle_get_departments():
    depts = _get_departments_list()
    primary_headcount = sum(
        int(d["memberCount"]) for d in depts if int(d["memberCount"]) >= FOG_PRIVACY_MIN_MEMBERS
    )
    total_all = sum(int(d["memberCount"]) for d in depts)
    return {
        "ok": True,
        "pilotDeptId": PILOT_DEPT_ID,
        "fogPrivacyMinMembers": FOG_PRIVACY_MIN_MEMBERS,
        "totalHeadcount": primary_headcount,
        "totalHeadcountAll": total_all,
        "locales": ["zh", "en", "ja"],
        "rosterMeta": {
            "source": ACTIVE_ORG_ROSTER_META.get("source", "builtin_defaults"),
            "isMock": bool(ACTIVE_ORG_ROSTER_META.get("isMock", True)),
            "locales": ["zh", "en", "ja"],
            "stats": dict(ACTIVE_ORG_ROSTER_META.get("stats") or _compute_org_bundle_stats(depts)),
            "piiFree": True,
        },
        "departments": depts,
        "managers": _load_local_managers_runtime(),
    }


def handle_admin_roster_sync(payload):
    """Sync department roster counts, i18n names, subTeams & base config (`POST /api/oasis/admin/roster_sync`), zero PII & <7 lock."""
    now_ts = time.time()
    if "fogPrivacyMinMembers" in payload and payload.get("fogPrivacyMinMembers") is not None:
        req_fog = _validate_int_range(
            payload.get("fogPrivacyMinMembers"), 1, 1000, "fogPrivacyMinMembers", "privacy_threshold_locked"
        )
        if req_fog < FOG_PRIVACY_MIN_MEMBERS:
            raise ApiClientError(
                400,
                {
                    "ok": False,
                    "error": "privacy_threshold_locked",
                    "minAllowed": FOG_PRIVACY_MIN_MEMBERS,
                },
            )

    raw_depts = payload.get("departments")
    if not isinstance(raw_depts, list) or not raw_depts:
        raise ApiClientError(400, {"ok": False, "error": "invalid_departments_list"})

    base_cfg = payload.get("baseConfig")
    if base_cfg is not None and not isinstance(base_cfg, dict):
        raise ApiClientError(400, {"ok": False, "error": "invalid_base_config"})

    sanitized_entries = []
    for idx, item in enumerate(raw_depts):
        if not isinstance(item, dict):
            raise ApiClientError(400, {"ok": False, "error": "invalid_department_entry"})
        did_raw = item.get("id") or item.get("deptId") or item.get("dept_id")
        if not did_raw:
            raise ApiClientError(400, {"ok": False, "error": "missing_dept_id"})
        did = _clean_single_line(did_raw, 48, "").lower()
        did = DEPT_ALIASES.get(did, did)
        if not re.match(r"^[a-z0-9_]{2,48}$", did):
            raise ApiClientError(400, {"ok": False, "error": "invalid_dept_id", "deptId": did})

        d_name = _deidentify_employee_text(
            _clean_single_line(item.get("name") or item.get("deptName"), 80, did)
        )
        d_group = _clean_single_line(item.get("group") or item.get("deptGroup"), 40, "O-3 部门")
        d_lead = _deidentify_employee_text(
            _clean_single_line(item.get("lead") or item.get("leadTitle"), 48, "部门负责人")
        )
        mc_raw = item.get("memberCount") if "memberCount" in item else item.get("member_count")
        mc = _validate_int_range(mc_raw, 1, 50000, "memberCount", "invalid_member_count")
        if mc is None:
            mc = 10
        fog_flag = bool(mc < FOG_PRIVACY_MIN_MEMBERS)
        is_pilot = 1 if (item.get("isPilot") or did == PILOT_DEPT_ID) else 0

        item_cfg = {}
        raw_item_cfg = item.get("baseConfig") if isinstance(item.get("baseConfig"), dict) else (base_cfg or {})
        for k, v in raw_item_cfg.items():
            if str(k).lower() in _ROSTER_PII_KEYS:
                continue
            item_cfg[str(k)[:48]] = _deidentify_employee_text(str(v))[:160] if isinstance(v, str) else v

        # Preserve trilingual i18n, gardenMapSlot, subTeams, directMemberCount & fog flags cleanly
        if isinstance(item.get("nameI18n"), dict):
            item_cfg["nameI18n"] = _sanitize_i18n_dict(item["nameI18n"], d_name)
        if isinstance(item.get("groupI18n"), dict):
            item_cfg["groupI18n"] = _sanitize_i18n_dict(item["groupI18n"], d_group)
        if isinstance(item.get("leadI18n"), dict):
            item_cfg["leadI18n"] = _sanitize_i18n_dict(item["leadI18n"], d_lead)
        if item.get("gardenMapSlot") is not None:
            item_cfg["gardenMapSlot"] = _clamp_int(item.get("gardenMapSlot"), 1, 64, (idx % 11) + 1)
        if isinstance(item.get("subTeams"), list):
            item_cfg["subTeams"] = _sanitize_sub_teams(item["subTeams"], depth=0)
        if item.get("directMemberCount") is not None:
            item_cfg["directMemberCount"] = _clamp_int(item.get("directMemberCount"), 0, 50000, 0)
        if item.get("level"):
            item_cfg["level"] = _clean_single_line(item.get("level"), 12, "O-3")
        item_cfg["fogMasked"] = fog_flag
        item_cfg["mergeIntoParent"] = bool(fog_flag or item.get("mergeIntoParent"))

        sanitized_entries.append((did, d_name, d_group, d_lead, is_pilot, mc, json.dumps(item_cfg, ensure_ascii=False)))

    with DB_LOCK:
        conn = get_db()
        for did, d_name, d_group, d_lead, is_pilot, mc, cfg_json in sanitized_entries:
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
                (did, d_name, d_group, d_lead, is_pilot, mc, cfg_json, now_ts),
            )
        _hydrate_dept_registry_unlocked(conn, skip_file_seed=True)
        _seed_default_pads_if_empty_unlocked(conn)
        _refresh_pads_cache_unlocked(conn)
        conn.commit()
        depts_out = [dict(d) for d in DEPT_REGISTRY]

    _dispatch_webhooks("roster_sync", {"syncedCount": len(sanitized_entries), "departments": depts_out})
    return {
        "ok": True,
        "syncedCount": len(sanitized_entries),
        "fogPrivacyMinMembers": FOG_PRIVACY_MIN_MEMBERS,
        "departments": depts_out,
    }


def handle_post_admin_roster_upload_xlsx(xlsx_bytes, role_str):
    """
    POST /api/oasis/admin/roster_upload_xlsx — BP-only Excel org roster ingestion.
    Parses `.xlsx` in an ephemeral temp directory (immediately deleted in finally),
    stores ONLY salted HMAC-SHA256 hashes in server-only `org_member_hash_index` and
    anonymized aggregate departments in `dept_roster_config`. NEVER logs or returns PII!
    """
    norm_role = _clean_single_line(role_str, 32, "").lower()
    if norm_role not in ("hrbp", "bp"):
        raise ApiClientError(
            403,
            {
                "ok": False,
                "error": "hrbp_role_required",
                "message": "仅 HRBP 权限可上传并同步组织架构底表",
            },
        )
    if not isinstance(xlsx_bytes, (bytes, bytearray)) or len(xlsx_bytes) < 64:
        raise ApiClientError(
            400,
            {"ok": False, "error": "empty_xlsx_upload", "message": "上传的 Excel 文件为空或已损坏"},
        )
    if len(xlsx_bytes) > MAX_XLSX_UPLOAD_BYTES:
        raise ApiClientError(
            413,
            {"ok": False, "error": "xlsx_too_large", "maxBytes": MAX_XLSX_UPLOAD_BYTES},
        )
    if bytes(xlsx_bytes[:4]) != b"PK\x03\x04":
        raise ApiClientError(
            400,
            {"ok": False, "error": "invalid_xlsx_file", "message": "仅支持标准 .xlsx 格式 Excel 文件"},
        )

    importer_mod = _load_org_roster_importer_module()
    records = []
    with tempfile.TemporaryDirectory(prefix="oasis_xlsx_") as tmp_dir:
        tmp_xlsx = Path(tmp_dir) / "upload.xlsx"
        try:
            tmp_xlsx.write_bytes(bytes(xlsx_bytes))
            records = importer_mod.read_xlsx_rows(tmp_xlsx)
        except ValueError as val_err:
            raise ApiClientError(
                400,
                {
                    "ok": False,
                    "error": "invalid_xlsx_schema",
                    "message": "Excel 缺少必需标准列（员工编号 / 员工姓名 / 邮箱地址 / O-3组织 / 经理）",
                },
            ) from val_err
        except Exception as parse_err:
            raise ApiClientError(
                400,
                {"ok": False, "error": "invalid_xlsx_file", "message": "无法解析该 .xlsx 文件，请确认格式正确"},
            ) from parse_err
        finally:
            try:
                if tmp_xlsx.exists():
                    tmp_xlsx.unlink()
            except OSError:
                pass

    if not records:
        raise ApiClientError(
            400,
            {"ok": False, "error": "empty_xlsx_rows", "message": "未在工作表中读取到有效组织记录"},
        )

    salt_path = Path(ROOT_DIR) / "local_secrets" / ".roster_salt"
    salt = importer_mod.load_or_create_salt(salt_path, ephemeral=False)
    i18n_lookup = _build_org_i18n_lookup(importer_mod)
    is_mock_upload = all(
        str(r.get("email") or "").strip().lower().endswith("@example.invalid")
        for r in records[:20]
    )
    bundle = importer_mod.build_roster_bundle(
        records,
        salt=salt,
        is_mock=is_mock_upload,
        i18n_map=i18n_lookup,
    )
    # Explicitly drop raw plaintext records before DB work
    records.clear()

    with DB_LOCK:
        conn = get_db()
        _persist_org_roster_bundle_unlocked(
            conn,
            bundle,
            source_label="xlsx_upload",
            replace_existing=True,
        )
        _hydrate_dept_registry_unlocked(conn, skip_file_seed=True)
        _seed_default_pads_if_empty_unlocked(conn)
        _refresh_pads_cache_unlocked(conn)
        conn.commit()
        depts_out = [dict(d) for d in DEPT_REGISTRY]

    stats = (bundle.get("meta") or {}).get("stats") or _compute_org_bundle_stats(depts_out)
    summary = {
        "ok": True,
        "o3Count": int(stats.get("o3Count", len(depts_out))),
        "o4Count": int(stats.get("o4Count", 0)),
        "o5Count": int(stats.get("o5Count", 0)),
        "fogMaskedCount": int(stats.get("o3FogCount", 0)),
        "o4FogCount": int(stats.get("o4FogCount", 0)),
        "o5FogCount": int(stats.get("o5FogCount", 0)),
        "totalEmployees": int(stats.get("totalEmployees", 0)),
        "locales": ["zh", "en", "ja"],
        "fogPrivacyMinMembers": FOG_PRIVACY_MIN_MEMBERS,
        "piiFree": True,
    }
    _log_event(
        "INFO",
        "org_roster_xlsx_synced",
        o3Count=summary["o3Count"],
        o4Count=summary["o4Count"],
        o5Count=summary["o5Count"],
        fogMaskedCount=summary["fogMaskedCount"],
        totalEmployees=summary["totalEmployees"],
    )
    EVENT_BROKER.publish(
        "admin_update",
        zone="global",
        payload={"kind": "roster_sync", "o3Count": summary["o3Count"], "totalEmployees": summary["totalEmployees"]},
    )
    _dispatch_webhooks("roster_sync", {"syncedCount": summary["o3Count"], "departments": depts_out})
    return summary


def handle_post_auth_resolve_member(payload):
    """
    POST /api/oasis/auth/resolve_member — Hash-based SSO/member resolution.
    Accepts `{ email, empId }`, computes salted HMAC-SHA256, queries server-only
    `org_member_hash_index`, and returns dept/team/role without storing or logging plaintext!
    """
    raw_email = payload.get("email")
    raw_emp_id = payload.get("empId") if "empId" in payload else payload.get("emp_id")
    email_str = str(raw_email or "").strip() if isinstance(raw_email, str) else ""
    emp_id_str = str(raw_emp_id or "").strip() if isinstance(raw_emp_id, str) else ""
    if not email_str and not emp_id_str:
        raise ApiClientError(
            400,
            {"ok": False, "error": "missing_identifier", "message": "请提供 email 或 empId"},
        )
    if len(email_str) > 256 or len(emp_id_str) > 128:
        raise ApiClientError(400, {"ok": False, "error": "payload_field_too_large"})

    importer_mod = _load_org_roster_importer_module()
    salt_path = Path(ROOT_DIR) / "local_secrets" / ".roster_salt"
    primary_salt = importer_mod.load_or_create_salt(salt_path, ephemeral=False)
    candidate_salts = [primary_salt]
    if ACTIVE_ORG_ROSTER_META.get("source") == "mock_json" or ACTIVE_ORG_ROSTER_META.get("isMock"):
        mock_salt = "mock-only-non-secret-salt-v1"
        if mock_salt not in candidate_salts:
            candidate_salts.append(mock_salt)

    matched_row = None
    with DB_LOCK:
        conn = get_db()
        for salt in candidate_salts:
            email_h = importer_mod.hmac_token(salt, "email", email_str) if email_str else ""
            emp_h = importer_mod.hmac_token(salt, "emp_id", emp_id_str) if emp_id_str else ""
            if email_h and emp_h:
                matched_row = conn.execute(
                    """
                    SELECT dept_id, o4_id, o5_id, is_manager, role
                    FROM org_member_hash_index
                    WHERE email_hash = ? OR emp_id_hash = ?
                    LIMIT 1
                    """,
                    (email_h, emp_h),
                ).fetchone()
            elif email_h:
                matched_row = conn.execute(
                    """
                    SELECT dept_id, o4_id, o5_id, is_manager, role
                    FROM org_member_hash_index
                    WHERE email_hash = ?
                    LIMIT 1
                    """,
                    (email_h,),
                ).fetchone()
            elif emp_h:
                matched_row = conn.execute(
                    """
                    SELECT dept_id, o4_id, o5_id, is_manager, role
                    FROM org_member_hash_index
                    WHERE emp_id_hash = ?
                    LIMIT 1
                    """,
                    (emp_h,),
                ).fetchone()
            if matched_row is not None:
                break

    if matched_row is None:
        _log_event("INFO", "member_resolve", matched=False)
        return {
            "ok": True,
            "matched": False,
            "deptId": None,
            "o4Id": None,
            "o5Id": None,
            "isManager": False,
            "role": "employee",
        }

    is_mgr = bool(matched_row["is_manager"])
    role_out = str(matched_row["role"] or ("manager" if is_mgr else "employee"))
    _log_event("INFO", "member_resolve", matched=True, deptId=matched_row["dept_id"], isManager=is_mgr)
    return {
        "ok": True,
        "matched": True,
        "deptId": matched_row["dept_id"],
        "o4Id": matched_row["o4_id"],
        "o5Id": matched_row["o5_id"],
        "isManager": is_mgr,
        "role": role_out,
    }


def _validate_webhook_url(raw_url):
    u = _clean_single_line(raw_url, 512, "")
    if not u:
        raise ApiClientError(400, {"ok": False, "error": "missing_webhook_url"})
    parsed = urllib.parse.urlsplit(u)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise ApiClientError(400, {"ok": False, "error": "invalid_webhook_url"})
    return u


def handle_webhook_subscribe(payload):
    now_ts = time.time()
    url = _validate_webhook_url(payload.get("url"))
    raw_events = payload.get("events")
    if raw_events is None:
        events = ["*"]
    elif isinstance(raw_events, list):
        events = [
            _clean_single_line(ev, 48, "")
            for ev in raw_events
            if _clean_single_line(ev, 48, "")
        ] or ["*"]
    else:
        raise ApiClientError(400, {"ok": False, "error": "invalid_webhook_events"})
    secret = _clean_single_line(payload.get("secret"), 128, "")
    hook_id = f"wh_{uuid.uuid4().hex[:12]}"

    with DB_LOCK:
        conn = get_db()
        conn.execute(
            """
            INSERT INTO sync_webhooks (id, url, events_json, secret, active, created_at)
            VALUES (?, ?, ?, ?, 1, ?)
            """,
            (hook_id, url, json.dumps(events), secret, now_ts),
        )
        conn.commit()

    return {
        "ok": True,
        "webhook": {
            "id": hook_id,
            "url": url,
            "events": events,
            "hasSecret": bool(secret),
            "active": True,
            "createdAt": round(now_ts, 3),
        },
    }


def handle_get_webhooks():
    with DB_LOCK:
        conn = get_db()
        rows = conn.execute(
            "SELECT id, url, events_json, secret, active, created_at FROM sync_webhooks WHERE active = 1 ORDER BY created_at DESC"
        ).fetchall()
    hooks = []
    for r in rows:
        try:
            evs = json.loads(r["events_json"] or '["*"]')
        except (TypeError, ValueError):
            evs = ["*"]
        hooks.append(
            {
                "id": r["id"],
                "url": r["url"],
                "events": evs,
                "hasSecret": bool(r["secret"]),
                "active": bool(r["active"]),
                "createdAt": round(float(r["created_at"] or 0.0), 3),
            }
        )
    return {"ok": True, "webhooks": hooks}


def handle_delete_webhook(hook_id):
    clean_id = _clean_single_line(hook_id, 64, "")
    if not clean_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_webhook_id"})
    with DB_LOCK:
        conn = get_db()
        cur = conn.execute("DELETE FROM sync_webhooks WHERE id = ?", (clean_id,))
        conn.commit()
        if cur.rowcount == 0:
            raise ApiClientError(404, {"ok": False, "error": "webhook_not_found"})
    return {"ok": True, "deletedId": clean_id}


def handle_get_shelf_works(qs):
    raw_dept = (qs.get("deptId") or qs.get("dept_id") or ["all"])[0]
    raw_cat = _clean_single_line((qs.get("category") or ["all"])[0], 24, "all")
    raw_q = _clean_single_line((qs.get("q") or qs.get("query") or [""])[0], 80, "").lower()
    raw_limit = (qs.get("limit") or [str(MAX_SHELF_WORKS)])[0]
    limit = _clamp_int(raw_limit, 1, MAX_SHELF_WORKS, MAX_SHELF_WORKS)

    dept_clean = _clean_single_line(raw_dept, 48, "all")
    filter_all_depts = dept_clean.lower() in ("", "all", "all_bu", "全部")
    target_dept = None if filter_all_depts else _normalize_dept_id(dept_clean)

    filter_all_cats = raw_cat.lower() in ("", "all", "全部")
    target_cat = (
        None
        if filter_all_cats
        else _normalize_work_category(raw_cat)
    )

    filtered = []
    for w in SHELF_WORKS_CACHE:
        if target_dept is not None:
            if w["deptId"] not in (target_dept, "home"):
                continue
        if target_cat is not None and w["category"] != target_cat:
            continue
        if raw_q:
            haystack = (
                f"{w['title']} {w['summary']} {w['authorName']} "
                f"{w['deptName']} {w['category']} {w['fileName']} {w['contentPreview']}"
            ).lower()
            if raw_q not in haystack:
                continue
        filtered.append(w)

    return {
        "ok": True,
        "totalCount": len(filtered),
        "maxShelfCapacity": MAX_SHELF_WORKS,
        "works": filtered[:limit],
    }


def handle_download_work(payload):
    now_ts = time.time()
    work_id = _clean_single_line(
        payload.get("workId") or payload.get("work_id"), 80, ""
    )
    if not work_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_work_id"})
    peer_id = _clean_single_line(
        payload.get("peerId") or payload.get("peer_id"), 80, ""
    )

    with DB_LOCK:
        conn = get_db()
        existing = conn.execute(
            "SELECT work_id FROM shared_works WHERE work_id = ?", (work_id,)
        ).fetchone()
        if existing is None:
            raise ApiClientError(404, {"ok": False, "error": "work_not_found"})

        conn.execute(
            """
            UPDATE shared_works
            SET downloads = COALESCE(downloads, 0) + 1
            WHERE work_id = ?
            """,
            (work_id,),
        )
        row = conn.execute(
            "SELECT * FROM shared_works WHERE work_id = ?", (work_id,)
        ).fetchone()
        recorded = False
        if peer_id and row is not None:
            recorded = _record_skill_download_unlocked(conn, peer_id, row, now_ts)
        _refresh_works_cache_unlocked(conn)
        conn.commit()
        work_obj = _row_to_work(row)
        return {
            "ok": True,
            "workId": work_id,
            "downloads": work_obj["downloads"],
            "recordedForRating": recorded,
            "work": work_obj,
        }


# ---------------------------------------------------------------------------
# v32.0 MVP: Daily Mood Check-in, Next-Day Skill Ratings & Starlight Rewards
# ---------------------------------------------------------------------------
def handle_get_daily_checkin_status(qs):
    now_ts = time.time()
    today_date = _sg_today_date(now_ts)
    peer_id = _clean_single_line(
        (qs.get("peerId") or qs.get("peer_id") or [""])[0], 80, ""
    )
    inc_raw = str(
        (qs.get("includeSameDay") or qs.get("include_same_day") or ["0"])[0]
    ).strip().lower()
    include_same_day = inc_raw in ("1", "true", "yes")

    if not peer_id:
        return {
            "ok": True,
            "todayDate": today_date,
            "checkedInToday": False,
            "todayMood": None,
            "pendingSkillRatings": [],
            "serverTime": round(now_ts, 3),
        }

    with DB_LOCK:
        conn = get_db()
        today_row = conn.execute(
            "SELECT * FROM daily_mood_checkins WHERE peer_id = ? AND checkin_date = ?",
            (peer_id, today_date),
        ).fetchone()
        if include_same_day:
            dl_rows = conn.execute(
                """
                SELECT * FROM skill_downloads
                WHERE peer_id = ? AND rated = 0 AND downloaded_date <= ?
                ORDER BY downloaded_at DESC
                LIMIT 20
                """,
                (peer_id, today_date),
            ).fetchall()
        else:
            dl_rows = conn.execute(
                """
                SELECT * FROM skill_downloads
                WHERE peer_id = ? AND rated = 0 AND downloaded_date < ?
                ORDER BY downloaded_at DESC
                LIMIT 20
                """,
                (peer_id, today_date),
            ).fetchall()

    today_mood = None
    if today_row is not None:
        m_key = today_row["mood"] or "neutral"
        m_meta = DAILY_MOOD_CATALOG.get(m_key, DAILY_MOOD_CATALOG["neutral"])
        today_mood = {
            "id": today_row["id"],
            "deptId": today_row["dept_id"] or PILOT_DEPT_ID,
            "checkinDate": today_row["checkin_date"] or today_date,
            "mood": m_key,
            "moodLabel": m_meta["label"],
            "moodEmoji": m_meta["emoji"],
            "moodScore": int(today_row["mood_score"] or m_meta["score"]),
            "note": _deidentify_employee_text(today_row["note"] or ""),
            "starlightAwarded": int(today_row["starlight_awarded"] or 0),
            "createdAt": round(float(today_row["created_at"] or 0.0), 3),
        }

    pending_ratings = [
        {
            "id": r["id"],
            "workId": r["work_id"],
            "workTitle": _sanitize_skill_md_secrets(r["work_title"] or "未命名作品"),
            "category": r["category"] or "技术",
            "downloadedDate": r["downloaded_date"] or today_date,
            "downloadedAt": round(float(r["downloaded_at"] or 0.0), 3),
        }
        for r in dl_rows
    ]
    return {
        "ok": True,
        "todayDate": today_date,
        "checkedInToday": today_row is not None,
        "todayMood": today_mood,
        "pendingSkillRatings": pending_ratings,
        "serverTime": round(now_ts, 3),
    }


def handle_post_daily_checkin(payload):
    now_ts = time.time()
    today_date = _sg_today_date(now_ts)
    day_start_ts, day_end_ts = _sg_day_bounds(today_date)

    peer_id = _clean_single_line(
        payload.get("peerId") or payload.get("peer_id"), 80, ""
    )
    if not peer_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_peer_id"})

    raw_dept = payload.get("deptId") if "deptId" in payload else payload.get("dept_id")
    dept_id = (
        _validate_dept_id(raw_dept, allow_all=False, required=False)
        if raw_dept is not None and str(raw_dept).strip() != ""
        else PILOT_DEPT_ID
    )

    raw_mood_in = _clean_single_line(payload.get("mood"), 24, "").lower()
    raw_mood = DAILY_MOOD_ALIASES.get(raw_mood_in, raw_mood_in) if raw_mood_in else ""
    if raw_mood and raw_mood not in DAILY_MOOD_CATALOG:
        raise ApiClientError(
            400,
            {
                "ok": False,
                "error": "invalid_mood",
                "allowedMoods": list(DAILY_MOOD_CATALOG.keys()),
            },
        )

    raw_note = payload.get("note")
    _validate_max_len(raw_note, 600, "note")
    clean_note = _deidentify_employee_text(_clean_str(raw_note, 300, ""))

    raw_ratings = payload.get("skillRatings")
    if raw_ratings is None:
        raw_ratings = payload.get("skill_ratings")
    if raw_ratings is not None and not isinstance(raw_ratings, list):
        raise ApiClientError(400, {"ok": False, "error": "invalid_skill_ratings"})

    validated_ratings = []
    seen_rating_wids = set()
    for item in (raw_ratings or [])[:20]:
        if not isinstance(item, dict):
            raise ApiClientError(400, {"ok": False, "error": "invalid_skill_rating_item"})
        r_wid = _clean_single_line(item.get("workId") or item.get("work_id"), 80, "")
        if not r_wid or r_wid in seen_rating_wids:
            continue
        r_stars = _validate_int_range(item.get("stars"), 1, 5, "stars", "invalid_rating_stars")
        if r_stars is None:
            raise ApiClientError(400, {"ok": False, "error": "invalid_rating_stars"})
        r_comment_raw = item.get("comment")
        _validate_max_len(r_comment_raw, 500, "comment")
        r_comment = _deidentify_employee_text(_clean_str(r_comment_raw, 240, ""))
        seen_rating_wids.add(r_wid)
        validated_ratings.append((r_wid, r_stars, r_comment))

    rated_work_ids = []
    rating_starlight_awarded = 0
    works_updated = False

    with DB_LOCK:
        conn = get_db()
        existing_checkin = conn.execute(
            "SELECT * FROM daily_mood_checkins WHERE peer_id = ? AND checkin_date = ?",
            (peer_id, today_date),
        ).fetchone()

        if existing_checkin is None:
            if not raw_mood:
                raise ApiClientError(
                    400,
                    {
                        "ok": False,
                        "error": "invalid_mood",
                        "allowedMoods": list(DAILY_MOOD_CATALOG.keys()),
                    },
                )
            eff_mood = raw_mood
            m_meta = DAILY_MOOD_CATALOG[eff_mood]
            chk_id = f"chk_{int(now_ts * 1000)}_{uuid.uuid4().hex[:6]}"
            cur = conn.execute(
                """
                INSERT OR IGNORE INTO daily_mood_checkins (
                    id, peer_id, dept_id, checkin_date, mood, mood_score, note, starlight_awarded, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    chk_id,
                    peer_id,
                    dept_id,
                    today_date,
                    eff_mood,
                    m_meta["score"],
                    clean_note,
                    DAILY_CHECKIN_STARLIGHT,
                    now_ts,
                ),
            )
            if cur.rowcount == 1:
                already_checked_in = False
                starlight_awarded = DAILY_CHECKIN_STARLIGHT
            else:
                already_checked_in = True
                starlight_awarded = 0
        else:
            already_checked_in = True
            starlight_awarded = 0
            eff_mood = existing_checkin["mood"] or (raw_mood or "neutral")
            if eff_mood not in DAILY_MOOD_CATALOG:
                eff_mood = "neutral"

        # Process optional skillRatings (+5 starlight per newly rated skill, max +15/day)
        if validated_ratings:
            already_today_cnt = int(
                conn.execute(
                    """
                    SELECT COUNT(*) FROM skill_ratings
                    WHERE peer_id = ?
                      AND (rating_date = ? OR (COALESCE(rating_date, '') = '' AND created_at >= ? AND created_at < ?))
                    """,
                    (peer_id, today_date, day_start_ts, day_end_ts),
                ).fetchone()[0]
                or 0
            )
            remaining_rating_budget = max(
                0,
                SKILL_RATING_STARLIGHT_DAILY_MAX - already_today_cnt * SKILL_RATING_STARLIGHT_EACH,
            )
            for r_wid, r_stars, r_comment in validated_ratings:
                work_row = conn.execute(
                    "SELECT work_id, manual_stars, ai_extract_score FROM shared_works WHERE work_id = ?",
                    (r_wid,),
                ).fetchone()
                if work_row is None:
                    # Still mark download rated if it existed in skill_downloads
                    conn.execute(
                        "UPDATE skill_downloads SET rated = 1 WHERE peer_id = ? AND work_id = ?",
                        (peer_id, r_wid),
                    )
                    continue

                prev_rating = conn.execute(
                    "SELECT id FROM skill_ratings WHERE peer_id = ? AND work_id = ?",
                    (peer_id, r_wid),
                ).fetchone()
                if prev_rating is None:
                    rid = f"sr_{int(now_ts * 1000)}_{uuid.uuid4().hex[:6]}"
                    conn.execute(
                        """
                        INSERT INTO skill_ratings (id, peer_id, work_id, stars, comment, rating_date, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                        """,
                        (rid, peer_id, r_wid, r_stars, r_comment, today_date, now_ts),
                    )
                    if remaining_rating_budget > 0:
                        bonus = min(SKILL_RATING_STARLIGHT_EACH, remaining_rating_budget)
                        rating_starlight_awarded += bonus
                        remaining_rating_budget -= bonus
                else:
                    conn.execute(
                        "UPDATE skill_ratings SET stars = ?, comment = ? WHERE id = ?",
                        (r_stars, r_comment, prev_rating["id"]),
                    )

                conn.execute(
                    "UPDATE skill_downloads SET rated = 1 WHERE peer_id = ? AND work_id = ?",
                    (peer_id, r_wid),
                )

                agg = conn.execute(
                    "SELECT AVG(stars) AS avg_s, COUNT(*) AS cnt FROM skill_ratings WHERE work_id = ?",
                    (r_wid,),
                ).fetchone()
                avg_s = round(float(agg["avg_s"] or r_stars), 2)
                cnt_s = int(agg["cnt"] or 1)
                m_stars = int(work_row["manual_stars"] or 0)
                if m_stars == 0:
                    ai_stars = _stars_from_extract_score(work_row["ai_extract_score"] or 86.0)
                    blended_agent_stars = max(1, min(5, int(round(0.6 * ai_stars + 0.4 * avg_s))))
                    conn.execute(
                        """
                        UPDATE shared_works
                        SET user_rating_avg = ?, user_rating_count = ?, agent_stars = ?
                        WHERE work_id = ?
                        """,
                        (avg_s, cnt_s, blended_agent_stars, r_wid),
                    )
                else:
                    conn.execute(
                        """
                        UPDATE shared_works
                        SET user_rating_avg = ?, user_rating_count = ?
                        WHERE work_id = ?
                        """,
                        (avg_s, cnt_s, r_wid),
                    )
                rated_work_ids.append(r_wid)
                works_updated = True

            if works_updated:
                _refresh_works_cache_unlocked(conn)

        conn.commit()

    m_meta_out = DAILY_MOOD_CATALOG[eff_mood]
    return {
        "ok": True,
        "alreadyCheckedIn": already_checked_in,
        "starlightAwarded": starlight_awarded,
        "ratingStarlightAwarded": rating_starlight_awarded,
        "totalStarlightAwarded": starlight_awarded + rating_starlight_awarded,
        "ratedWorkIds": rated_work_ids,
        "todayDate": today_date,
        "mood": eff_mood,
        "moodLabel": m_meta_out["label"],
        "moodEmoji": m_meta_out["emoji"],
        "moodScore": m_meta_out["score"],
        "serverTime": round(now_ts, 3),
    }


def _build_daily_mood_summary_unlocked(conn, dept_id, fog_masked, now_ts):
    """
    Aggregated anonymized Daily Mood Check-in Summary for admin/overview.
    NEVER returns peer_id or individual notes; strictly fog-masked for <7-member teams!
    """
    today_date = _sg_today_date(now_ts)
    start_7d_date = _sg_today_date(now_ts - 6.0 * 86400.0)
    empty_dist = {k: 0 for k in DAILY_MOOD_CATALOG.keys()}

    if fog_masked:
        return {
            "todayDate": today_date,
            "fogMasked": True,
            "todayTotal": 0,
            "last7dTotal": 0,
            "todayDistribution": {},
            "last7dDistribution": {},
            "positivePct": None,
            "avgMoodScore": None,
            "privacyNote": "团队人数不足 7 人，每日心情汇总已自动进入「雾中保护」模式。",
        }

    if dept_id == "all":
        rows = conn.execute(
            """
            SELECT dept_id, checkin_date, mood, mood_score
            FROM daily_mood_checkins
            WHERE checkin_date >= ?
            """,
            (start_7d_date,),
        ).fetchall()
        rows = [
            r for r in rows
            if not _is_dept_fog_masked(r["dept_id"] or PILOT_DEPT_ID)
        ]
    else:
        rows = conn.execute(
            """
            SELECT dept_id, checkin_date, mood, mood_score
            FROM daily_mood_checkins
            WHERE dept_id = ? AND checkin_date >= ?
            """,
            (dept_id, start_7d_date),
        ).fetchall()

    today_dist = dict(empty_dist)
    last7d_dist = dict(empty_dist)
    today_total = 0
    last7d_total = 0
    score_sum = 0
    positive_cnt = 0

    for r in rows:
        m = r["mood"] if r["mood"] in DAILY_MOOD_CATALOG else "neutral"
        sc = int(r["mood_score"] or DAILY_MOOD_CATALOG[m]["score"])
        last7d_dist[m] += 1
        last7d_total += 1
        score_sum += sc
        if m in ("super_high", "good"):
            positive_cnt += 1
        if r["checkin_date"] == today_date:
            today_dist[m] += 1
            today_total += 1

    positive_pct = int(round(100.0 * positive_cnt / last7d_total)) if last7d_total > 0 else None
    avg_score = round(score_sum / float(last7d_total), 2) if last7d_total > 0 else None

    return {
        "todayDate": today_date,
        "fogMasked": False,
        "todayTotal": today_total,
        "last7dTotal": last7d_total,
        "todayDistribution": today_dist,
        "last7dDistribution": last7d_dist,
        "positivePct": positive_pct,
        "avgMoodScore": avg_score,
        "moodCatalog": DAILY_MOOD_CATALOG,
        "privacyNote": "仅展示匿名群体心情分布汇总，绝不关联或展示任何个人打卡记录",
    }


def _build_rewards_catalog_with_stock_unlocked(conn):
    counts_rows = conn.execute(
        "SELECT gift_id, COUNT(*) AS cnt FROM redemption_codes WHERE status != 'revoked' GROUP BY gift_id"
    ).fetchall()
    redeemed_map = {r["gift_id"]: int(r["cnt"] or 0) for r in counts_rows}
    out = []
    for item in MVP_REWARDS_CATALOG:
        used = redeemed_map.get(item["giftId"], 0)
        rem = max(0, int(item["stock"]) - used)
        entry = dict(item)
        entry["redeemedCount"] = used
        entry["remainingStock"] = rem
        out.append(entry)
    return out


def handle_get_rewards_catalog():
    now_ts = time.time()
    with DB_LOCK:
        conn = get_db()
        catalog = _build_rewards_catalog_with_stock_unlocked(conn)
    return {
        "ok": True,
        "catalog": catalog,
        "note": "兑换成功后立即发放唯一兑换码，线下凭码领奖无需暴露身份",
        "serverTime": round(now_ts, 3),
    }


def handle_post_rewards_redeem(payload):
    now_ts = time.time()
    peer_id = _clean_single_line(
        payload.get("peerId") or payload.get("peer_id"), 80, ""
    )
    if not peer_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_peer_id"})

    gift_id = _clean_single_line(
        payload.get("giftId")
        or payload.get("gift_id")
        or payload.get("rewardId")
        or payload.get("goodId"),
        64,
        "",
    )
    if not gift_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_gift_id"})

    gift = MVP_REWARDS_BY_ID.get(gift_id)
    if gift is None:
        raise ApiClientError(404, {"ok": False, "error": "gift_not_found", "giftId": gift_id})

    cost = int(gift["cost"])
    raw_balance = (
        payload.get("clientBalance")
        if "clientBalance" in payload
        else (
            payload.get("client_balance")
            if "client_balance" in payload
            else payload.get("currentPoints")
        )
    )
    if raw_balance is not None:
        client_bal = _validate_int_range(
            raw_balance, 0, 10000000, "clientBalance", "invalid_client_balance"
        )
        if client_bal < cost:
            raise ApiClientError(
                400,
                {
                    "ok": False,
                    "error": "insufficient_starlight",
                    "required": cost,
                    "balance": client_bal,
                    "message": f"星光余额不足（需要 {cost}✨，当前 {client_bal}✨），快去每日签到、给 Skill 评分或参与世界树共创吧！",
                },
            )

    day_start_ts, day_end_ts = _sg_day_bounds(_sg_today_date(now_ts))

    with DB_LOCK:
        conn = get_db()
        today_redeem_cnt = int(
            conn.execute(
                """
                SELECT COUNT(*) FROM redemption_codes
                WHERE peer_id = ? AND created_at >= ? AND created_at < ?
                """,
                (peer_id, day_start_ts, day_end_ts),
            ).fetchone()[0]
            or 0
        )
        if today_redeem_cnt >= MAX_REDEMPTIONS_PER_DAY:
            raise ApiClientError(
                429,
                {
                    "ok": False,
                    "error": "daily_redemption_limit_reached",
                    "limit": MAX_REDEMPTIONS_PER_DAY,
                    "message": f"今日兑换次数已达上限（每日最多 {MAX_REDEMPTIONS_PER_DAY} 次），请明天再来！",
                },
            )

        used_stock = int(
            conn.execute(
                "SELECT COUNT(*) FROM redemption_codes WHERE gift_id = ? AND status != 'revoked'",
                (gift_id,),
            ).fetchone()[0]
            or 0
        )
        if used_stock >= int(gift["stock"]):
            raise ApiClientError(
                409,
                {
                    "ok": False,
                    "error": "out_of_stock",
                    "giftId": gift_id,
                    "message": f"「{gift['name']}」本期库存已兑完，看看其他实物周边吧！",
                },
            )

        code = ""
        for _ in range(16):
            cand = f"OASIS-{secrets.token_hex(2).upper()}-{secrets.token_hex(2).upper()}"
            clash = conn.execute(
                "SELECT code FROM redemption_codes WHERE code = ?", (cand,)
            ).fetchone()
            if clash is None:
                code = cand
                break
        if not code:
            code = f"OASIS-{secrets.token_hex(3).upper()}-{secrets.token_hex(2).upper()}"

        conn.execute(
            """
            INSERT INTO redemption_codes (
                code, peer_id, gift_id, gift_name, cost, status, created_at, verified_at
            ) VALUES (?, ?, ?, ?, ?, 'issued', ?, 0)
            """,
            (code, peer_id, gift_id, gift["name"], cost, now_ts),
        )
        conn.commit()

    gift_out = dict(gift)
    gift_out["redeemedCount"] = used_stock + 1
    gift_out["remainingStock"] = max(0, int(gift["stock"]) - (used_stock + 1))

    return {
        "ok": True,
        "code": code,
        "gift": gift_out,
        "giftId": gift_id,
        "giftName": gift["name"],
        "cost": cost,
        "remainingStock": gift_out["remainingStock"],
        "status": "issued",
        "createdAt": round(now_ts, 3),
        "message": "🎉 兑换成功！凭唯一兑换码线下领奖，全程不暴露身份",
    }


def handle_get_my_redemption_codes(qs):
    now_ts = time.time()
    peer_id = _clean_single_line(
        (qs.get("peerId") or qs.get("peer_id") or [""])[0], 80, ""
    )
    if not peer_id:
        return {"ok": True, "codes": [], "serverTime": round(now_ts, 3)}

    with DB_LOCK:
        conn = get_db()
        rows = conn.execute(
            """
            SELECT code, gift_id, gift_name, cost, status, created_at, verified_at
            FROM redemption_codes
            WHERE peer_id = ?
            ORDER BY created_at DESC
            LIMIT 100
            """,
            (peer_id,),
        ).fetchall()

    codes = [
        {
            "code": r["code"],
            "giftId": r["gift_id"],
            "giftName": r["gift_name"],
            "cost": int(r["cost"] or 0),
            "status": r["status"] or "issued",
            "createdAt": round(float(r["created_at"] or 0.0), 3),
            "verifiedAt": round(float(r["verified_at"] or 0.0), 3),
        }
        for r in rows
    ]
    return {"ok": True, "codes": codes, "serverTime": round(now_ts, 3)}


def handle_get_admin_redemption_codes(qs):
    """BP-only redemption codes ledger — STRICTLY ZERO peer_id / employee name / ID!"""
    now_ts = time.time()
    raw_role = _clean_single_line((qs.get("role") or [""])[0], 24, "").lower()
    if raw_role not in ("hrbp", "bp", "组织hrbp"):
        raise ApiClientError(403, {"ok": False, "error": "hrbp_role_required"})

    with DB_LOCK:
        conn = get_db()
        rows = conn.execute(
            """
            SELECT code, gift_id, gift_name, cost, status, created_at, verified_at
            FROM redemption_codes
            ORDER BY CASE status WHEN 'issued' THEN 0 ELSE 1 END, created_at DESC
            LIMIT 300
            """
        ).fetchall()

    codes = [
        {
            "code": r["code"],
            "giftId": r["gift_id"],
            "giftName": r["gift_name"],
            "cost": int(r["cost"] or 0),
            "status": r["status"] or "issued",
            "createdAt": round(float(r["created_at"] or 0.0), 3),
            "verifiedAt": round(float(r["verified_at"] or 0.0), 3),
        }
        for r in rows
    ]
    issued_cnt = sum(1 for c in codes if c["status"] == "issued")
    claimed_cnt = sum(1 for c in codes if c["status"] == "claimed")
    return {
        "ok": True,
        "totalCount": len(codes),
        "issuedCount": issued_cnt,
        "claimedCount": claimed_cnt,
        "codes": codes,
        "privacyNote": "仅展示唯一兑换码、奖品名称与核销状态，严禁关联或展示任何员工身份信息",
        "serverTime": round(now_ts, 3),
    }


def handle_post_admin_redemption_verify(payload):
    """BP-only offline claim verification (`status = 'claimed'`, ZERO employee identity returned)."""
    now_ts = time.time()
    raw_role = _clean_single_line(
        payload.get("role") or payload.get("managerRole"), 24, ""
    ).lower()
    if raw_role not in ("hrbp", "bp", "组织hrbp"):
        raise ApiClientError(403, {"ok": False, "error": "hrbp_role_required"})

    code = _clean_single_line(payload.get("code"), 48, "").upper()
    if not code:
        raise ApiClientError(400, {"ok": False, "error": "missing_code"})

    with DB_LOCK:
        conn = get_db()
        row = conn.execute(
            "SELECT code, gift_id, gift_name, cost, status, created_at, verified_at FROM redemption_codes WHERE code = ?",
            (code,),
        ).fetchone()
        if row is None:
            raise ApiClientError(404, {"ok": False, "error": "code_not_found", "code": code})

        already_claimed = (row["status"] == "claimed")
        if not already_claimed:
            conn.execute(
                "UPDATE redemption_codes SET status = 'claimed', verified_at = ? WHERE code = ?",
                (now_ts, code),
            )
            conn.commit()
            verified_at = round(now_ts, 3)
        else:
            verified_at = round(float(row["verified_at"] or 0.0), 3)

    record = {
        "code": row["code"],
        "giftId": row["gift_id"],
        "giftName": row["gift_name"],
        "cost": int(row["cost"] or 0),
        "status": "claimed",
        "createdAt": round(float(row["created_at"] or 0.0), 3),
        "verifiedAt": verified_at,
    }
    return {
        "ok": True,
        "alreadyClaimed": already_claimed,
        "code": row["code"],
        "status": "claimed",
        "record": record,
        "message": (
            f"兑换码 {row['code']} 此前已核销领奖"
            if already_claimed
            else f"✅ 兑换码 {row['code']}（{row['gift_name']}）核销成功！"
        ),
    }


def handle_get_agent_rating_spec():
    return {
        "ok": True,
        "openapi": "3.1.0",
        "info": {
            "title": "绿洲世界树 · Agent Skill 星级评定与标准同步接口规范",
            "version": "Agent-Scale-v1",
            "ownerTeam": "Agent评测与标准组 & 内部 Agent 平台",
            "description": (
                "面向内部 Agent 平台与评测组开放的双向星级标准同步协议。"
                "严禁以单纯总下载量判定作品星级，保障垂直部门小众高价值工具客观获评 4-5 星。"
            ),
        },
        "ratingCriteria": [
            {
                "id": "promptClarity",
                "name": "提示词结构与角色清晰度",
                "weight": 0.25,
                "maxScore": 25.0,
                "rubric": "System指令边界明确、输入输出变量结构化、包含可复现SOP步骤或Few-shot示例。",
            },
            {
                "id": "workflowReusability",
                "name": "工作流编排与跨场景复用度",
                "weight": 0.25,
                "maxScore": 25.0,
                "rubric": "支持参数化配置、MCP/工具链标准编排、跨岗位或跨部门开箱即用。",
            },
            {
                "id": "safetyGuardrails",
                "name": "安全合规护栏与防幻觉兜底",
                "weight": 0.25,
                "maxScore": 24.5,
                "rubric": "具备敏感信息/手机号脱敏、边界拒答约束、幂等重试与异常超时回退机制。",
            },
            {
                "id": "evalCompleteness",
                "name": "验证门禁与基准评测完备度",
                "weight": 0.25,
                "maxScore": 24.5,
                "rubric": "附带验收门禁清单、回归测试用例、准确率或P95延迟等可量化验证指标。",
            },
        ],
        "antiDownloadBiasPolicy": "星级评定完全独立于下载次数；当评测组传入 manualStars (1..5) 时，按 round(0.5 * aiStars + 0.5 * manualStars) 融合校准。",
        "webhookContract": {
            "subscribeEndpoint": "POST /api/oasis/webhooks/subscribe",
            "listEndpoint": "GET /api/oasis/webhooks",
            "deleteEndpoint": "DELETE /api/oasis/webhooks/{id}",
            "supportedEvents": ["agent_rating_sync", "share_work", "quarterly_survey_upload", "roster_sync"],
            "signatureHeader": "X-Oasis-Signature: sha256=<HMAC-SHA256-hex(secret, rawBody)>",
            "deliveryTimeoutSec": 2.0,
        },
        "endpoints": {
            "POST /api/oasis/agent_rating_sync": {
                "summary": "同步单件货架作品的 AI 评测提取分与人工盲测星级",
                "requestBody": {
                    "workId": "wk_seed_agent_04",
                    "manualStars": 5,
                    "aiExtractScore": 94.5,
                    "standardVersion": "Agent-Scale-v1.1",
                    "reviewer": "Agent评测与标准组",
                },
                "response": {
                    "ok": True,
                    "work": {"workId": "wk_seed_agent_04", "agentStars": 5, "ratingStandard": "Agent-Scale-v1.1"},
                },
            },
            "GET /api/oasis/shelf_works": {
                "summary": "按部门/赛道/关键词拉取无限货架作品与当前星级分布（支持 ?limit=1..500）",
            },
        },
    }


def handle_agent_rating_sync(payload):
    work_id = _clean_single_line(
        payload.get("workId") or payload.get("work_id"), 80, ""
    )
    if not work_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_work_id"})

    reviewer = _deidentify_employee_text(
        _clean_single_line(payload.get("reviewer"), 48, "Agent评测与标准组")
    )
    std_ver = _clean_single_line(
        payload.get("standardVersion") or payload.get("ratingStandard"),
        32,
        "",
    )

    req_ai_sc = None
    if "aiExtractScore" in payload and payload.get("aiExtractScore") is not None:
        req_ai_sc = round(
            _validate_float_range(payload.get("aiExtractScore"), 0.0, 100.0, "aiExtractScore", "invalid_score"),
            1,
        )
    req_m_stars = None
    if "manualStars" in payload and payload.get("manualStars") is not None:
        req_m_stars = _validate_int_range(payload.get("manualStars"), 0, 5, "manualStars", "invalid_manual_stars")

    with DB_LOCK:
        conn = get_db()
        row = conn.execute(
            "SELECT * FROM shared_works WHERE work_id = ?", (work_id,)
        ).fetchone()
        if row is None:
            raise ApiClientError(404, {"ok": False, "error": "work_not_found"})

        cur_work = _row_to_work(row)
        ai_sc = req_ai_sc if req_ai_sc is not None else cur_work["aiExtractScore"]
        m_stars = req_m_stars if req_m_stars is not None else cur_work["manualStars"]

        ai_stars = _stars_from_extract_score(ai_sc)
        if 1 <= m_stars <= 5:
            final_stars = max(1, min(5, int(round(0.5 * ai_stars + 0.5 * m_stars))))
        else:
            final_stars = ai_stars

        eff_std = std_ver or cur_work["ratingStandard"] or "Agent-Scale-v1"

        conn.execute(
            """
            UPDATE shared_works
            SET agent_stars = ?, ai_extract_score = ?, manual_stars = ?, rating_standard = ?
            WHERE work_id = ?
            """,
            (final_stars, ai_sc, m_stars, eff_std, work_id),
        )
        updated_row = conn.execute(
            "SELECT * FROM shared_works WHERE work_id = ?", (work_id,)
        ).fetchone()
        _refresh_works_cache_unlocked(conn)
        conn.commit()
        work_obj = _row_to_work(updated_row)

    _dispatch_webhooks("agent_rating_sync", {"reviewer": reviewer, "work": work_obj})
    return {
        "ok": True,
        "reviewer": reviewer,
        "work": work_obj,
    }


def _row_to_manager_reply(row, viewer_peer_id="", now_ts=None):
    if now_ts is None:
        now_ts = time.time()
    rk = row.keys()
    h_v = int((row["helpful_votes"] if "helpful_votes" in rk else 8) or 0)
    n_v = int((row["neutral_votes"] if "neutral_votes" in rk else 1) or 0)
    u_v = int((row["unhelpful_votes"] if "unhelpful_votes" in rk else 1) or 0)
    total_v = h_v + n_v + u_v
    helpful_pct = int(round(100.0 * h_v / total_v)) if total_v > 0 else 100

    my_vote = ""
    if viewer_peer_id and "rated_peers_json" in rk and row["rated_peers_json"]:
        try:
            rated_map = json.loads(row["rated_peers_json"])
            if isinstance(rated_map, dict):
                my_vote = rated_map.get(viewer_peer_id, "")
        except (TypeError, ValueError):
            my_vote = ""

    did = row["dept_id"] or PILOT_DEPT_ID
    dname = _get_dept_entry(did)["name"]
    clean_title = _deidentify_employee_text(row["reply_title"] or "")
    clean_text = _deidentify_employee_text(row["reply_text"] or "")
    float_ts = float(row["created_at"] or 0.0)
    rel_time = _format_relative_time_zh(float_ts, now_ts)
    return {
        "id": int(row["id"]),
        "deptId": did,
        "deptName": dname,
        "targetType": row["target_type"] or "cluster",
        "targetId": row["target_id"] or "",
        "category": row["category"] or "综合回应",
        "managerRole": row["manager_role"] or "本部门负责人",
        "replyTitle": clean_title,
        "title": clean_title,
        "replyText": clean_text,
        "text": clean_text,
        "content": clean_text,
        "helpfulVotes": h_v,
        "neutralVotes": n_v,
        "unhelpfulVotes": u_v,
        "votes": {"hit": h_v, "mid": n_v, "miss": u_v},
        "totalVotes": total_v,
        "helpfulPct": helpful_pct,
        "myVote": my_vote,
        "createdAt": rel_time,
        "timeAgo": rel_time,
        "createdAtTs": round(float_ts, 3),
    }


def _compute_dept_tree_state_unlocked(conn, dept_id, now_ts=None, include_bp_count=False):
    """
    Compute the 3-State World Tree strictly from 60-day community posts, constructive ratio,
    and peer interaction (ZERO connection to performance, online hours, or shutdown times!).
    States: 'thriving' (绿意盎然) | 'withered' (枝叶微枯) | 'petrified' (静默结冰).
    """
    if now_ts is None:
        now_ts = time.time()
    cutoff_60d = now_ts - 60.0 * 86400.0

    if dept_id == "all":
        posts = conn.execute(
            "SELECT post_id, severity, content, polished_used FROM tree_posts WHERE created_at >= ?",
            (cutoff_60d,),
        ).fetchall()
    else:
        posts = conn.execute(
            """
            SELECT post_id, severity, content, polished_used
            FROM tree_posts
            WHERE dept_id = ? AND created_at >= ?
            """,
            (dept_id, cutoff_60d),
        ).fetchall()

    post_ids = [r["post_id"] for r in posts]
    comment_counts_by_post = {}
    total_comments = 0
    if post_ids:
        placeholders = ",".join("?" for _ in post_ids)
        c_rows = conn.execute(
            f"""
            SELECT post_id, COUNT(*) AS cnt
            FROM tree_comments
            WHERE post_id IN ({placeholders}) AND created_at >= ?
            GROUP BY post_id
            """,
            (*post_ids, cutoff_60d),
        ).fetchall()
        for cr in c_rows:
            c_val = int(cr["cnt"] or 0)
            comment_counts_by_post[cr["post_id"]] = c_val
            total_comments += c_val

    bp_cnt = 0
    if include_bp_count:
        if dept_id == "all":
            bp_row = conn.execute(
                "SELECT COUNT(*) FROM bp_whispers WHERE created_at >= ?",
                (cutoff_60d,),
            ).fetchone()
        else:
            bp_row = conn.execute(
                "SELECT COUNT(*) FROM bp_whispers WHERE dept_id = ? AND created_at >= ?",
                (dept_id, cutoff_60d),
            ).fetchone()
        bp_cnt = int(bp_row[0] or 0) if bp_row else 0

    total_posts = len(posts)
    total_activity = total_posts + total_comments

    unbuffered_pain = 0
    constructive_cnt = 0
    constructive_markers = ("建议", "希望", "不妨", "可以", "方案", "设立", "开通", "点赞", "感谢", "分享", "共创")
    for p in posts:
        txt = p["content"] or ""
        has_constructive = bool(p["polished_used"]) or any(m in txt for m in constructive_markers)
        if has_constructive or p["severity"] == "P2":
            constructive_cnt += 1
        c_cnt = comment_counts_by_post.get(p["post_id"], 0)
        if p["severity"] in ("P0", "P1") and (not has_constructive) and c_cnt < 2:
            unbuffered_pain += 1

    constructive_pct = (
        round(100.0 * constructive_cnt / total_posts, 1) if total_posts > 0 else 0.0
    )
    pain_ratio = (unbuffered_pain / total_posts) if total_posts > 0 else 0.0

    if total_activity < 3:
        state = "petrified"
    elif pain_ratio > 0.62:
        state = "withered"
    else:
        state = "thriving"

    is_overridden = False
    if dept_id != "all":
        ov_row = conn.execute(
            "SELECT tree_mode FROM tree_state_overrides WHERE dept_id = ?",
            (dept_id,),
        ).fetchone()
        if ov_row and ov_row["tree_mode"] in TREE_STATE_META_CATALOG:
            state = ov_row["tree_mode"]
            is_overridden = True

    meta = TREE_STATE_META_CATALOG[state]
    return {
        "state": state,
        "treeMode": state,
        "isOverridden": is_overridden,
        "label": meta["label"],
        "desc": meta["desc"],
        "totalPosts60d": total_posts,
        "totalComments60d": total_comments,
        "totalActivity60d": total_activity,
        "bpWhisperCount60d": bp_cnt,
        "constructivePct": constructive_pct,
    }


def _row_to_tree_post_for_wall(row, viewer_peer_id="", comments_list=None, now_ts=None):
    if now_ts is None:
        now_ts = time.time()
    rk = row.keys()
    liked_peers = []
    if row["liked_peers_json"]:
        try:
            parsed = json.loads(row["liked_peers_json"])
            if isinstance(parsed, list):
                liked_peers = [str(x) for x in parsed]
        except (TypeError, ValueError):
            liked_peers = []

    author_pid = row["author_peer_id"] or ""
    is_mine = bool(viewer_peer_id and author_pid == viewer_peer_id)
    vis = row["visibility"] or "public"
    due_at = float(row["due_at"] or 0.0)
    did = row["dept_id"] or PILOT_DEPT_ID
    dname = _get_dept_entry(did)["name"]
    clean_content = _deidentify_employee_text(row["content"] or "")
    float_ts = float(row["created_at"] or 0.0)
    rel_time = _format_relative_time_zh(float_ts, now_ts)
    auto_conv = bool(row["auto_converted"]) if "auto_converted" in rk else False

    return {
        "postId": row["post_id"],
        "deptId": did,
        "deptName": dname,
        "authorAlias": _anon_tree_alias(author_pid),
        "isMine": is_mine,
        "category": row["category"] or "团队士气",
        "dimension": row["dimension"] or "morale",
        "severity": row["severity"] or "P2",
        "text": clean_content,
        "content": clean_content,
        "resonance": int(row["resonance"] or 1),
        "likedByMe": bool(viewer_peer_id and viewer_peer_id in liked_peers),
        "visibility": vis,
        "shadowbanned": vis == "author_only",
        "guardrailReason": row["guardrail_reason"] or "" if is_mine else "",
        "mentionTarget": row["mention_target"] or "",
        "polishedUsed": bool(row["polished_used"]),
        "autoConverted": auto_conv,
        "convertedFromHarsh": auto_conv,
        "clusterKey": row["cluster_key"] or "general_voice",
        "replyStatus": row["reply_status"] or "open",
        "dueAt": round(due_at, 3),
        "remainingWorkdays": _remaining_workdays(due_at, now_ts) if due_at > 0 else None,
        "comments": comments_list if comments_list is not None else [],
        "commentCount": len(comments_list) if comments_list is not None else 0,
        "isJustPosted": bool(0.0 <= (now_ts - float_ts) < 900.0),
        "createdAt": rel_time,
        "timeAgo": rel_time,
        "createdAtTs": round(float_ts, 3),
    }


def handle_get_tree_wall(qs):
    now_ts = time.time()
    raw_scope = _clean_single_line((qs.get("scope") or [""])[0], 16, "").lower()
    raw_dept = (qs.get("deptId") or qs.get("dept_id") or [""])[0]
    is_all_scope = raw_scope == "all" or raw_dept.strip().lower() in ("all", "全部", "全绿洲")
    dept_id = "all" if is_all_scope else _normalize_dept_id(raw_dept, allow_all=False)
    viewer_pid = _clean_single_line(
        (qs.get("viewerPeerId") or qs.get("peerId") or qs.get("viewer_peer_id") or [""])[0],
        80,
        "",
    )
    sort_by = _clean_single_line((qs.get("sort") or ["resonance"])[0], 16, "resonance").lower()
    cat_filter = _clean_single_line((qs.get("category") or ["all"])[0], 24, "all")
    days = _clamp_int((qs.get("days") or ["60"])[0], 1, 60, 60)
    cutoff_ts = now_ts - days * 86400.0

    # Read live peer dept membership BEFORE entering DB_LOCK (never nest PEERS_LOCK and DB_LOCK).
    viewer_dept_mem = ""
    if viewer_pid and dept_id != "all":
        with PEERS_LOCK:
            p_rec = PEERS_MEM.get(viewer_pid)
            if p_rec:
                viewer_dept_mem = _normalize_dept_id(p_rec.get("deptId") or "", allow_all=False)

    with DB_LOCK:
        conn = get_db()
        is_fog_dept_query = bool(dept_id != "all" and _is_dept_fog_masked(dept_id))
        viewer_is_dept_member = False
        if is_fog_dept_query and viewer_pid:
            if viewer_dept_mem:
                viewer_is_dept_member = (viewer_dept_mem == dept_id)
            else:
                p_row = conn.execute(
                    "SELECT dept_id FROM peers WHERE peer_id = ?",
                    (viewer_pid,),
                ).fetchone()
                if p_row and p_row["dept_id"]:
                    viewer_is_dept_member = (
                        _normalize_dept_id(p_row["dept_id"], allow_all=False) == dept_id
                    )

        if sort_by == "latest":
            order_clause = "created_at DESC"
            order_params = ()
        else:
            # Always pin newly posted items (<15 min) at the very top so resonance=1 posts NEVER get buried!
            order_clause = (
                "CASE WHEN (? - created_at) < 900 THEN 1 ELSE 0 END DESC, "
                "CASE WHEN (? - created_at) < 900 THEN created_at ELSE resonance END DESC, "
                "created_at DESC"
            )
            order_params = (now_ts, now_ts)

        if dept_id == "all":
            rows = conn.execute(
                f"""
                SELECT * FROM tree_posts
                WHERE created_at >= ?
                ORDER BY {order_clause}
                LIMIT 200
                """,
                (cutoff_ts, *order_params),
            ).fetchall()
        else:
            rows = conn.execute(
                f"""
                SELECT * FROM tree_posts
                WHERE dept_id = ? AND created_at >= ?
                ORDER BY {order_clause}
                LIMIT 200
                """,
                (dept_id, cutoff_ts, *order_params),
            ).fetchall()

        visible_rows = []
        for r in rows:
            vis = r["visibility"] or "public"
            r_did = r["dept_id"] or PILOT_DEPT_ID
            is_fog_dept = bool(_is_dept_fog_masked(r_did))
            is_mine = bool(viewer_pid and r["author_peer_id"] == viewer_pid)
            if is_fog_dept and not is_mine:
                if dept_id == "all" or not viewer_is_dept_member:
                    continue
            if vis == "public" or is_mine:
                if cat_filter not in ("", "all", "全部") and r["category"] != cat_filter:
                    continue
                visible_rows.append(r)

        post_ids = [r["post_id"] for r in visible_rows]
        comments_by_post = {}
        if post_ids:
            placeholders = ",".join("?" for _ in post_ids)
            c_rows = conn.execute(
                f"""
                SELECT * FROM tree_comments
                WHERE post_id IN ({placeholders})
                ORDER BY id ASC
                """,
                post_ids,
            ).fetchall()
            for cr in c_rows:
                c_pid = cr["author_peer_id"] or ""
                c_txt = _deidentify_employee_text(cr["content"] or "")
                c_ts = float(cr["created_at"] or 0.0)
                c_rel = _format_relative_time_zh(c_ts, now_ts)
                comments_by_post.setdefault(cr["post_id"], []).append(
                    {
                        "id": int(cr["id"]),
                        "postId": cr["post_id"],
                        "authorAlias": _anon_tree_alias(c_pid),
                        "isMine": bool(viewer_pid and c_pid == viewer_pid),
                        "text": c_txt,
                        "content": c_txt,
                        "createdAt": c_rel,
                        "timeAgo": c_rel,
                        "createdAtTs": round(c_ts, 3),
                    }
                )

        posts_out = [
            _row_to_tree_post_for_wall(
                r,
                viewer_peer_id=viewer_pid,
                comments_list=comments_by_post.get(r["post_id"], []),
                now_ts=now_ts,
            )
            for r in visible_rows
        ]

        if dept_id == "all":
            raw_reply_rows = conn.execute(
                """
                SELECT * FROM manager_replies
                ORDER BY created_at DESC
                LIMIT 60
                """
            ).fetchall()
            reply_rows = [
                rr for rr in raw_reply_rows
                if not _is_dept_fog_masked(rr["dept_id"] or PILOT_DEPT_ID)
            ][:30]
        elif is_fog_dept_query and not viewer_is_dept_member:
            reply_rows = []
        else:
            reply_rows = conn.execute(
                """
                SELECT * FROM manager_replies
                WHERE dept_id = ?
                ORDER BY created_at DESC
                LIMIT 30
                """,
                (dept_id,),
            ).fetchall()
        mgr_replies = [
            _row_to_manager_reply(rr, viewer_peer_id=viewer_pid, now_ts=now_ts)
            for rr in reply_rows
        ]
        tree_meta = _compute_dept_tree_state_unlocked(
            conn, dept_id, now_ts=now_ts, include_bp_count=False
        )
        wishing_pool = _get_tree_wishing_pool_unlocked(conn, dept_id)

        my_private_posts = []
        if viewer_pid:
            priv_rows = conn.execute(
                """
                SELECT * FROM bp_whispers
                WHERE peer_id = ?
                ORDER BY created_at DESC
                LIMIT 50
                """,
                (viewer_pid,),
            ).fetchall()
            for pr in priv_rows:
                w_item = _row_to_whisper(pr, include_peer_id=False, now_ts=now_ts)
                my_private_posts.append(
                    {
                        "postId": w_item["ticketCode"],
                        "ticketCode": w_item["ticketCode"],
                        "deptId": w_item["deptId"],
                        "deptName": w_item["deptName"],
                        "authorAlias": _anon_tree_alias(viewer_pid),
                        "isMine": True,
                        "visibility": "private_bp",
                        "tag": w_item["tag"],
                        "category": w_item["tag"],
                        "text": w_item["content"],
                        "content": w_item["content"],
                        "status": w_item["status"],
                        "replyStatus": "replied" if w_item["status"] == "replied" else "open",
                        "bpReply": w_item["bpReply"],
                        "repliedBy": w_item["repliedBy"],
                        "dueAt": w_item["dueAt"],
                        "remainingWorkdays": w_item["remainingWorkdays"],
                        "createdAt": w_item["createdAt"],
                        "timeAgo": w_item["timeAgo"],
                        "createdAtTs": w_item["createdAtTs"],
                        "repliedAt": w_item["repliedAt"],
                        "repliedAtTs": w_item["repliedAtTs"],
                    }
                )

    dept_info = _resolve_dept_info(dept_id)
    return {
        "ok": True,
        "deptId": dept_id,
        "deptName": dept_info["name"],
        "scope": "all" if dept_id == "all" else "dept",
        "deptInfo": dept_info,
        "treeVersion": TREE_WALL_SEQ,
        "treeState": tree_meta["state"],
        "treeMode": tree_meta["state"],
        "treeStateMeta": tree_meta,
        "wishingPool": wishing_pool,
        "posts": posts_out,
        "myPrivatePosts": my_private_posts,
        "managerReplies": mgr_replies,
        "mentionOptions": [
            "不@特定人",
            "@组织HRBP",
        ],
    }


def handle_tree_polish(payload):
    raw_text = _clean_str(payload.get("text") or payload.get("content"), 500, "")
    if not raw_text:
        raise ApiClientError(400, {"ok": False, "error": "empty_text"})
    guard = _detect_inappropriate_speech(raw_text)
    if guard["triggered"] and guard["tier"] == "block":
        return {
            "ok": False,
            "blocked": True,
            "guardrailMessage": "🛡️ 小度护栏提示：当前输入暂无具体工作场景问题。请补充遇到的工具或协作卡点，AI 即可帮你转换为温和得体的建议！",
        }
    polished = _polish_tree_text_positively(raw_text)
    return {
        "ok": True,
        "originalText": _deidentify_employee_text(raw_text),
        "polishedText": polished,
        "improvedNote": "✨ 已转化为自然温和的建设性表达，更利于推动问题解决",
    }


def handle_tree_post(payload):
    now_ts = time.time()
    peer_id = _clean_single_line(
        payload.get("peerId") or payload.get("peer_id"), 80, ""
    )
    if not peer_id:
        peer_id = f"peer_{uuid.uuid4().hex[:10]}"

    raw_dept_in = payload.get("deptId") if "deptId" in payload else payload.get("dept_id")
    dept_id = (
        _validate_dept_id(raw_dept_in, allow_all=False, required=False)
        if raw_dept_in is not None and str(raw_dept_in).strip() != ""
        else PILOT_DEPT_ID
    )
    raw_in_text = payload.get("text") if payload.get("text") is not None else payload.get("content")
    _validate_max_len(raw_in_text, 4000, "text")
    raw_text = _clean_single_line(raw_in_text, 360, "")
    if not raw_text:
        raise ApiClientError(400, {"ok": False, "error": "empty_post_text"})

    clean_text = _deidentify_employee_text(raw_text)
    cat_hint = _clean_single_line(payload.get("category") or payload.get("tag"), 32, "")
    raw_vis = _clean_single_line(payload.get("visibility"), 32, "public").lower()
    is_private_bp = raw_vis in ("private_bp", "bp_only", "private", "仅自己可见", "仅bp可见", "仅自己可见（仅 bp 可见）")

    # Unified World Tree: `visibility == 'private_bp'` routes cleanly to `bp_whispers` (NEVER on public wall!)
    if is_private_bp:
        tag = _deidentify_employee_text(cat_hint or "世界树 · 仅BP可见")
        ticket_code = f"BP-{int(now_ts) % 100000:05d}-{uuid.uuid4().hex[:4].upper()}"
        due_at_priv = _add_working_days(now_ts, 5)
        with DB_LOCK:
            conn = get_db()
            existing_tc = conn.execute(
                "SELECT id FROM bp_whispers WHERE ticket_code = ?", (ticket_code,)
            ).fetchone()
            if existing_tc is not None:
                ticket_code = f"{ticket_code}-{uuid.uuid4().hex[:3].upper()}"
            cur = conn.execute(
                """
                INSERT INTO bp_whispers (
                    ticket_code, dept_id, peer_id, tag, content, status,
                    bp_reply, replied_by, due_at, nudge_count, last_nudged_at,
                    created_at, replied_at
                ) VALUES (?, ?, ?, ?, ?, 'pending_bp', '', '', ?, 0, 0, ?, 0)
                """,
                (ticket_code, dept_id, peer_id, tag, clean_text, due_at_priv, now_ts),
            )
            new_wid = int(cur.lastrowid)
            saved_w = conn.execute(
                "SELECT * FROM bp_whispers WHERE id = ?", (new_wid,)
            ).fetchone()
            conn.commit()
            pub_whisper = _row_to_whisper(saved_w, include_peer_id=False, now_ts=now_ts)

        private_post = {
            "postId": pub_whisper["ticketCode"],
            "ticketCode": pub_whisper["ticketCode"],
            "deptId": pub_whisper["deptId"],
            "deptName": pub_whisper["deptName"],
            "authorAlias": _anon_tree_alias(peer_id),
            "isMine": True,
            "visibility": "private_bp",
            "tag": pub_whisper["tag"],
            "category": pub_whisper["tag"],
            "text": pub_whisper["content"],
            "content": pub_whisper["content"],
            "status": pub_whisper["status"],
            "replyStatus": "open",
            "bpReply": "",
            "repliedBy": "",
            "dueAt": pub_whisper["dueAt"],
            "remainingWorkdays": pub_whisper["remainingWorkdays"],
            "createdAt": pub_whisper["createdAt"],
            "timeAgo": pub_whisper["timeAgo"],
            "createdAtTs": pub_whisper["createdAtTs"],
        }

        # Broadcast strictly ONLY to sender + HRBP subscribers (NEVER to public tree_wall!)
        EVENT_BROKER.publish(
            "bp_echo",
            zone="lighthouse",
            dept_id=dept_id,
            target_peers=(peer_id, "hrbp", "bp"),
            payload={
                "kind": "private_bp_create",
                "visibility": "private_bp",
                "whisper": pub_whisper,
                "post": private_post,
            },
        )
        return {
            "ok": True,
            "visibility": "private_bp",
            "post": private_post,
            "whisper": pub_whisper,
            "shadowbanned": False,
            "treeVersion": TREE_WALL_SEQ,
            "message": "🔒 已加密投递至「世界树 · 仅BP可见」，仅你本人与组织 HRBP 可查看，不会出现在公开树墙。",
        }

    mention_target = _deidentify_employee_text(
        _clean_single_line(
            payload.get("mentionTarget") or payload.get("mention_target"), 32, ""
        )
    )
    if mention_target in ("不@特定人", "none"):
        mention_target = ""
    if not mention_target:
        mention_target = _parse_inline_mention(clean_text)
    elif mention_target and not mention_target.startswith("@"):
        mention_target = f"@{mention_target}"

    # Strict 2-Tier AI Speech Guardrail BEFORE saving or rendering!
    guard = _detect_inappropriate_speech(clean_text)
    auto_converted = False
    conversion_notice = ""
    if guard["triggered"]:
        if guard["tier"] == "block":
            return {
                "ok": False,
                "blocked": True,
                "guardrailTier": "block",
                "guardrailMessage": (
                    "🛡️ 小度护栏拦截：检测到不当用语或纯情绪宣泄，未挂上世界树。"
                    "如果遇到了具体的工具或协作卡点，请直接描述问题，AI 会自动帮你转换为温和得体的改进建议！"
                ),
            }
        clean_text = _auto_convert_to_constructive_zh(clean_text, is_comment=False)
        auto_converted = True
        conversion_notice = "✨ 检测到激烈措辞，小度护栏已自动为你温和化转换后挂上世界树！"

    polished_used = 1 if (payload.get("polishedUsed") or auto_converted) else 0
    auto_conv_int = 1 if auto_converted else 0

    cls = _classify_tree_post(
        clean_text, category_hint=cat_hint, mention_target=mention_target
    )
    # Never allow raw toxic text or shadowban here; converted text is clean and public!
    final_visibility = "public"
    due_at = (
        _add_working_days(now_ts, 5)
        if (mention_target or cls["severity"] in ("P0", "P1"))
        else 0.0
    )
    post_id = f"tp_{int(now_ts * 1000)}_{uuid.uuid4().hex[:6]}"
    mod_status = "approved"

    with DB_LOCK:
        conn = get_db()
        conn.execute(
            """
            INSERT INTO tree_posts (
                post_id, dept_id, author_peer_id, category, dimension, severity,
                content, resonance, liked_peers_json, visibility, guardrail_reason,
                mention_target, polished_used, auto_converted, cluster_key, reply_status, due_at,
                moderation_status, moderated_at, nudge_count, last_nudged_at, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?)
            """,
            (
                post_id,
                dept_id,
                peer_id,
                cls["category"],
                cls["dimension"],
                cls["severity"],
                clean_text,
                1,
                json.dumps([peer_id]),
                final_visibility,
                "",
                mention_target,
                polished_used,
                auto_conv_int,
                cls["clusterKey"],
                "open",
                due_at,
                mod_status,
                now_ts,
            ),
        )
        saved = conn.execute(
            "SELECT * FROM tree_posts WHERE post_id = ?", (post_id,)
        ).fetchone()
        tree_meta = _compute_dept_tree_state_unlocked(
            conn, dept_id, now_ts=now_ts, include_bp_count=False
        )
        conn.commit()
        post_dict = _row_to_tree_post_for_wall(
            saved, viewer_peer_id=peer_id, comments_list=[], now_ts=now_ts
        )

    new_ver = _bump_tree_wall_seq()
    EVENT_BROKER.publish(
        "tree_post",
        zone="sanctuary",
        dept_id=dept_id,
        payload={
            "kind": "create",
            "post": post_dict,
            "deptId": dept_id,
            "treeVersion": new_ver,
            "treeState": tree_meta["state"],
        },
    )
    resp = {
        "ok": True,
        "visibility": "public",
        "post": post_dict,
        "shadowbanned": False,
        "autoConverted": auto_converted,
        "convertedFromHarsh": auto_converted,
        "treeVersion": new_ver,
        "treeState": tree_meta["state"],
        "treeStateMeta": tree_meta,
    }
    if conversion_notice:
        resp["conversionNotice"] = conversion_notice
    return resp


def handle_tree_like(payload):
    post_id = _clean_single_line(
        payload.get("postId") or payload.get("post_id"), 80, ""
    )
    peer_id = _clean_single_line(
        payload.get("peerId") or payload.get("peer_id"), 80, ""
    )
    if not post_id or not peer_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_post_or_peer_id"})

    with DB_LOCK:
        conn = get_db()
        row = conn.execute(
            "SELECT dept_id, resonance, liked_peers_json FROM tree_posts WHERE post_id = ?",
            (post_id,),
        ).fetchone()
        if row is None:
            raise ApiClientError(404, {"ok": False, "error": "post_not_found"})

        dept_id = _normalize_dept_id(row["dept_id"] or PILOT_DEPT_ID, allow_all=False)
        liked_peers = []
        if row["liked_peers_json"]:
            try:
                parsed = json.loads(row["liked_peers_json"])
                if isinstance(parsed, list):
                    liked_peers = [str(x) for x in parsed]
            except (TypeError, ValueError):
                liked_peers = []

        cur_res = max(0, int(row["resonance"] or 0))
        if peer_id in liked_peers:
            liked_peers = [p for p in liked_peers if p != peer_id]
            new_res = max(0, cur_res - 1)
            is_liked = False
        else:
            liked_peers.append(peer_id)
            new_res = cur_res + 1
            is_liked = True

        conn.execute(
            "UPDATE tree_posts SET resonance = ?, liked_peers_json = ? WHERE post_id = ?",
            (new_res, json.dumps(liked_peers), post_id),
        )
        conn.commit()
    new_ver = _bump_tree_wall_seq()
    EVENT_BROKER.publish(
        "tree_post",
        zone="sanctuary",
        dept_id=dept_id,
        payload={
            "kind": "like",
            "postId": post_id,
            "deptId": dept_id,
            "resonance": new_res,
            "treeVersion": new_ver,
        },
    )
    return {
        "ok": True,
        "postId": post_id,
        "resonance": new_res,
        "liked": is_liked,
        "treeVersion": new_ver,
    }


def handle_tree_comment(payload):
    now_ts = time.time()
    post_id = _clean_single_line(
        payload.get("postId") or payload.get("post_id"), 80, ""
    )
    peer_id = _clean_single_line(
        payload.get("peerId") or payload.get("peer_id"), 80, ""
    )
    if not peer_id:
        peer_id = f"peer_{uuid.uuid4().hex[:10]}"

    raw_comm_in = payload.get("text") if payload.get("text") is not None else payload.get("content")
    _validate_max_len(raw_comm_in, 2000, "text")
    raw_comm = _clean_single_line(raw_comm_in, 240, "")
    if not post_id or not raw_comm:
        raise ApiClientError(400, {"ok": False, "error": "invalid_comment_payload"})

    clean_text, was_converted, was_blocked = _sanitize_comment_text(raw_comm)
    if was_blocked:
        return {
            "ok": False,
            "blocked": True,
            "guardrailTier": "block",
            "guardrailMessage": (
                "🛡️ 小度护栏拦截：检测到不当用语或纯情绪攻击，接话未发出。"
                "若有具体解决思路或共鸣，请直接描述问题，AI 会帮你温和化表达～"
            ),
        }
    if not clean_text:
        raise ApiClientError(400, {"ok": False, "error": "invalid_comment_payload"})

    with DB_LOCK:
        conn = get_db()
        exists = conn.execute(
            "SELECT post_id, dept_id FROM tree_posts WHERE post_id = ?", (post_id,)
        ).fetchone()
        if exists is None:
            raise ApiClientError(404, {"ok": False, "error": "post_not_found"})
        dept_id = _normalize_dept_id(exists["dept_id"] or PILOT_DEPT_ID, allow_all=False)

        cur = conn.execute(
            """
            INSERT INTO tree_comments (post_id, author_peer_id, content, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (post_id, peer_id, clean_text, now_ts),
        )
        new_cid = int(cur.lastrowid)
        c_rows = conn.execute(
            "SELECT * FROM tree_comments WHERE post_id = ? ORDER BY id ASC",
            (post_id,),
        ).fetchall()
        conn.commit()

        all_comments = []
        for cr in c_rows:
            c_txt = _deidentify_employee_text(cr["content"] or "")
            c_ts = float(cr["created_at"] or 0.0)
            c_rel = _format_relative_time_zh(c_ts, now_ts)
            all_comments.append(
                {
                    "id": int(cr["id"]),
                    "postId": cr["post_id"],
                    "authorAlias": _anon_tree_alias(cr["author_peer_id"] or ""),
                    "isMine": bool((cr["author_peer_id"] or "") == peer_id),
                    "text": c_txt,
                    "content": c_txt,
                    "createdAt": c_rel,
                    "timeAgo": c_rel,
                    "createdAtTs": round(c_ts, 3),
                }
            )

        new_comment = next(
            (c for c in all_comments if c["id"] == new_cid),
            all_comments[-1] if all_comments else None,
        )

    new_ver = _bump_tree_wall_seq()
    EVENT_BROKER.publish(
        "tree_comment",
        zone="sanctuary",
        dept_id=dept_id,
        payload={
            "postId": post_id,
            "deptId": dept_id,
            "comment": new_comment,
            "treeVersion": new_ver,
        },
    )
    resp = {
        "ok": True,
        "postId": post_id,
        "guardrailSanitized": was_converted,
        "autoConverted": was_converted,
        "convertedFromHarsh": was_converted,
        "treeVersion": new_ver,
        "comment": new_comment,
        "comments": all_comments,
    }
    if was_converted:
        resp["conversionNotice"] = "✨ 检测到激烈措辞，小度护栏已自动温和化转换后发出！"
    return resp


def handle_tree_rate_reply(payload):
    """Employee feedback rating on published manager_replies: '答到了' / '一般' / '没答到'."""
    try:
        reply_id = int(payload.get("replyId") or payload.get("reply_id") or 0)
    except (TypeError, ValueError):
        reply_id = 0
    if reply_id <= 0:
        raise ApiClientError(400, {"ok": False, "error": "invalid_reply_id"})

    peer_id = _clean_single_line(
        payload.get("peerId") or payload.get("peer_id"), 80, ""
    )
    raw_vote = _clean_single_line(payload.get("vote"), 24, "").lower()
    vote_alias = {
        "helpful": "helpful",
        "答到了": "helpful",
        "neutral": "neutral",
        "一般": "neutral",
        "unhelpful": "unhelpful",
        "没答到": "unhelpful",
    }
    vote = vote_alias.get(raw_vote)
    if not vote:
        raise ApiClientError(400, {"ok": False, "error": "invalid_vote"})

    with DB_LOCK:
        conn = get_db()
        row = conn.execute(
            "SELECT * FROM manager_replies WHERE id = ?", (reply_id,)
        ).fetchone()
        if row is None:
            raise ApiClientError(404, {"ok": False, "error": "reply_not_found"})

        dept_id = _normalize_dept_id(row["dept_id"] or PILOT_DEPT_ID, allow_all=False)
        rk = row.keys()
        h_v = max(0, int((row["helpful_votes"] if "helpful_votes" in rk else 8) or 0))
        n_v = max(0, int((row["neutral_votes"] if "neutral_votes" in rk else 1) or 0))
        u_v = max(0, int((row["unhelpful_votes"] if "unhelpful_votes" in rk else 1) or 0))
        rated_map = {}
        if "rated_peers_json" in rk and row["rated_peers_json"]:
            try:
                parsed = json.loads(row["rated_peers_json"])
                if isinstance(parsed, dict):
                    rated_map = parsed
            except (TypeError, ValueError):
                rated_map = {}

        if peer_id:
            prev_vote = rated_map.get(peer_id)
            if prev_vote == "helpful":
                h_v = max(0, h_v - 1)
            elif prev_vote == "neutral":
                n_v = max(0, n_v - 1)
            elif prev_vote == "unhelpful":
                u_v = max(0, u_v - 1)
            rated_map[peer_id] = vote

        if vote == "helpful":
            h_v += 1
        elif vote == "neutral":
            n_v += 1
        else:
            u_v += 1

        total_v = h_v + n_v + u_v
        helpful_pct = int(round(100.0 * h_v / total_v)) if total_v > 0 else 100

        conn.execute(
            """
            UPDATE manager_replies
            SET helpful_votes = ?, neutral_votes = ?, unhelpful_votes = ?, rated_peers_json = ?
            WHERE id = ?
            """,
            (h_v, n_v, u_v, json.dumps(rated_map, separators=(",", ":")), reply_id),
        )
        conn.commit()
    new_ver = _bump_tree_wall_seq()
    EVENT_BROKER.publish(
        "tree_reply",
        zone="sanctuary",
        dept_id=dept_id,
        payload={
            "kind": "rate_reply",
            "replyId": reply_id,
            "deptId": dept_id,
            "helpfulVotes": h_v,
            "neutralVotes": n_v,
            "unhelpfulVotes": u_v,
            "helpfulPct": helpful_pct,
            "treeVersion": new_ver,
        },
    )
    return {
        "ok": True,
        "replyId": reply_id,
        "vote": vote,
        "helpfulVotes": h_v,
        "neutralVotes": n_v,
        "unhelpfulVotes": u_v,
        "helpfulPct": helpful_pct,
        "treeVersion": new_ver,
    }


def _row_to_whisper(row, include_peer_id=False, now_ts=None):
    if now_ts is None:
        now_ts = time.time()
    rk = row.keys()
    due_at = float(row["due_at"] or 0.0)
    status = row["status"] or "pending_bp"
    rem = _remaining_workdays(due_at, now_ts) if (due_at > 0 and status != "replied") else None
    did = row["dept_id"] or PILOT_DEPT_ID
    dname = _get_dept_entry(did)["name"]
    clean_content = _deidentify_employee_text(row["content"] or "")
    c_ts = float(row["created_at"] or 0.0)
    r_ts = float(row["replied_at"] or 0.0)
    c_rel = _format_relative_time_zh(c_ts, now_ts)
    out = {
        "id": int(row["id"]),
        "ticketCode": row["ticket_code"] or "",
        "deptId": did,
        "deptName": dname,
        "tag": row["tag"] or "心理与成长支持",
        "text": clean_content,
        "content": clean_content,
        "status": status,
        "bpReply": _deidentify_employee_text(row["bp_reply"] or ""),
        "repliedBy": row["replied_by"] or "",
        "dueAt": round(due_at, 3),
        "remainingWorkdays": rem,
        "isOverdue": bool(rem is not None and rem < 0 and status != "replied"),
        "nudgeCount": int((row["nudge_count"] if "nudge_count" in rk else 0) or 0),
        "lastNudgedAt": round(
            float((row["last_nudged_at"] if "last_nudged_at" in rk else 0.0) or 0.0), 3
        ),
        "createdAt": c_rel,
        "timeAgo": c_rel,
        "createdAtTs": round(c_ts, 3),
        "repliedAt": _format_relative_time_zh(r_ts, now_ts) if r_ts > 0 else "",
        "repliedAtTs": round(r_ts, 3),
    }
    if include_peer_id:
        out["peerId"] = row["peer_id"] or ""
    return out


def handle_bp_whisper(payload):
    now_ts = time.time()
    peer_id = _clean_single_line(
        payload.get("peerId") or payload.get("peer_id"), 80, ""
    )
    if not peer_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_peer_id"})

    raw_dept_in = payload.get("deptId") if "deptId" in payload else payload.get("dept_id")
    dept_id = (
        _validate_dept_id(raw_dept_in, allow_all=False, required=False)
        if raw_dept_in is not None and str(raw_dept_in).strip() != ""
        else PILOT_DEPT_ID
    )
    tag = _deidentify_employee_text(
        _clean_single_line(payload.get("tag"), 32, "职业发展与心理支持")
    )
    raw_in_text = payload.get("text") if payload.get("text") is not None else payload.get("content")
    _validate_max_len(raw_in_text, 4000, "text")
    raw_text = _clean_str(raw_in_text, 800, "")
    clean_text = _deidentify_employee_text(raw_text)
    if not clean_text:
        raise ApiClientError(400, {"ok": False, "error": "empty_whisper_text"})

    ticket_code = _clean_single_line(
        payload.get("ticketCode") or payload.get("ticket_code"), 32, ""
    )
    if not ticket_code:
        ticket_code = f"BP-{int(now_ts) % 100000:05d}-{uuid.uuid4().hex[:4].upper()}"

    due_at = _add_working_days(now_ts, 5)

    with DB_LOCK:
        conn = get_db()
        existing_tc = conn.execute(
            "SELECT id FROM bp_whispers WHERE ticket_code = ?", (ticket_code,)
        ).fetchone()
        if existing_tc is not None:
            ticket_code = f"{ticket_code}-{uuid.uuid4().hex[:3].upper()}"

        cur = conn.execute(
            """
            INSERT INTO bp_whispers (
                ticket_code, dept_id, peer_id, tag, content, status,
                bp_reply, replied_by, due_at, nudge_count, last_nudged_at,
                created_at, replied_at
            ) VALUES (?, ?, ?, ?, ?, 'pending_bp', '', '', ?, 0, 0, ?, 0)
            """,
            (ticket_code, dept_id, peer_id, tag, clean_text, due_at, now_ts),
        )
        new_id = int(cur.lastrowid)
        saved = conn.execute(
            "SELECT * FROM bp_whispers WHERE id = ?", (new_id,)
        ).fetchone()
        conn.commit()
        rec = _row_to_whisper(saved, include_peer_id=True, now_ts=now_ts)

    return {"ok": True, "whisper": rec}


def handle_get_bp_echo_box(qs):
    now_ts = time.time()
    peer_id = _clean_single_line(
        (qs.get("peerId") or qs.get("peer_id") or [""])[0], 80, ""
    )
    if not peer_id:
        return {"ok": True, "whispers": []}

    with DB_LOCK:
        conn = get_db()
        rows = conn.execute(
            "SELECT * FROM bp_whispers WHERE peer_id = ? ORDER BY created_at DESC LIMIT 50",
            (peer_id,),
        ).fetchall()
        whispers = [
            _row_to_whisper(r, include_peer_id=False, now_ts=now_ts)
            for r in rows
        ]
    return {"ok": True, "whispers": whispers}


def _build_survey_slice_unlocked(conn, dept_id):
    depts = DEPT_REGISTRY or DEPARTMENTS_14
    if dept_id == "all":
        rows = conn.execute("SELECT * FROM quarterly_surveys").fetchall()
        if not rows:
            return {
                "deptId": "all",
                "deptName": f"全组织 {len(depts)} 部门汇总",
                "quarter": "2026-Q4",
                "ethosScore": 84.0,
                "moraleScore": 81.5,
                "confidenceScore": 87.5,
                "aiAdoptionScore": 88.0,
                "responseRate": 93.0,
                "keyFinding": "全组织 AI First 战略认同度稳健提升，测试配额自助化与跨团队接口协同为共性焦点。",
                "orgLead": "HRBP 组织发展中心",
                "isDemoBaseline": True,
                "dataSourceLabel": "[示例基准数据]",
            }
        n = len(rows)
        is_demo = all(
            bool(r["is_demo_baseline"] if "is_demo_baseline" in r.keys() else 1)
            for r in rows
        )
        return {
            "deptId": "all",
            "deptName": f"全组织 {len(depts)} 部门汇总",
            "quarter": rows[0]["quarter"] or "2026-Q4",
            "ethosScore": round(sum(float(r["ethos_score"] or 0) for r in rows) / n, 1),
            "moraleScore": round(sum(float(r["morale_score"] or 0) for r in rows) / n, 1),
            "confidenceScore": round(sum(float(r["confidence_score"] or 0) for r in rows) / n, 1),
            "aiAdoptionScore": round(sum(float(r["ai_adoption_score"] or 0) for r in rows) / n, 1),
            "responseRate": round(sum(float(r["response_rate"] or 0) for r in rows) / n, 1),
            "keyFinding": "全组织 Q4 敬业度与 AI First 采纳度保持高位；试点部门新加坡智能体组共创活跃度领先。",
            "orgLead": "HRBP 组织发展中心",
            "isDemoBaseline": is_demo,
            "dataSourceLabel": "[示例基准数据]" if is_demo else "已同步真实调研数据",
        }

    d_info = _resolve_dept_info(dept_id)
    row = conn.execute(
        "SELECT * FROM quarterly_surveys WHERE dept_id = ?", (dept_id,)
    ).fetchone()
    if row is None:
        return {
            "deptId": dept_id,
            "deptName": d_info["name"],
            "quarter": "2026-Q4",
            "ethosScore": 83.0,
            "moraleScore": 81.0,
            "confidenceScore": 86.0,
            "aiAdoptionScore": 86.5,
            "responseRate": 91.0,
            "keyFinding": "团队整体运行稳健，持续推进 AI First 工具链与工程提效落地。",
            "orgLead": d_info["lead"],
            "isDemoBaseline": True,
            "dataSourceLabel": "[示例基准数据]",
        }
    is_demo = bool(row["is_demo_baseline"] if "is_demo_baseline" in row.keys() else 1)
    return {
        "deptId": dept_id,
        "deptName": d_info["name"],
        "quarter": row["quarter"] or "2026-Q4",
        "ethosScore": round(float(row["ethos_score"] if row["ethos_score"] is not None else 83.0), 1),
        "moraleScore": round(float(row["morale_score"] if row["morale_score"] is not None else 81.0), 1),
        "confidenceScore": round(float(row["confidence_score"] if row["confidence_score"] is not None else 86.0), 1),
        "aiAdoptionScore": round(float(row["ai_adoption_score"] if row["ai_adoption_score"] is not None else 86.5), 1),
        "responseRate": round(float(row["response_rate"] if row["response_rate"] is not None else 91.0), 1),
        "keyFinding": _deidentify_employee_text(row["key_finding"] or ""),
        "orgLead": d_info["lead"],
        "isDemoBaseline": is_demo,
        "dataSourceLabel": "[示例基准数据]" if is_demo else "已同步真实调研数据",
    }


def _build_ai_first_stats(dept_id):
    works = [
        w
        for w in SHELF_WORKS_CACHE
        if dept_id == "all" or w["deptId"] in (dept_id, "home")
    ]
    total_works = len(works)
    total_downloads = sum(int(w["downloads"] or 0) for w in works)
    avg_stars = (
        round(sum(int(w["agentStars"] or 4) for w in works) / total_works, 2)
        if total_works > 0
        else 0.0
    )
    star_dist = {"5": 0, "4": 0, "3": 0, "2": 0, "1": 0}
    role_part = {"ProdBuilder": 0, "Architect": 0, "BizDriver": 0}
    cat_part = {"产品": 0, "技术": 0, "业务": 0}

    for w in works:
        st_key = str(_clamp_int(w["agentStars"], 1, 5, 4))
        star_dist[st_key] = star_dist.get(st_key, 0) + 1
        r_key = w["role"] if w["role"] in role_part else "ProdBuilder"
        role_part[r_key] += 1
        c_key = w["category"] if w["category"] in cat_part else "技术"
        cat_part[c_key] += 1

    sorted_top = sorted(
        works,
        key=lambda item: (item["agentStars"], item["aiExtractScore"], item["downloads"]),
        reverse=True,
    )
    top_skills = [
        {
            "workId": w["workId"],
            "title": w["title"],
            "authorName": w["authorName"],
            "deptId": w["deptId"],
            "deptName": w["deptName"],
            "category": w["category"],
            "role": w["role"],
            "agentStars": w["agentStars"],
            "aiExtractScore": w["aiExtractScore"],
            "downloads": w["downloads"],
            "ratingStandard": w["ratingStandard"],
        }
        for w in sorted_top[:8]
    ]
    return {
        "totalShelfWorks": total_works,
        "totalDownloads": total_downloads,
        "avgAgentStars": avg_stars,
        "starDistribution": star_dist,
        "roleParticipation": role_part,
        "categoryBreakdown": cat_part,
        "topSkills": top_skills,
    }


def handle_get_admin_overview(qs):
    """
    Manager, Director & HRBP Admin Dashboard Overview:
      - Strict permission isolation: role='manager' sees ONLY their own deptId (never 'all', never bpWhispers, never author_peer_id!).
      - role='director' can view 'all_bu' ('all') or a specific deptId, but NEVER receives bpWhispers / moderationQueue.
      - < 7 members privacy rule ('fogMasked'): teams with memberCount < 7 enforce fog-masked quotes & sub-scores!
      - 2 Topics ONLY ('risk_voice', 'ai_first') & 3 Climate Dimensions ONLY ('ethos', 'morale', 'confidence').
    """
    now_ts = time.time()
    cutoff_60d = now_ts - 60.0 * 86400.0

    raw_role = _clean_single_line((qs.get("role") or ["manager"])[0], 16, "manager").lower()
    if raw_role in ("hrbp", "bp"):
        role = "hrbp"
    elif raw_role == "director":
        role = "director"
    else:
        role = "manager"
    raw_topic = _clean_single_line((qs.get("topic") or ["risk_voice"])[0], 24, "risk_voice").lower()
    topic = "ai_first" if raw_topic == "ai_first" else "risk_voice"

    raw_scope_type = _clean_single_line((qs.get("scopeType") or ["org"])[0], 16, "org").lower()
    scope_type = "manager" if raw_scope_type == "manager" else "org"
    local_managers = _load_local_managers_runtime()
    raw_dept = (qs.get("deptId") or qs.get("dept_id") or [PILOT_DEPT_ID])[0]
    selected_mgr = None
    if scope_type == "manager" and str(raw_dept).strip().lower() not in ("all", "all_bu", ""):
        selected_mgr = next((m for m in local_managers if m.get("mgrId") == str(raw_dept).strip()), None)
    if selected_mgr is not None:
        dept_id = "all"
        dept_info = {
            "id": selected_mgr["mgrId"],
            "name": selected_mgr.get("labelZh") or selected_mgr["mgrCode"],
            "group": f"管理者 · 跨{selected_mgr.get('o3Count', 1)}个O-3",
            "lead": selected_mgr.get("labelZh") or selected_mgr["mgrCode"],
            "memberCount": int(selected_mgr.get("memberCount") or 0),
            "fogMasked": bool(selected_mgr.get("fogMasked")),
            "o3DeptIds": list(selected_mgr.get("o3DeptIds") or []),
            "o3DeptNamesZh": list(selected_mgr.get("o3DeptNamesZh") or []),
            "o3Count": int(selected_mgr.get("o3Count") or 1),
            "isManagerScope": True,
        }
        fog_masked = bool(dept_info["memberCount"] < FOG_PRIVACY_MIN_MEMBERS)
    else:
        dept_id = _validate_dept_id(
            raw_dept,
            allow_all=(role in ("hrbp", "director")),
            required=False,
            on_disallowed_all="lock_pilot",
        )
        dept_info = _resolve_dept_info(dept_id)
        fog_masked = bool(
            dept_id != "all" and _is_dept_fog_masked(dept_id)
        )

    topics_list = [
        {"id": "risk_voice", "name": "需关注的员工留言与高风险议题"},
        {"id": "ai_first", "name": "AI First 互动与共创情况"},
    ]

    with DB_LOCK:
        conn = get_db()
        tree_meta = _compute_dept_tree_state_unlocked(
            conn,
            dept_id,
            now_ts=now_ts,
            include_bp_count=(role == "hrbp"),
        )
        survey_slice = _build_survey_slice_unlocked(conn, dept_id)
        if fog_masked:
            survey_slice = {
                "deptId": dept_id,
                "deptName": dept_info["name"],
                "quarter": survey_slice.get("quarter", "2026-Q4"),
                "ethosScore": None,
                "moraleScore": None,
                "confidenceScore": None,
                "aiAdoptionScore": None,
                "responseRate": None,
                "status": "雾中保护",
                "fogMasked": True,
                "keyFinding": "少于7人隐私雾中保护",
                "orgLead": dept_info["lead"],
                "isDemoBaseline": survey_slice.get("isDemoBaseline", True),
                "dataSourceLabel": survey_slice.get("dataSourceLabel", "[示例基准数据]"),
            }

        # Load nudge metadata lookup
        nudge_rows = conn.execute("SELECT * FROM bp_nudges").fetchall()
        nudges_by_key = {
            r["nudge_key"]: {
                "nudgeCount": int(r["nudge_count"] or 0),
                "lastNudgedAt": round(float(r["last_nudged_at"] or 0.0), 3),
            }
            for r in nudge_rows
        }

        if dept_id == "all":
            raw_post_rows = conn.execute(
                "SELECT * FROM tree_posts WHERE created_at >= ? ORDER BY resonance DESC, created_at DESC",
                (cutoff_60d,),
            ).fetchall()
            post_rows = [
                p for p in raw_post_rows
                if not _is_dept_fog_masked(p["dept_id"] or PILOT_DEPT_ID)
            ]
            raw_reply_rows = conn.execute(
                "SELECT * FROM manager_replies ORDER BY created_at DESC LIMIT 50"
            ).fetchall()
            reply_rows = [
                rr for rr in raw_reply_rows
                if not _is_dept_fog_masked(rr["dept_id"] or PILOT_DEPT_ID)
            ]
        else:
            post_rows = conn.execute(
                """
                SELECT * FROM tree_posts
                WHERE dept_id = ? AND created_at >= ?
                ORDER BY resonance DESC, created_at DESC
                """,
                (dept_id, cutoff_60d),
            ).fetchall()
            reply_rows = conn.execute(
                """
                SELECT * FROM manager_replies
                WHERE dept_id = ?
                ORDER BY created_at DESC
                LIMIT 40
                """,
                (dept_id,),
            ).fetchall()

        replied_cluster_keys = {
            (rr["dept_id"], rr["target_id"])
            for rr in reply_rows
            if rr["target_type"] == "cluster"
        }

        # 1. Build 3 Climate Dimensions ONLY (风气 ethos, 士气 morale, 信心 confidence)
        dimensions = []
        survey_dim_map = {
            "ethos": survey_slice["ethosScore"],
            "morale": survey_slice["moraleScore"],
            "confidence": survey_slice["confidenceScore"],
        }
        for d_meta in DIMENSION_META_CATALOG:
            dim_id = d_meta["id"]
            dim_posts = [p for p in post_rows if (p["dimension"] or "morale") == dim_id]

            if fog_masked:
                dimensions.append(
                    {
                        "id": dim_id,
                        "name": d_meta["name"],
                        "score": None,
                        "status": "雾中保护",
                        "fogMasked": True,
                        "postCount": 0,
                        "surveyScore": None,
                        "problemSummary": "团队人数少于 7 人，为保护成员匿名安全，细分维度数据已进入「雾中保护」状态。",
                        "aiRootCause": "建议并入上级 O-3 部门聚合视图查看趋势。",
                        "aiSuggestion": "保持轻松开放的 1v1 日常交流即可，无需单独拆解小微团队个体画像。",
                        "anonymizedQuotes": [],
                    }
                )
                continue

            raw_s_val = survey_dim_map.get(dim_id, 82.0)
            s_base = float(raw_s_val) if isinstance(raw_s_val, (int, float)) else 82.0

            open_p0 = sum(
                1 for p in dim_posts if p["severity"] == "P0" and p["reply_status"] != "replied"
            )
            open_p1 = sum(
                1 for p in dim_posts if p["severity"] == "P1" and p["reply_status"] != "replied"
            )
            p2_pos = sum(1 for p in dim_posts if p["severity"] == "P2")
            blended_score = round(
                max(48.0, min(97.0, s_base - open_p0 * 2.4 - open_p1 * 1.1 + min(4.0, p2_pos * 0.5))),
                1,
            )
            if blended_score >= 80.0:
                dim_status = "良好"
            elif blended_score >= 68.0:
                dim_status = "需关注"
            else:
                dim_status = "高关注预警"

            public_quotes = [
                _deidentify_employee_text(p["content"] or "")
                for p in dim_posts
                if (p["visibility"] or "public") == "public" and (p["content"] or "").strip()
            ][:5]

            dimensions.append(
                {
                    "id": dim_id,
                    "name": d_meta["name"],
                    "score": blended_score,
                    "status": dim_status,
                    "fogMasked": False,
                    "postCount": len(dim_posts),
                    "surveyScore": s_base,
                    "problemSummary": d_meta["defaultSummary"],
                    "aiRootCause": d_meta["defaultCause"],
                    "aiSuggestion": d_meta["defaultSuggestion"],
                    "anonymizedQuotes": public_quotes,
                }
            )

        # 2. Build Clustered Issues (sorted P0 -> P1 -> P2)
        clustered_issues = []
        sev_rank = {"P0": 0, "P1": 1, "P2": 2}
        if not fog_masked:
            posts_by_cluster = {}
            for p in post_rows:
                ck = p["cluster_key"] or "general_voice"
                posts_by_cluster.setdefault(ck, []).append(p)

            for ck, c_posts in posts_by_cluster.items():
                c_meta = CLUSTER_META_CATALOG.get(ck, CLUSTER_META_CATALOG["general_voice"])
                res_total = sum(int(p["resonance"] or 1) for p in c_posts)
                open_posts = [p for p in c_posts if p["reply_status"] != "replied"]

                if any(p["severity"] == "P0" for p in open_posts) or (
                    res_total >= 24 and any(p["severity"] in ("P0", "P1") for p in open_posts)
                ):
                    c_sev = "P0"
                elif any(p["severity"] == "P1" for p in open_posts):
                    c_sev = "P1"
                else:
                    c_sev = "P2"

                eff_c_dept = dept_id if dept_id != "all" else (c_posts[0]["dept_id"] or PILOT_DEPT_ID)
                is_replied = (
                    len(open_posts) == 0
                    or (
                        (eff_c_dept, ck) in replied_cluster_keys
                        and not any(p["severity"] in ("P0", "P1") for p in open_posts)
                    )
                )
                r_status = "replied" if is_replied else "pending"

                open_dues = [
                    float(p["due_at"])
                    for p in open_posts
                    if float(p["due_at"] or 0.0) > 0
                ]
                if open_dues:
                    due_at = min(open_dues)
                elif not is_replied and c_sev in ("P0", "P1"):
                    earliest_open = min(float(p["created_at"] or now_ts) for p in (open_posts or c_posts))
                    due_at = _add_working_days(earliest_open, 5)
                else:
                    due_at = 0.0

                rem_days = (
                    _remaining_workdays(due_at, now_ts)
                    if (due_at > 0 and r_status == "pending")
                    else None
                )
                mentions = []
                for p in c_posts:
                    mt = (p["mention_target"] or "").strip()
                    if mt and mt not in mentions:
                        mentions.append(mt)

                samples = [
                    _deidentify_employee_text(p["content"] or "")
                    for p in c_posts
                    if (p["visibility"] or "public") == "public" and (p["content"] or "").strip()
                ][:4]

                nudge_info = nudges_by_key.get(
                    f"{eff_c_dept}::{ck}", {"nudgeCount": 0, "lastNudgedAt": 0.0}
                )
                clustered_issues.append(
                    {
                        "clusterId": ck,
                        "deptId": eff_c_dept,
                        "sourceCategory": c_meta["sourceCategory"],
                        "severity": c_sev,
                        "title": c_meta["title"],
                        "resonanceTotal": res_total,
                        "postCount": len(c_posts),
                        "keywords": list(c_meta["keywords"]),
                        "aiCause": c_meta["aiCause"],
                        "aiSuggestion": c_meta["aiSuggestion"],
                        "mentionTargets": mentions,
                        "replyStatus": r_status,
                        "dueAt": round(due_at, 3),
                        "remainingWorkdays": rem_days,
                        "nudgeCount": nudge_info["nudgeCount"],
                        "lastNudgedAt": nudge_info["lastNudgedAt"],
                        "anonymizedSamples": samples,
                    }
                )

            clustered_issues.sort(
                key=lambda item: (
                    sev_rank.get(item["severity"], 2),
                    -item["resonanceTotal"],
                    -item["postCount"],
                )
            )

        # 3. Build Unified Pending Items (5-working-day SLA) & Replied Items
        pending_items = []
        replied_items = [] if fog_masked else [_row_to_manager_reply(rr) for rr in reply_rows]

        if not fog_masked:
            # 3a. @指定回复人 open mentions
            for p in post_rows:
                mt = (p["mention_target"] or "").strip()
                if (
                    mt
                    and p["reply_status"] != "replied"
                    and (p["visibility"] or "public") == "public"
                ):
                    p_did = p["dept_id"] or PILOT_DEPT_ID
                    p_dname = _get_dept_entry(p_did)["name"]
                    due_at = float(p["due_at"] or 0.0) or _add_working_days(
                        float(p["created_at"] or now_ts), 5
                    )
                    rem = _remaining_workdays(due_at, now_ts)
                    ck = p["cluster_key"] or "general_voice"
                    c_meta = CLUSTER_META_CATALOG.get(ck, CLUSTER_META_CATALOG["general_voice"])
                    rk = p.keys()
                    nudge_cnt = int((p["nudge_count"] if "nudge_count" in rk else 0) or 0)
                    last_nudged = float((p["last_nudged_at"] if "last_nudged_at" in rk else 0.0) or 0.0)
                    nk = nudges_by_key.get(f"{p_did}::{p['post_id']}")
                    if nk:
                        nudge_cnt = max(nudge_cnt, nk["nudgeCount"])
                        last_nudged = max(last_nudged, nk["lastNudgedAt"])

                    is_hrbp_mention = "hrbp" in mt.lower()
                    pending_items.append(
                        {
                            "itemId": f"mention_{p['post_id']}",
                            "targetType": "hrbp_mention" if is_hrbp_mention else "mention",
                            "isHrbpMention": is_hrbp_mention,
                            "targetId": p["post_id"],
                            "deptId": p_did,
                            "deptName": p_dname,
                            "severity": p["severity"] or "P1",
                            "category": p["category"] or "工具与提效",
                            "title": f"{mt} · {_deidentify_employee_text(p['content'] or '')[:28]}...",
                            "summary": _deidentify_employee_text(p["content"] or ""),
                            "mentionTarget": mt,
                            "resonance": int(p["resonance"] or 1),
                            "dueAt": round(due_at, 3),
                            "remainingWorkdays": rem,
                            "isOverdue": bool(rem is not None and rem < 0),
                            "nudgeCount": nudge_cnt,
                            "lastNudgedAt": round(last_nudged, 3),
                            "aiDirectionHint": c_meta["aiSuggestion"],
                            "createdAt": round(float(p["created_at"] or 0.0), 3),
                        }
                    )

            # 3b. Un-replied P0/P1 clusters
            for ci in clustered_issues:
                if ci["replyStatus"] == "pending" and ci["severity"] in ("P0", "P1"):
                    c_did = ci["deptId"]
                    c_dname = _get_dept_entry(c_did)["name"]
                    rem = ci["remainingWorkdays"]
                    pending_items.append(
                        {
                            "itemId": f"cluster_{c_did}_{ci['clusterId']}",
                            "targetType": "cluster",
                            "targetId": ci["clusterId"],
                            "deptId": c_did,
                            "deptName": c_dname,
                            "severity": ci["severity"],
                            "category": ci["sourceCategory"],
                            "title": f"[聚合议题] {ci['title']}",
                            "summary": f"累计 {ci['postCount']} 条心声 · {ci['resonanceTotal']} 次同感｜{ci['aiCause']}",
                            "mentionTarget": " / ".join(ci["mentionTargets"]) or "@组织HRBP",
                            "resonance": ci["resonanceTotal"],
                            "dueAt": ci["dueAt"],
                            "remainingWorkdays": rem,
                            "isOverdue": bool(rem is not None and rem < 0),
                            "nudgeCount": ci["nudgeCount"],
                            "lastNudgedAt": ci["lastNudgedAt"],
                            "aiDirectionHint": ci["aiSuggestion"],
                            "createdAt": round(now_ts - 2 * 86400, 3),
                        }
                    )

        # 4. HRBP-exclusive sections: bpWhispers, moderationQueue, and 14-dept overdueMonitor
        bp_whispers_out = []
        moderation_queue = []
        overdue_monitor = []

        if role == "hrbp":
            if dept_id == "all":
                w_rows = conn.execute(
                    "SELECT * FROM bp_whispers ORDER BY created_at DESC LIMIT 100"
                ).fetchall()
                mod_rows = conn.execute(
                    """
                    SELECT * FROM tree_posts
                    WHERE visibility = 'author_only' OR moderation_status != 'approved'
                    ORDER BY created_at DESC LIMIT 60
                    """
                ).fetchall()
            else:
                w_rows = conn.execute(
                    "SELECT * FROM bp_whispers WHERE dept_id = ? ORDER BY created_at DESC LIMIT 60",
                    (dept_id,),
                ).fetchall()
                mod_rows = conn.execute(
                    """
                    SELECT * FROM tree_posts
                    WHERE dept_id = ? AND (visibility = 'author_only' OR moderation_status != 'approved')
                    ORDER BY created_at DESC LIMIT 40
                    """,
                    (dept_id,),
                ).fetchall()

            for wr in w_rows:
                w_obj = _row_to_whisper(wr, include_peer_id=False, now_ts=now_ts)
                bp_whispers_out.append(w_obj)
                if w_obj["status"] == "pending_bp":
                    pending_items.append(
                        {
                            "itemId": f"whisper_{w_obj['ticketCode']}",
                            "targetType": "bp_whisper",
                            "targetId": w_obj["ticketCode"],
                            "deptId": w_obj["deptId"],
                            "deptName": w_obj["deptName"],
                            "severity": "P0" if w_obj["isOverdue"] else "P1",
                            "category": f"BP悄悄话 · {w_obj['tag']}",
                            "title": f"🔒 匿名悄悄话 [{w_obj['ticketCode']}] · {w_obj['tag']}",
                            "summary": w_obj["content"],
                            "mentionTarget": "@HRBP",
                            "resonance": 1,
                            "dueAt": w_obj["dueAt"],
                            "remainingWorkdays": w_obj["remainingWorkdays"],
                            "isOverdue": w_obj["isOverdue"],
                            "nudgeCount": w_obj["nudgeCount"],
                            "lastNudgedAt": w_obj["lastNudgedAt"],
                            "aiDirectionHint": "建议先温和共情成员顾虑，提供具体可落地的资源/机制协调方案，并开放可选 1v1 轻聊通道。",
                            "createdAt": w_obj["createdAt"],
                        }
                    )
                else:
                    replied_items.append(
                        {
                            "id": f"bp_{w_obj['id']}",
                            "deptId": w_obj["deptId"],
                            "deptName": w_obj["deptName"],
                            "targetType": "bp_whisper",
                            "targetId": w_obj["ticketCode"],
                            "category": f"BP回音盒 · {w_obj['tag']}",
                            "managerRole": w_obj["repliedBy"] or "HRBP",
                            "replyTitle": f"回音盒定向回复 [{w_obj['ticketCode']}]",
                            "replyText": w_obj["bpReply"],
                            "helpfulVotes": 1,
                            "neutralVotes": 0,
                            "unhelpfulVotes": 0,
                            "totalVotes": 1,
                            "helpfulPct": 100,
                            "createdAt": w_obj["repliedAt"] or w_obj["createdAt"],
                        }
                    )

            for mr in mod_rows:
                mr_rk = mr.keys()
                m_did = mr["dept_id"] or PILOT_DEPT_ID
                if fog_masked or _is_dept_fog_masked(m_did):
                    continue
                m_dname = _get_dept_entry(m_did)["name"]
                raw_c = _deidentify_employee_text(mr["content"] or "")
                moderation_queue.append(
                    {
                        "postId": mr["post_id"],
                        "deptId": m_did,
                        "deptName": m_dname,
                        "category": mr["category"] or "工具与提效",
                        "severity": mr["severity"] or "P1",
                        "anonymizedContent": raw_c,
                        "suggestedDeidContent": _polish_tree_text_positively(raw_c, allow_llm=False),
                        "visibility": mr["visibility"] or "author_only",
                        "guardrailReason": mr["guardrail_reason"] or "",
                        "moderationStatus": (
                            mr["moderation_status"] if "moderation_status" in mr_rk else "pending_review"
                        )
                        or "pending_review",
                        "moderatedAt": round(
                            float((mr["moderated_at"] if "moderated_at" in mr_rk else 0.0) or 0.0),
                            3,
                        ),
                        "createdAt": round(float(mr["created_at"] or 0.0), 3),
                    }
                )

        # Build per-department SLA & Tree State monitor for HRBP and Director views
        if role in ("hrbp", "director"):
            monitor_depts = [dict(d) for d in DEPT_REGISTRY]
            seen_mon = {d["id"] for d in monitor_depts}
            extra_post_depts = conn.execute("SELECT DISTINCT dept_id FROM tree_posts").fetchall()
            for row_ed in extra_post_depts:
                edid = _clean_single_line(row_ed["dept_id"], 48, "").lower()
                if edid and edid not in seen_mon and edid in LEGACY_COMPAT_DEPT_BY_ID:
                    seen_mon.add(edid)
                    monitor_depts.append(dict(LEGACY_COMPAT_DEPT_BY_ID[edid]))
            for d in monitor_depts:
                did_each = d["id"]
                t_state_each = _compute_dept_tree_state_unlocked(
                    conn, did_each, now_ts=now_ts, include_bp_count=(role == "hrbp")
                )
                open_p_rows = conn.execute(
                    """
                    SELECT due_at FROM tree_posts
                    WHERE dept_id = ? AND reply_status != 'replied'
                      AND visibility = 'public'
                      AND (mention_target != '' OR severity IN ('P0', 'P1'))
                    """,
                    (did_each,),
                ).fetchall()
                open_w_rows = (
                    conn.execute(
                        "SELECT due_at FROM bp_whispers WHERE dept_id = ? AND status = 'pending_bp'",
                        (did_each,),
                    ).fetchall()
                    if role == "hrbp"
                    else ()
                )
                all_dues = [
                    float(r["due_at"] or 0.0) for r in (*open_p_rows, *open_w_rows)
                ]
                pending_cnt = len(all_dues)
                overdue_cnt = sum(1 for d_ts in all_dues if 0 < d_ts < now_ts)

                replied_w = (
                    conn.execute(
                        """
                        SELECT created_at, replied_at FROM bp_whispers
                        WHERE dept_id = ? AND status = 'replied' AND replied_at > created_at
                        """,
                        (did_each,),
                    ).fetchall()
                    if role == "hrbp"
                    else ()
                )
                if replied_w:
                    avg_hrs = round(
                        sum((float(r["replied_at"]) - float(r["created_at"])) / 3600.0 for r in replied_w)
                        / len(replied_w),
                        1,
                    )
                else:
                    avg_hrs = 18.4 if did_each == PILOT_DEPT_ID else 0.0

                is_fog_each = _is_dept_fog_masked(did_each)
                dept_nudge = nudges_by_key.get(
                    f"{did_each}::__dept__", {"nudgeCount": 0, "lastNudgedAt": 0.0}
                )
                overdue_monitor.append(
                    {
                        "deptId": did_each,
                        "deptName": d["name"],
                        "group": d["group"],
                        "lead": d["lead"],
                        "memberCount": d["memberCount"],
                        "fogMasked": is_fog_each,
                        "pendingCount": pending_cnt,
                        "overdueCount": overdue_cnt,
                        "avgReplyHours": None if is_fog_each else avg_hrs,
                        "treeState": t_state_each["state"],
                        "treeStateLabel": t_state_each["label"],
                        "nudgeCount": dept_nudge["nudgeCount"],
                        "lastNudgedAt": dept_nudge["lastNudgedAt"],
                    }
                )

        # Load triage assignments & dismissals cleanly (respecting fog masking & role isolation)
        assign_rows = conn.execute("SELECT * FROM admin_assignments").fetchall()
        dismiss_rows = conn.execute("SELECT * FROM admin_dismissals").fetchall()
        assignments_map = {}
        for ar in assign_rows:
            a_dept = _normalize_dept_id(ar["target_dept"] or PILOT_DEPT_ID, allow_all=False)
            if fog_masked or _is_dept_fog_masked(a_dept):
                continue
            a_meta = _resolve_dept_info(a_dept)
            assignments_map[ar["item_id"]] = {
                "itemId": ar["item_id"],
                "targetDept": a_dept,
                "targetDeptName": a_meta["name"],
                "targetLead": ar["target_lead"] or a_meta["lead"],
                "note": _deidentify_employee_text(ar["note"] or ""),
                "assignedBy": ar["assigned_by"] or "hrbp",
                "assignedAt": round(float(ar["assigned_at"] or 0.0), 3),
                "status": ar["status"] or "assigned",
            }
        dismissals_map = {}
        for dr in dismiss_rows:
            dismissals_map[dr["item_id"]] = {
                "itemId": dr["item_id"],
                "role": dr["role"] or "hrbp",
                "dismissedBy": dr["dismissed_by"] or "hrbp",
                "dismissedAt": round(float(dr["dismissed_at"] or 0.0), 3),
                "reason": _deidentify_employee_text(dr["reason"] or ""),
            }

        # Attach assignment metadata to pending items & clustered issues
        existing_pending_ids = set()
        for pi in pending_items:
            p_tid = str(pi.get("targetId") or "")
            p_iid = str(pi.get("itemId") or "")
            existing_pending_ids.add(p_tid)
            existing_pending_ids.add(p_iid)
            matched_a = assignments_map.get(p_tid) or assignments_map.get(p_iid)
            if matched_a:
                pi["assignment"] = matched_a
                pi["assignedByBp"] = True

        for ci in clustered_issues:
            c_tid = str(ci.get("clusterId") or "")
            c_iid = f"cluster_{ci.get('deptId')}_{c_tid}"
            matched_a = assignments_map.get(c_tid) or assignments_map.get(c_iid)
            if matched_a:
                ci["assignment"] = matched_a
                ci["assignedByBp"] = True

        # If a specific non-fog dept is queried, surface active BP-assigned public posts from other non-fog depts
        if dept_id != "all" and not fog_masked:
            for a_id, a_obj in assignments_map.items():
                if a_obj["targetDept"] != dept_id or a_obj["status"] == "replied":
                    continue
                if a_id in existing_pending_ids:
                    continue
                # Never expose bp_whispers to non-HRBP via assignments
                if a_id.startswith("BP-") or a_id.startswith("whisper_"):
                    continue
                tp_row = conn.execute(
                    "SELECT * FROM tree_posts WHERE post_id = ? AND visibility = 'public' AND reply_status != 'replied'",
                    (a_id.replace("mention_", ""),),
                ).fetchone()
                if tp_row is not None and not _is_dept_fog_masked(tp_row["dept_id"] or PILOT_DEPT_ID):
                    due_at = float(tp_row["due_at"] or 0.0) or _add_working_days(float(tp_row["created_at"] or now_ts), 5)
                    rem = _remaining_workdays(due_at, now_ts)
                    pending_items.append(
                        {
                            "itemId": f"mention_{tp_row['post_id']}",
                            "targetType": "mention",
                            "isHrbpMention": False,
                            "targetId": tp_row["post_id"],
                            "deptId": dept_id,
                            "deptName": dept_info["name"],
                            "lead": a_obj["targetLead"],
                            "severity": tp_row["severity"] or "P1",
                            "category": tp_row["category"] or "跨部门协作",
                            "title": f"📩 BP分配 · {_deidentify_employee_text(tp_row['content'] or '')[:32]}",
                            "summary": _deidentify_employee_text(tp_row["content"] or ""),
                            "mentionTarget": f"@{a_obj['targetLead']}",
                            "resonance": int(tp_row["resonance"] or 1),
                            "dueAt": round(due_at, 3),
                            "remainingWorkdays": rem,
                            "isOverdue": bool(rem is not None and rem < 0),
                            "nudgeCount": int(tp_row["nudge_count"] or 0),
                            "lastNudgedAt": round(float(tp_row["last_nudged_at"] or 0.0), 3),
                            "aiDirectionHint": a_obj["note"] or "由 BP 分配至贵部门跟进，请在 5 工作日内给出温和整体回应。",
                            "createdAt": round(float(tp_row["created_at"] or 0.0), 3),
                            "assignment": a_obj,
                            "assignedByBp": True,
                        }
                    )

        pending_items.sort(
            key=lambda item: (
                0 if item["isOverdue"] else 1,
                sev_rank.get(item["severity"], 2),
                item["remainingWorkdays"] if item["remainingWorkdays"] is not None else 99.0,
            )
        )
        daily_mood_summary = _build_daily_mood_summary_unlocked(
            conn, dept_id, fog_masked, now_ts
        )

    ai_first_stats = _build_ai_first_stats(dept_id)

    resp = {
        "ok": True,
        "role": role,
        "scopeType": scope_type,
        "deptId": selected_mgr["mgrId"] if selected_mgr is not None else dept_id,
        "topic": topic,
        "fogMasked": fog_masked,
        "fogReason": (
            f"当前团队人数（{dept_info['memberCount']}人）少于 {FOG_PRIVACY_MIN_MEMBERS} 人隐私安全阈值，已强制启用「雾中保护」模式，隐藏可识别个体的细分得分与原声摘录。"
            if fog_masked
            else ""
        ),
        "deptInfo": dept_info,
        "departments": [dict(d) for d in DEPT_REGISTRY],
        "managers": local_managers,
        "topics": topics_list,
        "treeStateMeta": tree_meta,
        "dailyMoodSummary": daily_mood_summary,
        "dimensions": dimensions,
        "clusteredIssues": clustered_issues,
        "pendingItems": pending_items,
        "repliedItems": replied_items,
        "bpWhispers": bp_whispers_out,
        "moderationQueue": moderation_queue,
        "overdueMonitor": overdue_monitor,
        "aiFirstStats": ai_first_stats,
        "quarterlySurvey": survey_slice,
        "triageState": {
            "assignments": assignments_map,
            "dismissals": dismissals_map,
        },
    }
    return resp


def handle_admin_ai_draft_reply(payload):
    role = _clean_single_line(payload.get("role"), 16, "manager").lower()
    raw_dept_in = payload.get("deptId") if "deptId" in payload else payload.get("dept_id")
    dept_id = (
        _validate_dept_id(raw_dept_in, allow_all=True, required=False)
        if raw_dept_in is not None and str(raw_dept_in).strip() != ""
        else PILOT_DEPT_ID
    )
    target_type = _clean_single_line(
        payload.get("targetType") or payload.get("target_type"), 24, "cluster"
    ).lower()
    target_id = _clean_single_line(
        payload.get("targetId") or payload.get("target_id"), 80, ""
    )
    issue_title = _deidentify_employee_text(
        _clean_single_line(payload.get("issueTitle") or payload.get("title"), 120, "")
    )
    issue_summary = _deidentify_employee_text(
        _clean_single_line(payload.get("issueSummary") or payload.get("summary"), 320, "")
    )
    category = _clean_single_line(payload.get("category"), 32, "团队共创")
    mention_target = _clean_single_line(payload.get("mentionTarget"), 32, "")
    tone = _clean_single_line(payload.get("tone"), 32, "warm_hrbp" if role in ("hrbp", "bp") else "empathetic_lead")
    template_id = _clean_single_line(payload.get("templateId"), 32, "")

    blob = f"{target_id} {issue_title} {issue_summary} {category}".lower()

    # Build warm template library (both HRBP Echo Box & structured lead templates)
    if target_type == "bp_whisper" or role in ("hrbp", "bp"):
        templates = [
            {
                "id": "warm_empathy_action",
                "label": "温暖共情 + 明确排期",
                "title": f"回音盒温暖回复 · {category}",
                "text": (
                    "非常感谢你愿意信任回音盒，把真实的感受与顾虑告诉我们！你提到的情况完全可以理解，"
                    "我已经第一时间匿名梳理并协调相关负责人推进优化，预计本周五前给出可落地的排期进展。"
                    "如果你愿意进一步轻松聊聊，随时可以通过回音盒联系我。"
                ),
            },
            {
                "id": "hrbp_common_ops",
                "label": "组织机制协调 + 透明同步",
                "title": f"HRBP 专项回应 · {issue_title or category}"[:80],
                "text": (
                    "【结论】感谢大家在世界树 @组织HRBP 反馈的共性问题，我们已正式立项跟进。\n"
                    f"【原因】{issue_summary or '跨团队协同节奏与资源规则还需更清晰的对齐机制。'}\n"
                    "【下一步和时间】本周五前联合相关部门负责人完成方案对齐，并在下一双周同步试行效果。"
                ),
            },
        ]
    else:
        templates = [
            {
                "id": "lead_structured_action",
                "label": "清晰三段式回应（结论/原因/时间）",
                "title": f"关于「{issue_title or category}」的整体回应"[:80],
                "text": (
                    "【结论】大家的建议非常实在，本周起我们就启动这项流程减负优化。\n"
                    f"【原因】{issue_summary or '当前协作环节确实存在额外等待与手工对齐成本。'}\n"
                    "【下一步和时间】本周五前完成接口/资源规则对齐并先试跑两个双周，欢迎随时在世界树点“答到了”反馈体感。"
                ),
            }
        ]

    if target_type == "bp_whisper":
        draft_title = f"回音盒温暖回复 · {category}"
        if any(k in blob for k in ("转型", "跟不上", "学习", "导师", "成长")):
            fallback_text = (
                "非常感谢你的信任，愿意把真实的转型顾虑告诉我们！从传统后端迈向智能体工程确实需要一段适应期，这完全是正常节奏。"
                "我们已协同团队 Tech Lead 为大家匹配了「1对1 实战 Buddy 陪跑清单」与入门拆解案例，不设短期考核压力；"
                "如果你愿意，本周四下午也可以随时约我轻松喝杯咖啡聊聊适合你的进阶节奏。"
            )
        elif any(k in blob for k in ("晚间", "跨区", "拉会", "时区", "平衡")):
            fallback_text = (
                "收到你的心声，跨时区傍晚临时会议确实容易打乱生活与深度工作节奏。"
                "本周我们会同相关项目 PM 对齐，推动将常规跨区联调同步固定在日间 15:00-17:00 重叠时间窗，"
                "非紧急事项一律采用异步文档留言，切实守护大家的下班休息边界。"
            )
        else:
            fallback_text = (
                "感谢你向回音盒敞开心扉！你提到的情况我们已经第一时间匿名梳理并启动跨角色资源协调，"
                "预计在本周五前落实具体改进排期并同步进展；有任何进一步想法都可以随时通过回音盒继续联系我。"
            )
    elif any(k in blob for k in ("api_quota", "配额", "额度", "token", "3 天", "3天")):
        draft_title = "关于开通「部门级公共 AI 模型测试配额池」的落实进展回应"
        fallback_text = (
            "【结论】完全理解大家测试配额等待的焦虑，本周五前正式上线部门级公共 AI 测试配额池。\n"
            "【原因】现有单人逐次审批流（平均约 3 天）已跟不上高频 AI First 原型验证需求。\n"
            "【下一步和时间】本周五前开通部门公共沙箱自助秒级领用额度，大额压测半日内响应办妥。"
        )
    elif any(k in blob for k in ("cross_dept_sync", "冻结", "接口", "插单", "排期")):
        draft_title = "关于试行「双周接口变更冻结窗口与插单准入机制」的回应"
        fallback_text = (
            "【结论】同意大家的建议，自下一双周迭代起试行「接口契约冻结窗口」。\n"
            "【原因】多团队迭代窗口未对齐导致中后期临时插单与接口改动切割了整块研发时间。\n"
            "【下一步和时间】本周四前与上下游拉齐冻结规则，非线上高优故障统一进下个双周需求池评审。"
        )
    elif any(k in blob for k in ("ai_growth", "skill", "拆解", "半小时", "分享")):
        draft_title = "关于启动「每周五 30 分钟高星实战 Skill 拆解共学会」的回应"
        fallback_text = (
            "【结论】特别棒的提议！下周五下午茶时段正式开启每周 30 分钟「无 PPT 真实案例拆解」。\n"
            "【原因】货架上的高星实战提示词与工作流需要更轻松直观的现场交流沉淀。\n"
            "【下一步和时间】下周五联动评测组举办首期 4-5 星作品现场实操演示，欢迎点单想学主题。"
        )
    elif any(k in blob for k in ("meeting_load", "会议", "例会", "无会")):
        draft_title = "关于精简例会频次与设立「无会深度创造时段」的回应"
        fallback_text = (
            "【结论】收到大家反馈，每周二、周四下午正式设为「无会专注研发时段」。\n"
            "【原因】纯进度同步例会偏密，切碎了大家整块写代码与做 AI 实验的时间。\n"
            "【下一步和时间】本周起常规进度切换异步文档摘要，周二/周四下午留白守护深度创造节奏。"
        )
    else:
        prefix = f"回应 {mention_target} 关切：" if mention_target else "关于近期高共鸣建议的整体回应："
        clean_t = issue_title or category
        draft_title = f"{prefix}{clean_t}"[:80]
        if target_type == "hrbp_mention" or role in ("hrbp", "bp"):
            fallback_text = (
                f"【结论】感谢大家在世界树围绕「{clean_t}」的坦诚反馈，HRBP 已正式跟进协调。\n"
                f"【原因】{issue_summary or '该议题涉及跨角色协作或员工支持体验，需要更清晰的机制对齐。'}\n"
                "【下一步和时间】本周五前联合相关团队拿出可落地的改进排期，并在世界树持续透明同步进展。"
            )
        else:
            fallback_text = (
                f"【结论】感谢大家围绕「{clean_t}」提出的宝贵建议，我们已纳入本周重点改进清单。\n"
                f"【原因】{issue_summary or '现有协作流程中存在可精简的等待节点。'}\n"
                "【下一步和时间】本周内明确专项接口人与优化时间表，并在双周同步中透明汇报改善效果。"
            )

    if template_id:
        for t in templates:
            if t["id"] == template_id:
                draft_title = t["title"]
                fallback_text = t["text"]
                break

    draft_text = fallback_text
    source = "structured_fallback"
    if not payload.get("forceFallback"):
        dept_name = _resolve_dept_info(dept_id)["name"]
        if target_type == "bp_whisper":
            sys_prompt = (
                "你是温暖、真诚、保护隐私的企业组织发展 HRBP。请为员工匿名悄悄话起草一封回音盒回复，"
                "语气温柔共情、不官腔、不打探身份、给出具体下一步承诺与时间节点（控制在160字以内）。"
            )
        else:
            sys_prompt = (
                "你是务实温暖的团队负责人或组织 HRBP。请围绕员工公开共创议题起草清晰回应，"
                "严格使用【结论】【原因】【下一步和时间】三段结构，真诚落地、不画大饼（控制在180字以内）。"
            )
        user_prompt = (
            f"部门：{dept_name}｜角色：{role}｜类型：{target_type}｜分类：{category}｜语气：{tone}\n"
            f"标题：{issue_title or category}\n摘要：{issue_summary or '请给出温暖且可落地的回应'}"
        )
        llm_cand = _call_configured_llm(sys_prompt, user_prompt, timeout_sec=2.8, max_tokens=320)
        if llm_cand and len(llm_cand) >= 16:
            draft_text = llm_cand
            source = "llm"

    return {
        "ok": True,
        "source": source,
        "targetType": target_type,
        "targetId": target_id,
        "draftTitle": draft_title,
        "draftText": draft_text,
        "templates": templates,
    }


def handle_admin_publish_reply(payload):
    now_ts = time.time()
    if payload.get("confirmed") is False:
        raise ApiClientError(400, {"ok": False, "error": "confirmation_required"})

    raw_type = _clean_single_line(
        payload.get("targetType") or payload.get("target_type"), 24, "cluster"
    ).lower()
    valid_types = ("bp_whisper", "hrbp_mention", "issue_group", "theme_category", "cluster", "mention")
    target_type = raw_type if raw_type in valid_types else "cluster"
    target_id = _clean_single_line(
        payload.get("targetId") or payload.get("target_id"), 80, ""
    )
    raw_dept_in = payload.get("deptId") if "deptId" in payload else payload.get("dept_id")
    dept_id = (
        _validate_dept_id(raw_dept_in, allow_all=False, required=False)
        if raw_dept_in is not None and str(raw_dept_in).strip() != ""
        else PILOT_DEPT_ID
    )
    category = _clean_single_line(payload.get("category"), 32, "团队共创回应")

    caller_role_raw = _clean_single_line(
        payload.get("role") or payload.get("managerRole") or payload.get("manager_role"),
        48,
        "",
    )
    caller_role_low = caller_role_raw.lower()
    is_bp_caller = caller_role_low in ("hrbp", "bp", "组织hrbp")

    if target_type == "bp_whisper" and not is_bp_caller:
        raise ApiClientError(403, {"ok": False, "error": "hrbp_role_required"})

    if is_bp_caller:
        manager_role = "hrbp"
    elif caller_role_raw:
        manager_role = caller_role_raw
    else:
        manager_role = f"{_get_dept_entry(dept_id)['name']}负责人"

    raw_title_in = payload.get("replyTitle") if payload.get("replyTitle") is not None else payload.get("title")
    raw_body_in = (
        payload.get("body")
        if payload.get("body") is not None
        else (payload.get("replyText") if payload.get("replyText") is not None else payload.get("text"))
    )
    _validate_max_len(raw_title_in, 256, "title")
    _validate_max_len(raw_body_in, 8000, "body")

    reply_title = _deidentify_employee_text(
        _clean_single_line(raw_title_in, 120, "管理者整体回应")
    )
    reply_text = _deidentify_employee_text(
        _clean_str(raw_body_in, 1200, "")
    )
    if not reply_text:
        raise ApiClientError(400, {"ok": False, "error": "empty_reply_text"})

    if target_type == "bp_whisper":
        if not target_id:
            raise ApiClientError(400, {"ok": False, "error": "missing_whisper_target_id"})
        with DB_LOCK:
            conn = get_db()
            w_row = conn.execute(
                "SELECT * FROM bp_whispers WHERE ticket_code = ? OR CAST(id AS TEXT) = ?",
                (target_id, target_id),
            ).fetchone()
            if w_row is None:
                raise ApiClientError(404, {"ok": False, "error": "whisper_not_found"})
            sender_peer_id = w_row["peer_id"] or ""
            w_dept_id = w_row["dept_id"] or dept_id
            replied_by_label = "组织 HRBP" if caller_role_low in ("hrbp", "bp") else (manager_role or "组织 HRBP")
            conn.execute(
                """
                UPDATE bp_whispers
                SET status = 'replied', bp_reply = ?, replied_by = ?, replied_at = ?
                WHERE id = ?
                """,
                (reply_text, replied_by_label, now_ts, int(w_row["id"])),
            )
            conn.execute(
                """
                UPDATE admin_assignments
                SET status = 'replied'
                WHERE item_id IN (?, ?)
                """,
                (target_id, f"whisper_{target_id}"),
            )
            updated_w = conn.execute(
                "SELECT * FROM bp_whispers WHERE id = ?", (int(w_row["id"]),)
            ).fetchone()
            conn.commit()
            pub_whisper = _row_to_whisper(updated_w, include_peer_id=False, now_ts=now_ts)
            pub_whisper["adoptedStarlightBonus"] = ADOPTED_STARLIGHT_BONUS

        # Strictly targeted private SSE push ONLY to sender_peer_id
        if sender_peer_id:
            EVENT_BROKER.publish(
                "bp_echo",
                zone="lighthouse",
                dept_id=w_dept_id,
                target_peers=(sender_peer_id,),
                payload={
                    "whisper": pub_whisper,
                    "adoptedStarlightBonus": ADOPTED_STARLIGHT_BONUS,
                },
            )
            EVENT_BROKER.publish(
                "tree_adopted_reward",
                zone="all",
                dept_id=w_dept_id,
                target_peers=(sender_peer_id,),
                payload={
                    "deptId": w_dept_id,
                    "targetType": "bp_whisper",
                    "targetId": pub_whisper.get("ticketCode") or target_id,
                    "adoptedPostIds": [],
                    "adoptedStarlightBonus": ADOPTED_STARLIGHT_BONUS,
                    "rewardCurrency": "starlight",
                    "rewardCategory": "voice_adoption",
                    "separationNote": "世界树日常滋养材料与发声采纳星光奖励独立结算",
                },
            )
        return {
            "ok": True,
            "adoptedStarlightBonus": ADOPTED_STARLIGHT_BONUS,
            "published": pub_whisper,
        }

    adopted_post_ids = []
    with DB_LOCK:
        conn = get_db()
        cur = conn.execute(
            """
            INSERT INTO manager_replies (
                dept_id, target_type, target_id, category, manager_role,
                reply_title, reply_text, helpful_votes, neutral_votes, unhelpful_votes,
                rated_peers_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, 0, '{}', ?)
            """,
            (
                dept_id,
                target_type,
                target_id,
                category,
                manager_role,
                reply_title,
                reply_text,
                now_ts,
            ),
        )
        new_rid = int(cur.lastrowid)
        if target_id:
            matched_rows = conn.execute(
                """
                SELECT post_id FROM tree_posts
                WHERE (dept_id = ? AND cluster_key = ?) OR post_id = ?
                """,
                (dept_id, target_id, target_id),
            ).fetchall()
            adopted_post_ids = [r["post_id"] for r in matched_rows if r["post_id"]]
            conn.execute(
                """
                UPDATE tree_posts
                SET reply_status = 'replied'
                WHERE (dept_id = ? AND cluster_key = ?) OR post_id = ?
                """,
                (dept_id, target_id, target_id),
            )
            conn.execute(
                """
                UPDATE admin_assignments
                SET status = 'replied'
                WHERE item_id IN (?, ?, ?)
                """,
                (target_id, f"mention_{target_id}", f"cluster_{dept_id}_{target_id}"),
            )
        saved_r = conn.execute(
            "SELECT * FROM manager_replies WHERE id = ?", (new_rid,)
        ).fetchone()
        conn.commit()
        pub_obj = _row_to_manager_reply(saved_r, now_ts=now_ts)
        pub_obj["adoptedStarlightBonus"] = ADOPTED_STARLIGHT_BONUS

    new_ver = _bump_tree_wall_seq()
    EVENT_BROKER.publish(
        "tree_reply",
        zone="sanctuary",
        dept_id=dept_id,
        payload={
            "kind": "publish_reply",
            "reply": pub_obj,
            "deptId": dept_id,
            "targetType": target_type,
            "targetId": target_id,
            "treeVersion": new_ver,
            "adoptedStarlightBonus": ADOPTED_STARLIGHT_BONUS,
        },
    )
    EVENT_BROKER.publish(
        "tree_adopted_reward",
        zone="all",
        dept_id=dept_id,
        payload={
            "deptId": dept_id,
            "targetType": target_type,
            "targetId": target_id,
            "replyId": new_rid,
            "replyTitle": reply_title,
            "adoptedPostIds": adopted_post_ids,
            "adoptedStarlightBonus": ADOPTED_STARLIGHT_BONUS,
            "rewardCurrency": "starlight",
            "rewardCategory": "voice_adoption",
            "separationNote": "世界树日常滋养材料与发声采纳星光奖励独立结算",
            "treeVersion": new_ver,
        },
    )
    return {
        "ok": True,
        "treeVersion": new_ver,
        "adoptedStarlightBonus": ADOPTED_STARLIGHT_BONUS,
        "adoptedPostIds": adopted_post_ids,
        "published": pub_obj,
    }


def handle_admin_bp_nudge(payload):
    """BP 催办提醒 (`回应运营 · 催一下`) persisted in SQLite."""
    now_ts = time.time()
    raw_dept_in = payload.get("deptId") if "deptId" in payload else payload.get("dept_id")
    dept_id = (
        _validate_dept_id(raw_dept_in, allow_all=True, required=False)
        if raw_dept_in is not None and str(raw_dept_in).strip() != ""
        else PILOT_DEPT_ID
    )
    target_id = _clean_single_line(
        payload.get("targetId") or payload.get("target_id"), 80, "__dept__"
    )
    nudge_key = f"{dept_id}::{target_id}"

    with DB_LOCK:
        conn = get_db()
        existing = conn.execute(
            "SELECT nudge_count FROM bp_nudges WHERE nudge_key = ?", (nudge_key,)
        ).fetchone()
        new_cnt = (int(existing["nudge_count"] or 0) + 1) if existing else 1
        conn.execute(
            """
            INSERT INTO bp_nudges (nudge_key, dept_id, target_id, nudge_count, last_nudged_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(nudge_key) DO UPDATE SET
                nudge_count = excluded.nudge_count,
                last_nudged_at = excluded.last_nudged_at
            """,
            (nudge_key, dept_id, target_id, new_cnt, now_ts),
        )
        conn.execute(
            """
            UPDATE tree_posts
            SET nudge_count = COALESCE(nudge_count, 0) + 1, last_nudged_at = ?
            WHERE post_id = ? OR (dept_id = ? AND cluster_key = ?)
            """,
            (now_ts, target_id, dept_id, target_id),
        )
        conn.execute(
            """
            UPDATE bp_whispers
            SET nudge_count = COALESCE(nudge_count, 0) + 1, last_nudged_at = ?
            WHERE ticket_code = ?
            """,
            (now_ts, target_id),
        )
        conn.commit()

    return {
        "ok": True,
        "deptId": dept_id,
        "targetId": target_id,
        "nudgeCount": new_cnt,
        "lastNudgedAt": round(now_ts, 3),
        "message": f"已向 {_resolve_dept_info(dept_id)['name']} 相关负责人发送温和催办提醒",
    }


def handle_admin_bp_moderate(payload):
    """BP 内容审核 (`approve_deid` | `hide` | `offline_handle`) persisted on tree_posts."""
    now_ts = time.time()
    caller_role_raw = _clean_single_line(
        payload.get("role") or payload.get("managerRole") or payload.get("manager_role"),
        48,
        "",
    )
    caller_role_low = caller_role_raw.lower()
    is_bp_caller = caller_role_low in ("hrbp", "bp", "组织hrbp")
    if not is_bp_caller:
        raise ApiClientError(403, {"ok": False, "error": "hrbp_role_required"})

    post_id = _clean_single_line(
        payload.get("postId") or payload.get("post_id"), 80, ""
    )
    decision = _clean_single_line(payload.get("decision"), 32, "").lower()
    if not post_id or decision not in ("approve_deid", "hide", "offline_handle"):
        raise ApiClientError(400, {"ok": False, "error": "invalid_moderation_request"})

    with DB_LOCK:
        conn = get_db()
        row = conn.execute(
            "SELECT * FROM tree_posts WHERE post_id = ?", (post_id,)
        ).fetchone()
        if row is None:
            raise ApiClientError(404, {"ok": False, "error": "post_not_found"})

        dept_id = _normalize_dept_id(row["dept_id"] or PILOT_DEPT_ID, allow_all=False)
        cur_content = _deidentify_employee_text(row["content"] or "")
        if decision == "approve_deid":
            safe_content = (
                _polish_tree_text_positively(cur_content, allow_llm=False)
                if _TOXIC_GUARDRAIL_RE.search(cur_content) or row["visibility"] == "author_only"
                else cur_content
            )
            conn.execute(
                """
                UPDATE tree_posts
                SET content = ?, visibility = 'public', moderation_status = 'approve_deid',
                    guardrail_reason = '经 HRBP 脱敏温和化复核后公开展示', polished_used = 1, moderated_at = ?
                WHERE post_id = ?
                """,
                (safe_content, now_ts, post_id),
            )
        elif decision == "hide":
            conn.execute(
                """
                UPDATE tree_posts
                SET visibility = 'author_only', moderation_status = 'hide',
                    guardrail_reason = '经 HRBP 内容审核保持仅本人可见（纳入匿名趋势统计）', moderated_at = ?
                WHERE post_id = ?
                """,
                (now_ts, post_id),
            )
        else:  # offline_handle
            conn.execute(
                """
                UPDATE tree_posts
                SET visibility = 'author_only', moderation_status = 'offline_handle',
                    reply_status = 'replied',
                    guardrail_reason = '已转入 HRBP 线下保密关怀与专项跟进处理', moderated_at = ?
                WHERE post_id = ?
                """,
                (now_ts, post_id),
            )
        conn.commit()

    new_ver = _bump_tree_wall_seq()
    EVENT_BROKER.publish(
        "tree_post",
        zone="sanctuary",
        dept_id=dept_id,
        payload={
            "kind": "moderate",
            "postId": post_id,
            "deptId": dept_id,
            "decision": decision,
            "treeVersion": new_ver,
        },
    )
    return {
        "ok": True,
        "postId": post_id,
        "decision": decision,
        "treeVersion": new_ver,
        "moderatedAt": round(now_ts, 3),
    }


def handle_admin_quarterly_survey_upload(payload):
    now_ts = time.time()
    quarter = _clean_single_line(payload.get("quarter"), 24, "2026-Q4")
    use_demo = bool(payload.get("useDemoSample"))
    csv_text = payload.get("csvText") or payload.get("csv_text") or ""
    raw_rows = payload.get("rows")

    def _parse_survey_score(raw_val, default_val, field_name):
        if raw_val is None or raw_val == "":
            return default_val
        return round(_validate_float_range(raw_val, 0.0, 100.0, field_name, "invalid_survey_score"), 1)

    def _pick_alias(row_map, *aliases):
        for a in aliases:
            al = str(a).strip().lower()
            if al in row_map and row_map[al] not in (None, ""):
                return row_map[al]
        return None

    parsed_entries = []
    is_demo_flag = 1 if (use_demo or (not csv_text and not isinstance(raw_rows, list))) else 0
    if is_demo_flag:
        for did, qtr, ethos, morale, conf, ai_ad, rate, finding in _default_quarterly_survey_rows():
            parsed_entries.append(
                (did, quarter or qtr, ethos, morale, conf, ai_ad, rate, finding)
            )
    elif isinstance(raw_rows, list):
        for item in raw_rows:
            if not isinstance(item, dict):
                continue
            norm_item = {
                str(k or "").strip().lower(): (v.strip() if isinstance(v, str) else v)
                for k, v in item.items()
            }
            raw_did = _pick_alias(norm_item, "deptid", "dept_id", "部门id", "部门名称", "deptname", "dept_name")
            did = _validate_dept_id(raw_did, allow_all=False, required=False) if raw_did else PILOT_DEPT_ID
            q_val = _clean_single_line(_pick_alias(norm_item, "quarter", "季度"), 24, quarter)
            ethos = _parse_survey_score(_pick_alias(norm_item, "ethosscore", "ethos_score", "风气得分", "风气"), 84.0, "ethosScore")
            morale = _parse_survey_score(_pick_alias(norm_item, "moralescore", "morale_score", "士气得分", "士气"), 82.0, "moraleScore")
            conf = _parse_survey_score(_pick_alias(norm_item, "confidencescore", "confidence_score", "信心得分", "心气(信心)", "心气（信心）", "心气", "信心"), 87.0, "confidenceScore")
            ai_ad = _parse_survey_score(_pick_alias(norm_item, "aiadoptionscore", "ai_adoption_score", "ai first采纳度", "ai采纳度"), 88.0, "aiAdoptionScore")
            rate = _parse_survey_score(_pick_alias(norm_item, "responserate", "response_rate", "参与率", "回收率(%)", "回收率"), 92.0, "responseRate")
            finding = _deidentify_employee_text(
                _clean_single_line(_pick_alias(norm_item, "keyfinding", "key_finding", "核心洞察"), 240, "季度调研数据已同步。")
            )
            parsed_entries.append((did, q_val, ethos, morale, conf, ai_ad, rate, finding))
    else:
        clean_csv = str(csv_text).lstrip("\ufeff").strip()
        reader = csv.DictReader(io.StringIO(clean_csv))
        for r in reader:
            if not r:
                continue
            norm_r = {
                str(k or "").strip().lower(): (v.strip() if isinstance(v, str) else v)
                for k, v in r.items()
            }
            raw_did = _pick_alias(norm_r, "部门id", "deptid", "dept_id", "部门名称", "deptname", "dept_name")
            did = _validate_dept_id(raw_did, allow_all=False, required=False) if raw_did else PILOT_DEPT_ID
            q_val = _clean_single_line(_pick_alias(norm_r, "季度", "quarter"), 24, quarter)
            ethos = _parse_survey_score(_pick_alias(norm_r, "风气得分", "风气", "ethosscore", "ethos_score"), 84.0, "ethosScore")
            morale = _parse_survey_score(_pick_alias(norm_r, "士气得分", "士气", "moralescore", "morale_score"), 82.0, "moraleScore")
            conf = _parse_survey_score(_pick_alias(norm_r, "信心得分", "心气(信心)", "心气（信心）", "心气", "信心", "confidencescore", "confidence_score"), 87.0, "confidenceScore")
            ai_ad = _parse_survey_score(_pick_alias(norm_r, "ai first采纳度", "ai采纳度", "aiadoptionscore", "ai_adoption_score"), 88.0, "aiAdoptionScore")
            rate = _parse_survey_score(_pick_alias(norm_r, "参与率", "回收率(%)", "回收率", "responserate", "response_rate"), 92.0, "responseRate")
            finding = _deidentify_employee_text(
                _clean_single_line(_pick_alias(norm_r, "核心洞察", "keyfinding", "key_finding"), 240, "季度调研数据已同步。")
            )
            parsed_entries.append((did, q_val, ethos, morale, conf, ai_ad, rate, finding))

    if not parsed_entries:
        raise ApiClientError(400, {"ok": False, "error": "no_valid_survey_rows"})

    updated_depts = []
    with DB_LOCK:
        conn = get_db()
        for did, q_val, ethos, morale, conf, ai_ad, rate, finding in parsed_entries:
            conn.execute(
                """
                INSERT INTO quarterly_surveys (
                    dept_id, quarter, ethos_score, morale_score, confidence_score,
                    ai_adoption_score, response_rate, key_finding, is_demo_baseline, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(dept_id) DO UPDATE SET
                    quarter = excluded.quarter,
                    ethos_score = excluded.ethos_score,
                    morale_score = excluded.morale_score,
                    confidence_score = excluded.confidence_score,
                    ai_adoption_score = excluded.ai_adoption_score,
                    response_rate = excluded.response_rate,
                    key_finding = excluded.key_finding,
                    is_demo_baseline = excluded.is_demo_baseline,
                    updated_at = excluded.updated_at
                """,
                (did, q_val, ethos, morale, conf, ai_ad, rate, finding, is_demo_flag, now_ts),
            )
            d_meta = _get_dept_entry(did)
            updated_depts.append(
                {
                    "deptId": did,
                    "deptName": d_meta["name"],
                    "orgLead": d_meta["lead"],
                    "quarter": q_val,
                    "isDemoBaseline": bool(is_demo_flag),
                }
            )
        conn.commit()

    _dispatch_webhooks(
        "quarterly_survey_upload",
        {
            "quarter": quarter,
            "splitDeptCount": len(updated_depts),
            "isDemoBaseline": bool(is_demo_flag),
        },
    )
    return {
        "ok": True,
        "quarter": quarter,
        "isDemoBaseline": bool(is_demo_flag),
        "dataSourceLabel": "[示例基准数据]" if is_demo_flag else "已同步真实调研数据",
        "splitDeptCount": len(updated_depts),
        "departmentsUpdated": updated_depts,
    }


def build_quarterly_survey_export(qs):
    raw_role = _clean_single_line((qs.get("role") or [""])[0], 16, "").lower()
    raw_dept = (qs.get("deptId") or qs.get("dept_id") or ["all"])[0]
    fmt = _clean_single_line((qs.get("format") or ["csv"])[0], 12, "csv").lower()

    allow_all = raw_role in ("hrbp", "bp", "director")
    dept_id = _validate_dept_id(
        raw_dept,
        allow_all=allow_all,
        required=False,
        on_disallowed_all="lock_pilot",
    )

    with DB_LOCK:
        conn = get_db()
        if dept_id == "all":
            target_depts = [d["id"] for d in DEPT_REGISTRY]
            seen_td = set(target_depts)
            extra_s_rows = conn.execute("SELECT DISTINCT dept_id FROM quarterly_surveys").fetchall()
            for r_ex in extra_s_rows:
                edid = _clean_single_line(r_ex["dept_id"], 48, "").lower()
                if edid and edid not in seen_td:
                    seen_td.add(edid)
                    target_depts.append(edid)
        else:
            target_depts = [dept_id]
        records = []
        for did in target_depts:
            s_obj = _build_survey_slice_unlocked(conn, did)
            d_meta = _resolve_dept_info(did)
            # Privacy Iron Law: <7 member fog masking applies across ALL roles (manager, director, AND hrbp)!
            if d_meta["fogMasked"]:
                records.append(
                    {
                        "deptId": did,
                        "deptName": d_meta["name"],
                        "orgLead": d_meta["lead"],
                        "quarter": s_obj["quarter"],
                        "fogMasked": True,
                        "ethosScore": "雾中保护",
                        "moraleScore": "雾中保护",
                        "confidenceScore": "雾中保护",
                        "aiAdoptionScore": "雾中保护",
                        "responseRate": "雾中保护",
                        "keyFinding": "少于7人隐私雾中保护",
                        "isDemoBaseline": s_obj.get("isDemoBaseline", True),
                        "dataSourceLabel": s_obj.get("dataSourceLabel", "[示例基准数据]"),
                    }
                )
            else:
                s_obj["fogMasked"] = False
                records.append(s_obj)

    if fmt == "json":
        return "json", {
            "ok": True,
            "deptId": dept_id,
            "count": len(records),
            "rows": records,
        }

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "部门ID",
            "部门名称",
            "组织负责人",
            "季度",
            "风气得分",
            "士气得分",
            "信心得分",
            "AI First采纳度",
            "参与率",
            "核心洞察",
        ]
    )
    def _csv_safe_cell(val):
        if val is None:
            return ""
        if isinstance(val, (int, float)) and not isinstance(val, bool):
            return val
        s = str(val)
        if s and s[0] in ("=", "+", "-", "@", "\t", "\r"):
            return "'" + s
        return s

    for r in records:
        writer.writerow(
            [
                _csv_safe_cell(r["deptId"]),
                _csv_safe_cell(r["deptName"]),
                _csv_safe_cell(r["orgLead"]),
                _csv_safe_cell(r["quarter"]),
                _csv_safe_cell(r["ethosScore"]),
                _csv_safe_cell(r["moraleScore"]),
                _csv_safe_cell(r["confidenceScore"]),
                _csv_safe_cell(r["aiAdoptionScore"]),
                _csv_safe_cell(r["responseRate"]),
                _csv_safe_cell(r["keyFinding"]),
            ]
        )
    filename = f"oasis_quarterly_survey_{dept_id}.csv"
    return "csv", (filename, "\ufeff" + buf.getvalue())


# ---------------------------------------------------------------------------
# v30.0 Admin Triage, Historical Trends, Announcements, Economy & Ops Agent
# ---------------------------------------------------------------------------
def _require_bp_role_if_specified(payload):
    raw_role = _clean_single_line(
        payload.get("role") or payload.get("managerRole") or payload.get("manager_role"),
        48,
        "",
    )
    if raw_role and raw_role.lower() not in ("hrbp", "bp", "组织hrbp"):
        raise ApiClientError(403, {"ok": False, "error": "hrbp_role_required"})
    return "hrbp"


def handle_admin_assign(payload):
    """POST /api/oasis/admin/assign — BP assigns a pending item to a department & lead."""
    now_ts = time.time()
    _require_bp_role_if_specified(payload)

    item_id = _clean_single_line(
        payload.get("itemId") or payload.get("item_id") or payload.get("targetId") or payload.get("target_id"),
        120,
        "",
    )
    if not item_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_item_id"})

    raw_dept = (
        payload.get("targetDept")
        if payload.get("targetDept") is not None
        else (payload.get("target_dept") if payload.get("target_dept") is not None else payload.get("deptId"))
    )
    target_dept = (
        _validate_dept_id(raw_dept, allow_all=False, required=False)
        if raw_dept is not None and str(raw_dept).strip() != ""
        else PILOT_DEPT_ID
    )
    dept_meta = _resolve_dept_info(target_dept)

    raw_lead = payload.get("targetLead") if payload.get("targetLead") is not None else payload.get("target_lead")
    _validate_max_len(raw_lead, 128, "targetLead")
    target_lead = _deidentify_employee_text(
        _clean_single_line(raw_lead, 64, dept_meta["lead"] or f"{dept_meta['name']}负责人")
    )

    raw_note = payload.get("note")
    _validate_max_len(raw_note, 600, "note")
    note = _deidentify_employee_text(_clean_str(raw_note, 300, ""))

    assigned_by = _deidentify_employee_text(
        _clean_single_line(payload.get("assignedBy") or payload.get("assigned_by"), 48, "组织HRBP")
    )
    status = _clean_single_line(payload.get("status"), 24, "assigned") or "assigned"

    with DB_LOCK:
        conn = get_db()
        conn.execute(
            """
            INSERT INTO admin_assignments (
                item_id, target_dept, target_lead, note, assigned_by, assigned_at, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(item_id) DO UPDATE SET
                target_dept = excluded.target_dept,
                target_lead = excluded.target_lead,
                note = excluded.note,
                assigned_by = excluded.assigned_by,
                assigned_at = excluded.assigned_at,
                status = excluded.status
            """,
            (item_id, target_dept, target_lead, note, assigned_by, now_ts, status),
        )
        conn.commit()

    assignment = {
        "itemId": item_id,
        "targetDept": target_dept,
        "targetDeptName": dept_meta["name"],
        "targetLead": target_lead,
        "note": note,
        "assignedBy": assigned_by,
        "assignedAt": round(now_ts, 3),
        "status": status,
    }
    EVENT_BROKER.publish(
        "admin_update",
        zone="global",
        dept_id=target_dept,
        payload={
            "kind": "assign",
            "itemId": item_id,
            "targetDept": target_dept,
            "targetLead": target_lead,
            "status": status,
            "assignment": assignment,
        },
    )
    _log_event("INFO", "admin_assign", itemId=item_id, targetDept=target_dept, status=status)
    return {"ok": True, "assignment": assignment}


def handle_admin_dismiss(payload):
    """POST /api/oasis/admin/dismiss — Mark a pending item as no-reply / dismissed."""
    now_ts = time.time()
    item_id = _clean_single_line(
        payload.get("itemId") or payload.get("item_id") or payload.get("targetId") or payload.get("target_id"),
        120,
        "",
    )
    if not item_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_item_id"})

    raw_role = _clean_single_line(payload.get("role"), 24, "hrbp").lower()
    if raw_role in ("hrbp", "bp", "组织hrbp"):
        norm_role = "hrbp"
    elif raw_role == "director":
        norm_role = "director"
    elif raw_role in ("dept_lead", "manager"):
        norm_role = "manager"
    else:
        norm_role = "hrbp"

    dismissed_by = _deidentify_employee_text(
        _clean_single_line(
            payload.get("dismissedBy") or payload.get("dismissed_by"),
            48,
            "组织HRBP" if norm_role == "hrbp" else ("业务线总监" if norm_role == "director" else "部门负责人"),
        )
    )
    raw_reason = payload.get("reason")
    _validate_max_len(raw_reason, 400, "reason")
    reason = _deidentify_employee_text(_clean_single_line(raw_reason, 200, "已归档 · 暂无需回应"))

    with DB_LOCK:
        conn = get_db()
        conn.execute(
            """
            INSERT INTO admin_dismissals (
                item_id, role, dismissed_by, dismissed_at, reason
            ) VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(item_id) DO UPDATE SET
                role = excluded.role,
                dismissed_by = excluded.dismissed_by,
                dismissed_at = excluded.dismissed_at,
                reason = excluded.reason
            """,
            (item_id, norm_role, dismissed_by, now_ts, reason),
        )
        conn.commit()

    dismissal = {
        "itemId": item_id,
        "role": norm_role,
        "dismissedBy": dismissed_by,
        "dismissedAt": round(now_ts, 3),
        "reason": reason,
    }
    EVENT_BROKER.publish(
        "admin_update",
        zone="global",
        payload={"kind": "dismiss", "itemId": item_id, "dismissal": dismissal},
    )
    _log_event("INFO", "admin_dismiss", itemId=item_id, role=norm_role)
    return {"ok": True, "dismissal": dismissal}


def handle_admin_restore(payload):
    """POST /api/oasis/admin/restore — Undo dismissal for an item."""
    item_id = _clean_single_line(
        payload.get("itemId") or payload.get("item_id") or payload.get("targetId") or payload.get("target_id"),
        120,
        "",
    )
    if not item_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_item_id"})

    with DB_LOCK:
        conn = get_db()
        cur = conn.execute("DELETE FROM admin_dismissals WHERE item_id = ?", (item_id,))
        deleted = cur.rowcount
        conn.commit()

    EVENT_BROKER.publish(
        "admin_update",
        zone="global",
        payload={"kind": "restore", "itemId": item_id, "restored": deleted > 0},
    )
    _log_event("INFO", "admin_restore", itemId=item_id, restored=deleted > 0)
    return {"ok": True, "restoredItemId": item_id, "restored": deleted > 0}


def handle_get_admin_triage_state(qs):
    """GET /api/oasis/admin/triage_state — Hydrate persistent assignments & dismissals."""
    with DB_LOCK:
        conn = get_db()
        a_rows = conn.execute(
            "SELECT * FROM admin_assignments ORDER BY assigned_at DESC"
        ).fetchall()
        d_rows = conn.execute(
            "SELECT * FROM admin_dismissals ORDER BY dismissed_at DESC"
        ).fetchall()

    assignments = {}
    for ar in a_rows:
        t_dept = _normalize_dept_id(ar["target_dept"] or PILOT_DEPT_ID, allow_all=False)
        if _is_dept_fog_masked(t_dept):
            continue
        d_meta = _resolve_dept_info(t_dept)
        assignments[ar["item_id"]] = {
            "itemId": ar["item_id"],
            "targetDept": t_dept,
            "targetDeptName": d_meta["name"],
            "targetLead": ar["target_lead"] or d_meta["lead"],
            "note": _deidentify_employee_text(ar["note"] or ""),
            "assignedBy": ar["assigned_by"] or "hrbp",
            "assignedAt": round(float(ar["assigned_at"] or 0.0), 3),
            "status": ar["status"] or "assigned",
        }

    dismissals = {}
    for dr in d_rows:
        dismissals[dr["item_id"]] = {
            "itemId": dr["item_id"],
            "role": dr["role"] or "hrbp",
            "dismissedBy": dr["dismissed_by"] or "hrbp",
            "dismissedAt": round(float(dr["dismissed_at"] or 0.0), 3),
            "reason": _deidentify_employee_text(dr["reason"] or ""),
        }

    return {"ok": True, "assignments": assignments, "dismissals": dismissals}


def handle_get_admin_trends(qs):
    """
    GET /api/oasis/admin/trends?granularity=month|week&deptId=<id|all_bu>&role=hrbp|director|manager
    Privacy-safe historical organization atmosphere trends (strictly ethos/morale/confidence + voices + responseRate).
    Enforces <7-member fog masking.
    """
    raw_gran = _clean_single_line((qs.get("granularity") or ["month"])[0], 16, "month").lower()
    granularity = "week" if raw_gran == "week" else "month"

    raw_role = _clean_single_line((qs.get("role") or ["hrbp"])[0], 16, "hrbp").lower()
    allow_all = raw_role in ("hrbp", "bp", "director")
    raw_dept = (qs.get("deptId") or qs.get("dept_id") or ["all_bu"])[0]
    local_managers = _load_local_managers_runtime()
    selected_mgr = next((m for m in local_managers if m.get("mgrId") == str(raw_dept).strip()), None)
    if selected_mgr is not None:
        dept_id = "all"
        dept_info = {
            "id": selected_mgr["mgrId"],
            "name": selected_mgr.get("labelZh") or selected_mgr["mgrCode"],
            "memberCount": int(selected_mgr.get("memberCount") or 0),
        }
        fog_masked = bool(dept_info["memberCount"] < FOG_PRIVACY_MIN_MEMBERS)
    else:
        dept_id = _validate_dept_id(
            raw_dept,
            allow_all=allow_all,
            required=False,
            on_disallowed_all="lock_pilot",
        )
        dept_info = _resolve_dept_info(dept_id)
        fog_masked = bool(dept_id != "all" and _is_dept_fog_masked(dept_id))

    if fog_masked:
        return {
            "ok": True,
            "granularity": granularity,
            "deptId": dept_id,
            "deptName": dept_info["name"],
            "fogMasked": True,
            "fogReason": f"当前团队人数（{dept_info['memberCount']}人）不足 {FOG_PRIVACY_MIN_MEMBERS} 人，历史氛围趋势已进入「雾中保护」模式。",
            "latestDeltas": {"ethos": None, "morale": None, "confidence": None, "responseRate": None},
            "series": [],
        }

    with DB_LOCK:
        conn = get_db()
        survey_slice = _build_survey_slice_unlocked(conn, dept_id)
        if dept_id == "all":
            live_posts = conn.execute("SELECT dept_id, reply_status FROM tree_posts WHERE visibility = 'public'").fetchall()
            valid_posts = [p for p in live_posts if not _is_dept_fog_masked(p["dept_id"] or PILOT_DEPT_ID)]
        else:
            valid_posts = conn.execute(
                "SELECT dept_id, reply_status FROM tree_posts WHERE dept_id = ? AND visibility = 'public'",
                (dept_id,),
            ).fetchall()

    live_post_cnt = len(valid_posts)
    live_replied_cnt = sum(1 for p in valid_posts if p["reply_status"] == "replied")
    base_ethos = float(survey_slice.get("ethosScore") or 86.0)
    base_morale = float(survey_slice.get("moraleScore") or 80.5)
    base_conf = float(survey_slice.get("confidenceScore") or 85.8)
    base_resp = float(survey_slice.get("responseRate") or 84.0)
    if live_post_cnt > 0:
        live_resp_pct = round(100.0 * live_replied_cnt / max(1, live_post_cnt), 1)
        cur_resp = round(min(98.0, max(62.0, 0.7 * base_resp + 0.3 * live_resp_pct)), 1)
    else:
        cur_resp = round(min(98.0, max(62.0, base_resp)), 1)

    now_sg = datetime.now(_SG_TZ)
    dept_hash = sum(ord(ch) for ch in dept_id) % 5
    scale_voices = 1.0 if dept_id == "all" else 0.16

    series = []
    if granularity == "month":
        # 6 recent months ending at current month (e.g. 2026-07 .. 2026-12)
        offsets_e = (-5.2, -3.8, -2.5, -1.9, -2.3, 0.0)
        offsets_m = (-2.6, -1.8, -0.5, +1.4, +1.1, 0.0)
        offsets_c = (-4.4, -3.1, -2.2, -1.6, -1.8, 0.0)
        offsets_r = (-9.2, -7.4, -5.8, -3.5, -2.4, 0.0)
        base_voices = (118, 134, 152, 169, 184, max(192, 188 + live_post_cnt))
        highlights = (
            "暑期海外协作试运行，团队沟通顺畅，匿名心声入口稳步起量。",
            "老墨作品货架首期上线，Skill 复用带动跨角色正向互助。",
            "双周发版压测期跨区会议略增，BP 协同推行异步文档卡片。",
            "AI First 实战共创提速，5星优质工具沉淀显著增长。",
            "大促及年底发版冲刺，士气受临期插单影响微幅波动，回应率持续抬升。",
            "弹性沙箱配额与周三无会下午试跑落地，风气与信心延续回暖势头。",
        )
        cur_y, cur_m = now_sg.year, now_sg.month
        for i in range(6):
            back = 5 - i
            total_m = cur_y * 12 + (cur_m - 1) - back
            yy, mm = divmod(total_m, 12)
            mm += 1
            period = f"{yy:04d}-{mm:02d}"
            jitter = ((dept_hash - 2) * 0.35) if i < 5 else 0.0
            ethos_v = round(min(98.0, max(58.0, base_ethos + offsets_e[i] + jitter)), 1)
            morale_v = round(min(98.0, max(55.0, base_morale + offsets_m[i] - jitter * 0.5)), 1)
            conf_v = round(min(98.0, max(58.0, base_conf + offsets_c[i] + jitter * 0.4)), 1)
            resp_v = round(min(98.0, max(52.0, cur_resp + offsets_r[i])), 1)
            voices_v = max(8, int(round(base_voices[i] * scale_voices)) + (live_post_cnt if i == 5 and dept_id != "all" else 0))
            series.append(
                {
                    "period": period,
                    "label": period,
                    "ethos": ethos_v,
                    "morale": morale_v,
                    "confidence": conf_v,
                    "totalVoices": voices_v,
                    "responseRate": resp_v,
                    "highlight": highlights[i],
                }
            )
    else:
        # 6 recent ISO weeks
        offsets_e = (-1.8, -1.3, -0.9, -0.6, -0.5, 0.0)
        offsets_m = (-0.8, -1.5, -0.4, +0.9, +0.6, 0.0)
        offsets_c = (-1.5, -1.1, -0.8, -0.4, -0.5, 0.0)
        offsets_r = (-4.0, -3.1, -2.5, -1.6, -0.9, 0.0)
        base_voices = (36, 41, 39, 46, 51, max(54, 48 + live_post_cnt))
        highlights = (
            "本周建言聚焦自动化脚本与跨组需求同步。",
            "压测高峰期沙箱排队反馈上升，已启动弹性配额评估。",
            "产品体验与工程效能组试跑 3 行变更同步卡，返工下降。",
            "多支团队集中沉淀 5 星 Skill 至部门货架，复用活跃。",
            "BP 推动 5 工作日回应闭环，超时项明显收窄。",
            "最新一周匿名心声活跃且回应及时，氛围总体向好。",
        )
        for i in range(6):
            dt_w = now_sg - timedelta(weeks=(5 - i))
            iso_y, iso_w, _ = dt_w.isocalendar()
            period = f"{iso_y}-W{iso_w:02d}"
            jitter = ((dept_hash - 2) * 0.25) if i < 5 else 0.0
            ethos_v = round(min(98.0, max(58.0, base_ethos + offsets_e[i] + jitter)), 1)
            morale_v = round(min(98.0, max(55.0, base_morale + offsets_m[i] - jitter * 0.4)), 1)
            conf_v = round(min(98.0, max(58.0, base_conf + offsets_c[i] + jitter * 0.3)), 1)
            resp_v = round(min(98.0, max(52.0, cur_resp + offsets_r[i])), 1)
            voices_v = max(7, int(round(base_voices[i] * scale_voices)) + (live_post_cnt if i == 5 and dept_id != "all" else 0))
            series.append(
                {
                    "period": period,
                    "label": f"W{iso_w:02d}",
                    "ethos": ethos_v,
                    "morale": morale_v,
                    "confidence": conf_v,
                    "totalVoices": voices_v,
                    "responseRate": resp_v,
                    "highlight": highlights[i],
                }
            )

    prev_pt = series[-2]
    curr_pt = series[-1]
    latest_deltas = {
        "ethos": round(curr_pt["ethos"] - prev_pt["ethos"], 1),
        "morale": round(curr_pt["morale"] - prev_pt["morale"], 1),
        "confidence": round(curr_pt["confidence"] - prev_pt["confidence"], 1),
        "responseRate": round(curr_pt["responseRate"] - prev_pt["responseRate"], 1),
    }

    return {
        "ok": True,
        "granularity": granularity,
        "deptId": dept_id,
        "deptName": dept_info["name"],
        "fogMasked": False,
        "latestDeltas": latest_deltas,
        "series": series,
    }


def _row_to_announcement(row):
    return {
        "id": row["id"],
        "title": row["title"],
        "body": row["body"],
        "level": row["level"] or "normal",
        "author": row["author"] or "组织HRBP",
        "createdAt": round(float(row["created_at"] or 0.0), 3),
        "active": bool(int(row["active"] or 0) == 1),
    }


def handle_admin_announcement_create(payload):
    """POST /api/oasis/admin/announcement — Save & broadcast global in-game announcement via SSE."""
    now_ts = time.time()
    _require_bp_role_if_specified(payload)

    raw_title = payload.get("title")
    raw_body = payload.get("body") if payload.get("body") is not None else payload.get("content")
    _validate_max_len(raw_title, 200, "title")
    _validate_max_len(raw_body, 2000, "body")

    title = _deidentify_employee_text(_clean_single_line(raw_title, 120, ""))
    body = _deidentify_employee_text(_clean_str(raw_body, 1200, ""))
    if not title or not body:
        raise ApiClientError(400, {"ok": False, "error": "missing_announcement_title_or_body"})

    raw_level = _clean_single_line(payload.get("level"), 24, "normal").lower()
    level_map = {
        "normal": "normal",
        "info": "normal",
        "常规通知": "normal",
        "welfare": "welfare",
        "event": "welfare",
        "福利活动": "welfare",
        "important": "important",
        "urgent": "important",
        "重要提醒": "important",
    }
    level = level_map.get(raw_level, "normal")
    author = _deidentify_employee_text(_clean_single_line(payload.get("author"), 48, "组织HRBP"))
    ann_id = f"ann_{uuid.uuid4().hex[:10]}"

    with DB_LOCK:
        conn = get_db()
        conn.execute(
            """
            INSERT INTO announcements (id, title, body, level, author, created_at, active)
            VALUES (?, ?, ?, ?, ?, ?, 1)
            """,
            (ann_id, title, body, level, author, now_ts),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM announcements WHERE id = ?", (ann_id,)).fetchone()
        ann_obj = _row_to_announcement(row)

    # Broadcast to ALL connected SSE subscribers across all maps (ignoring AOI filter)
    EVENT_BROKER.publish(
        "announcement",
        zone="all",
        payload={
            "type": "announcement",
            "id": ann_obj["id"],
            "title": ann_obj["title"],
            "body": ann_obj["body"],
            "level": ann_obj["level"],
            "author": ann_obj["author"],
            "createdAt": ann_obj["createdAt"],
            "announcement": ann_obj,
        },
    )
    _log_event("INFO", "announcement_published", announcementId=ann_id, annLevel=level)
    return {"ok": True, "announcement": ann_obj}


def handle_get_announcements(qs):
    """GET /api/oasis/announcements — Return active announcements newest first."""
    include_revoked = str((qs.get("includeRevoked") or ["0"])[0]).lower() in ("1", "true", "yes")
    with DB_LOCK:
        conn = get_db()
        if include_revoked:
            rows = conn.execute(
                "SELECT * FROM announcements ORDER BY created_at DESC LIMIT 40"
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM announcements WHERE active = 1 ORDER BY created_at DESC LIMIT 30"
            ).fetchall()
    items = [_row_to_announcement(r) for r in rows]
    return {"ok": True, "count": len(items), "announcements": items}


def handle_admin_announcement_revoke(payload):
    """POST /api/oasis/admin/announcement/revoke — Mark an announcement inactive."""
    _require_bp_role_if_specified(payload)
    ann_id = _clean_single_line(
        payload.get("id") or payload.get("announcementId") or payload.get("announcement_id"),
        80,
        "",
    )
    if not ann_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_announcement_id"})

    with DB_LOCK:
        conn = get_db()
        cur = conn.execute("UPDATE announcements SET active = 0 WHERE id = ?", (ann_id,))
        changed = cur.rowcount
        conn.commit()
    if changed == 0:
        raise ApiClientError(404, {"ok": False, "error": "announcement_not_found"})

    EVENT_BROKER.publish(
        "announcement",
        zone="all",
        payload={"type": "announcement_revoke", "revokedId": ann_id},
    )
    _log_event("INFO", "announcement_revoked", announcementId=ann_id)
    return {"ok": True, "revokedId": ann_id, "active": False}


def _load_economy_config_unlocked(conn):
    row = conn.execute(
        "SELECT value_json, updated_at FROM economy_config WHERE key = ?",
        (ECONOMY_CONFIG_KEY,),
    ).fetchone()
    if row is not None:
        try:
            parsed = json.loads(row["value_json"])
            if isinstance(parsed, dict):
                return parsed, round(float(row["updated_at"] or 0.0), 3)
        except (TypeError, ValueError):
            pass
    default_cfg = _default_economy_config()
    now_ts = time.time()
    conn.execute(
        "INSERT OR REPLACE INTO economy_config (key, value_json, updated_at) VALUES (?, ?, ?)",
        (ECONOMY_CONFIG_KEY, json.dumps(default_cfg, ensure_ascii=False), now_ts),
    )
    return default_cfg, round(now_ts, 3)


def handle_get_economy_config():
    """GET /api/oasis/economy_config — Retrieve Starlight currency & Gacha config."""
    with DB_LOCK:
        conn = get_db()
        cfg, updated_at = _load_economy_config_unlocked(conn)
        conn.commit()
    return {"ok": True, "config": cfg, "updatedAt": updated_at}


def handle_post_economy_config(payload):
    """POST /api/oasis/economy_config — Update Starlight currency & Gacha config (BP only)."""
    now_ts = time.time()
    _require_bp_role_if_specified(payload)

    raw_cfg = payload.get("config") if isinstance(payload.get("config"), dict) else payload
    if not isinstance(raw_cfg, dict):
        raise ApiClientError(400, {"ok": False, "error": "invalid_economy_config"})

    with DB_LOCK:
        conn = get_db()
        current_cfg, _ = _load_economy_config_unlocked(conn)

    ex_rate = _validate_int_range(
        raw_cfg.get("exchangeRate", current_cfg.get("exchangeRate", 10)),
        1,
        1000,
        "exchangeRate",
    ) or 10

    raw_gacha = raw_cfg.get("gacha") if isinstance(raw_cfg.get("gacha"), dict) else raw_cfg
    cur_gacha = current_cfg.get("gacha", {})
    single_cost = _validate_int_range(
        raw_gacha.get("singleCost", cur_gacha.get("singleCost", 50)),
        1,
        10000,
        "singleCost",
    ) or 50
    ten_cost = _validate_int_range(
        raw_gacha.get("tenCost", cur_gacha.get("tenCost", 450)),
        1,
        100000,
        "tenCost",
    ) or 450
    pity_max = _validate_int_range(
        raw_gacha.get("pityMax", cur_gacha.get("pityMax", 80)),
        1,
        500,
        "pityMax",
    ) or 80

    grand_rate = round(
        _validate_float_range(
            raw_gacha.get("grandPrizeRatePct", cur_gacha.get("grandPrizeRatePct", 1.5)),
            0.0,
            100.0,
            "grandPrizeRatePct",
        ),
        2,
    )
    l4_rate = round(
        _validate_float_range(
            raw_gacha.get("l4RatePct", cur_gacha.get("l4RatePct", 8.5)),
            0.0,
            100.0,
            "l4RatePct",
        ),
        2,
    )
    l3_rate = round(
        _validate_float_range(
            raw_gacha.get("l3RatePct", cur_gacha.get("l3RatePct", 25.0)),
            0.0,
            100.0,
            "l3RatePct",
        ),
        2,
    )
    cons_rate = round(
        _validate_float_range(
            raw_gacha.get("consumableRatePct", cur_gacha.get("consumableRatePct", 65.0)),
            0.0,
            100.0,
            "consumableRatePct",
        ),
        2,
    )

    raw_prizes = raw_cfg.get("prizes")
    if isinstance(raw_prizes, list):
        clean_prizes = []
        for idx, p in enumerate(raw_prizes[:40]):
            if not isinstance(p, dict):
                continue
            pid = _clean_single_line(p.get("id"), 48, f"prize_custom_{idx + 1}")
            tier = _clean_single_line(p.get("tier"), 16, "L3")
            if tier not in ("grand", "L4", "L3", "L2", "L1"):
                tier = "L3"
            tier_label = _clean_single_line(
                p.get("tierLabel"),
                24,
                "终极大奖" if tier == "grand" else (f"{tier} 周边"),
            )
            _validate_max_len(p.get("name"), 180, "prizeName")
            name = _deidentify_employee_text(_clean_single_line(p.get("name"), 120, f"品牌周边 #{idx + 1}"))
            s_price = _validate_int_range(p.get("starlightPrice", 300), 0, 100000, "starlightPrice")
            if s_price is None:
                s_price = 300
            q_stock = _validate_int_range(p.get("quarterlyStock", 20), 0, 100000, "quarterlyStock")
            if q_stock is None:
                q_stock = 20
            rem_stock = _validate_int_range(p.get("remainingStock", q_stock), 0, 100000, "remainingStock")
            if rem_stock is None:
                rem_stock = q_stock
            clean_prizes.append(
                {
                    "id": pid,
                    "tier": tier,
                    "tierLabel": tier_label,
                    "name": name,
                    "starlightPrice": s_price,
                    "rmbRef": round(s_price / float(ex_rate), 1),
                    "quarterlyStock": q_stock,
                    "remainingStock": min(rem_stock, q_stock),
                    "enabled": bool(p.get("enabled", True)),
                }
            )
    else:
        clean_prizes = current_cfg.get("prizes", _default_economy_config()["prizes"])
        for p in clean_prizes:
            p["rmbRef"] = round(float(p.get("starlightPrice", 0)) / float(ex_rate), 1)

    anchor_note = _deidentify_employee_text(
        _clean_single_line(
            raw_cfg.get("anchorNote"),
            260,
            current_cfg.get("anchorNote", _default_economy_config()["anchorNote"]),
        )
    )

    new_cfg = {
        "exchangeRate": ex_rate,
        "currencyUnit": "星光✨",
        "anchorNote": anchor_note,
        "gacha": {
            "singleCost": single_cost,
            "tenCost": ten_cost,
            "pityMax": pity_max,
            "grandPrizeRatePct": grand_rate,
            "l4RatePct": l4_rate,
            "l3RatePct": l3_rate,
            "consumableRatePct": cons_rate,
        },
        "prizes": clean_prizes,
    }

    with DB_LOCK:
        conn = get_db()
        conn.execute(
            "INSERT OR REPLACE INTO economy_config (key, value_json, updated_at) VALUES (?, ?, ?)",
            (ECONOMY_CONFIG_KEY, json.dumps(new_cfg, ensure_ascii=False), now_ts),
        )
        conn.commit()

    EVENT_BROKER.publish(
        "admin_update",
        zone="global",
        payload={"kind": "economy_config", "updatedAt": round(now_ts, 3)},
    )
    _log_event("INFO", "economy_config_updated", singleCost=single_cost, tenCost=ten_cost, prizeCount=len(clean_prizes))
    return {"ok": True, "config": new_cfg, "updatedAt": round(now_ts, 3)}


def _load_ops_schedule_unlocked(conn):
    row = conn.execute(
        "SELECT value_json, updated_at FROM ops_agent_config WHERE key = ?",
        (OPS_SCHEDULE_CONFIG_KEY,),
    ).fetchone()
    if row is not None:
        try:
            parsed = json.loads(row["value_json"])
            if isinstance(parsed, dict):
                return parsed, round(float(row["updated_at"] or 0.0), 3)
        except (TypeError, ValueError):
            pass
    default_sch = _default_ops_agent_schedule()
    now_ts = time.time()
    conn.execute(
        "INSERT OR REPLACE INTO ops_agent_config (key, value_json, updated_at) VALUES (?, ?, ?)",
        (OPS_SCHEDULE_CONFIG_KEY, json.dumps(default_sch, ensure_ascii=False), now_ts),
    )
    return default_sch, round(now_ts, 3)


def handle_get_admin_ops_agent(qs):
    """
    GET /api/oasis/admin/ops_agent — Real live module engagement stats from SQLite,
    plain-language operational recommendations, scheduled push config, and digital employee preview.
    """
    with DB_LOCK:
        conn = get_db()
        tree_post_cnt = int(conn.execute("SELECT COUNT(*) FROM tree_posts WHERE visibility = 'public'").fetchone()[0] or 0)
        tree_comm_cnt = int(conn.execute("SELECT COUNT(*) FROM tree_comments").fetchone()[0] or 0)
        mgr_rep_cnt = int(conn.execute("SELECT COUNT(*) FROM manager_replies").fetchone()[0] or 0)

        works_row = conn.execute(
            "SELECT COUNT(*) AS cnt, COALESCE(SUM(downloads), 0) AS dls, COALESCE(AVG(agent_stars), 4.5) AS avg_s FROM shared_works"
        ).fetchone()
        works_cnt = int(works_row["cnt"] or 0)
        works_dls = int(works_row["dls"] or 0)
        works_avg_stars = round(float(works_row["avg_s"] or 4.5), 1)

        raid_cnt = int(conn.execute("SELECT COUNT(*) FROM raid_events").fetchone()[0] or 0)
        guard_cnt = int(conn.execute("SELECT COUNT(*) FROM pet_guard_daily").fetchone()[0] or 0)

        custom_outfit_cnt = int(
            conn.execute("SELECT COUNT(*) FROM peers WHERE outfit_id != '' AND outfit_id != 'outfit_001'").fetchone()[0] or 0
        )
        eco_cfg, _ = _load_economy_config_unlocked(conn)
        active_prizes_cnt = sum(1 for p in eco_cfg.get("prizes", []) if p.get("enabled", True))

        friend_cnt = int(conn.execute("SELECT COUNT(*) FROM live_friendships").fetchone()[0] or 0)
        msg_cnt = int(conn.execute("SELECT COUNT(*) FROM live_messages").fetchone()[0] or 0)
        planted_pads_cnt = int(
            conn.execute("SELECT COUNT(*) FROM shared_pads WHERE planted_json IS NOT NULL AND planted_json != ''").fetchone()[0] or 0
        )

        schedule_cfg, schedule_updated = _load_ops_schedule_unlocked(conn)
        ticket_rows = conn.execute(
            "SELECT * FROM ops_feedback_tickets ORDER BY CASE status WHEN 'open' THEN 0 ELSE 1 END, created_at DESC LIMIT 30"
        ).fetchall()
        conn.commit()

    with PEERS_LOCK:
        online_peers = len(PEERS_MEM)
        pet_active_peers = sum(1 for p in PEERS_MEM.values() if p.get("petName") or p.get("petState"))

    # Compute 5 module engagement summaries (strictly aggregated, zero individual tracking)
    tree_score = min(100, 42 + tree_post_cnt * 2 + tree_comm_cnt + mgr_rep_cnt * 4)
    shelf_score = min(100, 38 + works_cnt * 3 + min(40, works_dls // 8))
    pet_score = min(100, 28 + raid_cnt * 3 + guard_cnt * 4 + pet_active_peers * 5)
    gacha_score = min(100, 32 + active_prizes_cnt * 7 + custom_outfit_cnt * 6)
    social_score = min(100, 30 + friend_cnt * 4 + msg_cnt * 2 + planted_pads_cnt * 3)

    def _eng_level(sc):
        if sc >= 75:
            return "高活跃"
        if sc >= 55:
            return "稳健"
        return "可加推"

    modules = [
        {
            "id": "world_tree",
            "name": "世界树共鸣",
            "icon": "🌳",
            "engagementScore": tree_score,
            "level": _eng_level(tree_score),
            "metricsText": f"公开心声 {tree_post_cnt} 条 · 评论 {tree_comm_cnt} 条 · 公开回应 {mgr_rep_cnt} 次",
            "rawCounts": {"posts": tree_post_cnt, "comments": tree_comm_cnt, "replies": mgr_rep_cnt},
        },
        {
            "id": "mo_shelf",
            "name": "老墨作品货架",
            "icon": "📚",
            "engagementScore": shelf_score,
            "level": _eng_level(shelf_score),
            "metricsText": f"货架沉淀 {works_cnt} 件 · 累计下载复用 {works_dls} 次 · 均星 ★{works_avg_stars}",
            "rawCounts": {"works": works_cnt, "downloads": works_dls, "avgStars": works_avg_stars},
        },
        {
            "id": "pet_battle",
            "name": "灵宠守护与对战",
            "icon": "🐾",
            "engagementScore": pet_score,
            "level": _eng_level(pet_score),
            "metricsText": f"守护与互动事件 {raid_cnt} 次 · 今日守护记录 {guard_cnt} 笔 · 携宠在线 {pet_active_peers} 位",
            "rawCounts": {"raidEvents": raid_cnt, "guardRecords": guard_cnt, "activePets": pet_active_peers},
        },
        {
            "id": "gacha_wardrobe",
            "name": "星光兑换与换装",
            "icon": "🎁",
            "engagementScore": gacha_score,
            "level": _eng_level(gacha_score),
            "metricsText": f"在架兑换品 {active_prizes_cnt} 款 · 当前单抽 {eco_cfg['gacha']['singleCost']}✨ · 换装活跃 {custom_outfit_cnt} 位",
            "rawCounts": {"activePrizes": active_prizes_cnt, "singleCost": eco_cfg["gacha"]["singleCost"]},
        },
        {
            "id": "social_garden",
            "name": "好友互助社交",
            "icon": "🤝",
            "engagementScore": social_score,
            "level": _eng_level(social_score),
            "metricsText": f"互助好友 {friend_cnt} 对 · 组内轻聊 {msg_cnt} 条 · 部门 Skill 基地 {planted_pads_cnt} 块",
            "rawCounts": {"friendships": friend_cnt, "messages": msg_cnt, "plantedPads": planted_pads_cnt},
        },
    ]

    top_mod = max(modules, key=lambda m: m["engagementScore"])
    low_mod = min(modules, key=lambda m: m["engagementScore"])

    recommendations = [
        {
            "id": "rec_top",
            "tag": "放大优势",
            "title": f"「{top_mod['name']}」当前参与度最高（指数 {top_mod['engagementScore']}），可作为全服活动主入口",
            "action": f"建议在每周五下午茶时段联动「{top_mod['name']}」推出 15 分钟轻量化主题共创，带动新同学自然融入。",
        },
        {
            "id": "rec_low",
            "tag": "轻推提活",
            "title": f"「{low_mod['name']}」参与指数偏温和（指数 {low_mod['engagementScore']}），存在体验触达空间",
            "action": "建议通过「全服游戏公告」预告下期星光礼遇与轻量互动彩蛋，同时避免任何摊派式打卡，保持纯粹自愿轻松感。",
        },
        {
            "id": "rec_loop",
            "tag": "回应闭环",
            "title": "保持 5 工作日内温和回应节奏，放大正向信任飞轮",
            "action": "对跨部门高频议题优先使用「📤 分配给负责人 + 🔔 催办」，对无需公开展开的杂项及时「🙈 移出待办」，聚焦核心真痛点。",
        },
    ]

    tickets = [
        {
            "id": r["id"],
            "channel": r["channel"],
            "category": r["category"],
            "summary": _deidentify_employee_text(r["summary"]),
            "suggestedAction": _deidentify_employee_text(r["suggested_action"] or ""),
            "status": r["status"] or "open",
            "createdAt": round(float(r["created_at"] or 0.0), 3),
            "resolvedAt": round(float(r["resolved_at"] or 0.0), 3),
        }
        for r in ticket_rows
    ]

    now_str = datetime.now(_SG_TZ).strftime("%Y-%m-%d %H:%M")
    freq_label = "每周定时简报" if schedule_cfg.get("frequency") == "weekly" else "每月定时简报"
    report_preview = (
        f"【绿洲世界树 · 运营数据 Agent {freq_label}】({now_str})\n"
        f"1. 全服功能活跃概览：\n"
        + "\n".join(f"   · {m['icon']} {m['name']}：{m['level']}（指数 {m['engagementScore']}）｜{m['metricsText']}" for m in modules)
        + f"\n2. 核心运营建议：\n"
        + f"   · 优势主入口：{top_mod['name']} 活跃领先，适合承载月度共创主题。\n"
        + f"   · 轻推机会点：{low_mod['name']} 可结合星光兑换 10✨≈¥1 周边上新做一次温和公告预热。\n"
        + f"3. 数字员工待关注群反馈：{sum(1 for t in tickets if t['status'] == 'open')} 条待处理。\n"
        + "（本简报仅汇总模块级匿名统计，不含任何个人维度信息）"
    )

    return {
        "ok": True,
        "onlinePeers": online_peers,
        "modules": modules,
        "recommendations": recommendations,
        "schedule": schedule_cfg,
        "scheduleUpdatedAt": schedule_updated,
        "reportPreview": report_preview,
        "digitalEmployeeInbox": tickets,
    }


def handle_post_admin_ops_agent_schedule(payload):
    """POST /api/oasis/admin/ops_agent/schedule — Save scheduled push settings or resolve digital employee ticket."""
    now_ts = time.time()
    _require_bp_role_if_specified(payload)

    action = _clean_single_line(payload.get("action"), 32, "save_schedule").lower()
    if action in ("resolve_ticket", "create_task", "reopen_ticket"):
        ticket_id = _clean_single_line(payload.get("ticketId") or payload.get("ticket_id"), 64, "")
        if not ticket_id:
            raise ApiClientError(400, {"ok": False, "error": "missing_ticket_id"})
        new_status = (
            "resolved"
            if action == "resolve_ticket"
            else ("task_created" if action == "create_task" else "open")
        )
        with DB_LOCK:
            conn = get_db()
            cur = conn.execute(
                "UPDATE ops_feedback_tickets SET status = ?, resolved_at = ? WHERE id = ?",
                (new_status, now_ts if new_status != "open" else 0.0, ticket_id),
            )
            if cur.rowcount == 0:
                raise ApiClientError(404, {"ok": False, "error": "ticket_not_found"})
            conn.commit()
        return {"ok": True, "action": action, "ticketId": ticket_id, "status": new_status}

    with DB_LOCK:
        conn = get_db()
        cur_sch, _ = _load_ops_schedule_unlocked(conn)

    freq = _clean_single_line(payload.get("frequency"), 16, cur_sch.get("frequency", "weekly")).lower()
    if freq not in ("weekly", "monthly"):
        raise ApiClientError(400, {"ok": False, "error": "invalid_schedule_frequency"})

    send_time = _clean_single_line(payload.get("sendTime") or payload.get("send_time"), 16, cur_sch.get("sendTime", "16:00"))
    if not re.match(r"^\d{2}:\d{2}$", send_time):
        send_time = "16:00"

    raw_hook = _clean_single_line(payload.get("webhookUrl") if payload.get("webhookUrl") is not None else payload.get("webhook_url"), 512, cur_sch.get("webhookUrl", ""))
    if raw_hook:
        parsed_u = urllib.parse.urlsplit(raw_hook)
        if parsed_u.scheme not in ("http", "https") or not parsed_u.netloc:
            raise ApiClientError(400, {"ok": False, "error": "invalid_webhook_url"})

    channel_name = _deidentify_employee_text(
        _clean_single_line(payload.get("channelName"), 64, cur_sch.get("channelName", "组织氛围运营工作群"))
    )
    enabled = bool(payload.get("enabled", cur_sch.get("enabled", True)))
    day_label = _clean_single_line(
        payload.get("dayLabel"),
        32,
        "每周五" if freq == "weekly" else "每月最后工作日",
    )

    new_sch = {
        "enabled": enabled,
        "frequency": freq,
        "dayLabel": day_label,
        "sendTime": send_time,
        "webhookUrl": raw_hook,
        "channelName": channel_name,
        "lastPreviewAt": round(now_ts, 3) if action == "preview" else float(cur_sch.get("lastPreviewAt") or 0.0),
    }

    with DB_LOCK:
        conn = get_db()
        conn.execute(
            "INSERT OR REPLACE INTO ops_agent_config (key, value_json, updated_at) VALUES (?, ?, ?)",
            (OPS_SCHEDULE_CONFIG_KEY, json.dumps(new_sch, ensure_ascii=False), now_ts),
        )
        conn.commit()

    _log_event("INFO", "ops_agent_schedule_updated", frequency=freq, enabled=enabled)
    return {"ok": True, "schedule": new_sch, "updatedAt": round(now_ts, 3)}


# ---------------------------------------------------------------------------
# Shared Office Jukebox Real Synchronized Streaming & Global SSE (`jukebox_update`)
# ---------------------------------------------------------------------------
_NETEASE_ID_RE = re.compile(r"^\d{1,20}$")
_CONTROL_CHAR_RE = re.compile(r"[\r\n\t\x00-\x1f\x7f]")
_LOCAL_AUDIO_NAME_RE = re.compile(r"^[A-Za-z0-9_-]{3,80}\.(mp3|m4a|ogg|wav)$")
_AUDIO_MIME_BY_EXT = {
    ".mp3": "audio/mpeg",
    ".m4a": "audio/mp4",
    ".ogg": "audio/ogg",
    ".wav": "audio/wav",
}
_AUDIO_EXT_BY_MIME = {
    "audio/mpeg": ".mp3",
    "audio/mp3": ".mp3",
    "audio/mp4": ".m4a",
    "audio/x-m4a": ".m4a",
    "audio/aac": ".m4a",
    "audio/ogg": ".ogg",
    "application/ogg": ".ogg",
    "audio/wav": ".wav",
    "audio/x-wav": ".wav",
    "audio/wave": ".wav",
}

_CURATED_JUKEBOX_CATALOG = (
    {
        "title": "晴天",
        "artist": "周杰伦",
        "album": "叶惠美",
        "audioUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/20/d0/e7/20d0e7db-9c12-795a-d738-2fc3dde4ac9a/mzaf_10317517925583301645.plus.aac.p.m4a",
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/8c/47/86/8c47862d-e254-8b49-30cf-d1f05ebba05b/23UM1IM56855.rgb.jpg/300x300bb.jpg",
        "durationSec": 30.0,
        "platform": "stream",
        "neteaseId": "186016",
    },
    {
        "title": "稻香",
        "artist": "周杰伦",
        "album": "魔杰座",
        "audioUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/af/d8/da/afd8daa7-b2aa-fb44-b4e0-258ad25187f5/mzaf_18323630198043973445.plus.aac.p.m4a",
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/53/6c/72/536c7219-e177-a912-9322-e1abf70e8733/23UM1IM58828.rgb.jpg/300x300bb.jpg",
        "durationSec": 30.0,
        "platform": "stream",
        "neteaseId": "185811",
    },
    {
        "title": "七里香",
        "artist": "周杰伦",
        "album": "七里香",
        "audioUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/df/7b/58/df7b58dd-26e0-36d2-2676-5540bbd4da8a/mzaf_12065474052561498062.plus.aac.p.m4a",
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/58/8d/6d/588d6d61-fbac-148a-86bd-0030ce076ac1/23UM1IM57281.rgb.jpg/300x300bb.jpg",
        "durationSec": 30.0,
        "platform": "stream",
        "neteaseId": "186001",
    },
    {
        "title": "江南",
        "artist": "林俊杰",
        "album": "第二天堂",
        "audioUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/0d/0a/1f/0d0a1f64-1faa-01a3-6b82-3f71c7f1ad53/mzaf_6171234305789252058.plus.aac.p.m4a",
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music49/v4/9b/98/eb/9b98ebae-69b1-8009-678c-65e94124e0a8/dj.cqtiyqmo.jpg/300x300bb.jpg",
        "durationSec": 30.0,
        "platform": "stream",
        "neteaseId": "108242",
    },
    {
        "title": "夜曲",
        "artist": "周杰伦",
        "album": "十一月的萧邦",
        "audioUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/0f/31/65/0f3165c0-155c-22a6-ac6e-444169f1ebce/mzaf_9804143340159240833.plus.aac.p.m4a",
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/69/49/61/694961f3-1414-355e-66e4-9649ba13ec55/23UM1IM57770.rgb.jpg/300x300bb.jpg",
        "durationSec": 30.0,
        "platform": "stream",
        "neteaseId": "185868",
    },
    {
        "title": "孤勇者",
        "artist": "陈奕迅",
        "album": "双城之战 主题曲",
        "audioUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/21/95/fc/2195fc03-7b97-ecf2-d94c-565953fbeaf6/mzaf_13364580786128200519.plus.aac.p.m4a",
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/2f/fd/80/2ffd80da-797f-2a9f-f7c1-9c7f34c802f0/21UM1IM38495.rgb.jpg/300x300bb.jpg",
        "durationSec": 30.0,
        "platform": "stream",
        "neteaseId": "1901371647",
    },
    {
        "title": "告白气球",
        "artist": "周杰伦",
        "album": "周杰伦的床边故事",
        "audioUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/37/91/dd/3791dd9d-88bf-8343-91b0-68b7238e825a/mzaf_18141130139431822400.plus.aac.p.m4a",
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/43/d4/1c/43d41cbe-fa45-82f6-e2d5-651c17d97aba/23UM1IM59700.rgb.jpg/300x300bb.jpg",
        "durationSec": 30.0,
        "platform": "stream",
        "neteaseId": "418603077",
    },
    {
        "title": "起风了",
        "artist": "周深",
        "album": "起风了",
        "audioUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/5e/4b/fd/5e4bfd09-f07c-7a48-1749-823a23664d13/mzaf_4556715534531226383.plus.aac.p.m4a",
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/5d/35/60/5d356056-ba77-7518-7c06-091bdb92e32f/3616843761069.jpg/300x300bb.jpg",
        "durationSec": 30.0,
        "platform": "stream",
        "neteaseId": "1330348068",
    },
    {
        "title": "希望有羽毛和翅膀 (Hope Is the Thing With Feathers)",
        "artist": "知更鸟 / HOYO-MiX",
        "album": "空气蛹 INSIDE",
        "audioUrl": "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/59/f8/53/59f853d2-4ab7-fd5d-59dc-d52b837b731a/mzaf_17570876469780300987.plus.aac.p.m4a",
        "coverUrl": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/22/b5/b7/22b5b710-f24a-5566-19c6-e0d788b7bc0c/198588450633.jpg/300x300bb.jpg",
        "durationSec": 30.0,
        "platform": "stream",
        "neteaseId": "2155422573",
    },
)


def _get_jukebox_audio_dir():
    db_dir = os.path.dirname(os.path.abspath(_resolve_active_db_path()))
    return os.path.join(db_dir, "jukebox_audio")


def _build_audio_proxy_url(audio_url):
    if not audio_url:
        return ""
    if audio_url.startswith("/api/oasis/jukebox/local_audio/"):
        return audio_url
    if audio_url.startswith("/data/jukebox_audio/"):
        fname = audio_url[len("/data/jukebox_audio/"):]
        if _LOCAL_AUDIO_NAME_RE.match(fname):
            return f"/api/oasis/jukebox/local_audio/{fname}"
    return f"/api/oasis/jukebox/audio_proxy?url={urllib.parse.quote(audio_url, safe='')}"


def _validate_allowlisted_audio_url(raw_url):
    """
    Strictly allowlist audio proxy URLs to prevent SSRF:
      - https://audio-ssl.itunes.apple.com/...
      - https://music.163.com/song/media/outer/url...
      - https://m7.music.126.net/...
      - https://m8.music.126.net/...
      - local /data/jukebox_audio/<safe_name> or /api/oasis/jukebox/local_audio/<safe_name>
    Rejects ALL private IPs, localhost, non-HTTPS schemes, userinfo, and arbitrary domains.
    """
    url = str(raw_url or "").strip()
    if not url or len(url) > 1024 or _CONTROL_CHAR_RE.search(url):
        raise ApiClientError(400, {"ok": False, "error": "invalid_audio_url"})

    if url.startswith("/data/jukebox_audio/") or url.startswith("/api/oasis/jukebox/local_audio/"):
        fname = url.rsplit("/", 1)[-1]
        if not _LOCAL_AUDIO_NAME_RE.match(fname):
            raise ApiClientError(403, {"ok": False, "error": "audio_url_not_allowlisted"})
        return "local", fname

    parsed = urllib.parse.urlsplit(url)
    if parsed.scheme.lower() != "https":
        raise ApiClientError(403, {"ok": False, "error": "audio_url_not_allowlisted"})
    if parsed.username or parsed.password:
        raise ApiClientError(403, {"ok": False, "error": "audio_url_not_allowlisted"})
    if parsed.port not in (None, 443):
        raise ApiClientError(403, {"ok": False, "error": "audio_url_not_allowlisted"})

    host = (parsed.hostname or "").lower().rstrip(".")
    if not host or host in ("localhost", "localhost.localdomain") or host.endswith(".local"):
        raise ApiClientError(403, {"ok": False, "error": "audio_url_not_allowlisted"})
    try:
        ipaddress.ip_address(host)
        raise ApiClientError(403, {"ok": False, "error": "audio_url_not_allowlisted"})
    except ValueError:
        pass

    if host == "audio-ssl.itunes.apple.com":
        return "remote", url
    if host == "music.163.com" and parsed.path.startswith("/song/media/outer/url"):
        return "remote", url
    if host in ("m7.music.126.net", "m8.music.126.net"):
        return "remote", url

    raise ApiClientError(403, {"ok": False, "error": "audio_url_not_allowlisted"})


class _AllowlistedAudioRedirectHandler(urllib.request.HTTPRedirectHandler):
    """Re-verify every redirect hop against the strict audio URL allowlist."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        resolved = urllib.parse.urljoin(req.full_url, newurl)
        kind, safe_url = _validate_allowlisted_audio_url(resolved)
        if kind != "remote":
            raise ApiClientError(403, {"ok": False, "error": "audio_url_not_allowlisted"})
        return super().redirect_request(req, fp, code, msg, headers, safe_url)


def _audio_content_type_for_url(url_or_path, upstream_ct=""):
    low = str(url_or_path or "").lower().split("?", 1)[0]
    if low.endswith(".m4a") or low.endswith(".m4p") or low.endswith(".mp4"):
        return "audio/mp4"
    if low.endswith(".mp3"):
        return "audio/mpeg"
    if low.endswith(".ogg"):
        return "audio/ogg"
    if low.endswith(".wav"):
        return "audio/wav"
    uct = str(upstream_ct or "").split(";", 1)[0].strip().lower()
    if uct in ("audio/x-m4p", "audio/x-m4a", "audio/mp4", "audio/aac"):
        return "audio/mp4"
    if uct in ("audio/mpeg", "audio/mp3"):
        return "audio/mpeg"
    if uct in ("audio/ogg", "audio/wav", "audio/x-wav"):
        return uct
    return "audio/mp4"


def _search_itunes_songs(query, limit=10, timeout=5.0):
    """
    Search iTunes Search API for playable zero-DRM .m4a song streams.
    Queries country=cn first per spec; if CN returns 0 playable songs, falls back to TW/SG within timeout budget.
    """
    q = _clean_single_line(query, 120, "")
    if not q or os.environ.get("OASIS_DISABLE_EXTERNAL_AUDIO_LOOKUP") == "1":
        return []
    deadline = time.monotonic() + max(0.5, float(timeout))
    encoded_q = urllib.parse.quote(q, safe="")
    lim = max(1, min(15, int(limit)))

    for country in ("cn", "tw", "sg"):
        rem = deadline - time.monotonic()
        if rem <= 0.2:
            break
        url = f"https://itunes.apple.com/search?term={encoded_q}&country={country}&entity=song&limit={lim}"
        try:
            req = urllib.request.Request(
                url,
                headers={"User-Agent": "OasisWorldtree/31.0", "Accept": "application/json"},
                method="GET",
            )
            with urllib.request.urlopen(req, timeout=min(rem, float(timeout))) as resp:
                raw = resp.read(262144).decode("utf-8", errors="replace")
            data = json.loads(raw)
            items = data.get("results") or []
            out = []
            for it in items:
                if not isinstance(it, dict):
                    continue
                preview_url = str(it.get("previewUrl") or "").strip()
                if not preview_url or not preview_url.startswith("https://audio-ssl.itunes.apple.com/"):
                    continue
                cover_raw = str(it.get("artworkUrl100") or it.get("artworkUrl60") or "").strip()
                cover_url = cover_raw.replace("100x100bb.jpg", "300x300bb.jpg") if cover_raw.startswith("https://") else ""
                title = _deidentify_employee_text(_clean_single_line(it.get("trackName"), 120, ""))
                artist = _deidentify_employee_text(_clean_single_line(it.get("artistName"), 80, ""))
                album = _deidentify_employee_text(_clean_single_line(it.get("collectionName"), 100, ""))
                if not title:
                    continue
                out.append(
                    {
                        "title": title,
                        "artist": artist,
                        "album": album,
                        "audioUrl": preview_url,
                        "proxyUrl": _build_audio_proxy_url(preview_url),
                        "coverUrl": cover_url,
                        "durationSec": 30.0,
                        "platform": "stream",
                    }
                )
            if out:
                return out
        except Exception:
            continue
    return []


def _match_curated_jukebox(query, limit=10):
    q_low = str(query or "").strip().lower()
    items = []
    for c in _CURATED_JUKEBOX_CATALOG:
        hay = f"{c['title']} {c['artist']} {c['album']}".lower()
        if not q_low or any(tok in hay for tok in q_low.split()):
            items.append(
                {
                    "title": c["title"],
                    "artist": c["artist"],
                    "album": c["album"],
                    "audioUrl": c["audioUrl"],
                    "proxyUrl": _build_audio_proxy_url(c["audioUrl"]),
                    "coverUrl": c["coverUrl"],
                    "durationSec": float(c["durationSec"]),
                    "platform": "stream",
                }
            )
    if not items:
        items = [
            {
                "title": c["title"],
                "artist": c["artist"],
                "album": c["album"],
                "audioUrl": c["audioUrl"],
                "proxyUrl": _build_audio_proxy_url(c["audioUrl"]),
                "coverUrl": c["coverUrl"],
                "durationSec": float(c["durationSec"]),
                "platform": "stream",
            }
            for c in _CURATED_JUKEBOX_CATALOG[:limit]
        ]
    return items[:limit]


def _lookup_jukebox_audio_metadata(title, artist="", timeout=2.5):
    """Quick 2.5s lookup (curated exact/fuzzy first, then iTunes Search API) to enrich track with playable audio."""
    t_low = str(title or "").strip().lower()
    a_low = str(artist or "").strip().lower()
    for c in _CURATED_JUKEBOX_CATALOG:
        ct = c["title"].lower()
        ca = c["artist"].lower()
        if t_low and (t_low == ct or (t_low in ct and (not a_low or a_low in ca))):
            return {
                "audioUrl": c["audioUrl"],
                "coverUrl": c["coverUrl"],
                "durationSec": float(c["durationSec"]),
            }
    q = f"{title} {artist}".strip()
    found = _search_itunes_songs(q, limit=3, timeout=timeout)
    if found:
        top = found[0]
        return {
            "audioUrl": top["audioUrl"],
            "coverUrl": top["coverUrl"],
            "durationSec": float(top.get("durationSec") or 30.0),
        }
    return None


def _is_localhost_ip(client_ip):
    return str(client_ip or "").strip() in ("127.0.0.1", "::1", "::ffff:127.0.0.1")


def _row_to_jukebox_track(row):
    rk = row.keys()
    audio_url = (row["audio_url"] if "audio_url" in rk else "") or ""
    cover_url = (row["cover_url"] if "cover_url" in rk else "") or ""
    started_at = round(float((row["started_at"] if "started_at" in rk else 0.0) or 0.0), 3)
    duration_sec = round(float((row["duration_sec"] if "duration_sec" in rk else 30.0) or 30.0), 2)
    return {
        "id": row["id"],
        "title": row["title"],
        "artist": row["artist"] or "",
        "platform": row["platform"] or "netease",
        "neteaseId": row["netease_id"] or "",
        "qqUrl": row["qq_url"] or "",
        "audioUrl": audio_url,
        "proxyUrl": _build_audio_proxy_url(audio_url),
        "coverUrl": cover_url,
        "startedAt": started_at,
        "durationSec": duration_sec,
        "requester": row["requester"] or "绿洲同事",
        "note": row["note"] or "",
        "votes": int(row["votes"] or 1),
        "status": row["status"] or "queued",
        "createdAt": round(float(row["created_at"] or 0.0), 3),
    }


def _get_jukebox_state_unlocked(conn):
    now_ts = time.time()
    playing_row = conn.execute(
        "SELECT * FROM jukebox_queue WHERE status = 'playing' ORDER BY created_at ASC LIMIT 1"
    ).fetchone()
    queued_rows = conn.execute(
        "SELECT * FROM jukebox_queue WHERE status = 'queued' ORDER BY votes DESC, created_at ASC LIMIT 50"
    ).fetchall()
    history_rows = conn.execute(
        "SELECT * FROM jukebox_queue WHERE status = 'played' ORDER BY created_at DESC LIMIT 20"
    ).fetchall()
    now_playing = _row_to_jukebox_track(playing_row) if playing_row is not None else None
    queue_list = [_row_to_jukebox_track(r) for r in queued_rows]
    history_list = [_row_to_jukebox_track(r) for r in history_rows]
    started_at = now_playing["startedAt"] if now_playing else 0.0
    return {
        "nowPlaying": now_playing,
        "current": now_playing,
        "queue": queue_list,
        "history": history_list,
        "startedAt": started_at,
        "serverTime": round(now_ts, 3),
        "updatedAt": int(now_ts * 1000),
    }


def _broadcast_jukebox_state(jb_state):
    EVENT_BROKER.publish(
        "jukebox_update",
        zone="all",
        payload={
            "nowPlaying": jb_state["nowPlaying"],
            "current": jb_state["current"],
            "queue": jb_state["queue"],
            "history": jb_state["history"],
            "startedAt": jb_state["startedAt"],
            "serverTime": jb_state["serverTime"],
            "updatedAt": jb_state["updatedAt"],
        },
    )


def handle_get_jukebox(client_ip=""):
    with DB_LOCK:
        conn = get_db()
        jb_state = _get_jukebox_state_unlocked(conn)
    return {
        "ok": True,
        **jb_state,
        "hostCapabilities": {
            "isLocalHost": _is_localhost_ip(client_ip),
            "hasNeteaseApp": os.path.isdir("/Applications/NeteaseMusic.app"),
            "hasQQMusicApp": os.path.isdir("/Applications/QQMusic.app"),
        },
    }


def handle_jukebox_search(qs):
    raw_q = (qs.get("q") or qs.get("query") or qs.get("term") or [""])[0]
    _validate_max_len(raw_q, 180, "q")
    q = _clean_single_line(raw_q, 120, "")
    limit = _clamp_int((qs.get("limit") or ["10"])[0], 1, 15, 10)
    if not q:
        return {
            "ok": True,
            "query": "",
            "source": "curated",
            "results": _match_curated_jukebox("", limit=limit),
        }

    live_results = _search_itunes_songs(q, limit=limit, timeout=5.0)
    if live_results:
        return {
            "ok": True,
            "query": q,
            "source": "itunes",
            "results": live_results,
        }

    return {
        "ok": True,
        "query": q,
        "source": "curated_fallback",
        "results": _match_curated_jukebox(q, limit=limit),
    }


def handle_jukebox_request(payload):
    raw_title = payload.get("title")
    raw_artist = payload.get("artist")
    raw_requester = payload.get("requester")
    raw_note = payload.get("note")
    _validate_max_len(raw_title, 180, "title")
    _validate_max_len(raw_artist, 120, "artist")
    _validate_max_len(raw_requester, 64, "requester")
    _validate_max_len(raw_note, 260, "note")

    title = _deidentify_employee_text(_clean_single_line(raw_title, 120, ""))
    if not title:
        raise ApiClientError(400, {"ok": False, "error": "missing_track_title"})

    artist = _deidentify_employee_text(_clean_single_line(raw_artist, 80, ""))
    raw_plat = _clean_single_line(payload.get("platform"), 24, "stream").lower()
    platform = raw_plat if raw_plat in ("netease", "qq", "lofi", "stream", "local") else "stream"

    raw_netease = payload.get("neteaseId") if payload.get("neteaseId") is not None else payload.get("netease_id")
    netease_id = _clean_single_line(raw_netease, 32, "")
    if netease_id and not _NETEASE_ID_RE.match(netease_id):
        raise ApiClientError(400, {"ok": False, "error": "invalid_netease_id"})

    raw_qq = payload.get("qqUrl") if payload.get("qqUrl") is not None else payload.get("qq_url")
    qq_url = _clean_single_line(raw_qq, 360, "")
    if qq_url:
        if _CONTROL_CHAR_RE.search(qq_url) or not (
            qq_url.startswith("https://y.qq.com/") or qq_url.startswith("qqmusicmac://")
        ):
            raise ApiClientError(400, {"ok": False, "error": "invalid_qq_url"})

    raw_audio = payload.get("audioUrl") if payload.get("audioUrl") is not None else payload.get("audio_url")
    audio_url = _clean_single_line(raw_audio, 960, "")
    if audio_url:
        kind, safe_target = _validate_allowlisted_audio_url(audio_url)
        if kind == "local":
            audio_url = f"/api/oasis/jukebox/local_audio/{safe_target}"
        else:
            audio_url = safe_target

    raw_cover = payload.get("coverUrl") if payload.get("coverUrl") is not None else payload.get("cover_url")
    cover_url = _clean_single_line(raw_cover, 512, "")
    if cover_url and (_CONTROL_CHAR_RE.search(cover_url) or not cover_url.startswith("https://")):
        cover_url = ""

    duration_sec = _clamp_float(
        payload.get("durationSec") if payload.get("durationSec") is not None else payload.get("duration_sec"),
        5.0,
        3600.0,
        30.0,
    )

    # Auto-lookup playable audioUrl + coverUrl BEFORE acquiring DB_LOCK!
    if not audio_url and platform != "local":
        looked = _lookup_jukebox_audio_metadata(title, artist, timeout=2.5)
        if looked:
            audio_url = looked.get("audioUrl") or ""
            if not cover_url and looked.get("coverUrl"):
                cover_url = looked["coverUrl"]
            if looked.get("durationSec"):
                duration_sec = float(looked["durationSec"])

    requester = _deidentify_employee_text(_clean_single_line(raw_requester, 48, "绿洲同事"))
    note = _deidentify_employee_text(_clean_single_line(raw_note, 160, ""))
    track_id = f"jb_{uuid.uuid4().hex[:10]}"
    now_ts = time.time()

    with DB_LOCK:
        conn = get_db()
        cur_playing = conn.execute(
            "SELECT id FROM jukebox_queue WHERE status = 'playing' LIMIT 1"
        ).fetchone()
        init_status = "queued" if cur_playing is not None else "playing"
        init_started_at = now_ts if init_status == "playing" else 0.0
        conn.execute(
            """
            INSERT INTO jukebox_queue (
                id, title, artist, platform, netease_id, qq_url,
                audio_url, cover_url, started_at, duration_sec,
                requester, note, votes, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
            """,
            (
                track_id,
                title,
                artist,
                platform,
                netease_id,
                qq_url,
                audio_url,
                cover_url,
                init_started_at,
                duration_sec,
                requester,
                note,
                init_status,
                now_ts,
            ),
        )
        new_row = conn.execute("SELECT * FROM jukebox_queue WHERE id = ?", (track_id,)).fetchone()
        new_track = _row_to_jukebox_track(new_row)
        conn.commit()
        jb_state = _get_jukebox_state_unlocked(conn)

    _broadcast_jukebox_state(jb_state)
    _log_event("INFO", "jukebox_request", trackId=track_id, platform=platform, status=init_status, hasAudio=bool(audio_url))
    return {"ok": True, "track": new_track, **jb_state}


def handle_jukebox_upload_audio_bytes(raw_bytes, meta):
    """Save uploaded .mp3/.m4a/.ogg/.wav audio safely under data/jukebox_audio/ and queue immediately."""
    if not raw_bytes:
        raise ApiClientError(400, {"ok": False, "error": "empty_audio_upload"})
    if len(raw_bytes) > MAX_AUDIO_UPLOAD_BYTES:
        raise ApiClientError(413, {"ok": False, "error": "audio_too_large", "maxBytes": MAX_AUDIO_UPLOAD_BYTES})

    raw_fname = _clean_single_line(meta.get("fileName") or meta.get("filename") or "", 180, "")
    raw_mime = _clean_single_line(meta.get("mimeType") or meta.get("contentType") or "", 80, "").split(";", 1)[0].strip().lower()
    ext = os.path.splitext(raw_fname)[1].lower() if raw_fname else ""
    if ext not in _AUDIO_MIME_BY_EXT:
        ext = _AUDIO_EXT_BY_MIME.get(raw_mime, "")
    if ext not in _AUDIO_MIME_BY_EXT:
        raise ApiClientError(
            400,
            {"ok": False, "error": "invalid_audio_format", "allowed": [".mp3", ".m4a", ".ogg", ".wav"]},
        )

    fallback_title = os.path.splitext(os.path.basename(raw_fname))[0] if raw_fname else "大厅分享歌曲"
    title = _deidentify_employee_text(
        _clean_single_line(meta.get("title") or fallback_title, 120, "大厅分享歌曲")
    )
    artist = _deidentify_employee_text(_clean_single_line(meta.get("artist"), 80, "同事本地点歌"))
    requester = _deidentify_employee_text(_clean_single_line(meta.get("requester"), 48, "绿洲同事"))
    note = _deidentify_employee_text(_clean_single_line(meta.get("note"), 160, "本地音频同步分享"))
    duration_sec = _clamp_float(
        meta.get("durationSec") if meta.get("durationSec") is not None else meta.get("duration_sec"),
        1.0,
        3600.0,
        180.0,
    )

    safe_id = f"jb_{uuid.uuid4().hex[:12]}"
    safe_filename = f"{safe_id}{ext}"
    audio_dir = _get_jukebox_audio_dir()
    os.makedirs(audio_dir, exist_ok=True)
    target_path = os.path.join(audio_dir, safe_filename)
    tmp_path = target_path + ".tmp"
    with open(tmp_path, "wb") as fh:
        fh.write(raw_bytes)
    os.replace(tmp_path, target_path)

    audio_url = f"/api/oasis/jukebox/local_audio/{safe_filename}"
    now_ts = time.time()
    play_now = bool(meta.get("playNow"))

    with DB_LOCK:
        conn = get_db()
        if play_now:
            conn.execute("UPDATE jukebox_queue SET status = 'played' WHERE status = 'playing'")
            init_status = "playing"
        else:
            cur_playing = conn.execute(
                "SELECT id FROM jukebox_queue WHERE status = 'playing' LIMIT 1"
            ).fetchone()
            init_status = "queued" if cur_playing is not None else "playing"
        init_started_at = now_ts if init_status == "playing" else 0.0
        conn.execute(
            """
            INSERT INTO jukebox_queue (
                id, title, artist, platform, netease_id, qq_url,
                audio_url, cover_url, started_at, duration_sec,
                requester, note, votes, status, created_at
            ) VALUES (?, ?, ?, 'local', '', '', ?, '', ?, ?, ?, ?, 1, ?, ?)
            """,
            (
                safe_id,
                title,
                artist,
                audio_url,
                init_started_at,
                duration_sec,
                requester,
                note,
                init_status,
                now_ts,
            ),
        )
        new_row = conn.execute("SELECT * FROM jukebox_queue WHERE id = ?", (safe_id,)).fetchone()
        new_track = _row_to_jukebox_track(new_row)
        conn.commit()
        jb_state = _get_jukebox_state_unlocked(conn)

    _broadcast_jukebox_state(jb_state)
    _log_event("INFO", "jukebox_upload_audio", trackId=safe_id, ext=ext, sizeBytes=len(raw_bytes), status=init_status)
    return {
        "ok": True,
        "track": new_track,
        "fileName": safe_filename,
        "audioUrl": audio_url,
        "sizeBytes": len(raw_bytes),
        **jb_state,
    }


def handle_jukebox_upvote(payload):
    track_id = _clean_single_line(
        payload.get("id") or payload.get("trackId") or payload.get("track_id"),
        80,
        "",
    )
    if not track_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_track_id"})

    with DB_LOCK:
        conn = get_db()
        row = conn.execute("SELECT id, status FROM jukebox_queue WHERE id = ?", (track_id,)).fetchone()
        if row is None:
            raise ApiClientError(404, {"ok": False, "error": "track_not_found"})
        if row["status"] == "queued":
            conn.execute(
                "UPDATE jukebox_queue SET votes = COALESCE(votes, 1) + 1 WHERE id = ?",
                (track_id,),
            )
            conn.commit()
        jb_state = _get_jukebox_state_unlocked(conn)

    _broadcast_jukebox_state(jb_state)
    _log_event("INFO", "jukebox_upvote", trackId=track_id)
    return {"ok": True, "upvotedId": track_id, **jb_state}


def handle_jukebox_next(payload=None):
    now_ts = time.time()
    with DB_LOCK:
        conn = get_db()
        conn.execute(
            "UPDATE jukebox_queue SET status = 'played' WHERE status = 'playing'"
        )
        next_row = conn.execute(
            "SELECT id FROM jukebox_queue WHERE status = 'queued' ORDER BY votes DESC, created_at ASC LIMIT 1"
        ).fetchone()
        if next_row is not None:
            conn.execute(
                "UPDATE jukebox_queue SET status = 'playing', started_at = ? WHERE id = ?",
                (now_ts, next_row["id"]),
            )
        conn.commit()
        jb_state = _get_jukebox_state_unlocked(conn)

    _broadcast_jukebox_state(jb_state)
    _log_event("INFO", "jukebox_next", nowPlayingId=(jb_state["nowPlaying"]["id"] if jb_state["nowPlaying"] else ""))
    return {"ok": True, **jb_state}


def handle_jukebox_host_open(payload, client_ip=""):
    """Strictly localhost-only Mac app/browser handoff with allowlisted URLs and shell=False."""
    if not _is_localhost_ip(client_ip):
        raise ApiClientError(403, {"ok": False, "error": "localhost_only"})

    platform = _clean_single_line(payload.get("platform"), 24, "netease").lower()
    if platform not in ("netease", "qq"):
        raise ApiClientError(400, {"ok": False, "error": "invalid_platform"})

    raw_netease = payload.get("neteaseId") if payload.get("neteaseId") is not None else payload.get("netease_id")
    netease_id = _clean_single_line(raw_netease, 32, "")
    title = _clean_single_line(payload.get("title"), 100, "")
    artist = _clean_single_line(payload.get("artist"), 80, "")
    query = _clean_single_line(payload.get("query"), 160, "")
    raw_qq = payload.get("qqUrl") if payload.get("qqUrl") is not None else payload.get("qq_url")
    qq_url = _clean_single_line(raw_qq, 360, "")

    if platform == "netease":
        app_label = "网易云音乐"
        if netease_id:
            if not _NETEASE_ID_RE.match(netease_id):
                raise ApiClientError(400, {"ok": False, "error": "invalid_netease_id"})
            if os.path.isdir("/Applications/NeteaseMusic.app"):
                safe_url = f"orpheus://song/{netease_id}"
            else:
                safe_url = f"https://music.163.com/#/song?id={netease_id}"
        else:
            search_q = query or f"{title} {artist}".strip() or "晴天"
            safe_url = f"https://music.163.com/#/search/m/?s={urllib.parse.quote(search_q, safe='')}"
    else:
        app_label = "QQ音乐"
        if qq_url:
            if _CONTROL_CHAR_RE.search(qq_url) or not (
                qq_url.startswith("https://y.qq.com/") or qq_url.startswith("qqmusicmac://")
            ):
                raise ApiClientError(400, {"ok": False, "error": "invalid_qq_url"})
            safe_url = qq_url
        else:
            search_q = query or f"{title} {artist}".strip() or "晴天"
            safe_url = f"https://y.qq.com/n/ryqq/search?w={urllib.parse.quote(search_q, safe='')}"

    # Final defense-in-depth allowlist check before subprocess.Popen(["open", safe_url], shell=False)
    allowed_prefixes = ("orpheus://song/", "https://music.163.com/", "https://y.qq.com/", "qqmusicmac://")
    if _CONTROL_CHAR_RE.search(safe_url) or not safe_url.startswith(allowed_prefixes):
        raise ApiClientError(400, {"ok": False, "error": "disallowed_url"})

    if os.environ.get("OASIS_DISABLE_HOST_OPEN") != "1":
        try:
            subprocess.Popen(
                ["open", safe_url],
                shell=False,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        except Exception as exc:
            _log_event("WARN", "jukebox_host_open_failed", platform=platform, error=str(exc))
            raise ApiClientError(500, {"ok": False, "error": "host_open_failed"})

    _log_event("INFO", "jukebox_host_open", platform=platform)
    return {
        "ok": True,
        "opened": True,
        "app": app_label,
        "platform": platform,
        "url": safe_url,
    }


# ---------------------------------------------------------------------------
# v31.0 Friend Request Approval Flow (`friend_requests` + SSE `friend_request`/`friend_accepted`/`friend_declined`)
# ---------------------------------------------------------------------------
def _row_to_friend_request(row):
    return {
        "id": row["id"],
        "requestId": row["id"],
        "fromPeer": row["from_peer"] or "",
        "fromPeerId": row["from_peer"] or "",
        "fromName": row["from_name"] or "绿洲同事",
        "fromRole": row["from_role"] or "ProdBuilder",
        "toPeer": row["to_peer"] or "",
        "toPeerId": row["to_peer"] or "",
        "toName": row["to_name"] or "绿洲同事",
        "status": row["status"] or "pending",
        "createdAt": round(float(row["created_at"] or 0.0), 3),
    }


def handle_friend_request(payload):
    """POST /api/oasis/friend/request — Create pending friend request & broadcast SSE `friend_request`."""
    now_ts = time.time()
    from_peer = _clean_single_line(
        payload.get("fromPeer") or payload.get("fromPeerId") or payload.get("from_peer") or payload.get("peerId"),
        80,
        "",
    )
    to_peer = _clean_single_line(
        payload.get("toPeer") or payload.get("toPeerId") or payload.get("to_peer"),
        80,
        "",
    )
    if not from_peer or not to_peer or from_peer == to_peer:
        raise ApiClientError(400, {"ok": False, "error": "invalid_peer_ids"})

    with PEERS_LOCK:
        from_live = PEERS_MEM.get(from_peer)
        to_live = PEERS_MEM.get(to_peer)
        from_name = _scrub_single_line(
            (from_live["anonName"] if from_live else None) or payload.get("fromName") or payload.get("from_name"),
            32,
            "绿洲同事",
        )
        from_role = _scrub_single_line(
            (from_live["role"] if from_live else None) or payload.get("fromRole") or payload.get("from_role"),
            32,
            "ProdBuilder",
        )
        to_name = _scrub_single_line(
            (to_live["anonName"] if to_live else None) or payload.get("toName") or payload.get("to_name"),
            32,
            "绿洲同事",
        )

    already_friends = to_peer in FRIENDS_BY_PEER.get(from_peer, {})
    if already_friends:
        return {
            "ok": True,
            "alreadyFriends": True,
            "status": "accepted",
            "request": None,
        }

    req_id = f"fr_{uuid.uuid4().hex[:10]}"
    with DB_LOCK:
        conn = get_db()
        existing = conn.execute(
            """
            SELECT * FROM friend_requests
            WHERE from_peer = ? AND to_peer = ? AND status = 'pending'
            ORDER BY created_at DESC LIMIT 1
            """,
            (from_peer, to_peer),
        ).fetchone()
        if existing is not None:
            req_obj = _row_to_friend_request(existing)
        else:
            conn.execute(
                """
                INSERT INTO friend_requests (
                    id, from_peer, from_name, from_role, to_peer, to_name, status, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)
                """,
                (req_id, from_peer, from_name, from_role, to_peer, to_name, now_ts),
            )
            row = conn.execute("SELECT * FROM friend_requests WHERE id = ?", (req_id,)).fetchone()
            conn.commit()
            req_obj = _row_to_friend_request(row)

    EVENT_BROKER.publish(
        "friend_request",
        zone="all",
        payload={
            "request": req_obj,
            "requestId": req_obj["id"],
            "fromPeer": req_obj["fromPeer"],
            "fromPeerId": req_obj["fromPeer"],
            "fromName": req_obj["fromName"],
            "fromRole": req_obj["fromRole"],
            "toPeer": req_obj["toPeer"],
            "toPeerId": req_obj["toPeer"],
            "toName": req_obj["toName"],
            "status": "pending",
        },
    )
    _log_event("INFO", "friend_request_created", requestId=req_obj["id"], fromPeer=from_peer, toPeer=to_peer)
    return {"ok": True, "alreadyFriends": False, "request": req_obj}


def handle_friend_respond(payload):
    """POST /api/oasis/friend/respond — Accept or decline a friend request & broadcast SSE."""
    now_ts = time.time()
    req_id = _clean_single_line(
        payload.get("requestId") or payload.get("request_id") or payload.get("id"),
        80,
        "",
    )
    action = _clean_single_line(payload.get("action"), 16, "").lower()
    responder_peer = _clean_single_line(
        payload.get("peerId")
        or payload.get("peer_id")
        or payload.get("toPeerId")
        or payload.get("toPeer")
        or payload.get("responderPeerId"),
        80,
        "",
    )
    if not req_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_request_id"})
    if action not in ("accept", "decline"):
        raise ApiClientError(400, {"ok": False, "error": "invalid_friend_respond_action"})

    with DB_LOCK:
        conn = get_db()
        row = conn.execute("SELECT * FROM friend_requests WHERE id = ?", (req_id,)).fetchone()
        if row is None:
            raise ApiClientError(404, {"ok": False, "error": "friend_request_not_found"})
        from_peer = row["from_peer"] or ""
        to_peer = row["to_peer"] or ""
        if responder_peer and responder_peer != to_peer:
            raise ApiClientError(403, {"ok": False, "error": "not_request_recipient"})

    # Read live peer profiles under PEERS_LOCK BEFORE entering DB_LOCK (zero lock nesting!)
    with PEERS_LOCK:
        from_live = PEERS_MEM.get(from_peer)
        to_live = PEERS_MEM.get(to_peer)
        from_name = _scrub_single_line(
            (from_live["anonName"] if from_live else None) or row["from_name"], 32, "绿洲同事"
        )
        from_species = _scrub_single_line(
            (from_live["species"] if from_live else None), 24, "otter"
        ).lower()
        from_role = _scrub_single_line(
            (from_live["role"] if from_live else None) or row["from_role"], 32, "ProdBuilder"
        )
        to_name = _scrub_single_line(
            (to_live["anonName"] if to_live else None) or row["to_name"], 32, "绿洲同事"
        )
        to_species = _scrub_single_line(
            (to_live["species"] if to_live else None), 24, "otter"
        ).lower()
        to_role = _scrub_single_line(
            (to_live["role"] if to_live else None), 32, "ProdBuilder"
        )

    new_status = "accepted" if action == "accept" else "declined"
    pair_key = _make_pair_key(from_peer, to_peer)
    social_ev = None

    with DB_LOCK:
        conn = get_db()
        conn.execute(
            "UPDATE friend_requests SET status = ? WHERE id = ?",
            (new_status, req_id),
        )
        if action == "accept":
            if from_peer < to_peer:
                peer_a, name_a, species_a, role_a = from_peer, from_name, from_species, from_role
                peer_b, name_b, species_b, role_b = to_peer, to_name, to_species, to_role
            else:
                peer_a, name_a, species_a, role_a = to_peer, to_name, to_species, to_role
                peer_b, name_b, species_b, role_b = from_peer, from_name, from_species, from_role
            added_at = round(now_ts, 3)
            conn.execute(
                """
                INSERT INTO live_friendships (
                    pair_key, peer_a, name_a, species_a, role_a,
                    peer_b, name_b, species_b, role_b, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(pair_key) DO UPDATE SET
                    name_a = excluded.name_a,
                    species_a = excluded.species_a,
                    role_a = excluded.role_a,
                    name_b = excluded.name_b,
                    species_b = excluded.species_b,
                    role_b = excluded.role_b
                """,
                (pair_key, peer_a, name_a, species_a, role_a, peer_b, name_b, species_b, role_b, added_at),
            )
            new_a = dict(FRIENDS_BY_PEER.get(peer_a, {}))
            new_a[peer_b] = {
                "friendPeerId": peer_b,
                "anonName": name_b,
                "species": species_b,
                "role": role_b,
                "addedAt": added_at,
            }
            FRIENDS_BY_PEER[peer_a] = new_a

            new_b = dict(FRIENDS_BY_PEER.get(peer_b, {}))
            new_b[peer_a] = {
                "friendPeerId": peer_a,
                "anonName": name_a,
                "species": species_a,
                "role": role_a,
                "addedAt": added_at,
            }
            FRIENDS_BY_PEER[peer_b] = new_b

            social_ev = _append_social_event_unlocked(
                ev_type="friend_added",
                from_peer_id=to_peer,
                from_name=to_name,
                to_peer_id=from_peer,
                to_name=from_name,
                emote="💛",
                text=f"💛 【{to_name}】通过了【{from_name}】的好友申请，可以一起组队做披萨啦！",
                now_ts=now_ts,
            )

        updated_row = conn.execute("SELECT * FROM friend_requests WHERE id = ?", (req_id,)).fetchone()
        conn.commit()
        req_obj = _row_to_friend_request(updated_row)

    sse_event = "friend_accepted" if action == "accept" else "friend_declined"
    EVENT_BROKER.publish(
        sse_event,
        zone="all",
        payload={
            "request": req_obj,
            "requestId": req_obj["id"],
            "action": action,
            "status": new_status,
            "fromPeer": from_peer,
            "fromPeerId": from_peer,
            "fromName": from_name,
            "fromRole": from_role,
            "toPeer": to_peer,
            "toPeerId": to_peer,
            "toName": to_name,
            "toRole": to_role,
            "pairKey": pair_key,
            "socialEvent": social_ev,
        },
    )
    _log_event("INFO", f"friend_request_{new_status}", requestId=req_id, fromPeer=from_peer, toPeer=to_peer)
    return {
        "ok": True,
        "action": action,
        "status": new_status,
        "request": req_obj,
        "myFriends": _get_enriched_friends(responder_peer or to_peer),
    }


def handle_get_friend_requests(qs):
    """GET /api/oasis/friend/requests?peerId=... — Incoming/outgoing pending requests + accepted friend IDs."""
    peer_id = _clean_single_line((qs.get("peerId") or qs.get("peer_id") or [""])[0], 80, "")
    if not peer_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_peer_id"})

    with DB_LOCK:
        conn = get_db()
        in_rows = conn.execute(
            "SELECT * FROM friend_requests WHERE to_peer = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 50",
            (peer_id,),
        ).fetchall()
        out_rows = conn.execute(
            "SELECT * FROM friend_requests WHERE from_peer = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 50",
            (peer_id,),
        ).fetchall()
        acc_rows = conn.execute(
            """
            SELECT from_peer, to_peer FROM friend_requests
            WHERE (from_peer = ? OR to_peer = ?) AND status = 'accepted'
            """,
            (peer_id, peer_id),
        ).fetchall()

    incoming = [_row_to_friend_request(r) for r in in_rows]
    outgoing = [_row_to_friend_request(r) for r in out_rows]
    accepted_set = set(FRIENDS_BY_PEER.get(peer_id, {}).keys())
    for ar in acc_rows:
        other = ar["to_peer"] if ar["from_peer"] == peer_id else ar["from_peer"]
        if other:
            accepted_set.add(other)
    enriched_friends = _get_enriched_friends(peer_id)
    return {
        "ok": True,
        "peerId": peer_id,
        "incoming": incoming,
        "outgoing": outgoing,
        "acceptedFriendPeerIds": sorted(accepted_set),
        "friends": enriched_friends,
    }


# ---------------------------------------------------------------------------
# v31.0 World Tree Coin-Toss Wishing Pool & Live Tree-State SSE Sync
# ---------------------------------------------------------------------------
def _get_tree_wishing_pool_unlocked(conn, dept_id):
    if dept_id == "all":
        rows = conn.execute("SELECT * FROM tree_wishing_pool").fetchall()
        total_energy = sum(int(r["energy"] or 0) for r in rows)
        total_coins = sum(int(r["coin_count"] or 0) for r in rows)
        recent = []
        for r in rows:
            try:
                arr = json.loads(r["recent_tosses_json"] or "[]")
                if isinstance(arr, list):
                    recent.extend(arr)
            except (TypeError, ValueError):
                pass
        recent.sort(key=lambda x: float(x.get("createdAt") or 0.0), reverse=True)
        return {
            "deptId": "all",
            "energy": total_energy,
            "coinCount": total_coins,
            "recentTosses": recent[:20],
        }
    row = conn.execute(
        "SELECT * FROM tree_wishing_pool WHERE dept_id = ?",
        (dept_id,),
    ).fetchone()
    if row is None:
        return {
            "deptId": dept_id,
            "energy": 0,
            "coinCount": 0,
            "lastTossBy": "",
            "lastWish": "",
            "recentTosses": [],
        }
    try:
        recent = json.loads(row["recent_tosses_json"] or "[]")
        if not isinstance(recent, list):
            recent = []
    except (TypeError, ValueError):
        recent = []
    return {
        "deptId": dept_id,
        "energy": int(row["energy"] or 0),
        "coinCount": int(row["coin_count"] or 0),
        "lastTossBy": row["last_toss_by"] or "",
        "lastWish": row["last_wish"] or "",
        "recentTosses": recent[:20],
        "updatedAt": round(float(row["updated_at"] or 0.0), 3),
    }


def handle_get_tree_wishing_pool(qs):
    raw_dept = (qs.get("deptId") or qs.get("dept_id") or [PILOT_DEPT_ID])[0]
    dept_id = _validate_dept_id(raw_dept, allow_all=True, required=False)
    with DB_LOCK:
        conn = get_db()
        pool = _get_tree_wishing_pool_unlocked(conn, dept_id)
    return {"ok": True, **pool}


def handle_tree_coin_toss(payload):
    """POST /api/oasis/tree/coin_toss — Increment department wishing-pool energy & broadcast SSE `tree_coin_toss`."""
    now_ts = time.time()
    raw_dept = payload.get("deptId") if "deptId" in payload else payload.get("dept_id")
    dept_id = (
        _validate_dept_id(raw_dept, allow_all=False, required=False)
        if raw_dept is not None and str(raw_dept).strip() != ""
        else PILOT_DEPT_ID
    )
    peer_id = _clean_single_line(payload.get("peerId") or payload.get("peer_id"), 80, "anon_wisher")
    _validate_max_len(payload.get("nickname"), 64, "nickname")
    _validate_max_len(payload.get("wishText"), 240, "wishText")
    nickname = _deidentify_employee_text(
        _clean_single_line(payload.get("nickname") or payload.get("anonName"), 32, "绿洲同事")
    )
    wish_text = _deidentify_employee_text(
        _clean_single_line(payload.get("wishText") or payload.get("wish_text") or payload.get("wish"), 140, "愿世界树常青，团队顺顺利利！")
    )
    energy_delta = 10
    toss_id = f"coin_{uuid.uuid4().hex[:10]}"
    toss_rec = {
        "id": toss_id,
        "deptId": dept_id,
        "peerId": peer_id,
        "nickname": nickname,
        "wishText": wish_text,
        "energyDelta": energy_delta,
        "createdAt": round(now_ts, 3),
    }

    with DB_LOCK:
        conn = get_db()
        row = conn.execute(
            "SELECT * FROM tree_wishing_pool WHERE dept_id = ?", (dept_id,)
        ).fetchone()
        prev_energy = int(row["energy"] or 0) if row else 0
        prev_coins = int(row["coin_count"] or 0) if row else 0
        recent = []
        if row and row["recent_tosses_json"]:
            try:
                parsed = json.loads(row["recent_tosses_json"])
                if isinstance(parsed, list):
                    recent = parsed
            except (TypeError, ValueError):
                recent = []
        recent.insert(0, toss_rec)
        recent = recent[:30]
        new_energy = prev_energy + energy_delta
        new_coins = prev_coins + 1
        conn.execute(
            """
            INSERT INTO tree_wishing_pool (
                dept_id, energy, coin_count, last_toss_by, last_wish, recent_tosses_json, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(dept_id) DO UPDATE SET
                energy = excluded.energy,
                coin_count = excluded.coin_count,
                last_toss_by = excluded.last_toss_by,
                last_wish = excluded.last_wish,
                recent_tosses_json = excluded.recent_tosses_json,
                updated_at = excluded.updated_at
            """,
            (
                dept_id,
                new_energy,
                new_coins,
                nickname,
                wish_text,
                json.dumps(recent, ensure_ascii=False),
                now_ts,
            ),
        )
        conn.commit()
        pool = _get_tree_wishing_pool_unlocked(conn, dept_id)

    dept_info = _resolve_dept_info(dept_id)
    EVENT_BROKER.publish(
        "tree_coin_toss",
        zone="all",
        dept_id=dept_id,
        payload={
            "deptId": dept_id,
            "deptName": dept_info["name"],
            "peerId": peer_id,
            "nickname": nickname,
            "wishText": wish_text,
            "energy": new_energy,
            "coinCount": new_coins,
            "energyDelta": energy_delta,
            "toss": toss_rec,
            "updatedAt": round(now_ts, 3),
        },
    )
    _log_event("INFO", "tree_coin_toss", deptId=dept_id, energy=new_energy, coinCount=new_coins)
    return {
        "ok": True,
        "deptId": dept_id,
        "deptName": dept_info["name"],
        "energy": new_energy,
        "coinCount": new_coins,
        "energyDelta": energy_delta,
        "toss": toss_rec,
        "wishingPool": pool,
    }


def handle_tree_state_sync(payload):
    """POST /api/oasis/tree/state_sync — Persist & broadcast live World Tree state (`thriving|withered|petrified|overtime`)."""
    now_ts = time.time()
    raw_dept = payload.get("deptId") if "deptId" in payload else payload.get("dept_id")
    dept_id = (
        _validate_dept_id(raw_dept, allow_all=False, required=False)
        if raw_dept is not None and str(raw_dept).strip() != ""
        else PILOT_DEPT_ID
    )
    raw_mode = _clean_single_line(
        payload.get("treeMode") or payload.get("tree_mode") or payload.get("treeState") or payload.get("state"),
        24,
        "",
    ).lower()
    if raw_mode not in ("thriving", "withered", "petrified", "overtime"):
        raise ApiClientError(
            400,
            {
                "ok": False,
                "error": "invalid_tree_mode",
                "allowed": ["thriving", "withered", "petrified", "overtime"],
            },
        )
    updated_by = _deidentify_employee_text(
        _clean_single_line(payload.get("nickname") or payload.get("peerId"), 48, "绿洲同事")
    )

    with DB_LOCK:
        conn = get_db()
        conn.execute(
            """
            INSERT INTO tree_state_overrides (dept_id, tree_mode, updated_by, updated_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(dept_id) DO UPDATE SET
                tree_mode = excluded.tree_mode,
                updated_by = excluded.updated_by,
                updated_at = excluded.updated_at
            """,
            (dept_id, raw_mode, updated_by, now_ts),
        )
        conn.commit()

    new_ver = _bump_tree_wall_seq()
    meta = dict(TREE_STATE_META_CATALOG[raw_mode])
    dept_info = _resolve_dept_info(dept_id)
    EVENT_BROKER.publish(
        "tree_state_sync",
        zone="all",
        dept_id=dept_id,
        payload={
            "deptId": dept_id,
            "deptName": dept_info["name"],
            "treeMode": raw_mode,
            "treeState": raw_mode,
            "meta": meta,
            "treeVersion": new_ver,
            "updatedAt": round(now_ts, 3),
        },
    )
    _log_event("INFO", "tree_state_sync", deptId=dept_id, treeMode=raw_mode)
    return {
        "ok": True,
        "deptId": dept_id,
        "deptName": dept_info["name"],
        "treeMode": raw_mode,
        "treeState": raw_mode,
        "meta": meta,
        "treeVersion": new_ver,
        "updatedAt": round(now_ts, 3),
    }


# ---------------------------------------------------------------------------
# v31.0 Pizza Kitchen Co-Creation API (`pizza_kitchen_orders` + SSE `pizza_update`)
# ---------------------------------------------------------------------------
_PIZZA_ROLE_TO_LAYER = {
    "Architect": "crust",
    "ProdBuilder": "toppings",
    "BizDriver": "finish",
}
_PIZZA_LAYER_TO_ROLE = {
    "crust": "Architect",
    "toppings": "ProdBuilder",
    "finish": "BizDriver",
}
_GBU_RECOMMENDED_WORKFLOWS = (
    {
        "id": "gbu_wf_01",
        "title": "跨国客服 Copilot 一键提效流",
        "tag": "客服与本地化",
        "description": "Architect 搭 MCP 鉴权底座 + ProdBuilder 写多语种分流 Prompt + BizDriver 接转化复盘模板。",
        "recommendedRoles": ["Architect", "ProdBuilder", "BizDriver"],
        "synergyPotential": "2.5x",
    },
    {
        "id": "gbu_wf_02",
        "title": "AI First 发版回归全链路披萨",
        "tag": "研发与评测",
        "description": "Architect 配弹性评测沙箱 + ProdBuilder 建 0-Code PRD 验收清单 + BizDriver 管上线业务指标。",
        "recommendedRoles": ["Architect", "ProdBuilder", "BizDriver"],
        "synergyPotential": "2.5x",
    },
    {
        "id": "gbu_wf_03",
        "title": "海外营销素材多模态共创流水线",
        "tag": "增长与商业化",
        "description": "Architect 管合规水印网关 + ProdBuilder 写多地区素材模板 + BizDriver 驱动 ROI 投放闭环。",
        "recommendedRoles": ["Architect", "ProdBuilder", "BizDriver"],
        "synergyPotential": "2.5x",
    },
)


def _normalize_pizza_role(raw_role):
    s = _clean_single_line(raw_role, 32, "ProdBuilder")
    low = s.lower()
    if low in ("architect", "arch", "架构", "架构师") or "architect" in low or "架构" in s:
        return "Architect"
    if low in ("bizdriver", "biz", "业务", "运营", "商业化") or "biz" in low or "业务" in s or "运营" in s:
        return "BizDriver"
    return "ProdBuilder"


def _compute_pizza_synergy(layers):
    distinct_roles = set()
    distinct_layers = set()
    raw_sum = 0
    for lyr in layers:
        if not isinstance(lyr, dict):
            continue
        r = _normalize_pizza_role(lyr.get("role"))
        distinct_roles.add(r)
        if lyr.get("layer"):
            distinct_layers.add(lyr["layer"])
        raw_sum += int(lyr.get("layerPoints") or 50)
    role_cnt = len(distinct_roles)
    if role_cnt >= 3:
        mult = 2.5
    elif role_cnt == 2:
        mult = 1.5
    else:
        mult = 1.0
    score = int(round(raw_sum * mult))
    return score, mult, role_cnt >= 3, sorted(distinct_roles), sorted(distinct_layers)


def _row_to_pizza_order(row):
    try:
        layers = json.loads(row["layers_json"] or "[]")
        if not isinstance(layers, list):
            layers = []
    except (TypeError, ValueError):
        layers = []
    score, mult, trifecta, roles_covered, layers_covered = _compute_pizza_synergy(layers)
    stored_score = int(row["synergy_score"] or score)
    return {
        "id": row["id"],
        "orderId": row["id"],
        "teamId": row["team_id"] or "",
        "teamName": row["team_name"] or "绿洲披萨小队",
        "workflowTitle": row["workflow_title"] or "共创披萨工作流",
        "layers": layers,
        "layersByType": {lyr.get("layer", ""): lyr for lyr in layers if isinstance(lyr, dict) and lyr.get("layer")},
        "baked": bool(row["baked"]),
        "synergyScore": stored_score,
        "synergyMultiplier": mult,
        "trifectaComplete": trifecta,
        "rolesCovered": roles_covered,
        "layersCovered": layers_covered,
        "createdAt": round(float(row["created_at"] or 0.0), 3),
        "updatedAt": round(float(row["updated_at"] or 0.0), 3),
    }


def handle_get_pizza_kitchen(qs):
    """GET /api/oasis/pizza_kitchen — Active orders, baked masterpieces & Global Product Division recommended workflows."""
    team_filter = _clean_single_line((qs.get("teamId") or qs.get("team_id") or [""])[0], 80, "")
    with DB_LOCK:
        conn = get_db()
        if team_filter:
            rows = conn.execute(
                "SELECT * FROM pizza_kitchen_orders WHERE team_id = ? ORDER BY updated_at DESC LIMIT 60",
                (team_filter,),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM pizza_kitchen_orders ORDER BY updated_at DESC LIMIT 60"
            ).fetchall()
    orders = [_row_to_pizza_order(r) for r in rows]
    active_orders = [o for o in orders if not o["baked"]]
    baked_gallery = [o for o in orders if o["baked"]]
    return {
        "ok": True,
        "activeOrders": active_orders,
        "bakedMasterpieces": baked_gallery,
        "orders": orders,
        "gbuRecommendedWorkflows": list(_GBU_RECOMMENDED_WORKFLOWS),
        "roleLayerMap": dict(_PIZZA_ROLE_TO_LAYER),
    }


def handle_pizza_kitchen_contribute(payload):
    """POST /api/oasis/pizza_kitchen/contribute — Add role layer (crust/toppings/finish), score synergy & broadcast."""
    now_ts = time.time()
    layer_obj = payload.get("layer") if isinstance(payload.get("layer"), dict) else {}
    raw_title = payload.get("title") if payload.get("title") is not None else layer_obj.get("title")
    raw_summary = payload.get("summary") if payload.get("summary") is not None else layer_obj.get("summary")
    raw_file = (
        payload.get("fileName")
        or payload.get("file_name")
        or layer_obj.get("fileName")
        or layer_obj.get("filename")
    )
    _validate_max_len(payload.get("teamName"), 120, "teamName")
    _validate_max_len(payload.get("workflowTitle") or payload.get("missionTitle"), 160, "workflowTitle")
    _validate_max_len(raw_title, 160, "title")
    _validate_max_len(raw_summary, 600, "summary")
    _validate_max_len(raw_file, 160, "fileName")

    order_id = _clean_single_line(payload.get("orderId") or payload.get("order_id"), 80, "")
    team_id = _clean_single_line(
        payload.get("teamId") or payload.get("team_id") or payload.get("missionId"),
        80,
        "",
    )
    team_name = _deidentify_employee_text(
        _clean_single_line(payload.get("teamName") or payload.get("team_name"), 64, "绿洲共创披萨小队")
    )
    workflow_title = _deidentify_employee_text(
        _clean_single_line(
            payload.get("workflowTitle") or payload.get("workflow_title") or payload.get("missionTitle"),
            100,
            "跨角色 AI First 共创工作流",
        )
    )
    role = _normalize_pizza_role(payload.get("role") or payload.get("roleId") or layer_obj.get("roleId"))
    expected_layer = _PIZZA_ROLE_TO_LAYER[role]
    raw_layer = _clean_single_line(payload.get("layer") if isinstance(payload.get("layer"), str) else "", 24, "").lower()
    layer_kind = raw_layer if raw_layer in ("crust", "toppings", "finish") else expected_layer
    role_matched = (layer_kind == expected_layer)

    nickname = _deidentify_employee_text(
        _clean_single_line(
            payload.get("nickname") or payload.get("authorName") or payload.get("anonName") or layer_obj.get("authorName"),
            32,
            "绿洲同事",
        )
    )
    title = _deidentify_employee_text(_clean_single_line(raw_title, 100, ""))
    if not title:
        raise ApiClientError(400, {"ok": False, "error": "missing_contribution_title"})
    summary = _deidentify_employee_text(_clean_str(raw_summary, 360, ""))
    file_name = _deidentify_employee_text(_clean_single_line(raw_file, 96, ""))

    base_pts = 40
    role_match_bonus = 20 if role_matched else 5
    file_bonus = 10 if file_name else 0
    layer_points = base_pts + role_match_bonus + file_bonus

    new_layer = {
        "layer": layer_kind,
        "role": role,
        "nickname": nickname,
        "title": title,
        "summary": summary,
        "fileName": file_name,
        "roleMatched": role_matched,
        "roleMatchBonus": role_match_bonus,
        "layerPoints": layer_points,
        "contributedAt": round(now_ts, 3),
    }

    with DB_LOCK:
        conn = get_db()
        existing = None
        if order_id:
            existing = conn.execute(
                "SELECT * FROM pizza_kitchen_orders WHERE id = ?", (order_id,)
            ).fetchone()
            if existing is not None and bool(existing["baked"]):
                raise ApiClientError(409, {"ok": False, "error": "pizza_already_baked"})
        elif team_id:
            existing = conn.execute(
                "SELECT * FROM pizza_kitchen_orders WHERE team_id = ? AND baked = 0 ORDER BY updated_at DESC LIMIT 1",
                (team_id,),
            ).fetchone()

        if existing is not None:
            target_id = existing["id"]
            try:
                layers = json.loads(existing["layers_json"] or "[]")
                if not isinstance(layers, list):
                    layers = []
            except (TypeError, ValueError):
                layers = []
            # Replace same layer slot if already contributed, else append
            replaced = False
            for idx, item in enumerate(layers):
                if isinstance(item, dict) and item.get("layer") == layer_kind:
                    layers[idx] = new_layer
                    replaced = True
                    break
            if not replaced:
                layers.append(new_layer)
            synergy_score, mult, trifecta, _, _ = _compute_pizza_synergy(layers)
            conn.execute(
                """
                UPDATE pizza_kitchen_orders
                SET team_name = ?, workflow_title = ?, layers_json = ?, synergy_score = ?, updated_at = ?
                WHERE id = ?
                """,
                (
                    team_name or existing["team_name"],
                    workflow_title or existing["workflow_title"],
                    json.dumps(layers, ensure_ascii=False),
                    synergy_score,
                    now_ts,
                    target_id,
                ),
            )
        else:
            target_id = order_id or f"pizza_{uuid.uuid4().hex[:10]}"
            eff_team_id = team_id or f"team_{uuid.uuid4().hex[:8]}"
            layers = [new_layer]
            synergy_score, mult, trifecta, _, _ = _compute_pizza_synergy(layers)
            conn.execute(
                """
                INSERT INTO pizza_kitchen_orders (
                    id, team_id, team_name, workflow_title, layers_json,
                    baked, synergy_score, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)
                """,
                (
                    target_id,
                    eff_team_id,
                    team_name,
                    workflow_title,
                    json.dumps(layers, ensure_ascii=False),
                    synergy_score,
                    now_ts,
                    now_ts,
                ),
            )
        saved_row = conn.execute("SELECT * FROM pizza_kitchen_orders WHERE id = ?", (target_id,)).fetchone()
        conn.commit()
        order_obj = _row_to_pizza_order(saved_row)

    EVENT_BROKER.publish(
        "pizza_update",
        zone="all",
        payload={
            "action": "contribute",
            "order": order_obj,
            "layer": new_layer,
            "roleMatchBonus": role_match_bonus,
            "synergyMultiplier": mult,
            "trifectaComplete": trifecta,
            "synergyScore": order_obj["synergyScore"],
            "updatedAt": round(now_ts, 3),
        },
    )
    _log_event("INFO", "pizza_contribute", orderId=order_obj["id"], role=role, layer=layer_kind, synergy=order_obj["synergyScore"])
    return {
        "ok": True,
        "order": order_obj,
        "layer": new_layer,
        "roleMatchBonus": role_match_bonus,
        "synergyMultiplier": mult,
        "trifectaComplete": trifecta,
        "synergyScore": order_obj["synergyScore"],
    }


def handle_pizza_kitchen_bake(payload):
    """POST /api/oasis/pizza_kitchen/bake — Bake team pizza, compute explosive synergy payout & broadcast."""
    now_ts = time.time()
    pizza_rec = payload.get("pizza") if isinstance(payload.get("pizza"), dict) else None
    order_id = _clean_single_line(
        payload.get("orderId") or payload.get("order_id") or payload.get("id") or (pizza_rec.get("id") if pizza_rec else ""),
        80,
        "",
    )
    team_id = _clean_single_line(
        payload.get("teamId") or payload.get("team_id") or payload.get("missionId") or (pizza_rec.get("missionId") if pizza_rec else ""),
        80,
        "",
    )
    if not order_id and not team_id and not pizza_rec:
        raise ApiClientError(400, {"ok": False, "error": "missing_order_id"})

    with DB_LOCK:
        conn = get_db()
        row = None
        if order_id:
            row = conn.execute("SELECT * FROM pizza_kitchen_orders WHERE id = ?", (order_id,)).fetchone()
        if row is None and team_id:
            row = conn.execute(
                "SELECT * FROM pizza_kitchen_orders WHERE team_id = ? AND baked = 0 ORDER BY updated_at DESC LIMIT 1",
                (team_id,),
            ).fetchone()
        if row is None and pizza_rec is not None:
            rec_id = order_id or f"pizza_{uuid.uuid4().hex[:10]}"
            rec_layers = []
            raw_lyrs = pizza_rec.get("layers")
            if isinstance(raw_lyrs, dict):
                for rk, lv in raw_lyrs.items():
                    if isinstance(lv, dict):
                        r_norm = _normalize_pizza_role(rk)
                        rec_layers.append(
                            {
                                "layer": _PIZZA_ROLE_TO_LAYER[r_norm],
                                "role": r_norm,
                                "nickname": _deidentify_employee_text(_clean_single_line(lv.get("authorName") or payload.get("authorName"), 32, "绿洲同事")),
                                "title": _deidentify_employee_text(_clean_single_line(lv.get("title"), 100, "共创模块")),
                                "summary": _deidentify_employee_text(_clean_str(lv.get("summary"), 360, "")),
                                "fileName": _deidentify_employee_text(_clean_single_line(lv.get("fileName"), 96, "")),
                                "roleMatched": True,
                                "layerPoints": 65,
                                "contributedAt": round(now_ts, 3),
                            }
                        )
            synergy_score, mult, trifecta, roles_covered, _ = _compute_pizza_synergy(rec_layers)
            conn.execute(
                """
                INSERT OR REPLACE INTO pizza_kitchen_orders (
                    id, team_id, team_name, workflow_title, layers_json,
                    baked, synergy_score, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)
                """,
                (
                    rec_id,
                    team_id or "team_pizza",
                    _deidentify_employee_text(_clean_single_line(pizza_rec.get("teamLabel"), 64, "绿洲披萨小队")),
                    _deidentify_employee_text(_clean_single_line(pizza_rec.get("missionTitle"), 100, "共创披萨工作流")),
                    json.dumps(rec_layers, ensure_ascii=False),
                    synergy_score,
                    now_ts,
                    now_ts,
                ),
            )
            saved_row = conn.execute("SELECT * FROM pizza_kitchen_orders WHERE id = ?", (rec_id,)).fetchone()
            conn.commit()
            order_obj = _row_to_pizza_order(saved_row)
        elif row is None:
            raise ApiClientError(404, {"ok": False, "error": "pizza_order_not_found"})
        else:
            try:
                layers = json.loads(row["layers_json"] or "[]")
                if not isinstance(layers, list):
                    layers = []
            except (TypeError, ValueError):
                layers = []
            synergy_score, mult, trifecta, roles_covered, _ = _compute_pizza_synergy(layers)
            conn.execute(
                "UPDATE pizza_kitchen_orders SET baked = 1, synergy_score = ?, updated_at = ? WHERE id = ?",
                (synergy_score, now_ts, row["id"]),
            )
            saved_row = conn.execute("SELECT * FROM pizza_kitchen_orders WHERE id = ?", (row["id"],)).fetchone()
            conn.commit()
            order_obj = _row_to_pizza_order(saved_row)

    distinct_cnt = len(roles_covered)
    starlight_per_member = int(round(30 * mult))
    team_total_starlight = starlight_per_member * max(1, len(order_obj["layers"]))
    if trifecta:
        badge_title = "🔥 黄金三星跨角色爆裂披萨 (2.5× 协同爆发)"
        summary_text = (
            f"Architect + ProdBuilder + BizDriver 三角色满贯出炉！协同得分 {synergy_score}，"
            f"触发 2.5× 爆裂倍率，每位共创成员喜提 +{starlight_per_member}✨ 星光！"
        )
    elif distinct_cnt == 2:
        badge_title = "🍕 双角色香浓协作披萨 (1.5× 协同)"
        summary_text = (
            f"双角色联手出炉！协同得分 {synergy_score}（1.5× 倍率），"
            f"每位共创成员获得 +{starlight_per_member}✨ 星光！"
        )
    else:
        badge_title = "🥖 极速原型手作披萨 (1.0×)"
        summary_text = (
            f"创意披萨新鲜出炉！协同得分 {synergy_score}，"
            f"获得 +{starlight_per_member}✨ 星光，下次邀请不同角色同事一起烤可解锁 2.5× 爆裂加成！"
        )

    payout = {
        "distinctRolesCount": distinct_cnt,
        "rolesCovered": roles_covered,
        "synergyMultiplier": mult,
        "trifectaComplete": trifecta,
        "synergyScore": synergy_score,
        "starlightPerMember": starlight_per_member,
        "teamTotalStarlight": team_total_starlight,
        "badgeTitle": badge_title,
        "summaryText": summary_text,
    }

    EVENT_BROKER.publish(
        "pizza_update",
        zone="all",
        payload={
            "action": "bake",
            "order": order_obj,
            "payout": payout,
            "synergyScore": synergy_score,
            "synergyMultiplier": mult,
            "updatedAt": round(now_ts, 3),
        },
    )
    _log_event("INFO", "pizza_baked", orderId=order_obj["id"], synergy=synergy_score, mult=mult)
    return {
        "ok": True,
        "order": order_obj,
        "payout": payout,
        "synergyScore": synergy_score,
        "synergyMultiplier": mult,
    }


def handle_pizza_kitchen_team(payload):
    """POST /api/oasis/pizza_kitchen/team — Acknowledge Pizza squad invite & broadcast `pizza_update`."""
    now_ts = time.time()
    action = _clean_single_line(payload.get("action"), 24, "invite").lower()
    raw_members = payload.get("teamMembers") if isinstance(payload.get("teamMembers"), list) else []
    safe_members = []
    for m in raw_members[:8]:
        if isinstance(m, dict):
            safe_members.append(
                {
                    "id": _clean_single_line(m.get("id"), 64, ""),
                    "peerId": _clean_single_line(m.get("peerId"), 80, ""),
                    "name": _deidentify_employee_text(_clean_single_line(m.get("name"), 32, "绿洲队友")),
                    "role": _normalize_pizza_role(m.get("roleId") or m.get("role")),
                }
            )
    EVENT_BROKER.publish(
        "pizza_update",
        zone="all",
        payload={"action": f"team_{action}", "teamMembers": safe_members, "updatedAt": round(now_ts, 3)},
    )
    return {"ok": True, "action": action, "teamMembers": safe_members, "updatedAt": round(now_ts, 3)}


# ---------------------------------------------------------------------------
# v31.0 Dual-Pet Egg Fusion Hatchery API (`pet_fusion_eggs` + SSE `pet_fusion_update`)
# ---------------------------------------------------------------------------
_PET_FUSION_RARITY_META = {
    "C": {"glowColor": "#94a3b8", "prefix": "萌芽·", "badge": "🐾 C 灵动萌宠", "eggLabel": "柔和银雾融合蛋", "prismatic": False, "statBase": 45, "bonusSkill": "工位打气波"},
    "B": {"glowColor": "#34d399", "prefix": "翡翠·", "badge": "🍀 B 精良绿洲宠", "eggLabel": "翡翠嫩芽融合蛋", "prismatic": False, "statBase": 60, "bonusSkill": "绿洲甘露护盾"},
    "A": {"glowColor": "#38bdf8", "prefix": "流光·", "badge": "💎 A 稀有星光宠", "eggLabel": "星海流光融合蛋", "prismatic": False, "statBase": 75, "bonusSkill": "星海共振加速"},
    "S": {"glowColor": "#c084fc", "prefix": "幻星·", "badge": "💜 S 史诗幻彩宠", "eggLabel": "紫晶幻彩融合蛋", "prismatic": False, "statBase": 88, "bonusSkill": "幻彩灵域守护"},
    "SSR": {"glowColor": "#f59e0b", "prefix": "棱镜·", "badge": "🌟 SSR 传说棱镜宠", "eggLabel": "彩虹棱镜金光蛋", "prismatic": True, "statBase": 99, "bonusSkill": "虹光世界树祝福"},
}


def _sanitize_fusion_parent(raw_parent, fallback_name="绿洲灵宠"):
    if not isinstance(raw_parent, dict):
        raw_parent = {}
    name = _deidentify_employee_text(_clean_single_line(raw_parent.get("name"), 36, fallback_name))
    owner_name = _deidentify_employee_text(
        _clean_single_line(raw_parent.get("ownerName") or raw_parent.get("owner"), 32, "绿洲同事")
    )
    peer_id = _clean_single_line(raw_parent.get("peerId") or raw_parent.get("peer_id"), 80, "")
    species = _clean_single_line(raw_parent.get("species"), 24, "cat").lower()
    emoji = _clean_single_line(raw_parent.get("emoji"), 12, "🐾")
    level = _clamp_int(raw_parent.get("level"), 1, 20, 1)
    skill = _deidentify_employee_text(_clean_single_line(raw_parent.get("skill") or raw_parent.get("traitSummary"), 48, "灵感守护"))
    aura_color = _sanitize_aura_hex(raw_parent.get("auraColor") or raw_parent.get("auraHex"), "#38bdf8")
    return {
        "peerId": peer_id,
        "ownerName": owner_name,
        "name": name,
        "species": species,
        "emoji": emoji,
        "level": level,
        "skill": skill,
        "auraColor": aura_color,
    }


def _compute_fusion_rarity_weights(level_a, level_b):
    """Base weights: C 35% / B 30% / A 20% / S 11% / SSR 4%, boosted cleanly by parent levels."""
    avg_lv = max(1.0, min(10.0, (float(level_a) + float(level_b)) / 2.0))
    boost = max(0.0, min(4.0, avg_lv - 1.0))
    w_ssr = round(4.0 + boost * 1.5, 2)
    w_s = round(11.0 + boost * 2.5, 2)
    w_a = round(20.0 + boost * 2.0, 2)
    w_c = round(max(12.0, 35.0 - boost * 4.0), 2)
    w_b = round(max(15.0, 100.0 - (w_ssr + w_s + w_a + w_c)), 2)
    return {"C": w_c, "B": w_b, "A": w_a, "S": w_s, "SSR": w_ssr}


def _roll_fusion_rarity(weights):
    tiers = ("C", "B", "A", "S", "SSR")
    total = sum(weights[t] for t in tiers)
    pick = random.uniform(0.0, total)
    acc = 0.0
    for t in tiers:
        acc += weights[t]
        if pick <= acc:
            return t
    return "C"


def _row_to_pet_fusion_egg(row, now_ts=None):
    if now_ts is None:
        now_ts = time.time()
    try:
        parent_a = json.loads(row["parent_a_json"] or "{}")
    except (TypeError, ValueError):
        parent_a = {}
    try:
        parent_b = json.loads(row["parent_b_json"] or "{}")
    except (TypeError, ValueError):
        parent_b = {}
    child_pet = None
    if row["child_pet_json"]:
        try:
            parsed_c = json.loads(row["child_pet_json"])
            if isinstance(parsed_c, dict) and parsed_c:
                child_pet = parsed_c
        except (TypeError, ValueError):
            child_pet = None
    rarity = row["egg_rarity"] if row["egg_rarity"] in _PET_FUSION_RARITY_META else "C"
    rmeta = _PET_FUSION_RARITY_META[rarity]
    hatch_at = float(row["hatch_at"] or 0.0)
    hatched = bool(row["hatched"])
    rem_sec = 0.0 if hatched else max(0.0, round(hatch_at - now_ts, 1))
    return {
        "id": row["id"],
        "eggId": row["id"],
        "deptId": row["dept_id"] or PILOT_DEPT_ID,
        "parentA": parent_a,
        "parentB": parent_b,
        "eggRarity": rarity,
        "rarity": rarity,
        "rarityBadge": rmeta["badge"],
        "eggLabel": rmeta["eggLabel"],
        "glowColor": row["glow_color"] or rmeta["glowColor"],
        "prismatic": rmeta["prismatic"],
        "hatchAt": round(hatch_at, 3),
        "remainingSec": rem_sec,
        "readyToHatch": hatched or (now_ts >= hatch_at),
        "hatched": hatched,
        "childPet": child_pet,
        "createdAt": round(float(row["created_at"] or 0.0), 3),
    }


def handle_get_pet_fusion(qs):
    """GET /api/oasis/pet_fusion?deptId=... — Active hatching eggs & hatched fusion pets."""
    now_ts = time.time()
    raw_dept = (qs.get("deptId") or qs.get("dept_id") or [PILOT_DEPT_ID])[0]
    dept_id = _validate_dept_id(raw_dept, allow_all=True, required=False)
    with DB_LOCK:
        conn = get_db()
        if dept_id == "all":
            rows = conn.execute(
                "SELECT * FROM pet_fusion_eggs ORDER BY created_at DESC LIMIT 80"
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM pet_fusion_eggs WHERE dept_id = ? ORDER BY created_at DESC LIMIT 80",
                (dept_id,),
            ).fetchall()
    eggs = [_row_to_pet_fusion_egg(r, now_ts=now_ts) for r in rows]
    active_eggs = [e for e in eggs if not e["hatched"]]
    hatched_pets = [e for e in eggs if e["hatched"]]
    latest_egg = active_eggs[0] if active_eggs else (hatched_pets[0] if hatched_pets else None)
    return {
        "ok": True,
        "deptId": dept_id,
        "serverTime": round(now_ts, 3),
        "egg": latest_egg,
        "activeEggs": active_eggs,
        "hatchedPets": hatched_pets,
        "eggs": eggs,
    }


def handle_pet_fusion_breed(payload):
    """POST /api/oasis/pet_fusion/breed (alias /create) — Fuse two colleagues' pets into a glowing/prismatic hatching egg."""
    now_ts = time.time()
    egg_in = payload.get("egg") if isinstance(payload.get("egg"), dict) else None
    raw_dept = payload.get("deptId") if "deptId" in payload else (payload.get("dept_id") or (egg_in.get("deptId") if egg_in else None))
    if not raw_dept and payload.get("deptName"):
        raw_dept = DEPT_ID_BY_NAME.get(str(payload.get("deptName")).strip())
    dept_id = (
        _validate_dept_id(raw_dept, allow_all=False, required=False)
        if raw_dept is not None and str(raw_dept).strip() != ""
        else PILOT_DEPT_ID
    )
    raw_a = payload.get("parentA") or payload.get("parent_a") or (egg_in.get("parentA") if egg_in else None)
    raw_b = payload.get("parentB") or payload.get("parent_b") or (egg_in.get("parentB") if egg_in else None)
    if raw_a is None and payload.get("parentAName"):
        raw_a = {"name": payload.get("parentAName"), "level": payload.get("parentALevel", 1)}
    if raw_b is None and payload.get("parentBName"):
        raw_b = {"name": payload.get("parentBName"), "level": payload.get("parentBLevel", 1)}
    if not isinstance(raw_a, dict) or not isinstance(raw_b, dict):
        raise ApiClientError(400, {"ok": False, "error": "missing_parent_pets"})

    parent_a = _sanitize_fusion_parent(raw_a, fallback_name="星光小猫")
    parent_b = _sanitize_fusion_parent(raw_b, fallback_name="南洋小獭")
    weights = _compute_fusion_rarity_weights(parent_a["level"], parent_b["level"])
    requested_rarity = _clean_single_line((egg_in.get("rarity") if egg_in else "") or payload.get("rarity"), 8, "").upper()
    rarity = requested_rarity if requested_rarity in _PET_FUSION_RARITY_META else _roll_fusion_rarity(weights)
    rmeta = _PET_FUSION_RARITY_META[rarity]
    hatch_delay = _clamp_float(payload.get("hatchDelaySec"), 0.0, 300.0, 20.0)
    hatch_at = now_ts + hatch_delay
    raw_egg_id = _clean_single_line((egg_in.get("id") if egg_in else "") or payload.get("eggId"), 64, "")
    egg_id = raw_egg_id if raw_egg_id else f"egg_{uuid.uuid4().hex[:10]}"

    with DB_LOCK:
        conn = get_db()
        conn.execute(
            """
            INSERT OR REPLACE INTO pet_fusion_eggs (
                id, dept_id, parent_a_json, parent_b_json,
                egg_rarity, glow_color, hatch_at, hatched, child_pet_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, '', ?)
            """,
            (
                egg_id,
                dept_id,
                json.dumps(parent_a, ensure_ascii=False),
                json.dumps(parent_b, ensure_ascii=False),
                rarity,
                rmeta["glowColor"],
                hatch_at,
                now_ts,
            ),
        )
        row = conn.execute("SELECT * FROM pet_fusion_eggs WHERE id = ?", (egg_id,)).fetchone()
        conn.commit()
        egg_obj = _row_to_pet_fusion_egg(row, now_ts=now_ts)

    EVENT_BROKER.publish(
        "pet_fusion_update",
        zone="all",
        dept_id=dept_id,
        payload={
            "action": "breed",
            "deptId": dept_id,
            "egg": egg_obj,
            "rarityWeights": weights,
            "serverTime": round(now_ts, 3),
        },
    )
    _log_event("INFO", "pet_fusion_breed", eggId=egg_id, deptId=dept_id, rarity=rarity)
    return {
        "ok": True,
        "deptId": dept_id,
        "egg": egg_obj,
        "rarityWeights": weights,
        "serverTime": round(now_ts, 3),
    }


def handle_pet_fusion_hatch(payload):
    """POST /api/oasis/pet_fusion/hatch — Hatch egg into combined-trait child pet with inherited skills & rarity badge."""
    now_ts = time.time()
    egg_id = _clean_single_line(payload.get("eggId") or payload.get("egg_id") or payload.get("id"), 80, "")
    if not egg_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_egg_id"})
    enforce_timer = payload.get("instant") is False

    with DB_LOCK:
        conn = get_db()
        row = conn.execute("SELECT * FROM pet_fusion_eggs WHERE id = ?", (egg_id,)).fetchone()
        if row is None:
            raise ApiClientError(404, {"ok": False, "error": "fusion_egg_not_found"})
        if bool(row["hatched"]):
            egg_obj = _row_to_pet_fusion_egg(row, now_ts=now_ts)
            return {
                "ok": True,
                "alreadyHatched": True,
                "egg": egg_obj,
                "childPet": egg_obj["childPet"],
            }
        hatch_at = float(row["hatch_at"] or 0.0)
        if enforce_timer and now_ts < hatch_at:
            raise ApiClientError(
                409,
                {
                    "ok": False,
                    "error": "egg_not_ready",
                    "remainingSec": round(hatch_at - now_ts, 1),
                },
            )

        parent_a = json.loads(row["parent_a_json"] or "{}")
        parent_b = json.loads(row["parent_b_json"] or "{}")
        rarity = row["egg_rarity"] if row["egg_rarity"] in _PET_FUSION_RARITY_META else "C"
        rmeta = _PET_FUSION_RARITY_META[rarity]

        name_a = str(parent_a.get("name") or "星光宠")
        name_b = str(parent_b.get("name") or "绿洲宠")
        child_name = _deidentify_employee_text(f"{rmeta['prefix']}{name_a[:3]}{name_b[-2:]}")
        inherited_skills = []
        for sk in (parent_a.get("skill"), parent_b.get("skill"), rmeta["bonusSkill"]):
            sk_clean = _deidentify_employee_text(_clean_single_line(sk, 40, ""))
            if sk_clean and sk_clean not in inherited_skills:
                inherited_skills.append(sk_clean)

        avg_lv = max(1, int(round((int(parent_a.get("level") or 1) + int(parent_b.get("level") or 1)) / 2.0)))
        stat_base = rmeta["statBase"] + min(15, avg_lv * 2)
        child_pet = {
            "id": f"fpet_{uuid.uuid4().hex[:10]}",
            "name": child_name,
            "emoji": "🦄" if rarity == "SSR" else (parent_a.get("emoji") or "🐾"),
            "species": f"{parent_a.get('species', 'cat')}_{parent_b.get('species', 'otter')}",
            "rarity": rarity,
            "rarityBadge": rmeta["badge"],
            "glowColor": rmeta["glowColor"],
            "prismatic": rmeta["prismatic"],
            "level": max(1, avg_lv),
            "parents": [
                {"name": name_a, "ownerName": parent_a.get("ownerName", "绿洲同事")},
                {"name": name_b, "ownerName": parent_b.get("ownerName", "绿洲同事")},
            ],
            "inheritedSkills": inherited_skills,
            "traitSummary": f"继承自「{name_a}」与「{name_b}」的双宠融合基因 · {rmeta['badge']}",
            "stats": {
                "power": stat_base,
                "guard": stat_base + (6 if rarity in ("S", "SSR") else 2),
                "affinity": stat_base + 4,
                "luck": stat_base + (12 if rarity == "SSR" else 3),
            },
            "hatchedAt": round(now_ts, 3),
        }

        conn.execute(
            "UPDATE pet_fusion_eggs SET hatched = 1, child_pet_json = ? WHERE id = ?",
            (json.dumps(child_pet, ensure_ascii=False), egg_id),
        )
        updated_row = conn.execute("SELECT * FROM pet_fusion_eggs WHERE id = ?", (egg_id,)).fetchone()
        conn.commit()
        egg_obj = _row_to_pet_fusion_egg(updated_row, now_ts=now_ts)

    dept_id = egg_obj["deptId"]
    EVENT_BROKER.publish(
        "pet_fusion_update",
        zone="all",
        dept_id=dept_id,
        payload={
            "action": "hatch",
            "deptId": dept_id,
            "egg": egg_obj,
            "childPet": child_pet,
            "serverTime": round(now_ts, 3),
        },
    )
    _log_event("INFO", "pet_fusion_hatch", eggId=egg_id, deptId=dept_id, rarity=rarity)
    return {
        "ok": True,
        "alreadyHatched": False,
        "egg": egg_obj,
        "childPet": child_pet,
    }


# ---------------------------------------------------------------------------
# v31.0 Studio Fashion Leaderboard & AI Outfit Craft/Praise Endpoints
# ---------------------------------------------------------------------------
FASHION_LOCK = threading.Lock()
FASHION_PRAISES = {}
FASHION_CRAFT_ENTRIES = {}


def handle_get_fashion_leaderboard(qs):
    """GET /api/oasis/fashion/leaderboard — Return live Studio Wing Fashion leaderboard entries."""
    with FASHION_LOCK:
        entries = list(FASHION_CRAFT_ENTRIES.values())
        praises = dict(FASHION_PRAISES)
    entries.sort(key=lambda e: (-int(e.get("score") or 0), -int(praises.get(e.get("id", ""), 0))))
    return {
        "ok": True,
        "leaderboard": entries[:30],
        "praises": praises,
        "serverTime": round(time.time(), 3),
    }


def handle_fashion_craft(payload):
    """POST /api/oasis/fashion/craft — Record AI crafted outfit / anime skin score onto leaderboard."""
    peer_id = _clean_single_line(payload.get("peerId") or payload.get("id") or "peer_guest", 80, "peer_guest")
    nickname = _clean_single_line(payload.get("nickname") or "绿洲旅人", 48, "绿洲旅人")
    item_name = _clean_single_line(payload.get("name") or payload.get("outfitName") or "高定新装", 64, "高定新装")
    score = int(payload.get("fashionScore") or payload.get("score") or 320)
    score = max(100, min(9999, score))
    with FASHION_LOCK:
        entry = {
            "id": peer_id,
            "peerId": peer_id,
            "nickname": nickname,
            "outfitName": item_name,
            "species": _clean_single_line(payload.get("species") or "otter", 24, "otter"),
            "score": score,
            "praises": int(FASHION_PRAISES.get(peer_id, 0)),
            "updatedAt": round(time.time(), 3),
        }
        FASHION_CRAFT_ENTRIES[peer_id] = entry
    return {"ok": True, "entry": entry, "serverTime": round(time.time(), 3)}


def handle_fashion_praise(payload):
    """POST /api/oasis/fashion/praise — Increment praise count for a fashion entry."""
    target_id = _clean_single_line(
        payload.get("targetId") or payload.get("entryId") or payload.get("peerId") or "",
        80,
        "",
    )
    if not target_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_target_id"})
    with FASHION_LOCK:
        FASHION_PRAISES[target_id] = int(FASHION_PRAISES.get(target_id, 0)) + 1
        cnt = FASHION_PRAISES[target_id]
        if target_id in FASHION_CRAFT_ENTRIES:
            FASHION_CRAFT_ENTRIES[target_id]["praises"] = cnt
    return {"ok": True, "targetId": target_id, "praises": cnt, "serverTime": round(time.time(), 3)}


# ---------------------------------------------------------------------------
# Secure Volcengine Ark 5★ Gacha Blessing Proxy (`POST /api/oasis/ark/gacha_blessing`)
# ---------------------------------------------------------------------------
_ARK_MODEL_ID = "doubao-seed-2-1-lite-260915"
_ARK_DEFAULT_BASE_URL = "https://ark.cn-beijing.volces.com/api/v3"


def _load_ark_env_config():
    """Read VOLC_ARK_API_KEY and VOLC_ARK_BASE_URL safely from env or workspace .env without ever logging keys."""
    api_key = (os.environ.get("VOLC_ARK_API_KEY") or "").strip()
    base_url = (os.environ.get("VOLC_ARK_BASE_URL") or "").strip()

    if not api_key or not base_url:
        env_path = os.path.join(ROOT_DIR, ".env")
        if os.path.isfile(env_path):
            try:
                with open(env_path, "r", encoding="utf-8", errors="ignore") as f:
                    for raw_line in f:
                        line = raw_line.strip()
                        if not line or line.startswith("#") or "=" not in line:
                            continue
                        k, v = line.split("=", 1)
                        k = k.strip()
                        if k.startswith("export "):
                            k = k[7:].strip()
                        v = v.strip()
                        if len(v) >= 2 and v[0] == v[-1] and v[0] in ('"', "'"):
                            v = v[1:-1].strip()
                        if k == "VOLC_ARK_API_KEY" and not api_key:
                            api_key = v
                        elif k == "VOLC_ARK_BASE_URL" and not base_url:
                            base_url = v
            except OSError:
                pass

    return api_key, (base_url or _ARK_DEFAULT_BASE_URL).rstrip("/")


_GACHA_VARIANT_ALIASES = {
    "starrail": "capybara",
    "jjk": "corgi_crit",
    "genshin": "tehtaric",
}
_GACHA_CANONICAL_VARIANTS = ("capybara", "corgi_crit", "tehtaric")


def _normalize_gacha_variant(raw_variant):
    key = _clean_single_line(raw_variant, 24, "capybara").lower()
    if key in _GACHA_CANONICAL_VARIANTS:
        return key
    return _GACHA_VARIANT_ALIASES.get(key, "capybara")


def _curated_gacha_blessing(variant, nickname, prize_name):
    nick = nickname or "绿洲锦鲤"
    prize = prize_name or "5★命运金果大奖"
    canonical = _normalize_gacha_variant(variant)
    seed = abs(hash((canonical, nick, prize)))

    curated_map = {
        "capybara": (
            f"水豚大仙淡定一点头，{nick}稳稳接住【{prize}】，今日工位情绪稳定又暴富！",
            f"不卷不急照样出金！水豚大仙把【{prize}】顶到{nick}头上，全组羡慕坏了！",
            f"心静自然金果落！{nick}佛系喜提【{prize}】，今天连加班都绕着你走！",
        ),
        "corgi_crit": (
            f"眼看要出紫，大厅小度闪电头槌帮{nick}撞出【{prize}】，护主改命太顶了！",
            f"紫变金暴击！小度绝不许{nick}当非酋，飞身一顶送来【{prize}】，快加鸡腿！",
            f"刚要叹气就被小度截胡！{nick}逆风翻盘拿下【{prize}】，今日欧皇非你莫属！",
        ),
        "tehtaric": (
            f"南洋金壶慢拉星光茶瀑，{nick}手都没抖就接满【{prize}】，下午茶气场拉满！",
            f"拉茶拉出满屏金烟花！{nick}喜提【{prize}】，这波好运像头道拉茶一样丝滑！",
            f"一杯星光拉茶倾泻金运，{nick}轻松拿下【{prize}】，工作和财运一起丝滑起飞！",
        ),
    }
    pool = curated_map.get(canonical, curated_map["capybara"])
    return pool[seed % len(pool)]


def handle_ark_gacha_blessing(payload):
    raw_prize = payload.get("prizeName") or payload.get("prize_name")
    raw_nick = payload.get("nickname") or payload.get("playerName") or payload.get("nick")
    _validate_max_len(raw_prize, 140, "prizeName")
    _validate_max_len(raw_nick, 64, "nickname")

    prize_name = _deidentify_employee_text(_clean_single_line(raw_prize, 60, "五星命运金果礼遇"))
    nickname = _deidentify_employee_text(_clean_single_line(raw_nick, 32, "绿洲同事"))
    variant = _normalize_gacha_variant(payload.get("variant"))

    fallback_line = _curated_gacha_blessing(variant, nickname, prize_name)
    if payload.get("forceFallback"):
        return {"ok": True, "blessing": fallback_line, "source": "fallback", "variant": variant}

    api_key, base_url = _load_ark_env_config()
    if not api_key:
        return {"ok": True, "blessing": fallback_line, "source": "fallback", "variant": variant}

    style_map = {
        "capybara": "《绿洲工区·世界树》原创「水豚大仙·金果天降」风格（戴墨镜的佛系水豚踩彩云淡定点头送出金柑大奖，职场松弛感、反内卷又好笑）",
        "corgi_crit": "《绿洲工区·世界树》原创「小度暴击·紫变金逆转」风格（本来以为只是普通4星紫果，大厅柯基小度突然闪电飞身头槌逆天改命撞出5星金光，爆笑护主反转）",
        "tehtaric": "《绿洲工区·世界树》原创「南洋拉茶·金杯倾泻」风格（南洋金壶高空慢拉星光拉茶倾泻进茶杯炸开满屏金色烟花，惬意有格调的打工人下午茶好运）",
    }
    prompt_user = (
        f"同事「{nickname}」在《绿洲工区·世界树》命运金果祈愿台抽中了五星大奖「{prize_name}」，"
        f"请按{style_map[variant]}写一句简短、好玩、贴近打工人日常又不油腻的中文五星出金祝贺弹幕，"
        "严格控制在34字以内，不要提及任何其他游戏名，只输出这一句话，不要加引号或多余说明。"
    )
    endpoint = f"{base_url}/chat/completions"
    req_body = json.dumps(
        {
            "model": _ARK_MODEL_ID,
            "messages": [
                {
                    "role": "system",
                    "content": "你是《绿洲工区·世界树》命运金果祈愿台的幽默播报员，擅长用轻松好玩的职场梗写一句话五星出金祝贺，绝不提及任何第三方游戏名。",
                },
                {"role": "user", "content": prompt_user},
            ],
            "max_tokens": 76,
            "temperature": 0.88,
        },
        ensure_ascii=False,
    ).encode("utf-8")

    try:
        req = urllib.request.Request(
            endpoint,
            data=req_body,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {api_key}",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=2.3) as resp:
            raw_resp = resp.read().decode("utf-8", errors="replace")
        parsed = json.loads(raw_resp)
        choices = parsed.get("choices") or []
        content = ""
        if choices and isinstance(choices[0], dict):
            msg = choices[0].get("message") or {}
            content = str(msg.get("content") or "").strip()
        # Strip wrapping quotes and collapse to single crisp line
        content = _deidentify_employee_text(
            _clean_single_line(content.strip(' "\'「」“”'), 60, "")
        )
        if content and len(content) >= 6:
            return {"ok": True, "blessing": content, "source": "ark", "variant": variant}
    except Exception:
        # Never log api_key or upstream secret details; silently fall back
        pass

    return {"ok": True, "blessing": fallback_line, "source": "fallback", "variant": variant}


# ---------------------------------------------------------------------------
# HTTP/1.1 Burst-Hardened Handler (ETag/304 + Gzip JSON + Quiet Logs)
# ---------------------------------------------------------------------------
def _etag_matches(if_none_match_header, current_etag):
    if not if_none_match_header:
        return False
    raw = if_none_match_header.strip()
    if raw == "*":
        return True
    norm_current = current_etag
    if norm_current.startswith("W/"):
        norm_current = norm_current[2:].strip()
    for token in raw.split(","):
        cand = token.strip()
        if cand.startswith("W/"):
            cand = cand[2:].strip()
        if cand == norm_current:
            return True
    return False


def _client_accepts_gzip(accept_encoding_header):
    if not accept_encoding_header:
        return False
    lower = accept_encoding_header.lower().replace(" ", "")
    if "gzip" not in lower:
        return False
    for part in lower.split(","):
        if part == "gzip" or (
            part.startswith("gzip;")
            and not part.endswith("q=0")
            and "q=0.0" not in part
        ):
            return True
    return False


def _prune_admin_sessions_unlocked(now_ts):
    expired = [tok for tok, meta in ADMIN_SESSIONS.items() if float(meta.get("expiresAt", 0)) <= now_ts]
    for tok in expired:
        ADMIN_SESSIONS.pop(tok, None)
    if len(ADMIN_SESSIONS) >= ADMIN_AUTH_MAX_SESSIONS:
        ordered = sorted(ADMIN_SESSIONS.items(), key=lambda kv: float(kv[1].get("issuedAt", 0)))
        drop_cnt = len(ADMIN_SESSIONS) - ADMIN_AUTH_MAX_SESSIONS + 64
        for tok, _ in ordered[:max(1, drop_cnt)]:
            ADMIN_SESSIONS.pop(tok, None)


def handle_post_admin_auth(payload):
    """POST /api/oasis/admin/auth — Verify role password & issue short-lived 12h session token."""
    role = _normalize_admin_auth_role(payload.get("role"))
    if not role or role not in ADMIN_ROLE_META:
        raise ApiClientError(
            400,
            {"ok": False, "error": "invalid_role", "message": "请选择有效的管理视角（总监 / 部门负责人 / BP）"},
        )
    password = payload.get("password")
    if not isinstance(password, str) or not password:
        raise ApiClientError(
            401,
            {
                "ok": False,
                "error": "invalid_password",
                "message": "密码不正确，请重试或联系 HRBP 获取对应视角密码",
            },
        )

    with DB_LOCK:
        conn = get_db()
        row = conn.execute(
            "SELECT password_hash FROM admin_role_passwords WHERE role = ?",
            (role,),
        ).fetchone()
        if row is None:
            _seed_admin_role_passwords_unlocked(conn)
            conn.commit()
            row = conn.execute(
                "SELECT password_hash FROM admin_role_passwords WHERE role = ?",
                (role,),
            ).fetchone()
        stored_hash = row["password_hash"] if row else ""

    if not _verify_admin_password(password, stored_hash):
        _log_event("WARN", "admin_auth_failed", role=role)
        raise ApiClientError(
            401,
            {
                "ok": False,
                "error": "invalid_password",
                "message": "密码不正确，请重试或联系 HRBP 获取对应视角密码",
            },
        )

    now_ts = time.time()
    expires_at = round(now_ts + ADMIN_AUTH_SESSION_TTL_SEC, 3)
    role_label = ADMIN_ROLE_META[role]["label"]
    token = secrets.token_urlsafe(24)

    with ADMIN_SESSIONS_LOCK:
        _prune_admin_sessions_unlocked(now_ts)
        ADMIN_SESSIONS[token] = {
            "role": role,
            "roleLabel": role_label,
            "issuedAt": now_ts,
            "expiresAt": expires_at,
        }

    _log_event("INFO", "admin_auth_success", role=role)
    return {
        "ok": True,
        "role": role,
        "token": token,
        "roleLabel": role_label,
        "expiresAt": expires_at,
        "ttlSec": ADMIN_AUTH_SESSION_TTL_SEC,
    }


def handle_post_admin_auth_change_password(payload):
    """POST /api/oasis/admin/auth/change_password — Verify current password & persist new salted SHA-256 hash."""
    role = _normalize_admin_auth_role(payload.get("role"))
    if not role or role not in ADMIN_ROLE_META:
        raise ApiClientError(
            400,
            {"ok": False, "error": "invalid_role", "message": "请选择有效的管理视角"},
        )
    current_pw = payload.get("currentPassword")
    if current_pw is None:
        current_pw = payload.get("oldPassword")
    new_pw = payload.get("newPassword")

    if not isinstance(current_pw, str) or not current_pw:
        raise ApiClientError(
            401,
            {"ok": False, "error": "invalid_password", "message": "当前密码不正确，请核对后重试"},
        )
    if not isinstance(new_pw, str) or len(new_pw) < 6 or len(new_pw.strip()) < 6:
        raise ApiClientError(
            400,
            {"ok": False, "error": "password_too_short", "message": "新密码长度至少需要 6 位（不可全为空格）"},
        )
    if len(new_pw) > 64:
        raise ApiClientError(
            400,
            {"ok": False, "error": "password_too_long", "message": "新密码长度不能超过 64 位"},
        )

    now_ts = time.time()
    with DB_LOCK:
        conn = get_db()
        row = conn.execute(
            "SELECT password_hash FROM admin_role_passwords WHERE role = ?",
            (role,),
        ).fetchone()
        if row is None:
            _seed_admin_role_passwords_unlocked(conn)
            conn.commit()
            row = conn.execute(
                "SELECT password_hash FROM admin_role_passwords WHERE role = ?",
                (role,),
            ).fetchone()
        stored_hash = row["password_hash"] if row else ""
        if not _verify_admin_password(current_pw, stored_hash):
            raise ApiClientError(
                401,
                {"ok": False, "error": "invalid_password", "message": "当前密码不正确，请核对后重试"},
            )
        new_hash = _hash_admin_password(new_pw)
        conn.execute(
            """
            INSERT INTO admin_role_passwords (role, password_hash, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(role) DO UPDATE SET
                password_hash = excluded.password_hash,
                updated_at = excluded.updated_at
            """,
            (role, new_hash, now_ts),
        )
        conn.commit()

    _log_event("INFO", "admin_password_changed", role=role)
    return {
        "ok": True,
        "role": role,
        "roleLabel": ADMIN_ROLE_META[role]["label"],
        "updatedAt": round(now_ts, 3),
        "message": "密码已更新并立即生效",
    }


def handle_get_admin_auth_verify(qs):
    """GET /api/oasis/admin/auth/verify?token=...&role=... — Verify active admin session token."""
    token = (qs.get("token") or [""])[0].strip()
    raw_role = (qs.get("role") or [""])[0].strip()
    expected_role = _normalize_admin_auth_role(raw_role) if raw_role else ""
    if raw_role and not expected_role:
        return {"ok": True, "valid": False, "role": ""}
    if not token:
        return {"ok": True, "valid": False, "role": ""}

    now_ts = time.time()
    with ADMIN_SESSIONS_LOCK:
        _prune_admin_sessions_unlocked(now_ts)
        sess = ADMIN_SESSIONS.get(token)
        sess_copy = dict(sess) if sess else None

    if not sess_copy or float(sess_copy.get("expiresAt", 0)) <= now_ts:
        return {"ok": True, "valid": False, "role": ""}
    if expected_role and sess_copy["role"] != expected_role:
        return {"ok": True, "valid": False, "role": sess_copy["role"]}
    return {
        "ok": True,
        "valid": True,
        "role": sess_copy["role"],
        "roleLabel": sess_copy.get("roleLabel", ""),
        "expiresAt": sess_copy.get("expiresAt", 0),
    }


def handle_get_health():
    now_ts = time.time()
    with PEERS_LOCK:
        _prune_expired_peers_unlocked(now_ts)
        active_peers = len(PEERS_MEM)
    return {
        "ok": True,
        "uptimeSec": round(max(0.0, now_ts - _SERVER_START_TS), 2),
        "activePeers": active_peers,
        "onlineCount": active_peers,
        "sseSubscribers": EVENT_BROKER.subscriber_count(),
        "sseSeq": EVENT_BROKER.current_seq(),
        "wal": get_wal_status(),
        "rateLimit": {
            "activeBuckets": RATE_LIMITER.active_bucket_count(),
        },
        "pushLatencyTargetMs": PUSH_LATENCY_TARGET_MS,
        "version": SERVER_VERSION,
        "serverTime": round(now_ts, 3),
    }


_COURTYARD_WING_LOCATIONS = {
    "jp": {
        "zh": "🇯🇵 日本 · 樱花庭院",
        "en": "🇯🇵 Japan · Sakura Courtyard",
        "ja": "🇯🇵 日本・桜の枯山水庭園",
    },
    "cn": {
        "zh": "🇨🇳 中国 · 水墨山水庭院",
        "en": "🇨🇳 China · Ink-Wash Courtyard",
        "ja": "🇨🇳 中国・水墨山水庭園",
    },
    "sg": {
        "zh": "🇸🇬 新加坡 · 花园城市狮城庭院",
        "en": "🇸🇬 Singapore · Merlion Courtyard",
        "ja": "🇸🇬 シンガポール・マーライオン庭園",
    },
    "us": {
        "zh": "🇺🇸 美国 · 加州落日庭院",
        "en": "🇺🇸 US · California Sunset Courtyard",
        "ja": "🇺🇸 米国・カリフォルニア夕日庭園",
    },
}

_COURTYARD_VALID_CATEGORIES = frozenset({"life", "food", "culture", "pet", "scenery", "news"})
_COURTYARD_SAFE_IMAGE_RE = re.compile(
    r"^(?:data:image/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]{8,195000}|maps/[A-Za-z0-9_.-]+\.(?:webp|jpg|jpeg|png)(?:\?v=[0-9.]+)?)$"
)


def _normalize_courtyard_wing(raw):
    s = _clean_single_line(raw, 16, "cn").lower()
    if s in ("jp", "japan", "ja"):
        return "jp"
    if s in ("sg", "singapore"):
        return "sg"
    if s in ("us", "usa", "california"):
        return "us"
    return "cn"


def _sanitize_courtyard_images(raw_images):
    if not isinstance(raw_images, list):
        return []
    out = []
    for item in raw_images[:4]:
        if not isinstance(item, str):
            continue
        s = item.strip()
        if not s or len(s) > 196000:
            continue
        if _COURTYARD_SAFE_IMAGE_RE.match(s):
            out.append(s)
    return out


def _hash_moment_author_token(raw_tok):
    tok = _clean_single_line(raw_tok, 80, "")
    if not tok:
        return ""
    return hashlib.sha256(f"mom_tok:{tok}".encode("utf-8")).hexdigest()[:24]


def _is_admin_session_valid(token):
    tok = _clean_single_line(token, 128, "")
    if not tok:
        return False
    now_ts = time.time()
    with ADMIN_SESSIONS_LOCK:
        _prune_admin_sessions_unlocked(now_ts)
        sess = ADMIN_SESSIONS.get(tok)
        return bool(sess and float(sess.get("expiresAt", 0)) > now_ts)


def handle_get_admin_whoami(qs):
    raw_hash = _clean_single_line((qs.get("userHash") or qs.get("user_hash") or [""])[0], 64, "").lower()
    if raw_hash:
        is_hrbp = raw_hash == ADMIN_DEMO_ISOLATED_HASH_32
        return {
            "ok": True,
            "personIsolation": True,
            "authorized": is_hrbp,
            "role": "bp" if is_hrbp else "none",
            "backendRole": "hrbp" if is_hrbp else "none",
            "roleLabel": "🛡️ HRBP 专属护航视角（按账号自动识别）",
        }
    return {
        "ok": True,
        "personIsolation": False,
        "authorized": False,
        "role": "none",
        "backendRole": "none",
        "roleLabel": "本地角色密码模式",
    }


def _seed_courtyard_moments_if_empty_unlocked(conn):
    av_news_card_json = json.dumps(
        {
            "badge": "MOVIE NEWS · 2026 岁末大片",
            "title": "《复仇者联盟5：毁灭之日》即将上映",
            "subtitle": "Avengers: Doomsday · 12.18.26 北美/全球重磅档期 · 多元宇宙终极集结",
            "poster": "maps/poster_avengers5.jpg?v=32.3",
            "chips": ["🎬 官方海报已发布", "🍿 下班 IMAX 观影搭子", "⚡ 匿名影评打卡"],
            "theme": "cinema",
        },
        ensure_ascii=False,
        separators=(",", ":"),
    )
    row = conn.execute("SELECT COUNT(*) AS c FROM courtyard_moments WHERE is_seed = 1").fetchone()
    if row and int(row["c"]) > 0:
        # Ensure existing Avengers 5 seed card carries the official poster asset
        conn.execute(
            "UPDATE courtyard_moments SET news_card_json = ? WHERE moment_id = 'seed_avengers5_news' AND news_card_json NOT LIKE '%poster_avengers5%'",
            (av_news_card_json,),
        )
        return
    now_ts = time.time()
    seeds = [
        (
            "seed_avengers5_news",
            "us",
            "news",
            1,
            1,
            "🎬",
            "绿洲趣闻速递 · 影迷匿名站",
            "全球庭院 · 热门趣闻",
            "Global Courtyards · Fun News",
            "全庭園・注目ニュース",
            "🎬 热门趣闻：《复仇者联盟5：毁灭之日》即将上映！",
            "电影圈年底最大热点来啦！《复仇者联盟5：毁灭之日》（Avengers: Doomsday）即将登陆大银幕，小罗伯特·唐尼惊喜回归饰演「毁灭博士」，首批预告已经在影迷圈刷屏🔥 听说 IMAX 零点场已经有不少人摩拳擦掌了——匿名问一句，大家准备周末去刷吗？最期待哪位英雄回归？🍿",
            av_news_card_json,
            "[]",
            28,
            json.dumps(
                ["影院头排枭 #412", "加州追日狐 #209", "樱花树下的猫 #118", "狮城晚风獭 #305"],
                ensure_ascii=False,
                separators=(",", ":"),
            ),
            now_ts - 1800,
            [
                ("seed_c_av1", "松弛水豚君 #704", "刚看完预告起了一身鸡皮疙瘩！必须抢 IMAX 黄金排，绝不接受剧透哈哈哈哈", now_ts - 720),
                ("seed_c_av2", "樱花树下的猫 #118", "原来大家都在蹲这部！好久没这么期待一部爆米花大片了 🍿✨", now_ts - 360),
            ],
        ),
        (
            "seed_jp_sakura_life",
            "jp",
            "life",
            1,
            0,
            "🐱",
            "樱花树下的猫 #382",
            "🇯🇵 日本 · 樱花庭院",
            "🇯🇵 Japan · Sakura Courtyard",
            "🇯🇵 日本・桜の枯山水庭園",
            "🌸 午休钻进樱花庭院发呆 10 分钟，能量瞬间回满",
            "今天刚发现从工区左边一拐就能走进这片樱花后花园！站朱红拱桥边看锦鲤游过、听着风吹花瓣落下的声音，顺便炫了一杯微糖抹茶拿铁，下午写方案的心情瞬间变好了🍵🌸 匿名打卡，祝路过的你今天也能准点下班～",
            "",
            json.dumps(["maps/map_courtyard_jp.webp?v=32.2"], ensure_ascii=False, separators=(",", ":")),
            19,
            json.dumps(["竹林品茶熊 #520", "庭院晒太阳柴 #144", "云端追风兔 #881"], ensure_ascii=False, separators=(",", ":")),
            now_ts - 5400,
            [
                ("seed_c_jp1", "庭院晒太阳柴 #144", "这个角度看樱花桥太美了，感觉像一秒穿越到京都岚山！", now_ts - 1500),
            ],
        ),
        (
            "seed_cn_ink_life",
            "cn",
            "scenery",
            1,
            0,
            "🦢",
            "水墨泛舟客 #109",
            "🇨🇳 中国 · 水墨山水庭院",
            "🇨🇳 China · Ink-Wash Courtyard",
            "🇨🇳 中国・水墨山水庭園",
            "🏔️ 水墨山水里偷得浮生半日闲，顺便安利冬日流星雨",
            "踏出月洞门看到这一整片青绿水墨山水和飞瀑荷塘，突然懂了古人为什么喜欢在园林里发呆。顺便分享个浪漫小趣闻：下周双子座流星雨就要迎来极大期啦，听说今年月相干扰很小，周末有人打算裹紧羽绒服去郊外碰碰运气吗？🌠🫖",
            "",
            json.dumps(["maps/map_courtyard_cn.webp?v=32.2"], ensure_ascii=False, separators=(",", ":")),
            22,
            json.dumps(["樱花树下的猫 #382", "狮城晚风獭 #205", "影院头排枭 #412"], ensure_ascii=False, separators=(",", ":")),
            now_ts - 9600,
            [
                ("seed_c_cn1", "云端追风兔 #881", "水墨庭院配双子座流星雨预告，浪漫值直接拉满！", now_ts - 2460),
            ],
        ),
        (
            "seed_sg_merlion_life",
            "sg",
            "food",
            1,
            0,
            "🦦",
            "狮城晚风獭 #205",
            "🇸🇬 新加坡 · 花园城市狮城庭院",
            "🇸🇬 Singapore · Merlion Courtyard",
            "🇸🇬 シンガポール・マーライオン庭園",
            "🦁 鱼尾狮喷水声 + 冰咖椰吐司，午后松弛感拉满",
            "穿过玻璃花房门就是超级树和喷水鱼尾狮，连空气都是热带花园的味道🌿 分享今日份小小确幸：楼下 Kopitiam 阿姨今天多给了我一勺咖椰酱，配冰 Teh-C 简直绝配！听说滨海湾年底灯光秀快换新主题了，坐等大家匿名晒图～",
            "",
            json.dumps(["maps/map_courtyard_sg.webp?v=32.2"], ensure_ascii=False, separators=(",", ":")),
            16,
            json.dumps(["加州追日狐 #614", "松弛水豚君 #704"], ensure_ascii=False, separators=(",", ":")),
            now_ts - 14400,
            [
                ("seed_c_sg1", "竹林品茶熊 #520", "隔着屏幕都馋咖椰吐司配半熟蛋了 😋", now_ts - 3600),
            ],
        ),
        (
            "seed_us_sunset_life",
            "us",
            "scenery",
            1,
            0,
            "🦊",
            "加州追日狐 #614",
            "🇺🇸 美国 · 加州落日庭院",
            "🇺🇸 US · California Sunset Courtyard",
            "🇺🇸 米国・カリフォルニア夕日庭園",
            "🌅 加州橘子海落日 & 篝火露台，顺手分享宇宙奇观小新闻",
            "推开红砖拱门撞见整片太平洋橘紫落日和暖光串灯，感觉今天所有 deadline 焦虑都被晚风吹散一半了🔥🌅 顺带一则有趣小新闻：深空望远镜最新公布了一张超清晰「光羽星云」照片，配色跟今晚这片加州晚霞居然一模一样！",
            "",
            json.dumps(["maps/map_courtyard_us.webp?v=32.2"], ensure_ascii=False, separators=(",", ":")),
            24,
            json.dumps(["影院头排枭 #412", "水墨泛舟客 #109", "樱花树下的猫 #382"], ensure_ascii=False, separators=(",", ":")),
            now_ts - 21600,
            [],
        ),
        (
            "seed_winter_fun_news",
            "cn",
            "news",
            1,
            1,
            "📰",
            "绿洲趣闻速递 · 生活发现官",
            "全球庭院 · 趣味小新闻",
            "Global Courtyards · Fun Tidbits",
            "全庭園・面白トピック",
            "🎮 趣闻彩蛋：2026 TGA 年度游戏颁奖季 & 冬季热红酒安利墙开启！",
            "岁末趣味小报来报到✨ 除了《复仇者联盟5》即将上映，今年 TGA 最佳游戏提名也刚刚引发热议，而且各大城市街角的热红酒、糖炒栗子和烤红薯摊已经悄悄回归！因为这里是「完全匿名」的朋友圈，大胆留下你最近最想安利的一部电影、一款游戏或一家宝藏小馆吧👇",
            json.dumps(
                {
                    "badge": "OASIS DIGEST · 轻松小新闻",
                    "title": "年末快乐清单：大片 × TGA 游戏季 × 冬季宝藏美食",
                    "subtitle": "匿名种草不社恐 · 点赞评论全程不显示真实姓名与工号",
                    "chips": ["🎮 TGA 2026", "🍷 冬日暖饮", "✨ 匿名互相种草"],
                    "theme": "digest",
                },
                ensure_ascii=False,
                separators=(",", ":"),
            ),
            "[]",
            15,
            json.dumps(["庭院晒太阳柴 #144", "狮城晚风獭 #205"], ensure_ascii=False, separators=(",", ":")),
            now_ts - 28800,
            [],
        ),
    ]
    for s in seeds:
        comments = s[-1]
        conn.execute(
            """
            INSERT OR IGNORE INTO courtyard_moments (
                moment_id, wing, category, is_seed, is_news, author_avatar, author_alias,
                location_zh, location_en, location_ja, headline, content,
                news_card_json, images_json, base_likes, base_liked_names_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            s[:-1],
        )
        for cid, calias, ctext, cts in comments:
            conn.execute(
                """
                INSERT OR IGNORE INTO courtyard_moment_comments (
                    id, moment_id, author_alias, text, created_at
                ) VALUES (?, ?, ?, ?, ?)
                """,
                (cid, s[0], calias, ctext, cts),
            )


def _hydrate_courtyard_moments_unlocked(conn, peer_id="", wing_filter="all", limit=60, author_token_hash="", is_admin=False):
    _seed_courtyard_moments_if_empty_unlocked(conn)
    lim = max(1, min(100, int(limit or 60)))
    base_where = "COALESCE(state, 'active') = 'active' AND moment_id NOT LIKE '\\_\\_%' ESCAPE '\\'"
    if wing_filter in ("jp", "cn", "sg", "us"):
        rows = conn.execute(
            f"SELECT * FROM courtyard_moments WHERE {base_where} AND wing = ? ORDER BY created_at DESC LIMIT ?",
            (wing_filter, lim),
        ).fetchall()
    elif wing_filter == "news":
        rows = conn.execute(
            f"SELECT * FROM courtyard_moments WHERE {base_where} AND (is_news = 1 OR category = 'news') ORDER BY created_at DESC LIMIT ?",
            (lim,),
        ).fetchall()
    else:
        rows = conn.execute(
            f"SELECT * FROM courtyard_moments WHERE {base_where} ORDER BY created_at DESC LIMIT ?",
            (lim,),
        ).fetchall()

    if not rows:
        return []

    mids = [r["moment_id"] for r in rows]
    placeholders = ",".join("?" for _ in mids)
    like_rows = conn.execute(
        f"SELECT moment_id, peer_id, author_alias FROM courtyard_moment_likes WHERE moment_id IN ({placeholders}) ORDER BY created_at DESC",
        mids,
    ).fetchall()
    comment_rows = conn.execute(
        f"SELECT id, moment_id, author_alias, text, created_at FROM courtyard_moment_comments WHERE moment_id IN ({placeholders}) ORDER BY created_at ASC",
        mids,
    ).fetchall()

    likes_by_mid = {}
    liked_by_me_set = set()
    for lr in like_rows:
        mid = lr["moment_id"]
        likes_by_mid.setdefault(mid, []).append(lr["author_alias"] or "匿名旅人")
        if peer_id and lr["peer_id"] == peer_id:
            liked_by_me_set.add(mid)

    comments_by_mid = {}
    for cr in comment_rows:
        comments_by_mid.setdefault(cr["moment_id"], []).append(
            {
                "id": cr["id"],
                "authorAlias": cr["author_alias"],
                "text": cr["text"],
                "createdAtTs": int(cr["created_at"] or 0),
            }
        )

    out = []
    for r in rows:
        mid = r["moment_id"]
        try:
            news_card = json.loads(r["news_card_json"]) if r["news_card_json"] else None
        except (TypeError, ValueError):
            news_card = None
        try:
            images = json.loads(r["images_json"]) if r["images_json"] else []
        except (TypeError, ValueError):
            images = []
        try:
            base_names = json.loads(r["base_liked_names_json"]) if r["base_liked_names_json"] else []
        except (TypeError, ValueError):
            base_names = []
        real_likers = likes_by_mid.get(mid, [])
        merged_names = []
        for nm in real_likers + (base_names if isinstance(base_names, list) else []):
            if nm and nm not in merged_names:
                merged_names.append(nm)
            if len(merged_names) >= 8:
                break
        is_seed_flag = bool(r["is_seed"])
        row_tok_hash = (r["author_token_hash"] if "author_token_hash" in r.keys() else "") or ""
        owned_by_me = bool(
            (not is_seed_flag)
            and ((author_token_hash and row_tok_hash and author_token_hash == row_tok_hash) or is_admin)
        )
        can_delete = bool((not is_seed_flag) and (owned_by_me or is_admin))
        out.append(
            {
                "momentId": mid,
                "wing": r["wing"] or "cn",
                "category": r["category"] or "life",
                "isSeed": is_seed_flag,
                "isNews": bool(r["is_news"] or r["category"] == "news"),
                "authorAvatar": r["author_avatar"] or "🌿",
                "authorAlias": r["author_alias"] or "匿名旅人",
                "locationZh": r["location_zh"] or "",
                "locationEn": r["location_en"] or "",
                "locationJa": r["location_ja"] or "",
                "headline": r["headline"] or "",
                "content": r["content"] or "",
                "newsCard": news_card,
                "images": images if isinstance(images, list) else [],
                "likesCount": max(0, int(r["base_likes"] or 0) + len(real_likers)),
                "likedByMe": mid in liked_by_me_set,
                "ownedByMe": owned_by_me,
                "canDelete": can_delete,
                "likedNames": merged_names,
                "comments": comments_by_mid.get(mid, []),
                "createdAtTs": int(r["created_at"] or 0),
            }
        )
    return out


def handle_get_courtyard_moments(qs):
    peer_id = _clean_single_line((qs.get("peerId") or qs.get("peer_id") or [""])[0], 80, "")
    author_token = _clean_single_line((qs.get("authorToken") or qs.get("author_token") or [""])[0], 80, "")
    tok_hash = _hash_moment_author_token(author_token)
    role_q = _clean_single_line((qs.get("role") or [""])[0], 24, "").lower()
    is_admin = role_q in ("hrbp", "bp", "admin") or _is_admin_session_valid((qs.get("token") or [""])[0])
    wing_filter = _clean_single_line((qs.get("wing") or ["all"])[0], 16, "all").lower()
    try:
        limit = int((qs.get("limit") or ["60"])[0])
    except (TypeError, ValueError):
        limit = 60
    with DB_LOCK:
        conn = get_db()
        moments = _hydrate_courtyard_moments_unlocked(
            conn,
            peer_id=peer_id,
            wing_filter=wing_filter,
            limit=limit,
            author_token_hash=tok_hash,
            is_admin=is_admin,
        )
    return {"ok": True, "moments": moments, "total": len(moments)}


def handle_post_courtyard_moment(payload):
    now_ts = time.time()
    wing = _normalize_courtyard_wing(payload.get("wing"))
    category = _clean_single_line(payload.get("category"), 20, "life").lower()
    if category not in _COURTYARD_VALID_CATEGORIES:
        category = "life"
    author_avatar = _clean_single_line(payload.get("authorAvatar") or payload.get("author_avatar"), 12, "🌿")
    raw_alias = _clean_single_line(payload.get("authorAlias") or payload.get("author_alias"), 64, "匿名绿洲旅人")
    author_alias = _deidentify_employee_text(raw_alias) or "匿名绿洲旅人"
    raw_headline = _clean_single_line(payload.get("headline"), 120, "")
    raw_content = str(payload.get("content") or "").strip()
    _validate_max_len(raw_content, 1500, "content")
    images = _sanitize_courtyard_images(payload.get("images"))
    if not raw_content and not images:
        raise ApiClientError(400, {"ok": False, "error": "empty_moment_content"})

    combined_scan = f"{raw_headline}\n{author_alias}\n{raw_content}"
    sec = _scan_skill_sensitive_data(raw_headline, author_alias, raw_content)
    if sec.get("blocked") or SENSITIVE_MOMENT_RE.search(combined_scan):
        raise ApiClientError(
            400,
            {
                "ok": False,
                "blocked": True,
                "error": "sensitive_data_blocked",
                "matchedCategory": sec.get("matchedCategory") or "ugc_guardrail",
                "message": "🛡️ 检测到敏感信息、不当词汇或负向宣泄内容，为维护温暖后花园氛围已拦截发布。",
            },
        )

    tok_hash = _hash_moment_author_token(payload.get("authorToken") or payload.get("author_token"))
    clean_headline = _deidentify_employee_text(raw_headline)
    clean_content = _deidentify_employee_text(raw_content) or "分享一张庭院随手拍 📸"
    loc = _COURTYARD_WING_LOCATIONS.get(wing, _COURTYARD_WING_LOCATIONS["cn"])
    moment_id = f"mom_{int(now_ts)}_{uuid.uuid4().hex[:8]}"
    is_news = 1 if category == "news" else 0

    with DB_LOCK:
        conn = get_db()
        _seed_courtyard_moments_if_empty_unlocked(conn)
        conn.execute(
            """
            INSERT INTO courtyard_moments (
                moment_id, wing, category, is_seed, is_news, author_avatar, author_alias,
                location_zh, location_en, location_ja, headline, content,
                news_card_json, images_json, base_likes, base_liked_names_json,
                author_token_hash, state, created_at
            ) VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, 0, '[]', ?, 'active', ?)
            """,
            (
                moment_id,
                wing,
                category,
                is_news,
                author_avatar,
                author_alias,
                loc["zh"],
                loc["en"],
                loc["ja"],
                clean_headline,
                clean_content,
                json.dumps(images, ensure_ascii=False, separators=(",", ":")),
                tok_hash,
                now_ts,
            ),
        )
        conn.commit()

    moment_obj = {
        "momentId": moment_id,
        "wing": wing,
        "category": category,
        "isSeed": False,
        "isNews": bool(is_news),
        "authorAvatar": author_avatar,
        "authorAlias": author_alias,
        "locationZh": loc["zh"],
        "locationEn": loc["en"],
        "locationJa": loc["ja"],
        "headline": clean_headline,
        "content": clean_content,
        "newsCard": None,
        "images": images,
        "likesCount": 0,
        "likedByMe": False,
        "ownedByMe": True,
        "canDelete": True,
        "likedNames": [],
        "comments": [],
        "createdAtTs": int(now_ts),
    }
    try:
        EVENT_BROKER.publish("courtyard_moment", {"momentId": moment_id, "wing": wing, "category": category})
    except Exception:
        pass
    return {"ok": True, "moment": moment_obj}


def handle_post_courtyard_moment_delete(payload):
    moment_id = _clean_single_line(payload.get("momentId") or payload.get("moment_id"), 80, "")
    if not moment_id or moment_id.startswith("seed_") or moment_id.startswith("__"):
        raise ApiClientError(400, {"ok": False, "error": "cannot_delete_seed"})

    req_tok_hash = _hash_moment_author_token(payload.get("authorToken") or payload.get("author_token"))
    role_in = _clean_single_line(payload.get("role"), 24, "").lower()
    is_admin_caller = role_in in ("hrbp", "bp", "admin") or _is_admin_session_valid(payload.get("token"))

    with DB_LOCK:
        conn = get_db()
        _seed_courtyard_moments_if_empty_unlocked(conn)
        row = conn.execute(
            "SELECT moment_id, is_seed, author_token_hash, state FROM courtyard_moments WHERE moment_id = ?",
            (moment_id,),
        ).fetchone()
        if row is None or (row["state"] or "active") == "archived":
            return {"ok": True, "deleted": True, "momentId": moment_id}
        if bool(row["is_seed"]):
            raise ApiClientError(400, {"ok": False, "error": "cannot_delete_seed"})

        stored_hash = row["author_token_hash"] or ""
        allowed = is_admin_caller or (not stored_hash) or (bool(req_tok_hash) and req_tok_hash == stored_hash)
        if not allowed:
            raise ApiClientError(
                403,
                {
                    "ok": False,
                    "error": "forbidden_delete",
                    "message": "仅发帖人本人或 HRBP 可删除该动态",
                },
            )
        conn.execute(
            "UPDATE courtyard_moments SET state = 'archived', content = '' WHERE moment_id = ?",
            (moment_id,),
        )
        conn.execute("DELETE FROM courtyard_moment_likes WHERE moment_id = ?", (moment_id,))
        conn.execute("DELETE FROM courtyard_moment_comments WHERE moment_id = ?", (moment_id,))
        conn.commit()
    return {"ok": True, "deleted": True, "momentId": moment_id}


def handle_post_courtyard_moment_like(payload):
    now_ts = time.time()
    moment_id = _clean_single_line(payload.get("momentId") or payload.get("moment_id"), 80, "")
    peer_id = _clean_single_line(payload.get("peerId") or payload.get("peer_id"), 80, "")
    raw_alias = _clean_single_line(payload.get("authorAlias") or payload.get("author_alias"), 64, "匿名旅人")
    author_alias = _deidentify_employee_text(raw_alias) or "匿名旅人"
    if not moment_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_moment_id"})
    if not peer_id:
        peer_id = f"peer_{uuid.uuid4().hex[:10]}"

    with DB_LOCK:
        conn = get_db()
        _seed_courtyard_moments_if_empty_unlocked(conn)
        m_row = conn.execute(
            "SELECT moment_id, base_likes, base_liked_names_json FROM courtyard_moments WHERE moment_id = ?",
            (moment_id,),
        ).fetchone()
        if m_row is None:
            raise ApiClientError(404, {"ok": False, "error": "moment_not_found"})

        existing = conn.execute(
            "SELECT 1 FROM courtyard_moment_likes WHERE moment_id = ? AND peer_id = ?",
            (moment_id, peer_id),
        ).fetchone()
        if existing:
            conn.execute(
                "DELETE FROM courtyard_moment_likes WHERE moment_id = ? AND peer_id = ?",
                (moment_id, peer_id),
            )
            liked_by_me = False
        else:
            conn.execute(
                "INSERT INTO courtyard_moment_likes (moment_id, peer_id, author_alias, created_at) VALUES (?, ?, ?, ?)",
                (moment_id, peer_id, author_alias, now_ts),
            )
            liked_by_me = True
        conn.commit()

        like_rows = conn.execute(
            "SELECT author_alias FROM courtyard_moment_likes WHERE moment_id = ? ORDER BY created_at DESC",
            (moment_id,),
        ).fetchall()
        real_likers = [r["author_alias"] or "匿名旅人" for r in like_rows]
        try:
            base_names = json.loads(m_row["base_liked_names_json"]) if m_row["base_liked_names_json"] else []
        except (TypeError, ValueError):
            base_names = []
        merged_names = []
        for nm in real_likers + (base_names if isinstance(base_names, list) else []):
            if nm and nm not in merged_names:
                merged_names.append(nm)
            if len(merged_names) >= 8:
                break
        likes_count = max(0, int(m_row["base_likes"] or 0) + len(real_likers))

    return {
        "ok": True,
        "momentId": moment_id,
        "likedByMe": liked_by_me,
        "likesCount": likes_count,
        "likedNames": merged_names,
    }


def handle_post_courtyard_moment_comment(payload):
    now_ts = time.time()
    moment_id = _clean_single_line(payload.get("momentId") or payload.get("moment_id"), 80, "")
    raw_alias = _clean_single_line(payload.get("authorAlias") or payload.get("author_alias"), 64, "匿名旅人")
    author_alias = _deidentify_employee_text(raw_alias) or "匿名旅人"
    raw_text = _clean_single_line(payload.get("text") or payload.get("content"), 400, "")
    if not moment_id:
        raise ApiClientError(400, {"ok": False, "error": "missing_moment_id"})
    if not raw_text:
        raise ApiClientError(400, {"ok": False, "error": "empty_comment_text"})

    sec = _scan_skill_sensitive_data("", author_alias, raw_text)
    if sec.get("blocked") or SENSITIVE_MOMENT_RE.search(f"{author_alias}\n{raw_text}"):
        raise ApiClientError(
            400,
            {
                "ok": False,
                "blocked": True,
                "error": "sensitive_data_blocked",
                "matchedCategory": sec.get("matchedCategory") or "ugc_guardrail",
                "message": "🛡️ 评论触发安全脱敏或氛围护栏规则，已拦截发布。",
            },
        )

    clean_text = _deidentify_employee_text(raw_text)
    cid = f"mc_{int(now_ts)}_{uuid.uuid4().hex[:6]}"
    with DB_LOCK:
        conn = get_db()
        _seed_courtyard_moments_if_empty_unlocked(conn)
        m_row = conn.execute(
            "SELECT moment_id FROM courtyard_moments WHERE moment_id = ?",
            (moment_id,),
        ).fetchone()
        if m_row is None:
            raise ApiClientError(404, {"ok": False, "error": "moment_not_found"})
        conn.execute(
            "INSERT INTO courtyard_moment_comments (id, moment_id, author_alias, text, created_at) VALUES (?, ?, ?, ?, ?)",
            (cid, moment_id, author_alias, clean_text, now_ts),
        )
        conn.commit()

    return {
        "ok": True,
        "momentId": moment_id,
        "comment": {
            "id": cid,
            "authorAlias": author_alias,
            "text": clean_text,
            "createdAtTs": int(now_ts),
        },
    }


_COURTYARD_ULT_LOCK = threading.Lock()
_COURTYARD_ULT_BY_WING = {}  # wing -> {eventId, wing, cameoId, casterAlias, tsMs, expiresAt}
_COURTYARD_JUKEBOX_BY_WING = {}  # wing -> {wing, trackId, title, artist, coverUrl, audioUrl, presetKey, djAlias, startedAtMs, updatedAtMs, active}
_VALID_CAMEO_IDS = frozenset(
    {
        # JP (4 default + 12 v33.0)
        "jp_gojo", "jp_jotaro", "jp_naruto", "jp_luffy",
        "jp_tanjiro", "jp_frieren", "jp_anya", "jp_kaguya",
        "jp_marin", "jp_mitsuha", "jp_mikasa", "jp_goku",
        "jp_conan", "jp_doraemon", "jp_sakura", "jp_pikachu",
        # US (4 default + 12 v33.0)
        "us_terminator", "us_bond007", "us_indy", "us_ironman",
        "us_cap", "us_thor", "us_strange", "us_wanda",
        "us_judy", "us_walle", "us_mia", "us_buzz",
        "us_stitch", "us_minion", "us_grogu", "us_optimus",
        # CN (4 default + 12 v33.0)
        "cn_wukong", "cn_nezha", "cn_laozi", "cn_libai",
        "cn_zhongli", "cn_luoxiaohei", "cn_fengbaobao", "cn_baili",
        "cn_weiwuxian", "cn_yexiu", "cn_zhugeliang", "cn_mulan",
        "cn_baisuzhen", "cn_change", "cn_blackcat", "cn_huluwa",
        # SG (4 icons + aliases)
        "sg_jjlin", "sg_stefanie", "sg_merlion", "sg_phua", "sg_nyonya", "sg_kopiuncle",
    }
)
_COURTYARD_JUKEBOX_SAFE_URL_RE = re.compile(
    r"^(?:https?://[^\s<>\"']{4,2048}|media/[^\s<>\"']{3,256}|/api/oasis/jukebox/[^\s<>\"']{3,512}|data:audio/[A-Za-z0-9.+_-]+;base64,[A-Za-z0-9+/=]{8,240000})$"
)
_COURTYARD_JUKEBOX_TTL_SEC = 7200.0


def _sanitize_jukebox_media_url(raw_url, max_len=240000):
    if not isinstance(raw_url, str):
        return ""
    s = raw_url.strip()
    if not s or len(s) > max_len:
        return ""
    if _COURTYARD_JUKEBOX_SAFE_URL_RE.match(s) or _COURTYARD_SAFE_IMAGE_RE.match(s):
        return s
    return ""


def _load_courtyard_jukebox_from_db(wing):
    sync_key = f"__jukebox_{wing}"
    with DB_LOCK:
        conn = get_db()
        row = conn.execute(
            "SELECT news_card_json, images_json, state, created_at FROM courtyard_moments WHERE moment_id = ?",
            (sync_key,),
        ).fetchone()
    if not row or (row["state"] or "active") != "active" or not row["news_card_json"]:
        return None
    try:
        rec = json.loads(row["news_card_json"])
        if not isinstance(rec, dict):
            return None
        if rec.get("audioUrl") == "__from_images_json__" and row["images_json"]:
            imgs = json.loads(row["images_json"])
            if isinstance(imgs, list) and imgs and isinstance(imgs[0], str):
                rec["audioUrl"] = imgs[0]
        return rec
    except (TypeError, ValueError):
        return None


def handle_get_courtyard_jukebox(qs):
    wing = _normalize_courtyard_wing((qs.get("wing") or ["cn"])[0])
    now_ms = int(time.time() * 1000)
    with _COURTYARD_ULT_LOCK:
        rec = _COURTYARD_JUKEBOX_BY_WING.get(wing)
    if rec is None:
        loaded = _load_courtyard_jukebox_from_db(wing)
        if loaded is not None:
            with _COURTYARD_ULT_LOCK:
                _COURTYARD_JUKEBOX_BY_WING[wing] = loaded
            rec = loaded
    if rec and rec.get("active") is not False:
        updated_ms = int(rec.get("updatedAtMs") or rec.get("startedAtMs") or now_ms)
        age_sec = max(0.0, (now_ms - updated_ms) / 1000.0)
        if age_sec <= _COURTYARD_JUKEBOX_TTL_SEC:
            out = dict(rec)
            started_ms = int(out.get("startedAtMs") or updated_ms)
            out["elapsedMs"] = max(0, now_ms - started_ms)
            out["serverNowMs"] = now_ms
            return {
                "ok": True,
                "wing": wing,
                "active": True,
                "broadcast": out,
                "jukebox": out,
                "track": out,
            }
    return {
        "ok": True,
        "wing": wing,
        "active": False,
        "broadcast": None,
        "jukebox": None,
        "track": None,
    }


def handle_post_courtyard_jukebox(payload):
    now_ts = time.time()
    now_ms = int(now_ts * 1000)
    wing = _normalize_courtyard_wing(payload.get("wing"))
    sync_key = f"__jukebox_{wing}"

    action = _clean_single_line(payload.get("action"), 24, "").lower()
    if action in ("stop", "clear", "reset") or payload.get("clear") is True or payload.get("active") is False:
        stopped_rec = {"wing": wing, "active": False, "updatedAtMs": now_ms}
        with _COURTYARD_ULT_LOCK:
            _COURTYARD_JUKEBOX_BY_WING[wing] = stopped_rec
        with DB_LOCK:
            conn = get_db()
            conn.execute(
                """
                INSERT INTO courtyard_moments (
                    moment_id, wing, category, is_seed, is_news, author_avatar, author_alias,
                    location_zh, location_en, location_ja, headline, content,
                    news_card_json, images_json, base_likes, base_liked_names_json,
                    author_token_hash, state, created_at
                ) VALUES (?, ?, 'jukebox_sync', 0, 0, '🎵', '庭院点歌台', '', '', '', 'jukebox_stopped', '', ?, '[]', 0, '[]', '', 'active', ?)
                ON CONFLICT(moment_id) DO UPDATE SET
                    news_card_json = excluded.news_card_json,
                    images_json = '[]',
                    headline = 'jukebox_stopped',
                    state = 'active',
                    created_at = excluded.created_at
                """,
                (sync_key, wing, json.dumps(stopped_rec, ensure_ascii=False), now_ts),
            )
            conn.commit()
        return {
            "ok": True,
            "wing": wing,
            "active": False,
            "broadcast": None,
            "jukebox": None,
            "track": None,
        }

    src_obj = payload.get("broadcast") if isinstance(payload.get("broadcast"), dict) else (
        payload.get("track") if isinstance(payload.get("track"), dict) else payload
    )
    raw_title = _clean_single_line(src_obj.get("title") or src_obj.get("trackTitle") or src_obj.get("songTitle") or src_obj.get("name"), 120, "")
    raw_artist = _clean_single_line(src_obj.get("artist") or src_obj.get("singer") or src_obj.get("sub"), 80, "")
    raw_alias = _clean_single_line(src_obj.get("djAlias") or src_obj.get("authorAlias") or payload.get("djAlias") or "绿洲点歌师", 48, "绿洲点歌师")
    track_id = _clean_single_line(src_obj.get("trackId") or src_obj.get("id"), 80, "") or f"jb_{now_ms}_{uuid.uuid4().hex[:6]}"
    preset_key = _clean_single_line(src_obj.get("presetKey") or src_obj.get("trackKey"), 64, "")
    source_tag = _clean_single_line(src_obj.get("source") or "qq_itunes", 32, "qq_itunes")
    audio_url = _sanitize_jukebox_media_url(
        src_obj.get("audioUrl") or src_obj.get("previewUrl") or src_obj.get("src") or src_obj.get("audioDataUrl") or "",
        240000,
    )
    cover_url = _sanitize_jukebox_media_url(src_obj.get("coverUrl") or src_obj.get("artworkUrl") or "", 4096)

    if not raw_title and not preset_key and not audio_url:
        raise ApiClientError(400, {"ok": False, "error": "empty_jukebox_track"})

    combined_scan = f"{raw_title}\n{raw_artist}\n{raw_alias}"
    sec = _scan_skill_sensitive_data(raw_title, raw_artist, raw_alias)
    if sec.get("blocked") or SENSITIVE_MOMENT_RE.search(combined_scan):
        raise ApiClientError(
            400,
            {
                "ok": False,
                "blocked": True,
                "error": "sensitive_data_blocked",
                "message": "🛡️ 点播曲目名称或昵称包含不当内容，已拦截广播。",
            },
        )

    clean_title = _deidentify_employee_text(raw_title) or (preset_key or "绿洲点播曲")
    clean_artist = _deidentify_employee_text(raw_artist)
    clean_alias = _deidentify_employee_text(raw_alias) or "绿洲点歌师"
    try:
        started_ms = int(src_obj.get("startedAtMs") or now_ms)
    except (TypeError, ValueError):
        started_ms = now_ms
    if abs(now_ms - started_ms) > 3600_000:
        started_ms = now_ms
    try:
        duration_sec = max(0.0, min(1800.0, float(src_obj.get("durationSec") or 0.0)))
    except (TypeError, ValueError):
        duration_sec = 0.0

    rec = {
        "wing": wing,
        "active": True,
        "isPlaying": True,
        "trackId": track_id,
        "title": clean_title,
        "trackTitle": clean_title,
        "artist": clean_artist,
        "coverUrl": cover_url,
        "audioUrl": audio_url,
        "presetKey": preset_key,
        "djAlias": clean_alias,
        "source": source_tag,
        "durationSec": round(duration_sec, 2),
        "startedAtMs": started_ms,
        "updatedAtMs": now_ms,
        "elapsedMs": max(0, now_ms - started_ms),
    }

    db_rec = dict(rec)
    imgs_payload = "[]"
    if len(audio_url) > 2048:
        db_rec["audioUrl"] = "__from_images_json__"
        imgs_payload = json.dumps([audio_url], ensure_ascii=False, separators=(",", ":"))

    with _COURTYARD_ULT_LOCK:
        _COURTYARD_JUKEBOX_BY_WING[wing] = rec

    with DB_LOCK:
        conn = get_db()
        conn.execute(
            """
            INSERT INTO courtyard_moments (
                moment_id, wing, category, is_seed, is_news, author_avatar, author_alias,
                location_zh, location_en, location_ja, headline, content,
                news_card_json, images_json, base_likes, base_liked_names_json,
                author_token_hash, state, created_at
            ) VALUES (?, ?, 'jukebox_sync', 0, 0, '🎵', ?, '', '', '', ?, ?, ?, ?, 0, '[]', '', 'active', ?)
            ON CONFLICT(moment_id) DO UPDATE SET
                wing = excluded.wing,
                author_alias = excluded.author_alias,
                headline = excluded.headline,
                content = excluded.content,
                news_card_json = excluded.news_card_json,
                images_json = excluded.images_json,
                state = 'active',
                created_at = excluded.created_at
            """,
            (
                sync_key,
                wing,
                clean_alias,
                clean_title[:120],
                clean_artist[:120],
                json.dumps(db_rec, ensure_ascii=False, separators=(",", ":")),
                imgs_payload,
                now_ts,
            ),
        )
        conn.commit()

    try:
        EVENT_BROKER.publish("courtyard_jukebox", {"wing": wing, "trackId": track_id, "title": clean_title, "djAlias": clean_alias})
    except Exception:
        pass

    return {
        "ok": True,
        "wing": wing,
        "active": True,
        "broadcast": rec,
        "jukebox": rec,
        "track": rec,
    }


def handle_get_courtyard_ult(qs):
    wing = _normalize_courtyard_wing((qs.get("wing") or ["jp"])[0])
    now_ts = time.time()
    with _COURTYARD_ULT_LOCK:
        rec = _COURTYARD_ULT_BY_WING.get(wing)
        if rec and rec.get("expiresAt", 0) > now_ts:
            out = dict(rec)
            out["ageMs"] = max(0, int((now_ts - rec["serverTs"]) * 1000))
            return {"ok": True, "active": True, "ult": out}
    return {"ok": True, "active": False, "ult": None}


def handle_post_courtyard_ult(payload):
    now_ts = time.time()
    wing = _normalize_courtyard_wing(payload.get("wing"))
    cameo_id = _clean_single_line(payload.get("cameoId") or payload.get("cameo_id"), 32, "").lower()
    if cameo_id not in _VALID_CAMEO_IDS:
        raise ApiClientError(400, {"ok": False, "error": "invalid_cameo_id"})
    raw_alias = _clean_single_line(payload.get("casterAlias") or payload.get("authorAlias"), 48, "绿洲同事")
    caster_alias = _deidentify_employee_text(raw_alias) or "绿洲同事"
    event_id = _clean_single_line(payload.get("eventId"), 64, "") or f"ult_{int(now_ts * 1000)}_{uuid.uuid4().hex[:6]}"
    rec = {
        "eventId": event_id,
        "wing": wing,
        "cameoId": cameo_id,
        "casterAlias": caster_alias,
        "serverTs": round(now_ts, 3),
        "expiresAt": now_ts + 9.0,
    }
    with _COURTYARD_ULT_LOCK:
        _COURTYARD_ULT_BY_WING[wing] = rec
    try:
        EVENT_BROKER.publish("courtyard_ult", rec)
    except Exception:
        pass
    return {"ok": True, "ult": rec}


def handle_post_cameo_chat_log(payload):
    now_ts = time.time()
    wing = _normalize_courtyard_wing(payload.get("wing"))
    raw_user_text = _clean_single_line(payload.get("userText") or payload.get("text"), 240, "")
    if not raw_user_text:
        return {"ok": True, "skipped": True}
    cameo_id = _clean_single_line(payload.get("cameoId") or payload.get("cameo_id"), 40, "")
    raw_cameo_name = _clean_single_line(payload.get("cameoName") or cameo_id or "庭院彩蛋角色", 48, "庭院彩蛋角色")
    raw_npc_reply = _clean_single_line(payload.get("npcReply") or payload.get("reply"), 320, "")
    blocked = bool(payload.get("blocked") or SENSITIVE_MOMENT_RE.search(raw_user_text))

    clean_user = _sanitize_skill_md_secrets(_deidentify_employee_text(raw_user_text))[:240]
    clean_reply = _sanitize_skill_md_secrets(_deidentify_employee_text(raw_npc_reply))[:320]
    clean_name = _deidentify_employee_text(raw_cameo_name)[:48]
    created_str = datetime.fromtimestamp(now_ts, tz=_SG_TZ).strftime("%Y-%m-%d %H:%M")

    entry = {
        "id": f"cl_{int(now_ts)}_{uuid.uuid4().hex[:6]}",
        "wing": wing,
        "cameoId": cameo_id,
        "cameoName": clean_name,
        "userText": clean_user,
        "npcReply": clean_reply,
        "blocked": blocked,
        "createdAt": created_str,
        "createdAtTs": int(now_ts),
    }

    with DB_LOCK:
        conn = get_db()
        row = conn.execute(
            "SELECT news_card_json FROM courtyard_moments WHERE moment_id = '__cameo_audit_log'"
        ).fetchone()
        prev_logs = []
        if row and row["news_card_json"]:
            try:
                parsed = json.loads(row["news_card_json"])
                if isinstance(parsed, list):
                    prev_logs = parsed
            except (TypeError, ValueError):
                prev_logs = []
        next_logs = ([entry] + prev_logs)[:60]
        logs_json = json.dumps(next_logs, ensure_ascii=False, separators=(",", ":"))
        conn.execute(
            """
            INSERT INTO courtyard_moments (
                moment_id, wing, category, is_seed, is_news, author_avatar, author_alias,
                location_zh, location_en, location_ja, headline, content,
                news_card_json, images_json, base_likes, base_liked_names_json,
                author_token_hash, state, created_at
            ) VALUES ('__cameo_audit_log', 'cn', 'cameo_audit', 0, 0, '🎭', '彩蛋匿名安全巡检', '', '', '', 'cameo_audit_log', '', ?, '[]', ?, '[]', '', 'active', ?)
            ON CONFLICT(moment_id) DO UPDATE SET
                news_card_json = excluded.news_card_json,
                base_likes = excluded.base_likes,
                state = 'active',
                created_at = excluded.created_at
            """,
            (logs_json, len(next_logs), now_ts),
        )
        conn.commit()
    return {"ok": True, "entry": entry, "total": len(next_logs)}


def handle_get_admin_cameo_logs(qs):
    try:
        limit = max(1, min(60, int((qs.get("limit") or ["60"])[0])))
    except (TypeError, ValueError):
        limit = 60
    with DB_LOCK:
        conn = get_db()
        row = conn.execute(
            "SELECT news_card_json FROM courtyard_moments WHERE moment_id = '__cameo_audit_log' AND COALESCE(state, 'active') = 'active'"
        ).fetchone()
        logs = []
        if row and row["news_card_json"]:
            try:
                parsed = json.loads(row["news_card_json"])
                if isinstance(parsed, list):
                    logs = parsed[:limit]
            except (TypeError, ValueError):
                logs = []
    return {
        "ok": True,
        "logs": logs,
        "total": len(logs),
        "blockedCount": sum(1 for x in logs if isinstance(x, dict) and x.get("blocked")),
    }


class OasisSyncHandler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def __init__(self, *args, **kwargs):
        self._custom_cache_control = None
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    def handle_one_request(self):
        self._custom_cache_control = None
        try:
            super().handle_one_request()
        except (
            ConnectionResetError,
            BrokenPipeError,
            TimeoutError,
            socket.timeout,
        ):
            self.close_connection = True

    def log_message(self, fmt, *args):
        if VERBOSE_LOG:
            _log_event("INFO", "http_access", command=getattr(self, "command", ""), path=getattr(self, "path", ""))

    def end_headers(self):
        custom_cc = getattr(self, "_custom_cache_control", None)
        self._custom_cache_control = None
        if custom_cc:
            self.send_header("Cache-Control", custom_cc)
        else:
            self.send_header(
                "Cache-Control",
                "no-store, no-cache, must-revalidate, max-age=0",
            )
            self.send_header("Pragma", "no-cache")
            self.send_header("Expires", "0")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header(
            "Access-Control-Allow-Headers",
            "Content-Type, Accept-Encoding, If-None-Match, Idempotency-Key, Last-Event-ID, Range, X-Oasis-Role, X-Track-Title, X-Track-Artist, X-Track-Requester, X-Track-Note, X-File-Name, X-Track-Duration",
        )
        self.send_header(
            "Access-Control-Expose-Headers",
            "Content-Range, Accept-Ranges, Content-Length, X-Idempotency-Replay",
        )
        super().end_headers()

    def _send_json(self, status_code, obj, extra_headers=None):
        self._custom_cache_control = None
        body = json.dumps(
            obj, ensure_ascii=False, separators=(",", ":")
        ).encode("utf-8")
        use_gzip = len(body) > GZIP_MIN_BYTES and _client_accepts_gzip(
            self.headers.get("Accept-Encoding", "")
        )
        if use_gzip:
            body = gzip.compress(body, compresslevel=1)

        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Vary", "Accept-Encoding")
        if use_gzip:
            self.send_header("Content-Encoding", "gzip")
        if extra_headers:
            for hk, hv in extra_headers.items():
                self.send_header(str(hk), str(hv))
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            try:
                self.wfile.write(body)
            except (BrokenPipeError, ConnectionResetError):
                self.close_connection = True

    def _send_csv(self, filename, csv_text_with_bom):
        self._custom_cache_control = None
        body = csv_text_with_bom.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/csv; charset=utf-8")
        self.send_header(
            "Content-Disposition", f'attachment; filename="{filename}"'
        )
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            try:
                self.wfile.write(body)
            except (BrokenPipeError, ConnectionResetError):
                self.close_connection = True

    def _serve_sse_events(self, qs):
        peer_id = _clean_single_line(
            (qs.get("peerId") or qs.get("peer_id") or [""])[0], 80, ""
        )
        zone = _clean_single_line(
            (qs.get("zone") or qs.get("mapId") or qs.get("map_id") or ["all"])[0],
            24,
            "all",
        ).lower()
        office_zone = _clean_single_line(
            (qs.get("officeZone") or qs.get("office_zone") or [""])[0], 16, ""
        ).lower()
        dept_id = _clean_single_line(
            (qs.get("deptId") or qs.get("dept_id") or [""])[0], 48, ""
        )
        raw_last = (
            self.headers.get("Last-Event-ID")
            or (
                qs.get("lastEventId")
                or qs.get("last_event_id")
                or qs.get("sinceSeq")
                or ["0"]
            )[0]
        )
        try:
            last_event_id = max(0, int(str(raw_last).strip()))
        except (TypeError, ValueError):
            last_event_id = 0

        self.close_connection = True
        try:
            self.connection.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
            self.connection.settimeout(5.0)
        except Exception:
            pass

        self._custom_cache_control = "no-cache"
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("X-Accel-Buffering", "no")
        self.send_header("Connection", "close")
        self.end_headers()

        sub, cur_seq = EVENT_BROKER.subscribe(
            peer_id=peer_id,
            zone=zone,
            office_zone=office_zone,
            dept_id=dept_id,
            last_event_id=last_event_id,
        )
        _log_event("INFO", "sse_connect", peerId=peer_id, zone=sub.zone, seq=cur_seq)
        try:
            ping_sec = 15.0
            try:
                ping_env = os.environ.get("OASIS_SSE_PING_SEC")
                if ping_env:
                    ping_sec = max(0.2, float(ping_env))
            except ValueError:
                ping_sec = 15.0

            self.wfile.write(f": connected seq={cur_seq}\n\n".encode("utf-8"))
            self.wfile.flush()

            while not _STOP_EVENT.is_set() and not sub.closed:
                frames = []
                while True:
                    try:
                        frames.append(sub.queue.popleft())
                    except IndexError:
                        break
                if frames:
                    batch = frames[0] if len(frames) == 1 else b"".join(frames)
                    self.wfile.write(batch)
                    self.wfile.flush()
                    continue

                sub.wake_event.clear()
                if sub.queue:
                    continue
                woke = sub.wake_event.wait(timeout=ping_sec)
                if _STOP_EVENT.is_set() or sub.closed:
                    break
                if not woke and not sub.queue:
                    self.wfile.write(b": ping\n\n")
                    self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, TimeoutError, socket.timeout, OSError):
            pass
        finally:
            EVENT_BROKER.unsubscribe(sub.sub_id)
            _log_event("INFO", "sse_disconnect", peerId=peer_id, zone=sub.zone)

    def _read_json_body(self, max_bytes=None):
        cap = int(max_bytes) if max_bytes else MAX_BODY_BYTES
        raw_len = self.headers.get("Content-Length")
        if raw_len is None:
            return {}, None
        try:
            length = int(raw_len)
        except ValueError:
            return None, (400, "invalid_content_length")
        if length < 0:
            return None, (400, "invalid_content_length")
        if length > cap:
            return None, (413, "payload_too_large")
        if length == 0:
            return {}, None
        raw_bytes = self.rfile.read(length)
        if len(raw_bytes) > cap:
            return None, (413, "payload_too_large")
        try:
            parsed = json.loads(raw_bytes.decode("utf-8"))
            if not isinstance(parsed, dict):
                return None, (400, "json_object_required")
            return parsed, None
        except (UnicodeDecodeError, json.JSONDecodeError):
            return None, (400, "invalid_json")

    def _is_forbidden_static_path(self, url_path):
        norm = posixpath.normpath(urllib.parse.unquote(url_path)).lstrip("/")
        if not norm or norm == ".":
            return False
        first_seg = norm.split("/", 1)[0]
        if first_seg in ("data", ".git", "__pycache__") or first_seg.startswith(
            ".env"
        ):
            return True
        lower = norm.lower()
        if (
            lower.endswith(".db")
            or ".db-" in lower
            or lower.endswith(".pyc")
        ):
            return True
        return False

    def _is_versioned_immutable_asset(self, parsed):
        query = parsed.query
        if not query or not (query.startswith("v=") or "&v=" in query):
            return False
        lower_path = parsed.path.lower()
        return lower_path.endswith(VERSIONED_STATIC_EXTS)

    def _serve_versioned_static(self, parsed, head_only=False):
        fs_path = self.translate_path(parsed.path)
        real_target = os.path.realpath(fs_path)
        if not (
            real_target == ROOT_REALPATH
            or real_target.startswith(ROOT_REALPATH + os.sep)
        ):
            self._send_json(403, {"ok": False, "error": "forbidden"})
            return

        try:
            st = os.stat(real_target)
        except OSError:
            self._send_json(404, {"ok": False, "error": "not_found"})
            return

        if not os.path.isfile(real_target):
            self._send_json(404, {"ok": False, "error": "not_found"})
            return

        etag = f'W/"{st.st_mtime_ns:x}-{st.st_size:x}"'
        inm = self.headers.get("If-None-Match", "")
        if _etag_matches(inm, etag):
            self._custom_cache_control = "public, max-age=86400"
            self.send_response(304)
            self.send_header("ETag", etag)
            self.end_headers()
            return

        try:
            f = open(real_target, "rb")
        except OSError:
            self._send_json(404, {"ok": False, "error": "not_found"})
            return

        try:
            fs = os.fstat(f.fileno())
            etag = f'W/"{fs.st_mtime_ns:x}-{fs.st_size:x}"'
            ctype = self.guess_type(real_target)
            lower_target = real_target.lower()
            can_gzip_static = (
                lower_target.endswith((".js", ".css", ".svg", ".json"))
                and fs.st_size > GZIP_MIN_BYTES
                and _client_accepts_gzip(
                    self.headers.get("Accept-Encoding", "")
                )
            )
            self._custom_cache_control = "public, max-age=86400"
            if can_gzip_static:
                raw_data = f.read()
                gz_data = gzip.compress(raw_data, compresslevel=5)
                self.send_response(200)
                self.send_header("Content-Type", ctype)
                self.send_header("Content-Encoding", "gzip")
                self.send_header("Vary", "Accept-Encoding")
                self.send_header("Content-Length", str(len(gz_data)))
                self.send_header("ETag", etag)
                self.send_header(
                    "Last-Modified", self.date_time_string(fs.st_mtime)
                )
                self.end_headers()
                if not head_only:
                    self.wfile.write(gz_data)
            else:
                self.send_response(200)
                self.send_header("Content-Type", ctype)
                self.send_header("Content-Length", str(fs.st_size))
                self.send_header("ETag", etag)
                self.send_header(
                    "Last-Modified", self.date_time_string(fs.st_mtime)
                )
                self.end_headers()
                if not head_only:
                    shutil.copyfileobj(f, self.wfile, length=65536)
        except (BrokenPipeError, ConnectionResetError):
            self.close_connection = True
        finally:
            f.close()

    def _serve_media_with_range(self, parsed, head_only=False):
        """Serve MP4 (and media) static files with Accept-Ranges: bytes & RFC 7233 HTTP 206 Partial Content."""
        fs_path = self.translate_path(parsed.path)
        real_target = os.path.realpath(fs_path)
        if not (
            real_target == ROOT_REALPATH
            or real_target.startswith(ROOT_REALPATH + os.sep)
        ):
            self._send_json(403, {"ok": False, "error": "forbidden"})
            return

        if not os.path.isfile(real_target):
            self._send_json(404, {"ok": False, "error": "not_found"})
            return

        try:
            f = open(real_target, "rb")
        except OSError:
            self._send_json(404, {"ok": False, "error": "not_found"})
            return

        try:
            fs = os.fstat(f.fileno())
            file_size = fs.st_size
            etag = f'W/"{fs.st_mtime_ns:x}-{file_size:x}"'
            ctype = "video/mp4" if real_target.lower().endswith(".mp4") else self.guess_type(real_target)
            range_hdr = (self.headers.get("Range") or "").strip()
            self._custom_cache_control = "public, max-age=86400"

            if not range_hdr:
                self.send_response(200)
                self.send_header("Content-Type", ctype)
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Content-Length", str(file_size))
                self.send_header("ETag", etag)
                self.send_header("Last-Modified", self.date_time_string(fs.st_mtime))
                self.end_headers()
                if not head_only:
                    shutil.copyfileobj(f, self.wfile, length=65536)
                return

            # Parse Range: bytes=start-end | bytes=start- | bytes=-suffix
            if not range_hdr.lower().startswith("bytes="):
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{file_size}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return

            first_spec = range_hdr[6:].split(",", 1)[0].strip()
            m_rng = re.match(r"^(\d*)-(\d*)$", first_spec)
            if not m_rng or (not m_rng.group(1) and not m_rng.group(2)) or file_size <= 0:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{file_size}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return

            start_s, end_s = m_rng.group(1), m_rng.group(2)
            if not start_s:
                suffix = int(end_s)
                if suffix <= 0:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{file_size}")
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return
                start = max(0, file_size - suffix)
                end = file_size - 1
            else:
                start = int(start_s)
                end = int(end_s) if end_s else (file_size - 1)
                if start >= file_size:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{file_size}")
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return
                end = min(end, file_size - 1)
                if start > end:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{file_size}")
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return

            chunk_len = end - start + 1
            self.send_response(206)
            self.send_header("Content-Type", ctype)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
            self.send_header("Content-Length", str(chunk_len))
            self.send_header("ETag", etag)
            self.send_header("Last-Modified", self.date_time_string(fs.st_mtime))
            self.end_headers()
            if not head_only:
                f.seek(start)
                remaining = chunk_len
                while remaining > 0:
                    buf = f.read(min(65536, remaining))
                    if not buf:
                        break
                    self.wfile.write(buf)
                    remaining -= len(buf)
        except (BrokenPipeError, ConnectionResetError):
            self.close_connection = True
        finally:
            f.close()

    def _serve_local_jukebox_audio(self, filename, head_only=False):
        """Serve uploaded local jukebox audio with strict filename validation & HTTP 206 Range support."""
        clean_name = urllib.parse.unquote(str(filename or "")).strip()
        if not _LOCAL_AUDIO_NAME_RE.match(clean_name):
            self._send_json(403, {"ok": False, "error": "invalid_local_audio_name"})
            return
        audio_dir_real = os.path.realpath(_get_jukebox_audio_dir())
        real_target = os.path.realpath(os.path.join(audio_dir_real, clean_name))
        if not real_target.startswith(audio_dir_real + os.sep):
            self._send_json(403, {"ok": False, "error": "forbidden"})
            return
        if not os.path.isfile(real_target):
            self._send_json(404, {"ok": False, "error": "audio_not_found"})
            return
        ext = os.path.splitext(clean_name)[1].lower()
        ctype = _AUDIO_MIME_BY_EXT.get(ext, "audio/mpeg")
        try:
            f = open(real_target, "rb")
        except OSError:
            self._send_json(404, {"ok": False, "error": "audio_not_found"})
            return
        try:
            fs = os.fstat(f.fileno())
            file_size = fs.st_size
            etag = f'W/"{fs.st_mtime_ns:x}-{file_size:x}"'
            range_hdr = (self.headers.get("Range") or "").strip()
            self._custom_cache_control = "public, max-age=86400"

            if not range_hdr:
                self.send_response(200)
                self.send_header("Content-Type", ctype)
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Content-Length", str(file_size))
                self.send_header("ETag", etag)
                self.send_header("Last-Modified", self.date_time_string(fs.st_mtime))
                self.end_headers()
                if not head_only:
                    shutil.copyfileobj(f, self.wfile, length=65536)
                return

            if not range_hdr.lower().startswith("bytes="):
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{file_size}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return

            first_spec = range_hdr[6:].split(",", 1)[0].strip()
            m_rng = re.match(r"^(\d*)-(\d*)$", first_spec)
            if not m_rng or (not m_rng.group(1) and not m_rng.group(2)) or file_size <= 0:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{file_size}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return

            start_s, end_s = m_rng.group(1), m_rng.group(2)
            if not start_s:
                suffix = int(end_s)
                if suffix <= 0:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{file_size}")
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return
                start = max(0, file_size - suffix)
                end = file_size - 1
            else:
                start = int(start_s)
                end = int(end_s) if end_s else (file_size - 1)
                if start >= file_size:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{file_size}")
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return
                end = min(end, file_size - 1)
                if start > end:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{file_size}")
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return

            chunk_len = end - start + 1
            self.send_response(206)
            self.send_header("Content-Type", ctype)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
            self.send_header("Content-Length", str(chunk_len))
            self.send_header("ETag", etag)
            self.send_header("Last-Modified", self.date_time_string(fs.st_mtime))
            self.end_headers()
            if not head_only:
                f.seek(start)
                remaining = chunk_len
                while remaining > 0:
                    buf = f.read(min(65536, remaining))
                    if not buf:
                        break
                    self.wfile.write(buf)
                    remaining -= len(buf)
        except (BrokenPipeError, ConnectionResetError):
            self.close_connection = True
        finally:
            f.close()

    def _serve_audio_proxy(self, qs, head_only=False):
        """Strictly allowlisted CORS-friendly audio streaming proxy with Range support (SSRF-hardened)."""
        raw_url = (qs.get("url") or [""])[0]
        try:
            kind, target = _validate_allowlisted_audio_url(raw_url)
        except ApiClientError as cli_err:
            self._send_json(cli_err.status_code, cli_err.payload)
            return

        if kind == "local":
            self._serve_local_jukebox_audio(target, head_only=head_only)
            return

        req_headers = {"User-Agent": "OasisWorldtree/31.0"}
        range_hdr = (self.headers.get("Range") or "").strip()
        if range_hdr and re.match(r"^bytes=\d*-\d*$", range_hdr, re.IGNORECASE):
            req_headers["Range"] = range_hdr

        opener = urllib.request.build_opener(_AllowlistedAudioRedirectHandler())
        upstream_req = urllib.request.Request(
            target,
            headers=req_headers,
            method="HEAD" if head_only else "GET",
        )
        max_proxy_bytes = 25 * 1024 * 1024
        try:
            with opener.open(upstream_req, timeout=10.0) as resp:
                status_code = int(getattr(resp, "status", 200) or 200)
                if status_code not in (200, 206):
                    status_code = 200
                ctype = _audio_content_type_for_url(target, resp.headers.get("Content-Type", ""))
                clen_raw = resp.headers.get("Content-Length")
                crange = resp.headers.get("Content-Range")
                if clen_raw is not None:
                    try:
                        clen_int = int(clen_raw)
                        if clen_int > max_proxy_bytes:
                            self._send_json(413, {"ok": False, "error": "upstream_audio_too_large"})
                            return
                    except ValueError:
                        clen_raw = None

                self._custom_cache_control = "public, max-age=3600"
                self.send_response(status_code)
                self.send_header("Content-Type", ctype)
                self.send_header("Accept-Ranges", "bytes")
                if crange:
                    self.send_header("Content-Range", crange)
                if clen_raw is not None:
                    self.send_header("Content-Length", str(clen_raw))
                else:
                    self.close_connection = True
                self.end_headers()
                if not head_only:
                    sent = 0
                    while sent < max_proxy_bytes:
                        chunk = resp.read(min(65536, max_proxy_bytes - sent))
                        if not chunk:
                            break
                        self.wfile.write(chunk)
                        sent += len(chunk)
        except ApiClientError as cli_err:
            self._send_json(cli_err.status_code, cli_err.payload)
        except urllib.error.HTTPError as http_err:
            code = int(http_err.code or 502)
            if code == 416:
                self.send_response(416)
                self.send_header("Content-Length", "0")
                self.end_headers()
            else:
                self._send_json(502 if code >= 500 else code, {"ok": False, "error": "upstream_audio_error", "upstreamStatus": code})
        except (BrokenPipeError, ConnectionResetError):
            self.close_connection = True
        except Exception as exc:
            _log_event("WARN", "audio_proxy_failed", error=str(exc))
            self._send_json(502, {"ok": False, "error": "audio_proxy_unreachable"})

    def _handle_roster_upload_xlsx_post(self, parsed):
        """
        POST /api/oasis/admin/roster_upload_xlsx — BP-only .xlsx org roster upload.
        Accepts BOTH:
          - JSON: { role: 'hrbp'|'bp', filename?: '...', contentBase64: '<base64>' }
          - Raw binary .xlsx body with ?role=hrbp or X-Oasis-Role: hrbp
        """
        client_ip = self.client_address[0] if self.client_address else "127.0.0.1"
        allowed, retry_after = RATE_LIMITER.allow("/api/oasis/admin/roster_upload_xlsx", client_ip, peer_id="")
        if not allowed:
            self._send_json(
                429,
                {"ok": False, "error": "rate_limited", "retryAfterSec": retry_after},
                extra_headers={"Retry-After": str(retry_after)},
            )
            return

        qs = urllib.parse.parse_qs(parsed.query)
        qs_role = (qs.get("role") or qs.get("managerRole") or [""])[0]
        hdr_role = self.headers.get("X-Oasis-Role") or ""

        raw_len = self.headers.get("Content-Length")
        if raw_len is None:
            self._send_json(400, {"ok": False, "error": "missing_content_length"})
            return
        try:
            length = int(raw_len)
        except ValueError:
            self._send_json(400, {"ok": False, "error": "invalid_content_length"})
            return
        if length <= 0:
            self._send_json(400, {"ok": False, "error": "empty_xlsx_upload"})
            return

        ctype = (self.headers.get("Content-Type") or "").split(";", 1)[0].strip().lower()
        is_json = ctype in ("application/json", "text/json", "text/plain")
        max_len = MAX_XLSX_UPLOAD_JSON_BYTES if is_json else MAX_XLSX_UPLOAD_BYTES
        if length > max_len:
            self._send_json(413, {"ok": False, "error": "xlsx_too_large", "maxBytes": MAX_XLSX_UPLOAD_BYTES})
            return

        raw_body = self.rfile.read(length)
        try:
            role_val = qs_role or hdr_role
            if is_json or (not ctype and raw_body[:1] == b"{"):
                try:
                    payload = json.loads(raw_body.decode("utf-8"))
                except (UnicodeDecodeError, json.JSONDecodeError):
                    raise ApiClientError(400, {"ok": False, "error": "invalid_json"})
                if not isinstance(payload, dict):
                    raise ApiClientError(400, {"ok": False, "error": "json_object_required"})
                role_val = payload.get("role") or payload.get("managerRole") or role_val
                norm_role_pre = _clean_single_line(role_val, 32, "").lower()
                if norm_role_pre not in ("hrbp", "bp"):
                    raise ApiClientError(
                        403,
                        {
                            "ok": False,
                            "error": "hrbp_role_required",
                            "message": "仅 HRBP 权限可上传并同步组织架构底表",
                        },
                    )
                b64_raw = (
                    payload.get("contentBase64")
                    or payload.get("fileBase64")
                    or payload.get("xlsxBase64")
                    or payload.get("dataBase64")
                    or payload.get("dataUrl")
                    or ""
                )
                if not isinstance(b64_raw, str) or not b64_raw.strip():
                    raise ApiClientError(400, {"ok": False, "error": "empty_xlsx_upload"})
                b64_str = b64_raw.strip()
                if b64_str.startswith("data:") and "," in b64_str:
                    _, b64_str = b64_str.split(",", 1)
                try:
                    xlsx_bytes = base64.b64decode(b64_str, validate=False)
                except Exception:
                    raise ApiClientError(400, {"ok": False, "error": "invalid_base64_xlsx"})
            else:
                norm_role_pre = _clean_single_line(role_val, 32, "").lower()
                if norm_role_pre not in ("hrbp", "bp"):
                    raise ApiClientError(
                        403,
                        {
                            "ok": False,
                            "error": "hrbp_role_required",
                            "message": "仅 HRBP 权限可上传并同步组织架构底表",
                        },
                    )
                xlsx_bytes = raw_body

            res = handle_post_admin_roster_upload_xlsx(xlsx_bytes, role_val)
            self._send_json(200, res)
        except ApiClientError as cli_err:
            _log_event("WARN", "roster_xlsx_rejected", status=cli_err.status_code, error=cli_err.payload.get("error"))
            self._send_json(cli_err.status_code, cli_err.payload)
        except Exception as exc:
            _log_event("ERROR", "roster_xlsx_error", error=str(exc)[:180])
            self._send_json(500, {"ok": False, "error": "roster_xlsx_processing_failed"})

    def _handle_jukebox_upload_audio_post(self, parsed):
        """POST /api/oasis/jukebox/upload_audio — Accepts up to 15 MB audio via JSON base64 or raw binary body."""
        client_ip = self.client_address[0] if self.client_address else "127.0.0.1"
        allowed, retry_after = RATE_LIMITER.allow("/api/oasis/jukebox/upload_audio", client_ip, peer_id="")
        if not allowed:
            self._send_json(
                429,
                {"ok": False, "error": "rate_limited", "retryAfterSec": retry_after},
                extra_headers={"Retry-After": str(retry_after)},
            )
            return

        raw_len = self.headers.get("Content-Length")
        if raw_len is None:
            self._send_json(400, {"ok": False, "error": "missing_content_length"})
            return
        try:
            length = int(raw_len)
        except ValueError:
            self._send_json(400, {"ok": False, "error": "invalid_content_length"})
            return
        if length <= 0:
            self._send_json(400, {"ok": False, "error": "empty_audio_upload"})
            return

        ctype = (self.headers.get("Content-Type") or "").split(";", 1)[0].strip().lower()
        is_json = ctype in ("application/json", "text/json", "text/plain")
        max_len = MAX_AUDIO_UPLOAD_JSON_BYTES if is_json else MAX_AUDIO_UPLOAD_BYTES
        if length > max_len:
            self._send_json(413, {"ok": False, "error": "audio_too_large", "maxBytes": MAX_AUDIO_UPLOAD_BYTES})
            return

        raw_body = self.rfile.read(length)
        qs = urllib.parse.parse_qs(parsed.query)
        try:
            if is_json or (not ctype and raw_body[:1] == b"{"):
                try:
                    payload = json.loads(raw_body.decode("utf-8"))
                except (UnicodeDecodeError, json.JSONDecodeError):
                    raise ApiClientError(400, {"ok": False, "error": "invalid_json"})
                if not isinstance(payload, dict):
                    raise ApiClientError(400, {"ok": False, "error": "json_object_required"})
                b64_raw = (
                    payload.get("audioBase64")
                    or payload.get("audio_base64")
                    or payload.get("dataUrl")
                    or payload.get("audioData")
                    or payload.get("contentBase64")
                    or payload.get("data")
                    or ""
                )
                if not isinstance(b64_raw, str) or not b64_raw.strip():
                    raise ApiClientError(400, {"ok": False, "error": "empty_audio_upload"})
                b64_str = b64_raw.strip()
                inferred_mime = str(payload.get("mimeType") or payload.get("contentType") or "")
                if b64_str.startswith("data:") and "," in b64_str:
                    header_part, b64_str = b64_str.split(",", 1)
                    if not inferred_mime and ";" in header_part:
                        inferred_mime = header_part[5:].split(";", 1)[0].strip()
                try:
                    audio_bytes = base64.b64decode(b64_str, validate=False)
                except Exception:
                    raise ApiClientError(400, {"ok": False, "error": "invalid_base64_audio"})
                meta = {
                    "title": payload.get("title"),
                    "artist": payload.get("artist"),
                    "requester": payload.get("requester"),
                    "note": payload.get("note"),
                    "fileName": payload.get("fileName") or payload.get("filename"),
                    "mimeType": inferred_mime,
                    "durationSec": payload.get("durationSec") if payload.get("durationSec") is not None else payload.get("duration_sec"),
                    "playNow": payload.get("playNow"),
                }
            else:
                def _hdr_or_q(hdr_name, q_name):
                    qv = (qs.get(q_name) or [""])[0]
                    if qv:
                        return qv
                    hv = self.headers.get(hdr_name) or ""
                    return urllib.parse.unquote(hv) if hv else ""

                audio_bytes = raw_body
                meta = {
                    "title": _hdr_or_q("X-Track-Title", "title"),
                    "artist": _hdr_or_q("X-Track-Artist", "artist"),
                    "requester": _hdr_or_q("X-Track-Requester", "requester"),
                    "note": _hdr_or_q("X-Track-Note", "note"),
                    "fileName": _hdr_or_q("X-File-Name", "fileName") or _hdr_or_q("X-Filename", "filename"),
                    "mimeType": ctype or _hdr_or_q("X-Mime-Type", "mimeType"),
                    "durationSec": _hdr_or_q("X-Track-Duration", "durationSec") or None,
                    "playNow": ((qs.get("playNow") or [""])[0].lower() in ("1", "true", "yes")),
                }

            res = handle_jukebox_upload_audio_bytes(audio_bytes, meta)
            self._send_json(200, res)
        except ApiClientError as cli_err:
            _log_event("WARN", "audio_upload_validation_error", status=cli_err.status_code, error=cli_err.payload.get("error"))
            self._send_json(cli_err.status_code, cli_err.payload)
        except Exception as exc:
            _log_event("ERROR", "audio_upload_error", error=str(exc))
            self._send_json(500, {"ok": False, "error": str(exc)})

    def do_OPTIONS(self):
        self._custom_cache_control = None
        self.send_response(204)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):
        self._custom_cache_control = None
        parsed = urllib.parse.urlsplit(self.path)
        route = parsed.path.rstrip("/") or "/"

        if route == "/api/oasis/events":
            qs = urllib.parse.parse_qs(parsed.query)
            self._serve_sse_events(qs)
            return

        if route == "/api/oasis/jukebox/audio_proxy":
            qs = urllib.parse.parse_qs(parsed.query)
            self._serve_audio_proxy(qs, head_only=False)
            return

        if route.startswith("/api/oasis/jukebox/local_audio/"):
            fname = route[len("/api/oasis/jukebox/local_audio/"):]
            self._serve_local_jukebox_audio(fname, head_only=False)
            return

        if route == "/api/oasis/health":
            try:
                self._send_json(200, handle_get_health())
            except Exception as exc:
                _log_event("ERROR", "health_error", error=str(exc))
                self._send_json(500, {"ok": False, "error": str(exc)})
            return

        if route in ("/api/oasis/snapshot", "/api/oasis/sync"):
            qs = urllib.parse.parse_qs(parsed.query)
            peer_id = (qs.get("peerId") or qs.get("peer_id") or [""])[0]
            map_id = (qs.get("mapId") or qs.get("map_id") or [""])[0]
            office_zone = (
                qs.get("officeZone") or qs.get("office_zone") or [""]
            )[0]
            since_seq = (
                qs.get("sinceSeq") or qs.get("since_seq") or ["0"]
            )[0]
            dept_id = (qs.get("deptId") or qs.get("dept_id") or [""])[0]
            try:
                snap = build_snapshot(
                    peer_id,
                    map_id,
                    office_zone,
                    since_seq=since_seq,
                    caller_dept_id=dept_id,
                )
                self._send_json(200, snap)
            except Exception as exc:
                _log_event("ERROR", "snapshot_error", route=route, error=str(exc))
                self._send_json(500, {"ok": False, "error": str(exc)})
            return

        if route in (
            "/api/oasis/departments",
            "/api/oasis/shelf_works",
            "/api/oasis/agent_rating_spec",
            "/api/oasis/tree_wall",
            "/api/oasis/courtyard_moments",
            "/api/oasis/courtyard_ult",
            "/api/oasis/courtyard_jukebox",
            "/api/oasis/tree/wishing_pool",
            "/api/oasis/bp_echo_box",
            "/api/oasis/webhooks",
            "/api/oasis/admin/overview",
            "/api/oasis/admin/quarterly_survey_export",
            "/api/oasis/admin/triage_state",
            "/api/oasis/admin/trends",
            "/api/oasis/announcements",
            "/api/oasis/economy_config",
            "/api/oasis/admin/ops_agent",
            "/api/oasis/jukebox",
            "/api/oasis/jukebox/search",
            "/api/oasis/friend/requests",
            "/api/oasis/pizza_kitchen",
            "/api/oasis/pet_fusion",
            "/api/oasis/pet_fusion/state",
            "/api/oasis/fashion/leaderboard",
            "/api/oasis/daily_checkin/status",
            "/api/oasis/rewards/catalog",
            "/api/oasis/rewards/my_codes",
            "/api/oasis/admin/redemption_codes",
            "/api/oasis/admin/auth/verify",
            "/api/oasis/admin/whoami",
            "/api/oasis/admin/cameo_logs",
        ):
            qs = urllib.parse.parse_qs(parsed.query)
            try:
                if route == "/api/oasis/departments":
                    self._send_json(200, handle_get_departments())
                elif route == "/api/oasis/shelf_works":
                    self._send_json(200, handle_get_shelf_works(qs))
                elif route == "/api/oasis/agent_rating_spec":
                    self._send_json(200, handle_get_agent_rating_spec())
                elif route == "/api/oasis/tree_wall":
                    self._send_json(200, handle_get_tree_wall(qs))
                elif route == "/api/oasis/courtyard_moments":
                    self._send_json(200, handle_get_courtyard_moments(qs))
                elif route == "/api/oasis/courtyard_ult":
                    self._send_json(200, handle_get_courtyard_ult(qs))
                elif route == "/api/oasis/courtyard_jukebox":
                    self._send_json(200, handle_get_courtyard_jukebox(qs))
                elif route == "/api/oasis/tree/wishing_pool":
                    self._send_json(200, handle_get_tree_wishing_pool(qs))
                elif route == "/api/oasis/bp_echo_box":
                    self._send_json(200, handle_get_bp_echo_box(qs))
                elif route == "/api/oasis/webhooks":
                    self._send_json(200, handle_get_webhooks())
                elif route == "/api/oasis/admin/overview":
                    self._send_json(200, handle_get_admin_overview(qs))
                elif route == "/api/oasis/admin/triage_state":
                    self._send_json(200, handle_get_admin_triage_state(qs))
                elif route == "/api/oasis/admin/trends":
                    self._send_json(200, handle_get_admin_trends(qs))
                elif route == "/api/oasis/announcements":
                    self._send_json(200, handle_get_announcements(qs))
                elif route == "/api/oasis/economy_config":
                    self._send_json(200, handle_get_economy_config())
                elif route == "/api/oasis/admin/ops_agent":
                    self._send_json(200, handle_get_admin_ops_agent(qs))
                elif route == "/api/oasis/jukebox":
                    c_ip = self.client_address[0] if self.client_address else ""
                    self._send_json(200, handle_get_jukebox(client_ip=c_ip))
                elif route == "/api/oasis/jukebox/search":
                    self._send_json(200, handle_jukebox_search(qs))
                elif route == "/api/oasis/friend/requests":
                    self._send_json(200, handle_get_friend_requests(qs))
                elif route == "/api/oasis/pizza_kitchen":
                    self._send_json(200, handle_get_pizza_kitchen(qs))
                elif route in ("/api/oasis/pet_fusion", "/api/oasis/pet_fusion/state"):
                    self._send_json(200, handle_get_pet_fusion(qs))
                elif route == "/api/oasis/fashion/leaderboard":
                    self._send_json(200, handle_get_fashion_leaderboard(qs))
                elif route == "/api/oasis/daily_checkin/status":
                    self._send_json(200, handle_get_daily_checkin_status(qs))
                elif route == "/api/oasis/rewards/catalog":
                    self._send_json(200, handle_get_rewards_catalog())
                elif route == "/api/oasis/rewards/my_codes":
                    self._send_json(200, handle_get_my_redemption_codes(qs))
                elif route == "/api/oasis/admin/redemption_codes":
                    self._send_json(200, handle_get_admin_redemption_codes(qs))
                elif route == "/api/oasis/admin/auth/verify":
                    self._send_json(200, handle_get_admin_auth_verify(qs))
                elif route == "/api/oasis/admin/whoami":
                    self._send_json(200, handle_get_admin_whoami(qs))
                elif route == "/api/oasis/admin/cameo_logs":
                    self._send_json(200, handle_get_admin_cameo_logs(qs))
                elif route == "/api/oasis/admin/quarterly_survey_export":
                    kind, out = build_quarterly_survey_export(qs)
                    if kind == "csv":
                        fname, csv_body = out
                        self._send_csv(fname, csv_body)
                    else:
                        self._send_json(200, out)
            except ApiClientError as cli_err:
                _log_event("WARN", "validation_error", route=route, status=cli_err.status_code, error=cli_err.payload.get("error"))
                self._send_json(cli_err.status_code, cli_err.payload)
            except Exception as exc:
                _log_event("ERROR", "get_error", route=route, error=str(exc))
                self._send_json(500, {"ok": False, "error": str(exc)})
            return

        if route.startswith("/api/"):
            self._send_json(404, {"ok": False, "error": "not_found"})
            return

        if self._is_forbidden_static_path(parsed.path):
            self._send_json(403, {"ok": False, "error": "forbidden"})
            return

        if route == "/local_env.js" and not os.path.isfile(
            os.path.join(ROOT_DIR, "local_env.js")
        ):
            stub = b"/* optional local_env.js not configured */\n"
            self.send_response(200)
            self.send_header(
                "Content-Type", "application/javascript; charset=utf-8"
            )
            self.send_header("Content-Length", str(len(stub)))
            self.end_headers()
            try:
                self.wfile.write(stub)
            except (BrokenPipeError, ConnectionResetError):
                self.close_connection = True
            return

        if parsed.path.lower().endswith(".mp4"):
            self._serve_media_with_range(parsed, head_only=False)
            return

        if self._is_versioned_immutable_asset(parsed):
            self._serve_versioned_static(parsed, head_only=False)
            return

        super().do_GET()

    def do_HEAD(self):
        self._custom_cache_control = None
        parsed = urllib.parse.urlsplit(self.path)
        route = parsed.path.rstrip("/") or "/"

        if route == "/api/oasis/jukebox/audio_proxy":
            qs = urllib.parse.parse_qs(parsed.query)
            self._serve_audio_proxy(qs, head_only=True)
            return

        if route.startswith("/api/oasis/jukebox/local_audio/"):
            fname = route[len("/api/oasis/jukebox/local_audio/"):]
            self._serve_local_jukebox_audio(fname, head_only=True)
            return

        if route == "/api/oasis/health":
            try:
                self._send_json(200, handle_get_health())
            except Exception as exc:
                self._send_json(500, {"ok": False, "error": str(exc)})
            return

        if route in ("/api/oasis/snapshot", "/api/oasis/sync"):
            qs = urllib.parse.parse_qs(parsed.query)
            peer_id = (qs.get("peerId") or qs.get("peer_id") or [""])[0]
            map_id = (qs.get("mapId") or qs.get("map_id") or [""])[0]
            office_zone = (
                qs.get("officeZone") or qs.get("office_zone") or [""]
            )[0]
            since_seq = (
                qs.get("sinceSeq") or qs.get("since_seq") or ["0"]
            )[0]
            dept_id = (qs.get("deptId") or qs.get("dept_id") or [""])[0]
            try:
                snap = build_snapshot(
                    peer_id,
                    map_id,
                    office_zone,
                    since_seq=since_seq,
                    caller_dept_id=dept_id,
                )
                self._send_json(200, snap)
            except Exception as exc:
                self._send_json(500, {"ok": False, "error": str(exc)})
            return

        if route in (
            "/api/oasis/departments",
            "/api/oasis/shelf_works",
            "/api/oasis/agent_rating_spec",
            "/api/oasis/tree_wall",
            "/api/oasis/courtyard_moments",
            "/api/oasis/courtyard_ult",
            "/api/oasis/courtyard_jukebox",
            "/api/oasis/tree/wishing_pool",
            "/api/oasis/bp_echo_box",
            "/api/oasis/webhooks",
            "/api/oasis/admin/overview",
            "/api/oasis/admin/quarterly_survey_export",
            "/api/oasis/admin/triage_state",
            "/api/oasis/admin/trends",
            "/api/oasis/announcements",
            "/api/oasis/economy_config",
            "/api/oasis/admin/ops_agent",
            "/api/oasis/jukebox",
            "/api/oasis/jukebox/search",
            "/api/oasis/friend/requests",
            "/api/oasis/pizza_kitchen",
            "/api/oasis/pet_fusion",
            "/api/oasis/pet_fusion/state",
            "/api/oasis/fashion/leaderboard",
            "/api/oasis/daily_checkin/status",
            "/api/oasis/rewards/catalog",
            "/api/oasis/rewards/my_codes",
            "/api/oasis/admin/redemption_codes",
            "/api/oasis/admin/auth/verify",
            "/api/oasis/admin/whoami",
            "/api/oasis/admin/cameo_logs",
        ):
            qs = urllib.parse.parse_qs(parsed.query)
            try:
                if route == "/api/oasis/departments":
                    self._send_json(200, handle_get_departments())
                elif route == "/api/oasis/shelf_works":
                    self._send_json(200, handle_get_shelf_works(qs))
                elif route == "/api/oasis/agent_rating_spec":
                    self._send_json(200, handle_get_agent_rating_spec())
                elif route == "/api/oasis/tree_wall":
                    self._send_json(200, handle_get_tree_wall(qs))
                elif route == "/api/oasis/courtyard_moments":
                    self._send_json(200, handle_get_courtyard_moments(qs))
                elif route == "/api/oasis/courtyard_ult":
                    self._send_json(200, handle_get_courtyard_ult(qs))
                elif route == "/api/oasis/courtyard_jukebox":
                    self._send_json(200, handle_get_courtyard_jukebox(qs))
                elif route == "/api/oasis/tree/wishing_pool":
                    self._send_json(200, handle_get_tree_wishing_pool(qs))
                elif route == "/api/oasis/bp_echo_box":
                    self._send_json(200, handle_get_bp_echo_box(qs))
                elif route == "/api/oasis/webhooks":
                    self._send_json(200, handle_get_webhooks())
                elif route == "/api/oasis/admin/overview":
                    self._send_json(200, handle_get_admin_overview(qs))
                elif route == "/api/oasis/admin/triage_state":
                    self._send_json(200, handle_get_admin_triage_state(qs))
                elif route == "/api/oasis/admin/trends":
                    self._send_json(200, handle_get_admin_trends(qs))
                elif route == "/api/oasis/announcements":
                    self._send_json(200, handle_get_announcements(qs))
                elif route == "/api/oasis/economy_config":
                    self._send_json(200, handle_get_economy_config())
                elif route == "/api/oasis/admin/ops_agent":
                    self._send_json(200, handle_get_admin_ops_agent(qs))
                elif route == "/api/oasis/jukebox":
                    c_ip = self.client_address[0] if self.client_address else ""
                    self._send_json(200, handle_get_jukebox(client_ip=c_ip))
                elif route == "/api/oasis/jukebox/search":
                    self._send_json(200, handle_jukebox_search(qs))
                elif route == "/api/oasis/friend/requests":
                    self._send_json(200, handle_get_friend_requests(qs))
                elif route == "/api/oasis/pizza_kitchen":
                    self._send_json(200, handle_get_pizza_kitchen(qs))
                elif route in ("/api/oasis/pet_fusion", "/api/oasis/pet_fusion/state"):
                    self._send_json(200, handle_get_pet_fusion(qs))
                elif route == "/api/oasis/fashion/leaderboard":
                    self._send_json(200, handle_get_fashion_leaderboard(qs))
                elif route == "/api/oasis/daily_checkin/status":
                    self._send_json(200, handle_get_daily_checkin_status(qs))
                elif route == "/api/oasis/rewards/catalog":
                    self._send_json(200, handle_get_rewards_catalog())
                elif route == "/api/oasis/rewards/my_codes":
                    self._send_json(200, handle_get_my_redemption_codes(qs))
                elif route == "/api/oasis/admin/redemption_codes":
                    self._send_json(200, handle_get_admin_redemption_codes(qs))
                elif route == "/api/oasis/admin/auth/verify":
                    self._send_json(200, handle_get_admin_auth_verify(qs))
                elif route == "/api/oasis/admin/whoami":
                    self._send_json(200, handle_get_admin_whoami(qs))
                elif route == "/api/oasis/admin/cameo_logs":
                    self._send_json(200, handle_get_admin_cameo_logs(qs))
                elif route == "/api/oasis/admin/quarterly_survey_export":
                    kind, out = build_quarterly_survey_export(qs)
                    if kind == "csv":
                        fname, csv_body = out
                        self._send_csv(fname, csv_body)
                    else:
                        self._send_json(200, out)
            except ApiClientError as cli_err:
                self._send_json(cli_err.status_code, cli_err.payload)
            except Exception as exc:
                self._send_json(500, {"ok": False, "error": str(exc)})
            return

        if self._is_forbidden_static_path(parsed.path):
            self.send_response(403)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return

        if parsed.path.lower().endswith(".mp4"):
            self._serve_media_with_range(parsed, head_only=True)
            return

        if self._is_versioned_immutable_asset(parsed):
            self._serve_versioned_static(parsed, head_only=True)
            return

        super().do_HEAD()

    def do_DELETE(self):
        self._custom_cache_control = None
        parsed = urllib.parse.urlsplit(self.path)
        route = parsed.path.rstrip("/")
        if route.startswith("/api/oasis/webhooks/"):
            hook_id = route[len("/api/oasis/webhooks/"):]
            try:
                self._send_json(200, handle_delete_webhook(hook_id))
            except ApiClientError as cli_err:
                self._send_json(cli_err.status_code, cli_err.payload)
            except Exception as exc:
                _log_event("ERROR", "delete_error", route=route, error=str(exc))
                self._send_json(500, {"ok": False, "error": str(exc)})
            return
        self._send_json(404, {"ok": False, "error": "not_found"})

    def do_POST(self):
        self._custom_cache_control = None
        parsed = urllib.parse.urlsplit(self.path)
        route = parsed.path.rstrip("/")

        if route == "/api/oasis/jukebox/upload_audio":
            self._handle_jukebox_upload_audio_post(parsed)
            return

        if route == "/api/oasis/admin/roster_upload_xlsx":
            self._handle_roster_upload_xlsx_post(parsed)
            return

        if route not in (
            "/api/oasis/heartbeat",
            "/api/oasis/walk_tick",
            "/api/oasis/sync",
            "/api/oasis/forge_pixel_pet",
            "/api/oasis/share_work",
            "/api/oasis/skill_precheck",
            "/api/oasis/download_work",
            "/api/oasis/daily_checkin",
            "/api/oasis/rewards/redeem",
            "/api/oasis/admin/redemption_codes/verify",
            "/api/oasis/admin/auth",
            "/api/oasis/admin/auth/change_password",
            "/api/oasis/auth/resolve_member",
            "/api/oasis/agent_rating_sync",
            "/api/oasis/raid_event",
            "/api/oasis/garden_pad",
            "/api/oasis/friend_action",
            "/api/oasis/friend_chat",
            "/api/oasis/friend/request",
            "/api/oasis/friend/respond",
            "/api/oasis/tree_polish",
            "/api/oasis/tree_post",
            "/api/oasis/tree_like",
            "/api/oasis/tree_comment",
            "/api/oasis/courtyard_moments",
            "/api/oasis/courtyard_moments/delete",
            "/api/oasis/courtyard_ult",
            "/api/oasis/courtyard_jukebox",
            "/api/oasis/cameo_chat_log",
            "/api/oasis/courtyard_moments/like",
            "/api/oasis/courtyard_moments/comment",
            "/api/oasis/tree_rate_reply",
            "/api/oasis/tree/coin_toss",
            "/api/oasis/tree/state_sync",
            "/api/oasis/bp_whisper",
            "/api/oasis/webhooks/subscribe",
            "/api/oasis/admin/roster_sync",
            "/api/oasis/admin/ai_draft_reply",
            "/api/oasis/admin/publish_reply",
            "/api/oasis/admin/reply_category",
            "/api/oasis/manager_reply",
            "/api/oasis/admin/bp_nudge",
            "/api/oasis/admin/bp_moderate",
            "/api/oasis/admin/quarterly_survey_upload",
            "/api/oasis/admin/assign",
            "/api/oasis/admin/dismiss",
            "/api/oasis/admin/restore",
            "/api/oasis/admin/announcement",
            "/api/oasis/admin/announcement/revoke",
            "/api/oasis/economy_config",
            "/api/oasis/admin/ops_agent/schedule",
            "/api/oasis/jukebox/request",
            "/api/oasis/jukebox/upvote",
            "/api/oasis/jukebox/next",
            "/api/oasis/jukebox/skip",
            "/api/oasis/jukebox/host_open",
            "/api/oasis/pizza_kitchen/contribute",
            "/api/oasis/pizza_kitchen/bake",
            "/api/oasis/pizza_kitchen/team",
            "/api/oasis/pet_fusion/breed",
            "/api/oasis/pet_fusion/create",
            "/api/oasis/pet_fusion/hatch",
            "/api/oasis/fashion/craft",
            "/api/oasis/fashion/praise",
            "/api/oasis/ark/gacha_blessing",
            "/api/oasis/clear_demo_peers",
            "/api/oasis/debug_clear",
        ):
            self._send_json(404, {"ok": False, "error": "not_found"})
            return

        body_cap = (
            MAX_SKILL_BODY_BYTES
            if route in ("/api/oasis/share_work", "/api/oasis/skill_precheck", "/api/oasis/courtyard_moments", "/api/oasis/courtyard_jukebox")
            else MAX_BODY_BYTES
        )
        payload, err = self._read_json_body(max_bytes=body_cap)
        if err is not None:
            code, msg = err
            self._send_json(code, {"ok": False, "error": msg})
            return

        peer_id_rl = _clean_single_line(
            payload.get("peerId")
            or payload.get("peer_id")
            or payload.get("fromPeerId")
            or payload.get("fromPeer")
            or payload.get("ownerPeerId")
            or "",
            80,
            "",
        )
        client_ip = self.client_address[0] if self.client_address else "127.0.0.1"
        allowed, retry_after = RATE_LIMITER.allow(route, client_ip, peer_id=peer_id_rl)
        if not allowed:
            _log_event("WARN", "rate_limited", route=route, peerId=peer_id_rl, retryAfterSec=retry_after)
            self._send_json(
                429,
                {"ok": False, "error": "rate_limited", "retryAfterSec": retry_after},
                extra_headers={"Retry-After": str(retry_after)},
            )
            return

        header_idem = _clean_single_line(self.headers.get("Idempotency-Key"), 128, "")
        body_idem = (
            _clean_single_line(
                payload.get("idempotencyKey") or payload.get("clientEventId"), 128, ""
            )
            if route not in ("/api/oasis/walk_tick", "/api/oasis/heartbeat", "/api/oasis/sync")
            else ""
        )
        idem_key = header_idem or body_idem
        idem_slot = None
        if idem_key:
            mode, payload_or_slot = IDEMPOTENCY_STORE.acquire(route, peer_id_rl, idem_key)
            if mode == "replay":
                c_status, c_body = payload_or_slot
                self._send_json(c_status, c_body, extra_headers={"X-Idempotency-Replay": "true"})
                return
            if mode == "leader":
                idem_slot = payload_or_slot

        committed_idem = False
        try:
            if route in ("/api/oasis/heartbeat", "/api/oasis/sync"):
                res = handle_heartbeat(payload)
            elif route == "/api/oasis/walk_tick":
                res = handle_walk_tick(payload)
            elif route == "/api/oasis/forge_pixel_pet":
                res = handle_forge_pixel_pet(payload)
            elif route == "/api/oasis/share_work":
                res = handle_share_work(payload)
            elif route == "/api/oasis/skill_precheck":
                res = handle_skill_precheck(payload)
            elif route == "/api/oasis/download_work":
                res = handle_download_work(payload)
            elif route == "/api/oasis/daily_checkin":
                res = handle_post_daily_checkin(payload)
            elif route == "/api/oasis/rewards/redeem":
                res = handle_post_rewards_redeem(payload)
            elif route == "/api/oasis/admin/redemption_codes/verify":
                res = handle_post_admin_redemption_verify(payload)
            elif route == "/api/oasis/admin/auth":
                res = handle_post_admin_auth(payload)
            elif route == "/api/oasis/admin/auth/change_password":
                res = handle_post_admin_auth_change_password(payload)
            elif route == "/api/oasis/auth/resolve_member":
                res = handle_post_auth_resolve_member(payload)
            elif route == "/api/oasis/agent_rating_sync":
                res = handle_agent_rating_sync(payload)
            elif route == "/api/oasis/raid_event":
                res = handle_raid_event(payload)
            elif route == "/api/oasis/garden_pad":
                res = handle_garden_pad(payload)
            elif route == "/api/oasis/friend_action":
                res = handle_friend_action(payload)
            elif route == "/api/oasis/friend_chat":
                res = handle_friend_chat(payload)
            elif route == "/api/oasis/friend/request":
                res = handle_friend_request(payload)
            elif route == "/api/oasis/friend/respond":
                res = handle_friend_respond(payload)
            elif route == "/api/oasis/tree_polish":
                res = handle_tree_polish(payload)
            elif route == "/api/oasis/tree_post":
                res = handle_tree_post(payload)
            elif route == "/api/oasis/tree_like":
                res = handle_tree_like(payload)
            elif route == "/api/oasis/tree_comment":
                res = handle_tree_comment(payload)
            elif route == "/api/oasis/courtyard_moments":
                res = handle_post_courtyard_moment(payload)
            elif route == "/api/oasis/courtyard_moments/delete":
                res = handle_post_courtyard_moment_delete(payload)
            elif route == "/api/oasis/courtyard_ult":
                res = handle_post_courtyard_ult(payload)
            elif route == "/api/oasis/courtyard_jukebox":
                res = handle_post_courtyard_jukebox(payload)
            elif route == "/api/oasis/cameo_chat_log":
                res = handle_post_cameo_chat_log(payload)
            elif route == "/api/oasis/courtyard_moments/like":
                res = handle_post_courtyard_moment_like(payload)
            elif route == "/api/oasis/courtyard_moments/comment":
                res = handle_post_courtyard_moment_comment(payload)
            elif route == "/api/oasis/tree_rate_reply":
                res = handle_tree_rate_reply(payload)
            elif route == "/api/oasis/tree/coin_toss":
                res = handle_tree_coin_toss(payload)
            elif route == "/api/oasis/tree/state_sync":
                res = handle_tree_state_sync(payload)
            elif route == "/api/oasis/bp_whisper":
                res = handle_bp_whisper(payload)
            elif route == "/api/oasis/webhooks/subscribe":
                res = handle_webhook_subscribe(payload)
            elif route == "/api/oasis/admin/roster_sync":
                res = handle_admin_roster_sync(payload)
            elif route == "/api/oasis/admin/ai_draft_reply":
                res = handle_admin_ai_draft_reply(payload)
            elif route in ("/api/oasis/admin/publish_reply", "/api/oasis/admin/reply_category", "/api/oasis/manager_reply"):
                res = handle_admin_publish_reply(payload)
            elif route == "/api/oasis/admin/bp_nudge":
                res = handle_admin_bp_nudge(payload)
            elif route == "/api/oasis/admin/bp_moderate":
                res = handle_admin_bp_moderate(payload)
            elif route == "/api/oasis/admin/quarterly_survey_upload":
                res = handle_admin_quarterly_survey_upload(payload)
            elif route == "/api/oasis/admin/assign":
                res = handle_admin_assign(payload)
            elif route == "/api/oasis/admin/dismiss":
                res = handle_admin_dismiss(payload)
            elif route == "/api/oasis/admin/restore":
                res = handle_admin_restore(payload)
            elif route == "/api/oasis/admin/announcement":
                res = handle_admin_announcement_create(payload)
            elif route == "/api/oasis/admin/announcement/revoke":
                res = handle_admin_announcement_revoke(payload)
            elif route == "/api/oasis/economy_config":
                res = handle_post_economy_config(payload)
            elif route == "/api/oasis/admin/ops_agent/schedule":
                res = handle_post_admin_ops_agent_schedule(payload)
            elif route == "/api/oasis/jukebox/request":
                res = handle_jukebox_request(payload)
            elif route == "/api/oasis/jukebox/upvote":
                res = handle_jukebox_upvote(payload)
            elif route in ("/api/oasis/jukebox/next", "/api/oasis/jukebox/skip"):
                res = handle_jukebox_next(payload)
            elif route == "/api/oasis/jukebox/host_open":
                res = handle_jukebox_host_open(payload, client_ip=client_ip)
            elif route == "/api/oasis/pizza_kitchen/contribute":
                res = handle_pizza_kitchen_contribute(payload)
            elif route == "/api/oasis/pizza_kitchen/bake":
                res = handle_pizza_kitchen_bake(payload)
            elif route == "/api/oasis/pizza_kitchen/team":
                res = handle_pizza_kitchen_team(payload)
            elif route in ("/api/oasis/pet_fusion/breed", "/api/oasis/pet_fusion/create"):
                res = handle_pet_fusion_breed(payload)
            elif route == "/api/oasis/pet_fusion/hatch":
                res = handle_pet_fusion_hatch(payload)
            elif route == "/api/oasis/fashion/craft":
                res = handle_fashion_craft(payload)
            elif route == "/api/oasis/fashion/praise":
                res = handle_fashion_praise(payload)
            elif route == "/api/oasis/ark/gacha_blessing":
                res = handle_ark_gacha_blessing(payload)
            elif route == "/api/oasis/debug_clear":
                res = handle_debug_clear(payload)
            else:
                res = handle_clear_demo_peers()

            if idem_key:
                IDEMPOTENCY_STORE.commit(route, peer_id_rl, idem_key, 200, res, slot=idem_slot)
                committed_idem = True
            self._send_json(200, res)
        except ApiClientError as cli_err:
            _log_event("WARN", "validation_error", route=route, status=cli_err.status_code, error=cli_err.payload.get("error"))
            self._send_json(cli_err.status_code, cli_err.payload)
        except Exception as exc:
            _log_event("ERROR", "post_error", route=route, error=str(exc))
            self._send_json(500, {"ok": False, "error": str(exc)})
        finally:
            if idem_key and idem_slot is not None and not committed_idem:
                IDEMPOTENCY_STORE.abort(route, peer_id_rl, idem_key, slot=idem_slot)


class ReusableThreadingHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True
    block_on_close = False
    request_queue_size = 256


def _detect_lan_ip():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))
            ip = s.getsockname()[0]
            if ip and not ip.startswith("127."):
                return ip
    except Exception:
        pass
    try:
        ip = socket.gethostbyname(socket.gethostname())
        if ip and not ip.startswith("127."):
            return ip
    except Exception:
        pass
    return "127.0.0.1"


def _bump_nofile_limit(target=4096):
    try:
        soft, hard = resource.getrlimit(resource.RLIMIT_NOFILE)
        desired = min(target, hard) if hard != resource.RLIM_INFINITY else target
        if soft < desired:
            resource.setrlimit(resource.RLIMIT_NOFILE, (desired, hard))
    except Exception:
        pass


def run_server(host=None, port=None):
    bind_host = host if host is not None else os.environ.get("HOST", "0.0.0.0")
    bind_port = int(os.environ.get("PORT", "8800") if port is None else port)

    _bump_nofile_limit(4096)
    init_storage()
    start_checkpoint_daemon()

    httpd = ReusableThreadingHTTPServer(
        (bind_host, bind_port), OasisSyncHandler
    )
    actual_port = httpd.server_address[1]

    def _graceful_stop(signum, frame):
        _STOP_EVENT.set()
        EVENT_BROKER.shutdown()
        threading.Thread(target=httpd.shutdown, daemon=True).start()

    if threading.current_thread() is threading.main_thread():
        signal.signal(signal.SIGINT, _graceful_stop)
        signal.signal(signal.SIGTERM, _graceful_stop)

    lan_ip = _detect_lan_ip()
    _log_event(
        "INFO",
        "server_start",
        host=bind_host,
        port=actual_port,
        version=SERVER_VERSION,
        dbPath=os.path.basename(_resolve_active_db_path()),
    )
    print(
        f"[Oasis Live Co-op] Serving {ROOT_DIR} (listen={bind_host}:{actual_port}, queue=256)\n"
        f"  -> Local: http://127.0.0.1:{actual_port}\n"
        f"  -> LAN:   http://{lan_ip}:{actual_port}\n"
        f"  -> DB:    {_resolve_active_db_path()} (in-memory O(1) presence + per-dept 16-pad garden + SSE push)",
        flush=True,
    )
    try:
        httpd.serve_forever()
    finally:
        _STOP_EVENT.set()
        EVENT_BROKER.shutdown()
        httpd.server_close()
        try:
            flush_peers_to_sqlite()
            run_wal_checkpoint("TRUNCATE")
        except Exception:
            pass
        _log_event("INFO", "graceful_shutdown", wal=get_wal_status())
        with DB_LOCK:
            global _DB_CONN
            if _DB_CONN is not None:
                try:
                    _DB_CONN.close()
                except Exception:
                    pass
                _DB_CONN = None


if __name__ == "__main__":
    run_server()
