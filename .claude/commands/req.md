---
description: 读取并执行 .requirements 下的需求文档（默认 .requirements/ai/ai.txt）
argument-hint: [需求文档路径，默认 .requirements/ai/ai.txt]
allowed-tools: Read, Glob, Grep, Write, Edit, Bash
---

读取并执行需求文档：$ARGUMENTS

（未提供参数时默认读取 `.requirements/ai/ai.txt`；若该文件不存在，用 Glob 在 `.requirements/` 下查找最新需求文档并向用户确认。）

执行要求：

1. 完整阅读需求文档，逐条列出需求，并识别其中标注"本次忽略"的部分——被忽略的需求一律不执行、不展开。
2. 结合 CLAUDE.md 与 `.claude/rules/` 的项目规范制定实施方案；如方案有多种取舍，先给出推荐再询问。
3. 按方案实现，遵循 `.claude/agents/`、`.claude/skills/` 中沉淀的规范与流程。
4. 完成后自检：`pnpm lint` 与 `pnpm check:type` 必须通过。
5. 需求文档中若指定了结果输出文件（如 `.requirements/ai/xxx.md`），把处理结果写进对应文件；未指定时写入 `.requirements/ai/` 下语义化的新文件。
6. 最后向用户汇报：完成项、忽略项、产出文件清单、遗留事项。
