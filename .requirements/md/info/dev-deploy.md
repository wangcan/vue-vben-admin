# 二次开发原则与构建部署指南

> 对应需求2。两部分：一、在框架上做二次开发的原则与注意事项；二、开发/打包/热部署相关命令操作文档。
> 前置阅读：[info.md](info.md)（技术栈总览）。

## 第一部分：二次开发原则与注意事项

### 1. 代码放哪里（最重要的一条）

| 要做的事 | 放哪里 |
| --- | --- |
| 业务页面/路由/API/Store/文案 | `apps/web-antd/src/**`（应用层做加法） |
| 复用组件（依赖 UI） | `packages/effects/common-ui` 或应用内 `components/` |
| UI 无关的复用能力 | `packages/utils`、`packages/types` 等 |
| 框架核心改动 | `packages/@core/**` —— **原则上不改**；确需改：最小侵入 + 评估对全部 6 个应用的影响 + 注明理由 |

注意事项：不要在应用里复制 packages 的实现再改（升级即分叉）；不要跨包相对路径导入（一律 `@vben/*`、`@vben-core/*`、应用内 `#/*`）。

### 2. 依赖与版本

- 三方依赖先登记 `pnpm-workspace.yaml` 的 `catalog:`，包内再以 `"catalog:"` 引用；内部依赖用 `"workspace:*"`；
- 只用 pnpm（`only-allow` 强制）；升级统一用 `pnpm update:deps`（taze）批量评估；
- lock 文件与代码同提交；合并后 lefthook 自动 `pnpm install`。

### 3. 遵循框架既定模式（避免"自造轮子"）

- **路由**：新页面在 `src/router/routes/modules/` 加模块，`meta` 声明 title（`$t()`）/icon/order/authority/keepAlive；组件懒加载 `() => import('#/views/...')`；`defineOptions({ name })` 必须与路由 name 一致（**keepAlive 缓存依赖**）；
- **菜单来源**：`preferences.app.accessMode` 决定 frontend（本地路由过滤）/backend（`/menu/all` 接口）/mixed 三种模式，二开时与后端约定好模式再写路由；
- **请求**：一律 `src/api/request.ts` 的 requestClient，API 函数命名 `getXxxApi` 等，模块放 `src/api/<域>/`；响应约定 `{code, data, error, message}`，code=0 成功；
- **文案**：`$t()` + `src/locales/langs/{zh-CN,en-US}/*.json` 双语同步补齐；
- **主题/布局**：走 preferences 体系，不硬编码色值（用 design tokens）；表单/表格用 `src/adapter` 的 useVbenForm/useVbenVxeTable，不直接拼 antd 组件。

### 4. 环境与配置

- 环境变量文件：`.env`（公共）、`.env.development`、`.env.production`、`.env.analyze`；`VITE_GLOB_*` 前缀变量构建时抽到 `dist/_app.config.js`（**运行时配置**，部署后可直接改文件切换 API 地址，无需重新构建）；
- `VITE_NITRO_MOCK=true` 时 dev 自动拉起 mock 后端；联调真实后端时关掉它并改 `VITE_GLOB_API_URL` 与 vite proxy（`vite.config.ts` 的 `/api` → target）；
- namespace 隔离：`VITE_APP_NAMESPACE`-版本-env 组成存储前缀，改 namespace 可清空用户本地偏好/token。

### 5. 质量门禁与提交（不可绕过项）

- 提交前本地过 `pnpm lint` + `pnpm check:type`（lefthook pre-commit 并行执行同样内容，失败即拦截，禁 `--no-verify`）；
- Conventional Commits（commitlint 强制），`pnpm commit` 交互生成；
- 发版走 changesets（`pnpm changeset` → `pnpm version`），别手工改版本号。

### 6. 与上游同步（可选策略）

本仓库 fork 自 vbenjs/vue-vben-admin v5.7.0。若需跟进上游修复：保留 `packages/*`、`internal/*` 尽量零改动（这正是"应用层做加法"原则的价值），定期 `git fetch upstream && git merge upstream/main` 解决冲突的成本最低。改动越深入框架核心，同步成本越高。

---

## 第二部分：命令操作文档

### 1. 本地开发（含热更新）

| 命令 | 说明 |
| --- | --- |
| `pnpm dev:antd` | 启动 web-antd（Vite dev server，端口 **5666**，HMR 热更新；`VITE_NITRO_MOCK=true` 时自动带起 mock） |
| `pnpm dev:ele` / `dev:naive` / `dev:tdesign` / `dev:play` / `dev:docs` | 启动其他应用 / playground / 文档站 |
| `pnpm dev` | 交互式选择应用（turbo-run） |
| `cd apps/backend-mock && pnpm start` | 单独启动 mock 后端（nitro dev，端口 **5320**，热更新） |

- **热更新范围**：组件/样式/路由模块均即时生效；mock 的 h3 路由也支持热更；Pinia store 带 `acceptHMRUpdate`（见 `packages/stores/src/modules/access.ts:126`）。
- **代理链路**：`apps/web-antd/vite.config.ts` 把 `/api` 代理到 `http://localhost:5320/api`（去 `/api` 前缀）——改后端地址改这里（dev）或 `VITE_GLOB_API_URL`（运行时）。
- **改 mock 数据**：登录账号在 `apps/backend-mock/utils/mock-data.ts`（MOCK_USERS），接口在 `apps/backend-mock/api/**`（文件路由，`login.post.ts` = POST /auth/login）。

### 2. 质量检查

| 命令 | 说明 |
| --- | --- |
| `pnpm lint` | oxfmt --check + oxlint + eslint + stylelint 并行 |
| `pnpm format` | 同上四工具的自动修复（fix/write） |
| `pnpm check:type` | turbo 全仓 typecheck（vue-tsc） |
| `pnpm check` | 循环依赖 + 依赖检查 + 类型 + cspell |
| `pnpm test:unit` | Vitest 单测 |

### 3. 打包构建

| 命令 | 说明 |
| --- | --- |
| `pnpm build:antd` | 生产构建 web-antd（`NODE_OPTIONS=--max-old-space-size=8192`，turbo 先构建依赖包再构建应用，带缓存） |
| `pnpm build` | 交互选择应用；`pnpm build --filter=@vben/web-antd` 指定 |
| `pnpm build:analyze` | 构建并输出体积分析报告（`VITE_VISUALIZER=true`，rollup-plugin-visualizer） |
| `pnpm -F @vben/web-antd run preview` | 本地预览生产产物（vite preview） |

**产物说明**（`apps/web-antd/dist/`）：

- 静态资源带 hash 指纹；`VITE_COMPRESS`（.env.production）可选 gzip/brotli 压缩；
- `VITE_ARCHIVER=true` 时同时产出 `dist.zip`；
- **`_app.config.js`**：由 extra-app-config 插件生成（`internal/vite-config/src/plugins/extra-app-config.ts:16`），承载 `VITE_GLOB_*` 运行时配置——**部署后改此文件即可切换接口地址，无需重新构建**（热部署的关键之一）。

### 4. Docker 构建与部署

```bash
pnpm build:docker        # = ./scripts/deploy/build-local-docker-image.sh
docker run -d -p 8010:8080 --name vben-admin-local vben-admin-local
```

- 镜像名固定 `vben-admin-local`，脚本会先清理旧容器/镜像再构建；运行后访问 `http://localhost:8010`；
- **Dockerfile**（`scripts/deploy/Dockerfile`）：两阶段——`node:22-slim` 内 `pnpm install --frozen-lockfile` + `pnpm run build --filter=!./docs` 构建 → `nginx:stable-alpine` 承载静态产物；
- **nginx 配置**（`scripts/deploy/nginx.conf`）：监听 8080，`try_files $uri $uri/ /index.html` SPA 回退（history 路由必需）。

> **⚠️ 二次开发必改的坑**：Dockerfile 第 36 行 `COPY --from=builder /app/playground/dist` 默认部署的是 **playground** 的产物。以 web-antd 为主应用时，改为 `/app/apps/web-antd/dist`（如需后端代理，同时参照 nginx.conf 增加 `/api` 反代 location）。

### 5. 线上部署与"热部署"要点

前端是纯静态 SPA，部署=分发 `dist/`：

1. **常规**：`dist/` 上传 nginx/CDN/OSS；history 模式必须配 SPA 回退（参考 nginx.conf）；hash 模式（`.env.production` 默认 `VITE_ROUTER_HISTORY=hash`）则无此要求；
2. **改接口地址不重构建**：编辑线上 `_app.config.js`（改 `apiURL`）刷新即生效；
3. **增量发布**：文件名带 hash，可直接覆盖式发布，浏览器按需拉新；`index.html` 不缓存即可灰度；
4. **回滚**：保留旧 `dist` 目录（或镜像 tag）切换回去即可；
5. **CI/CD**：`.github/workflows/deploy.yml`（部署）、`release-tag.yml`（手动触发打 tag 发版）、`ci.yml`/`build.yml`（PR 校验）可按目标平台改造。

### 6. 常见问题速查

| 症状 | 处置 |
| --- | --- |
| dev 启动慢/页面空白 | 确认 `pnpm install` 完成；`.turbo` 缓存可删；端口冲突改 `VITE_PORT` |
| mock 未生效 | `VITE_NITRO_MOCK` 是否为 true；5320 端口是否被占；或手动 `cd apps/backend-mock && pnpm start` |
| 构建内存溢出 | 已默认 8G（NODE_OPTIONS）；CI 机器不足时调整该值 |
| lint 缓存异常 | 删 `.eslintcache` / `.stylelintcache` 重跑 |
| 请求 401 循环 | 检查 `preferences.app.enableRefreshToken` 与后端 `/auth/refresh` 约定（refreshToken 在 httpOnly cookie） |
