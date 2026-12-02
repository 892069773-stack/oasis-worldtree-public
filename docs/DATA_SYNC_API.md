# 绿洲工区 · 世界树（`diorama-oasis-worldtree`）数据同步、实时推送与接口规范 (`DATA_SYNC_API.md`)

> **版本**: `32.0.0-v1-mvp`  
> **适用后端**: `oasis_sync_server.py`  
> **核心原则**: 非侵入式同频、高密度信息、零员工隐私监控、实时推送 (`<50ms` 本地延迟) 与 HTTP 降级双向兼容。

---

## 1. 隐私与 HR 合规铁律（全接口强制执行）

所有 REST、SSE 与 Webhook 接口均强制执行以下不可绕过的服务端规则：

1. **三零红线**：禁止采集、存储或返回任何个人 `绩效`、`在线时长`、`关机状态`、`离职倾向`、`人员流动` 字段或指标，也不提供任何跨部门横向排名。
2. **仅三项正向氛围维度**：团队组织氛围指标严格限定为 `风气` (`ethosScore`)、`士气` (`moraleScore`)、`信心` (`confidenceScore`)（外加工具推广相关的 `aiAdoptionScore` 与 `responseRate`）。
3. **小团队 `<7` 雾中保护铁律 (`fogPrivacyMinMembers = 7`)**：
   - 任何人数 `< 7` 的部门（例如直属团队 `dept_dir_direct` / `dept_direct`）在 `overview`（含 `deptId=all_bu` 汇总）、`overdueMonitor` 与 `quarterly_survey_export`（CSV 及 JSON）中，对 **`manager`、`director`、`hrbp` 全部角色** 均强制执行雾中脱敏：分数/均值隐藏为 `null` / `"雾中保护"`，原始细节隐藏，防止小样本身份反推。
   - `/api/oasis/admin/roster_sync` 拒绝任何试图将 `fogPrivacyMinMembers` 下调至 `< 7` 的请求（返回 `400 privacy_threshold_locked`）。
4. **个人实名与敏感标识自动脱敏**：
   - `_deidentify_employee_text()` 自动对用户输入中的中国大陆/新加坡手机号、工号（如 `工号 12345`）、邮箱地址执行脱敏替换（`[号码已脱敏]` / `[工号已脱敏]` / `[邮箱已脱敏]`），同时保留 `@组织HRBP`、`@技术VP` 等团队角色提及标签。
   - 服务端初始化与表迁移清除任何历史占位真名（Across `tree_posts`, `tree_comments`, `manager_replies`, `bp_whispers`, `quarterly_surveys`, `shared_works`, `shared_pads`）。
5. **结构化日志零 PII**：
   - 服务端 `_log_event()` 仅输出单行 JSON 结构化事件，自动剥离 `ip` / `client_ip` / `phone` / `email` / `secret` / `authorization` / `apiKey` 等敏感键并对消息体进行正则脱敏。
6. **树洞三态与 HRBP 私密隔离**：
   - 世界树回声墙仅使用三种公开状态：`待回应` (`pending`)、`回应中` (`responding`)、`已公开回应` (`resolved`)。
   - `bp_whisper`（给组织 HRBP 的私密信箱 / `pending_bp`）永不写入公开 `tree_wall`；`GET /api/oasis/admin/overview` 仅在 `role=hrbp`（或 `bp`）时返回 `bpWhispers`，`manager` 与 `director` 视图均返回空列表；`POST /api/oasis/admin/publish_reply` 处理 `targetType="bp_whisper"` 时强制校验调用方角色精确属于 `hrbp` / `bp` / `组织hrbp`，否则返回 `403 hrbp_role_required`。

---

## 2. 实时推送协议（SSE + HTTP 降级）

### 2.1 SSE 流端点：`GET /api/oasis/events`

- **查询参数**:
  - `peerId`（可选）：当前客户端 Peer ID（用于接收定向私密事件如 `chat_message` 与 `bp_echo`；未传或为空时**绝不**下发任何私有事件）。
  - `zone` / `mapId`（可选，默认 `all`）：AOI 视野区域过滤（有效地图 ID：`studio`、`sanctuary`、`gallery`、`gallery_pizza`、`gallery_architect`、`gallery_prod`、`gallery_biz`、`workshop`、`plaza`、`neighbor`、`palace`、`lighthouse`、`gacha`、`pizza_kitchen`，或 `all`）。当订阅特定区域时，`peer_walk` 仅推送同区域移动事件。
  - `officeZone`（可选，如 `zone_1`、`zone_2`、`all`）：工区二级区域（仅在 `zone=studio` 时进一步过滤 `peer_walk`）。
  - `deptId`（可选）：过滤特定部门上下文。
  - `lastEventId`（可选，或 HTTP 请求头 `Last-Event-ID`）：断线重连断点续传序列号 `seq`。
- **响应头**:
  - `Content-Type: text/event-stream; charset=utf-8`
  - `Cache-Control: no-cache, no-transform`
  - `Connection: keep-alive`
  - `X-Accel-Buffering: no`
  - `Access-Control-Allow-Origin: *`
- **连接行为**:
  - Socket 强制启用 `TCP_NODELAY = 1`，服务器启用 `block_on_close = False`。
  - 建连即写入注释帧 `: connected seq=<n>\n\n` 并刷新。
  - 心跳保活帧 `: ping\n\n`（默认每 15s，可通过 `OASIS_SSE_PING_SEC` 调整）。
  - `EventBroker` 维护单调递增 `seq` 与最近 2048 条事件环形缓冲区；若客户端请求的 `Last-Event-ID` 早于缓冲区最旧序号，服务端下发 `event: sync_reset`（`reason: "history_expired"`），若重放匹配事件数超过单订阅者队列上限（`256`），则仅下发一条 `event: sync_reset`（`reason: "replay_overflow"`）并停止追加旧帧，引导前端立即执行 `/api/oasis/snapshot` 全量对齐。
  - 每个订阅者拥有独立有界队列（`maxlen=256`）与按 `zone` / `peerId` 分桶的 O(1) 索引，发布与 Socket Flush 期间绝不持有 `PEERS_LOCK` 或 `DB_LOCK`。

### 2.2 SSE 统一信封与 10 类标准事件

每条 SSE 帧格式：

```text
id: <seq>
event: <event_type>
data: {"seq":<seq>,"ts":<epoch_ms>,"zone":"<zone>","payload":{...}}

```

| 事件 `type` | `zone` | 目标受众 | `payload` 核心字段 | 触发写接口 |
|---|---|---|---|---|
| `peer_walk` | `workshop` / `studio` 等当前地图 | AOI 同区域订阅者（排除自身） | `peerId`, `anonName`, `deptId`, `mapId`, `officeZone`, `x`, `y`, `vx`, `vy`, `facing`, `walking`, `species`, `outfitId`, `petState`, `updatedAt` | `POST /api/oasis/walk_tick` |
| `peer_presence` | `<mapId>` / `global` | 全员或好友定向 (`target_peers`) | `peer`, `onlineCount`（上线/切图/宠物变更）或 `action`, `socialEvent`（好友/挥手/赠茶） | `heartbeat`, `walk_tick`（切图）, `forge_pixel_pet`, `friend_action` |
| `chat_message` | `global` | 严格定向 (`toPeerId` 与 `fromPeerId`) | `message: { id, pairKey, fromPeerId, toPeerId, text, createdAt, ... }`, `event`, `fromPeerId`, `toPeerId` | `POST /api/oasis/friend_chat` |
| `tree_post` | `sanctuary` | 全员 | `kind: "create"\|"like"\|"moderate"`, `post` / `postId`, `deptId`, `treeVersion`, `treeState` | `POST /api/oasis/tree_post`, `tree_like`, `admin/bp_moderate` |
| `tree_comment` | `sanctuary` | 全员 | `postId`, `deptId`, `comment`, `treeVersion` | `POST /api/oasis/tree_comment` |
| `tree_reply` | `sanctuary` | 全员 | `kind: "publish_reply"\|"rate_reply"`, `reply`, `targetType`, `targetId`, `deptId`, `treeVersion` | `POST /api/oasis/admin/publish_reply` (公开回应), `tree_rate_reply` |
| `garden_pad` | `workshop` | 全员（按 `deptId` 隔离） | `action`, `deptId`, `padIdx`, `pad`, `sharedPads` | `POST /api/oasis/garden_pad` |
| `raid_event` | `neighbor` | 全员 | `event`, `raidEvents`（HTTP 响应另附 `guardQuota`：`dailyGuardedStarlight`, `dailyGuardCap`, `petLevel`） | `POST /api/oasis/raid_event` |
| `bp_echo` | `lighthouse` | **严格仅限原发信 `peerId`** | `whisper: { ticketCode, status, bpReply, repliedBy, ... }` | `POST /api/oasis/admin/publish_reply` (`targetType="bp_whisper"`) |
| `announcement` | `all` | **全服所有在线订阅者（无视 AOI 房间过滤）** | `type: "announcement"\|"announcement_revoke"`, `announcement: { id, title, body, level, author, createdAt, active }` 或 `revokedId` | `POST /api/oasis/admin/announcement`, `POST /api/oasis/admin/announcement/revoke` |
| `jukebox_update` | `all` | **全服所有在线订阅者（无视 AOI 房间过滤）** | `nowPlaying`, `current`, `queue`, `history`, `startedAt`, `serverTime`, `updatedAt` | `POST /api/oasis/jukebox/request`, `upload_audio`, `upvote`, `next`/`skip` |
| `friend_request` | `all` | 全服在线订阅者（接收端按 `toPeer` 弹审批） | `request`, `requestId`, `fromPeer`, `fromName`, `fromRole`, `toPeer`, `toName`, `status` | `POST /api/oasis/friend/request` |
| `friend_accepted` / `friend_declined` | `all` | 全服在线订阅者（双方即时刷新好友列表与披萨组队资格） | `request`, `action`, `status`, `fromPeer`, `toPeer`, `pairKey`, `socialEvent` | `POST /api/oasis/friend/respond` |
| `tree_coin_toss` | `all` | 全服在线订阅者（世界树许愿池实时金币涟漪） | `deptId`, `deptName`, `peerId`, `nickname`, `wishText`, `energy`, `coinCount`, `energyDelta`, `toss` | `POST /api/oasis/tree/coin_toss` |
| `tree_state_sync` | `all` | 全服在线订阅者（世界树状态实时切换） | `deptId`, `deptName`, `treeMode` (`thriving\|withered\|petrified\|overtime`), `meta`, `treeVersion` | `POST /api/oasis/tree/state_sync` |
| `tree_adopted_reward` | `all` | 公开回应全员（遵守 `<7` 雾中隔离）；私密 `bp_whisper` 严格定向原发信 `peerId` | `deptId`, `targetType`, `targetId`, `adoptedPostIds`, `adoptedStarlightBonus: 35`, `rewardCurrency: "starlight"` | `POST /api/oasis/admin/publish_reply` |
| `pizza_update` | `all` | 全服在线订阅者（披萨厨房共创层与出炉播报） | `action` (`contribute\|bake`), `order`, `layer` / `payout`, `synergyScore`, `synergyMultiplier` | `POST /api/oasis/pizza_kitchen/contribute`, `bake` |
| `pet_fusion_update` | `all` | 全服在线订阅者（双宠融合孵化窝实时同步） | `action` (`breed\|hatch`), `deptId`, `egg`, `childPet`, `serverTime` | `POST /api/oasis/pet_fusion/breed`, `hatch` |
| `admin_update` | `global` | 管理端/全员（遵守 `<7` 部门雾中隔离） | `kind: "assign"\|"dismiss"\|"restore"\|"economy_config"`, `itemId`, `assignment` / `dismissal` | `POST /api/oasis/admin/assign`, `dismiss`, `restore`, `POST /api/oasis/economy_config` |
| `sync_reset` | `all` | 全员或过期重连者 | `reason` (`"history_expired"\|"replay_overflow"\|"clear_demo_peers"\|"debug_clear"`), `oldestSeq`, `currentSeq` | `Last-Event-ID` 过期或超窗 / `debug_clear` / `clear_demo_peers` |

### 2.3 HTTP 降级通道

当客户端网络禁用长连接 SSE 时，仍可无缝降级使用现有轮询端点（100% 向后兼容）：
- `GET /api/oasis/snapshot`（支持 `?peerId=...&mapId=...&officeZone=...&sinceSeq=...&deptId=...`）
- `GET /api/oasis/sync` / `POST /api/oasis/sync`
- `POST /api/oasis/walk_tick`、`POST /api/oasis/heartbeat`

---

## 3. 生产加固、校验、限流、幂等与健康检查

### 3.1 统一参数校验 (`400` / `413`)

- **Raw 请求体上限**：一般写接口超过 `131072` 字节（128 KB）直接返回 `413 {"ok":false,"error":"payload_too_large"}`；`/api/oasis/share_work` 与 `/api/oasis/skill_precheck` 专属放宽至 `524288` 字节（512 KB），确保真实 `.zip` / `.md` Skill 文档上传不触发误拦截。
- **坐标与数值校验 (`400`)**：
  - `x`、`y` 严格限定 `[0.0, 1.0]`（拒绝 `NaN`、`Inf`、布尔值、字符串垃圾或越界数值 -> `400 invalid_coordinates`）。
  - `vx`、`vy` 严格限定 `[-5.0, 5.0]`。
  - `padIdx` / `preferredPadIdx` 严格限定整数 `0..15`（`garden_pad` 仅支持 `plant|build|upgrade|water|demolish`；其中 `plant` 对显式传入的非空 `preferredPadIdx` 与 `padIdx` 均进行范围校验 -> `400 invalid_pad_idx`，非法动作返回 `400 invalid_garden_action`）。
  - `downloads`、`manualStars`、`aiExtractScore`、`level`、`mats`、`waterCount`、`readyBatches`、`starlight`、调研分数均禁止负数或越界值。
  - `deptId` 支持全部规范 ID 与别名映射（`DEPT_ALIASES`，覆盖 `dept_sg_local`、`dept_eff`、`dept_ux`、`dept_recommend`、`dept_b2b`、`dept_dir_direct`、`dept_overseas_scout` 等 11 个部门及 `all_bu`），未知 `deptId` 返回 `400 {"ok":false,"error":"invalid_dept_id"}`。
  - JSON 字符串字段超出长度上限返回 `400 {"ok":false,"error":"payload_field_too_large"}`。

### 3.2 双键令牌桶限流 (`429`)

- 按 `(peerId, route_bucket)` 与 `client_ip` 双重限流：
  - `walk_tick`（含 `peerId`）桶默认容量 `60`、速率 `20/s`，足以支撑 60–200+ 本地并发同屏与 200ms 步态脉冲而不误杀。
  - 一般写接口（含 `heartbeat` 及带 `peerId` 写入）默认容量 `40`、速率 `15/s`；匿名写入（无 `peerId`）默认容量 `40`、速率 `15/s`；单 IP 聚合桶默认容量 `2500`、速率 `1200/s`。
  - 支持环境变量覆盖用于压测/测试：`OASIS_RL_WALK_CAP`、`OASIS_RL_WALK_RATE`、`OASIS_RL_WRITE_CAP`、`OASIS_RL_WRITE_RATE`、`OASIS_RL_ANON_CAP`、`OASIS_RL_ANON_RATE`、`OASIS_RL_IP_CAP`、`OASIS_RL_IP_RATE`。
- 超限返回 HTTP `429` + `Retry-After` 响应头，JSON 体：
  ```json
  {"ok": false, "error": "rate_limited", "retryAfterSec": 1}
  ```

### 3.3 写接口幂等性缓存 (`IdempotencyStore`)

- 支持请求头 `Idempotency-Key` 或 JSON 体字段 `idempotencyKey` / `clientEventId`（`Access-Control-Allow-Headers` 已放行 `Idempotency-Key, Last-Event-ID`）。
- 作用域：`method + path + peerId + key`，TTL 默认 `300s`（最大容量 `4096`）。
- 重复重放返回完全相同的 HTTP 状态码与缓存 JSON 响应（带 `X-Idempotency-Replay: true` 响应头），**不重复写 SQLite、不重复触发 SSE 或 Webhook**。

### 3.4 健康检查与 WAL 检查点：`GET /api/oasis/health`

- 后台守护线程定期对在线状态刷盘，并执行 `PRAGMA wal_checkpoint(PASSIVE)`；服务优雅退出（`SIGTERM` / `SIGINT` / Server Close）时自动执行 `PRAGMA wal_checkpoint(TRUNCATE)`。
- 响应示例 (`200 OK`)：

```json
{
  "ok": true,
  "uptimeSec": 12.43,
  "activePeers": 18,
  "onlineCount": 14,
  "sseSubscribers": 6,
  "sseSeq": 342,
  "wal": {
    "mode": "wal",
    "lastCheckpointAt": 1796040123.45,
    "checkpointCount": 4,
    "lastCheckpointMode": "PASSIVE"
  },
  "rateLimit": {
    "activeBuckets": 21
  },
  "pushLatencyTargetMs": 50,
  "version": "32.0.0-v1-mvp",
  "serverTime": 1796040130.12
}
```

---

## 4. 数据接入与双向同步接口 (`R3`)

### 4.1 内部 Agent 平台 & IE 评测组：混合星级评定与货架查询

#### `GET /api/oasis/agent_rating_spec`
- 返回 `openapi: "3.1.0"` 规范文档，包含 `ratingCriteria`（4 个维度：`promptClarity` 25、`workflowReusability` 25、`safetyGuardrails` 24.5、`evalCompleteness` 24.5）、`antiDownloadBiasPolicy` 与 `webhookContract`。

#### `POST /api/oasis/agent_rating_sync`
- **请求体**:
  ```json
  {
    "workId": "wk_seed_agent_04",
    "manualStars": 5,
    "aiExtractScore": 94.5,
    "standardVersion": "Agent-Scale-v1.1",
    "reviewer": "Agent评测与标准组"
  }
  ```
- **核心算法**：
  - 严禁单纯依赖 `downloads` 计算星级。
  - AI 分数转星级 (`aiStars`)：`>=89 -> 5`、`>=79 -> 4`、`>=69 -> 3`、`>=62 -> 2`、其余 `1`。
  - 当 `manualStars`（`1..5`）有效时，最终星级严格按 **`round(0.5 * aiStars + 0.5 * manualStars)`** 融合校准；未传 `manualStars` 时回落为 `aiStars`。
- **响应**：返回 `work`（包含 `agentStars` 与 `ratingBreakdown`：`{ aiScore, aiStars, manualStars, finalStars, formula, standardVersion, reviewer, ratedAt }`），并异步派发 `agent_rating_sync` Webhook。

#### `GET /api/oasis/shelf_works`
- 支持 `?deptId=...&category=...&q=...&limit=1..500`。
- 每个作品对象均附带 `ratingBreakdown` 字段。

### 4.2 Webhook 订阅与签名派发

- **订阅**: `POST /api/oasis/webhooks/subscribe`
  ```json
  {
    "url": "https://agent-platform.internal/hooks/oasis",
    "events": ["agent_rating_sync", "share_work", "quarterly_survey_upload", "roster_sync"],
    "secret": "shared_hmac_secret"
  }
  ```
- **列表**: `GET /api/oasis/webhooks`（仅返回 `hasSecret: true/false`，绝不回显明文 `secret`）。
- **取消订阅**: `DELETE /api/oasis/webhooks/<id>`
- **派发协议**:
  - 支持事件：`agent_rating_sync`、`share_work`、`quarterly_survey_upload`、`roster_sync`。
  - 异步线程派发（单次超时 `2.0s`），请求头携带：
    - `Content-Type: application/json; charset=utf-8`
    - `X-Oasis-Event: <event_type>`
    - `X-Oasis-Webhook-Id: <webhook_id>`
    - 若配置了 `secret`：`X-Oasis-Signature: sha256=<HMAC-SHA256-hex(secret, rawBody)>`

### 4.3 组织架构与基础配置同步（含中/英/日三语与零明文 PII 底表上传）

#### `GET /api/oasis/departments`
- 返回当前生效的组织部门列表（按 `OASIS_ORG_ROSTER_PATH` / `local_secrets/org_roster.runtime.json` → `config/org_roster.mock.json` → 内置默认优先级加载）、`fogPrivacyMinMembers: 7`、`locales: ["zh", "en", "ja"]` 与脱敏聚合元信息 `rosterMeta`。
- 每个部门节点支持三语扩展字段 `nameI18n`、`groupI18n`、`leadI18n`、`gardenMapSlot`、`directMemberCount`、`fogMasked`、`mergeIntoParent` 及 `subTeams`（O-4 / O-5 子团队树）。
- **严禁泄密铁律**：绝不在本接口或任何前端公开 GET 接口中返回 `memberIndex` 或 `org_member_hash_index` 哈希索引记录。

#### `POST /api/oasis/admin/roster_sync`
- **请求体**:
  ```json
  {
    "fogPrivacyMinMembers": 7,
    "departments": [
      {
        "id": "dept_o3_01",
        "name": "星云智能体研发部（示例）",
        "nameI18n": { "zh": "星云智能体研发部（示例）", "en": "Nebula Agent Engineering (Mock)", "ja": "ネビュラ・エージェント開発部（サンプル）" },
        "group": "O-3 部门",
        "groupI18n": { "zh": "O-3 部门", "en": "O-3 Division", "ja": "O-3 部門" },
        "lead": "部门负责人",
        "leadI18n": { "zh": "部门负责人", "en": "Department Lead", "ja": "部門責任者" },
        "gardenMapSlot": 1,
        "memberCount": 74,
        "directMemberCount": 1,
        "isPilot": true,
        "subTeams": [],
        "baseConfig": {"dailyWorkTarget": 2}
      }
    ]
  }
  ```
- **约束**:
  - `fogPrivacyMinMembers < 7` 立即返回 `400 privacy_threshold_locked`。
  - 自动剥离 `phone`/`mobile`/`email`/`empId`/`employeeId`/`realName`/`idCard`/`empName`/`managerName`/`memberIndex` 等 PII 键。
  - 持久化 `nameI18n`/`groupI18n`/`leadI18n`/`gardenMapSlot`/`subTeams`/`directMemberCount`/`fogMasked`/`mergeIntoParent` 至 `dept_roster_config`，刷新内存 `DEPT_REGISTRY` 及 per-dept Skill 基地槽位，派发 `roster_sync` Webhook。

#### `POST /api/oasis/admin/roster_upload_xlsx`（BP 专属 `.xlsx` 组织底表脱敏同步）
- **权限强校验**：通过 `?role=`、请求头 `X-Oasis-Role` 或 JSON `role` 校验角色严格属于 `hrbp` 或 `bp`，否则返回 `403 {"ok":false,"error":"hrbp_role_required"}`。
- **双格式支持**（上限 `10 MB` 原始 `.xlsx` / `15 MB` JSON Base64）：
  1. JSON：`{ "role": "hrbp", "filename": "org_roster_mock.xlsx", "contentBase64": "<base64>" }`
  2. 原始二进制 `.xlsx` Body（`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` 或 `application/octet-stream`）配合 `?role=hrbp` 或 `X-Oasis-Role: hrbp`。
- **零明文 PII 落盘**：服务端复用 `scripts/import_org_roster.py`（`read_xlsx_rows`、`build_roster_bundle`、`load_or_create_salt`）在 `tempfile.TemporaryDirectory()` 临时沙箱内解析后**立即于 `finally` 删除原文件**；员工工号、邮箱、直属经理单向计算加盐 `HMAC-SHA256` 存入服务端专用表 `org_member_hash_index`，脱敏部门树刷新至 `dept_roster_config`，绝不写日志也不回显任何个人姓名、工号或邮箱。
- **响应示例 (`200 OK`)**：
  ```json
  {
    "ok": true,
    "o3Count": 11,
    "o4Count": 25,
    "o5Count": 3,
    "fogMaskedCount": 2,
    "o4FogCount": 5,
    "o5FogCount": 1,
    "totalEmployees": 326,
    "locales": ["zh", "en", "ja"],
    "fogPrivacyMinMembers": 7,
    "piiFree": true
  }
  ```

#### `POST /api/oasis/auth/resolve_member`（基于哈希的 SSO / 成员归属解析）
- **请求体**：`{ "email": "...", "empId": "..." }`（二选一或同时传入；服务端绝不存储或记录明文输入）。
- **行为**：使用与导入器一致的盐值（`OASIS_ROSTER_SALT` / `local_secrets/.roster_salt`）计算 `HMAC-SHA256` 并查询 `org_member_hash_index`。
- **响应 (`200 OK`)**：`{ "ok": true, "matched": true|false, "deptId": "dept_o3_01", "o4Id": "...", "o5Id": null, "isManager": true|false, "role": "manager"|"employee" }`。

#### 四大国家主题超大工区扩展字段（`heartbeat` / `walk_tick` / `snapshot`）
- `POST /api/oasis/heartbeat`、`POST /api/oasis/sync`、`POST /api/oasis/walk_tick` 新增支持 `countryWing`（`cn | us | sg | jp`）与 `studioZone`（`1..4`，与 `officeZone: zone_1..zone_4` 双向对齐，单区容纳 80+ 席、支持 300+ 全员在线），并透传于在线同事快照与 SSE `peer_presence` / `peer_walk` 载荷。

### 4.4 季度组织调研上传、自动分部门拆包与脱敏导出

#### `POST /api/oasis/admin/quarterly_survey_upload`
- 支持三种输入：`useDemoSample: true`、结构化 `rows: [...]` 或 `csvText: "..."`（支持中文表头 `部门ID,季度,风气得分,士气得分,信心得分,AI First采纳度,参与率,核心洞察`）。
- 分数严格校验 `0..100`；`keyFinding` 自动脱敏。
- 自动记录 `is_demo_baseline`（上传真实 `rows`/`csvText` 时为 `0`，使用演示样例时为 `1`），派发 `quarterly_survey_upload` Webhook。

#### `GET /api/oasis/admin/quarterly_survey_export?role=manager|director|hrbp&deptId=<id|all_bu>&format=csv|json`
- 支持按单部门或 `all_bu` 导出结构化 JSON 或带 UTF-8 BOM 的 CSV（仅显式传入 `role=hrbp|bp|director` 允许查询 `all_bu`，未传或未知角色如 `guest` 自动降级为单部门 `manager` 视图）。
- 明确标注来源：`isDemoBaseline` (`true/false`) 与 `dataSourceLabel` (`"[示例基准数据]"` 或 `"已同步真实调研数据"`)。
- **全角色 `<7` 雾中保护**：无论 `role` 为 `manager`、`director` 还是 `hrbp`，只要部门 `fogMasked == true`（`memberCount < 7`），`ethosScore`、`moraleScore`、`confidenceScore`、`aiAdoptionScore`、`responseRate` 全部强制置为 `"雾中保护"`，`keyFinding` 替换为 `"少于7人隐私雾中保护"`。

---

## 5. 管理者视图、HRBP 专属回应闭环与 AI 草拟 (`R4`)

### 5.1 `GET /api/oasis/admin/overview?role=manager|director|hrbp|bp&deptId=<id|all_bu>&topic=risk_voice|ai_first`

- **`role=director`**：支持 `deptId=all_bu` 跨部门总览，不被降级折叠为单部门 `manager`，但**绝不**返回 `bpWhispers`。
- **`role=hrbp` / `bp`**：支持 `deptId=all_bu`，唯一可查看 `bpWhispers`（私密直达信箱）的角色。
- **`@组织HRBP` 自动标记**：公开树洞主题中包含 `@组织HRBP` 或 `@HRBP` 的待回应条目自动标记 `isHrbpMention: true`、`targetType: "hrbp_mention"`。
- **`overdueMonitor` 雾中保护**：`fogMasked` 部门的 `avgReplyHours` 强制返回 `null`，防止通过响应时长反推小团队行为。

### 5.2 `POST /api/oasis/admin/ai_draft_reply`

- 统一读取本地与环境变量 LLM 配置（按优先级：`GEMINI_API_KEY` -> `OPENAI_API_KEY` / `OPENAI_BASE_URL` / `OPENAI_MODEL` -> `AI_GATEWAY_API_KEY` -> `local_env.js` -> `ZHIPUAI_API_KEY`），请求超时严格控制在 `2.5s–3.0s`。
- 未配置 LLM 或上游超时/异常时，可靠回退到结构化温暖模板（公开回应默认 `【结论】/【原因】/【下一步和时间】`；`bp_whisper` 返回温和 HRBP 回音匣草稿），返回 `source: "structured_fallback"` 与多套 `templates` 备选。

### 5.3 `POST /api/oasis/admin/publish_reply` & `GET /api/oasis/bp_echo_box?peerId=<id>`

- **字段兼容**：同时支持 `body` / `replyText` / `text` 与 `title` / `replyTitle`。
- **确认门禁**：若显式传入 `"confirmed": false`，返回 `400 {"ok":false,"error":"confirmation_required"}`。
- **目标类型**：`bp_whisper`、`hrbp_mention`、`issue_group`、`theme_category`、`cluster`、`mention`。
- **BP 私密回应闭环**：
  - `targetType="bp_whisper"` 时，调用方 `role`/`managerRole` 必须为 `hrbp`/`bp`，否则 `403 hrbp_role_required`。
  - 状态从 `pending_bp` 转为 `replied`，写入 `bp_reply`、`replied_by`、`replied_at`。
  - 仅向原发信员工 `sender_peer_id` 定向推送 SSE `bp_echo` 事件，并可通过 `GET /api/oasis/bp_echo_box?peerId=<id>` 拉取回音匣记录。
- **公开树洞回应**：写入 `manager_replies`，并可同步将关联待回应/回应中帖子推进至 `resolved`，全员广播 SSE `tree_reply`。

---

## 6. 多人内测空间与像素宠守护 (`R5`)

- **部门持久化**：`peers.dept_id` 持久化于 SQLite，重启后恢复；`shared_pads` 主键升级为 `(dept_id, pad_idx)` 复合主键，各部门独立拥有 `0..15` 共 16 块花圃地块（未传 `deptId` 默认指向试点部门 `dept_agent` 以保持历史客户端兼容）。
- **单一激活宠物与每日守护上限**：每位同学限激活 1 只像素小宠（重复 `forge_pixel_pet` 原地升级更新）；`POST /api/oasis/raid_event` 追踪 `pet_guard_daily` 当日守护次数并按宠物等级强制封顶 **`Lv1=5 -> Lv2=10 -> Lv3=15 -> Lv4=20`**。

---

## 7. v30.0 BP 分流闭环、按月历史趋势、全服公告、经济配置与运营数据 Agent

### 7.1 BP 分流与待办治理 (`admin_assignments` & `admin_dismissals`)

- **`POST /api/oasis/admin/assign`**（BP 专属，非 BP 显式角色返回 `403 hrbp_role_required`）
  - **请求体**: `{ "itemId": "...", "target_dept": "dept_growth", "target_lead": "商业化增长组负责人（周敏）", "note": "请于本周五前同步", "role": "hrbp" }`（同时兼容 `targetDept` / `targetLead`）
  - **行为**: 持久化至 SQLite `admin_assignments` 表，广播 SSE `admin_update` 事件，并返回 `{ "ok": true, "assignment": { ... } }`。当关联议题通过 `publish_reply` 回应后，对应分配状态自动流转为 `replied`。
- **`POST /api/oasis/admin/dismiss`**（BP / 总监 / 部门负责人均可使用）
  - **请求体**: `{ "itemId": "...", "role": "hrbp|director|manager", "reason": "暂无需回应" }`
  - **行为**: 持久化至 `admin_dismissals`，广播 SSE `admin_update`，返回 `{ "ok": true, "dismissal": { ... } }`。
- **`POST /api/oasis/admin/restore`**
  - **请求体**: `{ "itemId": "..." }`
  - **行为**: 从 `admin_dismissals` 移出，恢复至活跃待办队列，广播 SSE `admin_update`。
- **`GET /api/oasis/admin/triage_state`**
  - 返回 `{ "ok": true, "assignments": { ... }, "dismissals": { ... } }`，自动屏蔽 `<7` 人雾中部门分配记录，用于前端页面加载时持久化回填。

### 7.2 组织氛围历史趋势（按月 MoM 默认 + 按周参考）

- **`GET /api/oasis/admin/trends?granularity=month|week&deptId=<id|all_bu>&role=hrbp|director|manager`**
  - **默认粒度**: `granularity=month`（返回近 6 个月如 `2026-07` 至 `2026-12`），可选 `granularity=week`（近 6 周）。
  - **返回指标**: 仅包含正向三维 `ethos`（风气）、`morale`（士气）、`confidence`（信心）及 `totalVoices`、`responseRate`、`latestDeltas`；严禁包含任何个人绩效/时长/离职倾向字段。
  - **隐私保护**: `<7` 人小团队直接返回 `fogMasked: true` 与 `series: []`；`all_bu` 汇总自动剔除雾中部门样本。

### 7.3 全服游戏弹窗公告广播 (`announcements`)

- **`POST /api/oasis/admin/announcement`**（BP 专属）
  - **请求体**: `{ "role": "hrbp", "title": "...", "body": "...", "level": "normal|welfare|important", "author": "组织HRBP" }`
  - **行为**: 持久化至 `announcements`，并**立即向全部在线 SSE 订阅者发布 `event: announcement`**（`zone: "all"`，绕过 AOI 房间过滤确保全地图在线同事即时弹窗接收）。
- **`GET /api/oasis/announcements`**（支持 `?includeRevoked=1`）
  - 默认按 `created_at DESC` 返回全部生效中（`active = 1`）的公告列表。
- **`POST /api/oasis/admin/announcement/revoke`**（BP 专属）
  - **请求体**: `{ "role": "hrbp", "id": "ann_xxx" }`
  - **行为**: 将公告标记为 `active = 0`，并广播 SSE `announcement_revoke` 通知在线端撤回。

### 7.4 星光货币与抽卡配置 (`economy_config`)

- **`GET /api/oasis/economy_config`**
  - 返回当前生效的 `10✨ ≈ ¥1` 平衡星光经济与抽卡配置（默认 `singleCost: 50`, `tenCost: 450`, `pityMax: 80` 及终极大奖 / L4 / L3 品牌周边清单与季度库存）。
- **`POST /api/oasis/economy_config`**（BP 专属）
  - 校验数值范围与脱敏字符串后持久化写入 SQLite `economy_config`，并广播 SSE `admin_update` (`kind: "economy_config"`)。

### 7.5 运营数据 Agent 与数字员工预览 (`ops_agent_config` & `ops_feedback_tickets`)

- **`GET /api/oasis/admin/ops_agent`**
  - 实时统计 SQLite 中五大核心模块活跃度（`世界树共鸣`、`部门 Top Skill`、`灵宠守护与对战`、`星光兑换与换装`、`好友互助社交`），生成大白话运营优化建议、定时推送配置、格式化群简报预览（`reportPreview`）与数字员工反馈处理队列（`digitalEmployeeInbox`）。
- **`POST /api/oasis/admin/ops_agent/schedule`**（BP 专属）
  - 支持两类操作：
    1. 保存定时推送任务（`action: "save_schedule"`，`frequency: "weekly"|"monthly"`，`sendTime`，`webhookUrl`，`channelName`）。
    2. 处理数字员工反馈单（`action: "resolve_ticket"|"create_task"|"reopen_ticket"`，`ticketId`）。

---

## 8. 共享办公点歌台、火山方舟 5★ 出金祝贺代理与 MP4 字节范围流式播放

### 8.1 共享大屏点歌台 · 真实全厅同步流媒体 (`jukebox_queue` + 全局 SSE `jukebox_update`)

- **`GET /api/oasis/jukebox`**
  - 返回 `{ ok: true, nowPlaying, current, queue, history, startedAt, serverTime, updatedAt, hostCapabilities: { isLocalHost, hasNeteaseApp, hasQQMusicApp } }`。
  - 每条曲目包含 `audioUrl`、`proxyUrl`、`coverUrl`、`startedAt`、`durationSec`；所有在线浏览器可按 `serverTime - startedAt` 对齐精确同步进度；默认预置验证可播曲目 `晴天 - 周杰伦` 与 `稻香 - 周杰伦`。
- **`GET /api/oasis/jukebox/search?q=<query>`**
  - 查询 iTunes Search API（5s 超时，优先 `country=cn` 并在空结果时自动平滑回落至 `tw`/`sg` 与精选歌单兜底），返回 `{ ok: true, query, source, results: [{ title, artist, album, audioUrl, proxyUrl, coverUrl, durationSec, platform: "stream" }] }`。
- **`GET /api/oasis/jukebox/audio_proxy?url=<encoded_url>`**（同时支持 `HEAD` 与 `Range`）
  - 严格 SSRF 白名单流式代理：仅放行 `https://audio-ssl.itunes.apple.com/`、`https://music.163.com/song/media/outer/url`、`https://m7.music.126.net/`、`https://m8.music.126.net/` 及本地 `/data/jukebox_audio/`（含重定向链逐跳校验，拒绝一切私网/localhost/IP/任意域名 -> `403 audio_url_not_allowlisted`）。返回 `audio/mp4` / `audio/mpeg` + `Accept-Ranges: bytes` + `Access-Control-Allow-Origin: *`。
- **`POST /api/oasis/jukebox/upload_audio`** & **`GET /api/oasis/jukebox/local_audio/<filename>`**
  - 支持员工上传本地 `.mp3` / `.m4a` / `.ogg` / `.wav` 文件（最大 `15 MB`，同时支持 JSON `audioBase64`/`dataUrl` 与原始二进制 Body + Header/Query 元数据），安全落盘至 `data/jukebox_audio/<safe_id>.<ext>`，立即入队并广播 `jukebox_update`；`/local_audio/<filename>` 原生支持 RFC 7233 `206 Partial Content` 字节范围播放。
- **`POST /api/oasis/jukebox/request`**
  - 请求体：`{ title, artist, platform: "stream"|"netease"|"qq"|"lofi"|"local", neteaseId, qqUrl, audioUrl, coverUrl, durationSec, requester, note }`。
  - 未传 `audioUrl` 时自动执行 2.5s 快速曲库检索补齐可播 `audioUrl` 与 `coverUrl`；当曲目进入 `playing` 状态时自动写入 `started_at = time.time()` 并全服广播 `jukebox_update`。
- **`POST /api/oasis/jukebox/upvote`**
  - 请求体：`{ id }`（兼容 `trackId`），对队列中曲目 `votes + 1` 并广播 `jukebox_update`。
- **`POST /api/oasis/jukebox/next`**（同时兼容别名 `POST /api/oasis/jukebox/skip`）
  - 将当前 `playing` 标记为 `played`，按 `votes DESC, created_at ASC` 提升队首曲目为 `playing`、刷新 `started_at = time.time()` 并广播 `jukebox_update`。
- **`POST /api/oasis/jukebox/host_open`**（**严格仅限本机 `127.0.0.1` / `::1`**，非本机来源一律返回 `403 localhost_only`）
  - 仅接受严格白名单构造的安全链接（`orpheus://song/<digits>`、`https://music.163.com/...`、`https://y.qq.com/...`、`qqmusicmac://...`），以 `subprocess.Popen(["open", safe_url], shell=False)` 唤起本机客户端，绝不将任意用户输入传入 Shell。

### 8.2 火山方舟 5★ 抽卡祝贺语代理 (`POST /api/oasis/ark/gacha_blessing`)

- 请求体：`{ prizeName, variant: "starrail"|"genshin"|"jjk", nickname }`（兼容 `playerName`）。
- 服务端从环境变量或工作区 `.env` 安全读取 `VOLC_ARK_API_KEY` 与 `VOLC_ARK_BASE_URL`（绝不写入日志或响应），调用 `doubao-seed-2-1-lite-260915`（`max_tokens: 72`, `temperature: 0.85`, 超时 `2.3s`）生成一句 36 字内对应风格祝贺语；未配置密钥、离线或超时均无感降级至风格化精选文案，返回 `{ ok: true, blessing, source: "ark"|"fallback", variant }`。

### 8.3 `.mp4` 静态媒体 HTTP Range (`206 Partial Content`)

- 静态媒体路由对 `.mp4`（如 `media/gacha/*.mp4`）自动返回 `Content-Type: video/mp4` 与 `Accept-Ranges: bytes`，并完整支持 `Range: bytes=start-end` / `bytes=start-` / `bytes=-suffix` 返回 `206 Partial Content`、`Content-Range` 与精确 `Content-Length`（非法或越界范围返回 `416 Range Not Satisfiable`），确保 Safari 与 Chrome `<video>` 原生无缝拖拽与有声播放。

---

## 9. v31.0 好友审批流、世界树许愿池与状态同频、披萨共创厨房、双宠融合孵化窝与管理端全角色 MoM 趋势

### 9.1 好友申请与审批闭环 (`friend_requests`)

- **`POST /api/oasis/friend/request`**：`{ fromPeer, fromName, fromRole, toPeer, toName }` -> 写入 `pending` 申请并广播全局 SSE `friend_request` (`zone: "all"`)。
- **`POST /api/oasis/friend/respond`**：`{ requestId, action: "accept"|"decline", peerId }` -> 更新状态；同意时同步写入双向 `live_friendships` 与内存 `FRIENDS_BY_PEER`，广播 `friend_accepted`（拒绝则广播 `friend_declined`），双方立即出现在好友列表并可互邀组建披萨小队。
- **`GET /api/oasis/friend/requests?peerId=...`**：返回 `incoming`、`outgoing`、`acceptedFriendPeerIds` 与实时在线富化 `friends`。

### 9.2 世界树投币许愿池、实时树态同频与发声采纳星光

- **`POST /api/oasis/tree/coin_toss`**：`{ deptId, peerId, nickname, wishText? }` -> 持久化递增部门许愿池能量（`+10`）与投币次数，广播 SSE `tree_coin_toss` (`zone: "all"`)。另提供 `GET /api/oasis/tree/wishing_pool?deptId=...` 拉取聚合状态。
- **`POST /api/oasis/tree/state_sync`**：`{ deptId, treeMode }`（支持 `thriving | withered | petrified | overtime`）-> 持久化至 `tree_state_overrides` 并广播 SSE `tree_state_sync` (`zone: "all"`)，`GET /api/oasis/tree_wall` 同步生效。
- **发声采纳星光隔离结算**：`POST /api/oasis/admin/publish_reply` 返回 `adoptedStarlightBonus: 35` 并广播 `tree_adopted_reward`，将「世界树日常滋养材料（按部门心声活跃）」与「发声采纳星光值（用于星光兑换实物周边）」清晰解耦。

### 9.3 披萨厨房跨角色共创 (`pizza_kitchen_orders`)

- **`GET /api/oasis/pizza_kitchen`**：返回进行中团队披萨订单（`activeOrders`）、已出炉杰作画廊（`bakedMasterpieces`）与 绿洲推荐 AI First 跨角色工作流（`gbuRecommendedWorkflows`）。
- **`POST /api/oasis/pizza_kitchen/contribute`**：`{ orderId?, teamId, teamName, workflowTitle, role, nickname, title, summary, fileName? }` -> 自动映射角色层级（`Architect -> crust`、`ProdBuilder -> toppings`、`BizDriver -> finish`），计算角色匹配加成与跨角色协同倍率（三角色满贯解锁 **`2.5×`** 爆裂加成！），持久化并广播 SSE `pizza_update`。
- **`POST /api/oasis/pizza_kitchen/bake`**：`{ orderId }` -> 标记出炉并计算全队星光激励结算摘要（`payout`），广播 `pizza_update`。

### 9.4 双宠融合孵化窝 (`pet_fusion_eggs`)

- **`GET /api/oasis/pet_fusion?deptId=...`**：返回部门当前孵化中灵宠蛋（`activeEggs`）与已孵化融合宠（`hatchedPets`）。
- **`POST /api/oasis/pet_fusion/breed`**：传入两位同事的灵宠 `parentA` / `parentB`，按基础概率 `C 35% / B 30% / A 20% / S 11% / SSR 4%`（随亲代等级平滑加成）随机品阶与光晕色（`SSR` 为彩虹棱镜金光蛋），默认 `hatch_at = now + 20s` 持久化并广播 SSE `pet_fusion_update`。
- **`POST /api/oasis/pet_fusion/hatch`**：`{ eggId, instant? }` -> 孵化为继承双亲特性与组合技能的融合灵宠（附 `C / B / A / S / SSR` 品阶徽章），广播 `pet_fusion_update`。

### 9.5 管理后台全角色按月（MoM）历史趋势图

- `modules/admin_dashboard.js` 在 **总监（`director`）**、**部门负责人（`dept_lead`）** 与 **BP（`bp`）** 三角色的「本周概览」中均渲染交互式 SVG 按月（MoM）历史趋势图（`📈 组织氛围历史趋势 · 按月 MoM`，对接 `GET /api/oasis/admin/trends`），严格执行 `<7人` 「🌫️ 雾中」隐私遮罩与零禁用指标；季度调研文件上传框继续严格限定仅 BP 可见。

---

## 10. v32.0 MVP 评审决议核心接口 (`32.0.0-v1-mvp`)

> **全局术语统一**：`部门 Top Skill`（原知识画廊）、`部门 Skill 基地`（原部门菜园）、`部门公告`（原领导的看板）、`星光兑换`（原礼遇店）、`世界树 · 仅BP可见`（原匿名灯塔）；地图注册表 `VALID_MAP_IDS` 新增 `plaza`（绿洲中央广场）。

### 10.1 每日心情打卡与次日 Skill 评分闭环

#### `GET /api/oasis/daily_checkin/status?peerId=<id>&includeSameDay=0|1`
- 按新加坡时区（`UTC+8`，`YYYY-MM-DD`）判定当日日期 `todayDate`。
- 返回：
  ```json
  {
    "ok": true,
    "todayDate": "2026-12-01",
    "checkedInToday": false,
    "todayMood": null,
    "pendingSkillRatings": [
      {
        "id": "sdl_...",
        "workId": "wk_seed_agent_01",
        "workTitle": "多步工具调用防幻觉与幂等护栏 Skill",
        "category": "技术",
        "downloadedDate": "2026-11-30",
        "downloadedAt": 1796000000.0
      }
    ],
    "serverTime": 1796086400.12
  }
  ```
- `pendingSkillRatings` 默认仅返回 `downloaded_date < todayDate`（次日回访评价）且 `rated = 0` 的下载记录；传入 `includeSameDay=1` 时包含 `downloaded_date <= todayDate` 便于 QA 与测试即时验证。

#### `POST /api/oasis/download_work`（升级）
- 新增可选字段 `peerId`：传入时按 `(peer_id, work_id)` 唯一去重写入 `skill_downloads`，为次日 Skill 评分提醒提供可靠服务端记录，同时不修改 `agentStars`。

#### `POST /api/oasis/daily_checkin`
- **请求体**：
  ```json
  {
    "peerId": "peer_abc",
    "deptId": "dept_agent",
    "mood": "super_high | good | neutral | tired | stressed",
    "note": "可选一句话心情备注（自动脱敏）",
    "skillRatings": [
      { "workId": "wk_seed_agent_01", "stars": 5, "comment": "非常好用" }
    ]
  }
  ```
- **服务端防刷铁律**：
  - 同一 `(peer_id, todayDate)` 严格仅首次打卡发放 `+25✨`（`starlightAwarded: 25`, `alreadyCheckedIn: false`）；当日重复提交返回 `alreadyCheckedIn: true, starlightAwarded: 0`，但仍允许补交待评 `skillRatings`。
  - 每条首次提交的 `skillRatings`（`1..5` 星）发放 `+5✨`，单日上限 **`+15✨/天`**（`ratingStarlightAwarded`），同步标记 `skill_downloads.rated = 1` 并刷新 `shared_works` 的 `user_rating_avg`、`user_rating_count` 与缓存。
- **管理端聚合 (`GET /api/oasis/admin/overview`)**：新增 `dailyMoodSummary` 字段，仅返回匿名群体今日/近7日心情分布与正向占比，**绝不返回个人 `peer_id` 或 `note`**，且对 `<7人` 团队严格执行雾中保护（`fogMasked: true`）。

### 10.2 服务端权威星光兑换与唯一兑换码核销台

- **严格零虚券目录 (`MVP_REWARDS_CATALOG`)**：彻底移除一切「下午茶券」「咖啡券」，全部替换为公司实体周边与精选礼盒（支持线下凭码匿名领取）：
  1. `gift_canvas_tote` — 绿洲定制帆布托特包（`180✨`，库存 `40`）
  2. `gift_thermos_cup` — 星光保温随行杯（`320✨`，库存 `30`）
  3. `gift_oasis_hoodie` — 绿洲限定连帽卫衣（`680✨`，库存 `20`）
  4. `gift_mech_keyboard` — 客制化静音机械键盘（`1200✨`，库存 `10`）
  5. `gift_anc_headset` — 旗舰主动降噪耳机（`2200✨`，库存 `5`）
  6. `gift_brand_mystery` — 年度品牌精选礼盒（待张宣瑞确认最终实物）（`500✨`，库存 `15`）

#### `GET /api/oasis/rewards/catalog`
- 返回带实时剩余库存（`remainingStock`）的实物兑换清单及匿名领奖说明 `note`。

#### `POST /api/oasis/rewards/redeem`
- **请求体**：`{ "peerId": "...", "giftId": "gift_canvas_tote", "clientBalance": 500 }`
- **防刷校验**：校验 `giftId` 存在、`clientBalance >= cost`（若传入）、库存充足、单 `peerId` 每日最多兑换 `5` 次（超限返回 `429 daily_redemption_limit_reached`）。
- **唯一码生成**：使用 `secrets.token_hex` 生成密码学唯一码 `OASIS-<4HEX>-<4HEX>`，落库 `redemption_codes`（初始 `status = 'issued'`），返回 `{ ok, code, gift, cost, status: "issued", createdAt, message }`。

#### `GET /api/oasis/rewards/my_codes?peerId=<id>`
- 返回该员工已获得的唯一兑换码与核销状态列表。

#### `GET /api/oasis/admin/redemption_codes?role=hrbp` & `POST /api/oasis/admin/redemption_codes/verify`
- **严格 BP 权限**：非 `hrbp`/`bp` 返回 `403 hrbp_role_required`。
- **零员工身份铁律**：核销台列表与核销响应**绝不返回 `peer_id`、姓名或工号**，仅返回 `code`、`giftId`、`giftName`、`cost`、`status`（`issued` / `claimed`）、`createdAt`、`verifiedAt`。
- 核销请求体：`{ "role": "hrbp", "code": "OASIS-XXXX-XXXX" }` -> 将 `status` 置为 `claimed` 并写入 `verified_at`。

### 10.3 Skill 上传硬安全红线与查重护栏

- **512 KB 专属请求体上限**：`POST /api/oasis/share_work` 与 `POST /api/oasis/skill_precheck` 允许最大 `524288` 字节 JSON 载荷。
- **敏感薪酬/隐私/明文鉴权硬拦截 (`HTTP 400 sensitive_data_blocked`)**：
  - `_scan_skill_sensitive_data()` 扫描 `title`、`summary`、`body` 与 `bundleFiles`，严禁自动脱敏伪造；命中薪酬/工资条/年终奖明细/底薪/调薪名单/股票授予/期权明细/个人绩效等级/身份证号/银行卡号/薪资表/`payroll`/`salary sheet` 或 `Bearer`/`ark-`/`sk-`/`sso_token`/`cookie` 立即拒绝上传。
- **AI 语义相似度查重拦截 (`HTTP 409 plagiarism_suspected`)**：
  - `_check_skill_plagiarism()` 对归一化文本构建字符 3-gram + 词元集合，计算与现有 `shared_works` 的 Jaccard + Dice 综合相似度；当文本有效长度 `>= 18` 且相似度 `>= 0.72`（且非同 `workId` 更新）时拦截并返回 `similarity` 与 `matchedTitle`。
- **文档路径脱敏与纯匿名展示**：
  - `_sanitize_skill_md_secrets()` 清除 `/Users/...` 等本机路径与意外凭证片段。
  - `share_work` 永不要求真实姓名/工号，前端展示统一使用纯匿名代号 `绿洲伙伴 #XXXX`，`author_peer_id` 严格仅落库不对外下发。

### 10.4 统一世界树 (`visibility: 'public' | 'private_bp'`) 与私聊去重修复

- **`POST /api/oasis/tree_post`**：支持 `visibility: "public"`（默认）或 `"private_bp"`（`仅自己可见（仅 BP 可见）`）。当 `visibility == "private_bp"` 时，后端直接写入 `bp_whispers` 表，**永不写入 `tree_posts` 公开墙**，且 SSE 仅定向推送给发信人与 HRBP。
- **`GET /api/oasis/tree_wall?peerId=<id>`**：传入 `peerId` 时额外返回 `myPrivatePosts`（仅当前发信人自己的 `bp_whispers` 记录），实现统一世界树内私密回音查看。
- **`POST /api/oasis/friend_chat`（Bug 4 去重修复）**：新增可选 `clientMsgId`；若命中相同 `clientMsgId` 或 `6.0` 秒内相同 `(fromPeerId, toPeerId, text)` 重复提交，直接返回既有消息与 `chatHistory`（`deduplicated: true`），不插入重复行也不重复广播 SSE。

### 10.5 真实组织架构一键切换与清库脚本

- **配置模板**：`data/real_org_config.example.json`（标准字段：`departments: [{ id, name, o3Leader, o4Leader, memberCount }]`，强制校验 `fogPrivacyMinMembers >= 7`）。
- **执行脚本**：
  ```bash
  # 仅切换真实部门与 O-3/O-4 负责人映射
  python3 scripts/apply_real_org_roster.py --config data/real_org_config.json

  # 切换组织名单并清空合成测试数据（保留精选 Demo 种子）
  python3 scripts/apply_real_org_roster.py --config data/real_org_config.json --wipe-test-data --keep-demo-seeds

  # 切换组织名单并彻底清空所有业务运行表（纯净首日开服）
  python3 scripts/apply_real_org_roster.py --config data/real_org_config.json --wipe-test-data
  ```
- 脚本同步更新 SQLite `dept_roster_config` 并生成 `data/real_org_active.json`；`oasis_sync_server.py` 启动时会自动检测并加载 `data/real_org_active.json`。

### 10.6 管理后台分角色密码鉴权门禁 (`admin_role_passwords`)

为避免普通员工误入管理后台查看总监 / 部门负责人 / BP 视角，管理后台接入分角色密码门禁（后续平滑接入团队IM SSO 自动鉴权），并支持管理者登录后自助修改各自视角密码：

- **SQLite 表**：`admin_role_passwords(role TEXT PRIMARY KEY, password_hash TEXT, updated_at REAL)`，自动建表并按加盐 `SHA-256`（`sha256$<salt_hex>$<digest_hex>`）写入初始默认密码：
  - `director`（总监 · 全 BU 视角）：`oasis-director`
  - `manager`（部门负责人 · 本部门视角，兼容别名 `dept_lead`）：`oasis-lead`
  - `hrbp`（HRBP · 氛围运营与核销台，兼容别名 `bp`）：`oasis-hrbp`
- **`POST /api/oasis/admin/auth`**：
  - **请求体**：`{ "role": "director|manager|dept_lead|bp|hrbp", "password": "..." }`
  - **成功响应 (`200 OK`)**：签发短周期内存会话令牌（`secrets.token_urlsafe(24)`，默认 12 小时 TTL），返回 `{ "ok": true, "role": "director|manager|hrbp", "token": "...", "roleLabel": "...", "expiresAt": <epoch>, "ttlSec": 43200 }`。
  - **失败响应 (`401 Unauthorized`)**：`{ "ok": false, "error": "invalid_password", "message": "密码不正确，请重试或联系 HRBP 获取对应视角密码" }`。
- **`POST /api/oasis/admin/auth/change_password`**：
  - **请求体**：`{ "role": "director|manager|dept_lead|bp|hrbp", "currentPassword": "...", "newPassword": "..." }`
  - **校验与落盘**：校验当前密码正确性（失败返回 `401 invalid_password`）与新密码长度（`6..64` 位，过短返回 `400 password_too_short`），生成新随机盐并更新 `admin_role_passwords`，返回 `{ "ok": true, "role": "...", "roleLabel": "...", "updatedAt": <epoch>, "message": "密码已更新并立即生效" }`。
- **`GET /api/oasis/admin/auth/verify?token=<token>&role=<optional_role>`**：
  - 校验会话令牌是否在 12h 有效期内及是否匹配目标视角，返回 `{ "ok": true, "valid": true|false, "role": "...", "roleLabel": "..." }`。
- **向后兼容**：既有 `GET /api/oasis/admin/*` 与写接口保持向后兼容，由 `admin.html` 前端门禁严格在 UI 层阻断未验证访问，并支持会话级多视角解锁、顶部切换账号锁屏与修改密码抽屉。

---

## 11. 给建豪的后台数据留存字段与表结构清单

> **数据库引擎**：SQLite 3（WAL 模式，`data/oasis_live.db`），全库严格遵循 **零真实姓名 / 零工号 / 零手机号 / 零个人绩效 / 零在线时长追踪** 隐私合规铁律。

| SQLite 表名 | 业务模块 | 留存核心字段（Column） | 隐私与脱敏留存说明 |
|---|---|---|---|
| `daily_mood_checkins` | 每日心情打卡 | `id`, `peer_id`, `dept_id`, `checkin_date` (`YYYY-MM-DD`, UTC+8), `mood`, `mood_score` (`1..5`), `note`, `starlight_awarded`, `created_at`；唯一约束 `UNIQUE(peer_id, checkin_date)` | `peer_id` 仅用于服务端防刷（每日限领一次 `+25✨`）；管理端仅返回匿名群体分布，`<7人` 部门强制雾中遮罩。 |
| `skill_downloads` | Skill 下载与次日回访队列 | `id`, `peer_id`, `work_id`, `work_title`, `category`, `downloaded_date`, `downloaded_at`, `rated` (`0\|1`)；唯一约束 `UNIQUE(peer_id, work_id)` | 仅用于触发次日 Skill 评分提醒，不向管理者或他人展示下载人身份。 |
| `skill_ratings` | 员工 Skill 实用评分 | `id`, `peer_id`, `work_id`, `stars` (`1..5`), `comment`, `rating_date`, `created_at` | `comment` 自动脱敏；用于汇总 `shared_works.user_rating_avg` 与 `user_rating_count`，单日奖励封顶 `+15✨`。 |
| `redemption_codes` | 星光兑换与唯一码核销台 | `code` (`OASIS-XXXX-XXXX`, PK), `peer_id`, `gift_id`, `gift_name`, `cost`, `status` (`issued\|claimed`), `created_at`, `verified_at` | `peer_id` 仅用于本人查询「我的兑换码」与防刷限流（`5次/天`）；BP 核销台接口严格不返回 `peer_id` 与任何身份信息。 |
| `shared_works` (`shelf_works`) | 部门 Top Skill 货架 | `work_id`, `author_name` (`绿洲伙伴 #XXXX`), `author_peer_id`（仅库内）, `dept_id`, `dept_name`, `category`, `role`, `title`, `summary`, `file_name`, `content_preview`, `downloads`, `agent_stars`, `ai_extract_score`, `manual_stars`, `user_rating_avg`, `user_rating_count`, `rating_standard`, `created_at` | 强制纯匿名显示 `author_name`；上传前强制执行薪酬/隐私/凭证硬拦截与 0.72 查重拦截，并脱敏本机路径。 |
| `tree_posts` | 世界树公开心声墙 | `post_id`, `dept_id`, `author_peer_id`（仅库内）, `category`, `dimension` (`ethos\|morale\|confidence`), `severity` (`P0\|P1\|P2`), `content`, `resonance`, `liked_peers_json`, `visibility`, `guardrail_reason`, `mention_target`, `polished_used`, `auto_converted`, `cluster_key`, `reply_status`, `due_at`, `moderation_status`, `moderated_at`, `nudge_count`, `last_nudged_at`, `created_at` | 对外统一映射匿名树友别名；严禁存入 `private_bp` 私密帖；小度护栏拦截/转化极端措辞。 |
| `tree_comments` | 世界树公开接话评论 | `id`, `post_id`, `author_peer_id`（仅库内）, `content`, `created_at` | 内容自动脱敏与护栏校验；对外仅展示匿名树友代号。 |
| `manager_replies` | 管理者公开整体回应 | `id`, `dept_id`, `target_type`, `target_id`, `category`, `manager_role`, `reply_title`, `reply_text`, `helpful_votes`, `neutral_votes`, `unhelpful_votes`, `rated_peers_json`, `created_at` | 用于统计「答到了」好评率与 5 工作日 SLA 闭环指标。 |
| `bp_whispers` | 世界树 · 仅BP可见（私密回音匣） | `id`, `ticket_code`, `dept_id`, `peer_id`（仅库内）, `tag`, `content`, `status` (`pending_bp\|replied`), `bp_reply`, `replied_by`, `due_at`, `nudge_count`, `last_nudged_at`, `created_at`, `replied_at` | 严格隔离于 `tree_posts`；仅 `role=hrbp` 可在后台读取及回复，回复通过 SSE `bp_echo` 仅推送给原发信 `peer_id`。 |
| `peers` & `peers_checkpoint` (`live_presence`) | 实时在线形象与座位同频 | `peer_id`, `anon_name`, `role`, `species`, `outfit_id`, `status_key`, `map_id`, `office_zone`, `assigned_zone`, `assigned_desk_code`, `x`, `y`, `desk_code`, `pet_name`, `pet_emoji`, `pet_json`, `updated_at` | 仅保留瞬时在线坐标与形象（90s TTL 自动清理），**绝不记录历史在线时长、打卡考勤或离线关机状态**。 |
| `shared_pads` | 部门 Skill 基地（16 地块） | `dept_id`, `pad_idx` (`0..15`), `building_id`, `level`, `owner_peer_id`, `owner_name`, `planted_json`, `updated_at` | 按部门独立隔离的部门 Skill 基地状态与技能树种植记录。 |
| `live_friendships` & `friend_requests` | 好友关系与审批流 | `live_friendships(pair_key, peer_a, name_a, species_a, role_a, peer_b, name_b, species_b, role_b, created_at)`；`friend_requests(id, from_peer, from_name, from_role, to_peer, to_name, status, created_at)` | 双向好友状态，用于私聊与披萨厨房组队。 |
| `live_messages` | 同事 1:1 实时轻聊 | `id`, `pair_key`, `from_peer_id`, `from_name`, `to_peer_id`, `to_name`, `msg_text`, `client_msg_id`, `created_at` | 每对好友最多保留近 40 条，支持 `client_msg_id` 与 6s 防重；严格定向推送不泄密。 |
| `raid_events` & `pet_guard_daily` | 像素宠互动与每日守护封顶 | `raid_events(id, actor_name, pet_name, pet_emoji, target_dept, action_kind, detail_text, created_at)`；`pet_guard_daily(peer_id, date_ymd, pet_level, guarded_starlight, updated_at)` | 防止宠物守护刷星光（Lv1=5 / Lv2=10 / Lv3=15 / Lv4=20 每日上限）。 |
| `quarterly_surveys` | 季度组织氛围调研对照 | `dept_id`, `quarter`, `ethos_score`, `morale_score`, `confidence_score`, `ai_adoption_score`, `response_rate`, `key_finding`, `is_demo_baseline`, `updated_at` | 仅 BP 可上传拆分；`<7人` 部门对全部角色强制输出 `雾中保护`。 |
| `dept_roster_config` | 真实组织架构与 O-3/O-4 映射 | `dept_id`, `name`, `dept_group`, `lead_title`, `is_pilot`, `member_count`, `base_config_json`（含 `o3Leader`/`o4Leader`）, `updated_at` | 强制锁定 `fogPrivacyMinMembers >= 7`，自动剥离一切 PII 键。 |
| `bp_nudges`, `admin_assignments`, `admin_dismissals` | BP 运营催办、分流与待办归档 | `bp_nudges(nudge_key, dept_id, target_id, nudge_count, last_nudged_at)`；`admin_assignments(item_id, target_dept, target_lead, note, assigned_by, assigned_at, status)`；`admin_dismissals(item_id, role, dismissed_by, dismissed_at, reason)` | 全量持久化 BP 分配给负责人的任务状态与忽略归档记录。 |
| `announcements`, `economy_config`, `ops_agent_config`, `ops_feedback_tickets` | 部门公告、经济配置与运营 Agent | `announcements(id, title, body, level, author, created_at, active)`；`economy_config(key, value_json, updated_at)`；`ops_agent_config(key, value_json, updated_at)`；`ops_feedback_tickets(id, channel, category, summary, suggested_action, status, created_at, resolved_at)` | 全部为组织级运营配置与脱敏模块统计，零个人维度字段。 |
| `sync_webhooks` | 内部平台双向同步订阅 | `id`, `url`, `events_json`, `secret`（仅签名，接口不回显）, `active`, `created_at` | 支持 `HMAC-SHA256` 签名派发 `agent_rating_sync` / `share_work` / `quarterly_survey_upload` / `roster_sync`。 |
| `admin_role_passwords` | 管理后台分角色密码鉴权 | `role` (`director\|manager\|hrbp`, PK), `password_hash` (`sha256$<salt>$<hex>`), `updated_at` | 仅存随机加盐 SHA-256 哈希，不存明文密码、不绑定个人身份；会话 Token 仅存于服务端内存（12h TTL）。 |
| `org_member_hash_index` | 服务端专用组织成员哈希索引 | `emp_id_hash`, `email_hash`, `dept_id`, `o4_id`, `o5_id`, `manager_hash`, `is_manager`, `role`, `updated_at` | 仅存加盐 `HMAC-SHA256` 哈希用于 `POST /api/oasis/auth/resolve_member`；**严禁在任何公开/前端 GET 接口暴露**，原始 `.xlsx` 解析后即刻销毁。 |
| `jukebox_queue`, `tree_wishing_pool`, `tree_state_overrides`, `pizza_kitchen_orders`, `pet_fusion_eggs` | 大厅共创娱乐模块状态 | 点歌队列（`jukebox_queue`）、世界树许愿池与树态覆写（`tree_wishing_pool`, `tree_state_overrides`）、披萨跨角色共创订单（`pizza_kitchen_orders`）、双宠融合孵化窝（`pet_fusion_eggs`） | 纯趣味共创与氛围体验留存，均以匿名昵称与部门粒度存储。 |
