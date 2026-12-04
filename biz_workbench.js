/* ============================================================================
 * 《绿洲世界树（v20.0 团队IM在线状态联动 & New Pizza Team AI 实战工坊版）》
 * 绿洲 GPD & 新加坡日常干活省事神器 + 团队IM状态&Pizza角色联动 + 游走商人AI秘籍同步 + 15类密钥打码
 * File: biz_workbench.js
 * Global Export: window.DioramaBiz (compat aliases: window.OasisAudio, window.OasisBizTools)
 * Owner: @biz-productivity
 * ============================================================================ */
(function (global) {
  'use strict';

  function isPlainObj(v) {
    return Boolean(v && typeof v === 'object' && !Array.isArray(v));
  }

  function addBoundedSet(setRef, item, maxCap = 64) {
    if (!setRef) return;
    if (setRef.has(item)) return;
    if (setRef.size >= maxCap) {
      const oldest = setRef.values().next().value;
      if (oldest !== undefined) setRef.delete(oldest);
    }
    setRef.add(item);
  }

  // --------------------------------------------------------------------------
  // 0. SAFE ESCAPE, DAILY GOAL HOOK & STATE ACCESSORS (100% XSS-Proof)
  // --------------------------------------------------------------------------
  function esc(str) {
    if (global.DioramaState && typeof global.DioramaState.esc === 'function') {
      return global.DioramaState.esc(str);
    }
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeNoRankText(rawStr) {
    const tierMap = { '1': '1阶·新芽', '2': '2阶·巧匠', '3': '3阶·宗师' };
    return String(rawStr ?? '').replace(/\b\x4c([1-3])\b/g, (_, d) => tierMap[d] || '');
  }

  function getDS() {
    return global.DioramaState || null;
  }

  function getState() {
    const ds = getDS();
    return ds ? ds.state : null;
  }

  function logMsg(msg) {
    const ds = getDS();
    if (ds && typeof ds.setLiveLog === 'function') {
      ds.setLiveLog(msg);
    }
  }

  // Notify v3.0 Daily Mini-Goals (`workshop_or_social`) when using any quick business tool
  function notifyDailyProgress(actionKind) {
    const ds = getDS();
    if (!ds) return;
    try {
      if (typeof ds.completeDailyTask === 'function') {
        ds.completeDailyTask('workshop_or_social');
      }
      if (typeof ds.emit === 'function') ds.emit('biz:used', { kind: actionKind });
    } catch (_) {}
  }

  function floatRewardText(text, color) {
    try {
      const st = getState();
      if (global.DioramaEngine && typeof global.DioramaEngine.spawnFloatText === 'function' && st) {
        const px = st.playerPos ? st.playerPos.x : 0.5;
        const py = st.playerPos ? Math.max(0.12, st.playerPos.y - 0.06) : 0.44;
        global.DioramaEngine.spawnFloatText(px, py, text, color || '#fde047');
      }
    } catch (_) {}
  }

  function awardPoints(basePts, source, linkedBuildingIds) {
    const ds = getDS();
    const st = getState();
    let bonus = 0;
    if (st && Array.isArray(st.pads) && Array.isArray(linkedBuildingIds) && linkedBuildingIds.length > 0) {
      for (let i = 0; i < st.pads.length; i++) {
        const sl = st.pads[i];
        if (sl && linkedBuildingIds.includes(sl.buildingId)) {
          bonus += 4 * (Number(sl.level) || 1);
        }
      }
      bonus = Math.min(24, bonus);
    }
    const focusMult = st && st.focusRunning ? 1.25 : 1.0;
    const total = Math.max(1, Math.round((basePts + bonus) * focusMult));
    if (ds && typeof ds.addPoints === 'function') {
      ds.addPoints(total, source || 'biz_generator');
    } else if (st) {
      st.points = (st.points || 0) + total;
    }
    return { total, basePts, buildingBonus: bonus, focusBoosted: Boolean(st && st.focusRunning) };
  }

  function getBuiltBuildingSummary() {
    const st = getState();
    const counts = {};
    const maxLvByType = {};
    if (st && Array.isArray(st.pads)) {
      st.pads.forEach(sl => {
        if (!sl || !sl.buildingId) return;
        counts[sl.buildingId] = (counts[sl.buildingId] || 0) + 1;
        maxLvByType[sl.buildingId] = Math.max(maxLvByType[sl.buildingId] || 0, Number(sl.level) || 1);
      });
    }
    return { counts, maxLvByType };
  }

  // Format exact Singapore / Beijing (UTC+8) deadline regardless of local machine timezone
  function formatSgtDeadline(hoursAhead) {
    const hrs = Math.max(1, Number(hoursAhead) || 18);
    const now = new Date();
    const targetUtcMs = now.getTime() + hrs * 3600 * 1000;
    const sgtDate = new Date(targetUtcMs + 8 * 3600 * 1000);
    const yyyy = sgtDate.getUTCFullYear();
    const mm = String(sgtDate.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(sgtDate.getUTCDate()).padStart(2, '0');
    const hh = String(sgtDate.getUTCHours()).padStart(2, '0');
    const mi = String(sgtDate.getUTCMinutes()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd} ${hh}:${mi}（新加坡/北京时间 UTC+8）`;
  }

  let lastCopiedBuffer = '';
  const clipboardStats = {
    attempts: 0,
    nativeOk: 0,
    execFallbackOk: 0,
    memoryFallbackOk: 0,
  };

  function execCommandCopyFallback(content) {
    if (typeof document === 'undefined' || !document.body || typeof document.createElement !== 'function') {
      return false;
    }
    let prevFocus = null;
    try { prevFocus = document.activeElement; } catch (_) {}
    const ta = document.createElement('textarea');
    ta.value = content;
    ta.setAttribute('readonly', 'readonly');
    ta.setAttribute('aria-hidden', 'true');
    ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;z-index:-1;';
    let copied = false;
    try {
      document.body.appendChild(ta);
      ta.focus({ preventScroll: true });
      ta.select();
      if (typeof ta.setSelectionRange === 'function') {
        ta.setSelectionRange(0, content.length);
      }
      copied = Boolean(typeof document.execCommand === 'function' && document.execCommand('copy'));
    } catch (_) {
      copied = false;
    } finally {
      try {
        if (ta.parentNode) ta.parentNode.removeChild(ta);
      } catch (_) {}
      try {
        if (prevFocus && prevFocus !== document.body && typeof prevFocus.focus === 'function' && document.contains(prevFocus)) {
          prevFocus.focus({ preventScroll: true });
        }
      } catch (_) {}
    }
    return copied;
  }

  async function safeCopyClipboard(text) {
    const content = String(text ?? '');
    if (!content) return false;
    clipboardStats.attempts += 1;
    lastCopiedBuffer = content.slice(0, 16000);
    try {
      const cb = global.navigator && global.navigator.clipboard;
      if (cb && typeof cb.writeText === 'function') {
        await cb.writeText(content);
        clipboardStats.nativeOk += 1;
        return true;
      }
    } catch (_) {
      // Expected on file://, non-HTTPS intranet, or permission denied — fall through silently
    }
    if (execCommandCopyFallback(content)) {
      clipboardStats.execFallbackOk += 1;
      return true;
    }
    clipboardStats.memoryFallbackOk += 1;
    return true;
  }

  function getClipboardDiagnostics() {
    const res = {
      attempts: clipboardStats.attempts,
      nativeOk: clipboardStats.nativeOk,
      execFallbackOk: clipboardStats.execFallbackOk,
      memoryFallbackOk: clipboardStats.memoryFallbackOk,
      lastCopiedLength: lastCopiedBuffer.length,
    };
    Object.defineProperty(res, 'toString', {
      value: () => `clipboard(attempts=${res.attempts}, native=${res.nativeOk}, fallback=${res.execFallbackOk})`,
      enumerable: false,
    });
    return res;
  }

  // --------------------------------------------------------------------------
  // 1. THREE PLAIN-SPOKEN REAL WORK DELIVERABLE GENERATORS
  // --------------------------------------------------------------------------

  // ① 写张免开会拍板卡（发到团队IM群/邮件，到点没人反对就直接干，省得晚上 8 点后拉会！）
  function buildAsyncDecisionCard(paramsOrRaw, deadlineHoursArg) {
    const isObj = paramsOrRaw && typeof paramsOrRaw === 'object' && !Array.isArray(paramsOrRaw);
    const rawTopic = isObj ? paramsOrRaw.topic : paramsOrRaw;
    const topic = String(rawTopic || '').trim() || '新加坡支付渠道灰度比例从 10% 提到 50%，请确认报错自动回退的阈值。';
    const deadlineHours = Number(isObj ? paramsOrRaw.deadlineHours : deadlineHoursArg) || 18;
    const defaultPlan = String((isObj && paramsOrRaw.defaultPlan) || '').trim() ||
      '按主责同学的方案先推进；灰度期间留好一键回退开关，一旦报错率超过 0.8% 立刻自动切回旧版。';
    const ownerRole = String((isObj && paramsOrRaw.ownerRole) || '').trim() ||
      (getState()?.myRole || 'Product Builder');
    const channel = String((isObj && paramsOrRaw.channel) || 'infoflow');
    const explicitRisk = isObj ? paramsOrRaw.riskLevel : 'auto';

    const autoHighRisk = /支付|合同|权限|删除|生产|合规|EP|薪资|线上|切流|数据库|隐私|准证|清税/i.test(topic);
    const riskMode = explicitRisk && explicitRisk !== 'auto'
      ? explicitRisk
      : (autoHighRisk ? 'mid_high' : 'low');

    const riskBadge =
      riskMode === 'high' ? '🔴 高风险改动（涉及资金或法规红线，需要主责架构师回复“同意”后再上线）' :
      riskMode === 'mid_high' ? '🟠 涉及线上变动（已备好随时回退开关，到期没人反对就按默认方案走）' :
      '🟢 日常小改动（到期没人提反对意见就直接开干）';

    const dueStr = formatSgtDeadline(deadlineHours);

    if (channel === 'email') {
      return [
        `Subject: [No-Meeting Alignment · ${deadlineHours}h Window] ${topic.slice(0, 56)}${topic.length > 56 ? '…' : ''}`,
        ``,
        `Hi Team (Singapore & Beijing),`,
        ``,
        `To save everyone from a late-night call after 20:00 SGT, let's align on this item via quick written comments:`,
        ``,
        `1. What we are deciding: ${topic}`,
        `2. Risk & Rollback Note: ${riskBadge}`,
        `3. Default Plan (${ownerRole}): ${defaultPlan}`,
        `4. Comment Deadline: ${dueStr}`,
        `   → Reply to this email ONLY if you spot a blocker. If there are no objections by the deadline, we will go ahead with the Default Plan.`,
        ``,
        `---`,
        `📋【中文团队IM群同步版 · 免拉夜会】`,
        `• 要拍板的事：${topic}`,
        `• 默认怎么干：${defaultPlan}`,
        `• 提意见截止：${dueStr}（到点没人反对就直接推进啦！）`,
      ].join('\n');
    }

    return [
      `📋【免开会拍板卡 · 晚上 8 点后不拉语音会】`,
      `• 发起角色：${ownerRole}（北京 ↔ 新加坡跨组同步）`,
      `• 今天要定啥事：${topic}`,
      `• 风险与兜底：${riskBadge}`,
      `• 默认推进方案：${defaultPlan}`,
      `• 提意见截止点：请在 ${dueStr} 前直接在这条消息下面回复不同意见；${riskMode === 'high' ? '本项涉及核心红线，需主责架构师回复一句“可发”后再动手。' : '到点要是没人提卡点，咱们就不拉会了，直接按上面的默认方案干！'}`,
      `• 🌙 贴心约定：晚上 20:00 后除非线上崩了，咱们尽量发拍板卡代替临时拉会，让大伙安心休息。`,
    ].join('\n');
  }

  // 新加坡个人隐私保护与跨国时区坑实时排查器
  function scanPrivacyRisks(rawInput) {
    const text = String(rawInput || '');
    const findings = [];

    // 1. Singapore ID / Pass pattern: [STFGM] + 7 digits + checksum letter
    const nricMatches = text.match(/\b[STFGM]\d{7}[A-Z]\b/gi);
    if (nricMatches && nricMatches.length > 0) {
      const sample = nricMatches[0].toUpperCase();
      const masked = sample[0] + '****' + sample.slice(5);
      findings.push({
        severity: 'critical',
        rule: 'SG-PRIVACY-ID',
        title: `抓到没打码的新加坡身份证/准证号（共 ${nricMatches.length} 处，比如 ${masked}）`,
        fix: `新加坡个人隐私保护法规严禁在日志或前端页面直接露出完整准证号！请改成只留头尾如 \`${masked}\`。`,
      });
    }

    // 2. Singapore / International Mobile Number
    const phoneMatches = text.match(/(?:\+65[\s-]?)?\b[689]\d{3}[\s-]?\d{4}\b/g);
    if (phoneMatches && phoneMatches.length > 0) {
      findings.push({
        severity: 'high',
        rule: 'SG-PRIVACY-PHONE',
        title: `抓到没打码的新加坡手机号（共 ${phoneMatches.length} 处）`,
        fix: `页面展示和打日志时建议把中间四位遮住，改成 \`+65 **** ${phoneMatches[0].replace(/\D/g, '').slice(-4)}\`。`,
      });
    }

    // 3. Plaintext Email Address
    const emailMatches = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g);
    if (emailMatches && emailMatches.length > 0) {
      findings.push({
        severity: 'medium',
        rule: 'SG-PRIVACY-EMAIL',
        title: `抓到明文邮箱地址（共 ${emailMatches.length} 处）`,
        fix: `报错日志里别直接打印用户邮箱（可遮成 \`u***@${emailMatches[0].split('@')[1]}\`），发外部邮件记得核对收件人白名单。`,
      });
    }

    // 4. Sensitive Schema Keys / SQL Wildcard
    if (/\b(nric|fin_no|passport|base_salary|monthly_pay|bank_account|id_card|secret_key|access_token|password)\b/i.test(text) || /select\s+\*\s+from/i.test(text)) {
      findings.push({
        severity: 'high',
        rule: 'SCHEMA-PII-LEAK',
        title: '抓到敏感字段名（护照/工资/密码）或 `SELECT *` 一把梭查询',
        fix: '接口返回给前端或喂给 AI 前，务必剔除 `passport / nric / base_salary / password` 这些敏感字段，别整表全查全返。',
      });
    }

    // 5. UTC vs Asia/Singapore Timezone Drift
    if (/toISOString\(\)\.slice\(0,\s*10\)|UTC\s*00:00|cron.*0\s+0\s+\*/i.test(text)) {
      findings.push({
        severity: 'medium',
        rule: 'TZ-SGT-DRIFT',
        title: '抓到 `toISOString()` 或 UTC 零点切日期的时区坑（早上 8 点前日期会错一天！）',
        fix: '数据库存 UTC 时间戳没问题，但算截止日和新加坡放假日时，一定要明确按 `Asia/Singapore (UTC+8)` 时区来算！',
      });
    }

    return findings;
  }

  // ② 上线前查新加坡隐私漏洞 & 研发提测核对单
  function buildSpecAndEdgeCases(paramsOrRaw) {
    const isObj = paramsOrRaw && typeof paramsOrRaw === 'object' && !Array.isArray(paramsOrRaw);
    const feat = String(isObj ? paramsOrRaw.feature : paramsOrRaw || '').trim() ||
      '支持 HR 一键给新加坡外包发签证续签提醒邮件（排查样例：准证号 S8912345D，电话 +65 9123 4567）';
    const hasOutbound = Boolean((isObj && paramsOrRaw.hasOutbound) || /邮件|通知|供应商|外包|客户|外发|webhook|团队IM/i.test(feat));
    const hasCronTz = Boolean((isObj && paramsOrRaw.hasCronTz) || /定时|截止|账期|日历|公假|SLA|续签|toISOString|UTC/i.test(feat));
    const hasLlm = Boolean((isObj && paramsOrRaw.hasLlm) || /AI|大模型|Agent|Prompt|提问词|生成|提取|总结/i.test(feat));

    const privacyFindings = scanPrivacyRisks(feat);

    const checks = [
      `1. [手抖连点防重发] 网卡或用户连点两下按钮时，后端要拦住重复请求，绝不能给客户或外包连发两封一模一样的通知。`,
      `2. [新加坡时区与假日] ${hasCronTz ? '检测到日期计算：' : ''}所有截止时间和定时提醒统一按新加坡/北京时间（UTC+8）算，别直接拿 \`toISOString().slice(0,10)\` 导致早上 8 点前差一天。`,
    ];

    if (hasOutbound) {
      checks.push(`3. [外发邮件防发错人] 检查收件箱后缀白名单（比如只允许发给 \`@adecco.com / @oasis-partner.example\`），测试环境一律拦截别真发出去。`);
    }
    if (hasLlm) {
      checks.push(`${checks.length + 1}. [AI 卡慢兜底] 要是大模型超过 5 秒没回或者格式乱了，自动切回固定文字模板，别让页面一直转圈卡死。`);
    }
    checks.push(`${checks.length + 1}. [新加坡隐私红线] 日志、浏览器缓存和报错截图里，绝不留完整的新加坡准证号（NRIC/FIN）、护照号、手机号和工资数字。`);

    const scanSection = privacyFindings.length > 0
      ? [
          `🚨【自动抓虫结果：发现 ${privacyFindings.length} 个隐私或时区隐患，上线前快改掉！】`,
          ...privacyFindings.map((f, idx) => `  ${idx + 1}) [${f.rule}] ${f.title}\n     👉 怎么改：${f.fix}`),
        ].join('\n')
      : [
          `🛡️【自动抓虫结果：✅ 没发现明文新加坡身份证号和手机号泄漏】`,
          `  👉 顺手提醒：打日志前记得保留自动打码函数（比如 \`S****345D\`），省心又安全。`,
        ].join('\n');

    return [
      `🛡️【上线前隐私漏洞排查 & 产品研发互对清单】`,
      `▶ 检查的功能 / 代码片段：${feat}`,
      ``,
      scanSection,
      ``,
      `✅ 提测通过标准（产品和研发花 1 分钟对一下）：`,
      `• 正常情况：权限对的人点操作，一次成功，页面清楚提示改了啥；`,
      `• 极端情况：连点按钮不重发、早上 00:00–08:00 跨时区不串日期、外包接口超时有明确报错提示；`,
      `• 安全底线：F12 网络面板和后台日志里看不到任何没打码的个人隐私字段。`,
      ``,
      `🔧 研发自查备忘：`,
      ...checks,
    ].join('\n');
  }

  // ③ 一键写中英催办邮件（催 Adecco/合作机构办签证清税 · 申请弹性办公 · 跟进海外客户）
  function buildSgBilingualEmail(paramsOrRaw, sceneArg) {
    const isObj = paramsOrRaw && typeof paramsOrRaw === 'object' && !Array.isArray(paramsOrRaw);
    const pts = String(isObj ? paramsOrRaw.points : paramsOrRaw || '').trim() ||
      '请在本周五下午 17:30 前核对 3 位下月到期同事的 EP 续签递交进度，并把人力部（MOM）的申请回执号发给我们。';
    const rawScene = String((isObj ? paramsOrRaw.scene : sceneArg) || 'vendor');
    const partner = String((isObj && paramsOrRaw.partner) || '').trim();
    const deadline = String((isObj && paramsOrRaw.deadline) || 'this Friday, 17:30 SGT');

    const templates = {
      vendor: {
        to: 'sg-visa-ops@adecco.com; hr-sg@oasis-partner.example',
        subj: '[Action Required] Singapore EP/DP Renewal Status Check (SGT)',
        en: [
          `Hi ${partner || 'Global HR Partner Team'},`,
          ``,
          `Hope your week is going well! Following up on our Singapore visa renewal tracker (staying ahead of MOM's 60-day renewal window), could you please share an update on the item below by ${deadline}?`,
          ``,
          `• Item to Confirm: ${pts}`,
          ``,
          `Please send over the MOM submission reference number once filed, or flag any missing documents early so we can help follow up right away. Thanks so much for your help!`,
          ``,
          `Best regards,`,
          `Singapore Operations Team`,
        ].join('\n'),
        memo: `语气礼貌但把截止时间和人力部（MOM）提前 60 天递交节点卡得很清楚，默认填好了 Adecco 和合作机构对接邮箱，复制就能发！`,
      },
      vendor_ir21: {
        to: 'payroll-sg@adecco.com; tax-compliance-sg@oasis-partner.example',
        subj: '[Urgent Check] Singapore Tax Clearance (Form IR21) & Final Pay Hold — ITA s68(2)',
        en: [
          `Hi ${partner || 'Adecco Payroll & Tax Team'},`,
          ``,
          `Per Singapore IRAS tax clearance rules for departing foreign employees (Form IR21 must be filed at least 30 days ahead and final pay held until clearance), please confirm the following by ${deadline}:`,
          ``,
          `• Item to Verify: ${pts}`,
          ``,
          `Kindly confirm in writing that the final pay hold is active in payroll, and share the IRAS filing reference number as soon as submitted. Please wait for the official IRAS clearance letter before releasing withheld pay.`,
          ``,
          `Best regards,`,
          `Singapore HR & Operations Team`,
        ].join('\n'),
        memo: `专门用来盯外籍员工离职清税（IR21 提前 30 天申报 + 暂时锁住最后一笔工资等税局放行），防止外包漏锁工资踩法规红线。`,
      },
      fwa: {
        to: partner || 'Cross-Border Product & Tech Team (SG / BJ)',
        subj: '[TG-FWAR Alignment] Flexible Work Schedule & Core Collaboration Hours (SGT)',
        en: [
          `Hi ${partner || 'Team'},`,
          ``,
          `Following Singapore's Tripartite Guidelines on Flexible Work Arrangement Requests (TG-FWAR) and our team's focus on real output over late-night hours, here is our aligned arrangement:`,
          ``,
          `• Schedule Details: ${pts}`,
          ``,
          `How we'll keep collaboration smooth (4-week trial):`,
          `1. Core Overlap Hours: 10:30–17:30 SGT so Singapore and Beijing teammates can sync easily;`,
          `2. Quiet Evenings: After 20:00 SGT, we use written No-Meeting Decision Cards instead of ad-hoc voice calls;`,
          `3. Check-in Date: We will review progress and team feedback together by ${deadline}.`,
          ``,
          `Warm regards,`,
          `Team Lead & HR Partner`,
        ].join('\n'),
        memo: `贴合新加坡《弹性工作安排三方指引 (TG-FWAR)》要求：写清了白天核心对接时段和 4 周试跑复盘点，礼貌规范不生硬。`,
      },
      gtm: {
        to: partner || 'Partner Team',
        subj: '[Follow-Up] Singapore Project Next Steps & Data Privacy Confirmation (SGT)',
        en: [
          `Dear ${partner || 'Partner Team'},`,
          ``,
          `Great speaking with you earlier! Based on our live rollout experience in Singapore, here is a quick summary of our next steps by ${deadline}:`,
          ``,
          `• Next Steps & Scope: ${pts}`,
          ``,
          `All user data handling strictly follows Singapore personal data privacy protection rules. Please let us know if your procurement or billing team needs any supporting documents from our side.`,
          ``,
          `Best regards,`,
          `International Business Team`,
        ].join('\n'),
        memo: `适合跟进新加坡和东南亚客户：用新加坡已落地案例做背书，顺带给客户吃下隐私安全定心丸。`,
      },
    };

    const normalizedKey = rawScene === 'vendor_ep' ? 'vendor' : rawScene;
    const picked = templates[normalizedKey] || templates.vendor;

    return [
      `To: ${picked.to}`,
      `Subject: ${picked.subj}`,
      ``,
      picked.en,
      ``,
      `--------------------------------------------------`,
      `💬【中文群里同步话术（发团队IM群直接粘这段）】`,
      `• 跟进事项：${pts}`,
      `• 约定反馈时间：${deadline}`,
      `• 小贴士：${picked.memo}`,
    ].join('\n');
  }

  // --------------------------------------------------------------------------
  // 2. SIX DOWN-TO-EARTH WORKPLACE JUDGMENT QUIZZES (Zero Academic Jargon!)
  // --------------------------------------------------------------------------
  const ROLE_DILEMMAS = Object.freeze([
    {
      id: 'd_pb_1',
      role: 'Product Builder',
      badge: '巧用小工具 × 守住隐私线',
      scenario: '新加坡运营同事急着周五前从几十份外包合同里挑出到期日，找后端排期开发要等两周。换作是你怎么干最聪明？',
      options: [
        { k: 'A', txt: '老老实实写十几页需求文档，排队等下个月研发有空再做', best: false, fb: '😅 太慢啦！等排上期黄花菜都凉了，运营同学这周五还得熬夜手抄表格。' },
        { k: 'B', txt: '先用公司内网工具搭个自动提取小模板，拿几份抹掉姓名身份证的假样本跑通，好用了再找研发做正式版', best: true, fb: '🎉 太懂行了！既没把真实隐私外泄，又在一天内帮同事解决了燃眉之急！' },
        { k: 'C', txt: '把带着员工身份证号和工资的真合同，直接全贴进外网免费聊天网页里提取', best: false, fb: '🚨 千万使不得！把真身份证和工资传到外网，直接踩中新加坡个人隐私法规和公司安全高压线！' },
      ],
    },
    {
      id: 'd_pb_2',
      role: 'Product Builder',
      badge: '先测常见题 × 答不上来转人工',
      scenario: '给东南亚商家用的智能客服后天就要小范围试用了，但遇到新加坡中英夹杂（Singlish）的问法偶尔会胡说八道。你咋拍板？',
      options: [
        { k: 'A', txt: '在提示词里狂加 50 个感叹号写“绝对不准胡说！”，然后直接放开给全量用户用', best: false, fb: '😅 光靠感叹号吓唬大模型可不管用，提示词越啰嗦它反而越容易懵圈。' },
        { k: 'B', txt: '先整理 50 个最常被问到的中英混杂真问题测一遍，再设个“没把握就自动转人工客服”的开关，稳稳当当小流量试用', best: true, fb: '🎉 漂亮！做 AI 功能最靠谱的就是“拿真题打分 + 兜不住时自动转人工”，不坑用户也不耽误上线！' },
        { k: 'C', txt: '一直憋着不上线，非要调到一万个刁钻问题 100% 全对才肯发版', best: false, fb: '😅 AI 本来就不可能一辈子不犯错，靠转人工开关兜住底线就能早点上线收真实反馈啦。' },
      ],
    },
    {
      id: 'd_arch_1',
      role: 'Architect',
      badge: '跨国时区不串天 × 假日免打扰',
      scenario: '后台有个每天半夜按服务器 UTC 00:00 跑的自动催办任务，结果新加坡同事总是一大早 8 点刚醒或者公休假日收到催办弹窗，报表日期还老错一天。咋彻底修好？',
      options: [
        { k: 'A', txt: '让前端同学在网页显示时手写个 `+8 小时` 凑合一下', best: false, fb: '😅 治标不治本呀，导出来的表格和早上乱弹消息的毛病还是没改掉。' },
        { k: 'B', txt: '数据库照存标准时间戳，发通知和切日期的地方统一认准新加坡时区（UTC+8）和当地法定假日表，再加个防重复发送锁', best: true, fb: '🎉 大神级手笔！以后就算再接入欧美或日本团队，改个时区配置就能跑得稳稳当当，还不扰民！' },
        { k: 'C', txt: '直接把公司所有数据库服务器的系统时间强行改成新加坡时间', best: false, fb: '😅 别冲动！服务器系统时间一乱改，以后跟别的国家系统对账能把人查疯。' },
      ],
    },
    {
      id: 'd_arch_2',
      role: 'Architect',
      badge: '既要好查错 × 又不漏隐私',
      scenario: '查线上支付偶发超时的时候需要看请求记录，但请求里带着新加坡用户的手机号、邮箱和证件号。日志该怎么打最稳妥？',
      options: [
        { k: 'A', txt: '图省事直接把整个请求原封不动明文存进日志库留 3 个月', best: false, fb: '🚨 太危险了！日志库好多人能查，明文存身份证和手机号一旦漏出去就是大事故。' },
        { k: 'B', txt: '在写日志的地方统一加个自动打码小工具（只留订单追踪号和手机后四位），既能顺着单号秒查问题，又一点隐私都不露', best: true, fb: '🎉 稳准狠！代码里自动打码比靠口头提醒管用一百倍，查 bug 和保安全两不误！' },
        { k: 'C', txt: '干脆把线上所有日志全关了，以后出问题全靠让客户录屏发过来猜', best: false, fb: '😅 那半夜真出故障可就两眼一抹黑，急得直挠头也查不出哪儿卡住了。' },
      ],
    },
    {
      id: 'd_bd_1',
      role: 'Business Driver',
      badge: '用新加坡好口碑打开东南亚',
      scenario: '咱们的一款企业工具在新加坡谈下了几家大客户，下季度准备去印尼和马来西亚开拓新客户。怎么打最靠谱？',
      options: [
        { k: 'A', txt: '把新加坡英文官网直接机器翻译成印尼语，照搬刷信用卡自助买单的路子狂投广告', best: false, fb: '😅 踩坑啦！东南亚很多大企业买软件看重本地数据合规和对公合同打款，光机翻网页没人敢下单。' },
        { k: 'B', txt: '拿新加坡大客户案例当金字招牌，提前摸清当地数据存放规定和企业打款习惯，找当地靠谱伙伴一起敲门', best: true, fb: '🎉 老练！既有新加坡标杆撑场面，又贴合当地政企客户的规矩，成单率翻倍！' },
        { k: 'C', txt: '把产品打包甩给当地一家代理商全权卖，咱们自己再也不跟最终客户打交道', best: false, fb: '😅 全甩手不管的话，客户到底觉得哪儿好用、明年还续不续费咱们全不知道，太被动啦。' },
      ],
    },
    {
      id: 'd_bd_2',
      role: 'Business Driver',
      badge: '别拉无效夜会 × 发卡直接定',
      scenario: '周四晚上 21:30，合作方突然问下周宣传图里的一句文案要不要微调（完全不急着今晚改），牵涉北京和新加坡 8 位同事。你咋办？',
      options: [
        { k: 'A', txt: '二话不说在群里 @所有人 拉紧急语音会，把刚洗完澡的 8 个人全喊上线聊到半夜 11 点半', best: false, fb: '😅 大伙刚准备休息充电呢！这种不急的小事其实不用拉语音会，发张《免开会拍板卡》异步留言对齐又快又贴心！' },
        { k: 'B', txt: '花 2 分钟写张《免开会拍板卡》发群里：写明你建议改哪几个字，明天中午 12 点前没人反对就直接定稿', best: true, fb: '🎉 神仙队友！事情推得明明白白，又没打扰大家下班陪家人休息，全组都想给你买奶茶！' },
        { k: 'C', txt: '装没看见直接不回消息，拖到下周三开周会的时候再说', best: false, fb: '😅 一声不吭拖一周太耽误事儿啦，其实发张拍板卡明天中午就能顺顺当当敲定。' },
      ],
    },
  ]);

  // Friendly Starter Prompts Cleanup (If state still holds stiff v2 titles, upgrade them gently in-memory on read)
  const HUMAN_PROMPT_PRESETS = Object.freeze({
    p1: {
      title: '需求提测前，帮我揪出漏想的异常情况',
      body: '请帮我挑刺下面这段需求，直接说人话列出：1) 用户手抖连点、断网、没权限时会咋样；2) 新加坡时区（UTC+8）和多语言会不会显示超长截断；3) 3条简明提测核对点：\n【把你的需求贴在这儿】',
    },
    p2: {
      title: '给新加坡外包（Adecco/合作机构）写礼貌催进度双语邮件',
      body: '请把下面这件事写成一封得体、清楚的新加坡职场英文跟进邮件（顺带附一段中文群同步摘要），写明期望周五下午前给准信：\n【把要催的事贴在这儿】',
    },
    p3: {
      title: '代码上线前，扫一眼有没有漏打码的新加坡身份证/手机号',
      body: '请帮我检查下面这段接口字段或日志代码，看看有没有把新加坡身份证（NRIC/FIN）、手机号、邮箱、工资直接明文吐出来，并给我一段打码修改代码：\n【把代码或JSON贴在这儿】',
    },
    p4: {
      title: '写一份清爽的新加坡弹性办公（错峰/居家）申请与配合方案',
      body: '请结合新加坡弹性办公指引（TG-FWAR），帮我把下面的错峰/远程办公想法写成一封让老板放心的沟通方案（包含白天 10:30-17:30 核心在线对接时段与交付目标）：\n【写下你的申请原因与时间安排】',
    },
    p5: {
      title: '线上小故障复盘：不甩锅，5分钟理清怎么防下次再犯',
      body: '请根据下面的故障经过，用不追责、只解决问题的语气帮我整理：1) 影响了谁、几分钟恢复的（标明新加坡/北京时间）；2) 真正卡在哪一步；3) 接下来加哪两个自动开关防止人肉犯错：\n【贴上故障聊天记录或时间线】',
    },
    p6: {
      title: '把群里上百条七嘴八舌的聊天，30秒理成待办清单',
      body: '请帮我把下面这串团队IM群聊天记录浓缩成三句话：1) 已经拍板定下来的事；2) 还没吵出结果需要老板拍板的点；3) 谁在周几前要做啥：\n【把群聊记录贴在这儿】',
    },
  });

  function getHumanPromptDisplay(p) {
    if (p && HUMAN_PROMPT_PRESETS[p.id] && /Criteria|Blameless|Schema|SLA/i.test(String(p.title) + ' ' + String(p.body))) {
      return Object.assign({}, p, HUMAN_PROMPT_PRESETS[p.id]);
    }
    return p;
  }

  // --------------------------------------------------------------------------
  // 3. SIX-DIORAMA PROCEDURAL WEB AUDIO SOUNDSCAPE ENGINE (Zero External Files!)
  // --------------------------------------------------------------------------
  const SOUND_PROFILES = Object.freeze({
    studio: {
      id: 'studio',
      nameZh: '💻 部门工区 · 轻柔敲键盘声与窗边木风铃',
      nameEn: '💻 Dept Wing · Cozy Keycaps & Wood Chimes',
      scale: [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 659.25],
      noiseFilterType: 'lowpass',
      noiseFreq: 520,
      noiseGain: 0.14,
      lfoHz: 0.08,
      lfoDepth: 90,
      droneNotes: [130.81, 196.00],
      droneGain: 0.016,
      intervalMs: 2100,
    },
    plaza: {
      id: 'plaza',
      nameZh: '🏛️ 中央广场 · 阳光喷泉流水与轻快铜铃',
      nameEn: '🏛️ Central Plaza · Sunlit Fountain & Chimes',
      scale: [293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25],
      noiseFilterType: 'bandpass',
      noiseFreq: 580,
      noiseGain: 0.10,
      lfoHz: 0.10,
      lfoDepth: 110,
      droneNotes: [146.83, 220.00],
      droneGain: 0.015,
      intervalMs: 1900,
    },
    sanctuary: {
      id: 'sanctuary',
      nameZh: '🌳 大树下 · 森林水滴叮咚与微风声',
      nameEn: '🌳 Sanctuary · Forest Water Drops & Breeze',
      scale: [293.66, 329.63, 392.00, 440.00, 587.33, 659.25, 783.99],
      noiseFilterType: 'bandpass',
      noiseFreq: 340,
      noiseGain: 0.08,
      lfoHz: 0.06,
      lfoDepth: 75,
      droneNotes: [130.81, 196.00, 246.94],
      droneGain: 0.032,
      intervalMs: 1850,
    },
    workshop: {
      id: 'workshop',
      nameZh: '🏗️ 盖房小院 · 暖暖炉火噼啪与水车木琴',
      nameEn: '🏗️ Workshop · Warm Hearth & Waterwheel',
      scale: [293.66, 329.63, 369.99, 440.00, 493.88, 587.33],
      noiseFilterType: 'bandpass',
      noiseFreq: 680,
      noiseGain: 0.12,
      lfoHz: 0.18,
      lfoDepth: 140,
      droneNotes: [146.83, 220.00],
      droneGain: 0.020,
      intervalMs: 1450,
    },
    bazaar: {
      id: 'bazaar',
      nameZh: '🏮 商队晚风 · 暖风灯笼与轻快拨弦小调',
      nameEn: '🏮 Merchant Caravan · Evening Breeze & Plucked Tune',
      scale: [196.00, 220.00, 261.63, 293.66, 349.23, 392.00, 440.00],
      noiseFilterType: 'lowpass',
      noiseFreq: 310,
      noiseGain: 0.11,
      lfoHz: 0.09,
      lfoDepth: 80,
      droneNotes: [146.83, 220.00],
      droneGain: 0.026,
      intervalMs: 1650,
    },
    lighthouse: {
      id: 'lighthouse',
      nameZh: '🌊 海边灯塔 · 哗哗海浪拍岸与远方海钟',
      nameEn: '🌊 Lighthouse · Ocean Waves & Distant Bell',
      scale: [220.00, 261.63, 329.63, 392.00, 493.88],
      noiseFilterType: 'lowpass',
      noiseFreq: 430,
      noiseGain: 0.30,
      lfoHz: 0.11,
      lfoDepth: 270,
      droneNotes: [110.00, 164.81],
      droneGain: 0.022,
      intervalMs: 3200,
    },
    neighbor: {
      id: 'neighbor',
      nameZh: '🌿 绿洲晴风 · 晴空微风与清脆小鸟叫',
      nameEn: '🌿 Sunny Oasis · Breeze & Birds',
      scale: [349.23, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99],
      noiseFilterType: 'bandpass',
      noiseFreq: 760,
      noiseGain: 0.10,
      lfoHz: 0.14,
      lfoDepth: 190,
      droneNotes: [174.61, 261.63],
      droneGain: 0.015,
      intervalMs: 1950,
    },
    wardrobe: {
      id: 'wardrobe',
      nameZh: '👗 随身衣橱 · 丝绒八音盒圆舞曲与星光风铃',
      nameEn: '👗 Avatar Wardrobe · Velvet Music-Box & Chimes',
      scale: [329.63, 392.00, 493.88, 523.25, 587.33, 659.25, 783.99, 987.77],
      noiseFilterType: 'lowpass',
      noiseFreq: 440,
      noiseGain: 0.06,
      lfoHz: 0.07,
      lfoDepth: 65,
      droneNotes: [196.00, 246.94, 293.66],
      droneGain: 0.018,
      intervalMs: 1550,
    },
  });

  const AudioEngine = (function () {
    let ctx = null;
    let ambientOn = false;
    let currentSceneId = 'studio';
    let masterVolume = 0.36;
    let masterGain = null;
    let pinkBuffer = null;
    let activePatch = null;
    let lastTypeSfxAt = 0;

    function ensureCtx() {
      try {
        if (!ctx) {
          const AC = global.AudioContext || global.webkitAudioContext;
          if (!AC) return null;
          ctx = new AC();
        }
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          ctx.resume().catch(() => {});
        }
        return ctx;
      } catch (_) {
        return null;
      }
    }

    function getPinkNoiseBuffer(ac) {
      if (pinkBuffer) return pinkBuffer;
      const bufLen = ac.sampleRate * 4;
      const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
      const out = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufLen; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.042;
        b6 = w * 0.115926;
      }
      pinkBuffer = buf;
      return pinkBuffer;
    }

    function teardownPatch(patch, fadeSec = 0.38) {
      if (!patch) return;
      if (patch.motifTimer) {
        clearInterval(patch.motifTimer);
        patch.motifTimer = null;
      }
      if (patch.subTimer) {
        clearInterval(patch.subTimer);
        patch.subTimer = null;
      }
      try {
        if (patch.bus && ctx) {
          const now = ctx.currentTime;
          patch.bus.gain.cancelScheduledValues(now);
          patch.bus.gain.setValueAtTime(Math.max(0.0001, patch.bus.gain.value || 0.01), now);
          patch.bus.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
        }
      } catch (_) {}
      setTimeout(() => {
        (patch.sources || []).forEach(src => {
          try { src.stop(); } catch (_) {}
          try { src.disconnect(); } catch (_) {}
        });
        try { if (patch.bus) patch.bus.disconnect(); } catch (_) {}
      }, Math.ceil(fadeSec * 1000) + 60);
    }

    function triggerDioramaMotif(ac, prof, destBus, echoSend) {
      if (!ambientOn || !ac) return;
      const now = ac.currentTime;
      const st = getState();
      const treeMode = st ? st.treeMode : 'thriving';

      try {
        if (prof.id === 'sanctuary') {
          const baseFreq = treeMode === 'petrified'
            ? 880 + Math.random() * 520
            : 660 + Math.random() * 480;
          const dropOsc = ac.createOscillator();
          dropOsc.type = 'sine';
          dropOsc.frequency.setValueAtTime(baseFreq * 0.78, now);
          dropOsc.frequency.exponentialRampToValueAtTime(baseFreq * 1.32, now + 0.085);
          const dg = ac.createGain();
          dg.gain.setValueAtTime(0.0001, now);
          dg.gain.linearRampToValueAtTime(0.065, now + 0.012);
          dg.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
          dropOsc.connect(dg);
          dg.connect(destBus);
          dg.connect(echoSend);
          dropOsc.start(now);
          dropOsc.stop(now + 1.5);
          return;
        }

        if (prof.id === 'lighthouse') {
          const isBell = Math.random() > 0.42;
          const freq = isBell
            ? prof.scale[Math.floor(Math.random() * prof.scale.length)] * 2
            : 110.0;
          const osc = ac.createOscillator();
          osc.type = isBell ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          const flt = ac.createBiquadFilter();
          flt.type = 'lowpass';
          flt.frequency.setValueAtTime(isBell ? 1400 : 320, now);
          const g = ac.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(isBell ? 0.05 : 0.045, now + (isBell ? 0.03 : 0.65));
          g.gain.exponentialRampToValueAtTime(0.0001, now + (isBell ? 2.6 : 3.1));
          osc.connect(flt);
          flt.connect(g);
          g.connect(destBus);
          g.connect(echoSend);
          osc.start(now);
          osc.stop(now + 3.2);
          return;
        }

        if (prof.id === 'wardrobe') {
          // Dreamy Boutique Celesta / Music-Box Double Arpeggio
          const i0 = Math.floor(Math.random() * (prof.scale.length - 2));
          [prof.scale[i0], prof.scale[i0 + 2]].forEach((hz, idx) => {
            const t0 = now + idx * 0.14;
            const osc = ac.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(hz, t0);
            const overtone = ac.createOscillator();
            overtone.type = 'sine';
            overtone.frequency.setValueAtTime(hz * 2, t0);
            const g = ac.createGain();
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.linearRampToValueAtTime(0.052, t0 + 0.014);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.55);
            const og = ac.createGain();
            og.gain.setValueAtTime(0.0001, t0);
            og.gain.linearRampToValueAtTime(0.016, t0 + 0.01);
            og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
            osc.connect(g);
            overtone.connect(og);
            g.connect(destBus);
            g.connect(echoSend);
            og.connect(destBus);
            osc.start(t0);
            overtone.start(t0);
            osc.stop(t0 + 1.6);
            overtone.stop(t0 + 0.6);
          });
          return;
        }

        if (prof.id === 'neighbor') {
          const deptId = st && st.activeNeighborDeptId ? String(st.activeNeighborDeptId) : 'dept_agent';
          const pitchMult =
            deptId === 'dept_search' ? 1.0 :
            deptId === 'dept_agent' ? 1.12 :
            deptId === 'dept_growth' ? 1.06 :
            deptId === 'dept_multimodal' ? 0.89 :
            deptId === 'dept_sg_local' ? 1.18 : 0.94;
          if (Math.random() < 0.52) {
            [0, 0.13].forEach((offset, idx) => {
              const osc = ac.createOscillator();
              osc.type = 'sine';
              const f0 = (idx === 0 ? 1320 : 1568) * pitchMult;
              osc.frequency.setValueAtTime(f0, now + offset);
              osc.frequency.exponentialRampToValueAtTime(f0 * 1.25, now + offset + 0.06);
              osc.frequency.exponentialRampToValueAtTime(f0 * 0.92, now + offset + 0.11);
              const g = ac.createGain();
              g.gain.setValueAtTime(0.0001, now + offset);
              g.gain.linearRampToValueAtTime(0.038, now + offset + 0.015);
              g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.16);
              osc.connect(g);
              g.connect(destBus);
              g.connect(echoSend);
              osc.start(now + offset);
              osc.stop(now + offset + 0.18);
            });
            return;
          }
        }

        if (prof.id === 'bazaar') {
          const f = prof.scale[Math.floor(Math.random() * prof.scale.length)];
          const osc = ac.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, now);
          const lp = ac.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(1500, now);
          lp.frequency.exponentialRampToValueAtTime(340, now + 0.85);
          const g = ac.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.072, now + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 1.7);
          osc.connect(lp);
          lp.connect(g);
          g.connect(destBus);
          g.connect(echoSend);
          osc.start(now);
          osc.stop(now + 1.8);
          return;
        }

        if (prof.id === 'workshop') {
          const f = prof.scale[Math.floor(Math.random() * prof.scale.length)];
          const osc = ac.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, now);
          const g = ac.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.068, now + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
          osc.connect(g);
          g.connect(destBus);
          g.connect(echoSend);
          osc.start(now);
          osc.stop(now + 1.0);
          return;
        }

        const freq = prof.scale[Math.floor(Math.random() * prof.scale.length)];
        const osc = ac.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.058, now + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
        osc.connect(g);
        g.connect(destBus);
        g.connect(echoSend);
        osc.start(now);
        osc.stop(now + 2.5);
      } catch (_) {}
    }

    function mountScenePatch(sceneId) {
      const ac = ensureCtx();
      if (!ac || !ambientOn) return;
      const prof = SOUND_PROFILES[sceneId] || SOUND_PROFILES.studio;
      currentSceneId = prof.id;

      if (!masterGain) {
        masterGain = ac.createGain();
        masterGain.gain.setValueAtTime(masterVolume, ac.currentTime);
        masterGain.connect(ac.destination);
      }

      if (activePatch) {
        teardownPatch(activePatch, 0.42);
        activePatch = null;
      }

      const now = ac.currentTime;
      const bus = ac.createGain();
      bus.gain.setValueAtTime(0.0001, now);
      bus.gain.exponentialRampToValueAtTime(1.0, now + 0.42);
      bus.connect(masterGain);

      const sources = [];

      const noiseSrc = ac.createBufferSource();
      noiseSrc.buffer = getPinkNoiseBuffer(ac);
      noiseSrc.loop = true;

      const noiseFilter = ac.createBiquadFilter();
      noiseFilter.type = prof.noiseFilterType;
      noiseFilter.frequency.setValueAtTime(prof.noiseFreq, now);
      if (prof.noiseFilterType === 'bandpass') {
        noiseFilter.Q.setValueAtTime(0.85, now);
      }

      const noiseGainNode = ac.createGain();
      noiseGainNode.gain.setValueAtTime(prof.noiseGain, now);

      const lfo = ac.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(prof.lfoHz, now);
      const lfoGain = ac.createGain();
      lfoGain.gain.setValueAtTime(prof.lfoDepth, now);
      lfo.connect(lfoGain);
      lfoGain.connect(noiseFilter.frequency);

      noiseSrc.connect(noiseFilter);
      noiseFilter.connect(noiseGainNode);
      noiseGainNode.connect(bus);
      noiseSrc.start(now);
      lfo.start(now);
      sources.push(noiseSrc, lfo);

      (prof.droneNotes || []).forEach((hz, idx) => {
        const dOsc = ac.createOscillator();
        dOsc.type = 'sine';
        dOsc.frequency.setValueAtTime(hz, now);
        const dGain = ac.createGain();
        dGain.gain.setValueAtTime((prof.droneGain || 0.018) * (idx === 0 ? 1 : 0.65), now);
        dOsc.connect(dGain);
        dGain.connect(bus);
        dOsc.start(now);
        sources.push(dOsc);
      });

      const delay = ac.createDelay(1.0);
      delay.delayTime.setValueAtTime(prof.id === 'sanctuary' ? 0.44 : 0.34, now);
      const fb = ac.createGain();
      fb.gain.setValueAtTime(prof.id === 'sanctuary' ? 0.38 : 0.28, now);
      const echoLp = ac.createBiquadFilter();
      echoLp.type = 'lowpass';
      echoLp.frequency.setValueAtTime(1050, now);
      delay.connect(echoLp);
      echoLp.connect(fb);
      fb.connect(delay);
      echoLp.connect(bus);

      setTimeout(() => {
        if (activePatch && activePatch.sceneId === prof.id) {
          triggerDioramaMotif(ac, prof, bus, delay);
        }
      }, 90);

      const motifTimer = setInterval(() => {
        if (!ambientOn || !ctx) return;
        if (Math.random() < 0.25) return;
        triggerDioramaMotif(ac, prof, bus, delay);
      }, prof.intervalMs);

      let subTimer = null;
      if (prof.id === 'studio' || prof.id === 'workshop') {
        subTimer = setInterval(() => {
          if (!ambientOn || !ctx || Math.random() < 0.45) return;
          try {
            const tNow = ctx.currentTime;
            const tickOsc = ac.createOscillator();
            tickOsc.type = 'triangle';
            tickOsc.frequency.setValueAtTime(prof.id === 'workshop' ? (900 + Math.random() * 700) : (1600 + Math.random() * 600), tNow);
            const tg = ac.createGain();
            tg.gain.setValueAtTime(0.012, tNow);
            tg.gain.exponentialRampToValueAtTime(0.0001, tNow + 0.028);
            tickOsc.connect(tg);
            tg.connect(bus);
            tickOsc.start(tNow);
            tickOsc.stop(tNow + 0.032);
          } catch (_) {}
        }, prof.id === 'workshop' ? 620 : 880);
      }

      activePatch = {
        sceneId: prof.id,
        bus,
        sources,
        motifTimer,
        subTimer,
      };
    }

    function isGlobalAudioMuted() {
      const ds = getDS();
      if (ds && typeof ds.isAudioMuted === 'function') {
        return Boolean(ds.isAudioMuted());
      }
      const st = getState();
      return Boolean(st && st.audioMuted);
    }

    function start(sceneId) {
      if (isGlobalAudioMuted()) {
        stop();
        return false;
      }
      const ac = ensureCtx();
      if (!ac) return false;
      ambientOn = true;
      const st = getState();
      if (st) st.soundOn = true;
      const targetScene = sceneId || (st && st.currentMap) || currentSceneId || 'studio';
      mountScenePatch(targetScene);
      const ds = getDS();
      if (ds && typeof ds.emit === 'function') {
        ds.emit('audio:changed', { on: true, sceneId: currentSceneId, profile: SOUND_PROFILES[currentSceneId] });
      }
      return true;
    }

    function stop() {
      ambientOn = false;
      const st = getState();
      if (st) st.soundOn = false;
      if (activePatch) {
        teardownPatch(activePatch, 0.08);
        activePatch = null;
      }
      const ds = getDS();
      if (ds && typeof ds.emit === 'function') {
        ds.emit('audio:changed', { on: false, sceneId: currentSceneId, profile: SOUND_PROFILES[currentSceneId] });
      }
      return false;
    }

    function toggle() {
      if (isGlobalAudioMuted()) {
        stop();
        logMsg('🔇 当前已在百宝箱开启全局静音护航（开放工区零发声，解除静音后即可播放白噪音）。');
        return false;
      }
      if (ambientOn) {
        stop();
        logMsg('🔇 已关掉背景白噪音。');
        return false;
      }
      const st = getState();
      const mapId = (st && st.currentMap) || 'studio';
      start(mapId);
      const prof = SOUND_PROFILES[mapId] || SOUND_PROFILES.studio;
      logMsg(`🎧 已打开背景音：【${prof.nameZh}】（去别的地图会自动换声音哦）`);
      return true;
    }

    function setScene(mapId) {
      if (!SOUND_PROFILES[mapId]) return;
      if (isGlobalAudioMuted()) {
        currentSceneId = mapId;
        if (ambientOn || activePatch) stop();
        return;
      }
      if (currentSceneId === mapId && (!ambientOn || (activePatch && activePatch.sceneId === mapId))) {
        return;
      }
      const prev = currentSceneId;
      currentSceneId = mapId;
      if (ambientOn) {
        mountScenePatch(mapId);
        if (prev !== mapId) {
          playSfx('portal');
        }
      }
    }

    function setVolume(val0to1) {
      masterVolume = Math.max(0.02, Math.min(1.0, Number(val0to1) || 0.36));
      if (masterGain && ctx) {
        try {
          masterGain.gain.setTargetAtTime(isGlobalAudioMuted() ? 0.0001 : masterVolume, ctx.currentTime, 0.08);
        } catch (_) {}
      }
    }

    function playSfx(kind) {
      if (isGlobalAudioMuted()) return false;
      if (!ambientOn) return false;
      const ac = ensureCtx();
      if (!ac) return false;
      try {
        const now = ac.currentTime;
        if (kind === 'type') {
          const ms = Date.now();
          if (ms - lastTypeSfxAt < 42) return;
          lastTypeSfxAt = ms;
          const osc = ac.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(580 + Math.random() * 140, now);
          const g = ac.createGain();
          g.gain.setValueAtTime(0.022, now);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
          osc.connect(g);
          g.connect(ac.destination);
          osc.start(now);
          osc.stop(now + 0.04);
          return;
        }

        const presets = {
          water:         { wave: 'sine',     notes: [523.25, 659.25, 783.99], step: 0.065, dur: 0.45, gain: 0.065 },
          build:         { wave: 'triangle', notes: [329.63, 440.00, 587.33], step: 0.065, dur: 0.46, gain: 0.072 },
          upgrade:       { wave: 'triangle', notes: [440.00, 554.37, 659.25, 880.00], step: 0.055, dur: 0.48, gain: 0.072 },
          astral:        { wave: 'sine',     notes: [440.00, 554.37, 659.25, 880.00], step: 0.06, dur: 0.55, gain: 0.062 },
          portal:        { wave: 'sine',     notes: [392.00, 493.88, 587.33, 783.99], step: 0.055, dur: 0.52, gain: 0.055 },
          trade:         { wave: 'triangle', notes: [587.33, 880.00], step: 0.055, dur: 0.36, gain: 0.065 },
          coin:          { wave: 'sine',     notes: [659.25, 987.77, 1318.51], step: 0.048, dur: 0.38, gain: 0.065 },
          reward:        { wave: 'sine',     notes: [523.25, 659.25, 1046.50], step: 0.055, dur: 0.42, gain: 0.065 },
          success:       { wave: 'sine',     notes: [523.25, 659.25, 783.99, 1046.50], step: 0.055, dur: 0.45, gain: 0.065 },
          click:         { wave: 'triangle', notes: [523.25], step: 0.03, dur: 0.14, gain: 0.04 },
          error:         { wave: 'sawtooth', notes: [220.00, 185.00], step: 0.07, dur: 0.25, gain: 0.04 },
          dialogue_open: { wave: 'sine',     notes: [392.00, 523.25], step: 0.045, dur: 0.26, gain: 0.045 },
          choice:        { wave: 'triangle', notes: [493.88, 659.25], step: 0.04,  dur: 0.22, gain: 0.045 },
          dress:         { wave: 'sine',     notes: [523.25, 659.25, 783.99, 987.77], step: 0.048, dur: 0.42, gain: 0.058 },
          outfit:        { wave: 'sine',     notes: [523.25, 659.25, 783.99, 987.77], step: 0.048, dur: 0.42, gain: 0.058 },
          sparkle:       { wave: 'sine',     notes: [783.99, 1046.50, 1318.51], step: 0.045, dur: 0.38, gain: 0.055 },
          unlock:        { wave: 'sine',     notes: [440.00, 554.37, 659.25, 880.00, 1108.73], step: 0.055, dur: 0.52, gain: 0.068 },
          camera:        { wave: 'triangle', notes: [880.00, 1174.66], step: 0.032, dur: 0.18, gain: 0.05 },
          snapshot:      { wave: 'triangle', notes: [880.00, 1174.66, 1567.98], step: 0.034, dur: 0.24, gain: 0.054 },
          polaroid:      { wave: 'triangle', notes: [880.00, 1174.66, 1567.98], step: 0.034, dur: 0.24, gain: 0.054 },
          tea:           { wave: 'sine',     notes: [523.25, 659.25, 783.99, 1046.50], step: 0.055, dur: 0.42, gain: 0.058 },
          achievement:   { wave: 'sine',     notes: [523.25, 659.25, 783.99, 1046.50, 1318.51], step: 0.058, dur: 0.56, gain: 0.068 },
          badge:         { wave: 'sine',     notes: [523.25, 659.25, 783.99, 1046.50, 1318.51], step: 0.058, dur: 0.56, gain: 0.068 },
          voucher:       { wave: 'triangle', notes: [587.33, 783.99, 1174.66], step: 0.05, dur: 0.4, gain: 0.062 },
          gacha:         { wave: 'sine',     notes: [523.25, 659.25, 783.99, 987.77, 1318.51, 1567.98], step: 0.052, dur: 0.54, gain: 0.068 },
          tour:          { wave: 'sine',     notes: [523.25, 659.25, 783.99], step: 0.05, dur: 0.36, gain: 0.05 },
          honor:         { wave: 'sine',     notes: [440.00, 554.37, 659.25, 880.00, 1108.73], step: 0.056, dur: 0.56, gain: 0.068 },
          clink:         { wave: 'triangle', notes: [1046.50, 1318.51, 1567.98], step: 0.042, dur: 0.36, gain: 0.058 },
          shell:         { wave: 'sine',     notes: [392.00, 587.33, 783.99], step: 0.075, dur: 0.58, gain: 0.055 },
          friend:        { wave: 'sine',     notes: [392.00, 493.88, 587.33, 783.99], step: 0.06, dur: 0.48, gain: 0.062 },
          bridge:        { wave: 'sine',     notes: [440.00, 523.25, 659.25], step: 0.05, dur: 0.36, gain: 0.05 },
          pomodoro_done: { wave: 'sine',     notes: [523.25, 659.25, 783.99, 1046.50], step: 0.11, dur: 1.1, gain: 0.075 },
        };
        const p = presets[kind] || presets.dialogue_open;
        p.notes.forEach((f, idx) => {
          const t0 = now + idx * p.step;
          const osc = ac.createOscillator();
          osc.type = p.wave;
          osc.frequency.setValueAtTime(f, t0);
          const g = ac.createGain();
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(p.gain, t0 + 0.018);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + p.dur);
          osc.connect(g);
          g.connect(ac.destination);
          osc.start(t0);
          osc.stop(t0 + p.dur + 0.04);
        });
        return true;
      } catch (_) {
        return false;
      }
    }

    return {
      SOUND_PROFILES,
      toggle,
      start,
      stop,
      setScene,
      setVolume,
      getVolume: () => masterVolume,
      getCurrentScene: () => currentSceneId,
      getCurrentProfile: () => SOUND_PROFILES[currentSceneId] || SOUND_PROFILES.studio,
      isOn: () => ambientOn && !isGlobalAudioMuted(),
      isMuted: isGlobalAudioMuted,
      sfx: playSfx,
    };
  })();

  // --------------------------------------------------------------------------
  // 4. STATE ACTIONS & ANTI-FARMING GUARDS (#RT-04 HARDENED)
  // --------------------------------------------------------------------------
  const GEN_REWARD_COOLDOWN_MS = 30000;
  const PROMPT_PUB_COOLDOWN_MS = 30000;
  const solvedDilemmas = new Set();
  const rewardedPromptCopies = new Set();
  const seenGeneratorFingerprints = new Set();
  const seenPublishedPrompts = new Set();
  const seenMerchantWorkflows = new Set();
  const rewardedNeighborPrompts = new Set();
  const pendingBountyTimers = new Set();
  let lastGenRewardAt = 0;
  let lastPromptPubRewardAt = 0;
  let merchantWorkflowCursor = 0;
  let tzInviteRewardedDate = '';
  let weeklyReportRewardedDate = '';
  let statusSignRewardedDate = '';
  let handoffRewardedDate = '';
  let meetingNoteRewardedDate = '';
  let localDeskHistoryFallback = [];

  // Four-Color Hall Presence Statuses & Plain-Spoken Role / Cute Avatar Contracts
  const INFOFLOW_STATUS_SPECS = Object.freeze([
    {
      key: 'focus',
      aliases: ['focus', 'online', 'online_focus'],
      label: '🟢 专注干活中',
      pillLabel: '🟢专注干活',
      icon: '🟢',
      shortText: '专注干活中',
      presence: 'online',
      matchRx: /专注|干活|在线|focus|online/i,
    },
    {
      key: 'collab',
      aliases: ['collab', 'discuss', 'chat', 'sync'],
      label: '🟡 随时可聊',
      pillLabel: '🟡随时可聊',
      icon: '🟡',
      shortText: '随时可聊',
      presence: 'online',
      matchRx: /随时可聊|可聊|协作|讨论|collab|discuss|chat|sync/i,
    },
    {
      key: 'ai_pair',
      aliases: ['ai_pair', 'ai_build', 'ai', 'pair'],
      label: '🟣 AI结对中',
      pillLabel: '🟣AI结对中',
      icon: '🟣',
      shortText: 'AI结对中',
      presence: 'dnd',
      matchRx: /ai|结对|构建|pair|build/i,
    },
    {
      key: 'break',
      aliases: ['break', 'recharge', 'coffee', 'kopi_o', 'rest'],
      label: '🔵 喝茶休息中',
      pillLabel: '🔵喝茶休息',
      icon: '🔵',
      shortText: '喝茶休息中',
      presence: 'kopi_o',
      matchRx: /喝茶|休息|小憩|充电|咖啡|茶|break|recharge|coffee|kopi|rest/i,
    },
  ]);

  const AVATAR_SPECIES_FALLBACK = Object.freeze([
    { id: 'otter',       icon: '🦦', name: '小水獭',     label: '🦦 小水獭' },
    { id: 'capybara',    icon: '🦫', name: '卡皮巴拉',   label: '🦫 卡皮巴拉' },
    { id: 'shiba',       icon: '🐕', name: '元气柴犬',   label: '🐕 元气柴犬' },
    { id: 'redpanda',    icon: '🦊', name: '小熊猫',     label: '🦊 小熊猫' },
    { id: 'cat',         icon: '🐱', name: '奶糖三花猫', label: '🐱 奶糖三花猫' },
    { id: 'bunny',       icon: '🐰', name: '粉耳兔',     label: '🐰 粉耳兔' },
    { id: 'corgi',       icon: '🐶', name: '短腿柯基',   label: '🐶 短腿柯基' },
    { id: 'goose',       icon: '🦢', name: '大白鹅',     label: '🦢 大白鹅' },
    { id: 'nailong',     icon: '🐲', name: '软萌小奶龙', label: '🐲 软萌小奶龙' },
    { id: 'cloudspirit', icon: '☁️', name: '棉花糖云团', label: '☁️ 棉花糖云团' },
  ]);

  const PIZZA_ROLE_SPECS = Object.freeze([
    {
      id: 'prod_builder',
      aliases: ['prod_builder', 'product_builder', 'ProdBuilder', 'Product Builder', '产品巧匠'],
      code: 'ProdBuilder',
      legacyRole: 'Product Builder',
      badge: '🚀 产品巧匠',
      icon: '🚀',
      matchRx: /prod|builder|产品|巧匠/i,
    },
    {
      id: 'architect',
      aliases: ['architect', 'Architect', '技术架构'],
      code: 'Architect',
      legacyRole: 'Architect',
      badge: '🏗️ 技术架构',
      icon: '🏗️',
      matchRx: /arch|架构|技术/i,
    },
    {
      id: 'biz_driver',
      aliases: ['biz_driver', 'BizDriver', 'Business Driver', '业务拓展'],
      code: 'BizDriver',
      legacyRole: 'Business Driver',
      badge: '🧭 业务拓展',
      icon: '🧭',
      matchRx: /biz|driver|business|业务|商业|拓展/i,
    },
  ]);

  function plainRoleTag(rawRole) {
    const sp = PIZZA_ROLE_SPECS.find(x => x.id === rawRole || x.aliases.includes(String(rawRole || '')) || x.matchRx.test(String(rawRole || '')));
    return sp ? sp.badge : sanitizeNoRankText(rawRole || '🚀 产品巧匠');
  }

  const DEFAULT_PIZZA_WORKFLOWS = Object.freeze({
    prod_builder: [
      {
        title: '需求提测前异常边界与狮城多语种防爆框 AI 自检流',
        desc: '把需求草稿与弹窗文案喂给 AI，30 秒输出：手抖连点防重、UTC+8 时区跨天边界、中英马来语超长防截断及 3 条提测核对点。',
      },
      {
        title: '群聊百条讨论 30 秒浓缩拍板结论与待办清单工作流',
        desc: '粘贴跨地区群聊记录，自动归拢为：已敲定结论、待拍板分歧点、对应责任搭子与新加坡时间节点，省去拉会对齐。',
      },
    ],
    architect: [
      {
        title: '跨机房慢查询定位与灰度一键回退核对 AI 工作流',
        desc: '脱敏粘贴报错与耗时日志，区分北京与新加坡机房网络时延，定位前 2 个瓶颈点并生成带自动回退阈值的灰度核对单。',
      },
      {
        title: '上线前配置比对与 15 类隐私凭证防泄漏巡检流',
        desc: '比对测试与生产环境配置差异，自动扫描日志打印点中的准证、手机号与接口密钥，输出零明文残留的加固补丁。',
      },
    ],
    biz_driver: [
      {
        title: '东南亚客户沟通纪要转中英双语跟进方案工作流',
        desc: '输入客户诉求要点，结合新加坡落地标杆与本地隐私合规说明，一键生成得体自然的中英双语跟进邮件与下周推进节奏。',
      },
      {
        title: '海外投放转化周度亮点归拢与下周测试动作生成流',
        desc: '汇总本周各渠道投放数字，3 分钟提炼跑赢基准的素材特征、成本波动原因及下周优先验证的 2 项具体动作。',
      },
    ],
  });

  const uiSession = {
    activeTab: 'generators', // 'desk_suite' | 'tz_clock' | 'generators' | 'prompts' | 'dilemmas' | 'bounties' | 'audio_focus'
    genKind: 'rfc',          // 'rfc' | 'spec' | 'sg_mail'
    genOutByKind: { rfc: '', spec: '', sg_mail: '' },
    dilemmaRole: 'ALL',
    lastRewardNotice: '',
    infoflowStatus: '',
    pizzaRoleId: '',
    deskTab: 'todo',         // 'todo' | 'mask' | 'tz_clock'
    todoSubMode: 'daily',    // 'daily' | 'weekly' | 'handoff'
    weeklyReportFormat: 'plain', // 'plain' | 'doc'
    deskSummaryPreview: '',
    weeklyReportPreview: '',
    handoffPreview: '',
    handoffWindowKey: 'tomorrow_1d',
    handoffBuddyName: '',
    handoffNote: '',
    meetingNote: {
      topic: '新加坡支付新版本灰度放量拍板',
      decision: '周四 15:00 SGT 先放量 50%，异常率超 0.8% 一键切回旧版',
      owner: '阿呆 & D-08 主责同学（周四 17:00 前群内贴监控截图）',
    },
    statusSignKey: 'coding',
    statusSignNote: '',
    deskMaskRaw: '报错排查：拉库 https://deploy:GitTok_9988@icode.example.com/gpd/app.git 会话 Cookie: BDUSS=BdussSec9988; STOKEN=Stok7766 登录头 Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1aWQiOjg4fQ.sigX99 密钥 bce-v3/ALTAK-9876543210/sk99 连接 mysql://app:Prod#2026@10.24.18.9:3306 免密 ssh-rsa AAAAB3NzaC1yc2EAAAADAQAB 客户 13812345678 (+65 9123 4567) 准证 G1234567N 护照 E1234567A 卡号 6222021234567890 邮箱 zhang@example.com',
    deskReplyDraft: '今晚十点的临时会改成发文档对齐吧，我明早第一时间跟进',
    deskReplyPreset: 'cancel_night_call',
    deskStarSearch: '',
    deskNotice: '',
    tzClock: {
      sgtHour: 16,
      sgtMinute: 30,
      durationMins: 25,
      weekday: '周四',
      topic: '下周新加坡新功能灰度与跨国接口联调确认',
      includeLondon: true,
      includeUsWest: true,
    },
    rfcForm: {
      topic: '周四新加坡支付渠道灰度比例从 10% 提到 50%，请北京风控同学确认报错回退阈值，省得今晚 10 点半再拉会',
      defaultPlan: '按主责同学的方案推进；灰度期留好一键回退开关，一旦异常率超 0.8% 秒级切回旧版。',
      deadlineHours: 18,
      riskLevel: 'auto',
      channel: 'infoflow',
    },
    specForm: {
      feature: '给新加坡外包发签证续签提醒邮件（试着贴段代码查漏洞：{"emp_nric":"S8912345D","mobile":"+65 9123 4567","due":new Date().toISOString().slice(0,10)}）',
      hasOutbound: true,
      hasCronTz: true,
      hasLlm: true,
    },
    sgForm: {
      scene: 'vendor',
      partner: 'Global HR Partner 签证人事对接组',
      points: '请帮忙核对下个月即将到期的 3 位新加坡同事 EP 续签递交进度，周五下班前把人力部（MOM）回执编号发我们一下。',
      deadline: 'this Friday, 17:30 SGT',
    },
  };

  function resetRuntimeGuards() {
    solvedDilemmas.clear();
    rewardedPromptCopies.clear();
    seenGeneratorFingerprints.clear();
    seenPublishedPrompts.clear();
    seenMerchantWorkflows.clear();
    rewardedNeighborPrompts.clear();
    pendingBountyTimers.forEach(tm => {
      try { clearTimeout(tm); } catch (_) {}
    });
    pendingBountyTimers.clear();
    cancelPendingScheduledRefresh();
    lastGenRewardAt = 0;
    lastPromptPubRewardAt = 0;
    merchantWorkflowCursor = 0;
    tzInviteRewardedDate = '';
    weeklyReportRewardedDate = '';
    statusSignRewardedDate = '';
    handoffRewardedDate = '';
    meetingNoteRewardedDate = '';
    localDeskHistoryFallback = [];
    uiSession.genOutByKind = { rfc: '', spec: '', sg_mail: '' };
    uiSession.lastRewardNotice = '';
    uiSession.infoflowStatus = '';
    uiSession.pizzaRoleId = '';
    uiSession.deskNotice = '';
    uiSession.deskSummaryPreview = '';
    uiSession.weeklyReportPreview = '';
    uiSession.handoffPreview = '';
  }

  function resolveExternalInfoflowId(spec) {
    const ds = getDS();
    const cat = ds && (ds.INFOFLOW_STATUSES || ds.INFOFLOW_STATUS_MAP || ds.INFOFLOW_MODES);
    if (Array.isArray(cat)) {
      const hit = cat.find(item => item && spec.matchRx.test(`${item.id || ''} ${item.label || item.name || ''}`));
      if (hit && hit.id) return String(hit.id);
    } else if (isPlainObj(cat)) {
      for (const [k, v] of Object.entries(cat)) {
        const txt = isPlainObj(v) ? `${k} ${v.id || ''} ${v.label || v.name || ''}` : `${k} ${v || ''}`;
        if (spec.matchRx.test(txt)) return String((isPlainObj(v) && v.id) || k);
      }
    }
    return spec.key;
  }

  function getActiveInfoflowSpec(st) {
    const ds = getDS();
    const target = st || getState();
    let raw = null;
    if (ds && typeof ds.getInfoflowStatusInfo === 'function') {
      try { raw = ds.getInfoflowStatusInfo(); } catch (_) {}
    } else if (ds && typeof ds.getInfoflowStatus === 'function') {
      try { raw = ds.getInfoflowStatus(); } catch (_) {}
    }
    if (raw == null && target) {
      raw = target.infoflowStatus || uiSession.infoflowStatus || target.myPresence || 'focus';
    }
    const rawStr = isPlainObj(raw)
      ? String(raw.statusId || raw.id || raw.key || raw.status || raw.labelZh || raw.label || 'focus')
      : String(raw || 'focus');
    const exact = INFOFLOW_STATUS_SPECS.find(sp => sp.key === rawStr || sp.aliases.includes(rawStr));
    if (exact) return exact;
    const matched = INFOFLOW_STATUS_SPECS.find(sp => sp.matchRx.test(rawStr));
    return matched || INFOFLOW_STATUS_SPECS[0];
  }

  function setWorkbenchInfoflowStatus(statusKeyOrId) {
    const ds = getDS();
    const st = getState();
    const q = String(statusKeyOrId || 'online').trim();
    const spec = INFOFLOW_STATUS_SPECS.find(sp => sp.key === q || sp.aliases.includes(q) || sp.matchRx.test(q)) || INFOFLOW_STATUS_SPECS[0];
    const primaryId = resolveExternalInfoflowId(spec);
    const candidates = Array.from(new Set([primaryId, ...spec.aliases]));

    let res = null;
    if (ds && typeof ds.setInfoflowStatus === 'function') {
      const prevVal = st ? st.infoflowStatus : undefined;
      for (let i = 0; i < candidates.length; i++) {
        res = ds.setInfoflowStatus(candidates[i]);
        const rejected = Boolean(res && typeof res === 'object' && res.ok === false);
        const unchangedUnrecognized = Boolean(st && 'infoflowStatus' in st && st.infoflowStatus === prevVal && !candidates.includes(prevVal));
        if (!rejected && !unchangedUnrecognized) break;
      }
    } else if (st) {
      st.infoflowStatus = primaryId;
      st.myPresence = spec.presence;
    }

    uiSession.infoflowStatus = spec.key;
    notifyDailyProgress('biz_tool');
    AudioEngine.sfx('choice');
    const msg = `💬 在线状态已切换为【${spec.label}】`;
    uiSession.deskNotice = msg;
    uiSession.lastRewardNotice = msg;
    logMsg(msg);
    refreshMountedContainers();
    return { ok: true, statusKey: spec.key, statusId: primaryId, label: spec.label, result: res };
  }

  function getSafeOasisTierProgress(st) {
    const ds = getDS();
    const target = st || getState();
    if (ds && typeof ds.getOasisTierProgress === 'function') {
      try {
        const raw = ds.getOasisTierProgress();
        if (raw && typeof raw === 'object') {
          const tierNum = raw.tierNum === 3 ? 3 : (raw.tierNum === 2 ? 2 : 1);
          const fallbackBadge = tierNum === 3 ? '👑 3阶·宗师' : (tierNum === 2 ? '🌟 2阶·巧匠' : '🌱 1阶·新芽');
          return {
            tierNum,
            tierBadge: sanitizeNoRankText(raw.tierBadge || fallbackBadge),
            tierTitle: sanitizeNoRankText(raw.tierTitle || fallbackBadge),
            exp: Math.max(0, Number(raw.exp) || 0),
            nextExp: Math.max(1, Number(raw.nextExp) || 100),
            pct: Math.max(0, Math.min(100, Math.round(Number(raw.pct) || 0))),
            isMax: Boolean(raw.isMax || tierNum >= 3),
            nextHint: sanitizeNoRankText(raw.nextHint || '日常打卡与分享好工具即可稳步进阶'),
          };
        }
      } catch (_) {}
    }
    const pts = Math.max(0, Number(target && target.points) || 0);
    const uploads = Math.max(0, Number(target && target.aiWorkflowUploadCount) || 0);
    const exp = pts + uploads * 120;
    if (exp >= 1200 || uploads >= 12) {
      return {
        tierNum: 3,
        tierBadge: '👑 3阶·宗师',
        tierTitle: '高阶·绿洲共创宗师',
        exp,
        nextExp: 1200,
        pct: 100,
        isMax: true,
        nextHint: '已达最高 3 阶·宗师！可解锁全部精选礼遇',
      };
    }
    if (exp >= 360 || uploads >= 3) {
      const pct = Math.min(99, Math.max(8, Math.round(((exp - 360) / (1200 - 360)) * 100)));
      return {
        tierNum: 2,
        tierBadge: '🌟 2阶·巧匠',
        tierTitle: '进阶·绿洲巧匠',
        exp,
        nextExp: 1200,
        pct,
        isMax: false,
        nextHint: `进阶进度 ${pct}% · 继续积累作品与积分即可升至 3阶·宗师`,
      };
    }
    const pct = Math.min(99, Math.max(5, Math.round((exp / 360) * 100)));
    return {
      tierNum: 1,
      tierBadge: '🌱 1阶·新芽',
      tierTitle: '初阶·绿洲新芽',
      exp,
      nextExp: 360,
      pct,
      isMax: false,
      nextHint: `成长进度 ${pct}% · 完成今日小事或分享工具即可升至 2阶·巧匠`,
    };
  }

  function getSafeAvatarSpeciesList() {
    const ds = getDS();
    if (ds && Array.isArray(ds.AVATAR_SPECIES_LIST) && ds.AVATAR_SPECIES_LIST.length > 0) {
      return ds.AVATAR_SPECIES_LIST;
    }
    return AVATAR_SPECIES_FALLBACK;
  }

  function getSafeAvatarSpeciesInfo(st) {
    const target = st || getState();
    const list = getSafeAvatarSpeciesList();
    const curId = String((target && target.avatarSpecies) || 'otter').trim().toLowerCase();
    const hit = list.find(item => item && String(item.id || '').toLowerCase() === curId) || list[0] || AVATAR_SPECIES_FALLBACK[0];
    const name = String(hit.name || hit.nameZh || hit.label || '小水獭').replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+\s*/, '').trim() || '小水獭';
    const icon = String(hit.icon || hit.emoji || '🦦').trim();
    return {
      id: String(hit.id || 'otter'),
      icon,
      name,
      label: `${icon} ${name}`,
      shortLabel: `${name}`,
    };
  }

  function randomizeWorkbenchAvatarSpecies() {
    const ds = getDS();
    const st = getState();
    let res = null;
    if (ds && typeof ds.randomizeAvatarSpecies === 'function') {
      try { res = ds.randomizeAvatarSpecies(); } catch (_) {}
    }
    if (!res || (typeof res === 'object' && res.ok === false)) {
      const list = getSafeAvatarSpeciesList();
      const curId = String((st && st.avatarSpecies) || 'otter').trim().toLowerCase();
      const pool = list.filter(x => x && String(x.id || '').toLowerCase() !== curId);
      const picked = (pool.length > 0 ? pool : list)[Math.floor(Math.random() * Math.max(1, (pool.length > 0 ? pool : list).length))] || AVATAR_SPECIES_FALLBACK[0];
      if (ds && typeof ds.setAvatarSpecies === 'function') {
        try { res = ds.setAvatarSpecies(picked.id); } catch (_) {}
      } else if (st) {
        st.avatarSpecies = picked.id;
      }
    }
    const info = getSafeAvatarSpeciesInfo(st);
    notifyDailyProgress('biz_tool');
    AudioEngine.sfx('dress');
    const msg = `🎲 已随机切换可爱本体形象：【${info.label}】！`;
    uiSession.deskNotice = msg;
    uiSession.lastRewardNotice = msg;
    logMsg(msg);
    refreshMountedContainers();
    return { ok: true, speciesId: info.id, label: info.label, info, result: res };
  }

  function resolvePizzaRoleSpec(rawRole) {
    const rawStr = isPlainObj(rawRole)
      ? String(rawRole.id || rawRole.roleId || rawRole.code || rawRole.name || rawRole.label || '')
      : String(rawRole || '').trim();
    if (!rawStr) return PIZZA_ROLE_SPECS[0];
    const exact = PIZZA_ROLE_SPECS.find(sp => sp.id === rawStr || sp.aliases.includes(rawStr));
    if (exact) return exact;
    return PIZZA_ROLE_SPECS.find(sp => sp.matchRx.test(rawStr)) || PIZZA_ROLE_SPECS[0];
  }

  function resolveExternalPizzaRoleId(spec) {
    const ds = getDS();
    const cat = ds && (ds.PIZZA_ROLES || ds.NEW_PIZZA_ROLES);
    if (Array.isArray(cat)) {
      const hit = cat.find(item => item && spec.matchRx.test(`${item.id || ''} ${item.code || ''} ${item.label || item.name || ''}`));
      if (hit && hit.id) return String(hit.id);
    } else if (isPlainObj(cat)) {
      for (const [k, v] of Object.entries(cat)) {
        const txt = isPlainObj(v) ? `${k} ${v.id || ''} ${v.label || v.name || ''}` : `${k} ${v || ''}`;
        if (spec.matchRx.test(txt)) return String((isPlainObj(v) && v.id) || k);
      }
    }
    return spec.id;
  }

  function getActivePizzaRoleSpec(st) {
    const ds = getDS();
    const target = st || getState();
    let raw = null;
    if (ds && typeof ds.getPizzaRoleInfo === 'function') {
      try { raw = ds.getPizzaRoleInfo(); } catch (_) {}
    } else if (ds && typeof ds.getPizzaRole === 'function') {
      try { raw = ds.getPizzaRole(); } catch (_) {}
    }
    if (raw == null && target) {
      raw = target.pizzaRole || target.pizzaRoleId || uiSession.pizzaRoleId || target.myRole || 'prod_builder';
    }
    return resolvePizzaRoleSpec(raw);
  }

  function switchWorkbenchPizzaRole(explicitRoleId) {
    const ds = getDS();
    const st = getState();
    const curSpec = getActivePizzaRoleSpec(st);
    let nextSpec = null;
    if (explicitRoleId) {
      nextSpec = resolvePizzaRoleSpec(explicitRoleId);
    } else {
      const curIdx = PIZZA_ROLE_SPECS.findIndex(sp => sp.id === curSpec.id);
      nextSpec = PIZZA_ROLE_SPECS[(curIdx + 1) % PIZZA_ROLE_SPECS.length];
    }

    const targetId = resolveExternalPizzaRoleId(nextSpec);
    const candidates = Array.from(new Set([targetId, nextSpec.id, nextSpec.code, nextSpec.legacyRole]));
    let res = null;
    const setterFn = ds && (
      (typeof ds.setPizzaRole === 'function' && ds.setPizzaRole.bind(ds)) ||
      (typeof ds.switchPizzaRole === 'function' && ds.switchPizzaRole.bind(ds)) ||
      (typeof ds.setMyRole === 'function' && ds.setMyRole.bind(ds)) ||
      (typeof ds.setRole === 'function' && ds.setRole.bind(ds))
    );
    if (setterFn) {
      for (let i = 0; i < candidates.length; i++) {
        res = setterFn(candidates[i]);
        if (!(res && typeof res === 'object' && res.ok === false)) break;
      }
    }
    if (st) {
      st.myRole = nextSpec.legacyRole;
      if (!setterFn) {
        st.pizzaRole = targetId;
      }
    }

    uiSession.pizzaRoleId = nextSpec.id;
    notifyDailyProgress('biz_tool');
    AudioEngine.sfx('choice');
    const msg = `✨ 已切换擅长方向：【${nextSpec.badge}】`;
    uiSession.deskNotice = msg;
    uiSession.lastRewardNotice = msg;
    logMsg(msg);
    refreshMountedContainers();
    return { ok: true, roleId: targetId, spec: nextSpec, badge: nextSpec.badge, result: res };
  }

  function openInstantWardrobeOverlay() {
    AudioEngine.sfx('dress');
    if (global.OasisDialogue && typeof global.OasisDialogue.openSelfAvatarWardrobe === 'function') {
      return global.OasisDialogue.openSelfAvatarWardrobe();
    }
    if (global.OasisDialogue && typeof global.OasisDialogue.openWardrobeDialogue === 'function') {
      return global.OasisDialogue.openWardrobeDialogue();
    }
    return false;
  }

  function routeWorkbenchMapTarget(rawMapId) {
    const m = String(rawMapId || '').trim().toLowerCase();
    if (m === 'wardrobe') {
      openInstantWardrobeOverlay();
      return { ok: true, action: 'wardrobe_overlay', target: 'wardrobe' };
    }
    const safeTarget = (m === 'bazaar' || m === 'neighbor' || !m) ? 'skill_plaza' : m;
    const ds = getDS();
    if (global.OasisDialogue && typeof global.OasisDialogue.close === 'function') {
      try { global.OasisDialogue.close(); } catch (_) {}
    }
    if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
      global.DioramaEngine.switchScene(safeTarget, null, { force: true });
    } else if (ds && typeof ds.switchMap === 'function') {
      ds.switchMap(safeTarget);
    }
    return { ok: true, action: 'switch_map', target: safeTarget };
  }

  // v33.8 Skill Garden Helpers (7 Business Line Zones × 4 Country Garden Maps = 28 Zones)
  const SKILL_GARDEN_ROLES_BIZ = Object.freeze({
    synclub:  Object.freeze({ id: 'synclub',  icon: '🤖', labelZh: 'SynClub 菜园',  shortZh: 'SynClub',  legacyRole: 'SynClub',  pizzaRoleId: 'prod_builder' }),
    gravity:  Object.freeze({ id: 'gravity',  icon: '🌌', labelZh: 'Gravity 菜园',  shortZh: 'Gravity',  legacyRole: 'Gravity',  pizzaRoleId: 'prod_builder' }),
    mediago:  Object.freeze({ id: 'mediago',  icon: '📣', labelZh: 'MediaGo 菜园',  shortZh: 'MediaGo',  legacyRole: 'MediaGo',  pizzaRoleId: 'biz_driver' }),
    inapp:    Object.freeze({ id: 'inapp',    icon: '📱', labelZh: 'InApp 菜园',    shortZh: 'InApp',    legacyRole: 'InApp',    pizzaRoleId: 'biz_driver' }),
    facemoji: Object.freeze({ id: 'facemoji', icon: '🎭', labelZh: 'Facemoji 菜园', shortZh: 'Facemoji', legacyRole: 'Facemoji', pizzaRoleId: 'prod_builder' }),
    simeji:   Object.freeze({ id: 'simeji',   icon: '🍄', labelZh: 'Simeji 菜园',   shortZh: 'Simeji',   legacyRole: 'Simeji',   pizzaRoleId: 'prod_builder' }),
    voiskey:  Object.freeze({ id: 'voiskey',  icon: '🎙️', labelZh: 'Voiskey 菜园',  shortZh: 'Voiskey',  legacyRole: 'Voiskey',  pizzaRoleId: 'architect' }),
  });

  const SKILL_GARDEN_MAPS_BIZ = Object.freeze({
    cn: Object.freeze({ id: 'cn', flag: '🇨🇳', labelZh: '中国 · 青绿梯田园', shortZh: '🇨🇳 中国青绿梯田' }),
    us: Object.freeze({ id: 'us', flag: '🇺🇸', labelZh: '美国 · 阳光果庄园', shortZh: '🇺🇸 美国阳光果庄' }),
    sg: Object.freeze({ id: 'sg', flag: '🇸🇬', labelZh: '新加坡 · 热带花田', shortZh: '🇸🇬 新加坡热带花田' }),
    jp: Object.freeze({ id: 'jp', flag: '🇯🇵', labelZh: '日本 · 樱木森田园', shortZh: '🇯🇵 日本樱木森田' }),
  });

  function resolveBizSkillRoleZone(rawRole) {
    const ds = getDS();
    if (ds && typeof ds.normalizeSkillRoleZone === 'function') {
      return ds.normalizeSkillRoleZone(rawRole);
    }
    const s = String(rawRole || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
    if (SKILL_GARDEN_ROLES_BIZ[s]) return s;
    if (s.includes('synclub') || s === 'deptagent') return 'synclub';
    if (s.includes('gravity') || s === 'deptsearch') return 'gravity';
    if (s.includes('mediago') || s === 'deptmultimodal' || s.includes('biz')) return 'mediago';
    if (s.includes('inapp') || s === 'deptgrowth') return 'inapp';
    if (s.includes('facemoji') || s === 'deptdata' || s.includes('prod')) return 'facemoji';
    if (s.includes('simeji') || s === 'deptsglocal') return 'simeji';
    if (s.includes('voiskey') || s === 'deptinfra' || s.includes('arch')) return 'voiskey';
    return 'synclub';
  }

  function resolveBizSkillGardenMap(rawMap) {
    const ds = getDS();
    if (ds && typeof ds.normalizeSkillGardenMap === 'function') {
      return ds.normalizeSkillGardenMap(rawMap);
    }
    const s = String(rawMap || '').trim().toLowerCase();
    return SKILL_GARDEN_MAPS_BIZ[s] ? s : 'cn';
  }

  function getActiveSkillGardenZoneMeta(roleOpt, mapOpt) {
    const ds = getDS();
    if (ds && typeof ds.getSkillGardenZone === 'function') {
      const z = ds.getSkillGardenZone(roleOpt, mapOpt);
      if (z && z.roleZone && z.gardenMap) {
        const roleMeta = z.roleMeta || SKILL_GARDEN_ROLES_BIZ[z.roleZone] || SKILL_GARDEN_ROLES_BIZ.prodbuilder;
        const mapMeta = z.mapMeta || SKILL_GARDEN_MAPS_BIZ[z.gardenMap] || SKILL_GARDEN_MAPS_BIZ.cn;
        return {
          roleZone: z.roleZone,
          gardenMap: z.gardenMap,
          zoneKey: z.zoneKey || `${z.roleZone}:${z.gardenMap}`,
          roleMeta,
          mapMeta,
          zoneTag: `${roleMeta.icon} ${roleMeta.labelZh} · ${mapMeta.shortZh || mapMeta.labelZh}`,
        };
      }
    }
    const st = getState();
    const roleZone = resolveBizSkillRoleZone(roleOpt || st?.skillRoleZone || st?.pizzaRole || st?.myRole);
    const gardenMap = resolveBizSkillGardenMap(mapOpt || st?.skillGardenMap || st?.countryWing || 'cn');
    const roleMeta = SKILL_GARDEN_ROLES_BIZ[roleZone] || SKILL_GARDEN_ROLES_BIZ.prodbuilder;
    const mapMeta = SKILL_GARDEN_MAPS_BIZ[gardenMap] || SKILL_GARDEN_MAPS_BIZ.cn;
    return {
      roleZone,
      gardenMap,
      zoneKey: `${roleZone}:${gardenMap}`,
      roleMeta,
      mapMeta,
      zoneTag: `${roleMeta.icon} ${roleMeta.labelZh} · ${mapMeta.shortZh}`,
    };
  }

  // Collect ALL Skills across ALL 12 (roleZone × gardenMap) zones for AI-01 cross-zone anti-plagiarism scanning
  function collectAllCrossZoneSkills() {
    const ds = getDS();
    const st = getState();
    const corpus = [];
    const seen = new Set();
    const pushItem = (w) => {
      if (!w || typeof w !== 'object') return;
      const title = String(w.title || '').trim();
      const body = String(w.body || w.content || w.template || w.summary || w.desc || '').trim();
      if (!title && !body) return;
      const key = `${title.toLowerCase()}::${body.slice(0, 64).toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      corpus.push({
        workId: w.workId || w.id || `cz_${corpus.length}`,
        title,
        summary: String(w.summary || w.desc || body).slice(0, 300),
        body,
        content: body,
        roleZone: w.roleZone || resolveBizSkillRoleZone(w.roleId || w.role),
        gardenMap: w.gardenMap || 'cn',
        deptName: w.zoneLabel || w.deptName || w.dept || '匿名 Skill 田园',
      });
    };
    if (ds && typeof ds.getAllSkillGardenWorks === 'function') {
      try { ds.getAllSkillGardenWorks().forEach(pushItem); } catch (_) {}
    }
    if (st && Array.isArray(st.prompts)) {
      st.prompts.forEach(pushItem);
    }
    Object.values(NEIGHBOR_DEPT_RECIPES).flat().forEach(pushItem);
    return corpus;
  }

  function runGenerator(kind, customParams) {
    const st = getState();
    let out = '';
    let linkedBuildings = ['ai_distiller'];
    let rawFingerprintSource = '';

    if (kind === 'rfc') {
      const p = Object.assign({}, uiSession.rfcForm, customParams || {});
      uiSession.rfcForm = p;
      out = buildAsyncDecisionCard(p, p.deadlineHours);
      linkedBuildings = ['bounty_beacon', 'ai_distiller'];
      rawFingerprintSource = `rfc|${p.topic}|${p.defaultPlan}|${p.deadlineHours}|${p.channel}`;
      recordDeskHistoryEntry({ kind: 'async_rfc', icon: '📋', label: '免开会拍板卡', title: String(p.topic || '免开会拍板卡').slice(0, 42), content: out });
    } else if (kind === 'spec') {
      const p = Object.assign({}, uiSession.specForm, customParams || {});
      uiSession.specForm = p;
      out = buildSpecAndEdgeCases(p);
      linkedBuildings = ['role_workshop', 'crystal_node'];
      rawFingerprintSource = `spec|${p.feature}|${p.hasOutbound}|${p.hasCronTz}|${p.hasLlm}`;
      recordDeskHistoryEntry({ kind: 'spec_check', icon: '🛡️', label: '隐私提测检查单', title: String(p.feature || '上线前隐私自查').slice(0, 42), content: out });
    } else {
      const p = Object.assign({}, uiSession.sgForm, customParams || {});
      uiSession.sgForm = p;
      out = buildSgBilingualEmail(p, p.scene);
      linkedBuildings = ['crystal_node', 'ai_distiller'];
      rawFingerprintSource = `sg_mail|${p.scene}|${p.partner}|${p.points}|${p.deadline}`;
      recordDeskHistoryEntry({ kind: 'sg_email', icon: '✉️', label: '新加坡双语邮件', title: String(p.partner || '双语催办邮件').slice(0, 42), content: out });
    }

    if (st) st.genOut = out;
    if (uiSession.genOutByKind) {
      const normK = kind === 'spec' ? 'spec' : (kind === 'sg_mail' ? 'sg_mail' : 'rfc');
      uiSession.genOutByKind[normK] = out;
    }
    notifyDailyProgress('biz_tool');

    const fp = String(rawFingerprintSource).toLowerCase().replace(/\s+/g, ' ').trim();
    const nowMs = Date.now();
    const elapsedMs = nowMs - lastGenRewardAt;

    if (seenGeneratorFingerprints.has(fp)) {
      AudioEngine.sfx('choice');
      uiSession.lastRewardNotice = '📋 文案已更新，可直接微调或一键复制发群！';
      logMsg('🛠️ 已更新生成的文案（相同内容不重复加分）。');
      refreshMountedContainers();
      return out;
    }

    if (lastGenRewardAt > 0 && elapsedMs < GEN_REWARD_COOLDOWN_MS) {
      const remainSec = Math.max(1, Math.ceil((GEN_REWARD_COOLDOWN_MS - elapsedMs) / 1000));
      AudioEngine.sfx('choice');
      uiSession.lastRewardNotice = `📋 新文案已生成（加分冷却 ${remainSec}s，可直接复制）！`;
      logMsg(`🛠️ 文案已生成好（加分冷却还剩 ${remainSec} 秒）。`);
      refreshMountedContainers();
      return out;
    }

    addBoundedSet(seenGeneratorFingerprints, fp, 64);
    lastGenRewardAt = nowMs;

    const rw = awardPoints(15, 'biz_generator', linkedBuildings);
    AudioEngine.sfx('reward');
    floatRewardText(`⚡ 省事神器 +${rw.total}✨`, '#38bdf8');
    const bonusNote = rw.buildingBonus > 0
      ? `（含小院 +${rw.buildingBonus}✨${rw.focusBoosted ? '·🍅+25%' : ''}）`
      : (rw.focusBoosted ? '（含🍅+25%）' : '');
    uiSession.lastRewardNotice = `✅ 已生成！入账 +${rw.total}✨${bonusNote}，点右侧一键复制即可发群`;
    logMsg(`🛠️ 已帮你生成好工作文案，入账 +${rw.total} ✨积分！`);
    refreshMountedContainers();
    return out;
  }

  function copyPromptById(promptId, customFillText) {
    const st = getState();
    if (!st || !Array.isArray(st.prompts)) return null;
    const rawP = st.prompts.find(x => isPlainObj(x) && x.id === promptId);
    if (!rawP) return null;
    const p = getHumanPromptDisplay(rawP);

    let finalBody = p.body;
    const fill = String(customFillText || '').trim();
    if (fill) {
      finalBody = finalBody.replace(/【[^】]*】/g, fill);
    }
    safeCopyClipboard(finalBody);
    notifyDailyProgress('biz_tool');

    if (rewardedPromptCopies.has(promptId)) {
      AudioEngine.sfx('choice');
      uiSession.lastRewardNotice = `📋 已复制《${p.title}》到剪贴板！`;
      logMsg(`📋 已复制《${p.title}》到剪贴板！`);
      refreshMountedContainers();
      return finalBody;
    }

    addBoundedSet(rewardedPromptCopies, promptId, 96);
    rawP.uses = (Number(rawP.uses) || 0) + 1;

    const { counts } = getBuiltBuildingSummary();
    const hasDistiller = (counts.ai_distiller || 0) > 0;
    const baseGain = hasDistiller ? 30 : 12;
    const rw = awardPoints(baseGain, 'prompt_copy', ['ai_distiller']);
    if (isPlainObj(st.factors)) {
      st.factors.crossFlow = Math.min(100, (st.factors.crossFlow || 75) + 2);
    }

    AudioEngine.sfx('reward');
    floatRewardText(`💡 抄好词 +${rw.total}✨`, '#a78bfa');
    uiSession.lastRewardNotice = hasDistiller
      ? `📋 已复制《${p.title}》！含 AI 工坊加成共领 +${rw.total}✨`
      : `📋 已复制《${p.title}》！入账 +${rw.total}✨（作者同享 +20✨）`;
    logMsg(uiSession.lastRewardNotice);
    refreshMountedContainers();
    return finalBody;
  }

  function publishNewPrompt(payload) {
    const st = getState();
    const ds = getDS();
    if (!st) return { ok: false, reason: 'no_state' };

    const roleSpec = resolvePizzaRoleSpec(payload?.role || payload?.roleZone || payload?.roleId || getActivePizzaRoleSpec(st).legacyRole);
    const role = roleSpec.legacyRole;
    const zoneMeta = getActiveSkillGardenZoneMeta(payload?.roleZone || roleSpec.id, payload?.gardenMap);
    const title = String(payload?.title || '').trim();
    const body = String(payload?.body ?? payload?.prompt ?? payload?.desc ?? '').trim();
    if (!title || !body) {
      uiSession.lastRewardNotice = '⚠️ 标题和提问词内容都填上才能分享给同事哦！';
      refreshMountedContainers();
      return { ok: false, reason: 'empty' };
    }

    // AI-01 Cross-Zone Skill Anti-Plagiarism Gate (scans ALL 12 roleZone × gardenMap zones)
    if (global.DioramaAI && typeof global.DioramaAI.verifySkillUploadOriginalitySync === 'function') {
      try {
        const origChk = global.DioramaAI.verifySkillUploadOriginalitySync(
          { title, summary: body, body, content: body, deptName: zoneMeta.zoneTag },
          collectAllCrossZoneSkills()
        );
        if (origChk && origChk.allowed === false) {
          AudioEngine.sfx('error');
          uiSession.lastRewardNotice = origChk.reason || '🛡️ 跨区防抄袭拦截：检测到与全站 12 座 Skill 田园已有作品高度相似，禁止微改搬运（+0✨）！';
          logMsg(uiSession.lastRewardNotice);
          refreshMountedContainers();
          return { ok: false, blocked: true, duplicate: Boolean(origChk.duplicate), reason: origChk.matchType || 'duplicate_skill_blocked', check: origChk };
        }
      } catch (_) {}
    }

    const pubFp = `${title.toLowerCase()}|${body.toLowerCase()}`.replace(/\s+/g, ' ');
    if (seenPublishedPrompts.has(pubFp)) {
      uiSession.lastRewardNotice = '⚠️ 这条提问词刚刚已经发过啦，换个新点子吧！';
      refreshMountedContainers();
      return { ok: false, reason: 'duplicate' };
    }
    addBoundedSet(seenPublishedPrompts, pubFp, 64);

    const newId = String(payload?.id || ('p_usr_' + Date.now() + '_' + Math.floor(Math.random() * 1000)));
    const item = {
      id: newId,
      role,
      roleZone: zoneMeta.roleZone,
      gardenMap: zoneMeta.gardenMap,
      zoneKey: zoneMeta.zoneKey,
      zoneTag: zoneMeta.zoneTag,
      title: title.slice(0, 90),
      body: body.slice(0, 1200),
      uses: 1,
      author: `${zoneMeta.zoneTag} · 匿名共创`,
    };
    addBoundedSet(rewardedPromptCopies, newId, 96);
    if (!Array.isArray(st.prompts)) st.prompts = [];
    if (!st.prompts.some(x => x && x.id === newId)) {
      st.prompts.unshift(item);
      if (st.prompts.length > 48) st.prompts.length = 48;
    }
    notifyDailyProgress('biz_tool');

    const nowMs = Date.now();
    if (lastPromptPubRewardAt > 0 && nowMs - lastPromptPubRewardAt < PROMPT_PUB_COOLDOWN_MS) {
      AudioEngine.sfx('choice');
      uiSession.lastRewardNotice = `✅《${item.title}》已经挂上去给大伙抄作业啦！（发帖加分每 30 秒领一次）`;
      logMsg(uiSession.lastRewardNotice);
      refreshMountedContainers();
      return { ok: true, item, reward: 0, cooldown: true };
    }
    lastPromptPubRewardAt = nowMs;

    const rw = awardPoints(30, 'prompt_publish', ['ai_distiller']);
    if (ds && typeof ds.updateMats === 'function') {
      ds.updateMats({ leaf: 2 });
    } else if (isPlainObj(st.mats)) {
      st.mats.leaf = (st.mats.leaf || 0) + 2;
    }
    if (isPlainObj(st.factors)) {
      st.factors.crossFlow = Math.min(100, (st.factors.crossFlow || 75) + 4);
    }

    AudioEngine.sfx('build');
    floatRewardText(`🚀 分享好词 +${rw.total}✨ +2🍃`, '#6ee7b7');
    uiSession.lastRewardNotice = `🚀 已分享《${item.title}》！入账 +${rw.total}✨ + 🍃×2（同事抄用再得分）`;
    logMsg(uiSession.lastRewardNotice);
    refreshMountedContainers();
    return { ok: true, item, reward: rw.total };
  }

  // v20.0 One-Click Sync AI Practical Workflow from D-08 to East Gate Base Wandering Merchant
  function shareAiWorkflowToMerchant(customPayload = {}) {
    const ds = getDS();
    const st = getState();
    let basePrompt = null;
    if (customPayload && customPayload.promptId && st && Array.isArray(st.prompts)) {
      const found = st.prompts.find(x => isPlainObj(x) && x.id === customPayload.promptId);
      if (found) basePrompt = getHumanPromptDisplay(found);
    }

    const rawRoleHint = customPayload?.roleZone || customPayload?.roleId || customPayload?.role || (basePrompt && basePrompt.role) || getActivePizzaRoleSpec(st).id;
    const roleSpec = resolvePizzaRoleSpec(rawRoleHint);
    const roleId = resolveExternalPizzaRoleId(roleSpec);
    const zoneMeta = getActiveSkillGardenZoneMeta(customPayload?.roleZone || roleSpec.id, customPayload?.gardenMap);

    let title = String(customPayload?.title ?? (basePrompt ? basePrompt.title : '') ?? '').replace(/\s+/g, ' ').trim();
    let rawDesc = String(customPayload?.desc ?? customPayload?.body ?? (basePrompt ? basePrompt.body : '') ?? '').trim();

    if (!title || !rawDesc) {
      const presets = DEFAULT_PIZZA_WORKFLOWS[roleSpec.id] || DEFAULT_PIZZA_WORKFLOWS.prod_builder;
      const picked = presets[merchantWorkflowCursor % presets.length] || presets[0];
      merchantWorkflowCursor += 1;
      if (!title) title = picked.title;
      if (!rawDesc) rawDesc = picked.desc;
    }

    const safeDesc = inspectSensitiveMaskStats(rawDesc).cleaned.slice(0, 1200);
    const safeTitle = inspectSensitiveMaskStats(title).cleaned.slice(0, 90);

    // AI-01 Cross-Zone Skill Anti-Plagiarism Gate across ALL 12 (roleZone × gardenMap) zones!
    if (global.DioramaAI && typeof global.DioramaAI.verifySkillUploadOriginalitySync === 'function') {
      try {
        const origChk = global.DioramaAI.verifySkillUploadOriginalitySync(
          { title: safeTitle, summary: safeDesc, body: safeDesc, content: safeDesc, deptName: zoneMeta.zoneTag },
          collectAllCrossZoneSkills()
        );
        if (origChk && origChk.allowed === false) {
          AudioEngine.sfx('error');
          const errMsg = sanitizeNoRankText(origChk.reason || '🛡️ 跨区防抄袭拦截：检测到与全站 12 座 Skill 田园已有作品雷同，不允许微改上传刷星光（+0✨）！');
          uiSession.deskNotice = errMsg;
          uiSession.lastRewardNotice = errMsg;
          logMsg(errMsg);
          refreshMountedContainers();
          return { ok: false, blocked: true, duplicate: Boolean(origChk.duplicate), reason: 'duplicate_skill_blocked', check: origChk };
        }
      } catch (_) {}
    }

    // Keep user-created workflow pinned in D-08 local prompt library as well
    if (st && Array.isArray(st.prompts) && !st.prompts.some(p => p && p.title === safeTitle)) {
      const localId = 'p_wf_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
      st.prompts.unshift({
        id: localId,
        role: roleSpec.legacyRole,
        roleZone: zoneMeta.roleZone,
        gardenMap: zoneMeta.gardenMap,
        zoneKey: zoneMeta.zoneKey,
        zoneTag: zoneMeta.zoneTag,
        title: safeTitle,
        body: safeDesc,
        uses: 1,
        author: `${zoneMeta.zoneTag} · 匿名共创`,
      });
      if (st.prompts.length > 48) st.prompts.length = 48;
      if (Array.isArray(st.starredPromptIds) && !st.starredPromptIds.includes(localId)) {
        st.starredPromptIds.unshift(localId);
      }
    }

    const ptsBefore = Number(st && st.points) || 0;
    let uploadRes = ds?.uploadAiWorkflow?.({
      title: safeTitle,
      roleId,
      roleZone: zoneMeta.roleZone,
      gardenMap: zoneMeta.gardenMap,
      desc: safeDesc,
    });

    if (uploadRes && typeof uploadRes === 'object' && uploadRes.ok === false && /role/i.test(String(uploadRes.reason || ''))) {
      uploadRes = ds?.uploadAiWorkflow?.({
        title: safeTitle,
        roleId: roleSpec.code,
        roleZone: zoneMeta.roleZone,
        gardenMap: zoneMeta.gardenMap,
        desc: safeDesc,
      });
    }

    let rewardedPts = 0;
    if (typeof ds?.uploadAiWorkflow === 'function') {
      if (uploadRes && typeof uploadRes === 'object' && uploadRes.ok === false) {
        AudioEngine.sfx('error');
        const errMsg = sanitizeNoRankText(uploadRes.message || '⚠️ 这条 AI 实战秘籍刚刚同步过啦，换个新工作流再分享给游走商人吧！');
        uiSession.deskNotice = errMsg;
        uiSession.lastRewardNotice = errMsg;
        logMsg(errMsg);
        refreshMountedContainers();
        return { ok: false, reason: uploadRes.reason || 'upload_rejected', result: uploadRes };
      }
      const ptsAfter = Number(st && st.points) || 0;
      rewardedPts = Number(uploadRes && uploadRes.rewardPoints) || Math.max(0, ptsAfter - ptsBefore);
    } else {
      const wfFp = `${roleId}|${safeTitle.toLowerCase()}|${safeDesc.toLowerCase()}`.replace(/\s+/g, ' ');
      const alreadySynced = seenMerchantWorkflows.has(wfFp);
      addBoundedSet(seenMerchantWorkflows, wfFp, 64);
      if (st) {
        if (!Array.isArray(st.uploadedAiWorkflows)) st.uploadedAiWorkflows = [];
        if (!alreadySynced) {
          st.uploadedAiWorkflows.unshift({
            id: 'wf_' + Date.now(),
            title: safeTitle,
            roleId,
            desc: safeDesc,
            createdAt: getSgtHm(),
          });
          if (st.uploadedAiWorkflows.length > 32) st.uploadedAiWorkflows.length = 32;
          st.aiWorkflowUploadCount = (Number(st.aiWorkflowUploadCount) || 0) + 1;
        }
      }
      if (!alreadySynced) {
        if (ds && typeof ds.addPoints === 'function') {
          ds.addPoints(35, 'upload_ai_workflow');
        } else if (st) {
          st.points = (Number(st.points) || 0) + 35;
        }
        rewardedPts = 35;
      }
    }

    recordDeskHistoryEntry({
      kind: 'ai_workflow_merchant',
      icon: '🐪',
      label: '游走商人AI秘籍',
      title: safeTitle,
      content: `[${roleSpec.badge}] ${safeTitle}\n${safeDesc}`,
    });
    notifyDailyProgress('biz_tool');

    AudioEngine.sfx(rewardedPts > 0 ? 'trade' : 'choice');
    if (rewardedPts > 0) {
      floatRewardText(`🐪 分享游走商人 +${rewardedPts}✨`, '#fbbf24');
    }
    const successMsg = sanitizeNoRankText(
      (uploadRes && typeof uploadRes.message === 'string' && uploadRes.message.trim())
        ? uploadRes.message.trim()
        : (rewardedPts > 0
            ? `🌾 已匿名种入【${zoneMeta.zoneTag}】Skill 田园《${safeTitle}》！入账 +${rewardedPts}✨！`
            : `🌾 已匿名同步《${safeTitle}》至【${zoneMeta.zoneTag}】Skill 田园！`)
    );
    uiSession.deskNotice = successMsg;
    uiSession.lastRewardNotice = successMsg;
    logMsg(successMsg);
    refreshMountedContainers();
    return {
      ok: true,
      title: safeTitle,
      roleId,
      roleZone: zoneMeta.roleZone,
      gardenMap: zoneMeta.gardenMap,
      zoneKey: zoneMeta.zoneKey,
      zoneTag: zoneMeta.zoneTag,
      desc: safeDesc,
      rewardPoints: rewardedPts,
      result: uploadRes,
    };
  }

  // v33.5 Async Cross-Zone Verified Skill Upload (Runs full AI-01 verifySkillUploadOriginality across ALL 12 zones!)
  async function uploadSkillToGardenZone(payload = {}) {
    const ds = getDS();
    const zoneMeta = getActiveSkillGardenZoneMeta(payload.roleZone || payload.roleId || payload.role, payload.gardenMap);
    const safeTitle = inspectSensitiveMaskStats(String(payload.title || '').replace(/\s+/g, ' ').trim()).cleaned.slice(0, 90);
    const safeBody = inspectSensitiveMaskStats(String(payload.body ?? payload.desc ?? payload.content ?? '').trim()).cleaned.slice(0, 1800);
    if (!safeTitle || !safeBody) {
      return { ok: false, reason: 'empty', message: '⚠️ 请填写 Skill 标题与实战步骤/Prompt 内容后再发布！' };
    }
    const corpus12 = collectAllCrossZoneSkills();
    if (global.DioramaAI && typeof global.DioramaAI.verifySkillUploadOriginality === 'function') {
      try {
        const aiCheck = await global.DioramaAI.verifySkillUploadOriginality(
          {
            title: safeTitle,
            summary: safeBody.slice(0, 280),
            body: safeBody,
            content: safeBody,
            deptName: zoneMeta.zoneTag,
            roleZone: zoneMeta.roleZone,
            gardenMap: zoneMeta.gardenMap,
          },
          corpus12
        );
        if (aiCheck && aiCheck.allowed === false) {
          AudioEngine.sfx('error');
          const msg = sanitizeNoRankText(aiCheck.reason || '🛡️ 跨区防抄袭拦截：与全站 12 座 Skill 田园已有作品高度相似，请提交原创实践（+0✨）！');
          uiSession.lastRewardNotice = msg;
          logMsg(msg);
          return { ok: false, blocked: true, duplicate: Boolean(aiCheck.duplicate), reason: 'duplicate_skill_blocked', message: msg, check: aiCheck };
        }
      } catch (_) {}
    }
    if (ds && typeof ds.setSkillGardenZone === 'function' && payload.switchToZone) {
      ds.setSkillGardenZone(zoneMeta.roleZone, zoneMeta.gardenMap, { silent: true });
    }
    return shareAiWorkflowToMerchant({
      roleZone: zoneMeta.roleZone,
      gardenMap: zoneMeta.gardenMap,
      title: safeTitle,
      desc: safeBody,
      body: safeBody,
    });
  }

  function openSkillUploadModal(opts = {}) {
    if (typeof document === 'undefined' || !document.body) return false;
    const modalId = 'oasis-biz-skill-upload-modal';
    const prev = document.getElementById(modalId);
    if (prev) prev.remove();

    const initZone = getActiveSkillGardenZoneMeta(opts.roleZone, opts.gardenMap);
    let selRole = initZone.roleZone;
    let selMap = initZone.gardenMap;

    const wrap = document.createElement('div');
    wrap.id = modalId;
    wrap.style.cssText = 'position:fixed;inset:0;z-index:10980;background:rgba(30,27,24,0.64);display:flex;align-items:center;justify-content:center;padding:16px;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif;';

    const renderModalBody = (statusMsg = '', isErr = false) => {
      const zNow = getActiveSkillGardenZoneMeta(selRole, selMap);
      const roleBtns = Object.values(SKILL_GARDEN_ROLES_BIZ).map(r => {
        const act = r.id === selRole;
        return `<button type="button" data-sgu-role="${r.id}" style="padding:6px 10px;border-radius:10px;border:2px solid #1E1B18;background:${act ? '#FDE68A' : '#FFFDF7'};box-shadow:${act ? '0 2px 0 #1E1B18' : 'none'};font-size:12px;font-weight:900;color:#1E1B18;cursor:pointer;">${r.icon} ${esc(r.labelZh)}</button>`;
      }).join('');
      const mapBtns = Object.values(SKILL_GARDEN_MAPS_BIZ).map(m => {
        const act = m.id === selMap;
        return `<button type="button" data-sgu-map="${m.id}" style="padding:6px 10px;border-radius:10px;border:2px solid #1E1B18;background:${act ? '#A7F3D0' : '#FFFDF7'};box-shadow:${act ? '0 2px 0 #1E1B18' : 'none'};font-size:12px;font-weight:900;color:#1E1B18;cursor:pointer;">${esc(m.shortZh)}</button>`;
      }).join('');
      const curTitle = wrap.querySelector('[data-sgu-field="title"]')?.value || '';
      const curBody = wrap.querySelector('[data-sgu-field="body"]')?.value || '';
      wrap.innerHTML = [
        '<div role="dialog" aria-label="上传原创 Skill 到 7大业务线×4国田园" style="width:min(640px,95vw);background:#FFF8EA;border:3px solid #1E1B18;border-radius:20px;box-shadow:0 10px 0 #1E1B18,0 24px 48px rgba(30,27,24,0.42);padding:18px 20px;color:#1E1B18;display:flex;flex-direction:column;gap:11px;">',
        '  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;border-bottom:2px solid #1E1B18;padding-bottom:10px;">',
        '    <div>',
        '      <div style="font-size:16px;font-weight:900;">🌾 发布原创 Skill · 7 大业务线 × 4 国田园</div>',
        '      <div style="font-size:11.5px;font-weight:700;color:#57534E;margin-top:2px;">🔒 100% 匿名归档（SynClub / Gravity / MediaGo / InApp / Facemoji / Simeji / Voiskey）· 跨区防抄袭微改自动核验</div>',
        '    </div>',
        '    <button type="button" data-sgu-close="1" style="background:#FAF0DC;border:2px solid #1E1B18;border-radius:10px;padding:4px 10px;font-size:13px;font-weight:900;cursor:pointer;">✕</button>',
        '  </div>',
        `  <div style="display:flex;flex-direction:column;gap:6px;"><div style="font-size:12px;font-weight:900;">1️⃣ 选择业务线菜园分区：</div><div style="display:flex;flex-wrap:wrap;gap:6px;">${roleBtns}</div></div>`,
        `  <div style="display:flex;flex-direction:column;gap:6px;"><div style="font-size:12px;font-weight:900;">2️⃣ 选择四国主题田园地图：</div><div style="display:flex;flex-wrap:wrap;gap:6px;">${mapBtns}</div></div>`,
        `  <div style="font-size:11.5px;font-weight:800;padding:6px 10px;border-radius:10px;background:#FEF3C7;border:1.5px solid #1E1B18;color:#78350F;">📍 目标菜园分区：${esc(zNow.zoneTag)}</div>`,
        `  <input type="text" data-sgu-field="title" value="${esc(curTitle)}" placeholder="一句话 Skill 标题（如：多语种 UI 截断自动巡检工作流）…" style="width:100%;box-sizing:border-box;padding:8px 11px;border-radius:10px;border:2px solid #1E1B18;background:#FFFDF7;font-size:13px;font-weight:700;color:#1E1B18;" />`,
        `  <textarea rows="4" data-sgu-field="body" placeholder="粘贴你的原创 Prompt / SOP / 脚本步骤（系统将自动跨全部业务线田园查重防抄袭）…" style="width:100%;box-sizing:border-box;padding:8px 11px;border-radius:10px;border:2px solid #1E1B18;background:#FFFDF7;font-size:12.5px;font-weight:600;color:#1E1B18;resize:vertical;">${esc(curBody)}</textarea>`,
        statusMsg ? `<div style="padding:7px 10px;border-radius:10px;border:1.8px solid #1E1B18;background:${isErr ? '#FEE2E2' : '#DCFCE7'};color:${isErr ? '#991B1B' : '#14532D'};font-size:12px;font-weight:800;">${esc(statusMsg)}</div>` : '',
        '  <div style="display:flex;justify-content:flex-end;gap:8px;">',
        '    <button type="button" data-sgu-close="1" style="padding:7px 14px;border-radius:10px;border:2px solid #1E1B18;background:#FAF0DC;font-size:12.5px;font-weight:900;cursor:pointer;">取消</button>',
        '    <button type="button" data-sgu-submit="1" style="padding:7px 16px;border-radius:10px;border:2px solid #1E1B18;background:#86EFAC;box-shadow:0 3px 0 #1E1B18;font-size:12.5px;font-weight:900;cursor:pointer;">🌱 查重并匿名种入田园 (+35✨)</button>',
        '  </div>',
        '</div>',
      ].join('');
    };

    wrap.addEventListener('pointerdown', e => e.stopPropagation());
    wrap.addEventListener('keydown', e => e.stopPropagation());
    wrap.addEventListener('click', async e => {
      e.stopPropagation();
      if (e.target === wrap || (e.target.closest && e.target.closest('[data-sgu-close]'))) {
        wrap.remove();
        return;
      }
      const rBtn = e.target.closest && e.target.closest('[data-sgu-role]');
      if (rBtn) {
        selRole = rBtn.getAttribute('data-sgu-role') || selRole;
        renderModalBody();
        return;
      }
      const mBtn = e.target.closest && e.target.closest('[data-sgu-map]');
      if (mBtn) {
        selMap = mBtn.getAttribute('data-sgu-map') || selMap;
        renderModalBody();
        return;
      }
      const subBtn = e.target.closest && e.target.closest('[data-sgu-submit]');
      if (subBtn) {
        const title = wrap.querySelector('[data-sgu-field="title"]')?.value || '';
        const body = wrap.querySelector('[data-sgu-field="body"]')?.value || '';
        const res = await uploadSkillToGardenZone({ roleZone: selRole, gardenMap: selMap, title, body, switchToZone: true });
        if (res && res.ok) {
          renderModalBody(`✅ 已匿名种入【${res.zoneTag}】！`, false);
          setTimeout(() => { try { wrap.remove(); } catch (_) {} }, 900);
        } else {
          renderModalBody((res && res.message) || '⚠️ 发布未通过，请补充原创内容后重试', true);
        }
      }
    });

    renderModalBody();
    document.body.appendChild(wrap);
    return true;
  }

  function pickDilemmaOption(dilemmaId, optIdx) {
    const st = getState();
    const ds = getDS();
    const d = ROLE_DILEMMAS.find(x => x.id === dilemmaId);
    if (!d || !d.options[optIdx]) return null;

    const chosen = d.options[optIdx];
    let fb = chosen.fb;
    notifyDailyProgress('biz_tool');

    if (chosen.best) {
      const alreadyRewarded = solvedDilemmas.has(dilemmaId) || Boolean(isPlainObj(st?.dilemmaFeedback) && st.dilemmaFeedback['__won_' + dilemmaId]);
      if (!alreadyRewarded) {
        addBoundedSet(solvedDilemmas, dilemmaId, 32);
        if (st && isPlainObj(st.dilemmaFeedback)) {
          st.dilemmaFeedback['__won_' + dilemmaId] = '1';
        }
        const rw = awardPoints(45, 'dilemma_win', ['role_workshop']);
        if (ds && typeof ds.updateMats === 'function') {
          ds.updateMats({ dew: 1 });
        } else if (isPlainObj(st?.mats)) {
          st.mats.dew = (st.mats.dew || 0) + 1;
        }
        if (isPlainObj(st?.factors)) {
          st.factors.crossFlow = Math.min(100, (st.factors.crossFlow || 75) + 4);
        }
        fb += `（奖励到账：+${rw.total} ✨积分 + 💧露水×1！）`;
        AudioEngine.sfx('reward');
        floatRewardText(`🎯 答对啦 +${rw.total}✨ +1💧`, '#fde047');
        logMsg(`🎯 漂亮！答对实战选择题，拿到 +${rw.total} ✨积分 + 💧露水×1！`);
      } else {
        fb += '（这道题的积分已经领过啦，试试下面别的题吧！）';
      }
    } else {
      AudioEngine.sfx('choice');
    }

    if (st) {
      if (!isPlainObj(st.dilemmaFeedback)) st.dilemmaFeedback = {};
      st.dilemmaFeedback[dilemmaId] = fb;
    }
    uiSession.lastRewardNotice = fb;
    refreshMountedContainers();
    return { best: chosen.best, feedback: fb };
  }

  function completeRoleChallenge(challengeId, answerText) {
    const st = getState();
    const ds = getDS();
    if (!st || !Array.isArray(st.challenges)) return false;
    const ch = st.challenges.find(c => c.id === challengeId);
    if (!ch || ch.done) return false;

    const ans = String(answerText ?? ch.defaultAns ?? '').trim();
    if (!ans) return false;
    ch.done = true;
    ch.submittedAns = ans.slice(0, 400);
    notifyDailyProgress('biz_tool');

    const rw = awardPoints(ch.rewardPts || 35, 'challenge', ['role_workshop']);
    if (ds && typeof ds.updateMats === 'function') {
      ds.updateMats({ dew: 1 });
    } else if (st.mats) {
      st.mats.dew = (st.mats.dew || 0) + 1;
    }
    if (st.factors) {
      st.factors.crossFlow = Math.min(100, (st.factors.crossFlow || 75) + 5);
    }

    AudioEngine.sfx('reward');
    floatRewardText(`🛠️ 金点子 +${rw.total}✨ +1💧`, '#6ee7b7');
    uiSession.lastRewardNotice = `✅ 你的省事金点子已记下啦！送你 +${rw.total} ✨积分 + 💧露水×1！`;
    logMsg(uiSession.lastRewardNotice);
    refreshMountedContainers();
    return true;
  }

  function solveCrossBounty(bountyId, replyText) {
    const st = getState();
    if (!st || !Array.isArray(st.bounties)) return false;
    const bo = st.bounties.find(b => isPlainObj(b) && b.id === bountyId);
    if (!bo || bo.solved) return false;

    const reply = String(replyText ?? bo.sampleReply ?? '').trim();
    if (!reply) {
      uiSession.lastRewardNotice = '⚠️ 写一句你的解决办法再点领赏吧！';
      refreshMountedContainers();
      return false;
    }

    bo.solved = true;
    bo.sampleReply = reply.slice(0, 500);
    notifyDailyProgress('biz_tool');
    const rw = awardPoints(bo.reward || 30, 'bounty_solve', ['bounty_beacon']);
    if (isPlainObj(st.factors)) {
      st.factors.crossFlow = Math.min(100, (st.factors.crossFlow || 75) + 6);
    }
    st.seasonProgress = Math.min(100, (st.seasonProgress || 80) + 5);

    AudioEngine.sfx('trade');
    floatRewardText(`🤝 帮同事搞定 +${rw.total}✨`, '#fde047');
    uiSession.lastRewardNotice = `🤝 太热心了！成功帮【${bo.dept}】解答难题，领走悬赏 +${rw.total} ✨积分！`;
    logMsg(uiSession.lastRewardNotice);
    refreshMountedContainers();
    return true;
  }

  function publishCrossBounty(payload) {
    const st = getState();
    const ds = getDS();
    if (!st) return { ok: false, reason: 'no_state' };

    const title = String(payload?.title || '').trim();
    const reward = Math.max(20, Math.min(200, Math.round(Number(payload?.reward) || 30)));
    const targetTag = String(payload?.targetRole || '懂行的同事').trim();

    if (!title) {
      uiSession.lastRewardNotice = '⚠️ 先写一句你卡壳的问题，隔壁组同事才好搭把手呀！';
      refreshMountedContainers();
      return { ok: false, reason: 'empty_title' };
    }
    if ((st.points || 0) < reward) {
      uiSession.lastRewardNotice = `⚠️ 手头积分不够悬赏啦（要 ${reward}✨，你现在有 ${st.points || 0}✨），先去东门小院收点积分吧！`;
      refreshMountedContainers();
      return { ok: false, reason: 'insufficient_points' };
    }

    if (ds && typeof ds.addPoints === 'function') {
      ds.addPoints(-reward, 'bounty_post');
    } else {
      st.points = Math.max(0, st.points - reward);
    }
    notifyDailyProgress('biz_tool');

    const bid = 'bo_usr_' + Date.now() + '_' + Math.floor(Math.random() * 999);
    const newBounty = {
      id: bid,
      dept: `匿名小求助 · 找${targetTag} (${st.playerName || st.anonId || '工区同事'})`,
      title: title.slice(0, 180),
      reward,
      mine: true,
      solved: false,
      sampleReply: '📣 正在呼叫隔壁组懂行的同事来帮忙…',
    };
    if (!Array.isArray(st.bounties)) st.bounties = [];
    st.bounties.unshift(newBounty);
    if (st.bounties.length > 24) st.bounties.length = 24;
    if (isPlainObj(st.factors)) {
      st.factors.crossFlow = Math.min(100, (st.factors.crossFlow || 75) + 4);
    }

    AudioEngine.sfx('astral');
    floatRewardText(`🆘 发悬赏 -${reward}✨`, '#fbbf24');
    uiSession.lastRewardNotice = `📣 已花 ✨${reward} 积分把求助挂出去啦，稍等几秒看看有没有隔壁组大神接单！`;
    logMsg(uiSession.lastRewardNotice);
    refreshMountedContainers();

    const tm = setTimeout(() => {
      pendingBountyTimers.delete(tm);
      const curSt = getState();
      if (!curSt || !Array.isArray(curSt.bounties)) return;
      const target = curSt.bounties.find(x => x.id === bid);
      if (target && !target.solved) {
        target.solved = true;
        target.sampleReply = '【隔壁组卡皮巴拉 #089 接单啦】这坑我上周刚踩过！现成配置模板已经放到共享文档里，直接拿去改两行就能跑通！';
        if (curSt.factors) {
          curSt.factors.crossFlow = Math.min(100, (curSt.factors.crossFlow || 75) + 5);
        }
        AudioEngine.sfx('reward');
        logMsg(`🎉 好消息！你发的求助《${target.title.slice(0, 20)}…》已经被隔壁组热心同事秒回搞定啦！`);
        refreshMountedContainers();
      }
    }, 3200);
    pendingBountyTimers.add(tm);

    return { ok: true, bounty: newBounty };
  }

  // 6 Anonymous Role × Country Garden Signature Prompts (Backward-compatible keys, ZERO internal sub-dept exposure!)
  const NEIGHBOR_DEPT_PROMPTS = Object.freeze({
    dept_search: {
      dept: '🛠️ Architect · 🇨🇳 中国青绿梯田',
      roleZone: 'architect',
      gardenMap: 'cn',
      role: 'Architect',
      title: '十秒钟从跨国报错日志里揪出慢查询真凶',
      body: '请帮我分析下面这段线上报错与耗时日志，按重要性排出最可疑的 2 个卡慢点，并给出一行可直接验证的排查命令（注意区分新加坡与北京机房时延）：\n【贴上日志片段】',
    },
    dept_agent: {
      dept: '🎨 ProdBuilder · 🇸🇬 新加坡热带花田',
      roleZone: 'prodbuilder',
      gardenMap: 'sg',
      role: 'Product Builder',
      title: '防 Singlish 中英混杂问法跑偏的客服兜底提问词',
      body: '请帮我把下面这段客服智能体指令改得更稳：遇到新加坡用户中英夹杂（Singlish）提问能听懂重点，一旦没把握回答就礼貌转人工工单，绝不瞎编政策：\n【贴上当前指令】',
    },
    dept_growth: {
      dept: '🚀 BizDriver · 🇺🇸 美国阳光果庄',
      roleZone: 'bizdriver',
      gardenMap: 'us',
      role: 'Business Driver',
      title: '周五 3 分钟自动写好东南亚客户投放复盘周报',
      body: '请把下面这组投放与转化数字整理成客户一眼爱看的简明双语周报：1) 本周跑得最好的亮点；2) 成本波动原因；3) 下周准备试的 2 个新动作：\n【贴上本周数据】',
    },
    dept_multimodal: {
      dept: '🎨 ProdBuilder · 🇯🇵 日本樱木森田',
      roleZone: 'prodbuilder',
      gardenMap: 'jp',
      role: 'Product Builder',
      title: '宣传海报与多语种界面截图一键挑错提问词',
      body: '请仔细看这张海外活动配图或界面文案，帮我挑出：1) 英文/印尼语有没有生硬机翻味；2) 按钮字太长会不会爆框；3) 有没有容易引起当地误解的表达：\n【贴上海报文案或描述】',
    },
    dept_sg_local: {
      dept: '🛠️ Architect · 🇸🇬 新加坡热带花田',
      roleZone: 'architect',
      gardenMap: 'sg',
      role: 'Architect',
      title: '发版前 30 秒自查新加坡隐私保护与公假免打扰清单',
      body: '请对照新加坡个人隐私保护规范和当地公休假习惯，帮我快速过一遍下面这个新功能：有没有漏打码准证号/手机号？定时消息会不会在晚上 7 点后或公假误发扰民？\n【贴上功能说明】',
    },
    dept_infra: {
      dept: '🛠️ Architect · 🇺🇸 美国阳光果庄',
      roleZone: 'architect',
      gardenMap: 'us',
      role: 'Architect',
      title: '发版切流前的一页纸安全回退检查单',
      body: '周四准备做跨机房灰度切流，请根据下面的变更内容帮我生成一张极简核对单：1) 监控看哪 3 个核心指标；2) 超过什么数字立刻一键回退；3) 回退完怎么验证干净：\n【贴上变更摘要】',
    },
  });

  // 18 Practical Signature Skill Recipes tagged by anonymous Role Zone × Country Garden Map
  const NEIGHBOR_DEPT_RECIPES = Object.freeze({
    dept_search: [
      { id: 'rec_search_1', dept: '🛠️ Architect · 🇨🇳 中国青绿梯田', roleZone: 'architect', gardenMap: 'cn', role: 'Architect', title: '十秒钟从跨国报错日志里揪出慢查询真凶', body: '请帮我分析下面这段线上报错与耗时日志，按重要性排出最可疑的 2 个卡慢点，并给出一行可直接验证的排查命令（区分新加坡与北京机房时延）：\n【贴上日志片段】' },
      { id: 'rec_search_2', dept: '🛠️ Architect · 🇨🇳 中国青绿梯田', roleZone: 'architect', gardenMap: 'cn', role: 'Architect', title: '大促峰值前缓存穿透与超时兜底速查清单', body: '下周有海外流量高峰，请对照下面这段查询逻辑，帮我挑出容易发生缓存击穿或下游拖死的隐患，并给出 3 行降级兜底建议：\n【贴上接口说明】' },
      { id: 'rec_search_3', dept: '🎨 ProdBuilder · 🇨🇳 中国青绿梯田', roleZone: 'prodbuilder', gardenMap: 'cn', role: 'Product Builder', title: '把晦涩检索排序改动翻译成业务方秒懂的三句话', body: '请把下面这段底层召回与排序优化的技术说明，改写成运营和商务同事一眼看懂的 3 条体验变化（别堆术语）：\n【贴上技术改动】' },
    ],
    dept_agent: [
      { id: 'rec_agent_1', dept: '🎨 ProdBuilder · 🇸🇬 新加坡热带花田', roleZone: 'prodbuilder', gardenMap: 'sg', role: 'Product Builder', title: '防 Singlish 中英混杂问法跑偏的客服兜底提问词', body: '请帮我把下面这段客服智能体指令改得更稳：遇到新加坡用户中英夹杂（Singlish）提问能听懂重点，没把握回答就礼貌转人工工单，绝不瞎编政策：\n【贴上当前指令】' },
      { id: 'rec_agent_2', dept: '🛠️ Architect · 🇸🇬 新加坡热带花田', roleZone: 'architect', gardenMap: 'sg', role: 'Architect', title: '多工具串联调用超时自动降级保护模板', body: '当智能体连续调用外部查询接口超过 4 秒未返回时，请帮我设计一套优雅的半程结果先回传与重试话术，避免用户白屏干等：\n【贴上工具链路】' },
      { id: 'rec_agent_3', dept: '🎨 ProdBuilder · 🇸🇬 新加坡热带花田', roleZone: 'prodbuilder', gardenMap: 'sg', role: 'Product Builder', title: '上线前 20 条刁钻用户反问边界压测生成器', body: '我们要上线下面这个东南亚助手新技能，请帮我模拟当地用户最可能问出的 10 句口语化刁钻反问，测测会不会答非所问：\n【贴上功能描述】' },
    ],
    dept_growth: [
      { id: 'rec_growth_1', dept: '🚀 BizDriver · 🇺🇸 美国阳光果庄', roleZone: 'bizdriver', gardenMap: 'us', role: 'Business Driver', title: '周五 3 分钟自动写好东南亚客户投放复盘周报', body: '请把下面这组投放与转化数字整理成客户一眼爱看的简明双语周报：1) 本周跑得最好的亮点；2) 成本波动原因；3) 下周准备试的 2 个新动作：\n【贴上本周数据】' },
      { id: 'rec_growth_2', dept: '🚀 BizDriver · 🇸🇬 新加坡热带花田', roleZone: 'bizdriver', gardenMap: 'sg', role: 'Business Driver', title: '高情商跟进东南亚客户续约预算的双语破冰信', body: '客户上月测试效果不错但还没批下季度预算，请帮我写一封不催命、带行业新案例参考的中英双语跟进短邮件：\n【贴上客户背景】' },
      { id: 'rec_growth_3', dept: '🎨 ProdBuilder · 🇺🇸 美国阳光果庄', roleZone: 'prodbuilder', gardenMap: 'us', role: 'Product Builder', title: '落地页首屏流失率高的一眼诊断三板斧', body: '海外活动落地页点击不少但填表率偏低，请根据下面的页面文案与表单字段，帮我砍掉多余步骤并改出 2 版更吸引人的首屏标题：\n【贴上页面文案】' },
    ],
    dept_multimodal: [
      { id: 'rec_mm_1', dept: '🎨 ProdBuilder · 🇯🇵 日本樱木森田', roleZone: 'prodbuilder', gardenMap: 'jp', role: 'Product Builder', title: '宣传海报与多语种界面截图一键挑错提问词', body: '请仔细看这张海外活动配图或界面文案，帮我挑出：1) 英文/印尼语有没有生硬机翻味；2) 按钮字太长会不会爆框；3) 有没有容易引起当地误解的表达：\n【贴上海报文案或描述】' },
      { id: 'rec_mm_2', dept: '🎨 ProdBuilder · 🇯🇵 日本樱木森田', roleZone: 'prodbuilder', gardenMap: 'jp', role: 'Product Builder', title: '把长篇产品说明书浓缩成 30 秒演示视频分镜脚本', body: '请把下面这份新功能说明改写成 30 秒竖屏演示短片的 4 个镜头脚本（含画面拍啥、字幕写啥、英文配音怎么念）：\n【贴上功能说明】' },
      { id: 'rec_mm_3', dept: '🛠️ Architect · 🇯🇵 日本樱木森田', roleZone: 'architect', gardenMap: 'jp', role: 'Architect', title: '图片与文档识别接口异常格式防御清单', body: '用户上传模糊发票或超大旋转截图时容易报错，请帮我列出一份前端压缩预处理与后端友好错误提示的核对单：\n【贴上上传限制】' },
    ],
    dept_sg_local: [
      { id: 'rec_sg_1', dept: '🛠️ Architect · 🇸🇬 新加坡热带花田', roleZone: 'architect', gardenMap: 'sg', role: 'Architect', title: '发版前 30 秒自查新加坡隐私保护与公假免打扰清单', body: '请对照新加坡个人隐私保护规范和当地公休假习惯，帮我快速过一遍下面这个新功能：有没有漏打码准证号/手机号？定时消息会不会在晚上 7 点后或公假误发扰民？\n【贴上功能说明】' },
      { id: 'rec_sg_2', dept: '🚀 BizDriver · 🇸🇬 新加坡热带花田', roleZone: 'bizdriver', gardenMap: 'sg', role: 'Business Driver', title: '新加坡供应商合同与账期条款常见坑点速查', body: '准备和新加坡本地服务商签年度合作单，请帮我检查下面几条付款账期、消费税（9% GST）与解约通知期写得清不清楚：\n【贴上条款草稿】' },
      { id: 'rec_sg_3', dept: '🎨 ProdBuilder · 🇸🇬 新加坡热带花田', roleZone: 'prodbuilder', gardenMap: 'sg', role: 'Product Builder', title: '英语×简体中文×马来语界面词条地道润色器', body: '请把下面这组产品弹窗提示翻译成新加坡本地人看着亲切自然的英文和马来文，保持简短不超宽：\n【贴上界面词条】' },
    ],
    dept_infra: [
      { id: 'rec_infra_1', dept: '🛠️ Architect · 🇺🇸 美国阳光果庄', roleZone: 'architect', gardenMap: 'us', role: 'Architect', title: '发版切流前的一页纸安全回退检查单', body: '周四准备做跨机房灰度切流，请根据下面的变更内容帮我生成一张极简核对单：1) 监控看哪 3 个核心指标；2) 超过什么数字立刻一键回退；3) 回退完怎么验证干净：\n【贴上变更摘要】' },
      { id: 'rec_infra_2', dept: '🛠️ Architect · 🇯🇵 日本樱木森田', roleZone: 'architect', gardenMap: 'jp', role: 'Architect', title: '不甩锅、只找解法的跨地区故障复盘五步模板', body: '请把下面零散的故障排查时间线整理成一份清爽对事不对人的复盘简报：影响时长、止损动作、根因定位与本周内能落地的 2 项防呆改进：\n【贴上排查记录】' },
      { id: 'rec_infra_3', dept: '🛠️ Architect · 🇺🇸 美国阳光果庄', roleZone: 'architect', gardenMap: 'us', role: 'Architect', title: '测试环境与线上配置项防漏配自动比对词', body: '准备把新服务推上新加坡生产机房，请帮我比对下面两份环境变量清单，标出漏配、写死内网地址或超时设太长的地方：\n【贴上配置清单】' },
    ],
  });

  function getSkillGardenRecipes(roleZoneOpt, gardenMapOpt) {
    const all = Object.values(NEIGHBOR_DEPT_RECIPES).flat();
    const rFilter = roleZoneOpt ? resolveBizSkillRoleZone(roleZoneOpt) : '';
    const mFilter = gardenMapOpt ? resolveBizSkillGardenMap(gardenMapOpt) : '';
    return all
      .filter(r => (!rFilter || r.roleZone === rFilter) && (!mFilter || r.gardenMap === mFilter))
      .map(r => ({ ...r }));
  }

  function getNeighborDeptRecipes(deptId) {
    if (deptId && NEIGHBOR_DEPT_RECIPES[deptId]) {
      return NEIGHBOR_DEPT_RECIPES[deptId].map(r => ({ ...r }));
    }
    return Object.values(NEIGHBOR_DEPT_RECIPES).flat().map(r => ({ ...r }));
  }

  function stealNeighborPrompt(neighborIdOrObj, recipeIdx = 0) {
    const ds = getDS();
    const st = getState();
    if (!st) return false;

    let recipe = null;
    if (neighborIdOrObj && typeof neighborIdOrObj === 'object') {
      recipe = neighborIdOrObj;
    } else {
      const q = String(neighborIdOrObj || st.activeNeighborDeptId || 'dept_agent').trim();
      const allRecipes = Object.values(NEIGHBOR_DEPT_RECIPES).flat();
      const byRecipeId = allRecipes.find(r => r.id === q);
      if (byRecipeId) {
        recipe = byRecipeId;
      } else if (NEIGHBOR_DEPT_RECIPES[q]) {
        const list = NEIGHBOR_DEPT_RECIPES[q];
        const idx = Math.max(0, Math.min(list.length - 1, Number(recipeIdx) || 0));
        recipe = list[idx];
      } else {
        const preset = NEIGHBOR_DEPT_PROMPTS[q];
        if (preset) recipe = { id: `rec_${q}_${Number(recipeIdx) || 0}`, dept: preset.dept, role: preset.role, title: preset.title, body: preset.body };
      }
    }

    const key = (recipe && recipe.id) || `${String(neighborIdOrObj || 'dept_agent')}_${Number(recipeIdx) || 0}`;
    const deptTitle = (recipe && (recipe.dept || recipe.deptName)) || '隔壁部门';
    const promptTitle = (recipe && recipe.title) || '镇园实战秘籍';
    const promptBody = (recipe && recipe.body) || `【抄自 ${deptTitle}】${promptTitle}`;

    safeCopyClipboard(promptBody);
    notifyDailyProgress('biz_tool');

    // Save into player's prompt list & auto-pin to D-08 Starred Folder!
    const savedId = 'p_nb_' + key;
    if (Array.isArray(st.prompts) && !st.prompts.some(x => x && x.id === savedId)) {
      st.prompts.unshift({
        id: savedId,
        role: (recipe && recipe.role) || 'Product Builder',
        title: `【${deptTitle}秘籍】${promptTitle}`,
        body: promptBody,
        uses: 1,
        author: `${deptTitle}镇园秘籍库`,
      });
    }
    const curStars = getStarredPromptIds(st);
    if (!curStars.includes(savedId)) {
      if (ds && typeof ds.togglePromptStar === 'function') ds.togglePromptStar(savedId);
      else if (Array.isArray(st.starredPromptIds)) st.starredPromptIds.unshift(savedId);
    }

    if (rewardedNeighborPrompts.has(key)) {
      AudioEngine.sfx('choice');
      logMsg(`📋 已把【${deptTitle}】的《${promptTitle}》再次复制并置顶工位星标夹（该秘籍首抄 +15✨ 已领过啦）！`);
      refreshMountedContainers();
      return { ok: true, rewarded: false, rewardPoints: 0, savedId, title: promptTitle };
    }
    addBoundedSet(rewardedNeighborPrompts, key, 48);
    if (ds && typeof ds.addPoints === 'function') {
      ds.addPoints(15, 'neighbor_recipe');
    } else {
      awardPoints(15, 'neighbor_prompt', ['ai_distiller']);
    }
    if (isPlainObj(st.factors)) {
      st.factors.crossFlow = Math.min(100, (st.factors.crossFlow || 75) + 3);
    }
    AudioEngine.sfx('reward');
    floatRewardText('📚 抄回镇园秘籍 +15✨!', '#38bdf8');
    logMsg(`📚 成功从【${deptTitle}】秘籍库抄回《${promptTitle}》并置顶你的 D-08 星标夹，立拿 +15✨ 积分！`);
    refreshMountedContainers();
    return { ok: true, rewarded: true, rewardPoints: 15, savedId, title: promptTitle };
  }

  function toggleFocusTimer() {
    const ds = getDS();
    notifyDailyProgress('focus');
    if (ds && typeof ds.toggleFocus === 'function') {
      const running = ds.toggleFocus();
      AudioEngine.sfx(running ? 'astral' : 'choice');
      refreshMountedContainers();
      return running;
    }
    const st = getState();
    if (st) {
      st.focusRunning = !st.focusRunning;
      refreshMountedContainers();
      return st.focusRunning;
    }
    return false;
  }

  function resetFocusTimer(minutes = 25) {
    const st = getState();
    if (!st) return;
    const mins = Math.max(5, Math.min(60, Number(minutes) || 25));
    st.focusRunning = false;
    st.focusSec = mins * 60;
    logMsg(`🍅 番茄钟已调回 ${mins}:00（开着它专心干活时，小院里所有房子多产 +25% 积分！）。`);
    refreshMountedContainers();
  }

  function formatMmSs(totalSec) {
    const s = Math.max(0, Math.floor(Number(totalSec) || 0));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  // --------------------------------------------------------------------------
  // 4.5 v5.0 PERSONAL DESK EFFICIENCY SUITE (D-08 Four Everyday Work Tools)
  // --------------------------------------------------------------------------
  let lastObservedSgtYmd = '';
  let manualRolloverYmd = '';
  let manualRolloverBaseYmd = '';

  function computeRawSgtYmd() {
    const ds = getDS();
    if (ds && typeof ds.getSgtDateInfo === 'function') {
      try {
        const info = ds.getSgtDateInfo();
        if (info && typeof info.ymd === 'string' && info.ymd.length >= 8) return info.ymd;
      } catch (_) {}
    }
    const rawNow = Date.now();
    const safeMs = Number.isFinite(rawNow) ? rawNow : 1795564800000;
    const sgt = new Date(safeMs + 8 * 3600 * 1000);
    return sgt.toISOString().slice(0, 10);
  }

  function computeCurrentSgtYmd() {
    const rawYmd = computeRawSgtYmd();
    if (manualRolloverYmd) {
      if (rawYmd !== manualRolloverBaseYmd) {
        manualRolloverYmd = '';
        manualRolloverBaseYmd = '';
        return rawYmd;
      }
      return manualRolloverYmd;
    }
    return rawYmd;
  }

  function resetDailyVolatileCaches() {
    seenGeneratorFingerprints.clear();
    lastGenRewardAt = 0;
    lastPromptPubRewardAt = 0;
    tzInviteRewardedDate = '';
    weeklyReportRewardedDate = '';
    statusSignRewardedDate = '';
    handoffRewardedDate = '';
    meetingNoteRewardedDate = '';
    uiSession.deskSummaryPreview = '';
    uiSession.weeklyReportPreview = '';
    uiSession.handoffPreview = '';
  }

  function getSgtYmd() {
    const ymd = computeCurrentSgtYmd();
    if (!lastObservedSgtYmd) {
      lastObservedSgtYmd = ymd;
    } else if (ymd !== lastObservedSgtYmd) {
      lastObservedSgtYmd = ymd;
      resetDailyVolatileCaches();
    }
    return ymd;
  }

  function checkMidnightRollover(overrideOrOpts) {
    const isStr = typeof overrideOrOpts === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(overrideOrOpts.trim());
    const opts = isPlainObj(overrideOrOpts) ? overrideOrOpts : {};
    const explicitYmd = isStr ? overrideOrOpts.trim() : (typeof opts.dateKey === 'string' ? opts.dateKey.trim() : '');
    if (explicitYmd && /^\d{4}-\d{2}-\d{2}$/.test(explicitYmd)) {
      manualRolloverBaseYmd = computeRawSgtYmd();
      manualRolloverYmd = explicitYmd;
    }
    const prevDate = lastObservedSgtYmd;
    const currentDate = computeCurrentSgtYmd();
    const rolledOver = Boolean((prevDate && prevDate !== currentDate) || explicitYmd);
    lastObservedSgtYmd = currentDate;
    if (rolledOver || opts.forceReset) {
      resetDailyVolatileCaches();
      if (opts.refreshUi !== false) {
        refreshMountedContainers();
      }
    }
    const res = { ok: true, rolledOver: Boolean(prevDate ? prevDate !== currentDate : Boolean(explicitYmd)), previousDate: prevDate || currentDate, currentDate };
    Object.defineProperty(res, 'toString', { value: () => `${res.currentDate}(rolledOver=${res.rolledOver})`, enumerable: false });
    return res;
  }

  function getSgtHm() {
    const rawNow = Date.now();
    const safeMs = Number.isFinite(rawNow) ? rawNow : 1795564800000;
    const sgt = new Date(safeMs + 8 * 3600 * 1000);
    return sgt.toISOString().slice(11, 16);
  }

  function normalizeDeskTab(rawTab) {
    const t = String(rawTab || '').trim().toLowerCase();
    if (t === 'weekly' || t === 'weekly_report' || t === 'friday') {
      uiSession.todoSubMode = 'weekly';
      return 'todo';
    }
    if (t === 'daily' || t === 'summary') {
      uiSession.todoSubMode = 'daily';
      return 'todo';
    }
    if (t === 'mask' || t === 'sanitizer' || t === 'privacy' || t === 'scrub') {
      return 'mask';
    }
    if (
      t === 'decoy' || t === 'astral' || t === 'potion' || t === 'decoy_tz' ||
      t === 'care' || t === 'focus' || t === 'desk_care' || t === 'status_sign' || t === 'status' || t === 'presence' ||
      t === 'tz' || t === 'tz_clock' || t === 'clock' || t === 'meeting_clock' || t === 'world_clock' ||
      t === 'meeting_note' || t === 'agenda' || t === 'short_meeting' || t === 'minutes'
    ) {
      return 'tz_clock';
    }
    // Backward-compat: legacy tabs ('todo', 'handoff', 'leave', 'vacation', 'handover', 'history', 'recent', 'desk_history', 'drafts', 'star', 'starred', 'prompts', 'template', 'reply', 'polisher', 'bilingual') converge to 'todo'
    return 'todo';
  }

  function recordDeskHistoryEntry(rawEntry = {}) {
    const content = String(rawEntry.content ?? rawEntry.text ?? rawEntry.body ?? '').trim();
    if (!content) return null;
    const item = {
      id: String(rawEntry.id || `dh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
      kind: String(rawEntry.kind || 'deliverable'),
      icon: String(rawEntry.icon || '📄'),
      label: String(rawEntry.label || '工位生成记录'),
      title: String(rawEntry.title || rawEntry.label || '工位草稿').replace(/\s+/g, ' ').trim().slice(0, 60),
      content: content.slice(0, 3200),
      text: content.slice(0, 3200),
      createdAt: String(rawEntry.createdAt || getSgtHm()),
    };

    const ds = getDS();
    if (ds && typeof ds.pushDeskHistory === 'function') {
      ds.pushDeskHistory(item);
      return item;
    }

    const st = getState();
    if (st && Array.isArray(st.deskHistory)) {
      const dedup = st.deskHistory.filter(x => x && (x.content || x.text) !== item.content);
      st.deskHistory = [item, ...dedup].slice(0, 8);
    } else {
      localDeskHistoryFallback = [item, ...localDeskHistoryFallback.filter(x => x && x.content !== item.content)].slice(0, 8);
      if (st) st.deskHistory = localDeskHistoryFallback.map(x => ({ ...x }));
    }
    return item;
  }

  function getSafeDeskHistory() {
    const ds = getDS();
    let raw = null;
    if (ds && typeof ds.getDeskHistory === 'function') {
      raw = ds.getDeskHistory();
    } else {
      const st = getState();
      raw = (st && Array.isArray(st.deskHistory)) ? st.deskHistory : localDeskHistoryFallback;
    }
    const list = Array.isArray(raw) ? raw : [];
    return list.slice(0, 8).map((x, i) => {
      const txt = String((x && (x.content ?? x.text ?? x.body)) || '');
      return {
        id: String((x && x.id) || `dh_idx_${i}`),
        kind: String((x && x.kind) || 'deliverable'),
        icon: String((x && x.icon) || '📄'),
        label: String((x && x.label) || '生成成果'),
        title: String((x && x.title) || txt.split('\n')[0] || '生成草稿').slice(0, 60),
        content: txt,
        createdAt: String((x && (x.createdAt || x.time || x.hm)) || ''),
      };
    });
  }

  function clearSafeDeskHistory() {
    const ds = getDS();
    localDeskHistoryFallback = [];
    if (ds && typeof ds.clearDeskHistory === 'function') {
      ds.clearDeskHistory();
    } else {
      const st = getState();
      if (st) st.deskHistory = [];
    }
    AudioEngine.sfx('click');
    uiSession.deskNotice = '🗑️ 已清空工位最近生成记录。';
    refreshMountedContainers();
    return { ok: true };
  }

  function copyDeskHistoryItem(entryId) {
    const list = getSafeDeskHistory();
    const hit = list.find(x => x.id === entryId) || list[0];
    if (!hit) return { ok: false };
    safeCopyClipboard(hit.content);
    AudioEngine.sfx('choice');
    uiSession.deskNotice = `📋 已找回并复制【${hit.label} · ${hit.title.slice(0, 20)}】到剪贴板！`;
    uiSession.lastRewardNotice = uiSession.deskNotice;
    logMsg(uiSession.deskNotice);
    refreshMountedContainers();
    return { ok: true, entry: hit };
  }

  // v10.0 Polite Bilingual InfoFlow / Calendar Status Signatures
  const STATUS_SIGN_PRESETS = Object.freeze({
    coding: {
      key: 'coding',
      label: '🎧 深度写代码中',
      presence: 'dnd',
      zh: '🎧 沉浸写代码/攻关中，消息暂时切静音啦～急事请直接打语音，一般留言我稍后集中秒回！',
      en: '🎧 Heads-down coding (notifications muted) — ping via voice call if urgent, otherwise will reply shortly!',
    },
    offwork: {
      key: 'offwork',
      label: '🌙 19:00 准点下班护眠',
      presence: 'dnd',
      zh: '🌙 已准点下班充电休息（19:00 后免拉夜会）～事项请留共享文档或发免开会拍板卡，明早 09:30 第一时间跟进！',
      en: '🌙 Off for the evening after 7:00 PM SGT — please drop notes on our shared doc, will follow up at 9:30 AM!',
    },
    holiday: {
      key: 'holiday',
      label: '🌴 新加坡公假/休假交接',
      presence: 'dnd',
      zh: '🌴 今日新加坡公假/休假暂离工位，紧急线上事项请联系组内值班同学，归来后第一时间回复，感谢理解！',
      en: '🌴 Out of Office (SG Public Holiday / Leave) — please reach our on-duty teammate if urgent; back soon!',
    },
    teabreak: {
      key: 'teabreak',
      label: '🧋 茶水间喝拉茶小憩',
      presence: 'kopi_o',
      zh: '🧋 去茶水间冲杯热拉茶醒醒神，15 分钟后回 D-08 工位继续干活，有事留言马上回～',
      en: '🧋 Quick Kopi / Teh Tarik break — back at my desk in 15 mins, feel free to leave a message!',
    },
  });

  function buildStatusSignature(presetKey, customNote) {
    const pr = STATUS_SIGN_PRESETS[presetKey] || STATUS_SIGN_PRESETS.coding;
    const cleanNote = String(customNote ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
    const noteSuffixZh = cleanNote ? `（补充：${cleanNote}）` : '';
    const noteSuffixEn = cleanNote ? ` [Note: ${cleanNote}]` : '';
    const zh = `${pr.zh}${noteSuffixZh}`;
    const en = `${pr.en}${noteSuffixEn}`;
    const fullText = `${zh}\n${en}`;
    return { key: pr.key, label: pr.label, presence: pr.presence, zh, en, fullText };
  }

  function isStatusSignRewardedToday(st) {
    const target = st || getState();
    const ymd = getSgtYmd();
    if (target && (target.statusSignRewardDate === ymd || target.dailyStatusSignDate === ymd)) return true;
    return statusSignRewardedDate === ymd;
  }

  function generateAndCopyStatusSignature(presetKey, customNote) {
    if (presetKey && STATUS_SIGN_PRESETS[presetKey]) {
      uiSession.statusSignKey = presetKey;
    }
    if (typeof customNote === 'string') {
      uiSession.statusSignNote = customNote;
    }
    const ds = getDS();
    const st = getState();
    const sig = buildStatusSignature(uiSession.statusSignKey, uiSession.statusSignNote);
    if (st && sig.presence) {
      st.myPresence = sig.presence;
    }

    safeCopyClipboard(sig.fullText);
    recordDeskHistoryEntry({
      kind: 'status_sign',
      icon: '🔕',
      label: '礼貌状态签名',
      title: sig.label,
      content: sig.fullText,
    });
    notifyDailyProgress('biz_tool');

    const ymd = getSgtYmd();
    let rewarded = false;
    if (ds && typeof ds.claimDailyStatusSignBonus === 'function') {
      const r = ds.claimDailyStatusSignBonus({ preset: sig.key, label: sig.label });
      rewarded = Boolean(r && !r.alreadyClaimed && (r.rewardPoints > 0 || r.ok));
      statusSignRewardedDate = ymd;
    } else if (!isStatusSignRewardedToday(st)) {
      statusSignRewardedDate = ymd;
      if (st) st.statusSignRewardDate = ymd;
      if (ds && typeof ds.addPoints === 'function') ds.addPoints(10, 'status_sign');
      else awardPoints(10, 'status_sign', ['goose_sentry']);
      rewarded = true;
    }

    AudioEngine.sfx(rewarded ? 'reward' : 'choice');
    const msg = rewarded
      ? `🎉 双语状态签名【${sig.label}】已复制！首用奖励 +10✨`
      : `📋 双语状态签名【${sig.label}】已复制到剪贴板！`;
    uiSession.deskNotice = msg;
    uiSession.lastRewardNotice = msg;
    logMsg(msg);
    refreshMountedContainers();
    return { ok: true, rewarded, signature: sig, text: sig.fullText };
  }

  // v11.0 30-Second Leave / Cross-Team Crisp Bilingual Handoff Card
  const HANDOFF_AWAY_WINDOWS = Object.freeze({
    tomorrow_1d: {
      key: 'tomorrow_1d',
      labelZh: '明天全天休年假（下个工作日 09:30 SGT 归岗）',
      labelEn: 'Tomorrow Full-Day Leave (Back next working day 9:30 AM SGT)',
    },
    sg_holiday: {
      key: 'sg_holiday',
      labelZh: '新加坡公休假暂离 1 天（次日 09:30 SGT 归岗）',
      labelEn: 'Singapore Public Holiday (Back tomorrow 9:30 AM SGT)',
    },
    half_day_pm: {
      key: 'half_day_pm',
      labelZh: '今天下午 14:00–18:00 请假半天（明早 09:30 归岗）',
      labelEn: 'This Afternoon 2:00–6:00 PM SGT Off (Back tomorrow 9:30 AM)',
    },
    thu_fri_2d: {
      key: 'thu_fri_2d',
      labelZh: '周四至周五休假 2 天（下周一 09:30 SGT 归岗）',
      labelEn: 'Thu–Fri Annual Leave (Back Mon 9:30 AM SGT)',
    },
  });

  function getHandoffBuddyChips() {
    const ds = getDS();
    const chips = [
      {
        id: 'on_duty',
        chipLabel: '👥 组内值班搭子',
        buddyZh: '组内当日值班同学',
        buddyEn: 'On-duty teammate',
      },
    ];
    if (ds && typeof ds.getFriendsList === 'function') {
      const friends = ds.getFriendsList();
      if (Array.isArray(friends)) {
        friends.slice(0, 5).forEach(f => {
          if (!f) return;
          const nm = String(f.displayName || f.alias || '好友同事').trim();
          const dept = f.trueDeptShort || (f.deptShort && !String(f.deptShort).includes('🔒') ? f.deptShort : '');
          const dcode = f.deskCode || '';
          const fullZh = `${nm}${dept ? '·' + dept : ''}${dcode ? ' (' + dcode + ')' : ''}`;
          chips.push({
            id: String(f.cwId || nm),
            chipLabel: `💛 ${nm}${dept ? '·' + dept : ''}`,
            buddyZh: fullZh,
            buddyEn: `${nm}${dcode ? ' (Desk ' + dcode + ')' : ''}`,
          });
        });
      }
    }
    return chips;
  }

  function isHandoffRewardedToday(st) {
    const target = st || getState();
    const ymd = getSgtYmd();
    if (target && (target.dailyHandoffCardDate === ymd || target.handoffCardRewardDate === ymd)) return true;
    return handoffRewardedDate === ymd;
  }

  function buildHandoffCard(customOpts = {}) {
    const st = getState();
    const deskCode = (st && st.deskCode) || 'D-08';
    const winKey = customOpts.windowKey || uiSession.handoffWindowKey || 'tomorrow_1d';
    const winObj = HANDOFF_AWAY_WINDOWS[winKey] || HANDOFF_AWAY_WINDOWS.tomorrow_1d;

    const chips = getHandoffBuddyChips();
    const defaultBuddy = chips.length > 1 ? chips[1] : chips[0];
    const rawBuddy = String(customOpts.buddyName ?? uiSession.handoffBuddyName ?? '').trim();
    const matchedChip = chips.find(c => c.buddyZh === rawBuddy || c.id === rawBuddy) || (!rawBuddy ? defaultBuddy : null);
    const buddyZh = matchedChip ? matchedChip.buddyZh : (rawBuddy || defaultBuddy.buddyZh);
    const buddyEn = matchedChip ? matchedChip.buddyEn : (rawBuddy || defaultBuddy.buddyEn);

    const extraNote = String(customOpts.note ?? uiSession.handoffNote ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
    const pendingTodos = getSafeDeskTodos().filter(t => t && !t.done && t.text).map(t => t.text);
    const items = pendingTodos.length > 0
      ? pendingTodos.slice(0, 4)
      : ['日常线上监控巡检正常，相关背景说明已整理至组内共享文档'];

    const zhLines = items.map((txt, idx) => `  ${idx + 1}. ${txt}（相关文档与上下文已备齐）`).join('\n');
    const enLines = items.map((txt, idx) => `  ${idx + 1}. ${txt}`).join('\n');

    const cardText = [
      `🤝【休假 / 暂离清爽交接卡 · 工位 ${deskCode}】`,
      `🗓️ 暂离时段：${winObj.labelZh}`,
      `🙋 代班搭子：${buddyZh}（紧急线上事项可直接团队IM找 Ta 搭把手，常规留言我归岗第一时间回复）`,
      `📌 待跟进事项（共 ${items.length} 项）：`,
      zhLines,
      ...(extraNote ? [`📎 交接备注：${extraNote}`] : []),
      `---`,
      `🌴【Quick Leave Handover · Desk ${deskCode}】`,
      `🗓️ Away Window: ${winObj.labelEn}`,
      `🙋 Backup Buddy: ${buddyEn} (Ping directly for urgent issues; async notes welcome!)`,
      `📌 Active Items (${items.length}):`,
      enLines,
      ...(extraNote ? [`📎 Note: ${extraNote}`] : []),
    ].join('\n');

    return {
      deskCode,
      windowKey: winObj.key,
      buddyZh,
      buddyEn,
      pendingCount: pendingTodos.length,
      items,
      cardText,
    };
  }

  function generateAndCopyHandoffCard(customOpts = {}) {
    if (customOpts.windowKey && HANDOFF_AWAY_WINDOWS[customOpts.windowKey]) {
      uiSession.handoffWindowKey = customOpts.windowKey;
    }
    if (typeof customOpts.buddyName === 'string') {
      uiSession.handoffBuddyName = customOpts.buddyName;
    }
    if (typeof customOpts.note === 'string') {
      uiSession.handoffNote = customOpts.note;
    }

    const ds = getDS();
    const st = getState();
    const built = buildHandoffCard();
    uiSession.handoffPreview = built.cardText;
    uiSession.todoSubMode = 'handoff';

    safeCopyClipboard(built.cardText);
    recordDeskHistoryEntry({
      kind: 'handoff_card',
      icon: '🤝',
      label: '休假清爽交接单',
      title: `代班搭子：${built.buddyZh.slice(0, 24)}`,
      content: built.cardText,
    });
    notifyDailyProgress('biz_tool');

    const ymd = getSgtYmd();
    let rewarded = false;
    if (ds && typeof ds.claimDailyHandoffCardBonus === 'function') {
      const r = ds.claimDailyHandoffCardBonus({ buddy: built.buddyZh, windowKey: built.windowKey });
      rewarded = Boolean(r && !r.alreadyClaimed && (r.rewardPoints > 0 || r.ok));
      handoffRewardedDate = ymd;
    } else if (!isHandoffRewardedToday(st)) {
      handoffRewardedDate = ymd;
      if (st) st.dailyHandoffCardDate = ymd;
      if (ds && typeof ds.addPoints === 'function') ds.addPoints(15, 'handoff_card');
      else awardPoints(15, 'handoff_card', ['friend_kiosk']);
      if (ds && typeof ds.emit === 'function') ds.emit('desk:handoffCardClaimed', { dateKey: ymd, rewardPoints: 15 });
      rewarded = true;
    }

    AudioEngine.sfx(rewarded ? 'reward' : 'choice');
    const msg = rewarded
      ? '🎉 双语休假交接单已复制并存记录！首用奖励 +15✨'
      : '📋 最新双语休假交接单已复制到剪贴板！';
    uiSession.deskNotice = msg;
    uiSession.lastRewardNotice = msg;
    logMsg(msg);
    refreshMountedContainers();
    return { ok: true, rewarded, handoff: built, cardText: built.cardText };
  }

  function getSafeDeskTodos() {
    const ds = getDS();
    if (ds && typeof ds.getDeskTodos === 'function') {
      return ds.getDeskTodos();
    }
    const st = getState();
    if (st && Array.isArray(st.deskTodos)) {
      return st.deskTodos
        .filter(item => isPlainObj(item) && typeof item.text === 'string')
        .map(item => ({ ...item }));
    }
    return [
      { id: 'td_1', text: '把接口联调自测跑通并提交代码', done: true, createdAt: '10:15' },
      { id: 'td_2', text: '跟新加坡同事确认下周上线时间表', done: false, createdAt: '11:20' },
    ];
  }

  function deskAddTodo(rawText) {
    const clean = String(rawText ?? '').replace(/\s+/g, ' ').trim().slice(0, 160);
    if (!clean) {
      AudioEngine.sfx('error');
      uiSession.deskNotice = '⚠️ 先随手写一句今天要办的事再按回车或添加吧～';
      refreshAllPersonalDesks();
      refreshMountedContainers();
      return { ok: false, reason: 'empty' };
    }
    const ds = getDS();
    let res = null;
    if (ds && typeof ds.addDeskTodo === 'function') {
      res = ds.addDeskTodo(clean);
    } else {
      const st = getState();
      const item = {
        id: `td_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text: clean,
        done: false,
        createdAt: getSgtHm(),
      };
      if (st) {
        const next = Array.isArray(st.deskTodos) ? [item, ...st.deskTodos] : [item];
        st.deskTodos = next.slice(0, 25);
      }
      res = { ok: true, item };
    }
    notifyDailyProgress('biz_tool');
    AudioEngine.sfx('choice');
    uiSession.deskNotice = `📝 已贴上工位便签：「${clean}」`;
    refreshAllPersonalDesks();
    refreshMountedContainers();
    return res || { ok: true };
  }

  const SAMPLE_TRIO_TODOS = Object.freeze([
    { text: '跟隔壁组同事把跨地区接口联调跑通，顺手验证超时兜底', done: true },
    { text: '提测发版前用隐私打码器过一遍日志，确保零手机号准证外泄', done: false },
    { text: '下午 18:30 前把待定方案写成免开会拍板卡发群，19:00 准点下班', done: false },
  ]);

  function fillSampleTodoTrio() {
    const ds = getDS();
    const st = getState();
    const existing = new Set(getSafeDeskTodos().map(t => String(t && t.text || '').trim()));
    let addedCount = 0;

    for (let i = SAMPLE_TRIO_TODOS.length - 1; i >= 0; i--) {
      const sample = SAMPLE_TRIO_TODOS[i];
      if (existing.has(sample.text)) continue;
      if (ds && typeof ds.addDeskTodo === 'function') {
        const added = ds.addDeskTodo(sample.text);
        if (sample.done && added && added.item && added.item.id && typeof ds.toggleDeskTodo === 'function') {
          ds.toggleDeskTodo(added.item.id);
        }
      } else if (st) {
        const item = {
          id: `td_trio_${Date.now()}_${i}`,
          text: sample.text,
          done: Boolean(sample.done),
          createdAt: getSgtHm(),
        };
        st.deskTodos = Array.isArray(st.deskTodos) ? [item, ...st.deskTodos].slice(0, 25) : [item];
      }
      if (sample.done && ds && typeof ds.appendTodayToWeeklyLog === 'function') {
        ds.appendTodayToWeeklyLog(sample.text);
      }
      addedCount += 1;
    }

    notifyDailyProgress('biz_tool');
    uiSession.deskSummaryPreview = buildDailySummaryText(st);
    uiSession.weeklyReportPreview = buildFridayWeeklyReport(st);
    uiSession.handoffPreview = buildHandoffCard().cardText;
    AudioEngine.sfx('sparkle');
    uiSession.deskNotice = addedCount > 0
      ? `✨ 已填入 ${addedCount} 条今日示例（自动同步周报与交接单）！`
      : '✨ 今日三件套示例已在便签板上，可直接切换预览！';
    refreshMountedContainers();
    return { ok: true, addedCount, todos: getSafeDeskTodos() };
  }

  function deskToggleTodo(todoId) {
    const ds = getDS();
    if (ds && typeof ds.toggleDeskTodo === 'function') {
      ds.toggleDeskTodo(todoId);
    } else {
      const st = getState();
      if (st && Array.isArray(st.deskTodos)) {
        const hit = st.deskTodos.find(x => x && x.id === todoId);
        if (hit) hit.done = !hit.done;
      }
    }
    AudioEngine.sfx('click');
    refreshAllPersonalDesks();
    refreshMountedContainers();
    return { ok: true };
  }

  function deskRemoveTodo(todoId) {
    const ds = getDS();
    if (ds && typeof ds.removeDeskTodo === 'function') {
      ds.removeDeskTodo(todoId);
    } else {
      const st = getState();
      if (st && Array.isArray(st.deskTodos)) {
        st.deskTodos = st.deskTodos.filter(x => x && x.id !== todoId);
      }
    }
    AudioEngine.sfx('click');
    refreshAllPersonalDesks();
    refreshMountedContainers();
    return { ok: true };
  }

  function buildDailySummaryText(st) {
    const todos = getSafeDeskTodos();
    const doneItems = todos.filter(x => x && x.done);
    const pendingItems = todos.filter(x => x && !x.done);
    const deskCode = (st && st.deskCode) || 'D-08';
    const focusMins = Math.max(0, Number(st && st.focusMinutesToday) || 25);
    const ymd = getSgtYmd();

    const doneLines = doneItems.length > 0
      ? doneItems.map((x, i) => `  ${i + 1}. ${x.text}`).join('\n')
      : '  1. 推进日常研发联调与跨地区消息同步';
    const nextLines = pendingItems.length > 0
      ? pendingItems.map((x, i) => `  ${i + 1}. ${x.text}`).join('\n')
      : '  1. 按本周排期稳步跟进下一阶段任务';

    return [
      `📝【今日工作完成小结 · ${ymd}（工位 ${deskCode}）】`,
      `✅ 今日已完成（${doneItems.length} 项）：`,
      doneLines,
      `📌 明日待跟进（${pendingItems.length} 项）：`,
      nextLines,
      `🍅 今日专注投入：累计完成 ${focusMins} 分钟沉浸专注时段`,
    ].join('\n');
  }

  function generateAndCopyDailySummary() {
    const ds = getDS();
    const st = getState();
    const summaryText = buildDailySummaryText(st);
    uiSession.deskSummaryPreview = summaryText;
    uiSession.todoSubMode = 'daily';
    safeCopyClipboard(summaryText);
    recordDeskHistoryEntry({ kind: 'daily_summary', icon: '📝', label: '今日下班小结', title: `今日完成小结 (${getSgtYmd()})`, content: summaryText });
    notifyDailyProgress('biz_tool');

    const ymd = getSgtYmd();
    let rewarded = false;
    if (ds && typeof ds.claimDeskSummaryReward === 'function') {
      const r = ds.claimDeskSummaryReward();
      rewarded = Boolean(r && !r.alreadyClaimed && r.rewardPoints > 0);
    } else if (st) {
      if (st.deskSummaryRewardDate !== ymd) {
        st.deskSummaryRewardDate = ymd;
        awardPoints(15, 'desk_summary', ['ai_distiller']);
        if (ds && typeof ds.emit === 'function') {
          ds.emit('desk:summaryCopied', { dateKey: ymd, rewardPoints: 15 });
        }
        rewarded = true;
      }
    }

    if (rewarded) {
      AudioEngine.sfx('reward');
      uiSession.deskNotice = '🎉 今日完成小结已生成复制！首用奖励 +15✨ 到账！';
    } else {
      AudioEngine.sfx('choice');
      uiSession.deskNotice = '📋 最新【今日工作完成小结】已复制到剪贴板！';
    }
    refreshAllPersonalDesks();
    refreshMountedContainers();
    return { ok: true, summaryText, rewarded };
  }

  function getSafeWeeklyLedger(st) {
    const ds = getDS();
    if (ds && typeof ds.getWeeklyWorkLog === 'function') {
      const log = ds.getWeeklyWorkLog();
      return {
        rows: log,
        totalDoneCount: Number(log.totalDoneCount) || log.reduce((a, r) => a + ((r && r.items) ? r.items.length : 0), 0),
        totalFocusMin: Number(log.totalFocusMin) || log.reduce((a, r) => a + (Number(r && r.focusMin) || 0), 0),
        todayDayKey: log.todayDayKey || 'wed',
        canClaimWeeklyReward: typeof log.canClaimWeeklyReward === 'boolean'
          ? log.canClaimWeeklyReward
          : (weeklyReportRewardedDate !== getSgtYmd()),
      };
    }

    const doneTodos = getSafeDeskTodos().filter(t => t && t.done).map(t => t.text);
    const todayFocus = Math.max(25, Number(st && st.focusMinutesToday) || 25);
    const fallbackRows = [
      { dayKey: 'mon', dayLabel: '周一', focusMin: 50, helpedNote: '帮搜索组核对跨机房接口耗时配置', items: ['跑通本周新改接口自测并清理日志手机号明文', '发免开会拍板卡对齐灰度开关方案'] },
      { dayKey: 'tue', dayLabel: '周二', focusMin: 50, helpedNote: '顺手分享新加坡双语催办邮件模板', items: ['跟进新加坡合作方签证与排期确认邮件'] },
      { dayKey: 'wed', dayLabel: '周三', focusMin: todayFocus, helpedNote: '', items: doneTodos.length ? doneTodos : ['推进核心需求联调与代码评审'] },
      { dayKey: 'thu', dayLabel: '周四', focusMin: 0, helpedNote: '', items: [] },
      { dayKey: 'fri', dayLabel: '周五', focusMin: 0, helpedNote: '', items: [] },
    ];
    return {
      rows: fallbackRows,
      totalDoneCount: fallbackRows.reduce((a, r) => a + r.items.length, 0),
      totalFocusMin: fallbackRows.reduce((a, r) => a + r.focusMin, 0),
      todayDayKey: 'wed',
      canClaimWeeklyReward: (st && st.weeklyReportRewardDate ? st.weeklyReportRewardDate !== getSgtYmd() : weeklyReportRewardedDate !== getSgtYmd()),
    };
  }

  function normalizeWeeklyFormat(rawFmt) {
    const f = String(rawFmt || '').trim().toLowerCase();
    if (f === 'doc' || f === 'md' || f === 'markdown' || f === 'list' || f === 'heading') return 'doc';
    return 'plain';
  }

  function buildFridayWeeklyReport(stOrFmt, fmtArg) {
    const isFmtFirst = typeof stOrFmt === 'string';
    const target = (!isFmtFirst && isPlainObj(stOrFmt)) ? stOrFmt : getState();
    const fmt = normalizeWeeklyFormat(isFmtFirst ? stOrFmt : (fmtArg || uiSession.weeklyReportFormat));
    const deskCode = (target && target.deskCode) || 'D-08';
    const ledger = getSafeWeeklyLedger(target);
    const todos = getSafeDeskTodos();
    const pendingTodos = todos.filter(x => x && !x.done && x.text).map(x => x.text);

    const doneFlat = [];
    const helpedNotes = [];
    ledger.rows.forEach(r => {
      if (!r) return;
      (r.items || []).forEach(txt => {
        if (txt && !doneFlat.includes(txt)) {
          doneFlat.push(`【${r.dayLabel}】${txt}`);
        }
      });
      if (r.helpedNote && !helpedNotes.includes(r.helpedNote)) {
        helpedNotes.push(r.helpedNote);
      }
    });

    if (target && Array.isArray(target.bounties)) {
      target.bounties.filter(b => isPlainObj(b) && b.solved && !b.mine).slice(0, 2).forEach(b => {
        helpedNotes.push(`解答跨组求助《${String(b.title || '').slice(0, 26)}》`);
      });
    }
    if (helpedNotes.length === 0) {
      helpedNotes.push('与新加坡及北京同事通过共享文档高效对齐，顺手整理好用的提问词模板');
    }

    const nextThree = [...pendingTodos];
    const defaultPlans = [
      '跟进下周线上灰度观察与监控指标核对',
      '同步跨地区合作方排期节点，提前发免开会拍板卡对齐',
      '持续整理高频提问词与自测防呆清单，稳保准点下班',
    ];
    for (const dp of defaultPlans) {
      if (nextThree.length >= 3) break;
      if (!nextThree.includes(dp)) nextThree.push(dp);
    }

    if (fmt === 'doc') {
      return [
        `# 📅 本周工作清爽周报 · 工位 ${deskCode}（五天累计专注 ${ledger.totalFocusMin} 分钟）`,
        ``,
        `## 一、本周做成了啥（共落地 ${doneFlat.length} 项实在进展）`,
        ...(doneFlat.length > 0 ? doneFlat.map(line => `- ${line}`) : ['- 稳步推进本周核心研发与跨地区业务跟进']),
        ``,
        `## 二、顺手帮了谁（跨组搭把手与经验共享）`,
        ...helpedNotes.slice(0, 3).map(h => `- ${h}`),
        ``,
        `## 三、下周三件事（目标清晰、准点收工）`,
        ...nextThree.slice(0, 3).map(p => `- ${p}`),
      ].join('\n');
    }

    return [
      `📅【本周工作清爽周报 · 工位 ${deskCode}｜五天累计专注 ${ledger.totalFocusMin} 分钟】`,
      ``,
      `一、【本周做成了啥】（共落地 ${doneFlat.length} 项实在进展）`,
      ...(doneFlat.length > 0 ? doneFlat.map((line, i) => `  ${i + 1}. ${line}`) : ['  1. 稳步推进本周核心研发与跨地区业务跟进']),
      ``,
      `二、【顺手帮了谁】（跨组搭把手与经验共享）`,
      ...helpedNotes.slice(0, 3).map(h => `  • ${h}`),
      ``,
      `三、【下周三件事】（目标清晰、准点收工）`,
      ...nextThree.slice(0, 3).map((p, i) => `  ${i + 1}. ${p}`),
    ].join('\n');
  }

  function switchWeeklyReportFormat(rawFmt, opts = {}) {
    const fmt = normalizeWeeklyFormat(rawFmt);
    uiSession.weeklyReportFormat = fmt;
    uiSession.todoSubMode = 'weekly';
    const reportText = buildFridayWeeklyReport(getState(), fmt);
    uiSession.weeklyReportPreview = reportText;
    if (opts.copy !== false) {
      safeCopyClipboard(reportText);
      const fmtLabel = fmt === 'doc' ? '文档列表版' : '团队IM纯文本版';
      recordDeskHistoryEntry({ kind: 'weekly_report', icon: '📅', label: `周五周报(${fmtLabel})`, title: `本周五日汇总 · ${fmtLabel}`, content: reportText });
      notifyDailyProgress('biz_tool');
      AudioEngine.sfx('choice');
      uiSession.deskNotice = fmt === 'doc'
        ? '📝 已切为【文档列表版】并复制，直贴知识库超清爽！'
        : '📋 已切为【团队IM纯文本版】并复制，直贴群聊超顺手！';
    }
    refreshMountedContainers();
    const res = { ok: true, format: fmt, reportText };
    Object.defineProperty(res, 'toString', { value: () => reportText, enumerable: false });
    return res;
  }

  function generateAndCopyWeeklyReport(fmtOrOpts) {
    const ds = getDS();
    const st = getState();
    if (typeof fmtOrOpts === 'string' && fmtOrOpts.trim()) {
      uiSession.weeklyReportFormat = normalizeWeeklyFormat(fmtOrOpts);
    } else if (isPlainObj(fmtOrOpts) && fmtOrOpts.format) {
      uiSession.weeklyReportFormat = normalizeWeeklyFormat(fmtOrOpts.format);
    }
    const fmt = normalizeWeeklyFormat(uiSession.weeklyReportFormat);
    const doneToday = getSafeDeskTodos().filter(t => t && t.done && t.text);
    if (ds && typeof ds.appendTodayToWeeklyLog === 'function' && doneToday.length > 0) {
      doneToday.forEach(t => ds.appendTodayToWeeklyLog(t.text));
    }

    const reportText = buildFridayWeeklyReport(st, fmt);
    uiSession.weeklyReportPreview = reportText;
    uiSession.todoSubMode = 'weekly';
    safeCopyClipboard(reportText);
    const fmtLabel = fmt === 'doc' ? '文档列表版' : '团队IM纯文本版';
    recordDeskHistoryEntry({ kind: 'weekly_report', icon: '📅', label: `周五周报(${fmtLabel})`, title: `本周五日汇总(${fmtLabel} · ${getSgtYmd()})`, content: reportText });
    notifyDailyProgress('biz_tool');

    const ymd = getSgtYmd();
    let rewarded = false;
    let gainedPts = 15;
    if (ds && typeof ds.claimWeeklyReportReward === 'function') {
      const r = ds.claimWeeklyReportReward();
      rewarded = Boolean(r && !r.alreadyClaimed && r.rewardPoints > 0);
      if (rewarded && Number(r.rewardPoints) > 0) gainedPts = Number(r.rewardPoints);
    } else if (weeklyReportRewardedDate !== ymd) {
      weeklyReportRewardedDate = ymd;
      if (st) st.weeklyReportRewardDate = ymd;
      if (ds && typeof ds.addPoints === 'function') ds.addPoints(15, 'weekly_report');
      else awardPoints(15, 'weekly_report', ['ai_distiller']);
      if (ds && typeof ds.emit === 'function') ds.emit('weekly:reportClaimed', { dateKey: ymd, rewardPoints: 15 });
      rewarded = true;
    }

    AudioEngine.sfx(rewarded ? 'reward' : 'choice');
    const msg = rewarded
      ? `🎉 干净下班周报（${fmtLabel}）已生成并复制！奖励 +${gainedPts}✨`
      : `📋 最新【干净下班周报 · ${fmtLabel}】已复制到剪贴板！`;
    uiSession.deskNotice = msg;
    uiSession.lastRewardNotice = msg;
    refreshMountedContainers();
    const res = { ok: true, format: fmt, reportText, rewarded };
    Object.defineProperty(res, 'toString', { value: () => reportText, enumerable: false });
    return res;
  }

  const ENTERPRISE_MASK_CATEGORIES = Object.freeze([
    { key: 'private_key_ssh', label: '私钥与免密证书', shortLabel: '私钥证书' },
    { key: 'repo_auth_url', label: '带口令代码库网址', shortLabel: '仓库口令' },
    { key: 'session_cookie', label: '登录会话串', shortLabel: '会话串' },
    { key: 'jwt_bearer', label: '登录身份令牌', shortLabel: '身份令牌' },
    { key: 'cloud_ak', label: '云服务与接口密钥', shortLabel: '接口密钥' },
    { key: 'conn_uri', label: '数据库连接口令', shortLabel: '连接口令' },
    { key: 'kv_secret', label: '配置密码字段', shortLabel: '配置密码' },
    { key: 'internal_domain', label: '内网测试域名', shortLabel: '内网域名' },
    { key: 'internal_ip', label: '内网机器地址', shortLabel: '内网地址' },
    { key: 'sg_pass', label: '新加坡准证与身份证', shortLabel: '狮城准证' },
    { key: 'passport', label: '出入境护照号', shortLabel: '护照号' },
    { key: 'bank_card', label: '银行卡号', shortLabel: '银行卡' },
    { key: 'sg_phone', label: '新加坡电话号', shortLabel: '狮城电话' },
    { key: 'cn_mobile', label: '大陆手机号', shortLabel: '手机号' },
    { key: 'email', label: '电子邮箱', shortLabel: '邮箱' },
  ]);

  function inspectSensitiveMaskStats(rawText) {
    const src = String(rawText ?? '');
    const categories = {
      private_key_ssh: 0,
      repo_auth_url: 0,
      session_cookie: 0,
      conn_uri: 0,
      jwt_bearer: 0,
      cloud_ak: 0,
      kv_secret: 0,
      email: 0,
      internal_domain: 0,
      internal_ip: 0,
      sg_pass: 0,
      passport: 0,
      bank_card: 0,
      sg_phone: 0,
      cn_mobile: 0,
    };

    const cleaned = src
      // 1) Private key / PEM certificate blocks & SSH authorized_keys strings
      .replace(/(?:-----BEGIN [A-Z0-9 _-]*(?:PRIVATE KEY|CERTIFICATE)-----(?:[\s\S]*?-----END [A-Z0-9 _-]*(?:PRIVATE KEY|CERTIFICATE)-----|(?:\s+[A-Za-z0-9+\/=]{12,})*)|\b(?:ssh-(?:rsa|ed25519|dss)|ecdsa-sha2-nistp(?:256|384|521))\s+AAAA[A-Za-z0-9+\/=]{6,})/g, () => {
        categories.private_key_ssh += 1;
        return '[私钥证书***]';
      })
      // 2) Database / MQ connection URI credentials (mysql://user:pass@host, supports '@' inside password)
      .replace(/\b((?:mysql|postgres(?:ql)?|mongodb(?:\+srv)?|rediss?|amqps?|clickhouse):\/\/)[^\/\s:@'"]*:([^\s\/'",;\)\]]+)@/gi, (_, schemePrefix) => {
        categories.conn_uri += 1;
        return `${schemePrefix}[连接口令***]@`;
      })
      // 3) Git / HTTP repository URLs with embedded credentials (https://user:token@host/...)
      .replace(/\b((?:git\+)?https?:\/\/)(?:[^\/\s:@'"]+:([^\s\/'",;\)\]]+)|([^\/\s:@'"]{6,}))@(?=[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\d{1,3}\.\d{1,3})/gi, (_, schemePrefix) => {
        categories.repo_auth_url += 1;
        return `${schemePrefix}[代码库口令***]@`;
      })
      // 4) Authorization Bearer tokens & bare 3-segment / 2-segment eyJ... JWT tokens
      .replace(/(?:\b[Bb]earer\s+(?!(?:sk|pk|rk)-|AKIA|ASIA|bce-v3\/|ALTAK|AIza|gh[pousr]_|github_pat_|glpat-|xox[baprs]-|LTAI|AKID)[A-Za-z0-9._~+\/-]{8,}=*|\beyJ[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]{4,}(?:\.[A-Za-z0-9_-]{2,})?)/g, () => {
        categories.jwt_bearer += 1;
        return '[身份令牌***]';
      })
      // 5) Cloud & LLM API keys (bce-v3/..., bce-auth-v1/..., ALTAK..., sk-..., AKIA/ASIA..., AIza..., ghp_..., LTAI..., AKID...)
      .replace(/(?:\bbce-(?:auth-)?v\d+\/[A-Za-z0-9._\/:-]{6,}|\bALTAK[A-Za-z0-9_-]{6,}\b|\b(?:sk|pk|rk)-(?:proj-|live-|test-|ant-)?[A-Za-z0-9_-]{8,}\b|\b(?:AKIA|ASIA)[0-9A-Z]{10,24}\b|\bAIza[0-9A-Za-z_-]{16,45}\b|\b(?:gh[pousr]_[A-Za-z0-9]{12,}|github_pat_[A-Za-z0-9_]{14,}|glpat-[A-Za-z0-9_-]{10,}|xox[baprs]-[A-Za-z0-9-]{10,}|LTAI[A-Za-z0-9]{10,28}|AKID[A-Za-z0-9]{12,36})\b)/g, () => {
        categories.cloud_ak += 1;
        return '[接口密钥***]';
      })
      // 6) Login session cookies & query params (BDUSS=... / STOKEN=... / PTOKEN=... / SESSIONID=... / JSESSIONID=... / connect.sid=...)
      .replace(/\b(?:BDUSS(?:_BFESS)?|STOKEN|PTOKEN|PASSID|(?:J|PHP)?SESSION[_-]?ID|connect\.sid)\s*[:=]\s*(['"]?)(?![\['"*])[^\s'",;&|}\]]{4,}\1/gi, () => {
        categories.session_cookie += 1;
        return '[登录会话***]';
      })
      // 4) Config secret / password / token key-value assignments (skips already-masked [...] placeholders)
      .replace(/\b((?:(?:app|client|db|jwt|user|admin|redis|mysql)[_-])?(?:password|passwd|pwd|secret|api[_-]?key|access[_-]?key|secret[_-]?key|private[_-]?key|access[_-]?token|auth[_-]?token|refresh[_-]?token|token)\s*[:=]\s*)(['"]?)(?![\['"*])[^\s'",;}\]]{3,}\2/gi, (_, keyPrefix) => {
        categories.kv_secret += 1;
        return `${keyPrefix}[口令已隐藏***]`;
      })
      // 5) Email addresses (zhangsan@example.com -> z***@example.com; internal domains get scrubbed in step 6)
      .replace(/([a-zA-Z0-9._%+-])[a-zA-Z0-9._%+-]*@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, (_, firstCh, domain) => {
        categories.email += 1;
        return `${firstCh}***@${domain}`;
      })
      // 6) Internal test / corporate domains (*.example.com, *.bce-internal.com, *.svc.cluster.local, *.internal, *.corp, etc.)
      .replace(/(?:(?<![a-zA-Z0-9-])\.?(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)*(?:corp-internal\.example|svc\.cluster\.local|cluster\.local)|(?<![a-zA-Z0-9.-])(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+(?:internal|corp|intranet|localdomain|lan|local))(?::\d{2,5})?\b/gi, () => {
        categories.internal_domain += 1;
        return '[内网域名***]';
      })
      // 7) Internal private IPv4 addresses & optional port (10.x / 172.16-31.x / 192.168.x / 127.0.0.1)
      .replace(/\b(?:10\.(?:\d{1,3}\.){2}\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|127\.0\.0\.1)(?::\d{2,5})?\b/g, () => {
        categories.internal_ip += 1;
        return '[内网地址***]';
      })
      // 8) Singapore NRIC / FIN / Work Pass IDs (S/T/F/G/M + 7 digits + checksum -> G****567N)
      .replace(/(?<![A-Za-z0-9])([STFGM])\d{4}(\d{3}[A-Z])(?![A-Za-z0-9])/gi, (_, prefix, tail) => {
        categories.sg_pass += 1;
        return `${String(prefix).toUpperCase()}****${String(tail).toUpperCase()}`;
      })
      // 9) Singapore & international E/K passport numbers (E1234567A / K9876543Z / E12345678 / EA1234567)
      .replace(/(?<![A-Za-z0-9])([EK])(?:[A-Z]\d{5}(\d{2})|\d{4,5}(\d{2}[0-9A-Z]))(?![A-Za-z0-9])/gi, (_, prefix, tailA, tailB) => {
        categories.passport += 1;
        return `${String(prefix).toUpperCase()}*****${String(tailA || tailB).toUpperCase()}`;
      })
      // 10) 16-19 digit bank card numbers (grouped or continuous -> 6222 **** **** 7890)
      .replace(/(?<![0-9A-Za-z.-])([1-9]\d{3})(?:([\s-])\d{4}\2\d{4}\2(\d{4}(?:\2?\d{1,3})?)|\d{8,11}(\d{4}))(?![0-9A-Za-z.-])/g, (_, head4, _sep, gTail, cTail) => {
        categories.bank_card += 1;
        const last4 = String(gTail || cTail || '').replace(/\D/g, '').slice(-4);
        return `${head4} **** **** ${last4}`;
      })
      // 11) Singapore phone numbers (+65 9123 4567 -> +65 **** 4567)
      .replace(/(?:\+65[\s()-]*)([689]\d{3})[\s-]?(\d{4})(?![0-9])/g, (_, _p1, tail4) => {
        categories.sg_phone += 1;
        return `+65 **** ${tail4}`;
      })
      // 12) Mainland 11-digit mobile numbers (13812345678 -> 138****5678)
      .replace(/(?<![0-9A-Za-z])(1[3-9]\d)(?:([\s-])\d{4}\2(\d{4})|\d{4}(\d{4}))(?![0-9A-Za-z])/g, (_, head3, _sep, gTail, cTail) => {
        categories.cn_mobile += 1;
        return `${head3}****${gTail || cTail}`;
      });

    const matchedCategories = ENTERPRISE_MASK_CATEGORIES
      .filter(meta => categories[meta.key] > 0)
      .map(meta => ({ key: meta.key, label: meta.label, shortLabel: meta.shortLabel, count: categories[meta.key] }));

    const totalHits = Object.values(categories).reduce((acc, n) => acc + n, 0);
    const breakdown = Object.assign({
      secret: categories.private_key_ssh + categories.repo_auth_url + categories.session_cookie + categories.conn_uri + categories.jwt_bearer + categories.cloud_ak + categories.kv_secret,
      sgId: categories.sg_pass + categories.passport,
      passport: categories.passport,
      bankCard: categories.bank_card,
      phone: categories.sg_phone + categories.cn_mobile,
      email: categories.email,
      internalDomain: categories.internal_domain,
      internalIp: categories.internal_ip,
    }, categories);

    const summaryText = matchedCategories.length > 0
      ? matchedCategories.map(item => `${item.label}×${item.count}`).join(' · ')
      : '支持会话串/代码库口令/私钥证书/身份令牌/接口密钥/内网域名/准证护照等 15 类脱敏';
    const compactHint = matchedCategories.length > 0
      ? (matchedCategories.slice(0, 4).map(item => `${item.shortLabel}×${item.count}`).join('·') +
        (matchedCategories.length > 4 ? ` 等${matchedCategories.length}类` : ''))
      : '覆盖会话串·仓库口令·私钥证书·令牌·密钥等15类';

    const res = {
      cleaned,
      maskedText: cleaned,
      text: cleaned,
      totalHits,
      matchedCategoryCount: matchedCategories.length,
      matchedCategoriesCount: matchedCategories.length,
      totalSupportedCategories: ENTERPRISE_MASK_CATEGORIES.length,
      matchedCategories,
      categories,
      counts: categories,
      byCategory: categories,
      breakdown,
      summaryText,
      compactHint,
    };
    Object.defineProperty(res, 'toString', { value: () => res.summaryText, enumerable: false });
    return res;
  }

  function auditEnterpriseMask15() {
    const compositeSample = [
      '-----BEGIN OPENSSH PRIVATE KEY----- b3BlbnNzaC1rZXktdjEAAAAABG5vbmU= -----END OPENSSH PRIVATE KEY-----',
      'ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABAQC7xyz987',
      'https://deploy_bot:GitPat_Sec2026!@github.com/org/service.git',
      'Cookie: BDUSS=BdussLiveVal998877; STOKEN=StokenVal665544; SESSIONID=SessId332211',
      'mysql://admin:Sup3r@DbPass!@10.24.18.9:3306/core',
      'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1aWQiOjEwOH0.sigVerify88',
      'openai=sk-proj-AbCdEf9876543210 bce=bce-v3/ALTAK-11223344/2026-11-25T08:00:00Z/sig aws=AKIAIOSFODNN7EXAMPLE',
      'redis_password="RedisSecretValue#99"',
      'mail=zhangsan@example.com ops@pay-gray.example.com',
      'url=https://api-staging.bce-internal.com:8443/v1',
      'node=192.168.31.45:9090',
      'pass=G1234567N passport=E1234567A',
      'card=6222 0212 3456 7890',
      'tel=+65 9123 4567 mobile=13812345678',
    ].join(' | ');
    const stats = inspectSensitiveMaskStats(compositeSample);
    const forbiddenPlain = [
      'BEGIN OPENSSH PRIVATE KEY', 'b3BlbnNzaC1rZXktdjE', 'AAAAB3NzaC1yc2E',
      'GitPat_Sec2026!', 'BdussLiveVal998877', 'StokenVal665544', 'SessId332211',
      'Sup3r@DbPass!', 'eyJhbGciOiJIUzI1NiJ9', 'sk-proj-AbCdEf9876543210',
      'ALTAK-11223344', 'AKIAIOSFODNN7EXAMPLE', 'RedisSecretValue#99',
      'zhangsan@', 'example.com', 'bce-internal.com', '10.24.18.9', '192.168.31.45',
      'G1234567N', 'E1234567A', '0212 3456', '9123 4567', '13812345678',
    ];
    const leakedTokens = forbiddenPlain.filter(tok => stats.cleaned.includes(tok));
    const ok = stats.matchedCategoryCount === 15 && stats.totalSupportedCategories === 15 && leakedTokens.length === 0;
    const report = {
      ok,
      matchedCategoryCount: stats.matchedCategoryCount,
      totalSupportedCategories: stats.totalSupportedCategories,
      zeroResidualLeak: leakedTokens.length === 0,
      leakedTokens,
      categories: stats.categories,
      cleaned: stats.cleaned,
    };
    Object.defineProperty(report, 'toString', {
      value: () => `EnterpriseScrubber15(${report.matchedCategoryCount}/${report.totalSupportedCategories}, leaks=${leakedTokens.length})`,
      enumerable: false,
    });
    return report;
  }

  function maskSensitiveText(rawText) {
    return inspectSensitiveMaskStats(rawText);
  }

  const BILINGUAL_DOMAIN_GLOSSARY = Object.freeze([
    [/支付|收银|清结算|退款/, 'payment flow'],
    [/登录|鉴权|权限|账号/, 'auth & login service'],
    [/订单|交易|履约/, 'order module'],
    [/搜索|召回|排序/, 'search service'],
    [/报表|看板|埋点|统计/, 'analytics dashboard'],
    [/接口|网关|联调/, 'API integration'],
    [/页面|弹窗|样式|前端|白屏/, 'frontend UI'],
    [/数据库|连接池|慢查询|缓存/, 'database & cache layer'],
    [/灰度|放量|发版|上线/, 'release rollout'],
    [/准证|签证|续签/, 'Singapore pass application'],
    [/合同|采购|供应商|外包/, 'vendor & contract review'],
    [/法务|财务|预算|盖章/, 'internal sign-off'],
  ]);

  function extractEnglishSubject(rawDraft, fallbackEn) {
    const txt = String(rawDraft ?? '').trim();
    if (!txt) return fallbackEn;
    const cjkCount = (txt.match(/[\u4e00-\u9fff]/g) || []).length;
    if (cjkCount === 0 && /[A-Za-z]{3,}/.test(txt)) {
      return `"${txt.slice(0, 72)}"`;
    }
    const domainHits = [];
    for (const [rx, enTerm] of BILINGUAL_DOMAIN_GLOSSARY) {
      if (rx.test(txt) && domainHits.length < 2) domainHits.push(enTerm);
    }
    const asciiTokens = (txt.match(/\b(?:[A-Za-z][A-Za-z0-9._/#-]{1,22}|50[0234]|40[0134]|v\d+(?:\.\d+)+)\b/g) || [])
      .filter(tok => !/^(?:SGT|UTC|the|and|for|with)$/i.test(tok))
      .slice(0, 2);
    const base = domainHits.length > 0 ? `the ${domainHits.join(' & ')}` : fallbackEn;
    return asciiTokens.length > 0 ? `${base} (${asciiTokens.join(' / ')})` : base;
  }

  const BILINGUAL_REPLY_PRESETS = Object.freeze({
    schedule_delay: {
      key: 'schedule_delay',
      label: '📅 排期顺延',
      draft: '联调自测发现两处边界细节要再打磨，原定周四的上线排期顺延到下周一稳妥发布可以吗',
      zh: '哈喽～跟大家同步个排期小调整：联调自测时我们发现两处边界细节想再打磨扎实，避免匆忙上线影响线上体验。想商量把原定发布节点顺延到下周一，明天下午 17:00（新加坡时间）前我先在群里同步最新验证进展，感谢大家体谅配合！',
      en: 'Quick heads-up team — we caught a couple of edge cases during final verification and want to lock down a rock-solid build rather than rushing it out. Could we shift the rollout target to next Monday and share a fresh QA check-in by tomorrow 5:00 PM SGT? Really appreciate your flexibility!',
      strongRx: /排期顺延|顺延|延期|推迟|延后|改期|晚[一两二三几]天|来不及发|赶不上|postpone|reschedul|push\s*back|slip\s*the|delay/gi,
      hintRx: /边界细节|打磨|稳妥上线|调整上线/gi,
      fallbackEn: 'the upcoming release rollout',
      buildZh: (t) => `哈喽～跟大家同步个排期小调整：关于「${t}」，联调自测时发现几处细节想再打磨扎实，避免赶工上线影响稳定性。咱们把时间节点稍微往后顺延一下，明天下午 17:00（新加坡时间）前我先同步最新验证进展，感谢大家体谅与配合！`,
      buildEn: (enSubj) => `Quick heads-up on ${enSubj} — we caught a couple of edge cases during verification and want to make sure the build is rock-solid rather than rushing it out. Could we shift the target timeline slightly and share an updated check-in by tomorrow 5:00 PM SGT? Really appreciate your flexibility!`,
    },
    prod_incident: {
      key: 'prod_incident',
      label: '🚨 偶发同步',
      draft: '线上支付接口出现小范围偶发超时，正在抓日志排查，核心交易兜底正常',
      zh: '跟大家同步一下线上情况：刚监控到接口出现小范围偶发超时波动，我们已经在抓日志排查近期变更，目前核心链路兜底保护正常不受影响。半小时内我再往群里更新一版根因结论与修复进展，大家先安心哈！',
      en: 'Heads-up team: we noticed intermittent timeout spikes in production and are actively digging into logs and recent changes right now. Core traffic remains stable with fallback protection active—we\'ll post our root-cause update here within the next 30 minutes SGT.',
      strongRx: /线上偶发|偶发|报错|异常|故障|超时|抖动|告警|回滚|降级|闪退|掉线|50[0234]|intermittent|incident|outage|rollback|spike|timeout|flaky/gi,
      hintRx: /抓日志|排查|监控|根因|兜底|恢复/gi,
      fallbackEn: 'the production service',
      buildZh: (t) => `跟大家同步一下线上情况：刚关注到「${t}」，我们已经在第一时间抓日志排查近期变更，核心链路已有兜底保护不受影响。半小时内我再往群里同步最新根因结论与处理进展，请大家放心哈！`,
      buildEn: (enSubj) => `Heads-up team: we noticed an intermittent issue around ${enSubj} and are actively investigating logs and recent changes right now. Core traffic remains stable with fallback protection in place—we'll post the root-cause update here within the next 30 minutes SGT.`,
    },
    sg_public_holiday: {
      key: 'sg_public_holiday',
      label: '🌴 公假免扰',
      draft: '今天赶上新加坡公共假期休假不在线，急事可以先找群里的值班搭子',
      zh: '收到留言啦～今天刚好赶上新加坡公共假期/休假时段，消息回复会慢一些请多包涵！这事我已经记进返岗第一顺位待办，回来上线第一时间跟进；如果有紧急线上问题，可以先在群里喊一下咱们值班搭子哈！',
      en: 'Thanks for the note! Today is a Singapore public holiday / scheduled leave on our side, so replies may be slower than usual. I\'ve added this to the top of my queue for when I\'m back online—for anything urgent, please feel free to tag our on-duty buddy in the channel!',
      strongRx: /公假|公共假期|法定假|休假|请假|年假|病假|屠妖节|开斋节|卫塞节|哈芝节|免打扰|不在线|不在工位|public\s*holiday|\bPH\b|\bOOO\b|out\s*of\s*office|annual\s*leave|deepavali|vesak|hari\s*raya/gi,
      hintRx: /值班|返岗|假期|离线/gi,
      fallbackEn: 'your message',
      buildZh: (t) => `收到你的消息啦～目前正值新加坡公共假期/休假免打扰时段（「${t}」），回复稍慢请多担待！这件事我已记入返岗第一顺位，上线后马上跟进；若有十万火急的状况，可先在群里联系咱们值班同事协助哈！`,
      buildEn: (enSubj) => `Thanks for reaching out regarding ${enSubj}! Our side is currently observing a Singapore public holiday / scheduled leave, so responses will be slower than usual. I've queued this as top priority for my return—for anything time-sensitive, feel free to tag our on-duty buddy in the group!`,
    },
    need_repro_env: {
      key: 'need_repro_env',
      label: '🔍 要复现环境',
      draft: '本地试了几次还没复现出来，方便发一下测试账号、浏览器版本或一小段录屏吗',
      zh: '多谢第一时间反馈！我刚照着描述在本地试跑了几遍，暂时还没稳定复现出来。方便顺手提供一下当时的测试账号、版本号，或者发一小段录屏/报错时间点吗？拿到现场线索我马上帮你深挖定位！',
      en: 'Thanks for flagging this! I just ran a few passes locally but haven\'t been able to reproduce it consistently yet. Could you share the test account, app/browser version, or a quick screen recording / timestamp when convenient? Once we have those clues, we\'ll pinpoint it right away!',
      strongRx: /复现|重现|录屏|测试账号|测试号|复现环境|请求ID|logid|traceid|抓包|复现步骤|repro|reproduce|screen\s*record|staging\s*env|request\s*id/gi,
      hintRx: /机型|浏览器|版本号|截图|入参|没跑出来/gi,
      fallbackEn: 'this behavior',
      buildZh: (t) => `多谢反馈这个问题！针对「${t}」我刚在测试环境试跑了几轮，暂时还没稳定复现出来。方便顺手发一下当时的测试账号、设备/浏览器版本或一小段录屏时间点吗？拿到线索我立刻跟进定位！`,
      buildEn: (enSubj) => `Thanks for reporting this! We tried reproducing ${enSubj} locally, but haven't been able to trigger it consistently yet. Could you kindly share the test account, environment/version details, or a short screen recording / request ID? We'll jump right on it as soon as we have that!`,
    },
    defer_next_week: {
      key: 'defer_next_week',
      label: '🙋 婉拒加塞',
      draft: '这周手头排期已经满啦，这个临时需求排到下周二优先做可以吗',
      zh: '哈喽～收到你的消息啦！这周我们正在全力保线上重点发布，为了不赶工出岔子，这单我先帮你排进下周二第一顺位跟进，周三下班前给你看初版效果，你看这样安排稳妥吗？',
      en: 'Hi there! Thanks for flagging this over. Our team is fully locked on this week\'s release so everything goes out smoothly. Could we slot this in as top priority next Tuesday and share a first preview by Wednesday EOD SGT? Appreciate your understanding!',
      strongRx: /加塞|插单|临时需求|临时加|委婉拒绝|婉拒|排期满|排满了|塞不下|做不完|忙不过来|手头满|ad[\s-]?hoc|squeeze\s*in|bandwidth|plate\s*is\s*full|next\s*sprint/gi,
      hintRx: /下周二|下周优先|重点发布|第一顺位/gi,
      fallbackEn: 'this new request',
      buildZh: (t) => `哈喽～收到你的需求啦！关于「${t}」，这周团队正在全力保重点版本平稳发布，硬塞进来怕赶工出纰漏。我先帮你排进下周第一顺位启动，周三下班前给你看初版效果，你看这样安排稳妥吗？`,
      buildEn: (enSubj) => `Hi there! Thanks for bringing up ${enSubj}. Our team's bandwidth is fully committed to shipping this week's release cleanly without regressions. Could we slot this at the very top of next week's queue and share an initial preview by Wednesday EOD SGT? Appreciate your understanding!`,
    },
    cancel_night_call: {
      key: 'cancel_night_call',
      label: '🌙 异步拍板',
      draft: '今晚十点的临时会改成发文档对齐吧，我明早第一时间跟进',
      zh: '大家辛苦啦！看了一眼今晚 22:00 的跨时区会主要是同步进展，就不占用大家休息时间熬夜开会啦～我已经把关键背景和待定选项写进共享文档，大家明早 11:00 前顺手留条评论就行，明早我第一时间汇总推进！',
      en: 'Hi everyone! Since tonight\'s 10:00 PM SGT sync is mainly a status check, let\'s skip the late-night call so everyone can rest well. I\'ve put the key context and options into our shared doc—feel free to drop comments asynchronously by 11:00 AM SGT tomorrow, and I\'ll follow up first thing in the morning!',
      strongRx: /异步拍板|免开会|取消夜会|夜会|晚十点|晚九点|今晚十点|熬夜开会|跨时区|改发文档|改成发文档|文档对齐|文档拍板|async|skip\s*the\s*(?:late[\s-]?)?call|shared\s*doc|time[\s-]?zone/gi,
      hintRx: /时差|留言|共享文档|不拉会|22:00/gi,
      fallbackEn: 'our cross-timezone topic',
      buildZh: (t) => `大家辛苦啦！考虑到跨时区作息，关于「${t}」咱们就不拉晚间语音会占用休息时间啦～我已把核心背景与推荐方案整理进共享文档，明早 11:00（新加坡时间）前顺手留条评论即可，无异议咱们就按默认方案推进！`,
      buildEn: (enSubj) => `Hi everyone! To protect everyone's evening rest across time zones on ${enSubj}, let's skip the late call and align asynchronously instead. I've put the context and recommended option in our shared doc—feel free to drop comments by 11:00 AM SGT tomorrow, otherwise we'll proceed with the default plan!`,
    },
    chase_sg_visa: {
      key: 'chase_sg_visa',
      label: '🇸🇬 催办审批',
      draft: '麻烦帮催一下新加坡同事工作准证续签与审批进度，周五前给回执单号',
      zh: '你好呀！顺手跟进一下咱们这项审批/新加坡准证材料的办理进度～为免耽误下周排期节点，辛苦帮忙在这周五 17:30（新加坡时间）前看一眼流程或同步下回执单号；有缺漏材料随时喊我补齐，多谢支持！',
      en: 'Hi team, hope your week is going well! Gently following up on our pending approval / Singapore pass submission. Could you kindly help review or share the latest reference status by 5:30 PM SGT so we can keep downstream milestones on track? Let us know if anything else is needed—thank you!',
      strongRx: /催办|催一下|帮催|审批|签字|盖章|准证|签证|续签|回执|法务|采购|外包|approv|sign[\s-]?off|follow[\s-]?up|chasing|pending|\bMOM\b|\bEP\b|renewal/gi,
      hintRx: /流转|卡在|单号|进度/gi,
      fallbackEn: 'the pending approval & submission',
      buildZh: (t) => `你好呀！温柔跟进一下「${t}」的最新进展～为免卡住下游排期节点，辛苦帮忙在今天 17:30（新加坡时间）前顺手看一眼审批或同步下最新回执；如需补充任何材料随时喊我，非常感谢支持！`,
      buildEn: (enSubj) => `Hi team, hope your week is going smoothly! Gently following up on ${enSubj}—could you kindly help review or share the latest approval status by 5:30 PM SGT today so we can keep downstream schedules on track? Happy to provide any extra context—thanks a ton!`,
    },
    thank_teammate: {
      key: 'thank_teammate',
      label: '🙏 感谢搭手',
      draft: '太感谢刚刚帮忙一起看日志救场定位，下次茶水间请你喝冰拉茶',
      zh: '必须专门夸夸并感谢你刚刚的热心搭手！关键时刻帮我们快速理清头绪、少走了好多弯路，跨地联调一下子顺畅多了～回头路过茶水间一定请你喝杯冰拉茶或现磨咖啡！',
      en: 'Huge shout-out and thank you for jumping in to help just now! Your quick pointers saved us hours of debugging and kept our cross-office rollout right on track. Iced teh tarik or coffee at the pantry is definitely on me next time!',
      strongRx: /感谢搭手|搭手|感谢|多谢|谢谢|多亏|救场|帮大忙|太给力|辛苦帮|支援|兜底协助|shout[\s-]?out|kudos|lifesaver|thanks\s*(?:a\s*ton|so\s*much|for\s*helping|for\s*jumping)|pitched\s*in/gi,
      hintRx: /拉茶|咖啡|少走弯路|帮查/gi,
      fallbackEn: 'helping out with the issue',
      buildZh: (t) => `必须专门感谢你在「${t}」上的热心搭手！关键时刻帮大家稳住节奏、少走了好多弯路，跨团队配合太舒心啦～下次茶水间碰面一定请你喝冰拉茶或现磨咖啡！`,
      buildEn: (enSubj) => `Huge shout-out and thank you for jumping in on ${enSubj}! Your quick help saved us hours of back-and-forth and kept our cross-office collaboration super smooth. Teh tarik or coffee at the pantry is definitely on me next time!`,
    },
  });

  const BILINGUAL_SCENE_ALIASES = Object.freeze({
    delay: 'schedule_delay',
    incident: 'prod_incident',
    holiday: 'sg_public_holiday',
    ooo: 'sg_public_holiday',
    repro: 'need_repro_env',
    reject_adhoc: 'defer_next_week',
    async_decision: 'cancel_night_call',
    chase_approval: 'chase_sg_visa',
    thanks: 'thank_teammate',
  });

  function classifyBilingualReplyScene(rawText) {
    const txt = String(rawText ?? '').trim();
    let bestScene = null;
    let bestScore = 0;
    let matchedTerms = [];
    for (const sc of Object.values(BILINGUAL_REPLY_PRESETS)) {
      if (txt && txt === sc.draft) {
        return { sceneKey: sc.key, sceneLabel: sc.label, score: 100, matchedBy: 'exact_preset', matchedTerms: [sc.label] };
      }
      const sHits = txt ? (txt.match(sc.strongRx) || []) : [];
      const hHits = txt ? (txt.match(sc.hintRx) || []) : [];
      const score = sHits.length * 3 + hHits.length;
      if (score > bestScore) {
        bestScore = score;
        bestScene = sc;
        matchedTerms = [...sHits, ...hHits];
      }
    }
    if (bestScene && bestScore > 0) {
      return { sceneKey: bestScene.key, sceneLabel: bestScene.label, score: bestScore, matchedBy: 'semantic', matchedTerms };
    }
    return { sceneKey: 'custom', sceneLabel: '💬 跨国温和沟通', score: 0, matchedBy: 'fallback', matchedTerms: [] };
  }

  function polishBilingualReply(rawDraft, presetKey) {
    const cleanDraft = String(rawDraft ?? '').trim();
    const resolvedKey = presetKey ? (BILINGUAL_SCENE_ALIASES[presetKey] || presetKey) : '';
    const explicitPreset = (resolvedKey && resolvedKey !== 'custom' && BILINGUAL_REPLY_PRESETS[resolvedKey])
      ? BILINGUAL_REPLY_PRESETS[resolvedKey]
      : null;
    const classified = classifyBilingualReplyScene(cleanDraft);
    const activeScene = explicitPreset && (!cleanDraft || cleanDraft === explicitPreset.draft || classified.score === 0)
      ? explicitPreset
      : (BILINGUAL_REPLY_PRESETS[classified.sceneKey] || explicitPreset || null);

    let zh;
    let en;
    let finalKey = 'custom';
    let sceneLabel = '💬 跨国温和沟通';

    if (activeScene) {
      finalKey = activeScene.key;
      sceneLabel = activeScene.label;
      if (!cleanDraft || cleanDraft === activeScene.draft) {
        zh = activeScene.zh;
        en = activeScene.en;
      } else {
        zh = activeScene.buildZh(cleanDraft);
        en = activeScene.buildEn(extractEnglishSubject(cleanDraft, activeScene.fallbackEn));
      }
    } else {
      const topic = cleanDraft || '手头这项跨国协作安排';
      const enSubj = extractEnglishSubject(cleanDraft, 'this work item');
      zh = `哈喽～收到你的消息啦！关于「${topic}」，为了把细节做扎实、不耽误大家节奏，我先把关键背景和建议方案同步在共享文档里，有补充随时留言，我这边会优先跟进落实哈，感谢理解与配合！`;
      en = `Hi there! Thanks for reaching out regarding ${enSubj}. To keep things smooth and well-tested across time zones, I've summarized the key context and next steps in our shared doc—feel free to chime in anytime, and I'll follow through as top priority!`;
    }

    const res = { zh, en, preset: finalKey, sceneKey: finalKey, sceneLabel, matchedBy: classified.matchedBy };
    Object.defineProperty(res, 'toString', { value: () => `${zh}\n${en}`, enumerable: false });
    return res;
  }

  function getStarredPromptIds(st) {
    const target = st || getState();
    if (target && Array.isArray(target.starredPromptIds)) {
      return target.starredPromptIds;
    }
    return ['p1', 'p6'];
  }

  function toggleStarPrompt(promptId) {
    const pid = String(promptId || '').trim();
    if (!pid) return { ok: false };
    const ds = getDS();
    let res = null;
    if (ds && typeof ds.togglePromptStar === 'function') {
      res = ds.togglePromptStar(pid);
    } else {
      const st = getState();
      if (st) {
        const cur = Array.isArray(st.starredPromptIds) ? [...st.starredPromptIds] : ['p1', 'p6'];
        const idx = cur.indexOf(pid);
        const starred = idx < 0;
        if (idx >= 0) cur.splice(idx, 1);
        else cur.unshift(pid);
        st.starredPromptIds = cur;
        res = { ok: true, promptId: pid, starred, starredPromptIds: cur };
      }
    }
    AudioEngine.sfx(res && res.starred ? 'sparkle' : 'choice');
    uiSession.deskNotice = res && res.starred
      ? '⭐ 已加入你的工位星标置顶提问词！随用随抄超顺手～'
      : '☆ 已取消星标置顶。';
    uiSession.lastRewardNotice = uiSession.deskNotice;
    refreshAllPersonalDesks();
    refreshMountedContainers();
    return res || { ok: true };
  }

  function savePersonalTemplate(formObj) {
    const st = getState();
    const beforeFirstId = st && Array.isArray(st.prompts) && st.prompts[0] ? st.prompts[0].id : null;
    const ok = publishNewPrompt(formObj);
    if (ok && st && Array.isArray(st.prompts) && st.prompts[0] && st.prompts[0].id !== beforeFirstId) {
      const createdId = st.prompts[0].id;
      const curStars = getStarredPromptIds(st);
      if (!curStars.includes(createdId)) {
        toggleStarPrompt(createdId);
      }
      uiSession.deskNotice = `⭐ 个人模板「${st.prompts[0].title}」已保存并自动置顶到你的工位星标夹！`;
      refreshAllPersonalDesks();
      refreshMountedContainers();
    }
    return ok;
  }

  // --------------------------------------------------------------------------
  // 4.6 v6.0 SLEEP-FRIENDLY CROSS-TIMEZONE MEETING CLOCK ENGINE
  // --------------------------------------------------------------------------
  const WEEKDAY_EN_MAP = Object.freeze({
    '周一': 'Mon', '周二': 'Tue', '周三': 'Wed', '周四': 'Thu', '周五': 'Fri',
  });

  function classifyZoneHour(localHour) {
    const h = ((Math.floor(Number(localHour) || 0) % 24) + 24) % 24;
    if (h >= 19 && h < 22) {
      return { kind: 'offwork', isRest: true, isEveningRest: true, badge: '🌙 19:00后安心休息区' };
    }
    if (h >= 22 || h < 8) {
      return { kind: 'sleep', isRest: true, isEveningRest: true, badge: '🌙 跨区好眠免扰区' };
    }
    if (h >= 12 && h < 14) {
      return { kind: 'lunch', isRest: true, isEveningRest: false, badge: '🍱 午休吃饭保护区' };
    }
    return { kind: 'golden', isRest: false, isEveningRest: false, badge: '✅ 黄金协作时段' };
  }

  function formatZoneHm(hour, minute) {
    const hh = String(((Math.floor(hour) % 24) + 24) % 24).padStart(2, '0');
    const mm = String(Math.floor(Number(minute) || 0)).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function evaluateCrossTimezoneSlot(customOpts) {
    const cfg = Object.assign({}, uiSession.tzClock, customOpts || {});
    const sgtHour = Math.max(0, Math.min(23, Math.floor(Number(cfg.sgtHour) ?? 16)));
    const sgtMinute = Number(cfg.sgtMinute) === 30 ? 30 : 0;
    const durationMins = Math.max(10, Math.min(60, Number(cfg.durationMins) || 25));
    const weekday = WEEKDAY_EN_MAP[cfg.weekday] ? cfg.weekday : '周四';
    const weekdayEn = WEEKDAY_EN_MAP[weekday] || 'Thu';
    const topic = String(cfg.topic || '').trim() || '下周新加坡新功能灰度与跨国接口联调确认';
    const includeLondon = cfg.includeLondon !== false;
    const includeUsWest = Boolean(cfg.includeUsWest);

    const rawLon = sgtHour - 7; // London / Western EU (UTC+1 BST) vs UTC+8
    const lonHour = ((rawLon % 24) + 24) % 24;
    const lonPrevDay = rawLon < 0;

    const rawUsw = sgtHour - 15; // US West Silicon Valley (UTC-7 PDT) vs UTC+8
    const uswHour = ((rawUsw % 24) + 24) % 24;
    const uswPrevDay = rawUsw < 0;

    const zones = [
      {
        id: 'asia',
        flag: '🇸🇬🇨🇳',
        nameZh: '北京 / 新加坡 (UTC+8)',
        subZh: '亚太主工区 · 19:00 准点护眠',
        hour: sgtHour,
        hm: formatZoneHm(sgtHour, sgtMinute),
        dayTag: '当天',
        dayTagEn: '',
        active: true,
        status: classifyZoneHour(sgtHour),
      },
      {
        id: 'europe',
        flag: '🇬🇧🇪🇺',
        nameZh: '伦敦 / 欧洲 (UTC+1)',
        subZh: '欧陆参会窗 · 错峰异步对齐',
        hour: lonHour,
        hm: formatZoneHm(lonHour, sgtMinute),
        dayTag: lonPrevDay ? '前一日' : '当天',
        dayTagEn: lonPrevDay ? ' (-1d)' : '',
        active: includeLondon,
        status: classifyZoneHour(lonHour),
      },
      {
        id: 'uswest',
        flag: '🇺🇸',
        nameZh: '美西硅谷 (UTC-7)',
        subZh: '北美西岸窗 · 跨区文档留言',
        hour: uswHour,
        hm: formatZoneHm(uswHour, sgtMinute),
        dayTag: uswPrevDay ? '前一日' : '当天',
        dayTagEn: uswPrevDay ? ' (-1d)' : '',
        active: includeUsWest,
        status: classifyZoneHour(uswHour),
      },
    ];

    const activeZones = zones.filter(z => z.active);
    const hasRestHit = activeZones.some(z => z.status.isEveningRest);
    const hasLunchHit = activeZones.some(z => z.status.kind === 'lunch');

    const warningText = hasRestHit
      ? '🌙 部分参会地已进入晚间休息时段，推荐改发免开会拍板卡异步对齐！'
      : (hasLunchHit
          ? '🍱 恰逢午休用餐时段（12:00–14:00），建议微调错开半小时～'
          : '🌿 所选参会地均在黄金协作时段，沟通清爽又高效！');

    const zhZonesLine = activeZones
      .map(z => `${z.hm}${z.dayTag === '前一日' ? '(前一日)' : ''} ${z.nameZh.split(' ')[0]}`)
      .join(' ｜ ');
    const enZonesLine = activeZones
      .map(z => {
        const labelEn = z.id === 'asia' ? 'BJT/SGT (UTC+8)' : (z.id === 'europe' ? 'London/EU' : 'US West');
        return `${z.hm}${z.dayTagEn} ${labelEn}`;
      })
      .join(' | ');

    const inviteText = [
      `🕒 时间：${weekday} ${zhZonesLine}（限时 ${durationMins} 分钟准点散会）`,
      `🎯 议题：${topic}（会前 5 分钟先看共享文档，只拍板不念稿）`,
      `🛡️ 贴心约定：若恰逢您的晚间休息或午休无需参会，直接在文档留条意见即刻算数！`,
      `---`,
      `🕒 Time: ${weekdayEn} ${enZonesLine} (${durationMins}-min hard stop)`,
      `🎯 Topic: ${topic} (5-min doc pre-read; quick alignment only)`,
      `🛡️ Care: If this overlaps your rest or lunch break, feel free to skip the call and comment on the doc!`,
    ].join('\n');

    return {
      sgtHour,
      sgtMinute,
      durationMins,
      weekday,
      topic,
      includeLondon,
      includeUsWest,
      zones,
      hasRestHit,
      hasLunchHit,
      isAllGreen: !hasRestHit && !hasLunchHit,
      warningText,
      inviteText,
    };
  }

  function copyCrossTimezoneInvite(customOpts) {
    if (customOpts && typeof customOpts === 'object') {
      Object.assign(uiSession.tzClock, customOpts);
    }
    const res = evaluateCrossTimezoneSlot(uiSession.tzClock);
    safeCopyClipboard(res.inviteText);
    recordDeskHistoryEntry({ kind: 'tz_invite', icon: '🕰️', label: '跨国排会邀约', title: `${res.weekday} ${formatZoneHm(res.sgtHour, res.sgtMinute)} ${res.topic.slice(0, 24)}`, content: res.inviteText });
    notifyDailyProgress('biz_tool');

    const ds = getDS();
    const ymd = getSgtYmd();
    let rewarded = false;
    if (tzInviteRewardedDate !== ymd) {
      tzInviteRewardedDate = ymd;
      if (ds && typeof ds.addPoints === 'function') {
        ds.addPoints(15, 'tz_clock_invite');
      } else {
        awardPoints(15, 'tz_clock_invite', ['bounty_beacon']);
      }
      rewarded = true;
    }

    AudioEngine.sfx(rewarded ? 'reward' : 'choice');
    const msg = rewarded
      ? '🎉 双语 3 行清爽会议邀约已复制！首次使用跨国排会钟奖励 +15✨ 积分！'
      : '📋 双语 3 行清爽会议邀约已复制到剪贴板，直接贴进团队IM或日历吧！';
    uiSession.deskNotice = msg;
    uiSession.lastRewardNotice = msg;
    logMsg(msg);
    refreshMountedContainers();
    return { ok: true, rewarded, inviteText: res.inviteText, evaluation: res };
  }

  // v14.0 15-Minute Short Meeting Agenda & 3-Line Decision Note Card
  function isMeetingNoteRewardedToday(st) {
    const target = st || getState();
    const ymd = getSgtYmd();
    if (target && (target.dailyMeetingNoteDate === ymd || target.meetingNoteRewardDate === ymd)) return true;
    return meetingNoteRewardedDate === ymd;
  }

  function buildShortMeetingNoteCard(customOpts = {}) {
    const cfg = Object.assign({}, uiSession.meetingNote, customOpts || {});
    const topic = String(cfg.topic ?? '').replace(/\s+/g, ' ').trim().slice(0, 90) || '新加坡新版本灰度放量拍板';
    const decision = String(cfg.decision ?? '').replace(/\s+/g, ' ').trim().slice(0, 140) || '周四 15:00 SGT 先放量 50%，异常率超 0.8% 一键切回旧版';
    const owner = String(cfg.owner ?? '').replace(/\s+/g, ' ').trim().slice(0, 90) || '阿呆 & D-08 主责同学（周四 17:00 前群内贴监控截图）';

    const fullText = [
      `⏱️【15 分钟不拖堂短会议程 & 三行拍板纪要卡】`,
      `🕒 15分钟节奏：0–3m 先看文档背景 ➔ 3–11m 聚焦分歧拍板 ➔ 11–15m 锁定责任搭子与时间点（到点准时散会！）`,
      `1️⃣ 会议主题：${topic}`,
      `2️⃣ 拍板结论：${decision}`,
      `3️⃣ 责任搭子：${owner}`,
      `---`,
      `⚡【15-Min Crisp Agenda & 3-Line Decision Minutes】`,
      `• Flow: 3m silent doc pre-read -> 8m decision alignment -> 4m owner & ETA lock (15m hard stop)`,
      `• Topic: ${topic}`,
      `• Decision: ${decision} | Action Owner: ${owner}`,
    ].join('\n');

    return { topic, decision, owner, fullText };
  }

  function generateAndCopyMeetingNoteCard(customOpts = {}) {
    if (customOpts && typeof customOpts === 'object') {
      if (typeof customOpts.topic === 'string') uiSession.meetingNote.topic = customOpts.topic;
      if (typeof customOpts.decision === 'string') uiSession.meetingNote.decision = customOpts.decision;
      if (typeof customOpts.owner === 'string') uiSession.meetingNote.owner = customOpts.owner;
    }

    const ds = getDS();
    const st = getState();
    const built = buildShortMeetingNoteCard(uiSession.meetingNote);
    safeCopyClipboard(built.fullText);
    recordDeskHistoryEntry({
      kind: 'meeting_note',
      icon: '⏱️',
      label: '15分钟短会纪要卡',
      title: built.topic.slice(0, 36),
      content: built.fullText,
    });
    notifyDailyProgress('biz_tool');

    const ymd = getSgtYmd();
    let rewarded = false;
    if (ds && typeof ds.claimDailyMeetingNoteBonus === 'function') {
      const r = ds.claimDailyMeetingNoteBonus({ topic: built.topic, owner: built.owner });
      rewarded = Boolean(r && !r.alreadyClaimed && (r.rewardPoints > 0 || r.ok));
      meetingNoteRewardedDate = ymd;
    } else if (!isMeetingNoteRewardedToday(st)) {
      meetingNoteRewardedDate = ymd;
      if (st) st.dailyMeetingNoteDate = ymd;
      if (ds && typeof ds.addPoints === 'function') ds.addPoints(15, 'meeting_note');
      else awardPoints(15, 'meeting_note', ['bounty_beacon']);
      if (ds && typeof ds.emit === 'function') ds.emit('desk:meetingNoteClaimed', { dateKey: ymd, rewardPoints: 15 });
      rewarded = true;
    }

    AudioEngine.sfx(rewarded ? 'reward' : 'choice');
    const msg = rewarded
      ? '🎉 15分钟短会三行纪要卡已复制！首用奖励 +15✨'
      : '📋 最新【15分钟短会三行纪要卡】已复制到剪贴板！';
    uiSession.deskNotice = msg;
    uiSession.lastRewardNotice = msg;
    logMsg(msg);
    refreshMountedContainers();
    return { ok: true, rewarded, note: built, text: built.fullText };
  }

  // --------------------------------------------------------------------------
  // 5. SMOOTH COZY 2.5D CRYSTAL WINDOW UI (Rounded, Spacious & Zero Sharpness!)
  // --------------------------------------------------------------------------
  const mountedEntries = new Map();
  const mountedPersonalDesks = new Map();

  function injectScopedStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('diorama-biz-styles')) return;
    const style = document.createElement('style');
    style.id = 'diorama-biz-styles';
    style.textContent = `
      /* v32.1 Warm Storybook Parchment + Crisp Black Ink Borders (Zero Dark Navy) */
      .dbiz-root {
        display: flex;
        flex-direction: column;
        gap: 8px;
        color: #1E1B18;
        font-size: 12px;
        line-height: 1.52;
        max-width: 100%;
        box-sizing: border-box;
      }
      .dbiz-root *, .dbiz-root *::before, .dbiz-root *::after {
        box-sizing: border-box;
      }
      .dbiz-root input[type="checkbox"] {
        width: 16px;
        height: 16px;
        accent-color: #16A34A;
        cursor: pointer;
        flex-shrink: 0;
      }
      .dbiz-root.compact {
        max-height: 325px;
        overflow-y: auto;
        overflow-x: hidden;
        padding-right: 6px;
      }
      #oasis-rpg-root .dbiz-root.compact {
        max-height: none;
        overflow: visible;
        padding-right: 0;
      }
      @media (max-height: 780px) {
        .dbiz-root { gap: 6px; }
        .dbiz-root.compact { max-height: min(208px, 29vh); }
        .dbiz-desk-shell { padding: 8px 10px; gap: 6px; border-radius: 16px; }
        .dbiz-box { padding: 8px 10px; border-radius: 14px; }
        .dbiz-subpill { padding: 3px 9px; font-size: 11px; }
      }
      @media (min-height: 980px) {
        .dbiz-root.compact { max-height: 365px; }
      }
      .dbiz-root.compact::-webkit-scrollbar { width: 6px; }
      .dbiz-root.compact::-webkit-scrollbar-thumb {
        background: rgba(30, 27, 24, 0.28);
        border-radius: 999px;
      }
      .dbiz-nav {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        align-items: center;
        padding: 4px 0 8px;
        border-bottom: 2px solid #1E1B18;
        position: sticky;
        top: 0;
        background: #FFF8EA;
        z-index: 4;
      }
      .dbiz-tab {
        border: 2px solid #1E1B18;
        background: #FAF1DE;
        color: #1E1B18;
        padding: 5px 11px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 2px 0 #1E1B18;
        transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease, transform 0.12s ease;
      }
      .dbiz-tab:hover {
        border-color: #1E1B18;
        background: #FDE68A;
        color: #1E1B18;
        transform: translateY(-1px);
      }
      .dbiz-tab.active {
        background: #1E1B18;
        border-color: #1E1B18;
        color: #FFF8EA;
        box-shadow: 0 2px 0 #78350F;
      }
      .dbiz-subtabs {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        align-items: center;
      }
      .dbiz-subpill {
        border: 2px solid #1E1B18;
        background: #FFFFFF;
        color: #1E1B18;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 2px 0 #1E1B18;
        transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease, transform 0.12s ease;
      }
      .dbiz-subpill:hover {
        border-color: #1E1B18;
        background: #FDE68A;
        color: #1E1B18;
        transform: translateY(-1px);
      }
      .dbiz-subpill.active {
        border-color: #1E1B18;
        background: #FEF3C7;
        color: #92400E;
      }
      .dbiz-subhead {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        font-size: 12px;
        color: #1E1B18;
      }
      .dbiz-subhead-note {
        font-size: 11.5px;
        color: #574B3F;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .dbiz-root .btn:not(.primary):not(.amber):not(.blue):not(.emerald):not(.rose):not(.violet) {
        background: #FAF1DE;
        border: 2px solid #1E1B18;
        color: #1E1B18;
        font-weight: 800;
        box-shadow: 0 2px 0 #1E1B18;
      }
      .dbiz-root .btn:not(.primary):not(.amber):not(.blue):not(.emerald):not(.rose):not(.violet):hover:not(:disabled) {
        background: #FDE68A;
        border-color: #1E1B18;
        color: #1E1B18;
      }
      .dbiz-split {
        display: grid;
        grid-template-columns: 1.08fr 1fr;
        gap: 8px;
        align-items: start;
      }
      @media (max-width: 780px) {
        .dbiz-split { grid-template-columns: 1fr; }
      }
      .dbiz-box {
        background: #FFFFFF;
        border: 2px solid #1E1B18;
        border-radius: 14px;
        padding: 10px 12px;
        color: #1E1B18;
        box-shadow: 0 3px 0 rgba(30, 27, 24, 0.14);
      }
      .dbiz-row {
        display: flex;
        gap: 7px;
        align-items: center;
        flex-wrap: wrap;
      }
      .dbiz-lbl {
        font-size: 12px;
        font-weight: 900;
        color: #92400E;
        margin-bottom: 4px;
        display: block;
      }
      .dbiz-inp, .dbiz-sel, .dbiz-txt {
        width: 100%;
        background: #FFFFFF;
        border: 2px solid #1E1B18;
        border-radius: 12px;
        padding: 6px 10px;
        color: #1E1B18;
        font-size: 12px;
        font-weight: 600;
        transition: border-color 0.14s ease, box-shadow 0.14s ease;
      }
      .dbiz-inp::placeholder, .dbiz-txt::placeholder {
        color: #786A5A;
        opacity: 0.9;
      }
      .dbiz-inp:focus, .dbiz-sel:focus, .dbiz-txt:focus {
        outline: none;
        border-color: #D97706;
        box-shadow: 0 0 0 2px rgba(217, 119, 6, 0.24);
        background: #FFFDF7;
      }
      .dbiz-out {
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", ui-monospace, sans-serif;
        font-size: 12px;
        line-height: 1.54;
        min-height: 112px;
        background: #FFFDF7;
        border: 2px solid #1E1B18;
        border-radius: 12px;
        color: #1E1B18;
        font-weight: 600;
      }
      .dbiz-notice {
        padding: 7px 12px;
        border-radius: 12px;
        background: #DCFCE7;
        border: 2px solid #1E1B18;
        color: #14532D;
        font-size: 12px;
        font-weight: 800;
        box-shadow: 0 2px 0 #1E1B18;
      }
      .dbiz-opt-btn {
        display: block;
        width: 100%;
        text-align: left;
        white-space: normal;
        padding: 8px 12px;
        border-radius: 12px;
        border: 2px solid #1E1B18;
        background: #FFFFFF;
        color: #1E1B18;
        font-size: 12px;
        font-weight: 600;
        line-height: 1.48;
        cursor: pointer;
        box-shadow: 0 2px 0 #1E1B18;
        transition: background 0.14s ease, border-color 0.14s ease;
      }
      .dbiz-opt-btn:hover {
        background: #FEF3C7;
        border-color: #1E1B18;
      }
      .dbiz-desk-shell {
        background: #FFF8EA;
        border: 2.5px solid #1E1B18;
        border-radius: 18px;
        padding: 11px 13px;
        color: #1E1B18;
        box-shadow: 4px 4px 0 #1E1B18;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .dbiz-todo-item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 7px 10px;
        border-radius: 12px;
        background: #FFFFFF;
        border: 2px solid #1E1B18;
        color: #1E1B18;
        transition: border-color 0.14s ease, background 0.14s ease;
      }
      .dbiz-todo-item.done {
        background: #ECFDF5;
        border-color: #166534;
      }
      .dbiz-mask-banner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding: 8px 12px;
        border-radius: 12px;
        background: #FEF3C7;
        border: 2px solid #1E1B18;
        color: #1E1B18;
        font-size: 12px;
        font-weight: 800;
      }
      .dbiz-dual-cols {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        align-items: stretch;
      }
      @media (max-width: 720px) {
        .dbiz-dual-cols { grid-template-columns: 1fr; }
      }
      .dbiz-star-btn {
        border: 2px solid #1E1B18;
        background: #FAF1DE;
        color: #92400E;
        padding: 3px 9px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 800;
        cursor: pointer;
        transition: background 0.14s ease, border-color 0.14s ease;
      }
      .dbiz-star-btn.starred {
        background: #FDE68A;
        border-color: #1E1B18;
        color: #78350F;
      }
      .dbiz-tz-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
      }
      .dbiz-week-grid {
        display: grid;
        grid-template-columns: repeat(5, 1fr);
        gap: 6px;
      }
      @media (max-width: 780px) {
        .dbiz-week-grid { grid-template-columns: repeat(2, 1fr); }
      }
      .dbiz-day-card {
        border-radius: 12px;
        padding: 7px 9px;
        background: #FFFFFF;
        border: 2px solid #1E1B18;
        font-size: 11.5px;
        color: #1E1B18;
      }
      .dbiz-day-card.today {
        border-color: #0369A1;
        background: #E0F2FE;
      }
      @media (max-width: 740px) {
        .dbiz-tz-grid { grid-template-columns: 1fr; }
      }
      .dbiz-tz-card {
        border-radius: 14px;
        padding: 8px 11px;
        background: #FFFFFF;
        border: 2px solid #1E1B18;
        color: #1E1B18;
        transition: border-color 0.14s ease;
      }
      .dbiz-tz-card.is-rest {
        background: #FEF3C7;
        border-color: #B45309;
      }
      .dbiz-tz-strip {
        display: grid;
        grid-template-columns: repeat(16, 1fr);
        gap: 3px;
      }
      .dbiz-tz-cell {
        border-radius: 8px;
        padding: 4px 0;
        text-align: center;
        font-size: 11px;
        font-weight: 800;
        cursor: pointer;
        border: 1.5px solid #1E1B18;
        background: #DCFCE7;
        color: #14532D;
        transition: border-color 0.12s ease, transform 0.1s ease;
      }
      .dbiz-tz-cell.lunch {
        background: #FEF3C7;
        border-color: #B45309;
        color: #78350F;
      }
      .dbiz-tz-cell.rest {
        background: #EDE9FE;
        border-color: #6D28D9;
        color: #4C1D95;
      }
      .dbiz-tz-cell.selected {
        border: 2px solid #1E1B18;
        outline: 2px solid #F59E0B;
        outline-offset: 0;
        box-shadow: 0 2px 0 #1E1B18;
      }
      .dbiz-tz-warn {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding: 7px 12px;
        border-radius: 12px;
        background: #FEF3C7;
        border: 2px solid #1E1B18;
        color: #92400E;
        font-size: 11.5px;
        font-weight: 800;
      }
      .dbiz-tz-ok {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding: 7px 12px;
        border-radius: 12px;
        background: #DCFCE7;
        border: 2px solid #1E1B18;
        color: #14532D;
        font-size: 11.5px;
        font-weight: 800;
      }
      .dbiz-infoflow-strip {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: nowrap;
        gap: 5px;
        padding: 6px 10px;
        border-radius: 12px;
        background: #F5EBD6;
        border: 2px solid #1E1B18;
        color: #1E1B18;
        overflow-x: auto;
        scrollbar-width: none;
        white-space: nowrap;
      }
      .dbiz-infoflow-strip::-webkit-scrollbar { display: none; }
      .dbiz-if-group {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        flex-wrap: nowrap;
      }
      .dbiz-if-label {
        font-size: 11.5px;
        font-weight: 900;
        color: #574B3F;
        margin-right: 2px;
      }
      .dbiz-if-pill {
        border: 2px solid #1E1B18;
        background: #FFFFFF;
        color: #1E1B18;
        padding: 3px 9px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        box-shadow: 0 2px 0 #1E1B18;
        transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
      }
      .dbiz-if-pill:hover {
        background: #FDE68A;
        color: #1E1B18;
      }
      .dbiz-if-pill.active {
        background: #DCFCE7;
        border-color: #1E1B18;
        color: #14532D;
      }
      .dbiz-pizza-badge {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 9px;
        border-radius: 999px;
        background: #FEF3C7;
        border: 2px solid #1E1B18;
        color: #92400E;
        font-size: 11px;
        font-weight: 900;
        white-space: nowrap;
      }
      .dbiz-pizza-switch-btn {
        border: 2px solid #1E1B18;
        background: #E0F2FE;
        color: #0C4A6E;
        padding: 3px 9px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        transition: background 0.14s ease, border-color 0.14s ease;
      }
      .dbiz-pizza-switch-btn:hover {
        background: #BAE6FD;
        border-color: #1E1B18;
        color: #0C4A6E;
      }
      .dbiz-desk-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        flex-wrap: nowrap;
        overflow-x: auto;
        scrollbar-width: none;
        padding: 6px 10px;
        border-radius: 12px;
        background: #F5EBD6;
        border: 2px solid #1E1B18;
        color: #1E1B18;
        white-space: nowrap;
      }
      .dbiz-desk-topbar::-webkit-scrollbar { display: none; }
      .dbiz-desk-title {
        font-size: 12px;
        font-weight: 900;
        color: #1E1B18;
        margin-right: 2px;
        flex-shrink: 0;
      }
      .dbiz-tier-pill {
        display: inline-flex;
        align-items: center;
        padding: 2px 9px;
        border-radius: 999px;
        background: #DCFCE7;
        border: 2px solid #1E1B18;
        color: #14532D;
        font-size: 11px;
        font-weight: 900;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .dbiz-avatar-btn {
        border: 2px solid #1E1B18;
        background: #FEF3C7;
        color: #78350F;
        padding: 3px 10px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 900;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
        box-shadow: 0 2px 0 #1E1B18;
        transition: background 0.14s ease, border-color 0.14s ease;
      }
      .dbiz-avatar-btn:hover {
        background: #FDE68A;
        border-color: #1E1B18;
        color: #1E1B18;
      }
      .dbiz-desk-tabs3 {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 7px;
      }
      @media (max-width: 680px) {
        .dbiz-desk-tabs3 { grid-template-columns: 1fr; }
      }
      .dbiz-desk-tab3-btn {
        border: 2px solid #1E1B18;
        background: #FFFFFF;
        color: #1E1B18;
        padding: 7px 10px;
        border-radius: 12px;
        font-size: 12px;
        font-weight: 900;
        cursor: pointer;
        text-align: center;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        box-shadow: 0 2px 0 #1E1B18;
        transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease, transform 0.12s ease;
      }
      .dbiz-desk-tab3-btn:hover {
        border-color: #1E1B18;
        background: #FDE68A;
        color: #1E1B18;
        transform: translateY(-1px);
      }
      .dbiz-desk-tab3-btn.active {
        background: #1E1B18;
        border-color: #1E1B18;
        color: #FFF8EA;
        box-shadow: 0 2px 0 #78350F;
      }
    `;
    document.head.appendChild(style);
  }

  function mapToolOrBuildingToTab(kindOrId) {
    const k = String(kindOrId || '').trim();
    if (k === 'desk' || k === 'my_desk' || k === 'desk_suite') return { tab: 'desk_suite', genKind: 'rfc' };
    if (k === 'tz' || k === 'tz_clock' || k === 'clock' || k === 'meeting_clock' || k === 'world_clock') return { tab: 'tz_clock', genKind: 'rfc' };
    if (k === 'rfc' || k === 'bounty_beacon' || k === 'shield' || k === 'goose_sentry') return { tab: 'generators', genKind: 'rfc' };
    if (k === 'spec' || k === 'role_workshop') return { tab: 'generators', genKind: 'spec' };
    if (k === 'sg_mail' || k === 'vendor' || k === 'fwa' || k === 'crystal_node') return { tab: 'generators', genKind: 'sg_mail' };
    if (k === 'generators') return { tab: 'generators', genKind: uiSession.genKind || 'rfc' };
    if (k === 'prompts' || k === 'ai_distiller' || k === 'skill_plot') return { tab: 'prompts', genKind: 'rfc' };
    if (k === 'dilemmas' || k === 'challenges') return { tab: 'dilemmas', genKind: 'spec' };
    if (k === 'bounties' || k === 'friend_kiosk') return { tab: 'bounties', genKind: 'rfc' };
    if (k === 'focus' || k === 'audio' || k === 'audio_focus' || k === 'tea_planter') return { tab: 'audio_focus', genKind: 'rfc' };
    return { tab: 'generators', genKind: 'rfc' };
  }

  function buildGeneratorsHtml(st, viewOpts = {}) {
    const singleTool = Boolean(viewOpts && viewOpts.singleTool);
    const k = (viewOpts && viewOpts.genKindOverride) || uiSession.genKind || 'rfc';
    const { counts } = getBuiltBuildingSummary();
    const builtBoostCnt = (counts.ai_distiller || 0) + (counts.role_workshop || 0) + (counts.bounty_beacon || 0) + (counts.crystal_node || 0);

    let formHtml = '';
    let defaultPreview = '';
    if (k === 'rfc') {
      const f = uiSession.rfcForm;
      defaultPreview = (uiSession.genOutByKind && uiSession.genOutByKind.rfc) || buildAsyncDecisionCard(f, f.deadlineHours);
      formHtml = `
        <div>
          <label class="dbiz-lbl">📌 要拍板的事（发群里到点无异议直接干，免拉夜会）：</label>
          <textarea class="dbiz-txt" rows="2" data-biz-field="rfc-topic">${esc(f.topic)}</textarea>
        </div>
        <div style="margin-top:6px">
          <label class="dbiz-lbl">✅ 默认推进方案：</label>
          <input class="dbiz-inp" data-biz-field="rfc-default" value="${esc(f.defaultPlan)}">
        </div>
        <div class="dbiz-row" style="margin-top:8px">
          <select class="dbiz-sel" style="width:auto;flex:1" data-biz-field="rfc-sla">
            <option value="12" ${Number(f.deadlineHours) === 12 ? 'selected' : ''}>⏱️ 12 小时内</option>
            <option value="18" ${Number(f.deadlineHours) === 18 ? 'selected' : ''}>⏱️ 18 小时（隔夜定）</option>
            <option value="24" ${Number(f.deadlineHours) === 24 ? 'selected' : ''}>⏱️ 24 小时</option>
            <option value="48" ${Number(f.deadlineHours) === 48 ? 'selected' : ''}>⏱️ 48 小时</option>
          </select>
          <select class="dbiz-sel" style="width:auto;flex:0.85" data-biz-field="rfc-channel">
            <option value="infoflow" ${f.channel === 'infoflow' ? 'selected' : ''}>💬 发团队IM群</option>
            <option value="email" ${f.channel === 'email' ? 'selected' : ''}>✉️ 双语邮件</option>
          </select>
          <button class="btn sm blue" data-biz-act="gen-run" data-kind="rfc">📋 生成拍板卡 (+✨)</button>
        </div>
      `;
    } else if (k === 'spec') {
      const f = uiSession.specForm;
      const liveScan = scanPrivacyRisks(f.feature);
      defaultPreview = (uiSession.genOutByKind && uiSession.genOutByKind.spec) || buildSpecAndEdgeCases(f);
      formHtml = `
        <div>
          <label class="dbiz-lbl">🛡️ 上线前隐私与异常自检（粘贴需求或代码自动抓隐患）：</label>
          <textarea class="dbiz-txt" rows="3" data-biz-field="spec-feature">${esc(f.feature)}</textarea>
        </div>
        <div class="dbiz-row" style="margin-top:6px;font-size:11.5px;color:#1E1B18;font-weight:700">
          <label style="cursor:pointer;display:inline-flex;align-items:center;gap:4px"><input type="checkbox" data-biz-field="spec-outbound" ${f.hasOutbound ? 'checked' : ''}> 外发消息/邮件</label>
          <label style="cursor:pointer;display:inline-flex;align-items:center;gap:4px"><input type="checkbox" data-biz-field="spec-tz" ${f.hasCronTz ? 'checked' : ''}> 含截止日/定时</label>
          <label style="cursor:pointer;display:inline-flex;align-items:center;gap:4px"><input type="checkbox" data-biz-field="spec-llm" ${f.hasLlm ? 'checked' : ''}> 调用 AI</label>
        </div>
        <div class="dbiz-row" style="margin-top:8px;justify-content:space-between">
          <span class="tag ${liveScan.length > 0 ? 'rose' : 'green'}">
            ${liveScan.length > 0 ? `🚨 抓到 ${liveScan.length} 处隐私/时区隐患` : '✅ 未见明文隐私'}
          </span>
          <button class="btn sm primary" data-biz-act="gen-run" data-kind="spec">🛡️ 一键自检生成 (+✨)</button>
        </div>
      `;
    } else {
      const f = uiSession.sgForm;
      defaultPreview = (uiSession.genOutByKind && uiSession.genOutByKind.sg_mail) || buildSgBilingualEmail(f, f.scene);
      formHtml = `
        <label class="dbiz-lbl">✉️ 中英礼貌催办生成（选场景填一句重点，秒出得体双语信）：</label>
        <div class="dbiz-row">
          <select class="dbiz-sel" style="flex:1.25" data-biz-field="sg-scene">
            <option value="vendor" ${f.scene === 'vendor' ? 'selected' : ''}>🏢 催外包签证续签（Adecco/合作机构）</option>
            <option value="vendor_ir21" ${f.scene === 'vendor_ir21' ? 'selected' : ''}>⚖️ 催离职清税锁薪（IR21 税表）</option>
            <option value="fwa" ${f.scene === 'fwa' ? 'selected' : ''}>🏡 新加坡弹性办公沟通（错峰/居家）</option>
            <option value="gtm" ${f.scene === 'gtm' ? 'selected' : ''}>🤝 东南亚客户项目跟进</option>
          </select>
          <select class="dbiz-sel" style="flex:0.75" data-biz-field="sg-deadline">
            <option value="this Friday, 17:30 SGT" ${f.deadline.includes('Friday') ? 'selected' : ''}>周五 17:30 前</option>
            <option value="tomorrow, 16:00 SGT" ${f.deadline.includes('tomorrow') ? 'selected' : ''}>明天 16:00 前</option>
            <option value="within 3 business days (SGT)" ${f.deadline.includes('3 business') ? 'selected' : ''}>3个工作日内</option>
          </select>
        </div>
        <div style="margin-top:6px">
          <input class="dbiz-inp" data-biz-field="sg-partner" placeholder="收件人称呼（如 Adecco 签证组）…" value="${esc(f.partner)}">
        </div>
        <div style="margin-top:6px">
          <textarea class="dbiz-txt" rows="2" data-biz-field="sg-points" placeholder="写一句要催办或同步的事项…">${esc(f.points)}</textarea>
        </div>
        <div class="dbiz-row" style="margin-top:8px;justify-content:flex-end">
          <button class="btn sm amber" data-biz-act="gen-run" data-kind="sg_mail">✉️ 生成双语催办信 (+✨)</button>
        </div>
      `;
    }

    const previewVal = defaultPreview || (st && st.genOut) || '';
    const subTabsHtml = singleTool ? '' : `
      <div class="dbiz-subtabs">
        <button class="dbiz-subpill ${k === 'rfc' ? 'active' : ''}" data-biz-act="gen-switch" data-kind="rfc">📋 免开会拍板卡</button>
        <button class="dbiz-subpill" data-biz-act="switch-tab" data-tab="tz_clock">🕰️ 跨国排会钟</button>
        <button class="dbiz-subpill ${k === 'spec' ? 'active' : ''}" data-biz-act="gen-switch" data-kind="spec">🛡️ 查隐私提测单</button>
        <button class="dbiz-subpill ${k === 'sg_mail' ? 'active' : ''}" data-biz-act="gen-switch" data-kind="sg_mail">✉️ 中英催办邮件</button>
        <span class="tag green" style="margin-left:auto">小院加成 ×${builtBoostCnt}</span>
      </div>
    `;

    return `
      ${subTabsHtml}
      <div class="dbiz-split">
        <div class="dbiz-box">${formHtml}</div>
        <div class="dbiz-box">
          <div class="dbiz-row" style="justify-content:space-between;margin-bottom:5px">
            <span class="dbiz-lbl" style="margin:0">📄 生成预览（可直接微调复制）：</span>
            <button class="btn xs blue" data-biz-act="copy-gen-out">📋 一键复制</button>
          </div>
          <textarea class="dbiz-txt dbiz-out" rows="6" data-biz-role="gen-output-box">${esc(previewVal)}</textarea>
        </div>
      </div>
    `;
  }

  function buildPromptsHtml(st, viewOpts = {}) {
    const singleTool = Boolean(viewOpts && viewOpts.singleTool);
    const rawPrompts = (st && Array.isArray(st.prompts)) ? st.prompts : [];
    const prompts = rawPrompts.map(getHumanPromptDisplay);
    const starredSet = new Set(getStarredPromptIds(st));
    const roleFilter = singleTool ? 'ALL' : ((st && st.promptRoleFilter) || 'ALL');
    const activePizza = getActivePizzaRoleSpec(st);
    const q = String((st && st.promptQuery) || '').trim().toLowerCase();
    const filtered = prompts
      .filter(p =>
        (roleFilter === 'ALL' || p.role === roleFilter) &&
        (!q || (String(p.title) + ' ' + String(p.body) + ' ' + String(p.role)).toLowerCase().includes(q))
      )
      .sort((a, b) => (starredSet.has(b.id) ? 1 : 0) - (starredSet.has(a.id) ? 1 : 0));

    if (singleTool) {
      return `
        <div class="dbiz-row" style="justify-content:space-between">
          <b style="color:#92400E;font-size:12px">⚡ 好用 AI 提问词小炉（挑一条直接复制去问 AI，省事又好用）</b>
          <input class="dbiz-inp" style="width:240px;max-width:100%" data-biz-field="prompt-search" placeholder="🔍 搜提问词（需求 / 催办 / 隐私 / 总结）…" value="${esc(st?.promptQuery || '')}">
        </div>
        <div style="display:grid;gap:7px">
          ${filtered.length === 0 ? `<div class="dbiz-box" style="color:#574B3F;font-size:12px">没搜到对应提问词～换个词试试，或在下方顺手贴一条你的常用好词！</div>` : ''}
          ${filtered.map(p => {
            const isStar = starredSet.has(p.id);
            return `
              <div class="dbiz-box" style="padding:9px 12px;${isStar ? 'border-color:#D97706;background:#FFFDF7' : ''}">
                <div class="dbiz-row" style="justify-content:space-between">
                  <div>
                    <span class="tag violet">${esc(plainRoleTag(p.role))}</span>
                    <b style="margin-left:4px;color:#1E1B18">${isStar ? '⭐ ' : ''}${esc(p.title)}</b>
                  </div>
                  <div class="dbiz-row" style="gap:5px">
                    <button type="button" class="dbiz-star-btn ${isStar ? 'starred' : ''}" data-biz-act="prompt-star" data-id="${esc(p.id)}">${isStar ? '★ 已收藏' : '☆ 收藏'}</button>
                    <button class="btn xs ${rewardedPromptCopies.has(p.id) ? '' : 'blue'}" data-biz-act="prompt-copy" data-id="${esc(p.id)}">
                      ${rewardedPromptCopies.has(p.id) ? `📋 一键复制 (${Number(p.uses) || 0})` : `📋 一键复制 (+✨)`}
                    </button>
                  </div>
                </div>
                <pre style="margin:5px 0 0;padding:7px 10px;background:#FAF1DE;border:1.5px solid #2A231D;border-radius:10px;white-space:pre-wrap;font-size:11.5px;line-height:1.48;color:#1E1B18;font-weight:600">${esc(p.body)}</pre>
              </div>
            `;
          }).join('')}
        </div>
        <div class="dbiz-box" style="padding:8px 11px;border-color:#166534;background:#F5EBD6">
          <div class="dbiz-row" style="gap:6px">
            <input class="dbiz-inp" style="flex:0.85;min-width:130px" data-biz-field="new-p-title" placeholder="➕ 顺手分享一条你的好用提问词标题…">
            <input class="dbiz-inp" style="flex:1.4;min-width:180px" data-biz-field="new-p-body" placeholder="把提问词内容贴这儿，同事每复制一次都给你加分…">
            <button class="btn xs primary" data-biz-act="prompt-publish">🚀 挂进小炉 (+30✨)</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="dbiz-row">
        ${[
          { k: 'ALL', lbl: `全部 (${prompts.length})` },
          { k: 'Product Builder', lbl: '🚀 产品巧匠' },
          { k: 'Architect', lbl: '🏗️ 技术架构' },
          { k: 'Business Driver', lbl: '🧭 业务拓展' },
        ].map(r => `
          <button class="dbiz-subpill ${roleFilter === r.k ? 'active' : ''}" data-biz-act="prompt-role" data-role="${esc(r.k)}">
            ${esc(r.lbl)}
          </button>
        `).join('')}
        <input class="dbiz-inp" style="flex:1;min-width:150px" data-biz-field="prompt-search" placeholder="🔍 搜签证 / 隐私 / 故障 / 总结…" value="${esc(st?.promptQuery || '')}">
      </div>

      <div style="display:grid;gap:8px">
        ${filtered.length === 0 ? `<div class="dbiz-box" style="color:#574B3F;font-size:12px">未搜到匹配好词～欢迎在下方分享你的常用提问词或同步给东门基地游走商人！</div>` : ''}
        ${filtered.map(p => {
          const isStar = starredSet.has(p.id);
          return `
          <div class="dbiz-box" style="${isStar ? 'border-color:#D97706;background:#FFFDF7' : ''}">
            <div class="dbiz-row" style="justify-content:space-between">
              <div>
                <span class="tag violet">${esc(plainRoleTag(p.role))}</span>
                <b style="margin-left:4px;color:#1E1B18">${isStar ? '⭐ ' : ''}${esc(p.title)}</b>
                <span style="font-size:11px;color:#574B3F;margin-left:6px">来自 ${esc(p.author || '工区同事')}</span>
              </div>
              <div class="dbiz-row" style="gap:6px">
                <button type="button" class="dbiz-star-btn ${isStar ? 'starred' : ''}" data-biz-act="prompt-star" data-id="${esc(p.id)}" title="收藏置顶">
                  ${isStar ? '★ 已星标' : '☆ 星标'}
                </button>
                <button type="button" class="btn xs amber" data-biz-act="share-merchant-prompt" data-id="${esc(p.id)}" title="一键同步给东门基地游走商人 (+35✨)">🐪 同步商人</button>
                <button class="btn xs ${rewardedPromptCopies.has(p.id) ? '' : 'blue'}" data-biz-act="prompt-copy" data-id="${esc(p.id)}">
                  ${rewardedPromptCopies.has(p.id) ? `📋 再复制 (${Number(p.uses) || 0})` : `📋 抄去用 (${Number(p.uses) || 0} · +✨)`}
                </button>
              </div>
            </div>
            <pre style="margin:6px 0 0;padding:7px 10px;background:#FAF1DE;border:1.5px solid #2A231D;border-radius:10px;white-space:pre-wrap;font-size:11.5px;line-height:1.5;color:#1E1B18;font-weight:600">${esc(p.body)}</pre>
          </div>
          `;
        }).join('')}
      </div>

      <div class="dbiz-box" style="border-color:#166534;background:#F5EBD6">
        <div class="dbiz-row" style="justify-content:space-between;gap:6px">
          <div class="dbiz-lbl" style="margin:0">🌾 匿名发布 Skill（按角色 × 四国田园归档，跨 12 区防抄袭查重）：</div>
          <button type="button" class="btn xs amber" data-biz-act="open-skill-upload-modal">🌱 打开独立上传弹窗</button>
        </div>
        <div class="dbiz-row" style="margin-top:6px;gap:6px">
          <select class="dbiz-sel" style="width:170px" data-biz-field="new-p-role">
            <option value="bizdriver" ${getActiveSkillGardenZoneMeta().roleZone === 'bizdriver' ? 'selected' : ''}>🚀 BizDriver 业务增长</option>
            <option value="architect" ${getActiveSkillGardenZoneMeta().roleZone === 'architect' ? 'selected' : ''}>🛠️ Architect 技术架构</option>
            <option value="prodbuilder" ${getActiveSkillGardenZoneMeta().roleZone === 'prodbuilder' ? 'selected' : ''}>🎨 ProdBuilder 产品创变</option>
          </select>
          <select class="dbiz-sel" style="width:155px" data-biz-field="new-p-garden-map">
            <option value="cn" ${getActiveSkillGardenZoneMeta().gardenMap === 'cn' ? 'selected' : ''}>🇨🇳 中国青绿梯田</option>
            <option value="us" ${getActiveSkillGardenZoneMeta().gardenMap === 'us' ? 'selected' : ''}>🇺🇸 美国阳光果庄</option>
            <option value="sg" ${getActiveSkillGardenZoneMeta().gardenMap === 'sg' ? 'selected' : ''}>🇸🇬 新加坡热带花田</option>
            <option value="jp" ${getActiveSkillGardenZoneMeta().gardenMap === 'jp' ? 'selected' : ''}>🇯🇵 日本樱木森田</option>
          </select>
          <input class="dbiz-inp" style="flex:1;min-width:140px" data-biz-field="new-p-title" placeholder="一句话 Skill 标题（匿名归档）…">
        </div>
        <div class="dbiz-row" style="margin-top:6px">
          <textarea class="dbiz-txt" rows="2" style="flex:1" data-biz-field="new-p-body" placeholder="粘贴原创 AI 提问词或工作流步骤（自动跨 12 区查重）…"></textarea>
          <button class="btn sm primary" data-biz-act="prompt-publish">🚀 分享好词</button>
          <button type="button" class="btn sm amber" data-biz-act="share-merchant-workflow" data-source="prompts-tab">🌾 匿名种入 Skill 田园 (+35✨)</button>
        </div>
      </div>
    `;
  }

  function buildDilemmasHtml(st, viewOpts = {}) {
    const singleTool = Boolean(viewOpts && viewOpts.singleTool);
    const rf = singleTool ? 'ALL' : uiSession.dilemmaRole;
    const list = ROLE_DILEMMAS.filter(d => rf === 'ALL' || d.role === rf);
    const challenges = (st && Array.isArray(st.challenges)) ? st.challenges : [];

    return `
      ${singleTool ? '' : `
      <div class="dbiz-row">
        ${[
          { k: 'ALL', lbl: '🎯 全部 (6题)' },
          { k: 'Product Builder', lbl: '🎯 产品巧匠' },
          { k: 'Architect', lbl: '🎯 技术架构' },
          { k: 'Business Driver', lbl: '🎯 业务拓展' },
        ].map(r => `
          <button class="dbiz-subpill ${rf === r.k ? 'active' : ''}" data-biz-act="dilemma-role" data-role="${esc(r.k)}">
            ${esc(r.lbl)}
          </button>
        `).join('')}
        <span class="tag amber" style="margin-left:auto">答对每题 +45✨ + 💧×1</span>
      </div>
      `}

      <div style="display:grid;gap:8px">
        ${list.map(d => {
          const fb = st?.dilemmaFeedback?.[d.id] || '';
          const won = solvedDilemmas.has(d.id) || Boolean(st?.dilemmaFeedback?.['__won_' + d.id]);
          const isGood = fb.startsWith('🎉');
          return `
            <div class="dbiz-box" style="border-color:${won ? '#166534' : '#1E1B18'}">
              <div class="dbiz-row" style="justify-content:space-between;margin-bottom:5px">
                <div><span class="tag amber">${esc(plainRoleTag(d.role))}</span> <span class="tag blue">${esc(d.badge)}</span></div>
                ${won ? '<span class="tag green">✓ 已领满分奖</span>' : ''}
              </div>
              <div style="font-weight:800;font-size:12.5px;color:#1E1B18;margin-bottom:6px">${esc(d.scenario)}</div>
              <div style="display:grid;gap:5px">
                ${d.options.map((op, idx) => `
                  <button class="dbiz-opt-btn" data-biz-act="dilemma-pick" data-id="${esc(d.id)}" data-idx="${idx}">
                    <b>${esc(op.k)}.</b> ${esc(op.txt)}
                  </button>
                `).join('')}
              </div>
              ${fb ? `<div class="dbiz-notice" style="margin-top:6px;background:${isGood ? '#DCFCE7' : '#FEF3C7'};border-color:#1E1B18;color:${isGood ? '#14532D' : '#92400E'}">${esc(fb)}</div>` : ''}
            </div>
          `;
        }).join('')}

        ${challenges.map(ch => `
          <div class="dbiz-box">
            <div class="dbiz-row" style="justify-content:space-between">
              <b style="color:#1E1B18"><span class="tag violet">${esc(plainRoleTag(ch.role))}</span> ${esc(ch.title)}</b>
              <span class="tag green">+${Number(ch.rewardPts) || 35}✨ + 1💧</span>
            </div>
            <div class="dbiz-row" style="margin-top:6px">
              <input class="dbiz-inp" style="flex:1" data-biz-field="ch-ans-${esc(ch.id)}" value="${esc(ch.submittedAns || ch.defaultAns || '')}" ${ch.done ? 'readonly' : ''}>
              <button class="btn sm primary" data-biz-act="challenge-done" data-id="${esc(ch.id)}" ${ch.done ? 'disabled' : ''}>
                ${ch.done ? '✓ 已领奖' : '交点子领分'}
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function buildBountiesHtml(st, viewOpts = {}) {
    const singleTool = Boolean(viewOpts && viewOpts.singleTool);
    const bounties = (st && Array.isArray(st.bounties)) ? st.bounties : [];
    const curPts = st ? (st.points || 0) : 0;

    return `
      <div class="dbiz-box" style="border-color:#1E1B18;background:#F5EBD6">
        <div class="dbiz-row" style="justify-content:space-between;margin-bottom:6px">
          <b style="color:#1E1B18">🆘 发悬赏请隔壁组搭把手（当前 ✨${curPts}）</b>
          ${singleTool ? '' : `
          <div class="dbiz-row" style="gap:5px">
            <button type="button" class="dbiz-subpill" data-biz-act="switch-tab" data-tab="tz_clock">🕰️ 排会钟</button>
            <button type="button" class="dbiz-subpill" data-biz-act="jump-gen" data-kind="rfc">📋 免开会卡 ↗</button>
          </div>
          `}
        </div>
        <div class="dbiz-row">
          <select class="dbiz-sel" style="width:142px" data-biz-field="bo-target-role">
            <option value="懂新加坡政策的人">找：懂新加坡政策</option>
            <option value="研发架构大牛">找：研发大牛</option>
            <option value="产品小能手">找：产品小能手</option>
            <option value="海外商务老手">找：海外商务老手</option>
          </select>
          <input class="dbiz-inp" style="flex:1;min-width:170px" data-biz-field="bo-new-title" placeholder="写下卡壳的小问题（如：新加坡 9% 消费税发票怎么填）…">
          <input class="dbiz-inp" type="number" min="20" max="200" value="30" style="width:70px" data-biz-field="bo-new-pts" title="悬赏积分(20~200)">
          <button class="btn sm amber" data-biz-act="bounty-publish" ${curPts < 20 ? 'disabled' : ''}>📣 发悬赏</button>
        </div>
      </div>

      <div style="display:grid;gap:8px">
        ${bounties.map(bo => `
          <div class="dbiz-box" style="border-color:${bo.solved ? '#166534' : '#1E1B18'}">
            <div class="dbiz-row" style="justify-content:space-between">
              <span class="tag ${bo.solved ? 'green' : 'blue'}">${esc(bo.dept)}</span>
              <b style="color:#92400E">答谢红包 ✨${Number(bo.reward) || 30}</b>
            </div>
            <div style="font-weight:800;font-size:12.5px;color:#1E1B18;margin:5px 0">${esc(bo.title)}</div>
            <div class="dbiz-row">
              <input class="dbiz-inp" style="flex:1" data-biz-field="bo-reply-${esc(bo.id)}" value="${esc(bo.sampleReply || '')}" ${bo.solved ? 'readonly' : ''}>
              <button class="btn sm ${bo.solved ? '' : 'blue'}" data-biz-act="bounty-solve" data-id="${esc(bo.id)}" ${bo.solved ? 'disabled' : ''}>
                ${bo.solved ? '✓ 已搞定' : '🤝 解答领赏'}
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function buildAudioFocusHtml(st) {
    const running = Boolean(st && st.focusRunning);
    const sec = st ? st.focusSec : 25 * 60;
    const soundOn = AudioEngine.isOn();
    const curScene = (st && st.currentMap) || AudioEngine.getCurrentScene() || 'studio';
    const curProf = SOUND_PROFILES[curScene] || SOUND_PROFILES.studio;
    const ds = getDS();
    const hourly = ds && typeof ds.calcHourlyRate === 'function' ? ds.calcHourlyRate() : 0;
    const activeSceneList = ['studio', 'sanctuary', 'workshop', 'lighthouse', 'neighbor']
      .map(id => SOUND_PROFILES[id])
      .filter(Boolean);

    return `
      <div class="dbiz-split">
        <div class="dbiz-box" style="border-color:#1E1B18">
          <div class="dbiz-row" style="justify-content:space-between">
            <b style="color:#1E1B18">🍅 25 分钟沉浸专注钟</b>
            <span class="tag ${running ? 'green' : 'amber'}">${running ? '⚡ 全院产分 +25% 中' : '开启后全院 +25%'}</span>
          </div>
          <div style="display:flex;align-items:baseline;gap:10px;margin:8px 0">
            <span style="font-size:26px;font-weight:900;font-variant-numeric:tabular-nums;color:${running ? '#166534' : '#1E1B18'}" data-biz-role="focus-clock">${formatMmSs(sec)}</span>
            <span style="font-size:11.5px;color:#574B3F;font-weight:700">小院产速：<b style="color:#92400E">+${hourly} ✨/h</b></span>
          </div>
          <div class="dbiz-row">
            <button class="btn sm ${running ? 'amber' : 'primary'}" data-biz-act="focus-toggle">
              ${running ? '⏸ 暂停专注' : '▶️ 开启 25 分钟专注'}
            </button>
            <button class="btn xs" data-biz-act="focus-reset" data-mins="25">25:00</button>
            <button class="btn xs" data-biz-act="focus-reset" data-mins="15">15:00</button>
          </div>
        </div>

        <div class="dbiz-box" style="border-color:#1E1B18">
          <div class="dbiz-row" style="justify-content:space-between">
            <b style="color:#1E1B18">🎵 五大地图陪伴白噪音</b>
            <button class="btn xs ${soundOn ? 'blue' : ''}" data-biz-act="audio-toggle">
              ${soundOn ? '🔊 播放中·静音' : '🔇 已静音·播放'}
            </button>
          </div>
          <div style="font-size:11.5px;color:#0369A1;font-weight:700;margin:6px 0">
            当前声景：<b>${esc(curProf.nameZh)}</b>
          </div>
          <div class="dbiz-row" style="margin-top:4px">
            <span style="font-size:11.5px;color:#574B3F;font-weight:700">音量</span>
            <input type="range" min="5" max="95" value="${Math.round(AudioEngine.getVolume() * 100)}" style="flex:1" data-biz-field="audio-vol">
          </div>
          <div class="dbiz-row" style="margin-top:6px">
            ${activeSceneList.map(p => `
              <button class="dbiz-subpill ${AudioEngine.getCurrentScene() === p.id && soundOn ? 'active' : ''}" data-biz-act="audio-preview" data-scene="${esc(p.id)}" title="${esc(p.nameZh)}">
                ${esc(p.nameZh.split('·')[0].trim())}
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function buildWorldClockHtml() {
    const ev = evaluateCrossTimezoneSlot(uiSession.tzClock);
    const hoursRange = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
    const rewardedToday = tzInviteRewardedDate === getSgtYmd();

    const stripCells = hoursRange.map(h => {
      const slotChk = evaluateCrossTimezoneSlot({
        sgtHour: h,
        sgtMinute: ev.sgtMinute,
        includeLondon: ev.includeLondon,
        includeUsWest: ev.includeUsWest,
      });
      let cls = '';
      if (h >= 19 || slotChk.hasRestHit) cls = 'rest';
      else if (h >= 12 && h < 14 || slotChk.hasLunchHit) cls = 'lunch';
      if (h === ev.sgtHour) cls += ' selected';
      const titleTxt = h >= 19
        ? `${h}:00 北京/新加坡 19:00后安心休息区`
        : (h >= 12 && h < 14 ? `${h}:00 午休吃饭保护区` : `${h}:00 点击切换排会时间`);
      return `<button type="button" class="dbiz-tz-cell ${cls.trim()}" data-biz-act="tz-pick-hour" data-hour="${h}" title="${esc(titleTxt)}">${String(h).padStart(2, '0')}</button>`;
    }).join('');

    const alertHtml = (ev.hasRestHit || ev.hasLunchHit)
      ? `
        <div class="dbiz-tz-warn" data-biz-role="tz-shield-banner">
          <span>${esc(ev.warningText)}</span>
          <button type="button" class="btn xs amber" data-biz-act="tz-jump-rfc">📋 改发免开会卡</button>
        </div>
      `
      : `
        <div class="dbiz-tz-ok" data-biz-role="tz-shield-banner">
          <span>${esc(ev.warningText)}</span>
          <span class="tag green">✅ 黄金重叠窗</span>
        </div>
      `;

    return `
      <div class="dbiz-row" style="justify-content:space-between;gap:5px">
        <div class="dbiz-row" style="gap:4px">
          <button type="button" class="dbiz-subpill" data-biz-act="tz-preset" data-preset="asia_eu">🌤️ 亚欧 16:30</button>
          <button type="button" class="dbiz-subpill" data-biz-act="tz-preset" data-preset="asia_us">🌅 亚美 09:30</button>
          <button type="button" class="dbiz-subpill" data-biz-act="tz-preset" data-preset="lunch_hit">🍱 午休 12:30</button>
          <button type="button" class="dbiz-subpill" data-biz-act="tz-preset" data-preset="night_alert">🌙 夜会 21:00</button>
        </div>
        <div class="dbiz-row" style="gap:6px;font-size:11.5px;color:#1E1B18;font-weight:700">
          <label style="cursor:pointer;display:inline-flex;align-items:center;gap:4px"><input type="checkbox" data-biz-field="tz-inc-lon" ${ev.includeLondon ? 'checked' : ''}> 🇬🇧伦敦/欧洲</label>
          <label style="cursor:pointer;display:inline-flex;align-items:center;gap:4px"><input type="checkbox" data-biz-field="tz-inc-usw" ${ev.includeUsWest ? 'checked' : ''}> 🇺🇸美西硅谷</label>
          <select class="dbiz-sel" style="width:64px;padding:3px 6px" data-biz-field="tz-weekday">
            ${['周一', '周二', '周三', '周四', '周五'].map(w => `<option value="${w}" ${ev.weekday === w ? 'selected' : ''}>${w}</option>`).join('')}
          </select>
          <select class="dbiz-sel" style="width:58px;padding:3px 6px" data-biz-field="tz-min">
            <option value="0" ${ev.sgtMinute === 0 ? 'selected' : ''}>:00</option>
            <option value="30" ${ev.sgtMinute === 30 ? 'selected' : ''}>:30</option>
          </select>
          <select class="dbiz-sel" style="width:76px;padding:3px 6px" data-biz-field="tz-dur">
            <option value="15" ${ev.durationMins === 15 ? 'selected' : ''}>15分钟</option>
            <option value="25" ${ev.durationMins === 25 ? 'selected' : ''}>25分钟</option>
            <option value="45" ${ev.durationMins === 45 ? 'selected' : ''}>45分钟</option>
          </select>
        </div>
      </div>

      <div class="dbiz-tz-grid">
        ${ev.zones.map(z => `
          <div class="dbiz-tz-card ${z.status.isRest ? 'is-rest' : ''}" style="padding:7px 10px;${z.active ? '' : 'opacity:0.74'}">
            <div class="dbiz-row" style="justify-content:space-between">
              <b style="font-size:12px;color:#1E1B18">${z.flag} ${esc(z.nameZh)}</b>
              ${z.dayTag === '前一日' ? '<span class="tag amber">前一日</span>' : ''}
            </div>
            <div class="dbiz-row" style="justify-content:space-between;margin-top:2px;align-items:baseline">
              <span style="font-size:19px;font-weight:900;font-variant-numeric:tabular-nums;color:${z.status.isRest ? '#92400E' : '#166534'}">${esc(z.hm)}</span>
              <span class="tag ${z.status.isRest ? 'amber' : 'green'}">${esc(z.status.badge)}</span>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="dbiz-tz-strip">${stripCells}</div>

      ${alertHtml}

      <div class="dbiz-row">
        <input type="text" class="dbiz-inp" style="flex:1" data-biz-field="tz-topic" value="${esc(ev.topic)}" placeholder="输入会议议题，自动拼好中英 3 行清爽邀约…" />
        <button type="button" class="btn sm amber" data-biz-act="tz-copy-invite">
          ${rewardedToday ? '📋 复制双语邀约' : '📋 复制双语邀约 (+15✨)'}
        </button>
      </div>
      <textarea class="dbiz-txt dbiz-out" rows="2" style="min-height:54px" readonly data-biz-role="tz-invite-box">${esc(ev.inviteText)}</textarea>

      <div class="dbiz-box" style="padding:10px 12px;border-color:#1E1B18" data-biz-role="meeting-note-card">
        <div class="dbiz-row" style="justify-content:space-between;margin-bottom:6px">
          <b style="color:#1E1B18">⏱️ 15 分钟短会三行纪要卡（不拖堂 · 会后秒发群）</b>
          <button type="button" class="btn xs ${isMeetingNoteRewardedToday() ? 'blue' : 'amber'}" data-biz-act="tz-copy-minutes">
            ${isMeetingNoteRewardedToday() ? '📋 复制短会纪要卡' : '📋 生成复制纪要卡 (+15✨)'}
          </button>
        </div>
        <div class="dbiz-row" style="gap:6px;margin-bottom:6px">
          <input type="text" class="dbiz-inp" style="flex:1;min-width:130px;padding:5px 9px" data-biz-field="mn-topic" value="${esc(uiSession.meetingNote.topic)}" placeholder="会议主题…" />
          <input type="text" class="dbiz-inp" style="flex:1.25;min-width:150px;padding:5px 9px" data-biz-field="mn-decision" value="${esc(uiSession.meetingNote.decision)}" placeholder="待拍板结论…" />
          <input type="text" class="dbiz-inp" style="flex:0.95;min-width:120px;padding:5px 9px" data-biz-field="mn-owner" value="${esc(uiSession.meetingNote.owner)}" placeholder="责任搭子与节点…" />
        </div>
        <textarea class="dbiz-txt dbiz-out" rows="3" style="min-height:62px" readonly data-biz-role="mn-output-box">${esc(buildShortMeetingNoteCard(uiSession.meetingNote).fullText)}</textarea>
      </div>
    `;
  }

  function buildInfoflowPizzaStripHtml(st) {
    const activeIf = getActiveInfoflowSpec(st);
    const tierInfo = getSafeOasisTierProgress(st);
    const avatarInfo = getSafeAvatarSpeciesInfo(st);
    return `
      <div class="dbiz-infoflow-strip" data-biz-role="infoflow-pizza-strip">
        <div class="dbiz-if-group">
          <span class="dbiz-if-label">在线状态：</span>
          ${INFOFLOW_STATUS_SPECS.map(sp => `
            <button type="button" class="dbiz-if-pill ${activeIf.key === sp.key ? 'active' : ''}" data-biz-act="infoflow-status" data-status="${esc(sp.key)}" title="${esc(sp.label)}">${esc(sp.pillLabel || sp.label)}</button>
          `).join('')}
        </div>
        <div class="dbiz-if-group" style="margin-left:auto">
          <span class="dbiz-tier-pill" data-biz-role="oasis-tier-badge" title="${esc(tierInfo.nextHint)}">${esc(tierInfo.tierBadge)}</span>
          <button type="button" class="dbiz-avatar-btn" data-biz-act="avatar-randomize" title="当前形象：${esc(avatarInfo.label)} · 点击随机切换可爱形象">🎲 ${esc(avatarInfo.shortLabel)}</button>
        </div>
      </div>
    `;
  }

  function buildPersonalDeskHtml(st, deskCodeOverride) {
    const deskCode = sanitizeNoRankText(deskCodeOverride || (st && st.deskCode) || 'D-08');
    const dtab = normalizeDeskTab(uiSession.deskTab);
    const todos = getSafeDeskTodos();
    const doneCnt = todos.filter(x => x && x.done).length;
    const summaryRewardedToday = Boolean(st && st.deskSummaryRewardDate === getSgtYmd());
    const activeIf = getActiveInfoflowSpec(st);
    const tierInfo = getSafeOasisTierProgress(st);
    const avatarInfo = getSafeAvatarSpeciesInfo(st);

    const topBarHtml = `
      <div class="dbiz-desk-topbar" data-biz-role="desk-single-topbar">
        <div class="dbiz-if-group">
          <span style="font-size:11.5px;font-weight:900;color:#574B3F">在线状态：</span>
          ${INFOFLOW_STATUS_SPECS.map(sp => `
            <button type="button" class="dbiz-if-pill ${activeIf.key === sp.key ? 'active' : ''}" data-biz-act="infoflow-status" data-status="${esc(sp.key)}" title="${esc(sp.label)}">${esc(sp.pillLabel || sp.label)}</button>
          `).join('')}
        </div>
        <div class="dbiz-if-group" style="margin-left:auto">
          <button type="button" class="dbiz-avatar-btn" data-biz-act="avatar-randomize" title="当前可爱形象：${esc(avatarInfo.label)} · 点我一键随机切换10种萌宠形象">🎲 ${esc(avatarInfo.shortLabel)}·随机换形象</button>
        </div>
      </div>
    `;

    const threeCardTabsHtml = `
      <div class="dbiz-desk-tabs3" data-biz-role="desk-three-tabs">
        <button type="button" class="dbiz-desk-tab3-btn ${dtab === 'todo' ? 'active' : ''}" data-biz-act="desk-tab" data-dtab="todo">📝 今日待办 &amp; 下班周报 (${doneCnt}/${todos.length})</button>
        <button type="button" class="dbiz-desk-tab3-btn ${dtab === 'mask' ? 'active' : ''}" data-biz-act="desk-tab" data-dtab="mask">🧹 发 AI 前隐私打码</button>
        <button type="button" class="dbiz-desk-tab3-btn ${dtab === 'tz_clock' ? 'active' : ''}" data-biz-act="desk-tab" data-dtab="tz_clock">👻 留替身去溜达 / 跨时区排会</button>
      </div>
    `;

    let inner = '';
    if (dtab === 'todo') {
      const ledger = getSafeWeeklyLedger(st);
      const wkFmt = normalizeWeeklyFormat(uiSession.weeklyReportFormat);
      const showingDaily = uiSession.todoSubMode === 'daily' && Boolean(uiSession.deskSummaryPreview);
      const outText = showingDaily
        ? uiSession.deskSummaryPreview
        : (uiSession.weeklyReportPreview || buildFridayWeeklyReport(st, wkFmt));

      inner = `
        <div class="dbiz-row" style="gap:6px">
          <input type="text" class="dbiz-inp" style="flex:1" data-biz-field="desk-todo-new" placeholder="随手记今天要做的 3 件小事，回车添加打勾…" />
          <button type="button" class="btn sm primary" data-biz-act="desk-todo-add">➕ 添加</button>
          <button type="button" class="dbiz-subpill" data-biz-act="desk-todo-fill-sample" title="一键填入今日3件小事示例">✨ 填3件示例</button>
        </div>
        <div style="display:grid;gap:6px;max-height:112px;overflow-y:auto;padding-right:3px">
          ${todos.length === 0 ? `<div style="color:#574B3F;font-size:12px;font-weight:700;padding:4px 2px">还没有待办小事～输入今日 3 件小事打勾，下班一键生成干净周报！</div>` : ''}
          ${todos.map(t => `
            <div class="dbiz-todo-item ${t.done ? 'done' : ''}">
              <input type="checkbox" data-biz-act="desk-todo-toggle" data-id="${esc(t.id)}" ${t.done ? 'checked' : ''} />
              <span style="flex:1;font-size:12.5px;${t.done ? 'text-decoration:line-through;color:#574B3F;font-weight:600' : 'color:#1E1B18;font-weight:800'}">${esc(t.text)}</span>
              ${t.createdAt ? `<span style="font-size:11px;color:#574B3F;font-weight:700">${esc(t.createdAt)}</span>` : ''}
              <button type="button" class="btn xs" data-biz-act="desk-todo-del" data-id="${esc(t.id)}" title="删除这条小事">✕</button>
            </div>
          `).join('')}
        </div>
        <div class="dbiz-box" style="padding:9px 11px;border-color:#1E1B18;background:#F5EBD6">
          <div class="dbiz-row" style="justify-content:space-between;margin-bottom:6px;gap:6px">
            <span class="dbiz-lbl" style="margin:0;color:#1E1B18">📄 打勾后一键生成干净周报直接复制走：</span>
            <div class="dbiz-row" style="gap:5px">
              <button type="button" class="dbiz-subpill ${wkFmt === 'plain' ? 'active' : ''}" style="padding:2px 8px;font-size:11px" data-biz-act="desk-weekly-format" data-format="plain" title="切换团队IM纯文本格式">纯文本</button>
              <button type="button" class="dbiz-subpill ${wkFmt === 'doc' ? 'active' : ''}" style="padding:2px 8px;font-size:11px" data-biz-act="desk-weekly-format" data-format="doc" title="切换知识库列表格式">文档版</button>
              <button type="button" class="dbiz-subpill" style="padding:2px 9px;font-size:11px" data-biz-act="desk-summary">${summaryRewardedToday ? '📋 复制今日小结' : '📝 今日小结 (+15✨)'}</button>
              <button type="button" class="btn xs ${ledger.canClaimWeeklyReward ? 'amber' : 'blue'}" data-biz-act="desk-weekly-report">
                ${ledger.canClaimWeeklyReward ? '✨ 一键生成周报复制 (+15✨)' : '📋 复制干净周报'}
              </button>
            </div>
          </div>
          <textarea class="dbiz-txt dbiz-out" rows="3" style="min-height:68px" readonly data-biz-role="desk-weekly-box">${esc(outText)}</textarea>
        </div>
      `;
    } else if (dtab === 'mask') {
      const m = inspectSensitiveMaskStats(uiSession.deskMaskRaw);
      inner = `
        <div class="dbiz-mask-banner" style="flex-wrap:nowrap">
          <span style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${esc(m.summaryText)}">🛡️ 自动抹掉手机号 / 密钥 / 内网地址 / 准证等 15 类隐私 · <b>已拦 <span data-biz-role="desk-mask-cnt" style="color:#B45309;font-size:13.5px">${m.totalHits}</span> 处</b>（<span data-biz-role="desk-mask-detail" style="color:#574B3F">${esc(m.compactHint)}</span>）</span>
          <button type="button" class="btn sm amber" style="flex-shrink:0" data-biz-act="desk-mask-copy">📋 一键打码安全复制</button>
        </div>
        <div class="dbiz-dual-cols">
          <div>
            <label class="dbiz-lbl">📥 粘贴要发给 AI 或发群的代码 / 文字：</label>
            <textarea class="dbiz-txt" rows="4" data-biz-field="desk-mask-raw" placeholder="把带手机号、接口密钥、内网域名地址、准证护照的代码或日志贴进来…">${esc(uiSession.deskMaskRaw)}</textarea>
          </div>
          <div>
            <label class="dbiz-lbl">✅ 已自动抹掉敏感词的安全文本（放心复制）：</label>
            <textarea class="dbiz-txt dbiz-out" rows="4" style="min-height:92px" readonly data-biz-role="desk-mask-out">${esc(m.cleaned)}</textarea>
          </div>
        </div>
      `;
    } else {
      const running = Boolean(st && st.focusRunning);
      const sec = st ? st.focusSec : 25 * 60;
      const seated = Boolean(st && st.seatedAtDesk);
      const astral = Boolean(st && st.astral);
      const potions = Number(st && st.potions) || 0;
      const ev = evaluateCrossTimezoneSlot(uiSession.tzClock);
      const asiaZone = ev.zones[0];
      const quickHours = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
      const rewardedTzToday = tzInviteRewardedDate === getSgtYmd();
      const rewardedMnToday = isMeetingNoteRewardedToday(st);

      const stripCells = quickHours.map(h => {
        const slotChk = evaluateCrossTimezoneSlot({
          sgtHour: h,
          sgtMinute: ev.sgtMinute,
          includeLondon: ev.includeLondon,
          includeUsWest: ev.includeUsWest,
        });
        let cls = '';
        if (h >= 19 || slotChk.hasRestHit) cls = 'rest';
        else if ((h >= 12 && h < 14) || slotChk.hasLunchHit) cls = 'lunch';
        if (h === ev.sgtHour) cls += ' selected';
        const tip = h >= 19 ? `${h}:00 19:00后护眠免拉会区` : (h >= 12 && h < 14 ? `${h}:00 午休保护区` : `${h}:00 护眠友好黄金排会窗`);
        return `<button type="button" class="dbiz-tz-cell ${cls.trim()}" data-biz-act="tz-pick-hour" data-hour="${h}" title="${esc(tip)}">${String(h).padStart(2, '0')}</button>`;
      }).join('');

      inner = `
        <div class="dbiz-box" style="padding:9px 12px;border-color:#1E1B18">
          <div class="dbiz-row" style="justify-content:space-between;gap:8px">
            <div style="flex:1;min-width:200px">
              <div class="dbiz-row" style="gap:6px">
                <b style="color:#1E1B18">👻 留假身敲键盘 · 真身隐身去溜达</b>
                <span class="tag ${astral ? 'violet' : 'blue'}">${astral ? '👻 假身代班敲键盘中' : (seated ? '🪑 本尊坐稳工位中' : '🚶 站立活动中')}</span>
              </div>
              <div style="font-size:11.5px;color:#574B3F;font-weight:700;margin-top:2px">喝一口替身药水留假身在工位敲键盘，真身隐身去逛世界树或中央广场吹吹风～</div>
            </div>
            <div class="dbiz-row" style="gap:5px">
              <button type="button" class="btn sm ${astral ? 'amber' : 'primary'}" data-biz-act="desk-decoy-toggle">
                ${astral ? '✨ 收回假身回工位' : `🧪 喝替身药水去溜达 (×${potions})`}
              </button>
              <button type="button" class="dbiz-subpill" data-biz-act="desk-seat-toggle">${seated ? '🚶 起身' : `🪑 坐回 ${esc(deskCode)}`}</button>
              <button type="button" class="dbiz-subpill" data-biz-act="focus-toggle" title="开启25分钟专注钟，东门基地产分+25%">🍅 <span data-biz-role="focus-clock">${formatMmSs(sec)}</span>${running ? '·暂停' : ''}</button>
            </div>
          </div>
        </div>

        <div class="dbiz-box" style="padding:9px 12px;border-color:#1E1B18;background:#F5EBD6" data-biz-role="meeting-note-card">
          <div class="dbiz-row" style="justify-content:space-between;margin-bottom:5px;gap:6px">
            <div class="dbiz-row" style="gap:6px">
              <b style="color:#1E1B18">🕰️ 北京/新加坡护眠排会速查 &amp; 15分钟短会卡</b>
              <span class="tag ${(ev.hasRestHit || ev.hasLunchHit) ? 'amber' : 'green'}">🇸🇬🇨🇳 ${esc(asiaZone.hm)} · ${esc(asiaZone.status.badge)}</span>
            </div>
            <div class="dbiz-row" style="gap:6px;font-size:11px;color:#1E1B18;font-weight:700">
              <button type="button" class="dbiz-subpill" style="padding:2px 8px;font-size:11px" data-biz-act="tz-preset" data-preset="asia_eu">🌤️ 下午黄金 16:30</button>
              <button type="button" class="dbiz-subpill" style="padding:2px 8px;font-size:11px" data-biz-act="tz-preset" data-preset="asia_us">🌅 上午黄金 09:30</button>
              <label style="cursor:pointer;display:inline-flex;align-items:center;gap:3px"><input type="checkbox" data-biz-field="tz-inc-lon" ${ev.includeLondon ? 'checked' : ''}> 🇬🇧欧洲(${esc(ev.zones[1].hm)})</label>
              <label style="cursor:pointer;display:inline-flex;align-items:center;gap:3px"><input type="checkbox" data-biz-field="tz-inc-usw" ${ev.includeUsWest ? 'checked' : ''}> 🇺🇸美西(${esc(ev.zones[2].hm)})</label>
            </div>
          </div>
          <div class="dbiz-tz-strip" style="grid-template-columns:repeat(14,1fr);margin-bottom:6px">${stripCells}</div>
          <div class="dbiz-row" style="gap:6px">
            <input type="text" class="dbiz-inp" style="flex:1;min-width:130px;padding:5px 9px" data-biz-field="mn-topic" value="${esc(uiSession.meetingNote.topic)}" placeholder="短会议题…" />
            <input type="text" class="dbiz-inp" style="flex:1.25;min-width:150px;padding:5px 9px" data-biz-field="mn-decision" value="${esc(uiSession.meetingNote.decision)}" placeholder="默认方案 / 拍板结论…" />
            <button type="button" class="dbiz-subpill" data-biz-act="tz-copy-invite" title="${esc(ev.warningText)}">
              ${rewardedTzToday ? '📋 复制排会邀约' : '📋 排会邀约 (+15✨)'}
            </button>
            <button type="button" class="btn xs ${rewardedMnToday ? 'blue' : 'amber'}" data-biz-act="tz-copy-minutes">
              ${rewardedMnToday ? '⏱️ 复制短会卡' : '⏱️ 15分钟短会卡 (+15✨)'}
            </button>
          </div>
        </div>
      `;
    }

    return `
      <div class="dbiz-desk-shell">
        ${topBarHtml}
        ${threeCardTabsHtml}
        ${uiSession.deskNotice ? `<div class="dbiz-notice">${esc(sanitizeNoRankText(uiSession.deskNotice))}</div>` : ''}
        ${inner}
      </div>
    `;
  }

  function isOwnedBizContainer(el, expectedSubMode) {
    if (!el) return false;
    const connected = typeof el.isConnected === 'boolean'
      ? el.isConnected
      : (typeof document !== 'undefined' && document.body ? document.body.contains(el) : true);
    if (!connected) return false;
    if (!el.dataset || el.dataset.mountOwner !== 'biz') return false;
    if (expectedSubMode && el.dataset.bizSubMode && el.dataset.bizSubMode !== expectedSubMode) return false;
    return true;
  }

  let scheduledRefreshTimer = null;

  function cancelPendingScheduledRefresh() {
    if (scheduledRefreshTimer !== null) {
      clearTimeout(scheduledRefreshTimer);
      scheduledRefreshTimer = null;
    }
  }

  function pruneDetachedBizContainers() {
    Array.from(mountedEntries.keys()).forEach(el => {
      if (!isOwnedBizContainer(el, 'workbench')) mountedEntries.delete(el);
    });
    Array.from(mountedPersonalDesks.keys()).forEach(el => {
      if (!isOwnedBizContainer(el, 'personal_desk')) mountedPersonalDesks.delete(el);
    });
  }

  function pruneAndRefreshContainers(delayMs = 24) {
    pruneDetachedBizContainers();
    if (mountedEntries.size === 0 && mountedPersonalDesks.size === 0) {
      cancelPendingScheduledRefresh();
      return;
    }
    if (scheduledRefreshTimer !== null) return;
    scheduledRefreshTimer = setTimeout(() => {
      scheduledRefreshTimer = null;
      refreshMountedContainers();
    }, Math.max(8, Number(delayMs) || 24));
  }

  function getMemoryDiagnostics() {
    pruneDetachedBizContainers();
    const res = {
      mountedWorkbenchCount: mountedEntries.size,
      mountedPersonalDeskCount: mountedPersonalDesks.size,
      pendingTimersCount: pendingBountyTimers.size,
      pendingMatchTimersCount: pendingBountyTimers.size,
      genFingerprintCacheSize: seenGeneratorFingerprints.size,
      promptCopyCacheSize: rewardedPromptCopies.size,
      zeroUnboundedGrowth: mountedEntries.size <= 4 && mountedPersonalDesks.size <= 4 && seenGeneratorFingerprints.size <= 64,
    };
    Object.defineProperty(res, 'toString', {
      value: () => `bizMem(desks=${res.mountedPersonalDeskCount}, wb=${res.mountedWorkbenchCount}, ok=${res.zeroUnboundedGrowth})`,
      enumerable: false,
    });
    return res;
  }

  function renderPersonalDeskPanel(containerEl, opts = {}) {
    if (!containerEl || typeof containerEl.innerHTML !== 'string') return;
    getSgtYmd();
    pruneDetachedBizContainers();
    injectScopedStyles();
    if (containerEl.dataset) {
      containerEl.dataset.mountOwner = 'biz';
      containerEl.dataset.bizSubMode = 'personal_desk';
    }
    mountedEntries.delete(containerEl);
    let scrollToMeetingNote = false;
    if (opts.tab && !opts._initializedDeskTab) {
      const rawTabStr = String(opts.tab || '').trim().toLowerCase();
      scrollToMeetingNote = (rawTabStr === 'meeting_note' || rawTabStr === 'agenda' || rawTabStr === 'short_meeting' || rawTabStr === 'minutes');
      uiSession.deskTab = normalizeDeskTab(opts.tab);
      opts._initializedDeskTab = true;
    }

    let activeFieldAttr = null;
    let selStart = null;
    try {
      const ae = document.activeElement;
      if (ae && containerEl.contains(ae) && ae.getAttribute('data-biz-field')) {
        activeFieldAttr = ae.getAttribute('data-biz-field');
        selStart = ae.selectionStart;
      }
    } catch (_) {}

    const st = getState();
    containerEl.innerHTML = `
      <div class="dbiz-root ${opts.compact === false ? 'full' : 'compact'}">
        ${buildPersonalDeskHtml(st, opts.deskCode)}
      </div>
    `;

    bindContainerEventsOnce(containerEl);
    mountedPersonalDesks.set(containerEl, opts);

    if (scrollToMeetingNote) {
      try {
        const mnCard = containerEl.querySelector('[data-biz-role="meeting-note-card"]');
        if (mnCard && typeof mnCard.scrollIntoView === 'function') {
          mnCard.scrollIntoView({ block: 'nearest' });
        }
      } catch (_) {}
    }

    if (activeFieldAttr) {
      try {
        const restored = containerEl.querySelector(`[data-biz-field="${activeFieldAttr}"]`);
        if (restored) {
          restored.focus();
          if (typeof selStart === 'number' && typeof restored.setSelectionRange === 'function') {
            restored.setSelectionRange(selStart, selStart);
          }
        }
      } catch (_) {}
    }
  }

  function refreshAllPersonalDesks() {
    Array.from(mountedPersonalDesks.entries()).forEach(([el, opts]) => {
      if (!isOwnedBizContainer(el, 'personal_desk')) {
        mountedPersonalDesks.delete(el);
        return;
      }
      renderPersonalDeskPanel(el, opts);
    });
  }

  function renderIntoContainer(containerEl, opts = {}) {
    if (!containerEl || typeof containerEl.innerHTML !== 'string') return;
    getSgtYmd();
    pruneDetachedBizContainers();
    injectScopedStyles();
    if (containerEl.dataset) {
      containerEl.dataset.mountOwner = 'biz';
      containerEl.dataset.bizSubMode = 'workbench';
    }
    mountedPersonalDesks.delete(containerEl);

    const st = getState();
    if ((opts.toolKind || opts.buildingId) && !opts._initializedBuilding) {
      const mapped = mapToolOrBuildingToTab(opts.toolKind || opts.buildingId);
      uiSession.activeTab = mapped.tab;
      uiSession.genKind = mapped.genKind;
      opts._initializedBuilding = true;
    } else if (opts.initialTab && !opts._initializedTab) {
      uiSession.activeTab = opts.initialTab;
      if (opts.genKind) uiSession.genKind = opts.genKind;
      opts._initializedTab = true;
    }

    const compact = opts.compact !== false;
    const isLockedSingle = Boolean(opts.lockSingleTab);
    const tab = opts.lockSingleTab || uiSession.activeTab;
    const lockedGenKind = opts.lockedGenKind || (isLockedSingle ? uiSession.genKind : '');
    const viewOpts = { singleTool: isLockedSingle, genKindOverride: lockedGenKind };

    let activeFieldAttr = null;
    let selStart = null;
    try {
      const ae = document.activeElement;
      if (ae && containerEl.contains(ae) && ae.getAttribute('data-biz-field')) {
        activeFieldAttr = ae.getAttribute('data-biz-field');
        selStart = ae.selectionStart;
      }
    } catch (_) {}

    let bodyHtml = '';
    if (tab === 'desk_suite') bodyHtml = buildPersonalDeskHtml(st, opts.deskCode);
    else if (tab === 'tz_clock') bodyHtml = `<div class="dbiz-desk-shell">${buildWorldClockHtml()}</div>`;
    else if (tab === 'prompts') bodyHtml = buildPromptsHtml(st, viewOpts);
    else if (tab === 'dilemmas') bodyHtml = buildDilemmasHtml(st, viewOpts);
    else if (tab === 'bounties') bodyHtml = buildBountiesHtml(st, viewOpts);
    else if (tab === 'audio_focus') bodyHtml = buildAudioFocusHtml(st);
    else bodyHtml = buildGeneratorsHtml(st, viewOpts);

    const navHtml = isLockedSingle ? '' : `
      <div class="dbiz-nav">
        <button class="dbiz-tab ${tab === 'desk_suite' ? 'active' : ''}" data-biz-act="switch-tab" data-tab="desk_suite">💻 随身效率台</button>
        <button class="dbiz-tab ${tab === 'tz_clock' ? 'active' : ''}" data-biz-act="switch-tab" data-tab="tz_clock">🕰️ 跨国排会钟</button>
        <button class="dbiz-tab ${tab === 'generators' ? 'active' : ''}" data-biz-act="switch-tab" data-tab="generators">📋 免开会生成台</button>
        <button class="dbiz-tab ${tab === 'prompts' ? 'active' : ''}" data-biz-act="switch-tab" data-tab="prompts">💡 同事好词库</button>
        <button class="dbiz-tab ${tab === 'dilemmas' ? 'active' : ''}" data-biz-act="switch-tab" data-tab="dilemmas">🎯 实战选择题</button>
        <button class="dbiz-tab ${tab === 'bounties' ? 'active' : ''}" data-biz-act="switch-tab" data-tab="bounties">🆘 跨组悬赏</button>
        <button class="dbiz-tab ${tab === 'audio_focus' ? 'active' : ''}" data-biz-act="switch-tab" data-tab="audio_focus">🎵 白噪音·专注</button>
      </div>
    `;

    containerEl.innerHTML = `
      <div class="dbiz-root ${compact ? 'compact' : 'full'}">
        ${navHtml}
        ${(!isLockedSingle && tab !== 'desk_suite') ? buildInfoflowPizzaStripHtml(st) : ''}
        ${uiSession.lastRewardNotice ? `<div class="dbiz-notice">${esc(sanitizeNoRankText(uiSession.lastRewardNotice))}</div>` : ''}
        ${bodyHtml}
      </div>
    `;

    bindContainerEventsOnce(containerEl);
    mountedEntries.set(containerEl, opts);

    if (activeFieldAttr) {
      try {
        const restored = containerEl.querySelector(`[data-biz-field="${activeFieldAttr}"]`);
        if (restored) {
          restored.focus();
          if (typeof selStart === 'number' && typeof restored.setSelectionRange === 'function') {
            restored.setSelectionRange(selStart, selStart);
          }
        }
      } catch (_) {}
    }
  }

  function rerenderAnyContainer(containerEl) {
    if (mountedPersonalDesks.has(containerEl)) {
      renderPersonalDeskPanel(containerEl, mountedPersonalDesks.get(containerEl) || {});
    } else {
      renderIntoContainer(containerEl, mountedEntries.get(containerEl) || {});
    }
  }

  function refreshMountedContainers() {
    cancelPendingScheduledRefresh();
    Array.from(mountedEntries.entries()).forEach(([el, opts]) => {
      if (!isOwnedBizContainer(el, 'workbench')) {
        mountedEntries.delete(el);
        return;
      }
      renderIntoContainer(el, opts);
    });
    refreshAllPersonalDesks();
  }

  function readGeneratorParamsFromDom(containerEl, kind) {
    if (kind === 'rfc') {
      return {
        topic: containerEl.querySelector('[data-biz-field="rfc-topic"]')?.value ?? uiSession.rfcForm.topic,
        defaultPlan: containerEl.querySelector('[data-biz-field="rfc-default"]')?.value ?? uiSession.rfcForm.defaultPlan,
        deadlineHours: Number(containerEl.querySelector('[data-biz-field="rfc-sla"]')?.value || 18),
        channel: containerEl.querySelector('[data-biz-field="rfc-channel"]')?.value || 'infoflow',
      };
    }
    if (kind === 'spec') {
      return {
        feature: containerEl.querySelector('[data-biz-field="spec-feature"]')?.value ?? uiSession.specForm.feature,
        hasOutbound: Boolean(containerEl.querySelector('[data-biz-field="spec-outbound"]')?.checked),
        hasCronTz: Boolean(containerEl.querySelector('[data-biz-field="spec-tz"]')?.checked),
        hasLlm: Boolean(containerEl.querySelector('[data-biz-field="spec-llm"]')?.checked),
      };
    }
    return {
      scene: containerEl.querySelector('[data-biz-field="sg-scene"]')?.value || 'vendor',
      deadline: containerEl.querySelector('[data-biz-field="sg-deadline"]')?.value || 'this Friday, 17:30 SGT',
      partner: containerEl.querySelector('[data-biz-field="sg-partner"]')?.value ?? uiSession.sgForm.partner,
      points: containerEl.querySelector('[data-biz-field="sg-points"]')?.value ?? uiSession.sgForm.points,
    };
  }

  function bindContainerEventsOnce(containerEl) {
    if (containerEl.__dbizBound) return;
    containerEl.__dbizBound = true;

    const ownsSlot = () => !containerEl.dataset || !containerEl.dataset.mountOwner || containerEl.dataset.mountOwner === 'biz';

    // Isolate typing inside inputs/textareas so WASD/E/P/Space/1-9 never move player or hijack hotkeys
    containerEl.addEventListener('keydown', (ev) => {
      if (!ownsSlot()) return;
      const t = ev.target;
      if (!t || !t.tagName) return;
      const tag = String(t.tagName).toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        ev.stopPropagation();
        if (ev.key === 'Enter' && t.getAttribute('data-biz-field') === 'desk-todo-new') {
          ev.preventDefault();
          deskAddTodo(t.value);
        } else if (ev.key === 'Enter' && t.getAttribute('data-biz-field') === 'desk-week-add') {
          ev.preventDefault();
          const clean = String(t.value || '').trim().slice(0, 140);
          if (clean) {
            const ds = getDS();
            if (ds && typeof ds.appendTodayToWeeklyLog === 'function') ds.appendTodayToWeeklyLog(clean);
            else deskAddTodo(clean);
            uiSession.weeklyReportPreview = buildFridayWeeklyReport(getState());
            uiSession.deskNotice = `📅 已记入本周成果账本：「${clean}」`;
            AudioEngine.sfx('choice');
            rerenderAnyContainer(containerEl);
          }
        }
      }
    });

    containerEl.addEventListener('click', (ev) => {
      if (!ownsSlot()) return;
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-biz-act]') : null;
      if (!btn || !containerEl.contains(btn)) return;
      const act = btn.getAttribute('data-biz-act');

      if (act === 'todo-submode') {
        const m = btn.getAttribute('data-mode');
        uiSession.todoSubMode = (m === 'weekly' || m === 'handoff') ? m : 'daily';
        uiSession.deskNotice = '';
        AudioEngine.sfx('choice');
        rerenderAnyContainer(containerEl);
        return;
      }

      if (act === 'desk-handoff-buddy') {
        uiSession.handoffBuddyName = btn.getAttribute('data-buddy') || '';
        uiSession.deskNotice = '';
        AudioEngine.sfx('choice');
        rerenderAnyContainer(containerEl);
        return;
      }

      if (act === 'desk-handoff-copy') {
        const bInp = containerEl.querySelector('[data-biz-field="desk-handoff-buddy-inp"]');
        const wSel = containerEl.querySelector('[data-biz-field="desk-handoff-window"]');
        const nInp = containerEl.querySelector('[data-biz-field="desk-handoff-note"]');
        generateAndCopyHandoffCard({
          windowKey: wSel ? wSel.value : uiSession.handoffWindowKey,
          buddyName: (bInp && bInp.value.trim()) ? bInp.value.trim() : uiSession.handoffBuddyName,
          note: nInp ? nInp.value : uiSession.handoffNote,
        });
        return;
      }

      if (act === 'desk-weekly-format') {
        const fmt = btn.getAttribute('data-format') || 'plain';
        switchWeeklyReportFormat(fmt, { copy: true });
        return;
      }

      if (act === 'desk-weekly-report') {
        generateAndCopyWeeklyReport(uiSession.weeklyReportFormat);
        return;
      }

      if (act === 'desk-week-append') {
        const inp = containerEl.querySelector('[data-biz-field="desk-week-add"]');
        const clean = String(inp ? inp.value : '').trim().slice(0, 140);
        if (!clean) {
          AudioEngine.sfx('error');
          uiSession.deskNotice = '⚠️ 先写一句本周成果或顺手帮了谁，再点记入账本吧～';
          rerenderAnyContainer(containerEl);
          return;
        }
        const ds = getDS();
        if (ds && typeof ds.appendTodayToWeeklyLog === 'function') ds.appendTodayToWeeklyLog(clean);
        else deskAddTodo(clean);
        uiSession.weeklyReportPreview = buildFridayWeeklyReport(getState());
        uiSession.deskNotice = `📅 已记入本周成果账本：「${clean}」`;
        AudioEngine.sfx('choice');
        rerenderAnyContainer(containerEl);
        return;
      }

      if (act === 'desk-tab') {
        uiSession.deskTab = normalizeDeskTab(btn.getAttribute('data-dtab'));
        uiSession.deskNotice = '';
        AudioEngine.sfx('choice');
        rerenderAnyContainer(containerEl);
        return;
      }

      if (act === 'tz-preset') {
        const p = btn.getAttribute('data-preset');
        if (p === 'asia_eu') {
          Object.assign(uiSession.tzClock, { sgtHour: 16, sgtMinute: 30, includeLondon: true, includeUsWest: false });
        } else if (p === 'asia_us') {
          Object.assign(uiSession.tzClock, { sgtHour: 9, sgtMinute: 30, includeLondon: false, includeUsWest: true });
        } else if (p === 'lunch_hit') {
          Object.assign(uiSession.tzClock, { sgtHour: 12, sgtMinute: 30, includeLondon: true, includeUsWest: true });
        } else if (p === 'night_alert') {
          Object.assign(uiSession.tzClock, { sgtHour: 21, sgtMinute: 0, includeLondon: true, includeUsWest: true });
        }
        uiSession.deskNotice = '';
        AudioEngine.sfx('choice');
        rerenderAnyContainer(containerEl);
        return;
      }

      if (act === 'tz-pick-hour') {
        const hr = Math.max(0, Math.min(23, Number(btn.getAttribute('data-hour') ?? 16)));
        uiSession.tzClock.sgtHour = hr;
        uiSession.deskNotice = '';
        AudioEngine.sfx('click');
        rerenderAnyContainer(containerEl);
        return;
      }

      if (act === 'tz-copy-invite') {
        const tpInp = containerEl.querySelector('[data-biz-field="tz-topic"]') || containerEl.querySelector('[data-biz-field="mn-topic"]');
        if (tpInp && tpInp.value.trim()) uiSession.tzClock.topic = tpInp.value.trim();
        copyCrossTimezoneInvite();
        return;
      }

      if (act === 'tz-copy-minutes') {
        const tInp = containerEl.querySelector('[data-biz-field="mn-topic"]');
        const dInp = containerEl.querySelector('[data-biz-field="mn-decision"]');
        const oInp = containerEl.querySelector('[data-biz-field="mn-owner"]');
        generateAndCopyMeetingNoteCard({
          topic: tInp ? tInp.value : uiSession.meetingNote.topic,
          decision: dInp ? dInp.value : uiSession.meetingNote.decision,
          owner: oInp ? oInp.value : uiSession.meetingNote.owner,
        });
        return;
      }

      if (act === 'tz-jump-rfc') {
        const tpInp = containerEl.querySelector('[data-biz-field="tz-topic"]');
        if (tpInp && tpInp.value.trim()) {
          uiSession.tzClock.topic = tpInp.value.trim();
        }
        uiSession.rfcForm.topic = uiSession.tzClock.topic;
        uiSession.activeTab = 'generators';
        uiSession.genKind = 'rfc';
        const cardTxt = runGenerator('rfc', uiSession.rfcForm);
        safeCopyClipboard(cardTxt);
        const shieldMsg = '🛡️ 已为你取消熬夜会，一键生成【免开会拍板卡】并复制进剪贴板，直接发团队IM群就行！';
        uiSession.deskNotice = shieldMsg;
        uiSession.lastRewardNotice = shieldMsg;
        rerenderAnyContainer(containerEl);
        return;
      }

      if (act === 'desk-todo-add') {
        const inp = containerEl.querySelector('[data-biz-field="desk-todo-new"]');
        deskAddTodo(inp ? inp.value : '');
        return;
      }

      if (act === 'desk-todo-fill-sample') {
        fillSampleTodoTrio();
        return;
      }

      if (act === 'desk-todo-toggle') {
        deskToggleTodo(btn.getAttribute('data-id'));
        return;
      }

      if (act === 'desk-todo-del') {
        deskRemoveTodo(btn.getAttribute('data-id'));
        return;
      }

      if (act === 'desk-summary') {
        generateAndCopyDailySummary();
        return;
      }

      if (act === 'desk-history-copy') {
        copyDeskHistoryItem(btn.getAttribute('data-id'));
        return;
      }

      if (act === 'desk-history-clear') {
        clearSafeDeskHistory();
        return;
      }

      if (act === 'desk-mask-copy') {
        const rawInp = containerEl.querySelector('[data-biz-field="desk-mask-raw"]');
        if (rawInp) uiSession.deskMaskRaw = rawInp.value;
        const m = inspectSensitiveMaskStats(uiSession.deskMaskRaw);
        safeCopyClipboard(m.cleaned);
        recordDeskHistoryEntry({ kind: 'privacy_mask', icon: '🧹', label: '隐私打码文本', title: `已挡住 ${m.totalHits} 处（${m.compactHint}）`, content: m.cleaned });
        notifyDailyProgress('biz_tool');
        AudioEngine.sfx('coin');
        uiSession.deskNotice = `🧹 已帮你挡住 ${m.totalHits} 处敏感信息（${m.compactHint}）并复制进剪贴板，放心发群！`;
        logMsg(uiSession.deskNotice);
        rerenderAnyContainer(containerEl);
        return;
      }

      if (act === 'desk-reply-preset') {
        const pk = btn.getAttribute('data-preset');
        const pr = BILINGUAL_REPLY_PRESETS[pk];
        if (pr) {
          uiSession.deskReplyPreset = pr.key;
          uiSession.deskReplyDraft = pr.draft;
          uiSession.deskNotice = '';
          AudioEngine.sfx('choice');
          rerenderAnyContainer(containerEl);
        }
        return;
      }

      if (act === 'desk-reply-polish') {
        const dr = containerEl.querySelector('[data-biz-field="desk-reply-draft"]');
        if (dr) uiSession.deskReplyDraft = dr.value;
        const det = classifyBilingualReplyScene(uiSession.deskReplyDraft);
        uiSession.deskReplyPreset = det.sceneKey;
        const pol = polishBilingualReply(uiSession.deskReplyDraft, uiSession.deskReplyPreset);
        recordDeskHistoryEntry({ kind: 'bilingual_reply', icon: '🌏', label: `双语回话(${pol.sceneLabel})`, title: String(uiSession.deskReplyDraft || '中英双语回话').slice(0, 40), content: `【中文】${pol.zh}\n【EN】${pol.en}` });
        notifyDailyProgress('biz_tool');
        AudioEngine.sfx('sparkle');
        uiSession.deskNotice = `🌏 已识别为「${pol.sceneLabel}」并润色好中英双语回复（已自动存入最近记录）！`;
        rerenderAnyContainer(containerEl);
        return;
      }

      if (act === 'desk-copy-zh' || act === 'desk-copy-en') {
        const dr = containerEl.querySelector('[data-biz-field="desk-reply-draft"]');
        if (dr) uiSession.deskReplyDraft = dr.value;
        const pol = polishBilingualReply(uiSession.deskReplyDraft, uiSession.deskReplyPreset);
        const isZh = act === 'desk-copy-zh';
        const chosenTxt = isZh ? pol.zh : pol.en;
        safeCopyClipboard(chosenTxt);
        recordDeskHistoryEntry({ kind: 'bilingual_reply', icon: '🌏', label: isZh ? '高情商中文回话' : '自然新加坡英文回话', title: String(uiSession.deskReplyDraft || '双语回话').slice(0, 40), content: chosenTxt });
        notifyDailyProgress('biz_tool');
        AudioEngine.sfx('choice');
        uiSession.deskNotice = isZh
          ? '📋 得体中文回复已复制，直接粘贴回团队IM消息吧！'
          : '📋 自然新加坡英文回复已复制，直接粘贴回邮件或群聊吧！';
        logMsg(uiSession.deskNotice);
        rerenderAnyContainer(containerEl);
        return;
      }

      if (act === 'infoflow-status') {
        setWorkbenchInfoflowStatus(btn.getAttribute('data-status') || 'focus');
        return;
      }

      if (act === 'avatar-randomize') {
        randomizeWorkbenchAvatarSpecies();
        return;
      }

      if (act === 'pizza-role-switch') {
        switchWorkbenchPizzaRole(btn.getAttribute('data-role') || '');
        return;
      }

      if (act === 'open-wardrobe') {
        openInstantWardrobeOverlay();
        return;
      }

      if (act === 'goto-map') {
        routeWorkbenchMapTarget(btn.getAttribute('data-map') || 'workshop');
        return;
      }

      if (act === 'share-merchant-prompt') {
        shareAiWorkflowToMerchant({ promptId: btn.getAttribute('data-id') });
        return;
      }

      if (act === 'open-skill-upload-modal') {
        openSkillUploadModal();
        return;
      }

      if (act === 'share-merchant-workflow') {
        const src = btn.getAttribute('data-source') || '';
        const isPromptsTab = src === 'prompts-tab' || Boolean(containerEl.querySelector('[data-biz-field="new-p-title"]'));
        const roleEl = containerEl.querySelector(isPromptsTab ? '[data-biz-field="new-p-role"]' : '[data-biz-field="desk-tpl-role"]');
        const mapEl = containerEl.querySelector('[data-biz-field="new-p-garden-map"]');
        const titleEl = containerEl.querySelector(isPromptsTab ? '[data-biz-field="new-p-title"]' : '[data-biz-field="desk-tpl-title"]');
        const bodyEl = containerEl.querySelector(isPromptsTab ? '[data-biz-field="new-p-body"]' : '[data-biz-field="desk-tpl-body"]');
        const res = shareAiWorkflowToMerchant({
          roleId: roleEl ? roleEl.value : '',
          roleZone: roleEl ? roleEl.value : '',
          gardenMap: mapEl ? mapEl.value : '',
          title: titleEl ? titleEl.value : '',
          desc: bodyEl ? bodyEl.value : '',
        });
        if (res && res.ok) {
          if (titleEl) titleEl.value = '';
          if (bodyEl) bodyEl.value = '';
        }
        return;
      }

      if (act === 'prompt-star') {
        toggleStarPrompt(btn.getAttribute('data-id'));
        return;
      }

      if (act === 'desk-tpl-save') {
        const role = containerEl.querySelector('[data-biz-field="desk-tpl-role"]')?.value || 'Product Builder';
        const title = containerEl.querySelector('[data-biz-field="desk-tpl-title"]')?.value || '';
        const body = containerEl.querySelector('[data-biz-field="desk-tpl-body"]')?.value || '';
        savePersonalTemplate({ role, title, body });
        return;
      }

      if (act === 'desk-seat-toggle') {
        const ds = getDS();
        const st = getState();
        if (st && st.seatedAtDesk) {
          if (ds && typeof ds.standFromMyDesk === 'function') ds.standFromMyDesk();
          else st.seatedAtDesk = false;
          uiSession.deskNotice = '🚶 起身活动筋骨啦，去喝口水逛逛花园吧～';
        } else {
          if (ds && typeof ds.sitAtMyDesk === 'function') ds.sitAtMyDesk();
          else if (st) st.seatedAtDesk = true;
          uiSession.deskNotice = `🪑 已稳稳坐回专属工位 ${(st && st.deskCode) || 'D-08'}！`;
        }
        AudioEngine.sfx('choice');
        rerenderAnyContainer(containerEl);
        return;
      }

      if (act === 'desk-decoy-toggle') {
        const ds = getDS();
        const st = getState();
        if (st && st.astral) {
          if (ds && typeof ds.endAstral === 'function') ds.endAstral({ returnToDecoy: false });
          else st.astral = false;
          uiSession.deskNotice = '✨ 已收回工位假替身，真身坐回转椅啦！';
          AudioEngine.sfx('choice');
        } else if (ds && typeof ds.useDecoyPotion === 'function') {
          const res = ds.useDecoyPotion({ snapToDesk: true, pose: '对着电脑专心敲键盘' });
          uiSession.deskNotice = (res && res.ok)
            ? '🧪 咕嘟一口！假替身正替你在工位敲键盘，真身隐身溜达去吧！'
            : '⚠️ 兜里的摸鱼替身药水用完啦，去茶水间或东门基地游走商人那儿换一瓶吧！';
          AudioEngine.sfx(res && res.ok ? 'astral' : 'error');
        }
        rerenderAnyContainer(containerEl);
        return;
      }

      if (act === 'desk-status-preset') {
        const pk = btn.getAttribute('data-preset') || 'coding';
        if (STATUS_SIGN_PRESETS[pk]) {
          uiSession.statusSignKey = pk;
          uiSession.deskNotice = '';
          AudioEngine.sfx('choice');
          rerenderAnyContainer(containerEl);
        }
        return;
      }

      if (act === 'desk-status-copy') {
        const noteInp = containerEl.querySelector('[data-biz-field="desk-status-note"]');
        if (noteInp) uiSession.statusSignNote = noteInp.value;
        generateAndCopyStatusSignature(uiSession.statusSignKey, uiSession.statusSignNote);
        return;
      }

      if (act === 'switch-tab') {
        uiSession.activeTab = btn.getAttribute('data-tab') || 'generators';
        uiSession.lastRewardNotice = '';
        AudioEngine.sfx('choice');
        renderIntoContainer(containerEl, mountedEntries.get(containerEl) || {});
        return;
      }

      if (act === 'gen-switch') {
        uiSession.genKind = btn.getAttribute('data-kind') || 'rfc';
        AudioEngine.sfx('choice');
        renderIntoContainer(containerEl, mountedEntries.get(containerEl) || {});
        return;
      }

      if (act === 'jump-gen') {
        uiSession.activeTab = 'generators';
        uiSession.genKind = btn.getAttribute('data-kind') || 'rfc';
        AudioEngine.sfx('choice');
        renderIntoContainer(containerEl, mountedEntries.get(containerEl) || {});
        return;
      }

      if (act === 'gen-run') {
        const kind = btn.getAttribute('data-kind') || uiSession.genKind;
        const params = readGeneratorParamsFromDom(containerEl, kind);
        runGenerator(kind, params);
        return;
      }

      if (act === 'copy-gen-out') {
        const outEl = containerEl.querySelector('[data-biz-role="gen-output-box"]');
        const txt = outEl ? outEl.value : (getState()?.genOut || '');
        safeCopyClipboard(txt);
        AudioEngine.sfx('choice');
        uiSession.lastRewardNotice = '📋 已经复制到剪贴板啦！直接去团队IM（InfoFlow）或邮箱粘贴发送就行！';
        logMsg(uiSession.lastRewardNotice);
        renderIntoContainer(containerEl, mountedEntries.get(containerEl) || {});
        return;
      }

      if (act === 'prompt-role') {
        const st = getState();
        if (st) st.promptRoleFilter = btn.getAttribute('data-role') || 'ALL';
        AudioEngine.sfx('choice');
        renderIntoContainer(containerEl, mountedEntries.get(containerEl) || {});
        return;
      }

      if (act === 'prompt-copy') {
        copyPromptById(btn.getAttribute('data-id'));
        return;
      }

      if (act === 'prompt-publish') {
        const role = containerEl.querySelector('[data-biz-field="new-p-role"]')?.value || 'prodbuilder';
        const gardenMap = containerEl.querySelector('[data-biz-field="new-p-garden-map"]')?.value || '';
        const title = containerEl.querySelector('[data-biz-field="new-p-title"]')?.value || '';
        const body = containerEl.querySelector('[data-biz-field="new-p-body"]')?.value || '';
        publishNewPrompt({ role, roleZone: role, gardenMap, title, body });
        return;
      }

      if (act === 'dilemma-role') {
        uiSession.dilemmaRole = btn.getAttribute('data-role') || 'ALL';
        AudioEngine.sfx('choice');
        renderIntoContainer(containerEl, mountedEntries.get(containerEl) || {});
        return;
      }

      if (act === 'dilemma-pick') {
        const did = btn.getAttribute('data-id');
        const idx = Number(btn.getAttribute('data-idx') || 0);
        pickDilemmaOption(did, idx);
        return;
      }

      if (act === 'challenge-done') {
        const cid = btn.getAttribute('data-id');
        const ans = containerEl.querySelector(`[data-biz-field="ch-ans-${cid}"]`)?.value || '';
        completeRoleChallenge(cid, ans);
        return;
      }

      if (act === 'bounty-solve') {
        const bid = btn.getAttribute('data-id');
        const rep = containerEl.querySelector(`[data-biz-field="bo-reply-${bid}"]`)?.value || '';
        solveCrossBounty(bid, rep);
        return;
      }

      if (act === 'bounty-publish') {
        const targetRole = containerEl.querySelector('[data-biz-field="bo-target-role"]')?.value || '懂行的同事';
        const title = containerEl.querySelector('[data-biz-field="bo-new-title"]')?.value || '';
        const reward = Number(containerEl.querySelector('[data-biz-field="bo-new-pts"]')?.value || 30);
        publishCrossBounty({ targetRole, title, reward });
        return;
      }

      if (act === 'focus-toggle') {
        toggleFocusTimer();
        return;
      }

      if (act === 'focus-reset') {
        resetFocusTimer(Number(btn.getAttribute('data-mins') || 25));
        return;
      }

      if (act === 'audio-toggle') {
        AudioEngine.toggle();
        renderIntoContainer(containerEl, mountedEntries.get(containerEl) || {});
        return;
      }

      if (act === 'audio-preview') {
        const sc = btn.getAttribute('data-scene') || 'studio';
        if (!AudioEngine.isOn()) AudioEngine.start(sc);
        else AudioEngine.setScene(sc);
        const prof = SOUND_PROFILES[sc] || SOUND_PROFILES.studio;
        uiSession.lastRewardNotice = `🎵 正在试听：【${prof.nameZh}】`;
        renderIntoContainer(containerEl, mountedEntries.get(containerEl) || {});
      }
    });

    containerEl.addEventListener('input', (ev) => {
      if (!ownsSlot()) return;
      const el = ev.target;
      if (!el || !el.getAttribute) return;
      const field = el.getAttribute('data-biz-field');
      if (!field) return;

      if (field === 'prompt-search') {
        const st = getState();
        if (st) st.promptQuery = el.value;
        rerenderAnyContainer(containerEl);
        return;
      }
      if (field === 'desk-star-search') {
        uiSession.deskStarSearch = el.value;
        rerenderAnyContainer(containerEl);
        return;
      }
      if (field === 'desk-mask-raw') {
        uiSession.deskMaskRaw = el.value;
        const m = inspectSensitiveMaskStats(uiSession.deskMaskRaw);
        const cntEl = containerEl.querySelector('[data-biz-role="desk-mask-cnt"]');
        const detEl = containerEl.querySelector('[data-biz-role="desk-mask-detail"]');
        const outEl = containerEl.querySelector('[data-biz-role="desk-mask-out"]');
        if (cntEl) cntEl.textContent = String(m.totalHits);
        if (detEl) detEl.textContent = m.compactHint;
        if (outEl) outEl.value = m.cleaned;
        return;
      }
      if (field === 'desk-reply-draft') {
        uiSession.deskReplyDraft = el.value;
        const det = classifyBilingualReplyScene(uiSession.deskReplyDraft);
        uiSession.deskReplyPreset = det.sceneKey;
        const pol = polishBilingualReply(uiSession.deskReplyDraft, uiSession.deskReplyPreset);
        const zhEl = containerEl.querySelector('[data-biz-role="desk-reply-zh"]');
        const enEl = containerEl.querySelector('[data-biz-role="desk-reply-en"]');
        const tagEl = containerEl.querySelector('[data-biz-role="desk-reply-scene-tag"]');
        if (zhEl) zhEl.textContent = pol.zh;
        if (enEl) enEl.textContent = pol.en;
        if (tagEl) tagEl.textContent = `· ${pol.sceneLabel}`;
        containerEl.querySelectorAll('[data-biz-act="desk-reply-preset"]').forEach(btnEl => {
          btnEl.classList.toggle('active', btnEl.getAttribute('data-preset') === pol.sceneKey);
        });
        return;
      }
      if (field === 'audio-vol') {
        AudioEngine.setVolume(Number(el.value) / 100);
        return;
      }
      if (field === 'tz-topic') {
        uiSession.tzClock.topic = el.value;
        const evRes = evaluateCrossTimezoneSlot(uiSession.tzClock);
        const invBox = containerEl.querySelector('[data-biz-role="tz-invite-box"]');
        if (invBox) invBox.value = evRes.inviteText;
        return;
      }
      if (field === 'mn-topic' || field === 'mn-decision' || field === 'mn-owner') {
        if (field === 'mn-topic') uiSession.meetingNote.topic = el.value;
        else if (field === 'mn-decision') uiSession.meetingNote.decision = el.value;
        else uiSession.meetingNote.owner = el.value;
        const builtMn = buildShortMeetingNoteCard(uiSession.meetingNote);
        const mnBox = containerEl.querySelector('[data-biz-role="mn-output-box"]');
        if (mnBox) mnBox.value = builtMn.fullText;
        return;
      }
      if (field === 'desk-status-note') {
        uiSession.statusSignNote = el.value;
        const curSig = buildStatusSignature(uiSession.statusSignKey, uiSession.statusSignNote);
        const outEl = containerEl.querySelector('[data-biz-role="desk-status-out"]');
        if (outEl) outEl.textContent = curSig.fullText;
        return;
      }
      if (field === 'desk-handoff-buddy-inp') {
        uiSession.handoffBuddyName = el.value;
        const built = buildHandoffCard();
        const box = containerEl.querySelector('[data-biz-role="desk-handoff-box"]');
        if (box) box.value = built.cardText;
        return;
      }
      if (field === 'desk-handoff-note') {
        uiSession.handoffNote = el.value;
        const built = buildHandoffCard();
        const box = containerEl.querySelector('[data-biz-role="desk-handoff-box"]');
        if (box) box.value = built.cardText;
        return;
      }
      if (field === 'rfc-topic') uiSession.rfcForm.topic = el.value;
      else if (field === 'rfc-default') uiSession.rfcForm.defaultPlan = el.value;
      else if (field === 'spec-feature') uiSession.specForm.feature = el.value;
      else if (field === 'sg-partner') uiSession.sgForm.partner = el.value;
      else if (field === 'sg-points') uiSession.sgForm.points = el.value;
    });

    containerEl.addEventListener('change', (ev) => {
      if (!ownsSlot()) return;
      const el = ev.target;
      if (!el || !el.getAttribute) return;
      const field = el.getAttribute('data-biz-field');
      if (!field) return;
      if (field === 'desk-handoff-window') {
        uiSession.handoffWindowKey = el.value || 'tomorrow_1d';
        rerenderAnyContainer(containerEl);
        return;
      }
      if (field === 'tz-inc-lon') {
        uiSession.tzClock.includeLondon = Boolean(el.checked);
        rerenderAnyContainer(containerEl);
        return;
      }
      if (field === 'tz-inc-usw') {
        uiSession.tzClock.includeUsWest = Boolean(el.checked);
        rerenderAnyContainer(containerEl);
        return;
      }
      if (field === 'tz-weekday') {
        uiSession.tzClock.weekday = el.value || '周四';
        rerenderAnyContainer(containerEl);
        return;
      }
      if (field === 'tz-min') {
        uiSession.tzClock.sgtMinute = Number(el.value) === 30 ? 30 : 0;
        rerenderAnyContainer(containerEl);
        return;
      }
      if (field === 'tz-dur') {
        uiSession.tzClock.durationMins = Number(el.value) || 25;
        rerenderAnyContainer(containerEl);
        return;
      }
      if (field === 'rfc-sla') uiSession.rfcForm.deadlineHours = Number(el.value) || 18;
      else if (field === 'rfc-channel') uiSession.rfcForm.channel = el.value;
      else if (field === 'spec-outbound') uiSession.specForm.hasOutbound = Boolean(el.checked);
      else if (field === 'spec-tz') uiSession.specForm.hasCronTz = Boolean(el.checked);
      else if (field === 'spec-llm') uiSession.specForm.hasLlm = Boolean(el.checked);
      else if (field === 'sg-scene') {
        uiSession.sgForm.scene = el.value;
        if (el.value === 'vendor') uiSession.sgForm.partner = 'Global HR Partner 签证人事对接组';
        else if (el.value === 'vendor_ir21') uiSession.sgForm.partner = 'Adecco 新加坡算薪与税务组';
        else if (el.value === 'fwa') uiSession.sgForm.partner = '北京与新加坡跨国协作小组';
        else if (el.value === 'gtm') uiSession.sgForm.partner = '东南亚客户合作团队';
        renderIntoContainer(containerEl, mountedEntries.get(containerEl) || {});
      } else if (field === 'sg-deadline') {
        uiSession.sgForm.deadline = el.value;
      }
    });
  }

  function openBuildingDialogue(buildingId, padIdx) {
    const ds = getDS();
    const bMeta = (ds && ds.BUILDINGS && ds.BUILDINGS[buildingId]) || {
      id: buildingId || 'ai_distiller',
      name: '干活省事小工坊',
      icon: '⚡',
      sprite: 'prop_alchemist',
    };
    const mapped = mapToolOrBuildingToTab(bMeta.id);
    const zMeta = getActiveSkillGardenZoneMeta();
    const speakerTitle = bMeta.id === 'skill_plot'
      ? `🌾 ${zMeta.zoneTag}${typeof padIdx === 'number' ? ` · 田块 P-${String(padIdx + 1).padStart(2, '0')}` : ''}`
      : `${bMeta.icon} ${bMeta.name}${typeof padIdx === 'number' ? `（${padIdx + 1}号石台）` : ''}`;
    if (global.OasisDialogue && typeof global.OasisDialogue.open === 'function') {
      AudioEngine.sfx('dialogue_open');
      global.OasisDialogue.open({
        speaker: speakerTitle,
        portrait: 'sprites/portrait_artisan.webp',
        lines: [
          bMeta.id === 'skill_plot'
            ? `🔒 当前为全站匿名 Skill 田园【${zMeta.zoneTag}】，按角色与四国主题归档，上传自动跨 12 区防抄袭核验！`
            : '炉火正旺！直接用下方专属省事小工具一键出稿，顺手赚 ✨积分！',
        ],
        mountCallback(panelEl) {
          renderIntoContainer(panelEl, {
            buildingId: bMeta.id,
            padIdx,
            compact: true,
            lockSingleTab: mapped.tab,
            lockSingleTool: true,
            lockedGenKind: mapped.genKind,
          });
        },
      });
      return true;
    }
    return false;
  }

  function openWorkbenchDialogue(initialTab = 'generators') {
    if (global.OasisDialogue && typeof global.OasisDialogue.open === 'function') {
      AudioEngine.sfx('dialogue_open');
      global.OasisDialogue.open({
        speaker: '🛠️ 干活省事小帮手',
        portrait: 'sprites/portrait_artisan.webp',
        lines: [
          '填一句手头正忙的事，一键生成拍板卡、提测单或双语信！',
        ],
        mountCallback(panelEl) {
          renderIntoContainer(panelEl, { initialTab, compact: true });
        },
      });
      return true;
    }
    return false;
  }

  // --------------------------------------------------------------------------
  // 6. AUTOMATIC PUB/SUB BINDING WITH `window.DioramaState`
  // --------------------------------------------------------------------------
  function bindDioramaStateBus() {
    const ds = getDS();
    if (!ds || typeof ds.on !== 'function') return;

    ds.on('map:changed', (payload) => {
      if (payload && payload.toMap) {
        AudioEngine.setScene(payload.toMap);
      }
      pruneAndRefreshContainers();
    });

    ds.on('tree:modeChanged', () => {
      const st = getState();
      if (AudioEngine.isOn() && st && st.currentMap === 'sanctuary') {
        AudioEngine.sfx('water');
      }
    });

    ds.on('focus:tick', ({ sec }) => {
      [mountedEntries, mountedPersonalDesks].forEach(mapRef => {
        Array.from(mapRef.keys()).forEach(el => {
          if (!isOwnedBizContainer(el)) {
            mapRef.delete(el);
            return;
          }
          const clk = el.querySelector('[data-biz-role="focus-clock"]');
          if (clk) clk.textContent = formatMmSs(sec);
        });
      });
    });

    ds.on('focus:completed', () => {
      AudioEngine.sfx('pomodoro_done');
      floatRewardText('🍅 25分钟专注完成 +45✨ +1💧!', '#6ee7b7');
      refreshMountedContainers();
    });

    ds.on('astral:started', () => {
      AudioEngine.sfx('astral');
    });

    ds.on('wardrobe:changed', () => {
      AudioEngine.sfx('dress');
    });

    ds.on('wardrobe:unlocked', () => {
      AudioEngine.sfx('unlock');
    });

    ds.on('wardrobe:snapshot', () => {
      AudioEngine.sfx('snapshot');
    });

    ds.on('wardrobe:gachaUnlocked', () => {
      AudioEngine.sfx('gacha');
    });

    ds.on('desk:weeklyLogUpdated', () => {
      pruneAndRefreshContainers();
    });

    ds.on('desk:historyChanged', () => {
      pruneAndRefreshContainers();
    });

    ds.on('tour:step', () => {
      AudioEngine.sfx('tour');
    });

    ds.on('neighbor:honorClaimed', () => {
      AudioEngine.sfx('honor');
    });

    ds.on('neighbor:honorGiftClaimed', () => {
      AudioEngine.sfx('honor');
    });

    ds.on('wardrobe:luckyColorEquipped', () => {
      AudioEngine.sfx('sparkle');
    });

    ds.on('wardrobe:deptOutfitEquipped', () => {
      AudioEngine.sfx('dress');
    });

    ['audio:muteChanged', 'audio:muted', 'audio:muteToggled', 'audio:mutedChanged'].forEach(evName => {
      ds.on(evName, () => {
        if (AudioEngine.isMuted()) AudioEngine.stop();
        pruneAndRefreshContainers();
      });
    });

    ds.on('garden:blessingPinned', () => {
      AudioEngine.sfx('friend');
    });

    ds.on('friend:added', () => {
      AudioEngine.sfx('friend');
    });

    ds.on('friend:teaGifted', () => {
      AudioEngine.sfx('tea');
    });

    ds.on('friend:toastClink', () => {
      AudioEngine.sfx('clink');
    });

    ds.on('wardrobe:commissionCleared', () => {
      AudioEngine.sfx('achievement');
    });

    ds.on('lighthouse:echoDrawn', () => {
      AudioEngine.sfx('shell');
    });

    ds.on('lighthouse:echoShellDrawn', () => {
      AudioEngine.sfx('shell');
    });

    ds.on('lighthouse:echoShellClaimed', () => {
      AudioEngine.sfx('shell');
    });

    ds.on('neighbor:deptChanged', () => {
      AudioEngine.sfx('bridge');
    });

    ds.on('achievement:unlocked', () => {
      AudioEngine.sfx('achievement');
    });

    ds.on('voucher:redeemed', () => {
      AudioEngine.sfx('voucher');
    });

    [
      'infoflow:statusChanged',
      'presence:changed',
      'player:infoflowChanged',
      'pizza:roleChanged',
      'role:changed',
      'pizza:levelChanged',
      'tier:changed',
      'avatar:speciesChanged',
      'player:avatarChanged',
      'ai:workflowUploaded',
      'merchant:workflowUploaded',
    ].forEach(evName => {
      ds.on(evName, () => {
        pruneAndRefreshContainers();
      });
    });

    ['daily:midnightRollover', 'day:rollover', 'daily:reset', 'date:changed', 'midnight:rollover'].forEach(evName => {
      ds.on(evName, (payload) => {
        const nextKey = isPlainObj(payload) && typeof payload.dateKey === 'string' ? payload.dateKey : '';
        checkMidnightRollover({ dateKey: nextKey, forceReset: true, refreshUi: true });
      });
    });

    ds.on('state:reset', () => {
      resetRuntimeGuards();
      if (AudioEngine.isMuted()) AudioEngine.stop();
      refreshMountedContainers();
    });

    ds.on('save:imported', () => {
      if (AudioEngine.isMuted()) AudioEngine.stop();
      else AudioEngine.sfx('unlock');
      refreshMountedContainers();
    });
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkMidnightRollover({ refreshUi: true });
      }
    });
  }

  if (getDS()) {
    bindDioramaStateBus();
  } else if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', bindDioramaStateBus, { once: true });
  }

  // --------------------------------------------------------------------------
  // 7. PUBLIC EXPORT (`window.DioramaBiz` + Safe Backward-Compat Bridges)
  // --------------------------------------------------------------------------
  const DioramaBiz = {
    VERSION: '20.0.0-pizza-workbench',
    version: '20.0.0-pizza-workbench',
    ROLE_DILEMMAS,
    SOUND_PROFILES,
    NEIGHBOR_DEPT_PROMPTS,
    NEIGHBOR_DEPT_RECIPES,
    BILINGUAL_REPLY_PRESETS,
    BILINGUAL_REPLY_SCENES: Object.values(BILINGUAL_REPLY_PRESETS),
    STATUS_SIGN_PRESETS,
    HANDOFF_AWAY_WINDOWS,
    SAMPLE_TRIO_TODOS,
    ENTERPRISE_MASK_CATEGORIES,
    INFOFLOW_STATUS_SPECS,
    AVATAR_SPECIES_FALLBACK,
    PIZZA_ROLE_SPECS,
    DEFAULT_PIZZA_WORKFLOWS,

    // 1) Pure Deliverable Generators & Privacy Scanner
    buildAsyncDecisionCard,
    scanPrivacyRisks,
    buildSpecAndEdgeCases,
    buildSgBilingualEmail,
    runGenerator,
    copyText: safeCopyClipboard,
    getClipboardDiagnostics,
    getLastCopiedText: () => lastCopiedBuffer,
    checkMidnightRollover,
    handleMidnightRollover: checkMidnightRollover,
    getMemoryDiagnostics,
    pruneAndRefreshContainers,

    // 1.2) Four-Color Presence, Oasis Tier Badge, Cute Avatar Species, Wandering Merchant Sync & Safe Map Router
    getActiveInfoflowSpec,
    setInfoflowStatus: setWorkbenchInfoflowStatus,
    getOasisTierProgress: getSafeOasisTierProgress,
    getAvatarSpeciesInfo: getSafeAvatarSpeciesInfo,
    randomizeAvatarSpecies: randomizeWorkbenchAvatarSpecies,
    getActivePizzaRoleSpec,
    switchPizzaRole: switchWorkbenchPizzaRole,
    shareAiWorkflowToMerchant,
    uploadAiWorkflowFromDesk: shareAiWorkflowToMerchant,
    uploadSkillToGardenZone,
    openSkillUploadModal,
    getActiveSkillGardenZoneMeta,
    getSkillGardenRecipes,
    collectAllCrossZoneSkills,
    openInstantWardrobeOverlay,
    routeMapTarget: routeWorkbenchMapTarget,

    // 1.5) Clean 3-Card D-08 Personal Desk, 15m Meeting Note, Sample Trio, Handoff, Status Sign, History & Clock
    renderPersonalDesk: renderPersonalDeskPanel,
    renderPersonalDeskPanel,
    addDeskTodo: deskAddTodo,
    fillSampleTodoTrio,
    applyTodoSampleTrio: fillSampleTodoTrio,
    toggleDeskTodo: deskToggleTodo,
    deleteDeskTodo: deskRemoveTodo,
    removeDeskTodo: deskRemoveTodo,
    buildDailySummaryText,
    generateDailySummary: generateAndCopyDailySummary,
    getWeeklyLedger: getSafeWeeklyLedger,
    buildFridayWeeklyReport,
    switchWeeklyReportFormat,
    generateWeeklyReport: generateAndCopyWeeklyReport,
    getHandoffBuddyChips,
    buildHandoffCard,
    generateHandoffCard: generateAndCopyHandoffCard,
    buildShortMeetingNoteCard,
    generateMeetingNoteCard: generateAndCopyMeetingNoteCard,
    isAudioMuted: () => AudioEngine.isMuted(),
    getDeskHistory: getSafeDeskHistory,
    pushDeskHistory: recordDeskHistoryEntry,
    clearDeskHistory: clearSafeDeskHistory,
    copyDeskHistoryItem,
    buildStatusSignature,
    generateStatusSignature: generateAndCopyStatusSignature,
    inspectSensitiveMaskStats,
    auditEnterpriseMask15,
    verifyEnterpriseScrubber15: auditEnterpriseMask15,
    maskEnterpriseText: maskSensitiveText,
    maskSensitiveText,
    classifyBilingualReplyScene,
    polishBilingualReply,
    toggleStarPrompt,
    savePersonalTemplate,
    evaluateCrossTimezoneSlot,
    copyCrossTimezoneInvite,
    renderWorldClockPanel: (containerEl, opts) => renderIntoContainer(containerEl, Object.assign({ initialTab: 'tz_clock', compact: true }, opts || {})),
    getNeighborDeptRecipes,
    copyNeighborRecipe: stealNeighborPrompt,

    // 2) Prompts, Dilemmas, Challenges & Cross-Dept Bounties
    copyPrompt: copyPromptById,
    publishPrompt: publishNewPrompt,
    pickDilemma: pickDilemmaOption,
    completeChallenge: completeRoleChallenge,
    solveBounty: solveCrossBounty,
    publishBounty: publishCrossBounty,
    stealNeighborPrompt,

    // 3) Procedural Web Audio & 25-Min Pomodoro Focus
    audio: AudioEngine,
    toggleSound: () => AudioEngine.toggle(),
    toggleAudio: () => AudioEngine.toggle(),
    setSound: (on, sceneId) => (on ? AudioEngine.start(sceneId) : AudioEngine.stop()),
    isSoundOn: () => AudioEngine.isOn(),
    setSceneAudio: (mapId) => AudioEngine.setScene(mapId),
    onMapChanged: (toMap) => AudioEngine.setScene(toMap),
    sfx: (kind) => AudioEngine.sfx(kind),
    playSfx: (kind) => AudioEngine.sfx(kind),
    toggleFocus: toggleFocusTimer,
    toggleFocusTimer,
    resetFocus: resetFocusTimer,

    // 4) Single-Focus Building Tool Mounts & RPG Dialogue Crystal Window Mounts
    renderBuildingToolPanel: (containerEl, toolKind, extraOpts) => {
      const baseOpts = isPlainObj(extraOpts) ? extraOpts : {};
      const mapped = mapToolOrBuildingToTab(toolKind || baseOpts.buildingId || 'rfc');
      const lockSingle = baseOpts.lockSingleTab === false ? '' : (baseOpts.lockSingleTab || mapped.tab);
      const opts = Object.assign({ toolKind: toolKind || 'rfc', compact: true }, baseOpts, {
        ...(lockSingle ? {
          lockSingleTab: lockSingle,
          lockSingleTool: baseOpts.lockSingleTool !== false,
          lockedGenKind: baseOpts.genKind || mapped.genKind,
        } : {}),
      });
      return renderIntoContainer(containerEl, opts);
    },
    renderWorkbench: (containerEl, opts) => renderIntoContainer(containerEl, opts || {}),
    renderPanel: (containerEl, opts) => renderIntoContainer(containerEl, opts || {}),
    renderHub: (containerEl, opts) => renderIntoContainer(containerEl, Object.assign({ compact: false }, opts || {})),
    renderForBuilding: (containerEl, buildingIdOrOpts, padIdx) => {
      const baseOpts = typeof buildingIdOrOpts === 'string'
        ? { buildingId: buildingIdOrOpts, padIdx, compact: true }
        : Object.assign({ compact: true }, buildingIdOrOpts || {});
      const mapped = mapToolOrBuildingToTab(baseOpts.toolKind || baseOpts.buildingId || 'ai_distiller');
      const lockSingle = baseOpts.lockSingleTab === false ? '' : (baseOpts.lockSingleTab || mapped.tab);
      const opts = Object.assign({}, baseOpts, {
        ...(lockSingle ? {
          lockSingleTab: lockSingle,
          lockSingleTool: baseOpts.lockSingleTool !== false,
          lockedGenKind: baseOpts.genKind || mapped.genKind,
        } : {}),
      });
      return renderIntoContainer(containerEl, opts);
    },
    renderGeneratorPanel: (containerEl, opts) => renderIntoContainer(containerEl, Object.assign({ initialTab: 'generators', compact: true }, opts || {})),
    renderPromptArsenal: (containerEl, opts) => renderIntoContainer(containerEl, Object.assign({ initialTab: 'prompts', compact: true }, opts || {})),
    renderRoleDilemmas: (containerEl, opts) => renderIntoContainer(containerEl, Object.assign({ initialTab: 'dilemmas', compact: true }, opts || {})),
    renderBountyBoard: (containerEl, opts) => renderIntoContainer(containerEl, Object.assign({ initialTab: 'bounties', compact: true }, opts || {})),
    renderAudioFocusPanel: (containerEl, opts) => renderIntoContainer(containerEl, Object.assign({ initialTab: 'audio_focus', compact: true }, opts || {})),

    // 5) Direct RPG Dialogue Openers
    openBuildingDialogue,
    openWorkbenchDialogue,
  };

  global.DioramaBiz = DioramaBiz;
  if (!global.OasisAudio) global.OasisAudio = AudioEngine;
  if (!global.OasisBizTools) global.OasisBizTools = DioramaBiz;
})(typeof window !== 'undefined' ? window : globalThis);
