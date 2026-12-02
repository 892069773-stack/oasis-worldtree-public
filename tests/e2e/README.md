# Opaque-Box 4-Tier E2E Test Suite (`tests/e2e/`)

Requirement-driven, opaque-box end-to-end test suite for **「绿洲工区 · 世界树（`diorama-oasis-worldtree`）」** covering all 17 feature areas (`F1–F17`) across 4 structured tiers:

| Tier | File | Scope | Min Target |
|---|---|---|---:|
| Tier 1 | `test_tier1_features.py` | Feature coverage (`>=5` cases × 17 areas) | `>= 85` |
| Tier 2 | `test_tier2_boundaries.py` | Boundaries, corner cases, XSS/PII & HR redlines (`>=5` × 17) | `>= 85` |
| Tier 3 | `test_tier3_pairwise.py` | Cross-feature pairwise combinations | `>= 17` |
| Tier 4 | `test_tier4_workloads.py` | Real-world end-to-end workloads (`W1–W8`) | `>= 8` |

## Prerequisites
- Python environment: `pytest` (Python `3.14.6` with `pytest`, `requests`, `websockets`)
- Headless browser: `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`

## Running Against Isolated Test Server (`127.0.0.1:18804`)
By default, `conftest.py` spawns an isolated `oasis_sync_server.py` on `127.0.0.1:18804` backed by a fresh temporary SQLite WAL database (`OASIS_DB_PATH` in `tmp_path_factory`) with LLM keys cleared for deterministic structured-fallback verification. It never touches `:8800` or `data/oasis_live.db`.

```bash
# Collect all tests and verify counts
pytest tests/e2e --collect-only -q

# Run the entire 4-tier E2E suite
pytest tests/e2e -v --tb=short

# Run tier by tier
pytest tests/e2e/test_tier1_features.py -v --tb=short
pytest tests/e2e/test_tier2_boundaries.py -v --tb=short
pytest tests/e2e/test_tier3_pairwise.py -v --tb=short
pytest tests/e2e/test_tier4_workloads.py -v --tb=short
```

## Running Against an Existing / Staging Server
Set `OASIS_TEST_URL` (or `BASE_URL`) to target an already running server without spawning `:18804`:

```bash
OASIS_TEST_URL=http://127.0.0.1:8800 pytest tests/e2e -v --tb=short
```

## Requirement-Driven Pass/Fail Semantics
Tests assert the authoritative specifications (`ORIGINAL_REQUEST.md` and `PROJECT.md`), **not** legacy bugs. Before M1–M4 milestones finish, unimplemented/pending items (such as SSE `/api/oasis/events`, `429` rate limiting, `Idempotency-Key`, `roster_sync`, `director` `all_bu` live overview, `bp_whispers` UI reply + confirmation, `DPR >= 2.0` backing store, `pitch.html` zero `backdrop-filter`, NPC `同心信物` lock removal, and residual `杜建金` cleanup) are expected to fail with requirement-specific assertions while existing baseline behaviors pass.
