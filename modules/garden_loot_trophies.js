/* ==========================================================================
 * 《治愈绿洲 · 世界树》Module: Garden Steal-a-Tip & Pet Trophy Designer
 * File: modules/garden_loot_trophies.js
 * Namespace: window.OasisModules.GardenLootTrophies
 * Core Philosophy: "好玩不复杂" (Playful & Effortless — Zero New Currencies,
 * Zero Modal Popups, Zero Clutter, Solid Cozy Walnut-Cream Surfaces)
 * ========================================================================== */
(function (global) {
  'use strict';

  const STORAGE_KEYS = Object.freeze({
    STOLEN_TIPS: 'oasis_stolen_tips_v24',
    PET_TROPHIES: 'oasis_pet_trophies_v24',
    PLOT_POPULARITY: 'oasis_plot_popularity_v24',
  });

  const TOAST_CARD_ID = 'oasis-loot-tip-card';
  const TOAST_STYLE_ID = 'oasis-loot-tip-card-style';
  const TOAST_AUTO_FADE_MS = 6500;
  const TOAST_HOVER_RESUME_MS = 2800;
  const COZY_OUTLINE_HEX = '#3b2818';
  const MAP_W = 1376;
  const MAP_H = 768;

  const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

  const DEPT_CATALOG = Object.freeze({
    dept_search: Object.freeze({
      id: 'dept_search',
      legacyId: 'n1',
      flag: '🔍',
      deptName: '搜索架构组',
      gardenName: '琥珀金柑园',
      accent: '#f59e0b',
      fruitEmoji: '🍊',
      fruitName: '金柑',
      fruitKind: 'kumquat',
    }),
    dept_agent: Object.freeze({
      id: 'dept_agent',
      legacyId: 'n4',
      flag: '🤖',
      deptName: '新加坡智能体组',
      gardenName: '兰花晶露园',
      accent: '#38bdf8',
      fruitEmoji: '💧',
      fruitName: '晶露花',
      fruitKind: 'dew_flower',
    }),
    dept_growth: Object.freeze({
      id: 'dept_growth',
      legacyId: 'n2',
      flag: '📈',
      deptName: '商业化增长组',
      gardenName: '霞光蜜桃园',
      accent: '#fb7185',
      fruitEmoji: '🍑',
      fruitName: '蜜桃',
      fruitKind: 'peach',
    }),
    dept_multimodal: Object.freeze({
      id: 'dept_multimodal',
      legacyId: 'n5',
      flag: '🧠',
      deptName: '多模态大模型组',
      gardenName: '蓝莓灵草园',
      accent: '#c084fc',
      fruitEmoji: '🫐',
      fruitName: '蓝莓',
      fruitKind: 'berry',
    }),
    dept_sg_local: Object.freeze({
      id: 'dept_sg_local',
      legacyId: 'n3',
      flag: '🇸🇬',
      deptName: '狮城本地化合规组',
      gardenName: '斑兰椰林茶园',
      accent: '#34d399',
      fruitEmoji: '🌿',
      fruitName: '斑兰叶',
      fruitKind: 'pandan',
    }),
    dept_infra: Object.freeze({
      id: 'dept_infra',
      legacyId: 'n6',
      flag: '🛡️',
      deptName: '跨国云原生基建组',
      gardenName: '苍翠灵木松园',
      accent: '#4ade80',
      fruitEmoji: '🌲',
      fruitName: '松果',
      fruitKind: 'pinecone',
    }),
    dept_data_intel: Object.freeze({
      id: 'dept_data_intel',
      flag: '📊',
      deptName: '数据智能与评估组',
      gardenName: '星盘琉璃展台',
      accent: '#38bdf8',
      fruitEmoji: '💎',
      fruitName: '星盘露',
      fruitKind: 'dew_flower',
    }),
    dept_sec_trust: Object.freeze({
      id: 'dept_sec_trust',
      flag: '🔐',
      deptName: '安全风控与信任组',
      gardenName: '金盾琥珀展台',
      accent: '#f59e0b',
      fruitEmoji: '🍊',
      fruitName: '金盾柑',
      fruitKind: 'kumquat',
    }),
    dept_voice_speech: Object.freeze({
      id: 'dept_voice_speech',
      flag: '🎙️',
      deptName: '智能语音与交互组',
      gardenName: '清音风铃展台',
      accent: '#a78bfa',
      fruitEmoji: '🫐',
      fruitName: '清音莓',
      fruitKind: 'berry',
    }),
    dept_rec_engine: Object.freeze({
      id: 'dept_rec_engine',
      flag: '🎯',
      deptName: '推荐策略与引擎组',
      gardenName: '流光锦鲤展台',
      accent: '#fb7185',
      fruitEmoji: '🍑',
      fruitName: '锦鲤桃',
      fruitKind: 'peach',
    }),
    dept_dev_eff: Object.freeze({
      id: 'dept_dev_eff',
      flag: '⚙️',
      deptName: '研发效能与Agent平台组',
      gardenName: '鲁班巧械展台',
      accent: '#34d399',
      fruitEmoji: '🌲',
      fruitName: '巧械松果',
      fruitKind: 'pinecone',
    }),
    dept_design_ux: Object.freeze({
      id: 'dept_design_ux',
      flag: '🎨',
      deptName: '创意设计与体验工坊',
      gardenName: '幻彩极光展台',
      accent: '#f472b6',
      fruitEmoji: '🍑',
      fruitName: '极光蜜桃',
      fruitKind: 'peach',
    }),
    dept_biz_ops: Object.freeze({
      id: 'dept_biz_ops',
      flag: '💼',
      deptName: '商业运营与生态中台组',
      gardenName: '金穗丰收展台',
      accent: '#fbbf24',
      fruitEmoji: '🍊',
      fruitName: '金穗柑',
      fruitKind: 'kumquat',
    }),
    dept_global_mena: Object.freeze({
      id: 'dept_global_mena',
      flag: '🌍',
      deptName: '欧美与中东海外大区展台',
      gardenName: '绿洲星砂展台',
      accent: '#2dd4bf',
      fruitEmoji: '🌿',
      fruitName: '绿洲香叶',
      fruitKind: 'pandan',
    }),
  });

  const LEGACY_DEPT_MAP = Object.freeze({
    n1: 'dept_search',
    n2: 'dept_growth',
    n3: 'dept_sg_local',
    n4: 'dept_agent',
    n5: 'dept_multimodal',
    n6: 'dept_infra',
  });

  const DEPT_TROPHY_FRUITS = Object.freeze({
    dept_search: Object.freeze({ deptId: 'dept_search', emoji: '🍊', name: '金柑', kind: 'kumquat' }),
    dept_growth: Object.freeze({ deptId: 'dept_growth', emoji: '🍑', name: '蜜桃', kind: 'peach' }),
    dept_multimodal: Object.freeze({ deptId: 'dept_multimodal', emoji: '🫐', name: '蓝莓', kind: 'berry' }),
    dept_sg_local: Object.freeze({ deptId: 'dept_sg_local', emoji: '🌿', name: '斑兰叶', kind: 'pandan' }),
    dept_agent: Object.freeze({ deptId: 'dept_agent', emoji: '💧', name: '晶露花', kind: 'dew_flower' }),
    dept_infra: Object.freeze({ deptId: 'dept_infra', emoji: '🌲', name: '松果', kind: 'pinecone' }),
    dept_data_intel: Object.freeze({ deptId: 'dept_data_intel', emoji: '💧', name: '星盘露', kind: 'dew_flower' }),
    dept_sec_trust: Object.freeze({ deptId: 'dept_sec_trust', emoji: '🍊', name: '金盾柑', kind: 'kumquat' }),
    dept_voice_speech: Object.freeze({ deptId: 'dept_voice_speech', emoji: '🫐', name: '清音莓', kind: 'berry' }),
    dept_rec_engine: Object.freeze({ deptId: 'dept_rec_engine', emoji: '🍑', name: '锦鲤桃', kind: 'peach' }),
    dept_dev_eff: Object.freeze({ deptId: 'dept_dev_eff', emoji: '🌲', name: '巧械松果', kind: 'pinecone' }),
    dept_design_ux: Object.freeze({ deptId: 'dept_design_ux', emoji: '🍑', name: '极光蜜桃', kind: 'peach' }),
    dept_biz_ops: Object.freeze({ deptId: 'dept_biz_ops', emoji: '🍊', name: '金穗柑', kind: 'kumquat' }),
    dept_global_mena: Object.freeze({ deptId: 'dept_global_mena', emoji: '🌿', name: '绿洲香叶', kind: 'pandan' }),
  });

  // --------------------------------------------------------------------------
  // 12 Crisp, Everyday Plain-Chinese 1-Click Reusable Prompts (2 per Dept)
  // --------------------------------------------------------------------------
  const GARDEN_TIPS = Object.freeze([
    // 1) 🔍 搜索架构组
    Object.freeze({
      id: 'tip_search_01',
      deptId: 'dept_search',
      title: '《3秒把复杂报错翻译成业务同学秒懂的人话》',
      preview: '把满屏红字报错丢进去，秒变「发生了啥 + 怎么先绕开 + 几分钟恢复」三句安心话。',
      fileSlug: 'search_error_to_plain_chinese',
      prompt: [
        '请帮我把下面这段系统报错信息，翻译成非技术同事一眼就能看懂的三句话（不要夹杂晦涩代码缩写，语气稳重不制造紧张）：',
        '',
        '1. 【一句话说清现状】：现在哪个功能受影响、大概影响谁？',
        '2. 【临时绕开办法】：在修好之前，业务同学或用户可以先怎么操作应急？',
        '3. 【群内同步话术】：给我一段 60 字以内、适合直接发到工作群的清爽进展同步。',
        '',
        '待翻译的报错内容：',
        '"""',
        '[在这里粘贴报错文字或日志片段]',
        '"""',
      ].join('\n'),
    }),
    Object.freeze({
      id: 'tip_search_02',
      deptId: 'dept_search',
      title: '《慢查询与卡顿自查3问清单》',
      preview: '页面转圈别慌！按「是不是查太多、是不是重复查、是不是在干等外部」3步秒抓卡点。',
      fileSlug: 'search_slow_check_3_questions',
      prompt: [
        '我的页面或接口出现了明显变慢/转圈，请先别让我推翻重写，直接按下面「3问自查清单」帮我定位最可能卡在哪一环，并给出最快止血办法：',
        '',
        '- 第 1 问（数据量）：是不是一次拉取了过多用不上的内容，能不能先分页或只取必要字段？',
        '- 第 2 问（重复查）：是不是在循环里把同一份数据查了好几遍，能不能合并成一次？',
        '- 第 3 问（外部干等）：是不是卡在等待第三方接口或大图加载，能不能加个短超时兜底？',
        '',
        '请输出：【最可疑的前2个原因】+【10分钟内能改完的轻量优化动作】。',
        '',
        '当前卡顿现象描述：',
        '"""',
        '[在这里写清：点哪里变慢、大概等几秒、最近改过什么]',
        '"""',
      ].join('\n'),
    }),

    // 2) 🤖 新加坡智能体组
    Object.freeze({
      id: 'tip_agent_01',
      deptId: 'dept_agent',
      title: '《防AI瞎编数字的礼貌兜底口令》',
      preview: '贴在任何提问词末尾的一句话护栏：没查到原话就直说待确认，绝不硬凑数字。',
      fileSlug: 'agent_no_fake_numbers_guard',
      prompt: [
        '【请严格遵守以下事实底线（可直接贴在任何提问词末尾）】',
        '1. 涉及金额、比例、日期、人数、政策条款等具体数字时，只允许引用我上面提供的原文内容。',
        '2. 如果原文里没有写明，请直接标出「[待核实：原文未提及]」，千万不要自己猜测或拼凑近似数字。',
        '3. 遇到拿不准的地方，请附上一句温和的中英双语礼貌兜底话术，方便我直接回复海外同事或用户：',
        '   - 中文：「这部分数据我帮您再核对一下最新记录，确认后第一时间同步您～」',
        '   - English: "Let me double-check the latest figures on this and get right back to you shortly."',
        '',
        '我的参考资料与问题如下：',
        '"""',
        '[在这里粘贴资料与你的问题]',
        '"""',
      ].join('\n'),
    }),
    Object.freeze({
      id: 'tip_agent_02',
      deptId: 'dept_agent',
      title: '《会议录音1分钟提炼拍板结论与责任人》',
      preview: '把乱糟糟的语音转文字丢进去，秒出「已拍板 / 谁跟进 / 哪天交 / 待确认」明白账。',
      fileSlug: 'agent_1min_meeting_decisions',
      prompt: [
        '请帮我把下面这段杂乱的会议文字记录，1分钟浓缩成一份清爽好读的跟进卡片（去掉寒暄和重复车轱辘话）：',
        '',
        '✅ 【今天已拍板的事】（最多 3 条，写清定下了什么）',
        '👤 【具体行动与责任人】（格式：事项 — 负责人 — 预计完成时间；没提时间的标「待补时间」）',
        '❓ 【会上没定下来、需会后确认的事】（写清卡在哪个问题）',
        '💬 【50字省流群广播】（可直接复制发群里请大家核对）',
        '',
        '会议原始记录：',
        '"""',
        '[在这里粘贴语音转文字或随手记的会议草稿]',
        '"""',
      ].join('\n'),
    }),

    // 3) 📈 商业化增长组
    Object.freeze({
      id: 'tip_growth_01',
      deptId: 'dept_growth',
      title: '《像朋友安利一样自然的东南亚活动短标题》',
      preview: '告别生硬翻译腔！生成8条有生活画面感、像本地朋友顺口分享的清爽短标题。',
      fileSlug: 'growth_sea_natural_short_titles',
      prompt: [
        '请帮我为下面的海外活动/新功能写 8 条「像本地朋友顺口安利一样自然」的短标题：',
        '',
        '要求：',
        '- 绝对不要用生硬夸张的推销腔（不要感叹号刷屏、不要假大空词汇）；',
        '- 聚焦普通人日常生活里的具体小确幸或省心瞬间，读起来轻松真诚；',
        '- 每条控制在 18 个汉字（或 10 个英文单词）以内，同时给出【本地语言版本 + 中文意思对照】；',
        '- 按「日常省心感 / 朋友分享感 / 节日轻快感」分三组展示。',
        '',
        '目标地区：[例如：新加坡 / 马来西亚 / 印尼 / 泰国]',
        '活动或功能亮点：[在这里用大白话写清它能帮用户省什么事或得什么福利]',
      ].join('\n'),
    }),
    Object.freeze({
      id: 'tip_growth_02',
      deptId: 'dept_growth',
      title: '《不伤和气的跨团队排期催办小卡片》',
      preview: '既把上线节点说清楚、又给足对方台阶的温和跟进话术，发出去不尴尬回得快。',
      fileSlug: 'growth_friendly_followup_card',
      prompt: [
        '我需要跟进一位跨团队同事手头的协作事项，请帮我写一段「温和有礼貌、不催命但目标清晰、给对方留好选择题」的聊天消息（控制在 90 字以内）：',
        '',
        '结构请包含：',
        '1. 先肯定对方最近忙，顺带对齐一下咱们这边的上线时间点；',
        '2. 把对方回复门槛降到最低，给出 A/B 两个轻松选项（例如：A. 按原计划周四前能好；B. 如果手头撞车，咱们先上精简版或调一下顺序）；',
        '3. 补一句「有需要我这边提前准备素材的地方随时喊我」。',
        '',
        '待跟进事项：[在这里填具体等对方给什么]',
        '咱们期望的时间点：[例如：本周五下午前]',
      ].join('\n'),
    }),

    // 4) 🧠 多模态大模型组
    Object.freeze({
      id: 'tip_multimodal_01',
      deptId: 'dept_multimodal',
      title: '《高质感治愈插画构图万能描述词》',
      preview: '做汇报封面、活动配图不翻车：直接套用「清爽主体 + 柔和晨光 + 留白区域」填空公式。',
      fileSlug: 'multimodal_cozy_illustration_formula',
      prompt: [
        '请根据我填的主题，帮我生成一段可直接发给 AI 画图工具的「高质感温暖手绘插画描述词」（同时给出中文版与英文版）：',
        '',
        '请自动融入以下好看又不乱的构图秘诀：',
        '- 画面主体突出且干净，背景不要堆满杂物；',
        '- 光影采用柔和温暖的早晨阳光与奶油暖木色系，圆润亲切；',
        '- 在画面【左侧或上方预留 35% 纯净柔和留白区】，方便我后续直接放标题文字不挡脸；',
        '- 严禁出现畸形手指、乱码文字或刺眼荧光色。',
        '',
        '我想画的场景主题：[例如：两位同事在洒满阳光的窗边喝咖啡讨论创意]',
        '图片用途与比例：[例如：PPT横版封面 16:9 / 活动海报竖版 3:4]',
      ].join('\n'),
    }),
    Object.freeze({
      id: 'tip_multimodal_02',
      deptId: 'dept_multimodal',
      title: '《长文档抓重点对比表生成口令》',
      preview: '十几页文档看不完？让AI一秒浓缩成「核心区别 + 各自优缺点 + 怎么选」一张明白表。',
      fileSlug: 'multimodal_long_doc_comparison_table',
      prompt: [
        '下面这份文档有点长，请帮我通读后直接提炼成「30秒能扫完的一张明白表 + 三句大白话重点」：',
        '',
        '1. 【三句省流总结】：这份文档最核心想解决什么问题？结论是什么？',
        '2. 【核心方案对比表】：请用 Markdown 表格列出各方案/各部分的「核心做法、最大优点、潜在注意点、最适合什么情况」；',
        '3. 【容易漏看的小细节】：帮我拎出 2 条藏在角落里但执行时很关键的提醒。',
        '',
        '长文档原文：',
        '"""',
        '[在这里粘贴长文档、方案对比或产品说明]',
        '"""',
      ].join('\n'),
    }),

    // 5) 🇸🇬 狮城本地化合规组
    Object.freeze({
      id: 'tip_sg_local_01',
      deptId: 'dept_sg_local',
      title: '《发AI前自动检查手机/证件隐私口令》',
      preview: '把草稿往外发或喂工具前先过一遍：自动揪出手机号、证件号、私人邮箱与内部链接并打码。',
      fileSlug: 'sg_privacy_check_before_ai',
      prompt: [
        '在我把下面这段文字发给外部合作方或贴进公共工具前，请先帮我做一次「个人隐私与内部信息体检」：',
        '',
        '请逐项检查并自动替换为安全占位符：',
        '1. 真实手机号、座机号 ➔ 替换为 `[电话已隐藏]`',
        '2. 身份证件号（如 NRIC / FIN / 护照号）或家庭住址 ➔ 替换为 `[证件/地址已隐藏]`',
        '3. 个人邮箱、客户真实全名或银行卡号 ➔ 替换为 `[联系人A / 账号已隐藏]`',
        '4. 内部测试网址、群号或口令串 ➔ 替换为 `[内部链接已隐藏]`',
        '',
        '请先列出【本次帮我拦住了哪几处敏感信息】，再输出一份【保留完整业务意思、可直接安全复制使用的干净版本】：',
        '"""',
        '[在这里粘贴你的原始草稿]',
        '"""',
      ].join('\n'),
    }),
    Object.freeze({
      id: 'tip_sg_local_02',
      deptId: 'dept_sg_local',
      title: '《晚上不拉语音会的异步拍板卡模板》',
      preview: '晚上护眠不临时拉会！把背景、两个选项和你的推荐装进小卡片，同事明早回个1或2就能定。',
      fileSlug: 'sg_async_no_night_meeting_card',
      prompt: [
        '现在已经到下班休息时间了，我不想临时拉语音会打扰大家。请帮我把下面这件事整理成一张清爽的「异步拍板小卡片」，方便同事明天早上花 20 秒看一眼、回个数字就能定下来：',
        '',
        '📌 【要拍板的事】（1句话说清背景与目标）',
        '🅰️ 【选项 1】：怎么做 + 好处与代价（1行）',
        '🅱️ 【选项 2】：怎么做 + 好处与代价（1行）',
        '💡 【我的倾向建议】：我更推荐选哪个、原因是什么（给足参考，不把难题纯抛给别人）',
        '⏰ 【轻松回复方式】：明早 [10:30] 前直接回「1」或「2」即可，不打扰大家今晚休息～',
        '',
        '事情来龙去脉：',
        '"""',
        '[在这里随手写下纠结的两个方向]',
        '"""',
      ].join('\n'),
    }),

    // 6) 🛡️ 跨国云原生基建组
    Object.freeze({
      id: 'tip_infra_01',
      deptId: 'dept_infra',
      title: '《上线前5分钟防漏检兜底核对单》',
      preview: '发版前花5分钟顺一遍：万一不对劲能1分钟退回吗？老页面受影响吗？安心上线准点下班。',
      fileSlug: 'infra_5min_prelaunch_checklist',
      prompt: [
        '我准备上线下面这项改动，请根据我的改动内容，帮我生成一份「上线前 5 分钟防漏检安心核对单」（纯大白话，最多 5 条打勾项）：',
        '',
        '请重点帮我确认：',
        '- [ ] 退路稳不稳：万一上线后发现不对劲，能不能在 1 分钟内关掉开关或切回旧版？',
        '- [ ] 老用户兼不兼容：没刷新页面或用着旧版本的用户，会不会点不动或白屏？',
        '- [ ] 第一眼看哪两个数字：上线后前 10 分钟，我盯住哪两个最直观的指标就知道稳了？',
        '- [ ] 群里怎么打招呼：附一句上线前后的简短群通知模板。',
        '',
        '本次准备上线的内容：',
        '"""',
        '[在这里简单写一下今天改了什么功能或配置]',
        '"""',
      ].join('\n'),
    }),
    Object.freeze({
      id: 'tip_infra_02',
      deptId: 'dept_infra',
      title: '《对事不对人的5分钟清爽复盘模板》',
      preview: '不甩锅、不写检讨书！只聊「时间线、哪里缺了自动提醒、下次怎么让工具帮人挡住」。',
      fileSlug: 'infra_5min_blameless_retro',
      prompt: [
        '请帮我把下面这次小插曲/线上问题，整理成一份「对事不对人、零指责、5分钟能读完」的清爽复盘小卡片：',
        '',
        '原则：严禁使用任何批评个人粗心的字眼，全部从「流程怎么更顺手、工具怎么提前挡住」的角度写：',
        '1. ⏱️ 【三行时间线】：几点发现 ➔ 怎么先恢复正常业务的 ➔ 实际影响范围；',
        '2. 🔍 【根本原因（看机制不看人）】：当时是哪个环节缺少自动检查或醒目提示，才让人容易踩坑？',
        '3. 🛡️ 【1~2个轻巧防呆改进】：下周就能顺手加上去的小护栏（明确谁来做、哪天完成）。',
        '',
        '事件经过简述：',
        '"""',
        '[在这里简单写一下发生了什么、怎么修好的]',
        '"""',
      ].join('\n'),
    }),
  ]);

  // --------------------------------------------------------------------------
  // Internal Bounded Runtime State
  // --------------------------------------------------------------------------
  const runtime = {
    initialized: false,
    dsBound: false,
    hoverBound: false,
    unlockedTipMap: Object.create(null), // { [tipId]: { id, deptId, title, unlockedAt, copyCount } }
    deptStealCursor: Object.create(null), // { [deptId]: number }
    petTrophies: {
      guardCount: 0,
      stolenDepts: [],
      latestDeptId: '',
      updatedAt: 0,
    },
    plotPopularityMap: Object.create(null), // { [workKey]: { realReuses, firstSeenTs } }
    hoveredPadIdx: -1,
    cursorClientX: -1,
    cursorClientY: -1,
    cursorActive: false,
    activeToastTipId: '',
    toastFadeTimer: null,
    toastRemoveTimer: null,
    toastHovered: false,
    lastCopiedText: '',
    lastDownloadedMd: null,
  };

  // --------------------------------------------------------------------------
  // Safe Helpers (XSS Clean, Resilient Storage, Dept Resolution)
  // --------------------------------------------------------------------------
  function getDS() {
    return (global && global.DioramaState) ? global.DioramaState : null;
  }

  function getState() {
    const ds = getDS();
    if (ds && typeof ds.getState === 'function') {
      try { return ds.getState(); } catch (_) { return null; }
    }
    return null;
  }

  function escHtml(val) {
    const ds = getDS();
    if (ds && typeof ds.esc === 'function') {
      return ds.esc(String(val ?? ''));
    }
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeParseJson(raw, fallback) {
    if (!raw || typeof raw !== 'string') return fallback;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fallback;
      return sanitizePlainObject(parsed, 0);
    } catch (_) {
      return fallback;
    }
  }

  function sanitizePlainObject(val, depth) {
    if (depth > 5) return null;
    if (Array.isArray(val)) {
      return val.slice(0, 64).map(item => sanitizePlainObject(item, depth + 1));
    }
    if (val && typeof val === 'object') {
      const clean = {};
      Object.keys(val).forEach(k => {
        if (DANGEROUS_KEYS.has(k)) return;
        clean[k] = sanitizePlainObject(val[k], depth + 1);
      });
      return clean;
    }
    return val;
  }

  function readStorage(key) {
    const ds = getDS();
    if (ds && typeof ds.safeStorageGet === 'function') {
      try { return ds.safeStorageGet(key); } catch (_) {}
    }
    try {
      if (global.localStorage && typeof global.localStorage.getItem === 'function') {
        return global.localStorage.getItem(key);
      }
    } catch (_) {}
    return null;
  }

  function writeStorage(key, valueStr) {
    const ds = getDS();
    if (ds && typeof ds.safeStorageSet === 'function') {
      try {
        ds.safeStorageSet(key, valueStr);
        return true;
      } catch (_) {}
    }
    try {
      if (global.localStorage && typeof global.localStorage.setItem === 'function') {
        global.localStorage.setItem(key, valueStr);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function resolveDeptId(rawDeptOrAlias) {
    if (!rawDeptOrAlias) {
      const st = getState();
      const active = st && (st.activeNeighborDeptId || st.activeWorkshopDeptId);
      if (active && DEPT_CATALOG[active]) return active;
      return 'dept_search';
    }
    const raw = String(
      typeof rawDeptOrAlias === 'object'
        ? (rawDeptOrAlias.deptId || rawDeptOrAlias.neighborId || rawDeptOrAlias.id || '')
        : rawDeptOrAlias
    ).trim();
    if (DEPT_CATALOG[raw]) return raw;
    if (LEGACY_DEPT_MAP[raw]) return LEGACY_DEPT_MAP[raw];
    const ds = getDS();
    if (ds && typeof ds.resolveNeighborDeptKey === 'function') {
      try {
        const mapped = ds.resolveNeighborDeptKey(raw);
        if (mapped && DEPT_CATALOG[mapped]) return mapped;
      } catch (_) {}
    }
    if (/agent|智能体/i.test(raw)) return 'dept_agent';
    if (/growth|增长|商业/i.test(raw)) return 'dept_growth';
    if (/multi|多模态/i.test(raw)) return 'dept_multimodal';
    if (/sg|local|狮城|合规/i.test(raw)) return 'dept_sg_local';
    if (/infra|基建|云原生/i.test(raw)) return 'dept_infra';
    return 'dept_search';
  }

  function getDeptMeta(deptIdOrAlias) {
    const id = resolveDeptId(deptIdOrAlias);
    return DEPT_CATALOG[id] || DEPT_CATALOG.dept_search;
  }

  function hashStringSimple(str) {
    const s = String(str || '');
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h >>> 0);
  }

  // --------------------------------------------------------------------------
  // Persistence & State Sync (`st.copiedPlaybooks` + `st.customAiPetTrophies`)
  // --------------------------------------------------------------------------
  function hydrateFromStorage() {
    // 1. Stolen Tips
    const rawTips = safeParseJson(readStorage(STORAGE_KEYS.STOLEN_TIPS), null);
    if (rawTips && typeof rawTips === 'object') {
      const items = Array.isArray(rawTips.items)
        ? rawTips.items
        : Object.values(rawTips);
      items.slice(0, 24).forEach(entry => {
        const tid = typeof entry === 'string' ? entry : (entry && entry.id);
        const validTip = GARDEN_TIPS.find(t => t.id === tid);
        if (!validTip) return;
        runtime.unlockedTipMap[validTip.id] = {
          id: validTip.id,
          deptId: validTip.deptId,
          title: validTip.title,
          unlockedAt: Number(entry && entry.unlockedAt) || Date.now(),
          copyCount: Math.max(0, Number(entry && entry.copyCount) || 0),
        };
      });
    }

    // 2. Pet Trophies
    const rawTrophies = safeParseJson(readStorage(STORAGE_KEYS.PET_TROPHIES), null);
    if (rawTrophies && typeof rawTrophies === 'object') {
      const gCount = Math.max(0, Math.min(9999, Math.floor(Number(rawTrophies.guardCount) || 0)));
      const rawDepts = Array.isArray(rawTrophies.stolenDepts) ? rawTrophies.stolenDepts : [];
      const cleanDepts = [];
      rawDepts.slice(-24).forEach(d => {
        const resolved = resolveDeptId(d);
        if (DEPT_CATALOG[resolved]) cleanDepts.push(resolved);
      });
      runtime.petTrophies.guardCount = gCount;
      runtime.petTrophies.stolenDepts = cleanDepts;
      runtime.petTrophies.latestDeptId = cleanDepts.length > 0 ? cleanDepts[cleanDepts.length - 1] : '';
      runtime.petTrophies.updatedAt = Number(rawTrophies.updatedAt) || 0;
    }

    // 3. Plot Popularity
    const rawPop = safeParseJson(readStorage(STORAGE_KEYS.PLOT_POPULARITY), null);
    if (rawPop && typeof rawPop === 'object' && !Array.isArray(rawPop)) {
      Object.keys(rawPop).slice(0, 32).forEach(k => {
        const rec = rawPop[k];
        if (!rec || typeof rec !== 'object') return;
        runtime.plotPopularityMap[k] = {
          realReuses: Math.max(0, Math.min(9999, Math.floor(Number(rec.realReuses) || 0))),
          firstSeenTs: Number(rec.firstSeenTs) || Date.now(),
        };
      });
    }

    syncStateMirrors();
  }

  function persistTipsToStorage() {
    const items = Object.keys(runtime.unlockedTipMap)
      .map(id => runtime.unlockedTipMap[id])
      .filter(Boolean);
    writeStorage(STORAGE_KEYS.STOLEN_TIPS, JSON.stringify({
      version: 24,
      updatedAt: Date.now(),
      items,
    }));
  }

  function persistTrophiesToStorage() {
    writeStorage(STORAGE_KEYS.PET_TROPHIES, JSON.stringify({
      version: 24,
      guardCount: runtime.petTrophies.guardCount,
      stolenDepts: runtime.petTrophies.stolenDepts.slice(-18),
      latestDeptId: runtime.petTrophies.latestDeptId,
      updatedAt: runtime.petTrophies.updatedAt || Date.now(),
    }));
  }

  function persistPopularityToStorage() {
    const keys = Object.keys(runtime.plotPopularityMap);
    if (keys.length > 32) {
      keys.slice(0, keys.length - 32).forEach(oldK => {
        delete runtime.plotPopularityMap[oldK];
      });
    }
    writeStorage(STORAGE_KEYS.PLOT_POPULARITY, JSON.stringify(runtime.plotPopularityMap));
  }

  function buildUnlockedPlaybookList() {
    return GARDEN_TIPS
      .filter(t => Boolean(runtime.unlockedTipMap[t.id]))
      .map(t => {
        const rec = runtime.unlockedTipMap[t.id];
        const dept = getDeptMeta(t.deptId);
        return {
          id: t.id,
          deptId: t.deptId,
          deptName: dept.deptName,
          deptFlag: dept.flag,
          title: t.title,
          preview: t.preview,
          prompt: t.prompt,
          unlockedAt: rec.unlockedAt,
          copyCount: rec.copyCount,
        };
      });
  }

  function buildPetTrophiesSnapshot(customPetOverride) {
    const st = getState();
    const petObj = customPetOverride || (st && st.customAiPet) || null;
    const petInline = (petObj && petObj.trophies && typeof petObj.trophies === 'object') ? petObj.trophies : null;
    const stInline = (st && st.customAiPetTrophies && typeof st.customAiPetTrophies === 'object') ? st.customAiPetTrophies : null;

    const guardCount = Math.max(
      runtime.petTrophies.guardCount || 0,
      Number(stInline && stInline.guardCount) || 0,
      Number(petInline && petInline.guardCount) || 0
    );

    let stolenDepts = runtime.petTrophies.stolenDepts.slice();
    if (stolenDepts.length === 0) {
      const fallbackArr = Array.isArray(petInline && petInline.stolenDepts)
        ? petInline.stolenDepts
        : (Array.isArray(stInline && stInline.stolenDepts) ? stInline.stolenDepts : []);
      stolenDepts = fallbackArr.map(d => resolveDeptId(d)).filter(d => Boolean(DEPT_CATALOG[d]));
    }

    const latestDeptId = stolenDepts.length > 0
      ? stolenDepts[stolenDepts.length - 1]
      : '';
    const latestFruit = latestDeptId ? (DEPT_TROPHY_FRUITS[latestDeptId] || null) : null;

    return {
      guardCount,
      stolenDepts,
      latestDeptId,
      latestFruit,
      updatedAt: runtime.petTrophies.updatedAt || Date.now(),
    };
  }

  function syncStateMirrors() {
    const ds = getDS();
    const st = getState();
    if (!st || typeof st !== 'object') return;

    const unlockedList = buildUnlockedPlaybookList();
    const trophySnap = {
      guardCount: runtime.petTrophies.guardCount,
      stolenDepts: runtime.petTrophies.stolenDepts.slice(),
      latestDeptId: runtime.petTrophies.latestDeptId,
      updatedAt: runtime.petTrophies.updatedAt || Date.now(),
    };

    const applyToState = s => {
      if (!s || typeof s !== 'object') return;
      s.copiedPlaybooks = unlockedList;
      if (!s.copiedPlaybookIds || typeof s.copiedPlaybookIds !== 'object' || Array.isArray(s.copiedPlaybookIds)) {
        s.copiedPlaybookIds = {};
      }
      unlockedList.forEach(item => {
        s.copiedPlaybookIds[item.id] = true;
      });
      s.customAiPetTrophies = trophySnap;
      if (s.customAiPet && typeof s.customAiPet === 'object') {
        s.customAiPet.trophies = {
          guardCount: trophySnap.guardCount,
          stolenDepts: trophySnap.stolenDepts.slice(),
          latestDeptId: trophySnap.latestDeptId,
        };
      }
    };

    if (ds && typeof ds.batch === 'function') {
      try {
        ds.batch(applyToState);
        return;
      } catch (_) {}
    }
    applyToState(st);
  }

  // --------------------------------------------------------------------------
  // Clipboard & Instant .md Download Helpers (Offline & Headless Safe)
  // --------------------------------------------------------------------------
  function execCommandCopyFallback(text) {
    if (typeof document === 'undefined' || !document.body) return false;
    const prevFocus = document.activeElement;
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', 'readonly');
    ta.setAttribute('aria-hidden', 'true');
    ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;';
    document.body.appendChild(ta);
    let ok = false;
    try {
      ta.focus({ preventScroll: true });
      ta.select();
      if (typeof ta.setSelectionRange === 'function') {
        ta.setSelectionRange(0, text.length);
      }
      if (typeof document.execCommand === 'function') {
        ok = Boolean(document.execCommand('copy'));
      }
    } catch (_) {
      ok = false;
    } finally {
      if (ta.parentNode) ta.parentNode.removeChild(ta);
      if (prevFocus && prevFocus !== document.body && typeof prevFocus.focus === 'function') {
        try { prevFocus.focus({ preventScroll: true }); } catch (_) {}
      }
    }
    return ok;
  }

  function resolveTipObject(tipOrId) {
    if (!tipOrId) {
      return GARDEN_TIPS.find(t => t.id === runtime.activeToastTipId) || GARDEN_TIPS[0];
    }
    if (typeof tipOrId === 'object' && tipOrId.prompt) return tipOrId;
    const id = typeof tipOrId === 'object' ? tipOrId.id : String(tipOrId).trim();
    return GARDEN_TIPS.find(t => t.id === id) || null;
  }

  function copyTipToClipboard(tipOrId) {
    const tip = resolveTipObject(tipOrId);
    if (!tip) return { ok: false, reason: 'tip_not_found' };

    const dept = getDeptMeta(tip.deptId);
    const fullText = `${tip.title}（来自：${dept.flag}${dept.deptName}）\n\n${tip.prompt}`;
    runtime.lastCopiedText = fullText;

    if (runtime.unlockedTipMap[tip.id]) {
      runtime.unlockedTipMap[tip.id].copyCount = (runtime.unlockedTipMap[tip.id].copyCount || 0) + 1;
      persistTipsToStorage();
      syncStateMirrors();
    }

    let copiedViaDom = execCommandCopyFallback(fullText);
    try {
      if (global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === 'function') {
        const res = global.navigator.clipboard.writeText(fullText);
        if (res && typeof res.then === 'function') {
          res.then(
            () => {},
            () => { if (!copiedViaDom) execCommandCopyFallback(fullText); }
          );
        }
        copiedViaDom = true;
      }
    } catch (_) {
      if (!copiedViaDom) copiedViaDom = execCommandCopyFallback(fullText);
    }

    updateToastCopiedFeedback();

    return {
      ok: true,
      tipId: tip.id,
      title: tip.title,
      copiedViaDom,
      text: fullText,
      feedback: '✅ 已复制，直接粘贴就能用！',
    };
  }

  function buildTipMarkdownDocument(tip) {
    const dept = getDeptMeta(tip.deptId);
    return [
      `# ${tip.title}`,
      '',
      `> ✨ **串门采风来源**：${dept.flag} ${dept.deptName} · ${dept.gardenName}`,
      `> 💡 **一句话用途**：${tip.preview}`,
      '',
      '## 📋 一键复制即用提示词 / 模板',
      '',
      '```text',
      tip.prompt,
      '```',
      '',
      '---',
      '*由《治愈绿洲 · 世界树》跨组串门采风自动收录 · 好玩不复杂*',
      '',
    ].join('\n');
  }

  function downloadTipMarkdown(tipOrId) {
    const tip = resolveTipObject(tipOrId);
    if (!tip) return { ok: false, reason: 'tip_not_found' };

    const mdContent = buildTipMarkdownDocument(tip);
    const cleanTitle = String(tip.title || '神仙小锦囊')
      .replace(/[《》\\/:*?"<>|\s]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 36);
    const fileName = `${cleanTitle || tip.fileSlug || tip.id}.md`;
    const byteLength = mdContent.length;

    runtime.lastDownloadedMd = {
      tipId: tip.id,
      fileName,
      content: mdContent,
      byteLength,
      ts: Date.now(),
    };

    if (
      typeof document === 'undefined' ||
      !document.body ||
      typeof Blob === 'undefined' ||
      typeof URL === 'undefined' ||
      typeof URL.createObjectURL !== 'function'
    ) {
      return {
        ok: true,
        skippedDom: true,
        tipId: tip.id,
        fileName,
        content: mdContent,
        byteLength,
      };
    }

    try {
      const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      link.rel = 'noopener';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      if (link.parentNode) link.parentNode.removeChild(link);
      setTimeout(() => {
        try { URL.revokeObjectURL(blobUrl); } catch (_) {}
      }, 1800);
      return {
        ok: true,
        skippedDom: false,
        tipId: tip.id,
        fileName,
        content: mdContent,
        byteLength,
      };
    } catch (_) {
      return {
        ok: true,
        skippedDom: true,
        tipId: tip.id,
        fileName,
        content: mdContent,
        byteLength,
      };
    }
  }

  // --------------------------------------------------------------------------
  // 1. Steal-a-Tip Micro-Card UI (`#oasis-loot-tip-card`, Non-Blocking Toast)
  // --------------------------------------------------------------------------
  function ensureToastStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById(TOAST_STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = TOAST_STYLE_ID;
    style.textContent = [
      `#${TOAST_CARD_ID} {`,
      '  position: fixed;',
      '  right: 16px;',
      '  bottom: 58px;',
      '  width: calc(100vw - 32px);',
      '  max-width: 330px;',
      '  z-index: 9200;',
      '  background: linear-gradient(180deg, #2b1d12 0%, #1f140d 100%);',
      '  border: 2px solid #f59e0b;',
      '  outline: 2px solid #3b2818;',
      '  border-radius: 14px;',
      '  padding: 10px 12px 11px 12px;',
      '  color: #fef3c7;',
      '  box-shadow: 0 10px 24px rgba(15, 10, 6, 0.56), inset 0 1px 0 rgba(254, 243, 199, 0.22);',
      '  font-family: "Nunito", "Quicksand", -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;',
      '  pointer-events: auto;',
      '  user-select: none;',
      '  opacity: 1;',
      '  transform: translate3d(0, 0, 0);',
      '  transition: opacity 0.28s ease, transform 0.28s cubic-bezier(0.16, 1, 0.3, 1);',
      '}',
      `#${TOAST_CARD_ID}.is-fading {`,
      '  opacity: 0;',
      '  transform: translate3d(0, 10px, 0);',
      '  pointer-events: none;',
      '}',
      `#${TOAST_CARD_ID} .oasis-loot-hdr {`,
      '  display: flex;',
      '  align-items: flex-start;',
      '  justify-content: space-between;',
      '  gap: 6px;',
      '  margin-bottom: 5px;',
      '}',
      `#${TOAST_CARD_ID} .oasis-loot-badge {`,
      '  font-size: 12px;',
      '  font-weight: 800;',
      '  line-height: 1.38;',
      '  color: #fde68a;',
      '}',
      `#${TOAST_CARD_ID} .oasis-loot-close {`,
      '  flex: 0 0 auto;',
      '  width: 22px;',
      '  height: 22px;',
      '  margin: -2px -3px 0 0;',
      '  border-radius: 999px;',
      '  border: 1px solid rgba(251, 191, 36, 0.42);',
      '  background: #382516;',
      '  color: #fef3c7;',
      '  font-size: 14px;',
      '  font-weight: 800;',
      '  line-height: 1;',
      '  cursor: pointer;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '}',
      `#${TOAST_CARD_ID} .oasis-loot-close:hover {`,
      '  background: #4b321e;',
      '  border-color: #fbbf24;',
      '}',
      `#${TOAST_CARD_ID} .oasis-loot-title {`,
      '  font-size: 13px;',
      '  font-weight: 800;',
      '  line-height: 1.4;',
      '  color: #fffbeb;',
      '  margin-bottom: 3px;',
      '}',
      `#${TOAST_CARD_ID} .oasis-loot-preview {`,
      '  font-size: 11.5px;',
      '  line-height: 1.42;',
      '  color: #fde8c8;',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  margin-bottom: 8px;',
      '}',
      `#${TOAST_CARD_ID} .oasis-loot-actions {`,
      '  display: flex;',
      '  align-items: center;',
      '  gap: 7px;',
      '}',
      `#${TOAST_CARD_ID} .oasis-loot-btn {`,
      '  border-radius: 9px;',
      '  padding: 5px 9px;',
      '  font-size: 11.5px;',
      '  font-weight: 800;',
      '  line-height: 1.25;',
      '  cursor: pointer;',
      '  border: 1.5px solid #3b2818;',
      '  transition: transform 0.12s ease, background-color 0.15s ease;',
      '}',
      `#${TOAST_CARD_ID} .oasis-loot-btn:active {`,
      '  transform: scale(0.97);',
      '}',
      `#${TOAST_CARD_ID} .oasis-loot-btn-copy {`,
      '  flex: 1 1 auto;',
      '  background: #f59e0b;',
      '  color: #24160b;',
      '  border-color: #fde68a;',
      '}',
      `#${TOAST_CARD_ID} .oasis-loot-btn-copy:hover {`,
      '  background: #fbbf24;',
      '}',
      `#${TOAST_CARD_ID} .oasis-loot-btn-copy.is-copied {`,
      '  background: #34d399;',
      '  color: #06281e;',
      '  border-color: #a7f3d0;',
      '}',
      `#${TOAST_CARD_ID} .oasis-loot-btn-dl {`,
      '  flex: 0 0 auto;',
      '  background: #3a2718;',
      '  color: #fef3c7;',
      '  border-color: rgba(251, 191, 36, 0.55);',
      '}',
      `#${TOAST_CARD_ID} .oasis-loot-btn-dl:hover {`,
      '  background: #4e3521;',
      '}',
    ].join('\n');
    document.head.appendChild(style);
  }

  function clearToastTimers() {
    if (runtime.toastFadeTimer) {
      clearTimeout(runtime.toastFadeTimer);
      runtime.toastFadeTimer = null;
    }
    if (runtime.toastRemoveTimer) {
      clearTimeout(runtime.toastRemoveTimer);
      runtime.toastRemoveTimer = null;
    }
  }

  function scheduleToastAutoFade(delayMs) {
    clearToastTimers();
    const waitMs = Math.max(400, Number(delayMs) || TOAST_AUTO_FADE_MS);
    runtime.toastFadeTimer = setTimeout(() => {
      if (runtime.toastHovered) return;
      dismissLootTipToast(false);
    }, waitMs);
  }

  function dismissLootTipToast(immediate) {
    clearToastTimers();
    runtime.toastHovered = false;
    if (typeof document === 'undefined') return;
    const card = document.getElementById(TOAST_CARD_ID);
    if (!card) return;
    if (immediate) {
      if (card.parentNode) card.parentNode.removeChild(card);
      return;
    }
    card.classList.add('is-fading');
    runtime.toastRemoveTimer = setTimeout(() => {
      if (card.parentNode) card.parentNode.removeChild(card);
      runtime.toastRemoveTimer = null;
    }, 300);
  }

  function updateToastCopiedFeedback() {
    if (typeof document === 'undefined') return;
    const card = document.getElementById(TOAST_CARD_ID);
    if (!card) return;
    const copyBtn = card.querySelector('[data-loot-action="copy"]');
    if (!copyBtn) return;
    copyBtn.textContent = '✅ 已复制，直接粘贴就能用！';
    copyBtn.classList.add('is-copied');
  }

  function showLootTipToast(tip, deptMeta, opts) {
    const options = (opts && typeof opts === 'object') ? opts : {};
    const resolvedTip = resolveTipObject(tip);
    if (!resolvedTip) return null;
    const dept = deptMeta || getDeptMeta(resolvedTip.deptId);
    runtime.activeToastTipId = resolvedTip.id;

    if (typeof document === 'undefined' || !document.body) {
      return null;
    }

    ensureToastStyles();
    clearToastTimers();

    let card = document.getElementById(TOAST_CARD_ID);
    if (!card) {
      card = document.createElement('aside');
      card.id = TOAST_CARD_ID;
      card.setAttribute('role', 'status');
      card.setAttribute('aria-live', 'polite');

      card.addEventListener('mouseenter', () => {
        runtime.toastHovered = true;
        clearToastTimers();
        card.classList.remove('is-fading');
      });

      card.addEventListener('mouseleave', () => {
        runtime.toastHovered = false;
        scheduleToastAutoFade(TOAST_HOVER_RESUME_MS);
      });

      card.addEventListener('click', e => {
        e.stopPropagation();
        const target = e.target && typeof e.target.closest === 'function'
          ? e.target.closest('[data-loot-action]')
          : null;
        if (!target) return;
        const action = target.getAttribute('data-loot-action');
        if (action === 'dismiss') {
          dismissLootTipToast(true);
        } else if (action === 'copy') {
          copyTipToClipboard(runtime.activeToastTipId);
        } else if (action === 'download') {
          downloadTipMarkdown(runtime.activeToastTipId);
        }
      });

      document.body.appendChild(card);
    }

    card.classList.remove('is-fading');
    card.style.borderColor = dept.accent || '#f59e0b';

    const headerText = `✨ 串门采风寻得【${dept.flag}${dept.deptName}】灵感锦囊！`;
    card.innerHTML = [
      '<div class="oasis-loot-hdr">',
      `  <div class="oasis-loot-badge">${escHtml(headerText)}</div>`,
      '  <button type="button" class="oasis-loot-close" data-loot-action="dismiss" aria-label="关闭小锦囊" title="关闭">×</button>',
      '</div>',
      `<div class="oasis-loot-title">${escHtml(resolvedTip.title)}</div>`,
      `<div class="oasis-loot-preview" title="${escHtml(resolvedTip.preview)}">${escHtml(resolvedTip.preview)}</div>`,
      '<div class="oasis-loot-actions">',
      '  <button type="button" class="oasis-loot-btn oasis-loot-btn-copy" data-loot-action="copy">📋 一键复制锦囊</button>',
      '  <button type="button" class="oasis-loot-btn oasis-loot-btn-dl" data-loot-action="download">💾 下载 .md</button>',
      '</div>',
    ].join('');

    runtime.toastHovered = false;
    scheduleToastAutoFade(options.durationMs || TOAST_AUTO_FADE_MS);
    return card;
  }

  function pickTipForDept(deptId, preferredTipId) {
    if (!Array.isArray(runtime.recentPickedTipIds)) runtime.recentPickedTipIds = [];
    const deptTips = GARDEN_TIPS.filter(t => t.deptId === deptId);
    const allPool = GARDEN_TIPS.slice();
    const pool = deptTips.length > 0 ? deptTips : allPool;
    if (preferredTipId) {
      const explicit = allPool.find(t => t.id === preferredTipId);
      if (explicit) {
        runtime.recentPickedTipIds = [explicit.id].concat(runtime.recentPickedTipIds.filter(x => x !== explicit.id)).slice(0, 8);
        return explicit;
      }
    }
    // 1. Prefer an unlocked/unseen tip from this garden first
    const firstLocked = pool.find(t => !runtime.unlockedTipMap[t.id] && !runtime.recentPickedTipIds.includes(t.id));
    if (firstLocked) {
      runtime.recentPickedTipIds = [firstLocked.id].concat(runtime.recentPickedTipIds.filter(x => x !== firstLocked.id)).slice(0, 8);
      return firstLocked;
    }
    // 2. Otherwise rotate across ALL 12+ tips excluding recently returned ones so consecutive raids NEVER repeat the same Skill!
    const freshAcrossAll = allPool.filter(t => !runtime.recentPickedTipIds.includes(t.id));
    const rotatePool = freshAcrossAll.length > 0 ? freshAcrossAll : allPool;
    const globalCursor = Number(runtime.globalTipRotateCursor || 0);
    const chosen = rotatePool[globalCursor % rotatePool.length] || allPool[0];
    runtime.globalTipRotateCursor = (globalCursor + 1) % Math.max(1, allPool.length);
    runtime.deptStealCursor[deptId] = ((runtime.deptStealCursor[deptId] || 0) + 1) % Math.max(1, pool.length);
    runtime.recentPickedTipIds = [chosen.id].concat(runtime.recentPickedTipIds.filter(x => x !== chosen.id)).slice(0, 8);
    return chosen;
  }

  function onNeighborStolen(payload) {
    const info = (payload && typeof payload === 'object') ? payload : {};
    const deptId = resolveDeptId(info.deptId || info.neighborId || info);
    const dept = getDeptMeta(deptId);
    const tip = pickTipForDept(deptId, info.tipId);

    if (!runtime.unlockedTipMap[tip.id]) {
      runtime.unlockedTipMap[tip.id] = {
        id: tip.id,
        deptId: tip.deptId,
        title: tip.title,
        unlockedAt: Date.now(),
        copyCount: 0,
      };
    }

    // Record pet raided fruit trophy simultaneously!
    recordPetRaidTrophy(deptId, { skipSync: true });

    persistTipsToStorage();
    persistTrophiesToStorage();
    syncStateMirrors();

    if (!info.silentToast) {
      showLootTipToast(tip, dept, { durationMs: info.durationMs });
    }

    return {
      ok: true,
      deptId: dept.id,
      deptName: dept.deptName,
      deptFlag: dept.flag,
      tip: {
        id: tip.id,
        deptId: tip.deptId,
        title: tip.title,
        preview: tip.preview,
        prompt: tip.prompt,
      },
      unlockedCount: Object.keys(runtime.unlockedTipMap).length,
      trophies: buildPetTrophiesSnapshot(),
    };
  }

  // --------------------------------------------------------------------------
  // 2. Popular Shared Plot Glow (`自家作品田 · 金色丰收微光`)
  // --------------------------------------------------------------------------
  function resolvePlotSlot(padIdx, slot) {
    if (slot && typeof slot === 'object') return slot;
    const st = getState();
    const idx = Math.max(0, Math.min(15, Math.floor(Number(padIdx) || 0)));
    return (st && Array.isArray(st.pads)) ? st.pads[idx] : null;
  }

  function isPlantedSkillSlot(slot) {
    if (!slot || typeof slot !== 'object') return false;
    return Boolean(slot.buildingId === 'skill_plot' || (slot.plantedSkill && typeof slot.plantedSkill === 'object'));
  }

  function getPlotWorkKey(padIdx, slot) {
    const ps = (slot && slot.plantedSkill && typeof slot.plantedSkill === 'object') ? slot.plantedSkill : {};
    const rawName = String(ps.id || ps.title || ps.fileName || `pad_${padIdx || 0}`).trim().slice(0, 64);
    return `plot_${Math.max(0, Math.floor(Number(padIdx) || 0))}_${rawName}`;
  }

  function getPlotPopularity(padIdx, slot) {
    const idx = Math.max(0, Math.min(15, Math.floor(Number(padIdx) || 0)));
    const resolvedSlot = resolvePlotSlot(idx, slot);
    if (!isPlantedSkillSlot(resolvedSlot)) {
      return {
        ok: true,
        padIdx: idx,
        isPlanted: false,
        count: 0,
        reuses: 0,
        reuseCount: 0,
        realReuses: 0,
        simulatedReuses: 0,
        isPopular: false,
        tier: 'none',
        hintText: '',
        label: '',
        valueOf() { return 0; },
        toString() { return '0'; },
      };
    }

    const ps = resolvedSlot.plantedSkill || {};
    const workKey = getPlotWorkKey(idx, resolvedSlot);
    if (!runtime.plotPopularityMap[workKey]) {
      runtime.plotPopularityMap[workKey] = {
        realReuses: 0,
        firstSeenTs: Number(ps.lastHarvestTs) || Date.now(),
      };
    }
    const rec = runtime.plotPopularityMap[workKey];
    const inlineReal = Math.max(
      0,
      Math.floor(Number(ps.reuseCount || ps.reuses || ps.downloads || 0))
    );
    const realReuses = Math.max(rec.realReuses || 0, inlineReal);

    // Deterministic cozy colleague reuses + gentle organic growth over time
    const titleSeed = hashStringSimple(`${ps.title || ps.fileName || 'oasis_work'}_${idx}`);
    const scoreBoost = Math.max(0, Math.min(4, Math.floor(((Number(ps.score) || 82) - 72) / 7)));
    const baseSim = 2 + (titleSeed % 5) + scoreBoost; // 2..10 initial warm colleague reuses
    const ageMs = Math.max(0, Date.now() - (rec.firstSeenTs || Date.now()));
    const organicGrowth = Math.min(18, Math.floor(ageMs / (14 * 60 * 1000)));
    const simulatedReuses = baseSim + organicGrowth;
    const totalCount = Math.max(1, realReuses + simulatedReuses);

    const tier = totalCount >= 12 ? 'gold_abundant' : (totalCount >= 6 ? 'warm_glow' : 'sprout_glow');
    const hintText = `🔥已被跨组复用 ${totalCount} 次`;

    return {
      ok: true,
      padIdx: idx,
      isPlanted: true,
      count: totalCount,
      reuses: totalCount,
      reuseCount: totalCount,
      realReuses,
      simulatedReuses,
      isPopular: totalCount >= 1,
      tier,
      hintText,
      label: hintText,
      valueOf() { return totalCount; },
      toString() { return String(totalCount); },
    };
  }

  function recordPlotReuse(padIdxOrKey, delta) {
    const step = Math.max(1, Math.min(20, Math.floor(Number(delta) || 1)));
    let workKey = '';
    if (typeof padIdxOrKey === 'number' || /^\d+$/.test(String(padIdxOrKey || ''))) {
      const idx = Math.max(0, Math.min(7, Math.floor(Number(padIdxOrKey) || 0)));
      const slot = resolvePlotSlot(idx, null);
      workKey = getPlotWorkKey(idx, slot || { buildingId: 'skill_plot', plantedSkill: {} });
    } else {
      workKey = String(padIdxOrKey || 'plot_0_default').slice(0, 80);
    }

    if (!runtime.plotPopularityMap[workKey]) {
      runtime.plotPopularityMap[workKey] = { realReuses: 0, firstSeenTs: Date.now() };
    }
    runtime.plotPopularityMap[workKey].realReuses += step;
    persistPopularityToStorage();
    return runtime.plotPopularityMap[workKey].realReuses;
  }

  function setHoveredPlot(padIdx) {
    runtime.hoveredPadIdx = (padIdx === null || padIdx === undefined || padIdx < 0)
      ? -1
      : Math.floor(Number(padIdx));
    return runtime.hoveredPadIdx;
  }

  function bindPassiveCanvasHover() {
    if (runtime.hoverBound || typeof global.addEventListener !== 'function') return;
    runtime.hoverBound = true;

    global.addEventListener('mousemove', e => {
      runtime.cursorClientX = e.clientX;
      runtime.cursorClientY = e.clientY;
      runtime.cursorActive = true;
    }, { passive: true });

    global.addEventListener('blur', () => {
      runtime.cursorActive = false;
    }, { passive: true });
  }

  function isPlotHovered(padIdx, px, py, opts) {
    if (opts && typeof opts === 'object') {
      if (typeof opts.hovered === 'boolean') return opts.hovered;
      if (typeof opts.isHovered === 'boolean') return opts.isHovered;
    }
    if (runtime.hoveredPadIdx === padIdx) return true;

    if (!runtime.cursorActive || typeof document === 'undefined') return false;
    const canvas = document.getElementById('scene-canvas') || document.querySelector('canvas');
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return false;
    const rect = canvas.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return false;

    const vxNorm = (runtime.cursorClientX - rect.left) / rect.width;
    const vyNorm = (runtime.cursorClientY - rect.top) / rect.height;
    if (vxNorm < 0 || vxNorm > 1 || vyNorm < 0 || vyNorm > 1) return false;

    const eng = global.DioramaEngine;
    const perf = (eng && typeof eng.getPerformanceDiagnostics === 'function')
      ? eng.getPerformanceDiagnostics()
      : null;
    const cam = (eng && typeof eng.getCamera === 'function')
      ? eng.getCamera()
      : null;

    const viewW = (perf && perf.logicalWidth) || MAP_W;
    const viewH = (perf && perf.logicalHeight) || MAP_H;
    const effZoom = (cam && cam.effectiveZoom) || 1;
    const camCx = (cam && typeof cam.cx === 'number') ? cam.cx : 0.5;
    const camCy = (cam && typeof cam.cy === 'number') ? cam.cy : 0.5;

    const worldX = (vxNorm * viewW - viewW / 2) / effZoom + camCx * MAP_W;
    const worldY = (vyNorm * viewH - viewH / 2) / effZoom + camCy * MAP_H;

    return Math.hypot(worldX - px, worldY - (py - 28)) <= 50;
  }

  function drawSafeEllipse(ctx, cx, cy, rx, ry) {
    if (typeof ctx.ellipse === 'function') {
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    } else if (typeof ctx.arc === 'function') {
      ctx.arc(cx, cy, (rx + ry) * 0.5, 0, Math.PI * 2);
    }
  }

  function drawSafeRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    if (typeof ctx.quadraticCurveTo === 'function') {
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
    } else {
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawPopularPlotSparkle(ctx, px, py, padIdx, slot, t, opts) {
    if (!ctx || typeof ctx.save !== 'function') return false;
    const pop = getPlotPopularity(padIdx, slot);
    if (!pop.isPlanted || pop.count <= 0) return false;

    const time = Number(t) || 0;
    const seed = (Number(padIdx) || 0) * 1.37;
    const fireflyCount = pop.tier === 'gold_abundant' ? 6 : (pop.tier === 'warm_glow' ? 5 : 4);
    const shimmer = 0.84 + Math.sin(time * 2.8 + seed) * 0.16;

    ctx.save();
    ctx.translate(px, py);

    // 1) Warm golden harvest ground aura
    ctx.globalAlpha = (pop.tier === 'gold_abundant' ? 0.28 : 0.20) * shimmer;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    drawSafeEllipse(ctx, 0, -4, 35 * shimmer, 16.5 * shimmer);
    ctx.fill();

    // 2) Drifting warm golden fireflies around the planted work
    for (let i = 0; i < fireflyCount; i++) {
      const phase = time * (0.85 + (i % 3) * 0.18) + i * ((Math.PI * 2) / fireflyCount) + seed;
      const lift = ((time * 0.42 + i * 0.23 + seed * 0.1) % 1);
      const fx = Math.cos(phase) * (18 + (i % 2) * 8);
      const fy = -16 - lift * 44 + Math.sin(phase * 1.7) * 3.5;
      const alpha = Math.sin(lift * Math.PI) * 0.92;

      // Soft warm glow halo
      ctx.globalAlpha = alpha * 0.36;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(fx, fy, 4.6, 0, Math.PI * 2);
      ctx.fill();

      // Crisp golden firefly core
      ctx.globalAlpha = alpha;
      ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#fbbf24';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3) Subtle 4-point harvest starlight twinkle for well-reused works
    if (pop.count >= 5) {
      const starPulse = Math.max(0, Math.sin(time * 3.6 + seed));
      if (starPulse > 0.15) {
        const sx = 20;
        const sy = -54 + Math.sin(time * 2.2) * 2.5;
        const sr = 3.8 * starPulse;
        ctx.globalAlpha = 0.88 * starPulse;
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.moveTo(sx, sy - sr);
        ctx.lineTo(sx + sr * 0.32, sy - sr * 0.32);
        ctx.lineTo(sx + sr, sy);
        ctx.lineTo(sx + sr * 0.32, sy + sr * 0.32);
        ctx.lineTo(sx, sy + sr);
        ctx.lineTo(sx - sr * 0.32, sy + sr * 0.32);
        ctx.lineTo(sx - sr, sy);
        ctx.lineTo(sx - sr * 0.32, sy - sr * 0.32);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 4) Hover-only micro hint (`🔥已被跨组复用 N 次` — ZERO permanent text clutter!)
    if (isPlotHovered(Number(padIdx) || 0, px, py, opts)) {
      const hint = pop.hintText;
      ctx.globalAlpha = 1;
      ctx.font = '800 11.5px "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif';
      const measured = (typeof ctx.measureText === 'function' && ctx.measureText(hint))
        ? ctx.measureText(hint).width
        : hint.length * 11;
      const pillW = Math.max(118, Math.round(measured + 18));
      const pillH = 22;
      const bx = -Math.round(pillW / 2);
      const by = -88;

      ctx.fillStyle = '#291c12';
      ctx.strokeStyle = COZY_OUTLINE_HEX;
      ctx.lineWidth = 2.4;
      drawSafeRoundedRect(ctx, bx, by, pillW, pillH, 11);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.2;
      drawSafeRoundedRect(ctx, bx + 1, by + 1, pillW - 2, pillH - 2, 10);
      ctx.stroke();

      if (typeof ctx.fillText === 'function') {
        ctx.fillStyle = '#fef3c7';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(hint, 0, by + pillH / 2 + 0.5);
      }
    }

    ctx.restore();
    return true;
  }

  // --------------------------------------------------------------------------
  // 3. Automatic Visual Pet Trophies on Canvas (`灵宠 · 蠢萌战利品小挂件`)
  // --------------------------------------------------------------------------
  function onPetGuardSuccess(payload) {
    const step = Math.max(1, Math.min(10, Math.floor(Number(payload && payload.count) || 1)));
    runtime.petTrophies.guardCount = Math.min(9999, (runtime.petTrophies.guardCount || 0) + step);
    runtime.petTrophies.updatedAt = Date.now();
    persistTrophiesToStorage();
    syncStateMirrors();
    return buildPetTrophiesSnapshot();
  }

  function recordPetRaidTrophy(deptIdOrAlias, opts) {
    const deptId = resolveDeptId(deptIdOrAlias);
    const list = runtime.petTrophies.stolenDepts.filter(d => d !== deptId);
    list.push(deptId);
    runtime.petTrophies.stolenDepts = list.slice(-12);
    runtime.petTrophies.latestDeptId = deptId;
    runtime.petTrophies.updatedAt = Date.now();

    if (!opts || !opts.skipSync) {
      persistTrophiesToStorage();
      syncStateMirrors();
    }
    return buildPetTrophiesSnapshot();
  }

  function resetPetTrophies() {
    runtime.petTrophies = {
      guardCount: 0,
      stolenDepts: [],
      latestDeptId: '',
      updatedAt: Date.now(),
    };
    persistTrophiesToStorage();
    syncStateMirrors();
    return buildPetTrophiesSnapshot();
  }

  function computePetBobOffset(customPet, t) {
    const moveStyle = String((customPet && customPet.movementStyle) || 'orbit_float');
    if (moveStyle === 'bouncy_waddle') {
      return Math.abs(Math.sin(t * 7.4)) * 4.2;
    }
    if (moveStyle === 'hero_hover') {
      return 5.5 + Math.sin(t * 3.6) * 2.8;
    }
    if (moveStyle === 'swift_dash') {
      return Math.abs(Math.sin(t * 11.0)) * 4.5;
    }
    return Math.abs(Math.sin(t * 6.8)) * 3.0;
  }

  // Draws cozy 🌺 护园小红花 + 小木盾徽章 tucked beside the pet's ear
  function drawEarGuardBadge(ctx, earX, earY, guardCount, t) {
    const sway = Math.sin(t * 5.2) * 0.12;
    ctx.save();
    ctx.translate(earX, earY);
    if (typeof ctx.rotate === 'function') ctx.rotate(sway);

    // Tiny warm oak mini-shield backing
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = COZY_OUTLINE_HEX;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -6.2);
    ctx.lineTo(5.4, -4.2);
    ctx.lineTo(4.6, 1.8);
    ctx.lineTo(0, 6.0);
    ctx.lineTo(-4.6, 1.8);
    ctx.lineTo(-5.4, -4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner warm gold shield trim
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(0, -4.3);
    ctx.lineTo(3.4, -2.9);
    ctx.lineTo(2.9, 1.1);
    ctx.lineTo(0, 4.0);
    ctx.lineTo(-2.9, 1.1);
    ctx.lineTo(-3.4, -2.9);
    ctx.closePath();
    ctx.fill();

    // Cute 5-petal 🌺 护园小红花 centered on top of the mini wooden shield
    ctx.fillStyle = '#fb7185';
    ctx.strokeStyle = COZY_OUTLINE_HEX;
    ctx.lineWidth = 1.25;
    for (let p = 0; p < 5; p++) {
      const ang = (p * Math.PI * 2) / 5 - Math.PI / 2;
      const px0 = Math.cos(ang) * 2.8;
      const py0 = -0.6 + Math.sin(ang) * 2.8;
      ctx.beginPath();
      ctx.arc(px0, py0, 2.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Sunny stamen core
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -0.6, 1.55, 0, Math.PI * 2);
    ctx.fill();

    // Veteran guardian golden star dot when guardCount >= 3
    if (guardCount >= 3) {
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = COZY_OUTLINE_HEX;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(5.2, -5.4, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  // Draws latest stolen mini fruit balanced capybara-style on top of the pet's head!
  function drawHeadBalancedFruit(ctx, headX, headY, deptId, t) {
    const wobble = Math.sin(t * 4.6 - 0.4) * 0.09;
    const fruitMeta = DEPT_TROPHY_FRUITS[deptId] || DEPT_TROPHY_FRUITS.dept_search;
    const kind = fruitMeta.kind;

    ctx.save();
    ctx.translate(headX, headY);
    if (typeof ctx.rotate === 'function') ctx.rotate(wobble);

    // Tiny cozy shadow cushion on top of pet's head
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = COZY_OUTLINE_HEX;
    ctx.beginPath();
    drawSafeEllipse(ctx, 0, 4.4, 5.6, 1.9);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (kind === 'kumquat') {
      // 🍊 Golden Kumquat (`dept_search`)
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = COZY_OUTLINE_HEX;
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      drawSafeEllipse(ctx, 0, 0, 5.4, 4.6);
      ctx.fill();
      ctx.stroke();

      // Warm sunny highlight
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(-1.8, -1.5, 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Sprout leaf
      ctx.fillStyle = '#22c55e';
      ctx.strokeStyle = COZY_OUTLINE_HEX;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      drawSafeEllipse(ctx, 2.2, -4.8, 2.8, 1.4);
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'peach') {
      // 🍑 Pink Peach (`dept_growth`)
      ctx.fillStyle = '#fb7185';
      ctx.strokeStyle = COZY_OUTLINE_HEX;
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.moveTo(0, -5.6);
      if (typeof ctx.quadraticCurveTo === 'function') {
        ctx.quadraticCurveTo(6.2, -3.2, 5.2, 1.8);
        ctx.quadraticCurveTo(2.8, 4.8, 0, 4.2);
        ctx.quadraticCurveTo(-2.8, 4.8, -5.2, 1.8);
        ctx.quadraticCurveTo(-6.2, -3.2, 0, -5.6);
      } else {
        drawSafeEllipse(ctx, 0, 0, 5.3, 4.8);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Creamy blush cheek
      ctx.fillStyle = '#ffe4e6';
      ctx.beginPath();
      ctx.arc(-1.7, -1.1, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Twin leaf
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = COZY_OUTLINE_HEX;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      drawSafeEllipse(ctx, 2.4, -4.6, 2.6, 1.3);
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'berry') {
      // 🫐 Glowing Starry Berry (`dept_multimodal`)
      ctx.fillStyle = '#c084fc';
      ctx.globalAlpha = 0.34;
      ctx.beginPath();
      ctx.arc(0, -0.5, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.strokeStyle = COZY_OUTLINE_HEX;
      ctx.lineWidth = 1.75;
      ctx.fillStyle = '#6366f1';
      ctx.beginPath();
      ctx.arc(-2.4, 0.8, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#7c3aed';
      ctx.beginPath();
      ctx.arc(2.1, 0.4, 3.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e9d5ff';
      ctx.beginPath();
      ctx.arc(1.0, -1.0, 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'pandan') {
      // 🌿 Fragrant Pandan Blades (`dept_sg_local`)
      ctx.strokeStyle = COZY_OUTLINE_HEX;
      ctx.lineWidth = 1.7;

      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.moveTo(-1, 3.8);
      if (typeof ctx.quadraticCurveTo === 'function') {
        ctx.quadraticCurveTo(-6.8, -1.5, -4.6, -6.5);
        ctx.quadraticCurveTo(-0.5, -2.4, -1, 3.8);
      } else {
        drawSafeEllipse(ctx, -3, -1.5, 2.4, 5.0);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.moveTo(0.4, 3.8);
      if (typeof ctx.quadraticCurveTo === 'function') {
        ctx.quadraticCurveTo(1.2, -3.2, 5.8, -6.2);
        ctx.quadraticCurveTo(5.2, 0.4, 0.4, 3.8);
      } else {
        drawSafeEllipse(ctx, 2.8, -1.2, 2.4, 5.0);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'dew_flower') {
      // 💧 Crystal Dew Orchid (`dept_agent`)
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = COZY_OUTLINE_HEX;
      ctx.lineWidth = 1.5;
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + Math.PI / 4;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 2.8, Math.sin(a) * 2.4, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Shimmering crystal dewdrop crown
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(0, -5.8);
      ctx.lineTo(2.3, -1.2);
      ctx.arc(0, -0.8, 2.3, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // 🌲 Cozy Alpine Pinecone (`dept_infra`)
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = COZY_OUTLINE_HEX;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      drawSafeEllipse(ctx, -2.6, 2.6, 3.2, 1.3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = COZY_OUTLINE_HEX;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      drawSafeEllipse(ctx, 0, -0.4, 4.5, 5.4);
      ctx.fill();
      ctx.stroke();

      // Warm pinecone scale lines
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-2.6, -1.8);
      ctx.lineTo(2.6, 0.6);
      ctx.moveTo(2.6, -1.8);
      ctx.lineTo(-2.6, 0.6);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawPetTrophiesOnCanvas(ctx, px, py, customPet, facing, t) {
    if (!ctx || typeof ctx.save !== 'function') return { drawnGuard: false, drawnFruit: false };
    const trophies = buildPetTrophiesSnapshot(customPet);
    const hasGuard = trophies.guardCount >= 1;
    const hasFruit = trophies.stolenDepts.length >= 1 && Boolean(trophies.latestDeptId);
    if (!hasGuard && !hasFruit) {
      return { drawnGuard: false, drawnFruit: false };
    }

    const time = Number(t) || 0;
    const dir = (facing === -1 || facing === 'left') ? -1 : 1;
    const bob = computePetBobOffset(customPet, time);
    const secondaryLag = Math.sin(time * 6.8 - 0.5) * 1.1;

    ctx.save();
    ctx.translate(px, py);

    // 1) Guard Trophy: 🌺 护园小红花 / 小木盾徽章 tucked beside the pet's ear
    if (hasGuard) {
      const earX = -dir * 14.5;
      const earY = -30.5 - bob + secondaryLag * 0.6;
      drawEarGuardBadge(ctx, earX, earY, trophies.guardCount, time);
    }

    // 2) Steal Trophy: Latest mini fruit balanced cutely on top of the pet's head (capybara-style!)
    if (hasFruit) {
      const headX = dir * 1.5;
      const headY = -43.5 - bob + secondaryLag;
      drawHeadBalancedFruit(ctx, headX, headY, trophies.latestDeptId, time);
    }

    ctx.restore();
    return {
      drawnGuard: hasGuard,
      drawnFruit: hasFruit,
      guardCount: trophies.guardCount,
      latestDeptId: trophies.latestDeptId,
    };
  }

  // --------------------------------------------------------------------------
  // Event Binding & Auto-Init
  // --------------------------------------------------------------------------
  function bindDioramaEvents() {
    if (runtime.dsBound) return true;
    const ds = getDS();
    if (!ds || typeof ds.on !== 'function') return false;
    runtime.dsBound = true;

    ds.on('economy:neighborStolen', payload => {
      onNeighborStolen(payload);
    });

    ds.on('pet:guardSuccess', payload => {
      onPetGuardSuccess(payload);
    });

    ds.on('ai:workflowReused', payload => {
      if (payload && payload.padIdx !== undefined) {
        recordPlotReuse(payload.padIdx, 1);
      } else {
        const st = getState();
        if (st && Array.isArray(st.pads)) {
          const plantedIdx = st.pads.findIndex(sl => isPlantedSkillSlot(sl));
          if (plantedIdx >= 0) recordPlotReuse(plantedIdx, 1);
        }
      }
    });

    ds.on('workshop:skillPlanted', payload => {
      if (payload && payload.padIdx !== undefined) {
        getPlotPopularity(payload.padIdx, null);
        persistPopularityToStorage();
      }
    });

    syncStateMirrors();
    return true;
  }

  function init() {
    if (!runtime.initialized) {
      runtime.initialized = true;
      hydrateFromStorage();
      bindPassiveCanvasHover();
    }
    bindDioramaEvents();
    if (!runtime.dsBound && typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', () => {
        bindDioramaEvents();
        syncStateMirrors();
      }, { once: true });
    }
    return GardenLootTrophies;
  }

  function getAllTips() {
    return GARDEN_TIPS.map(t => {
      const dept = getDeptMeta(t.deptId);
      const rec = runtime.unlockedTipMap[t.id] || null;
      return {
        id: t.id,
        deptId: t.deptId,
        deptName: dept.deptName,
        deptFlag: dept.flag,
        title: t.title,
        preview: t.preview,
        prompt: t.prompt,
        unlocked: Boolean(rec),
        unlockedAt: rec ? rec.unlockedAt : 0,
        copyCount: rec ? rec.copyCount : 0,
      };
    });
  }

  function getTipsByDept(deptIdOrAlias) {
    const deptId = resolveDeptId(deptIdOrAlias);
    return getAllTips().filter(t => t.deptId === deptId);
  }

  function getUnlockedTips() {
    return buildUnlockedPlaybookList();
  }

  const GardenLootTrophies = {
    STORAGE_KEYS,
    GARDEN_TIPS,
    DEPT_TROPHY_FRUITS,
    init,
    // 1. Steal-a-Tip Micro-Card
    getAllTips,
    getTipsByDept,
    getUnlockedTips,
    onNeighborStolen,
    showLootTipToast,
    dismissLootTipToast,
    copyTipToClipboard,
    downloadTipMarkdown,
    getLastCopiedText: () => runtime.lastCopiedText,
    getLastDownloadedMarkdown: () => (runtime.lastDownloadedMd ? { ...runtime.lastDownloadedMd } : null),
    // 2. Popular Shared Plot Glow
    getPlotPopularity,
    recordPlotReuse,
    setHoveredPlot,
    isPlotHovered,
    drawPopularPlotSparkle,
    // 3. Automatic Visual Pet Trophies on Canvas
    onPetGuardSuccess,
    recordPetRaidTrophy,
    getPetTrophies: customPet => buildPetTrophiesSnapshot(customPet),
    resetPetTrophies,
    drawPetTrophiesOnCanvas,
  };

  if (!global.OasisModules || typeof global.OasisModules !== 'object') {
    global.OasisModules = {};
  }
  global.OasisModules.GardenLootTrophies = GardenLootTrophies;

  init();
})(typeof window !== 'undefined' ? window : globalThis);
