import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
const factoryReturn = "    return {\n      inject: ['slots', 'locale', 'layout'],";
assert.ok(source.includes(factoryReturn));

// Expose the data logic from the shipped Client factory without mounting React.
const testSource = source.replace(factoryReturn,
  `    expose({ buildViewModel, describeStopReason, describeControlError, describeErrorCode, describeLogLine, useStatusFeed, useControlStatus, useOptionalEndpoint, rowsFromActions, buildRunRequest, ProgressPanel, RunInfoCard, StatusPill, PendingCard, ActionMark, formatAge: typeof formatAge === 'function' ? formatAge : null, validateSettings: typeof validateSettings === 'function' ? validateSettings : null, zh, en });\n${factoryReturn}`);

function loadPanel(fetch, hook = 'useStatusFeed', { crypto = webcrypto, code = testSource, args = [] } = {}) {
  let logic;
  let state;
  let registeredFactory;
  const react = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useState: (initial) => {
      state = initial;
      return [state, (next) => { state = typeof next === 'function' ? next(state) : next; }];
    },
    useRef: (current) => ({ current }),
    useCallback: (callback) => callback,
    useEffect: () => {},
  };
  runInNewContext(code, {
    window: { __ModuleLoader__: { load: ({ factory }) => { registeredFactory = factory; factory(() => react); } } },
    expose: (value) => { logic = value; },
    fetch,
    AbortSignal,
    URL,
    TextEncoder,
    crypto,
  }, { filename: 'client.js' });
  return { ...logic, ...(fetch ? logic[hook](...args) : {}), state: () => state, registeredFactory };
}

const v2Status = 'http://127.0.0.1:8787/status/v2';
const legacyStatus = 'http://127.0.0.1:8787/status';

test('a successful v2 response releases the guard for the next poll', async () => {
  let checked = 7;
  const panel = loadPanel(async (url) => {
    assert.equal(url, v2Status);
    return Response.json({ ok: true, run: { checked } });
  });
  assert.equal(await panel.refresh(), true);
  assert.equal(panel.state().data.run.checked, 7);
  checked = 8;
  assert.equal(await panel.refresh(true), true);
  assert.equal(panel.state().data.run.checked, 8);
});

test('polls through legacy fallback, v2 recovery and subsequent v2 updates', async () => {
  let checked = null;
  const panel = loadPanel(async (url) => {
    if (url === v2Status) {
      return checked == null ? new Response(null, { status: 404 }) : Response.json({ ok: true, run: { checked } });
    }
    assert.equal(url, legacyStatus);
    return Response.json({ ok: true, workflow: { connect: { checked: 5 } } });
  });
  assert.equal(await panel.refresh(), true);
  assert.equal(panel.state().mode, 'legacy');
  checked = 6;
  assert.equal(await panel.refresh(true), true);
  assert.equal(panel.state().mode, 'v2');
  checked = 7;
  assert.equal(await panel.refresh(true), true);
  assert.equal(panel.state().data.run.checked, 7);
});

test('an older refresh cannot release the guard or overwrite the newer refresh', async () => {
  const older = Promise.withResolvers();
  const newer = Promise.withResolvers();
  const results = [older.promise, newer.promise, Response.json({ ok: true, run: { checked: 3 } })];
  const panel = loadPanel(async () => results.shift());
  const first = panel.refresh();
  const second = panel.refresh();
  older.resolve(Response.json({ ok: true, run: { checked: 1 } }));
  await first;
  assert.equal(panel.state().data, null);
  assert.equal(await panel.refresh(true), undefined);
  newer.resolve(Response.json({ ok: true, run: { checked: 2 } }));
  await second;
  assert.equal(panel.state().data.run.checked, 2);
  assert.equal(await panel.refresh(true), true);
  assert.equal(panel.state().data.run.checked, 3);
});

test('a pending control poll cannot overwrite the newer stop response', async () => {
  const older = Promise.withResolvers();
  const stopped = { run_id: 'r1', running: false, stop_reason: 'manual_stop' };
  const responses = [older.promise, Response.json({ ok: true, control: stopped })];
  const panel = loadPanel(() => responses.shift(), 'useControlStatus');

  const pendingPoll = panel.refresh(true);
  panel.adopt(stopped);
  older.resolve(Response.json({ ok: true, control: { run_id: 'r1', running: true } }));
  await pendingPoll;

  assert.deepEqual(panel.state().control, stopped);
  assert.deepEqual(await panel.refresh(true), stopped);
});

function viewModel(panel, mode, data, extra = {}) {
  return panel.buildViewModel({ statusFeed: { mode, data }, controlConnected: true, now: 0, ...extra });
}

test('run and dry-run requests identify the executing factory by its reproducible SHA-256', async () => {
  const settings = { rounds: 5, maxNewFollows: 25 };
  const panel = loadPanel();
  const expected = createHash('sha256').update(panel.registeredFactory.toString()).digest('hex');
  for (const dryRun of [false, true]) {
    const request = await panel.buildRunRequest(settings, dryRun);
    assert.equal(request.panel_revision, expected);
    assert.equal(request.rounds, 5);
    assert.equal(request.max_checks, 30);
    assert.equal(request.max_new_follows, 25);
    assert.equal(request.dry_run, dryRun);
  }
  const rebatched = loadPanel(undefined, undefined, { code: '/* different DSH batch */\n' + testSource });
  assert.equal((await rebatched.buildRunRequest(settings, false)).panel_revision, expected);
  const newerPanel = loadPanel(undefined, undefined, { code: testSource.replace('const PER_ROUND = 30;', 'const PER_ROUND = 29;') });
  assert.notEqual((await newerPanel.buildRunRequest(settings, false)).panel_revision, expected);
});

test('run requests omit the optional revision when SHA-256 is unavailable', async () => {
  for (const crypto of [null, { subtle: { digest: async () => { throw new Error('unsupported'); } } }]) {
    const panel = loadPanel(undefined, undefined, { crypto });
    const request = await panel.buildRunRequest({ rounds: 1, maxNewFollows: null }, false);
    assert.equal(Object.hasOwn(request, 'panel_revision'), false);
    assert.equal(request.rounds, 1);
  }
});

test('run details use revisions from the same run and preserve missing historical metadata', () => {
  const panel = loadPanel();
  const run = { run_id: 'r1', status: 'failed', backend_revision: 'ab'.repeat(32), panel_revision: 'cd'.repeat(32) };
  const vm = viewModel(panel, 'v2', { run }, { controlConnected: false, control: { run_id: 'previous', backend_revision: '000000000000' } });
  assert.equal(vm.backendRevision, run.backend_revision);
  assert.equal(vm.panelRevision, run.panel_revision);

  const runFromControl = viewModel(panel, 'v2', { run }, {
    control: { run_id: 'r2', running: false, backend_revision: 'fedcba987654', panel_revision: '' },
  });
  assert.equal(runFromControl.backendRevision, 'fedcba987654');
  assert.equal(runFromControl.panelRevision, '');

  const infoRows = (model) => Object.fromEntries(panel.RunInfoCard({ vm: model, t: (key) => panel.zh[key] ?? key })
    .children[1].children.filter(Boolean).map(({ props }) => [props.label, props.value]));
  const recorded = infoRows(vm);
  assert.equal(recorded['运行 ID'], 'r1');
  assert.equal(recorded['本次后端修订'], run.backend_revision);
  assert.equal(recorded['发起运行的面板修订'], run.panel_revision);
  assert.equal(infoRows(runFromControl)['发起运行的面板修订'], '未记录');
});

test('keeps resumed round and task progress distinct, including zero checked', () => {
  const panel = loadPanel();
  const vm = viewModel(panel, 'v2', { run: {
    checked: 13, max_checks: 30, total_checked: 0, total_planned: 77, round_index: 1, rounds_planned: 3,
  } }, { control: { log_tail: '[14/30] @next: still in progress' } });
  assert.equal(vm.roundProgress, '13/30');
  assert.equal(vm.totalProgress, '0/77');
  assert.equal(vm.roundIndex, 1);
});

test('old v2 reports targets with action records in both the first and later rounds', () => {
  const panel = loadPanel();
  for (const [roundIndex, checked] of [[1, 8], [2, 41]]) {
    const vm = viewModel(panel, 'v2', { run: { checked, max_checks: 30, round_index: roundIndex } });
    assert.equal(vm.roundProgress, String(checked));
    assert.equal(vm.roundLabel, 'progress.recordedTargets');
    assert.equal(vm.roundMax, null);
    assert.equal(vm.totalProgress, null);
  }
});

test('legacy check counts above the available round limit are displayed without a ratio', () => {
  const vm = viewModel(loadPanel(), 'legacy', { workflow: { connect: { checked: 41, round_index: 2 } } }, {
    control: { max_checks: 30 },
  });
  assert.equal(vm.roundProgress, '41');
  assert.equal(vm.roundMax, null);
});

test('legacy status preserves the saved round count and omits an unknown task total', () => {
  const vm = viewModel(loadPanel(), 'legacy', { workflow: { connect: { checked: 4, round_index: 2 } } }, {
    control: { max_checks: 30, log_tail: '[5/30] @next: still in progress' },
  });
  assert.equal(vm.roundProgress, '4/30');
  assert.equal(vm.roundIndex, 2);
  assert.equal(vm.totalProgress, null);
});

test('missing status counts leave progress unmeasured', () => {
  const vm = viewModel(loadPanel(), 'legacy', null, { control: { max_checks: 30 } });
  assert.equal(vm.roundProgress, '—');
  assert.equal(vm.roundMax, null);
  assert.equal(vm.totalProgress, null);
});

test('history shows its API task totals with a checked-only fallback for older rows', () => {
  const vm = viewModel(loadPanel(), 'v2', { run: {} }, { runsData: { items: [
    { run_id: 'new', checked: 14, total_checked: 44, total_planned: 77 },
    { run_id: 'zero', checked: 14, total_checked: 0, total_planned: 77 },
    { run_id: 'older', checked: 52 },
    { run_id: 'dry', mode: 'dry_run', checked: 22 },
  ] } });
  assert.equal(vm.runs.map(({ checkedProgress }) => checkedProgress).join(', '), '44/77, 0/77, 52');
});

test('legacy logs supply details only when they match a generic API failure code', () => {
  const panel = loadPanel();
  const t = (key, values) => (panel.zh[key] ?? key).replace('{detail}', values?.detail ?? '');
  const log = { action: 'reply', errorCode: 'no_reply_button', raw: 'STOP' };
  assert.equal(panel.describeStopReason(t, 'reply_failed', log), '回复失败：未找到回复入口（no_reply_button）');
  assert.equal(panel.describeStopReason(t, 'follow_failed', log), '关注失败：—');
  assert.equal(panel.describeStopReason(t, '', log), '回复失败：未找到回复入口（no_reply_button）');
  assert.equal(panel.describeStopReason(t, 'unknown_api_reason', log), 'unknown_api_reason');
});

test('known structured stop reasons display localized text ahead of old log hints', () => {
  const panel = loadPanel();
  const reasons = {
    manual_stop: '已手动停止', unexpected_page: '已离开搜索结果页', reply_context_unknown: '回复对象未确认',
    submit_unknown: '回复发送结果未确认', follow_unconfirmed: '关注结果未确认', dialog_open: '编辑框或对话框仍打开',
    search_results_not_ready: '搜索结果未加载',
  };
  for (const [code, label] of Object.entries(reasons)) {
    const oldLog = { action: 'reply', errorCode: 'still_open', raw: 'STOP' };
    assert.equal(panel.describeStopReason((key) => panel.zh[key] ?? key, code, oldLog), label);
    assert.notEqual(panel.describeStopReason((key) => panel.en[key] ?? key, code, null), code);
  }
});

test('uses the connected controller terminal state while v2 still reports the run as active', () => {
  const run = { run_id: 'r1', status: 'running', stage: 'running', checked: 14, max_checks: 30, total_checked: 44, total_planned: 90, eta_seconds: 60 };
  const endedAt = '2026-11-28T12:00:00+08:00';
  const control = { run_id: 'r1', running: false, stop_reason: 'manual_stop', exit_code: -15, ended_at: endedAt };
  const vm = viewModel(loadPanel(), 'v2', { run }, { control });
  assert.equal(vm.status, 'stopped');
  assert.equal(vm.running, false);
  assert.equal(vm.stopReasonRaw, 'manual_stop');
  assert.equal(vm.endedAt, endedAt);
  assert.equal(vm.eta, null);
  assert.equal(vm.roundProgress, '14/30');
  assert.equal(vm.totalProgress, '44/90');
  assert.equal(vm.stage, '');
});

test('a controller disconnect preserves a known terminal state while the same v2 run is stale', () => {
  const run = { run_id: 'r1', status: 'running', stage: 'running', eta_seconds: 30 };
  const control = { run_id: 'r1', running: false, stop_reason: 'dialog_open' };
  const panel = loadPanel();
  const vm = viewModel(panel, 'v2', { run }, { controlConnected: false, control });
  assert.equal(vm.status, 'disconnected');
  assert.equal(vm.running, false);
  assert.equal(vm.stage, '');
  assert.equal(vm.stopReasonRaw, 'dialog_open');
  assert.equal(vm.eta, null);

  const another = viewModel(panel, 'v2', { run: { ...run, run_id: 'r2' } }, { controlConnected: false, control });
  assert.equal(another.running, true);
  assert.equal(another.stage, 'running');
});

test('shows the fifth run as failed with its saved round and task counts despite a stale stage', () => {
  const panel = loadPanel();
  const run = { run_id: 'fifth', status: 'failed', stage: 'running', stop_reason: 'dialog_open',
    checked: 18, max_checks: 30, total_checked: 0, total_planned: 132, current_target: 'target' };
  for (const control of [undefined, { run_id: 'fifth', running: false, stop_reason: 'dialog_open' }]) {
    const vm = viewModel(panel, 'v2', { run }, { control });
    assert.equal(vm.status, 'failed');
    assert.equal(vm.running, false);
    assert.equal(vm.stage, '');
    assert.equal(vm.roundProgress, '18/30');
    assert.equal(vm.totalProgress, '0/132');
    const t = (key, values = {}) => (panel.zh[key] ?? key).replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
    assert.equal(panel.describeStopReason(t, vm.stopReasonRaw, vm.log.stop), '编辑框或对话框仍打开');
    const progress = JSON.stringify(panel.ProgressPanel({ vm, t }));
    assert.match(progress, /本轮检查 18\/30/);
    assert.match(progress, /本次累计 0\/132/);
    assert.match(progress, /最后目标 @target/);
    assert.doesNotMatch(progress, /执行中|当前 @target/);
  }
});

test('uses a concrete backend result for the stage of a running task', () => {
  const panel = loadPanel();
  for (const [last_result, expected] of [['round_start', 'search'], ['reply:ok', 'reply'], ['micro_break', 'cooldown']]) {
    const run = { run_id: 'r1', status: 'running', stage: 'running', last_result };
    assert.equal(viewModel(panel, 'v2', { run }).stage, expected);
    assert.equal(viewModel(panel, 'legacy', { workflow: { connect: { run_id: 'r1', last_result } } }, {
      control: { run_id: 'r1', running: true },
    }).stage, expected);
  }
  assert.equal(viewModel(panel, 'v2', { run: { status: 'running', stage: 'hover', last_result: 'unknown' } }).stage, 'hover');
});

test('does not reuse the previous v2 run progress or outcome for a new controlled run', () => {
  const run = { run_id: 'old', status: 'failed', checked: 14, max_checks: 30, total_checked: 44, total_planned: 90, stop_reason: 'failed' };
  const control = { run_id: 'new', running: true, rounds: 1, max_checks: 30 };
  const vm = viewModel(loadPanel(), 'v2', { run }, { control });
  assert.equal(vm.runId, 'new');
  assert.equal(vm.status, 'running');
  assert.equal(vm.stopReasonRaw, '');
  assert.equal(vm.roundProgress, '—');
  assert.equal(vm.totalProgress, null);
});

test('uses v2 run details during a control disconnect rather than a retained control snapshot', () => {
  const run = { run_id: 'new', status: 'stopped', stop_reason: 'external_exit' };
  const control = { run_id: 'old', running: false, stop_reason: 'failed', exit_code: 1 };
  const vm = viewModel(loadPanel(), 'v2', { run }, { controlConnected: false, control });
  assert.equal(vm.runId, 'new');
  assert.equal(vm.stopReasonRaw, 'external_exit');
  assert.equal(vm.exitCode, null);
});

test('maps structured stop reasons in compatibility mode even without a meaningful exit code', () => {
  const panel = loadPanel();
  for (const [stop_reason, exit_code, expected] of [
    ['external_exit', null, 'stopped'], ['launch_failed', null, 'failed'],
    ['max_new_follows', 0, 'stopped'], ['search_exhausted', 1, 'stopped'],
  ]) {
    const control = { run_id: 'r1', running: false, stop_reason, exit_code };
    const vm = viewModel(panel, 'legacy', {}, { control });
    assert.equal(vm.status, expected, stop_reason);
    assert.equal(vm.stopReasonRaw, stop_reason);
    assert.notEqual(panel.describeStopReason((key) => panel.zh[key] ?? key, stop_reason, null), stop_reason);
  }
});

test('withholds the terminal stop reason while the controller waits for exit', () => {
  const control = { run_id: 'r1', running: true, stop_reason: 'manual_stop' };
  const run = { run_id: 'r1', status: 'running', stop_reason: 'manual_stop' };
  const vm = viewModel(loadPanel(), 'v2', { run }, { control });
  assert.equal(vm.status, 'running');
  assert.equal(vm.stopReasonRaw, '');
});

test('shows unrecorded dry-run progress instead of the status API zero placeholders', () => {
  const panel = loadPanel();
  const run = { run_id: 'dry', status: 'completed', mode: 'dry_run', checked: 0, max_checks: 30, total_checked: 0, total_planned: 30 };
  const control = { run_id: 'dry', running: false, dry_run: true, exit_code: 0, max_checks: 30 };
  for (const [mode, data] of [['v2', { run }], ['legacy', { workflow: { connect: { checked: 18 } } }]]) {
    const vm = viewModel(panel, mode, data, { control });
    assert.equal(vm.roundLabel, 'progress.dryUnavailable');
    assert.equal(vm.roundMax, null);
    assert.equal(vm.totalProgress, null);
  }
});

test('target rows retain only the latest round returned for the current run', () => {
  const panel = loadPanel();
  const rows = panel.rowsFromActions([
    { id: 1, target: 'old_round', action: 'follow', status: 'ok', round_no: 45, run_id: 'r1' },
    { id: 2, target: 'current_round', action: 'follow', status: 'ok', round_no: 46, run_id: 'r1' },
  ], 46);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].handle, 'current_round');
});

test('a paginated optional endpoint collects every page in order', async () => {
  const requested = [];
  const panel = loadPanel(async (url) => {
    requested.push(url);
    if (url.includes('before_id=21')) {
      return Response.json({ ok: true, items: [{ id: 20 }], next_before_id: null });
    }
    return Response.json({ ok: true, items: [{ id: 22 }, { id: 21 }], next_before_id: 21 });
  }, 'useOptionalEndpoint', {
    args: ['http://127.0.0.1:8787/actions?limit=2', 30000, true, { parameter: 'before_id', field: 'next_before_id' }],
  });
  assert.equal(await panel.refresh(), true);
  assert.deepEqual(Array.from(panel.state().data.items, ({ id }) => id), [22, 21, 20]);
  assert.equal(requested.length, 2);
});

test('an older optional-endpoint response cannot overwrite newer data', async () => {
  const older = Promise.withResolvers();
  const newer = Promise.withResolvers();
  const responses = [older.promise, newer.promise, Response.json({ ok: true, items: [{ id: 3 }] })];
  const panel = loadPanel(() => responses.shift(), 'useOptionalEndpoint', {
    args: ['http://127.0.0.1:8787/runs?limit=10', 30000, true],
  });
  const first = panel.refresh();
  const second = panel.refresh();
  older.resolve(Response.json({ ok: true, items: [{ id: 1 }] }));
  await first;
  assert.equal(panel.state().data, null);
  newer.resolve(Response.json({ ok: true, items: [{ id: 2 }] }));
  await second;
  assert.equal(panel.state().data.items[0].id, 2);
  assert.equal(await panel.refresh(true), true);
  assert.equal(panel.state().data.items[0].id, 3);
});

test('later successful actions clear stale errors and failed replies clear old draft text', () => {
  const panel = loadPanel();
  const rows = panel.rowsFromActions([
    { id: 1, target: 'same', action: 'reply', status: 'failed', error_code: 'no_editor', ts: '2026-12-05T01:00:00Z' },
    { id: 2, target: 'same', action: 'reply', status: 'ok', reply_text: 'hello', ts: '2026-12-05T01:01:00Z' },
  ]);
  assert.equal(rows[0].result, 'ok');
  assert.equal(rows[0].detail, '');
  assert.equal(rows[0].replyText, 'hello');

  const failedAgain = panel.rowsFromActions([
    { id: 1, target: 'same', action: 'reply', status: 'ok', reply_text: 'hello' },
    { id: 2, target: 'same', action: 'reply', status: 'failed', error_code: 'no_editor' },
  ]);
  assert.equal(failedAgain[0].replyText, '');
  assert.equal(failedAgain[0].detail, 'no_editor');
});

test('reply audit preserves each successful action instead of merging by account', () => {
  const panel = loadPanel();
  const vm = viewModel(panel, 'v2', { run: { run_id: 'r1', status: 'completed' } }, {
    actionsData: { items: [
      { id: 1, run_id: 'r1', target: 'same', action: 'reply', status: 'ok', reply_text: 'first', ts: '2026-12-05T01:00:00Z' },
      { id: 2, run_id: 'r1', target: 'same', action: 'reply', status: 'ok', reply_text: 'second', ts: '2026-12-05T01:01:00Z' },
    ] },
  });
  assert.equal(vm.replyAudit.length, 2);
  assert.equal(vm.replyAudit.map((item) => item.text).join(','), 'second,first');
});

test('known internal errors are translated in details and the last event', () => {
  const panel = loadPanel();
  const t = (key) => panel.zh[key] ?? key;
  assert.equal(panel.describeErrorCode(t, 'reply_context_unknown'), '回复对象未确认');
  assert.equal(panel.describeErrorCode(t, 'no_editor'), '未找到回复编辑框');
  assert.equal(panel.describeLogLine(t, '回复失败：reply_context_unknown'), '回复失败：回复对象未确认');
});

test('skipped and unknown action states remain visually distinct', () => {
  const panel = loadPanel();
  const t = (key) => panel.zh[key] ?? key;
  assert.equal(panel.ActionMark({ status: 'skipped', t }).children[0], '跳过');
  assert.equal(panel.ActionMark({ status: 'unknown', t }).children[0], '—');
});

test('data age uses readable units rather than a raw five-digit second count', () => {
  const panel = loadPanel();
  assert.equal(panel.formatAge(34426, (key, values = {}) => (panel.zh[key] ?? key).replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '')), '9小时33分钟');
});

test('a completed run with failed actions is visibly a warning, not a green success', () => {
  const panel = loadPanel();
  const pill = JSON.stringify(panel.StatusPill({ status: 'completed', failures: 13, t: (key, values = {}) => (panel.zh[key] ?? key).replace('{count}', values.count) }));
  assert.match(pill, /已完成，有 13 项失败/);
  assert.match(pill, /xwm-pill-stopped/);

  const vm = viewModel(panel, 'v2', { run: { status: 'completed', stop_reason: 'completed', checked: 30, max_checks: 30, total_checked: 30, total_planned: 30 } });
  vm.counts.failed = 13;
  const progress = JSON.stringify(panel.ProgressPanel({ vm, t: (key) => panel.zh[key] ?? key }));
  assert.match(progress, /is-stopped/);
  assert.doesNotMatch(progress, /is-done/);
});

test('pending groups use the full summary while identifying the loaded page', () => {
  const panel = loadPanel();
  const items = Array.from({ length: 99 }, (_, index) => ({ handle: `failed_${index}`, state: 'failed' }));
  items.push({ handle: 'never_one', state: 'never_attempted' });
  const vm = {
    pendingItems: items,
    pendingSummary: { count: 246, failed: 242, never_attempted: 4 },
    pendingAvailable: true,
  };
  const rendered = JSON.stringify(panel.PendingCard({ vm, t: (key, values = {}) => (panel.zh[key] ?? key).replace(/\{(\w+)\}/g, (_, name) => values[name] ?? ''), onCopy() {} }));
  assert.match(rendered, /失败 242/);
  assert.match(rendered, /已关注未回复 4/);
  assert.match(rendered, /当前载入 100 项/);
});

test('settings accept 350 follows and reject decimals instead of truncating them', () => {
  const panel = loadPanel();
  assert.equal(typeof panel.validateSettings, 'function');
  assert.deepEqual(JSON.parse(JSON.stringify(panel.validateSettings('3', '350'))), {
    settings: { rounds: 3, maxNewFollows: 350 }, error: '',
  });
  assert.equal(panel.validateSettings('1.9', '350').error, 'settings.invalidRounds');
  assert.equal(panel.validateSettings('3', '10.9').error, 'settings.invalidFollows');
  assert.equal(panel.validateSettings('3', '501').error, 'settings.invalidFollows');
});

test('reports specific control rejection messages and keeps details for unknown errors', () => {
  const { describeControlError, zh, en } = loadPanel();
  const stopCodes = ['not_running', 'not_owned', 'already_stopping', 'stop_timeout', 'stop_failed'];
  const runCodes = ['already_running', 'launch_failed', 'connect_locked', 'status_write_failed', 'connect_lock_unavailable'];
  for (const dictionary of [zh, en]) {
    const t = (key, values) => (dictionary[key] ?? key).replace('{detail}', values?.detail ?? '');
    const stopMessages = stopCodes.map((message) => describeControlError(t, 'stop', { message }, 409));
    const runMessages = runCodes.map((message) => describeControlError(t, 'run', { message }, 409));
    assert.equal(new Set(stopMessages).size, stopCodes.length);
    assert.equal(new Set(runMessages).size, runCodes.length);
    assert.ok(stopMessages.every((text, i) => !text.includes(stopCodes[i])));
    assert.ok(runMessages.every((text, i) => !text.includes(runCodes[i])));
    assert.match(describeControlError(t, 'stop', { error: 'unknown_code' }, 409), /unknown_code/);
    assert.match(describeControlError(t, 'run', null, 500), /HTTP 500/);
  }
});
