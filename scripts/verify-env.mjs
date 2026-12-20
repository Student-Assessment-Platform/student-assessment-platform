import { existsSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function checkCommand(commandLine) {
  try {
    const output = execSync(commandLine, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { ok: true, value: output.trim().split(/\r?\n/)[0] ?? 'installed' };
  } catch {
    return { ok: false, value: 'not found on PATH' };
  }
}

const checks = [];

// Node.js version check
const nodeMajor = Number(process.versions.node.split('.')[0]);
checks.push({
  name: 'Node.js (>=20)',
  ok: nodeMajor >= 20,
  detail: `v${process.versions.node}`,
});

// Core CLI tools
for (const [label, commandLine] of [
  ['Git', 'git --version'],
  ['pnpm (>=10)', 'pnpm --version'],
  ['Docker', 'docker --version'],
  ['Docker Compose', 'docker compose version'],
]) {
  const res = checkCommand(commandLine);
  checks.push({ name: label, ok: res.ok, detail: res.value });
}

// Required repository root files
for (const file of [
  '.env.example',
  '.npmrc',
  'SECURITY.md',
  'package.json',
  'pnpm-workspace.yaml',
  'tsconfig.base.json',
  'infrastructure/docker-compose.yml',
]) {
  const present = existsSync(path.join(rootDir, file));
  checks.push({ name: `File: ${file}`, ok: present, detail: present ? 'present' : 'missing' });
}

// Local .env check (optional warning, not fatal)
const envPath = path.join(rootDir, '.env');
const hasEnv = existsSync(envPath);
let hasPlaceholders = false;
if (hasEnv) {
  const content = readFileSync(envPath, 'utf8');
  hasPlaceholders = content.includes('CHANGE_ME_');
}

console.log('Student Assessment Platform — Environment Check');
console.log('='.repeat(50));

let requiredFailures = 0;
for (const item of checks) {
  const badge = item.ok ? '[PASS]' : '[FAIL]';
  if (!item.ok) requiredFailures += 1;
  console.log(`${badge} ${item.name}: ${item.detail}`);
}

if (!hasEnv) {
  console.log(
    '[WARN] Local .env file: not created yet (copy .env.example to .env before starting Docker).',
  );
} else if (hasPlaceholders) {
  console.log('[WARN] Local .env file: contains CHANGE_ME_ placeholder values.');
} else {
  console.log('[PASS] Local .env file: present with no CHANGE_ME_ placeholders.');
}

if (requiredFailures > 0) {
  console.log(`\n${requiredFailures} required check(s) failed. See docs/SETUP_GUIDE.md.`);
  process.exitCode = 1;
} else {
  console.log('\nAll required environment checks passed.');
}
