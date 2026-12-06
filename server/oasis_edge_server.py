#!/usr/bin/env python3
"""
Oasis Edge Server (v34.0) — zero-dependency backend for 绿洲工区 · 世界树.

Why: the static Surge deployment ships everything to the browser and revalidates
~300 files on every visit (Cache-Control: max-age=0). This server:

  1. Serves the static frontend with gzip (pre-compressed, cached in memory),
     strong ETags and long-lived immutable caching for versioned assets
     (maps/sprites/media/*.js?v=...), so repeat visits are near-instant.
  2. Hosts a secure server-side LLM proxy for NPC AI dialogue:
       POST /api/llm/v1/chat/completions   (OpenAI-compatible)
     -> Volcano Engine Ark (Doubao). The API key lives ONLY in server env
        (VOLC_ARK_API_KEY) and is never sent to the browser.
     Guard rails: origin allow-list, per-IP + global rate limits, request size,
     message count and max_tokens caps, upstream timeout.
  3. GET /api/oasis/health reports capabilities so the frontend auto-wires AI.

Run locally:
    VOLC_ARK_API_KEY=... python3 server/oasis_edge_server.py --port 8080
Env:
    PORT                  listen port (default 8080)
    VOLC_ARK_API_KEY      Ark API key (required for AI)
    VOLC_ARK_BASE_URL     default https://ark.cn-beijing.volces.com/api/v3
    VOLC_ARK_MODEL        default doubao-seed-2-1-lite-260915
    OASIS_ALLOWED_ORIGINS comma list of extra CORS origins
    OASIS_AI_RPM_PER_IP   default 30 ; OASIS_AI_RPH_GLOBAL default 1500
"""
import argparse
import gzip
import hashlib
import json
import mimetypes
import os
import sys
import threading
import time
import urllib.error
import urllib.request
from collections import deque
from email.utils import formatdate
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

VERSION = "34.0"
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), os.pardir))

# ----------------------------------------------------------------------------
# Config
# ----------------------------------------------------------------------------


def _load_dotenv():
    """Optional local convenience: read ROOT/.env or server/.env without logging values."""
    if os.environ.get("OASIS_DOTENV_DISABLE") == "1":
        return
    for p in (os.path.join(ROOT, ".env"), os.path.join(ROOT, "server", ".env")):
        if not os.path.isfile(p):
            continue
        try:
            with open(p, "r", encoding="utf-8") as fh:
                for line in fh:
                    line = line.strip()
                    if not line or line.startswith("#") or "=" not in line:
                        continue
                    k, v = line.split("=", 1)
                    k = k.strip()
                    v = v.strip().strip('"').strip("'")
                    if k and k not in os.environ:
                        os.environ[k] = v
        except OSError:
            pass


_load_dotenv()

ARK_KEY = (os.environ.get("VOLC_ARK_API_KEY") or "").strip()
ARK_BASE = (os.environ.get("VOLC_ARK_BASE_URL") or "https://ark.cn-beijing.volces.com/api/v3").strip().rstrip("/")
ARK_MODEL = (os.environ.get("VOLC_ARK_MODEL") or "doubao-seed-2-1-lite-260915").strip()
AI_RPM_PER_IP = int(os.environ.get("OASIS_AI_RPM_PER_IP", "30"))
AI_RPH_GLOBAL = int(os.environ.get("OASIS_AI_RPH_GLOBAL", "1500"))
MAX_BODY = 48 * 1024
MAX_MESSAGES = 24
MAX_CONTENT_CHARS = 6000
MAX_TOKENS_CAP = 900
UPSTREAM_TIMEOUT = 45
NPC_GUARD_PROMPT = (
    "你是温暖童话风虚拟办公世界《绿洲工区 · 世界树》里的角色。始终友善、积极、简洁；"
    "不要编造真实的统计数字、人名或公司内部信息，被问到具体数据时用俏皮的方式引导玩家去游戏里的看板查看；"
    "不索取姓名、工号、联系方式；拒绝违法、成人、攻击性内容。"
)

DEFAULT_ORIGINS = {
    "https://pixel-oasis-worldtree.surge.sh",
    "https://oasis-worldtree.surge.sh",
    "https://oasis-worldtree-mvp.surge.sh",
}
EXTRA_ORIGINS = {o.strip().rstrip("/") for o in (os.environ.get("OASIS_ALLOWED_ORIGINS") or "").split(",") if o.strip()}

# Never serve these from disk
DENY_PREFIXES = ("/.git", "/server", "/.env", "/tests", "/scripts", "/node_modules", "/private_data", "/data/")
DENY_SUFFIXES = (".xlsx", ".xls", ".csv", ".db", ".py", ".pyc", ".env", ".log", ".sh")
DENY_NAMES = {"/local_env.js", "/CNAME", "/.surgeignore", "/.gitignore", "/Procfile", "/railway.json", "/nixpacks.toml"}

COMPRESSIBLE = {
    "text/html", "text/css", "application/javascript", "text/javascript", "application/json",
    "image/svg+xml", "text/plain", "application/xml", "text/xml", "application/manifest+json",
}
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("audio/mpeg", ".mp3")
mimetypes.add_type("application/manifest+json", ".webmanifest")

# ----------------------------------------------------------------------------
# Caches & rate limiting
# ----------------------------------------------------------------------------

_file_cache = {}          # path -> (mtime, size, etag, raw_bytes_or_None, gz_bytes_or_None)
_file_cache_lock = threading.Lock()
_FILE_CACHE_MAX_BYTES = 160 * 1024 * 1024
_file_cache_bytes = 0

_rate_lock = threading.Lock()
_ip_hits = {}             # ip -> deque[timestamps]
_global_hits = deque()
_stats = {"ai_ok": 0, "ai_err": 0, "ai_limited": 0, "started": time.time()}


def _rate_check(ip):
    now = time.time()
    with _rate_lock:
        dq = _ip_hits.setdefault(ip, deque())
        while dq and now - dq[0] > 60:
            dq.popleft()
        while _global_hits and now - _global_hits[0] > 3600:
            _global_hits.popleft()
        if len(dq) >= AI_RPM_PER_IP or len(_global_hits) >= AI_RPH_GLOBAL:
            return False
        dq.append(now)
        _global_hits.append(now)
        if len(_ip_hits) > 5000:  # bound memory
            for k in list(_ip_hits.keys())[:1000]:
                if not _ip_hits[k]:
                    _ip_hits.pop(k, None)
        return True


def _load_file(fs_path, ctype):
    """Return (etag, raw, gz) with an mtime-validated in-memory cache."""
    global _file_cache_bytes
    st = os.stat(fs_path)
    key = fs_path
    with _file_cache_lock:
        hit = _file_cache.get(key)
        if hit and hit[0] == st.st_mtime and hit[1] == st.st_size:
            return hit[2], hit[3], hit[4], st
    with open(fs_path, "rb") as fh:
        raw = fh.read()
    etag = '"' + hashlib.sha1(raw).hexdigest()[:20] + '"'
    gz = None
    if ctype.split(";")[0] in COMPRESSIBLE and len(raw) > 1024:
        gz = gzip.compress(raw, compresslevel=6)
        if len(gz) >= len(raw):
            gz = None
    keep_raw = raw if len(raw) <= 8 * 1024 * 1024 else None
    with _file_cache_lock:
        size = (len(keep_raw) if keep_raw else 0) + (len(gz) if gz else 0)
        if _file_cache_bytes + size < _FILE_CACHE_MAX_BYTES:
            _file_cache[key] = (st.st_mtime, st.st_size, etag, keep_raw, gz)
            _file_cache_bytes += size
    return etag, raw, gz, st


def _cache_control(url_path, query):
    lower = url_path.lower()
    if lower.endswith((".html", "/")) or lower == "":
        return "no-cache"
    versioned = "v=" in (query or "")
    if lower.startswith(("/maps/", "/sprites/", "/media/")) or versioned:
        return "public, max-age=2592000, immutable"
    return "public, max-age=3600"


# ----------------------------------------------------------------------------
# HTTP handler
# ----------------------------------------------------------------------------


class EdgeHandler(BaseHTTPRequestHandler):
    server_version = "OasisEdge/" + VERSION
    protocol_version = "HTTP/1.1"

    # quieter logs: one line per non-asset request
    def log_message(self, fmt, *args):
        path = getattr(self, "path", "")
        if path.startswith("/api/") or os.environ.get("OASIS_EDGE_VERBOSE") == "1":
            sys.stderr.write("[edge] %s %s\n" % (self.address_string(), fmt % args))

    # ---- helpers -----------------------------------------------------------
    def _client_ip(self):
        fwd = self.headers.get("X-Forwarded-For", "")
        if fwd:
            return fwd.split(",")[0].strip()
        return self.client_address[0]

    def _allowed_origin(self):
        origin = (self.headers.get("Origin") or "").rstrip("/")
        if not origin:
            return None
        host = self.headers.get("Host", "")
        if origin in DEFAULT_ORIGINS or origin in EXTRA_ORIGINS:
            return origin
        if host and origin.endswith("//" + host):
            return origin
        if origin.startswith(("http://localhost", "http://127.0.0.1")):
            return origin
        return False

    def _cors_headers(self):
        origin = self._allowed_origin()
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
            self.send_header("Access-Control-Max-Age", "600")

    def _send_json(self, code, obj, extra_headers=None):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self._cors_headers()
        for k, v in (extra_headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _accepts_gzip(self):
        return "gzip" in (self.headers.get("Accept-Encoding") or "").lower()

    # ---- verbs -------------------------------------------------------------
    def do_OPTIONS(self):
        self.send_response(HTTPStatus.NO_CONTENT)
        self._cors_headers()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        parts = urlsplit(self.path)
        path = unquote(parts.path)
        if path == "/api/oasis/health" or path == "/healthz":
            return self._send_json(200, {
                "ok": True,
                "server": "oasis-edge",
                "version": VERSION,
                "ai": bool(ARK_KEY),
                "aiProvider": "volcengine-ark" if ARK_KEY else None,
                "model": ARK_MODEL if ARK_KEY else None,
                "uptimeSec": int(time.time() - _stats["started"]),
            })
        if path == "/api/llm/v1/models":
            return self._send_json(200, {"object": "list", "data": [{"id": ARK_MODEL, "object": "model", "owned_by": "volcengine-ark"}]})
        if path.startswith("/api/"):
            return self._send_json(404, {"ok": False, "reason": "not_available_on_edge", "path": path})
        return self._serve_static(path, parts.query)

    def do_POST(self):
        path = urlsplit(self.path).path
        if path in ("/api/llm/v1/chat/completions", "/api/oasis/ai/chat"):
            return self._handle_llm()
        # Drain body for keep-alive hygiene
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if 0 < n <= MAX_BODY:
                self.rfile.read(n)
        except Exception:
            pass
        return self._send_json(404, {"ok": False, "reason": "not_available_on_edge", "path": path})

    # ---- LLM proxy ---------------------------------------------------------
    def _handle_llm(self):
        if self._allowed_origin() is False:
            return self._send_json(403, {"error": {"message": "origin_not_allowed"}})
        if not ARK_KEY:
            return self._send_json(503, {"error": {"message": "ai_not_configured"}})
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            n = 0
        if n <= 0 or n > MAX_BODY:
            return self._send_json(413, {"error": {"message": "body_too_large_or_empty"}})
        try:
            payload = json.loads(self.rfile.read(n).decode("utf-8"))
        except Exception:
            return self._send_json(400, {"error": {"message": "invalid_json"}})
        msgs = payload.get("messages")
        if not isinstance(msgs, list) or not msgs:
            return self._send_json(400, {"error": {"message": "messages_required"}})
        clean = []
        for m in msgs[-MAX_MESSAGES:]:
            if not isinstance(m, dict):
                continue
            role = m.get("role") if m.get("role") in ("system", "user", "assistant") else "user"
            content = m.get("content")
            if isinstance(content, list):
                content = "".join(p.get("text", "") for p in content if isinstance(p, dict))
            content = str(content or "")[:MAX_CONTENT_CHARS]
            if content:
                clean.append({"role": role, "content": content})
        if not clean:
            return self._send_json(400, {"error": {"message": "empty_messages"}})
        # Light-touch NPC guard rail prepended server-side (cannot be removed by the client)
        clean.insert(0, {"role": "system", "content": NPC_GUARD_PROMPT})
        ip = self._client_ip()
        if not _rate_check(ip):
            _stats["ai_limited"] += 1
            return self._send_json(429, {"error": {"message": "rate_limited"}}, {"Retry-After": "20"})

        try:
            max_tokens = int(payload.get("max_tokens") or 512)
        except (TypeError, ValueError):
            max_tokens = 512
        try:
            temperature = float(payload.get("temperature", 0.7))
        except (TypeError, ValueError):
            temperature = 0.7
        upstream_body = {
            "model": ARK_MODEL,
            "messages": clean,
            "max_tokens": max(16, min(MAX_TOKENS_CAP, max_tokens)),
            "temperature": max(0.0, min(1.3, temperature)),
            "thinking": {"type": "disabled"},  # ~4s instead of ~15s for NPC chat
        }
        req = urllib.request.Request(
            ARK_BASE + "/chat/completions",
            data=json.dumps(upstream_body).encode("utf-8"),
            headers={"Content-Type": "application/json", "Authorization": "Bearer " + ARK_KEY},
            method="POST",
        )
        t0 = time.time()
        try:
            with urllib.request.urlopen(req, timeout=UPSTREAM_TIMEOUT) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            _stats["ai_ok"] += 1
            data.setdefault("model", ARK_MODEL)
            data["oasis_edge"] = {"latencyMs": int((time.time() - t0) * 1000), "provider": "volcengine-ark"}
            return self._send_json(200, data)
        except urllib.error.HTTPError as e:
            _stats["ai_err"] += 1
            detail = ""
            try:
                detail = json.loads(e.read().decode("utf-8")).get("error", {}).get("code", "")
            except Exception:
                pass
            code = 502 if e.code >= 500 else (429 if e.code == 429 else 502)
            return self._send_json(code, {"error": {"message": "upstream_http_%d" % e.code, "code": detail}})
        except Exception as e:  # timeout / network
            _stats["ai_err"] += 1
            return self._send_json(504, {"error": {"message": "upstream_unreachable", "type": type(e).__name__}})

    # ---- static ------------------------------------------------------------
    def _serve_static(self, path, query):
        if path == "/" or path == "":
            path = "/index.html"
        norm = os.path.normpath(path).replace("\\", "/")
        if not norm.startswith("/"):
            norm = "/" + norm
        base = os.path.basename(norm)
        if (
            ".." in norm
            or base.startswith(".")
            or norm in DENY_NAMES
            or norm.startswith(DENY_PREFIXES)
            or norm.lower().endswith(DENY_SUFFIXES)
        ):
            return self._spa_fallback()
        fs_path = os.path.join(ROOT, norm.lstrip("/"))
        if os.path.isdir(fs_path):
            fs_path = os.path.join(fs_path, "index.html")
        if not os.path.isfile(fs_path):
            if "." in base:
                return self._send_json(404, {"ok": False, "reason": "not_found"}) if norm.startswith("/api/") else self._plain_404()
            return self._spa_fallback()
        ctype = mimetypes.guess_type(fs_path)[0] or "application/octet-stream"
        if ctype.startswith("text/") or ctype in ("application/javascript", "application/json"):
            ctype += "; charset=utf-8"
        try:
            etag, raw, gz, st = _load_file(fs_path, ctype)
        except OSError:
            return self._plain_404()

        if self.headers.get("If-None-Match") == etag:
            self.send_response(HTTPStatus.NOT_MODIFIED)
            self.send_header("ETag", etag)
            self.send_header("Cache-Control", _cache_control(norm, query))
            self.end_headers()
            return

        range_hdr = self.headers.get("Range")
        if range_hdr and range_hdr.startswith("bytes=") and not gz:
            return self._serve_range(raw, ctype, etag, norm, query, range_hdr)

        use_gz = bool(gz) and self._accepts_gzip()
        body = gz if use_gz else raw
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("ETag", etag)
        self.send_header("Last-Modified", formatdate(st.st_mtime, usegmt=True))
        self.send_header("Cache-Control", _cache_control(norm, query))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("X-Content-Type-Options", "nosniff")
        if gz:
            self.send_header("Vary", "Accept-Encoding")
        if use_gz:
            self.send_header("Content-Encoding", "gzip")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _serve_range(self, raw, ctype, etag, norm, query, range_hdr):
        size = len(raw)
        try:
            spec = range_hdr.split("=", 1)[1].split(",")[0].strip()
            start_s, end_s = spec.split("-", 1)
            if start_s == "":
                length = int(end_s)
                start, end = max(0, size - length), size - 1
            else:
                start = int(start_s)
                end = int(end_s) if end_s else size - 1
            end = min(end, size - 1)
            if start > end or start >= size:
                raise ValueError
        except Exception:
            self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
            self.send_header("Content-Range", "bytes */%d" % size)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        chunk = raw[start:end + 1]
        self.send_response(HTTPStatus.PARTIAL_CONTENT)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Range", "bytes %d-%d/%d" % (start, end, size))
        self.send_header("Content-Length", str(len(chunk)))
        self.send_header("ETag", etag)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", _cache_control(norm, query))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(chunk)

    def _spa_fallback(self):
        fb = os.path.join(ROOT, "200.html")
        if not os.path.isfile(fb):
            fb = os.path.join(ROOT, "index.html")
        try:
            etag, raw, gz, st = _load_file(fb, "text/html; charset=utf-8")
        except OSError:
            return self._plain_404()
        use_gz = bool(gz) and self._accepts_gzip()
        body = gz if use_gz else raw
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        if use_gz:
            self.send_header("Content-Encoding", "gzip")
            self.send_header("Vary", "Accept-Encoding")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _plain_404(self):
        body = b"Not Found"
        self.send_response(HTTPStatus.NOT_FOUND)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)


def make_server(host="0.0.0.0", port=8080):
    httpd = ThreadingHTTPServer((host, port), EdgeHandler)
    httpd.daemon_threads = True
    return httpd


def main(argv=None):
    ap = argparse.ArgumentParser(description="Oasis Edge Server")
    ap.add_argument("--host", default=os.environ.get("HOST", "0.0.0.0"))
    ap.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8080")))
    args = ap.parse_args(argv)
    httpd = make_server(args.host, args.port)
    sys.stderr.write("[edge] Oasis Edge v%s serving %s on %s:%d | AI=%s (%s)\n" % (
        VERSION, ROOT, args.host, args.port, "on" if ARK_KEY else "off", ARK_MODEL if ARK_KEY else "-"))
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
