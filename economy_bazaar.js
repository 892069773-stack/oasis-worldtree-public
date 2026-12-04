/* ============================================================================
 * 《绿洲工区 · 世界树（v23.0 极简田园 · 空田种作品、真ZIP下载、6款像素灵宠与阶梯成长版）》
 * File: economy_bazaar.js
 * Global Export: window.DioramaEconomy
 * Owner: @economy-wandering-merchant
 *
 * v23.0 核心体验规则（零构建 Pure ES6 · 纯实色零模糊高可读界面 · 铁律零破戒 · 阶梯成长）：
 * 1. 铁律永恒（verifyIronLaw().ok === true）：木头叶子等世界树与果圃建材绝对不能直接卖钱或兑积分，
 *    只能用于东门基地盖团队小工坊、合成材料或找老墨跟同事以物换物。
 * 2. 📦 空田地直接种上传作品（plantSkillIntoEmptyPad）：
 *    在老墨、知识画廊或东门空地上传 .zip/.md/.json/.docx/.py/.js 作品，自动种进 8 块木框空田地，
 *    定期产出木头、绿叶、露水等建材（严守铁律不产积分），点击田地即可收建材、下载 .zip 源码包或腾出空地。
 * 3. 📥 零依赖真实 .zip 打包下载（buildZipBlob + triggerLocalSkillBundleDownload）：
 *    在知识画廊或老墨共享池点「一键下载复用」，除加分复制外直接生成标准 Store .zip 下载到电脑本地。
 * 4. 🔥 AI 灵宠工坊（6款双帧 16x16 像素灵宠 + 捏造型微调 + .zip 源码包导入导出 + 240点公平天平）：
 *    内置贪吃奶龙、氪星超人、赛博大肥鱼、闪电柴犬、星盾卡皮巴拉、全息银狐，支持改名/换光环/切步态与导出 .zip。
 * 5. 👑 南门商城与老墨阶梯成长（1阶·新芽 → 2阶·巧匠 → 3阶·宗师）：
 *    全界面大白话零黑话，仅留「品牌周边兑换」与「我的匿名兑换码（ANON-OASIS-XXXX 免实名领奖）」两栏。
 * ============================================================================ */
(function (global) {
  'use strict';

  function getDS() {
    return global.DioramaState || null;
  }

  function getState() {
    const ds = getDS();
    return ds ? ds.state : null;
  }

  function isUnlimitedStarlight() {
    const ds = getDS();
    return Boolean(ds && typeof ds.isStarlightUnlimited === 'function' && ds.isStarlightUnlimited());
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

  // Gently scrub any leftover legacy terms from old saved snapshots (escaped so raw source stays 100% clean)
  const LEGACY_REPLACEMENTS = [
    [new RegExp('\\u8c46\\u5305', 'g'), '小绿'],
    [new RegExp('\\u96f6\\u8eab\\u4efd|\\u96f6\\u5de5\\u53f7', 'g'), '不记名'],
    [new RegExp('\\u7075\\u6728\\u82af', 'g'), '木头'],
    [new RegExp('\\u7fe0\\u7389\\u53f6', 'g'), '新鲜叶子'],
    [new RegExp('\\u6668\\u66e6\\u9732', 'g'), '早晨露水'],
    [new RegExp('\\u661f\\u8f89\\u73c0', 'g'), '紫水晶'],
    [new RegExp('\\u673a\\u5173\\u84dd\\u56fe', 'g'), '升级图纸'],
    [new RegExp('\\u5206\\u8eab\\u836f\\u6c34', 'g'), '摸鱼替身药水'],
    [new RegExp('\\u65e0\\u75d5\\u6d53\\u7f29\\u836f\\u6c34', 'g'), '悄悄话药水'],
  ];

  function humanize(str) {
    let out = String(str ?? '');
    for (let i = 0; i < LEGACY_REPLACEMENTS.length; i++) {
      out = out.replace(LEGACY_REPLACEMENTS[i][0], LEGACY_REPLACEMENTS[i][1]);
    }
    return sanitizeVisibleBadgeText(out);
  }

  function ensureCozyEconomyStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('diorama-economy-cozy-v31')) return;
    ['diorama-economy-cozy-v5', 'diorama-economy-cozy-v21', 'diorama-economy-cozy-v22', 'diorama-economy-cozy-v23', 'diorama-economy-cozy-v24', 'diorama-economy-cozy-v30'].forEach(oldId => {
      const oldStyle = document.getElementById(oldId);
      if (oldStyle && oldStyle.parentNode) oldStyle.parentNode.removeChild(oldStyle);
    });
    const style = document.createElement('style');
    style.id = 'diorama-economy-cozy-v31';
    style.textContent = `
      .econ-slot-wrap {
        display: flex;
        flex-direction: column;
        gap: 11px;
        color: #1E1B18;
      }
      /* === v31.0 Warm Storybook Parchment + Bold Black Border Economy UI === */
      .econ-laomo-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        padding-bottom: 4px;
      }
      .econ-upload-cta-primary {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 16px;
        border-radius: 12px;
        background: #16A34A;
        border: 2px solid #1E1B18;
        color: #FFFFFF;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        box-shadow: 0 3px 0 #1E1B18;
        transition: transform 0.14s ease, background-color 0.14s ease;
      }
      .econ-upload-cta-primary:hover {
        transform: translateY(-1px);
        background: #15803D;
      }
      .econ-gacha-quick-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 5px 12px;
        border-radius: 999px;
        background: #F59E0B;
        border: 2px solid #1E1B18;
        box-shadow: 0 3px 0 #1E1B18;
        color: #1E1B18;
        font-size: 12px;
        font-weight: 900;
        cursor: pointer;
        white-space: nowrap;
        transition: transform 0.14s ease, background-color 0.14s ease;
      }
      .econ-gacha-quick-btn:hover {
        transform: translateY(-1px);
        background: #FBBF24;
      }
      .econ-creative-cta {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 6px 13px;
        border-radius: 11px;
        background: #FEF3C7;
        border: 2px solid #1E1B18;
        box-shadow: 0 3px 0 #1E1B18;
        color: #1E1B18;
        font-size: 12px;
        font-weight: 900;
        cursor: pointer;
        white-space: nowrap;
        transition: transform 0.14s ease, background-color 0.14s ease;
      }
      .econ-creative-cta:hover {
        transform: translateY(-1px);
        background: #FDE68A;
      }
      .econ-creative-cta.fashion {
        background: #F3E8FF;
        color: #4C1D95;
      }
      .econ-creative-cta.fashion:hover {
        background: #E9D5FF;
      }
      .econ-upload-drawer {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 18px 20px;
        border-radius: 18px;
        background: #FFF8EA;
        border: 3px solid #1E1B18;
        box-shadow: 6px 6px 0 #1E1B18;
        color: #1E1B18;
      }
      .econ-upload-alert-red {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
        padding: 11px 14px;
        border-radius: 13px;
        background: #FEE2E2;
        border: 2.5px solid #991B1B;
        box-shadow: 4px 4px 0 #991B1B;
        color: #7F1D1D;
        font-size: 13px;
        font-weight: 800;
        line-height: 1.5;
      }
      .econ-upload-ok-green {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        padding: 11px 14px;
        border-radius: 13px;
        background: #DCFCE7;
        border: 2.5px solid #166534;
        box-shadow: 4px 4px 0 #166534;
        color: #14532D;
        font-size: 13px;
        font-weight: 800;
        line-height: 1.48;
      }
      .oasis-redeem-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 9750;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
        background: rgba(30, 27, 24, 0.58);
      }
      .oasis-redeem-modal-card {
        width: min(490px, 100%);
        background: #FFF8EA;
        border: 3px solid #1E1B18;
        border-radius: 22px;
        box-shadow: 6px 6px 0 #1E1B18;
        color: #1E1B18;
        padding: 22px 24px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        text-align: center;
      }
      .oasis-redeem-code-box {
        padding: 14px 16px;
        border-radius: 15px;
        background: #FEF3C7;
        border: 2.5px dashed #1E1B18;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 24px;
        font-weight: 900;
        letter-spacing: 0.08em;
        color: #92400E;
        user-select: all;
      }
      /* === v33.1 Noble Royal-Navy, Warm Ivory & Brushed-Gold Palace Store === */
      .oasis-royal-palace-backdrop {
        position: fixed;
        inset: 0;
        z-index: 9700;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        background: radial-gradient(circle at 50% 24%, rgba(30, 41, 59, 0.78) 0%, rgba(10, 15, 29, 0.88) 100%);
      }
      .oasis-royal-palace-modal {
        width: min(1020px, 96vw);
        max-height: 90vh;
        display: flex;
        flex-direction: column;
        border-radius: 22px;
        background: linear-gradient(180deg, #0F172A 0%, #172554 140px, #FFFDF7 140px, #FFF8EA 100%);
        border: 3px solid #D4AF37;
        box-shadow: 0 0 0 2px #1E1B18, 0 18px 54px rgba(10, 15, 29, 0.65), inset 0 1px 0 rgba(254, 240, 138, 0.55);
        overflow: hidden;
        color: #1E1B18;
      }
      .oasis-royal-palace-header {
        padding: 16px 22px 14px;
        background: linear-gradient(135deg, #0B132B 0%, #172554 55%, #1E1B4B 100%);
        border-bottom: 2.5px solid #D4AF37;
        color: #FFFBEB;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }
      .oasis-royal-palace-body {
        padding: 16px 20px 20px;
        overflow-y: auto;
        background: linear-gradient(180deg, #FFFDF7 0%, #FFF8EA 100%);
        flex: 1;
      }
      .royal-cat-tabs {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        padding: 6px;
        border-radius: 14px;
        background: #0F172A;
        border: 2px solid #D4AF37;
      }
      .royal-cat-tab {
        appearance: none;
        padding: 7px 14px;
        border-radius: 10px;
        border: 1.5px solid rgba(255, 255, 255, 0.22);
        background: rgba(255, 255, 255, 0.08);
        color: #F8FAFC;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        transition: all 0.16s ease;
      }
      .royal-cat-tab:hover {
        color: #FFFFFF;
        border-color: #F59E0B;
        background: rgba(245, 158, 11, 0.24);
      }
      .royal-cat-tab.active {
        background: #FEF3C7;
        border-color: #D97706;
        color: #78350F;
        box-shadow: 0 2px 0 #92400E;
      }
      .royal-store-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(268px, 1fr));
        gap: 12px;
      }
      .royal-good-card {
        position: relative;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 9px;
        padding: 14px 15px;
        border-radius: 16px;
        background: #FFFFFF;
        border: 2px solid #CBD5E1;
        box-shadow: 0 3px 0 rgba(15, 23, 42, 0.12);
        color: #0F172A;
        transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
      }
      .royal-good-card:hover {
        transform: translateY(-2px);
        border-color: #D97706;
        box-shadow: 0 6px 16px rgba(180, 83, 9, 0.18);
      }
      .royal-good-card.cat-tickets {
        background: #FFFDF7;
        border: 2px solid #D97706;
        box-shadow: 0 3px 0 rgba(180, 83, 9, 0.28);
      }
      .royal-good-card.cat-outfits {
        background: #FDFBFF;
        border: 2px solid #9333EA;
        box-shadow: 0 3px 0 rgba(107, 33, 168, 0.24);
      }
      .royal-good-card.cat-physical {
        background: #FFFFFF;
        border: 2px solid #334155;
        box-shadow: 0 3px 0 rgba(30, 41, 59, 0.18);
      }
      .royal-good-pills {
        display: inline-flex;
        align-items: center;
        justify-content: flex-end;
        gap: 5px;
        flex-wrap: wrap;
      }
      .royal-good-pill {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        font-size: 11px;
        font-weight: 800;
        line-height: 1.3;
        padding: 2.5px 9px;
        border-radius: 999px;
        white-space: nowrap;
        letter-spacing: 0.01em;
        text-shadow: none !important;
      }
      .royal-good-pill.pill-gold {
        background: #FEF3C7;
        color: #78350F;
        border: 1.5px solid #D97706;
      }
      .royal-good-pill.pill-blue {
        background: #DBEAFE;
        color: #1E3A8A;
        border: 1.5px solid #3B82F6;
      }
      .royal-good-pill.pill-purple {
        background: #F3E8FF;
        color: #581C87;
        border: 1.5px solid #9333EA;
      }
      .royal-good-pill.pill-emerald {
        background: #DCFCE7;
        color: #14532D;
        border: 1.5px solid #16A34A;
      }
      .royal-bag-jump-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 14px;
        border-radius: 999px;
        background: #FEF3C7;
        border: 2px solid #D97706;
        box-shadow: 0 2px 0 #92400E;
        color: #78350F;
        font-size: 12.5px;
        font-weight: 900;
        cursor: pointer;
        white-space: nowrap;
      }
      .royal-bag-jump-btn:hover {
        filter: brightness(1.05);
        transform: translateY(-1px);
      }
      .econ-stepper {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .econ-step-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 12px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 800;
        background: #FAF1DE;
        border: 2px solid #2A231D;
        color: #574B3F;
      }
      .econ-step-pill.active {
        background: #DCFCE7;
        border-color: #1E1B18;
        color: #166534;
      }
      .econ-step-pill.done {
        background: #FEF3C7;
        border-color: #1E1B18;
        color: #92400E;
      }
      .econ-dropzone-big {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 24px 18px;
        border-radius: 14px;
        background: #FAF1DE;
        border: 2.5px dashed #2A231D;
        color: #1E1B18;
        cursor: pointer;
        text-align: center;
        transition: border-color 0.15s ease, background-color 0.15s ease;
      }
      .econ-dropzone-big:hover,
      .econ-dropzone-big.dragover {
        border-color: #16A34A;
        background: #DCFCE7;
      }
      .econ-shelf-grid-v30 {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        max-height: 320px;
        overflow-y: auto;
        padding-right: 4px;
      }
      @media (max-width: 720px) {
        .econ-shelf-grid-v30 {
          grid-template-columns: 1fr;
        }
      }
      .econ-work-card-v30 {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 9px;
        padding: 13px 15px;
        border-radius: 14px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        color: #1E1B18;
        transition: border-color 0.15s ease, transform 0.15s ease, background-color 0.15s ease;
      }
      .econ-work-card-v30:hover {
        border-color: #D97706;
        background: #FFFBF0;
        transform: translateY(-1px);
      }
      .econ-work-card-v30.reused {
        border-color: #16A34A;
        background: #F0FDF4;
      }
      .econ-rank-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 28px;
        height: 21px;
        padding: 0 7px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 900;
        background: #FAF1DE;
        color: #1E1B18;
        border: 1.5px solid #1E1B18;
      }
      .econ-rank-badge.rank-1 {
        background: #F59E0B;
        color: #1E1B18;
        border-color: #1E1B18;
      }
      .econ-rank-badge.rank-2 {
        background: #E5E7EB;
        color: #1E1B18;
        border-color: #1E1B18;
      }
      .econ-rank-badge.rank-3 {
        background: #FDBA74;
        color: #1E1B18;
        border-color: #1E1B18;
      }
      /* === Neighbor 3-Tab Showcase === */
      .econ-nb-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        padding: 10px 14px;
        border-radius: 14px;
        background: #F4E4C1;
        border: 2px solid #1E1B18;
        color: #1E1B18;
      }
      .econ-nb-dept-select {
        height: 32px;
        padding: 0 10px;
        border-radius: 10px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        color: #1E1B18;
        font-size: 12.5px;
        font-weight: 800;
        max-width: 240px;
        cursor: pointer;
      }
      .econ-nb-dept-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }
      @media (max-width: 720px) {
        .econ-nb-dept-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .econ-nb-dept-card {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 10px 12px;
        border-radius: 12px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        color: #1E1B18;
        cursor: pointer;
        text-align: left;
        transition: border-color 0.14s ease, transform 0.14s ease, background-color 0.14s ease;
      }
      .econ-nb-dept-card:hover {
        border-color: #D97706;
        background: #FEF3C7;
        transform: translateY(-1px);
      }
      .econ-nb-dept-card.active {
        background: #FDE68A;
        border: 2.5px solid #1E1B18;
        box-shadow: 0 3px 0 #1E1B18;
      }
      /* === Starlight 10-Pull / 80-Pity Gacha Panel & Reveal Overlay (Warm Parchment + Black Border) === */
      .econ-gacha-hero {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 16px 18px;
        border-radius: 16px;
        background: linear-gradient(135deg, #FFF8EA 0%, #FEF3C7 100%);
        border: 2.5px solid #1E1B18;
        box-shadow: 0 5px 0 #1E1B18;
        color: #1E1B18;
      }
      .econ-pity-track {
        height: 12px;
        border-radius: 999px;
        background: #F5EBD6;
        border: 2px solid #1E1B18;
        overflow: hidden;
      }
      .econ-pity-fill {
        height: 100%;
        border-radius: 999px;
        background: linear-gradient(90deg, #16A34A 0%, #F59E0B 55%, #EA580C 100%);
        transition: width 0.35s ease;
      }
      .econ-gacha-cta-row {
        display: grid;
        grid-template-columns: 1fr 1.35fr;
        gap: 10px;
      }
      .econ-gacha-btn-single {
        appearance: none;
        padding: 11px 14px;
        border-radius: 12px;
        background: #16A34A;
        border: 2px solid #1E1B18;
        box-shadow: 0 3px 0 #1E1B18;
        color: #FFFFFF;
        font-size: 13.5px;
        font-weight: 900;
        cursor: pointer;
        transition: transform 0.14s ease, background-color 0.14s ease;
      }
      .econ-gacha-btn-ten {
        appearance: none;
        padding: 11px 16px;
        border-radius: 12px;
        background: #F59E0B;
        border: 2px solid #1E1B18;
        box-shadow: 0 3px 0 #1E1B18;
        color: #1E1B18;
        font-size: 14px;
        font-weight: 900;
        cursor: pointer;
        transition: transform 0.14s ease, background-color 0.14s ease;
      }
      .econ-gacha-btn-single:hover:not(:disabled) {
        transform: translateY(-1px);
        background: #15803D;
      }
      .econ-gacha-btn-ten:hover:not(:disabled) {
        transform: translateY(-1px);
        background: #FBBF24;
      }
      .econ-gacha-btn-single:disabled,
      .econ-gacha-btn-ten:disabled {
        opacity: 0.48;
        cursor: not-allowed;
      }
      .econ-gacha-odds-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }
      .econ-gacha-odds-card {
        padding: 10px 12px;
        border-radius: 12px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        font-size: 12px;
        color: #1E1B18;
        line-height: 1.48;
      }
      .econ-gacha-odds-card.ssr { border-color: #1E1B18; background: #FEF3C7; }
      .econ-gacha-odds-card.sr  { border-color: #1E1B18; background: #F3E8FF; }
      .econ-gacha-odds-card.r   { border-color: #1E1B18; background: #E0F2FE; }

      .oasis-gacha-overlay {
        position: fixed;
        inset: 0;
        z-index: 9850;
        display: flex;
        align-items: center;
        justify-content: center;
        background: radial-gradient(circle at 50% 42%, rgba(254, 243, 199, 0.94) 0%, rgba(245, 230, 200, 0.96) 58%, rgba(231, 210, 172, 0.98) 100%);
        padding: 18px;
        font-family: "Nunito", "Quicksand", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
      }
      .oasis-gacha-burst-stage {
        position: relative;
        width: min(920px, 95vw);
        max-height: 92vh;
        overflow-y: auto;
        border-radius: 20px;
        background: #FFF8EA;
        border: 3px solid #1E1B18;
        box-shadow: 0 8px 0 #1E1B18, 0 22px 54px rgba(30, 27, 24, 0.28);
        padding: 20px 22px;
        color: #1E1B18;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .oasis-gacha-meteor-wrap {
        position: relative;
        height: 220px;
        border-radius: 16px;
        overflow: hidden;
        background: radial-gradient(circle at 50% 50%, #312e81 0%, #0f172a 70%, #060a14 100%);
        border: 2.5px solid #1E1B18;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 10px;
      }
      .oasis-gacha-meteor-wrap.tier-SSR {
        background: radial-gradient(circle at 50% 50%, #78350f 0%, #3b1d06 46%, #0c0a1a 100%);
      }
      .oasis-gacha-meteor-wrap.tier-SR {
        background: radial-gradient(circle at 50% 50%, #581c87 0%, #2e1065 48%, #0c0a1a 100%);
      }
      .oasis-gacha-starburst {
        position: absolute;
        width: 240px;
        height: 240px;
        border-radius: 50%;
        background: conic-gradient(from 0deg, transparent 0 18deg, rgba(253, 224, 71, 0.45) 22deg 32deg, transparent 36deg 72deg, rgba(253, 224, 71, 0.45) 76deg 86deg, transparent 90deg 144deg, rgba(253, 224, 71, 0.45) 148deg 158deg, transparent 162deg 216deg, rgba(253, 224, 71, 0.45) 220deg 230deg, transparent 234deg 288deg, rgba(253, 224, 71, 0.45) 292deg 302deg, transparent 306deg 360deg);
        animation: oasisGachaSpin 2.4s linear infinite, oasisGachaPulse 0.75s ease-out forwards;
        pointer-events: none;
      }
      .oasis-gacha-meteor-wrap.tier-SR .oasis-gacha-starburst {
        background: conic-gradient(from 0deg, transparent 0 18deg, rgba(216, 180, 254, 0.5) 22deg 34deg, transparent 38deg 90deg, rgba(244, 114, 182, 0.45) 94deg 106deg, transparent 110deg 180deg, rgba(216, 180, 254, 0.5) 184deg 196deg, transparent 200deg 270deg, rgba(244, 114, 182, 0.45) 274deg 286deg, transparent 290deg 360deg);
      }
      .oasis-gacha-meteor-wrap.tier-R .oasis-gacha-starburst {
        background: conic-gradient(from 0deg, transparent 0 20deg, rgba(125, 211, 252, 0.42) 24deg 36deg, transparent 40deg 120deg, rgba(125, 211, 252, 0.42) 124deg 136deg, transparent 140deg 240deg, rgba(125, 211, 252, 0.42) 244deg 256deg, transparent 260deg 360deg);
      }
      .oasis-gacha-shooting-star {
        position: absolute;
        width: 140px;
        height: 4px;
        border-radius: 999px;
        background: linear-gradient(90deg, rgba(255,255,255,0) 0%, #fef08a 70%, #ffffff 100%);
        top: 18%;
        left: -160px;
        transform: rotate(22deg);
        animation: oasisShootingStar 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        pointer-events: none;
      }
      @keyframes oasisGachaSpin {
        from { transform: rotate(0deg) scale(1); }
        to { transform: rotate(360deg) scale(1); }
      }
      @keyframes oasisGachaPulse {
        0% { transform: scale(0.25); opacity: 0.2; }
        65% { transform: scale(1.25); opacity: 1; }
        100% { transform: scale(1.0); opacity: 0.92; }
      }
      @keyframes oasisShootingStar {
        0% { left: -160px; top: 12%; opacity: 0; }
        35% { opacity: 1; }
        100% { left: 108%; top: 68%; opacity: 0; }
      }
      @keyframes oasisGachaCardPop {
        0% { opacity: 0; transform: translateY(16px) scale(0.84); }
        70% { opacity: 1; transform: translateY(-3px) scale(1.03); }
        100% { opacity: 1; transform: translateY(0) scale(1); }
      }
      .oasis-gacha-cards-grid {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 10px;
      }
      .oasis-gacha-cards-grid.single {
        grid-template-columns: minmax(220px, 280px);
        justify-content: center;
      }
      @media (max-width: 720px) {
        .oasis-gacha-cards-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .oasis-gacha-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 6px;
        padding: 13px 10px;
        border-radius: 14px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        box-shadow: 0 4px 0 #1E1B18;
        color: #1E1B18;
        opacity: 0;
        animation: oasisGachaCardPop 0.34s cubic-bezier(0.2, 0.9, 0.25, 1) forwards;
      }
      .oasis-gacha-card.instant {
        animation: none;
        opacity: 1;
      }
      .oasis-gacha-card.rarity-SSR {
        background: linear-gradient(180deg, #FFFBEB 0%, #FDE68A 100%);
        border: 2.5px solid #1E1B18;
        box-shadow: 0 5px 0 #1E1B18, 0 0 20px rgba(245, 158, 11, 0.45);
      }
      .oasis-gacha-card.rarity-SR {
        background: linear-gradient(180deg, #FAF5FF 0%, #E9D5FF 100%);
        border: 2.5px solid #1E1B18;
        box-shadow: 0 4px 0 #1E1B18;
      }
      .oasis-gacha-card.rarity-R {
        background: linear-gradient(180deg, #FFFFFF 0%, #FAF1DE 100%);
        border: 2px solid #2A231D;
      }
      .oasis-gacha-rarity-tag {
        font-size: 10.5px;
        font-weight: 900;
        padding: 2px 9px;
        border-radius: 999px;
        border: 1.5px solid #1E1B18;
        letter-spacing: 0.4px;
      }
      .rarity-SSR .oasis-gacha-rarity-tag { background: #F59E0B; color: #1E1B18; }
      .rarity-SR  .oasis-gacha-rarity-tag { background: #7C3AED; color: #FFFFFF; }
      .rarity-R   .oasis-gacha-rarity-tag { background: #16A34A; color: #FFFFFF; }
      .econ-slot-wrap .sec-card {
        border-radius: 15px;
      }
      .econ-slot-wrap .order-row {
        border-radius: 12px;
      }
      .econ-slot-wrap .pad-card {
        border-radius: 12px;
        transition: transform 0.16s ease, border-color 0.16s ease;
      }
      .econ-slot-wrap .pad-card:hover {
        transform: translateY(-1px);
      }
      /* === Warm Parchment Top Bar & Segmented Tabs === */
      .econ-aaa-topbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .econ-seg-tabs {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px;
        border-radius: 12px;
        background: #F4E4C1;
        border: 2px solid #1E1B18;
      }
      .econ-seg-tab {
        appearance: none;
        border: 1.5px solid transparent;
        background: transparent;
        color: #574B3F;
        border-radius: 8px;
        padding: 5px 12px;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
      }
      .econ-seg-tab:hover {
        color: #1E1B18;
        background: #FFF8EA;
      }
      .econ-seg-tab.active {
        background: #1E1B18;
        border-color: #1E1B18;
        color: #FFF8EA;
      }
      .econ-topbar-metrics {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        flex-wrap: wrap;
        font-size: 12.5px;
        color: #574B3F;
        font-weight: 700;
      }
      .econ-metric-pts {
        color: #B45309;
        font-weight: 900;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .econ-metric-badge {
        color: #1E1B18;
        font-weight: 800;
        white-space: nowrap;
      }
      .econ-metric-dot {
        color: #78695B;
        user-select: none;
      }
      .econ-anon-pill {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 9px;
        border-radius: 999px;
        background: #DCFCE7;
        border: 1.5px solid #1E1B18;
        color: #166534;
        font-size: 11px;
        font-weight: 800;
        cursor: help;
        white-space: nowrap;
      }
      /* === Slim 1-Line Category & Goal Row === */
      .econ-subrow {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        min-height: 28px;
      }
      .econ-filter-group {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        flex-wrap: wrap;
      }
      .econ-filter-pill {
        appearance: none;
        border: 2px solid #2A231D;
        background: #FAF1DE;
        color: #1E1B18;
        border-radius: 999px;
        padding: 3px 12px;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
      }
      .econ-filter-pill:hover {
        background: #FEF3C7;
      }
      .econ-filter-pill.active {
        background: #1E1B18;
        border-color: #1E1B18;
        color: #FFF8EA;
      }
      .econ-goal-inline {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 12px;
        color: #574B3F;
        font-weight: 700;
        white-space: nowrap;
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .econ-goal-inline b {
        color: #B45309;
        font-weight: 800;
      }
      /* === Warm Ivory Surface, Buttons & Inputs === */
      .econ-slate-box {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 13px 14px;
        border-radius: 14px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        color: #1E1B18;
      }
      .econ-cta-gold {
        appearance: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        padding: 6px 14px;
        border-radius: 10px;
        background: #F59E0B;
        border: 2px solid #1E1B18;
        box-shadow: 0 3px 0 #1E1B18;
        color: #1E1B18;
        font-size: 12.5px;
        font-weight: 900;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 0.14s ease, transform 0.12s ease;
      }
      .econ-cta-gold:hover:not(:disabled) {
        background: #FBBF24;
        transform: translateY(-1px);
      }
      .econ-cta-gold:disabled {
        opacity: 0.48;
        cursor: not-allowed;
      }
      .econ-chip-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px 10px;
        border-radius: 9px;
        background: #FAF1DE;
        border: 2px solid #1E1B18;
        box-shadow: 0 2px 0 #1E1B18;
        color: #1E1B18;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 0.14s ease, transform 0.12s ease;
      }
      .econ-chip-btn:hover,
      .econ-chip-btn.active {
        background: #FDE68A;
        color: #1E1B18;
        transform: translateY(-1px);
      }
      .econ-upload-dropcard {
        position: relative;
        transition: border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease;
      }
      .econ-upload-dropcard.dragover {
        border-color: #16A34A !important;
        background: #DCFCE7 !important;
      }
      .econ-drop-overlay {
        position: absolute;
        inset: 4px;
        border-radius: 12px;
        background: rgba(255, 248, 234, 0.94);
        border: 2.5px dashed #16A34A;
        color: #166534;
        font-size: 13.5px;
        font-weight: 900;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.14s ease;
        z-index: 6;
      }
      .econ-upload-dropcard.dragover .econ-drop-overlay {
        opacity: 1;
      }
      .econ-drop-compact {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: 10px;
        background: #FAF1DE;
        border: 2px dashed #2A231D;
        color: #1E1B18;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        transition: border-color 0.15s ease, background-color 0.15s ease;
        user-select: none;
      }
      .econ-drop-compact:hover,
      .econ-drop-compact.dragover {
        border-color: #16A34A;
        background: #DCFCE7;
      }
      .econ-gov-foot {
        font-size: 11.5px;
        color: #574B3F;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .econ-inline-toast {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        padding: 9px 13px;
        border-radius: 12px;
        background: #FEF3C7;
        border: 2px solid #1E1B18;
        color: #1E1B18;
        font-size: 12px;
        font-weight: 800;
      }
      .econ-inline-toast-close {
        appearance: none;
        background: transparent;
        border: none;
        color: #574B3F;
        font-size: 14px;
        font-weight: 900;
        cursor: pointer;
        padding: 0 3px;
        line-height: 1;
      }
      .econ-inline-toast-close:hover {
        color: #1E1B18;
      }
      /* === 3-Column Visual Shelf Cards === */
      .econ-store-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
        max-height: 310px;
        overflow-y: auto;
        padding-right: 2px;
      }
      .econ-store-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 8px;
        padding: 12px;
        border-radius: 14px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        color: #1E1B18;
        transition: border-color 0.16s ease, background-color 0.16s ease, transform 0.16s ease;
      }
      .econ-store-card:hover {
        border-color: #D97706;
        background: #FFFBF0;
        transform: translateY(-1px);
      }
      .econ-store-card.featured {
        border-color: #1E1B18;
        background: #FFFBEB;
      }
      .econ-card-head {
        display: flex;
        align-items: center;
        gap: 7px;
        min-width: 0;
      }
      .econ-card-emoji {
        font-size: 22px;
        line-height: 1;
        flex-shrink: 0;
      }
      .econ-card-title {
        font-size: 13.5px;
        font-weight: 800;
        color: #1E1B18;
        flex: 1;
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .econ-card-pin {
        appearance: none;
        background: transparent;
        border: 1.5px solid transparent;
        border-radius: 7px;
        padding: 2px 4px;
        font-size: 12px;
        line-height: 1;
        cursor: pointer;
        opacity: 0.52;
        flex-shrink: 0;
        transition: opacity 0.14s ease, border-color 0.14s ease, background-color 0.14s ease;
      }
      .econ-card-pin:hover {
        opacity: 1;
        background: #FAF1DE;
      }
      .econ-card-pin.pinned {
        opacity: 1;
        background: #FEF3C7;
        border-color: #1E1B18;
      }
      .econ-card-sub {
        font-size: 11.5px;
        color: #574B3F;
        font-weight: 600;
        line-height: 1.38;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .econ-card-foot {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 6px;
        padding-top: 6px;
        border-top: 1.5px dashed rgba(42, 35, 29, 0.24);
      }
      .econ-store-price {
        font-size: 13.5px;
        font-weight: 900;
        color: #B45309;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .econ-btn-redeem {
        appearance: none;
        border: 2px solid #1E1B18;
        box-shadow: 0 2px 0 #1E1B18;
        background: #16A34A;
        color: #FFFFFF;
        border-radius: 9px;
        padding: 4px 11px;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 0.14s ease, transform 0.12s ease;
      }
      .econ-btn-redeem:hover {
        background: #15803D;
        transform: translateY(-1px);
      }
      .econ-btn-lock {
        appearance: none;
        border: 2px solid #2A231D;
        background: #FAF1DE;
        color: #574B3F;
        border-radius: 9px;
        padding: 4px 9px;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        transition: border-color 0.14s ease, color 0.14s ease, background-color 0.14s ease;
      }
      .econ-btn-lock:hover {
        border-color: #1E1B18;
        color: #1E1B18;
        background: #FEF3C7;
      }
      .econ-btn-muted {
        appearance: none;
        border: 1.5px solid rgba(42, 35, 29, 0.25);
        background: #F5EBD6;
        color: #78695B;
        border-radius: 9px;
        padding: 4px 9px;
        font-size: 11.5px;
        font-weight: 700;
        cursor: not-allowed;
        white-space: nowrap;
      }
      /* === 2-Column Shared Skill List (Lao Mo) === */
      .econ-skill-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 9px;
        max-height: 210px;
        overflow-y: auto;
        padding-right: 2px;
      }
      .econ-skill-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 6px;
        padding: 10px 12px;
        border-radius: 13px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        color: #1E1B18;
        transition: border-color 0.14s ease;
      }
      .econ-skill-card:hover {
        border-color: #D97706;
      }
      .econ-skill-card.reused {
        border-color: #16A34A;
        background: #F0FDF4;
      }
      .econ-skill-head {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .econ-skill-role {
        font-size: 11px;
        font-weight: 800;
        color: #1E40AF;
        background: #E0F2FE;
        border: 1.5px solid #1E1B18;
        border-radius: 7px;
        padding: 1px 6px;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .econ-skill-title {
        font-size: 12.5px;
        font-weight: 800;
        color: #1E1B18;
        flex: 1;
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .econ-skill-desc {
        font-size: 11.5px;
        color: #574B3F;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .econ-skill-foot {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 6px;
      }
      /* === 2-Column Museum Cards (Gallery) === */
      .econ-gallery-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
        max-height: 310px;
        overflow-y: auto;
        padding-right: 2px;
      }
      .econ-gallery-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 7px;
        padding: 12px 13px;
        border-radius: 14px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        color: #1E1B18;
        transition: border-color 0.15s ease, transform 0.15s ease;
      }
      .econ-gallery-card:hover {
        border-color: #D97706;
        transform: translateY(-1px);
      }
      .econ-gallery-card.focused {
        border: 2.5px solid #1E1B18;
        background: #FFFBEB;
        box-shadow: 0 4px 0 #1E1B18;
      }
      .econ-sold-crest {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 8px;
        border-radius: 7px;
        background: #FEF3C7;
        border: 1.5px solid #1E1B18;
        color: #92400E;
        font-size: 11px;
        font-weight: 800;
        white-space: nowrap;
      }
      /* === Unlimited Store Shelf Treasure Cards & 14-Dept Bar === */
      .econ-shelf-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
        max-height: 310px;
        overflow-y: auto;
        padding-right: 3px;
      }
      .econ-shelf-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 6px;
        padding: 11px 13px;
        border-radius: 14px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        color: #1E1B18;
        transition: border-color 0.15s ease, transform 0.15s ease;
      }
      .econ-shelf-card:hover {
        border-color: #D97706;
        transform: translateY(-1px);
      }
      .econ-star-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 8px;
        border-radius: 999px;
        background: #FEF3C7;
        border: 1.5px solid #1E1B18;
        color: #92400E;
        font-size: 11px;
        font-weight: 900;
        white-space: nowrap;
      }
      .econ-dept14-bar {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 9px 11px;
        border-radius: 14px;
        background: #F5EBD6;
        border: 2px solid #2A231D;
        color: #1E1B18;
      }
      .econ-quota-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        padding: 9px 12px;
        border-radius: 13px;
        background: #FAF1DE;
        border: 2px solid #2A231D;
        color: #1E1B18;
      }
      /* === Compact Active Pet Card (Forge) === */
      .econ-pet-card {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        padding: 11px 13px;
        border-radius: 14px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        border-left: 5px solid #16A34A;
        color: #1E1B18;
      }
      .econ-pet-stats {
        display: inline-flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 4px 6px;
        font-size: 12px;
        font-weight: 800;
        color: #92400E;
        font-variant-numeric: tabular-nums;
        white-space: normal;
        line-height: 1.4;
      }
      /* === Clean Voucher Card === */
      .econ-voucher-card {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        padding: 11px 13px;
        border-radius: 13px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        color: #1E1B18;
      }
      .econ-voucher-card.used {
        opacity: 0.65;
      }
      .econ-voucher-code {
        padding: 3px 9px;
        border-radius: 8px;
        background: #FEF3C7;
        border: 1.5px solid #1E1B18;
        color: #92400E;
        font-size: 12.5px;
        font-weight: 900;
        letter-spacing: 0.03em;
      }
      /* === File Loaded, Loading & Appraisal Cards === */
      .econ-loading-bar {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        border-radius: 11px;
        background: #FEF3C7;
        border: 2px solid #1E1B18;
        color: #92400E;
        font-size: 12px;
        font-weight: 800;
      }
      .econ-file-loaded-pill {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: 6px 11px;
        border-radius: 10px;
        background: #DCFCE7;
        border: 2px solid #1E1B18;
        color: #166534;
        font-size: 11.5px;
        font-weight: 800;
      }
      .econ-appraisal-card {
        display: flex;
        flex-direction: column;
        gap: 7px;
        padding: 12px 13px;
        border-radius: 14px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        color: #1E1B18;
      }
      .econ-dim-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 7px;
      }
      .econ-dim-item {
        padding: 6px 9px;
        border-radius: 9px;
        background: #FAF1DE;
        border: 1.5px solid #2A231D;
        color: #1E1B18;
      }
      .econ-dim-track {
        width: 100%;
        height: 6px;
        margin-top: 3px;
        border-radius: 999px;
        background: #FFFFFF;
        border: 1px solid #2A231D;
        overflow: hidden;
      }
      .econ-dim-fill {
        height: 100%;
        border-radius: 999px;
        background: linear-gradient(90deg, #16A34A, #F59E0B);
      }
      .econ-verdict-card {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 11px 13px;
        border-radius: 13px;
        background: #FAF1DE;
        border: 2px solid #2A231D;
        color: #1E1B18;
      }
      .econ-verdict-card.accepted {
        border-color: #16A34A;
        background: #F0FDF4;
      }
      .econ-verdict-card.rejected {
        border-color: #7C3AED;
        background: #FAF5FF;
      }
      /* === Shared Neighbor, Tree & Workshop Support Classes === */
      .econ-cozy-banner {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        padding: 8px 13px;
        border-radius: 13px;
        background: #FEF3C7;
        border: 2px solid #1E1B18;
        color: #1E1B18;
        font-size: 12px;
        font-weight: 700;
      }
      .econ-coop-basket-bar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        padding: 9px 13px;
        border-radius: 14px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        color: #1E1B18;
      }
      .econ-coop-progress-track {
        width: 148px;
        height: 9px;
        border-radius: 999px;
        background: #F5EBD6;
        border: 1.5px solid #1E1B18;
        overflow: hidden;
      }
      .econ-coop-progress-fill {
        height: 100%;
        border-radius: 999px;
        background: linear-gradient(90deg, #F59E0B, #16A34A);
        transition: width 0.25s ease;
      }
      .econ-smart-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(215px, 1fr));
        gap: 8px;
      }
      .econ-smart-card {
        padding: 9px 11px;
        border-radius: 12px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        color: #1E1B18;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
      }
      .econ-smart-card.urgent {
        border-color: #D97706;
        background: #FFFBEB;
      }
      .econ-dept-signboard {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        padding: 10px 14px;
        border-radius: 14px;
        background: #F4E4C1;
        border: 2px solid #1E1B18;
        color: #1E1B18;
      }
      .econ-dept-pill-bar {
        display: flex;
        align-items: center;
        gap: 5px;
        flex-wrap: wrap;
        padding: 5px 7px;
        border-radius: 13px;
        background: #F5EBD6;
        border: 2px solid #2A231D;
      }
      .econ-dept-pill {
        appearance: none;
        border: 1.5px solid #2A231D;
        background: #FFFFFF;
        color: #1E1B18;
        border-radius: 999px;
        padding: 3px 10px;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        transition: all 0.14s ease;
      }
      .econ-dept-pill:hover {
        background: #FEF3C7;
      }
      .econ-dept-pill.active {
        background: #1E1B18;
        border-color: #1E1B18;
        color: #FFF8EA;
      }
      .econ-garden-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 8px;
      }
      .econ-garden-box {
        padding: 10px 12px;
        border-radius: 13px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        color: #1E1B18;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 6px;
      }
      .econ-playbook-pills {
        display: flex;
        gap: 5px;
        flex-wrap: wrap;
        margin: 4px 0 6px;
      }
      .econ-playbook-pill {
        appearance: none;
        border: 1.5px solid #2A231D;
        background: #FAF1DE;
        color: #1E1B18;
        border-radius: 999px;
        padding: 3px 10px;
        font-size: 11px;
        font-weight: 800;
        cursor: pointer;
        transition: all 0.14s ease;
      }
      .econ-playbook-pill.active {
        background: #1E1B18;
        border-color: #1E1B18;
        color: #FFF8EA;
      }
      .econ-playbook-card {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        padding: 9px 12px;
        border-radius: 13px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        color: #1E1B18;
      }
      .econ-honor-btn {
        background: #F59E0B !important;
        color: #1E1B18 !important;
        border: 2px solid #1E1B18 !important;
        box-shadow: 0 2px 0 #1E1B18 !important;
        font-weight: 900 !important;
      }
      .econ-honor-strip {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        padding: 7px 11px;
        margin-bottom: 6px;
        border-radius: 12px;
        background: #FEF3C7;
        border: 2px solid #1E1B18;
        color: #1E1B18;
      }
      .econ-blessing-bar {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 9px 11px;
        margin: 4px 0 7px;
        border-radius: 13px;
        background: #FAF1DE;
        border: 2px solid #2A231D;
        color: #1E1B18;
      }
      .econ-blessing-pill {
        appearance: none;
        border: 1.5px solid #1E1B18;
        background: #FFFFFF;
        color: #1E1B18;
        border-radius: 999px;
        padding: 4px 11px;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        transition: background-color 0.14s ease;
      }
      .econ-blessing-pill:hover {
        background: #FEF3C7;
      }
      .econ-luban-banner {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 10px 13px;
        border-radius: 13px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        color: #1E1B18;
      }
      .econ-luban-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .econ-passport-bar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 5px;
        flex-wrap: wrap;
        padding: 6px 11px;
        border-radius: 12px;
        background: #FAF1DE;
        border: 2px solid #2A231D;
        color: #1E1B18;
      }
      .econ-passport-stamp {
        appearance: none;
        display: inline-flex;
        align-items: center;
        gap: 2px;
        border-radius: 999px;
        padding: 2px 8px;
        font-size: 10.5px;
        font-weight: 800;
        line-height: 1.35;
        cursor: pointer;
        white-space: nowrap;
      }
      .econ-passport-stamp.stamped {
        border: 1.5px solid #1E1B18;
        background: #DCFCE7;
        color: #166534;
      }
      .econ-passport-stamp.unstamped {
        border: 1.5px dashed #574B3F;
        background: #FFFFFF;
        color: #574B3F;
      }
      .econ-passport-stamp.current {
        background: #FDE68A;
        border: 1.5px solid #1E1B18;
        color: #1E1B18;
      }
      .econ-home-garden-card {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px 14px;
        border-radius: 14px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        color: #1E1B18;
      }
      .econ-walk-signpost {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 9px 13px;
        border-radius: 12px;
        background: #DCFCE7;
        border: 2px solid #1E1B18;
        color: #166534;
        font-size: 12px;
        font-weight: 800;
        line-height: 1.45;
      }
      .econ-tier-bar {
        display: flex;
        flex-direction: column;
        gap: 5px;
        padding: 10px 13px;
        border-radius: 12px;
        background: #FAF1DE;
        border: 2px solid #2A231D;
        color: #1E1B18;
      }
      .econ-tier-track {
        width: 100%;
        height: 8px;
        border-radius: 999px;
        background: #FFFFFF;
        border: 1.5px solid #1E1B18;
        overflow: hidden;
      }
      .econ-tier-fill {
        height: 100%;
        border-radius: 999px;
        background: linear-gradient(90deg, #16A34A, #F59E0B);
        transition: width 0.22s ease;
      }
      .econ-pad-focus-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .econ-pet-preset-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 7px;
        max-height: 164px;
        overflow-y: auto;
        padding-right: 3px;
      }
      .econ-shared-pad-card {
        display: flex;
        flex-direction: column;
        gap: 9px;
        padding: 13px 15px;
        border-radius: 14px;
        background: #FFFFFF;
        border: 2.5px solid #1E1B18;
        box-shadow: 0 4px 0 #1E1B18;
        color: #1E1B18;
      }
      .econ-pet-preset-card {
        appearance: none;
        display: flex;
        align-items: center;
        gap: 7px;
        padding: 7px 9px;
        border-radius: 11px;
        background: #FFFFFF;
        border: 2px solid #2A231D;
        color: #1E1B18;
        text-align: left;
        cursor: pointer;
        transition: border-color 0.14s ease, background-color 0.14s ease, transform 0.14s ease;
      }
      .econ-pet-preset-card:hover,
      .econ-pet-preset-card.active {
        border-color: #1E1B18;
        background: #FDE68A;
        transform: translateY(-1px);
      }
      .econ-swatch-btn {
        appearance: none;
        width: 22px;
        height: 22px;
        border-radius: 999px;
        border: 2px solid #1E1B18;
        cursor: pointer;
        padding: 0;
        transition: transform 0.12s ease;
      }
      .econ-swatch-btn:hover,
      .econ-swatch-btn.active {
        transform: scale(1.15);
        box-shadow: 0 0 0 2px #F59E0B;
      }
      /* Warm-Parchment Readability Guard for legacy inline light colors inside Economy Modals */
      .econ-slot-wrap [style*="color:#f8fafc"],
      .econ-slot-wrap [style*="color:#f1f5f9"],
      .econ-slot-wrap [style*="color:#e2e8f0"],
      .econ-slot-wrap [style*="color:#ffffff"],
      .econ-slot-wrap [style*="color: #f8fafc"],
      .econ-slot-wrap [style*="color: #f1f5f9"],
      .econ-slot-wrap [style*="color: #e2e8f0"] {
        color: #1E1B18 !important;
      }
      .econ-slot-wrap .btn[style*="color:#fff"],
      .econ-slot-wrap .econ-btn-redeem,
      .econ-slot-wrap .econ-upload-cta-primary,
      .econ-slot-wrap .econ-gacha-btn-single {
        color: #FFFFFF !important;
      }
      .econ-slot-wrap [style*="color:#cbd5e1"],
      .econ-slot-wrap [style*="color:#94a3b8"],
      .econ-slot-wrap [style*="color: #cbd5e1"],
      .econ-slot-wrap [style*="color: #94a3b8"] {
        color: #574B3F !important;
      }
      .econ-slot-wrap [style*="color:#fde047"],
      .econ-slot-wrap [style*="color:#fef08a"],
      .econ-slot-wrap [style*="color:#fde68a"],
      .econ-slot-wrap [style*="color:#fcd34d"],
      .econ-slot-wrap [style*="color:#fef3c7"],
      .econ-slot-wrap [style*="color:#fef9c3"] {
        color: #92400E !important;
      }
      .econ-slot-wrap [style*="color:#6ee7b7"],
      .econ-slot-wrap [style*="color:#a7f3d0"],
      .econ-slot-wrap [style*="color:#d1fae5"],
      .econ-slot-wrap [style*="color:#34d399"] {
        color: #15803D !important;
      }
      .econ-slot-wrap [style*="color:#7dd3fc"],
      .econ-slot-wrap [style*="color:#bae6fd"],
      .econ-slot-wrap [style*="color:#e0f2fe"],
      .econ-slot-wrap [style*="color:#93c5fd"] {
        color: #1D4ED8 !important;
      }
      .econ-slot-wrap [style*="color:#d8b4fe"],
      .econ-slot-wrap [style*="color:#e9d5ff"],
      .econ-slot-wrap [style*="color:#f5d0fe"],
      .econ-slot-wrap [style*="color:#ede9fe"] {
        color: #6B21A8 !important;
      }
      .econ-slot-wrap [style*="background:#0"],
      .econ-slot-wrap [style*="background:#1"],
      .econ-slot-wrap [style*="background: #0"],
      .econ-slot-wrap [style*="background: #1"],
      .econ-slot-wrap [style*="background-color:#0"],
      .econ-slot-wrap [style*="background-color:#1"] {
        background: #FAF1DE !important;
        border-color: #2A231D !important;
      }
      @media (max-width: 780px) {
        .econ-store-grid,
        .econ-pet-preset-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .econ-skill-grid,
        .econ-gallery-grid,
        .econ-dim-grid,
        .econ-pad-focus-grid {
          grid-template-columns: 1fr;
        }
      }
      @media (max-width: 500px) {
        .econ-store-grid {
          grid-template-columns: 1fr;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function tryUnlockAchievement(achId) {
    try {
      const ds = getDS();
      if (ds && typeof ds.unlockAchievement === 'function') {
        ds.unlockAchievement(achId);
      }
    } catch (_) {}
  }

  function markDaily(taskId) {
    try {
      const ds = getDS();
      if (ds && typeof ds.completeDailyTask === 'function') {
        ds.completeDailyTask(taskId);
      }
    } catch (_) {}
  }

  function playSfx(kind) {
    try {
      const ds = getDS();
      if (ds && typeof ds.isAudioMuted === 'function' && ds.isAudioMuted()) return;
      if (ds && ds.state && ds.state.audioMuted) return;
      if (global.DioramaBiz && typeof global.DioramaBiz.playSfx === 'function') {
        global.DioramaBiz.playSfx(kind);
      } else if (global.OasisAudio && typeof global.OasisAudio.sfx === 'function') {
        global.OasisAudio.sfx(kind);
      }
    } catch (_) {}
  }

  function spawnFloat(nx, ny, text, color) {
    try {
      if (global.DioramaEngine && typeof global.DioramaEngine.spawnFloatText === 'function') {
        global.DioramaEngine.spawnFloatText(nx, ny, text, color || '#fde047');
      }
      const ds = getDS();
      if (ds && typeof ds.emit === 'function') {
        ds.emit('vfx:burst', { x: nx, y: ny, kind: 'loot', color: color || '#fde047', text });
      }
    } catch (_) {}
  }

  function pushLog(msg) {
    const ds = getDS();
    if (ds && typeof ds.setLiveLog === 'function') {
      ds.setLiveLog(msg);
    }
  }

  let lastCopiedCache = '';

  function execCommandCopyFallback(str) {
    if (typeof document === 'undefined' || !document.body) return false;
    const prevActive = document.activeElement;
    const ta = document.createElement('textarea');
    ta.value = str;
    ta.setAttribute('readonly', 'readonly');
    ta.setAttribute('aria-hidden', 'true');
    ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    let ok = false;
    try {
      ta.focus({ preventScroll: true });
      ta.select();
      if (typeof ta.setSelectionRange === 'function') {
        ta.setSelectionRange(0, str.length);
      }
      if (typeof document.execCommand === 'function') {
        ok = Boolean(document.execCommand('copy'));
      }
    } catch (_) {
      ok = false;
    } finally {
      if (ta.parentNode) ta.parentNode.removeChild(ta);
      if (prevActive && prevActive !== document.body && typeof prevActive.focus === 'function') {
        try { prevActive.focus({ preventScroll: true }); } catch (_) {}
      }
    }
    return ok;
  }

  function safeCopy(text) {
    const str = String(text ?? '');
    if (!str) return false;
    lastCopiedCache = str;
    const syncCopied = execCommandCopyFallback(str);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        const res = navigator.clipboard.writeText(str);
        if (res && typeof res.then === 'function') {
          res.then(
            () => {},
            () => { if (!syncCopied) execCommandCopyFallback(str); }
          );
        }
        return true;
      }
    } catch (_) {
      if (!syncCopied) return execCommandCopyFallback(str);
    }
    return Boolean(syncCopied);
  }

  // --------------------------------------------------------------------------
  // 1. CONSTANTS, 6 NAMED DEPT GARDENS, FORGE RECIPES & ANTI-SPAM GUARDS
  // --------------------------------------------------------------------------
  const MAT_IDS = Object.freeze(['wood', 'leaf', 'dew', 'amber', 'blueprint']);
  const TRADABLE_IDS = Object.freeze(['wood', 'leaf', 'dew', 'amber', 'blueprint', 'potion']);

  const FALLBACK_ITEMS = Object.freeze({
    wood:      { id: 'wood',      icon: '🪵', name: '木头',         nameEn: 'Wood',           kind: 'mat',    convertibleToPoints: false },
    leaf:      { id: 'leaf',      icon: '🍃', name: '新鲜叶子',     nameEn: 'Fresh Leaf',     kind: 'mat',    convertibleToPoints: false },
    dew:       { id: 'dew',       icon: '💧', name: '早晨露水',     nameEn: 'Morning Dew',    kind: 'mat',    convertibleToPoints: false },
    amber:     { id: 'amber',     icon: '💎', name: '紫水晶',       nameEn: 'Amethyst',       kind: 'mat',    convertibleToPoints: false },
    blueprint: { id: 'blueprint', icon: '📜', name: '升级图纸',     nameEn: 'Upgrade Plan',   kind: 'mat',    convertibleToPoints: false },
    potion:    { id: 'potion',    icon: '🧪', name: '摸鱼替身药水', nameEn: 'Decoy Potion',   kind: 'item',   convertibleToPoints: false },
    elixir:    { id: 'elixir',    icon: '🔮', name: '悄悄话药水',   nameEn: 'Whisper Potion', kind: 'secret', convertibleToPoints: false },
  });

  const FALLBACK_FRIEND_KIOSK = Object.freeze({
    id: 'friend_kiosk',
    name: '同心信物小铺',
    nameEn: 'Friendship Token Kiosk',
    icon: '💌',
    sprite: 'prop_alchemist',
    spriteH: 82,
    baseRate: 18,
    synergyWith: ['tea_planter', 'bounty_beacon'],
    cost: { wood: 2, leaf: 2, dew: 0, amber: 0 },
    linkedTool: 'friend_token',
    desc: '亲手盖起这间小铺，就能在里面用木头叶子和积分兑换加好友专用的【🤝 同心信物】！',
  });

  const FALLBACK_SKILL_PLOT = Object.freeze({
    id: 'skill_plot',
    name: '作品实验田',
    nameEn: 'Skill Plot',
    icon: '📦',
    sprite: 'prop_workshop',
    spriteH: 82,
    baseRate: 26,
    synergyWith: [],
    cost: { wood: 0, leaf: 0, dew: 0, amber: 0 },
    linkedTool: 'prompts',
    desc: '种下你上传的 Skill 或实用文档，每 15 分钟自动产出木头、绿叶与露水建材，随时可一键下载 .zip 源码包！',
  });

  // 11 O-3 Department Physical Farm Maps (`maps/dept_farm_01.webp` .. `maps/dept_farm_11.webp`) & Unified 16-Plot Grid
  const NUM_GARDEN_PADS = 16;

  const DEPT_FARMS_11 = Object.freeze([
    Object.freeze({ idx: 0,  deptId: 'dept_agent',      bg: 'maps/dept_farm_01.webp', deptName: '新加坡智能体组',    gardenName: '晴空椰林Skill 基地',   flag: '🌴', isHome: true,  lead: '智能体组长' }),
    Object.freeze({ idx: 1,  deptId: 'dept_search',     bg: 'maps/dept_farm_02.webp', deptName: '搜索架构组',        gardenName: '金穗水车Skill 基地',   flag: '🌾', isHome: false, lead: '林哲' }),
    Object.freeze({ idx: 2,  deptId: 'dept_multimodal', bg: 'maps/dept_farm_03.webp', deptName: '多模态大模型组',    gardenName: '星露花谷Skill 基地',   flag: '🔮', isHome: false, lead: '陈默' }),
    Object.freeze({ idx: 3,  deptId: 'dept_growth',     bg: 'maps/dept_farm_04.webp', deptName: '商业化增长组',      gardenName: '蜜桃暖风Skill 基地',   flag: '🍑', isHome: false, lead: '周敏' }),
    Object.freeze({ idx: 4,  deptId: 'dept_infra',      bg: 'maps/dept_farm_05.webp', deptName: '云原生基建组',      gardenName: '苍翠松溪Skill 基地',   flag: '🌲', isHome: false, lead: '王凯' }),
    Object.freeze({ idx: 5,  deptId: 'dept_data',       bg: 'maps/dept_farm_06.webp', deptName: '数据智能平台组',    gardenName: '晶泉石阶Skill 基地',   flag: '💧', isHome: false, lead: '赵阳' }),
    Object.freeze({ idx: 6,  deptId: 'dept_security',   bg: 'maps/dept_farm_07.webp', deptName: 'AI安全与风控组',    gardenName: '翠竹青石Skill 基地',   flag: '🎋', isHome: false, lead: '孙悦' }),
    Object.freeze({ idx: 7,  deptId: 'dept_product',    bg: 'maps/dept_farm_08.webp', deptName: '核心产品体验组',    gardenName: '向日葵风车Skill 基地', flag: '🌻', isHome: false, lead: '吴奈' }),
    Object.freeze({ idx: 8,  deptId: 'dept_eval',       bg: 'maps/dept_farm_09.webp', deptName: 'Agent评测与标准组', gardenName: '白石星盘Skill 基地',   flag: '⭐', isHome: false, lead: '文奈' }),
    Object.freeze({ idx: 9,  deptId: 'dept_platform',   bg: 'maps/dept_farm_10.webp', deptName: '研发效能工程组',    gardenName: '红砖钟楼Skill 基地',   flag: '🧱', isHome: false, lead: '瑞灿' }),
    Object.freeze({ idx: 10, deptId: 'dept_ops',        bg: 'maps/dept_farm_11.webp', deptName: '用户运营增长组',    gardenName: '樱花茶垄Skill 基地',   flag: '🌸', isHome: false, lead: '郑洁' }),
  ]);

  const FARM_16_PLOTS = Object.freeze([
    // Left Wing (Cols x = 0.20, 0.34; Rows y = 0.36, 0.50, 0.64, 0.78)
    Object.freeze({ idx: 0,  col: 0, row: 0, code: 'P-01', label: '1号Skill 基地展台',  x: 0.20, y: 0.36 }),
    Object.freeze({ idx: 1,  col: 1, row: 0, code: 'P-02', label: '2号Skill 基地展台',  x: 0.34, y: 0.36 }),
    Object.freeze({ idx: 2,  col: 0, row: 1, code: 'P-03', label: '3号Skill 基地展台',  x: 0.20, y: 0.50 }),
    Object.freeze({ idx: 3,  col: 1, row: 1, code: 'P-04', label: '4号Skill 基地展台',  x: 0.34, y: 0.50 }),
    Object.freeze({ idx: 4,  col: 0, row: 2, code: 'P-05', label: '5号Skill 基地展台',  x: 0.20, y: 0.64 }),
    Object.freeze({ idx: 5,  col: 1, row: 2, code: 'P-06', label: '6号Skill 基地展台',  x: 0.34, y: 0.64 }),
    Object.freeze({ idx: 6,  col: 0, row: 3, code: 'P-07', label: '7号Skill 基地展台',  x: 0.20, y: 0.78 }),
    Object.freeze({ idx: 7,  col: 1, row: 3, code: 'P-08', label: '8号Skill 基地展台',  x: 0.34, y: 0.78 }),
    // Right Wing (Cols x = 0.66, 0.80; Rows y = 0.36, 0.50, 0.64, 0.78)
    Object.freeze({ idx: 8,  col: 2, row: 0, code: 'P-09', label: '9号Skill 基地展台',  x: 0.66, y: 0.36 }),
    Object.freeze({ idx: 9,  col: 3, row: 0, code: 'P-10', label: '10号Skill 基地展台', x: 0.80, y: 0.36 }),
    Object.freeze({ idx: 10, col: 2, row: 1, code: 'P-11', label: '11号Skill 基地展台', x: 0.66, y: 0.50 }),
    Object.freeze({ idx: 11, col: 3, row: 1, code: 'P-12', label: '12号Skill 基地展台', x: 0.80, y: 0.50 }),
    Object.freeze({ idx: 12, col: 2, row: 2, code: 'P-13', label: '13号Skill 基地展台', x: 0.66, y: 0.64 }),
    Object.freeze({ idx: 13, col: 3, row: 2, code: 'P-14', label: '14号Skill 基地展台', x: 0.80, y: 0.64 }),
    Object.freeze({ idx: 14, col: 2, row: 3, code: 'P-15', label: '15号Skill 基地展台', x: 0.66, y: 0.78 }),
    Object.freeze({ idx: 15, col: 3, row: 3, code: 'P-16', label: '16号Skill 基地展台', x: 0.80, y: 0.78 }),
  ]);

  function ensurePads16Length(st) {
    if (st && Array.isArray(st.pads) && st.pads.length < NUM_GARDEN_PADS) {
      while (st.pads.length < NUM_GARDEN_PADS) st.pads.push(null);
    }
  }

  function are16PadsAdjacent(i, j) {
    if (i < 0 || i >= NUM_GARDEN_PADS || j < 0 || j >= NUM_GARDEN_PADS || i === j) return false;
    const pA = FARM_16_PLOTS[i];
    const pB = FARM_16_PLOTS[j];
    if (!pA || !pB) return false;
    return Math.abs(pA.col - pB.col) + Math.abs(pA.row - pB.row) === 1;
  }

  // 14 Department Showcases (11 O-3 Department Physical Farms `DEPT_FARMS_11` + 3 Overseas Regional Depts = 14 Total!)
  const NEIGHBOR_DEPTS = Object.freeze([
    Object.freeze({
      id: 'dept_agent',
      farmIdx: 0,
      legacyId: 'n4',
      group: 'pilot',
      isPilot: true,
      lead: '智能体组长',
      bg: 'maps/dept_farm_01.webp',
      flag: '🌴',
      deptName: '新加坡智能体组',
      shortLabel: '🌴 新加坡智能体',
      gardenName: '晴空椰林Skill 基地',
      fullTitle: '🌴 新加坡智能体组 · 晴空椰林Skill 基地',
      themeLabel: '晴空碧海 · 南洋椰林',
      accent: '#38bdf8',
      bgGrad: 'linear-gradient(135deg, rgba(14, 78, 110, 0.78), rgba(15, 42, 74, 0.86))',
      borderCol: 'rgba(56, 189, 248, 0.68)',
      badgeCls: 'blue',
      vitality: 92,
      delta: '+18%',
      weather: '🌴 椰风晴空',
      gooseName: '提问词纠察长',
      gooseStrict: false,
      gooseLine: '「嘎——！！欢迎来到本部门【新加坡智能体组·晴空椰林Skill 基地】！16块大田与中英双语智能体包全天开放串门采风与一键下载！」',
      stealableMat: 'dew',
      stealMatQty: 2,
      specialtyDesc: '晴空椰林花瓣晨露',
      topPrompt: '防中英混杂口语问法跑偏的客服兜底提问词',
      topPromptBody: '请帮我把下面这段客服助手指令改得更稳：遇到新加坡用户中英夹杂口语提问能听懂重点，一旦没把握回答就礼貌转人工工单，绝不瞎编政策：\n【贴上当前指令】',
      notes: Object.freeze([
        'Mei Ling（新加坡智能体组）：16块木框大田刚浇过冰水，花瓣上的晨露超清凉！',
        '阿泽（新加坡智能体组）：货架里放了我们组天天用的中英双语拆单好词，欢迎一键抄走～',
      ]),
    }),
    Object.freeze({
      id: 'dept_search',
      farmIdx: 1,
      legacyId: 'n1',
      group: 'o3',
      lead: '林哲',
      bg: 'maps/dept_farm_02.webp',
      flag: '🌾',
      deptName: '搜索架构组',
      shortLabel: '🌾 搜索架构组',
      gardenName: '金穗水车Skill 基地',
      fullTitle: '🌾 搜索架构组 · 金穗水车Skill 基地',
      themeLabel: '暖金晨光 · 金穗水车',
      accent: '#f59e0b',
      bgGrad: 'linear-gradient(135deg, rgba(120, 68, 18, 0.78), rgba(62, 36, 14, 0.86))',
      borderCol: 'rgba(251, 191, 36, 0.68)',
      badgeCls: 'amber',
      vitality: 91,
      delta: '+15%',
      weather: '🌾 金穗水车',
      gooseName: '毫秒必争',
      gooseStrict: false,
      gooseLine: '「嘎嘎——！！欢迎串门【搜索架构组·金穗水车Skill 基地】！16块 Skill 地块里种满了慢查询排查与高并发缓存工具包，随便摘随便下！」',
      stealableMat: 'wood',
      stealMatQty: 2,
      specialtyDesc: '金穗水车橡木与麦叶',
      topPrompt: '十秒钟从跨国报错日志里揪出慢查询真凶',
      topPromptBody: '请帮我分析下面这段线上报错与耗时记录，按重要性排出最可疑的 2 个卡慢点，并给出一行可直接验证的排查命令（注意区分新加坡与北京机房时延）：\n【贴上日志片段】',
      notes: Object.freeze([
        '林哲（搜索架构组）：金穗水车转得正欢，欢迎各组小伙伴顺着东西石路走过来串门！',
        '小陈（搜索架构组）：昨晚把响应耗时又压低了一大截，今天全组六点半准点下班吃海南鸡饭！',
      ]),
    }),
    Object.freeze({
      id: 'dept_multimodal',
      farmIdx: 2,
      legacyId: null,
      group: 'o3',
      lead: '陈默',
      bg: 'maps/dept_farm_03.webp',
      flag: '🔮',
      deptName: '多模态大模型组',
      shortLabel: '🔮 多模态模型',
      gardenName: '星露花谷Skill 基地',
      fullTitle: '🔮 多模态大模型组 · 星露花谷Skill 基地',
      themeLabel: '星露晴谷 · 蓝莓灵花',
      accent: '#c084fc',
      bgGrad: 'linear-gradient(135deg, rgba(76, 34, 118, 0.78), rgba(42, 22, 74, 0.86))',
      borderCol: 'rgba(192, 132, 252, 0.68)',
      badgeCls: 'violet',
      vitality: 93,
      delta: '+16%',
      weather: '🔮 星露花谷',
      gooseName: '千里眼护卫',
      gooseStrict: false,
      gooseLine: '「嘎嘎嘎！！欢迎串门【多模态大模型组·星露花谷Skill 基地】！视觉走查与图文评测套件全种在田里啦！」',
      stealableMat: 'amber',
      stealMatQty: 1,
      specialtyDesc: '星露紫晶与花谷灵草',
      topPrompt: '设计稿与实机截图一眼找不同核对表提问词',
      topPromptBody: '请仔细对比这两张页面截图，帮我找出圆角大小、按钮间距、字号对齐和颜色深浅不一致的地方，直接列成好改的核对清单：\n【附上截图说明】',
      notes: Object.freeze([
        '陈默（多模态大模型组）：星露花谷的16块花田全天开放，图文理解与视觉比对脚本直接点田下载！',
        '大鹏（多模态大模型组）：训练任务顺利跑完，今晚约好全组一起去吃肉骨茶！',
      ]),
    }),
    Object.freeze({
      id: 'dept_growth',
      farmIdx: 3,
      legacyId: 'n2',
      group: 'o3',
      lead: '周敏',
      bg: 'maps/dept_farm_04.webp',
      flag: '🍑',
      deptName: '商业化增长组',
      shortLabel: '🍑 商业化增长',
      gardenName: '蜜桃暖风Skill 基地',
      fullTitle: '🍑 商业化增长组 · 蜜桃暖风Skill 基地',
      themeLabel: '蜜桃暖风 · 丰收果垄',
      accent: '#fb7185',
      bgGrad: 'linear-gradient(135deg, rgba(112, 32, 62, 0.78), rgba(64, 22, 44, 0.86))',
      borderCol: 'rgba(251, 113, 133, 0.68)',
      badgeCls: 'rose',
      vitality: 89,
      delta: '+12%',
      weather: '🍑 蜜桃暖风',
      gooseName: '增长领航鹅',
      gooseStrict: false,
      gooseLine: '「嘎嘎！！欢迎光临【商业化增长组·蜜桃暖风Skill 基地】！新鲜果叶与节庆转化实验包欢迎一键打包复用！」',
      stealableMat: 'leaf',
      stealMatQty: 2,
      specialtyDesc: '蜜桃暖风新鲜果叶',
      topPrompt: '东南亚节庆接地气卖点短标题生成提问词',
      topPromptBody: '请结合新马地区日常聊天习惯，给这个新功能写出 5 条像朋友安利一样自然、不喊生硬口号的短标题与配图画面描述：\n【贴上功能亮点】',
      notes: Object.freeze([
        '周敏（商业化增长组）：活动刚圆满收官，院里16块果垄水蜜桃大丰收啦！',
        '凯文（商业化增长组）：抄走我们的标题提问词记得给咱点个赞哈哈，双方都加积分！',
      ]),
    }),
    Object.freeze({
      id: 'dept_infra',
      farmIdx: 4,
      legacyId: null,
      group: 'o3',
      lead: '王凯',
      bg: 'maps/dept_farm_05.webp',
      flag: '🌲',
      deptName: '云原生基建组',
      shortLabel: '🌲 云原生基建',
      gardenName: '苍翠松溪Skill 基地',
      fullTitle: '🌲 云原生基建组 · 苍翠松溪Skill 基地',
      themeLabel: '松溪清泉 · 苍翠木垄',
      accent: '#4ade80',
      bgGrad: 'linear-gradient(135deg, rgba(24, 82, 48, 0.80), rgba(18, 48, 32, 0.88))',
      borderCol: 'rgba(74, 222, 128, 0.68)',
      badgeCls: 'green',
      vitality: 90,
      delta: '+13%',
      weather: '🌲 松溪清风',
      gooseName: '零故障大侠',
      gooseStrict: false,
      gooseLine: '「嘎——！！这里是【云原生基建组·苍翠松溪Skill 基地】！本鹅『零故障大侠』站岗九百天稳如泰山，发版自检包欢迎取用！」',
      stealableMat: 'wood',
      stealMatQty: 2,
      specialtyDesc: '苍翠松溪百年木头',
      topPrompt: '五分钟清爽复盘改进单（对事不对人）提问词',
      topPromptBody: '请根据下面这段处理时间线，帮我整理一份对事不对人、简明扼要的三栏复盘卡：「发生了啥、怎么快速止损、加哪条自动防呆检查」：\n【贴上时间线】',
      notes: Object.freeze([
        '王凯（云原生基建组）：松溪边木头充足，盖小屋缺木料的同学欢迎随时来串门！',
        '阿凯（云原生基建组）：跨海机房稳稳当当，欢迎各部门朋友来松溪边下载切流脚本！',
      ]),
    }),
    Object.freeze({
      id: 'dept_data',
      farmIdx: 5,
      legacyId: null,
      group: 'o3',
      lead: '赵阳',
      bg: 'maps/dept_farm_06.webp',
      flag: '💧',
      deptName: '数据智能平台组',
      shortLabel: '💧 数据智能组',
      gardenName: '晶泉石阶Skill 基地',
      fullTitle: '💧 数据智能平台组 · 晶泉石阶Skill 基地',
      themeLabel: '晶泉石阶 · 澄澈晨露',
      accent: '#60a5fa',
      bgGrad: 'linear-gradient(135deg, rgba(20, 52, 102, 0.80), rgba(14, 30, 64, 0.88))',
      borderCol: 'rgba(96, 165, 250, 0.68)',
      badgeCls: 'blue',
      vitality: 91,
      delta: '+15%',
      weather: '💧 晶泉潺潺',
      gooseName: '基准线考官',
      gooseStrict: false,
      gooseLine: '「嘎！欢迎串门【数据智能平台组·晶泉石阶Skill 基地】！AB实验去噪与数据埋点核对模板全天免费打包！」',
      stealableMat: 'dew',
      stealMatQty: 2,
      specialtyDesc: '晶泉石阶清冽晨露',
      topPrompt: '3分钟搭建业务黄金评测集与防刷量去噪指标卡',
      topPromptBody: '请帮我为下面这项新功能设计 10 条贴近真实用户的黄金评测样例（含常规提问、模糊口语提问与极端边界提问），并给出防刷量去噪核心指标：\n【粘贴功能场景】',
      notes: Object.freeze([
        '赵阳（数据智能平台组）：看板归因与实验去噪脚手架刚更新，发版前跑一遍超省心！',
      ]),
    }),
    Object.freeze({
      id: 'dept_security',
      farmIdx: 6,
      legacyId: null,
      group: 'o3',
      lead: '孙悦',
      bg: 'maps/dept_farm_07.webp',
      flag: '🎋',
      deptName: 'AI安全与风控组',
      shortLabel: '🎋 安全与风控',
      gardenName: '翠竹青石Skill 基地',
      fullTitle: '🎋 AI安全与风控组 · 翠竹青石Skill 基地',
      themeLabel: '翠竹青石 · 安全护栏',
      accent: '#fbbf24',
      bgGrad: 'linear-gradient(135deg, rgba(96, 58, 16, 0.80), rgba(52, 30, 10, 0.88))',
      borderCol: 'rgba(251, 191, 36, 0.68)',
      badgeCls: 'amber',
      vitality: 94,
      delta: '+17%',
      weather: '🎋 翠竹清风',
      gooseName: '铁壁巡察鹅',
      gooseStrict: false,
      gooseLine: '「嘎！欢迎来到【AI安全与风控组·翠竹青石Skill 基地】！提示词防注入与隐私脱敏护栏包随时一键复用！」',
      stealableMat: 'amber',
      stealMatQty: 1,
      specialtyDesc: '翠竹青石琥珀晶石',
      topPrompt: 'Agent 提示词防越权注入与敏感字段自动脱敏护栏',
      topPromptBody: '请帮我检查下面这段 Agent 系统提示词与工具调用权限：1) 是否存在被套取内部指令或越权调用的风险；2) 给出可直接拼接的 3 行安全护栏：\n【粘贴提示词】',
      notes: Object.freeze([
        '孙悦（AI安全与风控组）：安全护栏模板已种满前排菜垄，各团队直接点击田地下载即可！',
      ]),
    }),
    Object.freeze({
      id: 'dept_product',
      farmIdx: 7,
      legacyId: null,
      group: 'o3',
      lead: '吴奈',
      bg: 'maps/dept_farm_08.webp',
      flag: '🌻',
      deptName: '核心产品体验组',
      shortLabel: '🌻 核心产品组',
      gardenName: '向日葵风车Skill 基地',
      fullTitle: '🌻 核心产品体验组 · 向日葵风车Skill 基地',
      themeLabel: '暖阳向日葵 · 木风车',
      accent: '#fb923c',
      bgGrad: 'linear-gradient(135deg, rgba(98, 48, 18, 0.80), rgba(52, 24, 12, 0.88))',
      borderCol: 'rgba(251, 146, 60, 0.68)',
      badgeCls: 'amber',
      vitality: 92,
      delta: '+16%',
      weather: '🌻 葵花暖阳',
      gooseName: '像素审美家',
      gooseStrict: false,
      gooseLine: '「嘎！欢迎来到【核心产品体验组·向日葵风车Skill 基地】！新手指引走查表与交互减负模板随便领！」',
      stealableMat: 'dew',
      stealMatQty: 2,
      specialtyDesc: '向日葵晨露与暖叶',
      topPrompt: '复杂后台界面一键减负与新手指引零迷路走查表',
      topPromptBody: '请从首次打开页面的新用户视角，帮我审视以下界面说明：找出最容易让人迷路或视觉拥挤的 3 处元素，并给出「一眼看懂主操作」的精简改法：\n【粘贴界面结构】',
      notes: Object.freeze([
        '吴奈（核心产品体验组）：向日葵田里种了全套交互走查与多语防截断清单，前端产品同学直接拿去用～',
      ]),
    }),
    Object.freeze({
      id: 'dept_eval',
      farmIdx: 8,
      legacyId: null,
      group: 'o3',
      lead: '文奈',
      bg: 'maps/dept_farm_09.webp',
      flag: '⭐',
      deptName: 'Agent评测与标准组',
      shortLabel: '⭐ Agent评测组',
      gardenName: '白石星盘Skill 基地',
      fullTitle: '⭐ Agent评测与标准组 · 白石星盘Skill 基地',
      themeLabel: '白石星盘 · 五星标尺',
      accent: '#a78bfa',
      bgGrad: 'linear-gradient(135deg, rgba(64, 34, 108, 0.80), rgba(34, 18, 62, 0.88))',
      borderCol: 'rgba(167, 139, 250, 0.68)',
      badgeCls: 'violet',
      vitality: 96,
      delta: '+21%',
      weather: '⭐ 星盘澄明',
      gooseName: '星级评测官',
      gooseStrict: false,
      gooseLine: '「嘎！这里是【Agent评测与标准组·白石星盘Skill 基地】！文奈团队 1~5星 Agent 自测标准包就在田里，一键下载对标！」',
      stealableMat: 'amber',
      stealMatQty: 1,
      specialtyDesc: '白石星盘紫水晶',
      topPrompt: 'Agent 星级评测四维自检单（指令清晰/复用度/护栏/Eval）',
      topPromptBody: '请按 Agent 星级标准（1. Prompt清晰度；2. 跨组开箱复用度；3. 异常与安全护栏；4. Eval评测集覆盖）对以下 Agent 方案逐项打星（1~5星）并给出升星改法：\n【粘贴Agent方案】',
      notes: Object.freeze([
        '文奈（Agent评测与标准组）：不看下载量只看真质量，垂直小众好工具也能凭硬核品质拿五星！',
      ]),
    }),
    Object.freeze({
      id: 'dept_platform',
      farmIdx: 9,
      legacyId: null,
      group: 'o3',
      lead: '瑞灿',
      bg: 'maps/dept_farm_10.webp',
      flag: '🧱',
      deptName: '研发效能工程组',
      shortLabel: '🧱 研发效能组',
      gardenName: '红砖钟楼Skill 基地',
      fullTitle: '🧱 研发效能工程组 · 红砖钟楼Skill 基地',
      themeLabel: '红砖钟楼 · 鲁班工坊',
      accent: '#34d399',
      bgGrad: 'linear-gradient(135deg, rgba(16, 82, 62, 0.80), rgba(10, 44, 34, 0.88))',
      borderCol: 'rgba(52, 211, 153, 0.68)',
      badgeCls: 'emerald',
      vitality: 95,
      delta: '+19%',
      weather: '🧱 钟楼晴风',
      gooseName: '流水线快手',
      gooseStrict: false,
      gooseLine: '「嘎！欢迎串门【研发效能工程组·红砖钟楼Skill 基地】！CI提速脚手架与代码走查 Agent 随便打包带走！」',
      stealableMat: 'wood',
      stealMatQty: 2,
      specialtyDesc: '红砖钟楼精工木料',
      topPrompt: 'PR 代码变更 60 秒风险分级与单测补全提示词',
      topPromptBody: '请帮我审阅下面这段代码变更摘要：标出最容易引发回归问题的边界分支，并直接生成 3 个覆盖空值、并发与超时的单元测试用例：\n【粘贴代码变更】',
      notes: Object.freeze([
        '瑞灿（研发效能工程组）：自动单测与发版门禁脚本都在 16 块 Skill 地块里，一键下载省半天工夫！',
      ]),
    }),
    Object.freeze({
      id: 'dept_ops',
      farmIdx: 10,
      legacyId: null,
      group: 'o3',
      lead: '郑洁',
      bg: 'maps/dept_farm_11.webp',
      flag: '🌸',
      deptName: '用户运营增长组',
      shortLabel: '🌸 用户运营组',
      gardenName: '樱花茶垄Skill 基地',
      fullTitle: '🌸 用户运营增长组 · 樱花茶垄Skill 基地',
      themeLabel: '樱花茶垄 · 暖心春风',
      accent: '#f472b6',
      bgGrad: 'linear-gradient(135deg, rgba(98, 28, 66, 0.80), rgba(52, 16, 38, 0.88))',
      borderCol: 'rgba(244, 114, 182, 0.68)',
      badgeCls: 'rose',
      vitality: 90,
      delta: '+14%',
      weather: '🌸 樱花茶香',
      gooseName: '排期协调官',
      gooseStrict: false,
      gooseLine: '「嘎！欢迎串门【用户运营增长组·樱花茶垄Skill 基地】！跨团队一页纸对齐卡与用户回访 SOP 全开放！」',
      stealableMat: 'leaf',
      stealMatQty: 2,
      specialtyDesc: '樱花茶垄嫩绿茶芽',
      topPrompt: '跨部门联合项目一页纸职责边界与里程碑对齐表',
      topPromptBody: '请把下面这项跨部门合作需求整理成清晰的一页纸对齐卡：各方交付物、关键时间节点、风险升级联系人与兜底备选方案：\n【粘贴项目背景】',
      notes: Object.freeze([
        '郑洁（用户运营增长组）：顺着东边石路再往前走一步就能绕回晴空椰林Skill 基地啦，欢迎常来喝茶！',
      ]),
    }),
    Object.freeze({
      id: 'dept_overseas_sg',
      farmIdx: -1,
      legacyId: 'n3',
      group: 'overseas',
      lead: 'Alex Tan',
      flag: '🇸🇬',
      deptName: '海外·狮城研发中心',
      shortLabel: '🇸🇬 狮城研发中心',
      gardenName: '斑兰椰林茶园',
      fullTitle: '🇸🇬 海外·狮城研发中心 · 斑兰椰林茶园',
      themeLabel: '薄荷海风 · 斑兰叶椰林',
      accent: '#34d399',
      bgGrad: 'linear-gradient(135deg, rgba(16, 88, 68, 0.78), rgba(14, 52, 44, 0.86))',
      borderCol: 'rgba(52, 211, 153, 0.68)',
      badgeCls: 'emerald',
      vitality: 95,
      delta: '+19%',
      weather: '🌴 椰风海韵',
      gooseName: '南洋向导鹅',
      gooseStrict: false,
      gooseLine: '「嘎！！欢迎查看【海外·狮城研发中心】货架！南洋本地化词条与合规脱敏检查单全天开放一键下载！」',
      stealableMat: 'dew',
      stealMatQty: 2,
      specialtyDesc: '清香斑兰椰林茶露',
      topPrompt: '发版前 30 秒自查新加坡隐私保护与公假异步免打扰清单',
      topPromptBody: '请对照新加坡隐私保护规范和当地公休假习惯，帮我快速过一遍下面这个新功能：有没有漏打码准证号或手机号？跨时区协作是否已备好异步拍板卡？\n【贴上功能说明】',
      notes: Object.freeze([
        'Alex Tan（狮城研发中心）：合规自检 Skill 包已放上货架，欢迎各部门随时一键下载复用～',
      ]),
    }),
    Object.freeze({
      id: 'dept_overseas_apac',
      farmIdx: -1,
      legacyId: null,
      group: 'overseas',
      lead: 'Grace Lim',
      flag: '🌏',
      deptName: '海外·亚太本地化组',
      shortLabel: '🌏 亚太本地化组',
      gardenName: '霞光海岛果园',
      fullTitle: '🌏 海外·亚太本地化组 · 霞光海岛果园',
      themeLabel: '南洋霞光 · 多语词库',
      accent: '#fb7185',
      bgGrad: 'linear-gradient(135deg, rgba(96, 30, 54, 0.80), rgba(50, 16, 30, 0.88))',
      borderCol: 'rgba(251, 113, 133, 0.68)',
      badgeCls: 'rose',
      vitality: 90,
      delta: '+15%',
      weather: '🌏 海岛晴霞',
      gooseName: '多语领航鹅',
      gooseStrict: false,
      gooseLine: '「嘎！欢迎查看【海外·亚太本地化组】货架！印尼马来泰语地道词库包随时打包复用！」',
      stealableMat: 'leaf',
      stealMatQty: 2,
      specialtyDesc: '海岛阳光果叶',
      topPrompt: '多语种按钮防超长截断与东南亚地道口语润色单',
      topPromptBody: '请检查以下界面文案翻译成英文、印尼文与泰文后的字符长度，标出容易撑破按钮的词条并给出简短地道的本地化替代表达：\n【贴上界面文案】',
      notes: Object.freeze([
        'Grace Lim（亚太本地化组）：多语防截断检查包已在货架开放下载！',
      ]),
    }),
    Object.freeze({
      id: 'dept_overseas_global',
      farmIdx: -1,
      legacyId: null,
      group: 'overseas',
      lead: 'David Lee',
      flag: '🌍',
      deptName: '海外·全球合规运营组',
      shortLabel: '🌍 全球合规运营',
      gardenName: '绿洲星砂展台',
      fullTitle: '🌍 海外·全球合规运营组 · 绿洲星砂展台',
      themeLabel: '星夜绿洲 · 鎏金星砂',
      accent: '#2dd4bf',
      bgGrad: 'linear-gradient(135deg, rgba(16, 76, 74, 0.80), rgba(10, 42, 42, 0.88))',
      borderCol: 'rgba(45, 212, 191, 0.68)',
      badgeCls: 'emerald',
      vitality: 91,
      delta: '+18%',
      weather: '✨ 星砂璀璨',
      gooseName: '跨时区信使',
      gooseStrict: false,
      gooseLine: '「嘎！欢迎查看【海外·全球合规运营组】货架！阿语RTL镜像自检与跨时区交接包随时下载！」',
      stealableMat: 'amber',
      stealMatQty: 1,
      specialtyDesc: '绿洲星砂晶石',
      topPrompt: '阿拉伯语 RTL 从右向左排版镜像与文化习俗发版核对单',
      topPromptBody: '请帮我检查以下出海欧美/中东的新页面：1) 切换阿拉伯语 RTL 布局时图标、返回箭头与数字对齐是否镜像正确；2) 节日配图与文案是否符合当地文化习俗：\n【粘贴页面说明】',
      notes: Object.freeze([
        'David Lee（全球合规运营组）：RTL 样式走查脚本已放进 .zip 包，出海团队一键下载即用！',
      ]),
    }),
  ]);

  const LEGACY_TO_DEPT_ID = Object.freeze({
    n1: 'dept_search',
    n2: 'dept_growth',
    n3: 'dept_overseas_sg',
    n4: 'dept_agent',
    dept_sg_local: 'dept_overseas_sg',
    dept_global_mena: 'dept_overseas_global',
    dept_data_intel: 'dept_data',
    dept_sec_trust: 'dept_security',
    dept_voice_speech: 'dept_product',
    dept_design_ux: 'dept_product',
    dept_rec_engine: 'dept_eval',
    dept_dev_eff: 'dept_platform',
    dept_biz_ops: 'dept_ops',
  });

  // v8.0 18 Practical Department Playbooks (6 Named Departments × 3 Real-World Rescue Playbooks = 18)
  const NEIGHBOR_PLAYBOOKS = Object.freeze({
    dept_search: Object.freeze([
      Object.freeze({
        id: 'pb_search_1',
        deptId: 'dept_search',
        slot: 1,
        role: 'Architect',
        tag: '⚡ 查慢接口',
        title: '十秒钟从跨国报错日志里揪出慢查询真凶',
        body: '请帮我分析下面这段线上报错与耗时记录，按「排队锁等待 / 缓存没命中 / 重复查表」排出最可疑的 2 个卡慢原因，并给出一行不中断线上服务的验证与修复写法（注意区分新加坡与北京机房网络时延）：\n【贴上日志片段】',
      }),
      Object.freeze({
        id: 'pb_search_2',
        deptId: 'dept_search',
        slot: 2,
        role: 'Architect',
        tag: '🛡️ 防接口雪崩',
        title: '大流量接口发版前防雪崩自查六问',
        body: '我准备上线下面这个高频查询接口，请帮我逐条检查：1) 缓存过期会不会同一秒击穿到底层库；2) 下游超时有没有设合理上限与兜底默认值；3) 大分页或空参数会不会扫全表，并给出具体改动建议：\n【贴上接口说明或代码片段】',
      }),
      Object.freeze({
        id: 'pb_search_3',
        deptId: 'dept_search',
        slot: 3,
        role: 'Architect',
        tag: '🔍 抓内存泄漏',
        title: '后台任务内存暴涨与连接泄漏三步定位单',
        body: '线上服务跑了两天后内存持续往上涨，请根据下面的堆栈或监控现象，帮我列出最可能没释放的 3 类对象（未关闭文件流/无限增长本地字典/并发任务堆积），并写出安全的排查步骤：\n【贴上监控表现】',
      }),
    ]),
    dept_agent: Object.freeze([
      Object.freeze({
        id: 'pb_agent_1',
        deptId: 'dept_agent',
        slot: 1,
        role: 'Product Builder',
        tag: '💬 双语听懂话',
        title: '防中英混杂口语问法跑偏的稳健兜底指令',
        body: '请帮我把下面这段智能助手指令改得更稳：遇到东南亚用户中英文夹杂的口语提问能准确抓到重点；一旦遇到没把握的价格或政策问题，礼貌引导转人工客服，绝不自己瞎编数字：\n【贴上当前指令】',
      }),
      Object.freeze({
        id: 'pb_agent_2',
        deptId: 'dept_agent',
        slot: 2,
        role: 'Product Builder',
        tag: '📋 自动拆步骤',
        title: '把模糊一句话需求拆成可打勾执行的五步清单',
        body: '请把下面这段口头交代的模糊复杂任务，拆解成最多 5 步先后顺序清晰、每步都有明确完成标准的小清单，并标出哪一步需要先找人确认再动手：\n【贴上原始任务描述】',
      }),
      Object.freeze({
        id: 'pb_agent_3',
        deptId: 'dept_agent',
        slot: 3,
        role: 'Product Builder',
        tag: '🛟 超时软着陆',
        title: '外部接口卡死时的优雅降级与人话安抚模板',
        body: '当智能助手调用外部查询接口超过 3 秒没响应或报错时，请帮我设计一套不弹生冷错误码、不甩锅给系统的温暖提示语（中英双语），并给出引导用户稍后重试或改走人工通道的顺滑方案：\n【贴上业务场景】',
      }),
    ]),
    dept_growth: Object.freeze([
      Object.freeze({
        id: 'pb_growth_1',
        deptId: 'dept_growth',
        slot: 1,
        role: 'Business Driver',
        tag: '✨ 接地气标题',
        title: '东南亚节庆像朋友安利一样的短标题五连发',
        body: '请结合新马地区日常轻松聊天习惯，给下面这个新功能写出 5 条像身边朋友真诚推荐一样自然、不喊生硬口号的短标题（每条不超过 18 个字），并附上配图画面建议：\n【贴上功能亮点】',
      }),
      Object.freeze({
        id: 'pb_growth_2',
        deptId: 'dept_growth',
        slot: 2,
        role: 'Business Driver',
        tag: '🧭 找流失卡点',
        title: '新用户卡在半路退出的三处劝退点诊断书',
        body: '很多新用户点进下面这个首次引导流程却没走完就关掉了，请站在赶时间的普通用户视角，帮我挑出最让人失去耐心的 3 个繁琐步骤，并给出删繁就简的一键跳过改法：\n【贴上当前注册或引导步骤】',
      }),
      Object.freeze({
        id: 'pb_growth_3',
        deptId: 'dept_growth',
        slot: 3,
        role: 'Business Driver',
        tag: '📊 实在复盘卡',
        title: '十分钟整理不吹水、讲干货的活动得失小结',
        body: '请根据下面这组活动前后的数据变化，帮我写一份不堆砌虚词的三段式小结：「做对了哪两件事值得下次继续用、踩了哪个坑导致白忙活、下回直接怎么改」：\n【贴上活动简况】',
      }),
    ]),
    dept_multimodal: Object.freeze([
      Object.freeze({
        id: 'pb_multimodal_1',
        deptId: 'dept_multimodal',
        slot: 1,
        role: 'Product Builder',
        tag: '🎨 细节找不同',
        title: '设计稿与实机截图一眼找不同核对表',
        body: '请仔细对比这两张页面截图，帮我找出圆角弧度、按钮留白间距、字号粗细对齐和深浅底色不一致的地方，按优先级列成前端三分钟就能看懂改完的核对清单：\n【附上截图说明】',
      }),
      Object.freeze({
        id: 'pb_multimodal_2',
        deptId: 'dept_multimodal',
        slot: 2,
        role: 'Product Builder',
        tag: '📐 防文字撑爆',
        title: '出海海报与按钮换英文马来文防撑破版面自检',
        body: '这张界面或海报马上要翻译成英文与东南亚多语种版本，请帮我检查下面这些中文文案翻成外文后哪些位置最容易超长换行或遮挡插画，并提前给出简短地道的外文替代词：\n【贴上界面文案】',
      }),
      Object.freeze({
        id: 'pb_multimodal_3',
        deptId: 'dept_multimodal',
        slot: 3,
        role: 'Product Builder',
        tag: '🖌️ 手绘画面词',
        title: '温暖吉卜力手绘风插画与图标画面描述生成器',
        body: '我想画一张温暖治愈、圆润柔和的手绘插画用于下面的产品空状态或欢迎页，请帮我写出具体的光影色调、主体构图、材质细节与干净留白位置描述：\n【贴上页面用途】',
      }),
    ]),
    dept_sg_local: Object.freeze([
      Object.freeze({
        id: 'pb_sg_local_1',
        deptId: 'dept_sg_local',
        slot: 1,
        role: 'Architect',
        tag: '🇸🇬 隐私与合规',
        title: '发版前 30 秒自查新加坡个人资料脱敏与异步免打扰清单',
        body: '请对照新加坡个人资料保护规范和跨时区协作习惯，帮我快速过一遍下面这个新功能：日志和弹窗有没有漏遮挡准证号或手机号？推送通知是否避开法定公假并支持异步处理？\n【贴上功能说明】',
      }),
      Object.freeze({
        id: 'pb_sg_local_2',
        deptId: 'dept_sg_local',
        slot: 2,
        role: 'Product Builder',
        tag: '🌴 地道英文改写',
        title: '把生硬直译提示语改成新加坡当地人自然说法',
        body: '请帮我检查下面这几句面向新加坡用户的中英文界面提示语，标出读起来生硬拗口或过于生冷的词汇，并改成礼貌、自然、当地人一眼就懂的日常表达：\n【贴上待改提示语】',
      }),
      Object.freeze({
        id: 'pb_sg_local_3',
        deptId: 'dept_sg_local',
        slot: 3,
        role: 'Business Driver',
        tag: '📅 双城错峰排期',
        title: '中国与新加坡双边公休假错峰发版排期核对单',
        body: '我们团队横跨北京与新加坡办公，请根据下面的项目里程碑日期，帮我核对是否撞上中新两地公休假或周末封网窗口，并给出不用任何人休假加班的安全提测与上线日期建议：\n【贴上计划时间表】',
      }),
    ]),
    dept_infra: Object.freeze([
      Object.freeze({
        id: 'pb_infra_1',
        deptId: 'dept_infra',
        slot: 1,
        role: 'Architect',
        tag: '🌲 无指责复盘',
        title: '五分钟清爽复盘改进单（对事不对人三栏卡）',
        body: '请根据下面这段线上抖动处理时间线，帮我整理一份对事不对人、简明扼要的三栏复盘卡：「具体发生了啥影响、当时怎么快速止损恢复、本周加哪一条自动防呆检查」：\n【贴上处理时间线】',
      }),
      Object.freeze({
        id: 'pb_infra_2',
        deptId: 'dept_infra',
        slot: 2,
        role: 'Architect',
        tag: '🚦 安全切流单',
        title: '周四跨机房切流前的一页纸安全回退检查单',
        body: '准备做跨海机房流量灰度切换，请根据下面的变更摘要帮我生成一张极简核对单：1) 盯紧哪 3 个核心报错与延迟指标；2) 触发什么红线立刻一键回退；3) 回退后怎么确认数据干净：\n【贴上变更摘要】',
      }),
      Object.freeze({
        id: 'pb_infra_3',
        deptId: 'dept_infra',
        slot: 3,
        role: 'Architect',
        tag: '💰 机房省钱单',
        title: '闲置测试机与冷数据月底无痛省钱清理清单',
        body: '月底想顺手清理一波没人用的测试环境与过期日志省下云资源开销，请根据下面的资源列表帮我区分「可立即安全关停 / 需发群认领 48 小时 / 生产必留」，并附上认领群通知草稿：\n【贴上资源清单】',
      }),
    ]),
  });

  // v9.0 Guardian Goose Honor Gift Rare Material per Department (1:1 synced with core_state.js)
  const DEPT_HONOR_GIFT_MAT = Object.freeze({
    dept_search: 'amber',
    dept_agent: 'blueprint',
    dept_growth: 'amber',
    dept_multimodal: 'blueprint',
    dept_sg_local: 'amber',
    dept_infra: 'blueprint',
  });

  // v10.0 Bespoke One-Click Fair-Wind Blessing Plaques per Department (6 × 3 = 18 quick plaques)
  const DEPT_BLESSING_PLAQUES = Object.freeze({
    dept_search: Object.freeze([
      Object.freeze({ id: 'bl_search_1', label: '⚡ 祝毫秒稳发零超时', text: '🎁【跨组加油卡】祝搜索架构组每次上线都毫秒级丝滑响应，零超时准点关机下班！' }),
      Object.freeze({ id: 'bl_search_2', label: '🍊 祝缓存全中金柑甜', text: '🎁【跨组加油卡】祝琥珀金柑园硕果满枝，高峰流量稳稳当当，夜夜睡整觉不接警报！' }),
      Object.freeze({ id: 'bl_search_3', label: '🔍 祝慢查询一秒现形', text: '🎁【跨组加油卡】祝搜索组查问题永远十秒揪出根因，代码清爽好维护！' }),
    ]),
    dept_agent: Object.freeze([
      Object.freeze({ id: 'bl_agent_1', label: '🤖 祝智能体句句秒懂', text: '🎁【跨组加油卡】祝新加坡智能体组中英提问句句精准听懂，多步工具一次跑通！' }),
      Object.freeze({ id: 'bl_agent_2', label: '🌺 祝兰花园清凉早下班', text: '🎁【跨组加油卡】祝幽蓝兰花园晨露常新，跨时区联调顺顺当当，傍晚吹海风吃沙爹！' }),
      Object.freeze({ id: 'bl_agent_3', label: '🎯 祝新技能演示零翻车', text: '🎁【跨组加油卡】祝智能体新技能一次过审上线，用户好评蹭蹭涨！' }),
    ]),
    dept_growth: Object.freeze([
      Object.freeze({ id: 'bl_growth_1', label: '🍑 祝海外大单蜜桃丰收', text: '🎁【跨组加油卡】祝商业化增长组东南亚新客源源不断，转化喜报连连响！' }),
      Object.freeze({ id: 'bl_growth_2', label: '🚀 祝活动标题一稿过', text: '🎁【跨组加油卡】祝霞光蜜桃园创意泉涌，活动页不改需求、数据节节高！' }),
      Object.freeze({ id: 'bl_growth_3', label: '🧋 祝周五准点干杯拉茶', text: '🎁【跨组加油卡】祝增长组伙伴预算顺批，周五下午准点喝冰拉茶迎周末！' }),
    ]),
    dept_multimodal: Object.freeze([
      Object.freeze({ id: 'bl_mm_1', label: '💎 祝训练一次收敛省卡', text: '🎁【跨组加油卡】祝多模态大模型组训练一次跑通不炸显存，看图听音样样拿手！' }),
      Object.freeze({ id: 'bl_mm_2', label: '🎨 祝生成画面丝滑圆润', text: '🎁【跨组加油卡】祝星云蓝莓园灵感爆棚，多语言排版严丝合缝零返工！' }),
      Object.freeze({ id: 'bl_mm_3', label: '🍲 祝跑完实验吃肉骨茶', text: '🎁【跨组加油卡】祝大模型组实验曲线一路漂亮向好，准点结伴去喝热腾腾肉骨茶！' }),
    ]),
    dept_sg_local: Object.freeze([
      Object.freeze({ id: 'bl_sg_1', label: '🌴 祝狮城公假愉快免打扰', text: '🎁【跨组加油卡】祝狮城本地化合规组公假长周末安心看海度假，跨国发版一路绿灯！' }),
      Object.freeze({ id: 'bl_sg_2', label: '🥥 祝多语词条一路绿灯', text: '🎁【跨组加油卡】祝斑兰椰林茶园清香常伴，新版本审核一次秒通过！' }),
      Object.freeze({ id: 'bl_sg_3', label: '☕ 祝早上有热咖椰吐司', text: '🎁【跨组加油卡】祝狮城组伙伴每天咖椰吐司配半熟蛋元气满满，保持神仙作息！' }),
    ]),
    dept_infra: Object.freeze([
      Object.freeze({ id: 'bl_infra_1', label: '🛡️ 祝零故障稳发准点溜', text: '🎁【跨组加油卡】祝跨国云原生基建组切流丝滑零抖动，九百天零故障纪录继续刷新，天天准点溜！' }),
      Object.freeze({ id: 'bl_infra_2', label: '🌲 祝跨海专线一路畅通', text: '🎁【跨组加油卡】祝苍翠灵木松园常青，北京与新加坡机房网络飞快稳当！' }),
      Object.freeze({ id: 'bl_infra_3', label: '😴 祝周末值班静悄悄', text: '🎁【跨组加油卡】祝基建组伙伴值班手机静悄悄零提醒，一觉睡到自然醒！' }),
    ]),
  });

  function getItemMeta(itemId) {
    const ds = getDS();
    if (itemId === 'friend_token') {
      return { id: 'friend_token', icon: '🤝', name: '同心信物', nameEn: 'Friendship Token', kind: 'social', convertibleToPoints: false };
    }
    return (ds && ds.ITEMS && ds.ITEMS[itemId]) || FALLBACK_ITEMS[itemId] || null;
  }

  function getBuildingsMap() {
    const ds = getDS();
    const base = (ds && ds.BUILDINGS) || {};
    if (base.friend_kiosk && base.skill_plot) return base;
    return Object.assign({}, base, {
      ...(base.friend_kiosk ? {} : { friend_kiosk: FALLBACK_FRIEND_KIOSK }),
      ...(base.skill_plot ? {} : { skill_plot: FALLBACK_SKILL_PLOT }),
    });
  }

  // Physical company gift fallback rotation (ZERO tea/coffee vouchers!)
  const FEATURED_VOUCHER_ROTATION = Object.freeze([
    Object.freeze({
      id: 'g_desk_mat',
      icon: '🖱️',
      name: '绿洲定制大号护腕桌垫',
      originalCost: 1680,
      subsidy: 30,
      codePrefix: 'OASIS',
      venueHint: '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
      desc: '防滑包边绘本风大号桌垫，线下凭唯一兑换码找行政/BP 领实物！',
    }),
    Object.freeze({
      id: 'g_tumbler',
      icon: '🥤',
      name: '绿洲萌熊双层不锈钢保温随行杯',
      originalCost: 2280,
      subsidy: 30,
      codePrefix: 'OASIS',
      venueHint: '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
      desc: '316不锈钢长效保温随行杯，线下凭唯一兑换码找行政/BP 领实物！',
    }),
    Object.freeze({
      id: 'g_flex_late',
      icon: '🌤️',
      name: '绿洲限定贴纸包 / 雨天弹性安心卡',
      originalCost: 880,
      subsidy: 30,
      codePrefix: 'OASIS',
      venueHint: '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
      desc: '绿洲限定贴纸包或雨天弹性晚到 1 小时安心卡，凭唯一兑换码免请假领取！',
    }),
  ]);

  const REBALANCED_STORE_FLOORS = Object.freeze({
    g_flex_late: 880,
    g_grab: 880,
    g_desk_mat: 1680,
    g_tumbler: 2280,
    g_yakun: 3600,
    g_bear: 4200,
    g_spa: 5800,
    g_xm6: 8800,
    g_dji_pocket4: 8800,
    g_anc_headphone: 8800,
    g_herman_miller: 9800,
    g_ergo_chair: 9800,
    g_nordic_trip: 10800,
    g_swiss_trip: 12800,
  });

  const MVP_PHYSICAL_REWARDS_FALLBACK = Object.freeze([
    Object.freeze({
      id: 'g_grab',
      tier: 'daily',
      actionReq: 0,
      requiredLevel: 'L1',
      tierBadge: '轻享周边',
      tierTagCls: 'green',
      daysEst: 22,
      icon: '🎟️',
      name: '绿洲限定贴纸包 / 能量零食礼券',
      goalLabel: '限定贴纸能量礼券',
      cost: 880,
      stock: 45,
      codePrefix: 'OASIS',
      venueHint: '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
      desc: '稳扎稳打参与约 3–4 周即可兑换限定贴纸包或办公能量零食礼盒',
    }),
    Object.freeze({
      id: 'g_desk_mat',
      tier: 'daily',
      actionReq: 0,
      requiredLevel: 'L1',
      tierBadge: '工位实物',
      tierTagCls: 'green',
      daysEst: 42,
      icon: '🖱️',
      name: '绿洲定制大号护腕桌垫',
      goalLabel: '定制护腕桌垫',
      cost: 1680,
      stock: 40,
      codePrefix: 'OASIS',
      venueHint: '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
      desc: '防滑包边暖色绘本风超大桌垫，凭 OASIS 唯一兑换码线下找行政/BP 领实物',
    }),
    Object.freeze({
      id: 'g_tumbler',
      tier: 'monthly',
      actionReq: 0,
      requiredLevel: 'L1',
      tierBadge: '人气实用周边',
      tierTagCls: 'blue',
      daysEst: 58,
      icon: '🥤',
      name: '绿洲萌熊双层不锈钢保温随行杯',
      goalLabel: '绿洲萌熊保温随行杯',
      cost: 2280,
      stock: 35,
      codePrefix: 'OASIS',
      venueHint: '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
      desc: '316食品级不锈钢长效保温杯，坚持打卡与共创约 2 个月可兑，不问姓名工号',
    }),
    Object.freeze({
      id: 'g_yakun',
      tier: 'monthly',
      actionReq: 0,
      requiredLevel: 'L1',
      tierBadge: '主题礼盒',
      tierTagCls: 'blue',
      daysEst: 85,
      icon: '🎁',
      name: '定制主题周边礼盒',
      goalLabel: '定制主题周边礼盒',
      cost: 3600,
      stock: 25,
      codePrefix: 'OASIS',
      venueHint: '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
      desc: '高颜值定制主题周边礼盒套装，凭唯一兑换码线下领取实物',
    }),
    Object.freeze({
      id: 'g_bear',
      tier: 'monthly',
      actionReq: 0,
      requiredLevel: 'L1',
      tierBadge: '品牌限定款',
      tierTagCls: 'blue',
      daysEst: 95,
      icon: '🐻',
      name: '绿洲萌熊限定工位手办盲盒',
      goalLabel: '绿洲萌熊限定手办',
      cost: 4200,
      stock: 20,
      codePrefix: 'OASIS',
      venueHint: '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
      desc: '限量定制绿洲萌熊工位手办与文创礼盒，线下凭码找行政/BP 领实物',
    }),
    Object.freeze({
      id: 'g_spa',
      tier: 'half_year',
      actionReq: 0,
      requiredLevel: 'L1',
      tierBadge: '联名爆款',
      tierTagCls: 'amber',
      daysEst: 130,
      icon: '🎒',
      name: '品牌联名机能双肩包 / 卫衣礼盒',
      goalLabel: '联名双肩包/卫衣',
      cost: 5800,
      stock: 15,
      codePrefix: 'OASIS',
      venueHint: '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
      desc: '防泼水通勤电脑双肩包或重磅联名卫衣，凭唯一兑换码找行政/BP 领取',
    }),
    Object.freeze({
      id: 'g_xm6',
      tier: 'half_year',
      actionReq: 0,
      requiredLevel: 'L1',
      tierBadge: '旗舰外设',
      tierTagCls: 'amber',
      daysEst: 180,
      icon: '⌨️',
      name: '客制化静音机械键盘',
      goalLabel: '静音机械键盘',
      cost: 8800,
      stock: 10,
      codePrefix: 'OASIS',
      venueHint: '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
      desc: '轻音顺滑轴体配定制键帽，写代码写 Skill 手感拉满',
    }),
    Object.freeze({
      id: 'g_dji_pocket4',
      tier: 'half_year',
      actionReq: 0,
      requiredLevel: 'L1',
      tierBadge: '旗舰科技礼',
      tierTagCls: 'amber',
      daysEst: 180,
      icon: '🎧',
      name: '旗舰主动降噪头戴耳机',
      goalLabel: '旗舰降噪耳机',
      cost: 8800,
      stock: 8,
      codePrefix: 'OASIS',
      venueHint: '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
      desc: '开放工区一键开启静谧专注结界，凭唯一兑换码线下找行政/BP 领奖',
    }),
    Object.freeze({
      id: 'g_herman_miller',
      tier: 'annual',
      actionReq: 0,
      requiredLevel: 'L1',
      tierBadge: '健康重器',
      tierTagCls: 'amber',
      daysEst: 210,
      icon: '🪑',
      name: '人体工学护脊腰靠套装',
      goalLabel: '护脊腰靠套装',
      cost: 9800,
      stock: 6,
      codePrefix: 'OASIS',
      venueHint: '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
      desc: '久坐不累的护脊记忆棉腰靠与头枕套装，守护每一天健康高效状态',
    }),
  ]);

  const STORE_TIERS = Object.freeze([
    Object.freeze({ id: 'all',     label: '全部实物好礼' }),
    Object.freeze({ id: 'daily',   label: '实用轻享' }),
    Object.freeze({ id: 'monthly', label: '品牌周边' }),
    Object.freeze({ id: 'premium', label: '重磅数码礼' }),
  ]);

  const STORE_TIER_ORDER = Object.freeze({
    daily: 1,
    monthly: 2,
    half_year: 3,
    annual: 4,
  });

  // v30.0 Fallback Store Catalog (`10✨ ≈ ¥1` Anchor · Authoritative list is always read dynamically from DS.STORE_GOODS)
  const CANONICAL_STORE_GOODS = Object.freeze([
    Object.freeze({
      id: 'g_potion',
      tier: 'daily',
      actionReq: 0,
      requiredLevel: 'L1',
      tierBadge: '趣味道具',
      tierTagCls: 'green',
      daysEst: 1,
      icon: '🧪',
      name: '摸鱼替身药水',
      goalLabel: '摸鱼替身药水',
      cost: 40,
      desc: '留假人在工位乖乖敲码，真身隐身溜去海边灯塔吹风或去东门基地串门淘宝！',
    }),
    Object.freeze({
      id: 'g_boost',
      tier: 'daily',
      actionReq: 0,
      requiredLevel: 'L1',
      tierBadge: '立领产出',
      tierTagCls: 'green',
      daysEst: 1,
      icon: '⚡',
      name: '小院加速发条',
      goalLabel: '小院加速发条',
      cost: 50,
      desc: '给东门基地小楼拧紧齿轮发条，立刻多领 2 小时的房子星光（每分钟限1次）。',
    }),
    Object.freeze({
      id: 'g_flex_late',
      tier: 'daily',
      actionReq: 0,
      requiredLevel: 'L1',
      tierBadge: '暖心弹性',
      tierTagCls: 'green',
      daysEst: 22,
      icon: '🌤️',
      name: '绿洲限定贴纸包 / 雨天弹性安心卡',
      goalLabel: '限定贴纸/弹性安心卡',
      cost: 880,
      codePrefix: 'ANON-OASIS',
      venueHint: '凭一次性匿名卡号免请假领取限定贴纸包或雨天弹性晚到 1 小时安心卡',
      desc: '遇早高峰大雨别淋湿赶路，凭匿名卡免请假安心弹性晚到 1 小时或领限定贴纸！',
    }),
    Object.freeze({
      id: 'g_desk_mat',
      tier: 'daily',
      actionReq: 0,
      requiredLevel: 'L1',
      tierBadge: '工位实物',
      tierTagCls: 'green',
      daysEst: 42,
      icon: '🖱️',
      name: '绿洲定制大号护腕桌垫',
      goalLabel: '定制护腕桌垫',
      cost: 1680,
      codePrefix: 'OASIS',
      venueHint: '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
      desc: '防滑包边暖色绘本风超大桌垫，凭唯一兑换码找行政/BP 领实物！',
    }),
    Object.freeze({
      id: 'g_tumbler',
      tier: 'monthly',
      actionReq: 0,
      requiredLevel: 'L1',
      tierBadge: '实用周边',
      tierTagCls: 'blue',
      daysEst: 58,
      icon: '🥤',
      name: '绿洲萌熊双层不锈钢保温随行杯',
      goalLabel: '绿洲萌熊保温随行杯',
      cost: 2280,
      codePrefix: 'OASIS',
      venueHint: '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
      desc: '316不锈钢长效保温随行杯，坚持参与约 2 个月即可凭唯一兑换码领取实物！',
    }),
    Object.freeze({
      id: 'g_grab',
      tier: 'daily',
      actionReq: 0,
      requiredLevel: 'L1',
      tierBadge: '轻享周边',
      tierTagCls: 'green',
      daysEst: 22,
      icon: '🍿',
      name: '办公区能量零食 / 限定贴纸礼券',
      goalLabel: '能量零食贴纸礼券',
      cost: 880,
      codePrefix: 'ANON-OASIS',
      venueHint: '凭一次性匿名兑换码至办公区品牌自助礼柜领取一份元气零食或限定贴纸包',
      desc: '坚果冻干小点心与限定贴纸包精选礼盒，给下午的灵感续满电量！',
    }),
    Object.freeze({
      id: 'g_yakun',
      tier: 'monthly',
      actionReq: 2,
      requiredLevel: 'L2',
      tierBadge: '品牌周边礼盒',
      tierTagCls: 'blue',
      daysEst: 85,
      icon: '🎁',
      name: '定制主题周边礼盒',
      goalLabel: '定制主题周边礼盒',
      cost: 3600,
      codePrefix: 'ANON-OASIS',
      venueHint: '凭一次性匿名兑换码至品牌自助礼柜扫码免登记领取定制主题周边礼盒',
      desc: '高颜值定制主题周边礼盒套装，凭匿名码自助直领！',
    }),
    Object.freeze({
      id: 'g_bear',
      tier: 'monthly',
      actionReq: 3,
      requiredLevel: 'L2',
      tierBadge: '品牌限定款',
      tierTagCls: 'blue',
      daysEst: 95,
      icon: '🐻',
      name: '绿洲萌熊限定手办盲盒 / 周边礼盒',
      goalLabel: '绿洲萌熊限定手办礼盒',
      cost: 4200,
      codePrefix: 'ANON-OASIS',
      venueHint: '凭一次性匿名兑换码至行政前台或品牌周边台免登记领取限定手办礼盒',
      desc: '限量定制款绿洲萌熊工位手办与文创礼盒，凭匿名码免实名直领！',
    }),
    Object.freeze({
      id: 'g_spa',
      tier: 'half_year',
      actionReq: 4,
      requiredLevel: 'L2',
      tierBadge: '联名爆款',
      tierTagCls: 'amber',
      daysEst: 130,
      icon: '🎒',
      name: '品牌联名机能双肩包 / 卫衣礼盒',
      goalLabel: '联名机能双肩包/卫衣',
      cost: 5800,
      codePrefix: 'ANON-OASIS',
      venueHint: '凭一次性匿名兑换码至周边小程序自选机能电脑双肩包或卫衣礼盒包邮到家',
      desc: '通勤防泼水电脑双肩包与高克重联名卫衣二选一，匿名领奖不记工号！',
    }),
    Object.freeze({
      id: 'g_xm6',
      tier: 'half_year',
      actionReq: 5,
      requiredLevel: 'L2',
      tierBadge: '🔥 旗舰外设',
      tierTagCls: 'amber',
      daysEst: 180,
      icon: '⌨️',
      name: '客制化静音机械键盘',
      goalLabel: '客制化静音机械键盘',
      cost: 8800,
      codePrefix: 'ANON-OASIS',
      venueHint: '凭一次性匿名兑换码至行政前台或品牌周边台免登记抱走静音机械键盘礼盒',
      desc: '手感软弹静音的客制化无线机械键盘，敲代码写 Skill 手感拉满！',
    }),
    Object.freeze({
      id: 'g_dji_pocket4',
      tier: 'half_year',
      actionReq: 6,
      requiredLevel: 'L2',
      tierBadge: '🔥 旗舰科技礼',
      tierTagCls: 'amber',
      daysEst: 180,
      icon: '🎧',
      name: '旗舰主动降噪头戴耳机',
      goalLabel: '旗舰主动降噪耳机',
      cost: 8800,
      codePrefix: 'ANON-OASIS',
      venueHint: '凭一次性匿名兑换码至福利小程序直领旗舰降噪耳机，与匿名账号物理隔离',
      desc: '开放工区一键开启静谧专注结界，持续沉淀好工具即可匿名抱回家！',
    }),
    Object.freeze({
      id: 'g_herman_miller',
      tier: 'annual',
      actionReq: 8,
      requiredLevel: 'L3',
      tierBadge: '护腰护颈重器',
      tierTagCls: 'violet',
      daysEst: 210,
      icon: '🪑',
      name: '办公护脊套装 / 肩颈舒缓理疗卡',
      goalLabel: '办公护脊套装/理疗卡',
      cost: 9800,
      codePrefix: 'ANON-OASIS',
      venueHint: '凭一次性匿名兑换码兑换办公护脊腰靠套装或肩颈舒缓理疗次卡',
      desc: '久坐不累的护脊装备与专业肩颈放松组合，守护每一天健康高效状态！',
    }),
    Object.freeze({
      id: 'g_nordic_trip',
      tier: 'annual',
      actionReq: 10,
      requiredLevel: 'L3',
      tierBadge: '👑 人气充电假',
      tierTagCls: 'violet',
      daysEst: 230,
      icon: '🌴',
      name: '半天带薪充电假体验卡',
      goalLabel: '半天带薪充电假体验卡',
      cost: 10800,
      codePrefix: 'ANON-OASIS',
      venueHint: '凭一次性匿名兑换码兑换半天带薪充电假额度，避开排期高峰安心休息充能',
      desc: '挑一个阳光明媚的下午安心放空充能，致敬踏实分享的季度共创伙伴！',
    }),
    Object.freeze({
      id: 'g_swiss_trip',
      tier: 'annual',
      actionReq: 12,
      requiredLevel: 'L3',
      tierBadge: '👑 季度重磅大奖',
      tierTagCls: 'violet',
      daysEst: 260,
      icon: '🎉',
      name: '高额星享礼卡 / 团队欢聚基金券',
      goalLabel: '高额星享礼卡/欢聚基金',
      cost: 12800,
      codePrefix: 'ANON-OASIS',
      venueHint: '凭一次性匿名兑换码至周边台兑换高额通用星享礼卡或小队欢聚基金券',
      desc: '季度共创巅峰礼遇！高额通用礼卡或与并肩作战的小伙伴共赴一场欢聚！',
    }),
  ]);

  const CANONICAL_STORE_GOODS_MAP = Object.freeze(
    CANONICAL_STORE_GOODS.reduce((acc, g) => {
      acc[g.id] = g;
      return acc;
    }, {})
  );

  // Anonymous unlinkable claim code generator (`OASIS-XXXX-XXXX`), omitting ambiguous I/O/L/0/1
  function makeAnonymousClaimCode() {
    const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const seg = () => {
      let s = '';
      for (let i = 0; i < 4; i++) {
        s += alphabet[Math.floor(Math.random() * alphabet.length)];
      }
      return s;
    };
    return `OASIS-${seg()}-${seg()}`;
  }

  function formatPointsNum(n) {
    const val = Math.max(0, Math.floor(Number(n) || 0));
    return String(val).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function shortStoreTitle(g) {
    const raw = sanitizeVisibleBadgeText(humanize((g && (g.name || g.goalLabel)) || ''));
    const clean = raw
      .replace(/（[^）]*）/g, '')
      .replace(/\([^)]*\)/g, '')
      .replace(/^绿洲/, '')
      .replace(/^国际化/, '')
      .replace(/^市场/, '')
      .replace(/旗舰主动降噪头戴耳机/, '旗舰降噪耳机')
      .replace(/旗舰主动降噪耳机/, '旗舰降噪耳机')
      .replace(/旗舰人体工学护脊办公椅/, '人体工学护脊椅')
      .replace(/人体工学护脊椅\s*\/\s*颈椎舒缓套装/, '人体工学护脊椅')
      .replace(/品牌联名机能双肩包\s*\/\s*卫衣礼盒/, '联名双肩包/卫衣')
      .replace(/品牌定制保温杯\s*\/\s*帆布袋/, '品牌保温杯/袋')
      .replace(/团队年度定制团建与星享礼遇基金券/, '年度团建基金券')
      .replace(/团队年度礼遇基金券/, '年度礼遇基金券')
      .replace(/雨天弹性晚到\s*1\s*小时安心卡/, '弹性晚到安心卡')
      .replace(/恶劣天气弹性晚到安心卡/, '弹性晚到安心卡')
      .replace(/办公区能量零食盲盒券/, '能量零食盲盒券')
      .replace(/品牌年度旗舰数码大礼包/, '旗舰数码大礼包')
      .replace(/绿洲萌熊客制化静音机械键盘/, '客制化静音键盘')
      .replace(/品牌客制化静音机械键盘/, '客制化静音键盘')
      .replace(/现磨办公咖啡券/, '现磨咖啡券')
      .replace(/鲜萃轻乳茶饮券/, '鲜萃轻乳茶券')
      .replace(/通用通勤出行补贴券/, '通勤出行补贴券')
      .replace(/办公肩颈放松理疗券/, '肩颈放松理疗券')
      .replace(/极客双屏桌面效率套装/, '双屏桌面套装')
      .trim();
    return clean || raw || '精选好礼';
  }

  function shortStoreSubtitle(g, isFeatRow) {
    if (isFeatRow) return '今日补贴 -30✨ · 匿名核销码';
    const name = sanitizeVisibleBadgeText(humanize((g && g.name) || ''));
    if (/替身药水/.test(name)) return '隐身溜达 · 随身百宝箱';
    if (/加速发条/.test(name)) return '立领2h基地产出 · 每日2次';
    if (/咖啡/.test(name)) return '现磨冰热咖啡 · 匿名核销码';
    if (/奶茶|轻乳茶|茶饮/.test(name)) return '原叶鲜奶茶 · 匿名核销码';
    if (/保温杯|随行杯|帆布袋/.test(name)) return '定制随行周边 · 匿名核销码';
    if (/晚到|弹性/.test(name)) return '免请假晚到1h · 匿名卡号';
    if (/零食/.test(name)) return '元气零食盲盒 · 匿名核销码';
    if (/通勤|打车/.test(name)) return '通勤打车抵扣 · 匿名核销码';
    if (/手办/.test(name)) return '品牌限定手办 · 匿名核销码';
    if (/双肩包|卫衣/.test(name)) return '限定服饰箱包 · 匿名核销码';
    if (/键盘/.test(name)) return '静音机械轴体 · 匿名核销码';
    if (/理疗|舒压/.test(name)) return '60分钟肩颈理疗 · 匿名预约';
    if (/降噪|耳机/.test(name)) return '主动降噪 · 匿名核销码';
    if (/护脊|工学/.test(name)) return '护腰护颈办公椅 · 匿名核销码';
    if (/数码|双屏|效率套装/.test(name)) return '旗舰效率外设 · 匿名核销码';
    if (/团建|基金/.test(name)) return '团队庆功基金 · 匿名核销码';
    const rawDesc = sanitizeVisibleBadgeText(humanize((g && g.desc) || ''));
    return rawDesc || '市场品牌礼遇 · 匿名核销码';
  }

  function compactBadgeLockText(requiredLevel) {
    const id = normalizePizzaLevel(requiredLevel);
    if (id === 'L3') return '🔒 需 3阶·宗师';
    if (id === 'L2') return '🔒 需 2阶·巧匠';
    return '🔒 需 1阶·新芽';
  }

  function requiredTierTagText(requiredLevel) {
    const id = normalizePizzaLevel(requiredLevel);
    if (id === 'L3') return '👑 需 3阶·宗师';
    if (id === 'L2') return '🌟 需 2阶·巧匠';
    return '🌱 1阶可兑';
  }

  function normalizeStoreTier(rawTier, cost, fallbackTier) {
    const t = String(rawTier || '').trim().toLowerCase();
    if (t === 'daily' || t === 'day') return 'daily';
    if (t === 'monthly' || t === 'month') return 'monthly';
    if (t === 'half_year' || t === 'halfyear' || t === 'half-year' || t === 'semiannual') return 'half_year';
    if (t === 'annual' || t === 'yearly' || t === 'year' || t === 'dream') return 'annual';
    if (fallbackTier && STORE_TIER_ORDER[fallbackTier]) return fallbackTier;
    const c = Number(cost) || 0;
    if (c <= 650) return 'daily';
    if (c <= 1800) return 'monthly';
    if (c <= 5500) return 'half_year';
    return 'annual';
  }

  function defaultTierBadgeForGood(tier, cost) {
    if (tier === 'daily') return '当日可兑';
    const est = Math.max(2, Math.round((Number(cost) || 3600) / 300));
    if (tier === 'monthly') return '精选周边';
    if (tier === 'half_year') return '🔥重磅外设';
    return est >= 200 ? '👑年度礼遇' : '👑宗师好礼';
  }

  function defaultTierTagCls(tier) {
    if (tier === 'daily') return 'green';
    if (tier === 'monthly') return 'blue';
    if (tier === 'half_year') return 'amber';
    return 'violet';
  }

  function defaultActionReqForGood(tier, goodId) {
    if (tier === 'daily') return 0;
    if (tier === 'monthly') return 3;
    if (tier === 'half_year') return 12;
    if (tier === 'annual') return 24;
    if (goodId === 'g_team_fund' || goodId === 'g_ai_desk_kit') return 24;
    if (goodId === 'g_anc_headphone' || goodId === 'g_ergo_chair') return 12;
    return 0;
  }

  function defaultRequiredLevelForGood(tier, goodId) {
    if (tier === 'annual' || goodId === 'g_team_fund' || goodId === 'g_ai_desk_kit') return 'L3';
    if (tier === 'half_year' || tier === 'monthly' || goodId === 'g_anc_headphone' || goodId === 'g_ergo_chair') return 'L2';
    return 'L1';
  }

  function isBlockedBeverageVoucher(g) {
    if (!g || typeof g !== 'object') return false;
    const id = String(g.id || '').toLowerCase();
    return id === 'g_chagee' || id === 'g_coffee';
  }

  function resolveStoreGoodCategory(g) {
    if (!g || typeof g !== 'object') return 'physical';
    const rawCat = String(g.category || '').trim().toLowerCase();
    if (rawCat === 'tickets' || rawCat === 'ticket' || g.grantType === 'legendary_pet_ticket') return 'tickets';
    if (rawCat === 'outfits' || rawCat === 'outfit' || g.grantType === 'legendary_outfit') return 'outfits';
    return 'physical';
  }

  function getStoreGoods() {
    const ds = getDS();
    const coreGoods = (ds && typeof ds.getLiveStoreGoods === 'function')
      ? ds.getLiveStoreGoods()
      : (Array.isArray(ds && ds.STORE_GOODS) ? ds.STORE_GOODS : []);

    if (global.OASIS_MVP_MODE) {
      const mvpSrc = (Array.isArray(runtime.mvpRewardsCatalog) && runtime.mvpRewardsCatalog.length > 0)
        ? runtime.mvpRewardsCatalog
        : MVP_PHYSICAL_REWARDS_FALLBACK;
      const mergedMap = new Map();
      // 1. Seed all core goods (including Royal Tickets, 5★ Legendary Outfits, Coffee & Nanyang Tea, Tumbler, Keyboards, ANC)
      coreGoods.forEach(cg => {
        if (!cg || !cg.id || cg.id === 'friend_token' || cg.id === 'g_token' || isBlockedBeverageVoucher(cg)) return;
        mergedMap.set(String(cg.id), Object.assign({}, cg));
      });
      // 2. Overlay live server / MVP physical catalog metadata (stock, updated titles/costs)
      mvpSrc.forEach(mg => {
        if (!mg || !mg.id || isBlockedBeverageVoucher(mg)) return;
        const prev = mergedMap.get(String(mg.id)) || {};
        mergedMap.set(String(mg.id), Object.assign({}, prev, mg, {
          category: resolveStoreGoodCategory(prev.category ? prev : mg),
          grantType: prev.grantType || mg.grantType,
          grantCount: prev.grantCount || mg.grantCount,
          outfitId: prev.outfitId || mg.outfitId,
          rarity: prev.rarity || mg.rarity,
        }));
      });

      const catRank = { tickets: 1, outfits: 2, physical: 3 };
      return Array.from(mergedMap.values())
        .map(g => {
          const category = resolveStoreGoodCategory(g);
          const isVirtualPrestige = category === 'tickets' || category === 'outfits' || g.id === 'g_potion' || g.id === 'g_boost';
          const floorCost = isVirtualPrestige ? 0 : (REBALANCED_STORE_FLOORS[String(g.id)] || 0);
          const rawCost = Math.max(1, Math.floor(Number(g.cost ?? g.starlightCost ?? g.points ?? g.price ?? 880)));
          const cost = Math.max(floorCost, rawCost);
          const tier = normalizeStoreTier(g.tier, cost, 'daily');
          return Object.assign({}, g, {
            id: String(g.id),
            category,
            grantType: g.grantType || (category === 'tickets' ? 'legendary_pet_ticket' : (category === 'outfits' ? 'legendary_outfit' : 'physical_voucher')),
            grantCount: g.grantCount ? Math.max(1, Math.floor(Number(g.grantCount))) : undefined,
            outfitId: g.outfitId || undefined,
            rarity: g.rarity || (category === 'tickets' || category === 'outfits' || cost >= 5000 ? 'SSR' : (cost >= 1500 ? 'SR' : 'R')),
            icon: g.icon || g.emoji || '🎁',
            name: String(g.name || g.title || g.id),
            goalLabel: String(g.goalLabel || g.name || g.title || g.id),
            cost,
            tier,
            actionReq: 0,
            requiredLevel: 'L1',
            tierBadge: g.tierBadge || g.badge || (category === 'tickets' ? 'SSR 契约券' : (category === 'outfits' ? '5★ 传说神装' : '实物豪礼')),
            tierTagCls: g.tierTagCls || defaultTierTagCls(tier),
            daysEst: Math.max(1, Math.round(cost / 200)),
            codePrefix: 'OASIS',
            stock: Number.isFinite(Number(g.stock ?? g.remainingStock)) ? Math.max(0, Math.floor(Number(g.stock ?? g.remainingStock))) : undefined,
            venueHint: g.venueHint || '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
            desc: g.desc || g.description || '线下凭 OASIS 唯一兑换码找行政/BP 领奖，全程不问姓名工号！',
          });
        })
        .sort((a, b) => {
          const ca = catRank[a.category] || 9;
          const cb = catRank[b.category] || 9;
          if (ca !== cb) return ca - cb;
          return (Number(a.cost) || 0) - (Number(b.cost) || 0);
        });
    }

    const rawList = coreGoods;
    const byId = new Map();

    if (rawList.length > 0) {
      // Authoritatively read item names/catalog dynamically from DS.STORE_GOODS
      rawList.forEach(g => {
        if (!g || !g.id || g.id === 'friend_token' || g.id === 'g_token' || isBlockedBeverageVoucher(g)) return;
        const canon = CANONICAL_STORE_GOODS_MAP[g.id] || null;
        const floorCost = REBALANCED_STORE_FLOORS[String(g.id)] || 0;
        const cost = Math.max(floorCost, Math.max(1, Math.floor(Number(g.cost ?? (canon && canon.cost) ?? 100))));
        const tier = normalizeStoreTier(g.tier || g.category, cost, canon && canon.tier);
        const actionReqRaw = g.actionReq ?? (canon ? canon.actionReq : undefined);
        const actionReq = actionReqRaw !== undefined && actionReqRaw !== null && Number.isFinite(Number(actionReqRaw))
          ? Math.max(0, Math.floor(Number(actionReqRaw)))
          : defaultActionReqForGood(tier, g.id);
        const rawReqLvl = g.requiredLevel || g.levelReq || g.badgeReq || (canon && canon.requiredLevel) || '';
        const requiredLevel = rawReqLvl ? normalizePizzaLevel(rawReqLvl) : defaultRequiredLevelForGood(tier, g.id);
        byId.set(g.id, Object.assign({}, canon || {}, g, {
          id: g.id,
          icon: g.icon || (canon && canon.icon) || '🎁',
          name: g.name || (canon && canon.name) || g.id,
          goalLabel: g.goalLabel || g.name || (canon && canon.goalLabel) || g.id,
          cost,
          tier,
          actionReq,
          requiredLevel,
          tierBadge: g.tierBadge || g.badge || (canon && canon.tierBadge) || defaultTierBadgeForGood(tier, cost),
          tierTagCls: g.tierTagCls || (canon && canon.tierTagCls) || defaultTierTagCls(tier),
          daysEst: Number(g.daysEst || g.estDays || (canon && canon.daysEst) || Math.max(1, Math.round(cost / 300))),
          codePrefix: g.codePrefix || 'OASIS',
          venueHint: g.venueHint || (canon && canon.venueHint) || '线下凭此码找行政/BP 领奖，全程不问姓名工号！',
          desc: g.desc || (canon && canon.desc) || '',
        }));
      });
    } else {
      CANONICAL_STORE_GOODS.forEach(canon => {
        if (isBlockedBeverageVoucher(canon)) return;
        byId.set(canon.id, Object.assign({
          requiredLevel: defaultRequiredLevelForGood(canon.tier, canon.id),
        }, canon));
      });
    }

    return Array.from(byId.values()).sort((a, b) => {
      const ta = STORE_TIER_ORDER[a.tier] || 99;
      const tb = STORE_TIER_ORDER[b.tier] || 99;
      if (ta !== tb) return ta - tb;
      return (Number(a.cost) || 0) - (Number(b.cost) || 0);
    });
  }

  function pickPrimaryGoalGood(goodsList) {
    const list = Array.isArray(goodsList) && goodsList.length > 0 ? goodsList : getStoreGoods();
    return list.find(g => g && /降噪耳机|headphone|anc/i.test(`${g.id} ${g.name} ${g.goalLabel || ''}`))
      || list.find(g => g && g.tier === 'half_year')
      || list.find(g => g && g.tier === 'monthly')
      || list[0]
      || CANONICAL_STORE_GOODS.find(g => g.id === 'g_anc_headphone')
      || CANONICAL_STORE_GOODS[0];
  }

  function pickAnnualGoalGood(goodsList) {
    const list = Array.isArray(goodsList) && goodsList.length > 0 ? goodsList : getStoreGoods();
    return list.find(g => g && /年度礼遇|基金券|team_fund/i.test(`${g.id} ${g.name} ${g.goalLabel || ''}`))
      || list.filter(g => g && g.tier === 'annual').slice(-1)[0]
      || list[list.length - 1]
      || CANONICAL_STORE_GOODS.find(g => g.id === 'g_team_fund')
      || CANONICAL_STORE_GOODS[CANONICAL_STORE_GOODS.length - 1];
  }

  function getPadsLayout() {
    const ds = getDS();
    if (ds && Array.isArray(ds.WORKSHOP_PADS) && ds.WORKSHOP_PADS.length >= NUM_GARDEN_PADS) {
      return ds.WORKSHOP_PADS;
    }
    return FARM_16_PLOTS;
  }

  const ALCHEMY_RECIPES = Object.freeze({
    amber: {
      id: 'amber',
      titleZh: '合成 1 颗 💎紫水晶',
      descZh: '叶子和露水攒多了？丢进炉子熬成亮晶晶的紫水晶，盖好房子用得上！',
      inputs: { leaf: 3, dew: 2 },
      output: { item: 'amber', qty: 1 },
      btnCls: 'violet',
      btnLabel: '🔥 熬 1 颗 💎紫水晶',
    },
    blueprint: {
      id: 'blueprint',
      titleZh: '画 1 张 📜升级图纸',
      descZh: '小工坊升满 3 级必须用它！多画几张还能找跨部门游走商人·老墨跟全司同事互换好东西！',
      inputs: { wood: 2, amber: 1 },
      output: { item: 'blueprint', qty: 1 },
      btnCls: 'blue',
      btnLabel: '📐 画 1 张 📜升级图纸',
    },
    dew: {
      id: 'dew',
      titleZh: '收集 2 滴 💧早晨露水',
      descZh: '缺露水升级小楼？把多余的木头和新鲜叶子烘一烘就能攒出露水啦！',
      inputs: { wood: 1, leaf: 2 },
      output: { item: 'dew', qty: 2 },
      btnCls: 'emerald',
      btnLabel: '💧 攒 2 滴 💧露水',
    },
  });

  // v20.0 New Pizza Team Three Roles & Built-in Cross-Department AI Workflow Market Items
  const PIZZA_ROLES = Object.freeze([
    Object.freeze({
      id: 'ProdBuilder',
      badge: '🚀 ProdBuilder',
      tagCls: 'blue',
      presets: Object.freeze([
        Object.freeze({
          key: 'pb_proto',
          label: '⚡ 需求30秒出原型单',
          title: '一句话需求直出可交互原型与中英双语验收 Checklist',
          body: '请作为 ProdBuilder 把下面这段需求拆成：1) 核心交互主路径 3 步；2) 异常空状态与新加坡中英双语友好提示；3) 上线前 5 项打勾验收单：\n【粘贴原始需求】',
        }),
        Object.freeze({
          key: 'pb_pixel',
          label: '🎨 走查像素找不同流',
          title: '设计稿 vs 实机截图像素偏差与多语种撑爆自动巡检',
          body: '请逐项比对设计稿与实机截图的字号、圆角、间距偏差，并标出翻译成英文/马来文后易换行撑破容器的按钮词条：\n【附上页面说明】',
        }),
      ]),
    }),
    Object.freeze({
      id: 'Architect',
      badge: '🏗️ Architect',
      tagCls: 'violet',
      presets: Object.freeze([
        Object.freeze({
          key: 'arch_trace',
          label: '🔍 双机房慢查询定位',
          title: '跨国双机房慢查询与连接泄漏 10 秒根因定位 Agent',
          body: '请作为 Architect 分析以下报错与耗时轨迹，区分北京/新加坡跨海网络时延、锁等待与缓存击穿，给出零停机修复方案：\n【粘贴日志片段】',
        }),
        Object.freeze({
          key: 'arch_guard',
          label: '🛡️ 发版防雪崩自检流',
          title: '大流量接口发版前防击穿、超时降级与一键回退红线单',
          body: '请检查以下上线变更：1) 热点缓存防击穿；2) 下游超时兜底默认值；3) 跨国合规脱敏与一键回退红线：\n【粘贴变更摘要】',
        }),
      ]),
    }),
    Object.freeze({
      id: 'BizDriver',
      badge: '🧭 BizDriver',
      tagCls: 'amber',
      presets: Object.freeze([
        Object.freeze({
          key: 'biz_growth',
          label: '📈 东南亚高转化实验卡',
          title: '新马节庆用户痛点洞察与 5 组去官腔高转化文案工作流',
          body: '请作为 BizDriver 结合东南亚日常语境，为以下新功能生成 5 组朋友安利式短标题、首屏漏斗卡点诊断与 A/B 实验假设：\n【粘贴功能亮点】',
        }),
        Object.freeze({
          key: 'biz_roi',
          label: '📊 十分钟干货复盘战报',
          title: '不堆虚词的业务数据三段式复盘与下周增长动作生成器',
          body: '请根据以下数据变化输出三段式干货小结：「验证有效的 2 个抓手、最大流失卡点、下周直接落地的 1 项迭代」：\n【粘贴核心数据】',
        }),
      ]),
    }),
  ]);

  const FALLBACK_AI_WORKFLOW_ITEMS = Object.freeze([
    Object.freeze({
      id: 'aw_pb_proto_sg',
      role: 'ProdBuilder',
      kind: 'Agent 工作流',
      deptName: '新加坡智能体组',
      author: '南洋水獭 #18',
      title: '一句话需求直出可交互原型与中英双语验收单',
      desc: '输入口头模糊需求，自动生成 3 步交互骨架、中英混杂口语兜底话术与上线自检表。',
      body: '请作为 ProdBuilder 把下面这段需求拆成：1) 核心交互主路径 3 步；2) 新加坡中英口语异常兜底话术；3) 可直接打勾的 5 项验收标准：\n【粘贴原始需求】',
      reuses: 46,
    }),
    Object.freeze({
      id: 'aw_arch_trace_10s',
      role: 'Architect',
      kind: '排障 Agent',
      deptName: '搜索架构组',
      author: '毫秒三花猫 #29',
      title: '跨国双机房慢查询与缓存击穿 10 秒根因定位流',
      desc: '自动区分新加坡与北京机房网络时延、锁等待和热点缓存失效，附一行安全验证命令。',
      body: '请作为 Architect 分析下面这段线上耗时与报错日志，按「跨机房时延 / 排队锁等待 / 缓存击穿」排出前 2 个根因并给出零中断修复写法：\n【粘贴日志片段】',
      reuses: 61,
    }),
    Object.freeze({
      id: 'aw_biz_sea_ab',
      role: 'BizDriver',
      kind: '增长 Workflow',
      deptName: '商业化增长组',
      author: '霞光柴犬 #63',
      title: '东南亚节庆痛点洞察 + 5 组朋友式高转化实验卡',
      desc: '拒绝生硬口号，结合新马日常聊天语境一键产出 5 组短标题、配图建议与漏斗止损点。',
      body: '请作为 BizDriver 结合新马用户聊天习惯，针对下面这个产品亮点生成 5 组自然安利短标题（≤18字）及首屏转化实验方案：\n【粘贴功能亮点】',
      reuses: 39,
    }),
    Object.freeze({
      id: 'aw_pb_ui_guard',
      role: 'ProdBuilder',
      kind: '视觉走查流',
      deptName: '多模态模型组',
      author: '星云卡皮巴拉 #12',
      title: '设计稿 vs 实机截图自动找像素偏差与外文撑爆检测',
      desc: '一键核对圆角留白字号偏差，提前揪出翻成英文/马来文会折行遮挡的按钮文案。',
      body: '请对比设计稿与实机截图，列出圆角、留白、字号粗细不一致项，并检查哪些文案翻译成英文/马来文后容易超长撑爆：\n【附上截图或文案】',
      reuses: 35,
    }),
    Object.freeze({
      id: 'aw_arch_sg_pdpa',
      role: 'Architect',
      kind: '合规守卫流',
      deptName: '狮城本地化组',
      author: '斑兰白兔 #35',
      title: '发版前 30 秒新加坡隐私脱敏与公假异步免打扰巡检',
      desc: '自动扫描准证号/手机号掩码遗漏与公休假跨时区推送免打扰规则。',
      body: '请对照新加坡个人资料保护与作息规范，快速巡检以下功能：1) 准证号/手机号日志脱敏；2) 定时消息是否避开法定公假并支持异步跟进办妥：\n【粘贴功能说明】',
      reuses: 52,
    }),
    Object.freeze({
      id: 'aw_biz_cloud_roi',
      role: 'BizDriver',
      kind: '经营战报秘籍',
      deptName: '云原生基建组',
      author: '松林小熊猫 #07',
      title: '把技术稳定性与降本数据自动译成业务一页纸 ROI 战报',
      desc: '将机房省卡、延迟下降自动转化为业务听得懂的留存收益与下季度资源投入建议。',
      body: '请作为 BizDriver 将以下技术优化指标转化为一页纸业务价值简报：「用户体验提升点、直接节省成本、下阶段可放大的业务场景」：\n【粘贴技术指标】',
      reuses: 33,
    }),
  ]);

  // Friendly cross-department wandering-merchant stall replenishment pool
  const MARKET_REPLENISH_POOL = Object.freeze([
    { trader: '隔壁组·夜猫子水獭 #41', giveItem: 'amber',     giveQty: 1, wantItem: 'dew',   wantQty: 3 },
    { trader: '楼上组·摸鱼小熊猫 #62', giveItem: 'wood',      giveQty: 3, wantItem: 'leaf',  wantQty: 3 },
    { trader: '狮城组·加班柴犬 #29',   giveItem: 'blueprint', giveQty: 1, wantItem: 'amber', wantQty: 2 },
    { trader: '搜索组·好奇三花猫 #84', giveItem: 'potion',    giveQty: 1, wantItem: 'dew',   wantQty: 3 },
    { trader: '产品组·热心卡皮巴拉 #15', giveItem: 'blueprint', giveQty: 1, wantItem: 'leaf', wantQty: 5 },
    { trader: '基建组·早起水獭 #67',   giveItem: 'dew',       giveQty: 3, wantItem: 'leaf',  wantQty: 3 },
    { trader: '茶园组·采茶白兔 #32',   giveItem: 'leaf',      giveQty: 4, wantItem: 'dew',   wantQty: 2 },
  ]);

  // Missing-Material Instant Filter Capsules in Wandering Merchant Swap Tab (pure barter, zero points)
  const BAZAAR_MAT_FILTERS = Object.freeze([
    Object.freeze({ id: 'all',       icon: '🌟', label: '全部' }),
    Object.freeze({ id: 'wood',      icon: '🪵', label: '🪵木头' }),
    Object.freeze({ id: 'leaf',      icon: '🍃', label: '🍃绿叶' }),
    Object.freeze({ id: 'dew',       icon: '💧', label: '💧露水' }),
    Object.freeze({ id: 'amber',     icon: '💎', label: '💎紫水晶' }),
    Object.freeze({ id: 'blueprint', icon: '📜', label: '📜图纸' }),
  ]);

  const COZY_LEAF_STALL_TEMPLATE = Object.freeze({
    id: 'm_leaf_cozy',
    trader: '采茶白兔 #32（茶园组）',
    giveItem: 'leaf',
    giveQty: 4,
    wantItem: 'dew',
    wantQty: 2,
    mine: false,
    bargained: false,
  });

  const HAGGLE_SUCCESS_LINES = Object.freeze([
    '「得嘞！游走商人老墨一拍大腿：都是各部门基地赶下班的同路人，少收你 1 个，拿走拿走！」',
    '「摊主挠挠头笑了：行吧行吧，给你抹掉 1 个零头，下次有多的叶子记得再来老墨这儿互换！」',
    '「砍价成功！对方痛快点头：少给 1 个交个朋友，全司基地实时连通集市从不问谁坐哪个工位！」',
  ]);

  const HAGGLE_HOLD_LINES = Object.freeze([
    '「老墨摆摆手：哎哟客官，这可是人家攒了好几天的压箱底宝贝，真不能再少啦！」',
    '「摊主抱紧小木箱直摇头：隔壁基地刚来问过价呢，实在价不刀咯！」',
  ]);

  // v23.0 Step-Tier Growth Mapping (Internal keys 'L1'|'L2'|'L3' -> Visible 1阶/2阶/3阶, Zero Rank Letters!)
  const PIZZA_LEVEL_ORDER = Object.freeze({ L1: 1, L2: 2, L3: 3 });
  const PIZZA_LEVEL_META = Object.freeze({
    L1: Object.freeze({
      id: 'L1',
      tierNum: 1,
      badgeKey: 'badge_explorer',
      order: 1,
      shortLabel: '🌱 1阶·新芽',
      badge: '🌱 1阶·新芽',
      tagCls: 'green',
      desc: '初阶新芽 · 日常咖啡茶饮与随行周边 0 门槛直接兑',
    }),
    L2: Object.freeze({
      id: 'L2',
      tierNum: 2,
      badgeKey: 'badge_artisan',
      order: 2,
      shortLabel: '🌟 2阶·巧匠',
      badge: '🌟 2阶·巧匠',
      tagCls: 'blue',
      desc: '进阶巧匠 · 把好用的方法做成防踩坑工具包，解锁限定卫衣、静音键盘与降噪耳机',
    }),
    L3: Object.freeze({
      id: 'L3',
      tierNum: 3,
      badgeKey: 'badge_master',
      order: 3,
      shortLabel: '👑 3阶·宗师',
      badge: '👑 3阶·宗师',
      tagCls: 'amber',
      desc: '高阶宗师 · 贡献全司通用的高质量工具包，解锁双屏效率套装与团队年度礼遇',
    }),
  });

  // v23.0 1-Click Plain-Talk Demo Templates for Lao Mo (`✨ 填入高分示范`)
  const HIGH_SCORE_DEMO_TEMPLATES = Object.freeze({
    ProdBuilder: Object.freeze({
      title: '多语种客服对话自动整理与防瞎编兜底工具包',
      body: '【省了多少工夫】帮东南亚中英夹杂咨询自动分类并整理回复草稿，首次回复快了一大半，89% 常见问题一次搞定。\n【防踩坑兜底】拿不准价格或政策时绝不乱报数字，自动礼貌提示转人工客服；网络超时 2 秒自动发暖心等待提示。\n【别的组怎么直接用】已打包成开箱即用的说明文档与规则表，兄弟小队下载解压改两行配置就能直接用。',
    }),
    Architect: Object.freeze({
      title: '跨国双机房接口超时自动切备用通道与敏感信息打码套件',
      body: '【省了多少工夫】解决北京与新加坡跨海调用偶尔卡顿的问题，接口慢查询少了一半多，还省下三成闲置机器开销。\n【防踩坑兜底】上游卡住超过 2.5 秒自动切备用轻量回复，手机号与证件号进日志前自动打星号脱敏，出错可一键退回旧版。\n【别的组怎么直接用】已整理成通用配置包与自查清单，6 大研发组拿过去挂上就能跑。',
    }),
    BizDriver: Object.freeze({
      title: '东南亚新活动真实留存体检与去官腔文案工具包',
      body: '【省了多少工夫】把新马节庆卖点提炼、朋友式自然短标题和活动复盘串成顺手清单，首周真实转化提升 26%，复盘从两天缩到一刻钟。\n【防踩坑兜底】人数太少或碰到刷量羊毛党时自动标黄提醒，防止看着假热闹盲目全量推广，同时自动检查当地禁用词。\n【别的组怎么直接用】已整理成通用活动自检包，各业务小队下载后填上自家产品名就能直接用。',
    }),
  });

  // v23.0 Knowledge Art Gallery Presets (`80% 淘汰率` vs `Top 20% 👑 已售` plain-talk test)
  const GALLERY_TEST_PRESETS = Object.freeze({
    reject: Object.freeze({
      role: 'ProdBuilder',
      title: '帮我润色每周工作周报措辞',
      content: '平时写周报比较慢，现在把几条流水账贴进去润色一下，大概省了十分钟。',
    }),
    crown: Object.freeze({
      role: 'Architect',
      title: '跨部门通用防瞎编底价红线与发版前 30 秒自查套件',
      content: '面向多个业务小队打磨的通用防踩坑工具包：1) 真实省事效果：把线上乱报价和格式出错压到接近零，发版前检查快了 4 倍，连续四个月稳稳当当零事故；2) 异常情况兜底：遇到活动卡顿或算不出价格时自动锁死底价红线并提示「正在核对价格」，下游超时 2 秒平滑切备用提示；3) 跨组开箱即用：自带 50 条常见踩坑测试题与 3 步接入说明，任何小队一键下载 .zip 就能直接用。',
    }),
  });

  // v23.0 6 Gilded Hall-of-Fame Gallery Exhibits Fallback (`👑 殿堂典藏 · 已售` · Plain Talk)
  const FALLBACK_GALLERY_EXHIBITS = Object.freeze([
    Object.freeze({
      id: 'gal_ex_arch_guardrail',
      role: 'Architect',
      deptName: '搜索架构组 × 智能体组',
      author: '毫秒三花猫 #29',
      title: '跨国双机房防乱报底价红线与 2.5 秒超时自动兜底器',
      auctionPrice: 310,
      soldBadge: '👑 殿堂典藏 · 已售',
      errorFlowHighlight: '防坑亮点：返回格式不对自动重算 1 次，超时 2.5 秒无感切友好提示，连续半年零事故。',
      desc: '包含跨海接口超时保护、手机号证件号自动打码与 50 组常见踩坑测试题，后端小队下载即用。',
      template: '【跨组复用模板 · 防瞎编与超时兜底】\n1. 严格按约定字段返回结果，严禁低于底价红线；\n2. 若信息不全或没把握，固定返回 {"fallback":true,"safeReply":"正在为您核对最新价格，请稍候"}；\n3. 超过 2500ms 自动切本地友好提示并记下排查单号。',
      reuses: 84,
    }),
    Object.freeze({
      id: 'gal_ex_pb_voice_flow',
      role: 'ProdBuilder',
      deptName: '语音输入 × 社区小队',
      author: '南洋水獭 #18',
      title: '东南亚中英口语混杂需求拆解与弱网断句自动续写包',
      auctionPrice: 285,
      soldBadge: '👑 殿堂典藏 · 已售',
      errorFlowHighlight: '防坑亮点：地铁信号差语音断掉时自动保住前半句草稿并温和追问，中途放弃的人少了六成。',
      desc: '输入一句话模糊想法，一刻钟理清 3 步主流程、信号差兜底提示与上线前 5 项打勾检查表。',
      template: '【跨组复用模板 · 多语口语体验包】\n请针对以下东南亚场景整理：1) 3步最简操作路径；2) 弱网超时或口语没听清时的中英双语温和追问；3) 按钮换英文马来文防超长遮挡检查表：\n【粘贴需求】',
      reuses: 72,
    }),
    Object.freeze({
      id: 'gal_ex_biz_sea_funnel',
      role: 'BizDriver',
      deptName: '商业化增长组',
      author: '霞光柴犬 #63',
      title: '新活动流失卡点体检与防刷量假热闹核对工具包',
      auctionPrice: 268,
      soldBadge: '👑 殿堂典藏 · 已售',
      errorFlowHighlight: '防坑亮点：参与人数太少或混入异常刷量时自动标黄提醒，避免盲目全量推开，首周真实留存涨 24%。',
      desc: '已在多个海外产品验证，一键生成像朋友聊天一样自然的短标题与止损红线表。',
      template: '【跨组复用模板 · 流失体检与防假热闹】\n请分析这组活动数据：1) 找出用户走掉最多的 2 个繁琐步骤；2) 检查参与人数是否够多、有没有异常刷量混入；3) 给出下周就能试的 2 个轻巧改法：\n【粘贴数据】',
      reuses: 65,
    }),
    Object.freeze({
      id: 'gal_ex_arch_rag_eval',
      role: 'Architect',
      deptName: '多模态大模型组',
      author: '星云卡皮巴拉 #12',
      title: '知识库查不到准信时礼貌拒答防胡编流水线',
      auctionPrice: 246,
      soldBadge: '👑 殿堂典藏 · 已售',
      errorFlowHighlight: '防坑亮点：资料库里没写清楚的数字绝不硬凑瞎编，自动礼貌说明并转人工，回答靠谱率升至 93%。',
      desc: '自带 40 道多语种容易问懵的测试题，每次更新资料库自动跑一遍看有没有退步。',
      template: '【跨组复用模板 · 资料库防胡编规则】\n只根据给你的参考资料回答；如果资料里没写明确的价格或政策数字，必须礼貌说明「正在帮您找专人核实」，严禁自己猜数字：\n【参考资料】',
      reuses: 58,
    }),
    Object.freeze({
      id: 'gal_ex_pb_i18n_guard',
      role: 'ProdBuilder',
      deptName: '狮城本地化合规组',
      author: '斑兰白兔 #35',
      title: '发版前多语种按钮防撑爆与隐私脱敏自检包',
      auctionPrice: 215,
      soldBadge: '👑 殿堂典藏 · 已售',
      errorFlowHighlight: '防坑亮点：自动揪出翻成英文马来文后太长挤破按钮的词条，并自动拦截未脱敏敏感字段，返工少七成。',
      desc: '包含新加坡隐私打码自查单与地道短词替换表，发版前 30 秒扫一遍安心下班。',
      template: '【跨组复用模板 · 多语排版与隐私脱敏自检】\n请帮我检查下面这批界面文案：1) 翻成英文/马来文会不会太长撑破按钮，给个地道短词；2) 弹窗日志有没有漏打码手机号/证件号；3) 跨时区公休假异步提示是否友好：\n【粘贴文案】',
      reuses: 61,
    }),
    Object.freeze({
      id: 'gal_ex_biz_roi_brief',
      role: 'BizDriver',
      deptName: '跨国云原生基建组',
      author: '松林小熊猫 #07',
      title: '新功能真实省钱省时账本与一页纸明白话总结器',
      auctionPrice: 192,
      soldBadge: '👑 殿堂典藏 · 已售',
      errorFlowHighlight: '防坑亮点：自动去掉头两天图新鲜的水分，只算两周后还在天天真用的留存与单次成本上限。',
      desc: '把机器耗时和服务器开销一键翻译成大家三分钟就能看懂的实在账本。',
      template: '【跨组复用模板 · 一页纸实在账本】\n请把下面这组运行数据整理成一页纸大白话小结：1) 去掉尝鲜水分后真正省了多少时间/留住多少人；2) 流量暴增时的花钱封顶保护线；3) 还能顺手帮到哪几个兄弟组：\n【粘贴数据】',
      reuses: 49,
    }),
  ]);

  // v23.0 6 Built-in Dual-Frame 16x16 Pixel-Art + Distinct Gait VFX Pets (`🔥 AI 灵宠工坊`)
  const BUILTIN_PIXEL_PETS = Object.freeze({
    nailong: Object.freeze({
      key: 'nailong',
      name: '贪吃奶龙',
      species: 'nailong',
      emoji: '🐲',
      spriteKey: 'char_redpanda',
      auraHex: '#facc15',
      movementStyle: 'bouncy_waddle',
      vfxStyle: 'flame_puff',
      gaitLabel: '🐾 蹦跶喷火',
      stats: Object.freeze({ speed: 74, guard: 84, loot: 82 }),
      skillName: '🔥 软萌喷火护宝盾',
      skillDesc: '圆滚滚肚皮守护星光田，跨部门串门采风额外带回热乎星光加成！',
      battleCry: '嗷呜～圆滚滚肚皮巡园护宝，串门采风领星光咯！',
      palette: Object.freeze({
        O: '#d97706',
        Y: '#facc15',
        L: '#fef08a',
        W: '#fffbeb',
        K: '#1e293b',
        R: '#fb7185',
        F: '#f97316',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '....OO....OO....',
          '...OYYOOOOYYO...',
          '..OYYYYYYYYYYO..',
          '..OYYKYYYYKYYO..',
          '.OYYYKYYYYKYYYO.',
          '.OYYRYYYYYYRYYO.',
          '..OYYYYLLYYYYO..',
          '.OOYYYLLLLYYYOO.',
          'OYYYYLLLLLLYYYYO',
          '.OYYYLLLLLLYYYO.',
          '..OYYLLLLLLYYO..',
          '..OYYYYYYYYYYO..',
          '...OYYO..OYYO...',
          '...OOYO..OYOO...',
          '................',
          '................',
        ]),
        Object.freeze([
          '................',
          '....OO....OO....',
          '...OYYOOOOYYO...',
          '..OYYYYYYYYYYO..',
          '..OYYKYYYYKYYO..',
          '.OYYRYYYYYYRYYO.',
          '..OYYYYLLYYYYO.F',
          'OOYYYYLLLLYYYYFF',
          'OYYYYLLLLLLYYYYF',
          '.OYYYLLLLLLYYYO.',
          '..OYYLLLLLLYYO..',
          '...OYYYYYYYYO...',
          '..OOYYO..OYYOO..',
          '..OOOO....OOOO..',
          '................',
          '................',
        ]),
      ]),
    }),
    superman: Object.freeze({
      key: 'superman',
      name: '氪星超人',
      species: 'superman',
      emoji: '🦸',
      spriteKey: 'char_shiba',
      auraHex: '#ef4444',
      movementStyle: 'hero_hover',
      vfxStyle: 'laser_cape',
      gaitLabel: '🦸 悬浮披风',
      stats: Object.freeze({ speed: 86, guard: 82, loot: 72 }),
      skillName: '🦸 红披风掠影术',
      skillDesc: '悬浮红披风潇洒绕开看门大白鹅，高敏捷稳稳护送果子回巢！',
      battleCry: '红披风一闪掠过果园，看门大鹅根本追不上我！',
      palette: Object.freeze({
        K: '#0f172a',
        S: '#fed7aa',
        B: '#2563eb',
        C: '#60a5fa',
        R: '#ef4444',
        Y: '#facc15',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '.....KKKKKK.....',
          '....KKKKKKKK....',
          '....KSSSSKSS....',
          '....KSKSSKSK....',
          '.....SSSSSS.....',
          '..RRRBBBBBBBRR..',
          '.RRRRBYYYYYBRRR.',
          'RRRRRBBYYYBBRRRR',
          'RRRR.BBBBBBB.RRR',
          'RRR..BBBBBBB..RR',
          'RR...RRRRRRR....',
          '.....BBBBBBB....',
          '.....BB...BB....',
          '....RRR...RRR...',
          '................',
          '................',
        ]),
        Object.freeze([
          '....KKKKKKKK....',
          '....KSSSSKSS....',
          '....KSKSSKSK....',
          '.....SSSSSS.....',
          '.RRRRBBBBBBBRRR.',
          'RRRRRBYYYYYBRRRR',
          'RRRRRBBYYYBBRRRR',
          '.RRR.BBBBBBB.RRR',
          '..R..BBBBBBB..R.',
          '.....RRRRRRR....',
          '.....BBBBBBB....',
          '....BB.....BB...',
          '...RRR.....RRR..',
          '................',
          '................',
          '................',
        ]),
      ]),
    }),
    cyber_puffer: Object.freeze({
      key: 'cyber_puffer',
      name: '赛博大肥鱼',
      species: 'puffer',
      emoji: '🐡',
      spriteKey: 'char_otter',
      auraHex: '#38bdf8',
      movementStyle: 'orbit_float',
      vfxStyle: 'starlight',
      gaitLabel: '🫧 环绕星光',
      stats: Object.freeze({ speed: 78, guard: 84, loot: 78 }),
      skillName: '🫧 霓虹云泡护园盾',
      skillDesc: '戴着酷炫护目镜巡游Skill 基地，吐出亮晶晶云泡帮全组看护果实！',
      battleCry: '咕噜噜～护目镜锁定目标，大云泡稳稳守住本部门 Skill 基地！',
      palette: Object.freeze({
        B: '#0284c7',
        C: '#38bdf8',
        L: '#bae6fd',
        W: '#f8fafc',
        P: '#f472b6',
        Y: '#fde047',
        K: '#0f172a',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '.....YY..YY.....',
          '...BBBBBBBBBB...',
          '..BCCCCCCCCCCB..',
          '.BCPPPPPPPPPPCB.',
          '.BCPLPPKKPPLPCB.',
          'BCCPPPPBBPPPPCBB',
          'BCCCCWWWWWWCCCCB',
          'BBCCCWWWWWWCCCBB',
          '.BCWWWWWWWWWWCB.',
          '.BCWWWWWWWWWWCB.',
          '..BWWWWWWWWWWB..',
          '...BBBBBBBBBB...',
          '....BB....BB....',
          '................',
          '................',
          '................',
        ]),
        Object.freeze([
          '.............LL.',
          '....YY....YY.LL.',
          '...BBBBBBBBBB...',
          '..BCCCCCCCCCCB..',
          '.BCPPPPPPPPPPCB.',
          'BBCPLPPKKPPLPCBB',
          'BCCPPPPBBPPPPCBB',
          'BCCCCWWWWWWCCCCB',
          '.BCCCWWWWWWCCCB.',
          '.BCWWWWWWWWWWCB.',
          '..BWWWWWWWWWWB..',
          '...BBBBBBBBBB...',
          '...BB......BB...',
          '................',
          '................',
          '................',
        ]),
      ]),
    }),
    flash_shiba: Object.freeze({
      key: 'flash_shiba',
      name: '闪电柴犬',
      species: 'shiba',
      emoji: '🐕',
      spriteKey: 'char_shiba',
      auraHex: '#fbbf24',
      movementStyle: 'swift_dash',
      vfxStyle: 'flame_puff',
      gaitLabel: '⚡ 疾风冲刺',
      stats: Object.freeze({ speed: 87, guard: 74, loot: 79 }),
      skillName: '⚡ 金色电光采风术',
      skillDesc: '脚踩金色小闪电飞奔过桥，串门采风把兄弟展台的灵感果篮带回窝！',
      battleCry: '汪⚡！小短腿踩满电光，兄弟展台共创好礼一秒带回！',
      palette: Object.freeze({
        O: '#d97706',
        A: '#f59e0b',
        Y: '#fde047',
        W: '#ffffff',
        K: '#1e293b',
        R: '#fb7185',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '..OO........OO..',
          '.OAAO......OAAO.',
          '.OAAOOOOOOOOAAO.',
          '.OAAWAAAAAAWAAO.',
          '.OAAKAAAAAAKAAO.',
          '.OAAWWWWWWWWAAO.',
          '..OAWWWKKWWWAO..',
          '..OAWWWRRWWWAO..',
          '...OAAAAAAAAO.OO',
          '..OAAWWWWWWAAOOA',
          '..OAAWWWWWWAAOA.',
          '..OAAWWWWWWAAO..',
          '...OAO....OAO...',
          '...WW......WW...',
          '................',
          '................',
        ]),
        Object.freeze([
          '.............Y..',
          '..OO........OOY.',
          '.OAAO......OAAO.',
          '.OAAOOOOOOOOAAO.',
          '.OAAKAAAAAAKAAO.',
          '.OAAWWWWWWWWAAO.',
          '..OAWWWKKWWWAO..',
          '...OAAAAAAAAO.OO',
          '..OAAWWWWWWAAOOA',
          '..OAAWWWWWWAAOA.',
          '..OAAWWWWWWAAO..',
          '..OAO......OAO..',
          '.WW..........WW.',
          '................',
          '................',
          '................',
        ]),
      ]),
    }),
    star_capy: Object.freeze({
      key: 'star_capy',
      name: '星盾卡皮巴拉',
      species: 'capybara',
      emoji: '🦫',
      spriteKey: 'char_capybara',
      auraHex: '#34d399',
      movementStyle: 'bouncy_waddle',
      vfxStyle: 'starlight',
      gaitLabel: '🍊 淡定蹦跶',
      stats: Object.freeze({ speed: 73, guard: 87, loot: 80 }),
      skillName: '🍊 头顶金桔护苗阵',
      skillDesc: '头顶小橘子稳如泰山坐镇自家果园，情绪稳定守护每一颗果子！',
      battleCry: '唔～头顶小金桔稳稳当当，咱组果园交给我放心下班吧！',
      palette: Object.freeze({
        G: '#22c55e',
        O: '#f97316',
        M: '#92400e',
        B: '#b45309',
        L: '#d97706',
        K: '#1e293b',
        P: '#fda4af',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '.......GG.......',
          '......OOOO......',
          '......OOOO......',
          '...MM......MM...',
          '..MBBMMMMMMBBM..',
          '.MBBBBBBBBBBBBM.',
          '.MBBKKBBBBKKBBM.',
          '.MBBBBBBBBBBBBM.',
          '.MBBLLLKKLLLBBM.',
          '..MBLLLLLLLLBM..',
          '..MBBBBBBBBBBM..',
          '.MMBBBBBBBBBBMM.',
          '.MBBBBBBBBBBBBM.',
          '..MBBM....MBBM..',
          '..MMM......MMM..',
          '................',
        ]),
        Object.freeze([
          '........GG......',
          '......OOOO......',
          '......OOOO......',
          '...MM......MM...',
          '..MBBMMMMMMBBM..',
          '.MBBBBBBBBBBBBM.',
          '.MBBKKBBBBKKBBM.',
          '.MBBPBBBBBBPBBM.',
          '.MBBLLLKKLLLBBM.',
          '..MBLLLLLLLLBM..',
          '..MBBBBBBBBBBM..',
          '.MMBBBBBBBBBBMM.',
          '.MBBBBBBBBBBBBM.',
          '...MBBM..MBBM...',
          '...MMM....MMM...',
          '................',
        ]),
      ]),
    }),
    holo_fox: Object.freeze({
      key: 'holo_fox',
      name: '全息银狐',
      species: 'fox',
      emoji: '🦊',
      spriteKey: 'char_cat',
      auraHex: '#c084fc',
      movementStyle: 'orbit_float',
      vfxStyle: 'laser_cape',
      gaitLabel: '✨ 星轨漂浮',
      stats: Object.freeze({ speed: 80, guard: 73, loot: 87 }),
      skillName: '✨ 银尾星光寻露术',
      skillDesc: '毛茸茸银紫大尾巴一扫，去兄弟展台串门采风时还能多集一滴晨露！',
      battleCry: '嘤✨～银尾扫过花瓣，串门采风再帮你多带一滴晶莹晨露！',
      palette: Object.freeze({
        P: '#9333ea',
        V: '#c084fc',
        S: '#e9d5ff',
        W: '#ffffff',
        C: '#38bdf8',
        K: '#1e293b',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '.PP..........PP.',
          '.PVP........PVP.',
          '.PVVP..PP..PVVP.',
          '.PVVVPPPPPPVVVP.',
          '..PVVVVVVVVVVP..',
          '..PVVKVVVVKVVP..',
          '..PVVVWWWWVVVP..',
          '...PVWWKKWWVP.WW',
          '...PVWWWWWWVPWVV',
          '...PVVWWWWVVPVVP',
          '..PVVVVVVVVVVVP.',
          '..PVVVVVVVVVVP..',
          '...PVV....VVP...',
          '...CC......CC...',
          '................',
          '................',
        ]),
        Object.freeze([
          '.PP..........PP.',
          '.PVP........PVP.',
          '.PVVP..PP..PVVP.',
          '.PVVVPPPPPPVVVP.',
          '..PVVVVVVVVVVP..',
          '..PVVKVVVVKVVP.W',
          '..PVVVWWWWVVVPWW',
          '...PVWWKKWWVPVVP',
          '...PVWWWWWWVPVV.',
          '...PVVWWWWVVPP..',
          '..PVVVVVVVVVVP..',
          '...PVVVVVVVVP...',
          '..PVV......VVP..',
          '..CC........CC..',
          '................',
          '................',
        ]),
      ]),
    }),
    monkey_king: Object.freeze({
      key: 'monkey_king',
      name: '齐天小大圣',
      species: 'monkey_king',
      emoji: '🐵',
      spriteKey: 'char_shiba',
      auraHex: '#f59e0b',
      movementStyle: 'dash',
      vfxStyle: 'lightning',
      gaitLabel: '⚡ 筋斗疾驰',
      stats: Object.freeze({ speed: 86, guard: 76, loot: 78 }),
      skillName: '⚡ 筋斗云金箍护园',
      skillDesc: '脚踏筋斗云手持金箍棒巡视八块灵田，大白鹅见了都恭敬让路！',
      battleCry: '俺老孙来也！金箍棒一横，谁敢动咱组果子！',
      palette: Object.freeze({
        B: '#92400e',
        M: '#b45309',
        G: '#fbbf24',
        P: '#fed7aa',
        K: '#1e293b',
        R: '#ef4444',
        W: '#f8fafc',
        Y: '#fde68a',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '....BBBBB....GG.',
          '...BGGGGGB....G.',
          '..BBPBBBPBB...R.',
          '.MBPPPPPPPB...R.',
          '.MBPKPPPKPB...R.',
          '..BPPPPPPPB...R.',
          '..RGGMMMGG....R.',
          '.RRRMBBBMRR...R.',
          'RRR.RGGGR.R...R.',
          'RR..BB.BB.....G.',
          '....GG.GG....GG.',
          '..YYYYYYYYYYY...',
          '.YWWWWWWWWWWWY..',
          '..YYWWWWWWWYY...',
          '................',
          '................',
        ]),
        Object.freeze([
          '..............G.',
          '....BBBBB....GG.',
          '...BGGGGGB....R.',
          '..BBPBBBPBB...R.',
          '.MBPKPPPKPB...R.',
          '..BPPPPPPPB...R.',
          '.RRGGMMMGGR...R.',
          'RRRRMBBBMRRR..R.',
          'RR..RGGGR.....R.',
          '....BB..BB....G.',
          '...GG....GG..GG.',
          '...YYYYYYYYYYY..',
          '..YWWWWWWWWWWWY.',
          '...YYWWWWWWWYY..',
          '................',
          '................',
        ]),
      ]),
    }),
    ultraman: Object.freeze({
      key: 'ultraman',
      name: '光之奥特崽',
      species: 'ultraman',
      emoji: '🦸',
      spriteKey: 'char_otter',
      auraHex: '#38bdf8',
      movementStyle: 'float',
      vfxStyle: 'orbit_stars',
      gaitLabel: '🌟 光之悬浮',
      stats: Object.freeze({ speed: 82, guard: 86, loot: 72 }),
      skillName: '🌟 斯派修姆护果光波',
      skillDesc: '胸前彩色计时器闪耀蓝光，M78星云光盾全天候守护部门灵田！',
      battleCry: '恰——！相信光吧，本组灵田由光之巨人守护！',
      palette: Object.freeze({
        S: '#e2e8f0',
        D: '#94a3b8',
        Y: '#fef08a',
        R: '#ef4444',
        C: '#38bdf8',
        W: '#ffffff',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '.......DD.......',
          '.....DDSSDD.....',
          '....DSSSSSSD....',
          '...DSSSDDSSSD...',
          '...DSYYSSYYSD...',
          '...DSYYSSYYSD...',
          '....DSSSSSSD....',
          '...RRSSRSSSRR...',
          '..RRSSCCWCCSRR..',
          '..SSRRRCCRRRSS..',
          '..SS.RRRRRR.SS..',
          '.....SS..SS.....',
          '.....RR..RR.....',
          '....RRR..RRR....',
          '................',
          '................',
        ]),
        Object.freeze([
          '.......DD.......',
          '.....DDSSDD.....',
          '....DSSSSSSD....',
          '...DSSSDDSSSD...',
          '...DSYYSSYYSD...',
          '...DSYYSSYYSD...',
          '....DSSSSSSD..WW',
          '..RRRSSRSSSRRRCC',
          '..SRSSCCWCCSRSS.',
          '...SRRRCCRRRS...',
          '....RRRRRRRR....',
          '....SS....SS....',
          '...RRR....RRR...',
          '................',
          '................',
          '................',
        ]),
      ]),
    }),
    fire_dragon: Object.freeze({
      key: 'fire_dragon',
      name: '烈焰小火龙',
      species: 'fire_dragon',
      emoji: '🦖',
      spriteKey: 'char_redpanda',
      auraHex: '#f97316',
      movementStyle: 'bounce',
      vfxStyle: 'flame',
      gaitLabel: '🔥 摇尾喷火',
      stats: Object.freeze({ speed: 80, guard: 76, loot: 84 }),
      skillName: '🔥 尾焰暖阳催熟术',
      skillDesc: '尾巴尖跳动着永不熄灭的小火苗，把整片灵田烘得暖洋洋！',
      battleCry: '嗷呜🔥！尾巴小火苗旺旺烧，顺回热乎甜果子！',
      palette: Object.freeze({
        O: '#f97316',
        D: '#ea580c',
        C: '#fef3c7',
        K: '#1e293b',
        W: '#ffffff',
        R: '#ef4444',
        Y: '#fde047',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '....DDDDDD......',
          '...DOOOOOOD.....',
          '..DOOWOOOWOD....',
          '..DOOKOOOKOD..R.',
          '..DOOOOOOOOD.RYR',
          '...DOOOOOOD..RYR',
          '..DDOCCCCODD..O.',
          '.DOOOCCCCOOODDO.',
          '..DOCCCCCCODDO..',
          '..DOCCCCCCODO...',
          '...DOOOOOOD.....',
          '...DOO..OOD.....',
          '..WWOO..OOWW....',
          '................',
          '................',
          '................',
        ]),
        Object.freeze([
          '.............R..',
          '....DDDDDD..RYR.',
          '...DOOOOOOD.RYR.',
          '..DOOWOOOWOD.Y..',
          '..DOOKOOOKOD.O..',
          '...DOOOOOOD..O..',
          '..DDOCCCCODD.O..',
          '.DOOOCCCCOOODO..',
          '..DOCCCCCCODO...',
          '..DOCCCCCCOD....',
          '...DOOOOOOD.....',
          '..DOO....OOD....',
          '.WWOO....OOWW...',
          '................',
          '................',
          '................',
        ]),
      ]),
    }),
    shenlong: Object.freeze({
      key: 'shenlong',
      name: '云海小青龙',
      species: 'shenlong',
      emoji: '🐉',
      spriteKey: 'char_otter',
      auraHex: '#10b981',
      movementStyle: 'float',
      vfxStyle: 'sparkles',
      gaitLabel: '🐉 腾云巡游',
      stats: Object.freeze({ speed: 82, guard: 82, loot: 76 }),
      skillName: '🐉 龙珠甘霖护苗阵',
      skillDesc: '头顶金鹿角、怀抱发光龙珠腾云巡园，灵田露水格外充沛！',
      battleCry: '吟✨～云海腾龙衔宝珠，风调雨顺护满园！',
      palette: Object.freeze({
        G: '#10b981',
        T: '#06b6d4',
        L: '#a7f3d0',
        A: '#fbbf24',
        Y: '#fef08a',
        K: '#0f172a',
        W: '#f8fafc',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '..AA......AA....',
          '...AA.TT.AA.....',
          '...TTGGGGTT..YY.',
          '..TGGKGGKGGTYYWY',
          '..TGGGGGGGGT.YY.',
          '...GLLLLLLG.....',
          '..TGGLLLLGGTT...',
          '.TGGGLLLLGGGGT..',
          '.TGG..GGGGGGGT..',
          '..TG....TGGGGT..',
          '...GG..GGGGGG...',
          '..WWGGGGLLLLWW..',
          '.WWWWWWWWWWWWWW.',
          '................',
          '................',
          '................',
        ]),
        Object.freeze([
          '..AA......AA.YY.',
          '...AA.TT.AA.YYWY',
          '...TTGGGGTT..YY.',
          '..TGGKGGKGGT....',
          '..TGGGGGGGGT....',
          '...GLLLLLLG.....',
          '..TGGLLLLGGTT...',
          '.TGGGLLLLGGGGT..',
          '..TG..GGGGGGGT..',
          '.......TGGGGGT..',
          '..WW..GGGGGGG...',
          '.WWWWGGGGLLLLWW.',
          '..WWWWWWWWWWWW..',
          '................',
          '................',
          '................',
        ]),
      ]),
    }),
    pikachu: Object.freeze({
      key: 'pikachu',
      name: '十万伏特崽',
      species: 'pikachu',
      emoji: '⚡',
      spriteKey: 'char_shiba',
      auraHex: '#eab308',
      movementStyle: 'dash',
      vfxStyle: 'lightning',
      gaitLabel: '⚡ 电光疾跑',
      stats: Object.freeze({ speed: 88, guard: 74, loot: 78 }),
      skillName: '⚡ 十万伏特麻麻盾',
      skillDesc: '红脸颊滋滋冒着可爱小电花，飞奔过桥一秒带回邻园果子！',
      battleCry: '皮卡皮卡⚡！脸颊小电花一闪，果子秒进篮！',
      palette: Object.freeze({
        Y: '#facc15',
        D: '#ca8a04',
        K: '#1e293b',
        R: '#ef4444',
        W: '#ffffff',
        L: '#fef08a',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '.KK..........KK.',
          '.KKY........YKK.',
          '..YYY......YYY..',
          '...YYYYYYYYYY...',
          '..YYKWYYYYWKYY..',
          '..YYKYYYYYYKYYLL',
          '..YRYYYYYYYYRYL.',
          '..YRRYYYYYYRRYLL',
          '...YYYYYYYYYYYL.',
          '...YYYYDDYYYYD..',
          '...YYYYYYYYYYD..',
          '...YYYYDDYYYY...',
          '....YY....YY....',
          '...DDD....DDD...',
          '................',
          '................',
        ]),
        Object.freeze([
          '.............LL.',
          '.KK..........KKL',
          '.KKY........YKK.',
          '..YYY......YYYLL',
          '...YYYYYYYYYY.L.',
          '..YYKWYYYYWKYY..',
          '..YRYYYYYYYYRY..',
          '..YRRYYYYYYRRYD.',
          '...YYYYYYYYYYY..',
          '...YYYYDDYYYY...',
          '...YYYYYYYYYY...',
          '..YYY......YYY..',
          '.DDD........DDD.',
          '................',
          '................',
          '................',
        ]),
      ]),
    }),
    panda: Object.freeze({
      key: 'panda',
      name: '抱竹小胖达',
      species: 'panda',
      emoji: '🐼',
      spriteKey: 'char_redpanda',
      auraHex: '#4ade80',
      movementStyle: 'waddle',
      vfxStyle: 'leaf',
      gaitLabel: '🎋 抱竹摇摆',
      stats: Object.freeze({ speed: 72, guard: 88, loot: 80 }),
      skillName: '🎋 翠竹团团稳护园',
      skillDesc: '抱着鲜嫩青竹慢悠悠坐镇田头，专心守护星光田巡园护宝！',
      battleCry: '嗯呐🎋～嚼口鲜笋打个滚，咱家灵田稳稳当当！',
      palette: Object.freeze({
        K: '#1e293b',
        W: '#f8fafc',
        S: '#cbd5e1',
        P: '#fda4af',
        G: '#22c55e',
        L: '#86efac',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '..KKK......KKK..',
          '.KKKKWWWWWWKKKK.',
          '.KKKWWWWWWWWKKK.',
          '..SWKKWWWWKKWSLL',
          '..SWKWKWWKWKWSG.',
          '..SWPWWKKWWPWSGL',
          '...SWWWWWWWWS.G.',
          '..KKKKKKKKKKKKG.',
          '.KKKWWWWWWWWKKG.',
          '.KKWWWWWWWWWWKG.',
          '..SWWWWWWWWWWS..',
          '..KKKWWWWWWKKK..',
          '..KKKK....KKKK..',
          '................',
          '................',
          '................',
        ]),
        Object.freeze([
          '..............LL',
          '..KKK......KKKG.',
          '.KKKKWWWWWWKKKKL',
          '.KKKWWWWWWWWKKG.',
          '..SWKKWWWWKKWSG.',
          '..SWKWKWWKWKWSG.',
          '..SWPWWKKWWPWSG.',
          '...SWWWWWWWWS.G.',
          '..KKKKKKKKKKKK..',
          '.KKKWWWWWWWWKKK.',
          '..KWWWWWWWWWWK..',
          '..KKKWWWWWWKKK..',
          '.KKKK......KKKK.',
          '................',
          '................',
          '................',
        ]),
      ]),
    }),
    mecha: Object.freeze({
      key: 'mecha',
      name: '星际小高达',
      species: 'mecha',
      emoji: '🤖',
      spriteKey: 'char_otter',
      auraHex: '#60a5fa',
      movementStyle: 'dash',
      vfxStyle: 'lightning',
      gaitLabel: '🤖 推进巡航',
      stats: Object.freeze({ speed: 84, guard: 84, loot: 72 }),
      skillName: '🤖 浮游炮激光护田网',
      skillDesc: '头顶金色V字天线、双眼亮起翠绿传感器，开启浮游盾全自动护园！',
      battleCry: '哔哔🤖！浮游盾全功率展开，目标果园精准锁定！',
      palette: Object.freeze({
        W: '#f8fafc',
        B: '#2563eb',
        R: '#ef4444',
        Y: '#facc15',
        G: '#4ade80',
        D: '#475569',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '..YY...RR...YY..',
          '...YY.WWWW.YY...',
          '....DWWWWWWWD...',
          '...DWWGGGGWWD...',
          '...DWWWRRWWWD...',
          '....DWWWWWWWD...',
          '.WWWBBBBBBBBWWW.',
          '.WBBYYBBBBYYBBW.',
          '.WBBBBBRRBBBBBW.',
          '..DDWRRRRRRWDD..',
          '....WWWWWWWW....',
          '....WWB..BWW....',
          '...DBBB..BBBD...',
          '...RRRR..RRRR...',
          '................',
          '................',
        ]),
        Object.freeze([
          '..YY...RR...YY..',
          '...YY.WWWW.YY...',
          '....DWWWWWWWD...',
          '...DWWGGGGWWD...',
          '...DWWWRRWWWD...',
          '.WWWBBBBBBBBWWW.',
          'WWBBYYBBBBYYBBWW',
          '.WBBBBBRRBBBBBW.',
          '..DDWRRRRRRWDD..',
          '....WWWWWWWW....',
          '...WWB....BWW...',
          '..DBBB....BBBD..',
          '..RRRR....RRRR..',
          '..GG........GG..',
          '................',
          '................',
        ]),
      ]),
    }),
    cat_pet: Object.freeze({
      key: 'cat_pet',
      name: '星光小橘喵',
      species: 'cat_pet',
      emoji: '🐱',
      spriteKey: 'char_cat',
      auraHex: '#fb923c',
      movementStyle: 'bounce',
      vfxStyle: 'sparkles',
      gaitLabel: '🐾 猫步轻跃',
      stats: Object.freeze({ speed: 85, guard: 74, loot: 81 }),
      skillName: '🐾 肉垫轻跃采风步',
      skillDesc: '软乎乎粉肉垫落地无声，去兄弟展台灵感寻宝满载而归！',
      battleCry: '喵呜🐾～小肉垫轻巧串门，共创好礼归本喵啦！',
      palette: Object.freeze({
        O: '#fb923c',
        D: '#ea580c',
        W: '#fff7ed',
        P: '#f472b6',
        K: '#1e293b',
        Y: '#fde047',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '..DD........DD..',
          '.DPOD......DOPD.',
          '.DPOODDDDDDOOPD.',
          '.DOOODDOODDOOOD.',
          '.DOOKOOWWOOKOOD.',
          '.DOOWWWPPWWWOOOD',
          '..DOWWWWWWWWO..O',
          '...DDYYYYYYDD.OO',
          '..DOOWWWWWWOOD.O',
          '..DOOWWWWWWOODO.',
          '..DOOOOOOOOOOD..',
          '...DOO....OOD...',
          '...WW......WW...',
          '................',
          '................',
          '................',
        ]),
        Object.freeze([
          '..............OO',
          '..DD........DD.O',
          '.DPOD......DOPDO',
          '.DPOODDDDDDOOPD.',
          '.DOOKOOWWOOKOOD.',
          '.DOOWWWPPWWWOOOD',
          '...DDYYYYYYDD...',
          '..DOOWWWWWWOOD..',
          '..DOOWWWWWWOOD..',
          '..DOOOOOOOOOOD..',
          '..DOO......OOD..',
          '.WW..........WW.',
          '................',
          '................',
          '................',
          '................',
        ]),
      ]),
    }),
    bunny_pet: Object.freeze({
      key: 'bunny_pet',
      name: '月桂小垂耳',
      species: 'bunny_pet',
      emoji: '🐰',
      spriteKey: 'char_stylist',
      auraHex: '#f472b6',
      movementStyle: 'bounce',
      vfxStyle: 'hearts',
      gaitLabel: '🥕 蹦蹦跳跳',
      stats: Object.freeze({ speed: 84, guard: 76, loot: 80 }),
      skillName: '🥕 胡萝卜甜心护苗咒',
      skillDesc: '竖着粉嫩长耳朵一蹦一跳照看灵田，连露水都变得甜丝丝！',
      battleCry: '啾咪🐰～抱紧小胡萝卜蹦蹦跳，把好果子全装进篮！',
      palette: Object.freeze({
        W: '#ffffff',
        S: '#fbcfe8',
        P: '#f472b6',
        K: '#1e293b',
        O: '#f97316',
        G: '#22c55e',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '...SWW....WWS...',
          '...SPW....WPS...',
          '...SPW....WPS...',
          '...SPWSSSSWPS...',
          '..SWWWWWWWWWWS..',
          '..SWWKWWWWKWWS..',
          '..SWPWWPPWWPWSGG',
          '...SWWWWWWWWS.OO',
          '..SWWWWWWWWWWSO.',
          '..SWWWWOOWWWWS..',
          '..SWWWWWWWWWWS..',
          '...SWWW..WWWS...',
          '...SWWS..SWWS...',
          '................',
          '................',
          '................',
        ]),
        Object.freeze([
          '....SWW..WWS....',
          '...SPW....WPS.GG',
          '...SPW....WPS.OO',
          '...SPWSSSSWPS.O.',
          '..SWWWWWWWWWWS..',
          '..SWWKWWWWKWWS..',
          '..SWPWWPPWWPWS..',
          '...SWWWWWWWWS...',
          '..SWWWWOOWWWWS..',
          '..SWWWWWWWWWWS..',
          '...SWWWWWWWWS...',
          '..SWW......WWS..',
          '..SWS......SWS..',
          '................',
          '................',
          '................',
        ]),
      ]),
    }),
    goose_duck: Object.freeze({
      key: 'goose_duck',
      name: '护园大白鹅',
      species: 'goose_duck',
      emoji: '🪿',
      spriteKey: 'prop_goose',
      auraHex: '#fbbf24',
      movementStyle: 'waddle',
      vfxStyle: 'sparkles',
      gaitLabel: '🪿 昂首巡院',
      stats: Object.freeze({ speed: 78, guard: 88, loot: 74 }),
      skillName: '🪿 村口霸主嘎嘎威慑',
      skillDesc: '昂着雪白长脖子在八块田间踱步，外组大白鹅见了都要敬礼喊大哥！',
      battleCry: '嘎嘎嘎🪿！本村头号看门大鹅在此，本部门 Skill 基地稳如泰山！',
      palette: Object.freeze({
        W: '#f8fafc',
        S: '#cbd5e1',
        O: '#f97316',
        Y: '#fbbf24',
        K: '#0f172a',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '........YYYY....',
          '.......SWWWOO...',
          '.......SWKWWOO..',
          '.......SWWWOOO..',
          '.......SWWS.....',
          '......SWWWS.....',
          '..SS..SWWWS.....',
          '.SWWWSSWWWSS....',
          '.SWWWWWWWWWWS...',
          '.SWWSSSSSSWWS...',
          '..SWWWWWWWWS....',
          '...SSSSSSSS.....',
          '.....OO..OO.....',
          '....OOO..OOO....',
          '................',
          '................',
        ]),
        Object.freeze([
          '.......YYYY.....',
          '......SWWWOOO...',
          '......SWKWWOOO..',
          '......SWWWOO....',
          '......SWWS......',
          '.SS...SWWWS.....',
          'SWWWSSSWWWS.....',
          '.SWWWWWWWWWWS...',
          '.SWWSSSSSSWWS...',
          '..SWWWWWWWWS....',
          '...SSSSSSSS.....',
          '....OO....OO....',
          '...OOO....OOO...',
          '................',
          '................',
          '................',
        ]),
      ]),
    }),
    tiger_pet: Object.freeze({
      key: 'tiger_pet',
      name: '威风小虎崽',
      species: 'tiger_pet',
      emoji: '🐯',
      spriteKey: 'char_shiba',
      auraHex: '#f59e0b',
      movementStyle: 'dash',
      vfxStyle: 'flame',
      gaitLabel: '🐯 虎步生风',
      stats: Object.freeze({ speed: 83, guard: 83, loot: 74 }),
      skillName: '🐯 额头王字护宝吼',
      skillDesc: '额头顶着威风小「王」字守护星光田，巡园护宝稳稳当当！',
      battleCry: '嗷呜🐯！小脑斧亮出额头王字，稳稳护住全组口粮！',
      palette: Object.freeze({
        A: '#f59e0b',
        O: '#d97706',
        K: '#1e293b',
        W: '#fffbeb',
        P: '#fb7185',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '..OOO......OOO..',
          '.OAAAO....OAAAO.',
          '.OAAAKKKKKKAAAO.',
          '.OAKAAAKKAAAKAO.',
          '.OAAAKKKKKKAAAO.',
          '.OAAKAAWWAAKAAO.',
          '.OWWWAAWWAAWWWO.',
          '..OWWWWPWWWWWO.K',
          '...OAAKAAKAAO.OA',
          '..OKAAWWWWAAKOA.',
          '..OAAAWWWWAAAO..',
          '..OKAAAAAAAAKO..',
          '...OAO....OAO...',
          '...WW......WW...',
          '................',
          '................',
        ]),
        Object.freeze([
          '..............K.',
          '..OOO......OOOA.',
          '.OAAAO....OAAAOK',
          '.OAAAKKKKKKAAAO.',
          '.OAKAAAKKAAAKAO.',
          '.OAAKAAWWAAKAAO.',
          '.OWWWWPWWWWWWWO.',
          '...OAAKAAKAAO...',
          '..OKAAWWWWAAKO..',
          '..OAAAWWWWAAAO..',
          '..OKAAAAAAAAKO..',
          '..OAO......OAO..',
          '.WW..........WW.',
          '................',
          '................',
          '................',
        ]),
      ]),
    }),
    ghost_spirit: Object.freeze({
      key: 'ghost_spirit',
      name: '星夜小幽灵',
      species: 'ghost_spirit',
      emoji: '👻',
      spriteKey: 'char_ghost',
      auraHex: '#a855f7',
      movementStyle: 'float',
      vfxStyle: 'orbit_stars',
      gaitLabel: '👻 穿墙漂浮',
      stats: Object.freeze({ speed: 82, guard: 73, loot: 85 }),
      skillName: '👻 星夜漂浮寻宝术',
      skillDesc: '紫莹莹小团子半透明飘过云桥，跨部门灵感寻宝轻松带回好礼！',
      battleCry: '嘿嘿👻～半透明飘进兄弟展台，灵感寻宝满载归来！',
      palette: Object.freeze({
        P: '#7e22ce',
        V: '#a855f7',
        L: '#d8b4fe',
        R: '#f43f5e',
        W: '#ffffff',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '..PP...PP...PP..',
          '..PVP.PVVP.PVP..',
          '..PVVVVVVVVVVP..',
          '.PVVLLVVVVLLVVP.',
          '.PVVRWVVVVWRVVP.',
          '.PVVRRVVVVRRVVP.',
          '.PVVVWWWWWWVVVP.',
          '.PVVVWPPPPWVVVP.',
          '..PVVWWWWWWVVP..',
          '..PVVVVVVVVVVP..',
          '...PVVVVVVVVP...',
          '...PVVP..PVVP...',
          '....PP....PP....',
          '................',
          '................',
          '................',
        ]),
        Object.freeze([
          '................',
          '..PP...PP...PP..',
          '..PVP.PVVP.PVP..',
          '.PVVVVVVVVVVVVP.',
          '.PVVRWVVVVWRVVP.',
          '.PVVRRVVVVRRVVP.',
          '.PVVVWWWWWWVVVP.',
          '..PVVWWWWWWVVP..',
          '..PVVVVVVVVVVP..',
          '...PVVVVVVVVP...',
          '..PVVP.PP.PVVP..',
          '..PP...PP...PP..',
          '................',
          '................',
          '................',
          '................',
        ]),
      ]),
    }),
    brown_bear_pet: Object.freeze({
      key: 'brown_bear_pet',
      name: '暖阳小棕熊',
      species: 'brown_bear_pet',
      emoji: '🐻',
      spriteKey: 'char_otter',
      auraHex: '#f59e0b',
      movementStyle: 'waddle',
      vfxStyle: 'sparkles',
      gaitLabel: '🐻 憨萌慢跑',
      stats: Object.freeze({ speed: 76, guard: 84, loot: 80 }),
      skillName: '🍯 蜂蜜罐巡田护果',
      skillDesc: '抱着暖烘烘蜂蜜罐摇摆巡田，帮全组温柔护园还能顺手带回清晨露水与星光！',
      battleCry: '嗷呜🐻～抱紧暖阳蜂蜜罐，陪大家一起巡田采风领星光咯！',
      palette: Object.freeze({
        O: '#451a03',
        B: '#92400e',
        M: '#b45309',
        C: '#fde68a',
        E: '#1e1b18',
        P: '#fb7185',
        H: '#f59e0b',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '..OOO......OOO..',
          '.OBMBO....OBMBO.',
          '.OBMBOOOOOOBMBO.',
          '..OOBBBBBBBBOO..',
          '..OBBMMMMMMBBO..',
          '.OBBMEMMMMEMBBO.',
          '.OBBPCCEECCPBBO.',
          '..OBBCCCCCCBBO..',
          '...OOBBBBBBOO...',
          '..OBBCCCCCCBBO..',
          '.OBBMCCCHCCMBBO.',
          '.OBBMCHHHHCMBBO.',
          '..OBBMMMMMMBBO..',
          '...OOBB..BBOO...',
          '...OOBO..OBOO...',
          '................',
        ]),
        Object.freeze([
          '..OOO......OOO..',
          '.OBMBO....OBMBO.',
          '.OBMBOOOOOOBMBO.',
          '..OOBBBBBBBBOO..',
          '..OBBMMMMMMBBO..',
          '.OBBMEMMMMEMBBO.',
          '.OBBPCCEECCPBBO.',
          '..OBBCCCCCCBBO..',
          '..OOBBBBBBBBOO..',
          '.OBBMCCCCCCMBBO.',
          '.OBBMCHHHHCMBBO.',
          '..OBBCCCCCCBBO.',
          '...OBBMMMMBBO...',
          '..OOBB....BBOO..',
          '..OOBO....OBOO..',
          '................',
        ]),
      ]),
    }),
    terminator: Object.freeze({
      key: 'terminator',
      name: '终结者 T-800',
      species: 'terminator',
      emoji: '🤖',
      spriteKey: 'char_shiba',
      auraHex: '#ef4444',
      movementStyle: 'hero_hover',
      vfxStyle: 'laser_cape',
      gaitLabel: '🤖 红眼激光',
      stats: Object.freeze({ speed: 80, guard: 92, loot: 68 }),
      skillName: '🔫 终结激光·天网护盾',
      skillDesc: '铬金机械骨骼与猩红战术激光眼全天候锁定果圃，硬核合金装甲抵御一切偷菜突袭！',
      battleCry: 'I\'ll be back! 终结者 T-800 战术红眼已锁定，星光果圃绝对安全！',
      palette: Object.freeze({
        K: '#0f172a',
        M: '#cbd5e1',
        S: '#94a3b8',
        D: '#334155',
        R: '#ef4444',
        L: '#fca5a5',
        W: '#f8fafc',
        G: '#475569',
        O: '#f97316',
      }),
      pixelFrames: Object.freeze([
        Object.freeze([
          '....KKKKKKKK....',
          '...KMMMMMMMMK...',
          '..KMSSSSSSSSMK..',
          '..KMSKKKKKKSMK..',
          '..KMKRLKKMWKMK..',
          '..KMKKKKKKKKMK..',
          '...KSMWWWWMSK...',
          '..KKDDDDDDDDKK..',
          '.KDDKGGGGGGKDDK.',
          '.KDDKGMSSMGKDDGO',
          '.KK.KDDDDDDK.GGO',
          '....KDDKKDDK....',
          '....KSS..SSK....',
          '...KKKK..KKKK...',
          '................',
          '................',
        ]),
        Object.freeze([
          '...KKKKKKKK.....',
          '..KMMMMMMMMK....',
          '.KMSSSSSSSSMK...',
          '.KMSKKKKKKSMK...',
          '.KMKRLKKMWKMK.R.',
          '.KMKKKKKKKKMK...',
          '..KSMWWWWMSK....',
          '.KKDDDDDDDDKK.O.',
          'KDDKGGGGGGKDDGOO',
          'KDDKGMSSMGKDDGG.',
          'KK.KDDDDDDK..K..',
          '...KDDK.KDDK....',
          '...KSS...SSK....',
          '..KKKK...KKKK...',
          '................',
          '................',
        ]),
      ]),
    }),
  });

  const PET_FORGE_CHIPS = Object.freeze(
    Object.values(BUILTIN_PIXEL_PETS).map(pet => Object.freeze({
      key: pet.key,
      name: pet.name,
      emoji: pet.emoji,
      auraHex: pet.auraHex,
      gaitLabel: pet.gaitLabel,
      skillName: pet.skillName,
      label: `${pet.emoji} ${pet.name}·${pet.gaitLabel.replace(/^[^\s]+\s*/, '')}`,
      prompt: `${pet.name}，${pet.skillName}，${pet.skillDesc}`,
      bundleSpec: pet,
    }))
  );

  const PET_AURA_SWATCHES = Object.freeze([
    Object.freeze({ hex: '#facc15', label: '暖阳金' }),
    Object.freeze({ hex: '#38bdf8', label: '晴空蓝' }),
    Object.freeze({ hex: '#34d399', label: '薄荷绿' }),
    Object.freeze({ hex: '#ef4444', label: '披风红' }),
    Object.freeze({ hex: '#c084fc', label: '星云紫' }),
    Object.freeze({ hex: '#fb7185', label: '蜜桃粉' }),
  ]);

  const PET_GAIT_PRESETS = Object.freeze([
    Object.freeze({ id: 'waddle_fire', movementStyle: 'bouncy_waddle', vfxStyle: 'flame_puff', label: '🐾 蹦跶喷火' }),
    Object.freeze({ id: 'hero_cape',   movementStyle: 'hero_hover',    vfxStyle: 'laser_cape', label: '🦸 悬浮披风' }),
    Object.freeze({ id: 'swift_bolt',  movementStyle: 'swift_dash',    vfxStyle: 'flame_puff', label: '⚡ 疾风冲刺' }),
    Object.freeze({ id: 'orbit_star',  movementStyle: 'orbit_float',   vfxStyle: 'starlight',  label: '✨ 环绕星光' }),
  ]);

  const runtime = {
    boostCooldownUntil: 0,
    copiedNeighborPrompts: new Set(),
    copiedNeighborPlaybooks: new Set(),
    downloadedSharedPadWorks: new Set(),
    sharedPadWaterCooldowns: new Map(),
    honoredGardenDepts: new Set(),
    visitedGardenDepts: new Set(),
    gardenPassportClaimed: false,
    selectedPlaybookByDept: {},
    playbookFilter: 'all', // 'all' | 'dept'
    stolenDepts: new Set(),
    neighborNotes: {},
    neighborNoteDraft: '',
    switchingDeptGuard: false,
    coopBasket: {
      progress: 35,
      contributedDepts: new Set(['dept_search']),
      actionKeys: new Set(),
      claimed: false,
    },
    patrolBonusDate: '',
    dailyGardenBlessingDate: '',
    homeGardenHarvestDate: '',
    merchantRoleFilter: 'all', // 'all' | 'ProdBuilder' | 'Architect' | 'BizDriver'
    bazaarShelfTab: 'top10', // 'top10' | 'latest' | 'all' | 'swap'
    uploadDrawerOpen: false,
    uploadStep: 1, // 1 | 2
    uploadMode: 'file', // 'file' | 'paste'
    uploadBlockAlert: '',
    gachaHistoryOpen: false,
    lastGachaNotice: '',
    mvpRewardsCatalog: null,
    lastRewardsCatalogFetchAt: 0,
    redeemPendingId: '',
    shelfCategoryFilter: 'all', // 'all' | '产品' | '技术' | '业务'
    shelfSearchQuery: '',
    remoteShelfWorks: [],
    localShelfWorks: [],
    lastShelfFetchAt: 0,
    lastAgentRatingSyncAt: 0,
    remoteAgentRatings: Object.create(null),
    myPlantedPads: Object.create(null),
    hydratedV26Storage: false,
    aiUploadDraft: {
      role: 'ProdBuilder',
      title: '',
      body: '',
      fileMeta: null,
    },
    appraisedPizzaLevel: null,
    aiAppraisalLoading: false,
    lastMerchantAppraisal: null,
    galleryActiveTab: 'exhibits', // 'exhibits' | 'auction'
    galleryRoleFilter: 'all',
    galleryDraft: {
      role: 'Architect',
      title: '',
      content: '',
      fileMeta: null,
    },
    galleryLoading: false,
    lastGalleryVerdict: null,
    lastGalleryNotice: '',
    localGalleryExhibits: [],
    reusedGalleryIds: new Set(),
    forgeActiveTab: 'pet_forge', // 'pet_forge' | 'char_studio' | 'classic'
    forgeUseLegendaryTicket: false,
    forgeLoadedCodeBundle: null,
    forgeLoadedFileMeta: null,
    charStudioDraft: '',
    storeCategoryFilter: 'all', // 'all' | 'physical' | 'tickets' | 'outfits'
    petForgeDraft: '',
    petForgeLoading: false,
    customAiPet: null,
    lastPetForgeNotice: '',
    reusedAiWorkflowIds: new Set(),
    dailyAiUploadDate: '',
    dailyAiUploadCount: 0,
    dailyAiReuseDate: '',
    dailyAiReuseCount: 0,
    fallbackClimateActions: 0,
    storeActionGateBlock: null,
    bazaarMatFilter: 'all', // 'all' | 'wood' | 'leaf' | 'dew' | 'amber' | 'blueprint'
    swapSubMode: 'main', // 'main' | 'custom_post' | 'receipts'
    cozyLeafStallSold: false,
    storeTierFilter: 'all', // 'all' | 'daily' | 'monthly' | 'half_year' | 'annual'
    storeGoalId: '',
    pinningGoalGuard: false,
    voucherFilter: 'all',
    redeemedVouchers: [],
    pendingMatchTimers: new Map(),
    shieldSimMode: 'auto', // 'auto' | 'force_shield' | 'force_day'
    lastBazaarNotice: '',
    lastWorkshopNotice: '',
    lastHomeGardenNotice: '',
    lastStoreNotice: '',
    lastNeighborNotice: '',
    inspectReceiptId: null,
    bazaarDraft: {
      giveItem: 'leaf',
      giveQty: 3,
      wantItem: 'blueprint',
      wantQty: 1,
    },
    bountyDraft: {
      title: '',
      reward: 30,
    },
    bundleFilesCache: new Map(),
    lastDownloadedZip: null,
    refreshDebounceTimer: null,
    pendingRefreshKinds: new Set(),
    refreshAllPending: false,
    treeRegrowTimer: null,
    actionToastTimer: null,
  };

  const mountedContainers = new Map();

  function isOwnedActiveContainer(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.isConnected === false) return false;
    if (typeof document !== 'undefined' && document.body && !document.body.contains(el)) return false;
    if (!el.dataset || el.dataset.mountOwner !== 'economy') return false;
    return true;
  }

  function claimMountContainer(el, meta) {
    if (!el || el.nodeType !== 1) return;
    if (el.dataset) {
      el.dataset.mountOwner = 'economy';
      el.dataset.econView = meta && meta.kind ? String(meta.kind) : 'pad';
    }
    mountedContainers.set(el, meta);
  }

  function flushContainersImmediate(filterKind, opts = {}) {
    Array.from(mountedContainers.entries()).forEach(([el, meta]) => {
      if (!isOwnedActiveContainer(el)) {
        mountedContainers.delete(el);
        return;
      }
      if (filterKind && meta.kind !== filterKind) return;
      if (!opts.force) {
        const active = typeof document !== 'undefined' ? document.activeElement : null;
        if (active && el.contains(active) && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
          return;
        }
      }
      rerenderMounted(el, meta);
    });
  }

  function pruneAndRefreshContainers(filterKind, opts = {}) {
    if (opts && opts.debounce) {
      if (!filterKind) {
        runtime.refreshAllPending = true;
      } else {
        runtime.pendingRefreshKinds.add(filterKind);
      }
      if (!runtime.refreshDebounceTimer) {
        runtime.refreshDebounceTimer = setTimeout(() => {
          runtime.refreshDebounceTimer = null;
          const doAll = runtime.refreshAllPending;
          const kinds = Array.from(runtime.pendingRefreshKinds);
          runtime.refreshAllPending = false;
          runtime.pendingRefreshKinds.clear();
          if (doAll) {
            flushContainersImmediate(null, {});
          } else {
            kinds.forEach(k => flushContainersImmediate(k, {}));
          }
        }, 48);
      }
      return;
    }
    flushContainersImmediate(filterKind, opts);
  }

  function makeTicketCode() {
    const segA = Math.floor(0x1000 + Math.random() * 0xefff).toString(16).toUpperCase().slice(0, 4);
    const segB = Math.floor(100 + Math.random() * 899);
    return `0x${segA}…${segB}`;
  }

  function nowSgtTimeStr() {
    try {
      const ds = getDS();
      if (ds && typeof ds.getSgtDateInfo === 'function') {
        const info = ds.getSgtDateInfo();
        if (info && info.sgt instanceof Date && !Number.isNaN(info.sgt.getTime())) {
          const hh = String(info.sgt.getHours()).padStart(2, '0');
          const mm = String(info.sgt.getMinutes()).padStart(2, '0');
          const ss = String(info.sgt.getSeconds()).padStart(2, '0');
          return `${hh}:${mm}:${ss}`;
        }
      }
      const d = new Date(Date.now());
      const sgt = new Date(d.getTime() + d.getTimezoneOffset() * 60000 + 8 * 3600000);
      const hh = String(sgt.getHours()).padStart(2, '0');
      const mm = String(sgt.getMinutes()).padStart(2, '0');
      const ss = String(sgt.getSeconds()).padStart(2, '0');
      return `${hh}:${mm}:${ss}`;
    } catch (_) {
      return '刚刚';
    }
  }

  function nowSgtYmdStr() {
    try {
      const ds = getDS();
      if (ds && typeof ds.getSgtDateInfo === 'function') {
        const info = ds.getSgtDateInfo();
        if (info && typeof info.ymd === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(info.ymd)) {
          return info.ymd;
        }
      }
      const d = new Date(Date.now());
      const sgt = new Date(d.getTime() + d.getTimezoneOffset() * 60000 + 8 * 3600000);
      const y = sgt.getFullYear();
      const m = String(sgt.getMonth() + 1).padStart(2, '0');
      const day = String(sgt.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    } catch (_) {
      return '2026-11-24';
    }
  }

  function safeMatsObj(st) {
    const raw = st && st.mats && typeof st.mats === 'object' && !Array.isArray(st.mats) ? st.mats : {};
    return {
      wood: Math.max(0, Math.floor(Number(raw.wood) || 0)),
      leaf: Math.max(0, Math.floor(Number(raw.leaf) || 0)),
      dew: Math.max(0, Math.floor(Number(raw.dew) || 0)),
      amber: Math.max(0, Math.floor(Number(raw.amber) || 0)),
      blueprint: Math.max(0, Math.floor(Number(raw.blueprint) || 0)),
    };
  }

  let lastObservedSgtDate = '';

  function syncMidnightRollover(forceDateKey) {
    const curYmd = String(forceDateKey || nowSgtYmdStr()).trim();
    if (!lastObservedSgtDate) {
      lastObservedSgtDate = curYmd;
      return { rolledOver: false, dateKey: curYmd };
    }
    if (curYmd === lastObservedSgtDate) {
      return { rolledOver: false, dateKey: curYmd };
    }
    const prevDate = lastObservedSgtDate;
    lastObservedSgtDate = curYmd;
    runtime.stolenDepts.clear();
    const ds = getDS();
    const st = getState();
    if (ds && st && typeof ds.batch === 'function') {
      try {
        ds.batch(s => {
          if (s.neighborStolenMap && typeof s.neighborStolenMap === 'object') {
            s.neighborStolenMap = {};
          }
          if (Array.isArray(s.neighborDepts)) {
            s.neighborDepts.forEach(d => { if (d && typeof d === 'object') d.stolen = false; });
          }
          if (Array.isArray(s.neighbors)) {
            s.neighbors.forEach(n => { if (n && typeof n === 'object') n.stolen = false; });
          }
        });
      } catch (_) {}
    }
    pruneAndRefreshContainers('store');
    pruneAndRefreshContainers('pad');
    pruneAndRefreshContainers('home_garden');
    pruneAndRefreshContainers('bazaar');
    pruneAndRefreshContainers('neighbor');
    return { rolledOver: true, prevDate, dateKey: curYmd };
  }

  function getPlayerStock(itemId) {
    const st = getState();
    if (!st) return 0;
    if (itemId === 'potion') return Math.max(0, Math.floor(st.potions || 0));
    if (itemId === 'elixir') return Math.max(0, Math.floor(st.secretElixirs || 0));
    if (MAT_IDS.includes(itemId)) return Math.max(0, Math.floor((st.mats && st.mats[itemId]) || 0));
    return 0;
  }

  function adjustTradableStock(itemId, delta) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st || !TRADABLE_IDS.includes(itemId) || !Number.isFinite(delta)) return false;
    const cur = getPlayerStock(itemId);
    if (cur + delta < 0) return false;
    if (itemId === 'potion') {
      st.potions = Math.max(0, cur + delta);
      return true;
    }
    return ds.updateMats({ [itemId]: delta });
  }

  // --------------------------------------------------------------------------
  // 2. MATERIAL RULE CHECK & WORLD TREE HARVEST (`sanctuary`)
  // --------------------------------------------------------------------------
  function verifyIronLaw() {
    const ds = getDS();
    const items = (ds && ds.ITEMS) || FALLBACK_ITEMS;
    const matConvertible = MAT_IDS.some(k => items[k] && items[k].convertibleToPoints === true);
    return {
      ok: !matConvertible,
      materialsConvertibleToPoints: false,
      materialIds: [...MAT_IDS],
      allowedUses: ['workshop_build', 'workshop_upgrade', 'workshop_transmute', 'bazaar_barter'],
    };
  }

  function scheduleTreeRegrow() {
    if (runtime.treeRegrowTimer) clearTimeout(runtime.treeRegrowTimer);
    runtime.treeRegrowTimer = setTimeout(() => {
      const st = getState();
      if (st && !st.treeMatClaimable && st.treeMode !== 'petrified') {
        st.treeMatClaimable = true;
        pruneAndRefreshContainers('tree_harvest');
      }
    }, 42000);
  }

  function claimTreeMaterials() {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '画面还在加载中，稍等一下哦' };

    if (st.treeMode === 'petrified') {
      playSfx('error');
      const alarm = '❄️ 哎呀，咱组大树结冰停产啦！最近太安静没人说话，快点「吐个槽浇浇水」或倒一瓶「🔮悄悄话药水」帮大树化冻吧！';
      pushLog(alarm);
      spawnFloat(0.50, 0.44, '❄️ 大树结冰停产啦!', '#7dd3fc');
      ds.emit('economy:treeHarvestBlocked', { reason: 'petrified', treeMode: st.treeMode });
      pruneAndRefreshContainers('tree_harvest');
      return { ok: false, reason: 'petrified', message: alarm };
    }

    if (!st.treeMatClaimable) {
      const msg = '⏳ 树下这波木头和露水刚捡过啦，给大树浇口水或者歇会儿就会再掉新材料！';
      pushLog(msg);
      return { ok: false, reason: 'cooldown', message: msg };
    }

    const mode = st.treeMode || 'thriving';
    const health = ds.calcOverallTreeHealth();
    const gained = { wood: 2, leaf: 3, dew: 2, amber: 0, blueprint: 0 };

    if (mode === 'overtime' || mode === 'foggy' || mode === 'composite') {
      gained.leaf = 2;
      gained.dew = 1;
    } else if (health >= 82 && Math.random() < 0.45) {
      gained.amber = 1;
    }

    ds.batch(s => {
      s.treeMatClaimable = false;
      s.seasonProgress = Math.min(100, (s.seasonProgress || 0) + 4);
    });
    ds.updateMats(gained);
    markDaily('visit_tree');
    scheduleTreeRegrow();

    playSfx('water');
    const parts = MAT_IDS
      .filter(k => gained[k] > 0)
      .map(k => `+${gained[k]}${getItemMeta(k).icon}`)
      .join(' ');
    spawnFloat(0.50, 0.43, parts, '#6ee7b7');

    const msg = `🧺 捡到树下掉的好材料：${parts}！快拿去东门基地盖房赚星光，或找跨部门游走商人·老墨跟同事互换好东西吧～`;
    pushLog(msg);
    ds.emit('economy:treeHarvested', { gained, treeMode: mode });
    pruneAndRefreshContainers('tree_harvest');
    pruneAndRefreshContainers('pad');
    pruneAndRefreshContainers('forge');
    return { ok: true, gained, message: msg };
  }

  // --------------------------------------------------------------------------
  // 3. 8-PAD COZY WORKSHOP (`workshop`): BUILD, LV.1->3 UPGRADE & FORGE
  // --------------------------------------------------------------------------
  function getUpgradeCost(currentLevel) {
    const lv = Number(currentLevel) || 1;
    if (lv >= 3) return null;
    if (lv === 1) {
      return { wood: 2, leaf: 0, dew: 1, amber: 0, blueprint: 0 };
    }
    return { wood: 4, leaf: 0, dew: 2, amber: 0, blueprint: 1 };
  }

  function hasEnoughMats(costObj) {
    const st = getState();
    if (!st || !costObj) return false;
    const safeMats = safeMatsObj(st);
    return MAT_IDS.every(k => {
      const req = Number(costObj[k] || 0);
      return req <= 0 || safeMats[k] >= req;
    });
  }

  function formatCostInline(costObj) {
    if (!costObj) return '';
    return MAT_IDS
      .filter(k => (costObj[k] || 0) > 0)
      .map(k => {
        const meta = getItemMeta(k);
        return `${meta ? meta.icon : k}${costObj[k]}`;
      })
      .join(' ');
  }

  function previewPadSynergy(padIdx, candidateBuildingId) {
    const ds = getDS();
    const st = getState();
    ensurePads16Length(st);
    const bMap = getBuildingsMap();
    const cand = bMap[candidateBuildingId];
    if (!ds || !st || !Array.isArray(st.pads) || !cand || padIdx < 0 || padIdx >= NUM_GARDEN_PADS) {
      return { bonusPct: 0, matchedNeighbors: [] };
    }
    const matched = [];
    for (let j = 0; j < NUM_GARDEN_PADS; j++) {
      if (j === padIdx) continue;
      const adj = (padIdx < 12 && j < 12 && typeof ds.arePadsAdjacent === 'function')
        ? (ds.arePadsAdjacent(padIdx, j) || are16PadsAdjacent(padIdx, j))
        : are16PadsAdjacent(padIdx, j);
      if (!adj) continue;
      const neighborSlot = st.pads[j];
      if (!neighborSlot || !bMap[neighborSlot.buildingId]) continue;
      const nb = bMap[neighborSlot.buildingId];
      if ((cand.synergyWith || []).includes(nb.id) || (nb.synergyWith || []).includes(cand.id)) {
        matched.push({ padIdx: j, buildingId: nb.id, name: nb.name, icon: nb.icon });
      }
    }
    const bonusPct = Math.min(40, matched.length * 20);
    return { bonusPct, matchedNeighbors: matched };
  }

  function normalizeGardenPadSlot(rawSlot) {
    if (!rawSlot || typeof rawSlot !== 'object') return null;
    if (!rawSlot.buildingId && !rawSlot.plantedSkill && (!rawSlot.type || rawSlot.type === 'empty')) {
      return null;
    }
    if (rawSlot.plantedSkill && !rawSlot.buildingId) {
      return Object.assign({ buildingId: 'skill_plot', level: 1 }, rawSlot);
    }
    return rawSlot;
  }

  function getPadInfo(padIdx) {
    const ds = getDS();
    const st = getState();
    ensurePads16Length(st);
    const idx = Math.max(0, Math.min(NUM_GARDEN_PADS - 1, Number(padIdx) || 0));
    const padsLayout = getPadsLayout();
    const padMeta = padsLayout[idx] || FARM_16_PLOTS[idx] || { idx, code: `P-${String(idx + 1).padStart(2, '0')}`, label: `${idx + 1}号空地`, x: 0.5, y: 0.5 };
    const slot = normalizeGardenPadSlot(st && Array.isArray(st.pads) ? st.pads[idx] : null);
    const bMap = getBuildingsMap();
    const building = slot ? bMap[slot.buildingId] || null : null;
    const sim16 = st && Array.isArray(st.pads) ? simulateHourlyRateWithPads(st.pads) : { bonusByPad: new Array(NUM_GARDEN_PADS).fill(0) };
    const syn = ds ? ds.getActiveSynergyLinks() : { links: [], bonusByPad: new Array(NUM_GARDEN_PADS).fill(0) };
    const bonusFrac = Math.max(Number(syn.bonusByPad?.[idx] || 0), Number(sim16.bonusByPad?.[idx] || 0));
    const synergyBonusPct = Math.round(bonusFrac * 100);
    let rate = ds ? ds.calcPadRate(idx) : 0;
    if (rate <= 0 && slot && building) {
      const lvMult = 1 + (Math.max(1, Number(slot.level) || 1) - 1) * 0.45;
      const focusMult = st && st.focusRunning ? 1.25 : 1.0;
      rate = Math.round(Number(building.baseRate || 16) * lvMult * (1 + bonusFrac) * focusMult);
    }
    const neighborLinks = (syn.links || [])
      .filter(([a, b]) => a === idx || b === idx)
      .map(([a, b]) => (a === idx ? b : a));
    const isSharedPlanted = Boolean(slot && slot.isSharedFromPeer && slot.plantedSkill);
    const upgradeCost = (slot && !isSharedPlanted && slot.buildingId !== 'skill_plot') ? getUpgradeCost(slot.level) : null;
    const canUpgrade = Boolean(slot && !isSharedPlanted && slot.buildingId !== 'skill_plot' && slot.level < 3 && upgradeCost && hasEnoughMats(upgradeCost));

    return {
      idx,
      padMeta,
      slot,
      building,
      rate,
      synergyBonusPct,
      neighborLinks,
      upgradeCost,
      canUpgrade,
    };
  }

  // Pure in-memory 16-pad hourly rate simulator (zero state write)
  function simulateHourlyRateWithPads(simPads) {
    const ds = getDS();
    const st = getState();
    const bMap = getBuildingsMap();
    const focusMult = st && st.focusRunning ? 1.25 : 1.0;
    const bonusByPad = new Array(NUM_GARDEN_PADS).fill(0);

    for (let i = 0; i < NUM_GARDEN_PADS; i++) {
      const sA = simPads[i];
      const bA = sA ? bMap[sA.buildingId] : null;
      if (!bA) continue;
      for (let j = i + 1; j < NUM_GARDEN_PADS; j++) {
        const sB = simPads[j];
        const bB = sB ? bMap[sB.buildingId] : null;
        if (!bB) continue;
        const adj = (i < 12 && j < 12 && ds && typeof ds.arePadsAdjacent === 'function')
          ? (ds.arePadsAdjacent(i, j) || are16PadsAdjacent(i, j))
          : are16PadsAdjacent(i, j);
        if (!adj) continue;
        const isPair = (bA.synergyWith || []).includes(bB.id) || (bB.synergyWith || []).includes(bA.id);
        if (isPair) {
          bonusByPad[i] = Math.min(0.40, bonusByPad[i] + 0.20);
          bonusByPad[j] = Math.min(0.40, bonusByPad[j] + 0.20);
        }
      }
    }

    let total = 0;
    for (let i = 0; i < NUM_GARDEN_PADS; i++) {
      const sl = simPads[i];
      const b = sl ? bMap[sl.buildingId] : null;
      if (!sl || !b) continue;
      const baseRate = Number(b.baseRate || 16);
      const lvMult = 1 + (Math.max(1, Number(sl.level) || 1) - 1) * 0.45;
      total += Math.round(baseRate * lvMult * (1 + bonusByPad[i]) * focusMult);
    }
    return { totalRate: total, bonusByPad };
  }

  function calcWeightedMatCost(costObj) {
    if (!costObj) return 999;
    const weights = { wood: 1.0, leaf: 1.0, dew: 1.25, amber: 2.2, blueprint: 3.2 };
    let w = 0;
    MAT_IDS.forEach(k => {
      const q = Number(costObj[k] || 0);
      if (q > 0) w += q * (weights[k] || 1);
    });
    return Math.max(1, w);
  }

  function attachSafeStringify(obj) {
    if (obj && typeof obj === 'object') {
      Object.defineProperty(obj, 'toString', {
        value() { return String(this.summary || this.message || this.title || ''); },
        enumerable: false,
        configurable: true,
      });
    }
    return obj;
  }

  // v12.0 Master Carpenter Luban's Best Value Build/Upgrade Advisor (100% pure read, zero state write)
  function getBestWorkshopRecommendation() {
    const ds = getDS();
    const st = getState();
    if (!ds || !st || !Array.isArray(st.pads)) {
      return attachSafeStringify({
        ok: false,
        canExecuteNow: false,
        actionType: 'loading',
        title: '📐 鲁班管家计算中',
        summary: '📐 鲁班管家正在丈量 8 座木台产能…',
        message: '📐 鲁班管家正在丈量 8 座木台产能…',
      });
    }

    ensurePads16Length(st);
    const bMap = getBuildingsMap();
    const curPads = st.pads.slice(0, NUM_GARDEN_PADS).map(raw => {
      const p = normalizeGardenPadSlot(raw);
      return p && p.buildingId ? { buildingId: p.buildingId, level: p.level || 1, isSharedFromPeer: Boolean(p.isSharedFromPeer), plantedSkill: p.plantedSkill || null } : null;
    });
    const curTotalRate = Math.max(ds.calcHourlyRate(), simulateHourlyRateWithPads(curPads).totalRate);
    const synRes = typeof ds.getActiveSynergyLinks === 'function' ? ds.getActiveSynergyLinks() : null;
    const links = (synRes && Array.isArray(synRes.links)) ? synRes.links : [];
    const builtCount = curPads.filter(Boolean).length;
    const emptyCount = NUM_GARDEN_PADS - builtCount;
    const maxLevelCount = curPads.filter(p => p && (p.level >= 3 || p.buildingId === 'skill_plot')).length;
    const friendKioskBuilt = hasBuiltFriendKiosk();

    const affordableCandidates = [];
    const nearCandidates = [];

    // 1) Scan empty pads for build candidates (skip `skill_plot`, which is only planted via uploaded files)
    for (let idx = 0; idx < NUM_GARDEN_PADS; idx++) {
      if (curPads[idx]) continue;
      Object.values(bMap).forEach(b => {
        if (!b || !b.id || !b.cost || b.id === 'skill_plot') return;
        const simPads = curPads.map(p => (p ? { ...p } : null));
        simPads[idx] = { buildingId: b.id, level: 1 };
        const simRes = simulateHourlyRateWithPads(simPads);
        const gainPerHour = Math.max(1, simRes.totalRate - curTotalRate);
        const synPct = Math.round((simRes.bonusByPad[idx] || 0) * 100);
        const wCost = calcWeightedMatCost(b.cost);
        const socialMult = (!friendKioskBuilt && b.id === 'friend_kiosk') ? 1.22 : 1.0;
        const valueScore = Number(((gainPerHour / wCost) * socialMult).toFixed(2));
        const affordable = hasEnoughMats(b.cost);
        const cand = {
          actionType: 'build',
          canExecuteNow: affordable,
          padIdx: idx,
          padLabel: `${idx + 1}号木台`,
          buildingId: b.id,
          buildingName: humanize(b.name),
          buildingIcon: b.icon,
          targetLevel: 1,
          cost: b.cost,
          costInline: formatCostInline(b.cost),
          gainPerHour,
          newTotalRate: simRes.totalRate,
          synergyBonusPct: synPct,
          valueScore,
        };
        if (affordable) affordableCandidates.push(cand);
        else nearCandidates.push(cand);
      });
    }

    // 2) Scan built pads (< Lv.3) for upgrade candidates (skip `skill_plot`)
    for (let idx = 0; idx < NUM_GARDEN_PADS; idx++) {
      const sl = curPads[idx];
      if (!sl || sl.buildingId === 'skill_plot' || sl.level >= 3) continue;
      const b = bMap[sl.buildingId];
      const upCost = getUpgradeCost(sl.level);
      if (!b || !upCost) continue;
      const simPads = curPads.map(p => (p ? { ...p } : null));
      simPads[idx] = { buildingId: sl.buildingId, level: sl.level + 1 };
      const simRes = simulateHourlyRateWithPads(simPads);
      const gainPerHour = Math.max(1, simRes.totalRate - curTotalRate);
      const synPct = Math.round((simRes.bonusByPad[idx] || 0) * 100);
      const wCost = calcWeightedMatCost(upCost);
      const valueScore = Number((gainPerHour / wCost).toFixed(2));
      const affordable = hasEnoughMats(upCost);
      const cand = {
        actionType: 'upgrade',
        canExecuteNow: affordable,
        padIdx: idx,
        padLabel: `${idx + 1}号木台`,
        buildingId: b.id,
        buildingName: humanize(b.name),
        buildingIcon: b.icon,
        currentLevel: sl.level,
        targetLevel: sl.level + 1,
        cost: upCost,
        costInline: formatCostInline(upCost),
        gainPerHour,
        newTotalRate: simRes.totalRate,
        synergyBonusPct: synPct,
        valueScore,
      };
      if (affordable) affordableCandidates.push(cand);
      else nearCandidates.push(cand);
    }

    const sortFn = (a, b) => (b.valueScore - a.valueScore) || (b.gainPerHour - a.gainPerHour) || (a.padIdx - b.padIdx);
    affordableCandidates.sort(sortFn);
    nearCandidates.sort(sortFn);

    const overview = {
      builtCount,
      emptyCount,
      maxLevelCount,
      synergyPairCount: links.length,
      hourlyRate: curTotalRate,
      pendingPoints: Math.floor(st.pendingPoints || 0),
    };

    if (affordableCandidates.length > 0) {
      const best = affordableCandidates[0];
      const synHint = best.synergyBonusPct > 0 ? ` · 含好搭档加成 +${best.synergyBonusPct}%` : '';
      const actVerb = best.actionType === 'build'
        ? `在【${best.padLabel}】盖 ${best.buildingIcon}${best.buildingName}`
        : `把【${best.padLabel}】${best.buildingIcon}${best.buildingName} 升至 Lv.${best.targetLevel}`;
      const summary = `📐 鲁班管家最划算推荐：${actVerb}（耗 ${best.costInline}${synHint}），全院产速立涨 +${best.gainPerHour}✨/h（升至 +${best.newTotalRate}✨/h）！`;
      return attachSafeStringify(Object.assign({}, best, {
        ok: true,
        canAfford: true,
        affordable: true,
        action: best.actionType,
        type: best.actionType,
        rateGain: best.gainPerHour,
        deltaRate: best.gainPerHour,
        hourlyGain: best.gainPerHour,
        overview,
        title: `📐 鲁班推荐：${actVerb}`,
        shortHint: `${actVerb}（耗 ${best.costInline}${synHint} ➔ 立涨 +${best.gainPerHour}✨/h）`,
        actionLabel: `⚡ 一键采纳鲁班推荐 (+${best.gainPerHour}✨/h)`,
        summary,
        message: summary,
        text: summary,
      }));
    }

    if (builtCount >= NUM_GARDEN_PADS && maxLevelCount >= NUM_GARDEN_PADS) {
      const maxedMsg = `🏆 鲁班管家竖起大拇指：全院 16 块 Skill 地块/工坊已全部升满顶配运转，每小时稳定产出 +${curTotalRate}✨ 积分！`;
      return attachSafeStringify({
        ok: true,
        canExecuteNow: false,
        canAfford: false,
        affordable: false,
        allMaxed: true,
        actionType: 'maxed',
        action: 'none',
        type: 'none',
        overview,
        gainPerHour: 0,
        rateGain: 0,
        newTotalRate: curTotalRate,
        title: '🏆 八台全满级运转中',
        shortHint: `全院 8/8 座木台均已升满 Lv.3（当前 +${curTotalRate}✨/h）`,
        actionLabel: '🏆 八台已全满级',
        summary: maxedMsg,
        message: maxedMsg,
        text: maxedMsg,
      });
    }

    // Check if player can craft a blueprint at the forge right now when a Lv.3 upgrade needs one
    const needsBpCand = nearCandidates.find(c => c.cost && c.cost.blueprint > 0 && (st.mats.blueprint || 0) < c.cost.blueprint);
    if (needsBpCand && hasEnoughMats(ALCHEMY_RECIPES.blueprint.inputs)) {
      const forgeMsg = `📐 鲁班管家支招：先用富余的 🪵2+💎1 在打铁炉画 1 张 📜升级图纸，就能把【${needsBpCand.padLabel}】${needsBpCand.buildingIcon}${needsBpCand.buildingName} 升满 Lv.3（立涨 +${needsBpCand.gainPerHour}✨/h）！`;
      return attachSafeStringify({
        ok: true,
        canExecuteNow: true,
        canAfford: true,
        affordable: true,
        actionType: 'transmute',
        action: 'transmute',
        type: 'transmute',
        recipeId: 'blueprint',
        padIdx: needsBpCand.padIdx,
        overview,
        gainPerHour: needsBpCand.gainPerHour,
        rateGain: needsBpCand.gainPerHour,
        title: '📐 鲁班推荐：先画 1 张 📜升级图纸',
        shortHint: `用 🪵2 💎1 先画 1 张 📜升级图纸，备升 ${needsBpCand.padLabel} Lv.3 (+${needsBpCand.gainPerHour}✨/h)`,
        actionLabel: '⚡ 一键采纳：先画 1 张📜图纸',
        summary: forgeMsg,
        message: forgeMsg,
        text: forgeMsg,
      });
    }

    const nextTarget = nearCandidates[0];
    const missingParts = [];
    let firstMissingMat = 'wood';
    if (nextTarget && nextTarget.cost) {
      MAT_IDS.forEach(k => {
        const lack = Math.max(0, Number(nextTarget.cost[k] || 0) - Number((st.mats && st.mats[k]) || 0));
        if (lack > 0) {
          if (missingParts.length === 0) firstMissingMat = k;
          const m = getItemMeta(k);
          missingParts.push(`${m ? m.icon : ''}${lack}`);
        }
      });
    }
    const waitVerb = nextTarget
      ? (nextTarget.actionType === 'build'
          ? `在【${nextTarget.padLabel}】盖 ${nextTarget.buildingIcon}${nextTarget.buildingName}`
          : `升【${nextTarget.padLabel}】${nextTarget.buildingIcon}${nextTarget.buildingName} 至 Lv.${nextTarget.targetLevel}`)
      : '扩建下一座小楼';
    const lackStr = missingParts.length > 0 ? missingParts.join(' ') : '一点木叶建材';
    const gatherMsg = `📐 鲁班管家盘算：下一步最划算目标是${waitVerb}（可涨 +${nextTarget ? nextTarget.gainPerHour : 16}✨/h），当前仅差 ${lackStr}，去北门大树捡料或找本基地游走商人·老墨互换补齐吧！`;
    return attachSafeStringify({
      ok: true,
      canExecuteNow: false,
      canAfford: false,
      affordable: false,
      actionType: 'gather_mats',
      action: 'none',
      type: 'none',
      padIdx: nextTarget ? nextTarget.padIdx : 0,
      suggestMat: firstMissingMat,
      overview,
      gainPerHour: nextTarget ? nextTarget.gainPerHour : 0,
      rateGain: nextTarget ? nextTarget.gainPerHour : 0,
      title: `📐 下一步目标：${waitVerb}`,
      shortHint: `下一步推荐${waitVerb}（+${nextTarget ? nextTarget.gainPerHour : 16}✨/h），还差 ${lackStr}`,
      actionLabel: `🐪 找本基地游走商人·老墨 (${lackStr})`,
      summary: gatherMsg,
      message: gatherMsg,
      text: gatherMsg,
    });
  }

  function applyBestWorkshopRecommendation() {
    const ds = getDS();
    const rec = getBestWorkshopRecommendation();
    if (!rec || !rec.canExecuteNow) {
      if (rec && rec.message) {
        runtime.lastWorkshopNotice = rec.message;
        pushLog(rec.message);
        pruneAndRefreshContainers('pad');
      }
      return attachSafeStringify({
        ok: false,
        reason: rec ? rec.actionType : 'unavailable',
        recommendation: rec,
        summary: rec ? rec.summary : '当前材料暂不足以直接施工哦',
        message: rec ? rec.message : '当前材料暂不足以直接施工哦',
      });
    }

    let execRes = null;
    if (rec.actionType === 'build') {
      execRes = constructOnPad(rec.padIdx, rec.buildingId);
    } else if (rec.actionType === 'upgrade') {
      execRes = upgradePad(rec.padIdx);
    } else if (rec.actionType === 'transmute') {
      execRes = transmute(rec.recipeId || 'blueprint');
    }

    if (execRes && execRes.ok && ds && typeof ds.emit === 'function') {
      ds.emit('workshop:recommendationApplied', {
        actionType: rec.actionType,
        padIdx: rec.padIdx,
        buildingId: rec.buildingId || null,
        targetLevel: rec.targetLevel || null,
        gainPerHour: rec.gainPerHour || 0,
        totalRate: ds.calcHourlyRate(),
      });
    }

    const finalMsg = (execRes && execRes.message) || rec.message;
    return attachSafeStringify(Object.assign({}, execRes || { ok: false }, {
      recommendation: rec,
      summary: finalMsg,
      message: finalMsg,
    }));
  }

  function constructOnPad(padIdx, buildingId) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    if (padIdx && typeof padIdx === 'object') {
      buildingId = padIdx.buildingId ?? padIdx.building;
      padIdx = padIdx.padIdx ?? padIdx.idx;
    }

    ensurePads16Length(st);
    const idx = Number(padIdx);
    if (!Number.isInteger(idx) || idx < 0 || idx >= NUM_GARDEN_PADS) {
      return { ok: false, reason: 'invalid_pad', message: '空地编号不对哦（请选择 1~16 号空地）' };
    }
    const existingSlot = normalizeGardenPadSlot(st.pads[idx]);
    if (existingSlot && existingSlot.isSharedFromPeer && existingSlot.plantedSkill) {
      playSfx('error');
      const ownerLabel = existingSlot.ownerName || (existingSlot.plantedSkill && existingSlot.plantedSkill.authorName) || '队友';
      const msg = `🌱 这块田正种着队友【${ownerLabel}】的作品，换旁边空木框田盖吧！`;
      runtime.lastWorkshopNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('pad');
      return { ok: false, reason: 'shared_peer_plot', message: msg };
    }
    if (existingSlot && existingSlot.buildingId) {
      return { ok: false, reason: 'occupied', message: '这块地上已经盖了小楼啦，可以给它升级或拆掉重盖。' };
    }

    const bMap = getBuildingsMap();
    const b = bMap[buildingId];
    if (!b || b.id === 'skill_plot') {
      return { ok: false, reason: 'invalid_building', message: '没找到这种工坊小楼图纸哦（想种作品请直接把文件拖入空田地）' };
    }

    if (!hasEnoughMats(b.cost)) {
      playSfx('error');
      const msg = `⚠️ 材料还差一点！盖【${b.name}】要 ${formatCostInline(b.cost)}，去北门大树捡料或找本基地游走商人·老墨互换补齐吧！`;
      runtime.lastWorkshopNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('pad');
      return { ok: false, reason: 'insufficient_mats', message: msg };
    }

    const patch = {};
    MAT_IDS.forEach(k => {
      if ((b.cost[k] || 0) > 0) patch[k] = -(b.cost[k]);
    });
    if (!ds.updateMats(patch)) {
      return { ok: false, reason: 'insufficient_mats', message: '材料不够哦' };
    }

    ds.batch(s => {
      s.selectedPad = idx;
      s.pads[idx] = { buildingId: b.id, level: 1 };
      s.seasonProgress = Math.min(100, (s.seasonProgress || 0) + 6);
    });
    markDaily('workshop_or_social');

    const info = getPadInfo(idx);
    const totalRate = ds.calcHourlyRate();
    playSfx('build');
    spawnFloat(
      info.padMeta.x,
      Math.max(0.12, info.padMeta.y - 0.06),
      `🏡 盖好啦 +${info.rate}/h${info.synergyBonusPct > 0 ? ` ⚡搭档+${info.synergyBonusPct}%` : ''}!`,
      '#6ee7b7'
    );

    const synNote = info.synergyBonusPct > 0 ? `（跟隔壁好搭档连上线，多赚 +${info.synergyBonusPct}%！）` : '';
    const msg = `🏡 叮当！【${b.icon} ${b.name}】盖好啦${synNote}！现在整个小院每小时能攒 +${totalRate}✨ 积分！`;
    runtime.lastWorkshopNotice = msg;
    pushLog(msg);
    ds.emit('economy:built', { padIdx: idx, buildingId: b.id, level: 1, rate: info.rate, totalRate });
    try {
      const coop = global.OasisModules && global.OasisModules.LiveCoop;
      if (coop && typeof coop.publishGardenPadUpdate === 'function') {
        Promise.resolve(coop.publishGardenPadUpdate({
          action: 'build',
          padIdx: idx,
          buildingId: b.id,
          level: 1,
        })).catch(() => {});
      }
    } catch (_) {}
    pruneAndRefreshContainers('pad');
    pruneAndRefreshContainers('friend_kiosk');
    return { ok: true, padIdx: idx, rate: info.rate, totalRate, synergyBonusPct: info.synergyBonusPct, message: msg };
  }

  function buildOrUpgradePad(padIdx, buildingId) {
    const st = getState();
    const idx = (padIdx && typeof padIdx === 'object') ? Number(padIdx.padIdx ?? padIdx.idx) : Number(padIdx);
    const bid = (padIdx && typeof padIdx === 'object') ? (padIdx.buildingId ?? padIdx.building) : buildingId;
    const slot = normalizeGardenPadSlot(st && Array.isArray(st.pads) ? st.pads[idx] : null);
    if (slot && slot.isSharedFromPeer && slot.plantedSkill) {
      playSfx('error');
      const ownerLabel = slot.ownerName || (slot.plantedSkill && slot.plantedSkill.authorName) || '队友';
      const msg = `🌱 这块田正种着队友【${ownerLabel}】的作品，换旁边空木框田盖吧！`;
      runtime.lastWorkshopNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('pad');
      return { ok: false, reason: 'shared_peer_plot', message: msg };
    }
    if (!slot) {
      return constructOnPad(idx, bid);
    }
    return upgradePad(idx);
  }

  function upgradePad(padIdx) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    ensurePads16Length(st);
    const idx = Number(padIdx);
    if (!Number.isInteger(idx) || idx < 0 || idx >= NUM_GARDEN_PADS) {
      return { ok: false, reason: 'invalid_pad', message: '空地编号不对哦' };
    }
    const slot = normalizeGardenPadSlot(st.pads[idx]);
    if (!slot) {
      return { ok: false, reason: 'empty_pad', message: '这块地还是空的，先挑栋小楼盖起来吧！' };
    }
    if (slot.isSharedFromPeer && slot.plantedSkill) {
      playSfx('error');
      const ownerLabel = slot.ownerName || (slot.plantedSkill && slot.plantedSkill.authorName) || '队友';
      const msg = `🌱 这块田正种着队友【${ownerLabel}】的作品，换旁边空木框田盖吧！`;
      runtime.lastWorkshopNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('pad');
      return { ok: false, reason: 'shared_peer_plot', message: msg };
    }
    if (slot.buildingId === 'skill_plot') {
      const msg = '📦 这块田地种着你上传的作品，无需消耗材料升级，可直接一键收获建材或下载源码包！';
      runtime.lastWorkshopNotice = msg;
      pruneAndRefreshContainers('pad');
      return { ok: false, reason: 'skill_plot_no_upgrade', message: msg };
    }
    if (slot.level >= 3) {
      return { ok: false, reason: 'max_level', message: '这栋小楼已经升到最高 Lv.3 啦！' };
    }

    const cost = getUpgradeCost(slot.level);
    if (!hasEnoughMats(cost)) {
      playSfx('error');
      const needBpHint = (cost.blueprint && (st.mats.blueprint || 0) < cost.blueprint)
        ? '（差 1 张 📜升级图纸：点右上角「打铁炉」用 2🪵+1💎 就能画一张，或者找本基地游走商人·老墨跟全司同事互换！）'
        : '';
      const msg = `⚠️ 升级材料还差一点！升到 Lv.${slot.level + 1} 需要 ${formatCostInline(cost)} ${needBpHint}`;
      runtime.lastWorkshopNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('pad');
      return { ok: false, reason: 'insufficient_mats', message: msg };
    }

    const patch = {};
    MAT_IDS.forEach(k => {
      if ((cost[k] || 0) > 0) patch[k] = -(cost[k]);
    });
    if (!ds.updateMats(patch)) {
      return { ok: false, reason: 'insufficient_mats', message: '升级材料不够哦' };
    }

    const nextLv = slot.level + 1;
    ds.batch(s => {
      s.pads[idx] = Object.assign({}, slot, { buildingId: slot.buildingId, level: nextLv });
      s.seasonProgress = Math.min(100, (s.seasonProgress || 0) + 5);
    });
    markDaily('workshop_or_social');

    const info = getPadInfo(idx);
    const totalRate = ds.calcHourlyRate();
    playSfx('upgrade');
    spawnFloat(
      info.padMeta.x,
      Math.max(0.12, info.padMeta.y - 0.06),
      `⬆️ 升到 Lv.${nextLv} (+${info.rate}/h)!`,
      '#fde047'
    );

    const msg = nextLv === 3
      ? `🏆 太棒啦！【${info.building.name}】用上升级图纸升满 Lv.3 豪华版，每小时狂赚 +${info.rate}✨ 积分！`
      : `⬆️ 升级成功！【${info.building.name}】升到 Lv.${nextLv}，每小时能攒 +${info.rate}✨（全院共 +${totalRate}✨/h）！`;
    runtime.lastWorkshopNotice = msg;
    pushLog(msg);
    ds.emit('economy:upgraded', { padIdx: idx, buildingId: slot.buildingId, level: nextLv, rate: info.rate, totalRate });
    try {
      const coop = global.OasisModules && global.OasisModules.LiveCoop;
      if (coop && typeof coop.publishGardenPadUpdate === 'function') {
        Promise.resolve(coop.publishGardenPadUpdate({
          action: 'upgrade',
          padIdx: idx,
          buildingId: slot.buildingId,
          level: nextLv,
        })).catch(() => {});
      }
    } catch (_) {}
    pruneAndRefreshContainers('pad');
    return { ok: true, newLevel: nextLv, rate: info.rate, totalRate, message: msg };
  }

  function demolishPad(padIdx) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    ensurePads16Length(st);
    const idx = Number(padIdx);
    const slot = (Number.isInteger(idx) && idx >= 0 && idx < NUM_GARDEN_PADS) ? normalizeGardenPadSlot(st.pads[idx]) : null;
    if (!slot) {
      return { ok: false, reason: 'empty_pad', message: '这块地本来就是空的哦' };
    }
    if (slot.isSharedFromPeer) {
      playSfx('error');
      const warnMsg = '⚠️ 这是队友种下的作品，不能误拆哟～';
      runtime.lastWorkshopNotice = warnMsg;
      pushLog(warnMsg);
      pruneAndRefreshContainers('pad');
      return { ok: false, reason: 'shared_peer_protected', message: warnMsg };
    }

    if (slot.buildingId === 'skill_plot') {
      const skillTitle = (slot.plantedSkill && slot.plantedSkill.title) || '上传作品';
      clearMyPlantedPad(idx);
      ds.batch(s => {
        s.pads[idx] = null;
      });
      try { ds.saveNow?.(); } catch (_) {}
      playSfx('click');
      const clearMsg = `🧹 已腾出 ${idx + 1} 号展台（《${skillTitle}》仍永久保留在【🏪 部门作品货架栏】中，随时可下载）！`;
      runtime.lastWorkshopNotice = clearMsg;
      pushLog(clearMsg);
      ds.emit('economy:demolished', { padIdx: idx, refund: { wood: 0, leaf: 0, dew: 0 } });
      try {
        const coop = global.OasisModules && global.OasisModules.LiveCoop;
        if (coop && typeof coop.publishGardenPadUpdate === 'function') {
          Promise.resolve(coop.publishGardenPadUpdate({ action: 'demolish', padIdx: idx })).catch(() => {});
        }
      } catch (_) {}
      pruneAndRefreshContainers('pad');
      pruneAndRefreshContainers('home_garden');
      return { ok: true, refund: { wood: 0, leaf: 0, dew: 0 }, message: clearMsg };
    }
    const b = getBuildingsMap()[slot.buildingId];
    const refund = {
      wood: b && b.cost.wood > 0 ? Math.max(1, Math.floor(b.cost.wood / 2)) : 0,
      leaf: b && b.cost.leaf > 0 ? Math.max(1, Math.floor(b.cost.leaf / 2)) : 0,
      dew:  b && b.cost.dew > 0  ? Math.floor(b.cost.dew / 2) : 0,
    };

    ds.batch(s => {
      s.pads[idx] = null;
    });
    ds.updateMats(refund);
    playSfx('click');

    const refundTxt = formatCostInline(refund) || '一点木头叶子';
    const msg = `♻️ 已拆掉 ${idx + 1} 号地上的【${b ? b.name : '小楼'}】，退回材料 ${refundTxt}。`;
    runtime.lastWorkshopNotice = msg;
    pushLog(msg);
    ds.emit('economy:demolished', { padIdx: idx, refund });
    try {
      const coop = global.OasisModules && global.OasisModules.LiveCoop;
      if (coop && typeof coop.publishGardenPadUpdate === 'function') {
        Promise.resolve(coop.publishGardenPadUpdate({ action: 'demolish', padIdx: idx })).catch(() => {});
      }
    } catch (_) {}
    pruneAndRefreshContainers('pad');
    pruneAndRefreshContainers('friend_kiosk');
    return { ok: true, refund, message: msg };
  }

  function collectBuildingPoints() {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, collected: 0, message: '状态未就绪' };

    const amt = Math.floor(st.pendingPoints || 0);
    if (amt <= 0) {
      const msg = '⏳ 小院里的房子正在努力攒下一波积分（每 3 秒多跳一次），稍等几秒再来收吧！';
      runtime.lastWorkshopNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('pad');
      return { ok: false, collected: 0, totalPoints: st.points, message: msg };
    }

    ds.batch(s => {
      s.pendingPoints = Math.max(0, (s.pendingPoints || 0) - amt);
    });
    ds.addPoints(amt, 'building_collect');
    markDaily('workshop_or_social');
    playSfx('coin');
    spawnFloat(0.50, 0.50, `+${amt} ✨积分到手!`, '#fde047');

    const msg = `✨ 哗啦啦！收下基地攒好的 ${amt} 星光积分（兜里共有 ✨${st.points}，可去南门皇家星光珍宝殿兑换好礼）！`;
    runtime.lastWorkshopNotice = msg;
    pushLog(msg);
    ds.emit('economy:collected', { collected: amt, totalPoints: st.points });
    pruneAndRefreshContainers('pad');
    pruneAndRefreshContainers('store');
    return { ok: true, collected: amt, totalPoints: st.points, message: msg };
  }

  function patrolAndCollectWorkshop() {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    const builtPads = Array.isArray(st.pads)
      ? st.pads.map((sl, i) => (sl ? i : -1)).filter(i => i >= 0)
      : [];
    if (builtPads.length === 0) {
      playSfx('error');
      const emptyMsg = '🏡 小院 8 座木台还是空的呢！先挑块空地盖起第 1 栋小楼，就能一键巡院收齐产出啦！';
      runtime.lastWorkshopNotice = emptyMsg;
      pushLog(emptyMsg);
      pruneAndRefreshContainers('pad');
      return { ok: false, reason: 'no_buildings', builtCount: 0, totalPointsGained: 0, message: emptyMsg };
    }

    const pendingInt = Math.max(0, Math.floor(st.pendingPoints || 0));
    const todayYmd = nowSgtYmdStr();
    const alreadyPatrolledToday = Boolean(
      runtime.patrolBonusDate === todayYmd || st.lastWorkshopPatrolDate === todayYmd
    );

    if (alreadyPatrolledToday && pendingInt <= 0) {
      const waitMsg = '🌾 小熊猫木匠刚带队巡完院子收齐过产出啦（今日额外巡院红利已入袋），等小楼再跳几波新积分再来收吧～';
      runtime.lastWorkshopNotice = waitMsg;
      pushLog(waitMsg);
      pruneAndRefreshContainers('pad');
      return {
        ok: false,
        reason: 'already_collected',
        builtCount: builtPads.length,
        collectedPending: 0,
        patrolBonusPts: 0,
        totalPointsGained: 0,
        firstPatrolToday: false,
        message: waitMsg,
      };
    }

    const petQuota = getPetGuardQuotaSummarySafe();
    const petLvl = Math.max(1, Math.min(4, Math.floor(Number((petQuota && petQuota.level) || (getActiveCustomAiPet() && getActiveCustomAiPet().level) || 1))));
    const petPatrolTable = [5, 10, 15, 20];
    const patrolBonusPts = alreadyPatrolledToday ? 0 : petPatrolTable[petLvl - 1];
    const totalPts = pendingInt + patrolBonusPts;
    const bonusMats = alreadyPatrolledToday ? null : { leaf: 1, dew: 1 };

    runtime.patrolBonusDate = todayYmd;
    ds.batch(s => {
      if (pendingInt > 0) {
        s.pendingPoints = Math.max(0, (s.pendingPoints || 0) - pendingInt);
      }
      s.lastWorkshopPatrolDate = todayYmd;
      s.seasonProgress = Math.min(100, (s.seasonProgress || 0) + 4);
    });

    if (pendingInt > 0) {
      ds.addPoints(pendingInt, 'building_collect');
    }
    if (patrolBonusPts > 0) {
      ds.addPoints(patrolBonusPts, 'pet_patrol');
    }
    if (bonusMats) {
      ds.updateMats(bonusMats);
    }

    markDaily('workshop_or_social');
    tryUnlockAchievement('luban');
    playSfx('reward');

    const floatTxt = bonusMats
      ? `🌾 巡院收齐 +${totalPts}✨ +1🍃 +1💧!`
      : `🌾 巡院收齐 +${totalPts}✨!`;
    spawnFloat(0.51, 0.48, floatTxt, '#fde047');

    const msg = bonusMats
      ? `🌾 一键巡院大丰收！巡遍全院 ${builtPads.length} 栋小楼，收齐产出 + 今日巡院红利共 +${totalPts}✨ 积分，还顺手捡到 🍃新鲜叶子×1 + 💧早晨露水×1！`
      : `🌾 一键巡院完成！已把全院 ${builtPads.length} 栋小楼攒下的 +${totalPts}✨ 积分全部收进兜里！`;
    runtime.lastWorkshopNotice = msg;
    pushLog(msg);
    ds.emit('workshop:harvestAll', {
      builtCount: builtPads.length,
      collectedPending: pendingInt,
      patrolBonusPts,
      totalPointsGained: totalPts,
      bonusMats,
    });
    ds.emit('economy:collected', { collected: totalPts, totalPoints: st.points, viaPatrol: true });
    pruneAndRefreshContainers('pad');
    pruneAndRefreshContainers('store');
    pruneAndRefreshContainers('forge');
    return {
      ok: true,
      builtCount: builtPads.length,
      collectedPending: pendingInt,
      patrolBonusPts,
      totalPointsGained: totalPts,
      bonusMats,
      firstPatrolToday: !alreadyPatrolledToday,
      message: msg,
    };
  }

  function transmute(recipeId) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    const rec = ALCHEMY_RECIPES[recipeId];
    if (!rec) return { ok: false, reason: 'invalid_recipe', message: '没找到这个合成配方哦' };

    if (!hasEnoughMats(rec.inputs)) {
      playSfx('error');
      const msg = `⚠️ 炉子材料还差一点！【${rec.titleZh}】需要 ${formatCostInline(rec.inputs)}。`;
      runtime.lastWorkshopNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('forge');
      pruneAndRefreshContainers('pad');
      return { ok: false, reason: 'insufficient_mats', message: msg };
    }

    const patch = {};
    Object.entries(rec.inputs).forEach(([k, q]) => {
      patch[k] = -(patch[k] || 0) - q;
    });
    patch[rec.output.item] = (patch[rec.output.item] || 0) + rec.output.qty;

    if (!ds.updateMats(patch)) {
      return { ok: false, reason: 'update_failed', message: '材料不够哦' };
    }

    markDaily('workshop_or_social');
    const outMeta = getItemMeta(rec.output.item);
    const forgePos = (ds.MAPS && ds.MAPS.workshop && ds.MAPS.workshop.forgePos) || { x: 0.412, y: 0.235 };
    playSfx(recipeId === 'blueprint' ? 'upgrade' : 'astral');
    spawnFloat(forgePos.x, forgePos.y, `+${rec.output.qty}${outMeta.icon}${outMeta.name}!`, '#c4b5fd');

    const msg = `🔥 打铁炉出锅啦！用 ${formatCostInline(rec.inputs)} 做出了 ${outMeta.icon}${outMeta.name}×${rec.output.qty}！`;
    runtime.lastWorkshopNotice = msg;
    pushLog(msg);
    ds.emit('economy:transmuted', { recipeId, output: rec.output });
    pruneAndRefreshContainers('forge');
    pruneAndRefreshContainers('pad');
    pruneAndRefreshContainers('bazaar');
    return { ok: true, recipeId, output: rec.output, message: msg };
  }

  function transmuteAmber() {
    return transmute('amber');
  }

  function transmuteBlueprint() {
    return transmute('blueprint');
  }

  function transmuteDew() {
    return transmute('dew');
  }

  function hasBuiltFriendKiosk() {
    const ds = getDS();
    if (ds && typeof ds.hasBuiltFriendKiosk === 'function') {
      return Boolean(ds.hasBuiltFriendKiosk());
    }
    const st = getState();
    return Boolean(st && Array.isArray(st.pads) && st.pads.some(sl => sl && sl.buildingId === 'friend_kiosk'));
  }

  function findFirstEmptyPadIdx() {
    const st = getState();
    if (!st || !Array.isArray(st.pads)) return 0;
    const idx = st.pads.findIndex(sl => !sl);
    return idx >= 0 ? idx : 0;
  }

  function craftFriendToken(qty = 1) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    if (!hasBuiltFriendKiosk()) {
      playSfx('error');
      const needMsg = '⚠️ 还没盖【💌 同心信物小铺】呢！请先在东门小院空石台花 🪵2 + 🍃2 亲手盖起一座【💌 同心信物小铺】，就能在铺子里兑换【🤝 同心信物】啦！';
      runtime.lastWorkshopNotice = needMsg;
      pushLog(needMsg);
      pruneAndRefreshContainers('pad');
      pruneAndRefreshContainers('forge');
      pruneAndRefreshContainers('friend_kiosk');
      return { ok: false, reason: 'need_building', message: needMsg };
    }

    if (typeof ds.craftFriendToken === 'function') {
      const res = ds.craftFriendToken(qty);
      if (!res || !res.ok) {
        playSfx('error');
        const failMsg = (res && res.message) || `⚠️ 兑换材料还差一点！制作 1 枚【🤝 同心信物】需要 🪵1 + 🍃1 + ✨25 积分（当前：🪵${st.mats.wood} · 🍃${st.mats.leaf} · ✨${Math.floor(st.points || 0)}）。`;
        runtime.lastWorkshopNotice = failMsg;
        pushLog(failMsg);
        pruneAndRefreshContainers('pad');
        pruneAndRefreshContainers('forge');
        pruneAndRefreshContainers('friend_kiosk');
        return Object.assign({ ok: false, reason: 'insufficient_resources', message: failMsg }, res || {});
      }
      markDaily('workshop_or_social');
      playSfx('reward');
      spawnFloat(0.50, 0.44, '+1 🤝同心信物!', '#f472b6');
      const okMsg = res.message || `💌 手作完成！成功兑出 1 枚【🤝 同心信物】（兜里共有 ${st.friendTokens || 1} 枚）！快回大厅走近同事按 [E] 递上信物结为好友吧！`;
      runtime.lastWorkshopNotice = okMsg;
      pushLog(okMsg);
      pruneAndRefreshContainers('pad');
      pruneAndRefreshContainers('forge');
      pruneAndRefreshContainers('friend_kiosk');
      return Object.assign({ ok: true, friendTokens: st.friendTokens, message: okMsg }, res);
    }

    const n = Math.max(1, Math.min(9, Math.floor(Number(qty) || 1)));
    const unlimitedPts = isUnlimitedStarlight();
    if ((st.mats.wood || 0) < n || (st.mats.leaf || 0) < n || (!unlimitedPts && (st.points || 0) < 25 * n)) {
      playSfx('error');
      const failMsg = `⚠️ 兑换材料还差一点！制作 ${n} 枚【🤝 同心信物】需要 🪵${n} + 🍃${n} + ✨${25 * n} 积分（当前：🪵${st.mats.wood} · 🍃${st.mats.leaf} · ✨${Math.floor(st.points || 0)}）。`;
      runtime.lastWorkshopNotice = failMsg;
      pushLog(failMsg);
      pruneAndRefreshContainers('pad');
      pruneAndRefreshContainers('forge');
      pruneAndRefreshContainers('friend_kiosk');
      return { ok: false, reason: 'insufficient_resources', message: failMsg };
    }

    if (!ds.updateMats({ wood: -n, leaf: -n })) {
      return { ok: false, reason: 'insufficient_mats', message: '木头或新鲜叶子不够哦' };
    }
    if (!unlimitedPts) {
      if (typeof ds.spendPoints === 'function') ds.spendPoints(25 * n, 'store_redeem');
      else ds.addPoints(-25 * n, 'store_redeem');
    }
    ds.batch(s => {
      s.friendTokens = Math.max(0, Math.floor(s.friendTokens || 0)) + n;
    });
    markDaily('workshop_or_social');
    playSfx('reward');
    spawnFloat(0.50, 0.44, `+${n} 🤝同心信物!`, '#f472b6');

    const okMsg = `💌 手作完成！成功兑出 ${n} 枚【🤝 同心信物】（兜里共有 ${st.friendTokens} 枚）！快回大厅走近同事按 [E] 递上信物结为好友吧！`;
    runtime.lastWorkshopNotice = okMsg;
    pushLog(okMsg);
    ds.emit('economy:friendTokenCrafted', { friendTokens: st.friendTokens });
    pruneAndRefreshContainers('pad');
    pruneAndRefreshContainers('forge');
    pruneAndRefreshContainers('friend_kiosk');
    return { ok: true, friendTokens: st.friendTokens, message: okMsg };
  }

  function resolveMyHomeDeptIdSafe() {
    const ds = getDS();
    const st = getState();
    const raw = (ds && typeof ds.getMyDeptId === 'function' ? ds.getMyDeptId() : '')
      || (st && (st.myDeptId || (st.employee && st.employee.deptId)))
      || 'dept_agent';
    return resolveNeighborDeptKey(raw) || 'dept_agent';
  }

  function resolveMyHomeDeptFarmSafe() {
    const myId = resolveMyHomeDeptIdSafe();
    const ds = getDS();
    const list = (ds && Array.isArray(ds.DEPT_FARMS_11) && ds.DEPT_FARMS_11.length > 0) ? ds.DEPT_FARMS_11 : DEPT_FARMS_11;
    const hit = list.find(f => f && (f.deptId === myId || f.id === myId));
    if (hit) {
      return Object.assign({}, hit, {
        deptId: hit.deptId || hit.id || myId,
        deptName: hit.deptName || hit.name || '新加坡智能体组',
        gardenName: hit.gardenName || hit.farmName || '晴空椰林Skill 基地',
        flag: hit.flag || hit.icon || '🌴',
      });
    }
    return DEPT_FARMS_11[0];
  }

  function renderModalStarlightBadgeHtml(stOpt) {
    const st = stOpt || getState();
    const unlimited = isUnlimitedStarlight();
    const pts = Math.max(0, Math.floor(Number(st && st.points) || 0));
    const disp = unlimited ? '∞' : `${formatPointsNum(pts)} ✨`;
    return `<span class="econ-metric-pts" data-econ-starlight-live="1" style="display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:999px;background:#3b2606;border:1px solid #f59e0b;color:#fef08a;font-size:12px;font-weight:800;white-space:nowrap">✦ 当前星光：${disp}</span>`;
  }

  function refreshAllLiveStarlightBadges() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    const st = getState();
    const unlimited = isUnlimitedStarlight();
    const pts = Math.max(0, Math.floor(Number(st && st.points) || 0));
    const txt = unlimited ? '✦ 当前星光：∞' : `✦ 当前星光：${formatPointsNum(pts)} ✨`;
    document.querySelectorAll('[data-econ-starlight-live]').forEach(el => {
      el.textContent = txt;
    });
    const petDashStar = document.getElementById('oasis-pet-dash-starlight');
    if (petDashStar) petDashStar.textContent = txt;
  }

  function addNpcFriendFrictionless(cwOrId) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state' };
    const cwId = typeof cwOrId === 'string'
      ? cwOrId.trim()
      : String((cwOrId && (cwOrId.id || cwOrId.seatCode || cwOrId.name)) || '').trim();
    const cwName = (cwOrId && typeof cwOrId === 'object' && (cwOrId.name || cwOrId.nickname))
      ? String(cwOrId.name || cwOrId.nickname)
      : (cwId || '绿洲同事');
    if (!cwId) return { ok: false, reason: 'missing_id' };

    if (!st.friends || typeof st.friends !== 'object') st.friends = {};
    const already = Boolean(st.friends[cwId]);
    st.friends[cwId] = Object.assign({}, typeof st.friends[cwId] === 'object' ? st.friends[cwId] : {}, {
      id: cwId,
      name: cwName,
      addedAt: Date.now(),
      unlocked: true,
    });
    playSfx('reward');
    const msg = already
      ? `💛 你和【${cwName}】已经是贴心好友啦，随时自由畅聊！`
      : `💛 已一键与【${cwName}】温暖结为好友（免信物直通）！`;
    pushLog(msg);
    if (typeof ds.save === 'function') {
      try { ds.save(); } catch (_) {}
    }
    if (typeof ds.emit === 'function') {
      try { ds.emit('friend:added', { id: cwId, friendId: cwId, name: cwName, freeAdd: true }); } catch (_) {}
    }
    return { ok: true, id: cwId, name: cwName, alreadyFriend: already, message: msg };
  }

  function installFrictionlessFriendAddShim(ds) {
    if (!ds || ds.__frictionlessFriendShimInstalled) return;
    ds.__frictionlessFriendShimInstalled = true;
    const origReq = typeof ds.requestAddFriend === 'function' ? ds.requestAddFriend.bind(ds) : null;
    try {
      ds.requestAddFriend = function (cwOrId, opts) {
        if (origReq) {
          try {
            const res = origReq(cwOrId, Object.assign({ free: true, skipTokenCheck: true }, opts || {}));
            if (res && res.ok) return res;
            if (res && (res.reason === 'already_friend' || res.alreadyFriend)) return Object.assign({ ok: true }, res);
          } catch (_) {}
        }
        return addNpcFriendFrictionless(cwOrId);
      };
    } catch (_) {}
  }

  function goBackToStudioForFriends() {
    const ds = getDS();
    if (!ds) return false;
    if (global.OasisDialogue && typeof global.OasisDialogue.close === 'function') {
      global.OasisDialogue.close();
    }
    if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
      global.DioramaEngine.switchScene('studio');
    } else if (typeof ds.switchMap === 'function') {
      ds.switchMap('studio');
    }
    pushLog('💛 已回到办公大厅！走近任意同事即可 1 键温暖加好友、自由畅聊（无需消耗任何同心信物）！');
    return true;
  }

  function goToWardrobe() {
    const ds = getDS();
    if (!ds) return false;
    if (global.OasisDialogue && typeof global.OasisDialogue.close === 'function') {
      global.OasisDialogue.close();
    }
    playSfx('dress');
    if (global.DioramaWardrobe && typeof global.DioramaWardrobe.openModal === 'function') {
      global.DioramaWardrobe.openModal();
    } else if (global.DioramaWardrobe && typeof global.DioramaWardrobe.open === 'function') {
      global.DioramaWardrobe.open();
    } else if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
      global.DioramaEngine.switchScene('studio');
    } else if (typeof ds.switchMap === 'function') {
      ds.switchMap('studio');
    }
    pushLog('👗 已在大厅开启衣橱换装体验（108套潮服自由混搭）！');
    return true;
  }

  // --------------------------------------------------------------------------
  // 3B. SKILL PLOT PLANTING (`st.pads[0..7]`) & ZERO-DEPENDENCY PURE ES6 ZIP BUNDLER
  // --------------------------------------------------------------------------
  const SKILL_PLOT_CYCLE_MS = 15 * 60 * 1000;

  const SHELF_STORAGE_KEY = 'oasis_shelf_works_v26';
  const MY_PLANTED_PADS_STORAGE_KEY = 'oasis_my_planted_pads_v26';
  const PHONE_STRIP_RE = /(?:\+?65[\s-]?\d{4}[\s-]?\d{4}|\+?86[\s-]?1[3-9]\d{9}|\b1[3-9]\d[\s-]?\d{4}[\s-]?\d{4}\b|\b\d{8,11}\b)/g;

  function stripPhoneNumbers(rawStr, fallback = '绿洲伙伴') {
    const cleaned = String(rawStr ?? '')
      .replace(PHONE_STRIP_RE, '')
      .replace(/\(\s*\)|（\s*）/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    return cleaned || fallback;
  }

  function roleToTrackCategory(rawRoleOrCat) {
    const s = String(rawRoleOrCat || '').trim();
    if (s === '产品' || /prod|产品/i.test(s)) return '产品';
    if (s === '技术' || /arch|tech|技术|研发|基建/i.test(s)) return '技术';
    if (s === '业务' || /biz|growth|业务|增长|运营/i.test(s)) return '业务';
    return '产品';
  }

  function categoryToRoleId(cat) {
    const c = roleToTrackCategory(cat);
    if (c === '技术') return 'Architect';
    if (c === '业务') return 'BizDriver';
    return 'ProdBuilder';
  }

  const DOWNLOADED_SKILL_FP_LOCAL_KEY = 'oasis_bazaar_dl_skill_fp_v1';
  const PEER_RATED_SKILLS_LOCAL_KEY = 'oasis_peer_rated_skills_v1';

  function getPeerRatedSkillMap() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(PEER_RATED_SKILLS_LOCAL_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_) {}
    return {};
  }

  function savePeerRatedSkillMap(mapObj) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(PEER_RATED_SKILLS_LOCAL_KEY, JSON.stringify(mapObj || {}));
      }
    } catch (_) {}
  }

  function computeAgentStarRating(item = {}) {
    const idKey = String(item.id || item.workId || item.title || 'oasis');
    const peerMap = getPeerRatedSkillMap();
    const myPeerEntry = peerMap[idKey] || peerMap[String(item.title || '')] || null;
    if (myPeerEntry && Number(myPeerEntry.stars) >= 1) {
      const stNum = Math.max(1, Math.min(5, Math.round(Number(myPeerEntry.stars))));
      return {
        stars: stNum,
        starIcons: '⭐'.repeat(stNum),
        aiExtractScore: 0,
        hasPeerRating: true,
        rubricTag: '⭐ 同事试用评分',
      };
    }
    const synced = runtime.remoteAgentRatings[idKey] || runtime.remoteAgentRatings[String(item.title || '')] || null;
    if (synced && Number(synced.agentStars) >= 1) {
      const stNum = Math.max(1, Math.min(5, Math.round(Number(synced.agentStars))));
      return {
        stars: stNum,
        starIcons: '⭐'.repeat(stNum),
        aiExtractScore: 0,
        hasPeerRating: true,
        rubricTag: '⭐ 同事试用评分',
      };
    }
    const isFreshMine = Boolean(item.mine && (!Number(item.reuses) || Number(item.reuses) <= 1) && !item.peerRated);
    if (isFreshMine) {
      return {
        stars: 0,
        starIcons: '⏳',
        aiExtractScore: 0,
        hasPeerRating: false,
        rubricTag: '⏳ 待下载试用后人工打分',
      };
    }
    const stNum = Number.isFinite(Number(item.agentStars)) && Number(item.agentStars) >= 1
      ? Math.max(1, Math.min(5, Math.round(Number(item.agentStars))))
      : 4;
    return {
      stars: stNum,
      starIcons: '⭐'.repeat(stNum),
      aiExtractScore: 0,
      hasPeerRating: true,
      rubricTag: '⭐ 同事试用评分',
    };
  }

  function normalizeSkillAntiCheatText(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[\s\p{P}\p{S}]+/gu, '');
  }

  function skill3GramJaccard(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    if (a.length < 6 || b.length < 6) return 0;
    const grams = str => {
      const set = new Set();
      for (let i = 0; i <= str.length - 3; i++) set.add(str.slice(i, i + 3));
      return set;
    };
    const sa = grams(a.slice(0, 1200));
    const sb = grams(b.slice(0, 1200));
    if (!sa.size || !sb.size) return 0;
    let inter = 0;
    sa.forEach(g => { if (sb.has(g)) inter += 1; });
    const union = sa.size + sb.size - inter;
    return union > 0 ? inter / union : 0;
  }

  function recordSkillDownloadFingerprintSafe(work) {
    if (!work || typeof work !== 'object') return;
    try {
      if (global.DioramaAI && typeof global.DioramaAI.recordDownloadedSkillFingerprint === 'function') {
        global.DioramaAI.recordDownloadedSkillFingerprint(work);
      }
    } catch (_) {}
    try {
      if (global.OasisDailyCheckin && typeof global.OasisDailyCheckin.recordDownloadedSkill === 'function') {
        global.OasisDailyCheckin.recordDownloadedSkill({
          workId: work.id || work.workId || work.title || '',
          title: work.title || work.name || '同事分享的 Skill',
          author: work.authorName || work.author || '绿洲同事',
        });
      }
    } catch (_) {}
    try {
      if (global.localStorage) {
        const raw = global.localStorage.getItem(DOWNLOADED_SKILL_FP_LOCAL_KEY);
        const list = raw ? JSON.parse(raw) : [];
        const arr = Array.isArray(list) ? list : [];
        const titleNorm = normalizeSkillAntiCheatText(work.title || work.name || '');
        const bodyNorm = normalizeSkillAntiCheatText(
          work.content || work.downloadContent || work.body || work.template || work.summary || work.desc || ''
        );
        if (titleNorm || bodyNorm) {
          const filtered = arr.filter(x => x && !(x.titleNorm === titleNorm && x.bodyNorm === bodyNorm));
          filtered.unshift({
            workId: String(work.id || work.workId || ''),
            title: String(work.title || work.name || '').slice(0, 80),
            titleNorm: titleNorm.slice(0, 120),
            bodyNorm: bodyNorm.slice(0, 1400),
            ts: Date.now(),
          });
          global.localStorage.setItem(DOWNLOADED_SKILL_FP_LOCAL_KEY, JSON.stringify(filtered.slice(0, 80)));
        }
      }
    } catch (_) {}
  }

  function collectAllCrossDeptReferenceSkills() {
    const existingWorks = [];
    try {
      const shelf = getShelfWorks('all', '');
      if (Array.isArray(shelf)) existingWorks.push(...shelf);
    } catch (_) {}
    try {
      if (Array.isArray(runtime.localShelfWorks)) existingWorks.push(...runtime.localShelfWorks);
      if (Array.isArray(runtime.remoteShelfWorks)) existingWorks.push(...runtime.remoteShelfWorks);
    } catch (_) {}
    try {
      NEIGHBOR_DEPTS.forEach(d => {
        if (!d) return;
        if (d.topPrompt || d.topPromptBody) {
          existingWorks.push({
            id: `dept_top_${d.id}`,
            deptId: d.id,
            deptName: d.deptName || d.shortLabel || '',
            title: d.topPrompt || '',
            body: d.topPromptBody || '',
            summary: d.specialtyDesc || '',
          });
        }
        if (typeof getNeighborDeptDetail === 'function') {
          try {
            const det = getNeighborDeptDetail(d.id);
            if (det && Array.isArray(det.plots)) {
              det.plots.forEach(pl => {
                if (pl && (pl.title || pl.prompt || pl.body || pl.summary)) {
                  existingWorks.push({
                    id: pl.id || `plot_${d.id}_${pl.idx || 0}`,
                    deptId: d.id,
                    deptName: d.deptName || '',
                    title: pl.title || pl.skillTitle || '',
                    body: pl.body || pl.prompt || pl.downloadContent || pl.summary || '',
                    summary: pl.summary || pl.desc || '',
                  });
                }
              });
            }
          } catch (_) {}
        }
      });
    } catch (_) {}
    return existingWorks;
  }

  async function verifyOriginalSkillBeforeUpload(candidate = {}) {
    const existingWorks = collectAllCrossDeptReferenceSkills();

    // 1. Primary check via DioramaAI.verifySkillUploadOriginality (3-gram Jaccard + OasisCloudSDK)
    if (global.DioramaAI && typeof global.DioramaAI.verifySkillUploadOriginality === 'function') {
      try {
        const aiCheck = await global.DioramaAI.verifySkillUploadOriginality(candidate, existingWorks);
        if (aiCheck && (aiCheck.allowed === false || aiCheck.duplicate === true || aiCheck.blocked === true)) {
          return {
            blocked: true,
            duplicate: Boolean(aiCheck.duplicate !== false),
            error: aiCheck.matchType || 'duplicate_skill_blocked',
            message: String(aiCheck.reason || aiCheck.message || '🛡️ 防刷分拦截：检测到与已下载或货架已有 Skill 高度相似/重复，本次上传已拦截（+0✨），请分享你自己的真实原创工具哦！'),
          };
        }
      } catch (_) {}
    }

    // 2. Deterministic local fallback against downloaded fingerprints & existing shelf works
    const candTitleNorm = normalizeSkillAntiCheatText(candidate.title || '');
    const candBodyNorm = normalizeSkillAntiCheatText(
      [candidate.body, candidate.content, candidate.summary, candidate.contentPreview].filter(Boolean).join(' ')
    );
    try {
      const rawDl = global.localStorage && global.localStorage.getItem(DOWNLOADED_SKILL_FP_LOCAL_KEY);
      const dlList = rawDl ? JSON.parse(rawDl) : [];
      if (Array.isArray(dlList)) {
        for (let i = 0; i < dlList.length; i++) {
          const fp = dlList[i];
          if (!fp) continue;
          if (candTitleNorm.length >= 3 && candTitleNorm === fp.titleNorm) {
            return {
              blocked: true,
              duplicate: true,
              error: 'downloaded_reupload_blocked',
              message: `🛡️ 防搬运拦截：你刚下载过同名 Skill《${fp.title || candidate.title}》，改头换面重新上传无法获得星光（+0✨）！`,
            };
          }
          if (candBodyNorm.length >= 12 && fp.bodyNorm && skill3GramJaccard(candBodyNorm, fp.bodyNorm) >= 0.68) {
            return {
              blocked: true,
              duplicate: true,
              error: 'downloaded_reupload_blocked',
              message: `🛡️ 防搬运拦截：检测到内容与你下载过的《${fp.title || '已有 Skill'}》高度重合，禁止搬运刷分（+0✨）！`,
            };
          }
        }
      }
    } catch (_) {}

    for (let i = 0; i < existingWorks.length; i++) {
      const w = existingWorks[i];
      if (!w || typeof w !== 'object') continue;
      const wTitleNorm = normalizeSkillAntiCheatText(w.title || '');
      const wBodyNorm = normalizeSkillAntiCheatText([w.body, w.template, w.summary, w.desc].filter(Boolean).join(' '));
      if (candTitleNorm.length >= 3 && candTitleNorm === wTitleNorm) {
        return {
          blocked: true,
          duplicate: true,
          error: 'duplicate_skill_blocked',
          message: `🛡️ 重复上传拦截：货架上已有同名 Skill《${w.title}》，请勿重复上传刷星光（+0✨）！`,
        };
      }
      if (candBodyNorm.length >= 14 && wBodyNorm.length >= 14 && skill3GramJaccard(candBodyNorm, wBodyNorm) >= 0.48) {
        return {
          blocked: true,
          duplicate: true,
          error: 'duplicate_skill_blocked',
          message: `🛡️ 防抄袭微改拦截：内容与${w.deptName ? `【${w.deptName}】` : ''}已有 Skill《${w.title}》重合度过高，不允许复制微改上传刷星光（+0✨）！`,
        };
      }
    }

    return { blocked: false, duplicate: false };
  }

  function ratePeerSkillWork(workId, stars = 5) {
    const ds = getDS();
    const wid = String(workId || '').trim();
    if (!wid) return { ok: false, message: '未找到要评分的 Skill' };
    const cleanStars = Math.max(1, Math.min(5, Math.round(Number(stars) || 5)));
    const peerMap = getPeerRatedSkillMap();
    peerMap[wid] = { stars: cleanStars, ts: Date.now() };
    savePeerRatedSkillMap(peerMap);

    let gained = 0;
    if (ds && typeof ds.addPoints === 'function') {
      const before = Number(ds.state?.points || 0);
      ds.addPoints(8, 'skill_rate');
      const after = Number(ds.state?.points || 0);
      gained = Math.max(0, after - before);
    }
    const msg = gained > 0
      ? `⭐ 已提交同事试用人工打分（${cleanStars}★），获得今日评分礼 +${gained}✨！`
      : `⭐ 已记录你的试用人工打分（${cleanStars}★）！（今日评分星光 +8✨ 已领过啦）`;
    runtime.lastBazaarNotice = msg;
    runtime.lastGalleryNotice = msg;
    pushLog(msg);
    if (gained > 0) {
      playSfx('reward');
      spawnFloat(0.50, 0.44, `⭐ 同事试用打分 +${gained}✨!`, '#fde047');
    } else {
      playSfx('click');
    }
    pruneAndRefreshContainers('bazaar', { force: true });
    pruneAndRefreshContainers('gallery', { force: true });
    return { ok: true, stars: cleanStars, pointsGained: gained, message: msg };
  }

  function safeReadLocalJson(key, fb) {
    const ds = getDS();
    let raw = null;
    if (ds && typeof ds.safeStorageGet === 'function') {
      try { raw = ds.safeStorageGet(key); } catch (_) {}
    }
    if (raw == null) {
      try { raw = global.localStorage ? global.localStorage.getItem(key) : null; } catch (_) {}
    }
    if (!raw || typeof raw !== 'string') return fb;
    try {
      const parsed = JSON.parse(raw);
      return parsed != null ? parsed : fb;
    } catch (_) {
      return fb;
    }
  }

  function safeWriteLocalJson(key, obj) {
    const str = JSON.stringify(obj);
    const ds = getDS();
    if (ds && typeof ds.safeStorageSet === 'function') {
      try { ds.safeStorageSet(key, str); return true; } catch (_) {}
    }
    try {
      if (global.localStorage) { global.localStorage.setItem(key, str); return true; }
    } catch (_) {}
    return false;
  }

  function hydrateV26StorageOnce() {
    if (runtime.hydratedV26Storage) return;
    runtime.hydratedV26Storage = true;
    const savedShelf = safeReadLocalJson(SHELF_STORAGE_KEY, []);
    if (Array.isArray(savedShelf)) {
      runtime.localShelfWorks = savedShelf.slice(0, 600);
    }
    const savedPads = safeReadLocalJson(MY_PLANTED_PADS_STORAGE_KEY, null);
    if (savedPads && typeof savedPads === 'object' && !Array.isArray(savedPads)) {
      Object.keys(savedPads).forEach(k => {
        const idx = Number(k);
        if (Number.isInteger(idx) && idx >= 0 && idx < NUM_GARDEN_PADS && savedPads[k] && savedPads[k].plantedSkill) {
          runtime.myPlantedPads[idx] = savedPads[k];
        }
      });
    }
  }

  function persistMyPlantedPad(padIdx, slotObj) {
    hydrateV26StorageOnce();
    if (!Number.isInteger(padIdx) || padIdx < 0 || padIdx >= NUM_GARDEN_PADS || !slotObj || !slotObj.plantedSkill) return;
    const copy = JSON.parse(JSON.stringify(slotObj));
    copy.deptId = copy.deptId || resolveMyHomeDeptIdSafe();
    runtime.myPlantedPads[padIdx] = copy;
    safeWriteLocalJson(MY_PLANTED_PADS_STORAGE_KEY, runtime.myPlantedPads);
  }

  function clearMyPlantedPad(padIdx) {
    hydrateV26StorageOnce();
    delete runtime.myPlantedPads[padIdx];
    safeWriteLocalJson(MY_PLANTED_PADS_STORAGE_KEY, runtime.myPlantedPads);
  }

  function restoreOwnPlantedPadsIfWiped() {
    hydrateV26StorageOnce();
    const ds = getDS();
    const st = getState();
    if (!ds || !st || !Array.isArray(st.pads)) return false;
    const curDeptId = resolveMyHomeDeptIdSafe();
    if (runtime.myPlantedPadsDeptId && runtime.myPlantedPadsDeptId !== curDeptId) {
      runtime.myPlantedPads = {};
      runtime.myPlantedPadsDeptId = curDeptId;
      return false;
    }
    runtime.myPlantedPadsDeptId = curDeptId;
    ensurePads16Length(st);
    let restoredAny = false;
    const toRepublish = [];
    for (let idx = 0; idx < NUM_GARDEN_PADS; idx++) {
      const saved = runtime.myPlantedPads[idx];
      if (!saved || !saved.plantedSkill) continue;
      if (saved.deptId && saved.deptId !== curDeptId) continue;
      const cur = st.pads[idx];
      if (!cur || (!cur.buildingId && !cur.plantedSkill)) {
        st.pads[idx] = JSON.parse(JSON.stringify(saved));
        restoredAny = true;
        toRepublish.push({ idx, slot: st.pads[idx] });
      }
    }
    if (restoredAny) {
      try { ds.saveNow?.(); } catch (_) {}
      toRepublish.forEach(({ idx, slot }) => {
        try {
          const coop = global.OasisModules && global.OasisModules.LiveCoop;
          if (coop && typeof coop.publishGardenPadUpdate === 'function') {
            Promise.resolve(coop.publishGardenPadUpdate({
              action: 'plant',
              padIdx: idx,
              buildingId: 'skill_plot',
              level: slot.level || 1,
              plantedSkill: slot.plantedSkill,
            })).catch(() => {});
          }
        } catch (_) {}
      });
    }
    return restoredAny;
  }

  function persistShelfWorkLocally(workObj) {
    hydrateV26StorageOnce();
    if (!workObj || typeof workObj !== 'object') return;
    const wid = String(workObj.workId || workObj.id || ('wk_' + Date.now())).trim();
    const cat = roleToTrackCategory(workObj.category || workObj.role);
    const rating = computeAgentStarRating(workObj);
    const entry = {
      id: wid,
      workId: wid,
      deptId: String(workObj.deptId || 'dept_agent'),
      deptName: stripPhoneNumbers(workObj.deptName || '新加坡智能体组', '新加坡智能体组'),
      category: cat,
      role: categoryToRoleId(cat),
      icon: String(workObj.icon || (cat === '技术' ? '🏗️' : cat === '业务' ? '📈' : '🚀')),
      author: stripPhoneNumbers(workObj.authorName || workObj.author || '绿洲共创伙伴', '绿洲共创伙伴'),
      title: stripPhoneNumbers(workObj.title || '实用Agent作品包', '实用Agent作品包').slice(0, 96),
      summary: stripPhoneNumbers(workObj.summary || workObj.desc || workObj.body || '', '').slice(0, 260),
      body: String(workObj.body || workObj.contentPreview || workObj.summary || workObj.title || '').slice(0, 4000),
      fileName: String(workObj.fileName || `${workObj.title || 'skill_pack'}.zip`).slice(0, 96),
      agentStars: rating.stars,
      aiExtractScore: rating.aiExtractScore,
      reuses: Math.max(1, Math.floor(Number(workObj.downloads ?? workObj.reuses ?? 1))),
      mine: Boolean(workObj.mine !== false),
      createdAt: Number(workObj.createdAt) || Date.now(),
      ...(Array.isArray(workObj.bundleFiles) ? { bundleFiles: workObj.bundleFiles.slice(0, 6) } : {}),
    };
    runtime.localShelfWorks = [entry, ...runtime.localShelfWorks.filter(x => x && (x.id !== wid && x.title !== entry.title))].slice(0, 600);
    safeWriteLocalJson(SHELF_STORAGE_KEY, runtime.localShelfWorks);
    return entry;
  }

  function canUseOasisApi() {
    if (typeof global.fetch !== 'function') return false;
    if (global.location && global.location.protocol === 'file:') return false;
    const lc = global.OasisModules && global.OasisModules.LiveCoop;
    if (lc && typeof lc.canUseBackendApi === 'function') return lc.canUseBackendApi();
    return true;
  }

  function oasisApiUrl(path) {
    const lc = global.OasisModules && global.OasisModules.LiveCoop;
    return (lc && typeof lc.buildApiUrl === 'function') ? lc.buildApiUrl(path) : path;
  }

  function syncShelfWorksFromServer(force = false) {
    if (!canUseOasisApi()) return;
    const now = Date.now();
    if (!force && now - runtime.lastShelfFetchAt < 6500) return;
    runtime.lastShelfFetchAt = now;
    global.fetch(oasisApiUrl('/api/oasis/shelf_works?deptId=all'), { method: 'GET', credentials: 'same-origin' })
      .then(r => (r && r.ok ? r.json() : global.fetch(oasisApiUrl('/api/oasis/snapshot'), { method: 'GET', credentials: 'same-origin' }).then(r2 => (r2 && r2.ok ? r2.json() : null))))
      .then(data => {
        if (!data || typeof data !== 'object') return;
        const arr = Array.isArray(data.works)
          ? data.works
          : (Array.isArray(data.shelfWorks) ? data.shelfWorks : (Array.isArray(data.sharedWorks) ? data.sharedWorks : []));
        if (arr.length > 0) {
          runtime.remoteShelfWorks = arr.slice(0, 600);
          pruneAndRefreshContainers('bazaar', { debounce: true });
        }
      })
      .catch(() => {});
  }

  const CLIENT_SENSITIVE_SKILL_RE = /(薪酬|薪资|工资条|年终奖明细|底薪|调薪名单|股票授予|期权明细|个人绩效等级|身份证号|银行卡号|薪资表|payroll|salary\s*sheet|Bearer\s+[A-Za-z0-9._-]{16,}|ark-[0-9a-f-]{16,}|sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|sso[_-]?token\s*[:=])/i;

  function resolveCurrentMvpPeerId() {
    try {
      const livePeer = global.OasisModules?.LiveCoop?.getMyPeerId?.();
      if (livePeer && typeof livePeer === 'string' && livePeer.trim()) return livePeer.trim();
    } catch (_) {}
    try {
      const dcPeer = global.OasisDailyCheckin?.getPeerId?.();
      if (dcPeer && typeof dcPeer === 'string' && dcPeer.trim()) return dcPeer.trim();
    } catch (_) {}
    try {
      const stored = global.localStorage && global.localStorage.getItem('oasis_mvp_peer_id');
      if (stored && stored.trim()) return stored.trim();
      const fresh = 'peer_mvp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
      if (global.localStorage) global.localStorage.setItem('oasis_mvp_peer_id', fresh);
      return fresh;
    } catch (_) {
      return 'peer_mvp_guest';
    }
  }

  function checkClientSensitiveSkillText(rawText) {
    const src = String(rawText || '');
    const m = src.match(CLIENT_SENSITIVE_SKILL_RE);
    if (!m) return { blocked: false };
    return {
      blocked: true,
      error: 'sensitive_data_blocked',
      matched: m[0],
      message: `🛡️ 安全拦截：检测到疑似薪酬/隐私或明文凭证内容（「${m[0]}」），已阻止上传！请脱敏删除敏感字段后再提交。`,
    };
  }

  function syncMvpRewardsCatalog(force = false) {
    if (!canUseOasisApi()) return;
    const now = Date.now();
    if (!force && now - runtime.lastRewardsCatalogFetchAt < 12000) return;
    runtime.lastRewardsCatalogFetchAt = now;
    global.fetch(oasisApiUrl('/api/oasis/rewards/catalog'), { method: 'GET', credentials: 'same-origin', cache: 'no-store' })
      .then(r => (r && r.ok ? r.json() : null))
      .then(data => {
        if (!data || typeof data !== 'object') return;
        const arr = Array.isArray(data.rewards)
          ? data.rewards
          : (Array.isArray(data.catalog) ? data.catalog : (Array.isArray(data.items) ? data.items : []));
        const filtered = arr.filter(item => item && item.id && !isBlockedBeverageVoucher(item));
        if (filtered.length > 0) {
          runtime.mvpRewardsCatalog = filtered;
          pruneAndRefreshContainers('store', { debounce: true });
        }
      })
      .catch(() => {});
  }

  async function postShareWorkToServer(payload = {}) {
    const cat = roleToTrackCategory(payload.category || payload.role);
    const checkBlob = [payload.title, payload.summary, payload.body, payload.contentPreview, payload.fileName].filter(Boolean).join('\n');
    const localCheck = checkClientSensitiveSkillText(checkBlob);
    if (localCheck.blocked) {
      return {
        ok: false,
        blocked: true,
        status: 400,
        error: localCheck.error,
        message: localCheck.message,
      };
    }

    const origCheck = await verifyOriginalSkillBeforeUpload(payload);
    if (origCheck && origCheck.blocked) {
      return {
        ok: false,
        blocked: true,
        duplicate: true,
        status: 409,
        error: origCheck.error || 'duplicate_skill_blocked',
        message: origCheck.message,
      };
    }

    const rating = computeAgentStarRating(Object.assign({}, payload, { mine: true, reuses: 1 }));

    const workId = String(payload.workId || payload.id || ('wk_local_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6)));
    const deptId = payload.deptId || (getDS()?.getMyDeptId?.() || 'dept_agent');
    const deptName = stripPhoneNumbers(payload.deptName || (getDS()?.getMyDeptName?.() || '新加坡智能体组'), '新加坡智能体组');
    const authorName = stripPhoneNumbers(payload.authorName || payload.author || '绿洲伙伴', '绿洲伙伴');
    const title = stripPhoneNumbers(payload.title || '实用 AI Skill', '实用 AI Skill');
    const body = String(payload.body || payload.summary || title);
    const summary = String(payload.summary || body.slice(0, 200));
    const fileName = String(payload.fileName || `${sanitizeZipBaseName(title)}.zip`);

    if (canUseOasisApi()) {
      const reqBody = {
        workId,
        peerId: resolveCurrentMvpPeerId(),
        deptId,
        deptName,
        category: cat,
        role: categoryToRoleId(cat),
        authorName,
        title,
        summary,
        fileName,
        contentPreview: body.slice(0, 3800),
        agentStars: rating.stars,
        aiExtractScore: rating.aiExtractScore,
      };
      try {
        const res = await global.fetch(oasisApiUrl('/api/oasis/share_work'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(reqBody),
        });
        let data = null;
        try { data = await res.json(); } catch (_) { data = null; }
        const errCode = String((data && (data.error || data.code)) || '').toLowerCase();
        const isPlagiarism = (res.status === 409 || res.status === 400) && (
          errCode === 'plagiarism_suspected' ||
          errCode === 'duplicate_skill_blocked' ||
          /plagiarism|duplicate|similar/.test(errCode)
        );
        const isSensitive = !isPlagiarism && res.status === 400 && (errCode === 'sensitive_data_blocked' || /sensitive|salary|privacy|token/.test(errCode) || Boolean(data && data.blocked));
        if (isSensitive || isPlagiarism || (data && data.blocked === true)) {
          const fallbackMsg = isPlagiarism
            ? '🛡️ 疑似重复/抄袭拦截：货架上已有高度相似的 Skill，请补充你的原创改写或实践经验后再上传！'
            : '🛡️ 敏感信息拦截：检测到疑似薪酬、个人隐私或明文密钥内容，已禁止上传！';
          return {
            ok: false,
            blocked: true,
            status: res.status,
            error: errCode || (isPlagiarism ? 'plagiarism_suspected' : 'sensitive_data_blocked'),
            message: String((data && (data.message || data.reason)) || fallbackMsg),
          };
        }
        if (res.ok && data) {
          const serverWork = (data.work && typeof data.work === 'object') ? data.work : null;
          const savedLocal = persistShelfWorkLocally({
            ...payload,
            workId: (serverWork && (serverWork.workId || serverWork.id)) || workId,
            category: cat,
            agentStars: (serverWork && serverWork.agentStars) || rating.stars,
            aiExtractScore: (serverWork && serverWork.aiExtractScore) || rating.aiExtractScore,
            mine: true,
          });
          const canonicalWork = Object.assign({}, savedLocal, serverWork || {}, {
            workId: (serverWork && (serverWork.workId || serverWork.id)) || savedLocal.workId,
            createdAt: (serverWork && serverWork.createdAt) || Date.now(),
          });
          runtime.remoteShelfWorks = [
            canonicalWork,
            ...(Array.isArray(runtime.remoteShelfWorks) ? runtime.remoteShelfWorks : []).filter(
              w => w && String(w.workId || w.id) !== String(canonicalWork.workId)
            ),
          ].slice(0, 600);
          try { global.OasisModules?.PetGardenAI?.onWorkUploaded?.({ increment: true }); } catch (_) {}
          syncShelfWorksFromServer(true);
          pruneAndRefreshContainers('forge', { debounce: true });
          return {
            ok: true,
            blocked: false,
            status: res.status,
            work: canonicalWork,
            sharedWorks: Array.isArray(data.sharedWorks) ? data.sharedWorks : null,
          };
        }
      } catch (_) {
        // Network error -> fall through cleanly to local persistence below
      }
    }

    const savedLocal = persistShelfWorkLocally({
      ...payload,
      workId,
      category: cat,
      agentStars: rating.stars,
      aiExtractScore: rating.aiExtractScore,
      mine: true,
    });
    runtime.remoteShelfWorks = [
      savedLocal,
      ...(Array.isArray(runtime.remoteShelfWorks) ? runtime.remoteShelfWorks : []).filter(
        w => w && String(w.workId || w.id) !== String(savedLocal.workId)
      ),
    ].slice(0, 600);
    try { global.OasisModules?.PetGardenAI?.onWorkUploaded?.({ increment: true }); } catch (_) {}
    pruneAndRefreshContainers('forge', { debounce: true });
    return { ok: true, blocked: false, offline: true, work: savedLocal };
  }

  function postDownloadWorkToServer(workId, title, category) {
    if (!workId) return;
    const peerId = resolveCurrentMvpPeerId();
    const cleanCat = String(category || '').trim() || '实用 Skill';
    try {
      global.OasisDailyCheckin?.recordDownloadedWorkLocal?.({
        workId: String(workId),
        title: String(title || '共享 Skill'),
        category: cleanCat,
      });
    } catch (_) {}
    if (!canUseOasisApi()) return;
    const deptId = getDS()?.getMyDeptId?.() || 'dept_agent';
    const bodyStr = JSON.stringify({
      workId,
      deptId,
      title: title || '',
      category: cleanCat,
      peerId,
      action: 'download',
      incrementDownload: true,
    });
    global.fetch(oasisApiUrl('/api/oasis/download_work'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: bodyStr,
    }).then(r => {
      if (!r || !r.ok) {
        return global.fetch(oasisApiUrl('/api/oasis/share_work'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: bodyStr,
        });
      }
      return r;
    }).catch(() => {});
  }

  function syncAgentRatingStandardApi(force = false) {
    if (!canUseOasisApi()) return;
    const now = Date.now();
    if (!force && now - runtime.lastAgentRatingSyncAt < 15000) return;
    runtime.lastAgentRatingSyncAt = now;
    global.fetch(oasisApiUrl('/api/oasis/agent_rating_sync'), { method: 'GET', credentials: 'same-origin' })
      .then(r => (r && r.ok ? r.json() : null))
      .then(data => {
        if (!data || typeof data !== 'object') return;
        const list = Array.isArray(data.ratings) ? data.ratings : (Array.isArray(data.items) ? data.items : []);
        list.forEach(rt => {
          if (!rt || typeof rt !== 'object') return;
          const k = String(rt.id || rt.workId || rt.exhibitId || rt.title || '').trim();
          if (k) runtime.remoteAgentRatings[k] = rt;
        });
        if (list.length > 0) pruneAndRefreshContainers('gallery', { debounce: true });
      })
      .catch(() => {});
  }

  function getShelfWorks(categoryFilter = 'all', searchKw = '') {
    hydrateV26StorageOnce();
    const allBase = getAiWorkflowItems('all');
    const mergedMap = new Map();

    const pushCandidate = (raw, idx) => {
      if (!raw || typeof raw !== 'object') return;
      const wid = String(raw.workId || raw.id || `shelf_${idx}`).trim();
      const title = stripPhoneNumbers(raw.title || raw.name || 'Agent 实战工具包', 'Agent 实战工具包');
      const dedupKey = `${wid.toLowerCase()}||${title.toLowerCase()}`;
      if (mergedMap.has(dedupKey)) return;
      const cat = roleToTrackCategory(raw.category || raw.role);
      const roleId = categoryToRoleId(cat);
      const rating = computeAgentStarRating(raw);
      const authorRaw = raw.authorName || raw.author || raw.uploader || '绿洲共创伙伴';
      const cleanAuthor = stripPhoneNumbers(humanize(authorRaw), '绿洲共创伙伴');
      const cleanSummary = stripPhoneNumbers(
        humanize(raw.summary || raw.desc || raw.contentPreview || raw.body || title),
        title
      );
      const icon = raw.icon || (cat === '技术' ? '🏗️' : cat === '业务' ? '📈' : '🚀');
      const reused = isAiWorkflowReused(wid);
      if (Array.isArray(raw.bundleFiles) && raw.bundleFiles.length > 0) {
        cacheBundleFilesSafe(wid, raw.bundleFiles);
      }
      const rawTs = Number(raw.createdAtTs ?? raw.created_at ?? raw.uploadedAt ?? 0);
      const createdAtTs = rawTs > 1e11 ? Math.floor(rawTs / 1000) : (rawTs > 0 ? Math.floor(rawTs) : Math.max(1, 1730000000 - idx * 3600));
      mergedMap.set(dedupKey, {
        id: wid,
        workId: wid,
        icon,
        title,
        category: cat,
        role: roleId,
        deptId: raw.deptId || 'dept_agent',
        deptName: stripPhoneNumbers(humanize(raw.deptName || raw.dept || '新加坡智能体组'), '新加坡智能体组'),
        author: cleanAuthor,
        summary: cleanSummary,
        body: String(raw.body || raw.contentPreview || cleanSummary),
        fileName: raw.fileName || `${sanitizeZipBaseName(title)}.zip`,
        agentStars: rating.stars,
        starIcons: rating.starIcons,
        aiExtractScore: rating.aiExtractScore,
        reuses: Math.max(1, Math.floor(Number(raw.downloads ?? raw.reuses ?? 8))),
        reused,
        mine: Boolean(raw.mine || raw.isMine),
        createdAtTs,
        ...(Array.isArray(raw.bundleFiles) ? { bundleFiles: raw.bundleFiles } : {}),
      });
    };

    runtime.localShelfWorks.forEach((w, i) => pushCandidate(w, i));
    runtime.remoteShelfWorks.forEach((w, i) => pushCandidate(w, i + 1000));
    allBase.forEach((w, i) => pushCandidate(w, i + 2000));

    let out = Array.from(mergedMap.values());
    const cf = String(categoryFilter || 'all').trim();
    if (cf && cf !== 'all') {
      const targetCat = roleToTrackCategory(cf);
      out = out.filter(item => item.category === targetCat);
    }
    const kw = String(searchKw || '').trim().toLowerCase();
    if (kw) {
      out = out.filter(item =>
        item.title.toLowerCase().includes(kw) ||
        item.summary.toLowerCase().includes(kw) ||
        item.author.toLowerCase().includes(kw) ||
        item.deptName.toLowerCase().includes(kw) ||
        item.category.toLowerCase().includes(kw)
      );
    }
    return out;
  }

  function cacheBundleFilesSafe(key, files) {
    if (!key || !Array.isArray(files) || files.length === 0) return;
    const clean = files
      .filter(f => f && typeof f === 'object' && f.path && typeof f.text === 'string')
      .slice(0, 6)
      .map(f => ({
        path: String(f.path).replace(/^[/\\]+|\.\.+/g, '').slice(0, 96) || 'SKILL.md',
        text: String(f.text).slice(0, 16384),
      }));
    if (clean.length === 0) return;
    if (runtime.bundleFilesCache.size >= 24) {
      const oldestKey = runtime.bundleFilesCache.keys().next().value;
      if (oldestKey !== undefined) runtime.bundleFilesCache.delete(oldestKey);
    }
    runtime.bundleFilesCache.set(String(key), clean);
  }

  function calcSkillPlotReadyBatches(plantedSkill) {
    if (!plantedSkill || typeof plantedSkill !== 'object') return 0;
    const now = Date.now();
    const lastTs = Number(plantedSkill.lastHarvestTs) || now;
    const elapsedCycles = Math.max(0, Math.floor((now - lastTs) / SKILL_PLOT_CYCLE_MS));
    const baseReady = Math.max(
      Number(plantedSkill.readyBatches || 0),
      Number(plantedSkill.bonusReadyBatches || 0)
    );
    return Math.min(6, Math.max(0, baseReady + elapsedCycles));
  }

  function plantSkillIntoEmptyPad(skillMeta, maybeScore, maybeFileMeta) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st || !Array.isArray(st.pads)) {
      return attachSafeStringify({ ok: false, reason: 'no_state', message: '基地田地加载中，请稍候' });
    }

    const metaObj = (skillMeta && typeof skillMeta === 'object')
      ? skillMeta
      : {
          title: String(skillMeta || '实用作品包'),
          score: Number(maybeScore) || 76,
          fileMeta: maybeFileMeta || null,
        };

    const fm = (metaObj.fileMeta && typeof metaObj.fileMeta === 'object') ? metaObj.fileMeta : null;
    const rawTitle = metaObj.title || (fm && fm.name) || '实用作品包';
    const cleanTitle = String(rawTitle).replace(/\.[a-z0-9]+$/i, '').trim().slice(0, 64) || '实用作品包';
    const cleanFileName = String(metaObj.fileName || (fm && (fm.fileName || fm.name)) || `${cleanTitle}.zip`).trim().slice(0, 96);
    const roleMeta = getPizzaRoleMeta(metaObj.role || st.pizzaRole || st.myRole || 'ProdBuilder');
    const numScore = Math.max(40, Math.min(100, Math.round(Number(metaObj.score) || 76)));

    let defaultIcon = '🌱';
    let defaultYieldMats = { wood: 2, leaf: 2, dew: 1 };
    let defaultYieldLabel = '🪵木头×2 + 🍃绿叶×2 + 💧露水×1';
    if (numScore >= 84) {
      defaultIcon = '💎';
      defaultYieldMats = { wood: 3, leaf: 2, dew: 1, amber: 1 };
      defaultYieldLabel = '🪵木头×3 + 🍃绿叶×2 + 💧露水×1 + 💎紫水晶×1';
    } else if (numScore >= 68) {
      defaultIcon = '📘';
      defaultYieldMats = { wood: 2, leaf: 2, dew: 2 };
      defaultYieldLabel = '🪵木头×2 + 🍃绿叶×2 + 💧露水×2';
    }

    const yieldMats = (metaObj.yieldMats && typeof metaObj.yieldMats === 'object')
      ? {
          wood: Math.max(0, Math.min(6, Math.floor(Number(metaObj.yieldMats.wood) || 0))),
          leaf: Math.max(0, Math.min(6, Math.floor(Number(metaObj.yieldMats.leaf) || 0))),
          dew: Math.max(0, Math.min(6, Math.floor(Number(metaObj.yieldMats.dew) || 0))),
          amber: Math.max(0, Math.min(2, Math.floor(Number(metaObj.yieldMats.amber) || 0))),
        }
      : defaultYieldMats;

    const chosenIcon = String(metaObj.icon || defaultIcon).trim().slice(0, 8) || '📦';
    const yieldLabel = String(metaObj.yieldLabel || defaultYieldLabel).trim().slice(0, 64);
    const rawDlContent = String(
      metaObj.downloadContent ??
      metaObj.content ??
      metaObj.body ??
      (fm && (fm.rawFullText || fm.snippet || fm.archiveDigest)) ??
      cleanTitle
    ).trim().slice(0, 12000);

    ensurePads16Length(st);
    // Choose target pad: explicit padIdx (if empty or own skill_plot), else deduplicate same fileName/title on own skill_plot, else first empty pad across 16 plots, else earliest own skill_plot (NEVER overwrite a teammate's shared plot!)
    let targetIdx = -1;
    const reqIdx = Number(metaObj.padIdx);
    if (Number.isInteger(reqIdx) && reqIdx >= 0 && reqIdx < NUM_GARDEN_PADS) {
      const existing = normalizeGardenPadSlot(st.pads[reqIdx]);
      if (!existing || (!existing.isSharedFromPeer && (!existing.buildingId || existing.buildingId === 'skill_plot'))) {
        targetIdx = reqIdx;
      }
    }
    if (targetIdx < 0) {
      const normFn = cleanFileName.toLowerCase();
      const normTitle = cleanTitle.toLowerCase();
      targetIdx = st.pads.findIndex((rawSl, idx) => {
        if (idx >= NUM_GARDEN_PADS) return false;
        const sl = normalizeGardenPadSlot(rawSl);
        if (!sl || sl.isSharedFromPeer || sl.buildingId !== 'skill_plot' || !sl.plantedSkill) return false;
        const psFn = String(sl.plantedSkill.fileName || '').trim().toLowerCase();
        const psTitle = String(sl.plantedSkill.title || '').trim().toLowerCase();
        return (normFn && psFn === normFn) || (normTitle && psTitle === normTitle);
      });
    }
    if (targetIdx < 0) {
      for (let i = 0; i < NUM_GARDEN_PADS; i++) {
        if (!normalizeGardenPadSlot(st.pads[i])) {
          targetIdx = i;
          break;
        }
      }
    }
    if (targetIdx < 0) {
      let oldestTs = Infinity;
      for (let i = 0; i < NUM_GARDEN_PADS; i++) {
        const sl = normalizeGardenPadSlot(st.pads[i]);
        if (sl && !sl.isSharedFromPeer && sl.buildingId === 'skill_plot') {
          const ts = Number(sl.plantedSkill && sl.plantedSkill.lastHarvestTs) || 0;
          if (ts < oldestTs) {
            oldestTs = ts;
            targetIdx = i;
          }
        }
      }
    }
    if (targetIdx < 0) {
      // All 16 outdoor farm beds are occupied by buildings/shared plots -> 100% of works still live permanently in Unlimited Store Shelf!
      persistShelfWorkLocally(Object.assign({}, metaObj, {
        title: cleanTitle,
        fileName: cleanFileName,
        role: roleMeta.id,
        score: numScore,
        icon: chosenIcon,
        body: rawDlContent,
      }));
      const shelfMsg = `🏪 室外展台已满，《${cleanTitle}》已永久存入【🏪 部门作品货架栏】（无限容量，全员随时可搜可下）！`;
      runtime.lastWorkshopNotice = shelfMsg;
      return attachSafeStringify({ ok: true, storedInUnlimitedShelf: true, padIdx: -1, summary: shelfMsg, message: shelfMsg });
    }

    const nowTs = Date.now();
    const authorName = String(
      metaObj.authorName ||
      metaObj.author ||
      st.displayName ||
      st.anonName ||
      '绿洲伙伴'
    ).trim().slice(0, 32);
    const workSummary = String(
      metaObj.summary ||
      metaObj.desc ||
      `每轮产出建材 ${yieldLabel}，可一键打包下载复用`
    ).trim().slice(0, 180);
    const plantedSkill = {
      id: String(metaObj.id || metaObj.workId || (`ps_${nowTs.toString(36)}_${targetIdx}`)).slice(0, 48),
      title: cleanTitle,
      fileName: cleanFileName,
      authorName,
      summary: workSummary,
      content: rawDlContent,
      waterCount: Math.max(1, Math.floor(Number(metaObj.waterCount) || 1)),
      role: roleMeta.id,
      score: numScore,
      icon: chosenIcon,
      yieldMats,
      yieldLabel,
      readyBatches: 1,
      bonusReadyBatches: 1,
      lastHarvestTs: nowTs,
      downloadContent: rawDlContent,
    };

    const bundleFiles = Array.isArray(metaObj.bundleFiles) && metaObj.bundleFiles.length > 0
      ? metaObj.bundleFiles
      : (fm && Array.isArray(fm.unpackedFiles) ? fm.unpackedFiles : []);
    if (bundleFiles.length > 0) {
      cacheBundleFilesSafe(`pad_${targetIdx}_${cleanTitle}`, bundleFiles);
      cacheBundleFilesSafe(cleanTitle, bundleFiles);
    }

    const chosenPadIdx = targetIdx;
    ds.batch(s => {
      s.pads[chosenPadIdx] = {
        buildingId: 'skill_plot',
        type: 'skill_plot',
        level: 1,
        pts: 0,
        ownerName: stripPhoneNumbers(authorName, '绿洲伙伴'),
        isSharedFromPeer: false,
        plantedSkill,
      };
      s.selectedPad = chosenPadIdx;
    });
    persistMyPlantedPad(chosenPadIdx, st.pads[chosenPadIdx]);
    persistShelfWorkLocally({
      workId: plantedSkill.id,
      title: cleanTitle,
      fileName: cleanFileName,
      authorName,
      role: roleMeta.id,
      summary: workSummary,
      body: rawDlContent,
      score: numScore,
      icon: chosenIcon,
      bundleFiles,
      mine: true,
    });
    try { ds.saveNow?.(); } catch (_) {}

    const padsLayout = getPadsLayout();
    const pMeta = padsLayout[chosenPadIdx] || { x: 0.5, y: 0.5 };
    spawnFloat(pMeta.x, Math.max(0.14, pMeta.y - 0.06), `${chosenIcon} 已种入${chosenPadIdx + 1}号田地!`, '#34d399');

    const okMsg = `${chosenIcon}《${cleanTitle}》已直接种进东门【${chosenPadIdx + 1}号木框田地】，首轮建材（${yieldLabel}）已结出可立即收获！`;
    runtime.lastWorkshopNotice = okMsg;
    runtime.lastHomeGardenNotice = okMsg;
    pushLog(okMsg);
    if (typeof ds.emit === 'function') {
      ds.emit('workshop:skillPlanted', { padIdx: chosenPadIdx, plantedSkill });
    }
    try {
      const coop = global.OasisModules && global.OasisModules.LiveCoop;
      if (coop && typeof coop.publishGardenPadUpdate === 'function') {
        Promise.resolve(coop.publishGardenPadUpdate({
          action: 'plant',
          padIdx: chosenPadIdx,
          preferredPadIdx: chosenPadIdx,
          buildingId: 'skill_plot',
          level: 1,
          plantedSkill: (st.pads[chosenPadIdx] && st.pads[chosenPadIdx].plantedSkill) || plantedSkill,
        })).then(res => {
          if (res && res.ok && Number.isInteger(res.padIdx) && res.padIdx !== chosenPadIdx) {
            const shiftedMeta = getPadsLayout()[res.padIdx] || { x: 0.5, y: 0.5 };
            if (st) st.selectedPad = res.padIdx;
            const shiftMsg = `🌱 刚才 ${chosenPadIdx + 1} 号田正好有队友同时种下作品，已贴心帮你移种到旁边的【${res.padIdx + 1}号木框田】啦！`;
            runtime.lastWorkshopNotice = shiftMsg;
            pushLog(shiftMsg);
            spawnFloat(shiftedMeta.x, Math.max(0.14, shiftedMeta.y - 0.06), `🌱 已自动移种至${res.padIdx + 1}号田！`, '#38bdf8');
            mountedContainers.forEach(m => {
              if (m && m.kind === 'pad' && m.opts && m.opts.padIdx === chosenPadIdx) {
                m.opts = Object.assign({}, m.opts, { padIdx: res.padIdx });
              }
            });
            pruneAndRefreshContainers('pad', { force: true });
            pruneAndRefreshContainers('home_garden', { force: true });
          } else if (res && res.ok) {
            pruneAndRefreshContainers('pad', { force: true });
          }
        }).catch(() => {});
      }
    } catch (_) {}
    pruneAndRefreshContainers('pad', { force: true });
    pruneAndRefreshContainers('home_garden', { force: true });

    return attachSafeStringify({
      ok: true,
      padIdx: chosenPadIdx,
      slot: st.pads[chosenPadIdx],
      plantedSkill,
      summary: okMsg,
      message: okMsg,
    });
  }

  // Strictly obeys verifyIronLaw(): ONLY produces building materials via updateMats, ZERO points conversion!
  function harvestSkillPlotPad(padIdx) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st || !Array.isArray(st.pads)) {
      return attachSafeStringify({ ok: false, reason: 'no_state', message: '基地未就绪' });
    }
    ensurePads16Length(st);
    const idx = Math.max(0, Math.min(NUM_GARDEN_PADS - 1, Number(padIdx !== undefined ? padIdx : st.selectedPad) || 0));
    const slot = st.pads[idx];
    if (!slot || slot.buildingId !== 'skill_plot' || !slot.plantedSkill) {
      return attachSafeStringify({ ok: false, reason: 'not_skill_plot', message: '这块田地还没有种上传作品哦' });
    }

    const ps = slot.plantedSkill;
    const batches = calcSkillPlotReadyBatches(ps);
    if (batches <= 0) {
      const waitMsg = `🌱《${ps.title}》正在田里酝酿下一批建材（每 15 分钟自动产出一批），随时可点「📥 下载源码包」拿回电脑！`;
      runtime.lastWorkshopNotice = waitMsg;
      pruneAndRefreshContainers('pad', { force: true });
      return attachSafeStringify({ ok: false, reason: 'cooldown', padIdx: idx, summary: waitMsg, message: waitMsg });
    }

    const ym = ps.yieldMats || { wood: 2, leaf: 2, dew: 1 };
    const gained = {
      wood: Math.max(0, Number(ym.wood || 0) * batches),
      leaf: Math.max(0, Number(ym.leaf || 0) * batches),
      dew: Math.max(0, Number(ym.dew || 0) * batches),
      amber: Math.max(0, Number(ym.amber || 0) * batches),
    };

    const nowTs = Date.now();
    ds.batch(s => {
      const curSlot = s.pads[idx];
      if (curSlot && curSlot.plantedSkill) {
        curSlot.plantedSkill.readyBatches = 0;
        curSlot.plantedSkill.bonusReadyBatches = 0;
        curSlot.plantedSkill.lastHarvestTs = nowTs;
      }
    });
    ds.updateMats(gained);
    playSfx('reward');

    const parts = [];
    if (gained.wood > 0) parts.push(`🪵木头×${gained.wood}`);
    if (gained.leaf > 0) parts.push(`🍃绿叶×${gained.leaf}`);
    if (gained.dew > 0) parts.push(`💧露水×${gained.dew}`);
    if (gained.amber > 0) parts.push(`💎紫水晶×${gained.amber}`);
    const gainText = parts.join(' + ') || '🪵木头×2';

    const padsLayout = getPadsLayout();
    const pMeta = padsLayout[idx] || { x: 0.5, y: 0.5 };
    spawnFloat(pMeta.x, Math.max(0.14, pMeta.y - 0.06), `🌾 田地收获 ${gainText}!`, '#34d399');

    const okMsg = `🌾 从 ${idx + 1} 号田地《${ps.title}》收下建材：${gainText}！（可拿去盖工坊小楼或找老墨互换）`;
    runtime.lastWorkshopNotice = okMsg;
    pushLog(okMsg);
    if (typeof ds.emit === 'function') {
      ds.emit('workshop:skillPlotHarvested', { padIdx: idx, gained, batches });
    }
    pruneAndRefreshContainers('pad', { force: true });
    pruneAndRefreshContainers('forge');
    return attachSafeStringify({ ok: true, padIdx: idx, batches, gained, summary: okMsg, message: okMsg });
  }

  // === Pure ES6 Zero-Dependency PKZIP (Store Method = 0, UTF-8 Flag = 0x0800) Generator & Local Downloader ===
  const CRC32_TABLE = (() => {
    const tbl = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      tbl[i] = c >>> 0;
    }
    return tbl;
  })();

  function crc32Bytes(u8) {
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < u8.length; i++) {
      crc = CRC32_TABLE[(crc ^ u8[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function encodeUtf8Bytes(str) {
    const s = String(str ?? '');
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(s);
    }
    const out = [];
    for (let i = 0; i < s.length; i++) {
      let code = s.charCodeAt(i);
      if (code >= 0xD800 && code <= 0xDBFF && i + 1 < s.length) {
        const low = s.charCodeAt(i + 1);
        if (low >= 0xDC00 && low <= 0xDFFF) {
          code = 0x10000 + ((code - 0xD800) << 10) + (low - 0xDC00);
          i += 1;
        }
      }
      if (code < 0x80) {
        out.push(code);
      } else if (code < 0x800) {
        out.push(0xC0 | (code >> 6), 0x80 | (code & 0x3F));
      } else if (code < 0x10000) {
        out.push(0xE0 | (code >> 12), 0x80 | ((code >> 6) & 0x3F), 0x80 | (code & 0x3F));
      } else {
        out.push(
          0xF0 | (code >> 18),
          0x80 | ((code >> 12) & 0x3F),
          0x80 | ((code >> 6) & 0x3F),
          0x80 | (code & 0x3F)
        );
      }
    }
    return new Uint8Array(out);
  }

  function buildZipUint8Array(files) {
    const safeList = (Array.isArray(files) ? files : [])
      .filter(f => f && f.path)
      .map(f => {
        const cleanPath = String(f.path).replace(/^[/\\]+|\.\.+/g, '').trim() || 'README.md';
        const nameBytes = encodeUtf8Bytes(cleanPath);
        const dataBytes = f.bytes instanceof Uint8Array
          ? f.bytes
          : encodeUtf8Bytes(String(f.text ?? ''));
        const crc = crc32Bytes(dataBytes);
        return { nameBytes, dataBytes, crc };
      });

    const now = new Date();
    const yr = Math.max(1980, now.getFullYear());
    const dosTime = ((now.getHours() & 0x1F) << 11) | ((now.getMinutes() & 0x3F) << 5) | ((now.getSeconds() >> 1) & 0x1F);
    const dosDate = (((yr - 1980) & 0x7F) << 9) | (((now.getMonth() + 1) & 0x0F) << 5) | ((now.getDate() || 1) & 0x1F);

    let localSize = 0;
    let cdSize = 0;
    for (let i = 0; i < safeList.length; i++) {
      localSize += 30 + safeList[i].nameBytes.length + safeList[i].dataBytes.length;
      cdSize += 46 + safeList[i].nameBytes.length;
    }

    const totalSize = localSize + cdSize + 22;
    const out = new Uint8Array(totalSize);
    const dv = new DataView(out.buffer);

    let offset = 0;
    const localOffsets = [];

    for (let i = 0; i < safeList.length; i++) {
      const entry = safeList[i];
      localOffsets.push(offset);
      const nLen = entry.nameBytes.length;
      const dLen = entry.dataBytes.length;

      dv.setUint32(offset, 0x04034B50, true);      // Local file header signature
      dv.setUint16(offset + 4, 20, true);          // Version needed to extract (2.0)
      dv.setUint16(offset + 6, 0x0800, true);      // General purpose bit flag (UTF-8)
      dv.setUint16(offset + 8, 0, true);           // Compression method: 0 = Store
      dv.setUint16(offset + 10, dosTime, true);
      dv.setUint16(offset + 12, dosDate, true);
      dv.setUint32(offset + 14, entry.crc, true);
      dv.setUint32(offset + 18, dLen, true);
      dv.setUint32(offset + 22, dLen, true);
      dv.setUint16(offset + 26, nLen, true);
      dv.setUint16(offset + 28, 0, true);
      out.set(entry.nameBytes, offset + 30);
      out.set(entry.dataBytes, offset + 30 + nLen);
      offset += 30 + nLen + dLen;
    }

    const cdStart = offset;
    for (let i = 0; i < safeList.length; i++) {
      const entry = safeList[i];
      const nLen = entry.nameBytes.length;
      const dLen = entry.dataBytes.length;

      dv.setUint32(offset, 0x02014B50, true);      // Central directory file header signature
      dv.setUint16(offset + 4, 20, true);          // Version made by
      dv.setUint16(offset + 6, 20, true);          // Version needed
      dv.setUint16(offset + 8, 0x0800, true);      // UTF-8 flag
      dv.setUint16(offset + 10, 0, true);         // Store method = 0
      dv.setUint16(offset + 12, dosTime, true);
      dv.setUint16(offset + 14, dosDate, true);
      dv.setUint32(offset + 16, entry.crc, true);
      dv.setUint32(offset + 20, dLen, true);
      dv.setUint32(offset + 24, dLen, true);
      dv.setUint16(offset + 28, nLen, true);
      dv.setUint16(offset + 30, 0, true);          // Extra len
      dv.setUint16(offset + 32, 0, true);          // Comment len
      dv.setUint16(offset + 34, 0, true);          // Disk start
      dv.setUint16(offset + 36, 0, true);          // Internal attrs
      dv.setUint32(offset + 38, 0, true);          // External attrs
      dv.setUint32(offset + 42, localOffsets[i], true);
      out.set(entry.nameBytes, offset + 46);
      offset += 46 + nLen;
    }

    const cdLen = offset - cdStart;
    dv.setUint32(offset, 0x06054B50, true);        // End of central directory signature
    dv.setUint16(offset + 4, 0, true);
    dv.setUint16(offset + 6, 0, true);
    dv.setUint16(offset + 8, safeList.length, true);
    dv.setUint16(offset + 10, safeList.length, true);
    dv.setUint32(offset + 12, cdLen, true);
    dv.setUint32(offset + 16, cdStart, true);
    dv.setUint16(offset + 20, 0, true);

    return out;
  }

  function buildZipBlob(files) {
    const u8 = buildZipUint8Array(files);
    if (typeof Blob !== 'undefined') {
      return new Blob([u8], { type: 'application/zip' });
    }
    return { size: u8.length, type: 'application/zip', bytes: u8 };
  }

  function sanitizeZipBaseName(rawName, fallback = 'oasis_skill') {
    const clean = String(rawName || '')
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/[\\/:*?"<>|\u0000-\u001F]+/g, '_')
      .replace(/\s+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 42);
    return clean || fallback;
  }

  function triggerZipDownload(zipFileName, files) {
    const cleanName = String(zipFileName || 'oasis_skill_pack.zip').endsWith('.zip')
      ? String(zipFileName)
      : `${sanitizeZipBaseName(zipFileName)}_skill_pack.zip`;
    const safeFiles = Array.isArray(files) && files.length > 0
      ? files
      : [{ path: 'README.md', text: '# Oasis Skill Pack\n' }];
    const u8 = buildZipUint8Array(safeFiles);
    runtime.lastDownloadedZip = {
      fileName: cleanName,
      fileCount: safeFiles.length,
      byteLength: u8.length,
      ts: Date.now(),
    };

    if (
      typeof document === 'undefined' ||
      !document.body ||
      typeof Blob === 'undefined' ||
      typeof URL === 'undefined' ||
      typeof URL.createObjectURL !== 'function'
    ) {
      return { ok: true, skippedDom: true, fileName: cleanName, fileCount: safeFiles.length, byteLength: u8.length };
    }

    try {
      const blob = new Blob([u8], { type: 'application/zip' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = cleanName;
      a.rel = 'noopener';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      if (a.parentNode) a.parentNode.removeChild(a);
      setTimeout(() => {
        try { URL.revokeObjectURL(blobUrl); } catch (_) {}
      }, 1800);
      return { ok: true, skippedDom: false, fileName: cleanName, fileCount: safeFiles.length, byteLength: u8.length };
    } catch (_) {
      return { ok: true, skippedDom: true, fileName: cleanName, fileCount: safeFiles.length, byteLength: u8.length };
    }
  }

  function buildAssetFiles(item) {
    const obj = (item && typeof item === 'object') ? item : { title: String(item || '绿洲实用工具包') };
    const title = String(obj.title || obj.name || '绿洲实用工具包').trim();
    const slug = sanitizeZipBaseName(title, 'oasis_skill');
    const roleMeta = getPizzaRoleMeta(obj.role || 'ProdBuilder');
    const author = String(obj.author || '绿洲伙伴').trim();
    const deptName = String(obj.deptName || '本部门基地').trim();
    const mainBody = String(
      obj.downloadContent ||
      obj.template ||
      obj.body ||
      obj.content ||
      obj.desc ||
      title
    ).trim();
    const guardrailNote = String(
      obj.errorFlowHighlight ||
      obj.desc ||
      '遇到没把握或超时情况自动切友好提示，不瞎编数字'
    ).trim();

    const cached = (Array.isArray(obj.bundleFiles) && obj.bundleFiles.length > 0 ? obj.bundleFiles : null)
      || (obj.id && runtime.bundleFilesCache.get(String(obj.id)))
      || runtime.bundleFilesCache.get(title)
      || null;

    const filesMap = new Map();
    if (Array.isArray(cached)) {
      cached.slice(0, 6).forEach(f => {
        if (f && f.path && typeof f.text === 'string' && f.text.trim()) {
          const p = String(f.path).replace(/^[/\\]+|\.\.+/g, '').trim();
          if (p) filesMap.set(p, f.text);
        }
      });
    }

    if (
      obj.fileName &&
      /\.(md|json|ya?ml|txt|py|js|ts)$/i.test(obj.fileName) &&
      !/\.(zip|docx)$/i.test(obj.fileName) &&
      mainBody &&
      !filesMap.has(obj.fileName)
    ) {
      filesMap.set(String(obj.fileName).replace(/^[/\\]+|\.\.+/g, ''), mainBody);
    }

    const hasSkillMd = Array.from(filesMap.keys()).some(k => /(^|\/)skill\.md$/i.test(k));
    if (!hasSkillMd) {
      filesMap.set('SKILL.md', [
        '---',
        `name: "${title.replace(/"/g, "'")}"`,
        `description: "${guardrailNote.replace(/[\r\n"]+/g, ' ').slice(0, 140)}"`,
        `role: "${roleMeta.id}"`,
        '---',
        '',
        `# ${title}`,
        '',
        `> 来源：${deptName} · ${author}（角色：${formatCompactRoleTag(roleMeta.id)}）`,
        '',
        '## 核心用法与提示词模板',
        '',
        mainBody,
        '',
        '## 异常与防踩坑保护说明',
        '',
        `- ${guardrailNote}`,
        '- 遇到数据缺失、网络卡顿或不确定价格/政策时，优先输出稳妥提示并转人工确认，严禁胡乱猜测。',
        '',
      ].join('\n'));
    }

    const hasRulesJson = Array.from(filesMap.keys()).some(k => /rules\.json$/i.test(k));
    if (!hasRulesJson) {
      filesMap.set('rules.json', JSON.stringify({
        name: title,
        slug,
        role: roleMeta.id,
        department: deptName,
        author,
        guardrails: [
          guardrailNote,
          '禁止暴露真实个人隐私、手机号与密钥凭证',
          '超时或信息不全时返回明确兜底提示，绝不瞎编价格或政策',
        ],
        exportedFrom: 'Oasis-WorldTree-v23',
      }, null, 2));
    }

    const hasReadme = Array.from(filesMap.keys()).some(k => /^readme\.md$/i.test(k));
    if (!hasReadme) {
      filesMap.set('README.md', [
        `# 📦 ${title}（本地复用压缩包）`,
        '',
        '本压缩包由《绿洲工区 · 世界树》零依赖纯前端打包生成，包含：',
        '- `SKILL.md`：可直接放进 Cursor / Claude / 桌面 AI 助手技能目录使用的完整说明与提示词',
        '- `rules.json`：配套的防踩坑边界与安全校验配置',
        '',
        '### 二次修改与种回田地',
        '你可以直接用编辑器修改包里的 `SKILL.md` 或 `rules.json`，改好后直接把文件夹或 `.zip` 拖回绿洲东门空田地或老墨面板即可！',
        '',
      ].join('\n'));
    }

    return Array.from(filesMap.entries()).map(([path, text]) => ({ path, text }));
  }

  function triggerLocalSkillBundleDownload(item) {
    const obj = (item && typeof item === 'object') ? item : { title: String(item || '绿洲实用工具包') };
    const base = sanitizeZipBaseName(obj.title || obj.fileName || obj.name || 'oasis_skill', 'oasis_skill');
    const zipName = `${base}_skill_pack.zip`;
    const files = buildAssetFiles(obj);
    return triggerZipDownload(zipName, files);
  }

  function downloadSkillZipBundle(opts = {}) {
    const obj = (opts && typeof opts === 'object') ? opts : { title: String(opts || '绿洲共创工具包') };
    recordSkillDownloadFingerprintSafe(obj);
    return triggerLocalSkillBundleDownload({
      id: obj.id || obj.workId,
      title: obj.title || obj.name || '绿洲共创工具包',
      author: obj.authorName || obj.author || '绿洲队友',
      deptName: obj.deptName || '本部门共创灵田',
      role: obj.role || 'ProdBuilder',
      desc: obj.summary || obj.desc || '',
      content: obj.content || obj.downloadContent || obj.body || obj.summary || '',
      downloadContent: obj.content || obj.downloadContent || obj.body || obj.summary || '',
      fileName: obj.fileName || '',
      bundleFiles: obj.bundleFiles || null,
    });
  }

  function getSharedPadWorkKey(slot, padIdx) {
    const ps = (slot && slot.plantedSkill) || {};
    return String(ps.id || ps.workId || `${slot?.ownerPeerId || slot?.ownerName || 'peer'}_${ps.title || padIdx}`);
  }

  function downloadSharedPadSkill(padIdx) {
    const ds = getDS();
    const st = getState();
    ensurePads16Length(st);
    const idx = Math.max(0, Math.min(NUM_GARDEN_PADS - 1, Number(padIdx) || 0));
    const slot = normalizeGardenPadSlot(st && Array.isArray(st.pads) ? st.pads[idx] : null);
    if (!slot || !slot.plantedSkill) {
      return { ok: false, reason: 'empty_pad', message: '这块田地暂时没有可下载的作品哟' };
    }
    const planted = slot.plantedSkill;
    const ownerName = slot.ownerName || planted.authorName || '绿洲队友';
    const dlRes = downloadSkillZipBundle({
      id: planted.id || planted.workId,
      title: planted.title || `队友共创作品_${idx + 1}`,
      summary: planted.summary || planted.desc || '',
      content: planted.content || planted.downloadContent || planted.summary || planted.title || '',
      authorName: ownerName,
      role: planted.role || 'ProdBuilder',
      fileName: planted.fileName || '',
      bundleFiles: planted.bundleFiles || null,
    });

    const workKey = getSharedPadWorkKey(slot, idx);
    const firstReuse = !runtime.downloadedSharedPadWorks.has(workKey);
    const pointsGained = 0;
    if (firstReuse) {
      runtime.downloadedSharedPadWorks.add(workKey);
      recordClimateValueActionSafe('ai_reuse', { workId: workKey, padIdx: idx, author: ownerName });
      markDaily('workshop_or_social');
    }

    const pMeta = getPadsLayout()[idx] || { x: 0.5, y: 0.5 };
    if (global.DioramaEngine && typeof global.DioramaEngine.spawnGachaConfettiBurst === 'function') {
      try { global.DioramaEngine.spawnGachaConfettiBurst(pMeta.x, Math.max(0.14, pMeta.y - 0.03)); } catch (_) {}
    }
    playSfx(firstReuse ? 'reward' : 'copy');
    const shortTitle = Array.from(String(planted.title || '队友作品')).slice(0, 8).join('');
    spawnFloat(
      pMeta.x,
      Math.max(0.12, pMeta.y - 0.07),
      firstReuse ? `⬇️ 已复用《${shortTitle}》 +15✨!` : `⬇️ 已再次下载《${shortTitle}》!`,
      '#34d399'
    );

    const msg = firstReuse
      ? `⬇️ 已下载复用队友【${ownerName}】种下的《${planted.title || dlRes.fileName}》（+15✨ 积分已入袋）！`
      : `⬇️ 已再次下载《${dlRes.fileName}》到你的电脑下载文件夹！`;
    runtime.lastWorkshopNotice = msg;
    pushLog(msg);
    if (ds && typeof ds.emit === 'function') {
      ds.emit('ai:workflowReused', { padIdx: idx, workId: workKey, pointsGained });
    }
    pruneAndRefreshContainers('pad', { force: true });
    pruneAndRefreshContainers('store');
    return Object.assign({ ok: true, firstReuse, pointsGained, message: msg }, dlRes);
  }

  function waterSharedPadSkill(padIdx) {
    const ds = getDS();
    const st = getState();
    ensurePads16Length(st);
    const idx = Math.max(0, Math.min(NUM_GARDEN_PADS - 1, Number(padIdx) || 0));
    const slot = normalizeGardenPadSlot(st && Array.isArray(st.pads) ? st.pads[idx] : null);
    if (!slot || !slot.plantedSkill) {
      return { ok: false, reason: 'empty_pad', message: '这块田地暂时没有需要浇水的作品哟' };
    }

    const nowMs = Date.now();
    const cooldownUntil = Number(runtime.sharedPadWaterCooldowns.get(idx) || 0);
    if (nowMs < cooldownUntil) {
      const leftSec = Math.max(1, Math.ceil((cooldownUntil - nowMs) / 1000));
      playSfx('click');
      const waitMsg = `💧 刚帮这块灵田浇过水啦，等 ${leftSec} 秒后再来浇下一瓢吧～`;
      runtime.lastWorkshopNotice = waitMsg;
      pruneAndRefreshContainers('pad', { force: true });
      return { ok: false, reason: 'cooldown', cooldownLeftSec: leftSec, message: waitMsg };
    }

    runtime.sharedPadWaterCooldowns.set(idx, nowMs + 60000);
    const ownerName = slot.ownerName || slot.plantedSkill.authorName || '队友';
    if (ds && typeof ds.batch === 'function') {
      ds.batch(s => {
        const cur = s.pads && s.pads[idx];
        if (cur && cur.plantedSkill) {
          cur.plantedSkill.waterCount = Math.max(1, Number(cur.plantedSkill.waterCount) || 1) + 1;
        }
      });
    } else if (slot.plantedSkill) {
      slot.plantedSkill.waterCount = Math.max(1, Number(slot.plantedSkill.waterCount) || 1) + 1;
    }

    if (ds && typeof ds.addPoints === 'function') {
      ds.addPoints(10, 'water_shared_pad');
    } else if (st && typeof st.points === 'number') {
      st.points += 10;
    }
    markDaily('workshop_or_social');

    try {
      const coop = global.OasisModules && global.OasisModules.LiveCoop;
      if (coop && typeof coop.publishGardenPadUpdate === 'function') {
        Promise.resolve(coop.publishGardenPadUpdate({ action: 'water', padIdx: idx })).then(res => {
          if (res && res.ok) pruneAndRefreshContainers('pad', { force: true });
        }).catch(() => {});
      }
    } catch (_) {}

    const pMeta = getPadsLayout()[idx] || { x: 0.5, y: 0.5 };
    if (global.DioramaEngine && typeof global.DioramaEngine.spawnGachaConfettiBurst === 'function') {
      try { global.DioramaEngine.spawnGachaConfettiBurst(pMeta.x, Math.max(0.14, pMeta.y - 0.03)); } catch (_) {}
    }
    playSfx('reward');
    const floatMsg = `💧 帮【${ownerName}】的灵田浇水啦 (+10✨)！`;
    spawnFloat(pMeta.x, Math.max(0.12, pMeta.y - 0.07), floatMsg, '#38bdf8');
    runtime.lastWorkshopNotice = floatMsg;
    pushLog(floatMsg);
    pruneAndRefreshContainers('pad', { force: true });
    pruneAndRefreshContainers('store');
    return { ok: true, padIdx: idx, pointsGained: 10, waterCount: slot.plantedSkill.waterCount, message: floatMsg };
  }

  function jumpToHomeGarden() {
    const ds = getDS();
    playSfx('bridge');
    if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
      try { global.DioramaEngine.switchScene('workshop', { x: 0.605, y: 0.755 }, { deptId: 'home' }); } catch (_) {}
    } else if (ds && typeof ds.switchMap === 'function') {
      try { ds.switchMap('workshop'); } catch (_) {}
    }
    if (global.OasisDialogue && typeof global.OasisDialogue.openHomeGardenDialogue === 'function') {
      global.OasisDialogue.openHomeGardenDialogue({ id: 'dept_home_garden', kind: 'dept_home_garden', x: 0.645, y: 0.735 });
    }
  }

  function isHomeGardenHarvestedToday() {
    const todayYmd = nowSgtYmdStr();
    if (runtime.homeGardenHarvestDate === todayYmd) return true;
    const ds = getDS();
    const st = getState();
    if (ds && typeof ds.isHomeDeptGardenHarvestedToday === 'function') {
      try { if (ds.isHomeDeptGardenHarvestedToday()) return true; } catch (_) {}
    }
    if (st && (
      st.homeGardenHarvestDate === todayYmd ||
      st.lastHomeGardenHarvestDate === todayYmd ||
      st.homeDeptGardenDate === todayYmd
    )) {
      return true;
    }
    return false;
  }

  function careAndHarvestHomeGarden() {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) {
      return attachSafeStringify({ ok: false, reason: 'no_state', message: '基地果圃加载中，请稍候' });
    }

    const todayYmd = nowSgtYmdStr();
    if (typeof ds.harvestHomeDeptGarden === 'function') {
      let coreRes = null;
      try {
        coreRes = ds.harvestHomeDeptGarden();
      } catch (_) {
        coreRes = null;
      }
      if (coreRes && typeof coreRes === 'object') {
        if (coreRes.ok) {
          runtime.homeGardenHarvestDate = todayYmd;
          playSfx('reward');
          spawnFloat(0.50, 0.40, '🧺 本部果圃丰收 +2🪵 +2🍃 +20✨!', '#6ee7b7');
        } else {
          playSfx('click');
        }
        const msg = coreRes.message
          || (coreRes.ok
            ? '🧺 今日照料完成！从本部门共育果圃收下 +2🪵木头 +2🍃叶子 +20✨星光！'
            : '🌱 今日本部门共育果圃已照料收取过啦（明日再来领 +2🪵 +2🍃 +20✨），可从基地右上角藤蔓拱门走出去逛 6 大兄弟果园！');
        runtime.lastHomeGardenNotice = msg;
        runtime.lastWorkshopNotice = msg;
        pushLog(msg);
        pruneAndRefreshContainers('home_garden');
        pruneAndRefreshContainers('pad');
        pruneAndRefreshContainers('store');
        pruneAndRefreshContainers('neighbor');
        return attachSafeStringify(Object.assign({}, coreRes, { summary: msg, message: msg }));
      }
    }

    if (isHomeGardenHarvestedToday()) {
      playSfx('click');
      const alreadyMsg = '🌱 今日本部门共育果圃已经照料并收取过啦（每日限领 1 次：+2🪵木头 +2🍃叶子 +20✨），从右上角藤蔓拱门走出去逛逛 6 大兄弟果园吧！';
      runtime.lastHomeGardenNotice = alreadyMsg;
      runtime.lastWorkshopNotice = alreadyMsg;
      pushLog(alreadyMsg);
      pruneAndRefreshContainers('home_garden');
      pruneAndRefreshContainers('pad');
      return attachSafeStringify({
        ok: false,
        alreadyHarvested: true,
        reason: 'already_harvested_today',
        dateKey: todayYmd,
        summary: alreadyMsg,
        message: alreadyMsg,
      });
    }

    runtime.homeGardenHarvestDate = todayYmd;
    ds.batch(s => {
      s.homeGardenHarvestDate = todayYmd;
      s.lastHomeGardenHarvestDate = todayYmd;
      s.seasonProgress = Math.min(100, (s.seasonProgress || 0) + 4);
    });
    ds.updateMats({ wood: 2, leaf: 2 });
    ds.addPoints(20, 'home_dept_garden');
    markDaily('workshop_or_social');
    playSfx('reward');
    spawnFloat(0.50, 0.40, '🧺 本部果圃 +2🪵 +2🍃 +20✨!', '#6ee7b7');

    const okMsg = '🧺 今日照料并收取本部门共育果圃成功：获得 +2🪵木头 +2🍃新鲜叶子 +20✨星光！';
    runtime.lastHomeGardenNotice = okMsg;
    runtime.lastWorkshopNotice = okMsg;
    pushLog(okMsg);
    if (typeof ds.emit === 'function') {
      ds.emit('workshop:homeGardenHarvested', { wood: 2, leaf: 2, points: 20, dateKey: todayYmd });
    }
    pruneAndRefreshContainers('home_garden');
    pruneAndRefreshContainers('pad');
    pruneAndRefreshContainers('store');
    pruneAndRefreshContainers('forge');
    return attachSafeStringify({
      ok: true,
      dateKey: todayYmd,
      gainedMats: { wood: 2, leaf: 2 },
      pointsGained: 20,
      summary: okMsg,
      message: okMsg,
    });
  }

  function getActiveWorkshopDeptId() {
    return 'home';
  }

  function jumpWorkshopNeighborDept(deptIdOrAlias) {
    const raw = String(deptIdOrAlias || '').trim();
    if (!raw || raw === 'home' || raw === 'self' || raw === 'self_dept') {
      return { ok: true, deptId: 'home', message: '🏡 当前位于自家东门基地！' };
    }
    const resolved = resolveNeighborDeptKey(raw) || 'dept_search';
    const guideMsg = '🚶 从基地右上角藤蔓拱门走出去，即可过石桥逛遍 6 大兄弟部门特色果园！';
    runtime.lastHomeGardenNotice = guideMsg;
    pushLog(guideMsg);
    return { ok: true, deptId: resolved, walkOnly: true, message: guideMsg };
  }

  // --------------------------------------------------------------------------
  // 4. WANDERING MERCHANT · LAO MO (`🐪 跨部门游走商人 · 老墨` — 全司各部门基地实时连通集市)
  // --------------------------------------------------------------------------
  function normalizePizzaRole(rawRole) {
    const r = String(rawRole || '').trim().toLowerCase();
    if (!r) return 'ProdBuilder';
    if (r.includes('arch') || r.includes('rd') || r.includes('infra') || r.includes('backend') || r.includes('架构') || r.includes('技术')) return 'Architect';
    if (r.includes('biz') || r.includes('growth') || r.includes('driver') || r.includes('ops') || r.includes('业务') || r.includes('增长')) return 'BizDriver';
    return 'ProdBuilder';
  }

  function getPizzaRoleMeta(rawRole) {
    const id = normalizePizzaRole(rawRole);
    return PIZZA_ROLES.find(x => x.id === id) || PIZZA_ROLES[0];
  }

  function toGatewayRoleId(rawRole) {
    const norm = normalizePizzaRole(rawRole);
    if (norm === 'Architect') return 'architect';
    if (norm === 'BizDriver') return 'biz_driver';
    return 'product_builder';
  }

  function toCoreRoleId(rawRole) {
    const norm = normalizePizzaRole(rawRole);
    if (norm === 'Architect') return 'architect';
    if (norm === 'BizDriver') return 'biz_driver';
    return 'prod_builder';
  }

  function formatCompactRoleTag(rawRole) {
    const norm = normalizePizzaRole(rawRole);
    if (norm === 'BizDriver') return '🧭 业务先锋';
    if (norm === 'Architect') return '🏗️ 技术大匠';
    return '🚀 产品巧匠';
  }

  function normalizePizzaLevel(rawLvl) {
    if (rawLvl && typeof rawLvl === 'object') {
      rawLvl = rawLvl.level || rawLvl.id || rawLvl.pizzaLevel || rawLvl.maturityLevel || rawLvl.badgeKey || rawLvl.tierNum || '';
    }
    if (rawLvl === 3 || rawLvl === '3') return 'L3';
    if (rawLvl === 2 || rawLvl === '2') return 'L2';
    const rawStr = String(rawLvl || '').trim();
    const s = rawStr.toUpperCase();
    if (s.startsWith('L3') || s.includes('L3') || s.includes('MASTER') || rawStr.includes('3阶') || rawStr.includes('宗师')) return 'L3';
    if (s.startsWith('L2') || s.includes('L2') || s.includes('ARTISAN') || rawStr.includes('2阶') || rawStr.includes('巧匠')) return 'L2';
    return 'L1';
  }

  function getPizzaLevelMeta(rawLvl) {
    const id = normalizePizzaLevel(rawLvl);
    return PIZZA_LEVEL_META[id] || PIZZA_LEVEL_META.L1;
  }

  function sanitizeVisibleBadgeText(str) {
    let out = String(str ?? '');
    if (!out) return '';
    out = out.replace(/L1\s*(?:→|->|~|-|至|到)\s*L2\s*(?:→|->|~|-|至|到)\s*L3/gi, '🌱 1阶·新芽 → 🌟 2阶·巧匠 → 👑 3阶·宗师');
    out = out.replace(/L1\s*(?:→|->|~|-|至|到)\s*L3/gi, '🌱 1阶·新芽 / 🌟 2阶·巧匠 / 👑 3阶·宗师');
    out = out.replace(/L1\s*\/\s*L2\s*\/\s*L3/gi, '🌱 1阶·新芽 / 🌟 2阶·巧匠 / 👑 3阶·宗师');
    out = out.replace(/(?:🌱\s*)?L1\s*[·・\-\s]*拓界尝试者/gi, '🌱 1阶·新芽');
    out = out.replace(/(?:⚡\s*|🌟\s*)?L2\s*[·・\-\s]*独立\u95ed\u73af者/gi, '🌟 2阶·巧匠');
    out = out.replace(/(?:👑\s*|🏅\s*)?L3\s*[·・\-\s]*规模化引领者/gi, '👑 3阶·宗师');
    out = out.replace(/(?:🌱\s*)?\u63a2\u7d22\u5fbd\u7ae0/g, '🌱 1阶·新芽');
    out = out.replace(/(?:🌟\s*)?\u5de7\u5320\u5fbd\u7ae0/g, '🌟 2阶·巧匠');
    out = out.replace(/(?:[🏅👑]\s*)?\u5171\u521b\u5b97\u5e08(?:\u5fbd\u7ae0)?/g, '👑 3阶·宗师');
    out = out.replace(/Error\s*Flow/gi, '异常防呆');
    out = out.replace(/\biAgent\b/gi, '共享工具池');
    out = out.replace(/\bSchema\b/gi, '格式核对');
    out = out.replace(/(?<![A-Za-z0-9])L1(?![A-Za-z0-9])/g, '🌱 1阶·新芽');
    out = out.replace(/(?<![A-Za-z0-9])L2(?![A-Za-z0-9])/g, '🌟 2阶·巧匠');
    out = out.replace(/(?<![A-Za-z0-9])L3(?![A-Za-z0-9])/g, '👑 3阶·宗师');
    out = out.replace(/🌱\s*🌱\s*1阶·新芽/g, '🌱 1阶·新芽');
    out = out.replace(/🌟\s*🌟\s*2阶·巧匠/g, '🌟 2阶·巧匠');
    out = out.replace(/👑\s*👑\s*3阶·宗师/g, '👑 3阶·宗师');
    return out;
  }

  function getTierProgressSafe() {
    const ds = getDS();
    if (ds && typeof ds.getOasisTierProgress === 'function') {
      try {
        const tp = ds.getOasisTierProgress();
        if (tp && typeof tp === 'object' && tp.tierNum) {
          return {
            tierNum: Number(tp.tierNum) === 3 ? 3 : (Number(tp.tierNum) === 2 ? 2 : 1),
            tierBadge: sanitizeVisibleBadgeText(tp.tierBadge || (Number(tp.tierNum) === 3 ? '👑 3阶·宗师' : (Number(tp.tierNum) === 2 ? '🌟 2阶·巧匠' : '🌱 1阶·新芽'))),
            tierTitle: sanitizeVisibleBadgeText(tp.tierTitle || ''),
            exp: Math.max(0, Math.floor(Number(tp.exp) || 0)),
            nextExp: Math.max(1, Math.floor(Number(tp.nextExp) || 100)),
            pct: Math.max(0, Math.min(100, Math.round(Number(tp.pct) || 0))),
            isMax: Boolean(tp.isMax || Number(tp.tierNum) >= 3),
            nextHint: sanitizeVisibleBadgeText(tp.nextHint || '上传实用工具包或下载复用同事好方法即可攒经验升阶！'),
          };
        }
      } catch (_) {}
    }
    const curId = getCurrentPizzaLevel();
    const actions = getClimateActionCount();
    const st = getState();
    const pts = Math.max(0, Math.floor((st && st.points) || 0));
    if (curId === 'L3') {
      return {
        tierNum: 3,
        tierBadge: '👑 3阶·宗师',
        tierTitle: '高阶宗师',
        exp: Math.max(300, actions * 25 + Math.floor(pts / 20)),
        nextExp: 300,
        pct: 100,
        isMax: true,
        nextHint: '已达最高 3阶·宗师！南门商城全部重磅周边与年度礼遇均已向你敞开！',
      };
    }
    if (curId === 'L2') {
      const exp = Math.min(295, 100 + actions * 18 + Math.min(80, Math.floor(pts / 40)));
      const pct = Math.max(8, Math.min(98, Math.round(((exp - 100) / 200) * 100)));
      return {
        tierNum: 2,
        tierBadge: '🌟 2阶·巧匠',
        tierTitle: '进阶巧匠',
        exp,
        nextExp: 300,
        pct,
        isMax: false,
        nextHint: '距 👑 3阶·宗师：再上传一份带防踩坑说明的通用工具包（.zip/.md）即可冲刺满阶！',
      };
    }
    const exp = Math.min(95, actions * 22 + Math.min(45, Math.floor(pts / 30)));
    const pct = Math.max(5, Math.min(95, Math.round((exp / 100) * 100)));
    return {
      tierNum: 1,
      tierBadge: '🌱 1阶·新芽',
      tierTitle: '初阶新芽',
      exp,
      nextExp: 100,
      pct,
      isMax: false,
      nextHint: '距 🌟 2阶·巧匠：上传 1 份好用的工具文档或下载复用同事方案即可快速升阶！',
    };
  }

  function detectSkillPackageKind(fileName) {
    const fn = String(fileName || '').trim();
    const ext = (fn.match(/\.([a-z0-9]+)$/i) || ['', ''])[1].toLowerCase();
    if (/rule/i.test(fn)) return { ext, kindLabel: 'Rules 规范资产包' };
    if (/mem/i.test(fn)) return { ext, kindLabel: 'Memory 记忆资产包' };
    if (/skill/i.test(fn)) return { ext, kindLabel: 'Skill 技能资产包' };
    if (ext === 'zip') return { ext, kindLabel: 'Skill/Rules 压缩包' };
    if (ext === 'json') return { ext, kindLabel: 'JSON 工作流配置' };
    if (ext === 'yaml' || ext === 'yml') return { ext, kindLabel: 'YAML 编排配置' };
    return { ext: ext || 'md', kindLabel: 'Skill / Markdown 资产' };
  }

  function sanitizeDroppedSecretText(rawText) {
    let text = String(rawText || '').replace(/\u0000/g, '');
    let maskedCount = 0;
    const rules = [
      [/\bsk-[A-Za-z0-9_-]{12,}\b/g, 'sk-***REDACTED***'],
      [/\bBearer\s+[A-Za-z0-9._\-]{16,}\b/gi, 'Bearer ***REDACTED***'],
      [/\b(AKIA|LTAI|bce-auth-v1)[A-Za-z0-9/_-]{10,}\b/g, '$1***REDACTED***'],
      [/\b([A-Za-z0-9._%+-]{2})[A-Za-z0-9._%+-]*@oasis-demo\.example\b/gi, '$1***@oasis-demo.example'],
    ];
    for (let i = 0; i < rules.length; i++) {
      const [re, rep] = rules[i];
      text = text.replace(re, (...args) => {
        maskedCount += 1;
        return typeof rep === 'string' ? rep.replace('$1', args[1] || '') : '***REDACTED***';
      });
    }
    if (global.DioramaBiz && typeof global.DioramaBiz.maskEnterpriseText === 'function') {
      try {
        const res = global.DioramaBiz.maskEnterpriseText(text);
        if (res && typeof res.masked === 'string') {
          text = res.masked;
          maskedCount += Number(res.hitCount || 0);
        }
      } catch (_) {}
    }
    return { text, maskedCount };
  }

  function extractSmartSkillMetadata(rawText, fallbackName) {
    const clean = String(rawText || '').trim();
    let extractedTitle = '';
    let extractedDesc = '';
    if (!clean) return { extractedTitle, extractedDesc };

    // 1. YAML Frontmatter (e.g. SKILL.md: name / description)
    const fmMatch = clean.match(/^---\s*\r?\n([\s\S]{1,1600}?)\r?\n---/);
    if (fmMatch) {
      const fm = fmMatch[1];
      const nameM = fm.match(/^\s*name\s*:\s*["']?([^\r\n"']+)["']?/m);
      const descM = fm.match(/^\s*description\s*:\s*["']?([^\r\n"']+)["']?/m);
      if (nameM && nameM[1]) extractedTitle = nameM[1].trim();
      if (descM && descM[1]) extractedDesc = descM[1].trim();
    }

    // 2. JSON object (e.g. rules.json / memory.json / pet.json)
    if (!extractedTitle && clean.startsWith('{')) {
      try {
        const obj = JSON.parse(clean);
        if (obj && typeof obj === 'object') {
          extractedTitle = String(obj.name || obj.title || obj.skillName || '').trim();
          extractedDesc = String(obj.description || obj.summary || obj.prompt || obj.skill || '').trim();
        }
      } catch (_) {}
    }

    // 3. First Markdown Heading (`# Title`)
    if (!extractedTitle) {
      const h1 = clean.replace(/^---[\s\S]*?---\s*/, '').match(/^\s*#{1,3}\s+([^\r\n#]+)/m);
      if (h1 && h1[1]) extractedTitle = h1[1].trim();
    }

    if (!extractedDesc) {
      const bodyWithoutFm = clean.replace(/^---[\s\S]*?---\s*/, '').replace(/^\s*#{1,3}\s+[^\r\n]+\r?\n?/, '').trim();
      extractedDesc = bodyWithoutFm.slice(0, 420);
    }

    return {
      extractedTitle: extractedTitle.slice(0, 80),
      extractedDesc: extractedDesc.slice(0, 480),
    };
  }

  async function inspectZipBufferSafe(arrayBuffer) {
    const u8 = new Uint8Array(arrayBuffer);
    const dv = new DataView(arrayBuffer);
    const dec = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: false }) : null;
    const entries = [];
    const localOffsets = new Map();

    // Scan Local File Headers (0x04034b50) for fast entry discovery + payload offsets
    let pos = 0;
    const len = u8.length;
    while (pos + 30 <= len && entries.length < 120) {
      const sig = dv.getUint32(pos, true);
      if (sig !== 0x04034b50) {
        pos += 1;
        // Jump to next PK\x03\x04 quickly
        while (pos + 4 <= len && (u8[pos] !== 0x50 || u8[pos + 1] !== 0x4b || u8[pos + 2] !== 0x03 || u8[pos + 3] !== 0x04)) {
          pos += 1;
        }
        continue;
      }
      const method = dv.getUint16(pos + 8, true);
      const compSize = dv.getUint32(pos + 18, true);
      const uncompSize = dv.getUint32(pos + 22, true);
      const nameLen = dv.getUint16(pos + 26, true);
      const extraLen = dv.getUint16(pos + 28, true);
      const dataStart = pos + 30 + nameLen + extraLen;
      if (pos + 30 + nameLen > len) break;
      const rawNameBytes = u8.subarray(pos + 30, pos + 30 + nameLen);
      const entryName = dec ? dec.decode(rawNameBytes) : String.fromCharCode.apply(null, Array.from(rawNameBytes.slice(0, 80)));
      if (
        entryName &&
        !entryName.endsWith('/') &&
        !entryName.startsWith('__MACOSX/') &&
        !/(^|\/)\.DS_Store$/i.test(entryName)
      ) {
        entries.push(entryName);
        localOffsets.set(entryName, { method, compSize, uncompSize, dataStart });
      }
      pos = compSize > 0 && dataStart + compSize <= len ? dataStart + compSize : dataStart + 1;
    }

    // Always scan Central Directory (0x02014b50) so macOS Finder zips (with Data Descriptor bit 0x08) get exact compSize!
    {
      let cpos = Math.max(0, len - Math.min(len, 262144));
      while (cpos + 46 <= len) {
        if (u8[cpos] === 0x50 && u8[cpos + 1] === 0x4b && u8[cpos + 2] === 0x01 && u8[cpos + 3] === 0x02) {
          const method = dv.getUint16(cpos + 10, true);
          const compSize = dv.getUint32(cpos + 20, true);
          const uncompSize = dv.getUint32(cpos + 24, true);
          const nameLen = dv.getUint16(cpos + 28, true);
          const extraLen = dv.getUint16(cpos + 30, true);
          const commentLen = dv.getUint16(cpos + 32, true);
          const localHdrOffset = dv.getUint32(cpos + 42, true);
          if (cpos + 46 + nameLen <= len) {
            const entryName = dec
              ? dec.decode(u8.subarray(cpos + 46, cpos + 46 + nameLen))
              : '';
            if (
              entryName &&
              !entryName.endsWith('/') &&
              !entryName.startsWith('__MACOSX/') &&
              !/(^|\/)\.DS_Store$/i.test(entryName)
            ) {
              if (!entries.includes(entryName)) entries.push(entryName);
              if (localHdrOffset + 30 <= len && dv.getUint32(localHdrOffset, true) === 0x04034b50) {
                const lNameLen = dv.getUint16(localHdrOffset + 26, true);
                const lExtraLen = dv.getUint16(localHdrOffset + 28, true);
                localOffsets.set(entryName, {
                  method,
                  compSize,
                  uncompSize,
                  dataStart: localHdrOffset + 30 + lNameLen + lExtraLen,
                });
              }
            }
          }
          cpos += 46 + nameLen + extraLen + commentLen;
        } else {
          cpos += 1;
        }
      }
    }

    // Score readable text/code/doc entries inside .zip (pet manifest/code > SKILL.md > README > rules/memory > code/json/md/docx-xml)
    const scoreEntry = name => {
      const lower = name.toLowerCase();
      if (/(^|\/)(pet|pet_config|pet_spec|manifest)\.(json|js|ts|py|ya?ml)$/.test(lower)) return 115;
      if (/(^|\/)skill\.md$/.test(lower)) return 100;
      if (/(^|\/)readme(\.[a-z]+)?$/.test(lower)) return 92;
      if (/^word\/document\.xml$/.test(lower)) return 88;
      if (/(pet|rule|memory|prompt|config|spec|agent).*\.(md|json|ya?ml|txt|py|js|ts|toml)$/.test(lower)) return 84;
      if (/\.(md|txt|json|ya?ml|toml|ini|cfg|csv)$/.test(lower)) return 70;
      if (/\.(py|js|ts|tsx|jsx|sh|bash|zsh|sql|html|css|go|java|rs|xml)$/.test(lower)) return 58;
      return 0;
    };

    const decompressRawBytes = async (entryName, maxOutBytes = 262144) => {
      if (!entryName || !localOffsets.has(entryName)) return null;
      const info = localOffsets.get(entryName);
      if (!info || info.compSize <= 0 || info.compSize > 524288 || info.dataStart + info.compSize > len) return null;
      const compSlice = u8.subarray(info.dataStart, info.dataStart + info.compSize);
      if (info.method === 0) {
        return compSlice.subarray(0, maxOutBytes);
      }
      if (info.method === 8 && typeof DecompressionStream === 'function' && typeof Response === 'function') {
        try {
          const ds = new DecompressionStream('deflate-raw');
          const stream = new Blob([compSlice]).stream().pipeThrough(ds);
          const decompTask = new Response(stream).arrayBuffer();
          const outBuf = await Promise.race([
            decompTask,
            new Promise((_, rej) => setTimeout(() => rej(new Error('zip_timeout')), 1500)),
          ]);
          if (outBuf) {
            return new Uint8Array(outBuf).subarray(0, maxOutBytes);
          }
        } catch (_) {}
      }
      return null;
    };

    const bytesToBase64 = bytes => {
      if (!bytes || !bytes.length) return '';
      let bin = '';
      const chunk = 8192;
      for (let i = 0; i < bytes.length; i += chunk) {
        bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, Math.min(bytes.length, i + chunk))));
      }
      if (typeof btoa === 'function') return btoa(bin);
      if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
      return '';
    };

    const sanitizeSvgTextSafe = rawSvg => {
      let s = String(rawSvg || '')
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
        .replace(/\son[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/javascript\s*:/gi, '');
      if (!/<svg[\s>]/i.test(s)) return '';
      return s.trim();
    };

    const downscaleImageDataUrlIfNeeded = dataUrl => new Promise(resolve => {
      if (!dataUrl || dataUrl.length <= 49152 || /^data:image\/svg\+xml/i.test(dataUrl) || typeof Image === 'undefined' || typeof document === 'undefined') {
        return resolve(dataUrl && dataUrl.length <= 98304 ? dataUrl : '');
      }
      try {
        const img = new Image();
        const timer = setTimeout(() => resolve(dataUrl.length <= 98304 ? dataUrl : ''), 600);
        img.onload = () => {
          clearTimeout(timer);
          try {
            const maxDim = 96;
            const scale = Math.min(1, maxDim / Math.max(1, img.naturalWidth || 64), maxDim / Math.max(1, img.naturalHeight || 64));
            const w = Math.max(16, Math.round((img.naturalWidth || 64) * scale));
            const h = Math.max(16, Math.round((img.naturalHeight || 64) * scale));
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            const cctx = c.getContext('2d');
            cctx.clearRect(0, 0, w, h);
            cctx.drawImage(img, 0, 0, w, h);
            const compact = c.toDataURL('image/png');
            resolve(compact && compact.length <= 98304 ? compact : '');
          } catch (_) {
            resolve(dataUrl.length <= 98304 ? dataUrl : '');
          }
        };
        img.onerror = () => {
          clearTimeout(timer);
          resolve('');
        };
        img.src = dataUrl;
      } catch (_) {
        resolve('');
      }
    });

    const decompressOneEntry = async entryName => {
      if (!dec) return '';
      const outBytes = await decompressRawBytes(entryName, 24576);
      if (!outBytes || !outBytes.length) return '';
      let rawStr = dec.decode(outBytes);
      if (/^word\/document\.xml$/i.test(entryName) && rawStr) {
        rawStr = rawStr.replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/\n{3,}/g, '\n\n').trim();
      }
      return rawStr.replace(/\u0000/g, '').trim();
    };

    const rankedCandidates = entries
      .filter(n => scoreEntry(n) > 0)
      .sort((a, b) => scoreEntry(b) - scoreEntry(a))
      .slice(0, 6);

    const unpackedFiles = [];
    for (let i = 0; i < rankedCandidates.length; i++) {
      const eName = rankedCandidates[i];
      const txt = await decompressOneEntry(eName);
      if (txt) {
        unpackedFiles.push({ path: eName, text: txt.slice(0, 16384) });
      }
    }

    // Also unpack up to 4 pet sprite images (.png / .webp / .gif / .svg) inside .zip!
    const imageEntries = entries
      .filter(n => /\.(png|webp|gif|jpe?g|svg)$/i.test(n))
      .sort((a, b) => a.localeCompare(b))
      .slice(0, 4);
    const spriteDataUrls = [];
    for (let i = 0; i < imageEntries.length; i++) {
      const imgPath = imageEntries[i];
      const rawBytes = await decompressRawBytes(imgPath, 262144);
      if (!rawBytes || !rawBytes.length) continue;
      const extMatch = imgPath.toLowerCase().match(/\.(png|webp|gif|jpe?g|svg)$/);
      const imgExt = extMatch ? extMatch[1] : 'png';
      if (imgExt === 'svg' && dec) {
        const cleanSvg = sanitizeSvgTextSafe(dec.decode(rawBytes));
        if (cleanSvg && typeof TextEncoder !== 'undefined') {
          const b64 = bytesToBase64(new TextEncoder().encode(cleanSvg));
          if (b64) spriteDataUrls.push(`data:image/svg+xml;base64,${b64}`);
        }
      } else {
        const mime = imgExt === 'webp' ? 'image/webp' : (imgExt === 'gif' ? 'image/gif' : (imgExt.startsWith('jp') ? 'image/jpeg' : 'image/png'));
        const b64 = bytesToBase64(rawBytes);
        if (b64) {
          const finalUrl = await downscaleImageDataUrlIfNeeded(`data:${mime};base64,${b64}`);
          if (finalUrl) spriteDataUrls.push(finalUrl);
        }
      }
    }

    const extractedSnippet = unpackedFiles.length > 0 ? unpackedFiles[0].text.slice(0, 2400) : '';
    const digestParts = [];
    if (entries.length > 0) {
      digestParts.push(`【压缩包完整目录树 (共 ${entries.length} 个文件)】：${entries.slice(0, 35).join(', ')}`);
    }
    for (let i = 0; i < unpackedFiles.length; i++) {
      digestParts.push(`--- [文件 ${i + 1}: ${unpackedFiles[i].path}] ---\n${unpackedFiles[i].text.slice(0, 1400)}`);
    }
    const archiveDigest = digestParts.join('\n\n').slice(0, 5200);

    return {
      entries,
      bestEntry: rankedCandidates[0] || '',
      unpackedCount: unpackedFiles.length,
      unpackedFiles,
      spriteDataUrls,
      snippet: extractedSnippet,
      archiveDigest,
    };
  }

  // Zero-eval safe parser for JS/TS/Python/JSON pet source files inside uploaded .zip bundles!
  function parseCodeObjectLiteralSafe(rawSource) {
    const src = String(rawSource || '').trim();
    if (!src) return null;
    try {
      return JSON.parse(src);
    } catch (_) {}

    const firstBrace = src.indexOf('{');
    const lastBrace = src.lastIndexOf('}');
    if (firstBrace < 0 || lastBrace <= firstBrace) return null;
    const body = src.slice(firstBrace, lastBrace + 1);

    // String-aware comment stripper & single-to-double quote converter (preserves `#facc15` inside strings!)
    let out = '';
    let i = 0;
    const n = body.length;
    while (i < n) {
      const ch = body[i];
      if (ch === '"' || ch === "'") {
        const quote = ch;
        out += '"';
        i += 1;
        while (i < n) {
          const c = body[i];
          if (c === '\\' && i + 1 < n) {
            const nxt = body[i + 1];
            if (quote === "'" && nxt === "'") {
              out += "'";
            } else {
              out += '\\' + nxt;
            }
            i += 2;
            continue;
          }
          if (c === quote) {
            i += 1;
            break;
          }
          if (c === '"' && quote === "'") {
            out += '\\"';
          } else if (c === '\n' || c === '\r') {
            out += '\\n';
          } else {
            out += c;
          }
          i += 1;
        }
        out += '"';
        continue;
      }
      // Strip // comments
      if (ch === '/' && body[i + 1] === '/') {
        while (i < n && body[i] !== '\n') i += 1;
        continue;
      }
      // Strip /* ... */ comments
      if (ch === '/' && body[i + 1] === '*') {
        i += 2;
        while (i < n && !(body[i] === '*' && body[i + 1] === '/')) i += 1;
        i += 2;
        continue;
      }
      // Strip Python # comments (ONLY outside strings!)
      if (ch === '#') {
        while (i < n && body[i] !== '\n') i += 1;
        continue;
      }
      out += ch;
      i += 1;
    }

    // Balance outer braces to the first complete top-level object literal
    let depth = 0;
    let inStr = false;
    let endIdx = out.length;
    for (let k = 0; k < out.length; k++) {
      const c = out[k];
      if (c === '"' && out[k - 1] !== '\\') inStr = !inStr;
      if (inStr) continue;
      if (c === '{') depth += 1;
      else if (c === '}') {
        depth -= 1;
        if (depth === 0) {
          endIdx = k + 1;
          break;
        }
      }
    }
    let normalized = out.slice(0, endIdx);
    // Normalize unquoted JS keys (`{ name: "奶龙" }` -> `{"name": "奶龙"}`), Python literals, and trailing commas
    normalized = normalized
      .replace(/([{,]\s*)([A-Za-z_$][A-Za-z0-9_$]*)\s*:/g, '$1"$2":')
      .replace(/:\s*True\b/g, ': true')
      .replace(/:\s*False\b/g, ': false')
      .replace(/:\s*None\b/g, ': null')
      .replace(/,\s*([}\]])/g, '$1');

    try {
      const parsed = JSON.parse(normalized);
      return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function parsePetBundleFromFileMeta(fileMeta) {
    if (!fileMeta || typeof fileMeta !== 'object') return null;
    const files = Array.isArray(fileMeta.unpackedFiles) && fileMeta.unpackedFiles.length > 0
      ? fileMeta.unpackedFiles
      : (fileMeta.rawFullText || fileMeta.snippet
          ? [{ path: fileMeta.name || 'pet.json', text: fileMeta.rawFullText || fileMeta.snippet }]
          : []);
    let mergedSpec = null;
    for (let i = 0; i < files.length; i++) {
      const parsed = parseCodeObjectLiteralSafe(files[i].text);
      if (parsed && (parsed.name || parsed.species || parsed.pixelFrames || parsed.stats || parsed.skill || parsed.emoji)) {
        mergedSpec = Object.assign({}, parsed, mergedSpec || {});
      }
    }
    const spriteUrls = Array.isArray(fileMeta.spriteDataUrls) ? fileMeta.spriteDataUrls : [];
    if (!mergedSpec && spriteUrls.length > 0) {
      const cleanBase = String(fileMeta.name || '专属贴图灵宠').replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim();
      mergedSpec = { name: cleanBase.slice(0, 16) || '专属贴图灵宠' };
    }
    if (!mergedSpec) return null;
    if (spriteUrls.length > 0 && (!Array.isArray(mergedSpec.spriteDataUrls) || mergedSpec.spriteDataUrls.length === 0)) {
      mergedSpec.spriteDataUrls = spriteUrls;
    }
    mergedSpec.bundleSourceName = String(fileMeta.name || '').slice(0, 80);
    return mergedSpec;
  }

  function applyLoadedPackageMeta(target, fileMeta, opts = {}) {
    const normTarget = target === 'gallery'
      ? 'gallery'
      : (target === 'forge' ? 'forge' : (target === 'pad' ? 'pad' : 'merchant'));
    const sanitized = sanitizeDroppedSecretText(fileMeta.snippet || '');
    const sanitizedDigest = sanitizeDroppedSecretText(fileMeta.archiveDigest || fileMeta.snippet || '');
    fileMeta.snippet = sanitized.text.slice(0, 1600);
    fileMeta.archiveDigest = sanitizedDigest.text.slice(0, 5200);
    fileMeta.maskedSecrets = Math.max(sanitized.maskedCount, sanitizedDigest.maskedCount);

    const smart = extractSmartSkillMetadata(fileMeta.snippet, fileMeta.name);
    const baseName = String(smart.extractedTitle || fileMeta.name || 'skill_package')
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/[_-]+/g, ' ')
      .trim() || fileMeta.name;

    const entryCount = Array.isArray(fileMeta.entries) ? fileMeta.entries.length : 0;
    const entryPreview = entryCount > 0
      ? `（含 ${entryCount} 个文件：${fileMeta.entries.slice(0, 3).map(p => p.split('/').pop()).join(', ')}${entryCount > 3 ? '…' : ''}）`
      : '';

    if (normTarget === 'forge') {
      const bundleSpec = parsePetBundleFromFileMeta(fileMeta);
      const combinedSourceCode = String(
        fileMeta.combinedCode ||
        fileMeta.rawFullText ||
        fileMeta.archiveDigest ||
        fileMeta.snippet ||
        ''
      ).trim();
      const petDraft = bundleSpec
        ? `📦 源码包《${fileMeta.name}》· ${bundleSpec.emoji || '🐾'}${bundleSpec.name || baseName}${bundleSpec.pixelFrames ? ` (${bundleSpec.pixelFrames.length}帧像素源码)` : ''}${bundleSpec.spriteDataUrls && bundleSpec.spriteDataUrls.length ? ` (${bundleSpec.spriteDataUrls.length}张自带贴图)` : ''}`
        : (runtime.petForgeDraft && !String(runtime.petForgeDraft).startsWith('📦')
            ? runtime.petForgeDraft
            : (fileMeta.detectedTheme ? `${fileMeta.detectedTheme}` : baseName).slice(0, 60));
      runtime.petForgeDraft = petDraft;
      runtime.forgeLoadedFileMeta = fileMeta;
      runtime.forgeLoadedBundleSpec = bundleSpec || null;
      runtime.forgeLoadedCodeBundle = {
        fileName: fileMeta.name,
        fileCount: entryCount || (Array.isArray(fileMeta.unpackedFiles) ? fileMeta.unpackedFiles.length : 1),
        combinedCode: combinedSourceCode,
        detectedTheme: fileMeta.detectedTheme || '',
        summary: fileMeta.bundleSummary || entryPreview,
      };
      playSfx('choice');
      pushLog(`📥 灵宠工坊已解析源码包：${fileMeta.name} (${fileMeta.sizeKb} KB)${entryPreview}`);
      pruneAndRefreshContainers('forge', { force: true });
      if (opts.autoAppraise !== false && !runtime.petForgeLoading && !global.__DIORAMA_DISABLE_AUTO_APPRAISE__) {
        forgeCustomAiPetAction({
          promptOrCode: petDraft,
          codeText: combinedSourceCode,
          fileName: fileMeta.name,
          bundleSpec,
          fileMeta,
          useLegendaryTicket: Boolean(runtime.forgeUseLegendaryTicket),
        });
      }
      return fileMeta;
    }

    const defaultTitle = String(baseName || fileMeta.name || '未命名作品').slice(0, 110);
    // Honest content extraction: ONLY put real extracted text from inside the file — NEVER inject fake keywords!
    const realExtractedBody = String(smart.extractedDesc || fileMeta.snippet || '').trim().slice(0, 720);
    const hasReadableText = realExtractedBody.length > 0 || (fileMeta.archiveDigest && fileMeta.archiveDigest.length > 40);
    const maskBadge = fileMeta.maskedSecrets > 0 ? `（已自动打码脱敏 ${fileMeta.maskedSecrets} 处敏感凭证）` : '';
    const emptyBodyHint = hasReadableText
      ? ''
      : ' · ⚠️ 包内暂无纯文本预览，建议补一句简单说明';

    if (Array.isArray(fileMeta.unpackedFiles) && fileMeta.unpackedFiles.length > 0) {
      cacheBundleFilesSafe(defaultTitle, fileMeta.unpackedFiles);
    }

    if (normTarget === 'pad') {
      const st = getState();
      const padRole = (st && (st.pizzaRole || st.myRole)) || 'ProdBuilder';
      const padBody = fileMeta.rawFullText || realExtractedBody || defaultTitle;
      if (global.DioramaAI && typeof global.DioramaAI.verifySkillUploadOriginalitySync === 'function') {
        const syncPadOrig = global.DioramaAI.verifySkillUploadOriginalitySync(
          { title: defaultTitle, body: padBody, fileMeta },
          collectAllCrossDeptReferenceSkills()
        );
        if (syncPadOrig && (syncPadOrig.allowed === false || syncPadOrig.duplicate === true)) {
          const blkMsg = String(syncPadOrig.reason || '🛡️ 防抄袭微改拦截：检测到复制其他部门 Skill，禁止种田刷星光（+0✨）！');
          playSfx('error');
          runtime.lastWorkshopNotice = blkMsg;
          runtime.uploadBlockAlert = blkMsg;
          pushLog(blkMsg);
          pruneAndRefreshContainers('pad', { force: true });
          return fileMeta;
        }
      }
      const targetPadIdx = Number.isInteger(Number(opts.padIdx)) ? Number(opts.padIdx) : (st ? Number(st.selectedPad) || 0 : 0);
      (async () => {
        const asyncCheck = await verifyOriginalSkillBeforeUpload({
          title: defaultTitle,
          body: padBody,
          summary: realExtractedBody,
          fileMeta,
        });
        if (asyncCheck && asyncCheck.blocked) {
          playSfx('error');
          runtime.lastWorkshopNotice = asyncCheck.message;
          runtime.uploadBlockAlert = asyncCheck.message;
          pushLog(asyncCheck.message);
          pruneAndRefreshContainers('pad', { force: true });
          return;
        }
        const planted = plantSkillIntoEmptyPad({
          padIdx: targetPadIdx,
          title: defaultTitle,
          fileName: fileMeta.fileName || fileMeta.name,
          role: padRole,
          score: hasReadableText ? 80 : 70,
          downloadContent: padBody,
          bundleFiles: fileMeta.unpackedFiles || [],
          fileMeta,
        });
        uploadMerchantAiWorkflow({
          title: defaultTitle,
          role: padRole,
          body: realExtractedBody || defaultTitle,
          fileMeta,
          skipAutoPlant: true,
        });
        playSfx('reward');
        if (planted && planted.message) {
          runtime.lastWorkshopNotice = `${planted.message}${maskBadge}`;
        }
        pruneAndRefreshContainers('pad', { force: true });
      })();
      return fileMeta;
    }

    if (normTarget === 'gallery') {
      runtime.galleryDraft.fileMeta = fileMeta;
      runtime.galleryDraft.title = defaultTitle;
      runtime.galleryDraft.content = realExtractedBody;
      const notice = `📥 已拆包读取：${fileMeta.name} (${fileMeta.sizeKb} KB)${entryPreview}${maskBadge}${emptyBodyHint}`;
      runtime.lastGalleryNotice = notice;
      playSfx('choice');
      pushLog(notice);
      pruneAndRefreshContainers('gallery', { force: true });
      if (opts.autoAppraise && !runtime.galleryLoading && !global.__DIORAMA_DISABLE_AUTO_APPRAISE__) {
        submitGalleryAuction({
          role: runtime.galleryDraft.role,
          title: defaultTitle,
          content: realExtractedBody,
          fileMeta,
        });
      }
    } else {
      runtime.aiUploadDraft.fileMeta = fileMeta;
      runtime.aiUploadDraft.title = defaultTitle;
      runtime.aiUploadDraft.body = realExtractedBody;
      runtime.uploadDrawerOpen = true;
      runtime.uploadStep = 2;
      runtime.uploadMode = 'file';
      const notice = `📦 已读取「${fileMeta.name}」(${fileMeta.sizeKb} KB)${entryPreview}${maskBadge}${emptyBodyHint} — 请核对标题与分类后点「✅ 确认上架到货架」`;
      runtime.lastBazaarNotice = notice;
      playSfx('choice');
      pushLog(notice);
      pruneAndRefreshContainers('bazaar', { force: true });
      if (opts.autoAppraise === true && opts.forceImmediate === true && !runtime.aiAppraisalLoading && !global.__DIORAMA_DISABLE_AUTO_APPRAISE__) {
        submitMerchantAiAppraisal({
          role: runtime.aiUploadDraft.role,
          title: defaultTitle,
          body: realExtractedBody,
          fileMeta,
        });
      }
    }
    return fileMeta;
  }

  function handleAssetFilePicked(target, file, opts = {}) {
    if (!file) return null;
    const normTarget = target === 'gallery'
      ? 'gallery'
      : (target === 'forge' ? 'forge' : (target === 'pad' ? 'pad' : 'merchant'));
    const fileName = String(file.name || 'skill_package.zip').trim().slice(0, 120);
    const sizeBytes = Math.max(0, Number(file.size) || 0);
    const sizeKb = Math.max(0.1, sizeBytes / 1024).toFixed(1);
    const { ext, kindLabel } = detectSkillPackageKind(fileName);
    const isZipLike = ext === 'zip' || ext === 'docx';
    const isReadableText = ['md', 'json', 'yaml', 'yml', 'txt', 'py', 'js', 'ts', 'tsx', 'jsx', 'sh', 'sql', 'html', 'css', 'xml', 'csv', 'toml'].includes(ext);

    const finishWithSnippet = (rawSnippet, entries = [], archiveDigest = '', extraMeta = {}) => {
      const safeSnippet = String(rawSnippet || '')
        .replace(/\u0000/g, '')
        .trim()
        .slice(0, 1600);
      const fileMeta = {
        name: fileName,
        fileName,
        sizeBytes,
        sizeKb,
        ext,
        kindLabel,
        entries: Array.isArray(entries) ? entries.slice(0, 40) : [],
        snippet: safeSnippet,
        rawFullText: typeof extraMeta.rawFullText === 'string' ? extraMeta.rawFullText.slice(0, 24576) : safeSnippet,
        unpackedFiles: Array.isArray(extraMeta.unpackedFiles) ? extraMeta.unpackedFiles : [],
        spriteDataUrls: Array.isArray(extraMeta.spriteDataUrls) ? extraMeta.spriteDataUrls : [],
        archiveDigest: String(archiveDigest || safeSnippet || '').slice(0, 5200),
        syncTarget: 'iAgent-OASIS-AssetPool',
        loadedAt: nowSgtTimeStr(),
      };
      return applyLoadedPackageMeta(normTarget, fileMeta, opts);
    };

    if (typeof file.snippet === 'string' || typeof file.textContent === 'string') {
      return finishWithSnippet(file.snippet || file.textContent, file.entries || [], file.archiveDigest || '', {
        rawFullText: file.rawFullText || file.textContent || file.snippet || '',
        unpackedFiles: file.unpackedFiles || [],
        spriteDataUrls: file.spriteDataUrls || [],
      });
    }

    if (isZipLike && sizeBytes > 0 && sizeBytes <= 25 * 1024 * 1024) {
      if (normTarget === 'forge' && global.DioramaAI && typeof global.DioramaAI.extractZipSourceBundle === 'function') {
        Promise.resolve(global.DioramaAI.extractZipSourceBundle(file))
          .then(async aiBundle => {
            let zipInfo = { snippet: '', entries: [], archiveDigest: '', unpackedFiles: [], spriteDataUrls: [] };
            if (typeof file.arrayBuffer === 'function') {
              try { zipInfo = await inspectZipBufferSafe(await file.arrayBuffer()); } catch (_) {}
            }
            const combined = (aiBundle && aiBundle.ok && aiBundle.combinedCode)
              ? String(aiBundle.combinedCode)
              : String(zipInfo.archiveDigest || zipInfo.snippet || '');
            const names = (aiBundle && Array.isArray(aiBundle.fileNames) && aiBundle.fileNames.length > 0)
              ? aiBundle.fileNames
              : (zipInfo.entries || []);
            return finishWithSnippet(
              combined.slice(0, 1600) || zipInfo.snippet || '',
              names,
              combined || zipInfo.archiveDigest || '',
              {
                rawFullText: combined,
                combinedCode: combined,
                detectedTheme: (aiBundle && aiBundle.detectedTheme) || '',
                bundleSummary: (aiBundle && aiBundle.summary) || '',
                unpackedFiles: zipInfo.unpackedFiles || [],
                spriteDataUrls: zipInfo.spriteDataUrls || [],
              }
            );
          })
          .catch(() => {
            if (typeof file.arrayBuffer === 'function') {
              file.arrayBuffer()
                .then(buf => inspectZipBufferSafe(buf))
                .then(zipInfo => finishWithSnippet(zipInfo.snippet || '', zipInfo.entries || [], zipInfo.archiveDigest || '', {
                  rawFullText: zipInfo.archiveDigest || zipInfo.snippet || '',
                  unpackedFiles: zipInfo.unpackedFiles || [],
                  spriteDataUrls: zipInfo.spriteDataUrls || [],
                }))
                .catch(() => finishWithSnippet('', [], ''));
            } else {
              finishWithSnippet('', [], '');
            }
          });
        return { pending: true, name: fileName, sizeKb };
      }
      if (typeof file.arrayBuffer === 'function') {
        file.arrayBuffer()
          .then(buf => inspectZipBufferSafe(buf))
          .then(zipInfo => finishWithSnippet(zipInfo.snippet || '', zipInfo.entries || [], zipInfo.archiveDigest || '', {
            rawFullText: zipInfo.archiveDigest || zipInfo.snippet || '',
            unpackedFiles: zipInfo.unpackedFiles || [],
            spriteDataUrls: zipInfo.spriteDataUrls || [],
          }))
          .catch(() => finishWithSnippet('', [], ''));
        return { pending: true, name: fileName, sizeKb };
      }
    }

    const isDirectImage = ['png', 'webp', 'gif', 'jpg', 'jpeg', 'svg'].includes(ext);
    if (isDirectImage && typeof FileReader !== 'undefined' && typeof Blob !== 'undefined' && file instanceof Blob && sizeBytes <= 2 * 1024 * 1024) {
      try {
        const reader = new FileReader();
        reader.onload = () => {
          const url = typeof reader.result === 'string' ? reader.result : '';
          finishWithSnippet('', [fileName], `[自定义贴图: ${fileName}]`, {
            spriteDataUrls: url ? [url] : [],
          });
        };
        reader.onerror = () => finishWithSnippet('', [], '');
        reader.readAsDataURL(file);
        return { pending: true, name: fileName, sizeKb };
      } catch (_) {}
    }

    if (isReadableText && typeof FileReader !== 'undefined' && typeof Blob !== 'undefined' && file instanceof Blob) {
      try {
        const reader = new FileReader();
        reader.onload = () => {
          const txt = typeof reader.result === 'string' ? reader.result : '';
          finishWithSnippet(txt, [fileName], `--- [文件: ${fileName}] ---\n${txt.slice(0, 4500)}`, {
            rawFullText: txt,
            unpackedFiles: [{ path: fileName, text: txt.slice(0, 20000) }],
          });
        };
        reader.onerror = () => {
          finishWithSnippet('', [], '');
        };
        const sliceObj = typeof file.slice === 'function' ? file.slice(0, 24576) : file;
        reader.readAsText(sliceObj, 'utf-8');
        return { pending: true, name: fileName, sizeKb };
      } catch (_) {
        return finishWithSnippet('', []);
      }
    }

    return finishWithSnippet('', []);
  }

  function readFsDirectoryRecursive(dirEntry, maxFiles = 36) {
    return new Promise(resolve => {
      const collected = [];
      function walk(entry, prefix) {
        return new Promise(done => {
          if (!entry || collected.length >= maxFiles) return done();
          if (entry.isFile && typeof entry.file === 'function') {
            if (/^\.DS_Store$/i.test(entry.name)) return done();
            entry.file(
              f => {
                collected.push({ relPath: prefix + entry.name, file: f });
                done();
              },
              () => done()
            );
            return;
          }
          if (entry.isDirectory && typeof entry.createReader === 'function') {
            if (/^(\.git|node_modules|__MACOSX|__pycache__)$/i.test(entry.name)) return done();
            const reader = entry.createReader();
            const subEntries = [];
            const pump = () => {
              reader.readEntries(
                batch => {
                  if (!batch || batch.length === 0) {
                    (async () => {
                      for (let i = 0; i < subEntries.length; i++) {
                        if (collected.length >= maxFiles) break;
                        await walk(subEntries[i], prefix + entry.name + '/');
                      }
                      done();
                    })();
                  } else {
                    subEntries.push(...batch);
                    pump();
                  }
                },
                () => done()
              );
            };
            pump();
            return;
          }
          done();
        });
      }
      walk(dirEntry, '').then(() => resolve(collected));
    });
  }

  async function handleAssetDropTransfer(target, dataTransfer, opts = { autoAppraise: true }) {
    if (!dataTransfer) return null;
    const normTarget = target === 'gallery'
      ? 'gallery'
      : (target === 'forge' ? 'forge' : (target === 'pad' ? 'pad' : 'merchant'));

    // 1. Check if user dragged a Folder (e.g. a Skill directory with SKILL.md + references/)
    const items = dataTransfer.items ? Array.from(dataTransfer.items) : [];
    const firstEntry = items.length > 0 && typeof items[0].webkitGetAsEntry === 'function'
      ? items[0].webkitGetAsEntry()
      : null;

    if (firstEntry && firstEntry.isDirectory) {
      const folderFiles = await readFsDirectoryRecursive(firstEntry, 36);
      if (folderFiles.length > 0) {
        const totalBytes = folderFiles.reduce((s, x) => s + (Number(x.file && x.file.size) || 0), 0);
        const entries = folderFiles.map(x => x.relPath.replace(new RegExp('^' + firstEntry.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '/'), ''));
        const rankedFolderFiles = folderFiles
          .slice()
          .sort((a, b) => {
            const sa = /(^|\/)skill\.md$/i.test(a.relPath) ? 100 : (/\.(md|json|ya?ml|txt|py|js|ts)$/i.test(a.relPath) ? 60 : 0);
            const sb = /(^|\/)skill\.md$/i.test(b.relPath) ? 100 : (/\.(md|json|ya?ml|txt|py|js|ts)$/i.test(b.relPath) ? 60 : 0);
            return sb - sa;
          })
          .slice(0, 6);
        let snippet = '';
        const unpackedFiles = [];
        const digestParts = [`【目录完整结构 (共 ${entries.length} 个文件)】：${entries.slice(0, 35).join(', ')}`];
        for (let i = 0; i < rankedFolderFiles.length; i++) {
          const fObj = rankedFolderFiles[i];
          if (fObj && fObj.file && typeof fObj.file.slice === 'function') {
            try {
              const txt = (await fObj.file.slice(0, 8192).text()).replace(/\u0000/g, '').trim();
              if (txt) {
                if (!snippet) snippet = txt;
                unpackedFiles.push({ path: fObj.relPath, text: txt.slice(0, 12000) });
                digestParts.push(`--- [文件 ${i + 1}: ${fObj.relPath}] ---\n${txt.slice(0, 1100)}`);
              }
            } catch (_) {}
          }
        }
        return applyLoadedPackageMeta(normTarget, {
          name: `${firstEntry.name}/`,
          fileName: `${firstEntry.name}.zip`,
          sizeBytes: totalBytes,
          sizeKb: Math.max(0.1, totalBytes / 1024).toFixed(1),
          ext: 'dir',
          kindLabel: 'Skill 目录资产包',
          entries,
          unpackedFiles,
          snippet,
          archiveDigest: digestParts.join('\n\n').slice(0, 5200),
          syncTarget: 'iAgent-OASIS-AssetPool',
          loadedAt: nowSgtTimeStr(),
        }, opts);
      }
    }

    // 2. Multiple loose files dropped together (e.g. SKILL.md + rules.json)
    const files = dataTransfer.files ? Array.from(dataTransfer.files) : [];
    if (files.length > 1) {
      const totalBytes = files.reduce((s, f) => s + (Number(f.size) || 0), 0);
      const entries = files.map(f => f.name);
      const best = files.find(f => /skill.*\.md$/i.test(f.name)) || files.find(f => /\.(md|json|ya?ml|txt|py|js|ts)$/i.test(f.name)) || files[0];
      let snippet = '';
      const unpackedFiles = [];
      const digestParts = [`【多文件组合 (共 ${files.length} 个文件)】：${entries.join(', ')}`];
      for (let i = 0; i < Math.min(files.length, 6); i++) {
        const f = files[i];
        if (f && typeof f.slice === 'function') {
          try {
            const txt = (await f.slice(0, 8192).text()).replace(/\u0000/g, '').trim();
            if (txt) {
              if (!snippet) snippet = txt;
              unpackedFiles.push({ path: f.name, text: txt.slice(0, 12000) });
              digestParts.push(`--- [文件 ${i + 1}: ${f.name}] ---\n${txt.slice(0, 1100)}`);
            }
          } catch (_) {}
        }
      }
      return applyLoadedPackageMeta(normTarget, {
        name: `${best.name} 等 ${files.length} 个文件`,
        fileName: best.name,
        sizeBytes: totalBytes,
        sizeKb: Math.max(0.1, totalBytes / 1024).toFixed(1),
        ext: 'bundle',
        kindLabel: '多文件 Skill 组合包',
        entries,
        unpackedFiles,
        snippet,
        archiveDigest: digestParts.join('\n\n').slice(0, 5200),
        syncTarget: 'iAgent-OASIS-AssetPool',
        loadedAt: nowSgtTimeStr(),
      }, opts);
    }

    // 3. Single file (.zip / .docx / .md / .json / .yaml / .txt / .py / .js / etc.)
    if (files.length === 1 && files[0]) {
      return handleAssetFilePicked(normTarget, files[0], opts);
    }
    return null;
  }

  function clearSkillPackageFile(target) {
    if (target === 'gallery') {
      runtime.galleryDraft.fileMeta = null;
      pruneAndRefreshContainers('gallery', { force: true });
    } else {
      runtime.aiUploadDraft.fileMeta = null;
      pruneAndRefreshContainers('bazaar', { force: true });
    }
  }

  function getCurrentPizzaLevel() {
    const ds = getDS();
    const st = getState();
    const candidates = ['L1'];

    if (ds && typeof ds.getPizzaLevel === 'function') {
      try {
        candidates.push(normalizePizzaLevel(ds.getPizzaLevel()));
      } catch (_) {}
    }
    if (st) {
      if (st.pizzaLevel) candidates.push(normalizePizzaLevel(st.pizzaLevel));
      if (st.pizzaMaturityLevel) candidates.push(normalizePizzaLevel(st.pizzaMaturityLevel));
    }
    if (ds && typeof ds.getPizzaRoleInfo === 'function') {
      try {
        const info = ds.getPizzaRoleInfo();
        if (info) {
          if (info.pizzaLevel) candidates.push(normalizePizzaLevel(info.pizzaLevel));
          if (info.level) candidates.push(normalizePizzaLevel(info.level));
          if (info.maturityLevel) candidates.push(normalizePizzaLevel(info.maturityLevel));
        }
      } catch (_) {}
    }
    if (runtime.appraisedPizzaLevel) {
      candidates.push(normalizePizzaLevel(runtime.appraisedPizzaLevel));
    }

    let best = 'L1';
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      if ((PIZZA_LEVEL_ORDER[c] || 1) > (PIZZA_LEVEL_ORDER[best] || 1)) {
        best = c;
      }
    }
    return best;
  }

  function upgradePizzaLevelSafe(recommendedLevel, evalRes) {
    const ds = getDS();
    const st = getState();
    const targetLvl = normalizePizzaLevel(recommendedLevel);
    const curLvl = getCurrentPizzaLevel();
    const mergedLvl = (PIZZA_LEVEL_ORDER[targetLvl] || 1) >= (PIZZA_LEVEL_ORDER[curLvl] || 1)
      ? targetLvl
      : curLvl;
    runtime.appraisedPizzaLevel = mergedLvl;

    let coreRes = null;
    if (ds && typeof ds.upgradePizzaLevel === 'function') {
      try {
        coreRes = ds.upgradePizzaLevel(targetLvl, evalRes);
      } catch (_) {
        coreRes = null;
      }
    } else if (ds && st && typeof ds.batch === 'function') {
      try {
        ds.batch(s => {
          s.pizzaLevel = mergedLvl;
        });
      } catch (_) {}
    }
    return coreRes || { ok: true, level: mergedLvl, previousLevel: curLvl };
  }

  function getGovernanceNoticeSafe() {
    if (global.DioramaAI && typeof global.DioramaAI.getGovernanceNotice === 'function') {
      try {
        const n = global.DioramaAI.getGovernanceNotice();
        if (n && typeof n === 'object') return n;
      } catch (_) {}
    }
    return {
      badgeZh: '🏢 组织级 AI 网关接入（gpt-6.1-sol）',
      detailZh: '当前演示接入 AI Gateway（gpt-6.1-sol）；正式上线统一切换为【部门/组织级企业公共 AI 网关账号】，严禁绑定个人账号或消耗员工个人额度。',
      model: 'gpt-6.1-sol',
      lastSource: 'oasis-domain-engine',
    };
  }

  async function safeEvaluateWorkAndLevel(payload) {
    const fileMeta = (payload && payload.fileMeta && typeof payload.fileMeta === 'object') ? payload.fileMeta : null;
    if (global.DioramaAI && typeof global.DioramaAI.evaluateWorkAndLevel === 'function') {
      try {
        const res = await global.DioramaAI.evaluateWorkAndLevel(payload);
        if (res && typeof res === 'object') {
          const recLvl = normalizePizzaLevel(res.recommendedLevel || res.badgeLevel || 'L1');
          const recMeta = getPizzaLevelMeta(recLvl);
          return Object.assign({}, res, {
            recommendedLevel: recLvl,
            badgeKey: recMeta.badgeKey,
            levelLabel: recMeta.badge,
            badgeLabel: recMeta.badge,
            strengths: sanitizeVisibleBadgeText(res.strengths || ''),
            nextStepAdvice: sanitizeVisibleBadgeText(res.nextStepAdvice || ''),
            disclaimer: '纯阶梯成长激励 · 仅作趣味共创成长纪念，已同步至共享工具池',
            iAgentSynced: true,
            fileMeta,
          });
        }
      } catch (_) {}
    }
    // Safe fallback if DioramaAI is absent
    const title = String((payload && payload.title) || '').trim();
    const content = String((payload && payload.content) || '').trim();
    const pkgText = fileMeta ? ` ${fileMeta.name || ''} ${fileMeta.snippet || ''}` : '';
    const combined = (title + ' ' + content + pkgText).toLowerCase();
    const len = title.length + content.length + (fileMeta ? 45 : 0);
    const hasMetrics = /(\d+%|\d+倍|\d+x|roi|留存|转化|耗时|提效|准确率|召回|上线|交付|日活|收入)/i.test(combined);
    const hasGuardrail = /(error\s*flow|兜底|异常|护栏|评测|eval|schema|回滚|边界|监控|重试|校验)/i.test(combined);
    const hasOrgReuse = Boolean(fileMeta) || /(复用|模板|跨部门|跨组|sop|workflow|agent|skill|rules|memory|iagent|规范|开源|沉淀|推广|多产品)/i.test(combined);
    const bizImpact = Math.max(35, Math.min(98, 55 + Math.min(24, Math.floor(len / 6)) + (hasMetrics ? 18 : 0)));
    const aiDepth = Math.max(35, Math.min(98, 56 + Math.min(22, Math.floor(len / 7)) + (hasGuardrail ? 19 : 0)));
    const assetReuse = Math.max(30, Math.min(98, 50 + Math.min(22, Math.floor(len / 7)) + (hasOrgReuse ? 26 : 0)));
    const score = Math.round(bizImpact * 0.40 + aiDepth * 0.30 + assetReuse * 0.30);
    let recommendedLevel = 'L1';
    if (score >= 85 && hasOrgReuse && (hasGuardrail || hasMetrics)) {
      recommendedLevel = 'L3';
    } else if (score >= 70 && (hasMetrics || hasGuardrail || hasOrgReuse || len >= 42)) {
      recommendedLevel = 'L2';
    }
    const recMeta = getPizzaLevelMeta(recommendedLevel);
    return {
      ok: true,
      source: 'oasis-domain-engine',
      recommendedLevel,
      badgeKey: recMeta.badgeKey,
      levelLabel: recMeta.badge,
      badgeLabel: recMeta.badge,
      score,
      dimensions: { bizImpact, aiDepth, assetReuse },
      strengths: recommendedLevel === 'L3'
        ? '整理出了跨团队拿来就能用的工具包，兼顾实在效果与异常防呆兜底。'
        : (recommendedLevel === 'L2'
            ? '把日常好用的方法做成了省事步骤与防踩坑检查表，可复用到小队日常。'
            : '迈出了整理实用好方法的第一步，贴合日常真实工作场景。'),
      nextStepAdvice: recommendedLevel === 'L3'
        ? '已自动种进东门空田地并同步至共享池与【🏛️ 知识画廊】，兄弟小队可一键下载 .zip 复用！'
        : (recommendedLevel === 'L2'
            ? '冲刺【👑 3阶·宗师】小贴士：打包上传 .zip/.md 工具包并补一句异常情况怎么兜底。'
            : '升至【🌟 2阶·巧匠】小贴士：补充省了多少工夫、遇到异常怎么防踩坑，或直接上传工具文件。'),
      rewardPts: recommendedLevel === 'L3' ? 85 : (recommendedLevel === 'L2' ? 55 : 35),
      disclaimer: '纯阶梯成长激励 · 仅作趣味共创成长纪念，已同步至共享工具池',
      iAgentSynced: true,
      fileMeta,
    };
  }

  async function safeCurateGallerySubmission(payload) {
    const fileMeta = (payload && payload.fileMeta && typeof payload.fileMeta === 'object') ? payload.fileMeta : null;
    if (global.DioramaAI && typeof global.DioramaAI.curateGallerySubmission === 'function') {
      try {
        const res = await global.DioramaAI.curateGallerySubmission(payload);
        if (res && typeof res === 'object') {
          return Object.assign({}, res, {
            curatorVerdict: sanitizeVisibleBadgeText(res.curatorVerdict || ''),
            iAgentSynced: true,
            fileMeta,
          });
        }
      } catch (_) {}
    }
    const title = String((payload && payload.title) || '').trim();
    const content = String((payload && payload.content) || '').trim();
    const pkgText = fileMeta ? ` ${fileMeta.name || ''} ${fileMeta.snippet || ''}` : '';
    const combined = (title + ' ' + content + pkgText).toLowerCase();
    const len = title.length + content.length + (fileMeta ? 40 : 0);
    const hasReuse = Boolean(fileMeta) || /(复用|模板|跨部门|跨组|跨产品|工具包|workflow|agent|skill|rules|memory|iagent|sop|测试|自查|护栏|防呆|兜底|底价|自动|省事)/i.test(combined);
    const hasQuant = /(\d+%|\d+倍|\d+x|\d+分钟|\d+小时|一刻钟|准确率|耗时|转化|留存|零故障|零事故|一半)/i.test(combined);
    const isTrivial = (!fileMeta && len < 38) || /^(测试|test|123|哈哈|写周报|帮我润色)/i.test(title);
    let qualityScore = 48 + Math.min(22, Math.floor(len / 9)) + (hasReuse ? 16 : 0) + (hasQuant ? 13 : 0);
    if (isTrivial) qualityScore = Math.min(qualityScore, 62);
    qualityScore = Math.max(32, Math.min(98, qualityScore));
    const accepted = !isTrivial && qualityScore >= 82 && hasReuse;
    const auctionPrice = accepted ? Math.round(140 + (qualityScore - 80) * 9.5) : 0;
    return {
      ok: true,
      source: 'oasis-domain-engine',
      accepted,
      qualityScore,
      auctionPrice,
      consolationPts: accepted ? 0 : 15,
      soldBadge: accepted ? '👑 殿堂典藏 · 已售' : '',
      iAgentSynced: true,
      fileMeta,
      curatorVerdict: accepted
        ? `「槌落定音！这份工具包既说清了省多少工夫，又配好了异常防踩坑兜底，别的组下载就能直接用！本馆以 ${auctionPrice}✨ 典藏价正式收购入画！」`
        : '「银狐鉴赏官轻摇单边眼镜：点子不错，但目前还偏个人随手记录（未入 Top 20% 严选线）。补上【异常情况怎么防踩坑 + 省了多少工夫 + 可直接复用的工具包】欢迎再投！」',
    };
  }

  const PET_LEAD_CONV_RE = /^(?:(?:请问|麻烦|帮我|给我|给咱|我想|我要|想要|想做|想弄|想搞|想养|我想要|我想做|我想弄|我想搞|帮我弄|帮我做|帮我造|帮我生成|帮我召唤|能不能|可以|求|请|来|要|整|搞|弄|造|召唤|领养|孵化|锻造|生成|捏|画|定制|做|养|换)+(?:一个|一只|一条|一头|一位|一匹|一架|一台|一尾|一名|一尊|个|只|条|头|位|匹|架|台|名|尊)?|(?:一个|一只|一条|一头|一位|一匹|一架|一台|一尾|一名|一尊)|(?:超帅的|超酷的|可爱的|软萌的|威风的|霸气的|会喷火的|会飞的|发光的|无敌的|厉害的|超级|迷你|小小|专属的|专属|帅气的|呆萌的|奶凶的))\s*/u;
  const PET_LEAD_QUANT_RE = /^(?:个|只|条|头|位|匹|尾|架|台|名|尊)(?=.{2,})\s*/u;
  const PET_LEAD_QUOTE_RE = /^[「『"'“‘【（(\s]+/u;
  const PET_TRAIL_PUNCT_RE = /[！!。，,？?～~…·、；;：:"'“”‘’「」『』（）()【】\[\]\s吧呀啊啦呢噢哦喔嘛呗哟]+$/u;
  const PET_RAW_CONV_PREFIX_RE = /^(?:请问|麻烦|帮我|给我|我想要|我想|我要|想要|要个|要只|来个|来只|来条|来头|来一|整个|整只|搞个|搞只|弄个|做个|造个|造只|召唤|领养|生成|打造|孵化|锻造|名叫|叫作|叫做|名字叫|名字是|起名叫|取名叫|名为|一只|一个)/u;
  const PET_AQUATIC_HINT_RE = /(?:鱼|河豚|大肥鱼|海绵|章鱼|鲨鱼|水母|龟|海豚|鲸|螃蟹|虾|puffer|fish|shark)/i;
  const PET_TERMINATOR_HINT_RE = /(?:终结者|t-?800|t-?1000|terminator|州长|阿诺|天网|skynet|机械战警|robocop|cyborg)/i;
  const PET_HASH_FALLBACK_KEYS = Object.freeze([
    'nailong',
    'monkey_king',
    'panda',
    'cat_pet',
    'pikachu',
    'flash_shiba',
    'holo_fox',
  ]);

  function cleanLocalCharacterOrPetName(rawInput, fallbackName = '贪吃奶龙') {
    const fb = String(fallbackName || '贪吃奶龙').trim().slice(0, 18) || '贪吃奶龙';
    let s = String(rawInput ?? '').trim();
    if (!s || s.startsWith('{') || s.startsWith('📦')) return fb;
    const quotedNamed = s.match(/(?:名叫|叫作|叫做|名字叫|名字是|起名叫|取名叫|名为|命名为)\s*[「『"'“【]\s*([^」』"'”】\r\n]{1,14}?)\s*[」』"'”】]/u);
    if (quotedNamed && quotedNamed[1] && quotedNamed[1].trim()) {
      return quotedNamed[1].trim().slice(0, 16);
    }
    const unquotedNamed = s.match(/(?:名叫|叫作|叫做|名字叫|名字是|起名叫|取名叫|名为|命名为)\s*([^，,。！!？?\s「」『』"'“”【】]{1,12}?)(?=的(?:[^\s，,。！!？?]{1,8}(?:[，,。！!？?\s]|$)|$)|[，,。！!？?\s「」『』"'“”【】]|$)/u);
    if (unquotedNamed && unquotedNamed[1] && unquotedNamed[1].trim()) {
      return unquotedNamed[1].trim().slice(0, 16);
    }
    const firstClause = s.split(/[，,。·:：;；!！?？\r\n]/)[0].trim();
    if (firstClause) s = firstClause;

    for (let i = 0; i < 8; i++) {
      const prev = s;
      s = s.replace(PET_LEAD_CONV_RE, '').trim();
      s = s.replace(PET_LEAD_QUANT_RE, '').trim();
      s = s.replace(PET_LEAD_QUOTE_RE, '').trim();
      s = s.replace(PET_TRAIL_PUNCT_RE, '').trim();
      if (s.length > 2 && /哈$/u.test(s)) {
        s = s.replace(/哈+$/u, '').trim();
      }
      if (s === prev) break;
    }

    if (/^(?:终结者|terminator)$/i.test(s)) {
      return '终结者 T-800';
    }
    if (!s || s.length > 16) return fb;
    return s.slice(0, 16);
  }

  function extractCleanPetNameFromPrompt(rawPrompt, fallbackName = '贪吃奶龙') {
    const fb = String(fallbackName || '贪吃奶龙').trim().slice(0, 18) || '贪吃奶龙';
    if (global.DioramaAI && typeof global.DioramaAI.extractCleanCharacterOrPetName === 'function') {
      try {
        const peerCleaned = global.DioramaAI.extractCleanCharacterOrPetName(rawPrompt, fb);
        if (peerCleaned && typeof peerCleaned === 'string' && peerCleaned.trim()) {
          return cleanLocalCharacterOrPetName(peerCleaned, fb);
        }
      } catch (_) {}
    }
    const localCleaned = cleanLocalCharacterOrPetName(rawPrompt, '');
    if (localCleaned) return localCleaned;
    const petAI = global.OasisModules && global.OasisModules.PetGardenAI;
    if (petAI && typeof petAI.extractCleanPetNameFromPrompt === 'function') {
      const pgCleaned = petAI.extractCleanPetNameFromPrompt(rawPrompt, fb);
      return cleanLocalCharacterOrPetName(pgCleaned, fb);
    }
    return fb;
  }

  function findBuiltinPixelPetByHint(hintStr) {
    const raw = String(hintStr || '').trim();
    const s = raw.replace(/\bchar_[a-z0-9_]+\b/gi, ' ').trim().toLowerCase();

    if (s === 'penguin_pet' || s === 'penguin') return BUILTIN_PIXEL_PETS.brown_bear_pet;
    if (BUILTIN_PIXEL_PETS[s]) return BUILTIN_PIXEL_PETS[s];
    const exactBySpecies = Object.values(BUILTIN_PIXEL_PETS).find(p => p.species === s || p.key === s);
    if (exactBySpecies) return exactBySpecies;

    if (PET_TERMINATOR_HINT_RE.test(s)) return BUILTIN_PIXEL_PETS.terminator;
    if (/(悟空|大圣|孙行者|美猴王|猴子|猴哥|石猴|金箍棒|齐天|monkey|wukong)/i.test(s)) return BUILTIN_PIXEL_PETS.monkey_king;
    if (/(奥特曼|迪迦|赛罗|泰罗|泽塔|光之巨人|m78|凹凸曼|ultraman|tiga)/i.test(s)) return BUILTIN_PIXEL_PETS.ultraman;
    if (/(奶龙|nailong|小黄龙|贪吃奶龙)/i.test(s)) return BUILTIN_PIXEL_PETS.nailong;
    if (/(小火龙|喷火龙|火龙|红龙|火恐龙|烈焰龙|炎龙|charmander|dragon)/i.test(s)) return BUILTIN_PIXEL_PETS.fire_dragon;
    if (/(神龙|青龙|白龙|冰龙|东方龙|黑龙|雷龙|苍龙|金龙|应龙|shenlong|loong)/i.test(s)) return BUILTIN_PIXEL_PETS.shenlong;
    if (/(皮卡丘|电鼠|雷丘|皮卡|pika|闪电鼠)/i.test(s)) return BUILTIN_PIXEL_PETS.pikachu;
    if (/(熊猫|胖达|国宝|花花|panda)/i.test(s)) return BUILTIN_PIXEL_PETS.panda;
    if (/(棕熊|小熊|暖阳熊|蜂蜜熊|绿洲萌熊|熊崽|泰迪|bear|teddy)/i.test(s)) return BUILTIN_PIXEL_PETS.brown_bear_pet;
    if (/(高达|机甲|机器人|钢铁侠|变形金刚|赛博机兵|eva|初号机|擎天柱|大黄蜂|gundam|robot|mecha)/i.test(s)) return BUILTIN_PIXEL_PETS.mecha;
    if (/(超人|superman|氪星|披风|蜘蛛侠|蝙蝠侠)/i.test(s)) return BUILTIN_PIXEL_PETS.superman;
    if (/(虎|老虎|白虎|小脑斧|虎崽|tiger)/i.test(s)) return BUILTIN_PIXEL_PETS.tiger_pet;
    if (/(狐|九尾|银狐|星轨|fox)/i.test(s)) return BUILTIN_PIXEL_PETS.holo_fox;
    if (/(猫|喵|橘猫|黑猫|布偶|加菲|叮当猫|哆啦|三花|kitty|cat|neko)/i.test(s)) return BUILTIN_PIXEL_PETS.cat_pet;
    if (/(兔|玉兔|库洛米|美乐蒂|小白兔|垂耳|bunny|rabbit)/i.test(s)) return BUILTIN_PIXEL_PETS.bunny_pet;
    if (/(鹅|鸭|可达鸭|大白鹅|唐老鸭|小黄鸭|duck|goose)/i.test(s)) return BUILTIN_PIXEL_PETS.goose_duck;
    if (/(幽灵|耿鬼|小精灵|史莱姆|煤球|无脸男|帕鲁|阿飘|ghost|slime)/i.test(s)) return BUILTIN_PIXEL_PETS.ghost_spirit;
    if (PET_AQUATIC_HINT_RE.test(s)) return BUILTIN_PIXEL_PETS.cyber_puffer;
    if (/(水豚|卡皮|豚鼠|星盾卡皮|顶橘|capy)/i.test(s)) return BUILTIN_PIXEL_PETS.star_capy;
    if (/(柴犬|狗|犬|旺财|修勾|柯基|二哈|哈士奇|金毛|闪电柴犬|shiba|dog|corgi)/i.test(s)) return BUILTIN_PIXEL_PETS.flash_shiba;
    if (/喷火/i.test(s)) return BUILTIN_PIXEL_PETS.fire_dragon;

    const seed = s || 'nailong';
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const pickKey = PET_HASH_FALLBACK_KEYS[(hash >>> 0) % PET_HASH_FALLBACK_KEYS.length];
    return BUILTIN_PIXEL_PETS[pickKey] || BUILTIN_PIXEL_PETS.nailong;
  }

  async function safeForgeCustomAiPet(payload) {
    const bundleSpec = (payload && payload.bundleSpec && typeof payload.bundleSpec === 'object')
      ? payload.bundleSpec
      : null;
    const raw = String((payload && payload.promptOrCode) || '').trim();
    if (!bundleSpec && global.DioramaAI && typeof global.DioramaAI.forgeCustomAiPet === 'function') {
      try {
        const res = await global.DioramaAI.forgeCustomAiPet(payload);
        if (res && typeof res === 'object') {
          // Preserve true compositional 16x16 pixel pets (`oasis-compositional-forge` / `oasis-pixel-forge-api`) directly!
          if (
            (res.compositional || res.source === 'oasis-pixel-forge-api' || res.source === 'oasis-compositional-forge') &&
            Array.isArray(res.pixelFrames) && res.pixelFrames.length > 0 &&
            res.palette && Object.keys(res.palette).length > 0
          ) {
            const rawResName = typeof res.name === 'string' ? res.name.trim() : '';
            const cleanCompName = extractCleanPetNameFromPrompt(rawResName || raw, rawResName || '噜噜大王');
            return Object.assign({}, res, {
              name: cleanCompName,
              compositional: true,
            });
          }
          const isAquaticPrompt = PET_AQUATIC_HINT_RE.test(raw);
          const isGatewayLocalFallback = res.source === 'oasis-domain-engine';
          const effectiveSpeciesHint = (res.species === 'puffer' && !isAquaticPrompt) ? '' : (res.species || '');
          const fallbackArt = findBuiltinPixelPetByHint(`${raw} ${res.name || ''} ${effectiveSpeciesHint}`);
          const rawResName = typeof res.name === 'string' ? res.name.trim() : '';
          const cleanedName = (!rawResName || isGatewayLocalFallback || PET_RAW_CONV_PREFIX_RE.test(rawResName))
            ? extractCleanPetNameFromPrompt(raw || rawResName, fallbackArt.name)
            : extractCleanPetNameFromPrompt(rawResName, fallbackArt.name);
          const shouldUpgradeFromDefaultPuffer = Boolean(
            isGatewayLocalFallback || (res.species === 'puffer' && !isAquaticPrompt)
          );
          return Object.assign({}, res, {
            name: cleanedName,
            species: shouldUpgradeFromDefaultPuffer ? fallbackArt.species : (res.species || fallbackArt.species),
            emoji: shouldUpgradeFromDefaultPuffer ? fallbackArt.emoji : (res.emoji || fallbackArt.emoji),
            spriteKey: shouldUpgradeFromDefaultPuffer ? fallbackArt.spriteKey : (res.spriteKey || fallbackArt.spriteKey),
            auraHex: shouldUpgradeFromDefaultPuffer ? fallbackArt.auraHex : (res.auraHex || fallbackArt.auraHex),
            skillName: (isGatewayLocalFallback || res.skillName === '🫧 全息云泡反伤护盾') ? fallbackArt.skillName : (res.skillName || fallbackArt.skillName),
            skillDesc: isGatewayLocalFallback ? fallbackArt.skillDesc : (res.skillDesc || fallbackArt.skillDesc),
            battleCry: (isGatewayLocalFallback || String(res.battleCry || '').startsWith('咕噜噜')) ? fallbackArt.battleCry : (res.battleCry || fallbackArt.battleCry),
            palette: (res.palette && Object.keys(res.palette).length > 0) ? res.palette : fallbackArt.palette,
            pixelFrames: (Array.isArray(res.pixelFrames) && res.pixelFrames.length > 0) ? res.pixelFrames : fallbackArt.pixelFrames,
            movementStyle: shouldUpgradeFromDefaultPuffer ? fallbackArt.movementStyle : (res.movementStyle || fallbackArt.movementStyle),
            vfxStyle: shouldUpgradeFromDefaultPuffer ? fallbackArt.vfxStyle : (res.vfxStyle || fallbackArt.vfxStyle),
          });
        }
      } catch (_) {}
    }
    if (!bundleSpec && global.DioramaAI && typeof global.DioramaAI.synthesizeCompositionalPixelPet === 'function') {
      try {
        const compFallback = global.DioramaAI.synthesizeCompositionalPixelPet(raw, payload);
        if (compFallback && Array.isArray(compFallback.pixelFrames) && compFallback.pixelFrames.length > 0) {
          return compFallback;
        }
      } catch (_) {}
    }
    let parsedJson = bundleSpec;
    if (!parsedJson && raw.startsWith('{')) {
      try { parsedJson = JSON.parse(raw); } catch (_) {}
    }
    const pick = findBuiltinPixelPetByHint(`${(parsedJson && (parsedJson.key || parsedJson.species || parsedJson.name)) || ''} ${raw}`);
    const name = (parsedJson && typeof parsedJson.name === 'string' && parsedJson.name.trim())
      ? extractCleanPetNameFromPrompt(parsedJson.name.trim(), pick.name)
      : extractCleanPetNameFromPrompt(raw, pick.name);
    const rawSkillObj = parsedJson && parsedJson.skill && typeof parsedJson.skill === 'object' ? parsedJson.skill : null;
    const finalSkill = (rawSkillObj && typeof rawSkillObj.name === 'string' && rawSkillObj.name.trim())
      ? rawSkillObj.name.trim().slice(0, 22)
      : ((parsedJson && typeof (parsedJson.skillName || parsedJson.skill) === 'string' && String(parsedJson.skillName || parsedJson.skill).trim())
          ? String(parsedJson.skillName || parsedJson.skill).trim().slice(0, 22)
          : pick.skillName);
    const ds = getDS();
    const statSeed = (parsedJson && (parsedJson.stats || parsedJson.speed !== undefined || parsedJson.speedStat !== undefined))
      ? parsedJson
      : pick.stats;
    const bal = (ds && typeof ds.balancePetStatsFairly === 'function')
      ? ds.balancePetStatsFairly(statSeed || {})
      : { speedStat: 80, guardStat: 80, lootStat: 80, totalBudget: 240, raidBonusPct: 25, gooseDodgePct: 70, gardenShieldPct: 42, balanceAdjusted: false, rawStatNote: '80/80/80' };
    const customPalette = parsedJson && parsedJson.palette && typeof parsedJson.palette === 'object' ? parsedJson.palette : pick.palette;
    const customFrames = parsedJson && Array.isArray(parsedJson.pixelFrames) && parsedJson.pixelFrames.length > 0
      ? parsedJson.pixelFrames
      : pick.pixelFrames;
    const spriteUrls = parsedJson && Array.isArray(parsedJson.spriteDataUrls) ? parsedJson.spriteDataUrls : [];
    const auraHex = (parsedJson && typeof parsedJson.auraHex === 'string' && /^#[0-9a-f]{6}$/i.test(parsedJson.auraHex))
      ? parsedJson.auraHex
      : pick.auraHex;
    const movementStyle = (parsedJson && parsedJson.movementStyle) || pick.movementStyle;
    const vfxStyle = (parsedJson && parsedJson.vfxStyle) || pick.vfxStyle;
    const dlgObj = parsedJson && parsedJson.dialogues && typeof parsedJson.dialogues === 'object' ? parsedJson.dialogues : null;
    const battleCry = (dlgObj && dlgObj.battleCry) || (parsedJson && parsedJson.battleCry) || pick.battleCry;
    return {
      ok: true,
      source: bundleSpec ? 'pet-bundle-sandbox' : 'oasis-domain-engine',
      id: 'pet_' + Date.now().toString(36),
      name,
      species: (parsedJson && parsedJson.species) || pick.species,
      emoji: (parsedJson && parsedJson.emoji) || pick.emoji,
      spriteKey: (parsedJson && parsedJson.spriteKey) || pick.spriteKey,
      auraHex,
      movementStyle,
      vfxStyle,
      speedStat: bal.speedStat,
      guardStat: bal.guardStat,
      lootStat: bal.lootStat,
      totalBudget: bal.totalBudget,
      raidBonusPct: bal.raidBonusPct,
      gooseDodgePct: bal.gooseDodgePct,
      gardenShieldPct: bal.gardenShieldPct,
      balanceAdjusted: bal.balanceAdjusted,
      rawStatNote: bal.rawStatNote,
      skillName: finalSkill,
      skillDesc: (rawSkillObj && rawSkillObj.desc) || (parsedJson && parsedJson.skillDesc) || pick.skillDesc,
      battleCry,
      stealLine: (dlgObj && dlgObj.steal) || (parsedJson && parsedJson.stealLine) || battleCry,
      idleLines: (dlgObj && Array.isArray(dlgObj.idle)) ? dlgObj.idle : ((parsedJson && Array.isArray(parsedJson.idleLines)) ? parsedJson.idleLines : []),
      bundleSourceName: (parsedJson && parsedJson.bundleSourceName) || '',
      palette: customPalette,
      pixelFrames: customFrames,
      spriteDataUrls: spriteUrls,
    };
  }

  function recordClimateValueActionSafe(actionKind, extra = {}) {
    const ds = getDS();
    const st = getState();
    let coreResult = null;
    if (ds && typeof ds.recordClimateValueAction === 'function') {
      try {
        coreResult = ds.recordClimateValueAction(actionKind, extra);
      } catch (_) {
        coreResult = null;
      }
      if (coreResult) return coreResult;
    }
    runtime.fallbackClimateActions = Math.max(0, Math.floor(runtime.fallbackClimateActions || 0)) + 1;
    if (ds && st && typeof ds.batch === 'function') {
      ds.batch(s => {
        if (!s.climateActionStats || typeof s.climateActionStats !== 'object') {
          s.climateActionStats = { total: 0, treeFeedback: 0, aiShare: 0, aiReuse: 0 };
        }
        const prevTotal = Math.max(0, Math.floor(Number(s.climateActionStats.total ?? s.climateActionStats.count) || 0));
        s.climateActionStats.total = prevTotal + 1;
        if (actionKind === 'ai_share') {
          s.climateActionStats.aiShare = Math.max(0, Math.floor(Number(s.climateActionStats.aiShare) || 0)) + 1;
        } else if (actionKind === 'ai_reuse') {
          s.climateActionStats.aiReuse = Math.max(0, Math.floor(Number(s.climateActionStats.aiReuse) || 0)) + 1;
        } else {
          s.climateActionStats.treeFeedback = Math.max(0, Math.floor(Number(s.climateActionStats.treeFeedback) || 0)) + 1;
        }
      });
    }
    if (ds && typeof ds.emit === 'function') {
      ds.emit('climate:actionRecorded', { kind: actionKind, extra });
    }
    return { ok: true, kind: actionKind };
  }

  function isAiWorkflowReused(workflowId) {
    const wid = String(workflowId || '').trim();
    if (!wid) return false;
    if (runtime.reusedAiWorkflowIds.has(wid)) return true;
    const st = getState();
    const raw = st && st.reusedAiWorkflowIds;
    if (Array.isArray(raw) && raw.includes(wid)) return true;
    if (raw && typeof raw === 'object' && !Array.isArray(raw) && raw[wid]) return true;
    return false;
  }

  function normalizeAiWorkflowRecord(item, index = 0) {
    if (!item || typeof item !== 'object') return null;
    const id = String(item.id || `aw_item_${index}`).trim();
    const roleMeta = getPizzaRoleMeta(item.role || item.roleId || item.roleShort || item.pizzaRole || item.roleTag);
    const title = humanize(item.title || item.name || 'AI 实战提效秘籍');
    const body = humanize(item.body || item.prompt || item.template || item.desc || title);
    const desc = humanize(item.desc || item.summary || body);
    const deptName = humanize(item.deptName || item.dept || item.department || '本部门基地');
    const author = humanize(item.author || item.uploader || item.creator || '基地伙伴');
    const kind = humanize(item.kind || item.type || 'AI Workflow');
    const baseReuses = Math.max(1, Math.floor(Number(item.reuses ?? item.uses ?? item.reuseCount ?? 12)));
    const reused = Boolean(item.reusedByMe || isAiWorkflowReused(id));
    const bundleFiles = Array.isArray(item.bundleFiles) ? item.bundleFiles.slice(0, 6) : undefined;
    if (bundleFiles && bundleFiles.length > 0) {
      cacheBundleFilesSafe(id, bundleFiles);
    }
    return {
      id,
      role: roleMeta.id,
      roleBadge: roleMeta.badge,
      roleTagCls: roleMeta.tagCls,
      kind,
      deptName,
      author,
      title,
      desc,
      body,
      ...(bundleFiles ? { bundleFiles } : {}),
      reuses: baseReuses + (reused && !item.reusedByMe ? 1 : 0),
      mine: Boolean(item.mine || item.isMine),
      reused,
    };
  }

  function getAiWorkflowItems(roleFilter = null) {
    const ds = getDS();
    const st = getState();
    const sharedRaw = st && Array.isArray(st.sharedAiWorkflows) ? st.sharedAiWorkflows : [];
    let catalogRaw = [];
    if (ds && Array.isArray(ds.AI_WORKFLOW_ITEMS) && ds.AI_WORKFLOW_ITEMS.length > 0) {
      catalogRaw = ds.AI_WORKFLOW_ITEMS;
    } else if (ds && ds.AI_WORKFLOW_ITEMS && typeof ds.AI_WORKFLOW_ITEMS === 'object') {
      const vals = Object.values(ds.AI_WORKFLOW_ITEMS);
      if (vals.length > 0) catalogRaw = vals;
    }
    if (catalogRaw.length === 0) {
      catalogRaw = FALLBACK_AI_WORKFLOW_ITEMS;
    }

    const byId = new Map();
    sharedRaw.forEach((raw, idx) => {
      const norm = normalizeAiWorkflowRecord(raw, idx);
      if (norm && !byId.has(norm.id)) byId.set(norm.id, norm);
    });
    catalogRaw.forEach((raw, idx) => {
      const norm = normalizeAiWorkflowRecord(raw, idx + 100);
      if (norm && !byId.has(norm.id)) byId.set(norm.id, norm);
    });

    const all = Array.from(byId.values());
    const rf = roleFilter || runtime.merchantRoleFilter || 'all';
    if (!rf || rf === 'all') return all;
    const normRole = normalizePizzaRole(rf);
    return all.filter(w => w.role === normRole);
  }

  function uploadMerchantAiWorkflow(optsOrTitle, maybeRole, maybeBody) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return attachSafeStringify({ ok: false, reason: 'no_state', message: '状态未就绪' });

    let rawTitle = '';
    let rawRole = '';
    let rawBody = '';
    let rawKind = '实用工具包';
    let optFileMeta = null;
    let skipAutoPlant = false;

    if (optsOrTitle && typeof optsOrTitle === 'object') {
      rawTitle = optsOrTitle.title ?? optsOrTitle.name ?? '';
      rawRole = optsOrTitle.role ?? runtime.aiUploadDraft.role ?? st.myRole ?? 'ProdBuilder';
      rawBody = optsOrTitle.body ?? optsOrTitle.prompt ?? optsOrTitle.desc ?? '';
      rawKind = optsOrTitle.kind ?? '实用工具包';
      optFileMeta = optsOrTitle.fileMeta || null;
      skipAutoPlant = Boolean(optsOrTitle.skipAutoPlant);
    } else {
      rawTitle = optsOrTitle ?? runtime.aiUploadDraft.title ?? '';
      rawRole = maybeRole ?? runtime.aiUploadDraft.role ?? st.myRole ?? 'ProdBuilder';
      rawBody = maybeBody ?? runtime.aiUploadDraft.body ?? '';
    }

    const cleanTitle = String(rawTitle || '').trim().slice(0, 96);
    if (!cleanTitle) {
      playSfx('error');
      const warnMsg = '⚠️ 请先输入一句话你的实用作品标题，或拖入本地文件后再上传！';
      runtime.lastBazaarNotice = warnMsg;
      pushLog(warnMsg);
      pruneAndRefreshContainers('bazaar');
      return attachSafeStringify({ ok: false, reason: 'empty_title', summary: warnMsg, message: warnMsg });
    }

    const roleMeta = getPizzaRoleMeta(rawRole);
    const cleanBody = String(rawBody || '').trim().slice(0, 420)
      || `【${formatCompactRoleTag(roleMeta.id)} 实用工具包】${cleanTitle}\n1. 写清输入内容与期望结果；\n2. 遇到没把握或超时情况自动切稳妥提示；\n3. 输出好懂可直接打勾的清单。`;
    const localSens = checkClientSensitiveSkillText(`${cleanTitle}\n${cleanBody}`);
    if (localSens.blocked) {
      playSfx('error');
      runtime.uploadDrawerOpen = true;
      runtime.uploadBlockAlert = localSens.message;
      runtime.lastBazaarNotice = localSens.message;
      pushLog(localSens.message);
      pruneAndRefreshContainers('bazaar', { force: true });
      return attachSafeStringify({ ok: false, blocked: true, error: localSens.error, reason: localSens.error, summary: localSens.message, message: localSens.message });
    }
    if (global.DioramaAI && typeof global.DioramaAI.verifySkillUploadOriginalitySync === 'function') {
      try {
        const syncOrig = global.DioramaAI.verifySkillUploadOriginalitySync(
          { title: cleanTitle, body: cleanBody, category: roleToTrackCategory(roleMeta.id), fileMeta: optFileMeta },
          collectAllCrossDeptReferenceSkills()
        );
        if (syncOrig && (syncOrig.allowed === false || syncOrig.duplicate === true)) {
          const dupMsg = String(syncOrig.reason || '🛡️ 防刷分拦截：检测到重复或搬运的 Skill，已拦截上传（+0✨）！');
          playSfx('error');
          runtime.uploadDrawerOpen = true;
          runtime.uploadBlockAlert = dupMsg;
          runtime.lastBazaarNotice = dupMsg;
          pushLog(dupMsg);
          pruneAndRefreshContainers('bazaar', { force: true });
          return attachSafeStringify({ ok: false, blocked: true, duplicate: true, pointsGained: 0, error: 'duplicate_skill_blocked', summary: dupMsg, message: dupMsg });
        }
      } catch (_) {}
    }
    const bundleFiles = (optFileMeta && Array.isArray(optFileMeta.unpackedFiles) && optFileMeta.unpackedFiles.length > 0)
      ? optFileMeta.unpackedFiles.slice(0, 6).map(f => ({ path: String(f.path || 'SKILL.md').slice(0, 96), text: String(f.text || '').slice(0, 8192) }))
      : undefined;
    if (bundleFiles) {
      cacheBundleFilesSafe(cleanTitle, bundleFiles);
    }

    if (!skipAutoPlant) {
      plantSkillIntoEmptyPad({
        title: cleanTitle,
        fileName: (optFileMeta && optFileMeta.name) || `${cleanTitle}.zip`,
        role: roleMeta.id,
        score: 76,
        downloadContent: cleanBody,
        bundleFiles,
        fileMeta: optFileMeta,
      });
    }

    postShareWorkToServer({
      deptId: 'dept_agent',
      deptName: '新加坡智能体组',
      category: roleToTrackCategory(roleMeta.id),
      role: roleMeta.id,
      authorName: stripPhoneNumbers(st.displayName || st.anonName || st.anonId || '绿洲伙伴', '绿洲伙伴'),
      title: cleanTitle,
      summary: cleanBody.slice(0, 220),
      body: cleanBody,
      fileName: (optFileMeta && optFileMeta.name) || `${sanitizeZipBaseName(cleanTitle)}.zip`,
      bundleFiles,
    });

    if (typeof ds.uploadAiWorkflow === 'function') {
      let coreRes = null;
      try {
        coreRes = ds.uploadAiWorkflow({
          title: cleanTitle,
          role: roleMeta.id,
          body: cleanBody,
          desc: cleanBody,
          kind: rawKind,
          ...(bundleFiles ? { bundleFiles } : {}),
        });
      } catch (_) {
        coreRes = null;
      }
      if (coreRes && typeof coreRes === 'object') {
        if (coreRes.item && coreRes.item.id && bundleFiles) {
          cacheBundleFilesSafe(coreRes.item.id, bundleFiles);
        }
        runtime.aiUploadDraft.title = '';
        runtime.aiUploadDraft.body = '';
        if (coreRes.ok !== false) {
          playSfx('reward');
          spawnFloat(0.50, 0.45, '📤 上传作品 +35✨ · 已种进田地!', '#fde047');
        } else {
          playSfx('error');
        }
        const msg = sanitizeVisibleBadgeText(coreRes.message || `📤 已将《${cleanTitle}》上传至全司共享池并种进东门田地！获得 +35✨ 星光！`);
        runtime.lastBazaarNotice = msg;
        pushLog(msg);
        pruneAndRefreshContainers('bazaar');
        pruneAndRefreshContainers('store');
        return attachSafeStringify(Object.assign({ ok: coreRes.ok !== false }, coreRes, { summary: msg, message: msg }));
      }
    }

    const todayYmd = nowSgtYmdStr();
    const usedToday = (st.dailyAiUploadDate === todayYmd)
      ? Math.max(0, Math.floor(Number(st.dailyAiUploadCount) || 0))
      : (runtime.dailyAiUploadDate === todayYmd ? runtime.dailyAiUploadCount : 0);
    const canReward = usedToday < 2;
    const newItem = {
      id: 'aw_my_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      role: roleMeta.id,
      kind: rawKind,
      deptName: '本部门基地',
      author: `我（${st.anonId || '工位D-08'}）`,
      title: cleanTitle,
      desc: cleanBody,
      body: cleanBody,
      ...(bundleFiles ? { bundleFiles } : {}),
      reuses: 1,
      mine: true,
    };
    if (bundleFiles) {
      cacheBundleFilesSafe(newItem.id, bundleFiles);
    }

    runtime.dailyAiUploadDate = todayYmd;
    runtime.dailyAiUploadCount = usedToday + 1;
    runtime.aiUploadDraft.title = '';
    runtime.aiUploadDraft.body = '';

    ds.batch(s => {
      if (!Array.isArray(s.sharedAiWorkflows)) s.sharedAiWorkflows = [];
      s.sharedAiWorkflows.unshift(newItem);
      if (s.sharedAiWorkflows.length > 600) s.sharedAiWorkflows.length = 600;
      s.dailyAiUploadDate = todayYmd;
      s.dailyAiUploadCount = usedToday + 1;
      if (!s.factors || typeof s.factors !== 'object') s.factors = {};
      s.factors.crossFlow = Math.min(100, (s.factors.crossFlow || 72) + 5);
    });

    let gainedPts = 0;
    if (canReward) {
      gainedPts = 35;
      ds.addPoints(35, 'ai_workflow_upload');
      recordClimateValueActionSafe('ai_share', { id: newItem.id, role: roleMeta.id, title: cleanTitle });
      playSfx('reward');
      spawnFloat(0.50, 0.45, '📤 原创上传 +35✨!', '#fde047');
    } else {
      playSfx('choice');
    }
    markDaily('workshop_or_social');

    const totalActions = getClimateActionCount();
    const okMsg = canReward
      ? `📤 上架成功！原创 Skill《${cleanTitle}》已同步到货架（待同事试用后人工打分），奖励 +35✨（本周限奖 2 次）！`
      : `📤 作品《${cleanTitle}》已上架到货架！（本周上传星光奖励已满 2/2 次）`;
    runtime.lastBazaarNotice = okMsg;
    pushLog(okMsg);
    if (typeof ds.emit === 'function') {
      ds.emit('ai:workflowUploaded', { item: newItem, pointsGained: gainedPts, validActionCounted: canReward });
    }
    pruneAndRefreshContainers('bazaar');
    pruneAndRefreshContainers('store');
    return attachSafeStringify({
      ok: true,
      item: newItem,
      pointsGained: gainedPts,
      validActionCounted: canReward,
      totalActions,
      summary: okMsg,
      message: okMsg,
    });
  }

  function reuseMerchantAiWorkflow(workflowId) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return attachSafeStringify({ ok: false, reason: 'no_state', message: '状态未就绪' });

    const wid = String(workflowId || '').trim();
    const allItems = getAiWorkflowItems('all');
    const shelfItems = getShelfWorks('all', '');
    const target = shelfItems.find(x => x.id === wid || x.workId === wid) || allItems.find(x => x.id === wid) || shelfItems[0] || allItems[0];
    if (!target) {
      return attachSafeStringify({ ok: false, reason: 'not_found', message: '未找到该作品包哦' });
    }

    safeCopy(target.body || target.summary || target.desc || target.title);
    postDownloadWorkToServer(target.workId || target.id, target.title, target.category || roleToTrackCategory(target.role));
    const dlRes = downloadSkillZipBundle(target);
    const dlFileLabel = (dlRes && dlRes.fileName) || `${sanitizeZipBaseName(target.title)}_skill_pack.zip`;

    if (typeof ds.reuseAiWorkflow === 'function') {
      let coreRes = null;
      try {
        coreRes = ds.reuseAiWorkflow(target.id);
      } catch (_) {
        coreRes = null;
      }
      if (coreRes && typeof coreRes === 'object') {
        runtime.reusedAiWorkflowIds.add(target.id);
        playSfx('click');
        const msg = `📥 已下载《${dlFileLabel}》！（试用后欢迎给它打个同事评分，每日首次打分领 +8✨）`;
        runtime.lastBazaarNotice = msg;
        pushLog(msg);
        pruneAndRefreshContainers('bazaar');
        pruneAndRefreshContainers('store');
        return attachSafeStringify(Object.assign({ ok: coreRes.ok !== false, downloadedZip: dlFileLabel }, coreRes, { pointsGained: 0, summary: msg, message: msg }));
      }
    }

    const firstTime = !isAiWorkflowReused(target.id);
    const todayYmd = nowSgtYmdStr();
    const usedToday = (st.dailyAiReuseDate === todayYmd)
      ? Math.max(0, Math.floor(Number(st.dailyAiReuseCount) || 0))
      : (runtime.dailyAiReuseDate === todayYmd ? runtime.dailyAiReuseCount : 0);
    const canReward = firstTime && usedToday < 4;

    runtime.reusedAiWorkflowIds.add(target.id);
    if (canReward) {
      runtime.dailyAiReuseDate = todayYmd;
      runtime.dailyAiReuseCount = usedToday + 1;
    }

    const savedPromptId = `p_aw_${target.id}`;
    ds.batch(s => {
      if (!s.reusedAiWorkflowIds || typeof s.reusedAiWorkflowIds !== 'object' || Array.isArray(s.reusedAiWorkflowIds)) {
        const mapObj = {};
        if (Array.isArray(s.reusedAiWorkflowIds)) {
          s.reusedAiWorkflowIds.forEach(k => { if (k) mapObj[k] = true; });
        }
        s.reusedAiWorkflowIds = mapObj;
      }
      s.reusedAiWorkflowIds[target.id] = true;
      if (canReward) {
        s.dailyAiReuseDate = todayYmd;
        s.dailyAiReuseCount = usedToday + 1;
      }
      if (Array.isArray(s.sharedAiWorkflows)) {
        const hit = s.sharedAiWorkflows.find(w => w && w.id === target.id);
        if (hit && firstTime) hit.reuses = Math.max(1, Number(hit.reuses || 1)) + 1;
      }
      if (!Array.isArray(s.prompts)) s.prompts = [];
      if (!s.prompts.some(p => p && p.id === savedPromptId)) {
        s.prompts.unshift({
          id: savedPromptId,
          role: target.role,
          title: `【${target.deptName}·${target.role}】${target.title}`,
          body: target.body,
          uses: 1,
          starred: true,
          author: target.author,
        });
        if (s.prompts.length > 48) s.prompts.length = 48;
      }
      if (!Array.isArray(s.starredPromptIds)) s.starredPromptIds = [];
      if (!s.starredPromptIds.includes(savedPromptId)) {
        s.starredPromptIds.unshift(savedPromptId);
        if (s.starredPromptIds.length > 48) s.starredPromptIds.length = 48;
      }
      if (firstTime) {
        if (!s.factors || typeof s.factors !== 'object') s.factors = {};
        s.factors.crossFlow = Math.min(100, (s.factors.crossFlow || 72) + 4);
      }
    });

    const gainedPts = 0;
    if (firstTime) {
      recordClimateValueActionSafe('ai_reuse', { id: target.id, role: target.role, title: target.title });
    }
    playSfx('click');
    markDaily('workshop_or_social');

    const totalActions = getClimateActionCount();
    const msg = `📥 已下载《${dlFileLabel}》！（实际试用后点卡片「⭐ 同事打分」可领 +8✨，每日限 1 次）`;
    runtime.lastBazaarNotice = msg;
    pushLog(msg);
    if (typeof ds.emit === 'function') {
      ds.emit('ai:workflowReused', { workflowId: target.id, downloadedZip: dlFileLabel, pointsGained: gainedPts, validActionCounted: canReward });
    }
    pruneAndRefreshContainers('bazaar');
    pruneAndRefreshContainers('store');
    return attachSafeStringify({
      ok: true,
      workflowId: target.id,
      downloadedZip: dlFileLabel,
      pointsGained: gainedPts,
      validActionCounted: canReward,
      totalActions,
      summary: msg,
      message: msg,
    });
  }

  // --------------------------------------------------------------------------
  // 4B. REAL AI BADGE APPRAISAL, SKILL PACKAGE UPLOAD, GALLERY AUCTION & DIY AI PET
  // --------------------------------------------------------------------------
  function isGalleryExhibitReused(exhibitId) {
    const eid = String(exhibitId || '').trim();
    if (!eid) return false;
    if (runtime.reusedGalleryIds.has(eid)) return true;
    const st = getState();
    const raw = st && (st.reusedGalleryExhibitIds || st.reusedGalleryIds);
    if (Array.isArray(raw) && raw.includes(eid)) return true;
    if (raw && typeof raw === 'object' && !Array.isArray(raw) && raw[eid]) return true;
    return false;
  }

  function normalizeGalleryExhibit(raw, idx = 0) {
    if (!raw || typeof raw !== 'object') return null;
    const id = String(raw.id || `gal_ex_${idx}`).trim();
    const roleMeta = getPizzaRoleMeta(raw.roleId || raw.role || raw.pizzaRole || raw.roleShort || 'Architect');
    const compactRoleTag = formatCompactRoleTag(roleMeta.id);
    const title = humanize(raw.title || raw.name || '殿堂典藏 AI 组织资产');
    const deptName = humanize(raw.deptName || raw.dept || raw.department || 'GPD 跨产品 Pizza 小队');
    const author = stripPhoneNumbers(humanize(raw.author || raw.creator || raw.anonId || '工位伙伴'), '工位伙伴');
    const auctionPrice = Math.max(140, Math.floor(Number(raw.auctionPrice ?? raw.price ?? raw.soldPrice ?? raw.bidPrice ?? 220) || 220));
    const soldBadge = String(raw.soldBadge || '👑 殿堂典藏 · 已售');
    const errorFlowHighlight = humanize(
      raw.errorFlowHighlight ||
      raw.errorFlow ||
      raw.guardrail ||
      raw.guardrailNote ||
      raw.reuseHighlight ||
      raw.highlight ||
      raw.summary ||
      raw.desc ||
      '自带异常防踩坑检查表与安全兜底说明，别的组下载即可直接复用'
    );
    const desc = humanize(raw.desc || raw.content || raw.summary || errorFlowHighlight);
    const template = humanize(raw.template || raw.prompt || raw.body || raw.content || raw.desc || title);
    const baseReuses = Math.max(1, Math.floor(Number(raw.reuses ?? raw.reuseCount ?? raw.uses ?? (42 + idx * 7)) || 42));
    const reused = Boolean(raw.reused || raw.reusedByMe || isGalleryExhibitReused(id));
    const bundleFiles = Array.isArray(raw.bundleFiles) ? raw.bundleFiles.slice(0, 6) : undefined;
    if (bundleFiles && bundleFiles.length > 0) {
      cacheBundleFilesSafe(id, bundleFiles);
    }
    const agentRating = computeAgentStarRating(Object.assign({}, raw, { id, title, desc, template, errorFlowHighlight }));
    return {
      id,
      role: roleMeta.id,
      category: roleToTrackCategory(roleMeta.id),
      roleBadge: roleMeta.badge,
      compactRoleTag,
      roleTagCls: roleMeta.tagCls,
      deptName: stripPhoneNumbers(deptName, 'GPD 跨产品小队'),
      author,
      title: stripPhoneNumbers(title, '殿堂典藏 AI 组织资产'),
      auctionPrice,
      soldBadge,
      errorFlowHighlight,
      desc,
      template,
      agentStars: agentRating.stars,
      starIcons: agentRating.starIcons,
      aiExtractScore: agentRating.aiExtractScore,
      rubricTag: agentRating.rubricTag,
      ...(bundleFiles ? { bundleFiles } : {}),
      reuses: baseReuses + (reused && !raw.reused && !raw.reusedByMe ? 1 : 0),
      reused,
      mine: Boolean(raw.mine || raw.isMine),
    };
  }

  function getGalleryExhibitsList(roleFilter = null) {
    const ds = getDS();
    const st = getState();
    const coreRaw = (ds && typeof ds.getGalleryExhibits === 'function')
      ? ds.getGalleryExhibits()
      : [];
    const stateRaw = (!Array.isArray(coreRaw) || coreRaw.length === 0) && st && Array.isArray(st.galleryExhibits)
      ? st.galleryExhibits
      : [];

    const byId = new Map();
    // Always merge user's local exhibits first so newly accepted uploads appear at #1 Top-Left!
    runtime.localGalleryExhibits.forEach((raw, idx) => {
      const norm = normalizeGalleryExhibit(raw, idx);
      if (norm && !byId.has(norm.id)) byId.set(norm.id, norm);
    });
    if (Array.isArray(coreRaw) && coreRaw.length > 0) {
      coreRaw.forEach((raw, idx) => {
        if (raw && raw.isOpenSlot) return;
        const norm = normalizeGalleryExhibit(raw, idx + 10);
        if (norm && !byId.has(norm.id)) byId.set(norm.id, norm);
      });
    } else {
      stateRaw.forEach((raw, idx) => {
        if (raw && raw.isOpenSlot) return;
        const norm = normalizeGalleryExhibit(raw, idx + 20);
        if (norm && !byId.has(norm.id)) byId.set(norm.id, norm);
      });
      FALLBACK_GALLERY_EXHIBITS.forEach((raw, idx) => {
        const norm = normalizeGalleryExhibit(raw, idx + 50);
        if (norm && !byId.has(norm.id)) byId.set(norm.id, norm);
      });
    }

    // Sort by Agent Star Standard (`agentStars` & `aiExtractScore` — NOT raw download count!)
    const all = Array.from(byId.values()).sort((a, b) =>
      ((b.mine ? 1 : 0) - (a.mine ? 1 : 0)) ||
      ((b.agentStars || 0) - (a.agentStars || 0)) ||
      ((b.aiExtractScore || 0) - (a.aiExtractScore || 0))
    );
    const rf = roleFilter || runtime.galleryRoleFilter || 'all';
    if (!rf || rf === 'all') return all;
    const normRole = normalizePizzaRole(rf);
    return all.filter(item => item.role === normRole);
  }

  function recordGalleryAppraisalSafe(submission, galVerdict) {
    const ds = getDS();
    const st = getState();
    if (ds && typeof ds.recordGalleryAppraisal === 'function') {
      try {
        return ds.recordGalleryAppraisal(submission, galVerdict);
      } catch (_) {}
    }

    // Resilient fallback if ds.recordGalleryAppraisal is absent
    const accepted = Boolean(galVerdict && galVerdict.accepted);
    const price = accepted ? Math.max(140, Math.floor(Number(galVerdict.auctionPrice) || 180)) : 0;
    const consolation = !accepted ? Math.max(0, Math.floor(Number(galVerdict && galVerdict.consolationPts) || 15)) : 0;
    const roleMeta = getPizzaRoleMeta(submission && (submission.roleId || submission.role));
    const cleanTitle = String((submission && submission.title) || 'AI 实战组织资产').trim().slice(0, 110);
    const cleanDesc = String((submission && (submission.desc || submission.content)) || cleanTitle).trim().slice(0, 480);

    if (accepted) {
      const exItem = {
        id: 'gal_my_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 999),
        role: roleMeta.id,
        roleId: toCoreRoleId(roleMeta.id),
        deptName: '本部门 Pizza 小队',
        author: `我（${(st && st.anonId) || '工位D-08'}）`,
        title: cleanTitle,
        auctionPrice: price,
        soldBadge: '👑 殿堂典藏 · 已售',
        errorFlowHighlight: cleanDesc.slice(0, 140),
        desc: cleanDesc,
        template: cleanDesc,
        reuses: 1,
        mine: true,
      };
      runtime.localGalleryExhibits.unshift(exItem);
      if (runtime.localGalleryExhibits.length > 24) runtime.localGalleryExhibits.length = 24;
      if (ds && st && typeof ds.batch === 'function') {
        ds.batch(s => {
          if (!Array.isArray(s.galleryExhibits)) s.galleryExhibits = [];
          s.galleryExhibits.unshift(exItem);
          if (s.galleryExhibits.length > 24) s.galleryExhibits.length = 24;
        });
      }
      recordClimateValueActionSafe('ai_share', { source: 'gallery_auction', title: cleanTitle });
    }

    return { ok: true, accepted, auctionPrice: 0, consolationPts: 0 };
  }

  function reuseGalleryExhibitAction(exhibitId) {
    const ds = getDS();
    const st = getState();
    const eid = String(exhibitId || '').trim();
    const allExhibits = getGalleryExhibitsList('all');
    const target = allExhibits.find(x => x.id === eid) || allExhibits[0];
    if (!target) {
      return attachSafeStringify({ ok: false, reason: 'not_found', message: '未找到该展品哦' });
    }

    safeCopy(target.template || target.desc || target.title);
    recordSkillDownloadFingerprintSafe(target);
    const dlRes = triggerLocalSkillBundleDownload(target);
    const dlFileLabel = (dlRes && dlRes.fileName) || `${sanitizeZipBaseName(target.title)}_skill_pack.zip`;

    runtime.reusedGalleryIds.add(target.id);
    if (ds && st && typeof ds.batch === 'function') {
      ds.batch(s => {
        if (!Array.isArray(s.reusedGalleryExhibitIds)) s.reusedGalleryExhibitIds = [];
        if (!s.reusedGalleryExhibitIds.includes(target.id)) {
          s.reusedGalleryExhibitIds.push(target.id);
          if (s.reusedGalleryExhibitIds.length > 100) s.reusedGalleryExhibitIds.shift();
        }
      });
    }

    const gainedPts = 0;
    playSfx('click');
    markDaily('workshop_or_social');

    const msg = `📥 已下载《${dlFileLabel}》！（试用后欢迎给它打个同事评分，每日首次打分领 +8✨）`;
    runtime.lastGalleryNotice = msg;
    pushLog(msg);
    pruneAndRefreshContainers('gallery', { force: true });
    pruneAndRefreshContainers('store');
    return attachSafeStringify({
      ok: true,
      exhibitId: target.id,
      downloadedZip: dlFileLabel,
      pointsGained: gainedPts,
      summary: msg,
      message: msg,
    });
  }

  async function submitGalleryAuction(opts = {}) {
    const st = getState();
    const fileMeta = opts.fileMeta !== undefined ? opts.fileMeta : runtime.galleryDraft.fileMeta;
    const rawTitle = opts.title !== undefined
      ? opts.title
      : (runtime.galleryDraft.title || (fileMeta ? `【${fileMeta.kindLabel || '实用工具包'}】${fileMeta.name}` : ''));
    const rawContent = opts.content !== undefined
      ? opts.content
      : (runtime.galleryDraft.content || (fileMeta && fileMeta.snippet ? fileMeta.snippet : ''));
    const rawRole = opts.role || opts.roleId || runtime.galleryDraft.role || (st && (st.pizzaRole || st.myRole)) || 'Architect';

    const cleanTitle = String(rawTitle || '').trim().slice(0, 120);
    const cleanContent = String(rawContent || '').trim().slice(0, 800);
    if (!cleanTitle) {
      playSfx('error');
      const warn = '⚠️ 请先填写参拍作品标题、拖入本地工具包，或点上方快速试投按钮体验！';
      runtime.lastGalleryNotice = warn;
      pushLog(warn);
      pruneAndRefreshContainers('gallery', { force: true });
      return attachSafeStringify({ ok: false, reason: 'empty_title', message: warn });
    }

    const roleMeta = getPizzaRoleMeta(rawRole);
    const origUpCheck = await verifyOriginalSkillBeforeUpload({
      title: cleanTitle,
      body: (fileMeta && fileMeta.rawFullText) || cleanContent || cleanTitle,
      summary: cleanContent,
      category: roleToTrackCategory(roleMeta.id),
    });
    if (origUpCheck && origUpCheck.blocked) {
      playSfx('error');
      runtime.uploadDrawerOpen = true;
      runtime.uploadBlockAlert = origUpCheck.message;
      runtime.lastBazaarNotice = origUpCheck.message;
      pushLog(origUpCheck.message);
      pruneAndRefreshContainers('bazaar', { force: true });
      return attachSafeStringify({
        ok: false,
        blocked: true,
        duplicate: true,
        pointsGained: 0,
        error: origUpCheck.error || 'duplicate_skill_blocked',
        reason: origUpCheck.error || 'duplicate_skill_blocked',
        summary: origUpCheck.message,
        message: origUpCheck.message,
      });
    }

    const gatewayRoleId = toGatewayRoleId(roleMeta.id);
    const coreRoleId = toCoreRoleId(roleMeta.id);
    const bundleFiles = (fileMeta && Array.isArray(fileMeta.unpackedFiles) && fileMeta.unpackedFiles.length > 0)
      ? fileMeta.unpackedFiles.slice(0, 6).map(f => ({ path: String(f.path || 'SKILL.md').slice(0, 96), text: String(f.text || '').slice(0, 8192) }))
      : undefined;
    if (bundleFiles) {
      cacheBundleFilesSafe(cleanTitle, bundleFiles);
    }

    runtime.galleryLoading = true;
    runtime.lastGalleryNotice = '';
    pruneAndRefreshContainers('gallery', { force: true });

    let galVerdict = null;
    let plantedRes = null;
    try {
      galVerdict = await safeCurateGallerySubmission({
        roleId: gatewayRoleId,
        title: cleanTitle,
        content: cleanContent,
        fileMeta: fileMeta || null,
      });
      const recGal = recordGalleryAppraisalSafe(
        { roleId: coreRoleId, title: cleanTitle, desc: cleanContent, template: cleanContent, ...(bundleFiles ? { bundleFiles } : {}), fileMeta: fileMeta || null },
        galVerdict
      );
      if (recGal && recGal.exhibit && recGal.exhibit.id && bundleFiles) {
        cacheBundleFilesSafe(recGal.exhibit.id, bundleFiles);
      }
      if (fileMeta || (galVerdict && galVerdict.accepted)) {
        plantedRes = plantSkillIntoEmptyPad({
          title: cleanTitle,
          fileName: (fileMeta && fileMeta.name) || `${cleanTitle}.zip`,
          role: roleMeta.id,
          score: (galVerdict && galVerdict.qualityScore) || 78,
          downloadContent: (fileMeta && fileMeta.rawFullText) || cleanContent || cleanTitle,
          bundleFiles,
          fileMeta: fileMeta || null,
        });
      }
    } finally {
      runtime.galleryLoading = false;
    }

    runtime.lastGalleryVerdict = {
      title: cleanTitle,
      roleBadge: formatCompactRoleTag(roleMeta.id),
      verdict: galVerdict,
      plantedPlot: plantedRes && plantedRes.ok ? plantedRes : null,
      fileMeta: fileMeta || null,
      iAgentSynced: true,
      ts: nowSgtTimeStr(),
    };
    markDaily('workshop_or_social');

    if (galVerdict && galVerdict.accepted) {
      runtime.galleryDraft.title = '';
      runtime.galleryDraft.content = '';
      runtime.galleryDraft.fileMeta = null;
      playSfx('success');
      spawnFloat(0.50, 0.42, `👑 殿堂典藏·已售 +${galVerdict.auctionPrice}✨!`, '#fde047');
    } else {
      playSfx('choice');
      spawnFloat(0.50, 0.44, '🦊 80%严选审阅反馈', '#c4b5fd');
    }

    const plantTail = plantedRes && plantedRes.ok ? `（已同步种进东门 ${plantedRes.padIdx + 1} 号空田地产建材）` : '';
    const summaryMsg = galVerdict && galVerdict.accepted
      ? `👑 敲槌成交！《${cleanTitle}》入选 Top 20% 殿堂典藏，以 ${galVerdict.auctionPrice}✨ 拍出并挂上「已售」金章${plantTail}！`
      : `🦊 银狐鉴赏官维克多审阅完成（80% 严选线）：${galVerdict ? sanitizeVisibleBadgeText(galVerdict.curatorVerdict) : ''}${plantTail}`;
    runtime.lastGalleryNotice = summaryMsg;
    pushLog(summaryMsg);
    pruneAndRefreshContainers('gallery', { force: true });
    pruneAndRefreshContainers('store');
    return attachSafeStringify({
      ok: true,
      accepted: Boolean(galVerdict && galVerdict.accepted),
      verdict: galVerdict,
      plantedPlot: plantedRes && plantedRes.ok ? plantedRes : null,
      fileMeta: fileMeta || null,
      iAgentSynced: true,
      summary: summaryMsg,
      message: summaryMsg,
    });
  }

  async function submitMerchantAiAppraisal(opts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return attachSafeStringify({ ok: false, reason: 'no_state', message: '状态未就绪' });

    const fileMeta = opts.fileMeta !== undefined ? opts.fileMeta : runtime.aiUploadDraft.fileMeta;
    const rawTitle = opts.title !== undefined
      ? opts.title
      : (runtime.aiUploadDraft.title || (fileMeta ? `【${fileMeta.kindLabel || '实用工具包'}】${fileMeta.name}` : ''));
    const rawContent = opts.content !== undefined
      ? opts.content
      : (opts.body !== undefined
          ? opts.body
          : (runtime.aiUploadDraft.body || (fileMeta && fileMeta.snippet ? fileMeta.snippet : '')));
    const rawRole = opts.role || opts.roleId || runtime.aiUploadDraft.role || st.pizzaRole || st.myRole || 'ProdBuilder';

    const cleanTitle = String(rawTitle || '').trim().slice(0, 120);
    if (!cleanTitle) {
      playSfx('error');
      const warnMsg = '⚠️ 请先填写你的实用方法标题、拖入本地文件，或点「✨ 填示范」一键体验！';
      runtime.lastBazaarNotice = warnMsg;
      pushLog(warnMsg);
      pruneAndRefreshContainers('bazaar', { force: true });
      return attachSafeStringify({ ok: false, reason: 'empty_title', summary: warnMsg, message: warnMsg });
    }

    const roleMeta = getPizzaRoleMeta(rawRole);
    const cleanContent = String(rawContent || '').trim().slice(0, 800);
    const fullCheckText = [cleanTitle, cleanContent, fileMeta?.rawFullText || '', fileMeta?.archiveDigest || ''].join('\n');
    const preCheck = checkClientSensitiveSkillText(fullCheckText);
    if (preCheck.blocked) {
      playSfx('error');
      runtime.uploadDrawerOpen = true;
      runtime.uploadBlockAlert = preCheck.message;
      runtime.lastBazaarNotice = preCheck.message;
      pushLog(preCheck.message);
      pruneAndRefreshContainers('bazaar', { force: true });
      return attachSafeStringify({ ok: false, blocked: true, error: preCheck.error, reason: preCheck.error, summary: preCheck.message, message: preCheck.message });
    }

    const origUpCheck = await verifyOriginalSkillBeforeUpload({
      title: cleanTitle,
      body: (fileMeta && fileMeta.rawFullText) || cleanContent || cleanTitle,
      summary: cleanContent,
      category: roleToTrackCategory(roleMeta.id),
    });
    if (origUpCheck && origUpCheck.blocked) {
      playSfx('error');
      runtime.uploadDrawerOpen = true;
      runtime.uploadBlockAlert = origUpCheck.message;
      runtime.lastBazaarNotice = origUpCheck.message;
      pushLog(origUpCheck.message);
      pruneAndRefreshContainers('bazaar', { force: true });
      return attachSafeStringify({
        ok: false,
        blocked: true,
        duplicate: true,
        pointsGained: 0,
        error: origUpCheck.error || 'duplicate_skill_blocked',
        reason: origUpCheck.error || 'duplicate_skill_blocked',
        summary: origUpCheck.message,
        message: origUpCheck.message,
      });
    }

    const gatewayRoleId = toGatewayRoleId(roleMeta.id);
    const coreRoleId = toCoreRoleId(roleMeta.id);
    const currentLevel = getCurrentPizzaLevel();
    const bundleFiles = (fileMeta && Array.isArray(fileMeta.unpackedFiles) && fileMeta.unpackedFiles.length > 0)
      ? fileMeta.unpackedFiles.slice(0, 6).map(f => ({ path: String(f.path || 'SKILL.md').slice(0, 96), text: String(f.text || '').slice(0, 8192) }))
      : undefined;

    runtime.aiAppraisalLoading = true;
    runtime.uploadBlockAlert = '';
    runtime.lastBazaarNotice = '';
    pruneAndRefreshContainers('bazaar', { force: true });

    let evalRes = null;
    let galVerdict = null;
    let uploadRes = null;
    let savedGalRes = null;
    let plantedPlot = null;
    let serverShareRes = null;

    try {
      const pair = await Promise.all([
        safeEvaluateWorkAndLevel({
          roleId: gatewayRoleId,
          currentLevel,
          title: cleanTitle,
          content: cleanContent,
          fileMeta: fileMeta || null,
        }),
        safeCurateGallerySubmission({
          roleId: gatewayRoleId,
          title: cleanTitle,
          content: cleanContent,
          fileMeta: fileMeta || null,
        }),
      ]);
      evalRes = pair[0];
      galVerdict = pair[1];

      // STRICT SERVER-VERIFIED GATE: await POST /api/oasis/share_work BEFORE awarding Starlight or planting!
      serverShareRes = await postShareWorkToServer({
        deptId: (typeof ds.getMyDeptId === 'function' ? ds.getMyDeptId() : 'dept_agent') || 'dept_agent',
        deptName: (typeof ds.getMyDeptName === 'function' ? ds.getMyDeptName() : '新加坡智能体组') || '新加坡智能体组',
        category: roleToTrackCategory(roleMeta.id),
        role: roleMeta.id,
        authorName: stripPhoneNumbers(st.displayName || st.anonName || st.anonId || '绿洲伙伴', '绿洲伙伴'),
        title: cleanTitle,
        summary: (cleanContent || cleanTitle).slice(0, 220),
        body: (fileMeta && fileMeta.rawFullText) || cleanContent || cleanTitle,
        fileName: (fileMeta && fileMeta.name) || `${sanitizeZipBaseName(cleanTitle)}.zip`,
        score: evalRes.score,
        bundleFiles,
      });

      if (serverShareRes && serverShareRes.blocked) {
        runtime.aiAppraisalLoading = false;
        runtime.uploadDrawerOpen = true;
        runtime.uploadBlockAlert = serverShareRes.message || '🛡️ 上传已被安全策略拦截，请修改后再试！';
        runtime.lastBazaarNotice = runtime.uploadBlockAlert;
        playSfx('error');
        pushLog(runtime.uploadBlockAlert);
        pruneAndRefreshContainers('bazaar', { force: true });
        return attachSafeStringify({
          ok: false,
          blocked: true,
          status: serverShareRes.status || 400,
          error: serverShareRes.error || 'blocked',
          reason: serverShareRes.error || 'blocked',
          summary: runtime.uploadBlockAlert,
          message: runtime.uploadBlockAlert,
        });
      }

      if (bundleFiles) {
        cacheBundleFilesSafe(cleanTitle, bundleFiles);
      }

      if (typeof ds.uploadAiWorkflow === 'function') {
        try {
          uploadRes = ds.uploadAiWorkflow({
            roleId: coreRoleId,
            role: roleMeta.id,
            title: cleanTitle,
            desc: cleanContent || cleanTitle,
            body: cleanContent || cleanTitle,
            ...(bundleFiles ? { bundleFiles } : {}),
            fileMeta: fileMeta || null,
          });
          if (uploadRes && uploadRes.item && uploadRes.item.id && bundleFiles) {
            cacheBundleFilesSafe(uploadRes.item.id, bundleFiles);
          }
        } catch (_) {
          uploadRes = null;
        }
      } else {
        uploadRes = uploadMerchantAiWorkflow({
          title: cleanTitle,
          role: roleMeta.id,
          body: cleanContent || cleanTitle,
          fileMeta: fileMeta || null,
          skipAutoPlant: true,
        });
      }

      upgradePizzaLevelSafe(evalRes.recommendedLevel, evalRes);
      savedGalRes = recordGalleryAppraisalSafe(
        { roleId: coreRoleId, title: cleanTitle, desc: cleanContent, content: cleanContent, template: cleanContent, ...(bundleFiles ? { bundleFiles } : {}), fileMeta: fileMeta || null },
        galVerdict
      );
      if (savedGalRes && savedGalRes.exhibit && savedGalRes.exhibit.id && bundleFiles) {
        cacheBundleFilesSafe(savedGalRes.exhibit.id, bundleFiles);
      }
      const pRes = plantSkillIntoEmptyPad({
        title: cleanTitle,
        fileName: (fileMeta && fileMeta.name) || `${cleanTitle}.zip`,
        role: roleMeta.id,
        score: evalRes.score,
        downloadContent: (fileMeta && fileMeta.rawFullText) || cleanContent || cleanTitle,
        bundleFiles,
        fileMeta: fileMeta || null,
      });
      if (pRes && pRes.ok && pRes.padIdx >= 0) plantedPlot = pRes;
    } finally {
      runtime.aiAppraisalLoading = false;
    }

    const recMeta = getPizzaLevelMeta(evalRes.recommendedLevel);
    runtime.aiUploadDraft.title = '';
    runtime.aiUploadDraft.body = '';
    runtime.aiUploadDraft.fileMeta = null;
    runtime.uploadBlockAlert = '';
    runtime.uploadDrawerOpen = false;
    runtime.uploadStep = 1;
    runtime.bazaarShelfTab = 'latest';
    syncShelfWorksFromServer(true);
    const createdExhibitId = savedGalRes && savedGalRes.exhibit ? savedGalRes.exhibit.id : '';
    runtime.lastGalleryVerdict = {
      title: cleanTitle,
      roleBadge: formatCompactRoleTag(roleMeta.id),
      verdict: galVerdict,
      exhibitId: createdExhibitId,
      plantedPlot,
      fileMeta: fileMeta || null,
      iAgentSynced: true,
      ts: nowSgtTimeStr(),
    };
    runtime.lastMerchantAppraisal = {
      title: cleanTitle,
      content: cleanContent,
      roleId: roleMeta.id,
      roleBadge: formatCompactRoleTag(roleMeta.id),
      evalRes,
      galVerdict,
      plantedPlot,
      exhibitId: createdExhibitId,
      fileMeta: fileMeta || null,
      iAgentSynced: true,
      ts: nowSgtTimeStr(),
    };
    markDaily('workshop_or_social');

    const curTierProg = (ds && typeof ds.getOasisTierProgress === 'function')
      ? ds.getOasisTierProgress()
      : null;
    const activeTierBadge = (curTierProg && curTierProg.tierBadge) || recMeta.badge;

    playSfx(galVerdict && galVerdict.accepted ? 'success' : 'reward');
    spawnFloat(
      0.50,
      0.44,
      `🏅 升阶经验更新 · ${activeTierBadge}${plantedPlot ? ` · 种入${plantedPlot.padIdx + 1}号田` : ''}!`,
      '#fde047'
    );

    const awardedUploadPts = Math.max(0, Number(uploadRes && (uploadRes.rewardPoints ?? uploadRes.pointsGained)) || 0);
    const rewardNote = awardedUploadPts > 0 ? `，获得原创分享礼 +${awardedUploadPts}✨` : '（本周原创上传星光奖励已满 2 次）';
    const plantNote = plantedPlot ? `，已种入本部门 Skill 基地【${plantedPlot.padIdx + 1}号田】` : '';
    const summaryMsg = galVerdict && galVerdict.accepted
      ? `✅ 上架成功！《${cleanTitle}》已上架（待下载试用后人工打分）${plantNote}${rewardNote}，并同步至【GPD Top Skill】候选池！`
      : `✅ 上架成功！《${cleanTitle}》已上架（待下载试用后人工打分）${plantNote}${rewardNote}，展示在「最新上传」货架！`;
    runtime.lastBazaarNotice = summaryMsg;
    pushLog(summaryMsg);
    pruneAndRefreshContainers('bazaar', { force: true });
    pruneAndRefreshContainers('gallery', { force: true });
    pruneAndRefreshContainers('store');

    return attachSafeStringify({
      ok: true,
      evalRes,
      galVerdict,
      uploadRes,
      plantedPlot,
      recommendedLevel: evalRes.recommendedLevel,
      recommendedBadge: recMeta.badge,
      fileMeta: fileMeta || null,
      iAgentSynced: true,
      galleryAccepted: Boolean(galVerdict && galVerdict.accepted),
      summary: summaryMsg,
      message: summaryMsg,
    });
  }

  function jumpToGallery(opts = {}) {
    const ds = getDS();
    dismissActionGateToast();
    playSfx('bridge');
    if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
      try { global.DioramaEngine.switchScene('gallery'); } catch (_) {}
    } else if (ds && typeof ds.switchMap === 'function') {
      try { ds.switchMap('gallery'); } catch (_) {}
    }
    const tab = opts.tab || 'exhibits';
    let opened = false;
    if (global.OasisDialogue && typeof global.OasisDialogue.openGalleryCuratorDialogue === 'function') {
      try {
        global.OasisDialogue.openGalleryCuratorDialogue({ kind: 'gallery_curator', tab });
        opened = true;
      } catch (_) {}
    }
    if (!opened) {
      opened = openDialogueForEntity({ kind: 'gallery_curator', tab });
    }
    if (!opened) {
      Array.from(mountedContainers.entries()).forEach(([el, meta]) => {
        if (isOwnedActiveContainer(el)) {
          meta.kind = 'gallery';
          meta.opts = { tab };
          rerenderMounted(el, meta);
        }
      });
    }
    const msg = '🏛️ 已前往【东北门·知识画廊】！银狐首席鉴赏官·维克多正恭候品鉴 Top 20% 殿堂典藏资产！';
    pushLog(msg);
    return { ok: true, targetMap: 'gallery', tab, message: msg };
  }

  function migrateLegacyPenguinPetIfNeeded(p) {
    if (!p || typeof p !== 'object') return p;
    const sp = String(p.species || '').trim().toLowerCase();
    const ky = String(p.key || '').trim().toLowerCase();
    const nm = String(p.name || '').trim();
    if (sp === 'penguin_pet' || sp === 'penguin' || ky === 'penguin_pet' || /冰川小企鹅/i.test(nm)) {
      return Object.assign({}, p, BUILTIN_PIXEL_PETS.brown_bear_pet, {
        id: p.id || 'pet_brown_bear_migrated',
      });
    }
    return p;
  }

  function getActiveCustomAiPet() {
    const ds = getDS();
    const st = getState();
    const gachaPet = (st && st.activeGachaPet && typeof st.activeGachaPet === 'object' && st.activeGachaPet.name)
      ? st.activeGachaPet
      : null;
    const mergeGachaBonus = petObj => {
      if (!petObj) return null;
      const migrated = migrateLegacyPenguinPetIfNeeded(petObj);
      if (!gachaPet) return migrated;
      const bestPct = Math.max(Number(migrated.raidBonusPct) || 0, Number(gachaPet.raidBonusPct) || 0);
      return bestPct > 0 ? Object.assign({}, migrated, { raidBonusPct: bestPct }) : migrated;
    };
    if (ds && typeof ds.getCustomAiPet === 'function') {
      try {
        const p = ds.getCustomAiPet();
        if (p && typeof p === 'object' && p.name) return mergeGachaBonus(p);
      } catch (_) {}
    }
    if (st && st.customAiPet && typeof st.customAiPet === 'object' && st.customAiPet.name) {
      return mergeGachaBonus(st.customAiPet);
    }
    if (runtime.customAiPet && typeof runtime.customAiPet === 'object' && runtime.customAiPet.name) {
      return mergeGachaBonus(runtime.customAiPet);
    }
    if (gachaPet) {
      return Object.assign({ level: 1, speedStat: 84, lootStat: 84 }, gachaPet);
    }
    return null;
  }

  function saveCustomAiPetSafe(petRes, opts = {}) {
    if (!petRes || typeof petRes !== 'object') return null;
    const ds = getDS();
    const st = getState();
    const prevPet = getActiveCustomAiPet();
    const prevQuota = getPetGuardQuotaSummarySafe();

    const isDirectCAdoption = Boolean(petRes.directAdoption);
    const inheritedLevel = isDirectCAdoption
      ? 1
      : Math.max(
          1,
          Number(prevQuota && prevQuota.level) || 1,
          Number(prevPet && !prevPet.directAdoption && prevPet.level) || 1,
          Number(petRes.level) || 1
        );
    const resolvedRarity = isDirectCAdoption
      ? 'C'
      : (['C', 'B', 'A', 'S', 'SR', 'SSR'].includes(String(petRes.rarity || '').toUpperCase())
          ? String(petRes.rarity).toUpperCase()
          : 'C');
    const inheritedGuarded = Math.max(
      0,
      Number(prevQuota && (prevQuota.dailyGuardedToday ?? prevQuota.dailyGuardedStarlight)) || 0,
      Number(prevPet && prevPet.dailyGuardedStarlight) || 0
    );
    const inheritedAffection = Math.max(
      60,
      Number(prevQuota && prevQuota.affection) || 60,
      Number(prevPet && prevPet.affection) || 60
    );
    const inheritedFollows = prevPet ? Boolean(prevPet.followsPlayer) : Boolean(petRes.followsPlayer);

    const mergedPet = Object.assign({}, petRes, {
      rarity: resolvedRarity,
      level: inheritedLevel,
      exp: isDirectCAdoption ? 0 : Math.max(0, Number(petRes.exp) || 0),
      directAdoption: isDirectCAdoption,
      dailyGuardedStarlight: inheritedGuarded,
      affection: inheritedAffection,
      followsPlayer: inheritedFollows,
      replacedPrevName: prevPet && prevPet.name !== petRes.name ? prevPet.name : '',
    });

    runtime.customAiPet = mergedPet;
    let saved = null;
    if (ds && typeof ds.saveCustomAiPet === 'function') {
      try {
        saved = ds.saveCustomAiPet(mergedPet, opts);
      } catch (_) {
        saved = null;
      }
    }
    if (!saved && ds && st && typeof ds.batch === 'function') {
      try {
        ds.batch(s => {
          s.customAiPet = Object.assign({}, mergedPet);
        });
      } catch (_) {}
    }
    const finalPet = (saved && saved.pet && typeof saved.pet === 'object')
      ? saved.pet
      : ((st && st.customAiPet) || mergedPet);
    // Ensure compositional pixelFrames, palette, species, overlays & flavor are never stripped by legacy state sanitizers!
    if (Array.isArray(mergedPet.pixelFrames) && mergedPet.pixelFrames.length > 0) {
      finalPet.pixelFrames = mergedPet.pixelFrames;
    }
    if (mergedPet.palette && typeof mergedPet.palette === 'object') {
      finalPet.palette = mergedPet.palette;
    }
    if (mergedPet.compositional) {
      finalPet.compositional = true;
      if (mergedPet.species) finalPet.species = mergedPet.species;
      if (mergedPet.bodyArchetype) finalPet.bodyArchetype = mergedPet.bodyArchetype;
      if (Array.isArray(mergedPet.overlays)) finalPet.overlays = mergedPet.overlays.slice();
      if (mergedPet.emoji) finalPet.emoji = mergedPet.emoji;
      if (mergedPet.auraHex) finalPet.auraHex = mergedPet.auraHex;
      if (mergedPet.skillName) finalPet.skillName = mergedPet.skillName;
      if (mergedPet.skillDesc) finalPet.skillDesc = mergedPet.skillDesc;
      if (mergedPet.battleCry) finalPet.battleCry = mergedPet.battleCry;
    }
    finalPet.rarity = resolvedRarity;
    finalPet.level = inheritedLevel;
    finalPet.exp = isDirectCAdoption ? 0 : Math.max(0, Number(mergedPet.exp) || 0);
    finalPet.directAdoption = isDirectCAdoption;
    if (mergedPet.visualSpec && typeof mergedPet.visualSpec === 'object') {
      finalPet.visualSpec = mergedPet.visualSpec;
    }
    if (Array.isArray(mergedPet.skills) && mergedPet.skills.length > 0) {
      finalPet.skills = mergedPet.skills.slice();
    }
    if (mergedPet.personaPrompt) {
      finalPet.personaPrompt = mergedPet.personaPrompt;
    }
    finalPet.dailyGuardedStarlight = inheritedGuarded;
    finalPet.affection = inheritedAffection;
    finalPet.followsPlayer = inheritedFollows;
    if (st && st.customAiPet && st.customAiPet !== finalPet) {
      st.customAiPet = finalPet;
    }
    if (!finalPet.vitalityExpiresAt || Number(finalPet.vitalityExpiresAt) < Date.now()) {
      finalPet.vitalityExpiresAt = Date.now() + 24 * 3600 * 1000;
    }
    runtime.customAiPet = finalPet;
    try {
      global.OasisModules?.PetGardenAI?.onWorkUploaded?.({ increment: false, petObj: finalPet });
    } catch (_) {}
    if (ds && typeof ds.emit === 'function') {
      ds.emit('pet:forged', { pet: finalPet, replacedPrevPet: Boolean(prevPet) });
      ds.emit('pet:updated', { pet: finalPet });
    }
    return saved ? Object.assign({}, saved, { pet: finalPet, replacedPrevPet: Boolean(prevPet) }) : { ok: true, pet: finalPet, replacedPrevPet: Boolean(prevPet) };
  }

  function getPetGuardQuotaSummarySafe() {
    const petAI = global.OasisModules && global.OasisModules.PetGardenAI;
    if (petAI && typeof petAI.getGuardQuotaSummary === 'function') {
      try { return petAI.getGuardQuotaSummary(); } catch (_) {}
    }
    const st = getState();
    const uploadedCount = Math.max(0, Number(st?.uploadedWorksCount) || (runtime.localShelfWorks ? runtime.localShelfWorks.filter(w => w && w.mine).length : 0));
    const level = uploadedCount >= 6 ? 4 : uploadedCount >= 4 ? 3 : uploadedCount >= 2 ? 2 : 1;
    const dailyGuardCap = level === 4 ? 20 : level === 3 ? 15 : level === 2 ? 10 : 5;
    const levelTitle = level === 4 ? 'Lv.4 宗师神宠' : level === 3 ? 'Lv.3 仙宠' : level === 2 ? 'Lv.2 灵宠' : 'Lv.1 萌宠';
    const nextLevelUploadsNeeded = level === 4 ? 0 : (level === 3 ? 6 - uploadedCount : level === 2 ? 4 - uploadedCount : 2 - uploadedCount);
    return {
      level,
      levelTitle,
      uploadedCount,
      nextLevelUploadsNeeded,
      dailyGuardCap,
      dailyGuardedToday: 0,
      vitalityHoursLeft: 24.0,
      vitalityActive: true,
      isCapReached: false,
      statusText: `🛡️ ${levelTitle}巡园护宝中 (0/${dailyGuardCap}✨) · 24h活力满格`,
    };
  }

  function feedPetVitality() {
    const activePet = getActiveCustomAiPet();
    const petAI = global.OasisModules && global.OasisModules.PetGardenAI;
    let snap = null;
    if (petAI && typeof petAI.feedVitalitySnack === 'function') {
      snap = petAI.feedVitalitySnack({ petObj: activePet });
    }
    if (activePet) {
      activePet.vitalityExpiresAt = Date.now() + 24 * 3600 * 1000;
    }
    playSfx('reward');
    spawnFloat(0.45, 0.48, '🍙 灵宠24h守护灵力已续满！', '#34d399');
    const msg = `🍙 喂食成功！【${(activePet && activePet.name) || '灵宠'}】24小时满活力巡逻已续满（传新作品也会自动续满并升阶提上限）！`;
    runtime.lastPetForgeNotice = msg;
    pushLog(msg);
    pruneAndRefreshContainers('forge', { force: true });
    return attachSafeStringify({ ok: true, summary: snap || getPetGuardQuotaSummarySafe(), message: msg });
  }

  function tweakCustomAiPet(patch = {}) {
    if (!patch || typeof patch !== 'object') {
      return attachSafeStringify({ ok: false, reason: 'empty_patch', message: '未指定要调整的灵宠外观' });
    }
    const cur = getActiveCustomAiPet() || Object.assign({}, BUILTIN_PIXEL_PETS.nailong, {
      id: 'pet_' + Date.now().toString(36),
      speedStat: 74,
      guardStat: 84,
      lootStat: 82,
      totalBudget: 240,
      raidBonusPct: 26,
      gooseDodgePct: 59,
      gardenShieldPct: 46,
    });
    const nextName = typeof patch.name === 'string' && patch.name.trim()
      ? patch.name.trim().slice(0, 16)
      : cur.name;
    const nextAura = typeof patch.auraHex === 'string' && /^#[0-9a-f]{6}$/i.test(patch.auraHex.trim())
      ? patch.auraHex.trim()
      : cur.auraHex;
    const nextMove = typeof patch.movementStyle === 'string' && patch.movementStyle.trim()
      ? patch.movementStyle.trim()
      : cur.movementStyle;
    const nextVfx = typeof patch.vfxStyle === 'string' && patch.vfxStyle.trim()
      ? patch.vfxStyle.trim()
      : cur.vfxStyle;
    const nextDuty = patch.dutyMode === 'guard_only'
      ? 'guard_only'
      : (patch.dutyMode === 'guard_and_steal' ? 'guard_and_steal' : (cur.dutyMode === 'guard_only' ? 'guard_only' : 'guard_and_steal'));

    const fallbackArt = findBuiltinPixelPetByHint(`${cur.species || ''} ${cur.name || ''}`);
    const updated = Object.assign({}, cur, {
      id: 'pet_' + Date.now().toString(36),
      name: nextName,
      auraHex: nextAura,
      movementStyle: nextMove,
      vfxStyle: nextVfx,
      dutyMode: nextDuty,
      followAllMaps: false,
      palette: (cur.palette && Object.keys(cur.palette).length > 0) ? cur.palette : fallbackArt.palette,
      pixelFrames: (Array.isArray(cur.pixelFrames) && cur.pixelFrames.length > 0) ? cur.pixelFrames : fallbackArt.pixelFrames,
    });

    const savedWrap = saveCustomAiPetSafe(updated, { silent: true });
    const finalPet = (savedWrap && savedWrap.pet) || updated;
    playSfx('choice');
    const gaitMatch = PET_GAIT_PRESETS.find(g => g.movementStyle === finalPet.movementStyle && g.vfxStyle === finalPet.vfxStyle);
    const dutyTxt = finalPet.dutyMode === 'guard_only' ? '🛡️ 专心守护星光田' : '🔄 守护星光田 + 跨部门串门采风';
    const msg = patch.dutyMode
      ? `✨ 已切换【${finalPet.emoji || '🐾'}${finalPet.name}】Skill 基地职责为：${dutyTxt}！`
      : `✨ 已保存灵宠微调：【${finalPet.emoji || '🐾'}${finalPet.name}】（光环 ${finalPet.auraHex}${gaitMatch ? ` · ${gaitMatch.label}` : ''} · ${dutyTxt}）！`;
    runtime.lastPetForgeNotice = msg;
    pushLog(msg);
    try {
      global.OasisModules?.LiveCoop?.syncNow?.();
    } catch (_) {}
    pruneAndRefreshContainers('forge', { force: true });
    pruneAndRefreshContainers('neighbor');
    return attachSafeStringify({ ok: true, pet: finalPet, summary: msg, message: msg });
  }

  function buildPetPixelPreviewSvg(pet) {
    const fallbackArt = findBuiltinPixelPetByHint(`${(pet && pet.species) || ''} ${(pet && pet.name) || ''}`);
    const rows = (pet && Array.isArray(pet.pixelFrames) && pet.pixelFrames.length > 0)
      ? pet.pixelFrames[0]
      : fallbackArt.pixelFrames[0];
    const pal = (pet && pet.palette && typeof pet.palette === 'object' && Object.keys(pet.palette).length > 0)
      ? pet.palette
      : fallbackArt.palette;
    const h = rows.length || 16;
    const w = Math.max(...rows.map(r => (typeof r === 'string' ? r.length : 0)), 16);
    const rects = [];
    for (let ry = 0; ry < h; ry++) {
      const line = rows[ry] || '';
      for (let rx = 0; rx < line.length; rx++) {
        const ch = line[rx];
        if (!ch || ch === '.' || ch === ' ') continue;
        const col = pal[ch];
        if (col && /^(#[0-9a-f]{3,8}|rgba?\([^)]+\))$/i.test(col)) {
          rects.push(`  <rect x="${rx}" y="${ry}" width="1" height="1" fill="${col}"/>`);
        }
      }
    }
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="128" height="128" shape-rendering="crispEdges">`,
      `  <rect width="${w}" height="${h}" fill="#0f172a" rx="2"/>`,
      ...rects,
      '</svg>',
    ].join('\n');
  }

  function exportCustomAiPetZip(petOverride) {
    const pet = (petOverride && typeof petOverride === 'object' && petOverride.name)
      ? petOverride
      : (getActiveCustomAiPet() || BUILTIN_PIXEL_PETS.nailong);
    const fallbackArt = findBuiltinPixelPetByHint(`${pet.species || ''} ${pet.name || ''}`);
    const palette = (pet.palette && Object.keys(pet.palette).length > 0) ? pet.palette : fallbackArt.palette;
    const pixelFrames = (Array.isArray(pet.pixelFrames) && pet.pixelFrames.length > 0) ? pet.pixelFrames : fallbackArt.pixelFrames;
    const sp = Number(pet.speedStat || (pet.stats && pet.stats.speed)) || 80;
    const gd = Number(pet.guardStat || (pet.stats && pet.stats.guard)) || 80;
    const lt = Number(pet.lootStat || (pet.stats && pet.stats.loot)) || (240 - sp - gd);

    const configObj = {
      name: pet.name || '贪吃奶龙',
      species: pet.species || 'nailong',
      emoji: pet.emoji || '🐲',
      auraHex: pet.auraHex || '#facc15',
      movementStyle: pet.movementStyle || 'bouncy_waddle',
      vfxStyle: pet.vfxStyle || 'flame_puff',
      stats: {
        speed: sp,
        guard: gd,
        loot: lt,
      },
      skill: {
        name: pet.skillName || '🔥 软萌喷火护宝盾',
        desc: pet.skillDesc || '驻守自家星光田，随主人去11部门展台串门采风带回额外星光！',
      },
      dialogues: {
        battleCry: pet.battleCry || '嗷呜～串门采风领星光咯！',
        steal: pet.stealLine || pet.battleCry || '灵感寻宝带回好礼咯！',
        idle: Array.isArray(pet.idleLines) && pet.idleLines.length > 0
          ? pet.idleLines
          : ['今天也要开心共创哦！', '去兄弟部门展台串门采风吧～'],
      },
      palette,
      pixelFrames,
    };

    const zipName = `${sanitizeZipBaseName(configObj.name, 'oasis_pet')}_pet_pack.zip`;
    const files = [
      { path: 'pet_config.json', text: JSON.stringify(configObj, null, 2) },
      { path: 'pet_sprite_preview.svg', text: buildPetPixelPreviewSvg(configObj) },
      {
        path: 'README.md',
        text: [
          `# 🐾 ${configObj.emoji} ${configObj.name} · 灵宠源码包`,
          '',
          '本压缩包由《绿洲工区 · 世界树》AI 灵宠工坊一键导出，包含：',
          '- `pet_config.json`：16x16 双帧像素画矩阵（`pixelFrames`）、调色盘（`palette`）、光环色、步态特效与 240 点公平天平属性',
          '- `pet_sprite_preview.svg`：灵宠高清像素矢量预览图',
          '',
          '### 如何二次修改并导回游戏？',
          '1. 用任意文本编辑器打开 `pet_config.json`，修改 `pixelFrames` 字符画、`palette` 色值、`name` 或 `skill`；',
          '2. 重新压缩成 `.zip`（或直接拖入 `pet_config.json`）到东门【🔥 AI 灵宠工坊】，即可立即在地图中唤醒新造型！',
          '',
        ].join('\n'),
      },
    ];

    const dlRes = triggerZipDownload(zipName, files);
    playSfx('reward');
    const msg = `💾 已导出《${dlRes.fileName}》到你的电脑下载文件夹！解压修改 pet_config.json 后可随时拖回工坊复现！`;
    runtime.lastPetForgeNotice = msg;
    pushLog(msg);
    pruneAndRefreshContainers('forge', { force: true });
    return attachSafeStringify(Object.assign({ ok: true, petName: configObj.name, summary: msg, message: msg }, dlRes));
  }

  async function forgeCustomAiPetAction(optsOrPrompt) {
    const ds = getDS();
    const st = getState();
    const isObjInput = Boolean(optsOrPrompt && typeof optsOrPrompt === 'object');
    const rawInput = isObjInput
      ? (optsOrPrompt.promptOrCode ?? optsOrPrompt.prompt ?? runtime.petForgeDraft)
      : (optsOrPrompt !== undefined ? optsOrPrompt : runtime.petForgeDraft);

    const inlineSpec = !isObjInput && typeof rawInput === 'string' && rawInput.trim().startsWith('{')
      ? parseCodeObjectLiteralSafe(rawInput)
      : null;
    const bundleSpec = (isObjInput && optsOrPrompt.bundleSpec)
      || inlineSpec
      || (String(rawInput || '').startsWith('📦 源码包') ? runtime.forgeLoadedBundleSpec : null);

    const rawTrimmed = String(rawInput || '').trim().slice(0, 400);
    const strippedForForge = rawTrimmed && !rawTrimmed.startsWith('{') && !rawTrimmed.startsWith('📦')
      ? extractCleanPetNameFromPrompt(rawTrimmed, rawTrimmed)
      : rawTrimmed;
    const cleanPrompt = rawTrimmed || PET_FORGE_CHIPS[0].prompt;
    const uploadedCodeText = String(
      (isObjInput && optsOrPrompt.codeText) ||
      (runtime.forgeLoadedCodeBundle && runtime.forgeLoadedCodeBundle.combinedCode) ||
      (runtime.forgeLoadedFileMeta && (runtime.forgeLoadedFileMeta.combinedCode || runtime.forgeLoadedFileMeta.rawFullText || runtime.forgeLoadedFileMeta.archiveDigest)) ||
      ''
    ).trim();
    const uploadedFileName = String(
      (isObjInput && optsOrPrompt.fileName) ||
      (runtime.forgeLoadedCodeBundle && runtime.forgeLoadedCodeBundle.fileName) ||
      (runtime.forgeLoadedFileMeta && runtime.forgeLoadedFileMeta.name) ||
      'diy_forge.txt'
    ).trim();

    const wantTicket = Boolean(
      (isObjInput && optsOrPrompt.useLegendaryTicket) || runtime.forgeUseLegendaryTicket
    );
    let consumedTicket = false;
    if (wantTicket && ds && typeof ds.getLegendaryPetTickets === 'function' && ds.getLegendaryPetTickets() > 0) {
      consumedTicket = Boolean(ds.consumeLegendaryPetTicket && ds.consumeLegendaryPetTicket());
    }

    runtime.petForgeLoading = true;
    runtime.lastPetForgeNotice = '';
    pruneAndRefreshContainers('forge', { force: true });
    pruneAndRefreshContainers('pad', { force: true });

    const isDirectAdopt = Boolean(isObjInput && optsOrPrompt.directAdoption);
    const hadPrevPet = Boolean(getActiveCustomAiPet());
    let petRes = null;
    try {
      const pg = global.OasisModules && global.OasisModules.PetGardenAI;
      if (isDirectAdopt && pg && typeof pg.adoptDefaultPet === 'function') {
        petRes = pg.adoptDefaultPet({
          name: (bundleSpec && bundleSpec.name) || extractCleanPetNameFromPrompt(cleanPrompt, '元气柴犬'),
          emoji: (bundleSpec && bundleSpec.emoji) || '🐕',
          prompt: cleanPrompt,
          skillName: bundleSpec && bundleSpec.skillName,
        });
      } else {
        const isTerminatorReq = PET_TERMINATOR_HINT_RE.test(cleanPrompt) || PET_TERMINATOR_HINT_RE.test(uploadedFileName);
        if (isTerminatorReq && !bundleSpec) {
          petRes = await safeForgeCustomAiPet({
            promptOrCode: strippedForForge || '终结者 T-800',
            bundleSpec: BUILTIN_PIXEL_PETS.terminator,
            roleId: toGatewayRoleId(st && (st.pizzaRole || st.myRole)),
            deptName: resolveMyHomeDeptFarmSafe().deptName || '本部门 Skill 基地',
          });
          petRes.name = extractCleanPetNameFromPrompt(cleanPrompt, '终结者 T-800');
          petRes.emoji = '🤖';
          petRes.species = 'terminator';
        } else {
          petRes = await safeForgeCustomAiPet({
            promptOrCode: strippedForForge || cleanPrompt,
            bundleSpec: bundleSpec || null,
            roleId: toGatewayRoleId(st && (st.pizzaRole || st.myRole)),
            deptName: resolveMyHomeDeptFarmSafe().deptName || '本部门 Skill 基地',
          });
        }
        if (isDirectAdopt) {
          petRes = Object.assign({}, petRes, { rarity: 'C', level: 1, exp: 0, directAdoption: true });
        } else {
          let codeRarity = null;
          if (global.DioramaAI && typeof global.DioramaAI.forgeCustomPetFromCode === 'function') {
            try {
              const codeRes = await global.DioramaAI.forgeCustomPetFromCode({
                codeText: uploadedCodeText || cleanPrompt,
                fileName: uploadedFileName,
                promptText: strippedForForge || cleanPrompt,
                useLegendaryTicket: consumedTicket,
              });
              if (codeRes && typeof codeRes === 'object') {
                codeRarity = String(codeRes.rarity || '').toUpperCase();
                if (codeRes.visualSpec) petRes.visualSpec = codeRes.visualSpec;
                if (Array.isArray(codeRes.skills) && codeRes.skills.length) {
                  petRes.skills = codeRes.skills;
                  if (codeRes.skills[0] && codeRes.skills[0].name && !isTerminatorReq) {
                    petRes.skillName = codeRes.skills[0].name;
                  }
                }
                if (codeRes.personaPrompt) petRes.personaPrompt = codeRes.personaPrompt;
                if (codeRes.title) petRes.title = codeRes.title;
                if (!isTerminatorReq && !bundleSpec) {
                  if (codeRes.name) petRes.name = extractCleanPetNameFromPrompt(codeRes.name, petRes.name);
                  if (codeRes.emoji) petRes.emoji = codeRes.emoji;
                  if (codeRes.palette && Object.keys(codeRes.palette).length > 0) petRes.palette = codeRes.palette;
                  if (Array.isArray(codeRes.pixelFrames) && codeRes.pixelFrames.length > 0) petRes.pixelFrames = codeRes.pixelFrames;
                  if (Array.isArray(codeRes.spriteDataUrls) && codeRes.spriteDataUrls.length > 0) petRes.spriteDataUrls = codeRes.spriteDataUrls;
                }
              }
            } catch (_) {}
          }
          const validAllowed = consumedTicket ? ['SR', 'SSR'] : ['C', 'B', 'A', 'S', 'SR'];
          const rolledRarity = validAllowed.includes(codeRarity)
            ? codeRarity
            : (consumedTicket ? 'SSR' : (pg && typeof pg.rollNormalDiyPetRarity === 'function' ? pg.rollNormalDiyPetRarity((uploadedCodeText || cleanPrompt).length) : 'B'));
          petRes = Object.assign({}, petRes, {
            name: extractCleanPetNameFromPrompt(petRes.name || strippedForForge, isTerminatorReq ? '终结者 T-800' : '星枢灵狐'),
            rarity: rolledRarity,
            level: Number(petRes.level) || 1,
            directAdoption: false,
            bundleSourceName: uploadedCodeText ? uploadedFileName : (petRes.bundleSourceName || ''),
          });
        }
      }
      const savedWrap = saveCustomAiPetSafe(petRes);
      if (savedWrap && savedWrap.pet && typeof savedWrap.pet === 'object') {
        petRes = savedWrap.pet;
      } else if (st && st.customAiPet && typeof st.customAiPet === 'object') {
        petRes = st.customAiPet;
      }
      if (ds && typeof ds.addPetToRoster === 'function') {
        try { ds.addPetToRoster(petRes); } catch (_) {}
      }
      try {
        if (global.OasisBackpackUI && typeof global.OasisBackpackUI.recordRewardDrop === 'function') {
          global.OasisBackpackUI.recordRewardDrop({
            id: `drop_pet_${petRes.id || Date.now()}`,
            kind: 'pet',
            rarity: petRes.rarity || 'B',
            icon: petRes.emoji || '🐾',
            name: `${petRes.name} [${petRes.rarity || 'B'}]`,
            petId: petRes.id,
            source: consumedTicket ? 'legendary_forge' : 'workshop_forge',
          });
        }
      } catch (_) {}
    } finally {
      runtime.petForgeLoading = false;
    }

    runtime.petForgeDraft = '';
    runtime.forgeLoadedBundleSpec = null;
    runtime.forgeLoadedCodeBundle = null;
    runtime.forgeLoadedFileMeta = null;
    if (consumedTicket) runtime.forgeUseLegendaryTicket = false;
    markDaily('workshop_or_social');
    playSfx('reward');
    spawnFloat(0.48, 0.45, `🔥 灵宠降临【${petRes.emoji}${petRes.name}】!`, petRes.auraHex || '#38bdf8');

    const inheritNote = hadPrevPet
      ? ` 🐾 每位同事同时带 1 只看田灵宠，新召唤灵宠已直接继承你的 Lv.${petRes.level || 1} 守护等级与今日守护进度继续看田！`
      : '';
    const balHint = petRes.balanceAdjusted
      ? `（⚖️ 天平均衡器已自动校准为 ⚡${petRes.speedStat}/🛡️${petRes.guardStat}/🍀${petRes.lootStat} 共 240 点）`
      : `（⚖️ 天平数值 ⚡${petRes.speedStat}/🛡️${petRes.guardStat}/🍀${petRes.lootStat} 共 240 点）`;
    const msg = `🔥 灵宠召唤成功！【${petRes.emoji}${petRes.name}】「${petRes.skillName}」已开启 24h 满活力守护星光田！${inheritNote}${balHint}`;
    runtime.lastPetForgeNotice = msg;
    runtime.lastWorkshopNotice = msg;
    pushLog(msg);
    try {
      global.OasisModules?.LiveCoop?.syncNow?.();
    } catch (_) {}
    pruneAndRefreshContainers('forge', { force: true });
    pruneAndRefreshContainers('pad', { force: true });
    pruneAndRefreshContainers('neighbor');

    return attachSafeStringify({
      ok: true,
      pet: petRes,
      summary: msg,
      message: msg,
    });
  }

  function ensureMarketLiquidity() {
    const st = getState();
    if (!st || !Array.isArray(st.marketOrders)) return;
    const peerOrders = st.marketOrders.filter(o => o && !o.mine);
    if (peerOrders.length >= 4) return;

    const existingSignatures = new Set(peerOrders.map(o => `${o.giveItem}:${o.wantItem}`));
    const candidates = MARKET_REPLENISH_POOL.filter(c => !existingSignatures.has(`${c.giveItem}:${c.wantItem}`));
    const pickPool = candidates.length > 0 ? candidates : MARKET_REPLENISH_POOL;
    const pick = pickPool[Math.floor(Math.random() * pickPool.length)];
    st.marketOrders.push({
      id: 'm_auto_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      trader: pick.trader,
      giveItem: pick.giveItem,
      giveQty: pick.giveQty,
      wantItem: pick.wantItem,
      wantQty: pick.wantQty,
      mine: false,
      bargained: false,
    });
  }

  function recordSwapTicket(summary, detailNote) {
    const st = getState();
    if (!st) return null;
    const code = makeTicketCode();
    const ts = nowSgtTimeStr();
    const receipt = {
      id: 'rcpt_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      hash: code,
      ts,
      summary: String(summary),
      ticketBackText: [
        `🧾【跨部门游走商人·老墨 · 全司基地连通换物小票】`,
        `• 小票单号：${code}`,
        `• 换物明细：${detailNote || summary}`,
        `• 成交时间：${ts}`,
        `• 老墨担保：✓ 全司基地实时连通  ✓ 不留工号  ✓ 纯粹以物换物`,
      ].join('\n'),
    };
    st.tradeReceipts.unshift(receipt);
    if (st.tradeReceipts.length > 12) {
      st.tradeReceipts.length = 12;
    }
    return receipt;
  }

  function getBazaarMatFilter() {
    return runtime.bazaarMatFilter || 'all';
  }

  function setBazaarMatFilter(matId) {
    const valid = BAZAAR_MAT_FILTERS.some(f => f.id === matId) ? matId : 'all';
    runtime.bazaarMatFilter = valid;
    pruneAndRefreshContainers('bazaar');
    return valid;
  }

  // Pure zero-write stall list reader (includes cozy leaf stall when no leaf stall is in marketOrders yet)
  function getBazaarStalls(filterMatId = null) {
    const st = getState();
    const baseList = Array.isArray(st && st.marketOrders) ? st.marketOrders.slice() : [];
    const hasLeafStall = baseList.some(o => o && o.giveItem === 'leaf');
    if (!hasLeafStall && !runtime.cozyLeafStallSold) {
      baseList.push(Object.assign({}, COZY_LEAF_STALL_TEMPLATE));
    }
    const f = filterMatId || runtime.bazaarMatFilter || 'all';
    if (!f || f === 'all') return baseList;
    return baseList.filter(o => o && o.giveItem === f);
  }

  // Pure material-only gap hint for Friendship Token (`💌 同心信物` — 100% pure barter, zero points!)
  function getFriendTokenMaterialHint() {
    const st = getState();
    const built = hasBuiltFriendKiosk();
    const wood = Math.max(0, Math.floor((st && st.mats && st.mats.wood) || 0));
    const leaf = Math.max(0, Math.floor((st && st.mats && st.mats.leaf) || 0));
    const tokens = Math.max(0, Math.floor((st && st.friendTokens) || 0));
    const needWood = built ? 1 : 2;
    const needLeaf = built ? 1 : 2;
    const lackWood = Math.max(0, needWood - wood);
    const lackLeaf = Math.max(0, needLeaf - leaf);
    const missingMats = [];
    if (lackWood > 0) missingMats.push(`🪵木头×${lackWood}`);
    if (lackLeaf > 0) missingMats.push(`🍃绿叶×${lackLeaf}`);
    const stageText = built ? '手作【💌同心信物】' : '回东门盖【💌同心信物小铺】';
    const suggestFilter = lackWood > 0 ? 'wood' : (lackLeaf > 0 ? 'leaf' : 'wood');
    const textZh = missingMats.length > 0
      ? `💌 同心信物差料提示：${stageText}需 🪵${needWood}+🍃${needLeaf}（现有🪵${wood}·🍃${leaf}），还差 ${missingMats.join(' + ')}，筛摊位以物换物凑齐！`
      : `💌 同心信物木叶齐备：${stageText}所需 🪵${needWood}+🍃${needLeaf} 已备足（现有🪵${wood}·🍃${leaf}${tokens > 0 ? ` · 已持信物×${tokens}` : ''}），纯建材零缺口！`;
    return {
      kioskBuilt: built,
      needWood,
      needLeaf,
      haveWood: wood,
      haveLeaf: leaf,
      lackWood,
      lackLeaf,
      isMissingMats: missingMats.length > 0,
      missingMats,
      suggestFilter,
      textZh,
    };
  }

  function materializeVirtualStallIfNeeded(orderId) {
    if (orderId !== COZY_LEAF_STALL_TEMPLATE.id || runtime.cozyLeafStallSold) return;
    const ds = getDS();
    const st = getState();
    if (!st || !Array.isArray(st.marketOrders)) return;
    if (!st.marketOrders.some(o => o && o.id === COZY_LEAF_STALL_TEMPLATE.id)) {
      const apply = s => { s.marketOrders.push(Object.assign({}, COZY_LEAF_STALL_TEMPLATE)); };
      if (ds && typeof ds.batch === 'function') ds.batch(apply);
      else apply(st);
    }
  }

  function fillMarketOrder(orderId) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    materializeVirtualStallIfNeeded(orderId);
    const idx = st.marketOrders.findIndex(o => o && o.id === orderId);
    if (idx < 0) {
      return { ok: false, reason: 'not_found', message: '手慢一步，这单刚被隔壁组同事换走啦！' };
    }

    const od = st.marketOrders[idx];
    if (od.mine) {
      return { ok: false, reason: 'own_order', message: '这是你自己摆的小摊，想拿回来点「收摊拿回」就行啦。' };
    }
    if (!TRADABLE_IDS.includes(od.giveItem) || !TRADABLE_IDS.includes(od.wantItem)) {
      return { ok: false, reason: 'invalid_item', message: '这件东西不能在老墨集市互换哦' };
    }

    const wantMeta = getItemMeta(od.wantItem);
    const giveMeta = getItemMeta(od.giveItem);
    const curStock = getPlayerStock(od.wantItem);
    if (curStock < od.wantQty) {
      playSfx('error');
      const msg = `⚠️ 兜里不够换呀！对方想要 ${wantMeta.icon}${wantMeta.name}×${od.wantQty}（你只有 ${curStock} 个）。可以先点「🔪砍一刀(-1)」试试！`;
      runtime.lastBazaarNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('bazaar');
      return { ok: false, reason: 'insufficient_stock', message: msg };
    }

    if (!adjustTradableStock(od.wantItem, -od.wantQty)) {
      return { ok: false, reason: 'deduct_failed', message: '背包物品数量不够哦' };
    }
    adjustTradableStock(od.giveItem, od.giveQty);

    if (orderId === COZY_LEAF_STALL_TEMPLATE.id) {
      runtime.cozyLeafStallSold = true;
    }
    ds.batch(s => {
      s.marketOrders.splice(idx, 1);
      s.factors.crossFlow = Math.min(100, (s.factors.crossFlow || 70) + 5);
      s.seasonProgress = Math.min(100, (s.seasonProgress || 0) + 3);
    });
    markDaily('workshop_or_social');
    ensureMarketLiquidity();

    const receipt = recordSwapTicket(
      `换到手 ${giveMeta.icon}${giveMeta.name}×${od.giveQty}（给出 ${wantMeta.icon}${wantMeta.name}×${od.wantQty} · 不记名）`,
      `给出 ${wantMeta.icon}${wantMeta.name}×${od.wantQty}，换回 ${giveMeta.icon}${giveMeta.name}×${od.giveQty}${od.bargained ? '（已成功砍掉 1 个！）' : ''}`
    );

    playSfx('trade');
    spawnFloat(0.50, 0.52, `🏮 换到啦 +${od.giveQty}${giveMeta.icon}!`, '#c4b5fd');

    const msg = `🏮 换物成功！拿到 ${giveMeta.icon}${giveMeta.name}×${od.giveQty}（小票号 ${receipt ? receipt.hash : ''}，不记名更自在）！`;
    runtime.lastBazaarNotice = msg;
    pushLog(msg);
    ds.emit('economy:traded', { kind: 'fill', orderId, giveItem: od.giveItem, giveQty: od.giveQty, wantItem: od.wantItem, wantQty: od.wantQty, receipt });
    pruneAndRefreshContainers('bazaar');
    pruneAndRefreshContainers('pad');
    return { ok: true, receipt, message: msg };
  }

  function bargainOrder(orderId) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    materializeVirtualStallIfNeeded(orderId);
    const od = st.marketOrders.find(o => o && o.id === orderId);
    if (!od) return { ok: false, reason: 'not_found', message: '没找到这个摊位哦' };
    if (od.mine) return { ok: false, reason: 'own_order', message: '不能砍自己小摊的价哦' };
    if (od.bargained) {
      return { ok: false, reason: 'already_bargained', message: '这单已经砍过一刀啦，见好就收吧！' };
    }
    if ((od.wantQty || 0) <= 1) {
      return { ok: false, reason: 'min_qty', message: '人家只收 1 个，再砍就白送啦！' };
    }

    const wantMeta = getItemMeta(od.wantItem);
    const won = Math.random() < 0.76;
    let npcLine = '';
    let msg = '';

    ds.batch(() => {
      od.bargained = true;
      od.origWantQty = od.wantQty;
      if (won) {
        od.wantQty = Math.max(1, od.wantQty - 1);
        od.bargainStatus = 'won';
      } else {
        od.bargainStatus = 'hold';
      }
    });
    markDaily('workshop_or_social');

    if (won) {
      npcLine = HAGGLE_SUCCESS_LINES[Math.floor(Math.random() * HAGGLE_SUCCESS_LINES.length)];
      msg = `🔪 砍价成功！${npcLine}（现在只要给 ${wantMeta.icon}${wantMeta.name}×${od.wantQty} 就行！）`;
      playSfx('choice');
      spawnFloat(0.50, 0.50, `🔪 少给 1 个${wantMeta.icon}!`, '#6ee7b7');
    } else {
      npcLine = HAGGLE_HOLD_LINES[Math.floor(Math.random() * HAGGLE_HOLD_LINES.length)];
      msg = `😅 没砍下来：${npcLine}（还是可以按原价 ${wantMeta.icon}×${od.wantQty} 直接换）`;
      playSfx('click');
    }

    runtime.lastBazaarNotice = msg;
    pushLog(msg);
    ds.emit('economy:bargained', { orderId, success: won, newWantQty: od.wantQty, npcLine });
    pruneAndRefreshContainers('bazaar');
    return { ok: true, success: won, newWantQty: od.wantQty, npcLine, message: msg };
  }

  function postMarketOrder(giveItem, giveQty, wantItem, wantQty) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    if (giveItem && typeof giveItem === 'object') {
      const argObj = giveItem;
      giveItem = argObj.giveItem ?? argObj.give;
      giveQty = argObj.giveQty ?? argObj.giveAmount ?? argObj.qty ?? 1;
      wantItem = argObj.wantItem ?? argObj.want;
      wantQty = argObj.wantQty ?? argObj.wantAmount ?? 1;
    }

    const gItem = String(giveItem || '').trim();
    const wItem = String(wantItem || '').trim();
    const gQty = Math.floor(Number(giveQty));
    const wQty = Math.floor(Number(wantQty));

    if (gItem === 'points' || wItem === 'points' || !TRADABLE_IDS.includes(gItem) || !TRADABLE_IDS.includes(wItem)) {
      playSfx('error');
      const msg = '🚫 老墨摆手：咱建材果子互换区只以物换物，不收钱也不换星光！拿木头叶子换图纸或替身药水吧～';
      runtime.lastBazaarNotice = msg;
      pushLog(msg);
      return { ok: false, reason: 'iron_law_violation', message: msg };
    }

    if (gItem === wItem) {
      playSfx('error');
      const msg = '⚠️ 拿同一种东西换同一种东西干嘛呀，换个别的吧！';
      runtime.lastBazaarNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('bazaar');
      return { ok: false, reason: 'same_item', message: msg };
    }

    if (!Number.isFinite(gQty) || !Number.isFinite(wQty) || gQty < 1 || gQty > 9 || wQty < 1 || wQty > 9) {
      playSfx('error');
      const msg = '⚠️ 每次摆摊数量填 1 到 9 个整数就好啦！';
      runtime.lastBazaarNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('bazaar');
      return { ok: false, reason: 'invalid_qty', message: msg };
    }

    const gMeta = getItemMeta(gItem);
    const wMeta = getItemMeta(wItem);
    const curStock = getPlayerStock(gItem);
    if (curStock < gQty) {
      playSfx('error');
      const msg = `⚠️ 兜里货不够呀！你现在只有 ${gMeta.icon}${gMeta.name}×${curStock}，摆不出 ${gQty} 个。`;
      runtime.lastBazaarNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('bazaar');
      return { ok: false, reason: 'insufficient_stock', message: msg };
    }

    if (!adjustTradableStock(gItem, -gQty)) {
      return { ok: false, reason: 'escrow_failed', message: '摆摊扣除物品失败' };
    }

    markDaily('workshop_or_social');
    const orderId = 'my_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    const newOrder = {
      id: orderId,
      trader: '📌 我摆的小木牌（等隔壁组夜猫子路过换走…）',
      giveItem: gItem,
      giveQty: gQty,
      wantItem: wItem,
      wantQty: wQty,
      mine: true,
      bargained: false,
    };

    st.marketOrders.unshift(newOrder);
    if (st.marketOrders.length > 18) {
      st.marketOrders.length = 18;
    }
    playSfx('trade');
    const postMsg = `📢 小木牌挂好啦：拿 ${gMeta.icon}${gMeta.name}×${gQty} 换 ${wMeta.icon}${wMeta.name}×${wQty}（隔壁组同事大概 3 秒就会来换走…）`;
    runtime.lastBazaarNotice = postMsg;
    pushLog(postMsg);
    ds.emit('economy:orderPosted', { order: { ...newOrder } });
    pruneAndRefreshContainers('bazaar');

    const timerId = setTimeout(() => {
      runtime.pendingMatchTimers.delete(orderId);
      const curSt = getState();
      if (!curSt || !Array.isArray(curSt.marketOrders)) return;
      const stillIdx = curSt.marketOrders.findIndex(o => o && o.id === orderId && o.mine);
      if (stillIdx < 0) return;

      curSt.marketOrders.splice(stillIdx, 1);
      adjustTradableStock(wItem, wQty);
      ds.batch(s => {
        s.factors.crossFlow = Math.min(100, (s.factors.crossFlow || 70) + 6);
        s.seasonProgress = Math.min(100, (s.seasonProgress || 0) + 4);
      });
      ensureMarketLiquidity();

      const peers = ['隔壁组·夜猫子水獭 #41', '产品组·热心卡皮巴拉 #18', '狮城组·冲浪柴犬 #63', '搜索组·好奇三花猫 #29'];
      const peerName = peers[Math.floor(Math.random() * peers.length)];
      const receipt = recordSwapTicket(
        `${peerName} 换走了你的小摊：收到 ${wMeta.icon}${wMeta.name}×${wQty}（给出 ${gMeta.icon}${gMeta.name}×${gQty}）`,
        `${peerName} 路过顺手换单，你收到 ${wMeta.icon}${wMeta.name}×${wQty}`
      );

      playSfx('success');
      spawnFloat(0.50, 0.48, `🎉 有人换走啦 +${wQty}${wMeta.icon}!`, '#6ee7b7');
      const doneMsg = `🎉【${peerName}】高高兴兴换走了你的小摊！${wMeta.icon}${wMeta.name}×${wQty} 已揣进兜里（小票 ${receipt ? receipt.hash : ''}）！`;
      runtime.lastBazaarNotice = doneMsg;
      pushLog(doneMsg);
      ds.emit('economy:orderMatched', { orderId, wantItem: wItem, wantQty: wQty, receipt });
      pruneAndRefreshContainers('bazaar');
      pruneAndRefreshContainers('pad');
    }, 3100);

    runtime.pendingMatchTimers.set(orderId, timerId);
    return { ok: true, order: newOrder, message: postMsg };
  }

  function cancelMarketOrder(orderId) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    const idx = st.marketOrders.findIndex(o => o && o.id === orderId && o.mine);
    if (idx < 0) return { ok: false, reason: 'not_found', message: '这单已经成交或收摊啦' };

    if (runtime.pendingMatchTimers.has(orderId)) {
      clearTimeout(runtime.pendingMatchTimers.get(orderId));
      runtime.pendingMatchTimers.delete(orderId);
    }

    const od = st.marketOrders[idx];
    st.marketOrders.splice(idx, 1);
    adjustTradableStock(od.giveItem, od.giveQty);
    ensureMarketLiquidity();
    playSfx('click');

    const gMeta = getItemMeta(od.giveItem);
    const msg = `↩️ 收摊成功！放在摊上的 ${gMeta.icon}${gMeta.name}×${od.giveQty} 已经原封不动揣回兜里啦。`;
    runtime.lastBazaarNotice = msg;
    pushLog(msg);
    ds.emit('economy:orderCanceled', { orderId });
    pruneAndRefreshContainers('bazaar');
    return { ok: true, message: msg };
  }

  function pickBestSurplusGiveItem(excludeItem) {
    const candidates = ['leaf', 'wood', 'dew', 'amber', 'potion', 'blueprint'].filter(k => k !== excludeItem);
    let bestKey = candidates[0] || 'leaf';
    let bestStock = -1;
    for (let i = 0; i < candidates.length; i++) {
      const k = candidates[i];
      const stock = getPlayerStock(k);
      if (stock > bestStock) {
        bestStock = stock;
        bestKey = k;
      }
    }
    const giveQty = bestStock >= 2 ? 2 : 1;
    return {
      giveItem: bestKey,
      giveQty,
      stock: Math.max(0, bestStock),
      canAfford: bestStock >= 1,
    };
  }

  function getSmartBazaarSuggestions() {
    const st = getState();
    const builtKiosk = hasBuiltFriendKiosk();
    const woodStock = getPlayerStock('wood');
    const leafStock = getPlayerStock('leaf');
    const bpStock = getPlayerStock('blueprint');
    const potionStock = getPlayerStock('potion');
    const amberStock = getPlayerStock('amber');
    const hasLv2Pad = Boolean(st && Array.isArray(st.pads) && st.pads.some(sl => sl && sl.level === 2));

    const kioskNeedItem = woodStock <= leafStock ? 'wood' : 'leaf';
    const kioskSurplus = pickBestSurplusGiveItem(kioskNeedItem);
    const bpSurplus = pickBestSurplusGiveItem('blueprint');
    const potionSurplus = pickBestSurplusGiveItem('potion');
    const amberSurplus = pickBestSurplusGiveItem('amber');

    return [
      {
        key: 'kiosk_mats',
        title: builtKiosk ? '💌 补齐【兑同心信物】木叶材料' : '💌 求购【盖同心信物小铺】材料',
        desc: builtKiosk
          ? '想多兑几枚 🤝同心信物 加好友？用富余材料秒换木头或绿叶！'
          : `还差一点就能盖起同心小铺（当前 🪵${woodStock} · 🍃${leafStock}）`,
        urgent: !builtKiosk && (woodStock < 2 || leafStock < 2),
        giveItem: kioskSurplus.giveItem,
        giveQty: kioskSurplus.giveQty,
        wantItem: kioskNeedItem,
        wantQty: 2,
        canAfford: kioskSurplus.canAfford,
      },
      {
        key: 'lv3_blueprint',
        title: '📐 求购【升3级小楼手绘升级图纸】',
        desc: `小工坊升满 Lv.3 必备手绘设计图（当前持有 📜×${bpStock}）`,
        urgent: bpStock === 0 && hasLv2Pad,
        giveItem: bpSurplus.giveItem,
        giveQty: bpSurplus.giveQty,
        wantItem: 'blueprint',
        wantQty: 1,
        canAfford: bpSurplus.canAfford,
      },
      {
        key: 'stealth_potion',
        title: '🧪 求购【摸鱼替身药水】（隐身绕鹅）',
        desc: `喝下留假人在 D-08 敲码，真身溜去Skill 基地不怕看门鹅（持有 🧪×${potionStock}）`,
        urgent: potionStock === 0,
        giveItem: potionSurplus.giveItem,
        giveQty: potionSurplus.giveQty,
        wantItem: 'potion',
        wantQty: 1,
        canAfford: potionSurplus.canAfford,
      },
      {
        key: 'rare_amber',
        title: '💎 求购【紫水晶】（盖高阶小楼）',
        desc: `盖好房子与画图纸都能派上用场（当前持有 💎×${amberStock}）`,
        urgent: amberStock === 0,
        giveItem: amberSurplus.giveItem,
        giveQty: amberSurplus.giveQty,
        wantItem: 'amber',
        wantQty: 1,
        canAfford: amberSurplus.canAfford,
      },
    ];
  }

  function quickSmartPostOrder(presetKey, opts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    if (presetKey && typeof presetKey === 'object') {
      opts = presetKey;
      presetKey = presetKey.key || presetKey.preset || 'lv3_blueprint';
    }

    const list = getSmartBazaarSuggestions();
    const chosen = list.find(x => x.key === presetKey) || list[0];
    if (!chosen) return { ok: false, reason: 'invalid_preset', message: '没找到对应的一键挂单方案' };

    const gMeta = getItemMeta(chosen.giveItem);
    const wMeta = getItemMeta(chosen.wantItem);

    if (!chosen.canAfford || getPlayerStock(chosen.giveItem) < chosen.giveQty) {
      playSfx('error');
      const lackMsg = '⚠️ 兜里暂时连 1 个多余材料都没有啦！先去北门大树下捡把木头绿叶，回来点一下就能秒换！';
      runtime.lastBazaarNotice = lackMsg;
      pushLog(lackMsg);
      pruneAndRefreshContainers('bazaar');
      return { ok: false, reason: 'insufficient_stock', message: lackMsg };
    }

    // Zero-threshold instant match by default (`opts.escrow === true` falls back to 3.1s escrow post)
    if (opts.escrow === true) {
      return postMarketOrder(chosen.giveItem, chosen.giveQty, chosen.wantItem, chosen.wantQty);
    }

    if (!adjustTradableStock(chosen.giveItem, -chosen.giveQty)) {
      return { ok: false, reason: 'deduct_failed', message: '扣除换出物品失败' };
    }
    adjustTradableStock(chosen.wantItem, chosen.wantQty);

    ds.batch(s => {
      s.factors.crossFlow = Math.min(100, (s.factors.crossFlow || 70) + 6);
      s.seasonProgress = Math.min(100, (s.seasonProgress || 0) + 4);
    });
    markDaily('workshop_or_social');
    ensureMarketLiquidity();

    const peers = ['搜索组·热心三花猫 #29', '狮城组·夜猫子水獭 #41', '多模态组·闪电柴犬 #63', '基建组·靠谱卡皮巴拉 #18'];
    const peerName = peers[Math.floor(Math.random() * peers.length)];
    const receipt = recordSwapTicket(
      `智能秒换成功：${peerName} 秒接单，换回 ${wMeta.icon}${wMeta.name}×${chosen.wantQty}（给出 ${gMeta.icon}${gMeta.name}×${chosen.giveQty}）`,
      `使用「📌我缺啥一键智能挂单」给出 ${gMeta.icon}${gMeta.name}×${chosen.giveQty}，秒换到 ${wMeta.icon}${wMeta.name}×${chosen.wantQty}`
    );

    playSfx('success');
    spawnFloat(0.50, 0.48, `⚡ 秒换到手 +${chosen.wantQty}${wMeta.icon}!`, '#6ee7b7');
    const msg = `⚡ 智能挂单秒成交！【${peerName}】正缺 ${gMeta.icon}${gMeta.name}，当场跟你换了 ${wMeta.icon}${wMeta.name}×${chosen.wantQty}（小票 ${receipt ? receipt.hash : ''}）！`;
    runtime.lastBazaarNotice = msg;
    pushLog(msg);
    ds.emit('economy:smartMatched', {
      presetKey: chosen.key,
      giveItem: chosen.giveItem,
      giveQty: chosen.giveQty,
      wantItem: chosen.wantItem,
      wantQty: chosen.wantQty,
      receipt,
    });
    pruneAndRefreshContainers('bazaar');
    pruneAndRefreshContainers('pad');
    pruneAndRefreshContainers('forge');
    pruneAndRefreshContainers('friend_kiosk');
    return {
      ok: true,
      presetKey: chosen.key,
      giveItem: chosen.giveItem,
      giveQty: chosen.giveQty,
      wantItem: chosen.wantItem,
      wantQty: chosen.wantQty,
      receipt,
      message: msg,
    };
  }

  // --------------------------------------------------------------------------
  // 5. ACTION-GATED ROYAL STARLIGHT STORE (`👑 南门·皇家星光珍宝殿`)
  // --------------------------------------------------------------------------
  function getBoostCooldownLeftSec() {
    return Math.max(0, Math.ceil((runtime.boostCooldownUntil - Date.now()) / 1000));
  }

  function getClimateActionCount() {
    const ds = getDS();
    const st = getState();
    if (ds && typeof ds.getClimateActionSummary === 'function') {
      try {
        const sumObj = ds.getClimateActionSummary();
        if (sumObj && Number.isFinite(Number(sumObj.coreTargetActions))) {
          return Math.max(0, Math.floor(Number(sumObj.coreTargetActions)));
        }
      } catch (_) {}
    }
    if (ds && typeof ds.getClimateActionCount === 'function') {
      try {
        const c = Number(ds.getClimateActionCount());
        if (Number.isFinite(c) && c >= 0) return Math.floor(c);
      } catch (_) {}
    }
    const stats = st && st.climateActionStats;
    if (typeof stats === 'number' && Number.isFinite(stats)) {
      return Math.max(0, Math.floor(stats));
    }
    if (stats && typeof stats === 'object') {
      const explicitTotal = stats.coreTargetActions ?? stats.total ?? stats.totalActions ?? stats.validActions ?? stats.totalValidActions ?? stats.count;
      if (explicitTotal !== undefined && explicitTotal !== null && Number.isFinite(Number(explicitTotal))) {
        return Math.max(0, Math.floor(Number(explicitTotal)));
      }
      const sum =
        Math.max(0, Math.floor(Number(stats.feedbackCount ?? stats.treeFeedback ?? stats.feedback ?? stats.treeVoice ?? stats.whisper ?? 0) || 0)) +
        Math.max(0, Math.floor(Number(stats.aiShareCount ?? stats.aiShare ?? stats.ai_share ?? stats.aiUpload ?? stats.upload ?? 0) || 0)) +
        Math.max(0, Math.floor(Number(stats.aiReuse ?? stats.ai_reuse ?? stats.reuse ?? 0) || 0)) +
        Math.max(0, Math.floor(Number(stats.pulseVote ?? stats.pulse ?? 0) || 0));
      return sum;
    }
    return Math.max(0, Math.floor(runtime.fallbackClimateActions || 0));
  }

  function getStoreGoodEligibility(goodOrId) {
    const ds = getDS();
    const st = getState();
    const goods = getStoreGoods();
    const good = (goodOrId && typeof goodOrId === 'object')
      ? goodOrId
      : (goods.find(g => g && g.id === String(goodOrId || '').trim()) || null);

    const gid = good ? good.id : String(goodOrId || '').trim();
    const tier = good ? (good.tier || 'daily') : 'daily';
    const fallbackReq = (good && good.actionReq !== undefined && good.actionReq !== null && Number.isFinite(Number(good.actionReq)))
      ? Math.max(0, Math.floor(Number(good.actionReq)))
      : defaultActionReqForGood(tier, gid);
    const fallbackCur = getClimateActionCount();

    let coreElig = null;
    if (ds && typeof ds.checkStoreGoodEligibility === 'function' && gid) {
      try {
        coreElig = ds.checkStoreGoodEligibility(gid);
      } catch (_) {
        coreElig = null;
      }
    }

    const coreReqRaw = coreElig
      ? (coreElig.requiredActions ?? coreElig.actionReq ?? coreElig.required ?? coreElig.targetActions)
      : undefined;
    const coreCurRaw = coreElig
      ? (coreElig.currentActions ?? coreElig.totalActions ?? coreElig.actions ?? coreElig.current ?? coreElig.count)
      : undefined;

    const requiredActions = (coreReqRaw !== undefined && coreReqRaw !== null && Number.isFinite(Number(coreReqRaw)))
      ? Math.max(0, Math.floor(Number(coreReqRaw)))
      : fallbackReq;
    const currentActions = (coreCurRaw !== undefined && coreCurRaw !== null && Number.isFinite(Number(coreCurRaw)))
      ? Math.max(0, Math.floor(Number(coreCurRaw)))
      : fallbackCur;
    const lackActions = Math.max(0, requiredActions - currentActions);
    const actionMet = currentActions >= requiredActions;

    const requiredLevel = normalizePizzaLevel(
      (coreElig && coreElig.requiredLevel) ||
      (good && good.requiredLevel) ||
      defaultRequiredLevelForGood(tier, gid)
    );
    const localLvl = getCurrentPizzaLevel();
    const coreLvl = coreElig && coreElig.currentLevel ? normalizePizzaLevel(coreElig.currentLevel) : 'L1';
    const currentLevel = (PIZZA_LEVEL_ORDER[coreLvl] || 1) > (PIZZA_LEVEL_ORDER[localLvl] || 1)
      ? coreLvl
      : localLvl;
    const levelOk = (PIZZA_LEVEL_ORDER[currentLevel] || 1) >= (PIZZA_LEVEL_ORDER[requiredLevel] || 1);
    const reqLvlMeta = getPizzaLevelMeta(requiredLevel);
    const curLvlMeta = getPizzaLevelMeta(currentLevel);

    const featured = getTodayFeaturedVoucher();
    const effCost = good
      ? (good.id === featured.id ? featured.finalCost : Math.max(1, Number(good.cost) || 100))
      : 100;
    const pts = Math.max(0, Math.floor((st && st.points) || 0));
    const pointsMet = pts >= effCost;
    const lackPoints = Math.max(0, effCost - pts);
    const eligible = pointsMet && actionMet && levelOk;

    return {
      ok: eligible,
      eligible,
      goodId: gid,
      tier,
      cost: effCost,
      points: pts,
      pointsMet,
      pointsOk: pointsMet,
      lackPoints,
      requiredActions,
      actionReq: requiredActions,
      currentActions,
      lackActions,
      missingActions: lackActions,
      actionMet,
      actionsOk: actionMet,
      requiredLevel,
      requiredBadgeKey: reqLvlMeta.badgeKey,
      requiredLevelLabel: reqLvlMeta.badge,
      currentLevel,
      currentBadgeKey: curLvlMeta.badgeKey,
      currentLevelLabel: curLvlMeta.badge,
      levelOk,
      levelMet: levelOk,
    };
  }

  function dismissActionGateToast() {
    if (runtime.actionToastTimer) {
      clearTimeout(runtime.actionToastTimer);
      runtime.actionToastTimer = null;
    }
    if (typeof document !== 'undefined') {
      const el = document.getElementById('diorama-econ-action-toast');
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }
  }

  function jumpToNorthTreeForAction() {
    const ds = getDS();
    dismissActionGateToast();
    if (global.OasisDialogue && typeof global.OasisDialogue.close === 'function') {
      try { global.OasisDialogue.close(); } catch (_) {}
    }
    playSfx('bridge');
    if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
      global.DioramaEngine.switchScene('sanctuary');
    } else if (ds && typeof ds.switchMap === 'function') {
      ds.switchMap('sanctuary');
    }
    const msg = '🌳 已前往【北门·部门世界树】！走近世界树匿名提一条真实建议或心声，即可累计 +1 次兑奖有效共建动作并赚星光！';
    pushLog(msg);
    return { ok: true, targetMap: 'sanctuary', message: msg };
  }

  function jumpToEastMerchantForAction(opts = {}) {
    const ds = getDS();
    dismissActionGateToast();
    playSfx('bridge');
    if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
      global.DioramaEngine.switchScene('workshop');
    } else if (ds && typeof ds.switchMap === 'function') {
      ds.switchMap('workshop');
    }
    let opened = false;
    if (global.OasisDialogue && typeof global.OasisDialogue.openWanderingMerchantDialogue === 'function') {
      try {
        global.OasisDialogue.openWanderingMerchantDialogue({ kind: 'wandering_merchant' }, { tab: 'ai_works' });
        opened = true;
      } catch (_) {}
    }
    if (!opened) {
      opened = openDialogueForEntity({ kind: 'wandering_merchant', tab: 'ai_works' });
    }
    if (!opened) {
      Array.from(mountedContainers.entries()).forEach(([el, meta]) => {
        if (isOwnedActiveContainer(el)) {
          meta.kind = 'bazaar';
          meta.opts = { tab: 'ai_works' };
          rerenderMounted(el, meta);
        }
      });
    }
    const reqLvl = opts && opts.requiredLevel ? normalizePizzaLevel(opts.requiredLevel) : null;
    const reqMeta = reqLvl ? getPizzaLevelMeta(reqLvl) : null;
    const msg = reqMeta
      ? `🐪 已前往【东门基地 · 游走商人老墨】！上传 .zip/.md/.json 工具包种进空田地或分享好方法，即可升至【${reqMeta.badge}】！`
      : '🐪 已前往【东门基地 · 游走商人老墨】！分享实用好方法、上传工具包种进空田地或下载复用同事模板，即可攒经验升级！';
    pushLog(msg);
    return { ok: true, targetMap: 'workshop', merchantTab: 'ai_works', requiredLevel: reqLvl, requiredBadge: reqMeta ? reqMeta.badge : null, message: msg };
  }

  function showActionGateToast(blockInfo) {
    if (typeof document === 'undefined' || !document.body || !blockInfo) return;
    dismissActionGateToast();
    const toast = document.createElement('div');
    toast.id = 'diorama-econ-action-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.style.cssText = [
      'position:fixed',
      'bottom:22px',
      'left:50%',
      'transform:translateX(-50%)',
      'z-index:9999',
      'max-width:min(580px,92vw)',
      'padding:10px 14px',
      'border-radius:12px',
      'background:#182235',
      'border:1px solid rgba(251,191,36,0.52)',
      'box-shadow:0 12px 30px rgba(0,0,0,0.62)',
      'color:#e2e8f0',
      'font-size:12px',
      'line-height:1.45',
    ].join(';');

    const needLvl = blockInfo.levelOk === false;
    const reqMeta = getPizzaLevelMeta(blockInfo.requiredLevel || 'L2');
    const reqBadge = esc(reqMeta.badge);
    const reqBadgeKey = esc(reqMeta.badgeKey);
    const shortName = esc(shortStoreTitle({ name: blockInfo.goodName }));
    const lackAct = Number(blockInfo.lackActions) || 0;
    const reqLine = needLvl && lackAct > 0
      ? `兑换「${shortName}」需达到 ${reqBadge} 且再完成 ${lackAct} 次共建分享`
      : (needLvl
          ? `兑换「${shortName}」需达到 ${reqBadge}`
          : `兑换「${shortName}」还差 ${lackAct || 1} 次共建分享`);

    toast.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <span style="color:#f1f5f9">🔒 ${reqLine}</span>
        <div style="display:inline-flex;align-items:center;gap:8px;flex-shrink:0">
          <button type="button" class="econ-cta-gold" style="padding:4px 10px;font-size:11.5px" data-toast-act="appraise-level" data-req-badge="${reqBadgeKey}">
            🐪 去找东门老墨升级 →
          </button>
          <button type="button" data-toast-act="close" style="appearance:none;background:transparent;border:none;color:#94a3b8;font-size:14px;cursor:pointer;padding:0 3px">✕</button>
        </div>
      </div>
    `;

    toast.addEventListener('click', ev => {
      const b = ev.target && ev.target.closest ? ev.target.closest('[data-toast-act]') : null;
      if (!b) return;
      const a = b.getAttribute('data-toast-act');
      if (a === 'appraise-level') jumpToEastMerchantForAction({ requiredLevel: b.getAttribute('data-req-badge') || 'badge_artisan' });
      else dismissActionGateToast();
    });

    document.body.appendChild(toast);
    runtime.actionToastTimer = setTimeout(() => {
      dismissActionGateToast();
    }, 6500);
  }

  function normalizeStoreTierFilter(rawTier) {
    const raw = String(rawTier || 'all').trim().toLowerCase();
    if (raw === 'daily' || raw === 'day') return 'daily';
    if (raw === 'monthly' || raw === 'month') return 'monthly';
    if (raw === 'premium' || raw === 'half_year' || raw === 'halfyear' || raw === 'annual' || raw === 'yearly') return 'premium';
    return 'all';
  }

  function getStoreTierFilter() {
    return normalizeStoreTierFilter(runtime.storeTierFilter || 'all');
  }

  function setStoreTierFilter(tierId, opts = {}) {
    const valid = normalizeStoreTierFilter(tierId);
    runtime.storeTierFilter = valid;
    if (!opts.silentRefresh) {
      pruneAndRefreshContainers('store');
    }
    return valid;
  }

  // 100% pure goal reader (ZERO Proxy state write during render!)
  function getPinnedStoreGoalIdPure(goodsList) {
    const st = getState();
    const fromState = st && typeof st.pinnedStoreGoalId === 'string' ? st.pinnedStoreGoalId.trim() : '';
    const candidate = fromState || runtime.storeGoalId || '';
    const list = Array.isArray(goodsList) && goodsList.length > 0 ? goodsList : getStoreGoods();
    if (candidate && list.some(g => g && g.id === candidate)) return candidate;
    const primary = pickPrimaryGoalGood(list);
    return primary ? primary.id : 'g_anc_headphone';
  }

  function getPinnedStoreGoal() {
    const st = getState();
    const goods = getStoreGoods();
    const gid = getPinnedStoreGoalIdPure(goods);
    const item = goods.find(g => g && g.id === gid) || pickPrimaryGoalGood(goods) || goods[0];
    const elig = getStoreGoodEligibility(item);
    const unlimitedPts = isUnlimitedStarlight();
    const pts = Math.max(0, Math.floor((st && st.points) || 0));
    const cost = Math.max(1, Number((item && item.cost) || 24000));
    const lackPoints = unlimitedPts ? 0 : Math.max(0, cost - pts);
    const progressPct = unlimitedPts ? 100 : Math.min(100, Math.max(0, Math.floor((pts / cost) * 100)));
    const remainingDays = lackPoints > 0 ? Math.max(1, Math.ceil(lackPoints / 300)) : 0;
    const cleanName = item ? sanitizeVisibleBadgeText(humanize(item.name)) : '旗舰主动降噪耳机';
    const cleanGoalLabel = item ? sanitizeVisibleBadgeText(humanize(item.goalLabel || item.name)) : '旗舰主动降噪耳机';
    const icon = item ? item.icon : '🎧';
    return attachSafeStringify({
      goodId: item ? item.id : 'g_anc_headphone',
      icon,
      name: cleanName,
      goalLabel: cleanGoalLabel,
      cost,
      points: pts,
      lackPoints,
      progressPct,
      remainingDays,
      currentActions: elig.currentActions,
      requiredActions: elig.requiredActions,
      lackActions: elig.lackActions,
      actionMet: elig.actionMet,
      requiredLevel: elig.requiredLevel,
      requiredBadgeKey: elig.requiredBadgeKey,
      requiredLevelLabel: elig.requiredLevelLabel,
      currentLevel: elig.currentLevel,
      currentBadgeKey: elig.currentBadgeKey,
      currentLevelLabel: elig.currentLevelLabel,
      levelOk: elig.levelOk,
      ready: (unlimitedPts || pts >= cost) && elig.actionMet && elig.levelOk,
      summary: lackPoints > 0 || !elig.actionMet || !elig.levelOk
        ? `🎯 当前心愿：${icon} ${cleanGoalLabel}（✨星光 ${formatPointsNum(pts)}/${formatPointsNum(cost)} · 🏅徽章 ${elig.currentLevelLabel} / 需 ${elig.requiredLevelLabel} · 🎯共建动作 ${elig.currentActions}/${elig.requiredActions} 次）`
        : `🎯 当前心愿：${icon} ${cleanGoalLabel}（星光、成长徽章与共建动作全部达标，可凭一次性匿名码立即兑换！）`,
    });
  }

  function pinStoreGoal(goodId, opts = {}) {
    const ds = getDS();
    const st = getState();
    const raw = typeof goodId === 'string' ? goodId.trim() : '';
    if (!raw || raw === '__proto__' || raw === 'constructor' || raw === 'prototype' || /[<>"'`]/.test(raw)) {
      return attachSafeStringify({ ok: false, reason: 'invalid_goal', message: '未找到对应的心愿大奖哦' });
    }
    const goods = getStoreGoods();
    const target = goods.find(g => g && g.id === raw);
    if (!target) {
      return attachSafeStringify({ ok: false, reason: 'not_found', message: '福利商城里没有这件心愿奖品哦' });
    }

    runtime.storeGoalId = target.id;
    if (!runtime.pinningGoalGuard) {
      runtime.pinningGoalGuard = true;
      try {
        if (ds && typeof ds.setPinnedStoreGoal === 'function') {
          ds.setPinnedStoreGoal(target.id);
        } else if (ds && typeof ds.pinStoreGoal === 'function') {
          ds.pinStoreGoal(target.id);
        } else if (ds && st && typeof ds.batch === 'function') {
          ds.batch(s => { s.pinnedStoreGoalId = target.id; });
        } else if (st) {
          st.pinnedStoreGoalId = target.id;
        }
        if (ds && typeof ds.emit === 'function') {
          ds.emit('store:goalPinned', { goodId: target.id, cost: target.cost, source: 'economy' });
        }
      } catch (_) {
      } finally {
        runtime.pinningGoalGuard = false;
      }
    }

    const pts = Math.max(0, Math.floor((st && st.points) || 0));
    const lack = Math.max(0, target.cost - pts);
    const estDays = lack > 0 ? Math.max(1, Math.ceil(lack / 300)) : 0;
    const msg = lack > 0
      ? `🎯 已设为星光心愿：【${target.icon} ${humanize(target.goalLabel || target.name)}】（目标 ✨${formatPointsNum(target.cost)} · 还差 ✨${formatPointsNum(lack)}，按日均 ~300✨ 约 ${estDays} 天打卡可达）！`
      : `🎯 已设为星光心愿：【${target.icon} ${humanize(target.goalLabel || target.name)}】，当前星光已攒够，随时可点「立即兑换」圆梦！`;

    if (!opts.silent) {
      playSfx('choice');
      runtime.lastStoreNotice = msg;
      pushLog(msg);
    }
    if (!opts.silentRefresh) {
      pruneAndRefreshContainers('store');
    }
    return attachSafeStringify({
      ok: true,
      goodId: target.id,
      cost: target.cost,
      lackPoints: lack,
      remainingDays: estDays,
      summary: msg,
      message: msg,
    });
  }

  // v22.0 Daily Featured Office Subsidy Voucher (-30✨ unlimited all-staff discount, dynamically drawn from DS.STORE_GOODS)
  function getTodayFeaturedVoucher(dateOverride) {
    const st = getState();
    const ymd = String(dateOverride || nowSgtYmdStr()).trim();
    const parts = ymd.split('-').map(n => parseInt(n, 10) || 0);
    const y = parts[0] || 2026;
    const m = parts[1] || 11;
    const d = parts[2] || 25;
    const goods = getStoreGoods();
    const dailyPool = goods.filter(g => g && g.tier === 'daily' && g.id !== 'g_potion' && g.id !== 'g_boost' && Number(g.cost) >= 60);
    const pool = dailyPool.length > 0 ? dailyPool : FEATURED_VOUCHER_ROTATION;
    const rotIdx = Math.abs(y * 372 + m * 31 + d) % pool.length;
    const rawFeat = pool[rotIdx] || pool[0];
    const subsidy = 30;
    const originalCost = Math.max(40, Number(rawFeat.originalCost ?? rawFeat.cost ?? 110));
    const finalCost = Math.max(10, originalCost - subsidy);
    const cleanName = sanitizeVisibleBadgeText(humanize(rawFeat.name));
    const cleanDesc = sanitizeVisibleBadgeText(humanize(rawFeat.desc || '全员暖心补贴立减 30✨，凭一次性匿名兑换码自助领奖！'));
    const cleanVenueHint = sanitizeVisibleBadgeText(humanize(rawFeat.venueHint || '凭一次性匿名兑换码（ANON-OASIS-XXXX）至市场品牌自助礼柜或小程序领奖，绝不反查实名'));
    const pts = Math.floor((st && st.points) || 0);
    const unlimitedPts = isUnlimitedStarlight();
    const summary = `🌟 今日暖心福利补贴款：【${rawFeat.icon || '☕'} ${cleanName}】原价 ✨${originalCost}，全员不限量立减 ${subsidy}✨，特惠仅需 ✨${finalCost}！`;
    return attachSafeStringify({
      id: rawFeat.id,
      goodId: rawFeat.id,
      dateKey: ymd,
      rotationIndex: rotIdx,
      icon: rawFeat.icon || '☕',
      name: cleanName,
      title: cleanName,
      desc: cleanDesc,
      venueHint: cleanVenueHint,
      codePrefix: rawFeat.codePrefix || 'ANON-OASIS',
      originalCost,
      baseCost: originalCost,
      subsidy,
      discount: subsidy,
      cost: finalCost,
      finalCost,
      unlimited: true,
      canAfford: unlimitedPts || pts >= finalCost,
      playerPoints: pts,
      summary,
      message: summary,
      text: summary,
    });
  }

  function redeemTodayFeaturedVoucher() {
    const feat = getTodayFeaturedVoucher();
    return redeemStoreItem(feat.id);
  }

  function showRoyalRedeemCelebrationModal(payload = {}) {
    if (typeof document === 'undefined' || !document.body) return;
    ensureCozyEconomyStyles();
    const existing = document.getElementById('oasis-redeem-code-modal');
    if (existing) existing.remove();

    const kind = payload.grantType || 'physical_voucher';
    const item = payload.item || {};
    const voucher = payload.voucher || null;
    const codeStr = voucher ? String(voucher.code || makeAnonymousClaimCode()) : '';

    const modal = document.createElement('div');
    modal.id = 'oasis-redeem-code-modal';
    modal.className = 'oasis-redeem-modal-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', '皇室星辉圣殿兑换贺礼');

    let bodyInner = '';
    if (kind === 'legendary_pet_ticket') {
      const cnt = Math.max(1, Number(payload.grantCount) || 1);
      const totalNow = Number(payload.tickets) || cnt;
      bodyInner = `
        <div style="font-size:46px;line-height:1">📜✨</div>
        <div style="font-size:18px;font-weight:900;color:#FEF08A">${esc(item.name || `传说级 SR/SSR 宠物自制券 ×${cnt}`)}</div>
        <div style="padding:12px 14px;border-radius:14px;background:rgba(254,243,199,0.14);border:1.5px solid #F59E0B;color:#FDE68A;font-size:13px;font-weight:800;line-height:1.55">
          👑 已入库 <b>+${cnt} 张</b>传说契约券（当前共持有 <b>×${totalNow}</b>）！<br>支持上传任意 <code>.zip</code> 源码包或输入角色名，100% 保底锻造 <b>SR / SSR</b> 传说像素神宠！
        </div>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:4px">
          <button type="button" class="royal-bag-jump-btn" id="oasis-celeb-go-forge-btn">🔮 立即去源码锻造神宠</button>
          <button type="button" class="econ-chip-btn" id="oasis-celeb-open-bag-btn" style="background:#FFF8EA;color:#1E1B18;border:2px solid #D4AF37;font-weight:900;padding:8px 16px">🎒 打开背包查看</button>
        </div>
      `;
    } else if (kind === 'legendary_outfit') {
      const outfitId = String(payload.outfitId || item.outfitId || 'outfit_091');
      bodyInner = `
        <div style="font-size:46px;line-height:1">${esc(item.icon || '👑')}✨</div>
        <div style="font-size:18px;font-weight:900;color:#FEF08A">${esc(item.name || '5★ 皇室传说特效神装')}</div>
        <div style="padding:12px 14px;border-radius:14px;background:rgba(168,85,247,0.20);border:1.5px solid #E879F9;color:#FAE8FF;font-size:13px;font-weight:800;line-height:1.55">
          👑 永久解锁 5★ 皇室典藏神装（<code>${esc(outfitId)}</code>）！穿戴后在全地图自带璀璨流光羽翼/飞剑光环特效！
        </div>
        <div id="oasis-celeb-equip-status" style="font-size:12.5px;font-weight:900;color:#86EFAC;min-height:18px"></div>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:2px">
          <button type="button" class="royal-bag-jump-btn" id="oasis-celeb-equip-outfit-btn" data-outfit-id="${esc(outfitId)}">✨ 立即穿戴神装</button>
          <button type="button" class="econ-chip-btn" id="oasis-celeb-open-bag-btn" style="background:#FFF8EA;color:#1E1B18;border:2px solid #D4AF37;font-weight:900;padding:8px 16px">🎒 打开背包查看</button>
        </div>
      `;
    } else {
      bodyInner = `
        <div style="font-size:42px;line-height:1">${esc((voucher && voucher.icon) || item.icon || '🎁')}</div>
        <div style="font-size:17.5px;font-weight:900;color:#FEF08A">${esc((voucher && voucher.name) || item.name || '绿洲实物好礼')}</div>
        <div class="oasis-redeem-code-box" id="oasis-redeem-code-text">${esc(codeStr)}</div>
        <div style="padding:10px 12px;border-radius:12px;background:#DCFCE7;border:2px solid #166534;color:#14532D;font-size:12.5px;font-weight:800;line-height:1.5">
          🔒 唯一匿名兑换码已存入背包 · 线下凭此码找行政/BP 领奖，全程不问姓名工号！
        </div>
        <div id="oasis-redeem-copy-status" style="font-size:12px;font-weight:800;color:#86EFAC;min-height:16px"></div>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
          <button type="button" class="royal-bag-jump-btn" id="oasis-redeem-copy-btn">📋 一键复制兑换码</button>
          <button type="button" class="econ-chip-btn" id="oasis-celeb-open-bag-btn" style="background:#FFF8EA;color:#1E1B18;border:2px solid #D4AF37;font-weight:900;padding:8px 15px">🎒 在背包复制兑换码</button>
        </div>
      `;
    }

    modal.innerHTML = `
      <div class="oasis-redeem-modal-card" onclick="event.stopPropagation()" style="background:linear-gradient(160deg,#0F172A 0%,#172554 55%,#1E1B4B 100%);border:3px solid #D4AF37;color:#FFFBEB;box-shadow:0 0 0 2px #1E1B18,0 20px 50px rgba(0,0,0,0.65)">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:10px;border-bottom:1.5px dashed rgba(212,175,55,0.45)">
          <b style="font-size:16.5px;color:#FDE68A">👑 皇室星辉兑奖圣殿 · 兑换成功</b>
          <button type="button" class="econ-chip-btn" id="oasis-redeem-close-x" style="background:rgba(255,255,255,0.12);color:#FFFBEB;border-color:rgba(212,175,55,0.5)">收起 ×</button>
        </div>
        ${bodyInner}
      </div>
    `;

    const closeModal = () => { modal.remove(); };
    modal.addEventListener('click', closeModal);
    document.body.appendChild(modal);
    document.getElementById('oasis-redeem-close-x')?.addEventListener('click', closeModal);
    document.getElementById('oasis-redeem-copy-btn')?.addEventListener('click', () => {
      safeCopy(codeStr);
      playSfx('choice');
      const stEl = document.getElementById('oasis-redeem-copy-status');
      if (stEl) stEl.textContent = `✅ 已复制兑换码 ${codeStr}！`;
    });
    document.getElementById('oasis-celeb-equip-outfit-btn')?.addEventListener('click', ev => {
      const oid = ev.currentTarget.getAttribute('data-outfit-id') || 'outfit_091';
      const ds = getDS();
      if (ds && typeof ds.equipOutfit === 'function') ds.equipOutfit(oid);
      if (global.DioramaWardrobe && typeof global.DioramaWardrobe.equipOutfit === 'function') {
        try { global.DioramaWardrobe.equipOutfit(oid, { force: true }); } catch (_) {}
      }
      playSfx('reward');
      const stEl = document.getElementById('oasis-celeb-equip-status');
      if (stEl) stEl.textContent = '✨ 已穿戴该 5★ 传说神装！走出圣殿即可展现流光羽翼/飞剑光环！';
      pruneAndRefreshContainers('store', { force: true });
    });
    document.getElementById('oasis-celeb-go-forge-btn')?.addEventListener('click', () => {
      closeModal();
      closeGachaStoreModal();
      if (global.OasisBackpackUI && typeof global.OasisBackpackUI.openPetHub === 'function') {
        global.OasisBackpackUI.openPetHub('forge', { useLegendaryTicket: true });
      } else if (global.OasisModules && global.OasisModules.GachaCinema && typeof global.OasisModules.GachaCinema.openLegendaryPetForgeModal === 'function') {
        global.OasisModules.GachaCinema.openLegendaryPetForgeModal();
      }
    });
    document.getElementById('oasis-celeb-open-bag-btn')?.addEventListener('click', () => {
      closeModal();
      closeGachaStoreModal();
      const targetTab = kind === 'legendary_outfit' ? 'outfits' : 'vouchers';
      if (global.OasisBackpackUI && typeof global.OasisBackpackUI.openBackpack === 'function') {
        global.OasisBackpackUI.openBackpack(targetTab);
      }
    });
  }

  function showRedeemCodeModal(voucher) {
    return showRoyalRedeemCelebrationModal({ grantType: 'physical_voucher', voucher, item: voucher });
  }

  function redeemMvpPhysicalReward(goodId) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return attachSafeStringify({ ok: false, reason: 'no_state', message: '状态未就绪' });

    const resolvedId = String(goodId || '').trim();
    const goods = getStoreGoods();
    const item = goods.find(g => g.id === resolvedId);
    if (!item) {
      return attachSafeStringify({ ok: false, reason: 'invalid_good', message: '皇室星辉兑奖圣殿中没有这件臻品哦' });
    }

    const cleanItemName = sanitizeVisibleBadgeText(humanize(item.name));
    const effectiveCost = Math.max(1, Math.floor(Number(item.cost) || 400));
    const curPts = Math.max(0, Math.floor(Number(st.points) || 0));
    const unlimitedPts = isUnlimitedStarlight();
    const category = resolveStoreGoodCategory(item);

    // Already owned check for 5★ Legendary Outfits
    if ((category === 'outfits' || item.grantType === 'legendary_outfit') && item.outfitId && typeof ds.isOutfitUnlocked === 'function' && ds.isOutfitUnlocked(item.outfitId)) {
      if (typeof ds.equipOutfit === 'function') ds.equipOutfit(item.outfitId);
      playSfx('reward');
      const msg = `✨ 你已拥有【${cleanItemName}】，已为你立即穿戴上身！`;
      runtime.lastStoreNotice = msg;
      pruneAndRefreshContainers('store', { force: true });
      refreshRoyalPalaceModalIfOpen();
      return attachSafeStringify({ ok: true, alreadyOwned: true, goodId: item.id, outfitId: item.outfitId, message: msg });
    }

    if (item.stock !== undefined && item.stock <= 0) {
      playSfx('error');
      const msg = `⚠️ 【${cleanItemName}】本批库存已兑完，挑一件其他好礼吧～`;
      runtime.lastStoreNotice = msg;
      pruneAndRefreshContainers('store', { force: true });
      refreshRoyalPalaceModalIfOpen();
      return attachSafeStringify({ ok: false, reason: 'out_of_stock', message: msg });
    }

    if (!unlimitedPts && curPts < effectiveCost) {
      playSfx('error');
      const lack = effectiveCost - curPts;
      const msg = `⚠️ 星光余额还差 ✨${formatPointsNum(lack)}！兑换【${cleanItemName}】需 ✨${formatPointsNum(effectiveCost)}（当前 ✨${formatPointsNum(curPts)}），去世界树留言或去本部门 Skill 基地上传 Skill 就能快速攒满！`;
      runtime.lastStoreNotice = msg;
      pushLog(msg);
      if (global.DioramaUI && typeof global.DioramaUI.showWhisper === 'function') {
        try { global.DioramaUI.showWhisper(msg); } catch (_) {}
      }
      pruneAndRefreshContainers('store', { force: true });
      refreshRoyalPalaceModalIfOpen();
      return attachSafeStringify({ ok: false, reason: 'insufficient_points', requiredPoints: effectiveCost, lackPoints: lack, message: msg });
    }

    // 1. Virtual Prestige Grant: 📜 Legendary SR/SSR Pet DIY Ticket
    if (category === 'tickets' || item.grantType === 'legendary_pet_ticket') {
      if (!unlimitedPts) {
        if (typeof ds.spendPoints === 'function') ds.spendPoints(effectiveCost, 'palace_ticket_redeem');
        else ds.addPoints(-effectiveCost, 'palace_ticket_redeem');
      }
      const grantCount = Math.max(1, Math.floor(Number(item.grantCount) || 1));
      const nextTickets = (typeof ds.addLegendaryPetTicket === 'function')
        ? ds.addLegendaryPetTicket(grantCount)
        : grantCount;
      markDaily('workshop_or_social');
      playSfx('success');
      spawnFloat(0.50, 0.34, `📜 +${grantCount} 传说宠物自制券!`, '#FACC15');
      try {
        if (!ds._oasisBpSubscribed && global.OasisBackpackUI && typeof global.OasisBackpackUI.recordRewardDrop === 'function') {
          global.OasisBackpackUI.recordRewardDrop({
            dedupeKey: `palace_ticket_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            id: 'legendary_pet_ticket',
            goodId: item.id || 'legendary_pet_ticket',
            stackGroup: 'palace:legendary_pet_ticket',
            kind: 'legendary_pet_ticket',
            rarity: 'SSR',
            icon: item.icon || '📜',
            name: cleanItemName,
            count: grantCount,
            ownedQty: nextTickets,
            source: '👑 皇室兑奖圣殿',
          });
        }
      } catch (_) {}
      const msg = `🎉 兑换成功！获得【${cleanItemName}】（当前共持有 📜×${nextTickets} 张传说自制券）！`;
      runtime.lastStoreNotice = msg;
      pushLog(msg);
      ds.emit('economy:redeemed', { goodId: item.id, grantType: 'legendary_pet_ticket', grantCount, tickets: nextTickets, cost: effectiveCost });
      pruneAndRefreshContainers('store', { force: true });
      refreshRoyalPalaceModalIfOpen();
      showRoyalRedeemCelebrationModal({ grantType: 'legendary_pet_ticket', item, grantCount, tickets: nextTickets });
      return attachSafeStringify({ ok: true, goodId: item.id, grantType: 'legendary_pet_ticket', grantCount, tickets: nextTickets, cost: effectiveCost, message: msg });
    }

    // 2. Virtual Prestige Grant: 👑 5★ Legendary Outfit
    if ((category === 'outfits' || item.grantType === 'legendary_outfit') && item.outfitId) {
      if (!unlimitedPts) {
        if (typeof ds.spendPoints === 'function') ds.spendPoints(effectiveCost, 'palace_outfit_redeem');
        else ds.addPoints(-effectiveCost, 'palace_outfit_redeem');
      }
      try {
        if (typeof ds.recordEarnedOutfitId === 'function') {
          ds.recordEarnedOutfitId(item.outfitId);
        } else if (global.localStorage && typeof global.localStorage.getItem === 'function') {
          const rawEarned = global.localStorage.getItem('oasis_earned_outfits_v1');
          const earnedArr = rawEarned ? JSON.parse(rawEarned) : [];
          const cleanArr = Array.isArray(earnedArr) ? earnedArr.slice() : [];
          if (!cleanArr.includes(item.outfitId)) {
            cleanArr.push(item.outfitId);
            global.localStorage.setItem('oasis_earned_outfits_v1', JSON.stringify(cleanArr));
          }
        }
      } catch (_) {}
      if (typeof ds.unlockOutfit === 'function') {
        ds.unlockOutfit(item.outfitId, { free: true, autoEquip: true, source: 'palace_store' });
      }
      if (global.DioramaWardrobe && typeof global.DioramaWardrobe.unlockOutfit === 'function') {
        try { global.DioramaWardrobe.unlockOutfit(item.outfitId, { source: 'palace_store' }); } catch (_) {}
      }
      markDaily('workshop_or_social');
      playSfx('success');
      spawnFloat(0.20, 0.44, `👑 解锁5★传说神装!`, '#E879F9');
      try {
        if (global.OasisBackpackUI && typeof global.OasisBackpackUI.recordRewardDrop === 'function') {
          global.OasisBackpackUI.recordRewardDrop({
            dedupeKey: `outfit:${item.outfitId}`,
            id: item.outfitId,
            goodId: item.id,
            kind: 'outfit',
            rarity: 'SSR',
            icon: item.icon || '👑',
            name: cleanItemName,
            outfitId: item.outfitId,
            source: '👑 皇室兑奖圣殿',
          });
        }
      } catch (_) {}
      const msg = `👑 兑换成功！永久解锁并穿戴 5★ 传说神装【${cleanItemName}】，已收入星光珍藏背包！`;
      runtime.lastStoreNotice = msg;
      pushLog(msg);
      ds.emit('economy:redeemed', { goodId: item.id, grantType: 'legendary_outfit', outfitId: item.outfitId, cost: effectiveCost });
      pruneAndRefreshContainers('store', { force: true });
      refreshRoyalPalaceModalIfOpen();
      showRoyalRedeemCelebrationModal({ grantType: 'legendary_outfit', item, outfitId: item.outfitId });
      return attachSafeStringify({ ok: true, goodId: item.id, grantType: 'legendary_outfit', outfitId: item.outfitId, cost: effectiveCost, message: msg });
    }

    // 3. Utility Props (`g_potion` / `g_boost`)
    if (resolvedId === 'g_potion' || item.grantType === 'potion') {
      if (!unlimitedPts) {
        if (typeof ds.spendPoints === 'function') ds.spendPoints(effectiveCost, 'store_redeem');
        else ds.addPoints(-effectiveCost, 'store_redeem');
      }
      let nextPotions = Math.max(0, Math.floor(Number(st.potions) || 0)) + 1;
      if (typeof ds.batch === 'function') {
        ds.batch(s => {
          s.potions = Math.max(0, Math.floor(Number(s.potions) || 0)) + 1;
          nextPotions = s.potions;
        });
      } else {
        st.potions = nextPotions;
      }
      playSfx('astral');
      spawnFloat(0.50, 0.34, `+1 🧪摸鱼替身药水 (×${nextPotions})!`, '#c4b5fd');
      try {
        if (global.OasisBackpackUI && typeof global.OasisBackpackUI.recordRewardDrop === 'function') {
          global.OasisBackpackUI.recordRewardDrop({
            dedupeKey: `palace_potion_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            id: 'g_potion',
            goodId: 'g_potion',
            stackGroup: 'palace:g_potion',
            kind: 'prop',
            rarity: 'R',
            icon: '🧪',
            name: cleanItemName,
            count: 1,
            ownedQty: nextPotions,
            source: '👑 皇室兑奖圣殿',
          });
        }
      } catch (_) {}
      const msg = `🧪 兑换成功！已收入随身背包（当前持有 🧪×${nextPotions} 瓶）！`;
      runtime.lastStoreNotice = msg;
      pushLog(msg);
      ds.emit('economy:redeemed', { goodId: item.id, grantType: 'potion', potions: nextPotions, cost: effectiveCost });
      pruneAndRefreshContainers('store', { force: true });
      refreshRoyalPalaceModalIfOpen();
      return attachSafeStringify({ ok: true, goodId: item.id, grantType: 'potion', potions: nextPotions, cost: effectiveCost, message: msg });
    }

    if (resolvedId === 'g_boost' || item.grantType === 'boost') {
      const curRate = ds.calcHourlyRate();
      if (curRate <= 0) {
        playSfx('error');
        const msg = '⚠️ 本部门基地还没盖小工坊呢！先去盖至少 1 栋房子再来拧加速发条吧。';
        runtime.lastStoreNotice = msg;
        pruneAndRefreshContainers('store', { force: true });
        refreshRoyalPalaceModalIfOpen();
        return attachSafeStringify({ ok: false, reason: 'no_buildings', message: msg });
      }
      if (!unlimitedPts) {
        if (typeof ds.spendPoints === 'function') ds.spendPoints(effectiveCost, 'store_redeem');
        else ds.addPoints(-effectiveCost, 'store_redeem');
      }
      const todayYmd = nowSgtYmdStr();
      let nextBoostCount = (st.dailyBoostDate === todayYmd ? Math.max(0, Number(st.dailyBoostCount) || 0) : 0) + 1;
      let nextBoostTotal = Math.max(0, Number(st.boostUsedTotal) || 0) + 1;
      if (typeof ds.batch === 'function') {
        ds.batch(s => {
          s.dailyBoostDate = todayYmd;
          s.dailyBoostCount = nextBoostCount;
          s.boostUsedTotal = nextBoostTotal;
        });
      } else {
        st.dailyBoostDate = todayYmd;
        st.dailyBoostCount = nextBoostCount;
        st.boostUsedTotal = nextBoostTotal;
      }
      runtime.boostCooldownUntil = Date.now() + 60000;
      const yieldBoost = Math.min(120, Math.max(75, curRate));
      ds.addPoints(yieldBoost, 'store_boost');
      playSfx('reward');
      try {
        if (global.OasisBackpackUI && typeof global.OasisBackpackUI.recordRewardDrop === 'function') {
          global.OasisBackpackUI.recordRewardDrop({
            dedupeKey: `palace_boost_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            id: 'g_boost',
            goodId: 'g_boost',
            stackGroup: 'palace:g_boost',
            kind: 'prop',
            rarity: 'R',
            icon: item.icon || '⚡',
            name: cleanItemName,
            count: 1,
            ownedQty: nextBoostTotal,
            source: '👑 皇室兑奖圣殿',
          });
        }
      } catch (_) {}
      const msg = `⚡ 小院加速发条生效（累计已用 ×${nextBoostTotal}）！立即收获 +${yieldBoost}✨！`;
      runtime.lastStoreNotice = msg;
      ds.emit('economy:redeemed', { goodId: item.id, grantType: 'boost', boostUsedTotal: nextBoostTotal, cost: effectiveCost });
      pruneAndRefreshContainers('store', { force: true });
      refreshRoyalPalaceModalIfOpen();
      return attachSafeStringify({ ok: true, goodId: item.id, grantType: 'boost', boostUsedTotal: nextBoostTotal, cost: effectiveCost, message: msg });
    }

    // 4. Real-World Physical Gift -> Unique Anonymous OASIS-XXXX-XXXX Claim Code
    const finalizePhysicalVoucher = (serverCode = '') => {
      runtime.redeemPendingId = '';
      runtime.storeActionGateBlock = null;
      dismissActionGateToast();

      if (!unlimitedPts) {
        if (typeof ds.spendPoints === 'function') ds.spendPoints(effectiveCost, 'store_redeem');
        else ds.addPoints(-effectiveCost, 'store_redeem');
      }
      markDaily('workshop_or_social');

      const code = serverCode || makeAnonymousClaimCode();
      const venueHint = '线下凭此码找行政/BP 领奖，全程不问姓名工号！';
      let voucher = {
        id: 'v_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        goodId: item.id,
        tier: item.tier || 'daily',
        icon: item.icon || '🎁',
        name: cleanItemName,
        cost: effectiveCost,
        originalCost: effectiveCost,
        subsidyApplied: 0,
        code,
        anonymousClaim: true,
        unlinkableClaimCode: true,
        ts: `${nowSgtYmdStr()} ${nowSgtTimeStr()}`,
        used: false,
        usedAt: '',
        desc: venueHint,
        venueHint,
      };

      let storedViaCore = false;
      if (typeof ds.addVoucherToWallet === 'function') {
        try {
          const added = ds.addVoucherToWallet(voucher);
          if (added && added.voucher) {
            voucher = Object.assign({}, voucher, added.voucher, { code });
            storedViaCore = true;
          }
        } catch (_) {}
      }
      if (!storedViaCore) {
        ds.batch(s => {
          if (!Array.isArray(s.voucherWallet)) s.voucherWallet = [];
          if (!s.voucherWallet.some(x => x && (x.id === voucher.id || x.code === voucher.code))) {
            s.voucherWallet.unshift(Object.assign({}, voucher));
            if (s.voucherWallet.length > 48) s.voucherWallet.length = 48;
          }
        });
      }
      runtime.redeemedVouchers.unshift(voucher);
      if (runtime.redeemedVouchers.length > 48) runtime.redeemedVouchers.length = 48;

      try {
        if (global.OasisBackpackUI && typeof global.OasisBackpackUI.recordRewardDrop === 'function') {
          global.OasisBackpackUI.recordRewardDrop({
            id: `drop_voucher_${code}`,
            kind: 'voucher',
            rarity: effectiveCost >= 5000 ? 'SSR' : (effectiveCost >= 1500 ? 'SR' : 'S'),
            icon: item.icon || '🎁',
            name: cleanItemName,
            code,
            source: 'palace',
          });
        }
      } catch (_) {}

      tryUnlockAchievement('kopitiam_vip');
      playSfx('success');
      spawnFloat(0.50, 0.34, `🎟️ 已生成唯一兑换码 ${item.icon}!`, '#6ee7b7');
      const msg = `🎉 兑换成功！【${item.icon} ${cleanItemName}】唯一兑换码：${code}（线下凭此码找行政/BP 领奖，全程不问姓名工号！）`;
      runtime.lastStoreNotice = msg;
      pushLog(msg);
      ds.emit('economy:redeemed', { goodId: item.id, cost: effectiveCost, voucher });
      pruneAndRefreshContainers('store', { force: true });
      refreshRoyalPalaceModalIfOpen();
      showRoyalRedeemCelebrationModal({ grantType: 'physical_voucher', voucher, item });
      return attachSafeStringify({ ok: true, goodId: item.id, cost: effectiveCost, code, voucher, summary: msg, message: msg });
    };

    if (!canUseOasisApi()) {
      return finalizePhysicalVoucher('');
    }

    runtime.redeemPendingId = resolvedId;
    pruneAndRefreshContainers('store', { force: true });
    refreshRoyalPalaceModalIfOpen();

    return (async () => {
      let serverCode = '';
      try {
        const res = await global.fetch(oasisApiUrl('/api/oasis/rewards/redeem'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            peerId: resolveCurrentMvpPeerId(),
            deptId: (typeof ds.getMyDeptId === 'function' ? ds.getMyDeptId() : 'dept_agent') || 'dept_agent',
            rewardId: item.id,
            goodId: item.id,
            title: cleanItemName,
            cost: effectiveCost,
            currentPoints: unlimitedPts ? Math.max(curPts, effectiveCost) : curPts,
          }),
        });
        let data = null;
        try { data = await res.json(); } catch (_) { data = null; }
        if (!res.ok && res.status >= 400 && res.status < 500 && data && data.ok === false) {
          runtime.redeemPendingId = '';
          playSfx('error');
          const errMsg = String(data.message || data.error || '⚠️ 兑换未通过校验，请确认星光余额与库存。');
          runtime.lastStoreNotice = errMsg;
          pruneAndRefreshContainers('store', { force: true });
          refreshRoyalPalaceModalIfOpen();
          return attachSafeStringify({ ok: false, reason: data.error || 'server_rejected', message: errMsg });
        }
        if (res.ok && data) {
          serverCode = String(data.code || data.redeemCode || data.voucherCode || data.claimCode || '').trim();
          if (Number.isFinite(Number(data.remainingStock))) {
            item.stock = Math.max(0, Math.floor(Number(data.remainingStock)));
          }
        }
      } catch (_) {}
      return finalizePhysicalVoucher(serverCode);
    })();
  }

  function redeemStoreItem(goodId) {
    if (global.OASIS_MVP_MODE) {
      return redeemMvpPhysicalReward(goodId);
    }
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return attachSafeStringify({ ok: false, reason: 'no_state', message: '状态未就绪' });

    const featured = getTodayFeaturedVoucher();
    const resolvedId = (!goodId || goodId === 'featured' || goodId === 'today_featured')
      ? featured.id
      : String(goodId).trim();

    const goods = getStoreGoods();
    const item = goods.find(g => g.id === resolvedId);
    if (!item) return attachSafeStringify({ ok: false, reason: 'invalid_good', message: '皇家星光珍宝殿没有这件奖品哦' });
    if (
      item.category === 'tickets' ||
      item.category === 'outfits' ||
      item.grantType === 'legendary_pet_ticket' ||
      item.grantType === 'legendary_outfit'
    ) {
      return redeemMvpPhysicalReward(resolvedId);
    }

    const isFeaturedToday = resolvedId === featured.id;
    const effectiveCost = isFeaturedToday ? featured.finalCost : item.cost;
    const elig = getStoreGoodEligibility(item);
    const cleanItemName = sanitizeVisibleBadgeText(humanize(item.name));

    // v22.0 Anti-Idle Dual Gate: Growth Achievement Badge + Valid Co-Creation Actions
    if (!elig.levelOk || (elig.requiredActions > 0 && !elig.actionMet)) {
      playSfx('click');
      const curPtsNow = Math.floor(st.points || 0);
      const ptsTail = curPtsNow < effectiveCost
        ? `（当前星光 ✨${formatPointsNum(curPtsNow)}/${formatPointsNum(effectiveCost)}）`
        : '（你的 ✨星光积分已备齐，达成双门槛即可凭一次性匿名码秒兑！）';
      let gateMsg = '';
      if (!elig.levelOk && !elig.actionMet) {
        gateMsg = `🏅 仅靠攒积分或倒腾建材不能直接换重磅品牌周边！兑换【${item.icon} ${cleanItemName}】需：① 通过 AI 实践与 Skill/Rules/Memory 资产共建点亮【${elig.requiredLevelLabel}】（当前 ${elig.currentLevelLabel}）；② 累计满 ${elig.requiredActions} 次有效共建动作（还差 ${elig.lackActions} 次）${ptsTail}！`;
      } else if (!elig.levelOk) {
        gateMsg = `🏅 你的有效共建动作已达标！仅靠攒积分或倒腾建材不能直接换重磅品牌周边，兑换【${item.icon} ${cleanItemName}】还需通过 AI 实践与 Skill/Rules/Memory 资产共建点亮【${elig.requiredLevelLabel}】（当前 ${elig.currentLevelLabel}）${ptsTail}。点下方去找东门老墨上传实践或资产包即可点亮！`;
      } else {
        gateMsg = `🎯 兑换【${item.icon} ${cleanItemName}】还差 ${elig.lackActions} 次「有效共建动作」（当前 ${elig.currentActions}/${elig.requiredActions} 次，【${elig.currentLevelLabel}】已达标✓）${ptsTail}！去「🌳 北门世界树发声」匿名提真实建议，或找「🐪 东门游走商人」上传 Skill/Rules/Memory 资产包与复用同事作品即可解锁！`;
      }
      const blockInfo = {
        goodId: resolvedId,
        goodName: cleanItemName,
        icon: item.icon,
        currentActions: elig.currentActions,
        requiredActions: elig.requiredActions,
        lackActions: elig.lackActions,
        requiredLevel: elig.requiredLevel,
        requiredBadgeKey: elig.requiredBadgeKey,
        requiredLevelLabel: elig.requiredLevelLabel,
        currentLevel: elig.currentLevel,
        currentBadgeKey: elig.currentBadgeKey,
        currentLevelLabel: elig.currentLevelLabel,
        levelOk: elig.levelOk,
        actionMet: elig.actionMet,
        message: gateMsg,
      };
      runtime.storeActionGateBlock = blockInfo;
      runtime.lastStoreNotice = gateMsg;
      pushLog(gateMsg);
      showActionGateToast(blockInfo);
      if (typeof ds.emit === 'function') {
        ds.emit('store:actionGateBlocked', blockInfo);
      }
      pruneAndRefreshContainers('store');
      return attachSafeStringify({
        ok: false,
        reason: !elig.levelOk ? 'insufficient_level' : 'insufficient_actions',
        blockedByActionGate: !elig.actionMet,
        blockedByLevelGate: !elig.levelOk,
        levelOk: elig.levelOk,
        requiredLevel: elig.requiredLevel,
        requiredBadge: elig.requiredLevelLabel,
        currentLevel: elig.currentLevel,
        currentBadge: elig.currentLevelLabel,
        goodId: resolvedId,
        currentActions: elig.currentActions,
        requiredActions: elig.requiredActions,
        lackActions: elig.lackActions,
        missingActions: elig.lackActions,
        jumpTargets: [
          ...(!elig.levelOk ? [{ action: 'jump-east-merchant-appraise', label: `🐪 去找东门老墨提交实践/资产包点亮 ${elig.requiredLevelLabel}`, map: 'workshop' }] : []),
          { action: 'jump-north-tree', label: '🌳 北门世界树发声', map: 'sanctuary' },
          { action: 'jump-east-merchant', label: '🐪 东门游走商人传资产包', map: 'workshop' },
        ],
        summary: gateMsg,
        message: gateMsg,
      });
    }

    if (resolvedId === 'g_boost') {
      const todayYmd = nowSgtYmdStr();
      const usedToday = st.dailyBoostDate === todayYmd ? Math.max(0, Number(st.dailyBoostCount) || 0) : 0;
      if (usedToday >= 2) {
        playSfx('error');
        const msg = '⏳ 今日基地发条已拧满 2/2 次啦，明天早安打卡后再来给小楼加速吧！';
        runtime.lastStoreNotice = msg;
        pushLog(msg);
        pruneAndRefreshContainers('store');
        return attachSafeStringify({ ok: false, reason: 'daily_boost_limit', message: msg });
      }
      const cd = getBoostCooldownLeftSec();
      if (cd > 0) {
        playSfx('error');
        const msg = `⏳ 加速发条刚拧过，让齿轮歇 ${cd} 秒再拧下一次吧！`;
        runtime.lastStoreNotice = msg;
        pushLog(msg);
        pruneAndRefreshContainers('store');
        return attachSafeStringify({ ok: false, reason: 'boost_cooldown', cooldownSec: cd, message: msg });
      }
      const curRate = ds.calcHourlyRate();
      if (curRate <= 0) {
        playSfx('error');
        const msg = '⚠️ 东门基地还没盖房子呢！先去盖至少 1 栋小楼再来拧加速发条吧。';
        runtime.lastStoreNotice = msg;
        pushLog(msg);
        pruneAndRefreshContainers('store');
        return attachSafeStringify({ ok: false, reason: 'no_buildings', message: msg });
      }
    }

    const curPts = Math.floor(st.points || 0);
    const unlimitedPts = isUnlimitedStarlight();
    if (!unlimitedPts && curPts < effectiveCost) {
      playSfx('error');
      const lack = effectiveCost - curPts;
      const estDays = Math.max(1, Math.ceil(lack / 300));
      const hintTail = effectiveCost >= 1000
        ? `按日均打卡约 +300✨ 计算，再坚持约 ${estDays} 天即可抱回家！`
        : '去东门基地收一波房子与果圃星光就够啦！';
      const msg = `⚠️ 星光还差 ✨${formatPointsNum(lack)}！兑换【${humanize(item.name)}】需 ✨${formatPointsNum(effectiveCost)}（当前 ✨${formatPointsNum(curPts)}），${hintTail}`;
      runtime.lastStoreNotice = msg;
      pushLog(msg);
      if (global.DioramaUI && typeof global.DioramaUI.showWhisper === 'function') {
        try { global.DioramaUI.showWhisper(msg); } catch (_) {}
      }
      pruneAndRefreshContainers('store');
      return attachSafeStringify({ ok: false, reason: 'insufficient_points', requiredPoints: effectiveCost, lackPoints: lack, message: msg });
    }

    runtime.storeActionGateBlock = null;
    dismissActionGateToast();

    // Strictly deduct ONLY Workshop-earned ✨ points — NEVER touch World Tree materials!
    if (typeof ds.spendPoints === 'function') ds.spendPoints(effectiveCost, 'store_redeem');
    else if (!unlimitedPts) ds.addPoints(-effectiveCost, 'store_redeem');
    markDaily('workshop_or_social');

    let msg = '';
    let voucher = null;

    if (resolvedId === 'g_potion') {
      let nextPotions = Math.max(0, Math.floor(Number(st.potions) || 0)) + 1;
      if (typeof ds.batch === 'function') {
        ds.batch(s => {
          s.potions = Math.max(0, Math.floor(Number(s.potions) || 0)) + 1;
          nextPotions = s.potions;
        });
      } else {
        st.potions = nextPotions;
      }
      playSfx('astral');
      spawnFloat(0.78, 0.24, `+1 🧪摸鱼替身药水 (×${nextPotions})!`, '#c4b5fd');
      try {
        if (global.OasisBackpackUI && typeof global.OasisBackpackUI.recordRewardDrop === 'function') {
          global.OasisBackpackUI.recordRewardDrop({
            dedupeKey: `palace_potion_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            id: 'g_potion',
            goodId: 'g_potion',
            stackGroup: 'palace:g_potion',
            kind: 'prop',
            rarity: 'R',
            icon: '🧪',
            name: cleanItemName,
            count: 1,
            ownedQty: nextPotions,
            source: '👑 皇室兑奖圣殿',
          });
        }
      } catch (_) {}
      msg = `🧪 到手 1 瓶【摸鱼替身药水】（共 ${nextPotions} 瓶）！按 [P] 键留假人在工位敲电脑，真身变透明溜去海边灯塔或东门基地串门淘宝！`;
    } else if (resolvedId === 'g_boost') {
      const todayYmd = nowSgtYmdStr();
      const nextCount = (st.dailyBoostDate === todayYmd ? Math.max(0, Number(st.dailyBoostCount) || 0) : 0) + 1;
      const nextBoostTotal = Math.max(0, Number(st.boostUsedTotal) || 0) + 1;
      ds.batch(s => {
        s.dailyBoostDate = todayYmd;
        s.dailyBoostCount = nextCount;
        s.boostUsedTotal = nextBoostTotal;
      });
      const yieldBoost = Math.min(120, Math.max(75, ds.calcHourlyRate()));
      runtime.boostCooldownUntil = Date.now() + 60000;
      ds.addPoints(yieldBoost, 'store_boost');
      playSfx('reward');
      spawnFloat(0.78, 0.24, `⚡发条加速 +${yieldBoost}✨!`, '#fde047');
      try {
        if (global.OasisBackpackUI && typeof global.OasisBackpackUI.recordRewardDrop === 'function') {
          global.OasisBackpackUI.recordRewardDrop({
            dedupeKey: `palace_boost_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            id: 'g_boost',
            goodId: 'g_boost',
            stackGroup: 'palace:g_boost',
            kind: 'prop',
            rarity: 'R',
            icon: item.icon || '⚡',
            name: cleanItemName,
            count: 1,
            ownedQty: nextBoostTotal,
            source: '👑 皇室兑奖圣殿',
          });
        }
      } catch (_) {}
      msg = `⚡ 小院发条咔咔转起来啦（今日 ${nextCount}/2 次）！立刻领到 +${yieldBoost}✨（净多赚 +${yieldBoost - effectiveCost}✨）！`;
    } else {
      const rotMeta = FEATURED_VOUCHER_ROTATION.find(x => x.id === resolvedId) || null;
      const canonMeta = CANONICAL_STORE_GOODS_MAP[resolvedId] || null;
      const venueHint = sanitizeVisibleBadgeText(humanize(
        item.venueHint
        || (rotMeta && rotMeta.venueHint)
        || (canonMeta && canonMeta.venueHint)
        || item.desc
        || '凭一次性匿名兑换码（ANON-OASIS-XXXX）至市场品牌自助礼柜或小程序领奖，与匿名账号物理隔离，绝不反查实名'
      ));
      const code = makeAnonymousClaimCode();
      voucher = {
        id: 'v_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        goodId: resolvedId,
        tier: item.tier || (canonMeta && canonMeta.tier) || 'daily',
        icon: item.icon,
        name: cleanItemName,
        cost: effectiveCost,
        originalCost: isFeaturedToday ? featured.originalCost : item.cost,
        subsidyApplied: isFeaturedToday ? 30 : 0,
        code,
        anonymousClaim: true,
        unlinkableClaimCode: true,
        ts: `${nowSgtYmdStr()} ${nowSgtTimeStr()}`,
        used: false,
        usedAt: '',
        desc: venueHint,
        venueHint,
      };
      let storedViaCore = false;
      if (typeof ds.addVoucherToWallet === 'function') {
        try {
          const added = ds.addVoucherToWallet(voucher);
          if (added && added.voucher) {
            voucher = Object.assign({}, voucher, added.voucher);
            storedViaCore = true;
          }
        } catch (_) {}
      }
      if (!storedViaCore) {
        ds.batch(s => {
          if (!Array.isArray(s.voucherWallet)) s.voucherWallet = [];
          if (!s.voucherWallet.some(x => x && (x.id === voucher.id || x.code === voucher.code))) {
            s.voucherWallet.unshift(Object.assign({}, voucher));
            if (s.voucherWallet.length > 48) s.voucherWallet.length = 48;
          }
        });
      }
      runtime.redeemedVouchers.unshift(voucher);
      if (runtime.redeemedVouchers.length > 48) {
        runtime.redeemedVouchers.length = 48;
      }
      tryUnlockAchievement('kopitiam_vip');
      playSfx('success');
      spawnFloat(0.78, 0.24, `🔒 已生成匿名兑换码 ${item.icon}!`, '#6ee7b7');
      const subNote = isFeaturedToday
        ? `（🌟今日暖心补贴已立减 30✨，仅花 ✨${formatPointsNum(effectiveCost)}！）`
        : `（消耗 ✨${formatPointsNum(effectiveCost)}）`;
      msg = `🎉 兑换成功！【${item.icon} ${cleanItemName}】已存入「🎫我的卡包」${subNote}，一次性匿名兑换码：${code}（与匿名账号完全物理隔离，绝不反查实名）！`;
      if (isFeaturedToday) {
        ds.emit('economy:featuredVoucherRedeemed', {
          goodId: resolvedId,
          cost: effectiveCost,
          originalCost: featured.originalCost,
          subsidy: 30,
          voucher,
        });
      }
    }

    runtime.lastStoreNotice = msg;
    pushLog(msg);
    ds.emit('economy:redeemed', { goodId: resolvedId, cost: effectiveCost, isFeaturedToday, voucher });
    pruneAndRefreshContainers('store');
    return attachSafeStringify({ ok: true, goodId: resolvedId, cost: effectiveCost, isFeaturedToday, voucher, summary: msg, message: msg });
  }

  function getVoucherWallet() {
    const ds = getDS();
    const st = getState();
    let coreList = [];
    if (ds && typeof ds.getVoucherWallet === 'function') {
      try {
        const res = ds.getVoucherWallet();
        if (Array.isArray(res)) coreList = res;
      } catch (_) {}
    } else if (st && Array.isArray(st.voucherWallet)) {
      coreList = st.voucherWallet;
    }

    const byKey = new Map();
    const seenCodes = new Set();
    coreList.forEach(v => {
      if (!v) return;
      const k = v.id || v.code;
      if (k) {
        byKey.set(k, Object.assign({ used: false, usedAt: '' }, v));
        if (v.code) seenCodes.add(v.code);
      }
    });
    runtime.redeemedVouchers.forEach(v => {
      if (!v) return;
      const k = v.id || v.code;
      if (k && !byKey.has(k) && !(v.code && seenCodes.has(v.code))) {
        byKey.set(k, Object.assign({ used: false, usedAt: '' }, v));
        if (v.code) seenCodes.add(v.code);
      }
    });
    return Array.from(byKey.values());
  }

  function markVoucherUsed(voucherIdOrCode, nextUsedState) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    const targetKey = String(voucherIdOrCode || '').trim();
    if (!targetKey) return { ok: false, reason: 'missing_id', message: '未指定福利券编号' };

    const wallet = getVoucherWallet();
    const cur = wallet.find(v => v && (v.id === targetKey || v.code === targetKey));
    if (!cur) return { ok: false, reason: 'not_found', message: '没在卡包里找到这张福利券哦' };

    const nextUsed = typeof nextUsedState === 'boolean' ? nextUsedState : !Boolean(cur.used);
    const stamp = nextUsed ? nowSgtTimeStr() : '';

    const localHit = runtime.redeemedVouchers.find(v => v && (v.id === targetKey || v.code === targetKey || v.code === cur.code));
    if (localHit) {
      localHit.used = nextUsed;
      localHit.usedAt = stamp;
    }

    let handledByCore = false;
    if (typeof ds.markVoucherUsed === 'function') {
      try {
        ds.markVoucherUsed(cur.id || cur.code, nextUsed);
        handledByCore = true;
      } catch (_) {}
    }

    if (!handledByCore) {
      ds.batch(s => {
        if (!Array.isArray(s.voucherWallet)) s.voucherWallet = [];
        let row = s.voucherWallet.find(v => v && (v.id === targetKey || v.code === targetKey));
        if (!row) {
          row = Object.assign({}, cur);
          s.voucherWallet.unshift(row);
          if (s.voucherWallet.length > 48) s.voucherWallet.length = 48;
        }
        row.used = nextUsed;
        row.usedAt = stamp;
      });
    }

    playSfx(nextUsed ? 'reward' : 'click');
    if (nextUsed && !handledByCore) {
      ds.emit('voucher:redeemed', { voucherId: cur.id, code: cur.code, used: true });
    }
    const msg = nextUsed
      ? `✅ 已将【${cur.icon || '🎫'} ${humanize(cur.name)}】（${cur.code}）标记为「已去门店核销」！`
      : `↩️ 已将【${cur.icon || '🎫'} ${humanize(cur.name)}】恢复为「待去门店使用」状态。`;
    runtime.lastStoreNotice = msg;
    pushLog(msg);
    pruneAndRefreshContainers('store');
    return { ok: true, id: cur.id, code: cur.code, used: nextUsed, message: msg };
  }

  function publishQuickBounty(title, rewardPts) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    if (title && typeof title === 'object') {
      const argObj = title;
      title = argObj.title ?? argObj.topic ?? '';
      rewardPts = argObj.rewardPts ?? argObj.reward ?? argObj.points ?? 30;
    }

    const cleanTitle = String(title ?? '').trim().slice(0, 140);
    const reward = Math.floor(Number(rewardPts));

    if (!cleanTitle) {
      playSfx('error');
      const msg = '⚠️ 先写一句你想请隔壁组帮啥小忙吧（比如核对个新加坡英文提示、问个脚本写法）！';
      runtime.lastStoreNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('store');
      return { ok: false, reason: 'empty_title', message: msg };
    }
    if (!Number.isFinite(reward) || reward < 20 || reward > 150) {
      playSfx('error');
      const msg = '⚠️ 感谢红包填 20 到 150✨ 积分之间就好啦！';
      runtime.lastStoreNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('store');
      return { ok: false, reason: 'invalid_reward', message: msg };
    }
    if ((st.points || 0) < reward) {
      playSfx('error');
      const msg = `⚠️ 兜里积分不够 ✨${reward} 哦！`;
      runtime.lastStoreNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('store');
      return { ok: false, reason: 'insufficient_points', message: msg };
    }

    markDaily('workshop_or_social');

    if (global.DioramaBiz && typeof global.DioramaBiz.publishBounty === 'function') {
      const res = global.DioramaBiz.publishBounty({
        targetRole: st.myRole || 'Architect',
        title: cleanTitle,
        reward,
      });
      runtime.bountyDraft.title = '';
      runtime.lastStoreNotice = `🙋 已拿出 ✨${reward} 积分挂出求助小纸条，隔壁组热心同事看到就会来帮忙！`;
      pruneAndRefreshContainers('store');
      return res || { ok: true, message: runtime.lastStoreNotice };
    }

    ds.addPoints(-reward, 'bounty_post');
    const bid = 'bo_' + Date.now();
    const entry = {
      id: bid,
      dept: `本组同学求助 (${st.anonId})`,
      title: cleanTitle,
      reward,
      solved: false,
      sampleReply: '求助小纸条刚贴出去，正在等隔壁组懂行的同学接招…',
    };
    st.bounties.unshift(entry);
    if (st.bounties.length > 24) {
      st.bounties.length = 24;
    }
    st.factors.crossFlow = Math.min(100, (st.factors.crossFlow || 70) + 4);
    runtime.bountyDraft.title = '';
    playSfx('reward');

    const msg = `🙋 已花 ✨${reward} 积分贴出求助《${cleanTitle}》，全大厅都能看见啦！`;
    runtime.lastStoreNotice = msg;
    pushLog(msg);
    pruneAndRefreshContainers('store');

    const bTimer = setTimeout(() => {
      runtime.pendingMatchTimers.delete(bid);
      const cur = getState();
      if (!cur || !Array.isArray(cur.bounties)) return;
      const found = cur.bounties.find(x => x && x.id === bid);
      if (found && !found.solved) {
        found.solved = true;
        found.sampleReply = '【隔壁组热心卡皮巴拉来支招】已经帮你核对好啦，按这个改准没错！';
        playSfx('success');
        pushLog('🎉 你贴出去的求助小纸条已经被隔壁组大神顺手解决啦！');
        pruneAndRefreshContainers('store');
      }
    }, 3400);
    if (runtime.pendingMatchTimers.size >= 20) {
      const oldestKey = runtime.pendingMatchTimers.keys().next().value;
      if (oldestKey !== undefined) {
        clearTimeout(runtime.pendingMatchTimers.get(oldestKey));
        runtime.pendingMatchTimers.delete(oldestKey);
      }
    }
    runtime.pendingMatchTimers.set(bid, bTimer);

    return { ok: true, bounty: entry, message: msg };
  }

  // --------------------------------------------------------------------------
  // 6. SIX NAMED DEPARTMENT THEME GARDENS (`neighbor` Archipelago)
  // --------------------------------------------------------------------------
  function parseDeltaNum(deltaStr) {
    const m = String(deltaStr || '0').match(/[-+]?\d+(\.\d+)?/);
    return m ? Number(m[0]) : 0;
  }

  function resolveNeighborDeptKey(rawKey) {
    const k = String(rawKey || '').trim();
    if (!k) return null;
    if (LEGACY_TO_DEPT_ID[k]) return LEGACY_TO_DEPT_ID[k];
    const direct = NEIGHBOR_DEPTS.find(
      d => d.id === k || d.deptName === k || d.gardenName === k || d.fullTitle === k || humanize(k).includes(d.deptName)
    );
    return direct ? direct.id : null;
  }

  function isDeptStolen(deptId, legacyId) {
    if (runtime.stolenDepts.has(deptId)) return true;
    const st = getState();
    if (!st) return false;
    if (st.neighborStolenMap && st.neighborStolenMap[deptId]) return true;
    if (Array.isArray(st.neighborDepts)) {
      const foundDept = st.neighborDepts.find(d => d && d.id === deptId);
      if (foundDept && foundDept.stolen) return true;
    }
    if (legacyId && Array.isArray(st.neighbors)) {
      const foundLegacy = st.neighbors.find(n => n && n.id === legacyId);
      if (foundLegacy && foundLegacy.stolen) return true;
    }
    return false;
  }

  function markDeptStolenState(deptId, legacyId) {
    runtime.stolenDepts.add(deptId);
    const ds = getDS();
    const st = getState();
    if (!st) return;
    const apply = (s) => {
      if (!s.neighborStolenMap || typeof s.neighborStolenMap !== 'object') {
        s.neighborStolenMap = {};
      }
      s.neighborStolenMap[deptId] = true;
      if (Array.isArray(s.neighborDepts)) {
        const d = s.neighborDepts.find(x => x && x.id === deptId);
        if (d) d.stolen = true;
      }
      if (legacyId && Array.isArray(s.neighbors)) {
        const nb = s.neighbors.find(x => x && x.id === legacyId);
        if (nb) nb.stolen = true;
      }
    };
    if (ds && typeof ds.batch === 'function') ds.batch(apply);
    else apply(st);
  }

  function getNeighborNotes(deptId) {
    const st = getState();
    const base = NEIGHBOR_DEPTS.find(d => d.id === deptId) || NEIGHBOR_DEPTS[0];
    const fromState = (st && st.neighborBoardNotes && Array.isArray(st.neighborBoardNotes[base.id]))
      ? st.neighborBoardNotes[base.id]
      : [];
    const fromRuntime = Array.isArray(runtime.neighborNotes[base.id]) ? runtime.neighborNotes[base.id] : [];
    const mergedCustom = fromState.length >= fromRuntime.length ? fromState : fromRuntime;
    return mergedCustom.concat(base.notes);
  }

  function canClaimDailyGardenBlessing() {
    const today = nowSgtYmdStr();
    if (runtime.dailyGardenBlessingDate === today) return false;
    const st = getState();
    if (st && st.dailyGardenBlessingDate === today) return false;
    return true;
  }

  function buildDynamicDeptBlessings(base) {
    if (DEPT_BLESSING_PLAQUES[base.id]) return DEPT_BLESSING_PLAQUES[base.id];
    const short = String(base.deptName || '兄弟组').replace(/展台|工坊/g, '');
    return [
      { id: `bl_${base.id}_1`, label: `${base.flag} 祝${short}发版丝滑`, text: `来【${base.deptName}·${base.gardenName}】串门采风啦，祝大家发版稳稳当当、准点下班！` },
      { id: `bl_${base.id}_2`, label: '🌟 展台工具包超实用', text: `刚下载复用了贵组的镇台工具包《${base.topPrompt}》，省了好多工夫，真心点赞！` },
      { id: `bl_${base.id}_3`, label: '🍵 约周三南洋下午茶', text: `跨部门共创太顺手啦，周三一起喝南洋拉茶聊新点子！` },
    ];
  }

  function buildDynamicDeptPlaybooks(base) {
    if (NEIGHBOR_PLAYBOOKS[base.id]) return NEIGHBOR_PLAYBOOKS[base.id];
    const shortKey = String(base.id || 'dept').replace(/^dept_/, '');
    return [
      {
        id: `pb_${shortKey}_1`,
        deptId: base.id,
        slot: 1,
        role: 'ProdBuilder',
        tag: `${base.flag} 镇台代表包`,
        title: base.topPrompt || `${base.deptName}实战提效秘籍`,
        body: base.topPromptBody || `请结合【${base.deptName}】最佳实践，帮我梳理清晰步骤与防踩坑检查表：\n【粘贴需求】`,
      },
      {
        id: `pb_${shortKey}_2`,
        deptId: base.id,
        slot: 2,
        role: 'Architect',
        tag: '🛡️ 防踩坑自检',
        title: `${base.deptName}发版前 30 秒边界与护栏核对单`,
        body: `请参考【${base.deptName}】高可靠标准，逐条核对以下方案的异常兜底、超时降级与敏感信息脱敏是否完备，并给出3步即改建议：\n【粘贴方案说明】`,
      },
      {
        id: `pb_${shortKey}_3`,
        deptId: base.id,
        slot: 3,
        role: 'BizDriver',
        tag: '🤝 跨组秒复用',
        title: `${base.deptName}跨团队一页纸协作与复用模板`,
        body: `请将以下事项整理为【${base.deptName}】推荐的一页纸清晰对齐卡（核心目标、输入输出约定、验收标准与复用方式）：\n【粘贴背景】`,
      },
    ];
  }

  function getDeptBlessingPlaques(deptIdOrAlias) {
    const resolved = resolveNeighborDeptKey(deptIdOrAlias) || 'dept_agent';
    const base = NEIGHBOR_DEPTS.find(d => d.id === resolved) || NEIGHBOR_DEPTS[0];
    const list = buildDynamicDeptBlessings(base);
    return list.map((bp, idx) => Object.assign({}, bp, {
      index: idx,
      deptId: base.id,
      deptName: base.deptName,
      gardenName: base.gardenName,
      flag: base.flag,
    }));
  }

  function normalizePlaybookId(rawId) {
    const s = String(rawId || '').trim();
    if (!s) return '';
    return s
      .replace(/^pb_mm_([123])$/, 'pb_multimodal_$1')
      .replace(/^pb_sg_([123])$/, 'pb_sg_local_$1')
      .replace(/^rec_mm_([123])$/, 'pb_multimodal_$1')
      .replace(/^rec_sg_([123])$/, 'pb_sg_local_$1')
      .replace(/^rec_(search|agent|growth|infra)_([123])$/, 'pb_$1_$2');
  }

  function toRpgPlaybookKey(canonId) {
    return String(canonId || '')
      .replace(/^pb_multimodal_([123])$/, 'pb_mm_$1')
      .replace(/^pb_sg_local_([123])$/, 'pb_sg_$1');
  }

  function isPlaybookCopied(playbookId) {
    const pid = normalizePlaybookId(playbookId);
    if (!pid) return false;
    if (runtime.copiedNeighborPlaybooks.has(pid)) return true;
    const rpgKey = toRpgPlaybookKey(pid);
    if (runtime.copiedNeighborPlaybooks.has(rpgKey)) return true;
    const st = getState();
    const cp = st && st.copiedPlaybookIds;
    if (Array.isArray(cp) && (cp.includes(pid) || cp.includes(rpgKey))) return true;
    if (cp && typeof cp === 'object' && !Array.isArray(cp) && (cp[pid] || cp[rpgKey])) return true;
    return false;
  }

  function getNeighborPlaybooks(deptIdOrAlias) {
    if (!deptIdOrAlias || deptIdOrAlias === 'all') {
      return getAllNeighborPlaybooks();
    }
    const resolved = resolveNeighborDeptKey(deptIdOrAlias) || 'dept_agent';
    const deptBase = NEIGHBOR_DEPTS.find(d => d.id === resolved) || NEIGHBOR_DEPTS[0];
    const list = buildDynamicDeptPlaybooks(deptBase);
    return list.map((pb, idx) => Object.assign({}, pb, {
      index: idx,
      deptName: deptBase.deptName,
      gardenName: deptBase.gardenName,
      flag: deptBase.flag,
      copied: isPlaybookCopied(pb.id),
    }));
  }

  function getAllNeighborPlaybooks() {
    const out = [];
    NEIGHBOR_DEPTS.forEach(d => {
      const list = buildDynamicDeptPlaybooks(d);
      list.forEach((pb, idx) => {
        out.push(Object.assign({}, pb, {
          index: idx,
          deptName: d.deptName,
          gardenName: d.gardenName,
          flag: d.flag,
          copied: isPlaybookCopied(pb.id),
        }));
      });
    });
    return out;
  }

  function isDeptHonorClaimed(deptIdOrAlias) {
    const resolved = resolveNeighborDeptKey(deptIdOrAlias);
    if (!resolved) return false;
    if (runtime.honoredGardenDepts.has(resolved)) return true;
    const ds = getDS();
    const st = getState();
    if (ds && typeof ds.isDeptHonored === 'function') {
      try { if (ds.isDeptHonored(resolved)) return true; } catch (_) {}
    }
    if (ds && typeof ds.isDeptHonorClaimed === 'function') {
      try { if (ds.isDeptHonorClaimed(resolved)) return true; } catch (_) {}
    }
    const raw = st && st.honoredGardenDepts;
    if (Array.isArray(raw) && raw.includes(resolved)) return true;
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      const entry = raw[resolved];
      if (entry && typeof entry === 'object') return Boolean(entry.claimed);
      if (entry === true) return true;
    }
    return false;
  }

  function getDeptHonorStatus(deptIdOrAlias) {
    const resolved = resolveNeighborDeptKey(deptIdOrAlias) || 'dept_search';
    const base = NEIGHBOR_DEPTS.find(d => d.id === resolved) || NEIGHBOR_DEPTS[0];
    const pbs = getNeighborPlaybooks(base.id);
    const copiedCount = pbs.filter(p => p.copied).length;
    const totalCount = pbs.length || 3;
    const claimed = isDeptHonorClaimed(base.id);
    const rewardMat = DEPT_HONOR_GIFT_MAT[base.id] || 'amber';
    const matMeta = getItemMeta(rewardMat) || FALLBACK_ITEMS.amber;
    return {
      deptId: base.id,
      deptName: base.deptName,
      gardenName: base.gardenName,
      flag: base.flag,
      gooseName: base.gooseName,
      copiedCount,
      totalCount,
      allCopied: copiedCount >= totalCount,
      claimed,
      canClaim: copiedCount >= totalCount && !claimed,
      rewardPoints: 25,
      rewardMat,
      rewardMatIcon: matMeta.icon,
      rewardMatName: matMeta.name,
      rewardMatQty: 1,
    };
  }

  function getAllDeptHonorStatuses() {
    return NEIGHBOR_DEPTS.map(d => getDeptHonorStatus(d.id));
  }

  function enrichDeptRecord(base) {
    const ds = getDS();
    const st = getState();
    const idx = NEIGHBOR_DEPTS.findIndex(d => d.id === base.id);
    const stateDept = (ds && typeof ds.getNeighborDeptById === 'function' && ds.getNeighborDeptById(base.id))
      || (st && Array.isArray(st.neighborDepts) && st.neighborDepts.find(d => d && d.id === base.id))
      || null;
    const legacyNb = (base.legacyId && st && Array.isArray(st.neighbors))
      ? st.neighbors.find(n => n && n.id === base.legacyId)
      : null;

    const health = Number((stateDept && (stateDept.vitality || stateDept.health)) || (legacyNb && legacyNb.health) || base.vitality);
    const delta = String((stateDept && stateDept.delta) || (legacyNb && legacyNb.delta) || base.delta);
    const stolen = isDeptStolen(base.id, base.legacyId);
    const allNotes = getNeighborNotes(base.id);
    const playbooks = getNeighborPlaybooks(base.id);
    const honorStatus = getDeptHonorStatus(base.id);
    const blessingPlaques = getDeptBlessingPlaques(base.id);

    return Object.assign({}, base, {
      index: idx >= 0 ? idx : 0,
      name: `${base.deptName} · ${base.gardenName}`,
      health,
      vitality: health,
      delta,
      deltaVal: parseDeltaNum(delta),
      stolen,
      guardedByGoose: true,
      overflowPoolQty: Math.max(14, (base.stealMatQty || 2) * 8),
      allNotes,
      playbooks,
      honored: honorStatus.claimed,
      honorStatus,
      blessingPlaques,
    });
  }

  // 16-Plot Specialty Crop & AI Tool Manifest across all 11 Department Farms (`T-01..T-16` on `neighbor`, `P-01..P-16` on `workshop`)
  const NEIGHBOR_PLANTED_INDICES_10 = Object.freeze([0, 1, 2, 4, 5, 8, 9, 10, 12, 14]);
  const DEPT_SPECIALTY_CROP_EXTRAS = Object.freeze({
    dept_search: Object.freeze([
      { cropEmoji: '🌾', title: '多机房向量索引热切零抖动脚本', author: '搜索架构组·水獭#12', role: 'Architect', body: '向量索引平滑双写与毫秒级灰度切流核对步骤，零线上请求丢包。' },
      { cropEmoji: '🍊', title: '长尾复杂查询意图改写提示词', author: '搜索架构组·柴犬#05', role: 'ProdBuilder', body: '将口语化多条件搜索词改写为结构化检索表达式，召回准度立升。' },
      { cropEmoji: '⚡', title: '高峰流量自动限流降级兜底配置', author: '搜索架构组·棕熊#21', role: 'Architect', body: '网关侧三级平滑降级开关与缓存预热检查清单。' },
      { cropEmoji: '🔎', title: '搜索相关性 Badcase 归因速查单', author: '搜索架构组·三花猫#08', role: 'BizDriver', body: '10分钟快速区分召回缺失、粗排截断与精排打分偏差。' },
      { cropEmoji: '🌾', title: '跨语言同义词词典自动扩充流', author: '搜索架构组·小狐狸#19', role: 'ProdBuilder', body: '中英马泰搜词对齐与高频错别字自动纠偏生成模板。' },
      { cropEmoji: '🧭', title: '实时热搜词突发流量预警看护卡', author: '搜索架构组·水豚#33', role: 'Architect', body: '热点突增5倍时自动扩容只读副本与热点Key分片方案。' },
      { cropEmoji: '📦', title: '搜索首屏卡片摘要防截断规范', author: '搜索架构组·小鹿#14', role: 'ProdBuilder', body: '多端首屏摘要关键信息前置与高亮词保护规则。' },
    ]),
    dept_multimodal: Object.freeze([
      { cropEmoji: '🔮', title: '长视频关键帧看点自动抽帧脚本', author: '多模态组·小熊猫#07', role: 'Architect', body: '智能识别画面转场与高光动作，省掉80%人工拉片时间。' },
      { cropEmoji: '🫐', title: '商品主图背景瑕疵与文字遮挡巡检', author: '多模态组·柴犬#16', role: 'ProdBuilder', body: '批量扫描多语种营销海报文字压脸与边缘裁切问题。' },
      { cropEmoji: '🎨', title: '手绘插画一致风格提示词配方库', author: '多模态组·年糕猫#22', role: 'ProdBuilder', body: '吉卜力暖阳手绘笔触固定色板与光影统一描述词。' },
      { cropEmoji: '📷', title: '票据与表格混排图片高精度提取流', author: '多模态组·水獭#41', role: 'Architect', body: '歪斜拍照单据自动纠偏与字段置信度校验兜底规则。' },
      { cropEmoji: '✨', title: '图文一致性防答非所问评测集', author: '多模态组·白兔#09', role: 'ProdBuilder', body: '覆盖细粒度数字、颜色、方位提问的50条视觉基准题。' },
      { cropEmoji: '🎙️', title: '多语种音视频字幕时间轴对齐器', author: '多模态组·柯基#28', role: 'Architect', body: '中英双语字幕断句呼吸感优化与毫秒级轴对齐脚本。' },
      { cropEmoji: '🌈', title: '暗色与亮色双主题图标对比度检查', author: '多模态组·松鼠#11', role: 'BizDriver', body: '自动核查高对比可读性与色弱友好配色方案。' },
    ]),
    dept_growth: Object.freeze([
      { cropEmoji: '🍑', title: '新客首周留存三封暖心触达信模板', author: '海外增长组·三花猫#03', role: 'BizDriver', body: '不打扰用户的实用小贴士推送节奏与退订尊重规范。' },
      { cropEmoji: '🌺', title: '渠道落地页首屏3秒加载与转化诊断', author: '海外增长组·水獭#17', role: 'ProdBuilder', body: '弱网环境首屏大图压缩与主按钮直达路径检查表。' },
      { cropEmoji: '🎁', title: '老带新裂变海报合规与防刷礼券规则', author: '海外增长组·橘猫#25', role: 'BizDriver', body: '活动奖励阶梯设置与异常同设备批量领券拦截清单。' },
      { cropEmoji: '📈', title: '多国家地区大促日历错峰排期表', author: '海外增长组·水豚#18', role: 'BizDriver', body: '覆盖新马泰印全年节庆节点与提前两周素材备货清单。' },
      { cropEmoji: '🧋', title: '应用商店五国语言更新日志生成器', author: '海外增长组·柴犬#30', role: 'ProdBuilder', body: '把生硬技术改动写成用户爱看的贴心功能亮点。' },
      { cropEmoji: '💡', title: 'AB实验显著性与样本量一秒估算卡', author: '海外增长组·猫头鹰#06', role: 'Architect', body: '避免过早下结论的最小样本天数与核心护栏指标表。' },
      { cropEmoji: '🚀', title: '高意向客户演示Demo十分钟脚本', author: '海外增长组·松鼠#29', role: 'BizDriver', body: '开场直击痛点与现场真实案例演示顺滑衔接话术。' },
    ]),
    dept_infra: Object.freeze([
      { cropEmoji: '🌲', title: 'K8s容器内存OOM提前预警与优雅摘流', author: '云原生基建组·棕熊#04', role: 'Architect', body: '滚动重启前自动排空长连接请求，保障业务零感知。' },
      { cropEmoji: '🪵', title: '跨国专线抖动自动切备用路由剧本', author: '云原生基建组·水獭#23', role: 'Architect', body: '30秒探测丢包超阈值自动切换新加坡备用出口。' },
      { cropEmoji: '🛡️', title: '数据库慢SQL索引在线无锁变更单', author: '云原生基建组·柴犬#15', role: 'Architect', body: '大表加字段与索引变更低峰期安全执行核对表。' },
      { cropEmoji: '⚙️', title: '发版前环境变量与密钥漏配自检器', author: '云原生基建组·海狸#31', role: 'Architect', body: '对比预发与生产配置差异，杜绝启动即报错。' },
      { cropEmoji: '📡', title: '值班告警去重降噪与值班交接模板', author: '云原生基建组·水豚#10', role: 'ProdBuilder', body: '合并同源级联告警，半夜只响真正需要处理的P0事件。' },
      { cropEmoji: '💧', title: 'GPU推理实例闲时自动缩容省卡策略', author: '云原生基建组·小熊猫#38', role: 'Architect', body: '按波峰波谷弹性伸缩，保住夜间批处理同时省下30%算力。' },
      { cropEmoji: '🧭', title: '灾备演练半小时红蓝突袭检查表', author: '云原生基建组·猎鹰#12', role: 'BizDriver', body: '单可用区断网模拟与核心链路RTO验收记录单。' },
    ]),
    dept_data: Object.freeze([
      { cropEmoji: '💧', title: '核心业务指标口径统一字典生成器', author: '数据平台组·水獭#02', role: 'Architect', body: '消除各表统计打架，自动生成带SQL溯源的指标说明卡。' },
      { cropEmoji: '💎', title: '埋点上报丢数与字段类型漂移巡检', author: '数据平台组·白兔#14', role: 'Architect', body: '客户端发版后首小时自动比对双端埋点完整率。' },
      { cropEmoji: '📊', title: '周报数据异常波动三层拆解助手', author: '数据平台组·三花猫#27', role: 'BizDriver', body: '按渠道、版本、地区自动下钻定位涨跌主因。' },
      { cropEmoji: '🌱', title: '离线数仓凌晨任务卡慢依赖瘦身单', author: '数据平台组·棕熊#19', role: 'Architect', body: '梳理冗余上游依赖表，保障早九点前核心看板准时出数。' },
      { cropEmoji: '📘', title: '自然语言查数Text2SQL安全只读沙箱', author: '数据平台组·猫头鹰#08', role: 'ProdBuilder', body: '自动限制大表全扫行数并校验聚合口径准确性。' },
      { cropEmoji: '✨', title: '用户分群画像标签冷热分层清理流', author: '数据平台组·小鹿#24', role: 'Architect', body: '下线90天零调用僵尸标签，提速画像查询响应。' },
      { cropEmoji: '🔍', title: '大促实时大屏秒级刷新防压垮缓存包', author: '数据平台组·柯基#35', role: 'Architect', body: '预聚合宽表+本地多级缓存方案，千人同看丝滑不卡。' },
    ]),
    dept_security: Object.freeze([
      { cropEmoji: '🎋', title: '日志与回包手机号准证号自动打码器', author: '安全风控组·小熊猫#06', role: 'Architect', body: '正则+上下文双保险脱敏中新两国常见敏感证件与号码。' },
      { cropEmoji: '🛡️', title: 'Agent外调工具白名单与高危操作二次确认', author: '安全风控组·松鼠#13', role: 'Architect', body: '涉及删除、外发、改价动作强制挂起等待人工点确认。' },
      { cropEmoji: '🔐', title: '第三方开源依赖高危漏洞一键体检单', author: '安全风控组·柴犬#20', role: 'Architect', body: '上线前自动比对CVE库并给出最小改动升级版本建议。' },
      { cropEmoji: '🌿', title: '羊毛党批量脚本异常指纹识别规则包', author: '安全风控组·小狐狸#32', role: 'BizDriver', body: '识别高频同IP段与模拟器特征，守护真实用户福利池。' },
      { cropEmoji: '📜', title: '出海新市场隐私政策最小权限自查表', author: '安全风控组·白兔#18', role: 'ProdBuilder', body: '逐项核对定位、相册、通讯录权限申请时机与清晰说明。' },
      { cropEmoji: '💎', title: '大模型输出合规与防不当言论过滤网', author: '安全风控组·水豚#09', role: 'Architect', body: '低延迟流式输出安全扫描与温和礼貌拒答话术库。' },
      { cropEmoji: '⚡', title: '测试账号与临时密钥到期自动回收脚本', author: '安全风控组·海狸#26', role: 'Architect', body: '杜绝长期悬空测试Token泄露风险，到期前一天群提醒。' },
    ]),
    dept_product: Object.freeze([
      { cropEmoji: '🌻', title: '极简新手指引防劝退交互模板', author: '产品体验组·水獭#01', role: 'ProdBuilder', body: '零遮屏黑幕、每步可跳过、按自己节奏探索的轻量引导范式。' },
      { cropEmoji: '🌼', title: '复杂表单拆步减负与智能默认值规范', author: '产品体验组·柴犬#11', role: 'ProdBuilder', body: '能自动带出的绝不让用户手填，把12个输入框精简到3个。' },
      { cropEmoji: '🎨', title: '报错弹窗说人话改写词典（附双语）', author: '产品体验组·橘猫#15', role: 'ProdBuilder', body: '告别502/NullPointer生冷黑话，告诉用户发生了啥和怎么试。' },
      { cropEmoji: '✨', title: '移动端单手拇指热区与防误触走查单', author: '产品体验组·小鹿#22', role: 'ProdBuilder', body: '高频主按钮放舒服好点位置，危险删除操作留撤回余地。' },
      { cropEmoji: '🧭', title: '用户原声反馈每周Top5痛点归类卡', author: '产品体验组·三花猫#30', role: 'BizDriver', body: '自动把零散匿名倾诉聚合成带真实原话引用的下周小改进。' },
      { cropEmoji: '📐', title: '无毛玻璃纯实色高帧率UI组件样式包', author: '产品体验组·年糕猫#08', role: 'Architect', body: '零GPU合成负担、文字清晰锐利的高对比圆角卡片CSS。' },
      { cropEmoji: '🍀', title: '功能上线后7天核心体验回访轻问卷', author: '产品体验组·水豚#19', role: 'BizDriver', body: '仅问2道题不惹烦，快速收集真实卡点与惊喜点。' },
    ]),
    dept_eval: Object.freeze([
      { cropEmoji: '⭐', title: '同事真实试用五维人工互评打分卡', author: '质量评测组·星盘#01', role: 'Architect', body: '按步骤清晰度、开箱复用度、安全护栏、真实省时度开展同事互评。' },
      { cropEmoji: '🌟', title: '多轮对话上下文遗忘与串台压力测试集', author: '质量评测组·猫头鹰#14', role: 'ProdBuilder', body: '模拟15轮连续追问与中途改主意，检验Agent记忆稳健度。' },
      { cropEmoji: '📏', title: '工具调用JSON参数格式零出错校验器', author: '质量评测组·海狸#07', role: 'Architect', body: '覆盖缺必填项、枚举越界与特殊字符转义的自动回归包。' },
      { cropEmoji: '💎', title: '垂直小众硬核工具实用性自测指南', author: '质量评测组·白兔#23', role: 'ProdBuilder', body: '附上输入输出样例与防坑提示，同事下载试用一眼就会。' },
      { cropEmoji: '🔬', title: '模型升级前后回答质量盲测对比台', author: '质量评测组·水獭#16', role: 'Architect', body: '双盲并排展示新旧版本输出，3分钟投出真实体感胜负。' },
      { cropEmoji: '📘', title: '幻觉瞎编事实与乱报价格专项红队题库', author: '质量评测组·小狐狸#29', role: 'ProdBuilder', body: '专测促销算价、政策条款与不存在商品的诚实拒答率。' },
      { cropEmoji: '🎯', title: '端到端响应首字延迟与总耗时基准仪', author: '质量评测组·柴犬#12', role: 'Architect', body: '分拆首Token时间与工具链耗时，一眼定位慢在哪一环。' },
    ]),
    dept_platform: Object.freeze([
      { cropEmoji: '🧱', title: '一键脚手架生成标准Skill目录与打包器', author: '研发效能组·海狸#03', role: 'Architect', body: '3秒初始化含SKILL.md、rules.json与自测脚本的规范模板。' },
      { cropEmoji: '⚙️', title: 'CI流水线增量编译缓存提速50%配置包', author: '研发效能组·棕熊#17', role: 'Architect', body: '精准命中依赖缓存与并行跑单测，告别苦等20分钟构建。' },
      { cropEmoji: '🛠️', title: 'PR代码大白话变更摘要与漏测提醒机器人', author: '研发效能组·柴犬#09', role: 'ProdBuilder', body: '自动给Reviewer标出核心逻辑改动行与未覆盖异常分支。' },
      { cropEmoji: '🚀', title: '本地联调Mock服务零配置一键拉起工具', author: '研发效能组·水獭#28', role: 'Architect', body: '前端与移动端不等后端接口写完就能顺畅跑通全流程。' },
      { cropEmoji: '📦', title: '跨语言SDK错误码与重试策略统一生成器', author: '研发效能组·猫头鹰#21', role: 'Architect', body: '一份定义同步生成Python/TS/Go三端一致调用封装。' },
      { cropEmoji: '📐', title: '免开长会一页纸技术方案对齐模板', author: '研发效能组·水豚#14', role: 'ProdBuilder', body: '聚焦背景、两套备选利弊、回退方案，10分钟异步拍板。' },
      { cropEmoji: '🌱', title: '新同学入职首日开发环境15分钟配齐脚本', author: '研发效能组·小鹿#05', role: 'BizDriver', body: '自动检查Node/Python版本、仓库权限与常用开发插件。' },
    ]),
    dept_ops: Object.freeze([
      { cropEmoji: '🌸', title: '社区热门问题自动整理FAQ周刊工作流', author: '本地化运营组·三花猫#04', role: 'BizDriver', body: '把群里高频提问整理成图文并茂的一页速查卡。' },
      { cropEmoji: '🍵', title: '跨部门联合活动倒排期与物料核对总表', author: '本地化运营组·布丁猫#12', role: 'BizDriver', body: '设计、研发、法务、客服节点清清楚楚，不漏项不催命。' },
      { cropEmoji: '💌', title: '核心创作者暖心回访与需求征集话术包', author: '本地化运营组·白兔#20', role: 'BizDriver', body: '像老朋友聊天一样听取真实匿名倾诉，沉淀高质量改进点。' },
      { cropEmoji: '🎀', title: '活动突发状况5分钟安抚公告双语模板', author: '本地化运营组·小熊猫#15', role: 'ProdBuilder', body: '坦诚说明进展、给出明确恢复时间与贴心补偿说明。' },
      { cropEmoji: '🌿', title: '高价值实战案例采访三问成稿小助手', author: '本地化运营组·小鹿#26', role: 'ProdBuilder', body: '只需聊10分钟日常做法，自动整理成同事爱看的干货故事。' },
      { cropEmoji: '🎁', title: '品牌周边礼柜补货与热门心愿统计表', author: '本地化运营组·松鼠#08', role: 'BizDriver', body: '匿名统计大家最想要的实用好物，下月礼柜精准上新。' },
      { cropEmoji: '☀️', title: '双周无PPT轻松茶话会主持串词与互动卡', author: '本地化运营组·水豚#31', role: 'BizDriver', body: '破冰小游戏+真实工具演示流程单，气氛温暖零压力。' },
    ]),
  });

  function getNeighborFarm16Plots(deptIdOrIndex) {
    let resolvedId = 'dept_search';
    if (typeof deptIdOrIndex === 'number' && DEPT_FARMS_11[deptIdOrIndex]) {
      resolvedId = DEPT_FARMS_11[deptIdOrIndex].deptId;
    } else if (deptIdOrIndex) {
      resolvedId = resolveNeighborDeptKey(deptIdOrIndex) || String(deptIdOrIndex);
    }
    const deptMeta = NEIGHBOR_DEPTS.find(d => d.id === resolvedId) || NEIGHBOR_DEPTS[1] || NEIGHBOR_DEPTS[0];
    const farmMeta = DEPT_FARMS_11.find(f => f.deptId === deptMeta.id) || DEPT_FARMS_11[1];
    const playbooks = getNeighborPlaybooks(deptMeta.id);
    const shelfForDept = getShelfWorks('all').filter(w => w && w.deptId === deptMeta.id);
    const extras = DEPT_SPECIALTY_CROP_EXTRAS[deptMeta.id] || DEPT_SPECIALTY_CROP_EXTRAS.dept_search;

    const cropPool = [];
    shelfForDept.forEach(sw => {
      cropPool.push({
        id: sw.workId || sw.id,
        cropEmoji: sw.icon || farmMeta.flag || '📦',
        title: sw.title,
        author: sw.author || `${deptMeta.lead || ''}团队`,
        role: sw.role || 'ProdBuilder',
        summary: sw.summary || sw.body || sw.title,
        body: sw.body || sw.summary || sw.title,
        deptId: deptMeta.id,
        deptName: deptMeta.deptName,
        agentStars: sw.agentStars || 5,
      });
    });
    playbooks.forEach(pb => {
      if (cropPool.some(c => c.title === pb.title)) return;
      cropPool.push({
        id: pb.id,
        cropEmoji: farmMeta.flag || '📘',
        title: pb.title,
        author: `${deptMeta.lead || deptMeta.deptName}组精选`,
        role: pb.role || 'ProdBuilder',
        summary: pb.tag ? `${pb.tag} · ${pb.title}` : pb.title,
        body: pb.body || pb.title,
        deptId: deptMeta.id,
        deptName: deptMeta.deptName,
        agentStars: 5,
      });
    });
    extras.forEach((ex, i) => {
      if (cropPool.some(c => c.title === ex.title)) return;
      cropPool.push({
        id: `crop_${deptMeta.id}_${i + 1}`,
        cropEmoji: ex.cropEmoji || farmMeta.flag || '🌱',
        title: ex.title,
        author: ex.author || `${deptMeta.deptName}伙伴`,
        role: ex.role || 'ProdBuilder',
        summary: ex.body,
        body: `【${deptMeta.deptName} · ${farmMeta.gardenName} 实战工具包】\n作品：${ex.title}\n作者：${ex.author}\n\n核心用法与步骤：\n${ex.body}`,
        deptId: deptMeta.id,
        deptName: deptMeta.deptName,
        agentStars: 5,
      });
    });

    const plantedSet = new Set(NEIGHBOR_PLANTED_INDICES_10);
    let cropCursor = 0;
    return FARM_16_PLOTS.map((pt, idx) => {
      const plotCode = `T-${String(idx + 1).padStart(2, '0')}`;
      const isPlanted = plantedSet.has(idx) && cropCursor < cropPool.length;
      const cropWork = isPlanted ? cropPool[cropCursor++] : null;
      return {
        idx,
        code: plotCode,
        plotCode,
        x: pt.x,
        y: pt.y,
        col: pt.col,
        row: pt.row,
        deptId: deptMeta.id,
        deptName: deptMeta.deptName,
        gardenName: farmMeta.gardenName,
        isPlanted: Boolean(cropWork),
        isSeedling: !cropWork,
        cropWork,
      };
    });
  }

  function downloadNeighborPlotCrop(deptId, plotIdx) {
    const plots = getNeighborFarm16Plots(deptId);
    const p = plots[Math.max(0, Math.min(NUM_GARDEN_PADS - 1, Number(plotIdx) || 0))];
    const cw = p && p.cropWork;
    const deptObj = getNeighborDeptById(deptId) || getActiveNeighborDept();
    const targetWork = cw || {
      id: `dept_pack_${deptObj.id}`,
      title: deptObj.topPrompt || `${deptObj.deptName}代表作品包`,
      author: `${deptObj.deptName}共创 Skill 基地`,
      role: 'ProdBuilder',
      summary: `${deptObj.deptName}（${deptObj.gardenName}）代表作品包`,
      body: deptObj.topPromptBody || deptObj.topPrompt || '',
    };
    safeCopy(targetWork.body || targetWork.title || '');
    const dlRes = downloadSkillZipBundle({
      id: targetWork.id,
      title: targetWork.title,
      role: targetWork.role || 'ProdBuilder',
      body: targetWork.body || targetWork.summary || targetWork.title,
      summary: targetWork.summary || targetWork.title,
      deptName: deptObj.deptName,
      authorName: targetWork.author || `${deptObj.deptName}伙伴`,
    });
    postDownloadWorkToServer(targetWork.id, targetWork.title, targetWork.category || roleToTrackCategory(targetWork.role));
    playSfx('copy');
    const dlMsg = `📦 已从【${deptObj.deptName}·${p ? p.plotCode : '展台'}】免费打包下载《${targetWork.title}》(.zip)！`;
    runtime.lastNeighborNotice = dlMsg;
    pushLog(dlMsg);
    pruneAndRefreshContainers('neighbor');
    return Object.assign({ ok: true, message: dlMsg, cropWork: targetWork }, dlRes);
  }

  function resolveFarm11Target(deptIdOrIndex) {
    if (typeof deptIdOrIndex === 'number' && Number.isFinite(deptIdOrIndex)) {
      const clamped = ((Math.trunc(deptIdOrIndex) % DEPT_FARMS_11.length) + DEPT_FARMS_11.length) % DEPT_FARMS_11.length;
      return DEPT_FARMS_11[clamped];
    }
    const raw = String(deptIdOrIndex ?? '').trim();
    if (!raw || raw === 'home' || raw === 'workshop' || raw === '0') {
      return DEPT_FARMS_11[0];
    }
    if (/^\d+$/.test(raw)) {
      const n = parseInt(raw, 10);
      if (n >= 0 && n < DEPT_FARMS_11.length) return DEPT_FARMS_11[n];
    }
    const resolved = resolveNeighborDeptKey(raw) || raw;
    const hit = DEPT_FARMS_11.find(
      f => f.deptId === resolved || f.deptId === raw || f.deptName === raw || f.gardenName === raw || raw.includes(f.deptName)
    );
    return hit || null;
  }

  function teleportToDeptFarm(deptIdOrIndex, opts = {}) {
    const farm = resolveFarm11Target(deptIdOrIndex);
    const ds = getDS();
    const st = getState();

    // Close open RPG or Handbook modal unless explicitly told to keep open
    if (!opts.keepModalOpen && typeof document !== 'undefined') {
      try {
        if (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) {
          global.OasisDialogue.close('waypoint_teleport');
        }
        const hb = document.getElementById('cozy-handbook-modal') || document.getElementById('oasis-genshin-map-modal');
        if (hb && hb.classList) {
          hb.classList.remove('open', 'show', 'active');
          if (hb.id === 'oasis-genshin-map-modal') hb.remove();
        }
      } catch (_) {}
    }

    if (farm) {
      const myHomeId = resolveMyHomeDeptIdSafe();
      const isHomeTarget = (deptIdOrIndex === 'home' || deptIdOrIndex === 'workshop' || farm.deptId === myHomeId);
      if (global.DioramaEngine && typeof global.DioramaEngine.teleportToDeptFarm === 'function') {
        return global.DioramaEngine.teleportToDeptFarm(isHomeTarget ? 'home' : farm.deptId, opts);
      }
      if (st) {
        if (isHomeTarget) {
          st.currentMap = 'workshop';
          st.activeWorkshopDeptId = 'home';
        } else {
          st.currentMap = 'neighbor';
          st.activeNeighborIdx = Math.max(0, farm.idx - 1);
          st.activeNeighborDeptId = farm.deptId;
          recordGardenDeptVisit(farm.deptId, { silentRefresh: true, silent: true });
        }
        if (st.playerPos) {
          st.playerPos.x = 0.50;
          st.playerPos.y = 0.54;
        }
        if (ds && typeof ds.emit === 'function') {
          try { ds.emit('farm:teleported', { farmIdx: farm.idx, deptId: farm.deptId, farm }); } catch (_) {}
        }
      }
      return { ok: true, farmIdx: farm.idx, deptId: farm.deptId, mapId: isHomeTarget ? 'workshop' : 'neighbor', spawn: { x: 0.50, y: 0.54 }, farm };
    }

    // Fallback for overseas non-farm showcase IDs (`dept_overseas_*`)
    const overseas = getNeighborDeptById(deptIdOrIndex);
    if (overseas) {
      switchNeighborDept(overseas.id, opts);
      return { ok: true, farmIdx: -1, deptId: overseas.id, mapId: 'neighbor', dept: overseas };
    }
    return { ok: false, reason: 'unknown_dept' };
  }

  function getAllNeighborDepts() {
    return NEIGHBOR_DEPTS.map(enrichDeptRecord);
  }

  function getNeighborDeptById(idOrAlias) {
    const resolved = resolveNeighborDeptKey(idOrAlias);
    const base = (resolved && NEIGHBOR_DEPTS.find(d => d.id === resolved)) || null;
    return base ? enrichDeptRecord(base) : null;
  }

  function getActiveNeighborDept() {
    const ds = getDS();
    const st = getState();
    const rawId = (st && st.activeNeighborDeptId)
      || (ds && typeof ds.getActiveNeighborDept === 'function' && ds.getActiveNeighborDept() && ds.getActiveNeighborDept().id)
      || 'dept_search';
    const resolved = resolveNeighborDeptKey(rawId) || 'dept_search';
    const base = NEIGHBOR_DEPTS.find(d => d.id === resolved) || NEIGHBOR_DEPTS[0];
    return enrichDeptRecord(base);
  }

  function switchNeighborDept(deptIdOrObj, opts = {}) {
    if (deptIdOrObj && typeof deptIdOrObj === 'object') {
      opts = deptIdOrObj;
      deptIdOrObj = deptIdOrObj.deptId || deptIdOrObj.id || deptIdOrObj.neighborId;
    }
    const resolved = resolveNeighborDeptKey(deptIdOrObj) || 'dept_search';
    const target = NEIGHBOR_DEPTS.find(d => d.id === resolved) || NEIGHBOR_DEPTS[0];
    const ds = getDS();
    const st = getState();

    let emittedViaCore = false;
    if (!runtime.switchingDeptGuard) {
      runtime.switchingDeptGuard = true;
      try {
        if (ds && typeof ds.setActiveNeighborDept === 'function') {
          ds.setActiveNeighborDept(target.id, { silent: true });
          emittedViaCore = true;
        } else if (ds && typeof ds.switchNeighborDept === 'function') {
          ds.switchNeighborDept(target.id, { silent: true });
          emittedViaCore = true;
        } else if (st) {
          st.activeNeighborDeptId = target.id;
        }
        if (global.DioramaEngine && typeof global.DioramaEngine.switchNeighborDept === 'function') {
          global.DioramaEngine.switchNeighborDept(target.id);
        }
        if (!emittedViaCore && ds && typeof ds.emit === 'function') {
          ds.emit('neighbor:deptChanged', { deptId: target.id, dept: target, source: 'economy' });
        }
      } catch (_) {
      } finally {
        runtime.switchingDeptGuard = false;
      }
    } else if (st && st.activeNeighborDeptId !== target.id) {
      st.activeNeighborDeptId = target.id;
    }

    recordGardenDeptVisit(target.id, { silentRefresh: true, silent: Boolean(opts.silent) });

    if (!opts.silent) {
      playSfx('bridge');
      if (!emittedViaCore) {
        contributeDeptCoopBasket(target.id, 'visit', 15, { silentRefresh: true });
      } else {
        runtime.coopBasket.contributedDepts.add(target.id);
      }
      const msg = `🚩 已跨桥串门至【${target.flag} ${target.deptName} · ${target.gardenName}】（镇园看门鹅：${target.gooseName}）！`;
      runtime.lastNeighborNotice = msg;
      pushLog(msg);
      markDaily('workshop_or_social');
    }

    mountedContainers.forEach(meta => {
      if (meta && meta.kind === 'neighbor') {
        meta.opts = Object.assign({}, meta.opts, { deptId: target.id });
      }
    });

    pruneAndRefreshContainers('neighbor');
    return enrichDeptRecord(target);
  }

  function stepNeighborDept(delta = 1) {
    const cur = getActiveNeighborDept();
    const step = Number(delta) < 0 ? -1 : 1;
    const nextIdx = (cur.index + step + NEIGHBOR_DEPTS.length) % NEIGHBOR_DEPTS.length;
    return switchNeighborDept(NEIGHBOR_DEPTS[nextIdx].id);
  }

  // v15.0 Six-Department Garden Stamp Passport (pure zero-write progress reader + 1-time +40✨ & 💎×1 diplomat box)
  function resolveStrictPassportDeptKey(deptIdOrAlias) {
    if (deptIdOrAlias === undefined || deptIdOrAlias === null || deptIdOrAlias === '') {
      const st = getState();
      return resolveNeighborDeptKey(st && st.activeNeighborDeptId) || 'dept_search';
    }
    if (typeof deptIdOrAlias === 'number') {
      if (!Number.isInteger(deptIdOrAlias) || deptIdOrAlias < 0 || deptIdOrAlias >= NEIGHBOR_DEPTS.length) return null;
      return NEIGHBOR_DEPTS[deptIdOrAlias].id;
    }
    if (typeof deptIdOrAlias !== 'string') return null;
    const raw = deptIdOrAlias.trim();
    if (!raw || raw === '__proto__' || raw === 'constructor' || raw === 'prototype' || /[<>"'`]/.test(raw)) return null;
    return resolveNeighborDeptKey(raw);
  }

  function extractVisitedDeptSetPure() {
    const ds = getDS();
    const st = getState();
    const set = new Set();
    let hasCoreSource = false;

    if (ds && typeof ds.getGardenPassportProgress === 'function') {
      try {
        const cp = ds.getGardenPassportProgress();
        if (cp && typeof cp === 'object') {
          hasCoreSource = true;
          const arr = cp.visitedDepts || cp.visitedIds || cp.stampedDepts || [];
          if (Array.isArray(arr)) {
            arr.forEach(id => {
              const k = resolveNeighborDeptKey(typeof id === 'object' && id ? id.id : id);
              if (k) set.add(k);
            });
          }
          if (Array.isArray(cp.depts || cp.stamps)) {
            (cp.depts || cp.stamps).forEach(item => {
              if (item && (item.stamped || item.visited)) {
                const k = resolveNeighborDeptKey(item.id || item.deptId);
                if (k) set.add(k);
              }
            });
          }
        }
      } catch (_) {}
    }

    if (!hasCoreSource && st && st.visitedGardenDepts !== undefined) {
      hasCoreSource = true;
      const raw = st.visitedGardenDepts;
      if (Array.isArray(raw)) {
        raw.forEach(id => {
          const k = resolveNeighborDeptKey(id);
          if (k) set.add(k);
        });
      } else if (raw && typeof raw === 'object') {
        Object.keys(raw).forEach(k => {
          const v = raw[k];
          const ok = typeof v === 'object' && v ? (v.visited !== false && v.stamped !== false) : Boolean(v);
          if (ok) {
            const rk = resolveNeighborDeptKey(k);
            if (rk) set.add(rk);
          }
        });
      }
    }

    if (!hasCoreSource) {
      runtime.visitedGardenDepts.forEach(id => {
        const k = resolveNeighborDeptKey(id);
        if (k) set.add(k);
      });
      if (set.size === 0) {
        const curId = resolveNeighborDeptKey((st && st.activeNeighborDeptId) || 'dept_search') || 'dept_search';
        set.add(curId);
      }
    }
    return set;
  }

  function isGardenPassportClaimedPure() {
    const ds = getDS();
    const st = getState();
    if (ds && typeof ds.getGardenPassportProgress === 'function') {
      try {
        const cp = ds.getGardenPassportProgress();
        if (cp && typeof cp === 'object' && ('claimed' in cp || 'rewardClaimed' in cp)) {
          return Boolean(cp.claimed || cp.rewardClaimed);
        }
      } catch (_) {}
    }
    if (st && st.gardenPassportClaimed !== undefined) {
      const raw = st.gardenPassportClaimed;
      if (raw && typeof raw === 'object') return Boolean(raw.claimed);
      return Boolean(raw);
    }
    return Boolean(runtime.gardenPassportClaimed);
  }

  function getGardenPassportProgress() {
    const visitedSet = extractVisitedDeptSetPure();
    const claimed = isGardenPassportClaimedPure();
    const visitedMap = {};
    const stamps = NEIGHBOR_DEPTS.map((d, index) => {
      const isStamped = visitedSet.has(d.id);
      visitedMap[d.id] = isStamped;
      return {
        id: d.id,
        deptId: d.id,
        index,
        flag: d.flag,
        deptName: d.deptName,
        gardenName: d.gardenName,
        gooseName: d.gooseName,
        shortLabel: d.shortLabel,
        stamped: isStamped,
        visited: isStamped,
      };
    });
    const visitedDepts = stamps.filter(x => x.stamped).map(x => x.id);
    const stampedCount = visitedDepts.length;
    const requiredCount = 6;
    const allVisited = stampedCount >= requiredCount;
    const canClaim = allVisited && !claimed;
    const summary = claimed
      ? `🛂 11部门串门集章护照：已打卡 ${stampedCount}/${NEIGHBOR_DEPTS.length} 展台，外交官礼盒（+40✨ + 💎紫水晶×1）已领妥！`
      : (canClaim
          ? `🛂 11部门串门集章护照：已集满 ${stampedCount}/${requiredCount} 枚展台印章！快领【🎁 串门外交官礼盒 (+40✨ + 💎紫水晶×1)】吧！`
          : `🛂 11部门串门集章护照：已盖章 ${stampedCount}/${requiredCount} 展台（再逛 ${Math.max(0, requiredCount - stampedCount)} 个展台即可领 +40✨ + 💎紫水晶×1）！`);
    return attachSafeStringify({
      visitedDepts,
      visitedIds: visitedDepts,
      stampedDepts: visitedDepts,
      visitedMap,
      stamps,
      depts: stamps,
      stampedCount,
      visitedCount: stampedCount,
      totalCount: NEIGHBOR_DEPTS.length,
      requiredCount,
      remainingCount: Math.max(0, requiredCount - stampedCount),
      allVisited,
      allStamped: allVisited,
      completed: allVisited,
      claimed,
      rewardClaimed: claimed,
      passportClaimed: claimed,
      canClaim,
      canClaimReward: canClaim,
      rewardPoints: 40,
      rewardAmber: 1,
      rewardMat: 'amber',
      rewardMatQty: 1,
      rewardSummary: '+40✨ 积分 + 💎紫水晶×1',
      summary,
      summaryText: summary,
      message: summary,
      text: summary,
    });
  }

  function recordGardenDeptVisit(deptIdOrAlias, opts = {}) {
    const ds = getDS();
    const st = getState();
    const resolved = resolveStrictPassportDeptKey(deptIdOrAlias);
    if (!resolved) {
      const curProg = getGardenPassportProgress();
      const errMsg = '⚠️ 未找到对应的部门主题 Skill 基地，无法盖章哦！';
      return attachSafeStringify({
        ok: false,
        reason: 'invalid_dept_id',
        deptId: String(deptIdOrAlias ?? ''),
        newlyStamped: false,
        stampedCount: curProg.stampedCount,
        totalCount: curProg.totalCount,
        progress: curProg,
        summary: errMsg,
        message: errMsg,
      });
    }

    const beforeProg = getGardenPassportProgress();
    const alreadyVisited = beforeProg.visitedDepts.includes(resolved);
    runtime.visitedGardenDepts.add(resolved);

    let handledByCore = false;
    if (ds && typeof ds.recordGardenDeptVisit === 'function') {
      try {
        ds.recordGardenDeptVisit(resolved, Object.assign({ silent: Boolean(opts.silent) }, opts));
        handledByCore = true;
      } catch (_) {}
    }

    if (!handledByCore && ds && st) {
      ds.batch(s => {
        if (Array.isArray(s.visitedGardenDepts)) {
          if (!s.visitedGardenDepts.includes(resolved)) s.visitedGardenDepts.push(resolved);
        } else {
          if (!s.visitedGardenDepts || typeof s.visitedGardenDepts !== 'object') {
            s.visitedGardenDepts = {};
          }
          s.visitedGardenDepts[resolved] = true;
        }
      });
    }

    if (!opts.silentRefresh) {
      pruneAndRefreshContainers('neighbor');
    }
    const nextProg = getGardenPassportProgress();
    return attachSafeStringify({
      ok: true,
      deptId: resolved,
      newlyStamped: !alreadyVisited,
      alreadyVisited,
      stampedCount: nextProg.stampedCount,
      totalCount: nextProg.totalCount,
      canClaim: nextProg.canClaim,
      progress: nextProg,
      summary: nextProg.summary,
      message: nextProg.summary,
    });
  }

  function claimGardenPassportReward(opts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return attachSafeStringify({ ok: false, reason: 'no_state', rewardPoints: 0, message: '状态未就绪' });

    const prog = getGardenPassportProgress();
    if (prog.claimed) {
      const msg = '🛂 你已经领过一次性【串门外交官礼盒 (+40✨ + 💎紫水晶×1)】啦，六大部门的大门永远为你敞开！';
      runtime.lastNeighborNotice = msg;
      if (!opts.silent) pushLog(msg);
      pruneAndRefreshContainers('neighbor');
      return attachSafeStringify({
        ok: false,
        alreadyClaimed: true,
        reason: 'already_claimed',
        rewardPoints: 0,
        rewardPts: 0,
        rewardAmber: 0,
        progress: prog,
        summary: msg,
        message: msg,
      });
    }

    if (!prog.allVisited) {
      if (!opts.silent) playSfx('error');
      const unvisited = prog.stamps.filter(x => !x.stamped).map(x => x.shortLabel).join('、');
      const msg = `🛂 还差 ${prog.remainingCount} 枚印章（未去：${unvisited}）！点护照栏上带「○」的部门印章就能一键跨岛过去盖章哦！`;
      runtime.lastNeighborNotice = msg;
      if (!opts.silent) pushLog(msg);
      pruneAndRefreshContainers('neighbor');
      return attachSafeStringify({
        ok: false,
        alreadyClaimed: false,
        reason: 'incomplete',
        remainingCount: prog.remainingCount,
        rewardPoints: 0,
        rewardPts: 0,
        rewardAmber: 0,
        stampedCount: prog.stampedCount,
        requiredCount: prog.totalCount,
        progress: prog,
        summary: msg,
        message: msg,
      });
    }

    const pts0 = Number(st.points || 0);
    const amb0 = Number((st.mats && st.mats.amber) || 0);
    let delegatedCore = false;

    if (typeof ds.claimGardenPassportReward === 'function') {
      try {
        const cr = ds.claimGardenPassportReward({ silent: Boolean(opts.silent) });
        delegatedCore = Boolean(cr && cr.ok);
      } catch (_) {}
    }

    const ptsDiff = Number(st.points || 0) - pts0;
    const ambDiff = Number((st.mats && st.mats.amber) || 0) - amb0;
    if (ptsDiff < 40) {
      ds.addPoints(40 - Math.max(0, ptsDiff), 'garden_passport_reward');
    }
    if (ambDiff < 1) {
      ds.updateMats({ amber: 1 - Math.max(0, ambDiff) });
    }

    runtime.gardenPassportClaimed = true;
    if (!delegatedCore) {
      ds.batch(s => {
        s.gardenPassportClaimed = true;
        s.factors.crossFlow = Math.min(100, (s.factors.crossFlow || 78) + 8);
      });
    }

    markDaily('workshop_or_social');
    if (!opts.silent) playSfx('reward');

    const msg = '🛂 六大部门串门集章护照 6/6 全满贯！恭喜荣膺【绿洲串门外交官】，获赠一次性礼盒：+40✨ 积分 + 💎紫水晶×1！';
    runtime.lastNeighborNotice = msg;

    if (!delegatedCore && !opts.silent) {
      spawnFloat(0.50, 0.33, '🛂 串门外交官礼盒 +40✨ +1💎!', '#fde047');
      pushLog(msg);
      ds.emit('neighbor:passportClaimed', {
        ok: true,
        rewardPoints: 40,
        rewardPts: 40,
        rewardAmber: 1,
        rewardMat: 'amber',
        rewardMatQty: 1,
        stampedCount: 6,
      });
    }
    ds.emit('economy:passportRewardClaimed', {
      rewardPoints: 40,
      amberGained: 1,
      stampedCount: 6,
    });

    pruneAndRefreshContainers('neighbor');
    pruneAndRefreshContainers('pad');
    pruneAndRefreshContainers('forge');
    pruneAndRefreshContainers('store');

    const nextProg = getGardenPassportProgress();
    return attachSafeStringify({
      ok: true,
      alreadyClaimed: false,
      rewardPoints: 40,
      rewardPts: 40,
      pointsGained: 40,
      rewardAmber: 1,
      amberGained: 1,
      rewardMat: 'amber',
      rewardMatQty: 1,
      stampedCount: 6,
      progress: nextProg,
      summary: msg,
      message: msg,
    });
  }

  function getDeptCoopBasketStatus() {
    const ds = getDS();
    const st = getState();
    const raw = (st && st.deptCoopBasket && typeof st.deptCoopBasket === 'object') ? st.deptCoopBasket : null;
    const ext = (ds && typeof ds.getDeptCoopBasket === 'function') ? ds.getDeptCoopBasket() : null;
    const src = (ext && typeof ext === 'object') ? ext : raw;

    const srcPct = src ? Number(src.progress ?? src.pct ?? src.percent ?? 0) : 0;
    const progress = Math.max(0, Math.min(100, Math.round(Math.max(
      Number.isFinite(srcPct) ? srcPct : 0,
      runtime.coopBasket.progress || 0
    ))));
    const claimed = Boolean(
      runtime.coopBasket.claimed ||
      (src && (src.claimed || src.rewardClaimed || src.claimedToday)) ||
      (raw && (raw.claimed || raw.rewardClaimed || raw.claimedToday))
    );
    const fromSrcDepts = src && Array.isArray(src.contributedDepts) ? src.contributedDepts
      : (src && Array.isArray(src.visitedDepts) ? src.visitedDepts : []);
    const contributedDepts = Array.from(new Set([
      ...fromSrcDepts,
      ...Array.from(runtime.coopBasket.contributedDepts),
    ]));

    return {
      progress,
      pct: progress,
      claimed,
      readyToClaim: !claimed && progress >= 100,
      contributedDepts,
      rewardPoints: 45,
      rewardAmber: 1,
    };
  }

  function contributeDeptCoopBasket(deptIdOrOpts, actionKind = 'visit', customGain = null, extraOpts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state' };

    if (deptIdOrOpts && typeof deptIdOrOpts === 'object') {
      extraOpts = deptIdOrOpts;
      actionKind = deptIdOrOpts.action || deptIdOrOpts.kind || 'visit';
      customGain = deptIdOrOpts.gain ?? deptIdOrOpts.delta ?? null;
      deptIdOrOpts = deptIdOrOpts.deptId || deptIdOrOpts.id;
    }

    const dept = getNeighborDeptById(deptIdOrOpts) || getActiveNeighborDept();
    const key = `${dept.id}:${actionKind}`;
    const curStatus = getDeptCoopBasketStatus();

    if (runtime.coopBasket.actionKeys.has(key)) {
      return {
        ok: false,
        reason: 'already_contributed_action',
        progress: curStatus.progress,
        claimed: curStatus.claimed,
        message: `🧺 今天已经用这种方式给【${dept.deptName}】添过一次下午茶果子啦，换个部门逛逛或留张字条吧！`,
      };
    }

    const gainMap = { visit: 20, steal: 20, prompt: 25, note: 30, fruit: 25 };
    const gain = Math.max(5, Math.min(100, Number(customGain || gainMap[actionKind] || 20)));
    const nextPct = Math.min(100, curStatus.progress + gain);

    runtime.coopBasket.actionKeys.add(key);
    runtime.coopBasket.contributedDepts.add(dept.id);
    runtime.coopBasket.progress = nextPct;

    if (typeof ds.addDeptCoopProgress === 'function') {
      const snap = ds.addDeptCoopProgress(gain, dept.id, actionKind);
      runtime.coopBasket.progress = snap && typeof snap.progress === 'number' ? snap.progress : nextPct;
    } else if (typeof ds.contributeDeptCoopBasket === 'function') {
      try { ds.contributeDeptCoopBasket(dept.id, gain, actionKind); } catch (_) {}
      runtime.coopBasket.progress = nextPct;
    } else {
      runtime.coopBasket.progress = nextPct;
      const mergedDepts = Array.from(new Set([...curStatus.contributedDepts, dept.id]));
      ds.batch(s => {
        const prev = (s.deptCoopBasket && typeof s.deptCoopBasket === 'object') ? s.deptCoopBasket : {};
        s.deptCoopBasket = Object.assign({}, prev, {
          progress: Math.max(Number(prev.progress || 0), nextPct),
          pct: Math.max(Number(prev.pct || 0), nextPct),
          contributedDepts: mergedDepts,
          claimed: Boolean(prev.claimed || runtime.coopBasket.claimed),
        });
      });
    }

    if (actionKind === 'fruit') {
      markDaily('workshop_or_social');
      playSfx('water');
      spawnFloat(0.50, 0.34, `🌈 互助果篮 +${gain}%!`, '#fbbf24');
      const fMsg = nextPct >= 100
        ? `🌈 好耶！你帮【${dept.deptName}】添了一把鲜果，六大部门周三下午茶果篮已凑满 100%，快领 +45✨ + 💎紫水晶×1 吧！`
        : `🍊 已帮【${dept.deptName}】往跨组下午茶果篮添了一把鲜果（当前进度 ${nextPct}%）！`;
      runtime.lastNeighborNotice = fMsg;
      pushLog(fMsg);
    }

    if (!extraOpts.silentRefresh) {
      pruneAndRefreshContainers('neighbor');
    }
    return {
      ok: true,
      deptId: dept.id,
      added: gain,
      progress: nextPct,
      readyToClaim: !curStatus.claimed && nextPct >= 100,
    };
  }

  function claimDeptCoopBasket() {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    const status = getDeptCoopBasketStatus();
    if (status.claimed) {
      const msg = '🎉 本期【六大部门周三下午茶互助果篮】礼盒已经领过啦，大家正美滋滋喝着南洋拉茶呢！';
      runtime.lastNeighborNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('neighbor');
      return { ok: false, reason: 'already_claimed', message: msg };
    }
    if (status.progress < 100) {
      playSfx('error');
      const msg = `🧺 下午茶互助果篮还差一点点装满（当前 ${status.progress}%）！跨桥逛逛别的部门、抄条好词或留张暖心字条就能凑够 100% 啦！`;
      runtime.lastNeighborNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('neighbor');
      return { ok: false, reason: 'not_full', progress: status.progress, message: msg };
    }

    const pts0 = Number(st.points || 0);
    const amb0 = Number((st.mats && st.mats.amber) || 0);
    let delegatedCoreClaim = false;

    if (typeof ds.claimDeptCoopReward === 'function') {
      try {
        const cr = ds.claimDeptCoopReward();
        delegatedCoreClaim = Boolean(cr && cr.ok);
      } catch (_) {}
    } else if (typeof ds.claimDeptCoopBasket === 'function') {
      try {
        const cr = ds.claimDeptCoopBasket();
        delegatedCoreClaim = Boolean(cr && cr.ok);
      } catch (_) {}
    }

    const ptsDiff = Number(st.points || 0) - pts0;
    const ambDiff = Number((st.mats && st.mats.amber) || 0) - amb0;
    if (ptsDiff < 45) {
      ds.addPoints(45 - Math.max(0, ptsDiff), 'dept_coop_basket');
    }
    if (ambDiff < 1) {
      ds.updateMats({ amber: 1 - Math.max(0, ambDiff) });
    }

    runtime.coopBasket.claimed = true;
    runtime.coopBasket.progress = 100;
    if (!delegatedCoreClaim) {
      ds.batch(s => {
        const prev = (s.deptCoopBasket && typeof s.deptCoopBasket === 'object') ? s.deptCoopBasket : {};
        s.deptCoopBasket = Object.assign({}, prev, {
          progress: 100,
          pct: 100,
          claimed: true,
          rewardClaimed: true,
          claimedToday: true,
        });
        s.factors.crossFlow = Math.min(100, (s.factors.crossFlow || 75) + 6);
      });
    }

    markDaily('workshop_or_social');
    tryUnlockAchievement('coop_tea');
    playSfx('reward');

    const msg = '🌈 六大部门跨组互助果篮凑满开席啦！全组喜提周三南洋下午茶，奖励你 +45✨ 积分 + 💎紫水晶×1！';
    runtime.lastNeighborNotice = msg;
    if (!delegatedCoreClaim) {
      spawnFloat(0.50, 0.32, '🌈 周三下午茶礼 +45✨ +1💎!', '#fde047');
      pushLog(msg);
      ds.emit('neighbor:coopClaimed', { rewardPoints: 45, rewardAmber: 1 });
    }
    ds.emit('economy:coopBasketClaimed', { points: 45, amber: 1 });
    pruneAndRefreshContainers('neighbor');
    pruneAndRefreshContainers('pad');
    pruneAndRefreshContainers('forge');
    pruneAndRefreshContainers('store');
    return { ok: true, pointsGained: 45, amberGained: 1, message: msg };
  }

  function postNeighborNote(deptIdOrText, maybeText) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    let deptId = null;
    let rawText = '';

    if (deptIdOrText && typeof deptIdOrText === 'object') {
      deptId = deptIdOrText.deptId || deptIdOrText.id;
      rawText = deptIdOrText.text ?? deptIdOrText.note ?? '';
    } else if (maybeText !== undefined) {
      deptId = deptIdOrText;
      rawText = maybeText;
    } else {
      deptId = getActiveNeighborDept().id;
      rawText = deptIdOrText;
    }

    const dept = getNeighborDeptById(deptId) || getActiveNeighborDept();
    const clean = String(rawText ?? '').trim().slice(0, 120);
    if (!clean) {
      playSfx('error');
      const warn = '⚠️ 先在留言木牌上写一句串门问候吧！';
      runtime.lastNeighborNotice = warn;
      pushLog(warn);
      pruneAndRefreshContainers('neighbor');
      return { ok: false, reason: 'empty_note', message: warn };
    }

    const formatted = `串门小伙伴（${st.anonId || '工位D-08'}）：${clean}`;
    if (!st.neighborBoardNotes || typeof st.neighborBoardNotes !== 'object') {
      st.neighborBoardNotes = {};
    }
    if (!Array.isArray(st.neighborBoardNotes[dept.id])) {
      st.neighborBoardNotes[dept.id] = [];
    }
    st.neighborBoardNotes[dept.id].unshift(formatted);
    if (st.neighborBoardNotes[dept.id].length > 10) {
      st.neighborBoardNotes[dept.id].length = 10;
    }
    runtime.neighborNotes[dept.id] = st.neighborBoardNotes[dept.id].slice();
    runtime.neighborNoteDraft = '';

    ds.batch(s => {
      s.factors.crossFlow = Math.min(100, (s.factors.crossFlow || 70) + 3);
    });
    contributeDeptCoopBasket(dept.id, 'note', 30, { silentRefresh: true });
    markDaily('workshop_or_social');
    playSfx('friend');

    const basketAfterNote = getDeptCoopBasketStatus();
    const msg = `📌 已在【${dept.deptName} · ${dept.gardenName}】护园木牌留下友善字条（下午茶互助果篮进度 ${basketAfterNote.progress}%）！`;
    runtime.lastNeighborNotice = msg;
    pushLog(msg);
    ds.emit('economy:neighborNotePosted', { deptId: dept.id, note: formatted });
    pruneAndRefreshContainers('neighbor');
    return { ok: true, deptId: dept.id, note: formatted, coopProgress: basketAfterNote.progress, message: msg };
  }

  function hangNeighborBlessingPlaque(deptIdOrPlaqueId, maybePresetIdx) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    let plaqueId = '';
    let deptKey = '';
    let idxNum = maybePresetIdx;

    if (deptIdOrPlaqueId && typeof deptIdOrPlaqueId === 'object') {
      plaqueId = String(deptIdOrPlaqueId.plaqueId || deptIdOrPlaqueId.blessingId || deptIdOrPlaqueId.id || '').trim();
      deptKey = String(deptIdOrPlaqueId.deptId || '').trim();
      idxNum = deptIdOrPlaqueId.index ?? deptIdOrPlaqueId.presetIdx ?? maybePresetIdx;
    } else {
      const s = String(deptIdOrPlaqueId || '').trim();
      if (s.startsWith('bl_')) plaqueId = s;
      else deptKey = s;
    }

    let chosenPreset = null;
    if (plaqueId) {
      for (let i = 0; i < NEIGHBOR_DEPTS.length; i++) {
        const dId = NEIGHBOR_DEPTS[i].id;
        const found = getDeptBlessingPlaques(dId).find(p => p.id === plaqueId);
        if (found) {
          chosenPreset = found;
          break;
        }
      }
    }
    if (!chosenPreset) {
      const dept = (deptKey ? getNeighborDeptById(deptKey) : null) || getActiveNeighborDept();
      const list = getDeptBlessingPlaques(dept.id);
      const safeIdx = Number.isInteger(Number(idxNum))
        ? Math.max(0, Math.min(list.length - 1, Number(idxNum)))
        : 0;
      chosenPreset = list[safeIdx] || list[0];
    }

    const dept = getNeighborDeptById(chosenPreset.deptId) || getActiveNeighborDept();
    const formatted = `串门小伙伴（${st.anonId || '工位D-08'}）：${chosenPreset.text}`;

    ds.batch(s => {
      if (!s.neighborBoardNotes || typeof s.neighborBoardNotes !== 'object') {
        s.neighborBoardNotes = {};
      }
      if (!Array.isArray(s.neighborBoardNotes[dept.id])) {
        s.neighborBoardNotes[dept.id] = [];
      }
      if (s.neighborBoardNotes[dept.id][0] !== formatted) {
        s.neighborBoardNotes[dept.id].unshift(formatted);
        if (s.neighborBoardNotes[dept.id].length > 12) {
          s.neighborBoardNotes[dept.id].length = 12;
        }
      }
      s.factors.crossFlow = Math.min(100, (s.factors.crossFlow || 70) + 3);
    });
    runtime.neighborNotes[dept.id] = st.neighborBoardNotes[dept.id].slice();

    const today = nowSgtYmdStr();
    const eligibleBefore = canClaimDailyGardenBlessing();
    const pts0 = Number(st.points || 0);
    let emittedCore = false;

    if (typeof ds.claimDailyGardenBlessingBonus === 'function') {
      try {
        const cr = ds.claimDailyGardenBlessingBonus({ deptId: dept.id, silent: true });
        emittedCore = Boolean(cr && !cr.alreadyClaimed);
      } catch (_) {}
    } else {
      contributeDeptCoopBasket(dept.id, 'blessing', 15, { silentRefresh: true });
    }

    let bonusPts = 0;
    if (eligibleBefore) {
      const ptsDiff = Number(st.points || 0) - pts0;
      if (ptsDiff < 10) {
        ds.addPoints(10 - Math.max(0, ptsDiff), 'daily_garden_blessing');
      }
      bonusPts = 10;
      runtime.dailyGardenBlessingDate = today;
      ds.batch(s => { s.dailyGardenBlessingDate = today; });
      playSfx('reward');
      if (!emittedCore) {
        spawnFloat(0.53, 0.36, '🎁 跨组加油卡挂好啦 +10✨!', '#fde047');
        ds.emit('neighbor:blessingClaimed', { dateKey: today, deptId: dept.id, plaqueId: chosenPreset.id, rewardPoints: 10 });
        ds.emit('garden:blessingPinned', { dateKey: today, deptId: dept.id, plaqueId: chosenPreset.id, rewardPoints: 10 });
      }
    } else {
      playSfx('friend');
      ds.emit('garden:blessingPinned', { dateKey: today, deptId: dept.id, plaqueId: chosenPreset.id, rewardPoints: 0 });
    }

    const msg = bonusPts > 0
      ? `🎁 已在【${dept.flag} ${dept.deptName}】挂上跨组加油卡「${chosenPreset.label}」！每日首挂奖励 +10✨ 积分！`
      : `🎁 已在【${dept.flag} ${dept.deptName}】再挂一枚跨组加油卡「${chosenPreset.label}」（今日首挂 +10✨ 已领过啦）！`;
    runtime.lastNeighborNotice = msg;
    pushLog(msg);
    ds.emit('economy:gardenBlessingHung', {
      deptId: dept.id,
      plaqueId: chosenPreset.id,
      label: chosenPreset.label,
      note: formatted,
      rewardPoints: bonusPts,
      alreadyClaimed: bonusPts === 0,
    });
    pruneAndRefreshContainers('neighbor');
    pruneAndRefreshContainers('store');
    return {
      ok: true,
      deptId: dept.id,
      plaqueId: chosenPreset.id,
      label: chosenPreset.label,
      note: formatted,
      rewardPoints: bonusPts,
      pointsGained: bonusPts,
      alreadyClaimed: bonusPts === 0,
      message: msg,
    };
  }

  function isNeighborShieldActive() {
    return {
      active: false,
      isProtected: false,
      simMode: 'open_24h',
      reason: 'open_24h',
      bannerZh: '✨ 11部门展台全天开放串门采风！随时领星光、一键下载复用作品包 (.zip)',
      bannerEn: '✨ All 11 Department Showcases Open 24/7 for Inspiration & .zip Reuse!',
    };
  }

  function setShieldSimMode(mode) {
    runtime.shieldSimMode = mode || 'open_24h';
    const status = isNeighborShieldActive();
    const msg = '✨ 11部门共创展台全天无门槛开放串门采风，随时可领星光或一键下载复用作品包 (.zip)！';
    runtime.lastNeighborNotice = msg;
    pushLog(msg);
    pruneAndRefreshContainers('neighbor');
    return status;
  }

  function getDualTrackLeaderboard(sortBy = 'health') {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return [];

    const ownHealth = ds.calcOverallTreeHealth();
    const ownMeta = ds.TREE_MODE_META[st.treeMode] || { icon: '🌿', tagZh: '枝繁叶茂' };
    const allDepts = getAllNeighborDepts();

    const list = [
      {
        id: 'self_dept',
        isSelf: true,
        flag: '🏝️',
        name: '咱们自己的组（本部门）',
        gardenName: '专属绿洲',
        weather: `${ownMeta.icon} ${humanize(ownMeta.tagZh)}`,
        health: ownHealth,
        delta: '+14%',
        deltaVal: 14,
        topPrompt: humanize((st.prompts && st.prompts[0] && st.prompts[0].title) || '需求漏想边界自查小助手'),
      },
      ...allDepts.map(d => ({
        id: d.id,
        legacyId: d.legacyId,
        isSelf: false,
        flag: d.flag,
        deptName: d.deptName,
        gardenName: d.gardenName,
        name: `${d.flag} ${d.deptName} · ${d.gardenName}`,
        weather: d.weather,
        health: d.health,
        delta: d.delta,
        deltaVal: d.deltaVal,
        gooseName: d.gooseName,
        guardedByGoose: true,
        stealableMat: d.stealableMat,
        stealMatQty: d.stealMatQty,
        stolen: d.stolen,
        overflowPoolQty: d.overflowPoolQty,
        topPrompt: d.topPrompt,
      })),
    ];

    if (sortBy === 'delta') {
      list.sort((a, b) => b.deltaVal - a.deltaVal || b.health - a.health);
    } else {
      list.sort((a, b) => b.health - a.health || b.deltaVal - a.deltaVal);
    }
    return list;
  }

  const PET_RAID_PER_GARDEN_COOLDOWN_MS = 60 * 1000; // Lightweight 1-min per-garden soft cooldown (NEVER 1 hour!)

  function pickVariedSkillForRaid(dept, explicitCropWork) {
    if (!Array.isArray(runtime.recentRaidedSkillKeys)) runtime.recentRaidedSkillKeys = [];
    if (explicitCropWork && (explicitCropWork.title || explicitCropWork.name)) {
      const k = String(explicitCropWork.id || explicitCropWork.title || explicitCropWork.name);
      runtime.recentRaidedSkillKeys = [k].concat(runtime.recentRaidedSkillKeys.filter(x => x !== k)).slice(0, 12);
      return {
        id: explicitCropWork.id || `raid_plot_${dept.id}_${Date.now().toString(36)}`,
        title: String(explicitCropWork.title || explicitCropWork.name),
        body: String(explicitCropWork.body || explicitCropWork.prompt || explicitCropWork.summary || explicitCropWork.title || ''),
        summary: String(explicitCropWork.summary || `${dept.deptName}（${dept.gardenName}）精选 Skill`),
        authorName: String(explicitCropWork.authorName || explicitCropWork.author || `${dept.deptName}共创作者`),
        role: String(explicitCropWork.role || 'ProdBuilder'),
      };
    }

    const candidates = [];
    const seenTitle = new Set();
    const pushCandidate = (item) => {
      if (!item || !item.title) return;
      const t = String(item.title).trim();
      if (!t || seenTitle.has(t)) return;
      seenTitle.add(t);
      candidates.push({
        id: String(item.id || `sk_${candidates.length}_${t.slice(0, 12)}`),
        title: t,
        body: String(item.body || item.prompt || item.summary || t),
        summary: String(item.summary || `${dept.deptName}精选共创 Skill`),
        authorName: String(item.authorName || item.author || `${dept.deptName}共创作者`),
        role: String(item.role || 'ProdBuilder'),
      });
    };

    try {
      const plots = getNeighborFarm16Plots(dept.id);
      if (Array.isArray(plots)) {
        plots.forEach(p => { if (p && p.cropWork) pushCandidate(p.cropWork); });
      }
    } catch (_) {}
    try {
      const pbs = buildDynamicDeptPlaybooks(dept);
      if (Array.isArray(pbs)) {
        pbs.forEach(pb => pushCandidate({ id: pb.id, title: pb.title, body: pb.body, summary: pb.scene || dept.gardenName }));
      }
    } catch (_) {}
    const allDepts = getAllNeighborDepts();
    for (let i = 0; i < allDepts.length; i++) {
      const d = allDepts[i];
      if (!d) continue;
      pushCandidate({ id: `dept_pack_${d.id}`, title: d.topPrompt, body: d.topPromptBody || d.topPrompt, summary: `${d.deptName}代表作品包` });
    }

    const fresh = candidates.filter(c => !runtime.recentRaidedSkillKeys.includes(c.id) && !runtime.recentRaidedSkillKeys.includes(c.title));
    const pickPool = fresh.length > 0 ? fresh : candidates;
    const cursor = Number(runtime.raidSkillPickCursor || 0);
    const chosen = pickPool[cursor % Math.max(1, pickPool.length)] || {
      id: `dept_pack_${dept.id}`,
      title: dept.topPrompt || `${dept.deptName}代表作品包`,
      body: dept.topPromptBody || dept.topPrompt || `${dept.deptName}共创工具包`,
      summary: `${dept.deptName}（${dept.gardenName}）展台代表作品包`,
      authorName: `${dept.deptName}共创展台`,
      role: 'ProdBuilder',
    };
    runtime.raidSkillPickCursor = (cursor + 1) % Math.max(1, candidates.length);
    runtime.recentRaidedSkillKeys = [chosen.id, chosen.title]
      .concat(runtime.recentRaidedSkillKeys.filter(x => x !== chosen.id && x !== chosen.title))
      .slice(0, 14);
    return chosen;
  }

  function stealNeighbor(neighborIdOrOpts) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    const isObj = Boolean(neighborIdOrOpts && typeof neighborIdOrOpts === 'object');
    const rawId = isObj
      ? (neighborIdOrOpts.deptId || neighborIdOrOpts.neighborId || neighborIdOrOpts.id)
      : neighborIdOrOpts;

    const dept = rawId
      ? (getNeighborDeptById(rawId) || (String(rawId).startsWith('dept_') || LEGACY_TO_DEPT_ID[rawId] ? null : getActiveNeighborDept()))
      : getActiveNeighborDept();

    if (!dept) {
      return { ok: false, reason: 'not_found', message: '没找到这个部门展台哦' };
    }

    const activePet = getActiveCustomAiPet();
    const isPetDispatch = Boolean(isObj && neighborIdOrOpts.byPetDispatch);
    const forceDownloadZip = Boolean(!isPetDispatch && (!isObj || neighborIdOrOpts.downloadZip !== false));

    const dailyCaps = (ds && typeof ds.getDailyCapsSummary === 'function') ? ds.getDailyCapsSummary() : null;
    const raidsUsedToday = dailyCaps ? (Number(dailyCaps.petRaidCount) || 0) : 0;
    const maxDailyRaids = 10;
    const dailyRaidCapReached = raidsUsedToday >= maxDailyRaids;

    // Pick a varied, non-repeating Skill so consecutive raids NEVER bring back the exact same Skill!
    const pickedSkill = pickVariedSkillForRaid(dept, isObj ? (neighborIdOrOpts.cropWork || neighborIdOrOpts.skillWork) : null);

    // Lightweight 1-minute per-garden cooldown (instead of locking the entire garden for the whole day!)
    if (!runtime.lastRaidAtByDept) runtime.lastRaidAtByDept = Object.create(null);
    const nowMs = Date.now();
    const lastGardenRaidAt = Number(runtime.lastRaidAtByDept[dept.id] || 0);
    const inShortCooldown = lastGardenRaidAt > 0 && (nowMs - lastGardenRaidAt) < PET_RAID_PER_GARDEN_COOLDOWN_MS;
    const cooldownRemainSec = inShortCooldown ? Math.max(1, Math.ceil((PET_RAID_PER_GARDEN_COOLDOWN_MS - (nowMs - lastGardenRaidAt)) / 1000)) : 0;

    // Record downloaded fingerprint for the picked Skill
    recordSkillDownloadFingerprintSafe({
      id: pickedSkill.id,
      title: pickedSkill.title,
      body: pickedSkill.body,
      summary: pickedSkill.summary,
      authorName: pickedSkill.authorName,
    });

    // NEVER lock out downloading/reusing even during the 1-min soft cooldown or after 10/10 daily Starlight cap!
    if (inShortCooldown || dailyRaidCapReached) {
      safeCopy(pickedSkill.body || pickedSkill.title || '');
      const dlRes = downloadSkillZipBundle({
        id: pickedSkill.id,
        title: pickedSkill.title,
        role: pickedSkill.role || 'ProdBuilder',
        body: pickedSkill.body,
        summary: pickedSkill.summary,
        deptName: dept.deptName,
        authorName: pickedSkill.authorName,
      });
      postDownloadWorkToServer(pickedSkill.id, pickedSkill.title);
      playSfx('copy');
      spawnFloat(0.50, 0.44, `📦 已带回新 Skill《${pickedSkill.title.slice(0, 12)}》!`, '#38bdf8');
      const msg = dailyRaidCapReached
        ? `✅ 今日串门星光奖励已满 ${maxDailyRaids}/${maxDailyRaids} 次，本次仍为你免费带回全新 Skill《${pickedSkill.title}》！`
        : `⏳ 该田园刚采风过（星光冷却仅剩 ${cooldownRemainSec}s，可立刻去其他田园），本次已为你免费带回新 Skill《${pickedSkill.title}》！`;
      runtime.lastNeighborNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('neighbor');
      return {
        ok: true,
        alreadyClaimedBonus: true,
        cooldownRemainSec,
        pointsGained: 0,
        deptId: dept.id,
        deptName: dept.deptName,
        lootedSkillTitle: pickedSkill.title,
        lootedSkillId: pickedSkill.id,
        downloadedZip: dlRes && dlRes.fileName,
        message: msg,
      };
    }
    runtime.lastRaidAtByDept[dept.id] = nowMs;

    const matId = MAT_IDS.includes(dept.stealableMat) ? dept.stealableMat : 'leaf';
    const matMeta = getItemMeta(matId);
    let finalQty = Math.max(1, Number(dept.stealMatQty) || 2);

    const petSpeed = activePet ? (Number(activePet.speedStat) || 80) : 0;
    const petLoot = activePet ? (Number(activePet.lootStat) || 80) : 0;
    const petDodgedGoose = Boolean(activePet && petSpeed >= 81);
    const petFoundExtraDew = Boolean(activePet && petLoot >= 81);

    let gooseNote = '';
    let bonusDew = 0;

    if (st.astral) {
      bonusDew = 1;
      gooseNote = `（👻 替身漫游轻盈串门，向导鹅『${dept.gooseName}』热情赠予额外 1💧晨露！）`;
    } else if (petDodgedGoose) {
      gooseNote = `（⚡ 你的【${activePet.emoji || '🐾'}${activePet.name}】灵巧互动，与向导鹅『${dept.gooseName}』击掌获满额共创建材！）`;
    } else {
      gooseNote = `（🦢 向导鹅『${dept.gooseName}』拍翅欢迎串门采风！）`;
    }

    if (petFoundExtraDew && !st.astral) {
      bonusDew += 1;
    }

    const patch = { [matId]: finalQty };
    if (bonusDew > 0) patch.dew = (patch.dew || 0) + bonusDew;

    const skipClashPoints = Boolean(isObj && neighborIdOrOpts.skipClashPoints);
    const baseVisitPts = skipClashPoints ? 0 : 5;
    let petBonusPts = 0;
    let petBonusNote = '';
    if (activePet && typeof activePet === 'object') {
      const pct = Math.max(10, Math.min(30, Number(activePet.raidBonusPct) || 18));
      petBonusPts = skipClashPoints ? 0 : Math.max(1, Math.min(5, Math.round((pct / 30) * 5)));
      const pEmoji = String(activePet.emoji || '🐾');
      const pName = String(activePet.name || '守护灵宠');
      const pSkill = String(activePet.skillName || `串门星光 +${pct}%`);
      const dewExtraTxt = (petFoundExtraDew && !st.astral) ? `，额外寻得 +1💧晨露` : '';
      petBonusNote = ` 🔥【${pEmoji}${pName}】（${pSkill}）${dewExtraTxt}，灵宠串门加成 +${petBonusPts}✨！`;
    }
    const rawRaidPts = skipClashPoints ? 0 : Math.min(10, Math.max(5, baseVisitPts + petBonusPts));
    let actualRaidPts = 0;
    if (rawRaidPts > 0 && typeof ds.addPoints === 'function') {
      const ptsBeforeRaid = Number(st.points || 0);
      ds.addPoints(rawRaidPts, 'neighbor_pet_raid');
      actualRaidPts = Math.max(0, Number(st.points || 0) - ptsBeforeRaid);
    }

    let dlZipName = '';
    if (forceDownloadZip && isObj && neighborIdOrOpts.alsoDownloadZip) {
      const dlRes = downloadSkillZipBundle({
        id: pickedSkill.id,
        title: pickedSkill.title,
        role: pickedSkill.role || 'ProdBuilder',
        body: pickedSkill.body,
        summary: pickedSkill.summary,
        deptName: dept.deptName,
        authorName: pickedSkill.authorName,
      });
      dlZipName = (dlRes && dlRes.fileName) || '';
    }

    markDeptStolenState(dept.id, dept.legacyId);
    ds.batch(s => {
      s.factors.crossFlow = Math.min(100, (s.factors.crossFlow || 70) + 4);
      s.seasonProgress = Math.min(100, (s.seasonProgress || 0) + 3);
    });
    ds.updateMats(patch);
    contributeDeptCoopBasket(dept.id, 'steal', 20, { silentRefresh: true });
    markDaily('workshop_or_social');

    const totalVisitPts = actualRaidPts;
    const silentWorkshopExpedition = Boolean(isObj && neighborIdOrOpts.silentWorkshopExpedition);
    playSfx('trade');
    const spotPos = dept.id === 'dept_infra' ? { x: 0.60, y: 0.55 } : { x: 0.50, y: 0.48 };
    if (!silentWorkshopExpedition) {
      spawnFloat(
        spotPos.x,
        Math.max(0.15, spotPos.y - 0.05),
        `✨ ${activePet ? `${activePet.emoji}` : ''}借阅《${pickedSkill.title.slice(0, 10)}》+${totalVisitPts}✨!`,
        (activePet && activePet.auraHex) || '#fde047'
      );
    }

    const msg = `${isPetDispatch && activePet ? `🎒【${activePet.emoji || '🐾'}${activePet.name}】串门采风满载归来！` : '✨ 串门采风成功！'}带回全新 Skill《${pickedSkill.title}》，领到 +${totalVisitPts}✨ 星光（今日 ${Math.min(maxDailyRaids, raidsUsedToday + 1)}/${maxDailyRaids} 次 · 单园冷却 1 分钟）与共创建材 ${matMeta.icon}${matMeta.name}×${finalQty}${bonusDew ? ` + 💧晨露×${bonusDew}` : ''}${dlZipName ? `（已同步下载《${dlZipName}》）` : ''}！${gooseNote}${petBonusNote}`;
    runtime.lastNeighborNotice = msg;
    runtime.lastPetForgeNotice = msg;
    pushLog(msg);
    if (activePet && !silentWorkshopExpedition && typeof ds.emit === 'function') {
      ds.emit('pet:raidDash', {
        deptId: dept.id,
        targetX: spotPos.x,
        targetY: spotPos.y,
        pet: activePet,
        stealLine: activePet.stealLine || activePet.battleCry || `带回《${pickedSkill.title.slice(0, 12)}》！`,
        gainedIcon: matMeta.icon,
        gainedQty: finalQty,
        bonusDew,
        petBonusPts,
      });
    }
    ds.emit('economy:neighborStolen', {
      neighborId: rawId || dept.id,
      deptId: dept.id,
      lootedSkillId: pickedSkill.id,
      lootedSkillTitle: pickedSkill.title,
      mat: matId,
      qty: finalQty,
      bonusDew,
      petBonusPts: totalVisitPts,
      petDodgedGoose,
      astralBypass: Boolean(st.astral),
    });
    pruneAndRefreshContainers('neighbor');
    pruneAndRefreshContainers('forge');
    pruneAndRefreshContainers('store');
    return {
      ok: true,
      deptId: dept.id,
      deptName: dept.deptName,
      deptFlag: dept.flag,
      lootedSkillId: pickedSkill.id,
      lootedSkillTitle: pickedSkill.title,
      gainedMat: matId,
      gainedIcon: matMeta.icon,
      gainedName: matMeta.name,
      gainedQty: finalQty,
      bonusDew,
      pointsGained: totalVisitPts,
      petBonusPts,
      downloadedZip: dlZipName || undefined,
      petApplied: Boolean(activePet),
      bypassedGoose: Boolean(st.astral || petDodgedGoose),
      message: msg,
    };
  }

  function dispatchPetStealRaid(deptIdOrOpts, opts = {}) {
    const st = getState();
    const activePet = getActiveCustomAiPet();
    if (!activePet) {
      const warn = '🥚 先在灵宠工坊领养一款像素灵宠（或拖入本机 .zip 源码包），它就会驻守星光田并跨区串门采风领星光啦！';
      runtime.lastPetForgeNotice = warn;
      pushLog(warn);
      pruneAndRefreshContainers('forge', { force: true });
      return { ok: false, reason: 'no_pet', message: warn };
    }
    const allDepts = getAllNeighborDepts();
    const rawTarget = (deptIdOrOpts && typeof deptIdOrOpts === 'object')
      ? (deptIdOrOpts.deptId || deptIdOrOpts.id || 'auto')
      : String(deptIdOrOpts || 'auto').trim();

    if (!runtime.lastRaidAtByDept) runtime.lastRaidAtByDept = Object.create(null);
    const nowMs = Date.now();
    const isReadyToRaid = (d) => {
      if (!d) return false;
      const lastAt = Number(runtime.lastRaidAtByDept[d.id] || 0);
      return !lastAt || (nowMs - lastAt) >= PET_RAID_PER_GARDEN_COOLDOWN_MS;
    };

    let targetDept = null;
    if (!rawTarget || rawTarget === 'auto') {
      const readyList = allDepts.filter(isReadyToRaid);
      const pool = readyList.length > 0 ? readyList : allDepts;
      const curIdx = Number(runtime.dispatchGardenCursor || 0);
      targetDept = pool[curIdx % Math.max(1, pool.length)] || allDepts[0] || null;
      runtime.dispatchGardenCursor = (curIdx + 1) % Math.max(1, allDepts.length);
    } else {
      targetDept = getNeighborDeptById(rawTarget) || allDepts.find(isReadyToRaid) || allDepts[0];
    }
    if (!targetDept) return { ok: false, reason: 'not_found', message: '未找到目标 Skill 田园' };

    // CRITICAL: NEVER teleport the player (`switchScene` is NEVER called)!
    // In our Home Garden (`workshop`), launch the pet's autonomous cross-dept expedition out through the NE Flower Arch!
    const watchLive = opts.watchOnCanvas !== false;
    if (st && st.currentMap === 'workshop' && global.DioramaEngine && typeof global.DioramaEngine.dispatchGardenPetExpedition === 'function') {
      if (watchLive && global.OasisDialogue && typeof global.OasisDialogue.close === 'function' && opts.keepModalOpen !== true) {
        try { global.OasisDialogue.close(); } catch (_) {}
      }
      const expRes = global.DioramaEngine.dispatchGardenPetExpedition(targetDept.id, { byCommand: true });
      const departMsg = `🏃‍♂️ 已派【${activePet.emoji || '🐾'}${activePet.name}】跑出右上角花拱门去【${targetDept.flag} ${targetDept.deptName}】串门采风（你留在自家工坊即可，几秒后它就带着星光与建材跑回来）！`;
      runtime.lastPetForgeNotice = departMsg;
      pushLog(departMsg);
      pruneAndRefreshContainers('forge', { force: true });
      return {
        ok: true,
        expeditionStarted: true,
        playerTeleported: false,
        deptId: targetDept.id,
        deptName: targetDept.deptName,
        expedition: expRes && expRes.expedition ? expRes.expedition : null,
        message: departMsg,
      };
    }

    if (st && st.currentMap === 'neighbor') {
      if (watchLive && global.OasisDialogue && typeof global.OasisDialogue.close === 'function' && opts.keepModalOpen !== true) {
        try { global.OasisDialogue.close(); } catch (_) {}
      }
      return stealNeighbor({ deptId: targetDept.id, byPetDispatch: true });
    }

    return stealNeighbor({ deptId: targetDept.id, byPetDispatch: true, silentWorkshopExpedition: true });
  }

  function copyNeighborPlaybook(playbookOrDeptId, maybeSlotIdx) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    let pbId = '';
    let deptKey = '';
    let slotIdx = maybeSlotIdx;

    if (playbookOrDeptId && typeof playbookOrDeptId === 'object') {
      pbId = String(playbookOrDeptId.playbookId || playbookOrDeptId.id || '').trim();
      deptKey = String(playbookOrDeptId.deptId || '').trim();
      slotIdx = playbookOrDeptId.index ?? playbookOrDeptId.slotIdx ?? maybeSlotIdx;
    } else {
      const s = String(playbookOrDeptId || '').trim();
      if (s.startsWith('pb_') || s.startsWith('rec_')) pbId = normalizePlaybookId(s);
      else deptKey = s;
    }
    if (pbId) pbId = normalizePlaybookId(pbId);

    const all18 = getAllNeighborPlaybooks();
    let targetPb = pbId ? all18.find(x => x.id === pbId) : null;

    if (!targetPb) {
      const dept = (deptKey ? getNeighborDeptById(deptKey) : null) || getActiveNeighborDept();
      const deptList = getNeighborPlaybooks(dept.id);
      const chosenIdx = Number.isInteger(Number(slotIdx))
        ? Math.max(0, Math.min(deptList.length - 1, Number(slotIdx)))
        : (runtime.selectedPlaybookByDept[dept.id] || 0);
      targetPb = deptList[chosenIdx] || deptList[0];
    }

    if (!targetPb) return { ok: false, reason: 'not_found', message: '没找到这套镇园秘籍哦' };

    const dept = getNeighborDeptById(targetPb.deptId) || getActiveNeighborDept();
    const firstTime = !isPlaybookCopied(targetPb.id);

    runtime.copiedNeighborPlaybooks.add(targetPb.id);
    runtime.copiedNeighborPrompts.add(dept.id);
    runtime.selectedPlaybookByDept[dept.id] = targetPb.index || 0;

    safeCopy(targetPb.body);
    contributeDeptCoopBasket(dept.id, `pb_${targetPb.id}`, 20, { silentRefresh: true });
    markDaily('workshop_or_social');

    // Save AND auto-star into player's D-08 personal workbench starred folder + 1:1 RPG map sync!
    const savedPromptId = `p_${targetPb.id}`;
    const rpgKey = toRpgPlaybookKey(targetPb.id);
    ds.batch(s => {
      if (Array.isArray(s.copiedPlaybookIds)) {
        const nextMap = {};
        s.copiedPlaybookIds.forEach(k => { if (k) nextMap[toRpgPlaybookKey(normalizePlaybookId(k))] = true; });
        nextMap[rpgKey] = true;
        s.copiedPlaybookIds = nextMap;
      } else {
        if (!s.copiedPlaybookIds || typeof s.copiedPlaybookIds !== 'object') {
          s.copiedPlaybookIds = {};
        }
        s.copiedPlaybookIds[rpgKey] = true;
      }

      if (!Array.isArray(s.prompts)) s.prompts = [];
      if (!s.prompts.some(x => x && x.id === savedPromptId)) {
        s.prompts.unshift({
          id: savedPromptId,
          role: targetPb.role || 'Architect',
          title: `【${dept.deptName}秘籍】${targetPb.title}`,
          body: targetPb.body,
          uses: 1,
          starred: true,
          author: `${dept.deptName}镇园秘籍`,
        });
        if (s.prompts.length > 48) s.prompts.length = 48;
      }
      if (!Array.isArray(s.starredPromptIds)) s.starredPromptIds = [];
      if (!s.starredPromptIds.includes(savedPromptId)) {
        s.starredPromptIds.unshift(savedPromptId);
        if (s.starredPromptIds.length > 48) s.starredPromptIds.length = 48;
      }
      if (firstTime) {
        s.factors.crossFlow = Math.min(100, (s.factors.crossFlow || 70) + 4);
      }
    });

    let gainedPts = 0;
    if (firstTime) {
      gainedPts = 15;
      ds.addPoints(15, 'neighbor_playbook');
      playSfx('reward');
      spawnFloat(0.62, 0.38, '📚 秘籍入星标夹 +15✨!', '#38bdf8');
    } else {
      playSfx('click');
    }

    const totalCopied = getAllNeighborPlaybooks().filter(p => p.copied).length;
    const msg = firstTime
      ? `📚 已将【${dept.deptName}】镇园秘籍《${targetPb.title}》复制并自动收进你的 D-08 工位星标夹（已集 ${totalCopied}/18 套）！首抄奖励 +15✨！`
      : `📋 已再次复制《${targetPb.title}》（已躺在你的 D-08 工位星标夹里啦，首抄积分已领过）。`;
    runtime.lastNeighborNotice = msg;
    pushLog(msg);
    ds.emit('economy:playbookCopied', {
      playbookId: targetPb.id,
      deptId: dept.id,
      promptId: savedPromptId,
      firstTimeBonus: firstTime,
      pointsGained: gainedPts,
      totalCopied,
    });
    pruneAndRefreshContainers('neighbor');
    return {
      ok: true,
      playbookId: targetPb.id,
      promptId: savedPromptId,
      deptId: dept.id,
      title: targetPb.title,
      firstTimeBonus: firstTime,
      pointsGained: gainedPts,
      totalCopied,
      promptText: targetPb.body,
      message: msg,
    };
  }

  function stealNeighborPrompt(neighborIdOrName, maybeSlotIdx) {
    return copyNeighborPlaybook(neighborIdOrName, maybeSlotIdx);
  }

  function claimDeptHonorGift(deptIdOrOpts) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state', message: '状态未就绪' };

    const rawKey = (deptIdOrOpts && typeof deptIdOrOpts === 'object')
      ? (deptIdOrOpts.deptId || deptIdOrOpts.id || deptIdOrOpts.neighborId)
      : deptIdOrOpts;
    const dept = (rawKey ? getNeighborDeptById(rawKey) : null) || getActiveNeighborDept();
    const status = getDeptHonorStatus(dept.id);

    if (status.claimed) {
      const msg = `🎖️【${dept.deptName}】镇园看门鹅「${dept.gooseName}」的荣誉园友谢礼已经领过啦！跨桥去其他部门收齐 3/3 套秘籍还能继续领谢礼哦～`;
      runtime.lastNeighborNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('neighbor');
      return { ok: false, reason: 'already_claimed', deptId: dept.id, message: msg };
    }

    if (!status.allCopied) {
      playSfx('error');
      const msg = `📚 还差 ${status.totalCount - status.copiedCount} 套！先把【${dept.deptName}】的 3 套镇园实战秘籍全部抄回 D-08 星标夹（当前 ${status.copiedCount}/3），看门鹅「${dept.gooseName}」就会送你荣誉园友谢礼啦！`;
      runtime.lastNeighborNotice = msg;
      pushLog(msg);
      pruneAndRefreshContainers('neighbor');
      return {
        ok: false,
        reason: 'incomplete_playbooks',
        deptId: dept.id,
        copiedCount: status.copiedCount,
        totalCount: status.totalCount,
        message: msg,
      };
    }

    // Ensure all 3 playbooks of this dept are written in st.copiedPlaybookIds (both canonical & RPG alias keys)
    ds.batch(s => {
      if (!s.copiedPlaybookIds || typeof s.copiedPlaybookIds !== 'object' || Array.isArray(s.copiedPlaybookIds)) {
        const nextMap = {};
        if (Array.isArray(s.copiedPlaybookIds)) {
          s.copiedPlaybookIds.forEach(k => { if (k) nextMap[k] = true; });
        }
        s.copiedPlaybookIds = nextMap;
      }
      buildDynamicDeptPlaybooks(dept).forEach(pb => {
        s.copiedPlaybookIds[pb.id] = true;
        s.copiedPlaybookIds[toRpgPlaybookKey(pb.id)] = true;
      });
    });

    const pts0 = Number(st.points || 0);
    const mats0 = Object.assign({}, st.mats || {});
    let delegatedCore = false;

    if (typeof ds.claimDeptHonorGift === 'function') {
      try {
        const cr = ds.claimDeptHonorGift(dept.id, { skipRequirement: true, rewardMat: status.rewardMat });
        delegatedCore = Boolean(cr && cr.ok);
      } catch (_) {}
    }

    const ptsDiff = Number(st.points || 0) - pts0;
    let grantedMat = status.rewardMat;
    let anyMatDiff = 0;
    MAT_IDS.forEach(k => {
      const diff = Math.max(0, Number((st.mats && st.mats[k]) || 0) - Number(mats0[k] || 0));
      if (diff > 0) {
        anyMatDiff += diff;
        grantedMat = k;
      }
    });

    if (ptsDiff < 25) {
      ds.addPoints(25 - Math.max(0, ptsDiff), 'dept_honor_gift');
    }
    if (anyMatDiff < 1) {
      ds.updateMats({ [status.rewardMat]: 1 });
      grantedMat = status.rewardMat;
    }

    runtime.honoredGardenDepts.add(dept.id);
    if (!delegatedCore) {
      ds.batch(s => {
        if (Array.isArray(s.honoredGardenDepts)) {
          if (!s.honoredGardenDepts.includes(dept.id)) s.honoredGardenDepts.push(dept.id);
        } else {
          if (!s.honoredGardenDepts || typeof s.honoredGardenDepts !== 'object') {
            s.honoredGardenDepts = {};
          }
          s.honoredGardenDepts[dept.id] = { claimed: true, date: nowSgtYmdStr(), rewardMat: grantedMat };
        }
        s.factors.crossFlow = Math.min(100, (s.factors.crossFlow || 75) + 5);
      });
    }

    contributeDeptCoopBasket(dept.id, 'honor_gift', 25, { silentRefresh: true });
    markDaily('workshop_or_social');
    playSfx('reward');

    const grantedMeta = getItemMeta(grantedMat) || FALLBACK_ITEMS.amber;
    const honoredTotal = getAllDeptHonorStatuses().filter(x => x.claimed).length;
    const msg = `🎖️ 看门大白鹅「${dept.gooseName}」郑重拍翅敬礼！恭喜收齐【${dept.flag} ${dept.deptName}】3/3 套镇园秘籍，获赠荣誉园友谢礼：+25✨ 积分 + ${grantedMeta.icon}${grantedMeta.name}×1（已获荣誉园友 ${honoredTotal}/6 园）！`;
    runtime.lastNeighborNotice = msg;

    if (!delegatedCore) {
      spawnFloat(0.54, 0.35, `🎖️ 荣誉园友谢礼 +25✨ +1${grantedMeta.icon}!`, '#fde047');
      pushLog(msg);
      ds.emit('neighbor:honorGiftClaimed', {
        deptId: dept.id,
        deptName: dept.deptName,
        gooseName: dept.gooseName,
        pointsGained: 25,
        rewardMat: grantedMat,
        rewardMatQty: 1,
        honoredTotal,
      });
    }
    ds.emit('economy:deptHonorClaimed', {
      deptId: dept.id,
      pointsGained: 25,
      rewardMat: grantedMat,
      rewardMatQty: 1,
      honoredTotal,
    });

    pruneAndRefreshContainers('neighbor');
    pruneAndRefreshContainers('pad');
    pruneAndRefreshContainers('forge');
    pruneAndRefreshContainers('store');

    return {
      ok: true,
      deptId: dept.id,
      deptName: dept.deptName,
      gooseName: dept.gooseName,
      pointsGained: 25,
      rewardMat: grantedMat,
      rewardMatQty: 1,
      honoredTotal,
      message: msg,
    };
  }

  // --------------------------------------------------------------------------
  // 7. SMOOTH COZY HAND-DRAWN PANEL RENDERERS (100% Plain Talk & XSS-Safe)
  // --------------------------------------------------------------------------
  function resolveContainer(target) {
    if (!target) return null;
    if (typeof target === 'string' && typeof document !== 'undefined') {
      return document.querySelector(target);
    }
    if (typeof target === 'object' && target.nodeType === 1) return target;
    return null;
  }

  function renderWarmWoodBanner(textHtml, extraRightHtml) {
    return `
      <div class="econ-cozy-banner">
        <span>${textHtml}</span>
        ${extraRightHtml || ''}
      </div>
    `;
  }

  // 7A-0. East-Gate Home Dept Orchard Overview (`workshop` — Clean Signpost, Zero Flowerpot Clutter)
  function buildHomeGardenPanelHtml(opts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return '<div class="sec-card">本部门共育果圃加载中…</div>';

    const harvestedToday = isHomeGardenHarvestedToday();
    const passport = getGardenPassportProgress();
    const safePads = Array.isArray(st.pads) ? st.pads : [];
    const plantedSkillPads = safePads
      .map((sl, i) => (sl && sl.buildingId === 'skill_plot' && sl.plantedSkill ? { idx: i, ps: sl.plantedSkill } : null))
      .filter(Boolean);
    const backPadBtn = opts.fromPadIdx !== undefined
      ? `<button type="button" class="btn xs blue" data-econ-action="switch-pad-subview" data-subview="pad" data-pad-idx="${Number(opts.fromPadIdx) || 0}">← 返回 ${Number(opts.fromPadIdx) + 1}号田地</button>`
      : '';

    const passportBadgeHtml = passport.claimed
      ? `<span class="tag green">🛂 6园集章 (${passport.stampedCount}/6 · 礼盒已领✓)</span>`
      : (passport.canClaim
          ? `<button type="button" class="btn xs econ-honor-btn" data-econ-action="passport-claim-reward">🛂 6园集章满 (6/6) · 领礼盒 (+40✨+💎×1)</button>`
          : `<span class="tag amber">🛂 6园集章进度 (${passport.stampedCount}/6)</span>`);

    const plantedSummaryHtml = plantedSkillPads.length > 0 ? `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 10px;border-radius:9px;background:#132033;border:1px solid rgba(56,189,248,0.28);font-size:11.5px;color:#e0f2fe">
        <span>📦 东门木框田地已种下 <b>${plantedSkillPads.length}</b> 件上传作品（点击地图对应木框田地即可收建材或下载 .zip）</span>
        <button type="button" class="econ-chip-btn active" data-econ-action="select-pad" data-pad-idx="${plantedSkillPads[0].idx}">查看 ${plantedSkillPads[0].idx + 1}号作品田 →</button>
      </div>
    ` : `
      <div style="font-size:11.5px;color:#94a3b8;padding:4px 2px">
        💡 点击东门任意一块<b>空木框田地</b>（或找老墨/画廊上传文件），就能把你的 Skill 或实用文档直接种进田地产出木头、绿叶与露水！
      </div>
    `;

    return `
      <div class="econ-home-garden-card" data-home-garden-harvested="${harvestedToday ? '1' : '0'}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <b style="font-size:12.5px;color:#d1fae5">🌱 ${esc(resolveMyHomeDeptFarmSafe().flag)} ${esc(resolveMyHomeDeptFarmSafe().deptName)} · ${esc(resolveMyHomeDeptFarmSafe().gardenName)}</b>
            ${passportBadgeHtml}
          </div>
          <div style="display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap">
            ${renderModalStarlightBadgeHtml(st)}
            <button type="button"
                    class="btn xs ${harvestedToday ? '' : 'emerald'}"
                    data-econ-action="harvest-home-garden"
                    ${harvestedToday ? 'disabled' : ''}>
              ${harvestedToday
                ? '✓ 今日已收本组果圃 (+2🪵 +2🍃)'
                : '🧺 收今日果圃 (+2🪵 +2🍃 +20✨)'}
            </button>
            <button type="button" class="btn xs amber" data-econ-action="open-wandering-merchant">
              🏪 掌柜老墨 · 部门作品货架栏 / 上传
            </button>
            ${backPadBtn}
          </div>
        </div>
        ${plantedSummaryHtml}
        <div class="econ-walk-signpost">
          <span>🚶 16 块田种作品自动产出建材，走右上角拱门可逛 11 部门共创展台采风！</span>
        </div>
        ${runtime.lastHomeGardenNotice ? `<div style="font-size:11px;color:#a7f3d0">${esc(runtime.lastHomeGardenNotice)}</div>` : ''}
      </div>
    `;
  }

  // 7A. Single-Pad Focused Workshop Panel (`🏡 东门「部门 Skill 基地」`)
  const PRIMARY_WORKSHOP_FACILITY_IDS = Object.freeze([
    'friend_kiosk',
    'ai_distiller',
    'role_workshop',
    'tea_planter',
  ]);

  const PLAIN_FACILITY_BRIEFS = Object.freeze({
    friend_kiosk: '兑【🤝同心信物】送同事，解锁好友全图名牌与私聊',
    ai_distiller: '收纳全组真好用的提示词，同事抄走双方都加分',
    role_workshop: '上线前 30 秒帮你查漏补缺，少踩线上低级坑',
    tea_planter: '开白噪音安心专注干活，顺手稳稳攒星光积分',
    crystal_node: '一键写出礼貌自然的中英双语沟通邮件',
    bounty_beacon: '一键生成一页纸拍板卡，省掉冗长拉会',
    goose_sentry: '请看门大白鹅帮你巡院看家，搭配花圃多产 20%',
  });

  function buildPadPanelHtml(opts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return '<div class="econ-slate-box">基地加载中…</div>';

    ensurePads16Length(st);
    const selIdx = Math.max(0, Math.min(NUM_GARDEN_PADS - 1, Number(opts.padIdx !== undefined ? opts.padIdx : st.selectedPad) || 0));
    const subView = opts.subView || 'pad';

    if (subView === 'forge') {
      return buildForgePanelHtml({
        fromPadIdx: selIdx,
        forgeTab: opts.forgeTab || runtime.forgeActiveTab || 'pet_forge',
      });
    }
    if (subView === 'home_garden') {
      return `<div class="econ-slot-wrap">${buildHomeGardenPanelHtml({ fromPadIdx: selIdx })}</div>`;
    }

    const totalRate = typeof ds.calcHourlyRate === 'function' ? Math.max(ds.calcHourlyRate(), simulateHourlyRateWithPads(st.pads).totalRate) : 0;
    const pendingInt = Math.floor(st.pendingPoints || 0);
    const curInfo = getPadInfo(selIdx);
    const bMap = getBuildingsMap();
    const safeMats = safeMatsObj(st);
    const padCodeStr = `P-${String(selIdx + 1).padStart(2, '0')}`;

    const homeFarmMeta = resolveMyHomeDeptFarmSafe();
    const myActivePet = getActiveCustomAiPet();
    const compactHeaderHtml = `
      <div class="econ-aaa-topbar" style="padding:2px 2px 0">
        <div style="display:inline-flex;align-items:center;gap:7px;flex-wrap:wrap">
          <b style="font-size:13px;color:#fef3c7">📍 ${esc(homeFarmMeta.flag)} ${esc(homeFarmMeta.gardenName)}（${esc(homeFarmMeta.deptName)}）· ${esc(padCodeStr)}（第 ${selIdx + 1}/16 块 Skill 地块）</b>
          ${totalRate > 0 ? `<span style="font-size:11.5px;color:#6ee7b7;font-weight:700">全院 +${totalRate}✨/h</span>` : ''}
          <button type="button" class="econ-cta-gold" style="padding:3px 9px;font-size:11px" data-econ-action="open-wandering-merchant" data-from-pad="${selIdx}">
            🏪 掌柜老墨 · 货架栏 / 上传
          </button>
          ${myActivePet ? `<button type="button" class="econ-chip-btn active" style="padding:3px 9px;font-size:11px" data-econ-action="open-pet-dashboard">🐾 灵宠看板</button>` : ''}
        </div>
        <div class="econ-topbar-metrics">
          ${renderModalStarlightBadgeHtml(st)}
          <span>🪵${safeMats.wood} · 🍃${safeMats.leaf} · 💧${safeMats.dew} · 💎${safeMats.amber} · 📜${safeMats.blueprint}</span>
          ${pendingInt > 0 ? `
            <button type="button" class="econ-cta-gold" style="padding:3px 9px;font-size:11px" data-econ-action="collect-pts">
              ✨ 收星光 (+${pendingInt})
            </button>
          ` : ''}
        </div>
      </div>
    `;

    let detailHtml = '';
    if (!curInfo.slot) {
      const allBuildable = Object.values(bMap).filter(b => b && b.id && b.id !== 'skill_plot');
      const primaryList = PRIMARY_WORKSHOP_FACILITY_IDS
        .map(id => bMap[id])
        .filter(Boolean);
      const extraList = allBuildable.filter(b => !PRIMARY_WORKSHOP_FACILITY_IDS.includes(b.id));

      const renderFacilityCard = b => {
        const ok = hasEnoughMats(b.cost);
        const costTxt = formatCostInline(b.cost);
        const synPrev = previewPadSynergy(selIdx, b.id);
        const brief = PLAIN_FACILITY_BRIEFS[b.id] || humanize(b.desc);
        return `
          <div style="padding:9px 11px;border-radius:10px;background:#121b2c;border:1px solid ${synPrev.bonusPct > 0 ? 'rgba(251,191,36,0.42)' : 'rgba(148,163,184,0.16)'};display:flex;flex-direction:column;justify-content:space-between;gap:5px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <span style="font-weight:800;font-size:12px;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                ${esc(b.icon)} ${esc(humanize(b.name))} <span style="color:#6ee7b7;font-size:11px">+${b.baseRate}✨/h</span>
              </span>
              <button type="button" class="${ok ? 'econ-btn-redeem' : 'econ-btn-muted'}" style="padding:3px 9px;font-size:11px" data-econ-action="build-pad" data-pad-idx="${selIdx}" data-building-id="${esc(b.id)}" ${!ok ? 'disabled' : ''}>
                ${ok ? `建造 (${costTxt})` : `差料 (${costTxt})`}
              </button>
            </div>
            <div style="font-size:11px;color:#94a3b8;line-height:1.35">
              ${synPrev.bonusPct > 0 ? `<b style="color:#fde68a">⚡邻台加成+${synPrev.bonusPct}%</b> · ` : ''}${esc(brief)}
            </div>
          </div>
        `;
      };

      detailHtml = `
        <div class="econ-slate-box econ-upload-dropcard" data-econ-file-drop="pad" data-pad-idx="${selIdx}" style="border-color:rgba(56,189,248,0.42);background:#142236">
          <div class="econ-drop-overlay" aria-hidden="true">🌱 松手即可把你的 Skill / 文档直接种进 ${selIdx + 1} 号空田地！</div>
          <div class="econ-subrow">
            <div style="min-width:0">
              <b style="font-size:12.5px;color:#e0f2fe">📥 直接拖入你的 Skill / 文档种进这块空田地</b>
              <div style="font-size:11px;color:#94a3b8;margin-top:2px">支持 .zip / .md / .json / .docx / .py / .js · 种下立结第 1 批建材，每 15 分钟持续产木叶露水！</div>
            </div>
            <label class="econ-drop-compact" style="flex-shrink:0">
              <input type="file"
                     multiple
                     accept=".zip,.docx,.md,.json,.yaml,.yml,.txt,.py,.js,.ts"
                     data-econ-file-upload="pad"
                     data-pad-idx="${selIdx}"
                     style="display:none">
              <span>📂 选择文件种进田里</span>
            </label>
          </div>
        </div>

        <div class="econ-slate-box">
          <div class="econ-subrow">
            <b style="font-size:12.5px;color:#f8fafc">🏗️ 或盖一座团队小工坊（4款实用大白话设施）</b>
            <span style="font-size:11px;color:#64748b">相邻搭档自动多产 20%</span>
          </div>
          <div class="econ-pad-focus-grid">
            ${primaryList.map(renderFacilityCard).join('')}
          </div>
          ${extraList.length > 0 ? `
            <details style="margin-top:2px">
              <summary style="cursor:pointer;font-size:11px;color:#94a3b8;user-select:none">展开其余 ${extraList.length} 款特色设施（双语邮件屋 / 免开会塔 / 看门鹅亭）▾</summary>
              <div class="econ-pad-focus-grid" style="margin-top:7px">
                ${extraList.map(renderFacilityCard).join('')}
              </div>
            </details>
          ` : ''}
        </div>
      `;
    } else if (curInfo.slot.buildingId === 'skill_plot' || curInfo.slot.plantedSkill) {
      const ps = curInfo.slot.plantedSkill || {
        title: '实用作品包',
        fileName: 'skill_pack.zip',
        role: 'ProdBuilder',
        score: 80,
        icon: '📦',
        yieldLabel: '🪵木头×2 + 🍃绿叶×2 + 💧露水×1',
      };
      if (curInfo.slot.isSharedFromPeer) {
        const ownerName = curInfo.slot.ownerName || ps.authorName || '绿洲队友';
        const workSummary = ps.summary || ps.desc || (ps.yieldLabel ? `种在部门共创灵田，每轮产出 ${ps.yieldLabel}` : '队友分享的实用提效作品包，一键下载即可在本地直接复用！');
        const waterCount = Math.max(1, Math.floor(Number(ps.waterCount) || 1));
        const workKey = getSharedPadWorkKey(curInfo.slot, selIdx);
        const alreadyReused = runtime.downloadedSharedPadWorks.has(workKey);
        const waterCdLeftSec = Math.max(0, Math.ceil(((runtime.sharedPadWaterCooldowns.get(selIdx) || 0) - Date.now()) / 1000));
        detailHtml = `
          <div class="econ-shared-pad-card" data-shared-skill-pad="${selIdx}">
            <div class="econ-subrow">
              <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0">
                <span style="font-size:12px;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(56,189,248,0.18);border:1px solid rgba(56,189,248,0.48);color:#bae6fd">🌱 队友共创灵田卡片</span>
                <b style="font-size:14px;color:#f8fafc">📦《${esc(ps.title || '共创作品')}》</b>
                ${ps.role ? `<span class="econ-skill-role">${esc(formatCompactRoleTag(ps.role))}</span>` : ''}
              </div>
              <span style="font-size:11.5px;font-weight:800;color:#7dd3fc">💧 全组助力浇水：${waterCount} 次</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:4px;padding:8px 11px;border-radius:10px;background:#0f172a;border:1px solid rgba(56,189,248,0.22);font-size:12px;color:#e2e8f0;line-height:1.45">
              <div>👩‍💻 <b>种田队友：</b><span style="color:#fde68a;font-weight:700">${esc(ownerName)}</span></div>
              <div>📝 <b>简介：</b><span style="color:#cbd5e1">${esc(workSummary)}</span></div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              <button type="button"
                      class="econ-cta-gold"
                      style="padding:7px 14px;font-size:12.5px"
                      data-econ-action="download-shared-pad-skill"
                      data-pad-idx="${selIdx}">
                ${alreadyReused ? '⬇️ 一键下载复用队友作品 (.zip) (已领✨)' : '⬇️ 一键下载复用队友作品 (.zip) (+15✨)'}
              </button>
              <button type="button"
                      class="${waterCdLeftSec > 0 ? 'econ-btn-muted' : 'econ-btn-redeem'}"
                      style="padding:7px 14px;font-size:12.5px"
                      data-econ-action="water-shared-pad-skill"
                      data-pad-idx="${selIdx}"
                      ${waterCdLeftSec > 0 ? 'disabled' : ''}>
                ${waterCdLeftSec > 0 ? `💧 已浇水助力 (${waterCdLeftSec}s后可再浇)` : '💧 帮队友浇水增产 (+10✨)'}
              </button>
            </div>
          </div>
        `;
      } else {
        const readyBatches = calcSkillPlotReadyBatches(ps);
        detailHtml = `
          <div class="econ-slate-box" data-skill-plot-pad="${selIdx}" style="border-color:rgba(52,211,153,0.45)">
            <div class="econ-subrow">
              <div style="display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap">
                <span style="font-size:22px;line-height:1">${esc(ps.icon || '📦')}</span>
                <b style="font-size:13.5px;color:#f8fafc">《${esc(ps.title || '实用作品包')}》</b>
                <span class="econ-skill-role">${esc(formatCompactRoleTag(ps.role || 'ProdBuilder'))}</span>
                <span style="font-size:11px;color:#94a3b8">${esc(ps.fileName || '')}</span>
              </div>
              <span style="font-size:11.5px;font-weight:800;color:${readyBatches > 0 ? '#6ee7b7' : '#93c5fd'}">
                ${readyBatches > 0 ? `🌾 已结出 ${readyBatches} 批建材可收` : '🌱 田地生长酝酿中（每15分钟1批）'}
              </span>
            </div>
            <div style="font-size:11.5px;color:#cbd5e1;padding:7px 10px;border-radius:9px;background:#121b2c;border:1px solid rgba(148,163,184,0.14)">
              📦 <b>田地作品详情</b> · 每轮产出建材：<b style="color:#fde68a">${esc(ps.yieldLabel || '🪵木头×2 + 🍃绿叶×2 + 💧露水×1')}</b>（建材仅用于盖工坊或老墨互换，严守铁律不折算积分）
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              <button type="button"
                      class="${readyBatches > 0 ? 'econ-cta-gold' : 'econ-chip-btn'}"
                      data-econ-action="harvest-skill-plot"
                      data-pad-idx="${selIdx}">
                ${readyBatches > 0 ? `🌾 一键收获产出建材 (${readyBatches}批)` : '⏳ 酝酿下一批建材中'}
              </button>
              <button type="button"
                      class="econ-btn-redeem"
                      data-econ-action="download-skill-plot"
                      data-pad-idx="${selIdx}">
                📥 下载源码包 (.zip)
              </button>
              <button type="button"
                      class="econ-chip-btn"
                      style="margin-left:auto"
                      data-econ-action="demolish-pad"
                      data-pad-idx="${selIdx}">
                🧹 腾出空地
              </button>
            </div>
          </div>
        `;
      }
    } else {
      const b = curInfo.building || FALLBACK_FRIEND_KIOSK;
      const isFriendKiosk = b && b.id === 'friend_kiosk';
      const lv = curInfo.slot.level;
      const upCost = curInfo.upgradeCost;
      const upCostStr = formatCostInline(upCost);
      const needsBlueprint = Boolean(upCost && upCost.blueprint > 0 && safeMats.blueprint < upCost.blueprint);
      const refundWood = b && b.cost.wood > 0 ? Math.max(1, Math.floor(b.cost.wood / 2)) : 0;
      const refundLeaf = b && b.cost.leaf > 0 ? Math.max(1, Math.floor(b.cost.leaf / 2)) : 0;
      const canCraftToken = safeMats.wood >= 1 && safeMats.leaf >= 1 && (isUnlimitedStarlight() || (st.points || 0) >= 25);
      const curTokens = Math.floor(st.friendTokens || 0);

      detailHtml = `
        <div class="econ-slate-box">
          <div class="econ-subrow">
            <span style="font-weight:800;font-size:13.5px;color:#f8fafc">${esc(b.icon)} ${esc(humanize(b.name))} <span style="color:#93c5fd;font-size:11.5px">Lv.${lv}${lv >= 3 ? ' · 满级' : ''}</span></span>
            <span style="font-size:11.5px;color:#6ee7b7;font-weight:700">+${curInfo.rate}✨/h${curInfo.synergyBonusPct > 0 ? ` · ⚡邻台+${curInfo.synergyBonusPct}%` : ''}${st.focusRunning ? ' · 🍅专注+25%' : ''}</span>
          </div>
          <div style="font-size:11.5px;color:#94a3b8">${esc(PLAIN_FACILITY_BRIEFS[b.id] || humanize(b.desc))}</div>
          ${isFriendKiosk ? `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:10px;background:#121b2c;border:1px solid rgba(244,114,182,0.28)">
              <span style="font-size:11.5px;color:#fbcfe8">💌 同心信物（持有 🤝×${curTokens}）· 1🪵+1🍃+25✨</span>
              <div style="display:inline-flex;gap:6px;align-items:center">
                <button type="button" class="${canCraftToken ? 'econ-cta-gold' : 'econ-btn-muted'}" style="padding:4px 10px;font-size:11px" data-econ-action="craft-friend-token" ${!canCraftToken ? 'disabled' : ''}>
                  🤝 兑换信物 ×1
                </button>
                ${curTokens > 0 ? `<button type="button" class="econ-chip-btn" data-econ-action="go-studio-friends">🏃 回大厅加好友</button>` : ''}
              </div>
            </div>
          ` : ''}
          <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center">
            <button type="button" class="${curInfo.canUpgrade ? 'econ-btn-redeem' : 'econ-btn-muted'}" data-econ-action="upgrade-pad" data-pad-idx="${selIdx}" ${!curInfo.canUpgrade ? 'disabled' : ''}>
              ${lv >= 3 ? '🏆 已满级 Lv.3' : `⬆️ 升至 Lv.${lv + 1} (${upCostStr})`}
            </button>
            ${!isFriendKiosk ? `
              <button type="button" class="econ-chip-btn active" data-econ-action="open-linked-biz" data-pad-idx="${selIdx}" data-building-id="${esc(b.id)}">
                ⚡ 打开省事小工具
              </button>
            ` : ''}
            ${needsBlueprint ? `
              <button type="button" class="econ-chip-btn active" data-econ-action="switch-pad-subview" data-subview="forge" data-forge-tab="classic">
                📐 去合成升级图纸
              </button>
            ` : ''}
            ${!curInfo.slot.isSharedFromPeer ? `
              <button type="button" class="econ-chip-btn" style="margin-left:auto" data-econ-action="demolish-pad" data-pad-idx="${selIdx}">
                🧹 腾出空地${refundWood || refundLeaf ? ` (退🪵${refundWood}${refundLeaf ? ` 🍃${refundLeaf}` : ''})` : ''}
              </button>
            ` : `<span style="margin-left:auto;font-size:11px;color:#7dd3fc">🤝 队友【${esc(curInfo.slot.ownerName || '绿洲队友')}】共建小工坊</span>`}
          </div>
        </div>
      `;
    }

    const noticeHtml = runtime.lastWorkshopNotice
      ? `<div style="font-size:11.5px;color:#fde68a">${esc(runtime.lastWorkshopNotice)}</div>`
      : '';

    return `
      <div class="econ-slot-wrap">
        ${compactHeaderHtml}
        ${detailHtml}
        ${noticeHtml}
      </div>
    `;
  }

  // 7B. Clean 3-Tab Workshop Alchemy (`🤖 AI 灵宠锻造` | `⏳ 1小时角色定制` | `🪨 建材合成` — Zero Clutter!)
  function buildForgePanelHtml(opts = {}) {
    const ds = getDS();
    const st = getState();
    if (!st) return '<div class="econ-slate-box">🔥 AI 灵宠工坊加载中…</div>';

    const rawForgeTab = String(opts.forgeTab || opts.tab || opts.subTab || runtime.forgeActiveTab || 'pet_forge').trim().toLowerCase();
    const activeForgeTab = (rawForgeTab === 'classic' || rawForgeTab === 'transmute' || rawForgeTab === 'materials')
      ? 'classic'
      : ((rawForgeTab === 'char_studio' || rawForgeTab === 'studio' || rawForgeTab === '1h') ? 'char_studio' : 'pet_forge');

    const backBtn = opts.fromPadIdx !== undefined
      ? `<button type="button" class="econ-chip-btn" data-econ-action="switch-pad-subview" data-subview="pad" data-pad-idx="${Number(opts.fromPadIdx) || 0}">← 返回地块</button>`
      : '';

    const safeMats = safeMatsObj(st);
    const builtKiosk = hasBuiltFriendKiosk();
    const canCraftToken = builtKiosk && safeMats.wood >= 1 && safeMats.leaf >= 1 && (isUnlimitedStarlight() || (st.points || 0) >= 25);
    const curTokens = Math.floor(st.friendTokens || 0);
    const activePet = getActiveCustomAiPet();
    const ticketCount = (ds && typeof ds.getLegendaryPetTickets === 'function') ? ds.getLegendaryPetTickets() : 0;

    // Clean, single-row uncluttered top bar: ONLY 3 crisp tabs + Starlight badge + optional Pet Hub link!
    const topBarHtml = `
      <div class="econ-aaa-topbar">
        <div class="econ-seg-tabs" role="tablist" aria-label="小院炼金炉三大极简分类">
          <button type="button"
                  class="econ-seg-tab ${activeForgeTab === 'pet_forge' ? 'active' : ''}"
                  data-econ-action="forge-switch-tab"
                  data-forge-tab="pet_forge"
                  data-tab="pet_forge"
                  ${opts.fromPadIdx !== undefined ? `data-from-pad="${Number(opts.fromPadIdx) || 0}"` : ''}>
            🤖 AI 灵宠锻造
          </button>
          <button type="button"
                  class="econ-seg-tab ${activeForgeTab === 'char_studio' ? 'active' : ''}"
                  data-econ-action="forge-switch-tab"
                  data-forge-tab="char_studio"
                  data-tab="char_studio"
                  ${opts.fromPadIdx !== undefined ? `data-from-pad="${Number(opts.fromPadIdx) || 0}"` : ''}>
            ⏳ 1小时角色定制
          </button>
          <button type="button"
                  class="econ-seg-tab ${activeForgeTab === 'classic' ? 'active' : ''}"
                  data-econ-action="forge-switch-tab"
                  data-forge-tab="classic"
                  data-tab="materials"
                  ${opts.fromPadIdx !== undefined ? `data-from-pad="${Number(opts.fromPadIdx) || 0}"` : ''}>
            🪨 建材合成
          </button>
        </div>
        <div class="econ-topbar-metrics">
          ${renderModalStarlightBadgeHtml(st)}
          <button type="button" class="econ-cta-gold" style="padding:4px 11px;font-size:11.5px" data-econ-action="open-pet-dashboard">
            🦊 灵宠中心
          </button>
          ${backBtn}
        </div>
      </div>
    `;

    if (activeForgeTab === 'char_studio') {
      const studio = global.OasisAiCharStudio;
      const orders = (studio && typeof studio.getOrders === 'function') ? studio.getOrders() : [];
      const equippedAv = (studio && typeof studio.getEquippedPlayerAvatar === 'function') ? studio.getEquippedPlayerAvatar() : null;
      const nowMs = Date.now();
      const fmtLeft = ms => {
        const sec = Math.max(0, Math.ceil(ms / 1000));
        const m = String(Math.floor(sec / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        return `00:${m}:${s}`;
      };
      return `
        <div class="econ-slot-wrap">
          ${topBarHtml}
          <div class="econ-slate-box" style="gap:10px;background:#FFFDF7;border:2px solid #1E1B18">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div>
                <b style="font-size:14px;color:#1E1B18">⏳ 1小时 AI 角色与神宠深度定制委托</b>
                <div style="font-size:12px;color:#574B3F;margin-top:2px">输入任何动漫/电影/游戏设定（如：终结者 T-800 / 宇智波佐助 / 钢铁侠），AI 精雕双帧像素人物，出炉后可直接变身人物外观或设为随行灵宠！</div>
              </div>
              ${equippedAv ? `<button type="button" class="econ-chip-btn" data-econ-action="forge-clear-avatar-1h">🔄 恢复默认萌宠外观（当前：${esc(equippedAv.name)}）</button>` : ''}
            </div>
            <div style="display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center">
              <input class="inp"
                     data-econ-field="char-studio-prompt"
                     value="${esc(runtime.charStudioDraft || '')}"
                     placeholder="例如：终结者 T-800 / 宇智波佐助 / 六翼星神骑士 / 赛博剑仙…"
                     style="width:100%;border-radius:10px;padding:8px 12px;font-size:12.5px">
              <button type="button" class="econ-upload-cta-primary" data-econ-action="forge-start-1h-commission">
                ➕ 发起 1 小时定制委托
              </button>
            </div>
            ${orders.length === 0 ? `
              <div style="padding:14px;border-radius:12px;background:#FAF1DE;border:1.5px dashed #78695B;font-size:12.5px;color:#574B3F;text-align:center">
                暂无进行中的定制委托 · 输入上方角色设定即可开启专属像素形象锻造（也可点击右上角 🦊 灵宠按钮随时查看进度）！
              </div>
            ` : `
              <div style="display:flex;flex-direction:column;gap:8px;max-height:260px;overflow-y:auto">
                ${orders.map(ord => {
                  const leftMs = Math.max(0, (Number(ord.readyAtMs) || 0) - nowMs);
                  const isReady = ord.status === 'ready' || ord.status === 'claimed' || leftMs <= 0;
                  const thumbUrl = Array.isArray(ord.spriteDataUrls) && ord.spriteDataUrls[0] ? ord.spriteDataUrls[0] : '';
                  return `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;border-radius:12px;background:#FFFFFF;border:2px solid #1E1B18">
                      <div style="display:flex;align-items:center;gap:10px;min-width:0">
                        ${thumbUrl ? `<img src="${esc(thumbUrl)}" alt="${esc(ord.targetName)}" style="width:44px;height:44px;image-rendering:pixelated;border-radius:10px;background:#0F172A;border:1.5px solid #F59E0B;padding:3px">` : `<span style="width:44px;height:44px;border-radius:10px;background:#0F172A;color:#FACC15;display:inline-flex;align-items:center;justify-content:center;font-size:20px">🎨</span>`}
                        <div style="min-width:0">
                          <div style="font-weight:900;font-size:13px;color:#1E1B18">${esc(ord.targetName || '专属定制角色')} <span style="font-size:11px;padding:1px 7px;border-radius:999px;background:#FEF3C7;border:1px solid #D97706;color:#92400E">${esc(ord.rarity || 'SSR')}</span></div>
                          <div style="font-size:11.5px;color:#574B3F;margin-top:2px">${isReady ? '✅ 已精雕出炉 · 可立即变身人物外观或设为灵宠！' : `⏳ 深度像素绘制中 · 剩余 ${fmtLeft(leftMs)}`}</div>
                        </div>
                      </div>
                      <div style="display:inline-flex;gap:6px;flex-wrap:wrap">
                        ${!isReady ? `<button type="button" class="econ-cta-gold" style="padding:5px 11px;font-size:11.5px" data-econ-action="forge-accel-1h" data-order-id="${esc(ord.id)}">⚡ 星光加速立即出炉</button>` : `
                          <button type="button" class="econ-upload-cta-primary" style="padding:5px 11px;font-size:11.5px" data-econ-action="forge-claim-avatar-1h" data-order-id="${esc(ord.id)}">✨ 变身为该人物外观</button>
                          <button type="button" class="econ-cta-gold" style="padding:5px 11px;font-size:11.5px" data-econ-action="forge-claim-pet-1h" data-order-id="${esc(ord.id)}">🐾 设为随行灵宠</button>
                        `}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        </div>
      `;
    }

    if (activeForgeTab === 'pet_forge') {
      const safeAura = activePet && /^#[0-9a-f]{6}$/i.test(String(activePet.auraHex || ''))
        ? String(activePet.auraHex)
        : '#38bdf8';

      const renderMiniPetThumbHtml = (pet, sizePx = 42) => {
        if (!pet) return '';
        const borderCol = (pet.auraHex && /^#[0-9a-f]{6}$/i.test(pet.auraHex)) ? pet.auraHex : safeAura;
        if (Array.isArray(pet.spriteDataUrls) && pet.spriteDataUrls.length > 0) {
          return `<img src="${esc(pet.spriteDataUrls[0])}" alt="${esc(pet.name)}" style="width:${sizePx}px;height:${sizePx}px;object-fit:contain;image-rendering:pixelated;border-radius:9px;background:#0F172A;border:1.5px solid ${borderCol};padding:2px;flex-shrink:0">`;
        }
        const fallbackArt = findBuiltinPixelPetByHint(`${pet.species || ''} ${pet.name || ''}`);
        const rows = (Array.isArray(pet.pixelFrames) && pet.pixelFrames.length > 0) ? pet.pixelFrames[0] : fallbackArt.pixelFrames[0];
        const pal = (pet.palette && typeof pet.palette === 'object' && Object.keys(pet.palette).length > 0) ? pet.palette : fallbackArt.palette;
        if (Array.isArray(rows) && rows.length > 0 && pal) {
          const h = rows.length;
          const w = Math.max(...rows.map(r => r.length), 1);
          const rects = [];
          for (let ry = 0; ry < h; ry++) {
            const line = rows[ry] || '';
            for (let rx = 0; rx < line.length; rx++) {
              const ch = line[rx];
              if (!ch || ch === '.' || ch === ' ') continue;
              const col = pal[ch];
              if (col && /^(#[0-9a-f]{3,8}|rgba?\([^)]+\))$/i.test(col)) {
                rects.push(`<rect x="${rx}" y="${ry}" width="1" height="1" fill="${esc(col)}"/>`);
              }
            }
          }
          if (rects.length > 0) {
            return `<svg viewBox="0 0 ${w} ${h}" width="${sizePx}" height="${sizePx}" shape-rendering="crispEdges" style="border-radius:9px;background:#0F172A;border:1.5px solid ${borderCol};padding:3px;flex-shrink:0">${rects.join('')}</svg>`;
          }
        }
        return `<span style="font-size:24px;line-height:1;width:${sizePx}px;height:${sizePx}px;display:inline-flex;align-items:center;justify-content:center;border-radius:9px;background:#0F172A;border:1.5px solid ${borderCol};flex-shrink:0">${esc(pet.emoji || '🐲')}</span>`;
      };

      const allDeptsForRaid = getAllNeighborDepts();
      const unraidedCount = allDeptsForRaid.filter(d => d && !d.stolen).length;
      const loadedCodeMeta = runtime.forgeLoadedCodeBundle;
      const useTicketOn = Boolean(runtime.forgeUseLegendaryTicket && ticketCount > 0);

      const compactActivePetHtml = activePet ? `
        <div class="econ-slate-box" data-active-pet="${esc(activePet.id || activePet.name)}" style="flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;background:#FFFDF7;border:2px solid #1E1B18">
          <div style="display:flex;align-items:center;gap:10px;min-width:0">
            ${renderMiniPetThumbHtml(activePet, 46)}
            <div style="min-width:0">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <b style="font-size:13.5px;color:#1E1B18">${esc(activePet.emoji || '🐾')} ${esc(activePet.name)}</b>
                <span style="font-size:11px;font-weight:900;padding:1px 7px;border-radius:999px;background:#FEF3C7;border:1.5px solid #1E1B18;color:#92400E">${esc(activePet.rarity || 'C')} · Lv.${activePet.level || 1}</span>
                <span style="font-size:11.5px;color:#574B3F;font-weight:700">「${esc(activePet.skillName || '护园星盾')}」</span>
              </div>
              <div style="font-size:11.5px;color:#574B3F;margin-top:2px">
                ⚖️ ⚡敏${Number(activePet.speedStat) || 80} · 🛡️守${Number(activePet.guardStat) || 80} · 🍀巧${Number(activePet.lootStat) || 80}
                ${activePet.bundleSourceName ? ` · 📦 源码：<b>${esc(activePet.bundleSourceName)}</b>` : ''}
              </div>
            </div>
          </div>
          <div style="display:inline-flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="econ-chip-btn" data-econ-action="pet-feed-vitality">🍙 喂灵粮</button>
            <button type="button" class="econ-btn-redeem" style="padding:5px 10px;font-size:11.5px" data-econ-action="pet-export-zip">💾 导出 .zip</button>
            <button type="button"
                    class="${unraidedCount > 0 ? 'econ-cta-gold' : 'econ-chip-btn'}"
                    style="padding:5px 11px;font-size:11.5px"
                    data-econ-action="pet-dispatch-steal"
                    data-dept-id="auto"
                    ${unraidedCount === 0 ? 'disabled' : ''}>
              ${unraidedCount > 0 ? `⚔️ 派去采风 (${unraidedCount})` : '✓ 今日已采风'}
            </button>
          </div>
        </div>
      ` : '';

      return `
        <div class="econ-slot-wrap">
          ${topBarHtml}
          ${compactActivePetHtml}

          <!-- Step 1: Clean AI & .zip Source Code Pet Forge Box -->
          <div class="econ-slate-box econ-upload-dropcard" data-econ-file-drop="forge" style="gap:10px;background:#FFFDF7;border:2px solid #1E1B18">
            <div class="econ-drop-overlay" aria-hidden="true">📥 松手即可解析源码压缩包 (.zip) 生成对应形象灵宠！</div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div>
                <b style="font-size:13.5px;color:#1E1B18">🔮 输入角色设定 或 上传 .zip 清晰源码包锻造专属灵宠</b>
                <div style="font-size:11.5px;color:#574B3F;margin-top:1px">自动剥离口语前缀（说「我想要个终结者」精准生成 🤖 终结者 T-800），上传 .zip 自动提取真实代码特征生成形象与技能！</div>
              </div>
              <div style="display:inline-flex;gap:7px;align-items:center;flex-wrap:wrap">
                <button type="button"
                        class="econ-chip-btn ${useTicketOn ? 'active' : ''}"
                        style="padding:5px 10px;font-size:11.5px;${useTicketOn ? 'background:#FEF3C7;border-color:#D97706;color:#92400E;font-weight:900' : ''}"
                        data-econ-action="forge-toggle-legendary-ticket"
                        title="开启后消耗 1 张传说级宠物自制券，100% 保底产出 SR / SSR 神宠！">
                  📜 ${useTicketOn ? '✓ 已启用传说券 (100% SR/SSR)' : `用传说自制券 (持有 ×${ticketCount})`}
                </button>
                <label class="econ-drop-compact" style="padding:5px 11px;font-size:11.5px;cursor:pointer">
                  <input type="file"
                         accept=".zip,.json,.js,.ts,.py,.go,.rs,.java,.md,.yaml,.yml,.txt,.png,.webp,.svg"
                         data-econ-file-upload="forge"
                         style="display:none">
                  <span>📦 上传 .zip / 源码文件</span>
                </label>
              </div>
            </div>

            ${loadedCodeMeta ? `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 11px;border-radius:10px;background:#ECFDF5;border:1.5px solid #16A34A;font-size:12px;color:#14532D;font-weight:800">
                <span>📦 已解析源码包《${esc(loadedCodeMeta.fileName)}》（共 ${loadedCodeMeta.fileCount} 个文件${loadedCodeMeta.detectedTheme ? ` · 识别主题：${esc(loadedCodeMeta.detectedTheme)}` : ''}）</span>
                <span style="font-size:11px;color:#15803D">点右侧按钮立即融合源码锻造 →</span>
              </div>
            ` : ''}

            <div style="display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center">
              <input class="inp"
                     data-econ-field="pet-forge-prompt"
                     value="${esc(runtime.petForgeDraft)}"
                     placeholder="例如：终结者 T-800 / 宇智波佐助 / 钢铁侠 / 孙悟空 / 贪吃奶龙…"
                     style="width:100%;border-radius:10px;padding:8px 12px;font-size:12.5px">
              <button type="button"
                      class="econ-cta-gold"
                      style="padding:8px 16px;font-size:13px;font-weight:900"
                      data-econ-action="forge-ai-pet"
                      ${runtime.petForgeLoading ? 'disabled' : ''}>
                ${runtime.petForgeLoading ? '⏳ 锻造中…' : (useTicketOn ? '📜 传说保底锻造' : '🔥 立即锻造灵宠')}
              </button>
            </div>

            <!-- Compact Preset Strip (Collapsible / Tidy) -->
            <details>
              <summary style="cursor:pointer;font-size:12px;font-weight:800;color:#574B3F;user-select:none">🐾 或从内置 ${PET_FORGE_CHIPS.length} 款手绘 16×16 像素萌宠一键领养（含 🤖 终结者 T-800 · 默认 C级 Lv.1）▾</summary>
              <div class="econ-pet-preset-grid" style="margin-top:8px">
                ${PET_FORGE_CHIPS.map(ch => {
                  const isSelected = Boolean(activePet && activePet.species === ch.bundleSpec.species && activePet.name === ch.name);
                  return `
                    <button type="button"
                            class="econ-pet-preset-card ${isSelected ? 'active' : ''}"
                            data-econ-action="pet-adopt-preset"
                            data-chip-key="${esc(ch.key)}"
                            title="一键领养【${esc(ch.name)}】（${esc(ch.skillName)}）">
                      ${renderMiniPetThumbHtml(ch.bundleSpec, 34)}
                      <div style="min-width:0;flex:1">
                        <div style="font-size:11.5px;font-weight:800;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(ch.emoji)} ${esc(ch.name)}</div>
                        <div style="font-size:10px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(ch.gaitLabel)} · 免费领养</div>
                      </div>
                    </button>
                  `;
                }).join('')}
              </div>
            </details>

            ${runtime.lastPetForgeNotice ? `<div style="font-size:12px;font-weight:800;color:#15803D;padding:7px 10px;border-radius:9px;background:#DCFCE7;border:1.5px solid #16A34A">${esc(runtime.lastPetForgeNotice)}</div>` : ''}
          </div>
        </div>
      `;
    }

    const friendKioskRowHtml = builtKiosk ? `
      <div class="order-row" style="background:#121b2c;border-color:rgba(244,114,182,0.28);padding:8px 11px">
        <div style="min-width:0">
          <div style="font-weight:700;font-size:12px;color:#f8fafc">💌 同心信物 ×1 <span style="color:#94a3b8;font-weight:500">（1🪵+1🍃+25✨ · 持有 🤝×${curTokens}）</span></div>
        </div>
        <div style="display:inline-flex;gap:6px;align-items:center;flex-shrink:0">
          <button type="button" class="${canCraftToken ? 'econ-cta-gold' : 'econ-btn-muted'}" style="padding:4px 10px;font-size:11px" data-econ-action="craft-friend-token" ${!canCraftToken ? 'disabled' : ''}>
            🤝 兑换
          </button>
          ${curTokens > 0 ? `<button type="button" class="econ-chip-btn" data-econ-action="go-studio-friends">回大厅</button>` : ''}
        </div>
      </div>
    ` : `
      <div class="order-row" style="background:#121b2c;border-color:rgba(244,114,182,0.24);padding:8px 11px">
        <div style="font-size:12px;color:#cbd5e1">💌 同心信物小铺未建造（先花 2🪵+2🍃 盖起解锁加好友信物）</div>
        <button type="button" class="econ-chip-btn active" data-econ-action="jump-build-friend-kiosk">去空台建造</button>
      </div>
    `;

    return `
      <div class="econ-slot-wrap">
        ${topBarHtml}
        <div class="econ-slate-box" style="gap:10px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 11px;border-radius:10px;background:#FAF1DE;border:1.5px solid #2A231D;font-size:12px;font-weight:800;color:#1E1B18">
            <span>🪨 当前背包五种建材库存</span>
            <span>🪵木头 ${safeMats.wood} · 🍃绿叶 ${safeMats.leaf} · 💧露水 ${safeMats.dew} · 💎紫水晶 ${safeMats.amber} · 📜图纸 ${safeMats.blueprint}</span>
          </div>
          <div class="order-list" style="gap:7px">
            ${friendKioskRowHtml}
            ${Object.values(ALCHEMY_RECIPES).map(rec => {
              const ok = hasEnoughMats(rec.inputs);
              const inTxt = formatCostInline(rec.inputs);
              const outMeta = getItemMeta(rec.output.item);
              return `
                <div class="order-row" style="background:#121b2c;border-color:rgba(148,163,184,0.14);padding:8px 11px">
                  <div style="min-width:0">
                    <div style="font-weight:700;font-size:12px;color:#f8fafc">${esc(outMeta.icon)} ${esc(outMeta.name)}×${rec.output.qty} <span style="color:#94a3b8;font-weight:500">（耗 ${inTxt}）</span></div>
                    <div style="font-size:11px;color:#64748b;margin-top:1px">${esc(rec.descZh)}</div>
                  </div>
                  <button type="button" class="${ok ? 'econ-btn-redeem' : 'econ-btn-muted'}" data-econ-action="transmute" data-recipe="${esc(rec.id)}" ${!ok ? 'disabled' : ''}>
                    合成
                  </button>
                </div>
              `;
            }).join('')}
          </div>
          ${runtime.lastWorkshopNotice ? `<div style="font-size:11.5px;color:#fde68a">${esc(runtime.lastWorkshopNotice)}</div>` : ''}
        </div>
      </div>
    `;
  }

  // 7B-2. Dedicated Friendship Token Kiosk Panel (`friend_kiosk`)
  function buildFriendKioskPanelHtml(opts = {}) {
    const st = getState();
    if (!st) return '<div class="sec-card">同心信物小铺加载中…</div>';

    const safeMats = safeMatsObj(st);
    const built = hasBuiltFriendKiosk();
    const curTokens = Math.floor(st.friendTokens || 0);
    const canCraft = built && safeMats.wood >= 1 && safeMats.leaf >= 1 && (isUnlimitedStarlight() || (st.points || 0) >= 25);
    const padIdx = typeof opts.padIdx === 'number' ? opts.padIdx : findFirstEmptyPadIdx();

    if (!built) {
      const canBuild = safeMats.wood >= 2 && safeMats.leaf >= 2;
      return `
        <div class="econ-slot-wrap">
          ${renderWarmWoodBanner('💛 <b>1 键温暖加好友已开启：</b>现在走近大厅任意同事即可直接 1 键结为好友（免信物直通）！', renderModalStarlightBadgeHtml(st))}
          <div class="sec-card" style="padding:10px 12px;border-color:rgba(244,114,182,0.55)">
            <div class="sec-title" style="font-size:12.5px">
              <span>🏡 温馨小铺提示 · 同事交友零门槛</span>
              <span class="tag green">✓ 免信物 1 键加好友</span>
            </div>
            <div class="sec-sub">回大厅走近任意同事点击「加好友」即可温暖结识；你也可以盖起【💌 同心茶叙小铺】稳拿 +18✨/h 星光收益！</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button class="btn sm primary" data-econ-action="go-studio-friends">
                🏃 回办公大厅 1 键加同事好友！
              </button>
              <button class="btn sm ${canBuild ? 'amber' : ''}" data-econ-action="build-pad" data-pad-idx="${padIdx}" data-building-id="friend_kiosk" ${!canBuild ? 'disabled' : ''}>
                🔨 在 ${padIdx + 1}号空田盖小铺 (+18✨/h)
              </button>
            </div>
            ${runtime.lastWorkshopNotice ? `<div style="font-size:11.5px;color:#fde68a;margin-top:6px">${esc(runtime.lastWorkshopNotice)}</div>` : ''}
          </div>
        </div>
      `;
    }

    return `
      <div class="econ-slot-wrap">
        ${renderWarmWoodBanner(
          `💌 <b>同心茶叙小铺营业中：</b>同事交友免信物 1 键直通 ｜ 库存：🪵${safeMats.wood} · 🍃${safeMats.leaf}`,
          `${renderModalStarlightBadgeHtml(st)} <button class="btn xs blue" data-econ-action="switch-pad-subview" data-subview="pad" data-pad-idx="${padIdx}">🏡 管理小铺</button>`
        )}
        <div class="sec-card" style="padding:10px 12px;border-color:rgba(244,114,182,0.55);background:rgba(52,20,42,0.45)">
          <div class="sec-title" style="font-size:13px">
            <span>💛 大厅同事 1 键温暖加好友（零门槛畅聊）</span>
            <span class="tag green">✓ 免信物直通</span>
          </div>
          <div class="sec-sub" style="color:#fce7f3">
            回大厅靠近任意同事按 <b>[E]</b> 点击加好友即可直接结识，无需消耗任何道具！
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <button class="btn primary" data-econ-action="go-studio-friends">
              🏃 回办公大厅找同事加好友！
            </button>
          </div>
          ${runtime.lastWorkshopNotice ? `<div style="font-size:11.5px;color:#fde68a;margin-top:7px">${esc(runtime.lastWorkshopNotice)}</div>` : ''}
        </div>
      </div>
    `;
  }

  // 7C. Storefront Boss · Lao Mo (`v30.0` 4-Tab Progressive Shelf + Single `📤 上传我的作品` 2-Step Drawer)
  function getSortedShelfWorks(mode, categoryFilter = 'all', searchKw = '') {
    const base = getShelfWorks(categoryFilter, searchKw);
    if (mode === 'top10') {
      return base
        .slice()
        .sort((a, b) => {
          const scoreA = (Number(a.agentStars) || 4) * 100 + (Number(a.reuses) || 0);
          const scoreB = (Number(b.agentStars) || 4) * 100 + (Number(b.reuses) || 0);
          if (scoreB !== scoreA) return scoreB - scoreA;
          return (Number(b.createdAtTs) || 0) - (Number(a.createdAtTs) || 0);
        })
        .slice(0, 10);
    }
    if (mode === 'latest') {
      return base
        .slice()
        .sort((a, b) => {
          const mineDiff = (b.mine ? 1 : 0) - (a.mine ? 1 : 0);
          const tsDiff = (Number(b.createdAtTs) || 0) - (Number(a.createdAtTs) || 0);
          if (tsDiff !== 0) return tsDiff;
          return mineDiff;
        });
    }
    return base;
  }

  function renderShelfCardsInnerHtml(shownShelfWorks, opts = {}) {
    const showRank = Boolean(opts.showRank);
    if (!Array.isArray(shownShelfWorks) || shownShelfWorks.length === 0) {
      return `
        <div class="econ-slate-box" style="grid-column:1 / -1;text-align:center;color:#94a3b8;font-size:12.5px;padding:24px 16px">
          🔍 暂时没有找到匹配的作品，试试切换分类或点右上角「📤 上传我的作品」分享你的好工具吧！
        </div>
      `;
    }
    return shownShelfWorks.map((wf, idx) => {
      const catIcon = wf.category === '技术' ? '🏗️' : wf.category === '业务' ? '📈' : '🚀';
      const peerMeta = computeAgentStarRating(wf);
      const starCount = peerMeta.hasPeerRating ? Math.max(1, Math.min(5, Number(peerMeta.stars) || 4)) : 0;
      const peerBadgeLabel = peerMeta.hasPeerRating
        ? `⭐ 同事试用评分 ${starCount}★ · 🔥 ${Number(wf.reuses) || 1}次试用`
        : '⏳ 待下载试用后人工打分';
      const rankNum = idx + 1;
      const rankCls = rankNum <= 3 ? `rank-${rankNum}` : '';
      const rankBadgeHtml = showRank
        ? `<span class="econ-rank-badge ${rankCls}">#${rankNum}</span>`
        : '';
      return `
        <div class="econ-work-card-v30 ${wf.reused ? 'reused' : ''}" data-workflow-card="${esc(wf.id)}" data-workflow-role="${esc(wf.role)}" data-shelf-cat="${esc(wf.category)}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
            <div style="display:inline-flex;align-items:center;gap:6px">
              ${rankBadgeHtml}
              <span class="econ-skill-role">${catIcon} ${esc(wf.category)}</span>
              ${wf.mine ? '<span style="font-size:10px;padding:1.5px 6px;border-radius:999px;background:#059669;color:#ffffff;font-weight:800">我传的</span>' : ''}
            </div>
            <span class="econ-star-badge" title="同事下载试用后真实人工评分">${esc(peerBadgeLabel)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:7px;min-width:0">
            <span style="font-size:17px;line-height:1;flex-shrink:0">${esc(wf.icon || catIcon)}</span>
            <b style="font-size:13.5px;color:#fef3c7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${esc(wf.title)}">
              ${esc(wf.title)}
            </b>
          </div>
          <div class="econ-skill-desc" style="font-size:12px;line-height:1.55;color:#cbd5e1" title="${esc(wf.summary)}">${esc(wf.summary)}</div>
          <div class="econ-skill-foot" style="padding-top:4px;border-top:1px solid rgba(148,163,184,0.14)">
            <span style="font-size:11px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:140px" title="${esc(wf.deptName)} · ${esc(wf.author)}">
              👤 ${esc(wf.author)} · ${esc(wf.deptName)}
            </span>
            <div style="display:inline-flex;gap:5px;align-items:center;flex-shrink:0">
              ${wf.reused && !wf.mine ? `<button type="button" class="econ-chip-btn" style="padding:4px 8px;font-size:11px" data-econ-action="rate-peer-skill" data-workflow-id="${esc(wf.id)}">⭐ 同事打分 (+8✨)</button>` : ''}
              <button type="button"
                      class="${wf.reused ? 'econ-chip-btn' : 'econ-btn-redeem'}"
                      style="padding:4px 10px;font-size:11.5px;flex-shrink:0"
                      data-econ-action="merchant-reuse-ai"
                      data-workflow-id="${esc(wf.id)}">
                ${wf.reused ? '⬇️ 再次下载 (.zip)' : '⬇️ 下载试用 (.zip)'}
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function buildUploadDrawerHtml(st) {
    const draftRoleMeta = getPizzaRoleMeta(runtime.aiUploadDraft.role || st.pizzaRole || st.myRole || 'ProdBuilder');
    const draftTrackCat = roleToTrackCategory(draftRoleMeta.id);
    const loadedFileMeta = runtime.aiUploadDraft.fileMeta || null;
    const step = runtime.uploadStep === 2 ? 2 : 1;
    const mode = runtime.uploadMode === 'paste' ? 'paste' : 'file';
    const ds = getDS();
    const caps = (ds && typeof ds.getDailyCapsSummary === 'function') ? ds.getDailyCapsSummary() : null;
    const uploadUsed = caps ? Math.min(2, Number(caps.uploadCount) || 0) : Math.min(2, Number(st.dailyAiUploadCount) || 0);

    const blockAlertHtml = runtime.uploadBlockAlert ? `
      <div class="econ-upload-alert-red" data-upload-block-alert="1">
        <span style="flex:1;min-width:0">${esc(runtime.uploadBlockAlert)}</span>
        <button type="button" class="econ-chip-btn" data-econ-action="dismiss-upload-alert" style="padding:2px 8px;flex-shrink:0">知道了</button>
      </div>
    ` : '';

    const stepperHtml = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div class="econ-stepper">
          <span class="econ-step-pill ${step === 1 ? 'active' : 'done'}">${step === 2 ? '✓' : '1'} 第 1 步 · 选择 Skill 文件或粘贴内容</span>
          <span style="color:#574B3F;font-weight:900">→</span>
          <span class="econ-step-pill ${step === 2 ? 'active' : ''}">2 第 2 步 · 核对信息并上架</span>
        </div>
        <button type="button" class="econ-chip-btn" data-econ-action="close-upload-drawer">← 返回货架</button>
      </div>
    `;

    if (step === 1) {
      return `
        <div class="econ-upload-drawer econ-upload-dropcard" data-econ-file-drop="merchant" data-upload-drawer="1">
          <div class="econ-drop-overlay" aria-hidden="true">📥 松手读取文件并进入第 2 步确认信息！</div>
          ${stepperHtml}
          ${blockAlertHtml}
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <div class="econ-seg-tabs" role="tablist" aria-label="上传方式切换">
              <button type="button" class="econ-seg-tab ${mode === 'file' ? 'active' : ''}" data-econ-action="upload-mode" data-upload-mode="file">📁 上传本地文件</button>
              <button type="button" class="econ-seg-tab ${mode === 'paste' ? 'active' : ''}" data-econ-action="upload-mode" data-upload-mode="paste">📝 直接粘贴提示词/文字</button>
            </div>
            <span style="font-size:12px;color:#166534;font-weight:900">🎁 原创上架 +35✨（本周已奖 ${uploadUsed}/2 · 待同事试用后人工打分）</span>
          </div>
          ${mode === 'file' ? `
            <label class="econ-dropzone-big" title="支持拖拽或点击选择 .zip / .md / .json / Skill 文件">
              <input type="file"
                     multiple
                     accept=".zip,.md,.json,.docx,.yaml,.yml,.txt,.py,.js,.ts"
                     data-econ-file-upload="merchant"
                     style="display:none">
              <span style="font-size:30px;line-height:1">📦</span>
              <b style="font-size:15px;color:#1E1B18">点击选择本地 Skill 文件 (.zip / .md / .json)</b>
              <span style="font-size:12.5px;color:#574B3F;font-weight:700">或直接把文件拖拽到这里 · 选完自动填充标题与简介</span>
            </label>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <span style="font-size:12px;color:#574B3F;font-weight:700">🛡️ 自动校验薪酬/隐私/Token 与防抄袭，安心分享</span>
              <button type="button" class="econ-chip-btn" data-econ-action="upload-mode" data-upload-mode="paste">没有文件？改用直接粘贴文字 →</button>
            </div>
          ` : `
            <div style="display:flex;flex-direction:column;gap:9px;padding:13px 15px;border-radius:14px;background:#FAF1DE;border:2px solid #1E1B18">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <b style="font-size:13px;color:#1E1B18">📝 粘贴你觉得好用的 Prompt、Skill 说明或实战避坑步骤</b>
                <button type="button" class="econ-chip-btn" data-econ-action="merchant-fill-high-score-demo" data-role="${esc(draftRoleMeta.id)}">✨ 填入一段示范</button>
              </div>
              <textarea class="inp"
                        rows="3"
                        data-econ-field="ai-upload-body"
                        placeholder="直接粘贴你的 Prompt、脚本思路或提效步骤，写完点「下一步」补个标题即可上架…"
                        style="width:100%;border-radius:10px;padding:9px 12px;font-size:13px;line-height:1.55;resize:vertical;background:#FFFFFF;color:#1E1B18;border:2px solid #1E1B18">${esc(runtime.aiUploadDraft.body)}</textarea>
              <div style="display:flex;justify-content:flex-end;gap:8px">
                <button type="button" class="econ-upload-cta-primary" data-econ-action="upload-next-step">下一步 · 填写标题与分类 →</button>
              </div>
            </div>
          `}
        </div>
      `;
    }

    const loadedEntryInfo = loadedFileMeta && Array.isArray(loadedFileMeta.entries) && loadedFileMeta.entries.length > 0
      ? ` · 含 ${loadedFileMeta.entries.length} 个文件`
      : '';
    const loadedMaskInfo = loadedFileMeta && Number(loadedFileMeta.maskedSecrets) > 0
      ? ` · 🛡️ 已自动打码 ${Number(loadedFileMeta.maskedSecrets)} 处敏感信息`
      : ' · 🛡️ 隐私脱敏检查通过';

    return `
      <div class="econ-upload-drawer econ-upload-dropcard" data-econ-file-drop="merchant" data-upload-drawer="2">
        <div class="econ-drop-overlay" aria-hidden="true">📥 松手替换当前附件</div>
        ${stepperHtml}
        ${blockAlertHtml}
        ${loadedFileMeta ? `
          <div class="econ-file-loaded-pill" data-file-loaded="merchant">
            <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">📦 已选文件：<b>${esc(loadedFileMeta.name)}</b> (${esc(loadedFileMeta.sizeKb)} KB)${loadedEntryInfo}${loadedMaskInfo}</span>
            <button type="button" class="econ-chip-btn" data-econ-action="merchant-clear-file" style="padding:2px 8px">重新选文件</button>
          </div>
        ` : `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;color:#574B3F;font-weight:700">
            <span>📝 文字直发模式（未附文件，也可随时拖入 .zip / .md 文件）</span>
            <button type="button" class="econ-chip-btn" data-econ-action="merchant-fill-high-score-demo" data-role="${esc(draftRoleMeta.id)}">✨ 填入示范内容</button>
          </div>
        `}
        <div style="display:grid;gap:10px">
          <div style="display:flex;flex-direction:column;gap:5px">
            <label style="font-size:12.5px;font-weight:900;color:#1E1B18">作品标题</label>
            <input class="inp"
                   data-econ-field="ai-upload-title"
                   value="${esc(runtime.aiUploadDraft.title)}"
                   placeholder="给你的 Skill 起个同事一眼看懂的名字…"
                   style="width:100%;border-radius:10px;padding:8px 12px;font-size:13.5px;background:#FFFFFF;color:#1E1B18;border:2px solid #1E1B18">
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span style="font-size:12.5px;font-weight:900;color:#1E1B18">作品分类：</span>
            <button type="button" class="econ-filter-pill ${draftTrackCat === '产品' ? 'active' : ''}" data-econ-action="merchant-pick-upload-role" data-role="ProdBuilder">🚀 产品</button>
            <button type="button" class="econ-filter-pill ${draftTrackCat === '技术' ? 'active' : ''}" data-econ-action="merchant-pick-upload-role" data-role="Architect">🏗️ 技术</button>
            <button type="button" class="econ-filter-pill ${draftTrackCat === '业务' ? 'active' : ''}" data-econ-action="merchant-pick-upload-role" data-role="BizDriver">📈 业务</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:5px">
            <label style="font-size:12.5px;font-weight:900;color:#1E1B18">一句话简介 / 使用说明</label>
            <textarea class="inp"
                      rows="2"
                      data-econ-field="ai-upload-body"
                      placeholder="说说它能帮同事省什么事、怎么用最快上手…"
                      style="width:100%;border-radius:10px;padding:8px 12px;font-size:13px;line-height:1.5;resize:vertical;background:#FFFFFF;color:#1E1B18;border:2px solid #1E1B18">${esc(runtime.aiUploadDraft.body)}</textarea>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding-top:4px">
          <button type="button" class="econ-chip-btn" data-econ-action="upload-prev-step">← 上一步</button>
          <div style="display:inline-flex;align-items:center;gap:10px;flex-wrap:wrap">
            <span style="font-size:12px;color:#92400E;font-weight:800">原创上架 +35✨（本周已奖 ${uploadUsed}/2）</span>
            <button type="button"
                    class="econ-upload-cta-primary"
                    data-econ-action="merchant-appraise-ai"
                    ${runtime.aiAppraisalLoading ? 'disabled' : ''}>
              ${runtime.aiAppraisalLoading ? '⏳ 校验并上架中…' : '✅ 确认上架到货架'}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function buildBazaarPanelHtml(opts = {}) {
    const st = getState();
    if (!st) return '<div class="econ-slate-box">🏪 掌柜老墨·作品货架加载中…</div>';

    syncShelfWorksFromServer(false);

    const stallWantOverride = opts.stallId === 'stall_blueprint'
      ? 'blueprint'
      : (opts.stallId === 'stall_amber' ? 'amber' : (opts.stallId === 'stall_potion' ? 'potion' : null));

    const rawTab = String(opts.tab || opts.mode || '').trim().toLowerCase();
    let activeTab = runtime.bazaarShelfTab || 'top10';
    if (rawTab === 'swap' || rawTab === 'barter' || rawTab === 'orders' || rawTab === 'post' || rawTab === 'receipts' || Boolean(stallWantOverride)) {
      activeTab = 'swap';
    } else if (rawTab === 'top10' || rawTab === 'latest' || rawTab === 'all') {
      activeTab = rawTab;
    } else if (rawTab === 'ai_works' && activeTab === 'swap') {
      activeTab = 'top10';
    }
    runtime.bazaarShelfTab = activeTab;

    const swapSub = rawTab === 'post'
      ? 'custom_post'
      : (rawTab === 'receipts' ? 'receipts' : (opts.swapSub || runtime.swapSubMode || 'main'));

    const safeMats = safeMatsObj(st);
    const allStalls = getBazaarStalls('all');
    const allShelfWorks = getShelfWorks('all', '');
    const receipts = Array.isArray(st.tradeReceipts) ? st.tradeReceipts : [];
    const backPadBtn = opts.fromPadIdx !== undefined
      ? `<button type="button" class="econ-chip-btn" data-econ-action="switch-pad-subview" data-subview="pad" data-pad-idx="${Number(opts.fromPadIdx) || 0}">← 返回Skill 基地</button>`
      : '';

    const topBarHtml = `
      <div class="econ-laomo-header">
        <div class="econ-seg-tabs" role="tablist" aria-label="老墨作品货架导航">
          <button type="button" class="econ-seg-tab ${activeTab === 'top10' ? 'active' : ''}" data-econ-action="bazaar-tab" data-tab="top10">🏆 热门 Top 10</button>
          <button type="button" class="econ-seg-tab ${activeTab === 'latest' ? 'active' : ''}" data-econ-action="bazaar-tab" data-tab="latest">🆕 最新上传</button>
          <button type="button" class="econ-seg-tab ${activeTab === 'all' ? 'active' : ''}" data-econ-action="bazaar-tab" data-tab="all">📦 全部作品 (${allShelfWorks.length})</button>
          <button type="button" class="econ-seg-tab ${activeTab === 'swap' ? 'active' : ''}" data-econ-action="bazaar-tab" data-tab="swap">🔄 建材互换</button>
        </div>
        <div class="econ-topbar-metrics">
          ${renderModalStarlightBadgeHtml(st)}
          <button type="button" class="econ-gacha-quick-btn" data-econ-action="open-gacha-from-bazaar" title="前往星光抽卡">🎰 星光抽卡</button>
          <button type="button" class="econ-upload-cta-primary" data-econ-action="open-upload-drawer">📤 上传我的 Skill</button>
          ${backPadBtn}
        </div>
      </div>
    `;

    let bodyHtml = '';

    if (runtime.uploadDrawerOpen) {
      bodyHtml = buildUploadDrawerHtml(st);
    } else if (activeTab !== 'swap') {
      const activeCatFilter = activeTab === 'all'
        ? (opts.categoryFilter
          || (opts.roleFilter && opts.roleFilter !== 'all' ? roleToTrackCategory(opts.roleFilter) : (runtime.shelfCategoryFilter || 'all')))
        : 'all';
      const searchKw = activeTab === 'all' ? (runtime.shelfSearchQuery || '') : '';
      const shownShelfWorks = getSortedShelfWorks(activeTab, activeCatFilter, searchKw);
      const cntProd = allShelfWorks.filter(w => w.category === '产品').length;
      const cntTech = allShelfWorks.filter(w => w.category === '技术').length;
      const cntBiz = allShelfWorks.filter(w => w.category === '业务').length;
      const lastAppraisal = runtime.lastMerchantAppraisal;

      let appraisalReportHtml = '';
      if (lastAppraisal && lastAppraisal.evalRes) {
        const gv = lastAppraisal.galVerdict;
        const plotTag = lastAppraisal.plantedPlot ? ` · 🌱 已种入 ${lastAppraisal.plantedPlot.padIdx + 1} 号田` : '';
        appraisalReportHtml = `
          <div class="econ-upload-ok-green">
            <span style="min-width:0;flex:1">
              ✅ <b>《${esc(lastAppraisal.title)}》</b>已成功上架最新货架（⏳ 待下载试用后人工打分${plotTag}）
              ${gv && gv.accepted ? `· 🏆 推荐进入 GPD Top Skill` : ''}
            </span>
            <div style="display:inline-flex;gap:6px;align-items:center">
              <button type="button" class="econ-chip-btn active" data-econ-action="jump-to-gallery" data-gallery-tab="${gv && gv.accepted ? 'exhibits' : 'auction'}">🏆 看 GPD Top Skill →</button>
              <button type="button" class="econ-inline-toast-close" data-econ-action="dismiss-appraisal-banner" title="收起提示">✕</button>
            </div>
          </div>
        `;
      }

      const subFilterRowHtml = activeTab === 'all' ? `
        <div class="econ-subrow" style="gap:8px">
          <div class="econ-filter-group" role="tablist" aria-label="按分类筛选全部作品">
            <button type="button" class="econ-filter-pill ${activeCatFilter === 'all' ? 'active' : ''}" data-econ-action="shelf-filter-cat" data-shelf-cat="all">全部 (${allShelfWorks.length})</button>
            <button type="button" class="econ-filter-pill ${activeCatFilter === '产品' ? 'active' : ''}" data-econ-action="shelf-filter-cat" data-shelf-cat="产品">🚀 产品 (${cntProd})</button>
            <button type="button" class="econ-filter-pill ${activeCatFilter === '技术' ? 'active' : ''}" data-econ-action="shelf-filter-cat" data-shelf-cat="技术">🏗️ 技术 (${cntTech})</button>
            <button type="button" class="econ-filter-pill ${activeCatFilter === '业务' ? 'active' : ''}" data-econ-action="shelf-filter-cat" data-shelf-cat="业务">📈 业务 (${cntBiz})</button>
          </div>
          <div style="display:inline-flex;align-items:center;gap:6px;flex:1;max-width:260px;min-width:160px">
            <input class="inp"
                   type="search"
                   data-econ-field="shelf-search-kw"
                   value="${esc(searchKw)}"
                   placeholder="🔍 搜标题 / 作者 / 部门…"
                   style="width:100%;border-radius:999px;padding:5px 12px;font-size:12px">
          </div>
        </div>
      ` : `
        <div class="econ-subrow" style="color:#94a3b8;font-size:12px">
          <span>${activeTab === 'top10' ? '🏆 按同事下载试用后的真实人工评分综合排序，一键下载 .zip 即可试用' : '🆕 按最新上架时间倒序展示，刚上传的作品会立刻出现在最前面'}</span>
          <span style="color:#6ee7b7;font-weight:700">⭐ 下载试用后人工打分 +8✨（每日限 1 次）</span>
        </div>
      `;

      bodyHtml = `
        ${appraisalReportHtml}
        ${subFilterRowHtml}
        <div class="econ-shelf-grid-v30" data-shelf-grid-wrap="1">
          ${renderShelfCardsInnerHtml(shownShelfWorks, { showRank: activeTab === 'top10' })}
        </div>
      `;
    } else {
      const explicitFilter = opts.matFilter || opts.filterItem || null;
      const activeFilter = BAZAAR_MAT_FILTERS.some(f => f.id === explicitFilter)
        ? explicitFilter
        : (runtime.bazaarMatFilter || 'all');
      const shownStalls = getBazaarStalls(activeFilter);
      const smartList = getSmartBazaarSuggestions();
      const d = runtime.bazaarDraft;
      const curWantItem = stallWantOverride || d.wantItem;

      const swapModeBarHtml = `
        <div class="econ-subrow">
          <div class="econ-filter-group">
            <button type="button" class="econ-filter-pill ${swapSub === 'main' ? 'active' : ''}" data-econ-action="bazaar-swap-sub" data-swap-sub="main">
              换物摊 (${allStalls.length})
            </button>
            <button type="button" class="econ-filter-pill ${swapSub === 'custom_post' ? 'active' : ''}" data-econ-action="bazaar-swap-sub" data-swap-sub="custom_post">
              发布挂单
            </button>
            <button type="button" class="econ-filter-pill ${swapSub === 'receipts' ? 'active' : ''}" data-econ-action="bazaar-swap-sub" data-swap-sub="receipts">
              换物小票 (${receipts.length})
            </button>
          </div>
          <span style="font-size:11.5px;color:#94a3b8">🪵${safeMats.wood} · 🍃${safeMats.leaf} · 💧${safeMats.dew} · 💎${safeMats.amber} · 📜${safeMats.blueprint} · 🧪${Math.max(0, Math.floor(st.potions || 0))}</span>
        </div>
      `;

      const smartGridHtml = `
        <div class="econ-smart-grid">
          ${smartList.map(item => {
            const gm = getItemMeta(item.giveItem) || FALLBACK_ITEMS.leaf;
            const wm = getItemMeta(item.wantItem) || FALLBACK_ITEMS.blueprint;
            return `
              <div class="econ-smart-card ${item.urgent ? 'urgent' : ''}">
                <div style="min-width:0">
                  <div style="font-weight:700;font-size:11.5px;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(item.title)}</div>
                  <div style="font-size:10.5px;color:#94a3b8;margin-top:2px">
                    ${esc(gm.icon)}×${item.giveQty} ➔ <b style="color:#fde68a">${esc(wm.icon)}${esc(wm.name)}×${item.wantQty}</b>
                  </div>
                </div>
                <button type="button"
                        class="${item.canAfford ? 'econ-btn-redeem' : 'econ-btn-muted'}"
                        style="padding:3px 9px;font-size:11px"
                        data-econ-action="bazaar-smart-post"
                        data-smart-key="${esc(item.key)}"
                        ${!item.canAfford ? 'disabled' : ''}>
                  ${item.canAfford ? '秒换' : '缺料'}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      `;

      if (swapSub === 'custom_post') {
        bodyHtml = `
          ${swapModeBarHtml}
          <div class="econ-slate-box">
            <div class="econ-filter-group">
              <button type="button" class="econ-chip-btn" data-econ-action="bazaar-preset" data-give="leaf" data-gqty="3" data-want="potion" data-wqty="1">🍃×3 换 🧪×1</button>
              <button type="button" class="econ-chip-btn" data-econ-action="bazaar-preset" data-give="wood" data-gqty="3" data-want="blueprint" data-wqty="1">🪵×3 换 📜×1</button>
              <button type="button" class="econ-chip-btn" data-econ-action="bazaar-preset" data-give="dew" data-gqty="3" data-want="amber" data-wqty="1">💧×3 换 💎×1</button>
            </div>
            <div style="display:grid;grid-template-columns:1fr auto 1fr auto;gap:7px;align-items:center">
              <div style="display:flex;gap:5px;align-items:center">
                <span style="font-size:11.5px;color:#94a3b8;white-space:nowrap">出</span>
                <select class="sel" data-econ-field="bm-give-item" style="padding:5px 7px;border-radius:9px">
                  ${TRADABLE_IDS.map(k => {
                    const m = getItemMeta(k);
                    return `<option value="${esc(k)}" ${d.giveItem === k ? 'selected' : ''}>${esc(m.icon)} ${esc(m.name)} (${getPlayerStock(k)})</option>`;
                  }).join('')}
                </select>
                <input type="number" min="1" max="9" value="${Number(d.giveQty) || 3}" class="inp" data-econ-field="bm-give-qty" style="width:50px;padding:5px 6px;border-radius:9px">
              </div>
              <b style="color:#94a3b8;font-size:13px">⇄</b>
              <div style="display:flex;gap:5px;align-items:center">
                <span style="font-size:11.5px;color:#94a3b8;white-space:nowrap">换</span>
                <select class="sel" data-econ-field="bm-want-item" style="padding:5px 7px;border-radius:9px">
                  ${TRADABLE_IDS.map(k => {
                    const m = getItemMeta(k);
                    return `<option value="${esc(k)}" ${curWantItem === k ? 'selected' : ''}>${esc(m.icon)} ${esc(m.name)}</option>`;
                  }).join('')}
                </select>
                <input type="number" min="1" max="9" value="${Number(d.wantQty) || 1}" class="inp" data-econ-field="bm-want-qty" style="width:50px;padding:5px 6px;border-radius:9px">
              </div>
              <button type="button" class="econ-cta-gold" data-econ-action="bazaar-post">挂单</button>
            </div>
          </div>
        `;
      } else if (swapSub === 'receipts') {
        const inspected = receipts.find(r => r && r.id === runtime.inspectReceiptId) || receipts[0] || null;
        const ticketBack = inspected
          ? (inspected.ticketBackText || [
              `🧾【老墨跨部换物小票】 ${inspected.hash}`,
              `• 明细：${humanize(inspected.summary)}`,
              `• 时间：${inspected.ts || '刚刚'} · 纯粹以物换物`,
            ].join('\n'))
          : '';

        bodyHtml = `
          ${swapModeBarHtml}
          <div class="econ-slate-box">
            <div class="order-list" style="gap:6px">
              ${receipts.length === 0
                ? `<div style="font-size:11.5px;color:#94a3b8;padding:4px 0">暂无换物小票，去换物摊完成一次互换即可生成。</div>`
                : receipts.slice(0, 5).map((r, idx) => {
                    const rid = r.id || `legacy_${idx}`;
                    return `
                      <div class="order-row" style="background:#121b2c;border-color:rgba(148,163,184,0.14);padding:7px 10px">
                        <div style="min-width:0">
                          <code style="color:#fde68a;font-weight:700">${esc(r.hash)}</code>
                          <span style="margin-left:6px;color:#e2e8f0;font-size:11.5px">${esc(humanize(r.summary))}</span>
                        </div>
                        <button type="button" class="econ-chip-btn" data-econ-action="bazaar-inspect-rcpt" data-rcpt-id="${esc(rid)}">详情</button>
                      </div>
                    `;
                  }).join('')}
            </div>
            ${inspected ? `
              <pre style="margin:4px 0 0;padding:8px 10px;border-radius:9px;background:#0f172a;border:1px solid rgba(148,163,184,0.16);font-size:11px;color:#cbd5e1;white-space:pre-wrap">${esc(ticketBack)}</pre>
            ` : ''}
          </div>
        `;
      } else {
        const filterMeta = activeFilter !== 'all' ? (getItemMeta(activeFilter) || FALLBACK_ITEMS.wood) : null;
        const filterBarHtml = `
          <div class="econ-filter-group" role="tablist" aria-label="按缺料筛选">
            ${BAZAAR_MAT_FILTERS.map(f => {
              const cnt = f.id === 'all' ? allStalls.length : allStalls.filter(o => o && o.giveItem === f.id).length;
              return `
                <button type="button"
                        class="econ-filter-pill ${activeFilter === f.id ? 'active' : ''}"
                        data-econ-action="bazaar-filter-mat"
                        data-mat-filter="${esc(f.id)}">
                  ${esc(f.label)} (${cnt})
                </button>
              `;
            }).join('')}
          </div>
        `;

        bodyHtml = `
          ${swapModeBarHtml}
          ${smartGridHtml}
          ${filterBarHtml}
          <div class="order-list" style="max-height:195px;overflow-y:auto;padding-right:2px;gap:6px">
            ${shownStalls.length === 0
              ? `<div class="econ-slate-box" style="flex-direction:row;justify-content:space-between;align-items:center">
                   <span style="font-size:11.5px;color:#94a3b8">暂无【${filterMeta ? esc(filterMeta.icon) + esc(filterMeta.name) : ''}】摊位</span>
                   <button type="button" class="econ-chip-btn active" data-econ-action="bazaar-seek-mat" data-want-item="${esc(activeFilter)}">发布求换挂单</button>
                 </div>`
              : shownStalls.map(od => {
                  const g = getItemMeta(od.giveItem) || FALLBACK_ITEMS.wood;
                  const w = getItemMeta(od.wantItem) || FALLBACK_ITEMS.leaf;
                  const myStock = getPlayerStock(od.wantItem);
                  const canTrade = !od.mine && myStock >= od.wantQty;
                  const canBargain = !od.mine && !od.bargained && (od.wantQty || 0) > 1;
                  return `
                    <div class="order-row" data-stall-give="${esc(od.giveItem)}" style="background:#182235;border-color:${od.mine ? 'rgba(56,189,248,0.36)' : 'rgba(148,163,184,0.16)'};padding:8px 11px">
                      <div style="min-width:0">
                        <div style="font-weight:700;color:#f8fafc;font-size:12px">
                          ${esc(humanize(od.trader))}
                          <span style="font-weight:500;color:#cbd5e1;margin-left:6px">
                            ${esc(g.icon)}${esc(g.name)}×${od.giveQty} ⇄ <b style="color:#fde68a">${esc(w.icon)}${esc(w.name)}×${od.wantQty}</b>
                          </span>
                          <span style="font-size:11px;color:#64748b"> (有${myStock})</span>
                        </div>
                      </div>
                      ${od.mine
                        ? `<button type="button" class="econ-chip-btn" data-econ-action="bazaar-cancel" data-order-id="${esc(od.id)}">收摊</button>`
                        : `<div style="display:inline-flex;gap:5px;align-items:center;flex-shrink:0">
                             ${canBargain ? `<button type="button" class="econ-chip-btn" data-econ-action="bazaar-bargain" data-order-id="${esc(od.id)}">砍1个</button>` : ''}
                             <button type="button" class="${canTrade ? 'econ-btn-redeem' : 'econ-btn-muted'}" style="padding:3px 10px;font-size:11px" data-econ-action="bazaar-fill" data-order-id="${esc(od.id)}" ${!canTrade ? 'disabled' : ''}>
                               ${canTrade ? '互换' : `缺${od.wantQty - myStock}`}
                             </button>
                           </div>`
                      }
                    </div>
                  `;
                }).join('')}
          </div>
        `;
      }
    }

    return `
      <div class="econ-slot-wrap">
        ${topBarHtml}
        ${bodyHtml}
        ${runtime.lastBazaarNotice ? `<div style="font-size:11.5px;color:#fde68a">${esc(runtime.lastBazaarNotice)}</div>` : ''}
      </div>
    `;
  }

  const buildWanderingMerchantHtml = buildBazaarPanelHtml;

  // 7C-2. Knowledge Art Gallery Panel (`🏛️ 东北门 · 知识画廊` · `gallery_curator` / `gallery_frame`)
  function buildGalleryPanelHtml(opts = {}) {
    const st = getState();
    if (!st) return '<div class="econ-slate-box">🏛️ 知识画廊加载中…</div>';

    syncAgentRatingStandardApi(false);

    const rawTab = String(opts.tab || opts.mode || runtime.galleryActiveTab || 'exhibits').trim().toLowerCase();
    const activeTab = (rawTab === 'auction' || rawTab === 'submit' || rawTab === 'bid') ? 'auction' : 'exhibits';
    const focusExhibitId = String(opts.exhibitId || opts.highlightId || '').trim();
    const roleFilter = opts.roleFilter || runtime.galleryRoleFilter || 'all';
    const allExhibits = getGalleryExhibitsList('all');
    const shownExhibits = getGalleryExhibitsList(roleFilter);
    const gov = getGovernanceNoticeSafe();

    const topBarHtml = `
      <div class="econ-aaa-topbar">
        <div class="econ-seg-tabs" role="tablist" aria-label="知识画廊分栏">
          <button type="button"
                  class="econ-seg-tab ${activeTab === 'exhibits' ? 'active' : ''}"
                  data-econ-action="gallery-tab"
                  data-tab="exhibits">
            🖼️ 殿堂典藏
          </button>
          <button type="button"
                  class="econ-seg-tab ${activeTab === 'auction' ? 'active' : ''}"
                  data-econ-action="gallery-tab"
                  data-tab="auction">
            🔨 投递参拍
          </button>
        </div>
        <div class="econ-topbar-metrics">
          <span class="econ-star-badge" title="不唯下载量论英雄，小众垂类高水准 Agent 同等获评五星">🔗 已对接 Agent 星级评测标准 API (/api/oasis/agent_rating_sync)</span>
          ${renderModalStarlightBadgeHtml(st)}
        </div>
      </div>
    `;

    let bodyHtml = '';

    if (activeTab === 'exhibits') {
      const cntProd = allExhibits.filter(x => x.role === 'ProdBuilder').length;
      const cntArch = allExhibits.filter(x => x.role === 'Architect').length;
      const cntBiz = allExhibits.filter(x => x.role === 'BizDriver').length;
      const filterBarHtml = `
        <div class="econ-subrow">
          <div class="econ-filter-group">
            <button type="button"
                    class="econ-filter-pill ${roleFilter === 'all' ? 'active' : ''}"
                    data-econ-action="gallery-filter-role"
                    data-role-filter="all">
              全部 (${allExhibits.length})
            </button>
            <button type="button"
                    class="econ-filter-pill ${roleFilter === 'ProdBuilder' ? 'active' : ''}"
                    data-econ-action="gallery-filter-role"
                    data-role-filter="ProdBuilder">
              🚀 产品赛道 (${cntProd})
            </button>
            <button type="button"
                    class="econ-filter-pill ${roleFilter === 'Architect' ? 'active' : ''}"
                    data-econ-action="gallery-filter-role"
                    data-role-filter="Architect">
              🏗️ 技术赛道 (${cntArch})
            </button>
            <button type="button"
                    class="econ-filter-pill ${roleFilter === 'BizDriver' ? 'active' : ''}"
                    data-econ-action="gallery-filter-role"
                    data-role-filter="BizDriver">
              📈 业务赛道 (${cntBiz})
            </button>
          </div>
          <span style="font-size:11px;color:#fde68a">⭐ 按 Agent 1~5星级标准排序（非下载量）</span>
        </div>
      `;

      const recentLv = runtime.lastGalleryVerdict || (st && st.lastGalleryVerdict ? {
        title: st.lastGalleryVerdict.title,
        verdict: st.lastGalleryVerdict,
      } : null);
      const recentSubmissionStripHtml = recentLv && recentLv.verdict ? (
        recentLv.verdict.accepted
          ? `<div class="econ-file-loaded-pill" style="margin-bottom:2px">
               <span>🎉 你的作品《<b>${esc(recentLv.title || '刚提交作品')}</b>》已通过严选，正挂在下方<b>第 1 号展位</b>（👑 已售）！</span>
             </div>`
          : `<div class="econ-inline-toast" style="border-color:rgba(248,113,113,0.42)">
               <span style="min-width:0;flex:1">🦊 你刚送审的《<b>${esc(recentLv.title || '刚提交作品')}</b>》（${Number(recentLv.verdict.qualityScore) || 48}分）未满 82 分严选线，暂未挂入下方「已售」展柜：${esc(sanitizeVisibleBadgeText(recentLv.verdict.curatorVerdict || ''))}</span>
               <button type="button" class="econ-chip-btn active" data-econ-action="gallery-tab" data-tab="auction">去投递参拍改稿 →</button>
             </div>`
      ) : '';

      const cardsHtml = shownExhibits.map(item => {
        const isFocused = Boolean((focusExhibitId && item.id === focusExhibitId) || item.mine);
        const starsNum = Math.max(1, Math.min(5, Number(item.agentStars) || 5));
        const trackLabel = item.role === 'Architect' ? '🏗️ 技术赛道' : item.role === 'BizDriver' ? '📈 业务赛道' : '🚀 产品赛道';
        return `
          <div class="econ-gallery-card ${isFocused ? 'focused' : ''}"
               data-gallery-card="${esc(item.id)}"
               data-gallery-role="${esc(item.role)}"
               data-agent-stars="${starsNum}"
               ${item.mine ? 'style="border-color:#34d399;background:#162738"' : ''}>
            <div style="display:flex;flex-direction:column;gap:5px;min-width:0">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                <div style="display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap">
                  ${item.mine ? '<span style="font-size:10.5px;font-weight:800;padding:1.5px 6px;border-radius:5px;background:#059669;color:#ffffff">🆕 我的参展</span>' : ''}
                  <span class="econ-star-badge">${item.mine && (!item.reuses || item.reuses <= 1) ? '⏳ 待下载试用后人工打分' : `⭐ 同事试用评分（${starsNum}★）`}</span>
                </div>
                <span style="font-size:10.5px;color:#94a3b8;white-space:nowrap">${trackLabel}</span>
              </div>
              <div style="font-weight:800;font-size:12.5px;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="《${esc(item.title)}》">
                《${esc(item.title)}》
              </div>
              <div style="font-size:11px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${esc(item.errorFlowHighlight)}">
                🛡️ ${esc(item.errorFlowHighlight)}
              </div>
            </div>
            <div class="econ-card-foot">
              <span style="font-size:10.5px;color:#fde68a;font-weight:700">⭐ 同事真实试用评分 · 🔥 ${Number(item.reuses) || 1}次试用</span>
              <div style="display:inline-flex;gap:5px;align-items:center">
                ${item.reused && !item.mine ? `<button type="button" class="econ-chip-btn" style="padding:3.5px 8px;font-size:11px" data-econ-action="rate-peer-skill" data-workflow-id="${esc(item.id)}">⭐ 打分 (+8✨)</button>` : ''}
                <button type="button"
                        class="${item.reused ? 'econ-chip-btn' : 'econ-btn-redeem'}"
                        style="padding:3.5px 10px;font-size:11px"
                        data-econ-action="gallery-reuse-exhibit"
                        data-exhibit-id="${esc(item.id)}">
                  ${item.reused ? '📥 再次下载 (.zip)' : '📥 下载试用 (.zip)'}
                </button>
              </div>
            </div>
          </div>
        `;
      }).join('');

      bodyHtml = `
        ${recentSubmissionStripHtml}
        ${filterBarHtml}
        <div class="econ-gallery-grid">
          ${cardsHtml}
        </div>
      `;
    } else {
      const draftRoleMeta = getPizzaRoleMeta(runtime.galleryDraft.role || st.pizzaRole || st.myRole || 'Architect');
      const lv = runtime.lastGalleryVerdict;
      const galleryFileMeta = runtime.galleryDraft.fileMeta || null;

      let verdictCardHtml = '';
      if (lv && lv.verdict) {
        const v = lv.verdict;
        const safeVerdict = sanitizeVisibleBadgeText(v.curatorVerdict || '');
        verdictCardHtml = v.accepted ? `
          <div class="econ-verdict-card accepted" data-gallery-verdict="accepted">
            <div class="econ-subrow">
              <span class="econ-sold-crest">👑 已售 · +${Number(v.auctionPrice) || 220}✨ (${Number(v.qualityScore) || 92}分)</span>
              <button type="button" class="econ-chip-btn active" data-econ-action="gallery-tab" data-tab="exhibits">查看殿堂典藏 →</button>
            </div>
            <div style="font-size:11.5px;color:#e2e8f0;line-height:1.45" data-iagent-synced="1">
              🦊 ${esc(safeVerdict)} · 🌱 已同步种进东门空田地
            </div>
          </div>
        ` : `
          <div class="econ-verdict-card rejected" data-gallery-verdict="rejected">
            <div class="econ-subrow">
              <span style="font-size:11.5px;font-weight:700;color:#e9d5ff">🦊 退回打磨 (${Number(v.qualityScore) || 58}/100 · +${Number(v.consolationPts) || 15}✨鼓励)</span>
              <button type="button" class="econ-chip-btn active" data-econ-action="gallery-fill-preset" data-preset="crown">填入精品范本 →</button>
            </div>
            <div style="font-size:11.5px;color:#cbd5e1;line-height:1.45" data-iagent-synced="1">
              ${esc(safeVerdict)}
            </div>
          </div>
        `;
      }

      const galEntryInfo = galleryFileMeta && Array.isArray(galleryFileMeta.entries) && galleryFileMeta.entries.length > 0
        ? ` · 含 ${galleryFileMeta.entries.length} 个文件 (${esc(galleryFileMeta.entries.slice(0, 2).map(p => p.split('/').pop()).join(', '))}${galleryFileMeta.entries.length > 2 ? '…' : ''})`
        : '';
      const galleryLoadedPillHtml = galleryFileMeta ? `
        <div class="econ-file-loaded-pill" data-file-loaded="gallery">
          <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">📦 ${esc(galleryFileMeta.name)} (${esc(galleryFileMeta.sizeKb)} KB)${galEntryInfo} · 🌱 参拍后自动种进东门田地</span>
          <button type="button" class="econ-inline-toast-close" data-econ-action="gallery-clear-file" title="移除文件">✕</button>
        </div>
      ` : '';

      bodyHtml = `
        <div class="econ-slate-box econ-upload-dropcard" data-econ-file-drop="gallery">
          <div class="econ-drop-overlay" aria-hidden="true">📥 松手即可上传 · 自动解析 .zip / Skill 文件夹 / .md / .json / .docx</div>
          <div class="econ-subrow">
            <span style="font-size:11.5px;color:#cbd5e1;font-weight:700">80% 严选淘汰 · Top 20% 典藏收购并种入东门田地</span>
            <div class="econ-filter-group">
              <button type="button" class="econ-chip-btn" data-econ-action="gallery-fill-preset" data-preset="reject">试投随手水贴</button>
              <button type="button" class="econ-chip-btn active" data-econ-action="gallery-fill-preset" data-preset="crown">试投精品工具包</button>
            </div>
          </div>
          <div class="econ-subrow">
            <label class="econ-drop-compact" title="直接把文件或整个文件夹拖入此卡片任意位置，或点击选择上传">
              <input type="file"
                     multiple
                     accept=".zip,.md,.json,.yaml,.yml,.txt,.py,.js,.ts,.docx"
                     data-econ-file-upload="gallery"
                     style="display:none">
              <span>📥 拖入文件/文件夹或点击上传工具包</span>
            </label>
            <div class="econ-filter-group">
              ${PIZZA_ROLES.map(r => `
                <button type="button"
                        class="econ-chip-btn ${draftRoleMeta.id === r.id ? 'active' : ''}"
                        data-econ-action="gallery-pick-role"
                        data-role="${esc(r.id)}">
                  ${esc(formatCompactRoleTag(r.id))}
                </button>
              `).join('')}
            </div>
          </div>
          ${galleryLoadedPillHtml}
          <input class="inp"
                 data-econ-field="gallery-sub-title"
                 value="${esc(runtime.galleryDraft.title)}"
                 placeholder="参拍标题：例如《大促底价红线与 1 分钱防报错自查工具包》…"
                 style="width:100%;border-radius:9px;padding:6px 10px;font-size:12px">
          <textarea class="inp"
                    rows="2"
                    data-econ-field="gallery-sub-content"
                    placeholder="简述能帮大家省多少工夫、遇到异常怎么防踩坑、别的组怎么拿来就用…"
                    style="width:100%;border-radius:9px;padding:6px 10px;font-size:12px;resize:none;min-height:48px">${esc(runtime.galleryDraft.content)}</textarea>
          <div class="econ-subrow">
            <span class="econ-gov-foot" title="${esc(gov.detailZh)}">🏢 公共安全网关品鉴 · 不扣个人额度</span>
            <button type="button"
                    class="econ-cta-gold"
                    data-econ-action="gallery-submit-auction"
                    ${runtime.galleryLoading ? 'disabled' : ''}>
              ${runtime.galleryLoading ? '⏳ 审阅中…' : '🔨 提交鉴赏官拍卖'}
            </button>
          </div>
          ${runtime.galleryLoading ? `
            <div class="econ-loading-bar">
              ⏳ 银狐鉴赏官正按 80% 严选标准品鉴你的作品…
            </div>
          ` : ''}
          ${verdictCardHtml}
        </div>
      `;
    }

    return `
      <div class="econ-slot-wrap">
        ${topBarHtml}
        ${bodyHtml}
        ${runtime.lastGalleryNotice ? `<div style="font-size:11.5px;color:#fde68a">${esc(sanitizeVisibleBadgeText(runtime.lastGalleryNotice))}</div>` : ''}
      </div>
    `;
  }

  // 7C-9. v32.0 World-Tree Golden Fruit Gacha Engine (`🌳 世界树命运金果祈愿 · 单抽50✨ / 十连450✨ / 80抽必出SSR重磅大奖`)
  const SSR_CINEMA_VARIANTS = Object.freeze(['capybara', 'corgi_crit', 'tehtaric']);
  let ssrCinemaVariantCursor = 0;

  function nextSsrCinemaVariant(basePick) {
    let idx = ssrCinemaVariantCursor;
    try {
      const store = global.localStorage;
      if (store) {
        const saved = parseInt(store.getItem('OASIS_GACHA_SSR_STYLE_IDX') || '', 10);
        if (Number.isFinite(saved) && saved >= 0) idx = saved;
        const nextIdx = (idx + 1) % SSR_CINEMA_VARIANTS.length;
        store.setItem('OASIS_GACHA_SSR_STYLE_IDX', String(nextIdx));
        ssrCinemaVariantCursor = nextIdx;
        return SSR_CINEMA_VARIANTS[idx % SSR_CINEMA_VARIANTS.length];
      }
    } catch (_) {}
    const picked = SSR_CINEMA_VARIANTS[idx % SSR_CINEMA_VARIANTS.length] || (basePick && basePick.ssrVariant) || 'capybara';
    ssrCinemaVariantCursor = (idx + 1) % SSR_CINEMA_VARIANTS.length;
    return picked;
  }

  function showGachaHallInlineWarning(msg) {
    if (typeof document === 'undefined') return;
    const warnEl = document.getElementById('ogc-hall-warn');
    if (warnEl) warnEl.textContent = msg || '';
  }

  function gotoGachaSanctuaryMap() {
    if (global.OasisDialogue && typeof global.OasisDialogue.close === 'function') {
      try { global.OasisDialogue.close('goto_gacha_map'); } catch (_) {}
    }
    if (global.DioramaUI && typeof global.DioramaUI.gotoMap === 'function') {
      return global.DioramaUI.gotoMap('gacha_hall');
    }
    if (global.DioramaUI && typeof global.DioramaUI.quickTeleport === 'function') {
      return global.DioramaUI.quickTeleport('gacha_hall');
    }
    if (typeof global.gotoMap === 'function') {
      return global.gotoMap('gacha_hall');
    }
    const de = global.DioramaEngine;
    if (de && typeof de.switchScene === 'function') {
      return de.switchScene('gacha_hall', { x: 0.500, y: 0.735 }, { viaPortal: true });
    }
    const ds = getDS();
    if (ds && typeof ds.switchMap === 'function') {
      return ds.switchMap('gacha_hall', { viaPortal: true });
    }
    return false;
  }

  const STARLIGHT_GACHA_POOLS = Object.freeze({
    SSR: Object.freeze([
      Object.freeze({ id: 'ssr_legendary_pet_diy_ticket', rarity: 'SSR', ssrVariant: 'corgi_crit', kind: 'legendary_pet_ticket', icon: '📜', name: '传说级宠物自制券 · 源码召唤契约', costRef: 680, desc: '可在祈愿殿右侧符文铁砧上传任意源代码并召唤任意角色（如宇智波佐助），100% 保底锻造 SR/SSR 专属神宠！' }),
      Object.freeze({ id: 'ssr_lucky_swag_ticket', rarity: 'SSR', ssrVariant: 'capybara', kind: 'voucher', goodId: 'g_grab', icon: '🎁', name: '实物周边礼品礼券', costRef: 880, desc: '0.6% 稀世大奖（70抽硬保底）· 凭 OASIS-GIFT-XXXX 唯一匿名码找行政/BP 领限定周边！' }),
      Object.freeze({ id: 'outfit_091', rarity: 'SSR', ssrVariant: 'capybara', kind: 'outfit', outfitId: 'outfit_091', icon: '🪽', name: '🪽 晨曦天鹅绒 · 流光羽翼礼服', costRef: 680, desc: '5★ 限定高定礼服直入衣橱！温润天鹅绒剪裁配轻盈流光羽翼与晨曦光环！' }),
      Object.freeze({ id: 'outfit_096', rarity: 'SSR', ssrVariant: 'corgi_crit', kind: 'outfit', outfitId: 'outfit_096', icon: '🌌', name: '🌌 极夜星河 · 织金披风礼装', costRef: 680, desc: '5★ 限定高定礼装直入衣橱！深邃极夜丝绒织金披风，行走间星辉流淌！' }),
      Object.freeze({ id: 'outfit_101', rarity: 'SSR', ssrVariant: 'tehtaric', kind: 'outfit', outfitId: 'outfit_101', icon: '🗡️', name: '🗡️ 云海青莲 · 国风雅韵礼装', costRef: 760, desc: '5★ 国风高定礼装直入衣橱！素雅流云剪裁搭配清逸青莲流光环绕！' }),
      Object.freeze({ id: 'outfit_107', rarity: 'SSR', ssrVariant: 'tehtaric', kind: 'outfit', outfitId: 'outfit_107', icon: '✨', name: '✨ 极光流影 · 轻机能套装', costRef: 820, desc: '5★ 都市高定套装直入衣橱！利落轻机能剪裁搭配柔和极光流影特效！' }),
    ]),
    SR: Object.freeze([
      Object.freeze({ id: 'gacha_sr_outfit_092', rarity: 'SR', kind: 'outfit',  outfitId: 'outfit_092', icon: '🗼', name: '海角灯塔星冕披风',     costRef: 260, desc: '4★ 限定服装直入衣橱！深海星河长披风配温暖引航金提灯' }),
      Object.freeze({ id: 'gacha_sr_outfit_021', rarity: 'SR', kind: 'outfit',  outfitId: 'outfit_021', icon: '✨', name: '狮城星耀丝绒晚礼服',   costRef: 280, desc: '4★ 限定服装直入衣橱！午夜蓝丝绒镶嵌璀璨星钻光泽' }),
      Object.freeze({ id: 'gacha_sr_outfit_025', rarity: 'SR', kind: 'outfit',  outfitId: 'outfit_025', icon: '❄️', name: '极昼冰晶圣羽衣',       costRef: 280, desc: '4★ 限定服装直入衣橱！层叠洁白羽饰散发柔和极光' }),
      Object.freeze({ id: 'gacha_sr_outfit_102', rarity: 'SR', kind: 'outfit',  outfitId: 'outfit_102', icon: '🔥', name: '盛世霓凰赤金华服',     costRef: 290, desc: '4★ 限定服装直入衣橱！鎏金凤羽云肩配丹红长摆气场全开' }),
      Object.freeze({ id: 'gacha_sr_outfit_029', rarity: 'SR', kind: 'outfit',  outfitId: 'outfit_029', icon: '🎻', name: '银河交响首席燕尾服',   costRef: 300, desc: '4★ 限定服装直入衣橱！黑金丝绒燕尾礼服手持星光指挥棒' }),
    ]),
    R: Object.freeze([
      Object.freeze({ id: 'gacha_r_pts10',    rarity: 'R', kind: 'starlight', amount: 10, icon: '✨', name: '星光微光返还 +10✨' }),
      Object.freeze({ id: 'gacha_r_pts15',    rarity: 'R', kind: 'starlight', amount: 15, icon: '🌟', name: '星光幸运返还 +15✨' }),
      Object.freeze({ id: 'gacha_r_potion',   rarity: 'R', kind: 'potion',    amount: 1,  icon: '🧪', name: '摸鱼替身药水 ×1' }),
      Object.freeze({ id: 'gacha_r_amber',    rarity: 'R', kind: 'mat', mat: 'amber',     amount: 1, icon: '💎', name: '紫水晶 ×1' }),
      Object.freeze({ id: 'gacha_r_bp',       rarity: 'R', kind: 'mat', mat: 'blueprint', amount: 1, icon: '📜', name: '升级图纸 ×1' }),
    ]),
  });

  function getStarlightGachaConfig() {
    const singleCost = 60;
    const tenCost = 540;
    const pityMax = 70;
    const ssrRate = 0.006;
    const srRate = 0.144;
    return { singleCost, tenCost, pityMax, softPityStart: 58, ssrRate, srRate, rRate: Math.max(0.1, 1 - ssrRate - srRate) };
  }

  function getStarlightGachaStateSafe() {
    const ds = getDS();
    if (ds && typeof ds.getGachaState === 'function') {
      try { return ds.getGachaState(); } catch (_) {}
    }
    const st = getState();
    const g = (st && st.gacha && typeof st.gacha === 'object') ? st.gacha : {};
    return {
      pityCount: Math.max(0, Math.floor(Number(g.pityCount) || 0)),
      totalPulls: Math.max(0, Math.floor(Number(g.totalPulls) || 0)),
      grandPrizeWon: Math.max(0, Math.floor(Number(g.grandPrizeWon) || 0)),
      wonGrandIds: Array.isArray(g.wonGrandIds) ? [...g.wonGrandIds] : [],
      history: Array.isArray(g.history) ? g.history : [],
    };
  }

  function grantGachaReward(item) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st || !item) return { grantNote: '已入账' };

    if (item.kind === 'legendary_pet_ticket') {
      const nextCnt = typeof ds.addLegendaryPetTicket === 'function' ? ds.addLegendaryPetTicket(1) : 1;
      return { grantNote: `📜 传说级宠物自制券 +1（现持有 ${nextCnt} 张）`, legendaryTicketAdded: 1 };
    }

    if (item.kind === 'voucher') {
      const code = makeAnonymousClaimCode();
      const voucher = {
        id: 'vg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        goodId: item.goodId || 'g_coffee',
        tier: item.rarity === 'SSR' ? 'annual' : 'daily',
        icon: item.icon || '🎁',
        name: item.name,
        cost: item.costRef || 0,
        code,
        anonymousClaim: true,
        unlinkableClaimCode: true,
        ts: `${nowSgtYmdStr()} ${nowSgtTimeStr()}`,
        used: false,
        usedAt: '',
        desc: item.desc || '星光祈愿好礼 · 一次性匿名核销码免实名领奖',
        venueHint: item.desc || '凭匿名核销码至自助礼柜或小程序领奖，绝不反查实名',
      };
      if (typeof ds.addVoucherToWallet === 'function') {
        try { ds.addVoucherToWallet(voucher); } catch (_) {}
      } else {
        ds.batch(s => {
          if (!Array.isArray(s.voucherWallet)) s.voucherWallet = [];
          s.voucherWallet.unshift(voucher);
        });
      }
      runtime.redeemedVouchers.unshift(voucher);
      return { grantNote: `🎫 匿名码 ${code} 已入卡包`, code };
    }

    if (item.kind === 'outfit') {
      const dw = global.DioramaWardrobe;
      if (dw && typeof dw.grantGachaExclusiveOutfit === 'function') {
        try {
          const gotRes = dw.grantGachaExclusiveOutfit(item.outfitId || '');
          if (gotRes && gotRes.isNew && gotRes.outfit) {
            if (typeof ds.unlockOutfit === 'function') {
              try { ds.unlockOutfit(gotRes.outfit.id, { free: true, source: 'starlight_gacha_sr' }); } catch (_) {}
            }
            return {
              grantNote: '👗 4★ 限定服装已入衣橱！',
              outfitId: gotRes.outfit.id,
              outfitName: gotRes.outfit.name,
              isExclusiveOutfit: true,
            };
          }
        } catch (_) {}
      }
      if (dw && item.outfitId && typeof dw.unlockOutfit === 'function') {
        try {
          const already = typeof dw.isUnlocked === 'function' ? dw.isUnlocked(item.outfitId) : false;
          if (!already) {
            dw.unlockOutfit(item.outfitId, { source: 'starlight_gacha_sr' });
            return {
              grantNote: '👗 4★ 限定服装已入衣橱！',
              outfitId: item.outfitId,
              outfitName: item.name,
              isExclusiveOutfit: true,
            };
          }
        } catch (_) {}
      }
      if (dw && typeof dw.grantRandomLockedOutfit === 'function') {
        try {
          const got = dw.grantRandomLockedOutfit('starlight_gacha');
          if (got && got.name) {
            return { grantNote: `👗 4★ 限定服装已入衣橱！(${got.name})`, outfitId: got.id, outfitName: got.name, isExclusiveOutfit: true };
          }
        } catch (_) {}
      }
      if (typeof ds.rollWardrobeGacha === 'function') {
        try {
          const r = ds.rollWardrobeGacha({ forceFree: true });
          if (r && r.ok && r.outfitId) {
            return { grantNote: '👗 4★ 限定服装已入衣橱！', outfitId: r.outfitId, isExclusiveOutfit: true };
          }
        } catch (_) {}
      }
      ds.addPoints(120, 'gacha_refund');
      return { grantNote: '👗 全图鉴已齐 · 返还 +120✨' };
    }

    if (item.kind === 'starlight') {
      const amt = Math.max(10, Math.floor(Number(item.amount) || 20));
      ds.addPoints(amt, 'gacha_refund');
      return { grantNote: `✨ +${amt}星光已到账` };
    }

    if (item.kind === 'potion') {
      ds.batch(s => { s.potions = (Number(s.potions) || 0) + (item.amount || 1); });
      return { grantNote: '🧪 已存入随身百宝箱' };
    }

    if (item.kind === 'mat' && item.mat) {
      ds.updateMats({ [item.mat]: item.amount || 1 });
      return { grantNote: '🎒 建材已入百宝箱' };
    }

    return { grantNote: '已入账' };
  }

  function closeGachaRevealOverlay() {
    if (typeof document === 'undefined') return;
    const old = document.getElementById('oasis-gacha-stage-overlay');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function openGachaRevealOverlay(batchRes) {
    if (typeof document === 'undefined' || !document.body || !batchRes || !Array.isArray(batchRes.pulls)) return;
    closeGachaRevealOverlay();
    ensureCozyEconomyStyles();

    const pulls = batchRes.pulls;
    const isSingle = pulls.length === 1;
    const hasSsr = pulls.some(p => p.rarity === 'SSR');
    const hasSr = pulls.some(p => p.rarity === 'SR');
    const topRarity = hasSsr ? 'SSR' : (hasSr ? 'SR' : 'R');
    const cfg = getStarlightGachaConfig();
    const gState = getStarlightGachaStateSafe();
    const remPity = Math.max(0, cfg.pityMax - gState.pityCount);
    const st = getState();
    const unlimitedPts = isUnlimitedStarlight();
    const curPts = Math.max(0, Math.floor((st && st.points) || 0));
    const curPtsDisp = unlimitedPts ? '∞' : formatPointsNum(curPts);

    const overlay = document.createElement('div');
    overlay.id = 'oasis-gacha-stage-overlay';
    overlay.className = 'oasis-gacha-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '星光祈愿结果展示');

    const headline = hasSsr
      ? '🏆 金光降临！恭喜抽中 SSR 季度重磅大奖！'
      : (hasSr ? '💜 紫气东来！抽中 SR 定制周边 / 限定好礼！' : '✨ 星光祈愿完成！好礼已全部自动入账！');

    const renderCardsPhase = (instant = false) => {
      const stage = overlay.querySelector('[data-gacha-stage-body]');
      if (!stage) return;
      stage.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding-bottom:10px;border-bottom:2px solid #1E1B18">
          <div>
            <div style="font-size:17px;font-weight:900;color:#1E1B18">${esc(headline)}</div>
            <div style="font-size:12.5px;color:#574B3F;font-weight:700;margin-top:3px">
              当前余额 <b style="color:#B45309">✨ ${curPtsDisp}</b> · 距下次 80 抽必出不重复 SSR 还差 <b style="color:#15803D">${remPity} 抽</b>（${gState.pityCount}/${cfg.pityMax}）
            </div>
          </div>
          <button type="button" class="econ-chip-btn" data-gacha-overlay-act="close">收起 ✕</button>
        </div>
        <div class="oasis-gacha-cards-grid ${isSingle ? 'single' : ''}">
          ${pulls.map((p, idx) => `
            <div class="oasis-gacha-card rarity-${esc(p.rarity)} ${instant ? 'instant' : ''}" style="${instant ? '' : `animation-delay:${idx * 65}ms`}">
              <span class="oasis-gacha-rarity-tag">${esc(p.rarity)}${p.isPity ? ' · 80保底' : ''}</span>
              <span style="font-size:30px;line-height:1.1;margin:2px 0">${esc(p.icon || '✨')}</span>
              <b style="font-size:12.5px;color:#1E1B18;line-height:1.3">${esc(p.name)}</b>
              <span style="font-size:11px;font-weight:800;color:${p.rarity === 'SSR' ? '#92400E' : (p.rarity === 'SR' ? '#6B21A8' : '#15803D')};line-height:1.35">${esc(p.grantNote || '已入账')}</span>
            </div>
          `).join('')}
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding-top:10px;border-top:2px solid #1E1B18">
          <div style="display:inline-flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="econ-gacha-btn-single" style="padding:7px 14px;font-size:12px" data-gacha-overlay-act="pull1" ${!unlimitedPts && curPts < cfg.singleCost ? 'disabled' : ''}>✨ 再来单抽 (${cfg.singleCost}✨)</button>
            <button type="button" class="econ-gacha-btn-ten" style="padding:7px 16px;font-size:12.5px" data-gacha-overlay-act="pull10" ${!unlimitedPts && curPts < cfg.tenCost ? 'disabled' : ''}>🌟 再来十连 (${cfg.tenCost}✨)</button>
          </div>
          <div style="display:inline-flex;gap:8px;align-items:center">
            <button type="button" class="econ-chip-btn active" data-gacha-overlay-act="goto-vouchers">🎫 去卡包查看匿名码</button>
            <button type="button" class="econ-chip-btn" data-gacha-overlay-act="close">完成</button>
          </div>
        </div>
      `;
    };

    overlay.innerHTML = `
      <div class="oasis-gacha-burst-stage" data-gacha-stage-body="1">
        <div class="oasis-gacha-meteor-wrap tier-${esc(topRarity)}">
          <div class="oasis-gacha-starburst" aria-hidden="true"></div>
          <div class="oasis-gacha-shooting-star" aria-hidden="true"></div>
          <div style="position:relative;z-index:2;font-size:38px;line-height:1">${hasSsr ? '🌟' : (hasSr ? '🔮' : '✨')}</div>
          <div style="position:relative;z-index:2;font-size:16px;font-weight:900;color:#ffffff;letter-spacing:0.6px">
            ${hasSsr ? '金色流星划破天际！SSR 正在降临…' : (hasSr ? '星辰聚辉！紫耀好礼正在开启…' : '星光祈愿召唤中…')}
          </div>
          <button type="button" class="econ-chip-btn" style="position:relative;z-index:2;margin-top:6px" data-gacha-overlay-act="skip">跳过动画 ⏭️</button>
        </div>
      </div>
    `;

    let revealed = false;
    const revealTimer = setTimeout(() => {
      if (!revealed && overlay.isConnected) {
        revealed = true;
        renderCardsPhase(false);
      }
    }, 780);

    overlay.addEventListener('click', ev => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-gacha-overlay-act]') : null;
      if (!btn) return;
      const act = btn.getAttribute('data-gacha-overlay-act');
      if (act === 'skip') {
        clearTimeout(revealTimer);
        revealed = true;
        renderCardsPhase(true);
      } else if (act === 'close') {
        clearTimeout(revealTimer);
        closeGachaRevealOverlay();
      } else if (act === 'pull1') {
        clearTimeout(revealTimer);
        rollStarlightGacha(1);
      } else if (act === 'pull10') {
        clearTimeout(revealTimer);
        rollStarlightGacha(10);
      } else if (act === 'goto-vouchers') {
        clearTimeout(revealTimer);
        closeGachaRevealOverlay();
        mountedContainers.forEach((m, el) => {
          if (m && m.kind === 'store' && isOwnedActiveContainer(el)) {
            m.opts = Object.assign({}, m.opts, { tab: 'vouchers' });
            rerenderMounted(el, m);
          }
        });
      }
    });

    document.body.appendChild(overlay);
  }

  function rollStarlightGacha(rawCount = 1, opts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return attachSafeStringify({ ok: false, reason: 'no_state', message: '状态未就绪' });

    const count = Number(rawCount) >= 10 ? 10 : 1;
    const cfg = getStarlightGachaConfig();
    const cost = count === 10 ? cfg.tenCost : cfg.singleCost;
    const curPts = Math.max(0, Math.floor(st.points || 0));
    const unlimitedPts = isUnlimitedStarlight();

    if (!unlimitedPts && curPts < cost) {
      playSfx('error');
      const lack = cost - curPts;
      const msg = `⚠️ 星光余额不足！${count === 10 ? '十连抽' : '单抽'}需要 ✨${cost}，还差 ✨${lack}（原创上传 +35✨ · 每日状态/世界树各 +10✨）！`;
      runtime.lastGachaNotice = msg;
      runtime.lastStoreNotice = msg;
      pushLog(msg);
      showGachaHallInlineWarning(msg);
      pruneAndRefreshContainers('store', { force: true });
      return attachSafeStringify({ ok: false, reason: 'insufficient_points', need: cost, lack, message: msg });
    }

    showGachaHallInlineWarning('');
    if (typeof ds.spendPoints === 'function') ds.spendPoints(cost, 'gacha_pull');
    else if (!unlimitedPts) ds.addPoints(-cost, 'gacha_pull');

    const prevGacha = getStarlightGachaStateSafe();
    let pity = prevGacha.pityCount;
    const wonGrandSet = new Set(Array.isArray(prevGacha.wonGrandIds) ? prevGacha.wonGrandIds : []);
    const pulls = [];
    let gotSrOrHigher = false;
    let batchSsrVariant = '';

    for (let i = 0; i < count; i++) {
      pity += 1;
      let rarity = 'R';
      let isPity = false;
      // Realistic 0.8% base SSR rate; soft pity ramps gently after pull 65; guaranteed hard pity at pull 80
      const softStart = Number(cfg.softPityStart) || 65;
      const effectiveSsrRate = pity >= cfg.pityMax
        ? 1.0
        : (pity > softStart ? Math.min(0.80, cfg.ssrRate + (pity - softStart) * 0.035) : cfg.ssrRate);
      const roll = Math.random();
      if (pity >= cfg.pityMax) {
        rarity = 'SSR';
        isPity = true;
        pity = 0;
      } else if (roll < effectiveSsrRate) {
        rarity = 'SSR';
        pity = 0;
      } else if (roll < effectiveSsrRate + cfg.srRate) {
        rarity = 'SR';
      } else if (count === 10 && i === 9 && !gotSrOrHigher) {
        rarity = 'SR';
      }
      if (rarity === 'SSR' || rarity === 'SR') gotSrOrHigher = true;

      const pool = STARLIGHT_GACHA_POOLS[rarity] || STARLIGHT_GACHA_POOLS.R;
      let basePick = pool[Math.floor(Math.random() * pool.length)] || pool[0];
      if (rarity === 'SSR') {
        // 5★ Non-Duplicate Protection: strictly pick from unowned grand prizes first!
        const unownedSsr = pool.filter(x => !wonGrandSet.has(x.id));
        const ssrCandidates = unownedSsr.length > 0 ? unownedSsr : pool;
        basePick = ssrCandidates[Math.floor(Math.random() * ssrCandidates.length)] || ssrCandidates[0];
        if (basePick && basePick.id) wonGrandSet.add(basePick.id);
      }
      const grant = grantGachaReward(basePick);
      const displayName = (basePick.kind === 'outfit' && grant.outfitName) ? grant.outfitName : basePick.name;
      const stars = rarity === 'SSR' ? 5 : (rarity === 'SR' ? 4 : 3);
      let ssrVariant;
      if (rarity === 'SSR') {
        if (!batchSsrVariant) {
          batchSsrVariant = nextSsrCinemaVariant(basePick);
        }
        ssrVariant = batchSsrVariant;
      }
      pulls.push({
        id: `${basePick.id}_${Date.now()}_${i}`,
        baseId: basePick.id,
        rarity,
        stars,
        isPity,
        icon: basePick.icon,
        name: displayName,
        kind: basePick.kind,
        isExclusiveOutfit: Boolean(grant.isExclusiveOutfit),
        outfitId: grant.outfitId || basePick.outfitId || '',
        desc: basePick.desc || (rarity === 'SSR' ? '80抽祈愿重磅大奖 · 凭匿名码直领（不重复保护）！' : (rarity === 'SR' ? '星光祈愿臻品好礼，已自动入账！' : '星光祈愿微芒补给，抽抽不落空！')),
        rewardText: grant.grantNote || (rarity === 'SSR' ? '5★ 传说级礼遇' : (rarity === 'SR' ? '4★ 臻品奖励' : '3★ 星光补给')),
        grantNote: grant.grantNote,
        code: grant.code || '',
        ...(ssrVariant ? { ssrVariant } : {}),
      });
    }

    let nextGachaState = {
      pityCount: pity,
      totalPulls: prevGacha.totalPulls + count,
      grandPrizeWon: prevGacha.grandPrizeWon + pulls.filter(x => x.rarity === 'SSR').length,
      wonGrandIds: Array.from(wonGrandSet),
    };
    if (typeof ds.recordGachaPulls === 'function') {
      nextGachaState = ds.recordGachaPulls(pulls, { nextPityCount: pity, wonGrandIds: Array.from(wonGrandSet) });
    }

    const ssrCount = pulls.filter(p => p.rarity === 'SSR').length;
    const srCount = pulls.filter(p => p.rarity === 'SR').length;
    const afterSt = getState();
    const livePoints = Math.max(0, Math.floor((afterSt && afterSt.points) || 0));
    playSfx(ssrCount > 0 ? 'success' : (srCount > 0 ? 'reward' : 'coin'));
    spawnFloat(0.50, 0.42, ssrCount > 0 ? `🏆 星光十连出 SSR 大奖!` : `🎰 星光祈愿完成!`, ssrCount > 0 ? '#fde047' : '#d8b4fe');

    const msg = ssrCount > 0
      ? `🏆 太欧啦！本次星光祈愿抽中 ${ssrCount} 件 SSR 季度重磅大奖，匿名核销码已自动存入「🎫 我的卡包」！`
      : `🎰 完成 ${count} 次星光祈愿（SSR ${ssrCount} · SR ${srCount} · R ${count - ssrCount - srCount}），距 80 抽保底还差 ${Math.max(0, cfg.pityMax - nextGachaState.pityCount)} 抽！`;
    runtime.lastGachaNotice = msg;
    runtime.lastStoreNotice = msg;
    pushLog(msg);

    const res = attachSafeStringify({
      ok: true,
      count,
      cost,
      pulls,
      ssrCount,
      srCount,
      ssrVariant: batchSsrVariant || undefined,
      points: livePoints,
      pityCount: nextGachaState.pityCount,
      pityMax: cfg.pityMax,
      pityRemaining: Math.max(0, cfg.pityMax - nextGachaState.pityCount),
      gachaState: nextGachaState,
      summary: msg,
      message: msg,
    });

    refreshAllLiveStarlightBadges();
    pruneAndRefreshContainers('store', { force: true });
    if (!opts.silentOverlay) {
      const cinema = global.OasisModules && global.OasisModules.GachaCinema;
      if (cinema && typeof cinema.playSummon === 'function') {
        cinema.playSummon(pulls, {
          pityCount: nextGachaState.pityCount,
          pityMax: cfg.pityMax,
          points: livePoints,
          singleCost: cfg.singleCost,
          tenCost: cfg.tenCost,
          onPullAgainSingle: () => rollStarlightGacha(1, { fromCinema: true, onDone: opts.onDone }),
          onPullAgainTen: () => rollStarlightGacha(10, { fromCinema: true, onDone: opts.onDone }),
          onDone: () => {
            refreshAllLiveStarlightBadges();
            pruneAndRefreshContainers('store', { force: true });
            if (typeof opts.onDone === 'function') {
              try { opts.onDone(res); } catch (_) {}
            }
          },
        });
      } else {
        openGachaRevealOverlay(res);
      }
    }
    return res;
  }

  function openGachaHall(opts = {}) {
    const cinema = global.OasisModules && global.OasisModules.GachaCinema;
    if (cinema && typeof cinema.openHallModal === 'function') {
      const hallOpts = {
        ...(opts && opts.bannerId ? { bannerId: opts.bannerId } : {}),
        get points() {
          const st = getState();
          return Math.max(0, Math.floor((st && st.points) || 0));
        },
        get pityCount() {
          return getStarlightGachaStateSafe().pityCount;
        },
        get pityMax() {
          return getStarlightGachaConfig().pityMax;
        },
        get singleCost() {
          return getStarlightGachaConfig().singleCost;
        },
        get tenCost() {
          return getStarlightGachaConfig().tenCost;
        },
        onDone: results => {
          refreshAllLiveStarlightBadges();
          pruneAndRefreshContainers('store', { force: true });
          if (typeof opts.onDone === 'function') {
            try { opts.onDone(results); } catch (_) {}
          }
        },
      };
      return cinema.openHallModal(hallOpts);
    }
    if (global.OasisDialogue && typeof global.OasisDialogue.openPalaceMallDialogue === 'function') {
      global.OasisDialogue.openPalaceMallDialogue({ id: 'palace_concierge', kind: 'palace_mall', storeTab: 'gacha' }, { tab: 'gacha' });
      return true;
    }
    return openDialogueForEntity({ kind: 'royal_store', tab: 'gacha' });
  }

  function buildGachaTabHtml(st) {
    const cfg = getStarlightGachaConfig();
    const gState = getStarlightGachaStateSafe();
    const unlimitedPts = isUnlimitedStarlight();
    const curPts = Math.max(0, Math.floor((st && st.points) || 0));
    const curPtsDisp = unlimitedPts ? '∞' : formatPointsNum(curPts);
    const remPity = Math.max(0, cfg.pityMax - gState.pityCount);
    const pityPct = Math.min(100, Math.max(0, Math.round((gState.pityCount / Math.max(1, cfg.pityMax)) * 100)));
    const history = Array.isArray(gState.history) ? gState.history : [];

    return `
      <div class="econ-gacha-hero" data-gacha-panel="1">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div>
            <div style="font-size:15.5px;font-weight:900;color:#fef08a">🎰 星光祈愿池 · 十连必出紫 · 80 抽必出重磅大奖</div>
            <div style="font-size:12px;color:#cbd5e1;margin-top:3px">所有中奖实物券自动生成匿名核销码存入卡包，绝不记名反查</div>
          </div>
          <div style="display:inline-flex;gap:8px;align-items:center;flex-wrap:wrap">
            <span class="econ-metric-pts" style="font-size:14px">当前星光：✨ ${curPtsDisp}</span>
            <span class="tag violet">累计 ${gState.totalPulls} 抽 · 已出 SSR ${gState.grandPrizeWon} 次</span>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:6px">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px">
            <b style="color:#fde68a">✨ 80 抽保底进度：距离必出 SSR 重磅大奖还差 <span style="font-size:14px;color:#fef08a">${remPity}</span> 抽</b>
            <span style="color:#f5d0fe;font-weight:800">${gState.pityCount} / ${cfg.pityMax}</span>
          </div>
          <div class="econ-pity-track" role="progressbar" aria-valuenow="${gState.pityCount}" aria-valuemax="${cfg.pityMax}">
            <div class="econ-pity-fill" style="width:${pityPct}%"></div>
          </div>
        </div>

        <div class="econ-gacha-cta-row">
          <button type="button"
                  class="econ-gacha-btn-single"
                  data-econ-action="gacha-pull"
                  data-count="1"
                  ${!unlimitedPts && curPts < cfg.singleCost ? 'disabled' : ''}>
            ✨ 单抽 (${cfg.singleCost}✨)
          </button>
          <button type="button"
                  class="econ-gacha-btn-ten"
                  data-econ-action="gacha-pull"
                  data-count="10"
                  ${!unlimitedPts && curPts < cfg.tenCost ? 'disabled' : ''}>
            🌟 十连抽 (${cfg.tenCost}✨ · 省 ${Math.max(0, cfg.singleCost * 10 - cfg.tenCost)}✨)
          </button>
          <button type="button"
                  class="econ-chip-btn"
                  data-econ-action="goto-gacha-map"
                  style="padding:10px 14px;border-color:#fbbf24;background:#1b3328;color:#fef08a;font-weight:800">
            🌳 前往世界树祈愿台（摇树抽金果）
          </button>
        </div>
      </div>

      <div class="econ-gacha-odds-grid">
        <div class="econ-gacha-odds-card ssr">
          <b style="color:#92400E">🏆 5★ SSR 重磅大奖 · ${(cfg.ssrRate * 100).toFixed(1)}%</b>
          <div style="color:#574B3F;margin-top:3px">65抽起软保底 · 第 ${cfg.pityMax} 抽 100% 必出不重复大奖：静音机械键盘、降噪耳机、机能双肩包、半天充电假</div>
        </div>
        <div class="econ-gacha-odds-card sr">
          <b style="color:#6B21A8">💜 4★ SR 品牌周边 & 6款限定服装 · ${(cfg.srRate * 100).toFixed(1)}%</b>
          <div style="color:#574B3F;margin-top:3px">十连必出至少 1 件：6 款星穹限定高定服装（直入衣橱！）、定制护腕桌垫、保温随行杯与绿洲萌熊手办</div>
        </div>
        <div class="econ-gacha-odds-card r">
          <b style="color:#1D4ED8">💙 3★ R 星光返还与互动好礼 · ${(cfg.rRate * 100).toFixed(1)}%</b>
          <div style="color:#574B3F;margin-top:3px">20~40✨ 星光直接返还、摸鱼替身药水、紫水晶、升级图纸，抽抽不落空</div>
        </div>
      </div>

      <div class="econ-slate-box" style="padding:10px 13px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <b style="font-size:12px;color:#1E1B18">📜 最近祈愿记录（共 ${history.length} 条）</b>
          <button type="button" class="econ-chip-btn" data-econ-action="gacha-toggle-history">${runtime.gachaHistoryOpen ? '收起记录 ▴' : '展开记录 ▾'}</button>
        </div>
        ${runtime.gachaHistoryOpen ? (
          history.length === 0
            ? `<div style="font-size:11.5px;color:#475569">还没有祈愿记录，试试单抽或十连抽检验今日欧气吧！</div>`
            : `<div style="display:flex;flex-wrap:wrap;gap:6px;max-height:110px;overflow-y:auto">
                 ${history.slice(0, 20).map(h => `
                   <span class="tag ${h.rarity === 'SSR' ? 'amber' : (h.rarity === 'SR' ? 'violet' : 'blue')}" style="font-size:11px">
                     [${esc(h.rarity)}] ${esc(h.icon)} ${esc(h.name)}
                   </span>
                 `).join('')}
               </div>`
        ) : ''}
      </div>
    `;
  }

  // 7D. Clean Starlight Redemption Store (`🎁 星光兑换`: Physical Company Gifts + Unique OASIS-XXXX-XXXX Claim Codes!)
  function buildStorePanelHtml(opts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return '<div class="econ-slate-box">👑 皇室星辉兑奖圣殿加载中…</div>';

    if (global.OASIS_MVP_MODE) {
      syncMvpRewardsCatalog(false);
    }

    const rawTab = String(opts.category || opts.tab || opts.subTab || runtime.storeCategoryFilter || 'all').trim().toLowerCase();
    const allowGacha = !global.OASIS_MVP_MODE;
    let activeCat = 'all';
    if (allowGacha && (rawTab === 'gacha' || rawTab === 'wish' || rawTab === 'draw')) activeCat = 'gacha';
    else if (rawTab === 'wallet' || rawTab === 'vouchers' || rawTab === 'codes') activeCat = 'vouchers';
    else if (rawTab === 'physical' || rawTab === 'goods' || rawTab === 'merch') activeCat = 'physical';
    else if (rawTab === 'tickets' || rawTab === 'ticket' || rawTab === 'scrolls') activeCat = 'tickets';
    else if (rawTab === 'outfits' || rawTab === 'outfit' || rawTab === 'fashion') activeCat = 'outfits';
    runtime.storeCategoryFilter = activeCat;

    const goods = getStoreGoods();
    const featured = getTodayFeaturedVoucher();
    const unlimitedPts = isUnlimitedStarlight();
    const pts = Math.max(0, Math.floor(st.points || 0));
    const ptsDisp = unlimitedPts ? '∞' : formatPointsNum(pts);
    const cd = getBoostCooldownLeftSec();
    const rate = ds.calcHourlyRate();
    const walletList = getVoucherWallet();
    const unusedCount = walletList.filter(v => !v.used).length;
    const ticketCount = typeof ds.getLegendaryPetTickets === 'function' ? ds.getLegendaryPetTickets() : 0;

    const topBarHtml = `
      <div class="econ-aaa-topbar" style="padding:10px 14px;border-radius:14px;background:linear-gradient(135deg,#0B132B 0%,#172554 60%,#1E1B4B 100%);border:2px solid #D4AF37;color:#FFFBEB">
        <div class="royal-cat-tabs" role="tablist" aria-label="皇室星辉兑奖圣殿四大臻品分类" style="border:none;background:transparent;padding:0">
          <button type="button"
                  class="royal-cat-tab ${activeCat === 'all' ? 'active' : ''}"
                  data-econ-action="store-category-tab"
                  data-category="all">
            🌟 全部臻品
          </button>
          <button type="button"
                  class="royal-cat-tab ${activeCat === 'physical' ? 'active' : ''}"
                  data-econ-action="store-category-tab"
                  data-category="physical">
            🎁 现实实物豪礼
          </button>
          <button type="button"
                  class="royal-cat-tab ${activeCat === 'tickets' ? 'active' : ''}"
                  data-econ-action="store-category-tab"
                  data-category="tickets">
            📜 传说宠物自制券
          </button>
          <button type="button"
                  class="royal-cat-tab ${activeCat === 'outfits' ? 'active' : ''}"
                  data-econ-action="store-category-tab"
                  data-category="outfits">
            👑 传说特效时装
          </button>
          <button type="button"
                  class="royal-cat-tab ${activeCat === 'vouchers' ? 'active' : ''}"
                  data-econ-action="store-category-tab"
                  data-category="vouchers">
            🎟️ 兑换码 (${walletList.length})
          </button>
        </div>
        <div style="display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span style="padding:4px 11px;border-radius:999px;background:#FEF3C7;border:1.5px solid #D97706;color:#78350F;font-size:12.5px;font-weight:800">
            ✨ 星光 ${esc(ptsDisp)} · 📜×${ticketCount}
          </span>
          <button type="button" class="royal-bag-jump-btn" data-econ-action="open-oasis-backpack">
            🎒 打开我的背包
          </button>
        </div>
      </div>
    `;

    let content = '';
    if (activeCat === 'gacha') {
      content = buildGachaTabHtml(st);
    } else if (activeCat !== 'vouchers') {
      const shownGoods = goods.filter(g => {
        const cat = resolveStoreGoodCategory(g);
        if (activeCat === 'all') return true;
        return cat === activeCat;
      });

      const inlineNoticeText = runtime.lastStoreNotice ? sanitizeVisibleBadgeText(runtime.lastStoreNotice) : '';
      const inlineToastHtml = inlineNoticeText ? `
        <div class="econ-inline-toast" data-store-notice="1" style="background:#FFFBEB;border:2px solid #D97706;color:#78350F">
          <span style="min-width:0;flex:1;font-weight:800">${esc(inlineNoticeText)}</span>
          <button type="button" class="econ-inline-toast-close" data-econ-action="dismiss-store-notice" title="关闭提示">✕</button>
        </div>
      ` : '';

      const ownedPotions = Math.max(0, Math.floor(Number(st.potions) || 0));
      const gridCardsHtml = shownGoods.map(g => {
        const cat = resolveStoreGoodCategory(g);
        const isPotion = g.id === 'g_potion' || g.grantType === 'potion';
        const isBoost = g.id === 'g_boost' || g.grantType === 'boost';
        const isInstantProp = isPotion || isBoost || g.grantType === 'instant_perk';
        const isFeatRow = !global.OASIS_MVP_MODE && g.id === featured.id;
        const effCost = isFeatRow ? featured.finalCost : g.cost;
        const fullGoodName = sanitizeVisibleBadgeText(humanize(g.name));
        const isOutfitOwned = Boolean(cat === 'outfits' && g.outfitId && typeof ds.isOutfitUnlocked === 'function' && ds.isOutfitUnlocked(g.outfitId));
        const isEquippedNow = Boolean(isOutfitOwned && st.wardrobe && st.wardrobe.equippedOutfitId === g.outfitId);

        let rarityPill = '';
        if (cat === 'tickets') {
          const ownedTkPill = ticketCount > 0
            ? `<span class="royal-good-pill pill-blue">持有 ×${ticketCount}</span>`
            : '';
          rarityPill = `<span class="royal-good-pills"><span class="royal-good-pill pill-gold">📜 SSR 保底契约</span>${ownedTkPill}</span>`;
        } else if (cat === 'outfits') {
          const ownedOutfitPill = isOutfitOwned
            ? `<span class="royal-good-pill pill-emerald">✓ 已典藏</span>`
            : '';
          rarityPill = `<span class="royal-good-pills"><span class="royal-good-pill pill-purple">👑 5★ 全图流光神装</span>${ownedOutfitPill}</span>`;
        } else if (isInstantProp) {
          const instantLabel = sanitizeVisibleBadgeText(g.tierBadge || g.badge || '即时生效');
          const ownedPropPill = isPotion && ownedPotions > 0
            ? `<span class="royal-good-pill pill-blue">持有 ×${ownedPotions}</span>`
            : '';
          rarityPill = `<span class="royal-good-pills"><span class="royal-good-pill pill-emerald">⚡ ${esc(instantLabel)}</span>${ownedPropPill}</span>`;
        } else {
          const rawBadge = sanitizeVisibleBadgeText(g.tierBadge || g.badge || '实物兑换券');
          const tagCls = String(g.tierTagCls || '').toLowerCase();
          let pillTone = 'pill-emerald';
          if (tagCls === 'violet' || g.tier === 'annual' || effCost >= 9000) pillTone = 'pill-purple';
          else if (tagCls === 'amber' || g.tier === 'half_year' || effCost >= 5000) pillTone = 'pill-gold';
          else if (tagCls === 'blue' || g.tier === 'monthly' || effCost >= 2000) pillTone = 'pill-blue';
          const stockPill = g.stock !== undefined
            ? `<span class="royal-good-pill pill-gold">余 ${g.stock} 件</span>`
            : '';
          rarityPill = `<span class="royal-good-pills"><span class="royal-good-pill ${pillTone}">🎁 ${esc(rawBadge)}</span>${stockPill}</span>`;
        }

        let btnHtml = '';
        if (runtime.redeemPendingId === g.id) {
          btnHtml = `<button type="button" class="econ-btn-muted" disabled>⏳ 兑换中…</button>`;
        } else if (isOutfitOwned) {
          btnHtml = `
            <button type="button"
                    class="${isEquippedNow ? 'econ-chip-btn active' : 'royal-bag-jump-btn'}"
                    style="padding:5px 12px;font-size:12px"
                    data-econ-action="equip-palace-outfit"
                    data-outfit-id="${esc(g.outfitId)}">
              ${isEquippedNow ? '✓ 已穿戴神装' : '✨ 立即穿戴'}
            </button>
          `;
        } else if (g.stock !== undefined && g.stock <= 0) {
          btnHtml = `<button type="button" class="econ-btn-muted" disabled>已兑完</button>`;
        } else if (isBoost && (cd > 0 || rate <= 0)) {
          btnHtml = `<button type="button" class="econ-btn-muted" disabled>${cd > 0 ? `冷却 ${cd}s` : '需先盖工坊'}</button>`;
        } else if (unlimitedPts || pts >= effCost) {
          btnHtml = `
            <button type="button"
                    class="econ-btn-redeem"
                    style="background:#FEF3C7;color:#78350F;border:2px solid #D97706;font-weight:900;box-shadow:0 2px 0 #92400E"
                    data-econ-action="store-redeem"
                    data-good-id="${esc(g.id)}">
              👑 立即兑换
            </button>
          `;
        } else {
          btnHtml = `
            <button type="button"
                    class="econ-btn-muted"
                    data-econ-action="store-redeem"
                    data-good-id="${esc(g.id)}"
                    title="还差 ✨${formatPointsNum(effCost - pts)}">
              差 ✨${formatPointsNum(effCost - pts)}
            </button>
          `;
        }

        return `
          <div class="royal-good-card cat-${esc(cat)}" data-good-card="${esc(g.id)}" data-good-category="${esc(cat)}">
            <div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px">
                <span style="font-size:26px;line-height:1">${esc(g.icon)}</span>
                ${rarityPill}
              </div>
              <div style="font-size:14px;font-weight:900;color:#0F172A;line-height:1.35">${esc(fullGoodName)}</div>
              <div style="font-size:11.5px;color:#334155;margin-top:5px;line-height:1.45">${esc(g.desc || '线下凭 OASIS 唯一匿名兑换码找行政/BP 领奖，全程不问姓名工号')}</div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:8px;border-top:1.5px dashed rgba(15,23,42,0.16)">
              <span style="font-size:15px;font-weight:900;color:#92400E">
                ✨ ${isOutfitOwned ? '已典藏' : formatPointsNum(effCost)}
              </span>
              ${btnHtml}
            </div>
          </div>
        `;
      }).join('');

      content = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:9px 13px;border-radius:12px;background:#FEF3C7;border:2px solid #D4AF37;font-size:12px;font-weight:800;color:#78350F">
          <span>👑 <b>皇室星辉臻品承诺：</b>现实礼品发放唯一匿名码（<code>OASIS-XXXX-XXXX</code>）免实名领奖；传说自制券与 5★ 神装兑换即刻入背包！</span>
        </div>
        ${inlineToastHtml}
        <div class="royal-store-grid">
          ${gridCardsHtml}
        </div>
      `;
    } else {
      const vFilter = runtime.voucherFilter || 'all';
      const usedCount = walletList.filter(v => v.used).length;
      const shownVouchers = walletList.filter(v => {
        if (vFilter === 'unused') return !v.used;
        if (vFilter === 'used') return Boolean(v.used);
        return true;
      });
      content = `
        <div style="padding:10px 13px;border-radius:13px;border:2.5px solid #166534;background:#DCFCE7;color:#14532D;font-size:12.5px;font-weight:800;line-height:1.5">
          🔒 <b>免实名领奖说明</b>：线下凭下方唯一兑换码（<code>OASIS-XXXX-XXXX</code>）找行政/BP 领奖，全程不问姓名工号！
        </div>
        <div class="econ-subrow">
          <div class="econ-filter-group">
            <button type="button" class="econ-filter-pill ${vFilter === 'all' ? 'active' : ''}" data-econ-action="voucher-filter" data-vfilter="all">全部 (${walletList.length})</button>
            <button type="button" class="econ-filter-pill ${vFilter === 'unused' ? 'active' : ''}" data-econ-action="voucher-filter" data-vfilter="unused">待领取 (${unusedCount})</button>
            <button type="button" class="econ-filter-pill ${vFilter === 'used' ? 'active' : ''}" data-econ-action="voucher-filter" data-vfilter="used">已领取 (${usedCount})</button>
          </div>
          <button type="button" class="royal-bag-jump-btn" data-econ-action="open-oasis-backpack">🎒 在背包查看全部凭证</button>
        </div>
        ${walletList.length === 0
          ? `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 16px;border-radius:14px;background:#FFF8EA;border:2.5px solid #1E1B18">
               <span style="font-size:13px;color:#574B3F;font-weight:700">暂未兑换实物好礼，挑一件心仪周边即可生成唯一兑换码（OASIS-XXXX-XXXX）！</span>
               <button type="button" class="econ-btn-redeem" data-econ-action="store-category-tab" data-category="physical">🎁 去挑实物豪礼</button>
             </div>`
          : (shownVouchers.length === 0
              ? `<div style="padding:14px 16px;border-radius:14px;background:#FFF8EA;border:2px solid #1E1B18"><span style="font-size:13px;color:#574B3F;font-weight:700">当前筛选下暂无兑换码。</span></div>`
              : `<div class="order-list" style="max-height:290px;overflow-y:auto;padding-right:2px;gap:8px">
                   ${shownVouchers.map(v => {
                     const vid = v.id || v.code;
                     const isUsed = Boolean(v.used);
                     const safeVName = shortStoreTitle(v);
                     return `
                       <div class="econ-voucher-card ${isUsed ? 'used' : ''}" data-voucher-card="${esc(vid)}">
                         <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0">
                           <span style="font-size:20px;line-height:1">${esc(v.icon || '🎁')}</span>
                           <b style="font-size:13.5px;color:#1E1B18">${esc(safeVName)}</b>
                           <code class="econ-voucher-code">${esc(v.code)}</code>
                           <span style="font-size:11.5px;font-weight:800;color:${isUsed ? '#574B3F' : '#166534'}">${isUsed ? '✓ 已领奖' : '待凭码领奖'}</span>
                         </div>
                         <div style="display:inline-flex;gap:6px;align-items:center;flex-shrink:0">
                           <button type="button" class="econ-btn-redeem" style="padding:4px 11px;font-size:11.5px" data-econ-action="copy-voucher" data-code="${esc(v.code)}">📋 复制兑换码</button>
                           <button type="button" class="econ-chip-btn" data-econ-action="toggle-voucher-used" data-voucher-id="${esc(vid)}">
                             ${isUsed ? '改回待用' : '标记已领'}
                           </button>
                         </div>
                       </div>
                     `;
                   }).join('')}
                 </div>`
            )
        }
      `;
    }

    return `
      <div class="econ-slot-wrap">
        ${topBarHtml}
        ${content}
      </div>
    `;
  }

  function closeGachaStoreModal() {
    if (typeof document === 'undefined') return;
    const prev = document.getElementById('oasis-palace-store-modal');
    if (prev) prev.remove();
  }

  function refreshRoyalPalaceModalIfOpen() {
    if (typeof document === 'undefined') return;
    const mount = document.getElementById('oasis-palace-store-slot');
    if (mount) {
      renderStorePanel(mount, { category: runtime.storeCategoryFilter || 'all' });
    }
  }

  function openGachaStoreModal(opts = {}) {
    if (typeof document === 'undefined' || !document.body) return false;
    ensureCozyEconomyStyles();
    if (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) {
      try { global.OasisDialogue.close('open_royal_palace_modal'); } catch (_) {}
    }
    closeGachaStoreModal();

    const initCat = String(opts.category || opts.tab || 'all').trim().toLowerCase();
    runtime.storeCategoryFilter = initCat;

    const wrap = document.createElement('div');
    wrap.id = 'oasis-palace-store-modal';
    wrap.className = 'oasis-royal-palace-backdrop';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', '皇室星辉兑奖圣殿');
    wrap.innerHTML = `
      <div class="oasis-royal-palace-modal" onclick="event.stopPropagation()">
        <div class="oasis-royal-palace-header">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span style="font-size:24px">👑</span>
              <span style="font-size:19px;font-weight:900;color:#FFFBEB;letter-spacing:0.03em">皇室星辉兑奖圣殿 · Royal Starlight Treasury</span>
              <span style="font-size:11px;font-weight:800;padding:2.5px 9px;border-radius:999px;background:#FEF3C7;border:1.5px solid #D97706;color:#78350F">尊享典藏大厅</span>
            </div>
            <div style="font-size:12px;color:#CBD5E1;margin-top:3px">星光可直兑现实实物大奖（唯一匿名码领奖）、📜 100% 保底 SR/SSR 传说宠物自制券与 👑 5★ 全图特效神装</div>
          </div>
          <div style="display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap">
            <button type="button" class="royal-bag-jump-btn" id="oasis-palace-open-backpack-btn">🎒 打开我的背包</button>
            <button type="button" class="econ-chip-btn" id="oasis-palace-store-close" style="background:rgba(255,255,255,0.12);color:#FFFBEB;border:1.5px solid #D4AF37;font-weight:900;padding:6px 14px">关闭 Esc ✕</button>
          </div>
        </div>
        <div class="oasis-royal-palace-body" id="oasis-palace-store-slot"></div>
      </div>
    `;
    wrap.addEventListener('pointerdown', e => e.stopPropagation());
    wrap.addEventListener('click', e => {
      if (e.target === wrap) closeGachaStoreModal();
    });
    document.body.appendChild(wrap);
    document.getElementById('oasis-palace-open-backpack-btn')?.addEventListener('click', () => {
      closeGachaStoreModal();
      if (global.OasisBackpackUI && typeof global.OasisBackpackUI.openBackpack === 'function') {
        global.OasisBackpackUI.openBackpack();
      }
    });
    document.getElementById('oasis-palace-store-close')?.addEventListener('click', closeGachaStoreModal);
    const slot = document.getElementById('oasis-palace-store-slot');
    if (slot) {
      renderStorePanel(slot, { category: initCat, tab: initCat });
    }
    playSfx('dialogue_open');
    return true;
  }

  // 7E. v30.0 Clean 3-Tab Progressive Neighbor Department Farm Showcase (`neighbor` Archipelago)
  function buildNeighborPanelHtml(neighborIdOrOpts) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return '<div class="sec-card">11部门 Skill 基地展台加载中…</div>';

    const opts = typeof neighborIdOrOpts === 'string'
      ? { neighborId: neighborIdOrOpts }
      : (neighborIdOrOpts || {});

    // Determine active department purely (zero state mutation inside render!)
    const explicitDeptKey = opts.deptId
      || (opts.neighborId && String(opts.neighborId).startsWith('dept_') ? opts.neighborId : null);

    let activeDept = null;
    if (explicitDeptKey) {
      activeDept = getNeighborDeptById(explicitDeptKey);
    } else if (st.activeNeighborDeptId) {
      activeDept = getNeighborDeptById(st.activeNeighborDeptId);
    } else if (opts.neighborId) {
      activeDept = getNeighborDeptById(opts.neighborId);
    }
    if (!activeDept) {
      activeDept = getActiveNeighborDept();
    }

    const rawTab = String(opts.tab || 'garden').trim().toLowerCase();
    let tab = 'garden';
    if (rawTab === 'switch' || rawTab === 'board' || rawTab === 'depts' || rawTab === 'teleport') {
      tab = 'switch';
    } else if (rawTab === 'notes' || rawTab === 'blessing' || rawTab === 'blessings') {
      tab = 'notes';
    } else if (rawTab === 'playbooks' || rawTab === 'distiller' || rawTab === 'prompts' || rawTab === 'secrets') {
      tab = 'playbooks';
    }

    const matMeta = getItemMeta(activeDept.stealableMat) || FALLBACK_ITEMS.leaf;
    const deptPlaybooks = getNeighborPlaybooks(activeDept.id);
    const allPlaybooks = getAllNeighborPlaybooks();
    const copiedTotalCount = allPlaybooks.filter(p => p.copied).length;
    const copiedDeptCount = deptPlaybooks.filter(p => p.copied).length;
    const honorStatus = getDeptHonorStatus(activeDept.id);
    const allHonors = getAllDeptHonorStatuses();
    const readyHonorList = allHonors.filter(h => h.canClaim);
    const honoredCount = allHonors.filter(h => h.claimed).length;
    const deptBlessings = getDeptBlessingPlaques(activeDept.id);
    const blessingBonusReady = canClaimDailyGardenBlessing();
    const selPbIdxRaw = Number(runtime.selectedPlaybookByDept[activeDept.id] || 0);
    const selPbIdx = Math.max(0, Math.min(Math.max(0, deptPlaybooks.length - 1), selPbIdxRaw));
    const selPb = deptPlaybooks[selPbIdx] || deptPlaybooks[0] || {
      id: `pb_${activeDept.id}_1`,
      index: 0,
      tag: '💡 镇台秘籍',
      title: activeDept.topPrompt,
      body: activeDept.topPromptBody || activeDept.topPromptText || activeDept.topPrompt,
      copied: runtime.copiedNeighborPrompts.has(activeDept.id),
    };
    const coopBasket = getDeptCoopBasketStatus();
    const fruitDoneHere = runtime.coopBasket.actionKeys.has(`${activeDept.id}:fruit`);
    const contributedFlags = NEIGHBOR_DEPTS
      .filter(d => coopBasket.contributedDepts.includes(d.id))
      .map(d => d.flag)
      .join(' ') || activeDept.flag;

    const passport = getGardenPassportProgress();
    const pilotDepts = NEIGHBOR_DEPTS.filter(d => d.group === 'pilot' || d.id === 'dept_agent');
    const o3Depts = NEIGHBOR_DEPTS.filter(d => d.group === 'o3' && d.id !== 'dept_agent');
    const overseasDepts = NEIGHBOR_DEPTS.filter(d => d.group === 'overseas');

    // 1. Slim Single-Row Header + Compact Top Dropdown Quick Switcher (Zero 4-row stacked pill wall!)
    const topHeaderHtml = `
      <div class="econ-nb-top"
           data-passport-bar="1"
           data-active-dept="${esc(activeDept.id)}"
           data-stamped-count="${passport.stampedCount}"
           data-passport-claimed="${passport.claimed ? '1' : '0'}">
        <div style="display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0">
          <b style="font-size:13.5px;color:#fef3c7;white-space:nowrap">${activeDept.flag} ${esc(activeDept.deptName)}</b>
          <select class="econ-nb-dept-select" data-econ-field="neighbor-dept-select" aria-label="快速切换部门展台">
            <optgroup label="🌟 试点主场">
              ${pilotDepts.map(d => `<option value="${esc(d.id)}" ${d.id === activeDept.id ? 'selected' : ''}>${d.flag} ${esc(d.deptName)}${passport.visitedMap && passport.visitedMap[d.id] ? ' ✓' : ''}</option>`).join('')}
            </optgroup>
            <optgroup label="🏢 O-3 兄弟部门">
              ${o3Depts.map(d => `<option value="${esc(d.id)}" ${d.id === activeDept.id ? 'selected' : ''}>${d.flag} ${esc(d.deptName)}${passport.visitedMap && passport.visitedMap[d.id] ? ' ✓' : ''}</option>`).join('')}
            </optgroup>
            <optgroup label="🌏 海外展台">
              ${overseasDepts.map(d => `<option value="${esc(d.id)}" ${d.id === activeDept.id ? 'selected' : ''}>${d.flag} ${esc(d.deptName)}${passport.visitedMap && passport.visitedMap[d.id] ? ' ✓' : ''}</option>`).join('')}
            </optgroup>
          </select>
        </div>
        <div style="display:inline-flex;align-items:center;gap:7px;flex-wrap:wrap">
          ${renderModalStarlightBadgeHtml(st)}
          <span class="tag green">活力 ${activeDept.health}</span>
          <button type="button" class="econ-chip-btn" data-econ-action="jump-home-garden">🏡 回本部门 Skill 基地</button>
        </div>
      </div>
    `;

    // 2. Clean 3-Tab Progressive Navigation Bar
    const tabBarHtml = `
      <div class="econ-aaa-topbar">
        <div class="econ-seg-tabs" role="tablist" aria-label="兄弟部门 Skill 基地分栏">
          <button type="button" class="econ-seg-tab ${tab === 'garden' || tab === 'playbooks' ? 'active' : ''}" data-econ-action="neighbor-tab" data-tab="garden">
            🌾 本组展台与作品
          </button>
          <button type="button" class="econ-seg-tab ${tab === 'switch' ? 'active' : ''}" data-econ-action="neighbor-tab" data-tab="switch">
            🗺️ 切换部门（11 部门 + 海外）
          </button>
          <button type="button" class="econ-seg-tab ${tab === 'notes' ? 'active' : ''}" data-econ-action="neighbor-tab" data-tab="notes">
            💌 串门加油牌 (${activeDept.allNotes.length})${blessingBonusReady || passport.canClaim ? ' 🎁' : ''}
          </button>
        </div>
        <span style="font-size:11.5px;color:#94a3b8">🛂 集章 ${passport.stampedCount}/6 · 全天开放免费下载</span>
      </div>
    `;

    let bodyHtml = '';

    if (tab === 'garden') {
      const farmPlots16 = getNeighborFarm16Plots(activeDept.id);
      const plantedPlots = farmPlots16.filter(p => p.isPlanted && p.cropWork);
      const focusedPlotIdx = Number.isInteger(Number(opts.plotIdx)) ? Number(opts.plotIdx) : -1;
      const focusedPlot = focusedPlotIdx >= 0 ? farmPlots16[focusedPlotIdx] : null;
      const raidPet = getActiveCustomAiPet();
      const rawGuardInfo = global.OasisModules?.PetGardenAI?.getNeighborGuardState?.(activeDept.id, Date.now());
      const guardMode = typeof rawGuardInfo === 'string'
        ? rawGuardInfo
        : String(rawGuardInfo?.state || rawGuardInfo?.mode || 'alert');
      const guardBadgeLabel = guardMode === 'sleeping'
        ? '💤 守园灵宠打盹呼呼大睡（现在偷菜可静步潜行免战成功！）'
        : guardMode === 'roaming_away'
          ? '🍙 守园灵宠溜达喝水中（远角田块可静步潜行！）'
          : '🛡️ 守园灵宠警戒巡逻中（偷菜将触发灵宠护园遭遇战！）';
      const guardBadgeBg = guardMode === 'sleeping'
        ? 'rgba(56,189,248,0.18)'
        : guardMode === 'roaming_away'
          ? 'rgba(52,211,153,0.18)'
          : 'rgba(248,113,113,0.18)';
      const guardBadgeBorder = guardMode === 'sleeping'
        ? 'rgba(125,211,252,0.55)'
        : guardMode === 'roaming_away'
          ? 'rgba(110,231,183,0.55)'
          : 'rgba(252,165,165,0.55)';

      // 1 Featured Highlight Card
      const featuredCardHtml = `
        <div class="econ-slate-box" style="border-color:rgba(251,191,36,0.45);padding:14px 16px;gap:10px">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
            <div style="min-width:0;flex:1">
              <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
                <span class="econ-star-badge">⭐ 本组招牌作品</span>
                <b style="font-size:14px;color:#fef3c7">《${esc(activeDept.topPrompt)}》</b>
                ${activeDept.id !== resolveMyHomeDeptIdSafe() ? `<span style="font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;background:${guardBadgeBg};border:1px solid ${guardBadgeBorder};color:#f8fafc">${esc(guardBadgeLabel)}</span>` : ''}
              </div>
              <div style="font-size:12px;color:#cbd5e1;margin-top:5px;line-height:1.5">
                ${activeDept.stolen
                  ? `✅ 今日串门采风星光已领！本组全部作品包可无限次免费下载复用。`
                  : `✨ 串门采风可领今日好礼：<b>+10✨ 星光 + ${matMeta.icon}${esc(matMeta.name)}×${activeDept.stealMatQty}</b>${raidPet ? `（随行灵宠 ${esc(raidPet.emoji || '🐾')}${esc(raidPet.name)} [${esc(raidPet.rarity || 'C')}·Lv.${raidPet.level || 1}] 出战，战败将掉落 -8✨）` : '（未携带灵宠默认以 C级 Lv.1 出战，战败将掉落 -8✨）'}。`
                }
              </div>
            </div>
            <div style="display:inline-flex;gap:7px;flex-wrap:wrap;align-items:center">
              <button type="button"
                      class="${activeDept.stolen ? 'econ-chip-btn active' : 'econ-cta-gold'}"
                      data-econ-action="neighbor-steal"
                      data-nid="${esc(activeDept.id)}"
                      data-download-zip="1">
                ${activeDept.stolen ? '⬇️ 下载招牌包 (.zip)' : `✨ 采风领星光 & 下载 (+10✨)`}
              </button>
              <button type="button"
                      class="econ-chip-btn"
                      data-econ-action="neighbor-tab"
                      data-tab="playbooks">
                📚 3套镇台秘籍 (${copiedDeptCount}/3)
              </button>
            </div>
          </div>
          ${honorStatus.canClaim ? `
            <div class="econ-honor-strip" data-honor-ready="${esc(activeDept.id)}">
              <span style="font-size:11.5px;font-weight:800;color:#fef9c3">🦢 本组 3 套秘籍已收齐，快领荣誉谢礼！</span>
              <button class="btn xs econ-honor-btn" data-econ-action="neighbor-claim-honor" data-dept-id="${esc(activeDept.id)}">
                🎖️ 领谢礼 (+25✨ + ${honorStatus.rewardMatIcon}×1)
              </button>
            </div>
          ` : ''}
        </div>
      `;

      // Clean 2-Column Grid of Department's Plots with 1-Click .zip Download
      const plotsGridHtml = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <b style="font-size:12.5px;color:#a7f3d0">🌱 【${esc(activeDept.gardenName)}】田地作品展台（已种 ${plantedPlots.length}/16 块）</b>
          <span style="font-size:11.5px;color:#94a3b8">点任意作品一键下载 .zip 到本地电脑</span>
        </div>
        <div class="econ-shelf-grid-v30" style="max-height:225px">
          ${plantedPlots.map(pl => {
            const cw = pl.cropWork;
            const isFoc = focusedPlot && focusedPlot.idx === pl.idx;
            return `
              <div class="econ-work-card-v30" style="padding:10px 12px;gap:6px;${isFoc ? 'border-color:#fbbf24;background:#242117' : ''}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                  <span style="font-size:11px;font-weight:800;color:#fde68a">${esc(pl.plotCode)}</span>
                  <span style="font-size:11px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(cw.author)}</span>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <b style="font-size:12.5px;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${esc(cw.title)}">
                    ${esc(cw.cropEmoji || '📦')} ${esc(cw.title)}
                  </b>
                  <button type="button"
                          class="econ-btn-redeem"
                          style="padding:3.5px 10px;font-size:11px;flex-shrink:0"
                          data-econ-action="neighbor-download-crop"
                          data-dept-id="${esc(activeDept.id)}"
                          data-plot-idx="${pl.idx}">
                    ⬇️ .zip
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;

      bodyHtml = `${featuredCardHtml}${plotsGridHtml}`;
    } else if (tab === 'switch') {
      const renderDeptCard = d => {
        const isCur = d.id === activeDept.id;
        const visited = Boolean(passport.visitedMap && passport.visitedMap[d.id]);
        return `
          <button type="button"
                  class="econ-nb-dept-card ${isCur ? 'active' : ''}"
                  data-econ-action="neighbor-teleport-dept"
                  data-dept-id="${esc(d.id)}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
              <b style="font-size:12px;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${d.flag} ${esc(d.deptName)}</b>
              <span style="font-size:10.5px;color:${isCur ? '#fde047' : (visited ? '#6ee7b7' : '#94a3b8')};font-weight:800">
                ${isCur ? '📍 当前' : (visited ? '✓ 已访' : '传送 →')}
              </span>
            </div>
            <div style="font-size:11px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
              ${esc(d.gardenName)} · 活力 ${d.health}
            </div>
          </button>
        `;
      };

      const passportStripHtml = `
        <div class="econ-inline-toast" style="border-color:rgba(52,211,153,0.42);background:#102521">
          <span style="font-size:12px;color:#ecfdf5">
            🛂 <b>跨部门串门集章护照</b>：已打卡 <b>${passport.stampedCount}/${NEIGHBOR_DEPTS.length}</b> 个部门（满 6 章可领外交官礼盒 +40✨ + 💎×1）
          </span>
          ${passport.claimed
            ? '<span class="tag green" data-passport-status="claimed">✓ 礼盒已领</span>'
            : (passport.canClaim
                ? '<button type="button" class="econ-cta-gold" style="padding:4px 12px;font-size:11.5px" data-econ-action="passport-claim-reward">🎁 领取外交官礼盒</button>'
                : `<span class="tag amber" data-passport-status="collecting">还差 ${Math.max(0, 6 - passport.stampedCount)} 章</span>`)}
        </div>
      `;

      bodyHtml = `
        ${passportStripHtml}
        <div style="display:flex;flex-direction:column;gap:10px;max-height:270px;overflow-y:auto;padding-right:3px">
          <div>
            <div style="font-size:11.5px;font-weight:800;color:#7dd3fc;margin-bottom:6px">🌟 试点主场</div>
            <div class="econ-nb-dept-grid">${pilotDepts.map(renderDeptCard).join('')}</div>
          </div>
          <div>
            <div style="font-size:11.5px;font-weight:800;color:#fde68a;margin-bottom:6px">🏢 O-3 兄弟部门（10 部门）</div>
            <div class="econ-nb-dept-grid">${o3Depts.map(renderDeptCard).join('')}</div>
          </div>
          <div>
            <div style="font-size:11.5px;font-weight:800;color:#6ee7b7;margin-bottom:6px">🌏 海外大区展台</div>
            <div class="econ-nb-dept-grid">${overseasDepts.map(renderDeptCard).join('')}</div>
          </div>
        </div>
      `;
    } else if (tab === 'playbooks') {
      const pbFilter = runtime.playbookFilter === 'dept' ? 'dept' : 'all';
      const shownPlaybooks = pbFilter === 'dept' ? deptPlaybooks : allPlaybooks;
      bodyHtml = `
        <div class="econ-slate-box" style="padding:12px 14px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <b style="font-size:12.5px;color:#ede9fe">📚 实战秘籍库（已收藏 ${copiedTotalCount}/${allPlaybooks.length} 套）</b>
            <div style="display:inline-flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="econ-filter-pill ${pbFilter === 'dept' ? 'active' : ''}" data-econ-action="neighbor-playbook-filter" data-pb-filter="dept">本组 (3套)</button>
              <button type="button" class="econ-filter-pill ${pbFilter === 'all' ? 'active' : ''}" data-econ-action="neighbor-playbook-filter" data-pb-filter="all">全部部门 (${allPlaybooks.length}套)</button>
              <button type="button" class="econ-chip-btn" data-econ-action="neighbor-tab" data-tab="garden">← 回作品展台</button>
            </div>
          </div>
          ${readyHonorList.length > 0 ? `
            <div class="econ-honor-strip">
              <span style="font-size:11.5px;font-weight:800;color:#fef9c3">🦢 集满 3 套可领荣誉谢礼：</span>
              <div style="display:inline-flex;gap:5px;flex-wrap:wrap">
                ${readyHonorList.map(h => `
                  <button class="btn xs econ-honor-btn" data-econ-action="neighbor-claim-honor" data-dept-id="${esc(h.deptId)}">🎖️ ${esc(h.deptName)} (+25✨)</button>
                `).join('')}
              </div>
            </div>
          ` : ''}
          <div class="order-list" style="max-height:220px;overflow-y:auto;padding-right:3px;gap:7px">
            ${shownPlaybooks.map(pb => `
              <div class="econ-playbook-card" data-playbook-card="${esc(pb.id)}" style="${pb.copied ? 'border-color:rgba(52,211,153,0.42);background:rgba(16,185,129,0.08)' : ''}">
                <div style="flex:1;min-width:200px">
                  <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap">
                    <span class="tag amber">${pb.flag} ${esc(pb.deptName)}</span>
                    <b style="font-size:12px;color:#f8fafc">《${esc(pb.title)}》</b>
                  </div>
                  <div style="font-size:11px;color:#cbd5e1;margin-top:3px;line-height:1.45">${esc(pb.body)}</div>
                </div>
                <button class="btn xs ${pb.copied ? '' : 'blue'}" data-econ-action="neighbor-copy-playbook" data-playbook-id="${esc(pb.id)}">
                  ${pb.copied ? '⭐ 已收藏·再复制' : '⭐ 收藏复用 (+15✨)'}
                </button>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    } else {
      // Tab 3: `💌 串门加油牌` (Diplomat Gift + Co-op Fruit Basket + Visitor Messages)
      bodyHtml = `
        <div class="econ-coop-basket-bar" style="padding:9px 12px" data-coop-progress="${coopBasket.progress}" data-coop-claimed="${coopBasket.claimed ? '1' : '0'}">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span style="font-size:12px;font-weight:800;color:#fef3c7">🌈 跨部互助果篮</span>
            <div class="econ-coop-progress-track">
              <div class="econ-coop-progress-fill" style="width:${coopBasket.progress}%"></div>
            </div>
            <span class="tag ${coopBasket.progress >= 100 ? 'green' : 'amber'}">${coopBasket.progress}% · ${esc(contributedFlags)}</span>
          </div>
          <div style="display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap">
            ${passport.canClaim && !passport.claimed
              ? '<button type="button" class="btn xs amber" data-econ-action="passport-claim-reward">🎁 领外交官礼盒 (+40✨)</button>'
              : ''}
            ${coopBasket.claimed
              ? '<span class="tag green">✓ 互助果篮已领</span>'
              : (coopBasket.readyToClaim
                  ? '<button class="btn xs amber" data-econ-action="coop-claim-reward">🎉 满100%领下午茶礼 (+45✨)</button>'
                  : `<button class="btn xs ${fruitDoneHere ? '' : 'emerald'}" data-econ-action="coop-add-fruit" data-dept-id="${esc(activeDept.id)}" ${fruitDoneHere ? 'disabled' : ''}>
                       ${fruitDoneHere ? '✓ 本组已添果' : '🍊 帮本组添果 (+25%)'}
                     </button>`)}
          </div>
        </div>

        <div class="econ-slate-box" style="padding:12px 14px;border-color:${activeDept.borderCol}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
            <b style="font-size:12.5px;color:#fef3c7">💌 给【${activeDept.flag} ${esc(activeDept.deptName)}】贴张串门加油卡</b>
            <span class="tag ${blessingBonusReady ? 'amber' : 'green'}">
              ${blessingBonusReady ? '🎁 每日首贴 +10✨' : '✓ 今日加油卡奖励已领'}
            </span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${deptBlessings.map((bp, idx) => `
              <button type="button"
                      class="econ-blessing-pill"
                      data-econ-action="neighbor-hang-blessing"
                      data-dept-id="${esc(activeDept.id)}"
                      data-blessing-id="${esc(bp.id)}"
                      data-blessing-idx="${idx}">
                ${esc(bp.label)}${blessingBonusReady ? ' (+10✨)' : ''}
              </button>
            `).join('')}
          </div>
          <div style="display:flex;gap:7px">
            <input class="inp"
                   data-econ-field="neighbor-note-inp"
                   value="${esc(runtime.neighborNoteDraft)}"
                   placeholder="或者手写一句给【${esc(activeDept.deptName)}】小伙伴的问候…"
                   style="flex:1;border-radius:10px;padding:7px 11px;font-size:12px">
            <button class="btn sm emerald" data-econ-action="neighbor-post-note" data-dept-id="${esc(activeDept.id)}">📌 贴上木牌</button>
          </div>
          <div class="order-list" style="max-height:130px;overflow-y:auto;padding-right:3px;gap:6px">
            ${activeDept.allNotes.slice(0, 6).map(line => `
              <div class="order-row" style="padding:7px 11px;background:#111a2b">
                <span style="font-size:12px;color:#f1f5f9">🌿 ${esc(line)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    return `
      <div class="econ-slot-wrap">
        ${topHeaderHtml}
        ${tabBarHtml}
        ${bodyHtml}
        ${runtime.lastNeighborNotice ? `<div style="font-size:11.5px;color:#fde68a;margin-top:2px">${esc(runtime.lastNeighborNotice)}</div>` : ''}
      </div>
    `;
  }

  // 7F. World Tree Material Harvest Micro-Widget (`sanctuary`)
  function buildTreeHarvestHtml() {
    const st = getState();
    if (!st) return '';
    const isPetrified = st.treeMode === 'petrified';
    return `
      <div class="sec-card" style="padding:9px 12px;border-radius:16px;border-color:${isPetrified ? 'rgba(244,63,94,0.5)' : 'rgba(16,185,129,0.35)'}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div>
            <b style="font-size:12px">${isPetrified ? '❄️ 哎呀，咱组大树冻住停产啦！' : '🌳 树下掉的新鲜材料'}</b>
            <div style="font-size:10.5px;color:var(--muted)">
              ${isPetrified
                ? '组里太久没人说话大树结冰啦！快去浇口水或倒瓶【🔮悄悄话药水】暖暖它！'
                : '捡起木头、叶子和露水，去东门基地盖房攒星光，或找跨部门游走商人·老墨跟全司同事互换好东西！'}
            </div>
          </div>
          <button class="btn sm ${isPetrified ? 'rose' : (st.treeMatClaimable ? 'primary' : '')}"
                  data-econ-action="claim-tree-mats"
                  ${!isPetrified && !st.treeMatClaimable ? 'disabled' : ''}>
            ${isPetrified ? '❄️ 看看为啥停产' : (st.treeMatClaimable ? '🧺 捡起树下材料' : '⏳ 正在长新芽…')}
          </button>
        </div>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // 8. DELEGATED EVENT BINDING & CONTAINER MOUNT ENGINE
  // --------------------------------------------------------------------------
  function bindDelegatedEvents(containerEl) {
    if (!containerEl || containerEl.__dioramaEconBound) return;
    containerEl.__dioramaEconBound = true;

    containerEl.addEventListener('click', ev => {
      if (!isOwnedActiveContainer(containerEl)) {
        mountedContainers.delete(containerEl);
        return;
      }
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-econ-action]') : null;
      if (!btn || !containerEl.contains(btn) || btn.disabled) return;
      ev.stopPropagation();

      const act = btn.getAttribute('data-econ-action');
      const meta = mountedContainers.get(containerEl) || { kind: 'pad', opts: {} };

      if (act === 'open-pet-dashboard') {
        if (global.OasisBackpackUI && typeof global.OasisBackpackUI.openPetHub === 'function') {
          if (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) {
            try { global.OasisDialogue.close('open_pet_hub'); } catch (_) {}
          }
          global.OasisBackpackUI.openPetHub('dashboard');
          return;
        }
        const petAI = global.OasisModules && global.OasisModules.PetGardenAI;
        if (petAI && typeof petAI.openPetDashboard === 'function') {
          petAI.openPetDashboard();
        }
        return;
      }

      if (act === 'add-npc-friend') {
        addNpcFriendFrictionless(btn.getAttribute('data-colleague-id') || btn.getAttribute('data-friend-id') || '');
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'select-pad') {
        const idx = Number(btn.getAttribute('data-pad-idx') || 0);
        const st = getState();
        if (st) st.selectedPad = idx;
        meta.opts = Object.assign({}, meta.opts, { padIdx: idx, subView: 'pad' });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'switch-pad-subview') {
        const subView = btn.getAttribute('data-subview') || 'pad';
        const padIdxAttr = btn.getAttribute('data-pad-idx');
        const forgeTabAttr = btn.getAttribute('data-forge-tab');
        if (forgeTabAttr) runtime.forgeActiveTab = forgeTabAttr;
        meta.kind = 'pad';
        meta.opts = Object.assign({}, meta.opts, {
          subView,
          ...(forgeTabAttr ? { forgeTab: forgeTabAttr } : {}),
          ...(padIdxAttr !== null ? { padIdx: Number(padIdxAttr) } : {}),
        });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'open-pet-fusion') {
        const cfs = global.OasisModules && global.OasisModules.CreativeForgeSocial;
        if (cfs && typeof cfs.openPetFusionModal === 'function') {
          cfs.openPetFusionModal();
        } else {
          pushLog('🥚 双宠融合孵蛋工坊准备就绪中，稍等片刻再试试哦～');
        }
        return;
      }

      if (act === 'open-ai-fashion') {
        const cfs = global.OasisModules && global.OasisModules.CreativeForgeSocial;
        if (cfs && typeof cfs.openAiFashionStudio === 'function') {
          cfs.openAiFashionStudio('outfit');
        } else {
          pushLog('👗 AI 服装/动漫角色工坊准备就绪中，稍等片刻再试试哦～');
        }
        return;
      }

      if (act === 'forge-switch-tab') {
        const rawNext = String(btn.getAttribute('data-forge-tab') || btn.getAttribute('data-tab') || '').toLowerCase();
        const nextForgeTab = (rawNext === 'classic' || rawNext === 'materials' || rawNext === 'transmute')
          ? 'classic'
          : ((rawNext === 'char_studio' || rawNext === 'studio' || rawNext === '1h') ? 'char_studio' : 'pet_forge');
        runtime.forgeActiveTab = nextForgeTab;
        meta.opts = Object.assign({}, meta.opts, {
          forgeTab: nextForgeTab,
          tab: nextForgeTab,
          subTab: nextForgeTab,
        });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'forge-toggle-legendary-ticket') {
        const ds = getDS();
        const curCnt = (ds && typeof ds.getLegendaryPetTickets === 'function') ? ds.getLegendaryPetTickets() : 0;
        if (curCnt <= 0) {
          runtime.lastPetForgeNotice = '📜 当前尚无传说自制券，可前往【👑 皇室星辉兑奖圣殿】兑换或在右上角【🦊 灵宠】领取新手契约券！';
          rerenderMounted(containerEl, meta);
          return;
        }
        runtime.forgeUseLegendaryTicket = !runtime.forgeUseLegendaryTicket;
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'forge-start-1h-commission') {
        const inp = containerEl.querySelector('[data-econ-field="char-studio-prompt"]');
        const rawTxt = inp ? String(inp.value || '').trim() : String(runtime.charStudioDraft || '').trim();
        if (!rawTxt) return;
        const cleanName = extractCleanPetNameFromPrompt(rawTxt, rawTxt.slice(0, 14));
        if (global.OasisAiCharStudio && typeof global.OasisAiCharStudio.startCommission === 'function') {
          Promise.resolve(global.OasisAiCharStudio.startCommission(cleanName || rawTxt, { rawPrompt: rawTxt }))
            .then(() => {
              runtime.charStudioDraft = '';
              rerenderMounted(containerEl, meta);
            })
            .catch(() => rerenderMounted(containerEl, meta));
        } else if (global.OasisBackpackUI && typeof global.OasisBackpackUI.startFallbackCharCommission === 'function') {
          global.OasisBackpackUI.startFallbackCharCommission(cleanName || rawTxt, { rawPrompt: rawTxt });
          runtime.charStudioDraft = '';
          rerenderMounted(containerEl, meta);
        } else if (global.OasisBackpackUI && typeof global.OasisBackpackUI.openPetHub === 'function') {
          global.OasisBackpackUI.openPetHub('studio', { draft: rawTxt });
        }
        return;
      }

      if (act === 'forge-accel-1h') {
        const oid = btn.getAttribute('data-order-id') || '';
        if (global.OasisAiCharStudio && typeof global.OasisAiCharStudio.accelerateOrderNow === 'function') {
          Promise.resolve(global.OasisAiCharStudio.accelerateOrderNow(oid)).finally(() => rerenderMounted(containerEl, meta));
        } else if (global.OasisBackpackUI && typeof global.OasisBackpackUI.accelerateCommissionOrder === 'function') {
          global.OasisBackpackUI.accelerateCommissionOrder(oid);
          rerenderMounted(containerEl, meta);
        }
        return;
      }

      if (act === 'forge-claim-avatar-1h') {
        const oid = btn.getAttribute('data-order-id') || '';
        if (global.OasisAiCharStudio && typeof global.OasisAiCharStudio.claimAndEquipAsAvatar === 'function') {
          global.OasisAiCharStudio.claimAndEquipAsAvatar(oid);
        } else if (global.OasisBackpackUI && typeof global.OasisBackpackUI.claimOrderAsAvatar === 'function') {
          global.OasisBackpackUI.claimOrderAsAvatar(oid);
        }
        playSfx('reward');
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'forge-claim-pet-1h') {
        const oid = btn.getAttribute('data-order-id') || '';
        if (global.OasisAiCharStudio && typeof global.OasisAiCharStudio.claimAndDeployAsPet === 'function') {
          global.OasisAiCharStudio.claimAndDeployAsPet(oid);
        } else if (global.OasisBackpackUI && typeof global.OasisBackpackUI.claimOrderAsPet === 'function') {
          global.OasisBackpackUI.claimOrderAsPet(oid);
        }
        playSfx('reward');
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'forge-clear-avatar-1h') {
        if (global.OasisAiCharStudio && typeof global.OasisAiCharStudio.clearEquippedPlayerAvatar === 'function') {
          global.OasisAiCharStudio.clearEquippedPlayerAvatar();
        }
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'pet-adopt-preset' || act === 'pet-fill-chip') {
        const cKey = btn.getAttribute('data-pet-key') || btn.getAttribute('data-chip-key') || '';
        const chip = PET_FORGE_CHIPS.find(c => c.key === cKey) || PET_FORGE_CHIPS[0];
        if (chip) {
          runtime.petForgeDraft = chip.prompt;
          forgeCustomAiPetAction({
            promptOrCode: chip.prompt,
            bundleSpec: chip.bundleSpec,
            name: chip.name,
            directAdoption: true,
            rarity: 'C',
            level: 1,
          });
        } else {
          rerenderMounted(containerEl, meta);
        }
        return;
      }

      if (act === 'open-legendary-pet-forge') {
        const gc = global.OasisModules && global.OasisModules.GachaCinema;
        if (gc && typeof gc.openLegendaryPetForgeModal === 'function') {
          gc.openLegendaryPetForgeModal();
        } else {
          pushLog('📜 传说源码锻宠台加载中，请稍候再试～');
        }
        return;
      }

      if (act === 'pet-ai-chat-send') {
        const inp = containerEl.querySelector('[data-econ-field="pet-ai-chat-inp"]');
        const msg = inp ? String(inp.value || '').trim() : '';
        if (!msg) return;
        if (inp) inp.value = '';
        runtime.lastPetChatReply = '💬 灵宠正在歪头思考…';
        rerenderMounted(containerEl, meta);
        const petAI = global.OasisModules && global.OasisModules.PetGardenAI;
        const activePet = getActiveCustomAiPet();
        const chatPromise = (petAI && typeof petAI.chatWithMyPet === 'function')
          ? petAI.chatWithMyPet(msg, activePet)
          : (global.DioramaAI && typeof global.DioramaAI.chatWithPersona === 'function'
            ? global.DioramaAI.chatWithPersona({
                personaId: (activePet && activePet.id) || 'my_pet',
                personaName: (activePet && activePet.name) || '灵宠',
                systemPrompt: (activePet && activePet.personaPrompt) || '你是玩家的绿洲专属像素灵宠，说话活泼温暖简短（60字以内）。',
                userMessage: msg,
              })
            : Promise.resolve({ reply: `${(activePet && activePet.emoji) || '🐾'} 收到啦！我会陪你一起守田升级的！` }));
        Promise.resolve(chatPromise).then(res => {
          const replyTxt = String((res && (res.reply || res.text || res.message)) || '🐾 嗷呜！今天也一起加油吧！').trim();
          runtime.lastPetChatReply = `${(activePet && activePet.emoji) || '🐾'} ${(activePet && activePet.name) || '灵宠'}：${replyTxt}`;
          rerenderMounted(containerEl, meta);
        }).catch(() => {
          runtime.lastPetChatReply = `${(activePet && activePet.emoji) || '🐾'} 嗷呜～刚刚走神啦，再和我说一句吧！`;
          rerenderMounted(containerEl, meta);
        });
        return;
      }

      if (act === 'pet-save-tweak') {
        const nameInp = containerEl.querySelector('[data-econ-field="pet-tweak-name"]');
        const liveName = nameInp ? nameInp.value : '';
        tweakCustomAiPet({ name: liveName });
        return;
      }

      if (act === 'pet-tweak-aura') {
        const auraHex = btn.getAttribute('data-aura') || '#fbbf24';
        tweakCustomAiPet({ auraHex });
        return;
      }

      if (act === 'pet-tweak-gait') {
        const movementStyle = btn.getAttribute('data-move') || 'bouncy_waddle';
        const vfxStyle = btn.getAttribute('data-vfx') || 'starlight';
        tweakCustomAiPet({ movementStyle, vfxStyle });
        return;
      }

      if (act === 'pet-set-duty') {
        const dutyMode = btn.getAttribute('data-duty') === 'guard_only' ? 'guard_only' : 'guard_and_steal';
        tweakCustomAiPet({ dutyMode });
        return;
      }

      if (act === 'pet-export-zip') {
        exportCustomAiPetZip();
        return;
      }

      if (act === 'pet-feed-vitality') {
        feedPetVitality();
        return;
      }

      if (act === 'forge-ai-pet') {
        const inp = containerEl.querySelector('[data-econ-field="pet-forge-prompt"]');
        const liveVal = inp ? inp.value : runtime.petForgeDraft;
        if (inp && typeof inp.blur === 'function') {
          try { inp.blur(); } catch (_) {}
        }
        forgeCustomAiPetAction(liveVal);
        return;
      }

      if (act === 'pet-dispatch-steal') {
        const deptId = btn.getAttribute('data-dept-id') || 'auto';
        dispatchPetStealRaid(deptId, { watchOnCanvas: true });
        return;
      }

      if (act === 'harvest-home-garden') {
        careAndHarvestHomeGarden();
        return;
      }

      if (act === 'harvest-skill-plot') {
        const idx = Number(btn.getAttribute('data-pad-idx') || 0);
        harvestSkillPlotPad(idx);
        return;
      }

      if (act === 'download-shared-pad-skill') {
        const idx = Number(btn.getAttribute('data-pad-idx') || 0);
        downloadSharedPadSkill(idx);
        return;
      }

      if (act === 'water-shared-pad-skill') {
        const idx = Number(btn.getAttribute('data-pad-idx') || 0);
        waterSharedPadSkill(idx);
        return;
      }

      if (act === 'download-skill-plot') {
        const idx = Number(btn.getAttribute('data-pad-idx') || 0);
        const st = getState();
        const slot = st && Array.isArray(st.pads) ? st.pads[idx] : null;
        const ps = (slot && slot.plantedSkill) || { title: `东门${idx + 1}号田作品` };
        const dlRes = triggerLocalSkillBundleDownload({
          title: ps.title,
          role: ps.role,
          fileName: ps.fileName,
          downloadContent: ps.downloadContent,
          bundleFiles: ps.bundleFiles,
        });
        playSfx('copy');
        const dlMsg = `📥 已下载《${dlRes.fileName}》到你的电脑下载文件夹！`;
        runtime.lastWorkshopNotice = dlMsg;
        pushLog(dlMsg);
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'open-wandering-merchant') {
        const fromPadAttr = btn.getAttribute('data-from-pad');
        meta.kind = 'bazaar';
        meta.opts = {
          tab: 'ai_works',
          ...(fromPadAttr !== null ? { fromPadIdx: Number(fromPadAttr) } : {}),
        };
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'build-pad') {
        const idx = Number(btn.getAttribute('data-pad-idx') || 0);
        const bid = btn.getAttribute('data-building-id') || '';
        constructOnPad(idx, bid);
        return;
      }

      if (act === 'upgrade-pad') {
        const idx = Number(btn.getAttribute('data-pad-idx') || 0);
        upgradePad(idx);
        return;
      }

      if (act === 'demolish-pad') {
        const idx = Number(btn.getAttribute('data-pad-idx') || 0);
        demolishPad(idx);
        return;
      }

      if (act === 'collect-pts') {
        collectBuildingPoints();
        return;
      }

      if (act === 'patrol-workshop') {
        patrolAndCollectWorkshop();
        return;
      }

      if (act === 'apply-luban-rec') {
        const res = applyBestWorkshopRecommendation();
        if (res && typeof res.padIdx === 'number') {
          meta.opts = Object.assign({}, meta.opts, { padIdx: res.padIdx, subView: 'pad' });
        } else if (res && res.recommendation && typeof res.recommendation.padIdx === 'number') {
          meta.opts = Object.assign({}, meta.opts, { padIdx: res.recommendation.padIdx, subView: 'pad' });
        }
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'luban-go-bazaar') {
        const mf = btn.getAttribute('data-mat-filter') || 'wood';
        const fromPadAttr = btn.getAttribute('data-from-pad');
        runtime.bazaarMatFilter = BAZAAR_MAT_FILTERS.some(f => f.id === mf) ? mf : 'all';
        runtime.swapSubMode = 'main';
        meta.kind = 'bazaar';
        meta.opts = {
          tab: 'swap',
          swapSub: 'main',
          matFilter: runtime.bazaarMatFilter,
          ...(fromPadAttr !== null ? { fromPadIdx: Number(fromPadAttr) } : {}),
        };
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'open-linked-biz') {
        const idx = Number(btn.getAttribute('data-pad-idx') || 0);
        const bid = btn.getAttribute('data-building-id') || 'ai_distiller';
        const BIZ_LOCK_MAP = {
          ai_distiller: { lockSingleTab: 'prompts' },
          role_workshop: { lockSingleTab: 'dilemmas', genKind: 'spec' },
          tea_planter: { lockSingleTab: 'audio_focus' },
          crystal_node: { lockSingleTab: 'generators', genKind: 'sg_mail' },
          bounty_beacon: { lockSingleTab: 'generators', genKind: 'rfc' },
          goose_sentry: { lockSingleTab: 'generators', genKind: 'rfc' },
        };
        const lockCfg = BIZ_LOCK_MAP[bid] || { lockSingleTab: 'prompts' };
        if (global.DioramaBiz && typeof global.DioramaBiz.renderForBuilding === 'function') {
          containerEl.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <button class="btn xs blue" data-econ-action="switch-pad-subview" data-subview="pad" data-pad-idx="${idx}">← 回到 ${idx + 1}号田地</button>
              <span class="tag green">⚡ 本工坊专属省事工具（用一次顺手赚 ✨星光）</span>
            </div>
            <div data-econ-biz-mount="1"></div>
          `;
          const subMount = containerEl.querySelector('[data-econ-biz-mount="1"]');
          global.DioramaBiz.renderForBuilding(subMount, Object.assign({
            buildingId: bid,
            padIdx: idx,
            compact: true,
          }, lockCfg));
        } else {
          pushLog('⚡ 省事小工具马上就绪…');
        }
        return;
      }

      if (act === 'transmute') {
        const recipe = btn.getAttribute('data-recipe') || 'amber';
        transmute(recipe);
        return;
      }

      if (act === 'craft-friend-token') {
        craftFriendToken();
        return;
      }

      if (act === 'jump-build-friend-kiosk') {
        const emptyIdx = findFirstEmptyPadIdx();
        const st = getState();
        if (st) st.selectedPad = emptyIdx;
        if (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen() && typeof global.OasisDialogue.openPadDialogue === 'function') {
          global.OasisDialogue.openPadDialogue(emptyIdx);
          return;
        }
        meta.kind = 'pad';
        meta.opts = { padIdx: emptyIdx, subView: 'pad' };
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'go-studio-friends') {
        goBackToStudioForFriends();
        return;
      }

      if (act === 'go-wardrobe') {
        goToWardrobe();
        return;
      }

      if (act === 'bazaar-tab') {
        const nextTab = btn.getAttribute('data-tab') || 'top10';
        runtime.uploadDrawerOpen = false;
        runtime.bazaarShelfTab = nextTab === 'ai_works' ? 'top10' : nextTab;
        if (nextTab === 'swap') runtime.swapSubMode = 'main';
        meta.kind = 'bazaar';
        meta.opts = Object.assign({}, meta.opts, { tab: runtime.bazaarShelfTab, swapSub: runtime.swapSubMode });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'open-upload-drawer') {
        runtime.uploadDrawerOpen = true;
        runtime.uploadStep = runtime.aiUploadDraft.fileMeta ? 2 : 1;
        runtime.uploadMode = 'file';
        runtime.uploadBlockAlert = '';
        runtime.lastBazaarNotice = '';
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'close-upload-drawer') {
        runtime.uploadDrawerOpen = false;
        runtime.uploadBlockAlert = '';
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'dismiss-upload-alert') {
        runtime.uploadBlockAlert = '';
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'upload-mode') {
        const m = btn.getAttribute('data-upload-mode') === 'paste' ? 'paste' : 'file';
        runtime.uploadMode = m;
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'upload-next-step') {
        const bodyInp = containerEl.querySelector('[data-econ-field="ai-upload-body"]');
        if (bodyInp) runtime.aiUploadDraft.body = bodyInp.value;
        if (!runtime.aiUploadDraft.title && runtime.aiUploadDraft.body) {
          const firstLine = String(runtime.aiUploadDraft.body).split(/[\r\n。！？!?.]/)[0].trim().slice(0, 28);
          if (firstLine) runtime.aiUploadDraft.title = firstLine;
        }
        runtime.uploadStep = 2;
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'upload-prev-step') {
        runtime.uploadStep = 1;
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'dismiss-appraisal-banner') {
        runtime.lastMerchantAppraisal = null;
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'rate-peer-skill') {
        const wid = btn.getAttribute('data-workflow-id') || '';
        ratePeerSkillWork(wid, 5);
        return;
      }

      if (act === 'open-gacha-from-bazaar') {
        if (global.OasisModules && global.OasisModules.GachaCinema && typeof global.OasisModules.GachaCinema.openModal === 'function') {
          global.OasisModules.GachaCinema.openModal();
          return;
        }
        if (global.OasisDialogue && typeof global.OasisDialogue.openPalaceMallDialogue === 'function') {
          global.OasisDialogue.openPalaceMallDialogue({ id: 'palace_concierge', kind: 'palace_mall', storeTab: 'gacha' }, { tab: 'gacha' });
          return;
        }
        meta.kind = 'store';
        meta.opts = { tab: 'gacha' };
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'gacha-pull') {
        const cnt = Number(btn.getAttribute('data-count') || 1);
        rollStarlightGacha(cnt);
        return;
      }

      if (act === 'goto-gacha-map') {
        gotoGachaSanctuaryMap();
        return;
      }

      if (act === 'gacha-toggle-history') {
        runtime.gachaHistoryOpen = !runtime.gachaHistoryOpen;
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'bazaar-swap-sub') {
        const nextSub = btn.getAttribute('data-swap-sub') || 'main';
        runtime.swapSubMode = nextSub;
        meta.kind = 'bazaar';
        meta.opts = Object.assign({}, meta.opts, { tab: 'swap', swapSub: nextSub });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'merchant-pick-upload-role') {
        runtime.aiUploadDraft.role = normalizePizzaRole(btn.getAttribute('data-role') || 'ProdBuilder');
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'merchant-fill-ai-preset') {
        const roleMeta = getPizzaRoleMeta(btn.getAttribute('data-role') || runtime.aiUploadDraft.role);
        const pKey = btn.getAttribute('data-preset-key') || '';
        const preset = roleMeta.presets.find(p => p.key === pKey) || roleMeta.presets[0];
        if (preset) {
          runtime.aiUploadDraft.role = roleMeta.id;
          runtime.aiUploadDraft.title = preset.title;
          runtime.aiUploadDraft.body = preset.body;
        }
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'merchant-fill-high-score-demo') {
        const roleMeta = getPizzaRoleMeta(btn.getAttribute('data-role') || runtime.aiUploadDraft.role);
        const tpl = HIGH_SCORE_DEMO_TEMPLATES[roleMeta.id] || HIGH_SCORE_DEMO_TEMPLATES.ProdBuilder;
        runtime.aiUploadDraft.role = roleMeta.id;
        runtime.aiUploadDraft.title = tpl.title;
        runtime.aiUploadDraft.body = tpl.body;
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'merchant-clear-file') {
        runtime.uploadStep = 1;
        clearSkillPackageFile('merchant');
        return;
      }

      if (act === 'gallery-clear-file') {
        clearSkillPackageFile('gallery');
        return;
      }

      if (act === 'merchant-appraise-ai') {
        const titleInp = containerEl.querySelector('[data-econ-field="ai-upload-title"]');
        const bodyInp = containerEl.querySelector('[data-econ-field="ai-upload-body"]');
        const liveTitle = titleInp ? titleInp.value : runtime.aiUploadDraft.title;
        const liveBody = bodyInp ? bodyInp.value : runtime.aiUploadDraft.body;
        if (titleInp && typeof titleInp.blur === 'function') {
          try { titleInp.blur(); } catch (_) {}
        }
        if (bodyInp && typeof bodyInp.blur === 'function') {
          try { bodyInp.blur(); } catch (_) {}
        }
        submitMerchantAiAppraisal({
          title: liveTitle,
          content: liveBody,
          role: runtime.aiUploadDraft.role,
          fileMeta: runtime.aiUploadDraft.fileMeta,
        });
        return;
      }

      if (act === 'merchant-upload-ai') {
        const titleInp = containerEl.querySelector('[data-econ-field="ai-upload-title"]');
        const bodyInp = containerEl.querySelector('[data-econ-field="ai-upload-body"]');
        const liveTitle = titleInp ? titleInp.value : runtime.aiUploadDraft.title;
        const liveBody = bodyInp ? bodyInp.value : runtime.aiUploadDraft.body;
        uploadMerchantAiWorkflow({
          title: liveTitle,
          role: runtime.aiUploadDraft.role,
          body: liveBody,
        });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'jump-to-gallery') {
        const gTab = btn.getAttribute('data-gallery-tab') || 'exhibits';
        jumpToGallery({ tab: gTab });
        return;
      }

      if (act === 'jump-home-garden') {
        jumpToHomeGarden();
        return;
      }

      if (act === 'gallery-tab') {
        const nextTab = btn.getAttribute('data-tab') === 'auction' ? 'auction' : 'exhibits';
        runtime.galleryActiveTab = nextTab;
        meta.kind = 'gallery';
        meta.opts = Object.assign({}, meta.opts, { tab: nextTab });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'gallery-filter-role') {
        runtime.galleryRoleFilter = btn.getAttribute('data-role-filter') || 'all';
        meta.kind = 'gallery';
        meta.opts = Object.assign({}, meta.opts, { tab: 'exhibits', roleFilter: runtime.galleryRoleFilter });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'gallery-reuse-exhibit') {
        const eid = btn.getAttribute('data-exhibit-id') || '';
        reuseGalleryExhibitAction(eid);
        return;
      }

      if (act === 'gallery-pick-role') {
        runtime.galleryDraft.role = normalizePizzaRole(btn.getAttribute('data-role') || 'Architect');
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'gallery-fill-preset') {
        const pKey = btn.getAttribute('data-preset') === 'reject' ? 'reject' : 'crown';
        const preset = GALLERY_TEST_PRESETS[pKey];
        if (preset) {
          runtime.galleryDraft.role = preset.role;
          runtime.galleryDraft.title = preset.title;
          runtime.galleryDraft.content = preset.content;
        }
        runtime.galleryActiveTab = 'auction';
        meta.kind = 'gallery';
        meta.opts = Object.assign({}, meta.opts, { tab: 'auction' });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'gallery-submit-auction') {
        const tInp = containerEl.querySelector('[data-econ-field="gallery-sub-title"]');
        const cInp = containerEl.querySelector('[data-econ-field="gallery-sub-content"]');
        const liveTitle = tInp ? tInp.value : runtime.galleryDraft.title;
        const liveContent = cInp ? cInp.value : runtime.galleryDraft.content;
        if (tInp && typeof tInp.blur === 'function') {
          try { tInp.blur(); } catch (_) {}
        }
        if (cInp && typeof cInp.blur === 'function') {
          try { cInp.blur(); } catch (_) {}
        }
        submitGalleryAuction({
          role: runtime.galleryDraft.role,
          title: liveTitle,
          content: liveContent,
          fileMeta: runtime.galleryDraft.fileMeta,
        });
        return;
      }

      if (act === 'merchant-filter-role') {
        runtime.merchantRoleFilter = btn.getAttribute('data-role-filter') || 'all';
        runtime.shelfCategoryFilter = runtime.merchantRoleFilter === 'all' ? 'all' : roleToTrackCategory(runtime.merchantRoleFilter);
        meta.kind = 'bazaar';
        meta.opts = Object.assign({}, meta.opts, { tab: 'ai_works', roleFilter: runtime.merchantRoleFilter, categoryFilter: runtime.shelfCategoryFilter });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'shelf-filter-cat') {
        runtime.shelfCategoryFilter = btn.getAttribute('data-shelf-cat') || 'all';
        runtime.bazaarShelfTab = 'all';
        meta.kind = 'bazaar';
        meta.opts = Object.assign({}, meta.opts, { tab: 'all', categoryFilter: runtime.shelfCategoryFilter });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'merchant-reuse-ai') {
        const wid = btn.getAttribute('data-workflow-id') || '';
        reuseMerchantAiWorkflow(wid);
        return;
      }

      if (act === 'bazaar-filter-mat') {
        const nextMat = btn.getAttribute('data-mat-filter') || 'all';
        runtime.bazaarMatFilter = BAZAAR_MAT_FILTERS.some(f => f.id === nextMat) ? nextMat : 'all';
        runtime.swapSubMode = 'main';
        meta.kind = 'bazaar';
        meta.opts = Object.assign({}, meta.opts, { tab: 'swap', swapSub: 'main', matFilter: runtime.bazaarMatFilter });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'bazaar-seek-mat') {
        const wantMat = btn.getAttribute('data-want-item') || 'wood';
        if (TRADABLE_IDS.includes(wantMat)) {
          runtime.bazaarDraft.wantItem = wantMat;
          runtime.bazaarDraft.wantQty = 2;
          runtime.bazaarDraft.giveItem = wantMat === 'leaf' ? 'dew' : 'leaf';
          runtime.bazaarDraft.giveQty = 2;
        }
        runtime.swapSubMode = 'custom_post';
        meta.kind = 'bazaar';
        meta.opts = Object.assign({}, meta.opts, { tab: 'swap', swapSub: 'custom_post' });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'bazaar-fill') {
        fillMarketOrder(btn.getAttribute('data-order-id') || '');
        return;
      }

      if (act === 'bazaar-bargain') {
        bargainOrder(btn.getAttribute('data-order-id') || '');
        return;
      }

      if (act === 'bazaar-cancel') {
        cancelMarketOrder(btn.getAttribute('data-order-id') || '');
        return;
      }

      if (act === 'bazaar-preset') {
        runtime.bazaarDraft.giveItem = btn.getAttribute('data-give') || 'leaf';
        runtime.bazaarDraft.giveQty = Number(btn.getAttribute('data-gqty') || 3);
        runtime.bazaarDraft.wantItem = btn.getAttribute('data-want') || 'potion';
        runtime.bazaarDraft.wantQty = Number(btn.getAttribute('data-wqty') || 1);
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'bazaar-post') {
        const d = runtime.bazaarDraft;
        const res = postMarketOrder(d.giveItem, d.giveQty, d.wantItem, d.wantQty);
        if (res.ok) {
          runtime.swapSubMode = 'main';
          meta.opts = Object.assign({}, meta.opts, { tab: 'swap', swapSub: 'main' });
          rerenderMounted(containerEl, meta);
        }
        return;
      }

      if (act === 'bazaar-smart-post') {
        const smartKey = btn.getAttribute('data-smart-key') || 'lv3_blueprint';
        const res = quickSmartPostOrder(smartKey);
        if (res && res.ok) {
          runtime.swapSubMode = 'receipts';
          meta.opts = Object.assign({}, meta.opts, { tab: 'swap', swapSub: 'receipts' });
          rerenderMounted(containerEl, meta);
        }
        return;
      }

      if (act === 'bazaar-inspect-rcpt') {
        runtime.inspectReceiptId = btn.getAttribute('data-rcpt-id') || null;
        runtime.swapSubMode = 'receipts';
        meta.opts = Object.assign({}, meta.opts, { tab: 'swap', swapSub: 'receipts' });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'jump-north-tree') {
        jumpToNorthTreeForAction();
        return;
      }

      if (act === 'jump-east-merchant') {
        jumpToEastMerchantForAction();
        return;
      }

      if (act === 'jump-east-merchant-appraise') {
        const reqLvl = btn.getAttribute('data-req-badge') || btn.getAttribute('data-req-level') || 'L2';
        jumpToEastMerchantForAction({ requiredLevel: reqLvl });
        return;
      }

      if (act === 'store-category-tab') {
        const nextCat = btn.getAttribute('data-category') || 'all';
        runtime.storeCategoryFilter = nextCat;
        meta.kind = 'store';
        meta.opts = Object.assign({}, meta.opts, { category: nextCat, tab: nextCat });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'open-oasis-backpack') {
        closeGachaStoreModal();
        if (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) {
          try { global.OasisDialogue.close('open_backpack'); } catch (_) {}
        }
        if (global.OasisBackpackUI && typeof global.OasisBackpackUI.openBackpack === 'function') {
          global.OasisBackpackUI.openBackpack();
        }
        return;
      }

      if (act === 'equip-palace-outfit') {
        const oid = btn.getAttribute('data-outfit-id') || '';
        const ds = getDS();
        if (oid && ds && typeof ds.equipOutfit === 'function') {
          ds.equipOutfit(oid);
          if (global.DioramaWardrobe && typeof global.DioramaWardrobe.equipOutfit === 'function') {
            try { global.DioramaWardrobe.equipOutfit(oid, { force: true }); } catch (_) {}
          }
          playSfx('reward');
          runtime.lastStoreNotice = `✨ 已穿戴 5★ 传说特效神装（${oid}）！`;
          rerenderMounted(containerEl, meta);
        }
        return;
      }

      if (act === 'store-tab') {
        const nextTab = btn.getAttribute('data-tab') || 'all';
        runtime.storeCategoryFilter = nextTab;
        meta.kind = 'store';
        meta.opts = Object.assign({}, meta.opts, { tab: nextTab, category: nextTab });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'store-tier-filter') {
        const nextTier = btn.getAttribute('data-tier') || 'all';
        setStoreTierFilter(nextTier, { silentRefresh: true });
        meta.kind = 'store';
        meta.opts = Object.assign({}, meta.opts, { tab: 'goods', tier: runtime.storeTierFilter, tierFilter: runtime.storeTierFilter });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'store-pin-goal') {
        const fallbackGood = pickPrimaryGoalGood(getStoreGoods());
        const gid = btn.getAttribute('data-good-id') || (fallbackGood ? fallbackGood.id : 'g_anc_headphone');
        pinStoreGoal(gid);
        return;
      }

      if (act === 'store-redeem') {
        redeemStoreItem(btn.getAttribute('data-good-id') || '');
        return;
      }

      if (act === 'dismiss-store-gate') {
        runtime.storeActionGateBlock = null;
        dismissActionGateToast();
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'dismiss-store-notice') {
        runtime.lastStoreNotice = '';
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'copy-voucher') {
        const code = btn.getAttribute('data-code') || '';
        safeCopy(code);
        runtime.lastStoreNotice = `📋 唯一兑换码【${code}】已复制！线下凭此码找行政/BP 领奖，全程不问姓名工号！`;
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'toggle-voucher-used') {
        const vid = btn.getAttribute('data-voucher-id') || '';
        markVoucherUsed(vid);
        return;
      }

      if (act === 'voucher-filter') {
        runtime.voucherFilter = btn.getAttribute('data-vfilter') || 'all';
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'shield-sim') {
        setShieldSimMode(btn.getAttribute('data-mode') || 'auto');
        return;
      }

      if (act === 'passport-claim-reward') {
        const res = claimGardenPassportReward();
        if (res && res.ok && containerEl.parentElement && containerEl.parentElement.querySelector) {
          const outerClaimBtn = containerEl.parentElement.querySelector('[data-claim-passport]');
          if (outerClaimBtn && outerClaimBtn.closest) {
            const outerBanner = outerClaimBtn.closest('.rule-banner');
            if (outerBanner) outerBanner.remove();
          }
        }
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'neighbor-tab') {
        meta.kind = 'neighbor';
        meta.opts = Object.assign({}, meta.opts, { tab: btn.getAttribute('data-tab') || 'garden' });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'neighbor-sort') {
        meta.kind = 'neighbor';
        meta.opts = Object.assign({}, meta.opts, { tab: 'board', sortBy: btn.getAttribute('data-sort') || 'health' });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'neighbor-teleport-dept') {
        const nextDeptId = btn.getAttribute('data-dept-id') || 'dept_agent';
        const farmHit = resolveFarm11Target(nextDeptId);
        if (farmHit && farmHit.deptId === resolveMyHomeDeptIdSafe()) {
          teleportToDeptFarm('home');
          return;
        }
        switchNeighborDept(nextDeptId);
        if (farmHit && global.DioramaEngine && typeof global.DioramaEngine.teleportToDeptFarm === 'function' && getState()?.currentMap === 'neighbor') {
          global.DioramaEngine.teleportToDeptFarm(farmHit.deptId, { keepModalOpen: true });
        }
        meta.kind = 'neighbor';
        meta.opts = Object.assign({}, meta.opts, { deptId: nextDeptId, tab: 'garden' });
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'neighbor-download-crop') {
        const dId = btn.getAttribute('data-dept-id') || getActiveNeighborDept().id;
        const pIdx = Number(btn.getAttribute('data-plot-idx') || 0);
        const targetDept = getNeighborDeptById(dId) || getActiveNeighborDept();
        const petAI = global.OasisModules && global.OasisModules.PetGardenAI;
        if (
          targetDept &&
          !targetDept.stolen &&
          targetDept.id !== resolveMyHomeDeptIdSafe() &&
          petAI &&
          typeof petAI.attemptNeighborSkillRaid === 'function'
        ) {
          const plots = getNeighborFarm16Plots(dId);
          const pObj = plots[Math.max(0, Math.min(NUM_GARDEN_PADS - 1, pIdx))];
          petAI.attemptNeighborSkillRaid({
            deptId: targetDept.id,
            plotIdx: pIdx,
            plotPos: pObj && pObj.pos ? pObj.pos : null,
            skillWork: (pObj && pObj.cropWork) || null,
            deptName: targetDept.deptName,
            deptFlag: targetDept.flag,
            onComplete(raidRes) {
              if (raidRes && (raidRes.won === true || raidRes.stealth === true)) {
                stealNeighbor({ deptId: targetDept.id, skipClashPoints: true });
                downloadNeighborPlotCrop(dId, pIdx);
              }
              if (raidRes && raidRes.message) {
                runtime.lastNeighborNotice = raidRes.message;
                pushLog(raidRes.message);
              }
              refreshAllLiveStarlightBadges();
              rerenderMounted(containerEl, meta);
            },
          });
          return;
        }
        downloadNeighborPlotCrop(dId, pIdx);
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'neighbor-download-pack') {
        const dId = btn.getAttribute('data-dept-id') || getActiveNeighborDept().id;
        const dObj = getNeighborDeptById(dId) || getActiveNeighborDept();
        safeCopy(dObj.topPromptBody || dObj.topPrompt || '');
        const dlRes = downloadSkillZipBundle({
          id: `dept_pack_${dObj.id}`,
          title: dObj.topPrompt || `${dObj.deptName}代表作品包`,
          role: 'ProdBuilder',
          body: dObj.topPromptBody || dObj.topPrompt || `${dObj.deptName}共创工具包`,
          summary: `${dObj.deptName}（${dObj.gardenName}）展台代表作品包`,
          deptName: dObj.deptName,
          authorName: `${dObj.deptName}共创展台`,
        });
        postDownloadWorkToServer(`dept_pack_${dObj.id}`, dObj.topPrompt || dObj.deptName);
        playSfx('copy');
        const dlMsg = `📦 已为你免费打包下载【${dObj.deptName}】代表作品《${(dlRes && dlRes.fileName) || 'skill_pack.zip'}》！`;
        runtime.lastNeighborNotice = dlMsg;
        pushLog(dlMsg);
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'neighbor-steal') {
        const nid = btn.getAttribute('data-nid') || '';
        const alsoDl = btn.getAttribute('data-download-zip') === '1';
        const targetDept = (nid ? getNeighborDeptById(nid) : null) || getActiveNeighborDept();
        const petAI = global.OasisModules && global.OasisModules.PetGardenAI;
        if (
          targetDept &&
          !targetDept.stolen &&
          targetDept.id !== resolveMyHomeDeptIdSafe() &&
          petAI &&
          typeof petAI.attemptNeighborSkillRaid === 'function'
        ) {
          petAI.attemptNeighborSkillRaid({
            deptId: targetDept.id,
            plotIdx: 0,
            skillWork: {
              id: `dept_pack_${targetDept.id}`,
              title: targetDept.topPrompt || `${targetDept.deptName}代表作品包`,
              body: targetDept.topPromptBody || targetDept.topPrompt || '',
              deptName: targetDept.deptName,
            },
            deptName: targetDept.deptName,
            deptFlag: targetDept.flag,
            onComplete(raidRes) {
              if (raidRes && (raidRes.won === true || raidRes.stealth === true)) {
                stealNeighbor({ deptId: targetDept.id, alsoDownloadZip: alsoDl, skipClashPoints: true });
              }
              if (raidRes && raidRes.message) {
                runtime.lastNeighborNotice = raidRes.message;
                pushLog(raidRes.message);
              }
              refreshAllLiveStarlightBadges();
              rerenderMounted(containerEl, meta);
            },
          });
          return;
        }
        stealNeighbor({ deptId: nid, alsoDownloadZip: alsoDl });
        refreshAllLiveStarlightBadges();
        return;
      }

      if (act === 'neighbor-prompt') {
        stealNeighborPrompt(btn.getAttribute('data-nid') || '');
        return;
      }

      if (act === 'neighbor-select-playbook') {
        const deptId = btn.getAttribute('data-dept-id') || getActiveNeighborDept().id;
        const pbIdx = Math.max(0, Math.min(2, Number(btn.getAttribute('data-pb-idx') || 0)));
        runtime.selectedPlaybookByDept[deptId] = pbIdx;
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'neighbor-copy-playbook') {
        const pbId = btn.getAttribute('data-playbook-id') || '';
        copyNeighborPlaybook(pbId);
        return;
      }

      if (act === 'neighbor-playbook-filter') {
        runtime.playbookFilter = btn.getAttribute('data-pb-filter') === 'dept' ? 'dept' : 'all';
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'neighbor-claim-honor') {
        const deptId = btn.getAttribute('data-dept-id') || getActiveNeighborDept().id;
        claimDeptHonorGift(deptId);
        return;
      }

      if (act === 'neighbor-hang-blessing') {
        const bId = btn.getAttribute('data-blessing-id') || '';
        const deptId = btn.getAttribute('data-dept-id') || getActiveNeighborDept().id;
        const bIdx = Number(btn.getAttribute('data-blessing-idx') || 0);
        hangNeighborBlessingPlaque(bId || deptId, bIdx);
        return;
      }

      if (act === 'neighbor-post-note') {
        const targetDept = btn.getAttribute('data-dept-id') || getActiveNeighborDept().id;
        const inp = containerEl.querySelector('[data-econ-field="neighbor-note-inp"]');
        const txt = inp ? inp.value : runtime.neighborNoteDraft;
        postNeighborNote(targetDept, txt);
        rerenderMounted(containerEl, meta);
        return;
      }

      if (act === 'coop-add-fruit') {
        const targetDept = btn.getAttribute('data-dept-id') || getActiveNeighborDept().id;
        contributeDeptCoopBasket(targetDept, 'fruit', 25);
        return;
      }

      if (act === 'coop-claim-reward') {
        claimDeptCoopBasket();
        return;
      }

      if (act === 'claim-tree-mats') {
        claimTreeMaterials();
      }
    });

    containerEl.addEventListener('input', ev => {
      if (!isOwnedActiveContainer(containerEl)) {
        mountedContainers.delete(containerEl);
        return;
      }
      const el = ev.target;
      if (!el || !el.getAttribute) return;
      const field = el.getAttribute('data-econ-field');
      if (!field) return;
      if (field === 'bm-give-qty') runtime.bazaarDraft.giveQty = Number(el.value) || 1;
      else if (field === 'bm-want-qty') runtime.bazaarDraft.wantQty = Number(el.value) || 1;
      else if (field === 'bounty-title') runtime.bountyDraft.title = el.value;
      else if (field === 'bounty-reward') runtime.bountyDraft.reward = Number(el.value) || 30;
      else if (field === 'neighbor-note-inp') runtime.neighborNoteDraft = el.value;
      else if (field === 'ai-upload-title') runtime.aiUploadDraft.title = el.value;
      else if (field === 'ai-upload-body') runtime.aiUploadDraft.body = el.value;
      else if (field === 'gallery-sub-title') runtime.galleryDraft.title = el.value;
      else if (field === 'gallery-sub-content') runtime.galleryDraft.content = el.value;
      else if (field === 'pet-forge-prompt') runtime.petForgeDraft = el.value;
      else if (field === 'shelf-search-kw') {
        runtime.shelfSearchQuery = el.value;
        const gridWrap = containerEl.querySelector('[data-shelf-grid-wrap="1"]');
        if (gridWrap) {
          const shown = getSortedShelfWorks(runtime.bazaarShelfTab || 'all', runtime.shelfCategoryFilter || 'all', runtime.shelfSearchQuery);
          gridWrap.innerHTML = renderShelfCardsInnerHtml(shown, { showRank: runtime.bazaarShelfTab === 'top10' });
        }
      }
    });

    containerEl.addEventListener('keydown', ev => {
      if (!isOwnedActiveContainer(containerEl)) {
        mountedContainers.delete(containerEl);
        return;
      }
      const el = ev.target;
      if (!el || !el.getAttribute) return;
      const tag = String(el.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) {
        ev.stopPropagation();
        if (ev.isComposing || ev.keyCode === 229) return;
      }
      const field = el.getAttribute('data-econ-field');
      if (field === 'neighbor-note-inp' && ev.key === 'Enter') {
        ev.preventDefault();
        ev.stopPropagation();
        const meta = mountedContainers.get(containerEl) || { kind: 'neighbor', opts: { tab: 'notes' } };
        postNeighborNote(getActiveNeighborDept().id, el.value);
        rerenderMounted(containerEl, meta);
      } else if (field === 'pet-tweak-name' && ev.key === 'Enter') {
        ev.preventDefault();
        ev.stopPropagation();
        tweakCustomAiPet({ name: el.value });
      } else if (field === 'pet-forge-prompt' && ev.key === 'Enter') {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof el.blur === 'function') {
          try { el.blur(); } catch (_) {}
        }
        forgeCustomAiPetAction(el.value);
      } else if (field === 'pet-ai-chat-inp' && ev.key === 'Enter') {
        ev.preventDefault();
        ev.stopPropagation();
        const sendBtn = containerEl.querySelector('[data-econ-action="pet-ai-chat-send"]');
        if (sendBtn && typeof sendBtn.click === 'function') sendBtn.click();
      } else if (field === 'ai-upload-title' && ev.key === 'Enter') {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof el.blur === 'function') {
          try { el.blur(); } catch (_) {}
        }
        submitMerchantAiAppraisal({
          title: el.value,
          content: runtime.aiUploadDraft.body,
          role: runtime.aiUploadDraft.role,
          fileMeta: runtime.aiUploadDraft.fileMeta,
        });
      } else if (field === 'gallery-sub-title' && ev.key === 'Enter') {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof el.blur === 'function') {
          try { el.blur(); } catch (_) {}
        }
        submitGalleryAuction({
          role: runtime.galleryDraft.role,
          title: el.value,
          content: runtime.galleryDraft.content,
          fileMeta: runtime.galleryDraft.fileMeta,
        });
      }
    });

    containerEl.addEventListener('change', ev => {
      if (!isOwnedActiveContainer(containerEl)) {
        mountedContainers.delete(containerEl);
        return;
      }
      const el = ev.target;
      if (!el || !el.getAttribute) return;
      const uploadTarget = el.getAttribute('data-econ-file-upload');
      if (uploadTarget && el.files && el.files.length > 0) {
        const padAttr = el.getAttribute('data-pad-idx');
        const uploadOpts = {
          autoAppraise: true,
          ...(padAttr !== null ? { padIdx: Number(padAttr) } : {}),
        };
        if (el.files.length > 1) {
          handleAssetDropTransfer(uploadTarget, { files: el.files, items: [] }, uploadOpts);
        } else {
          handleAssetFilePicked(uploadTarget, el.files[0], uploadOpts);
        }
        try { el.value = ''; } catch (_) {}
        return;
      }
      const field = el.getAttribute('data-econ-field');
      if (!field) return;
      if (field === 'bm-give-item') runtime.bazaarDraft.giveItem = el.value;
      else if (field === 'bm-want-item') runtime.bazaarDraft.wantItem = el.value;
      else if (field === 'bm-give-qty') runtime.bazaarDraft.giveQty = Number(el.value) || 1;
      else if (field === 'bm-want-qty') runtime.bazaarDraft.wantQty = Number(el.value) || 1;
      else if (field === 'neighbor-dept-select') {
        const nextDeptId = el.value || 'dept_agent';
        const farmHit = resolveFarm11Target(nextDeptId);
        if (farmHit && farmHit.deptId === resolveMyHomeDeptIdSafe()) {
          teleportToDeptFarm('home');
          return;
        }
        switchNeighborDept(nextDeptId);
        if (farmHit && global.DioramaEngine && typeof global.DioramaEngine.teleportToDeptFarm === 'function' && getState()?.currentMap === 'neighbor') {
          global.DioramaEngine.teleportToDeptFarm(farmHit.deptId, { keepModalOpen: true });
        }
        const meta = mountedContainers.get(containerEl) || { kind: 'neighbor', opts: {} };
        meta.kind = 'neighbor';
        meta.opts = Object.assign({}, meta.opts, { deptId: nextDeptId, tab: 'garden' });
        rerenderMounted(containerEl, meta);
      }
    });

    const isFileDragEvent = ev => {
      const types = ev && ev.dataTransfer && ev.dataTransfer.types;
      if (!types) return true;
      return Array.prototype.indexOf.call(types, 'Files') >= 0;
    };

    containerEl.addEventListener('dragenter', ev => {
      if (!isFileDragEvent(ev)) return;
      const dropZone = (ev.target && ev.target.closest ? ev.target.closest('[data-econ-file-drop]') : null)
        || containerEl.querySelector('[data-econ-file-drop]');
      if (!dropZone || !containerEl.contains(dropZone)) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy';
      dropZone.classList.add('dragover');
    });

    containerEl.addEventListener('dragover', ev => {
      if (!isFileDragEvent(ev)) return;
      const dropZone = (ev.target && ev.target.closest ? ev.target.closest('[data-econ-file-drop]') : null)
        || containerEl.querySelector('[data-econ-file-drop]');
      if (!dropZone || !containerEl.contains(dropZone)) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy';
      dropZone.classList.add('dragover');
    });

    containerEl.addEventListener('dragleave', ev => {
      const dropZone = (ev.target && ev.target.closest ? ev.target.closest('[data-econ-file-drop]') : null)
        || containerEl.querySelector('[data-econ-file-drop]');
      if (!dropZone || !containerEl.contains(dropZone)) return;
      const nextEl = ev.relatedTarget;
      if (nextEl && dropZone.contains(nextEl)) return;
      dropZone.classList.remove('dragover');
    });

    containerEl.addEventListener('drop', ev => {
      const dropZone = (ev.target && ev.target.closest ? ev.target.closest('[data-econ-file-drop]') : null)
        || containerEl.querySelector('[data-econ-file-drop]');
      if (!dropZone || !containerEl.contains(dropZone)) return;
      ev.preventDefault();
      ev.stopPropagation();
      dropZone.classList.remove('dragover');
      const target = dropZone.getAttribute('data-econ-file-drop') || 'merchant';
      const padAttr = dropZone.getAttribute('data-pad-idx');
      handleAssetDropTransfer(target, ev.dataTransfer, {
        autoAppraise: true,
        ...(padAttr !== null ? { padIdx: Number(padAttr) } : {}),
      });
    });

    installGlobalDropShieldOnce();
  }

  let _globalDropShieldBound = false;
  function installGlobalDropShieldOnce() {
    if (_globalDropShieldBound || typeof window === 'undefined' || typeof document === 'undefined') return;
    _globalDropShieldBound = true;

    const findActiveVisibleDropZone = () => {
      const rpgRoot = document.getElementById('oasis-rpg-root');
      if (rpgRoot && rpgRoot.classList.contains('open')) {
        const dz = rpgRoot.querySelector('[data-econ-file-drop]');
        if (dz) return dz;
      }
      return document.querySelector('.econ-upload-dropcard[data-econ-file-drop]');
    };

    const hasFiles = ev => {
      const t = ev && ev.dataTransfer && ev.dataTransfer.types;
      return !t || Array.prototype.indexOf.call(t, 'Files') >= 0;
    };

    window.addEventListener('dragover', ev => {
      if (!hasFiles(ev)) return;
      const dz = findActiveVisibleDropZone();
      if (!dz) return;
      ev.preventDefault();
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy';
      dz.classList.add('dragover');
    });

    window.addEventListener('dragleave', ev => {
      if (ev.clientX <= 0 || ev.clientY <= 0 || ev.clientX >= window.innerWidth || ev.clientY >= window.innerHeight) {
        document.querySelectorAll('.econ-upload-dropcard.dragover').forEach(el => el.classList.remove('dragover'));
      }
    });

    window.addEventListener('drop', ev => {
      if (!hasFiles(ev)) return;
      const dz = findActiveVisibleDropZone();
      if (!dz) return;
      ev.preventDefault();
      document.querySelectorAll('.econ-upload-dropcard.dragover').forEach(el => el.classList.remove('dragover'));
      const target = dz.getAttribute('data-econ-file-drop') || 'merchant';
      const padAttr = dz.getAttribute('data-pad-idx');
      handleAssetDropTransfer(target, ev.dataTransfer, {
        autoAppraise: true,
        ...(padAttr !== null ? { padIdx: Number(padAttr) } : {}),
      });
    });
  }

  function rerenderMounted(containerEl, meta) {
    if (!isOwnedActiveContainer(containerEl)) {
      if (containerEl) mountedContainers.delete(containerEl);
      return '';
    }
    if (containerEl.dataset && meta && meta.kind) {
      containerEl.dataset.econView = String(meta.kind);
    }
    ensureCozyEconomyStyles();
    let html = '';
    if (meta.kind === 'pad') html = buildPadPanelHtml(meta.opts);
    else if (meta.kind === 'home_garden') html = buildHomeGardenPanelHtml(meta.opts);
    else if (meta.kind === 'forge') html = buildForgePanelHtml(meta.opts);
    else if (meta.kind === 'friend_kiosk') html = buildFriendKioskPanelHtml(meta.opts);
    else if (meta.kind === 'bazaar') html = buildBazaarPanelHtml(meta.opts);
    else if (meta.kind === 'gallery' || meta.kind === 'gallery_curator' || meta.kind === 'gallery_frame') {
      html = buildGalleryPanelHtml(meta.opts);
    }
    else if (meta.kind === 'store') html = buildStorePanelHtml(meta.opts);
    else if (meta.kind === 'neighbor') {
      const hasOuterPillBar = Boolean(containerEl.parentElement && containerEl.parentElement.querySelector('.rpg-dept-pill-bar'));
      html = buildNeighborPanelHtml(Object.assign({ hideDeptPills: hasOuterPillBar }, meta.opts));
    }
    else if (meta.kind === 'tree_harvest') html = buildTreeHarvestHtml();

    containerEl.innerHTML = html;
    bindDelegatedEvents(containerEl);
    return html;
  }

  function mountView(kind, containerTarget, opts = {}) {
    ensureCozyEconomyStyles();
    const normKind = (kind === 'gallery_curator' || kind === 'gallery_frame') ? 'gallery' : kind;
    const el = resolveContainer(containerTarget);
    const meta = { kind: normKind, opts: opts || {} };
    if (!el) {
      if (normKind === 'pad') return buildPadPanelHtml(meta.opts);
      if (normKind === 'home_garden') return buildHomeGardenPanelHtml(meta.opts);
      if (normKind === 'forge') return buildForgePanelHtml(meta.opts);
      if (normKind === 'friend_kiosk') return buildFriendKioskPanelHtml(meta.opts);
      if (normKind === 'bazaar') return buildBazaarPanelHtml(meta.opts);
      if (normKind === 'gallery') return buildGalleryPanelHtml(meta.opts);
      if (normKind === 'store') return buildStorePanelHtml(meta.opts);
      if (normKind === 'neighbor') return buildNeighborPanelHtml(meta.opts);
      if (normKind === 'tree_harvest') return buildTreeHarvestHtml();
      return '';
    }
    claimMountContainer(el, meta);
    return rerenderMounted(el, meta);
  }

  function mountHomeGardenSlot(containerEl, opts) {
    return mountView('home_garden', containerEl, opts || {});
  }

  function renderFriendKioskPanel(containerEl, padIdxOrOpts) {
    const opts = typeof padIdxOrOpts === 'number'
      ? { padIdx: padIdxOrOpts }
      : (padIdxOrOpts || {});
    return mountView('friend_kiosk', containerEl, opts);
  }

  function renderPadPanel(containerEl, padIdxOrOpts) {
    const opts = typeof padIdxOrOpts === 'number'
      ? { padIdx: Math.max(0, Math.min(NUM_GARDEN_PADS - 1, padIdxOrOpts)), subView: 'pad' }
      : Object.assign({ subView: 'pad' }, padIdxOrOpts || {});
    return mountView('pad', containerEl, opts);
  }

  function renderForgePanel(containerEl, opts) {
    const safeOpts = opts || {};
    if (safeOpts.forgeTab || safeOpts.tab) {
      runtime.forgeActiveTab = (safeOpts.forgeTab || safeOpts.tab) === 'classic' ? 'classic' : 'pet_forge';
    }
    return mountView('forge', containerEl, safeOpts);
  }

  function renderBazaarPanel(containerEl, opts) {
    const safeOpts = opts || {};
    if (safeOpts.stallId === 'stall_blueprint') runtime.bazaarDraft.wantItem = 'blueprint';
    else if (safeOpts.stallId === 'stall_amber') runtime.bazaarDraft.wantItem = 'amber';
    else if (safeOpts.stallId === 'stall_potion') runtime.bazaarDraft.wantItem = 'potion';
    return mountView('bazaar', containerEl, safeOpts);
  }

  function renderGalleryPanel(containerEl, opts) {
    const safeOpts = typeof opts === 'string' ? { tab: opts } : (opts || {});
    if (safeOpts.tab) {
      runtime.galleryActiveTab = safeOpts.tab === 'auction' ? 'auction' : 'exhibits';
    }
    return mountView('gallery', containerEl, safeOpts);
  }

  function openGalleryDialogue(optsOrTab = {}) {
    const entity = typeof optsOrTab === 'string'
      ? { kind: 'gallery_curator', tab: optsOrTab }
      : Object.assign({ kind: 'gallery_curator' }, optsOrTab || {});
    return openDialogueForEntity(entity);
  }

  function renderStorePanel(containerEl, opts) {
    const safeOpts = opts || {};
    if (safeOpts.tier || safeOpts.tierFilter) {
      setStoreTierFilter(safeOpts.tier || safeOpts.tierFilter, { silentRefresh: true });
    }
    return mountView('store', containerEl, safeOpts);
  }

  function renderNeighborPanel(containerEl, neighborIdOrOpts) {
    const opts = typeof neighborIdOrOpts === 'string'
      ? { neighborId: neighborIdOrOpts }
      : (neighborIdOrOpts || {});
    return mountView('neighbor', containerEl, opts);
  }

  function renderTreeHarvestBar(containerEl) {
    return mountView('tree_harvest', containerEl, {});
  }

  // --------------------------------------------------------------------------
  // 9. SMOOTH COZY 2.5D PORTRAIT DIALOGUE SPECS (`window.OasisDialogue`)
  // --------------------------------------------------------------------------
  function getDialogueSpecForEntity(entity = {}) {
    const kind = entity.kind || 'pad';

    if (kind === 'home_garden' || kind === 'workshop_garden' || kind === 'dept_garden') {
      return {
        speaker: '🌱 本部门共育果圃 & 步行串门集章护照',
        portrait: 'sprites/portrait_artisan.webp',
        lines: [
          '「每天照料收取本部门共育果圃可得 +2🪵木头 +2🍃叶子 +20✨星光！从基地右上角藤蔓拱门走出去，即可过石桥逛遍 6 大兄弟部门特色果园集章领礼盒！」',
        ],
        mountCallback(panelEl) {
          mountHomeGardenSlot(panelEl);
        },
      };
    }

    if (kind === 'workshop_carpenter') {
      const rec = getBestWorkshopRecommendation();
      const targetPad = typeof rec.padIdx === 'number' ? rec.padIdx : 0;
      return {
        speaker: '📐 鲁班管家·水獭大匠',
        portrait: 'sprites/portrait_artisan.webp',
        lines: [
          rec.summary,
        ],
        mountCallback(panelEl) {
          renderPadPanel(panelEl, targetPad);
        },
      };
    }

    if (kind === 'pad' || kind === 'friend_kiosk') {
      const idx = typeof entity.padIdx === 'number' ? entity.padIdx : 0;
      const info = getPadInfo(idx);
      if (info.slot && (info.slot.buildingId === 'skill_plot' || info.slot.plantedSkill)) {
        const ps = info.slot.plantedSkill || {};
        if (info.slot.isSharedFromPeer) {
          const ownerLabel = humanize(info.slot.ownerName || ps.authorName || '绿洲队友');
          return {
            speaker: `🌱 ${idx + 1}号队友共创灵田 · 《${humanize(ps.title || '共创作品')}》（${ownerLabel}）`,
            portrait: 'sprites/portrait_artisan.webp',
            lines: [
              `小熊猫木匠指着绿意盎然的共创灵田：「这是队友【${ownerLabel}】种在咱们部门田里的《${humanize(ps.title || '共创作品')}》！点下方可一键下载 .zip 复用（+15✨），也能帮他浇水增产（+10✨）哟！」`,
            ],
            mountCallback(panelEl) {
              renderPadPanel(panelEl, idx);
            },
          };
        }
        return {
          speaker: `📦 ${idx + 1}号作品田地 · 《${humanize(ps.title || '我的实用工具包')}》`,
          portrait: 'sprites/portrait_artisan.webp',
          lines: [
            `小熊猫木匠笑着指了指木框田地：「你上传的作品正在这儿生长建材呢（${ps.yieldLabel || '+1🍃叶子 +1💧露水'}）！随时可以一键收获建材、下载源码包 (.zip) 或腾出空地！」`,
          ],
          mountCallback(panelEl) {
            renderPadPanel(panelEl, idx);
          },
        };
      }
      if (kind === 'friend_kiosk' || (info.building && info.building.id === 'friend_kiosk')) {
        return {
          speaker: `💌 同心信物小铺（Lv.${info.slot ? info.slot.level : 1}）`,
          portrait: 'sprites/portrait_artisan.webp',
          lines: [
            `小熊猫木匠笑着递来红绳木牌：「亲手盖好的同心信物小铺开张啦！用 1🪵木头 + 1🍃新鲜叶子 + 25✨星光 就能兑一枚【🤝 同心信物】，带回大厅送给同事就能结为专属好友、全图看见他的名牌！」`,
          ],
          mountCallback(panelEl) {
            renderPadPanel(panelEl, idx);
          },
        };
      }
      if (info.building) {
        return {
          speaker: `${info.building.icon} ${humanize(info.building.name)}（Lv.${info.slot.level}）`,
          portrait: 'sprites/portrait_artisan.webp',
          lines: [
            `小熊猫木匠擦了擦护目镜：「这栋小工坊正以每小时 +${info.rate}✨ 的速度给你攒星光呢${info.synergyBonusPct > 0 ? `（挨着好搭档还多赚了 +${info.synergyBonusPct}%）` : ''}！要用它的专属工具，还是继续升级？」`,
          ],
          mountCallback(panelEl) {
            renderPadPanel(panelEl, idx);
          },
        };
      }
      return {
        speaker: `🔨 小熊猫木匠·阿鲁（${humanize(info.padMeta.label)}）`,
        portrait: 'sprites/portrait_artisan.webp',
        lines: [
          '「这块木框空地既能用木头叶子盖一座团队小工坊攒 ✨星光，也能直接把你的 Skill / 文档拖进来种进田地收获建材！」',
        ],
        mountCallback(panelEl) {
          renderPadPanel(panelEl, idx);
        },
      };
    }

    if (kind === 'alchemy_anvil') {
      return {
        speaker: '🔥 AI 灵宠工坊 & 星光守护上限升阶（小熊猫大匠）',
        portrait: 'sprites/portrait_artisan.webp',
        lines: [
          '「灵宠驻守本部门工坊为你巡园护宝（Lv.1:5✨ → Lv.2:10✨ → Lv.3:20✨ → Lv.4:30✨），上传新作品自动升阶提上限并续满 24h 守护灵力，也可随时喂灵粮免费续满 24h！」',
        ],
        mountCallback(panelEl) {
          renderForgePanel(panelEl, { forgeTab: entity.forgeTab || entity.tab });
        },
      };
    }

    if (kind === 'gallery_curator' || kind === 'gallery_frame' || kind === 'gallery') {
      const initialTab = entity.tab || (kind === 'gallery_frame' ? 'exhibits' : 'exhibits');
      const focusId = entity.exhibitId || (kind === 'gallery_frame' ? entity.id : '');
      return {
        speaker: '🦊 银狐首席鉴赏官 · 维克多（知识画廊 · Agent 星级标准）',
        portrait: 'sprites/portrait_curator.webp',
        lines: [
          '「欢迎踏入东北门【知识画廊】！本馆已对接 Agent 1~5⭐ 星级评测标准（指令清晰度、跨组复用度、安全护栏与 Eval 完备度），不唯下载量论英雄，小众垂类精品同等获评五星，随时一键下载 .zip 复用！」',
        ],
        mountCallback(panelEl) {
          renderGalleryPanel(panelEl, { tab: initialTab, exhibitId: focusId });
        },
      };
    }

    if (kind === 'wandering_merchant' || kind === 'bazaar_merchant' || kind === 'bazaar_board' || String(kind).startsWith('stall_')) {
      const initialTab = entity.tab || (kind === 'bazaar_board' || String(kind).startsWith('stall_') ? 'swap' : 'ai_works');
      return {
        speaker: '🏪 掌柜老墨 · 部门作品货架栏 & 材料换物摊',
        portrait: 'sprites/portrait_merchant.webp',
        lines: [
          '「客官来啦！咱这【🏪 部门作品货架栏】容量无限，全组六七十位同事传再多 .zip / .md / Skill 都装得下、永不丢件！上传即同步户外空展台并帮你的灵宠升阶提上限，看中哪件直接一键下载复用！」',
        ],
        mountCallback(panelEl) {
          renderBazaarPanel(panelEl, { tab: initialTab, stallId: entity.id || entity.stallId });
        },
      };
    }

    if (kind === 'kopitiam_bar' || kind === 'royal_store' || kind === 'palace_store') {
      const feat = getTodayFeaturedVoucher();
      const goods = getStoreGoods();
      const pFlag = pickPrimaryGoalGood(goods);
      const aFlag = pickAnnualGoalGood(goods);
      const pLabel = pFlag ? `${pFlag.icon} ${sanitizeVisibleBadgeText(humanize(pFlag.goalLabel || pFlag.name))}` : '🎧 旗舰主动降噪耳机';
      const aLabel = aFlag ? `${aFlag.icon} ${sanitizeVisibleBadgeText(humanize(aFlag.goalLabel || aFlag.name))}` : '🎉 团队年度礼遇基金券';
      return {
        speaker: '👑 南门·皇家星光珍宝殿（品牌周边管家·林叔）',
        portrait: 'sprites/portrait_barista.webp',
        lines: [
          `「欢迎光临珍宝殿！日常茶饮小物 🌱 1阶即可秒兑（今日补贴款【${feat.icon} ${feat.name}】立减 30✨ 仅 ✨${feat.finalCost}）；精选周边与 ${pLabel}（🌟 需 2阶·巧匠）、${aLabel}（👑 需 3阶·宗师）统一发放一次性匿名兑换码（ANON-OASIS-XXXX），去行政前台或周边台免实名直接领奖！」`,
        ],
        mountCallback(panelEl) {
          renderStorePanel(panelEl, { tab: 'goods' });
        },
      };
    }

    if (kind === 'neighbor_plot' || kind === 'neighbor_distiller' || kind === 'neighbor_signpost' || kind === 'neighbor_note_board') {
      const targetDept = getNeighborDeptById(entity.deptId || entity.neighborId) || getActiveNeighborDept();
      const initialTab = kind === 'neighbor_note_board'
        ? 'notes'
        : (kind === 'neighbor_signpost'
            ? 'board'
            : (kind === 'neighbor_distiller' ? 'playbooks' : 'garden'));
      const lineText = kind === 'neighbor_distiller'
        ? `📚 镇台向导鹅「${targetDept.gooseName}」拍拍翅膀：「全司 14 大部门共创展台共攒了 ${NEIGHBOR_DEPTS.length * 3} 套实战秘籍（本展台 3 套）！点一下就能抄回你的 D-08 工位星标夹，每套首抄还奖 +15✨ 积分哦！」`
        : targetDept.gooseLine;
      return {
        speaker: `${targetDept.flag} ${targetDept.deptName} · ${targetDept.gardenName}（🦢${targetDept.gooseName}）`,
        portrait: 'sprites/portrait_goose.webp',
        lines: [
          lineText,
        ],
        mountCallback(panelEl) {
          renderNeighborPanel(panelEl, { deptId: targetDept.id, tab: initialTab });
        },
      };
    }

    return null;
  }

  function openDialogueForEntity(entity) {
    if (entity && String(entity.kind || '').startsWith('neighbor_')) {
      recordGardenDeptVisit(
        entity.deptId || entity.neighborId || (getState() && getState().activeNeighborDeptId) || 'dept_agent',
        { silentRefresh: true, silent: true }
      );
    }
    const spec = getDialogueSpecForEntity(entity);
    if (!spec) return false;
    if (global.OasisDialogue && typeof global.OasisDialogue.open === 'function') {
      playSfx('dialogue_open');
      global.OasisDialogue.open(spec);
      return true;
    }
    return false;
  }

  function bindStateBus() {
    hydrateV26StorageOnce();
    restoreOwnPlantedPadsIfWiped();
    const ds = getDS();
    installFrictionlessFriendAddShim(ds);
    if (!ds || typeof ds.on !== 'function') return;
    lastObservedSgtDate = nowSgtYmdStr();
    const bgOpts = { debounce: true };
    ds.on('points:changed', () => {
      refreshAllLiveStarlightBadges();
      pruneAndRefreshContainers('store', bgOpts);
      pruneAndRefreshContainers('bazaar', bgOpts);
      pruneAndRefreshContainers('forge', bgOpts);
    });
    ds.on('state:changed', () => {
      refreshAllLiveStarlightBadges();
    });
    ds.on('myDept:changed', () => {
      pruneAndRefreshContainers('pad', bgOpts);
      pruneAndRefreshContainers('home_garden', bgOpts);
      pruneAndRefreshContainers('neighbor', bgOpts);
    });
    ds.on('economy:tick', () => {
      syncMidnightRollover();
      restoreOwnPlantedPadsIfWiped();
      refreshAllLiveStarlightBadges();
      pruneAndRefreshContainers('pad', bgOpts);
      pruneAndRefreshContainers('store', bgOpts);
    });
    ds.on('date:changed', payload => {
      syncMidnightRollover(payload && payload.dateKey);
    });
    ds.on('daily:rollover', payload => {
      syncMidnightRollover(payload && payload.dateKey);
    });
    ds.on('tree:modeChanged', () => {
      pruneAndRefreshContainers('tree_harvest', bgOpts);
      pruneAndRefreshContainers('neighbor', bgOpts);
    });
    ds.on('tree:feedbackSubmitted', () => {
      pruneAndRefreshContainers('store', bgOpts);
      pruneAndRefreshContainers('bazaar', bgOpts);
    });
    ds.on('climate:actionRecorded', () => {
      pruneAndRefreshContainers('store', bgOpts);
      pruneAndRefreshContainers('bazaar', bgOpts);
    });
    ds.on('climate:statsUpdated', () => {
      pruneAndRefreshContainers('store', bgOpts);
      pruneAndRefreshContainers('bazaar', bgOpts);
    });
    ds.on('ai:workflowUploaded', () => {
      pruneAndRefreshContainers('bazaar', bgOpts);
      pruneAndRefreshContainers('store', bgOpts);
    });
    ds.on('ai:workflowReused', () => {
      pruneAndRefreshContainers('bazaar', bgOpts);
      pruneAndRefreshContainers('store', bgOpts);
    });
    ds.on('pizza:levelUpgraded', () => {
      pruneAndRefreshContainers('bazaar', bgOpts);
      pruneAndRefreshContainers('store', bgOpts);
    });
    ds.on('pizza:levelChanged', () => {
      pruneAndRefreshContainers('bazaar', bgOpts);
      pruneAndRefreshContainers('store', bgOpts);
    });
    ds.on('pizza:roleChanged', () => {
      pruneAndRefreshContainers('bazaar', bgOpts);
      pruneAndRefreshContainers('gallery', bgOpts);
      pruneAndRefreshContainers('store', bgOpts);
    });
    ds.on('gallery:updated', () => {
      pruneAndRefreshContainers('gallery', bgOpts);
      pruneAndRefreshContainers('bazaar', bgOpts);
      pruneAndRefreshContainers('store', bgOpts);
    });
    ds.on('gallery:appraised', () => {
      pruneAndRefreshContainers('gallery', bgOpts);
      pruneAndRefreshContainers('bazaar', bgOpts);
      pruneAndRefreshContainers('store', bgOpts);
    });
    ds.on('gallery:exhibitReused', () => {
      pruneAndRefreshContainers('gallery', bgOpts);
      pruneAndRefreshContainers('store', bgOpts);
    });
    ds.on('pet:forged', () => {
      pruneAndRefreshContainers('forge', bgOpts);
      pruneAndRefreshContainers('pad', bgOpts);
      pruneAndRefreshContainers('neighbor', bgOpts);
    });
    ds.on('pet:updated', () => {
      pruneAndRefreshContainers('forge', bgOpts);
      pruneAndRefreshContainers('pad', bgOpts);
      pruneAndRefreshContainers('neighbor', bgOpts);
    });
    ds.on('workshop:homeGardenHarvested', () => {
      pruneAndRefreshContainers('home_garden', bgOpts);
      pruneAndRefreshContainers('pad', bgOpts);
      pruneAndRefreshContainers('store', bgOpts);
    });
    ds.on('workshop:deptChanged', () => {
      runtime.myPlantedPads = Object.create(null);
      runtime.myPlantedPadsDeptId = resolveMyHomeDeptIdSafe();
      pruneAndRefreshContainers('home_garden', bgOpts);
      pruneAndRefreshContainers('pad', bgOpts);
      pruneAndRefreshContainers('neighbor', bgOpts);
    });
    ds.on('dept:changed', () => {
      runtime.myPlantedPads = Object.create(null);
      runtime.myPlantedPadsDeptId = resolveMyHomeDeptIdSafe();
      pruneAndRefreshContainers('home_garden', bgOpts);
      pruneAndRefreshContainers('pad', bgOpts);
      pruneAndRefreshContainers('neighbor', bgOpts);
    });
    ds.on('coop:padsUpdated', () => {
      restoreOwnPlantedPadsIfWiped();
      pruneAndRefreshContainers('pad', bgOpts);
      pruneAndRefreshContainers('home_garden', bgOpts);
    });
    ds.on('coop:sharedPadsSynced', () => {
      restoreOwnPlantedPadsIfWiped();
      pruneAndRefreshContainers('pad', bgOpts);
      pruneAndRefreshContainers('home_garden', bgOpts);
    });
    ds.on('coop:raidRecorded', () => {
      pruneAndRefreshContainers('neighbor', bgOpts);
    });
    ds.on('coop:snapshot', () => {
      restoreOwnPlantedPadsIfWiped();
      pruneAndRefreshContainers('pad', bgOpts);
    });
    ds.on('scene:switched', () => {
      restoreOwnPlantedPadsIfWiped();
    });
    ds.on('map:changed', () => {
      restoreOwnPlantedPadsIfWiped();
    });
    ds.on('astral:started', () => pruneAndRefreshContainers('neighbor', bgOpts));
    ds.on('astral:ended', () => pruneAndRefreshContainers('neighbor', bgOpts));
    ds.on('neighbor:deptChanged', payload => {
      if (runtime.switchingDeptGuard) return;
      if (payload && payload.deptId) {
        runtime.visitedGardenDepts.add(resolveNeighborDeptKey(payload.deptId) || 'dept_search');
        mountedContainers.forEach(meta => {
          if (meta.kind === 'neighbor') {
            meta.opts = Object.assign({}, meta.opts, { deptId: payload.deptId });
          }
        });
      }
      pruneAndRefreshContainers('neighbor', bgOpts);
      pruneAndRefreshContainers('home_garden', bgOpts);
      pruneAndRefreshContainers('pad', bgOpts);
    });
    ds.on('neighbor:deptVisited', payload => {
      if (payload && payload.deptId) {
        const k = resolveNeighborDeptKey(payload.deptId);
        if (k) runtime.visitedGardenDepts.add(k);
      }
      pruneAndRefreshContainers('neighbor', bgOpts);
      pruneAndRefreshContainers('home_garden', bgOpts);
      pruneAndRefreshContainers('pad', bgOpts);
    });
    ds.on('neighbor:passportUpdated', () => {
      pruneAndRefreshContainers('neighbor', bgOpts);
      pruneAndRefreshContainers('home_garden', bgOpts);
      pruneAndRefreshContainers('pad', bgOpts);
    });
    ds.on('neighbor:passportClaimed', () => {
      runtime.gardenPassportClaimed = true;
      pruneAndRefreshContainers('neighbor', bgOpts);
      pruneAndRefreshContainers('home_garden', bgOpts);
      pruneAndRefreshContainers('pad', bgOpts);
    });
    ds.on('neighbor:coopUpdated', () => pruneAndRefreshContainers('neighbor', bgOpts));
    ds.on('neighbor:coopClaimed', () => {
      runtime.coopBasket.claimed = true;
      runtime.coopBasket.progress = 100;
      pruneAndRefreshContainers('neighbor', bgOpts);
    });
    ds.on('neighbor:honorGiftClaimed', payload => {
      if (payload && payload.deptId) runtime.honoredGardenDepts.add(payload.deptId);
      pruneAndRefreshContainers('neighbor', bgOpts);
    });
    ds.on('dept:honorClaimed', payload => {
      if (payload && payload.deptId) runtime.honoredGardenDepts.add(payload.deptId);
      pruneAndRefreshContainers('neighbor', bgOpts);
    });
    ds.on('neighbor:blessingClaimed', payload => {
      if (payload && payload.dateKey) runtime.dailyGardenBlessingDate = payload.dateKey;
      pruneAndRefreshContainers('neighbor', bgOpts);
    });
    ds.on('friend:tokenCrafted', () => {
      pruneAndRefreshContainers('pad', bgOpts);
      pruneAndRefreshContainers('forge', bgOpts);
      pruneAndRefreshContainers('friend_kiosk', bgOpts);
    });
    ds.on('friend:added', () => {
      pruneAndRefreshContainers('pad', bgOpts);
      pruneAndRefreshContainers('forge', bgOpts);
      pruneAndRefreshContainers('friend_kiosk', bgOpts);
    });
    ds.on('voucher:updated', () => pruneAndRefreshContainers('store', bgOpts));
    ds.on('voucher:added', () => pruneAndRefreshContainers('store', bgOpts));
    ds.on('store:goalPinned', payload => {
      if (runtime.pinningGoalGuard) return;
      if (payload && payload.goodId) {
        runtime.storeGoalId = String(payload.goodId);
      }
      pruneAndRefreshContainers('store', bgOpts);
    });
    ds.on('save:imported', () => {
      runtime.redeemedVouchers = [];
      runtime.stolenDepts.clear();
      runtime.storeActionGateBlock = null;
      dismissActionGateToast();
      const st = getState();
      runtime.storeGoalId = (st && typeof st.pinnedStoreGoalId === 'string' && st.pinnedStoreGoalId) || '';
      const rawCp = st && st.copiedPlaybookIds;
      const cpList = Array.isArray(rawCp)
        ? rawCp
        : (rawCp && typeof rawCp === 'object' ? Object.keys(rawCp).filter(k => rawCp[k]) : []);
      runtime.copiedNeighborPlaybooks = new Set(cpList.map(normalizePlaybookId).filter(Boolean));
      const rawRw = st && st.reusedAiWorkflowIds;
      const rwList = Array.isArray(rawRw)
        ? rawRw
        : (rawRw && typeof rawRw === 'object' ? Object.keys(rawRw).filter(k => rawRw[k]) : []);
      runtime.reusedAiWorkflowIds = new Set(rwList.filter(Boolean));
      const rawHon = st && st.honoredGardenDepts;
      const honList = Array.isArray(rawHon)
        ? rawHon
        : (rawHon && typeof rawHon === 'object'
            ? Object.keys(rawHon).filter(k => (typeof rawHon[k] === 'object' ? Boolean(rawHon[k] && rawHon[k].claimed) : Boolean(rawHon[k])))
            : []);
      runtime.honoredGardenDepts = new Set(honList.map(resolveNeighborDeptKey).filter(Boolean));
      const rawVp = st && st.visitedGardenDepts;
      const vpList = Array.isArray(rawVp)
        ? rawVp
        : (rawVp && typeof rawVp === 'object' ? Object.keys(rawVp).filter(k => rawVp[k]) : []);
      runtime.visitedGardenDepts = new Set(vpList.map(resolveNeighborDeptKey).filter(Boolean));
      runtime.gardenPassportClaimed = Boolean(st && st.gardenPassportClaimed);
      const b = st && st.deptCoopBasket && typeof st.deptCoopBasket === 'object' ? st.deptCoopBasket : null;
      runtime.coopBasket.progress = b ? Math.max(0, Math.min(100, Number(b.progress || 0))) : 35;
      runtime.coopBasket.claimed = Boolean(b && b.claimed);
      runtime.coopBasket.contributedDepts = new Set(b && Array.isArray(b.contributedDepts) ? b.contributedDepts : ['dept_search']);
      runtime.coopBasket.actionKeys.clear();
      runtime.patrolBonusDate = (st && st.lastWorkshopPatrolDate) || '';
      runtime.dailyGardenBlessingDate = (st && st.dailyGardenBlessingDate) || '';
      runtime.homeGardenHarvestDate = (st && (st.homeGardenHarvestDate || st.lastHomeGardenHarvestDate)) || '';
      runtime.appraisedPizzaLevel = (st && st.pizzaLevel) ? normalizePizzaLevel(st.pizzaLevel) : null;
      runtime.customAiPet = (st && st.customAiPet) || null;
      runtime.reusedGalleryIds = new Set(
        Array.isArray(st && st.reusedGalleryExhibitIds) ? st.reusedGalleryExhibitIds : []
      );
      pruneAndRefreshContainers();
    });
    ds.on('state:reset', () => {
      runtime.pendingMatchTimers.forEach(t => clearTimeout(t));
      runtime.pendingMatchTimers.clear();
      if (runtime.treeRegrowTimer) {
        clearTimeout(runtime.treeRegrowTimer);
        runtime.treeRegrowTimer = null;
      }
      if (runtime.refreshDebounceTimer) {
        clearTimeout(runtime.refreshDebounceTimer);
        runtime.refreshDebounceTimer = null;
      }
      if (runtime.pendingRefreshKinds) runtime.pendingRefreshKinds.clear();
      if (runtime.bundleFilesCache) runtime.bundleFilesCache.clear();
      runtime.lastDownloadedZip = null;
      dismissActionGateToast();
      runtime.boostCooldownUntil = 0;
      runtime.copiedNeighborPrompts.clear();
      runtime.copiedNeighborPlaybooks.clear();
      runtime.reusedAiWorkflowIds = new Set();
      runtime.dailyAiUploadDate = '';
      runtime.dailyAiUploadCount = 0;
      runtime.dailyAiReuseDate = '';
      runtime.dailyAiReuseCount = 0;
      runtime.fallbackClimateActions = 0;
      runtime.storeActionGateBlock = null;
      runtime.merchantRoleFilter = 'all';
      runtime.aiUploadDraft = { role: 'ProdBuilder', title: '', body: '', fileMeta: null };
      runtime.appraisedPizzaLevel = null;
      runtime.aiAppraisalLoading = false;
      runtime.lastMerchantAppraisal = null;
      runtime.galleryActiveTab = 'exhibits';
      runtime.galleryRoleFilter = 'all';
      runtime.galleryDraft = { role: 'Architect', title: '', content: '', fileMeta: null };
      runtime.galleryLoading = false;
      runtime.lastGalleryVerdict = null;
      runtime.lastGalleryNotice = '';
      runtime.localGalleryExhibits = [];
      runtime.reusedGalleryIds = new Set();
      runtime.forgeActiveTab = 'pet_forge';
      runtime.petForgeDraft = '';
      runtime.petForgeLoading = false;
      runtime.customAiPet = null;
      runtime.lastPetForgeNotice = '';
      runtime.honoredGardenDepts.clear();
      runtime.visitedGardenDepts = new Set();
      runtime.gardenPassportClaimed = false;
      runtime.selectedPlaybookByDept = {};
      runtime.playbookFilter = 'all';
      runtime.stolenDepts.clear();
      runtime.neighborNotes = {};
      runtime.neighborNoteDraft = '';
      runtime.coopBasket = {
        progress: 35,
        contributedDepts: new Set(['dept_search']),
        actionKeys: new Set(),
        claimed: false,
      };
      runtime.patrolBonusDate = '';
      runtime.dailyGardenBlessingDate = '';
      runtime.homeGardenHarvestDate = '';
      runtime.bazaarMatFilter = 'all';
      runtime.swapSubMode = 'main';
      runtime.cozyLeafStallSold = false;
      runtime.storeTierFilter = 'all';
      runtime.storeGoalId = '';
      runtime.voucherFilter = 'all';
      runtime.redeemedVouchers = [];
      runtime.shieldSimMode = 'auto';
      runtime.lastBazaarNotice = '';
      runtime.lastWorkshopNotice = '';
      runtime.lastHomeGardenNotice = '';
      runtime.lastStoreNotice = '';
      runtime.lastNeighborNotice = '';
      pruneAndRefreshContainers();
    });
  }

  if (getDS()) {
    bindStateBus();
  } else if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', bindStateBus, { once: true });
  }

  function getMemoryDiagnostics() {
    Array.from(mountedContainers.keys()).forEach(el => {
      if (!isOwnedActiveContainer(el)) mountedContainers.delete(el);
    });
    const st = getState();
    const orderCount = (st && Array.isArray(st.marketOrders)) ? st.marketOrders.length : 0;
    const rcptCount = (st && Array.isArray(st.tradeReceipts)) ? st.tradeReceipts.length : 0;
    const sharedAiCount = (st && Array.isArray(st.sharedAiWorkflows)) ? st.sharedAiWorkflows.length : 0;
    const voucherCount = runtime.redeemedVouchers.length;
    const galleryLocalCount = runtime.localGalleryExhibits.length;
    const zeroUnboundedGrowth = (
      mountedContainers.size <= 16 &&
      runtime.pendingMatchTimers.size <= 24 &&
      orderCount <= 24 &&
      rcptCount <= 12 &&
      sharedAiCount <= 600 &&
      voucherCount <= 48 &&
      galleryLocalCount <= 24
    );
    const summary = `v26.0 无限货架栏·11部门直达·Agent星级标准·灵宠守护上限升阶·零丢件内核健康 · 活跃挂载 ${mountedContainers.size} · 连通挂单池 ${orderCount}`;
    return attachSafeStringify({
      version: '26.0.0',
      mountedContainersCount: mountedContainers.size,
      pendingMatchTimersCount: runtime.pendingMatchTimers.size,
      marketOrdersCount: orderCount,
      tradeReceiptsCount: rcptCount,
      sharedAiWorkflowsCount: sharedAiCount,
      cachedVouchersCount: voucherCount,
      localGalleryExhibitsCount: galleryLocalCount,
      zeroUnboundedGrowth,
      summary,
      message: summary,
    });
  }

  // --------------------------------------------------------------------------
  // 10. EXPORT `window.DioramaEconomy` (v26.0 Unlimited Store Shelf, 14-Dept Teleport, Agent Star Standard & Pet Guard Cap)
  // --------------------------------------------------------------------------
  const DioramaEconomy = {
    version: '27.0.0',
    NUM_GARDEN_PADS,
    DEPT_FARMS_11,
    FARM_16_PLOTS,
    MAT_IDS,
    TRADABLE_IDS,
    ALCHEMY_RECIPES,
    BAZAAR_MAT_FILTERS,
    PIZZA_ROLES,
    PIZZA_LEVEL_ORDER,
    PIZZA_LEVEL_META,
    HIGH_SCORE_DEMO_TEMPLATES,
    GALLERY_TEST_PRESETS,
    FALLBACK_GALLERY_EXHIBITS,
    BUILTIN_PIXEL_PETS,
    PET_FORGE_CHIPS,
    PET_AURA_SWATCHES,
    PET_GAIT_PRESETS,
    FALLBACK_AI_WORKFLOW_ITEMS,
    STORE_TIERS,
    CANONICAL_STORE_GOODS,
    FEATURED_VOUCHER_ROTATION,
    NEIGHBOR_DEPTS,
    SIX_NEIGHBOR_DEPTS: NEIGHBOR_DEPTS,
    FOURTEEN_NEIGHBOR_DEPTS: NEIGHBOR_DEPTS,
    NEIGHBOR_PLAYBOOKS,
    NEIGHBOR_DEPT_RECIPES: NEIGHBOR_PLAYBOOKS,
    DEPT_HONOR_GIFT_MAT,
    DEPT_BLESSING_PLAQUES,
    get ITEMS() { return (getDS() && getDS().ITEMS) || FALLBACK_ITEMS; },
    get BUILDINGS() { return getBuildingsMap(); },
    get STORE_GOODS() { return getStoreGoods(); },
    get AI_WORKFLOW_ITEMS() { return getAiWorkflowItems('all'); },
    get SHELF_WORKS() { return getShelfWorks('all', ''); },
    get GALLERY_EXHIBITS() { return getGalleryExhibitsList('all'); },

    getShelfWorks,
    ratePeerSkillWork,
    verifyOriginalSkillBeforeUpload,
    recordSkillDownloadFingerprint: recordSkillDownloadFingerprintSafe,
    syncShelfWorksFromServer,
    syncAgentRatingStandardApi,
    feedPetVitality,
    getPetGuardQuotaSummary: getPetGuardQuotaSummarySafe,
    restoreOwnPlantedPadsIfWiped,

    verifyIronLaw,
    getMemoryDiagnostics,
    getGovernanceNotice: getGovernanceNoticeSafe,
    safeCopy,
    getLastCopiedText: () => lastCopiedCache,
    getLastDownloadedZip: () => runtime.lastDownloadedZip,
    syncMidnightRollover,
    handleMidnightRollover: syncMidnightRollover,
    claimTreeMaterials,
    harvestTreeMaterials: claimTreeMaterials,

    plantSkillIntoEmptyPad,
    harvestSkillPlotPad,
    buildZipUint8Array,
    buildZipBlob,
    triggerZipDownload,
    buildAssetFiles,
    triggerLocalSkillBundleDownload,
    downloadSkillZipBundle,
    downloadSharedPadSkill,
    waterSharedPadSkill,

    getPadInfo,
    getUpgradeCost,
    previewPadSynergy,
    getBestWorkshopRecommendation,
    applyBestWorkshopRecommendation,
    applyLubanRecommendation: applyBestWorkshopRecommendation,
    adoptLubanRecommendation: applyBestWorkshopRecommendation,
    executeWorkshopRecommendation: applyBestWorkshopRecommendation,
    constructOnPad,
    buildOnPad: constructOnPad,
    buildOrUpgradePad,
    upgradePad,
    demolishPad,
    collectBuildingPoints,
    collectPoints: collectBuildingPoints,
    collectYield: collectBuildingPoints,
    patrolAndCollectWorkshop,
    harvestAllWorkshop: patrolAndCollectWorkshop,
    transmute,
    transmuteAmber,
    transmuteBlueprint,
    transmuteDew,
    extractCleanPetNameFromPrompt,
    findBuiltinPixelPetByHint,
    getCustomAiPet: getActiveCustomAiPet,
    saveCustomAiPet: saveCustomAiPetSafe,
    forgeCustomAiPet: forgeCustomAiPetAction,
    tweakCustomAiPet,
    exportCustomAiPetZip,
    dispatchPetStealRaid,
    parsePetBundleFromFileMeta,
    hasBuiltFriendKiosk,
    craftFriendToken,
    exchangeFriendToken: craftFriendToken,
    addNpcFriend: addNpcFriendFrictionless,
    openPetDashboard: (opts) => global.OasisModules?.PetGardenAI?.openPetDashboard?.(opts),
    refreshAllLiveStarlightBadges,

    isHomeGardenHarvestedToday,
    harvestHomeDeptGarden: careAndHarvestHomeGarden,
    careAndHarvestHomeGarden,
    getActiveWorkshopDeptId,
    jumpWorkshopNeighborDept,
    setActiveWorkshopDept: jumpWorkshopNeighborDept,

    normalizePizzaRole,
    getPizzaRoleMeta,
    normalizePizzaLevel,
    getPizzaLevelMeta,
    getCurrentPizzaLevel,
    getTierProgress: getTierProgressSafe,
    sanitizeVisibleBadgeText,
    makeAnonymousClaimCode,
    attachSkillPackageFile: handleAssetFilePicked,
    clearSkillPackageFile,
    getAiWorkflowItems,
    isAiWorkflowReused,
    uploadAiWorkflow: uploadMerchantAiWorkflow,
    uploadMerchantAiWorkflow,
    submitMerchantAiAppraisal,
    appraiseMerchantWork: submitMerchantAiAppraisal,
    reuseAiWorkflow: reuseMerchantAiWorkflow,
    reuseMerchantAiWorkflow,
    recordClimateValueAction: recordClimateValueActionSafe,

    getGalleryExhibits: getGalleryExhibitsList,
    isGalleryExhibitReused,
    reuseGalleryExhibit: reuseGalleryExhibitAction,
    submitGalleryAuction,
    curateGallerySubmission: submitGalleryAuction,
    jumpToGallery,

    fillMarketOrder,
    acceptOrder: fillMarketOrder,
    tradeOrder: fillMarketOrder,
    bargainOrder,
    haggleOrder: bargainOrder,
    postMarketOrder,
    createMarketOrder: postMarketOrder,
    cancelMarketOrder,
    cancelOrder: cancelMarketOrder,
    getSmartBazaarSuggestions,
    quickSmartPostOrder,
    smartPostOrder: quickSmartPostOrder,
    getBazaarMatFilter,
    setBazaarMatFilter,
    getBazaarStalls,
    getFriendTokenMaterialHint,
    getTradeReceipts: () => (getState() && Array.isArray(getState().tradeReceipts) ? getState().tradeReceipts : []),

    getStoreGoods,
    getStarlightGachaConfig,
    getStarlightGachaState: getStarlightGachaStateSafe,
    rollStarlightGacha,
    openGachaHall,
    openGachaSanctuary: openGachaHall,
    gotoGachaSanctuaryMap,
    openGachaRevealOverlay,
    closeGachaRevealOverlay,
    openGachaDialogue: () => {
      if (global.OasisDialogue && typeof global.OasisDialogue.openPalaceMallDialogue === 'function') {
        global.OasisDialogue.openPalaceMallDialogue({ id: 'palace_concierge', kind: 'palace_mall', storeTab: 'gacha' }, { tab: 'gacha' });
        return true;
      }
      return openDialogueForEntity({ kind: 'royal_store', tab: 'gacha' });
    },
    getClimateActionCount,
    getStoreGoodEligibility,
    checkStoreGoodEligibility: getStoreGoodEligibility,
    getStoreTierFilter,
    setStoreTierFilter,
    getPinnedStoreGoal,
    pinStoreGoal,
    setStoreGoal: pinStoreGoal,
    redeemStore: redeemStoreItem,
    redeemStoreItem,
    getTodayFeaturedVoucher,
    getDailyFeaturedVoucher: getTodayFeaturedVoucher,
    redeemTodayFeaturedVoucher,
    redeemFeaturedVoucher: redeemTodayFeaturedVoucher,
    publishQuickBounty,
    getVoucherWallet,
    getRedeemedVouchers: getVoucherWallet,
    markVoucherUsed,
    toggleVoucherUsed: markVoucherUsed,
    getBoostCooldownLeftSec,
    jumpToNorthTreeForAction,
    jumpToEastMerchantForAction,
    showActionGateToast,
    dismissActionGateToast,
    goToWardrobe,

    getActiveNeighborDept,
    getNeighborDeptById,
    getAllNeighborDepts,
    getNeighborFarm16Plots,
    downloadNeighborPlotCrop,
    downloadSkillBundleZip: downloadSkillZipBundle,
    stealNeighborCrop: (deptId) => stealNeighbor({ deptId, skipClashPoints: true }),
    attemptNeighborSkillRaid: (opts = {}) => {
      const petAI = global.OasisModules && global.OasisModules.PetGardenAI;
      if (petAI && typeof petAI.attemptNeighborSkillRaid === 'function') {
        return petAI.attemptNeighborSkillRaid(opts);
      }
      return stealNeighbor({ deptId: opts.deptId || opts.targetDeptId });
    },
    teleportToDeptFarm,
    switchNeighborDept,
    stepNeighborDept,
    cycleNeighborDept: stepNeighborDept,
    getGardenPassportProgress,
    getPassportProgress: getGardenPassportProgress,
    recordGardenDeptVisit,
    stampGardenPassport: recordGardenDeptVisit,
    claimGardenPassportReward,
    claimPassportReward: claimGardenPassportReward,
    postNeighborNote,
    getNeighborNotes,
    canClaimDailyGardenBlessing,
    getDeptBlessingPlaques,
    hangNeighborBlessingPlaque,
    postNeighborBlessing: hangNeighborBlessingPlaque,
    pinGardenBlessing: hangNeighborBlessingPlaque,
    getDeptCoopBasketStatus,
    getDeptCoopBasket: getDeptCoopBasketStatus,
    contributeDeptCoopBasket,
    addDeptCoopProgress: contributeDeptCoopBasket,
    claimDeptCoopBasket,
    claimDeptCoopReward: claimDeptCoopBasket,
    isNeighborShieldActive,
    setShieldSimMode,
    getDualTrackLeaderboard,
    stealNeighbor,
    harvestNeighborOverflow: stealNeighbor,
    stealNeighborPrompt,
    copyNeighborPlaybook,
    copyNeighborRecipe: copyNeighborPlaybook,
    getNeighborPlaybooks,
    getDeptPlaybooks: getNeighborPlaybooks,
    getNeighborDeptRecipes: getNeighborPlaybooks,
    getAllNeighborPlaybooks,
    isPlaybookCopied,
    isDeptHonorClaimed,
    isDeptHonored: isDeptHonorClaimed,
    getDeptHonorStatus,
    getAllDeptHonorStatuses,
    claimDeptHonorGift,
    claimGooseHonorGift: claimDeptHonorGift,

    buildPadPanelHtml,
    buildHomeGardenPanelHtml,
    buildForgePanelHtml,
    buildFriendKioskPanelHtml,
    buildBazaarPanelHtml,
    buildWanderingMerchantHtml: buildBazaarPanelHtml,
    buildGalleryPanelHtml,
    buildStorePanelHtml,
    buildRoyalStorePanelHtml: buildStorePanelHtml,
    buildNeighborPanelHtml,
    buildTreeHarvestHtml,

    mountHomeGardenSlot,
    renderHomeGardenPanel: mountHomeGardenSlot,
    renderPadPanel,
    renderWorkshopPanel: renderPadPanel,
    renderWorkshopPadPanel: renderPadPanel,
    renderForgePanel,
    renderAlchemyPanel: renderForgePanel,
    renderFriendKioskPanel,
    renderBazaarPanel,
    mountBazaarSlot: renderBazaarPanel,
    renderWanderingMerchantPanel: renderBazaarPanel,
    mountWanderingMerchantSlot: renderBazaarPanel,
    renderGalleryPanel,
    mountGallerySlot: renderGalleryPanel,
    renderStorePanel,
    renderRoyalStorePanel: renderStorePanel,
    renderKopitiamPanel: renderStorePanel,
    openGachaStoreModal,
    openPalaceStoreModal: openGachaStoreModal,
    closeGachaStoreModal,
    forgeCustomAiPetAction,
    extractCleanPetNameFromPrompt,
    renderNeighborPanel,
    renderTreeHarvestBar,

    getDialogueSpecForEntity,
    openDialogueForEntity,
    openWorkshopPadDialogue: (padIdx = 0) => openDialogueForEntity({ kind: 'pad', padIdx }),
    openHomeGardenDialogue: () => openDialogueForEntity({ kind: 'home_garden' }),
    openForgeDialogue: () => openDialogueForEntity({ kind: 'alchemy_anvil' }),
    openBazaarDialogue: (mode = 'ai_works') => openDialogueForEntity({ kind: mode === 'post' ? 'bazaar_board' : 'wandering_merchant', tab: mode }),
    openWanderingMerchantDialogue: (tab = 'ai_works') => openDialogueForEntity({ kind: 'wandering_merchant', tab }),
    openGalleryDialogue,
    openStoreDialogue: () => openDialogueForEntity({ kind: 'royal_store' }),
    openRoyalStoreDialogue: () => openDialogueForEntity({ kind: 'royal_store' }),
    openNeighborDialogue: (neighborId = null) => openDialogueForEntity({ kind: 'neighbor_plot', neighborId }),
  };

  global.DioramaEconomy = DioramaEconomy;

  // Live refresh store & gacha panels whenever Admin Dashboard updates `/api/oasis/economy_config`
  if (global.DioramaState && typeof global.DioramaState.on === 'function') {
    global.DioramaState.on('economy:configUpdated', () => {
      pruneAndRefreshContainers('store', { debounce: true });
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
