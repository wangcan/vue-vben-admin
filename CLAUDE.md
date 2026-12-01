# CLAUDE.md

本文件是 Claude Code 在本仓库工作时的核心指令，编码细则见底部导入的规则文件。

## 项目概览

- 基于 **vue-vben-admin v5.7.0** 的 pnpm + Turborepo monorepo，后续在此框架基础上开发和扩展业务应用。
- 技术栈：Vue 3.5（`<script setup>` 组合式 API）+ TypeScript（严格模式）+ Vite + Tailwind CSS 4 + Pinia + Vue Router + vue-i18n。
- 多 UI 库适配：`web-antd`（ant-design-vue，主开发目标）、`web-ele`（element-plus）、`web-naive`、`web-tdesign`；`playground` 为示例，`backend-mock` 为 Nitro mock 服务。
- 环境要求：Node ≥ 22.18、pnpm ≥ 10；`preinstall` 有 `only-allow pnpm` 校验，禁止使用 npm/yarn。

## 目录结构

```
apps/                  业务应用（业务代码主要写在这里，默认 web-antd）
  web-antd/            Ant Design Vue 版本，主开发目标
  backend-mock/        Nitro mock 后端（dev 时按 VITE_NITRO_MOCK 自动拉起）
packages/              共享库（@vben/*），跨应用复用
  @core/               框架核心 @vben-core/*（base / ui-kit / composables / preferences），非必要不改动
  effects/             依赖 UI 的功能包（access、request、layouts、common-ui、hooks、plugins）
  constants/icons/locales/preferences/stores/styles/types/utils/   独立基础包
internal/              工程化配置（lint-configs、vite-config、tsconfig、node-utils、tailwind-config）
scripts/               内部 CLI（vsh：lint / check-circular 等；turbo-run）
docs/                  VitePress 文档站
playground/            框架用法示例
```

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `pnpm dev:antd` | 启动 web-antd 开发服务器（端口 5666，含 Nitro mock） |
| `pnpm build:antd` | 生产构建 web-antd |
| `pnpm lint` | vsh lint：并行执行 oxfmt --check + oxlint + eslint + stylelint |
| `pnpm format` | 上述四个工具的自动修复模式 |
| `pnpm check:type` | turbo 驱动全仓库 typecheck（各包 vue-tsc --noEmit） |
| `pnpm check` | 循环依赖 + 依赖检查 + 类型检查 + cspell 拼写 |
| `pnpm test:unit` | Vitest 单元测试 |
| `pnpm commit` | czg 交互式生成符合规范的提交信息 |

## 关键约定（速览）

- 路径别名：应用内 `#/*` → `src/*`（package.json `imports` + tsconfig paths）；跨包引用一律使用 `@vben/*`、`@vben-core/*` 包名，禁止跨包相对路径。
- 依赖版本：三方依赖集中在 `pnpm-workspace.yaml` 的 `catalog:`，包内用 `"catalog:"` 引用；workspace 内部依赖用 `"workspace:*"`。
- 路由：应用路由模块放 `src/router/routes/modules/*.ts`，页面组件懒加载 `() => import('#/views/...')`，菜单/权限/标题等全部通过 `meta` 声明。
- 国际化：用户可见文案必须 `$t()`，语言包在应用 `src/locales/langs/{zh-CN,en-US}/*.json`（自动 glob 注册）及 `packages/locales`。
- 请求：统一使用应用 `src/api/request.ts` 导出的 `requestClient`；API 按业务域组织在 `src/api/`。
- 偏好设置：主题/布局/行为由 preferences 体系（`packages/preferences`）控制，业务代码不要硬编码覆盖。
- 提交：Conventional Commits（commitlint 强制）；lefthook 在 pre-commit 并行执行 `pnpm lint` + `pnpm check:type`。

## AI 协作规范

- `pnpm lint` / `pnpm check:type` / cspell 等已忽略 `CLAUDE.md`、`.claude/`、`.requirements/`，AI 配置文件不会影响质量门禁。
- 修改代码后必须自检：`pnpm lint` 与 `pnpm check:type`（提交时 lefthook 会再次强制执行，不要用 `--no-verify` 绕过）。
- 需求文档在 `.requirements/`：用 `/req` 命令读取执行，处理结果写回 `.requirements/ai/`。
- 团队共享的 Claude 配置在 `.claude/settings.json`（提交 Git）；个人覆盖写 `.claude/settings.local.json`（已忽略）。
- Write/Edit 之后有 PostToolUse 钩子自动对被修改文件执行 oxfmt 格式化。

## 规则导入

@.claude/rules/code-style.md
@.claude/rules/directory-structure.md
@.claude/rules/dependency-management.md
@.claude/rules/git-workflow.md
