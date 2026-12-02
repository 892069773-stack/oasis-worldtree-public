/* ============================================================================
 * 《绿洲世界树（圆润手绘箱庭旗舰版）》v22.0 极简清朗 · 海风围炉夜话陪伴灯塔、去职级徽章与世界树「+1 我也卡在这」共鸣墙版
 * 灯塔海风围炉夜话陪伴与三步寻因直通卡 · 世界树部门公共环节「+1 我也卡在这」共鸣墙 · 235/235 水位互补 · <7人小团队强制向上合并
 * File: hrbp_lighthouse.js
 * Global Export: window.DioramaHRBP
 * Owner: @hrbp-lighthouse
 *
 * v22.0 Storytelling Companionship & Badge Clarity Upgrades:
 *  1) West Gate `lighthouse`: Atmospheric 《🕯️ 海风围炉夜话 · 守塔老爷爷陪聊气泡》 dynamically responding
 *     with warm, story-rich emotional companionship as users select Step ①/②/③ chips or refill ginger tea,
 *     blended seamlessly into the 3-Step Root-Cause Attribution Funnel (+35✨ + 🔮悄悄话药水).
 *  2) North Gate `sanctuary`: Role-Perspective (`BizDriver` / `Architect` / `ProdBuilder`) `对事不对人`
 *     prompt chips + 《📌 部门公共环节卡点共鸣墙》 with `X / 7 人共鸣` progress & 1-click `👍 +1 我也卡在这 (+10✨)`.
 *  3) HRBP Prism Console Sync: Anonymized 《🔍 灯塔三步寻因直通卡》 inbox (`<7人` strictly merged into `≥7人`
 *     parent depts) + Knowledge Gallery (`Top 20% 👑已售`) & `探索/巧匠/共创徽章` AI Role asset reuse highlights.
 *  4) Zero Negative Overtime/Red-Desk Tracking & Zero Folklore Terms — 100% positive collaboration & privacy.
 * ============================================================================ */
(function (global) {
  'use strict';

  const A1_COMPLIANCE_URL = '';
  const MIN_DISPLAY_TEAM_SIZE = 7;
  const PRIVACY_REASSURANCE_PILL = '🛡️ 前台绝对不记名 · 后台不足7人小团队自动向上合并保护，绝不暴露个人';
  const SMALL_TEAM_MERGE_BADGE = '🛡️ <7人小团队已自动向上合并展示';
  const FUNNEL_PRIVACY_SEAL = '🔒 1对1匿名直达真人 HRBP · 不公开上墙 · 不足7人小队自动合并保护';
  const BOTTLENECK_RESONANCE_TARGET = 7;

  // 不足 7 人的敏捷创新小团队（3–5人 New Pizza Team）：后台强制自动向上并入所属 ≥7 人母部门聚合展示，绝不单独穿透
  const SMALL_PIZZA_TEAMS_MERGED = Object.freeze([
    Object.freeze({
      id: 'pct_c_club',
      name: 'C Club PCT',
      label: 'C Club PCT · 4人',
      headcount: 4,
      parentDeptId: 'dept_agent',
      parentDeptName: '新加坡智能体组',
      mergeRule: '<7人小团队自动并入母部门聚合统计',
    }),
    Object.freeze({
      id: 'pct_mefree',
      name: 'MeFree PCT',
      label: 'MeFree PCT · 5人',
      headcount: 5,
      parentDeptId: 'dept_growth',
      parentDeptName: '商业化增长组',
      mergeRule: '<7人小团队自动并入母部门聚合统计',
    }),
    Object.freeze({
      id: 'pct_voice_ime',
      name: '纯语音输入法 PCT',
      label: '纯语音输入法 PCT · 4人',
      headcount: 4,
      parentDeptId: 'dept_multimodal',
      parentDeptName: '多模态大模型组',
      mergeRule: '<7人小团队自动并入母部门聚合统计',
    }),
  ]);

  // [示例基准数据] 全站统一六大 ≥7人母部门演示基线（全员合计 44+38+36+42+35+40 = 235人，已自动合并 <7人 New Pizza Team）
  const SIX_SIGNATURE_DEPTS = Object.freeze([
    {
      id: 'dept_search',
      flag: '🔎',
      deptName: '搜索架构组',
      gardenName: '琥珀金柑园',
      headcount: 44,
      mergedSmallTeams: Object.freeze([]),
      weather: '🌿 金柑满枝',
      vitality: 91,
      delta: '+11%',
      color: '#f59e0b',
      interactions: '团队IM拍板/换物 46次',
      sgNote: 'T03 异步拍板高效协同',
      topPrompt: '慢接口 30 秒定位瓶颈提问词',
    },
    {
      id: 'dept_agent',
      flag: '🤖',
      deptName: '新加坡智能体组',
      gardenName: '南洋兰花晶露园',
      headcount: 38,
      mergedSmallTeams: Object.freeze(['C Club PCT · 4人']),
      weather: '💧 兰花凝露',
      vitality: 89,
      delta: '+15%',
      color: '#38bdf8',
      interactions: '双语协同 38次',
      sgNote: '已并入 C Club PCT · 4人 ｜ T01 工作签常检',
      topPrompt: '中英双语复杂任务自动拆步骤提问词',
    },
    {
      id: 'dept_growth',
      flag: '📈',
      deptName: '商业化增长组',
      gardenName: '霞光蜜桃果园',
      headcount: 36,
      mergedSmallTeams: Object.freeze(['MeFree PCT · 5人']),
      weather: '🚀 本月进步最快',
      vitality: 87,
      delta: '+19%',
      color: '#fb7185',
      interactions: '小院换物 34次',
      sgNote: '已并入 MeFree PCT · 5人 ｜ T03 弹性协同',
      topPrompt: '东南亚节庆接地气卖点标题提问词',
    },
    {
      id: 'dept_multimodal',
      flag: '🧠',
      deptName: '多模态大模型组',
      gardenName: '星云蓝莓灵草园',
      headcount: 42,
      mergedSmallTeams: Object.freeze(['纯语音输入法 PCT · 4人']),
      weather: '✨ 星云丰收',
      vitality: 93,
      delta: '+12%',
      color: '#a78bfa',
      interactions: 'AI资产复用 29次',
      sgNote: '已并入 纯语音输入法 PCT · 4人 ｜ 错峰异步协同',
      topPrompt: '设计图与实机画面一键找茬提问词',
    },
    {
      id: 'dept_sg_local',
      flag: '🇸🇬',
      deptName: '狮城本地化合规组',
      gardenName: '斑兰椰林茶园',
      headcount: 35,
      mergedSmallTeams: Object.freeze([]),
      weather: '🌟 高效协同标兵',
      vitality: 95,
      delta: '+14%',
      color: '#10b981',
      interactions: '本地答疑 41次',
      sgNote: 'T01 / T09 / T03 全部绿灯标杆',
      topPrompt: '出海文案地道表达自检提问词',
    },
    {
      id: 'dept_infra',
      flag: '🛡️',
      deptName: '跨国云原生基建组',
      gardenName: '苍翠灵木松园',
      headcount: 40,
      mergedSmallTeams: Object.freeze([]),
      weather: '🌲 稳如泰山',
      vitality: 90,
      delta: '+9%',
      color: '#34d399',
      interactions: '排障搭手 22次',
      sgNote: 'T01 外派续签提前督办',
      topPrompt: '五分钟清爽复盘改进单提问词',
    },
  ]);

  // [示例基准数据] 季度调研水位演示基线（[示例基准数据] 参与率 100% · 235/235）× 绿洲定性归因互补矩阵（严格仅含 风气/士气/信心 三维）
  const Q_SURVEY_BENCHMARK_235 = Object.freeze({
    isDemoBaseline: true,
    badge: '[示例基准数据] 全员参与 100% · 235/235',
    participationRate: '100%',
    respondents: 235,
    totalHeadcount: 235,
    positioning: '世界树共鸣墙看公共流程，海边灯塔树洞听1对1真心话',
    privacyRule: SMALL_TEAM_MERGE_BADGE,
    dimensions: Object.freeze({
      culture: Object.freeze({
        id: 'culture',
        icon: '🌱',
        name: '风气',
        gap: '重点呵护',
        highlight: '奖优罚劣透明公正获普遍认可',
        painPoint: '期待复杂决策时多一些面对面拆解示范',
        summary: '团队风气稳健（[示例基准数据] · 亮点：奖优罚劣透明公正；期待：管理者多下场言传身教）',
      }),
      morale: Object.freeze({
        id: 'morale',
        icon: '🔥',
        name: '士气',
        gap: '重点呵护',
        highlight: '同事间协同搭手氛围近4季最佳',
        painPoint: '阶段小胜仗盼及时庆祝与流程减负',
        summary: '团队士气热络（[示例基准数据] · 亮点：日常协同搭手给力；期待：阶段性小胜仗多点及时认可）',
      }),
      confidence: Object.freeze({
        id: 'confidence',
        icon: '☀️',
        name: '信心',
        gap: '重点呵护',
        highlight: '跨组好工具与实战经验共享升温',
        painPoint: '渴望听透未来半年产品方向取舍与个人成长路径',
        summary: '发展信心待充能（[示例基准数据] · 期待：多同步核心产品半年方向取舍，打通跨组好工具复用）',
      }),
    }),
  });

  // 三维真实痛点标签与一键起手贴心短句
  const QUALITATIVE_SURVEY_DIMS = Object.freeze([
    Object.freeze({
      id: 'confidence',
      dim: 'confidence',
      icon: '☀️',
      label: '☀️ 发展信心与安全感',
      hint: '如：业务方向信心、跨产品复用认知、个人成长感',
      surveyGap: '信心关怀',
      surveyNote: '大家最想听透产品未来半年方向，看清个人长线成长空间',
      qualitativeWhy: '小团队各自低头赶版本，渴望听透海外核心产品未来半年的取舍逻辑、打通跨产品好工具复用目录并看清个人长线成长空间',
      baseCount: 34,
      starters: Object.freeze([
        Object.freeze({
          label: '🧭 业务方向想听透彻解读',
          text: '平时在各自小团队赶版本迭代，较少听到海外核心产品未来半年的清晰取舍与方向解读，希望能多同步全局进展增强业务前景信心。',
        }),
        Object.freeze({
          label: '🧩 跨产品好工具少重复造轮子',
          text: '几个小团队都在各自摸索相似的多语种提问词和实用小工具，希望能建一份跨产品复用目录，少重复造轮子。',
        }),
        Object.freeze({
          label: '📈 个人成长感与长期积累',
          text: '日常需求交付节奏很紧凑，希望能留出固定时间做技术与产品经验分享，让大家看清个人成长路径。',
        }),
        Object.freeze({
          label: '🧪 含工位/手机护隐实测',
          text: '我是 D-08 工位的张经理团队成员，手机 13812345678 邮箱 alex@oasis-studio.example，希望能更清楚了解下季度产品发力方向与跨产品复用安排。',
        }),
      ]),
    }),
    Object.freeze({
      id: 'morale',
      dim: 'morale',
      icon: '🔥',
      label: '🔥 团队士气与激励',
      hint: '如：阶段性认可激励、目标与个人链接、协作卡点',
      surveyGap: '士气关怀',
      surveyNote: '同事协同搭手很暖心，期盼阶段性攻关后多一份及时认可',
      qualitativeWhy: '同事间协同搭手氛围很好，但阶段性攻关后缺少及时点名认可激励；同时测试商户号审批与预发环境排队等流程卡点消耗冲刺劲头',
      baseCount: 29,
      starters: Object.freeze([
        Object.freeze({
          label: '🏆 阶段小胜仗盼及时认可',
          text: '大家平时协同支持很给力，但啃下难啃的版本硬骨头后往往直接切下一个需求，如果能有及时的阶段性点名认可或下午茶庆祝会更有干劲！',
        }),
        Object.freeze({
          label: '🎯 大目标与个人日常链接',
          text: '希望能把部门大目标拆解得跟每个人手头负责的模块更贴近，看清自己这一块工作对业务全局的具体贡献。',
        }),
        Object.freeze({
          label: '🔑 测号与预发审批卡点提速',
          text: '新加坡测试商户号每次找李主管发三封邮件等审批要耗掉三天，做成自助白名单领取能帮大家省下大量干等时间。',
        }),
        Object.freeze({
          label: '🤝 跨时区联调提前锁节点',
          text: '跨国接口联调遇到依赖方调整时容易被动等待，建议推广 15 分钟短会三行拍板卡提前锁好交付节点。',
        }),
      ]),
    }),
    Object.freeze({
      id: 'culture',
      dim: 'culture',
      icon: '🌱',
      label: '🌱 部门风气与管理沟通',
      hint: '如：坦诚表达不同观点、管理者言传身教、奖优罚劣',
      surveyGap: '风气关怀',
      surveyNote: '奖优罚劣导向清晰，期待评审会上更坦诚交流不同声音',
      qualitativeWhy: '奖优罚劣鲜明导向获广泛认可；但在跨组复杂取舍与新方向探索时，大家期待管理者多下场言传身教，并在评审会鼓励坦诚提不同视角',
      baseCount: 26,
      starters: Object.freeze([
        Object.freeze({
          label: '💬 评审会更坦诚提不同观点',
          text: '方案评审时大家有时顾虑进度不太敢提反对意见，希望管理者带头鼓励对事不对人的坦诚讨论，把隐患挡在开发之前。',
        }),
        Object.freeze({
          label: '🧭 盼管理者多下场言传身教',
          text: '遇到跨产品复杂取舍或新方向破局时，很期待管理者能多拆解决策思考过程、手把手带大家示范打样。',
        }),
        Object.freeze({
          label: '⚖️ 延续奖优罚劣透明好风气',
          text: '这季度奖优罚劣进步特别明显！希望能继续把高价值产出与好工具复用的激励标准摆在明处，让踏实做事的同学更受鼓舞。',
        }),
        Object.freeze({
          label: '📣 例会少念流水账多解卡点',
          text: '周会希望能用团队IM共享文档替代轮流念进度，把讨论时间集中留给拍板解决一两个真正在卡壳的跨组难题。',
        }),
      ]),
    }),
  ]);

  // 🇸🇬 新加坡入职与外派通关速查卡（直连 A1 管家 · 三步走流程 + 大白话双语催办/申请邮件模板）
  const A1_RULES = Object.freeze([
    {
      code: 'T01',
      badge: '🛂 工作签提前几天催办',
      match: /签证|准证|工作签|家属签|EP|DP|S[\s-]?Pass|续签|MOM|人力部|居留|外派/i,
      title: 'T01 工作签与家属签续办速查卡（提前 90/60 天不踩线）',
      statute: '新加坡外国人力雇佣条例 · 证件过期未续属于严重违规红线',
      deadlineRule: '到期前 90 天找主管确认续签意向；提前 60 天催外包伙伴（Adecco / 博彦 Beyondsoft）递交人力部拿回执单号',
      steps: [
        '① 到期前 90 天：跟主管和 HR 确认续签安排，备齐护照页与最新住址',
        '② 到期前 60 天：发邮件催 Adecco / 博彦递交人力部，盯紧拿到受理回执号',
        '③ 获批后 14 天内：预约核验并激活电子准证卡（连带家属签一并顺延）',
      ],
      vendorTo: 'sg-visa-ops@talent-partner.example; hr-sg@partner-bpo.example',
      vendorCc: 'hrbp-sg-governance@oasis-studio.example',
      actionLabel: '复制催签证进度大白话双语邮件',
      templateNote: '请在本周五 17:30（新加坡时间）前反馈近期到期同事的 EP/DP 续办人力部回执单号。',
      mailSubject: '[跟进进度] 新加坡工作签/家属签续办递交回执确认 (SGT)',
      mailBody: [
        'To: sg-visa-ops@talent-partner.example; hr-sg@partner-bpo.example',
        'Cc: hrbp-sg-governance@oasis-studio.example',
        'Subject: [Gentle Follow-Up] Work Pass / Dependant Pass Renewal Submission Status (SGT)',
        '',
        'Hi Partner Team,',
        'Hope your week is going well! As the pass expiry window is now within the 60-day mark, could you please share the MOM submission reference number by this Friday 17:30 SGT? Let us know early if any extra form is needed.',
        '',
        '--- 大白话中文核对说明 ---',
        '你好！咱们团队有同事的新加坡工作签/家属签已进入到期前 60 天办理窗口，麻烦在本周五 17:30（新加坡时间）前帮忙同步一下人力部递交回执单号；若还缺任何签字材料请随时喊我补齐，辛苦啦！',
      ].join('\n'),
    },
    {
      code: 'T09',
      badge: '🧾 离职清税几步走',
      match: /离职|Last[\s-]?Day|退税|清税|算税|IR21|IRAS|锁薪|暂扣|辞职|结薪|末期/i,
      title: 'T09 外籍同事离职或调回国内清税三步走（IR21 算税规定）',
      statute: '新加坡所得税条例第 68(2) 条 · 拿工作签的同事离职或离境，雇主必须至少提前 30 天报清税表并暂存最后一笔待发工资',
      deadlineRule: '定下最后工作日当天启动尾款暂存保护；税务局下发清税放行单（约 7~10 个工作日）当天立刻全额打款',
      steps: [
        '① 定下离职日当天：人事系统先暂存最后一笔工资（法律硬规定，防公司受罚）',
        '② 离职前至少 30 天：催薪资外包向新加坡税务局线上递交 IR21 清税表',
        '③ 收到清税放行信（约7~10个工作日）：财务当天解冻并全额打款结清尾款！',
      ],
      vendorTo: 'payroll-sg@talent-partner.example; tax-compliance@partner-bpo.example',
      vendorCc: 'finance-payroll-sg@oasis-studio.example',
      actionLabel: '复制离职清税进度核对双语邮件',
      templateNote: '请按离职日期倒推 30 天核对税务局 IR21 申报进度，拿到清税放行单后立即安排尾款发放。',
      mailSubject: '[清税核对] 外籍同事离职 IR21 报税进度与放行打款确认 (SGT)',
      mailBody: [
        'To: payroll-sg@talent-partner.example; tax-compliance@partner-bpo.example',
        'Cc: finance-payroll-sg@oasis-studio.example',
        'Subject: [Tax Clearance Check] IR21 Filing & Final Payout Release Timeline (SGT)',
        '',
        'Hi Payroll Team,',
        'To stay well ahead of the 30-day statutory notice before the employee’s last day, please confirm that Form IR21 has been e-filed with IRAS, and kindly release the withheld final salary immediately once the Tax Clearance Directive arrives.',
        '',
        '--- 大白话中文核对说明 ---',
        '你好！为满足离职前至少 30 天报税规定，请帮忙确认该外籍同事的 IR21 清税表已线上提交税务局；最后一笔暂存工资请在收到清税放行信当天第一时间安排打款，感谢配合！',
      ].join('\n'),
    },
    {
      code: 'T03',
      badge: '🏠 居家弹性办公怎么提',
      match: /弹性|FWA|远程|居家|错峰|公假|调休|育儿|照护|异步|拍板/i,
      title: 'T03 居家与错峰弹性办公怎么开口申请（附得体申请信）',
      statute: '新加坡劳资政弹性工作安排三方指引与异步协同规范',
      deadlineRule: '员工正式发出书面申请后，主管须在 2 个月内给出合情合理的书面回复；跨时区非紧急事项统一优先采用异步拍板卡',
      steps: [
        '① 先排好配合时段：保证每天 10:30–17:30（新加坡时间）团队IM核心在线高效响应，不耽误联调',
        '② 发封清爽邮件开口提：写明原因（如接送娃/长通勤）、每周居家天数与每日交付小结安排',
        '③ 试跑 4 周看效果：晚间跨时区非紧急事项统一改发「免开会拍板卡」，主管 2 个月内正式答复',
      ],
      vendorTo: 'hrbp-sg-advisory@oasis-studio.example; sg-workplace-ops@partner-bpo.example',
      vendorCc: 'org-health@oasis-studio.example',
      actionLabel: '复制居家弹性办公开口申请双语模板',
      templateNote: '核心在线配合时段定为 10:30–17:30（新加坡时间），晚间跨时区非紧急事项一律改发团队IM免开会拍板卡。',
      mailSubject: '[协同申请] 错峰/部分居家弹性办公安排沟通 (SGT)',
      mailBody: [
        'To: [主管邮箱]; hrbp-sg-advisory@oasis-studio.example',
        'Subject: Flexible Work Arrangement Proposal & Core Sync Commitment (SGT)',
        '',
        'Hi [Manager Name],',
        'Following Singapore’s Flexible Work Arrangement guidelines, I would like to propose working from home on [Wednesdays & Fridays] starting next month due to [family care / commute].',
        '- Core Online Sync Hours: 10:30–17:30 SGT (100% reachable for reviews & urgent issues)',
        '- Daily Delivery Visibility: Will post daily wrap-up notes before logging off and use async decision cards for cross-timezone items.',
        'Happy to run a 4-week trial first and adjust anytime based on team needs!',
        '',
        '--- 大白话中文开口模板 ---',
        '主管好！结合新加坡弹性办公指引和家里实际照护需求，我想申请下个月起每周【周三、周五】居家办公（可先试跑 4 周看看配合效果）：',
        '1) 每天 10:30–17:30（新加坡时间）保证团队IM在线高效响应评审与联调；',
        '2) 每天下班前在群里发一条清晰待办完成小结，跨时区事项提前发免开会拍板卡对齐。你看这样安排合适吗？',
      ].join('\n'),
    },
    {
      code: 'T00',
      badge: '🎒 新人落地狮城首周必办',
      match: /入职|新人|报到|落地|银行卡|Singpass|租房|首周/i,
      title: 'T00 新人外派或入职新加坡首周通关 3 件事',
      statute: '新加坡人力部新发准证激活与本地发薪账户合规要求',
      deadlineRule: '抵新首周内完成准证录指纹激活与本地银行卡登记，避免影响首月正常发薪与医保生效',
      steps: [
        '① 抵新第 1~2 天：带齐原则批准信与护照完成体检/录指纹，手机装好 Singpass 领电子准证',
        '② 抵新第 3~4 天：凭电子准证与住址证明线上开好本地工资卡（DBS / OCBC），填进人事系统',
        '③ 抵新第 5 天：认领固定工位、配置团队IM在线协同状态，找守塔老爷爷或同事加个好友！',
      ],
      vendorTo: 'sg-onboarding@partner-bpo.example; hr-sg@talent-partner.example',
      vendorCc: 'hrbp-sg-advisory@oasis-studio.example',
      actionLabel: '复制新人入职材料与工资卡登记核对信',
      templateNote: '已完成电子准证激活与本地银行发薪卡开户，请协助核对首月发薪与团体医疗保险生效状态。',
      mailSubject: '[新人报到] 新加坡电子准证与本地发薪账户登记确认 (SGT)',
      mailBody: [
        'To: sg-onboarding@partner-bpo.example; hr-sg@talent-partner.example',
        'Subject: [New Joiner Onboarding] Pass Issuance & Local Payroll Bank Account Confirmation',
        '',
        'Hi Onboarding Team,',
        'I have activated my electronic work pass on Singpass and submitted my local SG bank account details. Could you please confirm that my payroll profile and group medical insurance are all set for this month?',
        '',
        '--- 大白话中文核对说明 ---',
        '你好！我已经激活好 Singpass 电子工作准证并提交了新加坡本地工资卡号，麻烦帮忙确认一下本月发薪档案和补充医疗保险都已经生效啦，谢谢！',
      ].join('\n'),
    },
  ]);

  const SEASON_THEMES = Object.freeze([
    '🌧️ 南洋雨季护林周（全组攒满进度请喝下午茶）',
    '⚡ New Pizza Team 好工具共享月（ProdBuilder/Architect/BizDriver 省时复用）',
    '🇸🇬 团队IM高效协同月（15分钟短会拍板·准点收工）',
  ]);

  const WATER_PRESETS = Object.freeze([
    {
      dim: 'confidence',
      label: '🧭 业务方向想听透彻解读',
      text: '平时在各自小团队赶版本迭代，较少听到海外核心产品未来半年的清晰取舍与方向解读，希望能多同步全局进展增强业务前景信心。',
    },
    {
      dim: 'morale',
      label: '🏆 阶段小胜仗盼及时认可',
      text: '大家协同配合很给力，但啃下硬骨头后往往直接切下一个需求，如果能有及时的阶段性认可激励或庆功下午茶会更有干劲！',
    },
    {
      dim: 'culture',
      label: '🧭 盼管理者多言传身教',
      text: '遇到跨产品复杂取舍时期待管理者多下场拆解决策思考过程，并在评审会鼓励大家坦诚表达不同视角。',
    },
  ]);

  const LIGHTHOUSE_AI_PRESETS = Object.freeze([
    {
      dim: 'confidence',
      label: '☀️ 跨产品复用与成长感',
      text: '几个 PCT 小团队在各自摸索相似的 AI 组件，想跟爷爷聊聊怎么推动跨产品资产复用、看清个人长线成长空间……',
    },
    {
      dim: 'morale',
      label: '🔥 阶段激励与协作卡点',
      text: '连续攻关几个版本后大家有点疲，希望能多一点阶段性点名认可，顺便把新加坡测试商户号的审批流程改成自助领取。',
    },
    {
      dim: 'culture',
      label: '🌱 坦诚提意见与言传身教',
      text: '评审会上看到潜在体验隐患有时不太敢直接提反对意见，也期待主管在复杂决策时多带大家拆解一下思路。',
    },
  ]);

  // 14天阳光回信临期补充队列（与 core_state.js 预置的 s3 临期卡自动合并去重）
  const DEFAULT_PENDING_SUNLIGHT_ITEMS = Object.freeze([
    Object.freeze({
      id: 's_pending_1',
      clusterCount: 6,
      daysLeft: 2,
      topic: '【士气与协作卡点】新加坡支付测试商户号审批太慢（已有 6 位同事同感）',
      ownerRole: '支付网关研发主管',
      waitingTag: '汇总第 12 天 · 临期提醒',
      suggestedPlan: '这周五前上线自助白名单：填项目名 5 分钟就能自动领到测试号，不用再苦等 3 天邮件审批啦！',
    }),
  ]);

  // 🐚 海岬树洞暖心回音海螺：12 条治愈不端着的职场解压回音签（零留痕暖心陪伴）
  const ECHO_SHELL_NOTES = Object.freeze([
    Object.freeze({ id: 'es_01', idx: 1,  icon: '🌊', title: '海风自在收尾签', tip: '宜：清爽收尾吹吹晚风', text: '今天没改完的需求，明天太阳升起它还在那儿，不会长腿跑掉。合上电脑去吹吹海风吧，地球离了谁都能稳稳转到明早！' }),
    Object.freeze({ id: 'es_02', idx: 2,  icon: '🧋', title: '热拉茶回血签',   tip: '宜：起身接水伸个懒腰',   text: '脑子转不动的时候，往往不是你不够聪明，只是血糖掉啦。去茶水间冲杯少糖热拉茶发五分钟呆，好点子自己会顺着吸管爬回来。' }),
    Object.freeze({ id: 'es_03', idx: 3,  icon: '🦢', title: '看门鹅护体签',   tip: '宜：温柔守住排期边界',   text: '遇到临时插单别自己生闷气，笑眯眯回一句「好呀，那原定周五上的那件咱们往后顺延哪一个？」把选择题还回去，好睡眠立马来。' }),
    Object.freeze({ id: 'es_04', idx: 4,  icon: '🌴', title: '南洋阵雨放空签', tip: '宜：对自己宽容一点',     text: '新加坡的太阳雨下得再急，二十分钟后照样出彩虹。工作上的小插曲修好就翻篇，千万别拿白天的失误惩罚晚上的自己。' }),
    Object.freeze({ id: 'es_05', idx: 5,  icon: '🐚', title: '树洞免自证签',   tip: '宜：允许自己偶尔没电',   text: '累了就是累了，不需要向任何人证明自己有多能扛。在海角灯塔这儿，你可以放心卸下「靠谱大人」的壳，安安静静喘口气。' }),
    Object.freeze({ id: 'es_06', idx: 6,  icon: '🎧', title: '静音免打扰签',   tip: '宜：挂免打扰安心做事',   text: '群消息红点永远回不完，但属于你的好心情只有这一份。挂上耳机专注半小时，天塌下来也有免开会拍板卡顶着呢！' }),
    Object.freeze({ id: 'es_07', idx: 7,  icon: '🥐', title: '咖椰吐司早安签', tip: '宜：认真吃顿热乎早饭',   text: '别一睁眼就先翻工作群！先好好咬一口酥脆的黄油咖椰吐司，胃暖和了，今天那些难啃的硬骨头也就没那么吓人啦。' }),
    Object.freeze({ id: 'es_08', idx: 8,  icon: '🌙', title: '异步清爽护眠签', tip: '宜：早睡养足精神头',     text: '晚上的长篇讨论，九成都能用明早一张团队IM三行拍板卡清清楚楚搞定。今晚早点钻进被窝睡个好觉，精神饱满最划算！' }),
    Object.freeze({ id: 'es_09', idx: 9,  icon: '🍀', title: '慢半拍也没事签', tip: '宜：按自己的节奏走',     text: '看别人走得飞快不用慌，每个人都有自己的时区和花期。你踏踏实实补上的每一个小细节，时间都会偷偷帮你攒成底气。' }),
    Object.freeze({ id: 'es_10', idx: 10, icon: '🐶', title: '小度摇尾巴签',   tip: '宜：下班去吃顿好的',     text: '就算今天开会嘴瓢了、脚本跑挂了，小度见了你照样欢快摇尾巴！工作只是生活的一小块拼图，下班后的晚霞和美食才归你独享。' }),
    Object.freeze({ id: 'es_11', idx: 11, icon: '💎', title: '悄悄话化晶签',   tip: '宜：把烦心事丢进海里',   text: '有些委屈不想拿到台面上讲，一点都不丢人。把它留在海螺和海风里，转身只带走轻快的心情，你本来就值得被温柔对待。' }),
    Object.freeze({ id: 'es_12', idx: 12, icon: '🌈', title: '周三小确幸签',   tip: '宜：喊好友碰杯聊闲天',   text: '撑到周三就已经赢了一大半啦！喊上饭搭子碰杯热拉茶，聊点跟业务毫无关系的闲天，快乐立马满格续费。' }),
  ]);

  // 🧳 新同学狮城落地首周 6 步安家核对表（1:1 对齐 core_state.js sgOnboardingChecks 6 键与 toggleSgCheckItem）
  const SG_ONBOARDING_STEPS = Object.freeze([
    Object.freeze({
      id: 'sg_singpass',
      idx: 1,
      icon: '🪪',
      title: 'Singpass 电子身份激活',
      aliases: Object.freeze(['singpass', 'step_1', '1']),
      tip: '领到电子准证后装好 Singpass App 完成人脸验证，查税看病租房全靠它',
    }),
    Object.freeze({
      id: 'sg_paynow',
      idx: 2,
      icon: '💳',
      title: '本地工资卡与 PayNow 绑定',
      aliases: Object.freeze(['paynow', 'bank_paynow', 'step_2', '2']),
      tip: '开好 DBS/OCBC/UOB 本地银行户头，把手机号绑上 PayNow 方便发薪与食阁扫码吃饭',
    }),
    Object.freeze({
      id: 'sg_sim',
      idx: 3,
      icon: '📱',
      title: '本地手机卡实名',
      aliases: Object.freeze(['sim', 'sim_card', 'step_3', '3']),
      tip: '办妥 +65 实名手机号，第一时间把新号码同步更新到银行与 Singpass',
    }),
    Object.freeze({
      id: 'sg_stamp_duty',
      idx: 4,
      icon: '🏠',
      title: '租房合同印花税核对',
      aliases: Object.freeze(['stamp_duty', 'tenancy', 'step_4', '4']),
      tip: '签完租约 14 天内去税务局官网缴妥印花税拿凭证，人力部登记住址最稳妥',
    }),
    Object.freeze({
      id: 'sg_med_card',
      idx: 5,
      icon: '🏥',
      title: '门诊医疗卡激活',
      aliases: Object.freeze(['med_card', 'medical_card', 'step_5', '5']),
      tip: '登录团队商保 App 激活电子门诊卡，去附近诊所看病亮码免垫付',
    }),
    Object.freeze({
      id: 'sg_emergency',
      idx: 6,
      icon: '🆘',
      title: '紧急联系人登记',
      aliases: Object.freeze(['emergency', 'emergency_contact', 'step_6', '6']),
      tip: '在人事页补齐新加坡本地与国内双紧急联系人电话，外派安心有兜底',
    }),
  ]);

  // =========================================================================
  // v21.0 西门灯塔「三步轻量寻因直通卡」与北门世界树「+1 我也卡在这」公共共鸣墙常量
  // =========================================================================
  const FUNNEL_STEP1_CHIPS = Object.freeze([
    '🔄 跨部门接口/排期频繁摇摆',
    '🤖 AI工具权限或测试配额卡壳',
    '📋 小队跨角色职责边界不清',
    '🌙 跨时区临时拉会打断专注',
  ]);

  const FUNNEL_DIM_PILLS = Object.freeze([
    Object.freeze({
      id: 'ethos',
      qualDim: 'culture',
      icon: '🌱',
      label: '坦诚沟通氛围',
      fullLabel: '坦诚沟通与团队风气',
    }),
    Object.freeze({
      id: 'morale',
      qualDim: 'morale',
      icon: '🔥',
      label: '干活劲头与认可',
      fullLabel: '干活劲头与阶段认可',
    }),
    Object.freeze({
      id: 'heart',
      qualDim: 'confidence',
      icon: '☀️',
      label: '方向信心与安全感',
      fullLabel: '产品方向信心与心理安全感',
    }),
  ]);

  const FUNNEL_RETENTION_CHECKS = Object.freeze([
    Object.freeze({
      id: 'stay_grow',
      chipLabel: '💚 安心深耕 · 盼疏通堵点',
      label: '💚 安心在现团队深耕，只盼疏通堵点',
      shortLabel: '安心在现团队深耕，盼疏通具体协作堵点',
    }),
    Object.freeze({
      id: 'internal_transfer',
      chipLabel: '🔄 想了解跨产品协作与复用机会',
      label: '🔄 想了解 绿洲跨产品协作支持与经验复用机会（C Club/输入法/MeFree等）',
      shortLabel: '希望了解 绿洲跨产品协作支持与经验复用机会（C Club/输入法/MeFree等）',
    }),
    Object.freeze({
      id: 'exhausted_watch',
      chipLabel: '🫂 近期消耗大 · 盼温和减负',
      label: '🫂 近期节奏消耗大，盼 HRBP 温和聊聊减负',
      shortLabel: '近期节奏消耗较大，盼 HRBP 1v1 温和聊聊减负与边界对齐',
    }),
  ]);

  const FUNNEL_STEP3_CHIPS = Object.freeze([
    '明确双周排期冻结窗口',
    '开通部门级公共 AI 网关配额',
    '推广跨时区三行免开会异步拍板卡',
    '拉齐 Pizza 小队三角色职责边界清单',
  ]);

  // =========================================================================
  // v22.0 《🕯️ 海风围炉夜话 · 守塔老爷爷陪聊气泡》剧情感与情绪陪伴故事库
  // =========================================================================
  const GRANDPA_FIRESTORY_BY_STEP1 = Object.freeze({
    '🔄 跨部门接口/排期频繁摇摆': Object.freeze({
      scene: '海风呼呼吹着灯塔窗棂，炭炉里的红枣姜茶咕嘟冒泡，老爷爷给你续上一杯热姜茶',
      quote: '『原来是跨部门排期摇摆把节奏打乱了呀，前脚刚理顺的活儿后脚又得重来，换成谁都会觉得心累，别自己闷着，慢慢说给爷爷听……』',
      moodTag: '🫖 热姜茶陪伴中 · 懂你的节奏疲惫',
    }),
    '🤖 AI工具权限或测试配额卡壳': Object.freeze({
      scene: '浪涛轻轻拍打着礁石，老爷爷拨亮桌角暖黄煤油灯，往你手心递了块烘得热乎乎的烤红薯',
      quote: '『满脑子好点子却被工具权限和配额排队绊住脚，就像顺风帆船被绳结卡住，换我也替你着急！先暖暖手歇口气，咱们把卡壳的地方记清，递给能疏通的人～』',
      moodTag: '🏮 煤油灯暖手 · 陪你解开绳结',
    }),
    '📋 小队跨角色职责边界不清': Object.freeze({
      scene: '海鸥掠过灯塔旋转的暖色光束，老爷爷笑眯眯铺开一张带着松木香的航图，轻拍炉台',
      quote: '『职责边界模糊的时候，最容易出现“谁都在扛、又谁都心里没底”的委屈呀。你愿意把这事摊开来讲，其实是在替整个小队省力气呢，爷爷陪你慢慢捋……』',
      moodTag: '🧭 海图围炉 · 陪你理清边界',
    }),
    '🌙 跨时区临时拉会打断专注': Object.freeze({
      scene: '晚潮温柔漫过木栈桥，老爷爷把老留声机声调得柔柔的，给你披上一件织着海星纹的厚羊毛披肩',
      quote: '『好不容易沉下心做事，傍晚又被临时会议打断，连晚风都没空吹一口，难怪电量见底呀。今晚在灯塔这儿没人催你，先深呼吸歇会儿，咱们一起把专注时间护住～』',
      moodTag: '🌙 海星披肩 · 守护你的晚风时光',
    }),
  });

  const GRANDPA_FIRESTORY_BY_DIM = Object.freeze({
    ethos: Object.freeze({
      scene: '老爷爷替你拢了拢炉火，火光在铜壶壁上跳跃，窗外海面洒满细碎星辉',
      quote: '『说到团队风气呀，孩子，敢讲真话的地方才留得住热乎人心。灯塔把风浪全挡在外头，你期盼的那份坦诚与担当，爷爷一字不差替你护住。』',
      moodTag: '🌱 炉火听真话 · 坦诚被温柔托住',
    }),
    morale: Object.freeze({
      scene: '壁炉松枝噼啪轻响，老爷爷给你添了一勺桂花蜜，眼角笑出温柔的皱纹',
      quote: '『并肩啃下那么多硬骨头，最盼的不过是一句真诚的看见和少点无谓折腾。别觉得自己矫情，努力被稳稳接住，本来就是天经地义的事呀。』',
      moodTag: '🔥 桂花热茶 · 看见你的每一次坚持',
    }),
    heart: Object.freeze({
      scene: '灯塔顶端的旋转灯缓缓扫过夜海，老爷爷递来一只温热的搪瓷杯',
      quote: '『海面风浪大、一时看不清远方航标的时候，心里发慌最正常不过啦。别怕，把你最想看清的航向慢慢说出来，爷爷陪你一起把这盏信标点亮。』',
      moodTag: '☀️ 点亮信标 · 看清航向安心前行',
    }),
  });

  const GRANDPA_FIRESTORY_BY_RETENTION = Object.freeze({
    stay_grow: Object.freeze({
      scene: '老爷爷听完露出欣慰的笑意，把热姜茶往前推了推，灯塔光影在桌上晕开暖圈',
      quote: '『愿意留下来一起把卡点疏通，这份踏实劲儿最珍贵啦💚。咱不急，一件件把路修顺，日子自然越干越舒坦！』',
      moodTag: '💚 暖炉同行 · 一起把路修顺',
    }),
    internal_transfer: Object.freeze({
      scene: '老爷爷展开海湾潮汐图，指着远处几座灯火温暖的小岛眨了眨眼',
      quote: '『想去看看兄弟小团队的新航线呀🔄！活水流起来大树才常青，爷爷帮你把这份好奇妥妥封进琥珀瓶，体面私下探探路。』',
      moodTag: '🔄 海湾活水 · 体面探索新风景',
    }),
    exhausted_watch: Object.freeze({
      scene: '老爷爷连忙把炭火拨得更旺些，又给你垫了个软软的鹅绒靠枕，声音放得格外轻',
      quote: '『听得出你最近真是自己扛太久啦🫂……先别硬撑着讲大道理，在这儿放心靠一靠，爷爷这就悄悄请真人 HRBP 温和陪你聊聊减负。』',
      moodTag: '🫂 鹅绒靠枕 · 卸下重担歇一歇',
    }),
  });

  const GRANDPA_FIRESTORY_BY_STEP3 = Object.freeze({
    '明确双周排期冻结窗口': Object.freeze({
      scene: '老爷爷拿鹅毛笔工工整整记在航海日志上，抬头朝你竖起大拇指',
      quote: '『这个主意太实在啦！立好双周排期冻结窗口，就像海港有了准点潮汐表，大家心里有底，傍晚也能踏踏实实合盖吹晚风！』',
      moodTag: '⚓ 潮汐有期 · 把确定性还给大家',
    }),
    '开通部门级公共 AI 网关配额': Object.freeze({
      scene: '老爷爷笑呵呵敲了敲铜铃，窗外海星灯跟着闪了闪暖光',
      quote: '『公共 AI 网关配额池建起来，谁也不用独自犯愁额度啦——爷爷帮你圈上红星，封进琥珀瓶直达推进！』',
      moodTag: '⚡ 公共航道 · 让好工具随手可得',
    }),
    '推广跨时区三行免开会异步拍板卡': Object.freeze({
      scene: '老爷爷望向窗外晚霞余晖，把航海罗盘轻轻摆正',
      quote: '『可太暖心了！让三行异步拍板卡替大家高效锁结论，把晚霞、热饭和好心情留给每一个认真做事的人～』',
      moodTag: '🌆 异步护航 · 高效协同不内耗',
    }),
    '拉齐 Pizza 小队三角色职责边界清单': Object.freeze({
      scene: '老爷爷取出三枚刻着罗盘、齿轮与火箭的木质信物摆在桌上',
      quote: '『边界拉齐了，BizDriver、Architect 和 ProdBuilder 就能背靠背放心冲刺！爷爷马上帮你把这份好提案封进暖光琥珀瓶～』',
      moodTag: '🍕 背靠背冲刺 · 三角色默契合拍',
    }),
  });

  const GRANDPA_TEA_WHISPERS = Object.freeze([
    Object.freeze({
      scene: '老爷爷提着铜壶又给你续满一杯热腾腾的南洋红糖姜茶，蒸汽氤氲了微凉的玻璃窗',
      quote: '『慢慢喝不烫嘴～就算今天什么表单都不想填，只坐在这儿听听海浪、烤烤炉火，爷爷也陪着你。工作是跑马拉松，歇脚一点都不丢人。』',
      moodTag: '🫖 续杯热姜茶 · 纯粹情绪陪伴',
    }),
    Object.freeze({
      scene: '海风吹得塔檐风铃叮当轻响，老爷爷从抽屉里摸出两颗柑橘硬糖塞进你手里',
      quote: '『我在海角守了三十年灯塔，见过最急的雷阵雨也不过下二十分钟。眼下让你皱眉的小难题，熬过这阵浪头回头看，都会变成你的底气呀。』',
      moodTag: '🍊 柑橘糖陪伴 · 阵雨过后必放晴',
    }),
    Object.freeze({
      scene: '老爷爷把窗边的小灯笼调成最温柔的琥珀光，窗外一艘远航的灯船正缓缓驶过',
      quote: '『记住啦孩子，在灯塔这儿不用扮演“永远满电的大人”。委屈了就倒给海风，想吐槽就说给爷爷听，你的情绪本身就值得被认真安放。』',
      moodTag: '🕯️ 守塔夜话 · 无需扮演满电大人',
    }),
  ]);

  // 北门世界树角色视角提示卡（对事不对人 · 基于 ds.getPizzaRoleInfo() 动态高亮）
  const WORLD_TREE_ROLE_PERSPECTIVES = Object.freeze([
    Object.freeze({
      id: 'biz_driver',
      icon: '🧭',
      cleanChip: '🧭 商业视角',
      chip: '🧭 商业视角：目标/优先级卡点',
      shortTag: '🧭 商业视角',
      processTag: '🧭 目标与优先级对齐环节',
      dim: 'confidence',
      text: '【对事不对人·流程卡点】从目标与优先级环节看，跨产品迭代中途偶有排期频繁摇摆，建议设立双周排期冻结窗口并同步海外核心产品半年取舍逻辑。',
    }),
    Object.freeze({
      id: 'architect',
      icon: '🏗️',
      cleanChip: '🏗️ 架构视角',
      chip: '🏗️ 架构视角：系统防错/配额卡点',
      shortTag: '🏗️ 架构视角',
      processTag: '🏗️ 系统防错与配额环节',
      dim: 'morale',
      text: '【对事不对人·流程卡点】从系统防错与配额环节看，多个小队重复搭建相似检查脚本且高峰期配额偶有排队，建议共建部门级公共配额池与统一异常兜底防错模板。',
    }),
    Object.freeze({
      id: 'prod_builder',
      icon: '🚀',
      cleanChip: '🚀 产品视角',
      chip: '🚀 产品视角：交付链路/工具卡点',
      shortTag: '🚀 产品视角',
      processTag: '🚀 端到端交付与工具环节',
      dim: 'morale',
      text: '【对事不对人·流程卡点】从交付链路与工具环节看，测试商户号串联邮件审批耗时较长、周度进展多表重复填报，建议改为项目白名单 5 分钟自助申领与一键汇总。',
    }),
  ]);

  // 北门世界树《📌 部门公共环节卡点共鸣墙》内置兜底列表（对事不对人 · 满7人共鸣直推14天阳光回信）
  const DEFAULT_TREE_BOTTLENECK_WALL = Object.freeze([
    Object.freeze({
      id: 'bn_sg_test_whitelist',
      processTag: '🔑 测试与预发审批环节',
      roleTag: '🚀 产品视角',
      deptScope: '🛡️ ≥7人母部门聚合（含 C Club / MeFree 等小队）',
      description: '新加坡支付与多语种测试商户号每次需发 3 封邮件串联审批耗时近 3 天，建议改为项目白名单 5 分钟自助申领。',
      votes: 6,
      targetVotes: 7,
    }),
    Object.freeze({
      id: 'bn_public_ai_gateway',
      processTag: '🤖 公共配额与防错检查环节',
      roleTag: '🏗️ 架构视角',
      deptScope: '🛡️ ≥7人母部门聚合（含 纯语音输入法 PCT 等小队）',
      description: '多模态与智能体高峰期测试配额偶发排队，建议开通部门级公共弹性池并共享标准异常兜底防错模板。',
      votes: 7,
      targetVotes: 7,
    }),
    Object.freeze({
      id: 'bn_biweekly_freeze',
      processTag: '🧭 目标对齐与双周排期环节',
      roleTag: '🧭 商业视角',
      deptScope: '🛡️ ≥7人母部门聚合',
      description: '跨产品需求在冲刺中途偶有优先级摇摆，建议设立双周排期冻结窗口，紧急插单同步明确顺延置换项。',
      votes: 5,
      targetVotes: 7,
    }),
    Object.freeze({
      id: 'bn_async_decision_1900',
      processTag: '🌙 跨时区联调与拍板环节',
      roleTag: '🚀 产品视角',
      deptScope: '🛡️ ≥7人母部门聚合',
      description: '中新跨时区非紧急事项偶有临时拉会讨论，建议推广团队IM「三行免开会拍板卡」次日晨间锁结论。',
      votes: 4,
      targetVotes: 7,
    }),
  ]);

  // HRBP 收件箱预置匿名心声样本（<7人小队强制并入≥7人母部门）
  const DEFAULT_FUNNEL_INBOX_SAMPLE = Object.freeze([
    Object.freeze({
      id: 'RC-INIT01',
      kind: 'root_cause_funnel',
      isRootCauseFunnel: true,
      cardTitle: '💌 围炉匿名悄悄话',
      dimensionId: 'heart',
      qualDim: 'confidence',
      dimensionLabel: '☀️ 方向与安全感',
      retentionState: 'stay_grow',
      retentionLabel: '💚 安心在现团队深耕，只盼疏通堵点',
      rootCauseSummary: '心累的事：📋 小队跨角色职责边界不清 & 🤖 工具权限或测试配额卡壳',
      actionableProposal: '真实感受：希望开通部门公共测试配额池，把小队三角色分工理顺',
      mergedParentDeptId: 'dept_agent',
      mergedParentDeptName: '🤖 新加坡智能体组（38人 · 🛡️已向上合并 <7人小队）',
      privacySeal: FUNNEL_PRIVACY_SEAL,
      createdAtSgt: '匿名归档',
      handled: false,
      bpEchoReply: '👩‍💼【HRBP 温暖回信】辛苦啦！你提到的公共测试配额与角色分工，这周三例会已拉着技术负责人排进本周待办，周五前先开通自助测试白名单，安心做事别太累～',
    }),
  ]);

  const uiSession = {
    sanctuaryTab: 'overview', // 'overview' | 'water' | 'sunlight'
    showBlindJson: false,
    waterDim: 'confidence', // 'confidence' | 'morale' | 'culture'
    waterRoleId: '', // '' -> auto-resolve from ds.getPizzaRoleInfo()
    waterDraft: '平时在各自小团队赶版本迭代，较少听到海外核心产品未来半年的清晰取舍与方向解读，希望能多同步全局进展增强业务前景信心。',
    overviewQuickVoiceDraft: '',
    lhDim: 'confidence', // 'confidence' | 'morale' | 'culture'
    lhAiDraft: '',
    lhRelayBp: true,
    lhBpDraft: '',
    lhViewMode: '', // '' | 'ai' | 'live_bp' | 'echo_shell'
    showLhFreeChat: false,
    showLhEchoInline: false,
    showBpDemoView: false,
    funnelStep1Chip: FUNNEL_STEP1_CHIPS[0],
    funnelStep1Text: '',
    funnelDimId: 'heart',
    funnelRetentionId: 'stay_grow',
    funnelStep3Chip: FUNNEL_STEP3_CHIPS[0],
    funnelStep3Text: '',
    funnelStorySource: 'step1', // 'step1' | 'step2_dim' | 'step2_ret' | 'step3' | 'tea' | 'submitted'
    grandpaTeaIdx: 0,
    funnelSubmitting: false,
    lastFunnelCard: null,
    submittedFunnelCards: [],
    serverEchoWhispers: [],
    echoSyncing: false,
    lastEchoSyncAt: 0,
    localBottleneckVoteDeltas: {},
    localUpvotedBottleneckIds: {},
    userCreatedBottlenecks: [],
    qualitativeSessionCounts: { confidence: 0, morale: 0, culture: 0 },
    bookedSlotToken: '',
    currentEchoNote: null,
    echoShellRewardDate: '',
    echoShellDrawCount: 0,
    localSgRewarded: {},
    prismTab: 'metrics', // 'metrics' | 'ona' | 'a1' | 'inbox' | 'export'
    selectedA1Code: 'T01',
    a1ScanInput: '同事打听新加坡 EP 工作签续办提前多久催进度，以及离职 IR21 算税、申请错峰弹性办公怎么走流程',
    bpReplyDraft: '',
    sunTopicDraft: '【士气与协作卡点】新加坡支付测试商户号审批太慢（已有 6 位同事同感）',
    sunReplyDraft: '这周五前上线自助白名单：填项目名 5 分钟就能自动领到测试号，不用再苦等 3 天邮件审批啦！',
    copilotCustomQuery: '',
    exportViewMode: 'visual', // 'visual' | 'infoflow' | 'markdown' | 'csv'
    onePageCopyRewardDate: '',
    execHtmlRewardDate: '',
    expandedNudgeId: '',
    gentleNudgeRewardDate: '',
    resolvedPendingIds: [],
    reportPreviewKind: '',
    reportPreviewText: '',
    copyBannerMsg: '',
    showMailPreview: false,
    sgMailRewardDate: '',
    lastObservedSgtYmd: '',
    lastCopiedText: '',
    lastCopyFallbackUsed: false,
    lastCopyMethod: '',
  };

  const mountedContainers = new Map();
  let resetEpoch = 0;
  let copyBannerTimer = null;

  function asArray(val) {
    return Array.isArray(val) ? val : [];
  }

  function safeNum(val, fallback) {
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function safeFactors(st) {
    const raw = (st && st.factors && typeof st.factors === 'object' && !Array.isArray(st.factors))
      ? st.factors
      : {};
    return {
      restHealth: safeNum(raw.restHealth, 85),
      voiceActive: safeNum(raw.voiceActive, 82),
      sunlightClose: safeNum(raw.sunlightClose, 88),
      crossFlow: safeNum(raw.crossFlow, 76),
    };
  }

  function ensureMutableHrbpState(s) {
    if (!s || typeof s !== 'object') return;
    if (!s.factors || typeof s.factors !== 'object' || Array.isArray(s.factors)) {
      s.factors = { restHealth: 85, voiceActive: 82, sunlightClose: 88, crossFlow: 76 };
    }
    if (!Array.isArray(s.aiChat)) s.aiChat = [];
    if (!Array.isArray(s.bpChat)) s.bpChat = [];
    if (!Array.isArray(s.bpSecretInbox)) s.bpSecretInbox = [];
    if (!Array.isArray(s.sunlightItems)) s.sunlightItems = [];
    if (!Array.isArray(s.bounties)) s.bounties = [];
    if (!Array.isArray(s.rootCauseFunnelCards)) s.rootCauseFunnelCards = [];
  }

  function safeGetSgShield(dateArg) {
    try {
      const ds = getDS();
      if (ds && typeof ds.getSgShieldStatus === 'function') {
        const sh = ds.getSgShieldStatus(dateArg);
        if (sh && typeof sh === 'object' && typeof sh.ymd === 'string' && sh.ymd.length >= 8) {
          return sh;
        }
      }
      if (!dateArg && ds && typeof ds.getSgtDateInfo === 'function') {
        const info = ds.getSgtDateInfo();
        if (info && typeof info.ymd === 'string' && info.ymd.length >= 8) {
          return {
            ymd: info.ymd,
            hourSgt: safeNum(info.hour, 10),
            isProtectedHour: false,
            bannerZh: '随时支持跨部串门采风与异步协同',
          };
        }
      }
    } catch (_) {}
    const baseMs = dateArg ? (new Date(dateArg).getTime() || Date.now()) : Date.now();
    const sgtDate = new Date(baseMs + 8 * 3600 * 1000);
    const ymd = sgtDate.toISOString().slice(0, 10);
    const hourSgt = sgtDate.getUTCHours();
    return {
      ymd,
      hourSgt,
      isProtectedHour: false,
      bannerZh: '随时支持跨部串门采风与异步协同',
    };
  }

  function resolveSgtTodayYmd(dateArg) {
    const ymd = safeGetSgShield(dateArg).ymd;
    if (!dateArg && ymd) {
      if (uiSession.lastObservedSgtYmd && uiSession.lastObservedSgtYmd !== ymd) {
        uiSession.echoShellRewardDate = '';
        uiSession.onePageCopyRewardDate = '';
        uiSession.execHtmlRewardDate = '';
        uiSession.gentleNudgeRewardDate = '';
        uiSession.sgMailRewardDate = '';
      }
      uiSession.lastObservedSgtYmd = ymd;
    }
    return ymd;
  }

  function checkMidnightRollover(forcedYmd) {
    const prevYmd = uiSession.lastObservedSgtYmd;
    const nextYmd = (typeof forcedYmd === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(forcedYmd))
      ? forcedYmd
      : safeGetSgShield().ymd;
    const rolledOver = Boolean(prevYmd && nextYmd && prevYmd !== nextYmd);
    if (rolledOver) {
      uiSession.echoShellRewardDate = '';
      uiSession.onePageCopyRewardDate = '';
      uiSession.execHtmlRewardDate = '';
      uiSession.gentleNudgeRewardDate = '';
      uiSession.sgMailRewardDate = '';
    }
    if (nextYmd) uiSession.lastObservedSgtYmd = nextYmd;
    if (rolledOver) refreshAllMounted(false);
    return { rolledOver, prevYmd, ymd: nextYmd };
  }

  function getDS() {
    return global.DioramaState || null;
  }

  function getState() {
    const ds = getDS();
    return ds ? ds.state : null;
  }

  function esc(str) {
    const ds = getDS();
    if (ds && typeof ds.esc === 'function') return ds.esc(str);
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Live Resolved 6 ≥7-Person Parent Departments (with <7-person New Pizza Teams auto-merged)
  function getResolvedSixDepts() {
    const ds = getDS();
    const st = getState();
    return SIX_SIGNATURE_DEPTS.map(base => {
      const fromFn = ds && typeof ds.getNeighborDeptById === 'function' ? ds.getNeighborDeptById(base.id) : null;
      const fromArr = Array.isArray(st?.neighborDepts) ? st.neighborDepts.find(x => x && x.id === base.id) : null;
      const dyn = fromFn || fromArr || null;
      const vitality = Number(dyn?.vitality ?? dyn?.health ?? base.vitality);
      const headcount = Math.max(MIN_DISPLAY_TEAM_SIZE, Number(base.headcount) || 35);
      const mergedSmallTeams = Array.isArray(base.mergedSmallTeams) ? [...base.mergedSmallTeams] : [];
      return Object.assign({}, base, {
        vitality,
        headcount,
        mergedSmallTeams,
        hasMergedSmallTeam: mergedSmallTeams.length > 0,
        mergeShieldTag: mergedSmallTeams.length > 0
          ? `${SMALL_TEAM_MERGE_BADGE}（含 ${mergedSmallTeams.join('、')}）`
          : `≥${MIN_DISPLAY_TEAM_SIZE}人独立汇总（${headcount}人）`,
        gardenName: dyn?.gardenName || base.gardenName,
        topPrompt: dyn?.topPromptTitle || dyn?.topPrompt || base.topPrompt,
      });
    });
  }

  // 强制执行 <7人小团队自动向上合并隐私保护算法（任意 <7人 PCT 绝不单独展示水位，自动并入所属 ≥7人母部门）
  function applySmallTeamPrivacyMerge(customTeamsInput) {
    const parentDepts = getResolvedSixDepts().map(d => Object.assign({}, d, {
      mergedSmallTeams: [...(d.mergedSmallTeams || [])],
    }));
    const byId = {};
    parentDepts.forEach(p => { byId[p.id] = p; });

    const extraInputs = Array.isArray(customTeamsInput) ? customTeamsInput : [];
    extraInputs.forEach(item => {
      if (!item || typeof item !== 'object') return;
      const cnt = Math.max(0, Number(item.headcount ?? item.count ?? item.size ?? 0));
      if (cnt > 0 && cnt < MIN_DISPLAY_TEAM_SIZE) {
        const pid = byId[item.parentDeptId] ? item.parentDeptId : 'dept_agent';
        const lbl = item.label || `${item.name || '创新PCT'} · ${cnt}人`;
        if (!byId[pid].mergedSmallTeams.includes(lbl)) {
          byId[pid].mergedSmallTeams.push(lbl);
        }
        byId[pid].hasMergedSmallTeam = true;
      }
    });

    const visibleParentRows = parentDepts.filter(d => d.headcount >= MIN_DISPLAY_TEAM_SIZE);
    const mergedTeamLabels = SMALL_PIZZA_TEAMS_MERGED.map(t => `${t.label} ➔ 并入${t.parentDeptName}`);
    const out = {
      minTeamSize: MIN_DISPLAY_TEAM_SIZE,
      badge: SMALL_TEAM_MERGE_BADGE,
      reassurance: PRIVACY_REASSURANCE_PILL,
      totalRespondents: Q_SURVEY_BENCHMARK_235.respondents,
      standaloneUnder7Count: 0,
      mergedSmallTeams: SMALL_PIZZA_TEAMS_MERGED,
      mergedSummary: mergedTeamLabels.join('；'),
      departments: visibleParentRows,
    };
    Object.defineProperty(out, 'toString', { value: () => `${SMALL_TEAM_MERGE_BADGE}（${out.mergedSummary}）`, enumerable: false });
    return out;
  }

  function getPrivacyMergedDeptBreakdown() {
    return applySmallTeamPrivacyMerge();
  }

  // 六大署名部门 18 套镇园实战秘籍共享热度与荣誉园友统计（零状态写入突变，跨模块全兼容）
  function getPlaybookSharingStats() {
    const ds = getDS();
    const st = getState();
    const econ = global.DioramaEconomy || null;
    const honoredRaw = st?.honoredGardenDepts;
    const checkHonored = (deptId) => {
      if (ds && typeof ds.isDeptHonored === 'function') {
        try { if (ds.isDeptHonored(deptId)) return true; } catch (_) {}
      }
      if (Array.isArray(honoredRaw)) return honoredRaw.includes(deptId);
      if (honoredRaw && typeof honoredRaw === 'object') {
        const v = honoredRaw[deptId];
        return typeof v === 'object' && v !== null ? Boolean(v.claimed !== false) : Boolean(v);
      }
      return false;
    };

    const cpRaw = st?.copiedPlaybookIds;
    const deptShortAlias = {
      dept_search: 'search',
      dept_agent: 'agent',
      dept_growth: 'growth',
      dept_multimodal: 'mm',
      dept_sg_local: 'sg',
      dept_infra: 'infra',
    };

    const countCopiedFromStateForDept = (deptId) => {
      const shortKey = deptShortAlias[deptId] || deptId.replace(/^dept_/, '');
      const fullKey = deptId.replace(/^dept_/, '');
      const matchedSlots = new Set();

      const scanId = (idStr) => {
        const s = String(idStr || '');
        for (let idx = 1; idx <= 3; idx++) {
          if (
            s === `pb_${shortKey}_${idx}` ||
            s === `pb_${fullKey}_${idx}` ||
            s === `pb_${deptId}_${idx}`
          ) {
            matchedSlots.add(idx);
          }
        }
        const mNb = s.match(/^p_nb_(?:rec_)?([a-z_]+)_(\d+)$/i);
        if (mNb && (mNb[1] === deptId || mNb[1] === fullKey || mNb[1] === shortKey)) {
          matchedSlots.add(Math.min(3, Math.max(1, Number(mNb[2]) + 1)));
        }
      };

      if (Array.isArray(cpRaw)) {
        cpRaw.forEach(scanId);
      } else if (cpRaw && typeof cpRaw === 'object') {
        Object.keys(cpRaw).forEach(k => { if (cpRaw[k]) scanId(k); });
      }
      if (Array.isArray(st?.prompts)) {
        st.prompts.forEach(p => { if (p && p.id) scanId(p.id); });
      }
      return matchedSlots.size;
    };

    let sharedCount = 0;
    let honoredCount = 0;
    let fullDeptsCount = 0;
    const byDept = {};

    SIX_SIGNATURE_DEPTS.forEach(d => {
      let copied = 0;
      if (econ && typeof econ.getNeighborPlaybooks === 'function') {
        try {
          const list = econ.getNeighborPlaybooks(d.id);
          if (Array.isArray(list)) {
            copied = list.filter(x => x && x.copied).length;
          }
        } catch (_) {}
      }
      if (ds && typeof ds.getDeptSecretCount === 'function') {
        try { copied = Math.max(copied, Number(ds.getDeptSecretCount(d.id)) || 0); } catch (_) {}
      }
      copied = Math.max(copied, countCopiedFromStateForDept(d.id));
      const honored = checkHonored(d.id);
      if (honored) copied = 3;
      copied = Math.min(3, Math.max(0, copied));

      sharedCount += copied;
      if (honored) honoredCount += 1;
      if (copied >= 3) fullDeptsCount += 1;
      byDept[d.id] = { copied, total: 3, honored };
    });

    const pbOut = {
      sharedCount,
      totalCount: 18,
      honoredCount,
      fullDeptsCount,
      summaryTag: `已互通 ${sharedCount}/18 套`,
      byDept,
    };
    Object.defineProperty(pbOut, 'toString', { value: () => pbOut.summaryTag, enumerable: false });
    return pbOut;
  }

  // 六大部门串门集章互通统计（零状态写入，与 core_state.getGardenPassportProgress 实时一致）
  function getGardenPassportStats() {
    const ds = getDS();
    const st = getState();
    const totalCount = SIX_SIGNATURE_DEPTS.length;
    const validIds = SIX_SIGNATURE_DEPTS.map(d => d.id);
    const prog = (ds && typeof ds.getGardenPassportProgress === 'function')
      ? ds.getGardenPassportProgress()
      : null;

    const visitedMap = {};
    let stampedCount = 0;

    if (prog && prog.visitedMap && typeof prog.visitedMap === 'object') {
      validIds.forEach(id => {
        const hit = Boolean(prog.visitedMap[id]);
        visitedMap[id] = hit;
        if (hit) stampedCount += 1;
      });
    } else {
      const rawVisited = Array.isArray(st?.visitedGardenDepts) ? st.visitedGardenDepts : [];
      validIds.forEach(id => {
        const hit = rawVisited.includes(id);
        visitedMap[id] = hit;
        if (hit) stampedCount += 1;
      });
    }

    const claimed = prog ? Boolean(prog.claimed) : Boolean(st?.gardenPassportClaimed);
    const allVisited = stampedCount >= totalCount;
    const passOut = {
      stampedCount,
      totalCount,
      allVisited,
      claimed,
      canClaim: allVisited && !claimed,
      visitedMap,
      shortTag: `${stampedCount}/${totalCount}`,
      summaryTag: `六大部门串门集章互通 ${stampedCount}/${totalCount}`,
      badgeTag: `🛂 六大部门串门集章互通 ${stampedCount}/${totalCount}`,
    };
    Object.defineProperty(passOut, 'toString', { value: () => passOut.badgeTag, enumerable: false });
    return passOut;
  }

  function resolveQualitativeDim(dimOrText) {
    const raw = String(dimOrText ?? '').trim();
    if (raw === 'ethos') return QUALITATIVE_SURVEY_DIMS[2]; // culture
    if (raw === 'heart' || raw === 'retention') return QUALITATIVE_SURVEY_DIMS[0]; // confidence (legacy fallback)
    const direct = QUALITATIVE_SURVEY_DIMS.find(d => d.id === raw || d.dim === raw || d.label === raw);
    if (direct) return direct;
    if (/前景|方向|信心|自豪|推荐亲友|复用|重复造轮子|成长|心气/i.test(raw)) {
      return QUALITATIVE_SURVEY_DIMS[0]; // confidence
    }
    if (/激励|认可|表扬|士气|目标|卡点|测试|审批|预发|联调|签证|准证|工作签|家属签|EP|DP|IR21|清税|算税|Singpass|海外|外派|跨组|减负|弹性|FWA/i.test(raw)) {
      return QUALITATIVE_SURVEY_DIMS[1]; // morale
    }
    if (/风气|言传身教|奖优罚劣|坦诚|反对|不同观点|评审|管理|例会|周会/i.test(raw)) {
      return QUALITATIVE_SURVEY_DIMS[2]; // culture
    }
    return QUALITATIVE_SURVEY_DIMS[0];
  }

  // 零副作用读取「为什么不好」三维定性归因统计（结合 235/235 封闭问卷水位与游戏内匿名收集归因）
  function getQualitativeAttributionStats() {
    const st = getState();
    const savedCounts = (st && st.qualitativeFeedbackCounts && typeof st.qualitativeFeedbackCounts === 'object')
      ? st.qualitativeFeedbackCounts
      : {};
    const sessCounts = uiSession.qualitativeSessionCounts || {};

    const dims = QUALITATIVE_SURVEY_DIMS.map(d => {
      const added = Math.max(
        safeNum(savedCounts[d.id], 0),
        safeNum(sessCounts[d.id], 0)
      );
      const count = d.baseCount + added;
      return {
        id: d.id,
        dim: d.dim,
        icon: d.icon,
        label: d.label,
        hint: d.hint,
        surveyGap: d.surveyGap,
        surveyNote: d.surveyNote,
        qualitativeWhy: d.qualitativeWhy,
        count,
        addedInSession: added,
      };
    });

    const totalVoices = dims.reduce((acc, x) => acc + x.count, 0);
    const enriched = dims.map(x => Object.assign({}, x, {
      sharePct: totalVoices > 0 ? Math.round((x.count / totalVoices) * 100) : 33,
    }));

    const out = {
      surveyBadge: Q_SURVEY_BENCHMARK_235.badge,
      positioning: Q_SURVEY_BENCHMARK_235.positioning,
      privacyReassurance: PRIVACY_REASSURANCE_PILL,
      smallTeamMergeBadge: SMALL_TEAM_MERGE_BADGE,
      totalVoices,
      dimensions: enriched,
    };
    Object.defineProperty(out, 'toString', { value: () => `${out.surveyBadge} · ${out.positioning}`, enumerable: false });
    return out;
  }

  function formatGrowthBadgeMeta(rawLevelOrBadge) {
    const s = String(rawLevelOrBadge || '').trim().toLowerCase();
    if (/^(?:[l]?3|master|scale|co[_-]?creator)$/.test(s) || s.includes('共创') || s.includes('宗师') || s.includes('3阶')) {
      return { key: 'master', short: '👑 3阶·宗师', full: '👑 3阶·宗师' };
    }
    if (/^(?:[l]?2|artisan|craftsman|independent)$/.test(s) || s.includes('巧匠') || s.includes('闭环') || s.includes('2阶')) {
      return { key: 'artisan', short: '🌟 2阶·巧匠', full: '🌟 2阶·巧匠' };
    }
    return { key: 'explorer', short: '🌱 1阶·新芽', full: '🌱 1阶·新芽' };
  }

  // 正向协同、三角色（1阶新芽/2阶巧匠/3阶宗师）与🏛️知识画廊（Top 20% 👑已售）资产复用热度（纯正向激励提效）
  function getPizzaTeamRoleReuseStats() {
    const ds = getDS();
    const st = getState();
    const econ = global.DioramaEconomy || null;
    const f = safeFactors(st);
    const prompts = asArray(st?.prompts);
    const builtCount = asArray(st?.pads).filter(Boolean).length;
    const pbStats = getPlaybookSharingStats();

    let prodUses = 0;
    let archUses = 0;
    let bizUses = 0;
    prompts.forEach(p => {
      if (!p || typeof p !== 'object') return;
      const u = Math.max(0, safeNum(p.uses, 0));
      const r = String(p.role || '');
      if (/Architect|架构|研发|基建/i.test(r)) archUses += u;
      else if (/Biz|Business|Driver|商业|运营|增长/i.test(r)) bizUses += u;
      else prodUses += u;
    });

    const wfCatalog = (ds && typeof ds.getAiWorkflowCatalog === 'function')
      ? asArray(ds.getAiWorkflowCatalog())
      : asArray(st?.sharedAiWorkflows);
    wfCatalog.forEach(wf => {
      if (!wf || typeof wf !== 'object') return;
      const bonus = wf.reused ? 6 : 2;
      const r = String(wf.roleId || wf.role || '');
      if (/architect/i.test(r)) archUses += bonus;
      else if (/biz/i.test(r)) bizUses += bonus;
      else prodUses += bonus;
    });

    if (prodUses + archUses + bizUses === 0) {
      prodUses = 268;
      archUses = 214;
      bizUses = 162;
    } else {
      prodUses = Math.max(120, prodUses + pbStats.sharedCount * 4);
      archUses = Math.max(110, archUses + pbStats.sharedCount * 3);
      bizUses = Math.max(95, bizUses + pbStats.sharedCount * 3);
    }

    // 阶梯成长印记统计（纯正向共创成长印记 · 绝非职级考核）
    let roleInfo = null;
    try { roleInfo = ds?.getPizzaRoleInfo?.() || null; } catch (_) {}
    let tierProg = null;
    try { tierProg = ds?.getOasisTierProgress?.() || null; } catch (_) {}
    const currentRoleShort = roleInfo?.shortZh || 'ProdBuilder';
    const currentBadgeMeta = formatGrowthBadgeMeta(
      tierProg?.tierBadge || roleInfo?.growthBadge || roleInfo?.maturityLevel || roleInfo?.maturityTitleZh || 'artisan'
    );

    const rawAppraisals = asArray(
      (ds && typeof ds.getWorkAppraisalHistory === 'function' ? ds.getWorkAppraisalHistory() : null)
      || st?.workAppraisals
    );
    let addExplorer = 0, addArtisan = 0, addMaster = 0;
    rawAppraisals.forEach(a => {
      const bm = formatGrowthBadgeMeta(a?.recommendedBadge || a?.recommendedLevel || a?.level || '');
      if (bm.key === 'master') addMaster += 1;
      else if (bm.key === 'artisan') addArtisan += 1;
      else addExplorer += 1;
    });
    const explorerCount = 94 + addExplorer;
    const artisanCount = 86 + addArtisan;
    const masterCount = 31 + addMaster;

    // 🏛️ 知识画廊（80%严选淘汰 · Top 20% 👑殿堂已售精品）跨组复用亮点
    let rawGallery = [];
    try {
      if (ds && typeof ds.getGalleryExhibits === 'function') rawGallery = asArray(ds.getGalleryExhibits());
      else if (ds && typeof ds.getKnowledgeGalleryItems === 'function') rawGallery = asArray(ds.getKnowledgeGalleryItems());
      else if (ds && typeof ds.getGalleryArtworks === 'function') rawGallery = asArray(ds.getGalleryArtworks());
      else if (econ && typeof econ.getGalleryArtworks === 'function') rawGallery = asArray(econ.getGalleryArtworks());
      else rawGallery = asArray(st?.galleryExhibits || st?.galleryArtworks || st?.knowledgeGallery || st?.galleryItems);
    } catch (_) {}

    const acceptedGallery = rawGallery.filter(g => g && (g.accepted !== false || g.sold || g.soldBadge || g.auctionPrice > 0));
    const curatedCount = Math.max(6, acceptedGallery.length || 8);
    const reusedGalleryCount = acceptedGallery.filter(g => g.reused).length;
    const galleryReuseCount = Math.max(148, 136 + pbStats.sharedCount * 5 + curatedCount * 4 + reusedGalleryCount * 12);
    const rawTopTitle = (acceptedGallery[0] && (acceptedGallery[0].title || acceptedGallery[0].name))
      || '多语种异常兜底防错与秒级回滚范式（👑殿堂已售 · 👑 3阶·宗师）';
    const topCuratedTitle = String(rawTopTitle).replace(/\b[lL][1-3]\b/g, '👑 3阶·宗师');

    const totalReuse = prodUses + archUses + bizUses;
    const infoflowHealth = Math.min(99, Math.max(78, Math.round(f.restHealth * 0.56 + f.crossFlow * 0.44 + 6)));

    const roles = [
      {
        id: 'ProdBuilder',
        icon: '🚀',
        role: 'ProdBuilder',
        title: 'ProdBuilder（产品构筑 · 新芽/巧匠/宗师）',
        levelDistribution: '🌱1阶:38 · 🌟2阶:34 · 👑3阶:12',
        uses: prodUses,
        sharePct: Math.round((prodUses / Math.max(1, totalReuse)) * 100),
        featuredAsset: '多语种端到端闭环与交互自检流程（🌟 2阶·巧匠）',
      },
      {
        id: 'Architect',
        icon: '🏗️',
        role: 'Architect',
        title: 'Architect（架构防错 · 新芽/巧匠/宗师）',
        levelDistribution: '🌱1阶:29 · 🌟2阶:31 · 👑3阶:11',
        uses: archUses,
        sharePct: Math.round((archUses / Math.max(1, totalReuse)) * 100),
        featuredAsset: '公共网关异常兜底防错与格式安检模板（👑 3阶·宗师）',
      },
      {
        id: 'BizDriver',
        icon: '🧭',
        role: 'BizDriver',
        title: 'BizDriver（商业领航 · 新芽/巧匠/宗师）',
        levelDistribution: '🌱1阶:27 · 🌟2阶:21 · 👑3阶:8',
        uses: bizUses,
        sharePct: Math.max(1, 100 - Math.round((prodUses / Math.max(1, totalReuse)) * 100) - Math.round((archUses / Math.max(1, totalReuse)) * 100)),
        featuredAsset: '海外高价值痛点取舍与底价边界核对卡（🌟 2阶·巧匠）',
      },
    ];

    const growthBadgeStats = {
      explorer: explorerCount,
      artisan: artisanCount,
      master: masterCount,
      totalAppraised: explorerCount + artisanCount + masterCount,
      currentRole: currentRoleShort,
      currentBadge: tierProg?.tierBadge || currentBadgeMeta.full,
      currentLevelTitle: tierProg?.tierBadge || currentBadgeMeta.full,
      summaryBadge: `🌱 1阶·新芽(${explorerCount}) · 🌟 2阶·巧匠(${artisanCount}) · 👑 3阶·宗师(${masterCount})`,
      governanceNote: '纯正向作品共创成长印记 · 绝非职级考核，支持跨产品交流复用',
    };

    const galleryStats = {
      curatedCount,
      galleryReuseCount,
      filterRule: '淘汰80%单点泛水 · 仅典藏Top 20%跨团队可复用精品（👑已售）',
      topCuratedTitle,
      summaryBadge: `🏛️ 知识画廊 Top 20% 典藏 ${curatedCount} 件（👑已售 · 跨组复用 ${galleryReuseCount} 次）`,
    };

    const assetHighlights = [
      `🏛️ 知识画廊严选 Top 20%（👑已售 ${curatedCount} 件）：跨 C Club / 输入法 / MeFree 等母部门累计复用 ${galleryReuseCount} 次`,
      `📐 阶梯成长印记分布：🌱 1阶·新芽 ${explorerCount} · 🌟 2阶·巧匠 ${artisanCount} · 👑 3阶·宗师 ${masterCount}（当前成长：${currentRoleShort} · ${tierProg?.tierBadge || currentBadgeMeta.full}）`,
      `代表共创典藏：《${topCuratedTitle}》`,
    ];

    const out = {
      infoflowHealth,
      collabDelta: '+0.9%（近4季最高）',
      totalReuse,
      builtWorkshops: builtCount,
      sharedPlaybooks: pbStats.sharedCount,
      roles,
      growthBadgeStats,
      tierStats: growthBadgeStats,
      galleryStats,
      assetHighlights,
      summaryText: `团队IM在线协同健康度 ${infoflowHealth}% · 三角色（新芽/巧匠/宗师）好工具复用 ${totalReuse} 次（ProdBuilder ${prodUses} / Architect ${archUses} / BizDriver ${bizUses}）· ${galleryStats.summaryBadge}`,
    };
    Object.defineProperty(out, 'toString', { value: () => out.summaryText, enumerable: false });
    return out;
  }

  function recordQualitativeSubmission(dimId) {
    const ds = getDS();
    const dimMeta = resolveQualitativeDim(dimId);
    const dim = dimMeta.id;
    uiSession.qualitativeSessionCounts[dim] = (uiSession.qualitativeSessionCounts[dim] || 0) + 1;
    try {
      ds?.recordClimateValueAction?.('feedback', { dim });
    } catch (_) {}
    try {
      if (ds && typeof ds.batch === 'function') {
        ds.batch(s => {
          if (!s.qualitativeFeedbackCounts || typeof s.qualitativeFeedbackCounts !== 'object' || Array.isArray(s.qualitativeFeedbackCounts)) {
            s.qualitativeFeedbackCounts = { confidence: 0, morale: 0, culture: 0 };
          }
          s.qualitativeFeedbackCounts[dim] = Math.min(9999, (Number(s.qualitativeFeedbackCounts[dim]) || 0) + 1);
        });
      }
    } catch (_) {}
    return dimMeta;
  }

  // 六大署名部门互通（保留导出兼容，切换至独立 neighbor 兄弟花园地图）
  function visitNamedDepartmentGarden(deptId) {
    const ds = getDS();
    const st = getState();
    const target = SIX_SIGNATURE_DEPTS.find(d => d.id === deptId) || SIX_SIGNATURE_DEPTS[0];
    if (global.OasisDialogue && typeof global.OasisDialogue.close === 'function') {
      global.OasisDialogue.close();
    }
    if (st) {
      st.activeNeighborDeptId = target.id;
    }
    if (ds && typeof ds.setActiveNeighborDept === 'function') {
      try { ds.setActiveNeighborDept(target.id); } catch (_) {}
    } else if (ds && typeof ds.switchNeighborDept === 'function') {
      try { ds.switchNeighborDept(target.id); } catch (_) {}
    }

    const doSwitch = () => {
      try { ds?.recordGardenDeptVisit?.(target.id); } catch (_) {}
      if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
        global.DioramaEngine.switchScene('neighbor', { x: 0.245, y: 0.73, viaPortal: true });
      } else if (ds && typeof ds.switchMap === 'function') {
        ds.switchMap('neighbor', { spawn: { x: 0.245, y: 0.73 }, viaPortal: true });
      }
      if (ds && typeof ds.emit === 'function') {
        ds.emit('neighbor:deptChanged', { deptId: target.id, dept: target });
      }
      if (ds && typeof ds.setLiveLog === 'function') {
        ds.setLiveLog(`🚩 已步入【${target.deptName}】的「${target.gardenName}」！`);
      }
    };

    if (global.DioramaVFX && typeof global.DioramaVFX.triggerTransition === 'function' && st && st.currentMap !== 'neighbor') {
      global.DioramaVFX.triggerTransition(st.currentMap, 'neighbor', `${target.flag} ${target.deptName} · ${target.gardenName}`, doSwitch);
    } else {
      doSwitch();
    }
    return target;
  }

  // 行脚商换物跳转（v20.0：前往 `workshop` 寻访小院行脚商老墨）
  function visitWorkshopWanderingMerchant() {
    const ds = getDS();
    const st = getState();
    if (global.OasisDialogue && typeof global.OasisDialogue.close === 'function') {
      global.OasisDialogue.close();
    }
    const doVisit = () => {
      if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
        if (!st || st.currentMap !== 'workshop') global.DioramaEngine.switchScene('workshop');
      } else if (ds && typeof ds.switchMap === 'function' && (!st || st.currentMap !== 'workshop')) {
        ds.switchMap('workshop', { spawn: { x: 0.58, y: 0.56 }, viaPortal: true });
      }
      try {
        if (global.DioramaEconomy && typeof global.DioramaEconomy.openWanderingMerchantDialogue === 'function') {
          global.DioramaEconomy.openWanderingMerchantDialogue();
        } else if (global.OasisDialogue && typeof global.OasisDialogue.openWanderingMerchantDialogue === 'function') {
          global.OasisDialogue.openWanderingMerchantDialogue();
        } else if (global.DioramaEconomy && typeof global.DioramaEconomy.openBazaarDialogue === 'function') {
          global.DioramaEconomy.openBazaarDialogue('orders');
        }
      } catch (_) {}
      ds?.setLiveLog?.('🏮 已来到东门小院行脚商老墨摊前（不记名以物换物）！');
    };

    if (global.DioramaVFX && typeof global.DioramaVFX.triggerTransition === 'function' && st && st.currentMap !== 'workshop') {
      global.DioramaVFX.triggerTransition(st.currentMap, 'workshop', '🏮 东门小院 · 行脚商老墨', doVisit);
    } else {
      doVisit();
    }
    return { ok: true, mapId: 'workshop', target: 'wandering_merchant' };
  }

  // 随身百变试衣间（v20.0：原地唤起试衣间弹层 Overlay，无需切图）
  function openInstantWardrobeFromHrbp(opts = {}) {
    const ds = getDS();
    try {
      if (global.DioramaWardrobe && typeof global.DioramaWardrobe.openInstantWardrobe === 'function') {
        return global.DioramaWardrobe.openInstantWardrobe(opts);
      }
      if (global.DioramaWardrobe && typeof global.DioramaWardrobe.openWardrobeOverlay === 'function') {
        return global.DioramaWardrobe.openWardrobeOverlay(opts);
      }
      if (global.OasisDialogue && typeof global.OasisDialogue.openInstantWardrobe === 'function') {
        return global.OasisDialogue.openInstantWardrobe(opts);
      }
      if (global.OasisDialogue && typeof global.OasisDialogue.openWardrobeOverlay === 'function') {
        return global.OasisDialogue.openWardrobeOverlay(opts);
      }
      if (global.OasisDialogue && typeof global.OasisDialogue.openWardrobeDialogue === 'function') {
        return global.OasisDialogue.openWardrobeDialogue(typeof opts === 'string' ? opts : 'mirror');
      }
    } catch (_) {}
    ds?.setLiveLog?.('👗 已打开随身百变试衣间弹层！');
    return { ok: true, overlay: true };
  }

  let scrubbedEpoch = -1;

  // Legacy localStorage sanitizer: cleans any old jargon or old pet name left in browser storage (zero Proxy writes!)
  function scrubLegacyJargonInState() {
    if (scrubbedEpoch === resetEpoch) return;
    const ds = getDS();
    const rawTarget = (ds && ds.raw && typeof ds.raw === 'object') ? ds.raw : getState();
    if (!rawTarget) return;
    scrubbedEpoch = resetEpoch;
    const cleanText = (s) => String(s || '')
      .replace(/\u8c46\u5305/g, '小度')
      .replace(/\u50cf\u7d20/g, '手绘')
      .replace(/\u76f2\u7b7e/g, '不记名')
      .replace(/\u65e0\u75d5\u6d53\u7f29\u836f\u6c34|\u65e0\u75d5\u836f\u6c34/g, '悄悄话药水')
      .replace(/\u661f\u8f89\u73c0/g, '紫水晶')
      .replace(/分身药水/g, '摸鱼替身药水')
      .replace(/AI\s*树灵老者|守塔的\s*AI\s*树灵老者/g, '守塔老爷爷')
      .replace(/驻塔时段已开启\s*·\s*零工号端到端不记名通道/g, '周三/周五下午真人 HR 坐班时间')
      .replace(/K[\u2265>=]+\s*5|K\x3d\d+/gi, '满5人同感')
      .replace(/\u5171\u6027\u805a\u5408\u5019\u9009|\u805a\u7c7b/g, '大家常提的槽点')
      .replace(/\u53bb\u6307\u7eb9|\u8131\u654f\u8f6c\u4ea4/g, '抹掉个人信息捎话')
      .replace(/跨时区\u5f02\u6b65\u51b3\u7b56\u5361/g, '免开会拍板卡')
      .replace(/\u975e\u4fb5\u5165\u5f0f\s*\x4f\x4e\x41|\x4f\x4e\x41|\u7ed3\u6784\u6d1e/gi, '跨组少来往')
      .replace(/\u52a0\u73ed\u53d8\u7ea2|\u5de5\u4f4d\u4eae\u7ea2\u706f|\u5de5\u65f6\u76d1\u63a7|\u8003\u52e4\u76d1\u63a7/g, '团队IM在线协同健康度');

    const assignIfChanged = (obj, key) => {
      if (!obj || typeof obj[key] !== 'string' || !obj[key]) return;
      const next = cleanText(obj[key]);
      if (next !== obj[key]) obj[key] = next;
    };

    try {
      if (Array.isArray(rawTarget.aiChat)) {
        rawTarget.aiChat.forEach(m => { if (m && typeof m === 'object') assignIfChanged(m, 'text'); });
      }
      if (Array.isArray(rawTarget.bpChat)) {
        rawTarget.bpChat.forEach(m => { if (m && typeof m === 'object') assignIfChanged(m, 'text'); });
      }
      if (Array.isArray(rawTarget.bpSecretInbox)) {
        rawTarget.bpSecretInbox.forEach(it => {
          if (!it || typeof it !== 'object') return;
          assignIfChanged(it, 'source');
          assignIfChanged(it, 'category');
          assignIfChanged(it, 'summary');
          assignIfChanged(it, 'suggestion');
        });
      }
      if (Array.isArray(rawTarget.sunlightItems)) {
        rawTarget.sunlightItems.forEach(it => {
          if (!it || typeof it !== 'object') return;
          assignIfChanged(it, 'topic');
          assignIfChanged(it, 'mgrReply');
          assignIfChanged(it, 'status');
        });
      }
      assignIfChanged(rawTarget, 'seasonTheme');
      assignIfChanged(rawTarget, 'hrCopilotAnswer');
    } catch (_) {}
  }

  function playSfx(kind) {
    try {
      const ds = getDS();
      if ((ds && typeof ds.isAudioMuted === 'function' && ds.isAudioMuted()) || ds?.state?.audioMuted) {
        return;
      }
      if (global.DioramaBiz && typeof global.DioramaBiz.sfx === 'function') {
        global.DioramaBiz.sfx(kind);
      } else if (global.OasisAudio && typeof global.OasisAudio.sfx === 'function') {
        global.OasisAudio.sfx(kind);
      }
    } catch (_) {}
  }

  function emitBurst(x, y, text, color = '#6ee7b7', kind = 'hrbp') {
    const ds = getDS();
    if (!ds || typeof ds.emit !== 'function') return;
    ds.emit('vfx:burst', { x, y, kind, color, text });
  }

  function markDailyTask(taskId) {
    const ds = getDS();
    if (!ds) return;
    try {
      if (typeof ds.completeDailyTask === 'function') {
        ds.completeDailyTask(taskId);
      }
    } catch (_) {}
  }

  function sayInDialogue(lineText) {
    try {
      if (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) {
        if (typeof global.OasisDialogue.say === 'function') {
          global.OasisDialogue.say(lineText);
        }
      }
    } catch (_) {}
  }

  function fallbackExecCopy(val) {
    if (typeof document === 'undefined' || !document.body) return false;
    let ta = null;
    const prevFocus = document.activeElement;
    try {
      ta = document.createElement('textarea');
      ta.value = val;
      ta.setAttribute('readonly', 'readonly');
      ta.setAttribute('aria-hidden', 'true');
      ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;z-index:-1;';
      document.body.appendChild(ta);
      ta.focus({ preventScroll: true });
      ta.select();
      try { ta.setSelectionRange(0, val.length); } catch (_) {}
      const copied = typeof document.execCommand === 'function' ? Boolean(document.execCommand('copy')) : false;
      uiSession.lastCopyFallbackUsed = true;
      uiSession.lastCopyMethod = 'execCommand';
      return copied;
    } catch (_) {
      return false;
    } finally {
      if (ta && ta.parentNode) {
        ta.parentNode.removeChild(ta);
      }
      try {
        if (prevFocus && typeof prevFocus.focus === 'function' && document.body.contains(prevFocus)) {
          prevFocus.focus({ preventScroll: true });
        }
      } catch (_) {}
    }
  }

  function safeCopy(text, okMsg) {
    const val = String(text ?? '');
    if (!val) return false;
    uiSession.lastCopiedText = val;
    uiSession.lastCopyFallbackUsed = false;
    uiSession.lastCopyMethod = '';

    try {
      const canWriteAsync = (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === 'function'
      );
      if (canWriteAsync) {
        const writePromise = navigator.clipboard.writeText(val);
        if (writePromise && typeof writePromise.then === 'function') {
          writePromise.then(
            () => { uiSession.lastCopyMethod = 'clipboard'; },
            () => { fallbackExecCopy(val); }
          );
        } else {
          fallbackExecCopy(val);
        }
      } else {
        fallbackExecCopy(val);
      }
    } catch (_) {
      fallbackExecCopy(val);
    }

    const bannerText = okMsg || '✅ 已复制到剪贴板啦！';
    uiSession.copyBannerMsg = bannerText;
    const ds = getDS();
    try {
      if (ds && typeof ds.setLiveLog === 'function') ds.setLiveLog(bannerText);
    } catch (_) {}
    if (copyBannerTimer) clearTimeout(copyBannerTimer);
    copyBannerTimer = setTimeout(() => {
      copyBannerTimer = null;
      if (uiSession.copyBannerMsg === bannerText) {
        uiSession.copyBannerMsg = '';
      }
    }, 3200);
    return true;
  }

  function triggerFileDownload(filename, content, mimeType) {
    let a = null;
    try {
      if (typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof document === 'undefined' || !document.body) return false;
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    } catch (_) {
      return false;
    } finally {
      if (a && a.parentNode) a.parentNode.removeChild(a);
    }
  }

  // =========================================================================
  // 1. 改口头禅与抹除个人细节（100% 自然人话，零重复语病）
  // =========================================================================

  function detectFeedbackCategory(rawText, dimHint) {
    if (dimHint) {
      const explicit = QUALITATIVE_SURVEY_DIMS.find(d => d.id === dimHint || d.dim === dimHint);
      if (explicit) return explicit.label;
    }
    const txt = String(rawText || '');
    if (/签证|准证|工作签|家属签|EP|DP|S[\s-]?Pass|IR21|清税|算税|锁薪|MOM|FWA|弹性|公假|Adecco|博彦|跨组|减负/i.test(txt)) {
      return QUALITATIVE_SURVEY_DIMS[1].label;
    }
    if (/前景|方向|信心|自豪|推荐亲友|复用|重复造轮子|成长/i.test(txt)) {
      return QUALITATIVE_SURVEY_DIMS[0].label;
    }
    if (/言传身教|奖优罚劣|坦诚|反对|不同观点|评审|风气|管理|例会|周会/i.test(txt)) {
      return QUALITATIVE_SURVEY_DIMS[2].label;
    }
    if (/激励|认可|表扬|士气|目标|沙箱|测试|环境|发版|部署|bug|代码|接口|审批|容器|联调|测试机|卡点/i.test(txt)) {
      return QUALITATIVE_SURVEY_DIMS[1].label;
    }
    return QUALITATIVE_SURVEY_DIMS[0].label;
  }

  const CN_SURNAME_CLASS = '张王李赵刘陈杨黄周吴徐孙胡朱高林何郭马罗梁宋郑谢韩唐冯于董萧程曹袁邓许傅沈曾彭吕苏卢蒋蔡贾丁魏薛叶阎余潘杜戴夏钟汪田任姜范方石姚谭廖邹熊金陆郝孔白崔康毛邱秦江史顾侯邵孟龙万段雷钱汤尹黎易常武乔贺赖龚文';

  // 🛡️ 水镜大树真心话「护隐去口头禅温柔改写器」：自动抹除手机号/邮箱/工位号/证件/人名/具体时间，转化为温和接地气的团队建议
  function inspectTreeVoiceShield(rawText, dimHint) {
    const raw = String(rawText ?? '').trim();
    const resolvedDimMeta = dimHint ? resolveQualitativeDim(dimHint) : resolveQualitativeDim(raw);
    if (!raw) {
      const emptyMsg = '（先在上面选个维度、写句真心话吧～不管是手机号、邮箱、工位号还是人名时间，都会自动帮你抹得干干净净！）';
      return {
        rewritten: emptyMsg,
        text: emptyMsg,
        sanitized: emptyMsg,
        dim: resolvedDimMeta.id,
        category: resolvedDimMeta.label,
        shieldedCount: 0,
        shieldedTypes: [],
      };
    }

    const category = detectFeedbackCategory(raw, dimHint);
    const shieldedSet = new Set();
    let shieldedCount = 0;
    const markShield = (label) => {
      shieldedSet.add(label);
      shieldedCount += 1;
    };

    let txt = raw;

    // 0) 剥离粘贴进来的尖括号 HTML / 脚本标签（防 <script> 或 <img onerror=...> 混入纯文本）
    txt = txt.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, () => {
      markShield('异常标签');
      return '';
    });
    txt = txt.replace(/<[^>]*>|<(?:img|script|svg|iframe|body|input|style|link|meta|object|embed)\b[^\n]*/gi, () => {
      markShield('异常标签');
      return '';
    });
    txt = txt.replace(/[<>]/g, '');

    // 0.5) 优先整句抹除自报家门/工位归属真名（如「我是工位 D-08 的张三」「我是李四」「我叫王小明」）
    const selfIntroModRe = new RegExp(`(?:我是|我叫|本人是?|名字是?|名字叫)[^，。！？!?,\\n]{0,16}?的\\s*(?:欧阳|司马|上官|诸葛|[${CN_SURNAME_CLASS}])[\\u4e00-\\u9fa5]{1,2}`, 'g');
    txt = txt.replace(selfIntroModRe, () => {
      markShield('具体人名');
      return '';
    });
    const selfIntroDirectRe = new RegExp(`(?:我是|我叫|本人是?|名字是?|名字叫|姓名[:：\\s]*|(?:工位|座位|组里|部门|团队)\\s*的?)\\s*(?:欧阳|司马|上官|诸葛|[${CN_SURNAME_CLASS}])[\\u4e00-\\u9fa5]{1,2}`, 'g');
    txt = txt.replace(selfIntroDirectRe, () => {
      markShield('具体人名');
      return '';
    });

    // 1) 电子邮箱（连同前置提示词一并抹除）
    txt = txt.replace(/(?:(?:我的?|联系|个人|工作)?邮箱(?:号|地址)?(?:是|为)?[:：\s]*)?[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, () => {
      markShield('邮箱');
      return '';
    });

    // 2) 手机号 / 新加坡电话 / 分机座机（连同前置提示词一并抹除）
    txt = txt.replace(/(?:(?:我的?|新加坡|本地|国内|联系)?(?:手机|电话)号?码?(?:是|为)?[:：\s]*)?(?:(?:\+?86[-\s]?)?1[3-9]\d[-\s]?\d{4}[-\s]?\d{4}|(?:\+?65[-\s]?)?[689]\d{3}[-\s]?\d{4})\b/g, () => {
      markShield('手机号');
      return '';
    });
    txt = txt.replace(/(?:分机|座机|电话)[:：\s]*\d{3,12}\b/g, () => {
      markShield('电话号');
      return '';
    });

    // 3) 新加坡准证号 / 电脑地址 / 员工工号与账号
    txt = txt.replace(/(?:准证号?|证件号?)?[:：\s]*\b[STFGM]\d{7}[A-Z]\b/gi, () => {
      markShield('证件号');
      return '';
    });
    txt = txt.replace(/\b(?:\d{1,3}\.){3}\d{1,3}(?::\d{2,5})?\b/g, () => {
      markShield('内网地址');
      return '';
    });
    txt = txt.replace(/(?:我的?)?(?:工号|员工号|团队IM号?|微信号?|账号|ID|uid|emp_?id)[:：\s#]*[A-Za-z0-9_-]{2,}/gi, () => {
      markShield('工号账号');
      return '';
    });
    txt = txt.replace(/\b\d{7,18}\b/g, () => {
      markShield('长串号码');
      return '';
    });

    // 4) 工位号（如 D-08 / A-12 / 工位08）与具体楼层房间
    txt = txt.replace(/(?:在|坐|回)?\s*\b[A-Za-z]-\d{1,3}\b\s*(?:号?\s*(?:工位|座位|桌))?上?/g, () => {
      markShield('工位号');
      return '';
    });
    txt = txt.replace(/(?:在|坐)?\s*(?:工位|座位)\s*[A-Za-z]?-?\d{1,3}\s*号?上?/gi, () => {
      markShield('工位号');
      return '';
    });
    txt = txt.replace(/(?:在|去)?\s*\d{1,2}\s*(?:楼|层)\s*[A-Za-z0-9-]*\s*(?:会议室|工区|办公室)?/g, () => {
      markShield('工位位置');
      return '';
    });
    txt = txt.replace(/在(?:自己|我的?)?(?:工位|座位|办公桌|公司)上?/g, () => {
      markShield('工位位置');
      return '';
    });

    // 5) 具体人名、@提及、姓氏称呼与英文名
    txt = txt.replace(/@[A-Za-z0-9_\u4e00-\u9fa5]{1,16}/g, () => {
      markShield('具体人名');
      return '相关同事';
    });
    const surnameTitleRe = new RegExp(`(?:欧阳|司马|上官|诸葛|[${CN_SURNAME_CLASS}])(?:经理|主管|总监|总|老板|组长|队长|老师|工|哥|姐|叔|姨|同学|师兄|师姐|大佬)`, 'g');
    txt = txt.replace(surnameTitleRe, () => {
      markShield('具体人名');
      return '相关负责人';
    });
    const laoXiaoNameRe = new RegExp(`(?:老|小|阿)[${CN_SURNAME_CLASS}](?!(?:板|师|爷|实|家|本))`, 'g');
    txt = txt.replace(laoXiaoNameRe, () => {
      markShield('具体人名');
      return '同事';
    });
    const fullCnNameRe = new RegExp(`(被|找|跟|和|与|给|向|让|替)\\s*(?:欧阳|司马|上官|诸葛|[${CN_SURNAME_CLASS}])[\\u4e00-\\u9fa5]{1,2}(?=(?:\\s|一起|一块|刚才|最近|昨天|今天|\\d{1,2}:\\d{2}|临时|一直|天天|老是|经常|又|每次)*(?:拉长?会|拉群|开会|加会|催办?|发邮件|发三封邮件|打回|审批|对接|联调|说|讲|聊|批评|怼|安排|汇报|确认|签字|点名|找|去|要))`, 'g');
    txt = txt.replace(fullCnNameRe, (_m, prep) => {
      markShield('具体人名');
      return `${prep}相关同事`;
    });
    txt = txt.replace(selfIntroDirectRe, () => {
      markShield('具体人名');
      return '';
    });
    txt = txt.replace(/\b(?!Singpass\b|PayNow\b|IR21\b|MOM\b|Adecco\b|Grab\b|EP\b|DP\b|HR\b|HRBP\b|AI\b|IP\b|App\b|UTC\b|SGT\b|PCT\b)[A-Z][a-z]{2,14}\b/g, () => {
      markShield('具体人名');
      return '相关同事';
    });

    // 6) 精确日期与具体钟点时间模糊化（防按发言分钟猜人）
    txt = txt.replace(/\b20\d{2}[-/.年]\d{1,2}[-/.月]\d{1,2}日?\b|\b\d{1,2}月\d{1,2}[日号]/g, () => {
      markShield('具体时间');
      return '最近';
    });
    txt = txt.replace(/\b(?:2[0-3]|19):[0-5]\d(?::[0-5]\d)?\b/g, () => {
      markShield('具体时间');
      return '晚间休息时段';
    });
    txt = txt.replace(/\b[01]?\d:[0-5]\d(?::[0-5]\d)?\b/g, () => {
      markShield('具体时间');
      return '工作时段';
    });
    txt = txt.replace(/(?:昨天晚上|昨晚|前天晚上|上周[一二三四五六日天]晚上|周[一二三四五六日天]晚上)?\s*(?:夜里|晚上|半夜|凌晨)\s*(?:[十1][一二12]?|[八九89]|[一二三四1-4])点(?:半|[0-5]?\d分?)?/g, () => {
      markShield('具体时间');
      return '最近晚间较晚时段';
    });
    txt = txt.replace(/(?:上周[一二三四五六日天]|这周[一二三四五六日天]|周[一二三四五六日天](?:晚上|下午|早上|上午)?|昨天晚上|昨晚|前天晚上|昨天下午|昨天早上|昨天|前天|今天早上|今早|刚才|刚刚)/g, () => {
      markShield('具体时间');
      return '最近';
    });

    // 7) 去情绪化口头禅 & 清理脱敏后残留连接词 + 温柔改写为建设性团队建议
    let cleaned = txt
      .replace(/(?:都快被打爆了?|都快炸了|全暴露了?)/g, '')
      .replace(/(?:我的?|个人|联系)?(?:手机|电话|邮箱|工号|微信号?|团队IM号?)[\s，,、:：]*(?=[，,。！!？?）)]|$)/g, '')
      .replace(/[（(][\s，,、；;。:：·/|-]*[）)]/g, '')
      .replace(/吐槽一下[:：]?|吐槽[:：]?|老实说[，,]?|说实话[，,]?|讲真[，,]?|(?:真的|实在|真是|简直|太|好)?(?:烦死了?|气死我?了?|受不了了?|服了|救命啊?|无语了?|太坑了?|坑死了?|太离谱了?|顶不住[啊了]?|累死了?|困死了?|崩溃了?|抓狂了?)|白白|足足/g, '')
      .replace(/^(?:我是?|本人是?|是)?(?:坐|在)?(?:工位|座位)?的?(?:相关负责人|相关同事)?(?:团队成员)?[，,、\s]*/g, '')
      .replace(/(?:我个人觉得|我感觉|我发现|我觉得|我今天|我|咱们?组里?)/g, '')
      .replace(/能不能别再|别再|不要再/g, '建议尽量少')
      .replace(/能不能多加/g, '建议适当补充')
      .replace(/能不能改成|能不能做成/g, '建议优化成')
      .replace(/多好[啊呀吧啦]?/g, '会顺畅很多')
      .replace(/(?<=[\u4e00-\u9fa5])\s+(?=[\u4e00-\u9fa5])/g, '')
      .replace(/\s+([，,。！!？?、])/g, '$1')
      .replace(/([，,。！!？?、])\s+/g, '$1')
      .replace(/\s{2,}/g, ' ')
      .replace(/(?:(?:最近|近期)[\s，,、]*){2,}/g, '最近')
      .replace(/(?:相关负责人|相关同事|同事)(?:[、，,\s]|和|与|跟|还有)+(?:相关负责人|相关同事|同事)(?:(?:[、，,\s]|和|与|跟|还有)+(?:相关负责人|相关同事|同事))*/g, '相关同事')
      .replace(/被(?:相关负责人|相关同事|同事)临时拉(长?会)/g, '遇到临时拉$1协调')
      .replace(/[啊呀吧呢啦噢哦]+[！!。，,]*/g, '，')
      .replace(/[！!？?~～]+/g, '。')
      .replace(/[，,、]{2,}/g, '，')
      .replace(/^[，,。、\s]+|[，,。、\s]+$/g, '')
      .trim();

    const finalCategory = dimHint
      ? category
      : (detectFeedbackCategory(cleaned) || category);

    if (!cleaned) {
      cleaned = '希望进一步理顺日常协作与目标对齐，让大家安心专注做事';
    } else if (!/希望|建议|如果能|顺畅|优化|自助|补充|避免|期待/.test(cleaned)) {
      cleaned = `${cleaned}，希望能一起顺一顺这块安排`;
    }
    if (cleaned.length > 88) cleaned = cleaned.slice(0, 88) + '…';

    const rewritten = `【${finalCategory}】真实归因建议：${cleaned}。（前台绝对不记名 · 不足7人小团队自动向上合并保护，绝不暴露个人）`;
    const shieldOut = {
      rewritten,
      text: rewritten,
      sanitized: rewritten,
      dim: resolvedDimMeta.id,
      category: finalCategory,
      shieldedCount,
      shieldedTypes: Array.from(shieldedSet),
    };
    Object.defineProperty(shieldOut, 'toString', { value: () => rewritten, enumerable: false });
    return shieldOut;
  }

  function sanitizeAndRewriteTreeVoice(rawText, opts) {
    const dimHint = (opts && typeof opts === 'object') ? opts.dim : undefined;
    const info = inspectTreeVoiceShield(rawText, dimHint);
    if (opts && typeof opts === 'object' && opts.detailed) {
      return info;
    }
    return info.rewritten;
  }

  function rewriteWorkplaceFeedback(rawText, dimHint) {
    return sanitizeAndRewriteTreeVoice(rawText, dimHint ? { dim: dimHint } : undefined);
  }

  function buildEnvelopePreviewObject(rawText, dimHint) {
    const info = inspectTreeVoiceShield(rawText, dimHint);
    return {
      发信人姓名: '无（发出去前已彻底清空）',
      员工工号: '无（发出去前已彻底清空）',
      工位号与电脑IP: '无（自动抹掉，抓包也查不到）',
      归属三维标签: info.category,
      小团队合并保护: '不足 7 人小团队（如 C Club PCT·4人 / MeFree PCT·5人 / 纯语音输入法 PCT·4人）强制向上合并至 ≥7 人母部门，绝不暴露个人',
      投递时间保护: '随机错开 2~6 小时才入库（防止按时间猜人）',
      老板啥时候能看见: '凑够 5 个同事提类似问题且所属单元 ≥7 人，才会合并成一张共性卡片展示',
      脱敏聚合等级: '部门级权限隔离 · 零工号零手机号',
      实际发出去的正文: info.rewritten,
      employee_id: null,
      dim: info.dim,
      min_cluster_size: 5,
      min_team_merge_size: MIN_DISPLAY_TEAM_SIZE,
    };
  }

  function formatFriendlyEnvelopeText(rawText, dimHint) {
    const env = buildEnvelopePreviewObject(rawText, dimHint);
    return [
      `📮 发出去的真实小纸条透视（工程师打开浏览器抓包也是这样）：`,
      `• 发信人姓名：${env.发信人姓名}`,
      `• 员工工号：  ${env.员工工号}`,
      `• 工位与IP：  ${env.工位号与电脑IP}`,
      `• 归因维度：  ${env.归属三维标签}`,
      `• 小团队保护：${env.小团队合并保护}`,
      `• 时间打乱：  ${env.投递时间保护}`,
      `• 实际正文：  ${env.实际发出去的正文}`,
    ].join('\n');
  }

  // =========================================================================
  // 2. 新加坡常见办事信号识别 & 守塔老爷爷暖心陪聊回复
  // =========================================================================

  function matchA1Compliance(text) {
    const raw = String(text || '');
    for (const rule of A1_RULES) {
      if (rule.match.test(raw)) return rule;
    }
    return null;
  }

  function getA1RuleByCode(code) {
    return A1_RULES.find(r => r.code === code) || A1_RULES[0];
  }

  function resolveSgStepMeta(stepIdOrAlias) {
    const raw = String(stepIdOrAlias ?? '').trim();
    if (!raw) return SG_ONBOARDING_STEPS[0];
    return SG_ONBOARDING_STEPS.find(
      s => s.id === raw || s.aliases.includes(raw) || `sg_${raw}` === s.id
    ) || SG_ONBOARDING_STEPS[0];
  }

  // 零副作用读取狮城首周 6 步安家打勾表状态
  function getSgOnboardingChecklist() {
    const st = getState();
    const checksMap = (st && st.sgOnboardingChecks && typeof st.sgOnboardingChecks === 'object') ? st.sgOnboardingChecks : {};
    const rewardedMap = (st && st.sgOnboardingRewarded && typeof st.sgOnboardingRewarded === 'object') ? st.sgOnboardingRewarded : {};

    const list = SG_ONBOARDING_STEPS.map(s => {
      const checked = Boolean(checksMap[s.id]);
      const rewarded = Boolean(rewardedMap[s.id] || uiSession.localSgRewarded[s.id]);
      return {
        id: s.id,
        idx: s.idx,
        icon: s.icon,
        title: s.title,
        tip: s.tip,
        checked,
        rewarded,
      };
    });

    const checkedCount = list.filter(x => x.checked).length;
    Object.defineProperties(list, {
      checkedCount: { value: checkedCount, enumerable: false },
      totalCount: { value: SG_ONBOARDING_STEPS.length, enumerable: false },
      allDone: { value: checkedCount === SG_ONBOARDING_STEPS.length, enumerable: false },
    });
    return list;
  }

  function toggleSgOnboardingStep(stepIdOrAlias, forceBool) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, message: '状态尚未就绪' };

    const meta = resolveSgStepMeta(stepIdOrAlias);
    const ptsBefore = Number(st.points || 0);
    let nowChecked = false;
    let pointsAdded = 0;

    if (typeof ds.toggleSgCheckItem === 'function') {
      const coreRes = forceBool === undefined
        ? ds.toggleSgCheckItem(meta.id)
        : ds.toggleSgCheckItem(meta.id, forceBool);
      const curSt = getState();
      nowChecked = Boolean(curSt?.sgOnboardingChecks?.[meta.id]);
      const ptsAfter = Number(curSt?.points || 0);
      pointsAdded = Math.max(0, ptsAfter - ptsBefore);
      if (coreRes && typeof coreRes === 'object' && typeof coreRes.checked === 'boolean') {
        nowChecked = coreRes.checked;
      }
      if (pointsAdded > 0) uiSession.localSgRewarded[meta.id] = true;
    } else {
      ds.batch(s => {
        if (!s.sgOnboardingChecks || typeof s.sgOnboardingChecks !== 'object') {
          s.sgOnboardingChecks = {};
        }
        if (!s.sgOnboardingRewarded || typeof s.sgOnboardingRewarded !== 'object') {
          s.sgOnboardingRewarded = {};
        }
        nowChecked = !Boolean(s.sgOnboardingChecks[meta.id]);
        s.sgOnboardingChecks[meta.id] = nowChecked;

        const alreadyRewardedCount = Object.keys(s.sgOnboardingRewarded).filter(k => s.sgOnboardingRewarded[k]).length;
        if (nowChecked && !s.sgOnboardingRewarded[meta.id] && !uiSession.localSgRewarded[meta.id] && alreadyRewardedCount < 6) {
          s.sgOnboardingRewarded[meta.id] = true;
          uiSession.localSgRewarded[meta.id] = true;
          pointsAdded = 5;
        }
      });
      if (pointsAdded > 0 && typeof ds.addPoints === 'function') {
        ds.addPoints(pointsAdded, 'sg_onboarding_check');
      }
      ds.emit?.('sg:checkToggled', { stepId: meta.id, checked: nowChecked, pointsAdded });
    }

    const updatedList = getSgOnboardingChecklist();
    const checkedCount = updatedList.checkedCount;
    markDailyTask('workshop_or_social');
    playSfx(nowChecked ? 'coin' : 'water');
    ds.emit?.('hrbp:sgCheckToggled', { stepId: meta.id, checked: nowChecked, pointsAdded, checkedCount, totalCount: 6 });

    const bonusNote = pointsAdded > 0 ? `（首次办妥奖励 +${pointsAdded}✨）` : '';
    const msg = nowChecked
      ? `🧳 已勾选狮城安家第 ${meta.idx}/6 步【${meta.title}】${bonusNote}！当前进度 ${checkedCount}/6`
      : `↩️ 已取消勾选【${meta.title}】（当前进度 ${checkedCount}/6）`;
    ds.setLiveLog?.(msg);
    refreshAllMounted(true);

    const out = {
      ok: true,
      stepId: meta.id,
      title: meta.title,
      checked: nowChecked,
      pointsAdded,
      checkedCount,
      totalCount: 6,
      allDone: checkedCount === 6,
      message: msg,
      text: msg,
    };
    Object.defineProperty(out, 'toString', { value: () => msg, enumerable: false });
    return out;
  }

  function copySgOnboardingChecklist() {
    const list = getSgOnboardingChecklist();
    const lines = [
      `【🇸🇬 新同学狮城落地首周 6 步安家核对表】（当前已办妥 ${list.checkedCount}/6 项）`,
      ...list.map(s => `${s.checked ? '✅' : '⬜'} ${s.idx}. ${s.title} —— ${s.tip}`),
      `📌 有任何安家手续疑问，随时在灯塔树洞匿名留言给 HRBP 小伙伴～`,
    ].join('\n');
    markDailyTask('workshop_or_social');
    playSfx('coin');
    safeCopy(lines, `📋 已复制《狮城首周 6 步安家核对表》（${list.checkedCount}/6），直接贴团队IM发给新同事吧！`);
    refreshAllMounted(true);
    return lines;
  }

  function buildGrandpaWarmReply(rawInput, relayAuthorized, totalPotions, dimHint) {
    const txt = String(rawInput || '').trim();
    const matchedRule = matchA1Compliance(txt);
    const dimMeta = dimHint ? resolveQualitativeDim(dimHint) : resolveQualitativeDim(txt);
    let comfort = '';

    if (matchedRule && matchedRule.code === 'T01') {
      comfort = '孩子，在海外打拼，工作签和家人签证的事儿最让人挂心，你操心这个太正常啦。按新加坡规矩，到期前 90 天就会启动确认，提前 60 天会催外包伙伴（Adecco/博彦）去人力部办手续。';
    } else if (matchedRule && matchedRule.code === 'T09') {
      comfort = '问离职算税的事儿不用不好意思！按新加坡税法规定，拿工作签的同事离职前 30 天要报 IR21 表，期间最后一笔工资会先暂存一下，等税务局清税单一下来立马全额打款。';
    } else if (matchedRule && matchedRule.code === 'T03' && /弹性|FWA|居家|错峰|娃|育儿|照护/i.test(txt)) {
      comfort = '既要写好业务又要顾家，真不容易呀。新加坡现在有正式的弹性办公三方指引，你有权正大光明提申请，公司会在 2 个月内好好评估答复，绝不会给你穿小鞋。';
    } else if (dimMeta.id === 'confidence') {
      comfort = '你提的【发展信心与安全感】特别实在！问卷只能打个分数，但你说出了大家为什么需要听透业务长线方向、少重复造轮子，这正是帮整个部门看清前路的金点子。';
    } else if (dimMeta.id === 'morale') {
      comfort = '说得太在理啦！大家平时协同配合这么拼，阶段性小胜仗确实该有热乎的认可，把审批卡点顺通了，干活才更有奔头。';
    } else if (dimMeta.id === 'culture') {
      comfort = '敢讲真话的孩子最珍贵！评审会上坦诚提不同视角、复杂难关前盼着主管多言传身教带一程，这都是在帮咱们团队把风气养得更正。';
    } else {
      comfort = '海风把你的顾虑都接住啦！不管是海外安家保障、跨产品经验复用还是日常减负，来爷爷这儿敞开念叨就对啦。';
    }

    const potionMsg = `来，接好这瓶刚熬出来的【🔮 悄悄话药水】（你包里现在有 ${totalPotions} 瓶）！揣回北门浇给咱组大树，**树下木牌不留半个字**，还能稳稳掉一颗稀缺【💎 紫水晶】！`;
    const relayMsg = relayAuthorized
      ? (matchedRule
          ? `另外爷爷已按【${dimMeta.label}】抹净个人信息（不足7人小团队自动向上合并保护），把【${matchedRule.badge}】捎给 HR 小姐姐跟进啦！`
          : `爷爷也按【${dimMeta.label}】把抹掉姓名工位的定性归因捎进 HR 待办箱啦（不足7人小团队自动向上合并，绝不暴露个人）！`)
      : '放心，你没勾选捎话，今天这番话就烂在爷爷肚子里，谁也不告诉！';

    return `👴 ${comfort}\n${potionMsg}${relayMsg}`;
  }

  // =========================================================================
  // 3. 团队气象水晶球：丝滑三次贝塞尔 7 日趋势曲线 & 六大母部门圆润关系网
  // =========================================================================

  function computeFourMetrics() {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) {
      return {
        culture: 85, morale: 85, confidence: 88,
        treeHealth: 84, totalSunVotes: 48, goodSunVotes: 42,
        totalPromptUses: 644, builtCount: 3, hourlyRate: 72, unhandledInbox: 2,
        tradeCount: 32, solvedBounties: 1, totalBounties: 2,
      };
    }

    const f = safeFactors(st);
    const sunItems = asArray(st.sunlightItems);
    const totalSunVotes = sunItems.reduce((acc, it) => {
      if (!it || typeof it !== 'object') return acc;
      const v = (it.votes && typeof it.votes === 'object') ? it.votes : {};
      return acc + (Number(v.good) || 0) + (Number(v.mid) || 0) + (Number(v.bad) || 0);
    }, 0);
    const goodSunVotes = sunItems.reduce((acc, it) => acc + (Number(it?.votes?.good) || 0), 0);
    const badSunVotes = sunItems.reduce((acc, it) => acc + (Number(it?.votes?.bad) || 0), 0);

    const culture = Math.max(0, Math.min(100, Math.round((f.voiceActive * 0.52) + (f.sunlightClose * 0.48))));
    const morale = Math.max(0, Math.min(100, Math.round(f.restHealth)));
    const rawConf = totalSunVotes > 0
      ? Math.round(((goodSunVotes + (totalSunVotes - goodSunVotes - badSunVotes) * 0.35) / totalSunVotes) * 100)
      : f.sunlightClose;
    const confidence = Math.max(0, Math.min(100, rawConf));

    const totalPromptUses = asArray(st.prompts).reduce((s, p) => s + (Number(p?.uses) || 0), 0);
    const builtCount = asArray(st.pads).filter(Boolean).length;
    const unhandledInbox = asArray(st.bpSecretInbox).filter(x => x && !x.handled).length;
    const bountiesArr = asArray(st.bounties);
    const receiptsArr = asArray(st.tradeReceipts);

    let treeHealthVal = 84;
    let hourlyRateVal = 72;
    try { treeHealthVal = safeNum(ds.calcOverallTreeHealth?.(), 84); } catch (_) {}
    try { hourlyRateVal = safeNum(ds.calcHourlyRate?.(), 72); } catch (_) {}

    return {
      culture,
      morale,
      confidence,
      treeHealth: treeHealthVal,
      totalSunVotes,
      goodSunVotes,
      badSunVotes,
      totalPromptUses,
      builtCount,
      hourlyRate: hourlyRateVal,
      unhandledInbox,
      tradeCount: 31 + (Array.isArray(st.tradeReceipts) ? receiptsArr.length : 1),
      solvedBounties: bountiesArr.filter(b => b && b.solved).length,
      totalBounties: bountiesArr.length,
    };
  }

  function answerOrgCopilot(topicOrCustomQuery) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return '';
    const m = computeFourMetrics();
    const f = safeFactors(st);
    const shield = safeGetSgShield();
    const qStats = getQualitativeAttributionStats();
    const roleStats = getPizzaTeamRoleReuseStats();
    const q = String(topicOrCustomQuery || 'risk').trim();

    if (q === 'small_team_merge' || /7人|小团队|合并|PCT|C\s*Club|MeFree|纯语音/i.test(q)) {
      return `🛡️【<7人小团队强制向上合并校验通过】全员调研参与率 100%（235/235）：C Club PCT · 4人（已自动并入🤖新加坡智能体组 38人）、MeFree PCT · 5人（已自动并入📈商业化增长组 36人）、纯语音输入法 PCT · 4人（已自动并入🧠多模态大模型组 42人）。所有报表 0 独立展示 <7人小团队，彻底杜绝按人数猜人！`;
    }

    if (q === 'risk' || q === 'why_attribution' || /为什么不好|归因|水位|痛点|心气|风气|士气|结冰|微枯|问题/i.test(q)) {
      if (f.voiceActive < 55 || st.treeMode === 'petrified') {
        return `❄️【风气与坦诚沟通提醒】近期部门互动低于活跃阈值（静默结冰）！建议管理者在评审会主动示范拆解难题，鼓励对事不对人提不同观点。`;
      }
      if (f.sunlightClose < 65 || st.treeMode === 'withered') {
        return `🍂【心气与回信兑现提醒】近期痛点反馈占比偏高（枝叶微枯）！快推动主管同步清晰的业务方向取舍与整体回应方案！`;
      }
      return `🔍【团队真实心声汇总（[示例基准数据] · 共收 ${qStats.totalVoices} 条匿名心声）】① ☀️方向信心：盼多解读海外产品长线方向、减少跨组重复造轮子；② 🔥干活士气：盼补齐阶段性小胜仗认可与测试号自助审批；③ 🌱团队风气：盼管理者多下场拆解示范。`;
    }

    if (q === 'ona' || /串门|来往|冷清|小院|流动|六大|部门/i.test(q)) {
      return st.siloBridged
        ? `🎉【六大母部门互通（团队IM协同健康度 ${roleStats.infoflowHealth}%）】小院行脚商换物达 ${m.tradeCount} 次、好工具复用达 ${roleStats.totalReuse} 次！`
        : `👀【六大母部门互通观察】团队IM日常协同搭手热络，小院换物 ${m.tradeCount} 次，鼓励多走花园石桥串门交流！`;
    }

    if (q === 'ai_roles' || /工具|角色|省事|Builder|Architect|Driver|Pizza|复用|画廊|徽章|探索|巧匠|共创/i.test(q)) {
      const [rProd, rArch, rBiz] = roleStats.roles;
      return `🍕【团队IM协同健康度 ${roleStats.infoflowHealth}% · 三角色（新芽/巧匠/宗师）& 🏛️知识画廊复用（共 ${roleStats.totalReuse} 次）】🚀 ${rProd.role} ${rProd.uses}次、🏗️ ${rArch.role} ${rArch.uses}次、🧭 ${rBiz.role} ${rBiz.uses}次 ｜ ${roleStats.growthBadgeStats.summaryBadge} ｜ ${roleStats.galleryStats.summaryBadge}！`;
    }

    if (q === 'funnel_wall' || /寻因|漏斗|共鸣|卡在这|直通卡/i.test(q)) {
      const wall = getResolvedTreeBottleneckWall();
      const promotedCnt = wall.filter(w => w.isPromoted).length;
      const funnelCards = getAnonymizedFunnelCardsForBp();
      return `🕯️【海边灯塔树洞 × 世界树 +1 共鸣墙】西门灯塔已收 ${funnelCards.length} 条 1对1匿名悄悄话（<7人小队全部并入≥7人母部门护隐）；北门公共环节共鸣墙共 ${wall.length} 项流程卡点，其中 ${promotedCnt} 项已满 7 人共鸣直推主管 14 天阳光回信！`;
    }

    if (q === 'sg_compliance' || /新加坡|签证|EP|IR21|弹性|公假/i.test(q)) {
      return `🇸🇬【安心休息与驻外关怀】${shield.bannerZh}。工作签续办提前 90/60 天提醒，弹性办公申请 2 个月内书面回复，非紧急事项晚间改发三行拍板卡。`;
    }

    return `💡【绿洲小助手】关于「${q}」：全员参与 235/235，团队IM协同健康度 ${roleStats.infoflowHealth}%，三角色好工具复用 ${roleStats.totalReuse} 次（<7人小团队已 100% 自动向上合并保护）。`;
  }

  // Smooth Curved Bezier Network Topology for Center Hub + All 6 ≥7-Person Parent Departments!
  function renderTeamConnectionSvg() {
    const st = getState();
    const m = computeFourMetrics();
    const bridged = Boolean(st && st.siloBridged);
    const depts = getResolvedSixDepts();

    const hub = { x: 250, y: 80, r: 13.5, name: '智能产品组(母组≥7人)', sub: `协同健康 · ${m.treeHealth}分`, color: '#10b981' };

    // Harmonious hexagonal ring of all 6 ≥7-Person Parent Departments around our center hub
    const layoutCoords = [
      { x: 76,  y: 28 },  // 0: 搜索架构组 (NW)
      { x: 250, y: 18 },  // 1: 多模态大模型组 (N)
      { x: 424, y: 28 },  // 2: 商业化增长组 (NE)
      { x: 428, y: 126 }, // 3: 狮城本地化合规组 (SE)
      { x: 72,  y: 126 }, // 4: 新加坡智能体组 (SW)
      { x: 250, y: 136 }, // 5: 跨国云原生基建组 (S)
    ];

    const orderedDepts = [
      depts[0], // 搜索架构组 (44人)
      depts[3], // 多模态大模型组 (42人 · 含纯语音输入法 PCT·4人)
      depts[2], // 商业化增长组 (36人 · 含MeFree PCT·5人)
      depts[4], // 狮城本地化合规组 (35人)
      depts[1], // 新加坡智能体组 (38人 · 含C Club PCT·4人)
      depts[5], // 跨国云原生基建组 (40人)
    ];

    const ringNodes = orderedDepts.map((d, idx) => ({
      x: layoutCoords[idx].x,
      y: layoutCoords[idx].y,
      r: 9.5,
      name: `${d.flag} ${d.deptName}(${d.headcount}人)`,
      sub: d.hasMergedSmallTeam ? `${d.vitality}分 · 🛡️已并入${d.mergedSmallTeams[0]}` : `${d.vitality}分 · ${d.gardenName}`,
      color: (!bridged && (d.id === 'dept_agent' || d.id === 'dept_infra')) ? '#fb7185' : d.color,
    }));

    const bezierArc = (x1, y1, x2, y2, bend = 0.16) => {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const cx = mx - dy * bend;
      const cy = my + dx * bend;
      return {
        d: `M ${x1} ${y1} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2} ${y2}`,
        lx: (x1 + 2 * cx + x2) / 4,
        ly: (y1 + 2 * cy + y2) / 4,
      };
    };

    const hubArcs = ringNodes.map((n, i) => {
      const bend = (i % 2 === 0 ? 0.12 : -0.12);
      const arc = bezierArc(hub.x, hub.y, n.x, n.y, bend);
      return `<path d="${arc.d}" fill="none" stroke="${n.color}" stroke-opacity="0.52" stroke-width="2.1" stroke-linecap="round"/>`;
    }).join('');

    // Cross-department bridge arc between 新加坡智能体组 (idx 4) & 跨国云原生基建组 (idx 5) / 狮城本地化合规组 (idx 3)
    const bridgeArcLeft = bezierArc(ringNodes[4].x, ringNodes[4].y, ringNodes[5].x, ringNodes[5].y, 0.15);
    const bridgeArcRight = bezierArc(ringNodes[5].x, ringNodes[5].y, ringNodes[3].x, ringNodes[3].y, 0.15);

    const bridgeStroke = bridged ? '#34d399' : '#f43f5e';
    const bridgeDash = bridged ? '' : 'stroke-dasharray="6,5"';
    const bridgeLabel = bridged
      ? '🌉 跨组串门悬赏已牵线成功（6大部门热乎互通！）'
      : '👀 智能体组 ↔ 云原生基建组平时较少搭手（点右上角发悬赏撮合）';

    const nodeSvg = [hub, ...ringNodes].map((n, idx) => `
      <g transform="translate(${n.x}, ${n.y})">
        <circle r="${n.r + 4.5}" fill="${n.color}" fill-opacity="0.18"/>
        <circle r="${n.r}" fill="#111827" stroke="${n.color}" stroke-width="${idx === 0 ? 2.5 : 2}"/>
        <circle r="${idx === 0 ? 4.5 : 3.6}" fill="${n.color}"/>
        <text y="${n.r + 12}" fill="#fffbeb" font-size="${idx === 0 ? 10.6 : 9.8}" font-weight="700" text-anchor="middle">${esc(n.name)}</text>
        <text y="${n.r + 22}" fill="#e2e8f0" font-size="8.8" text-anchor="middle">${esc(n.sub)}</text>
      </g>
    `).join('');

    return `
      <svg viewBox="0 0 500 188" class="hrbp-ona-svg" role="img" aria-label="六大署名部门串门与互助热乎度圆润关系图">
        ${hubArcs}
        <path d="${bridgeArcLeft.d}" fill="none" stroke="${bridgeStroke}" stroke-width="${bridged ? 3 : 2}" stroke-linecap="round" ${bridgeDash}/>
        <path d="${bridgeArcRight.d}" fill="none" stroke="rgba(52,211,153,0.55)" stroke-width="1.9" stroke-linecap="round"/>
        <text x="250" y="182" fill="${bridged ? '#a7f3d0' : '#fecdd3'}" font-size="9.8" font-weight="700" text-anchor="middle">${esc(bridgeLabel)}</text>
        ${nodeSvg}
      </svg>
    `;
  }

  // =========================================================================
  // 4. 周三过会周报 (.md) 、六大母部门合并台账 (.csv) 与高管离线一页纸简报 (.html)
  // =========================================================================

  function generateWeeklyMarkdownReport() {
    const st = getState();
    const m = computeFourMetrics();
    const depts = getResolvedSixDepts();
    const pbStats = getPlaybookSharingStats();
    const passportStats = getGardenPassportStats();
    const qStats = getQualitativeAttributionStats();
    const roleStats = getPizzaTeamRoleReuseStats();
    const mergeInfo = getPrivacyMergedDeptBreakdown();
    const shield = safeGetSgShield();
    const nowSgt = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Singapore', hour12: false });

    const answeredSun = getAnsweredSunlightItems();
    const pendingSun = getPendingSunlightItems();
    const sunlightLines = [
      ...pendingSun.map((p, idx) =>
        `${idx + 1}. **${p.topic}**（已有 ${p.clusterCount || 5} 位同事同感 · ⏳ 还剩 ${p.daysLeft} 天到期 · 等待主管回话中）`
      ),
      ...answeredSun.map((it, idx) =>
        `${pendingSun.length + idx + 1}. **${it.topic}**（已有 ${it.clusterCount || 5} 位同事同感 · 进度：${it.status}）\n   - 主管承诺方案：${it.mgrReply}\n   - 大家匿名打分：🌞真解决了(${it.votes?.good || 0}) / ⛅解释得通(${it.votes?.mid || 0}) / 🌧️光打太极(${it.votes?.bad || 0})`
      ),
    ].join('\n');

    return [
      `# 🌳 绿洲世界树｜部门晴雨与阳光回信简报`,
      ``,
      `- **导出时间**：${nowSgt}（新加坡时间 UTC+8）`,
      `- **参与范围**：**${Q_SURVEY_BENCHMARK_235.badge}**（${Q_SURVEY_BENCHMARK_235.positioning}）`,
      `- **隐私与小团队合并保护**：${PRIVACY_REASSURANCE_PILL}（**${SMALL_TEAM_MERGE_BADGE}**：${mergeInfo.mergedSummary}）`,
      `- **正向协同与好工具复用**：💬 团队IM在线协同健康度 **${roleStats.infoflowHealth}%** ｜ 🍕 三角色（${roleStats.growthBadgeStats.summaryBadge}）好工具复用 **${roleStats.totalReuse} 次** ｜ ${roleStats.galleryStats.summaryBadge}`,
      `- **安心休息保护**：${shield.bannerZh}`,
      ``,
      `## 一、团队三维晴雨与真实心声汇总（[示例基准数据] · 大树元气：${m.treeHealth} 分）`,
      `| 关怀维度 | 绿洲晴雨分 | 团队亮点与关注点 | 世界树共鸣墙与灯塔树洞真实心声 |`,
      `| :--- | :---: | :--- | :--- |`,
      `| **🌱 团队风气** | **${m.culture} / 100** | 奖优罚劣透明公正；期待多下场示范拆解 | ${qStats.dimensions[2].qualitativeWhy}（已收 ${qStats.dimensions[2].count} 条） |`,
      `| **🔥 干活士气** | **${m.morale} / 100** | 日常协同搭手热络；盼阶段小胜仗及时认可 | ${qStats.dimensions[1].qualitativeWhy}（已收 ${qStats.dimensions[1].count} 条） |`,
      `| **☀️ 方向信心** | **${m.confidence}%** | 盼多解读核心产品半年方向，打通跨组好工具复用 | ${qStats.dimensions[0].qualitativeWhy}（已收 ${qStats.dimensions[0].count} 条） |`,
      ``,
      `## 二、三角色（新芽/巧匠/宗师）& 🏛️知识画廊好工具复用`,
      `- **💬 团队IM在线协同健康度**：**${roleStats.infoflowHealth}%**（15分钟短会三行纪要卡 + 跨时区免开会拍板卡普及）`,
      `- **🏛️ 知识画廊与阶梯成长**：${roleStats.galleryStats.summaryBadge} ｜ 📐 ${roleStats.growthBadgeStats.summaryBadge}`,
      ...roleStats.roles.map(r => `- **${r.icon} ${r.title}**：累计复用 **${r.uses} 次**（占 ${r.sharePct}%）· 代表实践《${r.featuredAsset}》`),
      ``,
      `## 三、全司六大 ≥7人母部门晴雨（${SMALL_TEAM_MERGE_BADGE} · 合计 235/235 人）`,
      `> 🛡️ **<7人小团队强制向上合并保护**：\`C Club PCT · 4人\`（已自动并入🤖新加坡智能体组）、\`MeFree PCT · 5人\`（已自动并入📈商业化增长组）、\`纯语音输入法 PCT · 4人\`（已自动并入🧠多模态大模型组），绝不单独展示不足 7 人小团队数据。`,
      ``,
      `| ≥7人母部门与专属花园 | 聚合人数 & 小团队合并保护 | 元气分 (环比) | 串门集章 & 正向协同 | 秘籍互通 & 高频好词 |`,
      `| :--- | :--- | :---: | :--- | :--- |`,
      depts.map(d => {
        const dp = pbStats.byDept[d.id] || { copied: 0, total: 3, honored: false };
        const stamped = Boolean(passportStats.visitedMap[d.id]);
        const mergeCol = d.hasMergedSmallTeam ? `${d.headcount}人（🛡️含 ${d.mergedSmallTeams.join('、')}）` : `${d.headcount}人（≥7人母部门）`;
        return `| ${d.flag} **${d.deptName}**（${d.gardenName}） | ${mergeCol} | **${d.vitality} 分** (${d.delta}) | ${stamped ? '💮 已盖章' : '○ 待串门'} · ${d.interactions} | 秘籍 ${dp.copied}/3${dp.honored ? '🎖️' : ''} · 《${d.topPrompt}》 |`;
      }).join('\n'),
      ``,
      `## 四、14天阳光回信进展（不含任何个人信息）`,
      sunlightLines || '- 本周暂无未答复事项',
      ``,
      `## 五、海边灯塔温暖树洞与休息关怀`,
      `- **守塔老爷爷围炉陪伴 + 1对1匿名回音**：目前还有 **${m.unhandledInbox} 条**匿名心声待回信（公开树下零个人留痕）。`,
      `- **异步高效协同**：${shield.bannerZh}，非紧急事项优先用团队IM三行异步拍板卡对齐。`,
      ``,
    ].join('\n');
  }

  function generateCsvLedger() {
    const st = getState();
    const m = computeFourMetrics();
    const depts = getResolvedSixDepts();
    const roleStats = getPizzaTeamRoleReuseStats();
    const header = [
      '母部门名称(强制≥7人聚合展示)',
      '聚合人数(全员235/235)',
      '<7人小团队自动向上合并明细',
      '专属兄弟花园',
      '协同气象',
      '元气分',
      '近30天变好幅度',
      '团队风气分',
      '干活士气分',
      '方向信心认可度',
      '团队IM协同与休息保障',
      '高频复用好工具(无工号)',
    ];
    const rows = [
      header,
      [
        '[示例基准数据] 智能产品组(全员汇总基线)',
        235,
        '🛡️ <7人小团队已自动向上合并展示（含 C Club PCT·4人 / MeFree PCT·5人 / 纯语音输入法 PCT·4人）',
        '北门水镜大树林',
        st?.treeMode || 'thriving',
        m.treeHealth,
        '+14%',
        m.culture,
        m.morale,
        `${m.confidence}%`,
        `团队IM在线协同健康度 ${roleStats.infoflowHealth}% · 三角色复用 ${roleStats.totalReuse}次`,
        st?.prompts?.[0]?.title || '需求漏边界自查提问词',
      ],
      ...depts.map((d) => [
        d.deptName,
        d.headcount,
        d.hasMergedSmallTeam ? `🛡️ 已向上合并：${d.mergedSmallTeams.join('、')}` : '≥7人母部门直接聚合',
        d.gardenName,
        d.weather,
        d.vitality,
        d.delta,
        Math.min(98, d.vitality + 1),
        Math.max(68, d.vitality - 2),
        `${Math.min(97, d.vitality + 2)}%`,
        d.sgNote,
        d.topPrompt,
      ]),
    ];

    return '\uFEFF' + rows
      .map(r => r.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
  }

  // 一页纸团队IM群纯享速览版（无表格乱码符号，一键复制可直接贴进团队IM群或工作群）
  function generateOnePageChatDigest() {
    const st = getState();
    const m = computeFourMetrics();
    const depts = getResolvedSixDepts();
    const pbStats = getPlaybookSharingStats();
    const passportStats = getGardenPassportStats();
    const qStats = getQualitativeAttributionStats();
    const roleStats = getPizzaTeamRoleReuseStats();
    const shield = safeGetSgShield();
    const nowSgt = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Singapore', hour12: false });

    const deptLines = depts.map(d => {
      const dp = pbStats.byDept[d.id] || { copied: 0, total: 3, honored: false };
      const stamped = Boolean(passportStats.visitedMap[d.id]);
      const mergeNote = d.hasMergedSmallTeam ? ` [🛡️已合并 ${d.mergedSmallTeams.join('、')}]` : '';
      return `• ${d.flag} ${d.deptName}（${d.headcount}人${mergeNote} · ${d.gardenName}）：${d.vitality}分 (${d.delta}) ｜ ${stamped ? '💮已盖章 · ' : ''}秘籍 ${dp.copied}/3${dp.honored ? '🎖️' : ''} · 《${d.topPrompt}》`;
    }).join('\n');

    const answeredSun = getAnsweredSunlightItems();
    const pendingSun = getPendingSunlightItems();
    const sunTop = [
      ...pendingSun.slice(0, 2).map(p =>
        `• [⏳ 还剩 ${p.daysLeft} 天到期] ${p.topic}（待主管给准话，已备好温柔催办提醒草稿）`
      ),
      ...answeredSun.slice(0, 2).map(it =>
        `• [✅ 已答复] ${it.topic} ➔ 方案：${it.mgrReply}（🌞真解决了 ${it.votes?.good || 0} 票）`
      ),
    ].join('\n');

    const [rProd, rArch, rBiz] = roleStats.roles;

    return [
      `【🌳 绿洲世界树｜部门晴雨与阳光回信一页纸简报】`,
      `🕒 生成时间：${nowSgt}（新加坡时间 UTC+8）`,
      `📊 参与范围：${Q_SURVEY_BENCHMARK_235.badge} —— ${Q_SURVEY_BENCHMARK_235.positioning}`,
      `${PRIVACY_REASSURANCE_PILL}`,
      ``,
      `📊 一、团队三维晴雨与真实心声（[示例基准数据] · 大树元气：${m.treeHealth} 分 · 共收心声 ${qStats.totalVoices} 条）`,
      `• 🌱 团队风气 ${m.culture}/100 ➔ 奖优罚劣获认可；期待评审会更坦诚交流、复杂取舍时主管多下场示范`,
      `• 🔥 干活士气 ${m.morale}/100 ➔ 日常协同搭手暖心；期盼阶段小胜仗及时点名认可、打通测试号审批卡点`,
      `• ☀️ 方向信心 ${m.confidence}% ➔ 期盼多同步海外长线产品方向、打通跨组好工具复用减少重复造轮子`,
      ``,
      `🍕 二、团队IM协同健康度 & 三角色（新芽/巧匠/宗师）/ 🏛️知识画廊好工具复用`,
      `• 💬 团队IM在线协同健康度：${roleStats.infoflowHealth}%（15分钟短会纪要卡 + 免开会拍板卡）`,
      `• ⚡ 三角色好工具复用共 ${roleStats.totalReuse} 次：🚀 ${rProd.role} ${rProd.uses}次 (${rProd.sharePct}%) ｜ 🏗️ ${rArch.role} ${rArch.uses}次 (${rArch.sharePct}%) ｜ 🧭 ${rBiz.role} ${rBiz.uses}次 (${rBiz.sharePct}%)`,
      `• ${roleStats.galleryStats.summaryBadge} ｜ 📐 ${roleStats.growthBadgeStats.summaryBadge}`,
      ``,
      `🤝 三、全司六大 ≥7人母部门晴雨对比（${SMALL_TEAM_MERGE_BADGE} · 235/235）`,
      `• 🛡️ 小团队合并保护：C Club PCT · 4人（并入新加坡智能体组）、MeFree PCT · 5人（并入商业化增长组）、纯语音输入法 PCT · 4人（并入多模态大模型组），绝不单独展示 <7人小团队`,
      `• 🛂 六大部门串门集章互通 ${passportStats.stampedCount}/6${passportStats.claimed ? '（已领串门外交官礼盒🎁）' : ''} ｜ 📚 秘籍共享 ${pbStats.summaryTag}`,
      deptLines,
      ``,
      `☀️ 四、14天阳光回信木牌进展 & 安心休息保护`,
      sunTop || '• 本周暂无待回信事项',
      `• 🎉 全组共攒下午茶：${st?.seasonTheme || SEASON_THEMES[0]}（已攒 ${st?.seasonProgress ?? 84}%）`,
      `• 💌 灯塔待回音心声 ${m.unhandledInbox} 条 ｜ ${shield.bannerZh}`,
    ].join('\n');
  }

  // 三段式团队IM管理摘要
  function generateThreePartManagementSummary() {
    const st = getState();
    const m = computeFourMetrics();
    const pbStats = getPlaybookSharingStats();
    const passportStats = getGardenPassportStats();
    const qStats = getQualitativeAttributionStats();
    const roleStats = getPizzaTeamRoleReuseStats();
    const pendingSun = getPendingSunlightItems();
    const answeredSun = getAnsweredSunlightItems();
    const shield = safeGetSgShield();
    const nowSgt = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Singapore', hour12: false });
    const [rProd, rArch, rBiz] = roleStats.roles;

    const pendingBrief = pendingSun.length
      ? pendingSun.slice(0, 2).map(p => `「${p.topic}」（还剩 ${Number(p.daysLeft || 3)} 天到期）`).join('、')
      : '当前无临期待办';
    const answeredBrief = answeredSun.length
      ? answeredSun.slice(0, 2).map(it => `「${it.topic}」➔ ${it.mgrReply}（🌞真解决了 ${Number(it.votes?.good || 0)} 票）`).join('；')
      : '本周持续收集中';

    return [
      `【🌳 绿洲世界树｜部门晴雨三段式团队IM管理摘要】（${nowSgt} 新加坡时间 · ${Q_SURVEY_BENCHMARK_235.badge}）`,
      ``,
      `①【📊 团队晴雨（[示例基准数据]）× 共鸣墙与灯塔树洞（共 ${qStats.totalVoices} 条匿名心声）】大树元气 ${m.treeHealth} 分 —— 🌱风气 ${m.culture}分（奖优罚劣获认可，盼多下场示范）；🔥士气 ${m.morale}分（日常协同给力，盼阶段认可激励）；☀️信心 ${m.confidence}%（盼长线方向解读与跨组复用）。`,
      ``,
      `②【🍕 协同健康 · 新芽/巧匠/宗师 / 知识画廊复用 & 14天阳光回信】团队IM协同健康度 ${roleStats.infoflowHealth}%，三角色好工具复用 ${roleStats.totalReuse} 次（ProdBuilder ${rProd.uses} / Architect ${rArch.uses} / BizDriver ${rBiz.uses} · ${roleStats.galleryStats.summaryBadge}），🛂 六大部门串门集章 ${passportStats.stampedCount}/6、秘籍 ${pbStats.summaryTag}；14天回信临期：${pendingBrief}；已兑现：${answeredBrief}（下午茶进度 ${st?.seasonProgress ?? 84}%）。`,
      ``,
      `③【🛡️ <7人小团队强制向上合并 & 安心休息保护】严格执行「${SMALL_TEAM_MERGE_BADGE}」：C Club PCT · 4人、MeFree PCT · 5人、纯语音输入法 PCT · 4人已自动并入所属 ≥7人母部门聚合展示，绝不暴露个人；灯塔树洞待回音 ${m.unhandledInbox} 条；${shield.bannerZh}。`,
    ].join('\n');
  }

  // 高管单文件视觉简报内嵌贝塞尔趋势 SVG（奶油浅底高对比配色，零外部依赖）
  function renderExecTrendBezierSvg(series, strokeColor, uidSuffix) {
    const w = 132;
    const h = 42;
    const minV = 30;
    const maxV = 100;
    const coords = series.map((val, idx) => {
      const x = 7 + (idx / Math.max(1, series.length - 1)) * (w - 14);
      const clamped = Math.max(minV, Math.min(maxV, Number(val) || 50));
      const y = h - 6 - ((clamped - minV) / (maxV - minV)) * (h - 13);
      return { x, y };
    });
    let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    const tension = 0.22;
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[Math.max(0, i - 1)];
      const p1 = coords[i];
      const p2 = coords[i + 1];
      const p3 = coords[Math.min(coords.length - 1, i + 2)];
      const cp1x = p1.x + (p2.x - p0.x) * tension;
      const cp1y = Math.max(3, Math.min(h - 4, p1.y + (p2.y - p0.y) * tension));
      const cp2x = p2.x - (p3.x - p1.x) * tension;
      const cp2y = Math.max(3, Math.min(h - 4, p2.y - (p3.y - p1.y) * tension));
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    const first = coords[0];
    const last = coords[coords.length - 1];
    const areaPath = `${d} L ${last.x.toFixed(1)} ${(h - 2).toFixed(1)} L ${first.x.toFixed(1)} ${(h - 2).toFixed(1)} Z`;
    const gid = `exec_bez_${uidSuffix}`;
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="近7日平滑趋势曲线"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.32"/><stop offset="100%" stop-color="${strokeColor}" stop-opacity="0.02"/></linearGradient></defs><line x1="6" y1="${h - 2}" x2="${w - 6}" y2="${h - 2}" stroke="rgba(139,98,64,0.16)" stroke-width="1"/><path d="${areaPath}" fill="url(#${gid})"/><path d="${d}" fill="none" stroke="${strokeColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>${coords.slice(0, -1).map(c => `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="1.8" fill="${strokeColor}" fill-opacity="0.45"/>`).join('')}<circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="5.5" fill="${strokeColor}" fill-opacity="0.20"/><circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="3.1" fill="${strokeColor}" stroke="#fffcf7" stroke-width="1.4"/></svg>`;
  }

  function renderExecCreamNetworkSvg(depts, bridged) {
    const hub = { x: 230, y: 94, r: 18.5, name: '🌳 母部门总览(235人)', color: '#059669' };
    const layout = [
      { idx: 0, x: 230, y: 34 },
      { idx: 2, x: 382, y: 54 },
      { idx: 3, x: 386, y: 132 },
      { idx: 4, x: 230, y: 150 },
      { idx: 1, x: 76,  y: 54 },
      { idx: 5, x: 72,  y: 132 },
    ];
    const nodes = layout.map(pos => {
      const d = depts[pos.idx] || depts[0];
      return { x: pos.x, y: pos.y, r: 13, name: `${d.flag} ${d.deptName}(${d.headcount}人)`, sub: `${d.vitality}分`, color: d.color };
    });
    const arcPath = (x1, y1, x2, y2, bend) => {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const cx = mx - (y2 - y1) * bend;
      const cy = my + (x2 - x1) * bend;
      return `M ${x1} ${y1} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2} ${y2}`;
    };
    const arcs = nodes.map((n, i) =>
      `<path d="${arcPath(hub.x, hub.y, n.x, n.y, i % 2 === 0 ? 0.12 : -0.12)}" fill="none" stroke="${n.color}" stroke-opacity="0.58" stroke-width="2.2" stroke-linecap="round"/>`
    ).join('');
    const bridgeD = arcPath(nodes[4].x, nodes[4].y, nodes[5].x, nodes[5].y, 0.16);
    const bridgeColor = bridged ? '#059669' : '#e11d48';
    const bridgeDash = bridged ? '' : 'stroke-dasharray="5,4"';
    return `<svg viewBox="0 0 460 184" style="width:100%;height:auto;max-height:164px;display:block;border-radius:16px;background:radial-gradient(circle at 50% 50%, rgba(245,158,11,0.10), rgba(246,238,225,0.72));border:1px solid rgba(161,120,82,0.20)" role="img" aria-label="六大母部门串门热乎度拓扑图">${arcs}<path d="${bridgeD}" fill="none" stroke="${bridgeColor}" stroke-width="2.4" stroke-linecap="round" ${bridgeDash}/>${[hub, ...nodes].map((n, idx) => `<g transform="translate(${n.x}, ${n.y})"><circle r="${n.r + 4}" fill="${n.color}" fill-opacity="0.14"/><circle r="${n.r}" fill="#fffdf9" stroke="${n.color}" stroke-width="${idx === 0 ? 2.5 : 2}"/><circle r="${idx === 0 ? 4.2 : 3.3}" fill="${n.color}"/><text y="${idx === 1 ? -17 : n.r + 12}" fill="#3b2a1e" font-size="${idx === 0 ? 9.6 : 8.9}" font-weight="700" text-anchor="middle">${esc(n.name)}</text></g>`).join('')}</svg>`;
  }

  // 单文件离线直开高管一页纸视觉简报 (.html) v20.0 —— 对齐 235/235 季度调研 + 「为什么不好」定性归因 + <7人小团队强制合并 + 三角色AI资产复用
  function generateExecutiveHtmlReport() {
    const st = getState();
    const m = computeFourMetrics();
    const depts = getResolvedSixDepts();
    const pbStats = getPlaybookSharingStats();
    const passportStats = getGardenPassportStats();
    const qStats = getQualitativeAttributionStats();
    const roleStats = getPizzaTeamRoleReuseStats();
    const pendingSun = getPendingSunlightItems();
    const answeredSun = getAnsweredSunlightItems();
    const shield = safeGetSgShield();
    const nowSgt = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Singapore', hour12: false });
    const threePartSummary = generateThreePartManagementSummary();
    const safeSummaryJson = JSON.stringify(threePartSummary).replace(/</g, '\\u003c');

    const cultureSeries = [72, 76, 74, 80, 82, 85, m.culture];
    const moraleSeries = m.morale < 60 ? [85, 81, 77, 70, 62, 58, m.morale] : [77, 80, 78, 82, 84, 86, m.morale];
    const confSeries = [75, 79, 78, 83, 85, 87, m.confidence];

    const statCards = [
      {
        icon: '🌱',
        name: '团队风气',
        val: `${m.culture}`,
        unit: '/100',
        color: '#059669',
        badge: '奖优罚劣透明公正',
        note: `心声焦点(${qStats.dimensions[2].count}条)：评审盼坦诚交流不同视角、复杂取舍盼主管多下场示范`,
        svg: renderExecTrendBezierSvg(cultureSeries, '#059669', 'cul'),
      },
      {
        icon: '🔥',
        name: '干活士气',
        val: `${m.morale}`,
        unit: '/100',
        color: '#0284c7',
        badge: '日常协同搭手热络',
        note: `心声焦点(${qStats.dimensions[1].count}条)：阶段小胜仗盼及时认可激励，推进测试号自助白名单`,
        svg: renderExecTrendBezierSvg(moraleSeries, '#0284c7', 'mor'),
      },
      {
        icon: '☀️',
        name: '方向信心',
        val: `${m.confidence}%`,
        unit: '',
        color: '#d97706',
        badge: '长线方向与工具共享',
        note: `心声焦点(${qStats.dimensions[0].count}条)：盼透彻解读海外产品半年方向、打通跨组好工具复用`,
        svg: renderExecTrendBezierSvg(confSeries, '#d97706', 'cnf'),
      },
    ];

    const deptRowsHtml = depts.map(d => {
      const dp = pbStats.byDept[d.id] || { copied: 0, total: 3, honored: false };
      const isStamped = Boolean(passportStats.visitedMap[d.id]);
      return `
        <div class="dept-row" data-parent-dept-id="${esc(d.id)}" data-headcount="${d.headcount}">
          <div class="row-between">
            <div>
              <b class="walnut-strong">${esc(d.flag)} ${esc(d.deptName)}（${d.headcount}人）</b>
              <span class="muted"> · ${esc(d.gardenName)}</span>
            </div>
            <div class="pills">
              ${d.hasMergedSmallTeam ? `<span class="pill-ok">🛡️ 已合并 ${esc(d.mergedSmallTeams.join('、'))}</span>` : `<span class="pill-cream">≥7人母部门</span>`}
              <span class="${isStamped ? 'pill-ok' : 'pill-cream'}">${isStamped ? '💮 已盖章' : '○ 待串门'}</span>
              <b style="color:#047857;font-size:12.5px">${d.vitality}分 (${esc(d.delta)})</b>
            </div>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.max(22, d.vitality))}%;background:${esc(d.color)}"></div></div>
          <div class="row-between muted-xs">
            <span>${esc(d.interactions)} · 📚 秘籍 ${dp.copied}/3${dp.honored ? '🎖️' : ''}</span>
            <span>高频好词：《${esc(d.topPrompt)}》</span>
          </div>
        </div>
      `;
    }).join('');

    const rolePillsHtml = roleStats.roles.map(r =>
      `<span class="pill-cream">${esc(r.icon)} <b>${esc(r.role)}</b> 复用 ${r.uses}次 (${r.sharePct}%)</span>`
    ).join('');

    const topPendingSun = pendingSun.slice(0, 2);
    const topAnsweredSun = answeredSun.slice(0, Math.max(2, 4 - topPendingSun.length));
    const actionItemsHtml = [
      ...topPendingSun.map(p => `
        <div class="action-item pending">
          <div class="row-between">
            <b class="walnut-strong">${esc(p.topic)}</b>
            <span class="pill-warn">⏳ 还剩 ${Number(p.daysLeft || 3)} 天到期 · 已有 ${Number(p.clusterCount || 5)} 人同感</span>
          </div>
          <div class="action-desc">🕰️ 进展：${esc(p.waitingTag)}（对接：${esc(p.ownerRole)} · HR 已备妥暖心跟进草稿，14天内整体回应闭环）</div>
        </div>
      `),
      ...topAnsweredSun.map(it => `
        <div class="action-item done">
          <div class="row-between">
            <b class="walnut-strong">${esc(it.topic)}</b>
            <span class="pill-ok">✅ ${esc(it.status || '14天内已答复')} · 🌞真解决了(${Number(it.votes?.good || 0)}) / ⛅解释得通(${Number(it.votes?.mid || 0)}) / 🌧️光打太极(${Number(it.votes?.bad || 0)})</span>
          </div>
          <div class="action-desc">📣 <b>落地方案：</b>${esc(it.mgrReply)}</div>
        </div>
      `),
    ].join('');

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>绿洲工区 · 世界树｜周三高管一页纸三步寻因与共鸣墙简报 v22.0 (${esc(nowSgt)})</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    background: radial-gradient(circle at 18% 10%, #fffdf9 0%, #f6efe3 52%, #ebe0ce 100%);
    color: #3b2a1e; line-height: 1.48; padding: 14px 20px; min-height: 100vh;
  }
  .exec-page {
    max-width: 1280px; margin: 0 auto; padding: 16px 22px; border-radius: 24px;
    background: rgba(255, 252, 247, 0.94); border: 1.5px solid rgba(139, 98, 64, 0.22);
    box-shadow: 0 18px 44px rgba(74, 48, 28, 0.10), inset 0 1px 0 #ffffff;
    display: flex; flex-direction: column; gap: 11px;
  }
  .exec-toolbar {
    padding: 8px 16px; border-radius: 999px;
    background: linear-gradient(90deg, #f8efe0 0%, #f2e4ce 100%);
    border: 1px solid rgba(161, 120, 82, 0.30);
    box-shadow: inset 0 1px 0 #fffefb, 0 4px 12px rgba(74, 48, 28, 0.05);
    display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;
  }
  .toolbar-toast { font-size: 11.5px; font-weight: 700; color: #5c3d28; }
  .toolbar-toast.ok { color: #047857; }
  .exec-hero {
    padding: 13px 20px; border-radius: 20px;
    background: linear-gradient(135deg, #3c2a1e 0%, #563c29 56%, #38261b 100%);
    border: 1px solid rgba(245, 158, 11, 0.45); color: #fff8eb;
    display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;
  }
  .hero-title { font-size: 18.5px; font-weight: 800; letter-spacing: 0.2px; }
  .hero-sub { font-size: 12px; color: #fde68a; margin-top: 3px; }
  .pills { display: inline-flex; gap: 7px; align-items: center; flex-wrap: wrap; }
  .hero-pill {
    padding: 4px 11px; border-radius: 999px; font-size: 11.5px; font-weight: 700;
    background: rgba(255, 248, 235, 0.14); border: 1px solid rgba(253, 230, 138, 0.42); color: #fef3c7;
  }
  .copy-summary-btn {
    padding: 5px 14px; border-radius: 999px; border: 1px solid rgba(5, 150, 105, 0.48); cursor: pointer;
    background: linear-gradient(135deg, #059669, #047857); color: #fffdf9; font-size: 12px; font-weight: 800;
  }
  .print-btn {
    padding: 5px 14px; border-radius: 999px; border: 1px solid #d97706; cursor: pointer;
    background: linear-gradient(135deg, #f59e0b, #d97706); color: #fffdf9; font-size: 12px; font-weight: 800;
  }
  .exec-stat-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 11px; }
  .exec-stat-card, .exec-card {
    background: linear-gradient(180deg, #fffefb 0%, #f9f2e6 100%);
    border: 1px solid rgba(161, 120, 82, 0.24); border-radius: 18px; padding: 11px 14px;
    box-shadow: 0 6px 16px rgba(92, 61, 36, 0.05), inset 0 1px 0 #ffffff;
  }
  .row-between { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
  .stat-val { font-size: 27px; font-weight: 800; line-height: 1.08; font-variant-numeric: tabular-nums; }
  .stat-unit { font-size: 12px; font-weight: 600; color: #8c6f58; margin-left: 2px; }
  .pill-cream {
    padding: 2px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 700;
    background: #f3e7d4; border: 1px solid rgba(161, 120, 82, 0.28); color: #5c3d28;
  }
  .pill-gold {
    padding: 3px 11px; border-radius: 999px; font-size: 11px; font-weight: 800;
    background: linear-gradient(135deg, #fef3c7, #fde68a); border: 1px solid rgba(217, 119, 6, 0.42); color: #78350f;
  }
  .pill-warn {
    padding: 2px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 800;
    background: #ffedd5; border: 1px solid rgba(234, 88, 12, 0.42); color: #9a3412;
  }
  .pill-ok {
    padding: 2px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 700;
    background: #d1fae5; border: 1px solid rgba(5, 150, 105, 0.35); color: #065f46;
  }
  .mid-grid { display: grid; grid-template-columns: 1.42fr 1fr; gap: 12px; }
  .dept-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 8px; }
  .dept-row {
    padding: 8px 10px; border-radius: 14px; background: rgba(255, 253, 249, 0.88);
    border: 1px solid rgba(161, 120, 82, 0.18); display: flex; flex-direction: column; gap: 4px;
  }
  .bar-track { height: 7px; border-radius: 999px; background: #eadfce; overflow: hidden; }
  .bar-fill { height: 100%; border-radius: 999px; }
  .walnut-strong { color: #3b2a1e; font-size: 12.5px; }
  .muted { color: #785f4c; font-size: 11px; }
  .muted-xs { color: #7c6350; font-size: 10.5px; }
  .sg-note-box {
    margin-top: 8px; padding: 8px 11px; border-radius: 14px;
    background: #f5ecde; border: 1px solid rgba(161, 120, 82, 0.22); font-size: 11px; color: #4e3726;
    display: flex; flex-direction: column; gap: 4px;
  }
  .action-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 8px; }
  .action-item {
    padding: 8px 11px; border-radius: 14px; background: #fffdf9;
    border: 1px solid rgba(161, 120, 82, 0.22); display: flex; flex-direction: column; gap: 4px;
  }
  .action-item.pending { background: #fffaf0; border-color: rgba(234, 88, 12, 0.36); }
  .action-desc { font-size: 11px; color: #574132; }
  a.walnut-link { color: #b45309; font-weight: 700; text-decoration: none; }
  @media (max-width: 980px) {
    .exec-stat-grid { grid-template-columns: 1fr; }
    .mid-grid, .dept-list, .action-grid { grid-template-columns: 1fr; }
  }
  @media print {
    @page { size: A4 landscape; margin: 8mm; }
    body { background: #fffdf9 !important; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .exec-page { max-width: 100%; box-shadow: none; border: 1px solid #cbb79e; padding: 12px 16px; gap: 10px; }
    .no-print { display: none !important; }
    .exec-stat-card, .exec-card, .dept-row, .action-item { break-inside: avoid; box-shadow: none; }
  }
</style>
</head>
<body>
  <main class="exec-page" data-report-kind="executive-onepage-html" data-report-version="21.0">
    <nav class="exec-toolbar no-print" data-report-role="exec-toolbar" aria-label="高管简报打印与团队IM管理摘要操作栏">
      <span id="exec-copy-toast" class="toolbar-toast">💡 单文件离线直开 · 零外部请求 · 灯塔三步寻因直通卡 × 世界树「+1 我也卡在这」共鸣墙</span>
      <div class="pills">
        <button type="button" id="btn-copy-three-part" class="copy-summary-btn" data-exec-action="copy-three-part" onclick="copyExecThreePartSummary()">📋 复制三段式团队IM管理摘要</button>
        <button type="button" id="btn-print-a4" class="print-btn" data-exec-action="print-a4" onclick="window.print()">🖨️ 打印 / 导出 A4 PDF</button>
      </div>
    </nav>

    <header class="exec-hero">
      <div>
        <div class="hero-title">🌳 绿洲工区 · 世界树｜周三高管一页纸三步寻因与共鸣墙简报 (v21.0)</div>
        <div class="hero-sub">${esc(Q_SURVEY_BENCHMARK_235.positioning)} · 生成时间：${esc(nowSgt)}（新加坡时间 UTC+8）</div>
      </div>
      <div class="pills">
        <span class="hero-pill" data-report-metric="survey-235">📊 ${esc(Q_SURVEY_BENCHMARK_235.badge)}</span>
        <span class="hero-pill" data-report-metric="small-team-merge">${esc(SMALL_TEAM_MERGE_BADGE)}</span>
        <span class="hero-pill" data-report-metric="garden-passport">🛂 部门串门集章互通 ${passportStats.stampedCount}/11${passportStats.claimed ? ' · 🎁礼盒已领' : ''}</span>
      </div>
    </header>

    <section class="exec-stat-grid" aria-label="[示例基准数据] 团队晴雨与定性归因">
      ${statCards.map(c => `
        <article class="exec-stat-card">
          <div class="row-between">
            <b style="font-size:13px;color:#4a3425">${c.icon} ${esc(c.name)}</b>
            <span class="pill-cream">${esc(c.badge)}</span>
          </div>
          <div class="row-between" style="align-items:flex-end;margin:4px 0">
            <div><span class="stat-val" style="color:${c.color}">${esc(c.val)}</span><span class="stat-unit">${esc(c.unit)}</span></div>
            ${c.svg}
          </div>
          <div class="muted-xs">${esc(c.note)}</div>
        </article>
      `).join('')}
    </section>

    <section class="mid-grid">
      <div class="exec-card">
        <div class="row-between">
          <b style="font-size:13.5px;color:#3b2a1e">🚩 全司六大 ≥7人母部门对比（合计 235/235 人）</b>
          <div class="pills">
            <span class="pill-ok">${esc(SMALL_TEAM_MERGE_BADGE)}</span>
            <span class="pill-gold">📚 秘籍：${esc(pbStats.summaryTag)}</span>
          </div>
        </div>
        <div class="muted-xs" style="margin-top:4px;color:#065f46;font-weight:700">
          🛡️ 隐私保护自动合并说明：不足 7 人的敏捷小团队（C Club PCT · 4人 ➔ 并入新加坡智能体组；MeFree PCT · 5人 ➔ 并入商业化增长组；纯语音输入法 PCT · 4人 ➔ 并入多模态大模型组）已强制向上合并聚合，绝不单独展示小团队得分！
        </div>
        <div class="dept-list">${deptRowsHtml}</div>
      </div>

      <div class="exec-card">
        <div class="row-between" style="margin-bottom:6px">
          <b style="font-size:13.5px;color:#3b2a1e">🍕 团队IM协同 · 阶梯成长（新芽/巧匠/宗师）&amp; 🏛️知识画廊复用</b>
          <span class="pill-ok">💬 团队IM协同健康度 ${roleStats.infoflowHealth}%</span>
        </div>
        ${renderExecCreamNetworkSvg(depts, Boolean(st?.siloBridged))}
        <div class="sg-note-box">
          <div class="pills">${rolePillsHtml}</div>
          <div>🏛️ <b>知识画廊与阶梯成长：</b>${esc(roleStats.galleryStats.summaryBadge)} ｜ 📐 ${esc(roleStats.growthBadgeStats.summaryBadge)}</div>
          <div>📬 <b>灯塔温暖树洞 × 世界树共鸣墙：</b>已聚合 <b>${qStats.totalVoices} 条</b>真实心声，待回音匿名心声 <b>${m.unhandledInbox} 条</b>（公开树下零个人留痕）。</div>
          <div>🌤️ <b>异步协同与跨部互通：</b>${esc(shield.bannerZh)} ｜ 跨时区非紧急事项优先发团队IM免开会拍板卡</div>
        </div>
      </div>
    </section>

    <section class="exec-card">
      <div class="row-between">
        <b style="font-size:13.5px;color:#3b2a1e">☀️ 大家集中反映事项与 14 天阳光回信行动清单</b>
        <span class="pill-gold">🎉 全组共攒下午茶：${esc(st?.seasonTheme || SEASON_THEMES[0])}（已攒 ${st?.seasonProgress ?? 84}%）</span>
      </div>
      <div class="action-grid">${actionItemsHtml || '<div class="muted">本周暂无待跟进事项</div>'}</div>
    </section>
  </main>
  <script id="exec-three-part-json" type="application/json">${safeSummaryJson}</script>
  <script>
    (function () {
      var toastTimer = null;
      function showToast(msg, isOk) {
        var el = document.getElementById('exec-copy-toast');
        if (!el) return;
        el.textContent = msg;
        if (isOk) el.classList.add('ok'); else el.classList.remove('ok');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
          el.classList.remove('ok');
          el.textContent = '💡 单文件离线直开 · 零外部请求 · 封闭问卷看水位，世界树与灯塔补齐『为什么不好』的真实归因';
        }, 3600);
      }
      function execFallbackCopy(val) {
        if (typeof document === 'undefined' || !document.body) return false;
        var ta = null;
        var prev = document.activeElement;
        try {
          ta = document.createElement('textarea');
          ta.value = val;
          ta.setAttribute('readonly', 'readonly');
          ta.setAttribute('aria-hidden', 'true');
          ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;z-index:-1;';
          document.body.appendChild(ta);
          ta.focus({ preventScroll: true });
          ta.select();
          try { ta.setSelectionRange(0, val.length); } catch (_) {}
          var ok = typeof document.execCommand === 'function' ? Boolean(document.execCommand('copy')) : false;
          window.__EXEC_COPY_FALLBACK_USED__ = true;
          return ok;
        } catch (_) {
          return false;
        } finally {
          if (ta && ta.parentNode) ta.parentNode.removeChild(ta);
          try { if (prev && prev.focus && document.body.contains(prev)) prev.focus({ preventScroll: true }); } catch (_) {}
        }
      }
      window.getExecThreePartSummary = function () {
        try {
          var node = document.getElementById('exec-three-part-json');
          return node ? JSON.parse(node.textContent || '""') : '';
        } catch (_) {
          return '';
        }
      };
      window.copyExecThreePartSummary = function () {
        var text = window.getExecThreePartSummary();
        if (!text) return false;
        window.__LAST_EXEC_COPIED__ = text;
        window.__EXEC_COPY_FALLBACK_USED__ = false;
        var doneMsg = '✅ 三段式团队IM管理摘要已复制！可直接 Ctrl+V / Cmd+V 贴进团队IM群';
        try {
          if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            var p = navigator.clipboard.writeText(text);
            if (p && typeof p.then === 'function') {
              p.then(
                function () { showToast(doneMsg, true); },
                function () { execFallbackCopy(text); showToast(doneMsg, true); }
              );
              return true;
            }
          }
          execFallbackCopy(text);
        } catch (_) {
          execFallbackCopy(text);
        }
        showToast(doneMsg, true);
        return true;
      };
    })();
  </script>
</body>
</html>`;
  }

  // =========================================================================
  // 5. 核心交互动作（100% 大白话反馈 + 记录 Royal Store 行动阈值 + 完成每日小目标！）
  // =========================================================================

  function claimTreeMaterials() {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state' };

    if (st.treeMode === 'petrified') {
      const msg = '❄️ 近期本部门互动低于活跃阈值（静默结冰）！先留句真实心声或给队友点个共鸣就能暖化大树领材料啦！';
      ds.setLiveLog(msg);
      sayInDialogue(`「${msg}」`);
      return { ok: false, reason: 'petrified', message: msg };
    }
    if (!st.treeMatClaimable) {
      const msg = '🍃 这一茬木头和叶子刚捡过啦！去吐个槽浇口水，大树马上又能长出新木头～';
      ds.setLiveLog(msg);
      sayInDialogue(`「${msg}」`);
      return { ok: false, reason: 'already_claimed', message: msg };
    }

    const dropAmber = (st.treeMode === 'thriving' || st.treeMode === 'night') ? 1 : 0;
    ds.batch(s => {
      s.treeMatClaimable = false;
      s.seasonProgress = Math.min(100, (s.seasonProgress || 0) + 4);
    });
    ds.updateMats({ wood: 2, leaf: 3, dew: 1, amber: dropAmber });
    markDailyTask('visit_tree');
    try { ds.unlockAchievement?.('ach_tree_explorer'); } catch (_) {}
    playSfx('water');
    emitBurst(0.50, 0.48, `+2🪵 +3🍃 +1💧${dropAmber ? ' +1💎' : ''}`, '#34d399', 'harvest');

    const msg = `🧺 捡到树下掉的好东西啦：🪵木头×2、🍃新鲜叶子×3、💧早晨露水×1${dropAmber ? '、💎紫水晶×1' : ''}！（拿去东门小院盖房攒分，或找小院行脚商老墨以物换物吧！）`;
    ds.setLiveLog(msg);
    sayInDialogue(`「哗啦啦～收好树上掉下来的 🪵木头×2、🍃叶子×3、💧露水×1${dropAmber ? ' 和 💎紫水晶×1' : ''}！快带去东门小院盖小工坊赚积分吧～」`);
    refreshAllMounted(true);
    return { ok: true, dropAmber, message: msg };
  }

  function submitBlindWater(rawInputOpt, dimOpt, opts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false };

    const raw = String(rawInputOpt !== undefined ? rawInputOpt : uiSession.waterDraft).trim();
    if (!raw) {
      ds.setLiveLog('⚠️ 先选一个角色视角或归因维度、写一句对事不对人的真实卡点，再浇给大树吧～');
      return { ok: false, reason: 'empty' };
    }

    const activeDimMeta = resolveQualitativeDim(dimOpt || uiSession.waterDim || raw);
    const dim = activeDimMeta.id;
    const roleCtx = getActivePizzaRolePerspective(opts.roleId || uiSession.waterRoleId);
    const roleShortTag = roleCtx.activePerspective.shortTag;
    const shieldInfo = inspectTreeVoiceShield(raw, dim);
    const washed = shieldInfo.rewritten;
    const packet = buildEnvelopePreviewObject(raw, dim);
    const wasPetrified = st.treeMode === 'petrified';

    recordQualitativeSubmission(dim);

    // 若属于公共流程/工具环节建设性建议（非个人签证/离职隐私），同步挂一张对事不对人的 1/7 共鸣卡供同事 +1
    const isPersonalCompliance = Boolean(matchA1Compliance(raw));
    if (!isPersonalCompliance && opts.syncWall !== false) {
      const cleanDesc = scrubPiiPlainText(raw).slice(0, 96);
      if (cleanDesc.length >= 8) {
        const exists = getResolvedTreeBottleneckWall().some(c => c.description === cleanDesc);
        if (!exists) {
          uiSession.userCreatedBottlenecks.unshift({
            id: 'bn_usr_' + Date.now().toString(36),
            processTag: roleCtx.activePerspective.processTag,
            roleTag: roleShortTag,
            deptScope: '🛡️ ≥7人母部门聚合（对事不对人）',
            description: cleanDesc,
            votes: 1,
            targetVotes: BOTTLENECK_RESONANCE_TARGET,
            upvoted: true,
          });
          if (uiSession.userCreatedBottlenecks.length > 8) uiSession.userCreatedBottlenecks.length = 8;
        }
      }
    }

    ds.batch(s => {
      ensureMutableHrbpState(s);
      s.factors.voiceActive = Math.min(100, (s.factors.voiceActive || 80) + 12);
      s.seasonProgress = Math.min(100, (s.seasonProgress || 0) + 8);
      s.treeMatClaimable = true;
      if (s.treeMode === 'petrified') {
        s.treeMode = 'thriving';
      }
      const newId = 'WT-' + (101 + s.bpSecretInbox.length);
      s.bpSecretInbox.unshift({
        id: newId,
        dim,
        source: `世界树匿名归因箱 · ${roleShortTag} · 刚刚`,
        category: `${activeDimMeta.label} · ${roleShortTag}（<7人小团队自动合并保护）`,
        summary: washed,
        suggestion: '已抹净个人特征并按 ≥7人母部门聚合（对事不对人），请在周三例会与 14 天阳光回信中跟进改善。',
        isCompliance: isPersonalCompliance,
        a1Code: matchA1Compliance(raw)?.code || null,
        handled: false,
      });
      if (s.bpSecretInbox.length > 30) s.bpSecretInbox.length = 30;
    });
    ds.updateMats({ wood: 2, leaf: 2, dew: 1 });
    markDailyTask('visit_tree');
    try { ds.unlockAchievement?.('ach_tree_explorer'); } catch (_) {}
    ds.emit?.('hrbp:voiceSanitized', {
      dim,
      roleTag: roleShortTag,
      shieldedCount: shieldInfo.shieldedCount,
      shieldedTypes: shieldInfo.shieldedTypes,
      category: shieldInfo.category,
    });
    playSfx('water');
    emitBurst(0.50, 0.46, wasPetrified ? '🌱 大树化冻啦 +2🪵 +2🍃 +1💧!' : '💧 归因浇水 +2🪵 +2🍃 +1💧', '#38bdf8', 'water');

    const msg = `💧 已按【${roleShortTag} · ${activeDimMeta.label}】匿名浇水！（对事不对人 · <7人小团队自动向上合并保护）送你 +2🪵木头 +2🍃叶子 +1💧露水！`;
    ds.setLiveLog(msg);
    sayInDialogue(`「咕咚咕咚……收到你在【${roleShortTag} · ${activeDimMeta.label}】的建设性心声啦！个人特征已彻底抹净，送你 2 块木头、2 片新叶和 1 滴露水！」`);
    refreshAllMounted(true);
    return { ok: true, dim, roleTag: roleShortTag, category: activeDimMeta.label, washed, packet };
  }

  // 倒悄悄话药水：100% 不留任何公开文字，必掉紫水晶！
  function pourSecretElixir(dimOpt) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false };

    if ((st.secretElixirs || 0) <= 0) {
      const guide = '🔮 你兜里还没有【悄悄话药水】呢！喝口🧪摸鱼替身药水去西门灯塔找【守塔老爷爷】聊两句，当场就能领一瓶！';
      ds.setLiveLog(guide);
      sayInDialogue(`「${guide}」`);
      return { ok: false, reason: 'no_elixir', message: guide };
    }

    const dimMeta = resolveQualitativeDim(dimOpt || uiSession.waterDim || 'confidence');
    recordQualitativeSubmission(dimMeta.id);

    ds.batch(s => {
      ensureMutableHrbpState(s);
      s.secretElixirs = Math.max(0, (s.secretElixirs || 0) - 1);
      s.factors.voiceActive = Math.min(100, (s.factors.voiceActive || 80) + 14);
      s.factors.restHealth = Math.min(100, (s.factors.restHealth || 80) + 10);
      s.seasonProgress = Math.min(100, (s.seasonProgress || 0) + 10);
      if (s.treeMode === 'petrified' || s.treeMode === 'overtime') {
        s.treeMode = 'thriving';
      }
    });
    ds.updateMats({ amber: 1, dew: 2 });
    markDailyTask('visit_tree');
    playSfx('astral');
    emitBurst(0.50, 0.44, '🔮 不留一字 · 掉出 +1💎紫水晶 +2💧!', '#c4b5fd', 'elixir');

    const msg = '🌊 一阵温柔的海风吹过树梢，大树叶子更绿了一些……（树下木牌不留任何文字 · 必掉稀缺 💎紫水晶×1 + 💧露水×2！）';
    ds.setLiveLog(msg);
    sayInDialogue('「🌊 悄悄话药水化作星光融进树根啦！外头木牌半个字都不会留，这颗稀缺的【💎 紫水晶】和 2 滴露水送给你～」');
    refreshAllMounted(true);
    return { ok: true, dim: dimMeta.id, amberDropped: 1, dewDropped: 2, zeroPublicTrace: true };
  }

  function voteSunlight(itemId, voteKind) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st || !['good', 'mid', 'bad'].includes(voteKind)) return { ok: false };

    const item = asArray(st.sunlightItems).find(x => x && x.id === itemId);
    if (!item) return { ok: false, reason: 'not_found' };
    if (item.myVote) {
      ds.setLiveLog('🗳️ 这张回信木牌你已经匿名投过票啦！');
      return { ok: false, reason: 'already_voted' };
    }

    ds.batch(s => {
      ensureMutableHrbpState(s);
      const target = s.sunlightItems.find(x => x && x.id === itemId);
      if (!target) return;
      if (!target.votes || typeof target.votes !== 'object') target.votes = { good: 0, mid: 0, bad: 0 };
      target.myVote = voteKind;
      target.votes[voteKind] = (Number(target.votes[voteKind]) || 0) + 1;
      s.seasonProgress = Math.min(100, (s.seasonProgress || 0) + 5);

      if (voteKind === 'good') {
        s.factors.sunlightClose = Math.min(100, (s.factors.sunlightClose || 80) + 7);
        if (s.treeMode === 'foggy' || s.treeMode === 'composite') {
          s.treeMode = s.factors.restHealth < 60 ? 'overtime' : 'thriving';
        }
      } else if (voteKind === 'mid') {
        s.factors.sunlightClose = Math.min(100, (s.factors.sunlightClose || 80) + 2);
      } else if (voteKind === 'bad') {
        s.factors.sunlightClose = Math.max(32, (s.factors.sunlightClose || 80) - 6);
      }
    });
    ds.updateMats({ dew: 1 });
    markDailyTask('visit_tree');
    try { ds.unlockAchievement?.('ach_tree_explorer'); } catch (_) {}
    playSfx('water');
    emitBurst(0.62, 0.56, voteKind === 'good' ? '🌞 迷雾散开啦 +1💧!' : '🗳️ 匿名打分 +1💧', '#fde047', 'sunlight');

    const voteLabel = voteKind === 'good' ? '🌞 真解决了' : voteKind === 'mid' ? '⛅ 解释得通' : '🌧️ 光打太极';
    ds.setLiveLog(`🗳️ 已匿名投出【${voteLabel}】，送你 💧早晨露水×1！大家的打分直接决定【心气信心分】高低。`);
    refreshAllMounted(true);
    return { ok: true, voteKind };
  }

  function claimSeasonMilestone() {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false };
    if ((st.seasonProgress || 0) < 100 || st.seasonClaimed) return { ok: false };

    ds.batch(s => {
      s.seasonClaimed = true;
    });
    ds.updateMats({ amber: 1 });
    ds.addPoints(60, 'season_reward');
    playSfx('pomodoro_done');
    emitBurst(0.50, 0.42, '🎁 全组攒满进度 +1💎 +60✨!', '#fde047', 'season');
    ds.setLiveLog('🎉 全组共同努力攒满 100% 进度！每人领到【💎紫水晶×1 + ✨60 积分】，外加周五免开会下午茶！');
    refreshAllMounted(true);
    return { ok: true };
  }

  function drinkDecoyAtLighthouse() {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false };
    if (st.astral) return { ok: true, alreadyAstral: true };

    let giftedByGrandpa = false;
    if ((st.potions || 0) <= 0) {
      st.potions = 1;
      giftedByGrandpa = true;
    }
    const res = ds.useDecoyPotion({
      snapToDesk: true,
      pose: '埋头敲键盘装忙中',
      durationSec: 120,
    });
    playSfx('astral');
    emitBurst(0.29, 0.58, '👻 假人坐回工位 · 你已隐身!', '#38bdf8', 'astral');
    if (giftedByGrandpa) {
      ds.setLiveLog(`🤫 守塔老爷爷塞给你一瓶应急【摸鱼替身药水】！假替身已坐回大厅【${st.deskCode}】敲键盘，这下没人知道你在灯塔啦！`);
    }
    refreshAllMounted(true);
    return res;
  }

  function sendAiLighthouseMessage(rawTextOpt, relayBpOpt, dimOpt) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false };

    const txt = String(rawTextOpt !== undefined ? rawTextOpt : uiSession.lhAiDraft).trim();
    if (!txt) {
      ds.setLiveLog('⚠️ 先选一个维度或跟守塔老爷爷说两句心里话吧～');
      return { ok: false, reason: 'empty' };
    }
    const relay = relayBpOpt !== undefined ? Boolean(relayBpOpt) : Boolean(uiSession.lhRelayBp);
    const activeDimMeta = resolveQualitativeDim(dimOpt || uiSession.lhDim || txt);
    const dim = activeDimMeta.id;
    const matchedRule = matchA1Compliance(txt);
    const washedSummary = rewriteWorkplaceFeedback(txt, dim);

    uiSession.lhAiDraft = '';
    uiSession.showLhFreeChat = true;
    recordQualitativeSubmission(dim);

    const nextCount = (st.secretElixirs || 0) + 1;
    const replyText = buildGrandpaWarmReply(txt, relay, nextCount, dim);

    ds.batch(s => {
      ensureMutableHrbpState(s);
      s.aiChat.push({ from: 'me', text: `[${activeDimMeta.label}] ${txt}` });
      s.secretElixirs = (s.secretElixirs || 0) + 1;
      s.aiChat.push({ from: 'npc', text: replyText });
      if (s.aiChat.length > 40) s.aiChat.splice(0, s.aiChat.length - 40);

      if (relay) {
        const newId = 'L-' + (110 + s.bpSecretInbox.length);
        s.bpSecretInbox.unshift({
          id: newId,
          dim,
          source: '老爷爷代捎话 · 刚刚',
          category: matchedRule ? `${activeDimMeta.label} · 🇸🇬 ${matchedRule.badge}` : `${activeDimMeta.label}（<7人小团队合并保护）`,
          summary: washedSummary,
          suggestion: matchedRule
            ? `涉及【${matchedRule.title}】，点右边按钮可直接核对新加坡规定并催办外包伙伴（${matchedRule.vendorTo}）。`
            : '请按 ≥7人母部门共性归因推进改善，严格保护不足7人小团队与个人隐私。',
          isCompliance: Boolean(matchedRule),
          a1Code: matchedRule ? matchedRule.code : null,
          handled: false,
        });
        if (s.bpSecretInbox.length > 30) s.bpSecretInbox.length = 30;
      }
    });

    markDailyTask('workshop_or_social');
    try { ds.unlockAchievement?.('ach_lighthouse_soul'); } catch (_) {}
    playSfx('astral');
    emitBurst(0.29, 0.56, '🔮 领到【悄悄话药水】×1!', '#c4b5fd', 'alchemy');
    ds.setLiveLog(`🔮 已按【${activeDimMeta.label}】倾诉并计入星光行动进度！守塔老爷爷送你 1 瓶【悄悄话药水】（包里现有 ${nextCount} 瓶）！`);
    refreshAllMounted(true);
    return { ok: true, dim, category: activeDimMeta.label, elixirCount: nextCount, matchedRule };
  }

  function resolveMyWhisperPeerId() {
    try {
      const livePid = global.OasisModules?.LiveCoop?.getMyPeerId?.();
      if (typeof livePid === 'string' && livePid.trim()) return livePid.trim();
    } catch (_) {}
    const st = getState();
    return String(st?.anonId || 'anon_local').trim();
  }

  async function postBpWhisperLive(payload) {
    if (!global.fetch || (global.location && global.location.protocol === 'file:')) return null;
    const lc = global.OasisModules && global.OasisModules.LiveCoop;
    if (lc && typeof lc.canUseBackendApi === 'function' && !lc.canUseBackendApi()) return null;
    const targetUrl = (lc && typeof lc.buildApiUrl === 'function')
      ? lc.buildApiUrl('/api/oasis/bp_whisper')
      : '/api/oasis/bp_whisper';
    try {
      const res = await global.fetch(targetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify(payload || {}),
      });
      if (!res.ok) return null;
      return await res.json();
    } catch (_) {
      return null;
    }
  }

  async function fetchBpEchoBoxLive(opts = {}) {
    if (!global.fetch || (global.location && global.location.protocol === 'file:')) return null;
    const lc = global.OasisModules && global.OasisModules.LiveCoop;
    if (lc && typeof lc.canUseBackendApi === 'function' && !lc.canUseBackendApi()) return null;
    if (uiSession.echoSyncing && !opts.force) return null;
    const peerId = resolveMyWhisperPeerId();
    const targetUrl = (lc && typeof lc.buildApiUrl === 'function')
      ? lc.buildApiUrl(`/api/oasis/bp_echo_box?peerId=${encodeURIComponent(peerId)}`)
      : `/api/oasis/bp_echo_box?peerId=${encodeURIComponent(peerId)}`;
    uiSession.echoSyncing = true;
    try {
      const res = await global.fetch(targetUrl, {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && data.ok && Array.isArray(data.whispers)) {
        uiSession.serverEchoWhispers = data.whispers;
        uiSession.lastEchoSyncAt = Date.now();
        const ds = getDS();
        const st = getState();
        const mergeIntoCardList = (arr) => {
          if (!Array.isArray(arr)) return;
          data.whispers.forEach(w => {
            if (!w || typeof w !== 'object') return;
            const code = String(w.ticketCode || w.id || '').trim();
            if (!code) return;
            const hit = arr.find(c => c && (String(c.ticketCode || c.id || '') === code || String(c.id || '') === String(w.id || '')));
            if (hit) {
              if (w.bpReply && String(w.bpReply).trim()) {
                hit.bpEchoReply = String(w.bpReply).trim();
                hit.repliedBy = String(w.repliedBy || 'HRBP');
                hit.handled = true;
              }
              if (w.status) hit.status = String(w.status);
            }
          });
        };
        mergeIntoCardList(uiSession.submittedFunnelCards);
        if (st && Array.isArray(st.rootCauseFunnelCards)) {
          mergeIntoCardList(st.rootCauseFunnelCards);
          try { ds?.saveNow?.(); } catch (_) {}
        }
        if (!opts.silentRender) refreshAllMounted(false);
        return data.whispers;
      }
    } catch (_) {
      return null;
    } finally {
      uiSession.echoSyncing = false;
    }
    return null;
  }

  function sendEmployeeLiveBpChat(rawTextOpt, dimOpt) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false };

    const txt = String(rawTextOpt !== undefined ? rawTextOpt : uiSession.lhBpDraft).trim();
    if (!txt) return { ok: false, reason: 'empty' };
    uiSession.lhBpDraft = '';

    const activeDimMeta = resolveQualitativeDim(dimOpt || uiSession.lhDim || txt);
    const dim = activeDimMeta.id;
    const matchedRule = matchA1Compliance(txt);
    const cleanText = scrubPiiPlainText(txt) || txt;
    const ticketCode = 'BP-' + Date.now().toString(36).toUpperCase().slice(-6);
    const peerId = resolveMyWhisperPeerId();

    recordQualitativeSubmission(dim);

    const newTicketCard = {
      id: ticketCode,
      ticketCode,
      kind: 'root_cause_funnel',
      isRootCauseFunnel: true,
      cardTitle: '💌 树洞匿名悄悄话',
      dimensionId: 'heart',
      qualDim: dim,
      dimensionPill: activeDimMeta.label,
      dimensionLabel: activeDimMeta.label,
      retentionState: 'stay_grow',
      retentionLabel: '💚 1对1匿名悄悄话',
      rootCauseSummary: cleanText,
      actionableProposal: '',
      createdAtSgt: '刚刚',
      handled: false,
      bpEchoReply: '',
    };
    uiSession.submittedFunnelCards.unshift(newTicketCard);
    if (uiSession.submittedFunnelCards.length > 20) uiSession.submittedFunnelCards.length = 20;

    ds.batch(s => {
      ensureMutableHrbpState(s);
      s.rootCauseFunnelCards.unshift(newTicketCard);
      if (s.rootCauseFunnelCards.length > 20) s.rootCauseFunnelCards.length = 20;
      s.bpChat.push({ from: 'me', text: `[#${ticketCode} · ${activeDimMeta.label}] ${cleanText}`, ts: '刚刚' });
      if (s.bpChat.length > 40) s.bpChat.splice(0, s.bpChat.length - 40);
      s.bpSecretInbox.unshift({
        id: ticketCode,
        dim,
        source: '树洞匿名悄悄话 · 刚刚',
        category: matchedRule ? `${activeDimMeta.label} · 🇸🇬 ${matchedRule.badge}` : `${activeDimMeta.label} · 匿名树洞`,
        summary: cleanText,
        suggestion: '同事已在匿名树洞留言（零工号零姓名 · <7人小团队自动向上合并保护），HRBP 可在后台直接回复至员工回音匣！',
        isCompliance: Boolean(matchedRule),
        a1Code: matchedRule ? matchedRule.code : null,
        handled: false,
      });
      if (s.bpSecretInbox.length > 30) s.bpSecretInbox.length = 30;
    });

    const activeDeptId = (typeof ds.getMyDeptId === 'function' && ds.getMyDeptId()) || st.myDeptId || 'dept_agent';
    postBpWhisperLive({
      peerId,
      deptId: activeDeptId,
      tag: activeDimMeta.label,
      text: cleanText,
      ticketCode,
    }).then(apiRes => {
      if (apiRes && apiRes.ok) {
        fetchBpEchoBoxLive({ force: true });
      }
    });

    markDailyTask('workshop_or_social');
    playSfx('water');
    ds.emit('hrbp:live_message', { direction: 'emp_to_bp', dim, text: cleanText, ticketCode });
    ds.setLiveLog(`📨 悄悄话（工单 #${ticketCode}）已 1对1 加密投递给真人 HRBP！BP 在管理后台回复后将直接显示在此回音匣中～`);
    refreshAllMounted(true);

    return { ok: true, dim, category: activeDimMeta.label, ticketCode };
  }

  function sendBpConsoleReply(replyTextOpt) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false };

    const txt = String(replyTextOpt !== undefined ? replyTextOpt : uiSession.bpReplyDraft).trim();
    if (!txt) return { ok: false, reason: 'empty' };
    uiSession.bpReplyDraft = '';

    const formatted = txt.startsWith('👩‍💼') ? txt : `👩‍💼【坐班 HR 回复】${txt}`;
    ds.batch(s => {
      ensureMutableHrbpState(s);
      s.bpLiveOnline = true;
      s.bpChat.push({ from: 'bp', text: formatted, ts: '刚刚' });
      if (s.bpChat.length > 40) s.bpChat.splice(0, s.bpChat.length - 40);
    });

    playSfx('water');
    ds.emit('hrbp:live_message', { direction: 'bp_to_emp', text: formatted });
    ds.setLiveLog('💬 你的回复已经实时传到灯塔小木屋聊天窗啦！');
    refreshAllMounted(true);
    return { ok: true };
  }

  function bookNextBpBlindSlot() {
    const ds = getDS();
    const token = '对暗号-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    uiSession.bookedSlotToken = token;
    if (ds) {
      ds.setLiveLog(`📅 已领到下次周三/周五 15:00 匿名聊天暗号：【${token}】（不用填工号）！`);
    }
    playSfx('coin');
    refreshAllMounted(true);
    return token;
  }

  function getCurrentEchoShellNote() {
    if (uiSession.currentEchoNote) return uiSession.currentEchoNote;
    const ymd = resolveSgtTodayYmd() || '2026-11-25';
    let sum = 0;
    for (let i = 0; i < ymd.length; i++) sum += ymd.charCodeAt(i);
    return ECHO_SHELL_NOTES[sum % ECHO_SHELL_NOTES.length] || ECHO_SHELL_NOTES[0];
  }

  // 🐚 海岬树洞暖心回音海螺：随机抽取治愈不端着的职场解压回音签（联动 claimDailyEchoShellBonus 每日首抽 +10✨ · 零留痕陪伴）
  function drawEchoShellNote(opts = {}) {
    const ds = getDS();
    const st = getState();
    const prevId = uiSession.currentEchoNote ? uiSession.currentEchoNote.id : '';

    let picked = null;
    if (opts && typeof opts.id === 'string') {
      picked = ECHO_SHELL_NOTES.find(n => n.id === opts.id) || null;
    } else if (opts && Number.isInteger(opts.index)) {
      picked = ECHO_SHELL_NOTES[((opts.index % ECHO_SHELL_NOTES.length) + ECHO_SHELL_NOTES.length) % ECHO_SHELL_NOTES.length];
    }
    if (!picked) {
      const pool = ECHO_SHELL_NOTES.filter(n => n.id !== prevId);
      picked = pool[Math.floor(Math.random() * pool.length)] || ECHO_SHELL_NOTES[0];
    }

    uiSession.currentEchoNote = picked;
    uiSession.echoShellDrawCount = (uiSession.echoShellDrawCount || 0) + 1;
    if (opts.switchMode !== false) {
      uiSession.lhViewMode = 'echo_shell';
      if (st) st.lhMode = 'echo_shell';
    }

    const todayKey = resolveSgtTodayYmd();
    let bonusAwarded = false;
    let pointsAdded = 0;

    if (ds && typeof ds.claimDailyEchoShellBonus === 'function') {
      const ptsBefore = Number(st?.points || 0);
      const claimRes = ds.claimDailyEchoShellBonus({ noteId: picked.id, title: picked.title, silent: true });
      const ptsAfter = Number(getState()?.points || 0);
      if (claimRes === true || (claimRes && claimRes.ok !== false && !claimRes.alreadyClaimed)) {
        pointsAdded = ptsAfter > ptsBefore ? (ptsAfter - ptsBefore) : 10;
        if (ptsAfter === ptsBefore && typeof ds.addPoints === 'function') {
          ds.addPoints(10, 'echo_shell');
        }
        bonusAwarded = true;
        uiSession.echoShellRewardDate = todayKey;
      }
    } else if (st?.dailyEchoShellDate !== todayKey && uiSession.echoShellRewardDate !== todayKey) {
      uiSession.echoShellRewardDate = todayKey;
      if (st) st.dailyEchoShellDate = todayKey;
      if (ds && typeof ds.addPoints === 'function') ds.addPoints(10, 'echo_shell');
      bonusAwarded = true;
      pointsAdded = 10;
    }

    markDailyTask('workshop_or_social');
    try { ds?.unlockAchievement?.('ach_lighthouse_soul'); } catch (_) {}
    playSfx('astral');
    ds?.emit?.('lighthouse:echoShellDrawn', { note: picked, bonusAwarded, pointsAdded, zeroTrace: true });

    const bonusTxt = bonusAwarded ? `（今日首听海螺奖励 +${pointsAdded}✨）` : '（今日海螺津贴已领过，随时免费换签听海风～）';
    const logMsg = `🐚 海螺回音签【${picked.icon} ${picked.title}】：${picked.text} ${bonusTxt}`;
    ds?.setLiveLog?.(logMsg);
    sayInDialogue(`「🐚 贴近海螺听一听——『${picked.title}』：${picked.text}」`);
    refreshAllMounted(true);

    const echoOut = {
      ok: true,
      note: picked,
      id: picked.id,
      title: picked.title,
      text: picked.text,
      tip: picked.tip,
      bonusAwarded,
      pointsAdded,
      alreadyClaimedToday: !bonusAwarded,
      zeroTrace: true,
    };
    Object.defineProperty(echoOut, 'toString', { value: () => `${picked.icon} ${picked.title}：${picked.text}`, enumerable: false });
    return echoOut;
  }

  function bridgeOnaSilo() {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false };
    if (st.siloBridged) return { ok: true, alreadyBridged: true };

    ds.batch(s => {
      ensureMutableHrbpState(s);
      s.siloBridged = true;
      s.factors.crossFlow = Math.min(100, (s.factors.crossFlow || 76) + 9);
      s.seasonProgress = Math.min(100, (s.seasonProgress || 0) + 6);
      s.bounties.unshift({
        id: 'b_ona_' + Date.now(),
        dept: '新加坡智能体组 × 跨国云原生基建组（双倍积分串门悬赏）',
        title: '【搭把手双倍奖】一起整理东南亚跨机房智能体超时自动兜底方案',
        reward: 60,
        solved: false,
        sampleReply: '已对齐新加坡与国内双机房毫秒级平滑降级模板，直接拿去用吧！',
      });
      if (s.bounties.length > 24) s.bounties.length = 24;
    });

    markDailyTask('workshop_or_social');
    playSfx('coin');
    emitBurst(0.44, 0.44, '🌉 串门悬赏已发出 (+9熟络度)!', '#34d399', 'ona_bridge');
    ds.setLiveLog('🌉 已给【新加坡智能体组 × 跨国云原生基建组】发了双倍积分串门悬赏，六大部门彻底热络互通啦！');
    refreshAllMounted(true);
    return { ok: true };
  }

  function getAnsweredSunlightItems() {
    const st = getState();
    return (Array.isArray(st?.sunlightItems) ? st.sunlightItems : []).filter(
      it => it && it.replied !== false && Boolean(String(it.mgrReply || '').trim())
    );
  }

  // 合并提取当前等待主管回信的临期事项（零状态写入突变，自动合并 core_state s3 与过滤已答复项）
  function getPendingSunlightItems() {
    const st = getState();
    const sunList = Array.isArray(st?.sunlightItems) ? st.sunlightItems : [];
    const answeredTopics = new Set(
      getAnsweredSunlightItems().map(it => String(it.topic || '').trim())
    );
    const resolvedIds = new Set(uiSession.resolvedPendingIds || []);

    const fromStatePending = sunList
      .filter(it => it && (it.replied === false || !String(it.mgrReply || '').trim() || it.pendingReply) && !resolvedIds.has(it.id))
      .map(it => ({
        id: it.id,
        clusterCount: Number(it.clusterCount || 5),
        daysLeft: Math.max(1, Number(it.daysLeft) || 3),
        topic: String(it.topic || '大家集中反映的流程卡点'),
        ownerRole: it.ownerRole || '相关团队主管',
        waitingTag: it.status || '等待主管回信中',
        suggestedPlan: it.suggestedPlan || (/文档|交接/.test(it.topic)
          ? '整理一份统一的新人交接共享总表置顶在团队IM群公告，以后改动只更新同一份链接'
          : '这周先拉齐排期给大伙一个明确解决时间点'),
      }));

    const seenTopics = new Set(fromStatePending.map(p => p.topic.trim()));
    const builtinPending = DEFAULT_PENDING_SUNLIGHT_ITEMS.filter(
      p => !resolvedIds.has(p.id) && !answeredTopics.has(p.topic.trim()) && !seenTopics.has(p.topic.trim())
    );

    return [...fromStatePending, ...builtinPending];
  }

  function buildGentleSunlightNudgeDraft(itemOrId) {
    const list = getPendingSunlightItems();
    const item = (typeof itemOrId === 'object' && itemOrId)
      ? itemOrId
      : (list.find(x => x.id === itemOrId) || DEFAULT_PENDING_SUNLIGHT_ITEMS.find(x => x.id === itemOrId) || DEFAULT_PENDING_SUNLIGHT_ITEMS[0]);
    const days = Math.max(1, Number(item.daysLeft) || 3);
    const count = Number(item.clusterCount || 5);
    const plan = item.suggestedPlan || '这周先拉齐排期给个明确时间点，哪怕暂时受限也会把原因讲清楚';
    return [
      `👋 嗨～打扰两分钟，跟你同步个咱们北门大树下大家集中提到的小建议：`,
      `📌 大家反映的事儿：${item.topic}（全程不记姓名工号，已有 ${count} 位同事有同感）`,
      `⏳ 温馨小提醒：距离咱们约定的 14 天阳光回信【还剩 ${days} 天到期】啦～`,
      `💡 省心回信参考（我先帮你拟了一句，你改几个字发我就行，我来帮你贴木牌）：`,
      `「收到大家反馈！我们已经排进计划：${plan}。欢迎大家随时监督体验～」`,
      `（注：哪怕目前受排期或资源限制暂时改不了也完全没关系，咱们坦诚把难处讲清楚，大家一样会投「⛅解释得通」，团队士气反而更稳！）`,
    ].join('\n');
  }

  function copyGentleSunlightNudge(itemId) {
    const ds = getDS();
    const list = getPendingSunlightItems();
    const item = list.find(x => x.id === itemId) || DEFAULT_PENDING_SUNLIGHT_ITEMS.find(x => x.id === itemId) || DEFAULT_PENDING_SUNLIGHT_ITEMS[0];
    const draft = buildGentleSunlightNudgeDraft(item);
    const todayKey = resolveSgtTodayYmd();
    let bonusMsg = '';
    if (uiSession.gentleNudgeRewardDate !== todayKey && ds && typeof ds.addPoints === 'function') {
      uiSession.gentleNudgeRewardDate = todayKey;
      ds.addPoints(10, 'biz_generator');
      bonusMsg = '（今日暖心跟进奖励 +10✨）';
    }
    uiSession.expandedNudgeId = item.id;
    markDailyTask('workshop_or_social');
    playSfx('coin');
    ds?.emit?.('sunlight:nudgeCopied', { id: item.id, daysLeft: item.daysLeft, topic: item.topic });
    safeCopy(draft, `💬 已复制【⏳ 还剩 ${item.daysLeft} 天到期】温柔催办话术，发团队IM跟主管聊一点不尴尬${bonusMsg}！`);
    refreshAllMounted(true);
    const nudgeOut = { ok: true, id: item.id, daysLeft: item.daysLeft, draft };
    Object.defineProperty(nudgeOut, 'toString', { value: () => draft, enumerable: false });
    return nudgeOut;
  }

  function prefillSunlightFromPending(itemId) {
    const ds = getDS();
    const list = getPendingSunlightItems();
    const item = list.find(x => x.id === itemId) || DEFAULT_PENDING_SUNLIGHT_ITEMS[0];
    if (!item) return false;
    uiSession.sunTopicDraft = item.topic;
    uiSession.sunReplyDraft = item.suggestedPlan || '';
    uiSession.prismTab = 'inbox';
    ds?.setLiveLog(`✍️ 已将【${item.topic}】填入下方回信框，确认后点一下就能贴回北门大树木牌！`);
    refreshAllMounted(true);
    return true;
  }

  function publishManagerSunlight(topicOpt, replyOpt) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false };

    const topic = String(topicOpt !== undefined ? topicOpt : uiSession.sunTopicDraft).trim();
    const reply = String(replyOpt !== undefined ? replyOpt : uiSession.sunReplyDraft).trim();
    if (!topic || !reply) {
      ds.setLiveLog('⚠️ 先把问题标题和老板答应的解决办法写上吧～');
      return { ok: false, reason: 'empty' };
    }

    DEFAULT_PENDING_SUNLIGHT_ITEMS.forEach(p => {
      if (p.topic.trim() === topic && !uiSession.resolvedPendingIds.includes(p.id)) {
        uiSession.resolvedPendingIds.push(p.id);
        if (uiSession.resolvedPendingIds.length > 30) uiSession.resolvedPendingIds.shift();
      }
    });

    ds.batch(s => {
      ensureMutableHrbpState(s);
      const existingPending = s.sunlightItems.find(
        it => it && (it.replied === false || !String(it.mgrReply || '').trim()) && String(it.topic || '').trim() === topic
      );
      if (existingPending) {
        existingPending.mgrReply = reply;
        existingPending.replied = true;
        existingPending.daysLeft = 0;
        existingPending.status = '刚贴出回信 · 14天内';
      } else {
        s.sunlightItems.unshift({
          id: 's_' + Date.now(),
          clusterCount: 6,
          topic,
          mgrReply: reply,
          status: '刚贴出回信 · 14天内',
          daysLeft: 0,
          replied: true,
          votes: { good: 1, mid: 0, bad: 0 },
          myVote: null,
        });
        if (s.sunlightItems.length > 24) s.sunlightItems.length = 24;
      }
      s.factors.sunlightClose = Math.min(100, (s.factors.sunlightClose || 80) + 10);
      if (s.treeMode === 'withered' || s.treeMode === 'foggy' || s.treeMode === 'composite') {
        s.treeMode = 'thriving';
      }
    });

    playSfx('water');
    emitBurst(0.44, 0.46, '☀️ 管理者整体回应已更新!', '#fde047', 'sunlight');
    ds.setLiveLog('☀️ 管理者整体回应已发布至部门世界树看板，世界树焕发绿意盎然！');
    refreshAllMounted(true);
    return { ok: true };
  }

  // =========================================================================
  // v21.0 灯塔三步 AI 寻因直通卡 & 世界树「+1 我也卡在这」公共共鸣墙核心动作
  // =========================================================================

  // 纯文本 7 层护隐清洗器：保留建设性流程描述，彻底抹净手机/邮箱/工位/证件/工号/人名/HTML标签
  function scrubPiiPlainText(rawText) {
    let txt = String(rawText ?? '').trim();
    if (!txt) return '';
    txt = txt
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]*>/g, '')
      .replace(/[<>]/g, '')
      .replace(/(?:(?:我的?|联系|个人|工作)?邮箱(?:号|地址)?(?:是|为)?[:：\s]*)?[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '')
      .replace(/(?:(?:我的?|新加坡|本地|国内|联系)?(?:手机|电话)号?码?(?:是|为)?[:：\s]*)?(?:(?:\+?86[-\s]?)?1[3-9]\d[-\s]?\d{4}[-\s]?\d{4}|(?:\+?65[-\s]?)?[689]\d{3}[-\s]?\d{4})\b/g, '')
      .replace(/(?:准证号?|证件号?)?[:：\s]*\b[STFGM]\d{7}[A-Z]\b/gi, '')
      .replace(/(?:我的?)?(?:工号|员工号|团队IM号?|微信号?|账号|ID|uid|emp_?id)[:：\s#]*[A-Za-z0-9_-]{2,}/gi, '')
      .replace(/(?:在|坐|回)?\s*\b[A-Za-z]-\d{1,3}\b\s*(?:号?\s*(?:工位|座位|桌))?上?/g, '')
      .replace(/@[A-Za-z0-9_\u4e00-\u9fa5]{1,16}/g, '相关方');
    const surnameTitleRe = new RegExp(`(?:欧阳|司马|上官|诸葛|[${CN_SURNAME_CLASS}])(?:经理|主管|总监|总|老板|组长|队长|老师|工|哥|姐|同学)`, 'g');
    txt = txt.replace(surnameTitleRe, '相关负责人');
    return txt.replace(/\s{2,}/g, ' ').replace(/^[，,、\s]+|[，,、\s]+$/g, '').trim();
  }

  // 强制执行 <7人 Pizza 小队向上并入 ≥7人母部门隐私保护（绝不单独穿透展示 <7人小团队）
  function resolveMergedParentDeptForPrivacy(hintInput) {
    const depts = getResolvedSixDepts();
    const byId = {};
    depts.forEach(d => { byId[d.id] = d; });

    const rawStr = typeof hintInput === 'string'
      ? hintInput
      : JSON.stringify(hintInput && typeof hintInput === 'object' ? {
          deptId: hintInput.mergedParentDeptId || hintInput.parentDeptId || hintInput.deptId || '',
          teamName: hintInput.teamName || hintInput.deptName || hintInput.mergedParentDeptName || '',
        } : {});

    let matchedParent = null;
    if (/pct_c_club|C\s*Club|dept_agent|智能体/i.test(rawStr)) matchedParent = byId.dept_agent;
    else if (/pct_mefree|MeFree|dept_growth|商业化|增长/i.test(rawStr)) matchedParent = byId.dept_growth;
    else if (/pct_voice_ime|纯语音|输入法|dept_multimodal|多模态/i.test(rawStr)) matchedParent = byId.dept_multimodal;
    else if (/dept_search|搜索架构/i.test(rawStr)) matchedParent = byId.dept_search;
    else if (/dept_sg_local|狮城本地/i.test(rawStr)) matchedParent = byId.dept_sg_local;
    else if (/dept_infra|云原生|基建/i.test(rawStr)) matchedParent = byId.dept_infra;

    if (!matchedParent) {
      const ds = getDS();
      const st = getState();
      let activeId = st?.activeWorkshopDeptId || st?.activeNeighborDeptId || '';
      try {
        const wd = ds?.getActiveWorkshopDept?.();
        if (wd && wd.id && byId[wd.id]) activeId = wd.id;
      } catch (_) {}
      matchedParent = byId[activeId] || byId.dept_agent || depts[0];
    }

    const headcount = Math.max(MIN_DISPLAY_TEAM_SIZE, Number(matchedParent.headcount) || 38);
    const mergeTail = matchedParent.hasMergedSmallTeam
      ? `🛡️已向上合并 <7人 Pizza 小队`
      : `🛡️≥${MIN_DISPLAY_TEAM_SIZE}人母部门聚合护隐`;
    return {
      id: matchedParent.id,
      flag: matchedParent.flag,
      deptName: matchedParent.deptName,
      headcount,
      displayBadge: `${matchedParent.flag} ${matchedParent.deptName}（${headcount}人 · ${mergeTail}）`,
    };
  }

  function getActivePizzaRolePerspective(roleIdOpt) {
    const ds = getDS();
    let roleInfo = null;
    try {
      roleInfo = ds && typeof ds.getPizzaRoleInfo === 'function'
        ? ds.getPizzaRoleInfo(roleIdOpt || uiSession.waterRoleId || undefined)
        : null;
    } catch (_) {}

    const rawRole = String(roleIdOpt || uiSession.waterRoleId || roleInfo?.roleId || roleInfo?.id || 'prod_builder').toLowerCase();
    let normalizedId = 'prod_builder';
    if (/biz/.test(rawRole)) normalizedId = 'biz_driver';
    else if (/arch/.test(rawRole)) normalizedId = 'architect';

    const activePerspective = WORLD_TREE_ROLE_PERSPECTIVES.find(p => p.id === normalizedId) || WORLD_TREE_ROLE_PERSPECTIVES[2];
    const badgeShort = formatGrowthBadgeMeta(roleInfo?.growthBadge || roleInfo?.maturityLevel || 'artisan').short;
    const currentRoleLabel = roleInfo
      ? `${roleInfo.icon || activePerspective.icon} ${roleInfo.shortZh || 'ProdBuilder'} · ${badgeShort}`
      : `${activePerspective.icon} ${activePerspective.shortTag.replace(/^[^\s]+\s*/, '')}`;

    return {
      roleInfo,
      currentRoleId: normalizedId,
      currentRoleLabel,
      activePerspective,
      perspectives: WORLD_TREE_ROLE_PERSPECTIVES,
    };
  }

  function getResolvedTreeBottleneckWall() {
    const ds = getDS();
    const st = getState();
    let fromDs = [];
    try {
      if (ds && typeof ds.getTreeBottleneckWall === 'function') {
        const res = ds.getTreeBottleneckWall();
        if (Array.isArray(res)) fromDs = res;
      } else if (Array.isArray(st?.treeBottlenecks)) {
        fromDs = st.treeBottlenecks;
      } else if (Array.isArray(st?.treeBottleneckWall)) {
        fromDs = st.treeBottleneckWall;
      }
    } catch (_) {}

    const hasStateWall = fromDs.length > 0;
    const baseSource = hasStateWall ? fromDs : DEFAULT_TREE_BOTTLENECK_WALL;
    const seenIds = new Set(baseSource.map(x => x && x.id).filter(Boolean));
    const extraUser = asArray(uiSession.userCreatedBottlenecks).filter(x => x && x.id && !seenIds.has(x.id));
    const combined = [...extraUser, ...baseSource];

    return combined.filter(Boolean).map((raw, idx) => {
      const id = String(raw.id || ('bn_' + (idx + 1)));
      const rawVotes = Math.max(
        0,
        safeNum(raw.resonances ?? raw.votes ?? raw.resonanceCount ?? raw.upvotes ?? raw.count ?? raw.supporters, 4)
      );
      const localDelta = (hasStateWall && seenIds.has(id))
        ? 0
        : Math.max(0, safeNum(uiSession.localBottleneckVoteDeltas[id], 0));
      const votes = rawVotes + localDelta;
      const targetVotes = Math.max(BOTTLENECK_RESONANCE_TARGET, safeNum(raw.targetVotes ?? raw.threshold, BOTTLENECK_RESONANCE_TARGET));
      const isPromoted = votes >= targetVotes || Boolean(
        raw.escalatedToSunlight || raw.promoted || raw.promotedToSunlight || raw.isSunlightPromoted || raw.status === 'promoted'
      );
      const upvoted = Boolean(raw.upvoted || raw.myUpvote || raw.voted || uiSession.localUpvotedBottleneckIds[id]);
      const pct = Math.min(100, Math.round((votes / targetVotes) * 100));

      return {
        id,
        processTag: String(raw.processTag || raw.category || raw.tag || raw.stageTag || '🔄 公共协作流程卡点'),
        roleTag: String(raw.roleTag || raw.authorTag || raw.roleLabel || raw.perspective || '🚀 对事不对人'),
        deptScope: String(raw.deptScope || '🛡️ ≥7人母部门聚合（对事不对人）'),
        description: scrubPiiPlainText(raw.description || raw.text || raw.summary || raw.content || raw.title || raw.topic || ''),
        votes,
        resonances: votes,
        targetVotes,
        progressLabel: `${votes} / ${targetVotes} 人共鸣`,
        pct,
        isPromoted,
        escalatedToSunlight: isPromoted,
        statusBadge: isPromoted ? '🔥 已满7票·直推主管14天阳光回信' : '🌱 收集共鸣中',
        upvoted,
      };
    });
  }

  function upvoteTreeBottleneckCard(cardId) {
    const ds = getDS();
    const st = getState();
    const wallBefore = getResolvedTreeBottleneckWall();
    const targetBefore = wallBefore.find(c => c.id === cardId);
    if (!targetBefore) return { ok: false, reason: 'not_found' };

    if (targetBefore.upvoted) {
      const dupMsg = '👍 这条公共环节卡点你已经点过「+1 我也卡在这」共鸣啦！';
      ds?.setLiveLog?.(dupMsg);
      refreshAllMounted(true);
      return { ok: false, reason: 'already_upvoted', card: targetBefore, message: dupMsg };
    }

    const ptsBefore = Number(st?.points || 0);
    let handledByStateMethod = false;
    let dsRes = null;

    if (ds && typeof ds.upvoteTreeBottleneck === 'function') {
      try {
        dsRes = ds.upvoteTreeBottleneck(cardId);
        if (dsRes && dsRes.ok === false && dsRes.reason === 'already_upvoted') {
          uiSession.localUpvotedBottleneckIds[cardId] = true;
          refreshAllMounted(true);
          return dsRes;
        }
        if (dsRes === true || (dsRes && dsRes.ok !== false)) {
          const stateWallNow = typeof ds.getTreeBottleneckWall === 'function' ? asArray(ds.getTreeBottleneckWall()) : [];
          handledByStateMethod = stateWallNow.some(x => x && x.id === cardId);
        }
      } catch (_) {}
    }

    if (!handledByStateMethod) {
      const usrItem = asArray(uiSession.userCreatedBottlenecks).find(x => x && x.id === cardId);
      if (usrItem) {
        usrItem.votes = Math.max(1, safeNum(usrItem.votes, 1)) + 1;
        usrItem.upvoted = true;
      } else {
        uiSession.localBottleneckVoteDeltas[cardId] = Math.max(0, safeNum(uiSession.localBottleneckVoteDeltas[cardId], 0)) + 1;
      }
      recordQualitativeSubmission('morale');
      const ptsAfterFallback = Number(getState()?.points || 0);
      if (ds && typeof ds.addPoints === 'function' && (ptsAfterFallback - ptsBefore) < 10) {
        ds.addPoints(10 - Math.max(0, ptsAfterFallback - ptsBefore), 'tree_bottleneck_upvote');
      }
    }

    uiSession.localUpvotedBottleneckIds[cardId] = true;

    const wallAfter = getResolvedTreeBottleneckWall();
    const updatedCard = wallAfter.find(c => c.id === cardId) || targetBefore;

    // 满 7 票共鸣自动直推主管 14 天阳光回信待办队列（不重复入队）
    if (updatedCard.isPromoted && ds && st) {
      const promotedTopic = `【${updatedCard.processTag}】${updatedCard.description.slice(0, 38)}${updatedCard.description.length > 38 ? '…' : ''}`;
      ds.batch(s => {
        ensureMutableHrbpState(s);
        const alreadyInSun = s.sunlightItems.some(it => it && (it.bottleneckId === cardId || String(it.topic || '').includes(updatedCard.description.slice(0, 16))));
        if (!alreadyInSun) {
          s.sunlightItems.unshift({
            id: 's_bn_' + cardId,
            bottleneckId: cardId,
            clusterCount: updatedCard.votes,
            daysLeft: 14,
            replied: false,
            pendingReply: true,
            topic: promotedTopic,
            ownerRole: '对应流程负责人',
            status: '🔥 满7人共鸣直推 · 14天回信计时中',
            suggestedPlan: '已收到公共环节满7人共鸣卡点，本周例会对齐具体优化时间表并在木牌公示',
            mgrReply: '',
            votes: { good: 0, mid: 0, bad: 0 },
          });
          if (s.sunlightItems.length > 24) s.sunlightItems.length = 24;
        }
        s.seasonProgress = Math.min(100, (s.seasonProgress || 0) + 4);
      });
    }

    markDailyTask('visit_tree');
    playSfx('coin');
    if (!handledByStateMethod) {
      emitBurst(
        0.52,
        0.50,
        updatedCard.isPromoted ? '🔥 满7票直推14天阳光回信 (+10✨)!' : `👍 +1 共鸣 (${updatedCard.votes}/7 · +10✨)`,
        updatedCard.isPromoted ? '#fbbf24' : '#34d399',
        'bottleneck_upvote'
      );
      const logMsg = updatedCard.isPromoted
        ? `🔥【${updatedCard.processTag}】已集满 ${updatedCard.votes}/7 人共鸣，自动直推主管 14 天阳光回信清单！奖励 +10✨`
        : `👍 已为【${updatedCard.processTag}】点亮「+1 我也卡在这」（当前 ${updatedCard.votes}/7 人共鸣，对事不对人）！奖励 +10✨`;
      ds?.setLiveLog?.(logMsg);
      ds?.emit?.('sanctuary:bottleneckUpvoted', { id: cardId, votes: updatedCard.votes, resonances: updatedCard.votes, isPromoted: updatedCard.isPromoted });
    }
    refreshAllMounted(true);
    return {
      ok: true,
      id: cardId,
      votes: updatedCard.votes,
      resonances: updatedCard.votes,
      isPromoted: updatedCard.isPromoted,
      escalatedToSunlight: updatedCard.isPromoted,
      card: updatedCard,
    };
  }

  function localGuideRootCauseFallback(payload) {
    const dimMeta = FUNNEL_DIM_PILLS.find(d => d.id === payload.dimensionId) || FUNNEL_DIM_PILLS[2];
    const retMeta = FUNNEL_RETENTION_CHECKS.find(r => r.id === payload.retentionState) || FUNNEL_RETENTION_CHECKS[0];
    const s1 = scrubPiiPlainText(payload.step1Bottleneck) || FUNNEL_STEP1_CHIPS[0];
    const s3 = scrubPiiPlainText(payload.step3ActionWish) || FUNNEL_STEP3_CHIPS[0];
    return {
      ok: true,
      source: 'oasis-local-fallback',
      cardTitle: '🔍 灯塔三步寻因 · 匿名真问题直通卡',
      dimensionLabel: dimMeta.fullLabel,
      retentionLabel: retMeta.label,
      rootCauseSummary: `核心卡点环节：${s1.slice(0, 84)}`,
      actionableProposal: `期望落地动作：${s3.slice(0, 92)}`,
      warmGrandpaReply: '守塔老爷爷轻轻把你的三步心声封进暖光琥珀瓶：「辛苦啦孩子，不是你一个人在扛。这张寻因卡已 1v1 加密直达真人 HRBP（不足 7 人小队自动向上合并护隐，绝不公开贴墙），72 小时内必有温和回音。」',
      privacyNote: FUNNEL_PRIVACY_SEAL,
    };
  }

  async function submitRootCauseFunnel(overrideOpts = {}) {
    const ds = getDS();
    if (uiSession.funnelSubmitting) return { ok: false, reason: 'submitting' };

    const dimMeta = FUNNEL_DIM_PILLS.find(
      d => d.id === (overrideOpts.dimensionId || uiSession.funnelDimId) || d.qualDim === overrideOpts.dimensionId
    ) || FUNNEL_DIM_PILLS[2];
    const retMeta = FUNNEL_RETENTION_CHECKS.find(
      r => r.id === (overrideOpts.retentionState || uiSession.funnelRetentionId)
    ) || FUNNEL_RETENTION_CHECKS[0];

    const step1Extra = scrubPiiPlainText(
      overrideOpts.step1Bottleneck !== undefined ? overrideOpts.step1Bottleneck : uiSession.funnelStep1Text
    );
    const step1Chip = String(uiSession.funnelStep1Chip || FUNNEL_STEP1_CHIPS[0]).trim();
    const step1Bottleneck = overrideOpts.step1Bottleneck !== undefined
      ? (step1Extra || step1Chip)
      : (step1Extra ? `${step1Chip}；补充：${step1Extra}` : step1Chip);

    const step2ImpactAndRetention = overrideOpts.step2ImpactAndRetention !== undefined
      ? scrubPiiPlainText(overrideOpts.step2ImpactAndRetention)
      : `影响维度：${dimMeta.label} ｜ 当前协作诉求：${retMeta.label}`;

    const step3Extra = scrubPiiPlainText(
      overrideOpts.step3ActionWish !== undefined ? overrideOpts.step3ActionWish : uiSession.funnelStep3Text
    );
    const step3Chip = String(uiSession.funnelStep3Chip || FUNNEL_STEP3_CHIPS[0]).trim();
    const step3ActionWish = overrideOpts.step3ActionWish !== undefined
      ? (step3Extra || step3Chip)
      : (step3Extra ? `${step3Chip}；补充：${step3Extra}` : step3Chip);

    const reqPayload = {
      dimensionId: dimMeta.id,
      retentionState: retMeta.id,
      step1Bottleneck,
      step2ImpactAndRetention,
      step3ActionWish,
    };

    const epochAtStart = resetEpoch;
    uiSession.funnelSubmitting = true;
    uiSession.lhDim = dimMeta.qualDim;
    refreshAllMounted(true);

    let aiRes = null;
    try {
      if (global.DioramaAI && typeof global.DioramaAI.guideRootCauseStep === 'function') {
        aiRes = await global.DioramaAI.guideRootCauseStep(reqPayload);
      }
    } catch (_) {
      aiRes = null;
    }
    if (!aiRes || typeof aiRes !== 'object') {
      aiRes = localGuideRootCauseFallback(reqPayload);
    }

    if (epochAtStart !== resetEpoch) {
      uiSession.funnelSubmitting = false;
      return { ok: false, reason: 'reset' };
    }

    const parentDept = resolveMergedParentDeptForPrivacy(overrideOpts);
    let cardId = 'RC-' + Date.now().toString(36).toUpperCase().slice(-6);
    const aiCard = {
      id: cardId,
      kind: 'root_cause_funnel',
      isRootCauseFunnel: true,
      cardTitle: '🔍 灯塔三步寻因直通卡',
      dimensionId: dimMeta.id,
      qualDim: dimMeta.qualDim,
      dimensionPill: dimMeta.label,
      dimensionLabel: String(aiRes.dimensionLabel || dimMeta.fullLabel),
      retentionState: retMeta.id,
      retentionLabel: retMeta.label,
      step1Bottleneck,
      step2ImpactAndRetention,
      step3ActionWish,
      rootCauseSummary: scrubPiiPlainText(aiRes.rootCauseSummary || `核心卡点环节：${step1Bottleneck}`),
      actionableProposal: scrubPiiPlainText(aiRes.actionableProposal || `期望落地动作：${step3ActionWish}`),
      warmGrandpaReply: String(
        aiRes.warmGrandpaReply
        || '守塔老爷爷轻轻把你的三步心声封进暖光琥珀瓶：「辛苦啦孩子，不是你一个人在扛。这张寻因卡已 1v1 加密直达真人 HRBP（不足 7 人小队自动向上合并护隐，绝不公开贴墙），72 小时内必有温和回音。」'
      ),
      privacySeal: FUNNEL_PRIVACY_SEAL,
      privacyNote: FUNNEL_PRIVACY_SEAL,
      mergedParentDeptId: parentDept.id,
      mergedParentDeptName: parentDept.displayBadge,
      sourceEngine: String(aiRes.source || 'oasis-domain-engine'),
      createdAtSgt: '刚刚',
      handled: false,
    };

    const curStBefore = getState();
    const ptsBefore = Number(curStBefore?.points || 0);
    const elixirsBefore = Number(curStBefore?.secretElixirs || 0);
    let climateBefore = 0;
    try { climateBefore = safeNum(ds?.getClimateActionSummary?.()?.coreTargetActions, 0); } catch (_) {}

    let stateHandled = false;
    let subRes = null;
    try {
      if (ds && typeof ds.submitRootCauseFunnelCard === 'function') {
        subRes = ds.submitRootCauseFunnelCard(aiCard);
        stateHandled = Boolean(subRes === true || (subRes && subRes.ok !== false));
        if (subRes && subRes.card && subRes.card.id) {
          cardId = String(subRes.card.id);
          aiCard.id = cardId;
          if (subRes.card.createdAt) aiCard.createdAtSgt = String(subRes.card.createdAt);
        }
      }
    } catch (_) {
      stateHandled = false;
    }

    const curStAfter = getState();
    const ptsAfter = Number(curStAfter?.points || 0);
    let climateAfter = climateBefore;
    try { climateAfter = safeNum(ds?.getClimateActionSummary?.()?.coreTargetActions, climateBefore); } catch (_) {}

    if (!stateHandled || climateAfter <= climateBefore) {
      recordQualitativeSubmission(dimMeta.qualDim);
    } else {
      uiSession.qualitativeSessionCounts[dimMeta.qualDim] = (uiSession.qualitativeSessionCounts[dimMeta.qualDim] || 0) + 1;
    }

    if (!stateHandled && ds && typeof ds.addPoints === 'function' && (ptsAfter - ptsBefore) < 35) {
      ds.addPoints(35 - Math.max(0, ptsAfter - ptsBefore), 'lighthouse_root_cause_funnel');
    }

    if (ds && curStAfter) {
      ds.batch(s => {
        ensureMutableHrbpState(s);
        if ((Number(s.secretElixirs) || 0) <= elixirsBefore) {
          s.secretElixirs = elixirsBefore + 1;
        }
        const alreadyInFunnelArr = s.rootCauseFunnelCards.some(x => x && x.id === aiCard.id);
        if (!alreadyInFunnelArr) {
          s.rootCauseFunnelCards.unshift(aiCard);
          if (s.rootCauseFunnelCards.length > 20) s.rootCauseFunnelCards.length = 20;
        }
        const existingInbox = s.bpSecretInbox.find(x => x && (x.id === aiCard.id || x.funnelCardId === aiCard.id));
        if (existingInbox) {
          existingInbox.isRootCauseFunnel = true;
          existingInbox.mergedParentDeptId = parentDept.id;
          existingInbox.mergedParentDeptName = parentDept.displayBadge;
          existingInbox.privacySeal = FUNNEL_PRIVACY_SEAL;
          existingInbox.funnelCard = aiCard;
        } else {
          s.bpSecretInbox.unshift({
            id: aiCard.id,
            funnelCardId: aiCard.id,
            kind: 'root_cause_funnel',
            isRootCauseFunnel: true,
            dim: dimMeta.qualDim,
            source: '灯塔三步寻因直通卡 · 刚刚',
            category: `🔍 灯塔三步寻因直通卡 · ${dimMeta.label}（${parentDept.displayBadge}）`,
            summary: `① ${aiCard.rootCauseSummary} ｜ ② ${aiCard.retentionLabel} ｜ ③ ${aiCard.actionableProposal}`,
            suggestion: `${FUNNEL_PRIVACY_SEAL} · 请 HRBP 72h 内温和跟进闭环。`,
            mergedParentDeptId: parentDept.id,
            mergedParentDeptName: parentDept.displayBadge,
            privacySeal: FUNNEL_PRIVACY_SEAL,
            funnelCard: aiCard,
            isCompliance: Boolean(matchA1Compliance(step1Bottleneck + ' ' + step3ActionWish)),
            a1Code: matchA1Compliance(step1Bottleneck + ' ' + step3ActionWish)?.code || null,
            handled: false,
          });
          if (s.bpSecretInbox.length > 30) s.bpSecretInbox.length = 30;
        }
        s.aiChat.push({
          from: 'npc',
          text: `🕯️【《三步寻因直通卡》已封入暖光琥珀瓶】${aiCard.warmGrandpaReply}（已赠 +35✨ + 🔮悄悄话药水×1）`,
        });
        if (s.aiChat.length > 40) s.aiChat.splice(0, s.aiChat.length - 40);
      });
    }

    uiSession.lastFunnelCard = aiCard;
    uiSession.funnelStorySource = 'submitted';
    uiSession.submittedFunnelCards.unshift(aiCard);
    if (uiSession.submittedFunnelCards.length > 20) uiSession.submittedFunnelCards.length = 20;
    uiSession.funnelStep1Text = '';
    uiSession.funnelStep3Text = '';
    uiSession.funnelSubmitting = false;

    const whisperPeerId = resolveMyWhisperPeerId();
    const whisperTag = step1Chip || dimMeta.label;
    const whisperText = step3ActionWish
      ? `${step1Bottleneck} ｜ 期望改进：${step3ActionWish}`
      : step1Bottleneck;
    aiCard.ticketCode = aiCard.id;
    const whisperDeptId = (typeof ds?.getMyDeptId === 'function' && ds.getMyDeptId()) || getState()?.myDeptId || parentDept?.id || 'dept_agent';
    postBpWhisperLive({
      peerId: whisperPeerId,
      deptId: whisperDeptId,
      tag: whisperTag,
      text: whisperText,
      ticketCode: aiCard.id,
    }).then(apiRes => {
      if (apiRes && apiRes.ok) {
        fetchBpEchoBoxLive({ force: true });
      }
    });

    markDailyTask('workshop_or_social');
    try { ds?.unlockAchievement?.('ach_lighthouse_soul'); } catch (_) {}
    playSfx('astral');
    if (!stateHandled) {
      emitBurst(0.29, 0.54, '🕯️ 寻因直通卡已凝练 +35✨ +1🔮!', '#fbbf24', 'rootcause_funnel');
      ds?.setLiveLog?.(`🕯️ 守塔老爷爷已凝练《三步寻因直通卡》（${FUNNEL_PRIVACY_SEAL}），送你 +35✨ 与 🔮悄悄话药水×1！`);
    }
    ds?.emit?.('lighthouse:funnelSubmitted', { card: aiCard });
    refreshAllMounted(true);
    return aiCard;
  }

  // 读取 HRBP 棱镜后台匿名《🔍 灯塔三步寻因直通卡》列表（强制 <7人 Pizza 小队向上合并至 ≥7人母部门）
  function getAnonymizedFunnelCardsForBp() {
    const ds = getDS();
    const st = getState();
    const rawFromDs = (ds && typeof ds.getRootCauseFunnelCards === 'function')
      ? asArray(ds.getRootCauseFunnelCards())
      : [];
    const rawFromSt = asArray(st?.rootCauseFunnelCards);
    const rawFromInbox = asArray(st?.bpSecretInbox)
      .filter(it => it && (it.isRootCauseFunnel || it.kind === 'root_cause_funnel' || it.funnelCard))
      .map(it => Object.assign({}, it.funnelCard || it, { handled: Boolean(it.handled || it.funnelCard?.handled) }));

    const mergedRaw = [
      ...asArray(uiSession.submittedFunnelCards),
      ...rawFromDs,
      ...rawFromSt,
      ...rawFromInbox,
      ...DEFAULT_FUNNEL_INBOX_SAMPLE,
    ];

    const seen = new Set();
    const out = [];
    mergedRaw.forEach(item => {
      if (!item || typeof item !== 'object') return;
      const id = String(item.id || '');
      if (!id || seen.has(id)) return;
      seen.add(id);

      const parentDept = resolveMergedParentDeptForPrivacy(item);
      const inboxMatch = asArray(st?.bpSecretInbox).find(x => x && x.id === id);
      const handled = Boolean(item.handled || inboxMatch?.handled);

      out.push({
        id,
        cardTitle: String(item.cardTitle || '💌 围炉匿名悄悄话'),
        dimensionLabel: String(item.dimensionPill || item.dimensionLabel || '☀️ 方向与安全感').replace(/\s*\(-?\d+(?:\.\d+)?%\)/g, ''),
        retentionLabel: String(item.retentionLabel || '💚 安心在现团队深耕，只盼疏通堵点'),
        rootCauseSummary: scrubPiiPlainText(item.rootCauseSummary || item.step1Bottleneck || item.summary || ''),
        actionableProposal: scrubPiiPlainText(item.actionableProposal || item.step3ActionWish || ''),
        mergedParentDeptId: parentDept.id,
        mergedParentDeptName: parentDept.displayBadge,
        privacySeal: FUNNEL_PRIVACY_SEAL,
        createdAtSgt: String(item.createdAtSgt || '近期'),
        handled,
        bpEchoReply: String(item.bpEchoReply || inboxMatch?.bpEchoReply || ''),
      });
    });
    return out;
  }

  function pourBpWarmEchoPotion(inboxId) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false };

    const card = getAnonymizedFunnelCardsForBp().find(c => c.id === inboxId);
    const plainItem = asArray(st.bpSecretInbox).find(x => x && x.id === inboxId);
    const topicHint = card
      ? card.rootCauseSummary.replace(/^(?:核心卡点环节|心累的事)[:：]\s*/, '').slice(0, 32)
      : (plainItem ? String(plainItem.category || '你的匿名留言').slice(0, 28) : '你的悄悄话');

    const warmReply = `👩‍💼【HRBP 暖心回音药水 · #${inboxId}】收到你关于「${topicHint}」的真实感受啦！全程不记姓名工号、不足7人小队已合并保护，我已把这项卡点排入本周跟进清单推进疏通，有进展第一时间在回音匣同步你，别自己硬扛哈～`;

    ds.batch(s => {
      ensureMutableHrbpState(s);
      const ib = s.bpSecretInbox.find(x => x && x.id === inboxId);
      if (ib) {
        ib.handled = true;
        ib.bpEchoReply = warmReply;
        if (ib.funnelCard) {
          ib.funnelCard.handled = true;
          ib.funnelCard.bpEchoReply = warmReply;
        }
      }
      const fc = s.rootCauseFunnelCards.find(x => x && x.id === inboxId);
      if (fc) {
        fc.handled = true;
        fc.bpEchoReply = warmReply;
      }
      const sItem = asArray(uiSession.submittedFunnelCards).find(x => x && x.id === inboxId);
      if (sItem) {
        sItem.handled = true;
        sItem.bpEchoReply = warmReply;
      }
      if (!ib && !fc) {
        const dSample = DEFAULT_FUNNEL_INBOX_SAMPLE.find(x => x && x.id === inboxId);
        if (dSample) {
          s.bpSecretInbox.unshift(Object.assign({}, dSample, {
            handled: true,
            bpEchoReply: warmReply,
          }));
        }
      }
      s.bpChat.push({ from: 'bp', text: warmReply, ts: '刚刚' });
      if (s.bpChat.length > 40) s.bpChat.splice(0, s.bpChat.length - 40);
    });

    playSfx('water');
    emitBurst(0.45, 0.48, '💧 BP 暖心回音药水已送达!', '#34d399', 'bp_echo_potion');
    ds.setLiveLog(`💧 已为 #${inboxId} 浇灌「BP 暖心回音药水」，温暖回信已悄悄送入员工的【📬 我的匿名回音匣】！`);
    refreshAllMounted(true);
    return { ok: true, id: inboxId, reply: warmReply };
  }

  function prefillSunlightFromFunnel(cardId) {
    const ds = getDS();
    const card = getAnonymizedFunnelCardsForBp().find(c => c.id === cardId);
    if (!card) return false;
    const cleanCause = card.rootCauseSummary.replace(/^(?:核心卡点环节|心累的事)[:：]\s*/, '');
    const cleanAct = card.actionableProposal.replace(/^(?:期望落地动作|真实感受)[:：]\s*/, '');
    uiSession.sunTopicDraft = `【共性流程疏通】${cleanCause.slice(0, 36)}`;
    uiSession.sunReplyDraft = cleanAct || '本周例会拉齐改进排期并在木牌同步明确落地节点';
    uiSession.prismTab = 'inbox';
    ds?.setLiveLog?.('✍️ 已将共性流程建议脱敏填入北门大树回信木牌草稿框（零个人痕迹）！');
    refreshAllMounted(true);
    return true;
  }

  function markInboxHandled(inboxId) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return false;
    let touched = false;
    const item = asArray(st.bpSecretInbox).find(x => x && x.id === inboxId);
    if (item) {
      item.handled = true;
      if (item.funnelCard) item.funnelCard.handled = true;
      touched = true;
    }
    const fItem = asArray(st.rootCauseFunnelCards).find(x => x && x.id === inboxId);
    if (fItem) {
      fItem.handled = true;
      touched = true;
    }
    const sItem = asArray(uiSession.submittedFunnelCards).find(x => x && x.id === inboxId);
    if (sItem) {
      sItem.handled = true;
      touched = true;
    }
    const dItem = DEFAULT_FUNNEL_INBOX_SAMPLE.find(x => x && x.id === inboxId);
    if (dItem && !touched) {
      st.bpSecretInbox.unshift(Object.assign({}, dItem, {
        category: `🔍 灯塔三步寻因直通卡 · ${dItem.dimensionLabel}`,
        summary: `${dItem.rootCauseSummary} ｜ ${dItem.actionableProposal}`,
        handled: true,
      }));
      touched = true;
    }
    if (!touched) return false;
    ds.setLiveLog(`✅ 匿名事项 #${inboxId} 已温和跟进办妥！`);
    refreshAllMounted(true);
    return true;
  }

  function inspectInboxA1Rule(inboxId) {
    const st = getState();
    if (!st) return null;
    const item = asArray(st.bpSecretInbox).find(x => x && x.id === inboxId);
    const rule = (item && item.a1Code && getA1RuleByCode(item.a1Code))
      || matchA1Compliance((item?.category || '') + ' ' + (item?.summary || ''))
      || A1_RULES[0];
    st.a1InspectCard = rule;
    uiSession.selectedA1Code = rule.code;
    uiSession.prismTab = 'a1';
    refreshAllMounted(true);
    return rule;
  }

  function copyOnePageReportText() {
    const ds = getDS();
    const digest = generateOnePageChatDigest();
    const todayKey = resolveSgtTodayYmd();
    let bonusMsg = '';
    if (uiSession.onePageCopyRewardDate !== todayKey && ds && typeof ds.addPoints === 'function') {
      uiSession.onePageCopyRewardDate = todayKey;
      ds.addPoints(10, 'biz_generator');
      bonusMsg = '（今日首次整理周报 +10✨）';
    }
    markDailyTask('workshop_or_social');
    playSfx('coin');
    emitBurst(0.45, 0.44, '📋 一页纸周报已复制!', '#34d399', 'hrbp_onepage');
    safeCopy(digest, `✅ 已复制整篇一页纸周报全文，不用下载文件，直接贴进团队IM群就行啦${bonusMsg}！`);
    refreshAllMounted(true);
    return digest;
  }

  function downloadExecutiveHtmlReport() {
    const ds = getDS();
    const html = generateExecutiveHtmlReport();
    const todayKey = resolveSgtTodayYmd();
    let bonusMsg = '';
    if (uiSession.execHtmlRewardDate !== todayKey && ds && typeof ds.addPoints === 'function') {
      uiSession.execHtmlRewardDate = todayKey;
      ds.addPoints(10, 'biz_generator');
      bonusMsg = '（今日首导高管简报 +10✨）';
    }
    triggerFileDownload('绿洲世界树_周三高管一页纸视觉简报.html', html, 'text/html;charset=utf-8');
    markDailyTask('workshop_or_social');
    playSfx('coin');
    ds?.emit?.('hrbp:execHtmlExported', { length: html.length });
    uiSession.copyBannerMsg = `🖼️ 已下载《高管图形简报.html》单文件离线直开${bonusMsg}！`;
    ds?.setLiveLog(uiSession.copyBannerMsg);
    refreshAllMounted(true);
    return html;
  }

  function exportMarkdownReport() {
    const ds = getDS();
    const md = generateWeeklyMarkdownReport();
    safeCopy(md, '📄 已下载《周三例会团队状态周报.md》并复制到剪贴板！');
    triggerFileDownload('周三例会_绿洲世界树团队状态周报.md', md, 'text/markdown;charset=utf-8');
    uiSession.exportViewMode = 'markdown';
    uiSession.reportPreviewKind = 'md';
    uiSession.reportPreviewText = md;
    if (ds) ds.setLiveLog('📄 已导出周三过会 `.md` 周报（含六大署名部门对比，顺手复制进剪贴板啦）！');
    refreshAllMounted(true);
    return md;
  }

  function exportCsvLedger() {
    const ds = getDS();
    const csv = generateCsvLedger();
    triggerFileDownload('绿洲世界树_六大部门健康汇总表.csv', csv, 'text/csv;charset=utf-8');
    uiSession.exportViewMode = 'csv';
    uiSession.reportPreviewKind = 'csv';
    uiSession.reportPreviewText = csv.replace(/^\uFEFF/, '');
    if (ds) ds.setLiveLog('📊 已导出 Excel 直接能开的 `.csv` 六大署名部门汇总表（不含任何个人工号）！');
    refreshAllMounted(true);
    return csv;
  }

  // =========================================================================
  // 6. 动森×吉卜力圆润磨砂奶胡桃木卡片样式（16px~20px 柔和圆角 · 零尖锐硬边）
  // =========================================================================

  function ensureScopedStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('diorama-hrbp-styles')) return;
    const st = document.createElement('style');
    st.id = 'diorama-hrbp-styles';
    st.textContent = `
      .hrbp-slot {
        display: flex; flex-direction: column; gap: 8px;
        font-size: 13px; line-height: 1.52; color: #1E1B18;
      }
      .hrbp-slot img {
        image-rendering: auto;
        border-radius: 14px;
      }
      .hrbp-card-title {
        font-size: 14px; font-weight: 900; color: #1E1B18; letter-spacing: 0.1px;
      }
      .hrbp-body {
        font-size: 13px; color: #1E1B18; line-height: 1.54;
      }
      .hrbp-aux {
        font-size: 12px; color: #574B3F; line-height: 1.45;
      }
      .hrbp-card {
        background: #FFFFFF;
        border: 2px solid #2A231D;
        border-radius: 16px;
        padding: 12px 14px;
        box-shadow: 0 3px 0 rgba(30,27,24,0.14);
      }
      .hrbp-sim-menu {
        position: relative; display: inline-block;
      }
      .hrbp-sim-menu > summary {
        list-style: none; user-select: none; cursor: pointer;
      }
      .hrbp-sim-menu > summary::-webkit-details-marker {
        display: none;
      }
      .hrbp-sim-pop {
        position: absolute; right: 0; bottom: calc(100% + 6px); z-index: 45;
        display: grid; grid-template-columns: repeat(2, max-content); gap: 6px;
        padding: 9px; border-radius: 14px;
        background: #FFF8EA;
        border: 2.5px solid #1E1B18;
        box-shadow: 0 6px 0 #1E1B18, 0 14px 28px rgba(30,27,24,0.24);
      }
      .hrbp-slot .chat-box {
        background: #FFFDF8;
        border: 2px solid #2A231D;
        padding: 10px 12px; gap: 7px;
      }
      .hrbp-slot .msg {
        font-size: 12.5px; line-height: 1.54; color: #1E1B18; padding: 8px 12px;
      }
      .hrbp-row-between { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
      .hrbp-json-inspector {
        margin: 6px 0 0; padding: 9px 12px; border-radius: 12px;
        background: #F5EBD6; border: 2px solid #2A231D;
        color: #1E1B18; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 12px; line-height: 1.5; max-height: 132px; overflow-y: auto; white-space: pre-wrap; word-break: break-word;
      }
      .hrbp-ona-svg {
        width: 100%; height: auto; max-height: 152px; display: block;
        background: #FAF1DE;
        border: 2px solid #2A231D; border-radius: 14px;
      }
      .hrbp-op-stat-row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; }
      .hrbp-op-stat {
        padding: 8px 10px; border-radius: 12px;
        background: #FAF1DE; border: 2px solid #2A231D;
        display: flex; flex-direction: column; gap: 2px; color: #1E1B18;
      }
      .hrbp-op-stat-num {
        font-size: 16px; font-weight: 900; font-variant-numeric: tabular-nums; line-height: 1.15; color: #1E1B18;
      }
      .hrbp-op-dept-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }
      .hrbp-op-dept-item {
        padding: 7px 10px; border-radius: 12px;
        background: #FFFFFF; border: 2px solid #2A231D;
        font-size: 11.5px; color: #1E1B18; display: flex; flex-direction: column; gap: 4px;
      }
      .hrbp-op-bar-track {
        height: 7px; border-radius: 999px; background: #F5EBD6;
        border: 1.5px solid #2A231D; overflow: hidden;
      }
      .hrbp-op-bar-fill { height: 100%; border-radius: 999px; }
      .hrbp-funnel-inbox-card {
        padding: 9px 11px; border-radius: 12px;
        background: #FEF3C7;
        border: 2px solid #1E1B18;
        display: flex; flex-direction: column; gap: 4px; color: #1E1B18;
      }

      /* === v31.0 Warm Storybook Parchment Sanctuary & Lighthouse Treehole === */
      .hrbp-clean-shell {
        display: flex; flex-direction: column; gap: 10px;
        font-size: 13.5px; line-height: 1.54; color: #1E1B18;
      }
      .hrbp-clean-strip {
        display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
        padding: 9px 14px; border-radius: 14px;
        background: #F4E4C1;
        border: 2px solid #1E1B18;
        box-shadow: 0 3px 0 #1E1B18;
      }
      .hrbp-clean-strip-title {
        display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap;
        font-size: 14px; font-weight: 900; color: #1E1B18;
        font-variant-numeric: tabular-nums;
      }
      .hrbp-clean-score {
        color: #166534; font-weight: 900; font-variant-numeric: tabular-nums;
      }
      .hrbp-clean-muted {
        color: #574B3F; font-size: 12px; line-height: 1.44;
      }
      .hrbp-clean-tabs {
        display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
        padding: 5px; border-radius: 14px;
        background: #F5EBD6;
        border: 2px solid #1E1B18;
      }
      .hrbp-clean-tab {
        flex: 1 1 0; min-width: 120px;
        padding: 7px 14px; border-radius: 10px;
        border: 2px solid transparent;
        background: transparent;
        color: #574B3F; font-size: 13px; font-weight: 800;
        cursor: pointer; text-align: center;
        display: inline-flex; align-items: center; justify-content: center; gap: 6px;
        transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
        white-space: nowrap;
      }
      .hrbp-clean-tab:hover {
        color: #1E1B18; background: #FAF1DE;
      }
      .hrbp-clean-tab.active {
        background: #1E1B18;
        border-color: #1E1B18;
        color: #FFF8EA;
        box-shadow: 0 2px 0 #574B3F;
      }
      .hrbp-clean-tab.warm.active {
        background: #FDE68A;
        border-color: #1E1B18;
        color: #1E1B18;
        box-shadow: 0 2px 0 #1E1B18;
      }
      .hrbp-clean-tab-count {
        font-size: 11.5px; font-weight: 800; color: inherit;
        opacity: 0.85;
        font-variant-numeric: tabular-nums;
      }
      .hrbp-clean-card {
        background: #FFFFFF;
        border: 2px solid #2A231D;
        border-radius: 16px;
        padding: 14px 16px;
        box-shadow: 0 4px 0 rgba(30,27,24,0.14);
        display: flex; flex-direction: column; gap: 11px;
        color: #1E1B18;
      }
      .hrbp-clean-wall-grid {
        display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px;
      }
      .hrbp-clean-wall-card {
        background: #FFFFFF;
        border: 2px solid #2A231D;
        border-radius: 14px;
        padding: 12px 14px;
        display: flex; flex-direction: column; gap: 8px;
        box-shadow: 0 3px 0 rgba(30,27,24,0.12);
        transition: border-color 0.14s ease;
      }
      .hrbp-clean-wall-card:hover {
        border-color: #D97706;
      }
      .hrbp-clean-wall-card.promoted {
        background: #FEF3C7;
        border-color: #1E1B18;
      }
      .hrbp-clean-wall-head {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        min-width: 0;
      }
      .hrbp-clean-cat {
        font-size: 12px; font-weight: 800; color: #574B3F;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        min-width: 0;
      }
      .hrbp-clean-status {
        font-size: 11.5px; font-weight: 800; color: #574B3F;
        white-space: nowrap; flex-shrink: 0; font-variant-numeric: tabular-nums;
      }
      .hrbp-clean-status.promoted {
        color: #B45309;
      }
      .hrbp-clean-desc {
        font-size: 13px; line-height: 1.54; color: #1E1B18;
        display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
        overflow: hidden; min-height: 38px;
      }
      .hrbp-clean-wall-foot {
        display: flex; align-items: center; gap: 10px; margin-top: auto;
      }
      .hrbp-slim-track {
        flex: 1; height: 6px; border-radius: 999px;
        background: #F5EBD6; border: 1px solid #2A231D;
        overflow: hidden; min-width: 48px;
      }
      .hrbp-slim-fill {
        height: 100%; border-radius: 999px;
        transition: width 0.22s ease;
      }
      .hrbp-clean-plusone {
        padding: 5px 12px; border-radius: 999px; cursor: pointer;
        border: 2px solid #1E1B18;
        background: #DCFCE7;
        color: #14532D; font-size: 12px; font-weight: 800;
        box-shadow: 0 2px 0 #1E1B18;
        white-space: nowrap; flex-shrink: 0;
        transition: background 0.14s ease, transform 0.12s ease;
      }
      .hrbp-clean-plusone:hover:not(:disabled) {
        background: #16A34A; color: #FFFFFF; transform: translateY(-1px);
      }
      .hrbp-clean-plusone.voted,
      .hrbp-clean-plusone:disabled {
        background: #F5EBD6;
        border-color: #A89A8A;
        color: #574B3F; box-shadow: none; cursor: default; transform: none;
      }
      .hrbp-clean-cta {
        padding: 8px 18px; border-radius: 12px; cursor: pointer;
        border: 2px solid #1E1B18;
        background: #16A34A;
        color: #FFFFFF; font-size: 13.5px; font-weight: 900;
        box-shadow: 0 3px 0 #1E1B18;
        display: inline-flex; align-items: center; justify-content: center; gap: 6px;
        transition: filter 0.14s ease, transform 0.12s ease;
        white-space: nowrap;
      }
      .hrbp-clean-cta:hover:not(:disabled) {
        background: #15803D; transform: translateY(-1px);
      }
      .hrbp-clean-cta:active:not(:disabled) {
        transform: translateY(2px); box-shadow: 0 1px 0 #1E1B18;
      }
      .hrbp-clean-cta:disabled {
        opacity: 0.55; cursor: not-allowed; transform: none;
      }
      .hrbp-clean-cta.warm {
        border-color: #1E1B18;
        background: #F59E0B;
        color: #1E1B18;
      }
      .hrbp-clean-cta.warm:hover:not(:disabled) {
        background: #D97706; color: #FFFFFF;
      }
      .hrbp-clean-cta.compact {
        padding: 5px 14px; font-size: 12px; font-weight: 800;
      }
      .hrbp-clean-ghost {
        padding: 5px 11px; border-radius: 999px; cursor: pointer;
        border: 2px solid #1E1B18;
        background: #FAF1DE;
        color: #1E1B18; font-size: 12px; font-weight: 800;
        box-shadow: 0 2px 0 #1E1B18;
        display: inline-flex; align-items: center; gap: 4px;
        transition: background 0.14s ease, transform 0.12s ease;
        white-space: nowrap;
      }
      .hrbp-clean-ghost:hover:not(:disabled) {
        background: #FDE68A; transform: translateY(-1px);
      }
      .hrbp-clean-ghost:disabled {
        opacity: 0.5; cursor: default; box-shadow: none;
      }
      .hrbp-clean-chip {
        padding: 5px 12px; border-radius: 999px; cursor: pointer;
        border: 2px solid #2A231D;
        background: #FAF1DE;
        color: #1E1B18; font-size: 12px; font-weight: 700;
        line-height: 1.35;
        box-shadow: 0 2px 0 #1E1B18;
        transition: background 0.14s ease, transform 0.12s ease;
      }
      .hrbp-clean-chip:hover {
        background: #FDE68A; transform: translateY(-1px);
      }
      .hrbp-clean-chip.active {
        background: #1E1B18;
        border-color: #1E1B18;
        color: #FFF8EA; font-weight: 800;
      }
      .hrbp-clean-chip.warm.active {
        background: #FDE68A;
        border-color: #1E1B18;
        color: #1E1B18; font-weight: 900;
      }
      .hrbp-clean-input,
      .hrbp-clean-textarea {
        width: 100%; box-sizing: border-box;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        border-radius: 12px;
        color: #1E1B18; font-size: 13.5px; line-height: 1.5;
        padding: 8px 12px; outline: none; font-family: inherit;
        transition: border-color 0.15s ease;
      }
      .hrbp-clean-input:focus,
      .hrbp-clean-textarea:focus {
        border-color: #D97706;
      }
      .hrbp-clean-input.warm:focus {
        border-color: #D97706;
      }
      .hrbp-clean-input::placeholder,
      .hrbp-clean-textarea::placeholder {
        color: #8C7D6B;
      }
      .hrbp-clean-scrub {
        padding: 9px 12px; border-radius: 12px;
        background: #F5EBD6;
        border: 2px solid #2A231D;
        border-left: 4px solid #16A34A;
        display: flex; flex-direction: column; gap: 4px;
      }
      .hrbp-clean-vitals {
        display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px;
        padding: 10px 14px; border-radius: 14px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
      }
      .hrbp-clean-vital-item {
        display: flex; flex-direction: column; gap: 5px; min-width: 0;
      }
      .hrbp-clean-reply-card {
        padding: 12px 14px; border-radius: 14px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        display: flex; flex-direction: column; gap: 6px;
      }
      .hrbp-clean-reply-card.pending {
        background: #FEF3C7;
        border-color: #1E1B18;
      }
      .hrbp-clean-vote {
        padding: 4px 12px; border-radius: 999px; cursor: pointer;
        border: 2px solid #2A231D;
        background: #FAF1DE; color: #1E1B18;
        font-size: 12px; font-weight: 800;
        box-shadow: 0 2px 0 #1E1B18;
        transition: background 0.14s ease, transform 0.12s ease;
      }
      .hrbp-clean-vote:hover {
        background: #FDE68A; transform: translateY(-1px);
      }
      .hrbp-clean-vote.active-good {
        background: #16A34A; border-color: #1E1B18; color: #FFFFFF; font-weight: 800;
      }
      .hrbp-clean-vote.active-mid {
        background: #0284C7; border-color: #1E1B18; color: #FFFFFF; font-weight: 800;
      }
      .hrbp-clean-vote.active-bad {
        background: #DC2626; border-color: #1E1B18; color: #FFFFFF; font-weight: 800;
      }
      .hrbp-clean-footer {
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
        font-size: 12px; color: #574B3F; font-weight: 600;
      }
      .hrbp-clean-divider-footer {
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
        padding-top: 9px; border-top: 2px dashed rgba(42, 35, 29, 0.22);
        font-size: 12px; color: #574B3F;
      }
      /* Lighthouse Cozy Warm Honey-Parchment Fireside & 3-Step Flow */
      .hrbp-fireside-card {
        padding: 13px 16px; border-radius: 16px;
        background: #FEF3C7;
        border: 2.5px solid #1E1B18;
        border-left: 6px solid #D97706;
        box-shadow: 0 4px 0 #1E1B18;
        display: flex; flex-direction: column; gap: 6px;
      }
      .hrbp-fireside-head {
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
      }
      .hrbp-fireside-who {
        display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap;
      }
      .hrbp-fireside-name {
        font-size: 14px; font-weight: 900; color: #1E1B18;
      }
      .hrbp-fireside-mood {
        font-size: 11.5px; font-weight: 800; color: #92400E;
        background: #FFF8EA; border: 1.5px solid #2A231D; border-radius: 999px; padding: 2px 9px;
      }
      .hrbp-fireside-quote {
        font-size: 13.5px; line-height: 1.62; color: #1E1B18; font-weight: 600;
      }
      .hrbp-tea-btn {
        padding: 4px 12px; border-radius: 999px; cursor: pointer;
        border: 2px solid #1E1B18;
        background: #F59E0B;
        color: #1E1B18; font-size: 12px; font-weight: 800;
        box-shadow: 0 2px 0 #1E1B18;
        transition: background 0.14s ease, transform 0.12s ease;
        white-space: nowrap;
      }
      .hrbp-tea-btn:hover {
        background: #FBBF24; transform: translateY(-1px);
      }
      .hrbp-funnel-flow {
        background: #FFFFFF;
        border: 2px solid #2A231D;
        border-radius: 16px;
        padding: 13px 16px;
        box-shadow: 0 4px 0 rgba(30,27,24,0.14);
        display: flex; flex-direction: column; gap: 11px;
      }
      .hrbp-flow-section {
        display: flex; flex-direction: column; gap: 7px;
      }
      .hrbp-flow-section + .hrbp-flow-section {
        padding-top: 10px;
        border-top: 2px dashed rgba(42, 35, 29, 0.20);
      }
      .hrbp-flow-label {
        font-size: 13px; font-weight: 900; color: #1E1B18;
        letter-spacing: 0.2px;
      }
      .hrbp-flow-chips {
        display: flex; flex-wrap: wrap; gap: 6px; align-items: center;
      }
      .hrbp-clean-amber-done {
        padding: 12px 14px; border-radius: 14px;
        background: #FEF3C7;
        border: 2px solid #1E1B18;
        box-shadow: 0 3px 0 #1E1B18;
        display: flex; flex-direction: column; gap: 6px;
      }
      .hrbp-clean-echo-quote {
        padding: 12px 14px; border-radius: 12px;
        background: #FAF1DE;
        border: 2px solid #2A231D;
        font-size: 13px; line-height: 1.62; color: #1E1B18;
      }
      .hrbp-clean-chat {
        background: #FFFFFF;
        border: 2px solid #2A231D;
        border-radius: 12px;
        padding: 9px 11px; max-height: 100px; overflow-y: auto;
        display: flex; flex-direction: column; gap: 6px;
      }
      .hrbp-astral-chip {
        padding: 4px 10px; border-radius: 999px;
        background: #DCFCE7;
        border: 2px solid #166534;
        color: #14532D; font-size: 11.5px; font-weight: 800;
        white-space: nowrap; font-variant-numeric: tabular-nums;
      }
      /* Warm parchment contrast guard for any legacy inline light colors inside HRBP panels */
      .hrbp-clean-shell [style*="color:#fef3c7"],
      .hrbp-clean-shell [style*="color:#fde68a"],
      .hrbp-clean-shell [style*="color:#fbbf24"],
      .hrbp-slot [style*="color:#fef3c7"],
      .hrbp-slot [style*="color:#fde68a"],
      .hrbp-slot [style*="color:#fffbeb"] { color: #92400E !important; }
      .hrbp-clean-shell [style*="color:#6ee7b7"],
      .hrbp-clean-shell [style*="color:#a7f3d0"],
      .hrbp-slot [style*="color:#6ee7b7"] { color: #166534 !important; }
      .hrbp-clean-shell [style*="color:#bae6fd"],
      .hrbp-slot [style*="color:#bae6fd"] { color: #0369A1 !important; }
      .hrbp-clean-shell [style*="color:#f8fafc"],
      .hrbp-clean-shell [style*="color:#f1f5f9"],
      .hrbp-clean-shell [style*="color:#e2e8f0"] { color: #1E1B18 !important; }
      .hrbp-clean-shell [style*="color:#cbd5e1"],
      .hrbp-clean-shell [style*="color:#94a3b8"] { color: #574B3F !important; }
      @media (max-width: 860px) {
        .hrbp-op-stat-row, .hrbp-clean-vitals { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .hrbp-clean-wall-grid { grid-template-columns: 1fr; }
        .hrbp-op-dept-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
    `;
    document.head.appendChild(st);
  }

  // =========================================================================
  // 7. 面板一：北门咱组大树（角色视角对事不对人 / 公共环节「+1 我也卡在这」共鸣墙 / 14天阳光回信木牌）
  // =========================================================================

  const FRIENDLY_TREE_STATUS = Object.freeze({
    thriving:  { icon: '🌳', shortLabel: '绿意盎然', tag: '本部门正向建议充沛 · 共鸣活跃', cls: 'green' },
    withered:  { icon: '🍂', shortLabel: '枝叶微枯', tag: '近期痛点占比偏高 · 已提醒关注', cls: 'amber' },
    petrified: { icon: '❄️', shortLabel: '静默结冰', tag: '近期互动偏低 · 快来留心声暖场', cls: 'blue' },
    // Legacy aliases
    overtime:  { icon: '🍂', shortLabel: '枝叶微枯', tag: '近期痛点占比偏高 · 已提醒关注', cls: 'amber' },
    foggy:     { icon: '🍂', shortLabel: '枝叶微枯', tag: '近期痛点占比偏高 · 已提醒关注', cls: 'amber' },
    composite: { icon: '🍂', shortLabel: '枝叶微枯', tag: '近期痛点占比偏高 · 已提醒关注', cls: 'amber' },
    night:     { icon: '🌳', shortLabel: '绿意盎然', tag: '本部门正向建议充沛 · 共鸣活跃', cls: 'green' },
  });

  function renderRolePerspectiveBarHtml(roleCtx, compactMode) {
    return `
      <div class="hrbp-flow-chips" role="group" aria-label="三角色对事不对人视角提示">
        <span class="hrbp-clean-muted" style="margin-right:2px">角色视角</span>
        ${roleCtx.perspectives.map(rp => `
          <button type="button"
            class="hrbp-clean-chip ${roleCtx.currentRoleId === rp.id ? 'active' : ''}"
            data-hrbp-action="select-role-perspective"
            data-role-id="${esc(rp.id)}"
            data-switch-water="${compactMode ? '1' : '0'}"
            title="${esc(rp.chip)}">
            ${esc(rp.cleanChip || rp.shortTag)}
          </button>
        `).join('')}
      </div>
    `;
  }

  function renderBottleneckWallSectionHtml() {
    const wall = getResolvedTreeBottleneckWall();
    return `
      <div class="hrbp-clean-wall-grid" data-hrbp-role="tree-bottleneck-wall">
        ${wall.map(card => `
          <div class="hrbp-clean-wall-card ${card.isPromoted ? 'promoted' : ''}" data-hrbp-role="bottleneck-card" data-card-id="${esc(card.id)}">
            <div class="hrbp-clean-wall-head">
              <span class="hrbp-clean-cat" title="${esc(card.processTag)} · ${esc(card.roleTag)}">${esc(card.processTag)}</span>
              ${card.isPromoted
                ? `<span class="hrbp-clean-status promoted" data-hrbp-role="bottleneck-status-badge">🔥 已直推14天回信</span>`
                : `<span class="hrbp-clean-status" data-hrbp-role="bottleneck-resonance-count">${Number(card.votes)}/${Number(card.targetVotes)} 人共鸣</span>`}
            </div>

            <div class="hrbp-clean-desc" title="${esc(card.description)}">${esc(card.description)}</div>

            <div class="hrbp-clean-wall-foot">
              <div class="hrbp-slim-track">
                <div class="hrbp-slim-fill" style="width:${Number(card.pct)}%;background:${card.isPromoted ? '#f59e0b' : '#10b981'}"></div>
              </div>
              <button type="button"
                class="hrbp-clean-plusone ${card.upvoted ? 'voted' : ''}"
                data-hrbp-action="upvote-bottleneck"
                data-id="${esc(card.id)}"
                title="${card.upvoted ? '你已点亮这条公共流程共鸣' : '点亮共鸣 +10✨ · 满7人自动直推14天回信'}"
                ${card.upvoted ? 'disabled' : ''}>
                ${card.upvoted ? '✓ 已+1共鸣' : '👍 +1 我也卡在这'}
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function buildSanctuaryHtml() {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return '<div class="rule-banner">正在走进大树林子…</div>';

    const tab = uiSession.sanctuaryTab || 'overview';
    let health = 84;
    try { health = safeNum(ds.calcOverallTreeHealth?.(), 84); } catch (_) {}
    const friendlyMeta = FRIENDLY_TREE_STATUS[st.treeMode] || FRIENDLY_TREE_STATUS.thriving;
    const f = safeFactors(st);
    const pendingSun = getPendingSunlightItems();
    const answeredSun = getAnsweredSunlightItems();
    const roleCtx = getActivePizzaRolePerspective();
    const wallCount = getResolvedTreeBottleneckWall().length;
    const elixirCount = Number(st.secretElixirs || 0);

    const statusStrip = `
      <div class="hrbp-clean-strip">
        <div class="hrbp-clean-strip-title">
          <span>${esc(friendlyMeta.icon)} 大树元气</span>
          <span class="hrbp-clean-score">${health}分</span>
          <span class="hrbp-clean-muted">· ${esc(friendlyMeta.shortLabel)}</span>
        </div>
        <button type="button"
          class="hrbp-clean-cta compact"
          data-hrbp-action="claim-tree-mats"
          title="${st.treeMatClaimable ? '领取今日建材 (+2🪵 +3🍃 +1💧)' : '今日建材已领取，浇水可继续激活产出'}"
          ${(!st.treeMatClaimable || st.treeMode === 'petrified') ? 'disabled' : ''}>
          ${st.treeMode === 'petrified'
            ? '❄️ 去浇水化冻'
            : st.treeMatClaimable
              ? '🪵 领今日建材'
              : '✓ 今日建材已领'}
        </button>
      </div>
    `;

    const subNav = `
      <div class="hrbp-clean-tabs" role="tablist" aria-label="世界树面板导航">
        <button type="button" class="hrbp-clean-tab ${tab === 'overview' ? 'active' : ''}" data-hrbp-action="sanctuary-tab" data-tab="overview">
          📌 流程共鸣墙 <span class="hrbp-clean-tab-count">${wallCount}</span>
        </button>
        <button type="button" class="hrbp-clean-tab ${tab === 'water' ? 'active' : ''}" data-hrbp-action="sanctuary-tab" data-tab="water">
          💧 匿名提一条
        </button>
        <button type="button" class="hrbp-clean-tab ${tab === 'sunlight' ? 'active' : ''}" data-hrbp-action="sanctuary-tab" data-tab="sunlight">
          ☀️ 14天阳光回信 <span class="hrbp-clean-tab-count">${answeredSun.length + pendingSun.length}</span>
        </button>
      </div>
    `;

    if (tab === 'water') {
      const activeDim = resolveQualitativeDim(uiSession.waterDim);
      const shieldInfo = inspectTreeVoiceShield(uiSession.waterDraft, activeDim.id);
      const washed = shieldInfo.rewritten;
      const envelopeTxt = formatFriendlyEnvelopeText(uiSession.waterDraft, activeDim.id);
      const shieldBadgeTxt = shieldInfo.shieldedCount > 0
        ? `🛡️ 已抹除 ${shieldInfo.shieldedCount} 项（${shieldInfo.shieldedTypes.join('·')}）`
        : '🛡️ 7层护隐已开启';
      const dimShortLabels = { confidence: '☀️ 信心', morale: '🔥 士气', culture: '🌱 风气' };

      return `
        <div class="hrbp-clean-shell">
          ${statusStrip}
          ${subNav}
          <div class="hrbp-clean-card">
            <div class="hrbp-row-between" style="gap:8px">
              ${renderRolePerspectiveBarHtml(roleCtx, false)}
              <div class="hrbp-flow-chips" role="tablist" aria-label="三维归因维度">
                ${QUALITATIVE_SURVEY_DIMS.map(d => `
                  <button type="button" class="hrbp-clean-chip ${activeDim.id === d.id ? 'active' : ''}"
                    data-hrbp-action="select-water-dim" data-dim="${esc(d.id)}" title="${esc(d.label)} · ${esc(d.hint)}">
                    ${esc(dimShortLabels[d.id] || d.label)}
                  </button>
                `).join('')}
              </div>
            </div>

            <textarea class="hrbp-clean-textarea" rows="2" data-hrbp-input="water"
              placeholder="对事不对人写公共流程或工具卡点（自动抹净姓名、工位、手机、邮箱与时间）…">${esc(uiSession.waterDraft)}</textarea>

            <div class="hrbp-clean-scrub">
              <div class="hrbp-row-between" style="gap:6px">
                <span class="hrbp-clean-muted" style="color:#cbd5e1;font-weight:700">✨ 7层护隐实时预览</span>
                <div style="display:inline-flex;align-items:center;gap:8px">
                  <span class="hrbp-clean-muted" style="color:#6ee7b7;font-weight:600" data-hrbp-role="wash-shield-badge">${esc(shieldBadgeTxt)}</span>
                  <button type="button" class="hrbp-clean-ghost" style="padding:2px 8px;font-size:10.5px" data-hrbp-action="toggle-blind-json">
                    ${uiSession.showBlindJson ? '收起信封' : '透视信封'}
                  </button>
                </div>
              </div>
              <div class="hrbp-body" style="color:#e2e8f0" data-hrbp-role="wash-preview-text">${esc(washed)}</div>
              ${uiSession.showBlindJson ? `
                <pre class="hrbp-json-inspector selectable" data-hrbp-role="blind-json-box" style="margin-top:4px;max-height:96px">${esc(envelopeTxt)}</pre>
              ` : ''}
            </div>

            <div class="hrbp-row-between" style="gap:8px">
              <button type="button" class="hrbp-clean-cta" data-hrbp-action="submit-water" title="匿名提交并同步至流程共鸣墙 (+2🪵 +2🍃 +1💧)">
                💧 匿名浇水提交
              </button>
              <button type="button" class="hrbp-clean-ghost" data-hrbp-action="pour-elixir" title="在树下倒悄悄话药水，不留公开文字必掉 💎">
                🔮 倒悄悄话药水 (×${elixirCount})
              </button>
            </div>

            <div class="hrbp-clean-footer">
              <span data-hrbp-role="privacy-reassurance-pill">🔒 前台绝对匿名 · &lt;7人小队强制向上合并 · 仅议公共流程（对事不对人）</span>
            </div>
          </div>
        </div>
      `;
    }

    if (tab === 'sunlight') {
      return `
        <div class="hrbp-clean-shell">
          ${statusStrip}
          ${subNav}

          <div class="hrbp-clean-vitals" aria-label="世界树活力指数">
            <div class="hrbp-clean-vital-item">
              <div class="hrbp-row-between"><span class="hrbp-clean-muted">💬 团队IM协同</span><b style="font-size:11.5px;color:#f1f5f9;font-variant-numeric:tabular-nums">${f.restHealth}分</b></div>
              <div class="hrbp-slim-track"><div class="hrbp-slim-fill" style="width:${f.restHealth}%;background:#10b981"></div></div>
            </div>
            <div class="hrbp-clean-vital-item">
              <div class="hrbp-row-between"><span class="hrbp-clean-muted">🌱 敢说真话</span><b style="font-size:11.5px;color:#f1f5f9;font-variant-numeric:tabular-nums">${f.voiceActive}分</b></div>
              <div class="hrbp-slim-track"><div class="hrbp-slim-fill" style="width:${f.voiceActive}%;background:#38bdf8"></div></div>
            </div>
            <div class="hrbp-clean-vital-item">
              <div class="hrbp-row-between"><span class="hrbp-clean-muted">☀️ 回信兑现</span><b style="font-size:11.5px;color:#f1f5f9;font-variant-numeric:tabular-nums">${f.sunlightClose}分</b></div>
              <div class="hrbp-slim-track"><div class="hrbp-slim-fill" style="width:${f.sunlightClose}%;background:#f59e0b"></div></div>
            </div>
            <div class="hrbp-clean-vital-item">
              <div class="hrbp-row-between"><span class="hrbp-clean-muted">🤝 六部互通</span><b style="font-size:11.5px;color:#f1f5f9;font-variant-numeric:tabular-nums">${f.crossFlow}分</b></div>
              <div class="hrbp-slim-track"><div class="hrbp-slim-fill" style="width:${f.crossFlow}%;background:#a78bfa"></div></div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px">
            ${pendingSun.map(p => `
              <div class="hrbp-clean-reply-card pending" data-hrbp-role="pending-sunlight-card">
                <div class="hrbp-row-between" style="gap:8px">
                  <span style="font-size:12px;font-weight:700;color:#f8fafc">${esc(p.topic)}</span>
                  <span style="font-size:11px;font-weight:700;color:#fbbf24;white-space:nowrap" data-hrbp-role="sunlight-countdown-pill">⏳ 剩 ${Number(p.daysLeft || 3)} 天到期</span>
                </div>
                <div class="hrbp-row-between" style="gap:8px">
                  <span class="hrbp-clean-muted">${Number(p.clusterCount || 5)}人同感 · 对接：${esc(p.ownerRole)}</span>
                  <div style="display:inline-flex;gap:6px;align-items:center">
                    <button type="button" class="hrbp-clean-ghost" data-hrbp-action="copy-gentle-nudge" data-id="${esc(p.id)}">💬 复制温柔催办</button>
                    <button type="button" class="hrbp-clean-ghost" data-hrbp-action="toggle-nudge-preview" data-id="${esc(p.id)}">
                      ${uiSession.expandedNudgeId === p.id ? '收起草稿' : '看草稿'}
                    </button>
                  </div>
                </div>
                ${uiSession.expandedNudgeId === p.id ? `
                  <pre class="hrbp-json-inspector selectable" data-hrbp-role="gentle-nudge-preview" style="max-height:84px;color:#fef3c7;border-color:rgba(251,191,36,0.28)">${esc(buildGentleSunlightNudgeDraft(p))}</pre>
                ` : ''}
              </div>
            `).join('')}

            ${answeredSun.map(it => {
              const v = it.votes || { good: 0, mid: 0, bad: 0 };
              return `
                <div class="hrbp-clean-reply-card">
                  <div class="hrbp-row-between" style="gap:8px">
                    <span style="font-size:12px;font-weight:700;color:#f8fafc">${esc(it.topic)}</span>
                    <span class="hrbp-clean-muted" style="white-space:nowrap">${Number(it.clusterCount || 5)}人同感 · ✅ ${esc(it.status || '14天内已答复')}</span>
                  </div>
                  <div style="font-size:11.5px;color:#cbd5e1;line-height:1.5">📣 ${esc(it.mgrReply)}</div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                    <button type="button" class="hrbp-clean-vote ${it.myVote === 'good' ? 'active-good' : ''}" data-hrbp-action="vote-sunlight" data-id="${esc(it.id)}" data-vote="good">
                      🌞 真解决了 (${Number(v.good || 0)})
                    </button>
                    <button type="button" class="hrbp-clean-vote ${it.myVote === 'mid' ? 'active-mid' : ''}" data-hrbp-action="vote-sunlight" data-id="${esc(it.id)}" data-vote="mid">
                      ⛅ 解释得通 (${Number(v.mid || 0)})
                    </button>
                    <button type="button" class="hrbp-clean-vote ${it.myVote === 'bad' ? 'active-bad' : ''}" data-hrbp-action="vote-sunlight" data-id="${esc(it.id)}" data-vote="bad">
                      🌧️ 光打太极 (${Number(v.bad || 0)})
                    </button>
                    ${it.myVote ? `<span class="hrbp-clean-muted" style="color:#6ee7b7">✓ 已匿名打分</span>` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="hrbp-clean-divider-footer">
            <div style="display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span>🎉 ${esc(st.seasonTheme)}</span>
              <div class="hrbp-slim-track" style="width:68px;flex:none">
                <div class="hrbp-slim-fill" style="width:${Number(st.seasonProgress || 0)}%;background:#10b981"></div>
              </div>
              <span style="color:#cbd5e1;font-weight:700;font-variant-numeric:tabular-nums">${Number(st.seasonProgress || 0)}%</span>
              ${st.seasonProgress >= 100 && !st.seasonClaimed
                ? `<button type="button" class="hrbp-clean-cta warm compact" data-hrbp-action="claim-season">🎁 领全组福利</button>`
                : ''}
              ${uiSession.copyBannerMsg ? `<span style="color:#6ee7b7">${esc(uiSession.copyBannerMsg)}</span>` : ''}
            </div>
            <details class="hrbp-sim-menu">
              <summary class="hrbp-clean-ghost">🌤️ 气象预览 ▾</summary>
              <div class="hrbp-sim-pop">
                ${[
                  ['thriving', '🌳 绿意盎然'],
                  ['withered', '🍂 枝叶微枯'],
                  ['petrified', '❄️ 静默结冰'],
                ].map(([mKey, mLbl]) => `
                  <button type="button" class="btn xs ${st.treeMode === mKey ? 'amber' : ''}" style="border-radius:999px" data-hrbp-action="sim-tree-mode" data-mode="${mKey}">${mLbl}</button>
                `).join('')}
              </div>
            </details>
          </div>
        </div>
      `;
    }

    return `
      <div class="hrbp-clean-shell">
        ${statusStrip}
        ${subNav}
        ${renderBottleneckWallSectionHtml()}
        <div class="hrbp-clean-footer">
          <span>🛡️ 仅议公共流程（对事不对人）· 满7人自动直推14天阳光回信 · &lt;7人小队向上合并</span>
          ${elixirCount > 0 ? `
            <button type="button" class="hrbp-clean-ghost" data-hrbp-action="pour-elixir">
              🔮 倒悄悄话药水 (×${elixirCount} · 必掉💎)
            </button>
          ` : ''}
        </div>
      </div>
    `;
  }

  // =========================================================================
  // 8. 面板二：西门守塔老爷爷（围炉寻因 / 真人HRBP 1v1 / 暖心海螺）
  // =========================================================================

  function getGrandpaCompanionStory() {
    const src = uiSession.funnelStorySource || 'step1';
    if (src === 'tea') {
      const idx = Math.abs(Number(uiSession.grandpaTeaIdx) || 0) % GRANDPA_TEA_WHISPERS.length;
      return GRANDPA_TEA_WHISPERS[idx];
    }
    if (src === 'step2_dim') {
      return GRANDPA_FIRESTORY_BY_DIM[uiSession.funnelDimId] || GRANDPA_FIRESTORY_BY_DIM.heart;
    }
    if (src === 'step2_ret') {
      return GRANDPA_FIRESTORY_BY_RETENTION[uiSession.funnelRetentionId] || GRANDPA_FIRESTORY_BY_RETENTION.stay_grow;
    }
    if (src === 'step3') {
      return GRANDPA_FIRESTORY_BY_STEP3[uiSession.funnelStep3Chip] || GRANDPA_FIRESTORY_BY_STEP3[FUNNEL_STEP3_CHIPS[0]];
    }
    if (src === 'submitted' && uiSession.lastFunnelCard) {
      return {
        scene: '炉火暖融融地照着桌上那只刚封好蜡印的琥珀瓶，老爷爷笑着拍了拍你的手背',
        quote: uiSession.lastFunnelCard.warmGrandpaReply || '『辛苦啦孩子，今晚把烦恼留在灯塔里，轻轻松松回去吹海风吧，爷爷替你盯着回音呢～』',
        moodTag: '🍯 琥珀瓶已封存 · 72h 温暖回音',
      };
    }
    return GRANDPA_FIRESTORY_BY_STEP1[uiSession.funnelStep1Chip] || GRANDPA_FIRESTORY_BY_STEP1[FUNNEL_STEP1_CHIPS[0]];
  }

  function renderLighthouseFunnelHtml(st) {
    const lastCard = uiSession.lastFunnelCard;
    const story = getGrandpaCompanionStory();
    const elixirCount = Number(st?.secretElixirs || 0);
    const todayYmd = resolveSgtTodayYmd();
    const echoClaimedToday = st?.dailyEchoShellDate === todayYmd || uiSession.echoShellRewardDate === todayYmd;
    const echoNote = uiSession.showLhEchoInline || uiSession.lhViewMode === 'echo_shell'
      ? getCurrentEchoShellNote()
      : null;

    return `
      <div class="hrbp-fireside-card" data-hrbp-role="grandpa-fireside-bubble" aria-live="polite">
        <div class="hrbp-fireside-head">
          <div class="hrbp-fireside-who">
            <span class="hrbp-fireside-name">👴 守塔老爷爷的海风茶话</span>
            <span class="hrbp-fireside-mood">${esc(story.moodTag)}</span>
          </div>
          <div style="display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap">
            <button type="button" class="hrbp-tea-btn" data-hrbp-action="grandpa-refill-tea" title="换一杯热姜茶，听老爷爷讲下一段暖心故事">
              🫖 换一杯热茶听下一段
            </button>
            <button type="button" class="hrbp-clean-ghost" data-hrbp-action="draw-echo-shell" title="贴近暖心海螺听一句零留痕解压回音">
              🐚 暖心海螺 ${!echoClaimedToday ? '<b style="color:#fbbf24">+10✨</b>' : ''}
            </button>
          </div>
        </div>
        <div class="hrbp-fireside-quote" title="${esc(story.scene)}">${esc(story.quote)}</div>
        ${echoNote ? `
          <div style="margin-top:6px;padding:10px 12px;border-radius:12px;background:#FFFFFF;border:2px solid #2A231D" data-hrbp-role="echo-shell-card">
            <div class="hrbp-row-between" style="gap:6px">
              <span style="font-size:12px;font-weight:800;color:#0369A1">🐚 ${esc(echoNote.icon)} ${esc(echoNote.title)} · ${esc(echoNote.tip)}</span>
              <button type="button" class="hrbp-clean-ghost" style="padding:2px 9px;font-size:11px" data-hrbp-action="copy-echo-shell">📋 复制暖心签</button>
            </div>
            <div style="font-size:12.5px;color:#1E1B18;margin-top:4px;font-weight:600" data-hrbp-role="echo-shell-text">「${esc(echoNote.text)}」</div>
          </div>
        ` : ''}
      </div>

      <div class="hrbp-funnel-flow" data-hrbp-role="rootcause-funnel-box">
        <div class="hrbp-flow-section">
          <span class="hrbp-flow-label">① 哪件事让你心累？（点选一个最贴近的标签）</span>
          <div class="hrbp-flow-chips">
            ${FUNNEL_STEP1_CHIPS.map(chip => `
              <button type="button"
                class="hrbp-clean-chip warm ${uiSession.funnelStep1Chip === chip ? 'active' : ''}"
                data-hrbp-action="funnel-step1-chip"
                data-chip="${esc(chip)}">
                ${esc(chip)}
              </button>
            `).join('')}
          </div>
        </div>

        <div class="hrbp-flow-section">
          <span class="hrbp-flow-label">② 一句话说说真实感受（可点选快捷心声，或自己随手写一句）</span>
          <div class="hrbp-flow-chips">
            ${FUNNEL_STEP3_CHIPS.map(chip => `
              <button type="button"
                class="hrbp-clean-chip warm ${uiSession.funnelStep3Chip === chip ? 'active' : ''}"
                data-hrbp-action="funnel-step3-chip"
                data-chip="${esc(chip)}">
                💡 ${esc(chip)}
              </button>
            `).join('')}
          </div>
          <input type="text" class="hrbp-clean-input warm"
            data-hrbp-input="funnel-step3" value="${esc(uiSession.funnelStep3Text)}"
            placeholder="随便写一句真实感受或小愿望（姓名、工位号、手机号都会自动抹得干干净净）…" />
        </div>

        <div class="hrbp-flow-section">
          <div class="hrbp-row-between" style="gap:8px">
            <button type="button"
              class="hrbp-clean-cta warm"
              data-hrbp-action="submit-rootcause-funnel"
              title="1对1匿名直达真人HRBP，不公开上墙 (+35✨ + 🔮悄悄话药水)"
              ${uiSession.funnelSubmitting ? 'disabled' : ''}>
              ${uiSession.funnelSubmitting
                ? '💌 正在悄悄封入琥珀瓶…'
                : '💌 ③ 1对1匿名发给真人HRBP'}
            </button>
            <div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap">
              ${!st.astral ? `
                <button type="button" class="hrbp-clean-ghost" data-hrbp-action="drink-decoy-lighthouse" title="留假替身在工位敲键盘打掩护">
                  🧪 喝替身药水隐身聊
                </button>
              ` : `
                <span class="hrbp-astral-chip">👻 替身掩护中 (<span data-hrbp-role="astral-sec">${Math.max(0, Math.ceil(st.astralSec))}</span>s)</span>
              `}
              ${elixirCount > 0 ? `
                <button type="button" class="hrbp-clean-ghost" data-hrbp-action="travel-sanctuary-pour" title="带悄悄话药水回北门大树浇灌必掉 💎">
                  🌳 带 🔮×${elixirCount} 回北门
                </button>
              ` : ''}
            </div>
          </div>
          <div class="hrbp-clean-muted" style="color:#a7f3d0;font-weight:600" data-hrbp-role="funnel-privacy-pill">
            🛡️ 不公开上墙 · 不足7人小队自动合并保护 · 发送赠 +35✨ 与 🔮悄悄话药水
          </div>
        </div>
      </div>

      ${lastCard ? `
        <div class="hrbp-clean-amber-done" data-hrbp-role="funnel-amber-confirmation">
          <div class="hrbp-row-between" style="gap:8px">
            <span style="font-size:12px;font-weight:700;color:#fef3c7">🍯 悄悄话已匿名寄出 · #${esc(lastCard.id)}</span>
            <span class="hrbp-clean-muted" style="color:#6ee7b7">${esc(lastCard.mergedParentDeptName)}</span>
          </div>
          <div class="hrbp-clean-muted" style="color:#e2e8f0">${esc(lastCard.rootCauseSummary)} · ${esc(lastCard.actionableProposal)}</div>
          <div class="hrbp-row-between" style="gap:6px;margin-top:2px">
            <span class="hrbp-clean-muted" data-hrbp-role="amber-privacy-seal">🔒 仅真人 HRBP 1对1可见 · 温暖回信会放进你的匿名回音匣</span>
            <div style="display:inline-flex;gap:6px">
              <button type="button" class="hrbp-clean-ghost" data-hrbp-action="lh-mode" data-mode="live_bp">📬 打开我的匿名回音匣</button>
              <button type="button" class="hrbp-clean-ghost" data-hrbp-action="travel-sanctuary-pour">🌳 回北门倒药水</button>
            </div>
          </div>
        </div>
      ` : ''}
    `;
  }

  function buildLighthouseHtml() {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return '<div class="rule-banner">正在推开海边灯塔木门…</div>';

    if (uiSession.showBpDemoView) {
      return `
        <div class="hrbp-clean-shell">
          <div class="hrbp-clean-strip" style="border-color:rgba(251,191,36,0.35)">
            <span style="font-size:12px;font-weight:800;color:#fef3c7">🔐 HRBP 管理视角（演示专用 · 仅含匿名收件箱与晴雨简报）</span>
            <button type="button" class="hrbp-clean-ghost" style="color:#fde68a;border-color:rgba(251,191,36,0.4)" data-hrbp-action="toggle-bp-demo-view">
              ↩ 返回员工温暖树洞
            </button>
          </div>
          ${buildBpConsoleHtml({ embedded: true })}
        </div>
      `;
    }

    const rawMode = uiSession.lhViewMode || st.lhMode || 'ai';
    const isEchoBoxTab = rawMode === 'live_bp';
    const bpMessages = asArray(st.bpChat).filter(Boolean);
    const myCards = getAnonymizedFunnelCardsForBp();
    const serverWhispers = asArray(uiSession.serverEchoWhispers);
    const fmtEchoTime = (val) => {
      if (val === null || val === undefined || val === '') return '近期';
      if (typeof val === 'number' || /^\d{9,}(\.\d+)?$/.test(String(val).trim())) {
        let sec = Number(val);
        if (sec > 1e11) sec = sec / 1000;
        if (sec <= 0) return '近期';
        const diff = Math.max(0, Date.now() / 1000 - sec);
        if (diff < 60) return '刚刚';
        if (diff < 3600) return `${Math.max(1, Math.floor(diff / 60))}分钟前`;
        if (diff < 86400) return `${Math.max(1, Math.floor(diff / 3600))}小时前`;
        if (diff < 7 * 86400) return `${Math.max(1, Math.floor(diff / 86400))}天前`;
        const sgt = new Date((sec + 8 * 3600) * 1000);
        return `${String(sgt.getUTCMonth() + 1).padStart(2, '0')}-${String(sgt.getUTCDate()).padStart(2, '0')} ${String(sgt.getUTCHours()).padStart(2, '0')}:${String(sgt.getUTCMinutes()).padStart(2, '0')}`;
      }
      return String(val).trim() || '近期';
    };

    // Build unified echo tickets (merging server `/api/oasis/bp_echo_box` + local cards by ticketCode/id)
    const ticketMap = new Map();
    serverWhispers.forEach(w => {
      if (!w || typeof w !== 'object') return;
      const code = String(w.ticketCode || w.id || '').trim();
      if (!code) return;
      ticketMap.set(code, {
        ticketCode: code,
        tag: String(w.tag || '树洞悄悄话'),
        text: String(w.text || w.content || '').trim(),
        bpReply: String(w.bpReply || '').trim(),
        repliedBy: String(w.repliedBy || 'HRBP'),
        status: String(w.status || (w.bpReply ? 'replied' : 'pending')),
        dueAt: fmtEchoTime(w.dueAt || ''),
        createdAt: fmtEchoTime(w.createdAt || w.timeAgo || w.createdAtTs),
      });
    });
    myCards.forEach(c => {
      if (!c) return;
      const code = String(c.ticketCode || c.id || '').trim();
      if (!code) return;
      const cleanIssue = String(c.rootCauseSummary || '').replace(/^(?:心累的事|核心卡点环节)[:：]\s*/, '');
      const fullTxt = c.actionableProposal
        ? `${cleanIssue}（${String(c.actionableProposal).replace(/^期望落地动作[:：]\s*/, '')}）`
        : cleanIssue;
      const cleanReply = String(c.bpEchoReply || '').replace(/^👩‍💼【[^】]*】\s*/, '').trim();
      if (ticketMap.has(code)) {
        const ex = ticketMap.get(code);
        if (!ex.bpReply && cleanReply) {
          ex.bpReply = cleanReply;
          ex.status = 'replied';
        }
        if (!ex.text && fullTxt) ex.text = fullTxt;
      } else {
        ticketMap.set(code, {
          ticketCode: code,
          tag: String(c.dimensionLabel || '围炉悄悄话'),
          text: fullTxt,
          bpReply: cleanReply,
          repliedBy: '真人 HRBP',
          status: cleanReply ? 'replied' : 'pending',
          dueAt: '',
          createdAt: String(c.createdAtSgt || '近期'),
        });
      }
    });

    const unifiedTickets = Array.from(ticketMap.values());
    const repliedTicketsCount = unifiedTickets.filter(t => Boolean(t.bpReply)).length;

    const modeTabs = `
      <div class="hrbp-clean-tabs" role="tablist" aria-label="海边灯塔两栏温暖树洞">
        <button type="button" class="hrbp-clean-tab warm ${!isEchoBoxTab ? 'active' : ''}" data-hrbp-action="lh-mode" data-mode="ai">
          🔥 围炉说句悄悄话
        </button>
        <button type="button" class="hrbp-clean-tab warm ${isEchoBoxTab ? 'active' : ''}" data-hrbp-action="lh-mode" data-mode="live_bp">
          📬 我的匿名回音匣 <span class="hrbp-clean-tab-count">(${repliedTicketsCount > 0 ? `${repliedTicketsCount}封回信` : `${unifiedTickets.length}`})</span>
        </button>
      </div>
    `;

    const discreetDemoFooter = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:2px">
        <span class="hrbp-clean-muted" style="font-size:10.5px;color:#64748b">🌊 海风守口如瓶 · 前台零工号零姓名 · 仅真人 HRBP 1对1可见</span>
      </div>
    `;

    if (!isEchoBoxTab) {
      return `
        <div class="hrbp-clean-shell">
          ${modeTabs}
          ${renderLighthouseFunnelHtml(st)}
          ${discreetDemoFooter}
        </div>
      `;
    }

    const unifiedTicketsHtml = unifiedTickets.length > 0
      ? unifiedTickets.map(t => {
          const hasReply = Boolean(t.bpReply);
          return `
            <div style="padding:11px 14px;border-radius:14px;background:${hasReply ? '#ECFDF5' : '#FEF3C7'};border:2px solid ${hasReply ? '#166534' : '#2A231D'}">
              <div class="hrbp-row-between" style="gap:6px;margin-bottom:4px">
                <span style="font-size:12.5px;font-weight:900;color:${hasReply ? '#166534' : '#92400E'}">
                  ${hasReply ? '💌 已收到温暖回信' : '⏳ 已加密送达 HRBP'} · #${esc(t.ticketCode)}
                  <span style="font-weight:700;color:#574B3F;margin-left:4px">[${esc(t.tag)}]</span>
                </span>
                <span class="hrbp-clean-muted">${esc(t.createdAt)}</span>
              </div>
              <div style="font-size:12.5px;color:#1E1B18;margin-bottom:${hasReply ? '7px' : '4px'}">🗣️ 我的悄悄话：${esc(t.text)}</div>
              ${hasReply
                ? `<div style="padding:8px 11px;border-radius:10px;background:#FFFFFF;border:2px solid #16A34A;font-size:12.5px;color:#14532D;font-weight:800;line-height:1.5">
                     💌 BP 温暖回信：${esc(t.bpReply)}（✅ 已回应完成）
                   </div>`
                : `<div style="font-size:11.5px;color:#92400E;font-weight:700">🔒 真人 HRBP 已收到匿名工单（承诺 72h 内温暖回复，后台回复后点击右上「🔄 刷新回音」即可查看）</div>`}
            </div>
          `;
        }).join('')
      : `<div style="padding:13px 14px;border-radius:12px;background:#FAF1DE;border:2px solid #2A231D;font-size:13px;color:#1E1B18;line-height:1.55">
           👩‍💼 <b>真人 HRBP：</b>嗨～这里是只属于你一个人的匿名回音匣！在隔壁「🔥 围炉说句悄悄话」或下方输入框寄出的心事，HRBP 回复后会立即显示在这里，绝不暴露任何个人信息～
         </div>`;

    return `
      <div class="hrbp-clean-shell">
        ${modeTabs}

        <div class="hrbp-clean-card">
          <div class="hrbp-row-between" style="gap:8px">
            <span style="font-size:12.5px;font-weight:800;color:#fef3c7">📬 真人 HRBP 给我的温暖回信</span>
            <div style="display:inline-flex;align-items:center;gap:8px">
              <span class="hrbp-clean-muted" style="color:#6ee7b7">🔒 1对1加密回音 · 不公开上墙</span>
              <button type="button" class="hrbp-clean-ghost" data-hrbp-action="refresh-echo-box" title="立即从后台同步最新 HRBP 回复">
                ${uiSession.echoSyncing ? '⏳ 同步中…' : '🔄 刷新回音'}
              </button>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;max-height:220px;overflow-y:auto" data-hrbp-role="bp-chat-box">
            ${unifiedTicketsHtml}
          </div>

          <div style="display:flex;gap:7px;align-items:center">
            <input type="text" class="hrbp-clean-input warm" data-hrbp-input="lh-bp" value="${esc(uiSession.lhBpDraft)}"
              placeholder="想再跟 HRBP 匿名补充一句悄悄话？直接写在这儿（零姓名工号）…" />
            <button type="button" class="hrbp-clean-cta warm compact" data-hrbp-action="send-lh-bp">
              📨 匿名发送
            </button>
          </div>

          <div class="hrbp-clean-footer">
            <span data-hrbp-role="privacy-reassurance-pill">🛡️ 前台绝对不记名 · 不足7人小队自动向上合并保护</span>
            ${uiSession.copyBannerMsg ? `<span style="color:#6ee7b7">${esc(uiSession.copyBannerMsg)}</span>` : ''}
          </div>
        </div>

        ${discreetDemoFooter}
      </div>
    `;
  }

  // =========================================================================
  // 9. 面板三：HRBP 专属极简管理台（① 匿名心声收件箱 + ② 部门晴雨简报）
  // =========================================================================

  function buildBpConsoleHtml() {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return '<div class="rule-banner">正在打开 HRBP 晴雨简报台…</div>';

    const m = computeFourMetrics();
    const sixDepts = getResolvedSixDepts();
    const funnelCards = getAnonymizedFunnelCardsForBp();
    const plainInboxItems = asArray(st.bpSecretInbox).filter(
      it => it && !it.isRootCauseFunnel && it.kind !== 'root_cause_funnel' && !it.funnelCard
    );
    const unhandledCount = funnelCards.filter(c => !c.handled).length + plainInboxItems.filter(it => !it.handled).length;

    return `
      <div class="hrbp-slot">
        <div class="grid-2" style="align-items:start">
          <div class="hrbp-card">
            <div class="hrbp-row-between" style="margin-bottom:6px">
              <span class="hrbp-card-title">① 📬 匿名心声收件箱（待回音 ${unhandledCount} 条）</span>
              <span class="tag emerald" data-hrbp-role="small-team-merge-pill">${esc(SMALL_TEAM_MERGE_BADGE)}</span>
            </div>

            <div style="display:grid;gap:6px;max-height:152px;overflow-y:auto;margin-bottom:7px" data-hrbp-role="bp-anonymized-inbox">
              ${funnelCards.map(fc => `
                <div class="hrbp-funnel-inbox-card" data-hrbp-role="bp-funnel-card" data-funnel-id="${esc(fc.id)}">
                  <div class="hrbp-row-between" style="gap:4px">
                    <span style="display:inline-flex;gap:4px;align-items:center;flex-wrap:wrap">
                      <b style="color:#fef3c7;font-size:11.5px">#${esc(fc.id)}</b>
                      <span class="tag emerald">${esc(fc.mergedParentDeptName)}</span>
                    </span>
                    <div style="display:flex;gap:4px;flex-wrap:wrap">
                      <button type="button" class="btn xs emerald" style="border-radius:999px" data-hrbp-action="pour-bp-echo-potion" data-id="${esc(fc.id)}" title="一键发送温暖回信至员工匿名回音匣">
                        💧 浇灌回音药水
                      </button>
                      <button type="button" class="btn xs blue" style="border-radius:999px" data-hrbp-action="prefill-sunlight-funnel" data-id="${esc(fc.id)}">☀️ 贴木牌</button>
                      <button type="button" class="btn xs ${fc.handled ? '' : 'primary'}" style="border-radius:999px" data-hrbp-action="mark-inbox" data-id="${esc(fc.id)}" ${fc.handled ? 'disabled' : ''}>
                        ${fc.handled ? '✓已办' : '记已办'}
                      </button>
                    </div>
                  </div>
                  <div class="hrbp-body" style="color:#fffbeb">${esc(fc.rootCauseSummary)}</div>
                  <div class="hrbp-aux" style="color:#bae6fd">${esc(fc.actionableProposal)}</div>
                </div>
              `).join('')}

              ${plainInboxItems.map(item => `
                <div style="padding:8px 11px;border-radius:12px;background:#FAF1DE;border:2px solid #2A231D">
                  <div class="hrbp-row-between" style="gap:4px">
                    <b style="color:#1E1B18;font-size:12px">#${esc(item.id)} · ${esc(item.category)}</b>
                    <div style="display:flex;gap:4px">
                      <button type="button" class="btn xs emerald" style="border-radius:999px" data-hrbp-action="pour-bp-echo-potion" data-id="${esc(item.id)}">💧 浇灌回音药水</button>
                      <button type="button" class="btn xs ${item.handled ? '' : 'primary'}" style="border-radius:999px" data-hrbp-action="mark-inbox" data-id="${esc(item.id)}" ${item.handled ? 'disabled' : ''}>
                        ${item.handled ? '✓已办' : '记已办'}
                      </button>
                    </div>
                  </div>
                  <div class="hrbp-body" style="margin-top:2px">${esc(item.summary)}</div>
                </div>
              `).join('')}
            </div>

            <div style="display:flex;gap:5px;margin-bottom:7px">
              <input type="text" class="inp" style="padding:4px 11px;font-size:11.5px;border-radius:999px"
                data-hrbp-input="bp-reply" value="${esc(uiSession.bpReplyDraft)}"
                placeholder="亲手写一句暖心回信送到灯塔匿名回音匣…" />
              <button type="button" class="btn xs primary" style="border-radius:999px;flex-shrink:0" data-hrbp-action="send-bp-reply">💌 发回音</button>
            </div>

            <div style="padding-top:6px;border-top:1px solid rgba(148,163,184,0.16)">
              <div style="font-size:11px;font-weight:700;color:#fde68a;margin-bottom:4px">☀️ 共性流程改进代贴北门大树木牌（零个人痕迹）：</div>
              <div style="display:flex;gap:5px;margin-bottom:4px">
                <input type="text" class="inp" style="flex:1;padding:4px 10px;font-size:11px;border-radius:10px"
                  data-hrbp-input="sun-topic" value="${esc(uiSession.sunTopicDraft)}" placeholder="共性卡点标题…" />
                <button type="button" class="btn xs amber" style="border-radius:999px;flex-shrink:0" data-hrbp-action="publish-sunlight">
                  ☀️ 贴木牌
                </button>
              </div>
              <input type="text" class="inp" style="width:100%;padding:4px 10px;font-size:11px;border-radius:10px"
                data-hrbp-input="sun-reply" value="${esc(uiSession.sunReplyDraft)}" placeholder="具体解决办法与预计完成时间…" />
            </div>
          </div>

          <div class="hrbp-card">
            <div class="hrbp-row-between" style="margin-bottom:6px">
              <span class="hrbp-card-title">② 🌤️ 部门晴雨简报（轻量气象 &amp; 6大母部门）</span>
              ${uiSession.copyBannerMsg
                ? `<span class="tag emerald">${esc(uiSession.copyBannerMsg)}</span>`
                : `<span class="hrbp-aux">全员 235人 · &lt;7人小队自动合并</span>`}
            </div>

            <div class="hrbp-op-stat-row" style="margin-bottom:7px">
              <div class="hrbp-op-stat">
                <span class="hrbp-aux">🌳 大树元气</span>
                <span class="hrbp-op-stat-num" style="color:#34d399">${m.treeHealth}分</span>
              </div>
              <div class="hrbp-op-stat">
                <span class="hrbp-aux">🌱 团队风气</span>
                <span class="hrbp-op-stat-num" style="color:#38bdf8">${m.culture}分</span>
              </div>
              <div class="hrbp-op-stat">
                <span class="hrbp-aux">🔥 干活士气</span>
                <span class="hrbp-op-stat-num" style="color:#fbbf24">${m.morale}分</span>
              </div>
              <div class="hrbp-op-stat">
                <span class="hrbp-aux">☀️ 方向心气</span>
                <span class="hrbp-op-stat-num" style="color:#c4b5fd">${m.confidence}%</span>
              </div>
            </div>

            <div class="hrbp-op-dept-grid" style="margin-bottom:8px">
              ${sixDepts.map(d => `
                <div class="hrbp-op-dept-item" data-parent-dept-id="${esc(d.id)}" data-headcount="${d.headcount}">
                  <div class="hrbp-row-between" style="gap:4px">
                    <b style="font-size:11px;color:#fffbeb;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(d.flag)} ${esc(d.deptName)} (${d.headcount}人)</b>
                    <span style="font-size:11px;color:#6ee7b7;font-weight:800">${d.vitality}分</span>
                  </div>
                  <div class="hrbp-op-bar-track">
                    <div class="hrbp-op-bar-fill" style="width:${Math.min(100, Math.max(20, d.vitality))}%;background:${esc(d.color)}"></div>
                  </div>
                  <div class="hrbp-aux" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                    ${d.hasMergedSmallTeam ? `🛡️含 ${esc(d.mergedSmallTeams.join('、'))}` : esc(d.weather)}
                  </div>
                </div>
              `).join('')}
            </div>

            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              <button type="button" class="hrbp-clean-cta warm compact" data-hrbp-action="export-exec-html">
                🖼️ 一键下载高管一页纸 HTML
              </button>
              <button type="button" class="btn xs emerald" style="border-radius:999px;font-weight:700" data-hrbp-action="copy-onepage-report">
                📋 复制团队IM简报
              </button>
              <button type="button" class="btn xs blue" style="border-radius:999px" data-hrbp-action="export-csv">
                📊 6母部门表(.csv)
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // 10. 容器事件委托与焦点保护响应式刷新
  // =========================================================================

  function scrollChatsToBottom(containerEl) {
    if (!containerEl) return;
    ['[data-hrbp-role="ai-chat-box"]', '[data-hrbp-role="bp-chat-box"]', '[data-hrbp-role="bp-console-chat"]'].forEach(sel => {
      const box = containerEl.querySelector(sel);
      if (box) box.scrollTop = box.scrollHeight;
    });
  }

  function bindContainerDelegation(containerEl) {
    if (!containerEl || containerEl.__hrbpDelegated) return;
    containerEl.__hrbpDelegated = true;

    containerEl.addEventListener('click', e => {
      if (!isOwnedActiveContainer(containerEl)) return;
      const btn = e.target.closest('[data-hrbp-action]');
      if (!btn || !containerEl.contains(btn) || btn.disabled) return;
      const act = btn.getAttribute('data-hrbp-action');
      const ds = getDS();
      const st = getState();

      if (act === 'sanctuary-tab') {
        uiSession.sanctuaryTab = btn.getAttribute('data-tab') || 'overview';
        renderMountedEntry(containerEl);
      } else if (act === 'select-role-perspective') {
        const rid = btn.getAttribute('data-role-id') || 'prod_builder';
        const rp = WORLD_TREE_ROLE_PERSPECTIVES.find(x => x.id === rid) || WORLD_TREE_ROLE_PERSPECTIVES[2];
        uiSession.waterRoleId = rp.id;
        uiSession.waterDim = rp.dim;
        uiSession.waterDraft = rp.text;
        if (btn.getAttribute('data-switch-water') === '1') {
          uiSession.sanctuaryTab = 'water';
        }
        renderMountedEntry(containerEl);
      } else if (act === 'upvote-bottleneck') {
        upvoteTreeBottleneckCard(btn.getAttribute('data-id'));
      } else if (act === 'select-water-dim') {
        const nextDim = resolveQualitativeDim(btn.getAttribute('data-dim') || 'confidence');
        uiSession.waterDim = nextDim.id;
        if (nextDim.starters && nextDim.starters[0]) {
          uiSession.waterDraft = nextDim.starters[0].text;
        }
        renderMountedEntry(containerEl);
      } else if (act === 'water-preset') {
        const idx = Number(btn.getAttribute('data-idx') || 0);
        const dimAttr = btn.getAttribute('data-dim');
        const dimMeta = dimAttr ? resolveQualitativeDim(dimAttr) : resolveQualitativeDim(uiSession.waterDim);
        uiSession.waterDim = dimMeta.id;
        const starter = (dimMeta.starters && dimMeta.starters[idx]) || WATER_PRESETS[idx];
        if (starter) {
          if (starter.dim) uiSession.waterDim = starter.dim;
          uiSession.waterDraft = starter.text;
          renderMountedEntry(containerEl);
        }
      } else if (act === 'toggle-blind-json') {
        uiSession.showBlindJson = !uiSession.showBlindJson;
        renderMountedEntry(containerEl);
      } else if (act === 'submit-water') {
        submitBlindWater(uiSession.waterDraft, uiSession.waterDim);
      } else if (act === 'claim-tree-mats') {
        claimTreeMaterials();
      } else if (act === 'pour-elixir') {
        pourSecretElixir(uiSession.waterDim);
      } else if (act === 'vote-sunlight') {
        voteSunlight(btn.getAttribute('data-id'), btn.getAttribute('data-vote'));
      } else if (act === 'claim-season') {
        claimSeasonMilestone();
      } else if (act === 'sim-tree-mode') {
        const mode = btn.getAttribute('data-mode');
        if (ds && mode) {
          ds.setTreeMode(mode);
          renderMountedEntry(containerEl);
        }
      } else if (act === 'drink-decoy-lighthouse') {
        drinkDecoyAtLighthouse();
      } else if (act === 'lh-mode') {
        const m = btn.getAttribute('data-mode') || 'ai';
        uiSession.lhViewMode = m;
        uiSession.showBpDemoView = false;
        if (st) st.lhMode = m;
        if (m === 'echo_shell') {
          uiSession.showLhEchoInline = true;
          if (!uiSession.currentEchoNote) {
            drawEchoShellNote({ switchMode: false });
            return;
          }
        }
        renderMountedEntry(containerEl);
        if (m === 'live_bp') {
          fetchBpEchoBoxLive({ force: true });
        }
      } else if (act === 'refresh-echo-box') {
        playSfx('water');
        renderMountedEntry(containerEl);
        fetchBpEchoBoxLive({ force: true }).then(() => {
          renderMountedEntry(containerEl);
        });
      } else if (act === 'toggle-bp-demo-view') {
        uiSession.showBpDemoView = !uiSession.showBpDemoView;
        renderMountedEntry(containerEl);
      } else if (act === 'pour-bp-echo-potion') {
        pourBpWarmEchoPotion(btn.getAttribute('data-id'));
      } else if (act === 'grandpa-refill-tea') {
        uiSession.funnelStorySource = 'tea';
        uiSession.grandpaTeaIdx = ((Number(uiSession.grandpaTeaIdx) || 0) + 1) % GRANDPA_TEA_WHISPERS.length;
        try { global.DioramaBiz?.playSfx?.('water'); } catch (_) {}
        renderMountedEntry(containerEl);
      } else if (act === 'funnel-step1-chip') {
        uiSession.funnelStep1Chip = btn.getAttribute('data-chip') || FUNNEL_STEP1_CHIPS[0];
        uiSession.funnelStorySource = 'step1';
        renderMountedEntry(containerEl);
      } else if (act === 'funnel-dim-pill') {
        const did = btn.getAttribute('data-dim-id') || 'heart';
        uiSession.funnelDimId = did;
        uiSession.funnelStorySource = 'step2_dim';
        const mapped = FUNNEL_DIM_PILLS.find(x => x.id === did);
        if (mapped) uiSession.lhDim = mapped.qualDim;
        renderMountedEntry(containerEl);
      } else if (act === 'funnel-retention-pill') {
        uiSession.funnelRetentionId = btn.getAttribute('data-ret-id') || 'stay_grow';
        uiSession.funnelStorySource = 'step2_ret';
        renderMountedEntry(containerEl);
      } else if (act === 'funnel-step3-chip') {
        uiSession.funnelStep3Chip = btn.getAttribute('data-chip') || FUNNEL_STEP3_CHIPS[0];
        uiSession.funnelStorySource = 'step3';
        renderMountedEntry(containerEl);
      } else if (act === 'submit-rootcause-funnel') {
        uiSession.funnelStorySource = 'submitted';
        submitRootCauseFunnel();
      } else if (act === 'toggle-lh-freechat') {
        uiSession.showLhFreeChat = !uiSession.showLhFreeChat;
        renderMountedEntry(containerEl);
      } else if (act === 'select-lh-dim') {
        const nextDim = resolveQualitativeDim(btn.getAttribute('data-dim') || 'confidence');
        uiSession.lhDim = nextDim.id;
        renderMountedEntry(containerEl);
      } else if (act === 'draw-echo-shell') {
        uiSession.showLhEchoInline = true;
        drawEchoShellNote({ switchMode: false });
      } else if (act === 'copy-echo-shell') {
        const n = getCurrentEchoShellNote();
        safeCopy(`🐚【海岬回音签 · ${n.title}】（${n.tip}）\n「${n.text}」`, `🐚 已把【${n.title}】复制到剪贴板，留给自己暖暖心！`);
        renderMountedEntry(containerEl);
      } else if (act === 'lh-ai-preset') {
        const idx = Number(btn.getAttribute('data-idx') || 0);
        const dimAttr = btn.getAttribute('data-dim');
        const dimMeta = dimAttr ? resolveQualitativeDim(dimAttr) : resolveQualitativeDim(uiSession.lhDim);
        uiSession.lhDim = dimMeta.id;
        const starter = (dimMeta.starters && dimMeta.starters[idx]) || LIGHTHOUSE_AI_PRESETS[idx];
        if (starter) {
          if (starter.dim) uiSession.lhDim = starter.dim;
          uiSession.lhAiDraft = starter.text;
          renderMountedEntry(containerEl);
        }
      } else if (act === 'lh-bp-preset') {
        const idx = Number(btn.getAttribute('data-idx') || 0);
        const dimAttr = btn.getAttribute('data-dim');
        const dimMeta = dimAttr ? resolveQualitativeDim(dimAttr) : resolveQualitativeDim(uiSession.lhDim);
        uiSession.lhDim = dimMeta.id;
        const starter = (dimMeta.starters && dimMeta.starters[idx]) || LIGHTHOUSE_AI_PRESETS[idx];
        if (starter) {
          if (starter.dim) uiSession.lhDim = starter.dim;
          uiSession.lhBpDraft = starter.text;
          renderMountedEntry(containerEl);
        }
      } else if (act === 'send-lh-ai') {
        sendAiLighthouseMessage(uiSession.lhAiDraft, uiSession.lhRelayBp, uiSession.lhDim);
      } else if (act === 'travel-sanctuary-pour') {
        if (global.OasisDialogue && typeof global.OasisDialogue.close === 'function') {
          global.OasisDialogue.close();
        }
        if (global.DioramaVFX && typeof global.DioramaVFX.triggerTransition === 'function' && ds) {
          global.DioramaVFX.triggerTransition('lighthouse', 'sanctuary', '北门 · 咱组大树水镜林', () => {
            ds.switchMap('sanctuary', { spawn: { x: 0.50, y: 0.64 }, viaPortal: true });
          });
        } else if (ds) {
          ds.switchMap('sanctuary', { spawn: { x: 0.50, y: 0.64 }, viaPortal: true });
        }
      } else if (act === 'toggle-bp-duty') {
        if (st) {
          st.bpLiveOnline = !st.bpLiveOnline;
          ds?.setLiveLog(st.bpLiveOnline ? '🟢 周三/周五下午真人 HR 坐班已上线！' : '🌙 已切到休息时间（可领下次聊天暗号）。');
          renderMountedEntry(containerEl);
        }
      } else if (act === 'send-lh-bp') {
        sendEmployeeLiveBpChat(uiSession.lhBpDraft, uiSession.lhDim);
      } else if (act === 'book-bp-slot') {
        bookNextBpBlindSlot();
      } else if (act === 'prism-tab') {
        uiSession.prismTab = btn.getAttribute('data-tab') || 'inbox';
        renderMountedEntry(containerEl);
      } else if (act === 'ask-copilot') {
        const q = btn.getAttribute('data-q') || 'why_attribution';
        if (st) st.hrCopilotAnswer = answerOrgCopilot(q);
        renderMountedEntry(containerEl);
      } else if (act === 'bridge-silo') {
        bridgeOnaSilo();
      } else if (act === 'visit-wandering-merchant') {
        visitWorkshopWanderingMerchant();
      } else if (act === 'open-instant-wardrobe') {
        openInstantWardrobeFromHrbp();
      } else if (act === 'toggle-sg-check') {
        toggleSgOnboardingStep(btn.getAttribute('data-step-id'));
      } else if (act === 'copy-sg-checklist') {
        copySgOnboardingChecklist();
      } else if (act === 'mark-inbox') {
        markInboxHandled(btn.getAttribute('data-id'));
      } else if (act === 'prefill-sunlight-funnel') {
        prefillSunlightFromFunnel(btn.getAttribute('data-id'));
      } else if (act === 'send-bp-reply') {
        sendBpConsoleReply(uiSession.bpReplyDraft);
      } else if (act === 'publish-sunlight') {
        publishManagerSunlight(uiSession.sunTopicDraft, uiSession.sunReplyDraft);
      } else if (act === 'copy-gentle-nudge') {
        copyGentleSunlightNudge(btn.getAttribute('data-id'));
      } else if (act === 'toggle-nudge-preview') {
        const nid = btn.getAttribute('data-id') || '';
        uiSession.expandedNudgeId = uiSession.expandedNudgeId === nid ? '' : nid;
        renderMountedEntry(containerEl);
      } else if (act === 'prefill-sunlight-pending') {
        prefillSunlightFromPending(btn.getAttribute('data-id'));
      } else if (act === 'copy-onepage-report') {
        copyOnePageReportText();
      } else if (act === 'export-exec-html') {
        downloadExecutiveHtmlReport();
      } else if (act === 'export-view-mode') {
        uiSession.exportViewMode = btn.getAttribute('data-mode') || 'visual';
        renderMountedEntry(containerEl);
      } else if (act === 'export-md') {
        exportMarkdownReport();
      } else if (act === 'export-csv') {
        exportCsvLedger();
      }
    });

    containerEl.addEventListener('input', e => {
      if (!isOwnedActiveContainer(containerEl)) return;
      const el = e.target;
      const field = el.getAttribute && el.getAttribute('data-hrbp-input');
      if (!field) return;

      if (field === 'water') {
        uiSession.waterDraft = el.value;
        const info = inspectTreeVoiceShield(el.value, uiSession.waterDim);
        const prev = containerEl.querySelector('[data-hrbp-role="wash-preview-text"]');
        if (prev) prev.textContent = info.rewritten;
        const badgeEl = containerEl.querySelector('[data-hrbp-role="wash-shield-badge"]');
        if (badgeEl) {
          badgeEl.textContent = info.shieldedCount > 0
            ? `🛡️ 已抹除 ${info.shieldedCount} 项（${info.shieldedTypes.join('·')}）`
            : '🛡️ 7层护隐已开启';
        }
        const jBox = containerEl.querySelector('[data-hrbp-role="blind-json-box"]');
        if (jBox) jBox.textContent = formatFriendlyEnvelopeText(el.value, uiSession.waterDim);
      } else if (field === 'funnel-step1') {
        uiSession.funnelStep1Text = el.value;
      } else if (field === 'funnel-step3') {
        uiSession.funnelStep3Text = el.value;
      } else if (field === 'lh-ai') {
        uiSession.lhAiDraft = el.value;
      } else if (field === 'lh-bp') {
        uiSession.lhBpDraft = el.value;
      } else if (field === 'bp-reply') {
        uiSession.bpReplyDraft = el.value;
      } else if (field === 'sun-topic') {
        uiSession.sunTopicDraft = el.value;
      } else if (field === 'sun-reply') {
        uiSession.sunReplyDraft = el.value;
      } else if (field === 'copilot') {
        uiSession.copilotCustomQuery = el.value;
      } else if (field === 'a1-scan') {
        uiSession.a1ScanInput = el.value;
        const hit = matchA1Compliance(el.value);
        if (hit) uiSession.selectedA1Code = hit.code;
      }
    });

    containerEl.addEventListener('keydown', e => {
      if (!isOwnedActiveContainer(containerEl)) return;
      if (e.key !== 'Enter' || e.shiftKey) return;
      const el = e.target;
      const field = el.getAttribute && el.getAttribute('data-hrbp-input');
      if (!field) return;
      if (field === 'lh-ai') {
        e.preventDefault();
        sendAiLighthouseMessage(uiSession.lhAiDraft, uiSession.lhRelayBp, uiSession.lhDim);
      } else if (field === 'funnel-step3') {
        e.preventDefault();
        submitRootCauseFunnel();
      } else if (field === 'lh-bp') {
        e.preventDefault();
        sendEmployeeLiveBpChat(uiSession.lhBpDraft, uiSession.lhDim);
      } else if (field === 'bp-reply') {
        e.preventDefault();
        sendBpConsoleReply(uiSession.bpReplyDraft);
      } else if (field === 'copilot') {
        e.preventDefault();
        const st = getState();
        if (st && uiSession.copilotCustomQuery.trim()) {
          st.hrCopilotAnswer = answerOrgCopilot(uiSession.copilotCustomQuery.trim());
          renderMountedEntry(containerEl);
        }
      } else if (field === 'a1-scan') {
        e.preventDefault();
        renderMountedEntry(containerEl);
      }
    });

    containerEl.addEventListener('change', e => {
      if (!isOwnedActiveContainer(containerEl)) return;
      const el = e.target;
      const chg = el.getAttribute && el.getAttribute('data-hrbp-change');
      if (!chg) return;
      const ds = getDS();
      const st = getState();

      if (chg === 'lh-relay') {
        uiSession.lhRelayBp = Boolean(el.checked);
      } else if (chg === 'decoy-pose') {
        ds?.setDecoyPose(el.value);
      } else if (chg === 'season-theme') {
        if (st) {
          st.seasonTheme = el.value;
          ds?.setLiveLog(`🎉 全组下午茶目标已切换为：${el.value}`);
          renderMountedEntry(containerEl);
        }
      }
    });
  }

  const MOUNT_OWNER_ID = 'hrbp';

  function isOwnedActiveContainer(el, expectedView) {
    if (!el || !el.isConnected) return false;
    if (typeof document !== 'undefined' && document.body && !document.body.contains(el)) return false;
    if (!el.dataset || el.dataset.mountOwner !== MOUNT_OWNER_ID) return false;
    if (expectedView && el.dataset.hrbpView && el.dataset.hrbpView !== expectedView) return false;
    return true;
  }

  function claimMountContainer(containerEl, view, opts = {}) {
    if (!containerEl) return;
    if (containerEl.dataset) {
      containerEl.dataset.mountOwner = MOUNT_OWNER_ID;
      containerEl.dataset.hrbpView = view;
    }
    mountedContainers.set(containerEl, { view, opts });
  }

  function renderMountedEntry(containerEl) {
    const entry = mountedContainers.get(containerEl);
    if (!entry || !isOwnedActiveContainer(containerEl, entry.view)) {
      if (containerEl) mountedContainers.delete(containerEl);
      return;
    }
    scrubLegacyJargonInState();
    ensureScopedStyles();
    bindContainerDelegation(containerEl);

    if (entry.view === 'sanctuary') {
      containerEl.innerHTML = buildSanctuaryHtml();
    } else if (entry.view === 'lighthouse') {
      containerEl.innerHTML = buildLighthouseHtml();
      scrollChatsToBottom(containerEl);
    } else if (entry.view === 'prism') {
      containerEl.innerHTML = buildBpConsoleHtml();
      scrollChatsToBottom(containerEl);
    }
  }

  function pruneDetachedContainers() {
    Array.from(mountedContainers.entries()).forEach(([el, entry]) => {
      if (!isOwnedActiveContainer(el, entry?.view)) {
        mountedContainers.delete(el);
      }
    });
  }

  function refreshAllMounted(forceEvenIfFocused = false) {
    pruneDetachedContainers();
    Array.from(mountedContainers.keys()).forEach(el => {
      if (!isOwnedActiveContainer(el)) {
        mountedContainers.delete(el);
        return;
      }
      if (!forceEvenIfFocused && typeof document !== 'undefined' && el.contains(document.activeElement)) {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      }
      renderMountedEntry(el);
    });
  }

  function renderSanctuaryPanel(containerEl, opts = {}) {
    if (!containerEl) return;
    if (!opts._forceLegacySanctuary && global.OasisDialogue && typeof global.OasisDialogue.mountWorldTreeWall === 'function') {
      global.OasisDialogue.mountWorldTreeWall(containerEl, opts);
      return;
    }
    const requested = opts.tab || opts.focus || opts.initialTab;
    if (requested === 'water' || requested === 'sunlight' || requested === 'overview') {
      uiSession.sanctuaryTab = requested;
    } else if (requested === 'vitals' || requested === 'wall' || requested === 'bottleneck') {
      uiSession.sanctuaryTab = 'overview';
    }
    if (opts.dim) {
      uiSession.waterDim = resolveQualitativeDim(opts.dim).id;
    }
    claimMountContainer(containerEl, 'sanctuary', opts);
    renderMountedEntry(containerEl);
  }

  function renderLighthousePanel(containerEl, opts = {}) {
    if (!containerEl) return;
    const normOpts = typeof opts === 'string' ? { mode: opts } : (opts || {});
    const reqMode = normOpts.mode || normOpts.tab;
    if (reqMode === 'ai' || reqMode === 'live_bp' || reqMode === 'echo_shell') {
      uiSession.lhViewMode = reqMode;
    } else if (reqMode === 'funnel' || reqMode === 'rootcause') {
      uiSession.lhViewMode = 'ai';
    }
    if (normOpts.dim) {
      uiSession.lhDim = resolveQualitativeDim(normOpts.dim).id;
    }
    claimMountContainer(containerEl, 'lighthouse', normOpts);
    if (reqMode === 'echo_shell') {
      uiSession.showLhEchoInline = true;
      if (normOpts.autoDraw === true) {
        drawEchoShellNote({ switchMode: false });
        return;
      }
    }
    renderMountedEntry(containerEl);
    fetchBpEchoBoxLive({ force: reqMode === 'live_bp' });
  }

  function renderBpConsole(containerEl, opts = {}) {
    if (!containerEl) return;
    const normOpts = typeof opts === 'string' ? { tab: opts } : (opts || {});
    uiSession.prismTab = 'inbox';
    claimMountContainer(containerEl, 'prism', normOpts);
    renderMountedEntry(containerEl);
  }

  // Direct Smooth Cozy 2.5D Dialogue Openers
  function openSanctuarySpiritDialogue(opts = {}) {
    if (global.OasisDialogue && typeof global.OasisDialogue.openForEntity === 'function') {
      return global.OasisDialogue.openForEntity(
        { id: 'world_tree', kind: 'world_tree', mapId: 'sanctuary', x: 0.50, y: 0.53 },
        { focus: opts.tab || opts.focus || 'overview', dim: opts.dim }
      );
    }
    if (global.OasisDialogue && typeof global.OasisDialogue.open === 'function') {
      global.OasisDialogue.open({
        id: 'world_tree',
        speaker: '🌳 咱组大树精灵（+1 公共环节共鸣墙 · 14天阳光回信）',
        portrait: 'sprites/portrait_treesoul.webp',
        lines: ['「沙沙～欢迎来北门看我！对事不对人点一下『👍 +1 我也卡在这』满7人共鸣就直推主管14天阳光回信哟～」'],
        mountCallback: el => renderSanctuaryPanel(el, opts),
      });
      return true;
    }
    return false;
  }

  function openLighthouseKeeperDialogue(opts = {}) {
    if (global.OASIS_MVP_MODE && global.OasisDialogue && typeof global.OasisDialogue.openWorldTreeDialogue === 'function') {
      return global.OasisDialogue.openWorldTreeDialogue({ initialTab: 'compose', privateMode: true });
    }
    const normOpts = typeof opts === 'string' ? { mode: opts } : (opts || {});
    const reqMode = normOpts.mode || normOpts.tab;
    const st = getState();
    uiSession.showBpDemoView = false;
    if (st && (reqMode === 'ai' || reqMode === 'live_bp' || reqMode === 'echo_shell')) {
      st.lhMode = reqMode === 'echo_shell' ? 'ai' : reqMode;
    }
    if (reqMode === 'echo_shell') {
      uiSession.showLhEchoInline = true;
      if (normOpts.autoDraw !== false && !uiSession.currentEchoNote) {
        drawEchoShellNote({ switchMode: false });
      }
    }
    if (global.OasisDialogue && typeof global.OasisDialogue.openForEntity === 'function') {
      return global.OasisDialogue.openForEntity(
        { id: 'lighthouse_keeper', kind: 'lighthouse_keeper', mapId: 'lighthouse', x: 0.29, y: 0.62 },
        normOpts
      );
    }
    if (global.OasisDialogue && typeof global.OasisDialogue.open === 'function') {
      global.OasisDialogue.open({
        id: 'lighthouse_keeper',
        speaker: '🔒 世界树 · 仅BP可见',
        portrait: 'sprites/portrait_elder.webp',
        lines: ['「全站纯匿名体验，你在这里说的心里话仅自己与真人 BP 可见～」'],
        mountCallback: el => renderLighthousePanel(el, normOpts),
      });
      return true;
    }
    return false;
  }

  function openEchoShellDialogue() {
    if (global.OASIS_MVP_MODE && global.OasisDialogue && typeof global.OasisDialogue.openWorldTreeDialogue === 'function') {
      return global.OasisDialogue.openWorldTreeDialogue({ initialTab: 'compose', privateMode: true });
    }
    uiSession.showLhEchoInline = true;
    drawEchoShellNote({ switchMode: false });
    return openLighthouseKeeperDialogue({ mode: 'echo_shell', autoDraw: false });
  }

  function openPrismConsoleDialogue(opts = {}) {
    if (global.OASIS_MVP_MODE && global.OasisDialogue && typeof global.OasisDialogue.openWorldTreeDialogue === 'function') {
      return global.OasisDialogue.openWorldTreeDialogue({ initialTab: 'compose', privateMode: true });
    }
    const normOpts = typeof opts === 'string' ? { tab: opts } : (opts || {});
    uiSession.prismTab = 'inbox';
    if (global.OasisDialogue && typeof global.OasisDialogue.open === 'function') {
      global.OasisDialogue.open({
        id: 'astral_prism',
        mood: 'violet',
        speaker: '🔐 HRBP 专属晴雨简报台',
        titleBadge: '匿名收件箱 · <7人小队自动合并',
        portrait: 'sprites/portrait_elder.webp',
        lines: ['「匿名心声收件箱与六大母部门晴雨简报（不足 7 人小团队已全部自动向上合并保护，零工号零姓名）。」'],
        mountCallback: el => renderBpConsole(el, normOpts),
      });
      return true;
    }
    return false;
  }

  const RELEVANT_STATE_PREFIXES = [
    'treeMode', 'factors', 'mats', 'secretElixirs', 'potions', 'astral', 'decoy',
    'treeMatClaimable', 'sunlightItems', 'seasonProgress', 'seasonClaimed', 'seasonTheme',
    'lhMode', 'bpLiveOnline', 'aiChat', 'bpChat', 'bpSecretInbox', 'siloBridged',
    'hrCopilotAnswer', 'a1InspectCard', 'lang', 'daily', 'activeNeighborDeptId', 'activeWorkshopDeptId',
    'neighborDepts', 'copiedPlaybookIds', 'honoredGardenDepts', 'visitedGardenDepts',
    'gardenPassportClaimed', 'prompts', 'dailyEchoShellDate', 'sgOnboardingChecks',
    'sgOnboardingRewarded', 'qualitativeFeedbackCounts', 'pizzaRole', 'myRole',
    'infoflowStatus', 'sharedAiWorkflows', 'reusedAiWorkflowIds', 'treeBottlenecks',
    'upvotedBottleneckIds', 'treeBottleneckWall', 'rootCauseFunnelCards', 'dailyRootCauseDate',
    'galleryExhibits', 'reusedGalleryIds', 'galleryArtworks', 'knowledgeGallery', 'galleryItems',
    'workAppraisals',
  ];

  function bindStateBus() {
    const ds = getDS();
    if (!ds || typeof ds.on !== 'function') return;
    scrubLegacyJargonInState();

    ds.on('state:reset', () => {
      resetEpoch += 1;
      uiSession.sanctuaryTab = 'overview';
      uiSession.showBlindJson = false;
      uiSession.waterDim = 'confidence';
      uiSession.waterRoleId = '';
      uiSession.lhDim = 'confidence';
      uiSession.lhAiDraft = '';
      uiSession.lhRelayBp = true;
      uiSession.lhBpDraft = '';
      uiSession.lhViewMode = '';
      uiSession.showLhFreeChat = false;
      uiSession.showLhEchoInline = false;
      uiSession.showBpDemoView = false;
      uiSession.funnelStep1Chip = FUNNEL_STEP1_CHIPS[0];
      uiSession.funnelStep1Text = '';
      uiSession.funnelDimId = 'heart';
      uiSession.funnelRetentionId = 'stay_grow';
      uiSession.funnelStep3Chip = FUNNEL_STEP3_CHIPS[0];
      uiSession.funnelStep3Text = '';
      uiSession.funnelStorySource = 'step1';
      uiSession.grandpaTeaIdx = 0;
      uiSession.funnelSubmitting = false;
      uiSession.lastFunnelCard = null;
      uiSession.submittedFunnelCards = [];
      uiSession.localBottleneckVoteDeltas = {};
      uiSession.localUpvotedBottleneckIds = {};
      uiSession.userCreatedBottlenecks = [];
      uiSession.qualitativeSessionCounts = { confidence: 0, morale: 0, culture: 0 };
      uiSession.bookedSlotToken = '';
      uiSession.currentEchoNote = null;
      uiSession.echoShellRewardDate = '';
      uiSession.echoShellDrawCount = 0;
      uiSession.localSgRewarded = {};
      uiSession.prismTab = 'metrics';
      uiSession.selectedA1Code = 'T01';
      uiSession.bpReplyDraft = '';
      uiSession.copilotCustomQuery = '';
      uiSession.exportViewMode = 'visual';
      uiSession.onePageCopyRewardDate = '';
      uiSession.execHtmlRewardDate = '';
      uiSession.expandedNudgeId = '';
      uiSession.gentleNudgeRewardDate = '';
      uiSession.resolvedPendingIds = [];
      uiSession.reportPreviewKind = '';
      uiSession.reportPreviewText = '';
      uiSession.copyBannerMsg = '';
      uiSession.showMailPreview = false;
      uiSession.sgMailRewardDate = '';
      scrubLegacyJargonInState();
      refreshAllMounted(true);
    });

    ds.on('save:imported', () => {
      resetEpoch += 1;
      scrubLegacyJargonInState();
      refreshAllMounted(true);
    });

    ds.on('sg:checkToggled', () => refreshAllMounted(false));
    ds.on('neighbor:honorGiftClaimed', () => refreshAllMounted(false));
    ds.on('dept:honorClaimed', () => refreshAllMounted(false));
    ds.on('neighbor:deptVisited', () => refreshAllMounted(false));
    ds.on('workshop:deptChanged', () => refreshAllMounted(false));
    ds.on('neighbor:passportUpdated', () => refreshAllMounted(false));
    ds.on('neighbor:passportClaimed', () => refreshAllMounted(false));
    ds.on('pizza:roleChanged', () => refreshAllMounted(false));
    ds.on('tree:bottleneckUpvoted', () => refreshAllMounted(false));
    ds.on('sanctuary:bottleneckAdded', () => refreshAllMounted(false));
    ds.on('sanctuary:bottleneckUpvoted', () => refreshAllMounted(false));
    ds.on('lighthouse:rootCauseSubmitted', () => refreshAllMounted(false));
    ['daily:midnightRollover', 'day:rollover', 'daily:rollover', 'daily:reset', 'date:changed'].forEach(ev => {
      ds.on(ev, payload => checkMidnightRollover(payload && (payload.ymd || payload.dateKey)));
    });
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          checkMidnightRollover();
          if (mountedContainers.size > 0) fetchBpEchoBoxLive({ force: true });
        }
      });
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('focus', () => {
          if (mountedContainers.size > 0) fetchBpEchoBoxLive({ force: true });
        });
        window.addEventListener('oasis:bp-echo', () => {
          fetchBpEchoBoxLive({ force: true });
          try { global.DioramaUI?.showWhisper?.('💌 HRBP 已回复你的灯塔树洞悄悄话，回音匣已同步更新～'); } catch (_) {}
        });
      }
    }
    ds.on('coop:bpEcho', () => {
      fetchBpEchoBoxLive({ force: true });
    });

    ds.on('astral:tick', ({ sec }) => {
      pruneDetachedContainers();
      Array.from(mountedContainers.keys()).forEach(el => {
        if (!isOwnedActiveContainer(el)) {
          mountedContainers.delete(el);
          return;
        }
        el.querySelectorAll('[data-hrbp-role="astral-sec"]').forEach(timerEl => {
          timerEl.textContent = String(Math.max(0, Math.ceil(sec)));
        });
      });
    });

    ds.on('state:changed', ({ paths }) => {
      if (!Array.isArray(paths)) return;
      const relevant = paths.some(p => RELEVANT_STATE_PREFIXES.some(pref => p === pref || p.startsWith(pref + '.')));
      if (relevant) {
        refreshAllMounted(false);
      }
    });
  }

  if (getDS()) {
    bindStateBus();
  } else if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', bindStateBus, { once: true });
  }

  function copyThreePartManagementSummary() {
    const summary = generateThreePartManagementSummary();
    markDailyTask('workshop_or_social');
    playSfx('coin');
    safeCopy(summary, '📋 已复制《三段式团队IM管理摘要》，可直接贴进工作群！');
    refreshAllMounted(true);
    return summary;
  }

  function auditResilience() {
    pruneDetachedContainers();
    const st = getState();
    const ymd = resolveSgtTodayYmd();
    const mergeAudit = getPrivacyMergedDeptBreakdown();
    const out = {
      ok: true,
      version: '21.0.0-rootcause-funnel',
      sgtYmd: ymd,
      mountedCount: mountedContainers.size,
      smallTeamPrivacyMerged: mergeAudit.standaloneUnder7Count === 0,
      minDisplayTeamSize: MIN_DISPLAY_TEAM_SIZE,
      zeroUnboundedGrowth: (
        asArray(st?.aiChat).length <= 40 &&
        asArray(st?.bpChat).length <= 40 &&
        asArray(st?.bpSecretInbox).length <= 30 &&
        asArray(st?.sunlightItems).length <= 24 &&
        asArray(st?.rootCauseFunnelCards).length <= 20
      ),
      lastCopyMethod: uiSession.lastCopyMethod,
      lastCopyFallbackUsed: Boolean(uiSession.lastCopyFallbackUsed),
      bounded: {
        aiChat: asArray(st?.aiChat).length <= 40,
        bpChat: asArray(st?.bpChat).length <= 40,
        inbox: asArray(st?.bpSecretInbox).length <= 30,
        sunlight: asArray(st?.sunlightItems).length <= 24,
        funnelCards: asArray(st?.rootCauseFunnelCards).length <= 20,
      },
    };
    Object.defineProperty(out, 'toString', { value: () => `DioramaHRBP ${out.version} (${out.sgtYmd})`, enumerable: false });
    return out;
  }

  const DioramaHRBP = {
    VERSION: '21.0.0-rootcause-funnel',
    version: '21.0.0-rootcause-funnel',
    MOUNT_OWNER_ID,
    MIN_DISPLAY_TEAM_SIZE,
    PRIVACY_REASSURANCE_PILL,
    SMALL_TEAM_MERGE_BADGE,
    FUNNEL_PRIVACY_SEAL,
    BOTTLENECK_RESONANCE_TARGET,
    Q_SURVEY_BENCHMARK_235,
    QUALITATIVE_SURVEY_DIMS,
    SMALL_PIZZA_TEAMS_MERGED,
    FUNNEL_STEP1_CHIPS,
    FUNNEL_DIM_PILLS,
    FUNNEL_RETENTION_CHECKS,
    FUNNEL_STEP3_CHIPS,
    WORLD_TREE_ROLE_PERSPECTIVES,
    DEFAULT_TREE_BOTTLENECK_WALL,
    A1_COMPLIANCE_URL,
    A1_RULES,
    SIX_SIGNATURE_DEPTS,
    SEASON_THEMES,
    DEFAULT_PENDING_SUNLIGHT_ITEMS,
    ECHO_SHELL_NOTES,
    SG_ONBOARDING_STEPS,

    // 1) Compact Smooth Rounded Window Mount Renderers
    renderSanctuaryPanel,
    renderSunlightBoard: (el, opts) => renderSanctuaryPanel(el, Object.assign({}, opts, { tab: 'sunlight' })),
    renderLighthousePanel,
    renderBpConsole,

    // 2) Direct Proximity Dialogue Openers
    openSanctuarySpiritDialogue,
    openSunlightBoardDialogue: (entity) => {
      if (global.OASIS_MVP_MODE && global.OasisDialogue && typeof global.OasisDialogue.openWorldTreeDialogue === 'function') {
        return global.OasisDialogue.openWorldTreeDialogue({ initialTab: 'announce', privateMode: false });
      }
      if (global.OasisDialogue && typeof global.OasisDialogue.openSanctuaryLeaderBoard === 'function') {
        return global.OasisDialogue.openSanctuaryLeaderBoard(entity || { id: 'sunlight_board', kind: 'sunlight_board' }, 'replies');
      }
      return openSanctuarySpiritDialogue({ tab: 'sunlight' });
    },
    openLighthouseKeeperDialogue,
    openEchoShellDialogue,
    openPrismConsoleDialogue,

    // 3) Sanctuary World Tree Actions, +1 Bottleneck Wall, 3-Dim Qualitative Attribution & Privacy Rewriter
    resolveQualitativeDim,
    getQualitativeAttributionStats,
    applySmallTeamPrivacyMerge,
    getPrivacyMergedDeptBreakdown,
    resolveMergedParentDeptForPrivacy,
    getPizzaTeamRoleReuseStats,
    getActivePizzaRolePerspective,
    getResolvedTreeBottleneckWall,
    getTreeBottleneckWall: getResolvedTreeBottleneckWall,
    upvoteTreeBottleneckCard,
    upvoteTreeBottleneck: upvoteTreeBottleneckCard,
    sanitizeAndRewriteTreeVoice,
    scrubPiiPlainText,
    inspectTreeVoiceShield,
    analyzeTreeVoicePrivacy: inspectTreeVoiceShield,
    rewriteFeedback: rewriteWorkplaceFeedback,
    buildBlindPacket: buildEnvelopePreviewObject,
    formatFriendlyEnvelope: formatFriendlyEnvelopeText,
    claimTreeMaterials,
    submitBlindWater,
    pourSecretElixir,
    voteSunlight,
    claimSeasonMilestone,

    // 4) Cliff Lighthouse Warm Tree-Hollow, Grandpa & Live HR Actions
    submitRootCauseFunnel,
    postBpWhisperLive,
    fetchBpEchoBoxLive,
    getAnonymizedFunnelCardsForBp,
    pourBpWarmEchoPotion,
    prefillSunlightFromFunnel,
    drinkDecoyAtLighthouse,
    sendAiLighthouseMessage,
    sendEmployeeLiveBpChat,
    sendBpConsoleReply,
    bookNextBpBlindSlot,
    getCurrentEchoShellNote,
    drawEchoShellNote,
    listenEchoShell: drawEchoShellNote,

    // 5) Smooth Bezier Trends, ≥7-Person Parent Dept Network, Sibling Workshop / Merchant / Wardrobe Links & Reports
    computeFourMetrics,
    getResolvedSixDepts,
    getPlaybookSharingStats,
    getGardenPassportStats,
    visitNamedDepartmentGarden,
    visitSiblingWorkshopDept: visitNamedDepartmentGarden,
    visitWorkshopWanderingMerchant,
    openInstantWardrobeOverlay: openInstantWardrobeFromHrbp,
    answerOrgCopilot,
    renderOnaNetworkSvg: renderTeamConnectionSvg,
    bridgeOnaSilo,
    matchA1Compliance,
    getA1RuleByCode,
    getSgOnboardingChecklist,
    toggleSgOnboardingStep,
    toggleSgCheckItem: toggleSgOnboardingStep,
    copySgOnboardingChecklist,
    getSgHolidayShield: (d) => safeGetSgShield(d),
    resolveSgtTodayYmd,
    checkMidnightRollover,
    syncMidnightRollover: checkMidnightRollover,
    safeCopy,
    auditResilience,
    getMemoryDiagnostics: auditResilience,
    getLastCopiedText: () => uiSession.lastCopiedText,
    publishManagerSunlight,
    getAnsweredSunlightItems,
    getPendingSunlightItems,
    buildGentleSunlightNudgeDraft,
    copyGentleSunlightNudge,
    prefillSunlightFromPending,
    markInboxHandled,
    inspectInboxA1Rule,
    generateWeeklyMarkdownReport,
    generateCsvLedger,
    generateOnePageChatDigest,
    generateThreePartManagementSummary,
    copyThreePartManagementSummary,
    generateExecutiveHtmlReport,
    downloadExecutiveHtmlReport,
    exportExecutiveHtmlReport: downloadExecutiveHtmlReport,
    copyOnePageReport: copyOnePageReportText,
    copyOnePageReportText,
    exportMarkdownReport,
    exportCsvLedger,
  };

  global.DioramaHRBP = DioramaHRBP;
  global.OasisOna = { renderOnaSvg: renderTeamConnectionSvg };
  global.OasisA1Bridge = { A1_RULES, matchSignal: matchA1Compliance };
})(typeof window !== 'undefined' ? window : globalThis);
