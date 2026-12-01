# settings 文件分析

> 对应需求3。分析对象：`.claude/settings.json`（49 行，Git 跟踪）与 `.claude/settings.local.json`（25 行，Git 忽略，见 `.gitignore:58`）。

## 一、两个文件的分工

| 文件 | 属性 | 定位 |
| --- | --- | --- |
| `.claude/settings.json` | 提交到 Git | 项目基础设置：团队共享的权限白名单 + 钩子注册，全员一致 |
| `.claude/settings.local.json` | 本地忽略 | 个人覆盖：私人允许清单、MCP 启用列表，只影响本人 |

两者**合并生效**，local 优先于项目设置。这实现了"团队基线 + 个人增量"的配置模式。

## 二、settings.json 内容分析

```json
{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",
  "permissions": { "allow": [ ...17 条... ], "deny": [] },
  "hooks": { "PreToolUse": [...], "PostToolUse": [...] }
}
```

- **`$schema`**：接 JSON Schema，编辑器获得字段补全与校验。
- **`permissions.allow`（17 条前缀匹配规则）**，分两类：
  - pnpm 类（11 条）：`lint`、`format`、`check`、`check:type`、`dev`、`build`、`test`、`install`、`commit`、`-F`（按包过滤）——覆盖日常开发全流程，Claude 执行这些命令不再弹确认；
  - git 类（7 条）：`status`、`log`、`diff`、`show`、`branch`（只读）+ `add`、`commit`（低风险写操作）。
  - 值得注意的**未**放行项：`push`、`reset`、`rebase`、任意 shell 等——高风险操作仍逐次确认，安全边界清晰。
- **`permissions.deny`（空数组）**：显式声明当前无拒绝项，保留扩展位（如日后禁读密钥文件）。
- **`hooks`（两个钩子的注册入口）**：
  - `PreToolUse`（matcher `Bash`）→ `node .claude/hooks/guard-bash.mjs`：每次执行 Bash 前先过危险命令拦截；
  - `PostToolUse`（matcher `Write|Edit`）→ `node .claude/hooks/format-on-edit.mjs`：每次写/改文件后自动 oxfmt 格式化。
  - 脚本细节见 intro-hooks.md。钩子注册必须写在本文件，这正是它必须入库共享的原因。

## 三、settings.local.json 内容分析

- **`permissions.allow`（9 条）**：本机历史会话中"选择并记住"的授权积累——git add/commit 的旧式通配写法、`pnpm format`、两处指向 showdoc.canliang.wang 的 curl/WebFetch（需求文档站点）、`Read(//tmp/**)` 等。特征是**强个人色彩**：域名、临时命令、机器相关路径，不适合入库，放 local 恰如其分。
- **`enabledMcpjsonServers`（6 个名字）**：`filesystem`、`git`、`web-search`、`fetch`、`memory`、`sequential-thinking`——这是项目级 `.mcp.json` 中同名 MCP 服务器的**启用开关**（Claude Code 对项目级 MCP 默认需逐个批准，写入此列表即为"已批准"状态）。当前仓库尚无对应的 `.mcp.json`（MCP 配置见需求2产出：mcp.md）。

## 四、所起的作用

1. **减少打断**：白名单内命令免确认，长任务流畅；白名单外仍需人工把关——形成效率与安全的平衡。
2. **团队基线**：allow 清单与钩子注册随代码评审入库，新成员 clone 后即可获得一致的体验。
3. **个人自由度**：local 文件承载私域授权与 MCP 偏好，不污染团队配置。
4. **钩子挂载点**：是 `.claude/hooks/` 脚本得以自动运行的唯一注册处。

## 五、维护注意

- 项目级新增 allow 需谨慎评审（等于给全团队放权）；个人性授权一律进 local。
- `enabledMcpjsonServers` 与 `.mcp.json` 的键名必须一致才生效；列表里指向不存在服务器的条目无害。
- 修改 settings.json 的 hooks/permissions 对**已启动的会话**不生效，需新会话加载。
