# 依赖管理规则

- 只用 pnpm（`only-allow` 强制校验）；Node ≥ 22.18、pnpm ≥ 10。
- 三方依赖版本一律登记到 `pnpm-workspace.yaml` 的 `catalog:`，包内 `package.json` 用 `"catalog:"` 引用——这是全仓库版本对齐的唯一手段。
- workspace 内部依赖用 `"workspace:*"`，不要写死版本号。
- 新增依赖后执行 `pnpm install` 更新 `pnpm-lock.yaml`，两者必须一起提交。
- `pnpm-workspace.yaml` 的 `overrides`、`publicHoistPattern`、workspace `packages` 列表属工程配置，改动需说明理由。
- 升级依赖统一用 `pnpm update:deps`（taze）批量评估，逐个确认破坏性变更后再落地。
- post-merge 钩子会自动执行 `pnpm install`，合并代码后无需手工安装。
