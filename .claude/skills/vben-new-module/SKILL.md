---
name: vben-new-module
description: 按 vben 规范脚手架一个完整业务模块（视图 + 路由 + 菜单权限 + 国际化 + API）。在应用里新增页面或模块时使用。
---

# 新增业务模块（vben 规范）

目标：一次性生成结构正确、能通过 `pnpm lint` 与 `pnpm check:type` 的模块骨架。默认目标应用 `apps/web-antd`，以下路径均相对其 `src/`。

## 步骤

### 1. 视图 `views/<模块>/index.vue`

```vue
<script lang="ts" setup>
import { Page } from '@vben/common-ui';

defineOptions({ name: 'XxxYyy' }); // 与路由 name 一致（keepAlive 依赖）
</script>

<template>
  <Page :title="$t('page.xxx.title')"> ... </Page>
</template>
```

页面私有子组件放同级 `components/`；表单/表格等 schema 配置放 `data.ts`。

### 2. 路由 `router/routes/modules/<模块>.ts`

```ts
import type { RouteRecordRaw } from 'vue-router';

import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      icon: 'lucide:users',
      order: 10,
      title: $t('page.xxx.title'),
      // authority: ['super'],      // 角色码数组，按需
      // hideInMenu: true,
    },
    name: 'Xxx',
    path: '/xxx',
    children: [
      {
        name: 'XxxYyy',
        path: '/xxx/yyy',
        component: () => import('#/views/xxx/yyy/index.vue'),
        meta: { icon: 'lucide:list', title: $t('page.xxx.yyy') },
      },
    ],
  },
];

export default routes;
```

注意：`app.accessMode` 为 `backend` 时菜单来自后端接口，静态路由模块不生成菜单。

### 3. 国际化 `locales/langs/{zh-CN,en-US}/page.json`

```json
{ "xxx": { "title": "示例模块", "yyy": "示例页面" } }
```

新增 json 文件自动被 `import.meta.glob('./langs/**/*.json')` 加载，无需注册。

### 4. API `api/<业务域>/<模块>.ts`

```ts
import { requestClient } from '#/api/request';

export interface XxxParams { id: number }
export interface XxxItem { id: number; name: string }

/** 查询列表 */
export async function getXxxListApi(params: XxxParams) {
  return requestClient.get<XxxItem[]>('/xxx/list', { params });
}
```

### 5. 自检

- `pnpm lint`（格式/规范）与 `pnpm check:type`（类型）必须通过。
- 路由 name 与 `defineOptions` 的组件名保持对应，否则 keepAlive 失效。
- 文案 zh-CN 与 en-US 两份都要补齐，不能只写中文。
