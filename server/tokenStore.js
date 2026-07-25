import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '.data');
const TOKEN_FILE = join(DATA_DIR, 'tokens.json');

export function saveRefreshToken(refreshToken) {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(TOKEN_FILE, JSON.stringify({ refreshToken }, null, 2));
}

export function loadRefreshToken() {
  if (!existsSync(TOKEN_FILE)) return null;
  try {
    const data = JSON.parse(readFileSync(TOKEN_FILE, 'utf-8'));
    return data.refreshToken ?? null;
  } catch {
    return null;
  }
}

export function clearRefreshToken() {
  if (existsSync(TOKEN_FILE)) writeFileSync(TOKEN_FILE, JSON.stringify({}));
}
