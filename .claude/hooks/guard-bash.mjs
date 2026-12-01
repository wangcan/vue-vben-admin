#!/usr/bin/env node
/**
 * PreToolUse 钩子：拦截危险的 Bash 命令，输出 PreToolUse deny 决策阻断执行。
 *
 * 当前拦截：
 *   1. 对 main/master 的 force push（--force / --force-only / -f），以及未指明分支的裸 force push；
 *   2. 删除 main/master 分支（git branch -D/-d）；
 *   3. 在 main/master 分支上执行 git reset --hard；
 *   4. 灾难性 rm -rf：根目录 / 系统目录 / 家目录 / 项目根及其祖先目录。
 *
 * --force-with-lease 视为安全操作，不拦截。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

const PROTECTED_BRANCHES = ['main', 'master'];

const SYSTEM_PREFIXES = [
  '/bin',
  '/boot',
  '/dev',
  '/etc',
  '/home',
  '/lib',
  '/lib64',
  '/opt',
  '/proc',
  '/root',
  '/sbin',
  '/sys',
  '/usr',
  '/var',
];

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

function deny(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: reason,
      },
    }),
  );
  process.exit(0);
}

let input;
try {
  input = JSON.parse((await readStdin()) || '{}');
} catch {
  process.exit(0);
}
const command = input?.tool_input?.command;
if (typeof command !== 'string' || command === '') process.exit(0);

/** 读取 .git/HEAD 得到当前分支（读不到返回 null） */
function currentBranch() {
  try {
    const head = readFileSync(path.join(process.cwd(), '.git', 'HEAD'), 'utf8').trim();
    const match = head.match(/^ref:\s*refs\/heads\/(.+)$/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

function stripQuotes(token) {
  if (
    (token.startsWith("'") && token.endsWith("'")) ||
    (token.startsWith('"') && token.endsWith('"'))
  ) {
    return token.slice(1, -1);
  }
  return token;
}

/** refspec（main、origin/main、main:main、refs/heads/main）是否指向保护分支 */
function isProtectedRef(token) {
  return token
    .split(':')
    .some((part) =>
      PROTECTED_BRANCHES.some(
        (b) => part === b || part.endsWith(`/${b}`) || part === `refs/heads/${b}`,
      ),
    );
}

function isCatastrophicRmTarget(rawTarget) {
  const target = stripQuotes(rawTarget);
  if (
    target === '' ||
    target === '/' ||
    target === '/*' ||
    target === '.' ||
    target === '..' ||
    target === '*' ||
    target === '~' ||
    target === '~/' ||
    target === '~/*' ||
    target === '$HOME' ||
    target === '${HOME}'
  ) {
    return true;
  }
  if (SYSTEM_PREFIXES.some((p) => target === p || target.startsWith(`${p}/`))) {
    return true;
  }
  // 项目根及其祖先目录（按词法路径解析）
  if (target.startsWith('~/') || target.startsWith('$HOME')) {
    return false; // 家目录下的具体子目录放行
  }
  try {
    const resolved = path.resolve(process.cwd(), target);
    const cwd = process.cwd();
    if (resolved === cwd || resolved === path.dirname(cwd) || cwd.startsWith(`${resolved}${path.sep}`)) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

/** 判断一段（不含 &&/||/;/|/换行 的）命令是否是灾难性 rm */
function isCatastrophicRm(segment) {
  let tokens = segment.trim().split(/\s+/).filter(Boolean);
  // 处理 sudo / env 前缀
  while (tokens.length > 0 && (tokens[0] === 'sudo' || /^[A-Za-z_][A-Za-z0-9_]*=/.test(tokens[0]))) {
    tokens = tokens.slice(1);
  }
  const rmIndex = tokens.findIndex((t) => t === 'rm');
  if (rmIndex === -1) return false;
  tokens = tokens.slice(rmIndex + 1);

  let recursive = false;
  let force = false;
  const targets = [];
  for (const token of tokens) {
    if (token === '--recursive') recursive = true;
    else if (token === '--force') force = true;
    else if (token.startsWith('--')) {
      // 其他长选项（如 --one-file-system、--no-preserve-root）忽略
    } else if (token.startsWith('-') && token.length > 1) {
      const flags = token.slice(1);
      if (flags.includes('r') || flags.includes('R')) recursive = true;
      if (flags.includes('f')) force = true;
    } else {
      targets.push(token);
    }
  }
  return recursive && force && targets.some(isCatastrophicRmTarget);
}

const segments = command
  .split(/(?:&&|\|\||[;|\n])/)
  .map((s) => s.trim())
  .filter(Boolean);

for (const segment of segments) {
  const tokens = segment.split(/\s+/).filter(Boolean);

  // ---- git push --force ----
  if (tokens[0] === 'git' && tokens[1] === 'push') {
    const rest = tokens.slice(2);
    const forced = rest.some(
      (t) => t === '--force' || t === '--force-only' || t === '-f',
    );
    if (forced) {
      const refs = rest.filter((t) => !t.startsWith('-'));
      const hitsProtected = refs.some(isProtectedRef);
      // 未指明分支（裸 force push）或明确指向保护分支 → 拦截
      if (hitsProtected || refs.length === 0) {
        deny(
          `禁止 force push${hitsProtected ? ' 到保护分支 main/master' : '（未指明分支，无法确认目标）'}。如确有必要，请用户手工执行。命令：${segment}`,
        );
      }
    }
  }

  // ---- git branch -D main ----
  if (tokens[0] === 'git' && tokens[1] === 'branch') {
    const rest = tokens.slice(2);
    const deleting = rest.some((t) => t === '-D' || t === '-d' || t === '--delete');
    if (deleting && rest.some((t) => PROTECTED_BRANCHES.includes(stripQuotes(t)))) {
      deny(`禁止删除保护分支 main/master。命令：${segment}`);
    }
  }

  // ---- 在 main/master 上 git reset --hard ----
  if (tokens[0] === 'git' && tokens[1] === 'reset' && tokens.includes('--hard')) {
    const branch = currentBranch();
    if (branch && PROTECTED_BRANCHES.includes(branch)) {
      deny(`当前在 ${branch} 分支，禁止执行 git reset --hard。命令：${segment}`);
    }
  }

  // ---- 灾难性 rm -rf ----
  if (isCatastrophicRm(segment)) {
    deny(`检测到灾难性 rm -rf 目标（根/系统/家/项目目录），已阻断。命令：${segment}`);
  }
}

// 无命中，放行
process.exit(0);
