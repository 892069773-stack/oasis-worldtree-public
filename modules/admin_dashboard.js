/**
 * 世界树 · 管理后台核心引擎 (v32.0 MVP)
 * 严格对齐《新潮号 · PC 端 v17.2》治理架构 + v32.0 MVP 评审升级规范：
 *   - 左侧深海蓝导航 (#0f1c36) + 永久隐私铁律框（「这里看不到…」）
 *   - 三角色权限矩阵：总监（全BU）| 部门负责人（本部门）| BP（氛围运营）
 *   - 不足 7 人强制触发斜纹遮罩「🌫️ 雾中」（严防熟人推断）
 *   - 组织氛围体检聚焦 3 维：风气 · 士气 · 心气（信心） + 匿名每日心情汇总条 + 全角色按月 MoM 历史趋势 SVG 图
 *   - 季度调研数据对照：仅 BP 可上传拆分，总监/负责人严格只读查看数据与摘要
 *   - BP 待办分流闭环：立即回应 + AI帮写 + 分配给负责人 + 催办 + 不回应归档与恢复
 *   - BP 全服部门公告推送、10✨≈¥1 星光兑换配置与「🎁 兑换码核销台」（零员工身份）、运营数据 Agent 与数字员工预览
 */
(function () {
  'use strict';

  const STORAGE_KEY_REPLIES = 'oasis_wt_v26_replies';
  const STORAGE_KEY_SURVEY = 'oasis_wt_v26_survey';
  const STORAGE_KEY_BP_STATE = 'oasis_wt_v26_bp_ops';
  const STORAGE_KEY_TRIAGE = 'oasis_wt_v30_triage';
  const STORAGE_KEY_ANNOUNCEMENTS = 'oasis_wt_v30_announcements';
  const STORAGE_KEY_ECONOMY = 'oasis_wt_v30_economy';
  const STORAGE_KEY_OPS_AGENT = 'oasis_wt_v30_ops_agent';
  const STORAGE_KEY_ADMIN_AUTH = 'oasis_admin_auth_v1';
  const STORAGE_KEY_LANG = 'oasis_lang';

  // -------------------------------------------------------------------------
  // 0.5 Trilingual (CN / EN / JA) I18N Bridge (wired to window.OasisI18n)
  // -------------------------------------------------------------------------
  const ADMIN_I18N_DICT = {
    pageTitle: {
      zh: '世界树 · 管理后台 | 绿洲工区组织氛围与 AI First 驾驶舱',
      en: 'World Tree · Admin Console | Oasis Org Climate & AI First Cockpit',
      ja: '世界樹 · 管理画面 | オアシス組織風土＆AI First コックピット'
    },
    brandTitle: { zh: '世界树 · 管理后台', en: 'World Tree · Admin', ja: '世界樹 · 管理画面' },
    brandVer: { zh: '绿洲工区 · 组织氛围治理', en: 'Oasis · Org Climate Console', ja: 'オアシス · 組織風土ガバナンス' },
    backEmployee: { zh: '< 回员工端 (绿洲世界树)', en: '< Back to Oasis App', ja: '< 社員画面へ戻る' },
    ironlawTitle: { zh: '这里看不到：', en: 'Never Visible Here:', ja: 'ここでは非表示：' },
    ironlawItems: {
      zh: ['· 谁写的、谁点了同感', '· 任何个人的状态和参与记录', '· 团队之间的横向排名', '· 不足 7 人强制显示“雾中”'],
      en: ['· Who posted or resonated', '· Any individual status or logs', '· Cross-team rankings', '· Fog Protected (<7) enforced'],
      ja: ['· 投稿者・共感者の特定情報', '· 個人の状態や参加履歴', '· チーム間の横並び順位', '· 7名未満は霧中保護を強制']
    },
    nav_overview: { zh: '📊 本周概览', en: '📊 Weekly Overview', ja: '📊 今週の概況' },
    nav_pending: { zh: '💬 待我回应', en: '💬 Pending Replies', ja: '💬 要返信キュー' },
    nav_issues: { zh: '🚩 本周问题', en: '🚩 Key Issues', ja: '🚩 今週の課題' },
    nav_replied: { zh: '🕒 我回过的', en: '🕒 My Replies', ja: '🕒 返信履歴' },
    nav_survey: { zh: '📊 季度调研数据', en: '📊 Quarterly Survey', ja: '📊 四半期調査' },
    bpGroupTitle: { zh: 'BP 专属', en: 'HRBP ONLY', ja: 'HRBP 専用' },
    nav_bp_ops: { zh: '🖥️ 运营中心', en: '🖥️ Ops Center', ja: '🖥️ 運営センター' },
    nav_bp_trends: { zh: '📈 历史趋势', en: '📈 Historical Trends', ja: '📈 推移トレンド' },
    nav_bp_announce: { zh: '📢 部门公告', en: '📢 Announcements', ja: '📢 全体お知らせ' },
    nav_bp_economy: { zh: '💰 经济与兑换', en: '💰 Starlight & Swag', ja: '💰 スターライト交換' },
    nav_bp_agent: { zh: '🤖 运营 Agent', en: '🤖 Ops Agent', ja: '🤖 運営エージェント' },
    role_director: { zh: '总监（全BU）', en: 'Director (All BU)', ja: 'ディレクター（全BU）' },
    role_dept_lead: { zh: '部门负责人（本部门）', en: 'Dept Lead (My Dept)', ja: '部門責任者（自部門）' },
    role_bp: { zh: 'BP（氛围运营）', en: 'HRBP (Ops)', ja: 'HRBP（運営）' },
    roleDesc_director: { zh: '全 BU 组织氛围与健康度总览', en: 'All-BU org climate & health overview', ja: '全BUの組織風土・健全性サマリー' },
    roleDesc_dept_lead: { zh: '本部门聚合心声与 5 日回应台', en: 'Dept-only voice clusters & 5-day SLA', ja: '自部門の集約ボイス＆5営業日返信' },
    roleDesc_bp: { zh: '私密回音匣 · 调研拆分 · 核销台', en: 'Private inbox · Survey · Roster & Swag', ja: '専用ポスト・調査・名簿同期・景品核銷' },
    teamScopeLabel: { zh: '看的团队：', en: 'Team Scope:', ja: '対象チーム：' },
    scopeTabOrg: { zh: '🏢 按组织', en: '🏢 By Org', ja: '🏢 組織別' },
    scopeTabMgr: { zh: '👤 按管理者', en: '👤 By Manager', ja: '👤 管理者別' },
    syncLive: { zh: '🔄 实时同步', en: '🔄 Live Sync', ja: '🔄 リアルタイム同期' },
    changePwdBtn: { zh: '⚙️ 修改密码', en: '⚙️ Password', ja: '⚙️ パスワード' },
    lockBtn: { zh: '🔒 锁定/切换账号', en: '🔒 Lock / Switch', ja: '🔒 ロック・切替' },
    gateTitle: { zh: '🔐 世界树 · 管理后台权限验证', en: '🔐 World Tree · Admin Access Gate', ja: '🔐 世界樹 · 管理画面アクセス認証' },
    gateSubtitle: {
      zh: '请选择你的管理视角并输入对应密码（后续接入团队IM SSO 自动鉴权）',
      en: 'Select your management role and enter its password (SSO integration coming next)',
      ja: '管理ロールを選択し、対応パスワードを入力してください（今後SSO自動認証に対応予定）'
    },
    gateStep1: { zh: '第一步：选择管理视角', en: 'Step 1: Choose Management Role', ja: 'ステップ1：管理ロールを選択' },
    gateStep2Prefix: { zh: '第二步：输入「', en: 'Step 2: Enter password for "', ja: 'ステップ2：「' },
    gateStep2Suffix: { zh: '」访问密码', en: '"', ja: '」のパスワードを入力' },
    gatePwdPlaceholder: { zh: '请输入对应视角访问密码，按回车提交…', en: 'Enter role password and press Enter…', ja: 'ロールパスワードを入力してEnter…' },
    gateSubmit: { zh: '🔓 验证进入管理后台', en: '🔓 Verify & Enter Console', ja: '🔓 認証して管理画面へ入る' },
    gateSubmitting: { zh: '⏳ 正在验证密码…', en: '⏳ Verifying…', ja: '⏳ 認証中…' },
    gateBackEmployee: { zh: '< 返回员工端（绿洲工区）', en: '< Back to Oasis App', ja: '< 社員画面へ戻る' },
    gatePrivacyPill: { zh: '🛡️ 零个人隐私追踪 · 不足 7 人强制雾中', en: '🛡️ Zero PII Tracking · Fog Protected (<7)', ja: '🛡️ 個人追跡ゼロ · 霧中保護（7名未満）' },
    gatePersonDeniedTitle: {
      zh: '🔒 管理后台已启用按人自动权限隔离',
      en: '🔒 Person-Based Admin Auto-Isolation Enabled',
      ja: '🔒 アカウント別の自動権限分離が有効です'
    },
    gatePersonDeniedSubtitle: {
      zh: '当前登录账号不在管理后台授权名单内（仅授权 HRBP 可访问，无需密码）',
      en: 'Your current account is not on the authorized HRBP list (HRBP-only, passwordless).',
      ja: '現在のログインアカウントは管理画面の許可リストに含まれていません（HRBP専用・パスワード不要）。'
    },
    gatePersonDeniedBody: {
      zh: '🛡️ 为严格守护匿名心声与私密回音匣边界，管理后台已取消「选角色 + 输密码」，升级为按登录账号自动识别权限。当前仅指定组织 HRBP 账号可直接进入，无需输入任何密码。',
      en: '🛡️ Password login has been retired in favor of automatic person-based isolation. Access is strictly limited to the designated HRBP account.',
      ja: '🛡️ 匿名ボイスと専用ポストの機密保護のため、パスワード認証を廃止しアカウント自動分離へ移行しました。指定HRBPのみアクセス可能です。'
    },
    personIsolationPill: {
      zh: '🛡️ 按账号自动权限隔离 · HRBP 专属视角',
      en: '🛡️ Auto Person-Isolated · HRBP Exclusive',
      ja: '🛡️ 自動アカウント分離 · HRBP専用視点'
    },
    fogBadge: { zh: '雾中保护 (<7人)', en: 'Fog Protected (<7)', ja: '霧中保護（7名未満）' },
    fogTitle: { zh: '🌫️ 雾中保护 (<7人) · 严防熟人推断', en: '🌫️ Fog Protected (<7) · Anti-Inference Shield', ja: '🌫️ 霧中保護（7名未満）・個人特定防止' },
    fogReassure: {
      zh: '✉️ 放心：成员定向写给负责人的建议仍照常匿名送达「待我回应」，仅统计面板读数隐藏',
      en: '✉️ Direct anonymous suggestions still reach "Pending Replies"; only aggregate metrics are hidden.',
      ja: '✉️ 責任者宛の匿名提案は通常通り届きます。統計数値のみ非表示となります。'
    },
    dim_ethos: { zh: '风气', en: 'Culture', ja: '風土' },
    dim_morale: { zh: '士气', en: 'Morale', ja: '士気' },
    dim_confidence: { zh: '心气（信心）', en: 'Confidence', ja: '信頼感' },
    kpiClimateHeading: {
      zh: '1. 组织氛围体检（风气 · 士气 · 心气）',
      en: '1. Org Climate Checkup (Culture · Morale · Confidence)',
      ja: '1. 組織風土チェック（風土 · 士気 · 信頼感）'
    },
    kpiClimateSub: {
      zh: '三维健康度由匿名互动与回应体感驱动（零个人考评关联 · 零终端时长监控）',
      en: 'Driven by anonymized interaction & reply helpfulness (Zero individual tracking)',
      ja: '匿名交流と返信満足度に基づく3次元指標（個人評価・稼働監視ゼロ）'
    },
    kpiPendingHeading: { zh: '💬 待你回应', en: '💬 Pending Replies', ja: '💬 要返信キュー' },
    kpiSlaPill: { zh: '5 工作日时限', en: '5-Workday SLA', ja: '5営業日SLA' },
    kpiAnswered: { zh: '答到了', en: 'Helpful', ja: '納得率' },
    kpiAvgReply: { zh: '平均回应', en: 'Avg Reply', ja: '平均返信' },
    kpiWorkdays: { zh: '工作日', en: 'd', ja: '営業日' },
    rosterCardTitle: {
      zh: '📤 BP 组织架构底表同步（上传 .xlsx 自动脱敏）',
      en: '📤 BP Org Roster Sync (Upload .xlsx · Auto De-ID)',
      ja: '📤 BP 組織名簿同期（.xlsx アップロード・自動匿名化）'
    },
    rosterCardDesc: {
      zh: '仅 HRBP 可见与操作 · 上传标准 7 列 .xlsx 底表（支持 config/org_roster_mock.xlsx 调试），服务端在临时沙箱解析并仅保留加盐 HMAC-SHA256 哈希与脱敏部门树，原始文件立即销毁、零明文 PII 落库。',
      en: 'HRBP only · Upload standard 7-column .xlsx roster (works with config/org_roster_mock.xlsx). Server hashes IDs/emails with salted HMAC-SHA256 in ephemeral storage, deletes raw file immediately, and stores ZERO plaintext PII.',
      ja: 'HRBP専用 · 標準7列の .xlsx 名簿をアップロード（config/org_roster_mock.xlsx 対応）。サーバーが一時領域でソルト付きHMAC-SHA256化し元ファイルを即座に破棄、個人情報の平文保存は一切行いません。'
    },
    rosterChooseBtn: { zh: '📂 选择组织底表 (.xlsx)', en: '📂 Choose Roster (.xlsx)', ja: '📂 名簿を選択 (.xlsx)' },
    rosterUploadBtn: { zh: '🔒 脱敏上传并同步组织架构', en: '🔒 De-Identify & Sync Roster', ja: '🔒 匿名化アップロード＆組織同期' },
    rosterUploading: { zh: '⏳ 正在脱敏解析并同步…', en: '⏳ Hashing & Syncing…', ja: '⏳ 匿名化解析・同期中…' }
  };

  function getAdminLang() {
    try {
      if (window.OasisI18n && typeof window.OasisI18n.getLang === 'function') {
        return window.OasisI18n.getLang();
      }
      const saved = localStorage.getItem(STORAGE_KEY_LANG);
      if (saved === 'en' || saved === 'ja' || saved === 'zh') return saved;
    } catch (_e) { /* noop */ }
    return 'zh';
  }

  function setAdminLang(rawLang) {
    const next = (rawLang === 'en' || rawLang === 'ja') ? rawLang : 'zh';
    try {
      if (window.OasisI18n && typeof window.OasisI18n.setLang === 'function') {
        window.OasisI18n.setLang(next);
      } else {
        localStorage.setItem(STORAGE_KEY_LANG, next);
        if (document.documentElement) {
          document.documentElement.lang = next === 'zh' ? 'zh-CN' : next;
          document.documentElement.setAttribute('data-lang', next);
        }
      }
    } catch (_e) { /* noop */ }
    applyStaticAdminI18n();
    renderApp();
  }

  function at(key, fallback) {
    const lang = getAdminLang();
    const entry = ADMIN_I18N_DICT[key];
    if (entry && typeof entry === 'object') {
      if (entry[lang] !== undefined) return entry[lang];
      if (entry.zh !== undefined) return entry.zh;
    }
    if (window.OasisI18n && typeof window.OasisI18n.t === 'function') {
      const shared = window.OasisI18n.t(key, '');
      if (shared && shared !== key) return shared;
    }
    return fallback !== undefined ? fallback : key;
  }

  function fogBadgeLabel() {
    if (window.OasisI18n && typeof window.OasisI18n.t === 'function') {
      return window.OasisI18n.t('admin.fogProtected', at('fogBadge'));
    }
    return at('fogBadge');
  }

  function deptDisplayName(dept) {
    if (!dept) return '';
    if (typeof dept === 'string') return dept;
    const lang = getAdminLang();
    if (window.OasisI18n && typeof window.OasisI18n.pickI18n === 'function') {
      const picked = window.OasisI18n.pickI18n(dept, 'name');
      if (picked) return picked;
    }
    if (dept.nameI18n && typeof dept.nameI18n === 'object') {
      return String(dept.nameI18n[lang] || dept.nameI18n.zh || dept.name || dept.deptName || '');
    }
    return String(dept.name || dept.deptName || '');
  }

  function deptDisplayGroup(dept) {
    if (!dept || typeof dept !== 'object') return '';
    const lang = getAdminLang();
    if (window.OasisI18n && typeof window.OasisI18n.pickI18n === 'function') {
      const picked = window.OasisI18n.pickI18n(dept, 'group');
      if (picked) return picked;
    }
    if (dept.groupI18n && typeof dept.groupI18n === 'object') {
      return String(dept.groupI18n[lang] || dept.groupI18n.zh || dept.group || '');
    }
    return String(dept.group || '');
  }

  function deptDisplayLead(dept) {
    if (!dept || typeof dept !== 'object') return '';
    const lang = getAdminLang();
    if (window.OasisI18n && typeof window.OasisI18n.pickI18n === 'function') {
      const picked = window.OasisI18n.pickI18n(dept, 'lead');
      if (picked) return picked;
    }
    if (dept.leadI18n && typeof dept.leadI18n === 'object') {
      return String(dept.leadI18n[lang] || dept.leadI18n.zh || dept.lead || '');
    }
    return String(dept.lead || '');
  }

  function dimDisplayName(dimId, fallback) {
    if (dimId === 'ethos') return at('dim_ethos', fallback || '风气');
    if (dimId === 'morale') return at('dim_morale', fallback || '士气');
    if (dimId === 'confidence') return at('dim_confidence', fallback || '心气（信心）');
    return fallback || dimId || '';
  }

  function syncAdminLangSwitchers() {
    const lang = getAdminLang();
    document.querySelectorAll('[data-admin-lang-switcher] .admin-lang-btn[data-set-lang]').forEach(function (btn) {
      const isAct = btn.getAttribute('data-set-lang') === lang;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
    });
  }

  function applyStaticAdminI18n() {
    const lang = getAdminLang();
    document.title = at('pageTitle');
    if (document.documentElement) {
      document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
      document.documentElement.setAttribute('data-lang', lang);
    }
    syncAdminLangSwitchers();

    const setTxt = function (id, txt) {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };
    setTxt('adminAuthGateTitle', at('gateTitle'));
    setTxt('adminAuthGateSubtitle', at('gateSubtitle'));
    setTxt('adminAuthStep1Label', at('gateStep1'));
    setTxt('authGateBackLink', at('gateBackEmployee'));
    setTxt('authPrivacyPill', at('gatePrivacyPill'));
    setTxt('sidebarBrandTitle', at('brandTitle'));
    setTxt('sidebarBrandVer', at('brandVer'));
    setTxt('linkBackEmployee', at('backEmployee'));
    setTxt('ironlawTitle', at('ironlawTitle'));
    setTxt('btnOpenChangePwd', at('changePwdBtn'));
    setTxt('btnLockAdmin', at('lockBtn'));

    const syncTxt = document.getElementById('syncTextIndicator');
    if (syncTxt && !syncTxt.textContent.includes('✓')) {
      syncTxt.textContent = at('syncLive');
    }

    const pwdInp = document.getElementById('adminPasswordInput');
    if (pwdInp) pwdInp.placeholder = at('gatePwdPlaceholder');

    const ironList = document.getElementById('ironlawList');
    const items = at('ironlawItems');
    if (ironList && Array.isArray(items)) {
      ironList.innerHTML = items.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join('');
    }

    const bpGroupTitle = document.querySelector('#sidebarBpGroup .sidebar-group-title');
    if (bpGroupTitle) bpGroupTitle.textContent = at('bpGroupTitle');

    document.querySelectorAll('#sidebarNav .side-nav-item[data-nav]').forEach(function (btn) {
      const k = btn.getAttribute('data-nav');
      const lbl = btn.querySelector('.side-nav-label');
      if (lbl && k) lbl.textContent = at('nav_' + k, lbl.textContent);
    });

    document.querySelectorAll('#roleMatrixBar .role-pill-btn[data-role]').forEach(function (btn) {
      const r = btn.getAttribute('data-role');
      if (r) btn.textContent = at('role_' + r, btn.textContent);
    });

    const roleEmoji = { director: '👑 ', dept_lead: '🧭 ', bp: '🛡️ ' };
    ['director', 'dept_lead', 'bp'].forEach(function (r) {
      const tEl = document.querySelector('[data-auth-card-title="' + r + '"]');
      if (tEl) tEl.textContent = (roleEmoji[r] || '') + at('role_' + r);
      const dEl = document.querySelector('[data-auth-card-desc="' + r + '"]');
      if (dEl) dEl.textContent = at('roleDesc_' + r);
    });
  }

  const AUTH_ROLE_UI_META = {
    director: {
      uiRole: 'director',
      backendRole: 'director',
      shortLabel: '总监（全 BU）',
      fullLabel: '👑 总监（全 BU 视角）',
      fallbackPwd: 'oasis-director'
    },
    dept_lead: {
      uiRole: 'dept_lead',
      backendRole: 'manager',
      shortLabel: '部门负责人（本部门）',
      fullLabel: '🧭 部门负责人（本部门视角）',
      fallbackPwd: 'oasis-lead'
    },
    bp: {
      uiRole: 'bp',
      backendRole: 'hrbp',
      shortLabel: 'BP（氛围运营）',
      fullLabel: '🛡️ BP（氛围运营与核销台）',
      fallbackPwd: 'oasis-hrbp'
    }
  };

  function normalizeUiAuthRole(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'bp' || s === 'hrbp') return 'bp';
    if (s === 'dept_lead' || s === 'manager' || s === 'lead') return 'dept_lead';
    if (s === 'director' || s === 'bu_director') return 'director';
    return '';
  }

  function toBackendAuthRole(uiRole) {
    const norm = normalizeUiAuthRole(uiRole) || 'director';
    return AUTH_ROLE_UI_META[norm].backendRole;
  }

  function loadAuthSessionStore() {
    const empty = { activeRole: '', sessions: {} };
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY_ADMIN_AUTH);
      if (!raw) return empty;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return empty;
      const nowSec = Date.now() / 1000;
      const outSessions = {};
      if (parsed.sessions && typeof parsed.sessions === 'object') {
        Object.keys(parsed.sessions).forEach(function (k) {
          const uiKey = normalizeUiAuthRole(k);
          const rec = parsed.sessions[k];
          if (!uiKey || !rec || typeof rec !== 'object' || !rec.token) return;
          if (rec.expiresAt && Number(rec.expiresAt) > 0 && Number(rec.expiresAt) <= nowSec) return;
          outSessions[uiKey] = {
            token: String(rec.token),
            backendRole: toBackendAuthRole(uiKey),
            roleLabel: String(rec.roleLabel || AUTH_ROLE_UI_META[uiKey].fullLabel),
            expiresAt: Number(rec.expiresAt || 0)
          };
        });
      } else if (parsed.token && parsed.role) {
        const uiKey = normalizeUiAuthRole(parsed.role);
        if (uiKey && (!parsed.expiresAt || Number(parsed.expiresAt) > nowSec)) {
          outSessions[uiKey] = {
            token: String(parsed.token),
            backendRole: toBackendAuthRole(uiKey),
            roleLabel: String(parsed.roleLabel || AUTH_ROLE_UI_META[uiKey].fullLabel),
            expiresAt: Number(parsed.expiresAt || 0)
          };
        }
      }
      const actRole = normalizeUiAuthRole(parsed.activeRole || parsed.role);
      return {
        activeRole: actRole && outSessions[actRole] ? actRole : (Object.keys(outSessions)[0] || ''),
        sessions: outSessions
      };
    } catch (_e) {
      return empty;
    }
  }

  function saveAuthSessionStore(activeRole, sessionsMap) {
    try {
      const payload = {
        activeRole: normalizeUiAuthRole(activeRole) || '',
        sessions: sessionsMap || {}
      };
      sessionStorage.setItem(STORAGE_KEY_ADMIN_AUTH, JSON.stringify(payload));
    } catch (_e) { /* noop */ }
  }

  function clearAuthSessionStore() {
    try {
      sessionStorage.removeItem(STORAGE_KEY_ADMIN_AUTH);
    } catch (_e) { /* noop */ }
  }

  function todayDateStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function addDaysDateStr(days) {
    const d = new Date(Date.now() + (Number(days) || 0) * 86400 * 1000);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  // -------------------------------------------------------------------------
  // 1. Strict XSS Escaping & Safe Formatters
  // -------------------------------------------------------------------------
  function esc(raw) {
    if (raw === null || raw === undefined) return '';
    return String(raw)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/`/g, '&#96;');
  }

  function clampNum(val, min, max, fallback) {
    if (val === null || val === undefined || typeof val === 'boolean') return fallback;
    if (typeof val === 'string' && val.trim() === '') return fallback;
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function fmtNum(val, digits) {
    const n = Number(val);
    if (!Number.isFinite(n)) return '--';
    return digits !== undefined ? n.toFixed(digits) : (Number.isInteger(n) ? String(n) : n.toFixed(1));
  }

  function fmtAdminTime(val, fallbackTs) {
    if (val !== null && val !== undefined && val !== '') {
      if (typeof val === 'number' && Number.isFinite(val)) {
        const sec = val > 1e11 ? val / 1000 : val;
        if (sec <= 0) return '近期';
        const sgt = new Date((sec + 8 * 3600) * 1000);
        const y = sgt.getUTCFullYear();
        const m = String(sgt.getUTCMonth() + 1).padStart(2, '0');
        const d = String(sgt.getUTCDate()).padStart(2, '0');
        const hh = String(sgt.getUTCHours()).padStart(2, '0');
        const mi = String(sgt.getUTCMinutes()).padStart(2, '0');
        return y + '-' + m + '-' + d + ' ' + hh + ':' + mi;
      }
      const s = String(val).trim();
      if (/^\d{9,}(\.\d+)?$/.test(s)) {
        return fmtAdminTime(Number(s), null);
      }
      if (s) return s;
    }
    if (fallbackTs !== null && fallbackTs !== undefined && fallbackTs !== '') {
      return fmtAdminTime(fallbackTs, null);
    }
    return '近期';
  }

  function safeSeverity(raw) {
    const s = String(raw || '').toUpperCase();
    if (s === 'P0') return 'P0';
    if (s === 'P1') return 'P1';
    return 'P2';
  }

  function sevLabel(sev) {
    const s = safeSeverity(sev);
    if (s === 'P0') return '高风险 P0';
    if (s === 'P1') return '需关注 P1';
    return '建议 P2';
  }

  function sevPillClass(sev) {
    const s = safeSeverity(sev);
    if (s === 'P0') return 'pill-red';
    if (s === 'P1') return 'pill-amber';
    return 'pill-blue';
  }

  function safeTreeState(raw) {
    const s = String(raw || '').toLowerCase();
    if (s === 'withered') return 'withered';
    if (s === 'petrified') return 'petrified';
    return 'thriving';
  }

  function treeStateDisplay(raw) {
    const st = safeTreeState(raw);
    if (st === 'withered') return { emoji: '🍂', label: '枝叶微枯', pillCls: 'pill-amber' };
    if (st === 'petrified') return { emoji: '❄️', label: '静默结冰', pillCls: 'pill-red' };
    return { emoji: '🌳', label: '绿意盎然', pillCls: 'pill-green' };
  }

  function normalizeCategory(raw) {
    const s = String(raw || '').trim();
    const low = s.toLowerCase();
    if (s.includes('AI') || s.includes('配额') || s.includes('工具') || low.includes('ai') || low.includes('quota')) {
      return 'AI工具与配额';
    }
    if (s.includes('跨部门') || s.includes('协作') || low.includes('collab') || low.includes('cross')) {
      return '跨部门协作';
    }
    if (s.includes('工程') || s.includes('效能') || s.includes('研发') || low.includes('eng') || low.includes('eff')) {
      return '工程效能';
    }
    if (s.includes('成长') || s.includes('培养') || low.includes('growth') || low.includes('team')) {
      return '团队成长';
    }
    return s || '工程效能';
  }

  function climateBand(score, rawStatus) {
    const st = String(rawStatus || '');
    if (st.includes('需要关注') || st.includes('预警') || Number(score) < 74) {
      return { key: 'alert', label: '需要关注', pillCls: 'pill-red' };
    }
    if (st.includes('颠') || st.includes('关注') || Number(score) < 83) {
      return { key: 'bumpy', label: '有点颠', pillCls: 'pill-amber' };
    }
    return { key: 'steady', label: '稳', pillCls: 'pill-green' };
  }

  // -------------------------------------------------------------------------
  // 2. Organization Catalog: 全 BU + 14 Standard Depts (11 O-3 + 3 Overseas) + <7人 Small Teams
  //    Aligned 1:1 with oasis_sync_server.py DEPARTMENTS_14
  // -------------------------------------------------------------------------
  const STANDARD_14_DEPTS = [
    // 11 O-3 Core Departments
    { id: 'dept_agent', name: '新加坡智能体组', group: 'O-3部门', lead: '本部门负责人', memberCount: 58, isPilot: true, treeState: 'thriving' },
    { id: 'dept_search', name: '搜索架构组', group: 'O-3部门', lead: '林哲', memberCount: 64, isPilot: false, treeState: 'thriving' },
    { id: 'dept_multimodal', name: '多模态大模型组', group: 'O-3部门', lead: '陈默', memberCount: 52, isPilot: false, treeState: 'thriving' },
    { id: 'dept_growth', name: '商业化增长组', group: 'O-3部门', lead: '周敏', memberCount: 46, isPilot: false, treeState: 'thriving' },
    { id: 'dept_infra', name: '云原生基建组', group: 'O-3部门', lead: '王凯', memberCount: 41, isPilot: false, treeState: 'thriving' },
    { id: 'dept_data', name: '数据智能平台组', group: 'O-3部门', lead: '赵阳', memberCount: 38, isPilot: false, treeState: 'thriving' },
    { id: 'dept_security', name: 'AI安全与风控组', group: 'O-3部门', lead: '孙悦', memberCount: 29, isPilot: false, treeState: 'thriving' },
    { id: 'dept_product', name: '核心产品体验组', group: 'O-3部门', lead: '产品体验负责人', memberCount: 44, isPilot: false, treeState: 'withered' },
    { id: 'dept_eval', name: 'Agent评测与标准组', group: 'O-3部门', lead: 'Agent评测负责人', memberCount: 27, isPilot: false, treeState: 'thriving' },
    { id: 'dept_platform', name: '研发效能工程组', group: 'O-3部门', lead: '研发效能负责人', memberCount: 35, isPilot: false, treeState: 'petrified' },
    { id: 'dept_ops', name: '用户运营增长组', group: 'O-3部门', lead: '郑洁', memberCount: 33, isPilot: false, treeState: 'thriving' },
    // 3 Overseas Regions/Teams
    { id: 'dept_overseas_sg', name: '海外·狮城研发中心', group: '海外大区', lead: 'Alex Tan', memberCount: 36, isPilot: false, treeState: 'thriving' },
    { id: 'dept_overseas_apac', name: '海外·亚太本地化组', group: '海外大区', lead: 'Grace Lim', memberCount: 24, isPilot: false, treeState: 'withered' },
    { id: 'dept_overseas_global', name: '海外·全球合规运营组', group: '海外大区', lead: 'David Lee', memberCount: 19, isPilot: false, treeState: 'thriving' }
  ];

  // < 7 人 Small Teams specifically demonstrating "雾中" Privacy Protection!
  const SMALL_FOG_TEAMS = [
    { id: 'dept_direct', name: '总监直属组', group: '直属小队', lead: '业务线总监', memberCount: 5, isPilot: false, treeState: 'thriving', isSmallFog: true }
  ];

  const LEGACY_DEPT_ALIASES = {
    dept_ux: 'dept_product',
    dept_eff: 'dept_platform',
    dept_dir_direct: 'dept_direct',
    all: 'all_bu'
  };

  function normalizeDeptIdClient(rawId) {
    const s = String(rawId || '').trim();
    if (!s) return 'all_bu';
    return LEGACY_DEPT_ALIASES[s] || s;
  }

  function getCatalogDepartments() {
    const live = (state && Array.isArray(state.departments) && state.departments.length > 0)
      ? state.departments
      : null;
    if (live) {
      return live.map(function (d) {
        const fb = STANDARD_14_DEPTS.concat(SMALL_FOG_TEAMS).find(function (x) { return x.id === d.id; }) || {};
        const mc = Number(d.memberCount ?? fb.memberCount ?? 20);
        return Object.assign({}, fb, d, {
          memberCount: mc,
          isSmallFog: Boolean(d.fogMasked || mc < 7)
        });
      });
    }
    return STANDARD_14_DEPTS.concat(SMALL_FOG_TEAMS);
  }

  function getCatalogManagers() {
    const live = (state && Array.isArray(state.managers) && state.managers.length > 0)
      ? state.managers
      : [];
    return live.map(function (m) {
      const mc = Number(m.memberCount ?? 0);
      return Object.assign({}, m, {
        id: m.mgrId || m.id,
        mgrId: m.mgrId || m.id,
        memberCount: mc,
        o3Count: Number(m.o3Count || (Array.isArray(m.o3DeptIds) ? m.o3DeptIds.length : 1)),
        isSmallFog: Boolean(m.fogMasked || mc < 7)
      });
    });
  }

  function managerDisplayName(mgr) {
    if (!mgr) return '';
    if (mgr.displayName) return String(mgr.displayName);
    const lang = getAdminLang();
    if (lang === 'en' && mgr.labelEn) return String(mgr.labelEn);
    if (lang === 'ja' && mgr.labelJa) return String(mgr.labelJa);
    return String(mgr.labelZh || mgr.mgrCode || mgr.mgrId || '');
  }

  function getDeptMetaById(deptId) {
    const nid = normalizeDeptIdClient(deptId);
    const hit = getCatalogDepartments().find(function (d) { return d.id === nid; });
    if (hit) return hit;
    const mgrHit = getCatalogManagers().find(function (m) { return m.mgrId === nid || m.id === nid; });
    if (mgrHit) {
      return Object.assign({}, mgrHit, {
        id: mgrHit.mgrId,
        name: managerDisplayName(mgrHit),
        lead: managerDisplayName(mgrHit),
        isManagerScope: true
      });
    }
    return null;
  }

  const TOTAL_BU_HEADCOUNT = STANDARD_14_DEPTS.reduce(function (s, d) { return s + d.memberCount; }, 0) +
    SMALL_FOG_TEAMS.reduce(function (s, d) { return s + d.memberCount; }, 0);

  function getTotalBuHeadcount() {
    const list = getCatalogDepartments();
    if (!Array.isArray(list) || list.length === 0) return TOTAL_BU_HEADCOUNT;
    return list.reduce(function (s, d) { return s + Number(d.memberCount || 0); }, 0);
  }

  // Warm Reply Templates (differentiated for 1v1 bp_whisper vs @组织HRBP / team issues)
  const WARM_REPLY_TEMPLATES = {
    bp_whisper: [
      {
        id: 'whisper_empathy',
        label: '🌱 共情倾听 + 约1v1轻聊',
        title: '回音匣温暖回复 · 倾听你的顾虑并随时约聊',
        body: '谢谢你愿意在「世界树 · 仅BP可见」把真实感受告诉我。你提到的压力与卡点我都认真记下了，这里绝对保密、不贴任何标签。\n如果你愿意，这周四下午我们可以约个 15 分钟轻聊（线上/线下都行），一起梳理最省力的破局办法；哪怕暂时不想聊，我也会在后台先把资源协调推进起来。'
      },
      {
        id: 'whisper_buddy',
        label: '🧭 转型陪跑 + Buddy支持',
        title: '回音匣温暖回复 · 匹配实战 Buddy 轻陪跑',
        body: '非常理解转型节奏带来的紧绷感！从熟悉的技术栈切入新模式本来就需要适应期，这完全正常。\n我已协调资深同学整理了一套「零压力 3 步上手陪跑清单」，不设额外考核压力；如果你需要，我也可以帮你匿名对接一位风格温和的实战 Buddy 一对一搭把手。'
      },
      {
        id: 'whisper_boundary',
        label: '⚖️ 跨区边界 + 时间窗协调',
        title: '回音匣温暖回复 · 守护下班与跨区协作边界',
        body: '收到你的提醒！跨时区傍晚临时拉会确实很消耗心力和生活节奏。\n本周我会以组织层面的共性改善推动各项目对齐「15:00-17:00 重叠时间窗 + 18:00 后异步文档先行」，绝不会提及任何个人来源。后续如有反弹，随时再给我发回音。'
      },
      {
        id: 'whisper_resource',
        label: '🛠️ 资源协调 + 本周给准信',
        title: '回音匣温暖回复 · 已启动协调，本周五前给准信',
        body: '感谢你把具体卡点反馈给我！你提到的资源与协作堵点我们已经匿名纳入本周 BP 重点协调清单。\n预计本周五前会推动相关接口人拿出明确的缓解方案并在这里给你同步进展，请放心。'
      }
    ],
    public_org: [
      {
        id: 'org_action',
        label: '✅ 立行立改 + 明确时间表',
        title: '关于近期高共鸣议题的整体落实回应',
        body: '【结论】完全赞同大家的提议！本周起正式推进这项减负优化。\n【原因】我们复盘了大家的反馈，当前流程里确实存在不必要的手工等待与临时打断。\n【下一步和时间】本周五前完成规则与模板上线，试跑两个双周后继续听大家真实体感。'
      },
      {
        id: 'org_sync',
        label: '📅 跨组协调 + 下次同步日',
        title: '关于跨组协同优化的阶段性同步',
        body: '【结论】已拉齐上下游团队启动方案拆解，先试点跑通最卡的环节。\n【原因】跨团队需求变更与窗口期未对齐，导致反复返工消耗大家精力。\n【下一步和时间】预计下周三前敲定《跨区异步协作公约》并同步至世界树。'
      },
      {
        id: 'org_honest',
        label: '💬 坦诚说明暂缓原因',
        title: '关于当前暂缓调整事项的坦诚说明',
        body: '【结论】大家的建议很中肯，但这项资源调整目前暂不能立刻拍板。\n【原因】涉及跨区年度预算与合规口径统一，还在等最终批复，不想没定准前画饼。\n【下一步和时间】我已把大家的真实诉求带入月度评审，下周五前无论结果如何都会给大家一个准信。'
      },
      {
        id: 'org_cocreate',
        label: '🤝 共创拆解 + 模板置顶',
        title: '关于共创零门槛实战模板的回应',
        body: '【结论】立刻安排！本周内把「3 步零黑话填空模板」置顶到绿洲货架。\n【原因】之前部分文档术语偏重，让非技术同学有“怕配错”的门槛感。\n【下一步和时间】周五下午茶开启 30 分钟无 PPT 拆解共学会，欢迎大家点单！'
      }
    ]
  };

  // Initial BP Moderation & Nudge State
  const DEFAULT_BP_MODERATION = [
    {
      id: 'mod_pub_01',
      queueType: 'public_deid',
      deptName: '新加坡智能体组',
      category: '工程效能',
      rawSnippet: '周二晚十点半坐 D-19 工位跟吉隆坡网关做支付回调联调时连挂三次，希望能给测试网关加自动重试日志。',
      deidPreview: '近期晚间跨区支付网关回调联调偶发连续失败，建议补充测试网关自动重试与状态日志。',
      detectedRisk: '识别到具体时间点 + 工位编号 D-19 + 细分模块，熟人易推断发帖人',
      status: 'pending'
    },
    {
      id: 'mod_pub_02',
      queueType: 'public_deid',
      deptName: '核心产品体验组',
      category: '跨部门协作',
      rawSnippet: '负责东南亚会员页改版的小周这周被拉了七场对齐会，建议合并评审入口。',
      deidPreview: '近期海外重点页面改版专项跨组对齐会议偏密，建议合并需求评审入口以留出整块设计时间。',
      detectedRisk: '识别到具体项目名称与同事姓氏代称，已自动生成去标识摘要',
      status: 'pending'
    },
    {
      id: 'mod_sens_01',
      queueType: 'sensitive_hr',
      deptName: '研发效能工程组',
      category: '敏感人事与排班争议',
      rawSnippet: '匿名反映某小组排班与月末夜班值守分配不够透明，且日常沟通语气较生硬。',
      deidPreview: '【不公开展示】涉及具体管理个体排班公平性与沟通争议投诉，公开挂墙易引发团队对立猜忌。',
      detectedRisk: '高敏人事与沟通争议 · 按治理规范严禁上墙，须转高级 BP 线下保密核实跟进',
      status: 'pending'
    }
  ];

  // -------------------------------------------------------------------------
  // 3. Persistent Local Storage Helpers (Works 100% on Static surge.sh)
  // -------------------------------------------------------------------------
  function loadStoredReplies() {
    try {
      const s = localStorage.getItem(STORAGE_KEY_REPLIES);
      const arr = s ? JSON.parse(s) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_e) {
      return [];
    }
  }

  function saveStoredReplies(arr) {
    try {
      localStorage.setItem(STORAGE_KEY_REPLIES, JSON.stringify(arr.slice(0, 120)));
    } catch (_e) { /* noop */ }
  }

  function loadStoredSurvey() {
    try {
      const s = localStorage.getItem(STORAGE_KEY_SURVEY);
      return s ? JSON.parse(s) : null;
    } catch (_e) {
      return null;
    }
  }

  function saveStoredSurvey(obj) {
    try {
      localStorage.setItem(STORAGE_KEY_SURVEY, JSON.stringify(obj));
    } catch (_e) { /* noop */ }
  }

  function loadBpOpsState() {
    try {
      const s = localStorage.getItem(STORAGE_KEY_BP_STATE);
      if (s) {
        const parsed = JSON.parse(s);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_e) { /* noop */ }
    return {
      nudgedMap: {},
      moderationItems: DEFAULT_BP_MODERATION.map(function (m) { return Object.assign({}, m); })
    };
  }

  function saveBpOpsState(bpSt) {
    try {
      localStorage.setItem(STORAGE_KEY_BP_STATE, JSON.stringify(bpSt));
    } catch (_e) { /* noop */ }
  }

  function loadStoredTriage() {
    try {
      const s = localStorage.getItem(STORAGE_KEY_TRIAGE);
      if (s) {
        const parsed = JSON.parse(s);
        if (parsed && typeof parsed === 'object') {
          return {
            assignments: parsed.assignments && typeof parsed.assignments === 'object' ? parsed.assignments : {},
            dismissals: parsed.dismissals && typeof parsed.dismissals === 'object' ? parsed.dismissals : {}
          };
        }
      }
    } catch (_e) { /* noop */ }
    return { assignments: {}, dismissals: {} };
  }

  function saveStoredTriage(obj) {
    try {
      localStorage.setItem(STORAGE_KEY_TRIAGE, JSON.stringify(obj));
    } catch (_e) { /* noop */ }
  }

  function loadStoredAnnouncements() {
    try {
      const s = localStorage.getItem(STORAGE_KEY_ANNOUNCEMENTS);
      const arr = s ? JSON.parse(s) : null;
      if (Array.isArray(arr)) return arr;
    } catch (_e) { /* noop */ }
    return [];
  }

  function saveStoredAnnouncements(arr) {
    try {
      localStorage.setItem(STORAGE_KEY_ANNOUNCEMENTS, JSON.stringify((arr || []).slice(0, 40)));
    } catch (_e) { /* noop */ }
  }

  function buildDefaultEconomyConfigClient() {
    return {
      exchangeRate: 10,
      currencyUnit: '星光✨',
      anchorNote: '10✨ ≈ ¥1 平衡模型（全部为公司实物周边与精选礼盒，兑换后发放唯一兑换码线下匿名领奖，严禁含虚券）',
      gacha: {
        singleCost: 50,
        tenCost: 450,
        pityMax: 80,
        grandPrizeRatePct: 1.5,
        l4RatePct: 8.5,
        l3RatePct: 25.0,
        consumableRatePct: 65.0
      },
      prizes: [
        { id: 'gift_anc_headset', tier: 'grand', tierLabel: '终极大奖', name: '旗舰主动降噪耳机', starlightPrice: 2200, rmbRef: 220, quarterlyStock: 5, remainingStock: 5, enabled: true },
        { id: 'gift_mech_keyboard', tier: 'L4', tierLabel: '硬核装备', name: '客制化静音机械键盘', starlightPrice: 1200, rmbRef: 120, quarterlyStock: 10, remainingStock: 10, enabled: true },
        { id: 'gift_oasis_hoodie', tier: 'L4', tierLabel: '限定周边', name: '绿洲限定连帽卫衣', starlightPrice: 680, rmbRef: 68, quarterlyStock: 20, remainingStock: 20, enabled: true },
        { id: 'gift_brand_mystery', tier: 'L3', tierLabel: '品牌礼盒', name: '年度品牌精选礼盒（待组织 HRBP 确认最终实物）', starlightPrice: 500, rmbRef: 50, quarterlyStock: 15, remainingStock: 15, enabled: true },
        { id: 'gift_thermos_cup', tier: 'L3', tierLabel: '品牌周边', name: '星光保温随行杯', starlightPrice: 320, rmbRef: 32, quarterlyStock: 30, remainingStock: 30, enabled: true },
        { id: 'gift_canvas_tote', tier: 'L3', tierLabel: '品牌周边', name: '绿洲定制帆布托特包', starlightPrice: 180, rmbRef: 18, quarterlyStock: 40, remainingStock: 40, enabled: true }
      ]
    };
  }

  function loadStoredEconomyConfig() {
    try {
      const s = localStorage.getItem(STORAGE_KEY_ECONOMY);
      if (s) {
        const parsed = JSON.parse(s);
        if (parsed && typeof parsed === 'object' && parsed.gacha) return parsed;
      }
    } catch (_e) { /* noop */ }
    return buildDefaultEconomyConfigClient();
  }

  function saveStoredEconomyConfig(cfg) {
    try {
      localStorage.setItem(STORAGE_KEY_ECONOMY, JSON.stringify(cfg));
    } catch (_e) { /* noop */ }
  }

  function buildFallbackTrends(granularity, scopeId) {
    const isWeek = granularity === 'week';
    const normScope = normalizeDeptIdClient(scopeId || 'all_bu');
    const isAll = !normScope || normScope === 'all_bu' || normScope === 'all';
    if (!isAll) {
      const deptMeta = getDeptMetaById(normScope);
      if (deptMeta && (deptMeta.isSmallFog || deptMeta.fogMasked || Number(deptMeta.memberCount) < 7)) {
        return {
          ok: true,
          granularity: isWeek ? 'week' : 'month',
          deptId: normScope,
          deptName: deptMeta.name,
          fogMasked: true,
          latestDeltas: { ethos: null, morale: null, confidence: null, responseRate: null },
          series: []
        };
      }
    }
    const series = isWeek
      ? [
          { period: '2026-W44', label: 'W44', ethos: 84.2, morale: 80.1, confidence: 84.0, totalVoices: isAll ? 36 : 9, responseRate: 78.5, highlight: '本周建言聚焦自动化脚本与跨组需求同步。' },
          { period: '2026-W45', label: 'W45', ethos: 84.7, morale: 79.4, confidence: 84.4, totalVoices: isAll ? 41 : 11, responseRate: 79.4, highlight: '压测高峰期沙箱排队反馈上升，已启动弹性配额评估。' },
          { period: '2026-W46', label: 'W46', ethos: 85.1, morale: 80.5, confidence: 84.7, totalVoices: isAll ? 39 : 10, responseRate: 80.2, highlight: '产品体验与工程效能组试跑 3 行变更同步卡，返工下降。' },
          { period: '2026-W47', label: 'W47', ethos: 85.4, morale: 81.8, confidence: 85.1, totalVoices: isAll ? 46 : 12, responseRate: 81.0, highlight: '多支团队集中沉淀 5 星 Skill 至部门货架，复用活跃。' },
          { period: '2026-W48', label: 'W48', ethos: 85.5, morale: 81.5, confidence: 85.0, totalVoices: isAll ? 51 : 13, responseRate: 81.6, highlight: 'BP 推动 5 工作日回应闭环，超时项明显收窄。' },
          { period: '2026-W49', label: 'W49', ethos: 86.0, morale: 80.9, confidence: 85.5, totalVoices: isAll ? 54 : 14, responseRate: 82.5, highlight: '最新一周匿名心声活跃且回应及时，氛围总体向好。' }
        ]
      : [
          { period: '2026-07', label: '2026-07', ethos: 80.8, morale: 78.4, confidence: 81.4, totalVoices: isAll ? 118 : 22, responseRate: 73.2, highlight: '暑期海外协作试运行，团队沟通顺畅，匿名心声入口稳步起量。' },
          { period: '2026-08', label: '2026-08', ethos: 82.2, morale: 79.2, confidence: 82.7, totalVoices: isAll ? 134 : 25, responseRate: 75.0, highlight: '老墨作品货架首期上线，Skill 复用带动跨角色正向互助。' },
          { period: '2026-09', label: '2026-09', ethos: 83.5, morale: 80.5, confidence: 83.6, totalVoices: isAll ? 152 : 28, responseRate: 76.8, highlight: '双周发版压测期跨区会议略增，BP 协同推行异步文档卡片。' },
          { period: '2026-10', label: '2026-10', ethos: 84.1, morale: 82.4, confidence: 84.2, totalVoices: isAll ? 169 : 31, responseRate: 79.1, highlight: 'AI First 实战共创提速，5星优质工具沉淀显著增长。' },
          { period: '2026-11', label: '2026-11', ethos: 83.7, morale: 80.1, confidence: 84.0, totalVoices: isAll ? 184 : 33, responseRate: 80.2, highlight: '大促及年底发版冲刺，士气受临期插单影响微幅波动，回应率持续抬升。' },
          { period: '2026-12', label: '2026-12', ethos: 86.0, morale: 79.0, confidence: 85.8, totalVoices: isAll ? 196 : 36, responseRate: 82.6, highlight: '弹性沙箱配额与周三无会下午试跑落地，风气与信心延续回暖势头。' }
        ];
    const prev = series[series.length - 2];
    const curr = series[series.length - 1];
    return {
      ok: true,
      granularity: isWeek ? 'week' : 'month',
      deptId: isAll ? 'all' : normScope,
      fogMasked: false,
      latestDeltas: {
        ethos: Math.round((curr.ethos - prev.ethos) * 10) / 10,
        morale: Math.round((curr.morale - prev.morale) * 10) / 10,
        confidence: Math.round((curr.confidence - prev.confidence) * 10) / 10,
        responseRate: Math.round((curr.responseRate - prev.responseRate) * 10) / 10
      },
      series: series
    };
  }

  function buildFallbackOpsAgentData() {
    let saved = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY_OPS_AGENT);
      if (raw) saved = JSON.parse(raw);
    } catch (_e) { /* noop */ }
    const schedule = (saved && saved.schedule) || {
      enabled: true,
      frequency: 'weekly',
      dayLabel: '每周五',
      sendTime: '16:00',
      webhookUrl: '',
      channelName: '组织氛围运营工作群'
    };
    const tickets = (saved && Array.isArray(saved.tickets) && saved.tickets.length > 0)
      ? saved.tickets
      : [
          { id: 'ops_tkt_01', channel: '绿洲体验反馈群', category: '功能建议', summary: '多名同事反馈：部门 Top Skill 上传 .md Skill 模板时，希望能支持按「零代码入门 / 排障脚本」一键打标签。', suggestedAction: '建议归类为「部门 Top Skill 体验优化」，安排下个双周迭代加入快捷标签栏。', status: 'open' },
          { id: 'ops_tkt_02', channel: '新加坡工区交流群', category: '体验 Bug', summary: '海外同事反馈：午休时段进入灵宠守护对战弹窗偶发卡顿 1 秒，切回工区后恢复正常。', suggestedAction: '已收集场景日志建议转研发排查轻量化渲染帧率，数字员工可先温和致谢。', status: 'open' },
          { id: 'ops_tkt_03', channel: '世界树反馈通道', category: '活动咨询', summary: '团队同学咨询：本季度星光兑换 10✨≈¥1 兑换的联名周边何时开放首批实体领取？', suggestedAction: '建议由 BP 确认品牌周边清单后，通过「部门公告」一键推送兑换排期通知。', status: 'open' }
        ];
    const modules = [
      { id: 'world_tree', name: '世界树共鸣', icon: '🌳', engagementScore: 86, level: '高活跃', metricsText: '公开心声 28 条 · 评论 64 条 · 公开回应 12 次' },
      { id: 'mo_shelf', name: '部门 Top Skill', icon: '📚', engagementScore: 82, level: '高活跃', metricsText: '货架沉淀 38 件 · 累计下载复用 426 次 · 均星 ★4.7' },
      { id: 'pet_battle', name: '灵宠守护与对战', icon: '🐾', engagementScore: 68, level: '稳健', metricsText: '守护与互动事件 19 次 · 今日守护记录 8 笔' },
      { id: 'gacha_wardrobe', name: '星光兑换与换装', icon: '🎁', engagementScore: 61, level: '稳健', metricsText: '在架兑换品 6 款 · 唯一码线下匿名领奖' },
      { id: 'social_garden', name: '好友互助社交', icon: '🤝', engagementScore: 54, level: '可加推', metricsText: '互助好友 14 对 · 组内轻聊 32 条 · 部门 Skill 基地 6 块' }
    ];
    return {
      ok: true,
      modules: modules,
      recommendations: [
        { id: 'rec_top', tag: '放大优势', title: '「世界树共鸣」当前参与度最高（指数 86），可作为全服活动主入口', action: '建议在每周五下午茶时段联动推出 15 分钟轻量化主题共创，带动新同学自然融入。' },
        { id: 'rec_low', tag: '轻推提活', title: '「好友互助社交」参与指数偏温和（指数 54），存在体验触达空间', action: '建议通过「部门公告」预告下期星光兑换周边与轻量互动彩蛋，保持纯粹自愿轻松感。' },
        { id: 'rec_loop', tag: '回应闭环', title: '保持 5 工作日内温和回应节奏，放大正向信任飞轮', action: '对跨部门高频议题优先使用「📤 分配给负责人 + 🔔 催办」，对杂项及时「🙈 移出待办」。' }
      ],
      schedule: schedule,
      reportPreview:
        '【绿洲世界树 · 运营数据 Agent 每周定时简报】\n' +
        '1. 全服功能活跃概览：\n' +
        modules.map(function (m) { return '   · ' + m.icon + ' ' + m.name + '：' + m.level + '（指数 ' + m.engagementScore + '）｜' + m.metricsText; }).join('\n') +
        '\n2. 核心运营建议：优势主入口「世界树共鸣」可承载月度共创主题；「好友互助社交」可配合周边上新做温和预热。\n' +
        '（本简报仅汇总模块级匿名统计，不含任何个人维度信息）',
      digitalEmployeeInbox: tickets
    };
  }

  function saveStoredOpsAgentFallback(schedule, tickets) {
    try {
      localStorage.setItem(STORAGE_KEY_OPS_AGENT, JSON.stringify({ schedule: schedule, tickets: tickets }));
    } catch (_e) { /* noop */ }
  }

  // -------------------------------------------------------------------------
  // 4. Rich Per-Team & Whole-BU Fallback Data Builder
  // -------------------------------------------------------------------------
  function getPsychBasisForCategory(cat, sev) {
    if (sev === 'P0' || cat === '工程效能' || cat === 'AI工具与配额') {
      return {
        modelName: 'JD-R 工作要求—工作资源模型 (Job Demands-Resources)',
        explanation: '当高密度发版/值守要求（工作要求）遭遇沙箱限流或繁琐手工审批（工作资源受阻）时，最易快速消耗团队士气；及时补齐顺手工具配额能直接将压力转化为掌控感。'
      };
    }
    if (cat === '跨部门协作') {
      return {
        modelName: '认知负荷与深度工作保护理论 (Cognitive Load & Flow)',
        explanation: '高频跨时区临时语音会带来严重的注意力残留（Attention Residue），切碎整块创造力；建立异步文档先行与免打扰窗口可显著恢复心流体验。'
      };
    }
    return {
      modelName: '变革准备度与组织沉默理论 (Readiness for Change & Organizational Silence)',
      explanation: '成员在 AI 转型期能否跨过“怕用错”门槛，取决于心理安全感与管理者的5工作日内温和回应闭环；回应越及时，建设性建言意愿越高。'
    };
  }

  function buildScopeSeed(scopeId) {
    const normScope = normalizeDeptIdClient(scopeId);
    const catalog = getCatalogDepartments();
    const mgrCatalog = getCatalogManagers();
    const isMgrType = Boolean(state && state.scopeType === 'manager');
    // Manager <7 Fog or Standard Manager Scope
    if (isMgrType && normScope !== 'all_bu') {
      const mHit = mgrCatalog.find(function (m) { return m.mgrId === normScope; });
      if (mHit) {
        const mName = managerDisplayName(mHit);
        if (mHit.isSmallFog || Number(mHit.memberCount) < 7) {
          return {
            scopeId: mHit.mgrId,
            deptInfo: Object.assign({}, mHit, { id: mHit.mgrId, name: mName, lead: mName, fogMasked: true, isManagerScope: true }),
            isFogLocked: true,
            treeStateMeta: { state: 'thriving', label: '雾中保护', desc: '该管理者直属团队不足 7 人，统计指标已强制进入「雾中保护」。', totalPosts60d: 0, totalComments60d: 0, bpWhisperCount60d: 0, constructivePct: 0 },
            answeredRatePct: 0,
            avgReplyWorkdays: 0,
            dimensions: [],
            clusteredIssues: [],
            pendingItems: [],
            repliedItems: [],
            bpWhispers: [],
            moderationQueue: [],
            overdueMonitor: [],
            quarterlySurvey: { quarter: '2026 Q4', ethosScore: 0, moraleScore: 0, confidenceScore: 0, aiAdoptionScore: 0, responseRate: 0, deltaEthos: 0, deltaMorale: 0, deltaConfidence: 0, keyFinding: '不足 7 人管理者团队不展示调研统计分值（雾中保护）', orgLead: mName },
            dailyMoodSummary: { todayDate: todayDateStr(), fogMasked: true, todayTotal: 0, last7dTotal: 0, todayDistribution: {}, last7dDistribution: {}, positivePct: null, avgMoodScore: null, privacyNote: '不足 7 人团队已进入雾中保护，隐藏每日心情分布统计' },
            aiFirstStats: { totalShelfWorks: 0, totalDownloads: 0, reuseRatePct: 0, stuckGapPct: 0, avgAgentStars: 0, starDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }, roleParticipation: { ProdBuilder: 0, Architect: 0, BizDriver: 0 }, topSkills: [] }
          };
        }
      }
    }
    // < 7 人 Fog Teams
    const smallMatch = catalog.find(function (t) { return t.id === normScope && (t.isSmallFog || Number(t.memberCount) < 7); });
    if (smallMatch) {
      return {
        scopeId: smallMatch.id,
        deptInfo: Object.assign({}, smallMatch, { fogMasked: true }),
        isFogLocked: true,
        treeStateMeta: {
          state: 'thriving',
          label: '雾中保护',
          desc: '团队人数不足 7 人，统计指标已强制进入“雾中”防推断保护。',
          totalPosts60d: 0,
          totalComments60d: 0,
          bpWhisperCount60d: 0,
          constructivePct: 0
        },
        answeredRatePct: 85,
        avgReplyWorkdays: 1.5,
        dimensions: [],
        clusteredIssues: [],
        pendingItems: [
          {
            targetType: 'mention',
            targetId: 'pend_fog_direct_1',
            deptId: smallMatch.id,
            deptName: smallMatch.name,
            lead: smallMatch.lead,
            category: '跨部门协作',
            severity: 'P2',
            title: '给负责人的定向工作建议：跨时区周报同步模板精简提议',
            summary: '来自小团队成员的主动定向建言（按规则建议照常送达负责人回应，但隐藏团队情绪分布与统计读数）。',
            mentionTarget: '@' + smallMatch.lead,
            aiDirectionHint: '温和感谢建议并直接对齐模板简化方式，切勿在群内询问或猜测是谁提议。',
            aiSupplements: ['希望周报合并为三行要点', '减少双份表格维护'],
            dueAt: addDaysDateStr(3),
            remainingWorkdays: 3,
            isOverdue: false
          }
        ],
        repliedItems: [],
        bpWhispers: [],
        moderationQueue: [],
        overdueMonitor: [],
        quarterlySurvey: {
          quarter: '2026 Q4',
          ethosScore: 0,
          moraleScore: 0,
          confidenceScore: 0,
          aiAdoptionScore: 0,
          responseRate: 0,
          deltaEthos: 0,
          deltaMorale: 0,
          deltaConfidence: 0,
          keyFinding: '不足 7 人团队不展示调研统计分值（雾中保护）',
          orgLead: smallMatch.lead
        },
        dailyMoodSummary: {
          todayDate: todayDateStr(),
          fogMasked: true,
          todayTotal: 0,
          last7dTotal: 0,
          todayDistribution: {},
          last7dDistribution: {},
          positivePct: null,
          avgMoodScore: null,
          privacyNote: '不足 7 人团队已进入雾中保护，隐藏每日心情分布统计'
        },
        aiFirstStats: {
          totalShelfWorks: 0,
          totalDownloads: 0,
          reuseRatePct: 0,
          stuckGapPct: 0,
          avgAgentStars: 0,
          starDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
          roleParticipation: { ProdBuilder: 0, Architect: 0, BizDriver: 0 },
          topSkills: []
        }
      };
    }

    // Whole BU (`all_bu`) vs Specific Department
    const isAllBu = normScope === 'all_bu';
    const stdDepts = catalog.filter(function (d) { return !d.isSmallFog && Number(d.memberCount) >= 7; });
    const deptObj = isAllBu
      ? { id: 'all_bu', name: '全 BU · 含 14 个部门', group: 'ALL', lead: '业务线总监', memberCount: TOTAL_BU_HEADCOUNT, isPilot: true, treeState: 'thriving' }
      : (stdDepts.find(function (d) { return d.id === normScope; }) || stdDepts[0] || STANDARD_14_DEPTS[0]);

    const isUx = deptObj.id === 'dept_product';
    const isPlat = deptObj.id === 'dept_platform';
    const isWithered = deptObj.treeState === 'withered';
    const isPetrified = deptObj.treeState === 'petrified';

    const ethosScore = isAllBu ? 86 : (isPetrified ? 73 : (isWithered ? 82 : 88));
    const moraleScore = isAllBu ? 79 : (isPetrified ? 68 : (isUx ? 72 : (isWithered ? 76 : 81)));
    const confScore = isAllBu ? 85 : (isPetrified ? 75 : (isWithered ? 80 : 87));

    const dimensions = [
      {
        id: 'ethos',
        name: '风气',
        score: ethosScore,
        status: ethosScore < 75 ? '需要关注' : (ethosScore < 83 ? '有点颠' : '稳'),
        answeredPct: isPetrified ? 64 : 86,
        avgReplyDays: isPetrified ? 4.6 : 1.6,
        postCount: isAllBu ? 186 : 24,
        surveyScore: ethosScore + 1,
        problemSummary: isPetrified
          ? '公开建言频次偏低，成员倾向先观望历史议题是否有真实回音。'
          : '对事不对人的复盘讨论与绿洲集市经验共享氛围稳健，同伴互助意愿高。',
        aiRootCause: isPetrified
          ? '前期个别算力排班建议超 5 个工作日未回应，触发轻微防御性沉默。'
          : '双语异步文档与免配置工具包降低了跨角色求助门槛。',
        aiSuggestion: isPetrified
          ? '优先对历史积压议题给出坦诚署名回应，哪怕暂不能解决也写明原因与时间表。'
          : '延续每周轻享会节奏，鼓励把高频排障与走查经验沉淀到部门公共货架。',
        anonymizedQuotes: [
          '组里复盘线上小插曲只查防呆链路不追责个人，大家敢第一时间把隐患摆在桌面上。',
          '在兰花园点子机顺手下载了同事分享的兜底提问词，少踩了很多坑。'
        ]
      },
      {
        id: 'morale',
        name: '士气',
        score: moraleScore,
        status: moraleScore < 74 ? '需要关注' : (moraleScore < 83 ? '有点颠' : '稳'),
        answeredPct: isPetrified ? 62 : 79,
        avgReplyDays: isPetrified ? 4.8 : 1.9,
        postCount: isAllBu ? 234 : 27,
        surveyScore: moraleScore + 2,
        problemSummary: isUx
          ? '发版前 48 小时上游临时改稿插单偏多，反复返工带来较强疲惫感。'
          : (isPetrified
              ? '大促与发版高峰期手工调配各组沙箱限额工单密集，值守负荷偏高。'
              : '多国版本并行期傍晚跨时区临时对齐会偏密，整块深度创造时间被切碎。'),
        aiRootCause: isUx
          ? '部分实验分支缺少 T-3 体验冻结窗口与「进一出一」容量置换共识。'
          : '跨地域需求同步尚未完全收敛到结构化异步卡片，习惯傍晚临时拉语音会。',
        aiSuggestion: isUx
          ? '建议与业务方约定发版前 T-3 需求冻结线，紧急插单同步置换低优任务。'
          : '建议设立周三下午「无会专注时段」，18:00 后非线上紧急故障优先异步对齐。',
        anonymizedQuotes: [
          '下午四点到七点连着三场跨区对齐会，刚进入写核心逻辑的状态就被打断，盼望合并周常同步。',
          '大家干劲很足，只要减少临下班前的推翻重来和重复填表，交付品质会更稳！'
        ]
      },
      {
        id: 'confidence',
        name: '心气（信心）',
        score: confScore,
        status: confScore < 74 ? '需要关注' : (confScore < 83 ? '有点颠' : '稳'),
        answeredPct: 84,
        avgReplyDays: 1.7,
        postCount: isAllBu ? 148 : 17,
        surveyScore: confScore + 1,
        problemSummary: '对业务核心方向与 AI First 提效价值高度认同，期待压测高峰期模型配额更顺畅。',
        aiRootCause: '真实场景 Agent 复用正反馈明显，仅在双周集中回归窗口偶发沙箱限流排队。',
        aiSuggestion: '按双周发版窗口预留弹性突发评测配额池，并持续透明同步阶段性业务成果。',
        anonymizedQuotes: [
          '看到海外用户真正把咱们共创的智能体跑起来，全组心气都很足！',
          '把高峰期压测限流的小卡点打通后，下季度迭代效率还能再提一截。'
        ]
      }
    ];

    const issues = [
      {
        clusterId: 'iss_' + deptObj.id + '_p0',
        deptId: deptObj.id === 'all_bu' ? 'dept_agent' : deptObj.id,
        sourceCategory: isUx ? '跨部门协作' : 'AI工具与配额',
        severity: 'P0',
        title: isUx
          ? '发版前 48 小时临时插单改稿缺乏优先级置换，核心体验打磨时间被严重挤压'
          : '双周发版压测高峰期高阶模型沙箱偶发限流排队，影响端到端回归效率',
        resonanceTotal: isAllBu ? 64 : 26,
        postCount: isAllBu ? 21 : 9,
        keywords: isUx
          ? ['T-3冻结线', '减少返工', '进一出一置换', '排期保护']
          : ['高峰沙箱限流', '弹性配额池', '回归排队', '错峰跑批'],
        aiCause: isUx
          ? '多头口头提单未经过统一容量评估，缺少明确的发版前体验冻结边界。'
          : '多条流水线集中在周四 15:00-18:00 并发调用长上下文接口，静态配额池缺少峰谷弹性。',
        aiSuggestion: isUx
          ? '推行双周 T-3 体验冻结机制，新增紧急需求须由业务负责人确认置换同等体量非紧急项。'
          : '协调平台组开通发版窗口弹性突发池，并将大批量非实时回归脚本错峰至夜间自动执行。',
        mentionTargets: ['@' + deptObj.lead],
        replyStatus: 'pending',
        dueAt: isPlat ? addDaysDateStr(-1) : addDaysDateStr(1),
        remainingWorkdays: isPlat ? -1 : 0,
        anonymizedSamples: [
          '脱敏聚合摘要 A（9人同感）：周四下午跑多语种回归集连续遇到限流等待超 30 分钟，希望申请发版窗口弹性并发池。',
          '脱敏聚合摘要 B（6人补充）：非实时的基线对比脚本大家愿意配合放到夜间自动跑，把白天额度留给联调阻塞项。'
        ]
      },
      {
        clusterId: 'iss_' + deptObj.id + '_p1',
        deptId: deptObj.id === 'all_bu' ? 'dept_agent' : deptObj.id,
        sourceCategory: '跨部门协作',
        severity: 'P1',
        title: '傍晚跨时区临时语音对齐会偏密，期望建立「异步卡片先行 + 周三下午无会专注块」',
        resonanceTotal: isAllBu ? 49 : 21,
        postCount: isAllBu ? 16 : 8,
        keywords: ['跨时区排会', '异步文档先行', '无会下午', '深度工作保护'],
        aiCause: '跨团队接口微调分散在多个即时群口头通知，缺少 3 句话标准变更摘要模板。',
        aiSuggestion: '约定 18:00 后非线上紧急故障不拉临时会，启用统一异步对齐卡，设立周三下午免打扰时段。',
        mentionTargets: ['@' + deptObj.lead],
        replyStatus: 'pending',
        dueAt: addDaysDateStr(3),
        remainingWorkdays: 3,
        anonymizedSamples: [
          '脱敏聚合摘要 A（11人同感）：很多 30 分钟进度确认会其实提前发一张三栏背景卡，大家异步批注 5 分钟就能拍板。'
        ]
      },
      {
        clusterId: 'iss_hrbp_org_common_' + deptObj.id,
        deptId: deptObj.id === 'all_bu' ? 'dept_agent' : deptObj.id,
        sourceCategory: '跨部门协作',
        severity: 'P1',
        isHrbpTopic: true,
        title: '@组织HRBP 共性议题：跨国时区下班边界公约与 AI 转型期无压力学习 Buddy 机制',
        resonanceTotal: isAllBu ? 42 : 17,
        postCount: isAllBu ? 14 : 6,
        keywords: ['组织HRBP', '跨区时间窗', 'Buddy陪跑', '心理安全感'],
        aiCause: '跨区域团队对下班免打扰窗口、AI 新工具上手陪跑等组织机制诉求集中在共性通道提出。',
        aiSuggestion: '建议由 HRBP 牵头发布 BU 级《跨区异步协作公约》并配齐实战 Buddy 轻陪跑清单。',
        mentionTargets: ['@组织HRBP'],
        replyStatus: 'pending',
        dueAt: addDaysDateStr(2),
        remainingWorkdays: 2,
        anonymizedSamples: [
          '脱敏聚合摘要 A（10人同感）：希望 @组织HRBP 协同推动 15:00-17:00 固定重叠同步窗，减少晚间临时拉会。'
        ]
      },
      {
        clusterId: 'iss_' + deptObj.id + '_p2',
        deptId: deptObj.id === 'all_bu' ? 'dept_agent' : deptObj.id,
        sourceCategory: '团队成长',
        severity: 'P2',
        title: '约 14% 非技术岗位同学在自制 Skill 时存在「怕用错/不会调」门槛，盼提供三步零黑话模板',
        resonanceTotal: isAllBu ? 33 : 15,
        postCount: isAllBu ? 12 : 5,
        keywords: ['零代码入门', '去AI黑话', '隐私打码自查', '同伴陪跑'],
        aiCause: '部分进阶评测文档仍带有工程术语，业务与运营同学担心参数配错或脱敏遗漏。',
        aiSuggestion: '在部门货架置顶「3步傻瓜式提问词模板 + 发AI前一键隐私打码器」，安排巧匠搭子轻陪跑。',
        mentionTargets: [],
        replyStatus: 'replied',
        dueAt: addDaysDateStr(4),
        remainingWorkdays: 4,
        anonymizedSamples: [
          '脱敏聚合摘要 A（8人同感）：工区改成“新芽/巧匠”大白话后亲切多了，再配几个开箱填空模板就更敢上手了！'
        ]
      }
    ];

    const pendingItems = [
      {
        targetType: 'cluster',
        targetId: 'iss_' + deptObj.id + '_p0',
        deptId: deptObj.id === 'all_bu' ? 'dept_agent' : deptObj.id,
        deptName: deptObj.id === 'all_bu' ? '新加坡智能体组' : deptObj.name,
        lead: deptObj.id === 'all_bu' ? '本部门负责人' : deptObj.lead,
        category: issues[0].sourceCategory,
        severity: 'P0',
        resonanceCount: issues[0].resonanceTotal,
        title: issues[0].title,
        summary: issues[0].aiCause,
        mentionTarget: '@' + (deptObj.id === 'all_bu' ? '本部门负责人' : deptObj.lead),
        aiDirectionHint: '先给出明确结论（如开通发版弹性池/设立冻结线），再坦诚说明排期节点，切忌空泛表态。',
        aiSupplements: [
          '集中在周四下午 15:00-18:00 压测窗口最明显',
          '批量回归任务愿意配合迁移至夜间自动调度',
          '希望能有一个透明的配额水位小看板'
        ],
        dueAt: isPlat ? addDaysDateStr(-1) : todayDateStr(),
        remainingWorkdays: isPlat ? -1 : 0,
        isOverdue: isPlat,
        nudgeCount: 0
      },
      {
        targetType: 'hrbp_mention',
        targetId: 'iss_hrbp_org_common_' + deptObj.id,
        deptId: deptObj.id === 'all_bu' ? 'dept_agent' : deptObj.id,
        deptName: deptObj.id === 'all_bu' ? '新加坡智能体组' : deptObj.name,
        lead: 'HRBP',
        isHrbpTopic: true,
        category: '跨部门协作',
        severity: 'P1',
        resonanceCount: isAllBu ? 42 : 17,
        title: '@组织HRBP 共性议题：跨国时区下班边界公约与 AI 转型期 Buddy 陪跑机制',
        summary: '多名同学 @组织HRBP 希望统一跨时区重叠同步时段，并为非技术及转型同学提供无压力实战 Buddy。',
        mentionTarget: '@组织HRBP',
        aiDirectionHint: '由 HRBP 直接整体回应：说明跨区重叠时间窗机制与 Buddy 陪跑落地排期。',
        aiSupplements: [
          '建议将常规跨区联调对齐固定在 15:00-17:00',
          '希望有零考核压力的 AI 实战搭子清单'
        ],
        dueAt: addDaysDateStr(2),
        remainingWorkdays: 2,
        isOverdue: false,
        nudgeCount: 0
      },
      {
        targetType: 'mention',
        targetId: 'iss_' + deptObj.id + '_p1',
        deptId: deptObj.id === 'all_bu' ? 'dept_agent' : deptObj.id,
        deptName: deptObj.id === 'all_bu' ? '新加坡智能体组' : deptObj.name,
        lead: deptObj.id === 'all_bu' ? '本部门负责人' : deptObj.lead,
        category: '跨部门协作',
        severity: 'P1',
        resonanceCount: issues[1].resonanceTotal,
        title: '@' + (deptObj.id === 'all_bu' ? '本部门负责人' : deptObj.lead) + ' 提议设立「周三下午无会专注时段」与 18:00 后免临时拉会公约',
        summary: '多位成员同感请求保护连续深度编码与产品方案打磨时间，非紧急跨区对齐优先走异步卡片。',
        mentionTarget: '@' + (deptObj.id === 'all_bu' ? '本部门负责人' : deptObj.lead),
        aiDirectionHint: '温和支持试行两周周三下午无会块，约定紧急线上故障除外，两周后一起看大家体感。',
        aiSupplements: [
          '支持保留 15 分钟固定早间站会，砍掉傍晚临时拉会',
          '跨区接口变更用统一 3 行模板通知最高效'
        ],
        dueAt: addDaysDateStr(3),
        remainingWorkdays: 3,
        isOverdue: false,
        nudgeCount: 0
      }
    ];

    if (isAllBu) {
      pendingItems.unshift({
        targetType: 'cluster',
        targetId: 'iss_dept_platform_overdue',
        deptId: 'dept_platform',
        deptName: '研发效能工程组',
        lead: '研发效能负责人',
        category: '工程效能',
        severity: 'P0',
        resonanceCount: 19,
        title: '各业务组测试沙箱临时提额依赖人工工单，值班同学重复审批耗时长',
        summary: '已超过 5 个工作日承诺时限 1 天，建议负责人尽快署名说明自动弹性池排期。',
        mentionTarget: '@研发效能负责人',
        aiDirectionHint: '诚恳致歉回应稍迟，明确白名单自动扩缩容规则上线时间，释放值班精力。',
        aiSupplements: ['每周四手工改配额超过 15 单', '做成水位自动触发后双方都省心'],
        dueAt: addDaysDateStr(-1),
        remainingWorkdays: -1,
        isOverdue: true,
        nudgeCount: 1
      });
    }

    // Strictly seed private bpWhispers ONLY when state.role === 'bp'
    const bpWhispersSeed = state.role === 'bp'
      ? [
          {
            id: 901,
            ticketCode: 'BP-SG-901',
            deptId: 'dept_agent',
            deptName: '新加坡智能体组',
            tag: '转型节奏与成长顾虑',
            content: '从传统后端切入智能体工程有点跟不上节奏，怕在公开墙问显得基础弱，希望能匹配一位不设压力的实战 Buddy 搭把手。',
            bpReply: '',
            repliedBy: '',
            status: 'pending_bp',
            dueAt: addDaysDateStr(2),
            remainingWorkdays: 2,
            isOverdue: false,
            nudgeCount: 0,
            createdAt: todayDateStr() + ' 10:15'
          },
          {
            id: 902,
            ticketCode: 'BP-PRD-902',
            deptId: 'dept_product',
            deptName: '核心产品体验组',
            tag: '跨区时间窗边界',
            content: '最近跨区联合改版常在 18:30 后临时拉对齐会，接送孩子和晚间休息总被打断，希望能协调固定到日间重叠时间窗。',
            bpReply: '',
            repliedBy: '',
            status: 'pending_bp',
            dueAt: addDaysDateStr(1),
            remainingWorkdays: 1,
            isOverdue: false,
            nudgeCount: 0,
            createdAt: todayDateStr() + ' 09:40'
          },
          {
            id: 903,
            ticketCode: 'BP-SRC-903',
            deptId: 'dept_search',
            deptName: '搜索架构组',
            tag: '工具配额支持',
            content: '多语言评测脚本并发跑批时偶发配额不足，已按建议先改到夜间自动跑批，想确认公共突发池本周是否开放。',
            bpReply: '感谢你的反馈！部门级公共突发评测池已于本周四启用白名单自助领用，已把说明同步到绿洲货架置顶帖，欢迎随时试跑！',
            repliedBy: 'hrbp',
            status: 'replied',
            dueAt: addDaysDateStr(3),
            remainingWorkdays: 3,
            isOverdue: false,
            nudgeCount: 0,
            createdAt: addDaysDateStr(-2) + ' 16:20',
            repliedAt: addDaysDateStr(-1) + ' 11:05'
          }
        ]
      : [];

    if (state.role === 'bp') {
      bpWhispersSeed.forEach(function (w) {
        if (w.status === 'pending_bp' && (isAllBu || w.deptId === deptObj.id)) {
          pendingItems.unshift({
            targetType: 'bp_whisper',
            targetId: w.ticketCode,
            deptId: w.deptId,
            deptName: w.deptName,
            lead: 'HRBP',
            category: 'BP悄悄话 · ' + w.tag,
            severity: w.isOverdue ? 'P0' : 'P1',
            resonanceCount: 1,
            title: '🔒 匿名悄悄话 [' + w.ticketCode + '] · ' + w.tag,
            summary: w.content,
            mentionTarget: '@HRBP',
            aiDirectionHint: '1对1 私密回音匣回复，先共情安抚情绪，再给出具体可落地的资源协调安排。',
            aiSupplements: [],
            dueAt: w.dueAt,
            remainingWorkdays: w.remainingWorkdays,
            isOverdue: w.isOverdue,
            nudgeCount: w.nudgeCount || 0
          });
        }
      });
    }

    const repliedItems = [
      {
        id: 'rep_seed_01',
        targetId: 'iss_' + deptObj.id + '_p2',
        deptId: deptObj.id,
        deptName: deptObj.id === 'all_bu' ? '新加坡智能体组' : deptObj.name,
        responder: deptObj.lead,
        statusTag: '有进展',
        targetType: 'cluster',
        category: '团队成长',
        answeredRate: 86,
        evalCount: 22,
        replyTitle: '关于为非技术同学提供「3步零黑话 Skill 填空模板」的回应',
        replyText: '【结论】完全赞同！本周五前在部门绿洲货架置顶 5 套零代码开箱填空模板。\n【原因】之前部分评测说明确实偏工程术语，让大家有“怕配错”的顾虑。\n【下一步和时间】Agent评测组与产品骨干已整理好带自动隐私打码的入门包，周五轻享会现场演示 15 分钟，欢迎随时试用拍砖！',
        createdAt: addDaysDateStr(-2) + ' 17:15'
      },
      {
        id: 'rep_seed_02',
        targetId: 'rep_seed_02',
        deptId: deptObj.id,
        deptName: deptObj.id === 'all_bu' ? '搜索架构组' : deptObj.name,
        responder: isAllBu ? '林哲' : deptObj.lead,
        statusTag: '已回答',
        targetType: 'mention',
        category: '工程效能',
        answeredRate: 79,
        evalCount: 19,
        replyTitle: '关于跨海双机房慢查询 10 秒定位工具全员开放复用的同步',
        replyText: '【结论】已完成打包上架，全 BU 同事均可直接在老墨集市一键下载 .zip。\n【原因】跨机房链路参数手工拼接确实繁琐，自动化脚本实测可节省 80% 排查时间。\n【下一步和时间】即日起纳入新人首周工具箱，后续每月根据线上新场景补充规则。',
        createdAt: addDaysDateStr(-5) + ' 14:30'
      }
    ];

    return {
      scopeId: deptObj.id,
      deptInfo: deptObj,
      isFogLocked: false,
      treeStateMeta: {
        state: deptObj.treeState,
        label: treeStateDisplay(deptObj.treeState).label,
        desc: isPetrified
          ? '近 60 天互动偏少且有超 5 工作日未回应项，需尽快温和回应破冰。'
          : (isWithered ? '近期跨组协作与排期痛点较集中，及时回应可快速恢复生机。' : '建设性心声活跃，5 工作日内温和回应闭环良性运转。'),
        totalPosts60d: isAllBu ? 568 : 68,
        totalComments60d: isAllBu ? 1640 : 214,
        bpWhisperCount60d: isAllBu ? 18 : 3,
        constructivePct: 88
      },
      answeredRatePct: 82,
      avgReplyWorkdays: 1.8,
      dimensions: dimensions,
      clusteredIssues: issues,
      pendingItems: pendingItems,
      repliedItems: repliedItems,
      bpWhispers: bpWhispersSeed,
      moderationQueue: [],
      overdueMonitor: [],
      dailyMoodSummary: {
        todayDate: todayDateStr(),
        fogMasked: false,
        todayTotal: 0,
        last7dTotal: 0,
        todayDistribution: { super_high: 0, good: 0, neutral: 0, tired: 0, stressed: 0 },
        last7dDistribution: { super_high: 0, good: 0, neutral: 0, tired: 0, stressed: 0 },
        positivePct: null,
        avgMoodScore: null,
        privacyNote: '仅展示匿名群体心情分布汇总，绝不关联或展示任何个人打卡记录'
      },
      quarterlySurvey: {
        quarter: '2026 Q4',
        ethosScore: ethosScore + 1,
        moraleScore: moraleScore,
        confidenceScore: confScore + 1,
        aiAdoptionScore: isAllBu ? 91 : 94,
        responseRate: isAllBu ? 91 : 93,
        deltaEthos: +3,
        deltaMorale: -4,
        deltaConfidence: +2,
        deltaAi: +8,
        keyFinding: 'Q4 风气 (+3) 与 AI 采纳度 (+8) 显著提升；士气较上季微降 (-4)，平台日常心声归因指向「发版前临时插单与傍晚跨区拉会偏密」。',
        orgLead: deptObj.lead
      },
      aiFirstStats: {
        totalShelfWorks: isAllBu ? 342 : 38,
        totalDownloads: isAllBu ? 3890 : 426,
        reuseRatePct: isAllBu ? 76 : 81,
        stuckGapPct: 14,
        smoothUsePct: 64,
        coCreatorPct: 22,
        avgAgentStars: isAllBu ? 4.6 : 4.7,
        starDistribution: isAllBu
          ? { 5: 168, 4: 112, 3: 46, 2: 14, 1: 2 }
          : { 5: 22, 4: 11, 3: 4, 2: 1, 1: 0 },
        roleParticipation: isAllBu
          ? { ProdBuilder: 142, Architect: 198, BizDriver: 106 }
          : { ProdBuilder: 18, Architect: 24, BizDriver: 12 },
        topSkills: [
          { id: 'sk_1', title: '防中英混杂口语跑偏的客服兜底 Agent 包', role: '产品 ProdBuilder', stars: 5, downloads: isAllBu ? 412 : 118 },
          { id: 'sk_2', title: '跨海双机房慢查询与超时日志 10 秒定位器', role: '技术 Architect', stars: 5, downloads: isAllBu ? 368 : 96 },
          { id: 'sk_3', title: '发版前 30 秒新加坡隐私打码与公假免扰自查单', role: '业务 BizDriver', stars: 5, downloads: isAllBu ? 315 : 84 },
          { id: 'sk_4', title: '设计稿与实机截图一眼找不同走查清单 Skill', role: '产品 ProdBuilder', stars: 4, downloads: isAllBu ? 274 : 71 }
        ]
      }
    };
  }

  function buildSurveySplitTableRows(quarterStr) {
    const saved = loadStoredSurvey();
    const baseQs = (state && state.data && state.data.quarterlySurvey) ? state.data.quarterlySurvey : null;
    const useSavedByDept = Boolean(saved && saved.byDept && (saved.isCustomUpload || !(baseQs && baseQs.isDemoBaseline === false)));
    const customMap = useSavedByDept ? saved.byDept : {};
    const q = quarterStr || (saved && saved.quarter) || '2026 Q4';
    const catalog = getCatalogDepartments();
    const stdList = catalog.filter(function (d) { return !d.isSmallFog && Number(d.memberCount) >= 7; });
    const fogList = catalog.filter(function (d) { return d.isSmallFog || Number(d.memberCount) < 7; });

    const activeScope = (state && state.data) ? state.data.scopeId : '';
    const standardRows = stdList.map(function (d, idx) {
      let ov = customMap[d.id] || null;
      if (!ov && baseQs && baseQs.isDemoBaseline === false && activeScope === d.id) {
        ov = baseQs;
      }
      const baseEthos = d.treeState === 'petrified' ? 74 : (d.treeState === 'withered' ? 83 : 88 + (idx % 4));
      const baseMorale = d.treeState === 'petrified' ? 69 : (d.treeState === 'withered' ? 75 : 83 + (idx % 5));
      const baseConf = d.treeState === 'petrified' ? 76 : (d.treeState === 'withered' ? 80 : 87 + (idx % 4));
      const baseAi = 85 + (idx % 10);
      return {
        deptId: d.id,
        deptName: d.name,
        group: d.group,
        memberCount: d.memberCount,
        orgLead: (ov && ov.orgLead) || d.lead,
        quarter: q,
        ethosScore: ov && ov.ethosScore !== undefined ? ov.ethosScore : baseEthos,
        moraleScore: ov && ov.moraleScore !== undefined ? ov.moraleScore : baseMorale,
        confidenceScore: ov && ov.confidenceScore !== undefined ? ov.confidenceScore : baseConf,
        aiAdoptionScore: ov && ov.aiAdoptionScore !== undefined ? ov.aiAdoptionScore : baseAi,
        responseRate: ov && ov.responseRate !== undefined ? ov.responseRate : (88 + (idx % 8)),
        isFog: false
      };
    });

    const fogRows = fogList.map(function (t) {
      return {
        deptId: t.id,
        deptName: t.name,
        group: t.group,
        memberCount: t.memberCount,
        orgLead: t.lead,
        quarter: q,
        ethosScore: null,
        moraleScore: null,
        confidenceScore: null,
        aiAdoptionScore: null,
        responseRate: null,
        isFog: true
      };
    });

    return standardRows.concat(fogRows);
  }

  // -------------------------------------------------------------------------
  // 5. Application State & Live API Sync Reconciliation
  // -------------------------------------------------------------------------
  const state = {
    role: 'director',        // 'director' | 'dept_lead' | 'bp'
    scopeType: 'org',        // 'org' (11 O-3 depts) | 'manager' (15 cross-org managers)
    scopeId: 'all_bu',       // 'all_bu' | deptId | mgrId | small team id
    lockedLeadDeptId: 'dept_agent', // Used when role === 'dept_lead' (single-dept locked!)
    activeNav: 'overview',   // 'overview' | 'pending' | 'issues' | 'replied' | 'survey' | 'bp_ops' | 'bp_trends' | 'bp_announce' | 'bp_economy' | 'bp_agent'
    bpSubTab: 'whispers',    // 'whispers' | 'nudge' | 'participation' | 'moderation' | 'settings'
    departments: null,
    managers: [],
    expandedDimId: null,
    issueCatFilter: 'ALL',
    liveConnected: false,
    lastSyncTime: '',
    data: null,
    // v30.0 Triage, Trends, Announcements, Economy & Ops Agent State
    triage: loadStoredTriage(),
    assignOpenItemId: '',
    dismissedMetaCache: {},
    trendsGranularity: 'month',
    trendsData: null,
    trendsSelectedIdx: -1,
    announcements: loadStoredAnnouncements(),
    announceTitle: '',
    announceBody: '',
    announceLevel: 'normal',
    announceConfirmOpen: false,
    announceSending: false,
    economyConfig: loadStoredEconomyConfig(),
    economySaving: false,
    // v32.0 MVP Redemption Codes Ledger (BP-only, ZERO employee identity)
    redemptionCodes: [],
    redemptionStats: { totalCount: 0, issuedCount: 0, claimedCount: 0 },
    redemptionLoading: false,
    redemptionSearch: '',
    redemptionVerifyingCode: '',
    opsAgentData: buildFallbackOpsAgentData(),
    opsReportPreviewOpen: false,
    opsScheduleSaving: false,
    // Reply Drawer State
    drawerOpen: false,
    drawerItem: null,
    drawerStatusTag: '已回答',
    drawerNextDate: addDaysDateStr(7),
    drawerCannotReason: '',
    drawerTemplateId: '',
    drawerAiLoading: false,
    drawerConfirmOpen: false,
    drawerPublishing: false,
    drawerIdempotencyKey: '',
    drawerTitle: '',
    drawerBody: '',
    // v33.0 Role + Password Gate & Change Password Drawer State
    authUnlocked: false,
    authSessions: {},
    authGateOpen: true,
    authGateMode: 'initial', // 'initial' | 'switch'
    authGateSelectedRole: 'director',
    authGateSubmitting: false,
    authGateError: '',
    authPwdVisible: false,
    changePwdOpen: false,
    changePwdSubmitting: false,
    changePwdError: '',
    changePwdSuccess: '',
    // v33.1 BP Org Roster .xlsx Upload State
    rosterUploadFile: null,
    rosterUploadFileName: '',
    rosterUploading: false,
    rosterUploadResult: null,
    rosterUploadError: '',
    // v32.6 Person-Based Auto-Isolation & Courtyard Governance State
    whoamiChecking: true,
    personIsolation: false,
    personIsolationAuthorized: false,
    personIsolationLabel: '',
    bpMomentsList: [],
    bpMomentsLoaded: false,
    bpMomentsLoading: false,
    bpMomentsDeletingId: '',
    bpCameoLogs: [],
    bpCameoLogsLoaded: false,
    bpCameoLogsLoading: false
  };

  function isRoleUnlockedInSession(uiRole) {
    const norm = normalizeUiAuthRole(uiRole);
    if (!norm || !state.authSessions || !state.authSessions[norm]) return false;
    const rec = state.authSessions[norm];
    if (!rec.token) return false;
    if (rec.expiresAt && Number(rec.expiresAt) > 0 && Number(rec.expiresAt) <= Date.now() / 1000) {
      delete state.authSessions[norm];
      return false;
    }
    return true;
  }

  function recordUnlockedRoleSession(uiRole, token, roleLabel, expiresAt) {
    const norm = normalizeUiAuthRole(uiRole) || 'director';
    state.authSessions = state.authSessions || {};
    state.authSessions[norm] = {
      token: String(token || ''),
      backendRole: toBackendAuthRole(norm),
      roleLabel: String(roleLabel || AUTH_ROLE_UI_META[norm].fullLabel),
      expiresAt: Number(expiresAt || (Math.floor(Date.now() / 1000) + 12 * 3600))
    };
    saveAuthSessionStore(norm, state.authSessions);
  }

  function getTriageAssignment(itemId, altId) {
    const map = (state.triage && state.triage.assignments) || {};
    return map[String(itemId || '')] || (altId ? map[String(altId)] : null) || null;
  }

  function isItemDismissed(itemId, altId) {
    const map = (state.triage && state.triage.dismissals) || {};
    return Boolean(map[String(itemId || '')] || (altId && map[String(altId)]));
  }

  function getAssignableLeadOptions() {
    const catalog = getCatalogDepartments();
    return catalog
      .filter(function (d) { return !d.isSmallFog && Number(d.memberCount) >= 7; })
      .map(function (d) {
        const cleanLead = String(d.lead || '').trim();
        const leadTitle = cleanLead.includes('负责人')
          ? (d.name + '负责人')
          : (d.name + '负责人（' + cleanLead + '）');
        return {
          deptId: d.id,
          deptName: d.name,
          lead: leadTitle,
          rawLead: cleanLead || (d.name + '负责人')
        };
      });
  }

  function getEffectiveScopeId() {
    if (state.role === 'dept_lead') {
      return normalizeDeptIdClient(state.lockedLeadDeptId || 'dept_agent');
    }
    return normalizeDeptIdClient(state.scopeId || 'all_bu');
  }

  function isHrbpTargetItem(item) {
    if (!item || typeof item !== 'object') return false;
    if (item.targetType === 'hrbp_mention' || item.isHrbpTopic) return true;
    const mt = String(item.mentionTarget || '');
    const ttl = String(item.title || '');
    const targets = Array.isArray(item.mentionTargets) ? item.mentionTargets.join(' ') : '';
    return mt.includes('HRBP') || ttl.includes('@组织HRBP') || targets.includes('HRBP');
  }

  function mergeLocalRepliesIntoData(baseData) {
    const isBp = state.role === 'bp';
    const localReplies = loadStoredReplies().filter(function (r) {
      return r && (isBp || r.targetType !== 'bp_whisper');
    });
    const effScope = baseData.scopeId;
    const relevantReplies = localReplies.filter(function (r) {
      return effScope === 'all_bu' || r.deptId === effScope;
    });
    const answeredIds = new Set();
    const answeredKeys = new Set();
    localReplies.forEach(function (r) {
      if (r.targetId) {
        answeredIds.add(String(r.targetId));
        answeredKeys.add(String(r.targetType || 'cluster') + '::' + String(r.targetId));
      }
    });

    const dismissedPending = [];
    const activePending = [];
    (baseData.pendingItems || []).forEach(function (p) {
      if (!p) return;
      if (!isBp && p.targetType === 'bp_whisper') return;
      const tid = String(p.targetId || '');
      const iid = String(p.itemId || '');
      const key = String(p.targetType || 'cluster') + '::' + tid;
      if (answeredIds.has(tid) || answeredKeys.has(key)) return;

      const assignInfo = p.assignment || getTriageAssignment(tid, iid);
      const enriched = assignInfo
        ? Object.assign({}, p, { assignment: assignInfo, assignedByBp: true })
        : p;

      if (isItemDismissed(tid, iid)) {
        state.dismissedMetaCache[tid] = {
          itemId: tid,
          title: enriched.title,
          deptName: enriched.deptName,
          category: enriched.category,
          summary: enriched.summary
        };
        dismissedPending.push(enriched);
      } else {
        activePending.push(enriched);
      }
    });
    baseData.pendingItems = activePending;
    baseData.dismissedPendingItems = dismissedPending;

    const combinedReplies = relevantReplies.concat(
      (baseData.repliedItems || []).filter(function (r) {
        return r && (isBp || r.targetType !== 'bp_whisper');
      })
    );
    const seenReplyKeys = new Set();
    const dedupedReplies = [];
    combinedReplies.forEach(function (r) {
      const k = String(r.targetType || 'cluster') + '::' + String(r.targetId || r.id || '');
      if (k !== 'cluster::' && seenReplyKeys.has(k)) return;
      seenReplyKeys.add(k);
      dedupedReplies.push(r);
    });
    baseData.repliedItems = dedupedReplies;

    if (dedupedReplies.length > 0) {
      const sumRate = dedupedReplies.reduce(function (acc, item) {
        return acc + clampNum(item.answeredRate ?? item.helpfulPct ?? 84, 0, 100, 84);
      }, 0);
      baseData.answeredRatePct = Math.round(sumRate / dedupedReplies.length);
    }

    const dismissedIssues = [];
    const activeIssues = [];
    (baseData.clusteredIssues || []).forEach(function (iss) {
      if (!iss) return;
      const cid = String(iss.clusterId || '');
      const cIid = 'cluster_' + String(iss.deptId || '') + '_' + cid;
      let nextIss = answeredIds.has(cid)
        ? Object.assign({}, iss, { replyStatus: 'replied' })
        : iss;
      const cAssign = nextIss.assignment || getTriageAssignment(cid, cIid);
      if (cAssign) {
        nextIss = Object.assign({}, nextIss, { assignment: cAssign, assignedByBp: true });
      }
      if (isItemDismissed(cid, cIid) && nextIss.replyStatus !== 'replied') {
        dismissedIssues.push(nextIss);
      } else {
        activeIssues.push(nextIss);
      }
    });
    baseData.clusteredIssues = activeIssues;
    baseData.dismissedIssues = dismissedIssues;

    if (isBp) {
      const whisperReplyMap = {};
      localReplies.forEach(function (r) {
        if (r.targetType === 'bp_whisper' && r.targetId) {
          whisperReplyMap[String(r.targetId)] = r;
        }
      });
      baseData.bpWhispers = (baseData.bpWhispers || []).map(function (w) {
        const match = whisperReplyMap[String(w.ticketCode || w.id || '')];
        if (match && w.status !== 'replied') {
          return Object.assign({}, w, {
            status: 'replied',
            bpReply: match.replyText || w.bpReply,
            repliedBy: match.responder || 'hrbp',
            repliedAt: match.createdAt || todayDateStr()
          });
        }
        return w;
      });
    } else {
      baseData.bpWhispers = [];
      baseData.moderationQueue = [];
      baseData.overdueMonitor = [];
    }
    return baseData;
  }

  async function fetchJsonQuick(url, options, timeoutMs) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const extSignal = options && options.signal ? options.signal : null;
    const onExtAbort = function () {
      if (ctrl && !ctrl.signal.aborted) ctrl.abort();
    };
    if (extSignal) {
      if (extSignal.aborted) onExtAbort();
      else extSignal.addEventListener('abort', onExtAbort, { once: true });
    }
    const timer = ctrl ? setTimeout(function () { ctrl.abort(); }, timeoutMs || 8000) : null;
    try {
      const opts = Object.assign({ headers: { Accept: 'application/json' } }, options || {});
      if (ctrl) opts.signal = ctrl.signal;
      const resp = await fetch(url, opts);
      if (!resp.ok) {
        let errPayload = null;
        try {
          errPayload = await resp.json();
        } catch (_parseErr) {
          errPayload = null;
        }
        const err = new Error('HTTP ' + resp.status);
        err.status = resp.status;
        err.payload = errPayload;
        throw err;
      }
      return await resp.json();
    } finally {
      if (timer) clearTimeout(timer);
      if (extSignal) extSignal.removeEventListener('abort', onExtAbort);
    }
  }

  function nowClock() {
    const d = new Date();
    return [d.getHours(), d.getMinutes(), d.getSeconds()]
      .map(function (n) { return String(n).padStart(2, '0'); })
      .join(':');
  }

  let _syncSeq = 0;
  let _activeSyncCtrl = null;

  async function syncData(showManualToast) {
    if (!state.authUnlocked) return;
    const mySeq = ++_syncSeq;
    if (_activeSyncCtrl) {
      try { _activeSyncCtrl.abort(); } catch (_e) { /* noop */ }
    }
    const syncCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    _activeSyncCtrl = syncCtrl;

    const effScope = getEffectiveScopeId();
    const localSeed = mergeLocalRepliesIntoData(buildScopeSeed(effScope));

    // Always render synchronously first (<5ms instant role/team switch!)
    state.data = localSeed;
    state.lastSyncTime = nowClock();
    renderApp();

    updateSyncIndicator('syncing');
    const isBp = state.role === 'bp';
    const backendRole = isBp ? 'hrbp' : (state.role === 'director' ? 'director' : 'manager');
    const backendDept = effScope === 'all_bu' ? 'all_bu' : effScope;

    try {
      const qs = new URLSearchParams({
        role: backendRole,
        deptId: backendDept,
        scopeType: state.scopeType === 'manager' ? 'manager' : 'org',
        topic: 'risk_voice'
      });
      let remote = await fetchJsonQuick(
        '/api/oasis/admin/overview?' + qs.toString(),
        { method: 'GET', signal: syncCtrl ? syncCtrl.signal : undefined },
        10000
      );
      if (mySeq !== _syncSeq) return; // Ignore stale response if user already switched team/role

      // Defensive fallback if an older backend maps `all_bu` -> `dept_agent`
      if (
        effScope === 'all_bu' &&
        remote &&
        remote.deptId === 'dept_agent' &&
        (backendRole === 'hrbp' || backendRole === 'director')
      ) {
        try {
          const retryQs = new URLSearchParams({
            role: backendRole,
            deptId: 'all',
            topic: 'risk_voice'
          });
          const retryRemote = await fetchJsonQuick(
            '/api/oasis/admin/overview?' + retryQs.toString(),
            { method: 'GET', signal: syncCtrl ? syncCtrl.signal : undefined },
            10000
          );
          if (mySeq !== _syncSeq) return;
          if (retryRemote && typeof retryRemote === 'object' && retryRemote.ok !== false) {
            remote = retryRemote;
          }
        } catch (_retryErr) {
          if (mySeq !== _syncSeq) return;
          /* keep initial response */
        }
      }

      if (mySeq !== _syncSeq) return;
      state.liveConnected = true;
      state.lastSyncTime = nowClock();

      // Overlay live backend fields across ALL scopes including `all_bu`
      if (remote && typeof remote === 'object' && remote.ok !== false) {
        if (Array.isArray(remote.departments) && remote.departments.length > 0) {
          state.departments = remote.departments;
        }
        if (Array.isArray(remote.managers) && remote.managers.length > 0) {
          state.managers = remote.managers;
        }
        if (remote.answeredRatePct !== undefined && remote.answeredRatePct !== null) {
          localSeed.answeredRatePct = Number(remote.answeredRatePct);
        }
        if (remote.avgReplyWorkdays !== undefined && remote.avgReplyWorkdays !== null) {
          localSeed.avgReplyWorkdays = Number(remote.avgReplyWorkdays);
        }

        const isAllBuScope = effScope === 'all_bu';
        const remoteReturnedAll = !remote.deptId || remote.deptId === 'all_bu' || remote.deptId === 'all';
        if (remote.deptInfo && (!isAllBuScope || remoteReturnedAll)) {
          localSeed.deptInfo = Object.assign({}, localSeed.deptInfo, remote.deptInfo);
        }

        const isRemoteFog = Boolean(
          localSeed.isFogLocked ||
          remote.fogMasked ||
          (remote.deptInfo && (remote.deptInfo.fogMasked || Number(remote.deptInfo.memberCount) < 7))
        );
        const fogEnforced = Boolean(isRemoteFog && !isAllBuScope);
        if (fogEnforced) {
          localSeed.isFogLocked = true;
        } else {
          if (remote.treeStateMeta && typeof remote.treeStateMeta === 'object') {
            localSeed.treeStateMeta = Object.assign({}, localSeed.treeStateMeta, remote.treeStateMeta);
          }
          if (remote.dailyMoodSummary && typeof remote.dailyMoodSummary === 'object') {
            localSeed.dailyMoodSummary = Object.assign({}, localSeed.dailyMoodSummary, remote.dailyMoodSummary);
          }
          if (remote.quarterlySurvey && typeof remote.quarterlySurvey === 'object') {
            localSeed.quarterlySurvey = Object.assign({}, localSeed.quarterlySurvey, remote.quarterlySurvey);
          }
          if (Array.isArray(remote.dimensions) && remote.dimensions.length > 0) {
            const nameAlias = { ethos: '风气', morale: '士气', confidence: '心气（信心）' };
            localSeed.dimensions = remote.dimensions
              .filter(function (d) { return d && !String(d.name || '').includes('流动'); })
              .slice(0, 3)
              .map(function (d, i) {
                const fb = localSeed.dimensions[i] || localSeed.dimensions[0];
                return Object.assign({}, fb, d, {
                  name: nameAlias[d.id] || d.name || fb.name
                });
              });
          }
          if (Array.isArray(remote.clusteredIssues)) {
            localSeed.clusteredIssues = remote.clusteredIssues.map(function (c, i) {
              const cDeptId = c.deptId || (isAllBuScope ? 'dept_agent' : effScope);
              const cMeta = getDeptMetaById(cDeptId);
              const mTargets = Array.isArray(c.mentionTargets) ? c.mentionTargets : [];
              const hrbpFlag = Boolean(
                c.isHrbpTopic ||
                mTargets.some(function (m) { return String(m).includes('HRBP'); }) ||
                String(c.title || '').includes('@组织HRBP')
              );
              return {
                clusterId: c.clusterId || ('live_cls_' + i),
                deptId: cDeptId,
                deptName: c.deptName || (cMeta && cMeta.name) || localSeed.deptInfo.name,
                sourceCategory: normalizeCategory(c.sourceCategory),
                severity: safeSeverity(c.severity),
                title: c.title || '待关注聚合议题',
                resonanceTotal: clampNum(c.resonanceTotal, 0, 99999, 10),
                postCount: clampNum(c.postCount, 1, 9999, 3),
                keywords: Array.isArray(c.keywords) ? c.keywords : [],
                aiCause: c.aiCause || '',
                aiSuggestion: c.aiSuggestion || '',
                mentionTargets: mTargets,
                isHrbpTopic: hrbpFlag,
                replyStatus: c.replyStatus === 'replied' ? 'replied' : 'pending',
                dueAt: c.dueAt ? fmtAdminTime(c.dueAt) : '',
                remainingWorkdays: c.remainingWorkdays ?? 3,
                nudgeCount: Number(c.nudgeCount || 0),
                lastNudgedAt: c.lastNudgedAt || 0,
                anonymizedSamples: Array.isArray(c.anonymizedSamples) ? c.anonymizedSamples : [],
                assignment: c.assignment || null,
                assignedByBp: Boolean(c.assignedByBp || c.assignment)
              };
            });
          }
          if (remote.aiFirstStats && typeof remote.aiFirstStats === 'object') {
            localSeed.aiFirstStats = Object.assign({}, localSeed.aiFirstStats, remote.aiFirstStats);
          }
        }

        // Directed pendingItems, repliedItems, and BP-exclusive queues still sync even when fogEnforced
        if (Array.isArray(remote.pendingItems)) {
          localSeed.pendingItems = remote.pendingItems
            .filter(function (p) { return p && (isBp || p.targetType !== 'bp_whisper'); })
            .map(function (p, i) {
              const pDeptId = p.deptId || (isAllBuScope ? 'dept_agent' : effScope);
              const pDeptMeta = getDeptMetaById(pDeptId);
              const resolvedDeptName = p.deptName || (pDeptMeta && pDeptMeta.name) || (isAllBuScope ? '新加坡智能体组' : localSeed.deptInfo.name);
              const resolvedLead = p.lead || (pDeptMeta && pDeptMeta.lead) || p.mentionTarget || localSeed.deptInfo.lead;
              return {
                itemId: p.itemId || '',
                targetType: p.targetType || 'cluster',
                targetId: p.targetId || ('live_pend_' + i),
                deptId: pDeptId,
                deptName: resolvedDeptName,
                lead: resolvedLead,
                category: normalizeCategory(p.category),
                severity: safeSeverity(p.severity),
                resonanceCount: clampNum(p.resonanceCount ?? p.resonance ?? 1, 0, 9999, 1),
                title: p.title || '待回应事项',
                summary: p.summary || '',
                mentionTarget: p.mentionTarget || ('@' + resolvedLead),
                isHrbpTopic: Boolean(p.isHrbpTopic || p.targetType === 'hrbp_mention' || String(p.mentionTarget || '').includes('HRBP')),
                aiDirectionHint: p.aiDirectionHint || '建议按结论、原因、下一步时间三段式温和回应。',
                aiSupplements: Array.isArray(p.aiSupplements) && p.aiSupplements.length > 0
                  ? p.aiSupplements
                  : ['高频同感集中在流程提效与工具顺手度', '希望看到明确的时间节点反馈'],
                dueAt: p.dueAt ? fmtAdminTime(p.dueAt) : '5个工作日内',
                remainingWorkdays: Number(p.remainingWorkdays ?? 3),
                isOverdue: Boolean(p.isOverdue || Number(p.remainingWorkdays ?? 3) < 0),
                nudgeCount: Number(p.nudgeCount || 0),
                lastNudgedAt: p.lastNudgedAt || 0,
                assignment: p.assignment || null,
                assignedByBp: Boolean(p.assignedByBp || p.assignment)
              };
            });
        }
        if (remote.triageState && typeof remote.triageState === 'object') {
          const remoteAssign = remote.triageState.assignments && typeof remote.triageState.assignments === 'object'
            ? remote.triageState.assignments : {};
          const remoteDismiss = remote.triageState.dismissals && typeof remote.triageState.dismissals === 'object'
            ? remote.triageState.dismissals : {};
          state.triage = {
            assignments: Object.assign({}, state.triage.assignments || {}, remoteAssign),
            dismissals: Object.assign({}, state.triage.dismissals || {}, remoteDismiss)
          };
          saveStoredTriage(state.triage);
        }
        if (Array.isArray(remote.repliedItems)) {
          localSeed.repliedItems = remote.repliedItems
            .filter(function (r) { return r && (isBp || r.targetType !== 'bp_whisper'); })
            .map(function (r, idx) {
              const rDeptId = r.deptId || (isAllBuScope ? 'dept_agent' : effScope);
              const rDeptMeta = getDeptMetaById(rDeptId);
              return {
                id: String(r.id || ('live_rep_' + idx)),
                targetId: String(r.targetId || ''),
                deptId: rDeptId,
                deptName: r.deptName || (rDeptMeta && rDeptMeta.name) || localSeed.deptInfo.name,
                responder: r.responder || r.managerRole || (rDeptMeta && rDeptMeta.lead) || localSeed.deptInfo.lead,
                statusTag: r.statusTag || '已回答',
                targetType: r.targetType || 'cluster',
                category: r.category || '团队共创',
                answeredRate: clampNum(r.answeredRate ?? r.helpfulPct ?? 84, 0, 100, 84),
                replyTitle: r.replyTitle || r.title || '整体回应',
                replyText: r.replyText || r.text || r.content || '',
                createdAt: fmtAdminTime(r.createdAt || r.timeAgo, r.createdAtTs)
              };
            });
        }

        // Strictly BP-exclusive arrays
        if (isBp) {
          if (Array.isArray(remote.bpWhispers)) {
            localSeed.bpWhispers = remote.bpWhispers.map(function (w) {
              const wMeta = getDeptMetaById(w.deptId);
              return Object.assign({}, w, {
                deptName: w.deptName || (wMeta && wMeta.name) || '部门团队',
                content: w.content || w.text || '',
                createdAt: fmtAdminTime(w.createdAt || w.timeAgo, w.createdAtTs),
                repliedAt: w.repliedAt ? fmtAdminTime(w.repliedAt) : ''
              });
            });
          }
          if (Array.isArray(remote.moderationQueue)) {
            localSeed.moderationQueue = remote.moderationQueue;
          }
          if (Array.isArray(remote.overdueMonitor)) {
            localSeed.overdueMonitor = remote.overdueMonitor;
          }
          loadBpCourtyardGovernance(true);
        } else {
          localSeed.bpWhispers = [];
          localSeed.moderationQueue = [];
          localSeed.overdueMonitor = [];
        }
      }

      if (mySeq !== _syncSeq) return;
      state.data = mergeLocalRepliesIntoData(localSeed);
      updateSyncIndicator('online');
      if (showManualToast) {
        showToast('🟢 已从实时服务端同步最新脱敏聚合数据 (' + state.lastSyncTime + ')');
      }
    } catch (_e) {
      if (mySeq !== _syncSeq) return;
      state.liveConnected = false;
      state.lastSyncTime = nowClock();
      state.data = localSeed;
      updateSyncIndicator('offline');
      if (showManualToast) {
        showToast('🟡 独立演示模式：已刷新内置全 BU 14 部门治理底座 (' + state.lastSyncTime + ')');
      }
    } finally {
      if (_activeSyncCtrl === syncCtrl) _activeSyncCtrl = null;
    }

    if (mySeq !== _syncSeq) return;
    renderApp();
    syncV30Extras(effScope);
  }

  async function syncV30Extras(effScope) {
    // Hydrate persistent triage state cleanly from backend
    try {
      const tr = await fetchJsonQuick('/api/oasis/admin/triage_state', { method: 'GET' }, 6000);
      if (tr && tr.ok) {
        state.triage = {
          assignments: tr.assignments || {},
          dismissals: tr.dismissals || {}
        };
        saveStoredTriage(state.triage);
        if (state.data) {
          // Re-apply triage against latest server data
          const fresh = Object.assign({}, state.data);
          // Re-attach dismissed items if any were restored
          if (Array.isArray(fresh.dismissedPendingItems) && fresh.dismissedPendingItems.length > 0) {
            fresh.pendingItems = (fresh.pendingItems || []).concat(fresh.dismissedPendingItems);
          }
          if (Array.isArray(fresh.dismissedIssues) && fresh.dismissedIssues.length > 0) {
            fresh.clusteredIssues = (fresh.clusteredIssues || []).concat(fresh.dismissedIssues);
          }
          state.data = mergeLocalRepliesIntoData(fresh);
          renderTopBarAndSidebar();
          renderMainCanvas();
        }
      }
    } catch (_e) { /* keep local triage */ }

    const scopeArg = effScope || getEffectiveScopeId();
    // 1. Trends (MoM default) — visible to Director, Dept Lead & BP (with strict <7人 fog protection)
    loadTrendsData(state.trendsGranularity || 'month', scopeArg);

    if (state.role !== 'bp') return;
    // 2. Announcements
    fetchJsonQuick('/api/oasis/announcements?includeRevoked=1', { method: 'GET' }, 6000)
      .then(function (res) {
        if (res && res.ok && Array.isArray(res.announcements)) {
          state.announcements = res.announcements;
          saveStoredAnnouncements(res.announcements);
          if (state.activeNav === 'bp_announce') renderMainCanvas();
        }
      })
      .catch(function () { /* keep local */ });
    // 3. Economy & Starlight Rewards config + Redemption Codes Ledger
    fetchJsonQuick('/api/oasis/economy_config', { method: 'GET' }, 6000)
      .then(function (res) {
        if (res && res.ok && res.config) {
          state.economyConfig = res.config;
          saveStoredEconomyConfig(res.config);
          if (state.activeNav === 'bp_economy') renderMainCanvas();
        }
      })
      .catch(function () { /* keep local */ });
    loadRedemptionCodes(false);
    // 4. Operations Data Agent
    fetchJsonQuick('/api/oasis/admin/ops_agent', { method: 'GET' }, 6000)
      .then(function (res) {
        if (res && res.ok && Array.isArray(res.modules)) {
          state.opsAgentData = res;
          if (state.activeNav === 'bp_agent') renderMainCanvas();
        }
      })
      .catch(function () { /* keep fallback */ });
  }

  let _redeemSeq = 0;
  async function loadRedemptionCodes(showManualToast) {
    if (state.role !== 'bp') return;
    const seq = ++_redeemSeq;
    state.redemptionLoading = true;
    if (state.activeNav === 'bp_economy') renderMainCanvas();
    try {
      const res = await fetchJsonQuick('/api/oasis/admin/redemption_codes?role=hrbp', { method: 'GET' }, 6000);
      if (seq !== _redeemSeq) return;
      if (res && res.ok && Array.isArray(res.codes)) {
        state.redemptionCodes = res.codes;
        state.redemptionStats = {
          totalCount: Number(res.totalCount ?? res.codes.length),
          issuedCount: Number(res.issuedCount ?? res.codes.filter(function (c) { return c.status === 'issued'; }).length),
          claimedCount: Number(res.claimedCount ?? res.codes.filter(function (c) { return c.status === 'claimed'; }).length)
        };
        if (showManualToast) {
          showToast('🎁 已刷新最新兑换码核销台（共 ' + state.redemptionCodes.length + ' 条）');
        }
      }
    } catch (_e) {
      if (seq !== _redeemSeq) return;
      if (showManualToast) showToast('⚠️ 暂无法拉取兑换码核销台，请确认后端服务在线', true);
    } finally {
      if (seq === _redeemSeq) {
        state.redemptionLoading = false;
        if (state.activeNav === 'bp_economy') renderMainCanvas();
      }
    }
  }

  let _trendsSeq = 0;
  async function loadTrendsData(granularity, scopeId) {
    const seq = ++_trendsSeq;
    const gran = granularity === 'week' ? 'week' : 'month';
    const eff = scopeId || getEffectiveScopeId();
    state.trendsGranularity = gran;
    try {
      const qs = new URLSearchParams({
        granularity: gran,
        deptId: eff === 'all_bu' ? 'all_bu' : eff,
        role: getResponderRoleCode()
      });
      const res = await fetchJsonQuick('/api/oasis/admin/trends?' + qs.toString(), { method: 'GET' }, 6000);
      if (seq !== _trendsSeq) return;
      if (res && res.ok) {
        state.trendsData = res;
        state.trendsSelectedIdx = Array.isArray(res.series) && res.series.length > 0 ? res.series.length - 1 : -1;
        if (state.activeNav === 'overview' || (state.role === 'bp' && state.activeNav === 'bp_trends')) {
          renderMainCanvas();
        }
        return;
      }
    } catch (_e) { /* fallback below */ }
    if (seq !== _trendsSeq) return;
    const fb = buildFallbackTrends(gran, eff);
    state.trendsData = fb;
    state.trendsSelectedIdx = fb.series.length - 1;
    if (state.activeNav === 'overview' || (state.role === 'bp' && state.activeNav === 'bp_trends')) {
      renderMainCanvas();
    }
  }

  function updateSyncIndicator(status) {
    const dot = document.getElementById('syncDotIndicator');
    const txt = document.getElementById('syncTextIndicator');
    if (!dot || !txt) return;
    dot.className = 'sync-dot';
    if (status === 'syncing') {
      dot.classList.add('syncing');
      txt.textContent = '🔄 同步中…';
    } else if (status === 'online') {
      txt.textContent = '🔄 实时同步 · ' + (state.lastSyncTime || '在线');
    } else {
      dot.classList.add('offline');
      txt.textContent = '🔄 内置底座 · ' + (state.lastSyncTime || '离线可用');
    }
  }

  function showToast(msg, isWarn) {
    const box = document.getElementById('wtToastContainer');
    if (!box) return;
    while (box.children.length >= 2) {
      box.removeChild(box.firstElementChild);
    }
    const el = document.createElement('div');
    el.className = 'wt-toast' + (isWarn ? ' warn' : '');
    el.textContent = String(msg || '');
    box.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3000);
  }

  // -------------------------------------------------------------------------
  // 6. Reusable UI Component Renderers
  // -------------------------------------------------------------------------
  function renderFogMaskCard(deptInfo, customContext) {
    const count = clampNum(deptInfo && deptInfo.memberCount, 0, 99, 5);
    const name = deptDisplayName(deptInfo) || '当前小团队';
    const lang = getAdminLang();
    const ctxNote = customContext || (
      lang === 'en'
        ? 'aggregate overview, climate metrics, issue clusters & quarterly survey scores'
        : (lang === 'ja' ? '統計概況・組織風土スコア・課題クラスタ・四半期調査数値' : '统计概览、三维氛围分布、聚类问题与季度调研分值')
    );
    const descHtml = lang === 'en'
      ? ('Selected team [' + esc(name) + '] has <strong>' + count + ' members</strong>, below the <strong>7-member privacy threshold</strong>.<br/>To prevent personal inference, ' + esc(ctxNote) + ' are strictly masked (' + esc(fogBadgeLabel()) + ').')
      : (lang === 'ja'
          ? ('選択中の【' + esc(name) + '】は <strong>' + count + ' 名</strong>のため、<strong>7名匿名しきい値</strong>未満です。<br/>個人特定を防ぐため、' + esc(ctxNote) + 'は強制的に「' + esc(fogBadgeLabel()) + '」で非表示となります。')
          : ('当前选中的【' + esc(name) + '】共 <strong>' + count + ' 人</strong>，未达到 <strong>7 人最小匿名聚合阈值</strong>。<br/>为防止通过寥寥几句措辞猜出是谁写的，本团队的' + esc(ctxNote) + '已强制隐藏（' + esc(fogBadgeLabel()) + '）。'));
    return (
      '<div class="fog-mask-card" role="region" aria-label="' + esc(fogBadgeLabel()) + '">' +
        '<div class="fog-mask-inner">' +
          '<h3 class="fog-mask-title">' + esc(at('fogTitle')) + '</h3>' +
          '<p class="fog-mask-desc">' + descHtml + '</p>' +
          '<div class="fog-mask-reassure">' + esc(at('fogReassure')) + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function slaBadgeHtml(item) {
    const rem = Number(item.remainingWorkdays ?? 3);
    if (item.isOverdue || rem < 0) {
      return '<span class="pill pill-red">🚨 超时 ' + Math.max(1, Math.abs(rem)) + ' 天</span>';
    }
    if (rem === 0) {
      return '<span class="pill pill-amber">⏰ 今天截止（第 5 个工作日）</span>';
    }
    if (rem === 1) {
      return '<span class="pill pill-amber">⏰ 剩 1 个工作日</span>';
    }
    return '<span class="pill pill-green">🟢 剩 ' + rem + ' 个工作日</span>';
  }

  function renderInlineAssignBox(itemId, defaultDeptId) {
    if (state.role !== 'bp' || state.assignOpenItemId !== String(itemId)) return '';
    const options = getAssignableLeadOptions();
    const curAssign = getTriageAssignment(itemId);
    const selDept = (curAssign && curAssign.targetDept) || (defaultDeptId && defaultDeptId !== 'all_bu' && defaultDeptId !== 'all' ? defaultDeptId : 'dept_agent');
    const curNote = (curAssign && curAssign.note) || '';
    const safeDomId = String(itemId).replace(/[^a-zA-Z0-9_-]/g, '_');

    return (
      '<div class="assign-inline-box" data-assign-box="' + esc(itemId) + '">' +
        '<span style="font-size:0.79rem;font-weight:700;color:#3730a3;">📤 选择承接负责人：</span>' +
        '<select id="assignSelect_' + esc(safeDomId) + '" class="assign-inline-select" aria-label="选择部门与负责人">' +
          options.map(function (opt) {
            const sel = opt.deptId === selDept ? ' selected' : '';
            return '<option value="' + esc(opt.deptId) + '" data-lead="' + esc(opt.lead) + '"' + sel + '>' + esc(opt.lead) + '</option>';
          }).join('') +
        '</select>' +
        '<input type="text" id="assignNote_' + esc(safeDomId) + '" class="assign-inline-note" placeholder="可选：给负责人的简短协作备注（如本周五前同步）" value="' + esc(curNote) + '" />' +
        '<button type="button" class="btn-primary" data-action="confirm-assign" data-item-id="' + esc(itemId) + '" data-dom-id="' + esc(safeDomId) + '">✓ 确认分配</button>' +
        '<button type="button" class="btn-outline" data-action="cancel-assign">取消</button>' +
      '</div>'
    );
  }

  function renderDismissedArchiveDrawer(dismissedList, sectionLabel) {
    const list = Array.isArray(dismissedList) ? dismissedList : [];
    if (list.length === 0) return '';
    return (
      '<details class="dismissed-archive-details">' +
        '<summary>🙈 已忽略归档 (' + list.length + ') — 点击展开查看或一键恢复至' + esc(sectionLabel || '待办') + '</summary>' +
        '<div class="dismissed-archive-list">' +
          list.map(function (item) {
            const idKey = String(item.targetId || item.clusterId || item.itemId || '');
            return (
              '<div class="dismissed-row">' +
                '<div style="min-width:0;flex:1 1 260px;">' +
                  '<span class="pill pill-slate" style="margin-right:6px;">' + esc(item.deptName || '部门团队') + '</span>' +
                  '<strong>' + esc(item.title || '已归档事项') + '</strong>' +
                '</div>' +
                '<button type="button" class="btn-outline" data-action="restore-item" data-item-id="' + esc(idKey) + '">↩️ 恢复</button>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
      '</details>'
    );
  }

  function renderPendingQueueCard(limitCount) {
    const d = state.data;
    if (!d) return '';
    const isBp = state.role === 'bp';
    const items = (d.pendingItems || []).filter(function (p) {
      return isBp || p.targetType !== 'bp_whisper';
    });
    const dismissedList = (d.dismissedPendingItems || []).filter(function (p) {
      return isBp || p.targetType !== 'bp_whisper';
    });
    const shown = limitCount ? items.slice(0, limitCount) : items;

    return (
      '<section class="mod-card urgent-top">' +
        '<div class="mod-head">' +
          '<div>' +
            '<h2 class="mod-title">' +
              esc(at('kpiPendingHeading')) + ' · <span style="color:#dc2626;">' + items.length + '</span>' +
              '<span class="pill pill-blue">' + esc(at('kpiSlaPill')) + '</span>' +
            '</h2>' +
            '<p class="mod-sub">' +
              (isBp
                ? 'BP 分流闭环：可直接立即回应（含 AI 帮写）、分配给对应部门负责人并催办，或将无需回应事项移出待办'
                : '被 @指定、BP 分配及高同感聚类建议，请在 5 个工作日内给出真诚整体回复（也可将无需回应项移出待办）') +
            '</p>' +
          '</div>' +
          '<div class="badge-row">' +
            '<span class="pill pill-slate">' + esc(at('kpiAvgReply')) + ' ' + fmtNum(d.avgReplyWorkdays, 1) + ' ' + esc(at('kpiWorkdays')) + '</span>' +
            '<span class="pill pill-green">' + esc(at('kpiAnswered')) + ' ' + clampNum(d.answeredRatePct, 0, 100, 82) + '%</span>' +
          '</div>' +
        '</div>' +
        (shown.length === 0
          ? '<div style="padding:16px;background:#f8fafc;border-radius:8px;color:#475569;text-align:center;">🎉 当前团队 5 个工作日内待回应事项已全部清零！</div>'
          : '<div class="pending-list">' +
              shown.map(function (item) {
                const isWhisper = item.targetType === 'bp_whisper';
                const isHrbpTopic = !isWhisper && isHrbpTargetItem(item);
                const assignInfo = item.assignment || getTriageAssignment(item.targetId, item.itemId);
                const pDeptFallback = (d.deptInfo.id === 'all_bu' || d.deptInfo.id === 'all') ? 'dept_agent' : d.deptInfo.id;
                const pDeptId = (assignInfo && assignInfo.targetDept) || ((item.deptId && item.deptId !== 'all' && item.deptId !== 'all_bu') ? item.deptId : pDeptFallback);
                const effectiveLead = (assignInfo && assignInfo.targetLead) || item.lead || d.deptInfo.lead;

                let typePillHtml = '';
                if (isWhisper) {
                  typePillHtml = '<span class="pill pill-purple">🔒 私密悄悄话 · 员工回音匣</span>';
                } else if (isHrbpTopic) {
                  typePillHtml = '<span class="pill pill-blue">📣 @组织HRBP 共性议题</span>';
                } else if (item.targetType === 'mention') {
                  typePillHtml = '<span class="pill pill-blue">📣 ' + esc(item.mentionTarget || '@负责人') + '</span>';
                } else {
                  typePillHtml = '<span class="pill pill-blue">🔥 同感 ' + clampNum(item.resonanceCount, 1, 9999, 1) + ' 人 · 聚合议题</span>';
                }

                let assignBadgeHtml = '';
                if (assignInfo) {
                  assignBadgeHtml = isBp
                    ? '<span class="pill pill-indigo">📤 已分配给 · ' + esc(assignInfo.targetLead) + '</span>'
                    : '<span class="pill pill-indigo">📩 BP 分配' + (assignInfo.note ? (' · ' + esc(assignInfo.note.slice(0, 24))) : '') + '</span>';
                }

                let actionBtnHtml = '';
                if (isBp) {
                  const nudged = Number(item.nudgeCount || 0) > 0 || isItemNudged(item.targetId);
                  const replyLabel = isWhisper
                    ? '💌 回复至回音匣'
                    : (isHrbpTopic ? '✍️ HRBP 回应共性议题' : '💬 立即回应');
                  const showNudgeBtn = Boolean(assignInfo || (!isWhisper && !isHrbpTopic));

                  actionBtnHtml =
                    '<div class="triage-actions-row">' +
                      '<button type="button" class="btn-primary" data-action="open-reply-drawer" data-target-id="' + esc(item.targetId) + '">' +
                        replyLabel +
                      '</button>' +
                      '<button type="button" class="btn-assign" data-action="toggle-assign-box" data-item-id="' + esc(item.targetId) + '">' +
                        (assignInfo ? '📤 改派负责人' : '📤 分配给负责人') +
                      '</button>' +
                      (showNudgeBtn
                        ? '<button type="button" class="btn-orange-nudge" data-action="bp-nudge" data-dept-id="' + esc(pDeptId) + '" data-target-id="' + esc(item.targetId) + '" data-lead="' + esc(effectiveLead) + '">' +
                            (nudged ? ('✓ 已催办' + (item.nudgeCount > 1 ? ' (' + item.nudgeCount + '次)' : '')) : '🔔 催办') +
                          '</button>'
                        : '') +
                      '<button type="button" class="btn-ghost-dismiss" data-action="dismiss-item" data-item-id="' + esc(item.targetId) + '">' +
                        '🙈 不回应（移出待办）' +
                      '</button>' +
                    '</div>';
                } else {
                  actionBtnHtml =
                    '<div class="triage-actions-row">' +
                      '<button type="button" class="btn-primary" data-action="open-reply-drawer" data-target-id="' + esc(item.targetId) + '">' +
                        '✍️ 整体回复' +
                      '</button>' +
                      '<button type="button" class="btn-ghost-dismiss" data-action="dismiss-item" data-item-id="' + esc(item.targetId) + '">' +
                        '🙈 不回应（移出待办）' +
                      '</button>' +
                    '</div>';
                }

                return (
                  '<div class="pending-row">' +
                    '<div class="pending-row-main">' +
                      '<div class="badge-row">' +
                        slaBadgeHtml(item) +
                        typePillHtml +
                        assignBadgeHtml +
                        '<span class="pill pill-slate">' + esc(item.deptName || d.deptInfo.name) + ' · ' + esc(item.category) + '</span>' +
                      '</div>' +
                      '<h3 class="pending-item-title">' + esc(item.title) + '</h3>' +
                      '<p class="pending-item-desc">' + esc(item.summary) + '</p>' +
                    '</div>' +
                    '<div>' + actionBtnHtml + '</div>' +
                    renderInlineAssignBox(item.targetId, pDeptId) +
                  '</div>'
                );
              }).join('') +
            '</div>') +
        renderDismissedArchiveDrawer(dismissedList, '待我回应') +
      '</section>'
    );
  }

  // Module 1: 1. 组织氛围体检 (3 Dimensions ONLY: 风气 · 士气 · 心气(信心))
  function renderModule1Climate() {
    const d = state.data;
    if (!d) return '';
    if (d.isFogLocked) {
      return (
        '<section class="mod-card">' +
          '<div class="mod-head"><h2 class="mod-title">1. 组织氛围体检（风气 · 士气 · 心气）</h2></div>' +
          renderFogMaskCard(d.deptInfo, '三维组织氛围体检读数') +
        '</section>'
      );
    }

    const tDisp = treeStateDisplay(d.treeStateMeta.state);
    const activeDim = (d.dimensions || []).find(function (x) { return x.id === state.expandedDimId; });
    const moodSum = d.dailyMoodSummary || null;
    const moodItems = [
      { key: 'super_high', emoji: '🔥', label: '状态拉满', cls: 'mood-pill-high' },
      { key: 'good', emoji: '😊', label: '元气满满', cls: 'mood-pill-good' },
      { key: 'neutral', emoji: '😌', label: '平稳推进', cls: 'mood-pill-neutral' },
      { key: 'tired', emoji: '😮‍💨', label: '略感疲惫', cls: 'mood-pill-tired' },
      { key: 'stressed', emoji: '🫠', label: '压力偏大', cls: 'mood-pill-stress' }
    ];
    let moodStripHtml = '';
    if (moodSum) {
      if (moodSum.fogMasked) {
        moodStripHtml =
          '<div class="mood-summary-strip is-fog">' +
            '<span class="fog-inline-cell">🌫️ 雾中保护 · 不足 7 人团队隐藏每日心情分布统计</span>' +
          '</div>';
      } else {
        const dist7 = moodSum.last7dDistribution || {};
        const distToday = moodSum.todayDistribution || {};
        const totalToday = clampNum(moodSum.todayTotal, 0, 999999, 0);
        const total7d = clampNum(moodSum.last7dTotal, 0, 999999, 0);
        const posPctText = moodSum.positivePct !== null && moodSum.positivePct !== undefined
          ? ('近7日正向 ' + clampNum(moodSum.positivePct, 0, 100, 0) + '%')
          : '等待今日首批匿名打卡';
        moodStripHtml =
          '<div class="mood-summary-strip" id="dailyMoodSummaryStrip">' +
            '<div class="mood-strip-head">' +
              '<span class="mood-strip-title">🌤️ 匿名每日心情汇总（今日 ' + totalToday + ' · 近7日 ' + total7d + ' 人次）</span>' +
              '<span class="pill pill-green">' + esc(posPctText) + '</span>' +
            '</div>' +
            '<div class="mood-pill-list">' +
              moodItems.map(function (m) {
                const cToday = clampNum(distToday[m.key], 0, 99999, 0);
                const c7 = clampNum(dist7[m.key], 0, 99999, 0);
                return (
                  '<span class="mood-pill-item ' + m.cls + '" title="今日 ' + cToday + ' / 近7日 ' + c7 + '">' +
                    '<span>' + m.emoji + ' ' + esc(m.label) + '</span>' +
                    '<strong>' + c7 + '</strong>' +
                    (cToday > 0 ? '<em class="mood-today-tag">今+' + cToday + '</em>' : '') +
                  '</span>'
                );
              }).join('') +
            '</div>' +
          '</div>';
      }
    }

    return (
      '<section class="mod-card">' +
        '<div class="mod-head">' +
          '<div>' +
            '<h2 class="mod-title">' +
              esc(at('kpiClimateHeading')) +
              '<span class="pill ' + tDisp.pillCls + '">' + tDisp.emoji + ' ' + esc(tDisp.label) + '</span>' +
            '</h2>' +
            '<p class="mod-sub">' + esc(at('kpiClimateSub')) + '</p>' +
          '</div>' +
          '<span class="pill pill-slate">近 60 天心声 ' + clampNum(d.treeStateMeta.totalPosts60d, 0, 99999, 0) + ' 条 · 建设性 ' + clampNum(d.treeStateMeta.constructivePct, 0, 100, 88) + '%</span>' +
        '</div>' +
        moodStripHtml +

        '<div class="climate-three-grid">' +
          (d.dimensions || []).map(function (dim) {
            if (dim.fogMasked || (Number(dim.postCount || 10) < 7 && d.deptInfo.memberCount < 12)) {
              return '<div class="climate-card"><div class="fog-inline-cell">🌫️ ' + esc(fogBadgeLabel()) + '</div></div>';
            }
            const band = climateBand(dim.score, dim.status);
            const isExp = state.expandedDimId === dim.id;
            return (
              '<article class="climate-card' + (isExp ? ' expanded' : '') + '">' +
                '<div>' +
                  '<div class="climate-card-head">' +
                    '<span class="climate-dim-title">' + esc(dimDisplayName(dim.id, dim.name)) + '</span>' +
                    '<span class="pill ' + band.pillCls + '">' + esc(band.label) + '</span>' +
                  '</div>' +
                  '<!-- 3-Segment Status Bar -->' +
                  '<div class="seg3-bar" aria-label="三段状态条">' +
                    '<div class="seg3-cell' + (band.key === 'alert' ? ' active-red' : '') + '">需要关注</div>' +
                    '<div class="seg3-cell' + (band.key === 'bumpy' ? ' active-amber' : '') + '">有点颠</div>' +
                    '<div class="seg3-cell' + (band.key === 'steady' ? ' active-green' : '') + '">稳</div>' +
                  '</div>' +
                  '<div class="climate-metrics-strip">' +
                    '<span>💚 “答到了” <strong>' + clampNum(dim.answeredPct, 0, 100, 82) + '%</strong></span>' +
                    '<span>·</span>' +
                    '<span>⏱️ 平均回应 <strong>' + fmtNum(dim.avgReplyDays ?? 1.8, 1) + ' 个工作日</strong></span>' +
                  '</div>' +
                  '<p class="climate-summary-txt">' + esc(dim.problemSummary) + '</p>' +
                '</div>' +
                '<div style="display:flex;justify-content:space-between;align-items:center;padding-top:8px;border-top:1px dashed #e2e8f0;">' +
                  '<span style="font-size:0.76rem;color:#64748b;">Q4 问卷对照：' + fmtNum(dim.surveyScore) + ' 分</span>' +
                  '<button type="button" class="btn-outline' + (isExp ? ' active' : '') + '" data-action="toggle-climate-dim" data-dim-id="' + esc(dim.id) + '">' +
                    (isExp ? '收起详情 ▴' : '展开详情 ▾') +
                  '</button>' +
                '</div>' +
              '</article>'
            );
          }).join('') +
        '</div>' +

        (activeDim
          ? '<div class="climate-expand-box">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
                '<strong>🔍 【' + esc(activeDim.name) + '】下钻归因与脱敏心声依据</strong>' +
                '<button type="button" class="btn-outline" data-action="toggle-climate-dim" data-dim-id="' + esc(activeDim.id) + '">✕ 关闭</button>' +
              '</div>' +
              '<div class="three-col-grid">' +
                '<div class="info-subcard"><h4>1. 看到的核心现象</h4><p>' + esc(activeDim.problemSummary) + '</p></div>' +
                '<div class="info-subcard"><h4>2. AI 归因分析</h4><p>' + esc(activeDim.aiRootCause) + '</p></div>' +
                '<div class="info-subcard"><h4>3. 建议关注方向（供参考）</h4><p>' + esc(activeDim.aiSuggestion) + '</p></div>' +
              '</div>' +
              '<div style="margin-top:10px;font-size:0.83rem;color:#334155;background:#fff;padding:10px 14px;border-radius:8px;border:1px solid #e2e8f0;">' +
                '<strong>📄 脱敏匿名依据摘要：</strong> ' +
                (activeDim.anonymizedQuotes || []).map(function (q, idx) {
                  return '【摘录' + (idx + 1) + '】' + esc(q);
                }).join(' ｜ ') +
              '</div>' +
            '</div>'
          : '') +
      '</section>'
    );
  }

  // Module 2: 2. 本周问题 (Severity P0 > P1 > P2, 3 Steps ONLY: 1.问题 -> 2.原因 -> 3.建议 + 看依据▾)
  function renderModule2Issues() {
    const d = state.data;
    if (!d) return '';
    if (d.isFogLocked) {
      return (
        '<section class="mod-card">' +
          '<div class="mod-head"><h2 class="mod-title">2. 本周问题（1.问题 → 2.原因 → 3.建议）</h2></div>' +
          renderFogMaskCard(d.deptInfo, '高频问题聚类与原声摘要') +
        '</section>'
      );
    }

    const cats = ['ALL', 'AI工具与配额', '跨部门协作', '工程效能', '团队成长'];
    const allIssues = d.clusteredIssues || [];
    const filtered = allIssues.filter(function (iss) {
      return state.issueCatFilter === 'ALL' || iss.sourceCategory === state.issueCatFilter;
    });

    return (
      '<section class="mod-card">' +
        '<div class="mod-head">' +
          '<div>' +
            '<h2 class="mod-title">2. 本周问题 <span class="pill pill-slate">P0 &gt; P1 &gt; P2</span></h2>' +
            '<p class="mod-sub">三步洞察：1.问题 → 2.原因（AI聚类）→ 3.建议 · 展开「看依据」查心理学模型与脱敏摘要</p>' +
          '</div>' +
          '<div class="badge-row">' +
            cats.map(function (c) {
              const label = c === 'ALL' ? '全部来源' : c;
              return '<button type="button" class="btn-outline' + (state.issueCatFilter === c ? ' active' : '') + '" data-action="filter-issue-cat" data-cat="' + esc(c) + '">' + esc(label) + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +

        (filtered.length === 0
          ? '<div style="padding:20px;text-align:center;color:#64748b;background:#f8fafc;border-radius:8px;">该分类下本周暂无高共鸣聚集问题</div>'
          : filtered.map(function (iss) {
              const sev = safeSeverity(iss.severity);
              const psych = getPsychBasisForCategory(iss.sourceCategory, sev);
              const isReplied = iss.replyStatus === 'replied';
              const isHrbpTopic = isHrbpTargetItem(iss);
              const issDeptId = iss.deptId || ((d.deptInfo.id === 'all_bu' || d.deptInfo.id === 'all') ? 'dept_agent' : d.deptInfo.id);
              const issDeptMeta = getDeptMetaById(issDeptId);
              const issAssign = iss.assignment || getTriageAssignment(iss.clusterId, 'cluster_' + issDeptId + '_' + iss.clusterId);
              const issLead = (issAssign && issAssign.targetLead) || (issDeptMeta && issDeptMeta.lead) || d.deptInfo.lead || '本部门负责人';
              const issEffDept = (issAssign && issAssign.targetDept) || issDeptId;

              let issueActionHtml = '';
              if (isReplied) {
                issueActionHtml = '<span class="pill pill-green">✓ 已整体回应</span>';
              } else if (state.role === 'bp') {
                const nudged = Number(iss.nudgeCount || 0) > 0 || isItemNudged(iss.clusterId);
                issueActionHtml =
                  '<div class="triage-actions-row">' +
                    '<button type="button" class="btn-primary" data-action="open-reply-from-issue" data-cluster-id="' + esc(iss.clusterId) + '">' +
                      (isHrbpTopic ? '✍️ HRBP 回应共性议题' : '💬 立即回应') +
                    '</button>' +
                    '<button type="button" class="btn-assign" data-action="toggle-assign-box" data-item-id="' + esc(iss.clusterId) + '">' +
                      (issAssign ? '📤 改派负责人' : '📤 分配给负责人') +
                    '</button>' +
                    ((issAssign || !isHrbpTopic)
                      ? '<button type="button" class="btn-orange-nudge" data-action="bp-nudge" data-dept-id="' + esc(issEffDept) + '" data-target-id="' + esc(iss.clusterId) + '" data-lead="' + esc(issLead) + '">' +
                          (nudged ? '✓ 已催办' : '🔔 催办') +
                        '</button>'
                      : '') +
                    '<button type="button" class="btn-ghost-dismiss" data-action="dismiss-item" data-item-id="' + esc(iss.clusterId) + '">🙈 不回应</button>' +
                  '</div>';
              } else {
                issueActionHtml =
                  '<div class="triage-actions-row">' +
                    '<button type="button" class="btn-outline" data-action="open-reply-from-issue" data-cluster-id="' + esc(iss.clusterId) + '">💬 去整体回复 →</button>' +
                    '<button type="button" class="btn-ghost-dismiss" data-action="dismiss-item" data-item-id="' + esc(iss.clusterId) + '">🙈 不回应</button>' +
                  '</div>';
              }

              return (
                '<article class="issue-card-v17 sev-' + sev + '">' +
                  '<div class="issue-steps-3">' +
                    '<!-- Step 1: 1. 问题 -->' +
                    '<div class="step-cell">' +
                      '<div>' +
                        '<div class="step-kicker">' +
                          '<span>1. 问题</span>' +
                          '<span class="pill ' + sevPillClass(sev) + '">' + esc(sevLabel(sev)) + '</span>' +
                        '</div>' +
                        '<div class="badge-row">' +
                          '<span class="pill pill-amber">🔥 同感 ' + clampNum(iss.resonanceTotal, 1, 99999, 15) + ' 人</span>' +
                          '<span class="pill pill-slate">' + esc(iss.sourceCategory) + '</span>' +
                          (isHrbpTopic ? '<span class="pill pill-blue">📣 @组织HRBP</span>' : '') +
                          (issAssign
                            ? (state.role === 'bp'
                                ? '<span class="pill pill-indigo">📤 已分配给 · ' + esc(issAssign.targetLead) + '</span>'
                                : '<span class="pill pill-indigo">📩 BP 分配</span>')
                            : '') +
                        '</div>' +
                        '<h3 class="pending-item-title" style="margin-top:6px;">' + esc(iss.title) + '</h3>' +
                      '</div>' +
                      '<div style="margin-top:10px;">' + issueActionHtml + '</div>' +
                      renderInlineAssignBox(iss.clusterId, issEffDept) +
                    '</div>' +

                    '<!-- Step 2: 2. 原因 (AI 主题聚类标签) -->' +
                    '<div class="step-cell">' +
                      '<div>' +
                        '<div class="step-kicker"><span>2. 原因（AI 主题聚类标签）</span></div>' +
                        '<div class="cluster-tag-row">' +
                          (iss.keywords || []).map(function (kw) {
                            return '<span class="cluster-tag">#' + esc(kw) + '</span>';
                          }).join('') +
                        '</div>' +
                        '<p class="pending-item-desc" style="color:#334155;">' + esc(iss.aiCause) + '</p>' +
                      '</div>' +
                    '</div>' +

                    '<!-- Step 3: 3. 建议 (Strictly NO Step 4!) -->' +
                    '<div class="step-cell">' +
                      '<div>' +
                        '<div class="step-kicker"><span>3. 建议（供管理参考）</span></div>' +
                        '<p class="pending-item-desc" style="color:#334155;">' + esc(iss.aiSuggestion) + '</p>' +
                      '</div>' +
                    '</div>' +
                  '</div>' +

                  '<!-- Expandable 看依据 ▾ -->' +
                  '<div class="issue-basis-bar">' +
                    '<details class="issue-basis-details">' +
                      '<summary>看依据 ▾（组织心理学模型 + 脱敏摘要）</summary>' +
                      '<div class="basis-two-col">' +
                        '<div class="info-subcard">' +
                          '<h4>📚 组织心理学依据：' + esc(psych.modelName) + '</h4>' +
                          '<p>' + esc(psych.explanation) + '</p>' +
                        '</div>' +
                        '<div class="info-subcard">' +
                          '<h4>📄 脱敏摘要（聚合 ' + clampNum(iss.postCount, 1, 999, 5) + ' 条，隐去身份特征）</h4>' +
                          '<p>' +
                            ((iss.anonymizedSamples && iss.anonymizedSamples.length > 0)
                              ? iss.anonymizedSamples.map(function (s) { return esc(s); }).join('<br/>')
                              : '已汇总多条高频同感反馈，仅提取共性事实，不展示可识别个人文风的原句。') +
                          '</p>' +
                        '</div>' +
                      '</div>' +
                    '</details>' +
                  '</div>' +
                '</article>'
              );
            }).join('')) +
        renderDismissedArchiveDrawer(d.dismissedIssues || [], '本周问题') +
      '</section>'
    );
  }

  // Module 3: 3. 季度调研数据对照（BP 专属上传拆分；总监/负责人仅只读查看数据与摘要）
  function renderModule3Survey(showFullSplitTable) {
    const d = state.data;
    if (!d) return '';
    if (d.isFogLocked) {
      return (
        '<section class="mod-card">' +
          '<div class="mod-head"><h2 class="mod-title">3. 季度调研数据对照</h2></div>' +
          renderFogMaskCard(d.deptInfo, '季度调研分值与变化趋势') +
        '</section>'
      );
    }

    const baseQs = d.quarterlySurvey || {};
    const savedSurvey = loadStoredSurvey();
    const hasCustomUploadedSurvey = Boolean((savedSurvey && savedSurvey.isCustomUpload) || baseQs.isDemoBaseline === false);
    // Red Box 3 Iron Rule: ONLY BP (`role === 'bp'`) can see and use CSV/JSON survey upload!
    const canUploadSurvey = state.role === 'bp';
    const canViewSplitTable = showFullSplitTable && (state.role === 'bp' || (state.role === 'director' && d.scopeId === 'all_bu'));
    const rows = buildSurveySplitTableRows(baseQs.quarter || '2026 Q4');

    let qs = Object.assign({}, baseQs);
    if (savedSurvey && savedSurvey.isCustomUpload && savedSurvey.byDept) {
      if (d.scopeId !== 'all_bu' && savedSurvey.byDept[d.scopeId]) {
        const ov = savedSurvey.byDept[d.scopeId];
        qs = Object.assign({}, qs, {
          ethosScore: ov.ethosScore ?? qs.ethosScore,
          moraleScore: ov.moraleScore ?? qs.moraleScore,
          confidenceScore: ov.confidenceScore ?? qs.confidenceScore,
          aiAdoptionScore: ov.aiAdoptionScore ?? qs.aiAdoptionScore,
          responseRate: ov.responseRate ?? qs.responseRate,
          orgLead: ov.orgLead || qs.orgLead
        });
      } else if (d.scopeId === 'all_bu') {
        const stdRows = rows.filter(function (r) { return !r.isFog; });
        if (stdRows.length > 0) {
          const avg = function (key) {
            const sum = stdRows.reduce(function (a, r) { return a + Number(r[key] || 0); }, 0);
            return Math.round((sum / stdRows.length) * 10) / 10;
          };
          qs = Object.assign({}, qs, {
            ethosScore: avg('ethosScore'),
            moraleScore: avg('moraleScore'),
            confidenceScore: avg('confidenceScore'),
            aiAdoptionScore: avg('aiAdoptionScore'),
            responseRate: avg('responseRate')
          });
        }
      }
    }

    const moraleScoreVal = Number(qs.moraleScore ?? 79);
    const deltaMoraleVal = clampNum(qs.deltaMorale ?? -4, -99, 99, -4);
    const moralePillCls = deltaMoraleVal < 0 ? 'pill-amber' : 'pill-green';
    const moraleDeltaTxt = (deltaMoraleVal > 0 ? '+' : '') + deltaMoraleVal;
    const moraleTagTxt = (deltaMoraleVal < 0 && moraleScoreVal < 83)
      ? ' 有点颠'
      : (deltaMoraleVal >= 0 ? ' 稳步回暖' : '');

    return (
      '<section class="mod-card">' +
        '<div class="mod-head">' +
          '<div>' +
            '<h2 class="mod-title">' +
              '3. 季度调研数据对照（' + esc(qs.quarter || '2026 Q4') + '）' +
              (hasCustomUploadedSurvey
                ? '<span class="pill pill-green">✅ 已载入真实调研数据（已覆盖示例基准）</span>'
                : '<span class="pill pill-amber demo-baseline-badge">[示例基准数据]' + (canUploadSurvey ? ' 上传真实 CSV/JSON 后自动覆盖' : ' 由 BP 维护同步') + '</span>') +
            '</h2>' +
            '<p class="mod-sub">' +
              (state.role === 'dept_lead'
                ? '单部门权限（只读查看）：仅展示【' + esc(d.deptInfo.name) + '】本部门季度调研数据与变化摘要'
                : (state.role === 'director'
                    ? '管理视角（只读查看）：查看全 BU 及所选团队季度调研数据对照与 AI 归因摘要'
                    : 'BP 专属管理：打通季度调研数据与日常心声，支持上传 CSV/JSON 按 14 部门权限自动拆分与导出')) +
            '</p>' +
          '</div>' +
          '<div class="badge-row">' +
            '<button type="button" class="btn-outline" data-action="export-survey-csv" data-dept-id="' + esc(d.scopeId === 'all_bu' ? '' : d.scopeId) + '">' +
              '⬇️ ' + (d.scopeId === 'all_bu' ? '按部门负责人导出 CSV' : '导出本团队 CSV') +
            '</button>' +
          '</div>' +
        '</div>' +

        '<div class="three-col-grid" style="margin-bottom:' + ((canUploadSurvey || canViewSplitTable) ? '14px' : '0') + ';">' +
          '<div class="info-subcard">' +
            '<h4>📊 1. 季度调研变化 (Delta)</h4>' +
            '<p>' +
              '· 风气：<strong>' + fmtNum(qs.ethosScore) + '</strong> <span class="pill pill-green">+' + clampNum(Math.abs(qs.deltaEthos || 3), 0, 99, 3) + '</span><br/>' +
              '· 士气：<strong>' + fmtNum(qs.moraleScore) + '</strong> <span class="pill ' + moralePillCls + '">' + moraleDeltaTxt + moraleTagTxt + '</span><br/>' +
              '· 心气：<strong>' + fmtNum(qs.confidenceScore) + '</strong> <span class="pill pill-green">+' + clampNum(Math.abs(qs.deltaConfidence || 2), 0, 99, 2) + '</span><br/>' +
              '· AI 采纳度：<strong>' + fmtNum(qs.aiAdoptionScore) + '</strong> <span class="pill pill-green">+' + clampNum(Math.abs(qs.deltaAi || 8), 0, 99, 8) + '</span>（回收率 ' + fmtNum(qs.responseRate) + '%）' +
            '</p>' +
          '</div>' +
          '<div class="info-subcard">' +
            '<h4>🧠 2. AI 结合日常心声归因</h4>' +
            '<p>' + esc(qs.keyFinding) + '</p>' +
          '</div>' +
          '<div class="info-subcard">' +
            '<h4>🎯 3. 本月建议关注重点</h4>' +
            '<p>优先推进「发版高峰沙箱弹性配额」与「傍晚跨区免临时拉会」两项具体动作，可快速回暖士气体感。</p>' +
          '</div>' +
        '</div>' +

        ((canUploadSurvey || canViewSplitTable)
          ? '<div style="border-top:1px dashed #cbd5e1;padding-top:14px;">' +
              (canUploadSurvey
                ? '<div class="survey-drop-box" id="surveyDropBox">' +
                    '<div>' +
                      '<div style="font-weight:700;color:#0f172a;">📤 上传季度调研数据按部门权限自动拆分 (.csv / .json)</div>' +
                      '<div style="font-size:0.8rem;color:#64748b;">仅 BP 可见与操作 · 自动匹配部门负责人权限，不足 7 人团队自动启用“' + esc(fogBadgeLabel()) + '”</div>' +
                    '</div>' +
                    '<div class="badge-row">' +
                      '<label class="btn-outline" for="surveyUploadInput" style="cursor:pointer;">📂 上传调研文件</label>' +
                      '<input type="file" id="surveyUploadInput" accept=".csv,.json" class="hidden" />' +
                      '<button type="button" class="btn-emerald" data-action="demo-survey-upload">⚡ 载入 Q4 示例拆分</button>' +
                    '</div>' +
                  '</div>' +
                  (showFullSplitTable ? ('<div style="margin-top:14px;">' + renderBpRosterXlsxCard() + '</div>') : '')
                : '') +
              (canViewSplitTable
                ? '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:' + (canUploadSurvey ? '12px' : '0') + ';margin-bottom:8px;flex-wrap:wrap;gap:8px;">' +
                    '<strong style="font-size:0.86rem;color:#334155;">📋 14 部门季度调研数据汇总明细表' + (canUploadSurvey ? '' : '（只读视图）') + '</strong>' +
                    (hasCustomUploadedSurvey
                      ? '<span class="pill pill-green">数据源：真实调研数据</span>'
                      : '<span class="pill pill-amber demo-baseline-badge">[示例基准数据] 仅供演示参考</span>') +
                  '</div>' +
                  '<div class="wt-table-wrap">' +
                    '<table class="wt-table">' +
                      '<thead>' +
                        '<tr>' +
                          '<th>团队名称</th>' +
                          '<th>人数</th>' +
                          '<th>关联组织负责人</th>' +
                          '<th>风气</th>' +
                          '<th>士气</th>' +
                          '<th>心气</th>' +
                          '<th>AI采纳度</th>' +
                          '<th>权限隔离状态</th>' +
                          '<th>导出</th>' +
                        '</tr>' +
                      '</thead>' +
                      '<tbody>' +
                        rows.map(function (r) {
                          if (r.isFog) {
                            return (
                              '<tr>' +
                                '<td><strong>' + esc(deptDisplayName(getDeptMetaById(r.deptId)) || r.deptName) + '</strong></td>' +
                                '<td>' + r.memberCount + '</td>' +
                                '<td>' + esc(r.orgLead) + '</td>' +
                                '<td colspan="4"><span class="fog-inline-cell">🌫️ ' + esc(fogBadgeLabel()) + '</span></td>' +
                                '<td><span class="pill pill-slate">' + esc(fogBadgeLabel()) + '</span></td>' +
                                '<td><span style="color:#94a3b8;font-size:0.78rem;">—</span></td>' +
                              '</tr>'
                            );
                          }
                          return (
                            '<tr>' +
                              '<td><strong>' + esc(deptDisplayName(getDeptMetaById(r.deptId)) || r.deptName) + '</strong></td>' +
                              '<td>' + r.memberCount + '人</td>' +
                              '<td>' + esc(r.orgLead) + '</td>' +
                              '<td>' + fmtNum(r.ethosScore) + '</td>' +
                              '<td>' + fmtNum(r.moraleScore) + '</td>' +
                              '<td>' + fmtNum(r.confidenceScore) + '</td>' +
                              '<td>' + fmtNum(r.aiAdoptionScore) + '</td>' +
                              '<td><span class="pill pill-green">🔒 仅 ' + esc(r.orgLead) + ' 可见</span></td>' +
                              '<td><button type="button" class="btn-outline" data-action="export-survey-csv" data-dept-id="' + esc(r.deptId) + '">⬇️ CSV</button></td>' +
                            '</tr>'
                          );
                        }).join('') +
                      '</tbody>' +
                    '</table>' +
                  '</div>'
                : '') +
            '</div>'
          : '') +
      '</section>'
    );
  }

  // Module 4: 4. 两个核心专题（员工留言高风险信号 + AI First 共创）
  function renderModule4TwoTopics() {
    const d = state.data;
    if (!d) return '';
    if (d.isFogLocked) {
      return (
        '<section class="mod-card">' +
          '<div class="mod-head"><h2 class="mod-title">4. 两个核心专题</h2></div>' +
          renderFogMaskCard(d.deptInfo, '核心专题词云与 AI First 分布指标') +
        '</section>'
      );
    }

    const ai = d.aiFirstStats || {};
    const dist = ai.starDistribution || { 5: 22, 4: 11, 3: 4, 2: 1, 1: 0 };
    const starRows = [5, 4, 3, 2, 1].map(function (s) {
      return { s: s, c: clampNum(dist[s] ?? dist[String(s)], 0, 99999, 0) };
    });
    const totalStar = Math.max(1, starRows.reduce(function (a, b) { return a + b.c; }, 0));
    const topSkills = Array.isArray(ai.topSkills) ? ai.topSkills.slice(0, 3) : [];

    // Collect keyword weights from clusteredIssues
    const kwList = [];
    (d.clusteredIssues || []).forEach(function (iss, idx) {
      (iss.keywords || []).forEach(function (k) {
        kwList.push({ kw: k, cls: idx === 0 ? 'lg' : (idx === 1 ? 'md' : 'sm') });
      });
    });

    const overdueCnt = (d.pendingItems || []).filter(function (p) { return p.isOverdue; }).length;
    const riskLevelLabel = overdueCnt > 0 ? '中危（存在超时待回应项）' : '低危（心声畅通、无积压）';
    const riskPillCls = overdueCnt > 0 ? 'pill-amber' : 'pill-green';

    return (
      '<section class="mod-card">' +
        '<div class="mod-head">' +
          '<div>' +
            '<h2 class="mod-title">4. 两个核心专题</h2>' +
            '<p class="mod-sub">高风险心声信号预警 × AI First 实战 Skill 共创分布</p>' +
          '</div>' +
          '<span class="pill pill-green">🔗 混合星级 API (/api/oasis/agent_rating_sync) 就绪</span>' +
        '</div>' +

        '<div class="two-topics-grid">' +
          '<!-- 专题一：需关注的员工留言 & 高风险信号 -->' +
          '<div class="info-subcard" style="padding:16px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:6px;">' +
              '<h3 style="margin:0;font-size:0.98rem;font-weight:800;">📌 专题一：需关注留言 &amp; 高风险信号</h3>' +
              '<span class="pill ' + riskPillCls + '">' + esc(riskLevelLabel) + '</span>' +
            '</div>' +

            '<div style="background:#fffaf5;border:1px solid #fed7aa;border-radius:8px;padding:10px 12px;margin-bottom:10px;">' +
              '<div style="font-size:0.75rem;font-weight:700;color:#c2410c;">🔥 高同感榜首议题</div>' +
              '<div style="font-weight:700;margin-top:3px;">' +
                esc((d.clusteredIssues[0] && d.clusteredIssues[0].title) || '暂无高风险聚集议题') +
              '</div>' +
              '<div style="font-size:0.77rem;color:#64748b;margin-top:2px;">' +
                (d.clusteredIssues[0]
                  ? ('同感 ' + clampNum(d.clusteredIssues[0].resonanceTotal, 0, 99999, 0) + ' 人 · 已去标识脱敏聚合')
                  : '近 7 日暂无高频聚集信号') +
              '</div>' +
            '</div>' +

            '<div style="font-size:0.79rem;font-weight:700;color:#334155;">☁️ AI 词云高频提取（不展示原句）：</div>' +
            '<div class="kw-cloud-box">' +
              kwList.map(function (item) {
                return '<span class="kw-pill ' + item.cls + '">#' + esc(item.kw) + '</span>';
              }).join('') +
            '</div>' +

            '<div style="margin-top:10px;padding-top:10px;border-top:1px dashed #e2e8f0;font-size:0.81rem;color:#475569;">' +
              '<strong>🛡️ 风险拆解：</strong> 情绪过载 ' + (d.deptInfo.treeState === 'withered' ? '中等' : '平稳') +
              ' ｜ 静默结冰预警 ' + (d.deptInfo.treeState === 'petrified' ? '需破冰干预' : '正常') +
              ' ｜ 敏感个人争议已分流线下处理。' +
            '</div>' +
          '</div>' +

          '<!-- 专题二：AI First 推进与 Skill 共创 -->' +
          '<div class="info-subcard" style="padding:16px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:6px;">' +
              '<h3 style="margin:0;font-size:0.98rem;font-weight:800;">🚀 专题二：AI First 与 Skill 共创</h3>' +
              '<span class="pill pill-blue">平均星级 ★ ' + fmtNum(ai.avgAgentStars || 4.7, 1) + '</span>' +
            '</div>' +

            '<div class="climate-metrics-strip" style="justify-content:space-between;">' +
              '<span>📦 货架沉淀 <strong>' + clampNum(ai.totalShelfWorks, 0, 99999, 38) + ' 件</strong></span>' +
              '<span>🔁 同伴复用 <strong>' + clampNum(ai.totalDownloads, 0, 999999, 426) + ' 次</strong>（复用率 ' + clampNum(ai.reuseRatePct || 81, 0, 100, 81) + '%）</span>' +
            '</div>' +

            '<div style="font-size:0.79rem;font-weight:700;color:#334155;margin:8px 0 3px;">⭐ Agent 星级分布：</div>' +
            '<div class="star-explainer-line">星级等级（AI + 人工综合评级）· 对应部门货架沉淀作品件数</div>' +
            '<div>' +
              '<div class="star-row star-row-head"><span>星级等级</span><span>占比条形分布</span><span style="text-align:right;">作品件数 (占比)</span></div>' +
              starRows.map(function (r) {
                const pct = Math.round((r.c / totalStar) * 100);
                return (
                  '<div class="star-row">' +
                    '<strong>' + r.s + ' 星级 ⭐</strong>' +
                    '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;"></div></div>' +
                    '<span style="text-align:right;color:#475569;"><strong>' + r.c + ' 件</strong> (' + pct + '%)</span>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +

            (topSkills.length > 0
              ? '<div style="margin-top:8px;font-size:0.79rem;color:#334155;">' +
                  '<strong>🏆 高复用 Skill：</strong> ' +
                  topSkills.map(function (sk) {
                    return esc(sk.title || sk.name) + '（' + clampNum(sk.downloads, 0, 99999, 80) + '次）';
                  }).join(' · ') +
                '</div>'
              : '') +

            (function () {
              const coPct = clampNum(ai.coCreatorPct ?? 22, 0, 100, 22);
              const smoothPct = clampNum(ai.smoothUsePct ?? 64, 0, 100, 64);
              const stuckPct = clampNum(ai.stuckGapPct ?? 14, 0, 100, 14);
              const totalAiPct = Math.max(1, coPct + smoothPct + stuckPct);
              const w1 = Math.round((coPct / totalAiPct) * 300);
              const w2 = Math.round((smoothPct / totalAiPct) * 300);
              const w3 = Math.max(0, 300 - w1 - w2);
              return (
                '<div style="margin-top:10px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:9px 11px;">' +
                  '<div style="display:flex;justify-content:space-between;font-size:0.79rem;font-weight:700;margin-bottom:5px;">' +
                    '<span>🧭 跨越“不会用”鸿沟</span>' +
                    '<span style="color:#b45309;">⚠️ 卡在不会用：' + stuckPct + '%</span>' +
                  '</div>' +
                  '<svg width="100%" height="12" viewBox="0 0 300 12" preserveAspectRatio="none" style="border-radius:999px;overflow:hidden;margin-bottom:5px;">' +
                    '<rect x="0" y="0" width="' + w1 + '" height="12" fill="#059669" />' +
                    '<rect x="' + w1 + '" y="0" width="' + w2 + '" height="12" fill="#3B82F6" />' +
                    '<rect x="' + (w1 + w2) + '" y="0" width="' + w3 + '" height="12" fill="#F59E0B" />' +
                  '</svg>' +
                  '<div style="font-size:0.77rem;color:#475569;">' +
                    '🟢 巧匠 ' + coPct + '% · 🔵 顺畅使用 ' + smoothPct + '% · 🟠 卡在不会用 ' + stuckPct + '% → 推广 3 步填空模板 + 一键隐私打码' +
                  '</div>' +
                '</div>'
              );
            })() +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  // Dedicated `🕒 我回过的` View (Shows `"答到了" 82%` employee evaluation rate)
  function renderRepliedView() {
    const d = state.data;
    if (!d) return '';
    const isBp = state.role === 'bp';
    const list = (d.repliedItems || []).filter(function (rep) {
      return rep && (isBp || rep.targetType !== 'bp_whisper');
    });

    return (
      '<section class="mod-card">' +
        '<div class="mod-head">' +
          '<div>' +
            '<h2 class="mod-title">🕒 我回过的 · 回应闭环记录</h2>' +
            '<p class="mod-sub">聚焦回应质量与“答到了”真实体感</p>' +
          '</div>' +
          '<div class="badge-row">' +
            '<span class="pill pill-green" style="font-size:0.84rem;padding:4px 11px;">💚 员工觉得“答到了”：' + clampNum(d.answeredRatePct, 0, 100, 82) + '%</span>' +
            '<span class="pill pill-slate">平均耗时：' + fmtNum(d.avgReplyWorkdays, 1) + ' 工作日</span>' +
          '</div>' +
        '</div>' +

        (list.length === 0
          ? '<div style="padding:24px;text-align:center;color:#64748b;background:#f8fafc;border-radius:8px;">暂无历史回应记录</div>'
          : list.map(function (rep) {
              const isWhisperRep = rep.targetType === 'bp_whisper';
              return (
                '<article class="pending-row" style="margin-bottom:10px;background:#ffffff;">' +
                  '<div class="pending-row-main">' +
                    '<div class="badge-row">' +
                      '<span class="pill pill-blue">' + esc(rep.statusTag || '已回答') + '</span>' +
                      (isWhisperRep
                        ? '<span class="pill pill-purple">🔒 已私密投递至员工「世界树 · 仅BP可见」（不公开上墙）</span>'
                        : '<span class="pill pill-green">✓ 已同步至员工端「整体回应栏」</span>') +
                      '<span class="pill pill-slate">' + esc(rep.deptName || d.deptInfo.name) + ' · 署名：' + esc(rep.responder || d.deptInfo.lead) + '</span>' +
                      '<span class="pill pill-green">👍 “答到了” ' + clampNum(rep.answeredRate ?? 84, 0, 100, 84) + '%</span>' +
                    '</div>' +
                    '<h3 class="pending-item-title">' + esc(rep.replyTitle) + '</h3>' +
                    '<p class="pending-item-desc" style="white-space:pre-wrap;color:#334155;margin-top:6px;">' + esc(rep.replyText) + '</p>' +
                  '</div>' +
                  '<div style="font-size:0.78rem;color:#64748b;">' + esc(fmtAdminTime(rep.createdAt, rep.createdAtTs)) + '</div>' +
                '</article>'
              );
            }).join('')) +
      '</section>'
    );
  }

  // -------------------------------------------------------------------------
  // 7. BP 运营中心 5 Sub-Pages (回音匣 / 回应运营 & @组织HRBP / 参与数据 / 内容审核 / 团队权限)
  // -------------------------------------------------------------------------
  function isItemNudged(targetId) {
    const bpSt = loadBpOpsState();
    return Boolean(bpSt.nudgedMap && bpSt.nudgedMap[targetId]);
  }

  function getBpAllPendingPool() {
    const localReplies = loadStoredReplies();
    const answered = new Set(localReplies.map(function (r) { return String(r.targetId || ''); }));
    const d = state.data;

    // Prefer live pending business-lead items + overdueMonitor when available
    if (d && state.liveConnected) {
      const liveItems = (d.pendingItems || []).filter(function (p) {
        return p && p.targetType !== 'bp_whisper' && !isHrbpTargetItem(p) && !answered.has(String(p.targetId || ''));
      });
      if (liveItems.length > 0) {
        return liveItems.map(function (p) {
          return {
            targetId: p.targetId,
            deptId: p.deptId,
            deptName: p.deptName,
            lead: p.lead || (getDeptMetaById(p.deptId) && getDeptMetaById(p.deptId).lead) || '本部门负责人',
            title: p.title,
            remainingWorkdays: Number(p.remainingWorkdays ?? 3),
            isOverdue: Boolean(p.isOverdue),
            nudgeCount: Number(p.nudgeCount || 0)
          };
        });
      }
    }

    const pool = [
      {
        targetId: 'iss_dept_platform_overdue',
        deptId: 'dept_platform',
        deptName: '研发效能工程组',
        lead: '研发效能负责人',
        title: '算力沙箱临时扩配额依赖人工工单，值班同学重复操作耗时长',
        remainingWorkdays: -2,
        isOverdue: true,
        nudgeCount: 0
      },
      {
        targetId: 'iss_dept_product_p0',
        deptId: 'dept_product',
        deptName: '核心产品体验组',
        lead: '产品体验负责人',
        title: '发版前 48 小时临时插单改稿缺乏优先级置换规则',
        remainingWorkdays: 0,
        isOverdue: false,
        nudgeCount: 0
      },
      {
        targetId: 'iss_dept_agent_p0',
        deptId: 'dept_agent',
        deptName: '新加坡智能体组',
        lead: '本部门负责人',
        title: '发版压测高峰期多模态模型沙箱偶发限流排队（同感 26 人）',
        remainingWorkdays: 2,
        isOverdue: false,
        nudgeCount: 0
      },
      {
        targetId: 'iss_dept_overseas_apac_p1',
        deptId: 'dept_overseas_apac',
        deptName: '海外·亚太本地化组',
        lead: 'Grace Lim',
        title: '多语种验收单缺少统一变更摘要，跨区同步耗时偏高',
        remainingWorkdays: 3,
        isOverdue: false,
        nudgeCount: 0
      }
    ];
    return pool.filter(function (p) { return !answered.has(p.targetId); });
  }

  function getMergedBpModerationItems() {
    const bpSt = loadBpOpsState();
    const localItems = bpSt.moderationItems || [];
    const d = state.data;
    if (d && Array.isArray(d.moderationQueue) && d.moderationQueue.length > 0) {
      const doneMap = {};
      localItems.forEach(function (lm) {
        if (lm.status && lm.status !== 'pending') {
          doneMap[String(lm.postId || lm.id)] = lm;
        }
      });
      return d.moderationQueue.map(function (m) {
        const pid = String(m.postId || m.id || '');
        const localDone = doneMap[pid];
        const mStatus = String(m.moderationStatus || 'pending_review');
        const isDone = (mStatus !== 'pending_review' && mStatus !== 'pending') || Boolean(localDone);
        const statusLabel = localDone
          ? localDone.statusLabel
          : (mStatus === 'approve_deid' ? '已去标识后通过' : (mStatus === 'offline_handle' ? '转单独处理（线下保密跟进）' : (mStatus === 'hide' ? '不展示' : '已处理')));
        const isSens = String(m.guardrailReason || '').includes('人事') || String(m.severity || '') === 'P0';
        return {
          id: pid,
          postId: pid,
          queueType: isSens ? 'sensitive_hr' : 'public_deid',
          deptName: m.deptName || (getDeptMetaById(m.deptId) && getDeptMetaById(m.deptId).name) || '部门团队',
          category: m.category || '团队共创',
          rawSnippet: m.anonymizedContent || m.rawSnippet || '',
          deidPreview: m.suggestedDeidContent || m.deidPreview || '',
          detectedRisk: m.guardrailReason || '系统前置识别可推断细节或敏感争议',
          status: isDone ? 'done' : 'pending',
          statusLabel: isDone ? statusLabel : ''
        };
      });
    }
    return localItems;
  }

  function computeBpRedBadgeCount() {
    if (state.role !== 'bp') return 0;
    const bpSt = loadBpOpsState();
    const d = state.data;
    const openWhispers = d && Array.isArray(d.bpWhispers)
      ? d.bpWhispers.filter(function (w) { return w.status === 'pending_bp'; }).length
      : 0;
    const pendMod = getMergedBpModerationItems().filter(function (m) { return m.status === 'pending'; }).length;
    const unnudgedOverdue = getBpAllPendingPool().filter(function (p) {
      return (p.isOverdue || p.remainingWorkdays <= 0) && !(bpSt.nudgedMap && bpSt.nudgedMap[p.targetId]) && !Number(p.nudgeCount || 0);
    }).length;
    return openWhispers + pendMod + unnudgedOverdue;
  }

  function formatRosterUploadSummaryText(res) {
    if (!res || typeof res !== 'object') return '';
    const lang = getAdminLang();
    const o3 = clampNum(res.o3Count, 0, 999, 0);
    const o4 = clampNum(res.o4Count, 0, 9999, 0);
    const o5 = clampNum(res.o5Count, 0, 9999, 0);
    const fog = clampNum(res.fogMaskedCount, 0, 999, 0);
    const total = clampNum(res.totalEmployees, 0, 999999, 0);
    if (lang === 'en') {
      return '✅ Synced: ' + o3 + ' O-3 / ' + o4 + ' O-4' + (o5 ? (' / ' + o5 + ' O-5') : '') +
        ' / ' + fog + ' ' + fogBadgeLabel() + ' / ' + total + ' staff · Zero plaintext PII stored (zh / en / ja)';
    }
    if (lang === 'ja') {
      return '✅ 同期完了：O-3 ' + o3 + '部門 / O-4 ' + o4 + '組' + (o5 ? (' / O-5 ' + o5 + '班') : '') +
        ' / ' + fogBadgeLabel() + ' ' + fog + '組織 / 計 ' + total + ' 名・個人情報平文保存ゼロ（日 / 中 / 英）';
    }
    return '✅ 同步成功：' + o3 + ' 个 O-3 / ' + o4 + ' 个 O-4' + (o5 ? (' / ' + o5 + ' 个 O-5') : '') +
      ' / ' + fog + ' 个 <7人雾中保护 / ' + total + ' 人，零 PII 明文落库（支持 zh / en / ja 三语）';
  }

  function renderBpRosterXlsxCard() {
    if (state.role !== 'bp') return '';
    const r = state.rosterUploadResult;
    const err = state.rosterUploadError;
    const busy = Boolean(state.rosterUploading);
    const fName = state.rosterUploadFileName || '';
    const wlMsg = state.whitelistQuickMsg || '';
    const wlErr = state.whitelistQuickErr || '';
    const wlBusy = Boolean(state.whitelistQuickBusy);
    const deptOpts = (getCatalogDepartments() || []).map(function (d) {
      return '<option value="' + esc(d.id) + '">' + esc(d.name) + '</option>';
    }).join('');

    return (
      '<div class="roster-xlsx-card" id="bpRosterXlsxCard">' +
        '<div class="roster-xlsx-head">' +
          '<div>' +
            '<h3 class="roster-xlsx-title">' + esc(at('rosterCardTitle')) + '</h3>' +
            '<p class="roster-xlsx-desc">' + esc(at('rosterCardDesc')) + '</p>' +
          '</div>' +
          '<span class="pill pill-green">🛡️ Zero-PII · HMAC-SHA256</span>' +
        '</div>' +
        '<div class="roster-xlsx-controls">' +
          '<label class="roster-file-label" for="rosterXlsxFileInput">' +
            esc(at('rosterChooseBtn')) +
          '</label>' +
          '<input type="file" id="rosterXlsxFileInput" accept=".xlsx" class="hidden" />' +
          (fName ? '<span class="roster-file-selected" id="rosterXlsxSelectedName">📄 ' + esc(fName) + '</span>' : '') +
          '<button type="button" class="btn-primary" id="btnUploadRosterXlsx" data-action="upload-roster-xlsx"' + (busy ? ' disabled' : '') + '>' +
            esc(busy ? at('rosterUploading') : at('rosterUploadBtn')) +
          '</button>' +
        '</div>' +
        (err ? '<div class="auth-error-banner" style="margin-top:10px;" role="alert">' + esc(err) + '</div>' : '') +
        (r ? '<div class="roster-upload-summary-box" id="rosterUploadSummaryBox" role="status">' + esc(formatRosterUploadSummaryText(r)) + '</div>' : '') +
        '<div style="margin-top:14px;padding-top:12px;border-top:1px dashed #cbd5e1;">' +
          '<div style="font-size:0.86rem;font-weight:800;color:#1e293b;margin-bottom:4px;">🔑 准入白名单快捷增删（日常新人入职/协作者无需重传整表）</div>' +
          '<div style="font-size:0.78rem;color:#64748b;margin-bottom:8px;">输入一个或多个公司邮箱前缀（支持逗号或空格分隔，如 <code>zhangsan01, v_lisi</code>），系统自动单向加盐哈希写入云端准入名单，秒级生效。</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
            '<input type="text" id="whitelistUsersInput" placeholder="输入邮箱前缀，多个用逗号或空格分隔" style="flex:1;min-width:220px;padding:7px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:0.84rem;" />' +
            '<select id="whitelistDeptSelect" style="padding:7px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:0.84rem;background:#fff;">' +
              '<option value="hr_collab">协作者 / HR 测试分组（不计入管理者评分）</option>' +
              deptOpts +
            '</select>' +
            '<button type="button" class="btn-emerald" data-action="whitelist-quick-add"' + (wlBusy ? ' disabled' : '') + '>➕ 开通准入</button>' +
            '<button type="button" class="btn-outline" data-action="whitelist-quick-remove"' + (wlBusy ? ' disabled' : '') + '>🚫 移除准入</button>' +
          '</div>' +
          (wlErr ? '<div class="auth-error-banner" style="margin-top:8px;" role="alert">' + esc(wlErr) + '</div>' : '') +
          (wlMsg ? '<div class="roster-upload-summary-box" style="margin-top:8px;" role="status">' + esc(wlMsg) + '</div>' : '') +
        '</div>' +
      '</div>'
    );
  }

  function triggerWhitelistQuickManage(mode) {
    if (state.role !== 'bp' || state.whitelistQuickBusy) return;
    const inp = document.getElementById('whitelistUsersInput');
    const sel = document.getElementById('whitelistDeptSelect');
    const rawUsers = inp ? String(inp.value || '').trim() : '';
    const deptId = sel ? String(sel.value || 'hr_collab') : 'hr_collab';
    if (!rawUsers) {
      state.whitelistQuickErr = '请先输入至少一个公司邮箱前缀（例如 zhangsan01）';
      state.whitelistQuickMsg = '';
      renderMainCanvas();
      return;
    }
    state.whitelistQuickBusy = true;
    state.whitelistQuickErr = '';
    state.whitelistQuickMsg = '';
    renderMainCanvas();
    fetchJsonQuick(
      '/api/oasis/admin/whitelist_manage',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: mode, users: rawUsers, deptId: deptId })
      },
      12000
    ).then(function (res) {
      state.whitelistQuickBusy = false;
      if (res && res.ok) {
        if (mode === 'remove') {
          state.whitelistQuickMsg = '✅ 已移除准入记录 ' + (res.removed || 0) + ' 条（处理账号 ' + (res.processedCount || 0) + ' 个）';
        } else {
          state.whitelistQuickMsg = '✅ 新增开通准入 ' + (res.added || 0) + ' 人' + (res.alreadyActive ? ('（另有 ' + res.alreadyActive + ' 人原本已在名单内）') : '');
        }
        showToast(state.whitelistQuickMsg);
        renderMainCanvas();
      } else {
        state.whitelistQuickErr = (res && res.message) || '操作失败，请确认当前账号拥有作品管理员权限';
        renderMainCanvas();
      }
    }).catch(function (err) {
      state.whitelistQuickBusy = false;
      state.whitelistQuickErr = (err && err.payload && err.payload.message) || '请求失败，请确认当前登录账号拥有管理员权限';
      renderMainCanvas();
    });
  }

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000;
    let binary = '';
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + chunkSize, bytes.length)));
    }
    return btoa(binary);
  }

  function triggerRosterXlsxUpload() {
    if (state.role !== 'bp' || state.rosterUploading) return;
    const inp = document.getElementById('rosterXlsxFileInput');
    const file = state.rosterUploadFile || (inp && inp.files && inp.files[0]) || null;
    if (!file) {
      state.rosterUploadError = '请先选择一个标准 .xlsx 组织底表文件（如 config/org_roster_mock.xlsx）';
      renderMainCanvas();
      return;
    }
    state.rosterUploading = true;
    state.rosterUploadError = '';
    renderMainCanvas();

    const reader = new FileReader();
    reader.onload = function (ev) {
      try {
        const b64 = arrayBufferToBase64(ev.target.result);
        fetchJsonQuick(
          '/api/oasis/admin/roster_upload_xlsx',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Oasis-Role': 'hrbp'
            },
            body: JSON.stringify({
              role: 'hrbp',
              filename: file.name || 'org_roster.xlsx',
              contentBase64: b64
            })
          },
          15000
        ).then(function (res) {
          state.rosterUploading = false;
          if (res && res.ok) {
            state.rosterUploadResult = res;
            state.rosterUploadError = '';
            state.rosterUploadFile = null;
            state.rosterUploadFileName = '';
            showToast(formatRosterUploadSummaryText(res));
            syncData(false);
          } else {
            state.rosterUploadError = (res && res.message) || '上传同步失败，请检查 .xlsx 格式';
            renderMainCanvas();
          }
        }).catch(function (err) {
          state.rosterUploading = false;
          state.rosterUploadError = (err && err.payload && err.payload.message) || '上传请求失败，请确认已用 HRBP 身份连接服务端';
          renderMainCanvas();
        });
      } catch (_encodeErr) {
        state.rosterUploading = false;
        state.rosterUploadError = '读取 .xlsx 文件失败，请重试';
        renderMainCanvas();
      }
    };
    reader.onerror = function () {
      state.rosterUploading = false;
      state.rosterUploadError = '无法读取本地文件，请重新选择 .xlsx 文件';
      renderMainCanvas();
    };
    reader.readAsArrayBuffer(file);
  }

  function renderBpOpsCenter() {
    if (state.role !== 'bp') return '';
    const d = state.data;
    const bpSt = loadBpOpsState();
    const sub = state.bpSubTab || 'whispers';
    const pool = getBpAllPendingPool();
    const modItems = getMergedBpModerationItems();
    const modPendingCnt = modItems.filter(function (m) { return m.status === 'pending'; }).length;
    const whispers = (d && Array.isArray(d.bpWhispers)) ? d.bpWhispers : [];
    const openWhispers = whispers.filter(function (w) { return w.status === 'pending_bp'; });
    const closedWhispers = whispers.filter(function (w) { return w.status === 'replied'; });

    let subBodyHtml = '';

    // Sub-page 1: 员工回音匣 (bp_whispers — strictly BP only)
    if (sub === 'whispers') {
      subBodyHtml =
        '<div class="drawer-scope-banner is-private">' +
          '🔒 仅 HRBP 可见 · 不公开上墙 · 发送后直达员工游戏内「世界树 · 仅BP可见」（目前待回复 ' + openWhispers.length + ' 封，已回复闭环 ' + closedWhispers.length + ' 封）' +
        '</div>' +
        '<h3 style="margin:0 0 10px;font-size:0.94rem;font-weight:800;color:#5b21b6;">⏳ 待回复匿名悄悄话 (' + openWhispers.length + ')</h3>' +
        (openWhispers.length === 0
          ? '<div style="padding:16px;background:#f8fafc;border-radius:8px;color:#475569;margin-bottom:16px;">🎉 所有「世界树 · 仅BP可见」私密悄悄话均已温暖回复闭环！</div>'
          : '<div class="pending-list" style="margin-bottom:18px;">' +
              openWhispers.map(function (w) {
                const code = w.ticketCode || String(w.id);
                return (
                  '<article class="whisper-inbox-card">' +
                    '<div class="pending-row-main">' +
                      '<div class="badge-row">' +
                        slaBadgeHtml(w) +
                        '<span class="pill pill-purple">🔒 工单 #' + esc(code) + '</span>' +
                        '<span class="pill pill-slate">' + esc(w.deptName || '部门团队') + ' · ' + esc(w.tag || '树洞悄悄话') + '</span>' +
                        '<span style="font-size:0.76rem;color:#64748b;">' + esc(fmtAdminTime(w.createdAt, w.createdAtTs)) + '</span>' +
                      '</div>' +
                      '<p style="margin:4px 0 0;font-size:0.88rem;color:#1e293b;line-height:1.6;">' + esc(w.content || w.text || '') + '</p>' +
                    '</div>' +
                    '<div>' +
                      '<button type="button" class="btn-primary" data-action="open-reply-whisper" data-ticket-code="' + esc(code) + '">' +
                        '💌 回复至回音匣' +
                      '</button>' +
                    '</div>' +
                  '</article>'
                );
              }).join('') +
            '</div>') +
        '<h3 style="margin:0 0 10px;font-size:0.94rem;font-weight:800;color:#065f46;">✅ 已回复闭环（已投递至员工回音匣 · ' + closedWhispers.length + '）</h3>' +
        (closedWhispers.length === 0
          ? '<div style="padding:14px;background:#f8fafc;border-radius:8px;color:#64748b;">暂无已回复闭环的回音匣记录</div>'
          : '<div class="pending-list">' +
              closedWhispers.map(function (w) {
                const code = w.ticketCode || String(w.id);
                return (
                  '<article class="whisper-inbox-card is-replied">' +
                    '<div class="pending-row-main">' +
                      '<div class="badge-row">' +
                        '<span class="pill pill-green">✅ 已投递至员工回音匣</span>' +
                        '<span class="pill pill-purple">🔒 工单 #' + esc(code) + '</span>' +
                        '<span class="pill pill-slate">' + esc(w.deptName || '部门团队') + ' · ' + esc(w.tag || '树洞悄悄话') + '</span>' +
                      '</div>' +
                      '<p style="margin:4px 0;font-size:0.84rem;color:#475569;"><strong>员工悄悄话：</strong>' + esc(w.content || w.text || '') + '</p>' +
                      '<div class="whisper-reply-preview">' +
                        '<strong>💌 HRBP 回音（' + esc(w.repliedBy || 'hrbp') + (w.repliedAt ? ' · ' + esc(fmtAdminTime(w.repliedAt)) : '') + '）：</strong>\n' +
                        esc(w.bpReply || '') +
                      '</div>' +
                    '</div>' +
                  '</article>'
                );
              }).join('') +
            '</div>');
    }

    // Sub-page 2: 回应运营 & @组织HRBP
    else if (sub === 'nudge') {
      const hrbpPending = ((d && d.pendingItems) || []).filter(function (p) {
        return p && p.targetType !== 'bp_whisper' && isHrbpTargetItem(p);
      });
      const hrbpClusterOnly = ((d && d.clusteredIssues) || []).filter(function (iss) {
        return iss && iss.replyStatus !== 'replied' && isHrbpTargetItem(iss) &&
          !hrbpPending.some(function (p) { return p.targetId === iss.clusterId; });
      });

      subBodyHtml =
        '<div style="background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;padding:10px 14px;border-radius:9px;margin-bottom:14px;font-weight:700;font-size:0.84rem;">' +
          '🔔 协同准则：@组织HRBP 共性议题由 BP 直接回复；业务团队议题由负责人署名回应（BP 一键催办，5 工作日时限）。' +
        '</div>' +
        '<h3 style="margin:0 0 8px;font-size:0.94rem;font-weight:800;color:#1e40af;">📣 @组织HRBP 与共性议题（BP 直接回复 · ' + (hrbpPending.length + hrbpClusterOnly.length) + '）</h3>' +
        (hrbpPending.length + hrbpClusterOnly.length === 0
          ? '<div style="padding:14px;background:#f8fafc;border-radius:8px;color:#475569;margin-bottom:16px;">🎉 当前暂无待回复的 @组织HRBP 共性议题</div>'
          : '<div class="pending-list" style="margin-bottom:18px;">' +
              hrbpPending.map(function (item) {
                return (
                  '<div class="pending-row" style="background:#ffffff;border-left:4px solid #2563eb;">' +
                    '<div class="pending-row-main">' +
                      '<div class="badge-row">' +
                        slaBadgeHtml(item) +
                        '<span class="pill pill-blue">📣 @组织HRBP</span>' +
                        '<span class="pill pill-slate">' + esc(item.deptName || '全组织') + ' · ' + esc(item.category) + '</span>' +
                      '</div>' +
                      '<h3 class="pending-item-title">' + esc(item.title) + '</h3>' +
                      '<p class="pending-item-desc">' + esc(item.summary) + '</p>' +
                    '</div>' +
                    '<div>' +
                      '<button type="button" class="btn-primary" data-action="open-reply-drawer" data-target-id="' + esc(item.targetId) + '">✍️ HRBP 回应共性议题</button>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
              hrbpClusterOnly.map(function (iss) {
                return (
                  '<div class="pending-row" style="background:#ffffff;border-left:4px solid #2563eb;">' +
                    '<div class="pending-row-main">' +
                      '<div class="badge-row">' +
                        '<span class="pill pill-blue">📣 @组织HRBP</span>' +
                        '<span class="pill pill-amber">🔥 同感 ' + clampNum(iss.resonanceTotal, 1, 9999, 10) + ' 人</span>' +
                        '<span class="pill pill-slate">' + esc(iss.deptName || '全组织') + '</span>' +
                      '</div>' +
                      '<h3 class="pending-item-title">' + esc(iss.title) + '</h3>' +
                      '<p class="pending-item-desc">' + esc(iss.aiCause) + '</p>' +
                    '</div>' +
                    '<div>' +
                      '<button type="button" class="btn-primary" data-action="open-reply-from-issue" data-cluster-id="' + esc(iss.clusterId) + '">✍️ HRBP 回应共性议题</button>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>') +
        '<h3 style="margin:0 0 8px;font-size:0.94rem;font-weight:800;color:#9a3412;">🔔 业务负责人待办催办队列 (' + pool.length + ')</h3>' +
        '<div class="pending-list">' +
          pool.map(function (item) {
            const nudgedAt = bpSt.nudgedMap && bpSt.nudgedMap[item.targetId];
            const isNudged = Boolean(nudgedAt || Number(item.nudgeCount || 0) > 0);
            return (
              '<div class="pending-row" style="background:#ffffff;">' +
                '<div class="pending-row-main">' +
                  '<div class="badge-row">' +
                    slaBadgeHtml(item) +
                    '<span class="pill pill-slate">' + esc(item.deptName) + '</span>' +
                    '<span class="pill pill-blue">第一责任人：' + esc(item.lead) + '</span>' +
                  '</div>' +
                  '<h3 class="pending-item-title">' + esc(item.title) + '</h3>' +
                '</div>' +
                '<div>' +
                  (isNudged
                    ? '<span class="pill pill-green">✓ 已催办' + (nudgedAt ? '（' + esc(nudgedAt) + '）' : '（' + item.nudgeCount + '次）') + '</span>'
                    : '<button type="button" class="btn-orange-nudge" data-action="bp-nudge" data-dept-id="' + esc(item.deptId || 'dept_agent') + '" data-target-id="' + esc(item.targetId) + '" data-lead="' + esc(item.lead) + '">🔔 催一下负责人</button>') +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>';
    }

    // Sub-page 3: 参与数据
    else if (sub === 'participation') {
      const liveMonitor = (d && Array.isArray(d.overdueMonitor) && d.overdueMonitor.length > 0) ? d.overdueMonitor : null;
      const allTeams = liveMonitor || getCatalogDepartments();
      subBodyHtml =
        '<div class="three-col-grid" style="margin-bottom:14px;">' +
          '<div class="info-subcard"><h4>🌱 近30天访问绿洲世界树</h4><p><strong style="font-size:1.3rem;">88%</strong> 活跃覆盖（无强制摊派）</p></div>' +
          '<div class="info-subcard"><h4>🔥 点“同感”与复用 Skill 漏斗</h4><p>浏览心声 <strong>76%</strong> → 同感/下载 <strong>54%</strong> → 建言 <strong>29%</strong></p></div>' +
          '<div class="info-subcard"><h4>💚 收到回应后点“答到了”</h4><p><strong style="font-size:1.3rem;color:#059669;">' + clampNum(d && d.answeredRatePct, 0, 100, 82) + '%</strong> 认可回应有帮助</p></div>' +
        '</div>' +
        '<div style="font-size:0.8rem;color:#64748b;margin-bottom:8px;">📋 分部门参与度平铺表（<strong>不提供团队横向排名</strong>；不足 7 人强制显示“雾中”）：</div>' +
        '<div class="wt-table-wrap">' +
          '<table class="wt-table">' +
            '<thead>' +
              '<tr>' +
                '<th>所属单元</th>' +
                '<th>团队名称</th>' +
                '<th>人数</th>' +
                '<th>世界树状态</th>' +
                '<th>近30天活跃 / 待办</th>' +
                '<th>平均响应</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody>' +
              allTeams.map(function (t, idx) {
                const mc = Number(t.memberCount || 0);
                const tName = deptDisplayName(t) || t.deptName || t.name;
                if (t.fogMasked || t.isSmallFog || mc < 7) {
                  return (
                    '<tr>' +
                      '<td>' + esc(fogBadgeLabel()) + '</td>' +
                      '<td><strong>' + esc(tName) + '</strong></td>' +
                      '<td>' + mc + '</td>' +
                      '<td colspan="3"><span class="fog-inline-cell">🌫️ ' + esc(fogBadgeLabel()) + '</span></td>' +
                    '</tr>'
                  );
                }
                const td = treeStateDisplay(t.treeState);
                const cov = liveMonitor
                  ? ('待办 ' + Number(t.pendingCount || 0) + ' · 超时 ' + Number(t.overdueCount || 0))
                  : (t.treeState === 'petrified' ? '48%（偏静默）' : ((81 + (idx % 12)) + '%'));
                const avgTxt = liveMonitor
                  ? (Number(t.avgReplyHours || 0) > 0 ? (fmtNum(t.avgReplyHours, 1) + 'h') : '24h内')
                  : (t.treeState === 'petrified' ? '11 条' : ((26 + idx * 3) + ' 条'));
                const isOverseas = String(t.group || '').includes('海外') || String(t.group || '') === 'Overseas';
                return (
                  '<tr>' +
                    '<td>' + esc(isOverseas ? '🌏 海外大区' : '🏢 O-3部门') + '</td>' +
                    '<td><strong>' + esc(tName) + '</strong>' + (t.isPilot ? ' <span class="pill pill-blue">试点</span>' : '') + '</td>' +
                    '<td>' + mc + '人</td>' +
                    '<td><span class="pill ' + td.pillCls + '">' + td.emoji + ' ' + esc(td.label) + '</span></td>' +
                    '<td>' + esc(cov) + '</td>' +
                    '<td>' + esc(avgTxt) + '</td>' +
                  '</tr>'
                );
              }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>';
    }

    // Sub-page 4: 内容审核
    else if (sub === 'moderation') {
      subBodyHtml =
        '<div style="background:#eff6ff;border:1px solid #bfdbfe;color:#1e40af;padding:10px 14px;border-radius:9px;margin-bottom:14px;font-size:0.84rem;font-weight:600;">' +
          '🛡️ 前置防认人审核：① 含工位/时间细节的建设性内容「去标识后通过」；② 敏感人事与排班争议一律「转单独处理」，严禁上墙。' +
        '</div>' +
        '<div class="pending-list">' +
          modItems.map(function (m) {
            const isSens = m.queueType === 'sensitive_hr';
            const postId = m.postId || m.id;
            let actionHtml = '';
            if (m.status !== 'pending') {
              actionHtml = '<span class="pill pill-green">✓ ' + esc(m.statusLabel || '已处理') + '</span>';
            } else if (isSens) {
              actionHtml =
                '<div class="badge-row">' +
                  '<button type="button" class="btn-orange-nudge" data-action="mod-decision" data-mod-id="' + esc(m.id) + '" data-post-id="' + esc(postId) + '" data-decision-code="offline_handle" data-decision="转单独处理（线下保密跟进）">🔒 转单独处理</button>' +
                  '<button type="button" class="btn-outline" data-action="mod-decision" data-mod-id="' + esc(m.id) + '" data-post-id="' + esc(postId) + '" data-decision-code="hide" data-decision="不展示">🚫 不展示</button>' +
                '</div>';
            } else {
              actionHtml =
                '<div class="badge-row">' +
                  '<button type="button" class="btn-emerald" data-action="mod-decision" data-mod-id="' + esc(m.id) + '" data-post-id="' + esc(postId) + '" data-decision-code="approve_deid" data-decision="已去标识后通过">✅ 去标识后通过</button>' +
                  '<button type="button" class="btn-outline" data-action="mod-decision" data-mod-id="' + esc(m.id) + '" data-post-id="' + esc(postId) + '" data-decision-code="hide" data-decision="不展示">🚫 不展示</button>' +
                '</div>';
            }

            return (
              '<div class="pending-row" style="background:#ffffff;align-items:flex-start;">' +
                '<div class="pending-row-main">' +
                  '<div class="badge-row">' +
                    '<span class="pill ' + (isSens ? 'pill-red' : 'pill-amber') + '">' +
                      (isSens ? '⚠️ 敏感人事与沟通争议队列' : '🔍 公开内容去标识前置队列') +
                    '</span>' +
                    '<span class="pill pill-slate">' + esc(m.deptName) + ' · ' + esc(m.category) + '</span>' +
                  '</div>' +
                  '<div style="font-size:0.82rem;color:#64748b;margin:4px 0;"><strong>系统风险提示：</strong>' + esc(m.detectedRisk) + '</div>' +
                  '<div style="font-size:0.84rem;background:#f8fafc;padding:8px 10px;border-radius:6px;margin-bottom:6px;color:#475569;">' +
                    '<strong>脱敏草稿片段：</strong>' + esc(m.rawSnippet) +
                  '</div>' +
                  '<div style="font-size:0.85rem;background:#ecfdf5;padding:8px 10px;border-radius:6px;color:#065f46;font-weight:600;">' +
                    '<strong>AI 去标识/分流建议：</strong>' + esc(m.deidPreview) +
                  '</div>' +
                '</div>' +
                '<div>' + actionHtml + '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>';
    }

    // Sub-page 5: 团队与权限设置
    else {
      const allTeams = getCatalogDepartments();
      const fogCount = allTeams.filter(function (t) { return t.isSmallFog || Number(t.memberCount) < 7; }).length;
      const totalStaff = getTotalBuHeadcount();
      subBodyHtml =
        renderBpRosterXlsxCard() +
        '<div class="three-col-grid" style="margin-bottom:14px;">' +
          '<div class="info-subcard">' +
            '<h4>🛡️ 零越权隐私审计公示</h4>' +
            '<p><strong style="font-size:1.2rem;color:#059669;">本月身份追溯 0 次</strong><br/>底层不落盘发帖工号与 IP 映射，物理杜绝反查。</p>' +
          '</div>' +
          '<div class="info-subcard">' +
            '<h4>🌫️ “' + esc(fogBadgeLabel()) + '”最小人数锁</h4>' +
            '<p><strong style="font-size:1.2rem;">强制 ≥ 7 人</strong>（不可调低）<br/>当前 ' + fogCount + ' 个小团队自动处于雾中保护（总组织 ' + allTeams.length + ' 部门 · ' + totalStaff + ' 人）。</p>' +
          '</div>' +
          '<div class="info-subcard">' +
            '<h4>📊 季度调研数据自动拆分联动</h4>' +
            '<p>已绑定 ' + allTeams.length + ' 个 O-3 部门负责人权限映射。<br/><button type="button" class="btn-outline" style="margin-top:6px;" data-action="go-nav" data-nav="survey">前往季度调研数据对照台 →</button></p>' +
          '</div>' +
        '</div>' +
        '<div class="wt-table-wrap">' +
          '<table class="wt-table">' +
            '<thead>' +
              '<tr>' +
                '<th>ID</th>' +
                '<th>团队名称 (zh / en / ja)</th>' +
                '<th>所属单元</th>' +
                '<th>人数</th>' +
                '<th>负责人角色</th>' +
                '<th>权限与雾中保护状态</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody>' +
              allTeams.map(function (t) {
                const mc = Number(t.memberCount || 0);
                const subList = Array.isArray(t.subTeams) ? t.subTeams : [];
                const subHtml = subList.length > 0
                  ? '<div class="roster-subteam-chips">' +
                      subList.slice(0, 8).map(function (st) {
                        const sFog = Boolean(st.fogMasked || Number(st.memberCount || 0) < 7);
                        return '<span class="roster-subteam-chip' + (sFog ? ' is-fog' : '') + '">' +
                          esc(deptDisplayName(st)) + ' (' + clampNum(st.memberCount, 0, 9999, 0) + (sFog ? ' · 🌫️' : '') + ')' +
                        '</span>';
                      }).join('') +
                    '</div>'
                  : '';
                return (
                  '<tr>' +
                    '<td><code>' + esc(t.id) + '</code></td>' +
                    '<td><strong>' + esc(deptDisplayName(t)) + '</strong>' + subHtml + '</td>' +
                    '<td>' + esc(deptDisplayGroup(t)) + '</td>' +
                    '<td>' + mc + '</td>' +
                    '<td><strong>' + esc(deptDisplayLead(t)) + '</strong></td>' +
                    '<td>' +
                      (mc < 7 || t.isSmallFog || t.fogMasked
                        ? '<span class="fog-inline-cell">🌫️ ' + esc(fogBadgeLabel()) + '</span>'
                        : '<span class="pill pill-green">🔒 单部门权限锁死就绪</span>') +
                    '</td>' +
                  '</tr>'
                );
              }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>';
    }

    return (
      '<section class="mod-card">' +
        '<div class="mod-head">' +
          '<div>' +
            '<h2 class="mod-title">🖥️ BP 运营中心（组织氛围守护与回音响应）</h2>' +
            '<p class="mod-sub">覆盖员工回音匣私密回复、@组织HRBP 共性议题回复、负责人催办与去标识审核</p>' +
          '</div>' +
        '</div>' +

        '<div class="bp-subtabs" role="tablist">' +
          '<button type="button" class="bp-subtab-btn' + (sub === 'whispers' ? ' active' : '') + '" data-action="bp-subtab" data-sub="whispers">' +
            '1. 员工回音匣' + (openWhispers.length > 0 ? (' (' + openWhispers.length + '待回)') : '') +
          '</button>' +
          '<button type="button" class="bp-subtab-btn' + (sub === 'nudge' ? ' active' : '') + '" data-action="bp-subtab" data-sub="nudge">2. 回应运营 &amp; @组织HRBP</button>' +
          '<button type="button" class="bp-subtab-btn' + (sub === 'participation' ? ' active' : '') + '" data-action="bp-subtab" data-sub="participation">3. 参与数据</button>' +
          '<button type="button" class="bp-subtab-btn' + (sub === 'moderation' ? ' active' : '') + '" data-action="bp-subtab" data-sub="moderation">' +
            '4. 内容审核' + (modPendingCnt > 0 ? (' (' + modPendingCnt + ')') : '') +
          '</button>' +
          '<button type="button" class="bp-subtab-btn' + (sub === 'settings' ? ' active' : '') + '" data-action="bp-subtab" data-sub="settings">5. 团队与权限</button>' +
        '</div>' +

        subBodyHtml +
      '</section>' +
      renderBpCourtyardGovernancePanels()
    );
  }

  function wingLabelBadge(wing) {
    const w = String(wing || 'cn').toLowerCase();
    if (w === 'jp') return '🇯🇵 樱花庭院';
    if (w === 'sg') return '🇸🇬 狮城庭院';
    if (w === 'us') return '🇺🇸 落日庭院';
    return '🇨🇳 水墨庭院';
  }

  async function loadBpCourtyardGovernance(force) {
    if (state.role !== 'bp' || !state.authUnlocked) return;
    if (!force && (state.bpMomentsLoaded || state.bpMomentsLoading) && (state.bpCameoLogsLoaded || state.bpCameoLogsLoading)) {
      return;
    }
    state.bpMomentsLoading = true;
    state.bpCameoLogsLoading = true;

    const results = await Promise.allSettled([
      fetchJsonQuick('/api/oasis/courtyard_moments?role=hrbp&limit=60', { method: 'GET' }, 8000),
      fetchJsonQuick('/api/oasis/admin/cameo_logs?role=hrbp&limit=60', { method: 'GET' }, 8000)
    ]);

    const momRes = results[0];
    if (momRes.status === 'fulfilled' && momRes.value && Array.isArray(momRes.value.moments)) {
      state.bpMomentsList = momRes.value.moments.filter(function (m) {
        const mid = String((m && m.momentId) || '');
        return Boolean(m && !m.isSeed && mid && !mid.startsWith('seed_') && !mid.startsWith('__'));
      });
    }
    state.bpMomentsLoaded = true;
    state.bpMomentsLoading = false;

    const cameoRes = results[1];
    if (cameoRes.status === 'fulfilled' && cameoRes.value && Array.isArray(cameoRes.value.logs)) {
      state.bpCameoLogs = cameoRes.value.logs;
    }
    state.bpCameoLogsLoaded = true;
    state.bpCameoLogsLoading = false;

    if (state.activeNav === 'bp_ops') {
      renderMainCanvas();
    }
  }

  async function deleteBpCourtyardMoment(momentId) {
    const mid = String(momentId || '').trim();
    if (!mid || state.bpMomentsDeletingId) return;
    state.bpMomentsDeletingId = mid;
    renderMainCanvas();
    try {
      const bpToken = (state.authSessions && state.authSessions.bp && state.authSessions.bp.token) || '';
      await fetchJsonQuick(
        '/api/oasis/courtyard_moments/delete',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ momentId: mid, role: 'hrbp', token: bpToken })
        },
        8000
      );
      state.bpMomentsList = (state.bpMomentsList || []).filter(function (m) {
        return String(m.momentId || '') !== mid;
      });
      state.bpMomentsDeletingId = '';
      renderMainCanvas();
      showToast('🗑️ 已一键清理违规/不当后花园匿名动态');
    } catch (err) {
      state.bpMomentsDeletingId = '';
      renderMainCanvas();
      showToast('⚠️ 删除失败：' + ((err && err.payload && err.payload.message) || '请稍后重试'));
    }
  }

  function renderBpCourtyardGovernancePanels() {
    if (state.role !== 'bp') return '';
    const moments = Array.isArray(state.bpMomentsList) ? state.bpMomentsList : [];
    const cameoLogs = Array.isArray(state.bpCameoLogs) ? state.bpCameoLogs : [];
    const blockedCnt = cameoLogs.filter(function (x) { return Boolean(x && x.blocked); }).length;
    const normalCnt = Math.max(0, cameoLogs.length - blockedCnt);

    const momentsBody = state.bpMomentsLoading && !state.bpMomentsLoaded
      ? '<div style="padding:14px;background:#f8fafc;border-radius:8px;color:#64748b;">⏳ 正在同步后花园最新动态…</div>'
      : (moments.length === 0
          ? '<div style="padding:14px;background:#f8fafc;border-radius:8px;color:#475569;">🌿 当前暂无员工发布的非预置后花园动态（预置趣闻与风景卡片无需清理）。</div>'
          : '<div class="pending-list">' +
              moments.map(function (m) {
                const mid = String(m.momentId || '');
                const isDel = state.bpMomentsDeletingId === mid;
                return (
                  '<div class="pending-row" style="background:#ffffff;align-items:flex-start;">' +
                    '<div class="pending-row-main">' +
                      '<div class="badge-row">' +
                        '<span class="pill pill-blue">' + esc(wingLabelBadge(m.wing)) + '</span>' +
                        '<span class="pill pill-slate">' + esc((m.authorAvatar || '🌿') + ' ' + (m.authorAlias || '匿名旅人')) + '</span>' +
                        '<span style="font-size:0.76rem;color:#64748b;">' + esc(fmtAdminTime(m.createdAtTs)) + ' · ❤️ ' + Number(m.likesCount || 0) + ' · 💬 ' + ((m.comments && m.comments.length) || 0) + '</span>' +
                      '</div>' +
                      (m.headline ? '<h3 class="pending-item-title" style="margin-top:4px;">' + esc(m.headline) + '</h3>' : '') +
                      '<p class="pending-item-desc" style="margin-top:4px;white-space:pre-wrap;">' + esc(m.content || '') + '</p>' +
                    '</div>' +
                    '<div>' +
                      '<button type="button" class="btn-outline" style="color:#dc2626;border-color:#fca5a5;background:#fef2f2;font-weight:700;" data-action="bp-delete-moment" data-moment-id="' + esc(mid) + '"' + (isDel ? ' disabled' : '') + '>' +
                        (isDel ? '⏳ 删除中…' : '🗑️ 删除动态') +
                      '</button>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>');

    const cameoBody = state.bpCameoLogsLoading && !state.bpCameoLogsLoaded
      ? '<div style="padding:14px;background:#f8fafc;border-radius:8px;color:#64748b;">⏳ 正在同步彩蛋对话匿名安全巡检日志…</div>'
      : (cameoLogs.length === 0
          ? '<div style="padding:14px;background:#f8fafc;border-radius:8px;color:#475569;">🎭 暂无近期后花园彩蛋角色对话巡检记录（玩家与彩蛋角色互动后将匿名滚动留存最近 60 条安全摘要）。</div>'
          : '<div class="pending-list">' +
              cameoLogs.map(function (log) {
                const isBlocked = Boolean(log && log.blocked);
                return (
                  '<div class="pending-row" style="background:#ffffff;align-items:flex-start;border-left:4px solid ' + (isBlocked ? '#ef4444' : '#10b981') + ';">' +
                    '<div class="pending-row-main">' +
                      '<div class="badge-row">' +
                        (isBlocked
                          ? '<span class="pill pill-red">[🛡️ 已拦截]</span>'
                          : '<span class="pill pill-green">[✅ 正常]</span>') +
                        '<span class="pill pill-blue">' + esc(wingLabelBadge(log && log.wing)) + ' · ' + esc((log && (log.cameoName || log.cameoId)) || '庭院彩蛋') + '</span>' +
                        '<span style="font-size:0.76rem;color:#64748b;">' + esc(fmtAdminTime(log && log.createdAt, log && log.createdAtTs)) + '</span>' +
                      '</div>' +
                      '<div style="margin-top:6px;font-size:0.86rem;color:#1e293b;"><strong>匿名输入：</strong>' + esc((log && log.userText) || '') + '</div>' +
                      ((log && log.npcReply)
                        ? '<div style="margin-top:4px;font-size:0.83rem;color:#475569;background:#f8fafc;padding:6px 10px;border-radius:6px;"><strong>角色/护栏回应：</strong>' + esc(log.npcReply) + '</div>'
                        : '') +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>');

    return (
      '<section class="mod-card" id="bpMomentsGovernanceSection" style="margin-top:16px;">' +
        '<div class="mod-head" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">' +
          '<div>' +
            '<h2 class="mod-title">🌸 后花园匿名朋友圈巡检（支持一键清理违规动态）</h2>' +
            '<p class="mod-sub">仅展示非预置匿名员工动态 · 物理不记录任何员工姓名、邮箱或工号 · 违规内容可由 HRBP 一键下架</p>' +
          '</div>' +
          '<button type="button" class="btn-outline" data-action="bp-refresh-governance">🔄 刷新巡检数据</button>' +
        '</div>' +
        momentsBody +
      '</section>' +
      '<section class="mod-card" id="bpCameoAuditSection" style="margin-top:16px;">' +
        '<div class="mod-head" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">' +
          '<div>' +
            '<h2 class="mod-title">🎭 后花园彩蛋对话匿名安全巡检（零身份记录）</h2>' +
            '<p class="mod-sub">滚动保留最近 60 条彩蛋互动摘要 · 自动剥离邮箱/密钥等标识 · 实时标记敏感与负向护栏拦截状态</p>' +
          '</div>' +
          '<div class="badge-row">' +
            '<span class="pill pill-red">🛡️ 已拦截 ' + blockedCnt + '</span>' +
            '<span class="pill pill-green">✅ 正常 ' + normalCnt + '</span>' +
          '</div>' +
        '</div>' +
        cameoBody +
      '</section>'
    );
  }

  // -------------------------------------------------------------------------
  // 7B. v30.0 BP Historical Trends (MoM Default SVG), Announcements, Economy & Ops Agent
  // -------------------------------------------------------------------------
  function fmtDeltaBadge(val, suffix) {
    const n = Number(val);
    if (!Number.isFinite(n)) return '<span class="pill pill-slate">--</span>';
    const sign = n > 0 ? '+' : '';
    const cls = n >= 0 ? 'pill-green' : 'pill-amber';
    return '<span class="pill ' + cls + '">' + sign + n.toFixed(1) + (suffix || '%') + '</span>';
  }

  function _trendsScopeMatches(td, effScope, gran) {
    if (!td || typeof td !== 'object') return false;
    if (td.granularity && td.granularity !== gran) return false;
    const normTd = normalizeDeptIdClient(td.deptId || 'all_bu');
    const normEff = normalizeDeptIdClient(effScope || 'all_bu');
    return normTd === normEff;
  }

  function renderBpTrendsCard() {
    const d = state.data;
    if (!d) return '';
    const effScope = getEffectiveScopeId();
    const gran = state.trendsGranularity === 'week' ? 'week' : 'month';
    const matchingTd = _trendsScopeMatches(state.trendsData, effScope, gran) ? state.trendsData : null;
    const isDeptFog = Boolean(
      d.isFogLocked ||
      (d.deptInfo && (d.deptInfo.fogMasked || d.deptInfo.isSmallFog || Number(d.deptInfo.memberCount) < 7)) ||
      (matchingTd && matchingTd.fogMasked)
    );
    if (isDeptFog) {
      return (
        '<section class="mod-card" id="bpTrendsSection">' +
          '<div class="mod-head"><h2 class="mod-title">📈 组织氛围历史趋势 · 按月 MoM</h2></div>' +
          renderFogMaskCard(d.deptInfo, '按月/按周历史氛围趋势曲线') +
        '</section>'
      );
    }

    const td = (matchingTd && !matchingTd.fogMasked && Array.isArray(matchingTd.series) && matchingTd.series.length > 0)
      ? matchingTd
      : buildFallbackTrends(gran, effScope);
    if (td.fogMasked || !Array.isArray(td.series) || td.series.length === 0) {
      return (
        '<section class="mod-card" id="bpTrendsSection">' +
          '<div class="mod-head"><h2 class="mod-title">📈 组织氛围历史趋势 · 按月 MoM</h2></div>' +
          renderFogMaskCard(d.deptInfo, '按月/按周历史氛围趋势曲线') +
        '</section>'
      );
    }
    const series = td.series || [];
    const deltas = td.latestDeltas || {};
    const selIdx = (state.trendsSelectedIdx >= 0 && state.trendsSelectedIdx < series.length)
      ? state.trendsSelectedIdx
      : (series.length - 1);
    const activePt = series[selIdx] || series[series.length - 1] || {};
    const roleScopeTag = state.role === 'bp'
      ? 'BP 氛围运营视角'
      : (state.role === 'director'
          ? ('总监视角 · ' + (d.scopeId === 'all_bu' ? '全 BU 聚合' : esc(d.deptInfo.name)))
          : ('部门负责人视角 · ' + esc(d.deptInfo.name)));

    // Pure inline SVG Multi-Line + Area Trend Chart (760 x 240)
    const W = 760;
    const H = 236;
    const padL = 44;
    const padR = 26;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const yMin = 55;
    const yMax = 100;

    function xFor(i) {
      if (series.length <= 1) return padL + plotW / 2;
      return padL + (i / (series.length - 1)) * plotW;
    }
    function yFor(v) {
      const clamped = Math.min(yMax, Math.max(yMin, Number(v || 75)));
      return padT + ((yMax - clamped) / (yMax - yMin)) * plotH;
    }

    function buildCurvePaths(key) {
      const pts = series.map(function (pt, idx) {
        return { x: xFor(idx), y: yFor(pt[key]) };
      });
      const lineD = pts.map(function (p, i) {
        return (i === 0 ? 'M' : 'L') + p.x.toFixed(1) + ',' + p.y.toFixed(1);
      }).join(' ');
      const areaD = lineD +
        ' L' + pts[pts.length - 1].x.toFixed(1) + ',' + (padT + plotH).toFixed(1) +
        ' L' + pts[0].x.toFixed(1) + ',' + (padT + plotH).toFixed(1) + ' Z';
      return { pts: pts, lineD: lineD, areaD: areaD };
    }

    const curves = [
      { key: 'ethos', label: '风气', color: '#059669', fill: 'rgba(5,150,105,0.10)' },
      { key: 'morale', label: '士气', color: '#d97706', fill: 'rgba(217,119,6,0.09)' },
      { key: 'confidence', label: '信心', color: '#0284c7', fill: 'rgba(2,132,199,0.09)' }
    ];
    const gridTicks = [60, 70, 80, 90, 100];
    const activeX = xFor(selIdx);

    const svgHtml =
      '<svg class="trend-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="组织氛围历史趋势折线图">' +
        gridTicks.map(function (tk) {
          const gy = yFor(tk);
          return (
            '<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '" stroke="#e2e8f0" stroke-dasharray="4 4" stroke-width="1" />' +
            '<text x="' + (padL - 8) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#64748b">' + tk + '</text>'
          );
        }).join('') +
        // Selected vertical highlight guide
        '<line x1="' + activeX.toFixed(1) + '" y1="' + padT + '" x2="' + activeX.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="3 3" />' +
        // Areas then lines
        curves.map(function (c) {
          const path = buildCurvePaths(c.key);
          return '<path d="' + path.areaD + '" fill="' + c.fill + '" />';
        }).join('') +
        curves.map(function (c) {
          const path = buildCurvePaths(c.key);
          return '<path d="' + path.lineD + '" fill="none" stroke="' + c.color + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />';
        }).join('') +
        // Data-point circles & clickable hit columns
        curves.map(function (c) {
          const path = buildCurvePaths(c.key);
          return path.pts.map(function (p, idx) {
            const isSel = idx === selIdx;
            return (
              '<circle class="trend-point-hit" data-action="select-trend-point" data-trend-idx="' + idx + '" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (isSel ? '5.5' : '3.8') + '" fill="#ffffff" stroke="' + c.color + '" stroke-width="' + (isSel ? '3' : '2.2') + '">' +
                '<title>' + esc(series[idx].period) + ' ' + c.label + '：' + fmtNum(series[idx][c.key], 1) + '</title>' +
              '</circle>'
            );
          }).join('');
        }).join('') +
        // X-axis period labels (clickable)
        series.map(function (pt, idx) {
          const px = xFor(idx);
          const isSel = idx === selIdx;
          return (
            '<text class="trend-point-hit" data-action="select-trend-point" data-trend-idx="' + idx + '" x="' + px.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11.5" font-weight="' + (isSel ? '800' : '600') + '" fill="' + (isSel ? '#0f172a' : '#64748b') + '">' +
              esc(pt.label || pt.period) +
            '</text>'
          );
        }).join('') +
      '</svg>';

    return (
      '<section class="mod-card" id="bpTrendsSection">' +
        '<div class="mod-head">' +
          '<div>' +
            '<h2 class="mod-title">' +
              '📈 组织氛围历史趋势 · ' + (gran === 'month' ? '按月 MoM' : '按周参考 WoW') +
              '<span class="pill pill-blue">仅展示风气 / 士气 / 信心</span>' +
              '<span class="pill pill-slate trend-role-scope-badge">' + roleScopeTag + '</span>' +
            '</h2>' +
            '<p class="mod-sub">默认按月（MoM）观察长期组织趋势，避免短期单周噪声误判；点击任意月份圆点查看当期详情</p>' +
          '</div>' +
          '<div class="badge-row">' +
            '<button type="button" class="btn-outline' + (gran === 'month' ? ' active' : '') + '" data-action="trends-granularity" data-gran="month">📅 按月（MoM，推荐）</button>' +
            '<button type="button" class="btn-outline' + (gran === 'week' ? ' active' : '') + '" data-action="trends-granularity" data-gran="week">🗓️ 按周参考</button>' +
          '</div>' +
        '</div>' +

        '<div class="trend-delta-strip">' +
          '<div class="trend-delta-chip"><span class="trend-dot-swatch" style="background:#059669;"></span>风气 ' + fmtNum(series[series.length - 1] && series[series.length - 1].ethos, 1) + ' ' + fmtDeltaBadge(deltas.ethos, '%') + '</div>' +
          '<div class="trend-delta-chip"><span class="trend-dot-swatch" style="background:#d97706;"></span>士气 ' + fmtNum(series[series.length - 1] && series[series.length - 1].morale, 1) + ' ' + fmtDeltaBadge(deltas.morale, '%') + '</div>' +
          '<div class="trend-delta-chip"><span class="trend-dot-swatch" style="background:#0284c7;"></span>信心 ' + fmtNum(series[series.length - 1] && series[series.length - 1].confidence, 1) + ' ' + fmtDeltaBadge(deltas.confidence, '%') + '</div>' +
          '<div class="trend-delta-chip">💚 回应闭环率 ' + fmtNum(series[series.length - 1] && series[series.length - 1].responseRate, 1) + '% ' + fmtDeltaBadge(deltas.responseRate, '%') + '</div>' +
        '</div>' +

        '<div class="trend-chart-wrap">' +
          svgHtml +
          '<div class="trend-period-tabs">' +
            series.map(function (pt, idx) {
              return (
                '<button type="button" class="btn-outline' + (idx === selIdx ? ' active' : '') + '" style="padding:3px 9px;font-size:0.76rem;" data-action="select-trend-point" data-trend-idx="' + idx + '">' +
                  esc(pt.period) +
                '</button>'
              );
            }).join('') +
          '</div>' +
        '</div>' +

        '<div class="trend-inspector-card" id="bpTrendInspectorCard">' +
          '<div style="min-width:0;flex:1 1 320px;" id="bpTrendInspectorBody">' +
            '<div style="font-size:0.86rem;font-weight:800;color:#0f172a;margin-bottom:5px;">' +
              '🔎 当期详情检视 · ' + esc(activePt.period || '') +
            '</div>' +
            '<div class="badge-row" style="margin-bottom:6px;">' +
              '<span class="pill pill-green">风气 ' + fmtNum(activePt.ethos, 1) + '</span>' +
              '<span class="pill pill-amber">士气 ' + fmtNum(activePt.morale, 1) + '</span>' +
              '<span class="pill pill-blue">信心 ' + fmtNum(activePt.confidence, 1) + '</span>' +
              '<span class="pill pill-slate">匿名心声 ' + clampNum(activePt.totalVoices, 0, 99999, 0) + ' 条</span>' +
              '<span class="pill pill-green">回应率 ' + fmtNum(activePt.responseRate, 1) + '%</span>' +
            '</div>' +
            '<div style="font-size:0.82rem;color:#334155;">' + esc(activePt.highlight || '组织氛围总体平稳向好。') + '</div>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function levelMetaForAnnouncement(level) {
    if (level === 'welfare') return { label: '🎁 福利活动', pillCls: 'pill-green' };
    if (level === 'important') return { label: '⚠️ 重要提醒', pillCls: 'pill-red' };
    return { label: '📣 常规通知', pillCls: 'pill-blue' };
  }

  function renderBpAnnouncementView() {
    if (state.role !== 'bp') return '';
    const list = Array.isArray(state.announcements) ? state.announcements : [];
    const activeCnt = list.filter(function (a) { return a && a.active !== false; }).length;
    const lvOpts = [
      { id: 'normal', label: '📣 常规通知' },
      { id: 'welfare', label: '🎁 福利活动' },
      { id: 'important', label: '⚠️ 重要提醒' }
    ];
    const curLv = levelMetaForAnnouncement(state.announceLevel);

    return (
      '<section class="mod-card">' +
        '<div class="mod-head">' +
          '<div>' +
            '<h2 class="mod-title">📢 部门公告广播 <span class="pill pill-green">生效中 ' + activeCnt + ' 条</span></h2>' +
            '<p class="mod-sub">通过 SSE 实时推送至全服所有在线地图（无视工区/房间 AOI 过滤），支持一键撤回历史公告</p>' +
          '</div>' +
        '</div>' +

        '<div class="announce-layout-grid">' +
          '<div class="announce-form-card">' +
            '<h3 style="margin:0 0 10px;font-size:0.95rem;font-weight:800;">✍️ 新建部门公告</h3>' +
            '<div style="font-size:0.79rem;font-weight:700;color:#334155;margin-bottom:5px;">公告样式标签：</div>' +
            '<div class="status-radio-row" style="margin-top:0;">' +
              lvOpts.map(function (opt) {
                const act = state.announceLevel === opt.id ? ' active' : '';
                return '<button type="button" class="status-opt-btn' + act + '" data-action="set-announce-level" data-level="' + opt.id + '">' + opt.label + '</button>';
              }).join('') +
            '</div>' +
            '<label style="font-size:0.79rem;font-weight:700;color:#334155;" for="announceTitleInput">公告标题</label>' +
            '<input type="text" id="announceTitleInput" class="drawer-input" placeholder="例如：本季度星光兑换联名实物周边开启线下凭码领取！" value="' + esc(state.announceTitle) + '" style="margin-bottom:10px;" />' +
            '<label style="font-size:0.79rem;font-weight:700;color:#334155;" for="announceBodyInput">公告正文</label>' +
            '<textarea id="announceBodyInput" class="drawer-textarea" placeholder="写明活动时间、领取方式或协作提醒，语气轻松真诚...">' + esc(state.announceBody) + '</textarea>' +

            (state.announceConfirmOpen
              ? '<div class="announce-confirm-bar" role="alertdialog">' +
                  '<div class="drawer-confirm-title">⚠️ 确认立即向全服在线同事推送弹窗公告？</div>' +
                  '<div class="drawer-confirm-scope">' +
                    '<span class="pill ' + curLv.pillCls + '">' + curLv.label + '</span> ' +
                    '<strong>' + esc(state.announceTitle) + '</strong><br/>' +
                    esc(state.announceBody) +
                  '</div>' +
                  '<div class="drawer-confirm-actions">' +
                    '<button type="button" class="btn-outline" data-action="cancel-announce-confirm"' + (state.announceSending ? ' disabled' : '') + '>返回修改</button>' +
                    '<button type="button" class="btn-primary" data-action="confirm-announce-publish"' + (state.announceSending ? ' disabled' : '') + '>' +
                      (state.announceSending ? '⏳ 正在推送…' : '🚀 确认全服推送') +
                    '</button>' +
                  '</div>' +
                '</div>'
              : '<div style="margin-top:12px;display:flex;justify-content:flex-end;">' +
                  '<button type="button" class="btn-primary" data-action="request-announce-confirm">🚀 立即推送全服弹窗</button>' +
                '</div>') +
          '</div>' +

          '<div>' +
            '<h3 style="margin:0 0 10px;font-size:0.95rem;font-weight:800;">📜 最近已发布公告 (' + list.length + ')</h3>' +
            (list.length === 0
              ? '<div style="padding:20px;background:#f8fafc;border-radius:9px;color:#64748b;text-align:center;">暂无已发布的全服公告，可在左侧编辑并即时推送。</div>'
              : list.map(function (ann) {
                  const lm = levelMetaForAnnouncement(ann.level);
                  const isAct = ann.active !== false;
                  return (
                    '<article class="announce-history-item' + (isAct ? '' : ' is-revoked') + '">' +
                      '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
                        '<div class="badge-row" style="margin-bottom:4px;">' +
                          '<span class="pill ' + lm.pillCls + '">' + lm.label + '</span>' +
                          (isAct
                            ? '<span class="pill pill-green">🟢 展示中</span>'
                            : '<span class="pill pill-slate">已撤回</span>') +
                          '<span style="font-size:0.75rem;color:#64748b;">' + esc(fmtAdminTime(ann.createdAt)) + '</span>' +
                        '</div>' +
                        (isAct
                          ? '<button type="button" class="btn-outline" style="padding:3px 9px;font-size:0.76rem;" data-action="revoke-announcement" data-ann-id="' + esc(ann.id) + '">撤回</button>'
                          : '') +
                      '</div>' +
                      '<div style="font-weight:700;font-size:0.9rem;color:#0f172a;margin-bottom:3px;">' + esc(ann.title) + '</div>' +
                      '<div style="font-size:0.82rem;color:#475569;white-space:pre-wrap;">' + esc(ann.body) + '</div>' +
                    '</article>'
                  );
                }).join('')) +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function renderBpEconomyConfigView() {
    if (state.role !== 'bp') return '';
    const cfg = state.economyConfig || buildDefaultEconomyConfigClient();
    const exRate = Math.max(1, Number(cfg.exchangeRate || 10));
    const g = cfg.gacha || { singleCost: 50, tenCost: 450, pityMax: 80 };
    const prizes = Array.isArray(cfg.prizes) ? cfg.prizes : [];

    const singleRmb = (Number(g.singleCost || 50) / exRate).toFixed(1);
    const tenRmb = (Number(g.tenCost || 450) / exRate).toFixed(1);
    const pityRmb = ((Number(g.pityMax || 80) * Number(g.tenCost || 450) / 10) / exRate).toFixed(0);
    const totalPoolRmb = prizes.reduce(function (sum, p) {
      if (p.enabled === false) return sum;
      return sum + (Number(p.starlightPrice || 0) * Number(p.quarterlyStock || 0)) / exRate;
    }, 0);
    const perCapitaRmb = (totalPoolRmb / Math.max(1, TOTAL_BU_HEADCOUNT)).toFixed(1);

    const rawCodes = Array.isArray(state.redemptionCodes) ? state.redemptionCodes : [];
    const qCode = String(state.redemptionSearch || '').trim().toLowerCase();
    const filteredCodes = rawCodes.filter(function (c) {
      if (!qCode) return true;
      return String(c.code || '').toLowerCase().includes(qCode) || String(c.giftName || '').toLowerCase().includes(qCode);
    });
    const rStats = state.redemptionStats || {
      totalCount: rawCodes.length,
      issuedCount: rawCodes.filter(function (c) { return c.status === 'issued'; }).length,
      claimedCount: rawCodes.filter(function (c) { return c.status === 'claimed'; }).length
    };

    return (
      '<section class="mod-card">' +
        '<div class="mod-head">' +
          '<div>' +
            '<h2 class="mod-title">💰 星光经济与兑换配置 <span class="pill pill-green">' + exRate + '✨ ≈ ¥1 平衡锚点</span></h2>' +
            '<p class="mod-sub">' + esc(cfg.anchorNote || '支持实时调节星光兑换实物周边清单，兑换成功后发放唯一码线下匿名领奖') + '</p>' +
          '</div>' +
          '<div class="badge-row">' +
            '<button type="button" class="btn-outline" data-action="eco-reset-config">↺ 恢复平衡默认</button>' +
            '<button type="button" class="btn-primary" data-action="eco-save-config"' + (state.economySaving ? ' disabled' : '') + '>' +
              (state.economySaving ? '⏳ 保存中…' : '💾 保存配置并同步全服') +
            '</button>' +
          '</div>' +
        '</div>' +

        '<!-- 10✨ ≈ ¥1 Live Budget Estimator -->' +
        '<div class="budget-estimator-grid">' +
          '<div class="budget-kpi-card">' +
            '<div class="budget-kpi-label">单抽 / 十连 折合人民币</div>' +
            '<div class="budget-kpi-val">¥' + singleRmb + ' / ¥' + tenRmb + '</div>' +
            '<div class="budget-kpi-sub">单抽 ' + Number(g.singleCost || 50) + '✨ · 十连 ' + Number(g.tenCost || 450) + '✨</div>' +
          '</div>' +
          '<div class="budget-kpi-card">' +
            '<div class="budget-kpi-label">终极大奖保底折合上限</div>' +
            '<div class="budget-kpi-val">≈ ¥' + pityRmb + '</div>' +
            '<div class="budget-kpi-sub">每 ' + Number(g.pityMax || 80) + ' 抽必得当期终极大奖</div>' +
          '</div>' +
          '<div class="budget-kpi-card">' +
            '<div class="budget-kpi-label">本季度奖池总预算估算</div>' +
            '<div class="budget-kpi-val" style="color:#059669;">¥' + Math.round(totalPoolRmb).toLocaleString() + '</div>' +
            '<div class="budget-kpi-sub">启用奖品 ' + prizes.filter(function (p) { return p.enabled !== false; }).length + ' 款 · 按在架库存满兑测算</div>' +
          '</div>' +
          '<div class="budget-kpi-card">' +
            '<div class="budget-kpi-label">全 BU 人均季度预算参考</div>' +
            '<div class="budget-kpi-val">¥' + perCapitaRmb + ' / 人</div>' +
            '<div class="budget-kpi-sub">按当前全 BU ' + TOTAL_BU_HEADCOUNT + ' 人口径估算</div>' +
          '</div>' +
        '</div>' +

        '<!-- Editable Gacha Core Params -->' +
        '<div class="eco-gacha-params-row">' +
          '<div class="eco-field-box">' +
            '<label for="ecoExRate">汇率锚点（星光✨ = ¥1）</label>' +
            '<input type="number" id="ecoExRate" class="eco-input-sm" min="1" max="1000" value="' + exRate + '" />' +
          '</div>' +
          '<div class="eco-field-box">' +
            '<label for="ecoSingleCost">单抽消耗（星光✨）</label>' +
            '<input type="number" id="ecoSingleCost" class="eco-input-sm" min="1" max="10000" value="' + Number(g.singleCost || 50) + '" />' +
          '</div>' +
          '<div class="eco-field-box">' +
            '<label for="ecoTenCost">十连消耗（星光✨）</label>' +
            '<input type="number" id="ecoTenCost" class="eco-input-sm" min="1" max="100000" value="' + Number(g.tenCost || 450) + '" />' +
          '</div>' +
          '<div class="eco-field-box">' +
            '<label for="ecoPityMax">保底抽数上限（次）</label>' +
            '<input type="number" id="ecoPityMax" class="eco-input-sm" min="1" max="500" value="' + Number(g.pityMax || 80) + '" />' +
          '</div>' +
        '</div>' +

        '<!-- Editable Prize & Merch Table -->' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:8px;">' +
          '<strong style="font-size:0.9rem;color:#0f172a;">🎁 终极大奖 &amp; L3/L4 品牌周边可编辑配置表</strong>' +
          '<button type="button" class="btn-outline" data-action="eco-add-prize">➕ 新增周边奖品项</button>' +
        '</div>' +
        '<div class="wt-table-wrap">' +
          '<table class="wt-table">' +
            '<thead>' +
              '<tr>' +
                '<th>档位</th>' +
                '<th>奖品名称（确认品牌周边后可直接改名）</th>' +
                '<th>兑换星光 (✨)</th>' +
                '<th>折合参考</th>' +
                '<th>季度库存 (件)</th>' +
                '<th>上架</th>' +
                '<th>操作</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody>' +
              prizes.map(function (p, idx) {
                const rmb = (Number(p.starlightPrice || 0) / exRate).toFixed(1);
                const tierCls = p.tier === 'grand' ? 'pill-red' : (p.tier === 'L4' ? 'pill-purple' : 'pill-blue');
                return (
                  '<tr>' +
                    '<td><span class="pill ' + tierCls + '">' + esc(p.tierLabel || p.tier || 'L3') + '</span></td>' +
                    '<td><input type="text" class="eco-input-wide" data-eco-prize-idx="' + idx + '" data-eco-field="name" value="' + esc(p.name) + '" /></td>' +
                    '<td><input type="number" class="eco-input-sm" min="0" max="100000" data-eco-prize-idx="' + idx + '" data-eco-field="starlightPrice" value="' + Number(p.starlightPrice || 0) + '" /></td>' +
                    '<td><strong>≈ ¥' + rmb + '</strong></td>' +
                    '<td><input type="number" class="eco-input-sm" min="0" max="10000" data-eco-prize-idx="' + idx + '" data-eco-field="quarterlyStock" value="' + Number(p.quarterlyStock || 0) + '" /></td>' +
                    '<td><input type="checkbox" data-eco-prize-idx="' + idx + '" data-eco-field="enabled"' + (p.enabled !== false ? ' checked' : '') + ' /></td>' +
                    '<td><button type="button" class="btn-outline" style="padding:3px 8px;font-size:0.75rem;" data-action="eco-remove-prize" data-prize-idx="' + idx + '">删除</button></td>' +
                  '</tr>'
                );
              }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>' +
      '</section>' +

      '<!-- v32.0 MVP Redemption Codes Ledger (BP-only, ZERO employee identity!) -->' +
      '<section class="mod-card" id="redemptionLedgerCard">' +
        '<div class="mod-head">' +
          '<div>' +
            '<h2 class="mod-title">🎁 兑换码核销台 <span class="pill pill-purple">零员工身份 · 仅凭码核销</span></h2>' +
            '<p class="mod-sub">员工在「星光兑换」兑奖后获得唯一兑换码（OASIS-XXXX-XXXX），线下领奖时 BP 凭码核销，全程不记录不展示任何姓名或工号。</p>' +
          '</div>' +
          '<div class="badge-row">' +
            '<span class="pill pill-slate">累计发放 ' + clampNum(rStats.totalCount, 0, 999999, 0) + '</span>' +
            '<span class="pill pill-amber">待核销 ' + clampNum(rStats.issuedCount, 0, 999999, 0) + '</span>' +
            '<span class="pill pill-green">已核销 ' + clampNum(rStats.claimedCount, 0, 999999, 0) + '</span>' +
            '<button type="button" class="btn-outline" data-action="redeem-refresh-codes"' + (state.redemptionLoading ? ' disabled' : '') + '>' +
              (state.redemptionLoading ? '⏳ 刷新中…' : '🔄 刷新核销台') +
            '</button>' +
          '</div>' +
        '</div>' +

        '<div class="redemption-ledger-toolbar">' +
          '<input type="text" id="redemptionSearchInput" class="drawer-input" placeholder="输入唯一兑换码（如 OASIS-A1B2-C3D4）或奖品名称快速检索…" value="' + esc(state.redemptionSearch || '') + '" />' +
        '</div>' +

        (filteredCodes.length === 0
          ? '<div class="empty-state-box" style="padding:18px;background:#f8fafc;border-radius:10px;border:1px dashed #cbd5e1;color:#64748b;text-align:center;">' +
              (rawCodes.length === 0
                ? '🎁 暂无已发放的唯一兑换码；员工在「星光兑换」完成兑换后将实时出现在此核销台。'
                : '🔍 未匹配到符合筛选条件的兑换码，请检查输入。') +
            '</div>'
          : '<div class="wt-table-wrap">' +
              '<table class="wt-table">' +
                '<thead>' +
                  '<tr>' +
                    '<th>唯一兑换码</th>' +
                    '<th>实物奖品名称</th>' +
                    '<th>消耗星光</th>' +
                    '<th>发放时间</th>' +
                    '<th>状态</th>' +
                    '<th>核销操作</th>' +
                  '</tr>' +
                '</thead>' +
                '<tbody>' +
                  filteredCodes.map(function (rc) {
                    const isClaimed = rc.status === 'claimed';
                    const isBusy = state.redemptionVerifyingCode === rc.code;
                    return (
                      '<tr>' +
                        '<td><code class="redemption-code-mono">' + esc(rc.code) + '</code></td>' +
                        '<td><strong>' + esc(rc.giftName || rc.giftId || '实物周边') + '</strong></td>' +
                        '<td>' + clampNum(rc.cost, 0, 999999, 0) + '✨</td>' +
                        '<td>' + esc(fmtAdminTime(rc.createdAt)) + '</td>' +
                        '<td>' +
                          (isClaimed
                            ? '<span class="pill pill-green">✅ 已核销</span>'
                            : '<span class="pill pill-amber">⏳ 待线下核销</span>') +
                        '</td>' +
                        '<td>' +
                          (isClaimed
                            ? '<span style="font-size:0.78rem;color:#64748b;">核销于 ' + esc(fmtAdminTime(rc.verifiedAt)) + '</span>'
                            : '<button type="button" class="btn-primary" style="padding:4px 12px;font-size:0.78rem;" data-action="redeem-verify-code" data-code="' + esc(rc.code) + '"' + (isBusy ? ' disabled' : '') + '>' +
                                (isBusy ? '核销中…' : '✅ 核销') +
                              '</button>') +
                        '</td>' +
                      '</tr>'
                    );
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>') +
      '</section>'
    );
  }

  function renderBpOpsAgentView() {
    if (state.role !== 'bp') return '';
    const ops = state.opsAgentData || buildFallbackOpsAgentData();
    const mods = Array.isArray(ops.modules) ? ops.modules : [];
    const recs = Array.isArray(ops.recommendations) ? ops.recommendations : [];
    const sch = ops.schedule || { enabled: true, frequency: 'weekly', sendTime: '16:00', webhookUrl: '', channelName: '组织氛围运营工作群' };
    const tickets = Array.isArray(ops.digitalEmployeeInbox) ? ops.digitalEmployeeInbox : [];
    const openTktCnt = tickets.filter(function (t) { return t.status === 'open'; }).length;

    return (
      '<section class="mod-card">' +
        '<div class="mod-head">' +
          '<div>' +
            '<h2 class="mod-title">🤖 运营数据 Agent 与数字员工工作台 <span class="pill pill-green">实时聚合 · 零个人追踪</span></h2>' +
            '<p class="mod-sub">自动汇总 5 大模块实时参与热度、生成大白话运营优化建议、配置群定时推送并预处理群内体验反馈</p>' +
          '</div>' +
        '</div>' +

        '<!-- 5 Live Module Engagement Cards -->' +
        '<div class="ops-mod-grid">' +
          mods.map(function (m) {
            const sc = clampNum(m.engagementScore, 0, 100, 60);
            const pillCls = m.level === '高活跃' ? 'pill-green' : (m.level === '稳健' ? 'pill-blue' : 'pill-amber');
            return (
              '<div class="ops-mod-card">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
                  '<strong style="font-size:0.86rem;">' + esc(m.icon || '📊') + ' ' + esc(m.name) + '</strong>' +
                  '<span class="pill ' + pillCls + '">' + esc(m.level) + '</span>' +
                '</div>' +
                '<div class="bar-track"><div class="bar-fill" style="width:' + sc + '%;"></div></div>' +
                '<div style="font-size:0.75rem;color:#475569;line-height:1.45;">' + esc(m.metricsText) + '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>' +

        '<!-- Plain-language Operational Recommendations -->' +
        '<div class="three-col-grid">' +
          recs.map(function (r) {
            return (
              '<div class="info-subcard">' +
                '<h4><span class="pill pill-blue" style="margin-right:6px;">' + esc(r.tag || '建议') + '</span>' + esc(r.title) + '</h4>' +
                '<p>' + esc(r.action) + '</p>' +
              '</div>'
            );
          }).join('') +
        '</div>' +

        '<div class="ops-two-col">' +
          '<!-- Scheduled Push Task Config -->' +
          '<div class="announce-form-card">' +
            '<h3 style="margin:0 0 8px;font-size:0.94rem;font-weight:800;">⏰ 定时推送任务配置（群简报）</h3>' +
            '<div style="font-size:0.79rem;color:#64748b;margin-bottom:8px;">按周或按月自动汇总功能活跃度与运营建议推送至指定工作群 Webhook</div>' +
            '<div class="status-radio-row" style="margin-top:0;">' +
              '<button type="button" class="status-opt-btn' + (sch.frequency === 'weekly' ? ' active' : '') + '" data-action="ops-set-freq" data-freq="weekly">📅 每周推送（周五）</button>' +
              '<button type="button" class="status-opt-btn' + (sch.frequency === 'monthly' ? ' active' : '') + '" data-action="ops-set-freq" data-freq="monthly">🗓️ 每月推送（月末）</button>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:1fr 120px;gap:10px;margin-bottom:8px;">' +
              '<div>' +
                '<label style="font-size:0.77rem;font-weight:700;color:#334155;" for="opsChannelInput">推送群名称</label>' +
                '<input type="text" id="opsChannelInput" class="drawer-input" value="' + esc(sch.channelName || '组织氛围运营工作群') + '" />' +
              '</div>' +
              '<div>' +
                '<label style="font-size:0.77rem;font-weight:700;color:#334155;" for="opsTimeInput">推送时间</label>' +
                '<input type="time" id="opsTimeInput" class="drawer-input" value="' + esc(sch.sendTime || '16:00') + '" />' +
              '</div>' +
            '</div>' +
            '<label style="font-size:0.77rem;font-weight:700;color:#334155;" for="opsWebhookInput">群机器人 Webhook URL（可选）</label>' +
            '<input type="url" id="opsWebhookInput" class="drawer-input" placeholder="https://open.feishu.cn/open-apis/bot/v2/hook/..." value="' + esc(sch.webhookUrl || '') + '" />' +
            '<div style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<button type="button" class="btn-outline" data-action="ops-toggle-preview">' +
                (state.opsReportPreviewOpen ? '▴ 收起推送报告预览' : '📋 预览推送报告') +
              '</button>' +
              '<button type="button" class="btn-primary" data-action="ops-save-schedule"' + (state.opsScheduleSaving ? ' disabled' : '') + '>' +
                (state.opsScheduleSaving ? '⏳ 保存中…' : '💾 保存定时推送') +
              '</button>' +
            '</div>' +
            (state.opsReportPreviewOpen
              ? '<div class="ops-report-preview">' +
                  esc(ops.reportPreview || '') +
                  '\n\n<button type="button" class="btn-outline" style="margin-top:6px;padding:3px 9px;font-size:0.74rem;" data-action="ops-copy-preview">📄 一键复制简报正文</button>' +
                '</div>'
              : '') +
          '</div>' +

          '<!-- Digital Employee Conversation Handling Preview -->' +
          '<div>' +
            '<h3 style="margin:0 0 8px;font-size:0.94rem;font-weight:800;">🤖 数字员工对话处理预览 <span class="pill pill-blue">待处理 ' + openTktCnt + ' 条</span></h3>' +
            '<div style="font-size:0.79rem;color:#64748b;margin-bottom:10px;">数字员工自动接住社群反馈与体验 Bug，生成分类建议，BP 可一键标记已解决或转为待办任务</div>' +
            tickets.map(function (tkt) {
              const isDone = tkt.status !== 'open';
              const catCls = tkt.category === '体验 Bug' ? 'pill-red' : (tkt.category === '活动咨询' ? 'pill-amber' : 'pill-blue');
              const stLabel = tkt.status === 'resolved' ? '✅ 已处理解决' : (tkt.status === 'task_created' ? '📌 已转为待办任务' : '⏳ 待 BP 确认');
              return (
                '<article class="digital-emp-card' + (isDone ? ' is-done' : '') + '">' +
                  '<div class="badge-row">' +
                    '<span class="pill ' + catCls + '">' + esc(tkt.category) + '</span>' +
                    '<span class="pill pill-slate">' + esc(tkt.channel) + '</span>' +
                    '<span class="pill ' + (isDone ? 'pill-green' : 'pill-amber') + '">' + stLabel + '</span>' +
                  '</div>' +
                  '<div style="font-size:0.84rem;font-weight:700;color:#0f172a;margin:4px 0;">' + esc(tkt.summary) + '</div>' +
                  '<div style="font-size:0.8rem;color:#475569;background:#f8fafc;padding:7px 9px;border-radius:6px;margin-bottom:8px;">' +
                    '<strong>🤖 数字员工建议：</strong>' + esc(tkt.suggestedAction) +
                  '</div>' +
                  (!isDone
                    ? '<div class="triage-actions-row">' +
                        '<button type="button" class="btn-emerald" style="padding:5px 10px;font-size:0.78rem;" data-action="ops-ticket-action" data-ticket-id="' + esc(tkt.id) + '" data-ticket-op="resolve_ticket">✅ 标记已处理</button>' +
                        '<button type="button" class="btn-assign" style="padding:5px 10px;font-size:0.78rem;" data-action="ops-ticket-action" data-ticket-id="' + esc(tkt.id) + '" data-ticket-op="create_task">📌 转为待办任务</button>' +
                      '</div>'
                    : '<button type="button" class="btn-outline" style="padding:3px 9px;font-size:0.75rem;" data-action="ops-ticket-action" data-ticket-id="' + esc(tkt.id) + '" data-ticket-op="reopen_ticket">↩️ 重新打开</button>') +
                '</article>'
              );
            }).join('') +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  // -------------------------------------------------------------------------
  // 8. Slide-Over Reply Drawer (`署名回答 / 整体回应 / 回音匣回复`)
  // -------------------------------------------------------------------------
  let _aiDraftSeq = 0;

  function newDrawerIdempotencyKey() {
    return 'pub_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  }

  function openReplyDrawerForItem(item) {
    if (!item) return;
    if (item.targetType === 'bp_whisper' && state.role !== 'bp') return;
    ++_aiDraftSeq;
    state.drawerOpen = true;
    state.drawerItem = item;
    state.drawerStatusTag = '已回答';
    state.drawerTemplateId = '';
    state.drawerAiLoading = false;
    state.drawerConfirmOpen = false;
    state.drawerPublishing = false;
    state.drawerIdempotencyKey = '';
    state.drawerTitle = item.targetType === 'bp_whisper'
      ? ('回音匣温暖回复 · ' + String(item.tag || item.category || '树洞悄悄话').replace(/^BP悄悄话\s*·\s*/, ''))
      : ('关于「' + String(item.title || '').replace(/^@\S+\s*/, '').slice(0, 28) + '」的回应');
    state.drawerBody = '';
    renderReplyDrawer();
  }

  function openReplyDrawerForWhisper(ticketCode) {
    if (state.role !== 'bp' || !state.data) return;
    const w = (state.data.bpWhispers || []).find(function (x) {
      return String(x.ticketCode || x.id) === String(ticketCode);
    });
    if (!w) return;
    const wDeptMeta = getDeptMetaById(w.deptId);
    openReplyDrawerForItem({
      targetType: 'bp_whisper',
      targetId: w.ticketCode || String(w.id),
      deptId: w.deptId || 'dept_agent',
      deptName: w.deptName || (wDeptMeta && wDeptMeta.name) || '部门团队',
      lead: 'HRBP',
      tag: w.tag || '树洞悄悄话',
      category: 'BP悄悄话 · ' + (w.tag || '树洞悄悄话'),
      severity: w.isOverdue ? 'P0' : 'P1',
      resonanceCount: 1,
      title: '🔒 匿名悄悄话 [' + (w.ticketCode || w.id) + '] · ' + (w.tag || '树洞悄悄话'),
      summary: w.content || w.text || '',
      mentionTarget: '@HRBP',
      aiSupplements: [],
      dueAt: w.dueAt,
      remainingWorkdays: w.remainingWorkdays ?? 2,
      isOverdue: Boolean(w.isOverdue)
    });
  }

  function closeReplyDrawer() {
    ++_aiDraftSeq;
    state.drawerOpen = false;
    state.drawerItem = null;
    state.drawerTemplateId = '';
    state.drawerAiLoading = false;
    state.drawerConfirmOpen = false;
    state.drawerPublishing = false;
    state.drawerIdempotencyKey = '';
    renderReplyDrawer();
  }

  function syncDrawerInputsToState() {
    const titleEl = document.getElementById('drawerTitleInput');
    const bodyEl = document.getElementById('drawerBodyInput');
    const nextDateEl = document.getElementById('drawerNextDateInput');
    const reasonEl = document.getElementById('drawerCannotReasonInput');
    if (titleEl) state.drawerTitle = titleEl.value;
    if (bodyEl) state.drawerBody = bodyEl.value;
    if (nextDateEl) state.drawerNextDate = nextDateEl.value;
    if (reasonEl) state.drawerCannotReason = reasonEl.value;
  }

  function applyReplyTemplate(templateId) {
    const item = state.drawerItem;
    if (!item) return;
    const pool = item.targetType === 'bp_whisper'
      ? WARM_REPLY_TEMPLATES.bp_whisper
      : WARM_REPLY_TEMPLATES.public_org;
    const tpl = pool.find(function (t) { return t.id === templateId; });
    if (!tpl) return;
    ++_aiDraftSeq;
    state.drawerAiLoading = false;
    state.drawerTemplateId = tpl.id;
    state.drawerTitle = tpl.title;
    state.drawerBody = tpl.body;
    state.drawerConfirmOpen = false;
    state.drawerIdempotencyKey = newDrawerIdempotencyKey();
    renderReplyDrawer();
  }

  function getResponderRoleCode() {
    if (state.role === 'bp') return 'hrbp';
    if (state.role === 'director') return 'director';
    return 'manager';
  }

  function getResponderRoleLabel() {
    if (state.role === 'bp') return 'HRBP (hrbp)';
    if (state.role === 'director') return '业务线总监 (director)';
    return '部门负责人 (manager)';
  }

  function renderReplyDrawer() {
    const backdrop = document.getElementById('replyDrawerBackdrop');
    const mount = document.getElementById('replyDrawerContentMount');
    if (!backdrop || !mount) return;

    if (!state.drawerOpen || !state.drawerItem) {
      backdrop.classList.add('hidden');
      backdrop.setAttribute('aria-hidden', 'true');
      mount.innerHTML = '';
      return;
    }

    backdrop.classList.remove('hidden');
    backdrop.setAttribute('aria-hidden', 'false');

    const item = state.drawerItem;
    const isWhisper = item.targetType === 'bp_whisper';
    const isHrbpTopic = !isWhisper && isHrbpTargetItem(item);
    const statusOptions = [
      '已回答',
      '在讨论·写下次回复时间',
      '有进展',
      '暂时不能说·写原因'
    ];
    const templates = isWhisper ? WARM_REPLY_TEMPLATES.bp_whisper : WARM_REPLY_TEMPLATES.public_org;
    const supplements = Array.isArray(item.aiSupplements) && item.aiSupplements.length > 0
      ? item.aiSupplements
      : ['多位同感同事补充：希望能给一个明确的改善时间点', '大家愿意配合错峰或异步模板，只要规则清晰透明'];

    let headingTxt = '✍️ 署名回答 / 整体回应';
    let subHeadTxt = '署名：' + esc(item.lead || (state.data && state.data.deptInfo.lead) || '本部门负责人') + ' · 发布后公示于世界树回应栏';
    let scopeBannerCls = 'is-team';
    let scopeBannerTxt = '🌳 团队负责人整体回应（面向聚合议题整体回应，非针对个人）';

    if (isWhisper) {
      headingTxt = '💌 私密回复员工回音匣';
      subHeadTxt = '署名：HRBP · 1对1 投递至员工「世界树 · 仅BP可见」（绝不公开上墙）';
      scopeBannerCls = 'is-private';
      scopeBannerTxt = '🔒 私密 1对1 回音匣（工单 #' + esc(item.targetId) + '）：仅 HRBP 与提问员工本人可见，绝不上墙。';
    } else if (isHrbpTopic) {
      headingTxt = '✍️ HRBP 回应共性议题';
      subHeadTxt = '署名：HRBP (hrbp) · 发布后公示于世界树「整体回应栏」';
      scopeBannerCls = 'is-hrbp-org';
      scopeBannerTxt = '📣 @组织HRBP 共性议题整体回应 · 发布后向【' + esc(item.deptName || '全组织') + '】世界树公示。';
    }

    const confirmScopeTxt = isWhisper
      ? ('🔒 私密投递至员工【#' + esc(item.targetId) + '】「世界树 · 仅BP可见」（绝不公开上墙）')
      : (isHrbpTopic
          ? ('📣 公开整体回应至【' + esc(item.deptName || '全组织') + '】世界树回应栏（@组织HRBP 共性议题）')
          : ('🌳 公开整体回应至【' + esc(item.deptName || (state.data && state.data.deptInfo.name) || '本部门') + '】世界树回应栏'));

    mount.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid #e2e8f0;padding-bottom:10px;margin-bottom:12px;">' +
        '<div style="min-width:0;">' +
          '<h2 id="replyDrawerHeading" style="margin:0;font-size:1.06rem;font-weight:800;">' + headingTxt + '</h2>' +
          '<div style="font-size:0.78rem;color:#64748b;margin-top:2px;">' + subHeadTxt + '</div>' +
        '</div>' +
        '<button type="button" class="btn-outline" data-action="close-drawer"' + (state.drawerPublishing ? ' disabled' : '') + '>✕ 关闭</button>' +
      '</div>' +

      '<div class="drawer-scope-banner ' + scopeBannerCls + '">' + scopeBannerTxt + '</div>' +

      '<div class="badge-row">' +
        slaBadgeHtml(item) +
        (isWhisper
          ? '<span class="pill pill-purple">🔒 工单 #' + esc(item.targetId) + '</span>'
          : '<span class="pill pill-amber">🔥 同感 ' + clampNum(item.resonanceCount, 1, 9999, 1) + ' 人</span>') +
        '<span class="pill pill-slate">' + esc(item.deptName || '部门团队') + ' · ' + esc(item.category) + '</span>' +
      '</div>' +
      '<h3 style="margin:6px 0;font-size:0.96rem;">' + esc(item.title) + '</h3>' +
      '<p style="margin:0 0 10px;font-size:0.84rem;color:#475569;line-height:1.55;">' + esc(item.summary) + '</p>' +

      (!isWhisper
        ? '<div class="ai-supplement-box">' +
            '<div style="font-size:0.79rem;font-weight:800;color:#1e293b;margin-bottom:4px;">' +
              '🤖 点同感的人还补了这些（AI归纳 · 不显示原句）：' +
            '</div>' +
            '<ul style="margin:0;padding-left:18px;font-size:0.82rem;color:#334155;line-height:1.55;">' +
              supplements.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') +
            '</ul>' +
          '</div>'
        : '') +

      (!isWhisper
        ? '<div style="font-size:0.8rem;font-weight:700;color:#334155;">回应状态标签：</div>' +
          '<div class="status-radio-row">' +
            statusOptions.map(function (st) {
              const act = state.drawerStatusTag === st ? ' active' : '';
              return '<button type="button" class="status-opt-btn' + act + '" data-action="set-drawer-status" data-status="' + esc(st) + '">● ' + esc(st) + '</button>';
            }).join('') +
          '</div>' +
          (state.drawerStatusTag === '在讨论·写下次回复时间'
            ? '<div style="margin-bottom:10px;">' +
                '<label style="font-size:0.79rem;font-weight:700;color:#b45309;">📅 约定下次同步进展日期：</label>' +
                '<input type="date" id="drawerNextDateInput" class="drawer-input" value="' + esc(state.drawerNextDate) + '" />' +
              '</div>'
            : '') +
          (state.drawerStatusTag === '暂时不能说·写原因'
            ? '<div style="margin-bottom:10px;">' +
                '<label style="font-size:0.79rem;font-weight:700;color:#b45309;">💬 坦诚说明暂不便公开的原因：</label>' +
                '<input type="text" id="drawerCannotReasonInput" class="drawer-input" placeholder="例如：涉及跨BG年度预算统筹，预计下月初定稿后第一时间同步" value="' + esc(state.drawerCannotReason) + '" />' +
              '</div>'
            : '')
        : '') +

      '<div style="font-size:0.8rem;font-weight:700;color:#334155;margin-top:4px;">温暖回复快捷模板（点击填充，可自由修改）：</div>' +
      '<div class="template-chip-row">' +
        templates.map(function (tpl) {
          const act = state.drawerTemplateId === tpl.id ? ' active' : '';
          return '<button type="button" class="template-chip-btn' + act + '" data-action="apply-reply-template" data-template-id="' + esc(tpl.id) + '"' + (state.drawerPublishing ? ' disabled' : '') + '>' + esc(tpl.label) + '</button>';
        }).join('') +
      '</div>' +

      '<div class="ai-draft-toolbar">' +
        '<span style="font-size:0.8rem;font-weight:700;color:#334155;">' + (isWhisper ? '私密回信内容（温暖真诚、共情 + 下一步）：' : '回复内容（结论 / 原因 / 下一步和时间）：') + '</span>' +
        '<button type="button" class="btn-emerald" data-action="generate-warm-draft"' + ((state.drawerAiLoading || state.drawerPublishing) ? ' disabled' : '') + '>' +
          (state.drawerAiLoading ? '⏳ AI 正在撰写…' : '✨ AI 帮忙撰写回复') +
        '</button>' +
      '</div>' +

      '<label style="font-size:0.78rem;color:#64748b;">回应标题</label>' +
      '<input type="text" id="drawerTitleInput" class="drawer-input" value="' + esc(state.drawerTitle) + '" style="margin-bottom:10px;" />' +

      '<label style="font-size:0.78rem;color:#64748b;">回应正文（可自由编辑修改）</label>' +
      '<textarea id="drawerBodyInput" class="drawer-textarea" placeholder="点击上方快捷模板或「✨ AI 帮忙撰写回复」，也可直接手写温暖回复...">' + esc(state.drawerBody) + '</textarea>' +

      (state.drawerConfirmOpen
        ? '<div class="drawer-confirm-box" role="alertdialog" aria-label="确认发送回应">' +
            '<div class="drawer-confirm-title">⚠️ 请确认投递范围与回应内容</div>' +
            '<div class="drawer-confirm-scope">' +
              '<strong>投递范围：</strong>' + confirmScopeTxt + '<br/>' +
              '<strong>署名身份：</strong>' + esc(getResponderRoleLabel()) +
            '</div>' +
            '<div class="drawer-confirm-preview">' +
              '<strong>' + esc(state.drawerTitle) + '</strong><br/>' +
              '<span style="white-space:pre-wrap;">' + esc(state.drawerBody) + '</span>' +
            '</div>' +
            '<div class="drawer-confirm-actions">' +
              '<button type="button" class="btn-outline" data-action="cancel-drawer-confirm"' + (state.drawerPublishing ? ' disabled' : '') + '>取消</button>' +
              '<button type="button" class="btn-primary" data-action="confirm-drawer-publish"' + (state.drawerPublishing ? ' disabled' : '') + '>' +
                (state.drawerPublishing ? '⏳ 发送中…' : '✅ 确认发送') +
              '</button>' +
            '</div>' +
          '</div>'
        : '<div style="margin-top:14px;padding-top:12px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<span style="font-size:0.76rem;color:#64748b;">' +
              (isWhisper ? '🔒 仅投递至该员工「世界树 · 仅BP可见」' : '✓ 公示至团队世界树「整体回应栏」') +
            '</span>' +
            '<div class="badge-row">' +
              '<button type="button" class="btn-outline" data-action="close-drawer"' + (state.drawerPublishing ? ' disabled' : '') + '>取消</button>' +
              '<button type="button" class="btn-primary" data-action="request-drawer-confirm"' + (state.drawerPublishing ? ' disabled' : '') + '>' +
                (isWhisper ? '💌 发送回音匣回复' : '📤 署名发布回应') +
              '</button>' +
            '</div>' +
          '</div>');
  }

  async function generateWarmDraftInDrawer() {
    const item = state.drawerItem;
    if (!item || state.drawerAiLoading || state.drawerPublishing) return;

    const myAiSeq = ++_aiDraftSeq;
    syncDrawerInputsToState();
    state.drawerAiLoading = true;
    state.drawerConfirmOpen = false;
    state.drawerIdempotencyKey = '';
    renderReplyDrawer();

    let draftText = '';
    let draftTitle = state.drawerTitle;
    const backendRole = getResponderRoleCode();

    try {
      const res = await fetchJsonQuick(
        '/api/oasis/admin/ai_draft_reply',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role: backendRole,
            deptId: (item.deptId && item.deptId !== 'all' && item.deptId !== 'all_bu') ? item.deptId : ((getEffectiveScopeId() === 'all_bu' || getEffectiveScopeId() === 'all') ? 'dept_agent' : getEffectiveScopeId()),
            targetType: item.targetType,
            targetId: item.targetId,
            title: item.title,
            issueTitle: item.title,
            summary: item.summary,
            issueSummary: item.summary,
            category: item.category,
            mentionTarget: item.mentionTarget || '',
            tone: state.role === 'bp' ? 'warm_hrbp' : 'empathetic_lead',
            templateId: state.drawerTemplateId || ''
          })
        },
        8000
      );
      if (myAiSeq !== _aiDraftSeq || !state.drawerOpen || state.drawerItem !== item) return;
      if (res && (res.draftText || res.body)) {
        draftText = res.draftText || res.body;
        if (res.draftTitle || res.title) draftTitle = res.draftTitle || res.title;
      }
    } catch (_e) {
      if (myAiSeq !== _aiDraftSeq || !state.drawerOpen || state.drawerItem !== item) return;
      /* use structured warm fallback below */
    }

    if (myAiSeq !== _aiDraftSeq || !state.drawerOpen || state.drawerItem !== item) return;

    if (!draftText) {
      if (item.targetType === 'bp_whisper') {
        const blob = (String(item.title || '') + ' ' + String(item.summary || '')).toLowerCase();
        if (blob.includes('转型') || blob.includes('跟不上') || blob.includes('buddy') || blob.includes('学习')) {
          draftTitle = '回音匣温暖回复 · 转型节奏与 Buddy 轻陪跑支持';
          draftText =
            '非常感谢你在回音匣里向我敞开心扉！从熟悉的工程栈过渡到智能体协同，本来就需要一段扎实的适应窗口。\n' +
            '我已协同学科骨干整理了一套「无考核压力 3 步实战上手包」，如果你愿意，我可以悄悄帮你对接一位风格温和的实战 Buddy 一对一搭把手，也欢迎随时约我 15 分钟咖啡轻聊。';
        } else if (blob.includes('晚间') || blob.includes('跨区') || blob.includes('拉会') || blob.includes('时区')) {
          draftTitle = '回音匣温暖回复 · 跨区时间窗与下班边界协调';
          draftText =
            '收到你的真实顾虑！下班后的跨时区临时对齐确实很消耗家庭和恢复时间。\n' +
            '本周我会以组织层面的共性机制去推动对齐「15:00-17:00 日间重叠窗口 + 18:00 后异步文档先行」，全程绝对保密你的个人来源。后续有任何进展或反弹，随时再给我发回音。';
        } else {
          draftTitle = '回音匣温暖回复 · ' + String(item.tag || '树洞悄悄话');
          draftText =
            '感谢你的信任，把这些卡点和感受告诉我！你提到的情况我已经匿名记录并启动跨角色资源协调。\n' +
            '预计本周五前会推动明确一个缓解排期并在这里回复你最新进展；有任何想补充的，随时通过「世界树 · 仅BP可见」联系我。';
        }
      } else if (isHrbpTargetItem(item)) {
        draftTitle = 'HRBP 整体回应 · 跨区协作时间窗与转型陪跑机制';
        draftText =
          '【结论】完全收到大家对 @组织HRBP 提出的跨区边界与转型陪跑诉求，本周起由 HRBP 牵头落地两项配套支持。\n' +
          '【原因】' + (item.summary || '跨地域并行开发期间同步窗口分散，加上新 AI 工具上手缺少低压力引导，确实增加了隐性负担。') + '\n' +
          '【下一步和时间】1）周五前发布《BU 跨区日间重叠时间窗与异步协作公约》；2）同步上线“零压力 Buddy 陪跑清单”，欢迎大家继续监督反馈！';
      } else if (state.drawerStatusTag === '暂时不能说·写原因') {
        draftText =
          '【结论】大家的反馈我认真看完了，目前这项调整暂时还不能立刻拍板公布。\n' +
          '【原因】' + (state.drawerCannotReason || '涉及跨部门季度资源池统一核算，还在等最终批复口径，不想在没定准前给大家画饼。') + '\n' +
          '【下一步和时间】我已把咱们组的真实痛点带入本双周负责人对齐会，最晚下周五前无论结果如何都会给大家一个准信。';
      } else if (state.drawerStatusTag === '在讨论·写下次回复时间') {
        draftText =
          '【结论】非常理解大家提到的卡点！我们已经拉上相关技术与业务骨干开始拆解具体方案。\n' +
          '【原因】' + (item.summary || '高峰期并发与排期碰撞确实消耗了大家不少精力，需要把上下游规则对齐清楚。') + '\n' +
          '【下一步和时间】目前已列出两套减负备选方案，约在 ' + (state.drawerNextDate || addDaysDateStr(7)) + ' 前向全组同步最终执行细则。';
      } else {
        draftText =
          '【结论】完全支持大家的提议！本周起我们就把这项减负优化落下去。\n' +
          '【原因】' + (item.summary || '之前流程里确实存在不必要的临时打断与手工等待，感谢大家坦诚指出来。') + '\n' +
          '【下一步和时间】1）本周四前协调开通发版窗口弹性保障与异步对齐模板；2）先试跑两个双周，欢迎大家在世界树继续点“答到了”或提改进建议！';
      }
    }

    state.drawerAiLoading = false;
    state.drawerTitle = draftTitle;
    state.drawerBody = draftText;
    renderReplyDrawer();
    showToast('✨ AI 已帮忙生成温暖回复草稿，可自由修改后确认发送');
  }

  function requestDrawerConfirm() {
    if (state.drawerPublishing) return;
    const item = state.drawerItem;
    if (!item || !state.data) return;
    syncDrawerInputsToState();

    const replyTitle = String(state.drawerTitle || '').trim();
    const replyText = String(state.drawerBody || '').trim();
    if (!replyTitle || !replyText) {
      showToast('⚠️ 请先填写回应标题与正文（可点击模板或「✨ AI 帮忙撰写回复」）', true);
      return;
    }

    if (!state.drawerIdempotencyKey) {
      state.drawerIdempotencyKey = newDrawerIdempotencyKey();
    }
    state.drawerConfirmOpen = true;
    renderReplyDrawer();
    const confirmEl = document.querySelector('.drawer-confirm-box');
    if (confirmEl && typeof confirmEl.scrollIntoView === 'function') {
      confirmEl.scrollIntoView({ block: 'nearest' });
    }
  }

  function cancelDrawerConfirm() {
    if (state.drawerPublishing) return;
    syncDrawerInputsToState();
    state.drawerConfirmOpen = false;
    state.drawerIdempotencyKey = '';
    renderReplyDrawer();
  }

  async function confirmAndPublishDrawerReply() {
    if (state.drawerPublishing) return;
    const item = state.drawerItem;
    if (!item || !state.data) return;

    syncDrawerInputsToState();
    const replyTitle = String(state.drawerTitle || '').trim();
    const replyText = String(state.drawerBody || '').trim();
    if (!replyTitle || !replyText) {
      showToast('⚠️ 请先填写回应标题与正文', true);
      return;
    }

    const isWhisper = item.targetType === 'bp_whisper';
    const managerRole = getResponderRoleCode();
    if (!state.drawerIdempotencyKey) {
      state.drawerIdempotencyKey = newDrawerIdempotencyKey();
    }
    const idempotencyKey = state.drawerIdempotencyKey;
    const rawDeptFallback = (state.data.deptInfo.id === 'all_bu' || state.data.deptInfo.id === 'all') ? 'dept_agent' : state.data.deptInfo.id;
    const targetDeptId = (item.deptId && item.deptId !== 'all' && item.deptId !== 'all_bu') ? item.deptId : rawDeptFallback;

    let fullStatusBadge = isWhisper ? '已私密回音' : state.drawerStatusTag;
    if (!isWhisper && state.drawerStatusTag === '在讨论·写下次回复时间' && state.drawerNextDate) {
      fullStatusBadge = '在讨论 · 预计 ' + state.drawerNextDate + ' 再同步';
    } else if (!isWhisper && state.drawerStatusTag === '暂时不能说·写原因') {
      fullStatusBadge = '暂时不能说 · 已说明原因';
    }

    state.drawerPublishing = true;
    renderReplyDrawer();

    let publishFailed = false;
    try {
      const res = await fetchJsonQuick(
        '/api/oasis/admin/publish_reply',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetType: item.targetType,
            targetId: item.targetId,
            deptId: targetDeptId,
            category: item.category,
            managerRole: managerRole,
            replyTitle: replyTitle,
            title: replyTitle,
            replyText: replyText,
            body: replyText,
            confirmed: true,
            idempotencyKey: idempotencyKey
          })
        },
        8000
      );
      if (res && res.ok === false) {
        publishFailed = true;
      }
    } catch (err) {
      const errStatus = err && typeof err.status === 'number' ? err.status : 0;
      const isFileProto = typeof window !== 'undefined' && window.location && window.location.protocol === 'file:';
      const isStaticHostFallback = !state.liveConnected && (isFileProto || errStatus === 404 || errStatus === 405 || !errStatus);
      if (!isStaticHostFallback) {
        publishFailed = true;
      }
    } finally {
      state.drawerPublishing = false;
    }

    if (publishFailed) {
      state.drawerOpen = true;
      state.drawerConfirmOpen = true;
      state.drawerIdempotencyKey = idempotencyKey;
      renderReplyDrawer();
      showToast('⚠️ 发送失败（服务端返回错误），已保留编辑内容，请点击「确认发送」重试', true);
      return;
    }

    const record = {
      id: 'rep_' + Date.now(),
      targetId: item.targetId,
      deptId: targetDeptId,
      deptName: item.deptName || state.data.deptInfo.name,
      responder: state.role === 'bp' ? 'HRBP' : (item.lead || state.data.deptInfo.lead || '本部门负责人'),
      managerRole: managerRole,
      statusTag: fullStatusBadge,
      targetType: item.targetType,
      category: item.category,
      answeredRate: 88,
      replyTitle: replyTitle,
      replyText: replyText,
      createdAt: todayDateStr() + ' ' + nowClock().slice(0, 5)
    };

    const list = loadStoredReplies();
    const filteredList = list.filter(function (x) {
      return !(String(x.targetType || '') === String(record.targetType || '') && String(x.targetId || '') === String(record.targetId || ''));
    });
    filteredList.unshift(record);
    saveStoredReplies(filteredList);

    closeReplyDrawer();
    await syncData(false);
    showToast(
      isWhisper
        ? '💌 私密回音已发送！已投递至员工游戏内「世界树 · 仅BP可见」（不公开上墙）。'
        : '✅ 整体回应已发布！员工端世界树「整体回应栏」已实时同步展示。'
    );
  }

  // -------------------------------------------------------------------------
  // 9. Quarterly Survey Upload (.csv / .json) & Export Handlers
  // -------------------------------------------------------------------------
  function parseCsvLine(line) {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  }

  async function triggerSurveyUpload(rawText, useDemoSample, fileName) {
    if (state.role !== 'bp') {
      showToast('🔒 仅 BP（氛围运营）可使用季度调研数据上传与拆分功能', true);
      return;
    }
    const quarter = '2026 Q4';
    const trimmed = String(rawText || '').replace(/^\uFEFF/, '').trim();
    const looksLikeJson = !useDemoSample && (
      String(fileName || '').toLowerCase().endsWith('.json') ||
      trimmed.startsWith('{') ||
      trimmed.startsWith('[')
    );
    const idempotencyKey = 'srv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);

    let parsedJsonRows = null;
    let parsedCsvRows = null;
    const matchedByDept = {};
    let matchedCount = 0;

    if (!useDemoSample) {
      if (!trimmed) {
        showToast('⚠️ 上传文件内容为空，请提供有效的 CSV 或 JSON 调研数据', true);
        return;
      }

      if (looksLikeJson) {
        try {
          const parsed = JSON.parse(trimmed);
          parsedJsonRows = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.rows) ? parsed.rows : []);
        } catch (_err) {
          showToast('⚠️ JSON 文件解析失败，请检查格式后重试', true);
          return;
        }
        parsedJsonRows.forEach(function (row) {
          if (!row || typeof row !== 'object') return;
          const rawKey = normalizeDeptIdClient(row.deptId || row.dept_id || row['部门ID'] || '');
          const rawName = String(row.deptName || row['部门名称'] || '').trim();
          const found = STANDARD_14_DEPTS.find(function (d) {
            return d.id === rawKey || d.name === rawName || d.name === rawKey;
          });
          if (found) {
            matchedCount++;
            matchedByDept[found.id] = {
              orgLead: row.orgLead || row['关联组织负责人'] || row['组织负责人'] || found.lead,
              ethosScore: clampNum(row.ethosScore ?? row['风气得分'] ?? row['风气'], 0, 100, 88),
              moraleScore: clampNum(row.moraleScore ?? row['士气得分'] ?? row['士气'], 0, 100, 82),
              confidenceScore: clampNum(row.confidenceScore ?? row['信心得分'] ?? row['心气(信心)'] ?? row['心气（信心）'] ?? row['心气'], 0, 100, 86),
              aiAdoptionScore: clampNum(row.aiAdoptionScore ?? row['AI First采纳度'] ?? row['AI采纳度'], 0, 100, 91),
              responseRate: clampNum(row.responseRate ?? row['参与率'] ?? row['回收率(%)'] ?? row['回收率'], 0, 100, 92)
            };
          }
        });
      } else {
        // Header-aware CSV parsing supporting both exported 11-column headers and 7-column CSV without orgLead
        const lines = trimmed.split(/\r?\n/).filter(Boolean);
        if (lines.length >= 2) {
          const hdr = parseCsvLine(lines[0]).map(function (h) { return String(h || '').replace(/^\uFEFF/, '').trim().toLowerCase(); });
          const findCol = function (candidates, fallbackIdx) {
            for (let c = 0; c < candidates.length; c++) {
              const idx = hdr.indexOf(candidates[c].toLowerCase());
              if (idx >= 0) return idx;
            }
            return fallbackIdx;
          };
          const hasEightPlusCols = hdr.length >= 8;
          const idxDeptId = findCol(['部门id', 'deptid', 'dept_id'], 0);
          const idxDeptName = findCol(['部门名称', 'deptname', 'dept_name'], 1);
          const idxQuarter = findCol(['季度', 'quarter'], -1);
          const idxEthosDirect = findCol(['风气得分', '风气', 'ethosscore', 'ethos_score'], -1);
          const leadFallback = (hasEightPlusCols && idxQuarter !== 2 && idxEthosDirect !== 2) ? 2 : -1;
          const idxLead = findCol(['关联组织负责人', '组织负责人', 'orglead', 'org_lead'], leadFallback);
          const idxEthos = idxEthosDirect >= 0 ? idxEthosDirect : (hasEightPlusCols ? 3 : 2);
          const idxMorale = findCol(['士气得分', '士气', 'moralescore', 'morale_score'], hasEightPlusCols ? 4 : 3);
          const idxConf = findCol(['心气(信心)', '心气（信心）', '信心得分', '心气', '信心', 'confidencescore', 'confidence_score'], hasEightPlusCols ? 5 : 4);
          const idxAi = findCol(['ai first采纳度', 'ai采纳度', 'aiadoptionscore', 'ai_adoption_score'], hasEightPlusCols ? 6 : 5);
          const idxRate = findCol(['回收率(%)', '回收率', '参与率', 'responserate', 'response_rate'], hasEightPlusCols ? 7 : 6);
          const idxFinding = findCol(['核心洞察', 'keyfinding', 'key_finding'], -1);
          parsedCsvRows = [];

          for (let i = 1; i < lines.length; i++) {
            const cols = parseCsvLine(lines[i]);
            const candId = idxDeptId >= 0 ? normalizeDeptIdClient(cols[idxDeptId] || '') : '';
            const candName = String((idxDeptName >= 0 ? cols[idxDeptName] : '') || cols[0] || '').trim();
            const found = STANDARD_14_DEPTS.find(function (d) {
              return d.id === candId || d.name === candName || d.name === candId;
            });
            if (found) {
              matchedCount++;
              const parsedRow = {
                orgLead: (idxLead >= 0 && cols[idxLead]) ? cols[idxLead] : found.lead,
                ethosScore: clampNum(idxEthos >= 0 ? cols[idxEthos] : undefined, 0, 100, 88),
                moraleScore: clampNum(idxMorale >= 0 ? cols[idxMorale] : undefined, 0, 100, 82),
                confidenceScore: clampNum(idxConf >= 0 ? cols[idxConf] : undefined, 0, 100, 86),
                aiAdoptionScore: clampNum(idxAi >= 0 ? cols[idxAi] : undefined, 0, 100, 91),
                responseRate: clampNum(idxRate >= 0 ? cols[idxRate] : undefined, 0, 100, 92)
              };
              matchedByDept[found.id] = parsedRow;
              const serverRow = {
                deptId: found.id,
                deptName: found.name,
                quarter: (idxQuarter >= 0 && cols[idxQuarter]) ? cols[idxQuarter] : quarter,
                ethosScore: parsedRow.ethosScore,
                moraleScore: parsedRow.moraleScore,
                confidenceScore: parsedRow.confidenceScore,
                aiAdoptionScore: parsedRow.aiAdoptionScore,
                responseRate: parsedRow.responseRate
              };
              if (idxFinding >= 0 && cols[idxFinding]) {
                serverRow.keyFinding = cols[idxFinding];
              }
              parsedCsvRows.push(serverRow);
            }
          }
        }
      }

      if (matchedCount === 0) {
        showToast('⚠️ 未识别到有效的部门调研数据行，请检查 JSON（rows 数组）或 CSV 表头后重试', true);
        return;
      }
    }

    try {
      await fetchJsonQuick(
        '/api/oasis/admin/quarterly_survey_upload',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            quarter: quarter,
            csvText: (!looksLikeJson && trimmed) ? trimmed : undefined,
            rows: parsedJsonRows || (parsedCsvRows && parsedCsvRows.length ? parsedCsvRows : undefined),
            useDemoSample: Boolean(useDemoSample),
            idempotencyKey: idempotencyKey
          })
        },
        8000
      );
    } catch (_e) { /* handled locally below */ }

    const byDept = {};
    if (useDemoSample) {
      STANDARD_14_DEPTS.forEach(function (d, idx) {
        byDept[d.id] = {
          orgLead: d.lead,
          ethosScore: Math.min(96, (d.treeState === 'petrified' ? 75 : 89) + (idx % 4)),
          moraleScore: Math.min(95, (d.treeState === 'petrified' ? 70 : (d.treeState === 'withered' ? 76 : 84)) + (idx % 4)),
          confidenceScore: Math.min(96, 87 + (idx % 5)),
          aiAdoptionScore: Math.min(98, 88 + (idx % 8)),
          responseRate: Math.min(98, 90 + (idx % 7))
        };
      });
    } else {
      Object.assign(byDept, matchedByDept);
    }

    saveStoredSurvey({ quarter: quarter, byDept: byDept, isCustomUpload: !useDemoSample, updatedAt: nowClock() });
    await syncData(false);
    showToast(
      useDemoSample
        ? '⚡ 已载入 [示例基准数据] 14 部门拆分预览（不足7人团队已雾中隐藏）'
        : '✅ 已完成 2026 Q4 真实调研问卷导入（共匹配 ' + matchedCount + ' 个部门），按负责人权限拆分完成！'
    );
  }

  async function triggerSurveyExportCsv(targetDeptId) {
    const normDept = targetDeptId ? normalizeDeptIdClient(targetDeptId) : '';
    const deptMeta = normDept ? getDeptMetaById(normDept) : null;
    if (deptMeta && (deptMeta.isSmallFog || Number(deptMeta.memberCount) < 7)) {
      showToast('🌫️ 不足 7 人团队处于雾中保护态，不可导出小样本调研数据', true);
      return;
    }

    const backendRole = getResponderRoleCode();
    // Try live backend export first
    try {
      const qs = new URLSearchParams({ format: 'csv', role: backendRole });
      if (normDept) qs.set('deptId', normDept);
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : null;
      const resp = await fetch('/api/oasis/admin/quarterly_survey_export?' + qs.toString(), {
        signal: ctrl ? ctrl.signal : undefined
      });
      if (timer) clearTimeout(timer);
      if (resp.ok && (resp.headers.get('content-type') || '').includes('csv')) {
        const blob = await resp.blob();
        downloadBlob(blob, normDept ? ('世界树Q4调研_' + normDept + '.csv') : '世界树Q4调研_14部门关联负责人拆分表.csv');
        showToast('⬇️ 已导出关联组织负责人的季度调研 CSV');
        return;
      }
    } catch (_e) { /* generate UTF-8 BOM CSV locally */ }

    const allRows = buildSurveySplitTableRows('2026 Q4').filter(function (r) {
      if (r.isFog) return false; // Never export <7人 small sample rows!
      return !normDept || r.deptId === normDept;
    });

    const csvSafeCell = function (v) {
      if (v === null || v === undefined) return '';
      if (typeof v === 'number') return String(v);
      const s = String(v);
      return /^[=+\-@\t\r]/.test(s) ? ("'" + s) : s;
    };
    const header = ['季度', '部门ID', '部门名称', '人数', '关联组织负责人', '风气', '士气', '心气(信心)', 'AI采纳度', '回收率(%)', '权限隔离说明'];
    const lines = [header.join(',')];
    allRows.forEach(function (r) {
      lines.push([
        r.quarter,
        r.deptId,
        r.deptName,
        r.memberCount,
        r.orgLead,
        r.ethosScore,
        r.moraleScore,
        r.confidenceScore,
        r.aiAdoptionScore,
        r.responseRate,
        '仅对应负责人[' + r.orgLead + ']与BP可见'
      ].map(function (v) { return '"' + csvSafeCell(v).replace(/"/g, '""') + '"'; }).join(','));
    });

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const fname = (normDept && allRows[0])
      ? ('世界树Q4调研_' + allRows[0].deptName + '_负责人_' + allRows[0].orgLead + '.csv')
      : '世界树Q4调研_全司14部门按负责人拆分总表.csv';
    downloadBlob(blob, fname);
    showToast('⬇️ 已按部门关联组织负责人导出 CSV 文件');
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  // -------------------------------------------------------------------------
  // 10. Top Shell, Sidebar & Main View Master Render
  // -------------------------------------------------------------------------
  function renderTopBarAndSidebar() {
    const d = state.data;
    if (!d) return;

    // 1. Sidebar Nav Active States & Red Count Pills
    const bpGroup = document.getElementById('sidebarBpGroup');
    if (bpGroup) {
      bpGroup.classList.toggle('hidden', state.role !== 'bp');
    }
    if (state.role !== 'bp' && String(state.activeNav || '').startsWith('bp_')) {
      state.activeNav = 'overview';
    }

    applyStaticAdminI18n();

    document.querySelectorAll('#sidebarNav .side-nav-item').forEach(function (btn) {
      const navKey = btn.getAttribute('data-nav');
      btn.classList.toggle('active', navKey === state.activeNav);
    });

    const sideBadgePending = document.getElementById('sideBadgePending');
    if (sideBadgePending) {
      sideBadgePending.textContent = String((d.pendingItems || []).length);
    }
    const sideBadgeAnswered = document.getElementById('sideBadgeAnsweredRate');
    if (sideBadgeAnswered) {
      sideBadgeAnswered.textContent = clampNum(d.answeredRatePct, 0, 100, 82) + '%';
    }
    const sideBadgeBpOps = document.getElementById('sideBadgeBpOps');
    if (sideBadgeBpOps) {
      sideBadgeBpOps.textContent = String(computeBpRedBadgeCount());
    }

    // 2. Role Switcher Pills vs Person-Based Auto-Isolation Header Mode
    const isPersonIsoAuthorized = Boolean(state.personIsolation && state.personIsolationAuthorized);
    const roleBarEl = document.getElementById('roleMatrixBar');
    const changePwdBtnEl = document.getElementById('btnOpenChangePwd');
    const lockBtnEl = document.getElementById('btnLockAdmin');
    const personIsoPillEl = document.getElementById('personIsolationBadge');
    if (roleBarEl) roleBarEl.classList.toggle('hidden', isPersonIsoAuthorized);
    if (changePwdBtnEl) changePwdBtnEl.classList.toggle('hidden', isPersonIsoAuthorized);
    if (lockBtnEl) lockBtnEl.classList.toggle('hidden', isPersonIsoAuthorized);
    if (personIsoPillEl) {
      personIsoPillEl.classList.toggle('hidden', !isPersonIsoAuthorized);
      if (isPersonIsoAuthorized) {
        personIsoPillEl.textContent = at('personIsolationPill');
      }
    }

    document.querySelectorAll('#roleMatrixBar .role-pill-btn').forEach(function (btn) {
      const r = btn.getAttribute('data-role');
      const act = r === state.role;
      const unlocked = isRoleUnlockedInSession(r);
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-selected', act ? 'true' : 'false');
      btn.setAttribute('data-unlocked', unlocked ? 'true' : 'false');
      btn.title = unlocked ? '当前会话已解锁，点击直接切换' : '需输入该视角密码后切换';
    });

    // 3. `看的团队` Control (Compact Single-Row: Dropdown for Director/BP vs Static Locked Badge for Dept Lead)
    const catalog = getCatalogDepartments();
    const stdList = catalog.filter(function (x) { return !x.isSmallFog && Number(x.memberCount) >= 7; });
    const fogList = catalog.filter(function (x) { return x.isSmallFog || Number(x.memberCount) < 7; });
    const totalBuHc = getTotalBuHeadcount();
    const lang = getAdminLang();

    const scopeMount = document.getElementById('teamScopeMount');
    const mgrCatalog = getCatalogManagers();
    const hasManagers = mgrCatalog.length > 0;
    const isMgrView = Boolean(hasManagers && state.scopeType === 'manager');
    if (scopeMount) {
      if (state.role === 'dept_lead') {
        const lockedDept = catalog.find(function (x) { return x.id === state.lockedLeadDeptId; }) || stdList[0] || catalog[0] || STANDARD_14_DEPTS[0];
        const demoLeadChoices = stdList.slice(0, 11).concat(lockedDept && lockedDept.isSmallFog ? [lockedDept] : []);
        const unitSuffix = lang === 'en' ? '' : (lang === 'ja' ? '名' : '人');
        scopeMount.innerHTML =
          '<div class="scope-selector-row">' +
            '<span class="scope-label">' + esc(at('teamScopeLabel')) + '</span>' +
            '<span class="locked-team-badge" title="单部门权限已锁死">🔒 ' + esc(deptDisplayName(lockedDept)) + ' · ' + lockedDept.memberCount + unitSuffix + '</span>' +
            '<select id="demoLeadAccountSelect" class="demo-acct-switch" title="演示辅助：切换不同部门负责人账号">' +
              demoLeadChoices.map(function (dep) {
                const sel = dep.id === lockedDept.id ? ' selected' : '';
                return '<option value="' + esc(dep.id) + '"' + sel + '>' + esc(deptDisplayLead(dep)) + ' · ' + esc(deptDisplayName(dep)) + '</option>';
              }).join('') +
            '</select>' +
          '</div>';
      } else {
        const curScope = getEffectiveScopeId();
        const scopeToggleHtml = hasManagers
          ? '<div class="scope-type-toggle" style="display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:8px;background:#e2e8f0;margin-right:6px;flex-shrink:0;white-space:nowrap">' +
              '<button type="button" data-scope-type="org" style="border:none;border-radius:6px;padding:4px 8px;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap;flex-shrink:0;' + (!isMgrView ? 'background:#0f1c36;color:#fff;' : 'background:transparent;color:#334155;') + '">' + esc(at('scopeTabOrg')) + ' (' + catalog.length + ')</button>' +
              '<button type="button" data-scope-type="manager" style="border:none;border-radius:6px;padding:4px 8px;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap;flex-shrink:0;' + (isMgrView ? 'background:#0f1c36;color:#fff;' : 'background:transparent;color:#334155;') + '">' + esc(at('scopeTabMgr')) + ' (' + mgrCatalog.length + ')</button>' +
            '</div>'
          : '';

        if (isMgrView) {
          const stdMgrs = mgrCatalog.filter(function (m) { return !m.isSmallFog && Number(m.memberCount) >= 7; });
          const fogMgrs = mgrCatalog.filter(function (m) { return m.isSmallFog || Number(m.memberCount) < 7; });
          const allMgrLabel = lang === 'en'
            ? ('All BU · ' + mgrCatalog.length + ' Managers (' + totalBuHc + ')')
            : (lang === 'ja'
                ? ('全BU · ' + mgrCatalog.length + '名の管理者（' + totalBuHc + '名）')
                : ('全 BU · 含 ' + mgrCatalog.length + ' 位管理者（' + totalBuHc + '人）'));
          const fogMgrGrp = '🌫️ ' + fogBadgeLabel() + ' (' + fogMgrs.length + ')';
          const stdMgrGrp = lang === 'en'
            ? ('👤 Managers · Cross-O-3 Aggregation (' + stdMgrs.length + ')')
            : (lang === 'ja'
                ? ('👤 管理者視点・部門横断集約 (' + stdMgrs.length + ')')
                : ('👤 管理者视角 · 支持跨 O-3 聚合 (' + stdMgrs.length + ')'));
          scopeMount.innerHTML =
            '<div class="scope-selector-row" style="display:inline-flex;align-items:center;gap:4px;flex-wrap:nowrap">' +
              scopeToggleHtml +
              '<select id="teamScopeSelect" class="scope-select" style="max-width:220px">' +
                '<option value="all_bu"' + (curScope === 'all_bu' ? ' selected' : '') + '>' + esc(allMgrLabel) + '</option>' +
                (fogMgrs.length > 0
                  ? '<optgroup label="' + esc(fogMgrGrp) + '">' +
                      fogMgrs.map(function (m) {
                        const sel = curScope === m.mgrId ? ' selected' : '';
                        return '<option value="' + esc(m.mgrId) + '"' + sel + '>' + esc(managerDisplayName(m)) + ' · ' + m.memberCount + ' (' + esc(fogBadgeLabel()) + ')</option>';
                      }).join('') +
                    '</optgroup>'
                  : '') +
                '<optgroup label="' + esc(stdMgrGrp) + '">' +
                  stdMgrs.map(function (m) {
                    const sel = curScope === m.mgrId ? ' selected' : '';
                    const crossTag = m.o3Count > 1
                      ? (lang === 'en' ? (' · ' + m.o3Count + ' O-3s') : (lang === 'ja' ? (' · ' + m.o3Count + '部門横断') : (' · 跨' + m.o3Count + '个O-3')))
                      : '';
                    return '<option value="' + esc(m.mgrId) + '"' + sel + '>' + esc(managerDisplayName(m)) + crossTag + ' · ' + m.memberCount + (lang === 'en' ? '' : (lang === 'ja' ? '名' : '人')) + '</option>';
                  }).join('') +
                '</optgroup>' +
              '</select>' +
            '</div>';
        } else {
          const overseas = stdList.filter(function (x) { return String(x.group || '').includes('海外') || x.group === 'Overseas'; });
          const o3s = stdList.filter(function (x) { return !overseas.includes(x); });
          const allBuLabel = lang === 'en'
            ? ('All BU · ' + catalog.length + ' Depts (' + totalBuHc + ')')
            : (lang === 'ja'
                ? ('全BU · ' + catalog.length + '部門（' + totalBuHc + '名）')
                : ('全 BU · 含 ' + catalog.length + ' 个部门（' + totalBuHc + '人）'));
          const fogGrpLabel = '🌫️ ' + fogBadgeLabel() + ' (' + fogList.length + ')';
          const o3GrpLabel = lang === 'en'
            ? ('🏢 O-3 Divisions (' + o3s.length + ')')
            : (lang === 'ja' ? ('🏢 O-3 部門 (' + o3s.length + ')') : ('🏢 O-3 核心业务与技术部门 (' + o3s.length + ')'));

          scopeMount.innerHTML =
            '<div class="scope-selector-row" style="display:inline-flex;align-items:center;gap:4px;flex-wrap:nowrap">' +
              scopeToggleHtml +
              '<label for="teamScopeSelect" class="scope-label" style="white-space:nowrap">' + esc(at('teamScopeLabel')) + '</label>' +
              '<select id="teamScopeSelect" class="scope-select" style="max-width:210px">' +
                '<option value="all_bu"' + (curScope === 'all_bu' ? ' selected' : '') + '>' + esc(allBuLabel) + '</option>' +
                (fogList.length > 0
                  ? '<optgroup label="' + esc(fogGrpLabel) + '">' +
                      fogList.map(function (st) {
                        const sel = curScope === st.id ? ' selected' : '';
                        return '<option value="' + esc(st.id) + '"' + sel + '>' + esc(deptDisplayName(st)) + '（' + st.memberCount + ' · ' + esc(fogBadgeLabel()) + '）</option>';
                      }).join('') +
                    '</optgroup>'
                  : '') +
                (overseas.length > 0
                  ? '<optgroup label="🌏 Overseas (' + overseas.length + ')">' +
                      overseas.map(function (dep) {
                        const sel = curScope === dep.id ? ' selected' : '';
                        return '<option value="' + esc(dep.id) + '"' + sel + '>' + esc(deptDisplayName(dep)) + '（' + esc(deptDisplayLead(dep)) + ' · ' + dep.memberCount + '）</option>';
                      }).join('') +
                    '</optgroup>'
                  : '') +
                '<optgroup label="' + esc(o3GrpLabel) + '">' +
                  o3s.map(function (dep) {
                    const sel = curScope === dep.id ? ' selected' : '';
                    return '<option value="' + esc(dep.id) + '"' + sel + '>' + esc(deptDisplayName(dep)) + '（' + esc(deptDisplayLead(dep)) + ' · ' + dep.memberCount + (dep.isPilot ? ' ★' : '') + '）</option>';
                  }).join('') +
                '</optgroup>' +
              '</select>' +
            '</div>';
        }
      }
    }

    // 4. Concise 1-Line Subbanner Context (Zero repeated walls of text)
    const subMount = document.getElementById('subbannerMount');
    if (subMount) {
      subMount.className = 'wt-subbanner';
      if (state.role === 'bp') {
        subMount.classList.add('role-bp');
        subMount.innerHTML =
          '<span>🛡️ <strong>' + esc(at('role_bp')) + '：</strong>' +
          (lang === 'en'
            ? 'Private Echo Box, @HRBP issues, manager nudges, roster .xlsx sync & swag code ledger.'
            : (lang === 'ja'
                ? '専用ポスト返信・@HRBP課題対応・責任者リマインド・組織名簿同期・景品核銷台を管理。'
                : '可回复私密回音匣与 @组织HRBP 议题、催办业务负责人、上传 .xlsx 组织底表与调研拆分。')) + '</span>' +
          '<span>' + esc(fogBadgeLabel()) + ' · <strong>0 PII</strong></span>';
      } else if (state.role === 'dept_lead') {
        subMount.classList.add('role-locked');
        subMount.innerHTML =
          '<span>🔒 <strong>' + esc(at('role_dept_lead')) + '：</strong>' +
          (lang === 'en'
            ? ('Scoped strictly to [' + esc(deptDisplayName(d.deptInfo)) + '] aggregated voices & replies.')
            : (lang === 'ja'
                ? ('【' + esc(deptDisplayName(d.deptInfo)) + '】の集約ボイス・返信のみ表示（他部門遮断）。')
                : ('仅展示【' + esc(deptDisplayName(d.deptInfo)) + '】聚合心声与待回应项，跨部门已屏蔽。'))) + '</span>' +
          '<span>✓ ' + esc(fogBadgeLabel()) + '</span>';
      } else {
        subMount.innerHTML =
          '<span>🌳 <strong>' + esc(at('role_director')) + '：</strong>' +
          (lang === 'en'
            ? 'View All-BU or any single department health overview (strictly zero team rankings).'
            : (lang === 'ja'
                ? '全BUまたは単一部門の組織健全性を閲覧可能（チーム間の順位比較なし）。'
                : '单选查看全 BU 或任一团队组织健康度（不设团队横向排名）。')) + '</span>' +
          '<span>✓ ' + esc(fogBadgeLabel()) + '</span>';
      }
    }
  }

  function renderMainCanvas() {
    const canvas = document.getElementById('mainCanvasMount');
    if (!canvas || !state.data) return;

    const nav = state.activeNav;
    if (nav === 'overview') {
      canvas.innerHTML =
        renderPendingQueueCard(3) +
        renderModule1Climate() +
        renderBpTrendsCard() +
        renderModule2Issues() +
        renderModule3Survey(false) +
        renderModule4TwoTopics();
    } else if (nav === 'pending') {
      canvas.innerHTML = renderPendingQueueCard(0);
    } else if (nav === 'issues') {
      canvas.innerHTML = renderModule2Issues();
    } else if (nav === 'replied') {
      canvas.innerHTML = renderRepliedView();
    } else if (nav === 'survey') {
      canvas.innerHTML = renderModule3Survey(true);
    } else if (nav === 'bp_ops') {
      loadBpCourtyardGovernance(false);
      canvas.innerHTML = renderBpOpsCenter();
    } else if (nav === 'bp_trends') {
      canvas.innerHTML = renderBpTrendsCard();
    } else if (nav === 'bp_announce') {
      canvas.innerHTML = renderBpAnnouncementView();
    } else if (nav === 'bp_economy') {
      canvas.innerHTML = renderBpEconomyConfigView();
    } else if (nav === 'bp_agent') {
      canvas.innerHTML = renderBpOpsAgentView();
    }

    bindUploadInputIfPresent();
  }

  function bindUploadInputIfPresent() {
    const inp = document.getElementById('surveyUploadInput');
    if (inp) {
      inp.onchange = function (ev) {
        const f = ev.target.files && ev.target.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = function (le) {
          triggerSurveyUpload(String(le.target.result || ''), false, f.name);
        };
        reader.readAsText(f, 'UTF-8');
      };
    }

    const xlsxInp = document.getElementById('rosterXlsxFileInput');
    if (xlsxInp) {
      xlsxInp.onchange = function (ev) {
        const f = ev.target.files && ev.target.files[0];
        if (!f) return;
        state.rosterUploadFile = f;
        state.rosterUploadFileName = f.name || 'org_roster.xlsx';
        state.rosterUploadError = '';
        renderMainCanvas();
      };
    }
  }

  // -------------------------------------------------------------------------
  // 10.5 Role + Password Login Gate & Change Password Drawer (v33.0)
  // -------------------------------------------------------------------------
  function renderAuthGate() {
    const overlay = document.getElementById('adminAuthGateOverlay');
    const shell = document.getElementById('wtAppShell');
    if (shell) {
      shell.classList.toggle('is-auth-locked', !state.authUnlocked);
      shell.setAttribute('aria-hidden', state.authUnlocked ? 'false' : 'true');
    }
    if (!overlay) return;

    const showOverlay = Boolean(state.authGateOpen || !state.authUnlocked);
    overlay.classList.toggle('hidden', !showOverlay);
    overlay.setAttribute('aria-hidden', showOverlay ? 'false' : 'true');
    const isSwitch = Boolean(state.authGateMode === 'switch' && state.authUnlocked);
    overlay.classList.toggle('is-switch-mode', isSwitch);

    const selRole = normalizeUiAuthRole(state.authGateSelectedRole) || 'director';
    const meta = AUTH_ROLE_UI_META[selRole] || AUTH_ROLE_UI_META.director;

    document.querySelectorAll('#authRoleCardGrid .auth-role-card').forEach(function (card) {
      const r = card.getAttribute('data-auth-role');
      const isAct = r === selRole;
      card.classList.toggle('active', isAct);
      card.setAttribute('aria-checked', isAct ? 'true' : 'false');
    });

    document.querySelectorAll('[data-role-unlocked-badge]').forEach(function (badge) {
      const r = badge.getAttribute('data-role-unlocked-badge');
      badge.classList.toggle('hidden', !isRoleUnlockedInSession(r));
    });

    applyStaticAdminI18n();

    const step1El = document.getElementById('adminAuthStep1Label');
    const roleGridEl = document.getElementById('authRoleCardGrid');
    const authFormEl = document.getElementById('adminAuthForm');
    const hintDetailsEl = overlay.querySelector('.auth-hint-details');
    const deniedBoxEl = document.getElementById('personIsolationDeniedBox');
    const gateTitleEl = document.getElementById('adminAuthGateTitle');
    const gateSubEl = document.getElementById('adminAuthGateSubtitle');
    const backLink = document.getElementById('authGateBackLink');
    const cancelBtn = document.getElementById('authGateCancelBtn');

    if (state.whoamiChecking) {
      if (step1El) step1El.classList.add('hidden');
      if (roleGridEl) roleGridEl.classList.add('hidden');
      if (authFormEl) authFormEl.classList.add('hidden');
      if (hintDetailsEl) hintDetailsEl.classList.add('hidden');
      if (deniedBoxEl) deniedBoxEl.classList.add('hidden');
      if (gateSubEl) gateSubEl.textContent = '⏳ 正在识别当前登录账号权限…';
      return;
    }

    if (state.personIsolation && !state.personIsolationAuthorized) {
      if (step1El) step1El.classList.add('hidden');
      if (roleGridEl) roleGridEl.classList.add('hidden');
      if (authFormEl) authFormEl.classList.add('hidden');
      if (hintDetailsEl) hintDetailsEl.classList.add('hidden');
      if (gateTitleEl) gateTitleEl.textContent = at('gatePersonDeniedTitle');
      if (gateSubEl) gateSubEl.textContent = at('gatePersonDeniedSubtitle');
      if (deniedBoxEl) {
        deniedBoxEl.classList.remove('hidden');
        deniedBoxEl.innerHTML =
          '<div style="font-weight:700;color:#0f172a;margin-bottom:6px;">🔒 仅授权组织 HRBP 账号可访问管理后台</div>' +
          '<div>' + esc(at('gatePersonDeniedBody')) + '</div>';
      }
      if (backLink) {
        backLink.classList.remove('hidden');
        backLink.textContent = at('gateBackEmployee');
      }
      if (cancelBtn) cancelBtn.classList.add('hidden');
      return;
    }

    if (step1El) step1El.classList.remove('hidden');
    if (roleGridEl) roleGridEl.classList.remove('hidden');
    if (authFormEl) authFormEl.classList.remove('hidden');
    if (hintDetailsEl) hintDetailsEl.classList.remove('hidden');
    if (deniedBoxEl) {
      deniedBoxEl.classList.add('hidden');
      deniedBoxEl.innerHTML = '';
    }

    const pwdLabel = document.getElementById('adminPasswordLabel');
    if (pwdLabel) {
      pwdLabel.textContent = at('gateStep2Prefix') + at('role_' + selRole, meta.shortLabel) + at('gateStep2Suffix');
    }

    const pwdInput = document.getElementById('adminPasswordInput');
    if (pwdInput) {
      pwdInput.type = state.authPwdVisible ? 'text' : 'password';
      pwdInput.disabled = Boolean(state.authGateSubmitting);
    }

    const pwdToggle = document.getElementById('adminPwdToggleBtn');
    if (pwdToggle) {
      pwdToggle.textContent = state.authPwdVisible ? '🙈' : '👁️';
    }

    const errBox = document.getElementById('adminAuthError');
    if (errBox) {
      const hasErr = Boolean(state.authGateError);
      errBox.classList.toggle('hidden', !hasErr);
      errBox.textContent = hasErr ? state.authGateError : '';
    }

    const submitBtn = document.getElementById('adminAuthSubmitBtn');
    if (submitBtn) {
      submitBtn.disabled = Boolean(state.authGateSubmitting);
      submitBtn.textContent = state.authGateSubmitting ? at('gateSubmitting') : at('gateSubmit');
    }

    if (backLink) backLink.classList.toggle('hidden', isSwitch);
    if (cancelBtn) {
      cancelBtn.classList.toggle('hidden', !isSwitch);
      if (isSwitch) {
        const curMeta = AUTH_ROLE_UI_META[state.role] || AUTH_ROLE_UI_META.director;
        cancelBtn.textContent = '← 返回当前视角（' + curMeta.shortLabel + '）';
      }
    }
  }

  function applyActiveRole(nextRole, isRoleSwitch) {
    const norm = normalizeUiAuthRole(nextRole) || 'director';
    state.role = norm;
    state.trendsData = null;
    state.trendsSelectedIdx = -1;
    if (isRoleSwitch && (norm === 'director' || norm === 'bp')) {
      state.scopeId = 'all_bu';
    }
    if (norm !== 'bp' && String(state.activeNav || '').startsWith('bp_')) {
      state.activeNav = 'overview';
    }
    if (isRoleSwitch) {
      saveAuthSessionStore(norm, state.authSessions);
    }
    closeReplyDrawer();
    closeChangePwdDrawer();
  }

  function completeRoleUnlockAndEnter(uiRole) {
    const wasSwitch = Boolean(state.authGateMode === 'switch' && state.authUnlocked);
    state.authUnlocked = true;
    state.authGateOpen = false;
    state.authGateMode = 'initial';
    state.authGateError = '';
    state.authGateSubmitting = false;
    state.authPwdVisible = false;
    const pwdInput = document.getElementById('adminPasswordInput');
    if (pwdInput) pwdInput.value = '';

    applyActiveRole(uiRole, wasSwitch);
    renderAuthGate();
    syncData(false);
    if (state.activeNav === 'bp_economy' && state.role === 'bp') {
      loadRedemptionCodes(false);
    }
  }

  function openSwitchRoleAuthGate(targetRole) {
    const norm = normalizeUiAuthRole(targetRole) || 'director';
    state.authGateMode = 'switch';
    state.authGateSelectedRole = norm;
    state.authGateError = '';
    state.authGateSubmitting = false;
    state.authPwdVisible = false;
    state.authGateOpen = true;
    const pwdInput = document.getElementById('adminPasswordInput');
    if (pwdInput) pwdInput.value = '';
    renderAuthGate();
    setTimeout(function () {
      const inp = document.getElementById('adminPasswordInput');
      if (inp) inp.focus();
    }, 30);
  }

  function closeSwitchRoleAuthGate() {
    if (!state.authUnlocked) return;
    state.authGateOpen = false;
    state.authGateMode = 'initial';
    state.authGateError = '';
    state.authPwdVisible = false;
    const pwdInput = document.getElementById('adminPasswordInput');
    if (pwdInput) pwdInput.value = '';
    renderAuthGate();
  }

  function lockAdminSession() {
    if (state.personIsolation) return;
    clearAuthSessionStore();
    state.authSessions = {};
    state.authUnlocked = false;
    state.authGateOpen = true;
    state.authGateMode = 'initial';
    state.authGateSelectedRole = normalizeUiAuthRole(state.role) || 'director';
    state.authGateError = '';
    state.authGateSubmitting = false;
    state.authPwdVisible = false;
    closeReplyDrawer();
    closeChangePwdDrawer();
    state.data = null;
    const canvas = document.getElementById('mainCanvasMount');
    if (canvas) canvas.innerHTML = '';
    const pwdInput = document.getElementById('adminPasswordInput');
    if (pwdInput) pwdInput.value = '';
    renderAuthGate();
    showToast('🔒 管理后台已锁定，请选择视角并输入密码重新进入');
    setTimeout(function () {
      const inp = document.getElementById('adminPasswordInput');
      if (inp) inp.focus();
    }, 30);
  }

  async function submitAdminAuth() {
    if (state.personIsolation) return;
    if (state.authGateSubmitting) return;
    const targetUiRole = normalizeUiAuthRole(state.authGateSelectedRole) || 'director';
    const meta = AUTH_ROLE_UI_META[targetUiRole] || AUTH_ROLE_UI_META.director;
    const pwdInput = document.getElementById('adminPasswordInput');
    const password = pwdInput ? String(pwdInput.value || '') : '';

    if (!password) {
      if (state.authGateMode === 'switch' && state.authUnlocked && isRoleUnlockedInSession(targetUiRole)) {
        completeRoleUnlockAndEnter(targetUiRole);
        showToast('🔓 已切换至 ' + meta.fullLabel);
        return;
      }
      state.authGateError = '请输入对应管理视角密码后再验证';
      renderAuthGate();
      if (pwdInput) pwdInput.focus();
      return;
    }

    state.authGateSubmitting = true;
    state.authGateError = '';
    renderAuthGate();

    try {
      const res = await fetchJsonQuick(
        '/api/oasis/admin/auth',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role: meta.backendRole,
            password: password
          })
        },
        8000
      );
      if (res && res.ok && res.token) {
        recordUnlockedRoleSession(targetUiRole, res.token, res.roleLabel || meta.fullLabel, res.expiresAt);
        completeRoleUnlockAndEnter(targetUiRole);
        showToast('🔓 验证通过 · 欢迎进入 ' + meta.fullLabel);
        return;
      }
      state.authGateSubmitting = false;
      state.authGateError = (res && res.message) || '密码不正确，请重试或联系 HRBP 获取对应视角密码';
      renderAuthGate();
      if (pwdInput) {
        pwdInput.focus();
        pwdInput.select();
      }
    } catch (err) {
      state.authGateSubmitting = false;
      const status = err && Number(err.status || 0);
      if (status === 401 || status === 400 || status === 429) {
        state.authGateError = (err.payload && err.payload.message) || '密码不正确，请重试或联系 HRBP 获取对应视角密码';
        renderAuthGate();
        if (pwdInput) {
          pwdInput.focus();
          pwdInput.select();
        }
        return;
      }
      // Static-only hosting fallback (no Python server): still enforce default password match!
      if (!status || status === 404 || status === 405) {
        if (password === meta.fallbackPwd) {
          recordUnlockedRoleSession(targetUiRole, 'static_' + Date.now(), meta.fullLabel, Math.floor(Date.now() / 1000) + 12 * 3600);
          completeRoleUnlockAndEnter(targetUiRole);
          showToast('🔓 静态预览验证通过 · 已进入 ' + meta.fullLabel);
          return;
        }
        state.authGateError = '密码不正确，请重试或联系 HRBP 获取对应视角密码';
        renderAuthGate();
        if (pwdInput) {
          pwdInput.focus();
          pwdInput.select();
        }
        return;
      }
      state.authGateError = '验证服务暂不可用，请稍后重试';
      renderAuthGate();
    }
  }

  function openChangePwdDrawer() {
    if (state.personIsolation) return;
    if (!state.authUnlocked) return;
    closeReplyDrawer();
    state.changePwdOpen = true;
    state.changePwdSubmitting = false;
    state.changePwdError = '';
    state.changePwdSuccess = '';
    renderChangePwdDrawer(true);
    setTimeout(function () {
      const inp = document.getElementById('changePwdCurrentInput');
      if (inp) inp.focus();
    }, 30);
  }

  function closeChangePwdDrawer() {
    state.changePwdOpen = false;
    state.changePwdSubmitting = false;
    state.changePwdError = '';
    state.changePwdSuccess = '';
    renderChangePwdDrawer(false);
  }

  function updateChangePwdDrawerFeedback() {
    const fb = document.getElementById('changePwdFeedback');
    const btn = document.getElementById('changePwdSubmitBtn');
    if (fb) {
      if (state.changePwdError) {
        fb.className = 'auth-error-banner';
        fb.textContent = state.changePwdError;
      } else if (state.changePwdSuccess) {
        fb.className = 'auth-success-banner';
        fb.textContent = state.changePwdSuccess;
      } else {
        fb.className = 'hidden';
        fb.textContent = '';
      }
    }
    if (btn) {
      btn.disabled = Boolean(state.changePwdSubmitting);
      btn.textContent = state.changePwdSubmitting ? '⏳ 正在保存新密码…' : '💾 确认修改密码';
    }
  }

  function renderChangePwdDrawer(forceRebuild) {
    const backdrop = document.getElementById('changePwdDrawerBackdrop');
    const mount = document.getElementById('changePwdDrawerContentMount');
    if (!backdrop || !mount) return;
    const isOpen = Boolean(state.changePwdOpen && state.authUnlocked);
    backdrop.classList.toggle('hidden', !isOpen);
    backdrop.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    if (!isOpen) {
      mount.innerHTML = '';
      return;
    }
    if (!forceRebuild && mount.querySelector('#changePwdForm')) {
      updateChangePwdDrawerFeedback();
      return;
    }
    const meta = AUTH_ROLE_UI_META[state.role] || AUTH_ROLE_UI_META.director;
    mount.innerHTML =
      '<div class="mod-head" style="margin-bottom:14px;">' +
        '<div>' +
          '<h2 id="changePwdDrawerHeading" class="mod-title">⚙️ 修改当前视角密码</h2>' +
          '<p class="mod-sub">密码使用加盐 SHA-256 落盘保存，修改后立即生效</p>' +
        '</div>' +
        '<button type="button" class="btn-outline" data-action="close-change-pwd-drawer">✕ 关闭</button>' +
      '</div>' +
      '<div class="drawer-scope-banner is-hrbp-org">' +
        '当前已解锁视角：<strong>' + esc(meta.fullLabel) + '</strong>' +
      '</div>' +
      '<form id="changePwdForm" autocomplete="off">' +
        '<div class="change-pwd-form-group">' +
          '<label for="changePwdCurrentInput" class="change-pwd-label">当前密码</label>' +
          '<input type="password" id="changePwdCurrentInput" class="drawer-input" placeholder="请输入当前视角密码" autocomplete="current-password" required />' +
        '</div>' +
        '<div class="change-pwd-form-group">' +
          '<label for="changePwdNewInput" class="change-pwd-label">新密码（至少 6 位）</label>' +
          '<input type="password" id="changePwdNewInput" class="drawer-input" placeholder="请输入新密码（6–64 位）" autocomplete="new-password" minlength="6" maxlength="64" required />' +
        '</div>' +
        '<div class="change-pwd-form-group">' +
          '<label for="changePwdConfirmInput" class="change-pwd-label">确认新密码</label>' +
          '<input type="password" id="changePwdConfirmInput" class="drawer-input" placeholder="请再次输入新密码" autocomplete="new-password" minlength="6" maxlength="64" required />' +
        '</div>' +
        '<div id="changePwdFeedback" class="hidden" role="alert"></div>' +
        '<div class="change-pwd-actions">' +
          '<button type="button" class="btn-outline" data-action="close-change-pwd-drawer">取消</button>' +
          '<button type="submit" class="btn-primary" id="changePwdSubmitBtn">💾 确认修改密码</button>' +
        '</div>' +
      '</form>';
    updateChangePwdDrawerFeedback();
  }

  async function submitChangePassword() {
    if (!state.authUnlocked || state.changePwdSubmitting) return;
    const curEl = document.getElementById('changePwdCurrentInput');
    const newEl = document.getElementById('changePwdNewInput');
    const cfmEl = document.getElementById('changePwdConfirmInput');
    const currentPassword = curEl ? String(curEl.value || '') : '';
    const newPassword = newEl ? String(newEl.value || '') : '';
    const confirmPassword = cfmEl ? String(cfmEl.value || '') : '';

    state.changePwdError = '';
    state.changePwdSuccess = '';

    if (!currentPassword) {
      state.changePwdError = '请先输入当前密码';
      updateChangePwdDrawerFeedback();
      if (curEl) curEl.focus();
      return;
    }
    if (newPassword.length < 6 || newPassword.trim().length < 6) {
      state.changePwdError = '新密码长度至少需要 6 位（不可全为空格）';
      updateChangePwdDrawerFeedback();
      if (newEl) newEl.focus();
      return;
    }
    if (newPassword !== confirmPassword) {
      state.changePwdError = '两次输入的新密码不一致，请核对后重试';
      updateChangePwdDrawerFeedback();
      if (cfmEl) cfmEl.focus();
      return;
    }

    const meta = AUTH_ROLE_UI_META[state.role] || AUTH_ROLE_UI_META.director;
    state.changePwdSubmitting = true;
    updateChangePwdDrawerFeedback();

    try {
      const res = await fetchJsonQuick(
        '/api/oasis/admin/auth/change_password',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role: meta.backendRole,
            currentPassword: currentPassword,
            newPassword: newPassword
          })
        },
        8000
      );
      state.changePwdSubmitting = false;
      if (res && res.ok) {
        closeChangePwdDrawer();
        showToast('✅ 已成功修改「' + meta.shortLabel + '」访问密码，下次登录请使用新密码');
        return;
      }
      state.changePwdError = (res && res.message) || '修改密码失败，请重试';
      updateChangePwdDrawerFeedback();
    } catch (err) {
      state.changePwdSubmitting = false;
      state.changePwdError = (err && err.payload && err.payload.message) || '修改密码失败，请核对当前密码或后端连接状态';
      updateChangePwdDrawerFeedback();
    }
  }

  function renderApp() {
    renderAuthGate();
    if (!state.authUnlocked) return;
    renderTopBarAndSidebar();
    renderMainCanvas();
    renderReplyDrawer();
    renderChangePwdDrawer(false);
  }

  // -------------------------------------------------------------------------
  // 11. Global Delegated Event Listeners
  // -------------------------------------------------------------------------
  function bindEvents() {
    // Trilingual Language Switcher (Login Gate + Topbar) & Global OasisI18n sync
    document.querySelectorAll('[data-admin-lang-switcher]').forEach(function (sw) {
      sw.addEventListener('click', function (ev) {
        const langBtn = ev.target && ev.target.closest ? ev.target.closest('[data-set-lang]') : null;
        if (!langBtn) return;
        const nextLang = langBtn.getAttribute('data-set-lang') || 'zh';
        setAdminLang(nextLang);
      });
    });

    window.addEventListener('oasis:langChanged', function () {
      applyStaticAdminI18n();
      renderApp();
    });

    // Role Selector Cards inside Login Gate
    const authRoleGrid = document.getElementById('authRoleCardGrid');
    if (authRoleGrid) {
      authRoleGrid.addEventListener('click', function (ev) {
        const card = ev.target.closest('[data-auth-role]');
        if (!card || state.authGateSubmitting) return;
        const r = normalizeUiAuthRole(card.getAttribute('data-auth-role'));
        if (!r) return;
        state.authGateSelectedRole = r;
        state.authGateError = '';
        renderAuthGate();
        const pwdInput = document.getElementById('adminPasswordInput');
        if (pwdInput) pwdInput.focus();
      });
    }

    // Login Gate Password Toggle
    const authPwdToggle = document.getElementById('adminPwdToggleBtn');
    if (authPwdToggle) {
      authPwdToggle.addEventListener('click', function () {
        state.authPwdVisible = !state.authPwdVisible;
        renderAuthGate();
      });
    }

    // Login Gate Password Input (clear stale error on typing)
    const authPwdInput = document.getElementById('adminPasswordInput');
    if (authPwdInput) {
      authPwdInput.addEventListener('input', function () {
        if (state.authGateError) {
          state.authGateError = '';
          renderAuthGate();
        }
      });
    }

    // Login Gate Form Submit (Button click OR Enter key)
    const authForm = document.getElementById('adminAuthForm');
    if (authForm) {
      authForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        submitAdminAuth();
      });
    }

    // Change Password Form Submit (delegated inside drawer mount)
    const changePwdMount = document.getElementById('changePwdDrawerContentMount');
    if (changePwdMount) {
      changePwdMount.addEventListener('submit', function (ev) {
        if (ev.target && ev.target.id === 'changePwdForm') {
          ev.preventDefault();
          submitChangePassword();
        }
      });
    }

    // Escape Key Support (Close Change Password Drawer or Cancel Switch-Role Gate)
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if (state.changePwdOpen && !state.changePwdSubmitting) {
        closeChangePwdDrawer();
      } else if (state.authGateOpen && state.authGateMode === 'switch' && state.authUnlocked && !state.authGateSubmitting) {
        closeSwitchRoleAuthGate();
      }
    });

    // Sidebar Navigation
    const sidebarNav = document.getElementById('sidebarNav');
    if (sidebarNav) {
      sidebarNav.addEventListener('click', function (ev) {
        if (!state.authUnlocked) return;
        const btn = ev.target.closest('[data-nav]');
        if (!btn) return;
        state.activeNav = btn.getAttribute('data-nav') || 'overview';
        if (state.activeNav === 'bp_economy' && state.role === 'bp') {
          loadRedemptionCodes(false);
        }
        renderApp();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // Role Switcher (Require password if target role has not been unlocked in current session!)
    const roleBar = document.getElementById('roleMatrixBar');
    if (roleBar) {
      roleBar.addEventListener('click', function (ev) {
        if (!state.authUnlocked || state.personIsolation) return;
        const btn = ev.target.closest('[data-role]');
        if (!btn) return;
        const nextRole = normalizeUiAuthRole(btn.getAttribute('data-role'));
        if (!nextRole || nextRole === state.role) return;
        if (!isRoleUnlockedInSession(nextRole)) {
          openSwitchRoleAuthGate(nextRole);
          return;
        }
        applyActiveRole(nextRole, true);
        syncData(false);
      });
    }

    // Scope Dropdown, Org/Manager Toggle & Demo Dept Lead Switcher
    const scopeMount = document.getElementById('teamScopeMount');
    if (scopeMount) {
      scopeMount.addEventListener('click', function (ev) {
        const tBtn = ev.target && ev.target.closest ? ev.target.closest('[data-scope-type]') : null;
        if (!tBtn) return;
        const nextType = tBtn.getAttribute('data-scope-type') === 'manager' ? 'manager' : 'org';
        if (state.scopeType !== nextType) {
          state.scopeType = nextType;
          state.scopeId = 'all_bu';
          state.expandedDimId = null;
          state.trendsData = null;
          state.trendsSelectedIdx = -1;
          syncData(false);
        }
      });
      scopeMount.addEventListener('change', function (ev) {
        if (ev.target && ev.target.id === 'teamScopeSelect') {
          state.scopeId = normalizeDeptIdClient(ev.target.value || 'all_bu');
          state.expandedDimId = null;
          state.trendsData = null;
          state.trendsSelectedIdx = -1;
          syncData(false);
        } else if (ev.target && ev.target.id === 'demoLeadAccountSelect') {
          state.lockedLeadDeptId = normalizeDeptIdClient(ev.target.value || 'dept_agent');
          state.expandedDimId = null;
          state.trendsData = null;
          state.trendsSelectedIdx = -1;
          syncData(false);
        }
      });
    }

    // Sync Button
    const btnSync = document.getElementById('btnSyncLive');
    if (btnSync) {
      btnSync.addEventListener('click', function () {
        syncData(true);
      });
    }

    // Live input sync inside Reply Drawer (preserves edits made while .drawer-confirm-box is open)
    const drawerMount = document.getElementById('replyDrawerContentMount');
    if (drawerMount) {
      drawerMount.addEventListener('input', function (ev) {
        if (!ev.target || state.drawerPublishing) return;
        const tid = ev.target.id;
        if (tid === 'drawerTitleInput' || tid === 'drawerBodyInput' || tid === 'drawerNextDateInput' || tid === 'drawerCannotReasonInput') {
          syncDrawerInputsToState();
          if (tid === 'drawerTitleInput' || tid === 'drawerBodyInput') {
            state.drawerIdempotencyKey = '';
            if (state.drawerConfirmOpen) {
              state.drawerIdempotencyKey = newDrawerIdempotencyKey();
              const previewEl = drawerMount.querySelector('.drawer-confirm-preview');
              if (previewEl) {
                previewEl.innerHTML = '<strong>' + esc(state.drawerTitle) + '</strong><br/><span style="white-space:pre-wrap;">' + esc(state.drawerBody) + '</span>';
              }
            }
          }
        }
      });
    }

    // Delegated Actions inside Main Canvas & Reply Drawer
    document.addEventListener('click', function (ev) {
      // Close drawer if clicking backdrop directly
      if (ev.target && ev.target.id === 'replyDrawerBackdrop') {
        if (!state.drawerPublishing) closeReplyDrawer();
        return;
      }
      if (ev.target && ev.target.id === 'changePwdDrawerBackdrop') {
        if (!state.changePwdSubmitting) closeChangePwdDrawer();
        return;
      }

      const btn = ev.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');

      if (action === 'close-auth-gate') {
        closeSwitchRoleAuthGate();
        return;
      }

      if (action === 'lock-admin-session') {
        lockAdminSession();
        return;
      }

      if (action === 'open-change-pwd-drawer') {
        openChangePwdDrawer();
        return;
      }

      if (action === 'close-change-pwd-drawer') {
        if (!state.changePwdSubmitting) closeChangePwdDrawer();
        return;
      }

      if (action === 'upload-roster-xlsx') {
        triggerRosterXlsxUpload();
        return;
      }

      if (action === 'whitelist-quick-add') {
        triggerWhitelistQuickManage('add');
        return;
      }

      if (action === 'whitelist-quick-remove') {
        triggerWhitelistQuickManage('remove');
        return;
      }

      if (action === 'toggle-climate-dim') {
        const dimId = btn.getAttribute('data-dim-id');
        state.expandedDimId = state.expandedDimId === dimId ? null : dimId;
        renderMainCanvas();
        return;
      }

      if (action === 'filter-issue-cat') {
        state.issueCatFilter = btn.getAttribute('data-cat') || 'ALL';
        renderMainCanvas();
        return;
      }

      if (action === 'open-reply-drawer') {
        const tId = btn.getAttribute('data-target-id');
        const item = (state.data && state.data.pendingItems || []).find(function (p) { return p.targetId === tId; });
        if (item) openReplyDrawerForItem(item);
        return;
      }

      if (action === 'open-reply-whisper') {
        const ticketCode = btn.getAttribute('data-ticket-code');
        openReplyDrawerForWhisper(ticketCode);
        return;
      }

      if (action === 'open-reply-from-issue') {
        const cId = btn.getAttribute('data-cluster-id');
        if (!state.data) return;
        let item = (state.data.pendingItems || []).find(function (p) { return p.targetId === cId; });
        if (!item) {
          const iss = (state.data.clusteredIssues || []).find(function (x) { return x.clusterId === cId; });
          if (iss) {
            const issHrbp = isHrbpTargetItem(iss);
            const iDeptId = iss.deptId || ((state.data.deptInfo.id === 'all_bu' || state.data.deptInfo.id === 'all') ? 'dept_agent' : state.data.deptInfo.id);
            const iDeptMeta = getDeptMetaById(iDeptId);
            item = {
              targetType: issHrbp ? 'hrbp_mention' : 'cluster',
              targetId: iss.clusterId,
              deptId: iDeptId,
              deptName: iss.deptName || (iDeptMeta && iDeptMeta.name) || state.data.deptInfo.name,
              lead: issHrbp ? 'HRBP' : ((iDeptMeta && iDeptMeta.lead) || state.data.deptInfo.lead),
              isHrbpTopic: issHrbp,
              category: iss.sourceCategory,
              severity: iss.severity,
              resonanceCount: iss.resonanceTotal,
              title: iss.title,
              summary: iss.aiCause,
              mentionTarget: issHrbp ? '@组织HRBP' : ('@' + ((iDeptMeta && iDeptMeta.lead) || state.data.deptInfo.lead)),
              aiSupplements: iss.anonymizedSamples,
              remainingWorkdays: iss.remainingWorkdays ?? 3,
              isOverdue: Number(iss.remainingWorkdays ?? 3) < 0
            };
          }
        }
        if (item) openReplyDrawerForItem(item);
        return;
      }

      if (action === 'close-drawer') {
        closeReplyDrawer();
        return;
      }

      if (action === 'set-drawer-status') {
        syncDrawerInputsToState();
        state.drawerStatusTag = btn.getAttribute('data-status') || '已回答';
        state.drawerConfirmOpen = false;
        renderReplyDrawer();
        return;
      }

      if (action === 'apply-reply-template') {
        syncDrawerInputsToState();
        applyReplyTemplate(btn.getAttribute('data-template-id') || '');
        return;
      }

      if (action === 'generate-warm-draft') {
        generateWarmDraftInDrawer();
        return;
      }

      if (action === 'request-drawer-confirm' || action === 'submit-drawer-reply') {
        requestDrawerConfirm();
        return;
      }

      if (action === 'cancel-drawer-confirm') {
        cancelDrawerConfirm();
        return;
      }

      if (action === 'confirm-drawer-publish') {
        confirmAndPublishDrawerReply();
        return;
      }

      if (action === 'demo-survey-upload') {
        triggerSurveyUpload('', true, '');
        return;
      }

      if (action === 'export-survey-csv') {
        const deptId = btn.getAttribute('data-dept-id') || '';
        triggerSurveyExportCsv(deptId);
        return;
      }

      if (action === 'bp-subtab') {
        state.bpSubTab = btn.getAttribute('data-sub') || 'whispers';
        renderMainCanvas();
        return;
      }

      if (action === 'bp-refresh-governance') {
        loadBpCourtyardGovernance(true).then(function () {
          showToast('🔄 已同步最新后花园动态与彩蛋匿名巡检记录');
        });
        return;
      }

      if (action === 'bp-delete-moment') {
        const mid = btn.getAttribute('data-moment-id') || '';
        if (mid) deleteBpCourtyardMoment(mid);
        return;
      }

      if (action === 'bp-nudge') {
        const tId = btn.getAttribute('data-target-id');
        const deptId = btn.getAttribute('data-dept-id') || 'dept_agent';
        const lead = btn.getAttribute('data-lead') || '负责人';
        if (!tId) return;
        const bpSt = loadBpOpsState();
        bpSt.nudgedMap = bpSt.nudgedMap || {};
        bpSt.nudgedMap[tId] = nowClock().slice(0, 5);
        saveBpOpsState(bpSt);
        if (state.data && Array.isArray(state.data.pendingItems)) {
          state.data.pendingItems = state.data.pendingItems.map(function (p) {
            if (p.targetId === tId) {
              return Object.assign({}, p, { nudgeCount: Number(p.nudgeCount || 0) + 1 });
            }
            return p;
          });
        }
        renderApp();
        showToast('🔔 已向【' + lead + '】发送催办提醒（提醒 5 工作日内署名回应）');

        fetchJsonQuick(
          '/api/oasis/admin/bp_nudge',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              deptId: deptId,
              targetId: tId,
              idempotencyKey: 'nudge_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)
            })
          },
          8000
        ).then(function () {
          if (state.liveConnected) syncData(false);
        }).catch(function () { /* local state already updated */ });
        return;
      }

      if (action === 'mod-decision') {
        const mId = btn.getAttribute('data-mod-id');
        const postId = btn.getAttribute('data-post-id') || mId;
        const decisionLabel = btn.getAttribute('data-decision') || '已处理';
        const decisionCode = btn.getAttribute('data-decision-code') || 'approve_deid';
        const bpSt = loadBpOpsState();
        let foundLocal = false;
        bpSt.moderationItems = (bpSt.moderationItems || []).map(function (m) {
          if (m.id === mId || m.postId === postId) {
            foundLocal = true;
            return Object.assign({}, m, { status: 'done', statusLabel: decisionLabel });
          }
          return m;
        });
        if (!foundLocal && postId) {
          bpSt.moderationItems = (bpSt.moderationItems || []).concat([
            { id: mId || postId, postId: postId, status: 'done', statusLabel: decisionLabel }
          ]);
        }
        saveBpOpsState(bpSt);
        renderApp();
        showToast('🛡️ 审核动作已生效：' + decisionLabel);

        if (postId) {
          fetchJsonQuick(
            '/api/oasis/admin/bp_moderate',
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                role: getResponderRoleCode(),
                postId: postId,
                decision: decisionCode,
                idempotencyKey: 'mod_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)
              })
            },
            8000
          ).then(function () {
            if (state.liveConnected) syncData(false);
          }).catch(function () { /* local state already updated */ });
        }
        return;
      }

      if (action === 'go-nav') {
        state.activeNav = btn.getAttribute('data-nav') || 'survey';
        renderApp();
        return;
      }

      // -------------------------------------------------------------------
      // v30.0 Triage Actions (Assign / Dismiss / Restore)
      // -------------------------------------------------------------------
      if (action === 'toggle-assign-box') {
        const itemId = btn.getAttribute('data-item-id') || '';
        state.assignOpenItemId = (state.assignOpenItemId === itemId) ? '' : itemId;
        renderMainCanvas();
        return;
      }

      if (action === 'cancel-assign') {
        state.assignOpenItemId = '';
        renderMainCanvas();
        return;
      }

      if (action === 'confirm-assign') {
        if (state.role !== 'bp') return;
        const itemId = btn.getAttribute('data-item-id') || '';
        const domId = btn.getAttribute('data-dom-id') || '';
        const selEl = document.getElementById('assignSelect_' + domId);
        const noteEl = document.getElementById('assignNote_' + domId);
        if (!itemId || !selEl) return;
        const targetDept = selEl.value || 'dept_agent';
        const selOpt = selEl.options[selEl.selectedIndex];
        const targetLead = (selOpt && selOpt.getAttribute('data-lead')) || (selOpt && selOpt.textContent) || '部门负责人';
        const note = noteEl ? String(noteEl.value || '').trim() : '';

        const assignObj = {
          itemId: itemId,
          targetDept: targetDept,
          targetLead: targetLead,
          note: note,
          assignedBy: '组织HRBP',
          assignedAt: Math.floor(Date.now() / 1000),
          status: 'assigned'
        };
        state.triage.assignments = state.triage.assignments || {};
        state.triage.assignments[itemId] = assignObj;
        saveStoredTriage(state.triage);
        state.assignOpenItemId = '';
        reapplyTriageToCurrentData();
        renderApp();
        showToast('📤 已分配给 · ' + targetLead + '（已开启催办按钮）');

        fetchJsonQuick(
          '/api/oasis/admin/assign',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              role: 'hrbp',
              itemId: itemId,
              target_dept: targetDept,
              target_lead: targetLead,
              note: note,
              idempotencyKey: 'assign_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)
            })
          },
          8000
        ).catch(function () { /* local state persisted */ });
        return;
      }

      if (action === 'dismiss-item') {
        const itemId = btn.getAttribute('data-item-id') || '';
        if (!itemId) return;
        state.triage.dismissals = state.triage.dismissals || {};
        state.triage.dismissals[itemId] = {
          itemId: itemId,
          role: getResponderRoleCode(),
          dismissedBy: getResponderRoleLabel(),
          dismissedAt: Math.floor(Date.now() / 1000),
          reason: '已移出待办归档'
        };
        saveStoredTriage(state.triage);
        if (state.assignOpenItemId === itemId) state.assignOpenItemId = '';
        reapplyTriageToCurrentData();
        renderApp();
        showToast('🙈 已移出待办并归档，可在底部「已忽略归档」随时恢复');

        fetchJsonQuick(
          '/api/oasis/admin/dismiss',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              itemId: itemId,
              role: getResponderRoleCode(),
              reason: '暂无需回应 · 移出待办',
              idempotencyKey: 'dismiss_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)
            })
          },
          8000
        ).catch(function () { /* local state persisted */ });
        return;
      }

      if (action === 'restore-item') {
        const itemId = btn.getAttribute('data-item-id') || '';
        if (!itemId) return;
        if (state.triage && state.triage.dismissals) {
          delete state.triage.dismissals[itemId];
          saveStoredTriage(state.triage);
        }
        reapplyTriageToCurrentData();
        renderApp();
        showToast('↩️ 已恢复至待办列表');

        fetchJsonQuick(
          '/api/oasis/admin/restore',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              itemId: itemId,
              idempotencyKey: 'restore_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)
            })
          },
          8000
        ).catch(function () { /* local state persisted */ });
        return;
      }

      // -------------------------------------------------------------------
      // v30.0 BP Historical Trends Actions
      // -------------------------------------------------------------------
      if (action === 'trends-granularity') {
        const gran = btn.getAttribute('data-gran') === 'week' ? 'week' : 'month';
        state.trendsGranularity = gran;
        state.trendsData = buildFallbackTrends(gran, getEffectiveScopeId());
        state.trendsSelectedIdx = state.trendsData.series.length - 1;
        renderMainCanvas();
        loadTrendsData(gran, getEffectiveScopeId());
        return;
      }

      if (action === 'select-trend-point') {
        const idx = Number(btn.getAttribute('data-trend-idx'));
        if (Number.isInteger(idx) && idx >= 0) {
          state.trendsSelectedIdx = idx;
          renderMainCanvas();
        }
        return;
      }

      // -------------------------------------------------------------------
      // v30.0 BP Global In-Game Announcement Broadcast Actions
      // -------------------------------------------------------------------
      if (action === 'set-announce-level') {
        state.announceLevel = btn.getAttribute('data-level') || 'normal';
        renderMainCanvas();
        return;
      }

      if (action === 'request-announce-confirm') {
        const tEl = document.getElementById('announceTitleInput');
        const bEl = document.getElementById('announceBodyInput');
        if (tEl) state.announceTitle = tEl.value;
        if (bEl) state.announceBody = bEl.value;
        if (!String(state.announceTitle || '').trim() || !String(state.announceBody || '').trim()) {
          showToast('⚠️ 请先填写公告标题和公告正文', true);
          return;
        }
        state.announceConfirmOpen = true;
        renderMainCanvas();
        return;
      }

      if (action === 'cancel-announce-confirm') {
        state.announceConfirmOpen = false;
        renderMainCanvas();
        return;
      }

      if (action === 'confirm-announce-publish') {
        if (state.role !== 'bp' || state.announceSending) return;
        const title = String(state.announceTitle || '').trim();
        const body = String(state.announceBody || '').trim();
        if (!title || !body) return;
        state.announceSending = true;
        renderMainCanvas();

        fetchJsonQuick(
          '/api/oasis/admin/announcement',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              role: 'hrbp',
              title: title,
              body: body,
              level: state.announceLevel || 'normal',
              author: '组织HRBP',
              idempotencyKey: 'ann_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)
            })
          },
          8000
        ).then(function (res) {
          const annObj = (res && res.announcement) || {
            id: 'ann_local_' + Date.now(),
            title: title,
            body: body,
            level: state.announceLevel || 'normal',
            author: '组织HRBP',
            createdAt: Math.floor(Date.now() / 1000),
            active: true
          };
          state.announcements = [annObj].concat(state.announcements || []);
          saveStoredAnnouncements(state.announcements);
          state.announceTitle = '';
          state.announceBody = '';
          state.announceConfirmOpen = false;
          state.announceSending = false;
          renderMainCanvas();
          showToast('🚀 全服游戏公告已实时推送至所有在线地图！');
        }).catch(function () {
          const annObj = {
            id: 'ann_local_' + Date.now(),
            title: title,
            body: body,
            level: state.announceLevel || 'normal',
            author: '组织HRBP',
            createdAt: Math.floor(Date.now() / 1000),
            active: true
          };
          state.announcements = [annObj].concat(state.announcements || []);
          saveStoredAnnouncements(state.announcements);
          state.announceTitle = '';
          state.announceBody = '';
          state.announceConfirmOpen = false;
          state.announceSending = false;
          renderMainCanvas();
          showToast('🚀 全服公告已记录（演示模式本地生效）');
        });
        return;
      }

      if (action === 'revoke-announcement') {
        const annId = btn.getAttribute('data-ann-id') || '';
        if (!annId) return;
        state.announcements = (state.announcements || []).map(function (a) {
          return a.id === annId ? Object.assign({}, a, { active: false }) : a;
        });
        saveStoredAnnouncements(state.announcements);
        renderMainCanvas();
        showToast('✅ 已撤回该全服公告');

        fetchJsonQuick(
          '/api/oasis/admin/announcement/revoke',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: 'hrbp', id: annId })
          },
          8000
        ).catch(function () { /* local updated */ });
        return;
      }

      // -------------------------------------------------------------------
      // v30.0 BP Starlight Economy & Gacha Config Actions
      // -------------------------------------------------------------------
      if (action === 'eco-add-prize') {
        const cfg = state.economyConfig || buildDefaultEconomyConfigClient();
        cfg.prizes = Array.isArray(cfg.prizes) ? cfg.prizes : [];
        cfg.prizes.push({
          id: 'prize_custom_' + Date.now(),
          tier: 'L3',
          tierLabel: 'L3 轻享好物',
          name: '新品牌实物周边（待命名）',
          starlightPrice: 300,
          rmbRef: Math.round((300 / Math.max(1, Number(cfg.exchangeRate || 10))) * 10) / 10,
          quarterlyStock: 30,
          remainingStock: 30,
          enabled: true
        });
        state.economyConfig = cfg;
        renderMainCanvas();
        return;
      }

      if (action === 'eco-remove-prize') {
        const pIdx = Number(btn.getAttribute('data-prize-idx'));
        if (state.economyConfig && Array.isArray(state.economyConfig.prizes) && Number.isInteger(pIdx)) {
          state.economyConfig.prizes.splice(pIdx, 1);
          renderMainCanvas();
        }
        return;
      }

      if (action === 'eco-reset-config') {
        state.economyConfig = buildDefaultEconomyConfigClient();
        saveStoredEconomyConfig(state.economyConfig);
        renderMainCanvas();
        showToast('↺ 已恢复 10✨ ≈ ¥1 推荐平衡默认配置（点击保存以同步服务端）');
        return;
      }

      if (action === 'eco-save-config') {
        if (state.role !== 'bp' || state.economySaving) return;
        syncEconomyInputsToState();
        state.economySaving = true;
        renderMainCanvas();
        const payloadCfg = state.economyConfig;
        saveStoredEconomyConfig(payloadCfg);

        fetchJsonQuick(
          '/api/oasis/economy_config',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: 'hrbp', config: payloadCfg })
          },
          8000
        ).then(function (res) {
          if (res && res.ok && res.config) {
            state.economyConfig = res.config;
            saveStoredEconomyConfig(res.config);
          }
          state.economySaving = false;
          renderMainCanvas();
          showToast('💾 星光经济与兑换配置已保存并同步全服！');
        }).catch(function () {
          state.economySaving = false;
          renderMainCanvas();
          showToast('💾 星光配置已保存在本地工作台');
        });
        return;
      }

      // v32.0 MVP Redemption Codes Ledger Actions (BP-only)
      if (action === 'redeem-refresh-codes') {
        if (state.role !== 'bp') return;
        loadRedemptionCodes(true);
        return;
      }

      if (action === 'redeem-verify-code') {
        if (state.role !== 'bp') return;
        const code = String(btn.getAttribute('data-code') || '').trim();
        if (!code || state.redemptionVerifyingCode) return;
        state.redemptionVerifyingCode = code;
        renderMainCanvas();
        fetchJsonQuick(
          '/api/oasis/admin/redemption_codes/verify',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: 'hrbp', code: code })
          },
          8000
        ).then(function (res) {
          state.redemptionVerifyingCode = '';
          if (res && res.ok && res.record) {
            state.redemptionCodes = (state.redemptionCodes || []).map(function (c) {
              return c.code === res.record.code ? res.record : c;
            });
            state.redemptionStats = {
              totalCount: state.redemptionCodes.length,
              issuedCount: state.redemptionCodes.filter(function (c) { return c.status === 'issued'; }).length,
              claimedCount: state.redemptionCodes.filter(function (c) { return c.status === 'claimed'; }).length
            };
            showToast(res.message || ('✅ 兑换码 ' + code + ' 核销成功！'));
          } else {
            showToast('⚠️ 核销失败，请重试', true);
          }
          renderMainCanvas();
        }).catch(function () {
          state.redemptionVerifyingCode = '';
          renderMainCanvas();
          showToast('⚠️ 核销请求失败，请检查服务端连接', true);
        });
        return;
      }

      // -------------------------------------------------------------------
      // v30.0 BP Operations Data Agent & Digital Employee Actions
      // -------------------------------------------------------------------
      if (action === 'ops-set-freq') {
        const freq = btn.getAttribute('data-freq') === 'monthly' ? 'monthly' : 'weekly';
        if (state.opsAgentData && state.opsAgentData.schedule) {
          state.opsAgentData.schedule.frequency = freq;
          state.opsAgentData.schedule.dayLabel = freq === 'weekly' ? '每周五' : '每月最后工作日';
          renderMainCanvas();
        }
        return;
      }

      if (action === 'ops-toggle-preview') {
        state.opsReportPreviewOpen = !state.opsReportPreviewOpen;
        renderMainCanvas();
        return;
      }

      if (action === 'ops-copy-preview') {
        const txt = (state.opsAgentData && state.opsAgentData.reportPreview) || '';
        if (txt && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () {
            showToast('📋 推送简报正文已复制到剪贴板');
          }).catch(function () {
            showToast('📋 已选中简报内容，可手动复制');
          });
        } else {
          showToast('📋 简报预览已展开，可直接复制发送');
        }
        return;
      }

      if (action === 'ops-save-schedule') {
        if (state.role !== 'bp' || state.opsScheduleSaving) return;
        syncOpsScheduleInputsToState();
        const sch = (state.opsAgentData && state.opsAgentData.schedule) || {};
        if (sch.webhookUrl && !/^https?:\/\//i.test(sch.webhookUrl)) {
          showToast('⚠️ 群机器人 Webhook URL 须以 http:// 或 https:// 开头', true);
          return;
        }
        state.opsScheduleSaving = true;
        renderMainCanvas();
        saveStoredOpsAgentFallback(sch, state.opsAgentData.digitalEmployeeInbox || []);

        fetchJsonQuick(
          '/api/oasis/admin/ops_agent/schedule',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              role: 'hrbp',
              action: 'save_schedule',
              enabled: true,
              frequency: sch.frequency || 'weekly',
              sendTime: sch.sendTime || '16:00',
              webhookUrl: sch.webhookUrl || '',
              channelName: sch.channelName || '组织氛围运营工作群'
            })
          },
          8000
        ).then(function (res) {
          if (res && res.ok && res.schedule) {
            state.opsAgentData.schedule = res.schedule;
          }
          state.opsScheduleSaving = false;
          renderMainCanvas();
          showToast('⏰ 运营数据 Agent 定时推送任务已保存');
        }).catch(function () {
          state.opsScheduleSaving = false;
          renderMainCanvas();
          showToast('⏰ 定时推送任务已本地保存');
        });
        return;
      }

      if (action === 'ops-ticket-action') {
        const tId = btn.getAttribute('data-ticket-id') || '';
        const op = btn.getAttribute('data-ticket-op') || 'resolve_ticket';
        if (!tId || !state.opsAgentData) return;
        const nextSt = op === 'resolve_ticket' ? 'resolved' : (op === 'create_task' ? 'task_created' : 'open');
        state.opsAgentData.digitalEmployeeInbox = (state.opsAgentData.digitalEmployeeInbox || []).map(function (t) {
          return t.id === tId ? Object.assign({}, t, { status: nextSt }) : t;
        });
        saveStoredOpsAgentFallback(state.opsAgentData.schedule, state.opsAgentData.digitalEmployeeInbox);
        renderMainCanvas();
        showToast(
          nextSt === 'resolved'
            ? '✅ 数字员工反馈已标记为处理解决'
            : (nextSt === 'task_created' ? '📌 已转为待办跟进任务' : '↩️ 已重新打开该反馈')
        );

        fetchJsonQuick(
          '/api/oasis/admin/ops_agent/schedule',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: 'hrbp', action: op, ticketId: tId })
          },
          8000
        ).catch(function () { /* local updated */ });
      }
    });

    // Live input sync inside Main Canvas (Announcements, Economy Config & Ops Agent)
    const canvasMount = document.getElementById('mainCanvasMount');
    if (canvasMount) {
      canvasMount.addEventListener('input', function (ev) {
        const t = ev.target;
        if (!t) return;
        if (t.id === 'announceTitleInput') { state.announceTitle = t.value; return; }
        if (t.id === 'announceBodyInput') { state.announceBody = t.value; return; }
        if (t.id === 'redemptionSearchInput') {
          state.redemptionSearch = t.value;
          const pos = t.selectionStart;
          renderMainCanvas();
          const reEl = document.getElementById('redemptionSearchInput');
          if (reEl) {
            reEl.focus();
            if (typeof pos === 'number') {
              try { reEl.setSelectionRange(pos, pos); } catch (_e) { /* noop */ }
            }
          }
          return;
        }
        if (t.id === 'opsChannelInput' || t.id === 'opsTimeInput' || t.id === 'opsWebhookInput') {
          syncOpsScheduleInputsToState();
          return;
        }
        if (t.id === 'ecoExRate' || t.id === 'ecoSingleCost' || t.id === 'ecoTenCost' || t.id === 'ecoPityMax' || t.hasAttribute('data-eco-prize-idx')) {
          syncEconomyInputsToState();
        }
      });
      canvasMount.addEventListener('change', function (ev) {
        const t = ev.target;
        if (!t) return;
        if (t.id === 'ecoExRate' || t.id === 'ecoSingleCost' || t.id === 'ecoTenCost' || t.id === 'ecoPityMax' || t.hasAttribute('data-eco-prize-idx')) {
          syncEconomyInputsToState();
          if (state.activeNav === 'bp_economy') renderMainCanvas();
        }
      });
      canvasMount.addEventListener('mouseover', function (ev) {
        if (state.data && state.data.isFogLocked) return;
        const hit = ev.target && ev.target.closest ? ev.target.closest('.trend-point-hit[data-trend-idx]') : null;
        if (!hit) return;
        const idx = Number(hit.getAttribute('data-trend-idx'));
        const bodyEl = document.getElementById('bpTrendInspectorBody');
        const gran = state.trendsGranularity === 'week' ? 'week' : 'month';
        const effScope = getEffectiveScopeId();
        const td = _trendsScopeMatches(state.trendsData, effScope, gran)
          ? state.trendsData
          : buildFallbackTrends(gran, effScope);
        if (!td || td.fogMasked) return;
        const pt = Array.isArray(td.series) ? td.series[idx] : null;
        if (!bodyEl || !pt) return;
        bodyEl.innerHTML =
          '<div style="font-size:0.86rem;font-weight:800;color:#0f172a;margin-bottom:5px;">' +
            '🔎 当期详情检视 · ' + esc(pt.period || '') +
          '</div>' +
          '<div class="badge-row" style="margin-bottom:6px;">' +
            '<span class="pill pill-green">风气 ' + fmtNum(pt.ethos, 1) + '</span>' +
            '<span class="pill pill-amber">士气 ' + fmtNum(pt.morale, 1) + '</span>' +
            '<span class="pill pill-blue">信心 ' + fmtNum(pt.confidence, 1) + '</span>' +
            '<span class="pill pill-slate">匿名心声 ' + clampNum(pt.totalVoices, 0, 99999, 0) + ' 条</span>' +
            '<span class="pill pill-green">回应率 ' + fmtNum(pt.responseRate, 1) + '%</span>' +
          '</div>' +
          '<div style="font-size:0.82rem;color:#334155;">' + esc(pt.highlight || '组织氛围总体平稳向好。') + '</div>';
      });
    }
  }

  function reapplyTriageToCurrentData() {
    if (!state.data) return;
    const base = Object.assign({}, state.data);
    if (Array.isArray(base.dismissedPendingItems) && base.dismissedPendingItems.length > 0) {
      base.pendingItems = (base.pendingItems || []).concat(base.dismissedPendingItems);
      base.dismissedPendingItems = [];
    }
    if (Array.isArray(base.dismissedIssues) && base.dismissedIssues.length > 0) {
      base.clusteredIssues = (base.clusteredIssues || []).concat(base.dismissedIssues);
      base.dismissedIssues = [];
    }
    state.data = mergeLocalRepliesIntoData(base);
  }

  function syncEconomyInputsToState() {
    const cfg = state.economyConfig || buildDefaultEconomyConfigClient();
    const exEl = document.getElementById('ecoExRate');
    const sEl = document.getElementById('ecoSingleCost');
    const tEl = document.getElementById('ecoTenCost');
    const pEl = document.getElementById('ecoPityMax');
    if (exEl) cfg.exchangeRate = clampNum(exEl.value, 1, 1000, cfg.exchangeRate || 10);
    cfg.gacha = cfg.gacha || {};
    if (sEl) cfg.gacha.singleCost = clampNum(sEl.value, 1, 10000, cfg.gacha.singleCost || 50);
    if (tEl) cfg.gacha.tenCost = clampNum(tEl.value, 1, 100000, cfg.gacha.tenCost || 450);
    if (pEl) cfg.gacha.pityMax = clampNum(pEl.value, 1, 500, cfg.gacha.pityMax || 80);
    document.querySelectorAll('[data-eco-prize-idx]').forEach(function (el) {
      const idx = Number(el.getAttribute('data-eco-prize-idx'));
      const field = el.getAttribute('data-eco-field');
      if (!Array.isArray(cfg.prizes) || !cfg.prizes[idx] || !field) return;
      if (field === 'enabled') {
        cfg.prizes[idx].enabled = Boolean(el.checked);
      } else if (field === 'starlightPrice') {
        cfg.prizes[idx].starlightPrice = clampNum(el.value, 0, 100000, 0);
        cfg.prizes[idx].rmbRef = Math.round((cfg.prizes[idx].starlightPrice / Math.max(1, cfg.exchangeRate)) * 10) / 10;
      } else if (field === 'quarterlyStock') {
        cfg.prizes[idx].quarterlyStock = clampNum(el.value, 0, 100000, 0);
      } else if (field === 'name') {
        cfg.prizes[idx].name = String(el.value || '');
      }
    });
    state.economyConfig = cfg;
  }

  function syncOpsScheduleInputsToState() {
    if (!state.opsAgentData) state.opsAgentData = buildFallbackOpsAgentData();
    const sch = state.opsAgentData.schedule || {};
    const chEl = document.getElementById('opsChannelInput');
    const tmEl = document.getElementById('opsTimeInput');
    const whEl = document.getElementById('opsWebhookInput');
    if (chEl) sch.channelName = String(chEl.value || '').trim();
    if (tmEl) sch.sendTime = String(tmEl.value || '16:00').trim();
    if (whEl) sch.webhookUrl = String(whEl.value || '').trim();
    state.opsAgentData.schedule = sch;
  }

  // -------------------------------------------------------------------------
  // 12. Bootstrap (Password Auth Gate Verification + Async Live Sync)
  // -------------------------------------------------------------------------
  async function verifyAndRestoreAuthSession(targetRole) {
    const rec = state.authSessions && state.authSessions[targetRole];
    if (!rec || !rec.token) return false;
    try {
      const qs = new URLSearchParams({
        token: rec.token,
        role: toBackendAuthRole(targetRole)
      });
      const res = await fetchJsonQuick('/api/oasis/admin/auth/verify?' + qs.toString(), { method: 'GET' }, 3000);
      if (res && res.ok && res.valid) {
        return true;
      }
      delete state.authSessions[targetRole];
      saveAuthSessionStore(Object.keys(state.authSessions)[0] || '', state.authSessions);
      return false;
    } catch (err) {
      const status = err && Number(err.status || 0);
      if ((!status || status === 404 || status === 405) && String(rec.token || '').startsWith('static_')) {
        return true;
      }
      return false;
    }
  }

  async function init() {
    let requestedRole = '';
    try {
      const params = new URLSearchParams(window.location.search || '');
      const rRaw = params.get('role');
      if (rRaw) {
        requestedRole = normalizeUiAuthRole(rRaw);
      }

      const dRaw = params.get('deptId') || params.get('scope');
      if (dRaw) {
        const dNorm = normalizeDeptIdClient(dRaw);
        state.scopeId = dNorm;
        if (requestedRole === 'dept_lead' && getCatalogDepartments().some(function (x) { return x.id === dNorm; })) {
          state.lockedLeadDeptId = dNorm;
        }
      }
      const nav = params.get('nav');
      if (nav) state.activeNav = nav;
      const sub = params.get('sub');
      if (sub) state.bpSubTab = sub;
    } catch (_e) { /* noop */ }

    const storedAuth = loadAuthSessionStore();
    state.authSessions = storedAuth.sessions || {};

    let candidateRole = requestedRole || storedAuth.activeRole || 'director';
    if (!requestedRole && !isRoleUnlockedInSession(candidateRole)) {
      const anyUnlocked = Object.keys(state.authSessions).find(function (k) { return isRoleUnlockedInSession(k); });
      if (anyUnlocked) candidateRole = anyUnlocked;
    }
    state.authGateSelectedRole = candidateRole;
    state.role = candidateRole;
    state.whoamiChecking = true;

    bindEvents();
    renderAuthGate();

    // 1. Person-Based Admin Auto-Isolation Check (`GET /api/oasis/admin/whoami`)
    let whoami = null;
    try {
      whoami = await fetchJsonQuick('/api/oasis/admin/whoami', { method: 'GET' }, 3000);
    } catch (_whoamiErr) {
      whoami = null;
    }
    state.whoamiChecking = false;

    if (whoami && whoami.personIsolation === true) {
      state.personIsolation = true;
      if (whoami.authorized === true) {
        const isoRole = normalizeUiAuthRole(whoami.role) || 'bp';
        state.personIsolationAuthorized = true;
        state.personIsolationLabel = String(whoami.roleLabel || '');
        state.authUnlocked = true;
        state.authGateOpen = false;
        state.authGateMode = 'initial';
        state.role = isoRole;
        state.authGateSelectedRole = isoRole;
        renderAuthGate();
        state.data = mergeLocalRepliesIntoData(buildScopeSeed(getEffectiveScopeId()));
        renderApp();
        syncData(false);
        loadBpCourtyardGovernance(true);
        if (state.activeNav === 'bp_economy' && state.role === 'bp') {
          loadRedemptionCodes(false);
        }
        return;
      }
      state.personIsolationAuthorized = false;
      state.authUnlocked = false;
      state.authGateOpen = true;
      state.authGateMode = 'initial';
      renderAuthGate();
      return;
    }

    state.personIsolation = false;
    state.personIsolationAuthorized = false;

    if (isRoleUnlockedInSession(candidateRole)) {
      const valid = await verifyAndRestoreAuthSession(candidateRole);
      if (valid) {
        state.authUnlocked = true;
        state.authGateOpen = false;
        state.authGateMode = 'initial';
        if (state.role === 'dept_lead' && state.scopeId && state.scopeId !== 'all_bu' && getCatalogDepartments().some(function (x) { return x.id === state.scopeId; })) {
          state.lockedLeadDeptId = state.scopeId;
        }
        state.data = mergeLocalRepliesIntoData(buildScopeSeed(getEffectiveScopeId()));
        renderApp();
        syncData(false);
        return;
      }
    }

    // Strictly locked until user authenticates with role password
    state.authUnlocked = false;
    state.authGateOpen = true;
    state.authGateMode = 'initial';
    state.authGateSelectedRole = candidateRole;
    renderAuthGate();
    setTimeout(function () {
      const inp = document.getElementById('adminPasswordInput');
      if (inp) inp.focus();
    }, 30);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
