---
description: 运行项目质量检查（lint / typecheck / 完整 check）并修复发现的问题
allowed-tools: Bash, Read, Edit, Write, Glob, Grep
---

对当前工作区执行质量检查并修复问题。

执行要求：

1. 先加载 `quality-gate` 技能（`.claude/skills/quality-gate/SKILL.md`），按其流程执行。
2. 依次运行 `pnpm lint`、`pnpm check:type`；发现问题时按技能中的修复套路处理（格式类直接 `pnpm format`，其余逐项手工修复后复跑）。
3. 用户要求更严格时再跑 `pnpm check`（循环依赖/依赖/cspell）。
4. 只修复确有把握的问题；对框架存量问题或需要业务决策的问题，列出清单征求用户意见，不要擅自大改。
5. 结束时汇报：每项检查的通过状态、修复内容、未处理的遗留项。
