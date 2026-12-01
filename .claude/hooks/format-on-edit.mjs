#!/usr/bin/env node
/**
 * PostToolUse 钩子：Write / Edit 之后用项目格式化器 oxfmt 自动格式化被修改的文件。
 *
 * 输入：stdin 上的 JSON（Claude Code Hook 协议），取 tool_input.file_path。
 * 行为：
 *   - 仅处理 oxfmt 支持的扩展名（js/ts/vue/json/md/css/yaml 等）；
 *   - 跳过 CLAUDE.md、.claude/、.requirements/ 等已被项目 lint 配置忽略的路径；
 *   - 成功时静默（exit 0），失败时输出警告但不阻断（exit 0）。
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

/** oxfmt 支持的扩展名 */
const FORMATTABLE = new Set([
  '.cjs',
  '.cts',
  '.js',
  '.json',
  '.jsonc',
  '.jsx',
  '.mjs',
  '.mts',
  '.ts',
  '.tsx',
  '.vue',
  '.md',
  '.css',
  '.scss',
  '.less',
  '.yaml',
  '.yml',
]);

/** 与项目 lint 忽略配置保持一致：AI 相关与产物目录不格式化 */
const IGNORED_DIRS = new Set([
  '.claude',
  '.requirements',
  '.git',
  '.turbo',
  'node_modules',
  'dist',
  'dev-dist',
  'coverage',
  '.nitro',
  '.output',
]);

const IGNORED_FILES = new Set(['CLAUDE.md', 'pnpm-lock.yaml']);

function readStdin() {
  return new Promise((resolve) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => {
      data += chunk;
    });
    process.stdin.on('end', () => resolve(data));
    process.stdin.on('error', () => resolve(''));
  });
}

/** 从 cwd 向上查找仓库根（含 .claude 与 node_modules/.bin 的目录） */
function findProjectRoot(start) {
  let dir = path.resolve(start);
  for (;;) {
    if (
      existsSync(path.join(dir, '.claude')) &&
      existsSync(path.join(dir, 'node_modules', '.bin'))
    ) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

let input;
try {
  input = JSON.parse((await readStdin()) || '{}');
} catch {
  process.exit(0);
}

const filePath = input?.tool_input?.file_path;
if (typeof filePath !== 'string' || filePath === '') process.exit(0);

const root = findProjectRoot(process.cwd());
if (!root) process.exit(0);

const rel = path.relative(root, filePath);
const outside = rel.startsWith('..') || path.isAbsolute(rel);
const ignored =
  outside ||
  IGNORED_FILES.has(path.basename(rel)) ||
  rel.split(path.sep).some((seg) => IGNORED_DIRS.has(seg)) ||
  !FORMATTABLE.has(path.extname(filePath).toLowerCase()) ||
  !existsSync(filePath);
if (ignored) process.exit(0);

const isWin = process.platform === 'win32';
const bin = path.join('node_modules', '.bin', isWin ? 'oxfmt.cmd' : 'oxfmt');

function run(cmd, args) {
  const child = spawn(cmd, args, {
    cwd: root,
    stdio: ['ignore', 'ignore', 'pipe'],
    shell: isWin,
  });
  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr += chunk;
  });
  child.on('error', () => process.exit(0));
  child.on('close', (code) => {
    if (code !== 0) {
      // 格式化失败不阻断，仅提示（语法错误的文件交给 lint/用户处理）
      process.stderr.write(`[hook] oxfmt 格式化失败（不阻断）: ${rel}\n${stderr}`);
    }
    process.exit(0);
  });
}

if (existsSync(path.join(root, 'node_modules', '.bin', isWin ? 'oxfmt.cmd' : 'oxfmt'))) {
  run(bin, [rel]);
} else {
  // 兜底：通过 pnpm exec 解析
  run('pnpm', ['exec', 'oxfmt', rel]);
}
