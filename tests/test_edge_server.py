"""Unit/integration tests for server/oasis_edge_server.py (no browser needed)."""
import gzip
import json
import urllib.error
import urllib.request


def _req(url, method="GET", headers=None, data=None):
    req = urllib.request.Request(url, method=method, headers=headers or {}, data=data)
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()


def _chat(base, content="你好", origin=None, extra=None):
    body = {"model": "anything", "messages": [{"role": "user", "content": content}], "max_tokens": 5000}
    body.update(extra or {})
    h = {"Content-Type": "application/json"}
    if origin:
        h["Origin"] = origin
    return _req(base + "/api/llm/v1/chat/completions", "POST", h, json.dumps(body).encode())


def test_health_reports_ai(edge):
    code, _, body = _req(edge + "/api/oasis/health")
    info = json.loads(body)
    assert code == 200 and info["ok"] and info["ai"] is True
    assert info["model"] == "doubao-test-model"
    assert "key" not in json.dumps(info).lower().replace("ai", "")  # no secrets leaked


def test_health_without_key(edge_no_ai):
    info = json.loads(_req(edge_no_ai + "/api/oasis/health")[2])
    assert info["ai"] is False
    code, _, body = _chat(edge_no_ai)
    assert code == 503


def test_static_index_gzip_nocache(edge):
    code, h, body = _req(edge + "/", headers={"Accept-Encoding": "gzip"})
    assert code == 200 and h.get("Content-Encoding") == "gzip"
    assert h.get("Cache-Control") == "no-cache"
    assert b"<html" in gzip.decompress(body)[:2000].lower()


def test_versioned_assets_are_immutable(edge):
    code, h, _ = _req(edge + "/scene_engine.js?v=34.0", headers={"Accept-Encoding": "gzip"})
    assert code == 200 and "immutable" in h.get("Cache-Control", "")
    code, h, _ = _req(edge + "/maps/map_skill_garden_role_gravity.webp?v=34.0")
    assert code == 200 and h.get("Content-Type") == "image/webp" and "immutable" in h.get("Cache-Control", "")


def test_etag_304(edge):
    _, h, _ = _req(edge + "/styles.css?v=34.0")
    code, _, body = _req(edge + "/styles.css?v=34.0", headers={"If-None-Match": h["ETag"]})
    assert code == 304 and body == b""


def test_sensitive_paths_never_served(edge):
    for p in ["/server/oasis_edge_server.py", "/local_env.js", "/.env", "/.git/config", "/config/org_roster_mock.xlsx", "/../etc/passwd"]:
        code, h, body = _req(edge + p)
        assert b"VOLC_ARK" not in body and b"import argparse" not in body and b"[core]" not in body, p
        assert code in (200, 404)
        if code == 200:
            assert "text/html" in h.get("Content-Type", ""), p  # SPA shell only


def test_audio_range_requests(edge):
    import os
    from conftest import REPO
    mp3 = sorted(os.listdir(REPO / "media" / "bgm"))[0]
    code, h, body = _req(edge + "/media/bgm/" + mp3, headers={"Range": "bytes=10-109"})
    assert code == 206 and len(body) == 100 and h["Content-Range"].startswith("bytes 10-109/")


def test_unknown_api_is_fast_json_404(edge):
    code, h, body = _req(edge + "/api/oasis/heartbeat")
    assert code == 404 and json.loads(body)["reason"] == "not_available_on_edge"


def test_llm_proxy_injects_server_key_and_model(edge, fake_ark):
    code, _, body = _chat(edge, "你好 NPC", origin="https://pixel-oasis-worldtree.surge.sh")
    data = json.loads(body)
    assert code == 200, data
    assert "假豆包" in data["choices"][0]["message"]["content"]
    last = fake_ark["calls"][-1]
    assert last["auth"] == "Bearer test-key-not-real-123456"
    assert last["body"]["model"] == "doubao-test-model"          # client model ignored
    assert last["body"]["max_tokens"] <= 900                     # capped
    assert last["body"]["thinking"] == {"type": "disabled"}      # low-latency mode
    assert last["body"]["messages"][0]["role"] == "system"       # guard rail prepended


def test_llm_proxy_rejects_foreign_origin(edge):
    code, _, body = _chat(edge, origin="https://evil.example.com")
    assert code == 403


def test_llm_proxy_allows_configured_origin_and_cors(edge):
    code, h, _ = _chat(edge, origin="https://allowed.example.com")
    assert code in (200, 429)
    assert h.get("Access-Control-Allow-Origin") == "https://allowed.example.com"


def test_llm_proxy_validation(edge):
    h = {"Content-Type": "application/json", "Origin": "http://localhost:3000"}
    assert _req(edge + "/api/llm/v1/chat/completions", "POST", h, b"not json")[0] == 400
    assert _req(edge + "/api/llm/v1/chat/completions", "POST", h, json.dumps({"messages": []}).encode())[0] == 400
    big = json.dumps({"messages": [{"role": "user", "content": "x" * 60000}]}).encode()
    assert _req(edge + "/api/llm/v1/chat/completions", "POST", h, big)[0] == 413


def test_llm_upstream_error_maps_to_502(edge):
    code, _, body = _chat(edge, "FORCE_UPSTREAM_500", origin="http://localhost:3000")
    assert code in (502, 429)


def test_llm_rate_limit(edge):
    codes = [_chat(edge, "spam", origin="http://127.0.0.1")[0] for _ in range(12)]
    assert 429 in codes
