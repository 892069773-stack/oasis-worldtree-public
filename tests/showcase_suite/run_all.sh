#!/usr/bin/env bash
set -euo pipefail

SUITE_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "============================================================"
echo " Oasis Studio Global Product Division Intranet Version (v32.1-mvp) 5-Layer Test Suite"
echo "============================================================"

echo ""
echo "[Layer 1/5] Backend Unit & API Contract Tests (unittest)..."
python3 "${SUITE_DIR}/test_01_backend_unit.py"

echo ""
echo "[Layer 2/5] Frontend Logic & Cloud Bridge Unit Tests (node --test)..."
node --test "${SUITE_DIR}/test_02_frontend_unit.mjs"

echo ""
echo "[Layer 3/5] Real Browser E2E & Visual Smoke Tests (Headless Chrome CDP)..."
node --test "${SUITE_DIR}/test_03_browser_e2e.mjs"

echo ""
echo "[Layer 4/5] Security Redline, Zero-PII & Live Intranet Audit..."
python3 "${SUITE_DIR}/test_04_security_and_cloud_sync_audit.py"

echo ""
echo "[Layer 5/5] Concurrency & Latency Stress Benchmark (50 users / 250 reqs)..."
python3 "${SUITE_DIR}/test_05_load_stress.py"

echo ""
echo "============================================================"
echo " ALL 5 LAYERS PASSED (100% GREEN)"
echo "============================================================"
