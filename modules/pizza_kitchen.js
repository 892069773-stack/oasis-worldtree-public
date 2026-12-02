/**
 * modules/pizza_kitchen.js — 「🍕 Pizza Team 砖窑共创厨房」
 * Namespace: `window.OasisModules.PizzaKitchen`
 *
 * Aesthetic: Warm Storybook Parchment Board + Crisp Black Border (`暖色主板➕黑边`)
 * - Background: #FFF9ED / #FAF3E3, Border: 2.5px solid #1E1B18, Shadow: 0 8px 0 #1E1B18
 * - Espresso Ink #1E1B18, Warm Amber / Terracotta / Emerald accents
 * - ZERO dark-black backgrounds, ZERO blur filters, ZERO cold jargon
 *
 * Public API:
 * - `init(ctx)`
 * - `openOvenModal(opts)`
 * - `closeOvenModal()`
 * - `applyServerState(payload)`
 * - `getState()`
 */
(function (global) {
  'use strict';

  const MODULE_NAME = 'PizzaKitchen';
  const MODULE_VERSION = '32.0.0-brick-oven-kitchen';
  const STYLE_ID = 'oasis-pizza-kitchen-style';
  const OVERLAY_ID = 'oasis-pizza-kitchen-overlay';
  const STORAGE_KEY = 'oasis_pizza_kitchen_state_v1';
  const FETCH_TIMEOUT_MS = 3800;

  // Canonical 3 Roles matching DioramaState.PIZZA_ROLES
  const ROLE_SPECS = Object.freeze({
    architect: Object.freeze({
      id: 'architect',
      shortEn: 'Architect',
      shortZh: '研发',
      badge: '🏗️ Architect · 研发',
      layerNum: 1,
      layerName: '金脆披萨胚子',
      layerEmoji: '🫓',
      accent: '#D97706',
      tintBg: '#FEF3C7',
      bonusTip: '🏗️ 研发同学上传架构设计 / 后端接口 / 降幻觉稳态 Skill，立享 1.5× 角色契合加成！',
      keywords: /(架构|后端|接口|熔断|回滚|校验|防错|降幻觉|缓存|性能|管道|脚本|服务|灰度|并发|数据库|Skill|API|SQL|Agent|代码|监控)/i,
      placeholderTitle: '例如：跨区灰度切流与异常自动回滚守护流',
      placeholderBody: '写下你的核心步骤、关键校验点或防踩坑小护栏，队友看一眼就能直接接上用！',
    }),
    prod_builder: Object.freeze({
      id: 'prod_builder',
      shortEn: 'ProdBuilder',
      shortZh: '产品',
      badge: '🚀 ProdBuilder · 产品',
      layerNum: 2,
      layerName: '浓香番茄芝士层',
      layerEmoji: '🍅',
      accent: '#D95338',
      tintBg: '#FDE8E2',
      bonusTip: '🚀 产品同学上传方案文档 / 交互原型 / 体验验收与评测清单，立享 1.5× 角色契合加成！',
      keywords: /(方案|原型|PRD|交互|体验|验收|清单|评测|看板|Demo|界面|流程|评估|追问|话术|用户|实验|A\/B|需求|卡片)/i,
      placeholderTitle: '例如：发版前 10 项体验自检清单与降级话术卡',
      placeholderBody: '分享你的清晰流程卡片、原型亮点或验收小清单，帮整条链路丝滑落地！',
    }),
    biz_driver: Object.freeze({
      id: 'biz_driver',
      shortEn: 'BizDriver',
      shortZh: '业务',
      badge: '🧭 BizDriver · 业务',
      layerNum: 3,
      layerName: '南洋金牌秘料层',
      layerEmoji: '🌶️',
      accent: '#2F9E68',
      tintBg: '#DCFCE7',
      bonusTip: '🧭 业务/运营同学上传增长打法 / 招聘筛选 / 客户运营与本地化 SOP，立享 1.5× 角色契合加成！',
      keywords: /(增长|运营|招聘|简历|客户|本地化|转化|拉新|裂变|活动|公告|值班|SOP|渠道|商机|激励|GTM|HR|面试|东南亚|狮城)/i,
      placeholderTitle: '例如：东南亚重点客户发版公告节奏与值班手册',
      placeholderBody: '写下你的业务切入点、推进节奏或转化小妙招，给整张工作流披萨撒上灵魂秘料！',
    }),
  });

  const ROLE_ORDER = Object.freeze(['architect', 'prod_builder', 'biz_driver']);

  // 3 Global Product Division Recommended Real-World Workflow Missions
  const GBU_MISSIONS = Object.freeze([
    Object.freeze({
      id: 'mission_resume_flow',
      indexLabel: '①',
      title: '智能简历初筛与面试流',
      subtitle: '新加坡研发与业务线通用 · 省下 65% 初筛与约面沟通时间',
      tag: '人才招聘链路',
      templates: Object.freeze({
        architect: {
          title: '简历结构化解析与防漏筛双校验 Skill',
          summary: '1. 自动抽取中英文简历里的技术栈、年限与跨区经历；2. 内置关键项缺失提醒，绝不误杀非标准排版简历；3. 输出统一 JSON 卡片直接写入面试官排期表。',
        },
        prod_builder: {
          title: '面试官一页评估卡与候选人追问引导 Demo',
          summary: '1. 根据岗位级别生成 3 道场景实战题与评分标尺；2. 面试中 1 分钟勾选亮点/风险点；3. 结束自动汇总成清爽面评卡，告别长篇手写纪要。',
        },
        biz_driver: {
          title: '狮城高潜人才画像与录用转化跟进 SOP',
          summary: '1. 拆解 绿洲重点岗位必看特质与加分信号；2. 设定 48 小时暖心反馈节点与薪资期望对齐话术；3. 联动用人团队复盘渠道转化率，提升 Offer 接单率。',
        },
      }),
    }),
    Object.freeze({
      id: 'mission_sg_release',
      indexLabel: '②',
      title: '狮城跨区发版防坑工作流',
      subtitle: '北京-新加坡跨时区协同 · 稳稳发版六点半准点吹晚风',
      tag: '稳定性保障链路',
      templates: Object.freeze({
        architect: {
          title: '跨区灰度切流与异常自动回滚守护 Skill',
          summary: '1. 5% → 25% → 100% 自动分批放量并实时核对核心接口耗时；2. 错单率超过阈值 30 秒内一键切回稳态版本；3. 自动生成双语排障线索包。',
        },
        prod_builder: {
          title: '发版前 10 项体验自检清单与优雅兜底提示卡',
          summary: '1. 覆盖弱网重试、多语种按钮截断与时区换算 10 个高频坑位；2. 异常场景自动展示温和引导提示；3. 附带 5 分钟快速回归演示路径。',
        },
        biz_driver: {
          title: '东南亚重点客户发版通知节奏与值班响应 SOP',
          summary: '1. 提前 24 小时向大客户同步变更窗口与新亮点；2. 备好中英双语常见问答卡给前线支持；3. 发版后 2 小时回访核心客户收集第一手好评。',
        },
      }),
    }),
    Object.freeze({
      id: 'mission_sea_growth',
      indexLabel: '③',
      title: '多语言海外增长自动化链路',
      subtitle: '新马泰多语种本地化 · 从创意到转化一气呵成',
      tag: '海外增长链路',
      templates: Object.freeze({
        architect: {
          title: '多语种素材批量校验与定时分发管道 Skill',
          summary: '1. 自动校对中/英/马来/泰语占位符与本地货币格式；2. 失败任务自动重试并隔离坏数据；3. 按各地区活跃高峰定时推送并回传点击日志。',
        },
        prod_builder: {
          title: '分渠道落地页转化看板与 A/B 体验实验模板',
          summary: '1. 对比首屏停留、注册漏斗与新手引导流失点；2. 内置 3 套高转化落地页卡片组件；3. 实验满 72 小时自动高亮胜出方案给团队拍板。',
        },
        biz_driver: {
          title: '新马泰本地化节点活动节奏与老客裂变方案',
          summary: '1. 结合当地节日排好两周暖场与爆发波次；2. 设计「老带新双赢礼遇」轻量分享机制；3. 每日复盘获客成本并快速加投高回报渠道。',
        },
      }),
    }),
  ]);

  // Seed Showcase Gallery (inspiring completed pizzas out of the box)
  const SEED_GALLERY = Object.freeze([
    {
      id: 'pizza_seed_1',
      missionId: 'mission_sg_release',
      missionTitle: '狮城跨区发版防坑工作流',
      bakedAt: Date.now() - 3600 * 1000 * 5,
      synergyMultiplier: 2.5,
      starlightEarned: 120,
      teamLabel: '水豚阿呆 × 柴犬旺财 × 小熊猫团子',
      layers: {
        architect: {
          roleId: 'architect',
          authorName: '水豚阿呆 #089',
          title: '跨区灰度自动回滚守卫 Skill',
          summary: '核心接口异常 30 秒自动切回稳态分支，并自动打包故障上下文发到值班群。',
          roleMatched: true,
        },
        prod_builder: {
          roleId: 'prod_builder',
          authorName: '柴犬旺财 #607',
          title: '发版 10 项体验自检与弱网提示卡',
          summary: '把新加坡弱网、多语种截断和 SGT 时区换算浓缩成 5 分钟上线自查卡。',
          roleMatched: true,
        },
        biz_driver: {
          roleId: 'biz_driver',
          authorName: '小熊猫团子 #315',
          title: '东南亚大客户暖心升级通知 SOP',
          summary: '提前一天发双语亮点预告，发版后两小时回访收集真实反馈，零客诉平稳落地。',
          roleMatched: true,
        },
      },
    },
    {
      id: 'pizza_seed_2',
      missionId: 'mission_resume_flow',
      missionTitle: '智能简历初筛与面试流',
      bakedAt: Date.now() - 3600 * 1000 * 19,
      synergyMultiplier: 3.0,
      starlightEarned: 150,
      teamLabel: '三花猫年糕 × 水獭阿泽 × 三花猫小橘',
      layers: {
        architect: {
          roleId: 'architect',
          authorName: '三花猫年糕 #185',
          title: '双语简历结构化防漏筛管道',
          summary: '精准提炼技术栈与海外项目亮点，遇到少见格式自动转人工复核不漏掉黑马。',
          roleMatched: true,
        },
        prod_builder: {
          roleId: 'prod_builder',
          authorName: '水獭阿泽 #204',
          title: '一页式面试评估与追问引导卡',
          summary: '把冗长题库压缩成 3 道情景实战题，面试完一分钟导出结构化结论。',
          roleMatched: true,
        },
        biz_driver: {
          roleId: 'biz_driver',
          authorName: '三花猫小橘 #512',
          title: '48 小时暖心跟进与 Offer 转化清单',
          summary: '打通面试官和用人团队节奏，48 小时内必给清晰反馈，候选人好评率大涨。',
          roleMatched: true,
        },
      },
    },
  ]);

  // --------------------------------------------------------------------------
  // Internal State
  // --------------------------------------------------------------------------
  let initialized = false;
  let modalOpen = false;
  let stage = 'intro'; // 'intro' | 'workspace' | 'baking' | 'baked_celebration'
  let activeTab = 'contribute'; // 'contribute' | 'team' | 'gallery'
  let selectedMissionId = GBU_MISSIONS[0].id;
  let selectedRoleId = 'prod_builder';
  let draftTitle = '';
  let draftSummary = '';
  let draftFileName = '';
  let lastAnimatedLayer = null;
  let expandedGalleryId = null;
  let lastBakeResult = null;
  let introTimerId = null;
  let bakeTimerIds = [];
  let audioCtx = null;

  let kitchenState = {
    missionId: GBU_MISSIONS[0].id,
    layers: {
      architect: null,
      prod_builder: null,
      biz_driver: null,
    },
    teamMembers: [], // { id, name, roleId, species, isRealFriend, online, deptName, peerId, cwId }
    gallery: SEED_GALLERY.map(clonePizzaRecord),
    bakedCount: 0,
    updatedAt: Date.now(),
  };

  // --------------------------------------------------------------------------
  // Safe Helpers & Platform Bridges
  // --------------------------------------------------------------------------
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function clonePizzaRecord(rec) {
    if (!rec || typeof rec !== 'object') return null;
    return {
      ...rec,
      layers: {
        architect: rec.layers && rec.layers.architect ? { ...rec.layers.architect } : null,
        prod_builder: rec.layers && rec.layers.prod_builder ? { ...rec.layers.prod_builder } : null,
        biz_driver: rec.layers && rec.layers.biz_driver ? { ...rec.layers.biz_driver } : null,
      },
    };
  }

  function getDS() {
    return global.DioramaState || null;
  }

  function getLiveCoop() {
    return (global.OasisModules && global.OasisModules.LiveCoop) || global.OasisCoop || null;
  }

  function normalizeRoleId(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (!s) return 'prod_builder';
    if (s.includes('arch') || s.includes('研发') || s.includes('架构') || s.includes('dev') || s.includes('eng')) {
      return 'architect';
    }
    if (s.includes('biz') || s.includes('业务') || s.includes('运营') || s.includes('商业') || s.includes('hr') || s.includes('ops') || s.includes('growth')) {
      return 'biz_driver';
    }
    if (s.includes('prod') || s.includes('产品') || s.includes('pm') || s.includes('ux') || s.includes('design')) {
      return 'prod_builder';
    }
    const ds = getDS();
    if (ds && typeof ds.resolvePizzaRoleId === 'function') {
      const resolved = ds.resolvePizzaRoleId(raw);
      if (ROLE_SPECS[resolved]) return resolved;
    }
    return 'prod_builder';
  }

  function getPlayerProfile() {
    const ds = getDS();
    const lc = getLiveCoop();
    const raw = (ds && (ds.raw || ds.state)) || {};
    const myRole = normalizeRoleId(raw.pizzaRole || (ds && typeof ds.getPizzaRoleInfo === 'function' ? ds.getPizzaRoleInfo().id : 'prod_builder'));
    const peerId = (lc && typeof lc.getMyPeerId === 'function' && lc.getMyPeerId()) || raw.peerId || 'local_player';
    const name = (lc && typeof lc.getMyAnonName === 'function' && lc.getMyAnonName())
      || raw.customNickname
      || raw.anonName
      || raw.playerName
      || '绿洲共创伙伴';
    const species = raw.avatarSpecies || 'otter';
    const deptName = (lc && typeof lc.getMyDeptName === 'function' && lc.getMyDeptName())
      || (ds && typeof ds.getActiveWorkshopDept === 'function' && ds.getActiveWorkshopDept()?.name)
      || '新加坡智能体组';
    return { peerId, name, roleId: myRole, species, deptName };
  }

  function speciesEmoji(sp) {
    const map = {
      otter: '🦦', capybara: '🦫', shiba: '🐕', redpanda: '🦊', cat: '🐱',
      bunny: '🐰', corgi: '🐶', goose: '🦢', nailong: '🐲', cloudspirit: '☁️',
    };
    return map[String(sp || '').toLowerCase()] || '🦦';
  }

  function canCallApi() {
    const lc = getLiveCoop();
    if (lc && typeof lc.canUseBackendApi === 'function') {
      try { return Boolean(lc.canUseBackendApi()); } catch (_) {}
    }
    if (typeof location !== 'undefined' && /surge\.sh|github\.io|netlify\.app|vercel\.app/i.test(location.hostname || '')) {
      return false;
    }
    return typeof fetch === 'function';
  }

  function buildApiUrl(path) {
    const lc = getLiveCoop();
    if (lc && typeof lc.buildApiUrl === 'function') {
      try { return lc.buildApiUrl(path); } catch (_) {}
    }
    return path;
  }

  async function postJsonSafe(path, body) {
    if (!canCallApi()) return { ok: false, offline: true };
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const tid = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (_) {} }, FETCH_TIMEOUT_MS) : null;
    try {
      const res = await fetch(buildApiUrl(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {}),
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (!res.ok) return { ok: false, status: res.status };
      const data = await res.json().catch(() => ({}));
      return { ok: true, data };
    } catch (_) {
      return { ok: false, offline: true };
    } finally {
      if (tid) clearTimeout(tid);
    }
  }

  async function getJsonSafe(path) {
    if (!canCallApi()) return { ok: false, offline: true };
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const tid = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (_) {} }, FETCH_TIMEOUT_MS) : null;
    try {
      const res = await fetch(buildApiUrl(path), {
        method: 'GET',
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (!res.ok) return { ok: false, status: res.status };
      const data = await res.json().catch(() => ({}));
      return { ok: true, data };
    } catch (_) {
      return { ok: false, offline: true };
    } finally {
      if (tid) clearTimeout(tid);
    }
  }

  // Playful tactile Web Audio SFX (respects mute state!)
  function playKitchenSfx(kind) {
    try {
      const ds = getDS();
      if (ds && typeof ds.isAudioMuted === 'function' && ds.isAudioMuted()) return;
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime;

      const beep = (freq, start, dur, type, vol) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = type || 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(vol || 0.09, start + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      };

      if (kind === 'oven_open') {
        beep(240, now, 0.12, 'sine', 0.07);
        beep(360, now + 0.08, 0.16, 'triangle', 0.08);
        beep(520, now + 0.18, 0.22, 'triangle', 0.07);
      } else if (kind === 'layer_add') {
        beep(523.25, now, 0.10, 'triangle', 0.09);
        beep(659.25, now + 0.07, 0.12, 'triangle', 0.09);
        beep(783.99, now + 0.14, 0.18, 'sine', 0.08);
      } else if (kind === 'sizzle_bake') {
        // Warm rising chime + celebratory brass chord
        beep(392.0, now, 0.14, 'triangle', 0.08);
        beep(493.88, now + 0.12, 0.14, 'triangle', 0.08);
        beep(587.33, now + 0.24, 0.18, 'triangle', 0.09);
        beep(783.99, now + 0.42, 0.35, 'sine', 0.11);
        beep(987.77, now + 0.52, 0.40, 'triangle', 0.09);
        beep(1174.66, now + 0.62, 0.46, 'sine', 0.09);
      } else if (kind === 'invite') {
        beep(587.33, now, 0.09, 'sine', 0.07);
        beep(880.0, now + 0.08, 0.14, 'triangle', 0.08);
      }
    } catch (_) {}
  }

  // --------------------------------------------------------------------------
  // Persistence & State Calculation
  // --------------------------------------------------------------------------
  function loadLocalState() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      if (parsed.missionId && GBU_MISSIONS.some(m => m.id === parsed.missionId)) {
        kitchenState.missionId = parsed.missionId;
        selectedMissionId = parsed.missionId;
      }
      if (parsed.layers && typeof parsed.layers === 'object') {
        ROLE_ORDER.forEach(rk => {
          kitchenState.layers[rk] = parsed.layers[rk] && typeof parsed.layers[rk] === 'object'
            ? { ...parsed.layers[rk] }
            : null;
        });
      }
      if (Array.isArray(parsed.teamMembers)) {
        kitchenState.teamMembers = parsed.teamMembers.slice(0, 4).filter(m => m && m.id);
      }
      if (Array.isArray(parsed.gallery) && parsed.gallery.length) {
        kitchenState.gallery = parsed.gallery.slice(0, 24).map(clonePizzaRecord).filter(Boolean);
      }
      if (Number.isFinite(Number(parsed.bakedCount))) {
        kitchenState.bakedCount = Math.max(0, Math.floor(Number(parsed.bakedCount)));
      }
    } catch (_) {}
  }

  function saveLocalState() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        missionId: kitchenState.missionId,
        layers: kitchenState.layers,
        teamMembers: kitchenState.teamMembers,
        gallery: kitchenState.gallery.slice(0, 20),
        bakedCount: kitchenState.bakedCount,
        updatedAt: Date.now(),
      }));
    } catch (_) {}
  }

  function getActiveMission() {
    return GBU_MISSIONS.find(m => m.id === selectedMissionId) || GBU_MISSIONS[0];
  }

  function computeSynergyStats() {
    const filledRoles = ROLE_ORDER.filter(rk => Boolean(kitchenState.layers[rk]));
    const count = filledRoles.length;
    const matchedCount = filledRoles.filter(rk => kitchenState.layers[rk] && kitchenState.layers[rk].roleMatched).length;
    const distinctAuthors = new Set(
      filledRoles.map(rk => String((kitchenState.layers[rk] && kitchenState.layers[rk].authorName) || '').trim()).filter(Boolean)
    );
    const hasRealFriendTeam = kitchenState.teamMembers.some(m => m && m.isRealFriend);

    let multiplier = 1.0;
    let stageLabel = '0/3 等待揉面开炉';
    let subHint = '放上第 1 层作品即可试烤，集齐三色角色解锁 2.5× 爆炸产出！';
    let starlightReward = 0;
    let matReward = { wood: 0, leaf: 0, dew: 0, amber: 0 };

    if (count === 1) {
      multiplier = matchedCount >= 1 ? 1.3 : 1.1;
      stageLabel = '1/3 胚子就绪 · 蓄势待发';
      subHint = '已铺好 1 层！再补齐另外 2 个角色层即可引爆 2.5× 协同大丰收！';
      starlightReward = 40;
      matReward = { wood: 3, leaf: 3, dew: 2, amber: 0 };
    } else if (count === 2) {
      multiplier = matchedCount >= 2 ? 1.8 : 1.5;
      stageLabel = '2/3 配料铺满 · 临门一脚！';
      subHint = '只差最后 1 个角色层就能拼成完整业务工作流披萨，直接引爆 2.5×！';
      starlightReward = 75;
      matReward = { wood: 6, leaf: 6, dew: 4, amber: 1 };
    } else if (count === 3) {
      const tripleBoost = (distinctAuthors.size >= 2 || hasRealFriendTeam) && matchedCount === 3;
      multiplier = tripleBoost ? 3.0 : 2.5;
      stageLabel = tripleBoost
        ? '3/3 真实跨角色满贯 · 3.0× 超级爆发就绪！'
        : '3/3 完整业务工作流达成 · 2.5× 爆炸产出就绪！';
      subHint = '研发胚子 × 产品芝士 × 业务秘料全员齐活！立刻推入砖窑烘烤出炉！';
      starlightReward = tripleBoost ? 150 : 120;
      matReward = tripleBoost
        ? { wood: 12, leaf: 12, dew: 10, amber: 4 }
        : { wood: 10, leaf: 10, dew: 8, amber: 3 };
    }

    return {
      count,
      filledRoles,
      matchedCount,
      multiplier,
      stageLabel,
      subHint,
      starlightReward,
      matReward,
      isFullWorkflow: count === 3,
    };
  }

  function isRoleMatchedContent(roleId, title, summary) {
    const spec = ROLE_SPECS[roleId];
    if (!spec) return true;
    const text = `${title || ''} ${summary || ''}`.trim();
    if (text.length < 4) return false;
    return spec.keywords.test(text) || text.length >= 16;
  }

  function getAvailableInviteCandidates() {
    const lc = getLiveCoop();
    const ds = getDS();
    const me = getPlayerProfile();
    const realCandidates = [];
    const seenPeerIds = new Set([me.peerId]);

    if (lc && typeof lc.getLiveFriends === 'function') {
      try {
        const friends = lc.getLiveFriends() || [];
        friends.forEach(f => {
          const pid = String(f.peerId || f.friendPeerId || '').trim();
          if (!pid || seenPeerIds.has(pid)) return;
          seenPeerIds.add(pid);
          realCandidates.push({
            id: `peer_${pid}`,
            peerId: pid,
            name: f.displayName || f.anonName || '绿洲好友',
            roleId: normalizeRoleId(f.role),
            species: f.species || 'otter',
            isRealFriend: true,
            isAcceptedFriend: true,
            online: Boolean(f.online),
            deptName: f.deptName || '互加好友',
            location: f.online ? (f.locationLabel || '在线活跃中') : '好友列表（可离线留言邀约）',
          });
        });
      } catch (_) {}
    }

    if (lc && typeof lc.getOnlinePeersAll === 'function') {
      try {
        const peers = lc.getOnlinePeersAll() || [];
        peers.forEach(p => {
          const pid = String(p.peerId || '').trim();
          if (!pid || seenPeerIds.has(pid)) return;
          seenPeerIds.add(pid);
          realCandidates.push({
            id: `peer_${pid}`,
            peerId: pid,
            name: p.displayName || p.anonName || '在线同事',
            roleId: normalizeRoleId(p.role),
            species: p.species || 'shiba',
            isRealFriend: true,
            isAcceptedFriend: Boolean(p.isFriend),
            online: true,
            deptName: p.deptName || '同场在线',
            location: p.locationLabel || '绿洲在线中',
          });
        });
      } catch (_) {}
    }

    // Teammates (coworkers from DioramaState.COWORKER_PROFILES)
    const teammates = [];
    const profiles = (ds && Array.isArray(ds.COWORKER_PROFILES) && ds.COWORKER_PROFILES) || [];
    profiles.slice(0, 12).forEach(cw => {
      teammates.push({
        id: `cw_${cw.idx}`,
        cwId: `cw_${cw.idx}`,
        name: cw.species ? `${cw.species} #${cw.num}` : (cw.anonName || `绿洲搭档 #${cw.num}`),
        roleId: normalizeRoleId(cw.role),
        species: cw.idx % 4 === 0 ? 'capybara' : (cw.idx % 4 === 1 ? 'cat' : (cw.idx % 4 === 2 ? 'shiba' : 'redpanda')),
        isRealFriend: false,
        online: true,
        deptName: cw.trueDeptShort || '绿洲协同组',
        bio: cw.bio || '擅长跨角色协同拼工作流披萨',
      });
    });

    return { realCandidates, teammates };
  }

  function formatRelTime(ts) {
    const diffSec = Math.max(1, Math.floor((Date.now() - (Number(ts) || Date.now())) / 1000));
    if (diffSec < 60) return '刚刚出炉';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分钟前`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小时前`;
    return `${Math.floor(diffSec / 86400)} 天前`;
  }

  // --------------------------------------------------------------------------
  // Self-Injected Warm Storybook Parchment + Crisp Black Border CSS
  // (ZERO blur filters, ZERO dark-black panels!)
  // --------------------------------------------------------------------------
  function ensureStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
#${OVERLAY_ID} {
  position: fixed;
  inset: 0;
  z-index: 10850;
  background: rgba(46, 34, 22, 0.56);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  color: #1E1B18;
  box-sizing: border-box;
}
#${OVERLAY_ID} *, #${OVERLAY_ID} *::before, #${OVERLAY_ID} *::after {
  box-sizing: border-box;
}

.opk-board {
  width: min(1080px, 96vw);
  max-height: 92vh;
  background: #FFF9ED;
  border: 2.5px solid #1E1B18;
  border-radius: 22px;
  box-shadow: 0 8px 0 #1E1B18;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  animation: opkBoardPop 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes opkBoardPop {
  0% { opacity: 0; transform: translateY(14px) scale(0.96); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}

/* Header */
.opk-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px;
  background: #FAF3E3;
  border-bottom: 2.5px solid #1E1B18;
  flex-shrink: 0;
}
.opk-title-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.opk-title {
  margin: 0;
  font-size: 20px;
  font-weight: 900;
  color: #1E1B18;
  letter-spacing: 0.2px;
}
.opk-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
  border: 2px solid #1E1B18;
  background: #FEF3C7;
  color: #92400E;
}
.opk-pill.emerald { background: #DCFCE7; color: #166534; }
.opk-pill.terra { background: #FDE8E2; color: #9E2F1B; }
.opk-pill.cream { background: #FFFDF7; color: #5C4A38; }

.opk-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* Tactile Comic Buttons */
.opk-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 12px;
  border: 2.5px solid #1E1B18;
  background: #FFFDF7;
  color: #1E1B18;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 4px 0 #1E1B18;
  transition: transform 0.1s ease, box-shadow 0.1s ease, background 0.15s ease;
  user-select: none;
}
.opk-btn:hover:not(:disabled) {
  background: #FEF3C7;
}
.opk-btn:active:not(:disabled) {
  transform: translateY(2px);
  box-shadow: 0 2px 0 #1E1B18;
}
.opk-btn:disabled {
  opacity: 0.52;
  cursor: not-allowed;
  box-shadow: 0 2px 0 #1E1B18;
}
.opk-btn.primary {
  background: #F59E0B;
  color: #1E1B18;
}
.opk-btn.primary:hover:not(:disabled) { background: #FBBF24; }
.opk-btn.fire {
  background: #D95338;
  color: #FFFDF7;
}
.opk-btn.fire:hover:not(:disabled) { background: #E3644B; }
.opk-btn.emerald {
  background: #2F9E68;
  color: #FFFDF7;
}
.opk-btn.emerald:hover:not(:disabled) { background: #38B377; }
.opk-btn.sm {
  padding: 5px 10px;
  font-size: 12px;
  border-radius: 10px;
  box-shadow: 0 3px 0 #1E1B18;
}
.opk-btn.close-btn {
  width: 36px;
  height: 36px;
  padding: 0;
  font-size: 17px;
  background: #FDE8E2;
  color: #9E2F1B;
}

/* Stage 1: Brick Oven Pull-Out & Zoom Theater (0.85s, instant-clickable!) */
.opk-intro-stage {
  position: relative;
  min-height: 540px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: #FAF3E3;
  cursor: pointer;
  overflow: hidden;
  user-select: none;
}
.opk-intro-camera {
  width: 100%;
  max-width: 640px;
  display: flex;
  flex-direction: column;
  align-items: center;
  transform-origin: 50% 62%;
  animation: opkOvenCameraZoom 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
@keyframes opkOvenCameraZoom {
  0% { transform: scale(0.88) translateY(10px); opacity: 0.85; }
  38% { transform: scale(0.98) translateY(0px); opacity: 1; }
  100% { transform: scale(1.26) translateY(-28px); opacity: 1; }
}
.opk-rack-slide {
  transform-origin: 50% 50%;
  animation: opkRackPullOut 0.82s cubic-bezier(0.18, 0.9, 0.25, 1) forwards;
}
@keyframes opkRackPullOut {
  0% { transform: translateY(-48px) scale(0.68); opacity: 0.3; }
  45% { transform: translateY(10px) scale(0.95); opacity: 1; }
  100% { transform: translateY(34px) scale(1.16); opacity: 1; }
}
.opk-intro-caption {
  margin-top: 14px;
  padding: 8px 18px;
  border-radius: 999px;
  background: #FFF9ED;
  border: 2.5px solid #1E1B18;
  box-shadow: 0 4px 0 #1E1B18;
  font-size: 14px;
  font-weight: 900;
  color: #1E1B18;
  z-index: 3;
}
.opk-intro-skip {
  margin-top: 10px;
  font-size: 12px;
  font-weight: 700;
  color: #87725B;
}

/* Stage 2: 2-Column Spacious Workspace */
.opk-body {
  display: grid;
  grid-template-columns: minmax(340px, 1.04fr) minmax(380px, 1.16fr);
  gap: 18px;
  padding: 18px 20px 20px;
  overflow-y: auto;
  flex: 1;
  min-height: 0;
  background: #FFF9ED;
}
@media (max-width: 860px) {
  .opk-body {
    grid-template-columns: 1fr;
  }
}

.opk-col {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

/* Left Column: Interactive Pizza Pan Stage */
.opk-pan-card {
  background: #FAF3E3;
  border: 2.5px solid #1E1B18;
  border-radius: 18px;
  box-shadow: 0 5px 0 #1E1B18;
  padding: 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
}
.opk-pan-toprow {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
.opk-pan-mission {
  font-size: 13px;
  font-weight: 900;
  color: #5C4A38;
  display: flex;
  align-items: center;
  gap: 6px;
}
.opk-pan-stage {
  width: 100%;
  max-width: 340px;
  aspect-ratio: 1 / 1;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}
.opk-pan-svg {
  width: 100%;
  height: 100%;
  display: block;
}

/* Layer Pop Animations */
.opk-layer-pop {
  transform-box: fill-box;
  transform-origin: center;
  animation: opkLayerPopIn 0.45s cubic-bezier(0.22, 1.35, 0.36, 1);
}
@keyframes opkLayerPopIn {
  0% { transform: scale(0.55) rotate(-6deg); opacity: 0; }
  65% { transform: scale(1.06) rotate(2deg); opacity: 1; }
  100% { transform: scale(1) rotate(0deg); opacity: 1; }
}
.opk-flour-puff {
  transform-box: fill-box;
  transform-origin: center;
  animation: opkFlourPuff 0.72s ease-out forwards;
}
@keyframes opkFlourPuff {
  0% { transform: scale(0.45); opacity: 0.95; }
  100% { transform: scale(1.42); opacity: 0; }
}
.opk-sparkle-float {
  animation: opkSparkleBob 1.8s ease-in-out infinite;
}
@keyframes opkSparkleBob {
  0%, 100% { transform: translateY(0px) scale(1); }
  50% { transform: translateY(-4px) scale(1.12); }
}

/* Layer Trio Cards */
.opk-trio-grid {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 8px;
}
.opk-slot-card {
  background: #FFFDF7;
  border: 2px solid #1E1B18;
  border-radius: 12px;
  padding: 8px 8px 9px;
  cursor: pointer;
  transition: transform 0.12s ease, background 0.15s ease;
  text-align: left;
  position: relative;
}
.opk-slot-card:hover {
  transform: translateY(-2px);
  background: #FEF3C7;
}
.opk-slot-card.filled {
  background: #DCFCE7;
  box-shadow: 0 3px 0 #1E1B18;
}
.opk-slot-card.selected {
  outline: 2.5px dashed #D95338;
  outline-offset: 2px;
}
.opk-slot-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  font-weight: 900;
  color: #1E1B18;
  margin-bottom: 3px;
}
.opk-slot-name {
  font-size: 12px;
  font-weight: 900;
  color: #1E1B18;
  line-height: 1.25;
}
.opk-slot-sub {
  font-size: 11px;
  color: #5C4A38;
  margin-top: 3px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Synergy Meter + Bake CTA */
.opk-synergy-card {
  background: #FFFDF7;
  border: 2.5px solid #1E1B18;
  border-radius: 16px;
  box-shadow: 0 5px 0 #1E1B18;
  padding: 13px 15px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.opk-synergy-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.opk-synergy-title {
  font-size: 14px;
  font-weight: 900;
  color: #1E1B18;
}
.opk-mult-badge {
  padding: 3px 10px;
  border-radius: 999px;
  border: 2px solid #1E1B18;
  background: #FDE68A;
  color: #92400E;
  font-size: 12px;
  font-weight: 900;
}
.opk-mult-badge.max {
  background: #D95338;
  color: #FFFDF7;
  animation: opkPulseReady 1.2s ease-in-out infinite;
}
@keyframes opkPulseReady {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.06); }
}
.opk-meter-track {
  height: 14px;
  background: #EFE4CE;
  border: 2px solid #1E1B18;
  border-radius: 999px;
  overflow: hidden;
  position: relative;
}
.opk-meter-fill {
  height: 100%;
  background: linear-gradient(90deg, #F59E0B 0%, #D95338 55%, #2F9E68 100%);
  transition: width 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  border-right: 2px solid #1E1B18;
}
.opk-synergy-hint {
  font-size: 12px;
  color: #5C4A38;
  line-height: 1.45;
  font-weight: 600;
}
.opk-bake-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.opk-bake-main {
  flex: 1;
  padding: 11px 16px;
  font-size: 15px;
}
.opk-bake-main.ready-3 {
  animation: opkPulseReady 1.4s ease-in-out infinite;
}

/* Right Column: Tabs */
.opk-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.opk-tab {
  padding: 9px 10px;
  border-radius: 13px;
  border: 2.5px solid #1E1B18;
  background: #FAF3E3;
  color: #5C4A38;
  font-size: 13px;
  font-weight: 900;
  cursor: pointer;
  box-shadow: 0 3px 0 #1E1B18;
  transition: background 0.14s ease, transform 0.1s ease;
  text-align: center;
}
.opk-tab:hover { background: #FEF3C7; color: #1E1B18; }
.opk-tab.active {
  background: #F59E0B;
  color: #1E1B18;
  transform: translateY(-1px);
  box-shadow: 0 4px 0 #1E1B18;
}

.opk-panel {
  background: #FFFDF7;
  border: 2.5px solid #1E1B18;
  border-radius: 18px;
  box-shadow: 0 5px 0 #1E1B18;
  padding: 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
}

/* Role Selector Pills */
.opk-role-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.opk-role-pill {
  padding: 8px 8px;
  border-radius: 12px;
  border: 2px solid #1E1B18;
  background: #FAF3E3;
  cursor: pointer;
  text-align: center;
  transition: background 0.14s ease, transform 0.1s ease;
}
.opk-role-pill:hover { background: #FEF3C7; }
.opk-role-pill.active {
  background: #FDE68A;
  box-shadow: 0 3px 0 #1E1B18;
  transform: translateY(-1px);
}
.opk-role-pill .rk-top { font-size: 12px; font-weight: 900; color: #1E1B18; }
.opk-role-pill .rk-sub { font-size: 11px; font-weight: 700; color: #5C4A38; margin-top: 2px; }

.opk-bonus-tip {
  background: #FEF3C7;
  border: 2px solid #1E1B18;
  border-radius: 12px;
  padding: 9px 12px;
  font-size: 12px;
  font-weight: 800;
  color: #78350F;
  line-height: 1.45;
}

/* Mission Selector */
.opk-section-label {
  font-size: 12px;
  font-weight: 900;
  color: #5C4A38;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.opk-mission-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.opk-mission-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 11px;
  border-radius: 12px;
  border: 2px solid #1E1B18;
  background: #FAF3E3;
  cursor: pointer;
  transition: background 0.12s ease;
}
.opk-mission-item:hover { background: #FEF3C7; }
.opk-mission-item.active {
  background: #DCFCE7;
  box-shadow: 0 3px 0 #1E1B18;
}
.opk-mission-title {
  font-size: 13px;
  font-weight: 900;
  color: #1E1B18;
}
.opk-mission-sub {
  font-size: 11px;
  color: #5C4A38;
  margin-top: 2px;
}

/* Inputs */
.opk-input, .opk-textarea {
  width: 100%;
  border: 2px solid #1E1B18;
  border-radius: 11px;
  background: #FFF9ED;
  color: #1E1B18;
  font-size: 13px;
  font-weight: 600;
  padding: 9px 11px;
  font-family: inherit;
  outline: none;
}
.opk-input:focus, .opk-textarea:focus {
  background: #FFFDF7;
  box-shadow: 0 0 0 3px #FDE68A;
}
.opk-textarea {
  min-height: 76px;
  resize: vertical;
  line-height: 1.45;
}
.opk-upload-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.opk-file-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 9px;
  border: 2px dashed #1E1B18;
  background: #FAF3E3;
  font-size: 12px;
  font-weight: 800;
  color: #5C4A38;
  cursor: pointer;
}
.opk-file-label:hover { background: #FEF3C7; color: #1E1B18; }

/* Team Tab */
.opk-team-roster {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}
.opk-member-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 11px;
  border: 2px solid #1E1B18;
  background: #FEF3C7;
  font-size: 12px;
  font-weight: 800;
  color: #1E1B18;
}
.opk-member-chip.real { background: #DCFCE7; }
.opk-member-x {
  border: none;
  background: #FDE8E2;
  color: #9E2F1B;
  border-radius: 6px;
  width: 20px;
  height: 20px;
  font-size: 11px;
  font-weight: 900;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.opk-list-scroll {
  display: flex;
  flex-direction: column;
  gap: 7px;
  max-height: 215px;
  overflow-y: auto;
  padding-right: 3px;
}
.opk-person-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 12px;
  border: 2px solid #1E1B18;
  background: #FAF3E3;
}
.opk-person-info {
  min-width: 0;
  flex: 1;
}
.opk-person-name {
  font-size: 13px;
  font-weight: 900;
  color: #1E1B18;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.opk-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1.5px solid #1E1B18;
  background: #9CA3AF;
  display: inline-block;
}
.opk-dot.on { background: #2F9E68; }
.opk-person-meta {
  font-size: 11px;
  color: #5C4A38;
  margin-top: 2px;
}

/* Gallery Tab */
.opk-gallery-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 430px;
  overflow-y: auto;
  padding-right: 3px;
}
.opk-gallery-card {
  background: #FAF3E3;
  border: 2px solid #1E1B18;
  border-radius: 14px;
  box-shadow: 0 3px 0 #1E1B18;
  padding: 11px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.opk-gallery-top {
  display: flex;
  align-items: center;
  gap: 10px;
}
.opk-gallery-details {
  background: #FFFDF7;
  border: 2px solid #1E1B18;
  border-radius: 11px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.opk-wf-step {
  padding: 7px 9px;
  border-radius: 9px;
  border: 1.5px solid #1E1B18;
  background: #FFF9ED;
  font-size: 12px;
  line-height: 1.45;
}

/* Baking Climax Theater */
.opk-baking-stage {
  min-height: 540px;
  padding: 26px 24px;
  background: #FAF3E3;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  text-align: center;
  position: relative;
  overflow: hidden;
}
.opk-bake-pan-anim {
  animation: opkSlideIntoOven 1.85s cubic-bezier(0.36, 0, 0.24, 1) forwards;
}
@keyframes opkSlideIntoOven {
  0%   { transform: translateY(36px) scale(1.04); opacity: 1; }
  36%  { transform: translateY(-56px) scale(0.68); opacity: 0.92; }
  66%  { transform: translateY(-56px) scale(0.72); opacity: 1; }
  100% { transform: translateY(18px) scale(1.12); opacity: 1; }
}
.opk-steam-curl {
  animation: opkSteamRise 1.2s ease-in-out infinite;
}
@keyframes opkSteamRise {
  0% { transform: translateY(8px); opacity: 0.25; }
  50% { transform: translateY(-6px); opacity: 0.95; }
  100% { transform: translateY(-16px); opacity: 0.2; }
}
.opk-celebrate-card {
  width: min(560px, 94%);
  background: #FFFDF7;
  border: 2.5px solid #1E1B18;
  border-radius: 18px;
  box-shadow: 0 6px 0 #1E1B18;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  animation: opkBoardPop 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}
.opk-reward-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}
.opk-reward-chip {
  padding: 6px 12px;
  border-radius: 999px;
  border: 2px solid #1E1B18;
  background: #FEF3C7;
  font-size: 13px;
  font-weight: 900;
  color: #1E1B18;
}
.opk-reward-chip.star { background: #F59E0B; }
.opk-reward-chip.mat { background: #DCFCE7; color: #166534; }
`;
    document.head.appendChild(style);
  }

  // --------------------------------------------------------------------------
  // High-Craft Storybook Illustrated SVGs (Crisp Black Borders!)
  // --------------------------------------------------------------------------
  function renderBrickOvenIntroSvg() {
    return `
      <svg viewBox="0 0 540 340" width="100%" style="height:auto;max-width:540px;display:block;overflow:visible">
        <!-- Warm Sunlight Halo behind Oven -->
        <circle cx="270" cy="175" r="148" fill="#FEF3C7" stroke="#1E1B18" stroke-width="2.5" stroke-dasharray="7 6"/>

        <!-- Red-Brick Chimney -->
        <rect x="234" y="12" width="72" height="58" rx="6" fill="#C95238" stroke="#1E1B18" stroke-width="3"/>
        <line x1="234" y1="32" x2="306" y2="32" stroke="#1E1B18" stroke-width="2.5"/>
        <line x1="234" y1="50" x2="306" y2="50" stroke="#1E1B18" stroke-width="2.5"/>
        <line x1="268" y1="12" x2="268" y2="32" stroke="#1E1B18" stroke-width="2.5"/>
        <line x1="252" y1="32" x2="252" y2="50" stroke="#1E1B18" stroke-width="2.5"/>
        <line x1="286" y1="32" x2="286" y2="50" stroke="#1E1B18" stroke-width="2.5"/>
        <rect x="224" y="6" width="92" height="14" rx="5" fill="#EAD7B7" stroke="#1E1B18" stroke-width="3"/>

        <!-- Oven Brick Dome -->
        <path d="M 96 248 L 96 176 C 96 88 174 44 270 44 C 366 44 444 88 444 176 L 444 248 Z"
              fill="#D95338" stroke="#1E1B18" stroke-width="3.5" stroke-linejoin="round"/>
        <!-- Brick Texture Lines -->
        <path d="M 118 134 Q 270 112 422 134" fill="none" stroke="#9E2F1B" stroke-width="2.5" stroke-dasharray="28 10"/>
        <path d="M 102 178 Q 270 162 438 178" fill="none" stroke="#9E2F1B" stroke-width="2.5" stroke-dasharray="24 12"/>
        <path d="M 142 94 Q 270 76 398 94" fill="none" stroke="#9E2F1B" stroke-width="2.5" stroke-dasharray="22 10"/>

        <!-- Arch Keystone Trim -->
        <path d="M 156 244 L 156 178 C 156 122 206 88 270 88 C 334 88 384 122 384 178 L 384 244 Z"
              fill="#FAF3E3" stroke="#1E1B18" stroke-width="3.5"/>

        <!-- Warm Glowing Oven Cavity (Warm amber ember, NOT black!) -->
        <path d="M 176 244 L 176 182 C 176 138 218 110 270 110 C 322 110 364 138 364 182 L 364 244 Z"
              fill="#7C2D12" stroke="#1E1B18" stroke-width="3"/>
        <ellipse cx="270" cy="212" rx="84" ry="38" fill="#EA580C" opacity="0.65"/>
        <!-- Flickering Stylized Cozy Flames -->
        <path d="M 205 232 C 198 205 214 190 220 176 C 228 194 236 206 230 232 Z" fill="#F59E0B" stroke="#1E1B18" stroke-width="2"/>
        <path d="M 312 232 C 306 208 320 192 328 178 C 336 196 342 210 335 232 Z" fill="#F59E0B" stroke="#1E1B18" stroke-width="2"/>
        <path d="M 252 226 C 248 202 264 182 270 166 C 280 186 290 202 286 226 Z" fill="#FDE047" stroke="#1E1B18" stroke-width="2"/>

        <!-- Stone Hearth Ledge -->
        <rect x="74" y="238" width="392" height="28" rx="10" fill="#EAD7B7" stroke="#1E1B18" stroke-width="3.5"/>

        <!-- Sliding Iron Oven Rack + Wooden Peel Pulling OUT! -->
        <g class="opk-rack-slide">
          <!-- Iron Rack Rails -->
          <rect x="160" y="220" width="220" height="58" rx="10" fill="#9A8C7E" stroke="#1E1B18" stroke-width="3"/>
          <line x1="184" y1="220" x2="184" y2="278" stroke="#1E1B18" stroke-width="2.5"/>
          <line x1="226" y1="220" x2="226" y2="278" stroke="#1E1B18" stroke-width="2.5"/>
          <line x1="270" y1="220" x2="270" y2="278" stroke="#1E1B18" stroke-width="2.5"/>
          <line x1="314" y1="220" x2="314" y2="278" stroke="#1E1B18" stroke-width="2.5"/>
          <line x1="356" y1="220" x2="356" y2="278" stroke="#1E1B18" stroke-width="2.5"/>
          <!-- Round Wooden Pizza Peel & Pan -->
          <rect x="256" y="268" width="28" height="54" rx="10" fill="#C98A4B" stroke="#1E1B18" stroke-width="3"/>
          <ellipse cx="270" cy="240" rx="88" ry="44" fill="#D99B58" stroke="#1E1B18" stroke-width="3.2"/>
          <ellipse cx="270" cy="237" rx="74" ry="34" fill="#FFF9ED" stroke="#1E1B18" stroke-width="2.5"/>
          <!-- Sizzling Golden Crust Preview -->
          <ellipse cx="270" cy="236" rx="60" ry="26" fill="#F2B857" stroke="#1E1B18" stroke-width="2.5"/>
          <ellipse cx="270" cy="235" rx="48" ry="19" fill="#D94B38"/>
          <ellipse cx="270" cy="235" rx="42" ry="15" fill="#FDE68A"/>
          <circle cx="250" cy="233" r="6" fill="#C23B22" stroke="#1E1B18" stroke-width="1.6"/>
          <circle cx="288" cy="237" r="6" fill="#C23B22" stroke="#1E1B18" stroke-width="1.6"/>
          <circle cx="270" cy="229" r="5" fill="#2F9E68" stroke="#1E1B18" stroke-width="1.5"/>
        </g>

        <!-- Hanging Basil & Warm Badge -->
        <rect x="210" y="54" width="120" height="26" rx="13" fill="#FFF9ED" stroke="#1E1B18" stroke-width="2.5"/>
        <text x="270" y="71" text-anchor="middle" font-size="12" font-weight="900" fill="#1E1B18">🍕 砖窑热炉中</text>
      </svg>
    `;
  }

  function renderPizzaPanSvg(layers, opts = {}) {
    const hasL1 = Boolean(layers && layers.architect);
    const hasL2 = Boolean(layers && layers.prod_builder);
    const hasL3 = Boolean(layers && layers.biz_driver);
    const isBaked = Boolean(opts.baked);
    const compact = Boolean(opts.compact);
    const animLayer = opts.animateLayer || null;

    const l1Cls = animLayer === 'architect' ? 'opk-layer-pop' : '';
    const l2Cls = animLayer === 'prod_builder' ? 'opk-layer-pop' : '';
    const l3Cls = animLayer === 'biz_driver' ? 'opk-layer-pop' : '';

    return `
      <svg viewBox="0 0 360 360" class="${compact ? '' : 'opk-pan-svg'}" width="${compact ? 64 : '100%'}" height="${compact ? 64 : '100%'}">
        <!-- Wooden Peel Handle -->
        <path d="M 162 292 L 198 292 L 204 346 C 204 353 196 356 180 356 C 164 356 156 353 156 346 Z"
              fill="#C98A4B" stroke="#1E1B18" stroke-width="3.5" stroke-linejoin="round"/>
        <circle cx="180" cy="336" r="7" fill="#FAF3E3" stroke="#1E1B18" stroke-width="2.5"/>

        <!-- Round Wooden Peel Board -->
        <circle cx="180" cy="172" r="148" fill="#D99B58" stroke="#1E1B18" stroke-width="3.8"/>
        <circle cx="180" cy="172" r="136" fill="#E6AE6E" stroke="#9A6228" stroke-width="2" stroke-dasharray="18 8"/>

        <!-- Cast-Iron Rim & Parchment Baking Liner -->
        <circle cx="180" cy="172" r="126" fill="#5A4E45" stroke="#1E1B18" stroke-width="3.2"/>
        <circle cx="180" cy="172" r="116" fill="#FFF9ED" stroke="#1E1B18" stroke-width="2.5"/>

        ${(!hasL1 && !hasL2 && !hasL3 && !compact) ? `
          <!-- Empty Blueprint Guide Rings -->
          <circle cx="180" cy="172" r="98" fill="none" stroke="#C7B299" stroke-width="2.5" stroke-dasharray="8 6"/>
          <circle cx="180" cy="172" r="72" fill="none" stroke="#D95338" stroke-width="2" stroke-dasharray="6 6" opacity="0.55"/>
          <circle cx="180" cy="172" r="44" fill="none" stroke="#2F9E68" stroke-width="2" stroke-dasharray="5 5" opacity="0.6"/>
          <text x="180" y="158" text-anchor="middle" font-size="24">🍕</text>
          <text x="180" y="182" text-anchor="middle" font-size="13" font-weight="900" fill="#5C4A38">烤盘已预热！</text>
          <text x="180" y="200" text-anchor="middle" font-size="11" font-weight="700" fill="#87725B">右侧铺上研发·产品·业务三层料</text>
        ` : ''}

        ${(hasL1 || hasL2 || hasL3) ? `
          <!-- Base Crust Outline (renders full golden crust for Layer 1, or light pre-dough ring if L2/L3 placed first) -->
          <g class="${l1Cls}">
            <circle cx="180" cy="172" r="106"
              fill="${hasL1 ? (isBaked ? '#E59A38' : '#EAB763') : '#F7E7C4'}"
              stroke="#1E1B18" stroke-width="3.2"
              ${hasL1 ? '' : 'stroke-dasharray="7 5"'}/>
            <circle cx="180" cy="172" r="90"
              fill="${hasL1 ? (isBaked ? '#F4C973' : '#F8DF9F') : '#FFF7E2'}"
              stroke="#1E1B18" stroke-width="2.2"/>
            ${hasL1 ? `
              <!-- Hand-Tossed Crust Blisters & Sesame -->
              <ellipse cx="102" cy="116" rx="9" ry="5" transform="rotate(-38 102 116)" fill="#C67624" opacity="0.72"/>
              <ellipse cx="256" cy="114" rx="10" ry="5" transform="rotate(35 256 114)" fill="#C67624" opacity="0.72"/>
              <ellipse cx="268" cy="212" rx="8" ry="4.5" transform="rotate(-48 268 212)" fill="#C67624" opacity="0.72"/>
              <ellipse cx="110" cy="236" rx="9" ry="5" transform="rotate(42 110 236)" fill="#C67624" opacity="0.72"/>
              <ellipse cx="182" cy="74" rx="10" ry="4.5" fill="#C67624" opacity="0.68"/>
              <ellipse cx="176" cy="270" rx="11" ry="4.5" fill="#C67624" opacity="0.68"/>
              <!-- Crisp Slice Lines -->
              <line x1="180" y1="82" x2="180" y2="262" stroke="#D19A45" stroke-width="1.5" stroke-dasharray="4 5" opacity="0.65"/>
              <line x1="90" y1="172" x2="270" y2="172" stroke="#D19A45" stroke-width="1.5" stroke-dasharray="4 5" opacity="0.65"/>
            ` : ''}
          </g>
        ` : ''}

        ${hasL2 ? `
          <!-- LAYER 2: Glossy Red Marinara Swirl + Stretchy Golden Mozzarella + Fresh Green Basil -->
          <g class="${l2Cls}">
            <circle cx="180" cy="172" r="88" fill="#D94B38" stroke="#1E1B18" stroke-width="2.4"/>
            <!-- Sauce Swirl -->
            <path d="M 180 100 A 72 72 0 1 1 112 188 A 54 54 0 1 1 226 160 A 34 34 0 1 1 162 184"
                  fill="none" stroke="#B23221" stroke-width="5" stroke-linecap="round" opacity="0.55"/>
            <!-- Melted Golden Mozzarella Pools -->
            <path d="M 180 94 C 218 94 252 116 256 156 C 260 198 238 242 192 248 C 148 254 108 228 104 184 C 100 134 136 94 180 94 Z"
                  fill="${isBaked ? '#FBBF24' : '#FDE68A'}" stroke="#1E1B18" stroke-width="2.2"/>
            <ellipse cx="144" cy="138" rx="22" ry="15" fill="#FFF6C4" opacity="0.88"/>
            <ellipse cx="216" cy="144" rx="20" ry="14" fill="#FFF6C4" opacity="0.85"/>
            <ellipse cx="198" cy="212" rx="24" ry="15" fill="#FFF6C4" opacity="0.82"/>
            <ellipse cx="136" cy="204" rx="18" ry="12" fill="#FCD34D" opacity="0.9"/>
            <!-- Fresh Green Basil Leaves -->
            <path d="M 164 148 C 158 130 176 122 184 138 C 176 146 170 150 164 148 Z" fill="#2F9E68" stroke="#1E1B18" stroke-width="2"/>
            <path d="M 218 184 C 234 176 244 192 228 200 C 222 195 219 190 218 184 Z" fill="#2F9E68" stroke="#1E1B18" stroke-width="2"/>
            <path d="M 134 198 C 118 190 122 172 138 178 C 140 185 138 192 134 198 Z" fill="#2F9E68" stroke="#1E1B18" stroke-width="2"/>
            <path d="M 186 220 C 194 236 176 244 170 228 C 174 222 180 220 186 220 Z" fill="#2F9E68" stroke="#1E1B18" stroke-width="2"/>
          </g>
        ` : ''}

        ${hasL3 ? `
          <!-- LAYER 3: Sizzling Pepperoni + Golden Truffle Shaves + Nanyang Satay Glaze & Sparkles -->
          <g class="${l3Cls}">
            <!-- Pepperoni Slices -->
            <g stroke="#1E1B18" stroke-width="2.2">
              <circle cx="146" cy="134" r="15" fill="#C23B22"/>
              <circle cx="216" cy="132" r="15" fill="#C23B22"/>
              <circle cx="234" cy="184" r="14" fill="#C23B22"/>
              <circle cx="192" cy="224" r="15" fill="#C23B22"/>
              <circle cx="132" cy="196" r="14" fill="#C23B22"/>
              <circle cx="180" cy="172" r="16" fill="#C23B22"/>
            </g>
            <!-- Pepperoni Marbling Highlights -->
            <g fill="#FDE8E2" opacity="0.72">
              <circle cx="142" cy="130" r="2.4"/><circle cx="151" cy="137" r="2"/>
              <circle cx="212" cy="128" r="2.4"/><circle cx="220" cy="135" r="2"/>
              <circle cx="176" cy="168" r="2.6"/><circle cx="185" cy="175" r="2"/>
              <circle cx="188" cy="220" r="2.3"/><circle cx="128" cy="193" r="2.2"/>
            </g>
            <!-- Golden Truffle Shaves -->
            <path d="M 164 114 Q 178 106 190 116 Q 178 124 164 114 Z" fill="#6B3A1E" stroke="#1E1B18" stroke-width="1.8"/>
            <path d="M 206 164 Q 222 158 228 170 Q 214 176 206 164 Z" fill="#6B3A1E" stroke="#1E1B18" stroke-width="1.8"/>
            <path d="M 148 218 Q 162 212 172 222 Q 158 230 148 218 Z" fill="#6B3A1E" stroke="#1E1B18" stroke-width="1.8"/>
            <!-- Nanyang Satay Golden Glaze Swirl -->
            <path d="M 118 158 Q 148 142 180 156 T 242 156" fill="none" stroke="#B45309" stroke-width="3.5" stroke-linecap="round" opacity="0.88"/>
            <path d="M 122 194 Q 154 180 186 194 T 238 192" fill="none" stroke="#D97706" stroke-width="3.2" stroke-linecap="round" opacity="0.85"/>
            <!-- Golden Sparkles -->
            <g class="opk-sparkle-float" fill="#FEF08A" stroke="#1E1B18" stroke-width="1.6">
              <path d="M 248 104 L 252 114 L 262 118 L 252 122 L 248 132 L 244 122 L 234 118 L 244 114 Z"/>
              <path d="M 110 120 L 113 127 L 120 130 L 113 133 L 110 140 L 107 133 L 100 130 L 107 127 Z"/>
              <path d="M 252 220 L 255 227 L 262 230 L 255 233 L 252 240 L 249 233 L 242 230 L 249 227 Z"/>
            </g>
          </g>
        ` : ''}

        ${animLayer === 'architect' ? `
          <!-- Playful Flour Puff Animation -->
          <g class="opk-flour-puff" fill="#FFFDF7" stroke="#1E1B18" stroke-width="2" opacity="0.9">
            <circle cx="100" cy="112" r="14"/>
            <circle cx="262" cy="126" r="16"/>
            <circle cx="112" cy="240" r="13"/>
            <circle cx="248" cy="236" r="15"/>
            <circle cx="180" cy="78" r="12"/>
          </g>
        ` : ''}

        ${isBaked ? `
          <!-- Golden Masterpiece Halo & Steam -->
          <circle cx="180" cy="172" r="113" fill="none" stroke="#F59E0B" stroke-width="5" stroke-dasharray="10 6"/>
          <g class="opk-steam-curl" fill="none" stroke="#FFFDF7" stroke-width="4" stroke-linecap="round">
            <path d="M 140 86 Q 130 68 144 52"/>
            <path d="M 180 78 Q 170 58 184 42"/>
            <path d="M 220 86 Q 210 68 224 52"/>
          </g>
        ` : ''}
      </svg>
    `;
  }

  // --------------------------------------------------------------------------
  // Actions: Contribute, Team Invite, Bake, Copy Workflow
  // --------------------------------------------------------------------------
  function handleContributeLayer() {
    const roleId = normalizeRoleId(selectedRoleId);
    const spec = ROLE_SPECS[roleId] || ROLE_SPECS.prod_builder;
    const mission = getActiveMission();
    const tpl = mission.templates[roleId];
    const me = getPlayerProfile();

    const title = (draftTitle || '').trim() || tpl.title;
    const summary = (draftSummary || '').trim() || tpl.summary;
    const roleMatched = isRoleMatchedContent(roleId, title, summary);

    const layerObj = {
      roleId,
      authorId: me.peerId,
      authorName: me.name,
      authorSpecies: me.species,
      title: title.slice(0, 80),
      summary: summary.slice(0, 320),
      fileName: draftFileName || '',
      roleMatched,
      addedAt: Date.now(),
    };

    kitchenState.missionId = selectedMissionId;
    kitchenState.layers[roleId] = layerObj;
    kitchenState.updatedAt = Date.now();
    lastAnimatedLayer = roleId;
    draftTitle = '';
    draftSummary = '';
    draftFileName = '';
    saveLocalState();

    playKitchenSfx('layer_add');

    const ds = getDS();
    if (ds) {
      if (typeof ds.setLiveLog === 'function') {
        ds.setLiveLog(`🍕 砖窑加料成功：【${spec.badge}】已铺上「${spec.layerName}」《${layerObj.title}》${roleMatched ? '（✨ 1.5× 角色契合加成！）' : ''}！`);
      }
      if (typeof ds.emit === 'function') {
        try {
          ds.emit('pizza:layerAdded', { missionId: selectedMissionId, roleId, layer: layerObj });
        } catch (_) {}
      }
    }

    // Async backend sync (zero blocking!)
    postJsonSafe('/api/oasis/pizza_kitchen/contribute', {
      missionId: selectedMissionId,
      missionTitle: mission.title,
      roleId,
      layer: layerObj,
      peerId: me.peerId,
      authorName: me.name,
      teamMembers: kitchenState.teamMembers,
    }).then(res => {
      if (res.ok && res.data && (res.data.kitchen || res.data.layers)) {
        applyServerState(res.data.kitchen || res.data);
      }
    });

    // Auto-select next missing role so demoing all 3 layers is effortless!
    const nextMissing = ROLE_ORDER.find(rk => !kitchenState.layers[rk]);
    if (nextMissing) selectedRoleId = nextMissing;

    renderModal();
    setTimeout(() => { lastAnimatedLayer = null; }, 800);
  }

  function handleFillTemplate() {
    const mission = getActiveMission();
    const roleId = normalizeRoleId(selectedRoleId);
    const tpl = mission.templates[roleId] || mission.templates.prod_builder;
    draftTitle = tpl.title;
    draftSummary = tpl.summary;
    renderModal();
  }

  function handleToggleInviteMember(candidateId) {
    const existingIdx = kitchenState.teamMembers.findIndex(m => m && m.id === candidateId);
    const ds = getDS();

    if (existingIdx >= 0) {
      const removed = kitchenState.teamMembers.splice(existingIdx, 1)[0];
      if (removed && removed.cwId && ds && typeof ds.removePizzaSquadMember === 'function') {
        try { ds.removePizzaSquadMember(removed.cwId, { silent: true }); } catch (_) {}
      }
      saveLocalState();
      renderModal();
      return;
    }

    if (kitchenState.teamMembers.length >= 4) {
      if (ds && typeof ds.setLiveLog === 'function') {
        ds.setLiveLog('🍕 Pizza 小队最多 5 人（含你自己 + 4 位队友），请先移出一位再邀请新伙伴！');
      }
      return;
    }

    const { realCandidates, teammates } = getAvailableInviteCandidates();
    const found = realCandidates.find(c => c.id === candidateId) || teammates.find(c => c.id === candidateId);
    if (!found) return;

    kitchenState.teamMembers.push({
      id: found.id,
      peerId: found.peerId || '',
      cwId: found.cwId || '',
      name: found.name,
      roleId: found.roleId,
      species: found.species || 'otter',
      isRealFriend: Boolean(found.isRealFriend),
      online: Boolean(found.online),
      deptName: found.deptName || '',
    });
    saveLocalState();
    playKitchenSfx('invite');

    // Sync with DioramaState squad if coworker, or ping LiveCoop if real friend!
    if (found.cwId && ds && typeof ds.recruitPizzaSquadMember === 'function') {
      try { ds.recruitPizzaSquadMember(found.cwId, { silent: true }); } catch (_) {}
    }
    const lc = getLiveCoop();
    if (found.isRealFriend && found.peerId && lc && typeof lc.sendPeerAction === 'function') {
      try { lc.sendPeerAction(found.peerId, 'wave'); } catch (_) {}
    }
    if (ds && typeof ds.setLiveLog === 'function') {
      ds.setLiveLog(`🍕 已邀请【${found.name} (${ROLE_SPECS[found.roleId]?.shortZh || '队友'})】加入砖窑 Pizza 小队！`);
    }

    postJsonSafe('/api/oasis/pizza_kitchen/team', {
      action: 'invite',
      member: found,
      teamMembers: kitchenState.teamMembers,
    });

    renderModal();
  }

  function handleBakePizza() {
    const syn = computeSynergyStats();
    if (syn.count === 0 || stage === 'baking') return;

    const mission = getActiveMission();
    const me = getPlayerProfile();

    stage = 'baking';
    playKitchenSfx('sizzle_bake');
    renderModal();

    clearBakeTimers();
    const t1 = setTimeout(() => {
      // Award explosive Starlight + Materials via DioramaState
      const ds = getDS();
      if (ds) {
        if (typeof ds.addPoints === 'function' && syn.starlightReward > 0) {
          try { ds.addPoints(syn.starlightReward, 'pizza_kitchen_bake'); } catch (_) {}
        }
        if (typeof ds.updateMats === 'function') {
          try { ds.updateMats(syn.matReward); } catch (_) {}
        }
        if (typeof ds.lightPizzaDim === 'function') {
          try {
            ds.lightPizzaDim('build', 'pizza_kitchen_bake');
            ds.lightPizzaDim('own', 'pizza_kitchen_bake');
          } catch (_) {}
        }
        if (typeof ds.setLiveLog === 'function') {
          ds.setLiveLog(`🔥 砖窑金牌披萨出炉！《${mission.title}》达成 ${syn.multiplier}× 协同爆发，收获 +${syn.starlightReward}✨ 星光与满满世界树材料！`);
        }
        if (typeof ds.emit === 'function') {
          const px = (ds.raw && ds.raw.playerPos && ds.raw.playerPos.x) || 0.5;
          const py = (ds.raw && ds.raw.playerPos && ds.raw.playerPos.y) || 0.5;
          try {
            ds.emit('vfx:burst', {
              x: px,
              y: Math.max(0.16, py - 0.06),
              kind: 'fireworks',
              color: '#F59E0B',
              text: `🍕 金牌披萨出炉 +${syn.starlightReward}✨ (${syn.multiplier}×)!`,
            });
          } catch (_) {}
        }
        if (typeof ds.saveNow === 'function') {
          try { ds.saveNow(); } catch (_) {}
        }
      }

      // Build Team Label & Gallery Record
      const memberNames = [me.name, ...kitchenState.teamMembers.map(m => m.name)].filter(Boolean);
      const uniqueNames = Array.from(new Set(memberNames)).slice(0, 4);
      const bakedRecord = {
        id: `pizza_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        missionId: mission.id,
        missionTitle: mission.title,
        bakedAt: Date.now(),
        synergyMultiplier: syn.multiplier,
        starlightEarned: syn.starlightReward,
        matReward: { ...syn.matReward },
        teamLabel: uniqueNames.join(' × '),
        layers: {
          architect: kitchenState.layers.architect ? { ...kitchenState.layers.architect } : null,
          prod_builder: kitchenState.layers.prod_builder ? { ...kitchenState.layers.prod_builder } : null,
          biz_driver: kitchenState.layers.biz_driver ? { ...kitchenState.layers.biz_driver } : null,
        },
      };

      kitchenState.gallery.unshift(bakedRecord);
      kitchenState.gallery = kitchenState.gallery.slice(0, 24);
      kitchenState.bakedCount += 1;
      lastBakeResult = bakedRecord;
      expandedGalleryId = bakedRecord.id;
      saveLocalState();

      // Sync to backend
      postJsonSafe('/api/oasis/pizza_kitchen/bake', {
        pizza: bakedRecord,
        peerId: me.peerId,
        authorName: me.name,
        missionId: mission.id,
        synergyMultiplier: syn.multiplier,
        starlightEarned: syn.starlightReward,
        matReward: syn.matReward,
      }).then(res => {
        if (res.ok && res.data && (res.data.kitchen || res.data.gallery)) {
          applyServerState(res.data.kitchen || res.data);
        }
      });

      stage = 'baked_celebration';
      renderModal();
    }, 1880);

    bakeTimerIds.push(t1);
  }

  function handleResetPan() {
    kitchenState.layers = { architect: null, prod_builder: null, biz_driver: null };
    kitchenState.updatedAt = Date.now();
    lastBakeResult = null;
    stage = 'workspace';
    activeTab = 'contribute';
    selectedRoleId = getPlayerProfile().roleId;
    saveLocalState();
    renderModal();
  }

  function copyWorkflowSummary(recordId) {
    const rec = kitchenState.gallery.find(g => g.id === recordId);
    if (!rec) return;
    const lines = [
      `🍕 【${rec.missionTitle}】完整业务工作流披萨 (${rec.synergyMultiplier}× 协同出炉)`,
      `👥 共创小队：${rec.teamLabel}`,
      '',
    ];
    ROLE_ORDER.forEach(rk => {
      const layer = rec.layers && rec.layers[rk];
      const spec = ROLE_SPECS[rk];
      if (layer) {
        lines.push(`${spec.layerEmoji} [${spec.badge}] ${layer.title}（by ${layer.authorName}）`);
        lines.push(`   ${layer.summary}`);
      }
    });
    const text = lines.join('\n');
    try {
      if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).catch(() => {});
      }
    } catch (_) {}
    const ds = getDS();
    if (ds && typeof ds.setLiveLog === 'function') {
      ds.setLiveLog(`📋 已复制《${rec.missionTitle}》三角色完整工作流总结，可以直接粘到群里复用！`);
    }
  }

  // --------------------------------------------------------------------------
  // Rendering
  // --------------------------------------------------------------------------
  function renderContributeTabHtml() {
    const me = getPlayerProfile();
    const spec = ROLE_SPECS[selectedRoleId] || ROLE_SPECS.prod_builder;
    const mission = getActiveMission();
    const previewMatched = isRoleMatchedContent(selectedRoleId, draftTitle || mission.templates[selectedRoleId].title, draftSummary || mission.templates[selectedRoleId].summary);

    const rolePillsHtml = ROLE_ORDER.map(rk => {
      const rs = ROLE_SPECS[rk];
      const isMe = me.roleId === rk;
      const isActive = selectedRoleId === rk;
      const isFilled = Boolean(kitchenState.layers[rk]);
      return `
        <button type="button" class="opk-role-pill ${isActive ? 'active' : ''}" data-opk-role="${rk}">
          <div class="rk-top">${rs.layerEmoji} ${rs.shortEn} · ${rs.shortZh}${isMe ? ' (我)' : ''}</div>
          <div class="rk-sub">${isFilled ? '✅ 已铺盘（可更新）' : `Layer ${rs.layerNum} · ${rs.layerName}`}</div>
        </button>
      `;
    }).join('');

    const missionsHtml = GBU_MISSIONS.map(m => {
      const isAct = m.id === selectedMissionId;
      return `
        <div class="opk-mission-item ${isAct ? 'active' : ''}" data-opk-mission="${m.id}">
          <div style="min-width:0;flex:1">
            <div class="opk-mission-title">${esc(m.indexLabel)} ${esc(m.title)}</div>
            <div class="opk-mission-sub">${esc(m.subtitle)}</div>
          </div>
          <span class="opk-pill ${isAct ? 'emerald' : 'cream'}">${esc(m.tag)}</span>
        </div>
      `;
    }).join('');

    return `
      <div class="opk-section-label">
        <span>选择上料角色（已自动识别你的当前角色，也可切换体验 3 层）</span>
      </div>
      <div class="opk-role-row">${rolePillsHtml}</div>

      <div class="opk-bonus-tip">${esc(spec.bonusTip)}</div>

      <div class="opk-section-label">
        <span>🌟 绿洲精选真实业务链路任务（3 选 1 或自由上传）</span>
      </div>
      <div class="opk-mission-list">${missionsHtml}</div>

      <div class="opk-section-label" style="margin-top:2px">
        <span>📝 填入你的【${esc(spec.layerName)}】作品</span>
        <button type="button" class="opk-btn sm" data-opk-act="fill-template">✨ 一键填入示范料</button>
      </div>
      <input type="text" class="opk-input" id="opk-title-input" maxlength="80"
        placeholder="${esc(spec.placeholderTitle)}" value="${esc(draftTitle)}" />
      <textarea class="opk-textarea" id="opk-summary-input" maxlength="320"
        placeholder="${esc(spec.placeholderBody)}">${esc(draftSummary)}</textarea>

      <div class="opk-upload-bar">
        <label class="opk-file-label">
          📎 附加文档/代码片段${draftFileName ? `：${esc(draftFileName)}` : '（可选）'}
          <input type="file" id="opk-file-input" style="display:none" accept=".txt,.md,.json,.js,.py,.yaml,.yml,.csv,.html" />
        </label>
        <span class="opk-pill ${previewMatched ? 'emerald' : 'cream'}">
          ${previewMatched ? '✨ 角色高度契合 · 1.5× 加成' : '💡 补全几句步骤即可触发 1.5× 加成'}
        </span>
      </div>

      <button type="button" class="opk-btn primary" style="width:100%;padding:11px 16px;font-size:15px" data-opk-act="contribute">
        ${spec.layerEmoji} 铺上「${esc(spec.layerName)}」到披萨盘！
      </button>
    `;
  }

  function renderTeamTabHtml() {
    const me = getPlayerProfile();
    const { realCandidates, teammates } = getAvailableInviteCandidates();
    const joinedSet = new Set(kitchenState.teamMembers.map(m => m.id));

    const coveredRoles = new Set([me.roleId, ...kitchenState.teamMembers.map(m => m.roleId)]);
    const missingRoles = ROLE_ORDER.filter(rk => !coveredRoles.has(rk));

    const rosterChipsHtml = [
      `<span class="opk-member-chip real">${speciesEmoji(me.species)} ${esc(me.name)}（我 · ${esc(ROLE_SPECS[me.roleId]?.shortZh || '产品')}）</span>`,
      ...kitchenState.teamMembers.map(m => `
        <span class="opk-member-chip ${m.isRealFriend ? 'real' : ''}">
          ${speciesEmoji(m.species)} ${esc(m.name)} · ${esc(ROLE_SPECS[m.roleId]?.shortZh || '队友')}
          <button type="button" class="opk-member-x" title="移出小队" data-opk-invite="${esc(m.id)}">✕</button>
        </span>
      `),
    ].join('');

    const realHtml = realCandidates.length
      ? realCandidates.map(c => {
        const joined = joinedSet.has(c.id);
        return `
          <div class="opk-person-row">
            <div class="opk-person-info">
              <div class="opk-person-name">
                <span class="opk-dot ${c.online ? 'on' : ''}"></span>
                <span>${speciesEmoji(c.species)} ${esc(c.name)}</span>
                <span class="opk-pill ${c.isAcceptedFriend ? 'emerald' : 'cream'}">${c.isAcceptedFriend ? '💛 真人好友' : '🟢 同场在线'}</span>
                <span class="opk-pill">${esc(ROLE_SPECS[c.roleId]?.shortEn || 'ProdBuilder')}</span>
              </div>
              <div class="opk-person-meta">${esc(c.deptName)} · ${esc(c.location)}</div>
            </div>
            <button type="button" class="opk-btn sm ${joined ? 'emerald' : 'primary'}" data-opk-invite="${esc(c.id)}">
              ${joined ? '✅ 已在小队' : '🍕 邀请入窑'}
            </button>
          </div>
        `;
      }).join('')
      : `<div class="opk-bonus-tip" style="background:#FFF9ED;color:#5C4A38">🌱 当前暂无其他真人好友同时在线——在大厅互加真人好友后，TA 会自动出现在这里，一键拉进 3–5 人 Pizza 小队一起烤披萨！你也可以先邀下面的部门伙伴一起凑齐三角色 👇</div>`;

    const mateHtml = teammates.slice(0, 8).map(c => {
      const joined = joinedSet.has(c.id);
      return `
        <div class="opk-person-row">
          <div class="opk-person-info">
            <div class="opk-person-name">
              <span>${speciesEmoji(c.species)} ${esc(c.name)}</span>
              <span class="opk-pill">${esc(ROLE_SPECS[c.roleId]?.badge || 'ProdBuilder')}</span>
            </div>
            <div class="opk-person-meta">${esc(c.deptName)} · ${esc(c.bio)}</div>
          </div>
          <button type="button" class="opk-btn sm ${joined ? 'emerald' : ''}" data-opk-invite="${esc(c.id)}">
            ${joined ? '✅ 已在小队' : '➕ 邀约搭档'}
          </button>
        </div>
      `;
    }).join('');

    return `
      <div class="opk-section-label">
        <span>🍕 当前砖窑 Pizza 小队（${1 + kitchenState.teamMembers.length}/5 人）</span>
        <span class="opk-pill ${missingRoles.length === 0 ? 'emerald' : 'terra'}">
          ${missingRoles.length === 0 ? '🏆 研发×产品×业务铁三角达成！' : `还缺：${missingRoles.map(r => ROLE_SPECS[r].shortZh).join(' / ')}`}
        </span>
      </div>
      <div class="opk-team-roster">${rosterChipsHtml}</div>

      <div class="opk-section-label" style="margin-top:4px">
        <span>💛 真人好友 & 绿洲在线同事（真实跨端组队）</span>
        <span style="font-size:11px;color:#87725B">${realCandidates.length} 位可邀</span>
      </div>
      <div class="opk-list-scroll">${realHtml}</div>

      <div class="opk-section-label" style="margin-top:4px">
        <span>🏢 部门协同伙伴（随时补位齐开烤）</span>
      </div>
      <div class="opk-list-scroll">${mateHtml}</div>
    `;
  }

  function renderGalleryTabHtml() {
    if (!kitchenState.gallery.length) {
      return `<div class="opk-bonus-tip">🍕 烤窑展台还是空的，快去烤出第一张团队金牌工作流披萨吧！</div>`;
    }
    return `
      <div class="opk-section-label">
        <span>🏆 已出炉金牌工作流披萨（共 ${kitchenState.gallery.length} 张 · 点击一键展开复用）</span>
      </div>
      <div class="opk-gallery-list">
        ${kitchenState.gallery.map(rec => {
          const isOpen = expandedGalleryId === rec.id;
          const layerCount = ROLE_ORDER.filter(rk => rec.layers && rec.layers[rk]).length;
          return `
            <div class="opk-gallery-card">
              <div class="opk-gallery-top">
                <div style="flex-shrink:0">${renderPizzaPanSvg(rec.layers, { baked: true, compact: true })}</div>
                <div style="min-width:0;flex:1">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <span style="font-size:14px;font-weight:900;color:#1E1B18">${esc(rec.missionTitle)}</span>
                    <span class="opk-pill terra">${esc(rec.synergyMultiplier)}× 爆发</span>
                    <span class="opk-pill emerald">+${esc(rec.starlightEarned)}✨</span>
                  </div>
                  <div style="font-size:11px;color:#5C4A38;margin-top:3px">
                    👥 ${esc(rec.teamLabel)} · ${layerCount}/3 层工作流 · ${esc(formatRelTime(rec.bakedAt))}
                  </div>
                </div>
                <button type="button" class="opk-btn sm ${isOpen ? 'primary' : ''}" data-opk-expand="${esc(rec.id)}">
                  ${isOpen ? '收起 ▲' : '🔍 看工作流'}
                </button>
              </div>
              ${isOpen ? `
                <div class="opk-gallery-details">
                  ${ROLE_ORDER.map(rk => {
                    const layer = rec.layers && rec.layers[rk];
                    const spec = ROLE_SPECS[rk];
                    if (!layer) return '';
                    return `
                      <div class="opk-wf-step">
                        <div style="font-weight:900;color:#1E1B18;margin-bottom:2px">
                          ${spec.layerEmoji} ${esc(spec.badge)} · ${esc(layer.title)}
                          <span style="font-weight:700;color:#87725B">（by ${esc(layer.authorName)}）</span>
                        </div>
                        <div style="color:#5C4A38">${esc(layer.summary)}</div>
                      </div>
                    `;
                  }).join('')}
                  <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:2px">
                    <button type="button" class="opk-btn sm emerald" data-opk-copy="${esc(rec.id)}">📋 一键复制整条工作流</button>
                  </div>
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderWorkspaceHtml() {
    const syn = computeSynergyStats();
    const mission = getActiveMission();
    const pct = Math.round((syn.count / 3) * 100);

    const slotCardsHtml = ROLE_ORDER.map(rk => {
      const spec = ROLE_SPECS[rk];
      const layer = kitchenState.layers[rk];
      const isSelected = activeTab === 'contribute' && selectedRoleId === rk;
      return `
        <button type="button" class="opk-slot-card ${layer ? 'filled' : ''} ${isSelected ? 'selected' : ''}" data-opk-slot="${rk}">
          <div class="opk-slot-head">
            <span>${spec.layerEmoji} ${spec.shortZh}</span>
            <span>${layer ? '✅' : '➕'}</span>
          </div>
          <div class="opk-slot-name">${esc(spec.layerName)}</div>
          <div class="opk-slot-sub" title="${layer ? esc(layer.title) : '点击立即上料'}">
            ${layer ? esc(`${layer.authorName}: ${layer.title}`) : '等待上料...'}
          </div>
        </button>
      `;
    }).join('');

    let rightTabHtml = '';
    if (activeTab === 'contribute') rightTabHtml = renderContributeTabHtml();
    else if (activeTab === 'team') rightTabHtml = renderTeamTabHtml();
    else rightTabHtml = renderGalleryTabHtml();

    return `
      <div class="opk-body">
        <div class="opk-col">
          <div class="opk-pan-card">
            <div class="opk-pan-toprow">
              <span class="opk-pan-mission">🪵 披萨盘特写 · ${esc(mission.title)}</span>
              <span class="opk-pill ${syn.isFullWorkflow ? 'emerald' : ''}">${syn.count}/3 层</span>
            </div>
            <div class="opk-pan-stage">
              ${renderPizzaPanSvg(kitchenState.layers, { baked: false, animateLayer: lastAnimatedLayer })}
            </div>
            <div class="opk-trio-grid">${slotCardsHtml}</div>
          </div>

          <div class="opk-synergy-card">
            <div class="opk-synergy-head">
              <span class="opk-synergy-title">🔥 三角色协同度 · ${esc(syn.stageLabel)}</span>
              <span class="opk-mult-badge ${syn.isFullWorkflow ? 'max' : ''}">${syn.multiplier}× 产出</span>
            </div>
            <div class="opk-meter-track">
              <div class="opk-meter-fill" style="width:${pct}%"></div>
            </div>
            <div class="opk-synergy-hint">${esc(syn.subHint)}</div>
            <div class="opk-bake-row">
              <button type="button" class="opk-btn fire opk-bake-main ${syn.isFullWorkflow ? 'ready-3' : ''}"
                data-opk-act="bake" ${syn.count === 0 ? 'disabled' : ''}>
                🔥 推入砖窑烘烤出炉！${syn.count > 0 ? `（预计 +${syn.starlightReward}✨）` : ''}
              </button>
              ${syn.count > 0 ? `<button type="button" class="opk-btn sm" data-opk-act="reset-pan" title="清空重做">🧹 重揉</button>` : ''}
            </div>
          </div>
        </div>

        <div class="opk-col">
          <div class="opk-tabs">
            <button type="button" class="opk-tab ${activeTab === 'contribute' ? 'active' : ''}" data-opk-tab="contribute">
              🧀 往盘里加料
            </button>
            <button type="button" class="opk-tab ${activeTab === 'team' ? 'active' : ''}" data-opk-tab="team">
              🤝 邀请好友组队 (${1 + kitchenState.teamMembers.length})
            </button>
            <button type="button" class="opk-tab ${activeTab === 'gallery' ? 'active' : ''}" data-opk-tab="gallery">
              🏆 金牌披萨展台 (${kitchenState.gallery.length})
            </button>
          </div>
          <div class="opk-panel">${rightTabHtml}</div>
        </div>
      </div>
    `;
  }

  function renderBakingTheaterHtml() {
    const rec = lastBakeResult;
    if (stage === 'baking') {
      return `
        <div class="opk-baking-stage">
          <div style="width:100%;max-width:440px;position:relative">
            ${renderBrickOvenIntroSvg().replace('opk-rack-slide', 'opk-bake-pan-anim')}
          </div>
          <div class="opk-intro-caption">🔥 正在红砖烤窑中滋滋烘烤 · 香气四溢即将出炉……</div>
          <div style="font-size:13px;font-weight:700;color:#5C4A38">金脆胚子 × 拉丝芝士 × 南洋秘料正在高温融合！</div>
        </div>
      `;
    }

    const mr = (rec && rec.matReward) || { wood: 10, leaf: 10, dew: 8, amber: 3 };
    return `
      <div class="opk-baking-stage">
        <div style="width:240px;height:240px">
          ${renderPizzaPanSvg(rec ? rec.layers : kitchenState.layers, { baked: true })}
        </div>
        <div class="opk-celebrate-card">
          <span class="opk-pill terra" style="font-size:13px">🏆 金牌工作流披萨新鲜出炉 · ${esc(rec ? rec.synergyMultiplier : 2.5)}× 爆发！</span>
          <h3 style="margin:2px 0 0;font-size:20px;font-weight:900;color:#1E1B18">《${esc(rec ? rec.missionTitle : getActiveMission().title)}》</h3>
          <div style="font-size:13px;font-weight:700;color:#5C4A38">👥 共创小队：${esc(rec ? rec.teamLabel : getPlayerProfile().name)}</div>
          <div class="opk-reward-row">
            <span class="opk-reward-chip star">✨ +${esc(rec ? rec.starlightEarned : 120)} 星光</span>
            ${mr.wood ? `<span class="opk-reward-chip mat">🪵 木头 +${mr.wood}</span>` : ''}
            ${mr.leaf ? `<span class="opk-reward-chip mat">🍃 叶子 +${mr.leaf}</span>` : ''}
            ${mr.dew ? `<span class="opk-reward-chip mat">💧 露水 +${mr.dew}</span>` : ''}
            ${mr.amber ? `<span class="opk-reward-chip mat">💎 紫水晶 +${mr.amber}</span>` : ''}
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px">
            <button type="button" class="opk-btn primary" data-opk-act="goto-gallery">🏆 去展台欣赏并复制工作流</button>
            <button type="button" class="opk-btn emerald" data-opk-act="reset-pan">🍕 换新烤盘再做一张</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderModal() {
    if (!modalOpen || typeof document === 'undefined') return;
    ensureStyles();

    let overlay = document.getElementById(OVERLAY_ID);
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = OVERLAY_ID;
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'Pizza Team 砖窑共创厨房');
      document.body.appendChild(overlay);
      bindOverlayEvents(overlay);
    }

    let bodyHtml = '';
    if (stage === 'intro') {
      bodyHtml = `
        <div class="opk-intro-stage" data-opk-act="skip-intro">
          <div class="opk-intro-camera">
            ${renderBrickOvenIntroSvg()}
          </div>
          <div class="opk-intro-caption">🔥 砖窑铁架拉开中 · 正在聚焦木质披萨盘特写……</div>
          <div class="opk-intro-skip">点击画面任意处立即进入共创厨房 ▸</div>
        </div>
      `;
    } else if (stage === 'baking' || stage === 'baked_celebration') {
      bodyHtml = renderBakingTheaterHtml();
    } else {
      bodyHtml = renderWorkspaceHtml();
    }

    overlay.innerHTML = `
      <div class="opk-board">
        <div class="opk-header">
          <div class="opk-title-wrap">
            <h2 class="opk-title">🍕 Pizza Team 砖窑共创厨房</h2>
            <span class="opk-pill">研发胚子 × 产品芝士 × 业务秘料</span>
            <span class="opk-pill emerald">已出炉 ${kitchenState.gallery.length} 张金牌披萨</span>
          </div>
          <div class="opk-header-actions">
            ${stage === 'workspace' ? `<button type="button" class="opk-btn sm" data-opk-act="replay-intro">🔥 重看开窑</button>` : ''}
            <button type="button" class="opk-btn close-btn" data-opk-act="close" title="关闭厨房">✕</button>
          </div>
        </div>
        ${bodyHtml}
      </div>
    `;
  }

  function bindOverlayEvents(overlay) {
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) {
        closeOvenModal();
        return;
      }
      const el = ev.target && ev.target.closest ? ev.target.closest('[data-opk-act],[data-opk-tab],[data-opk-role],[data-opk-mission],[data-opk-slot],[data-opk-invite],[data-opk-expand],[data-opk-copy]') : null;
      if (!el) return;

      const act = el.getAttribute('data-opk-act');
      if (act === 'close') { closeOvenModal(); return; }
      if (act === 'skip-intro') { finishIntroToWorkspace(); return; }
      if (act === 'replay-intro') { startIntroStage(); return; }
      if (act === 'fill-template') { handleFillTemplate(); return; }
      if (act === 'contribute') { handleContributeLayer(); return; }
      if (act === 'bake') { handleBakePizza(); return; }
      if (act === 'reset-pan') { handleResetPan(); return; }
      if (act === 'goto-gallery') {
        stage = 'workspace';
        activeTab = 'gallery';
        renderModal();
        return;
      }

      const tab = el.getAttribute('data-opk-tab');
      if (tab) {
        activeTab = tab;
        renderModal();
        return;
      }

      const role = el.getAttribute('data-opk-role');
      if (role && ROLE_SPECS[role]) {
        selectedRoleId = role;
        renderModal();
        return;
      }

      const slot = el.getAttribute('data-opk-slot');
      if (slot && ROLE_SPECS[slot]) {
        selectedRoleId = slot;
        activeTab = 'contribute';
        renderModal();
        return;
      }

      const mission = el.getAttribute('data-opk-mission');
      if (mission) {
        selectedMissionId = mission;
        kitchenState.missionId = mission;
        saveLocalState();
        renderModal();
        return;
      }

      const inviteId = el.getAttribute('data-opk-invite');
      if (inviteId) {
        handleToggleInviteMember(inviteId);
        return;
      }

      const expandId = el.getAttribute('data-opk-expand');
      if (expandId) {
        expandedGalleryId = expandedGalleryId === expandId ? null : expandId;
        renderModal();
        return;
      }

      const copyId = el.getAttribute('data-opk-copy');
      if (copyId) {
        copyWorkflowSummary(copyId);
      }
    });

    overlay.addEventListener('input', (ev) => {
      const t = ev.target;
      if (!t || !t.id) return;
      if (t.id === 'opk-title-input') draftTitle = t.value;
      else if (t.id === 'opk-summary-input') draftSummary = t.value;
    });

    overlay.addEventListener('change', (ev) => {
      const t = ev.target;
      if (!t || t.id !== 'opk-file-input') return;
      const file = t.files && t.files[0];
      if (!file) return;
      draftFileName = file.name.slice(0, 48);
      if (!draftTitle) draftTitle = file.name.replace(/\.[^.]+$/, '').slice(0, 60);
      if (typeof FileReader !== 'undefined' && file.size < 256 * 1024) {
        const reader = new FileReader();
        reader.onload = () => {
          const text = String(reader.result || '').replace(/\s+/g, ' ').trim();
          if (text && !draftSummary) {
            draftSummary = text.slice(0, 220);
          }
          renderModal();
        };
        try { reader.readAsText(file); } catch (_) { renderModal(); }
      } else {
        renderModal();
      }
    });
  }

  function clearIntroTimer() {
    if (introTimerId) {
      clearTimeout(introTimerId);
      introTimerId = null;
    }
  }

  function clearBakeTimers() {
    bakeTimerIds.forEach(id => clearTimeout(id));
    bakeTimerIds = [];
  }

  function finishIntroToWorkspace() {
    clearIntroTimer();
    if (!modalOpen) return;
    stage = 'workspace';
    renderModal();
  }

  function startIntroStage() {
    clearIntroTimer();
    stage = 'intro';
    playKitchenSfx('oven_open');
    renderModal();
    introTimerId = setTimeout(() => {
      finishIntroToWorkspace();
    }, 850);
  }

  // --------------------------------------------------------------------------
  // Public API
  // --------------------------------------------------------------------------
  function init() {
    if (initialized) return PizzaKitchen;
    initialized = true;
    loadLocalState();
    ensureStyles();
    selectedRoleId = getPlayerProfile().roleId;

    // Quiet initial hydration from server if online
    getJsonSafe('/api/oasis/pizza_kitchen').then(res => {
      if (res.ok && res.data) {
        applyServerState(res.data.kitchen || res.data);
      }
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape' && modalOpen) closeOvenModal();
      });
    }
    return PizzaKitchen;
  }

  function openOvenModal(opts = {}) {
    if (!initialized) init();
    const o = opts && typeof opts === 'object' ? opts : {};
    if (o.missionId && GBU_MISSIONS.some(m => m.id === o.missionId)) {
      selectedMissionId = o.missionId;
      kitchenState.missionId = o.missionId;
    }
    if (o.initialTab && ['contribute', 'team', 'gallery'].includes(o.initialTab)) {
      activeTab = o.initialTab;
    } else {
      activeTab = 'contribute';
    }
    selectedRoleId = normalizeRoleId(o.roleId || getPlayerProfile().roleId);
    modalOpen = true;

    if (o.skipIntro) {
      stage = 'workspace';
      renderModal();
    } else {
      startIntroStage();
    }

    // Refresh live team kitchen state in background
    getJsonSafe('/api/oasis/pizza_kitchen').then(res => {
      if (res.ok && res.data) {
        applyServerState(res.data.kitchen || res.data);
      }
    });

    return true;
  }

  function closeOvenModal() {
    modalOpen = false;
    clearIntroTimer();
    clearBakeTimers();
    if (typeof document !== 'undefined') {
      const el = document.getElementById(OVERLAY_ID);
      if (el) el.remove();
    }
    return true;
  }

  function applyServerState(payload) {
    if (!payload || typeof payload !== 'object') return false;
    const src = payload.kitchen && typeof payload.kitchen === 'object' ? payload.kitchen : payload;
    let changed = false;

    if (src.missionId && GBU_MISSIONS.some(m => m.id === src.missionId)) {
      kitchenState.missionId = src.missionId;
      selectedMissionId = src.missionId;
      changed = true;
    }

    if (src.layers && typeof src.layers === 'object') {
      ROLE_ORDER.forEach(rk => {
        if (src.layers[rk] && typeof src.layers[rk] === 'object') {
          const incoming = src.layers[rk];
          const cur = kitchenState.layers[rk];
          if (!cur || (Number(incoming.addedAt) || 0) >= (Number(cur.addedAt) || 0)) {
            kitchenState.layers[rk] = { ...incoming, roleId: rk };
            changed = true;
          }
        }
      });
    }

    if (Array.isArray(src.teamMembers) && src.teamMembers.length) {
      const byId = new Map(kitchenState.teamMembers.map(m => [m.id, m]));
      src.teamMembers.forEach(m => {
        if (m && m.id) byId.set(m.id, { ...m });
      });
      kitchenState.teamMembers = Array.from(byId.values()).slice(0, 4);
      changed = true;
    }

    if (Array.isArray(src.gallery) && src.gallery.length) {
      const byId = new Map(kitchenState.gallery.map(g => [g.id, g]));
      src.gallery.forEach(g => {
        if (g && g.id) byId.set(g.id, clonePizzaRecord(g));
      });
      kitchenState.gallery = Array.from(byId.values())
        .sort((a, b) => (Number(b.bakedAt) || 0) - (Number(a.bakedAt) || 0))
        .slice(0, 24);
      changed = true;
    }

    if (changed) {
      kitchenState.updatedAt = Date.now();
      saveLocalState();
      if (modalOpen && stage === 'workspace') {
        renderModal();
      }
    }
    return changed;
  }

  function getState() {
    return {
      version: MODULE_VERSION,
      modalOpen,
      stage,
      activeTab,
      selectedMissionId,
      selectedRoleId,
      synergy: computeSynergyStats(),
      layers: {
        architect: kitchenState.layers.architect ? { ...kitchenState.layers.architect } : null,
        prod_builder: kitchenState.layers.prod_builder ? { ...kitchenState.layers.prod_builder } : null,
        biz_driver: kitchenState.layers.biz_driver ? { ...kitchenState.layers.biz_driver } : null,
      },
      teamMembers: kitchenState.teamMembers.map(m => ({ ...m })),
      gallery: kitchenState.gallery.map(g => ({ ...g })),
      galleryCount: kitchenState.gallery.length,
    };
  }

  function getBakedPizzas() {
    return kitchenState.gallery.map(g => ({ ...g }));
  }

  const PizzaKitchen = {
    NAME: MODULE_NAME,
    VERSION: MODULE_VERSION,
    version: MODULE_VERSION,
    ROLE_SPECS,
    GBU_MISSIONS,
    init,
    openOvenModal,
    closeOvenModal,
    applyServerState,
    getState,
    getBakedPizzas,
  };

  global.OasisModules = global.OasisModules || {};
  global.OasisModules.PizzaKitchen = PizzaKitchen;
  if (typeof global.OasisModules.register === 'function') {
    try { global.OasisModules.register(MODULE_NAME, PizzaKitchen); } catch (_) {}
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PizzaKitchen;
  }
})(typeof window !== 'undefined' ? window : globalThis);
