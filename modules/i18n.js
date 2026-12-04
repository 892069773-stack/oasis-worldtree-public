/* ============================================================================
 * 《绿洲工区 · 世界树 v33.0》 Shared Trilingual (CN / EN / JA) I18N Module
 * File: modules/i18n.js
 * Global Export: window.OasisI18n & window.OasisModules.I18n
 * Spec: docs/ORG_ROSTER_SECURITY_SPEC.md Section 4.4
 * Aesthetic: Warm Storybook Parchment (#FFF8EA / #FAF1DE) + Crisp Ink Border (#1E1B18)
 *            Strictly zero glass blur.
 * ============================================================================ */
(function (global) {
  'use strict';

  const MODULE_NAME = 'I18n';
  const MODULE_VERSION = '33.0.0-trilingual';
  const STORAGE_KEY = 'oasis_lang';
  const STYLE_ID = 'oasis-i18n-switcher-style';
  const SUPPORTED_LANGS = Object.freeze(['zh', 'en', 'ja']);

  const HTML_LANG_MAP = Object.freeze({
    zh: 'zh-CN',
    en: 'en',
    ja: 'ja',
  });

  const DICT = Object.freeze({
    // Top HUD & Core Actions
    'hud.dailyMood':        { zh: '今日心情',     en: 'Daily Mood',   ja: '今日の気分' },
    'hud.dailyMoodDone':    { zh: '今日心情已打卡', en: 'Checked In',   ja: '気分記録済' },
    'hud.guide':            { zh: '新手指引',     en: 'Guide',        ja: 'ガイド' },
    'hud.deptMap':          { zh: '11部门导览',   en: '11 Depts',     ja: '11部門マップ' },
    'hud.admin':            { zh: '管理后台',     en: 'Admin',        ja: '管理画面' },
    'hud.switchHub':        { zh: '切换国家工区', en: 'Switch Hub',   ja: '拠点切替' },
    'hud.switchWingShort':  { zh: '切换工区',     en: 'Switch Hub',   ja: '拠点切替' },
    'hud.dailyGoals':       { zh: '今日小目标',   en: 'Daily Goals',  ja: '今日の目標' },
    'hud.dailyDone':        { zh: '今日已达成',   en: 'All Done',     ja: '本日達成' },
    'hud.dailyClaim':       { zh: '点我领星光✨', en: 'Claim ✨',     ja: '受取 ✨' },
    'hud.wardrobe':         { zh: '随身换装',     en: 'Wardrobe',     ja: '着せ替え' },
    'hud.friends':          { zh: '好友',         en: 'Friends',      ja: 'フレンド' },
    'hud.satchel':          { zh: '百宝箱',       en: 'Satchel',      ja: 'バッグ' },
    'hud.gacha':            { zh: '星光抽卡',     en: 'Gacha',        ja: 'ガチャ' },
    'hud.jukebox':          { zh: '庭院唱片机',   en: 'Gramophone',   ja: '庭園蓄音機' },
    'hud.quickTeleport':    { zh: '快捷传送',     en: 'Fast Travel',  ja: 'クイック移動' },
    'hud.tips':             { zh: '操作提示',     en: 'Tips',         ja: '操作ヒント' },
    'hud.close':            { zh: '收起 ×',       en: 'Close ×',      ja: '閉じる ×' },

    // 4 Mega Country Office Wings (80+ seats each, 320+ total)
    'wing.cn':              { zh: '🇨🇳 中国工区 · 竹韵阳光',   en: '🇨🇳 China Hub · Bamboo Courtyard',   ja: '🇨🇳 中国オフィス・竹韻サンルーム' },
    'wing.us':              { zh: '🇺🇸 美国工区 · 硅谷红砖',   en: '🇺🇸 US Hub · Silicon Brick Loft',    ja: '🇺🇸 米国オフィス・シリコンバレーロフト' },
    'wing.sg':              { zh: '🇸🇬 新加坡工区 · 热带花园', en: '🇸🇬 Singapore Hub · Sky Garden',     ja: '🇸🇬 シンガポール・熱帯スカイガーデン' },
    'wing.jp':              { zh: '🇯🇵 日本工区 · 侘寂樱庭',   en: '🇯🇵 Japan Hub · Sakura Hinoki',      ja: '🇯🇵 日本オフィス・侘び寂び桜庭' },
    'wing.cn.short':        { zh: '🇨🇳 中国工区',             en: '🇨🇳 China Hub',                      ja: '🇨🇳 中国工区' },
    'wing.us.short':        { zh: '🇺🇸 美国工区',             en: '🇺🇸 US Hub',                         ja: '🇺🇸 米国工区' },
    'wing.sg.short':        { zh: '🇸🇬 新加坡工区',           en: '🇸🇬 Singapore Hub',                  ja: '🇸🇬 SG工区' },
    'wing.jp.short':        { zh: '🇯🇵 日本工区',             en: '🇯🇵 Japan Hub',                      ja: '🇯🇵 日本工区' },
    'wing.pickerTitle':     { zh: '🌍 四大国家主题超大工区 · 自由切换', en: '🌍 4 Global Mega Office Hubs · Free Switch', ja: '🌍 4カ国テーマ大型オフィス拠点・自由切替' },
    'wing.pickerSub':       { zh: '每个主题工区容纳 80+ 工位（全站 320+ 席）· 随时自由切换风格，跨区与好友实时互动', en: '80+ seats per hub (320+ total) · Switch anytime & collaborate across all global hubs', ja: '各拠点80席以上（全体320席以上）・いつでも自由に切替＆世界中の仲間と交流可能' },
    'wing.seatsBadge':      { zh: '80+ 工位',     en: '80+ Seats',    ja: '80席以上' },
    'wing.onlineCount':     { zh: '人在线',       en: 'online',       ja: '名オンライン' },
    'wing.enterBtn':        { zh: '进入该工区',   en: 'Enter Hub',    ja: 'この拠点へ入る' },
    'wing.currentBtn':      { zh: '✓ 当前所在工区', en: '✓ Current Hub', ja: '✓ 現在の拠点' },

    // Core Landmarks
    'landmark.studio':            { zh: '🏢 全球产品事业群工区',  en: '🏢 GPD Office Hub',     ja: '🏢 GBUオフィス工区' },
    'landmark.myOffice':          { zh: '🏢 我的工区',          en: '🏢 My Office Hub',      ja: '🏢 マイオフィス工区' },
    'landmark.studioSub':         { zh: '工位 & 好友',          en: 'Desk & Friends',        ja: '自席＆フレンド' },
    'landmark.plaza':             { zh: '🏛️ 绿洲中央广场',      en: '🏛️ Central Plaza',      ja: '🏛️ 中央プラザ' },
    'landmark.plazaShort':        { zh: '🏛️ 中央广场',          en: '🏛️ Central Plaza',      ja: '🏛️ 中央プラザ' },
    'landmark.plazaSub':          { zh: '四大功能枢纽',         en: '4-Hub Commons',         ja: '4大機能ハブ' },
    'landmark.worldtree':         { zh: '🌳 世界树',            en: '🌳 World Tree',         ja: '🌳 世界樹' },
    'landmark.worldtreeSub':      { zh: '匿名留言 & 匿名与BP对话', en: 'Anon Notes & Private BP', ja: '匿名投稿＆BP匿名対話' },
    'landmark.bpTemple':          { zh: '🌙 BP 治愈神殿',       en: '🌙 BP Healing Temple',  ja: '🌙 BP ヒーリング神殿' },
    'landmark.skillBase':         { zh: '🌱 本部门 Skill 基地', en: '🌱 Dept Skill Base',    ja: '🌱 自部門スキル基地' },
    'landmark.skillPlaza':        { zh: '🌾 Skill 菜园广场',    en: '🌾 Skill Garden Plaza', ja: '🌾 スキル菜園広場' },
    'landmark.skillPlazaSub':     { zh: '3角色分区 × 4国田园',  en: '3 Roles × 4 Country Gardens', ja: '3役割エリア×4カ国菜園' },
    'skillRole.bizdriver':        { zh: '🚀 BizDriver 业务增长', en: '🚀 BizDriver Growth',   ja: '🚀 BizDriver 事業成長' },
    'skillRole.architect':        { zh: '🛠️ Architect 技术架构', en: '🛠️ Architect Tech',     ja: '🛠️ Architect 技術設計' },
    'skillRole.prodbuilder':      { zh: '🎨 ProdBuilder 产品创变', en: '🎨 ProdBuilder Product', ja: '🎨 ProdBuilder プロダクト' },
    'skillRole.bizdriver.garden': { zh: '🚀 BizDriver 业务增长田园', en: '🚀 BizDriver Growth Garden', ja: '🚀 BizDriver 事業成長菜園' },
    'skillRole.architect.garden': { zh: '🛠️ Architect 技术架构田园', en: '🛠️ Architect Tech Garden',   ja: '🛠️ Architect 技術設計菜園' },
    'skillRole.prodbuilder.garden': { zh: '🎨 ProdBuilder 产品创变田园', en: '🎨 ProdBuilder Product Garden', ja: '🎨 ProdBuilder プロダクト菜園' },
    'skillMap.cn':                { zh: '🇨🇳 中国 · 青绿梯田园', en: '🇨🇳 China · Emerald Terrace',  ja: '🇨🇳 中国・青緑段々菜園' },
    'skillMap.us':                { zh: '🇺🇸 美国 · 阳光果庄园', en: '🇺🇸 US · Sunlit Orchard',      ja: '🇺🇸 米国・陽光フルーツ農園' },
    'skillMap.sg':                { zh: '🇸🇬 新加坡 · 热带花田', en: '🇸🇬 Singapore · Tropical Bloom', ja: '🇸🇬 シンガポール・熱帯花畑' },
    'skillMap.jp':                { zh: '🇯🇵 日本 · 樱木森田园', en: '🇯🇵 Japan · Sakura Forest',    ja: '🇯🇵 日本・桜木森菜園' },
    'skillMap.cn.short':          { zh: '🇨🇳 青绿梯田',          en: '🇨🇳 Emerald Terrace',          ja: '🇨🇳 青緑梯田' },
    'skillMap.us.short':          { zh: '🇺🇸 阳光果庄',          en: '🇺🇸 Sunlit Orchard',           ja: '🇺🇸 陽光果樹園' },
    'skillMap.sg.short':          { zh: '🇸🇬 热带花田',          en: '🇸🇬 Tropical Bloom',           ja: '🇸🇬 熱帯花畑' },
    'skillMap.jp.short':          { zh: '🇯🇵 樱木森田',          en: '🇯🇵 Sakura Forest',            ja: '🇯🇵 桜木森田' },
    'skillPlaza.backToPlaza':     { zh: '🌾 回菜园广场',        en: '🌾 Skill Plaza',               ja: '🌾 菜園広場へ' },
    'skillPlaza.returnCentral':   { zh: '🏛️ 返回中央广场',      en: '🏛️ Back to Central Plaza',    ja: '🏛️ 中央プラザへ戻る' },
    'gacha.pullPool':             { zh: '🎰 星盘抽卡池 · 点击或按 [E] 抽卡（直抽多品类5★SSR萌宠/华服）', en: '🎰 Astral Gacha Pool · Click or [E] to Pull (5★ SSR Pets & Outfits)', ja: '🎰 星盤ガチャプール・クリック/[E]でガチャ（5★SSR霊寵＆華服）' },
    'landmark.mySkillBase':       { zh: '🌱 本部门 Skill 基地', en: '🌱 Dept Skill Base',    ja: '🌱 自部門スキル基地' },
    'landmark.mySkillBaseSub':    { zh: '分享顺手工具',         en: 'Share Useful Skills',   ja: '便利スキル共有' },
    'landmark.neighborSkillBase': { zh: '🐾 隔壁 Skill 基地',   en: '🐾 Neighbor Skill Base', ja: '🐾 隣部門スキル基地' },
    'landmark.neighborSub':       { zh: '灵宠串门 & 淘工具',    en: 'Pet Visit & Exchange',  ja: 'ペット交流＆発見' },
    'landmark.topSkill':          { zh: '🏆 GPD Top Skill',     en: '🏆 GPD Top Skills',     ja: '🏆 GPD トップスキル' },
    'landmark.topSkillSub':       { zh: '同事实测精选榜单',     en: 'Peer-Rated Top Picks',  ja: '同僚厳選ランキング' },
    'landmark.exchange':          { zh: '🎁 星光兑换',          en: '🎁 Starlight Exchange', ja: '🎁 スターライト交換' },
    'landmark.exchangeSub':       { zh: '唯一兑换码换实物',     en: 'Redeem Company Swag',   ja: '匿名コードで景品交換' },
    'landmark.gacha':             { zh: '🎰 星光祈愿抽卡',      en: '🎰 Starlight Gacha',    ja: '🎰 スターライト祈願ガチャ' },
    'landmark.gachaSub':          { zh: '周边礼券·穿搭·稀有灵宠', en: 'Swag, Outfits & Pets', ja: '景品券・限定衣装・霊寵' },
    'landmark.gachaHall':         { zh: '🎰 星光祈愿抽卡大厅',  en: '🎰 Starlight Gacha Hall', ja: '🎰 星光ガチャ聖殿' },
    'landmark.gachaHallSub':      { zh: '传说时装 · 源码灵宠召唤', en: 'SSR Outfits & Code Pet Forge', ja: '伝説衣装・コード霊寵召喚' },
    'gacha.hallTitle':            { zh: '星光祈愿抽卡大厅',     en: 'Starlight Gacha Hall',  ja: '星光ガチャ聖殿' },
    'gacha.summonAltar':          { zh: '🌟 星盘祈愿召唤台',    en: '🌟 Astral Summon Altar', ja: '🌟 星盤祈願召喚台' },
    'gacha.outfitStage':          { zh: '👑 传说高定展台',      en: '👑 Legendary Outfit Stage', ja: '👑 伝説衣装ステージ' },
    'gacha.petCodeAltar':         { zh: '📜 传说级宠物自制券 · 上传源码召唤台', en: '📜 Legendary Pet DIY Ticket · Code Forge', ja: '📜 伝説級ペット自作券・コード召喚台' },
    'gacha.legendaryTicket':      { zh: '📜 传说级宠物自制券',  en: '📜 Legendary Pet DIY Ticket', ja: '📜 伝説級ペット自作券' },
    'gacha.legendaryTicketDesc':  { zh: '上传任意源码自定义召唤灵宠，必出 SR / SSR！', en: 'Upload source code to forge a custom pet — guaranteed SR or SSR!', ja: 'ソースコードでカスタム霊寵を鍛造（SR / SSR 確定）！' },
    'gacha.ssrSwagTicket':        { zh: '🎁 实物周边礼品礼券',  en: '🎁 Physical Merch Gift Voucher', ja: '🎁 実物グッズ引換券' },
    'pet.battleTitle':            { zh: '⚔️ 灵宠护园遭遇战',    en: '⚔️ Guardian Pet Battle', ja: '⚔️ 霊寵ガーデン遭遇戦' },
    'pet.stealthSuccess':         { zh: '🐾 趁守园灵宠打盹/不在，静步潜行偷菜成功！', en: '🐾 Guardian pet is napping/away — stealth raid succeeded!', ja: '🐾 守護ペットの居眠り・不在中にこっそり収穫成功！' },
    'pet.guardAlert':             { zh: '🛡️ 警戒护菜中',        en: '🛡️ Alert Guarding',     ja: '🛡️ 警戒パトロール中' },
    'pet.guardRoaming':           { zh: '🍙 溜达喝水中',        en: '🍙 Strolling Away',     ja: '🍙 お散歩・水飲み中' },
    'pet.guardSleeping':          { zh: '💤 打盹呼呼大睡',      en: '💤 Fast Asleep',        ja: '💤 ぐっすり居眠り中' },
    'pet.battleWin':              { zh: '🏆 灵宠切磋获胜！成功采摘 Skill', en: '🏆 Pet Duel Won! Looted Skill', ja: '🏆 ペット対決勝利！スキル獲得' },
    'pet.battleLose':             { zh: '💥 不敌对方守园灵宠，掉落 -8✨ 星光！', en: '💥 Repelled by Guardian Pet (-8✨ Starlight)!', ja: '💥 守護ペットに敗北（-8✨ スターライト減少）！' },
    'guide.goldenTitle':          { zh: '✨ 实机金光指引',      en: '✨ Golden-Light Guide', ja: '✨ 黄金ライトガイド' },
    'guide.goldenStart':          { zh: '✨ 开启实机金光指引',  en: '✨ Start Golden-Light Guide', ja: '✨ 黄金ライトガイドを開始' },
    'guide.goldenSkip':           { zh: '⏭️ 跳过并关闭金光指引（自由探索）', en: '⏭️ Skip & Close Golden Guide (Free Explore)', ja: '⏭️ スキップしてガイドを閉じる（自由探索）' },
    'guide.goldenLockedToast':    { zh: '✨ 金光指引进行中：请跟随金光完成当前步骤，或点击右上角「跳过关闭指引」自由探索', en: '✨ Golden Guide active: follow the golden beam, or click "Skip Guide" at top-right to explore freely', ja: '✨ 黄金ガイド進行中：光の道筋に従うか、右上の「スキップ」で自由探索へ切替できます' },
    'npc.freeAiChat':             { zh: '💬 与 TA 自由对话（AI 实时在线）', en: '💬 Free Chat (Live AI Online)', ja: '💬 自由チャット（AIリアルタイム応答）' },
    'landmark.courtyard':         { zh: '🌸 后花园庭院',        en: '🌸 Scenic Courtyard',   ja: '🌸 後庭園ガーデン' },
    'landmark.courtyardSub':      { zh: '匿名朋友圈 & 唱片机',  en: 'Anon Moments & Jukebox', ja: '匿名モーメンツ＆蓄音機' },
    'courtyard.cn':               { zh: '🇨🇳 水墨山水庭院',      en: '🇨🇳 Ink-Wash Courtyard', ja: '🇨🇳 水墨山水庭園' },
    'courtyard.us':               { zh: '🇺🇸 加州落日庭院',      en: '🇺🇸 CA Sunset Courtyard', ja: '🇺🇸 カリフォルニア夕日庭園' },
    'courtyard.sg':               { zh: '🇸🇬 花园城市狮城庭院',  en: '🇸🇬 Merlion Courtyard',  ja: '🇸🇬 マーライオン空中庭園' },
    'courtyard.jp':               { zh: '🇯🇵 樱花庭院',          en: '🇯🇵 Sakura Courtyard',   ja: '🇯🇵 桜の枯山水庭園' },
    'courtyard.board':            { zh: '📸 匿名朋友圈看板',     en: '📸 Anon Moments Board', ja: '📸 匿名モーメンツ掲示板' },
    'courtyard.jukebox':          { zh: '🎵 庭院唱片机',         en: '🎵 Courtyard Gramophone', ja: '🎵 庭園蓄音機' },

    // Admin, Roles & Fog Privacy Keys
    'admin.fogProtected':   { zh: '雾中保护 (<7人)', en: 'Fog Protected (<7)', ja: '霧中保護（7名未満）' },
    'admin.deptLead':       { zh: '部门负责人',     en: 'Department Lead',    ja: '部門責任者' },
    'admin.directorAllBu':  { zh: '总监（全 BU）',  en: 'Director (All BU)',  ja: 'ディレクター（全BU）' },
    'admin.hrbpOps':        { zh: 'BP（氛围运营）', en: 'HRBP (Ops)',         ja: 'HRBP（運営）' },
    'admin.culture':        { zh: '风气',           en: 'Culture',            ja: '風土' },
    'admin.morale':         { zh: '士气',           en: 'Morale',             ja: '士気' },
    'admin.confidence':     { zh: '信心',           en: 'Confidence',         ja: '信頼感' },
  });

  const MAP_TITLES = Object.freeze({
    studio:            { zh: '我的工区（全球产品事业群）', en: 'My Office Hub (GPD)',               ja: 'マイオフィス（GBU工区）' },
    plaza:             { zh: '绿洲中央广场',             en: 'Oasis Central Plaza',               ja: 'オアシス中央プラザ' },
    skill_plaza:       { zh: '🌾 Skill 菜园广场',        en: '🌾 Skill Garden Plaza',             ja: '🌾 スキル菜園広場' },
    sanctuary:         { zh: '世界树与匿名 BP 神殿',     en: 'World Tree & Anonymous BP Temple',  ja: '世界樹＆匿名BP神殿' },
    workshop:          { zh: '本部门 Skill 基地',        en: 'My Dept Skill Base',                ja: '自部門スキル基地' },
    neighbor:          { zh: '隔壁部门 Skill 基地',      en: 'Neighbor Skill Base',               ja: '隣部門スキル基地' },
    gallery:           { zh: 'GPD Top Skill 殿堂',       en: 'GPD Top Skills Hall',               ja: 'GPD トップスキル殿堂' },
    gallery_architect: { zh: 'GPD Top Skill · 技术架构馆', en: 'GPD Top Skills · Architecture Wing', ja: 'GPD トップスキル・技術アーキ館' },
    gallery_prod:      { zh: 'GPD Top Skill · 产品创造馆', en: 'GPD Top Skills · Product Wing',      ja: 'GPD トップスキル・プロダクト館' },
    gallery_biz:       { zh: 'GPD Top Skill · 业务增长馆', en: 'GPD Top Skills · Growth Wing',       ja: 'GPD トップスキル・グロース館' },
    palace:            { zh: '星光兑换殿堂',             en: 'Starlight Exchange Hall',           ja: 'スターライト交換殿堂' },
    gacha_hall:        { zh: '星光祈愿抽卡大厅',         en: 'Starlight Gacha Hall',              ja: '星光ガチャ聖殿' },
    courtyard:         { zh: '四国后花园庭院',           en: 'Four-Country Scenic Courtyard',     ja: '四国後庭園ガーデン' },
  });

  function normalizeLang(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'en' || s.startsWith('en-') || s.startsWith('en_')) return 'en';
    if (s === 'ja' || s === 'jp' || s.startsWith('ja-') || s.startsWith('ja_')) return 'ja';
    if (s === 'zh' || s.startsWith('zh-') || s.startsWith('zh_')) return 'zh';
    return 'zh';
  }

  function detectInitialLang() {
    try {
      if (global.location && global.location.search) {
        const sp = new URLSearchParams(global.location.search);
        const q = sp.get('lang');
        if (q && /^(zh|en|ja|jp)/i.test(q.trim())) {
          const norm = normalizeLang(q);
          try { global.localStorage?.setItem(STORAGE_KEY, norm); } catch (_) {}
          return norm;
        }
      }
    } catch (_) {}
    try {
      const saved = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (saved && /^(zh|en|ja|jp)/i.test(saved.trim())) {
        return normalizeLang(saved);
      }
    } catch (_) {}
    return 'zh';
  }

  let currentLang = detectInitialLang();
  const mountedSwitchers = new Set();

  function getLang() {
    return currentLang;
  }

  function t(key, fallback) {
    const entry = DICT[key];
    if (entry && typeof entry === 'object') {
      if (entry[currentLang]) return entry[currentLang];
      if (entry.zh) return entry.zh;
    }
    return fallback !== undefined ? String(fallback) : String(key || '');
  }

  function mapTitle(mapId, langOverride) {
    const lang = langOverride ? normalizeLang(langOverride) : currentLang;
    const key = String(mapId || '').trim();
    const entry = MAP_TITLES[key];
    if (!entry) return '';
    return entry[lang] || entry.zh || '';
  }

  function pickI18n(item, field = 'name') {
    if (!item) return '';
    if (typeof item === 'string') return item;
    if (typeof item !== 'object') return String(item);
    if (field === '' || (field === 'name' && !('name' in item) && !('nameI18n' in item) && ('zh' in item || 'en' in item || 'ja' in item))) {
      return String(item[currentLang] || item.zh || item.en || item.ja || '');
    }
    const i18nMap = item[field + 'I18n'];
    if (i18nMap && typeof i18nMap === 'object') {
      const hit = i18nMap[currentLang] || i18nMap.zh || i18nMap.en || i18nMap.ja;
      if (hit) return String(hit);
    }
    if (item[field] != null) return String(item[field]);
    return '';
  }

  function applyDomTranslations(root) {
    if (typeof document === 'undefined') return;
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    scope.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (!key) return;
      const val = t(key, el.textContent);
      if (val) el.textContent = val;
    });
    scope.querySelectorAll('[data-i18n-title]').forEach(el => {
      const key = el.getAttribute('data-i18n-title');
      if (!key) return;
      const val = t(key, el.getAttribute('title') || '');
      if (val) el.setAttribute('title', val);
    });
    scope.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (!key) return;
      const val = t(key, el.getAttribute('placeholder') || '');
      if (val) el.setAttribute('placeholder', val);
    });
  }

  function syncMountedSwitchers() {
    mountedSwitchers.forEach(host => {
      if (!host || (typeof host.isConnected === 'boolean' && !host.isConnected)) {
        mountedSwitchers.delete(host);
        return;
      }
      host.querySelectorAll('[data-oasis-lang]').forEach(btn => {
        const code = btn.getAttribute('data-oasis-lang');
        const active = code === currentLang;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    });
  }

  function setLang(rawLang, opts = {}) {
    const next = normalizeLang(rawLang);
    const changed = next !== currentLang;
    currentLang = next;

    try {
      if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, next);
    } catch (_) {}

    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = HTML_LANG_MAP[next] || 'zh-CN';
      document.documentElement.setAttribute('data-lang', next);
    }

    // Sync DioramaState seamlessly without triggering recursive loops
    try {
      const ds = global.DioramaState;
      if (ds && typeof ds.setLang === 'function' && !opts.fromState) {
        ds.setLang(next, { fromI18n: true });
      } else if (ds && ds.state && ds.state.lang !== next && !opts.fromState) {
        ds.state.lang = next;
      }
    } catch (_) {}

    applyDomTranslations(typeof document !== 'undefined' ? document : null);
    syncMountedSwitchers();

    try {
      if (global.OasisDailyCheckin && typeof global.OasisDailyCheckin.syncHudPill === 'function') {
        global.OasisDailyCheckin.syncHudPill();
      }
    } catch (_) {}
    try {
      if (global.DioramaUI && typeof global.DioramaUI.syncHud === 'function') {
        global.DioramaUI.syncHud();
      }
    } catch (_) {}

    if (changed || opts.forceEvent) {
      if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
        try {
          global.dispatchEvent(new global.CustomEvent('oasis:langChanged', { detail: { lang: next } }));
          global.dispatchEvent(new global.CustomEvent('oasis:lang-changed', { detail: { lang: next } }));
        } catch (_) {}
      }
      try {
        if (global.DioramaState && typeof global.DioramaState.emit === 'function' && !opts.fromState) {
          global.DioramaState.emit('lang:changed', { lang: next });
        }
      } catch (_) {}
    }
    return next;
  }

  function ensureSwitcherStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .oasis-lang-pill {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        height: 30px;
        padding: 2px 4px;
        border-radius: 999px;
        background: #FAF1DE;
        border: 1.8px solid #1E1B18;
        box-shadow: 0 2px 0 #1E1B18;
        flex-shrink: 0;
        box-sizing: border-box;
      }
      .oasis-lang-globe {
        font-size: 12px;
        line-height: 1;
        padding: 0 2px 0 3px;
        user-select: none;
      }
      .oasis-lang-btn {
        appearance: none;
        border: none;
        background: transparent;
        color: #574B3F;
        font-size: 11px;
        font-weight: 900;
        line-height: 1;
        padding: 4px 6px;
        border-radius: 999px;
        cursor: pointer;
        transition: background-color 0.12s ease, color 0.12s ease;
        white-space: nowrap;
      }
      .oasis-lang-btn:hover {
        background: #FDE68A;
        color: #1E1B18;
      }
      .oasis-lang-btn.active {
        background: #1E1B18;
        color: #FFF8EA;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function mountLangSwitcher(containerOrSelector) {
    if (typeof document === 'undefined') return null;
    ensureSwitcherStyles();
    const host = typeof containerOrSelector === 'string'
      ? document.querySelector(containerOrSelector)
      : containerOrSelector;
    if (!host) return null;

    host.classList.add('oasis-lang-pill');
    host.setAttribute('role', 'group');
    host.setAttribute('aria-label', 'Language Switcher (中文 / EN / 日本語)');
    host.innerHTML = [
      '<span class="oasis-lang-globe" aria-hidden="true">🌐</span>',
      `<button type="button" class="oasis-lang-btn ${currentLang === 'zh' ? 'active' : ''}" data-oasis-lang="zh" aria-pressed="${currentLang === 'zh'}" title="简体中文">中</button>`,
      `<button type="button" class="oasis-lang-btn ${currentLang === 'en' ? 'active' : ''}" data-oasis-lang="en" aria-pressed="${currentLang === 'en'}" title="English">EN</button>`,
      `<button type="button" class="oasis-lang-btn ${currentLang === 'ja' ? 'active' : ''}" data-oasis-lang="ja" aria-pressed="${currentLang === 'ja'}" title="日本語">日</button>`,
    ].join('');

    host.querySelectorAll('[data-oasis-lang]').forEach(btn => {
      btn.addEventListener('click', ev => {
        if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
        const code = btn.getAttribute('data-oasis-lang') || 'zh';
        setLang(code);
        try {
          if (global.DioramaBiz && typeof global.DioramaBiz.playSfx === 'function') {
            global.DioramaBiz.playSfx('choice');
          }
        } catch (_) {}
      });
    });

    mountedSwitchers.add(host);
    return host;
  }

  // Runtime Canvas / Map / Whisper Phrase Table (ZH -> EN / JA, longest-first replacement)
  const RUNTIME_PHRASES = Object.freeze([
    // Status & Toast Whispers
    ['欢迎回来！你的状态已自动从「暂离」恢复成在线啦。', 'Welcome back! Your status has automatically resumed to Online.', 'おかえりなさい！ステータスが「離席」からオンラインに戻りました。'],
    ['去世界树匿名公开留言，或匿名与 BP 对话（BP 不知道你是谁）', 'Post anonymously on World Tree or chat privately with BP (100% anonymous)', '世界樹へ匿名投稿、またはBPと完全匿名で相談'],
    ['🔒 匿名与 BP 对话（BP 完全不知道你是谁）', '🔒 Anonymous Chat with BP (100% Anonymous)', '🔒 BPと匿名対話（身元は完全に非公開）'],
    ['匿名与 BP 对话（BP 完全不知道你是谁）', 'Anonymous Chat with BP (100% Anonymous)', 'BPと匿名対話（身元は完全に非公開）'],
    ['匿名与 BP 对话（BP 不知道你是谁）', 'Anonymous Chat with BP (100% Anonymous)', 'BPと匿名対話（BPには誰か分かりません）'],

    // Plaza 5 Iconic Gateways & Subtitles
    ['🏛️ 绿洲中央广场 · 5大标志入口', '🏛️ Oasis Central Plaza · 5 Iconic Gateways', '🏛️ オアシス中央プラザ・5大ゲート'],
    ['🌳 世界树（心声 / 公告 / BP治愈）', '🌳 World Tree (Voices / Board / BP Healing)', '🌳 世界樹（ボイス / お知らせ / BP相談）'],
    ['🌳 世界树 (心声 / 公告 / BP治愈)', '🌳 World Tree (Voices / Board / BP Healing)', '🌳 世界樹（ボイス / お知らせ / BP相談）'],
    ['🌳 世界树（世界树留言 / 公告 / 匿名倾诉）', '🌳 World Tree (Tree Notes / Board / Private BP)', '🌳 世界樹（投稿 / お知らせ / 匿名相談）'],
    ['🌱 本部门 Skill 基地（上传 & 灵宠串门）', '🌱 My Dept Skill Base (Share & Pet Visit)', '🌱 自部門スキル基地（共有＆ペット訪問）'],
    ['🌱 部门 Skill 基地（上传 & 灵宠偷菜）', '🌱 Dept Skill Base (Upload & Pet Visit)', '🌱 部門スキル基地（投稿＆ペット交流）'],
    ['🌱 部门 Skill 基地 (上传 & 灵宠偷菜)', '🌱 Dept Skill Base (Upload & Pet Visit)', '🌱 部門スキル基地（投稿＆ペット交流）'],

    // Skill Garden Plaza & 3-Role x 4-Country Anonymous Skill Gardens
    ['🌾 东门 · Skill 菜园广场（3角色 × 4国田园）', '🌾 East Gate · Skill Garden Plaza (3 Roles × 4 Gardens)', '🌾 東門・スキル菜園広場（3役割×4カ国菜園）'],
    ['🌾 Skill 菜园广场 · 三大角色分区入口', '🌾 Skill Garden Plaza · 3 Role Zone Portals', '🌾 スキル菜園広場・3役割エリア入口'],
    ['🌾 Skill 菜园广场（3角色 × 4国田园）', '🌾 Skill Garden Plaza (3 Roles × 4 Gardens)', '🌾 スキル菜園広場（3役割×4カ国菜園）'],
    ['🌾 Skill 菜园广场', '🌾 Skill Garden Plaza', '🌾 スキル菜園広場'],
    ['Skill 菜园广场', 'Skill Garden Plaza', 'スキル菜園広場'],
    ['🌾 回 Skill 菜园广场', '🌾 Back to Skill Plaza', '🌾 スキル菜園広場へ戻る'],
    ['🌾 回菜园广场', '🌾 Skill Plaza', '🌾 菜園広場へ'],
    ['🏛️ 返回中央广场', '🏛️ Back to Central Plaza', '🏛️ 中央プラザへ戻る'],
    ['🚀 BizDriver 业务增长田园', '🚀 BizDriver Growth Garden', '🚀 BizDriver 事業成長菜園'],
    ['🛠️ Architect 技术架构田园', '🛠️ Architect Tech Garden', '🛠️ Architect 技術設計菜園'],
    ['🎨 ProdBuilder 产品创变田园', '🎨 ProdBuilder Product Garden', '🎨 ProdBuilder プロダクト菜園'],
    ['🚀 BizDriver 业务增长', '🚀 BizDriver Growth', '🚀 BizDriver 事業成長'],
    ['🛠️ Architect 技术架构', '🛠️ Architect Tech', '🛠️ Architect 技術設計'],
    ['🎨 ProdBuilder 产品创变', '🎨 ProdBuilder Product', '🎨 ProdBuilder プロダクト'],
    ['BizDriver 业务增长', 'BizDriver Growth', 'BizDriver 事業成長'],
    ['Architect 技术架构', 'Architect Tech', 'Architect 技術設計'],
    ['ProdBuilder 产品创变', 'ProdBuilder Product', 'ProdBuilder プロダクト'],
    ['🇨🇳 中国 · 青绿梯田园', '🇨🇳 China · Emerald Terrace', '🇨🇳 中国・青緑段々菜園'],
    ['🇺🇸 美国 · 阳光果庄园', '🇺🇸 US · Sunlit Orchard', '🇺🇸 米国・陽光フルーツ農園'],
    ['🇸🇬 新加坡 · 热带花田', '🇸🇬 Singapore · Tropical Bloom', '🇸🇬 シンガポール・熱帯花畑'],
    ['🇯🇵 日本 · 樱木森田园', '🇯🇵 Japan · Sakura Forest', '🇯🇵 日本・桜木森菜園'],
    ['中国 · 青绿梯田园', 'China · Emerald Terrace', '中国・青緑段々菜園'],
    ['美国 · 阳光果庄园', 'US · Sunlit Orchard', '米国・陽光フルーツ農園'],
    ['新加坡 · 热带花田', 'Singapore · Tropical Bloom', 'シンガポール・熱帯花畑'],
    ['日本 · 樱木森田园', 'Japan · Sakura Forest', '日本・桜木森菜園'],
    ['🇨🇳 中国青绿梯田', '🇨🇳 Emerald Terrace', '🇨🇳 中国青緑梯田'],
    ['🇺🇸 美国阳光果庄', '🇺🇸 Sunlit Orchard', '🇺🇸 米国陽光果樹園'],
    ['🇸🇬 新加坡热带花田', '🇸🇬 Tropical Bloom', '🇸🇬 SG熱帯花畑'],
    ['🇯🇵 日本樱木森田', '🇯🇵 Sakura Forest', '🇯🇵 日本桜木森田'],
    ['🇨🇳 青绿梯田', '🇨🇳 Emerald Terrace', '🇨🇳 青緑梯田'],
    ['🇺🇸 阳光果庄', '🇺🇸 Sunlit Orchard', '🇺🇸 陽光果樹園'],
    ['🇸🇬 热带花田', '🇸🇬 Tropical Bloom', '🇸🇬 熱帯花畑'],
    ['🇯🇵 樱木森田', '🇯🇵 Sakura Forest', '🇯🇵 桜木森田'],
    ['🎰 星盘抽卡池 · 点击或按 [E] 抽卡（直抽多品类5★SSR萌宠/华服）', '🎰 Astral Gacha Pool · Click or [E] to Pull (5★ SSR Pets & Outfits)', '🎰 星盤ガチャプール・クリック/[E]でガチャ（5★SSR霊寵＆華服）'],
    ['🎰 星盘抽卡池', '🎰 Astral Gacha Pool', '🎰 星盤ガチャプール'],
    ['🎁 星光兑换（唯一兑换码换实物）', '🎁 Starlight Exchange (Redeem Codes)', '🎁 スターライト交換（匿名コード景品）'],
    ['🎁 星光兑换 (唯一兑换码换实物)', '🎁 Starlight Exchange (Redeem Codes)', '🎁 スターライト交換（匿名コード景品）'],
    ['🎁 星光兑换 & 祈愿抽卡', '🎁 Starlight Exchange & Gacha', '🎁 スターライト交換＆祈願ガチャ'],
    ['🎰 星光祈愿抽卡大厅 · 点击或按 [E] 进入', '🎰 Starlight Gacha Hall · Click or [E] to Enter', '🎰 星光ガチャ聖殿・クリック / [E] で入る'],
    ['🎰 星光抽卡大厅 · 点击或按 [E] 进入', '🎰 Starlight Gacha Hall · Click or [E] to Enter', '🎰 星光ガチャ聖殿・クリック / [E] で入る'],
    ['🎰 星光祈愿抽卡大厅', '🎰 Starlight Gacha Hall', '🎰 星光ガチャ聖殿'],
    ['🎰 星光抽卡大厅', '🎰 Starlight Gacha Hall', '🎰 星光ガチャ聖殿'],
    ['星光祈愿抽卡大厅', 'Starlight Gacha Hall', '星光ガチャ聖殿'],
    ['星光抽卡大厅', 'Starlight Gacha Hall', '星光ガチャ聖殿'],
    ['📜 传说级宠物自制券 · 上传源码召唤台', '📜 Legendary Pet DIY Ticket · Code Forge', '📜 伝説級ペット自作券・コード召喚台'],
    ['📜 传说级宠物自制券', '📜 Legendary Pet DIY Ticket', '📜 伝説級ペット自作券'],
    ['传说级宠物自制券', 'Legendary Pet DIY Ticket', '伝説級ペット自作券'],
    ['🌟 星盘祈愿召唤台', '🌟 Astral Summon Altar', '🌟 星盤祈願召喚台'],
    ['👑 传说高定展台', '👑 Legendary Outfit Stage', '👑 伝説衣装ステージ'],
    ['⚔️ 灵宠护园遭遇战', '⚔️ Guardian Pet Battle', '⚔️ 霊寵ガーデン遭遇戦'],
    ['🛡️ 警戒护菜中', '🛡️ Alert Guarding', '🛡️ 警戒パトロール中'],
    ['🍙 溜达喝水中', '🍙 Strolling Away', '🍙 お散歩・水飲み中'],
    ['💤 打盹呼呼大睡', '💤 Fast Asleep', '💤 ぐっすり居眠り中'],
    ['⏭️ 跳过并关闭金光指引（自由探索）', '⏭️ Skip & Close Golden Guide (Free Explore)', '⏭️ スキップしてガイドを閉じる（自由探索）'],
    ['⏭️ 跳过并关闭金光指引', '⏭️ Skip & Close Golden Guide', '⏭️ スキップしてガイドを閉じる'],
    ['✨ 开启实机金光指引', '✨ Start Golden-Light Guide', '✨ 黄金ライトガイドを開始'],
    ['💬 与 TA 自由对话（AI 实时在线）', '💬 Free Chat (Live AI Online)', '💬 自由チャット（AIリアルタイム応答）'],
    ['🎰 星光祈愿抽卡', '🎰 Starlight Gacha', '🎰 スターライト祈願ガチャ'],
    ['🎰 星光抽卡', '🎰 Starlight Gacha', '🎰 スターライトガチャ'],
    ['🏢 我的工区（全球产品事业群）', '🏢 My Office Hub (GPD)', '🏢 マイオフィス（GBU工区）'],
    ['🏢 欢迎来到全球产品事业群工区', '🏢 Welcome to GPD Office Hub', '🏢 GBUオフィス工区へようこそ'],
    ['🏢 回全球产品事业群工区', '🏢 Back to GPD Office Hub', '🏢 GBUオフィス工区へ戻る'],
    ['🏢 全球产品事业群工区', '🏢 GPD Office Hub', '🏢 GBUオフィス工区'],
    ['🏢 回我的部门工区', '🏢 Back to My Dept Office', '🏢 自部門オフィスへ戻る'],
    ['📊 全部 GPD Top Skill 总览', '📊 All GPD Top Skills Overview', '📊 GPD トップスキル全体一覧'],
    ['🏆 GPD Top Skill · 3大方向 TOP 1 & 未来科技展馆', '🏆 GPD Top Skills · 3 Track TOP 1 & Future Wings', '🏆 GPD トップスキル・3方向TOP1＆未来展示館'],
    ['🏆 GPD Top Skill', '🏆 GPD Top Skills', '🏆 GPD トップスキル'],
    ['🏆 部门 Top Skill · 3大方向 TOP 1 & 未来科技展馆', '🏆 Dept Top Skill · 3 Track TOP 1 & Future Wings', '🏆 部門トップスキル・3方向TOP1＆未来展示館'],
    ['🏆 部门 Top Skill', '🏆 Dept Top Skill', '🏆 部門トップスキル'],
    ['🏗️ 技术架构馆', '🏗️ Architecture Wing', '🏗️ 技術アーキ館'],
    ['🚀 产品创造馆', '🚀 Product Wing', '🚀 プロダクト館'],
    ['📈 业务增长馆', '📈 Growth Wing', '📈 グロース館'],
    ['🏆 架构 TOP 1', '🏆 Arch TOP 1', '🏆 アーキ TOP 1'],
    ['🏆 产品 TOP 1', '🏆 Prod TOP 1', '🏆 プロダクト TOP 1'],
    ['🏆 增长 TOP 1', '🏆 Growth TOP 1', '🏆 グロース TOP 1'],
    ['🏛️ 前往绿洲中央广场', '🏛️ To Oasis Central Plaza', '🏛️ オアシス中央プラザへ'],
    ['🌸 樱花庭院 · 后花园', '🌸 Sakura Courtyard · Back Garden', '🌸 桜の庭園・裏庭へ'],
    ['🏔️ 水墨山水庭院 · 后花园', '🏔️ Ink-Wash Courtyard · Back Garden', '🏔️ 水墨山水庭園・裏庭へ'],
    ['🦁 花园城市狮城庭院 · 后花园', '🦁 Merlion Courtyard · Back Garden', '🦁 マーライオン庭園・裏庭へ'],
    ['🌅 加州落日庭院 · 后花园', '🌅 California Sunset Courtyard', '🌅 カリフォルニア夕日庭園・裏庭へ'],
    ['🎵 庭院留声唱片机 · 点击或按 [E] 自由点歌', '🎵 Courtyard Gramophone · Click or [E] to Pick Music', '🎵 庭園蓄音機・クリック/[E]で自由選曲'],
    ['🎵 庭院唱片机 · 点击或按 [E] 自由点歌', '🎵 Courtyard Gramophone · Click or [E] to Pick Music', '🎵 庭園蓄音機・クリック/[E]で自由選曲'],
    ['🎵 庭院唱片机 · 点击自由点歌', '🎵 Courtyard Gramophone · Click to Pick Music', '🎵 庭園蓄音機・クリックで選曲'],
    ['🎵 庭院留声唱片机', '🎵 Courtyard Gramophone', '🎵 庭園蓄音機'],
    ['🎵 庭院唱片机', '🎵 Courtyard Gramophone', '🎵 庭園蓄音機'],
    ['📸 匿名朋友圈看板 · 点击或按 [E] 逛动态', '📸 Anon Moments Board · Click or [E]', '📸 匿名モーメンツ掲示板・クリック/[E]で開く'],
    ['📸 匿名朋友圈看板', '📸 Anon Moments Board', '📸 匿名モーメンツ掲示板'],
    ['🏢 回我的工区', '🏢 Back to Office Hub', '🏢 オフィス工区へ戻る'],
    ['🏢 我的工区', '🏢 My Office Hub', '🏢 マイオフィス工区'],
    ['后花园庭院', 'Scenic Courtyard', '後庭園ガーデン'],
    ['樱花庭院', 'Sakura Courtyard', '桜の庭園'],
    ['水墨山水庭院', 'Ink-Wash Courtyard', '水墨山水庭園'],
    ['花园城市狮城庭院', 'Merlion Courtyard', 'マーライオン庭園'],
    ['加州落日庭院', 'CA Sunset Courtyard', 'カリフォルニア夕日庭園'],
    ['🌍 切换国家工区（中/美/新/日 · 点击或按 [E]）', '🌍 Switch Country Hub (CN/US/SG/JP · Click or [E])', '🌍 拠点オフィス切替（中/米/SG/日・クリック/[E]）'],
    ['🌍 切换国家工区', '🌍 Switch Country Hub', '🌍 拠点オフィス切替'],

    // Sanctuary / World Tree / BP Temple
    ['🌳 世界树 · 心声 / 公告 / 月光BP治愈', '🌳 World Tree · Voices / Board / BP Healing', '🌳 世界樹・ボイス / お知らせ / BP相談'],
    ['🌙 进入 BP 治愈神殿（私密倾诉）', '🌙 Enter BP Healing Temple (Private)', '🌙 BP ヒーリング神殿へ（非公開相談）'],
    ['🩺 BP 疗愈师（点击或按 [E] 私密倾诉）', '🩺 BP Counselor (Click or [E] Private Chat)', '🩺 BP カウンセラー（クリック/[E]で非公開相談）'],
    ['🩺 BP 疗愈师 · 点击或按 [E] 私密倾诉', '🩺 BP Counselor · Click or [E] Private Chat', '🩺 BP カウンセラー・クリック/[E]で非公開相談'],
    ['📢 部门公告 · 点击或按 [E] 查看', '📢 Dept Announcements · Click or [E]', '📢 部門お知らせ・クリック/[E]で見る'],
    ['🔥 焦烬世界树 · 点击或按 [E] 发声倾诉', '🔥 Ash World Tree · Click or [E] to Speak', '🔥 灰燼の世界樹・クリック/[E]で投稿'],
    ['❄️ 冰封世界树（许愿池已结冰）· 点击或按 [E] 唤醒', '❄️ Frozen World Tree · Click or [E] to Awaken', '❄️ 氷結の世界樹・クリック/[E]で覚醒'],
    ['🌳 世界树 · 点击或按 [E] 留言', '🌳 World Tree · Click or [E] to Post', '🌳 世界樹・クリック/[E]で投稿'],
    ['🌙 已进入月光 BP 治愈神殿 · 仅自己可见，安心倾诉', '🌙 Entered Moonlit BP Temple · Private & Safe', '🌙 月光 BP ヒーリング神殿へ入室・完全非公開'],
    ['🌳 已切回世界树与部门公告模式', '🌳 Switched back to World Tree & Announcements', '🌳 世界樹・部門お知らせモードへ切替完了'],

    // Studio / Workshop / Neighbor / Palace / Gallery
    ['💻 工位效率台 · 点击或按 [E] 打开', '💻 Desk Console · Click or [E]', '💻 自席コンソール・クリック/[E]で開く'],
    ['🐶 领路小犬小绿 · 点击或按 [E] 聊聊', '🐶 Ask Xiaodu · Click or [E]', '🐶 案内犬シャオドゥ・クリック/[E]で話す'],
    ['🏪 掌柜老墨 · 点击或按 [E] 上传 Skill / 看货架', '🏪 Boss Mo · Click or [E] Upload / Shelf', '🏪 店主モウ・クリック/[E]でスキル投稿＆棚閲覧'],
    ['🐾 灵宠小站 · 点我派灵宠去偷Skill', '🐾 Pet Station · Dispatch Pet', '🐾 ペットステーション・ペット派遣'],
    ['🔥 炼金炉 · 点击或按 [E]', '🔥 Alchemy Forge · Click or [E]', '🔥 錬金炉・クリック/[E]'],
    ['💠 传送锚点 · 点击或按 [E] 去隔壁 Skill 基地偷 Skill', '💠 Waypoint · Visit Neighbor Skill Bases', '💠 転送ポイント・隣部門スキル基地へ'],
    ['💠 传送锚点 · 点击或按 [E] 切换部门 Skill 基地', '💠 Waypoint · Switch Dept Skill Base', '💠 転送ポイント・部門スキル基地切替'],
    ['💠 传送锚点 · 点击或按 [E] 打开 11 部门导览', '💠 Waypoint · Open 11-Dept Map', '💠 転送ポイント・11部門マップを開く'],
    ['💠 传送锚点 · 点击或按 [E] 逛 11 部门 Skill 基地', '💠 Waypoint · Explore 11 Dept Bases', '💠 転送ポイント・11部門スキル基地を巡る'],
    ['📋 护园留言板 · 点我查看', '📋 Garden Notes · Click to View', '📋 交流掲示板・クリックで見る'],
    ['⚔️ 守田灵宠切磋 · 点我挑战', '⚔️ Pet Clash · Click to Challenge', '⚔️ ペット交流戦・クリックで挑戦'],
    ['🦊 展馆导览员·维克多 · 点我逛展', '🦊 Curator Victor · Tour Gallery', '🦊 案内員ビクター・展示を見る'],
    ['👑 礼遇总管', '👑 Concierge', '👑 コンシェルジュ'],
    ['🎧 旗舰降噪耳机', '🎧 Flagship ANC Headphones', '🎧 ノイキャンヘッドホン'],
    ['🎉 品牌年度礼遇', '🎉 Annual Swag Gift', '🎉 年間ブランド景品'],
    ['🥸 摸鱼替身', '🥸 Desk Decoy', '🥸 デスク分身'],
    ['🎲 点我换萌宠形象', '🎲 Click to Switch Avatar', '🎲 クリックでアバター変更'],
    ['灵宠看板', 'Pet Board', '霊寵ボード'],
    ['🚪 回广场', '🚪 Back to Plaza', '🚪 プラザへ戻る'],
    ['🚪 回工区', '🚪 Back to Office', '🚪 オフィスへ戻る'],
    ['🚪 返回中央广场', '🚪 Back to Central Plaza', '🚪 中央プラザへ戻る'],
    ['🚪 返回办公大厅', '🚪 Back to Office Hall', '🚪 オフィスへ戻る'],
    ['🌴 部门 Skill 基地', '🌴 Dept Skill Base', '🌴 部門スキル基地'],
    ['🌱 本部门 Skill 基地', '🌱 My Dept Skill Base', '🌱 自部門スキル基地'],
    ['🐾 隔壁 Skill 基地', '🐾 Neighbor Skill Base', '🐾 隣部門スキル基地'],
    ['🐶 5站导览已完成 · 点我开导览图', '🐶 5 Stops Done · Open Map', '🐶 5スポット完了・マップを開く'],
    ['5站导览已完成 · 点我开导览图', '5 Stops Done · Open Map', '5スポット完了・マップを開く'],
    ['5站逛遍绿洲', '5-Stop Oasis Tour', '5スポット探索ガイド'],
    ['🐶 3步已完成 · 点我开导览图', '🐶 3 Steps Done · Open Map', '🐶 3ステップ完了・マップを開く'],
    ['3步已完成 · 点我开导览图', '3 Steps Done · Open Map', '3ステップ完了・マップを開く'],
    ['3步玩转绿洲', '3-Step Oasis Guide', '3ステップ入門ガイド'],
    ['1阶·新芽', 'Lv1·Sprout', 'Lv1・新芽'],
    ['2阶·巧匠', 'Lv2·Artisan', 'Lv2・巧匠'],
    ['3阶·宗师', 'Lv3·Master', 'Lv3・宗師'],
    ['我的工区（全球产品事业群）', 'My Office Hub (GPD)', 'マイオフィス（GBU工区）'],
    ['GPD Top Skill', 'GPD Top Skills', 'GPD トップスキル'],
    ['绿洲中央广场', 'Oasis Central Plaza', 'オアシス中央プラザ'],
    ['全球产品事业群工区', 'GPD Office Hub', 'GBUオフィス工区'],
    ['我的部门工区', 'My Dept Office', '自部門オフィス'],
    ['我的工区', 'My Office Hub', 'マイオフィス工区'],
    ['本部门 Skill 基地', 'My Dept Skill Base', '自部門スキル基地'],
    ['部门 Skill 基地', 'Dept Skill Base', '部門スキル基地'],
    ['庭院留声唱片机', 'Courtyard Gramophone', '庭園蓄音機'],
    ['庭院唱片机', 'Courtyard Gramophone', '庭園蓄音機'],
    ['自由点歌', 'Pick Music', '自由選曲'],
    ['匿名与 BP 对话', 'Anonymous BP Chat', 'BPと匿名対話'],
    ['匿名倾诉', 'Anonymous Confide', '匿名相談'],
    ['世界树留言', 'World Tree Notes', '世界樹メッセージ'],
    ['星光祈愿抽卡', 'Starlight Gacha', 'スターライト祈願ガチャ'],
    ['星光抽卡', 'Starlight Gacha', 'スターライトガチャ'],
    ['星光兑换', 'Starlight Exchange', 'スターライト交換'],
    ['今日主打彩蛋', 'Featured Cameo', '本日の目玉キャラ'],
    ['今日彩蛋', 'Featured Cameo', '本日の目玉キャラ'],
    ['世界树', 'World Tree', '世界樹'],

    // Suffix / Action fragments
    [' · 点击或按 [E] 对话/放大招', ' · Click or [E] to Chat / Cast Ultimate', ' · クリック / [E] で会話・必殺技'],
    [' · 点击对话/放大招', ' · Chat / Cast Ultimate', ' · 会話・必殺技'],
    [' · 点击对话 / 放大招', ' · Chat / Cast Ultimate', ' · 会話・必殺技'],
    [' · 点击或按 [E] 逛动态', ' · Click or [E] to View Moments', ' · クリック / [E] でモーメンツを開く'],
    [' · 点击或按 [E] 自由点歌', ' · Click or [E] to Pick Music', ' · クリック / [E] で自由選曲'],
    [' · 点击或按 [E] 进入', ' · Click or [E] to Enter', ' · クリック / [E] で入る'],
    [' · 点击或按 [E] 打开', ' · Click or [E] to Open', ' · クリック / [E] で開く'],
    [' · 点击或按 [E] 查看', ' · Click or [E] to View', ' · クリック / [E] で見る'],
    [' · 点击或按 [E] 聊聊', ' · Click or [E] to Chat', ' · クリック / [E] で話す'],
    [' · 点击或按 [E] 坐下', ' · Click or [E] to Sit', ' · クリック / [E] で着席'],
    [' · 点击或按 [E]', ' · Click or [E]', ' · クリック / [E]'],
    ['点击或按 [E] 逛动态', 'Click or [E] to View Moments', 'クリック / [E] でモーメンツを開く'],
    ['点击或按 [E] 进入', 'Click or [E] to Enter', 'クリック / [E] で入る'],
    ['点击或按 [E] 打开', 'Click or [E] to Open', 'クリック / [E] で開く'],
    ['点击或按 [E] 查看', 'Click or [E] to View', 'クリック / [E] で見る'],
    ['逛动态', 'View Moments', 'モーメンツを見る'],
    [' · 点我进入', ' · Click to Enter', ' · クリックで入る'],
    [' · 点我查看', ' · Click to View', ' · クリックで見る'],
    [' · 点我打开', ' · Click to Open', ' · クリックで開く'],
    [' · 点我切磋', ' · Click to Clash', ' · クリックで交流'],
    ['走路去【', 'Walk to [', '歩いて移動：【'],
    ['🧭 来到【', '🧭 Arrived at 【', '🧭 到着：【'],
    ['来到【', 'Arrived at 【', '到着：【'],
    ['专属工位 ', 'My Desk ', '専用デスク '],
    ['中国工区', 'China Hub', '中国オフィス'],
    ['美国工区', 'US Hub', '米国オフィス'],
    ['新加坡工区', 'Singapore Hub', 'シンガポール拠点'],
    ['日本工区', 'Japan Hub', '日本オフィス'],
    ['人在线', ' online', '名オンライン'],
  ]);

  function translateRuntimeText(rawText, langOverride) {
    const lang = langOverride ? normalizeLang(langOverride) : currentLang;
    const str = String(rawText ?? '');
    if (!str || lang === 'zh') return str;
    let out = str;
    const col = lang === 'en' ? 1 : 2;
    for (let i = 0; i < RUNTIME_PHRASES.length; i++) {
      const zh = RUNTIME_PHRASES[i][0];
      if (out.includes(zh)) {
        out = out.split(zh).join(RUNTIME_PHRASES[i][col]);
      }
    }
    return out;
  }

  function init() {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = HTML_LANG_MAP[currentLang] || 'zh-CN';
      document.documentElement.setAttribute('data-lang', currentLang);
      applyDomTranslations(document);
    }
    return OasisI18n;
  }

  const OasisI18n = {
    VERSION: MODULE_VERSION,
    STORAGE_KEY,
    SUPPORTED_LANGS,
    DICT,
    MAP_TITLES,
    init,
    getLang,
    setLang,
    t,
    mapTitle,
    pickI18n,
    translateRuntimeText,
    applyDomTranslations,
    mountLangSwitcher,
  };

  global.OasisI18n = OasisI18n;
  global.OasisModules = global.OasisModules || {};
  global.OasisModules.I18n = OasisI18n;
  if (typeof global.OasisModules.register === 'function') {
    try { global.OasisModules.register(MODULE_NAME, OasisI18n); } catch (_) {}
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => init(), { once: true });
    } else {
      init();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
