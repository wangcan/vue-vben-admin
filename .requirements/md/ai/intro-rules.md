# rules 目录分析

> 对应需求3。分析对象：`.claude/rules/`（4 个文件，共 77 行）。

## 一、目录机制与加载方式

`.claude/rules/` 存放**主题化的编码细则规则**。需要说明：该目录本身并非 Claude Code 的自动加载点，规则之所以生效，是因为 `CLAUDE.md` 底部用 @import 语法显式导入了全部 4 个文件：

```
@.claude/rules/code-style.md
@.claude/rules/directory-structure.md
@.claude/rules/dependency-management.md
@.claude/rules/git-workflow.md
```

@import 在会话启动时展开——4 份规则与 CLAUDE.md **始终共同注入**上下文。这样设计的好处：CLAUDE.md 保持 64 行的"宪法"体量，细则按主题独立维护、可单独评审。

## 二、四个规则文件逐个分析

### 1. code-style.md（30 行）—— 代码风格

- **TS/JS**：ESM 强制（禁 require/module.exports）、避免 any、单引号/分号/尾逗号/行宽 80 交给 oxfmt（**明确禁止 prettier**）、import 排序交给工具不手工编排、优先用 `@vben/utils` 现成工具。
- **Vue**：`<script lang="ts" setup>` 强制；**组件必须 `defineOptions` 命名**（keepAlive 依赖）；props/emits 类型化；页面/子组件/data.ts 的位置约定；通用 UI 走 common-ui，表单表格走 adapter。
- **样式**：Tailwind 优先、design tokens 禁硬编码色值。
- **文案/注释**：$t() 强制、双语言包、注释语言跟随文件。
- **作用**：让 AI 生成的代码"开箱即符合 lint"，大幅降低 format/lint 往返成本。

### 2. directory-structure.md（29 行）—— 目录归属

- **放置原则表**：业务功能→apps、依赖 UI 的复用→effects、UI 无关基础→packages、框架核心→@core（须说明理由）、工程化→internal。
- **应用内组织**：api/core 的分野、路由模块与 accessMode 的关系、`views/_core` 禁放业务、adapter 是换 UI 的唯一改动点、locales 自动 glob。
- **四禁**：跨包相对路径、复制 packages 实现、为单一业务改 @core、向非源码目录写码。
- **作用**：从源头解决"代码放错地方"——这是 monorepo 中返工成本最高的一类错误。

### 3. dependency-management.md（9 行）—— 依赖管理

- 七条铁律：只用 pnpm；**三方版本一律进 `catalog:`**（全仓版本唯一来源）；内部依赖 `workspace:*`；lock 与代码同提交；overrides/hoist 属工程配置慎改；升级走 `pnpm update:deps` 批量评估；合并后钩子自动 install。
- **作用**：防止最常见的版本漂移事故（同依赖多版本、lock 失同步、误用 npm）。

### 4. git-workflow.md（9 行）—— Git 工作流

- 分支命名（feat/fix）、Conventional Commits 与 commitlint 类型清单、czg 兜底、pre-commit 双检机制与 **--no-verify 禁令**、changesets 发版流程、force push 拦截钩子的存在提示、密钥文件提醒。
- **作用**：让 AI 产出的提交信息天然过 commitlint，避免提交被钩子打回的往返。

## 三、四份规则的整体作用

| 规则 | 回答的问题 |
| --- | --- |
| code-style | 怎么写（风格） |
| directory-structure | 写在哪（位置） |
| dependency-management | 依赖怎么管（版本） |
| git-workflow | 怎么提交（协作） |

合起来覆盖"从编码到入库"全链路。因为始终在上下文中，agents/commands/skills 引用这些约定时无需重复展开。

## 四、维护注意

- 新增规则先判断"是否必须始终生效"：是→建文件并加 @import；否（按需加载）→考虑放技能（intro-skills.md）。
- 单文件控制在几十行；规则与 lint 工具重复的部分（oxfmt/eslint 能自动修的）只需点到"交给工具"，不必展开细节。
