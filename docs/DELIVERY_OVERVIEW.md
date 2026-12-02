# 《绿洲工区 · 咱组的世界树》v22.0 极简高定面板与多平台 API 接口交付走查

> [!IMPORTANT]
> **本次交付完整覆盖三项核心诉求：**
> 1. **P0 看板杂乱彻底重构（对标《动森》《崩坏：星穹铁道》《心动小镇》）**：全站弹窗升级 **44px 极薄面板顶栏**（`is-panel-mode`，自动收起冗余大头像、打字机长台词框与重复底部按钮），严格遵循「一屏一主轴 · 渐进式展开 · 低饱和深石板底色」。
> 2. **周五 13m34s 现场评审（段昭妍 & 李宗谦）7 项共识 100% 落地**：取消全部敏感等级字母外露（头顶仅显 `BizDriver / Architect / ProdBuilder`，改用正向成长徽章）、移除工位盲盒杂讯、老墨支持拖拽上传 `Skill / Rules / Memory (.zip/.md/.json)` 压缩包并同步 **知识画廊** 与 **国际化 `iAgent`**、野生 AI 自动拉取 `iAgent` 脱敏异常日志、炼金炉对接 `Web Coding Agent`、守塔老爷爷篝火暖心故事陪伴、南门全线切换**绿洲数创品牌周边 + 一次性无关联核销码 `ANON-OASIS-XXXX`**。
> 3. **独立子智能体专项编写《平台与团队IM API 接口需求文档》**：同时输出**团队IM知识库一键粘贴 `.md` 版**与**100% 团队IM Word 兼容 `.docx` 版**（`Arial + 微软雅黑` 定宽表格、零叠字），支撑周一早会内部对齐与下周 **Ray 团队**技术评审。

---

## 一、P0 游戏级极简面板实机走查（1440×900 真实渲染 · 0 报错）

![随身衣橱重构后：44px 极薄顶栏 + 三页签（左试衣镜 + 右纯净衣架，砍掉 45 枚五彩胶囊墙）](./screenshots/shot_v22_02_clean_wardrobe_3tab.jpg)


![南门皇家礼宾厅重构后：砍掉 4 层说明横幅与商品卡重复胶囊，首屏直展 9 张清爽三列品牌周边卡](./screenshots/shot_v22_03_clean_royal_store.jpg)


![中心办公大厅：角色头顶仅显 BizDriver 身份，彻底移除敏感等级词与工位盲盒杂讯](./screenshots/shot_v22_01_clean_studio_hub.jpg)


![东门游走商人老墨：支持上传 Skill / Rules / Memory 压缩包 (.zip/.md/.json)，一键初评同步画廊与 iAgent](./screenshots/shot_v22_04_merchant_skill_zip.jpg)


![东北门知识画廊：画架精巧「已售」金章 + 双列博物馆典藏卡（Top 20% 严选收购）](./screenshots/shot_v22_05_clean_gallery_sold.jpg)


![西门海边灯塔：守塔老爷爷热姜茶暖心故事陪伴 + 轻量化三要素寻因卡 1v1 直达真人 HRBP](./screenshots/shot_v22_06_lighthouse_story_warmth.jpg)


![北门部门世界树：单行状态条 + 三页签（流程共鸣墙 / 匿名提一条 / 14天阳光回信）](./screenshots/shot_v22_07_clean_world_tree.jpg)

---

## 二、周五 13m34s 现场评审录音 7 项决策逐条闭环

| # | 录音讨论共识（段昭妍 & 李宗谦） | 代码与文档落地实现 | 对应文件 |
|---|---|---|---|
| **1** | **取消 `L1/L2/L3` 敏感等级展示**；头顶只显角色名；砍掉工位盲盒 | 全站清零敏感等级字样，映射为 `🌱 探索徽章 / 🌟 巧匠徽章 / 🏅 共创宗师徽章`；头顶仅渲染 `🧭 BizDriver`；移除 `D-08` 桌角盲盒杂讯 | [core_state.js](../core_state.js) · [scene_engine.js](../scene_engine.js) |
| **2** | 上传 **`Skill / Rules / Memory` 压缩包**（非重型整包 Agent），同步**画廊**与**国际化 `iAgent`** | 老墨新增 `.zip / .md / .json` 拖拽上传栏，AI 收藏家淘汰 80% 水贴，Top 20% 挂 `👑 已售` 并自动入库 `iAgent` 供 `Architect` 组评估复用 | [economy_bazaar.js](../economy_bazaar.js) · [ai_gateway.js](../ai_gateway.js) |
| **3** | 野生 AI 考题**定时拉取 `iAgent` 真实脱敏失败对话日志** | 中心大厅野生 AI Boss 挂载 `#IA-409` 脱敏异常对话流，并在接口文档定义每 6 小时自动拉取接口，免人工出题 | [core_state.js](../core_state.js) · [rpg_dialogue.js](../rpg_dialogue.js) |
| **4** | 东门炼金炉自制 AI 宠物对接 **`Web Coding Agent`** | 炼金炉升级灵宠工坊（左预览 + 右 3 预设/自然语言生成受控 JSON DSL 灵宠），接口文档明确与 **Ray 团队**沙箱契约 | [economy_bazaar.js](../economy_bazaar.js) |
| **5** | 西门灯塔老爷爷需有**剧情感与暖心陪伴情绪价值** | 植入海风篝火热姜茶老爷爷共情故事卡（可续杯换段），温和引出三要素寻因卡，`<7人` 小团队强制向上合并 | [hrbp_lighthouse.js](../hrbp_lighthouse.js) |
| **6** | 礼遇换**市场品牌周边**，发**一次性匿名核销码**（防领奖暴露实名） | 删除瑞士游/Pocket 4，全线切换星光萌宠手办、定制键盘、品牌卫衣、咖啡券；兑换签发无 UID 关联的 `ANON-OASIS-XXXX` | [core_state.js](../core_state.js) · [economy_bazaar.js](../economy_bazaar.js) |
| **7** | **不做重度星泡/团队IM内嵌小游戏**；独立内网 Web + 轻量平台 API | 独立编写双格式《平台与团队IM API 接口需求文档》，含 6 大模块、22 组请求/响应 JSON 契约与周一/下周对焦表 | [绿洲世界树_平台与团队IMAPI接口需求文档.docx](./绿洲世界树_平台与团队IMAPI接口需求文档.docx) |

---

## 三、五大内部平台轻量对接拓扑（独立 Web + 无状态匿名 BFF）

```mermaid
flowchart LR
  Web["绿洲世界树独立 Web 前端"] --> BFF["无状态匿名网关 BFF"]
  BFF --> Ruliu["1. 团队IM开放平台 (SSO单向哈希 / 正向状态 / 群Webhook)"]
  BFF --> IAgent["2. 国际化 iAgent (Skill压缩包入池 + 异常日志拉取)"]
  BFF --> WCA["3. Web Coding Agent (AI灵宠受控 JSON DSL 沙箱)"]
  BFF --> AI Gateway["4. 组织级 AI Gateway 公共网关 (gpt-4o-mini 部门公账)"]
  BFF --> Merch["5. 市场品牌周边驿站 (ANON-OASIS-XXXX 盲签核销隔离库)"]
```

---

## 四、全量质量与契约验收矩阵

- **JS 语法与静态红线**：9 个核心 JS 模块 `vm.Script` 100% 通过；`0` `backdrop-filter`；`0` 明文密钥；`index.html` 与 `200.html` 字节级一致。
- **运行态契约**：`auditCorruptedStorageResilience` `6/6` · `auditAll108OutfitsRender` `432/432` · `verifyIronLaw` `true` · `auditEnterpriseMask15` `15/15`。
- **视口净空与控制台**：`1440×900` 与 `1080×680`（顶部胶囊净空 `116.5px >= 25px`）全绿，跨 6 图实机遍历 **`0` 控制台报错**。
- **团队IM Word 零叠字审计**：两份 `.docx` 全量采用 `Arial + 微软雅黑`、`9648 dxa` 固定列宽、`0` `PingFang/Helvetica`、`0` 多字节 Astral Emoji。
