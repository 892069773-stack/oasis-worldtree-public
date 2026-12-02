# 组织架构保密底表隔离、BP 同步与中/英/日三语对接规范 (`ORG_ROSTER_SECURITY_SPEC.md`)

> **适用对象**：产品 / 研发同事 & HRBP  
> **核心目标**：
> 1. 满足 HRBP 保密要求：**真实人事与组织底表（`组织-管理者表.xlsx`）严禁进入 GitHub 仓库与公网静态站点（如 Surge.sh）**，开发同事在本地全程仅使用 1:1 仿真结构的全脱敏 Mock 数据开发；
> 2. 真实底表仅由授权人员（BP / 管理员）在受控内网服务器或本机 `local_secrets/` 目录导入同步；
> 3. 全链路预留并支持 **中文 (`zh`) / 英文 (`en`) / 日文 (`ja`)** 三语组织名称与界面国际化扩展。

---

## 1. 安全红线与文件隔离边界

以下规则已写入 `.gitignore` 与 `.surgeignore`，开发与发布时请共同遵守：

| 类别 | 路径 / 文件模式 | 是否允许入 Git | 是否允许发布到 Surge | 说明 |
| :--- | :--- | :---: | :---: | :--- |
| **脱敏 Mock JSON** | `config/org_roster.mock.json` | ✅ 允许 | ✅ 允许 | 100% 虚拟占位数据，结构与人数分布 1:1 仿真（11 个 O-3、25 个 O-4、3 个 O-5，含 2 个 `<7` 人 O-3 雾中边界），自带 `zh/en/ja` 字段 |
| **脱敏 Mock Excel** | `config/org_roster_mock.xlsx` | ✅ 允许 | ❌ 禁止 | 7 列标准表头，326 条全虚拟演示行（`@example.invalid`），供开发调试“BP 上传底表同步”功能 |
| **本地转换/审计脚本** | `scripts/import_org_roster.py` | ✅ 允许 | ❌ 禁止 | 纯 Python 3 标准库脚本：生成 Mock、在受控环境将真实 Excel 转为零明文 PII 运行态 JSON、执行零泄密扫描 |
| **真实底表与运行态** | `local_secrets/`、任意真实 `*.xlsx` / `*.csv` | ❌ **严禁** | ❌ **严禁** | 仅存于授权内网服务器或 BP/管理员本机受控目录（`chmod 600`） |
| **本地盐值密钥** | `local_secrets/.roster_salt` 或环境变量 `OASIS_ROSTER_SALT` | ❌ **严禁** | ❌ **严禁** | 用于单向 `HMAC-SHA256` 哈希员工邮箱/工号，切勿写入代码或仓库 |

> **关键原则**：即使使用公网 Surge.sh 做静态预览，也**绝对不可**将包含真实员工/真实组织底表的 JSON 打包发布到静态站（公网静态资源按 F12 即可直接下载明文）。真实数据必须由受控内网后端鉴权返回聚合结果。

---

## 2. 真实 Excel 标准表头与字段契约

BP 上传的组织底表（`.xlsx` 第一张工作表）遵循以下 7 列标准表头（脚本同样兼容 `config/org_roster_mock.xlsx`）：

| 列序 | 标准表头 | 含义 | 处理规则 |
| :---: | :--- | :--- | :--- |
| A | `员工编号` | 员工工号 | **严禁明文落库/下发**，仅计算加盐 `empIdHash` |
| B | `员工姓名` | 员工姓名 | **严禁明文落库/下发**，仅在导入时用于判断该员工是否出现在 `经理` 列（`isManager`） |
| C | `邮箱地址` | 公司邮箱 | **严禁明文落库/下发**，仅计算加盐 `emailHash`（用于 SSO/邮箱哈希匹配归属部门） |
| D | `O-3组织` | 一级部门（共 11 个） | 映射至 11 个部门花园槽位（`gardenMapSlot: 1..11`）；`<7` 人强制 `fogMasked: true` |
| E | `经理` | 直属管理者 | **严禁在前端/接口明文暴露个人姓名**；对外 `lead` 字段统一显示角色称谓（`部门负责人` / `Department Lead` / `部門責任者`），内部仅保留 `managerHash` |
| F | `O-4组织` | 二级团队（`-` 表示 O-3 直属） | `-` 或空值计入父级 O-3 `directMemberCount`；`<7` 人强制 `fogMasked: true` 与 `mergeIntoParent: true` |
| G | `O-5组织` | 三级小组（`-` 表示 O-4 直属） | `-` 或空值不单独建节点；`<7` 人强制 `fogMasked: true` 与 `mergeIntoParent: true` |

---

## 3. 运行态 JSON 结构（`config/org_roster.mock.json` / `local_secrets/org_roster.runtime.json`）

真实转换输出与 Mock 模板保持 **100% 相同 Schema**，包含 4 个顶级字段：

```json
{
  "meta": {
    "schemaVersion": "1.0.0",
    "isMock": true,
    "piiFree": true,
    "hashAlgorithm": "HMAC-SHA256-32hex",
    "locales": ["zh", "en", "ja"],
    "fogPrivacyMinMembers": 7,
    "stats": {
      "totalEmployees": 326,
      "o3Count": 11,
      "o3FogCount": 2,
      "o4Count": 25,
      "o4FogCount": 5,
      "o5Count": 3,
      "o5FogCount": 1,
      "managerRoleCount": 11
    }
  },
  "departments": [
    {
      "id": "dept_o3_01",
      "level": "O-3",
      "gardenMapSlot": 1,
      "name": "星云智能体研发部（示例）",
      "nameI18n": {
        "zh": "星云智能体研发部（示例）",
        "en": "Nebula Agent Engineering (Mock)",
        "ja": "ネビュラ・エージェント開発部（サンプル）"
      },
      "group": "O-3 部门",
      "groupI18n": { "zh": "O-3 部门", "en": "O-3 Division", "ja": "O-3 部門" },
      "lead": "部门负责人",
      "leadI18n": { "zh": "部门负责人", "en": "Department Lead", "ja": "部門責任者" },
      "memberCount": 74,
      "directMemberCount": 1,
      "fogMasked": false,
      "mergeIntoParent": false,
      "isPilot": true,
      "baseConfig": { "dailyWorkTarget": 2, "gardenMapSlot": 1 },
      "subTeams": [
        {
          "id": "dept_o3_01_o4_01",
          "level": "O-4",
          "parentId": "dept_o3_01",
          "name": "星云核心框架组",
          "nameI18n": { "zh": "...", "en": "...", "ja": "..." },
          "memberCount": 33,
          "fogMasked": false,
          "mergeIntoParent": false,
          "subTeams": []
        }
      ]
    }
  ],
  "rosterSyncPayload": {
    "fogPrivacyMinMembers": 7,
    "departments": [ "...直接兼容现有 POST /api/oasis/admin/roster_sync..." ]
  },
  "memberIndex": [
    {
      "empIdHash": "<32-char HMAC-SHA256>",
      "emailHash": "<32-char HMAC-SHA256>",
      "deptId": "dept_o3_01",
      "o4Id": "dept_o3_01_o4_01",
      "o5Id": null,
      "managerHash": "<32-char HMAC-SHA256>",
      "isManager": false,
      "role": "employee"
    }
  ]
}
```

---

## 4. 开发同事需要对接的 4 项改造点

请基于当前最新代码（`v32.1+`）以**零侵入 / 向后兼容**方式完成以下对接：

### 4.1 后端启动加载顺序（配置与数据分离）
在 `oasis_sync_server.py` 启动初始化部门表时，按如下优先级加载：
1. 若存在环境变量 `OASIS_ORG_ROSTER_PATH` 指定文件，或本地存在 `local_secrets/org_roster.runtime.json` → 加载受控真实运行态数据（仅服务端内存 / SQLite 使用，`memberIndex` **绝不**通过任何前端公开接口返回）；
2. 否则 → 自动回退加载 `config/org_roster.mock.json`（或内置默认部门列表），保证任何开发者拉完仓库即可无阻塞本地启动与跑通全部测试。

### 4.2 扩展 `POST /api/oasis/admin/roster_sync` 与 BP 上传底表入口
- **已有 JSON 同步接口**：`POST /api/oasis/admin/roster_sync` 已支持接收 `rosterSyncPayload`；建议放行并持久化 `nameI18n` / `groupI18n` / `leadI18n`、`gardenMapSlot`、`subTeams`（保留现有的 `fogPrivacyMinMembers >= 7` 强制校验与 PII 键剥离）。
- **新增 BP 专属 Excel 上传接口**（供 `admin.html` 的 **BP 运营中心** 调用）：
  - 端点建议：`POST /api/oasis/admin/roster_upload_xlsx`（强校验 `role === "hrbp" || role === "bp"`，非 BP 返回 `403 hrbp_role_required`）。
  - 服务端直接调用 `scripts/import_org_roster.py` 的解析与脱敏逻辑，在内存解析 `.xlsx`：
    - 立即对员工编号、邮箱、经理计算加盐 `HMAC-SHA256` 存入受控表，**原始 `.xlsx` 解析完立即丢弃，不落公网可访问目录、不写入日志**；
    - 刷新 `dept_roster_config` 与 11 部门菜园槽位映射；
    - 仅返回脱敏聚合摘要（如 `{ ok: true, o3Count: 11, o4Count: 27, fogMaskedCount: 2, totalEmployees: 326 }`），绝不回显任何个人姓名或邮箱。
  - **本地调试方式**：开发同事直接上传仓库内的 `config/org_roster_mock.xlsx` 进行全链路联调即可，全程无需接触真实底表。

### 4.3 鉴权与身份归属（无需存明文 PII）
- 后续接入团队IM / 公司 SSO 时，后端用同一盐值 `OASIS_ROSTER_SALT` 对登录用户的 `email` 或 `empId` 计算 `HMAC-SHA256`，匹配 `memberIndex` 即可确定该员工所属 `deptId` / `o4Id` 以及 `role`（`employee` / `manager`），全程零明文个人身份落库。

### 4.4 英文 (`en`) 与日文 (`ja`) 三语版本支持要求
1. **部门与角色名称优先读取 `nameI18n[lang]` / `groupI18n[lang]` / `leadI18n[lang]`**（`lang ∈ {"zh", "en", "ja"}`），缺失时自动回退至 `zh`（即兼容旧版字符串字段 `name`）。
2. **前端三语框架建议**：
   - 在 `index.html` 与 `admin.html` 顶栏提供语言切换胶囊（`中文 / EN / 日本語`，持久化至 `localStorage.oasis_lang`，默认跟随浏览器语言或 `zh`）；
   - 抽取轻量字典模块 `modules/i18n.js`（或 `locales/zh.json`、`locales/en.json`、`locales/ja.json`），覆盖导航栏、角色卡片、世界树回声墙、灯塔、领导看板 KPI 与 `<7` 人雾中保护提示（`雾中保护` / `Fog Protected (<7)` / `霧中保護（7名未満）`）。
3. **真实组织的三语译名隔离**：
   - 真实部门的英/日名称同样只维护在被 `.gitignore` 忽略的 `local_secrets/org_i18n_map.json` 中，导入脚本会自动合并进 `local_secrets/org_roster.runtime.json`，绝不提交到 GitHub。

---

## 5. 本地操作与安全验收命令

```bash
# 1. 开发同事重新生成/校验 1:1 脱敏 Mock JSON 与 Mock Excel（安全可提交）
python3 scripts/import_org_roster.py --generate-mock

# 2. 仅限授权人员（BP/管理员）在受控机器将真实 Excel 转换为本地脱敏运行态 JSON（严禁提交）
python3 scripts/import_org_roster.py \
  --input /path/to/组织-管理者表.xlsx \
  --export-i18n-skeleton local_secrets/org_i18n_map.json \
  --i18n-map local_secrets/org_i18n_map.json \
  --output local_secrets/org_roster.runtime.json

# 3. 将脱敏后的部门汇总结构一键推送至本机/受控后端（只推部门统计，不传个人索引）
python3 scripts/import_org_roster.py \
  --input /path/to/组织-管理者表.xlsx \
  --i18n-map local_secrets/org_i18n_map.json \
  --output local_secrets/org_roster.runtime.json \
  --push-local-server http://127.0.0.1:8800

# 4. 提交 GitHub 前必跑：全仓零泄密审计（扫描所有非忽略文件，确保 0 条真实 PII/组织名泄露）
python3 scripts/import_org_roster.py --audit-repo --real-xlsx /path/to/组织-管理者表.xlsx
```
