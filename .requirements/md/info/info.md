# 项目技术栈与功能分析

> 对应需求1。对象：vue-vben-admin v5.7.0 monorepo（当前仓库）。
> 相关文档：[dev-deploy.md](dev-deploy.md)（二开与命令）、[route-cycle.md](route-cycle.md)、[api-page.md](api-page.md)。

## 一、工程架构

**pnpm + Turborepo 的 monorepo**，包结构（`pnpm-workspace.yaml`）：

| 目录 | 包名示例 | 职责 |
| --- | --- | --- |
| `apps/web-antd` 等 6 个应用 | `@vben/web-antd` | 可独立部署的业务应用（本仓库二开主战场） |
| `apps/backend-mock` | `@vben/backend-mock` | Nitro mock 后端，联调/演示用 |
| `packages/@core/*` | `@vben-core/*` | 框架核心：`base`（design/icons/shared/typings）、`ui-kit`（form/layout/menu/popup/shadcn/tabs）、`composables`、`preferences` |
| `packages/effects/*` | `@vben/*` | 依赖 UI 的功能包：`access`（权限）、`request`（请求）、`layouts`、`common-ui`、`hooks`、`plugins` |
| `packages/*`（顶级） | `@vben/utils` 等 | 与 UI 解耦的基础包：constants/icons/locales/preferences/stores/styles/types/utils |
| `internal/*` | `@vben/vite-config` 等 | 工程化：lint-configs、vite-config、tsconfig、node-utils、tailwind-config |
| `scripts/*` | `@vben/vsh` | 内部 CLI（lint、check-circular、check-dep、publint、turbo-run） |

**依赖管理特色**：全部三方版本集中登记在 `pnpm-workspace.yaml` 的 `catalog:`，各包以 `"catalog:"` 引用——一处升级全仓生效；workspace 内部依赖走 `"workspace:*"` 协议。Node ≥ 22.18 / pnpm ≥ 10，`preinstall` 钩子（`only-allow pnpm`）强制包管理器唯一性。

## 二、前端技术栈

| 层 | 技术 | 说明 |
| --- | --- | --- |
| 框架 | Vue 3.5 | 全量 `<script setup>` 组合式 API |
| 语言 | TypeScript（strict） | 各包独立 tsconfig，`vue-tsc --noEmit` 类型门禁 |
| 构建 | Vite + @vben/vite-config | 封装了应用/库两种构建配置，含代码分割、压缩（brotli/gzip 可选）、PWA、分析报告、`_app.config.js` 运行时配置等插件 |
| 包构建 | tsdown | packages/* 的库构建（dts、css 提取） |
| 样式 | Tailwind CSS 4 + less + design tokens | 主题色/间距走 CSS 变量体系（@vben/styles），支持暗黑/半透明等多主题 |
| 状态 | Pinia + pinia-plugin-persistedstate | token/偏好等按 namespace 加密持久化 |
| 路由 | vue-router 4 | hash/history 双模式（`VITE_ROUTER_HISTORY`），动态路由+菜单权限体系 |
| 国际化 | vue-i18n（@vben/locales） | 应用语言包 json 自动 glob 加载，zh-CN/en-US 双语 |
| UI | ant-design-vue 4（web-antd） | 另有 element-plus / naive-ui / tdesign 三个等价应用；底层 shadcn 风格 `@vben-core/ui-kit`（基于 reka-ui） |
| 表格/表单 | vxe-table + VbenForm/adapter | `src/adapter` 把框架组件适配到具体 UI 库 |
| 工具库 | @vueuse/core、dayjs、axios、vue-i18n | |
| 测试 | Vitest（单测）+ Playwright（E2E） | |
| 代码质量 | eslint + oxlint + oxfmt + stylelint + cspell + lefthook + commitlint | 四工具并行 lint；pre-commit 强制 lint+typecheck |

## 三、应用矩阵与内置功能

### 应用（apps/）

- **web-antd**（主开发目标）：ant-design-vue 版本，登录/仪表盘/示例页齐全；
- **web-ele / web-naive / web-tdesign**：同一套框架换 UI 库的等价应用，验证适配层隔离性；
- **web-antdv-next**：antd 新版本适配预研；
- **playground**：框架能力示例（Docker 镜像默认打包它）；
- **backend-mock**：Nitro + h3 + JWT 的 mock 服务（登录/刷新 token/菜单/用户信息/system CRUD 等，Faker 数据）。

### 框架内置功能（packages 层提供，开箱即用）

1. **布局体系**（`@vben/layouts` + ui-kit/layout-ui）：多种布局模式（侧边/顶部/混合/双栏）、可拖拽侧边栏、折叠、面包屑、全屏/内容区最大化、主题色/圆角/水印/半透明。
2. **多标签页**（tabbar）：标签缓存、固定（affixTab）、拖拽排序、keepAlive 路由级缓存。
3. **权限体系**（`@vben/access`）：三种 accessMode（frontend 角色过滤 / backend 接口菜单 / mixed 混合）；路由级 `meta.authority`、按钮级权限码 + `AccessControl` 组件 + `v-access` 指令、403 兜底。
4. **请求体系**（`@vben/request`）：axios 封装 RequestClient，拦截器可插拔（响应解包、401 刷新 token 队列、统一错误提示）、上传/下载/SSE 模块。
5. **偏好设置**（`@vben/preferences`）：运行时可视化配置面板（右上角入口），所有布局/主题/行为开关集中管理，持久化 + namespace 隔离。
6. **登录全家桶**（common-ui Authentication 组件）：账密/验证码/二维码/忘记密码/注册，登录过期 modal 模式。
7. **其他**：锁屏、页面加载进度条、动态标题、v-loading 指令、tippy、motion 动效、图标体系（iconify + 本地 SVG）。

### 工程化能力（CI/CD）

`.github/workflows/`：build / ci / deploy / codeql（安全扫描）/ changeset-version / release-tag（手动触发发版）/ semantic-pull-request（PR 标题规范校验）等 12 个工作流；发布流程走 changesets。本地质量门禁：lefthook pre-commit（lint + typecheck 并行）、commit-msg（commitlint）。

## 四、典型数据流（一图速览）

```
用户操作 → vue-router（守卫链：进度条/登录态/权限路由生成）→ BasicLayout（菜单=accessMenus）
        → 路由组件（懒加载 chunk）
        → api 模块（requestClient + 拦截器: Bearer token / 响应解包 / 401 刷新）
        → dev: vite proxy /api → backend-mock(Nitro :5320)   prod: VITE_GLOB_API_URL（可运行时改）
        → Pinia store（user/access，persist 加密）→ 视图渲染（Page 容器 / 表格表单 adapter）
```

细节展开见 [route-cycle.md](route-cycle.md)（路由周期）与 [api-page.md](api-page.md)（接口与渲染）。

## 五、二开定位总结

- 这是一个**框架成熟、应用层留白**的底座：`packages` 提供中后台全量基建，`apps/web-antd` 只有少量示例页面——二次开发主要在 `apps/*` 内做加法；
- 换 UI 库成本被 `adapter` 层 + 等价应用验证过，长期可迁移；
- 版本与质量管控严格（catalog、四工具 lint、钩子门禁），适合多人协作的长期项目。
