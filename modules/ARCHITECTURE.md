# 🌿 Diorama Oasis · Worldtree — Modular Architecture & Dead-Code Audit

> **Core Philosophy: 「好玩不复杂」 (Playful & Effortless — Clean, Readable, Zero-Build Codebase)**
>
> Every feature module under `modules/` is a self-contained, zero-build ES6 browser script registered on `window.OasisModules.*` and coordinated by `modules/module_registry.js`. The game runs directly via static HTTP, `oasis_sync_server.py`, or `file://` with **zero bundler lock-in**, while isolating optional capabilities inside `try/catch` health boundaries so one module can never crash another.

---

## 1. Clean Module Map & Runtime Pipeline

```mermaid
flowchart TD
  CS["1. core_state.js<br/>(window.DioramaState · Pub/Sub + Storage Guard)"]
  AG["2. ai_gateway.js<br/>(window.DioramaAI · 4.5s Race + Domain Fallback)"]
  VFX["3. particle_vfx.js<br/>(window.DioramaVFX · 520-Slot Zero-GC Pool)"]
  ECON["4. economy_bazaar.js<br/>(window.DioramaEconomy · Plots, Lao Mo, Neighbor Raids)"]
  DOMAIN["5. Domain Panels<br/>biz_workbench.js · hrbp_lighthouse.js<br/>wardrobe_system.js · rpg_dialogue.js"]
  SE["6. scene_engine.js<br/>(window.DioramaEngine · 60fps 2.5D Canvas Loop)"]
  MODS["7. modules/* (window.OasisModules.*)<br/>Pathfinder · QuickInteract · StorybookArt<br/>GardenLootTrophies · PetGardenAI · CozyOnboarding · LiveCoop"]
  REG["8. modules/module_registry.js<br/>(Isolated Health Boundaries + getHealthReport)"]
  PY["oasis_sync_server.py<br/>(Optional Python 3 Stdlib + SQLite Live Co-op Server)"]

  CS --> AG --> VFX --> ECON --> DOMAIN --> SE --> MODS --> REG
  PY <-->|"HTTP JSON Sync (Graceful Offline Fallback)"| MODS
```

### Module Inventory (`window.OasisModules.*` + Core Layer)

| Layer | File | Global Namespace | Core Responsibility |
| :--- | :--- | :--- | :--- |
| **State Core** | `core_state.js` | `window.DioramaState` | Canonical state store, `localStorage` auto-heal, event bus (`on/emit`), anonymous `ANON-OASIS-XXXX` claim codes |
| **AI Gateway** | `ai_gateway.js` | `window.DioramaAI` | Enterprise AI Gateway / public gateway client with `4.5s Promise.race` timeout + deterministic local fallback |
| **Economy** | `economy_bazaar.js` | `window.DioramaEconomy` | 8 workshop pads, Skill `.zip` planting, Lao Mo iAgent sync, 6 sibling department gardens, iron-law material checks |
| **Scene Loop** | `scene_engine.js` | `window.DioramaEngine` | 6-world star-hub 2.5D renderer, camera follow, input routing, entity proximity & depth-sorted draw queue |
| **Navigation** | `modules/world_pathfinder.js` | `OasisModules.Pathfinder`<br/>`OasisModules.QuickInteract` | Obstacle-aware waypoint pathfinding + zero-popup `[E]` quick harvest/water interactions |
| **Visual Style** | `modules/storybook_renderer.js` | `OasisModules.StorybookArt` | Hand-inked storybook vector avatars, sticker pixel-pet outlines, and warm sprite rim glow |
| **Loot & Trophies** | `modules/garden_loot_trophies.js` | `OasisModules.GardenLootTrophies` | Steal-a-tip playbook cards, shared plot popularity sparkles, ear guard flower & capybara-style head fruit trophies |
| **Garden Pet AI** | `modules/pet_garden_ai.js` | `OasisModules.PetGardenAI` | Strictly garden-only (`workshop` & `neighbor`) autonomous pet state machine, 240-pt fair balancer, personality bubbles |
| **Onboarding** | `modules/cozy_onboarding.js` | `OasisModules.CozyOnboarding` | Non-intrusive 3-step icebreaker pill & breadcrumb trail for first-time visitors |
| **Live Co-op** | `modules/live_coop_sync.js` | `OasisModules.LiveCoop` | `BroadcastChannel` + optional `oasis_sync_server.py` live peer presence, shared works & raid feed |
| **Coordinator** | `modules/module_registry.js` | `window.OasisModules` | Safe DOM/`DioramaState`/`DioramaEngine` readiness boot, isolated `try/catch` init, `getHealthReport()` QA API |
| **Sync Server** | `oasis_sync_server.py` | HTTP `:8800` (Stdlib) | Zero-dependency Python 3 + SQLite server serving static assets and `/api/coop/*` live presence endpoints |

---

## 2. Exact Wiring Guide (`PetGardenAI` & `module_registry.js`)

### A. `index.html` Script Tags (Insert right after `scene_engine.js` at `L318`)

```html
  <script src="scene_engine.js?v=24.0"></script>
  <!-- Modular Feature Layer (`window.OasisModules.*`) -->
  <script src="modules/world_pathfinder.js?v=24.0"></script>
  <script src="modules/storybook_renderer.js?v=24.0"></script>
  <script src="modules/garden_loot_trophies.js?v=24.0"></script>
  <script src="modules/pet_garden_ai.js?v=24.0"></script>
  <script src="modules/cozy_onboarding.js?v=24.0"></script>
  <script src="modules/live_coop_sync.js?v=24.0"></script>
  <script src="modules/module_registry.js?v=24.0"></script>
```

### B. `scene_engine.js` Exact Hook & Replacement Line Ranges (~435 Lines Saved!)

| Location in `scene_engine.js` | Legacy Monolithic Block | Clean `OasisModules.PetGardenAI` Replacement |
| :--- | :--- | :--- |
| **`L1810–L1905`** *(96 lines)* | Inline `customPetActor`, `pickNextHomePatrolPadIdx`, and `startGardenPetExpedition` | Delete block; delegate `startGardenPetExpedition` to `global.OasisModules?.PetGardenAI?.startExpedition(deptId, opts)` |
| **`L3298–L3325`** *(28 lines)* | `workshop` clickable `custom_ai_pet` entity check (`customPetActor.mode !== 'away_in_neighbor'`) | Read `const petSt = global.OasisModules?.PetGardenAI?.getStatus();` and check `petSt && petSt.mode !== 'away_in_neighbor'` using `petSt.x, petSt.y` |
| **`L3651–L3681`** *(31 lines)* | `neighbor` clickable `custom_ai_pet` entity check | Guard with `global.OasisModules?.PetGardenAI?.shouldShowOnMap('neighbor', curDeptMeta?.id, gardenPet)` and read `x, y` from `PetGardenAI.getStatus()` |
| **`L7509–L7725`** *(217 lines)* | Inline Autonomous Garden AI Pet State Machine inside `update(dt, t)` | Replace entire 217-line block with:<br/>`global.OasisModules?.PetGardenAI?.tick(dt, t, { mapId, ds, state: st, goose, isHomeWorkshop: getWorkshopDeptMeta(ds, st).isHome, activeNeighborDept: mapId === 'neighbor' ? getActiveNeighborDeptMeta(ds, st) : null, spawnFloatText, spawnConfettiBurst: spawnGachaConfettiBurst });` |
| **`L8558–L8621`** *(64 lines)* | Inline `workshop` pet draw & away-arch badge block | Replace entire 64-line block with:<br/>`global.OasisModules?.PetGardenAI?.renderInWorkshop(ctx, MAP_W, MAP_H, customPetInWs, t, { drawQueue, drawPetWorld: drawCustomAiPetWorld, queueWorldBadge });` |
| **`L8945–L8985`** *(41 lines)* | Inline `neighbor` pet draw & stealth badge block | Replace entire 41-line block with:<br/>`global.OasisModules?.PetGardenAI?.renderInNeighbor(ctx, MAP_W, MAP_H, resolveCustomPetState(ds, st), t, { activeDeptId: getActiveNeighborDeptMeta(ds, st)?.id, transitionActive: transition.active, drawQueue, drawPetWorld: drawCustomAiPetWorld, queueWorldBadge });` |
| **`L10252–L10265`** *(14 lines)* | `ds.on('pet:raidDash', ...)` mutating `customPetActor.raidAnim` | Replace body with `global.OasisModules?.PetGardenAI?.triggerRaidDash({ ...payload, spawnConfettiBurst: spawnGachaConfettiBurst });` |
| **`L10581–L10591`** *(11 lines)* | `DioramaEngine.dispatchGardenPetExpedition` & `getGardenPetStatus` | `dispatchGardenPetExpedition: (id, opts) => global.OasisModules?.PetGardenAI?.startExpedition(id, opts),`<br/>`getGardenPetStatus: () => global.OasisModules?.PetGardenAI?.getStatus() \|\| { followsPlayer: false },` |

> **Optional `core_state.js` Consolidation (`L2239–L2505`)**: `PET_BALANCE_RULES` and `balancePetStatsFairly` in `core_state.js` mirror `PetGardenAI.PET_BALANCE_RULES` / `PetGardenAI.balancePetStatsFairly`. Keeping the pure fallback in `core_state.js` (since `core_state.js` loads first) or delegating when `OasisModules.PetGardenAI` is present preserves 100% load-order safety.

---

## 3. Dead-Code & Redundancy Audit Across Existing `.js` Monoliths

We audited `core_state.js` (10,671 lines), `scene_engine.js` (10,602 lines), `economy_bazaar.js` (14,428 lines), `wardrobe_system.js` (8,844 lines), `biz_workbench.js` (6,592 lines), and `hrbp_lighthouse.js` (6,791 lines) for unreachable code, zero-caller functions, and duplicated tables.

### A. Confirmed 100% Dead / Zero-Caller Functions (Safe Immediate Deletion — ~332 Lines)

Every function below has **zero callers anywhere in the repository** (verified via full-AST/token reachability scan including transitive callers and public exports):

| File | Exact Line Range | Symbol | Lines | Why It Is Dead & Safe to Delete |
| :--- | :--- | :--- | :---: | :--- |
| `scene_engine.js` | **`L2198–L2235`** | `spawnPortalGateRipple(nx, ny)` | 38 | Superseded by `DioramaVFX.startIrisTransition` & walk-in portal rings; zero callers. |
| `scene_engine.js` | **`L2602–L2612`** | `getPlayerPizzaRoleIcon(ds, st)` | 11 | Superseded by `getPlayerPizzaRoleBadge(ds, st)` (`L2615`); never called. |
| `scene_engine.js` | **`L5680–L5771`** | `drawCoworkerInfoCard(...)` | 92 | Legacy v19.0 3-line hover card; replaced in v22.0 by minimalist single-line nameplate capsules. |
| `scene_engine.js` | **`L6155–L6195`** | `drawDailyLuckyGiftBox(px, py, t)` | 41 | Legacy desk gift-box sprite; removed in v22.0 per `ARCHITECTURE_CONTRACT.md` Rule #1 & #6 (zero desk blindbox clutter). |
| `scene_engine.js` | **`L6920–L6994`** | `drawHomeDeptGardenPlanter(px, py, t)` | 75 | Legacy standalone planter box; superseded by the 8 isometric construction/skill plots (`V4_WORKSHOP_PADS`). |
| `hrbp_lighthouse.js` | **`L2322–L2375`** | `buildSmoothCubicBezierPath` (`L2322–L2341`) + `renderSparklineSvg` (`L2343–L2375`) | 54 | Transitive dead pair: `buildSmoothCubicBezierPath` is called only by `renderSparklineSvg`, which has zero callers after the HRBP view simplified to 2 clean tabs. |
| `particle_vfx.js` | **`L644–L664`** | `spawnLightningBolt(...)` | 21 | Unreferenced procedural lightning helper (negative storm visuals were permanently retired in v22.0). |

### B. Cross-File Duplication & Phase-2 Modular Extraction Candidates

| File(s) | Exact Line Ranges | Finding & Recommended Clean-Up |
| :--- | :--- | :--- |
| `core_state.js`<br/>`economy_bazaar.js`<br/>`scene_engine.js` | `core_state.js: L1265–L1462`<br/>`economy_bazaar.js: L1230–L1425`<br/>`scene_engine.js: L207–L352` | **Triplicated 6-Department Garden Metadata (`dept_search`..`dept_infra`)**: ~480 combined lines. Consolidate static metadata on `DioramaState.NEIGHBOR_DEPTS` and derive visual tints in `scene_engine.js`. |
| `core_state.js`<br/>`biz_workbench.js`<br/>`rpg_dialogue.js` | `core_state.js: L674–L712`<br/>`biz_workbench.js: L1328–L1358`<br/>`rpg_dialogue.js: L1011–L1020` | **Triplicated `PIZZA_ROLES` Definitions (`BizDriver` / `Architect` / `ProdBuilder`)**: Read directly from `DioramaState.PIZZA_ROLES` instead of maintaining local role lookup tables. |
| `economy_bazaar.js` | `L5080–L6020` (~940 lines)<br/>`L7965–L8835` (~870 lines) | Zero dead top-level functions, but prime Phase-2 extraction candidates: `modules/skill_zip_packager.js` (pure ES6 `.zip` builder/parser) and `modules/royal_reward_vault.js` (South Palace store UI). |
| `wardrobe_system.js` | `L367–L657` (~290 lines)<br/>`L3801–L5150` (~1,350 lines) | Cleanly structured (zero unreferenced functions); Phase-2 candidate: extract 108-outfit static catalog into `modules/wardrobe_catalog.js` to cut runtime parser weight. |
| `biz_workbench.js` | `L599–L1249` (~650 lines) | Zero unreferenced functions; Web Audio procedural soundscape engine (`L599–L1249`) is completely self-contained and can move cleanly to `modules/cozy_soundscape.js`. |

### C. Intentional Compatibility & QA Audit Guards — DO NOT DELETE

> [!IMPORTANT]
> The following legacy-named blocks look historical at first glance, but are **actively required** by save-migration healing and `auditCorruptedStorageResilience()` (`6/6` QA gate):
> - **`core_state.js` `L3132–L3705` & `L10005–L10355`**: `LEGACY_MAP_IDS` (`['wardrobe', 'bazaar']`), `migrateLegacySaveFields`, and `open_blindbox` / `blindboxOpened` daily task IDs (reused internally as Task #1 *"同步团队IM状态开启元气一天"* and asserted by `auditCorruptedStorageResilience` at `L10314`).
> - **`economy_bazaar.js` `L1412–L1424` & `L8848–L8890`**: `LEGACY_TO_DEPT_ID` (`n1..n6` -> `dept_*`) ensuring older snapshots preserve neighbor garden raid flags.
> - **`scene_engine.js` `L3773–L3845`**: Seamless `switchScene('wardrobe' | 'bazaar')` redirects to self-wardrobe overlay and East Base Lao Mo.
