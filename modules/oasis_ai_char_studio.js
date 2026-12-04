/**
 * modules/oasis_ai_char_studio.js — Real-Time `gpt-6.2-sol` 1-Hour Character & Pet Commission Studio
 * Exports:
 *   - `window.OasisAiCharStudio`
 *   - `window.OasisModules.AiCharStudio`
 *
 * Capabilities:
 *   - Detects natural chat commission phrases ("我想做个终结者", "帮我做个钢铁侠角色", "我想要个皮卡丘", etc.)
 *   - Persists 1-hour (`3600000ms`) crafting orders in `localStorage['oasis_ai_char_orders_v1']`
 *   - Immediately synthesizes bespoke 2-frame `16x16` pixel art, skills & persona via `gpt-6.2-sol` in background
 *   - Supports 1-click Starlight acceleration (`accelerateOrderNow`), equipping as custom player avatar
 *     (`localStorage['oasis_custom_char_avatar_v1']`), or deploying as SSR guardian pet (`oasis_pet_roster_v1` & `oasis_gacha_pets_v1`)
 */
(function (global) {
  'use strict';

  const MODULE_NAME = 'AiCharStudio';
  const VERSION = '34.0.0-gpt62sol-1h-studio';
  const ORDERS_STORAGE_KEY = 'oasis_ai_char_orders_v1';
  const EQUIPPED_AVATAR_STORAGE_KEY = 'oasis_custom_char_avatar_v1';
  const PET_ROSTER_STORAGE_KEY = 'oasis_pet_roster_v1';
  const GACHA_PETS_STORAGE_KEY = 'oasis_gacha_pets_v1';
  const DEFAULT_DURATION_MS = 3600000; // 1 hour (60 * 60 * 1000 ms)
  const MODAL_ID = 'oasis-ai-char-studio-modal';
  const STYLE_ID = 'oasis-ai-char-studio-styles';
  const TOAST_ID = 'oasis-ai-char-studio-toast';

  let memoryOrders = null;
  let memoryEquippedAvatar = undefined;
  let tickerIntervalId = null;
  let globalListenersBound = false;
  const inFlightSynthesisById = new Map();

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeLsGet(key) {
    try {
      if (global && global.localStorage && typeof global.localStorage.getItem === 'function') {
        return global.localStorage.getItem(key);
      }
    } catch (_) {}
    return null;
  }

  function safeLsSet(key, val) {
    try {
      if (global && global.localStorage && typeof global.localStorage.setItem === 'function') {
        global.localStorage.setItem(key, String(val));
        return true;
      }
    } catch (_) {}
    return false;
  }

  function safeLsRemove(key) {
    try {
      if (global && global.localStorage && typeof global.localStorage.removeItem === 'function') {
        global.localStorage.removeItem(key);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function emitWindowEvent(eventName, detail) {
    try {
      if (global && typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
        global.dispatchEvent(new global.CustomEvent(eventName, { detail }));
      }
    } catch (_) {}
    try {
      if (global && global.DioramaState && typeof global.DioramaState.emit === 'function') {
        global.DioramaState.emit(eventName, detail);
      }
    } catch (_) {}
  }

  function showStudioToast(msg) {
    const text = String(msg || '').trim();
    if (!text) return;
    try {
      if (global.DioramaUI && typeof global.DioramaUI.showWhisper === 'function') {
        global.DioramaUI.showWhisper(text);
      }
    } catch (_) {}
    if (typeof document === 'undefined' || !document.body || typeof document.createElement !== 'function') return;
    try {
      ensureStudioStyles();
      let el = document.getElementById(TOAST_ID);
      if (!el) {
        el = document.createElement('div');
        el.id = TOAST_ID;
        el.className = 'oasis-char-studio-toast';
        document.body.appendChild(el);
      }
      el.textContent = text;
      el.classList.add('visible');
      if (el._hideTimer) clearTimeout(el._hideTimer);
      el._hideTimer = setTimeout(() => {
        try { el.classList.remove('visible'); } catch (_) {}
      }, 3400);
      if (el._hideTimer && typeof el._hideTimer.unref === 'function') {
        el._hideTimer.unref();
      }
    } catch (_) {}
  }

  function cleanCharacterName(rawText, fallbackName = '星枢定制形象') {
    if (global.DioramaAI && typeof global.DioramaAI.extractCleanCharacterOrPetName === 'function') {
      return global.DioramaAI.extractCleanCharacterOrPetName(rawText, fallbackName);
    }
    let s = String(rawText == null ? '' : rawText).trim();
    if (!s) return fallbackName;
    s = s
      .replace(/^(?:请问|能不能|可以|麻烦|快|先|我想|我要|我想要|想要|想做|想捏|帮我|给我|替我|请帮我|来|整|弄|做|捏|画|生成|召唤|定制|打造)+(?:一个|一只|一位|个|只|位|套|款|名)*\s*/u, '')
      .replace(/(?:吧|呀|啊|呢|哦|嘛|呗|好吗|可以吗|行吗|角色|人物|灵宠|宠物|形象|皮肤|外观)+[！!。.~～？?\s]*$/u, '')
      .trim();
    return s.slice(0, 18) || fallbackName;
  }

  function detectCommissionRequest(userText) {
    const raw = String(userText == null ? '' : userText).trim();
    if (!raw || raw.length < 3 || raw.length > 220) return null;

    // Exclude map navigation, location inquiries, music/food/admin/combat requests
    const navExcludeRe = /(带我去|领我去|送我去|陪我去|那走吧|你带我去|怎么去|怎么走|在哪|在哪里|去菜园|去我的菜园|去隔壁|去后花园|去庭院|去抽卡|去世界树|去广场|去画廊|去展馆|回工位|回座位|回工区|回办公室|打开背包|打开衣橱|\btake\s+me\s+to\b|\blead\s+me\s+to\b|\bwhere\s+is\b|\blet'?s\s+go\b|連れて行って|案内して)/i;
    if (navExcludeRe.test(raw)) return null;

    const everydayNonCharRe = /(冰美式|咖啡|拉茶|奶茶|吐司|蛋糕|午饭|晚饭|下午茶|吃什么|喝什么|周报|小结|待办|请假|下班|休息|睡觉|点首歌|放首歌|听歌|讲个笑话|讲个故事|放个大招|放大招|必杀技)/i;
    if (everydayNonCharRe.test(raw) && !/(角色|人物|灵宠|宠物|形象|手办|皮肤)/.test(raw)) {
      return null;
    }

    const cnCommissionRe = /(?:我想做|想要做|想做个|想做一只|想做一个|我想捏|想捏个|想捏一个|我想要个|我想要一只|我想要一个|我想要位|我要做个|我要个|我要一只|帮我做|帮我捏|帮我画|帮我弄|帮我整|帮我生成|帮我定制|帮我打造|帮我召唤|给我做|给我弄|给我捏|给我画|给我整|给我来个|给我来一只|定制一个|定制一只|捏一个|捏一只|打造一个|召唤一个|召唤一只|生成一个.+?(?:角色|人物|灵宠|宠物|形象|机甲)|做个.+?(?:角色|人物|灵宠|宠物|形象))/u;
    const enCommissionRe = /\b(?:i\s+want\s+to\s+(?:make|create|forge|build|customize)|i'd\s+like\s+to\s+(?:make|create|forge)|help\s+me\s+(?:make|create|forge|draw|build)|make\s+me\s+(?:a|an)|create\s+(?:a|an)\s+.+?\s+(?:character|avatar|pet)|forge\s+me\s+(?:a|an))\b/i;
    const jaCommissionRe = /(?:を作って(?:ください|ほしい|くれ)?|キャラを作って|霊寵を作って)/u;

    if (!cnCommissionRe.test(raw) && !enCommissionRe.test(raw) && !jaCommissionRe.test(raw)) {
      return null;
    }

    // Check UGC safety before accepting
    if (global.DioramaAI && typeof global.DioramaAI.moderateUgcTextLocal === 'function') {
      const mod = global.DioramaAI.moderateUgcTextLocal(raw, '角色定制');
      if (mod && mod.allowed === false) return null;
    }

    const targetName = cleanCharacterName(raw, '');
    if (!targetName || targetName.length < 1) return null;

    return {
      ok: true,
      isCommission: true,
      matched: true,
      rawPrompt: raw,
      targetName,
    };
  }

  function normRows16(rows) {
    const out = [];
    const src = Array.isArray(rows) ? rows : [];
    for (let r = 0; r < 16; r++) {
      out.push(String(src[r] || '').padEnd(16, '.').slice(0, 16));
    }
    return out;
  }

  function renderPixelSvgDataUrl(palette, frameRows) {
    if (!palette || typeof palette !== 'object' || !Array.isArray(frameRows)) return '';
    const rows = normRows16(frameRows);
    const rects = [];
    for (let r = 0; r < 16; r++) {
      const line = rows[r];
      for (let c = 0; c < 16; c++) {
        const ch = line[c];
        if (!ch || ch === '.' || ch === ' ') continue;
        const hex = palette[ch];
        if (!hex || !/^#[0-9a-fA-F]{3,8}$/.test(hex)) continue;
        rects.push(`<rect x="${c}" y="${r}" width="1" height="1" fill="${hex}"/>`);
      }
    }
    if (!rects.length) return '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="128" height="128" shape-rendering="crispEdges">${rects.join('')}</svg>`;
    try {
      if (typeof btoa === 'function') {
        return 'data:image/svg+xml;base64,' + btoa(svg);
      }
      if (typeof Buffer !== 'undefined') {
        return 'data:image/svg+xml;base64,' + Buffer.from(svg, 'utf8').toString('base64');
      }
    } catch (_) {}
    return '';
  }

  function ensureSpriteDataUrls(palette, pixelFrames, existingUrls) {
    if (Array.isArray(existingUrls) && existingUrls.length >= 2) {
      return existingUrls.slice(0, 2);
    }
    if (global.DioramaAI && typeof global.DioramaAI.renderPixelSpecToDataUrls === 'function') {
      const pngUrls = global.DioramaAI.renderPixelSpecToDataUrls(palette, pixelFrames, 8);
      if (Array.isArray(pngUrls) && pngUrls.length > 0) return pngUrls;
    }
    const frames = Array.isArray(pixelFrames) ? pixelFrames : [];
    const svgUrls = frames.slice(0, 2).map(fr => renderPixelSvgDataUrl(palette, fr)).filter(Boolean);
    return svgUrls;
  }

  function buildInitialPlaceholderSpec(targetName) {
    if (global.DioramaAI && typeof global.DioramaAI.synthesizeCompositionalPixelPet === 'function') {
      const syn = global.DioramaAI.synthesizeCompositionalPixelPet(targetName);
      if (syn && syn.palette && Array.isArray(syn.pixelFrames)) {
        const urls = ensureSpriteDataUrls(syn.palette, syn.pixelFrames, syn.spriteDataUrls);
        return {
          name: syn.name || targetName,
          title: `${syn.name || targetName} · 星枢高定形象`,
          emoji: syn.emoji || '✨',
          palette: syn.palette,
          pixelFrames: syn.pixelFrames,
          spriteDataUrls: urls,
          personaPrompt: `你是玩家专属定制的传奇伙伴「${syn.name || targetName}」，鲜明还原角色灵魂与口头禅，热情可靠。`,
          battleCry: syn.battleCry || `「${syn.name || targetName}驾到，星光闪耀全场！」`,
          petSpec: Object.assign({}, syn, { rarity: 'SSR', level: 1, spriteDataUrls: urls }),
        };
      }
    }
    const fallbackPal = { K: '#0F172A', G: '#FACC15', B: '#38BDF8', W: '#F8FAFC', R: '#EF4444' };
    const f0 = [
      '....KKKKKKKK....',
      '...KGGGGGGGGK...',
      '..KBBBBBBBBBBK..',
      '..KBWWBBBBWWBK..',
      '..KBBBBBBBBBBK..',
      '...KBBBBBBBBK...',
      '..KKGGGGGGGGKK..',
      '.KBBBBBRRBBBBBK.',
      '..KBBBBBBBBBBK..',
      '...KBBBKKBBBK...',
      '....KGG..GGK....',
      '....KKK..KKK....',
      '................',
      '................',
      '................',
      '................',
    ];
    return {
      name: targetName,
      title: `${targetName} · 星枢高定形象`,
      emoji: '✨',
      palette: fallbackPal,
      pixelFrames: [f0, f0],
      spriteDataUrls: ensureSpriteDataUrls(fallbackPal, [f0, f0], []),
      personaPrompt: `你是玩家专属定制的传奇伙伴「${targetName}」。`,
      battleCry: `「${targetName}已就绪！」`,
      petSpec: {
        id: 'pet_char_' + Date.now().toString(36),
        name: targetName,
        rarity: 'SSR',
        level: 1,
        emoji: '✨',
        palette: fallbackPal,
        pixelFrames: [f0, f0],
      },
    };
  }

  function loadOrders() {
    const raw = safeLsGet(ORDERS_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          memoryOrders = parsed.filter(o => o && typeof o === 'object' && o.id).slice(0, 30);
          return memoryOrders;
        }
      } catch (_) {}
    }
    if (!Array.isArray(memoryOrders)) memoryOrders = [];
    return memoryOrders;
  }

  function saveOrders(list) {
    const trimmed = (Array.isArray(list) ? list : []).filter(o => o && typeof o === 'object' && o.id).slice(0, 30);
    memoryOrders = trimmed;
    safeLsSet(ORDERS_STORAGE_KEY, JSON.stringify(trimmed));
    return trimmed;
  }

  function getOrders() {
    const list = loadOrders();
    const now = Date.now();
    let mutated = false;
    for (let i = 0; i < list.length; i++) {
      const ord = list[i];
      if (ord.status === 'crafting' && now >= Number(ord.readyAtMs || 0)) {
        ord.status = 'ready';
        mutated = true;
      }
    }
    if (mutated) saveOrders(list);
    return list.map(o => Object.assign({}, o));
  }

  function getOrderById(orderId) {
    if (!orderId) return null;
    const list = getOrders();
    return list.find(o => o.id === orderId) || null;
  }

  function formatRemainingHMS(orderOrMs) {
    let remMs = 0;
    if (typeof orderOrMs === 'number') {
      remMs = Math.max(0, orderOrMs);
    } else if (orderOrMs && typeof orderOrMs === 'object') {
      if (orderOrMs.status === 'ready' || orderOrMs.status === 'claimed') {
        remMs = 0;
      } else {
        remMs = Math.max(0, Number(orderOrMs.readyAtMs || 0) - Date.now());
      }
    }
    const totalSec = Math.ceil(remMs / 1000);
    const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
    const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
    const ss = String(totalSec % 60).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  function updateLiveDomTimers() {
    if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
    try {
      const timerNodes = document.querySelectorAll('[data-char-order-timer]');
      if (!timerNodes || !timerNodes.length) return;
      const list = loadOrders();
      for (let i = 0; i < timerNodes.length; i++) {
        const node = timerNodes[i];
        const oid = node.getAttribute('data-char-order-timer');
        const ord = list.find(x => x.id === oid);
        if (!ord) continue;
        node.textContent = ord.status === 'crafting' ? formatRemainingHMS(ord) : '00:00:00 · 已出炉';
      }
    } catch (_) {}
  }

  function stopTickerIfIdle() {
    const list = loadOrders();
    const anyCrafting = list.some(o => o && o.status === 'crafting');
    if (!anyCrafting && tickerIntervalId) {
      clearInterval(tickerIntervalId);
      tickerIntervalId = null;
    }
  }

  function tickOrdersOnce() {
    const list = loadOrders();
    const now = Date.now();
    const maturedOrders = [];
    for (let i = 0; i < list.length; i++) {
      const ord = list[i];
      if (ord && ord.status === 'crafting' && now >= Number(ord.readyAtMs || 0)) {
        ord.status = 'ready';
        maturedOrders.push(Object.assign({}, ord));
      }
    }
    if (maturedOrders.length > 0) {
      saveOrders(list);
      maturedOrders.forEach(ord => {
        emitWindowEvent('oasis:char-orders-updated', { order: ord, reason: 'matured' });
        emitWindowEvent('oasis:reward-dropped', {
          kind: 'ai_char_commission_ready',
          orderId: ord.id,
          name: ord.targetName,
          rarity: ord.rarity || 'SSR',
        });
        showStudioToast(`🎉 你的专属定制形象【${ord.targetName}】已精雕完工出炉！快去领取穿戴或派驻吧！`);
      });
      refreshOpenStudioModalIfPresent();
    }
    updateLiveDomTimers();
    stopTickerIfIdle();
    return maturedOrders;
  }

  function ensureTickerRunning() {
    if (tickerIntervalId || typeof setInterval !== 'function') return;
    const list = loadOrders();
    if (!list.some(o => o && o.status === 'crafting')) return;
    tickerIntervalId = setInterval(tickOrdersOnce, 1000);
    if (tickerIntervalId && typeof tickerIntervalId.unref === 'function') {
      tickerIntervalId.unref();
    }
  }

  async function startCommission(rawPrompt, opts = {}) {
    if (rawPrompt && typeof rawPrompt === 'object') {
      opts = rawPrompt;
      rawPrompt = opts.userText || opts.rawPrompt || opts.promptText || opts.targetName || '';
    }
    const cleanPrompt = String(rawPrompt || '').trim();
    const targetName = cleanCharacterName((opts && opts.targetName) || cleanPrompt, '星枢定制形象');
    const seed = buildInitialPlaceholderSpec(targetName);
    const nowMs = Date.now();
    const durationMs = Math.max(1000, Number(opts && opts.durationMs) || DEFAULT_DURATION_MS);

    const order = {
      id: 'char_ord_' + nowMs.toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      rawPrompt: cleanPrompt.slice(0, 240) || targetName,
      targetName: seed.name || targetName,
      title: seed.title || `${targetName} · 星枢高定形象`,
      emoji: seed.emoji || '✨',
      rarity: 'SSR',
      createdAtMs: nowMs,
      durationMs,
      readyAtMs: nowMs + durationMs,
      status: 'crafting',
      aiStatus: 'generating',
      modelUsed: (global.DioramaAI && global.DioramaAI.DEFAULT_MODEL) || 'gpt-6.2-sol',
      sourceNpc: String((opts && opts.sourceNpc) || ''),
      palette: seed.palette,
      pixelFrames: seed.pixelFrames,
      spriteDataUrls: seed.spriteDataUrls || [],
      petSpec: seed.petSpec,
      personaPrompt: seed.personaPrompt || '',
      battleCry: seed.battleCry || '',
    };

    const existing = loadOrders().filter(o => o && o.id !== order.id);
    existing.unshift(order);
    saveOrders(existing);
    ensureTickerRunning();
    emitWindowEvent('oasis:char-orders-updated', { order: Object.assign({}, order), reason: 'created' });
    refreshOpenStudioModalIfPresent();

    // Immediately fire real-time gpt-6.2-sol synthesis asynchronously in background!
    const synthPromise = (async () => {
      try {
        if (!global.DioramaAI || typeof global.DioramaAI.forgeCustomPetFromCode !== 'function') {
          return order;
        }
        const forged = await global.DioramaAI.forgeCustomPetFromCode({
          promptText: cleanPrompt || targetName,
          useLegendaryTicket: true,
          codeText: String((opts && opts.codeText) || ''),
          fileName: String((opts && opts.fileName) || ''),
          zipBundle: (opts && opts.zipBundle) || null,
        });
        if (!forged || !forged.ok) return order;

        const curList = loadOrders();
        const hit = curList.find(o => o && o.id === order.id);
        if (!hit) return order;

        const urls = ensureSpriteDataUrls(forged.palette, forged.pixelFrames, forged.spriteDataUrls);
        hit.targetName = cleanCharacterName(forged.name || targetName, hit.targetName);
        hit.title = forged.title || hit.title;
        hit.emoji = forged.emoji || hit.emoji;
        hit.rarity = 'SSR';
        hit.aiStatus = 'synthesized';
        hit.modelUsed = forged.modelUsed || forged.source || 'gpt-6.2-sol';
        hit.palette = forged.palette || hit.palette;
        hit.pixelFrames = forged.pixelFrames || hit.pixelFrames;
        hit.spriteDataUrls = urls;
        hit.personaPrompt = forged.personaPrompt || hit.personaPrompt;
        hit.battleCry = forged.battleCry || hit.battleCry;
        hit.petSpec = Object.assign({}, forged, {
          name: hit.targetName,
          rarity: 'SSR',
          spriteDataUrls: urls,
        });

        saveOrders(curList);
        const snapshot = Object.assign({}, hit);
        emitWindowEvent('oasis:char-orders-updated', { order: snapshot, reason: 'synthesized' });
        refreshOpenStudioModalIfPresent();
        return snapshot;
      } catch (_) {
        const curList = loadOrders();
        const hit = curList.find(o => o && o.id === order.id);
        if (hit && hit.aiStatus === 'generating') {
          hit.aiStatus = 'synthesized';
          saveOrders(curList);
        }
        return hit || order;
      } finally {
        inFlightSynthesisById.delete(order.id);
      }
    })();

    inFlightSynthesisById.set(order.id, synthPromise);
    return Object.assign({}, order);
  }

  async function accelerateOrderNow(orderId) {
    const targetId = orderId || (loadOrders()[0] && loadOrders()[0].id);
    if (!targetId) return null;

    // Wait up to 8s if gpt-6.2-sol synthesis is still in flight so accelerated claim gets full AI output!
    const pendingPromise = inFlightSynthesisById.get(targetId);
    if (pendingPromise) {
      let guardTimer = null;
      const waitRace = new Promise(resolve => {
        guardTimer = setTimeout(resolve, 8000);
        if (guardTimer && typeof guardTimer.unref === 'function') guardTimer.unref();
      });
      try {
        await Promise.race([pendingPromise, waitRace]);
      } catch (_) {}
      if (guardTimer) clearTimeout(guardTimer);
    }

    const list = loadOrders();
    const hit = list.find(o => o && o.id === targetId);
    if (!hit) return null;

    hit.readyAtMs = Date.now();
    if (hit.status !== 'claimed') {
      hit.status = 'ready';
    }
    if (hit.aiStatus === 'generating') {
      hit.aiStatus = 'synthesized';
    }
    hit.spriteDataUrls = ensureSpriteDataUrls(hit.palette, hit.pixelFrames, hit.spriteDataUrls);
    saveOrders(list);
    stopTickerIfIdle();

    const snapshot = Object.assign({}, hit);
    emitWindowEvent('oasis:char-orders-updated', { order: snapshot, reason: 'accelerated' });
    emitWindowEvent('oasis:reward-dropped', {
      kind: 'ai_char_commission_ready',
      orderId: snapshot.id,
      name: snapshot.targetName,
      rarity: snapshot.rarity || 'SSR',
    });
    refreshOpenStudioModalIfPresent();
    updateLiveDomTimers();
    showStudioToast(`⚡ 星光加速完成！专属形象【${snapshot.targetName}】已立即出炉，可设为角色形象或派驻灵宠！`);
    return snapshot;
  }

  function getEquippedPlayerAvatar() {
    const raw = safeLsGet(EQUIPPED_AVATAR_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.name) {
          memoryEquippedAvatar = parsed;
          return Object.assign({}, parsed);
        }
      } catch (_) {}
    }
    if (memoryEquippedAvatar && typeof memoryEquippedAvatar === 'object') {
      return Object.assign({}, memoryEquippedAvatar);
    }
    return null;
  }

  function clearEquippedPlayerAvatar() {
    memoryEquippedAvatar = null;
    safeLsRemove(EQUIPPED_AVATAR_STORAGE_KEY);
    try {
      if (global.DioramaState && global.DioramaState.state) {
        global.DioramaState.state.customCharAvatar = null;
      }
    } catch (_) {}
    emitWindowEvent('oasis:custom-avatar-changed', { avatar: null });
    refreshOpenStudioModalIfPresent();
    showStudioToast('🐾 已恢复绿洲标准小动物穿搭形象！');
    return { ok: true, avatar: null };
  }

  function claimAndEquipAsAvatar(orderId) {
    const list = loadOrders();
    const hit = orderId ? list.find(o => o && o.id === orderId) : list[0];
    if (!hit) return { ok: false, reason: 'order_not_found' };

    hit.readyAtMs = Math.min(Number(hit.readyAtMs || Date.now()), Date.now());
    hit.status = 'claimed';
    hit.claimedAs = 'avatar';
    hit.claimedAtMs = Date.now();
    const urls = ensureSpriteDataUrls(hit.palette, hit.pixelFrames, hit.spriteDataUrls);
    hit.spriteDataUrls = urls;
    saveOrders(list);
    stopTickerIfIdle();

    const avatarObj = {
      id: hit.id,
      name: hit.targetName,
      title: hit.title || `${hit.targetName} · 专属形象`,
      emoji: hit.emoji || '✨',
      rarity: hit.rarity || 'SSR',
      palette: hit.palette,
      pixelFrames: hit.pixelFrames,
      spriteDataUrls: urls,
      personaPrompt: hit.personaPrompt || '',
      battleCry: hit.battleCry || '',
      equippedAtMs: Date.now(),
    };

    memoryEquippedAvatar = avatarObj;
    safeLsSet(EQUIPPED_AVATAR_STORAGE_KEY, JSON.stringify(avatarObj));
    try {
      if (global.DioramaState && global.DioramaState.state) {
        global.DioramaState.state.customCharAvatar = avatarObj;
      }
    } catch (_) {}

    emitWindowEvent('oasis:custom-avatar-changed', { avatar: avatarObj, order: Object.assign({}, hit) });
    emitWindowEvent('oasis:char-orders-updated', { order: Object.assign({}, hit), reason: 'claimed_avatar' });
    refreshOpenStudioModalIfPresent();
    showStudioToast(`👑 已穿戴专属定制形象【${avatarObj.name}】！漫步绿洲即可展示独一无二像素真身！`);
    return { ok: true, avatar: avatarObj, order: Object.assign({}, hit) };
  }

  function prependJsonArrayStorage(storageKey, itemObj, maxLen = 24) {
    let arr = [];
    const raw = safeLsGet(storageKey);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) arr = parsed;
      } catch (_) {}
    }
    const filtered = arr.filter(x => x && x.id !== itemObj.id);
    filtered.unshift(itemObj);
    const trimmed = filtered.slice(0, maxLen);
    safeLsSet(storageKey, JSON.stringify(trimmed));
    return trimmed;
  }

  function claimAndDeployAsPet(orderId) {
    const list = loadOrders();
    const hit = orderId ? list.find(o => o && o.id === orderId) : list[0];
    if (!hit) return { ok: false, reason: 'order_not_found' };

    hit.readyAtMs = Math.min(Number(hit.readyAtMs || Date.now()), Date.now());
    hit.status = 'claimed';
    hit.claimedAs = 'pet';
    hit.claimedAtMs = Date.now();
    const urls = ensureSpriteDataUrls(hit.palette, hit.pixelFrames, hit.spriteDataUrls);
    hit.spriteDataUrls = urls;
    saveOrders(list);
    stopTickerIfIdle();

    const basePet = (hit.petSpec && typeof hit.petSpec === 'object') ? hit.petSpec : {};
    const skills = Array.isArray(basePet.skills) && basePet.skills.length
      ? basePet.skills
      : [
          { id: 'sk_char_1', name: `${hit.emoji || '⚡'} ${hit.targetName.slice(0, 6)}·觉醒破阵`, element: 'star', power: 68, desc: 'gpt-6.2-sol 专属定制绝技' },
          { id: 'sk_char_2', name: '🛡️ 星枢终极护园盾', element: 'cyber', power: 60, desc: '全天候守护部门 Skill 果园' },
        ];

    const petObj = Object.assign({}, basePet, {
      id: basePet.id || ('pet_' + hit.id),
      name: hit.targetName,
      title: hit.title || `${hit.targetName} · SSR 定制神宠`,
      species: basePet.species || 'custom_char_pet',
      emoji: hit.emoji || basePet.emoji || '✨',
      spriteKey: basePet.spriteKey || 'char_shiba',
      rarity: 'SSR',
      level: Number(basePet.level) || 1,
      exp: Number(basePet.exp) || 0,
      auraHex: basePet.auraHex || '#FACC15',
      speedStat: Number(basePet.speedStat) || 84,
      guardStat: Number(basePet.guardStat) || 82,
      lootStat: Number(basePet.lootStat) || 74,
      skills,
      skillName: basePet.skillName || skills[0].name,
      skillDesc: basePet.skillDesc || `${hit.title} · SSR 专属守护与串门切磋神宠`,
      personaPrompt: hit.personaPrompt || basePet.personaPrompt || `你是主人专属定制的 SSR 守护伙伴「${hit.targetName}」。`,
      battleCry: hit.battleCry || basePet.battleCry || `「${hit.targetName}已就位，星光果圃由我守护！」`,
      palette: hit.palette,
      pixelFrames: hit.pixelFrames,
      spriteDataUrls: urls,
      createdAtMs: Date.now(),
    });

    prependJsonArrayStorage(PET_ROSTER_STORAGE_KEY, petObj, 24);
    prependJsonArrayStorage(GACHA_PETS_STORAGE_KEY, petObj, 24);

    try {
      if (global.DioramaState && typeof global.DioramaState.saveCustomAiPet === 'function') {
        global.DioramaState.saveCustomAiPet(petObj, { silent: true });
      } else if (global.DioramaState && typeof global.DioramaState.addPetToRoster === 'function') {
        global.DioramaState.addPetToRoster(petObj);
      }
    } catch (_) {}

    try {
      const pga = global.OasisModules && global.OasisModules.PetGardenAI;
      if (pga && typeof pga.addCustomForgedPet === 'function') {
        pga.addCustomForgedPet(petObj);
      }
    } catch (_) {}

    try {
      if (global.DioramaEconomy && typeof global.DioramaEconomy.syncCustomPet === 'function') {
        global.DioramaEconomy.syncCustomPet(petObj);
      }
    } catch (_) {}

    emitWindowEvent('oasis:pet-roster-updated', { pet: petObj, order: Object.assign({}, hit) });
    emitWindowEvent('oasis:char-orders-updated', { order: Object.assign({}, hit), reason: 'claimed_pet' });
    refreshOpenStudioModalIfPresent();
    showStudioToast(`🦊 已将【${petObj.name}】(SSR) 派驻为守护灵宠！快去本部门菜园或隔壁基地切磋看看吧！`);
    return { ok: true, pet: petObj, order: Object.assign({}, hit) };
  }

  function renderInlineOrderCardHtml(orderId) {
    const ord = typeof orderId === 'object' ? orderId : getOrderById(orderId);
    if (!ord) return '';
    const previewSrc = (Array.isArray(ord.spriteDataUrls) && ord.spriteDataUrls[0])
      ? ord.spriteDataUrls[0]
      : renderPixelSvgDataUrl(ord.palette, ord.pixelFrames && ord.pixelFrames[0]);
    const isCrafting = ord.status === 'crafting';
    const isClaimed = ord.status === 'claimed';
    const aiBadge = ord.aiStatus === 'generating'
      ? '🎨 gpt-6.2-sol 实时绘图中…'
      : `✨ ${escHtml(ord.modelUsed || 'gpt-6.2-sol')} 已精绘`;
    const statusBadge = isCrafting
      ? `<span class="char-ord-pill crafting">⏳ 精雕倒计时 <b data-char-order-timer="${escHtml(ord.id)}">${escHtml(formatRemainingHMS(ord))}</b></span>`
      : isClaimed
        ? `<span class="char-ord-pill claimed">✅ 已领取（${ord.claimedAs === 'avatar' ? '角色形象' : 'SSR灵宠'}）</span>`
        : `<span class="char-ord-pill ready">🎉 已出炉可领取！</span>`;

    const imgHtml = previewSrc
      ? `<img src="${escHtml(previewSrc)}" alt="${escHtml(ord.targetName)}" class="char-ord-thumb" style="width:52px;height:52px;image-rendering:pixelated;border-radius:10px;border:2px solid #1E1B18;background:#FFFBEB;flex-shrink:0" />`
      : `<div class="char-ord-thumb-fb" style="width:52px;height:52px;display:flex;align-items:center;justify-content:center;font-size:26px;border-radius:10px;border:2px solid #1E1B18;background:#FFFBEB">${escHtml(ord.emoji || '✨')}</div>`;

    const actionBtnsHtml = isCrafting
      ? `
        <button type="button" class="rpg-ai-act-btn studio" data-rpg-char-view="${escHtml(ord.id)}">🦊 查看 1h 锻造进度</button>
        <button type="button" class="rpg-ai-act-btn accel" data-rpg-char-accel="${escHtml(ord.id)}">⚡ 星光加速立即出炉</button>
      `
      : `
        <button type="button" class="rpg-ai-act-btn equip" data-rpg-char-equip="${escHtml(ord.id)}">🧑‍🎨 设为我的角色形象</button>
        <button type="button" class="rpg-ai-act-btn pet" data-rpg-char-pet="${escHtml(ord.id)}">🐾 派驻为 SSR 守护灵宠</button>
      `;

    return `
      <div class="oasis-inline-char-order" data-char-order-card="${escHtml(ord.id)}" style="margin-top:6px;padding:8px 10px;border-radius:11px;background:#FFFBEB;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;align-items:center;gap:9px">
          ${imgHtml}
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <b style="font-size:13px;color:#1E1B18">【SSR】${escHtml(ord.targetName)}</b>
              <span style="font-size:10.5px;padding:1px 6px;border-radius:999px;background:#EDE9FE;border:1.5px solid #5B21B6;color:#4C1D95;font-weight:800">${aiBadge}</span>
            </div>
            <div style="font-size:11.5px;color:#57534E;margin-top:2px">${escHtml(ord.title || '')}</div>
            <div style="margin-top:3px">${statusBadge}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">${actionBtnsHtml}</div>
      </div>
    `;
  }

  function ensureStudioStyles() {
    if (typeof document === 'undefined' || !document.head || typeof document.getElementById !== 'function') return;
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
      #${MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 10850;
        background: rgba(15, 23, 42, 0.62);
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
      }
      .oasis-char-studio-panel {
        width: min(660px, 96vw);
        max-height: 86vh;
        overflow-y: auto;
        background: #FFFDF7;
        border: 3px solid #1E1B18;
        border-radius: 20px;
        box-shadow: 0 12px 0 #1E1B18, 0 24px 48px rgba(0,0,0,0.35);
        padding: 18px 20px;
        color: #1E1B18;
      }
      .oasis-char-studio-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding-bottom: 12px;
        border-bottom: 2px dashed #D6D3D1;
      }
      .oasis-char-studio-btn {
        appearance: none;
        border: 2px solid #1E1B18;
        border-radius: 10px;
        padding: 6px 12px;
        font-size: 12.5px;
        font-weight: 900;
        cursor: pointer;
        background: #FDE047;
        color: #1E1B18;
        box-shadow: 0 2px 0 #1E1B18;
      }
      .oasis-char-studio-btn.secondary { background: #ECFDF5; color: #065F46; }
      .oasis-char-studio-btn.violet { background: #EDE9FE; color: #4C1D95; }
      .oasis-char-studio-btn.ghost { background: #F5F5F4; color: #44403C; }
      .oasis-char-studio-toast {
        position: fixed;
        top: 22px;
        left: 50%;
        transform: translateX(-50%) translateY(-16px);
        z-index: 12000;
        background: #1E1B18;
        color: #FEF08A;
        border: 2px solid #FACC15;
        border-radius: 999px;
        padding: 8px 18px;
        font-size: 13px;
        font-weight: 800;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.2s ease, transform 0.2s ease;
        box-shadow: 0 8px 24px rgba(0,0,0,0.28);
      }
      .oasis-char-studio-toast.visible {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
      .char-ord-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 11px;
        font-weight: 800;
        padding: 1.5px 8px;
        border-radius: 999px;
        border: 1.5px solid #1E1B18;
      }
      .char-ord-pill.crafting { background: #FEF08A; color: #713F12; }
      .char-ord-pill.ready { background: #DCFCE7; color: #14532D; }
      .char-ord-pill.claimed { background: #E0F2FE; color: #0C4A6E; }
    `;
    document.head.appendChild(st);
  }

  function renderStudioModalBodyHtml(focusOrderId) {
    const orders = getOrders();
    const equipped = getEquippedPlayerAvatar();
    const equippedBarHtml = equipped
      ? `
        <div style="margin:12px 0;padding:10px 12px;border-radius:12px;background:#ECFDF5;border:2px solid #065F46;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <div style="font-size:12.5px;font-weight:800;color:#064E3B">
            👑 当前穿戴自定义形象：<b>${escHtml(equipped.name)}</b>（${escHtml(equipped.title || 'SSR')}）
          </div>
          <button type="button" class="oasis-char-studio-btn ghost" data-studio-clear-avatar="1">🐾 切回标准动物衣橱</button>
        </div>
      `
      : '';

    const listHtml = orders.length
      ? orders.map(o => {
          const highlight = o.id === focusOrderId ? 'outline:3px solid #F59E0B;' : '';
          return `<div style="${highlight};border-radius:12px">${renderInlineOrderCardHtml(o)}</div>`;
        }).join('')
      : `<div style="padding:22px;text-align:center;color:#78716C;font-size:13px;font-weight:700;background:#F5F5F4;border-radius:12px;border:1.5px dashed #A8A29E">暂无锻造工单～在上方输入任何角色名（如「终结者」「钢铁侠」「海绵宝宝」）或对小绿说「我想做个…」即可开启 gpt-6.2-sol 实时定制！</div>`;

    return `
      <div class="oasis-char-studio-panel" role="dialog" aria-label="AI 角色与灵宠 1h 高定工坊">
        <div class="oasis-char-studio-head">
          <div>
            <div style="font-size:17px;font-weight:900">🎨 AI 角色 / 灵宠 1 小时精雕工坊（gpt-6.2-sol 实时绘制）</div>
            <div style="font-size:12px;color:#57534E;margin-top:2px">输入任意想要的人物/角色或上传清晰源码 .zip 压缩包，AI 实时生成双帧像素真身与专属绝技</div>
          </div>
          <button type="button" class="oasis-char-studio-btn ghost" data-studio-close="1">✕ 关闭</button>
        </div>
        ${equippedBarHtml}
        <div style="margin:12px 0;padding:12px;border-radius:14px;background:#FEFCE8;border:2px solid #1E1B18;display:flex;flex-direction:column;gap:8px">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <input type="text" id="oasis-char-studio-prompt-inp" maxlength="120" placeholder="例如：我想要个终结者 / 钢铁侠 / 海绵宝宝 / 初音未来…" style="flex:1;min-width:200px;height:36px;padding:0 12px;border-radius:10px;border:2px solid #1E1B18;font-size:13px;font-weight:700;background:#FFFFFF" />
            <label class="oasis-char-studio-btn violet" style="display:inline-flex;align-items:center;gap:4px">
              📦 附带源码/.zip
              <input type="file" id="oasis-char-studio-zip-inp" accept=".zip,.py,.js,.mjs,.ts,.tsx,.go,.rs,.java,.md,.json" style="display:none" />
            </label>
            <button type="button" class="oasis-char-studio-btn" id="oasis-char-studio-create-btn">✨ 开启 1h 定制</button>
          </div>
          <div id="oasis-char-studio-zip-hint" style="font-size:11.5px;color:#4C1D95;font-weight:700;display:none"></div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
          ${listHtml}
        </div>
      </div>
    `;
  }

  function closeModal() {
    if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return false;
    const el = document.getElementById(MODAL_ID);
    if (el && el.parentNode) {
      el.parentNode.removeChild(el);
      return true;
    }
    return false;
  }

  function bindModalEvents(overlayEl) {
    if (!overlayEl) return;
    let pendingZipBundle = null;
    let pendingCodeText = '';
    let pendingFileName = '';

    const zipInp = overlayEl.querySelector('#oasis-char-studio-zip-inp');
    const zipHint = overlayEl.querySelector('#oasis-char-studio-zip-hint');
    if (zipInp) {
      zipInp.addEventListener('change', async () => {
        const f = zipInp.files && zipInp.files[0];
        if (!f) return;
        pendingFileName = f.name || '';
        if (/\.zip$/i.test(pendingFileName) && global.DioramaAI && typeof global.DioramaAI.extractZipSourceBundle === 'function') {
          const res = await global.DioramaAI.extractZipSourceBundle(f);
          if (res && res.ok) {
            pendingZipBundle = f;
            pendingCodeText = res.combinedCode || '';
            if (zipHint) {
              zipHint.style.display = 'block';
              zipHint.textContent = res.summary;
            }
            return;
          }
        }
        try {
          pendingCodeText = await f.text();
          if (zipHint) {
            zipHint.style.display = 'block';
            zipHint.textContent = `📄 已读取源码文件《${pendingFileName}》(${pendingCodeText.length} 字符)`;
          }
        } catch (_) {}
      });
    }

    const promptInp = overlayEl.querySelector('#oasis-char-studio-prompt-inp');
    const createBtn = overlayEl.querySelector('#oasis-char-studio-create-btn');
    const submitNewOrder = async () => {
      const val = promptInp ? String(promptInp.value || '').trim() : '';
      if (!val && !pendingCodeText) {
        showStudioToast('💡 请输入想要制作的角色名称，或上传一份清晰的源码包 (.zip)！');
        return;
      }
      if (createBtn) createBtn.disabled = true;
      const ord = await startCommission(val || pendingFileName.replace(/\.[a-z0-9]+$/i, '') || '源码守护机甲', {
        codeText: pendingCodeText,
        fileName: pendingFileName,
        zipBundle: pendingZipBundle,
      });
      showStudioToast(`✨ 已开启【${ord.targetName}】1小时精雕定制，gpt-6.2-sol 正在后台实时绘制！`);
      openStandaloneModal(ord.id);
    };
    if (createBtn) createBtn.addEventListener('click', submitNewOrder);
    if (promptInp) {
      promptInp.addEventListener('keydown', ev => {
        ev.stopPropagation();
        if (ev.key === 'Enter' && !ev.isComposing) {
          ev.preventDefault();
          submitNewOrder();
        }
      });
    }

    overlayEl.addEventListener('click', async ev => {
      if (ev.target === overlayEl || ev.target.closest('[data-studio-close]')) {
        closeModal();
        return;
      }
      if (ev.target.closest('[data-studio-clear-avatar]')) {
        clearEquippedPlayerAvatar();
        return;
      }
      const accelBtn = ev.target.closest('[data-rpg-char-accel]');
      if (accelBtn) {
        const oid = accelBtn.getAttribute('data-rpg-char-accel');
        accelBtn.disabled = true;
        accelBtn.textContent = '⚡ 正在融合出炉…';
        await accelerateOrderNow(oid);
        return;
      }
      const equipBtn = ev.target.closest('[data-rpg-char-equip]');
      if (equipBtn) {
        claimAndEquipAsAvatar(equipBtn.getAttribute('data-rpg-char-equip'));
        return;
      }
      const petBtn = ev.target.closest('[data-rpg-char-pet]');
      if (petBtn) {
        claimAndDeployAsPet(petBtn.getAttribute('data-rpg-char-pet'));
      }
    });
  }

  function openStandaloneModal(focusOrderId) {
    if (typeof document === 'undefined' || !document.body || typeof document.createElement !== 'function') {
      return null;
    }
    ensureStudioStyles();
    ensureTickerRunning();
    let overlayEl = document.getElementById(MODAL_ID);
    if (!overlayEl) {
      overlayEl = document.createElement('div');
      overlayEl.id = MODAL_ID;
      document.body.appendChild(overlayEl);
    }
    overlayEl._focusOrderId = focusOrderId || '';
    overlayEl.innerHTML = renderStudioModalBodyHtml(focusOrderId);
    bindModalEvents(overlayEl);
    return overlayEl;
  }

  function refreshOpenStudioModalIfPresent() {
    if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
    const overlayEl = document.getElementById(MODAL_ID);
    if (!overlayEl) return;
    overlayEl.innerHTML = renderStudioModalBodyHtml(overlayEl._focusOrderId || '');
    bindModalEvents(overlayEl);
  }

  function openModal(focusOrderId, opts = {}) {
    if (
      !(opts && opts.forceStandalone) &&
      global.OasisBackpackUI &&
      typeof global.OasisBackpackUI.openPetHub === 'function'
    ) {
      try {
        const res = global.OasisBackpackUI.openPetHub('custom_1h', focusOrderId);
        if (res !== false) return res;
      } catch (_) {}
    }
    return openStandaloneModal(focusOrderId);
  }

  function bindGlobalStudioEventsOnce() {
    if (globalListenersBound) return;
    globalListenersBound = true;
    ensureTickerRunning();
  }

  bindGlobalStudioEventsOnce();

  const OasisAiCharStudio = {
    NAME: MODULE_NAME,
    VERSION,
    ORDERS_STORAGE_KEY,
    EQUIPPED_AVATAR_STORAGE_KEY,
    DEFAULT_DURATION_MS,
    detectCommissionRequest,
    startCommission,
    accelerateOrderNow,
    claimAndEquipAsAvatar,
    claimAndDeployAsPet,
    getEquippedPlayerAvatar,
    clearEquippedPlayerAvatar,
    getOrders,
    getOrderById,
    formatRemainingHMS,
    renderPixelSvgDataUrl,
    renderInlineOrderCardHtml,
    openModal,
    openStandaloneModal,
    closeModal,
    tickOrdersOnce,
  };

  global.OasisAiCharStudio = OasisAiCharStudio;
  global.OasisModules = global.OasisModules || {};
  global.OasisModules.AiCharStudio = OasisAiCharStudio;
  if (typeof global.OasisModules.register === 'function') {
    try { global.OasisModules.register(MODULE_NAME, OasisAiCharStudio); } catch (_) {}
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = OasisAiCharStudio;
  }
})(typeof window !== 'undefined' ? window : globalThis);
