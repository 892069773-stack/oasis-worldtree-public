"""Opaque-box HTTP + SSE client helpers for Oasis Worldtree E2E tests."""

from __future__ import annotations

from dataclasses import dataclass
import json
import queue
import threading
import time
from typing import Any, Dict, List, Optional
import uuid

import requests


def uid(prefix: str = "e2e") -> str:
    """Return a collision-free identifier for peers, works, and posts."""
    return f"{prefix}_{uuid.uuid4().hex[:10]}"


@dataclass
class SSEEvent:
    id: str
    event: str
    data_raw: str
    data: Any
    received_at: float


class SSEStream:
    """Background streaming reader for `GET /api/oasis/events` with strict timeouts."""

    def __init__(
        self,
        base_url: str,
        peer_id: str,
        zone: str = "studio",
        last_event_id: Optional[str | int] = None,
        use_header_last_id: bool = False,
        connect_timeout: float = 3.0,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.peer_id = peer_id
        self.zone = zone
        self.last_event_id = last_event_id
        self.use_header_last_id = use_header_last_id
        self.connect_timeout = connect_timeout
        self.status_code: Optional[int] = None
        self.headers: Dict[str, str] = {}
        self.error: Optional[BaseException] = None
        self._resp: Optional[requests.Response] = None
        self._queue: queue.Queue[SSEEvent] = queue.Queue()
        self._stop = threading.Event()
        self._ready = threading.Event()
        self._thread: Optional[threading.Thread] = None

    def __enter__(self) -> "SSEStream":
        self.start()
        return self

    def __exit__(self, exc_type, exc, tb) -> None:
        self.close()

    def start(self) -> None:
        params: Dict[str, Any] = {"peerId": self.peer_id, "zone": self.zone}
        headers: Dict[str, str] = {"Accept": "text/event-stream"}
        if self.last_event_id is not None:
            if self.use_header_last_id:
                headers["Last-Event-ID"] = str(self.last_event_id)
            else:
                params["lastEventId"] = str(self.last_event_id)

        def _reader() -> None:
            try:
                resp = requests.get(
                    f"{self.base_url}/api/oasis/events",
                    params=params,
                    headers=headers,
                    stream=True,
                    timeout=(self.connect_timeout, 15.0),
                )
                self._resp = resp
                self.status_code = resp.status_code
                self.headers = dict(resp.headers)
                if resp.status_code != 200:
                    self._ready.set()
                    return
                ev_id = ""
                ev_type = "message"
                data_lines: List[str] = []
                for raw_line in resp.iter_lines(chunk_size=1, decode_unicode=True):
                    if not self._ready.is_set():
                        self._ready.set()
                    if self._stop.is_set():
                        break
                    if raw_line is None:
                        continue
                    line = raw_line.rstrip("\r\n")
                    if line == "":
                        if data_lines or ev_id or ev_type != "message":
                            raw_data = "\n".join(data_lines)
                            try:
                                parsed = json.loads(raw_data) if raw_data else None
                            except Exception:
                                parsed = raw_data
                            self._queue.put(
                                SSEEvent(
                                    id=ev_id,
                                    event=ev_type,
                                    data_raw=raw_data,
                                    data=parsed,
                                    received_at=time.monotonic(),
                                )
                            )
                        ev_id = ""
                        ev_type = "message"
                        data_lines = []
                        continue
                    if line.startswith(":"):
                        # Comment / keepalive frame
                        continue
                    if line.startswith("id:"):
                        ev_id = line[3:].strip()
                    elif line.startswith("event:"):
                        ev_type = line[6:].strip()
                    elif line.startswith("data:"):
                        data_lines.append(line[5:].lstrip())
                self._ready.set()
            except BaseException as exc:
                self.error = exc
                self._ready.set()

        self._thread = threading.Thread(target=_reader, daemon=True)
        self._thread.start()
        self._ready.wait(timeout=self.connect_timeout + 1.0)

    def wait_for_event(
        self,
        predicate=None,
        timeout: float = 2.0,
    ) -> Optional[SSEEvent]:
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            remaining = max(0.01, deadline - time.monotonic())
            try:
                ev = self._queue.get(timeout=min(0.1, remaining))
            except queue.Empty:
                if self.status_code is not None and self.status_code != 200:
                    return None
                continue
            if predicate is None or predicate(ev):
                return ev
        return None

    def drain_events(self) -> List[SSEEvent]:
        out: List[SSEEvent] = []
        while True:
            try:
                out.append(self._queue.get_nowait())
            except queue.Empty:
                break
        return out

    def close(self) -> None:
        self._stop.set()
        if self._resp is not None:
            try:
                self._resp.close()
            except Exception:
                pass
        if self._thread is not None and self._thread.is_alive():
            self._thread.join(timeout=1.5)


class OasisApiClient:
    """Typed opaque-box HTTP + SSE client against Oasis Worldtree API."""

    def __init__(self, base_url: str, timeout: float = 8.0) -> None:
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.session = requests.Session()

    def close(self) -> None:
        self.session.close()

    def url(self, path: str) -> str:
        if not path.startswith("/"):
            path = "/" + path
        return f"{self.base_url}{path}"

    def get(
        self,
        path: str,
        params: Optional[Dict[str, Any]] = None,
        headers: Optional[Dict[str, str]] = None,
        timeout: Optional[float] = None,
    ) -> requests.Response:
        return self.session.get(
            self.url(path),
            params=params,
            headers=headers,
            timeout=timeout or self.timeout,
        )

    def post(
        self,
        path: str,
        json_body: Any = None,
        data: Any = None,
        idempotency_key: Optional[str] = None,
        headers: Optional[Dict[str, str]] = None,
        timeout: Optional[float] = None,
    ) -> requests.Response:
        hdrs = dict(headers or {})
        if idempotency_key:
            hdrs["Idempotency-Key"] = idempotency_key
        return self.session.post(
            self.url(path),
            json=json_body,
            data=data,
            headers=hdrs,
            timeout=timeout or self.timeout,
        )

    def sse(
        self,
        peer_id: str,
        zone: str = "studio",
        last_event_id: Optional[str | int] = None,
        use_header_last_id: bool = False,
        connect_timeout: float = 3.0,
    ) -> SSEStream:
        return SSEStream(
            base_url=self.base_url,
            peer_id=peer_id,
            zone=zone,
            last_event_id=last_event_id,
            use_header_last_id=use_header_last_id,
            connect_timeout=connect_timeout,
        )

    # Convenience typed wrappers
    def health(self) -> requests.Response:
        return self.get("/api/oasis/health")

    def snapshot(self, peer_id: str = "", map_id: str = "studio", office_zone: str = "zone_1") -> requests.Response:
        return self.get(
            "/api/oasis/snapshot",
            params={"peerId": peer_id, "mapId": map_id, "officeZone": office_zone},
        )

    def heartbeat(
        self,
        peer_id: str,
        anon_name: Optional[str] = None,
        dept_id: str = "dept_agent",
        role: str = "ProdBuilder",
        species: str = "otter",
        map_id: str = "studio",
        office_zone: str = "zone_1",
        x: float = 0.5,
        y: float = 0.5,
        **extra: Any,
    ) -> requests.Response:
        payload: Dict[str, Any] = {
            "peerId": peer_id,
            "deptId": dept_id,
            "role": role,
            "species": species,
            "mapId": map_id,
            "officeZone": office_zone,
            "x": x,
            "y": y,
        }
        if anon_name is not None:
            payload["anonName"] = anon_name
        payload.update(extra)
        return self.post("/api/oasis/heartbeat", json_body=payload)

    def walk_tick(
        self,
        peer_id: str,
        map_id: str = "studio",
        office_zone: str = "zone_1",
        x: float = 0.5,
        y: float = 0.5,
        vx: float = 0.01,
        vy: float = 0.0,
        facing: str = "right",
        walking: bool = True,
        **extra: Any,
    ) -> requests.Response:
        payload = {
            "peerId": peer_id,
            "mapId": map_id,
            "officeZone": office_zone,
            "x": x,
            "y": y,
            "vx": vx,
            "vy": vy,
            "facing": facing,
            "walking": walking,
        }
        payload.update(extra)
        return self.post("/api/oasis/walk_tick", json_body=payload)

    def departments(self) -> requests.Response:
        return self.get("/api/oasis/departments")

    def agent_rating_spec(self) -> requests.Response:
        return self.get("/api/oasis/agent_rating_spec")

    def share_work(self, payload: Dict[str, Any], idempotency_key: Optional[str] = None) -> requests.Response:
        return self.post("/api/oasis/share_work", json_body=payload, idempotency_key=idempotency_key)

    def download_work(self, work_id: str) -> requests.Response:
        return self.post("/api/oasis/download_work", json_body={"workId": work_id})

    def agent_rating_sync(self, payload: Dict[str, Any]) -> requests.Response:
        return self.post("/api/oasis/agent_rating_sync", json_body=payload)

    def tree_wall(self, dept_id: str = "all", scope: str = "all", viewer_peer_id: str = "") -> requests.Response:
        return self.get(
            "/api/oasis/tree_wall",
            params={"deptId": dept_id, "scope": scope, "viewerPeerId": viewer_peer_id},
        )

    def tree_post(
        self,
        peer_id: str,
        dept_id: str,
        text: str,
        mention_target: str = "",
        category: str = "研发效能",
        idempotency_key: Optional[str] = None,
    ) -> requests.Response:
        body: Dict[str, Any] = {
            "peerId": peer_id,
            "deptId": dept_id,
            "category": category,
            "text": text,
        }
        if mention_target:
            body["mentionTarget"] = mention_target
        return self.post("/api/oasis/tree_post", json_body=body, idempotency_key=idempotency_key)

    def bp_whisper(self, peer_id: str, dept_id: str, text: str, tag: str = "成长支持") -> requests.Response:
        return self.post(
            "/api/oasis/bp_whisper",
            json_body={"peerId": peer_id, "deptId": dept_id, "tag": tag, "text": text},
        )

    def bp_echo_box(self, peer_id: str) -> requests.Response:
        return self.get("/api/oasis/bp_echo_box", params={"peerId": peer_id})

    def admin_overview(self, role: str = "director", dept_id: str = "all_bu", topic: str = "risk_voice") -> requests.Response:
        return self.get(
            "/api/oasis/admin/overview",
            params={"role": role, "deptId": dept_id, "topic": topic},
        )
