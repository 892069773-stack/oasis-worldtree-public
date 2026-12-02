/**
 * modules/module_registry.js — Lightweight Zero-Overhead Coordinator (`window.OasisModules`)
 * Philosophy: "好玩不复杂" (Playful & Effortless — Clean, Zero-Build Modular Architecture)
 *
 * Safely coordinates and initializes all `window.OasisModules.*` feature modules once DOM,
 * `DioramaState`, and `DioramaEngine` are ready, isolating each module inside its own
 * `try/catch` health boundary and exposing `window.OasisModules.getHealthReport()` for QA.
 */
(function (global) {
  'use strict';

  const REGISTRY_VERSION = '24.0.0';
  const KNOWN_MODULES = Object.freeze([
    'Pathfinder',
    'QuickInteract',
    'StorybookArt',
    'GardenLootTrophies',
    'PetGardenAI',
    'CozyOnboarding',
    'OfficeZones',
    'LiveCoop',
  ]);

  const RESERVED_KEYS = new Set([
    'VERSION', 'KNOWN_MODULES', 'register', 'initModule', 'initAll', 'bootAll', 'getModule', 'getHealthReport',
  ]);

  const root = (global.OasisModules && typeof global.OasisModules === 'object')
    ? global.OasisModules
    : {};
  global.OasisModules = root;

  const healthRecords = new Map();
  let bootFinished = false;
  let bootScheduled = false;

  function buildContext(customCtx) {
    return Object.assign({
      state: global.DioramaState || null,
      engine: global.DioramaEngine || null,
      economy: global.DioramaEconomy || null,
      vfx: global.DioramaVFX || null,
      dialogue: global.OasisDialogue || null,
      modules: root,
    }, customCtx || {});
  }

  function resolveModuleVersion(mod) {
    if (!mod || typeof mod !== 'object') return '0.0.0';
    return String(mod.VERSION || mod.version || '24.0.0');
  }

  function discoverModuleNames() {
    const names = [...KNOWN_MODULES];
    Object.keys(root).forEach(key => {
      if (!RESERVED_KEYS.has(key) && !names.includes(key) && root[key] && typeof root[key] === 'object') {
        names.push(key);
      }
    });
    return names;
  }

  function initModule(name, customCtx) {
    const mod = root[name];
    if (!mod || typeof mod !== 'object') {
      return { name, loaded: false, version: null, status: 'missing', error: null };
    }
    const existing = healthRecords.get(name);
    if (existing && existing.initialized && existing.modRef === mod) {
      return { ...existing, modRef: undefined };
    }

    const t0 = (global.performance && typeof global.performance.now === 'function') ? global.performance.now() : Date.now();
    const version = resolveModuleVersion(mod);
    const initFn = typeof mod.init === 'function' ? mod.init : (typeof mod.boot === 'function' ? mod.boot : null);
    let status = 'ready';
    let errorMsg = null;

    if (initFn) {
      try {
        initFn.call(mod, buildContext(customCtx));
      } catch (err) {
        status = 'error';
        errorMsg = err && err.message ? String(err.message) : String(err);
      }
    }

    const t1 = (global.performance && typeof global.performance.now === 'function') ? global.performance.now() : Date.now();
    const record = {
      name,
      loaded: true,
      version,
      hasInit: Boolean(initFn),
      initialized: status === 'ready',
      status,
      initMs: Number(Math.max(0, t1 - t0).toFixed(2)),
      error: errorMsg,
      modRef: mod,
    };
    healthRecords.set(name, record);
    return { ...record, modRef: undefined };
  }

  function initAll(customCtx) {
    const ctx = buildContext(customCtx);
    discoverModuleNames().forEach(name => {
      if (root[name] && typeof root[name] === 'object') initModule(name, ctx);
    });
    bootFinished = true;
    return getHealthReport();
  }

  function register(name, modObj) {
    if (!name || RESERVED_KEYS.has(name) || !modObj || typeof modObj !== 'object') return modObj;
    root[name] = modObj;
    if (bootFinished) initModule(name);
    return modObj;
  }

  function getHealthReport() {
    const names = discoverModuleNames();
    const modules = {};
    const loadedNames = [];
    const missingOptional = [];
    let healthyCount = 0;
    let failedCount = 0;

    names.forEach(name => {
      const mod = root[name];
      if (!mod || typeof mod !== 'object') {
        missingOptional.push(name);
        modules[name] = { name, loaded: false, version: null, status: 'missing', error: null };
        return;
      }
      loadedNames.push(name);
      const rec = healthRecords.get(name);
      const status = rec ? rec.status : 'registered';
      const error = rec ? rec.error : null;
      if (status === 'error') failedCount += 1;
      else healthyCount += 1;
      modules[name] = {
        name,
        loaded: true,
        version: resolveModuleVersion(mod),
        status,
        hasInit: typeof mod.init === 'function' || typeof mod.boot === 'function',
        initMs: rec ? rec.initMs : 0,
        error,
      };
    });

    return {
      ok: failedCount === 0,
      registryVersion: REGISTRY_VERSION,
      booted: bootFinished,
      coreReady: {
        DioramaState: Boolean(global.DioramaState),
        DioramaEconomy: Boolean(global.DioramaEconomy),
        DioramaEngine: Boolean(global.DioramaEngine),
      },
      expectedModules: KNOWN_MODULES.slice(),
      loadedNames,
      loadedCount: loadedNames.length,
      healthyCount,
      failedCount,
      missingOptional,
      modules,
    };
  }

  function scheduleAutoBoot(attempt = 0) {
    if (bootFinished) return;
    const domReady = typeof document === 'undefined' || document.readyState !== 'loading';
    if (!domReady && typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      if (!bootScheduled) {
        bootScheduled = true;
        document.addEventListener('DOMContentLoaded', () => scheduleAutoBoot(0), { once: true });
      }
      return;
    }
    const coreReady = Boolean(global.DioramaState && global.DioramaEngine);
    if (!coreReady && attempt < 8 && typeof setTimeout === 'function' && typeof document !== 'undefined') {
      setTimeout(() => scheduleAutoBoot(attempt + 1), 40);
      return;
    }
    initAll();
  }

  Object.assign(root, {
    VERSION: REGISTRY_VERSION,
    KNOWN_MODULES,
    register,
    initModule,
    initAll,
    bootAll: initAll,
    getModule: (name) => root[name] || null,
    getHealthReport,
  });

  scheduleAutoBoot(0);

  if (typeof module !== 'undefined' && module.exports) module.exports = root;
})(typeof window !== 'undefined' ? window : globalThis);
