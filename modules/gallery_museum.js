/* ============================================================================
 * 《绿洲工区 · 世界树》 GPD Top Skill 精选展厅与同事真实试用评分排行引擎
 * File: modules/gallery_museum.js
 * Global Exports:
 *   - window.OasisGalleryMuseum
 *   - window.OasisModules.GalleryMuseum
 *
 * Aesthetic: Warm Storybook Parchment + Bold Black Border (`暖色主板➕黑边`)
 *   - Parchment: #FFF8EA / #F3E7CC, Ink: #1E1B18, Border: 3px/2px solid #1E1B18
 *   - Hard comic offset shadows (4px / 6px), ZERO blur overlays, ZERO dark navy
 *
 * Public API:
 *   - init(ctx)
 *   - isMvpMode()
 *   - getTrackMeta(trackId)
 *   - getAllTracks()
 *   - getTopShowcase()
 *   - getWingArtworks(trackId)
 *   - getAllRanked(trackFilter = 'all')
 *   - getArtworkById(id)
 *   - refreshCatalog()
 *   - syncLiveServerRatings(force)
 *   - applyServerRatings(input)
 *   - onMapChanged(mapId)
 *   - isGalleryMap(mapId)
 *   - getCurrentMapId()
 *   - openOverview(initialTrack = 'all')
 *   - closeOverview()
 *   - openArtworkDetail(itemOrId)
 *   - closeArtworkDetail()
 *   - closeAll()
 *   - likeArtwork(itemOrId)
 *   - isArtworkLiked(id)
 *   - downloadArtwork(itemOrId)
 *   - locateArtworkInWing(itemOrId)
 *   - navigateToGalleryMap(mapId, opts)
 * ============================================================================ */
(function (global) {
  'use strict';

  const MODULE_NAME = 'GalleryMuseum';
  const MODULE_VERSION = '34.0.0-mvp-top-skill';
  const STYLE_ID = 'oasis-gallery-museum-style';
  const FLOATING_HUD_ID = 'oasis-gallery-museum-hud';
  const OVERVIEW_MODAL_ID = 'oasis-gallery-museum-overview';
  const DETAIL_MODAL_ID = 'oasis-gallery-museum-detail';
  const TOAST_ID = 'oasis-gallery-museum-toast';

  const LIKES_STORAGE_KEY = 'oasis_gallery_museum_likes_v1';
  const DOWNLOADS_STORAGE_KEY = 'oasis_gallery_museum_downloads_v1';
  const PIZZA_KITCHEN_STORAGE_KEY = 'oasis_pizza_kitchen_state_v1';
  const HUD_COLLAPSED_STORAGE_KEY = 'oasis_gallery_hud_collapsed_v1';

  const MVP_TRACK_ORDER = Object.freeze(['architect', 'prod', 'biz']);
  const FULL_TRACK_ORDER = Object.freeze(['pizza', 'architect', 'prod', 'biz']);
  const TRACK_ORDER = FULL_TRACK_ORDER;

  function isMvpMode() {
    return global.OASIS_MVP_MODE !== false;
  }

  function getActiveTrackOrder() {
    return isMvpMode() ? MVP_TRACK_ORDER : FULL_TRACK_ORDER;
  }

  const GALLERY_MAP_IDS = Object.freeze([
    'gallery',
    'gallery_pizza',
    'gallery_architect',
    'gallery_prod',
    'gallery_biz',
  ]);

  const TRACK_META = Object.freeze({
    pizza: Object.freeze({
      id: 'pizza',
      title: '披萨共创 Top Skill',
      displayTitle: '🍕 披萨共创 Top Skill',
      shortTitle: '披萨共创馆',
      wingName: '🍕 披萨共创馆',
      titleI18n: Object.freeze({ zh: '披萨共创 Top Skill', en: 'Pizza Co-Creation Top Skills', ja: 'ピザ共創 Top Skill' }),
      shortTitleI18n: Object.freeze({ zh: '披萨共创馆', en: 'Co-Creation Wing', ja: 'ピザ共創館' }),
      wingNameI18n: Object.freeze({ zh: '🍕 披萨共创馆', en: '🍕 Co-Creation Wing', ja: '🍕 ピザ共創館' }),
      subtitleI18n: Object.freeze({
        zh: '披萨厅 3 角色满配共创 Skill · 研发 × 产品 × 业务端到端工作流精选',
        en: '3-role co-created full-stack workflows across Engineering × Product × Growth',
        ja: '開発×プロダクト×グロース3役割共創のエンドツーエンド実践ワークフロー',
      }),
      icon: '🍕',
      accentColor: '#D9532F',
      accentBg: '#FDE8DF',
      accentInk: '#7C230D',
      mapId: 'gallery_pizza',
      subtitle: '披萨厅 3 角色满配共创 Skill · 研发 × 产品 × 业务端到端工作流精选',
      wingBanner: '🍕 披萨共创馆 · GPD Top Skill 工作流长廊',
      lightingTheme: Object.freeze({
        id: 'solar_hearth',
        name: 'Solar Hearth Amber',
        primary: '#F59E0B',
        secondary: '#EA580C',
        glow: '#FDE68A',
        beamColor: 'rgba(245, 158, 11, 0.24)',
        wallTint: '#FFF4E0',
        plaqueAccent: '#D9532F',
      }),
    }),
    architect: Object.freeze({
      id: 'architect',
      title: '技术架构馆',
      displayTitle: '🏗️ 技术架构馆',
      shortTitle: '技术架构馆',
      wingName: '🏗️ 技术架构馆',
      titleI18n: Object.freeze({ zh: '技术架构馆', en: 'Architecture Wing', ja: '技術アーキ館' }),
      shortTitleI18n: Object.freeze({ zh: '技术架构馆', en: 'Architecture Wing', ja: '技術アーキ館' }),
      wingNameI18n: Object.freeze({ zh: '🏗️ 技术架构馆', en: '🏗️ Architecture Wing', ja: '🏗️ 技術アーキ館' }),
      subtitleI18n: Object.freeze({
        zh: '🏗️ 技术架构馆 · 多智能体护栏、超时熔断与降幻觉工程资产精选',
        en: '🏗️ Architecture Wing · Multi-agent guardrails, circuit breakers & anti-hallucination assets',
        ja: '🏗️ 技術アーキ館・マルチエージェント防護柵、タイムアウト遮断＆ハルシネーション抑制資産',
      }),
      doorPos: Object.freeze({ x: 0.182, y: 0.430, standX: 0.215, standY: 0.555, plaqueY: 0.260 }),
      pedestalPos: Object.freeze({ x: 0.300, y: 0.625, standX: 0.300, standY: 0.735 }),
      icon: '🏗️',
      accentColor: '#1D6FD8',
      accentBg: '#DBEAFE',
      accentInk: '#1E3A8A',
      mapId: 'gallery_architect',
      subtitle: '🏗️ 技术架构馆 · 多智能体护栏、超时熔断与降幻觉工程资产精选',
      wingBanner: '🏗️ 技术架构馆 · GPD Top Skill 工程底座长廊',
      lightingTheme: Object.freeze({
        id: 'quantum_cyan',
        name: 'Quantum Blueprint Beam',
        primary: '#0284C7',
        secondary: '#2563EB',
        glow: '#BAE6FD',
        beamColor: 'rgba(2, 132, 199, 0.22)',
        wallTint: '#EFF7FF',
        plaqueAccent: '#1D6FD8',
      }),
    }),
    prod: Object.freeze({
      id: 'prod',
      title: '产品创造馆',
      displayTitle: '🚀 产品创造馆',
      shortTitle: '产品创造馆',
      wingName: '🚀 产品创造馆',
      titleI18n: Object.freeze({ zh: '产品创造馆', en: 'Product Wing', ja: 'プロダクト館' }),
      shortTitleI18n: Object.freeze({ zh: '产品创造馆', en: 'Product Wing', ja: 'プロダクト館' }),
      wingNameI18n: Object.freeze({ zh: '🚀 产品创造馆', en: '🚀 Product Wing', ja: '🚀 プロダクト館' }),
      subtitleI18n: Object.freeze({
        zh: '🚀 产品创造馆 · 极速交互原型、多语种走查与弱网体验自检套件精选',
        en: '🚀 Product Wing · Rapid interactive prototypes, multilingual UI QA & weak-network kits',
        ja: '🚀 プロダクト館・高速インタラクティブ試作、多言語UI検品＆弱電波体験キット',
      }),
      doorPos: Object.freeze({ x: 0.500, y: 0.340, standX: 0.500, standY: 0.465, plaqueY: 0.175 }),
      pedestalPos: Object.freeze({ x: 0.500, y: 0.625, standX: 0.500, standY: 0.735 }),
      icon: '🚀',
      accentColor: '#7C3AED',
      accentBg: '#EDE9FE',
      accentInk: '#4C1D95',
      mapId: 'gallery_prod',
      subtitle: '🚀 产品创造馆 · 极速交互原型、多语种走查与弱网体验自检套件精选',
      wingBanner: '🚀 产品创造馆 · GPD Top Skill 产品体验长廊',
      lightingTheme: Object.freeze({
        id: 'prism_violet',
        name: 'Prism Studio Halo',
        primary: '#7C3AED',
        secondary: '#DB2777',
        glow: '#DDD6FE',
        beamColor: 'rgba(124, 58, 237, 0.22)',
        wallTint: '#F6F1FF',
        plaqueAccent: '#7C3AED',
      }),
    }),
    biz: Object.freeze({
      id: 'biz',
      title: '业务增长馆',
      displayTitle: '📈 业务增长馆',
      shortTitle: '业务增长馆',
      wingName: '📈 业务增长馆',
      titleI18n: Object.freeze({ zh: '业务增长馆', en: 'Growth Wing', ja: 'グロース館' }),
      shortTitleI18n: Object.freeze({ zh: '业务增长馆', en: 'Growth Wing', ja: 'グロース館' }),
      wingNameI18n: Object.freeze({ zh: '📈 业务增长馆', en: '📈 Growth Wing', ja: '📈 グロース館' }),
      subtitleI18n: Object.freeze({
        zh: '📈 业务增长馆 · 海外 ROI 沙盘、本地化 GTM 与真实留存增长闭环精选',
        en: '📈 Growth Wing · Global ROI sandboxes, localized GTM & verified retention playbooks',
        ja: '📈 グロース館・海外ROI試算サンドボックス、ローカライズGTM＆定着グロース実践集',
      }),
      doorPos: Object.freeze({ x: 0.818, y: 0.430, standX: 0.785, standY: 0.555, plaqueY: 0.260 }),
      pedestalPos: Object.freeze({ x: 0.700, y: 0.625, standX: 0.700, standY: 0.735 }),
      icon: '📈',
      accentColor: '#15803D',
      accentBg: '#DCFCE7',
      accentInk: '#14532D',
      mapId: 'gallery_biz',
      subtitle: '📈 业务增长馆 · 海外 ROI 沙盘、本地化 GTM 与真实留存增长闭环精选',
      wingBanner: '📈 业务增长馆 · GPD Top Skill 全球增长长廊',
      lightingTheme: Object.freeze({
        id: 'emerald_horizon',
        name: 'Emerald Horizon Ray',
        primary: '#059669',
        secondary: '#D97706',
        glow: '#A7F3D0',
        beamColor: 'rgba(5, 150, 105, 0.22)',
        wallTint: '#EEFCF4',
        plaqueAccent: '#15803D',
      }),
    }),
  });

  const MAP_TO_TRACK = Object.freeze({
    gallery_pizza: 'pizza',
    gallery_architect: 'architect',
    gallery_prod: 'prod',
    gallery_biz: 'biz',
  });

  // --------------------------------------------------------------------------
  // Curated Museum Masterpieces (Merged with ALL Live Artworks & Baked Pizzas)
  // Guarantees each of the 4 wings has 8–10 rich museum-grade exhibits!
  // --------------------------------------------------------------------------
  const CURATED_PIZZA_WORKS = Object.freeze([
    Object.freeze({
      id: 'pizza_seed_2',
      trackId: 'pizza',
      isPizza: true,
      title: '智能简历初筛与面试流 · 3.0× 满贯披萨',
      missionTitle: '智能简历初筛与面试流',
      author: '三花猫年糕 × 水獭阿泽 × 三花猫小橘',
      deptName: 'GPD 招聘协同 3 角色小队',
      summary: '打通简历双语解析、一页式情景面试卡与 48 小时暖心跟进 SOP，初筛与约面效率提升 65%，零误杀非标排版黑马。',
      desc: '【研发胚子】双语简历结构化防漏筛管道，遇非标准排版自动转人工复核；【产品芝士】一页式面试评估与 3 题追问引导卡，面完 1 分钟导出结构化面评；【业务秘料】48 小时暖心反馈与 Offer 转化清单，候选人满意度飙升。',
      guardrailNote: '三角色联防护栏：非标准简历零误杀兜底 + 敏感个人证件号自动脱敏 + 48h SLA 超时自动提醒',
      template: '【披萨满配工作流 · 智能简历初筛与面试流】\n1. 🏗️ 研发层：解析中英文简历技术栈与跨区经历，异常格式自动标记人工复核；\n2. 🚀 产品层：按职级生成 3 道实战追问题与 1 页评估标尺；\n3. 📈 业务层：绑定 48 小时反馈提醒与薪资期望对齐话术。',
      synergyMultiplier: 3.0,
      starlightEarned: 150,
      agentRating: 4.92,
      likes: 128,
      reuses: 164,
      aiTags: ['3角色满配', '3.0× 满贯', 'AI 共创', 'Agent 5★'],
      layers: {
        architect: { roleId: 'architect', authorName: '三花猫年糕 #185', title: '双语简历结构化防漏筛管道', summary: '精准提炼技术栈与海外项目亮点，遇到少见格式自动转人工复核不漏掉黑马。', roleMatched: true },
        prod_builder: { roleId: 'prod_builder', authorName: '水獭阿泽 #204', title: '一页式面试评估与追问引导卡', summary: '把冗长题库压缩成 3 道情景实战题，面试完一分钟导出结构化结论。', roleMatched: true },
        biz_driver: { roleId: 'biz_driver', authorName: '三花猫小橘 #512', title: '48 小时暖心跟进与 Offer 转化清单', summary: '打通面试官和用人团队节奏，48 小时内必给清晰反馈，候选人好评率大涨。', roleMatched: true },
      },
    }),
    Object.freeze({
      id: 'pizza_seed_1',
      trackId: 'pizza',
      isPizza: true,
      title: '狮城跨区发版防坑工作流 · 2.5× 爆浆披萨',
      missionTitle: '狮城跨区发版防坑工作流',
      author: '水豚阿呆 × 柴犬旺财 × 小熊猫团子',
      deptName: '北京-新加坡跨区发版小队',
      summary: '集齐灰度自动回滚、10 项弱网多语自检与大客户双语升级通知，跨时区稳稳发版六点半准点下班。',
      desc: '【研发胚子】核心接口异常 30 秒自动切回稳态分支并打包故障上下文；【产品芝士】弱网、多语种截断与 SGT 时区 5 分钟上线自检卡；【业务秘料】提前 24 小时双语预告与发版后 2 小时重点客户回访。',
      guardrailNote: '三角色联防护栏：5%→25%→100% 阶梯放量自动止损 + 多语文案防溢出拦截 + 客诉零漏接回访',
      template: '【披萨满配工作流 · 狮城跨区发版防坑】\n1. 🏗️ 研发层：接口错误率超阈值 30s 自动回滚并输出双语排障包；\n2. 🚀 产品层：发版前 10 项弱网/时区/多语截断一键自检；\n3. 📈 业务层：T-24h 预告亮点 + T+2h 核心客户回访。',
      synergyMultiplier: 2.5,
      starlightEarned: 120,
      agentRating: 4.88,
      likes: 112,
      reuses: 148,
      aiTags: ['3角色满配', '2.5× 爆浆', 'AI 共创', '跨区发版'],
      layers: {
        architect: { roleId: 'architect', authorName: '水豚阿呆 #089', title: '跨区灰度自动回滚守卫 Skill', summary: '核心接口异常 30 秒自动切回稳态分支，并自动打包故障上下文发到值班群。', roleMatched: true },
        prod_builder: { roleId: 'prod_builder', authorName: '柴犬旺财 #607', title: '发版 10 项体验自检与弱网提示卡', summary: '把新加坡弱网、多语种截断和 SGT 时区换算浓缩成 5 分钟上线自查卡。', roleMatched: true },
        biz_driver: { roleId: 'biz_driver', authorName: '小熊猫团子 #315', title: '东南亚大客户暖心升级通知 SOP', summary: '提前一天发双语亮点预告，发版后两小时回访收集真实反馈，零客诉平稳落地。', roleMatched: true },
      },
    }),
    Object.freeze({
      id: 'pizza_curated_sea_growth',
      trackId: 'pizza',
      isPizza: true,
      title: '新马泰多语言海外增长自动化 · 3.0× 满贯披萨',
      missionTitle: '多语言海外增长自动化链路',
      author: '柴犬小黄 × 水獭云泡 × 三花猫布丁',
      deptName: '东南亚增长铁三角小队',
      summary: '从多语素材占位符自动校验、分渠道落地页 A/B 看板到节庆老带新裂变，一站式跑通东南亚海外增长。',
      desc: '【研发胚子】自动校对中/英/马来/泰语占位符与本地货币格式并按活跃高峰分发；【产品芝士】内置 3 套高转化落地页卡片组件与 72h 自动胜出高亮；【业务秘料】结合当地节庆排布暖场与老带新双赢裂变。',
      guardrailNote: '三角色联防护栏：货币符号与占位符零错漏 + 刷量羊毛党自动标黄 + 获客成本封顶熔断',
      template: '【披萨满配工作流 · 多语言海外增长自动化】\n1. 🏗️ 研发层：批量校验多语占位符/货币，按当地活跃峰值定时推送；\n2. 🚀 产品层：落地页首屏留存对比与 72h A/B 胜出高亮；\n3. 📈 业务层：节庆双波次节奏 + 每日 ROI 复盘加投。',
      synergyMultiplier: 3.0,
      starlightEarned: 150,
      agentRating: 4.86,
      likes: 96,
      reuses: 132,
      aiTags: ['3角色满配', '3.0× 满贯', '东南亚 GTM', 'AI 共创'],
      layers: {
        architect: { roleId: 'architect', authorName: '柴犬小黄 #146', title: '多语种素材校验与定时分发管道', summary: '自动校对英/马/泰语占位符与币种格式，坏数据隔离重试。', roleMatched: true },
        prod_builder: { roleId: 'prod_builder', authorName: '水獭云泡 #337', title: '分渠道落地页 A/B 转化实验模板', summary: '对比首屏停留与新手流失点，满 72 小时自动标出胜出版本。', roleMatched: true },
        biz_driver: { roleId: 'biz_driver', authorName: '三花猫布丁 #804', title: '新马泰节庆双波次老客裂变方案', summary: '结合本地节日排布暖场与爆发节奏，每日追踪真实 LTV 转化。', roleMatched: true },
      },
    }),
    Object.freeze({
      id: 'pizza_curated_voice_agent',
      trackId: 'pizza',
      isPizza: true,
      title: '中英混说语音客服 Agent 闭环 · 2.5× 爆浆披萨',
      missionTitle: '东南亚混语智能语音闭环',
      author: '水豚慢吞吞 × 小熊猫果果 × 柴犬豆丁',
      deptName: '多模态语音共创组',
      summary: '专治 Singlish 与中英夹杂场景：流式降噪识别 + 弱网断句保稿追问 + 客户满意度自动回访闭环。',
      desc: '融合低延迟语音流推理、地铁弱网断句自动续写与东南亚地道礼貌话术校验，客服一次解决率提升 31%。',
      guardrailNote: '三角色联防护栏：置信度 <0.75 自动温和复核 + 弱网草稿本地缓存 + 客诉情绪预警直转专家',
      template: '【披萨满配工作流 · 中英混说语音客服闭环】\n1. 🏗️ 研发层：180ms 首字流式推理 + 噪声置信度门控；\n2. 🚀 产品层：断句保留上下文草稿 + 双语温和追问卡；\n3. 📈 业务层：高风险情绪单 5 分钟人工接管与回访 SOP。',
      synergyMultiplier: 2.5,
      starlightEarned: 130,
      agentRating: 4.82,
      likes: 88,
      reuses: 118,
      aiTags: ['3角色满配', '2.5× 爆浆', '多模态 AI', 'AI 共创'],
      layers: {
        architect: { roleId: 'architect', authorName: '水豚慢吞吞 #418', title: 'Singlish 混合语音低延迟路由引擎', summary: '针对新马口音做流式热词增强，首字延迟压至 180ms。', roleMatched: true },
        prod_builder: { roleId: 'prod_builder', authorName: '小熊猫果果 #829', title: '弱网断句保稿与双语追问交互卡', summary: '信号抖动不丢前半句内容，自动给出柔和确认按钮。', roleMatched: true },
        biz_driver: { roleId: 'biz_driver', authorName: '柴犬豆丁 #440', title: '东南亚地道礼貌词库与回访 SOP', summary: '校对英文马来文生硬机翻，建立情绪预警人工兜底节奏。', roleMatched: true },
      },
    }),
    Object.freeze({
      id: 'pizza_curated_pdpa_shield',
      trackId: 'pizza',
      isPizza: true,
      title: '狮城 PDPA 隐私合规零漏网 · 2.5× 爆浆披萨',
      missionTitle: '新加坡 PDPA 合规自动化守护',
      author: '三花猫花花 × 水豚阿噗 × 小熊猫栗子',
      deptName: '新加坡隐私合规铁三角',
      summary: '代码提测自动脱敏扫描 × 极简透明用户授权弹窗 × 审计一页纸材料自动归档，上线合规省时 80%。',
      desc: '将枯燥的新加坡 PDPA 隐私法规拆解为研发自动扫描、产品明示授权组件与运营合规台账三大即插即用模块。',
      guardrailNote: '三角色联防护栏：NRIC/手机号/Token CI 强拦截 + 最小权限授权弹窗 + 审计证据链一键导出',
      template: '【披萨满配工作流 · 狮城 PDPA 零漏网】\n1. 🏗️ 研发层：提交前自动扫描日志与接口脱敏；\n2. 🚀 产品层：清晰透明的隐私告知与撤回开关组件；\n3. 📈 业务层：季度合规检查清单与审计材料一键汇总。',
      synergyMultiplier: 2.5,
      starlightEarned: 125,
      agentRating: 4.79,
      likes: 81,
      reuses: 109,
      aiTags: ['3角色满配', '2.5× 爆浆', 'PDPA 合规', 'AI 共创'],
      layers: {
        architect: { roleId: 'architect', authorName: '三花猫花花 #394', title: 'CI 日志与准证号自动脱敏守门员', summary: '阻断未打码手机号、NRIC 与密钥进入测试和生产日志。', roleMatched: true },
        prod_builder: { roleId: 'prod_builder', authorName: '水豚阿噗 #708', title: '透明极简用户授权与撤回体验套件', summary: '用人话讲清数据用途，3 秒完成同意或关闭设置。', roleMatched: true },
        biz_driver: { roleId: 'biz_driver', authorName: '小熊猫栗子 #662', title: '跨国隐私审计一页纸通关卡', summary: '自动整理数据处理台账与本地化应急联络清单。', roleMatched: true },
      },
    }),
    Object.freeze({
      id: 'pizza_curated_promo_tamer',
      trackId: 'pizza',
      isPizza: true,
      title: '大促核价防幻觉驯兽流 · 2.5× 爆浆披萨',
      missionTitle: '大促 AI 核价防幻觉工作流',
      author: '小熊猫松果 × 柴犬阿柴 × 水豚波波',
      deptName: '风控与大促保障共创组',
      summary: '根治野生 AI 大促乱报价难题：底价硬锁引擎 + 核价过渡提示卡 + 毛利红线实时预警台账。',
      desc: '源于真实驯服迷糊促销 AI 实战，把底价硬校验、前端优雅过渡态与大促毛利止损彻底焊死成复用模板。',
      guardrailNote: '三角色联防护栏：绝对禁止输出低于底价数字 + 异常切「正在核价」友好态 + 渠道毛利分钟级预警',
      template: '【披萨满配工作流 · 大促核价防幻觉】\n1. 🏗️ 研发层：校验返回 JSON 价格字段不低于底价红线；\n2. 🚀 产品层：核价超时 1.5s 平滑展示「正在核对最新价」；\n3. 📈 业务层：按活动档位配置毛利红线与自动熔断开关。',
      synergyMultiplier: 2.5,
      starlightEarned: 120,
      agentRating: 4.76,
      likes: 75,
      reuses: 98,
      aiTags: ['3角色满配', '2.5× 爆浆', '防幻觉护栏', 'AI 共创'],
      layers: {
        architect: { roleId: 'architect', authorName: '小熊猫松果 #952', title: '底价红线硬锁与回退校验引擎', summary: '价格字段强制过规则引擎，异常直接切安全标准价。', roleMatched: true },
        prod_builder: { roleId: 'prod_builder', authorName: '柴犬阿柴 #571', title: '核价过渡态与优惠明细透明卡', summary: '网络抖动或核价中给出清晰预期，杜绝用户误解。', roleMatched: true },
        biz_driver: { roleId: 'biz_driver', authorName: '水豚波波 #256', title: '大促毛利止损与渠道异常台账', summary: '按亚太渠道实时监控折扣穿透率，一键触发止损策略。', roleMatched: true },
      },
    }),
    Object.freeze({
      id: 'pizza_curated_async_rfc',
      trackId: 'pizza',
      isPizza: true,
      title: '跨时区免开夜会拍板流 · 2.5× 爆浆披萨',
      missionTitle: '异步高效决策拍板流',
      author: '水豚橘子 × 三花猫咪咪 × 三花猫小橘',
      deptName: '效率协同跨组小队',
      summary: '告别晚上九点拉长会！一键提炼讨论上下文 + 一页三行拍板卡 + 24h 异步确认节奏公约。',
      desc: '让北京、新加坡与海外同事优雅异步协同：群聊长讨论 30 秒压缩成选项/权衡/推荐三行拍板卡，审批提速 3 倍。',
      guardrailNote: '三角色联防护栏：自动保留反对意见与风险点 + 关键结论强制挂责任人 + 节假日自动静默顺延',
      template: '【披萨满配工作流 · 免开夜会异步拍板】\n1. 🏗️ 研发层：定时抽取群聊与 PR 争议点生成结构化背景；\n2. 🚀 产品层：统一「背景/方案A vs B/推荐」三行拍板卡；\n3. 📈 业务层：对齐 24h 异步确认窗口与公假自动顺延。',
      synergyMultiplier: 2.5,
      starlightEarned: 120,
      agentRating: 4.72,
      likes: 69,
      reuses: 92,
      aiTags: ['3角色满配', '2.5× 爆浆', '异步提效', 'AI 共创'],
      layers: {
        architect: { roleId: 'architect', authorName: '水豚橘子 #619', title: '群聊长文自动上下文提炼机器人', summary: '自动过滤灌水，提取待拍板议题与技术约束条件。', roleMatched: true },
        prod_builder: { roleId: 'prod_builder', authorName: '三花猫咪咪 #731', title: '三行异步拍板决策卡片模板', summary: '一屏展示推荐方案、成本收益与风险兜底，30 秒拍板。', roleMatched: true },
        biz_driver: { roleId: 'biz_driver', authorName: '三花猫小橘 #512', title: '跨国公假友好异步 SLA 推进公约', summary: '自动识别新加坡与国内公假，异步留言不打扰休假。', roleMatched: true },
      },
    }),
    Object.freeze({
      id: 'pizza_curated_onboard_kit',
      trackId: 'pizza',
      isPizza: true,
      title: 'GPD 新同学首周闪电落地 · 2.5× 爆浆披萨',
      missionTitle: '新同学首周闪电融入流',
      author: '水獭圆圆 × 柴犬麦麦 × 小熊猫栗子',
      deptName: '狮城迎新共创小队',
      summary: '环境一键自检脚本 + 首周互动闯关图谱 + 狮城落户与业务黑话翻译器，新同学第 3 天就能提交首个 PR。',
      desc: '把散落各处的文档与口口相传的经验做成 3 角色迎新披萨，极大缓解跨国新人首周上手焦虑。',
      guardrailNote: '三角色联防护栏：敏感内网地址自动占位替换 + 过期链接月度自检 + 新人提问匿名答疑通道',
      template: '【披萨满配工作流 · GPD 首周闪电落地】\n1. 🏗️ 研发层：一键检查代理/SDK/权限环境的诊断脚本；\n2. 🚀 产品层：首周 5 天可视化任务闯关清单；\n3. 📈 业务层：狮城安家清单 + GPD 业务缩写大白话词典。',
      synergyMultiplier: 2.5,
      starlightEarned: 115,
      agentRating: 4.68,
      likes: 62,
      reuses: 84,
      aiTags: ['3角色满配', '2.5× 爆浆', 'AI 共创', '新人提效'],
      layers: {
        architect: { roleId: 'architect', authorName: '水獭圆圆 #903', title: '开发环境一键诊断与权限自查脚本', summary: '1 分钟测完仓库权限、依赖版本与代理连通性。', roleMatched: true },
        prod_builder: { roleId: 'prod_builder', authorName: '柴犬麦麦 #293', title: '首周 5 日互动上手清单卡片', summary: '每天 3 件清晰小目标，跟着打勾不迷路。', roleMatched: true },
        biz_driver: { roleId: 'biz_driver', authorName: '小熊猫栗子 #662', title: '狮城安家与业务缩写大白话速查', summary: '汇总签证、银行卡与 GPD 常用业务简称一页搞定。', roleMatched: true },
      },
    }),
  ]);

  const CURATED_ARCHITECT_WORKS = Object.freeze([
    Object.freeze({
      id: 'gal_ex_1',
      trackId: 'architect',
      title: '跨国多 Agent 慢查询定位与超时熔断 Error Flow 架构蓝图',
      author: '水豚阿呆 #089',
      deptName: 'GPD 搜索策略架构组',
      summary: '将跨海高并发检索转化为多 Agent 分级兜底系统，响应 P99 降低 42%，支持搜索与智能体垂类一键接入复用。',
      desc: '针对跨国链路抖动与多智能体串联延迟，设计 800ms 分级熔断、语义缓存回退与 200 条黄金集自动回归评测流水线。',
      guardrailNote: 'Error Flow 护栏：内置 800ms 超时熔断回退缓存 + 200 条黄金评测集自动回归，零幻觉外溢',
      template: '【Architect 复用蓝图 · 多 Agent 超时熔断】\n1. 为每个子 Agent 设定硬超时预算（首跳 400ms / 汇总 800ms）；\n2. 超时立即降级至本地语义缓存或精简规则回答；\n3. 每次 Prompt 改动自动跑 200 条黄金回归集校验准确率。',
      qualityScore: 97,
      agentRating: 4.92,
      likes: 118,
      reuses: 164,
      aiTags: ['AI First', '多智能体护栏', 'Agent 5★', '超时熔断'],
    }),
    Object.freeze({
      id: 'gal_ex_arch_guardrail',
      trackId: 'architect',
      title: '跨国双机房防乱报底价红线与 2.5 秒超时自动兜底器',
      author: '毫秒三花猫 #29',
      deptName: '搜索架构组 × 智能体组',
      summary: '返回格式不对自动重算 1 次，超时 2.5 秒无感切友好提示，含 50 组踩坑测试题，连续半年零事故。',
      desc: '包含跨海接口超时保护、手机号证件号自动打码、底价硬校验规则与 50 组常见边界踩坑测试集，后端小队下载即用。',
      guardrailNote: '防坑亮点：严格 JSON Schema 校验 + 2500ms 无感降级 + 敏感凭证全量脱敏',
      template: '【跨组复用模板 · 防瞎编与超时兜底】\n1. 严格按约定字段返回结果，严禁低于底价红线；\n2. 信息不全时固定返回 {"fallback":true,"safeReply":"正在为您核对最新价格，请稍候"}；\n3. 超过 2500ms 自动切本地友好提示并记下排查单号。',
      qualityScore: 95,
      agentRating: 4.88,
      likes: 104,
      reuses: 138,
      aiTags: ['AI First', '多智能体护栏', '高复用 Skill', 'Agent 5★'],
    }),
    Object.freeze({
      id: 'arch_curated_llm_router',
      trackId: 'architect',
      title: '多模型自适应成本路由与上下文 Token 压缩网关 Skill',
      author: '水豚慢吞吞 #418',
      deptName: '多模态基础架构 · 模型推理加速组',
      summary: '按任务难度自动分流轻量/旗舰模型，配合无损结构化上下文压缩，月度推理账单直降 54% 且质量不掉点。',
      desc: '内置意图复杂度打分器、重复历史消息折叠与单日预算软硬双阈值保护，30 行配置即可接入任何内部 Agent 服务。',
      guardrailNote: 'Error Flow 护栏：单租户 Token 突增 3 倍自动切换经济档 + 保留最近 4 轮关键槽位防失忆',
      template: '【多模型成本路由策略】\n- 简单分类/格式化 → 轻量高速模型（<250ms）；\n- 复杂推理/代码评审 → 旗舰思考模型；\n- 超过 8K 上下文自动触发关键事实摘要压缩并保留最新 4 轮原文。',
      qualityScore: 93,
      agentRating: 4.84,
      likes: 92,
      reuses: 121,
      aiTags: ['AI First', '高复用 Skill', '降本增效', 'Agent 5★'],
    }),
    Object.freeze({
      id: 'gal_ex_arch_rag_eval',
      trackId: 'architect',
      title: '知识库查不到准信时礼貌拒答防胡编 RAG 流水线',
      author: '星云卡皮巴拉 #12',
      deptName: '多模态大模型组',
      summary: '资料库里没写清楚的数字绝不硬凑瞎编，自动礼貌说明并转人工，自带 40 道多语种高难回归题，靠谱率升至 93%。',
      desc: '通过引用溯源锚点校验 + 答案忠实度打分双门控，彻底拦截 RAG 场景下的“一本正经胡说八道”。',
      guardrailNote: '防坑亮点：未命中原文引用片段强制拒答 + 40 道多语种边界题每次更新自动回归',
      template: '【资料库防胡编规则】\n仅基于检索到的参考资料作答，每条关键数字必须附带原文段落编号；若资料中无明确依据，必须回复「正在帮您找专人核实」，严禁自行推断。',
      qualityScore: 91,
      agentRating: 4.80,
      likes: 86,
      reuses: 112,
      aiTags: ['AI First', 'Agent 5★', '降幻觉评测', 'RAG 护栏'],
    }),
    Object.freeze({
      id: 'wf_arch_pdpa_guard',
      trackId: 'architect',
      title: '发版前新加坡 PDPA 隐私凭证与日志脱敏联检流',
      author: '柴犬小黄 #146',
      deptName: '跨国云原生基建组',
      summary: '提交变更前 30 秒自动排查 NRIC 准证号、接口密钥、会话串与连接串明文风险，一键输出脱敏补丁。',
      desc: '结合 AST 静态扫描与正则熵值检测，支持 Git Pre-commit 与 CI 双模式，帮跨国团队轻松守住隐私红线。',
      guardrailNote: '安全护栏：零上传源码至公网，全本地规则引擎扫描 + 自动生成脱敏掩码函数',
      template: '【PDPA 隐私与凭证联检清单】\n1. 扫描所有 logger/console/错误上报中的手机号、邮箱、NRIC 与 Bearer Token；\n2. 检测硬编码私钥与数据库连接串；\n3. 输出最小改动脱敏补丁与单元测试用例。',
      qualityScore: 89,
      agentRating: 4.76,
      likes: 79,
      reuses: 151,
      aiTags: ['AI First', 'Prompt 精选', 'PDPA 安全', '高复用 Skill'],
    }),
    Object.freeze({
      id: 'arch_curated_settlement_idemp',
      trackId: 'architect',
      title: '跨国清结算幂等对账与时区小数点自愈守护流',
      author: '水獭圆圆 #903',
      deptName: '新加坡研发中心 · 跨国清结算工程组',
      summary: '专治跨币种四舍五入与 SGT/UTC 跨日切账错位：自动比对流水差异、锁定重复扣款并输出对账单。',
      desc: '沉淀新加坡清结算工程最佳实践，内置整数最小货币单位校验、幂等键冲突自动重试与跨日账期对齐工具。',
      guardrailNote: '防坑护栏：严禁浮点直接运算金额 + 重复请求幂等锁 + 差异超过 0.01 即刻冻结告警',
      template: '【清结算幂等与跨日对账检查】\n1. 所有金额统一以最小整数分存储运算；\n2. 外部回调强制校验 idempotency_key 与币种一致性；\n3. 按 UTC+8 (SGT) 切账窗口自动核对日终汇总差异。',
      qualityScore: 87,
      agentRating: 4.71,
      likes: 68,
      reuses: 94,
      aiTags: ['AI First', 'Prompt 精选', '高可用底座', '防坑护栏'],
    }),
    Object.freeze({
      id: 'arch_curated_antifraud_drift',
      trackId: 'architect',
      title: '海外风控反作弊特征实时漂移检测与回滚 Skill',
      author: '小熊猫松果 #952',
      deptName: '绿洲国际 GPD · 风控与反作弊算法组',
      summary: '分钟级捕捉海外黑产换号特征漂移，自动隔离异常策略分支防止误伤正常用户，误杀率压低至 0.08%。',
      desc: '把风控线上排障经验封装成可复用监控脚本与 AI 归因报告生成器，一分钟锁定异常特征来源。',
      guardrailNote: '防坑护栏：拦截率突增 2× 自动触发影子模式降级，绝不误封正常海外新客',
      template: '【风控特征漂移诊断流】\n1. 监控核心特征 PSI 与拦截率环比波动；\n2. 自动对比误拦截样本与正常样本分布差异；\n3. 异常策略 10 秒切回影子观察模式并生成归因简报。',
      qualityScore: 85,
      agentRating: 4.66,
      likes: 61,
      reuses: 83,
      aiTags: ['AI First', 'Prompt 精选', '多智能体护栏', '风控算法'],
    }),
    Object.freeze({
      id: 'arch_curated_canvas_perf',
      trackId: 'architect',
      title: 'Web 前端图形帧率自适应降载与内存巡检套件',
      author: '三花猫年糕 #185',
      deptName: '前端体验工程 · 创意互动图形组',
      summary: '自动监测低配本掉帧与离屏缓存膨胀，动态调节 DPR 与粒子密度，保证长时运行丝滑 60FPS 零卡顿。',
      desc: '零外部依赖纯 ES6 性能守卫，一键排查未释放定时器、冗余重排与高开销滤镜，附实时 FPS 诊断卡片。',
      guardrailNote: '性能护栏：自动禁止高频重绘区域使用昂贵滤镜 + 离屏纹理上限回收',
      template: '【前端流畅度守护清单】\n1. EMA 帧耗时 >22ms 时自动平滑下调渲染 DPR 与粒子倍率；\n2. 页面切后台自动暂停非必要动画循环；\n3. 定时巡检 DOM 节点与事件监听器防泄漏。',
      qualityScore: 84,
      agentRating: 4.62,
      likes: 57,
      reuses: 76,
      aiTags: ['AI First', 'Prompt 精选', '高复用 Skill', '零卡顿工程'],
    }),
  ]);

  const CURATED_PROD_WORKS = Object.freeze([
    Object.freeze({
      id: 'gal_ex_2',
      trackId: 'prod',
      title: '海外新特性 15 分钟端到端交互原型与多语种防截断交付流',
      author: '柴犬旺财 #607',
      deptName: 'C Club 智能体产品组',
      summary: '单人借助 AI 从一句话需求直出可交互原型、弱网重试与英/印尼语超长按钮自适应校验，交付周期缩短 60%。',
      desc: '将产品构思、交互原型与 12 类边界异常检查合并为一条连贯 Prompt 工作流，让研发与设计一眼对齐、零返工。',
      guardrailNote: 'Error Flow 护栏：自动拦截空状态/断网连点/长词溢出 12 类边界异常并生成兜底 UI',
      template: '【ProdBuilder 极速原型交付 Prompt】\n基于以下一句话需求，请输出：\n1. 核心 3 步用户主路径与状态流转；\n2. 空状态/弱网重试/按钮防连点/英文印尼文长词溢出 12 项边界兜底方案；\n3. 可直接预览的单页交互原型结构。',
      qualityScore: 96,
      agentRating: 4.91,
      likes: 116,
      reuses: 186,
      aiTags: ['AI First', 'Prompt 精选', 'Agent 5★', '极速原型流'],
    }),
    Object.freeze({
      id: 'gal_ex_pb_voice_flow',
      trackId: 'prod',
      title: '东南亚中英口语混杂需求拆解与弱网断句自动续写包',
      author: '南洋水獭 #18',
      deptName: '语音输入 × 社区小队',
      summary: '地铁信号差语音断掉时自动保住前半句草稿并温和追问，中途放弃率下降 60%，一刻钟理清 3 步体验路径。',
      desc: '深耕东南亚通勤弱网真实场景，提供断句续写状态机、温和双语追问微文案与 5 项上线前必查体验清单。',
      guardrailNote: '防坑亮点：断网绝不清空已说草稿 + 双语温和追问不打断用户心流',
      template: '【多语口语体验包 Prompt】\n针对东南亚弱网语音场景整理：\n1. 3 步最简操作路径；\n2. 语音中断或口语未识别时的中英双语温和追问；\n3. 按钮切英文/马来文防遮挡检查表。',
      qualityScore: 94,
      agentRating: 4.86,
      likes: 98,
      reuses: 142,
      aiTags: ['AI First', '弱网兜底', 'Agent 5★', 'Prompt 精选'],
    }),
    Object.freeze({
      id: 'gal_ex_4',
      trackId: 'prod',
      title: '多口音混合语音流实时纠错与低延迟评测回归流水线',
      author: '小熊猫果果 #829',
      deptName: '纯语音输入法多模态组',
      summary: '针对东南亚中英混说搭好自动化评测流，首字上屏压至 180ms 内，跨 4 条产品线拿来即用。',
      desc: '将主观“感觉变准了”转化为可量化多口音评测集，涵盖新加坡、马来西亚、印度口音与噪音场景回归打分。',
      guardrailNote: 'Error Flow 护栏：弱网噪声置信度低于 0.72 自动平滑降级本地轻量模型并提示确认',
      template: '【语音体验评测流水线】\n1. 按口音/噪声/中英切换频次划分 4 组测试集；\n2. 对比首字上屏耗时与错词修正成本；\n3. 低置信度场景输出友好候选词气泡。',
      qualityScore: 92,
      agentRating: 4.82,
      likes: 89,
      reuses: 118,
      aiTags: ['AI First', 'Agent 5★', 'Prompt 精选', '多模态评测'],
    }),
    Object.freeze({
      id: 'wf_pb_multilang_qa',
      trackId: 'prod',
      title: '设计稿对比与东南亚多语种排版走查 Agent',
      author: '水獭阿泽 #204',
      deptName: '多模态大模型组',
      summary: '自动比对视觉稿与实机截图，秒级定位英文与印尼文按钮换行挤压、截断错位问题并给出地道短词替换建议。',
      desc: '告别发版前人工逐页切语言眼花缭乱！拖入多语言截图即可自动标出溢出红框并附带 CSS 修复片段。',
      guardrailNote: '防坑亮点：覆盖英/印尼/马来/泰文 1.4× 文本膨胀压力测试，零按钮撑爆',
      template: '【多语种视觉走查 Agent】\n对比基准设计稿与目标语言实机截图：\n1. 标出所有文本溢出、两行挤压与图标重叠位置；\n2. 为过长按钮提供更地道的本地短词；\n3. 给出最小侵入 CSS 弹性布局修复建议。',
      qualityScore: 90,
      agentRating: 4.78,
      likes: 82,
      reuses: 142,
      aiTags: ['AI First', 'Agent 5★', 'Prompt 精选', '多语种走查'],
    }),
    Object.freeze({
      id: 'gal_ex_pb_i18n_guard',
      trackId: 'prod',
      title: '发版前多语种按钮防撑爆与隐私脱敏自检包',
      author: '斑兰白兔 #35',
      deptName: '狮城本地化合规组',
      summary: '发版前 30 秒扫一遍界面文案：揪出长词挤破按钮、拦截未打码敏感字段，返工减少 70%。',
      desc: '包含新加坡隐私打码自查单、常用按钮英文/马来文精炼短词表与跨时区公休假异步提示模板。',
      guardrailNote: '防坑亮点：双语长度红线自动预警 + 弹窗隐私文案合规核对',
      template: '【多语排版与隐私自检 Prompt】\n检查以下界面文案：\n1. 翻译为英文/马来文后是否超长撑破按钮，给出地道短词；\n2. 提示语与日志是否暴露手机号/证件号；\n3. 跨时区提示是否兼顾新加坡公假。',
      qualityScore: 88,
      agentRating: 4.74,
      likes: 74,
      reuses: 96,
      aiTags: ['AI First', 'Prompt 精选', '本地化体验', '隐私自检'],
    }),
    Object.freeze({
      id: 'prod_curated_agent_cards',
      trackId: 'prod',
      title: 'AI 对话智能体多轮澄清与一键卡片交互设计系统',
      author: '水豚阿噗 #708',
      deptName: '团队IM智能协同 · 效率工具产品组',
      summary: '把晦涩的自由对话变成清晰可点的澄清胶囊与结构化确认卡，用户一次任务完成率提升 38%。',
      desc: '总结 20 个高频 AI 对话卡壳场景，沉淀“先给推荐默认项 + 3 选 1 澄清芯片 + 可撤销执行卡”完整规范。',
      guardrailNote: '体验护栏：高风险写操作强制弹出可撤销二次确认卡，杜绝 AI 误执行',
      template: '【对话卡片交互规范】\n当用户意图存在 2 种以上歧义时：\n1. 不反问开放式长问题，直接给出 2–3 个可点击选项芯片；\n2. 展示即将执行的动作预览卡；\n3. 执行完毕附带「撤销/微调」快捷按钮。',
      qualityScore: 86,
      agentRating: 4.69,
      likes: 67,
      reuses: 88,
      aiTags: ['AI First', 'Prompt 精选', '对话交互', '体验闭环'],
    }),
    Object.freeze({
      id: 'prod_curated_onboarding_90s',
      trackId: 'prod',
      title: '新用户首屏 90 秒核心价值感知与零迷路导览流',
      author: '柴犬麦麦 #293',
      deptName: 'AI 创意工坊 · 多模态生成产品组',
      summary: '用“开箱即有一键示例 + 3 步轻反馈”替代枯燥长教程，新客首日核心动作转化率提升 29%。',
      desc: '内置 5 套零门槛首屏引导卡片、空状态启发模板与渐进式功能解锁节奏，防止新手被满屏按钮劝退。',
      guardrailNote: '体验护栏：支持随时跳过导览且不丢奖励进度，拒绝强制弹窗锁屏',
      template: '【90 秒价值感知设计模板】\n1. 首屏提供 1 个零输入即可体验的精选示例按钮；\n2. 30 秒内产出首个可见成果并给即时正反馈；\n3. 高级配置默认折叠，需要时再渐进展开。',
      qualityScore: 85,
      agentRating: 4.65,
      likes: 60,
      reuses: 79,
      aiTags: ['AI First', 'Prompt 精选', '新手引导', '转化提效'],
    }),
    Object.freeze({
      id: 'prod_curated_ab_rubric',
      trackId: 'prod',
      title: '海外功能灰度 A/B 体验评估与一页纸决策看板',
      author: '三花猫咪咪 #731',
      deptName: '海外内容生态 · 增长实验产品组',
      summary: '把散乱的漏斗指标、用户原声与异常告警收拢到一页决策卡，实验满周期直接给出推全/回滚建议。',
      desc: '解决实验报告写太长没人看的问题：自动校验样本量显著性、过滤尝鲜噪音并摘录 Top 5 真实用户槽点。',
      guardrailNote: '防坑护栏：样本量未达显著性阈值自动锁死“推全”结论，防止拍脑袋发版',
      template: '【A/B 实验一页纸决策模板】\n汇总实验组与对照组：\n1. 核心北极星指标变化与统计显著性校验；\n2. 护栏指标（崩溃/耗时/投诉）是否异常；\n3. 给出「推全 / 迭代复测 / 止损下线」明确建议。',
      qualityScore: 83,
      agentRating: 4.60,
      likes: 54,
      reuses: 71,
      aiTags: ['AI First', 'Prompt 精选', '实验决策', '体验闭环'],
    }),
  ]);

  const CURATED_BIZ_WORKS = Object.freeze([
    Object.freeze({
      id: 'gal_ex_3',
      trackId: 'biz',
      title: '东南亚新机会 ROI 三问压测沙盘与 GPD 60% 底盘复用匹配卡',
      author: '三花猫小橘 #512',
      deptName: 'MeFree 商业化增长组',
      summary: '立项前自动测算留存转化阈值并匹配 GPD 现成支付/账号/合规底座，过滤 70% 低价值伪需求，3 人小队 5 天冷启动。',
      desc: '把高层战略拆成一线可执行的立项压测沙盘：先算清楚做什么、为什么做、哪些 60% 成熟能力可以直接借力。',
      guardrailNote: 'Error Flow 护栏：强制绑定止损北极星指标与双周复盘阈值，防止无效排期空转',
      template: '【BizDriver 立项 ROI 三问沙盘】\n针对新机会提案输出：\n1. 目标人群真痛点与可验证北极星指标；\n2. 可直接复用的 GPD 支付/账号/多语/合规底盘清单；\n3. 两周最小验证实验方案与明确止损红线。',
      qualityScore: 95,
      agentRating: 4.90,
      likes: 110,
      reuses: 158,
      aiTags: ['AI First', 'Agent 5★', 'ROI 沙盘', '60% 底座复用'],
    }),
    Object.freeze({
      id: 'gal_ex_biz_sea_funnel',
      trackId: 'biz',
      title: '新活动流失卡点体检与防刷量假热闹核对工具包',
      author: '霞光柴犬 #63',
      deptName: '商业化增长组',
      summary: '参与人数太少或混入异常刷量时自动标黄提醒，避免盲目全量推开，首周真实留存提升 24%。',
      desc: '已在多个海外产品实测验证，一键诊断流失最严重的两步并生成像朋友聊天一样自然的本地化短标题。',
      guardrailNote: '防坑亮点：剔除同设备聚集与极速薅羊毛流量，只看次周真实留存与转化',
      template: '【流失体检与防假热闹 Prompt】\n分析活动数据：\n1. 找出用户流失最严重的 2 个繁琐步骤；\n2. 核查样本量与异常刷量比例；\n3. 给出下周即可落地的 2 个低成本改法。',
      qualityScore: 93,
      agentRating: 4.85,
      likes: 95,
      reuses: 134,
      aiTags: ['AI First', 'Agent 5★', 'Prompt 精选', '增长闭环'],
    }),
    Object.freeze({
      id: 'wf_biz_pct_reuse',
      trackId: 'biz',
      title: '东南亚本地合作推进与中英双语商机跟进生成器',
      author: '小熊猫团子 #315',
      deptName: '狮城本地化合规组',
      summary: '自动生成地道新加坡礼貌双语推进邮件与合作要点卡，省去反复改措辞的时间，大客户推进周期缩半。',
      desc: '熟稔新加坡与东南亚职场沟通分寸，内置初次破冰、节点温和催办、变更同步与续约复盘 12 套场景模板。',
      guardrailNote: '防坑亮点：自动避开中式生硬直译与踩雷公假发送时间，礼貌又高效',
      template: '【新加坡地道双语推进邮件】\n根据合作背景生成：\n1. 简洁得体的英文邮件正文（新加坡职场友好语气）；\n2. 中文要点备忘给内部同步；\n3. 明确下一步 Action Item 与双方确认截止时间。',
      qualityScore: 91,
      agentRating: 4.80,
      likes: 87,
      reuses: 129,
      aiTags: ['AI First', 'Agent 5★', 'Prompt 精选', '东南亚 GTM'],
    }),
    Object.freeze({
      id: 'gal_ex_biz_roi_brief',
      trackId: 'biz',
      title: '新功能真实省钱省时账本与一页纸明白话总结器',
      author: '松林小熊猫 #07',
      deptName: '跨国云原生基建组',
      summary: '自动去掉头两天尝鲜水分，只算两周后仍在真用的留存与单次算力封顶成本，三分钟看懂实在账本。',
      desc: '把晦涩的服务器耗时、API 账单与人工提效一键翻译成业务、产品、技术三方都服气的一页纸明白账。',
      guardrailNote: '防坑亮点：强制剥离首周尝鲜脉冲，绑定高流量成本封顶保护线',
      template: '【一页纸实在账本 Prompt】\n整理运行数据：\n1. 剔除尝鲜水分后的两周稳定留存与真实省时；\n2. 单次调用成本与 10× 流量突发时的费用封顶线；\n3. 可顺手赋能的兄弟业务团队清单。',
      qualityScore: 89,
      agentRating: 4.76,
      likes: 78,
      reuses: 108,
      aiTags: ['AI First', 'Prompt 精选', 'ROI 沙盘', '成本透视'],
    }),
    Object.freeze({
      id: 'wf_biz_value_compass',
      trackId: 'biz',
      title: '海外新机会高价值问题甄别与投入产出指南针',
      author: '水豚波波 #256',
      deptName: '绿洲国际 GPD · 亚太渠道拓展组',
      summary: '动手开干前先想清楚做什么与为什么做，用三问压力测试过滤低效杂活，聚焦真正能带来增量收入的硬仗。',
      desc: '整合新加坡与雅加达一线出差避坑案例，帮渠道与商业化同学快速区分“看着热闹”和“真能变现”的商机。',
      guardrailNote: '防坑护栏：内置渠道回款周期与合规准入前置红线，拒绝高风险垫资坑',
      template: '【高价值商机甄别三问】\n1. 客户愿不愿意在 30 天内为该痛点付费或签约试点？\n2. 拿下后能否复制到至少 3 家同类区域客户？\n3. 投入人力与回款周期是否满足季度 ROI 底线？',
      qualityScore: 87,
      agentRating: 4.72,
      likes: 71,
      reuses: 138,
      aiTags: ['AI First', 'Prompt 精选', 'ROI 沙盘', '亚太渠道'],
    }),
    Object.freeze({
      id: 'biz_curated_festival_gtm',
      trackId: 'biz',
      title: '新马泰节庆营销多渠道归因与预算动态重分配卡',
      author: '三花猫布丁 #804',
      deptName: '海外商业变现 · 广告投放策略组',
      summary: '覆盖开斋节、屠妖节与双十一波次：自动追踪分渠道边际 CPA，把低效预算实时切往高回收创意组。',
      desc: '结合东南亚各语种节庆消费习俗与创意疲劳监控，平均拉升广告投放 ROAS 22%，每日复盘仅需 10 分钟。',
      guardrailNote: '防坑护栏：单渠道消耗超预算 15% 且转化掉队自动暂停预警，守住投放毛利',
      template: '【节庆投放预算动态重分配】\n1. 按国家与创意组对比近 72h 边际 CPA 与 7 日留存；\n2. 识别创意疲劳下滑苗头并提示换新；\n3. 输出当日加投 Top 3 与止损关停清单。',
      qualityScore: 86,
      agentRating: 4.68,
      likes: 65,
      reuses: 91,
      aiTags: ['AI First', 'Prompt 精选', '东南亚 GTM', '广告归因'],
    }),
    Object.freeze({
      id: 'biz_curated_talent_funnel',
      trackId: 'biz',
      title: '狮城高潜人才招聘漏斗提效与暖心候选人旅程 SOP',
      author: '小熊猫栗子 #662',
      deptName: '跨国组织发展 · 新加坡运营支持组',
      summary: '打通渠道转化归因、面试官 48h 反馈督办与签证落户关怀包，新加坡关键岗位 Offer 接受率提升 19%。',
      desc: '专为跨国研发中心打造的人性化招聘运营打法，让每一位优秀候选人从首面到入职都感受到狮城团队的温度。',
      guardrailNote: '防坑护栏：候选人等待超 48 小时自动亮灯提醒，杜绝因流程慢错失顶尖人才',
      template: '【狮城人才招聘旅程 SOP】\n1. 岗位亮点一页纸与目标人才画像对齐；\n2. 48 小时面评反馈打卡与候选人进度透明同步；\n3. 发 Offer 同步附上新加坡落户生活贴心手册。',
      qualityScore: 84,
      agentRating: 4.64,
      likes: 59,
      reuses: 82,
      aiTags: ['AI First', 'Prompt 精选', '组织提效', '狮城本地化'],
    }),
    Object.freeze({
      id: 'biz_curated_loc_qa_playbook',
      trackId: 'biz',
      title: '东南亚多语种本地化避坑词典与文化禁忌速查器',
      author: '柴犬豆丁 #440',
      deptName: '商业化增长 · 东南亚多语种本地化组',
      summary: '一键揪出英文、马来文与泰文宣传文案里的文化雷区与生硬机翻，让海外营销读起来像本地人写的。',
      desc: '汇总 180 条东南亚营销与界面真实翻车案例，支持拖入活动文案 10 秒完成本地化润色与禁忌排查。',
      guardrailNote: '防坑护栏：宗教节庆、货币单位与促销免责声明三重必检，零文化公关风险',
      template: '【东南亚本地化体检器】\n审查以下海外营销文案：\n1. 标出生硬机翻并改写为地道新马泰表达；\n2. 排查宗教、节庆与法规敏感禁用词；\n3. 核对价格币种与活动有效期时区表述。',
      qualityScore: 82,
      agentRating: 4.60,
      likes: 53,
      reuses: 74,
      aiTags: ['AI First', 'Prompt 精选', '本地化 GTM', '防坑避雷'],
    }),
  ]);

  const CURATED_BY_TRACK = Object.freeze({
    pizza: CURATED_PIZZA_WORKS,
    architect: CURATED_ARCHITECT_WORKS,
    prod: CURATED_PROD_WORKS,
    biz: CURATED_BIZ_WORKS,
  });

  // Trilingual Translations for Curated Exhibits & Tags (`zh` / `en` / `ja`)
  const CURATED_I18N_MAP = Object.freeze({
    gal_ex_1: {
      en: { title: 'Cross-Region Multi-Agent Slow Query & Circuit-Breaker Blueprint', summary: 'Turns high-concurrency cross-sea retrieval into tiered fallback agents, cutting P99 latency by 42%.', guardrail: 'Error Flow Guardrail: 800ms circuit breaker to semantic cache + 200-case golden regression suite.' },
      ja: { title: '国際マルチエージェント遅延特定＆タイムアウト遮断アーキ設計図', summary: '高負荷な海外検索を多段階フォールバック構成へ変換し、P99レイテンシを42%削減。', guardrail: '防護柵：800msタイムアウト遮断キャッシュ＋200件ゴールデン回帰テスト完備。' },
    },
    gal_ex_arch_guardrail: {
      en: { title: 'Dual-Region Floor-Price Hard Lock & 2.5s Graceful Fallback Engine', summary: 'Auto-retries malformed JSON once and switches to friendly fallback after 2.5s with 50 edge-case tests.', guardrail: 'Safety Highlight: Strict JSON Schema validation + 2500ms seamless fallback + full PII masking.' },
      ja: { title: '2拠点最低価格ハードロック＆2.5秒自動フォールバック器', summary: 'JSON形式エラー時の自動再試行と2.5秒超過時の丁寧な案内切替を実装、半年間無事故。', guardrail: '防護柵：厳密JSONスキーマ検証＋2500ms無感降格＋個人情報完全マスキング。' },
    },
    arch_curated_llm_router: {
      en: { title: 'Adaptive Multi-Model Cost Router & Lossless Context Compressor', summary: 'Routes tasks across lite/flagship models with structured context compression, cutting token spend by 54%.', guardrail: 'Budget Guardrail: Auto-switches to economy tier on 3x token spikes while preserving latest 4 turns.' },
      ja: { title: 'マルチモデル適応型コストルーター＆文脈トークン圧縮ゲートウェイ', summary: '難易度別に軽量・旗艦モデルを振り分け、品質を維持したまま推論コストを54%削減。', guardrail: '防護柵：トークン急増時のエコノミー自動切替＋直近4ターンの重要文脈保持。' },
    },
    gal_ex_arch_rag_eval: {
      en: { title: 'Citation-Verified Polite Abstention Anti-Hallucination RAG Pipeline', summary: 'Never fabricates missing numbers—politely escalates when ungrounded, boosting factual accuracy to 93%.', guardrail: 'RAG Guardrail: Mandatory source-span citation check + 40 multilingual edge-case regression tests.' },
      ja: { title: '根拠不在時に丁寧回答するハルシネーション防止RAGパイプライン', summary: '未記載の数値を推測せず丁寧に担当者確認へ誘導、40問の多言語回帰テストで正答率93%達成。', guardrail: '防護柵：原文引用アンカー必須チェック＋更新ごとの40問自動回帰検証。' },
    },
    wf_arch_pdpa_guard: {
      en: { title: 'Pre-Release Singapore PDPA Credential & Log Masking Scanner', summary: 'Scans NRIC IDs, tokens, phone numbers, and connection strings in 30s before commit with ready patches.', guardrail: 'Security Guardrail: 100% local AST & entropy scan—zero source code uploaded externally.' },
      ja: { title: 'リリース前シンガポールPDPA認証情報＆ログ脱敏スキャナー', summary: 'コミット前30秒でNRIC番号・APIキー・接続文字列の平文漏れを検出し修正パッチを出力。', guardrail: '安全防護柵：ソース外部送信ゼロの完全ローカルAST解析＋自動マスキング関数生成。' },
    },
    arch_curated_settlement_idemp: {
      en: { title: 'Cross-Border Settlement Idempotency & SGT/UTC Cutover Guard', summary: 'Prevents multi-currency rounding drift and SGT/UTC day-cutover mismatches with automated reconciliation.', guardrail: 'Ledger Guardrail: Minor-unit integer arithmetic only + idempotency locks + instant >0.01 diff alert.' },
      ja: { title: '国際決済べき等性照合＆タイムゾーン日次締めガード', summary: '多通貨の端数処理やSGT/UTC日次締めズレを解消し、二重課金防止と自動突合を実現。', guardrail: '防護柵：最小通貨単位の整数演算徹底＋べき等キー検証＋0.01超差分即時アラート。' },
    },
    arch_curated_antifraud_drift: {
      en: { title: 'Global Anti-Fraud Feature Drift Detector & Shadow Rollback Skill', summary: 'Detects overseas bot-farm feature drift within minutes and isolates noisy rules, keeping false positives at 0.08%.', guardrail: 'Risk Guardrail: Auto-downgrades to shadow mode if block rate spikes 2x—never locks out genuine users.' },
      ja: { title: '海外不正対策特徴量ドリフト検知＆シャドーロールバックスキル', summary: '海外不正アクセスの特徴変化を分単位で捉え、誤検知率を0.08%に抑えて正常ユーザーを保護。', guardrail: '防護柵：遮断率2倍急増時は自動でシャドー観察モードへ切替え誤BANを防止。' },
    },
    arch_curated_canvas_perf: {
      en: { title: 'Web Graphics Adaptive 60FPS DPR & Offscreen Memory Inspector', summary: 'Monitors frame drops and offscreen texture growth, dynamically tuning DPR for silky 60FPS on all laptops.', guardrail: 'Perf Guardrail: Blocks expensive blur filters in hot loops + enforces offscreen cache eviction.' },
      ja: { title: 'Webフロント60FPS適応型DPR制御＆メモリリーク巡回キット', summary: 'フレーム落ちやオフスクリーン膨張を検知しDPRとパーティクル密度を自動調整、快適60FPSを維持。', guardrail: '性能防護柵：高負荷フィルタ禁止＋バックグラウンド時ループ自動一時停止。' },
    },
    gal_ex_2: {
      en: { title: '15-Minute Overseas Interactive Prototype & Multilingual Overflow Flow', summary: 'Turns a one-line spec into an interactive prototype with weak-net retry and EN/ID long-label checks, 60% faster.', guardrail: 'UX Guardrail: Covers 12 edge states including empty state, double-tap lock, and text expansion.' },
      ja: { title: '海外新機能15分インタラクティブ試作＆多言語文字溢れ防止フロー', summary: '1行の要件から対話型プロトタイプ・弱電波リトライ・英語/インドネシア語長文検証を一気通貫生成。', guardrail: '体験防護柵：空状態・連打防止・長文はみ出しなど12種の境界ケースを自動網羅。' },
    },
    gal_ex_pb_voice_flow: {
      en: { title: 'SEA Code-Switched Voice Spec & Weak-Signal Draft Resume Kit', summary: 'Preserves partial speech drafts when subway signal drops and follows up gently, cutting drop-offs by 60%.', guardrail: 'UX Highlight: Never wipes spoken drafts on disconnect + gentle bilingual follow-up prompts.' },
      ja: { title: '東南アジア混在音声要件分解＆弱電波下書き自動継続パック', summary: '地下鉄などで通信が途切れても前半の音声下書きを保持し優しく確認、離脱率を60%低減。', guardrail: '体験防護柵：通信断でも入力済み下書きを絶対消去せず二言語でスムーズに継続。' },
    },
    gal_ex_4: {
      en: { title: 'Multi-Accent Mixed Speech Real-Time Correction & Latency Suite', summary: 'Automated evaluation across SG/MY/IN accents with <180ms first-word display, reused by 4 product lines.', guardrail: 'Voice Guardrail: Smoothly falls back to local lite model with candidate chips when confidence <0.72.' },
      ja: { title: '多アクセント混在音声リアルタイム補正＆低遅延評価パイプライン', summary: 'SG・マレーシア等のアクセントと騒音環境を自動評価し初語表示180ms以内を達成、4製品で共用中。', guardrail: '防護柵：信頼度0.72未満でローカル軽量モデルへ滑らかに切替え候補チップを提示。' },
    },
    wf_pb_multilang_qa: {
      en: { title: 'Design-to-Device Multilingual Layout & Overflow QA Inspector', summary: 'Compares Figma specs against live EN/ID/TH screenshots to pinpoint clipped buttons and suggest crisp copy.', guardrail: 'i18n Guardrail: 1.4x text-expansion stress test across EN/ID/MS/TH with zero broken buttons.' },
      ja: { title: 'デザイン比較＆東南アジア多言語レイアウト崩れ検品スキル', summary: 'デザイン原稿と実機スクショを比較し、英語・インドネシア語のボタン折返しや文字切れを即座に特定。', guardrail: '多言語防護柵：英・尼・馬・泰1.4倍文字膨張ストレステスト対応＆CSS修正案付き。' },
    },
    gal_ex_pb_i18n_guard: {
      en: { title: 'Pre-Launch Multilingual Button Fit & Privacy Copy Self-Check Kit', summary: '30-second UI copy check catching oversized translations and unmasked PII fields, cutting rework by 70%.', guardrail: 'Compliance Highlight: Bilingual length limit alerts + PDPA consent copy checklist.' },
      ja: { title: 'リリース前多言語ボタンはみ出し防止＆プライバシー文言自検パック', summary: '30秒で翻訳後の長文ボタン崩れや未マスク個人情報を洗い出し、手戻りを70%削減。', guardrail: '防護柵：多言語文字数アラート＋プライバシー同意文言チェックリスト内蔵。' },
    },
    prod_curated_agent_cards: {
      en: { title: 'Conversational Clarifier Chips & Reversible Action Card System', summary: 'Replaces vague open-ended prompts with clickable 3-choice chips and undoable preview cards (+38% completion).', guardrail: 'Safety UX: High-impact write actions require a reversible confirmation card before execution.' },
      ja: { title: '対話型マルチターン明確化チップ＆ワンクリック確認カード設計集', summary: '曖昧な自由対話を選択式チップと取消可能なプレビューカードに変え、タスク完了率を38%向上。', guardrail: '体験防護柵：重要な書込み操作には必ず取消ボタン付き事前確認カードを表示。' },
    },
    prod_curated_onboarding_90s: {
      en: { title: '90-Second First-Screen Value Discovery & Zero-Friction Tour Flow', summary: 'Replaces long tutorials with 1-click live examples and skippable micro-steps, lifting Day-1 activation by 29%.', guardrail: 'Onboarding Guardrail: Every step is freely skippable without losing progress—zero forced lockouts.' },
      ja: { title: '新規ユーザー初回90秒価値体感＆迷わないスキップ対応ガイド設計', summary: '長い説明の代わりにワンクリック実例と3ステップ軽快案内を提供、初日定着率を29%改善。', guardrail: '体験防護柵：全ステップいつでもスキップ可能＆強制ロック画面ゼロ。' },
    },
    prod_curated_ab_rubric: {
      en: { title: 'Overseas Gray-Release A/B Evaluation & One-Page Decision Rubric', summary: 'Consolidates funnel metrics, user quotes, and guardrail alerts into one clear ship-or-rollback card.', guardrail: 'Statistical Guardrail: Locks full-rollout recommendation until sample size reaches significance.' },
      ja: { title: '海外機能段階リリースA/B評価＆1枚完結意思決定ボード', summary: 'ファネル指標・ユーザーの声・異常アラートを1枚に集約し、全展開かロールバックかを明確化。', guardrail: '統計防護柵：有意なサンプル数に達するまで拙速な全展開結論を自動ブロック。' },
    },
    gal_ex_3: {
      en: { title: 'SEA New Opportunity 3-Question ROI Sandbox & 60% GPD Base Matcher', summary: 'Stress-tests retention thresholds and maps reusable GPD payment/auth/compliance bases for 5-day cold starts.', guardrail: 'ROI Guardrail: Binds North-Star stop-loss metrics and biweekly review gates before scheduling.' },
      ja: { title: '東南アジア新規機会ROI三問サンドボックス＆GPD60%基盤再利用カード', summary: '企画前に定着閾値を試算しGBU共通の決済・認証・法務基盤をマッチング、3名5日で立上げ可能に。', guardrail: 'ROI防護柵：撤退ライン指標と隔週レビュー基準を事前設定し無駄な工数を防止。' },
    },
    gal_ex_biz_sea_funnel: {
      en: { title: 'Campaign Drop-Off Diagnostics & Bot-Traffic De-Noising Toolkit', summary: 'Flags low sample sizes and farm-bot spikes automatically, lifting genuine Week-1 retention by 24%.', guardrail: 'Growth Highlight: Strips device-farm bursts to measure authentic next-week retention.' },
      ja: { title: '新施策離脱ボトルネック診断＆水増しトラフィック除外ツールキット', summary: 'サンプル不足や異常な水増し流入を自動ハイライトし、実質初週リテンションを24%向上。', guardrail: '防護柵：同一端末集中や短期キャンペーン荒らしを除外し真の定着率のみを計測。' },
    },
    wf_biz_pct_reuse: {
      en: { title: 'Singapore Business Partnership & Polite Bilingual Follow-Up Kit', summary: 'Drafts idiomatic Singapore-style bilingual partner emails and action cards, halving enterprise deal cycles.', guardrail: 'Localization Guardrail: Avoids stiff literal translation and respects local public holidays.' },
      ja: { title: 'シンガポール現地提携推進＆丁寧な中英バイリンガル商談フォロー生成器', summary: '現地ビジネスマナーに沿った自然な英語メールと社内共有メモを生成し、商談リードタイムを半減。', guardrail: 'ローカライズ防護柵：直訳調の表現や現地祝日の送信タイミングミスを自動回避。' },
    },
    gal_ex_biz_roi_brief: {
      en: { title: 'Plain-Language Feature Cost/Time Ledger & One-Page Summary Kit', summary: 'Strips Day-1 novelty spikes to calculate true Week-2 retention, time saved, and 10x traffic cost caps.', guardrail: 'Cost Guardrail: Separates novelty traffic from steady retention and enforces compute budget caps.' },
      ja: { title: '新機能の実質コスト・時短台帳＆1枚で分かる明快サマリー生成器', summary: '初日のご祝儀流入を除き2週間後の実質定着と10倍負荷時のコスト上限を3分で可視化。', guardrail: 'コスト防護柵：初週の一過性スパイクを除外し高負荷時の費用キャップを明示。' },
    },
    wf_biz_value_compass: {
      en: { title: 'Overseas High-Value Opportunity Filter & ROI Value Compass', summary: 'Applies 3 practical validation questions to filter busywork and focus on repeatable revenue wins.', guardrail: 'Channel Guardrail: Pre-checks payment collection cycles and local regulatory readiness.' },
      ja: { title: '海外新規商機の高価値課題選別＆投資対効果コンパス', summary: '着手前に3つの実践質問で優先度を検証し、横展開可能な真の収益機会にリソースを集中。', guardrail: 'チャネル防護柵：回収サイトと現地法規制の事前チェックで立替リスクを回避。' },
    },
    biz_curated_festival_gtm: {
      en: { title: 'SEA Festive Multi-Channel Attribution & Dynamic Budget Reallocator', summary: 'Tracks marginal CPA across Raya, Deepavali, and 11.11 waves to shift budget into top ROAS creatives (+22%).', guardrail: 'Ad Spend Guardrail: Auto-alerts when any channel exceeds budget by 15% with lagging conversion.' },
      ja: { title: '東南アジア祝祭マーケティング多チャネル貢献分析＆予算動的再配分カード', summary: 'ハリラヤ・ディパバリ等の商戦で限界CPAと7日定着を追跡し高ROASクリエイティブへ即座に配分（+22%）。', guardrail: '広告防護柵：予算15%超過かつCV鈍化チャネルを自動警告し利益率を保護。' },
    },
    biz_curated_talent_funnel: {
      en: { title: 'Singapore Tech Talent Funnel Accelerator & Warm Candidate Journey SOP', summary: 'Connects channel attribution, 48h interviewer feedback reminders, and relocation care kits (+19% offer rate).', guardrail: 'SLA Guardrail: Highlights candidates waiting >48h so top talent is never lost to slow loops.' },
      ja: { title: 'シンガポール高度人材採用ファネル効率化＆候補者オンボーディングSOP', summary: '48時間以内の面接評価リマインドと現地生活サポート案内を連携し、オファー承諾率を19%向上。', guardrail: 'SLA防護柵：48時間超の待機候補者を自動点灯しスピード遅延による辞退を防止。' },
    },
    biz_curated_loc_qa_playbook: {
      en: { title: 'SEA Multilingual Localization Playbook & Cultural Taboo Checker', summary: 'Catches cultural blind spots and awkward machine phrasing across EN/MS/TH marketing copy in 10 seconds.', guardrail: 'Cultural Guardrail: Triple-checks religious festivities, currency units, and timezone disclaimers.' },
      ja: { title: '東南アジア多言語ローカライズ辞典＆文化的タブー即時チェッカー', summary: '英・マレー・タイ語広報文の不自然な機械翻訳や文化的NG表現を10秒で点検・自然な表現へ改善。', guardrail: '文化防護柵：宗教行事・通貨単位・タイムゾーン表記の3重チェックで炎上リスクゼロ。' },
    },
  });

  const TAG_I18N_MAP = Object.freeze({
    'Agent 5★': { zh: '同事实测 5★', en: 'Peer 5★', ja: '同僚評価 5★' },
    '同事实测 5★': { zh: '同事实测 5★', en: 'Peer 5★', ja: '同僚評価 5★' },
    'AI First': { zh: '实战精选', en: 'Field Proven', ja: '実戦厳選' },
    'Prompt 精选': { zh: 'Prompt 精选', en: 'Curated Prompt', ja: '厳選プロンプト' },
    '高复用 Skill': { zh: '高复用 Skill', en: 'High Reuse', ja: '高再利用スキル' },
    '多智能体护栏': { zh: '多智能体护栏', en: 'Agent Guardrail', ja: 'マルチ防護柵' },
    '超时熔断': { zh: '超时熔断', en: 'Circuit Breaker', ja: 'タイムアウト遮断' },
    '降幻觉评测': { zh: '降幻觉评测', en: 'Factuality Eval', ja: 'ハルシネーション抑制' },
    'RAG 护栏': { zh: 'RAG 护栏', en: 'RAG Guardrail', ja: 'RAG防護柵' },
    'PDPA 安全': { zh: 'PDPA 安全', en: 'PDPA Safe', ja: 'PDPA安全' },
    '降本增效': { zh: '降本增效', en: 'Cost Saver', ja: 'コスト最適化' },
    '高可用底座': { zh: '高可用底座', en: 'High Availability', ja: '高可用基盤' },
    '防坑护栏': { zh: '防坑护栏', en: 'Safety Guard', ja: 'トラブル防止' },
    '风控算法': { zh: '风控算法', en: 'Risk Guard', ja: 'リスク制御' },
    '零卡顿工程': { zh: '零卡顿工程', en: '60FPS Smooth', ja: '60FPS快適描画' },
    '极速原型流': { zh: '极速原型流', en: 'Rapid Prototype', ja: '高速プロトタイプ' },
    '弱网兜底': { zh: '弱网兜底', en: 'Weak-Net Safe', ja: '弱電波対応' },
    '多模态评测': { zh: '多模态评测', en: 'Multimodal QA', ja: 'マルチモーダル評価' },
    '多语种走查': { zh: '多语种走查', en: 'i18n Layout QA', ja: '多言語UI検品' },
    '本地化体验': { zh: '本地化体验', en: 'Localized UX', ja: 'ローカライズUX' },
    '隐私自检': { zh: '隐私自检', en: 'Privacy Check', ja: 'プライバシー自検' },
    '对话交互': { zh: '对话交互', en: 'Card UX', ja: '対話カードUX' },
    '体验闭环': { zh: '体验闭环', en: 'UX Loop', ja: '体験ループ' },
    '新手引导': { zh: '新手引导', en: 'Onboarding', ja: '導入ガイド' },
    '转化提效': { zh: '转化提效', en: 'Conversion Lift', ja: '転換率向上' },
    '实验决策': { zh: '实验决策', en: 'A/B Rubric', ja: 'A/B意思決定' },
    'ROI 沙盘': { zh: 'ROI 沙盘', en: 'ROI Sandbox', ja: 'ROI試算' },
    '60% 底座复用': { zh: '60% 底座复用', en: '60% Base Reuse', ja: '60%基盤再利用' },
    '增长闭环': { zh: '增长闭环', en: 'Growth Loop', ja: 'グロース循環' },
    '东南亚 GTM': { zh: '东南亚 GTM', en: 'SEA GTM', ja: '東南アジアGTM' },
    '防刷量核验': { zh: '防刷量核验', en: 'Anti-Bot Audit', ja: '不正流入除外' },
    '成本透视': { zh: '成本透视', en: 'Cost Clarity', ja: 'コスト可視化' },
    '亚太渠道': { zh: '亚太渠道', en: 'APAC Channel', ja: 'APACチャネル' },
    '广告归因': { zh: '广告归因', en: 'Ad Attribution', ja: '広告貢献分析' },
    '组织提效': { zh: '组织提效', en: 'Talent Ops', ja: '採用・組織効率' },
    '狮城本地化': { zh: '狮城本地化', en: 'SG Localized', ja: 'SGローカライズ' },
    '本地化 GTM': { zh: '本地化 GTM', en: 'Local GTM', ja: '現地化GTM' },
    '防坑避雷': { zh: '防坑避雷', en: 'Pitfall Guard', ja: 'リスク回避' },
  });

  function getLang() {
    try {
      if (global.OasisI18n && typeof global.OasisI18n.getLang === 'function') {
        const l = String(global.OasisI18n.getLang() || 'zh').trim().toLowerCase();
        if (l.startsWith('en')) return 'en';
        if (l.startsWith('ja') || l.startsWith('jp')) return 'ja';
      }
      const ds = global.DioramaState;
      if (ds && typeof ds.getLang === 'function') {
        const l = String(ds.getLang() || 'zh').trim().toLowerCase();
        if (l.startsWith('en')) return 'en';
        if (l.startsWith('ja') || l.startsWith('jp')) return 'ja';
      }
    } catch (_) {}
    return 'zh';
  }

  function tUi(zh, en, ja, langOpt) {
    const l = langOpt || getLang();
    if (l === 'en') return en;
    if (l === 'ja') return ja;
    return zh;
  }

  function localizeTag(tag, langOpt) {
    const l = langOpt || getLang();
    const clean = String(tag || '').trim();
    const entry = TAG_I18N_MAP[clean];
    if (entry) return entry[l] || entry.zh || clean;
    if (clean === 'Agent 5★') return tUi('同事实测 5★', 'Peer 5★', '同僚評価 5★', l);
    return clean;
  }

  function getLocalizedTrackMeta(trackId, langOpt) {
    const key = normalizeTrackId(trackId);
    const base = TRACK_META[key] || TRACK_META.prod;
    const l = langOpt || getLang();
    const locTitle = (base.titleI18n && base.titleI18n[l]) || base.title;
    const locShort = (base.shortTitleI18n && base.shortTitleI18n[l]) || base.shortTitle;
    const locWing = (base.wingNameI18n && base.wingNameI18n[l]) || `${base.icon} ${locShort}`;
    const locSub = (base.subtitleI18n && base.subtitleI18n[l]) || base.subtitle;
    return Object.assign({}, base, {
      title: locTitle,
      shortTitle: locShort,
      wingName: locWing,
      displayTitle: locWing,
      subtitle: locSub,
    });
  }

  // --------------------------------------------------------------------------
  // Internal Runtime State
  // --------------------------------------------------------------------------
  let initialized = false;
  let currentMapId = 'studio';
  let overviewOpen = false;
  let activeOverviewTrack = 'all';
  let detailOpen = false;
  let activeDetailId = null;
  let hudCollapsed = false;
  let pollTimerId = null;
  let toastTimerId = null;
  let hooksAttached = false;
  let keyListenerAttached = false;

  let likedIds = new Set();
  let extraDownloadsMap = Object.create(null);

  // Live server rating & download overlay keyed by workId (lowercased)
  const serverRatingsMap = Object.create(null);
  let lastServerSyncTs = 0;
  let serverSyncInFlight = false;
  const SERVER_SYNC_MIN_INTERVAL_MS = 15000;

  // --------------------------------------------------------------------------
  // Utilities, Platform Bridges & Live Server Rating Sync
  // --------------------------------------------------------------------------
  function canCallApi() {
    if (typeof global.fetch !== 'function') return false;
    if (typeof global.location !== 'undefined' && global.location && global.location.protocol === 'file:') {
      const base = typeof global.__OASIS_API_BASE__ === 'string' ? global.__OASIS_API_BASE__.trim() : '';
      return /^https?:\/\//i.test(base);
    }
    return true;
  }

  function buildApiUrl(path) {
    const lc = getLiveCoopModule();
    if (lc && typeof lc.buildApiUrl === 'function') {
      try {
        const built = lc.buildApiUrl(path);
        if (built) return built;
      } catch (_) {}
    }
    const base = typeof global.__OASIS_API_BASE__ === 'string'
      ? global.__OASIS_API_BASE__.trim().replace(/\/+$/, '')
      : '';
    if (base && /^https?:\/\//i.test(base)) {
      return `${base}${path.startsWith('/') ? path : '/' + path}`;
    }
    return path;
  }

  function mergeServerWorkEntry(entry) {
    if (!entry || typeof entry !== 'object') return false;
    const rawId = String(entry.workId || entry.work_id || entry.id || '').trim();
    if (!rawId) return false;
    const key = rawId.toLowerCase();
    const prev = serverRatingsMap[key] || {};
    const next = Object.assign({}, prev, { workId: rawId });
    let changed = false;

    const avgCand = entry.avgRating ?? entry.avg_rating ?? entry.userRatingAvg ?? entry.user_rating_avg ?? entry.communityRating ?? entry.community_rating ?? entry.averageRating ?? entry.liveRating;
    if (avgCand != null && Number.isFinite(Number(avgCand)) && Number(avgCand) >= 1 && Number(avgCand) <= 5) {
      const cleanAvg = Number(Number(avgCand).toFixed(2));
      if (next.avgRating !== cleanAvg) {
        next.avgRating = cleanAvg;
        changed = true;
      }
    }

    const cntCand = entry.userRatingCount ?? entry.user_rating_count ?? entry.ratingCount ?? entry.rating_count ?? entry.ratingsCount ?? entry.voteCount ?? entry.votes;
    if (cntCand != null && Number.isFinite(Number(cntCand)) && Number(cntCand) >= 0) {
      const cleanCnt = Math.floor(Number(cntCand));
      if (next.ratingCount !== cleanCnt) {
        next.ratingCount = cleanCnt;
        changed = true;
      }
    } else {
      const singleStar = entry.stars ?? entry.userStars ?? entry.rating;
      if (singleStar != null && Number.isFinite(Number(singleStar)) && Number(singleStar) >= 1 && Number(singleStar) <= 5 && next.avgRating == null) {
        const prevCnt = Number(prev.ratingCount) || 0;
        const prevAvg = Number(prev.avgRating) || Number(singleStar);
        next.ratingCount = prevCnt + 1;
        next.avgRating = Number(((prevAvg * prevCnt + Number(singleStar)) / next.ratingCount).toFixed(2));
        changed = true;
      }
    }

    const aiExtract = entry.aiExtractScore ?? entry.ai_extract_score;
    if (aiExtract != null && Number.isFinite(Number(aiExtract)) && Number(aiExtract) > 0) {
      const cleanAi = Number(aiExtract);
      if (next.aiExtractScore !== cleanAi) {
        next.aiExtractScore = cleanAi;
        changed = true;
      }
    }

    const agentStars = entry.agentStars ?? entry.agent_stars;
    if (agentStars != null && Number.isFinite(Number(agentStars)) && Number(agentStars) >= 1 && Number(agentStars) <= 5) {
      const cleanAs = Number(agentStars);
      if (next.agentStars !== cleanAs) {
        next.agentStars = cleanAs;
        changed = true;
      }
    }

    const manualStars = entry.manualStars ?? entry.manual_stars;
    if (manualStars != null && Number.isFinite(Number(manualStars)) && Number(manualStars) >= 1 && Number(manualStars) <= 5) {
      const cleanMs = Number(manualStars);
      if (next.manualStars !== cleanMs) {
        next.manualStars = cleanMs;
        changed = true;
      }
    }

    const dls = entry.downloads ?? entry.downloadCount ?? entry.download_count;
    if (dls != null && Number.isFinite(Number(dls)) && Number(dls) >= 0) {
      const cleanDl = Math.max(Number(prev.downloads) || 0, Math.floor(Number(dls)));
      if (next.downloads !== cleanDl) {
        next.downloads = cleanDl;
        changed = true;
      }
    }

    if (changed || !serverRatingsMap[key]) {
      serverRatingsMap[key] = next;
    }
    return changed;
  }

  function applyServerRatings(input, shouldRefresh = true) {
    if (!input) return 0;
    let merged = 0;
    if (Array.isArray(input)) {
      input.forEach(item => {
        if (mergeServerWorkEntry(item)) merged += 1;
      });
    } else if (typeof input === 'object') {
      if (input.workId || input.work_id || input.id) {
        if (mergeServerWorkEntry(input)) merged += 1;
      } else {
        Object.keys(input).forEach(k => {
          const val = input[k];
          if (val && typeof val === 'object') {
            if (mergeServerWorkEntry(Object.assign({ workId: k }, val))) merged += 1;
          } else if (Number.isFinite(Number(val))) {
            if (mergeServerWorkEntry({ workId: k, avgRating: Number(val), ratingCount: 1 })) merged += 1;
          }
        });
      }
    }
    if (merged > 0 && shouldRefresh) {
      refreshCatalog();
    }
    return merged;
  }

  function syncLiveServerRatings(force = false) {
    if (!canCallApi()) return Promise.resolve({ ok: false, offline: true });
    const now = Date.now();
    if (!force && (serverSyncInFlight || (now - lastServerSyncTs) < SERVER_SYNC_MIN_INTERVAL_MS)) {
      return Promise.resolve({ ok: true, cached: true });
    }
    serverSyncInFlight = true;
    lastServerSyncTs = now;

    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const tid = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (_) {} }, 4200) : null;

    return global.fetch(buildApiUrl('/api/oasis/shelf_works?deptId=all&limit=200'), {
      method: 'GET',
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined,
    }).then(res => {
      if (!res || !res.ok) return null;
      return res.json().catch(() => null);
    }).then(data => {
      let merged = 0;
      if (data && typeof data === 'object') {
        if (Array.isArray(data.works)) {
          merged += applyServerRatings(data.works, false);
        }
        if (data.ratings && typeof data.ratings === 'object') {
          merged += applyServerRatings(data.ratings, false);
        }
        if (data.workRatings && typeof data.workRatings === 'object') {
          merged += applyServerRatings(data.workRatings, false);
        }
      }
      if (merged > 0) {
        refreshCatalog();
      }
      return { ok: true, merged };
    }).catch(() => ({ ok: false, offline: true })).finally(() => {
      serverSyncInFlight = false;
      if (tid) clearTimeout(tid);
    });
  }
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getDS() {
    return global.DioramaState || global.OasisState || null;
  }

  function getStateObj() {
    if (global.OasisState && typeof global.OasisState === 'object') {
      if (global.OasisState.state && typeof global.OasisState.state === 'object') {
        return global.OasisState.state;
      }
      if (global.OasisState.raw && typeof global.OasisState.raw === 'object') {
        return global.OasisState.raw;
      }
      return global.OasisState;
    }
    const ds = global.DioramaState;
    if (ds && typeof ds === 'object') {
      return ds.state || ds.raw || ds;
    }
    return {};
  }

  function getEconomy() {
    return global.DioramaEconomy || null;
  }

  function getEngine() {
    return global.DioramaEngine || global.DioramaScene || null;
  }

  function getPizzaKitchenSources() {
    const list = [];
    if (global.OasisModules && global.OasisModules.PizzaKitchen) {
      list.push(global.OasisModules.PizzaKitchen);
    }
    if (global.OasisPizzaKitchen && !list.includes(global.OasisPizzaKitchen)) {
      list.push(global.OasisPizzaKitchen);
    }
    return list;
  }

  function getLiveCoopModule() {
    return (global.OasisModules && global.OasisModules.LiveCoop) || global.OasisCoop || null;
  }

  function safeReadStorageJson(key, fallback) {
    try {
      const ds = getDS();
      let raw = null;
      if (ds && typeof ds.safeStorageGet === 'function') {
        raw = ds.safeStorageGet(key);
      }
      if (raw == null && typeof localStorage !== 'undefined') {
        raw = localStorage.getItem(key);
      }
      if (!raw || typeof raw !== 'string') return fallback;
      const parsed = JSON.parse(raw);
      return parsed != null ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeWriteStorageJson(key, val) {
    try {
      const str = JSON.stringify(val);
      const ds = getDS();
      if (ds && typeof ds.safeStorageSet === 'function') {
        ds.safeStorageSet(key, str);
        return true;
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, str);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function hydratePersistence() {
    const savedLikes = safeReadStorageJson(LIKES_STORAGE_KEY, []);
    if (Array.isArray(savedLikes)) {
      likedIds = new Set(savedLikes.map(x => String(x || '').trim()).filter(Boolean));
    }
    const savedDls = safeReadStorageJson(DOWNLOADS_STORAGE_KEY, {});
    if (savedDls && typeof savedDls === 'object' && !Array.isArray(savedDls)) {
      extraDownloadsMap = Object.assign(Object.create(null), savedDls);
    }
    const savedCollapsed = safeReadStorageJson(HUD_COLLAPSED_STORAGE_KEY, null);
    if (typeof savedCollapsed === 'boolean') {
      hudCollapsed = savedCollapsed;
    }
  }

  function toggleHudCollapsed(forceVal) {
    hudCollapsed = typeof forceVal === 'boolean' ? forceVal : !hudCollapsed;
    safeWriteStorageJson(HUD_COLLAPSED_STORAGE_KEY, hudCollapsed);
    updateFloatingHud();
    return hudCollapsed;
  }

  function persistLikes() {
    safeWriteStorageJson(LIKES_STORAGE_KEY, Array.from(likedIds).slice(0, 300));
  }

  function persistDownloads() {
    const clean = {};
    Object.keys(extraDownloadsMap).slice(0, 300).forEach(k => {
      clean[k] = Number(extraDownloadsMap[k]) || 0;
    });
    safeWriteStorageJson(DOWNLOADS_STORAGE_KEY, clean);
  }

  function stableHash(str) {
    const s = String(str || 'oasis');
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0);
  }

  function normalizeTrackId(raw, itemHint) {
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'pizza' || s === 'gallery_pizza' || s.includes('pizza') || s.includes('披萨') || s.includes('共创')) {
      return 'pizza';
    }
    if (
      s === 'architect' || s === 'gallery_architect' || s === 'tech' || s === 'eng' ||
      s.includes('arch') || s.includes('技术') || s.includes('架构') || s.includes('研发') || s.includes('后端')
    ) {
      return 'architect';
    }
    if (
      s === 'prod' || s === 'prod_builder' || s === 'prodbuilder' || s === 'gallery_prod' || s === 'product' ||
      s.includes('prod') || s.includes('产品') || s.includes('设计') || s.includes('原型') || s.includes('交互')
    ) {
      return 'prod';
    }
    if (
      s === 'biz' || s === 'biz_driver' || s === 'bizdriver' || s === 'gallery_biz' || s === 'business' ||
      s.includes('biz') || s.includes('业务') || s.includes('商业') || s.includes('增长') || s.includes('运营')
    ) {
      return 'biz';
    }
    if (itemHint && typeof itemHint === 'object') {
      if (itemHint.isPizza || itemHint.layers || itemHint.synergyMultiplier || itemHint.bakedAt) {
        return 'pizza';
      }
      const text = `${itemHint.title || ''} ${itemHint.desc || ''} ${itemHint.summary || ''} ${itemHint.deptName || ''}`;
      if (/(披萨|3角色|满配|爆浆)/i.test(text)) return 'pizza';
      if (/(架构|熔断|降幻觉|接口|脱敏|缓存|清结算|风控|后端|性能|RAG|PDPA)/i.test(text)) return 'architect';
      if (/(增长|ROI|商业化|大客户|投放|招聘|转化|本地化|商机|GTM|账本)/i.test(text)) return 'biz';
      if (/(原型|交互|多语|排版|语音|体验|导览|A\/B|卡片|自检)/i.test(text)) return 'prod';
    }
    return 'prod';
  }

  function isGalleryMap(mapId) {
    const m = String(mapId || '').trim().toLowerCase();
    return GALLERY_MAP_IDS.includes(m) || /^gallery($|_)/.test(m);
  }

  function detectActiveMapId() {
    const eng = getEngine();
    if (eng && typeof eng.getCurrentScene === 'function') {
      try {
        const sc = eng.getCurrentScene();
        if (typeof sc === 'string' && sc.trim()) return sc.trim().toLowerCase();
      } catch (_) {}
    }
    const st = getStateObj();
    if (st && typeof st.currentMap === 'string' && st.currentMap.trim()) {
      return st.currentMap.trim().toLowerCase();
    }
    if (typeof document !== 'undefined' && document.body && document.body.dataset && document.body.dataset.scene) {
      return String(document.body.dataset.scene).trim().toLowerCase();
    }
    return currentMapId || 'studio';
  }

  function getTrackMeta(trackId) {
    return getLocalizedTrackMeta(trackId);
  }

  function getAllTracks() {
    return getActiveTrackOrder().map(id => getLocalizedTrackMeta(id));
  }

  // --------------------------------------------------------------------------
  // Deterministic Scoring Engine (4.00 – 5.00 + Live Server Peer Rating Merge) & Tags
  // --------------------------------------------------------------------------
  function computeAiTags(raw, trackId, score) {
    const lang = getLang();
    const existing = Array.isArray(raw.aiTags)
      ? raw.aiTags.map(t => String(t || '').trim()).filter(Boolean)
      : (Array.isArray(raw.tags) ? raw.tags.map(t => String(t || '').trim()).filter(Boolean) : []);

    const out = [];
    const pushTag = (t) => {
      const clean = localizeTag(t, lang);
      if (!clean || out.includes(clean) || out.length >= 4) return;
      out.push(clean);
    };

    existing.forEach(pushTag);

    const text = `${raw.title || ''} ${raw.summary || ''} ${raw.desc || ''} ${raw.guardrailNote || ''} ${raw.template || ''}`;

    if (trackId === 'pizza') {
      const mult = Number(raw.synergyMultiplier) || 2.5;
      const layerCnt = raw.layers ? ['architect', 'prod_builder', 'biz_driver'].filter(k => Boolean(raw.layers[k])).length : 3;
      if (layerCnt >= 3) pushTag('3角色满配');
      if (mult >= 3.0) pushTag('3.0× 满贯');
      else if (mult >= 2.5) pushTag('2.5× 爆浆');
      else pushTag(`${mult.toFixed(1)}× 共创`);
      pushTag('AI 共创');
      if (score >= 4.85) pushTag('同事实测 5★');
      else pushTag('端到端工作流');
    } else if (trackId === 'architect') {
      pushTag('AI First');
      if (score >= 4.75) pushTag('同事实测 5★');
      if (/熔断|兜底|护栏|guard|回滚|防/i.test(text)) pushTag('多智能体护栏');
      if (/降幻觉|拒答|RAG|评测/i.test(text)) pushTag('降幻觉评测');
      if (/PDPA|脱敏|隐私|安全/i.test(text)) pushTag('PDPA 安全');
      if (/Prompt|模板|清单/i.test(text)) pushTag('Prompt 精选');
      if (/Skill|蓝图|管道|网关|脚本/i.test(text)) pushTag('高复用 Skill');
    } else if (trackId === 'prod') {
      pushTag('AI First');
      if (score >= 4.75) pushTag('同事实测 5★');
      pushTag('Prompt 精选');
      if (/原型|交付流|交互/i.test(text)) pushTag('极速原型流');
      if (/多语|排版|走查|本地化/i.test(text)) pushTag('多语种走查');
      if (/弱网|断句|兜底/i.test(text)) pushTag('弱网兜底');
    } else if (trackId === 'biz') {
      pushTag('AI First');
      if (score >= 4.75) pushTag('同事实测 5★');
      pushTag('Prompt 精选');
      if (/ROI|沙盘|账本|成本/i.test(text)) pushTag('ROI 沙盘');
      if (/东南亚|狮城|新马泰|海外/i.test(text)) pushTag('东南亚 GTM');
      if (/刷量|止损|核对|风控/i.test(text)) pushTag('防刷量核验');
      if (/60%|底座|复用/i.test(text)) pushTag('60% 底座复用');
    }

    if (out.length < 3) {
      const defaults = trackId === 'pizza'
        ? ['3角色满配', 'AI 共创', '端到端工作流']
        : trackId === 'architect'
          ? ['AI First', '同事实测 5★', 'Prompt 精选']
          : trackId === 'prod'
            ? ['AI First', 'Prompt 精选', '同事实测 5★']
            : ['AI First', 'Prompt 精选', 'ROI 沙盘'];
      defaults.forEach(pushTag);
    }

    return out.slice(0, 4);
  }

  function computeScoreAndBreakdown(raw, trackId, likesCount, reusesCount, userLiked, serverRating) {
    const h = stableHash(`${raw.id || ''}|${raw.title || ''}|${trackId}`);
    const microJitter = ((h % 17) - 8) * 0.004; // deterministic +/-0.032 tie-spread

    // 1. Base rating in [4.10, 4.84] honoring real agentRating / rating / qualityScore / aiExtractScore / agentStars
    let base = null;
    const directScore = Number(raw.score);
    const agentRating = Number(raw.agentRating ?? raw.rating);
    const qualityScore = Number(
      (serverRating && serverRating.aiExtractScore != null ? serverRating.aiExtractScore : null) ??
      raw.qualityScore ??
      raw.aiExtractScore
    );
    const agentStars = Number(
      (serverRating && serverRating.agentStars != null ? serverRating.agentStars : null) ??
      raw.agentStars
    );
    const manualStars = Number(
      (serverRating && serverRating.manualStars != null ? serverRating.manualStars : null) ??
      raw.manualStars
    );

    if (Number.isFinite(directScore) && directScore >= 4.0 && directScore <= 5.0) {
      base = directScore - 0.08;
    } else if (Number.isFinite(agentRating) && agentRating > 0) {
      if (agentRating <= 5.0) {
        base = 4.0 + Math.max(0, Math.min(1, (agentRating - 3.5) / 1.5)) * 0.80;
      } else {
        base = 4.0 + Math.max(0, Math.min(1, (agentRating - 65) / 35)) * 0.80;
      }
    } else if (Number.isFinite(qualityScore) && qualityScore > 0) {
      base = 4.0 + Math.max(0, Math.min(1, (qualityScore - 65) / 35)) * 0.80;
    } else if (Number.isFinite(agentStars) && agentStars >= 1) {
      base = 4.08 + (Math.min(5, agentStars) - 1) * 0.17;
    } else if (trackId === 'pizza' && raw.layers && typeof raw.layers === 'object') {
      const layerKeys = ['architect', 'prod_builder', 'biz_driver'];
      const filled = layerKeys.filter(k => Boolean(raw.layers[k]));
      const matched = filled.filter(k => raw.layers[k] && raw.layers[k].roleMatched !== false).length;
      if (filled.length >= 3) {
        base = 4.64 + (matched >= 3 ? 0.10 : 0.05);
      } else if (filled.length === 2) {
        base = 4.42 + (matched >= 2 ? 0.08 : 0.03);
      } else {
        base = 4.22 + (matched >= 1 ? 0.06 : 0.0);
      }
    } else {
      const textLen = String(`${raw.title || ''} ${raw.summary || ''} ${raw.desc || ''} ${raw.template || ''}`).length;
      const richness = Math.min(0.45, (textLen / 320) * 0.45);
      base = 4.26 + richness + ((h % 100) / 100) * 0.18;
    }

    if (Number.isFinite(manualStars) && manualStars >= 1 && manualStars <= 5) {
      const manualScaled = 4.0 + ((manualStars - 1) / 4) * 0.90;
      base = base * 0.65 + manualScaled * 0.35;
    }

    // 2. Synergy / Pizza multiplier bonus (when Pizza track is enabled)
    let synergyBonus = 0;
    if (trackId === 'pizza') {
      const mult = Number(raw.synergyMultiplier) || 2.5;
      if (mult >= 3.0) synergyBonus = 0.045;
      else if (mult >= 2.5) synergyBonus = 0.02;
      else synergyBonus = 0.01;
    }

    // 3. Guardrail / prompt completeness bonus
    const combinedText = `${raw.guardrailNote || ''} ${raw.errorFlowHighlight || ''} ${raw.template || ''} ${raw.desc || ''}`;
    let craftBonus = 0;
    if (/护栏|兜底|熔断|防|脱敏|回归|自检|红线/i.test(combinedText)) craftBonus += 0.03;
    if (raw.bundleFiles && Array.isArray(raw.bundleFiles) && raw.bundleFiles.length > 0) craftBonus += 0.02;

    // 4. Likes & reuses/downloads logarithmic bonus (bounded so quality still rules!)
    const engagement = Math.max(0, likesCount * 1.4 + reusesCount);
    const socialBonus = Math.min(0.11, Math.log10(1 + engagement) * 0.042);

    // 5. User live like nudge
    const likeNudge = userLiked ? 0.01 : 0;

    const curatedScore = Math.max(4.0, Math.min(5.0, base + synergyBonus + craftBonus + socialBonus + likeNudge + microJitter));

    // 6. Live server next-day user star rating merge (Bayesian confidence blend)
    const liveAvg = Number(
      (serverRating && serverRating.avgRating != null ? serverRating.avgRating : null) ??
      raw.avgRating ??
      raw.avg_rating ??
      raw.userRatingAvg ??
      raw.communityRating
    );
    const liveCount = Math.max(
      0,
      Math.floor(Number(
        (serverRating && serverRating.ratingCount != null ? serverRating.ratingCount : null) ??
        raw.userRatingCount ??
        raw.user_rating_count ??
        raw.ratingCount ??
        raw.rating_count ??
        raw.ratingsCount ??
        0
      ) || 0)
    );
    let blended = curatedScore;
    if (Number.isFinite(liveAvg) && liveAvg >= 1.0 && liveAvg <= 5.0 && liveCount > 0) {
      const weight = Math.min(0.65, liveCount / (liveCount + 3));
      blended = curatedScore * (1 - weight) + liveAvg * weight;
    }

    const score = Number(Math.max(1.0, Math.min(5.0, blended)).toFixed(2));

    // 4-axis breakdown (78..99)
    const normBase = Math.round(78 + (Math.max(0, Math.min(1, score - 4.0))) * 20);
    const clampAxis = (v) => Math.max(78, Math.min(99, Math.round(v)));
    const aiNative = clampAxis(normBase + ((h % 7) - 3) + (trackId === 'pizza' ? 2 : 0));
    const reusability = clampAxis(normBase + (((h >> 3) % 7) - 3) + (reusesCount > 100 ? 2 : 0));
    const guardrail = clampAxis(normBase + (((h >> 6) % 7) - 3) + (craftBonus > 0 ? 2 : -1));
    const impact = clampAxis(normBase + (((h >> 9) % 7) - 3) + (likesCount > 80 ? 2 : 0));
    const stars = Math.max(1, Math.min(5, score >= 4.72 ? 5 : Math.round(score)));

    const lang = getLang();
    const verdict = score >= 4.90
      ? tUi(
          'GPD Top Skill 口碑推荐：步骤清晰、异常处理稳妥，跨团队拿过去就能直接省时间，同事真实试用好评率极高！',
          'GPD Top Skill Peer Pick: Clear steps, solid edge-case guardrails, and immediate time savings across teams—top-rated by colleagues!',
          'GPD Top Skill 同僚絶賛：手順が明確で例外処理も万全、他チームでもそのまま時短活用できる高評価スキルです！',
          lang
        )
      : score >= 4.75
        ? tUi(
            'GPD Top Skill 精选推荐：贴合日常高频工作场景，防踩坑细节到位，推荐直接下载试用并给出真实评分。',
            'GPD Top Skill Featured Pick: Tailored to everyday workflows with practical pitfall checks—recommended to download, try, and rate!',
            'GPD Top Skill 厳選推薦：日常業務に直結しトラブル防止の工夫も充実、ダウンロード試用＆リアル評価におすすめです。',
            lang
          )
        : tUi(
            'GPD Top Skill 实用推荐：切中一线日常痛点，改改参数就能上手，欢迎下载试用后人工打个分帮大家参考。',
            'GPD Top Skill Practical Pick: Solves frontline pain points with minimal setup—download, try it out, and share your peer rating.',
            'GPD Top Skill 実用推薦：現場の課題にフィットし設定変更ですぐ使える実践スキル。試用後の評価投稿を歓迎します。',
            lang
          );

    return {
      score,
      scoreText: score.toFixed(2),
      liveRatingAvg: (Number.isFinite(liveAvg) && liveAvg >= 1.0 && liveAvg <= 5.0 && liveCount > 0) ? Number(liveAvg.toFixed(2)) : null,
      liveRatingCount: (Number.isFinite(liveAvg) && liveAvg >= 1.0 && liveAvg <= 5.0 && liveCount > 0) ? liveCount : 0,
      scoreBreakdown: {
        aiNative,
        reusability,
        guardrail,
        impact,
        agentStars: stars,
        starIcons: '★'.repeat(stars) + '☆'.repeat(5 - stars),
        verdict,
      },
    };
  }

  // --------------------------------------------------------------------------
  // Live Multi-Source Catalog Aggregation Engine
  // --------------------------------------------------------------------------
  function collectPizzaRecords() {
    const records = [];
    const seen = new Set();

    const pushPizza = (rec, sourceTag) => {
      if (!rec || typeof rec !== 'object') return;
      const pid = String(rec.id || `pizza_live_${records.length}`).trim();
      const titleKey = String(rec.title || rec.missionTitle || '').trim().toLowerCase();
      const dedupKey = pid || titleKey;
      if (seen.has(dedupKey)) return;
      seen.add(dedupKey);

      const layers = rec.layers && typeof rec.layers === 'object' ? rec.layers : {};
      const arch = layers.architect || null;
      const prod = layers.prod_builder || layers.prod || null;
      const biz = layers.biz_driver || layers.biz || null;

      const contributorNames = [arch, prod, biz]
        .filter(Boolean)
        .map(l => String(l.authorName || l.author || '').replace(/\s*#\d+/, '').trim())
        .filter(Boolean);

      const author = String(
        rec.author ||
        rec.teamLabel ||
        (contributorNames.length ? contributorNames.join(' × ') : '披萨厅 3 角色共创小队')
      );

      const mult = Number(rec.synergyMultiplier) || (contributorNames.length >= 3 ? 2.5 : 1.8);
      const multLabel = mult >= 3.0 ? '3.0× 满贯披萨' : (mult >= 2.5 ? '2.5× 爆浆披萨' : `${mult.toFixed(1)}× 共创披萨`);
      const rawTitle = String(rec.title || rec.missionTitle || '跨角色工作流共创披萨').trim();
      const fullTitle = /披萨/.test(rawTitle) ? rawTitle : `${rawTitle} · ${multLabel}`;

      const layerSummaries = [
        arch ? `【🏗️研发】${arch.title || ''}${arch.summary ? '：' + arch.summary : ''}` : '',
        prod ? `【🚀产品】${prod.title || ''}${prod.summary ? '：' + prod.summary : ''}` : '',
        biz ? `【📈业务】${biz.title || ''}${biz.summary ? '：' + biz.summary : ''}` : '',
      ].filter(Boolean);

      const summary = String(
        rec.summary ||
        (layerSummaries.length ? layerSummaries.join(' ') : '研发 × 产品 × 业务 3 角色共创完整业务工作流披萨。')
      ).slice(0, 220);

      const desc = String(
        rec.desc ||
        (layerSummaries.length ? layerSummaries.join('\n') : summary)
      );

      const template = String(
        rec.template ||
        [
          `【披萨共创工作流 · ${rawTitle}】`,
          `共创团队：${author}（协同倍率 ${mult.toFixed(1)}×）`,
          arch ? `1. 🏗️ Architect (${arch.authorName || '研发'}) — ${arch.title || '架构层'}\n   ${arch.summary || ''}` : '',
          prod ? `2. 🚀 ProdBuilder (${prod.authorName || '产品'}) — ${prod.title || '体验层'}\n   ${prod.summary || ''}` : '',
          biz ? `3. 📈 BizDriver (${biz.authorName || '业务'}) — ${biz.title || '业务层'}\n   ${biz.summary || ''}` : '',
        ].filter(Boolean).join('\n')
      );

      records.push({
        ...rec,
        id: pid,
        trackId: 'pizza',
        isPizza: true,
        source: sourceTag,
        title: fullTitle,
        missionTitle: rec.missionTitle || rawTitle,
        author,
        deptName: String(rec.deptName || '🍕 披萨共创工坊 · 3角色联队'),
        summary,
        desc,
        template,
        guardrailNote: String(rec.guardrailNote || '三角色端到端协同护栏：研发稳态兜底 + 产品体验验收 + 业务落地闭环'),
        synergyMultiplier: mult,
        starlightEarned: Number(rec.starlightEarned) || (mult >= 3 ? 150 : 120),
        layers: {
          architect: arch,
          prod_builder: prod,
          biz_driver: biz,
        },
        likes: Number(rec.likes ?? (mult >= 3 ? 115 : 88)),
        reuses: Number(rec.reuses ?? rec.downloads ?? (mult >= 3 ? 140 : 104)),
      });
    };

    // Source 1: window.OasisModules?.PizzaKitchen?.getBakedPizzas?.() & window.OasisPizzaKitchen?.getBakedPizzas?.()
    getPizzaKitchenSources().forEach(pk => {
      if (typeof pk.getBakedPizzas === 'function') {
        try {
          const list = pk.getBakedPizzas();
          if (Array.isArray(list)) list.forEach(r => pushPizza(r, 'pizza_kitchen_api'));
        } catch (_) {}
      }
      if (typeof pk.getState === 'function') {
        try {
          const st = pk.getState();
          if (st && Array.isArray(st.gallery)) st.gallery.forEach(r => pushPizza(r, 'pizza_kitchen_state'));
          if (st && Array.isArray(st.bakedPizzas)) st.bakedPizzas.forEach(r => pushPizza(r, 'pizza_kitchen_state'));
        } catch (_) {}
      }
    });

    // Source 2: state.bakedPizzas
    const st = getStateObj();
    if (st && Array.isArray(st.bakedPizzas)) {
      st.bakedPizzas.forEach(r => pushPizza(r, 'state_baked_pizzas'));
    }

    // Source 3: pizza_kitchen.js localStorage snapshot (picks up live newly-baked pizzas!)
    const pkSaved = safeReadStorageJson(PIZZA_KITCHEN_STORAGE_KEY, null);
    if (pkSaved && Array.isArray(pkSaved.gallery)) {
      pkSaved.gallery.forEach(r => pushPizza(r, 'pizza_kitchen_storage'));
    }

    // Source 4: Curated full-stack pizza showcases
    CURATED_PIZZA_WORKS.forEach(r => pushPizza(r, 'curated_pizza'));

    return records;
  }

  function collectAllRawArtworks() {
    const items = [];
    const seenIds = new Set();
    const seenTitles = new Set();
    const mvp = isMvpMode();

    const addItem = (raw, forcedTrack, sourceTag) => {
      if (!raw || typeof raw !== 'object' || raw.isOpenSlot) return;
      const rawId = String(raw.id || raw.workId || '').trim();
      const rawTitle = String(raw.title || raw.name || raw.missionTitle || '').trim();
      if (!rawTitle) return;

      const titleNorm = rawTitle.toLowerCase().replace(/\s+/g, '');
      if ((rawId && seenIds.has(rawId.toLowerCase())) || seenTitles.has(titleNorm)) {
        return;
      }

      const trackId = forcedTrack || normalizeTrackId(
        raw.trackId || raw.track || raw.roleId || raw.role || raw.pizzaRole || raw.category || raw.roleShort,
        raw
      );

      // MVP 3-Track Scope: cleanly exclude Pizza Team track when window.OASIS_MVP_MODE !== false
      if (mvp && trackId === 'pizza') {
        return;
      }

      const id = rawId || `ogm_${trackId}_${stableHash(rawTitle).toString(36)}`;
      seenIds.add(id.toLowerCase());
      seenTitles.add(titleNorm);

      items.push({
        ...raw,
        id,
        trackId,
        source: raw.source || sourceTag || 'live',
        title: rawTitle,
      });
    };

    const st = getStateObj();
    const ds = getDS();
    const econ = getEconomy();
    const coop = getLiveCoopModule();

    // 1. Live Pizza Co-Creation Works (Phase 2/3 — enabled when window.OASIS_MVP_MODE === false)
    if (!mvp) {
      collectPizzaRecords().forEach(p => addItem(p, 'pizza', p.source));
    }

    // 2. Live Remote Artworks & Custom Artworks on state
    if (st && Array.isArray(st.remoteArtworks)) {
      st.remoteArtworks.forEach(w => addItem(w, null, 'remote_artworks'));
    }
    if (st && Array.isArray(st.customArtworks)) {
      st.customArtworks.forEach(w => addItem(w, null, 'custom_artworks'));
    }

    // 3. LiveCoop shared works from online peers
    if (coop && typeof coop.getSharedWorks === 'function') {
      try {
        const shared = coop.getSharedWorks();
        if (Array.isArray(shared)) shared.forEach(w => addItem(w, null, 'live_coop'));
      } catch (_) {}
    }

    // 4. window.DEPT_SHOWCASE (supports Array or Object map keyed by deptId)
    if (global.DEPT_SHOWCASE) {
      if (Array.isArray(global.DEPT_SHOWCASE)) {
        global.DEPT_SHOWCASE.forEach(w => addItem(w, null, 'dept_showcase'));
      } else if (typeof global.DEPT_SHOWCASE === 'object') {
        Object.keys(global.DEPT_SHOWCASE).forEach(deptKey => {
          const entry = global.DEPT_SHOWCASE[deptKey];
          if (Array.isArray(entry)) {
            entry.forEach(w => addItem(Object.assign({ deptName: deptKey }, w), null, 'dept_showcase'));
          } else if (entry && typeof entry === 'object') {
            if (Array.isArray(entry.artworks)) {
              entry.artworks.forEach(w => addItem(Object.assign({ deptName: entry.deptName || deptKey }, w), null, 'dept_showcase'));
            } else if (Array.isArray(entry.items)) {
              entry.items.forEach(w => addItem(Object.assign({ deptName: entry.deptName || deptKey }, w), null, 'dept_showcase'));
            } else if (entry.title || entry.name) {
              addItem(Object.assign({ deptName: entry.deptName || deptKey }, entry), null, 'dept_showcase');
            }
          }
        });
      }
    }

    // 5. Core Top Skill Exhibits (`DioramaState.getGalleryExhibits()`)
    if (ds && typeof ds.getGalleryExhibits === 'function') {
      try {
        const ex = ds.getGalleryExhibits();
        if (Array.isArray(ex)) ex.forEach(w => addItem(w, null, 'core_gallery'));
      } catch (_) {}
    } else if (st && Array.isArray(st.galleryExhibits)) {
      st.galleryExhibits.forEach(w => addItem(w, null, 'state_gallery'));
    }

    // 6. DioramaEconomy Shelf Works & Exhibits (includes user-uploaded & Laomo works)
    if (econ && typeof econ.getGalleryExhibitsList === 'function') {
      try {
        const gal = econ.getGalleryExhibitsList('all');
        if (Array.isArray(gal)) gal.forEach(w => addItem(w, null, 'econ_gallery'));
      } catch (_) {}
    }
    if (econ && typeof econ.getShelfWorks === 'function') {
      try {
        const shelf = econ.getShelfWorks('all', '');
        if (Array.isArray(shelf)) shelf.forEach(w => addItem(w, null, 'econ_shelf'));
      } catch (_) {}
    }

    // 7. Core AI Workflow Catalog (`DioramaState.getAiWorkflowCatalog()`)
    if (ds && typeof ds.getAiWorkflowCatalog === 'function') {
      try {
        const wfs = ds.getAiWorkflowCatalog();
        if (Array.isArray(wfs)) wfs.forEach(w => addItem(w, null, 'core_ai_workflow'));
      } catch (_) {}
    }

    // 8. Curated Top Skill Masterpieces (guarantees >= 8 verified works in EVERY active track!)
    getActiveTrackOrder().forEach(tid => {
      (CURATED_BY_TRACK[tid] || []).forEach(w => addItem(w, tid, 'curated_museum'));
    });

    return items;
  }

  function normalizeArtworkRecord(raw) {
    const lang = getLang();
    const trackId = normalizeTrackId(raw.trackId, raw);
    const meta = getLocalizedTrackMeta(trackId, lang);
    const id = String(raw.id);
    const userLiked = likedIds.has(id);
    const extraDl = Number(extraDownloadsMap[id]) || 0;
    const serverRating = serverRatingsMap[id.toLowerCase()] || null;
    const i18nCurated = (lang !== 'zh' && CURATED_I18N_MAP[id] && CURATED_I18N_MAP[id][lang]) || null;

    const baseLikes = Math.max(
      12,
      Math.floor(Number(raw.likes ?? raw.upvotes ?? (36 + (stableHash(id) % 58))) || 42)
    );
    const baseReuses = Math.max(
      8,
      Math.floor(Number(raw.downloads ?? raw.reuses ?? raw.reuseCount ?? (48 + (stableHash(id + '_r') % 74))) || 56)
    );
    const likes = baseLikes + (userLiked ? 1 : 0);
    const serverDl = (serverRating && Number.isFinite(serverRating.downloads)) ? serverRating.downloads : 0;
    const reuses = Math.max(baseReuses + extraDl, serverDl);

    const { score, scoreText, liveRatingAvg, liveRatingCount, scoreBreakdown } = computeScoreAndBreakdown(
      raw,
      trackId,
      likes,
      reuses,
      userLiked,
      serverRating
    );
    const aiTags = computeAiTags(raw, trackId, score);

    const zhTitle = String(raw.title || 'GPD Top Skill 精选').trim();
    const localizedTitle = String((i18nCurated && i18nCurated.title) || (lang === 'en' && raw.titleEn) || (lang === 'ja' && raw.titleJa) || zhTitle).trim();
    const zhSummary = String(raw.summary || raw.desc || raw.errorFlowHighlight || zhTitle).trim();
    const summary = String((i18nCurated && i18nCurated.summary) || (lang === 'en' && raw.summaryEn) || (lang === 'ja' && raw.summaryJa) || zhSummary).trim();
    const desc = String((i18nCurated && i18nCurated.summary) || (lang === 'en' && raw.descEn) || (lang === 'ja' && raw.descJa) || raw.desc || raw.summary || raw.body || summary).trim();
    const guardrailNote = String(
      (i18nCurated && i18nCurated.guardrail) ||
      (lang === 'en' && raw.guardrailEn) ||
      (lang === 'ja' && raw.guardrailJa) ||
      raw.guardrailNote ||
      raw.errorFlowHighlight ||
      tUi(
        '防坑护栏：内置异常边界兜底、隐私脱敏与跨团队开箱即用校验清单',
        'Safety Guardrail: Built-in edge-case fallback, PII masking & cross-team checklist',
        '安全防護柵：境界ケース保護、個人情報マスキング＆他チーム共通チェックリスト内蔵',
        lang
      )
    ).trim();
    const template = String(
      raw.template ||
      raw.prompt ||
      raw.body ||
      raw.content ||
      `# ${zhTitle}\n\n${zhSummary}\n\n## 防坑护栏\n${guardrailNote}`
    ).trim();

    return {
      id,
      trackId,
      trackTitle: meta.title,
      trackMeta: meta,
      roleKey: trackId,
      category: trackId,
      wing: meta.mapId,
      mapId: meta.mapId,
      accentColor: meta.accentColor,
      icon: raw.icon || meta.icon,
      title: localizedTitle,
      titleZh: zhTitle,
      subtitle: String(raw.subtitle || raw.missionTitle || meta.shortTitle).trim(),
      author: String(raw.author || raw.authorName || raw.creator || tUi('绿洲共创伙伴', 'Oasis Contributor', 'オアシス共創メンバー', lang)).trim(),
      deptName: String(raw.deptName || raw.dept || raw.department || tUi('GPD 跨团队共创组', 'GPD Cross-Team Guild', 'GPD 部門横断チーム', lang)).trim(),
      summary,
      summaryZh: zhSummary,
      desc,
      guardrailNote,
      template,
      bundleFiles: Array.isArray(raw.bundleFiles) ? raw.bundleFiles : null,
      isPizza: Boolean(raw.isPizza || trackId === 'pizza'),
      synergyMultiplier: trackId === 'pizza' ? (Number(raw.synergyMultiplier) || 2.5) : null,
      starlightEarned: trackId === 'pizza' ? (Number(raw.starlightEarned) || 120) : null,
      layers: raw.layers || null,
      likes,
      userLiked,
      reuses,
      downloads: reuses,
      score,
      scoreText,
      liveRatingAvg,
      liveRatingCount,
      scoreBreakdown,
      aiTags,
      cleanlinessVerified: true,
      mine: Boolean(raw.mine || raw.isMine),
      source: raw.source || 'curated',
    };
  }

  function compareArtworksDesc(a, b) {
    if (b.score !== a.score) return b.score - a.score;
    const engB = (b.downloads || 0) + (b.likes || 0);
    const engA = (a.downloads || 0) + (a.likes || 0);
    if (engB !== engA) return engB - engA;
    if ((b.reuses || 0) !== (a.reuses || 0)) return (b.reuses || 0) - (a.reuses || 0);
    return String(a.id).localeCompare(String(b.id));
  }

  let catalogCache = null;
  let catalogCacheTs = 0;
  let catalogCacheMvpMode = null;
  let catalogCacheLang = null;
  const CATALOG_TTL_MS = 1200;

  function buildFullCatalog(forceRefresh = false) {
    const now = Date.now();
    const mvp = isMvpMode();
    const lang = getLang();
    if (!forceRefresh && catalogCache && catalogCacheMvpMode === mvp && catalogCacheLang === lang && (now - catalogCacheTs) < CATALOG_TTL_MS) {
      return catalogCache;
    }

    const activeTracks = getActiveTrackOrder();
    const rawItems = collectAllRawArtworks();
    const normalized = rawItems
      .map(normalizeArtworkRecord)
      .filter(item => activeTracks.includes(item.trackId));

    // Group by track, sort each wing strictly by score desc, assign corridor positions
    const byTrack = {
      pizza: [],
      architect: [],
      prod: [],
      biz: [],
    };
    normalized.forEach(item => {
      if (byTrack[item.trackId]) {
        byTrack[item.trackId].push(item);
      } else {
        byTrack.prod.push(item);
      }
    });

    activeTracks.forEach(tid => {
      const wing = byTrack[tid];
      wing.sort(compareArtworksDesc);
      const count = wing.length;
      wing.forEach((item, idx) => {
        item.rankInTrack = idx + 1;
        item.wingIndex = idx;
        item.corridorIndex = idx;
        item.corridorX = count <= 1 ? 0.50 : Number((0.10 + (idx / (count - 1)) * 0.80).toFixed(4));
        item.corridorY = 0.72;
      });
    });

    // Global ranked list strictly sorted by score descending
    const allRanked = normalized.slice().sort(compareArtworksDesc);
    allRanked.forEach((item, idx) => {
      item.rank = idx + 1;
      item.globalRank = idx + 1;
    });

    const byId = new Map();
    allRanked.forEach(item => byId.set(item.id, item));

    catalogCache = {
      allRanked,
      byTrack,
      byId,
      topShowcase: activeTracks.map(tid => byTrack[tid][0]).filter(Boolean),
    };
    catalogCacheTs = now;
    catalogCacheMvpMode = mvp;
    catalogCacheLang = lang;
    return catalogCache;
  }

  function refreshCatalog() {
    catalogCache = null;
    catalogCacheTs = 0;
    catalogCacheMvpMode = null;
    catalogCacheLang = null;
    const built = buildFullCatalog(true);
    updateFloatingHud();
    if (overviewOpen) renderOverviewModal();
    if (detailOpen && activeDetailId) {
      const item = built.byId.get(activeDetailId);
      if (item) renderDetailModal(item);
    }
    return built.allRanked;
  }

  function getTopShowcase() {
    return buildFullCatalog().topShowcase.map(item => ({ ...item }));
  }

  function getWingArtworks(trackId) {
    const tid = normalizeTrackId(trackId);
    if (isMvpMode() && tid === 'pizza') return [];
    const wing = buildFullCatalog().byTrack[tid] || [];
    return wing.map(item => ({ ...item }));
  }

  function getAllRanked(trackFilter = 'all') {
    const cat = buildFullCatalog();
    const tf = String(trackFilter || 'all').trim().toLowerCase();
    if (!tf || tf === 'all') {
      return cat.allRanked.map(item => ({ ...item }));
    }
    const tid = normalizeTrackId(tf);
    if (isMvpMode() && tid === 'pizza') return [];
    return (cat.byTrack[tid] || []).map((item, idx) => ({
      ...item,
      rank: idx + 1,
    }));
  }

  function getArtworkById(idOrItem) {
    if (!idOrItem) return null;
    const cat = buildFullCatalog();
    if (typeof idOrItem === 'string') {
      return cat.byId.get(idOrItem) || null;
    }
    if (typeof idOrItem === 'object') {
      if (idOrItem.id && cat.byId.has(idOrItem.id)) {
        return cat.byId.get(idOrItem.id);
      }
      return normalizeArtworkRecord(idOrItem);
    }
    return null;
  }

  // --------------------------------------------------------------------------
  // Zero-Dependency Real ZIP Builder & Artwork Download / Copy Helper
  // --------------------------------------------------------------------------
  let crcTableCache = null;
  function getCrc32Table() {
    if (crcTableCache) return crcTableCache;
    const tbl = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      tbl[n] = c >>> 0;
    }
    crcTableCache = tbl;
    return tbl;
  }

  function computeCrc32(bytes) {
    const tbl = getCrc32Table();
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) {
      c = tbl[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function buildStoreZipBlob(files) {
    const encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
    if (!encoder || typeof Blob === 'undefined') return null;

    const localParts = [];
    const centralParts = [];
    let offset = 0;

    files.forEach(file => {
      const nameBytes = encoder.encode(String(file.path || 'SKILL.md'));
      const dataBytes = encoder.encode(String(file.text || ''));
      const crc = computeCrc32(dataBytes);
      const size = dataBytes.length;

      const localHeader = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(localHeader.buffer);
      lv.setUint32(0, 0x04034B50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      localHeader.set(nameBytes, 30);

      localParts.push(localHeader, dataBytes);

      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(centralHeader.buffer);
      cv.setUint32(0, 0x02014B50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      centralHeader.set(nameBytes, 46);

      centralParts.push(centralHeader);
      offset += localHeader.length + dataBytes.length;
    });

    const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054B50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, eocd], { type: 'application/zip' });
  }

  function sanitizeFileBase(title) {
    const cleaned = String(title || 'oasis_museum_work')
      .replace(/[\\/:*?"<>|]+/g, '_')
      .replace(/\s+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 48);
    return cleaned || 'oasis_museum_work';
  }

  function copyToClipboardSafe(text) {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(String(text || '')).catch(() => {});
        return true;
      }
      if (typeof document !== 'undefined') {
        const ta = document.createElement('textarea');
        ta.value = String(text || '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function triggerBrowserBlobDownload(blob, fileName) {
    if (typeof document === 'undefined' || typeof URL === 'undefined' || !blob) return false;
    try {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try { document.body.removeChild(a); } catch (_) {}
        try { URL.revokeObjectURL(url); } catch (_) {}
      }, 450);
      return true;
    } catch (_) {
      return false;
    }
  }

  function showToast(message) {
    if (typeof document === 'undefined' || !document.body) return;
    ensureStyles();
    let el = document.getElementById(TOAST_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = TOAST_ID;
      el.className = 'ogm-toast';
      document.body.appendChild(el);
    }
    el.textContent = String(message || '');
    el.classList.add('show');
    if (toastTimerId) clearTimeout(toastTimerId);
    toastTimerId = setTimeout(() => {
      if (el) el.classList.remove('show');
    }, 3200);
  }

  function downloadArtwork(itemOrId) {
    const item = getArtworkById(itemOrId);
    if (!item) {
      showToast(tUi('⚠️ 未找到该 Top Skill，请刷新后再试', '⚠️ Skill not found, please refresh and try again', '⚠️ スキルが見つかりません。再読み込みしてお試しください'));
      return { ok: false, reason: 'not_found' };
    }

    copyToClipboardSafe(item.template || item.desc || item.title);
    try {
      if (global.DioramaAI && typeof global.DioramaAI.recordDownloadedSkillFingerprint === 'function') {
        global.DioramaAI.recordDownloadedSkillFingerprint({
          id: item.id,
          workId: item.id,
          title: item.titleZh || item.title,
          summary: item.summaryZh || item.summary,
          content: item.template || item.desc,
          body: item.template || item.desc,
        });
      }
    } catch (_) {}

    const econ = getEconomy();
    const ds = getDS();
    let downloadedFile = `${sanitizeFileBase(item.title)}_skill_pack.zip`;
    let didDownload = false;

    // 1. Prefer DioramaEconomy's official ZIP bundler if available
    if (econ && typeof econ.downloadSkillZipBundle === 'function') {
      try {
        const res = econ.downloadSkillZipBundle({
          id: item.id,
          title: item.title,
          authorName: item.author,
          deptName: item.deptName,
          role: item.trackId === 'architect' ? 'Architect' : (item.trackId === 'biz' ? 'BizDriver' : 'ProdBuilder'),
          summary: item.summary,
          content: item.template,
          body: item.template,
          bundleFiles: item.bundleFiles,
        });
        if (res && res.fileName) downloadedFile = res.fileName;
        didDownload = true;
      } catch (_) {}
    } else if (typeof global.openZipDownload === 'function') {
      try {
        global.openZipDownload(item);
        didDownload = true;
      } catch (_) {}
    } else if (typeof global.downloadArtwork === 'function' && global.downloadArtwork !== downloadArtwork) {
      try {
        global.downloadArtwork(item);
        didDownload = true;
      } catch (_) {}
    }

    // 2. Built-in zero-dependency Store .zip fallback (with .md fallback)
    if (!didDownload) {
      const skillMd = [
        '---',
        `title: "${item.title.replace(/"/g, '\\"')}"`,
        `track: "${item.trackMeta.title}"`,
        `score: ${item.scoreText}`,
        `author: "${item.author.replace(/"/g, '\\"')}"`,
        `department: "${item.deptName.replace(/"/g, '\\"')}"`,
        `ai_tags: [${item.aiTags.map(t => `"${t}"`).join(', ')}]`,
        'security_audit: "已批量清敏校验 · 零硬编码 Token / SSO"',
        '---',
        '',
        `# ${item.icon} ${item.title}`,
        '',
        `> 所属赛道：${item.trackMeta.icon} ${item.trackMeta.title} · 综合评分 ⭐ ${item.scoreText} / 5.00`,
        `> 创作署名：${item.author}（${item.deptName}） · 🛡️ 已批量清敏校验`,
        '',
        '## Skill 简介',
        item.summary,
        '',
        '## 完整 Prompt / 工作流 / 架构资产',
        item.template,
        '',
        '## 防坑护栏与评测点评',
        `- ${item.guardrailNote}`,
        `- ${item.scoreBreakdown.verdict}`,
        '',
      ].join('\n');

      const metaJson = JSON.stringify({
        id: item.id,
        title: item.title,
        trackId: item.trackId,
        trackTitle: item.trackMeta.title,
        score: item.score,
        aiTags: item.aiTags,
        cleanlinessVerified: true,
        author: item.author,
        deptName: item.deptName,
        scoreBreakdown: item.scoreBreakdown,
        exportedAt: new Date().toISOString(),
        exportedFrom: 'OasisTopSkill-v34',
      }, null, 2);

      const zipBlob = buildStoreZipBlob([
        { path: 'SKILL.md', text: skillMd },
        { path: 'top_skill_metadata.json', text: metaJson },
        { path: 'README.md', text: `# 📦 ${item.title}\n\n来自《绿洲工区 · GPD Top Skill》一键导出的复用技能包（🛡️ 已批量清敏校验）。\n可直接将 SKILL.md 放入你的助手技能库，试用后欢迎在每日状态板里给出真实试用评分！\n` },
      ]);

      if (zipBlob) {
        didDownload = triggerBrowserBlobDownload(zipBlob, downloadedFile);
      } else if (typeof Blob !== 'undefined') {
        downloadedFile = `${sanitizeFileBase(item.title)}.md`;
        didDownload = triggerBrowserBlobDownload(new Blob([skillMd], { type: 'text/markdown;charset=utf-8' }), downloadedFile);
      }
    }

    // 3. Award subtle state reuse progress (if matching core exhibit) + local counter
    extraDownloadsMap[item.id] = (Number(extraDownloadsMap[item.id]) || 0) + 1;
    persistDownloads();

    let bonusMsg = '';
    if (ds && typeof ds.reuseGalleryExhibit === 'function') {
      try {
        const res = ds.reuseGalleryExhibit(item.id, { silent: true });
        if (res && res.ok && Number(res.rewardPoints) > 0) {
          bonusMsg = ` · 首次复用 +${res.rewardPoints}✨`;
        }
      } catch (_) {}
    }

    // 4. Non-blocking real download tracking -> queues item for user's next-day login star rating modal
    const peerId = (global.OasisModules && global.OasisModules.LiveCoop && typeof global.OasisModules.LiveCoop.getMyPeerId === 'function')
      ? (global.OasisModules.LiveCoop.getMyPeerId() || '')
      : (getLiveCoopModule() && typeof getLiveCoopModule().getMyPeerId === 'function' ? (getLiveCoopModule().getMyPeerId() || '') : '');
    const trackTitle = item.trackTitle || (item.trackMeta && item.trackMeta.title) || item.trackId || '';
    try {
      const dc = (global.OasisModules && global.OasisModules.DailyCheckin) || global.OasisDailyCheckin;
      if (dc && typeof dc.recordDownloadedWorkLocal === 'function') {
        dc.recordDownloadedWorkLocal({
          workId: item.id,
          title: item.title,
          category: trackTitle,
        });
      }
    } catch (_) {}
    try {
      if (canCallApi()) {
        global.fetch(buildApiUrl('/api/oasis/download_work'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workId: item.id,
            title: item.title,
            category: trackTitle,
            peerId,
          }),
          keepalive: true,
        }).then((res) => {
          if (res && res.ok) return res.json().catch(() => null);
          return null;
        }).then((data) => {
          if (data && data.ok) {
            applyServerRatings(data.work || data, true);
          }
        }).catch(() => {});
      }
    } catch (_) {}

    try {
      if (typeof global.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        global.dispatchEvent(new CustomEvent('oasis:work-downloaded', {
          detail: { workId: item.id, title: item.title, category: trackTitle, peerId },
        }));
      }
    } catch (_) {}

    refreshCatalog();
    showToast(tUi(
      `📦 已下载《${downloadedFile}》并复制提示词到剪贴板${bonusMsg}`,
      `📦 Downloaded "${downloadedFile}" & copied prompt to clipboard${bonusMsg}`,
      `📦 「${downloadedFile}」をダウンロード＆プロンプトをコピーしました${bonusMsg}`
    ));
    return { ok: true, fileName: downloadedFile, itemId: item.id };
  }

  function isArtworkLiked(id) {
    return likedIds.has(String(id || ''));
  }

  function likeArtwork(itemOrId) {
    const item = getArtworkById(itemOrId);
    if (!item) return { ok: false };
    const id = item.id;
    let nowLiked = false;
    if (likedIds.has(id)) {
      likedIds.delete(id);
      nowLiked = false;
    } else {
      likedIds.add(id);
      nowLiked = true;
    }
    persistLikes();
    refreshCatalog();

    const updated = getArtworkById(id) || item;
    showToast(nowLiked
      ? tUi(
          `👍 已为《${updated.title}》点赞共鸣！当前 ⭐ ${updated.scoreText} 分（👍 ${updated.likes}）`,
          `👍 Liked "${updated.title}"! Score ⭐ ${updated.scoreText} (👍 ${updated.likes})`,
          `👍 「${updated.title}」に共感いいね！現在 ⭐ ${updated.scoreText}（👍 ${updated.likes}）`
        )
      : tUi(
          `已取消对《${updated.title}》的点赞`,
          `Removed like on "${updated.title}"`,
          `「${updated.title}」のいいねを取り消しました`
        )
    );
    return { ok: true, liked: nowLiked, likes: updated.likes, score: updated.score };
  }

  // --------------------------------------------------------------------------
  // Map Navigation & Wing Positioning
  // --------------------------------------------------------------------------
  function navigateToGalleryMap(targetMapId, opts = {}) {
    let dest = String(targetMapId || 'gallery').trim().toLowerCase();
    if (isMvpMode() && dest === 'gallery_pizza') {
      dest = 'gallery';
    }
    const ds = getDS();
    const eng = getEngine();
    let switched = false;

    const navOpts = Object.assign({ force: true }, opts);

    // 1. Try engine-level enterMap / switchMap first (supports dynamic wings)
    if (eng && typeof eng.enterMap === 'function') {
      try {
        const r = eng.enterMap(dest, navOpts);
        if (r !== false) switched = true;
      } catch (_) {}
    }
    if (!switched && eng && typeof eng.switchMap === 'function') {
      try {
        const r = eng.switchMap(dest, navOpts);
        if (r !== false) switched = true;
      } catch (_) {}
    }

    // 2. Try DioramaState / OasisState switchMap
    if (!switched && ds && typeof ds.switchMap === 'function') {
      try {
        const r = ds.switchMap(dest, navOpts);
        if (r !== false) switched = true;
      } catch (_) {}
    }

    // 3. Emit cross-module navigation events so scene_engine.js can respond cleanly
    try {
      if (typeof global.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        global.dispatchEvent(new CustomEvent('oasis:gallery-navigate', {
          detail: Object.assign({ mapId: dest }, navOpts),
        }));
      }
    } catch (_) {}

    if (ds && typeof ds.emit === 'function') {
      try {
        ds.emit('gallery:navigate', Object.assign({ mapId: dest }, navOpts));
      } catch (_) {}
    }

    // 4. Fallback to central Top Skill hall if sub-wing isn't registered in MAPS yet
    if (!switched && dest !== 'gallery' && ds && typeof ds.switchMap === 'function') {
      try {
        ds.switchMap('gallery', { force: true });
      } catch (_) {}
    }

    if (switched) {
      onMapChanged(dest);
    }

    return switched;
  }

  function locateArtworkInWing(itemOrId) {
    const item = getArtworkById(itemOrId);
    if (!item) return false;

    const targetMap = item.mapId || getTrackMeta(item.trackId).mapId;
    const spawnPt = { x: item.corridorX ?? 0.5, y: item.corridorY ?? 0.72 };
    const eng = getEngine();

    closeAll();

    if (currentMapId === targetMap) {
      if (eng && typeof eng.focusGalleryArtwork === 'function') {
        try { eng.focusGalleryArtwork(item.id, item.corridorIndex); } catch (_) {}
      } else if (eng && typeof eng.walkTo === 'function') {
        try { eng.walkTo(spawnPt.x, spawnPt.y); } catch (_) {}
      }
    } else {
      navigateToGalleryMap(targetMap, {
        spawn: spawnPt,
        artworkId: item.id,
        corridorIndex: item.corridorIndex,
        trackId: item.trackId,
      });
    }

    try {
      if (typeof global.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        global.dispatchEvent(new CustomEvent('oasis:gallery-focus-artwork', {
          detail: {
            artworkId: item.id,
            trackId: item.trackId,
            mapId: targetMap,
            corridorIndex: item.corridorIndex,
            x: spawnPt.x,
            y: spawnPt.y,
          },
        }));
      }
    } catch (_) {}

    showToast(tUi(
      `🚶 正在前往【${item.trackMeta.icon} ${item.trackMeta.title}】第 #${item.rankInTrack} 号展位：《${item.title}》`,
      `🚶 Walking to [${item.trackMeta.icon} ${item.trackMeta.title}] Booth #${item.rankInTrack}: "${item.title}"`,
      `🚶 【${item.trackMeta.icon} ${item.trackMeta.title}】展示枠 #${item.rankInTrack}「${item.title}」へ移動中`
    ));
    return true;
  }

  // --------------------------------------------------------------------------
  // Bespoke High-Contrast Futuristic Museum Preview SVG Plate Generator
  // (Warm Ivory Gallery Matte + Crisp Ink + Track Holographic Vector Art)
  // --------------------------------------------------------------------------
  function buildMuseumPreviewSvg(item) {
    const meta = item.trackMeta || getTrackMeta(item.trackId);
    const accent = meta.accentColor;
    const light = meta.lightingTheme;
    const h = stableHash(item.id);
    const badgeNum = String(item.globalRank || item.rank || 1).padStart(2, '0');

    let artBody = '';

    if (item.isPizza || item.trackId === 'pizza') {
      const layers = item.layers || {};
      const archTitle = esc((layers.architect && layers.architect.title) || '研发底座 · 稳态架构胚子').slice(0, 16);
      const prodTitle = esc((layers.prod_builder && layers.prod_builder.title) || '产品体验 · 浓香芝士流').slice(0, 16);
      const bizTitle = esc((layers.biz_driver && layers.biz_driver.title) || '业务增长 · 金牌秘料层').slice(0, 16);
      const multStr = `${(Number(item.synergyMultiplier) || 2.5).toFixed(1)}×`;

      artBody = `
        <!-- Futuristic Solar Museum Halo -->
        <circle cx="230" cy="148" r="108" fill="${light.wallTint}" stroke="#1E1B18" stroke-width="2" stroke-dasharray="6 5" opacity="0.9"/>
        <circle cx="230" cy="148" r="90" fill="#FFFDF7" stroke="${accent}" stroke-width="2.5"/>
        <!-- 3-Layer Artisan Co-Creation Pizza -->
        <circle cx="230" cy="148" r="76" fill="#F6B95E" stroke="#1E1B18" stroke-width="3"/>
        <circle cx="230" cy="148" r="62" fill="#E35D3B" stroke="#1E1B18" stroke-width="2.2"/>
        <circle cx="230" cy="148" r="53" fill="#FDE68A" stroke="#1E1B18" stroke-width="1.8"/>
        <!-- Slice Dividers -->
        <line x1="230" y1="72" x2="230" y2="224" stroke="#1E1B18" stroke-width="1.8" stroke-dasharray="4 4"/>
        <line x1="164" y1="110" x2="296" y2="186" stroke="#1E1B18" stroke-width="1.8" stroke-dasharray="4 4"/>
        <line x1="296" y1="110" x2="164" y2="186" stroke="#1E1B18" stroke-width="1.8" stroke-dasharray="4 4"/>
        <!-- Crisp Toppings -->
        <circle cx="206" cy="126" r="10" fill="#D9532F" stroke="#1E1B18" stroke-width="2"/>
        <circle cx="256" cy="128" r="10" fill="#D9532F" stroke="#1E1B18" stroke-width="2"/>
        <circle cx="212" cy="172" r="10" fill="#D9532F" stroke="#1E1B18" stroke-width="2"/>
        <circle cx="254" cy="170" r="10" fill="#D9532F" stroke="#1E1B18" stroke-width="2"/>
        <ellipse cx="230" cy="116" rx="9" ry="5" fill="#2F9E68" stroke="#1E1B18" stroke-width="1.8" transform="rotate(-18 230 116)"/>
        <ellipse cx="195" cy="152" rx="9" ry="5" fill="#2F9E68" stroke="#1E1B18" stroke-width="1.8" transform="rotate(24 195 152)"/>
        <ellipse cx="265" cy="152" rx="9" ry="5" fill="#2F9E68" stroke="#1E1B18" stroke-width="1.8" transform="rotate(-24 265 152)"/>
        <ellipse cx="230" cy="182" rx="9" ry="5" fill="#2F9E68" stroke="#1E1B18" stroke-width="1.8" transform="rotate(14 230 182)"/>
        <!-- Center Multiplier Stamp -->
        <circle cx="230" cy="148" r="22" fill="#FFF8EA" stroke="#1E1B18" stroke-width="2.5"/>
        <text x="230" y="154" text-anchor="middle" font-size="14" font-weight="900" fill="#D9532F">${esc(multStr)}</text>
        <!-- Telemetry Callout Cards -->
        <line x1="316" y1="95" x2="348" y2="80" stroke="#1E1B18" stroke-width="2"/>
        <rect x="348" y="56" width="186" height="44" rx="10" fill="#FEF3C7" stroke="#1E1B18" stroke-width="2.2"/>
        <text x="360" y="74" font-size="11" font-weight="900" fill="#92400E">🫓 LAYER 1 · ARCHITECT</text>
        <text x="360" y="91" font-size="11.5" font-weight="800" fill="#1E1B18">${archTitle}</text>

        <line x1="324" y1="148" x2="348" y2="148" stroke="#1E1B18" stroke-width="2"/>
        <rect x="348" y="126" width="186" height="44" rx="10" fill="#FDE8DF" stroke="#1E1B18" stroke-width="2.2"/>
        <text x="360" y="144" font-size="11" font-weight="900" fill="#9E2F1B">🍅 LAYER 2 · PRODBUILDER</text>
        <text x="360" y="161" font-size="11.5" font-weight="800" fill="#1E1B18">${prodTitle}</text>

        <line x1="316" y1="201" x2="348" y2="216" stroke="#1E1B18" stroke-width="2"/>
        <rect x="348" y="196" width="186" height="44" rx="10" fill="#DCFCE7" stroke="#1E1B18" stroke-width="2.2"/>
        <text x="360" y="214" font-size="11" font-weight="900" fill="#166534">🌶️ LAYER 3 · BIZDRIVER</text>
        <text x="360" y="231" font-size="11.5" font-weight="800" fill="#1E1B18">${bizTitle}</text>
      `;
    } else if (item.trackId === 'architect') {
      const p99 = 120 + (h % 95);
      artBody = `
        <!-- Futuristic Architecture Topology Diagram -->
        <rect x="38" y="54" width="124" height="58" rx="12" fill="#DBEAFE" stroke="#1E1B18" stroke-width="2.4"/>
        <text x="100" y="78" text-anchor="middle" font-size="11" font-weight="900" fill="#1E3A8A">⚡ INPUT GATEWAY</text>
        <text x="100" y="98" text-anchor="middle" font-size="11" font-weight="800" fill="#1E1B18">Schema + PDPA 脱敏</text>

        <path d="M162 83 L210 83 L210 142 L232 142" fill="none" stroke="#1E1B18" stroke-width="2.5"/>
        <polygon points="232,136 244,142 232,148" fill="#1D6FD8"/>

        <rect x="244" y="94" width="150" height="96" rx="16" fill="#FFFDF7" stroke="#1E1B18" stroke-width="2.8"/>
        <rect x="254" y="104" width="130" height="24" rx="7" fill="#1D6FD8" stroke="#1E1B18" stroke-width="1.8"/>
        <text x="319" y="120" text-anchor="middle" font-size="11" font-weight="900" fill="#FFFDF7">🛡️ MULTI-AGENT CORE</text>
        <text x="319" y="146" text-anchor="middle" font-size="12" font-weight="900" fill="#1E1B18">Error Flow 护栏引擎</text>
        <text x="319" y="165" text-anchor="middle" font-size="11" font-weight="700" fill="#5A4634">P99 ${p99}ms · 自动熔断</text>
        <rect x="266" y="173" width="106" height="8" rx="4" fill="#DBEAFE" stroke="#1E1B18" stroke-width="1.4"/>
        <rect x="266" y="173" width="88" height="8" rx="4" fill="#1D6FD8"/>

        <path d="M394 124 L424 124 L424 88 L442 88" fill="none" stroke="#1E1B18" stroke-width="2.5"/>
        <polygon points="442,82 454,88 442,94" fill="#15803D"/>
        <rect x="454" y="60" width="90" height="54" rx="12" fill="#DCFCE7" stroke="#1E1B18" stroke-width="2.2"/>
        <text x="499" y="83" text-anchor="middle" font-size="11" font-weight="900" fill="#14532D">✅ 黄金回归</text>
        <text x="499" y="100" text-anchor="middle" font-size="11" font-weight="800" fill="#1E1B18">99.2% 稳态</text>

        <path d="M394 164 L424 164 L424 202 L442 202" fill="none" stroke="#1E1B18" stroke-width="2.5" stroke-dasharray="5 3"/>
        <polygon points="442,196 454,202 442,208" fill="#D97706"/>
        <rect x="454" y="174" width="90" height="54" rx="12" fill="#FEF3C7" stroke="#1E1B18" stroke-width="2.2"/>
        <text x="499" y="197" text-anchor="middle" font-size="11" font-weight="900" fill="#92400E">🛟 无感兜底</text>
        <text x="499" y="214" text-anchor="middle" font-size="11" font-weight="800" fill="#1E1B18">缓存 / 拒答</text>

        <rect x="38" y="172" width="154" height="56" rx="12" fill="#F3E7CC" stroke="#1E1B18" stroke-width="2.2"/>
        <text x="115" y="195" text-anchor="middle" font-size="11" font-weight="900" fill="#1E1B18">📦 SKILL BUNDLE READY</text>
        <text x="115" y="214" text-anchor="middle" font-size="11" font-weight="700" fill="#5A4634">已复用 ${item.reuses} 次 · 开箱即接</text>
      `;
    } else if (item.trackId === 'prod') {
      artBody = `
        <!-- Futuristic Product Studio Wireframe Exhibit -->
        <rect x="42" y="54" width="236" height="178" rx="16" fill="#FFFDF7" stroke="#1E1B18" stroke-width="2.8"/>
        <rect x="42" y="54" width="236" height="30" rx="14" fill="#EDE9FE" stroke="#1E1B18" stroke-width="2.4"/>
        <circle cx="60" cy="69" r="5" fill="#EA580C" stroke="#1E1B18" stroke-width="1.5"/>
        <circle cx="76" cy="69" r="5" fill="#F59E0B" stroke="#1E1B18" stroke-width="1.5"/>
        <circle cx="92" cy="69" r="5" fill="#15803D" stroke="#1E1B18" stroke-width="1.5"/>
        <text x="176" y="73" text-anchor="middle" font-size="10.5" font-weight="900" fill="#4C1D95">PROTOTYPE STUDIO · LIVE</text>

        <rect x="58" y="98" width="204" height="44" rx="10" fill="#F6F1FF" stroke="#7C3AED" stroke-width="2"/>
        <text x="72" y="117" font-size="11.5" font-weight="900" fill="#4C1D95">✨ AI-Native 3步极速体验流</text>
        <text x="72" y="133" font-size="10.5" font-weight="700" fill="#5A4634">EN / ZH / MS / ID 自动防溢出</text>

        <rect x="58" y="152" width="96" height="64" rx="10" fill="#FEF3C7" stroke="#1E1B18" stroke-width="2"/>
        <text x="106" y="176" text-anchor="middle" font-size="11" font-weight="900" fill="#92400E">弱网保稿</text>
        <text x="106" y="198" text-anchor="middle" font-size="15" font-weight="900" fill="#1E1B18">-60% 流失</text>

        <rect x="166" y="152" width="96" height="64" rx="10" fill="#DCFCE7" stroke="#1E1B18" stroke-width="2"/>
        <text x="214" y="176" text-anchor="middle" font-size="11" font-weight="900" fill="#166534">原型交付</text>
        <text x="214" y="198" text-anchor="middle" font-size="15" font-weight="900" fill="#1E1B18">15 min</text>

        <!-- Flow Arrow & Checklist Card -->
        <path d="M278 142 L314 142" stroke="#1E1B18" stroke-width="2.6"/>
        <polygon points="314,136 326,142 314,148" fill="#7C3AED"/>

        <rect x="330" y="62" width="212" height="162" rx="16" fill="#F3E7CC" stroke="#1E1B18" stroke-width="2.5"/>
        <text x="348" y="88" font-size="12" font-weight="900" fill="#1E1B18">🚀 体验护栏验收清单</text>
        <rect x="348" y="100" width="176" height="28" rx="8" fill="#FFFDF7" stroke="#1E1B18" stroke-width="1.8"/>
        <text x="360" y="118" font-size="11" font-weight="800" fill="#166534">✓ 多语种长词 1.4× 防撑爆</text>
        <rect x="348" y="136" width="176" height="28" rx="8" fill="#FFFDF7" stroke="#1E1B18" stroke-width="1.8"/>
        <text x="360" y="154" font-size="11" font-weight="800" fill="#4C1D95">✓ 空态 / 断网优雅引导提示</text>
        <rect x="348" y="172" width="176" height="28" rx="8" fill="#FFFDF7" stroke="#1E1B18" stroke-width="1.8"/>
        <text x="360" y="190" font-size="11" font-weight="800" fill="#92400E">✓ Prompt 模板一键复制复用</text>
      `;
    } else {
      const liftPct = 22 + (h % 18);
      artBody = `
        <!-- Futuristic Growth Telemetry & ROI Exhibit -->
        <rect x="42" y="54" width="296" height="178" rx="16" fill="#FFFDF7" stroke="#1E1B18" stroke-width="2.6"/>
        <text x="60" y="80" font-size="12" font-weight="900" fill="#14532D">📈 SEA GROWTH & ROI TELEMETRY</text>
        <!-- Bar Chart -->
        <line x1="60" y1="204" x2="318" y2="204" stroke="#1E1B18" stroke-width="2.2"/>
        <rect x="74" y="164" width="32" height="40" rx="6" fill="#F3E7CC" stroke="#1E1B18" stroke-width="2"/>
        <rect x="122" y="142" width="32" height="62" rx="6" fill="#A7F3D0" stroke="#1E1B18" stroke-width="2"/>
        <rect x="170" y="122" width="32" height="82" rx="6" fill="#6EE7B7" stroke="#1E1B18" stroke-width="2"/>
        <rect x="218" y="102" width="32" height="102" rx="6" fill="#34D399" stroke="#1E1B18" stroke-width="2"/>
        <rect x="266" y="88" width="36" height="116" rx="6" fill="#15803D" stroke="#1E1B18" stroke-width="2.2"/>
        <!-- Growth Trend Curve -->
        <polyline points="90,158 138,136 186,116 234,96 284,80" fill="none" stroke="#D97706" stroke-width="3.2"/>
        <circle cx="284" cy="80" r="6" fill="#F59E0B" stroke="#1E1B18" stroke-width="2"/>
        <text x="284" y="70" text-anchor="middle" font-size="11.5" font-weight="900" fill="#14532D">+${liftPct}%</text>

        <!-- Right Metric Cards -->
        <rect x="354" y="54" width="188" height="82" rx="14" fill="#DCFCE7" stroke="#1E1B18" stroke-width="2.4"/>
        <text x="372" y="79" font-size="11" font-weight="900" fill="#14532D">🌏 GPD 底盘复用率</text>
        <text x="372" y="108" font-size="24" font-weight="900" fill="#1E1B18">60%+</text>
        <text x="454" y="108" font-size="11" font-weight="800" fill="#166534">5天冷启动</text>

        <rect x="354" y="150" width="188" height="82" rx="14" fill="#FEF3C7" stroke="#1E1B18" stroke-width="2.4"/>
        <text x="372" y="175" font-size="11" font-weight="900" fill="#92400E">🛡️ 防刷量止损护栏</text>
        <text x="372" y="198" font-size="12.5" font-weight="900" fill="#1E1B18">剔除尝鲜水分 · 真留存</text>
        <text x="372" y="218" font-size="11" font-weight="700" fill="#5A4634">已复用 ${item.reuses} 次 · 实证有效</text>
      `;
    }

    return `
      <svg class="ogm-plaque-svg" viewBox="0 0 580 282" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(item.title)}">
        <defs>
          <pattern id="ogmGrid_${esc(item.id.replace(/[^a-zA-Z0-9_]/g, ''))}" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#E7DAC1" stroke-width="1"/>
          </pattern>
        </defs>
        <rect x="0" y="0" width="580" height="282" rx="16" fill="#FFFDF7"/>
        <rect x="0" y="0" width="580" height="282" rx="16" fill="url(#ogmGrid_${esc(item.id.replace(/[^a-zA-Z0-9_]/g, ''))})"/>
        <!-- Top Spotlight Arch -->
        <path d="M 110 0 L 470 0 L 520 44 L 60 44 Z" fill="${light.beamColor}"/>
        <!-- Top Header Strip -->
        <rect x="18" y="14" width="236" height="26" rx="13" fill="${meta.accentBg}" stroke="#1E1B18" stroke-width="2"/>
        <text x="136" y="31" text-anchor="middle" font-size="11.5" font-weight="900" fill="${meta.accentInk}">${esc(meta.icon)} ${esc(meta.title)} · #${badgeNum}</text>

        <rect x="438" y="14" width="124" height="26" rx="13" fill="#FEF3C7" stroke="#1E1B18" stroke-width="2"/>
        <text x="500" y="31" text-anchor="middle" font-size="12" font-weight="900" fill="#92400E">⭐ ${esc(item.scoreText)} / 5.00</text>

        ${artBody}

        <!-- Bottom Warm Parchment Verification Rail -->
        <rect x="18" y="246" width="544" height="24" rx="8" fill="#F3E7CC" stroke="#1E1B18" stroke-width="1.8"/>
        <text x="32" y="262" font-size="11" font-weight="800" fill="#1E1B18">${esc(tUi('🏆 GPD TOP SKILL · 🛡️ 已批量清敏校验', '🏆 GPD TOP SKILL · 🛡️ Sanitized & Verified', '🏆 GPD TOP SKILL · 🛡️ 機密検査済'))}</text>
        <text x="548" y="262" text-anchor="end" font-size="11" font-weight="900" fill="${accent}">${esc(item.scoreBreakdown.starIcons)} · ${esc(tUi('展馆 TOP', 'WING TOP', '館内 TOP'))} #${item.rankInTrack || 1}</text>
      </svg>
    `;
  }

  // --------------------------------------------------------------------------
  // Self-Contained Warm Storybook Parchment + Bold Black Border CSS
  // Strictly ZERO blur filters, ZERO dark-navy backgrounds!
  // --------------------------------------------------------------------------
  function ensureStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
/* === Collapsible Floating Top-Right GPD Top Skill HUD Cluster (offset left of #oasis-pet-hub-fab) === */
#${FLOATING_HUD_ID} {
  position: fixed;
  top: 58px;
  right: 114px;
  z-index: 420;
  display: none;
  align-items: center;
  gap: 8px;
  flex-wrap: nowrap;
  justify-content: flex-end;
  pointer-events: auto;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
}
#${FLOATING_HUD_ID}.visible {
  display: inline-flex;
  animation: ogmFloatIn 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes ogmFloatIn {
  0% { opacity: 0; transform: translateY(-8px) scale(0.96); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}

.ogm-hud-pill-group {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 6px 4px 12px;
  border-radius: 999px;
  background: #FFF8EA;
  border: 2.5px solid #1E1B18;
  box-shadow: 3px 3px 0 #1E1B18;
  color: #1E1B18;
}
.ogm-hud-pill-group.is-collapsed {
  padding: 3px 5px 3px 10px;
  gap: 4px;
}
.ogm-hud-main-trigger {
  appearance: none;
  border: none;
  background: transparent;
  padding: 3px 4px;
  margin: 0;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #1E1B18;
  font-size: 12.5px;
  font-weight: 900;
  cursor: pointer;
  white-space: nowrap;
}
.ogm-hud-main-trigger:hover {
  color: #92400E;
}
.ogm-hud-collapse-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border-radius: 999px;
  background: #F3E7CC;
  border: 2px solid #1E1B18;
  color: #1E1B18;
  font-size: 11px;
  font-weight: 900;
  line-height: 1;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 0.12s ease, transform 0.1s ease;
}
.ogm-hud-collapse-btn:hover {
  background: #FDE68A;
  transform: scale(1.06);
}

.ogm-float-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 12px;
  border-radius: 999px;
  background: #FFF8EA;
  border: 2.5px solid #1E1B18;
  box-shadow: 3px 3px 0 #1E1B18;
  color: #1E1B18;
  font-size: 12.5px;
  font-weight: 900;
  letter-spacing: 0.2px;
  cursor: pointer;
  user-select: none;
  transition: transform 0.1s ease, box-shadow 0.1s ease, background-color 0.14s ease;
}
.ogm-float-btn:hover {
  background: #FEF3C7;
  transform: translate(-1px, -1px);
  box-shadow: 5px 5px 0 #1E1B18;
}
.ogm-float-btn:active {
  transform: translate(2px, 2px);
  box-shadow: 2px 2px 0 #1E1B18;
}
.ogm-float-btn.return-hall {
  background: #F3E7CC;
  padding: 9px 13px;
  font-size: 13px;
}
.ogm-float-btn.return-hall:hover {
  background: #FDE8DF;
}
.ogm-count-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 8px;
  border-radius: 999px;
  background: #F59E0B;
  border: 2px solid #1E1B18;
  color: #1E1B18;
  font-size: 11.5px;
  font-weight: 900;
  line-height: 1.25;
}
.ogm-wing-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  border: 2px solid #1E1B18;
  font-size: 11px;
  font-weight: 900;
}

/* === Shared Modal Scrim & Warm Parchment Board (ZERO blur, ZERO dark navy) === */
.ogm-overlay {
  position: fixed;
  inset: 0;
  z-index: 10900;
  background: rgba(38, 28, 18, 0.54);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  box-sizing: border-box;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  color: #1E1B18;
}
.ogm-overlay.detail-layer {
  z-index: 10960;
  background: rgba(34, 24, 15, 0.62);
}
.ogm-overlay *, .ogm-overlay *::before, .ogm-overlay *::after {
  box-sizing: border-box;
}

.ogm-board {
  width: min(1060px, 96vw);
  max-height: 90vh;
  background: #FFF8EA;
  border: 3px solid #1E1B18;
  border-radius: 22px;
  box-shadow: 6px 6px 0 #1E1B18;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: ogmBoardPop 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}
.ogm-board.detail-board {
  width: min(980px, 95vw);
  max-height: 92vh;
}
@keyframes ogmBoardPop {
  0% { opacity: 0; transform: translateY(12px) scale(0.97); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}

/* Modal Header */
.ogm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 15px 20px;
  background: #F3E7CC;
  border-bottom: 3px solid #1E1B18;
  flex-shrink: 0;
  flex-wrap: wrap;
}
.ogm-header-left {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.ogm-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.ogm-title {
  margin: 0;
  font-size: 20px;
  font-weight: 900;
  color: #1E1B18;
  line-height: 1.2;
}
.ogm-subtitle {
  font-size: 12.5px;
  font-weight: 700;
  color: #5A4634;
}
.ogm-stat-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 999px;
  background: #FFF8EA;
  border: 2px solid #1E1B18;
  font-size: 11.5px;
  font-weight: 900;
  color: #1E1B18;
}
.ogm-stat-pill.gold {
  background: #FEF3C7;
  color: #92400E;
}

/* Buttons */
.ogm-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 7px 13px;
  border-radius: 11px;
  background: #FFF8EA;
  border: 2px solid #1E1B18;
  box-shadow: 3px 3px 0 #1E1B18;
  color: #1E1B18;
  font-size: 12.5px;
  font-weight: 900;
  cursor: pointer;
  white-space: nowrap;
  user-select: none;
  transition: transform 0.08s ease, box-shadow 0.08s ease, background-color 0.12s ease;
}
.ogm-btn:hover {
  background: #FEF3C7;
  transform: translate(-1px, -1px);
  box-shadow: 4px 4px 0 #1E1B18;
}
.ogm-btn:active {
  transform: translate(2px, 2px);
  box-shadow: 1px 1px 0 #1E1B18;
}
.ogm-btn.primary {
  background: #F59E0B;
  color: #1E1B18;
}
.ogm-btn.primary:hover {
  background: #FBBF24;
}
.ogm-btn.emerald {
  background: #DCFCE7;
  color: #14532D;
}
.ogm-btn.emerald:hover {
  background: #BBF7D0;
}
.ogm-btn.sky {
  background: #DBEAFE;
  color: #1E3A8A;
}
.ogm-btn.sky:hover {
  background: #BFDBFE;
}
.ogm-btn.liked {
  background: #FDE8DF;
  color: #9A2A0E;
}
.ogm-btn.close-x {
  background: #FDE8DF;
  color: #8C2D12;
  padding: 7px 12px;
  font-size: 13px;
}

/* Filter Tabs Row */
.ogm-tabs-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 20px;
  background: #FAF0DA;
  border-bottom: 2px solid #1E1B18;
  flex-wrap: wrap;
  flex-shrink: 0;
}
.ogm-tabs {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.ogm-tab {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 13px;
  border-radius: 999px;
  background: #FFF8EA;
  border: 2px solid #1E1B18;
  box-shadow: 2px 2px 0 #1E1B18;
  color: #1E1B18;
  font-size: 12.5px;
  font-weight: 900;
  cursor: pointer;
  transition: transform 0.08s ease, background-color 0.12s ease;
}
.ogm-tab:hover {
  background: #FEF3C7;
}
.ogm-tab.active {
  background: #1E1B18;
  color: #FFF8EA;
  box-shadow: 2px 2px 0 #D97706;
}
.ogm-tab-cnt {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  padding: 0 6px;
  height: 18px;
  border-radius: 999px;
  background: #F3E7CC;
  color: #1E1B18;
  font-size: 11px;
  font-weight: 900;
}
.ogm-tab.active .ogm-tab-cnt {
  background: #F59E0B;
  color: #1E1B18;
}

.ogm-sort-note {
  font-size: 12px;
  font-weight: 800;
  color: #5A4634;
}

/* Scrollable Ranked List Body */
.ogm-body {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 16px 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: #FFF8EA;
}

/* Ranked Artwork Card */
.ogm-rank-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 14px;
  align-items: center;
  padding: 14px 16px;
  border-radius: 16px;
  background: #F3E7CC;
  border: 2px solid #1E1B18;
  box-shadow: 3px 3px 0 #1E1B18;
  transition: transform 0.1s ease, background-color 0.12s ease;
}
.ogm-rank-card:hover {
  background: #FFFDF6;
  transform: translate(-1px, -1px);
  box-shadow: 4px 4px 0 #1E1B18;
}
.ogm-rank-card.top-1 {
  background: #FEF3C7;
  border-width: 2.5px;
}
.ogm-rank-card.top-2 {
  background: #FAF2DF;
}
.ogm-rank-card.top-3 {
  background: #FBF0DC;
}

.ogm-rank-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 78px;
}
.ogm-medal {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 62px;
  padding: 4px 10px;
  border-radius: 999px;
  background: #FFF8EA;
  border: 2px solid #1E1B18;
  font-size: 13px;
  font-weight: 900;
  color: #1E1B18;
}
.ogm-medal.rank-1 { background: #FBBF24; color: #1E1B18; }
.ogm-medal.rank-2 { background: #E5E7EB; color: #1E1B18; }
.ogm-medal.rank-3 { background: #FDBA74; color: #1E1B18; }

.ogm-score-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  padding: 4px 9px;
  border-radius: 10px;
  background: #FFFDF7;
  border: 2px solid #1E1B18;
  font-size: 12.5px;
  font-weight: 900;
  color: #92400E;
  white-space: nowrap;
}

.ogm-card-main {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.ogm-card-top {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.ogm-track-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 9px;
  border-radius: 999px;
  border: 2px solid #1E1B18;
  font-size: 11px;
  font-weight: 900;
  white-space: nowrap;
}
.ogm-card-title {
  margin: 0;
  font-size: 15.5px;
  font-weight: 900;
  color: #1E1B18;
  line-height: 1.3;
  cursor: pointer;
}
.ogm-card-title:hover {
  text-decoration: underline;
}
.ogm-card-meta {
  font-size: 12px;
  font-weight: 700;
  color: #5A4634;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.ogm-card-desc {
  margin: 0;
  font-size: 12.5px;
  font-weight: 600;
  color: #3B2E22;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ogm-ai-tags {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 2px;
}
.ogm-ai-tag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 8px;
  border-radius: 999px;
  background: #FFFDF7;
  border: 1.8px solid #1E1B18;
  color: #1E1B18;
  font-size: 11px;
  font-weight: 900;
}
.ogm-ai-tag.highlight {
  background: #FEF3C7;
  color: #7C2D12;
}
.ogm-trust-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  background: #DCFCE7;
  border: 1.8px solid #1E1B18;
  color: #14532D;
  font-size: 11px;
  font-weight: 900;
  white-space: nowrap;
}
.ogm-live-rating-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  background: #FEF3C7;
  border: 1.8px solid #1E1B18;
  color: #92400E;
  font-size: 11px;
  font-weight: 900;
  white-space: nowrap;
}

.ogm-card-actions {
  display: flex;
  flex-direction: column;
  gap: 7px;
  align-items: stretch;
  min-width: 118px;
}

/* === Large Futuristic Museum Plaque Detail Modal === */
.ogm-detail-scroll {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 18px 20px 22px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  background: #FFF8EA;
}

.ogm-plaque-frame {
  border-radius: 18px;
  background: #F3E7CC;
  border: 3px solid #1E1B18;
  box-shadow: 5px 5px 0 #1E1B18;
  padding: 12px;
}
.ogm-plaque-canvas {
  border-radius: 13px;
  overflow: hidden;
  border: 2.5px solid #1E1B18;
  background: #FFFDF7;
}
.ogm-plaque-svg {
  display: block;
  width: 100%;
  height: auto;
}

.ogm-detail-grid {
  display: grid;
  grid-template-columns: 1.25fr 1fr;
  gap: 14px;
}
.ogm-panel-card {
  border-radius: 16px;
  background: #F3E7CC;
  border: 2px solid #1E1B18;
  box-shadow: 3px 3px 0 #1E1B18;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ogm-panel-h {
  margin: 0;
  font-size: 14px;
  font-weight: 900;
  color: #1E1B18;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

/* 4-Axis Agent Score Breakdown */
.ogm-axis-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ogm-axis-row {
  display: grid;
  grid-template-columns: 82px 1fr 34px;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 800;
}
.ogm-axis-bar {
  height: 11px;
  border-radius: 999px;
  background: #FFF8EA;
  border: 1.8px solid #1E1B18;
  overflow: hidden;
}
.ogm-axis-fill {
  height: 100%;
  border-radius: 999px;
}
.ogm-verdict-box {
  padding: 10px 12px;
  border-radius: 12px;
  background: #FFFDF7;
  border: 2px solid #1E1B18;
  font-size: 12px;
  font-weight: 700;
  color: #3B2E22;
  line-height: 1.5;
}

/* 3-Role Pizza Layers Showcase */
.ogm-pizza-layers {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.ogm-pizza-layer-card {
  padding: 11px 12px;
  border-radius: 13px;
  background: #FFFDF7;
  border: 2px solid #1E1B18;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.ogm-pizza-layer-card.arch { background: #FEF3C7; }
.ogm-pizza-layer-card.prod { background: #FDE8DF; }
.ogm-pizza-layer-card.biz  { background: #DCFCE7; }

/* Prompt / Architecture Notes Sheet */
.ogm-prompt-pre {
  margin: 0;
  padding: 12px 14px;
  border-radius: 12px;
  background: #FFFDF7;
  border: 2px solid #1E1B18;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.58;
  color: #1E1B18;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 210px;
  overflow-y: auto;
}
.ogm-guardrail-banner {
  padding: 9px 12px;
  border-radius: 11px;
  background: #FEF3C7;
  border: 2px solid #1E1B18;
  font-size: 12px;
  font-weight: 800;
  color: #7C2D12;
  line-height: 1.45;
}

.ogm-detail-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 13px 20px;
  background: #F3E7CC;
  border-top: 3px solid #1E1B18;
  flex-shrink: 0;
}
.ogm-footer-group {
  display: flex;
  align-items: center;
  gap: 9px;
  flex-wrap: wrap;
}

/* Warm Parchment Toast */
#${TOAST_ID} {
  position: fixed;
  bottom: 26px;
  left: 50%;
  transform: translate(-50%, 16px);
  z-index: 11100;
  padding: 10px 18px;
  border-radius: 14px;
  background: #FFF8EA;
  border: 3px solid #1E1B18;
  box-shadow: 4px 4px 0 #1E1B18;
  color: #1E1B18;
  font-size: 13px;
  font-weight: 900;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.18s ease, transform 0.18s ease;
  max-width: min(560px, 92vw);
  text-align: center;
}
#${TOAST_ID}.show {
  opacity: 1;
  transform: translate(-50%, 0);
}

@media (max-width: 780px) {
  #${FLOATING_HUD_ID} {
    top: 58px;
    right: 10px;
    gap: 6px;
  }
  .ogm-float-btn {
    padding: 7px 11px;
    font-size: 12px;
  }
  .ogm-rank-card {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .ogm-rank-col {
    flex-direction: row;
    justify-content: flex-start;
  }
  .ogm-card-actions {
    flex-direction: row;
    flex-wrap: wrap;
  }
  .ogm-detail-grid {
    grid-template-columns: 1fr;
  }
  .ogm-pizza-layers {
    grid-template-columns: 1fr;
  }
}
`;
    document.head.appendChild(style);
  }

  // --------------------------------------------------------------------------
  // Top-Right Collapsible Floating「📊 全部 GPD Top Skill 总览」Button Cluster
  // --------------------------------------------------------------------------
  function ensureFloatingHud() {
    if (typeof document === 'undefined' || !document.body) return null;
    ensureStyles();
    let hud = document.getElementById(FLOATING_HUD_ID);
    if (!hud) {
      hud = document.createElement('div');
      hud.id = FLOATING_HUD_ID;
      hud.setAttribute('role', 'region');
      hud.setAttribute('aria-label', 'GPD Top Skill 总览与同事评分排行快捷入口');
      hud.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-ogm-hud]') : null;
        if (!btn) return;
        const act = btn.getAttribute('data-ogm-hud');
        if (act === 'open-overview') {
          openOverview('all');
        } else if (act === 'return-hall') {
          navigateToGalleryMap('gallery', { force: true });
        } else if (act === 'toggle-collapse') {
          ev.stopPropagation();
          toggleHudCollapsed();
        }
      });
      document.body.appendChild(hud);
    }
    return hud;
  }

  function updateFloatingHud() {
    const hud = ensureFloatingHud();
    if (!hud) return;

    if (!isGalleryMap(currentMapId)) {
      hud.classList.remove('visible');
      return;
    }

    const lang = getLang();
    const cat = buildFullCatalog();
    const totalCount = cat.allRanked.length;
    const isSubWing = currentMapId !== 'gallery';
    const activeWingTrack = MAP_TO_TRACK[currentMapId] || null;
    const wingMeta = (activeWingTrack && (!isMvpMode() || activeWingTrack !== 'pizza'))
      ? getLocalizedTrackMeta(activeWingTrack, lang)
      : null;
    const wingCount = wingMeta ? (cat.byTrack[activeWingTrack] || []).length : 0;

    const badgeText = wingMeta
      ? tUi(`本馆 ${wingCount}/${totalCount}`, `${wingCount}/${totalCount}`, `${wingCount}/${totalCount}件`, lang)
      : tUi(`共 ${totalCount} 项`, `${totalCount} Skills`, `全${totalCount}件`, lang);

    const returnLabel = tUi('🏆 返回主厅', '🏆 Main Hall', '🏆 主ホールへ', lang);
    const fullLabel = tUi('📊 全部 GPD Top Skill 总览', '📊 All GPD Top Skills', '📊 GPD Top Skill 一覧', lang);
    const shortLabel = tUi('📊 Top Skill', '📊 Top Skills', '📊 Top Skill', lang);
    const collapseTip = hudCollapsed
      ? tUi('展开 GPD Top Skill 概览条', 'Expand GPD Top Skills bar', 'GPD Top Skill バーを展開', lang)
      : tUi('折叠收起浮窗', 'Collapse floating pill', 'フローティングバーを折りたたむ', lang);

    if (hudCollapsed) {
      hud.innerHTML = `
        ${isSubWing ? `
          <button type="button" class="ogm-float-btn return-hall" data-ogm-hud="return-hall" title="${esc(returnLabel)}">
            <span>🏆</span>
          </button>
        ` : ''}
        <div class="ogm-hud-pill-group is-collapsed">
          <button type="button" class="ogm-hud-main-trigger" data-ogm-hud="open-overview" title="${esc(fullLabel)}">
            <span>${esc(shortLabel)}</span>
          </button>
          <button type="button" class="ogm-hud-collapse-btn" data-ogm-hud="toggle-collapse" aria-expanded="false" title="${esc(collapseTip)}">▾</button>
        </div>
      `;
    } else {
      hud.innerHTML = `
        ${isSubWing ? `
          <button type="button" class="ogm-float-btn return-hall" data-ogm-hud="return-hall" title="${esc(returnLabel)}">
            <span>${esc(returnLabel)}</span>
          </button>
        ` : ''}
        <div class="ogm-hud-pill-group">
          <button type="button" class="ogm-hud-main-trigger" data-ogm-hud="open-overview" title="${esc(fullLabel)}">
            <span>${esc(fullLabel)}</span>
            ${wingMeta ? `<span class="ogm-wing-pill" style="background:${wingMeta.accentBg};color:${wingMeta.accentInk}">${esc(wingMeta.icon)} ${esc(wingMeta.shortTitle)}</span>` : ''}
            <span class="ogm-count-badge">${esc(badgeText)}</span>
          </button>
          <button type="button" class="ogm-hud-collapse-btn" data-ogm-hud="toggle-collapse" aria-expanded="true" title="${esc(collapseTip)}">▴</button>
        </div>
      `;
    }
    hud.classList.add('visible');
  }

  function onMapChanged(mapId) {
    const next = String(mapId || detectActiveMapId() || 'studio').trim().toLowerCase();
    const changed = next !== currentMapId;
    currentMapId = next;
    updateFloatingHud();
    if (changed && !isGalleryMap(currentMapId)) {
      if (overviewOpen || detailOpen) {
        closeAll();
      }
    }
    return currentMapId;
  }

  // --------------------------------------------------------------------------
  // Full「🏆 GPD Top Skill 总览 · 同事真实试用评分榜」Modal
  // --------------------------------------------------------------------------
  function ensureOverviewModal() {
    if (typeof document === 'undefined' || !document.body) return null;
    ensureStyles();
    let el = document.getElementById(OVERVIEW_MODAL_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = OVERVIEW_MODAL_ID;
      el.className = 'ogm-overlay';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'GPD Top Skill 总览 · 同事真实试用评分排行榜');
      el.addEventListener('click', (ev) => {
        if (ev.target === el) {
          closeOverview();
          return;
        }
        const tabBtn = ev.target && ev.target.closest ? ev.target.closest('[data-ogm-tab]') : null;
        if (tabBtn) {
          const nextTab = tabBtn.getAttribute('data-ogm-tab') || 'all';
          activeOverviewTrack = (isMvpMode() && nextTab === 'pizza') ? 'all' : nextTab;
          renderOverviewModal();
          return;
        }
        const actEl = ev.target && ev.target.closest ? ev.target.closest('[data-ogm-act]') : null;
        if (!actEl) return;
        const act = actEl.getAttribute('data-ogm-act');
        const wid = actEl.getAttribute('data-ogm-id');
        if (act === 'close-overview') {
          closeOverview();
        } else if (act === 'detail' && wid) {
          openArtworkDetail(wid);
        } else if (act === 'locate' && wid) {
          locateArtworkInWing(wid);
        } else if (act === 'download' && wid) {
          downloadArtwork(wid);
        }
      });
      document.body.appendChild(el);
    }
    return el;
  }

  function formatRankMedal(rank) {
    if (rank === 1) return { label: '🥇 #1', cls: 'rank-1' };
    if (rank === 2) return { label: '🥈 #2', cls: 'rank-2' };
    if (rank === 3) return { label: '🥉 #3', cls: 'rank-3' };
    return { label: `#${rank}`, cls: '' };
  }

  function renderOverviewModal() {
    const el = ensureOverviewModal();
    if (!el) return;

    const lang = getLang();
    const mvp = isMvpMode();
    if (mvp && activeOverviewTrack === 'pizza') {
      activeOverviewTrack = 'all';
    }

    const cat = buildFullCatalog();
    const list = getAllRanked(activeOverviewTrack);
    const totalAll = cat.allRanked.length;
    const avgScore = list.length
      ? (list.reduce((sum, x) => sum + x.score, 0) / list.length).toFixed(2)
      : '4.80';

    const archMeta = getLocalizedTrackMeta('architect', lang);
    const prodMeta = getLocalizedTrackMeta('prod', lang);
    const bizMeta = getLocalizedTrackMeta('biz', lang);
    const pizzaMeta = getLocalizedTrackMeta('pizza', lang);

    const tabs = [
      { id: 'all', label: tUi('🏆 全部排行', '🏆 All Ranked', '🏆 総合ランキング', lang), count: totalAll },
    ];
    if (!mvp) {
      tabs.push({ id: 'pizza', label: pizzaMeta.wingName, count: cat.byTrack.pizza.length });
    }
    tabs.push(
      { id: 'architect', label: archMeta.wingName, count: cat.byTrack.architect.length },
      { id: 'prod',      label: prodMeta.wingName, count: cat.byTrack.prod.length },
      { id: 'biz',       label: bizMeta.wingName,  count: cat.byTrack.biz.length }
    );

    const activeTrackMeta = activeOverviewTrack !== 'all' ? getLocalizedTrackMeta(activeOverviewTrack, lang) : null;
    const subtitleText = activeTrackMeta
      ? activeTrackMeta.subtitle
      : (mvp
          ? tUi(
              '汇集 🏗️ 技术架构馆 · 🚀 产品创造馆 · 📈 业务增长馆实测精选，按同事真实试用评分高低实时排序 · 点击查看或下载复用',
              'Featuring Architecture Wing, Product Wing & Growth Wing picks ranked by real peer trial ratings · Click to inspect or download',
              '技術アーキ館・プロダクト館・グロース館の実戦スキルを同僚の試用評価順で掲載・クリックで詳細＆一括DL',
              lang
            )
          : tUi(
              '汇集各大展馆全部实测与共创 GPD Top Skill，按同事真实试用评分高低实时排序',
              'All GPD Top Skills across every wing, ranked by real peer trial ratings',
              '全展示館のGBU Top Skillを同僚のリアル試用評価順でランキング表示',
              lang
            ));

    const cardsHtml = list.map((item, idx) => {
      const displayRank = idx + 1;
      const medal = formatRankMedal(displayRank);
      const topCls = displayRank <= 3 ? `top-${displayRank}` : '';
      const tm = item.trackMeta || getLocalizedTrackMeta(item.trackId, lang);
      const tagsHtml = item.aiTags.map((tag, tIdx) =>
        `<span class="ogm-ai-tag ${tIdx === 0 ? 'highlight' : ''}">✦ ${esc(tag)}</span>`
      ).join('');
      const liveRatingBadge = (item.liveRatingCount > 0 && item.liveRatingAvg != null)
        ? `<span class="ogm-live-rating-pill">🌟 ${esc(tUi(`实测 ${item.liveRatingAvg.toFixed(1)}★ (${item.liveRatingCount}人)`, `Peer ${item.liveRatingAvg.toFixed(1)}★ (${item.liveRatingCount})`, `実測 ${item.liveRatingAvg.toFixed(1)}★ (${item.liveRatingCount}名)`, lang))}</span>`
        : '';

      return `
        <article class="ogm-rank-card ${topCls}">
          <div class="ogm-rank-col">
            <span class="ogm-medal ${medal.cls}">${medal.label}</span>
            <span class="ogm-score-pill">⭐ ${esc(item.scoreText)}</span>
          </div>

          <div class="ogm-card-main">
            <div class="ogm-card-top">
              <span class="ogm-track-badge" style="background:${tm.accentBg};color:${tm.accentInk}">
                ${esc(tm.icon)} ${esc(tm.title)}
              </span>
              ${item.mine ? `<span class="ogm-ai-tag highlight">🌟 ${esc(tUi('我的 Skill', 'My Skill', 'マイスキル', lang))}</span>` : ''}
              <h3 class="ogm-card-title" data-ogm-act="detail" data-ogm-id="${esc(item.id)}" title="${esc(item.title)}">${esc(item.title)}</h3>
            </div>

            <div class="ogm-card-meta">
              <span>👤 ${esc(item.author)}</span>
              <span>🏢 ${esc(item.deptName)}</span>
              <span>👍 ${item.likes} ${esc(tUi('共鸣', 'Likes', '共感', lang))}</span>
              <span>📦 ${item.downloads} ${esc(tUi('复用', 'Reuses', '再利用', lang))}</span>
              ${liveRatingBadge}
            </div>

            <p class="ogm-card-desc">${esc(item.summary)}</p>

            <div class="ogm-ai-tags">
              <span class="ogm-trust-badge" title="${esc(tUi('零硬编码密钥泄露，已通过静态清敏校验', 'Zero hardcoded secrets · Sanitized & verified', '機密トークンゼロ・静的検品済', lang))}">🛡️ ${esc(tUi('已清敏校验', 'Verified Clean', '機密検査済', lang))}</span>
              ${tagsHtml}
            </div>
          </div>

          <div class="ogm-card-actions">
            <button type="button" class="ogm-btn primary" data-ogm-act="detail" data-ogm-id="${esc(item.id)}">${esc(tUi('🔍 点击细赏', '🔍 Inspect', '🔍 詳細を見る', lang))}</button>
            <button type="button" class="ogm-btn sky" data-ogm-act="locate" data-ogm-id="${esc(item.id)}">${esc(tUi('🚶 展区定位', '🚶 Locate', '🚶 展示場所へ', lang))}</button>
            <button type="button" class="ogm-btn emerald" data-ogm-act="download" data-ogm-id="${esc(item.id)}">${esc(tUi('📦 下载复用', '📦 Download', '📦 一括DL', lang))}</button>
          </div>
        </article>
      `;
    }).join('');

    el.innerHTML = `
      <div class="ogm-board">
        <header class="ogm-header">
          <div class="ogm-header-left">
            <div class="ogm-title-row">
              <h2 class="ogm-title">${esc(tUi('🏆 GPD Top Skill 总览 · 同事评分排行榜', '🏆 GPD Top Skills · Peer-Rated Leaderboard', '🏆 GPD Top Skill 一覧・同僚評価ランキング', lang))}</h2>
              <span class="ogm-stat-pill">${esc(tUi(`共收录 ${totalAll} 项 GPD Top Skill`, `${totalAll} GPD Top Skills`, `全 ${totalAll} 件収録`, lang))}</span>
              <span class="ogm-stat-pill gold">${esc(tUi(`⭐ 同事均分 ${avgScore}`, `⭐ Peer Avg ${avgScore}`, `⭐ 同僚平均 ${avgScore}`, lang))}</span>
            </div>
            <div class="ogm-subtitle">
              ${esc(subtitleText)}
            </div>
          </div>
          <button type="button" class="ogm-btn close-x" data-ogm-act="close-overview">${esc(tUi('✕ 关闭', '✕ Close', '✕ 閉じる', lang))}</button>
        </header>

        <nav class="ogm-tabs-bar" aria-label="GPD Top Skill Wings">
          <div class="ogm-tabs">
            ${tabs.map(t => `
              <button type="button" class="ogm-tab ${activeOverviewTrack === t.id ? 'active' : ''}" data-ogm-tab="${t.id}">
                <span>${esc(t.label)}</span>
                <span class="ogm-tab-cnt">${t.count}</span>
              </button>
            `).join('')}
          </div>
          <span class="ogm-sort-note">${esc(tUi('⭐ 按同事真实试用评分降序排列 · 点我查看详情或下载复用', '⭐ Ranked by Peer Trial Ratings · Click to inspect or download', '⭐ 同僚のリアル試用評価順・クリックで詳細＆ダウンロード', lang))}</span>
        </nav>

        <section class="ogm-body">
          ${cardsHtml || `<div class="ogm-panel-card">${esc(tUi('该展馆暂未收录 GPD Top Skill，快去分享第一项好工具吧！', 'No skills in this wing yet—share the first one!', 'この展示館にはまだスキルがありません。最初のスキルを共有しましょう！', lang))}</div>`}
        </section>
      </div>
    `;
  }

  function openOverview(initialTrack = 'all') {
    const tf = String(initialTrack || 'all').trim().toLowerCase();
    const normalized = (tf === 'all' || !tf) ? 'all' : normalizeTrackId(tf);
    activeOverviewTrack = (isMvpMode() && normalized === 'pizza') ? 'all' : normalized;
    overviewOpen = true;
    ensureKeyListener();
    renderOverviewModal();
    syncLiveServerRatings(false);
    return true;
  }

  function closeOverview() {
    overviewOpen = false;
    if (typeof document !== 'undefined') {
      const el = document.getElementById(OVERVIEW_MODAL_ID);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }
    return true;
  }

  // --------------------------------------------------------------------------
  // Large High-Contrast GPD Top Skill Detail Plaque Modal (`openArtworkDetail`)
  // --------------------------------------------------------------------------
  function ensureDetailModal() {
    if (typeof document === 'undefined' || !document.body) return null;
    ensureStyles();
    let el = document.getElementById(DETAIL_MODAL_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = DETAIL_MODAL_ID;
      el.className = 'ogm-overlay detail-layer';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'GPD Top Skill 高清详情卡');
      el.addEventListener('click', (ev) => {
        if (ev.target === el) {
          closeArtworkDetail();
          return;
        }
        const actEl = ev.target && ev.target.closest ? ev.target.closest('[data-ogm-detail-act]') : null;
        if (!actEl) return;
        const act = actEl.getAttribute('data-ogm-detail-act');
        const wid = actEl.getAttribute('data-ogm-id') || activeDetailId;
        if (act === 'close') {
          closeArtworkDetail();
        } else if (act === 'like' && wid) {
          likeArtwork(wid);
        } else if (act === 'download' && wid) {
          downloadArtwork(wid);
        } else if (act === 'locate' && wid) {
          locateArtworkInWing(wid);
        } else if (act === 'copy' && wid) {
          const item = getArtworkById(wid);
          if (item) {
            copyToClipboardSafe(item.template || item.desc || item.title);
            try {
              if (global.DioramaAI && typeof global.DioramaAI.recordDownloadedSkillFingerprint === 'function') {
                global.DioramaAI.recordDownloadedSkillFingerprint({
                  id: item.id,
                  workId: item.id,
                  title: item.titleZh || item.title,
                  summary: item.summaryZh || item.summary,
                  content: item.template || item.desc,
                  body: item.template || item.desc,
                });
              }
            } catch (_) {}
            showToast(tUi(
              '📋 已复制完整 Prompt / 复用模板到剪贴板！',
              '📋 Copied full Skill prompt & template to clipboard!',
              '📋 スキル全文プロンプトをクリップボードにコピーしました！'
            ));
          }
        }
      });
      document.body.appendChild(el);
    }
    return el;
  }

  function renderDetailModal(item) {
    const el = ensureDetailModal();
    if (!el || !item) return;

    const lang = getLang();
    const tm = item.trackMeta || getLocalizedTrackMeta(item.trackId, lang);
    const sb = item.scoreBreakdown;
    const svgHtml = buildMuseumPreviewSvg(item);
    const liveRatingHeaderPill = (item.liveRatingCount > 0 && item.liveRatingAvg != null)
      ? `<span class="ogm-stat-pill">🌟 ${esc(tUi(`同事实测 ${item.liveRatingAvg.toFixed(1)}★ (${item.liveRatingCount}人)`, `Peer Trial ${item.liveRatingAvg.toFixed(1)}★ (${item.liveRatingCount})`, `同僚実測 ${item.liveRatingAvg.toFixed(1)}★ (${item.liveRatingCount}名)`, lang))}</span>`
      : '';

    const pizzaLayersHtml = (item.isPizza && item.layers) ? `
      <div class="ogm-panel-card">
        <h3 class="ogm-panel-h">
          <span>🍕 ${esc(tUi('3 角色满配披萨共创分层署名', '3-Role Co-Creation Layers', '3役割ピザ共創レイヤー', lang))}</span>
          <span class="ogm-stat-pill gold">🔥 ${(Number(item.synergyMultiplier) || 2.5).toFixed(1)}× · +${item.starlightEarned || 120}✨</span>
        </h3>
        <div class="ogm-pizza-layers">
          <div class="ogm-pizza-layer-card arch">
            <b style="font-size:12px;color:#92400E">🫓 Layer 1 · Architect</b>
            <div style="font-size:12.5px;font-weight:900">${esc((item.layers.architect && item.layers.architect.title) || '稳态架构胚子')}</div>
            <div style="font-size:11.5px;font-weight:700;color:#5A4634">👤 ${esc((item.layers.architect && item.layers.architect.authorName) || '研发共创伙伴')}</div>
            <div style="font-size:11.5px;line-height:1.45">${esc((item.layers.architect && item.layers.architect.summary) || '核心稳态与自动回滚底座')}</div>
          </div>
          <div class="ogm-pizza-layer-card prod">
            <b style="font-size:12px;color:#9E2F1B">🍅 Layer 2 · ProdBuilder</b>
            <div style="font-size:12.5px;font-weight:900">${esc((item.layers.prod_builder && item.layers.prod_builder.title) || '体验交互芝士层')}</div>
            <div style="font-size:11.5px;font-weight:700;color:#5A4634">👤 ${esc((item.layers.prod_builder && item.layers.prod_builder.authorName) || '产品共创伙伴')}</div>
            <div style="font-size:11.5px;line-height:1.45">${esc((item.layers.prod_builder && item.layers.prod_builder.summary) || '清晰交互卡片与边界自检')}</div>
          </div>
          <div class="ogm-pizza-layer-card biz">
            <b style="font-size:12px;color:#166534">🌶️ Layer 3 · BizDriver</b>
            <div style="font-size:12.5px;font-weight:900">${esc((item.layers.biz_driver && item.layers.biz_driver.title) || '业务增长秘料层')}</div>
            <div style="font-size:11.5px;font-weight:700;color:#5A4634">👤 ${esc((item.layers.biz_driver && item.layers.biz_driver.authorName) || '业务共创伙伴')}</div>
            <div style="font-size:11.5px;line-height:1.45">${esc((item.layers.biz_driver && item.layers.biz_driver.summary) || '客户推进节奏与转化闭环')}</div>
          </div>
        </div>
      </div>
    ` : '';

    el.innerHTML = `
      <div class="ogm-board detail-board">
        <header class="ogm-header">
          <div class="ogm-header-left">
            <div class="ogm-title-row">
              <span class="ogm-track-badge" style="background:${tm.accentBg};color:${tm.accentInk}">
                ${esc(tm.icon)} ${esc(tm.title)} · #${item.rankInTrack || 1}
              </span>
              <span class="ogm-stat-pill gold">⭐ ${esc(tUi(`同事评分 ${item.scoreText} / 5.00`, `Peer Score ${item.scoreText} / 5.00`, `同僚評価 ${item.scoreText} / 5.00`, lang))}</span>
              <span class="ogm-stat-pill">🏆 ${esc(tUi(`总榜第 #${item.globalRank || item.rank || 1} 名`, `Global #${item.globalRank || item.rank || 1}`, `総合 #${item.globalRank || item.rank || 1}`, lang))}</span>
              ${liveRatingHeaderPill}
            </div>
            <h2 class="ogm-title" style="margin-top:4px">${esc(item.title)}</h2>
            <div class="ogm-subtitle">👤 ${esc(item.author)} · 🏢 ${esc(item.deptName)} · 👍 ${item.likes} ${esc(tUi('共鸣', 'Likes', '共感', lang))} · 📦 ${item.downloads} ${esc(tUi('复用', 'Reuses', '再利用', lang))}</div>
          </div>
          <button type="button" class="ogm-btn close-x" data-ogm-detail-act="close">${esc(tUi('✕ 关闭', '✕ Close', '✕ 閉じる', lang))}</button>
        </header>

        <div class="ogm-detail-scroll">
          <!-- Large High-Contrast Top Skill Preview Plaque -->
          <div class="ogm-plaque-frame">
            <div class="ogm-plaque-canvas">${svgHtml}</div>
            <div class="ogm-ai-tags" style="margin-top:10px">
              <span class="ogm-trust-badge" title="${esc(tUi('零硬编码密钥泄露，已通过全量静态清敏校验', 'Zero hardcoded secrets · Sanitized & verified', '機密トークンゼロ・静的検品済', lang))}">🛡️ ${esc(tUi('已批量清敏校验', 'Sanitized & Verified', '機密検査済', lang))}</span>
              ${item.aiTags.map((tag, i) => `<span class="ogm-ai-tag ${i < 2 ? 'highlight' : ''}">✦ ${esc(tag)}</span>`).join('')}
            </div>
          </div>

          ${pizzaLayersHtml}

          <div class="ogm-detail-grid">
            <!-- Left: Overview & Full Prompt / Architecture Notes -->
            <div class="ogm-panel-card">
              <h3 class="ogm-panel-h">
                <span>${esc(tUi('📜 Skill 档案与复用模板', '📜 Skill Archive & Template', '📜 スキル概要＆再利用テンプレート', lang))}</span>
                <button type="button" class="ogm-btn" data-ogm-detail-act="copy" data-ogm-id="${esc(item.id)}">${esc(tUi('📋 一键复制', '📋 Copy', '📋 コピー', lang))}</button>
              </h3>
              <p style="margin:0;font-size:13px;font-weight:700;line-height:1.58;color:#2E241B">${esc(item.desc)}</p>
              <div class="ogm-guardrail-banner">🛡️ ${esc(item.guardrailNote)}</div>
              <pre class="ogm-prompt-pre">${esc(item.template)}</pre>
            </div>

            <!-- Right: Peer Trial Human Score Breakdown (Zero AI Auto-Score Labels) -->
            <div class="ogm-panel-card">
              <h3 class="ogm-panel-h">
                <span>${esc(tUi('⭐ 同事真实试用评分', '⭐ Peer Trial Ratings', '⭐ 同僚のリアル試用評価', lang))}</span>
                <span style="color:#B45309;font-size:13px">${esc(sb.starIcons)}</span>
              </h3>
              <div class="ogm-axis-list">
                <div class="ogm-axis-row">
                  <span>${esc(tUi('上手省时度', 'Time Saved', '時短効果', lang))}</span>
                  <div class="ogm-axis-bar"><div class="ogm-axis-fill" style="width:${sb.aiNative}%;background:${tm.accentColor}"></div></div>
                  <b>${sb.aiNative}</b>
                </div>
                <div class="ogm-axis-row">
                  <span>${esc(tUi('跨组复用度', 'Reusability', '再利用性', lang))}</span>
                  <div class="ogm-axis-bar"><div class="ogm-axis-fill" style="width:${sb.reusability}%;background:#F59E0B"></div></div>
                  <b>${sb.reusability}</b>
                </div>
                <div class="ogm-axis-row">
                  <span>${esc(tUi('防坑稳健度', 'Reliability', '安全性・堅牢度', lang))}</span>
                  <div class="ogm-axis-bar"><div class="ogm-axis-fill" style="width:${sb.guardrail}%;background:#15803D"></div></div>
                  <b>${sb.guardrail}</b>
                </div>
                <div class="ogm-axis-row">
                  <span>${esc(tUi('实战实用度', 'Practicality', '実務実用度', lang))}</span>
                  <div class="ogm-axis-bar"><div class="ogm-axis-fill" style="width:${sb.impact}%;background:#7C3AED"></div></div>
                  <b>${sb.impact}</b>
                </div>
              </div>
              <div class="ogm-verdict-box">${esc(sb.verdict)}</div>
              <div style="font-size:11.5px;font-weight:700;color:#5A4634;line-height:1.5">
                💡 ${esc(tUi(
                  `展位坐标：${tm.icon} ${tm.title} 第 #${item.rankInTrack || 1} 号展位。下载试用后欢迎在每日心情板中给出真实人工评分！`,
                  `Booth: ${tm.icon} ${tm.title} #${item.rankInTrack || 1}. Download the .zip bundle and share your peer rating in Daily Mood!`,
                  `展示位置：${tm.icon} ${tm.title} #${item.rankInTrack || 1}。ダウンロード試用後、今日の気分ボードからリアル評価を投稿できます！`,
                  lang
                ))}
              </div>
            </div>
          </div>
        </div>

        <footer class="ogm-detail-footer">
          <div class="ogm-footer-group">
            <button type="button" class="ogm-btn ${item.userLiked ? 'liked' : ''}" data-ogm-detail-act="like" data-ogm-id="${esc(item.id)}">
              ${esc(item.userLiked ? tUi('❤️ 已点赞共鸣', '❤️ Liked', '❤️ 共感済', lang) : tUi('👍 点赞共鸣', '👍 Like', '👍 共感いいね', lang))} (${item.likes})
            </button>
            <button type="button" class="ogm-btn sky" data-ogm-detail-act="locate" data-ogm-id="${esc(item.id)}">
              ${esc(tUi('🚶 展区定位', '🚶 Locate in Wing', '🚶 展示場所へ移動', lang))}
            </button>
          </div>
          <div class="ogm-footer-group">
            <button type="button" class="ogm-btn primary" data-ogm-detail-act="download" data-ogm-id="${esc(item.id)}">
              ${esc(tUi('📦 一键下载 Skill 包 (.zip)', '📦 Download Skill (.zip)', '📦 スキル一括DL (.zip)', lang))}
            </button>
            <button type="button" class="ogm-btn" data-ogm-detail-act="close">${esc(tUi('关闭', 'Close', '閉じる', lang))}</button>
          </div>
        </footer>
      </div>
    `;
  }

  function openArtworkDetail(itemOrId) {
    const item = getArtworkById(itemOrId);
    if (!item) {
      showToast(tUi('⚠️ 未找到该 Top Skill 详情', '⚠️ Skill details not found', '⚠️ スキル詳細が見つかりません'));
      return false;
    }
    detailOpen = true;
    activeDetailId = item.id;
    ensureKeyListener();
    renderDetailModal(item);
    return true;
  }

  function closeArtworkDetail() {
    detailOpen = false;
    activeDetailId = null;
    if (typeof document !== 'undefined') {
      const el = document.getElementById(DETAIL_MODAL_ID);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }
    return true;
  }

  function closeAll() {
    closeArtworkDetail();
    closeOverview();
    return true;
  }

  // --------------------------------------------------------------------------
  // Modal Escape Dismissal & Automatic Map-Change / Live Rating Hooks
  // --------------------------------------------------------------------------
  function ensureKeyListener() {
    if (keyListenerAttached || typeof global.addEventListener !== 'function') return;
    keyListenerAttached = true;
    global.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape') return;
      if (detailOpen) {
        ev.stopPropagation();
        closeArtworkDetail();
      } else if (overviewOpen) {
        ev.stopPropagation();
        closeOverview();
      }
    }, true);
  }

  function attachMapAndStateHooks() {
    if (hooksAttached) return;
    hooksAttached = true;

    const handleRatingEvent = (payload) => {
      if (!payload) return;
      const d = (payload && typeof payload === 'object' && 'detail' in payload) ? payload.detail : payload;
      if (d) {
        const merged = applyServerRatings(d.work || d.ratings || d, true);
        if (!merged) refreshCatalog();
      }
    };

    // 1. Standard browser custom events (`oasis:map-change`, `oasis:pizza-baked`, `oasis:work-rated`, `oasis:langChanged`)
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('oasis:map-change', (ev) => {
        const d = ev && ev.detail;
        const nextMap = typeof d === 'string'
          ? d
          : (d && (d.mapId || d.toMap || d.map || d.scene));
        if (nextMap) onMapChanged(nextMap);
      });
      global.addEventListener('oasis:pizza-baked', () => refreshCatalog());
      global.addEventListener('oasis:langChanged', () => refreshCatalog());
      global.addEventListener('oasis:lang-changed', () => refreshCatalog());
      global.addEventListener('oasis:work-rated', handleRatingEvent);
      global.addEventListener('oasis:rating-submitted', handleRatingEvent);
      global.addEventListener('oasis:ratings-synced', handleRatingEvent);
    }

    // 2. DioramaState / OasisState event bus (`map:changed`, `gallery:updated`, `coop:workShared`, `work:rated`, `lang:changed`)
    const subscribeBus = (bus) => {
      if (!bus || typeof bus.on !== 'function') return;
      try {
        bus.on('map:changed', (payload) => {
          const nextMap = payload && (payload.toMap || payload.mapId || payload.map);
          if (nextMap) onMapChanged(nextMap);
        });
        bus.on('lang:changed', () => refreshCatalog());
        bus.on('gallery:updated', () => refreshCatalog());
        bus.on('coop:workShared', () => refreshCatalog());
        bus.on('workshop:merchantUpdated', () => refreshCatalog());
        bus.on('pizza:baked', () => refreshCatalog());
        bus.on('work:rated', handleRatingEvent);
        bus.on('ratings:updated', handleRatingEvent);
      } catch (_) {}
    };
    subscribeBus(global.DioramaState);
    if (global.OasisState && global.OasisState !== global.DioramaState) {
      subscribeBus(global.OasisState);
    }

    // 3. Lightweight passive polling fallback in case map switches bypass events
    if (typeof global.setInterval === 'function' && !pollTimerId) {
      pollTimerId = global.setInterval(() => {
        const detected = detectActiveMapId();
        if (detected && detected !== currentMapId) {
          onMapChanged(detected);
        }
      }, 650);
    }
  }

  function init() {
    if (initialized) {
      onMapChanged(detectActiveMapId());
      return GalleryMuseum;
    }
    initialized = true;
    hydratePersistence();
    if (typeof document !== 'undefined') {
      ensureStyles();
      ensureKeyListener();
    }
    attachMapAndStateHooks();
    currentMapId = detectActiveMapId();
    updateFloatingHud();
    syncLiveServerRatings(false);
    return GalleryMuseum;
  }

  // --------------------------------------------------------------------------
  // Public Export (`window.OasisGalleryMuseum` + `window.OasisModules.GalleryMuseum`)
  // --------------------------------------------------------------------------
  const GalleryMuseum = {
    NAME: MODULE_NAME,
    VERSION: MODULE_VERSION,
    version: MODULE_VERSION,
    MVP_TRACK_ORDER,
    TRACK_ORDER,
    TRACK_META,
    GALLERY_MAP_IDS,

    init,
    isMvpMode,
    getLang,
    getTrackMeta,
    getLocalizedTrackMeta,
    getAllTracks,
    getTopShowcase,
    getWingArtworks,
    getAllRanked,
    getArtworkById,
    refreshCatalog,
    syncLiveServerRatings,
    applyServerRatings,
    toggleHudCollapsed,
    isHudCollapsed: () => hudCollapsed,

    onMapChanged,
    isGalleryMap,
    getCurrentMapId: () => currentMapId,

    openOverview,
    closeOverview,
    openArtworkDetail,
    closeArtworkDetail,
    closeAll,

    likeArtwork,
    isArtworkLiked,
    downloadArtwork,
    locateArtworkInWing,
    navigateToGalleryMap,
  };

  global.OasisGalleryMuseum = GalleryMuseum;
  global.OasisModules = global.OasisModules || {};
  global.OasisModules.GalleryMuseum = GalleryMuseum;

  if (typeof global.OasisModules.register === 'function') {
    try { global.OasisModules.register(MODULE_NAME, GalleryMuseum); } catch (_) {}
  }

  // Auto-init safely when DOM is ready (or immediately if DOM already loaded)
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        try { init(); } catch (_) {}
      }, { once: true });
    } else {
      try { init(); } catch (_) {}
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = GalleryMuseum;
  }
})(typeof window !== 'undefined' ? window : globalThis);
