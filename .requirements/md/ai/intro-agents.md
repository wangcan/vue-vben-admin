# agents 目录分析

> 对应需求3。分析对象：`.claude/agents/`（3 个文件，共 84 行）。

## 一、目录机制

`.claude/agents/` 下每个 `.md` 文件定义一个**子代理（subagent）**，格式为：

```
---
name: 小写连字符的唯一名
description: 何时应该委派给该代理（Claude 依据它自动选用）
tools: 逗号分隔的工具白名单（省略则继承全部工具）
---
正文 = 该代理的系统提示词（角色、规范、流程、约束）
```

调用方式有两种：Claude 根据 description **自动委派**（如"调研一下这个功能在哪"自动给 vben-explorer），或在 Agent 工具调用时**显式指定** subagent_type。子代理拥有独立上下文窗口，执行完向主会话汇报结果——适合"读得多、产出精"的任务，避免污染主上下文。

## 二、三个代理逐个分析

### 1. vben-explorer.md（29 行，只读）

- **角色**：代码库探索专员，只做调研不做修改。
- **tools 限定为 `Glob, Grep, Read`**——从工具层面物理保证只读，这是它与另外两个代理最本质的区别。
- **内置仓库地图**：应用各 src 子目录职责、`@vben-core/*` 与 `@vben/*` 包结构、internal 工程配置、vsh/backend-mock 位置——让探索"先按图索骥、再深入"。
- **工作方式**：Glob 缩小范围 → Grep 关键字 → Read 确认；输出必须带 `文件路径:行号` 并说明调用链；区分"事实"与"推测"。
- **作用**：开发前的调研前置（改哪、怎么改）、"XX 在哪实现"类提问的专职应答。禁止编造路径。

### 2. vben-feature-dev.md（29 行，全工具）

- **角色**：业务功能开发工程师，产出必须过质量门禁。
- **实现规范七条**：页面（views 目录 + `data.ts` schema + `Page` 容器）、路由（modules 目录 + meta 全集 + 懒加载）、文案（$t + 双语言包）、API（按域 + `xxxApi` 命名）、Store（setup 风格参照 auth.ts）、权限（AccessControl/v-access）、组件名（defineOptions 与路由 name 对应，keepAlive 依赖）。
- **边界三禁**：默认只在应用层实现；改 `packages/@core` 必须先说明理由；不碰工程配置。
- **完成标准**：过 lint + typecheck + 输出文件清单。
- **作用**：把"在 vben 上写业务"的完整规范封装成可委派的执行单元，多文件功能开发交给它，主会话只收结果。

### 3. vben-api-integrator.md（26 行，全工具）

- **角色**：前后端接口对接工程师。
- **接口层结构认知**：requestClient 公共实例（拦截器/token 统一处理）、`api/core` 框架级与业务域模块的分野、backend-mock 的 Nitro/h3 写法。
- **工作流程五步**：先读现有风格 → 类型先行（`XxxParams`/`XxxResponse` 命名，禁 any）→ 实现请求函数（共性需求改拦截器不散落模块）→ 可加 mock → 自检并输出接口清单。
- **约束**：组件禁止直连 axios/fetch；接口层不得引入 UI 依赖；不落密钥/内网地址。
- **作用**：接口层是与 UI 无关、规范密度最高的区域，专职代理保证风格一致（尤其适合联调期批量建模块）。

## 三、组合使用建议

| 场景 | 推荐做法 |
| --- | --- |
| 动手前调研"改哪里" | vben-explorer |
| 新增业务页面/模块 | vben-feature-dev（内部可再借助 explorer） |
| 后端出接口文档了，建 API 层 + mock | vben-api-integrator |

三个代理的规范互相引用同一套项目约定（rules / CLAUDE.md），职责按"调研 → 实现 → 接口"切分，无重叠。

相关文档：[intro-skills.md](intro-skills.md)（代理正文引用的规范型技能）、[intro-hooks.md](intro-hooks.md)。
