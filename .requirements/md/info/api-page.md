# 系统如何配合后端接口完成一次页面渲染

> 对应需求4。以 web-antd 为例，从登录建立会话，到页面发起请求、拿到数据、渲染视图的完整链路。文件路径相对 `apps/web-antd/`（注明 packages 的除外）。

## 一、请求基础设施（一次构建，处处使用）

### 1. requestClient 的组装（`src/api/request.ts:24`）

```
new RequestClient({ baseURL: apiURL })            # @vben/request 封装的 axios 实例
  + 请求拦截器：注入 Authorization: Bearer <token>、Accept-Language     request.ts:64
  + 响应拦截器①：响应解包 defaultResponseInterceptor                  request.ts:75
  + 响应拦截器②：401 认证处理 authenticateResponseInterceptor          request.ts:84
  + 响应拦截器③：统一错误提示 errorMessageResponseInterceptor           request.ts:95
export const requestClient = ...({ responseReturn: 'data' })           request.ts:109
```

- `apiURL` 来自 `useAppConfig(import.meta.env, ...)`：dev 从 `.env.development` 的 `VITE_GLOB_API_URL=/api`；**生产从构建产物里的 `_app.config.js` 读取**（运行时可改，见 dev-deploy.md）；
- `responseReturn: 'data'` 决定业务代码拿到的是解包后的纯数据。

### 2. 响应解包约定（`packages/effects/request/src/request-client/preset-interceptors.ts:9`）

`defaultResponseInterceptor({ codeField:'code', dataField:'data', successCode:0 })`：

- HTTP status ∈ [200,400) 且 `code === 0` → 直接返回 `data` 字段；
- 否则 throw（进入错误处理链）。

即**后端契约**：`{ code: 0, data: ..., error: null, message: 'ok' }`（失败时 `error`/`message` 带原因）。分页接口用 `usePageResponseSuccess`（`apps/backend-mock/utils/response.ts:19`）返回同构结构。

## 二、建立会话：登录（后续一切请求的前提）

`src/views/_core/authentication/login.vue` → `useAuthStore().authLogin`（`src/store/auth.ts:28`）：

1. `loginApi(params)` → `POST /auth/login`（`src/api/core/auth.ts`）；
2. mock 端（`apps/backend-mock/api/auth/login.post.ts`）：校验 MOCK_USERS → 签发 JWT accessToken（响应 data 内）+ refreshToken（**httpOnly cookie**，`setRefreshTokenCookie`）→ `{ code:0, data:{ ...user, accessToken } }`；
3. 前端：`accessStore.setAccessToken(accessToken)`（Pinia persist 按 namespace 加密写入 localStorage，刷新页面不丢）；
4. 并行拉取 `fetchUserInfo()`（`GET /user/info` → 用户信息含 roles/homePath）与 `getAccessCodesApi()`（按钮级权限码）→ 分别写入 userStore / accessStore（auth.ts:43-51）；
5. `router.push(userInfo.homePath)` 触发路由周期（动态路由生成，见 [route-cycle.md](route-cycle.md)）。

## 三、一次页面渲染的完整数据流（以真实示例为模板）

示例：个人资料页 `src/views/_core/profile/base-setting.vue:58`：

```
路由周期放行（见 route-cycle.md）
  → 组件挂载，onMounted(async () => {
        const data = await getUserInfoApi();        # src/api/core/user.ts:8
        formApi.setValues(data); })                 # 数据回填表单
```

逐步拆解 `getUserInfoApi()` 内部发生了什么：

1. **调用侧**：`requestClient.get<UserInfo>('/user/info')`（axios 实例，类型约束返回值）；
2. **请求拦截器**（request.ts:64）：从 accessStore 取 token → `headers.Authorization = Bearer xxx`；`Accept-Language = preferences.app.locale`（后端可返回对应语言的 message）；
3. **网络层**：
   - dev：浏览器请求 `localhost:5666/api/user/info` → Vite proxy（`vite.config.ts:9`）转发到 `http://localhost:5320/api/user/info`（Nitro mock，去 `/api` 前缀）；
   - prod：直接请求 `VITE_GLOB_API_URL` 指向的真实后端（`_app.config.js` 可运行时改）；
4. **后端/mock 处理**：`apps/backend-mock/api/user/info.ts` → `verifyAccessToken(event)` 校验 JWT → `useResponseSuccess(userinfo)`；
5. **响应拦截器①**（解包）：`{ code:0, data:userinfo, ... }` → 返回 `userinfo`；
6. **业务代码**：拿到强类型的 `UserInfo` → `setValues(data)` 回填表单 → **视图渲染完成**。

页面渲染与数据获取是**并行而非串行**的：路由放行即渲染页面骨架（`Page` 容器、loading 态），`onMounted` 的请求返回后再填充数据区——列表页常用 vxe-table adapter（`src/adapter/vxe-table.ts`）的 `gridOptions.proxyConfig` 自动发起分页请求并渲染表格。

## 四、异常分支

### 1. 业务失败（code ≠ 0 或 HTTP ≥ 400）

解包拦截器 throw → `errorMessageResponseInterceptor`（request.ts:95，preset-interceptors.ts:112）：取 `responseData.error ?? responseData.message` 兜底 HTTP 状态码文案 → `message.error()` 全局提示 → Promise reject 到调用方（页面自行决定是否进一步处理；取消的请求（axios.isCancel）直接透传不打扰）。

### 2. 401：token 过期与无感刷新（preset-interceptors.ts:47）

```
响应 401
  ├─ 未启用 refreshToken 或该请求已是重试请求 → doReAuthenticate()           request.ts:33
  │     ├─ loginExpiredMode === 'modal' 且已进入系统 → loginExpired=true 弹重新登录弹窗
  │     └─ 否则 authStore.logout()：清 store + 回登录页（带 redirect）
  ├─ 已有并发刷新在进行 → 本请求挂入 refreshTokenQueue，等新 token 后自动重发
  └─ 首个 401 → isRefreshing=true，doRefreshToken()：refreshTokenApi()（POST /auth/refresh，
        用 httpOnly cookie 里的 refreshToken 换新 accessToken）→ 存 store → 重放原请求
        → 队列中的请求逐个以新 token 重发
```

要点：**并发防护**（isRefreshing + 队列）避免 token 过期瞬间 N 个请求各自刷新；`__isRetryRequest` 标记防止无限循环；刷新失败统一走重新登录。是否启用由 `preferences.app.enableRefreshToken` 控制（偏好面板可切）。

## 五、与后端对接的契约清单（二开必读）

| 项 | 约定 | 参照 |
| --- | --- | --- |
| 响应结构 | `{ code, data, error, message }`，`code===0` 为成功 | request.ts:75、backend-mock/utils/response.ts |
| 鉴权 | 请求头 `Authorization: Bearer <accessToken>`；刷新用 httpOnly cookie 的 refreshToken | request.ts:64、login.post.ts |
| 用户信息 | 登录后 `GET /user/info` 返回 roles/homePath（驱动路由权限与首页） | api/core/user.ts |
| 菜单（backend/mixed 模式） | `GET /menu/all` 返回 `RouteRecordStringComponent[]`，component 字符串映射前端组件 | router/access.ts:28 的 pageMap |
| 权限码 | 登录后 `GET /auth/codes` 返回码数组，按钮级用 `v-access`/`hasAccessByCodes` | store/auth.ts:43 |
| 语言 | 请求头 `Accept-Language: zh-CN/en-US` | request.ts:69 |

新增接口模块时：在 `src/api/<业务域>/<模块>.ts` 定义类型 + `xxxApi` 函数（复用 requestClient，不要 new 实例）；mock 需要时在 `apps/backend-mock/api/` 按文件路由规则同名添加（`user/list.ts` = GET /user/list，`[id].delete.ts` = 动态参数 DELETE）。

## 六、链路总图

```
页面 onMounted ──► api 模块(xxxApi) ──► requestClient(axios)
                                        │ 请求拦截: Bearer token + 语言
                                        ▼
                     dev: vite proxy /api → Nitro mock(:5320)   prod: _app.config.js 的 apiURL
                                        │
                     响应 { code:0, data } ──► 解包拦截器返回 data
                                        │  code≠0 → throw → message.error 全局提示
                                        │  401   → 刷新token队列 → 重放 / 重新登录
                                        ▼
                     业务组件拿到强类型数据 → setValues/表格渲染 → 页面呈现
```
