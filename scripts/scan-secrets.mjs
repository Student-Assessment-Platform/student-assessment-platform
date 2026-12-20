import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  'coverage',
  'playwright-report',
  'test-results',
  '.pnpm-store',
]);

const SKIP_FILES = new Set(['pnpm-lock.yaml']);

const BINARY_EXTS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.pdf',
  '.woff',
  '.woff2',
  '.ttf',
  '.zip',
]);

const SECRET_RULES = [
  {
    name: 'Private key block',
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/,
  },
  { name: 'AWS Access Key ID', regex: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { name: 'GitHub Token', regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b/ },
  { name: 'GitHub Fine-Grained PAT', regex: /\bgithub_pat_[A-Za-z0-9_]{30,}\b/ },
  { name: 'OpenAI/Anthropic-style Key', regex: /\bsk-[A-Za-z0-9_-]{24,}\b/ },
  { name: 'Slack Token', regex: /\bxox[baprs]-[A-Za-z0-9-]{20,}\b/ },
  { name: 'Google API Key', regex: /\bAIza[0-9A-Za-z\-_]{35}\b/ },
  {
    name: 'Hardcoded password/secret assignment',
    regex:
      /^\s*(?:POSTGRES_PASSWORD|KEYCLOAK_ADMIN_PASSWORD|KEYCLOAK_API_CLIENT_SECRET)\s*=\s*(?!.*CHANGE_ME_)(?!\s*$)(?!\$\{).+/,
  },
];

function walk(dir, results = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const rel = path.relative(rootDir, full).replace(/\\/g, '/');
    const stat = statSync(full);
    if (stat.isDirectory()) {
      if (!SKIP_DIRS.has(entry)) {
        walk(full, results);
      }
      continue;
    }
    if (SKIP_FILES.has(entry)) continue;
    const ext = path.extname(entry).toLowerCase();
    if (BINARY_EXTS.has(ext)) continue;
    results.push({ full, rel });
  }
  return results;
}

const findings = [];

// 1. Ensure no .env file (other than .env.example) is tracked by Git
try {
  const tracked = execSync('git ls-files', { cwd: rootDir, encoding: 'utf8' })
    .split(/\r?\n/)
    .filter(Boolean);
  for (const file of tracked) {
    const base = path.posix.basename(file);
    if ((base === '.env' || base.startsWith('.env.')) && base !== '.env.example') {
      findings.push({ file, line: 0, rule: 'Tracked environment file' });
    }
  }
} catch {
  // Ignore if git ls-files is unavailable
}

// 2. Scan repository text files (skip local .env since it is gitignored)
for (const { full, rel } of walk(rootDir)) {
  const base = path.posix.basename(rel);
  if ((base === '.env' || base.startsWith('.env.')) && base !== '.env.example') {
    continue;
  }
  if (!existsSync(full)) continue;
  const content = readFileSync(full, 'utf8');
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const rule of SECRET_RULES) {
      if (rule.regex.test(line)) {
        // Never print matched secret content!
        findings.push({ file: rel, line: i + 1, rule: rule.name });
      }
    }
  }
}

console.log('Secret Scan (Static Repository Check)');
console.log('='.repeat(50));

if (findings.length > 0) {
  for (const f of findings) {
    const loc = f.line > 0 ? `${f.file}:${f.line}` : f.file;
    console.error(`[FAIL] ${loc} — ${f.rule}`);
  }
  console.error(
    `\nFound ${findings.length} potential secret issue(s). Matched values were redacted.`,
  );
  process.exit(1);
}

console.log('[PASS] No secret patterns or tracked .env files detected.');
