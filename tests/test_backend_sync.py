import concurrent.futures
import csv
import hashlib
import hmac
import http.client
import io
import json
import os
import queue
import socket
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
import sys
from unittest import mock

import pytest

_REPO_ROOT = str(Path(__file__).resolve().parents[1])
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)

import oasis_sync_server as oss


def _json_request(base_url, method, path, body=None, headers=None, timeout=5.0):
    req_headers = {"Accept": "application/json"}
    data = None
    if body is not None:
        if isinstance(body, (bytes, bytearray)):
            data = bytes(body)
        elif isinstance(body, str):
            data = body.encode("utf-8")
        else:
            data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        req_headers.setdefault("Content-Type", "application/json; charset=utf-8")
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(f"{base_url}{path}", data=data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read()
            ct = resp.headers.get("Content-Type", "")
            parsed = json.loads(raw.decode("utf-8")) if "json" in ct else raw.decode("utf-8", errors="replace")
            return resp.status, dict(resp.headers), parsed
    except urllib.error.HTTPError as exc:
        raw = exc.read()
        try:
            parsed = json.loads(raw.decode("utf-8"))
        except Exception:
            parsed = raw.decode("utf-8", errors="replace")
        return exc.code, dict(exc.headers), parsed


class _SseReader:
    def __init__(self, host, port, path, headers=None, timeout=5.0):
        self.sock = socket.create_connection((host, port), timeout=timeout)
        self.sock.settimeout(timeout)
        hdrs = [
            f"GET {path} HTTP/1.1",
            f"Host: {host}:{port}",
            "Accept: text/event-stream",
            "Connection: keep-alive",
        ]
        if headers:
            for k, v in headers.items():
                hdrs.append(f"{k}: {v}")
        req_bytes = ("\r\n".join(hdrs) + "\r\n\r\n").encode("utf-8")
        self.sock.sendall(req_bytes)
        self._buf = b""
        self.status_line, self.resp_headers = self._read_headers()
        self.events = queue.Queue()
        self._stop = False
        self._thread = threading.Thread(target=self._loop, daemon=True)
        self._thread.start()

    def _read_headers(self):
        while b"\r\n\r\n" not in self._buf:
            chunk = self.sock.recv(4096)
            if not chunk:
                raise RuntimeError("EOF reading SSE headers")
            self._buf += chunk
        head, rest = self._buf.split(b"\r\n\r\n", 1)
        self._buf = rest
        lines = head.decode("utf-8", errors="replace").split("\r\n")
        status = lines[0]
        hdrs = {}
        for line in lines[1:]:
            if ":" in line:
                k, v = line.split(":", 1)
                hdrs[k.strip().lower()] = v.strip()
        return status, hdrs

    def _loop(self):
        while not self._stop:
            try:
                while b"\n\n" in self._buf:
                    block, rest = self._buf.split(b"\n\n", 1)
                    self._buf = rest
                    self._parse_block(block.decode("utf-8", errors="replace"))
                chunk = self.sock.recv(4096)
                if not chunk:
                    break
                self._buf += chunk
            except socket.timeout:
                continue
            except OSError:
                break

    def _parse_block(self, text):
        if not text.strip():
            return
        lines = text.splitlines()
        if all(l.startswith(":") for l in lines):
            self.events.put({"comment": "\n".join(lines), "ts_recv": time.perf_counter()})
            return
        ev_id = None
        ev_name = None
        data_lines = []
        for line in lines:
            if line.startswith("id:"):
                ev_id = line[3:].strip()
            elif line.startswith("event:"):
                ev_name = line[6:].strip()
            elif line.startswith("data:"):
                data_lines.append(line[5:].strip())
        raw_data = "\n".join(data_lines)
        parsed = json.loads(raw_data) if raw_data else {}
        self.events.put(
            {
                "id": ev_id,
                "event": ev_name,
                "data": parsed,
                "ts_recv": time.perf_counter(),
            }
        )

    def next_event(self, event_name=None, timeout=3.0, skip_comments=True):
        deadline = time.perf_counter() + timeout
        while True:
            rem = deadline - time.perf_counter()
            if rem <= 0:
                raise TimeoutError(f"Timed out waiting for SSE event {event_name!r}")
            item = self.events.get(timeout=rem)
            if skip_comments and "comment" in item:
                continue
            if event_name is None or item.get("event") == event_name:
                return item

    def close(self):
        self._stop = True
        try:
            self.sock.shutdown(socket.SHUT_RDWR)
        except OSError:
            pass
        try:
            self.sock.close()
        except OSError:
            pass
        self._thread.join(timeout=1.0)


@pytest.fixture()
def isolated_server(tmp_path, monkeypatch):
    db_path = str(tmp_path / "oasis_test.db")
    monkeypatch.setenv("OASIS_DB_PATH", db_path)
    # Ensure no external LLM keys or local_env.js cause real outbound calls during unit tests
    for k in ("GEMINI_API_KEY", "OPENAI_API_KEY", "AI_GATEWAY_API_KEY", "ZHIPUAI_API_KEY"):
        monkeypatch.delenv(k, raising=False)
    monkeypatch.setattr(oss, "_load_local_env_ai_config", lambda: {})

    oss.reconfigure_db(db_path)
    oss.init_storage()
    server = oss.ReusableThreadingHTTPServer(("127.0.0.1", 0), oss.OasisSyncHandler)
    host, port = server.server_address
    t = threading.Thread(target=server.serve_forever, kwargs={"poll_interval": 0.1}, daemon=True)
    t.start()
    yield {
        "base_url": f"http://{host}:{port}",
        "host": host,
        "port": port,
        "db_path": db_path,
        "server": server,
    }
    oss.EVENT_BROKER.shutdown()
    server.shutdown()
    server.server_close()
    oss.flush_peers_to_sqlite()
    oss.run_wal_checkpoint("TRUNCATE")
    oss.reconfigure_db(str(tmp_path / "closed.db"))


# =====================================================================
# 1. Real-Time SSE (<50ms), 10 Event Types, AOI, Targeting, Replay
# =====================================================================

def test_sse_realtime_push_all_10_event_types_and_latency(isolated_server):
    host, port, base = isolated_server["host"], isolated_server["port"], isolated_server["base_url"]

    sse_all = _SseReader(host, port, "/api/oasis/events?peerId=peer_alice&zone=all")
    try:
        assert "200 OK" in sse_all.status_line
        assert "text/event-stream" in sse_all.resp_headers.get("content-type", "")
        assert sse_all.resp_headers.get("x-accel-buffering") == "no"
        first_comment = sse_all.next_event(skip_comments=False, timeout=2.0)
        assert first_comment["comment"].startswith(": connected seq=")

        # 1. peer_presence (join)
        st, _, _ = _json_request(
            base,
            "POST",
            "/api/oasis/heartbeat",
            {
                "peerId": "peer_bob",
                "name": "Bob",
                "deptId": "dept_agent",
                "mapId": "workshop",
                "officeZone": "zone_1",
                "x": 0.42,
                "y": 0.61,
            },
        )
        assert st == 200
        ev_pres = sse_all.next_event("peer_presence", timeout=2.0)
        assert ev_pres["data"]["payload"]["peer"]["peerId"] == "peer_bob"

        # 2. peer_walk (<50ms local latency check)
        t0 = time.perf_counter()
        st, _, _ = _json_request(
            base,
            "POST",
            "/api/oasis/walk_tick",
            {
                "peerId": "peer_bob",
                "mapId": "workshop",
                "officeZone": "zone_1",
                "x": 0.48,
                "y": 0.64,
                "vx": 0.12,
                "vy": -0.04,
            },
        )
        assert st == 200
        ev_walk = sse_all.next_event("peer_walk", timeout=1.0)
        latency_ms = (ev_walk["ts_recv"] - t0) * 1000.0
        assert ev_walk["data"]["payload"]["peerId"] == "peer_bob"
        assert latency_ms < 50.0, f"SSE peer_walk latency too high: {latency_ms:.2f}ms"

        # 3. chat_message (targeted to peer_alice)
        st, _, _ = _json_request(
            base,
            "POST",
            "/api/oasis/friend_chat",
            {"fromPeerId": "peer_bob", "toPeerId": "peer_alice", "text": "去世界树看看"},
        )
        assert st == 200
        ev_chat = sse_all.next_event("chat_message", timeout=1.5)
        assert ev_chat["data"]["payload"]["message"]["toPeerId"] == "peer_alice"

        # 4. tree_post
        st, _, post_res = _json_request(
            base,
            "POST",
            "/api/oasis/tree_post",
            {
                "peerId": "peer_bob",
                "deptId": "dept_agent",
                "title": "SSE 联调提效建议",
                "content": "建议统一开发环境端口与脚本 @组织HRBP",
                "category": "高效工具",
            },
        )
        assert st == 200
        post_id = post_res["post"]["postId"]
        ev_tp = sse_all.next_event("tree_post", timeout=1.5)
        assert ev_tp["data"]["payload"]["post"]["postId"] == post_id

        # 5. tree_comment
        st, _, _ = _json_request(
            base,
            "POST",
            "/api/oasis/tree_comment",
            {"postId": post_id, "peerId": "peer_bob", "text": "非常赞同这个提议"},
        )
        assert st == 200
        ev_tc = sse_all.next_event("tree_comment", timeout=1.5)
        assert ev_tc["data"]["payload"]["postId"] == post_id

        # 6. tree_reply
        st, _, _ = _json_request(
            base,
            "POST",
            "/api/oasis/admin/publish_reply",
            {
                "role": "manager",
                "deptId": "dept_agent",
                "targetType": "issue_group",
                "targetId": post_id,
                "title": "【结论】本周优化脚本",
                "body": "【结论】同意并本周五落地。【原因】减少联调阻塞。【下一步和时间】周五前合并。",
                "confirmed": True,
            },
        )
        assert st == 200
        ev_tr = sse_all.next_event("tree_reply", timeout=1.5)
        assert ev_tr["event"] == "tree_reply"

        # 7. garden_pad
        st, _, _ = _json_request(
            base,
            "POST",
            "/api/oasis/garden_pad",
            {
                "action": "plant",
                "deptId": "dept_agent",
                "padIdx": 3,
                "ownerPeerId": "peer_bob",
                "ownerName": "Bob",
                "title": "SSE 自动测试花株",
                "category": "AI Agent",
            },
        )
        assert st == 200
        ev_gp = sse_all.next_event("garden_pad", timeout=1.5)
        assert ev_gp["data"]["payload"]["padIdx"] == 3
        assert ev_gp["data"]["payload"]["deptId"] == "dept_agent"

        # 8. raid_event
        st, _, _ = _json_request(
            base,
            "POST",
            "/api/oasis/raid_event",
            {
                "peerId": "peer_bob",
                "actorName": "Bob",
                "petName": "像素猫",
                "targetDept": "隔壁果园",
                "actionKind": "guard",
                "petLevel": 1,
                "guardStarlight": 2,
                "detailText": "像素猫成功守护果园",
            },
        )
        assert st == 200
        ev_re = sse_all.next_event("raid_event", timeout=1.5)
        assert ev_re["data"]["payload"]["event"]["actorName"] == "Bob"

        # 9. bp_echo (Alice sends whisper, HRBP publishes reply)
        st, _, w_res = _json_request(
            base,
            "POST",
            "/api/oasis/bp_whisper",
            {"peerId": "peer_alice", "deptId": "dept_agent", "text": "希望能有一位AI实战导师"},
        )
        assert st == 200
        tcode = w_res["whisper"]["ticketCode"]
        st, _, _ = _json_request(
            base,
            "POST",
            "/api/oasis/admin/publish_reply",
            {
                "role": "hrbp",
                "deptId": "dept_agent",
                "targetType": "bp_whisper",
                "targetId": tcode,
                "body": "收到，本周已为你安排一对一实战导师。",
                "confirmed": True,
            },
        )
        assert st == 200
        ev_bp = sse_all.next_event("bp_echo", timeout=1.5)
        assert ev_bp["data"]["payload"]["whisper"]["ticketCode"] == tcode

        # 10. sync_reset (on clear_demo_peers)
        st, _, _ = _json_request(base, "POST", "/api/oasis/clear_demo_peers", {})
        assert st == 200
        ev_sr = sse_all.next_event("sync_reset", timeout=1.5)
        assert ev_sr["event"] == "sync_reset"
    finally:
        sse_all.close()


def test_sse_aoi_zone_filter_and_private_isolation(isolated_server):
    host, port, base = isolated_server["host"], isolated_server["port"], isolated_server["base_url"]

    sse_studio = _SseReader(host, port, "/api/oasis/events?peerId=peer_charlie&zone=studio&officeZone=zone_1")
    sse_anon = _SseReader(host, port, "/api/oasis/events?zone=workshop")
    try:
        sse_studio.next_event(skip_comments=False, timeout=2.0)
        sse_anon.next_event(skip_comments=False, timeout=2.0)

        # Workshop walk -> filtered out for studio subscriber, received by workshop anon
        _json_request(
            base,
            "POST",
            "/api/oasis/walk_tick",
            {"peerId": "peer_w", "mapId": "workshop", "x": 0.3, "y": 0.3},
        )
        ev_w = sse_anon.next_event("peer_walk", timeout=1.5)
        assert ev_w["data"]["payload"]["peerId"] == "peer_w"
        with pytest.raises(queue.Empty):
            sse_studio.next_event("peer_walk", timeout=0.25)

        # Studio zone_2 walk -> filtered out for studio zone_1 subscriber
        _json_request(
            base,
            "POST",
            "/api/oasis/walk_tick",
            {"peerId": "peer_s2", "mapId": "studio", "officeZone": "zone_2", "x": 0.3, "y": 0.3},
        )
        with pytest.raises(queue.Empty):
            sse_studio.next_event("peer_walk", timeout=0.25)

        # Studio zone_1 walk -> delivered to studio zone_1 subscriber
        _json_request(
            base,
            "POST",
            "/api/oasis/walk_tick",
            {"peerId": "peer_s1", "mapId": "studio", "officeZone": "zone_1", "x": 0.35, "y": 0.45},
        )
        ev_s1 = sse_studio.next_event("peer_walk", timeout=1.5)
        assert ev_s1["data"]["payload"]["peerId"] == "peer_s1"

        # Private chat between alice and bob must NOT leak to charlie or empty peerId anon
        _json_request(
            base,
            "POST",
            "/api/oasis/friend_chat",
            {"fromPeerId": "peer_alice", "toPeerId": "peer_bob", "text": "私聊保密内容"},
        )
        with pytest.raises(queue.Empty):
            sse_studio.next_event("chat_message", timeout=0.25)
        with pytest.raises(queue.Empty):
            sse_anon.next_event("chat_message", timeout=0.25)

        # Private bp_echo for alice must NOT leak to charlie or anon
        _, _, w_res = _json_request(
            base,
            "POST",
            "/api/oasis/bp_whisper",
            {"peerId": "peer_alice", "deptId": "dept_agent", "text": "私密反馈测试"},
        )
        _json_request(
            base,
            "POST",
            "/api/oasis/admin/publish_reply",
            {
                "role": "hrbp",
                "targetType": "bp_whisper",
                "targetId": w_res["whisper"]["ticketCode"],
                "body": "HRBP 仅向发信人私密回信。",
            },
        )
        with pytest.raises(queue.Empty):
            sse_studio.next_event("bp_echo", timeout=0.25)
        with pytest.raises(queue.Empty):
            sse_anon.next_event("bp_echo", timeout=0.25)
    finally:
        sse_studio.close()
        sse_anon.close()


def test_sse_last_event_id_replay_and_sync_reset_on_expired_seq(isolated_server):
    host, port, base = isolated_server["host"], isolated_server["port"], isolated_server["base_url"]

    # Emit two events before subscribing
    _json_request(
        base, "POST", "/api/oasis/walk_tick", {"peerId": "peer_r1", "mapId": "workshop", "x": 0.2, "y": 0.2}
    )
    seq_before = oss.EVENT_BROKER.current_seq()
    _json_request(
        base, "POST", "/api/oasis/walk_tick", {"peerId": "peer_r2", "mapId": "workshop", "x": 0.4, "y": 0.4}
    )

    sse_replay = _SseReader(
        host,
        port,
        "/api/oasis/events?peerId=viewer&zone=all",
        headers={"Last-Event-ID": str(seq_before)},
    )
    try:
        ev = sse_replay.next_event("peer_walk", timeout=1.5)
        assert ev["data"]["payload"]["peerId"] == "peer_r2"
    finally:
        sse_replay.close()

    # Overflow ring buffer (>2048) so seq=1 is expired
    for i in range(2060):
        oss.EVENT_BROKER.publish("peer_walk", zone="workshop", payload={"peerId": f"p_{i}"})

    sse_expired = _SseReader(host, port, "/api/oasis/events?peerId=viewer&zone=all&lastEventId=1")
    try:
        ev_reset = sse_expired.next_event("sync_reset", timeout=1.5)
        assert ev_reset["data"]["payload"]["reason"] == "history_expired"
    finally:
        sse_expired.close()


def test_http_fallback_and_80_concurrent_peers_burst(isolated_server):
    base = isolated_server["base_url"]

    def _one_peer(idx):
        pid = f"load_peer_{idx}"
        st1, _, d1 = _json_request(
            base,
            "POST",
            "/api/oasis/heartbeat",
            {"peerId": pid, "name": f"Peer{idx}", "deptId": "dept_agent", "mapId": "workshop", "x": 0.5, "y": 0.5},
        )
        st2, _, d2 = _json_request(
            base,
            "POST",
            "/api/oasis/walk_tick",
            {"peerId": pid, "mapId": "workshop", "x": 0.52, "y": 0.53, "vx": 0.1, "vy": 0.1},
        )
        return st1, st2, d1.get("ok"), d2.get("ok")

    with concurrent.futures.ThreadPoolExecutor(max_workers=24) as pool:
        results = list(pool.map(_one_peer, range(80)))
    assert all(r == (200, 200, True, True) for r in results)

    st_snap, _, snap = _json_request(base, "GET", "/api/oasis/snapshot?peerId=load_peer_0&mapId=workshop")
    assert st_snap == 200 and snap["ok"] is True and snap["onlineCount"] >= 80
    st_sync, _, sync = _json_request(base, "GET", "/api/oasis/sync?peerId=load_peer_0")
    assert st_sync == 200 and sync["ok"] is True


# =====================================================================
# 2. Validation, Rate Limit, Idempotency, Logging, WAL, Health, run_server
# =====================================================================

def test_server_side_validation_400_and_413(isolated_server):
    base = isolated_server["base_url"]

    # Out-of-range coordinates & NaN / Inf / bool
    for bad_x in (-0.1, 1.5, True, "abc"):
        st, _, res = _json_request(base, "POST", "/api/oasis/walk_tick", {"peerId": "p1", "x": bad_x, "y": 0.5})
        assert st == 400 and res["ok"] is False

    # NaN / Inf literal JSON rejected
    st, _, _ = _json_request(base, "POST", "/api/oasis/walk_tick", '{"peerId":"p1","x":NaN,"y":0.5}')
    assert st == 400

    # Invalid deptId vs valid aliases
    st, _, res = _json_request(base, "POST", "/api/oasis/heartbeat", {"peerId": "p1", "deptId": "dept_nonexistent_xyz"})
    assert st == 400 and res["error"] == "invalid_dept_id"

    for alias in ("dept_sg_local", "dept_eff", "dept_ux", "dept_recommend", "dept_b2b", "dept_dir_direct", "dept_overseas_scout"):
        st, _, res = _json_request(base, "POST", "/api/oasis/heartbeat", {"peerId": f"p_{alias}", "deptId": alias})
        assert st == 200 and res["deptId"] == oss.DEPT_ALIASES.get(alias, alias)

    # Out-of-range padIdx on plant AND water
    st, _, res = _json_request(
        base,
        "POST",
        "/api/oasis/garden_pad",
        {"action": "plant", "deptId": "dept_agent", "padIdx": 16, "title": "bad"},
    )
    assert st == 400 and res["error"] == "invalid_pad_idx"

    st, _, res = _json_request(
        base,
        "POST",
        "/api/oasis/garden_pad",
        {"action": "water", "deptId": "dept_agent", "padIdx": -1},
    )
    assert st == 400 and res["error"] == "invalid_pad_idx"

    # Negative values on rating/raid/garden
    st, _, _ = _json_request(
        base,
        "POST",
        "/api/oasis/agent_rating_sync",
        {"workId": "wk_seed_agent_04", "manualStars": -1},
    )
    assert st == 400

    st, _, _ = _json_request(
        base,
        "POST",
        "/api/oasis/raid_event",
        {"peerId": "p1", "guardStarlight": -5},
    )
    assert st == 400

    # Oversized JSON field -> 400
    st, _, res = _json_request(
        base,
        "POST",
        "/api/oasis/tree_post",
        {"peerId": "p1", "title": "ok", "content": "x" * 9000},
    )
    assert st == 400 and res["error"] == "payload_field_too_large"

    # Raw HTTP body > 128 KB -> 413
    st, _, res = _json_request(
        base,
        "POST",
        "/api/oasis/tree_post",
        b'{"peerId":"p1","title":"huge","content":"' + (b"a" * 135000) + b'"}',
    )
    assert st == 413 and res["error"] == "payload_too_large"


def test_rate_limiter_429_and_idempotency_replay(isolated_server, monkeypatch):
    base = isolated_server["base_url"]

    # Idempotency-Key + clientEventId replay must not duplicate DB rows
    hdrs = {"Idempotency-Key": "idem-post-001"}
    payload = {"peerId": "peer_idem", "deptId": "dept_agent", "title": "幂等唯一帖子", "content": "内容唯一"}
    st1, _, r1 = _json_request(base, "POST", "/api/oasis/tree_post", payload, headers=hdrs)
    st2, h2, r2 = _json_request(base, "POST", "/api/oasis/tree_post", payload, headers=hdrs)
    assert st1 == 200 and st2 == 200
    assert r1["post"]["postId"] == r2["post"]["postId"]
    assert h2.get("X-Idempotency-Replay") == "true"

    # clientEventId in JSON body
    p_chat = {"fromPeerId": "p_a", "toPeerId": "p_b", "text": "幂等私聊", "clientEventId": "ce-chat-77"}
    s1, _, c1 = _json_request(base, "POST", "/api/oasis/friend_chat", p_chat)
    s2, _, c2 = _json_request(base, "POST", "/api/oasis/friend_chat", p_chat)
    assert s1 == 200 and s2 == 200 and c1["message"]["id"] == c2["message"]["id"]

    # Rate limit triggers 429 + Retry-After when configured via OASIS_RL_*
    monkeypatch.setenv("OASIS_RL_WRITE_CAP", "2")
    monkeypatch.setenv("OASIS_RL_WRITE_RATE", "0.01")
    oss.RATE_LIMITER.reset()
    statuses = []
    retry_after = None
    last_body = None
    for idx in range(5):
        st, h, b = _json_request(
            base,
            "POST",
            "/api/oasis/tree_post",
            {"peerId": "burst_peer", "title": f"t{idx}", "content": f"body {idx}"},
        )
        statuses.append(st)
        if st == 429:
            retry_after = h.get("Retry-After")
            last_body = b
    assert 429 in statuses
    assert int(retry_after) >= 1
    assert last_body["ok"] is False and last_body["error"] == "rate_limited"


def test_structured_logging_wal_checkpoint_health_and_run_server_port0(tmp_path, monkeypatch, capsys):
    # Structured zero-PII logging check
    oss._log_event(
        "INFO",
        "unit_test_event",
        peerId="p_log",
        ip="10.2.3.4",
        phone="13812345678",
        email="alice@company.com",
        note="联系 13900001111 或 alice@corp.io",
    )
    out = capsys.readouterr().out.strip().splitlines()[-1]
    parsed_log = json.loads(out)
    assert "ip" not in parsed_log and "phone" not in parsed_log and "email" not in parsed_log
    assert "13900001111" not in parsed_log["note"] and "alice@corp.io" not in parsed_log["note"]

    # run_server(port=0) in non-main thread must not crash signal.signal or fall back to 8800
    db_file = str(tmp_path / "run_srv_test.db")
    monkeypatch.setenv("OASIS_DB_PATH", db_file)
    oss.reconfigure_db(db_file)
    holder = {}
    ready = threading.Event()

    orig_cls = oss.ReusableThreadingHTTPServer

    class CaptureServer(orig_cls):
        def __init__(self, server_address, RequestHandlerClass):
            super().__init__(server_address, RequestHandlerClass)
            holder["server"] = self
            ready.set()

    with mock.patch.object(oss, "ReusableThreadingHTTPServer", CaptureServer):
        th = threading.Thread(target=oss.run_server, kwargs={"host": "127.0.0.1", "port": 0}, daemon=True)
        th.start()
        assert ready.wait(timeout=3.0)
        srv = holder["server"]
        actual_port = srv.server_address[1]
        assert actual_port > 0 and actual_port != 8800

        st, _, health = _json_request(f"http://127.0.0.1:{actual_port}", "GET", "/api/oasis/health")
        assert st == 200
        assert health["ok"] is True
        assert health["wal"]["mode"] == "wal"
        assert health["pushLatencyTargetMs"] == 50
        assert "sseSubscribers" in health and "rateLimit" in health

        # Verify PASSIVE checkpoint updates state
        res_ckpt = oss.run_wal_checkpoint("PASSIVE")
        assert res_ckpt["lastCheckpointMode"] == "PASSIVE"
        assert oss.get_wal_status()["checkpointCount"] >= 1

        srv.shutdown()
        th.join(timeout=4.0)
        assert oss.get_wal_status()["lastCheckpointMode"] == "TRUNCATE"


# =====================================================================
# 3. R3 Data-Sync: Agent Rating, Webhooks, Roster Sync, Survey Export
# =====================================================================

def test_agent_hybrid_rating_webhooks_and_shelf_limit(isolated_server):
    base = isolated_server["base_url"]

    # Spec check
    st, _, spec = _json_request(base, "GET", "/api/oasis/agent_rating_spec")
    assert st == 200 and spec["ok"] is True
    assert "webhookContract" in spec and len(spec["ratingCriteria"]) == 4

    # Start local webhook receiver
    received = []
    ev_recv = threading.Event()

    class HookHandler(BaseHTTPRequestHandler):
        def do_POST(self):
            ln = int(self.headers.get("Content-Length", "0") or "0")
            raw = self.rfile.read(ln)
            received.append((dict(self.headers), raw))
            ev_recv.set()
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b'{"ok":true}')

        def log_message(self, fmt, *args):
            return

    hook_srv = HTTPServer(("127.0.0.1", 0), HookHandler)
    hk_host, hk_port = hook_srv.server_address
    hk_thread = threading.Thread(target=hook_srv.serve_forever, daemon=True)
    hk_thread.start()
    try:
        secret = "oasis_hmac_secret_xyz"
        st, _, sub_res = _json_request(
            base,
            "POST",
            "/api/oasis/webhooks/subscribe",
            {"url": f"http://{hk_host}:{hk_port}/hook", "events": ["agent_rating_sync"], "secret": secret},
        )
        assert st == 200
        hook_id = sub_res["webhook"]["id"]

        st, _, list_res = _json_request(base, "GET", "/api/oasis/webhooks")
        assert st == 200 and any(w["id"] == hook_id and w["hasSecret"] for w in list_res["webhooks"])

        # Test hybrid rating: aiExtractScore=72 (aiStars=3), manualStars=5 => round(0.5*3 + 0.5*5) = 4
        # regardless of downloads
        st, _, rate_res = _json_request(
            base,
            "POST",
            "/api/oasis/agent_rating_sync",
            {
                "workId": "wk_seed_agent_04",
                "aiExtractScore": 72.0,
                "manualStars": 5,
                "standardVersion": "Agent-Scale-v1.1",
            },
        )
        assert st == 200
        wk = rate_res["work"]
        assert wk["agentStars"] == 4
        assert wk["ratingBreakdown"]["aiStars"] == 3
        assert wk["ratingBreakdown"]["manualStars"] == 5
        assert wk["ratingBreakdown"]["finalStars"] == 4

        # Verify webhook signature
        assert ev_recv.wait(timeout=3.0)
        hdrs, raw_body = received[0]
        expected_sig = "sha256=" + hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
        assert hdrs.get("X-Oasis-Signature") == expected_sig
        assert hdrs.get("X-Oasis-Event") == "agent_rating_sync"

        # Verify download_work does NOT alter agentStars
        dl_before = wk["downloads"]
        st, _, dl_res = _json_request(base, "POST", "/api/oasis/download_work", {"workId": "wk_seed_agent_04"})
        assert st == 200 and dl_res["downloads"] == dl_before + 1
        assert dl_res["work"]["agentStars"] == 4

        # shelf_works supports limit up to 500 and exposes ratingBreakdown
        st, _, sw = _json_request(base, "GET", "/api/oasis/shelf_works?limit=500")
        assert st == 200 and sw["maxShelfCapacity"] == 500
        assert all("ratingBreakdown" in w for w in sw["works"])

        # Delete webhook
        st, _, del_res = _json_request(base, "DELETE", f"/api/oasis/webhooks/{hook_id}")
        assert st == 200 and del_res["deletedId"] == hook_id
    finally:
        hook_srv.shutdown()
        hook_srv.server_close()


def test_roster_sync_and_quarterly_survey_fog_masking_all_roles(isolated_server):
    base = isolated_server["base_url"]

    # Attempting to lower fogPrivacyMinMembers < 7 MUST fail
    st, _, err = _json_request(
        base,
        "POST",
        "/api/oasis/admin/roster_sync",
        {
            "fogPrivacyMinMembers": 5,
            "departments": [{"id": "dept_agent", "name": "智能Agent开发部", "memberCount": 14}],
        },
    )
    assert st == 400 and err["error"] == "privacy_threshold_locked"

    # Valid roster sync strips PII keys and persists
    st, _, sync_res = _json_request(
        base,
        "POST",
        "/api/oasis/admin/roster_sync",
        {
            "fogPrivacyMinMembers": 7,
            "departments": [
                {
                    "id": "dept_dir_direct",
                    "name": "总监直属攻坚组",
                    "memberCount": 4,
                    "baseConfig": {"phone": "13800001111", "maxDailyEcho": 3},
                }
            ],
        },
    )
    assert st == 200 and sync_res["fogPrivacyMinMembers"] == 7

    # Upload real survey rows (no demo flag)
    csv_body = (
        "部门ID,季度,风气得分,士气得分,信心得分,AI First采纳度,参与率,核心洞察\n"
        "dept_agent,2026-Q4,88.5,85.0,91.0,93.0,96.0,Agent 研发团队对全链路工具协同满意度提升。\n"
        "dept_dir_direct,2026-Q4,82.0,79.0,84.0,90.0,100.0,直属小团队内部专项洞察。\n"
    )
    st, _, up_res = _json_request(
        base,
        "POST",
        "/api/oasis/admin/quarterly_survey_upload",
        {"quarter": "2026-Q4", "csvText": csv_body},
    )
    assert st == 200 and up_res["isDemoBaseline"] is False

    # Export JSON across ALL roles (manager requesting dept_dir_direct directly, plus director & hrbp via all_bu):
    # dept_direct (<7) MUST be fog-masked for EVERY role
    for role in ("manager", "director", "hrbp"):
        q_dept = "dept_dir_direct" if role == "manager" else "all_bu"
        st, _, exp = _json_request(
            base,
            "GET",
            f"/api/oasis/admin/quarterly_survey_export?role={role}&deptId={q_dept}&format=json",
        )
        assert st == 200
        by_id = {r["deptId"]: r for r in exp["rows"]}
        if role != "manager":
            assert by_id["dept_agent"]["isDemoBaseline"] is False
            assert by_id["dept_agent"]["dataSourceLabel"] == "已同步真实调研数据"
            assert by_id["dept_agent"]["ethosScore"] == 88.5

        direct_row = by_id["dept_direct"]
        assert direct_row["fogMasked"] is True
        assert direct_row["ethosScore"] == "雾中保护"
        assert direct_row["moraleScore"] == "雾中保护"
        assert direct_row["confidenceScore"] == "雾中保护"
        assert direct_row["aiAdoptionScore"] == "雾中保护"
        assert direct_row["responseRate"] == "雾中保护"
        assert "雾中保护" in direct_row["keyFinding"]

    # Verify CSV export also masks <7 for hrbp
    st, _, csv_out = _json_request(
        base,
        "GET",
        "/api/oasis/admin/quarterly_survey_export?role=hrbp&deptId=all_bu&format=csv",
    )
    assert st == 200
    rows_csv = list(csv.DictReader(io.StringIO(csv_out.lstrip("\ufeff"))))
    dir_csv = next(r for r in rows_csv if r["部门ID"] == "dept_direct")
    assert "雾中保护" in dir_csv["风气得分"]
    assert "82.0" not in dir_csv["风气得分"]


# =====================================================================
# 4. R4 BP Reply, Privacy, HRBP Mentions, AI Draft Fallback, Echo Box
# =====================================================================

def test_admin_overview_director_all_bu_hrbp_privacy_and_bp_echo_lifecycle(isolated_server):
    base = isolated_server["base_url"]

    # Create @组织HRBP tree post + private bp_whisper
    _json_request(
        base,
        "POST",
        "/api/oasis/tree_post",
        {
            "peerId": "peer_emp_1",
            "deptId": "dept_agent",
            "title": "跨时区夜间联调节奏建议",
            "content": "@组织HRBP 希望能对齐日间重叠会议窗口",
            "category": "高效工具",
        },
    )
    st, _, w_res = _json_request(
        base,
        "POST",
        "/api/oasis/bp_whisper",
        {"peerId": "peer_emp_2", "deptId": "dept_agent", "tag": "转型适应", "text": "后端转Agent有些焦虑"},
    )
    assert st == 200
    tcode = w_res["whisper"]["ticketCode"]

    # Director + all_bu gets cross-dept overview, NEVER collapsed to single manager, NEVER sees bpWhispers
    st, _, dir_ov = _json_request(base, "GET", "/api/oasis/admin/overview?role=director&deptId=all_bu")
    assert st == 200 and dir_ov["role"] == "director" and dir_ov["deptId"] == "all"
    assert dir_ov["bpWhispers"] == []
    assert any(item.get("isHrbpMention") for item in dir_ov["pendingItems"])
    # overdueMonitor masks avgReplyHours on <7 fogMasked team
    direct_od = next(o for o in dir_ov["overdueMonitor"] if o["deptId"] == "dept_direct")
    assert direct_od["fogMasked"] is True and direct_od["avgReplyHours"] is None

    # Manager MUST NOT see bpWhispers
    st, _, mgr_ov = _json_request(base, "GET", "/api/oasis/admin/overview?role=manager&deptId=dept_agent")
    assert st == 200 and mgr_ov["bpWhispers"] == []

    # HRBP sees bpWhispers
    st, _, bp_ov = _json_request(base, "GET", "/api/oasis/admin/overview?role=hrbp&deptId=all_bu")
    assert st == 200 and bp_ov["role"] == "hrbp"
    assert any(w["ticketCode"] == tcode for w in bp_ov["bpWhispers"])

    # AI draft fallback returns structured templates when no LLM key configured
    st, _, draft_pub = _json_request(
        base,
        "POST",
        "/api/oasis/admin/ai_draft_reply",
        {"role": "manager", "deptId": "dept_agent", "issueTitle": "测试配额审批慢"},
    )
    assert st == 200 and draft_pub["source"] == "structured_fallback"
    assert "【结论】" in draft_pub["draftText"]

    st, _, draft_bp = _json_request(
        base,
        "POST",
        "/api/oasis/admin/ai_draft_reply",
        {"role": "hrbp", "targetType": "bp_whisper", "issueTitle": "转型适应", "issueSummary": "担心跟不上"},
    )
    assert st == 200 and draft_bp["source"] == "structured_fallback"
    assert len(draft_bp.get("templates", [])) >= 1

    # Confirmed=False -> 400
    st, _, err = _json_request(
        base,
        "POST",
        "/api/oasis/admin/publish_reply",
        {"role": "hrbp", "targetType": "bp_whisper", "targetId": tcode, "body": "x", "confirmed": False},
    )
    assert st == 400 and err["error"] == "confirmation_required"

    # Manager trying to reply bp_whisper -> 403
    st, _, err = _json_request(
        base,
        "POST",
        "/api/oasis/admin/publish_reply",
        {"role": "manager", "targetType": "bp_whisper", "targetId": tcode, "body": "越权测试"},
    )
    assert st == 403 and err["error"] == "hrbp_role_required"

    # HRBP replies bp_whisper -> replied & visible in sender's bp_echo_box
    st, _, pub_res = _json_request(
        base,
        "POST",
        "/api/oasis/admin/publish_reply",
        {"role": "hrbp", "targetType": "bp_whisper", "targetId": tcode, "body": "已安排 1对1 导师陪跑。", "confirmed": True},
    )
    assert st == 200 and pub_res["published"]["status"] == "replied"

    st, _, box = _json_request(base, "GET", "/api/oasis/bp_echo_box?peerId=peer_emp_2")
    assert st == 200
    matched = next(w for w in box["whispers"] if w["ticketCode"] == tcode)
    assert matched["status"] == "replied" and "导师陪跑" in matched["bpReply"]

    # Ensure bp_whisper content NEVER leaked to public tree_wall
    st, _, wall = _json_request(base, "GET", "/api/oasis/tree_wall?deptId=all_bu")
    assert st == 200
    wall_blob = json.dumps(wall, ensure_ascii=False)
    assert "后端转Agent有些焦虑" not in wall_blob


# =====================================================================
# 5. R5 Playtest, Per-Dept Garden, Pet Guard Cap, Privacy Redlines
# =====================================================================

def test_privacy_redlines_dujianjin_purge_and_pii_scrubbing(isolated_server):
    base = isolated_server["base_url"]
    server_src = open(oss.__file__, "r", encoding="utf-8").read()
    assert "\u675c\u5efa\u91d1" not in server_src

    # Verify DB migration scrubs legacy occurrences across all tables
    with oss.DB_LOCK:
        conn = oss.get_db()
        conn.execute(
            "INSERT INTO tree_posts (post_id, dept_id, author_peer_id, content, created_at) VALUES (?, ?, ?, ?, ?)",
            ("legacy_dj", "dept_agent", "p_legacy", "\u675c\u5efa\u91d1测试：联系\u675c\u5efa\u91d1 13812345678", time.time()),
        )
        conn.commit()
    oss.reconfigure_db(isolated_server["db_path"])
    oss.init_storage()
    with oss.DB_LOCK:
        conn = oss.get_db()
        row = conn.execute("SELECT content FROM tree_posts WHERE post_id = 'legacy_dj'").fetchone()
        assert "\u675c\u5efa\u91d1" not in row["content"]

    # Email, phone, 工号 scrubbed across chat/tree/work while preserving @组织HRBP
    st, _, post_r = _json_request(
        base,
        "POST",
        "/api/oasis/tree_post",
        {
            "peerId": "p_pii",
            "content": "工号 12345 建议：@组织HRBP 请联系 dev.user@company.com 或 13911112222 同步。",
        },
    )
    assert st == 200
    c_text = post_r["post"]["content"]
    assert "@组织HRBP" in c_text
    assert "dev.user@company.com" not in c_text
    assert "13911112222" not in c_text
    assert "12345" not in c_text

    st, _, chat_r = _json_request(
        base,
        "POST",
        "/api/oasis/friend_chat",
        {"fromPeerId": "p1", "toPeerId": "p2", "text": "发邮件到 test.abc@corp.com 或打 91234567"},
    )
    assert st == 200
    assert "test.abc@corp.com" not in chat_r["message"]["text"]
    assert "91234567" not in chat_r["message"]["text"]

    # Privacy redline check on overview & snapshot
    _, _, ov = _json_request(base, "GET", "/api/oasis/admin/overview?role=director&deptId=all_bu")
    ov_str = json.dumps(ov, ensure_ascii=False)
    for forbidden in ("绩效", "在线时长", "关机状态", "离职倾向", "人员流动"):
        assert forbidden not in ov_str


def test_per_dept_garden_isolation_peers_dept_persistence_and_pet_guard_cap(isolated_server):
    base = isolated_server["base_url"]

    # 1. peers.dept_id persisted across DB reload
    st, _, hb = _json_request(
        base,
        "POST",
        "/api/oasis/heartbeat",
        {"peerId": "peer_persist", "name": "PersistUser", "deptId": "dept_search", "mapId": "studio"},
    )
    assert st == 200 and hb["deptId"] == "dept_search" and hb["you"]["peerId"] == "peer_persist"
    oss.flush_peers_to_sqlite()
    with oss.DB_LOCK:
        row = oss.get_db().execute("SELECT dept_id FROM peers WHERE peer_id = 'peer_persist'").fetchone()
        assert row["dept_id"] == "dept_search"

    # 2. Per-dept 16-plot garden isolation + omitted deptId defaults to PILOT_DEPT_ID
    st, _, g_search = _json_request(
        base,
        "POST",
        "/api/oasis/garden_pad",
        {"action": "plant", "deptId": "dept_search", "padIdx": 5, "title": "搜索专属花株"},
    )
    assert st == 200 and g_search["deptId"] == "dept_search" and g_search["padIdx"] == 5
    assert len(g_search["sharedPads"]) == 16

    st, _, g_agent = _json_request(
        base,
        "POST",
        "/api/oasis/garden_pad",
        {"action": "plant", "padIdx": 5, "title": "Agent默认试点花株"},
    )
    assert st == 200 and g_agent["deptId"] == oss.PILOT_DEPT_ID and g_agent["padIdx"] == 5

    _, _, snap_search = _json_request(base, "GET", "/api/oasis/snapshot?deptId=dept_search")
    _, _, snap_agent = _json_request(base, "GET", "/api/oasis/snapshot?deptId=dept_agent")
    assert snap_search["sharedPads"][5]["plantedSkill"]["title"] == "搜索专属花株"
    assert snap_agent["sharedPads"][5]["plantedSkill"]["title"] == "Agent默认试点花株"

    # 3. Max 1 active pet per peer & daily guard cap 5 -> 10 -> 15 -> 20
    _json_request(
        base,
        "POST",
        "/api/oasis/heartbeat",
        {"peerId": "peer_pet", "name": "PetOwner", "deptId": "dept_agent", "mapId": "studio"},
    )
    st1, _, fp1 = _json_request(
        base,
        "POST",
        "/api/oasis/forge_pixel_pet",
        {"peerId": "peer_pet", "prompt": "烈焰机甲虎"},
    )
    assert st1 == 200 and fp1["petSpec"]["name"]
    st2, _, fp2 = _json_request(
        base,
        "POST",
        "/api/oasis/forge_pixel_pet",
        {"peerId": "peer_pet", "prompt": "星尘荧光狐"},
    )
    assert st2 == 200 and fp2["petSpec"]["name"]
    _, _, snap_pet = _json_request(base, "GET", "/api/oasis/snapshot")
    p_pet = next(p for p in snap_pet["peers"] if p["peerId"] == "peer_pet")
    assert p_pet["petName"] == fp2["petSpec"]["name"]
    assert isinstance(p_pet["petState"], dict) and p_pet["petState"]["name"] == fp2["petSpec"]["name"]

    # Lv1 cap = 5: request 4 then 3 -> second capped to 1 granted (total 5)
    st, _, r1 = _json_request(
        base,
        "POST",
        "/api/oasis/raid_event",
        {"peerId": "guard_p", "actionKind": "guard", "petLevel": 1, "guardStarlight": 4},
    )
    assert st == 200 and r1["guardQuota"]["dailyGuardCap"] == 5 and r1["guardQuota"]["grantedStarlight"] == 4
    st, _, r2 = _json_request(
        base,
        "POST",
        "/api/oasis/raid_event",
        {"peerId": "guard_p", "actionKind": "guard", "petLevel": 1, "guardStarlight": 3},
    )
    assert st == 200 and r2["guardQuota"]["grantedStarlight"] == 1 and r2["guardQuota"]["capReached"] is True

    # Upgrade to Lv2 (cap=10), Lv3 (cap=15), Lv4 (cap=20)
    st, _, r3 = _json_request(
        base,
        "POST",
        "/api/oasis/raid_event",
        {"peerId": "guard_p", "actionKind": "guard", "petLevel": 4, "guardStarlight": 30},
    )
    assert st == 200 and r3["guardQuota"]["dailyGuardCap"] == 20 and r3["guardQuota"]["dailyGuardedStarlight"] == 20


# =====================================================================
# 6. Iteration 2 Hardening: Fog Leak, Concurrent Idempotency, DB_LOCK,
#    PII Scrubbing, Exact Roles, Validation Edge Gaps, Replay, 200-SSE
# =====================================================================

def test_admin_overview_all_bu_fog_masking_for_small_teams(isolated_server):
    base = isolated_server["base_url"]

    # Sync custom 4-person <7 team + use built-in <7 dept_direct
    st, _, _ = _json_request(
        base,
        "POST",
        "/api/oasis/admin/roster_sync",
        {
            "fogPrivacyMinMembers": 7,
            "departments": [{"id": "dept_tiny_probe", "name": "四人文创小分队", "memberCount": 4}],
        },
    )
    assert st == 200

    # Post @组织HRBP in <7 dept_direct and dept_tiny_probe
    secret_direct = "SMALL_DIRECT_SECRET_QUOTE 测试算力申请慢 @组织HRBP"
    secret_tiny = "TINY_PROBE_SECRET_QUOTE 跨区会议太晚了 @组织HRBP"
    assert _json_request(base, "POST", "/api/oasis/tree_post", {"peerId": "p_fog_d", "deptId": "dept_direct", "content": secret_direct})[0] == 200
    assert _json_request(base, "POST", "/api/oasis/tree_post", {"peerId": "p_fog_t", "deptId": "dept_tiny_probe", "content": secret_tiny})[0] == 200

    # Also seed an author_only moderation item & a manager_reply for <7 team directly in DB
    with oss.DB_LOCK:
        conn = oss.get_db()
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
                "tp_tiny_mod",
                "dept_tiny_probe",
                "p_fog_t",
                "工具与提效",
                "morale",
                "P1",
                "TINY_MOD_SECRET_QUOTE 情绪待审核内容",
                1,
                "[]",
                "author_only",
                "guardrail",
                "",
                0,
                0,
                "general_voice",
                "open",
                0.0,
                "pending_review",
                time.time(),
            ),
        )
        conn.execute(
            """
            INSERT INTO manager_replies (
                dept_id, target_type, target_id, category, manager_role,
                reply_title, reply_text, helpful_votes, neutral_votes, unhelpful_votes,
                rated_peers_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, 0, '{}', ?)
            """,
            (
                "dept_tiny_probe",
                "cluster",
                "general_voice",
                "团队成长",
                "负责人",
                "TINY_REPLY_SECRET_TITLE",
                "TINY_REPLY_SECRET_BODY",
                time.time(),
            ),
        )
        conn.commit()

    # Verify tree_wall?scope=all hides <7 teams
    st, _, wall = _json_request(base, "GET", "/api/oasis/tree_wall?scope=all")
    assert st == 200
    wall_blob = json.dumps(wall, ensure_ascii=False)
    assert "SMALL_DIRECT_SECRET_QUOTE" not in wall_blob
    assert "TINY_PROBE_SECRET_QUOTE" not in wall_blob

    # Verify admin/overview?deptId=all_bu hides <7 quotes/items/moderation/replies for BOTH director and hrbp
    for role in ("director", "hrbp"):
        st, _, ov = _json_request(base, "GET", f"/api/oasis/admin/overview?role={role}&deptId=all_bu")
        assert st == 200
        # Check dimensions quotes, clusteredIssues, pendingItems, repliedItems, moderationQueue
        for leaked_token in (
            "SMALL_DIRECT_SECRET_QUOTE",
            "TINY_PROBE_SECRET_QUOTE",
            "TINY_MOD_SECRET_QUOTE",
            "TINY_REPLY_SECRET_TITLE",
            "TINY_REPLY_SECRET_BODY",
        ):
            assert leaked_token not in json.dumps(ov["dimensions"], ensure_ascii=False)
            assert leaked_token not in json.dumps(ov["clusteredIssues"], ensure_ascii=False)
            assert leaked_token not in json.dumps(ov["pendingItems"], ensure_ascii=False)
            assert leaked_token not in json.dumps(ov["repliedItems"], ensure_ascii=False)
            assert leaked_token not in json.dumps(ov["moderationQueue"], ensure_ascii=False)
        for did in ("dept_direct", "dept_tiny_probe"):
            od = next(o for o in ov["overdueMonitor"] if o["deptId"] == did)
            assert od["fogMasked"] is True and od["avgReplyHours"] is None


def test_idempotency_concurrent_8_thread_race_and_peer_isolation(isolated_server):
    base = isolated_server["base_url"]
    shared_key = "race-idem-key-888"

    # 1. 8 concurrent threads synchronized on Barrier(8) for peer_race_a
    barrier = threading.Barrier(8)
    results = []
    lock = threading.Lock()

    def _fire(idx):
        barrier.wait(timeout=5.0)
        st, hdrs, body = _json_request(
            base,
            "POST",
            "/api/oasis/bp_whisper",
            {"peerId": "peer_race_a", "deptId": "dept_agent", "text": f"并发幂等悄悄话 {idx}"},
            headers={"Idempotency-Key": shared_key},
        )
        with lock:
            results.append((st, hdrs.get("X-Idempotency-Replay", ""), body["whisper"]["ticketCode"], body["whisper"]["id"]))

    threads = [threading.Thread(target=_fire, args=(i,)) for i in range(8)]
    for t in threads:
        t.start()
    for t in threads:
        t.join(timeout=8.0)

    assert len(results) == 8
    assert all(r[0] == 200 for r in results)
    ticket_codes = {r[2] for r in results}
    whisper_ids = {r[3] for r in results}
    assert len(ticket_codes) == 1
    assert len(whisper_ids) == 1
    replays = [r for r in results if r[1] == "true"]
    assert len(replays) == 7

    # Only 1 whisper row created in DB for peer_race_a
    st, _, box_a = _json_request(base, "GET", "/api/oasis/bp_echo_box?peerId=peer_race_a")
    assert st == 200 and len(box_a["whispers"]) == 1

    # 2. Cross-peer isolation: peer_race_b with the EXACT same Idempotency-Key MUST NOT get peer_race_a's whisper!
    st_b, hdrs_b, res_b = _json_request(
        base,
        "POST",
        "/api/oasis/bp_whisper",
        {"peerId": "peer_race_b", "deptId": "dept_agent", "text": "同事B的独立悄悄话"},
        headers={"Idempotency-Key": shared_key},
    )
    assert st_b == 200
    assert hdrs_b.get("X-Idempotency-Replay") is None
    assert res_b["whisper"]["ticketCode"] not in ticket_codes
    assert "同事B" in res_b["whisper"]["content"]

    # 3. Leader abort safety: if leader fails (400 validation error), waiters do not hang
    abort_barrier = threading.Barrier(4)
    abort_results = []

    def _fire_bad(_idx):
        abort_barrier.wait(timeout=5.0)
        st_err, _, err_body = _json_request(
            base,
            "POST",
            "/api/oasis/bp_whisper",
            {"peerId": "peer_abort", "text": ""},
            headers={"Idempotency-Key": "abort-key-1"},
        )
        with lock:
            abort_results.append((st_err, err_body.get("error")))

    bad_threads = [threading.Thread(target=_fire_bad, args=(i,)) for i in range(4)]
    for t in bad_threads:
        t.start()
    for t in bad_threads:
        t.join(timeout=5.0)
    assert len(abort_results) == 4
    assert all(r == (400, "empty_whisper_text") for r in abort_results)


def test_admin_overview_hrbp_non_blocking_under_db_lock(isolated_server, monkeypatch):
    base = isolated_server["base_url"]

    # Seed an author_only post into moderationQueue for dept_agent
    with oss.DB_LOCK:
        conn = oss.get_db()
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
                "tp_mod_fast",
                "dept_agent",
                "p_mod",
                "工具与提效",
                "morale",
                "P1",
                "测试配额审批太慢了，申请排队卡了3天",
                1,
                "[]",
                "author_only",
                "guardrail",
                "",
                0,
                0,
                "api_quota",
                "open",
                0.0,
                "pending_review",
                time.time(),
            ),
        )
        conn.commit()

    # If _call_configured_llm were called from handle_get_admin_overview under DB_LOCK, it would sleep 1.5s & fail!
    llm_calls = []

    def _slow_llm(*args, **kwargs):
        llm_calls.append(1)
        time.sleep(1.5)
        return "should not be called inside DB_LOCK"

    monkeypatch.setattr(oss, "_call_configured_llm", _slow_llm)

    t0 = time.perf_counter()
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        f_ov = pool.submit(_json_request, base, "GET", "/api/oasis/admin/overview?role=hrbp&deptId=all_bu")
        f_lk = pool.submit(_json_request, base, "POST", "/api/oasis/tree_like", {"postId": "tp_mod_fast", "peerId": "p_liker"})
        st_ov, _, ov = f_ov.result(timeout=2.0)
        st_lk, _, lk = f_lk.result(timeout=2.0)
    elapsed_ms = (time.perf_counter() - t0) * 1000.0

    assert st_ov == 200 and st_lk == 200 and lk["ok"] is True
    assert len(llm_calls) == 0
    assert any(m["postId"] == "tp_mod_fast" and m["suggestedDeidContent"] for m in ov["moderationQueue"])
    assert elapsed_ms < 250.0, f"admin/overview stalled under DB_LOCK: {elapsed_ms:.1f}ms"


def test_pii_scrubbing_pet_state_garden_filename_forge_and_friend_action(isolated_server):
    base = isolated_server["base_url"]
    pii_tokens = ("13812345678", "91234567", "E10086", "leak.user@corp.com")

    # 1. heartbeat & walk_tick with PII inside petState
    pet_pii = {
        "active": True,
        "id": "pet_13812345678",
        "name": "Cat_13812345678",
        "prompt": "找 leak.user@corp.com 工号:E10086",
        "bubble": "Call 91234567 now",
        "battleCry": "Mail leak.user@corp.com!",
        "traitSummary": "工号:E10086 专属守护灵宠",
        "mapId": "workshop",
        "x": 0.4,
        "y": 0.5,
    }
    st_hb, _, hb = _json_request(
        base,
        "POST",
        "/api/oasis/heartbeat",
        {"peerId": "p_pet_pii", "anonName": "Colleague", "petState": pet_pii},
    )
    assert st_hb == 200
    st_wt, _, wt = _json_request(
        base,
        "POST",
        "/api/oasis/walk_tick",
        {"peerId": "p_pet_pii", "mapId": "workshop", "x": 0.45, "y": 0.55, "petState": pet_pii},
    )
    assert st_wt == 200
    st_sn, _, snap = _json_request(base, "GET", "/api/oasis/snapshot")
    assert st_sn == 200
    snap_blob = json.dumps(snap, ensure_ascii=False)
    for tok in pii_tokens:
        assert tok not in snap_blob, f"Raw PII {tok} leaked in snapshot"

    # 2. garden_pad plant fileName & share_work fileName PII scrubbing
    st_gp, _, gp = _json_request(
        base,
        "POST",
        "/api/oasis/garden_pad",
        {
            "action": "plant",
            "deptId": "dept_agent",
            "padIdx": 6,
            "ownerPeerId": "p_pet_pii",
            "ownerName": "User_13812345678",
            "fileName": "pii_13812345678_leak.user@corp.com.md",
            "title": "Skill_91234567",
            "summary": "工号:E10086 测试",
            "content": "联系 leak.user@corp.com",
        },
    )
    assert st_gp == 200
    gp_blob = json.dumps(gp["pad"], ensure_ascii=False)
    for tok in pii_tokens:
        assert tok not in gp_blob, f"Raw PII {tok} leaked in garden_pad"

    # 3. forge_pixel_pet PII scrubbing
    st_fp, _, fp = _json_request(
        base,
        "POST",
        "/api/oasis/forge_pixel_pet",
        {"peerId": "p_pet_pii", "prompt": "闪电猫 13812345678 leak.user@corp.com 工号:E10086"},
    )
    assert st_fp == 200
    fp_blob = json.dumps(fp["petSpec"], ensure_ascii=False)
    for tok in ("13812345678", "E10086", "leak.user@corp.com"):
        assert tok not in fp_blob, f"Raw PII {tok} leaked in forge_pixel_pet"

    # 4. friend_action PII scrubbing
    st_fa, _, fa = _json_request(
        base,
        "POST",
        "/api/oasis/friend_action",
        {
            "action": "add_friend",
            "fromPeerId": "p_fa_1",
            "toPeerId": "p_fa_2",
            "fromName": "Alice_13812345678",
            "toName": "Bob_91234567",
            "fromRole": "lead_leak.user@corp.com",
        },
    )
    assert st_fa == 200
    fa_blob = json.dumps(fa, ensure_ascii=False)
    for tok in ("13812345678", "91234567", "leak.user@corp.com"):
        assert tok not in fa_blob, f"Raw PII {tok} leaked in friend_action"


def test_exact_role_checks_and_validation_edge_gaps(isolated_server):
    base = isolated_server["base_url"]

    # Create whisper to target
    st, _, w_res = _json_request(
        base,
        "POST",
        "/api/oasis/bp_whisper",
        {"peerId": "p_auth", "deptId": "dept_agent", "text": "权限校验测试悄悄话"},
    )
    assert st == 200
    tcode = w_res["whisper"]["ticketCode"]

    # Substring bypasses ("not_hrbp", "hrbp_fake") MUST return 403 hrbp_role_required
    for bad_role in ("not_hrbp", "hrbp_fake", "manager", "director", "guest", ""):
        st_r, _, err_r = _json_request(
            base,
            "POST",
            "/api/oasis/admin/publish_reply",
            {"managerRole": bad_role, "targetType": "bp_whisper", "targetId": tcode, "body": "越权"},
        )
        assert st_r == 403 and err_r["error"] == "hrbp_role_required", f"Role {bad_role!r} bypassed auth!"

    # quarterly_survey_export with role="" or role="guest" MUST lock to single dept (dept_agent)
    for bad_export_role in ("", "guest", "manager"):
        st_e, _, exp = _json_request(
            base,
            "GET",
            f"/api/oasis/admin/quarterly_survey_export?role={urllib.parse.quote(bad_export_role)}&deptId=all_bu&format=json",
        )
        assert st_e == 200
        assert exp["deptId"] == oss.PILOT_DEPT_ID
        assert exp["count"] == 1

    # garden_pad plant with preferredPadIdx=null and padIdx=16 MUST return 400
    st_g, _, err_g = _json_request(
        base,
        "POST",
        "/api/oasis/garden_pad",
        {"action": "plant", "preferredPadIdx": None, "padIdx": 16, "title": "bad_pad"},
    )
    assert st_g == 400 and err_g["error"] == "invalid_pad_idx"

    # admin/ai_draft_reply & admin/bp_nudge with invalid deptId MUST return 400
    st_d, _, err_d = _json_request(
        base,
        "POST",
        "/api/oasis/admin/ai_draft_reply",
        {"role": "manager", "deptId": "dept_bogus_999", "issueTitle": "test"},
    )
    assert st_d == 400 and err_d["error"] == "invalid_dept_id"

    st_n, _, err_n = _json_request(
        base,
        "POST",
        "/api/oasis/admin/bp_nudge",
        {"deptId": "dept_bogus_999"},
    )
    assert st_n == 400 and err_n["error"] == "invalid_dept_id"


def test_sse_replay_overflow_and_200_subscribers_under_50ms(isolated_server):
    host, port, base = isolated_server["host"], isolated_server["port"], isolated_server["base_url"]

    # 1. Replay overflow (>256 matching events, <2048 ring buffer) emits single sync_reset(reason="replay_overflow")
    oss.EVENT_BROKER.publish("peer_walk", zone="workshop", payload={"peerId": "ov_anchor"})
    seq_start = oss.EVENT_BROKER.current_seq()
    for i in range(300):
        oss.EVENT_BROKER.publish("peer_walk", zone="workshop", payload={"peerId": f"ov_{i}"})
    sse_ov = _SseReader(
        host,
        port,
        f"/api/oasis/events?peerId=viewer_ov&zone=all&lastEventId={seq_start}",
    )
    try:
        ev = sse_ov.next_event("sync_reset", timeout=2.0)
        assert ev["data"]["payload"]["reason"] == "replay_overflow"
        with pytest.raises(queue.Empty):
            sse_ov.next_event(timeout=0.15)
    finally:
        sse_ov.close()

    # 2. 200 concurrent SSE subscribers + 60 walkers -> <50ms p50/p95 SSE push latency
    bg_socks = []
    stop_drain = threading.Event()
    stop_walkers = threading.Event()
    probe = None
    try:
        zones = (
            "zone=studio&officeZone=zone_1",
            "zone=studio&officeZone=zone_2",
            "zone=workshop",
            "zone=sanctuary",
            "zone=all",
        )
        for i in range(199):
            s = socket.create_connection((host, port), timeout=5.0)
            s.sendall(
                f"GET /api/oasis/events?peerId=bg_sse_{i}&{zones[i % len(zones)]} HTTP/1.1\r\nHost: {host}:{port}\r\n\r\n".encode()
            )
            buf = b""
            while b": connected" not in buf:
                buf += s.recv(1024)
            s.setblocking(False)
            bg_socks.append(s)

        def _drain_bg():
            while not stop_drain.is_set():
                for s in bg_socks:
                    try:
                        while s.recv(65536):
                            pass
                    except (BlockingIOError, OSError):
                        pass
                time.sleep(0.02)

        threading.Thread(target=_drain_bg, daemon=True).start()

        probe = _SseReader(host, port, "/api/oasis/events?peerId=probe_200&zone=workshop")
        probe.next_event(skip_comments=False, timeout=2.0)

        def _walker(idx):
            conn = http.client.HTTPConnection(host, port, timeout=5.0)
            z_map = "workshop" if idx % 2 == 0 else "studio"
            oz = "zone_1" if idx % 4 == 1 else "zone_2"
            step = 0
            while not stop_walkers.is_set():
                step += 1
                body = json.dumps(
                    {"peerId": f"w200_{idx}", "mapId": z_map, "officeZone": oz, "x": 0.25 + (step % 4) * 0.05, "y": 0.5}
                ).encode()
                try:
                    conn.request("POST", "/api/oasis/walk_tick", body, {"Content-Type": "application/json"})
                    conn.getresponse().read()
                except Exception:
                    pass
                time.sleep(0.2)
            conn.close()

        for i in range(60):
            threading.Thread(target=_walker, args=(i,), daemon=True).start()

        time.sleep(0.3)
        latencies = []
        p_conn = http.client.HTTPConnection(host, port, timeout=5.0)
        try:
            for k in range(25):
                marker = f"probe_200_m_{k}"
                body = json.dumps({"peerId": marker, "mapId": "workshop", "x": 0.45, "y": 0.55}).encode()
                t0 = time.perf_counter()
                p_conn.request("POST", "/api/oasis/walk_tick", body, {"Content-Type": "application/json"})
                resp = p_conn.getresponse()
                resp.read()
                assert resp.status == 200
                while True:
                    ev = probe.next_event("peer_walk", timeout=2.0)
                    if ev["data"]["payload"].get("peerId") == marker:
                        latencies.append((ev["ts_recv"] - t0) * 1000.0)
                        break
                time.sleep(0.01)
        finally:
            p_conn.close()

        latencies.sort()
        p50 = latencies[len(latencies) // 2]
        p95 = latencies[int(len(latencies) * 0.95)]
        assert p50 < 50.0, f"200-SSE p50 latency too high: {p50:.2f}ms"
        assert p95 < 50.0, f"200-SSE p95 latency too high: {p95:.2f}ms"
    finally:
        stop_walkers.set()
        stop_drain.set()
        if probe is not None:
            probe.close()
        for s in bg_socks:
            try:
                s.close()
            except OSError:
                pass
