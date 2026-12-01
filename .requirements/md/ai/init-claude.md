# 需求1处理结果：Claude 相关设置完善

> 执行时间：2026-12-01
> 依据：`.requirements/ai/ai.txt` —— 本次仅执行**需求1**；需求2（MCP）、需求3（既有文件分析）按文档标注"本次忽略"，未执行。
> 项目背景第 2 条（lint/typecheck 忽略 AI 目录）已随需求1一并落实，见下文。

## 一、成果总览

按参考目录结构生成的完整 Claude Code 项目级配置：

```
├── CLAUDE.md                          # 项目核心指令（新建）
├── .claude/                           # 项目级配置主目录
│   ├── settings.json                  # 项目基础设置：权限 allow 清单 + hooks 注册（新建，提交到 Git）
│   ├── settings.local.json            # 本地个人覆盖配置（保留原有文件，Git 忽略）
│   ├── agents/                        # 自定义子代理（3 个）
│   │   ├── vben-explorer.md           # 只读代码库探索
│   │   ├── vben-feature-dev.md        # 业务功能开发
│   │   └── vben-api-integrator.md     # 后端接口对接
│   ├── skills/                        # 自定义技能（2 个）
│   │   ├── vben-new-module/SKILL.md   # 新增业务模块标准流程（含代码模板）
│   │   └── quality-gate/SKILL.md      # 提交前质量自检与修复流程
│   ├── rules/                         # 规则文件（4 个，由 CLAUDE.md @import 自动加载）
│   │   ├── code-style.md              # 代码风格（TS/Vue/样式/文案）
│   │   ├── directory-structure.md     # 目录归属判断
│   │   ├── dependency-management.md   # 依赖管理（catalog/workspace 协议）
│   │   └── git-workflow.md            # 分支/提交/发布规范
│   ├── commands/                      # 自定义斜杠命令（4 个）
│   │   ├── req.md                     # /req 执行 .requirements 下的需求文档
│   │   ├── new-page.md                # /new-page 脚手架新页面
│   │   ├── new-api.md                 # /new-api 生成 API 模块
│   │   └── check.md                   # /check 质量检查并修复
│   └── hooks/                         # 自动化钩子脚本（2 个，注册于 settings.json）
│       ├── format-on-edit.mjs         # Write/Edit 后自动 oxfmt 格式化
│       └── guard-bash.mjs             # 拦截危险 Bash 命令
```

## 二、各文件说明

### CLAUDE.md（项目核心指令）

Claude Code 每次会话自动加载的项目级指令。内容包括：

- 项目概览：vben-admin v5.7.0 monorepo 定位、技术栈（Vue 3.5 + TS + Vite + Tailwind 4 + Pinia）、多 UI 应用矩阵、Node/pnpm 环境要求；
- 目录结构速查（apps / packages/@core / packages/effects / internal / scripts / docs）；
- 常用命令表（dev/build/lint/format/check:type/check/test:unit/commit）；
- 关键约定速览：`#/*` 别名、`catalog:` 版本管理、路由 meta 规范、`$t()` 国际化、requestClient 统一请求、preferences 体系、Conventional Commits；
- AI 协作规范（自检要求、`/req` 工作流、团队配置与个人配置的边界）；
- 底部通过 `@.claude/rules/*.md` 导入 4 份细则规则，随会话上下文一并生效。

### .claude/settings.json（项目基础设置，提交 Git）

- `permissions.allow`：团队共享的免确认命令白名单——pnpm 常用子命令（lint/format/check/dev/build/test/install/commit）与 git 常规操作（status/log/diff/show/branch/add/commit）。此内容经用户确认后写入。
- `hooks`：注册两个钩子（见下）。
- 个人差异化配置（额外 MCP、个人允许命令等）继续写在 `.claude/settings.local.json`，两者合并生效、local 优先。

### .claude/agents/（子代理）

| 代理 | 工具 | 用途 |
| --- | --- | --- |
| `vben-explorer` | 只读（Glob/Grep/Read） | 动手前调研：定位"某功能在哪实现"，梳理调用链/依赖；内置仓库地图（各包职责、路径别名反查）。 |
| `vben-feature-dev` | 全部 | 按 vben 规范实现业务功能：页面/路由/文案/API/Store/权限六件套的具体写法、目录边界（业务进 apps，慎改 @core）、完成标准（过 lint+typecheck）。 |
| `vben-api-integrator` | 全部 | 接口层专属：requestClient 拦截器约定、`xxxApi` 命名、类型先行、backend-mock 联调；禁止组件内直连 axios。 |

### .claude/skills/（技能）

- `vben-new-module`：新增完整业务模块的标准流程，含 4 段可直接套用的模板（视图含 `defineOptions`、路由模块含 meta 全集、i18n json、API 模块），并提示 accessMode=backend 时静态路由不生成菜单、组件名与路由 name 对应等易错点。
- `quality-gate`：提交前自检顺序（lint → typecheck → check → test）与各类报错的修复套路（格式→`pnpm format`；类型→补类型不用 any 压制等），明确禁止 `--no-verify` 绕过钩子。

### .claude/rules/（规则，随 CLAUDE.md 自动加载）

4 份细则按主题拆分，避免 CLAUDE.md 膨胀：代码风格、目录归属（含"放哪/禁哪"对照表）、依赖管理（catalog 唯一版本源）、Git 工作流（分支命名、commitlint、lefthook、changesets 发版）。

### .claude/commands/（斜杠命令）

| 命令 | 用途 |
| --- | --- |
| `/req [路径]` | 读取需求文档（默认 `.requirements/ai/ai.txt`），识别"本次忽略"项后逐条执行，结果写回 `.requirements/ai/`。 |
| `/new-page <模块路径>` | 调用 vben-new-module 技能脚手架页面（视图+路由+文案，可选 API）。 |
| `/new-api <模块名>` | 按 api 层规范生成类型与请求函数，接口字段需与文档对齐、不凭空编造。 |
| `/check` | 按 quality-gate 技能跑质量检查并修复，仅修有把握的问题，存量问题列清单征求意见。 |

### .claude/hooks/（自动化钩子）

| 钩子 | 触发 | 行为 |
| --- | --- | --- |
| `format-on-edit.mjs` | PostToolUse（Write/Edit） | 对被修改文件执行项目格式化器 oxfmt（写模式）。仅处理 oxfmt 支持的扩展名（js/ts/vue/json/md/css/yaml 等）；自动跳过 `CLAUDE.md`、`.claude/`、`.requirements/`、dist 等路径；失败仅告警不阻断。从 cwd 向上定位仓库根，Windows 兼容，找不到本地 bin 时回退 `pnpm exec`。 |
| `guard-bash.mjs` | PreToolUse（Bash） | 输出 deny 决策阻断：① force push 到 main/master（含未指明分支的裸 force push；`--force-with-lease` 放行）；② `git branch -D main/master`；③ 在 main/master 上 `git reset --hard`（读 `.git/HEAD` 判断当前分支）；④ 灾难性 `rm -rf`（`/`、系统目录、家目录、项目根及其祖先）。 |

两个脚本均已手工验证（测试矩阵见"四、验证结果"）。纯 Node ESM、零依赖，`node` 即可运行（项目要求 Node ≥ 22.18，天然满足）。

## 三、配套的工程配置变更（项目背景第 2 条）

使 `pnpm lint` / `pnpm check:type` 等忽略 `CLAUDE.md`、`.claude/`、`.requirements/`：

| 文件 | 变更 |
| --- | --- |
| `oxfmt.config.ts` | ignorePatterns 新增 `'.requirements'`、`'CLAUDE.md'`（`.claude` 原已有）。 |
| `oxlint.config.ts` | 在继承 `@vben/oxlint-config` 基础上合并 ignorePatterns：`.claude`、`.requirements`、`CLAUDE.md`。 |
| `eslint.config.mjs` | `defineConfig()` 改为传入全局 ignores：`**/.claude/**`（内部配置原已有，此处显式声明）、`**/.requirements/**`、`CLAUDE.md`。 |
| `.stylelintignore` | 新增 `.requirements`、`CLAUDE.md`（`.claude` 原已有）。 |
| `cspell.json` | ignorePaths 新增 `CLAUDE.md`、`**/.claude/**`、`**/.requirements/**`（`pnpm check:cspell` 同样忽略）。 |
| `.gitignore` | 原 `.claude` 整目录忽略改为仅忽略 `.claude/settings.local.json`——`.claude/settings.json` 及 agents/skills/rules/commands/hooks 按需求结构纳入版本管理，团队共享。 |
| typecheck | 无需变更：各包 tsconfig 仅 include `src/**`，天然不涉及上述路径。 |

## 四、验证结果

- `pnpm lint`（oxfmt --check + oxlint + eslint + stylelint 并行）：**exit 0 通过**（1691 文件；期间 cspell.json 的 jsonc 数组排序问题已按 `jsonc/sort-array-values` 修复）。
- `pnpm check:type`（turbo，6 个任务）：**exit 0 通过**。
- 忽略配置探测：在 `.claude/`、`.requirements/` 下放置坏格式探针文件，oxfmt/oxlint 均不检查，删除探针后复跑 lint 通过。
- git 跟踪：`git check-ignore` 确认 `.claude/settings.local.json` 被忽略、`.claude/settings.json` 与 `CLAUDE.md` 正常纳入跟踪。
- `format-on-edit.mjs` 实测：坏格式 `.mjs` 文件被自动格式化为项目风格；`.claude/` 下文件被正确跳过。
- `guard-bash.mjs` 实测（15 条命令矩阵）：force push main→拦截、force push feature 分支→放行、裸 `git push -f`→拦截、`--force-with-lease`→放行、`branch -D main`→拦截、`reset --hard`（当前非保护分支）→放行、`rm -rf /`/`/etc`/`.`/`/data`→拦截、`rm -rf /tmp/junk`/`node_modules`/`dist`→放行、复合命令中的危险段→拦截、普通 push→放行。
- 新增的 skills/commands 已在本会话的可用技能列表中生效（quality-gate、vben-new-module、check、new-api、new-page、req）。

## 五、使用说明

1. **hooks 生效**：`.claude/hooks/` 的两个钩子在**下一次新会话**中自动加载（本会话启动时 settings.json 尚不存在）；会话内对 settings.json 的修改不热加载。
2. **规则加载**：`CLAUDE.md` 底部的 `@.claude/rules/*.md` 导入使其随每次会话自动进入上下文，无需手工引用。
3. **个人配置**：每人可继续在 `.claude/settings.local.json` 追加个人 allow 规则、启用 MCP 等（现文件已含个人权限与 MCP 列表，未改动）。
4. **团队同步**：`.claude/`（除 settings.local.json）与 `CLAUDE.md` 建议尽快提交入库，成员拉取后即获得同一套 agents/skills/rules/commands/hooks。

## 六、遗留与注意

- `settings.local.json` 中的 `enabledMcpjsonServers` 引用的 `.mcp.json` 当前不在仓库中（属个人/历史配置），如需团队共享 MCP，后续可另行评估（对应被忽略的需求2）。
- hooks 依赖本地 `node_modules/.bin/oxfmt`，首次 clone 需先 `pnpm install`；缺失时脚本会回退到 `pnpm exec`。
- 需求2（MCP 配置文档）、需求3（各配置文件分析文档）本次按需求文档标注忽略，待后续需求文档再启动。
