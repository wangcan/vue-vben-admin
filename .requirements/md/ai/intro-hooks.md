# hooks 目录分析

> 对应需求3。分析对象：`.claude/hooks/`（2 个脚本：`format-on-edit.mjs` 131 行、`guard-bash.mjs` 217 行，均为 Node ESM、零依赖）。

## 一、机制说明

hooks 脚本本身不会自动运行，它们由 `.claude/settings.json` 的 `hooks` 字段注册（详见 intro-settings.md）：

| 注册 | 事件与匹配器 | 脚本 |
| --- | --- | --- |
| PreToolUse | matcher `Bash` | `node .claude/hooks/guard-bash.mjs` |
| PostToolUse | matcher `Write\|Edit` | `node .claude/hooks/format-on-edit.mjs` |

**运行协议**：工具调用前/后触发，脚本从 **stdin 读取一段 JSON**（含 `tool_name`、`tool_input` 等），通过 stdout 输出 JSON 决策或退出码表达结果：

- PreToolUse 输出 `permissionDecision: "deny"` → **阻断**该工具调用，原因回传给 Claude；
- PostToolUse 非零退出仅作告警提示；exit 2 可把 stderr 反馈给 Claude；
- 脚本静默 exit 0 = 放行/无事发生。

钩子是"每次工具调用都会经过的关卡"，适合做**强制性格式化与安全拦截**——不依赖模型自觉。

## 二、两个脚本逐个分析

### 1. format-on-edit.mjs（131 行）—— 编辑后自动格式化

- **触发**：Claude 每次 Write/Edit 成功之后。
- **行为**：解析 stdin 取 `file_path` → 一系列跳过判断 → 调项目格式化器 **oxfmt**（写模式）格式化该文件。
- **跳过逻辑**（与项目 lint 忽略配置对齐）：
  - 扩展名白名单：js/tsx/vue/json/md/css/yaml 等 oxfmt 支持类型（其余不碰）；
  - 路径黑名单：`CLAUDE.md`、`.claude/`、`.requirements/`、dist/coverage/node_modules 等；
  - 项目外文件、不存在文件直接跳过。
- **健壮性设计**：从 cwd 逐级向上找仓库根（`.claude` + `node_modules/.bin` 共存判定），会话从子目录启动也能定位；优先直调 `node_modules/.bin/oxfmt`（快），缺失时回退 `pnpm exec`；Windows 下走 shell 调 `.cmd`；**格式化失败只告警不阻断**（语法错误交给 lint/用户处理）。
- **作用**：Claude 写出的代码即刻符合项目格式，`pnpm lint` 的 oxfmt 环节对 AI 改动天然通过，省去"写完→lint 报格式→format→复跑"的循环。

### 2. guard-bash.mjs（217 行）—— 危险命令拦截

- **触发**：Claude 每次要执行 Bash 命令之前。
- **拦截规则（四类）**：

| 规则 | 判定 | 说明 |
| --- | --- | --- |
| force push | `--force`/`--force-only`/`-f` 且目标为 main/master，**或未指明分支的裸 force push** | `--force-with-lease` 视为安全放行 |
| 删保护分支 | `git branch -D/-d main\|master` | |
| 保护分支硬重置 | `git reset --hard` 且**当前分支**是 main/master（读 `.git/HEAD` 判定） | 在功能分支上 reset 放行 |
| 灾难性 rm | `-r`+`-f` 组合且目标为 `/`、系统目录（/etc、/usr 等 14 个前缀）、家目录本体、项目根及其祖先 | `/tmp/xxx`、`node_modules`、`dist` 等正常清理放行 |

- **实现要点**：复合命令按 `&&`/`||`/`;`/`|`/换行拆段逐段检查（藏在管道/链式里的危险段同样命中）；sudo/env 前缀剥离；refspec 拆 `:` 两侧判保护分支；目标路径做词法 resolve 后与 cwd 比较祖先关系；命中即输出 deny 决策（JSON）并说明原因，未命中静默放行。
- **作用**：给 AI 的 shell 能力加"保险丝"——即使 prompt 注入或模型误判，破坏性命令也到不了 shell。被拦截时 Claude 会收到原因说明，可向用户求助手工执行。

## 三、两脚本协同的整体作用

- **事前**（guard-bash）挡住不可逆破坏；**事后**（format-on-edit）保证格式正确——覆盖"危险"与"脏"两类最常见质量问题。
- 均为零依赖 Node 脚本（项目要求 Node ≥ 22.18 天然满足），可读可改，团队通过 settings.json 共享同一套行为。

## 四、维护注意

- 修改钩子后需**新会话**生效；调试可直接 `echo '{...json...}' | node .claude/hooks/xxx.mjs` 手工喂协议输入。
- format-on-edit 依赖本地 `node_modules/.bin/oxfmt`，clone 后先 `pnpm install`。
- guard-bash 的拦截范围是保守取舍：宁可误拦（deny 信息会指引人工执行）不可漏放；放宽规则前先想清楚失败模式。
