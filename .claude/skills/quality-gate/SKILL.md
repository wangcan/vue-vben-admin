---
name: quality-gate
description: 提交前的质量自检流程：lint、typecheck、完整 check，以及各类问题的修复套路。改完代码准备交付或提交时使用。
---

# 质量自检流程

lefthook 在 pre-commit 会并行执行 `pnpm lint` + `pnpm check:type`，提交前先在本地过一遍，避免被钩子打回。

## 检查顺序

1. `pnpm lint` —— 并行跑 4 个工具（oxfmt --check、oxlint、eslint、stylelint）。任一失败都会中断。
2. `pnpm check:type` —— turbo 驱动各包 `vue-tsc --noEmit`。
3. 需要更严格时：`pnpm check`（循环依赖 + 依赖检查 + 类型 + cspell 拼写）。
4. 有测试改动时：`pnpm test:unit`。

## 修复套路

- **oxfmt（格式）**：报 "Code style issues found" 之类 → 直接 `pnpm format`，再复跑 `pnpm lint`。
- **eslint（import 排序 / perfectionist / 类型风格）**：`pnpm format` 会带 `--fix`；剩余项按报错信息手工修，不要靠禁用规则绕过。
- **oxlint**：看规则名修代码；若确属框架既有代码的存量问题，只修自己引入的部分。
- **stylelint**：属性顺序、命名类问题多数可被 `pnpm format` 修复。
- **vue-tsc 报错**：优先补正确的类型，不要用 `any` / `@ts-ignore` 压制；跨包类型问题回到对应 `packages/*` 修类型定义。

## 注意

- oxfmt / eslint / oxlint / stylelint 已忽略 `CLAUDE.md`、`.claude/`、`.requirements/`，AI 配置文件不参与门禁。
- `.eslintcache`、`.stylelintcache` 有缓存，改配置后若结果可疑可删除缓存重跑。
- 修完必须复跑对应命令确认 exit code 为 0，再向用户汇报"检查通过"。
- 禁止用 `--no-verify` 绕过 pre-commit 钩子（除非用户明确要求）。
