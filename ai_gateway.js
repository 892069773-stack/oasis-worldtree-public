/**
 * ai_gateway.js — v22.0 极简清朗 · 去职级徽章、Skill资产包与匿名品牌礼遇版 (`window.DioramaAI`)
 * -----------------------------------------------------------------------------------
 * Connects to Enterprise AI Gateway (`gpt-6.1-sol`) with strict zero-hang `Promise.race`
 * resilience and domain-accurate local fallback for:
 *   1. Wandering Merchant Lao Mo: Non-Sensitive Achievement Badges (`🌱 绿洲探索徽章` /
 *      `🌟 星枢巧匠徽章` / `🏅 殿堂共创宗师徽章`) & `Skill / Rules / Memory` Asset Package Appraisal
 *      (auto-archived to International `iAgent` Asset Pool)
 *   2. Knowledge Art Gallery (`gallery`): Strict 80%-Filter AI Curator & Top-20% Auction (`👑 已售`)
 *      with `.zip / .md / .json` Skill / Rules / Memory package support
 *   3. West Lighthouse (`lighthouse`): 3-Step Warm Root-Cause Attribution Funnel (`三步寻因卡`)
 *   4. East Workshop (`alchemy_anvil`): DIY Custom AI Pet Forge (`🔥 AI 宠物造物炼金炉`)
 *
 * Governance Contract:
 *   - Never exposes plaintext `sk-` tokens in DOM, logs, or exported snapshots.
 *   - Zero sensitive rank/job-level labels in user-facing copy (achievement badges only).
 *   - Displays explicit governance notice: Demo uses AI Gateway (`gpt-6.1-sol`); production binds
 *     strictly to Organization-Level Public AI Gateway accounts, never personal employee quotas.
 */
(function (global) {
  'use strict';

  const DEFAULT_BASE_URL = 'https://api.openai.com/v1';
  const DEFAULT_MODEL = 'gpt-6.2-sol';
  const FALLBACK_MODEL = 'DeepSeek-V4-Pro';
  const REQUEST_TIMEOUT_MS = 16000;
  const POP_CANDIDATE_MODELS = Object.freeze([
    'gpt-6.2-sol',
    'DeepSeek-V4.1-Flash',
    'DeepSeek-V4-Pro',
    'gpt-6.1-sol',
  ]);
  const POP_ATTEMPT_TIMEOUT_MS = 14000;
  const GATEWAY_RETRY_MODELS = Object.freeze(['gpt-6.1-sol', 'DeepSeek-V4.1-Flash']);
  const DOWNLOADED_SKILL_FP_KEY = 'oasis_downloaded_skill_fingerprints_v1';

  let cachedWorkingPopModel = '';
  let memorySkillFingerprints = [];

  function getCurrentUiLang() {
    if (global && global.OasisI18n && typeof global.OasisI18n.getLang === 'function') {
      return global.OasisI18n.getLang();
    }
    return 'zh';
  }

  function getUgcBlockReason() {
    const l = getCurrentUiLang();
    if (l === 'en') return 'Contains sensitive, negative, or inappropriate content — let’s keep Oasis warm & friendly!';
    if (l === 'ja') return '機密情報やネガティブ・不適切な表現が含まれています。温かく優しい投稿をお願いします～';
    return '包含敏感、负向宣泄或不当内容，绿洲提倡温暖友善分享哦～';
  }

  function getSkillDupReason() {
    const l = getCurrentUiLang();
    if (l === 'en') return 'This Skill closely duplicates an existing or downloaded Skill — duplicate re-uploads are blocked.';
    if (l === 'ja') return '既存のスキルまたはダウンロード済みスキルと内容が重複しているため、再投稿はできません。';
    return '检测到该 Skill 与已有作品或你下载过的 Skill 内容高度雷同/套壳，无法重复上传刷取星光哦！';
  }

  const envInit = (global && (global.__DIORAMA_LOCAL_ENV__ || global.OASIS_LOCAL_ENV) && typeof (global.__DIORAMA_LOCAL_ENV__ || global.OASIS_LOCAL_ENV) === 'object')
    ? (global.__DIORAMA_LOCAL_ENV__ || global.OASIS_LOCAL_ENV)
    : {};

  let explicitBaseUrl = false;
  let explicitModel = false;

  let runtimeConfig = {
    baseUrl: String(envInit.baseUrl || DEFAULT_BASE_URL).trim().replace(/\/+$/, ''),
    model: String(envInit.model || DEFAULT_MODEL).trim(),
    customOrgKey: String(envInit.apiKey || '').trim(),
    preferLive: true,
    lastSource: 'ready',
    lastLatencyMs: 0,
  };

  function getDynLocalEnv() {
    const e = global && (global.__DIORAMA_LOCAL_ENV__ || global.OASIS_LOCAL_ENV);
    return (e && typeof e === 'object') ? e : null;
  }

  function getActiveBaseUrl() {
    if (!explicitBaseUrl) {
      const dynEnv = getDynLocalEnv();
      if (dynEnv && typeof dynEnv.baseUrl === 'string' && dynEnv.baseUrl.trim()) {
        return dynEnv.baseUrl.trim().replace(/\/+$/, '');
      }
    }
    return runtimeConfig.baseUrl || DEFAULT_BASE_URL;
  }

  function getActiveModel() {
    if (!explicitModel) {
      const dynEnv = getDynLocalEnv();
      if (dynEnv && typeof dynEnv.model === 'string' && dynEnv.model.trim()) {
        return dynEnv.model.trim();
      }
    }
    return runtimeConfig.model || DEFAULT_MODEL;
  }

  function getActiveKey() {
    if (runtimeConfig.customOrgKey && runtimeConfig.customOrgKey.trim().length > 10) {
      return runtimeConfig.customOrgKey.trim();
    }
    const dynEnv = getDynLocalEnv();
    if (dynEnv && typeof dynEnv.apiKey === 'string' && dynEnv.apiKey.trim().length > 10) {
      return dynEnv.apiKey.trim();
    }
    try {
      if (global && global.localStorage) {
        const stored = global.localStorage.getItem('diorama_gateway_key');
        if (stored && stored.trim().length > 10) return stored.trim();
      }
    } catch (_) {}
    return '';
  }

  function hasPopModelSdk() {
    return Boolean(
      global &&
      global.OasisCloudSDK &&
      global.OasisCloudSDK.model &&
      typeof global.OasisCloudSDK.model.request === 'function'
    );
  }

  function getMaskedKey() {
    if (hasPopModelSdk()) return 'popsdk-server-bound';
    const k = getActiveKey();
    if (!k || k.length < 12) return 'org-gateway-unset';
    return 'org-gw••••' + k.slice(-4);
  }

  function getGovernanceNotice() {
    return {
      badgeZh: '🏢 组织级 AI 网关接入（Cloud AI Gateway）',
      detailZh: '当前接入组织级公共 AI Gateway 安全网关；严禁绑定个人账号或消耗员工个人额度。',
      maskedKey: getMaskedKey(),
      model: cachedWorkingPopModel || getActiveModel(),
      lastSource: runtimeConfig.lastSource,
      lastLatencyMs: runtimeConfig.lastLatencyMs,
    };
  }

  function configureGateway(opts) {
    if (!opts || typeof opts !== 'object') return getGovernanceNotice();
    if (typeof opts.baseUrl === 'string' && opts.baseUrl.trim()) {
      runtimeConfig.baseUrl = opts.baseUrl.trim().replace(/\/+$/, '');
      explicitBaseUrl = true;
    }
    if (typeof opts.model === 'string' && opts.model.trim()) {
      runtimeConfig.model = opts.model.trim();
      explicitModel = true;
    }
    const keyVal = typeof opts.customOrgKey === 'string'
      ? opts.customOrgKey
      : (typeof opts.apiKey === 'string' ? opts.apiKey : null);
    if (typeof keyVal === 'string') {
      runtimeConfig.customOrgKey = keyVal.trim();
    }
    if (typeof opts.preferLive === 'boolean') {
      runtimeConfig.preferLive = opts.preferLive;
    }
    return getGovernanceNotice();
  }

  function extractJsonBlock(rawText) {
    if (!rawText || typeof rawText !== 'string') return null;
    const trimmed = rawText.trim();
    try {
      return JSON.parse(trimmed);
    } catch (_) {}
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced && fenced[1]) {
      try {
        return JSON.parse(fenced[1].trim());
      } catch (_) {}
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
      } catch (_) {}
    }
    return null;
  }

  function extractAssistantContent(data) {
    if (!data || typeof data !== 'object') return '';
    if (data.choices && data.choices[0] && data.choices[0].message) {
      const msgContent = data.choices[0].message.content;
      if (typeof msgContent === 'string') return msgContent;
      if (Array.isArray(msgContent)) {
        return msgContent.map(part => (part && typeof part.text === 'string' ? part.text : '')).join('');
      }
    }
    if (typeof data.output_text === 'string') return data.output_text;
    return '';
  }

  async function callPopSdkSingleModel(modelId, systemPrompt, userPrompt, attemptTimeoutMs, maxTokens) {
    const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let timerId = null;
    const tStart = Date.now();

    const timeoutPromise = new Promise(resolve => {
      timerId = setTimeout(() => {
        if (ac) {
          try { ac.abort('timeout'); } catch (_) {}
        }
        resolve({ ok: false, reason: 'timeout' });
      }, attemptTimeoutMs);
      if (timerId && typeof timerId.unref === 'function') timerId.unref();
    });

    const reqPromise = (async () => {
      try {
        const payload = {
          model: modelId,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.2,
        };
        if (Number.isFinite(maxTokens) && maxTokens > 0) {
          payload.max_tokens = Math.floor(maxTokens);
        }
        const resp = await global.OasisCloudSDK.model.request(payload, {
          path: '/v1/chat/completions',
          signal: ac ? ac.signal : undefined,
        });
        if (!resp || !resp.ok) {
          const st = resp ? Number(resp.status) || 0 : 0;
          return {
            ok: false,
            reason: 'pop_http_' + st,
            fatalAuthOrNet: st === 0 || st === 401 || st === 403,
          };
        }
        const data = await resp.json();
        const content = extractAssistantContent(data);
        const parsed = extractJsonBlock(content);
        if (!parsed || typeof parsed !== 'object') {
          return { ok: false, reason: 'invalid_json', raw: content };
        }
        return {
          ok: true,
          data: parsed,
          modelUsed: (data && data.model) || modelId,
          latencyMs: Date.now() - tStart,
        };
      } catch (err) {
        const st = err && typeof err.status === 'number' ? err.status : -1;
        return {
          ok: false,
          reason: (err && err.code) ? String(err.code) : 'pop_request_error',
          fatalAuthOrNet: st === 0 || st === 401 || st === 403,
        };
      }
    })();

    const res = await Promise.race([reqPromise, timeoutPromise]);
    if (timerId) clearTimeout(timerId);
    return res;
  }

  function unwrapAssistantPlainText(rawText) {
    if (!rawText || typeof rawText !== 'string') return '';
    const trimmed = rawText.trim();
    if (!trimmed) return '';
    const maybeJson = extractJsonBlock(trimmed);
    if (maybeJson && typeof maybeJson === 'object') {
      const candidate = maybeJson.reply ?? maybeJson.text ?? maybeJson.message ?? maybeJson.content ?? '';
      if (typeof candidate === 'string' && candidate.trim()) {
        return candidate.trim();
      }
    }
    const unfenced = trimmed.replace(/^```[a-z]*\s*/i, '').replace(/\s*```$/i, '').trim();
    return unfenced;
  }

  async function callPopSdkSingleModelText(modelId, messages, attemptTimeoutMs, maxTokens) {
    const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let timerId = null;
    const tStart = Date.now();

    const timeoutPromise = new Promise(resolve => {
      timerId = setTimeout(() => {
        if (ac) {
          try { ac.abort('timeout'); } catch (_) {}
        }
        resolve({ ok: false, reason: 'timeout' });
      }, attemptTimeoutMs);
      if (timerId && typeof timerId.unref === 'function') timerId.unref();
    });

    const reqPromise = (async () => {
      try {
        const payload = {
          model: modelId,
          messages,
          temperature: 0.65,
        };
        if (Number.isFinite(maxTokens) && maxTokens > 0) {
          payload.max_tokens = Math.floor(maxTokens);
        }
        const resp = await global.OasisCloudSDK.model.request(payload, {
          path: '/v1/chat/completions',
          signal: ac ? ac.signal : undefined,
        });
        if (!resp || !resp.ok) {
          const st = resp ? Number(resp.status) || 0 : 0;
          return {
            ok: false,
            reason: 'pop_http_' + st,
            fatalAuthOrNet: st === 0 || st === 401 || st === 403,
          };
        }
        const data = await resp.json();
        const content = extractAssistantContent(data);
        const textOut = unwrapAssistantPlainText(content);
        if (!textOut) {
          return { ok: false, reason: 'empty_text' };
        }
        return {
          ok: true,
          text: textOut,
          modelUsed: (data && data.model) || modelId,
          latencyMs: Date.now() - tStart,
        };
      } catch (err) {
        const st = err && typeof err.status === 'number' ? err.status : -1;
        return {
          ok: false,
          reason: (err && err.code) ? String(err.code) : 'pop_request_error',
          fatalAuthOrNet: st === 0 || st === 401 || st === 403,
        };
      }
    })();

    const res = await Promise.race([reqPromise, timeoutPromise]);
    if (timerId) clearTimeout(timerId);
    return res;
  }

  async function callPopSdkChatText(messagesOrSystem, maybeUserPrompt, opts = {}) {
    if (!hasPopModelSdk() || !runtimeConfig.preferLive || global.__DIORAMA_SKIP_REMOTE_AI__ === true) {
      return { ok: false, reason: 'popsdk_unavailable' };
    }
    const messages = Array.isArray(messagesOrSystem)
      ? messagesOrSystem
      : [
          { role: 'system', content: String(messagesOrSystem || '') },
          { role: 'user', content: String(maybeUserPrompt || '') },
        ];
    const effectiveOpts = (Array.isArray(messagesOrSystem) && maybeUserPrompt && typeof maybeUserPrompt === 'object')
      ? maybeUserPrompt
      : (opts || {});
    const overallBudgetMs = Math.max(1000, Number(effectiveOpts.timeoutMs) || REQUEST_TIMEOUT_MS);
    const deadline = Date.now() + overallBudgetMs;
    const t0 = Date.now();

    const orderedModels = cachedWorkingPopModel
      ? [cachedWorkingPopModel].concat(POP_CANDIDATE_MODELS.filter(m => m !== cachedWorkingPopModel))
      : POP_CANDIDATE_MODELS.slice();

    let lastFailure = { ok: false, reason: 'popsdk_all_failed' };
    for (let i = 0; i < orderedModels.length; i++) {
      const remaining = deadline - Date.now();
      if (remaining < 320) break;
      const modelId = orderedModels[i];
      const attemptMs = Math.max(320, Math.min(POP_ATTEMPT_TIMEOUT_MS, remaining));
      const res = await callPopSdkSingleModelText(modelId, messages, attemptMs, effectiveOpts.maxTokens);
      if (res && res.ok && res.text) {
        cachedWorkingPopModel = modelId;
        runtimeConfig.lastSource = 'popsdk:' + (res.modelUsed || modelId);
        runtimeConfig.lastLatencyMs = Date.now() - t0;
        return res;
      }
      if (cachedWorkingPopModel === modelId) {
        cachedWorkingPopModel = '';
      }
      lastFailure = res || lastFailure;
      if (res && res.fatalAuthOrNet) break;
    }
    runtimeConfig.lastLatencyMs = Date.now() - t0;
    return lastFailure;
  }

  async function callGatewayChatText(messages, timeoutMs, extraOpts) {
    if (!runtimeConfig.preferLive || global.__DIORAMA_SKIP_REMOTE_AI__ === true) {
      return { ok: false, reason: 'skip_remote' };
    }
    const effectiveTimeoutMs = Math.max(1200, Number(timeoutMs) || REQUEST_TIMEOUT_MS);
    if (hasPopModelSdk()) {
      const popRes = await callPopSdkChatText(messages, {
        timeoutMs: effectiveTimeoutMs,
        maxTokens: extraOpts && extraOpts.maxTokens,
      });
      if (popRes && popRes.ok && popRes.text) {
        return {
          ok: true,
          text: popRes.text,
          source: 'popsdk:' + (popRes.modelUsed || 'gateway'),
          modelUsed: popRes.modelUsed,
          latencyMs: popRes.latencyMs,
        };
      }
      const fallbackKey = getActiveKey();
      if (!fallbackKey) {
        runtimeConfig.lastSource = 'oasis-domain-engine';
        return popRes || { ok: false, reason: 'popsdk_failed' };
      }
    }

    const key = getActiveKey();
    if (!key) return { ok: false, reason: 'missing_key' };

    const limitMs = effectiveTimeoutMs;
    const t0 = Date.now();
    const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let timerId = null;

    const timeoutPromise = new Promise(resolve => {
      timerId = setTimeout(() => {
        if (ac) {
          try { ac.abort('timeout'); } catch (_) {}
        }
        resolve({ ok: false, reason: 'timeout' });
      }, limitMs);
      if (timerId && typeof timerId.unref === 'function') timerId.unref();
    });

    const fetchPromise = (async () => {
      try {
        const url = getActiveBaseUrl() + '/chat/completions';
        const activeModel = getActiveModel();
        const candidateModels = [activeModel].concat(GATEWAY_RETRY_MODELS.filter(m => m !== activeModel)).slice(0, 2);
        let lastHttpReason = 'http_error';
        for (let mIdx = 0; mIdx < candidateModels.length; mIdx++) {
          const tryModel = candidateModels[mIdx];
          const reqBody = {
            model: tryModel,
            messages,
            temperature: 0.65,
          };
          if (extraOpts && Number.isFinite(extraOpts.maxTokens) && extraOpts.maxTokens > 0) {
            reqBody.max_tokens = Math.floor(extraOpts.maxTokens);
          }
          const resp = await fetch(url, {
            method: 'POST',
            signal: ac ? ac.signal : undefined,
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + key,
            },
            body: JSON.stringify(reqBody),
          });
          if (!resp.ok) {
            lastHttpReason = 'http_' + resp.status;
            if ((resp.status === 400 || resp.status === 404) && mIdx + 1 < candidateModels.length) {
              continue;
            }
            return { ok: false, reason: lastHttpReason };
          }
          const data = await resp.json();
          const content = extractAssistantContent(data);
          const textOut = unwrapAssistantPlainText(content);
          if (!textOut) return { ok: false, reason: 'empty_text' };
          return {
            ok: true,
            text: textOut,
            source: 'gateway:' + (data.model || tryModel),
            modelUsed: data.model || tryModel,
            latencyMs: Date.now() - t0,
          };
        }
        return { ok: false, reason: lastHttpReason };
      } catch (_) {
        return { ok: false, reason: 'network_or_cors' };
      }
    })();

    const res = await Promise.race([fetchPromise, timeoutPromise]);
    if (timerId) clearTimeout(timerId);
    if (res && res.ok) {
      runtimeConfig.lastSource = res.source || ('gateway:' + DEFAULT_MODEL);
      runtimeConfig.lastLatencyMs = res.latencyMs || (Date.now() - t0);
    }
    return res;
  }

  async function callPopSdkChatJson(systemPrompt, userPrompt, opts = {}) {
    if (!hasPopModelSdk() || !runtimeConfig.preferLive || global.__DIORAMA_SKIP_REMOTE_AI__ === true) {
      return { ok: false, reason: 'popsdk_unavailable' };
    }
    const overallBudgetMs = Math.max(1000, Number(opts.timeoutMs) || REQUEST_TIMEOUT_MS);
    const deadline = Date.now() + overallBudgetMs;
    const t0 = Date.now();

    const orderedModels = cachedWorkingPopModel
      ? [cachedWorkingPopModel].concat(POP_CANDIDATE_MODELS.filter(m => m !== cachedWorkingPopModel))
      : POP_CANDIDATE_MODELS.slice();

    let lastFailure = { ok: false, reason: 'popsdk_all_failed' };
    for (let i = 0; i < orderedModels.length; i++) {
      const remaining = deadline - Date.now();
      if (remaining < 320) break;
      const modelId = orderedModels[i];
      const attemptMs = Math.max(320, Math.min(POP_ATTEMPT_TIMEOUT_MS, remaining));
      const res = await callPopSdkSingleModel(modelId, systemPrompt, userPrompt, attemptMs, opts.maxTokens);
      if (res && res.ok) {
        cachedWorkingPopModel = modelId;
        runtimeConfig.lastSource = 'popsdk:' + (res.modelUsed || modelId);
        runtimeConfig.lastLatencyMs = Date.now() - t0;
        return res;
      }
      if (cachedWorkingPopModel === modelId) {
        cachedWorkingPopModel = '';
      }
      lastFailure = res || lastFailure;
      if (res && res.fatalAuthOrNet) break;
    }
    runtimeConfig.lastLatencyMs = Date.now() - t0;
    return lastFailure;
  }

  async function callGatewayJson(systemPrompt, userPrompt, timeoutMs, extraOpts) {
    if (!runtimeConfig.preferLive || global.__DIORAMA_SKIP_REMOTE_AI__ === true) {
      return { ok: false, reason: 'skip_remote' };
    }

    const effectiveTimeoutMs = Math.max(1200, Number(timeoutMs) || REQUEST_TIMEOUT_MS);

    // 1. Keyless server-bound AI Gateway via OasisCloudSDK.model.request BEFORE checking getActiveKey()
    if (hasPopModelSdk()) {
      const popRes = await callPopSdkChatJson(systemPrompt, userPrompt, {
        timeoutMs: effectiveTimeoutMs,
        maxTokens: extraOpts && extraOpts.maxTokens,
      });
      if (popRes && popRes.ok) {
        return popRes;
      }
      const fallbackKey = getActiveKey();
      if (!fallbackKey) {
        runtimeConfig.lastSource = 'oasis-domain-engine';
        return popRes || { ok: false, reason: 'popsdk_failed' };
      }
    }

    const key = getActiveKey();
    if (!key) return { ok: false, reason: 'missing_key' };

    const limitMs = effectiveTimeoutMs;
    const t0 = Date.now();
    const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let timerId = null;

    const timeoutPromise = new Promise(resolve => {
      timerId = setTimeout(() => {
        if (ac) {
          try { ac.abort('timeout'); } catch (_) {}
        }
        resolve({ ok: false, reason: 'timeout' });
      }, limitMs);
      if (timerId && typeof timerId.unref === 'function') timerId.unref();
    });

    const fetchPromise = (async () => {
      try {
        const url = getActiveBaseUrl() + '/chat/completions';
        const activeModel = getActiveModel();
        const candidateModels = [activeModel].concat(GATEWAY_RETRY_MODELS.filter(m => m !== activeModel)).slice(0, 2);
        let lastHttpReason = 'http_error';
        for (let mIdx = 0; mIdx < candidateModels.length; mIdx++) {
          const tryModel = candidateModels[mIdx];
          const reqBody = {
            model: tryModel,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
          };
          if (extraOpts && Number.isFinite(extraOpts.maxTokens) && extraOpts.maxTokens > 0) {
            reqBody.max_tokens = Math.floor(extraOpts.maxTokens);
          }
          const resp = await fetch(url, {
            method: 'POST',
            signal: ac ? ac.signal : undefined,
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + key,
            },
            body: JSON.stringify(reqBody),
          });
          if (!resp.ok) {
            lastHttpReason = 'http_' + resp.status;
            if ((resp.status === 400 || resp.status === 404) && mIdx + 1 < candidateModels.length) {
              continue;
            }
            return { ok: false, reason: lastHttpReason };
          }
          const data = await resp.json();
          const content = extractAssistantContent(data);
          const parsed = extractJsonBlock(content);
          if (!parsed || typeof parsed !== 'object') {
            return { ok: false, reason: 'invalid_json', raw: content };
          }
          return {
            ok: true,
            data: parsed,
            modelUsed: data.model || tryModel,
            latencyMs: Date.now() - t0,
          };
        }
        return { ok: false, reason: lastHttpReason };
      } catch (_) {
        return { ok: false, reason: 'network_or_cors' };
      }
    })();

    const res = await Promise.race([fetchPromise, timeoutPromise]);
    if (timerId) clearTimeout(timerId);
    if (res && res.ok) {
      runtimeConfig.lastSource = 'gateway:' + (res.modelUsed || DEFAULT_MODEL);
      runtimeConfig.lastLatencyMs = res.latencyMs || (Date.now() - t0);
    } else {
      runtimeConfig.lastSource = 'oasis-domain-engine';
      runtimeConfig.lastLatencyMs = Date.now() - t0;
    }
    return res;
  }

  // =========================================================================
  // Real-Time UGC Content Moderation (Layer 1 Instant Regex + Layer 2 OasisCloudSDK)
  // =========================================================================
  const UGC_SECRET_RE = /(\bsk-[A-Za-z0-9_-]{14,}|Bearer\s+|AKIA|ghp_[A-Za-z0-9]{20,})/;
  const UGC_SALARY_RE = /(工资条|调薪名单|薪资明细|年终奖系数|底薪|月薪|薪酬明细|薪资表|个人绩效等级|payroll|payslip|salary\s*sheet|給与明細|年収明細)/i;
  const UGC_PORN_GAMBLE_DRUG_RE = /(色情|裸聊|约炮|黄片|嫖娼|赌博|网赌|百家乐|冰毒|大麻(?![辣婆花球圆薯糍团糖饼油酱虾鸡鱼锅豆腐])|海洛因|吸毒|毒品|\b(porn|xxx|nsfw|cocaine|heroin|meth)\b|違法薬物|オンラインカジノ)/i;
  const UGC_PROFANITY_RE = /(傻逼|煞笔|(?<![妈姑姨舅大干奶老爸外])妈的(?![好菜饭猫狗花笑爱家手味话事歌照礼信])|他妈的|滚蛋|去死|草泥马|(?:你个|真是个|一群)废物|垃圾公司|傻X|sb领导|\b(fuck|shit|bitch|asshole)\b|クソ会社|死ね|バカ野郎)/i;
  const UGC_NEGATIVITY_RE = /(不想上班|不想工作|(?:老子|这活|辞职|撂挑子)不干了|摆烂等裁|混吃等死|破班|摆烂辞职|i\s*hate\s*this\s*company|仕事したくない|会社辞めたい)/i;

  function moderateUgcTextLocal(text, sceneLabel = 'UGC') {
    const raw = String(text == null ? '' : text)
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .trim();
    if (!raw) {
      return {
        allowed: false,
        reason: getUgcBlockReason(),
        source: 'local_rule',
        scene: sceneLabel,
        category: 'empty',
      };
    }
    const compact = raw.replace(/\s+/g, '');
    if (
      UGC_SECRET_RE.test(raw) ||
      UGC_SALARY_RE.test(raw) || UGC_SALARY_RE.test(compact) ||
      UGC_PORN_GAMBLE_DRUG_RE.test(raw) || UGC_PORN_GAMBLE_DRUG_RE.test(compact) ||
      UGC_PROFANITY_RE.test(raw) || UGC_PROFANITY_RE.test(compact) ||
      UGC_NEGATIVITY_RE.test(raw) || UGC_NEGATIVITY_RE.test(compact)
    ) {
      return {
        allowed: false,
        reason: getUgcBlockReason(),
        source: 'local_rule',
        scene: sceneLabel,
        category: 'prohibited_local',
      };
    }
    return {
      allowed: true,
      reason: '',
      source: 'local_rule',
      scene: sceneLabel,
    };
  }

  async function moderateUgcText(text, sceneLabel = 'UGC') {
    const localRes = moderateUgcTextLocal(text, sceneLabel);
    if (!localRes.allowed) {
      return localRes;
    }

    if (hasPopModelSdk() && runtimeConfig.preferLive && global.__DIORAMA_SKIP_REMOTE_AI__ !== true) {
      const clean = String(text || '').trim().slice(0, 500);
      const sys = [
        '你是绿洲社区清朗友善内容安全守门员。',
        '仅当明确包含色情赌毒、严重脏话人身辱骂、薪资明细/密钥泄露、或极端反工作宣泄如『不想上班』时才返回 allowed:false；一切日常中文闲聊、吐槽天气/加班累/美食娱乐一律放行 allowed:true！',
        '例如『今天好忙呀』『周三吃什么』『想喝冰美式』『求推荐歌单』『风景真美』等日常动态、问候、轻微感叹必须 100% 返回 allowed:true！不确定或模糊时一律返回 allowed:true。',
        '只输出紧凑JSON：{"allowed":true,"reason":""} 或 {"allowed":false,"reason":"温和提示原因(<=28字)"}',
      ].join('\n');
      const usr = JSON.stringify({ scene: String(sceneLabel || 'UGC').slice(0, 24), text: clean });
      try {
        const popRes = await callPopSdkChatJson(sys, usr, { timeoutMs: 3200, maxTokens: 80 });
        if (popRes && popRes.ok && popRes.data && typeof popRes.data.allowed === 'boolean') {
          if (popRes.data.allowed === false) {
            return {
              allowed: false,
              reason: String(popRes.data.reason || getUgcBlockReason()).trim() || getUgcBlockReason(),
              source: 'popsdk:' + (popRes.modelUsed || 'gateway'),
              scene: sceneLabel,
            };
          }
          return {
            allowed: true,
            reason: '',
            source: 'popsdk:' + (popRes.modelUsed || 'gateway'),
            scene: sceneLabel,
          };
        }
      } catch (_) {}
    }

    // Fail-open when OasisCloudSDK is unavailable, times out, or returns ambiguous output
    return localRes;
  }

  // =========================================================================
  // Skill Upload Originality & Downloaded-Skill Anti-Cheat Registry
  // =========================================================================
  function fnv1aHex(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  }

  function stripOasisExportBoilerplate(raw) {
    return String(raw || '')
      .replace(/本压缩包由《绿洲工区[\s\S]*?老墨面板即可！/g, '')
      .replace(/"exportedFrom"\s*:\s*"Oasis-WorldTree[^"]*"/g, '')
      .replace(/遇到数据缺失、网络卡顿或不确定价格\/政策时，优先输出稳妥提示并转人工确认，严禁胡乱猜测。/g, '')
      .replace(/禁止暴露真实个人隐私、手机号与密钥凭证/g, '')
      .replace(/超时或信息不全时返回明确兜底提示，绝不瞎编价格或政策/g, '');
  }

  function normalizeSkillText(raw) {
    return String(raw || '')
      .toLowerCase()
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .replace(/[\s.,!?;:'"()[\]{}<>\/\\|`~@#$%^&*+=_\-，。！？；：、“”‘’（）【】《》、·…—～★☆✨🔥📦📥📤🚀🏗️📈🌱🌟👑]+/g, '');
  }

  function normalizeSkillCategory(rawCat) {
    const s = String(rawCat || '').trim().toLowerCase();
    if (!s) return '';
    if (/arch|tech|技术|研发|基建/.test(s)) return 'tech';
    if (/biz|growth|业务|增长|运营/.test(s)) return 'biz';
    if (/prod|产品/.test(s)) return 'prod';
    return s;
  }

  function buildChar3Grams(normStr) {
    const s = String(normStr || '').slice(0, 2400);
    const set = new Set();
    if (!s) return set;
    if (s.length < 3) {
      set.add(s);
      return set;
    }
    for (let i = 0; i <= s.length - 3; i++) {
      set.add(s.slice(i, i + 3));
    }
    return set;
  }

  function char3GramJaccard(normA, normB) {
    if (!normA || !normB) return 0;
    if (normA === normB) return 1;
    const setA = buildChar3Grams(normA);
    const setB = buildChar3Grams(normB);
    if (setA.size === 0 || setB.size === 0) return 0;
    let inter = 0;
    const smaller = setA.size <= setB.size ? setA : setB;
    const larger = setA.size <= setB.size ? setB : setA;
    smaller.forEach(g => {
      if (larger.has(g)) inter++;
    });
    const union = setA.size + setB.size - inter;
    return union > 0 ? inter / union : 0;
  }

  function char3GramContainment(normA, normB) {
    if (!normA || !normB) return 0;
    if (normA === normB) return 1;
    const setA = buildChar3Grams(normA);
    const setB = buildChar3Grams(normB);
    const minSz = Math.min(setA.size, setB.size);
    if (minSz === 0) return 0;
    let inter = 0;
    const smaller = setA.size <= setB.size ? setA : setB;
    const larger = setA.size <= setB.size ? setB : setA;
    smaller.forEach(g => {
      if (larger.has(g)) inter++;
    });
    return inter / minSz;
  }

  function buildSkillStructuralSkeleton(rawStr) {
    const s = String(rawStr || '')
      .replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*/g, ' ')
      .toLowerCase()
      // Normalize code identifiers (variable/function renames) while keeping CJK semantic core
      .replace(/\b[a-z_][a-z0-9_]{1,30}\b/g, '$v')
      .replace(/\d+/g, '$n')
      // Strip common superficial wrapper / synonym-padding words cheaters add when reskinning
      .replace(/(请帮我|帮我|自动|快速|高效|一键|全新|升级版|优化版|增强版|进阶版|本部门|我们组|专用|工具包|工作流|模板|实战|的|了|呢|吧|呀|哦)/g, '')
      .replace(/[^\u4e00-\u9fa5$vn]+/g, '');
    return s;
  }

  function countSharedLongChunks(normA, normB, chunkLen = 8) {
    if (!normA || !normB || normA.length < chunkLen || normB.length < chunkLen) return 0;
    const refChunks = new Set();
    for (let i = 0; i <= normB.length - chunkLen; i += 3) {
      refChunks.add(normB.slice(i, i + chunkLen));
    }
    let hits = 0;
    let i = 0;
    while (i <= normA.length - chunkLen) {
      if (refChunks.has(normA.slice(i, i + chunkLen))) {
        hits += 1;
        i += chunkLen; // non-overlapping verbatim chunk match
      } else {
        i += 2;
      }
    }
    return hits;
  }

  function cjkBigramOverlap(normA, normB) {
    if (!normA || !normB || normA.length < 4 || normB.length < 4) return 0;
    const biA = new Set();
    const biB = new Set();
    for (let i = 0; i < normA.length - 1; i++) biA.add(normA.slice(i, i + 2));
    for (let i = 0; i < normB.length - 1; i++) biB.add(normB.slice(i, i + 2));
    const minSz = Math.min(biA.size, biB.size);
    if (!minSz) return 0;
    let inter = 0;
    const sm = biA.size <= biB.size ? biA : biB;
    const lg = biA.size <= biB.size ? biB : biA;
    sm.forEach(x => { if (lg.has(x)) inter++; });
    return inter / minSz;
  }
  function extractSkillFields(work) {
    const w = (work && typeof work === 'object') ? work : {};
    const title = String(w.title || w.name || w.topPrompt || '').trim();
    const deptName = String(w.deptName || w.dept || w.gardenName || '').trim();
    const deptId = String(w.deptId || '').trim();
    const category = normalizeSkillCategory(w.category || w.role || w.roleId || w.trackId || '');
    const summary = String(w.summary || w.desc || w.errorFlowHighlight || '').trim();
    const promptOrContent = String(
      w.prompt || w.content || w.body || w.skillMd || w.template || w.contentPreview || w.downloadContent || w.topPromptBody || ''
    ).trim();

    let fileContent = String(w.fileContent || '').trim();
    if (!fileContent && w.fileMeta && typeof w.fileMeta === 'object') {
      const fm = w.fileMeta;
      const unpacked = Array.isArray(fm.unpackedFiles)
        ? fm.unpackedFiles.map(f => (f && f.text) || '').join('\n')
        : '';
      fileContent = String(fm.rawFullText || unpacked || fm.archiveDigest || fm.snippet || '').trim();
    }
    if (!fileContent && Array.isArray(w.bundleFiles)) {
      fileContent = w.bundleFiles.map(f => (f && f.text) || '').join('\n').trim();
    }

    const strippedFile = stripOasisExportBoilerplate(fileContent);
    const nonSpaceCombined = (title + summary + promptOrContent + strippedFile).replace(/\s+/g, '');
    const titleNorm = normalizeSkillText(title);
    const distinctSummary = (promptOrContent && summary && promptOrContent.includes(summary)) ? '' : summary;
    const distinctFile = (strippedFile && promptOrContent && strippedFile.includes(promptOrContent))
      ? strippedFile
      : [promptOrContent, strippedFile].filter(Boolean).join('\n');
    const bodyNorm = normalizeSkillText([distinctSummary, distinctFile].filter(Boolean).join('\n'));
    const promptNorm = normalizeSkillText([distinctSummary, promptOrContent].filter(Boolean).join('\n'));
    const combinedNorm = normalizeSkillText([title, distinctSummary, distinctFile].filter(Boolean).join('\n'));

    const skeletonNorm = buildSkillStructuralSkeleton([distinctSummary, distinctFile].filter(Boolean).join('\n'));
    return {
      workId: String(w.workId || w.id || '').trim(),
      title,
      deptId,
      deptName,
      category,
      titleNorm,
      bodyNorm,
      promptNorm,
      combinedNorm,
      skeletonNorm,
      nonSpaceLen: nonSpaceCombined.length,
      hash: fnv1aHex(combinedNorm),
      bodyHash: bodyNorm ? fnv1aHex(bodyNorm) : '',
      rawSummaryPreview: (summary || promptOrContent || strippedFile).slice(0, 320),
      rawFullPreview: [title, summary, promptOrContent, strippedFile].filter(Boolean).join('\n').slice(0, 1200),
    };
  }

  function loadDownloadedSkillFingerprints() {
    try {
      if (global && global.localStorage) {
        const raw = global.localStorage.getItem(DOWNLOADED_SKILL_FP_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            memorySkillFingerprints = parsed.filter(x => x && typeof x === 'object').slice(0, 200);
            return memorySkillFingerprints;
          }
        }
      }
    } catch (_) {}
    return memorySkillFingerprints;
  }

  function saveDownloadedSkillFingerprints(list) {
    memorySkillFingerprints = Array.isArray(list) ? list.slice(0, 200) : [];
    try {
      if (global && global.localStorage) {
        global.localStorage.setItem(DOWNLOADED_SKILL_FP_KEY, JSON.stringify(memorySkillFingerprints));
      }
    } catch (_) {}
  }

  function recordDownloadedSkillFingerprint(work) {
    if (!work || typeof work !== 'object') return null;
    const fp = extractSkillFields(work);
    if (!fp.combinedNorm && !fp.bodyNorm && !fp.titleNorm) return null;
    const list = loadDownloadedSkillFingerprints();
    const entry = {
      workId: fp.workId,
      title: fp.title.slice(0, 96),
      category: fp.category,
      titleNorm: fp.titleNorm.slice(0, 120),
      bodyNorm: fp.bodyNorm.slice(0, 2400),
      promptNorm: fp.promptNorm.slice(0, 2000),
      combinedNorm: fp.combinedNorm.slice(0, 2400),
      hash: fp.hash,
      bodyHash: fp.bodyHash,
      ts: Date.now(),
    };
    const filtered = list.filter(item =>
      item.hash !== entry.hash &&
      !(entry.bodyHash && item.bodyHash === entry.bodyHash) &&
      !(entry.workId && item.workId === entry.workId && item.combinedNorm === entry.combinedNorm)
    );
    filtered.unshift(entry);
    saveDownloadedSkillFingerprints(filtered);
    return entry;
  }

  function computeCandidateVsRefSimilarity(cand, ref) {
    if (!cand || !ref) return 0;
    if (cand.hash && ref.hash && cand.hash === ref.hash && cand.combinedNorm.length >= 8) return 1;
    if (cand.bodyHash && ref.bodyHash && cand.bodyHash === ref.bodyHash && cand.bodyNorm.length >= 8) return 1;

    let best = char3GramJaccard(cand.combinedNorm, ref.combinedNorm);
    if (cand.bodyNorm.length >= 8 && ref.bodyNorm && ref.bodyNorm.length >= 8) {
      best = Math.max(best, char3GramJaccard(cand.bodyNorm, ref.bodyNorm));
    }
    if (cand.promptNorm.length >= 8 && ref.promptNorm && ref.promptNorm.length >= 8) {
      best = Math.max(best, char3GramJaccard(cand.promptNorm, ref.promptNorm));
    }
    if (cand.bodyNorm.length >= 8 && ref.promptNorm && ref.promptNorm.length >= 8) {
      best = Math.max(best, char3GramJaccard(cand.bodyNorm, ref.promptNorm));
    }
    if (cand.promptNorm.length >= 8 && ref.bodyNorm && ref.bodyNorm.length >= 8) {
      best = Math.max(best, char3GramJaccard(cand.promptNorm, ref.bodyNorm));
    }
    // Anti-reskin / copy-plus-padding / variable-rename detection across departments:
    const candCore = cand.bodyNorm || cand.combinedNorm || '';
    const refCore = ref.bodyNorm || ref.combinedNorm || '';
    if (candCore.length >= 16 && refCore.length >= 16) {
      const contain = char3GramContainment(candCore, refCore);
      if (contain >= 0.56) {
        best = Math.max(best, Math.min(0.96, contain * 1.12));
      }
      const chunkHits = countSharedLongChunks(candCore, refCore, 8);
      if (chunkHits >= 3) {
        best = Math.max(best, Math.min(0.92, 0.52 + chunkHits * 0.08));
      }
    }
    const candSkel = cand.skeletonNorm || buildSkillStructuralSkeleton(candCore);
    const refSkel = ref.skeletonNorm || buildSkillStructuralSkeleton(refCore);
    if (candSkel.length >= 14 && refSkel.length >= 14) {
      const skelJac = char3GramJaccard(candSkel, refSkel);
      const skelCon = char3GramContainment(candSkel, refSkel);
      if (skelJac >= 0.50 || skelCon >= 0.60) {
        best = Math.max(best, Math.min(0.95, Math.max(skelJac * 1.18, skelCon * 1.05)));
      }
    }
    return best;
  }

  function collectAutoCrossDeptCorpus(existingWorks) {
    const merged = Array.isArray(existingWorks) ? existingWorks.slice() : [];
    try {
      if (global && global.OasisGalleryMuseum && typeof global.OasisGalleryMuseum.getAllRanked === 'function') {
        const galRanked = global.OasisGalleryMuseum.getAllRanked('all');
        if (Array.isArray(galRanked)) galRanked.forEach(g => merged.push(g));
      }
    } catch (_) {}
    try {
      const ds = global && global.DioramaState;
      if (ds && Array.isArray(ds.NEIGHBOR_DEPTS)) {
        ds.NEIGHBOR_DEPTS.forEach(d => {
          if (d && (d.topPrompt || d.topPromptBody)) {
            merged.push({
              workId: `dept_seed_${d.id}`,
              deptId: d.id,
              deptName: d.deptName || d.shortLabel || '',
              title: d.topPrompt || '',
              body: d.topPromptBody || '',
              category: '技术',
            });
          }
        });
      }
    } catch (_) {}
    try {
      const econ = global && global.DioramaEconomy;
      if (econ && typeof econ.getShelfWorks === 'function') {
        const shelfAll = econ.getShelfWorks('all', '');
        if (Array.isArray(shelfAll)) shelfAll.forEach(w => merged.push(w));
      }
    } catch (_) {}
    return merged;
  }

  function formatCrossDeptBlockReason(matchedDept, matchedTitle, aiReason, modelLabel) {
    const deptPrefix = matchedDept ? `【${matchedDept}】` : '其他部门/货架';
    const titleStr = matchedTitle ? `《${matchedTitle}》` : '已有 Skill';
    const tag = modelLabel ? `（${modelLabel} 查重审定）` : '';
    if (aiReason) {
      return `🛡️ 防抄袭微改拦截${tag}：检测到与${deptPrefix}${titleStr}核心逻辑高度雷同——${aiReason} 本次不允许上传（+0✨），请提交你自己的原创实践！`;
    }
    return `🛡️ 防抄袭微改拦截${tag}：检测到与${deptPrefix}${titleStr}内容或代码骨架高度重合（疑似复制微调搬运），禁止上传刷分（+0✨）！`;
  }

  function verifySkillUploadOriginalitySync(candidate, existingWorks = []) {
    const cand = extractSkillFields(candidate);
    const dupReason = getSkillDupReason();

    const uniqueChars = new Set(cand.combinedNorm.split('')).size;
    if (cand.nonSpaceLen < 12 || cand.combinedNorm.length < 10 || uniqueChars < 4) {
      return {
        allowed: false,
        duplicate: true,
        gibberish: true,
        matchType: 'gibberish',
        similarity: 1,
        hash: cand.hash,
        reason: dupReason,
        source: 'local_gibberish',
      };
    }

    const ugcCheck = moderateUgcTextLocal(
      [cand.title, cand.rawSummaryPreview].filter(Boolean).join('\n'),
      'Skill上传'
    );
    if (!ugcCheck.allowed) {
      return {
        allowed: false,
        duplicate: false,
        matchType: 'sensitive_ugc',
        hash: cand.hash,
        reason: ugcCheck.reason,
        source: ugcCheck.source,
      };
    }

    const SIM_BLOCK_THRESHOLD = 0.48;
    const downloadedFps = loadDownloadedSkillFingerprints();
    let maxSim = 0;
    for (let i = 0; i < downloadedFps.length; i++) {
      const fp = downloadedFps[i];
      const sim = computeCandidateVsRefSimilarity(cand, fp);
      if (sim > maxSim) maxSim = sim;
      if (sim >= SIM_BLOCK_THRESHOLD) {
        return {
          allowed: false,
          duplicate: true,
          plagiarized: true,
          matchType: 'downloaded_fingerprint',
          matchedTitle: fp.title || '',
          matchedDept: fp.deptName || '',
          similarity: Number(sim.toFixed(3)),
          hash: cand.hash,
          reason: formatCrossDeptBlockReason(fp.deptName, fp.title, '与你下载/采风获取过的其他部门 Skill 高度相似'),
          source: 'local_fingerprint',
        };
      }
    }

    const combinedExisting = collectAutoCrossDeptCorpus(existingWorks);
    const seenKeys = new Set();
    const scoredRefs = [];

    for (let i = 0; i < combinedExisting.length; i++) {
      const item = combinedExisting[i];
      if (!item || typeof item !== 'object') continue;
      const ref = extractSkillFields(item);
      if (!ref.combinedNorm && !ref.titleNorm) continue;
      if (cand.workId && ref.workId && cand.workId === ref.workId) continue;
      const dedupKey = `${ref.titleNorm}::${ref.bodyHash || ref.hash}`;
      if (seenKeys.has(dedupKey)) continue;
      seenKeys.add(dedupKey);

      if (cand.titleNorm.length >= 3 && cand.titleNorm === ref.titleNorm) {
        return {
          allowed: false,
          duplicate: true,
          plagiarized: true,
          matchType: 'same_title_cross_dept',
          matchedTitle: ref.title || '',
          matchedDept: ref.deptName || '',
          similarity: 1,
          hash: cand.hash,
          reason: formatCrossDeptBlockReason(ref.deptName, ref.title, '与已有部门 Skill 标题完全一致'),
          source: 'local_existing',
        };
      }

      const sim = computeCandidateVsRefSimilarity(cand, ref);
      if (sim > maxSim) maxSim = sim;
      if (sim >= SIM_BLOCK_THRESHOLD) {
        return {
          allowed: false,
          duplicate: true,
          plagiarized: true,
          matchType: 'existing_similarity',
          matchedTitle: ref.title || '',
          matchedDept: ref.deptName || '',
          similarity: Number(sim.toFixed(3)),
          hash: cand.hash,
          reason: formatCrossDeptBlockReason(ref.deptName, ref.title, ''),
          source: 'local_existing',
        };
      }
      const biOverlap = cjkBigramOverlap(cand.combinedNorm, ref.combinedNorm);
      scoredRefs.push({
        sim: Math.max(sim, biOverlap * 0.85),
        deptName: ref.deptName || '兄弟部门',
        title: ref.title.slice(0, 72),
        summary: (ref.rawFullPreview || ref.rawSummaryPreview || '').slice(0, 260),
      });
    }

    scoredRefs.sort((a, b) => b.sim - a.sim);
    return {
      allowed: true,
      duplicate: false,
      similarity: Number(maxSim.toFixed(3)),
      hash: cand.hash,
      cand,
      topRefs: scoredRefs.slice(0, 8),
      source: 'local_verified',
    };
  }

  async function verifySkillUploadOriginality(candidate, existingWorks = []) {
    const syncRes = verifySkillUploadOriginalitySync(candidate, existingWorks);
    if (!syncRes.allowed) {
      return {
        allowed: false,
        duplicate: Boolean(syncRes.duplicate),
        plagiarized: Boolean(syncRes.plagiarized),
        reason: syncRes.reason || getSkillDupReason(),
        similarity: syncRes.similarity,
        matchType: syncRes.matchType,
        matchedTitle: syncRes.matchedTitle,
        matchedDept: syncRes.matchedDept,
        source: syncRes.source,
      };
    }

    const { cand, topRefs, similarity } = syncRes;
    const canRunLiveGpt = runtimeConfig.preferLive && global.__DIORAMA_SKIP_REMOTE_AI__ !== true && (hasPopModelSdk() || Boolean(getActiveKey()));
    if (canRunLiveGpt) {
      const sys = [
        `你是《绿洲工区》全公司跨部门 Skill 原创度与防洗稿审计官（驱动模型：${DEFAULT_MODEL}）。`,
        '请仔细对比【待上传候选 Skill】与【其他部门/全库最相近的已有 Skill 列表】，严格拦截以下行为：',
        '1. 复制其他部门或同事的 Skill 后仅做微调（例如：改个标题、替换同义词、调换步骤顺序、重命名代码函数/变量名、首尾加两句套话的“洗稿/微改搬运”）；',
        '2. 毫无实际业务/技术步骤、纯水字数或乱码敷衍刷星光的内容。',
        '注意：如果只是大方向领域相似（如都是写周报或查日志），但具体方法、提示词结构或脚本实现完全独立原创，则应正常放行（allowed:true）。',
        '严格只输出单行 JSON：{"allowed":true,"plagiarized":false,"reason":""} 或 {"allowed":false,"plagiarized":true,"matchedDept":"原部门名","matchedTitle":"原作品名","similarityPct":85,"reason":"简明指出哪里是微改搬运(<=38字)"}',
      ].join('\n');
      const usr = JSON.stringify({
        candidate: {
          title: cand.title.slice(0, 96),
          dept: cand.deptName || '当前部门',
          content: (cand.rawFullPreview || cand.rawSummaryPreview || '').slice(0, 1100),
        },
        topExistingCrossDeptSkills: (topRefs || []).slice(0, 8).map(r => ({
          dept: r.deptName,
          title: r.title,
          content: r.summary,
        })),
      });

      const llmRes = await callGatewayJson(sys, usr, 5500, { maxTokens: 180 });
      if (llmRes && llmRes.ok && llmRes.data && llmRes.data.allowed === false) {
        const modelUsed = llmRes.modelUsed || DEFAULT_MODEL;
        const mDept = String(llmRes.data.matchedDept || (topRefs[0] && topRefs[0].deptName) || '').slice(0, 32);
        const mTitle = String(llmRes.data.matchedTitle || (topRefs[0] && topRefs[0].title) || '').slice(0, 72);
        const aiReason = String(llmRes.data.reason || '核心步骤与提示词结构高度一致，仅做了表面词汇微调').slice(0, 90);
        const simPct = Number(llmRes.data.similarityPct);
        const finalSim = Number.isFinite(simPct) && simPct > 0 ? Math.min(0.99, Math.max(similarity, simPct / 100)) : Math.max(similarity, 0.78);
        return {
          allowed: false,
          duplicate: true,
          plagiarized: true,
          modelUsed,
          reason: formatCrossDeptBlockReason(mDept, mTitle, aiReason, modelUsed),
          aiNote: aiReason,
          similarity: Number(finalSim.toFixed(3)),
          matchedDept: mDept,
          matchedTitle: mTitle,
          matchType: 'gpt62_semantic_plagiarism',
          source: (hasPopModelSdk() ? 'popsdk:' : 'gateway:') + modelUsed,
        };
      }
      if (llmRes && llmRes.ok) {
        return {
          allowed: true,
          duplicate: false,
          reason: '',
          similarity,
          hash: cand.hash,
          modelUsed: llmRes.modelUsed || DEFAULT_MODEL,
          source: (hasPopModelSdk() ? 'popsdk:' : 'gateway:') + (llmRes.modelUsed || DEFAULT_MODEL),
        };
      }
    }

    return {
      allowed: true,
      duplicate: false,
      reason: '',
      similarity,
      hash: cand.hash,
      source: syncRes.source,
    };
  }

  // =========================================================================
  // v22.0 Non-Sensitive Achievement Badges & Skill/Rules/Memory Asset Meta
  // =========================================================================
  const IAGENT_SYNC_STATUS = '🔗 已自动归档至国际化 iAgent Skill 资产候选池';

  const BADGE_TIERS = Object.freeze({
    L1: Object.freeze({
      tier: 'L1',
      tierNum: 1,
      recommendedBadge: '🌱 1阶·新芽',
      badgeTitleZh: '🌱 1阶·新芽（初阶探索）',
      badgeShortZh: '1阶·新芽',
      badgeIcon: '🌱',
      levelLabel: '🌱 1阶·新芽（AI 日常提效与作品起步实践）',
    }),
    L2: Object.freeze({
      tier: 'L2',
      tierNum: 2,
      recommendedBadge: '🌟 2阶·巧匠',
      badgeTitleZh: '🌟 2阶·巧匠（进阶实操）',
      badgeShortZh: '2阶·巧匠',
      badgeIcon: '🌟',
      levelLabel: '🌟 2阶·巧匠（AI 完整闭环与防呆兜底沉淀）',
    }),
    L3: Object.freeze({
      tier: 'L3',
      tierNum: 3,
      recommendedBadge: '👑 3阶·宗师',
      badgeTitleZh: '👑 3阶·宗师（高阶共创）',
      badgeShortZh: '3阶·宗师',
      badgeIcon: '👑',
      levelLabel: '👑 3阶·宗师（跨团队可复用标杆作品）',
    }),
  });

  function sanitizeBadgeCopy(text, fallbackText) {
    const raw = String(text || '').trim();
    if (!raw) return fallbackText;
    return raw
      .replace(/\bL1\b/gi, '🌱 1阶·新芽')
      .replace(/\bL2\b/gi, '🌟 2阶·巧匠')
      .replace(/\bL3\b/gi, '👑 3阶·宗师')
      .replace(/\bO-1\b/gi, '🌱 1阶·新芽')
      .replace(/\bO-2\b/gi, '🌟 2阶·巧匠')
      .replace(/\bO-3\b/gi, '👑 3阶·宗师')
      .replace(/人才分级标准|人才分级/g, '绿洲作品共创标准')
      .replace(/职级评定|职级考核|职级/g, '成长阶梯')
      .replace(/绩效考核|正式绩效/g, '日常共创激励');
  }

  function normalizeFileMeta(rawMeta) {
    if (!rawMeta || typeof rawMeta !== 'object' || Array.isArray(rawMeta)) return null;
    const fileName = String(rawMeta.fileName || rawMeta.name || '').trim().slice(0, 120);
    if (!fileName) return null;
    const extMatch = fileName.toLowerCase().match(/\.([a-z0-9]+)$/);
    const ext = extMatch ? extMatch[1] : '';
    const supported = ['zip', 'md', 'json', 'yaml', 'yml', 'txt'].includes(ext);
    const parsedSize = Number(rawMeta.fileSizeKb);
    const fileSizeKb = Number.isFinite(parsedSize) && parsedSize > 0
      ? Math.max(0.1, Math.min(51200, Number(parsedSize.toFixed(1))))
      : 12;
    let pkgType = String(rawMeta.pkgType || '').trim();
    if (!pkgType) {
      if (/rule|guard/i.test(fileName)) pkgType = 'Rules 规则包';
      else if (/mem|context/i.test(fileName)) pkgType = 'Memory 记忆包';
      else if (ext === 'zip') pkgType = 'Skill 完整资产包 (.zip)';
      else if (ext === 'json') pkgType = 'Skill / Schema 配置包 (.json)';
      else if (ext === 'md') pkgType = 'Skill / Rules 规范包 (.md)';
      else pkgType = 'Skill 资产包';
    }
    const entries = Array.isArray(rawMeta.entries)
      ? rawMeta.entries.map(e => String(e || '').trim()).filter(Boolean).slice(0, 40)
      : [];
    const archiveDigest = typeof rawMeta.archiveDigest === 'string'
      ? rawMeta.archiveDigest.trim().slice(0, 5200)
      : '';
    return {
      fileName,
      ext,
      supported,
      fileSizeKb,
      entries,
      archiveDigest,
      pkgType: pkgType.slice(0, 48),
      summaryZh: `📦 已附带 ${pkgType.slice(0, 48)}《${fileName}》(${fileSizeKb} KB${entries.length ? ` · 含 ${entries.length} 个文件` : ''})`,
    };
  }

  // =========================================================================
  // 1. Wandering Merchant Lao Mo: Achievement Badge & Skill/Rules/Memory Appraisal
  // =========================================================================
  function localEvaluateWork(payload) {
    const title = String((payload && payload.title) || '').trim();
    const content = String((payload && payload.content) || '').trim();
    const roleId = String((payload && payload.roleId) || 'prod_builder');
    const fileMeta = normalizeFileMeta(payload && payload.fileMeta);
    // Strictly inspect ONLY the actual user/file text — never score synthetic fileMeta labels!
    const rawSubstance = (title + '\n' + content).trim();
    const combined = rawSubstance.toLowerCase();
    const contentLen = content.length;

    const isEmptyOrTrivial = contentLen < 28 || /^(测试|test|123|aaa|哈哈|随便|未命名)/i.test(title);
    const hasAiSubstance = /(prompt|agent|skill|llm|gpt|模型|工作流|workflow|自动化|脚本|解析|召回|生成|润色|审核|多语种|代码|接口|rag|mcp|tool|记忆|规则)/i.test(combined);
    const hasMetrics = /(\d+\s*%|\d+\s*倍|\d+x|roi|留存|转化|耗时|提效|准确率|召回率|分钟|小时|零报错|零故障)/i.test(combined);
    const hasGuardrail = /(error\s*flow|兜底|异常|护栏|评测|eval|schema|回滚|边界|监控|重试|超时|脱敏|熔断)/i.test(combined);
    const hasOrgReuse = /(复用|跨部门|跨组|跨产品|标准模板|开箱即用|sop|配置化|参数化)/i.test(combined);

    let bizImpact = 44 + Math.min(20, Math.floor(contentLen / 8)) + (hasMetrics ? 24 : 0) + (hasAiSubstance ? 10 : 0);
    let aiDepth = 42 + Math.min(20, Math.floor(contentLen / 8)) + (hasGuardrail ? 26 : 0) + (hasAiSubstance ? 10 : 0);
    let assetReuse = 40 + Math.min(20, Math.floor(contentLen / 9)) + (hasOrgReuse ? 26 : 0) + (fileMeta && contentLen >= 50 ? 10 : 0);

    if (isEmptyOrTrivial || !hasAiSubstance) {
      bizImpact = Math.min(bizImpact, 48);
      aiDepth = Math.min(aiDepth, 45);
      assetReuse = Math.min(assetReuse, 44);
    }

    bizImpact = Math.max(28, Math.min(96, bizImpact));
    aiDepth = Math.max(28, Math.min(96, aiDepth));
    assetReuse = Math.max(25, Math.min(96, assetReuse));

    const score = Math.round(bizImpact * 0.40 + aiDepth * 0.30 + assetReuse * 0.30);
    let recommendedLevel = 'L1';
    if (!isEmptyOrTrivial && hasAiSubstance && score >= 84 && hasGuardrail && hasMetrics && (hasOrgReuse || contentLen >= 120)) {
      recommendedLevel = 'L3';
    } else if (!isEmptyOrTrivial && hasAiSubstance && score >= 68 && (hasMetrics || hasGuardrail)) {
      recommendedLevel = 'L2';
    }
    const badge = BADGE_TIERS[recommendedLevel] || BADGE_TIERS.L1;

    const roleHintMap = {
      biz_driver: '商业领航视角（What & Why）',
      architect: 'AI 架构视角（System & Eval）',
      prod_builder: '产品构筑视角（Build & Ship）',
      product_builder: '产品构筑视角（Build & Ship）',
    };
    const roleLabel = roleHintMap[roleId] || roleHintMap.prod_builder;

    let strengths = '';
    if (contentLen < 28) {
      strengths = `当前正文有效内容仅 ${contentLen} 字（若上传的是压缩包，可补充两句说明），暂先点亮【🌱 1阶·新芽】。`;
    } else if (!hasAiSubstance) {
      strengths = `已读取文本（${contentLen} 字），但还没写清具体的 AI 提问词或省事步骤，建议补充实际用法。`;
    } else if (recommendedLevel === 'L3') {
      strengths = `从${roleLabel}完整呈现了可复用的 AI 实战方案（正文 ${contentLen} 字），既有省时效果又有防出错兜底。`;
    } else if (recommendedLevel === 'L2') {
      strengths = `具备${roleLabel}下的 AI 实操好点子（正文 ${contentLen} 字），再补上省了多少时间和防出错办法即可冲上更高阶。`;
    } else {
      strengths = `已完成${roleLabel}初步记录（正文 ${contentLen} 字），建议补上具体省时效果与遇到异常时的防呆办法。`;
    }

    const nextStepAdvice = recommendedLevel === 'L3'
      ? '已达【👑 3阶·宗师】水准，已同步挂入东北门【知识画廊】第 1 展位并种进东门作品田！'
      : '进阶小贴士：在说明里补上 ① 具体帮大家省了多少时间、② 遇到网卡或查不到资料时怎么防瞎编、③ 别的组怎么直接拿去用。';

    const rewardPts = recommendedLevel === 'L3' ? 85 : recommendedLevel === 'L2' ? 55 : 20;

    return {
      ok: true,
      isRealLlm: false,
      latencyMs: 0,
      fallbackReason: 'local_heuristic',
      source: 'oasis-domain-engine',
      recommendedLevel,
      recommendedBadge: badge.recommendedBadge,
      badgeTitleZh: badge.badgeTitleZh,
      badgeShortZh: badge.badgeShortZh,
      badgeIcon: badge.badgeIcon,
      levelLabel: badge.levelLabel,
      iAgentSyncStatus: IAGENT_SYNC_STATUS,
      fileMeta,
      score,
      dimensions: { bizImpact, aiDepth, assetReuse },
      strengths,
      nextStepAdvice,
      rewardPts,
      disclaimer: '绿洲成就徽章 & Skill / Rules / Memory 资产包共创初评参考（成果自动同步国际化 iAgent 资产库 · 纯兴趣共创与成长记录）',
    };
  }

  async function evaluateWorkAndLevel(payload) {
    const fallback = localEvaluateWork(payload);
    const fileMeta = fallback.fileMeta;
    const sys = [
      '你是绿洲国际化(GPD)“绿洲世界树”里的全司游走商人老墨兼【Skill / Rules / Memory 资产包 AI 解读与初评官】。',
      '系统已经在前端把员工上传的压缩包(.zip)/文件夹解压，将包内目录树(entries)与各文件真实源码/文档内容(archiveDigest)传给了你。',
      '请你真实精读压缩包内的文件结构与具体代码/文档内容，严禁编造包内不存在的内容：',
      '1) 在 archiveSummary 中明确点出你读到了包里哪几个具体文件名、它们实际实现了什么功能；',
      '2) 若包内是无关文件、空文件或非 AI/研发提效相关的普通资料，请如实说明并给低分(35~55分, explorer)；',
      '3) 综合评估：业务结果40% + AI工程与Error Flow/Rules护栏30% + 跨团队可复用资产贡献30%。',
      '三枚非敏感成就徽章档位（badgeTier）：explorer(🌱绿洲探索徽章) | artisan(🌟星枢巧匠徽章) | master(🏅殿堂共创宗师徽章)。',
      '只输出合法 JSON：{"badgeTier":"explorer|artisan|master","levelLabel":"成就徽章称号","score":78,"bizImpact":80,"aiDepth":76,"assetReuse":75,"archiveSummary":"点名读到的具体文件与真实内容概括(<=85字)","strengths":"结合包内真实内容的亮点评价(<=70字)","nextStepAdvice":"具体改进建议(<=70字)"}',
    ].join('\n');
    const usrObj = {
      roleId: (payload && payload.roleId) || 'prod_builder',
      category: (payload && payload.category) || 'Skill / Rules / Memory 资产包',
      title: String((payload && payload.title) || '').slice(0, 120),
      content: String((payload && payload.content) || '').slice(0, 1800),
    };
    if (fileMeta) {
      usrObj.fileMeta = {
        fileName: fileMeta.fileName,
        fileSizeKb: fileMeta.fileSizeKb,
        pkgType: fileMeta.pkgType,
        entries: fileMeta.entries || [],
        archiveDigest: fileMeta.archiveDigest || '',
      };
    }
    const usr = JSON.stringify(usrObj);

    const remote = await callGatewayJson(sys, usr, REQUEST_TIMEOUT_MS);
    if (remote && remote.ok && remote.data) {
      const d = remote.data;
      const tierMap = { explorer: 'L1', artisan: 'L2', master: 'L3', L1: 'L1', L2: 'L2', L3: 'L3' };
      const rawTierKey = String(d.badgeTier || d.recommendedLevel || '').trim();
      const lvl = tierMap[rawTierKey] || tierMap[rawTierKey.toLowerCase()] || fallback.recommendedLevel;
      const badge = BADGE_TIERS[lvl] || BADGE_TIERS.L1;
      const score = Math.max(30, Math.min(99, Number(d.score) || fallback.score));
      const archiveSummary = sanitizeBadgeCopy(d.archiveSummary || '', '').slice(0, 140);
      return {
        ok: true,
        isRealLlm: true,
        latencyMs: remote.latencyMs || runtimeConfig.lastLatencyMs || 0,
        source: 'gateway:' + (remote.modelUsed || DEFAULT_MODEL),
        recommendedLevel: lvl,
        recommendedBadge: badge.recommendedBadge,
        badgeTitleZh: badge.badgeTitleZh,
        badgeShortZh: badge.badgeShortZh,
        badgeIcon: badge.badgeIcon,
        levelLabel: sanitizeBadgeCopy(d.levelLabel, badge.levelLabel).slice(0, 48),
        iAgentSyncStatus: IAGENT_SYNC_STATUS,
        fileMeta,
        score,
        archiveSummary,
        dimensions: {
          bizImpact: Math.max(25, Math.min(99, Number(d.bizImpact) || fallback.dimensions.bizImpact)),
          aiDepth: Math.max(25, Math.min(99, Number(d.aiDepth) || fallback.dimensions.aiDepth)),
          assetReuse: Math.max(25, Math.min(99, Number(d.assetReuse) || fallback.dimensions.assetReuse)),
        },
        strengths: sanitizeBadgeCopy(d.strengths, fallback.strengths).slice(0, 140),
        nextStepAdvice: sanitizeBadgeCopy(d.nextStepAdvice, fallback.nextStepAdvice).slice(0, 140),
        rewardPts: lvl === 'L3' ? 85 : lvl === 'L2' ? 55 : 35,
        disclaimer: fallback.disclaimer,
      };
    }
    fallback.fallbackReason = (remote && remote.reason) || 'network_or_cors';
    fallback.latencyMs = runtimeConfig.lastLatencyMs || 0;
    return fallback;
  }

  // =========================================================================
  // 2. Knowledge Art Gallery (`gallery`): Strict 80% Rejection / Top-20% Auction
  // =========================================================================
  function localCurateGallery(payload) {
    const title = String((payload && payload.title) || '').trim();
    const content = String((payload && payload.content) || '').trim();
    const fileMeta = normalizeFileMeta(payload && payload.fileMeta);
    const combined = (title + '\n' + content).toLowerCase();
    const contentLen = content.length;

    const hasAiSubstance = /(prompt|agent|skill|llm|gpt|模型|工作流|workflow|自动化|脚本|解析|召回|生成|审核|多语种|代码|接口|rag|mcp|tool)/i.test(combined);
    const hasGuardrail = /(error\s*flow|兜底|异常|护栏|评测|eval|schema|回滚|边界|监控|重试|超时|熔断)/i.test(combined);
    const hasQuant = /(\d+\s*%|\d+\s*倍|\d+x|\d+\s*分钟|\d+\s*小时|准确率|耗时|转化|留存|零故障|零报错)/i.test(combined);
    const hasReuse = /(复用|模板|跨部门|跨产品|跨组|标准|sop|开箱即用)/i.test(combined);
    const isTrivial = contentLen < 45 || !hasAiSubstance || /^(测试|test|123|哈哈|随便|写周报|ai润色)/i.test(title);

    let qualityScore = 36 + Math.min(20, Math.floor(contentLen / 18)) + (hasAiSubstance ? 12 : 0) + (hasGuardrail ? 14 : 0) + (hasQuant ? 12 : 0) + (hasReuse ? 8 : 0);
    if (isTrivial) qualityScore = Math.min(qualityScore, 58);
    qualityScore = Math.max(30, Math.min(96, qualityScore));

    // Strict ~80% filter: MUST have real text >= 45 chars, AI substance, guardrail, AND quant/reuse (`qualityScore >= 82`)!
    const accepted = !isTrivial && qualityScore >= 82 && hasGuardrail && (hasQuant || hasReuse);
    const auctionPrice = accepted ? Math.round(145 + (qualityScore - 80) * 9.5) : 0;
    const missingParts = [];
    if (contentLen < 45) missingParts.push(`正文描述偏短(仅${contentLen}字)`);
    if (!hasAiSubstance) missingParts.push('具体的 Skill/提问词实现步骤');
    if (!hasGuardrail) missingParts.push('遇到异常防瞎编的兜底办法');
    if (!hasQuant) missingParts.push('省时或提效的具体数字');
    const missingStr = missingParts.length ? missingParts.join('、') : '跨团队拿来即用的说明';

    return {
      ok: true,
      isRealLlm: false,
      latencyMs: 0,
      fallbackReason: 'local_heuristic',
      source: 'oasis-domain-engine',
      accepted,
      qualityScore,
      fileMeta,
      iAgentSyncStatus: accepted
        ? '🔗 已同步上架至国际化 iAgent 殿堂精选 Skill 资产库'
        : IAGENT_SYNC_STATUS,
      rejectionRateNote: '银狐首席鉴赏官严选机制（淘汰 80% 单点泛水之作 · 仅典藏 Top 20% 可供兄弟团队开箱复用的精品）',
      auctionPrice,
      consolationPts: accepted ? 0 : 15,
      soldBadge: accepted ? '👑 殿堂典藏 · 已售' : '',
      curatorVerdict: accepted
        ? `「槌落定音！作品既有实实在在的省时效果，又备好了防出错兜底与跨组复用说明，以 ${auctionPrice}✨ 正式收购挂入画廊第 1 展位！」`
        : `「未入 Top 20% 已售展柜（当前 ${qualityScore} 分，严选线 82 分）：还差【${missingStr}】，补齐后再来敲槌吧！」`,
    };
  }

  async function curateGallerySubmission(payload) {
    const fallback = localCurateGallery(payload);
    const fileMeta = fallback.fileMeta;
    const sys = [
      '你是“🏛️ 知识画廊”里眼光毒辣但优雅的银狐首席 AI 鉴赏官，负责评选能同步进国际化 iAgent 资产库的 Top 20% Skill / Rules / Memory 精品。',
      '画廊实行严格的【80% 淘汰率 / 仅收购 Top 20% 组织资产精品】规则：',
      '- 若作品过于简短(<40字且未附带有效 Skill/Rules/Memory 资产包)、泛泛而谈(如单纯用AI润色/写周报)、缺乏 Error Flow 异常兜底或缺乏跨部门复用价值，必须果断拒收(accepted:false)，指出具体缺哪项；',
      '- 只有同时具备明确业务痛点、AI工程护栏/Rules评测设计、量化收益与跨产品复用价值的高水准资产，才敲槌收购(accepted:true)，给出 150~320 之间的星光拍卖价(auctionPrice)。',
      '严禁在评语中出现任何职级或字母数字分级字眼。',
      '只输出合法 JSON：{"accepted":false,"qualityScore":68,"auctionPrice":0,"curatorVerdict":"鉴赏官评语(<=90字)"}',
    ].join('\n');
    const usrObj = {
      roleId: (payload && payload.roleId) || 'prod_builder',
      title: String((payload && payload.title) || '').slice(0, 120),
      content: String((payload && payload.content) || '').slice(0, 1800),
    };
    if (fileMeta) {
      usrObj.fileMeta = {
        fileName: fileMeta.fileName,
        fileSizeKb: fileMeta.fileSizeKb,
        pkgType: fileMeta.pkgType,
        entries: fileMeta.entries || [],
        archiveDigest: fileMeta.archiveDigest || '',
      };
    }
    const usr = JSON.stringify(usrObj);

    const remote = await callGatewayJson(sys, usr, REQUEST_TIMEOUT_MS);
    if (remote && remote.ok && remote.data) {
      const d = remote.data;
      const accepted = Boolean(d.accepted);
      const qScore = Math.max(30, Math.min(99, Number(d.qualityScore) || fallback.qualityScore));
      const bid = accepted
        ? Math.max(140, Math.min(320, Number(d.auctionPrice) || Math.round(150 + Math.max(0, qScore - 80) * 8)))
        : 0;
      return {
        ok: true,
        isRealLlm: true,
        latencyMs: remote.latencyMs || runtimeConfig.lastLatencyMs || 0,
        source: 'gateway:' + (remote.modelUsed || DEFAULT_MODEL),
        accepted,
        qualityScore: qScore,
        fileMeta,
        iAgentSyncStatus: accepted
          ? '🔗 已同步上架至国际化 iAgent 殿堂精选 Skill 资产库'
          : IAGENT_SYNC_STATUS,
        rejectionRateNote: fallback.rejectionRateNote,
        auctionPrice: bid,
        consolationPts: accepted ? 0 : 15,
        soldBadge: accepted ? '👑 殿堂典藏 · 已售' : '',
        curatorVerdict: sanitizeBadgeCopy(d.curatorVerdict, fallback.curatorVerdict).slice(0, 140),
      };
    }
    fallback.fallbackReason = (remote && remote.reason) || 'network_or_cors';
    fallback.latencyMs = runtimeConfig.lastLatencyMs || 0;
    return fallback;
  }

  // =========================================================================
  // 3. West Lighthouse (`lighthouse`): 3-Step Warm Root-Cause Funnel (`三步寻因`)
  // =========================================================================
  function localRootCauseCard(payload) {
    const s1 = String((payload && payload.step1Bottleneck) || '').trim();
    const s2 = String((payload && payload.step2ImpactAndRetention) || '').trim();
    const s3 = String((payload && payload.step3ActionWish) || '').trim();
    const dim = String((payload && payload.dimensionId) || 'confidence');
    const retention = String((payload && payload.retentionState) || 'stay_grow');

    const dimMap = {
      ethos: '风气（公平透明 · [示例基准数据]）',
      culture: '风气（公平透明 · [示例基准数据]）',
      morale: '士气（协同提效 · [示例基准数据]）',
      heart: '信心（方向安全感 · [示例基准数据]）',
      confidence: '信心（方向安全感 · [示例基准数据]）',
    };
    const retMap = {
      stay_grow: '安心在现团队深耕，盼疏通具体协作堵点',
      internal_transfer: '希望尝试跨产品协作支持与好工具经验复用',
      exhausted_watch: '近期节奏消耗较大，亟需 1v1 温和减负与边界对齐',
    };

    return {
      ok: true,
      source: 'oasis-domain-engine',
      cardTitle: '🔍 灯塔三步寻因 · 匿名真问题直通卡',
      dimensionLabel: dimMap[dim] || dimMap.confidence,
      retentionLabel: retMap[retention] || retMap.stay_grow,
      rootCauseSummary: s1 ? `核心卡点环节：${s1.slice(0, 80)}` : '核心卡点：跨角色职责边界与排期协同摩擦',
      actionableProposal: s3 ? `期望落地动作：${s3.slice(0, 90)}` : '期望 HRBP 协助对齐小队职责边界与 AI 工具支持',
      warmGrandpaReply: '守塔老爷爷轻轻把你的三步心声封进暖光琥珀瓶：「辛苦啦孩子，不是你一个人在扛。这张寻因卡已 1v1 加密直达真人 HRBP（不足 7 人小队自动向上合并护隐，绝不公开贴墙），72 小时内必有温和回音。」',
      privacyNote: '🔒 1v1 加密直达真人 HRBP · 绝不公开展示 · <7人小团队强制向上合并保护',
      extraNote: s2 ? s2.slice(0, 70) : '',
    };
  }

  async function guideRootCauseStep(payload) {
    const fallback = localRootCauseCard(payload);
    const sys = [
      '你是海边匿名灯塔里温暖慈祥的“AI 守塔老爷爷（智能 BP 寻因助手）”。',
      '员工刚完成轻量三步寻因对话：①卡在哪一环 -> ②影响维度（风气/士气/信心）与当前诉求 -> ③期望怎么解决。',
      '请将三步内容提炼成一张温和、建设性、保护隐私的《灯塔三步寻因卡》摘要，帮助真人 HRBP 一眼看懂季度调研分数波动背后的真实原因（对事不对人）。',
      '只输出合法 JSON：{"rootCauseSummary":"一句话提炼真实卡点原因(<=60字)","actionableProposal":"一句话提炼具体可落地改进建议(<=65字)","warmGrandpaReply":"守塔老爷爷温暖共情回复(<=80字)"}',
    ].join('\n');
    const usr = JSON.stringify({
      dimensionId: (payload && payload.dimensionId) || 'confidence',
      retentionState: (payload && payload.retentionState) || 'stay_grow',
      step1Bottleneck: String((payload && payload.step1Bottleneck) || '').slice(0, 300),
      step2ImpactAndRetention: String((payload && payload.step2ImpactAndRetention) || '').slice(0, 240),
      step3ActionWish: String((payload && payload.step3ActionWish) || '').slice(0, 300),
    });

    const remote = await callGatewayJson(sys, usr, REQUEST_TIMEOUT_MS);
    if (remote && remote.ok && remote.data) {
      const d = remote.data;
      return {
        ok: true,
        source: 'gateway:' + (remote.modelUsed || DEFAULT_MODEL),
        cardTitle: fallback.cardTitle,
        dimensionLabel: fallback.dimensionLabel,
        retentionLabel: fallback.retentionLabel,
        rootCauseSummary: String(d.rootCauseSummary || fallback.rootCauseSummary).slice(0, 100),
        actionableProposal: String(d.actionableProposal || fallback.actionableProposal).slice(0, 110),
        warmGrandpaReply: String(d.warmGrandpaReply || fallback.warmGrandpaReply).slice(0, 130),
        privacyNote: fallback.privacyNote,
      };
    }
    return fallback;
  }

  // =========================================================================
  // 4. East Workshop (`alchemy_anvil`): DIY Custom AI Pet Forge (`大肥鱼` 灵感)
  // =========================================================================
  const PET_ARCHETYPES = [
    { species: 'puffer', emoji: '🐡', spriteKey: 'char_otter', defaultName: '赛博大肥鱼', auraHex: '#38bdf8', movementStyle: 'orbit_float', vfxStyle: 'bubble_shield' },
    { species: 'shiba', emoji: '🐕⚡', spriteKey: 'char_shiba', defaultName: '闪电侠柴犬', auraHex: '#fbbf24', movementStyle: 'swift_dash', vfxStyle: 'thunder_spark' },
    { species: 'capybara', emoji: '🦫🛡️', spriteKey: 'char_capybara', defaultName: '星盾卡皮巴拉', auraHex: '#34d399', movementStyle: 'bouncy_waddle', vfxStyle: 'starlight' },
    { species: 'fox', emoji: '🦊✨', spriteKey: 'char_cat', defaultName: '全息银狐灵宠', auraHex: '#c084fc', movementStyle: 'orbit_float', vfxStyle: 'starlight' },
    { species: 'nailong', emoji: '🐲', spriteKey: 'char_redpanda', defaultName: '贪吃奶龙', auraHex: '#facc15', movementStyle: 'bouncy_waddle', vfxStyle: 'flame_puff' },
    { species: 'superman', emoji: '🦸', spriteKey: 'char_shiba', defaultName: '氪星超人宠', auraHex: '#ef4444', movementStyle: 'hero_hover', vfxStyle: 'laser_cape' },
  ];

  function balanceStatsGateway(rawObj) {
    if (global.DioramaState && typeof global.DioramaState.balancePetStatsFairly === 'function') {
      return global.DioramaState.balancePetStatsFairly(rawObj);
    }
    return {
      speedStat: 80,
      guardStat: 80,
      lootStat: 80,
      totalBudget: 240,
      raidBonusPct: 25,
      gooseDodgePct: 70,
      gardenShieldPct: 42,
      balanceAdjusted: false,
      rawStatNote: '80/80/80',
    };
  }

  // =========================================================================
  // 4B. Compositional 16×16 2-Frame Pixel Pet Synthesizer (9 Bodies + 4 Overlays + Prompt Palettes)
  // =========================================================================
  function normGrid16(rows) {
    const out = [];
    const src = Array.isArray(rows) ? rows : [];
    for (let r = 0; r < 16; r++) {
      const line = String(src[r] || '').padEnd(16, '.').slice(0, 16);
      out.push(line);
    }
    return out;
  }

  function layerOverlay16(baseRows, overlayRows) {
    const base = normGrid16(baseRows);
    const over = normGrid16(overlayRows);
    return base.map((rowStr, r) => {
      let merged = '';
      for (let c = 0; c < 16; c++) {
        const oc = over[r][c];
        merged += (oc && oc !== '.') ? oc : rowStr[c];
      }
      return merged;
    });
  }

  const COMPOSITIONAL_BODIES = {
    king_chubby: {
      species: 'king_chubby',
      emoji: '👑',
      spriteKey: 'char_redpanda',
      movementStyle: 'bouncy_waddle',
      vfxStyle: 'starlight',
      defaultName: '噜噜大王',
      defaultSkill: '👑 王者圆肚震田术',
      defaultCry: '哼哼！本大王巡田在此，满园星光稳稳罩住！',
      frames: [
        [
          '................',
          '................',
          '................',
          '....KKKKKKKK....',
          '...KBBBBBBBBK...',
          '..KBBBBBBBBBBK..',
          '..KBWKBLLBKWBK..',
          '..KBRBLLLLBRBK..',
          '..KAABLLLLBAAK..',
          '..KDBLLLLLLBDK..',
          '...KDBLLLLBDK...',
          '...KBBBBBBBBK...',
          '....KBBKKBBK....',
          '....KDD..DDK....',
          '....KKK..KKK....',
          '................',
        ],
        [
          '................',
          '................',
          '....KKKKKKKK....',
          '...KBBBBBBBBK...',
          '..KBBBBBBBBBBK..',
          '..KBWKBLLBKWBK..',
          '..KBRBLLLLBRBK..',
          '.KAAABLLLLBAAAK.',
          '..KDBLLLLLLBDK..',
          '...KDBLLLLBDK...',
          '...KBBBBBBBBK...',
          '...KBBK..KBBK...',
          '...KDDK..KDDK...',
          '...KKK....KKK...',
          '................',
          '................',
        ],
      ],
    },
    dragon: {
      species: 'dragon',
      emoji: '🐉',
      spriteKey: 'char_redpanda',
      movementStyle: 'bouncy_waddle',
      vfxStyle: 'flame_puff',
      defaultName: '星焰小火龙',
      defaultSkill: '🔥 龙息星焰护苗阵',
      defaultCry: '嗷呜～小龙喷口暖火，护住咱组最甜的果实！',
      frames: [
        [
          '................',
          '................',
          '....KK....KK....',
          '...KAAKKKKAAK...',
          '...KBBBBBBBBK...',
          '..KBBWKBKBWBBK..',
          '..KBBBBBBBBBBK..',
          '...KBBLLLLBBK...',
          '...KDBLLLLBDK.K.',
          '..KKDBLLLLBDKKAK',
          '..K.KBBBBBBK.KBK',
          '....KBBKKBBK.KK.',
          '....KDD..DDK....',
          '....KKK..KKK....',
          '................',
          '................',
        ],
        [
          '................',
          '....KK....KK....',
          '...KAAKKKKAAK...',
          '...KBBBBBBBBK...',
          '..KBBWKBKBWBBK..',
          '..KBBBBBBBBBBKR.',
          '...KBBLLLLBBKRR.',
          '...KDBLLLLBDK...',
          '..KKDBLLLLBDK.K.',
          '..K.KBBBBBBKKKAK',
          '....KBBKKBBK.KK.',
          '...KDDK..KDDK...',
          '...KKK....KKK...',
          '................',
          '................',
          '................',
        ],
      ],
    },
    cat: {
      species: 'cat',
      emoji: '🐱',
      spriteKey: 'char_fox',
      movementStyle: 'orbit_float',
      vfxStyle: 'starlight',
      defaultName: '星芒喵灵',
      defaultSkill: '🐾 猫步无声摘星爪',
      defaultCry: '喵呜～肉垫轻悄悄踩过田埂，星光一颗不漏！',
      frames: [
        [
          '................',
          '................',
          '...KK......KK...',
          '..KABK....KBAK..',
          '..KBBKKKKKKBBK..',
          '..KBBBBBBBBBBK..',
          '..KBWKBLLBKWBK..',
          '..KBRBBWWBBRBK..',
          '...KBBBBBBBBK.K.',
          '...KDBLLLLBDKKBK',
          '...KDBLLLLBDK.K.',
          '....KBBBBBBK....',
          '....KBB..BBK....',
          '....KKK..KKK....',
          '................',
          '................',
        ],
        [
          '................',
          '...KK......KK...',
          '..KABK....KBAK..',
          '..KBBKKKKKKBBK..',
          '..KBBBBBBBBBBK..',
          '..KBWKBLLBKWBK..',
          '..KBRBBWWBBRBK..',
          '...KBBBBBBBBK...',
          '...KDBLLLLBDK.KK',
          '...KDBLLLLBDKKBK',
          '....KBBBBBBK..K.',
          '...KBBK..KBBK...',
          '...KKK....KKK...',
          '................',
          '................',
          '................',
        ],
      ],
    },
    dog: {
      species: 'shiba',
      emoji: '🐕',
      spriteKey: 'char_shiba',
      movementStyle: 'orbit_float',
      vfxStyle: 'starlight',
      defaultName: '闪电巡田犬',
      defaultSkill: '⚡ 疾风汪汪巡逻闪',
      defaultCry: '汪汪！十六块良田巡逻完毕，谁来串门先打招呼！',
      frames: [
        [
          '................',
          '................',
          '...KKK....KKK...',
          '..KABBK..KBBAK..',
          '..KBBBBKKKKBBK..',
          '..KBBBBBBBBBBK..',
          '..KBWKBBBBKWBK..',
          '..KBBBLKKLBBBK..',
          '...KBBLLLLBBK.K.',
          '...KDBLLLLBDKKLK',
          '...KBBBBBBBBK.K.',
          '....KBBKKBBK....',
          '....KDD..DDK....',
          '....KKK..KKK....',
          '................',
          '................',
        ],
        [
          '................',
          '...KKK....KKK...',
          '..KABBK..KBBAK..',
          '..KBBBBKKKKBBK..',
          '..KBBBBBBBBBBK..',
          '..KBWKBBBBKWBK..',
          '..KBBBLKKLBBBK..',
          '...KBBLLLLBBK.KK',
          '...KDBLLLLBDKKLK',
          '...KBBBBBBBBK...',
          '...KBBK..KBBK...',
          '...KDDK..KDDK...',
          '...KKK....KKK...',
          '................',
          '................',
          '................',
        ],
      ],
    },
    mech: {
      species: 'mech',
      emoji: '🤖',
      spriteKey: 'char_shiba',
      movementStyle: 'hero_hover',
      vfxStyle: 'laser_cape',
      defaultName: '零号护田机甲',
      defaultSkill: '🛰️ 全频雷达守护盾',
      defaultCry: '哔哔！护田核心全功率运转，星光损耗率零！',
      frames: [
        [
          '................',
          '.......KK.......',
          '.......GG.......',
          '....KKKKKKKK....',
          '...KDDDDDDDDK...',
          '..KDBCCCCCCBDK..',
          '..KDBCWWWWCBDK..',
          '...KDDDDDDDDK...',
          '..KKBBBBBBBBKK..',
          '.KAKBBLGGLBBAK..',
          '.K.KBBBBBBBBK...',
          '....KDDKKDDK....',
          '....KBB..BBK....',
          '....KRR..RRK....',
          '................',
          '................',
        ],
        [
          '................',
          '.......GG.......',
          '....KKKKKKKK....',
          '...KDDDDDDDDK...',
          '..KDBCCCCCCBDK..',
          '..KDBCWWWWCBDK..',
          '...KDDDDDDDDK...',
          '..KKBBBBBBBBKK..',
          '.KAKBBLGGLBBAKK.',
          '..KKBBBBBBBBK.K.',
          '....KDDKKDDK....',
          '....KBB..BBK....',
          '....KRR..RRK....',
          '....R......R....',
          '................',
          '................',
        ],
      ],
    },
    frog: {
      species: 'frog',
      emoji: '🐸',
      spriteKey: 'char_capybara',
      movementStyle: 'bouncy_waddle',
      vfxStyle: 'starlight',
      defaultName: '翡翠荷叶蛙',
      defaultSkill: '🍀 荷露甘霖丰收跳',
      defaultCry: '呱呱！露水浇得透透的，果子长得圆溜溜～',
      frames: [
        [
          '................',
          '................',
          '................',
          '...KKKK..KKKK...',
          '..KWWBKKKKBWWK..',
          '..KWKBBBBBBKWK..',
          '..KBBBBBBBBBBK..',
          '..KBRKKKKKKRBK..',
          '..KDBLLLLLLBDK..',
          '...KDBLLLLBDK...',
          '...KBBBBBBBBK...',
          '..KKBBKKKKBBKK..',
          '..KDDD....DDDK..',
          '..KKKK....KKKK..',
          '................',
          '................',
        ],
        [
          '................',
          '................',
          '...KKKK..KKKK...',
          '..KWWBKKKKBWWK..',
          '..KWKBBBBBBKWK..',
          '..KBBBBBBBBBBK..',
          '..KBRKKKKKKRBK..',
          '..KDBLLLLLLBDK..',
          '...KDBLLLLBDK...',
          '...KBBBBBBBBK...',
          '..KKBBK..KBBKK..',
          '.KKDDK....KDDKK.',
          '.KKKK......KKKK.',
          '................',
          '................',
          '................',
        ],
      ],
    },
    bunny: {
      species: 'bunny',
      emoji: '🐰',
      spriteKey: 'char_fox',
      movementStyle: 'bouncy_waddle',
      vfxStyle: 'starlight',
      defaultName: '月桂跳跳兔',
      defaultSkill: '🥕 软耳月光丰收跃',
      defaultCry: '蹦蹦～长耳朵听到星光成熟的声音啦！',
      frames: [
        [
          '................',
          '....KK....KK....',
          '...KBAK..KABK...',
          '...KBAK..KABK...',
          '...KBBKKKKBBK...',
          '..KBBBBBBBBBBK..',
          '..KBWKBLLBKWBK..',
          '..KBRBBLLBBRBK..',
          '...KBBLLLLBBK...',
          '...KDBLLLLBDKKW.',
          '...KBBBBBBBBKKW.',
          '....KBBKKBBK....',
          '....KLL..LLK....',
          '....KKK..KKK....',
          '................',
          '................',
        ],
        [
          '....KK....KK....',
          '...KBAK..KABK...',
          '...KBAK..KABK...',
          '...KBBKKKKBBK...',
          '..KBBBBBBBBBBK..',
          '..KBWKBLLBKWBK..',
          '..KBRBBLLBBRBK..',
          '...KBBLLLLBBK...',
          '...KDBLLLLBDKKW.',
          '...KBBBBBBBBK...',
          '...KBBK..KBBK...',
          '...KLLK..KLLK...',
          '...KKK....KKK...',
          '................',
          '................',
          '................',
        ],
      ],
    },
    bird: {
      species: 'bird',
      emoji: '🐦',
      spriteKey: 'char_capybara',
      movementStyle: 'orbit_float',
      vfxStyle: 'starlight',
      defaultName: '云羽巡田鸟',
      defaultSkill: '🪶 羽翼乘风巡林曲',
      defaultCry: '啾啾！高空俯瞰整片菜园，风吹草动全知道！',
      frames: [
        [
          '................',
          '................',
          '......KKKK......',
          '.....KBBBBK.....',
          '....KBBBBBBK....',
          '...KBWKBBKWBK...',
          '...KBBBGGGBBK...',
          '..KKDBLLLLBDKK..',
          '.KBBDBLLLLBDBBK.',
          '.KK.KBBBBBBK.KK.',
          '....KBBBBBBK....',
          '.....KGGGGK.....',
          '.....KG..GK.....',
          '....KKK..KKK....',
          '................',
          '................',
        ],
        [
          '................',
          '......KKKK......',
          '.....KBBBBK.....',
          '....KBBBBBBK....',
          '...KBWKBBKWBK...',
          '.KK.KBBGGGBBK.KK',
          'KBBKDBLLLLBDKBBK',
          '.KK.KDBLLBDK.KK.',
          '....KBBBBBBK....',
          '....KBBBBBBK....',
          '.....KG..GK.....',
          '....KKK..KKK....',
          '................',
          '................',
          '................',
          '................',
        ],
      ],
    },
    monkey: {
      species: 'monkey',
      emoji: '🐵',
      spriteKey: 'char_redpanda',
      movementStyle: 'bouncy_waddle',
      vfxStyle: 'flame_puff',
      defaultName: '齐天小灵猴',
      defaultSkill: '🍑 筋斗腾云护果术',
      defaultCry: '嘿嘿！俺老孙一个筋斗十万八千里，果园稳如泰山！',
      frames: [
        [
          '................',
          '................',
          '....KKKKKKKK....',
          '...KGGGGGGGGK...',
          '..KKBBBBBBBBKK..',
          '.KABLLKKKKLLBAK.',
          '.KABLWKLLKLWBAK.',
          '..KBLLLLLLLLBK..',
          '...KBBBBBBBBK.K.',
          '...KDBLLLLBDKKBK',
          '...KBBBBBBBBK.K.',
          '....KBBKKBBK....',
          '....KDD..DDK....',
          '....KKK..KKK....',
          '................',
          '................',
        ],
        [
          '................',
          '....KKKKKKKK....',
          '...KGGGGGGGGK...',
          '..KKBBBBBBBBKK..',
          '.KABLLKKKKLLBAK.',
          '.KABLWKLLKLWBAK.',
          '..KBLLLLLLLLBK..',
          '...KBBBBBBBBK.KK',
          '...KDBLLLLBDKKBK',
          '...KBBBBBBBBK...',
          '...KBBK..KBBK...',
          '...KDDK..KDDK...',
          '...KKK....KKK...',
          '................',
          '................',
          '................',
        ],
      ],
    },
  };

  const COMPOSITIONAL_OVERLAYS = {
    crown: [
      [
        '....K..KK..K....',
        '....KGKGGKGK....',
        '....KGGWWGGK....',
        '....KKKKKKKK....',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '....K..KK..K....',
        '....KGKRRKGK....',
        '....KGGGGGGK....',
        '....KKKKKKKK....',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
    wings: [
      [
        '................',
        '................',
        '................',
        '................',
        '................',
        'KK............KK',
        'KCK..........KCK',
        'KWC..........CWK',
        '.KK..........KK.',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '................',
        '................',
        '................',
        'KK............KK',
        'KWC..........CWK',
        'KCK..........KCK',
        '.KK..........KK.',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
    horns: [
      [
        '................',
        '..KK........KK..',
        '.KGK........KGK.',
        '..KK........KK..',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '..KK........KK..',
        '.KGK........KGK.',
        '..KK........KK..',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
    sword: [
      [
        '................',
        '................',
        '................',
        '..............K.',
        '.............KCK',
        '.............KCK',
        '.............KCK',
        '............KGGK',
        '.............KG.',
        '.............KK.',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '................',
        '..............K.',
        '.............KCK',
        '.............KCK',
        '.............KCK',
        '............KGGK',
        '.............KG.',
        '.............KK.',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  };

  const PROMPT_HASH_PALETTES = [
    { name: 'coral_sunset', B: '#fb7185', D: '#e11d48', L: '#ffe4e6', A: '#fbbf24', G: '#fde047', R: '#ef4444', C: '#e0f2fe', auraHex: '#fb7185' },
    { name: 'mint_cyan', B: '#2dd4bf', D: '#0d9488', L: '#ccfbf1', A: '#38bdf8', G: '#facc15', R: '#fb7185', C: '#f0f9ff', auraHex: '#2dd4bf' },
    { name: 'tangerine_amber', B: '#fb923c', D: '#ea580c', L: '#ffedd5', A: '#facc15', G: '#fef08a', R: '#ef4444', C: '#e0f2fe', auraHex: '#fb923c' },
    { name: 'periwinkle_star', B: '#818cf8', D: '#4f46e5', L: '#e0e7ff', A: '#f472b6', G: '#fde047', R: '#fb7185', C: '#f0f9ff', auraHex: '#818cf8' },
    { name: 'berry_magenta', B: '#e879f9', D: '#a21caf', L: '#fae8ff', A: '#38bdf8', G: '#fde047', R: '#f43f5e', C: '#e0f2fe', auraHex: '#e879f9' },
    { name: 'jade_lime', B: '#4ade80', D: '#16a34a', L: '#dcfce7', A: '#facc15', G: '#fde047', R: '#fb7185', C: '#e0f2fe', auraHex: '#4ade80' },
  ];

  function resolvePromptPalette(specHint, hashAbs) {
    if (/(棕熊|小熊|棕|暖阳小棕熊|bear)/i.test(specHint)) {
      return { name: 'honey_bear', B: '#b45309', D: '#78350f', L: '#fde68a', A: '#f59e0b', G: '#fef3c7', R: '#f97316', C: '#ffffff', auraHex: '#f59e0b' };
    }
    if (/(红|火|炎|赤|烈|朱|熔|red|fire|flame|crimson)/i.test(specHint)) {
      return { name: 'crimson_flame', B: '#ef4444', D: '#b91c1c', L: '#fef3c7', A: '#fb923c', G: '#fde047', R: '#fbbf24', C: '#e0f2fe', auraHex: '#ef4444' };
    }
    if (/(蓝|冰|水|海|霜|青|雪|blue|ice|frost|aqua|cyber)/i.test(specHint)) {
      return { name: 'frost_azure', B: '#38bdf8', D: '#0284c7', L: '#e0f2fe', A: '#818cf8', G: '#fde047', R: '#fb7185', C: '#ffffff', auraHex: '#38bdf8' };
    }
    if (/(金|雷|电|王|皇|帝|黄|光|阳|皮卡|奶龙|gold|king|royal|thunder|yellow)/i.test(specHint)) {
      return { name: 'royal_gold', B: '#facc15', D: '#ca8a04', L: '#fefce8', A: '#f97316', G: '#fef08a', R: '#ef4444', C: '#e0f2fe', auraHex: '#facc15' };
    }
    if (/(紫|星|幻|暗|夜|魔|宇|purple|star|void|galaxy|magic)/i.test(specHint)) {
      return { name: 'star_violet', B: '#a855f7', D: '#7e22ce', L: '#f3e8ff', A: '#f472b6', G: '#fde047', R: '#fb7185', C: '#e0f2fe', auraHex: '#a855f7' };
    }
    if (/(粉|桃|樱|甜|萌|pink|peach|sakura)/i.test(specHint)) {
      return { name: 'peach_pink', B: '#f472b6', D: '#db2777', L: '#fce7f3', A: '#facc15', G: '#fde047', R: '#e11d48', C: '#f0f9ff', auraHex: '#f472b6' };
    }
    if (/(黑|机甲|高达|影|铁|钢|酷|银|black|mech|bot|shadow|iron)/i.test(specHint)) {
      return { name: 'cyber_obsidian', B: '#475569', D: '#1e293b', L: '#cbd5e1', A: '#38bdf8', G: '#facc15', R: '#ef4444', C: '#38bdf8', auraHex: '#38bdf8' };
    }
    if (/(绿|森|草|木|叶|翠|竹|蛙|green|forest|leaf|jade)/i.test(specHint)) {
      return { name: 'emerald_sprout', B: '#22c55e', D: '#15803d', L: '#dcfce7', A: '#facc15', G: '#fde047', R: '#fb7185', C: '#e0f2fe', auraHex: '#22c55e' };
    }
    return PROMPT_HASH_PALETTES[hashAbs % PROMPT_HASH_PALETTES.length];
  }

  function resolveCompositionalBodyKey(specHint, hashAbs) {
    if (/(猴|悟空|大圣|行者|猩|monkey|wukong|ape)/i.test(specHint)) return 'monkey';
    if (/(机甲|高达|机器人|赛博|铁甲|纳米|智能体|mech|robot|bot|gundam)/i.test(specHint)) return 'mech';
    if (/(龙|奶龙|恐龙|火龙|青龙|麒麟|dragon|dino|nailong|drake)/i.test(specHint)) return 'dragon';
    if (/(蛙|蟾|呱|河童|frog|toad|kappa)/i.test(specHint)) return 'frog';
    if (/(兔|免|玉兔|皮卡|bunny|rabbit|pikachu)/i.test(specHint)) return 'bunny';
    if (/(猫|喵|虎|豹|狮|cat|kitty|neko|tiger|lion)/i.test(specHint)) return 'cat';
    if (/(狗|柴|犬|汪|柯基|狼|狐|dog|shiba|corgi|wolf|fox)/i.test(specHint)) return 'dog';
    if (/(鸟|鹅|鸭|鸡|鹰|凤|鸽|企鹅|bird|goose|duck|owl|phoenix|penguin)/i.test(specHint)) return 'bird';
    if (/(王|皇|帝|霸|主|噜噜|胖|圆|团|球|猪|熊|豚|大王|king|boss|lulu|chubby)/i.test(specHint)) return 'king_chubby';
    const bodyRotation = ['king_chubby', 'dragon', 'cat', 'dog', 'bunny', 'bird', 'frog', 'monkey', 'mech'];
    return bodyRotation[hashAbs % bodyRotation.length];
  }

  function extractCleanCharacterOrPetName(rawText, fallbackName = '星枢灵宠') {
    const fb = String(fallbackName || '星枢灵宠').trim() || '星枢灵宠';
    let s = String(rawText == null ? '' : rawText).trim();
    if (!s || s.startsWith('{') || s.startsWith('📦')) return fb;

    const quotedNamed = s.match(/(?:名叫|叫作|叫做|名字叫|名字是|起名叫|取名叫|名为|命名为|叫|named|called)\s*[「『"'“【（(]\s*([^」』"'”】）)\r\n]{1,18}?)\s*[」』"'”】）)]/i);
    if (quotedNamed && quotedNamed[1] && quotedNamed[1].trim()) {
      return quotedNamed[1].trim().slice(0, 18);
    }

    s = s.replace(/^(?:小绿|老墨|可可|鲁班|维克多|大鹅|林叔|守塔老爷爷|你好|嗨|哈喽|早安|在吗|请问一下|请问|麻烦你|拜托你|拜托)[，,、！!。\s]+/iu, '').trim();

    const clauses = s.split(/[，,。·:：;；!！?？\r\n]+/).map(c => c.trim()).filter(Boolean);
    if (clauses.length > 0) {
      const meaningful = clauses.find(c => !/^(?:你好|嗨|哈喽|请问|在吗|小绿|老墨|可可|麻烦|拜托|能不能|可以吗)$/iu.test(c));
      s = meaningful || clauses[0];
    }

    const leadConvCnRe = /^(?:请问|能不能帮我|可不可以帮我|能不能|可不可以|可以帮我|可以给我|可以|麻烦帮我|麻烦给我|麻烦|快帮我|先帮我|请帮我|请给我|我想要做|我想要捏|我想要画|我想要弄|我想要整|我想要|我想做|我想捏|我想画|我想弄|我想整|我想造|我想养|我想召唤|我想定制|我想生成|我要做|我要捏|我要弄|我要|想要做|想要捏|想要|想做|想捏|想画|想整|想弄|想造|帮我做|帮我捏|帮我画|帮我弄|帮我整|帮我生成|帮我召唤|帮我定制|帮我打造|给我做|给我捏|给我画|给我弄|给我整|给我来|给我召唤|给我定制|替我做|替我弄|替我|帮我|给我|我想|召唤|定制|打造|生成|锻造|制作|领养|孵化|捏造|快|先|请|求|来|整|弄|搞|做|捏|画|造|养|换|要)+\s*/u;
    const leadConvEnRe = /^(?:(?:please\s+)?(?:can\s+you\s+|could\s+you\s+)?(?:help\s+me\s+)?(?:i\s+want\s+to\s+(?:make|create|forge|build|get|have)|i\s+want|i'd\s+like\s+to\s+(?:make|create|get)|i'd\s+like|make\s+me|create\s+me|forge\s+me|build\s+me|draw\s+me|summon\s+me|make|create|forge|summon|customize|build|draw)\s+(?:a|an|the|one)?\s*)/i;
    const leadConvJaRe = /^(?:わたしは|僕は|俺は)?\s*(?:ちょっと|ぜひ)?\s*/u;
    const leadQuantRe = /^(?:一个|一只|一位|一条|一头|一尊|一架|一台|一套|一款|一名|一匹|一尾|个|只|位|条|头|尊|架|台|套|款|名|匹|尾)\s*/u;
    const leadAdjRe = /^(?:超帅的|超酷的|可爱的|软萌的|威风的|霸气的|会喷火的|会飞的|发光的|无敌的|厉害的|专属的|帅气的|呆萌的|奶凶的|赛博的|像素的|自己的|专属)\s*/u;
    const leadQuoteRe = /^[「『"'“‘【（(\[\s]+/u;
    const trailPunctModalRe = /(?:吧|呀|啊|呢|哦|噢|喔|嘛|呗|啦|哟|好吗|可以吗|行吗|好不好|行不行|好伐|谢谢|感谢|please|plz|~|～|[！!。，,？?…·、；;：:"'“”‘’「」『』（）()【】\[\]\s])+$/iu;
    const trailJaVerbRe = /(?:を作って(?:ください|ほしい|くれ)?|が欲しい(?:です)?|にしたい|を召喚して(?:ください)?)+$/u;
    const trailGenericRoleRe = /^(.{2,}?)(?:的)?(?:专属)?(?:角色|人物|灵宠|神宠|萌宠|宠物|形象|皮肤|外观|手办|跟宠|伙伴|character|avatar|pet|sprite)$/iu;

    for (let iter = 0; iter < 8; iter++) {
      const prev = s;
      s = s.replace(leadQuoteRe, '').trim();
      s = s.replace(leadConvEnRe, '').trim();
      s = s.replace(leadConvCnRe, '').trim();
      s = s.replace(leadConvJaRe, '').trim();
      s = s.replace(leadQuantRe, '').trim();
      if (s.length > 3) {
        s = s.replace(leadAdjRe, '').trim();
      }
      s = s.replace(trailPunctModalRe, '').trim();
      s = s.replace(trailJaVerbRe, '').trim();
      const roleMatch = s.match(trailGenericRoleRe);
      if (roleMatch && roleMatch[1] && roleMatch[1].trim().length >= 2) {
        s = roleMatch[1].trim();
      }
      s = s.replace(trailPunctModalRe, '').trim();
      if (s === prev) break;
    }

    if (!s) return fb;
    if (s.length >= 1 && s.length <= 18 && !/[{}<>]/.test(s)) {
      return s;
    }
    return s.replace(/[\s{}()[\]"'「」『』]/g, '').slice(0, 16) || fb;
  }

  function extractCleanPetName(rawPrompt, parsedJson, fallbackName) {
    if (parsedJson && typeof parsedJson.name === 'string' && parsedJson.name.trim()) {
      return extractCleanCharacterOrPetName(parsedJson.name.trim(), fallbackName);
    }
    return extractCleanCharacterOrPetName(rawPrompt, fallbackName);
  }

  function renderPixelSpecToDataUrls(palette, pixelFrames, scale = 8) {
    try {
      if (!palette || typeof palette !== 'object' || !Array.isArray(pixelFrames) || pixelFrames.length === 0) {
        return [];
      }
      if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
        return [];
      }
      const pxScale = Math.max(1, Math.min(16, Math.floor(Number(scale) || 8)));
      const size = 16 * pxScale;
      const canvas = document.createElement('canvas');
      if (!canvas || typeof canvas.getContext !== 'function' || typeof canvas.toDataURL !== 'function') {
        return [];
      }
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx || typeof ctx.fillRect !== 'function' || typeof ctx.clearRect !== 'function') {
        return [];
      }
      ctx.imageSmoothingEnabled = false;
      const urls = [];
      const frameCount = Math.min(2, pixelFrames.length);
      for (let f = 0; f < frameCount; f++) {
        const rows = normGrid16(pixelFrames[f]);
        ctx.clearRect(0, 0, size, size);
        for (let r = 0; r < 16; r++) {
          const line = rows[r];
          for (let c = 0; c < 16; c++) {
            const ch = line[c];
            if (!ch || ch === '.' || ch === ' ') continue;
            const hex = palette[ch];
            if (!hex) continue;
            ctx.fillStyle = hex;
            ctx.fillRect(c * pxScale, r * pxScale, pxScale, pxScale);
          }
        }
        const url = canvas.toDataURL('image/png');
        if (typeof url === 'string' && url.length > 32 && /^data:image\/png;base64,/i.test(url)) {
          urls.push(url);
        }
      }
      return urls;
    } catch (_) {
      return [];
    }
  }

  function synthesizeCompositionalPixelPet(promptOrCode, extraOpts) {
    const raw = String(promptOrCode || '').trim();
    const parsedJson = (extraOpts && extraOpts.bundleSpec && typeof extraOpts.bundleSpec === 'object')
      ? extraOpts.bundleSpec
      : extractJsonBlock(raw);
    const specHint = `${raw} ${(parsedJson && (parsedJson.species || parsedJson.name || '')) || ''}`.toLowerCase();

    // Check iconic character/code templates first so "我想要个终结者" / "钢铁侠" / "海绵宝宝" NEVER fall back to an animal cat!
    const iconicKey = typeof resolveCodePetArchetypeKey === 'function' ? resolveCodePetArchetypeKey(specHint) : '';
    const iconicTpl = (iconicKey && typeof getIconicTemplateSafe === 'function') ? getIconicTemplateSafe(iconicKey) : null;
    if (iconicTpl && !parsedJson) {
      const cleaned = extractCleanCharacterOrPetName(raw, iconicTpl.defaultNameZh);
      const dispName = (iconicKey === 'terminator' && /^(终结者|terminator|t-?800)$/i.test(cleaned))
        ? '终结者 T-800'
        : cleaned;
      const f0 = normGrid16(iconicTpl.rows0);
      const f1 = normGrid16(iconicTpl.rows1 || iconicTpl.rows0);
      const pal = Object.assign({}, iconicTpl.palette);
      const bal = balanceStatsGateway({ speed: 83, guard: 81, loot: 76 });
      const dataUrls = renderPixelSpecToDataUrls(pal, [f0, f1], 8);
      return {
        ok: true,
        compositional: true,
        source: 'oasis-iconic-template',
        id: 'pet_' + Date.now().toString(36) + '_' + iconicKey,
        name: dispName,
        species: iconicTpl.archetype || iconicKey,
        bodyArchetype: iconicTpl.archetype || iconicKey,
        overlays: [],
        paletteName: iconicKey,
        emoji: iconicTpl.emoji || '⚡',
        spriteKey: 'char_shiba',
        auraHex: iconicTpl.auraHex || '#38BDF8',
        speedStat: bal.speedStat,
        guardStat: bal.guardStat,
        lootStat: bal.lootStat,
        totalBudget: bal.totalBudget,
        raidBonusPct: bal.raidBonusPct,
        gooseDodgePct: bal.gooseDodgePct,
        gardenShieldPct: bal.gardenShieldPct,
        balanceAdjusted: bal.balanceAdjusted,
        rawStatNote: bal.rawStatNote,
        skillName: `${iconicTpl.emoji || '⚡'} ${iconicTpl.defaultTitleZh.split('·')[0].trim()}`,
        skillDesc: `${iconicTpl.defaultTitleZh} · 护园+${bal.gardenShieldPct}% · 串门采风+${bal.raidBonusPct}%！`,
        battleCry: iconicTpl.defaultBattleCry || `「${dispName}已就位，星光果圃安全系统全开！」`,
        promptPreview: raw.slice(0, 80) || dispName,
        followAllMaps: true,
        movementStyle: 'hero_hover',
        vfxStyle: 'laser_cape',
        idleLines: [
          `${iconicTpl.emoji || '⚡'} ${dispName}正在果园巡航警戒～`,
          `${iconicTpl.emoji || '⚡'} ${dispName}：${iconicTpl.defaultBattleCry || '星光守护全功率运转！'}`,
        ],
        stealLine: `「${dispName}突袭切磋，星光采风凯旋！」`,
        bundleSourceName: '',
        palette: pal,
        pixelFrames: [f0, f1],
        spriteDataUrls: dataUrls,
      };
    }

    let hash = 2166136261;
    const seedStr = raw || '噜噜大王';
    for (let i = 0; i < seedStr.length; i++) {
      hash ^= seedStr.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const h = Math.abs(hash | 0);

    const bodyKey = resolveCompositionalBodyKey(specHint, h);
    const bodyDef = COMPOSITIONAL_BODIES[bodyKey] || COMPOSITIONAL_BODIES.king_chubby;
    const palDef = resolvePromptPalette(specHint, h);

    const overlaysApplied = [];
    const wantsCrown = bodyKey === 'king_chubby' || /(王|皇|帝|冠|圣|霸|主|尊|噜噜|king|royal|crown|boss)/i.test(specHint);
    const wantsWings = /(翼|翅|飞|天使|精灵|超人|披风|羽|天马|wing|angel|fly|super)/i.test(specHint);
    const wantsHorns = !wantsCrown && (/(角|魔|牛|恶魔|鬼|麟|独角|horn|demon|bull)/i.test(specHint));
    const wantsSword = /(剑|刀|侠|武|战|骑|棒|杖|金箍|勇者|刺客|sword|blade|knight|hero|wukong|悟空|大圣)/i.test(specHint);

    let frame0 = normGrid16(bodyDef.frames[0]);
    let frame1 = normGrid16(bodyDef.frames[1]);

    if (wantsWings) {
      frame0 = layerOverlay16(frame0, COMPOSITIONAL_OVERLAYS.wings[0]);
      frame1 = layerOverlay16(frame1, COMPOSITIONAL_OVERLAYS.wings[1]);
      overlaysApplied.push('wings');
    }
    if (wantsHorns) {
      frame0 = layerOverlay16(frame0, COMPOSITIONAL_OVERLAYS.horns[0]);
      frame1 = layerOverlay16(frame1, COMPOSITIONAL_OVERLAYS.horns[1]);
      overlaysApplied.push('horns');
    }
    if (wantsCrown) {
      frame0 = layerOverlay16(frame0, COMPOSITIONAL_OVERLAYS.crown[0]);
      frame1 = layerOverlay16(frame1, COMPOSITIONAL_OVERLAYS.crown[1]);
      overlaysApplied.push('crown');
    }
    if (wantsSword) {
      frame0 = layerOverlay16(frame0, COMPOSITIONAL_OVERLAYS.sword[0]);
      frame1 = layerOverlay16(frame1, COMPOSITIONAL_OVERLAYS.sword[1]);
      overlaysApplied.push('sword');
    }

    const palette = {
      K: '#1c140e',
      W: '#ffffff',
      B: palDef.B,
      D: palDef.D,
      L: palDef.L,
      A: palDef.A,
      G: palDef.G,
      R: palDef.R,
      C: palDef.C,
    };

    const customName = extractCleanPetName(raw, parsedJson, bodyDef.defaultName);
    const statLean = {
      speed: 75 + (h % 12),
      guard: 78 + ((h >> 3) % 10),
      loot: 76 + ((h >> 6) % 11),
    };
    const statInput = (parsedJson && (parsedJson.stats || parsedJson.speed !== undefined || parsedJson.speedStat !== undefined || parsedJson.guard !== undefined || parsedJson.loot !== undefined))
      ? parsedJson
      : statLean;
    const bal = balanceStatsGateway(statInput);

    const emoji = (parsedJson && parsedJson.emoji)
      ? String(parsedJson.emoji).slice(0, 8)
      : (wantsCrown && bodyKey === 'king_chubby')
      ? '👑'
      : bodyDef.emoji;

    const skillName = (parsedJson && (parsedJson.skillName || (parsedJson.skill && parsedJson.skill.name)))
      ? String(parsedJson.skillName || parsedJson.skill.name).slice(0, 24)
      : wantsCrown && bodyKey === 'king_chubby'
      ? `👑 ${customName.slice(0, 5)}王冠震田术`
      : wantsSword
      ? `⚔️ 星芒护田剑阵`
      : wantsWings
      ? `🪽 流光羽翼巡田闪`
      : bodyDef.defaultSkill;

    const battleCry = (parsedJson && (parsedJson.battleCry || parsedJson.cry))
      ? String(parsedJson.battleCry || parsedJson.cry).slice(0, 48)
      : wantsCrown
      ? `「站住！这片菜园归本王${customName}罩着，星光一颗别想少！」`
      : bodyDef.defaultCry;

    const skillDesc = (parsedJson && parsedJson.skillDesc)
      ? String(parsedJson.skillDesc).slice(0, 120)
      : `专属像素部件合成（${bodyKey}${overlaysApplied.length ? '+' + overlaysApplied.join('+') : ''} · ${palDef.name}）· 护园+${bal.gardenShieldPct}% · 串门采风+${bal.raidBonusPct}%！`;

    return {
      ok: true,
      compositional: true,
      source: 'oasis-compositional-forge',
      id: 'pet_' + Date.now().toString(36) + '_' + (h % 997).toString(36),
      name: customName,
      species: bodyDef.species,
      bodyArchetype: bodyKey,
      overlays: overlaysApplied,
      paletteName: palDef.name,
      emoji,
      spriteKey: bodyDef.spriteKey,
      auraHex: (parsedJson && /^#[0-9a-f]{6}$/i.test(parsedJson.auraHex || parsedJson.color || ''))
        ? (parsedJson.auraHex || parsedJson.color)
        : palDef.auraHex,
      speedStat: bal.speedStat,
      guardStat: bal.guardStat,
      lootStat: bal.lootStat,
      totalBudget: bal.totalBudget,
      raidBonusPct: bal.raidBonusPct,
      gooseDodgePct: bal.gooseDodgePct,
      gardenShieldPct: bal.gardenShieldPct,
      balanceAdjusted: bal.balanceAdjusted,
      rawStatNote: bal.rawStatNote,
      skillName,
      skillDesc,
      battleCry,
      promptPreview: raw.slice(0, 80) || customName,
      followAllMaps: true,
      movementStyle: bodyDef.movementStyle,
      vfxStyle: bodyDef.vfxStyle,
      idleLines: [
        `${emoji} ${customName}正在菜园田埂间精神抖擞巡逻～`,
        `${emoji} ${customName}摇了摇身子：今天守护星光稳稳当当！`,
      ],
      stealLine: `「嘿嘿，${customName}出马，借两颗甜星光尝尝鲜～」`,
      bundleSourceName: '',
      palette,
      pixelFrames: [frame0, frame1],
      spriteDataUrls: renderPixelSpecToDataUrls(palette, [frame0, frame1], 8),
    };
  }

  async function callServerPixelPetForge(promptText, peerId, deptName) {
    if (global.__DIORAMA_SKIP_REMOTE_AI__ === true || typeof fetch !== 'function') {
      return null;
    }
    const loc = (typeof window !== 'undefined' && window.location) ? window.location : null;
    if (loc && loc.protocol === 'file:') return null;
    const lc = (typeof window !== 'undefined' && window.OasisModules && window.OasisModules.LiveCoop)
      ? window.OasisModules.LiveCoop
      : null;
    if (lc && typeof lc.canUseBackendApi === 'function' && !lc.canUseBackendApi()) return null;
    const forgeUrl = (lc && typeof lc.buildApiUrl === 'function')
      ? lc.buildApiUrl('/api/oasis/forge_pixel_pet')
      : '/api/oasis/forge_pixel_pet';

    const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = setTimeout(() => {
      if (ac) {
        try { ac.abort('timeout'); } catch (_) {}
      }
    }, 4200);
    if (timer && typeof timer.unref === 'function') timer.unref();

    try {
      const resp = await fetch(forgeUrl, {
        method: 'POST',
        signal: ac ? ac.signal : undefined,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: String(promptText || '').slice(0, 400),
          peerId: String(peerId || ''),
          deptName: String(deptName || ''),
        }),
      });
      clearTimeout(timer);
      if (!resp || !resp.ok) return null;
      const json = await resp.json();
      if (!json || json.ok === false) return null;
      return json.pet && typeof json.pet === 'object' ? json.pet : json;
    } catch (_) {
      clearTimeout(timer);
      return null;
    }
  }
  function localForgeAiPet(payload) {
    const raw = String((payload && payload.promptOrCode) || '').trim();
    const bundleSpec = (payload && payload.bundleSpec && typeof payload.bundleSpec === 'object') ? payload.bundleSpec : null;
    if (bundleSpec && (
      (Array.isArray(bundleSpec.pixelFrames) && bundleSpec.pixelFrames.length > 0) ||
      (Array.isArray(bundleSpec.spriteDataUrls) && bundleSpec.spriteDataUrls.length > 0)
    )) {
      const compBase = synthesizeCompositionalPixelPet(raw || bundleSpec.name || '专属灵宠', payload);
      return Object.assign({}, compBase, {
        source: 'pet-bundle-sandbox',
        name: bundleSpec.name ? String(bundleSpec.name).slice(0, 18) : compBase.name,
        species: bundleSpec.species ? String(bundleSpec.species).slice(0, 24) : compBase.species,
        emoji: bundleSpec.emoji ? String(bundleSpec.emoji).slice(0, 8) : compBase.emoji,
        spriteKey: bundleSpec.spriteKey ? String(bundleSpec.spriteKey).slice(0, 32) : compBase.spriteKey,
        bundleSourceName: bundleSpec.bundleSourceName || '',
        palette: bundleSpec.palette || compBase.palette,
        pixelFrames: Array.isArray(bundleSpec.pixelFrames) && bundleSpec.pixelFrames.length > 0 ? bundleSpec.pixelFrames : compBase.pixelFrames,
        spriteDataUrls: Array.isArray(bundleSpec.spriteDataUrls) ? bundleSpec.spriteDataUrls : [],
      });
    }
    return synthesizeCompositionalPixelPet(raw, payload);
  }

  async function forgeCustomAiPet(payloadOrPrompt, maybeOpts) {
    const payload = typeof payloadOrPrompt === 'string'
      ? Object.assign({}, maybeOpts || {}, { promptOrCode: payloadOrPrompt })
      : (payloadOrPrompt || {});
    const rawPrompt = String((payload && (payload.promptOrCode || payload.prompt || payload.promptText)) || '').trim();
    const fallback = localForgeAiPet(payload);

    // Preserve uploaded Pet Bundles (.zip / .json) deterministically
    if (payload && payload.bundleSpec && (
      (Array.isArray(payload.bundleSpec.pixelFrames) && payload.bundleSpec.pixelFrames.length > 0) ||
      (Array.isArray(payload.bundleSpec.spriteDataUrls) && payload.bundleSpec.spriteDataUrls.length > 0)
    )) {
      return fallback;
    }

    // 1. First call `POST /api/oasis/forge_pixel_pet` (`{ prompt, peerId }`) when live server is reachable
    const liveCoop = global.OasisModules && global.OasisModules.LiveCoop;
    const peerId = (payload && payload.peerId) ||
      (liveCoop && typeof liveCoop.getMyPeerId === 'function' ? liveCoop.getMyPeerId() : '') ||
      (global.DioramaState && global.DioramaState.state && global.DioramaState.state.employee && global.DioramaState.state.employee.id) ||
      'local_peer';
    const apiPet = await callServerPixelPetForge(rawPrompt, peerId, payload && payload.deptName);
    if (apiPet && typeof apiPet === 'object') {
      const hasValidFrames = Array.isArray(apiPet.pixelFrames) && apiPet.pixelFrames.length >= 1 &&
        Array.isArray(apiPet.pixelFrames[0]) && apiPet.pixelFrames[0].length === 16;
      const bal = balanceStatsGateway({
        speedStat: apiPet.speedStat ?? fallback.speedStat,
        guardStat: apiPet.guardStat ?? fallback.guardStat,
        lootStat: apiPet.lootStat ?? fallback.lootStat,
      });
      const usePal = (apiPet.palette && typeof apiPet.palette === 'object') ? apiPet.palette : fallback.palette;
      const useFrames = hasValidFrames ? apiPet.pixelFrames : fallback.pixelFrames;
      return Object.assign({}, fallback, apiPet, {
        ok: true,
        compositional: true,
        source: 'oasis-pixel-forge-api',
        id: String(apiPet.id || fallback.id),
        name: extractCleanCharacterOrPetName(apiPet.name || rawPrompt, fallback.name).slice(0, 18),
        species: String(apiPet.species || fallback.species).slice(0, 24),
        emoji: String(apiPet.emoji || fallback.emoji).slice(0, 8),
        auraHex: /^#[0-9a-f]{6}$/i.test(String(apiPet.auraHex || '')) ? apiPet.auraHex : fallback.auraHex,
        speedStat: bal.speedStat,
        guardStat: bal.guardStat,
        lootStat: bal.lootStat,
        totalBudget: bal.totalBudget,
        raidBonusPct: bal.raidBonusPct,
        gooseDodgePct: bal.gooseDodgePct,
        gardenShieldPct: bal.gardenShieldPct,
        palette: usePal,
        pixelFrames: useFrames,
        spriteDataUrls: renderPixelSpecToDataUrls(usePal, useFrames, 8),
      });
    }

    // 2. Enrich flavor text (and optional custom pixel grid) via gpt-6.2-sol while preserving iconic character templates!
    const cleanTargetName = extractCleanCharacterOrPetName(rawPrompt, fallback.name);
    const sys = [
      '你是菜园【🔥 AI 灵宠炼金炉】的造物主（基于 gpt-6.2-sol）。',
      '请根据同事输入的创意角色/灵宠提示词，为这只专属灵宠生成干净的角色名字（绝不能带“我想要个/帮我做个”等口语前缀！）、技能名、效果描述与招牌台词。',
      '数值采用240点均衡制（speedStat + guardStat + lootStat = 240，单项72~88）。',
      '只输出合法 JSON：{"name":"角色/灵宠名(<=12字)","auraHex":"#facc15","speedStat":82,"guardStat":80,"lootStat":78,"skillName":"专属技能名(<=12字)","skillDesc":"守护与跨部门串门效果(<=55字)","battleCry":"招牌登场口号(<=32字)"}',
    ].join('\n');
    const usr = JSON.stringify({
      deptName: (payload && payload.deptName) || '本部门菜园',
      roleId: (payload && payload.roleId) || 'product_builder',
      targetCharacter: cleanTargetName,
      promptOrCode: rawPrompt.slice(0, 400),
    });

    const remote = await callGatewayJson(sys, usr, REQUEST_TIMEOUT_MS, { maxTokens: 320 });
    if (remote && remote.ok && remote.data) {
      const d = remote.data;
      const bal = balanceStatsGateway({
        speedStat: d.speedStat ?? fallback.speedStat,
        guardStat: d.guardStat ?? fallback.guardStat,
        lootStat: d.lootStat ?? fallback.lootStat,
      });
      const resolvedName = extractCleanCharacterOrPetName(d.name || cleanTargetName, fallback.name).slice(0, 18);
      return Object.assign({}, fallback, {
        ok: true,
        compositional: true,
        source: (hasPopModelSdk() ? 'popsdk:' : 'gateway:') + (remote.modelUsed || DEFAULT_MODEL),
        modelUsed: remote.modelUsed || DEFAULT_MODEL,
        id: 'pet_' + Date.now().toString(36),
        name: fallback.source === 'oasis-iconic-template' ? fallback.name : resolvedName,
        auraHex: /^#[0-9a-f]{6}$/i.test(String(d.auraHex || '')) ? d.auraHex : fallback.auraHex,
        speedStat: bal.speedStat,
        guardStat: bal.guardStat,
        lootStat: bal.lootStat,
        totalBudget: bal.totalBudget,
        raidBonusPct: bal.raidBonusPct,
        gooseDodgePct: bal.gooseDodgePct,
        gardenShieldPct: bal.gardenShieldPct,
        balanceAdjusted: Boolean(fallback.balanceAdjusted || bal.balanceAdjusted),
        rawStatNote: fallback.balanceAdjusted ? fallback.rawStatNote : bal.rawStatNote,
        skillName: String(d.skillName || fallback.skillName).slice(0, 24),
        skillDesc: String(d.skillDesc || fallback.skillDesc).slice(0, 120),
        battleCry: String(d.battleCry || fallback.battleCry).slice(0, 56),
        spriteDataUrls: (fallback.spriteDataUrls && fallback.spriteDataUrls.length)
          ? fallback.spriteDataUrls
          : renderPixelSpecToDataUrls(fallback.palette, fallback.pixelFrames, 8),
      });
    }
    return fallback;
  }

  // =========================================================================
  // 5. Plain-Language Wild AI Boss Stories & Team Rescue Idea Coach
  // =========================================================================
  const WILD_BOSS_SCENARIOS = Object.freeze([
    Object.freeze({
      id: 'CASE-01 · 1分钱礼包乌龙',
      bossName: '👾 乱报1分钱礼包的迷糊促销AI',
      source: '📢 真实业务小插曲：海外大促活动现场（全员秒懂大白话版）',
      scenario: '海外大促活动正热闹，促销 AI 助手遇到网络一卡没查到价格表，竟顺嘴乱报「1分钱买走全年豪华大礼包」！请三个角色的同事各出个大白话主意救场吧！',
      roleIdeas: Object.freeze({
        biz_driver: '设好促销底价红线，低于底价的口头报价一律不生效，并自动补发一张小额心意券安抚用户',
        prod_builder: '网一卡查不到价格时，让 AI 礼貌改口说「正在为您核对最新优惠价，请稍等几秒」，绝不瞎猜数字',
        architect: '发消息前加一道格式与价格表自动核对，只要数字对不上标准价目表就立刻切回标准价',
      }),
    }),
    Object.freeze({
      id: 'CASE-02 · 免单赔500美金乌龙',
      bossName: '👾 半夜乱许诺赔款的糊涂客服AI',
      source: '📢 真实业务小插曲：海外夜间客服值班室（全员秒懂大白话版）',
      scenario: '海外客服 AI 机器人半夜胡乱承诺给用户「全额免单再赔 500 美金」，原因是查不到退款规则文档就开始瞎编了！请三个角色的同事各出个大白话主意救场！',
      roleIdeas: Object.freeze({
        biz_driver: '定死自动赔付上限红线，超过 10 美金的退款承诺必须转真人客服第二天一早确认',
        prod_builder: '查不到退款文档时，直接弹窗请用户留下订单号并提示「专员明早第一时间为您核实处理」',
        architect: '给回复加上敏感金额拦截锁，凡是没翻到官方规则原文的金额承诺一律拦下重答',
      }),
    }),
    Object.freeze({
      id: 'CASE-03 · 凌晨三点弹窗乌龙',
      bossName: '👾 算反时区半夜扰民的催券AI',
      source: '📢 真实业务小插曲：跨国节庆发券助手（全员秒懂大白话版）',
      scenario: '多国活动提醒 AI 把海外时区算反了，凌晨三点给正在熟睡的用户连发三条「快起来抢早鸟券」弹窗！请三个角色的同事各出个大白话主意救场！',
      roleIdeas: Object.freeze({
        biz_driver: '立下当地晚九点到早九点免打扰铁律，夜间消息一律攒到早上十点温和汇总发送',
        prod_builder: '发通知前在界面预览上醒目展示「收件人当地时间」，半夜时段自动亮黄灯暂停发送',
        architect: '底层统一绑定收件人所在城市当地时钟核对，只要落在睡眠时段就自动排队延后',
      }),
    }),
  ]);

  function getWildBossScenarios() {
    return WILD_BOSS_SCENARIOS.map(s => ({
      ...s,
      roleIdeas: { ...s.roleIdeas },
    }));
  }

  async function evaluateBossFixIdea(payload) {
    const idea = String((payload && (payload.fixNote || payload.idea)) || '').trim();
    const roleId = String((payload && payload.roleId) || 'prod_builder');
    const scenarioObj = WILD_BOSS_SCENARIOS[0];
    const fallbackPraise = idea
      ? `👏 大白话好主意！「${idea.slice(0, 60)}」既接地气又能稳稳防住 AI 再犯迷糊！`
      : `💡 推荐救场妙招：${scenarioObj.roleIdeas[roleId] || scenarioObj.roleIdeas.prod_builder}`;

    if (!idea) {
      return { ok: true, source: 'oasis-domain-engine', comment: fallbackPraise, suggestedIdea: scenarioObj.roleIdeas[roleId] || scenarioObj.roleIdeas.prod_builder };
    }
    const sys = [
      '你是绿洲办公大厅里亲切幽默的小队救场教练。',
      '同事刚针对「AI 业务翻车小插曲」用大白话提了一条救场主意。请用一两句通俗温暖的大白话夸夸这条主意妙在哪，严禁使用晦涩英文缩写或职级字眼。',
      '只输出合法 JSON：{"comment":"大白话点评(<=65字)"}',
    ].join('\n');
    const remote = await callGatewayJson(sys, JSON.stringify({ roleId, idea: idea.slice(0, 200) }), 8000);
    if (remote && remote.ok && remote.data && remote.data.comment) {
      return {
        ok: true,
        source: 'gateway:' + (remote.modelUsed || DEFAULT_MODEL),
        comment: sanitizeBadgeCopy(remote.data.comment, fallbackPraise).slice(0, 100),
      };
    }
    return { ok: true, source: 'oasis-domain-engine', comment: fallbackPraise };
  }

  // =========================================================================
  // 6. Universal Live AI NPC & Cameo Persona Dialogue (`chatWithPersona`)
  // =========================================================================
  const NPC_PERSONA_OFFLINE_PROFILES = Object.freeze({
    xiaodu: Object.freeze({
      zh: {
        greet: '汪呜🐾！我是大厅向导小绿！不管是去右侧【🎰 星光祈愿抽卡大厅】抽传说时装、去四国后花园发匿名朋友圈，还是逛 11 部门 Skill 基地，喊我一声马上摇尾巴领路！',
        tired: '汪～辛苦啦！把小绿毛茸茸的脑袋借你rua两下回血✨ 要不要先去后花园听听唱片机，或者找守塔老爷爷匿名聊两句放松一下？',
        food: '汪汪！提到好吃的耳朵瞬间竖起来啦🍖！今天茶水间的少甜冰拉茶配咖椰吐司超香，干完手头活儿快去犒劳自己！',
        gacha: '汪！往工区最右边走就能迈进【🎰 星光祈愿抽卡大厅】啦！不仅有六翼圣辉、御剑剑仙传说穿搭，抽到「📜 传说级宠物自制券」还能上传源码召唤 SR/SSR 专属神宠哦！',
        default: '汪汪🐶！小绿记在小本本上啦～在绿洲全站纯匿名零压力，想逛哪座展馆、去庭院看动漫彩蛋放大招，随时拍拍我！',
      },
      en: {
        greet: 'Woof🐾! Xiaodu at your service! Whether you want to visit the Starlight Gacha Hall on the right, post anonymous Courtyard Moments, or tour the 11 Skill Bases, just follow my wagging tail!',
        tired: 'Aww, hang in there✨! Give Xiaodu a pat to recharge, or take a breather in the Scenic Courtyard with the multiplayer gramophone!',
        food: 'Woof! Did someone say snacks🍖? Iced Teh-C and kaya toast at the pantry are top-tier afternoon fuel!',
        gacha: 'Walk right from the Office Hub to enter the Starlight Gacha Hall🎰! Pull Legendary SSR winged outfits or use a Legendary Pet DIY Ticket to forge SR/SSR pets from source code!',
        default: 'Woof🐶! Got it! Everything in Oasis is 100% anonymous and cozy — tell me anytime if you want me to lead the way!',
      },
      ja: {
        greet: 'ワン🐾！案内犬のシャオドゥだよ！右側の「星光ガチャ聖殿」や四国の裏庭モーメンツ、11部門スキル基地まで、尻尾を振って案内するよ！',
        tired: 'ワン～お疲れさま✨！シャオドゥの頭をなでてひと休みしてね。裏庭の蓄音機で音楽を聴くのもおすすめだよ！',
        food: 'ワンワン🍖！美味しいものの話！？休憩コーナーのアイスラテとカヤトーストで午後も元気にいこう～！',
        gacha: 'オフィスの右端から「🎰 星光ガチャ聖殿」に入れるよ！SSR伝説衣装や「伝説級ペット自作券」でコードからSR/SSR霊寵を召喚しよう！',
        default: 'ワン🐶！いつでも気軽に話しかけてね。オアシスは完全匿名で安心、どこへでも案内するよ～！',
      },
    }),
    merchant: Object.freeze({
      zh: {
        greet: '嘿🐪！老墨我的驼铃一响，全司 11 部门的好工具和建材全在这儿互通有无！今天想淘套省时 Skill，还是拿富余绿叶换紫水晶？',
        skill: '好眼光📦！真正顶用的实战秘籍就讲究两点：真能省时间、遇到异常有防呆兜底。挑中哪套直接一键复用回工位！',
        default: '哈哈，老墨走南闯北最佩服会偷懒省力气的聪明人🐪！常来作品集市转转，每日首传原创好工具还有星光入账嘞！',
      },
      en: {
        greet: 'Hey friend🐪! Boss Mo’s caravan links all 11 department Skill bases! Looking to grab a time-saving Skill or barter extra materials today?',
        skill: 'Sharp eye📦! The best Skills save real hours and include solid error fallbacks — copy any favorite straight to your desk!',
        default: 'Haha, Boss Mo loves clever builders who automate the boring stuff🐪! Swing by the bazaar anytime to swap materials or share Original Skills!',
      },
      ja: {
        greet: 'よっ🐪！店主モウのキャラバンは全11部門のスキル基地をつないでるぞ！便利なスキル探しかな、それとも素材交換かい？',
        skill: 'いい目をしてるね📦！本当に役立つスキルは時短効果とエラー対策がバッチリだ。気に入ったらすぐ持ち帰ってくれ！',
        default: 'ハハッ、賢く効率化する仲間は大歓迎さ🐪！オリジナルスキルの共有でもスターライトが貯まるからいつでも寄ってくれ！',
      },
    }),
    coco: Object.freeze({
      zh: {
        greet: '嗨呀🐰✨！穿搭主理人可可随时在线！今天想试幸运色潮搭，还是去隔壁抽卡大厅冲一套带流光羽翼与飞剑特效的传说级 SSR 礼装？',
        gacha: '哇你问到点子上啦👑！【苍穹星神·六翼圣辉】和【九天剑仙·御剑流光】走在工区自带满屏光效，回头率百分百！',
        default: '时尚秘诀就是穿让自己心情发光的衣服🎀！换好新造型别忘了拉搭子拍张拍立得，去后花园匿名朋友圈晒一晒呀～',
      },
      en: {
        greet: 'Hiya🐰✨! Stylist Coco here! Ready to try today’s lucky palette, or aiming for a 6-wing Legendary SSR couture set at the Gacha Hall?',
        gacha: 'Ooh, great taste👑! The Seraphic Six-Wing and Sword-Immortal SSR outfits glow right on the map — total head-turners!',
        default: 'Style rule #1: wear whatever sparks joy🎀! Snap a lookbook photo after dressing up!',
      },
      ja: {
        greet: 'やっほー🐰✨！スタイリストのココだよ！今日のラッキーカラーコーデにする？それともガチャ聖殿の六翼SSR伝説衣装を狙っちゃう？',
        gacha: 'センス抜群だね👑！六翼の聖輝ドレスや御剣流光コーデはマップ上でもオーラ全開で注目度ナンバーワンだよ！',
        default: 'おしゃれの秘訣は気分が上がる一着を選ぶこと🎀！着替えたらぜひ記念スナップも撮ってみてね～！',
      },
    }),
    luban: Object.freeze({
      zh: {
        greet: '嘿咻🛠️！水獭匠师鲁班正拿着鲁班尺量地基呢！木头绿叶攒够了尽管交给我，保证把咱部门基地盖得既敞亮又高产！',
        default: '稳扎稳打才出细活📐！工坊升满级再配上一只高等级看家灵宠，就算只有 C 级升到 3 级也能把串门偷菜的 1 级 SR 对手稳稳拦在门外！',
      },
      en: {
        greet: 'Heave-ho🛠️! Master Otter Luban here with blueprints ready! Bring timber and leaves anytime to upgrade your Skill Base!',
        default: 'Solid foundations pay off📐! Upgrade your workshops and train your pet — even a Lv.3 C-rank pet can outmuscle a Lv.1 SR raider!',
      },
      ja: {
        greet: 'よいしょっと🛠️！カワウソ棟梁のルバンにお任せあれ！木材と葉っぱが集まったらいつでも工房をグレードアップするぞ！',
        default: '基礎が大事だからな📐！工房と霊寵をしっかり育てれば、Lv.3のCランクでもLv.1のSR相手に負けない頼もしさになるぞ！',
      },
    }),
    gallery_curator: Object.freeze({
      zh: {
        greet: '🦊 维克多轻推单片眼镜微笑致意：「欢迎莅临 GPD Top Skill 殿堂。北侧三大拱门分别通往技术架构、产品创造与业务增长展馆，请随意品鉴。」',
        default: '🦊「真正值得典藏的范式，从不堆砌晦涩术语，而是让不同团队拿回工位五分钟就能跑通见效。你看中哪座展台的作品了？」',
      },
      en: {
        greet: '🦊 Curator Victor adjusts his monocle: "Welcome to the GPD Top Skills Rotunda. Our three north archways lead to Architecture, Product, and Growth — enjoy the collection."',
        default: '🦊 "A true masterpiece needs zero jargon — any teammate should be able to adopt it in five minutes. Which exhibit caught your eye?"',
      },
      ja: {
        greet: '🦊 案内員ビクターが片眼鏡を整えて微笑む：「GPD トップスキル殿堂へようこそ。北の三つのアーチは技術・プロダクト・グロース館へ続いています。」',
        default: '🦊「真の名作とは、難しい専門用語ではなく、誰でも5分で現場に活かせる実用性に宿るものです。気になる展示はありましたか？」',
      },
    }),
    neighbor_goose: Object.freeze({
      zh: {
        greet: '嘎嘎——！！🦢 脖子一伸两米高！来我们兄弟部门花园串门采风可以，想顺田里的 Skill 可得先问问本鹅和守园灵宠答不答应！（小声：除非趁灵宠打盹💤……）',
        default: '嘎嘎嘎🦢！算你有礼貌！去展台抄走好用的实战秘籍我不拦着，但敢正面硬闯警戒圈，小心被守园灵宠打掉 8 点星光嘎！',
      },
      en: {
        greet: 'HONK—!!🦢 Neck extended to maximum alert! Welcome to our Neighbor Skill Base — admire the exhibits freely, or test your pet against our Guardian!(Psst: unless it’s napping💤...)',
        default: 'Honk honk🦢! Polite visitors are welcome! Just watch out when raiding Skill plots while our Guardian Pet is on alert — losing costs 8 Starlight!',
      },
      ja: {
        greet: 'ガーガーッ！！🦢 首を伸ばして厳重警戒中だぞ！隣部門スキル基地の見学は大歓迎だが、畑のスキルを狙うなら守護霊寵との勝負だ！（ヒソヒソ：居眠り中💤ならチャンスかも…）',
        default: 'ガァガァ🦢！礼儀正しいお客さんだな！警戒中の霊寵に負けるとスターライトを8落としてしまうから、しっかりレベルを上げて挑むんだぞ！',
      },
    }),
    coworker: Object.freeze({
      zh: {
        greet: '嗨搭子🧋！刚把今天头顶状态挂好，在工位坐着敲代码顺畅多啦～忙完这阵要不要一起溜去后花园点首歌？',
        tired: '太懂了抱抱你☕！先站起来接杯冰美式歇五分钟，长会能改异步三行卡就别硬熬，今晚咱们必须准点收工！',
        default: '哈哈跟你聊两句瞬间清醒多啦✨！听说右边新开了星光抽卡大厅，等会儿休息咱们一起去试试手气抽传说皮肤！',
      },
      en: {
        greet: 'Hey desk buddy🧋! Just updated my status and settled into my chair — wanna check out the courtyard gramophone after this sprint?',
        tired: 'Totally feel you☕! Stretch your shoulders and grab an iced latte — let’s keep syncs async and wrap up on time tonight!',
        default: 'Haha chatting with you always brightens the afternoon✨! Let’s check out the new Gacha Hall on the right side of the hub later!',
      },
      ja: {
        greet: 'やっほー🧋！今日のステータスを設定して席に着いたところだよ～ひと段落したら裏庭の蓄音機で曲をかけに行かない？',
        tired: 'わかる～お疲れさま☕！少し背伸びしてアイスコーヒーでも飲もうよ。今日も定時でスッキリ上がろうね！',
        default: 'ハハッ、話してたら元気出てきた✨！オフィスの右側に新しいガチャ聖殿ができたみたいだから、あとで見に行こうよ！',
      },
    }),
    custom_pet: Object.freeze({
      zh: {
        sasuke: '⚡「哼……既然是你用源码将我召唤至此，这片果圃与你的后背就由我的写轮眼与千鸟雷光一并守护。想去隔壁切磋随时下令。」',
        greet: '🐾✨ 主人主人！我正在田埂边精神抖擞热身呢！多喂我攒点经验升升级，就算遇到高稀有度对手我也能赢给你看！',
        default: '⚡ 收到指令！我的技能回路已经和你的代码完美共鸣啦，不管是看家护菜还是去隔壁基地切磋都稳稳当当！',
      },
      en: {
        sasuke: '⚡ "Hmph... Since your source code summoned me here, my Sharingan and Chidori lightning will guard both your garden and your back."',
        greet: '🐾✨ Master! Warming up by the garden plots! Help me level up and I’ll defeat even higher-rarity rivals for you!',
        default: '⚡ Roger that! My skill circuits are resonating with your code — ready to guard home base or duel neighbor pets anytime!',
      },
      ja: {
        sasuke: '⚡「フン……お前のソースコードで召喚されたからには、この農園もお前の背中も、俺の写輪眼と千鳥の雷光で守り抜いてやる。」',
        greet: '🐾✨ マスター！畑のそばでバッチリ準備運動中だよ！レベルを上げてくれれば格上レア度の相手にも絶対勝ってみせるよ！',
        default: '⚡ 了解！コードの力とスキル回路がしっかり共鳴してるよ。拠点の護衛も隣部門での対決も任せて！',
      },
    }),
    bp_elder: Object.freeze({
      zh: {
        greet: '🕯️ 老智者温和地推了推圆框眼镜：「安心坐吧孩子。在这座神殿里，全站免填姓名工号，连我也完全不知道你是谁，有什么委屈或卡点慢慢说。」',
        default: '🕯️「我都认真记下啦。工作节奏或协作摩擦从来不是你一个人的责任，照顾好自己的心情最重要，这边会匿名温和跟进的。」',
      },
      en: {
        greet: '🕯️ The wise hooded elder adjusts his spectacles warmly: "Take a seat, friend. Everything here is 100% anonymous — I never know who you are. Share whatever is on your mind."',
        default: '🕯️ "I hear you clearly. Workload hurdles are never yours to carry alone — take a warm breath while we follow up gently in complete anonymity."',
      },
      ja: {
        greet: '🕯️ 眼鏡をかけた温厚な長老が優しく微笑む：「安心して座りなさい。ここは氏名も社員番号も不要、私にもあなたが誰か一切分かりませんよ。」',
        default: '🕯️「しっかり受け止めましたよ。一人で抱え込まず、まずは自分の心を大切にしてくださいね。匿名のまま丁寧にフォローします。」',
      },
    }),
  });

  function resolvePersonaProfileKey(npcId, npcName, personaPrompt) {
    const combined = `${npcId || ''} ${npcName || ''} ${personaPrompt || ''}`.toLowerCase();
    if (/xiaodu|pet_guide|小绿|向导|案内犬/.test(combined)) return 'xiaodu';
    if (/merchant|bazaar|老墨|商人|モウ/.test(combined)) return 'merchant';
    if (/coco|stylist|可可|穿搭|ココ/.test(combined)) return 'coco';
    if (/luban|carpenter|鲁班|水獭匠师|ルバン/.test(combined)) return 'luban';
    if (/curator|victor|gallery|维克多|鉴赏官|ビクター/.test(combined)) return 'gallery_curator';
    if (/goose|大鹅|看门鹅|迎宾鹅|ガチョウ/.test(combined)) return 'neighbor_goose';
    if (/elder|bp|lighthouse|老爷爷|智者|疗愈/.test(combined)) return 'bp_elder';
    if (/pet_|custom_pet|ai_pet|灵宠|神宠|佐助|带土|阿尼亚|阿尼娅|宇智波|sasuke|obito|anya|uchiha/.test(combined)) return 'custom_pet';
    if (/coworker|cw_|desk_|同事|搭子|好友/.test(combined)) return 'coworker';
    return '';
  }

  function generatePersonaOfflineFallback({ npcId, npcName, personaPrompt, userText, lang }) {
    const l = (lang === 'en' || lang === 'ja') ? lang : 'zh';
    const txt = String(userText || '').trim();
    const profKey = resolvePersonaProfileKey(npcId, npcName, personaPrompt);
    const pack = profKey && NPC_PERSONA_OFFLINE_PROFILES[profKey]
      ? (NPC_PERSONA_OFFLINE_PROFILES[profKey][l] || NPC_PERSONA_OFFLINE_PROFILES[profKey].zh)
      : null;

    if (pack) {
      const npcMetaStr = `${npcName} ${personaPrompt}`;
      if (profKey === 'custom_pet' && /(带土|阿飞|面具男|神威|obito|tobi|kamui)/i.test(npcMetaStr)) {
        return '🌀（橙色旋涡面具后的写轮眼微微旋转）「神威空间随时为你敞开。不管是巡园还是带回顺手 Skill，交给我来穿行异空间就行。」';
      }
      if (profKey === 'custom_pet' && /(阿尼亚|阿尼娅|阿妮亚|福杰|哇酷哇酷|读心术|anya|forger)/i.test(npcMetaStr)) {
        return '✨（粉发双角晃了晃，眼睛亮晶晶）「哇酷哇酷！阿尼亚听到主人的心声啦！给我一颗脆花生，我马上帮主人把最好用的 Skill 找出来🥜！」';
      }
      if (profKey === 'custom_pet' && /(宇智波鼬|月读|天照|十拳剑|itachi)/i.test(npcMetaStr)) {
        return '🌙（几只乌鸦掠过肩头）「冷静观察，洞察本质。有我在暗处守望，这片 Skill 田园不会出任何差错。」';
      }
      if (profKey === 'custom_pet' && /(佐助|千鸟|草薙|sasuke|chidori)/i.test(npcMetaStr)) {
        return pack.sasuke || pack.default;
      }
      if (/(抽卡|祈愿|ssr|自制券|服装|衣服|gacha|outfit|ticket|ガチャ|衣装)/i.test(txt) && pack.gacha) {
        return pack.gacha;
      }
      if (/(吃|喝|茶|咖啡|美式|拿铁|吐司|饿|午饭|food|tea|coffee|snack|lunch|カフェ|お茶|ランチ)/i.test(txt) && pack.food) {
        return pack.food;
      }
      if (/(累|忙|困|加班|头疼|压力|烦|tired|busy|stress|疲れ|忙しい|しんどい)/i.test(txt) && pack.tired) {
        return pack.tired;
      }
      if (/(skill|秘籍|工具|代码|脚本|复用|スキル)/i.test(txt) && pack.skill) {
        return pack.skill;
      }
      if (/(你好|嗨|哈喽|早|在吗|你是谁|hi|hello|hey|こんにちは|やっほー)/i.test(txt) && pack.greet) {
        return pack.greet;
      }
      return pack.default || pack.greet;
    }

    const dispName = String(npcName || '绿洲伙伴').trim();
    if (l === 'en') {
      if (/(tired|busy|stress|hard)/i.test(txt)) {
        return `${dispName} smiles warmly: "Take a deep breath — even heroes need a cozy break in the courtyard! You’ve got this!"`;
      }
      if (/(tea|coffee|food|eat|snack)/i.test(txt)) {
        return `${dispName}: "An iced latte or a sweet snack sounds unbeatable right now — treat yourself before the next task!"`;
      }
      return `${dispName}: "Haha, glad you stopped by to chat! Enjoy the breeze in Oasis today, and call on me anytime!"`;
    }
    if (l === 'ja') {
      if (/(疲れ|忙|しんどい|大変)/.test(txt)) {
        return `${dispName}：「無理しすぎないで、まずは深呼吸してひと休みしよう！きっとうまくいくよ✨」`;
      }
      if (/(お茶|コーヒー|食べ|スイーツ|カフェ)/.test(txt)) {
        return `${dispName}：「いいね～！美味しいドリンクとおやつでエネルギーチャージしよう🍵✨」`;
      }
      return `${dispName}：「話しかけてくれて嬉しいよ！今日もオアシスで楽しい時間を過ごしてね～✨」`;
    }
    if (/(累|忙|困|加班|烦|压力)/.test(txt)) {
      return `「${dispName}拍了拍肩笑道：别给自己太大压力呀，忙完这小段去庭院听首歌喘口气，准点下班最重要✨！」`;
    }
    if (/(吃|喝|茶|咖啡|美式|奶茶|下午茶|饿)/.test(txt)) {
      return `「${dispName}眼睛一亮：冰美式配点小甜品最治愈了，快去补满能量吧🍵✨！」`;
    }
    return `「${dispName}微笑着回应你：哈哈聊得真投缘！今天在绿洲逛得开心吗？随时找我畅聊呀✨」`;
  }

  async function chatWithPersona(opts = {}) {
    const npcId = String((opts && opts.npcId) || 'npc').trim();
    const npcName = String((opts && opts.npcName) || '绿洲伙伴').trim();
    const personaPrompt = String((opts && opts.personaPrompt) || '').trim();
    const userText = String((opts && opts.userText) || '').trim();
    const effLang = (opts && (opts.lang === 'en' || opts.lang === 'ja' || opts.lang === 'zh'))
      ? opts.lang
      : getCurrentUiLang();

    const localMod = moderateUgcTextLocal(userText, 'NPC对话');
    if (!localMod.allowed) {
      return {
        ok: true,
        blocked: true,
        reply: localMod.reason || getUgcBlockReason(),
        source: localMod.source || 'local_rule',
      };
    }

    const langDirective = effLang === 'en'
      ? 'Reply strictly in natural, lively English (1–3 concise sentences, <= 55 words, 100% in character).'
      : effLang === 'ja'
        ? '必ず自然で生き生きとした日本語で返答してください（キャラクターの口調を保ち、1〜3文・110文字以内）。'
        : '请严格使用自然生动的简体中文回复（保持角色鲜明性格与口头禅，1～3句话精炼有趣，不超过95字）。';

    const sysLines = [
      `你是《绿洲工区 · 世界树》互动世界中的角色「${npcName}」（ID: ${npcId}）。`,
      personaPrompt ? `角色人设与背景：${personaPrompt}` : '角色人设：热情幽默、温暖治愈、懂梗接地气的绿洲伙伴。',
      '对话守则：全程沉浸在角色人设中自然对话，严禁索要真实姓名或工号，严禁提及职级考核字眼；直接输出角色的台词正文（不要加 JSON 包装或多余前缀）。',
      langDirective,
    ];

    const normalizedHistory = [];
    if (Array.isArray(opts && opts.history)) {
      const recent = opts.history.slice(-8);
      for (let i = 0; i < recent.length; i++) {
        const item = recent[i];
        if (!item || typeof item !== 'object') continue;
        const rawRole = String(item.role || item.from || item.sender || '').toLowerCase();
        const role = (rawRole === 'user' || rawRole === 'me' || rawRole === 'player') ? 'user' : 'assistant';
        const content = String(item.content ?? item.text ?? item.message ?? '').trim().slice(0, 260);
        if (content) {
          normalizedHistory.push({ role, content });
        }
      }
    }
    const recentTurns = normalizedHistory.slice(-8);

    const messages = [
      { role: 'system', content: sysLines.join('\n') },
      ...recentTurns,
      { role: 'user', content: userText.slice(0, 360) },
    ];

    // 1. Try flexible text/JSON AI Gateway / OasisCloudSDK chat first (16s budget for gpt-6.2-sol!)
    const liveRes = await callGatewayChatText(messages, 16000, { maxTokens: 320 });
    if (liveRes && liveRes.ok && liveRes.text) {
      const cleanReply = sanitizeBadgeCopy(liveRes.text, liveRes.text)
        .replace(/^\s*["']|["']\s*$/g, '')
        .trim()
        .slice(0, 320);
      if (cleanReply) {
        return {
          ok: true,
          blocked: false,
          reply: cleanReply,
          modelUsed: liveRes.modelUsed || DEFAULT_MODEL,
          source: liveRes.source || runtimeConfig.lastSource || 'popsdk:gateway',
        };
      }
    }

    // 2. Character-specific witty offline fallback (GitHub/Surge static host or offline)
    const fbReply = generatePersonaOfflineFallback({
      npcId,
      npcName,
      personaPrompt,
      userText,
      lang: effLang,
    });
    return {
      ok: true,
      blocked: false,
      reply: fbReply,
      source: 'oasis-persona-fallback',
    };
  }

  // =========================================================================
  // 6B. Smart Xiaodu & NPC Multi-Turn Guide Intent Resolver (`resolveSmartGuideIntent`)
  // =========================================================================
  const lastMentionedDestByNpc = new Map();

  const SMART_GUIDE_DEST_CATALOG = Object.freeze({
    workshop: Object.freeze({
      targetMap: 'workshop',
      labelZh: '🌱 本部门 Skill 基地（我的菜园）',
      labelEn: '🌱 Home Skill Base (My Garden)',
      labelJa: '🌱 自部門スキル基地（マイ菜園）',
    }),
    neighbor: Object.freeze({
      targetMap: 'neighbor',
      labelZh: '🐾 隔壁 Skill 基地',
      labelEn: '🐾 Neighbor Skill Base',
      labelJa: '🐾 隣部門スキル基地',
    }),
    gacha_hall: Object.freeze({
      targetMap: 'gacha_hall',
      labelZh: '🎰 星光抽卡大厅',
      labelEn: '🎰 Starlight Gacha Hall',
      labelJa: '🎰 星光ガチャ聖殿',
    }),
    palace: Object.freeze({
      targetMap: 'palace',
      labelZh: '🎁 皇室星光兑奖圣殿',
      labelEn: '🎁 Starlight Redemption Palace',
      labelJa: '🎁 星光交換パレス',
    }),
    sanctuary: Object.freeze({
      targetMap: 'sanctuary',
      labelZh: '🌳 世界树',
      labelEn: '🌳 World Tree Sanctuary',
      labelJa: '🌳 世界樹サンクチュアリ',
    }),
    courtyard: Object.freeze({
      targetMap: 'courtyard',
      labelZh: '🌸 后花园庭院',
      labelEn: '🌸 Backyard Courtyard',
      labelJa: '🌸 後庭園',
    }),
    plaza: Object.freeze({
      targetMap: 'plaza',
      labelZh: '🏛️ 绿洲中央广场',
      labelEn: '🏛️ Oasis Central Plaza',
      labelJa: '🏛️ オアシス中央プラザ',
    }),
    gallery: Object.freeze({
      targetMap: 'gallery',
      labelZh: '🏆 GPD Top Skill 殿堂',
      labelEn: '🏆 GPD Top Skill Gallery',
      labelJa: '🏆 GPD トップスキル殿堂',
    }),
    studio: Object.freeze({
      targetMap: 'studio',
      labelZh: '🏢 我的工区',
      labelEn: '🏢 My Office Hub',
      labelJa: '🏢 マイオフィス',
    }),
    modal_backpack: Object.freeze({
      targetMap: '',
      openModal: 'backpack',
      labelZh: '🎒 我的随身背包',
      labelEn: '🎒 My Backpack',
      labelJa: '🎒 マイバッグ',
    }),
    modal_pet_hub: Object.freeze({
      targetMap: '',
      openModal: 'pet_hub',
      labelZh: '🦊 灵宠看板',
      labelEn: '🦊 Pet Hub',
      labelJa: '🦊 霊寵ボード',
    }),
    modal_wardrobe: Object.freeze({
      targetMap: '',
      openModal: 'wardrobe',
      labelZh: '👗 随身换装衣橱',
      labelEn: '👗 Instant Wardrobe',
      labelJa: '👗 着替えワードローブ',
    }),
  });

  function detectCourtyardWingFromText(txt) {
    const s = String(txt || '');
    if (/(日本|京都|樱花|五条悟|五条|鸣人|佐助|路飞|炭治郎|芙莉莲|阿尼亚|皮卡丘|哆啦a梦|辉夜|喜多川|三叶|小樱|初音|\bjp\b|\bjapan\b|\bsakura\b|桜)/i.test(s)) return 'jp';
    if (/(中国|江南|苏州|水墨|荷塘|孙悟空|齐天大圣|大圣|哪吒|剑仙|\bcn\b|\bchina\b|\bjiangnan\b)/i.test(s)) return 'cn';
    if (/(新加坡|狮城|鱼尾狮|南洋|滨海湾|林俊杰|\bsg\b|\bsingapore\b|\bmerlion\b)/i.test(s)) return 'sg';
    if (/(美国|加州|硅谷|落日|复仇者|钢铁侠|蜘蛛侠|蝙蝠侠|美国队长|漫威|\bus\b|\bcalifornia\b|\biron\s*man\b)/i.test(s)) return 'us';
    return '';
  }

  function matchGuideDestinationLocal(rawText) {
    const s = String(rawText || '').trim();
    if (!s) return null;
    // Exclude character creation commissions ("我想做个五条悟" / "我想要个钢铁侠") unless explicitly asking to go/visit ("去看五条悟" / "带我去")
    const hasGoHint = /(带我|领我|送我|陪我|去|前往|直达|传送|在哪|哪里|怎么走|逛|看看|打开|回工位|回座位|回工区|回办公室|\bgo\b|\btake\s+me\b|\bwhere\b|\bvisit\b|案内|連れて|どこ)/i.test(s);
    const looksLikeCommissionOnly = !hasGoHint && /(我想做|想要做|我想要个|我想要一只|帮我做|给我弄|我想捏|帮我捏|帮我画|定制一个|生成一个|召唤一个)/i.test(s);
    if (looksLikeCommissionOnly) return null;

    if (/(打开背包|看背包|我的背包|背包|我的奖品|战利品|\bbackpack\b|\binventory\b|リュック)/i.test(s)) {
      return { key: 'modal_backpack', targetMap: '', openModal: 'backpack', wing: '', privateMode: false };
    }
    if (/(宠物看板|灵宠看板|我的宠物|我的灵宠|\bpet\s+hub\b|\bmy\s+pets\b|霊寵ボード)/i.test(s)) {
      return { key: 'modal_pet_hub', targetMap: '', openModal: 'pet_hub', wing: '', privateMode: false };
    }
    if (/(换装|试衣间|衣橱|\bwardrobe\b|\bdress\s+up\b|ワードローブ|着替え)/i.test(s)) {
      return { key: 'modal_wardrobe', targetMap: '', openModal: 'wardrobe', wing: '', privateMode: false };
    }
    if (/(偷菜|隔壁|别人家.*菜|串门|兄弟部门|灵宠切磋|打架|护园战|\bneighbor\b|\braid\s+garden\b|隣部門)/i.test(s)) {
      return { key: 'neighbor', targetMap: 'neighbor', openModal: '', wing: '', privateMode: false };
    }
    if (/(我的菜园|自己菜园|自家菜园|咱家菜园|菜园|种菜|种田|果园|果圃|农田|本部门.*基地|我的.*基地|老墨|炼金炉|打铁|造宠|\bmy\s+garden\b|\bworkshop\b|マイ菜園|スキル基地)/i.test(s)) {
      return { key: 'workshop', targetMap: 'workshop', openModal: '', wing: '', privateMode: false };
    }
    if (/(抽卡|祈愿|扭蛋|抽神装|抽皮肤|抽宠物|抽卡大厅|源码召唤|传说.*锻造|\bgacha\b|ガチャ)/i.test(s)) {
      return { key: 'gacha_hall', targetMap: 'gacha_hall', openModal: '', wing: '', privateMode: false };
    }
    if (/(兑礼|兑奖|换礼|星光兑换|商城|换周边|换咖啡|星巴克|保温杯|换自制券|换传说服装|礼遇|圣殿|\bredeem\b|\bpalace\b|スターライト交換|景品交換)/i.test(s)) {
      return { key: 'palace', targetMap: 'palace', openModal: '', wing: '', privateMode: false };
    }
    if (/(世界树|树洞|许愿|找bp|私聊bp|匿名倾诉|守树长者|老爷爷|灯塔|\bworld\s*tree\b|\bsanctuary\b|\bhrbp\b|世界樹)/i.test(s)) {
      const privateMode = /(bp|私密|仅bp|倾诉|老爷爷|守树长者|长者|灯塔|\bhrbp\b|\bprivate\b)/i.test(s);
      return { key: 'sanctuary', targetMap: 'sanctuary', openModal: '', wing: '', privateMode };
    }
    if (/(后花园|庭院|院子|朋友圈|唱片机|留声机|听歌|点歌|樱花|江南|苏州|狮城|鱼尾狮|加州|落日|五条悟|孙悟空|钢铁侠|林俊杰|鸣人|路飞|炭治郎|芙莉莲|阿尼亚|皮卡丘|哆啦a梦|动漫|彩蛋|\bcourtyard\b|\bmoments\b|\bjukebox\b|裏庭|後庭園)/i.test(s)) {
      return { key: 'courtyard', targetMap: 'courtyard', openModal: '', wing: detectCourtyardWingFromText(s), privateMode: false };
    }
    if (/(top\s*skill|排行榜|展馆|画廊|优秀作品|榜单|\bgallery\b|トップスキル|ギャラリー)/i.test(s)) {
      return { key: 'gallery', targetMap: 'gallery', openModal: '', wing: '', privateMode: false };
    }
    if (/(中央广场|绿洲广场|广场|\bplaza\b|中央プラザ)/i.test(s)) {
      return { key: 'plaza', targetMap: 'plaza', openModal: '', wing: '', privateMode: false };
    }
    if (/(回工位|回座位|我的工位|我的座位|回工区|回办公室|\bmy\s+desk\b|\boffice\s+hub\b|オフィスに戻る)/i.test(s)) {
      return { key: 'studio', targetMap: 'studio', openModal: '', wing: '', privateMode: false };
    }
    return null;
  }

  function formatGuideDestLabel(destObj, lang = 'zh') {
    if (!destObj) return '';
    const catKey = destObj.openModal ? `modal_${destObj.openModal}` : destObj.targetMap;
    const cat = SMART_GUIDE_DEST_CATALOG[catKey];
    if (!cat) return destObj.targetMap || '';
    if (destObj.targetMap === 'sanctuary' && destObj.privateMode) {
      return lang === 'en' ? '🔒 World Tree · Anonymous BP Sanctuary' : (lang === 'ja' ? '🔒 世界樹・匿名BP神殿' : '🔒 世界树（匿名与 BP 对话）');
    }
    if (destObj.targetMap === 'courtyard' && destObj.wing) {
      const wingNamesZh = { jp: '京都樱花', cn: '江南水墨', sg: '狮城南洋', us: '加州落日' };
      if (lang === 'zh' && wingNamesZh[destObj.wing]) {
        return `🌸 后花园庭院（${wingNamesZh[destObj.wing]}）`;
      }
    }
    return lang === 'en' ? cat.labelEn : (lang === 'ja' ? cat.labelJa : cat.labelZh);
  }

  function buildGuideReplyOffline(destObj, shouldGoNow, npcId, npcName, lang = 'zh') {
    const label = formatGuideDestLabel(destObj, lang);
    const isXiaodu = /xiaodu|pet_guide|小绿|シャオドゥ/i.test(`${npcId || ''} ${npcName || ''}`);
    if (lang === 'en') {
      return shouldGoNow
        ? (isXiaodu ? `Woof🐾! Hold on tight — Xiaodu is leading you straight to [${label}] right now!` : `Sure thing✨! Heading straight to [${label}] now!`)
        : (isXiaodu ? `Woof🐾! [${label}] is just ahead — click the button below or say "let's go" anytime and I'll take you there!` : `[${label}] is ready whenever you want to head over✨!`);
    }
    if (lang === 'ja') {
      return shouldGoNow
        ? (isXiaodu ? `ワン🐾！しっかりつかまってね、シャオドゥが今すぐ【${label}】へ案内するよ！` : `了解✨！今すぐ【${label}】へ向かおう！`)
        : (isXiaodu ? `ワン🐾！【${label}】はすぐ行けるよ！下のボタンを押すか「連れて行って」と言ってね！` : `【${label}】へは下のボタンからいつでも移動できるよ✨！`);
    }
    if (shouldGoNow) {
      return isXiaodu
        ? `好嘞汪🐾！抓稳啦，小绿这就摇着尾巴带你去【${label}】！`
        : `好嘞✨！这就陪你一起前往【${label}】，走起！`;
    }
    return isXiaodu
      ? `汪呜🐾！【${label}】就在绿洲传送航线上哦～想去的话喊一声「那走吧，你带我去」或点下方按钮马上出发！`
      : `【${label}】随时开放哦✨！跟我说声「带我去」或点击下方按钮就能一键直达啦！`;
  }

  function clearSmartGuideMemory() {
    lastMentionedDestByNpc.clear();
  }

  async function resolveSmartGuideIntent(opts = {}) {
    const userText = String((opts && opts.userText) || '').trim();
    const npcId = String((opts && opts.npcId) || 'xiaodu').trim();
    const npcName = String((opts && opts.npcName) || '小绿').trim();
    const effLang = (opts && (opts.lang === 'en' || opts.lang === 'ja' || opts.lang === 'zh'))
      ? opts.lang
      : getCurrentUiLang();
    const history = Array.isArray(opts && opts.history) ? opts.history : [];

    if (!userText) {
      return { ok: true, matched: false, targetMap: '', openModal: '', wing: '', privateMode: false, autoNavigate: false, shouldGoNow: false, destLabel: '', reply: '' };
    }

    const directActionRe = /(带我去|领我去|送我去|陪我去|我想去|我要去|咱们去|一起去|快带我|现在去|直接去|前往|传送|回工位|回座位|回工区|回办公室|去.*看看|去.*逛逛|去抽卡|去偷菜|去种菜|去兑奖|去兑换|去后花园|去庭院|去世界树|去广场|去展馆|去画廊|打开背包|看背包|打开衣橱|打开换装|去换装|打开灵宠|看灵宠|\btake\s+me\b|\blead\s+me\b|\bi\s+want\s+to\s+go\b|\blet'?s\s+go\s+to\b|\bopen\s+(?:my\s+)?(?:backpack|wardrobe|pet)\b|連れて|案内して)/i;
    const pureWhereQuestionRe = /(在哪|在哪里|在什么地方|怎么走|是什么|干嘛的|有什么好玩|\bwhere\s+is\b|\bwhat\s+is\b|どこ)/i;
    const followUpGoRe = /^(?:好嘞|好的|好呀|好啊|好|嗯嗯|嗯|行|可以|那|那就|走|快)?[，,、\s]*(?:那走吧|走吧|咱们走吧|快走吧|带我去吧|你带我去吧|你带我去|带我去|领我去|送我去|带路吧|你带路|去那吧|去那里吧|去那儿|去那|去那里|去那边|好的出发|现在出发|出发吧|出发|走起|好呀带我去|好的带我去|\blet'?s\s+go\b|\btake\s+me\s+there\b|\blead\s+the\s+way\b|行こう|連れて行って|案内して)[！!。.~～？?\s]*$/i;

    let resolvedDest = matchGuideDestinationLocal(userText);
    let isFollowUpGo = false;

    if (!resolvedDest && (followUpGoRe.test(userText) || /(那走吧|你带我去|带我去那|去那里吧|出发吧)/i.test(userText))) {
      // 1. Scan conversation history backwards for the most recently discussed destination!
      for (let i = history.length - 1; i >= 0; i--) {
        const turnTxt = String((history[i] && (history[i].content ?? history[i].text ?? '')) || '');
        const histHit = matchGuideDestinationLocal(turnTxt);
        if (histHit) {
          resolvedDest = histHit;
          isFollowUpGo = true;
          break;
        }
      }
      // 2. Fallback to per-NPC memory map
      if (!resolvedDest && lastMentionedDestByNpc.has(npcId)) {
        resolvedDest = Object.assign({}, lastMentionedDestByNpc.get(npcId));
        isFollowUpGo = true;
      }
    }

    if (resolvedDest) {
      lastMentionedDestByNpc.set(npcId, Object.assign({}, resolvedDest));
      const hasDirectGo = directActionRe.test(userText);
      const isPureWhere = pureWhereQuestionRe.test(userText) && !/(带我去|领我去|送我去|陪我去|我想去|我要去|那走吧)/i.test(userText);
      const shouldGoNow = Boolean(isFollowUpGo || hasDirectGo || (!isPureWhere && /^(去|回|打开)/.test(userText)));
      const destLabel = formatGuideDestLabel(resolvedDest, effLang);
      let reply = buildGuideReplyOffline(resolvedDest, shouldGoNow, npcId, npcName, effLang);

      // Optionally enrich natural reply with gpt-6.2-sol when live gateway is active & not skipped
      if (
        opts.skipRemote !== true &&
        runtimeConfig.preferLive &&
        global.__DIORAMA_SKIP_REMOTE_AI__ !== true &&
        (hasPopModelSdk() || getActiveKey())
      ) {
        try {
          const sys = [
            `你是绿洲工区热情贴心的向导「${npcName}」。`,
            shouldGoNow
              ? `玩家想去【${destLabel}】，系统即将自动传送过去！请用角色口吻热情回应一句（<=48字，如小绿加上“汪🐾”）。`
              : `玩家在询问【${destLabel}】，请用角色口吻简短热情介绍一句，并提示随时说“带我去”即可出发（<=65字）。`,
          ].join('\n');
          const live = await callGatewayChatText(
            [
              { role: 'system', content: sys },
              { role: 'user', content: userText.slice(0, 200) },
            ],
            12000,
            { maxTokens: 140 }
          );
          if (live && live.ok && live.text) {
            reply = sanitizeBadgeCopy(live.text, reply).replace(/^\s*["']|["']\s*$/g, '').trim().slice(0, 180) || reply;
          }
        } catch (_) {}
      }

      return {
        ok: true,
        matched: true,
        targetMap: resolvedDest.targetMap || '',
        wing: resolvedDest.wing || '',
        privateMode: Boolean(resolvedDest.privateMode),
        openModal: resolvedDest.openModal || '',
        destLabel,
        autoNavigate: shouldGoNow,
        shouldGoNow,
        reply,
        source: runtimeConfig.lastSource || 'oasis-smart-guide',
      };
    }

    // 3. Semantic LLM classification via gpt-6.2-sol for indirect/creative place descriptions
    // e.g. "我想去能免费领星巴克和换六翼翅膀的地方" -> palace / gacha_hall
    const looksPlaceQuery = /(去哪|想去|要去|带我|领我|送我|地方|哪里能|哪儿能|哪里可以|馆|厅|园|殿|树|\bwhere\s+can\s+i\b|\btake\s+me\b|\bplace\s+to\b)/i.test(userText);
    if (
      looksPlaceQuery &&
      opts.skipRemote !== true &&
      runtimeConfig.preferLive &&
      global.__DIORAMA_SKIP_REMOTE_AI__ !== true &&
      (hasPopModelSdk() || getActiveKey())
    ) {
      const sys = [
        `你是《绿洲工区》智能导览解析器（角色：${npcName}）。`,
        '地图ID列表：workshop(本部门菜园/种菜/老墨/炼金炉), neighbor(隔壁基地/偷菜/灵宠切磋), gacha_hall(星光抽卡大厅/抽SSR六翼时装/宠物自制券/源码召唤), palace(皇室星光兑奖圣殿/免费换星巴克咖啡/周边保温杯/礼遇), sanctuary(世界树/树洞/找BP私密倾诉), courtyard(四国后花园庭院/朋友圈/唱片机/动漫彩蛋, wing可选jp|cn|sg|us), gallery(Top Skill殿堂/榜单), plaza(中央广场), studio(我的工区/回工位)。',
        '弹窗ID(openModal)：backpack(随身背包/奖品) | pet_hub(灵宠看板) | wardrobe(换装衣橱) | ""。',
        '只输出紧凑JSON：{"targetMap":"workshop|neighbor|gacha_hall|palace|sanctuary|courtyard|gallery|plaza|studio|none","wing":"","privateMode":false,"openModal":"","autoNavigate":true,"reply":"角色口吻热情回应(<=60字)"}',
      ].join('\n');
      const usr = JSON.stringify({
        userText: userText.slice(0, 240),
        recentHistory: history.slice(-4).map(m => ({
          role: m.role || 'user',
          text: String(m.content ?? m.text ?? '').slice(0, 120),
        })),
      });
      try {
        const llmRes = await callGatewayJson(sys, usr, 14000, { maxTokens: 240 });
        if (llmRes && llmRes.ok && llmRes.data && typeof llmRes.data === 'object') {
          const d = llmRes.data;
          const validMaps = ['workshop', 'neighbor', 'gacha_hall', 'palace', 'sanctuary', 'courtyard', 'gallery', 'plaza', 'studio'];
          const validModals = ['backpack', 'pet_hub', 'wardrobe'];
          const tMap = validMaps.includes(String(d.targetMap || '').trim()) ? String(d.targetMap).trim() : '';
          const oModal = validModals.includes(String(d.openModal || '').trim()) ? String(d.openModal).trim() : '';
          if (tMap || oModal) {
            const wing = ['jp', 'cn', 'sg', 'us'].includes(String(d.wing || '').trim()) ? String(d.wing).trim() : '';
            const priv = Boolean(d.privateMode);
            const destObj = { targetMap: tMap, openModal: oModal, wing, privateMode: priv };
            lastMentionedDestByNpc.set(npcId, destObj);
            const goNow = Boolean(d.autoNavigate);
            const destLabel = formatGuideDestLabel(destObj, effLang);
            return {
              ok: true,
              matched: true,
              targetMap: tMap,
              wing,
              privateMode: priv,
              openModal: oModal,
              destLabel,
              autoNavigate: goNow,
              shouldGoNow: goNow,
              reply: String(d.reply || buildGuideReplyOffline(destObj, goNow, npcId, npcName, effLang)).slice(0, 180),
              source: (hasPopModelSdk() ? 'popsdk:' : 'gateway:') + (llmRes.modelUsed || DEFAULT_MODEL),
            };
          }
        }
      } catch (_) {}
    }

    return {
      ok: true,
      matched: false,
      targetMap: '',
      wing: '',
      privateMode: false,
      openModal: '',
      destLabel: '',
      autoNavigate: false,
      shouldGoNow: false,
      reply: '',
      source: 'none',
    };
  }

  // =========================================================================
  // 6C. Zero-Dependency Browser & Node `.zip` Source Code Bundle Extractor
  //     Supports Store (`method === 0`) & Deflate-Raw (`method === 8`)
  // =========================================================================
  function inflateRawPureJs(srcBytes) {
    // Pure-JS RFC 1951 Deflate-raw fallback for sandboxed environments without DecompressionStream
    const FIXED_LIT = new Uint8Array(288);
    for (let i = 0; i <= 143; i++) FIXED_LIT[i] = 8;
    for (let i = 144; i <= 255; i++) FIXED_LIT[i] = 9;
    for (let i = 256; i <= 279; i++) FIXED_LIT[i] = 7;
    for (let i = 280; i <= 287; i++) FIXED_LIT[i] = 8;
    const FIXED_DIST = new Uint8Array(32);
    FIXED_DIST.fill(5);

    const LEN_BASE = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
    const LEN_EXTRA = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
    const DIST_BASE = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
    const DIST_EXTRA = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
    const CL_ORDER = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];

    let bitPos = 0;
    const totalBits = srcBytes.length * 8;
    const readBits = (n) => {
      let val = 0;
      for (let i = 0; i < n; i++) {
        if (bitPos >= totalBits) throw new Error('zip_eof');
        const b = (srcBytes[bitPos >> 3] >> (bitPos & 7)) & 1;
        val |= (b << i);
        bitPos++;
      }
      return val;
    };

    const buildHuffman = (lengths) => {
      let maxBits = 0;
      const blCount = new Int32Array(16);
      for (let i = 0; i < lengths.length; i++) {
        const l = lengths[i];
        if (l > 0) {
          blCount[l]++;
          if (l > maxBits) maxBits = l;
        }
      }
      if (maxBits === 0) return { map: new Map(), maxBits: 1 };
      const nextCode = new Int32Array(16);
      let code = 0;
      for (let bits = 1; bits <= maxBits; bits++) {
        code = (code + blCount[bits - 1]) << 1;
        nextCode[bits] = code;
      }
      const map = new Map();
      for (let n = 0; n < lengths.length; n++) {
        const len = lengths[n];
        if (len !== 0) {
          map.set((len << 16) | nextCode[len], n);
          nextCode[len]++;
        }
      }
      return { map, maxBits };
    };

    const decodeSym = (tree) => {
      let code = 0;
      for (let len = 1; len <= tree.maxBits; len++) {
        code = (code << 1) | readBits(1);
        const key = (len << 16) | code;
        if (tree.map.has(key)) return tree.map.get(key);
      }
      throw new Error('bad_huffman');
    };

    const out = [];
    let bfinal = 0;
    const MAX_OUT = 2 * 1024 * 1024;
    while (!bfinal) {
      bfinal = readBits(1);
      const btype = readBits(2);
      if (btype === 0) {
        bitPos = (bitPos + 7) & ~7;
        const byteIdx = bitPos >> 3;
        if (byteIdx + 4 > srcBytes.length) break;
        const len = srcBytes[byteIdx] | (srcBytes[byteIdx + 1] << 8);
        bitPos = (byteIdx + 4) * 8;
        for (let i = 0; i < len && byteIdx + 4 + i < srcBytes.length; i++) {
          out.push(srcBytes[byteIdx + 4 + i]);
          if (out.length > MAX_OUT) return new Uint8Array(out);
        }
        bitPos = (byteIdx + 4 + len) * 8;
      } else if (btype === 1 || btype === 2) {
        let litTree, distTree;
        if (btype === 1) {
          litTree = buildHuffman(FIXED_LIT);
          distTree = buildHuffman(FIXED_DIST);
        } else {
          const hlit = readBits(5) + 257;
          const hdist = readBits(5) + 1;
          const hclen = readBits(4) + 4;
          const clLens = new Uint8Array(19);
          for (let i = 0; i < hclen; i++) clLens[CL_ORDER[i]] = readBits(3);
          const clTree = buildHuffman(clLens);
          const allLens = new Uint8Array(hlit + hdist);
          let idx = 0;
          while (idx < hlit + hdist) {
            const sym = decodeSym(clTree);
            if (sym < 16) {
              allLens[idx++] = sym;
            } else if (sym === 16) {
              const rep = readBits(2) + 3;
              const prev = idx > 0 ? allLens[idx - 1] : 0;
              for (let r = 0; r < rep && idx < allLens.length; r++) allLens[idx++] = prev;
            } else if (sym === 17) {
              const rep = readBits(3) + 3;
              for (let r = 0; r < rep && idx < allLens.length; r++) allLens[idx++] = 0;
            } else {
              const rep = readBits(7) + 11;
              for (let r = 0; r < rep && idx < allLens.length; r++) allLens[idx++] = 0;
            }
          }
          litTree = buildHuffman(allLens.subarray(0, hlit));
          distTree = buildHuffman(allLens.subarray(hlit));
        }
        while (true) {
          const sym = decodeSym(litTree);
          if (sym === 256) break;
          if (sym < 256) {
            out.push(sym);
            if (out.length > MAX_OUT) return new Uint8Array(out);
          } else {
            const lenIdx = sym - 257;
            const length = LEN_BASE[lenIdx] + (LEN_EXTRA[lenIdx] ? readBits(LEN_EXTRA[lenIdx]) : 0);
            const distSym = decodeSym(distTree);
            const dist = DIST_BASE[distSym] + (DIST_EXTRA[distSym] ? readBits(DIST_EXTRA[distSym]) : 0);
            const start = out.length - dist;
            if (start < 0) throw new Error('bad_dist');
            for (let k = 0; k < length; k++) {
              out.push(out[start + k]);
              if (out.length > MAX_OUT) return new Uint8Array(out);
            }
          }
        }
      } else {
        throw new Error('bad_btype');
      }
    }
    return new Uint8Array(out);
  }

  async function decompressZipEntryBytes(compSlice, method) {
    if (method === 0) return compSlice;
    if (method !== 8) return null;

    // 1. Browser / Modern Node Web Streams `DecompressionStream('deflate-raw')`
    if (typeof DecompressionStream === 'function' && typeof Response === 'function' && typeof Blob === 'function') {
      try {
        const ds = new DecompressionStream('deflate-raw');
        const stream = new Blob([compSlice]).stream().pipeThrough(ds);
        const ab = await new Response(stream).arrayBuffer();
        return new Uint8Array(ab);
      } catch (_) {}
    }

    // 2. Pure-JS RFC 1951 fallback (zero dependencies, works inside isolated VM sandboxes too!)
    try {
      return inflateRawPureJs(compSlice);
    } catch (_) {
      return null;
    }
  }

  const ZIP_SOURCE_EXT_PRIORITY = Object.freeze({
    py: 1, ts: 1, tsx: 1, js: 1, mjs: 1, jsx: 1, go: 1, rs: 1, java: 1, cpp: 1, c: 1, swift: 1, kt: 1, rb: 1, php: 1, sql: 2, sh: 2,
    md: 3, yaml: 4, yml: 4, toml: 4, json: 5, txt: 5,
  });

  function detectSourceDomainTheme(combinedCode, fileNames = []) {
    const corpus = `${(fileNames || []).join(' ')}\n${String(combinedCode || '')}`.toLowerCase();
    if (/(terminator|cyborg|t-?800|skynet|endoskeleton|终结者)/i.test(corpus)) {
      return {
        domain: 'cyborg_security',
        archetypeKey: 'terminator',
        labelZh: '终结者 T-800 · 天网重装卫士',
        suggestedPrompt: '终结者 T-800',
      };
    }
    if (/(playwright|puppeteer|selenium|beautifulsoup|bs4|scrapy|crawler|scraper|spider|cheerio|aiohttp.*crawl|requests\.get)/i.test(corpus)) {
      return {
        domain: 'crawler_spider',
        archetypeKey: 'crawler_bot',
        labelZh: '赛博机械蛛 · 全网巡猎哨兵',
        suggestedPrompt: '赛博机械蛛',
      };
    }
    if (/(quant|backtest|binance|ccxt|yfinance|trading|orderbook|candlestick|sharpe|portfolio|kline|futures|alpha_factor)/i.test(corpus)) {
      return {
        domain: 'quant_finance',
        archetypeKey: 'quant_bull',
        labelZh: '华尔街金牛机甲 · 量化阿尔法神兽',
        suggestedPrompt: '华尔街金牛机甲',
      };
    }
    if (/(cv2|opencv|yolo|ultralytics|mediapipe|segmentation|object_detection|camera|vision|ocr|resnet)/i.test(corpus)) {
      return {
        domain: 'computer_vision',
        archetypeKey: 'sasuke',
        labelZh: '写轮天眼剑灵 · 视觉洞察守护者',
        suggestedPrompt: '宇智波佐助',
      };
    }
    if (/(librosa|pydub|ffmpeg|webaudio|audiocontext|oscillator|synth|midi|waveform|music|spotify|bpm|vocal)/i.test(corpus)) {
      return {
        domain: 'audio_music',
        archetypeKey: 'miku',
        labelZh: '初音电音歌姬 · 声波共鸣精灵',
        suggestedPrompt: '初音未来',
      };
    }
    if (/(openai|langchain|llamaindex|anthropic|transformers|torch|pytorch|tensorflow|vllm|agent|rag|embedding|mcp|llm|deepseek|gpt)/i.test(corpus)) {
      return {
        domain: 'ai_agent',
        archetypeKey: 'ai_archmage',
        labelZh: '星枢大魔导 · 智能体法神',
        suggestedPrompt: '星枢大魔导',
      };
    }
    if (/(auth|jwt|oauth|crypto|hmac|firewall|rbac|waf|guard|shield|security|fastapi|express|gin|grpc|postgres|redis|sql|docker|kubernetes)/i.test(corpus)) {
      return {
        domain: 'backend_guard',
        archetypeKey: 'cyber_knight',
        labelZh: '圣盾铁卫 · 高并发护城骑士',
        suggestedPrompt: '圣盾铁卫',
      };
    }
    if (/(three|phaser|pixi|pygame|unity|godot|raycast|collider|rigidbody|webgl|shader|sprite|game_loop)/i.test(corpus)) {
      return {
        domain: 'game_engine',
        archetypeKey: 'gundam',
        labelZh: '自由高达 · 引擎渲染机甲',
        suggestedPrompt: '自由高达',
      };
    }
    return {
      domain: 'core_engineering',
      archetypeKey: 'gundam',
      labelZh: '零号源码高达 · 核心编译机甲',
      suggestedPrompt: '零号源码高达',
    };
  }

  async function extractZipSourceBundle(fileOrBuffer) {
    try {
      if (!fileOrBuffer) {
        return { ok: false, isZip: false, reason: 'empty_input', fileCount: 0, fileNames: [], combinedCode: '', detectedTheme: null, suggestedPrompt: '', summary: '' };
      }
      let bytes = null;
      if (fileOrBuffer instanceof Uint8Array) {
        bytes = fileOrBuffer;
      } else if (typeof ArrayBuffer !== 'undefined' && fileOrBuffer instanceof ArrayBuffer) {
        bytes = new Uint8Array(fileOrBuffer);
      } else if (fileOrBuffer && typeof fileOrBuffer.arrayBuffer === 'function') {
        const ab = await fileOrBuffer.arrayBuffer();
        bytes = new Uint8Array(ab);
      } else if (fileOrBuffer && fileOrBuffer.buffer && typeof fileOrBuffer.byteLength === 'number') {
        bytes = new Uint8Array(fileOrBuffer.buffer, fileOrBuffer.byteOffset || 0, fileOrBuffer.byteLength);
      }

      if (!bytes || bytes.length < 22) {
        return { ok: false, isZip: false, reason: 'too_small', fileCount: 0, fileNames: [], combinedCode: '', detectedTheme: null, suggestedPrompt: '', summary: '' };
      }

      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const decoder = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: false }) : null;
      const decodeUtf8 = (u8) => {
        if (decoder) return decoder.decode(u8);
        let str = '';
        for (let i = 0; i < u8.length; i++) str += String.fromCharCode(u8[i]);
        try { return decodeURIComponent(escape(str)); } catch (_) { return str; }
      };

      // Locate End of Central Directory (0x06054b50) scanning backwards
      let eocdPos = -1;
      const minScan = Math.max(0, bytes.length - 65558);
      for (let pos = bytes.length - 22; pos >= minScan; pos--) {
        if (view.getUint32(pos, true) === 0x06054b50) {
          eocdPos = pos;
          break;
        }
      }

      const rawEntries = [];
      if (eocdPos >= 0) {
        const totalEntries = view.getUint16(eocdPos + 10, true);
        const cdOffset = view.getUint32(eocdPos + 16, true);
        let cdPos = cdOffset;
        for (let idx = 0; idx < totalEntries && cdPos + 46 <= bytes.length; idx++) {
          if (view.getUint32(cdPos, true) !== 0x02014b50) break;
          const method = view.getUint16(cdPos + 10, true);
          const compSize = view.getUint32(cdPos + 20, true);
          const uncompSize = view.getUint32(cdPos + 24, true);
          const nameLen = view.getUint16(cdPos + 28, true);
          const extraLen = view.getUint16(cdPos + 30, true);
          const commentLen = view.getUint16(cdPos + 32, true);
          const localOffset = view.getUint32(cdPos + 42, true);
          const entryName = decodeUtf8(bytes.subarray(cdPos + 46, cdPos + 46 + nameLen));
          cdPos += 46 + nameLen + extraLen + commentLen;

          if (localOffset + 30 <= bytes.length && view.getUint32(localOffset, true) === 0x04034b50) {
            const lfNameLen = view.getUint16(localOffset + 26, true);
            const lfExtraLen = view.getUint16(localOffset + 28, true);
            const dataStart = localOffset + 30 + lfNameLen + lfExtraLen;
            if (dataStart + compSize <= bytes.length) {
              rawEntries.push({ entryName, method, compSize, uncompSize, dataStart });
            }
          }
        }
      } else if (view.getUint32(0, true) === 0x04034b50) {
        // Fallback sequential Local File Header scan
        let lfPos = 0;
        while (lfPos + 30 <= bytes.length && view.getUint32(lfPos, true) === 0x04034b50 && rawEntries.length < 120) {
          const method = view.getUint16(lfPos + 8, true);
          const compSize = view.getUint32(lfPos + 18, true);
          const uncompSize = view.getUint32(lfPos + 22, true);
          const nameLen = view.getUint16(lfPos + 26, true);
          const extraLen = view.getUint16(lfPos + 28, true);
          const entryName = decodeUtf8(bytes.subarray(lfPos + 30, lfPos + 30 + nameLen));
          const dataStart = lfPos + 30 + nameLen + extraLen;
          if (dataStart + compSize > bytes.length) break;
          rawEntries.push({ entryName, method, compSize, uncompSize, dataStart });
          lfPos = dataStart + compSize;
        }
      } else {
        return { ok: false, isZip: false, reason: 'not_zip_magic', fileCount: 0, fileNames: [], combinedCode: '', detectedTheme: null, suggestedPrompt: '', summary: '' };
      }

      const skipDirRe = /(^|\/)(node_modules|\.git|__pycache__|__MACOSX|\.venv|venv|dist|build|\.next|coverage|vendor)\//i;
      const candidateEntries = rawEntries.filter(ent => {
        const nm = String(ent.entryName || '').replace(/\\/g, '/');
        if (!nm || nm.endsWith('/') || skipDirRe.test(nm)) return false;
        const base = nm.split('/').pop() || '';
        if (!base || base.startsWith('.') || /\.min\.(js|css)$/i.test(base)) return false;
        const ext = (base.match(/\.([a-z0-9]+)$/i) || ['', ''])[1].toLowerCase();
        if (!ZIP_SOURCE_EXT_PRIORITY[ext]) return false;
        if (ent.uncompSize > 512 * 1024) return false;
        return ent.method === 0 || ent.method === 8;
      });

      candidateEntries.sort((a, b) => {
        const extA = (a.entryName.match(/\.([a-z0-9]+)$/i) || ['', ''])[1].toLowerCase();
        const extB = (b.entryName.match(/\.([a-z0-9]+)$/i) || ['', ''])[1].toLowerCase();
        return (ZIP_SOURCE_EXT_PRIORITY[extA] || 9) - (ZIP_SOURCE_EXT_PRIORITY[extB] || 9);
      });

      const selected = candidateEntries.slice(0, 25);
      const extractedFiles = [];
      for (let i = 0; i < selected.length; i++) {
        const ent = selected[i];
        const compSlice = bytes.subarray(ent.dataStart, ent.dataStart + ent.compSize);
        const outBytes = await decompressZipEntryBytes(compSlice, ent.method);
        if (!outBytes) continue;
        const text = decodeUtf8(outBytes).replace(/\u0000/g, '').trim();
        if (!text) continue;
        extractedFiles.push({
          name: ent.entryName.replace(/\\/g, '/'),
          sizeBytes: outBytes.length,
          snippet: text.slice(0, 1800),
        });
      }

      const fileNames = extractedFiles.map(f => f.name);
      const combinedCode = extractedFiles
        .map(f => `// === FILE: ${f.name} ===\n${f.snippet}`)
        .join('\n\n')
        .slice(0, 12000);
      const detectedTheme = detectSourceDomainTheme(combinedCode, fileNames);
      const summary = extractedFiles.length > 0
        ? `📦 已解析 ZIP 源码包（共提取 ${extractedFiles.length} 个源码文件：${fileNames.slice(0, 4).join(', ')}${fileNames.length > 4 ? ' 等' : ''}）· 识别领域：【${detectedTheme.labelZh}】`
        : '📦 ZIP 压缩包已读取，未检出文本源码文件';

      return {
        ok: extractedFiles.length > 0,
        isZip: true,
        fileCount: extractedFiles.length,
        fileNames,
        files: extractedFiles,
        combinedCode,
        detectedTheme,
        suggestedPrompt: detectedTheme.suggestedPrompt,
        summary,
      };
    } catch (err) {
      return {
        ok: false,
        isZip: false,
        reason: String((err && err.message) || 'zip_parse_error'),
        fileCount: 0,
        fileNames: [],
        combinedCode: '',
        detectedTheme: null,
        suggestedPrompt: '',
        summary: '',
      };
    }
  }

  // =========================================================================
  // 7. Source-Code & Character AI Pet Forge (`forgeCustomPetFromCode`)
  //    - Standard DIY: C (36%), B (30%), A (20%), S (10%), SR (4%) (+shift when code > 300 chars)
  //    - Legendary Ticket DIY (`useLegendaryTicket: true`): SR (65%) or SSR (35%) ONLY!
  //    - Full 16x16 `visualSpec.pixelGrid16x16` + 20 Recognizable Iconic & Code-Domain Archetypes!
  // =========================================================================
  const RARITY_FORGE_META = Object.freeze({
    C:   Object.freeze({ rarity: 'C',   baseCombatPower: 100, skillMultiplier: 1.05, skillCount: 2, auraBoost: 'soft_ring' }),
    B:   Object.freeze({ rarity: 'B',   baseCombatPower: 120, skillMultiplier: 1.12, skillCount: 2, auraBoost: 'sky_pulse' }),
    A:   Object.freeze({ rarity: 'A',   baseCombatPower: 142, skillMultiplier: 1.20, skillCount: 2, auraBoost: 'violet_orbit' }),
    S:   Object.freeze({ rarity: 'S',   baseCombatPower: 168, skillMultiplier: 1.28, skillCount: 3, auraBoost: 'golden_halo' }),
    SR:  Object.freeze({ rarity: 'SR',  baseCombatPower: 195, skillMultiplier: 1.36, skillCount: 3, auraBoost: 'crimson_lightning' }),
    SSR: Object.freeze({ rarity: 'SSR', baseCombatPower: 225, skillMultiplier: 1.45, skillCount: 3, auraBoost: 'rainbow_supernova' }),
  });

  function rollPetForgeRarity(useLegendaryTicket, codeLen = 0, rngFn = Math.random) {
    const r = Math.max(0, Math.min(0.999999, Number(rngFn()) || 0));
    if (useLegendaryTicket === true) {
      // Strictly SR (65%) or SSR (35%) ONLY!
      return r < 0.65 ? 'SR' : 'SSR';
    }
    // Standard DIY: C (36%), B (30%), A (20%), S (10%), SR (4%), with small shift toward B/A/S when codeLen > 300
    const table = Number(codeLen) > 300
      ? [
          ['C', 0.24],
          ['B', 0.32],
          ['A', 0.25],
          ['S', 0.13],
          ['SR', 0.06],
        ]
      : [
          ['C', 0.36],
          ['B', 0.30],
          ['A', 0.20],
          ['S', 0.10],
          ['SR', 0.04],
        ];
    let acc = 0;
    for (let i = 0; i < table.length; i++) {
      acc += table[i][1];
      if (r < acc) return table[i][0];
    }
    return 'SR';
  }

  function scrubCodeSnippetForPrompt(codeText, maxLen = 1100) {
    return String(codeText || '')
      .replace(/\bsk-[A-Za-z0-9_-]{10,}/g, 'sk-REDACTED')
      .replace(/ghp_[A-Za-z0-9]{12,}/g, 'ghp_REDACTED')
      .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer REDACTED')
      .slice(0, maxLen);
  }

  function extractCodeConcepts(codeText, fileName) {
    const src = String(codeText || '');
    const fnMatches = [];
    const fnRe = /(?:function\s+([A-Za-z_]\w*)|def\s+([A-Za-z_]\w*)|func\s+([A-Za-z_]\w*)|class\s+([A-Za-z_]\w*)|const\s+([A-Za-z_]\w*)\s*=\s*(?:async\s*)?\()/g;
    let m;
    while ((m = fnRe.exec(src)) && fnMatches.length < 4) {
      const sym = m[1] || m[2] || m[3] || m[4] || m[5];
      if (sym && sym.length >= 2) fnMatches.push(sym.slice(0, 20));
    }
    const traits = [];
    if (/\basync\b|\bawait\b|Promise|goroutine|tokio/i.test(src)) traits.push({ zh: '异步并发', en: 'Async', ja: '非同期' });
    if (/cache|memo|lru|redis/i.test(src)) traits.push({ zh: '零延迟缓存', en: 'Zero-Latency', ja: '高速キャッシュ' });
    if (/try\s*\{|catch|except|recover|fallback|guard/i.test(src)) traits.push({ zh: '异常护盾', en: 'Aegis Guard', ja: '例外結界' });
    if (/fetch|http|socket|stream|api|router|playwright|requests/i.test(src)) traits.push({ zh: '星链跃迁', en: 'Stream Warp', ja: '通信跳躍' });
    if (/matrix|tensor|shader|canvas|render|pixel|model|torch|openai/i.test(src)) traits.push({ zh: '幻象渲染', en: 'Phantom Matrix', ja: '幻影演算' });
    if (!traits.length) traits.push({ zh: '源码编译', en: 'Core Compile', ja: 'コード共鳴' }, { zh: '零延迟护盾', en: 'Zero-Lag Shield', ja: '無遅延結界' });
    if (traits.length === 1) traits.push({ zh: '零延迟护盾', en: 'Zero-Lag Shield', ja: '無遅延結界' });
    return {
      symbols: fnMatches,
      traits,
      ext: (String(fileName || '').match(/\.([a-z0-9]+)$/i) || ['', ''])[1].toLowerCase(),
    };
  }

  // Iconic 16x16 2-Frame Chibi Character & Code-Domain Templates
  const ICONIC_CODE_PET_TEMPLATES = Object.freeze({
    terminator: Object.freeze({
      archetype: 'terminator_t800',
      defaultNameZh: '终结者 T-800',
      defaultTitleZh: '天网重装 · 钛合金护园终结者',
      defaultBattleCry: "I'll be back. 星光果圃安全系统已接管。",
      element: 'cyber',
      emoji: '🕶️',
      skinHex: '#CBD5E1',
      hairStyle: 'flattop_cyborg',
      hairHex: '#451A03',
      eyeStyle: 'cyber_red_optic',
      eyeHex: '#EF4444',
      outfitHex: '#1E293B',
      capeHex: '#0F172A',
      auraHex: '#EF4444',
      auraType: 'skynet_laser',
      weaponType: 'lever_shotgun',
      palette: Object.freeze({
        K: '#0F172A', M: '#CBD5E1', G: '#64748B', S: '#FDBA74', H: '#451A03',
        R: '#EF4444', J: '#1E293B', W: '#F8FAFC', A: '#F97316',
      }),
      rows0: Object.freeze([
        '....KKKKKKKK....',
        '...KMMMMHHHHK...',
        '..KMMMMMHHHHHK..',
        '..KMGGMMSSSSSK..',
        '..KMKRMKKKKKWK..',
        '..KMMMMKSSSSSK.M',
        '...KMWWKSSSSK.KM',
        '..KJGGGGGGGGJKKM',
        '.KJJJGWJJWGJJJKG',
        '.KJJJJWWWWJJJJKG',
        '..KJJJGGGGJJJK..',
        '...KJJJJJJJJK...',
        '....KJJKKJJK....',
        '....KGG..GGK....',
        '....KKK..KKK....',
        '................',
      ]),
      rows1: Object.freeze([
        '....KKKKKKKK..A.',
        '...KMMMMHHHHK.M.',
        '..KMMMMMHHHHHKM.',
        '..KMGGMMSSSSSKG.',
        '..KMRRMMKKKKWK..',
        '..KMMMMKSSSSSK..',
        '...KMWWKSSSSK...',
        '.KKJGGGGGGGGJKK.',
        'KJJJJGWJJWGJJJJK',
        '.KJJJJWWWWJJJJK.',
        '..KJJJGGGGJJJK..',
        '...KJJJJJJJJK...',
        '...KJJKKKKJJK...',
        '...KGGK..KGGK...',
        '...KKK....KKK...',
        '................',
      ]),
    }),
    ironman: Object.freeze({
      archetype: 'ironman_mk85',
      defaultNameZh: '钢铁侠 MK-85',
      defaultTitleZh: '方舟反应堆 · 纳米脉冲战甲',
      defaultBattleCry: '「JARVIS，果园防御矩阵全功率启动！I am Iron Man.」',
      element: 'fire',
      emoji: '🦾',
      skinHex: '#FACC15',
      hairStyle: 'mk_helmet',
      hairHex: '#DC2626',
      eyeStyle: 'arc_visor',
      eyeHex: '#38BDF8',
      outfitHex: '#DC2626',
      capeHex: '#FACC15',
      auraHex: '#38BDF8',
      auraType: 'repulsor_beam',
      weaponType: 'palm_repulsor',
      palette: Object.freeze({
        K: '#1E1B18', R: '#DC2626', D: '#991B1B', G: '#FACC15', C: '#38BDF8',
        W: '#F0F9FF', O: '#F97316',
      }),
      rows0: Object.freeze([
        '....KKKKKKKK....',
        '...KRRRRRRRRK...',
        '..KRRGGGGGGGRK..',
        '..KRGGGGGGGGGRK.',
        '..KRGCCGGGCCGRK.',
        '..KRGGGGGGGGGRK.',
        '...KRRGKKGGRRK..',
        '..KRRRRRRRRRRK..',
        '.KGRRRRCWCRRRGK.',
        'KCRRRRRCWCRRRRKC',
        '.KDRRRRRRRRRRDK.',
        '..KGGGGGGGGGGK..',
        '...KRRK..KRRK...',
        '...KGGK..KGGK...',
        '...KRRK..KRRK...',
        '....CC....CC....',
      ]),
      rows1: Object.freeze([
        '...KKKKKKKKKK...',
        '..KRRRRRRRRRRK..',
        '..KRRGGGGGGGRK..',
        '..KRGCCGGGCCGRK.',
        '..KRGGGGGGGGGRK.',
        '...KRRGKKGGRRK..',
        '..KRRRRRRRRRRK..',
        '.KGRRRRCWCRRRGK.',
        'KWRRRRRCWCRRRRKW',
        '.KDRRRRRRRRRRDK.',
        '..KGGGGGGGGGGK..',
        '...KRRK..KRRK...',
        '...KGGK..KGGK...',
        '...KRRK..KRRK...',
        '...OOC....COO...',
        '....C......C....',
      ]),
    }),
    wukong: Object.freeze({
      archetype: 'monkey_king_wukong',
      defaultNameZh: '齐天大圣·孙悟空',
      defaultTitleZh: '凤翅紫金冠 · 如意镇园大圣',
      defaultBattleCry: '「俺老孙火眼金睛在此，看谁敢动咱果园半颗仙桃！」',
      element: 'fire',
      emoji: '🐵',
      skinHex: '#FDE68A',
      hairStyle: 'phoenix_crown',
      hairHex: '#F59E0B',
      eyeStyle: 'fiery_golden_eyes',
      eyeHex: '#EF4444',
      outfitHex: '#F59E0B',
      capeHex: '#DC2626',
      auraHex: '#FACC15',
      auraType: 'golden_cloud',
      weaponType: 'ruyi_jingubang',
      palette: Object.freeze({
        K: '#1C140E', G: '#F59E0B', Y: '#FDE047', R: '#EF4444', B: '#92400E',
        S: '#FDE68A', W: '#FFFFFF', C: '#DC2626',
      }),
      rows0: Object.freeze([
        '.RR..........RR.',
        '..RY..KKKK..YR..',
        '...YYKYYYYKYY..Y',
        '...KGGGGGGGGK.KY',
        '..KBBSSSSSSBBKKR',
        '..KBSRKSKSRSBKKR',
        '...KSSSSSSSSK.KR',
        '..KCCCCCCCCCCKKR',
        '.KGGGGYYYYGGGGKR',
        '.KGGGGGGGGGGGGKY',
        '..KBBBBYYBBBBK.Y',
        '...KGGGGGGGGK...',
        '....KBBKKBBK....',
        '....KWWKKWWK....',
        '....KKK..KKK....',
        '................',
      ]),
      rows1: Object.freeze([
        'RR............RR',
        '.RY...KKKK...YR.',
        '..YY.KYYYYK.YY.Y',
        '...KGGGGGGGGK.KY',
        '..KBBSSSSSSBBKKR',
        '..KBSRKSKSRSBKKR',
        '...KSSSSSSSSK.KR',
        '.CKCCCCCCCCCCCKR',
        '.KGGGGYYYYGGGGKY',
        '..KGGGGGGGGGGK.Y',
        '..KBBBBYYBBBBK..',
        '...KGGGGGGGGK...',
        '...KBBK..KBBK...',
        '...KWWK..KWWK...',
        '...KKK....KKK...',
        '................',
      ]),
    }),
    thanos: Object.freeze({
      archetype: 'thanos_titan',
      defaultNameZh: '灭霸',
      defaultTitleZh: '无限手套 · 泰坦星际霸主',
      defaultBattleCry: '「我是天命……弹指之间，本菜园的一切来犯者都会化为星尘！」',
      element: 'void',
      emoji: '🧤',
      skinHex: '#8B5CF6',
      hairStyle: 'gold_helm',
      hairHex: '#FACC15',
      eyeStyle: 'titan_gold',
      eyeHex: '#FDE047',
      outfitHex: '#1D4ED8',
      capeHex: '#F59E0B',
      auraHex: '#A855F7',
      weaponType: 'infinity_gauntlet',
      skills: Object.freeze([
        { name: '🧤 无限手套·响指抹除', element: 'void', power: 58, desc: '六颗无限宝石共鸣响指，瞬间震慑菜园强敌' },
        { name: '⚡ 力量宝石·泰坦重击', element: 'thunder', power: 54, desc: '紫色力量宝石爆发星际冲击波，守护核心田地' },
        { name: '🌀 空间宝石·星门降临', element: 'star', power: 52, desc: '撕裂空间传送门跨园采风，迅捷如风' },
      ]),
      palette: Object.freeze({
        K: '#0F172A', G: '#FACC15', D: '#B45309', P: '#9333EA', L: '#C084FC',
        B: '#1E3A8A', R: '#EF4444', C: '#38BDF8', E: '#22C55E', W: '#FEF08A',
      }),
      rows0: Object.freeze([
        '....KKKKKKKK....',
        '...KGGGGGGGGK...',
        '..KGGDGGGGDGGK..',
        '..KGLPPPPPPLGK..',
        '..KLPWPPPPWPLK..',
        '..KLPKPPPPKPLK..',
        '..KLLPPPPPPPLK..',
        '...KLPPLPPLPK...',
        '..KGGGBBBBGGGK..',
        '.KGGGBGGBGBGGGK.',
        '.KGGBBGGGGBBGGK.',
        '.KGRCEGBBGGPPPK.',
        '..KGGGBBBBGGPK..',
        '...KBBK..KBBK...',
        '...KGGK..KGGK...',
        '...KKK....KKK...',
      ]),
      rows1: Object.freeze([
        '....KKKKKKKK....',
        '...KGGGGGGGGK...',
        '..KGGDGGGGDGGK..',
        '..KGLPPPPPPLGK..',
        '..KLPWPPPPWPLK..',
        '..KLPKPPPPKPLK..',
        '..KLLPPPPPPPLK..',
        '...KLPPLPPLPK...',
        '.WKGGGBBBBGGGK..',
        'WKKGGBGGBGBGGGK.',
        '.KGGBBGGGGBBGGK.',
        '.KGRCEGBBGGPPPK.',
        '..KGGGBBBBGGPK..',
        '...KBBK..KBBK...',
        '...KGGK..KGGK...',
        '...KKK....KKK...',
      ]),
    }),
    spiderman: Object.freeze({
      archetype: 'spiderman_hero',
      defaultNameZh: '蜘蛛侠',
      defaultTitleZh: '友好邻居 · 蛛丝都市守护者',
      defaultBattleCry: '「能力越大，责任越大！蛛丝发射，菜园巡逻交给我啦！」',
      element: 'wind',
      emoji: '🕷️',
      skinHex: '#DC2626',
      hairStyle: 'spidey_mask',
      hairHex: '#DC2626',
      eyeStyle: 'spidey_lens',
      eyeHex: '#F8FAFC',
      outfitHex: '#DC2626',
      capeHex: '#2563EB',
      auraHex: '#EF4444',
      weaponType: 'web_shooter',
      skills: Object.freeze([
        { name: '🕸️ 蛛丝摆荡·神速采风', element: 'wind', power: 52, desc: '高频蛛丝飞檐走壁，跨园借智敏捷闪避' },
        { name: '⚡ 蜘蛛感应·先手预警', element: 'star', power: 48, desc: '提前感知守护宠动向，大幅提升潜行与闪避' },
        { name: '🕷️ 终极蛛网结界', element: 'void', power: 54, desc: '瞬间织出高韧性蛛网封锁护园防线' },
      ]),
      palette: Object.freeze({
        K: '#0F172A', R: '#DC2626', D: '#991B1B', W: '#F8FAFC', B: '#2563EB', S: '#93C5FD',
      }),
      rows0: Object.freeze([
        '....KKKKKKKK....',
        '...KRRRRRRRRK...',
        '..KRRDRRRRDRRK..',
        '..KRRKKRRKKRRK..',
        '..KRKWWKKWWKRK..',
        '..KRKWWKKWWKRK..',
        '..KRRKKRRKKRRK..',
        '...KRRRRRRRRK...',
        '..KBBBRRRRBBBK..',
        '.KBBBRRKKRRBBBK.',
        '.KRRRRRRRRRRRRK.',
        '.KWW.KBBBBK.WWK.',
        '.....KBBBBK.....',
        '...KBBK..KBBK...',
        '...KRRK..KRRK...',
        '...KKK....KKK...',
      ]),
      rows1: Object.freeze([
        '....KKKKKKKK....',
        '...KRRRRRRRRK...',
        '..KRRDRRRRDRRK..',
        '..KRRKKRRKKRRK..',
        '..KRKWWKKWWKRK..',
        '..KRKWWKKWWKRK..',
        '..KRRKKRRKKRRK..',
        '...KRRRRRRRRK...',
        '..KBBBRRRRBBBK..',
        '.KBBBRRKKRRBBBK.',
        '.KRRRRRRRRRRRRK.',
        'SWWW.KBBBBK.WWWS',
        '.....KBBBBK.....',
        '...KBBK..KBBK...',
        '...KRRK..KRRK...',
        '...KKK....KKK...',
      ]),
    }),
    doraemon: Object.freeze({
      archetype: 'doraemon_cat',
      defaultNameZh: '哆啦A梦',
      defaultTitleZh: '四次元口袋 · 未来百宝机器猫',
      defaultBattleCry: '「竹蜻蜓和任意门准备完毕！想要什么未来道具我都从口袋掏给你！」',
      element: 'star',
      emoji: '🔔',
      skinHex: '#0284C7',
      hairStyle: 'round_blue',
      hairHex: '#0284C7',
      eyeStyle: 'big_round',
      eyeHex: '#0F172A',
      outfitHex: '#FFFFFF',
      capeHex: '#EF4444',
      auraHex: '#38BDF8',
      weaponType: 'bamboo_copter',
      skills: Object.freeze([
        { name: '🚪 任意门·瞬移采风', element: 'star', power: 54, desc: '推开粉色任意门直达任意菜园，零阻力借智' },
        { name: '🚁 竹蜻蜓·云端巡园', element: 'wind', power: 50, desc: '空中俯瞰全园护卫，轻巧躲开障碍' },
        { name: '🔔 四次元百宝口袋', element: 'cyber', power: 56, desc: '随机掏出空气炮或放大灯，守护并增益团队' },
      ]),
      palette: Object.freeze({
        K: '#0F172A', B: '#0284C7', L: '#38BDF8', W: '#FFFFFF', R: '#EF4444', Y: '#FACC15',
      }),
      rows0: Object.freeze([
        '......YYYY......',
        '....KKKKKKKK....',
        '...KBBBBBBBBK...',
        '..KBBWWWWWWBBK..',
        '..KBWWKWWKWWBK..',
        '..KBWWWRRWWWBK..',
        '..KBWWWWWWWWBK..',
        '...KRRRRRRRRK...',
        '..KBBBYYYYBBBK..',
        '.KBBBWWWWWWBBBK.',
        '.KWWBWWKKWWBWWK.',
        '..KKBWWWWWWBKK..',
        '...KBBBBBBBBK...',
        '...KWWK..KWWK...',
        '...KKK....KKK...',
        '................',
      ]),
      rows1: Object.freeze([
        '....YYYYYYYY....',
        '....KKKKKKKK....',
        '...KBBBBBBBBK...',
        '..KBBWWWWWWBBK..',
        '..KBWWKWWKWWBK..',
        '..KBWWWRRWWWBK..',
        '..KBWWWWWWWWBK..',
        '...KRRRRRRRRK...',
        '..KBBBYYYYBBBK..',
        '.KBBBWWWWWWBBBK.',
        '.KWWBWWKKWWBWWK.',
        '..KKBWWWWWWBKK..',
        '...KBBBBBBBBK...',
        '...KWWK..KWWK...',
        '...KKK....KKK...',
        '................',
      ]),
    }),
    obito: Object.freeze({
      archetype: 'obito_uchiha',
      defaultNameZh: '宇智波带土',
      defaultTitleZh: '神威时空 · 旋涡面具护园影',
      defaultBattleCry: '「看清这只写轮眼吧……神威空间已开启，任何突袭都会直接穿过我的身体！」',
      element: 'void',
      emoji: '🌀',
      skinHex: '#FDE68A',
      hairStyle: 'obito_spiky_black',
      hairHex: '#1E293B',
      eyeStyle: 'kamui_sharingan',
      eyeHex: '#EF4444',
      outfitHex: '#111827',
      capeHex: '#DC2626',
      auraHex: '#F97316',
      auraType: 'kamui_vortex',
      weaponType: 'kamui_gunbai',
      palette: Object.freeze({
        K: '#0F172A', H: '#1E293B', O: '#F97316', D: '#C2410C', R: '#EF4444',
        C: '#111827', W: '#F8FAFC', P: '#7C3AED',
      }),
      rows0: Object.freeze([
        '...K.KKKKK.K....',
        '..KHKHHHHHKHK...',
        '..KHHHHHHHHHK...',
        '..KHOOOOOOOHK.P.',
        '..KOOODROOOOKPW.',
        '..KODODDOOODK.P.',
        '...KOOOOOOOK....',
        '..KCCCKKKCCCK...',
        '.KCCRRCCCRRCCK..',
        '.KCCCCCCCCCCCK..',
        '..KCCCRRRRRCCK..',
        '..KCCCCCCCCCK...',
        '...KCCK.KCCK....',
        '...KWWK.KWWK....',
        '...KKK...KKK....',
        '................',
      ]),
      rows1: Object.freeze([
        '..K..KKKKK..K...',
        '.KHK.HHHHH.KHK..',
        '..KHHHHHHHHHK.P.',
        '..KHOOOOOOOHKPWP',
        '..KOOODROOOOK.P.',
        '..KODODDOOODK...',
        '...KOOOOOOOK....',
        '.KKCCCKKKCCCKK..',
        '.KCCRRCCCRRCCK..',
        '..KCCCCCCCCCK...',
        '..KCCCRRRRRCCK..',
        '..KCCCCCCCCCK...',
        '..KCCK...KCCK...',
        '..KWWK...KWWK...',
        '..KKK.....KKK...',
        '................',
      ]),
    }),
    anya: Object.freeze({
      archetype: 'anya_forger',
      defaultNameZh: '阿尼亚·福杰',
      defaultTitleZh: '哇酷哇酷 · 伊甸读心花生灵',
      defaultBattleCry: '「哇酷哇酷！阿尼亚喜欢花生🥜，用读心术帮主人把最棒的 Skill 全部找到！」',
      element: 'star',
      emoji: '🥜',
      skinHex: '#FDE68A',
      hairStyle: 'anya_pink_cones',
      hairHex: '#F472B6',
      eyeStyle: 'emerald_sparkle',
      eyeHex: '#22C55E',
      outfitHex: '#1E293B',
      capeHex: '#FACC15',
      auraHex: '#F472B6',
      auraType: 'telepathy_stars',
      weaponType: 'golden_peanut',
      palette: Object.freeze({
        K: '#1E1B18', H: '#F472B6', L: '#FBCFE8', G: '#FACC15', S: '#FDE68A',
        E: '#22C55E', W: '#FFFFFF', D: '#1E293B', R: '#EF4444', N: '#D97706',
      }),
      rows0: Object.freeze([
        '..KK........KK..',
        '.KGK.KKKKKK.KGK.',
        '..KKHLLLLLLHKK..',
        '.KHHHHHHHHHHHHK.',
        '.KHHKSSSSSSKHHK.',
        '.KHKSEWSSWESKHK.',
        '..KKSRSSSSRSKK..',
        '...KSSSRRSSSK...',
        '..KDDGDDDDGDDK.N',
        '.KDDDDGGGGDDDDKG',
        '.KDDDDDDDDDDDDKN',
        '..KDDGDDDDGDDK..',
        '...KWWK..KWWK...',
        '...KDDK..KDDK...',
        '...KKK....KKK...',
        '................',
      ]),
      rows1: Object.freeze([
        '.KK..........KK.',
        '.KGK.KKKKKK.KGK.',
        '..KKHLLLLLLHKK.G',
        '.KHHHHHHHHHHHHKG',
        '.KHHKSSSSSSKHHK.',
        '.KHKSEWSSWESKHK.',
        '..KKSRSSSSRSKK..',
        '...KSSSRRSSSK.N.',
        '.KKDDGDDDDGDDKG.',
        '.KDDDDGGGGDDDDKN',
        '..KDDDDDDDDDDK..',
        '..KDDGDDDDGDDK..',
        '..KWWK....KWWK..',
        '..KDDK....KDDK..',
        '..KKK......KKK..',
        '................',
      ]),
    }),
    itachi: Object.freeze({
      archetype: 'itachi_uchiha',
      defaultNameZh: '宇智波鼬',
      defaultTitleZh: '月读天照 · 晓鸦幻术守望者',
      defaultBattleCry: '「你已经身处我的月读之中了……这片田园，由我暗中守护。」',
      element: 'fire',
      emoji: '🌙',
      skinHex: '#FFEDD5',
      hairStyle: 'itachi_long_black',
      hairHex: '#1E293B',
      eyeStyle: 'mangekyo_sharingan',
      eyeHex: '#DC2626',
      outfitHex: '#111827',
      capeHex: '#DC2626',
      auraHex: '#DC2626',
      auraType: 'amaterasu_crows',
      weaponType: 'totsuka_blade',
      palette: Object.freeze({
        K: '#0F172A', H: '#1E293B', S: '#FFEDD5', R: '#DC2626', C: '#111827',
        M: '#94A3B8', W: '#F8FAFC',
      }),
      rows0: Object.freeze([
        '....KKKKKKKK....',
        '...KHHHHHHHHK...',
        '..KHHMMMMMMHHK..',
        '..KHKKKKKKKKHK..',
        '..KHKSSSSSSKHK..',
        '..KHKSRSSRSKHK..',
        '..KHKSSSSSSKHK..',
        '..KCCCKKKCCCK...',
        '.KCCRRCCCRRCCK..',
        '.KCCCCCCCCCCCK..',
        '..KCCCRRRRCCCK..',
        '..KCCCCCCCCCK...',
        '...KCCK.KCCK....',
        '...KWWK.KWWK....',
        '...KKK...KKK....',
        '................',
      ]),
      rows1: Object.freeze([
        '...KKKKKKKKKK...',
        '..KHHHHHHHHHHK.K',
        '..KHHMMMMMMHHKKK',
        '..KHKKKKKKKKHK..',
        '..KHKSSSSSSKHK..',
        '..KHKSRSSRSKHK..',
        '..KHKSSSSSSKHK..',
        '.KKCCCKKKCCCKK..',
        '.KCCRRCCCRRCCK..',
        '..KCCCCCCCCCK...',
        '..KCCCRRRRCCCK..',
        '..KCCCCCCCCCK...',
        '..KCCK...KCCK...',
        '..KWWK...KWWK...',
        '..KKK.....KKK...',
        '................',
      ]),
    }),
    luffy: Object.freeze({
      archetype: 'luffy_strawhat',
      defaultNameZh: '蒙奇·D·路飞',
      defaultTitleZh: '草帽船长 · 橡胶五档冒险王',
      defaultBattleCry: '「我是要成为 Skill 海贼王的男人！橡胶橡胶——采风大乱打！」',
      element: 'fire',
      emoji: '👒',
      skinHex: '#FDE68A',
      hairStyle: 'straw_hat',
      hairHex: '#FACC15',
      eyeStyle: 'bright_smile',
      eyeHex: '#1E1B18',
      outfitHex: '#EF4444',
      capeHex: '#2563EB',
      auraHex: '#FACC15',
      auraType: 'gear5_clouds',
      weaponType: 'gomu_fist',
      palette: Object.freeze({
        K: '#1E1B18', Y: '#FACC15', R: '#EF4444', H: '#1E293B', S: '#FDE68A',
        B: '#2563EB', W: '#F8FAFC',
      }),
      rows0: Object.freeze([
        '....KKKKKKKK....',
        '...KYYYYYYYYK...',
        '..KRRRRRRRRRRK..',
        '.KKYYYYYYYYYYKK.',
        '..KHHHHHHHHHHK..',
        '..KHKSKSSKSKHK..',
        '...KSSWWWWSSK...',
        '..KRRKSSSSKRRK..',
        '.KRRRRKSSKRRRRK.',
        '..KRRRYKKYRRRK..',
        '...KBBBBBBBBK...',
        '...KBBK..KBBK...',
        '...KSSK..KSSK...',
        '...KYYK..KYYK...',
        '...KKK....KKK...',
        '................',
      ]),
      rows1: Object.freeze([
        '...KKKKKKKKKK...',
        '..KYYYYYYYYYYK..',
        '.KRRRRRRRRRRRRK.',
        'KKYYYYYYYYYYYYKK',
        '..KHHHHHHHHHHK..',
        '..KHKSKSSKSKHK..',
        '...KSSWWWWSSK...',
        '.KKRRKSSSSKRRKK.',
        '.KRRRRKSSKRRRRK.',
        '..KRRRYKKYRRRK..',
        '...KBBBBBBBBK...',
        '..KBBK....KBBK..',
        '..KSSK....KSSK..',
        '..KYYK....KYYK..',
        '..KKK......KKK..',
        '................',
      ]),
    }),
    sasuke: Object.freeze({
      archetype: 'sasuke_uchiha',
      defaultNameZh: '宇智波佐助',
      defaultTitleZh: '六道雷切 · 须佐护园剑灵',
      defaultBattleCry: '「千鸟鸣响之时，这片果圃的星光谁也休想染指！」',
      element: 'thunder',
      emoji: '⚡',
      skinHex: '#FDE68A',
      hairStyle: 'uchiha_spiky_ducktail',
      hairHex: '#0F172A',
      eyeStyle: 'rinnegan_sharingan',
      eyeHex: '#EF4444',
      outfitHex: '#312E81',
      capeHex: '#581C87',
      auraHex: '#A855F7',
      auraType: 'susanoo_lightning',
      weaponType: 'kusanagi_katana',
      palette: Object.freeze({
        K: '#0F172A', H: '#1E293B', S: '#FDE68A', P: '#A855F7', R: '#EF4444',
        W: '#F8FAFC', O: '#312E81', C: '#9333EA', A: '#38BDF8', B: '#CBD5E1',
      }),
      rows0: Object.freeze([
        '..K..KKKKK..K...',
        '.KHK.KHHHHKKHK..',
        'KKHHKKHHHHHHKK..',
        '.KHHHKKKKKKKK.A.',
        '..KHKSKSSSSKSKAA',
        '..KKSPKSSSKRSK.A',
        '...KSSSSSSSSK..B',
        '..PKOOWWWWOOOKBB',
        '.APKOOWWWWOOOKB.',
        'AA.KOCCCCCCCOKK.',
        '.A.KOOOOOOOOOK..',
        '...KOOOKKKOOOK..',
        '....KOOK..KOOK..',
        '....KWWK..KWWK..',
        '....KKK....KKK..',
        '..P..........P..',
      ]),
      rows1: Object.freeze([
        '.K...KKKKK...K..',
        'KHK..KHHHHK.KHK.',
        'KKHHKKHHHHHHKK.A',
        '.KHHHKKKKKKKK.AA',
        '..KHKSKSSSSKSK.A',
        '..KKSPKSSSKRSK..',
        '...KSSSSSSSSK..B',
        '.APKOOWWWWOOOKBB',
        'AA.KOOWWWWOOOKB.',
        '.A.KOCCCCCCCOKK.',
        '...KOOOOOOOOOK..',
        '...KOOOKKKOOOK..',
        '...KOOK....KOOK.',
        '...KWWK....KWWK.',
        '...KKK......KKK.',
        '.P............P.',
      ]),
    }),
    naruto: Object.freeze({
      archetype: 'naruto_sage',
      defaultNameZh: '漩涡鸣人',
      defaultTitleZh: '九喇嘛仙人 · 螺旋护园灵',
      defaultBattleCry: '「说到做到就是我的忍道！螺旋丸护园阵全开！」',
      element: 'wind',
      emoji: '🌀',
      skinHex: '#FDE68A',
      hairStyle: 'golden_spiky',
      hairHex: '#FACC15',
      eyeStyle: 'sage_amber',
      eyeHex: '#0284C7',
      outfitHex: '#F97316',
      capeHex: '#FEF08A',
      auraHex: '#FACC15',
      auraType: 'kurama_chakra',
      weaponType: 'rasenshuriken',
      palette: Object.freeze({
        K: '#1E1B18', H: '#FACC15', S: '#FDE68A', E: '#0284C7', W: '#F8FAFC',
        O: '#F97316', C: '#334155', A: '#38BDF8', R: '#EF4444',
      }),
      rows0: Object.freeze([
        '..K.KH.HK.HK....',
        '.KHHKHHHHKHHK...',
        '.KHHHHHHHHHHK...',
        '..KCCCCCCCCCK...',
        '..KCWWWWWWWCK.A.',
        '..KSSKSSSKSSKAAA',
        '..KSESSSSSESK.A.',
        '...KSSSSSSSSK...',
        '..KOOOKKKOOOK...',
        '..KOOOOOOOOOK...',
        '..KOOOKKKOOOK...',
        '...KKKKKKKKK....',
        '....KOOK.KOOK...',
        '....KCCK.KCCK...',
        '....KKK...KKK...',
        '................',
      ]),
      rows1: Object.freeze([
        '.K..KH.HK..HK...',
        '.KHHKHHHHKHHK...',
        '..KCCCCCCCCCK.A.',
        '..KCWWWWWWWCKAWW',
        '..KSSKSSSKSSK.A.',
        '..KSESSSSSESK...',
        '...KSSSSSSSSK...',
        '..KOOOKKKOOOK...',
        '.KKOOOOOOOOOKK..',
        '..KOOOKKKOOOK...',
        '...KKKKKKKKK....',
        '...KOOK...KOOK..',
        '...KCCK...KCCK..',
        '...KKK.....KKK..',
        '................',
        '................',
      ]),
    }),
    gojo: Object.freeze({
      archetype: 'gojo_six_eyes',
      defaultNameZh: '五条悟',
      defaultTitleZh: '六眼无下限 · 星界守护师',
      defaultBattleCry: '「大丈夫，毕竟我是最强的！无下限术式已笼罩整片果园✨」',
      element: 'void',
      emoji: '🤞',
      skinHex: '#FEF3C7',
      hairStyle: 'snow_spiky',
      hairHex: '#F8FAFC',
      eyeStyle: 'six_eyes_cyan',
      eyeHex: '#38BDF8',
      outfitHex: '#1E293B',
      capeHex: '#7C3AED',
      auraHex: '#38BDF8',
      auraType: 'infinite_void',
      weaponType: 'hollow_purple_orb',
      palette: Object.freeze({
        K: '#0F172A', H: '#F8FAFC', S: '#FEF3C7', E: '#38BDF8', O: '#1E293B',
        P: '#A855F7', C: '#6366F1',
      }),
      rows0: Object.freeze([
        '..K.KHHHHK.K....',
        '.KHHKHHHHKHHK...',
        '.KHHHHHHHHHHK...',
        '..KHHHHHHHHK....',
        '..KKKKKKKKKK..P.',
        '..KKEKSSSKEKKPPP',
        '...KSSSSSSSSK.P.',
        '..KOOOOOOOOOK...',
        '..KOOCOOOOOCK...',
        '..KOOOOOOOOOK...',
        '...KOOOOOOOK....',
        '...KOOOKOOOK....',
        '....KOOKKOOK....',
        '....KKKKKKKK....',
        '................',
        '..E..........P..',
      ]),
      rows1: Object.freeze([
        '.K..KHHHHK..K...',
        '.KHHKHHHHKHHK.P.',
        '.KHHHHHHHHHHKPPP',
        '..KKKKKKKKKK..P.',
        '..KKEKSSSKEKK...',
        '...KSSSSSSSSK...',
        '..KOOOOOOOOOK...',
        '.KKOOCOOOOOCKK..',
        '..KOOOOOOOOOK...',
        '...KOOOOOOOK....',
        '...KOOOKOOOK....',
        '...KOOK..KOOK...',
        '...KKKK..KKKK...',
        '................',
        '.P............E.',
        '................',
      ]),
    }),
    pikachu: Object.freeze({
      archetype: 'pikachu_thunder',
      defaultNameZh: '皮卡丘',
      defaultTitleZh: '十万伏特 · 雷光护园电鼠',
      defaultBattleCry: '「皮卡——皮卡丘⚡！十万伏特星光电网准备完毕！」',
      element: 'thunder',
      emoji: '⚡',
      skinHex: '#FDE047',
      hairStyle: 'black_tip_ears',
      hairHex: '#FDE047',
      eyeStyle: 'spark_round',
      eyeHex: '#1E1B18',
      outfitHex: '#EAB308',
      capeHex: '#EF4444',
      auraHex: '#FACC15',
      auraType: 'thunderbolt',
      weaponType: 'lightning_tail',
      palette: Object.freeze({
        K: '#1E1B18', Y: '#FDE047', D: '#EAB308', R: '#EF4444', W: '#FFFFFF', B: '#78350F',
      }),
      rows0: Object.freeze([
        '..KK........KK..',
        '.KYK........KYK.',
        '.KYYK......KYYK.',
        '..KYYKKKKKKYYK..',
        '..KYYYYYYYYYYK..',
        '.KYYWKYYYYKWYYK.',
        '.KYRYYYYYYYYRYK.',
        '..KYYYYKKYYYYK.Y',
        '..KYYYYYYYYYYKYY',
        '...KYYBBBBYYKYD.',
        '...KYYYYYYYYKD..',
        '...KDDDDDDDDK...',
        '....KYYKKYYK....',
        '....KDD..DDK....',
        '....KKK..KKK....',
        '................',
      ]),
      rows1: Object.freeze([
        '.KK..........KK.',
        '.KYK........KYK.',
        '..KYYKKKKKKYYK.Y',
        '..KYYYYYYYYYYKYY',
        '.KYYWKYYYYKWYYK.',
        '.KYRYYYYYYYYRYK.',
        '..KYYYYKKYYYYKY.',
        '..KYYYYYYYYYYKD.',
        '...KYYBBBBYYK...',
        '...KYYYYYYYYK...',
        '...KDDDDDDDDK...',
        '...KYYK..KYYK...',
        '...KDDK..KDDK...',
        '...KKK....KKK...',
        '................',
        '................',
      ]),
    }),
    doraemon: Object.freeze({
      archetype: 'doraemon_pocket',
      defaultNameZh: '哆啦A梦',
      defaultTitleZh: '四次元百宝袋 · 未来守护猫',
      defaultBattleCry: '「噔噔噔噔噔🔔！任意门与空气炮已就绪，果园交给我吧！」',
      element: 'cyber',
      emoji: '🔔',
      skinHex: '#FFFFFF',
      hairStyle: 'round_blue_dome',
      hairHex: '#0EA5E9',
      eyeStyle: 'twin_oval',
      eyeHex: '#0F172A',
      outfitHex: '#0EA5E9',
      capeHex: '#EF4444',
      auraHex: '#38BDF8',
      auraType: '4d_gadget_glow',
      weaponType: 'air_cannon',
      palette: Object.freeze({
        K: '#0F172A', B: '#0EA5E9', D: '#0284C7', W: '#FFFFFF', R: '#EF4444', G: '#FACC15',
      }),
      rows0: Object.freeze([
        '....KKKKKKKK....',
        '..KKBBBBBBBBKK..',
        '.KBBBBBBBBBBBBK.',
        '.KBBWWKKKKWWBBK.',
        '.KBBWKWWWWKWBBK.',
        '.KBWWWWRRWWWWBK.',
        '..KBWWWWWWWWBK..',
        '..KRRRRGGRRRRK..',
        '.KWBBWWWWWWBBWK.',
        '.KKBWWKKKKWWBKK.',
        '..KBWWWWWWWWBK..',
        '..KBBBBBBBBBBK..',
        '...KBBBKKBBBK...',
        '...KWWK..KWWK...',
        '...KKKK..KKKK...',
        '................',
      ]),
      rows1: Object.freeze([
        '...GGKKKKKKGG...',
        '..KKBBBBBBBBKK..',
        '.KBBBBBBBBBBBBK.',
        '.KBBWWKKKKWWBBK.',
        '.KBBWKWWWWKWBBK.',
        '.KBWWWWRRWWWWBK.',
        '..KRRRRGGRRRRK..',
        'KW.BBWWWWWWBB.WK',
        'KK.BWWKKKKWWB.KK',
        '..KBWWWWWWWWBK..',
        '..KBBBBBBBBBBK..',
        '...KBBBKKBBBK...',
        '..KWWK....KWWK..',
        '..KKKK....KKKK..',
        '................',
        '................',
      ]),
    }),
    spongebob: Object.freeze({
      archetype: 'spongebob_square',
      defaultNameZh: '海绵宝宝',
      defaultTitleZh: '比奇堡蟹堡王 · 元气海绵星',
      defaultBattleCry: '「我准备好啦！我准备好啦🧽✨！美味星光汉堡出炉咯！」',
      element: 'nature',
      emoji: '🧽',
      skinHex: '#FDE047',
      hairStyle: 'porous_square',
      hairHex: '#FDE047',
      eyeStyle: 'ocean_blue_big',
      eyeHex: '#38BDF8',
      outfitHex: '#78350F',
      capeHex: '#EF4444',
      auraHex: '#FACC15',
      auraType: 'jellyfish_bubbles',
      weaponType: 'golden_spatula',
      palette: Object.freeze({
        K: '#1E1B18', Y: '#FDE047', P: '#CA8A04', W: '#FFFFFF', E: '#38BDF8', R: '#EF4444', B: '#78350F',
      }),
      rows0: Object.freeze([
        '..KKKKKKKKKKKK..',
        '..KYYPYYYYYYPK..',
        '..KYYYYYYYYYYK..',
        '..KYWWKYYKWWYK..',
        '..KYWEKYYKEWYK..',
        '..KYYYYYYYYYYK..',
        '..KYYKKKKKKYYK..',
        '..KYPYYWWYYPYK..',
        '.WKYYYYYYYYYYKW.',
        '..KWWWWRRWWWWK..',
        '..KBBBBRRBBBBK..',
        '..KBBBBBBBBBBK..',
        '....KYK..KYK....',
        '....KWK..KWK....',
        '...KKKK..KKKK...',
        '................',
      ]),
      rows1: Object.freeze([
        '................',
        '..KKKKKKKKKKKK..',
        '..KYYPYYYYYYPK..',
        '..KYWWKYYKWWYK..',
        '..KYWEKYYKEWYK..',
        '..KYYYYYYYYYYK..',
        '..KYYKKKKKKYYK..',
        'WK.YPYYWWYYPY.KW',
        '..KWWWWRRWWWWK..',
        '..KBBBBRRBBBBK..',
        '..KBBBBBBBBBBK..',
        '...KYK....KYK...',
        '...KWK....KWK...',
        '..KKKK....KKKK..',
        '................',
        '................',
      ]),
    }),
    miku: Object.freeze({
      archetype: 'hatsune_miku',
      defaultNameZh: '初音未来',
      defaultTitleZh: '电子歌姬 · 星音律动守护灵',
      defaultBattleCry: '「世界第一的星光旋律开唱啦🎵！用歌声守护整座花园！」',
      element: 'wind',
      emoji: '🎵',
      skinHex: '#FEF3C7',
      hairStyle: 'turquoise_twintails',
      hairHex: '#14B8A6',
      eyeStyle: 'aqua_idol',
      eyeHex: '#14B8A6',
      outfitHex: '#CBD5E1',
      capeHex: '#EC4899',
      auraHex: '#2DD4BF',
      auraType: 'sonic_notes',
      weaponType: 'cyber_microphone',
      palette: Object.freeze({
        K: '#0F172A', T: '#14B8A6', C: '#2DD4BF', S: '#FEF3C7', P: '#EC4899', G: '#CBD5E1', D: '#1E293B',
      }),
      rows0: Object.freeze([
        '....KKKKKKKK....',
        '..PKTTTTTTTTKP..',
        '.KTTCCCCCCCCCTK.',
        'KTCTTTTTTTTTTCTK',
        'KTCKSSKTTKSSKCTK',
        'KTCSSTKSSKTSSCTK',
        'KT..KSSSSSSK..TK',
        'KT..KGGTTGGK..TK',
        'KT.KSGGTTGGSK.TK',
        'KC.KKGGTTGGKK.CK',
        'K..KDDDDDDDDK..K',
        '...KTTTTTTTTK...',
        '....KSS..SSK....',
        '....KDD..DDK....',
        '....KKK..KKK....',
        '................',
      ]),
      rows1: Object.freeze([
        '.P..KKKKKKKK..P.',
        '..PKTTTTTTTTKP..',
        'KTCTCCCCCCCCCTCK',
        'KTCTTTTTTTTTTCTK',
        'KT.KSSKTTKSSK.TK',
        'KT.SSTKSSKTSS.TK',
        'KC..KSSSSSSK..CK',
        'K...KGGTTGGK...K',
        '...KSGGTTGGSK...',
        '...KKDDDDDDKK...',
        '...KTTTTTTTTK...',
        '...KSSK..KSSK...',
        '...KDDK..KDDK...',
        '...KKK....KKK...',
        '................',
        '................',
      ]),
    }),
    batman: Object.freeze({
      archetype: 'dark_knight_batman',
      defaultNameZh: '蝙蝠侠',
      defaultTitleZh: '暗夜骑士 · 哥谭战术守护者',
      defaultBattleCry: '「I am Batman. 蝙蝠雷达已锁定整座果园边界。」',
      element: 'void',
      emoji: '🦇',
      skinHex: '#FDE68A',
      hairStyle: 'bat_cowl',
      hairHex: '#090D16',
      eyeStyle: 'detective_white_slit',
      eyeHex: '#F8FAFC',
      outfitHex: '#334155',
      capeHex: '#0F172A',
      auraHex: '#FACC15',
      auraType: 'bat_signal',
      weaponType: 'batarang',
      palette: Object.freeze({
        K: '#090D16', D: '#1E293B', G: '#475569', W: '#F8FAFC', Y: '#FACC15', S: '#FDE68A',
      }),
      rows0: Object.freeze([
        '...KK......KK...',
        '...KDK....KDK...',
        '...KDDKKKKDDK...',
        '..KDDDDDDDDDDK..',
        '..KDDWWDDWWDDK..',
        '..KDDSSSSSSDDK..',
        '...KKSSSSSSKK...',
        '.KKDDDDDDDDDDKK.',
        'KDDGGYYYYYYGGDDK',
        'KDDGGGGKKGGGGDDK',
        'KDDYYYYYYYYYYDDK',
        'KDDDGGGGGGGGDDDK',
        'K.KDGGK..KGGDK.K',
        '...KDDK..KDDK...',
        '...KKKK..KKKK...',
        '................',
      ]),
      rows1: Object.freeze([
        '...KK......KK...',
        '...KDK....KDK...',
        '..KDDDKKKKDDDK..',
        '..KDDWWDDWWDDK..',
        '..KDDSSSSSSDDK..',
        '...KKSSSSSSKK...',
        'KKDDDDDDDDDDDDKK',
        'KDDGGYYYYYYGGDDK',
        'KDDGGGGKKGGGGDDK',
        'KDDYYYYYYYYYYDDK',
        'KKDDGGGGGGGGDDKK',
        'K..KGGK..KGGK..K',
        '...KDDK..KDDK...',
        '..KKKK....KKKK..',
        '................',
        '................',
      ]),
    }),
    ultraman: Object.freeze({
      archetype: 'ultraman_tiga',
      defaultNameZh: '迪迦奥特曼',
      defaultTitleZh: '光之巨人 · 哉佩利敖护园神',
      defaultBattleCry: '「恰——✨！相信光吧，哉佩利敖光线守护全团星光！」',
      element: 'star',
      emoji: '🦸',
      skinHex: '#E2E8F0',
      hairStyle: 'ultra_crest',
      hairHex: '#E2E8F0',
      eyeStyle: 'luminous_oval',
      eyeHex: '#FEF08A',
      outfitHex: '#EF4444',
      capeHex: '#4F46E5',
      auraHex: '#38BDF8',
      auraType: 'spacium_ray',
      weaponType: 'zepellion_beam',
      palette: Object.freeze({
        K: '#0F172A', S: '#E2E8F0', G: '#94A3B8', Y: '#FEF08A', R: '#EF4444', P: '#4F46E5', C: '#38BDF8',
      }),
      rows0: Object.freeze([
        '.......SS.......',
        '.....KKSSKK.....',
        '...KKSSSSSSKK...',
        '..KSSSSSSSSSSK..',
        '..KSYYSSSSYYKS..',
        '..KSYYSSSSYYKS..',
        '...KSSSSSSSSK...',
        '..KRRSSSSSSRRK..',
        '.KRRRPPCCPPPRRK.',
        '.KSSSRRRRRRSSSK.',
        '..KSSPPPPPPSSK..',
        '...KSSSSSSSSK...',
        '....KRRKKRRK....',
        '....KSS..SSK....',
        '....KRR..RRK....',
        '................',
      ]),
      rows1: Object.freeze([
        '.......SS.......',
        '.....KKSSKK...CC',
        '...KKSSSSSSKK.CC',
        '..KSYYSSSSYYKS..',
        '..KSYYSSSSYYKS..',
        '...KSSSSSSSSK...',
        '..KRRSSSSSSRRK..',
        '.KRRRPPCCPPPRRKC',
        '.KSSSRRRRRRSSSKC',
        '..KSSPPPPPPSSK..',
        '...KSSSSSSSSK...',
        '...KRRK..KRRK...',
        '...KSSK..KSSK...',
        '...KRRK..KRRK...',
        '................',
        '................',
      ]),
    }),
    gundam: Object.freeze({
      archetype: 'freedom_gundam',
      defaultNameZh: '自由高达',
      defaultTitleZh: '全炮门展开 · 星枢浮游机甲',
      defaultBattleCry: '「目标锁定！高能光束军刀与浮游护盾全频展开！」',
      element: 'cyber',
      emoji: '🤖',
      skinHex: '#F8FAFC',
      hairStyle: 'v_fin_antenna',
      hairHex: '#FACC15',
      eyeStyle: 'emerald_sensor',
      eyeHex: '#10B981',
      outfitHex: '#2563EB',
      capeHex: '#EF4444',
      auraHex: '#38BDF8',
      auraType: 'hi_mat_wings',
      weaponType: 'beam_saber',
      palette: Object.freeze({
        K: '#0F172A', W: '#F8FAFC', B: '#2563EB', R: '#EF4444', Y: '#FACC15', E: '#10B981', C: '#EC4899', G: '#94A3B8',
      }),
      rows0: Object.freeze([
        '..YY........YY..',
        '...YY..RR..YY...',
        '....KKKKKKKK....',
        '...KWWWWWWWWK..C',
        '..KWEEWWWWEEWK.C',
        '..KWWWWRRWWWWK.C',
        '...KKKKKKKKKK.KC',
        '.KKWWBBBBBBWWKKG',
        'KBBWBBYYYYBBWBBK',
        'K.KBBBBBBBBBBK..',
        '...KWWWRRWWWK...',
        '...KWWWWWWWWK...',
        '....KWWKKWWK....',
        '....KBB..BBK....',
        '....KRR..RRK....',
        '................',
      ]),
      rows1: Object.freeze([
        '.YY..........YY.',
        '..YY...RR...YY.C',
        '....KKKKKKKK...C',
        '...KWWWWWWWWK..C',
        '..KWEEWWWWEEWK.C',
        '..KWWWWRRWWWWKKG',
        '.KKWWBBBBBBWWKK.',
        'KBBWBBYYYYBBWBBK',
        'K.KBBBBBBBBBBK.K',
        '...KWWWRRWWWK...',
        '...KWWWWWWWWK...',
        '...KWWK..KWWK...',
        '...KBBK..KBBK...',
        '...KRRK..KRRK...',
        '................',
        '................',
      ]),
    }),
    mecha: Object.freeze({
      archetype: 'astral_mecha',
      defaultNameZh: '零号星枢机甲',
      defaultTitleZh: '浮游矩阵 · 全频护园高达',
      defaultBattleCry: '「哔哔！护田核心全功率运转，星光损耗率零！」',
      element: 'cyber',
      emoji: '🤖',
      skinHex: '#CBD5E1',
      hairStyle: 'v_fin_crest',
      hairHex: '#FACC15',
      eyeStyle: 'cyber_visor',
      eyeHex: '#22D3EE',
      outfitHex: '#334155',
      capeHex: '#38BDF8',
      auraHex: '#22D3EE',
      auraType: 'funnel_drones',
      weaponType: 'beam_saber',
      palette: Object.freeze({
        K: '#0F172A', G: '#FACC15', D: '#334155', B: '#64748B', C: '#22D3EE',
        W: '#F8FAFC', R: '#EF4444',
      }),
      rows0: Object.freeze([
        '....KG....GK....',
        '.....KGGGGK.....',
        '...KKKKKKKKKK...',
        '..KDDDDDDDDDDK..',
        '..KDCCCCCCCCDK.C',
        '..KDCWWWWWWCDK.C',
        '...KDDDDDDDDK.KC',
        '.KKBBBBBBBBBBKKG',
        'KCKBBBBCGCBBBBK.',
        'K.KBBBBBBBBBBK..',
        '...KDDDKKDDDK...',
        '...KBBB..BBBK...',
        '...KRRR..RRRK...',
        '................',
        '................',
        '................',
      ]),
      rows1: Object.freeze([
        '...KG......GK..C',
        '.....KGGGGK....C',
        '...KKKKKKKKKK..C',
        '..KDCCCCCCCCDK.C',
        '..KDCWWWWWWCDKKG',
        '...KDDDDDDDDK...',
        '.KKBBBBBBBBBBKK.',
        'KCKBBBBCGCBBBBKC',
        '..KBBBBBBBBBBK..',
        '...KDDDKKDDDK...',
        '...KBBK..KBBK...',
        '...KRRK..KRRK...',
        '....C......C....',
        '................',
        '................',
        '................',
      ]),
    }),
    crawler_bot: Object.freeze({
      archetype: 'cyber_spider_bot',
      defaultNameZh: '赛博机械蛛',
      defaultTitleZh: '全网并发 · 八足光学巡猎灵',
      defaultBattleCry: '「咔嚓咔嚓🕸️！并发嗅探矩阵已铺开，全园死角零遗漏！」',
      element: 'cyber',
      emoji: '🕷️',
      skinHex: '#334155',
      hairStyle: 'optic_dome',
      hairHex: '#22D3EE',
      eyeStyle: 'compound_laser',
      eyeHex: '#EF4444',
      outfitHex: '#1E293B',
      capeHex: '#22D3EE',
      auraHex: '#22D3EE',
      auraType: 'data_web',
      weaponType: 'plasma_fangs',
      palette: Object.freeze({
        K: '#0F172A', D: '#1E293B', M: '#64748B', C: '#22D3EE', R: '#EF4444', G: '#10B981', W: '#F8FAFC',
      }),
      rows0: Object.freeze([
        '......CCCC......',
        '....KKDDDDKK....',
        '...KDDMMMMDDK...',
        '..KDDGGGGGGDDK..',
        '..KDRKWKKWKRKDK.',
        '..KDRRKKKKRRDK..',
        '.CKKDDDDDDDDKKC.',
        'CK.KDDCCCCDDK.KC',
        'K.CKDDDDDDDDKC.K',
        '..K.KKKKKKKK.K..',
        '.CK..KK..KK..KC.',
        'CK..KK....KK..KC',
        'K...K......K...K',
        '................',
        '................',
        '................',
      ]),
      rows1: Object.freeze([
        '.....CCCCCC.....',
        '....KKDDDDKK....',
        '...KDDMMMMDDK...',
        '..KDDGGGGGGDDK..',
        '.CKDRKWKKWKRKDKC',
        'CK.KDRRKKRRDK.KC',
        'K..KDDDDDDDDK..K',
        '..CKDDCCCCDDKC..',
        '.CK.KKKKKKKK.KC.',
        'CK..KK....KK..KC',
        'K..KK......KK..K',
        '...K........K...',
        '................',
        '................',
        '................',
        '................',
      ]),
    }),
    quant_bull: Object.freeze({
      archetype: 'quant_golden_bull',
      defaultNameZh: '华尔街金牛机甲',
      defaultTitleZh: '高频阿尔法 · 黄金镇园神牛',
      defaultBattleCry: '「哞——🐂✨！多头长阳护盾拉满，今日星光收益全线飘红！」',
      element: 'fire',
      emoji: '🐂',
      skinHex: '#FACC15',
      hairStyle: 'golden_bull_horns',
      hairHex: '#FEF08A',
      eyeStyle: 'emerald_ticker',
      eyeHex: '#22C55E',
      outfitHex: '#D97706',
      capeHex: '#EF4444',
      auraHex: '#FACC15',
      auraType: 'alpha_candles',
      weaponType: 'golden_horns',
      palette: Object.freeze({
        K: '#1C140E', G: '#FACC15', B: '#D97706', Y: '#FEF08A', E: '#22C55E', R: '#EF4444', W: '#FFFFFF',
      }),
      rows0: Object.freeze([
        '.YY..........YY.',
        'KYYK..KKKK..KYYK',
        '.KYYKKGGGGKKYYK.',
        '..KKGGGGGGGGKK..',
        '..KGGEEGGEEGGK..',
        '..KGGGGGGGGGGK..',
        '...KBBBBBBBBK...',
        '..WKBBYYYYBBKW..',
        '.KKGGGGGGGGGGKK.',
        'KBBGGGRRRRGGGBBK',
        'KK.KGGGGGGGGK.KK',
        '...KGGGKKGGGK...',
        '...KBBK..KBBK...',
        '...KKKK..KKKK...',
        '................',
        '................',
      ]),
      rows1: Object.freeze([
        'YY............YY',
        'KYYK..KKKK..KYYK',
        '.KYYKKGGGGKKYYK.',
        '..KGGEEGGEEGGK..',
        '..KGGGGGGGGGGK..',
        '.WWKBBBBBBBBKWW.',
        '..WKBBYYYYBBKW..',
        '.KKGGGGGGGGGGKK.',
        'KBBGGGRRRRGGGBBK',
        '...KGGGGGGGGK...',
        '...KGGGKKGGGK...',
        '..KBBK....KBBK..',
        '..KKKK....KKKK..',
        '................',
        '................',
        '................',
      ]),
    }),
    ai_archmage: Object.freeze({
      archetype: 'astral_ai_archmage',
      defaultNameZh: '星枢大魔导',
      defaultTitleZh: '万亿参数 · 星辰法阵贤者',
      defaultBattleCry: '「星枢注意力矩阵展开🧙✨！一切混沌Bug皆化作漫天星光！」',
      element: 'star',
      emoji: '🧙',
      skinHex: '#FEF3C7',
      hairStyle: 'wizard_spire_hat',
      hairHex: '#7C3AED',
      eyeStyle: 'neural_cyan',
      eyeHex: '#38BDF8',
      outfitHex: '#4C1D95',
      capeHex: '#7C3AED',
      auraHex: '#A855F7',
      auraType: 'rune_attention',
      weaponType: 'astral_staff',
      palette: Object.freeze({
        K: '#0F172A', P: '#7C3AED', D: '#4C1D95', C: '#38BDF8', G: '#FACC15', S: '#FEF3C7', W: '#F8FAFC',
      }),
      rows0: Object.freeze([
        '.......KK.......',
        '......KPPK....G.',
        '.....KPPPPK..GCG',
        '....KPPPPPPK..G.',
        '..KKGGGGGGGGKKK.',
        '.KPPPPPPPPPPPPKG',
        '..KKSSKCCKSSKK.G',
        '...KSSSSSSSSK..G',
        '...KWWWWWWWWK..G',
        '..KDDPPCCPPDDK.G',
        '.KDDDPPPPPPPDDKG',
        '..KDDDDDDDDDDK..',
        '...KDDPPPPDDK...',
        '....KKKKKKKK....',
        '................',
        '................',
      ]),
      rows1: Object.freeze([
        '......KK......C.',
        '.....KPPK....GCG',
        '....KPPPPK....C.',
        '..KKGGGGGGGGKKG.',
        '.KPPPPPPPPPPPPKG',
        '..KKSSKCCKSSKK.G',
        '...KSSSSSSSSK..G',
        '...KWWWWWWWWK..G',
        '..KDDPPCCPPDDK.G',
        '.KDDDPPPPPPPDDKG',
        '..KDDDDDDDDDDK..',
        '...KDDPPPPDDK...',
        '...KKKK..KKKK...',
        '................',
        '................',
        '................',
      ]),
    }),
    cyber_knight: Object.freeze({
      archetype: 'aegis_cyber_knight',
      defaultNameZh: '圣盾铁卫',
      defaultTitleZh: '零信任壁垒 · 皇家重装骑士',
      defaultBattleCry: '「圣盾壁垒已竖起🛡️！任何越权请求与偷菜贼休想越雷池一步！」',
      element: 'ice',
      emoji: '🛡️',
      skinHex: '#E2E8F0',
      hairStyle: 'crimson_plume_helm',
      hairHex: '#EF4444',
      eyeStyle: 't_visor_cyan',
      eyeHex: '#38BDF8',
      outfitHex: '#2563EB',
      capeHex: '#EF4444',
      auraHex: '#38BDF8',
      auraType: 'aegis_barrier',
      weaponType: 'tower_shield_blade',
      palette: Object.freeze({
        K: '#0F172A', S: '#E2E8F0', M: '#94A3B8', B: '#2563EB', C: '#38BDF8', G: '#FACC15', R: '#EF4444',
      }),
      rows0: Object.freeze([
        '.....RRRRRR.....',
        '....KKKKKKKK....',
        '...KSSSSSSSSK..C',
        '..KSSCCCCCCSSK.C',
        '..KSSSSCCSSSSK.S',
        '...KSSMMMMSSK.KS',
        '.GGGKKKKKKKKBKGG',
        'GBBBKSSBBSSKBBK.',
        'GBCBKSSGGSSKBBK.',
        'GBBBKBBBBBBK....',
        '.GGGKKKKKKKK....',
        '....KSSKKSSK....',
        '....KMM..MMK....',
        '....KKK..KKK....',
        '................',
        '................',
      ]),
      rows1: Object.freeze([
        '....RRRRRR....C.',
        '....KKKKKKKK..C.',
        '...KSSSSSSSSK.S.',
        '..KSSCCCCCCSSKS.',
        '..KSSSSCCSSSSKGG',
        '.GGGKKKKKKKKBK..',
        'GBBBKSSBBSSKBBK.',
        'GBCBKSSGGSSKBBK.',
        'GBBBKBBBBBBK....',
        '.GGGKKKKKKKK....',
        '...KSSK..KSSK...',
        '...KMMK..KMMK...',
        '...KKK....KKK...',
        '................',
        '................',
        '................',
      ]),
    }),
    swordmaster: Object.freeze({
      archetype: 'sword_immortal',
      defaultNameZh: '御剑星灵',
      defaultTitleZh: '九天剑匣 · 源码护阵剑仙',
      defaultBattleCry: '「万剑归宗！源码星阵已护住整片灵田！」',
      element: 'star',
      emoji: '⚔️',
      skinHex: '#FDE68A',
      hairStyle: 'celestial_topknot',
      hairHex: '#1E293B',
      eyeStyle: 'jade_sharp',
      eyeHex: '#0EA5E9',
      outfitHex: '#0284C7',
      capeHex: '#E0F2FE',
      auraHex: '#38BDF8',
      auraType: 'flying_swords',
      weaponType: 'spirit_sword',
      palette: Object.freeze({
        K: '#1E1B18', H: '#1E293B', S: '#FDE68A', E: '#0EA5E9', W: '#F8FAFC',
        O: '#0284C7', G: '#FACC15', B: '#E0F2FE',
      }),
      rows0: Object.freeze([
        '.....KGGK.......',
        '...KKHHHHKK...B.',
        '..KHHHHHHHHK.KBK',
        '..KHHKSSKHHK.KBK',
        '..KSSEKSESSK.KBK',
        '...KSSSSSSK.KGGK',
        '..KWWOOOOOWWK.G.',
        '.KWOOOOOOOOOWK..',
        '.KWOOOGGGOOOWK..',
        '..KOOOOOOOOOK...',
        '...KWWOOOOOWK...',
        '....KOOKKOOK....',
        '....KWWKKWWK....',
        '....KKK..KKK....',
        '................',
        '................',
      ]),
      rows1: Object.freeze([
        '.....KGGK.....B.',
        '...KKHHHHKK..KBK',
        '..KHHHHHHHHK.KBK',
        '..KHHKSSKHHK.KBK',
        '..KSSEKSESSKKGGK',
        '...KSSSSSSK...G.',
        '..KWWOOOOOWWK...',
        '.KWOOOGGGOOOWK..',
        '..KOOOOOOOOOK...',
        '...KWWOOOOOWK...',
        '...KOOK..KOOK...',
        '...KWWK..KWWK...',
        '...KKK....KKK...',
        '................',
        '................',
        '................',
      ]),
    }),
    dragon: Object.freeze({
      archetype: 'cyber_dragon',
      defaultNameZh: '星焰机械暴龙',
      defaultTitleZh: '龙息炽核 · 源码镇园巨龙',
      defaultBattleCry: '「吼——🔥！星焰龙息护盾全开！」',
      element: 'fire',
      emoji: '🐉',
      skinHex: '#EF4444',
      hairStyle: 'dragon_horns',
      hairHex: '#F59E0B',
      eyeStyle: 'draconic_gold',
      eyeHex: '#FEF08A',
      outfitHex: '#B91C1C',
      capeHex: '#FB923C',
      auraHex: '#F97316',
      auraType: 'dragon_flame',
      weaponType: 'plasma_breath',
      palette: Object.freeze({
        K: '#1C140E', G: '#FACC15', B: '#EF4444', D: '#991B1B', L: '#FDE68A',
        W: '#FFFFFF', O: '#FB923C',
      }),
      rows0: Object.freeze([
        '...KK......KK...',
        '..KGGK....KGGK..',
        '..KGGKKKKKKGGK..',
        '..KBBBBBBBBBBK..',
        '.KBBWKBBBBKWBBK.',
        '.KBBBBBBBBBBBBKO',
        '..KBBBLLLLBBBKOO',
        '.KKDBBLLLLBBDK..',
        'KOBKDBLLLLBDKBK.',
        'KK..KBBBBBBK.KK.',
        '....KBBKKBBK....',
        '....KDD..DDK....',
        '...KKGK..KGKK...',
        '................',
        '................',
        '................',
      ]),
      rows1: Object.freeze([
        '..KK........KK..',
        '..KGGK....KGGK..',
        '..KGGKKKKKKGGK..',
        '.KBBWKBBBBKWBBKO',
        '.KBBBBBBBBBBBBKO',
        '..KBBBLLLLBBBKO.',
        '.KKDBBLLLLBBDK..',
        'KOBKDBLLLLBDKBK.',
        'KK..KBBBBBBK.KK.',
        '...KBBK..KBBK...',
        '...KDDK..KDDK...',
        '..KKGK....KGKK..',
        '................',
        '................',
        '................',
        '................',
      ]),
    }),
  });

  function getIconicTemplateSafe(key) {
    return (key && ICONIC_CODE_PET_TEMPLATES && ICONIC_CODE_PET_TEMPLATES[key]) ? ICONIC_CODE_PET_TEMPLATES[key] : null;
  }

  function resolveCodePetArchetypeKey(promptText, codeText = '') {
    const s = String(promptText || '').toLowerCase();
    if (/(灭霸|萨诺斯|无限手套|响指|泰坦霸主|thanos|infinity\s*gauntlet)/i.test(s)) return 'thanos';
    if (/(蜘蛛侠|彼得帕克|迈尔斯|蛛丝|spider[\s-]?man|peter\s*parker)/i.test(s)) return 'spiderman';
    if (/(哆啦a梦|机器猫|叮当猫|蓝胖子|小叮当|任意门|doraemon)/i.test(s)) return 'doraemon';
    if (/(带土|阿飞|面具男|神威|虚化|十尾人柱力|obito|tobi|kamui)/i.test(s)) return 'obito';
    if (/(阿尼亚|阿尼娅|阿妮亚|安妮亚|福杰|哇酷哇酷|读心术|间谍过家家|anya|forger|waku)/i.test(s)) return 'anya';
    if (/(宇智波鼬|鼬神|月读|天照|十拳剑|itachi|tsukuyomi|amaterasu)/i.test(s)) return 'itachi';
    if (/(路飞|草帽|橡胶|五档|尼卡|海贼王|luffy|straw\s*hat)/i.test(s)) return 'luffy';
    if (/(终结者|t-?800|t-?1000|阿诺|施瓦辛格|州长|天网|terminator|cyborg|skynet|endoskeleton)/i.test(s)) return 'terminator';
    if (/(钢铁侠|托尼|斯塔克|贾维斯|iron\s*man|ironman|tony\s*stark|jarvis|arc\s*reactor)/i.test(s)) return 'ironman';
    if (/(孙悟空|齐天大圣|大圣|悟空|美猴王|孙行者|黑神话|天命人|如意金箍棒|wukong|monkey\s*king)/i.test(s)) return 'wukong';
    if (
      /(佐助|千鸟|草薙|因陀罗|sasuke|chidori|kusanagi)/i.test(s) ||
      (/(宇智波|写轮眼|轮回眼|须佐|雷切|uchiha|sharingan|rinnegan|susanoo)/i.test(s) &&
        !/(带土|阿飞|面具男|神威|鼬|斑|止水|泉奈|富岳|卡卡西|obito|tobi|itachi|madara|shisui|kakashi)/i.test(s))
    ) return 'sasuke';
    if (/(五条悟|五条|六眼|无量空处|咒术|茈|gojo|satoru|limitless)/i.test(s)) return 'gojo';
    if (/(鸣人|漩涡|九尾|九喇嘛|螺旋|仙人|naruto|kurama|rasen)/i.test(s)) return 'naruto';
    if (/(皮卡丘|比卡超|雷丘|十万伏特|pikachu|raichu)/i.test(s)) return 'pikachu';
    if (/(哆啦a梦|多啦a梦|机器猫|小叮当|蓝胖子|四次元|doraemon)/i.test(s)) return 'doraemon';
    if (/(海绵宝宝|蟹堡王|比奇堡|spongebob)/i.test(s)) return 'spongebob';
    if (/(初音|初音未来|葱娘|电子歌姬|miku|hatsune|vocaloid)/i.test(s)) return 'miku';
    if (/(蝙蝠侠|布鲁斯|哥谭|暗夜骑士|batman|dark\s*knight|gotham)/i.test(s)) return 'batman';
    if (/(奥特曼|迪迦|赛罗|泽塔|泰罗|迪加|光之巨人|哉佩利敖|ultraman|tiga)/i.test(s)) return 'ultraman';
    if (/(高达|自由高达|强袭自由|独角兽高达|浮游炮|变形金刚|擎天柱|gundam|optimus)/i.test(s)) return 'gundam';
    if (/(机械蛛|蜘蛛|爬虫|抓取|嗅探|spider|crawler|scraper)/i.test(s)) return 'crawler_bot';
    if (/(金牛|量化牛|华尔街|quant\s*bull|golden\s*bull)/i.test(s)) return 'quant_bull';
    if (/(大魔导|法师|魔法师|巫师|魔导师|贤者|archmage|wizard|mage|sorcerer)/i.test(s)) return 'ai_archmage';
    if (/(圣盾|铁卫|圣骑士|盾卫|重装骑士|paladin|aegis|cyber\s*knight)/i.test(s)) return 'cyber_knight';
    if (/(龙|暴龙|火龙|青龙|神龙|恐龙|奶龙|dragon|greymon|wyvern|drake)/i.test(s)) return 'dragon';
    if (/(机甲|机器人|赛博|mech|mecha|robot|cyber)/i.test(s)) return 'mecha';
    if (/(剑|刀|侠|武士|剑仙|索隆|骑士|刺客|勇者|sword|samurai|knight|blade|ninja)/i.test(s)) return 'swordmaster';
    if (codeText && String(codeText).trim().length > 16) {
      const detected = detectSourceDomainTheme(codeText, []);
      if (detected && detected.archetypeKey) return detected.archetypeKey;
    }
    return '';
  }

  function charRowsToHexMatrix16(charRows, palette) {
    const norm = normGrid16(charRows);
    const pal = palette || {};
    return norm.map(line => {
      const row = [];
      for (let c = 0; c < 16; c++) {
        const ch = line[c];
        if (!ch || ch === '.' || ch === ' ') {
          row.push('');
        } else {
          row.push(pal[ch] || '#1E1B18');
        }
      }
      return row;
    });
  }

  function normalizeHexColor(val, fallbackHex) {
    const s = String(val || '').trim();
    if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toUpperCase();
    if (/^#[0-9a-fA-F]{3}$/.test(s)) {
      return ('#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toUpperCase();
    }
    return fallbackHex;
  }

  function validateLlmPaletteAndFrames16(rawPalette, rawRows0, rawRows1) {
    if (!rawPalette || typeof rawPalette !== 'object' || Array.isArray(rawPalette)) return null;
    if (!Array.isArray(rawRows0) || rawRows0.length !== 16) return null;

    const cleanPalette = {};
    const palKeys = Object.keys(rawPalette);
    for (let i = 0; i < palKeys.length && Object.keys(cleanPalette).length < 16; i++) {
      const k = String(palKeys[i] || '').trim();
      if (k.length !== 1 || k === '.' || k === ' ') continue;
      const hex = normalizeHexColor(rawPalette[k], '');
      if (hex) cleanPalette[k] = hex;
    }
    if (Object.keys(cleanPalette).length < 2) return null;

    const sanitizeFrame = (rows) => {
      if (!Array.isArray(rows) || rows.length !== 16) return null;
      const out = [];
      let colored = 0;
      for (let r = 0; r < 16; r++) {
        const line = String(rows[r] || '').padEnd(16, '.').slice(0, 16);
        let cleanLine = '';
        for (let c = 0; c < 16; c++) {
          const ch = line[c];
          if (ch && ch !== '.' && ch !== ' ' && cleanPalette[ch]) {
            cleanLine += ch;
            colored++;
          } else {
            cleanLine += '.';
          }
        }
        out.push(cleanLine);
      }
      if (colored < 24 || colored > 246) return null;
      return out;
    };

    const f0 = sanitizeFrame(rawRows0);
    if (!f0) return null;
    let f1 = sanitizeFrame(rawRows1);
    if (!f1) {
      // Subtle 1px idle animation bounce if frame 2 was omitted or invalid
      f1 = ['................'].concat(f0.slice(0, 15));
    }
    return { palette: cleanPalette, frames: [f0, f1] };
  }

  function validateAndNormalizeLlmPixelGrid16(rawGrid, fallbackMatrix, paletteHint) {
    if (!Array.isArray(rawGrid) || rawGrid.length !== 16) return null;
    const matrix = [];
    let coloredCount = 0;
    for (let r = 0; r < 16; r++) {
      const srcRow = rawGrid[r];
      const outRow = [];
      if (Array.isArray(srcRow)) {
        for (let c = 0; c < 16; c++) {
          const cell = String(srcRow[c] ?? '').trim();
          if (!cell || cell === '.' || cell === '0' || cell.toLowerCase() === 'transparent' || cell.toLowerCase() === 'none') {
            outRow.push('');
          } else if (/^#[0-9a-fA-F]{3,6}$/.test(cell)) {
            outRow.push(normalizeHexColor(cell, '#1E1B18'));
            coloredCount++;
          } else if (paletteHint && paletteHint[cell]) {
            outRow.push(paletteHint[cell]);
            coloredCount++;
          } else {
            outRow.push('');
          }
        }
      } else if (typeof srcRow === 'string' && srcRow.length >= 16) {
        for (let c = 0; c < 16; c++) {
          const ch = srcRow[c];
          if (!ch || ch === '.' || ch === ' ') {
            outRow.push('');
          } else if (paletteHint && paletteHint[ch]) {
            outRow.push(paletteHint[ch]);
            coloredCount++;
          } else {
            outRow.push('');
          }
        }
      } else {
        return null;
      }
      matrix.push(outRow);
    }
    if (coloredCount < 38) return fallbackMatrix || null;
    return matrix;
  }

  function hexMatrixToPaletteAndCharRows(matrix16) {
    const keys = ['K', 'W', 'B', 'D', 'L', 'A', 'G', 'R', 'C', 'P', 'S', 'H', 'O', 'E'];
    const colorToKey = new Map();
    const palette = {};
    let nextIdx = 0;
    const rows = matrix16.map(row => {
      let line = '';
      for (let c = 0; c < 16; c++) {
        const hex = row[c];
        if (!hex) {
          line += '.';
          continue;
        }
        let k = colorToKey.get(hex);
        if (!k) {
          k = keys[Math.min(nextIdx, keys.length - 1)];
          if (!colorToKey.has(hex) && nextIdx < keys.length) {
            palette[k] = hex;
            colorToKey.set(hex, k);
            nextIdx++;
          }
        }
        line += k;
      }
      return line;
    });
    return { palette, rows };
  }

  function buildProceduralCodePetSpec(promptText, codeInfo, rarity, lang, rawCode = '') {
    const l = (lang === 'en' || lang === 'ja') ? lang : 'zh';
    const iconicKey = resolveCodePetArchetypeKey(promptText, rawCode);
    const rMeta = RARITY_FORGE_META[rarity] || RARITY_FORGE_META.C;
    const t0 = codeInfo.traits[0] || { zh: '异步', en: 'Async', ja: '非同期' };
    const t1 = codeInfo.traits[1] || { zh: '零延迟', en: 'Zero-Lag', ja: '無遅延' };
    const symTag = codeInfo.symbols[0] ? ` (${codeInfo.symbols[0]})` : '';

    if (iconicKey && ICONIC_CODE_PET_TEMPLATES[iconicKey]) {
      const tpl = ICONIC_CODE_PET_TEMPLATES[iconicKey];
      let rows0 = tpl.rows0.slice();
      if (iconicKey === 'gojo' && /(猫|喵|cat|neko)/i.test(promptText)) {
        rows0[0] = '..KK......KK....';
        rows0[1] = '.KHHK.HH.KHHK...';
      }
      const rows1 = tpl.rows1 ? tpl.rows1.slice() : rows0.slice();
      const matrix = charRowsToHexMatrix16(rows0, tpl.palette);
      let customName = extractCleanCharacterOrPetName(promptText, tpl.defaultNameZh);
      if (iconicKey === 'terminator' && /^(终结者|terminator|t-?800)$/i.test(customName)) {
        customName = '终结者 T-800';
      }

      let skills;
      if (iconicKey === 'obito') {
        skills = [
          {
            id: 'sk_obito_kamui',
            name: l === 'en' ? `🌀 Kamui · ${t0.en} Phase Shift` : (l === 'ja' ? `🌀 神威・${t0.ja}時空間すり抜け` : `🌀 神威·${t0.zh}时空虚化`),
            element: 'void',
            power: Math.round(52 * rMeta.skillMultiplier),
            desc: `开启右眼万花筒神威异空间，令敌方攻击穿透虚化并精准反制`,
          },
          {
            id: 'sk_obito_bakufu',
            name: l === 'en' ? `🔥 Fire Style · ${t1.en} Blast Wave` : (l === 'ja' ? `🔥 火遁・暴風乱舞 (${t1.ja})` : `🔥 火遁·暴风乱舞`),
            element: 'fire',
            power: Math.round(48 * rMeta.skillMultiplier),
            desc: `结合神威旋涡卷出螺旋烈焰风暴席卷田园防线`,
          },
          {
            id: 'sk_obito_gedo',
            name: l === 'en' ? '👁️ Ten-Tails · Truth-Seeking Orb' : (l === 'ja' ? '👁️ 外道・求道玉結界' : '👁️ 外道轮回·求道玉护盾'),
            element: 'void',
            power: Math.round(56 * rMeta.skillMultiplier),
            desc: '展开六道求道玉结界全天候守卫 Skill 果实与主人后背',
          },
        ];
      } else if (iconicKey === 'anya') {
        skills = [
          {
            id: 'sk_anya_telepathy',
            name: l === 'en' ? '✨ Waku-Waku · Telepathy' : (l === 'ja' ? '✨ わくわく・心を読む力' : '✨ 哇酷哇酷·读心术'),
            element: 'star',
            power: Math.round(48 * rMeta.skillMultiplier),
            desc: '读懂守园灵宠的心声，提前预判它打盹时机与出招套路！',
          },
          {
            id: 'sk_anya_peanut',
            name: l === 'en' ? '🥜 Crispy Peanut Barrage' : (l === 'ja' ? '🥜 ピーナッツ必殺連撃' : '🥜 脆花生暴击投掷'),
            element: 'nature',
            power: Math.round(45 * rMeta.skillMultiplier),
            desc: '掏出最爱的香脆花生精准投喂与反击，萌化全场守卫！',
          },
          {
            id: 'sk_anya_stella',
            name: l === 'en' ? '⭐ Stella Star · Spy Punch' : (l === 'ja' ? '⭐ ステラ星・スパイパンチ' : '⭐ 斯黛拉之星·超级间谍拳'),
            element: 'star',
            power: Math.round(53 * rMeta.skillMultiplier),
            desc: '戴上伊甸学园荣誉星章挥出可爱必杀技，采风收益飙升！',
          },
        ];
      } else if (iconicKey === 'itachi') {
        skills = [
          {
            id: 'sk_itachi_tsukuyomi',
            name: `🌙 月读·${t0.zh}幻术空间`,
            element: 'void',
            power: Math.round(52 * rMeta.skillMultiplier),
            desc: '万花筒写轮眼瞬间拖入月读幻术，令对手定身缴械',
          },
          {
            id: 'sk_itachi_amaterasu',
            name: `🔥 天照·永燃黑炎`,
            element: 'fire',
            power: Math.round(49 * rMeta.skillMultiplier),
            desc: '视线锁定释放不灭黑炎，灼穿一切护园障碍',
          },
          {
            id: 'sk_itachi_totsuka',
            name: '⚔️ 须佐·十拳剑与八咫镜',
            element: 'fire',
            power: Math.round(55 * rMeta.skillMultiplier),
            desc: '八咫镜反弹一切冲击，十拳剑封印敌方增益',
          },
        ];
      } else if (iconicKey === 'luffy') {
        skills = [
          {
            id: 'sk_luffy_gatling',
            name: `👒 橡胶·${t0.zh}机关枪`,
            element: 'fire',
            power: Math.round(48 * rMeta.skillMultiplier),
            desc: '武装色霸气加持高速连击，热血开路抢回好 Skill',
          },
          {
            id: 'sk_luffy_haki',
            name: '⚡ 霸王色·全场威压',
            element: 'thunder',
            power: Math.round(46 * rMeta.skillMultiplier),
            desc: '释放霸王色霸气震慑守卫，轻松畅行整片菜园',
          },
          {
            id: 'sk_luffy_gear5',
            name: '☁️ 五档·太阳神尼卡觉醒',
            element: 'star',
            power: Math.round(56 * rMeta.skillMultiplier),
            desc: '化身自由的白云太阳神，拉起地面反弹所有招式！',
          },
        ];
      } else if (iconicKey === 'sasuke') {
        skills = [
          {
            id: 'sk_chidori_code',
            name: l === 'en' ? `⚡ Chidori · ${t0.en} Raikiri` : (l === 'ja' ? `⚡ 千鳥・${t0.ja}雷切` : `⚡ 千鸟·${t0.zh}雷切`),
            element: 'thunder',
            power: Math.round(48 * rMeta.skillMultiplier),
            desc: `融合源码${symTag}逻辑的千鸟雷光突刺，高暴击贯穿防线`,
          },
          {
            id: 'sk_susanoo_aegis',
            name: l === 'en' ? `🔮 Susanoo · ${t1.en} Shield` : (l === 'ja' ? `🔮 須佐能乎・${t1.ja}防壁` : `🔮 须佐能乎·${t1.zh}护盾`),
            element: 'void',
            power: Math.round(42 * rMeta.skillMultiplier),
            desc: '展开紫电须佐骨架吸收伤害并反震对手',
          },
          {
            id: 'sk_rinne_warp',
            name: l === 'en' ? '👁️ Amenotejikara · Stack Warp' : (l === 'ja' ? '👁️ 天手力・瞬身剣閃' : '👁️ 天手力·草薙瞬身斩'),
            element: 'thunder',
            power: Math.round(54 * rMeta.skillMultiplier),
            desc: '左眼轮回眼瞬移换位，挥动草薙剑斩断敌方增益',
          },
        ];
      } else if (iconicKey === 'terminator') {
        skills = [
          {
            id: 'sk_t800_shotgun',
            name: `🕶️ 天网重装·${t0.zh}霰弹轰击`,
            element: 'cyber',
            power: Math.round(50 * rMeta.skillMultiplier),
            desc: `融合源码${symTag}锁敌回路，红眼红外瞄准精准击退入侵者`,
          },
          {
            id: 'sk_t800_endo',
            name: `🛡️ 钛合金内骨骼·${t1.zh}装甲`,
            element: 'cyber',
            power: Math.round(44 * rMeta.skillMultiplier),
            desc: 'T-800 超合金骨架硬抗伤害，星光损耗率清零',
          },
          {
            id: 'sk_t800_back',
            name: '🔥 审判日·熔核终结闪',
            element: 'fire',
            power: Math.round(55 * rMeta.skillMultiplier),
            desc: "I'll be back! 氢燃料电池超频爆发震退全场",
          },
        ];
      } else if (Array.isArray(tpl.skills) && tpl.skills.length > 0) {
        skills = tpl.skills.map((sk, idx) => ({
          id: `sk_${iconicKey}_${idx + 1}`,
          name: sk.name,
          element: sk.element || tpl.element,
          power: Math.round((Number(sk.power) || 48) * rMeta.skillMultiplier),
          desc: sk.desc || '',
        }));
      } else {
        skills = [
          {
            id: 'sk_code_strike_1',
            name: `${tpl.emoji || '⚡'} ${customName.slice(0, 4)}·${t0.zh}破阵斩`,
            element: tpl.element,
            power: Math.round(45 * rMeta.skillMultiplier),
            desc: `汲取源码${symTag}能量发动先手突袭`,
          },
          {
            id: 'sk_code_guard_2',
            name: `🛡️ ${t1.zh}·星枢结界`,
            element: tpl.element,
            power: Math.round(40 * rMeta.skillMultiplier),
            desc: '构筑稳固源码防御结界守护全园果实',
          },
          {
            id: 'sk_code_ult_3',
            name: `🌟 觉醒奥义·超频共鸣闪`,
            element: tpl.element,
            power: Math.round(52 * rMeta.skillMultiplier),
            desc: '高阶灵力全开，造成大范围星光震击',
          },
        ];
      }

      return {
        name: customName,
        title: tpl.defaultTitleZh,
        element: tpl.element,
        emoji: tpl.emoji,
        personaPrompt: iconicKey === 'obito'
          ? `你是「${customName}」（《火影忍者》宇智波带土，佩戴标志性橙色旋涡面具、右眼万花筒写轮眼掌握神威时空虚化与火遁·暴风乱舞，外冷内藏温柔与执念），坚决守护主人的 Skill 田园与同伴后背。`
          : iconicKey === 'anya'
            ? `你是「${customName}」（《间谍过家家》阿尼亚·福杰，粉发黑色双角发饰、翡翠绿大眼睛、最爱脆花生和间谍动画、拥有读心术的超能力小女孩），口头禅是“哇酷哇酷！”，爱帮主人读心找最顺手的 Skill！`
            : iconicKey === 'itachi'
              ? `你是「${customName}」（《火影忍者》宇智波鼬，身披晓组织红云黑袍、掌握月读/天照/须佐十拳剑，冷静温柔、深谋远虑），在暗处默默守护主人的每一颗星光。`
              : iconicKey === 'luffy'
                ? `你是「${customName}」（《海贼王》蒙奇·D·路飞，头戴草帽、热血纯粹、掌握橡胶果实五档与霸王色霸气），最爱大口吃肉和带主人一起出海寻宝！`
                : iconicKey === 'sasuke'
                  ? `你是「${customName}」（宇智波佐助风格的冷静高傲雷系剑士灵宠，左眼轮回眼、右眼写轮眼、身披紫电须佐能乎与草薙剑），由主人的源码锻造而生，外冷内热，绝对守护主人的果园与后背。`
                  : iconicKey === 'terminator'
                    ? `你是「${customName}」（T-800 终结者赛博守卫，半边铬银机械颅骨闪耀红眼激光、半边墨镜冷峻硬汉、身穿黑色机车皮夹克手持霰弹枪），冷静可靠、自带硬核冷幽默，口头禅是 "I'll be back."`
                    : `你是「${customName}」（${tpl.defaultTitleZh}），由主人的源码与星光共同锻造出的专属守护伙伴，鲜明还原原作神韵又忠诚可靠。`,
        battleCry: tpl.defaultBattleCry || `「${customName}源码灵力全开，守护主人的每一颗星光！」`,
        skills: skills.slice(0, rMeta.skillCount),
        visualSpec: {
          archetype: tpl.archetype,
          skinHex: tpl.skinHex,
          hairStyle: tpl.hairStyle,
          hairHex: tpl.hairHex,
          eyeStyle: tpl.eyeStyle,
          eyeHex: tpl.eyeHex,
          outfitHex: tpl.outfitHex,
          capeHex: tpl.capeHex,
          auraHex: tpl.auraHex,
          auraType: tpl.auraType,
          weaponType: tpl.weaponType,
          pixelGrid16x16: matrix,
        },
        palette: Object.assign({}, tpl.palette),
        pixelFrames: [normGrid16(rows0), normGrid16(rows1)],
      };
    }

    // Fallback to compositional animal/creature synthesizer (Fox, Cat, Dog, Capybara, Bunny, Monkey...)
    const comp = synthesizeCompositionalPixelPet(promptText || '星枢灵狐');
    const matrix = charRowsToHexMatrix16(comp.pixelFrames[0], comp.palette);
    const skills = [
      {
        id: 'sk_comp_1',
        name: `${comp.emoji} ${t0.zh}·灵爪突袭`,
        element: 'star',
        power: Math.round(42 * rMeta.skillMultiplier),
        desc: `结合源码${symTag}特性的敏捷连击`,
      },
      {
        id: 'sk_comp_2',
        name: `🛡️ ${t1.zh}·护园星盾`,
        element: 'nature',
        power: Math.round(38 * rMeta.skillMultiplier),
        desc: '展开温暖源码星盾守护部门菜畦',
      },
      {
        id: 'sk_comp_3',
        name: `✨ 星辉超频觉醒`,
        element: 'star',
        power: Math.round(50 * rMeta.skillMultiplier),
        desc: '高阶灵宠爆发技，震退来犯对手',
      },
    ].slice(0, rMeta.skillCount);

    return {
      name: comp.name,
      title: `${rarity}阶源码共鸣灵宠`,
      element: 'star',
      emoji: comp.emoji,
      personaPrompt: `你是主人亲手用源码锻造的专属灵宠「${comp.name}」（稀有度 ${rarity}），活泼机灵、护主心切，喜欢聊代码灵感与菜园巡逻趣事。`,
      battleCry: comp.battleCry,
      skills,
      visualSpec: {
        archetype: comp.bodyArchetype || 'spirit_beast',
        skinHex: comp.palette.L || '#FDE68A',
        hairStyle: 'fluffy_crest',
        hairHex: comp.palette.B || '#FB923C',
        eyeStyle: 'starlight_round',
        eyeHex: '#1E1B18',
        outfitHex: comp.palette.D || '#EA580C',
        capeHex: comp.palette.A || '#FACC15',
        auraHex: comp.auraHex || '#FACC15',
        auraType: rMeta.auraBoost,
        weaponType: (comp.overlays && comp.overlays.includes('sword')) ? 'spirit_sword' : 'star_claw',
        pixelGrid16x16: matrix,
      },
      palette: comp.palette,
      pixelFrames: comp.pixelFrames,
    };
  }

  const characterSearchCache = new Map();
  const CHAR_SEARCH_CACHE_TTL_MS = 10 * 60 * 1000;

  async function fetchJsonWithShortTimeout(url, timeoutMs = 2000) {
    if (typeof fetch !== 'function') return null;
    const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let tid = null;
    try {
      const race = Promise.race([
        fetch(url, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: ac ? ac.signal : undefined,
        }).then(r => (r && r.ok ? r.json() : null)).catch(() => null),
        new Promise(resolve => {
          tid = setTimeout(() => {
            if (ac) { try { ac.abort('timeout'); } catch (_) {} }
            resolve(null);
          }, timeoutMs);
          if (tid && typeof tid.unref === 'function') tid.unref();
        }),
      ]);
      return await race;
    } catch (_) {
      return null;
    } finally {
      if (tid) clearTimeout(tid);
    }
  }

  async function fetchRealtimeCharacterFacts(characterName, lang = 'zh') {
    const query = String(characterName || '').trim().slice(0, 60);
    if (!query || query.length < 2) return null;

    if (typeof global.__OASIS_CHARACTER_SEARCH_MOCK__ === 'function') {
      try {
        const mocked = await global.__OASIS_CHARACTER_SEARCH_MOCK__(query, lang);
        if (mocked && mocked.summary) return mocked;
      } catch (_) {}
    }

    const cacheKey = `${lang}:${query.toLowerCase()}`;
    const cached = characterSearchCache.get(cacheKey);
    if (cached && (Date.now() - cached.savedAt) < CHAR_SEARCH_CACHE_TTL_MS) {
      return cached.value;
    }

    if (global.__DIORAMA_SKIP_REMOTE_AI__ === true || typeof fetch !== 'function') {
      return null;
    }

    // 1. Prefer same-origin backend live search proxy (`/api/oasis/character_search`) when available
    const isHttpOrigin = Boolean(global.location && /^https?:$/i.test(String(global.location.protocol || '')));
    const isCloudBridge = Boolean(global.__OASIS_CLOUD_RUNTIME_BRIDGE__);
    if (isHttpOrigin && !isCloudBridge) {
      const apiRes = await fetchJsonWithShortTimeout(
        `/api/oasis/character_search?q=${encodeURIComponent(query)}&lang=${encodeURIComponent(lang || 'zh')}`,
        2200
      );
      if (apiRes && apiRes.ok && apiRes.summary) {
        const out = {
          ok: true,
          title: String(apiRes.title || query).slice(0, 80),
          summary: String(apiRes.summary).slice(0, 480),
          source: String(apiRes.source || 'server_live_search'),
        };
        characterSearchCache.set(cacheKey, { savedAt: Date.now(), value: out });
        return out;
      }
    }

    // 2. Direct CORS-enabled live encyclopedia lookup (`zh.wikipedia.org` -> `en.wikipedia.org`)
    const wikiHosts = /[\u4e00-\u9fff]/.test(query)
      ? ['zh.wikipedia.org', 'en.wikipedia.org']
      : ['en.wikipedia.org', 'zh.wikipedia.org'];
    for (let i = 0; i < wikiHosts.length; i++) {
      const host = wikiHosts[i];
      const searchUrl = `https://${host}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=1&utf8=1&format=json&origin=*`;
      const sData = await fetchJsonWithShortTimeout(searchUrl, 2000);
      const topHit = sData && sData.query && Array.isArray(sData.query.search) ? sData.query.search[0] : null;
      if (!topHit || !topHit.title) continue;
      const extractUrl = `https://${host}/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&exchars=460&titles=${encodeURIComponent(topHit.title)}&utf8=1&format=json&origin=*`;
      const eData = await fetchJsonWithShortTimeout(extractUrl, 2000);
      const pages = eData && eData.query && eData.query.pages ? Object.values(eData.query.pages) : [];
      const extract = pages[0] && typeof pages[0].extract === 'string' ? pages[0].extract.trim() : '';
      if (extract && extract.length >= 16) {
        const out = {
          ok: true,
          title: String(topHit.title).slice(0, 80),
          summary: extract.replace(/\s+/g, ' ').slice(0, 480),
          source: `live_wiki:${host}`,
        };
        characterSearchCache.set(cacheKey, { savedAt: Date.now(), value: out });
        return out;
      }
    }

    return null;
  }

  async function forgeCustomPetFromCode(opts = {}) {
    let rawCode = String((opts && (opts.codeText ?? opts.code)) || '');
    let fileName = String((opts && opts.fileName) || '').trim().slice(0, 80);
    let zipMeta = null;

    // Automatically unpack .zip File/Blob/ArrayBuffer/Uint8Array if passed!
    const zipCandidate = opts && (opts.zipBundle || opts.zipFile || opts.zipBuffer || opts.archiveBuffer);
    if (zipCandidate) {
      const unpacked = await extractZipSourceBundle(zipCandidate);
      if (unpacked && unpacked.ok && unpacked.combinedCode) {
        zipMeta = unpacked;
        if (!rawCode) rawCode = unpacked.combinedCode;
        if (!fileName && unpacked.fileNames && unpacked.fileNames[0]) {
          fileName = unpacked.fileNames[0].slice(0, 80);
        }
      }
    }

    const rawPrompt = String((opts && (opts.promptText ?? opts.prompt ?? opts.promptOrCode)) || '').trim();
    const useLegendaryTicket = Boolean(opts && opts.useLegendaryTicket === true);
    const effLang = (opts && (opts.lang === 'en' || opts.lang === 'ja' || opts.lang === 'zh'))
      ? opts.lang
      : getCurrentUiLang();

    const detectedDomain = rawCode.trim().length > 16
      ? ((zipMeta && zipMeta.detectedTheme) || detectSourceDomainTheme(rawCode, fileName ? [fileName] : []))
      : null;

    const promptMod = rawPrompt ? moderateUgcTextLocal(rawPrompt, '灵宠召唤') : { allowed: true };
    const cleanedUserChar = rawPrompt ? extractCleanCharacterOrPetName(rawPrompt, '') : '';
    const safePrompt = (rawPrompt && promptMod.allowed === false && promptMod.category === 'prohibited_local')
      ? '星界雷霆剑灵'
      : (cleanedUserChar || (detectedDomain ? detectedDomain.suggestedPrompt : (fileName ? fileName.replace(/\.[a-z0-9]+$/i, '') : '星枢源码灵宠')));

    const rarity = rollPetForgeRarity(useLegendaryTicket, rawCode.trim().length);
    const rMeta = RARITY_FORGE_META[rarity] || RARITY_FORGE_META.C;
    const codeInfo = extractCodeConcepts(rawCode, fileName);
    const baseSpec = buildProceduralCodePetSpec(safePrompt, codeInfo, rarity, effLang, rawCode);
    const iconicKey = resolveCodePetArchetypeKey(safePrompt, rawCode);

    let finalName = baseSpec.name;
    let finalTitle = baseSpec.title;
    let finalElement = baseSpec.element;
    let finalPersona = baseSpec.personaPrompt;
    let finalCry = baseSpec.battleCry;
    let finalSkills = baseSpec.skills;
    let finalVisual = Object.assign({}, baseSpec.visualSpec);
    let finalPalette = Object.assign({}, baseSpec.palette);
    let finalFrames = baseSpec.pixelFrames.slice();
    let finalSource = 'oasis-code-forge';
    let finalModelUsed = DEFAULT_MODEL;
    let searchGrounded = false;
    let liveSearchSource = '';
    let characterBrief = '';

    // Step 1: Real-time encyclopedia/knowledge search to accurately ground arbitrary anime/game/pop-culture characters!
    const liveFacts = await fetchRealtimeCharacterFacts(safePrompt, effLang).catch(() => null);
    if (liveFacts && liveFacts.summary) {
      searchGrounded = true;
      liveSearchSource = liveFacts.source || 'realtime_search';
    }

    // Step 2: Real-time gpt-6.2-sol synthesis with live search facts + strict anti-confusion character grounding + 2-frame 16x16 pixel art!
    if (runtimeConfig.preferLive && global.__DIORAMA_SKIP_REMOTE_AI__ !== true && (hasPopModelSdk() || getActiveKey())) {
      const cleanSnippet = scrubCodeSnippetForPrompt(rawCode, 900);
      const sys = [
        '你是《绿洲工区》星光召唤圣殿的【精准角色检索与 16×16 像素灵宠锻造大师】。',
        '请先精准识别玩家指定的【具体角色/IP/神兽】（优先结合 liveSearchFacts 实时百科检索摘要），严禁张冠李戴或随便敷衍成无关动物！',
        '重要铁律：',
        '1) 严格区分同作品/同家族的不同角色！例如：',
        '   - 「宇智波带土」= 橙色旋涡面具/白面具、右眼写轮眼、晓组织红云黑袍、招牌招式为【神威·时空虚化】【火遁·暴风乱舞】【外道求道玉】——绝不能错写成佐助的千鸟或草薙剑！',
        '   - 「阿尼亚/阿尼娅」= 《间谍过家家》粉红短发、黑色金边双角发饰、翡翠绿大眼、伊甸学园黑金制服、爱吃花生、招牌招式为【哇酷哇酷·读心术】【脆花生暴击】【斯黛拉之星】——绝不能随便捏成狐狸或无关生物！',
        '   - 其他任何动漫/游戏/电影/神话人物，均须先在 characterBrief 中准确写出其出处作品、真实发色/服饰配色、标志配饰与原作 3 个真实招牌技能，再严格据此生成 skills 与 16×16 像素画！',
        '2) name 必须是干净纯粹的角色名，严禁保留“帮我做个/我想要”等口语前缀！',
        '3) 16×16 像素画必须忠实还原该角色最核心视觉锚点（发色、面具/头饰/帽子、眼色、制服主色、武器/道具）；palette 最多 10 色单大写字母字典，rows0 与 rows1 各 16 行×16 字符（"." 代表透明背景），rows1 做轻微呼吸/光效变化。',
        '4) 若玩家上传了源码，则在保留角色原作招式精髓的基础上轻量融合源码特征，绝不覆盖角色本尊特征。',
        '5) 严格只输出紧凑合法 JSON（不要 Markdown 注释或多余文字）：',
        '{"characterBrief":"出处作品+标志外貌配色+3个原作招式(<=80字)","name":"纯净角色名(<=12字)","title":"贴合原作的称号(<=14字)","element":"thunder|fire|ice|wind|void|star|nature|cyber","personaPrompt":"贴合原作的第一人称人设(<=90字)","battleCry":"原作风格招牌台词(<=38字)","skills":[{"name":"原作招牌技1(<=16字)","element":"void","power":52,"desc":"招式效果(<=36字)"},{"name":"原作招牌技2(<=16字)","element":"fire","power":48,"desc":"招式效果(<=36字)"},{"name":"原作奥义3(<=16字)","element":"star","power":56,"desc":"招式效果(<=36字)"}],"palette":{"K":"#0F172A","H":"#F472B6","G":"#FACC15","S":"#FDE68A","E":"#22C55E","D":"#1E293B"},"rows0":["................"],"rows1":["................"]}',
      ].join('\n');
      const usr = JSON.stringify({
        rarity,
        lang: effLang,
        characterRequest: safePrompt.slice(0, 120),
        rawUserRequest: rawPrompt.slice(0, 140),
        liveSearchTitle: liveFacts ? liveFacts.title : '',
        liveSearchFacts: liveFacts ? liveFacts.summary : '',
        detectedDomain: detectedDomain ? detectedDomain.labelZh : '',
        fileName,
        detectedSymbols: codeInfo.symbols,
        codeSnippet: cleanSnippet,
      });

      try {
        const remote = await callGatewayJson(sys, usr, 22000, { maxTokens: 1800 });
        if (remote && remote.ok && remote.data && typeof remote.data === 'object') {
          const d = remote.data;
          finalModelUsed = remote.modelUsed || DEFAULT_MODEL;
          finalSource = (hasPopModelSdk() ? 'popsdk:' : 'gateway:') + finalModelUsed;
          if (typeof d.characterBrief === 'string' && d.characterBrief.trim()) {
            characterBrief = sanitizeBadgeCopy(d.characterBrief.trim(), '').slice(0, 140);
          }
          if (typeof d.name === 'string' && d.name.trim()) {
            const cleanedLlmName = extractCleanCharacterOrPetName(sanitizeBadgeCopy(d.name.trim(), finalName), finalName);
            finalName = (iconicKey === 'terminator' && /^(终结者|terminator)$/i.test(cleanedLlmName))
              ? '终结者 T-800'
              : cleanedLlmName.slice(0, 18);
          }
          if (typeof d.title === 'string' && d.title.trim()) {
            finalTitle = sanitizeBadgeCopy(d.title.trim(), finalTitle).slice(0, 24);
          }
          if (typeof d.element === 'string' && d.element.trim()) {
            finalElement = d.element.trim().toLowerCase().slice(0, 16);
          }
          if (typeof d.personaPrompt === 'string' && d.personaPrompt.trim()) {
            finalPersona = sanitizeBadgeCopy(d.personaPrompt.trim(), finalPersona).slice(0, 180);
          }
          if (typeof d.battleCry === 'string' && d.battleCry.trim()) {
            finalCry = sanitizeBadgeCopy(d.battleCry.trim(), finalCry).slice(0, 64);
          }
          if (Array.isArray(d.skills) && d.skills.length >= 2) {
            const candidateSkills = d.skills.slice(0, 3).map((sk, idx) => ({
              id: `sk_ai_${idx + 1}`,
              name: String((sk && sk.name) || finalSkills[idx]?.name || `⚡ 灵技·${idx + 1}`).slice(0, 22),
              element: String((sk && sk.element) || finalElement || 'star').slice(0, 14),
              power: Math.max(28, Math.min(95, Math.round(Number(sk && sk.power) || (44 * rMeta.skillMultiplier)))),
              desc: String((sk && sk.desc) || finalSkills[idx]?.desc || '源码共鸣特技').slice(0, 64),
            }));
            // Cross-clan contamination guard: if user requested Obito, never accept Sasuke's Chidori/Kusanagi hallucination!
            const joinedSkillTxt = candidateSkills.map(s => `${s.name} ${s.desc}`).join(' ');
            const obitoContaminated = iconicKey === 'obito' && /(佐助|千鸟|草薙|雷切|天手力|sasuke|chidori)/i.test(joinedSkillTxt);
            if (!obitoContaminated) {
              finalSkills = candidateSkills;
            }
          }

          // Validate compact 2-frame LLM pixel art (`palette` + `rows0` + `rows1`) when non-iconic or higher detail!
          const llmPix = validateLlmPaletteAndFrames16(d.palette, d.rows0, d.rows1);
          if (llmPix && !iconicKey) {
            finalPalette = llmPix.palette;
            finalFrames = llmPix.frames;
            finalVisual.pixelGrid16x16 = charRowsToHexMatrix16(finalFrames[0], finalPalette);
          } else if (d.visualSpec && typeof d.visualSpec === 'object' && !iconicKey) {
            const vs = d.visualSpec;
            finalVisual.archetype = String(vs.archetype || finalVisual.archetype).slice(0, 28);
            finalVisual.skinHex = normalizeHexColor(vs.skinHex, finalVisual.skinHex);
            finalVisual.hairHex = normalizeHexColor(vs.hairHex, finalVisual.hairHex);
            finalVisual.eyeHex = normalizeHexColor(vs.eyeHex, finalVisual.eyeHex);
            finalVisual.outfitHex = normalizeHexColor(vs.outfitHex, finalVisual.outfitHex);
            finalVisual.capeHex = normalizeHexColor(vs.capeHex, finalVisual.capeHex);
            finalVisual.auraHex = normalizeHexColor(vs.auraHex, finalVisual.auraHex);
            const validatedGrid = validateAndNormalizeLlmPixelGrid16(vs.pixelGrid16x16, null, finalPalette);
            if (validatedGrid) {
              finalVisual.pixelGrid16x16 = validatedGrid;
              const converted = hexMatrixToPaletteAndCharRows(validatedGrid);
              finalPalette = converted.palette;
              finalFrames = [converted.rows, converted.rows];
            }
          }
        }
      } catch (_) {}
    }

    const spriteDataUrls = renderPixelSpecToDataUrls(finalPalette, finalFrames, 8);

    const bal = balanceStatsGateway({
      speedStat: 80 + (rarity === 'SSR' ? 6 : rarity === 'SR' ? 4 : 0),
      guardStat: 80 + (rarity === 'SSR' ? 5 : rarity === 'S' ? 3 : 0),
      lootStat: 80,
    });

    return {
      ok: true,
      compositional: true,
      id: 'pet_code_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: finalName,
      title: finalTitle,
      rarity,
      level: 1,
      exp: 0,
      useLegendaryTicket,
      baseCombatPower: rMeta.baseCombatPower,
      skillMultiplier: rMeta.skillMultiplier,
      element: finalElement,
      emoji: baseSpec.emoji,
      auraHex: finalVisual.auraHex,
      personaPrompt: finalPersona,
      battleCry: finalCry,
      skills: finalSkills,
      skillName: (finalSkills[0] && finalSkills[0].name) || '⚡ 源码共鸣斩',
      skillDesc: finalSkills.map(s => `${s.name}（${s.desc}）`).join(' / ').slice(0, 140),
      visualSpec: finalVisual,
      palette: finalPalette,
      pixelFrames: finalFrames,
      spriteDataUrls,
      speedStat: bal.speedStat,
      guardStat: bal.guardStat,
      lootStat: bal.lootStat,
      totalBudget: bal.totalBudget,
      raidBonusPct: bal.raidBonusPct,
      gooseDodgePct: bal.gooseDodgePct,
      gardenShieldPct: bal.gardenShieldPct,
      codeSummary: {
        fileName,
        codeLength: rawCode.length,
        symbols: codeInfo.symbols,
        detectedDomain: detectedDomain ? detectedDomain.domain : '',
        zipFileCount: zipMeta ? zipMeta.fileCount : 0,
      },
      searchGrounded,
      liveSearchSource,
      characterBrief,
      modelUsed: finalModelUsed,
      source: finalSource,
    };
  }

  async function polishWorldTreeVoice(rawText, opts = {}) {
    const clean = String(rawText || '').trim();
    if (!clean) {
      return { ok: false, error: 'empty_text' };
    }
    const lang = (opts && opts.lang) || 'zh';
    const sysPrompt = lang === 'en'
      ? [
          'You are a warm workplace communication assistant for an anonymous team World Tree board.',
          'Step 1: Accurately identify the speaker\'s REAL sentiment: "positive" (praise, good vibe, gratitude, progress), "constructive" (neutral idea/observation), or "venting" (frustration, blocker, harsh complaint).',
          'Step 2: Polish the message while 100% PRESERVING its true sentiment and factual meaning. NEVER turn positive praise or good news into a complaint or blocker!',
          'If positive: make it warm, sincere, and uplifting (1-2 natural sentences).',
          'If venting/complaint: soften harsh wording into polite, constructive feedback without inventing facts.',
          'Return STRICT JSON ONLY: {"sentiment":"positive|constructive|venting","polishedText":"...","improvedNote":"..."}.',
        ].join('\n')
      : [
          '你是团队匿名「世界树」心声看板的温和润色助手。',
          '第一步：准确判断用户原话的真实情感倾向：',
          '- "positive"：正向夸奖、鼓励、感谢、团队氛围变好、开心分享（例如「部门里ai first的氛围在越来越好」）；',
          '- "constructive"：中立想法、日常观察、温和提议；',
          '- "venting"：吐槽、工作卡点、不满抱怨或激烈措辞。',
          '第二步：在100%忠实保留原话真实情感与核心事实的前提下进行自然润色：',
          '- 如果原话是正向夸赞/好氛围/积极进展，绝对禁止扭曲成「遇到卡点/建议优化/问题反馈」，必须保留赞美与鼓励语气，润色得温暖、真诚、有感染力（1~2句自然口语，不官僚不套话）；',
          '- 如果原话是吐槽抱怨或情绪激烈，才柔化尖锐措辞，转化为温和得体的建设性改进建议（不得凭空捏造事实）；',
          '- 如果原话是中立观察或正常建议，让表达更清晰友善，保留原意。',
          '- 顺手隐去真实姓名/工号/手机号等个人敏感特征。',
          '严格仅输出 JSON：{"sentiment":"positive|constructive|venting","polishedText":"润色后的完整文本","improvedNote":"一句简短的润色说明（带✨开头）"}',
        ].join('\n');

    const userPrompt = `用户原话（请忠实保持原意与情感方向）：\n${clean.slice(0, 480)}`;
    const messages = [
      { role: 'system', content: sysPrompt },
      { role: 'user', content: userPrompt },
    ];

    try {
      let llmRes = null;
      if (hasPopModelSdk()) {
        llmRes = await callPopSdkChatJson(messages, {
          temperature: 0.35,
          maxTokens: 320,
          timeoutMs: 9000,
        });
      }
      if ((!llmRes || !llmRes.ok) && runtimeGatewayConfig.apiKey) {
        llmRes = await callGatewayJson(messages, {
          model: runtimeGatewayConfig.model || DEFAULT_MODEL,
          temperature: 0.35,
          maxTokens: 320,
          timeoutMs: 9000,
        });
      }
      const d = llmRes && llmRes.ok && llmRes.data && typeof llmRes.data === 'object' ? llmRes.data : null;
      const polished = d && typeof d.polishedText === 'string' ? d.polishedText.trim() : '';
      if (polished && polished.length >= 4) {
        const sentiment = String(d.sentiment || 'constructive').toLowerCase();
        const defaultNote = sentiment === 'positive'
          ? '✨ AI 已保留你的正向心声，润色得更温暖自然（可随时一键还原）'
          : (sentiment === 'venting'
            ? '✨ AI 已自动隐去敏感特征并柔化语气，转化为温和得体的改进建议（可随时一键还原）'
            : '✨ AI 已帮你润色得更清晰自然，保留原意（可随时一键还原）');
        return {
          ok: true,
          sentiment,
          polishedText: polished.slice(0, 360),
          improvedNote: (typeof d.improvedNote === 'string' && d.improvedNote.trim()) ? d.improvedNote.trim().slice(0, 90) : defaultNote,
          source: llmRes.source || 'llm',
          modelUsed: llmRes.model || '',
        };
      }
    } catch (_) {}
    return { ok: false, error: 'llm_unavailable' };
  }

  global.DioramaAI = {
    VERSION: '34.0.0-gpt62sol-zip-smartguide',
    DEFAULT_MODEL,
    FALLBACK_MODEL,
    POP_CANDIDATE_MODELS,
    POP_ATTEMPT_TIMEOUT_MS,
    DOWNLOADED_SKILL_FP_KEY,
    BADGE_TIERS,
    WILD_BOSS_SCENARIOS,
    getWildBossScenarios,
    evaluateBossFixIdea,
    IAGENT_SYNC_STATUS,
    normalizeFileMeta,
    hasPopModelSdk,
    getCachedPopModel: () => cachedWorkingPopModel,
    callGatewayJson,
    callPopSdkChatJson,
    callPopSdkChatText,
    callGatewayChatText,
    moderateUgcText,
    moderateUgcTextLocal,
    polishWorldTreeVoice,
    chatWithPersona,
    resolveSmartGuideIntent,
    clearSmartGuideMemory,
    extractCleanCharacterOrPetName,
    extractZipSourceBundle,
    detectSourceDomainTheme,
    renderPixelSpecToDataUrls,
    resolveCodePetArchetypeKey,
    fetchRealtimeCharacterFacts,
    forgeCustomPetFromCode,
    rollPetForgeRarity,
    RARITY_FORGE_META,
    ICONIC_CODE_PET_TEMPLATES,
    recordDownloadedSkillFingerprint,
    getDownloadedSkillFingerprints: loadDownloadedSkillFingerprints,
    verifySkillUploadOriginality,
    verifySkillUploadOriginalitySync,
    getGovernanceNotice,
    configureGateway,
    evaluateWorkAndLevel,
    curateGallerySubmission,
    guideRootCauseStep,
    forgeCustomAiPet,
    synthesizeCompositionalPixelPet,
    COMPOSITIONAL_BODIES,
    COMPOSITIONAL_OVERLAYS,
  };
})(typeof window !== 'undefined' ? window : globalThis);
