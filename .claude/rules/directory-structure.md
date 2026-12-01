# 目录归属规则

新代码写在哪里，按本规则判断。

## 放置原则

| 代码类型 | 位置 |
| --- | --- |
| 业务功能（页面/路由/API/store/文案） | `apps/web-antd/src/**`（或用户指定的目标应用） |
| 多应用复用、依赖 UI 的功能 | `packages/effects/*` |
| 与 UI 无关的基础能力 | `packages/*`（utils、types、constants 等） |
| 框架核心组件/逻辑 | `packages/@core/*`（改动前必须说明理由，影响所有应用） |
| 工程化配置（构建/lint/tsconfig） | `internal/*` |

## 应用内（apps/web-antd/src）组织

- `api/`：按业务域分目录；`api/core/` 存认证、菜单、用户等框架级接口；公共请求实例在 `api/request.ts`。
- `router/routes/modules/*.ts`：前端静态路由模块（`app.accessMode` 为 backend 时不生效，菜单来自接口）。
- `views/<模块>/<页面>/index.vue`：业务页面；`views/_core/` 是登录、回退页等框架页面，禁止放业务代码。
- `store/`：应用级 Pinia（setup 风格，参照 `auth.ts`）；跨应用状态放 `packages/stores`。
- `adapter/`：UI 库适配层（form、vxe-table、组件注册），换 UI 库时只需改这里。
- `locales/langs/{zh-CN,en-US}/*.json`：应用文案，新增 json 文件自动生效（`import.meta.glob` 加载）。

## 禁止

- 跨包相对路径（`../../..`），一律使用 workspace 包名导入。
- 在 `apps/` 里复制 `packages/` 的既有实现——应通过扩展、封装或适配复用。
- 为单一业务需求修改 `packages/@core`；改框架核心必须先说明影响面。
- 向 `apps/*/src` 之外的应用目录（如 `node_modules`、`dist`）写入源码。
