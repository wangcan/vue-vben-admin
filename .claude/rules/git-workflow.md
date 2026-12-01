# Git 工作流规则

- 默认分支 `main`；功能分支 `feat/xxx`，修复分支 `fix/xxx`，发布相关见 `.github/workflows` 与 changesets。
- 提交信息遵循 Conventional Commits：`type(scope): subject`；commit-msg 钩子用 commitlint 校验，type 取 `feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert`。
- 拿不准提交信息格式时，用 `pnpm commit`（czg）交互式生成。
- pre-commit（lefthook）并行执行 `pnpm lint` + `pnpm check:type`，失败即中断提交：提交前先本地自检，禁止 `--no-verify` 绕过（除非用户明确要求）。
- 发版走 changesets：`pnpm changeset` 生成变更描述，`pnpm version` 消费并升版，不要手工改 package.json 版本号。
- force push 到 `main`/`master` 会被 `.claude/hooks/guard-bash.mjs` 钩子拦截；确有必要时请用户手工执行。
- 不要提交包含密钥/凭证的文件；`.env.local`、`.env.*.local` 已被忽略。
