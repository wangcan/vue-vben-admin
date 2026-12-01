import { oxlintConfig } from '@vben/oxlint-config';

import { defineConfig } from 'oxlint';

export default defineConfig({
  ...oxlintConfig,
  ignorePatterns: [
    // 继承框架默认忽略规则
    ...(oxlintConfig.ignorePatterns ?? []),
    // AI 助手相关文件，不参与 lint
    '.claude',
    '.requirements',
    'CLAUDE.md',
  ],
});
