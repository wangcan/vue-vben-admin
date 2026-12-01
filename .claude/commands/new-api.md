---
description: 按 vben 规范生成 API 模块（类型 + requestClient 请求函数）
argument-hint: <模块名，例如 system/user>
allowed-tools: Read, Write, Edit, Glob, Grep, Bash
---

为模块 `$ARGUMENTS` 生成 API 层。

执行要求：

1. 先参照 `apps/web-antd/src/api/core/` 的既有风格与 `vben-api-integrator` 代理的规范。
2. 在 `apps/web-antd/src/api/`（或用户指定应用的 `src/api/`）下按业务域生成模块：请求/响应 TS 类型 + 请求函数（`getXxxApi` 等命名），统一从 `#/api/request` 导入 `requestClient`。
3. 如用户提供了接口文档（路径或粘贴内容），类型定义必须与文档对齐；未提供时先询问接口路径与字段，不要凭空编造字段。
4. 可选：在 `apps/backend-mock` 添加同路径 mock，便于联调。
5. 完成后运行 `pnpm lint` 与 `pnpm check:type` 自检，输出接口清单（方法、路径、参数、响应类型）。
