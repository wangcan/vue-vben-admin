import { defineConfig } from '@vben/eslint-config';

export default defineConfig([
  {
    // AI 助手相关文件，不参与 eslint 检查
    ignores: ['**/.claude/**', '**/.requirements/**', 'CLAUDE.md'],
  },
]);
