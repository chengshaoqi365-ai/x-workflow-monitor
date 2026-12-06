import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const REPORT_DIR = join(homedir(), 'Library', 'Application Support', 'x-workflow-monitor', 'follow-report');
export const X_USERNAME = /^[a-z0-9_]{1,15}$/i;

async function readJson(dir, file) {
  try {
    return JSON.parse(await readFile(join(dir, file), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    if (error instanceof SyntaxError) throw new Error(`Invalid ${file}`);
    throw error;
  }
}

async function writeJson(dir, file, value) {
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const target = join(dir, file);
  const temporary = `${target}.${randomUUID()}.tmp`;
  await writeFile(temporary, JSON.stringify(value), { mode: 0o600, flag: 'wx' });
  try {
    await rename(temporary, target);
  } finally {
    await unlink(temporary).catch(() => {});
  }
}

export function validateFollowConfig(account, token) {
  const username = account.trim().replace(/^@/, '').toLowerCase();
  const bearer = token.trim();
  if (!X_USERNAME.test(username) || !/^[!-~]{1,4096}$/.test(bearer)) {
    throw new Error('Enter an X username and a valid Bearer Token');
  }
  return { username, bearer };
}

export async function saveFollowConfig(dir, account, token) {
  const config = validateFollowConfig(account, token);
  await writeJson(dir, 'config.json', config);
}

export function readFollowConfig(dir) {
  return readJson(dir, 'config.json');
}

export async function readFollowReport(dir = REPORT_DIR, config) {
  const account = (config === undefined ? await readFollowConfig(dir) : config)?.username ?? null;
  if (!account) return { account: null, attempt: null, snapshot: null };
  const stored = await readJson(dir, 'report.json');
  return stored?.account === account ? stored : { account, attempt: null, snapshot: null };
}

export function saveFollowReport(dir, report) {
  return writeJson(dir, 'report.json', report);
}
