# CLAUDE.md 文件分析

> 对应需求3。分析对象：仓库根目录 `CLAUDE.md`（64 行）。

## 一、文件定位

CLAUDE.md 是 Claude Code 的**项目核心指令文件**：每次在本仓库启动会话时自动读取并注入系统上下文，无需人工引用。它相当于"项目宪法"——约束 Claude 在本仓库内的一切行为（命令怎么跑、代码放哪里、规范是什么）。Git 跟踪、团队共享，所有成员的 Claude 会话都加载同一份。

## 二、内容逐节分析

| 章节 | 内容 | 目的 |
| --- | --- | --- |
| 项目概览 | vben-admin v5.7.0 monorepo 定位；技术栈（Vue 3.5 + TS + Vite + Tailwind 4 + Pinia + vue-i18n）；四个 UI 应用矩阵（web-antd 为主开发目标）；Node ≥ 22.18 / pnpm ≥ 10 环境约束 | 建立全局认知：这是个"框架 + 业务"的 monorepo，业务开发默认落在 apps/web-antd |
| 目录结构 | apps / packages（@core、effects、基础包）/ internal / scripts / docs / playground 六大块的职责速查树 | 让 Claude 在动手前就知道"什么代码在什么位置"，避免全仓库盲搜 |
| 常用命令 | dev / build / lint / format / check:type / check / test:unit / commit 八个高频命令表 | 命令语义与差异一屏可见（如 lint 是 oxfmt+oxlint+eslint+stylelint 四工具并行） |
| 关键约定（速览） | `#/*` 路径别名、`catalog:` 版本管理、路由 meta 规范、`$t()` 国际化、requestClient 统一请求、preferences 体系、Conventional Commits | 七条最容易踩错的项目铁律，浓缩成速查 |
| AI 协作规范 | lint/typecheck 已忽略 AI 目录；改码后必须自检 `pnpm lint` + `pnpm check:type`；`/req` 需求工作流；settings.json（团队）与 settings.local.json（个人）的边界；PostToolUse 自动格式化钩子的存在 | 规定 AI 自身的协作纪律与配置文件边界 |
| 规则导入 | 4 行 `@.claude/rules/*.md` 导入语句 | 把细则下沉到 rules 目录，控制本文件体积（详见 intro-rules.md） |

## 三、所起的作用

1. **行为约束**：把"自检后再交付""禁止 --no-verify""业务代码不进 packages/@core"等要求固化为每次会话都生效的指令，降低反复叮嘱成本。
2. **团队一致性**：入库共享后，任何成员、任何机器上的 Claude 都遵守同一套约定，避免个人口头约定漂移。
3. **上下文效率**：目录地图 + 命令表让 Claude 少走弯路，减少无谓的全仓库探索与试错命令。
4. **分层入口**：通过 @import 把 4 份细则规则一并注入，主文件保持精炼（64 行）。

## 四、生效与维护

- **加载时机**：会话启动时读取；会话中途修改不热加载，下个会话生效。
- **与记忆的区别**：CLAUDE.md 是显式的项目指令（入库、可评审），区别于 Claude Code 用户级记忆（个人机器）。
- **维护建议**：新增稳定的全局约定时更新此文件；细节性、主题性规范放进 `.claude/rules/`；过长的内容拆分为独立规则文件而非继续堆叠。

相关文档：[intro-settings.md](intro-settings.md)、[intro-rules.md](intro-rules.md)。
