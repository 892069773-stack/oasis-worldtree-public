/**
 * Layer 3: Headless Chrome Browser E2E & Visual Regression Smoke Tests (CDP)
 * Target: Oasis Studio Global Product Division Intranet Version (http://127.0.0.1:8800)
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = 'http://127.0.0.1:8800';
const PORT = 9271;
const PROF = '/tmp/oasis_e2e_suite_prof';

const sleep = ms => new Promise(r => setTimeout(r, ms));

let proc, ws, seq = 0;
const pending = new Map();
const exceptions = [];
const http4xx5xx = [];

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evalJs(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) {
    throw new Error('Browser JS Error: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  }
  return r.result?.value;
}

test.before(async () => {
  try { fs.rmSync(PROF, { recursive: true, force: true }); } catch {}
  proc = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROF}`, '--window-size=1440,900', 'about:blank',
  ], { stdio: 'ignore' });
  let wsUrl = null;
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const pg = list.find(x => x.type === 'page' && x.webSocketDebuggerUrl);
      if (pg) { wsUrl = pg.webSocketDebuggerUrl; break; }
    } catch {}
    await sleep(200);
  }
  assert.ok(wsUrl, 'Failed to connect to headless Chrome CDP');
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const f = pending.get(m.id);
      pending.delete(m.id);
      m.error ? f.reject(new Error(m.error.message)) : f.resolve(m.result);
    } else if (m.method === 'Runtime.exceptionThrown') {
      exceptions.push(m.params?.exceptionDetails?.exception?.description || m.params?.exceptionDetails?.text);
    } else if (m.method === 'Network.responseReceived' && m.params?.response?.status >= 400) {
      const u = m.params.response.url;
      if (!u.endsWith('/favicon.ico') && !u.includes('map_pizza_kitchen') && !u.includes('map_gacha')) {
        http4xx5xx.push(`${m.params.response.status} ${u}`);
      }
    }
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
});

test.after(() => {
  try { ws?.close(); } catch {}
  try { proc?.kill('SIGKILL'); } catch {}
});

test('E2E-01: Employee App boots with 11 real O-3 depts in ZH / EN / JA & zero console exceptions', async () => {
  exceptions.length = 0;
  http4xx5xx.length = 0;
  await send('Page.navigate', { url: `${BASE}/` });
  await sleep(2600);

  const res = await evalJs(`(() => {
    const sel = document.getElementById('sel-onboard-dept');
    const zh = sel ? [...sel.options].map(o => o.textContent.trim()) : [];
    window.OasisI18n.setLang('en');
    const en = sel ? [...sel.options].map(o => o.textContent.trim()) : [];
    window.OasisI18n.setLang('ja');
    const ja = sel ? [...sel.options].map(o => o.textContent.trim()) : [];
    window.OasisI18n.setLang('zh');
    return {
      mvpMode: window.OASIS_MVP_MODE,
      deptCount: zh.length,
      hasRealZh: zh.some(x => x.includes('国际化AI技术部')),
      hasRealEn: en.some(x => x.includes('Global AI Technology Dept')),
      hasRealJa: ja.some(x => x.includes('グローバルAI技術部')),
    };
  })()`);
  assert.equal(res.mvpMode, true);
  assert.equal(res.deptCount, 11);
  assert.equal(res.hasRealZh, true);
  assert.equal(res.hasRealEn, true);
  assert.equal(res.hasRealJa, true);
  assert.equal(exceptions.length, 0, `JS exceptions: ${exceptions.join('; ')}`);
});

test('E2E-02: 4 Country Wings (CN/US/SG/JP) & 5 Core MVP Maps render real canvas pixels in Japanese', async () => {
  exceptions.length = 0;
  await evalJs(`(() => {
    window.DioramaUI?.confirmRoleOnboarding?.('prod_builder');
    window.OasisVisualGuide?.close?.();
    window.OasisDailyCheckin?.closeModal?.();
    window.OasisI18n?.setLang?.('ja');
  })()`);
  await sleep(800);

  for (const wing of ['cn', 'us', 'sg', 'jp']) {
    const wRes = await evalJs(`(async () => {
      window.DioramaState.setCountryWing('${wing}');
      await new Promise(r => setTimeout(r, 450));
      const c = document.getElementById('diorama-canvas');
      const px = [...c.getContext('2d').getImageData(c.width/2|0, c.height/2|0, 1, 1).data];
      return { wing: window.DioramaState.getCountryWing().id, sum: px[0] + px[1] + px[2] };
    })()`);
    assert.equal(wRes.wing, wing);
    assert.ok(wRes.sum > 30, `Wing ${wing} canvas appeared black (sum=${wRes.sum})`);
  }

  for (const mapId of ['plaza', 'sanctuary', 'workshop', 'gallery', 'palace']) {
    const mRes = await evalJs(`(async () => {
      window.DioramaUI.quickTeleport('${mapId}');
      await new Promise(r => setTimeout(r, 450));
      const c = document.getElementById('diorama-canvas');
      const px = [...c.getContext('2d').getImageData(c.width/2|0, c.height/2|0, 1, 1).data];
      return { cur: window.DioramaState.state.currentMap, sum: px[0] + px[1] + px[2] };
    })()`);
    assert.equal(mRes.cur, mapId);
    assert.ok(mRes.sum > 30, `Map ${mapId} canvas appeared black (sum=${mRes.sum})`);
  }
  assert.equal(exceptions.length, 0, `JS exceptions: ${exceptions.join('; ')}`);
});

test('E2E-03: Admin Console login gate, 0 fake grayscale posts, Org/Manager toggle, <7 fog & 0 HTTP errors', async () => {
  exceptions.length = 0;
  http4xx5xx.length = 0;
  await send('Page.navigate', { url: `${BASE}/admin.html` });
  await sleep(1800);

  // Wrong password rejected
  const badRes = await evalJs(`(async () => {
    const inp = document.getElementById('adminPasswordInput');
    inp.value = 'wrong_123';
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('adminAuthSubmitBtn').click();
    await new Promise(r => setTimeout(r, 600));
    const ov = document.getElementById('adminAuthGateOverlay');
    return { stillLocked: !ov.classList.contains('hidden') };
  })()`);
  assert.equal(badRes.stillLocked, true);

  // Clear expected 401 from wrong-password test
  http4xx5xx.length = 0;

  // Correct Director login + clean grayscale + Manager Perspective (mgr_01 & fog mgr_10)
  const okRes = await evalJs(`(async () => {
    const inp = document.getElementById('adminPasswordInput');
    inp.value = 'oasis-director';
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('adminAuthSubmitBtn').click();
    await new Promise(r => setTimeout(r, 1500));
    const pendingCnt = document.getElementById('sideBadgePending')?.textContent?.trim();
    const mgrBtn = document.querySelector('[data-scope-type="manager"]');
    mgrBtn.click();
    await new Promise(r => setTimeout(r, 1000));
    const sel = document.getElementById('teamScopeSelect');
    const optCount = sel.options.length;
    // Switch to cross-O-3 mgr_01
    sel.value = 'mgr_01';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise(r => setTimeout(r, 900));
    const mgr1Text = document.body.innerText;
    // Switch to <7 fog mgr_10
    sel.value = 'mgr_10';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise(r => setTimeout(r, 900));
    const mgr10Text = document.body.innerText;
    return {
      unlocked: document.getElementById('adminAuthGateOverlay').classList.contains('hidden'),
      pendingCnt,
      optCount,
      mgr1HasCross: mgr1Text.includes('M-01'),
      mgr10HasFog: mgr10Text.includes('雾中') || mgr10Text.includes('霧中') || mgr10Text.includes('Fog'),
      hasOasisStudioEmailLeak: /@oasis-studio\.com/i.test(mgr1Text + mgr10Text),
    };
  })()`);

  assert.equal(okRes.unlocked, true);
  assert.equal(okRes.pendingCnt, '0');
  assert.equal(okRes.optCount, 16); // All BU + 15 managers
  assert.equal(okRes.mgr1HasCross, true);
  assert.equal(okRes.mgr10HasFog, true);
  assert.equal(okRes.hasOasisStudioEmailLeak, false);
  assert.equal(exceptions.length, 0, `Admin JS exceptions: ${exceptions.join('; ')}`);
  assert.equal(http4xx5xx.length, 0, `Admin HTTP 4xx/5xx: ${http4xx5xx.join(', ')}`);
});
