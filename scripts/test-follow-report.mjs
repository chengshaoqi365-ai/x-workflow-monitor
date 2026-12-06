import assert from 'node:assert/strict';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { readFollowReport, saveFollowConfig } from '../follow-report.js';
import { syncFollowReport } from './follow-report.mjs';

async function setup(t) {
  const dir = await mkdtemp(join(tmpdir(), 'x-follow-report-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

test('waits for configuration without contacting X', async (t) => {
  const dir = await setup(t);
  const fetch = t.mock.fn();
  assert.deepEqual(await syncFollowReport({ dir, fetch }), { account: null, attempt: null, snapshot: null });
  assert.equal(fetch.mock.callCount(), 0);
});

test('collects all pages, deduplicates by X ID, and reports an empty list as zero', async (t) => {
  const dir = await setup(t);
  await saveFollowConfig(dir, '@MyAccount', 'test-token');
  assert.equal((await stat(join(dir, 'config.json'))).mode & 0o777, 0o600);
  const fetch = async (url, options) => {
    assert.equal(url.origin, 'https://api.x.com');
    assert.equal(options.headers.Authorization, 'Bearer test-token');
    assert.equal(options.redirect, 'error');
    const user = { id: '123', username: 'MyAccount' };
    if (url.pathname === '/2/users/by/username/myaccount') return Response.json({ data: user });
    if (url.pathname === '/2/users/123/followers') return Response.json({ meta: { result_count: 0 } });
    assert.equal(url.pathname, '/2/users/123/following');
    assert.equal(url.searchParams.get('max_results'), '1000');
    const first = { id: '17', name: 'First User', username: 'first' };
    if (url.searchParams.has('pagination_token')) {
      assert.equal(url.searchParams.get('pagination_token'), 'next+page');
      return Response.json({ data: [first, { id: '19', name: 'Second User', username: 'second' }], meta: { result_count: 2 } });
    }
    return Response.json({ data: [first], meta: { result_count: 1, next_token: 'next+page' } });
  };
  const report = await syncFollowReport({ dir, fetch });
  assert.deepEqual(await readFollowReport(dir), report);
  assert.deepEqual(report.snapshot.followers, []);
  assert.deepEqual(report.snapshot.following.map(({ username }) => username), ['first', 'second']);
  assert.equal(report.snapshot.account, 'MyAccount');
  assert.ok(Number.isFinite(Date.parse(report.snapshot.asOf)));
  assert.doesNotMatch(JSON.stringify(report), /test-token/);
});

test('keeps the last complete snapshot on a later failure and hides it after an account change', async (t) => {
  const dir = await setup(t);
  await saveFollowConfig(dir, 'myaccount', 'test-token');
  const successful = await syncFollowReport({ dir, fetch: async (url) => url.pathname.includes('/by/username/')
    ? Response.json({ data: { id: '123', username: 'myaccount' } })
    : Response.json({ meta: { result_count: 0 } }) });
  const failed = await syncFollowReport({ dir, fetch: async () => new Response('private diagnostic', { status: 429 }) });
  assert.deepEqual(failed.snapshot, successful.snapshot);
  assert.equal(failed.attempt.error, 'rateLimit');
  assert.deepEqual(await readFollowReport(dir), failed);
  assert.doesNotMatch(JSON.stringify(failed), /private diagnostic|test-token/);
  await saveFollowConfig(dir, 'another', 'test-token');
  assert.deepEqual(await readFollowReport(dir), { account: 'another', attempt: null, snapshot: null });
});

test('invalid weekly-report credentials are rejected before installing a schedule', async () => {
  const { configureFollowReport } = await import('./follow-report.mjs');
  assert.equal(typeof configureFollowReport, 'function');
  let installs = 0;
  let saves = 0;
  await assert.rejects(() => configureFollowReport({
    username: 'not a username', bearer: 'test-token', dir: '/unused',
    install: async () => { installs += 1; }, save: async () => { saves += 1; },
  }), /Enter an X username/);
  assert.equal(installs, 0);
  assert.equal(saves, 0);
});

test('rejects partial X responses and repeated pagination tokens', async (t) => {
  const dir = await setup(t);
  await saveFollowConfig(dir, 'myaccount', 'test-token');
  for (const page of [
    { data: [], meta: { result_count: 0 }, errors: [{ title: 'Partial error' }] },
    { meta: { result_count: 0, next_token: 'repeated' } },
  ]) {
    const result = await syncFollowReport({ dir, fetch: async (url) => url.pathname.includes('/by/username/')
      ? Response.json({ data: { id: '123', username: 'myaccount' } })
      : Response.json(page) });
    assert.equal(result.snapshot, null);
    assert.equal(result.attempt.error, 'invalidResponse');
  }
});
