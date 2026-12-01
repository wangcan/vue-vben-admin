# 一次路由请求的完整运行周期

> 对应需求3。以 web-antd 为例，从浏览器地址变更到页面渲染完成，逐步追踪源码级链路。文件路径均相对 `apps/web-antd/`（除注明 packages 的）。

## 〇、前置：应用启动（只发生一次）

```
src/main.ts:21 initApplication()
  ├─ initPreferences()            # 偏好设置初始化（namespace = 应用名-版本-env）
  └─ src/bootstrap.ts:19 bootstrap(namespace)
       ├─ initComponentAdapter / initSetupVbenForm   # UI 适配（src/adapter）
       ├─ setupI18n(app)                            # i18n（src/locales/index.ts:93）
       ├─ initStores(app, { namespace })            # Pinia + 持久化（token 从本地恢复）
       ├─ registerAccessDirective(app)              # v-access 按钮权限指令
       ├─ app.use(router)                           # 安装路由（此刻守卫生效）
       └─ app.mount('#app')
```

路由实例创建于 `src/router/index.ts:15`：`createRouter`，history 模式由 `VITE_ROUTER_HISTORY` 决定（hash/history），base 取 `VITE_BASE`；随后 `createRouterGuard(router)`（`src/router/index.ts:35`）注册守卫链。

**初始路由表只有两类**（`src/router/routes/index.ts:26`）：coreRoutes（根路由 `/`→BasicLayout、`/auth` 登录族，见 `src/router/routes/core.ts:24`）与 404 兜底。业务路由在 `src/router/routes/modules/*.ts` 定义，经 `import.meta.glob` 聚合为 `accessRoutes`（`src/router/routes/index.ts:7`），**此时尚未注册进 router**——等待登录后动态注入。

## 一、周期总览

```
URL 变化
  → [守卫1] 通用守卫 beforeEach（进度条、loaded 标记）          guard.ts:21
  → [守卫2] 权限守卫 beforeEach（登录态 → 动态路由生成 → 重定向）  guard.ts:48
  → 路由解析（动态路由已在守卫中注入）
  → 组件懒加载（chunk 拉取）→ BasicLayout → 业务组件挂载
  → afterEach（进度条收尾、loaded 记录）                        guard.ts:31
  → watchEffect 动态标题更新                                    bootstrap.ts:64
```

## 二、守卫 1：通用守卫（setupCommonGuard，`src/router/guard.ts:17`）

`beforeEach`：用 `loadedPaths` Set 给 `to.meta.loaded` 标记"该路径本次会话是否已加载过"；未加载且偏好开启进度条（`preferences.transition.progress`）则 `startProgress()`。作用：首次进入才启动进度条与切换动画，重复切换不再重复执行。
`afterEach`：将路径计入 `loadedPaths`，`stopProgress()` 收尾。

## 三、守卫 2：权限守卫（setupAccessGuard，`src/router/guard.ts:48`）

一次导航中按顺序经过以下判定，任何一步 return 非 true 都会中断/重定向：

### 1. 基本路由直通（guard.ts:54）

`coreRouteNames`（Root/Authentication/Login 等核心路由名，`routes/index.ts:33`）不进权限拦截。特例：已持 token 访问 `/auth/login` → 重定向回 `redirect` 参数 / 用户 homePath（guard.ts:55）——防止登录态访问登录页。

### 2. 登录态检查（guard.ts:66）

无 `accessStore.accessToken`（持久化恢复的 token）：
- `to.meta.ignoreAccess` 声明忽略鉴权的路由 → 放行；
- 否则重定向 `{ path: '/auth/login', query: { redirect: encodeURIComponent(to.fullPath) }, replace: true }`（guard.ts:74）——登录后可回跳原地址。

### 3. 动态路由只生成一次（guard.ts:89）

有 token 且 `accessStore.isAccessChecked === true` → 直接放行（首次生成后所有导航走此快速通道）。

### 4. 生成权限路由（首次登录后/刷新后的关键一步，guard.ts:95-109）

```
userInfo = userStore.userInfo || await authStore.fetchUserInfo()   # 无缓存则调 /user/info
        ↓
generateAccess({ roles, router, routes: accessRoutes })            # src/router/access.ts:17
        ↓
generateAccessible(preferences.app.accessMode, { ...options,
      pageMap: import.meta.glob('../views/**/*.vue'),              # 组件字符串 → 异步组件映射
      layoutMap: { BasicLayout, IFrameView },
      fetchMenuListAsync: getAllMenusApi,                           # backend 模式的菜单接口
      forbiddenComponent })                                         # 无权限 403 兜底
```

`generateAccessible`（`packages/effects/access/src/accessible.ts:21`）内部：

1. **按模式生成路由**（accessible.ts:80）：
   - `frontend`：`generateRoutesByFrontend` 按用户 roles 过滤 `meta.authority`；
   - `backend`：`generateRoutesByBackend` 调 `getAllMenusApi()`（`/menu/all`）拿路由 JSON，组件名经 `pageMap` 映射为真实组件；
   - `mixed`：两者并行生成后按 name 合并（backend meta 优先，accessible.ts:164）。
2. **路由树加工**（accessible.ts:118）：`keepAlive` 路由把懒组件包一层与路由 name 同名的 defineComponent（缓存命中的前提）；有 children 无 redirect 的自动补 `redirect = 第一个子路由 path`。
3. **注入 router**（accessible.ts:38）：遍历生成的路由，push 到根路由 `/`（Root）的 children（已存在同名则原地更新，兼容切换用户），`noBasicLayout` 的走 `router.addRoute`；最后 removeRoute(Root)+addRoute(Root) 刷新。
4. `generateMenus` 由路由树生成菜单数据。

### 5. 落库并二次导航（guard.ts:107-118）

`accessStore.setAccessMenus/setAccessRoutes/setIsAccessChecked(true)` 写入全局 store（菜单供布局渲染）→ 计算 `redirectPath`（`from.query.redirect` ?? homePath ?? to.fullPath）→ `return { ...router.resolve(redirectPath), replace: true }` —— **replace 重新发起一次导航**，第二次进入守卫时 `isAccessChecked=true` 走快速通道放行。

## 四、渲染阶段

1. vue-router 解析出最终 `matched`：Root(`/`，BasicLayout) → 业务模块路由 → 页面路由；
2. 懒加载组件 chunk 经网络（或缓存）拉取后异步解析；
3. `BasicLayout`（`src/layouts/basic.vue`）渲染菜单/标签栏（数据源 `accessStore.accessMenus`）与 `<RouterView>`；
4. keepAlive 命中（组件 name === 路由 name）则复用实例，否则新挂载；页面组件外层通常是 `@vben/common-ui` 的 `Page` 容器；
5. 页面 `onMounted` 里发起业务数据请求（详见 [api-page.md](api-page.md)）。

## 五、收尾

- `afterEach`（guard.ts:31）：loadedPaths 记录 + 进度条结束；
- `bootstrap.ts:64` 的 `watchEffect` 监听 `router.currentRoute`，按 `meta.title`（经 `$t`）+ 应用名动态更新 document title。

## 六、退出登录（周期闭环）

`src/store/auth.ts:80 logout()`：调 `/auth/logout`（失败忽略）→ `resetAllStores()`（清空 Pinia，含 token/accessRoutes）→ `router.replace(LOGIN_PATH)` 带 redirect。另：`src/router/index.ts:32 resetRoutes`（resetStaticRoutes）可把动态注入的路由还原为静态初始态，切换账号时避免残留旧权限路由。

## 七、易错点提示（二开相关）

1. **首次导航必经"两次导航"**：守卫 return 一个新 location 会重启导航链——在守卫里写副作用（如埋点）要注意去重；
2. **动态路由只生成一次**：用户权限变更/切换账号需 `resetAllStores` + 重新登录，或自行调用 `resetRoutes` 后清 `isAccessChecked`；
3. **keepAlive 链路**：`meta.keepAlive`（accessible.ts:118 包装）+ 组件 `defineOptions name` + 路由 name 三者缺一不可；
4. **backend 模式**下本地 `routes/modules/*.ts` 不生成菜单（但仍参与组件映射兜底），菜单数据完全来自 `/menu/all` 返回的 `RouteRecordStringComponent[]`；
5. 根路由 `/` 的 name 为 `Root`、path 固定——业务路由勿与其冲突。
