# -*- coding: utf-8 -*-
"""
Layer 5: Concurrency & Latency Stress Benchmark (k6 / Locust style)
Simulates 50 concurrent Global Product Division colleagues sending 250 mixed intranet requests to http://127.0.0.1:8800.
"""
import concurrent.futures
import json
import statistics
import time
import urllib.request

BASE = "http://127.0.0.1:8800"
CONCURRENCY = 50
TOTAL_REQUESTS = 250

ENDPOINTS = [
    "/api/oasis/health",
    "/api/oasis/departments",
    "/api/oasis/tree_wall?deptId=all&scope=all",
    "/api/oasis/admin/overview?role=director&scopeType=org&deptId=all_bu",
    "/api/oasis/admin/overview?role=director&scopeType=manager&deptId=mgr_01",
    "/api/oasis/admin/overview?role=director&scopeType=manager&deptId=mgr_10",
    "/api/oasis/admin/trends?granularity=month&role=director&deptId=mgr_01",
]


def hit(idx):
    ep = ENDPOINTS[idx % len(ENDPOINTS)]
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(BASE + ep, timeout=10) as r:
            body = r.read()
            ms = (time.perf_counter() - t0) * 1000.0
            return (r.status, ms, len(body), ep, None)
    except Exception as e:
        ms = (time.perf_counter() - t0) * 1000.0
        return (0, ms, 0, ep, str(e))


def main():
    t_start = time.perf_counter()
    with concurrent.futures.ThreadPoolExecutor(max_workers=CONCURRENCY) as pool:
        results = list(pool.map(hit, range(TOTAL_REQUESTS)))
    elapsed = time.perf_counter() - t_start

    ok_lat = sorted(r[1] for r in results if r[0] == 200)
    errors = [r for r in results if r[0] != 200]
    p50 = ok_lat[int(len(ok_lat) * 0.50)] if ok_lat else 0
    p95 = ok_lat[int(len(ok_lat) * 0.95)] if ok_lat else 0
    p99 = ok_lat[int(len(ok_lat) * 0.99)] if ok_lat else 0

    report = {
        "concurrency": CONCURRENCY,
        "totalRequests": TOTAL_REQUESTS,
        "succeeded200": len(ok_lat),
        "failed": len(errors),
        "errorRatePct": round(100.0 * len(errors) / TOTAL_REQUESTS, 2),
        "elapsedSec": round(elapsed, 2),
        "throughputReqPerSec": round(TOTAL_REQUESTS / max(0.01, elapsed), 1),
        "latencyMs": {
            "min": round(min(ok_lat), 1) if ok_lat else 0,
            "p50": round(p50, 1),
            "p95": round(p95, 1),
            "p99": round(p99, 1),
            "max": round(max(ok_lat), 1) if ok_lat else 0,
        },
        "slaPass": (len(errors) == 0 and p95 < 500.0),
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))
    assert report["slaPass"], f"Load test failed SLA: {errors[:3]}"


if __name__ == "__main__":
    main()
