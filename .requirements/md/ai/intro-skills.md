# skills 目录分析

> 对应需求3。分析对象：`.claude/skills/`（2 个技能：`vben-new-module/`、`quality-gate/`，各含一个 SKILL.md，共 118 行）。

## 一、目录机制

每个技能是一个**独立目录**，入口为 `SKILL.md`：

```
.claude/skills/<技能名>/
└── SKILL.md
    ---
    name: 技能名（与目录同名）
    description: 触发时机描述
    ---
    流程知识正文（步骤、模板、注意点）
```

技能是**按需加载的流程知识包**：Claude 根据任务与 description 判断"现在该用这个技能"，读取 SKILL.md 后按其流程执行；用户也可显式调用。与 rules（始终注入）和 commands（用户入口）形成互补——技能承担"细节多、仅特定场景需要"的知识，避免常驻上下文。

## 二、两个技能逐个分析

### 1. vben-new-module（SKILL.md，88 行）—— 新增业务模块标准流程

- **定位**：一次性生成结构正确、能过 lint/typecheck 的模块骨架（视图+路由+文案+API 四件套）。
- **内容**：五个步骤，每步附**可直接套用的代码模板**：
  1. 视图模板：`Page` 容器 + `defineOptions` 命名约定；
  2. 路由模板：完整 meta 示例（title 必须 $t、icon、order、authority、hideInMenu、keepAlive、affixTab）+ 懒加载写法；
  3. i18n：json 结构示例 + "自动 glob 注册，无需登记"的提示；
  4. API：`XxxParams`/`XxxItem` 类型 + `getXxxListApi` 命名模板；
  5. 自检清单：lint/typecheck、路由 name 与组件名对应（否则 keepAlive 失效）、双语言包齐全。
- **特别价值**：标注了两处易错点——`accessMode=backend` 时静态路由不生成菜单；新增 json 语言文件自动生效。
- **作用**：把"新模块怎么开"从经验变成可复用流程，`/new-page` 命令直接复用它。

### 2. quality-gate（SKILL.md，30 行）—— 提交前质量自检

- **定位**：lefthook pre-commit 会并行跑 lint+typecheck，本技能提供"提交前先过一遍"的本地流程与修复套路。
- **内容**：
  - 检查顺序：lint → typecheck →（更严格时）check →（涉测试时）test:unit；
  - 修复套路对照：oxfmt 格式问题→`pnpm format`；eslint 排序/风格→format 的 --fix + 手工；oxlint→按规则名修；stylelint→多数可自动修；**vue-tsc→补正确类型，禁 any/@ts-ignore 压制**；
  - 注意事项：AI 目录已被 lint 忽略、缓存问题排查、**修完必须复跑确认 exit 0**、禁 --no-verify。
- **作用**：交付质量的自检手册，`/check` 命令直接复用它；也是被钩子打回后的修复指南。

## 三、技能与相邻机制的关系

| 机制 | 加载时机 | 本仓库中的分工 |
| --- | --- | --- |
| rules | 始终注入 | 铁律速查（几十行） |
| skills | 按需读取 | 完整流程与模板（含代码示例） |
| commands | 用户触发 | 流程编排入口，内部引用技能 |
| agents | 委派执行 | 独立上下文的执行者，正文与技能共享同一套约定 |

## 四、维护注意

- 技能名与目录名保持一致；description 必须写清"何时用"，否则模型不会选用。
- 模板类内容（如 vben-new-module 的代码示例）随框架升级需同步维护；模板必须与仓库真实写法一致，否则会批量生成过时代码。
- 技能可扩展辅助文件（references/、scripts/），当前两个技能单文件已足够。
