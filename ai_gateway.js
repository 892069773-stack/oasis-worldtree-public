/**
 * ai_gateway.js — v22.0 极简清朗 · 去职级徽章、Skill资产包与匿名品牌礼遇版 (`window.DioramaAI`)
 * -----------------------------------------------------------------------------------
 * Connects to Enterprise AI Gateway (`gpt-4o-mini`) with strict zero-hang `Promise.race`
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
 *   - Displays explicit governance notice: Demo uses AI Gateway (`gpt-4o-mini`); production binds
 *     strictly to Organization-Level Public AI Gateway accounts, never personal employee quotas.
 */
(function (global) {
  'use strict';

  const DEFAULT_BASE_URL = 'https://api.openai.com/v1';
  const DEFAULT_MODEL = 'gpt-4o-mini';
  const FALLBACK_MODEL = 'gpt-4o';
  const REQUEST_TIMEOUT_MS = 16000;
  const POP_CANDIDATE_MODELS = Object.freeze([
    'deepseek-v3',
    'gpt-4o-mini',
    'qwen-plus',
    'gpt-4o-mini',
    'claude-3-5-sonnet-20241022',
  ]);
  const POP_ATTEMPT_TIMEOUT_MS = 3200;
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
        const stored = global.localStorage.getItem('diorama_ai_gw_key');
        if (stored && stored.trim().length > 10) return stored.trim();
      }
    } catch (_) {}
    return '';
  }

  function hasCloudModelSdk() {
    return Boolean(
      global &&
      global.OasisCloudSDK &&
      global.OasisCloudSDK.model &&
      typeof global.OasisCloudSDK.model.request === 'function'
    );
  }

  function getMaskedKey() {
    if (hasCloudModelSdk()) return 'popsdk-server-bound';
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

  async function callPopSdkChatJson(systemPrompt, userPrompt, opts = {}) {
    if (!hasCloudModelSdk() || !runtimeConfig.preferLive || global.__DIORAMA_SKIP_REMOTE_AI__ === true) {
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

  async function callAiGatewayJson(systemPrompt, userPrompt, timeoutMs, extraOpts) {
    if (!runtimeConfig.preferLive || global.__DIORAMA_SKIP_REMOTE_AI__ === true) {
      return { ok: false, reason: 'skip_remote' };
    }

    // 1. Keyless server-bound AI Gateway via OasisCloudSDK.model.request BEFORE checking getActiveKey()
    if (hasCloudModelSdk()) {
      const popRes = await callPopSdkChatJson(systemPrompt, userPrompt, {
        timeoutMs: Number(timeoutMs) || REQUEST_TIMEOUT_MS,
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

    const limitMs = Math.max(1200, Number(timeoutMs) || REQUEST_TIMEOUT_MS);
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
    });

    const fetchPromise = (async () => {
      try {
        const url = getActiveBaseUrl() + '/chat/completions';
        const activeModel = getActiveModel();
        const reqBody = {
          model: activeModel,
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
          return { ok: false, reason: 'http_' + resp.status };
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
          modelUsed: data.model || activeModel,
          latencyMs: Date.now() - t0,
        };
      } catch (_) {
        return { ok: false, reason: 'network_or_cors' };
      }
    })();

    const res = await Promise.race([fetchPromise, timeoutPromise]);
    if (timerId) clearTimeout(timerId);
    if (res && res.ok) {
      runtimeConfig.lastSource = 'ai-gw:' + (res.modelUsed || DEFAULT_MODEL);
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
  const UGC_PORN_GAMBLE_DRUG_RE = /(色情|裸聊|约炮|黄片|嫖娼|赌博|网赌|百家乐|冰毒|大麻|海洛因|吸毒|毒品|\b(porn|xxx|nsfw|cocaine|heroin|meth)\b|違法薬物|オンラインカジノ)/i;
  const UGC_PROFANITY_RE = /(傻逼|煞笔|妈的|他妈的|滚蛋|去死|草泥马|废物|垃圾公司|傻X|sb领导|\b(fuck|shit|bitch|asshole)\b|クソ会社|死ね|バカ野郎)/i;
  const UGC_NEGATIVITY_RE = /(不想上班|不想工作|不干了|摆烂等裁|混吃等死|破班|摆烂辞职|i\s*hate\s*this\s*company|仕事したくない|会社辞めたい)/i;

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

    if (hasCloudModelSdk() && runtimeConfig.preferLive && global.__DIORAMA_SKIP_REMOTE_AI__ !== true) {
      const clean = String(text || '').trim().slice(0, 500);
      const sys = [
        '你是绿洲社区清朗友善内容审核器。',
        '请拦截：色情低俗、赌博毒品、脏话辱骂与人身攻击、职场恶意攻击/极端摆烂负能量宣泄、薪资薪酬明细或密钥泄露。',
        '正常轻松的日常生活、电影音乐、美食探店、萌宠风景、友好交流一律放行(allowed:true)。',
        '只输出紧凑JSON：{"allowed":true,"reason":""} 或 {"allowed":false,"reason":"温和提示原因(<=28字)"}',
      ].join('\n');
      const usr = JSON.stringify({ scene: String(sceneLabel || 'UGC').slice(0, 24), text: clean });
      const popRes = await callPopSdkChatJson(sys, usr, { timeoutMs: 3200, maxTokens: 80 });
      if (popRes && popRes.ok && popRes.data && typeof popRes.data.allowed === 'boolean') {
        if (!popRes.data.allowed) {
          return {
            allowed: false,
            reason: String(popRes.data.reason || getUgcBlockReason()).trim() || getUgcBlockReason(),
            source: 'popsdk:' + (popRes.modelUsed || 'ai-gw'),
            scene: sceneLabel,
          };
        }
        return {
          allowed: true,
          reason: '',
          source: 'popsdk:' + (popRes.modelUsed || 'ai-gw'),
          scene: sceneLabel,
        };
      }
    }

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
      .replace(/[\s.,!?;:'"()[\]{}<>\/\\|`~@#$%^&*+=_-，。！？；：、“”‘’（）【】《》、·…—～★☆✨🔥📦📥📤🚀🏗️📈🌱🌟👑]+/g, '');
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

  function extractSkillFields(work) {
    const w = (work && typeof work === 'object') ? work : {};
    const title = String(w.title || w.name || '').trim();
    const category = normalizeSkillCategory(w.category || w.role || w.roleId || w.trackId || '');
    const summary = String(w.summary || w.desc || w.errorFlowHighlight || '').trim();
    const promptOrContent = String(
      w.prompt || w.content || w.body || w.skillMd || w.template || w.contentPreview || w.downloadContent || ''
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

    return {
      workId: String(w.workId || w.id || '').trim(),
      title,
      category,
      titleNorm,
      bodyNorm,
      promptNorm,
      combinedNorm,
      nonSpaceLen: nonSpaceCombined.length,
      hash: fnv1aHex(combinedNorm),
      bodyHash: bodyNorm ? fnv1aHex(bodyNorm) : '',
      rawSummaryPreview: (summary || promptOrContent || strippedFile).slice(0, 180),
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
    return best;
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

    const downloadedFps = loadDownloadedSkillFingerprints();
    let maxSim = 0;
    for (let i = 0; i < downloadedFps.length; i++) {
      const fp = downloadedFps[i];
      const sim = computeCandidateVsRefSimilarity(cand, fp);
      if (sim > maxSim) maxSim = sim;
      if (sim >= 0.68) {
        return {
          allowed: false,
          duplicate: true,
          matchType: 'downloaded_fingerprint',
          matchedTitle: fp.title || '',
          similarity: Number(sim.toFixed(3)),
          hash: cand.hash,
          reason: dupReason,
          source: 'local_fingerprint',
        };
      }
    }

    const combinedExisting = Array.isArray(existingWorks) ? existingWorks.slice() : [];
    try {
      if (global && global.OasisGalleryMuseum && typeof global.OasisGalleryMuseum.getAllRanked === 'function') {
        const galRanked = global.OasisGalleryMuseum.getAllRanked('all');
        if (Array.isArray(galRanked)) {
          galRanked.forEach(g => combinedExisting.push(g));
        }
      }
    } catch (_) {}

    const scoredRefs = [];
    for (let i = 0; i < combinedExisting.length; i++) {
      const item = combinedExisting[i];
      if (!item || typeof item !== 'object') continue;
      const ref = extractSkillFields(item);
      if (!ref.combinedNorm && !ref.titleNorm) continue;

      const sameCategory = !cand.category || !ref.category || cand.category === ref.category;
      if (cand.titleNorm.length >= 2 && cand.titleNorm === ref.titleNorm && sameCategory) {
        return {
          allowed: false,
          duplicate: true,
          matchType: 'same_title_category',
          matchedTitle: ref.title || '',
          similarity: 1,
          hash: cand.hash,
          reason: dupReason,
          source: 'local_existing',
        };
      }

      const sim = computeCandidateVsRefSimilarity(cand, ref);
      if (sim > maxSim) maxSim = sim;
      if (sim >= 0.68) {
        return {
          allowed: false,
          duplicate: true,
          matchType: 'existing_similarity',
          matchedTitle: ref.title || '',
          similarity: Number(sim.toFixed(3)),
          hash: cand.hash,
          reason: dupReason,
          source: 'local_existing',
        };
      }
      scoredRefs.push({
        sim,
        title: ref.title.slice(0, 60),
        summary: ref.rawSummaryPreview.slice(0, 120),
      });
    }

    scoredRefs.sort((a, b) => b.sim - a.sim);
    return {
      allowed: true,
      duplicate: false,
      similarity: Number(maxSim.toFixed(3)),
      hash: cand.hash,
      cand,
      topRefs: scoredRefs.slice(0, 5),
      source: 'local_verified',
    };
  }

  async function verifySkillUploadOriginality(candidate, existingWorks = []) {
    const syncRes = verifySkillUploadOriginalitySync(candidate, existingWorks);
    if (!syncRes.allowed) {
      return {
        allowed: false,
        duplicate: Boolean(syncRes.duplicate),
        reason: syncRes.reason || getSkillDupReason(),
        similarity: syncRes.similarity,
        matchType: syncRes.matchType,
        matchedTitle: syncRes.matchedTitle,
        source: syncRes.source,
      };
    }

    const { cand, topRefs, similarity } = syncRes;
    const looksShortOrSimilar = cand.combinedNorm.length < 48 || similarity >= 0.34;
    if (looksShortOrSimilar && hasCloudModelSdk() && runtimeConfig.preferLive && global.__DIORAMA_SKIP_REMOTE_AI__ !== true) {
      const sys = [
        '你是绿洲 Skill 仓库防套壳/防刷分审核器。',
        '判断待上传候选 Skill 是否属于：①无意义乱码/水字数敷衍内容，或 ②把已有作品改名/微调同义词后重复上传套壳。',
        '若真实原创且有实际用途则放行(allowed:true)；若套壳抄袭或乱码水贴则拦截(allowed:false)。',
        '只输出紧凑JSON：{"allowed":true,"reason":""} 或 {"allowed":false,"reason":"拦截原因(<=36字)"}',
      ].join('\n');
      const usr = JSON.stringify({
        candidate: {
          title: cand.title.slice(0, 80),
          content: cand.rawSummaryPreview.slice(0, 260),
        },
        topExisting: (topRefs || []).map(r => ({ title: r.title, summary: r.summary })),
      });
      const popRes = await callPopSdkChatJson(sys, usr, { timeoutMs: 3200, maxTokens: 90 });
      if (popRes && popRes.ok && popRes.data && popRes.data.allowed === false) {
        return {
          allowed: false,
          duplicate: true,
          reason: getSkillDupReason(),
          aiNote: String(popRes.data.reason || '').slice(0, 80),
          similarity,
          matchType: 'popsdk_originality',
          source: 'popsdk:' + (popRes.modelUsed || 'ai-gw'),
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
      '你是绿洲数创工作室(Oasis Studio)“绿洲世界树”里的全司游走商人老墨兼【Skill / Rules / Memory 资产包 AI 解读与初评官】。',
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

    const remote = await callAiGatewayJson(sys, usr, REQUEST_TIMEOUT_MS);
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
        source: 'ai-gw:' + (remote.modelUsed || DEFAULT_MODEL),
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

    const remote = await callAiGatewayJson(sys, usr, REQUEST_TIMEOUT_MS);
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
        source: 'ai-gw:' + (remote.modelUsed || DEFAULT_MODEL),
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

    const remote = await callAiGatewayJson(sys, usr, REQUEST_TIMEOUT_MS);
    if (remote && remote.ok && remote.data) {
      const d = remote.data;
      return {
        ok: true,
        source: 'ai-gw:' + (remote.modelUsed || DEFAULT_MODEL),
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

  function extractCleanPetName(rawPrompt, parsedJson, fallbackName) {
    const cleanText = (inputStr, fb) => {
      let s = String(inputStr || '').trim();
      if (!s || s.startsWith('{') || s.startsWith('📦')) return fb;
      const quotedNamed = s.match(/(?:名叫|叫作|叫做|名字叫|名字是|起名叫|取名叫|名为|命名为|叫)\s*[「『"'“【]\s*([^」』"'”】\r\n]{1,14}?)\s*[」』"'”】]/);
      if (quotedNamed && quotedNamed[1] && quotedNamed[1].trim()) {
        return quotedNamed[1].trim().slice(0, 16);
      }
      const unquotedNamed = s.match(/(?:名叫|叫作|叫做|名字叫|名字是|起名叫|取名叫|名为|命名为|叫)\s*([^，,。！!？?\s「」『』"'“”【】]{1,12}?)(?=的(?:[^\s，,。！!？?]{1,8}(?:[，,。！!？?\s]|$)|$)|[，,。！!？?\s「」『』"'“”【】]|$)/);
      if (unquotedNamed && unquotedNamed[1] && unquotedNamed[1].trim()) {
        return unquotedNamed[1].trim().slice(0, 16);
      }
      const firstClause = s.split(/[，,。·:：;；!！?？\r\n]/)[0].trim();
      if (firstClause) s = firstClause;
      const leadConvRe = /^(?:(?:请问|麻烦|帮我|给我|我想|我要|想要|能不能|可以|求|请|来|整|搞|弄|造|召唤|领养|孵化|锻造|生成|捏|画|定制|做|养|换)+(?:一个|一只|一条|一头|一位|一匹|一架|一台|一尾|个|只|条|头|位|匹|架|台)?|(?:一个|一只|一条|一头|一位|一匹|一架|一台|一尾)|(?:超帅的|超酷的|可爱的|软萌的|威风的|霸气的|会喷火的|会飞的|发光的|无敌的|厉害的|超级|迷你|小小|专属|帅气的|呆萌的|奶凶的))\s*/u;
      const leadQuantRe = /^(?:个|只|条|头|位|匹|尾)(?=.{2,})\s*/u;
      const leadQuoteRe = /^[「『"'“‘【（(\s]+/u;
      const trailPunctRe = /[！!。，,？?～~…·、；;：:"'“”‘’「」『』（）()【】\[\]\s吧呀啊啦呢噢哦喔嘛呗哟]+$/u;
      for (let i = 0; i < 6; i++) {
        const prev = s;
        s = s.replace(leadConvRe, '').trim();
        s = s.replace(leadQuantRe, '').trim();
        s = s.replace(leadQuoteRe, '').trim();
        s = s.replace(trailPunctRe, '').trim();
        if (s === prev) break;
      }
      if (s.length >= 2 && s.length <= 14 && !/[{}()]/.test(s)) {
        return s;
      }
      return s.replace(/[\s{}()[\]"'「」『』]/g, '').slice(0, 10) || fb;
    };
    if (parsedJson && typeof parsedJson.name === 'string' && parsedJson.name.trim()) {
      const jName = parsedJson.name.trim();
      if (/^(?:请问|麻烦|帮我|给我|我想|我要|想要|来|整|搞|造|召唤|领养|生成|打造|孵化|名叫|叫作|叫做|名字叫|名字是|起名叫|取名叫|名为|叫)/.test(jName)) {
        return cleanText(jName, fallbackName);
      }
      return jName.slice(0, 18);
    }
    return cleanText(rawPrompt, fallbackName);
  }

  function synthesizeCompositionalPixelPet(promptOrCode, extraOpts) {
    const raw = String(promptOrCode || '').trim();
    const parsedJson = (extraOpts && extraOpts.bundleSpec && typeof extraOpts.bundleSpec === 'object')
      ? extraOpts.bundleSpec
      : extractJsonBlock(raw);
    const specHint = `${raw} ${(parsedJson && (parsedJson.species || parsedJson.name || '')) || ''}`.toLowerCase();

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
      spriteDataUrls: [],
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

  async function forgeCustomAiPet(payload) {
    const rawPrompt = String((payload && (payload.promptOrCode || payload.prompt)) || '').trim();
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
      return Object.assign({}, fallback, apiPet, {
        ok: true,
        compositional: true,
        source: 'oasis-pixel-forge-api',
        id: String(apiPet.id || fallback.id),
        name: String(apiPet.name || fallback.name).slice(0, 18),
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
        palette: (apiPet.palette && typeof apiPet.palette === 'object') ? apiPet.palette : fallback.palette,
        pixelFrames: hasValidFrames ? apiPet.pixelFrames : fallback.pixelFrames,
      });
    }

    // 2. Optionally enrich flavor text via AI Gateway while strictly preserving compositional 16x16 pixelFrames & palette
    const sys = [
      '你是菜园【🔥 AI 灵宠炼金炉】的造物主。',
      '请根据同事输入的创意提示词，为这只看田灵宠润色名字、技能名、效果描述与俏皮看田口号。',
      '数值采用240点均衡制（speedStat + guardStat + lootStat = 240，单项72~88）。',
      '只输出合法 JSON：{"name":"宠物名(<=10字)","auraHex":"#facc15","speedStat":82,"guardStat":80,"lootStat":78,"skillName":"专属技能名(<=12字)","skillDesc":"守护与跨部门串门效果(<=55字)","battleCry":"俏皮看田口号(<=28字)"}',
    ].join('\n');
    const usr = JSON.stringify({
      deptName: (payload && payload.deptName) || '本部门菜园',
      roleId: (payload && payload.roleId) || 'product_builder',
      promptOrCode: rawPrompt.slice(0, 400),
    });

    const remote = await callAiGatewayJson(sys, usr, REQUEST_TIMEOUT_MS);
    if (remote && remote.ok && remote.data) {
      const d = remote.data;
      const bal = balanceStatsGateway({
        speedStat: d.speedStat ?? fallback.speedStat,
        guardStat: d.guardStat ?? fallback.guardStat,
        lootStat: d.lootStat ?? fallback.lootStat,
      });
      return Object.assign({}, fallback, {
        ok: true,
        compositional: true,
        source: 'ai-gw:' + (remote.modelUsed || DEFAULT_MODEL),
        id: 'pet_' + Date.now().toString(36),
        name: String(fallback.name || d.name || '专属灵宠').slice(0, 18),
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
        battleCry: String(d.battleCry || fallback.battleCry).slice(0, 48),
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
    const remote = await callAiGatewayJson(sys, JSON.stringify({ roleId, idea: idea.slice(0, 200) }), 8000);
    if (remote && remote.ok && remote.data && remote.data.comment) {
      return {
        ok: true,
        source: 'ai-gw:' + (remote.modelUsed || DEFAULT_MODEL),
        comment: sanitizeBadgeCopy(remote.data.comment, fallbackPraise).slice(0, 100),
      };
    }
    return { ok: true, source: 'oasis-domain-engine', comment: fallbackPraise };
  }

  global.DioramaAI = {
    VERSION: '32.6.0-popsdk-guardrail-anticheat',
    DEFAULT_MODEL,
    FALLBACK_MODEL,
    POP_CANDIDATE_MODELS,
    DOWNLOADED_SKILL_FP_KEY,
    BADGE_TIERS,
    WILD_BOSS_SCENARIOS,
    getWildBossScenarios,
    evaluateBossFixIdea,
    IAGENT_SYNC_STATUS,
    normalizeFileMeta,
    hasCloudModelSdk,
    getCachedPopModel: () => cachedWorkingPopModel,
    callAiGatewayJson,
    moderateUgcText,
    moderateUgcTextLocal,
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
