import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const exampleMode = args.includes('--example');
const prodMode = args.includes('--production');
const targetFile = exampleMode ? '.env.example' : '.env';
const envPath = path.join(rootDir, targetFile);

const REQUIRED_KEYS = [
  'NODE_ENV',
  'WEB_PORT',
  'NEXT_PUBLIC_APP_URL',
  'NEXT_PUBLIC_API_BASE_URL',
  'NEXT_PUBLIC_KEYCLOAK_URL',
  'NEXT_PUBLIC_KEYCLOAK_REALM',
  'NEXT_PUBLIC_KEYCLOAK_CLIENT_ID',
  'COOKIE_SECURE',
  'COOKIE_SAME_SITE',
  'API_PORT',
  'API_PREFIX',
  'CORS_ORIGIN',
  'SWAGGER_ENABLED',
  'REQUEST_BODY_LIMIT_KB',
  'RATE_LIMIT_TTL_SECONDS',
  'RATE_LIMIT_MAX_REQUESTS',
  'POSTGRES_HOST',
  'POSTGRES_PORT',
  'POSTGRES_DB',
  'POSTGRES_USER',
  'POSTGRES_PASSWORD',
  'DATABASE_URL',
  'KEYCLOAK_PORT',
  'KEYCLOAK_ADMIN',
  'KEYCLOAK_ADMIN_PASSWORD',
  'KEYCLOAK_URL',
  'KEYCLOAK_REALM',
  'KEYCLOAK_ISSUER_URL',
  'KEYCLOAK_JWKS_URI',
  'KEYCLOAK_AUDIENCE',
  'KEYCLOAK_API_CLIENT_ID',
  'KEYCLOAK_API_CLIENT_SECRET',
];

const SECRET_KEYS = new Set([
  'POSTGRES_PASSWORD',
  'DATABASE_URL',
  'KEYCLOAK_ADMIN_PASSWORD',
  'KEYCLOAK_API_CLIENT_SECRET',
]);

const FORBIDDEN_PUBLIC_FRAGMENTS = ['SECRET', 'PASSWORD', 'TOKEN', 'PRIVATE', 'KEY_'];

function parseEnv(content) {
  const vars = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    vars[key] = value;
  }
  return vars;
}

function isValidUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function isPositiveInt(value) {
  return /^[1-9]\d*$/.test(value);
}

console.log(`Environment Validation (${targetFile}${prodMode ? ', production strict' : ''})`);
console.log('='.repeat(60));

if (!existsSync(envPath)) {
  console.error(`[FAIL] File not found: ${targetFile}`);
  console.error('Copy .env.example to .env and replace all CHANGE_ME_* values.');
  process.exit(1);
}

const vars = parseEnv(readFileSync(envPath, 'utf8'));
const errors = [];
const warnings = [];
const isProduction = prodMode || vars.NODE_ENV === 'production';

// 1. Required keys present & non-empty
for (const key of REQUIRED_KEYS) {
  if (!(key in vars) || vars[key] === '') {
    errors.push(`Missing or empty required variable: ${key}`);
  }
}

// 2. Reject secrets inside NEXT_PUBLIC_* variable names
for (const key of Object.keys(vars)) {
  if (key.startsWith('NEXT_PUBLIC_')) {
    const upper = key.toUpperCase();
    for (const fragment of FORBIDDEN_PUBLIC_FRAGMENTS) {
      if (upper.includes(fragment)) {
        errors.push(`Forbidden secret-like variable exposed to browser bundle: ${key}`);
      }
    }
  }
}

// 3. Reject placeholder values outside --example mode
if (!exampleMode) {
  for (const [key, value] of Object.entries(vars)) {
    if (value.includes('CHANGE_ME_')) {
      errors.push(`Placeholder value still set for ${key} (replace locally, never commit)`);
    }
  }
}

// 4. Validate URLs & ports & numeric ranges
for (const key of [
  'NEXT_PUBLIC_APP_URL',
  'NEXT_PUBLIC_API_BASE_URL',
  'NEXT_PUBLIC_KEYCLOAK_URL',
  'KEYCLOAK_URL',
  'KEYCLOAK_ISSUER_URL',
  'KEYCLOAK_JWKS_URI',
]) {
  if (vars[key] && !isValidUrl(vars[key])) {
    errors.push(`Invalid HTTP(S) URL format for ${key}`);
  }
}

if (vars.DATABASE_URL && !/^postgres(ql)?:\/\//.test(vars.DATABASE_URL)) {
  errors.push('DATABASE_URL must start with postgresql:// or postgres://');
}

for (const portKey of ['WEB_PORT', 'API_PORT', 'POSTGRES_PORT', 'KEYCLOAK_PORT']) {
  if (vars[portKey]) {
    const port = Number(vars[portKey]);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      errors.push(`Invalid TCP port for ${portKey}`);
    }
  }
}

for (const numKey of [
  'REQUEST_BODY_LIMIT_KB',
  'RATE_LIMIT_TTL_SECONDS',
  'RATE_LIMIT_MAX_REQUESTS',
]) {
  if (vars[numKey] && !isPositiveInt(vars[numKey])) {
    errors.push(`${numKey} must be a positive integer`);
  }
}

if (
  vars.COOKIE_SAME_SITE &&
  !['lax', 'strict', 'none'].includes(vars.COOKIE_SAME_SITE.toLowerCase())
) {
  errors.push('COOKIE_SAME_SITE must be one of: lax, strict, none');
}

if (vars.CORS_ORIGIN) {
  const origins = vars.CORS_ORIGIN.split(',').map((o) => o.trim());
  for (const origin of origins) {
    if (origin === '*') {
      if (isProduction) {
        errors.push('CORS_ORIGIN must not contain wildcard "*" in production');
      } else {
        warnings.push('CORS_ORIGIN contains wildcard "*"; prefer explicit origins');
      }
    } else if (!isValidUrl(origin)) {
      errors.push('CORS_ORIGIN must contain valid comma-separated HTTP(S) origin URLs');
    }
  }
}

// 5. Enforce --example stays strictly safe (no accidental real secrets committed)
if (exampleMode) {
  for (const secretKey of SECRET_KEYS) {
    if (vars[secretKey] && !vars[secretKey].includes('CHANGE_ME_')) {
      errors.push(`.env.example must keep a CHANGE_ME_ placeholder for ${secretKey}`);
    }
  }
}

// 6. Strict production-only checks (values are NEVER logged)
if (isProduction && !exampleMode) {
  if (vars.COOKIE_SECURE !== 'true') {
    errors.push('COOKIE_SECURE must be "true" in production');
  }
  if (vars.SWAGGER_ENABLED === 'true') {
    warnings.push('SWAGGER_ENABLED is "true" in production; disable or gate behind auth/VPN');
  }
  for (const httpsKey of [
    'NEXT_PUBLIC_APP_URL',
    'NEXT_PUBLIC_API_BASE_URL',
    'NEXT_PUBLIC_KEYCLOAK_URL',
    'KEYCLOAK_URL',
    'KEYCLOAK_ISSUER_URL',
    'KEYCLOAK_JWKS_URI',
  ]) {
    if (vars[httpsKey] && !vars[httpsKey].startsWith('https://')) {
      errors.push(`${httpsKey} must use https:// in production`);
    }
  }
  for (const secretKey of [
    'POSTGRES_PASSWORD',
    'KEYCLOAK_ADMIN_PASSWORD',
    'KEYCLOAK_API_CLIENT_SECRET',
  ]) {
    if (vars[secretKey] && vars[secretKey].length < 16) {
      errors.push(`${secretKey} must be at least 16 characters in production`);
    }
  }
}

// Output summary (never prints variable values!)
for (const w of warnings) {
  console.warn(`[WARN] ${w}`);
}
if (errors.length > 0) {
  for (const e of errors) {
    console.error(`[FAIL] ${e}`);
  }
  console.error(`\nValidation failed with ${errors.length} error(s).`);
  process.exit(1);
}

console.log(
  `[PASS] All ${REQUIRED_KEYS.length} required variables validated with zero secret values logged.`,
);
