# 🌳 绿洲工区 · 咱组的世界树 (`diorama-oasis-worldtree` · v22.0)

> **定位**：GBU 组织氛围真问题收集 × New Pizza Team（`BizDriver / Architect / ProdBuilder`）思想落地 × 跨团队 `Skill / Rules / Memory` 资产复用轻量 Web 沙盘（每日 5–10 分钟即开即走）。

---

## 一、快速本地运行与跨设备协同开发

本项目采用 **零构建依赖（Zero-Build Pure ES6 + 2.5× Retina Canvas）** 架构，克隆后无需 `npm install` 即可直接运行与调试：

### 1. 克隆仓库到你自己的电脑
```bash
git clone https://github.com/892069773-stack/diorama-oasis-worldtree.git
cd diorama-oasis-worldtree
```

### 2. 配置本地大模型网关（可选，不配自动走本地规则兜底）
仓库出于安全合规**绝不提交任何真实 API Key**（`local_env.js` 已加入 `.gitignore`）：
```bash
cp local_env.example.js local_env.js
```
编辑 `local_env.js` 填入你的网关地址与测试 Key（支持百度内网 `oneapi-comate.example.com/v1` 或任意兼容 OpenAI `/v1/chat/completions` 的接口；也可直接在浏览器控制台执行 `localStorage.setItem('diorama_oneapi_key', 'sk-...')`）。

### 3. 启动本地开发预览
```bash
python3 -m http.server 8800
# 浏览器打开 http://127.0.0.1:8800
```
*(或者直接双击 `index.html`、使用 VS Code `Live Server` 插件均可运行)*

### 4. 双端同步约定（个人电脑 ↔ 工作机 / AI 工作区）
- **在你自己电脑改完后推送**：
  ```bash
  # 注意：若修改了 index.html，提交前顺手同步一份给 SPA 路由兜底页 200.html
  cp index.html 200.html
  git add -A
  git commit -m "feat: update xxx"
  git push
  ```
- **回到这边同步**：直接说一句「从 GitHub 拉一下最新代码」，当前目录（`/Users/demo_admin/.gemini/antigravity/scratch/diorama_oasis`）已绑定同一远端 `origin/main`，一键 `git pull --rebase` 即可无缝接力。

---

## 二、核心源码模块地图（单文件单职责）

| 文件 | 全局命名空间 / 角色 | 核心职责说明 |
| :--- | :--- | :--- |
| `index.html` / `200.html` | `window.DioramaUI` | 顶栏 6 枚导航胶囊、开局三角色立身卡、好友与异步 Pizza 小队浮层 |
| `styles.css` | 全局样式系统 | 低饱和深石板 AAA 面板视觉规范、`1080×680` 分屏净空保护（严禁 `backdrop-filter`） |
| `core_state.js` | `window.DioramaState` | 六图坐标拓扑、存档韧性恢复、正向成长徽章、`<7人` 小团队强制向上合并护隐 |
| `ai_gateway.js` | `window.DioramaAI` | 组织级 OneAPI（`gpt-6.1-sol`）网关适配、`.zip` 多文件目录树与正文投喂、超时无感兜底 |
| `scene_engine.js` | `window.DioramaEngine` | 2.5× Retina Canvas 120Hz 渲染、6 大地图无缝切换、角色头顶纯净身份名牌、走入式跨部门传送门 |
| `rpg_dialogue.js` | `window.OasisDialogue` | 44px 极薄面板顶栏（`is-panel-mode`）与 NPC 打字机对话双模式切换、野生幻觉 AI 破盾挑战 |
| `economy_bazaar.js` | `window.DioramaEconomy` | 南门三列品牌周边商城（`ANON-GBU-XXXX` 一次性匿名码）、东门老墨拖拽拆解 `.zip`/文件夹上传、东北门知识画廊 80% 严选拍卖、AI 灵宠炼金炉 |
| `wardrobe_system.js` | `window.DioramaWardrobe` | `[C]` 三页签极简衣橱（108 套四方向换装试衣镜、角色与如流正向状态、每日穿搭礼） |
| `hrbp_lighthouse.js` | `window.DioramaHRBP` | 北门世界树公共流程共鸣墙（`+1 我也卡在这` 满 7 人直推 14 天阳光回信）、西门海边灯塔老爷爷故事陪伴与三步寻因卡 |
| `biz_workbench.js` | `window.DioramaBiz` | `D-08` 个人效率工位台与 15 类企业敏感凭证本地脱敏引擎 |
| `particle_vfx.js` | `window.DioramaVFX` | Canvas 粒子特效与轻量 WebAudio 合成音效 |
| `pitch.html` | 独立过会演示页 | 25 屏管理层过会汇报 Deck（支持键盘 `← / → / 空格` 翻页与演讲逐字稿一键复制） |

---

## 三、交付文档清单（位于 [`docs/`](./docs) 与工程根目录）

1. **[`docs/绿洲世界树_平台与如流API接口需求文档.md`](./docs/绿洲世界树_平台与如流API接口需求文档.md)**：五大内部平台（如流开放平台、国际化 `iAgent`、`Web Coding Agent`、组织级公共 OneAPI、市场品牌周边盲签码池）共 6 大模块、22 组 JSON 接口契约与周一/下周研发对焦表。
2. **[`docs/绿洲世界树_平台与如流API接口需求文档.docx`](./docs/绿洲世界树_平台与如流API接口需求文档.docx)**：100% 如流 Word / WPS / Office 零叠字兼容版接口需求规格书。
3. **[`docs/绿洲世界树_v22.0_改动汇报报告.docx`](./docs/绿洲世界树_v22.0_改动汇报报告.docx)**：含实机截图走查与评审决策闭环的正式汇报 Word 文档。
4. **[`docs/DELIVERY_OVERVIEW.md`](./docs/DELIVERY_OVERVIEW.md)**：v22.0 交付走查总览说明。
5. **[`ARCHITECTURE_CONTRACT.md`](./ARCHITECTURE_CONTRACT.md)** & **[`DESIGN_BIBLE.md`](./DESIGN_BIBLE.md)**：架构铁律契约与产品设计圣经。
