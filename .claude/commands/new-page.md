---
description: 按 vben 规范脚手架新页面（视图 + 路由 + 国际化文案）
argument-hint: <模块路径，例如 system/user>
allowed-tools: Read, Write, Edit, Glob, Grep, Bash
---

按 vben 规范为模块 `$ARGUMENTS` 脚手架新页面。

执行要求：

1. 先加载 `vben-new-module` 技能（`.claude/skills/vben-new-module/SKILL.md`）并严格按其步骤执行。
2. 目标应用默认 `apps/web-antd`；用户另行指定时切换。
3. 生成：`views/<模块>/index.vue`（含 `defineOptions` 组件名）、`router/routes/modules/<模块>.ts`（meta 完整）、`locales/langs/{zh-CN,en-US}/page.json` 文案补齐；若用户需要 API 层，再按 `api/<域>/<模块>.ts` 规范生成。
4. 路由 name、组件 name、i18n key 三者命名保持一致且语义清晰。
5. 完成后运行 `pnpm lint` 与 `pnpm check:type` 自检，汇报生成的文件清单。
