import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFollowConfig, readFollowReport, REPORT_DIR, saveFollowConfig, saveFollowReport, validateFollowConfig, X_USERNAME } from '../follow-report.js';

const API = 'https://api.x.com';
const JOB_LABEL = 'local.x-workflow-monitor.follow-report';
const HTTP_ERRORS = { 401: 'auth', 402: 'billing', 403: 'auth', 404: 'account', 429: 'rateLimit' };

class XReadError extends Error {}

function isUser(data) {
  return typeof data?.id === 'string' && /^\d+$/.test(data.id)
    && typeof data.username === 'string' && X_USERNAME.test(data.username);
}

async function readX(url, bearer, fetch, deadline) {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${bearer}` },
    redirect: 'error',
    signal: AbortSignal.any([deadline, AbortSignal.timeout(20_000)]),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new XReadError(HTTP_ERRORS[response.status] || 'unavailable');
  }
  const payload = await response.json().catch(() => null);
  if (!payload || payload.errors?.length) throw new XReadError('invalidResponse');
  return payload;
}

async function readList(url, request) {
  const users = new Map();
  const tokens = new Set();
  url.searchParams.set('max_results', '1000');
  while (true) {
    const { data, meta } = await request(url);
    const page = data === undefined && meta?.result_count === 0 ? [] : data;
    if (!Array.isArray(page) || meta?.result_count !== page.length || !page.every(isUser)) {
      throw new XReadError('invalidResponse');
    }
    for (const { id, username, name } of page) {
      users.set(id, { id, username, name: typeof name === 'string' ? name : '' });
    }
    const next = meta.next_token;
    if (next === undefined) return [...users.values()];
    if (typeof next !== 'string' || !next || tokens.has(next)) throw new XReadError('invalidResponse');
    tokens.add(next);
    url.searchParams.set('pagination_token', next);
  }
}

export async function syncFollowReport({ dir = REPORT_DIR, fetch = globalThis.fetch } = {}) {
  const config = await readFollowConfig(dir);
  const previous = await readFollowReport(dir, config);
  if (!config) return previous;

  const deadline = AbortSignal.timeout(5 * 60_000);
  const request = (url) => readX(url, config.bearer, fetch, deadline);
  const attemptedAt = new Date().toISOString();
  let snapshot = previous.snapshot;
  let error = null;
  try {
    const { data: account } = await request(new URL(`/2/users/by/username/${encodeURIComponent(config.username)}`, API));
    if (!isUser(account) || account.username.toLowerCase() !== config.username) throw new XReadError('invalidResponse');
    const following = await readList(new URL(`/2/users/${account.id}/following`, API), request);
    const followers = await readList(new URL(`/2/users/${account.id}/followers`, API), request);
    snapshot = { account: account.username, asOf: new Date().toISOString(), following, followers };
  } catch (failure) {
    error = failure instanceof XReadError ? failure.message : 'unavailable';
  }
  const report = { account: config.username, attempt: { at: attemptedAt, error }, snapshot };
  await saveFollowReport(dir, report);
  return report;
}

const xmlText = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

async function installSchedule() {
  if (process.platform !== 'darwin') throw new Error('Weekly scheduling uses macOS launchd');
  const dir = join(homedir(), 'Library', 'LaunchAgents');
  const path = join(dir, `${JOB_LABEL}.plist`);
  const runner = fileURLToPath(import.meta.url);
  const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>${JOB_LABEL}</string>
  <key>ProgramArguments</key><array>
    <string>${xmlText(process.execPath)}</string>
    <string>${xmlText(runner)}</string>
    <string>sync</string>
  </array>
  <key>StartCalendarInterval</key><dict>
    <key>Weekday</key><integer>1</integer>
    <key>Hour</key><integer>9</integer>
    <key>Minute</key><integer>0</integer>
  </dict>
</dict></plist>
`;
  await mkdir(dir, { recursive: true });
  try {
    await writeFile(path, plist, { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    if (await readFile(path, 'utf8') !== plist) throw new Error(`Existing schedule differs: ${path}`);
  }
  const domain = `gui/${process.getuid()}`;
  try {
    execFileSync('/bin/launchctl', ['print', `${domain}/${JOB_LABEL}`], { stdio: 'ignore' });
  } catch {
    execFileSync('/bin/launchctl', ['bootstrap', domain, path], { stdio: 'inherit' });
  }
  console.log('Weekly schedule loaded: Monday 09:00 (Mac local time)');
}

export async function configureFollowReport({
  username, bearer, dir = REPORT_DIR, install = installSchedule, save = saveFollowConfig,
}) {
  validateFollowConfig(username, bearer);
  await install();
  await save(dir, username, bearer);
}

if (import.meta.main) {
  try {
    const [command, username] = process.argv.slice(2);
    if (command === 'configure' && username) {
      const bearer = process.stdin.isTTY
        ? execFileSync('/bin/bash', ['-c', 'read -rsp "X Bearer Token: " token && printf "\\n" >&2 && printf "%s" "$token"'], {
          encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'],
        })
        : readFileSync(process.stdin.fd, 'utf8');
      await configureFollowReport({ username, bearer });
      console.log('X account configured. The weekly job will use it at the next scheduled time.');
    } else if (command === 'install') {
      await installSchedule();
    } else if (command === 'sync') {
      const report = await syncFollowReport();
      if (!report.account) console.log('Waiting for X account configuration.');
      else if (report.attempt.error) throw new Error(report.attempt.error);
      else console.log(`Updated @${report.snapshot.account}: ${report.snapshot.following.length} following, ${report.snapshot.followers.length} followers.`);
    } else {
      throw new Error('Use install, sync, or configure <username>');
    }
  } catch (error) {
    console.error(`X follow report: ${error.message}`);
    process.exitCode = 1;
  }
}
