# 需求2处理结果：项目 MCP 配置说明

> 执行时间：2026-12-01
> 产出：项目级 MCP 配置文件 `.mcp.json`（仓库根目录，Git 跟踪，服务器集合经用户确认）+ 本说明文档。

## 一、MCP 与本项目的结合点

MCP（Model Context Protocol）是给 AI 客户端扩展外部工具能力的开放协议：一个 MCP 服务器进程通过标准协议向 Claude 暴露一组工具（tools）。对 Claude Code 来说，项目根目录的 `.mcp.json` 声明**项目级** MCP 服务器，随仓库分发给全团队。

本项目的配置原则：**只选内建工具覆盖不到、且贴合前端技术栈的能力**。所有包已逐一验证可从项目镜像源（`.npmrc` → `registry.npmmirror.com`）安装：

| 服务器 | 包 | 镜像源验证版本 | 定位 |
| --- | --- | --- | --- |
| context7 | `@upstash/context7-mcp` | 4.9.2 | 库文档实时检索 |
| playwright | `@playwright/mcp` | 0.0.86 | 浏览器自动化 |
| memory | `@modelcontextprotocol/server-memory` | 2.2.2 | 知识图谱持久化 |
| sequential-thinking | `@modelcontextprotocol/server-sequential-thinking` | 2.2.0 | 结构化推理 |

## 二、各 MCP 的特点与作用

### 1. context7 —— 实时框架文档（对本项目价值最高）

- **特点**：按库名检索并返回**当前版本**的官方文档片段，工具就两个：`resolve-library-id`（找库）→ `get-library-docs`（取文档，可带具体主题如 "defineOptions"、"createRouter guards"）。免费可用，配 API key 可提额。
- **解决什么问题**：模型知识有截止时间，而本框架用的新栈（Vue 3.5、Vite、Tailwind CSS 4、ant-design-vue、pinia、vue-i18n）迭代快——例如 Tailwind 4 的配置方式与 3 完全不同，凭记忆写极容易过时。写代码前先取一手文档，能显著降低"看起来对、其实版本不对"的返工。
- **在本项目的典型用法**：查 ant-design-vue 某组件的 v4/v5 属性差异；查 `@vueuse/core` 某函数签名；查 vben 升级依赖时的新版 breaking changes。

### 2. playwright —— 浏览器自动化（验证闭环）

- **特点**：微软官方 MCP，暴露 navigate / click / type / snapshot / screenshot 等浏览器操作工具，基于无障碍树与页面截图驱动真实 Chromium。
- **解决什么问题**：Claude 改完前端代码后，以往只能"编译/类型过了"就交付，页面真实表现无从验证。
- **在本项目的典型用法**：`pnpm dev:antd` 起服务（含 mock 后端）后，让 Claude 打开 `http://localhost:5666`，走登录 → 菜单 → 新改页面的完整链路，截图确认渲染与交互；回归时批量核对关键页面。与仓库既有的 `@playwright/test`（写测试用例）互补：MCP 面向交互式验证，测试套件面向自动化回归。
- **注意**：首次使用会下载浏览器二进制；`playwright` 服务器与项目的 playwright 测试共用生态。

### 3. memory —— 跨会话知识图谱

- **特点**：以实体-关系-观察（entities / relations / observations）三元组维护持久知识图谱，默认存 JSON 文件，提供创建、查询、检索工具。
- **解决什么问题**：会话之间天然失忆；纯文件记忆适合存"事实"，图谱适合存**结构化关联**（如"应用 A 的表单适配器依赖 @core 的 form-ui，后者升级影响 A/B 两个应用"这类网状信息）。
- **在本项目的典型用法**：沉淀模块依赖关系、后端接口约定、需求决策的上下文，联调期的接口约定尤其适合。
- **取舍说明**：Claude Code 自带文件式记忆（本机个人维度），memory MCP 是显式、结构化、可随团队讨论的维度，二者互补不冲突。

### 4. sequential-thinking —— 结构化推理

- **特点**：一个"思维草稿本"工具：分步记录推理过程，允许中途修正、分支、回溯，动态调整总步数。
- **解决什么问题**：复杂任务（多包重构、发布流程排查、依赖图分析）在长推理链上容易"想岔了不回头"。
- **在本项目的典型用法**：做跨 `apps`/`packages` 的重构方案推演、定位怪异构建/依赖问题时的假设-验证记录。
- **定位**：辅助型，按需启用，不改变模型能力本身。

## 三、为什么不配置 filesystem / git / fetch / web-search

这四类是社区最常见的 MCP，但**与 Claude Code 内建能力重复**，配了只是增加进程开销与授权面：

| 常见 MCP | 内建替代 | 结论 |
| --- | --- | --- |
| filesystem | Read / Write / Edit / Glob / Grep 工具 | 不配 |
| git | Bash 直接执行 git（且已有 guard-bash 钩子把关） | 不配 |
| fetch | WebFetch 内建工具 | 不配（官方 fetch server 包在 npmmirror 亦不可用） |
| web-search | WebSearch 内建工具 | 不配 |

`.claude/settings.local.json` 中历史遗留的 `enabledMcpjsonServers`（含上述名字）指向当前 `.mcp.json` 未定义的服务器，属无害冗余；其中 `memory`、`sequential-thinking` 与本次配置同名，会在新会话自动启用，`context7`、`playwright` 首次启动时按提示批准即可（或自行把名字加进该列表）。

## 四、使用与启用说明

1. **生效时机**：`.mcp.json` 为项目级配置，**新会话**启动时加载；Claude Code 对项目级服务器默认逐个征求批准，批准状态记录在本地。
2. **安装方式**：各服务器均 `npx -y` 拉起，走项目 `.npmrc` 的 npmmirror 镜像，首次运行下载、之后走 npx 缓存；离线环境首次配置需网络（或预执行一次 `npx -y <包名>` 预热缓存）。
3. **管理命令**：`claude mcp list` 查看已配置与连接状态；禁用某服务器可从 `.mcp.json` 删除条目，或在个人 `settings.local.json` 中不再启用。
4. **安全边界**：MCP 服务器是本机运行的独立进程，npx 按包名解析——包名以本文件为准，勿轻率改动/添加来源不明的服务器。

## 五、验证结果

- 4 个包均通过 `npm view`（npmmirror 源）验证存在，版本见第一节表格。
- `.mcp.json` 为合法 JSON，且已通过 `pnpm lint`（oxfmt --check 与 eslint 的 jsonc 检查，含 args 数组排序规则）。
- 集合内容与用户在交互确认中选择的"全部 4 个（推荐）"方案一致。

## 六、遗留与注意

- 服务器运行时的实际连通性需在**下一次新会话**中通过 `claude mcp list` 观察（本会话启动时 `.mcp.json` 尚不存在）。
- 如需为 context7 配 API key（提高文档接口配额），可在其 `env` 字段加入 `CONTEXT7_API_KEY`——属个人敏感信息，建议放 `settings.local.json` 层面的环境变量而非入库。
- 未来若团队引入新的高价值 MCP（如设计稿转码、接口平台联动），按本文件第一节表格的格式追加条目并补充说明即可。
