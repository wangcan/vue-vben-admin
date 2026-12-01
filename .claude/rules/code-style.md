# 代码风格规则

适用于本仓库所有 TypeScript / Vue / 样式代码。

## TypeScript / JavaScript

- 全仓库 ESM（`"type": "module"`），禁止 CommonJS 语法（`require`、`module.exports`）。
- 严格模式；避免 `any`，优先类型推导，导出的类型/接口用 PascalCase 显式声明。
- 字符串单引号、语句末尾分号、尾逗号 all、行宽 80——格式统一由 oxfmt 负责，禁止引入或运行 prettier。
- import 排序由 ESLint（perfectionist / import 插件）强制管理，交给 `pnpm format` 自动整理，不要手工编排。
- 工具函数优先从 `@vben/utils`、`@vben-core/shared` 导入，不重复造轮子。

## Vue

- 一律 `<script lang="ts" setup>` 组合式 API，不用 Options API。
- 组件必须 `defineOptions({ name: 'Xxx' })` 命名（keepAlive 缓存依赖组件名与路由 name 对应）。
- props 用 `defineProps<{ ... }>()` 类型声明，事件用 `defineEmits<{ ... }>()`。
- 页面组件：`views/<模块>/<页面>/index.vue`；页面私有子组件放同级 `components/`；表单/表格等 schema 配置放 `data.ts`。
- 通用 UI 优先 `@vben/common-ui`（如 `Page` 页面容器）；antd 组件直接可用，但表单/表格优先走 `src/adapter` 适配器（useVbenForm / useVbenVxeTable）。
- 禁止在 `<template>` 里写复杂逻辑，提取 computed 或方法。

## 样式

- 优先 Tailwind 原子类；主题色、间距等用 design tokens（CSS 变量），禁止硬编码色值。
- 组件内局部样式用 scoped less；遵循 stylelint 的属性顺序与命名规则。

## 文案与注释

- 所有用户可见文案走 `$t()`，同步补齐 `zh-CN` 与 `en-US` 两份语言文件。
- 代码注释跟随所在文件既有语言（仓库内大量中文注释，中文即可）。
