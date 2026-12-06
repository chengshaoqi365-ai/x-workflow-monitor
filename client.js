window.__ModuleLoader__.load({
  id: '@local/x-workflow-monitor',
  factory: function panelFactory(require) {
    const React = require('react');
    const ReactDOM = require('react-dom');
    const h = React.createElement;
    const { useCallback, useEffect, useMemo, useRef, useState } = React;

    const NS = 'xWorkflowMonitor';
    const STATUS_V2_ENDPOINT = 'http://127.0.0.1:8787/status/v2';
    const STATUS_ENDPOINT = 'http://127.0.0.1:8787/status';
    const ACTIONS_ENDPOINT = 'http://127.0.0.1:8787/actions';
    const RUNS_ENDPOINT = 'http://127.0.0.1:8787/runs';
    const PENDING_ENDPOINT = 'http://127.0.0.1:8787/pending';
    const CONTROL_STATUS_ENDPOINT = 'http://127.0.0.1:8788/control/status';
    const CONTROL_RUN_ENDPOINT = 'http://127.0.0.1:8788/control/run';
    const CONTROL_STOP_ENDPOINT = 'http://127.0.0.1:8788/control/stop';
    const SERVICE_START_ENDPOINT = 'api/x-workflow-monitor/services/start';
    const FOLLOW_REPORT_ENDPOINT = 'api/x-workflow-monitor/follow-report';
    const PER_ROUND = 30;
    const CONTROL_POLL_MS = 2000;
    const STATUS_POLL_MS = 10000;
    const OPTIONAL_POLL_MS = 30000;
    const DEFAULT_TABLE_ROWS = 10;

    // ---------------------------------------------------------------------
    // Copy (zh is the product language; en keeps the plugin translatable)
    // ---------------------------------------------------------------------
    const zh = {
      'panel.label': 'X 工作流',
      'panel.back': '返回会话',
      'page.title': 'X 自动化工作流',
      'page.loading': '正在连接状态服务…',
      'page.updated': '页面刷新 {time}',
      'page.updatedAge': '页面刷新 {time} · 上次业务活动 {age}前',
      'duration.seconds': '{value}秒',
      'duration.minutes': '{value}分钟',
      'duration.hours': '{value}小时',
      'duration.hoursMinutes': '{value}小时{minutes}分钟',
      'duration.days': '{value}天',
      'duration.daysHours': '{value}天{hours}小时',
      'page.offline': '状态服务未连接',
      'page.sourceV2': '数据源 /status/v2',
      'page.sourceLegacy': '兼容模式（/status）',
      'page.todaySummary': '今日 关注 {follow} · 点赞 {like} · 回复 {reply}',

      'status.running': '运行中',
      'status.completed': '已完成',
      'status.completedWithFailures': '已完成，有 {count} 项失败',
      'status.stopped': '已停止',
      'status.failed': '失败',
      'status.idle': '未运行',
      'status.disconnected': '控制服务未连接',

      'header.runningLine': '本次第 {index}/{total} 轮 · 已运行 {elapsed} · {eta}',
      'header.roundLine': '本次第 {index}/{total} 轮 · 已运行 {elapsed}',
      'header.eta': '预计剩余 {duration}',
      'header.etaPending': '预计时间计算中',
      'header.lastRun': '上次运行 {start}–{end} · 耗时 {duration}',
      'header.noRun': '还没有运行记录',
      'header.stopReason': '停止原因：{reason}',
      'header.controlDown': '控制服务未连接，可在服务管理中启动控制服务',

      'button.settings': '运行设置',
      'button.start': '开始运行',
      'button.dryRun': '试运行',
      'button.stop': '停止',
      'button.starting': '启动中…',
      'button.stopping': '停止中…',
      'button.close': '关闭',
      'button.done': '完成',
      'button.viewAll': '查看全部',
      'button.copy': '复制 @{handle}',
      'button.copied': '已复制',
      'button.collapse': '收起',
      'button.download': '下载',
      'button.openSettings': '修改',

      'error.controlUnavailable': '控制服务未连接，请在服务管理中点击「启动控制服务」。',
      'error.controlRequest': '控制请求未完成，请查看当前任务状态。',
      'services.title': '服务管理',
      'services.status': '状态服务',
      'services.control': '控制服务',
      'services.checking': '{service}检测中',
      'services.running': '{service}运行中',
      'services.offline': '{service}未连接',
      'services.start': '启动服务',
      'services.startStatus': '启动状态服务',
      'services.startControl': '启动控制服务',
      'services.failed': '服务启动失败：{detail}',
      'services.unreachable': '{service}已就绪，页面仍无法连接',
      'error.already_running': '已有任务在运行',
      'error.not_running': '当前没有运行中的任务',
      'error.not_owned': '该任务由此前的控制服务启动，当前服务只能查看其状态。',
      'error.already_stopping': '停止操作已在进行中，任务状态会自动更新。',
      'error.stop_timeout': '等待任务退出超时，请查看当前任务状态。',
      'error.stop_failed': '停止信号发送或进程退出确认失败，请查看当前任务状态。',
      'error.launch_failed': '任务进程启动失败。',
      'error.connect_locked': '另一个任务正在使用 Chrome。',
      'error.status_write_failed': '控制服务未能保存运行状态。',
      'error.connect_lock_unavailable': '控制服务未能检查任务占用状态。',
      'error.backend_revision_unavailable': '控制服务未能读取本次任务的源码版本。',
      'error.startFailed': '启动失败：{detail}',
      'error.stopFailed': '停止失败：{detail}',
      'error.noClipboard': '浏览器不允许访问剪贴板',

      'progress.round': '本轮检查 {progress}',
      'progress.roundLabel': '本轮检查进度',
      'progress.total': '本次累计 {progress}',
      'progress.recordedTargets': '有动作记录的目标 {progress}',
      'progress.legacy': '已检查 {progress}',
      'progress.dryUnavailable': '预演进度未记录',
      'progress.percent': '{percent}%',
      'progress.current': '当前 @{handle}',
      'progress.lastTarget': '最后目标 @{handle}',
      'progress.stage': '{stage}',
      'progress.waiting': '等待下一个目标',
      'progress.noTarget': '暂无当前目标',
      'progress.lastEvent': '最后事件',
      'progress.lastEventLine': '最后事件：{text}',
      'progress.metric.follow': '关注',
      'progress.metric.like': '点赞',
      'progress.metric.reply': '回复',
      'progress.metric.failed': '失败',
      'progress.metric.skipped': '跳过',

      'stage.search': '搜索',
      'stage.hover': '悬停',
      'stage.follow': '关注',
      'stage.like': '点赞',
      'stage.reply': '回复',
      'stage.cooldown': '休息',
      'stage.running': '执行中',

      'table.title': '本轮目标',
      'table.meta': '共 {total} 行 · 默认显示最近 {shown} 行',
      'table.metaAll': '共 {total} 行',
      'table.filterAll': '全部',
      'table.filterFailed': '只看失败',
      'table.empty.actions': '本轮还没有动作记录',
      'table.empty.log': '运行日志中还没有目标记录',
      'table.empty.none': '逐目标明细接口尚未接入（GET /actions）',
      'table.empty.noneHint': '接口就绪后，这里会显示每个目标的关注、点赞、回复结果。',
      'table.empty.filtered': '没有符合条件的行',
      'table.logHint': '逐目标接口未接入，以下内容由运行日志推断，仅显示可确认的信息。',
      'table.allTitle': '本轮全部目标（{total}）',
      'table.col.index': '#',
      'table.col.account': '账号',
      'table.col.follow': '关注',
      'table.col.like': '点赞',
      'table.col.reply': '回复',
      'table.col.result': '结果',
      'table.col.time': '时间',
      'table.result.ok': '完成',
      'table.result.failed': '失败',
      'table.result.skipped': '跳过',
      'table.result.running': '进行中',
      'table.result.unknown': '—',
      'table.detail.tweet': '推文摘要',
      'table.detail.reply': '回复原文',
      'table.detail.error': '失败详情',
      'table.detail.attempt': '尝试次数',
      'table.detail.time': '时间',
      'table.detail.none': '暂无',

      'pending.title': '需要处理',
      'pending.failed': '失败 {count}',
      'pending.never': '已关注未回复 {count}',
      'pending.empty': '没有待处理项',
      'pending.unavailable': '待处理明细接口尚未接入（GET /pending）',
      'pending.countOnly': '待处理 {count} 项，明细接口尚未接入',
      'pending.loaded': '当前载入 {loaded} 项；完整总数见上方摘要。',
      'pending.state.failed': '失败',
      'pending.state.never_attempted': '未尝试',
      'pending.attempts': '尝试 {count} 次',
      'pending.followedAt': '关注于 {time}',

      'run.title': '本次运行',
      'run.mode': '模式',
      'run.mode.execute': '真实执行',
      'run.mode.dry': 'dry-run',
      'run.rounds': '计划轮数',
      'run.modeRounds': '{mode} · {rounds} 轮',
      'run.timeRange': '{start}–{end} · {duration}',
      'run.checkedExit': '{progress} · 退出码 {code}',
      'run.time': '时间',
      'run.started': '开始',
      'run.ended': '结束',
      'run.duration': '耗时',
      'run.checked': '已检查',
      'run.exitCode': '退出码',
      'run.stopReason': '停止原因',
      'run.id': '运行 ID',
      'run.backendRevision': '本次后端修订',
      'run.panelRevision': '发起运行的面板修订',
      'run.revisionMissing': '未记录',
      'run.runId': '运行 ID',
      'run.empty': '控制服务未连接，暂无运行信息',
      'run.notEnded': '进行中',

      'safety.title': '安全与节奏',
      'safety.browser': '浏览器',
      'safety.clean': '检查通过',
      'safety.unchecked': '未检测',
      'safety.abnormal': '异常',
      'safety.alerts': '平台告警',
      'safety.alertsUnknown': '未监测',
      'safety.egress': '出口',
      'safety.egressUnchecked': '未检测',
      'safety.timezone': '账号时区',
      'safety.timezoneUnknown': '未接入',
      'safety.today': '今日动作',
      'safety.todayHint': '按账号时区统计，仅计数',
      'safety.todayHintLegacy': '服务端统计，失败/跳过未接入',
      'safety.today.follow': '关注',
      'safety.today.like': '点赞',
      'safety.today.reply': '回复',
      'safety.today.failed': '失败',
      'safety.today.skipped': '跳过',

      'history.title': '运行历史',
      'history.subtitle': '最近 10 次真实运行（不含 dry-run）',
      'history.unavailable': '运行历史接口尚未接入（GET /runs）',
      'history.empty': '还没有运行记录',
      'history.col.start': '开始',
      'history.col.mode': '模式',
      'history.col.rounds': '轮数',
      'history.col.checked': '累计检查',
      'history.col.actions': '关注 / 点赞 / 回复',
      'history.col.failed': '失败',
      'history.col.result': '结果',
      'history.col.stop': '停止原因',

      'audit.title': '回复审计',
      'audit.subtitle': '回复原文与字数，用于检查质量和重复率',
      'audit.unavailable': '回复明细接口尚未接入（GET /actions）',
      'audit.empty': '还没有回复记录',
      'audit.col.time': '时间',
      'audit.col.account': '账号',
      'audit.col.text': '回复原文',
      'audit.col.chars': '字数',
      'audit.col.status': '状态',

      'logs.title': '原始日志',
      'logs.subtitle': '默认折叠 · 支持自动跟随、只看错误、搜索和下载',
      'logs.autoFollow': '自动跟随',
      'logs.errorsOnly': '只看错误',
      'logs.search': '搜索日志',
      'logs.download': '下载日志',
      'logs.empty': '暂无日志',
      'logs.lines': '显示 {shown}/{total} 行',
      'logs.tailNote': '控制服务当前只保留最近 {count} 行日志；接口扩展后可保留 200 行以上。',

      'follows.title': 'X 关注与粉丝周报',
      'follows.schedule': '每周一 09:00（Mac 本地时间）',
      'follows.loading': '正在读取周报…',
      'follows.unavailable': '暂时无法读取本地周报',
      'follows.unconfigured': '配置 X API 凭据后，定时任务将开始读取名单。',
      'follows.setup': '查看设置步骤',
      'follows.setupCommand': '在插件目录的终端运行以下命令，把 YOUR_X_USERNAME 换成你的 X 用户名。',
      'follows.setupToken': '按提示输入 X 开发者应用的 Bearer Token。X API 按读取量计费。',
      'follows.developerConsole': '打开 X 开发者控制台',
      'follows.waiting': '@{account} 已配置，等待首次统计。',
      'follows.asOf': '@{account} · 统计时间 {time}',
      'follows.following': '我关注的人（{count}）',
      'follows.followers': '关注我的人（{count}）',
      'follows.empty': '名单为空',
      'follows.more': '显示更多账号',
      'follows.failed': '{time} 统计失败，{reason}',
      'follows.error.auth': '请检查 X API 凭据或权限。',
      'follows.error.billing': 'X API 余额不足或用量受限。',
      'follows.error.account': 'X API 未找到该账号。',
      'follows.error.rateLimit': 'X API 请求达到频率限制。',
      'follows.error.invalidResponse': 'X API 返回的名单不完整。',
      'follows.error.unavailable': '暂时无法从 X API 获取名单。',

      'settings.title': '运行设置',
      'settings.rounds': '轮数',
      'settings.roundsHint': '1–10 轮，默认 3 轮',
      'settings.perRound': '每轮 {count} 个 id',
      'settings.maxNewFollows': '本次新关注数量',
      'settings.maxNewFollowsHint': '0 表示不限制',
      'settings.note': '开始运行会真实执行关注、点赞与回复；dry-run 只读取页面，不点击任何按钮，也不写入运行历史。',
      'settings.summary': '当前：{rounds} 轮 · 每轮 {perRound} 个 id · 新关注 {maxNewFollows}',
      'settings.invalidRounds': '轮数需为 1–10 的整数',
      'settings.invalidFollows': '新关注数量需为 0–500 的整数',

      'toast.started': '已启动真实运行',
      'toast.dryStarted': '已启动 dry-run',
      'toast.stopped': '任务已停止',
      'toast.copied': '已复制 @{handle}',

      'event.checking': '检查 @{handle}',
      'event.chromeClean': '安全检查通过：主 Chrome 进程无自动化/调试参数',
      'event.permissionOk': '辅助功能权限正常',
      'event.stoppedNoRetry': '已停止，不重试',
      'event.stage': '{name}',
      'stop.followFailed': '关注失败：{detail}',
      'stop.likeFailed': '点赞失败：{detail}',
      'stop.replyFailed': '回复失败：{detail}',
      'stop.failed': '运行失败',
      'stop.external_exit': '进程已退出，控制服务未取得退出结果',
      'stop.launch_failed': '任务进程启动失败',
      'stop.max_new_follows': '已达到本次新关注上限',
      'stop.search_exhausted': '搜索结果已无新目标',
      'stop.search_results_not_ready': '搜索结果未加载',
      'stop.flow_error': '流程执行异常',
      'stop.desktop_timeout': '桌面操作超时',
      'stop.platform_blocked': 'X 返回平台限制提示',
      'stop.chrome_check_failed': 'Chrome 进程检查未通过',
      'stop.desktop_permissions': '辅助功能权限检查未通过',
      'stop.run_already_active': '另一个任务正在使用 Chrome',
      'stop.userStopped': '已手动停止',
      'stop.unexpected_page': '已离开搜索结果页',
      'stop.reply_context_unknown': '回复对象未确认',
      'stop.submit_unknown': '回复发送结果未确认',
      'stop.follow_unconfirmed': '关注结果未确认',
      'stop.dialog_open': '编辑框或对话框仍打开',
      'stop.roundsDone': '已完成计划轮数',
      'stop.completed': '已完成',

      'err.still_open': '回复框未关闭（still_open）',
      'err.text_mismatch': '输入内容不一致（text_mismatch）',
      'err.follow_not_confirmed': '未确认成功（follow_not_confirmed）',
      'err.reply_not_confirmed': '未确认回复成功（reply_not_confirmed）',
      'err.hover_failed': '悬停失败（hover_failed）',
      'err.reply_not_sent': '回复未发出（reply_not_sent）',
      'err.timeout': '操作超时（timeout）',
      'err.not_found': '未找到目标（not_found）',
      'err.no_reply_button': '未找到回复入口（no_reply_button）',
      'err.no_editor': '未找到回复编辑框',
      'err.editor_click_failed': '回复编辑框点击未生效',
      'err.text_delivery_unknown': '回复输入结果未确认',
      'err.search_results_not_ready': '搜索结果未加载',

      'common.none': '—',
      'common.na': '暂无',
      'common.unknown': '未知',
    };

    const en = {
      'panel.label': 'X Workflow',
      'panel.back': 'Back to conversation',
      'page.title': 'X automation workflow',
      'page.loading': 'Connecting to the status service…',
      'page.updated': 'Page refreshed at {time}',
      'page.updatedAge': 'Page refreshed at {time} · last workflow activity {age} ago',
      'duration.seconds': '{value}s',
      'duration.minutes': '{value}m',
      'duration.hours': '{value}h',
      'duration.hoursMinutes': '{value}h {minutes}m',
      'duration.days': '{value}d',
      'duration.daysHours': '{value}d {hours}h',
      'page.offline': 'Status service is not connected',
      'page.sourceV2': 'Source /status/v2',
      'page.sourceLegacy': 'Compatibility mode (/status)',
      'page.todaySummary': 'Today: follow {follow} · like {like} · reply {reply}',

      'status.running': 'Running',
      'status.completed': 'Completed',
      'status.completedWithFailures': 'Completed with {count} failed action(s)',
      'status.stopped': 'Stopped',
      'status.failed': 'Failed',
      'status.idle': 'Idle',
      'status.disconnected': 'Control service offline',

      'header.runningLine': 'Round {index}/{total} · running {elapsed} · {eta}',
      'header.roundLine': 'Round {index}/{total} · ran {elapsed}',
      'header.eta': '{duration} remaining',
      'header.etaPending': 'estimating remaining time',
      'header.lastRun': 'Last run {start}–{end} · took {duration}',
      'header.noRun': 'No runs yet',
      'header.stopReason': 'Stop reason: {reason}',
      'header.controlDown': 'Control service is offline. Start it under Service management.',

      'button.settings': 'Run settings',
      'button.start': 'Start run',
      'button.dryRun': 'dry-run',
      'button.stop': 'Stop',
      'button.starting': 'Starting…',
      'button.stopping': 'Stopping…',
      'button.close': 'Close',
      'button.done': 'Done',
      'button.viewAll': 'View all',
      'button.copy': 'Copy @{handle}',
      'button.copied': 'Copied',
      'button.collapse': 'Collapse',
      'button.download': 'Download',
      'button.openSettings': 'Change',

      'error.controlUnavailable': 'The control service is offline. Select Start control service under Service management.',
      'error.controlRequest': 'The control request did not complete. Check the current task status.',
      'services.title': 'Service management',
      'services.status': 'Status service',
      'services.control': 'Control service',
      'services.checking': 'Checking {service}',
      'services.running': '{service} running',
      'services.offline': '{service} disconnected',
      'services.start': 'Start services',
      'services.startStatus': 'Start status service',
      'services.startControl': 'Start control service',
      'services.failed': 'Service startup failed: {detail}',
      'services.unreachable': '{service} is ready, but this page cannot connect',
      'error.already_running': 'A task is already running',
      'error.not_running': 'There is no running task',
      'error.not_owned': 'A previous controller started this task. The current controller can only show its status.',
      'error.already_stopping': 'A stop is already in progress. The task status will update automatically.',
      'error.stop_timeout': 'Timed out waiting for the task to exit. Check the current task status.',
      'error.stop_failed': 'Sending the stop signal or confirming exit failed. Check the current task status.',
      'error.launch_failed': 'The task process failed to start.',
      'error.connect_locked': 'Another task is already using Chrome.',
      'error.status_write_failed': 'The control service could not save the run status.',
      'error.connect_lock_unavailable': 'The control service could not check whether another task is active.',
      'error.backend_revision_unavailable': 'The control service could not identify the source version for this run.',
      'error.startFailed': 'Failed to start: {detail}',
      'error.stopFailed': 'Failed to stop: {detail}',
      'error.noClipboard': 'The browser blocked clipboard access',

      'progress.round': 'This round {progress}',
      'progress.roundLabel': 'Checks this round',
      'progress.total': 'This run {progress}',
      'progress.recordedTargets': 'Targets with actions {progress}',
      'progress.legacy': 'Checked {progress}',
      'progress.dryUnavailable': 'Dry-run progress is not recorded',
      'progress.percent': '{percent}%',
      'progress.current': 'Current @{handle}',
      'progress.lastTarget': 'Last target @{handle}',
      'progress.stage': '{stage}',
      'progress.waiting': 'Waiting for the next target',
      'progress.noTarget': 'No current target',
      'progress.lastEvent': 'Last event',
      'progress.lastEventLine': 'Last event: {text}',
      'progress.metric.follow': 'Follow',
      'progress.metric.like': 'Like',
      'progress.metric.reply': 'Reply',
      'progress.metric.failed': 'Failed',
      'progress.metric.skipped': 'Skipped',

      'stage.search': 'Search',
      'stage.hover': 'Hover',
      'stage.follow': 'Follow',
      'stage.like': 'Like',
      'stage.reply': 'Reply',
      'stage.cooldown': 'Cooldown',
      'stage.running': 'Running',

      'table.title': 'Targets this round',
      'table.meta': '{total} rows · showing latest {shown}',
      'table.metaAll': '{total} rows',
      'table.filterAll': 'All',
      'table.filterFailed': 'Failed only',
      'table.empty.actions': 'No action records for this round yet',
      'table.empty.log': 'No targets in the run log yet',
      'table.empty.none': 'Per-target detail API is not connected yet (GET /actions)',
      'table.empty.noneHint': 'Once available, each target’s follow, like and reply result appears here.',
      'table.empty.filtered': 'No matching rows',
      'table.logHint': 'Per-target API is not connected; rows below are inferred from the run log and show confirmed data only.',
      'table.allTitle': 'All targets this round ({total})',
      'table.col.index': '#',
      'table.col.account': 'Account',
      'table.col.follow': 'Follow',
      'table.col.like': 'Like',
      'table.col.reply': 'Reply',
      'table.col.result': 'Result',
      'table.col.time': 'Time',
      'table.result.ok': 'Done',
      'table.result.failed': 'Failed',
      'table.result.skipped': 'Skipped',
      'table.result.running': 'Running',
      'table.result.unknown': '—',
      'table.detail.tweet': 'Post excerpt',
      'table.detail.reply': 'Reply text',
      'table.detail.error': 'Failure detail',
      'table.detail.attempt': 'Attempts',
      'table.detail.time': 'Time',
      'table.detail.none': 'None',

      'pending.title': 'Needs attention',
      'pending.failed': 'Failed {count}',
      'pending.never': 'Followed, no reply {count}',
      'pending.empty': 'Nothing pending',
      'pending.unavailable': 'Pending detail API is not connected yet (GET /pending)',
      'pending.countOnly': '{count} pending; detail API is not connected',
      'pending.loaded': '{loaded} item(s) loaded; full totals are shown above.',
      'pending.state.failed': 'Failed',
      'pending.state.never_attempted': 'Not attempted',
      'pending.attempts': '{count} attempt(s)',
      'pending.followedAt': 'Followed at {time}',

      'run.title': 'This run',
      'run.mode': 'Mode',
      'run.mode.execute': 'Live',
      'run.mode.dry': 'dry-run',
      'run.rounds': 'Planned rounds',
      'run.modeRounds': '{mode} · {rounds} rounds',
      'run.timeRange': '{start}–{end} · {duration}',
      'run.checkedExit': '{progress} · exit {code}',
      'run.time': 'Time',
      'run.started': 'Started',
      'run.ended': 'Ended',
      'run.duration': 'Duration',
      'run.checked': 'Checked',
      'run.exitCode': 'Exit code',
      'run.stopReason': 'Stop reason',
      'run.id': 'Run ID',
      'run.backendRevision': 'Run backend revision',
      'run.panelRevision': 'Starting panel revision',
      'run.revisionMissing': 'Not recorded',
      'run.runId': 'Run ID',
      'run.empty': 'Control service is offline; no run information',
      'run.notEnded': 'running',

      'safety.title': 'Safety & pacing',
      'safety.browser': 'Browser',
      'safety.clean': 'Check passed',
      'safety.unchecked': 'Not checked',
      'safety.abnormal': 'Abnormal',
      'safety.alerts': 'Platform alerts',
      'safety.alertsUnknown': 'Not monitored',
      'safety.egress': 'Egress',
      'safety.egressUnchecked': 'Not checked',
      'safety.timezone': 'Account time zone',
      'safety.timezoneUnknown': 'Not connected',
      'safety.today': 'Today',
      'safety.todayHint': 'Counted in the account time zone',
      'safety.todayHintLegacy': 'Server-side counts; failed/skipped not connected',
      'safety.today.follow': 'Follow',
      'safety.today.like': 'Like',
      'safety.today.reply': 'Reply',
      'safety.today.failed': 'Failed',
      'safety.today.skipped': 'Skipped',

      'history.title': 'Run history',
      'history.subtitle': 'Latest 10 live runs (dry-run excluded)',
      'history.unavailable': 'Run history API is not connected yet (GET /runs)',
      'history.empty': 'No runs yet',
      'history.col.start': 'Start',
      'history.col.mode': 'Mode',
      'history.col.rounds': 'Rounds',
      'history.col.checked': 'Checked',
      'history.col.actions': 'Follow / Like / Reply',
      'history.col.failed': 'Failed',
      'history.col.result': 'Result',
      'history.col.stop': 'Stop reason',

      'audit.title': 'Reply audit',
      'audit.subtitle': 'Reply text and length, for quality and repetition checks',
      'audit.unavailable': 'Reply detail API is not connected yet (GET /actions)',
      'audit.empty': 'No replies yet',
      'audit.col.time': 'Time',
      'audit.col.account': 'Account',
      'audit.col.text': 'Reply text',
      'audit.col.chars': 'Chars',
      'audit.col.status': 'Status',

      'logs.title': 'Raw log',
      'logs.subtitle': 'Collapsed by default · auto-follow, errors only, search and download',
      'logs.autoFollow': 'Auto-follow',
      'logs.errorsOnly': 'Errors only',
      'logs.search': 'Search log',
      'logs.download': 'Download log',
      'logs.empty': 'No log yet',
      'logs.lines': 'Showing {shown}/{total} lines',
      'logs.tailNote': 'The control service keeps only the latest {count} lines; the API can expose 200+ lines later.',

      'follows.title': 'Weekly X follow report',
      'follows.schedule': 'Mondays at 09:00 (Mac local time)',
      'follows.loading': 'Loading the follow report…',
      'follows.unavailable': 'The local follow report is unavailable',
      'follows.unconfigured': 'Set up your X API credentials to enable scheduled reads.',
      'follows.setup': 'View setup steps',
      'follows.setupCommand': 'In a terminal at the plugin directory, run this command with your X username in place of YOUR_X_USERNAME.',
      'follows.setupToken': 'Enter your X developer app Bearer Token when prompted. The X API charges per resource read.',
      'follows.developerConsole': 'Open the X Developer Console',
      'follows.waiting': '@{account} is configured and waiting for the first report.',
      'follows.asOf': '@{account} · Updated {time}',
      'follows.following': 'Following ({count})',
      'follows.followers': 'Followers ({count})',
      'follows.empty': 'This list is empty',
      'follows.more': 'Show more accounts',
      'follows.failed': 'Update failed at {time}. {reason}',
      'follows.error.auth': 'Check your X API credentials or permissions.',
      'follows.error.billing': 'The X API has insufficient credits or a usage cap.',
      'follows.error.account': 'The X API could not find this account.',
      'follows.error.rateLimit': 'The X API rate limit was reached.',
      'follows.error.invalidResponse': 'The X API returned an incomplete list.',
      'follows.error.unavailable': 'The X API is temporarily unavailable.',

      'settings.title': 'Run settings',
      'settings.rounds': 'Rounds',
      'settings.roundsHint': '1–10 rounds, default 3',
      'settings.perRound': '{count} ids per round',
      'settings.maxNewFollows': 'New follows this run',
      'settings.maxNewFollowsHint': '0 means unlimited',
      'settings.note': 'Start run performs real follows, likes and replies; dry-run only reads pages without clicking and is not written to run history.',
      'settings.summary': 'Now: {rounds} rounds · {perRound} ids per round · new follows {maxNewFollows}',
      'settings.invalidRounds': 'Rounds must be an integer from 1 to 10',
      'settings.invalidFollows': 'New follows must be an integer from 0 to 500',

      'toast.started': 'Live run started',
      'toast.dryStarted': 'dry-run started',
      'toast.stopped': 'Task stopped',
      'toast.copied': 'Copied @{handle}',

      'event.checking': 'Checking @{handle}',
      'event.chromeClean': 'Safety check passed: the main Chrome process has no automation/debug flags',
      'event.permissionOk': 'Accessibility permission is OK',
      'event.stoppedNoRetry': 'Stopped, no retry',
      'event.stage': '{name}',
      'stop.followFailed': 'Follow failed: {detail}',
      'stop.likeFailed': 'Like failed: {detail}',
      'stop.replyFailed': 'Reply failed: {detail}',
      'stop.failed': 'Run failed',
      'stop.external_exit': 'The process exited and its exit result is unavailable',
      'stop.launch_failed': 'The task process failed to start',
      'stop.max_new_follows': 'Reached the new follow limit',
      'stop.search_exhausted': 'No new targets left in the search results',
      'stop.search_results_not_ready': 'Search results did not load',
      'stop.flow_error': 'The workflow encountered an error',
      'stop.desktop_timeout': 'A desktop operation timed out',
      'stop.platform_blocked': 'X reported a platform restriction',
      'stop.chrome_check_failed': 'The Chrome process check failed',
      'stop.desktop_permissions': 'The accessibility permissions check failed',
      'stop.run_already_active': 'Another task is already using Chrome',
      'stop.userStopped': 'Stopped by user',
      'stop.unexpected_page': 'Left the search results',
      'stop.reply_context_unknown': 'Reply target unconfirmed',
      'stop.submit_unknown': 'Reply submission unconfirmed',
      'stop.follow_unconfirmed': 'Follow unconfirmed',
      'stop.dialog_open': 'An editor or dialog is still open',
      'stop.roundsDone': 'Planned rounds completed',
      'stop.completed': 'Completed',

      'err.still_open': 'reply box stayed open (still_open)',
      'err.text_mismatch': 'typed text differed (text_mismatch)',
      'err.follow_not_confirmed': 'follow not confirmed (follow_not_confirmed)',
      'err.reply_not_confirmed': 'reply not confirmed (reply_not_confirmed)',
      'err.hover_failed': 'hover failed (hover_failed)',
      'err.reply_not_sent': 'reply not sent (reply_not_sent)',
      'err.timeout': 'operation timed out (timeout)',
      'err.not_found': 'target not found (not_found)',
      'err.no_reply_button': 'reply entry not found (no_reply_button)',
      'err.no_editor': 'Reply editor not found',
      'err.editor_click_failed': 'The reply editor click did not take effect',
      'err.text_delivery_unknown': 'Reply input was not confirmed',
      'err.search_results_not_ready': 'Search results did not load',

      'common.none': '—',
      'common.na': 'N/A',
      'common.unknown': 'Unknown',
    };

    // ---------------------------------------------------------------------
    // Style tokens and CSS. All colors come from the DSH theme tokens.
    // ---------------------------------------------------------------------
    const T = {
      text: 'var(--dsw-alias-label-primary, #111827)',
      secondary: 'var(--dsw-alias-label-secondary, #4b5563)',
      muted: 'var(--dsw-alias-label-tertiary, #6b7280)',
      border: 'var(--dsw-alias-border-l2, #e5e7eb)',
      borderStrong: 'var(--dsw-alias-border-l3, #d1d5db)',
      bg: 'var(--dsw-alias-bg-layer-2, #ffffff)',
      soft: 'var(--dsw-alias-bg-layer-1, #f8fafc)',
      green: 'var(--dsw-alias-state-success-primary, #16a34a)',
      red: 'var(--dsw-alias-state-error-primary, #dc2626)',
      blue: 'var(--dsw-alias-state-business-primary, #2563eb)',
      orange: 'var(--dsw-alias-state-warn-primary, #d97706)',
      onColor: 'var(--dsw-alias-label-on-color, #ffffff)',
      mono: 'var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace)',
    };

    const CSS = `
.xwm-page{display:flex;flex-direction:column;height:100%;min-height:0;flex:1 1 0;box-sizing:border-box;overflow:hidden;color:${T.text};font-family:var(--dsw-alias-font-family,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif);background:${T.bg}}
.xwm-page *{box-sizing:border-box}
.xwm-topbar{flex:none;padding:18px clamp(16px,3vw,40px) 12px;border-bottom:1px solid ${T.border};background:${T.bg}}
.xwm-topbar-row{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}
.xwm-title-block{min-width:0}
.xwm-title-line{display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-width:0}
.xwm-title{font-size:22px;line-height:1.3;margin:0;font-weight:650;letter-spacing:-.01em}
.xwm-account{font-size:13px;color:${T.muted};white-space:nowrap}
.xwm-subtitle{margin-top:7px;font-size:12px;line-height:1.6;color:${T.secondary};min-height:19px}
.xwm-meta{margin-top:4px;font-size:11px;line-height:1.6;color:${T.muted}}
.xwm-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding-top:2px}
.xwm-scroll{flex:1 1 0;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-gutter:stable}
.xwm-scroll::-webkit-scrollbar{width:10px}
.xwm-scroll::-webkit-scrollbar-thumb{background:${T.borderStrong};border-radius:999px;border:2px solid transparent;background-clip:padding-box}
.xwm-scroll::-webkit-scrollbar-thumb:hover{background:${T.muted};background-clip:padding-box}
.xwm-scroll::-webkit-scrollbar-track{background:transparent}
.xwm-content{max-width:1240px;margin:0 auto;padding:14px clamp(16px,3vw,40px) 32px}
.xwm-status-wrap{position:sticky;top:0;z-index:3;padding:2px 0 10px;background:${T.bg}}
.xwm-card{border:1px solid ${T.border};border-radius:14px;background:${T.bg};overflow:hidden}
.xwm-card+.xwm-card{margin-top:14px}
.xwm-card-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 16px;border-bottom:1px solid ${T.border};flex-wrap:wrap}
.xwm-card-title{font-size:14px;font-weight:650;color:${T.text};display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.xwm-card-sub{font-size:11px;font-weight:400;color:${T.muted}}
.xwm-card-body{padding:14px 16px}
.xwm-follow-report{margin-top:14px}
.xwm-follow-report h2{margin:0}
.xwm-follow-note{margin:0;color:${T.secondary};font-size:13px;line-height:1.55}
.xwm-follow-note+.xwm-follow-note{margin-top:6px}
.xwm-follow-error{color:${T.red}}
.xwm-follow-setup{margin-top:10px;font-size:13px;color:${T.secondary}}
.xwm-follow-setup summary{cursor:pointer;font-weight:600}
.xwm-follow-setup p{margin:8px 0 0}
.xwm-follow-setup code{display:block;padding:8px;margin-top:8px;border-radius:6px;background:${T.soft};font:12px ${T.mono};overflow-wrap:anywhere}
.xwm-follow-setup a{color:${T.blue}}
.xwm-follow-lists{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px;margin-top:12px;align-items:start}
.xwm-follow-list{border:1px solid ${T.border};border-radius:8px;font-size:13px}
.xwm-follow-list summary{padding:9px 12px;cursor:pointer;font-weight:650}
.xwm-follow-list ul{margin:0;padding:0;list-style:none}
.xwm-follow-list li{display:flex;gap:4px 10px;align-items:baseline;flex-wrap:wrap;padding:7px 12px;border-top:1px solid ${T.border};overflow-wrap:anywhere}
.xwm-follow-list a{color:${T.blue}}
.xwm-follow-list .xwm-follow-note,.xwm-follow-more{margin:0 12px 10px}
.xwm-btn{appearance:none;border-radius:8px;padding:7px 14px;font-size:13px;font-weight:600;line-height:1.35;font-family:inherit;cursor:pointer;white-space:nowrap;transition:filter .15s ease,background-color .15s ease}
.xwm-btn:disabled{cursor:not-allowed;opacity:.45}
.xwm-btn:not(:disabled):hover{filter:brightness(.95)}
.xwm-btn-primary{background:${T.blue};color:${T.onColor};border:1px solid ${T.blue}}
.xwm-btn-secondary{background:${T.bg};color:${T.text};border:1px solid ${T.borderStrong}}
.xwm-btn-danger{background:transparent;color:${T.red};border:1px solid ${T.borderStrong}}
.xwm-btn-ghost{background:transparent;color:${T.secondary};border:1px solid transparent;padding:6px 9px}
.xwm-btn-small{padding:4px 9px;font-size:11px;border-radius:6px}
.xwm-pill{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:650;white-space:nowrap;border:1px solid ${T.border};background:${T.soft}}
.xwm-pill-dot{width:7px;height:7px;border-radius:999px;flex:none}
.xwm-pill-running{color:${T.blue}}
.xwm-pill-completed{color:${T.green}}
.xwm-pill-stopped{color:${T.orange}}
.xwm-pill-failed,.xwm-pill-disconnected{color:${T.red}}
.xwm-pill-idle{color:${T.muted}}
.xwm-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 12px;border-radius:10px;border:1px solid ${T.border};background:${T.soft};color:${T.red};font-size:12px;line-height:1.6;margin-bottom:12px;flex-wrap:wrap}
.xwm-services{padding:9px 12px;margin-top:10px;border:1px solid ${T.border};border-radius:10px;background:${T.soft};font-size:12px;line-height:1.6}
.xwm-services-row,.xwm-service-states{display:flex;align-items:center;gap:8px 16px;flex-wrap:wrap}
.xwm-services-row{justify-content:space-between}
.xwm-service-state{display:inline-flex;align-items:center;gap:6px;color:${T.secondary}}
.xwm-service-error{margin:6px 0 0;color:${T.red};overflow-wrap:anywhere}
.xwm-progress-card{border:1px solid ${T.border};border-radius:14px;background:${T.bg};padding:13px 16px;box-shadow:0 1px 2px rgba(0,0,0,.03)}
.xwm-progress-top{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap}
.xwm-progress-numbers{font-size:22px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.xwm-progress-pct{font-size:12px;color:${T.muted};margin-left:6px;font-weight:500}
.xwm-progress-line{margin-top:4px;font-size:12px;color:${T.secondary};display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.xwm-progress-line strong{color:${T.text};font-weight:650}
.xwm-progress-track{height:8px;border-radius:999px;background:${T.soft};border:1px solid ${T.border};overflow:hidden;margin:9px 0 10px}
.xwm-progress-fill{height:100%;border-radius:999px;background:${T.blue};transition:width .35s ease;min-width:0}
.xwm-progress-fill.is-failed{background:${T.red}}
.xwm-progress-fill.is-done{background:${T.green}}
.xwm-progress-fill.is-stopped{background:${T.orange}}
.xwm-event{font-size:11px;line-height:1.55;color:${T.muted};display:flex;gap:7px;align-items:baseline;min-width:0}
.xwm-event-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.xwm-event-dot{width:6px;height:6px;border-radius:999px;background:${T.borderStrong};flex:none;transform:translateY(-1px)}
.xwm-event-dot.is-error{background:${T.red}}
.xwm-metrics{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-top:10px}
.xwm-metric{padding:7px 9px;border:1px solid ${T.border};border-radius:9px;background:${T.soft};min-width:0}
.xwm-metric-label{display:block;font-size:10px;color:${T.muted};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.xwm-metric-value{display:block;font-size:15px;font-weight:650;color:${T.text};font-variant-numeric:tabular-nums;line-height:1.35;margin-top:1px}
.xwm-grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(290px,1fr);gap:14px;align-items:start;margin-top:14px}
.xwm-col{min-width:0}
.xwm-col>*+*{margin-top:14px}
.xwm-table-wrap{overflow:visible}
.xwm-table-head,.xwm-trow{display:grid;grid-template-columns:42px minmax(120px,1.6fr) 62px 62px 62px 84px 72px;gap:8px;align-items:center;padding:0 12px}
.xwm-table-head{position:sticky;top:0;z-index:1;height:34px;background:${T.soft};border-bottom:1px solid ${T.border};font-size:11px;color:${T.muted};font-weight:600}
.xwm-trow{min-height:40px;border-bottom:1px solid ${T.border};font-size:12px;color:${T.text};cursor:pointer;outline:none}
.xwm-trow:last-child{border-bottom:none}
.xwm-trow:hover{background:${T.soft}}
.xwm-trow:focus-visible{box-shadow:inset 0 0 0 2px ${T.blue}}
.xwm-trow.is-failed{background:color-mix(in srgb,${T.red} 8%,transparent);box-shadow:inset 3px 0 0 ${T.red}}
.xwm-trow.is-expanded{background:${T.soft}}
.xwm-tcell{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.xwm-account-cell{font-weight:600;display:flex;align-items:center;gap:6px}
.xwm-index{color:${T.muted};font-variant-numeric:tabular-nums}
.xwm-action{font-size:13px;font-weight:700;font-variant-numeric:tabular-nums}
.xwm-action-ok{color:${T.green}}
.xwm-action-failed{color:${T.red}}
.xwm-action-running{color:${T.blue}}
.xwm-action-skipped,.xwm-action-unknown{color:${T.borderStrong}}
.xwm-result{font-size:11px;font-weight:650}
.xwm-result-ok{color:${T.green}}
.xwm-result-failed{color:${T.red}}
.xwm-result-skipped,.xwm-result-unknown{color:${T.muted}}
.xwm-result-running{color:${T.blue}}
.xwm-time{font-size:11px;color:${T.muted};font-variant-numeric:tabular-nums}
.xwm-row-detail{padding:12px 14px 14px;border-bottom:1px solid ${T.border};background:${T.soft}}
.xwm-detail-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}
.xwm-detail-block{min-width:0}
.xwm-detail-label{font-size:10px;color:${T.muted};margin-bottom:2px}
.xwm-detail-value{font-size:12px;line-height:1.6;color:${T.text};word-break:break-word;white-space:pre-wrap}
.xwm-empty{padding:22px 14px;text-align:center;color:${T.muted};font-size:12px;line-height:1.8}
.xwm-empty strong{display:block;color:${T.secondary};font-weight:600;margin-bottom:2px}
.xwm-filter{display:flex;gap:4px;background:${T.soft};border:1px solid ${T.border};border-radius:8px;padding:2px}
.xwm-filter button{appearance:none;border:none;background:transparent;color:${T.muted};font:inherit;font-size:11px;padding:4px 9px;border-radius:6px;cursor:pointer;white-space:nowrap}
.xwm-filter button.is-active{background:${T.bg};color:${T.text};font-weight:650;box-shadow:0 0 0 1px ${T.border}}
.xwm-info-row{display:flex;justify-content:space-between;gap:12px;padding:5px 0;font-size:12px;line-height:1.55;border-bottom:1px dashed ${T.border}}
.xwm-info-row:last-child{border-bottom:none}
.xwm-info-label{color:${T.muted};flex:none}
.xwm-info-value{color:${T.text};text-align:right;min-width:0;word-break:break-word}
.xwm-safety-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0;font-size:12px;border-bottom:1px dashed ${T.border}}
.xwm-safety-row:last-of-type{border-bottom:none}
.xwm-safety-label{color:${T.muted}}
.xwm-safety-value{display:flex;align-items:center;gap:6px;font-weight:600;color:${T.text};text-align:right}
.xwm-state-dot{width:7px;height:7px;border-radius:999px;flex:none}
.xwm-today{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-top:8px}
.xwm-today-cell{background:${T.soft};border:1px solid ${T.border};border-radius:8px;padding:6px 7px;text-align:center;min-width:0}
.xwm-today-label{display:block;font-size:10px;color:${T.muted}}
.xwm-today-value{display:block;font-size:14px;font-weight:650;font-variant-numeric:tabular-nums;color:${T.text}}
.xwm-pending-item{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px dashed ${T.border}}
.xwm-pending-item:last-child{border-bottom:none}
.xwm-pending-main{min-width:0}
.xwm-pending-handle{font-size:12px;font-weight:650;color:${T.text}}
.xwm-pending-meta{font-size:11px;color:${T.muted};line-height:1.55;margin-top:1px;word-break:break-word}
.xwm-pending-state{font-size:10px;font-weight:650;padding:1px 6px;border-radius:999px;border:1px solid ${T.border};background:${T.soft};color:${T.secondary};white-space:nowrap}
.xwm-pending-state.is-failed{color:${T.red}}
.xwm-section{border:1px solid ${T.border};border-radius:14px;background:${T.bg};overflow:hidden;margin-top:14px}
.xwm-section-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 16px;background:transparent;border:none;width:100%;font:inherit;text-align:left;cursor:pointer;color:${T.text}}
.xwm-section-head:hover{background:${T.soft}}
.xwm-section-title{font-size:14px;font-weight:650;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.xwm-chevron{display:inline-block;font-size:10px;color:${T.muted};transition:transform .15s ease;transform:rotate(-90deg)}
.xwm-chevron.is-open{transform:rotate(0)}
.xwm-section-body{padding:0 16px 16px;border-top:1px solid ${T.border}}
.xwm-log-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 0}
.xwm-check{display:flex;align-items:center;gap:5px;font-size:11px;color:${T.secondary};cursor:pointer;white-space:nowrap}
.xwm-check input{margin:0}
.xwm-input{box-sizing:border-box;padding:5px 8px;border-radius:7px;border:1px solid ${T.borderStrong};background:${T.bg};color:${T.text};font-size:12px;font-family:inherit;min-width:0}
.xwm-input:focus{outline:2px solid ${T.blue};outline-offset:1px}
.xwm-log{max-height:360px;overflow:auto;margin:0;padding:10px 12px;border-radius:9px;border:1px solid ${T.border};background:${T.soft};color:${T.secondary};font-family:${T.mono};font-size:11px;line-height:1.65;white-space:pre-wrap;word-break:break-word}
.xwm-log::-webkit-scrollbar{width:9px}
.xwm-log::-webkit-scrollbar-thumb{background:${T.borderStrong};border-radius:999px}
.xwm-log-meta{font-size:10px;color:${T.muted};margin-top:6px;line-height:1.6}
.xwm-subsection-title{font-size:11px;color:${T.muted};margin-bottom:6px}
.xwm-settings-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.xwm-field{display:flex;flex-direction:column;gap:4px;min-width:0}
.xwm-field label{font-size:12px;font-weight:600;color:${T.secondary}}
.xwm-field-hint{font-size:11px;color:${T.muted};line-height:1.5}
.xwm-overlay{position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.42);display:flex;align-items:center;justify-content:center;padding:24px}
.xwm-dialog{width:min(520px,100%);max-height:calc(100vh - 48px);overflow:auto;border-radius:16px;border:1px solid ${T.borderStrong};background:${T.bg};box-shadow:0 20px 60px rgba(0,0,0,.28);color:${T.text}}
.xwm-dialog-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px;border-bottom:1px solid ${T.border}}
.xwm-dialog-title{font-size:15px;font-weight:650}
.xwm-dialog-body{padding:16px 18px}
.xwm-dialog-foot{display:flex;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:1px solid ${T.border}}
.xwm-drawer-overlay{position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.42);display:flex;justify-content:flex-end}
.xwm-drawer{width:min(980px,94vw);height:100%;background:${T.bg};border-left:1px solid ${T.borderStrong};box-shadow:-16px 0 50px rgba(0,0,0,.25);display:flex;flex-direction:column;color:${T.text}}
.xwm-drawer-head{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px;border-bottom:1px solid ${T.border}}
.xwm-drawer-body{flex:1;min-height:0;overflow:auto;padding:12px 18px 24px}
.xwm-drawer-body::-webkit-scrollbar{width:10px}
.xwm-drawer-body::-webkit-scrollbar-thumb{background:${T.borderStrong};border-radius:999px}
.xwm-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:1200;padding:9px 16px;border-radius:999px;background:${T.text};color:${T.bg};font-size:12px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:80vw;text-align:center}
.xwm-error-box{padding:7px 10px;border-radius:8px;border:1px solid ${T.border};background:${T.soft};color:${T.red};font-size:11px;line-height:1.6}
.xwm-source-tag{font-size:10px;color:${T.muted};border:1px solid ${T.border};border-radius:999px;padding:1px 7px;white-space:nowrap}
@media (max-width:1099px){
  .xwm-grid{grid-template-columns:minmax(0,1fr)}
  .xwm-metrics{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media (max-width:719px){
  .xwm-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}
  .xwm-table-head,.xwm-trow{grid-template-columns:36px minmax(100px,1.5fr) 50px 50px 50px 72px}
  .xwm-table-head .xwm-col-time,.xwm-trow .xwm-col-time{display:none}
  .xwm-today{grid-template-columns:repeat(3,minmax(0,1fr))}
  .xwm-settings-grid{grid-template-columns:1fr}
  .xwm-topbar{padding-top:14px}
  .xwm-title{font-size:19px}
}
`;

    // ---------------------------------------------------------------------
    // Small helpers
    // ---------------------------------------------------------------------
    function classNames() {
      return Array.prototype.slice.call(arguments).filter(Boolean).join(' ');
    }

    function valueOr(value, fallback) {
      return value == null || value === '' ? (fallback == null ? '—' : fallback) : value;
    }

    function numberOrNull(value) {
      if (value === null || value === undefined || value === '') return null;
      const n = Number(value);
      return Number.isFinite(n) ? n : null;
    }

    function formatProgress(checked, planned) {
      return planned == null ? String(valueOr(checked)) : valueOr(checked) + '/' + planned;
    }

    function parseTime(value) {
      if (!value) return null;
      const ms = Date.parse(String(value));
      return Number.isFinite(ms) ? ms : null;
    }

    function formatDuration(totalSeconds) {
      if (totalSeconds == null || !Number.isFinite(Number(totalSeconds))) return '—';
      let seconds = Math.max(0, Math.round(Number(totalSeconds)));
      const hours = Math.floor(seconds / 3600);
      seconds -= hours * 3600;
      const minutes = Math.floor(seconds / 60);
      seconds -= minutes * 60;
      if (hours > 0) return hours + ':' + String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
      return minutes + ':' + String(seconds).padStart(2, '0');
    }

    function formatAge(totalSeconds, t) {
      const seconds = numberOrNull(totalSeconds);
      if (seconds == null) return '—';
      const minutes = Math.floor(Math.max(0, seconds) / 60);
      if (minutes < 1) return t('duration.seconds', { value: Math.max(0, Math.floor(seconds)) });
      if (minutes < 60) return t('duration.minutes', { value: minutes });
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;
      if (hours < 24) {
        return remainingMinutes
          ? t('duration.hoursMinutes', { value: hours, minutes: remainingMinutes })
          : t('duration.hours', { value: hours });
      }
      const days = Math.floor(hours / 24);
      const remainingHours = hours % 24;
      return remainingHours
        ? t('duration.daysHours', { value: days, hours: remainingHours })
        : t('duration.days', { value: days });
    }

    function formatClock(value) {
      if (!value) return '—';
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return String(value);
      return String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
    }

    function formatDateTime(value) {
      if (!value) return '—';
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return String(value);
      return String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0') + ' ' +
        String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
    }

    function timezoneShort(zone) {
      if (!zone) return '';
      const map = {
        'America/Los_Angeles': 'PT',
        'America/New_York': 'ET',
        'America/Chicago': 'CT',
        'America/Denver': 'MT',
        'Asia/Shanghai': 'CST',
        'Asia/Tokyo': 'JST',
        'Europe/London': 'UK',
        'UTC': 'UTC',
      };
      return map[zone] || zone;
    }

    function inferControlStatus(control, detailStatus) {
      if (control.running) return 'running';
      const reason = control.stop_reason;
      if (['manual_stop', 'user_stopped', 'stopped', 'external_exit', 'search_exhausted', 'max_new_follows'].includes(reason)) return 'stopped';
      if (['completed', 'rounds_done', 'rounds_completed'].includes(reason)) return 'completed';
      if (reason) return 'failed';
      if (['completed', 'stopped', 'failed'].includes(detailStatus)) return detailStatus;
      if (control.exit_code === 0) return 'completed';
      if ([-15, -9, 143, 137].includes(control.exit_code)) return 'stopped';
      if (control.exit_code != null) return 'failed';
      return 'idle';
    }

    async function buildRunRequest(settings, dryRun) {
      const body = {
        rounds: settings.rounds,
        max_checks: PER_ROUND,
        max_new_follows: settings.maxNewFollows,
        dry_run: dryRun,
      };
      // Hash the executing factory's UTF-8 source, independent of DSH batch wrappers and graph revisions.
      try {
        const source = Function.prototype.toString.call(panelFactory);
        const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(source));
        body.panel_revision = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
      } catch {
        // The run API also accepts clients without Web Crypto.
      }
      return body;
    }

    function stageFromResult(result) {
      if (result === 'round_start') return 'search';
      if (['micro_break', 'round_done', 'paused'].includes(result)) return 'cooldown';
      return /^(search|hover|follow|like|reply|cooldown)(?=:|$)/.exec(result)?.[1] || '';
    }

    function describeControlError(t, action, payload, statusCode) {
      const code = payload?.message || payload?.error;
      if (code) {
        const key = 'error.' + code;
        const label = t(key);
        if (label && label !== key) return label;
      }
      return t(action === 'stop' ? 'error.stopFailed' : 'error.startFailed', { detail: code || ('HTTP ' + statusCode) });
    }

    function statusInfo(key, t) {
      const map = {
        running: { cls: 'xwm-pill-running', label: 'status.running' },
        completed: { cls: 'xwm-pill-completed', label: 'status.completed' },
        stopped: { cls: 'xwm-pill-stopped', label: 'status.stopped' },
        failed: { cls: 'xwm-pill-failed', label: 'status.failed' },
        idle: { cls: 'xwm-pill-idle', label: 'status.idle' },
        disconnected: { cls: 'xwm-pill-disconnected', label: 'status.disconnected' },
      };
      const item = map[key] || map.idle;
      return { cls: item.cls, label: t(item.label) };
    }

    function statusColor(key) {
      if (key === 'running') return T.blue;
      if (key === 'completed') return T.green;
      if (key === 'stopped') return T.orange;
      if (key === 'failed' || key === 'disconnected') return T.red;
      return T.muted;
    }

    function actionKeyFromChinese(word) {
      if (word === '关注') return 'follow';
      if (word === '点赞') return 'like';
      if (word === '回复') return 'reply';
      return 'action';
    }

    function describeErrorCode(t, code) {
      if (!code) return '';
      let key = 'err.' + String(code);
      let text = t(key);
      if (text !== key) return text;
      key = 'stop.' + String(code);
      text = t(key);
      return text === key ? String(code) : text;
    }

    function describeStopReason(t, raw, stop) {
      if (raw === 'manual_stop' || raw === 'user_stopped') return t('stop.userStopped');
      if (raw === 'rounds_done' || raw === 'rounds_completed') return t('stop.roundsDone');
      if (raw === 'stopped') return t('status.stopped');
      if (raw) {
        const key = 'stop.' + raw;
        const label = t(key);
        if (label && label !== key) return label;
      }
      const match = /^(follow|like|reply)_failed:([^:]+)$/.exec(String(raw));
      if (match) {
        const key = match[1] === 'follow' ? 'stop.followFailed' : match[1] === 'like' ? 'stop.likeFailed' : 'stop.replyFailed';
        return t(key, { detail: describeErrorCode(t, match[2]) });
      }
      const simple = /^(follow|like|reply)_failed$/.exec(String(raw));
      if (simple) {
        const key = simple[1] === 'follow' ? 'stop.followFailed' : simple[1] === 'like' ? 'stop.likeFailed' : 'stop.replyFailed';
        const detail = stop?.action === simple[1] && (describeErrorCode(t, stop.errorCode) || stop.raw);
        return t(key, { detail: detail || '—' });
      }
      if (raw) return String(raw);
      if (stop) {
        const key = 'stop.' + (stop.action === 'follow' ? 'followFailed' : stop.action === 'like' ? 'likeFailed' : 'replyFailed');
        return t(key, { detail: describeErrorCode(t, stop.errorCode) || stop.raw });
      }
      return '';
    }

    function describeLogLine(t, line) {
      const raw = String(line || '').trim();
      if (!raw) return '';
      let match = /^STOP:\s*(关注|点赞|回复)\s+@([A-Za-z0-9_]+)\s+失败(?:（([^）]+)）)?/.exec(raw);
      if (match) {
        const key = match[1] === '关注' ? 'stop.followFailed' : match[1] === '点赞' ? 'stop.likeFailed' : 'stop.replyFailed';
        return t(key, { detail: describeErrorCode(t, match[3]) || raw });
      }
      if (/^CLEAN:/.test(raw)) return t('event.chromeClean');
      match = /^(关注|点赞|回复)(失败|跳过)：(.+)$/.exec(raw);
      if (match) return `${match[1]}${match[2]}：${describeErrorCode(t, match[3])}`;
      match = /^\[(\d+)\/(\d+)\]\s+@([A-Za-z0-9_]+):/.exec(raw);
      if (match) return t('event.checking', { handle: match[3] });
      if (raw === '已停止，不重试。') return t('event.stoppedNoRetry');
      if (/agent-desktop 权限 OK/.test(raw)) return t('event.permissionOk');
      match = /^==\s*(.+?)\s*==$/.exec(raw);
      if (match) return t('event.stage', { name: match[1] });
      return raw;
    }

    function parseRunLog(text) {
      const raw = String(text || '');
      const lines = raw.split(/\r?\n/).filter((line, index, all) => !(index === all.length - 1 && line === ''));
      const rows = [];
      let lastIndex = 0;
      let maxChecks = 0;
      let lastHandle = '';
      let stop = null;
      lines.forEach((line) => {
        let match = /^\[(\d+)\/(\d+)\]\s+@([A-Za-z0-9_]+):\s?(.*)$/.exec(line);
        if (match) {
          lastIndex = Number(match[1]) || lastIndex;
          maxChecks = Number(match[2]) || maxChecks;
          lastHandle = match[3];
          rows.push({
            index: Number(match[1]) || rows.length + 1,
            handle: match[3],
            tweet: match[4] || '',
            follow: 'unknown',
            like: 'unknown',
            reply: 'unknown',
            result: 'unknown',
            time: '',
            detail: '',
            replyText: '',
            attempt: null,
            source: 'log',
          });
        }
        match = /^STOP:\s*(关注|点赞|回复)\s+@([A-Za-z0-9_]+)\s+失败(?:（([^）]+)）)?/.exec(line);
        if (match) {
          stop = { action: actionKeyFromChinese(match[1]), handle: match[2], errorCode: match[3] || '', raw: line };
        }
      });
      if (stop) {
        for (let i = rows.length - 1; i >= 0; i -= 1) {
          if (String(rows[i].handle).toLowerCase() === String(stop.handle).toLowerCase()) {
            rows[i][stop.action] = 'failed';
            rows[i].result = 'failed';
            rows[i].detail = stop.errorCode;
            break;
          }
        }
      }
      const lastLine = stop ? stop.raw : (lines.length ? lines[lines.length - 1] : '');
      return { lines, rows, lastIndex, maxChecks, lastHandle, stop, lastLine };
    }

    function rowsFromActions(items, roundNo = null) {
      const rows = [];
      const indexByTarget = Object.create(null);
      const errorsByTarget = Object.create(null);
      const list = Array.isArray(items) ? items.filter((item) => roundNo == null || item?.round_no === roundNo).slice().sort((a, b) => {
        const aid = Number(a && a.id);
        const bid = Number(b && b.id);
        if (Number.isFinite(aid) && Number.isFinite(bid)) return aid - bid;
        const at = Date.parse(String((a && a.ts) || ''));
        const bt = Date.parse(String((b && b.ts) || ''));
        return (Number.isFinite(at) ? at : 0) - (Number.isFinite(bt) ? bt : 0);
      }) : [];
      for (const item of list) {
        if (!item || !item.target) continue;
        const key = String(item.target).toLowerCase();
        let row = indexByTarget[key];
        if (!row) {
          row = {
            index: rows.length + 1,
            handle: String(item.target),
            tweet: '',
            follow: 'unknown',
            like: 'unknown',
            reply: 'unknown',
            result: 'unknown',
            time: '',
            detail: '',
            replyText: '',
            attempt: null,
            source: 'actions',
          };
          indexByTarget[key] = row;
          errorsByTarget[key] = Object.create(null);
          rows.push(row);
        }
        const action = String(item.action || '');
        const status = String(item.status || '');
        if (action === 'follow' || action === 'like' || action === 'reply') {
          if (status === 'ok' || status === 'skipped' || status === 'failed') {
            row[action] = status;
            if (status === 'failed') errorsByTarget[key][action] = item.error_code || item.detail || '';
            else delete errorsByTarget[key][action];
          }
          if (action === 'reply') {
            row.replyText = status === 'ok' && item.reply_text ? String(item.reply_text) : '';
          }
        }
        if (!row.time && item.ts) row.time = item.ts;
        if (item.ts) row.time = item.ts;
        const attempt = numberOrNull(item.attempt);
        if (attempt != null && (row.attempt == null || attempt > row.attempt)) row.attempt = attempt;
      }
      for (const row of rows) {
        const key = row.handle.toLowerCase();
        const failedAction = ['follow', 'like', 'reply'].find((action) => row[action] === 'failed');
        row.detail = failedAction ? (errorsByTarget[key][failedAction] || '') : '';
        if (failedAction) row.result = 'failed';
        else if (row.follow === 'ok' || row.like === 'ok' || row.reply === 'ok') row.result = 'ok';
        else if (row.follow === 'skipped' || row.like === 'skipped' || row.reply === 'skipped') row.result = 'skipped';
      }
      return rows;
    }

    // ---------------------------------------------------------------------
    // Data hooks
    // ---------------------------------------------------------------------
    function useStatusFeed() {
      const [state, setState] = useState({ loading: true, mode: 'legacy', data: null, error: '' });
      const requestId = useRef(0);
      const refreshing = useRef(false);
      const refresh = useCallback(async (poll = false) => {
        if (poll && refreshing.current) return;
        const id = ++requestId.current;
        refreshing.current = true;
        try {
          try {
            const res = await fetch(STATUS_V2_ENDPOINT, { cache: 'no-store', signal: AbortSignal.timeout(2000) });
            if (res.ok) {
              const data = await res.json();
              if (data && data.ok === true && data.run) {
                if (id === requestId.current) setState({ loading: false, mode: 'v2', data, error: '' });
                return true;
              }
            }
          } catch {
            // /status/v2 is optional. Fall through to the legacy endpoint.
          }
          const res = await fetch(STATUS_ENDPOINT, { cache: 'no-store', signal: AbortSignal.timeout(2000) });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const data = await res.json();
          if (id === requestId.current) setState({ loading: false, mode: 'legacy', data, error: '' });
          return true;
        } catch (err) {
          if (id === requestId.current) setState((prev) => ({ ...prev, loading: false, error: String(err) }));
          return false;
        } finally {
          if (id === requestId.current) refreshing.current = false;
        }
      }, []);
      useEffect(() => {
        refresh();
        const timer = setInterval(() => refresh(true), STATUS_POLL_MS);
        return () => { requestId.current += 1; clearInterval(timer); };
      }, [refresh]);
      return { ...state, refresh };
    }

    function useControlStatus() {
      const [state, setState] = useState({ loading: true, connected: false, control: null });
      const requestId = useRef(0);
      const refreshing = useRef(false);
      const adopt = useCallback((control) => {
        if (!control) return;
        requestId.current += 1;
        refreshing.current = false;
        setState({ loading: false, connected: true, control });
      }, []);
      const refresh = useCallback(async (poll = false) => {
        if (poll && refreshing.current) return;
        const id = ++requestId.current;
        refreshing.current = true;
        try {
          const res = await fetch(CONTROL_STATUS_ENDPOINT, { cache: 'no-store', signal: AbortSignal.timeout(1500) });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const data = await res.json();
          if (!data || data.ok !== true || !data.control) throw new Error('invalid response');
          if (id === requestId.current) setState({ loading: false, connected: true, control: data.control });
          return data.control;
        } catch (err) {
          if (id === requestId.current) setState((prev) => ({ loading: false, connected: false, control: prev.control }));
          return null;
        } finally {
          if (id === requestId.current) refreshing.current = false;
        }
      }, []);
      useEffect(() => {
        refresh();
        const timer = setInterval(() => refresh(true), CONTROL_POLL_MS);
        return () => { requestId.current += 1; clearInterval(timer); };
      }, [refresh]);
      return { ...state, refresh, adopt };
    }

    function useOptionalEndpoint(url, intervalMs, enabled, pagination) {
      const [state, setState] = useState({ loading: true, data: null, error: '' });
      const requestId = useRef(0);
      const refreshing = useRef(false);
      const pageParameter = pagination?.parameter || '';
      const pageField = pagination?.field || '';
      const refresh = useCallback(async (poll = false) => {
        if (!enabled || (poll && refreshing.current)) return;
        const id = ++requestId.current;
        refreshing.current = true;
        try {
          let data = null;
          let items = [];
          let nextUrl = url;
          const cursors = new Set();
          for (let page = 0; page < 100; page += 1) {
            const res = await fetch(nextUrl, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const payload = await res.json();
            if (!payload || payload.ok !== true) throw new Error('invalid response');
            if (!pageParameter) {
              data = payload;
              break;
            }
            if (!Array.isArray(payload.items)) throw new Error('invalid response');
            if (page === 0) data = payload;
            items = items.concat(payload.items);
            const cursor = payload[pageField];
            if (cursor == null || cursor === '') break;
            const key = String(cursor);
            if (cursors.has(key)) throw new Error('repeated pagination cursor');
            cursors.add(key);
            const next = new URL(url);
            next.searchParams.set(pageParameter, key);
            nextUrl = next.href;
            if (page === 99) throw new Error('pagination limit exceeded');
          }
          if (id === requestId.current) {
            setState({ loading: false, data: pageParameter && data ? { ...data, items } : data, error: '' });
          }
          return true;
        } catch (err) {
          if (id === requestId.current) setState({ loading: false, data: null, error: String(err) });
          return false;
        } finally {
          if (id === requestId.current) refreshing.current = false;
        }
      }, [url, enabled, pageParameter, pageField]);
      useEffect(() => {
        setState({ loading: enabled, data: null, error: '' });
        if (!enabled) return () => { requestId.current += 1; refreshing.current = false; };
        void refresh(true);
        const timer = setInterval(() => { void refresh(true); }, intervalMs || OPTIONAL_POLL_MS);
        return () => { requestId.current += 1; refreshing.current = false; clearInterval(timer); };
      }, [url, intervalMs, enabled, refresh]);
      return { ...state, refresh };
    }

    function useNow(active) {
      const [now, setNow] = useState(() => Date.now());
      useEffect(() => {
        if (!active) return undefined;
        setNow(Date.now());
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
      }, [active]);
      return now;
    }

    // ---------------------------------------------------------------------
    // View model
    // ---------------------------------------------------------------------
    function buildViewModel(input) {
      const { statusFeed, control, controlConnected, actionsData, runsData, pendingData, now } = input;
      const mode = statusFeed.mode;
      const payload = statusFeed.data;
      const legacy = mode !== 'v2';
      const workflow = payload && payload.workflow ? payload.workflow : {};
      const v2Snapshot = !legacy ? payload?.run : null;
      const controlRunId = controlConnected ? control?.run_id : '';
      // A control transition can arrive before the next v2 poll. Keep its run details together.
      const v2run = !controlRunId || controlRunId === v2Snapshot?.run_id ? v2Snapshot : null;
      const runControl = !v2run?.run_id || control?.run_id === v2run.run_id ? control : null;
      // A disconnected controller can still have confirmed that this same run ended.
      const v2BehindControl = v2run?.run_id && v2run.status === 'running' && runControl?.running === false;
      const currentControl = controlConnected || v2BehindControl ? runControl : null;
      const runId = v2run?.run_id || runControl?.run_id || '';
      const checkpoint = workflow.connect || {};
      const connect = checkpoint.run_id && runId && checkpoint.run_id !== runId ? {} : checkpoint;
      const log = parseRunLog(runControl?.log_tail);
      const v2counts = v2run ? (payload.counts || {}) : null;
      const v2today = !legacy && payload ? (payload.today || {}) : null;
      const v2safety = !legacy && payload ? (payload.safety || {}) : null;

      const runStatus = currentControl ? inferControlStatus(currentControl, v2run?.status) : (v2run?.status || 'idle');
      const status = controlConnected ? runStatus : 'disconnected';
      const running = runStatus === 'running';
      const startedAt = currentControl?.started_at || v2run?.started_at || runControl?.started_at;
      const endedAt = running ? null : currentControl?.ended_at || v2run?.ended_at || runControl?.ended_at;
      const startMs = parseTime(startedAt);
      const endMs = parseTime(endedAt);

      let elapsed = numberOrNull(v2run?.elapsed_seconds);
      if (running && startMs != null) elapsed = Math.max(0, Math.round((now - startMs) / 1000));
      else if ((elapsed == null || currentControl?.ended_at) && startMs != null && endMs != null) {
        elapsed = Math.max(0, Math.round((endMs - startMs) / 1000));
      }

      const rawMode = v2run?.mode || (runControl?.dry_run ? 'dry-run' : 'execute');
      const runMode = ['dry-run', 'dry_run', 'dry'].includes(rawMode) ? 'dry-run' : 'execute';
      const maxChecks = numberOrNull(v2run?.max_checks) || numberOrNull(runControl?.max_checks) || log.maxChecks || null;
      const v2Checked = numberOrNull(v2run?.checked);
      const totalChecked = numberOrNull(v2run?.total_checked);
      const totalPlanned = numberOrNull(v2run?.total_planned);
      // The status service has no stored dry-run counts and returns zero placeholders.
      const dryProgressUnavailable = runMode === 'dry-run' && !!(runId || startedAt) && !(v2Checked > 0 || totalChecked > 0);
      const checked = dryProgressUnavailable ? null : v2Checked ?? numberOrNull(connect.checked);
      const roundIndex = numberOrNull(v2run?.round_index) ?? numberOrNull(connect.round_index);
      const roundsPlanned = numberOrNull(v2run?.rounds_planned) ?? numberOrNull(runControl?.rounds);
      const totalProgress = dryProgressUnavailable || (totalChecked == null && totalPlanned == null)
        ? null : formatProgress(totalChecked, totalPlanned);
      // Older v2 servers report targets with action records in checked.
      const legacyTargets = !dryProgressUnavailable && v2Checked != null && totalProgress == null;
      const roundMax = !legacyTargets && checked != null && maxChecks > 0 && checked <= maxChecks ? maxChecks : null;
      let roundLabel = roundMax == null ? 'progress.legacy' : 'progress.round';
      if (legacyTargets) roundLabel = 'progress.recordedTargets';
      if (dryProgressUnavailable) roundLabel = 'progress.dryUnavailable';

      let eta = running ? numberOrNull(v2run?.eta_seconds) : null;
      if (eta == null && legacy && running && checked > 0 && elapsed != null && maxChecks > checked) {
        eta = Math.round((elapsed / checked) * (maxChecks - checked));
      }

      const counts = {
        followOk: v2counts ? numberOrNull(v2counts.follow_ok) : numberOrNull(connect.new_follows),
        likeOk: v2counts ? numberOrNull(v2counts.like_ok) : numberOrNull(connect.likes),
        replyOk: v2counts ? numberOrNull(v2counts.reply_ok) : numberOrNull(connect.replies),
        failed: v2counts ? numberOrNull(v2counts.failed) : (log.stop ? 1 : null),
        skipped: v2counts ? numberOrNull(v2counts.skipped) : null,
      };

      const todaySource = v2today || (workflow.actions || {});
      const today = {
        timezone: v2today ? (v2today.timezone || '') : '',
        follow: numberOrNull(todaySource.follow),
        like: numberOrNull(todaySource.like),
        reply: numberOrNull(todaySource.reply),
        failed: v2today ? numberOrNull(v2today.failed) : null,
        skipped: v2today ? numberOrNull(v2today.skipped) : null,
        legacy: !v2today,
      };

      const safety = v2safety ? {
        chromeClean: v2safety.chrome_clean,
        chromeCheckedAt: v2safety.chrome_checked_at || '',
        platformAlerts: numberOrNull(v2safety.platform_alerts),
        egress: v2safety.egress || '',
      } : {
        chromeClean: workflow.chrome_clean == null ? null : !!workflow.chrome_clean,
        chromeCheckedAt: '',
        platformAlerts: null,
        egress: '',
      };

      const stopReasonRaw = running ? '' : currentControl?.stop_reason || v2run?.stop_reason || '';
      const lastEvent = v2run && payload.last_event
        ? { text: payload.last_event.text || '', raw: '', level: payload.last_event.level || '', ts: payload.last_event.ts || '' }
        : { text: '', raw: log.lastLine || '', level: /error|失败|异常|traceback|stop/i.test(log.lastLine || '') ? 'error' : '', ts: '' };

      const currentTarget = v2run ? (v2run.current_target || '') : (connect.last_handle || log.lastHandle || '');
      const stage = running ? stageFromResult(v2run?.last_result ?? connect.last_result)
        || v2run?.stage || (legacy && log.lastIndex ? 'running' : '') : '';

      const returnedActions = actionsData && Array.isArray(actionsData.items) ? actionsData.items : null;
      const actionItems = returnedActions && runId
        ? returnedActions.filter((item) => item && (!item.run_id || item.run_id === runId))
        : returnedActions;
      const roundNumbers = actionItems
        ? actionItems.map((item) => numberOrNull(item.round_no)).filter((value) => value != null)
        : [];
      const latestRoundNo = roundNumbers.length ? Math.max(...roundNumbers) : null;
      let rows = [];
      let rowSource = 'none';
      if (actionItems && actionItems.length) {
        rows = rowsFromActions(actionItems, latestRoundNo);
        rowSource = 'actions';
      } else if (actionItems) {
        rowSource = 'actions';
      } else if (log.rows.length) {
        rows = log.rows;
        rowSource = 'log';
        if (connect.updated_at && rows.length) {
          rows = rows.slice();
          rows[rows.length - 1] = { ...rows[rows.length - 1], time: connect.updated_at };
        }
      }

      const replyAudit = actionItems ? actionItems
        .filter((item) => item.action === 'reply' && item.status === 'ok' && item.reply_text)
        .slice()
        .sort((a, b) => (Number(b.id) - Number(a.id)) || (Date.parse(String(b.ts || '')) - Date.parse(String(a.ts || ''))))
        .map((item) => ({
          id: item.id, time: item.ts || '', handle: String(item.target || ''), text: String(item.reply_text), result: 'ok',
        })) : null;

      const runs = runsData && Array.isArray(runsData.items) ? runsData.items
        .filter((run) => run && run.mode !== 'dry-run' && run.mode !== 'dry_run')
        .map((run) => ({
          ...run,
          checkedProgress: formatProgress(numberOrNull(run.total_checked) ?? numberOrNull(run.checked), numberOrNull(run.total_planned)),
        })) : null;
      const pendingItems = pendingData && Array.isArray(pendingData.items) ? pendingData.items : null;
      const pendingSummary = !legacy && payload && payload.pending &&
        (payload.pending.count != null || payload.pending.failed != null || payload.pending.never_attempted != null)
        ? payload.pending
        : null;

      const blockers = [];
      if (legacy) blockers.push('GET /status/v2');
      if (!actionsData) blockers.push('GET /actions');
      if (!runsData) blockers.push('GET /runs');
      if (!pendingData) blockers.push('GET /pending');

      return {
        mode,
        payload,
        account: (payload && payload.account) || '',
        status,
        runStatus,
        running,
        startedAt,
        endedAt,
        elapsed,
        eta,
        checked,
        roundMax,
        roundLabel,
        dryProgressUnavailable,
        roundProgress: formatProgress(checked, roundMax),
        totalProgress,
        roundsPlanned,
        roundIndex,
        currentTarget,
        stage,
        counts,
        today,
        safety,
        stopReasonRaw,
        lastEvent,
        runMode,
        runId,
        backendRevision: currentControl?.backend_revision || v2run?.backend_revision || '',
        panelRevision: currentControl?.panel_revision || v2run?.panel_revision || '',
        exitCode: runControl?.exit_code ?? null,
        rows,
        rowSource,
        replyAudit,
        runs,
        runsAvailable: !!runsData,
        pendingItems,
        pendingSummary,
        pendingAvailable: !!pendingData,
        blockers,
        log,
        runLogLines: log.lines,
        dataUpdatedAt: payload ? (payload.updated_at || payload.generated_at || '') : '',
        dataAge: payload && numberOrNull(payload.data_age_seconds) != null ? numberOrNull(payload.data_age_seconds) : null,
      };
    }

    // ---------------------------------------------------------------------
    // Primitive components
    // ---------------------------------------------------------------------
    function Button({ children, onClick, disabled, variant, title, ariaLabel, small }) {
      return h('button', {
        type: 'button',
        className: classNames('xwm-btn', 'xwm-btn-' + (variant || 'secondary'), small ? 'xwm-btn-small' : null),
        onClick,
        disabled: !!disabled,
        title: title || undefined,
        'aria-label': ariaLabel || undefined,
      }, children);
    }

    function StatusPill({ status, failures = 0, t }) {
      const warning = status === 'completed' && failures > 0;
      const info = statusInfo(status, t);
      const color = warning ? T.orange : statusColor(status);
      return h('span', { className: classNames('xwm-pill', warning ? 'xwm-pill-stopped' : info.cls) },
        h('span', { className: 'xwm-pill-dot', style: { background: color } }),
        warning ? t('status.completedWithFailures', { count: failures }) : info.label
      );
    }

    function MiniStat({ label, value }) {
      return h('div', { className: 'xwm-metric' },
        h('span', { className: 'xwm-metric-label' }, label),
        h('span', { className: 'xwm-metric-value' }, String(value == null || value === '' ? '—' : value))
      );
    }

    function InfoRow({ label, value, title }) {
      return h('div', { className: 'xwm-info-row' },
        h('span', { className: 'xwm-info-label' }, label),
        h('span', { className: 'xwm-info-value', title: title || undefined }, value == null || value === '' ? '—' : value)
      );
    }

    function SafetyRow({ label, value, color }) {
      return h('div', { className: 'xwm-safety-row' },
        h('span', { className: 'xwm-safety-label' }, label),
        h('span', { className: 'xwm-safety-value' },
          h('span', { className: 'xwm-state-dot', style: { background: color || T.borderStrong } }),
          value
        )
      );
    }

    function ActionMark({ status, t }) {
      const map = { ok: '✓', failed: '✗', skipped: t('table.result.skipped'), running: '…', unknown: '—' };
      return h('span', { className: 'xwm-action xwm-action-' + (status || 'unknown') }, map[status] || '—');
    }

    function ResultLabel({ status, t }) {
      const map = {
        ok: 'table.result.ok',
        failed: 'table.result.failed',
        skipped: 'table.result.skipped',
        running: 'table.result.running',
        unknown: 'table.result.unknown',
      };
      return h('span', { className: 'xwm-result xwm-result-' + (status || 'unknown') }, t(map[status] || map.unknown));
    }

    // ---------------------------------------------------------------------
    // Progress (sticky)
    // ---------------------------------------------------------------------
    function ProgressPanel({ vm, t }) {
      const percent = vm.roundMax == null || vm.checked == null ? null : Math.min(100, Math.round((vm.checked / vm.roundMax) * 100));
      const fillClass = vm.runStatus === 'failed' ? ' is-failed'
        : vm.runStatus === 'completed' && vm.counts.failed > 0 ? ' is-stopped'
          : vm.runStatus === 'completed' ? ' is-done' : vm.runStatus === 'stopped' ? ' is-stopped' : '';
      const stageKey = vm.stage ? 'stage.' + vm.stage : '';
      const stageText = stageKey && t(stageKey) !== stageKey ? t(stageKey) : '';
      const currentLabel = vm.currentTarget
        ? t(vm.running ? 'progress.current' : 'progress.lastTarget', { handle: vm.currentTarget })
        : (vm.running ? t('progress.waiting') : t('progress.noTarget'));
      const eventText = vm.lastEvent.text || describeLogLine(t, vm.lastEvent.raw) || '—';
      return h('div', { className: 'xwm-progress-card' },
        h('div', { className: 'xwm-progress-top' },
          h('div', { className: 'xwm-progress-line' },
            h('span', { className: 'xwm-progress-numbers' }, t(vm.roundLabel, { progress: vm.roundProgress })),
            percent != null ? h('span', { className: 'xwm-progress-pct' }, t('progress.percent', { percent })) : null,
            vm.totalProgress != null ? h('span', { className: 'xwm-card-sub' }, t('progress.total', { progress: vm.totalProgress })) : null
          ),
          h('div', { className: 'xwm-progress-line' },
            h('strong', null, currentLabel),
            stageText ? h('span', { className: 'xwm-card-sub' }, '· ' + stageText) : null
          )
        ),
        percent != null ? h('div', {
          className: 'xwm-progress-track', role: 'progressbar', 'aria-label': t('progress.roundLabel'),
          'aria-valuemin': 0, 'aria-valuemax': vm.roundMax, 'aria-valuenow': Math.min(vm.checked, vm.roundMax),
        }, h('div', { className: 'xwm-progress-fill' + fillClass, style: { width: percent + '%' } })) : null,
        h('div', { className: 'xwm-metrics' },
          h(MiniStat, { label: t('progress.metric.follow'), value: vm.counts.followOk }),
          h(MiniStat, { label: t('progress.metric.like'), value: vm.counts.likeOk }),
          h(MiniStat, { label: t('progress.metric.reply'), value: vm.counts.replyOk }),
          h(MiniStat, { label: t('progress.metric.failed'), value: vm.counts.failed }),
          h(MiniStat, { label: t('progress.metric.skipped'), value: vm.counts.skipped })
        ),
        h('div', { className: 'xwm-event', title: eventText },
          h('span', { className: 'xwm-event-dot' + (vm.lastEvent.level === 'error' ? ' is-error' : '') }),
          h('span', { className: 'xwm-event-text' }, t('progress.lastEventLine', { text: eventText }))
        )
      );
    }

    // ---------------------------------------------------------------------
    // Target table + drawer
    // ---------------------------------------------------------------------
    function TargetTable({ vm, t, maxRows, failedOnly, onViewAll, showViewAll }) {
      const [expandedKey, setExpandedKey] = useState('');
      const [filterFailed, setFilterFailed] = useState(false);
      const effectiveFailedOnly = failedOnly || filterFailed;
      let rows = vm.rows || [];
      if (effectiveFailedOnly) rows = rows.filter((row) => row.result === 'failed');
      const totalBeforeSlice = rows.length;
      if (maxRows && rows.length > maxRows) rows = rows.slice(-maxRows);

      let empty = null;
      if (!vm.rows || vm.rows.length === 0) {
        if (vm.rowSource === 'none') {
          empty = h('div', { className: 'xwm-empty' },
            h('strong', null, t('table.empty.none')),
            h('span', null, t('table.empty.noneHint'))
          );
        } else {
          empty = h('div', { className: 'xwm-empty' }, vm.rowSource === 'actions' ? t('table.empty.actions') : t('table.empty.log'));
        }
      } else if (rows.length === 0) {
        empty = h('div', { className: 'xwm-empty' }, t('table.empty.filtered'));
      }

      return h('div', null,
        h('div', { className: 'xwm-card' },
          h('div', { className: 'xwm-card-head' },
            h('div', { className: 'xwm-card-title' },
              t('table.title'),
              h('span', { className: 'xwm-card-sub' }, maxRows ? t('table.meta', { total: vm.rows.length, shown: Math.min(maxRows, totalBeforeSlice) }) : t('table.metaAll', { total: vm.rows.length }))
            ),
            h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
              h('div', { className: 'xwm-filter' },
                h('button', { type: 'button', className: !filterFailed ? 'is-active' : '', onClick: () => setFilterFailed(false) }, t('table.filterAll')),
                h('button', { type: 'button', className: filterFailed ? 'is-active' : '', onClick: () => setFilterFailed(true) }, t('table.filterFailed'))
              ),
              showViewAll ? h(Button, { variant: 'secondary', small: true, onClick: onViewAll, disabled: !vm.rows.length }, t('button.viewAll')) : null
            )
          ),
          vm.rowSource === 'log' ? h('div', { className: 'xwm-card-body', style: { paddingBottom: 0 } },
            h('div', { className: 'xwm-card-sub' }, t('table.logHint'))
          ) : null,
          h('div', { className: 'xwm-table-wrap' },
            h('div', { className: 'xwm-table-head', role: 'row' },
              h('span', { className: 'xwm-tcell', role: 'columnheader' }, t('table.col.index')),
              h('span', { className: 'xwm-tcell', role: 'columnheader' }, t('table.col.account')),
              h('span', { className: 'xwm-tcell', role: 'columnheader' }, t('table.col.follow')),
              h('span', { className: 'xwm-tcell', role: 'columnheader' }, t('table.col.like')),
              h('span', { className: 'xwm-tcell', role: 'columnheader' }, t('table.col.reply')),
              h('span', { className: 'xwm-tcell', role: 'columnheader' }, t('table.col.result')),
              h('span', { className: 'xwm-tcell xwm-col-time', role: 'columnheader' }, t('table.col.time'))
            ),
            empty || rows.map((row) => {
              const key = row.index + '-' + row.handle;
              const expanded = expandedKey === key;
              return h('div', { key },
                h('div', {
                  className: classNames('xwm-trow', row.result === 'failed' ? 'is-failed' : null, expanded ? 'is-expanded' : null),
                  role: 'row',
                  tabIndex: 0,
                  'aria-expanded': expanded,
                  onClick: () => setExpandedKey(expanded ? '' : key),
                  onKeyDown: (event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setExpandedKey(expanded ? '' : key);
                    }
                  },
                },
                  h('span', { className: 'xwm-tcell xwm-index' }, '#' + row.index),
                  h('span', { className: 'xwm-tcell xwm-account-cell', title: '@' + row.handle }, '@' + row.handle),
                  h('span', { className: 'xwm-tcell' }, h(ActionMark, { t, status: row.follow })),
                  h('span', { className: 'xwm-tcell' }, h(ActionMark, { t, status: row.like })),
                  h('span', { className: 'xwm-tcell' }, h(ActionMark, { t, status: row.reply })),
                  h('span', { className: 'xwm-tcell' }, h(ResultLabel, { status: row.result, t })),
                  h('span', { className: 'xwm-tcell xwm-time xwm-col-time' }, row.time ? formatClock(row.time) : '—')
                ),
                expanded ? h('div', { className: 'xwm-row-detail' },
                  h('div', { className: 'xwm-detail-grid' },
                    row.tweet ? h('div', { className: 'xwm-detail-block' },
                      h('div', { className: 'xwm-detail-label' }, t('table.detail.tweet')),
                      h('div', { className: 'xwm-detail-value' }, row.tweet)
                    ) : null,
                    row.replyText ? h('div', { className: 'xwm-detail-block' },
                      h('div', { className: 'xwm-detail-label' }, t('table.detail.reply')),
                      h('div', { className: 'xwm-detail-value' }, row.replyText)
                    ) : null,
                    row.detail ? h('div', { className: 'xwm-detail-block' },
                      h('div', { className: 'xwm-detail-label' }, t('table.detail.error')),
                      h('div', { className: 'xwm-detail-value' }, describeErrorCode(t, row.detail) || row.detail)
                    ) : null,
                    row.attempt != null ? h('div', { className: 'xwm-detail-block' },
                      h('div', { className: 'xwm-detail-label' }, t('table.detail.attempt')),
                      h('div', { className: 'xwm-detail-value' }, String(row.attempt))
                    ) : null,
                    h('div', { className: 'xwm-detail-block' },
                      h('div', { className: 'xwm-detail-label' }, t('table.detail.time')),
                      h('div', { className: 'xwm-detail-value' }, row.time ? formatDateTime(row.time) : '—')
                    )
                  )
                ) : null
              );
            })
          )
        )
      );
    }

    function ViewAllDrawer({ vm, t, onClose }) {
      useEffect(() => {
        const onKey = (event) => { if (event.key === 'Escape') onClose(); };
        document.addEventListener('keydown', onKey);
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
          document.removeEventListener('keydown', onKey);
          document.body.style.overflow = previous;
        };
      }, [onClose]);
      return ReactDOM.createPortal(
        h('div', { className: 'xwm-drawer-overlay', onMouseDown: (event) => { if (event.target === event.currentTarget) onClose(); } },
          h('div', { className: 'xwm-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('table.allTitle', { total: vm.rows.length }) },
            h('div', { className: 'xwm-drawer-head' },
              h('div', { className: 'xwm-dialog-title' }, t('table.allTitle', { total: vm.rows.length })),
              h(Button, { variant: 'secondary', small: true, onClick: onClose }, t('button.close'))
            ),
            h('div', { className: 'xwm-drawer-body' },
              h(TargetTable, { vm, t, maxRows: null, showViewAll: false })
            )
          )
        ),
        document.body
      );
    }

    // ---------------------------------------------------------------------
    // Right column cards
    // ---------------------------------------------------------------------
    function PendingCard({ vm, t, onCopy }) {
      const [showAll, setShowAll] = useState(false);
      const items = vm.pendingItems || [];
      const summary = vm.pendingSummary;
      const failed = items.filter((item) => item.state === 'failed');
      const never = items.filter((item) => item.state === 'never_attempted');
      const visibleFailed = showAll ? failed : failed.slice(0, 3);
      const visibleNever = showAll ? never : never.slice(0, 3);
      const count = summary && summary.count != null ? summary.count : (vm.pendingAvailable ? items.length : null);
      const failedCount = summary && summary.failed != null ? summary.failed : failed.length;
      const neverCount = summary && summary.never_attempted != null ? summary.never_attempted : never.length;
      return h('div', { className: 'xwm-card' },
        h('div', { className: 'xwm-card-head' },
          h('div', { className: 'xwm-card-title' }, t('pending.title'),
            count != null ? h('span', { className: 'xwm-card-sub' }, String(count)) : null
          ),
          items.length > 6 ? h(Button, { variant: 'secondary', small: true, onClick: () => setShowAll(!showAll) },
            t(showAll ? 'button.collapse' : 'button.viewAll')) : null
        ),
        h('div', { className: 'xwm-card-body' },
          !vm.pendingAvailable && !summary ? h('div', { className: 'xwm-empty', style: { padding: '12px 8px' } }, t('pending.unavailable')) : null,
          vm.pendingAvailable && !items.length ? h('div', { className: 'xwm-empty', style: { padding: '12px 8px' } }, t('pending.empty')) : null,
          summary && !vm.pendingAvailable && count !== 0 ? h('div', { className: 'xwm-empty', style: { padding: '12px 8px' } }, t('pending.countOnly', { count: count == null ? '—' : count })) : null,
          summary && !vm.pendingAvailable && count === 0 ? h('div', { className: 'xwm-empty', style: { padding: '12px 8px' } }, t('pending.empty')) : null,
          count != null && items.length < count ? h('div', { className: 'xwm-card-sub', style: { marginBottom: 10 } },
            t('pending.loaded', { loaded: items.length })) : null,
          failed.length ? h('div', null,
            h('div', { className: 'xwm-subsection-title' }, t('pending.failed', { count: failedCount })),
            visibleFailed.map((item, index) => h('div', { className: 'xwm-pending-item', key: 'f-' + index },
              h('div', { className: 'xwm-pending-main' },
                h('div', { className: 'xwm-pending-handle' }, '@' + item.handle),
                h('div', { className: 'xwm-pending-meta' },
                  (item.last_error ? describeErrorCode(t, item.last_error) : t('common.unknown')) +
                  (item.reply_attempts != null ? ' · ' + t('pending.attempts', { count: item.reply_attempts }) : '') +
                  (item.followed_at ? ' · ' + t('pending.followedAt', { time: formatClock(item.followed_at) }) : '')
                )
              ),
              h(Button, { variant: 'ghost', small: true, onClick: () => onCopy(item.handle) }, t('button.copy', { handle: item.handle }))
            ))
          ) : null,
          never.length ? h('div', { style: { marginTop: failed.length ? 10 : 0 } },
            h('div', { className: 'xwm-subsection-title' }, t('pending.never', { count: neverCount })),
            visibleNever.map((item, index) => h('div', { className: 'xwm-pending-item', key: 'n-' + index },
              h('div', { className: 'xwm-pending-main' },
                h('div', { className: 'xwm-pending-handle' }, '@' + item.handle),
                h('div', { className: 'xwm-pending-meta' },
                  h('span', { className: 'xwm-pending-state' }, t('pending.state.never_attempted')),
                  item.followed_at ? ' · ' + t('pending.followedAt', { time: formatClock(item.followed_at) }) : null
                )
              ),
              h(Button, { variant: 'ghost', small: true, onClick: () => onCopy(item.handle) }, t('button.copy', { handle: item.handle }))
            ))
          ) : null
        )
      );
    }

    function RunInfoCard({ vm, t }) {
      const mode = vm.runMode === 'dry-run' ? t('run.mode.dry') : t('run.mode.execute');
      return h('div', { className: 'xwm-card' },
        h('div', { className: 'xwm-card-head' },
          h('div', { className: 'xwm-card-title' }, t('run.title'))
        ),
        h('div', { className: 'xwm-card-body' },
          h(InfoRow, { label: t('run.mode'), value: t('run.modeRounds', { mode, rounds: vm.roundsPlanned == null ? '—' : vm.roundsPlanned }) }),
          h(InfoRow, { label: t('run.time'), value: t('run.timeRange', { start: formatClock(vm.startedAt), end: vm.running ? t('run.notEnded') : formatClock(vm.endedAt), duration: formatDuration(vm.elapsed) }) }),
          h(InfoRow, { label: t('run.checked'), value: t('run.checkedExit', {
            progress: vm.dryProgressUnavailable ? t(vm.roundLabel) : vm.totalProgress ?? vm.roundProgress,
            code: valueOr(vm.exitCode),
          }) }),
          h(InfoRow, { label: t('run.stopReason'), value: vm.running ? '—' : describeStopReason(t, vm.stopReasonRaw, vm.log.stop) || '—' }),
          vm.runId ? h(InfoRow, { label: t('run.id'), value: vm.runId }) : null,
          vm.runId ? h(InfoRow, { label: t('run.backendRevision'), value: vm.backendRevision || t('run.revisionMissing') }) : null,
          vm.runId ? h(InfoRow, { label: t('run.panelRevision'), value: vm.panelRevision || t('run.revisionMissing') }) : null
        )
      );
    }

    function SafetyCard({ vm, t }) {
      const safety = vm.safety;
      const clean = safety.chromeClean;
      const browserText = clean === true ? t('safety.clean') : clean === false ? t('safety.abnormal') : t('safety.unchecked');
      const browserColor = clean === true ? T.green : clean === false ? T.red : T.orange;
      const alerts = safety.platformAlerts;
      const alertsText = alerts == null ? t('safety.alertsUnknown') : String(alerts);
      const alertsColor = alerts == null ? T.orange : alerts > 0 ? T.red : T.green;
      const egressText = !safety.egress || safety.egress === 'unchecked' ? t('safety.egressUnchecked') : String(safety.egress);
      const egressColor = safety.egress && safety.egress !== 'unchecked' ? T.green : T.orange;
      const zone = vm.today.timezone || '';
      return h('div', { className: 'xwm-card' },
        h('div', { className: 'xwm-card-head' },
          h('div', { className: 'xwm-card-title' }, t('safety.title')),
          vm.today.timezone ? h('span', { className: 'xwm-card-sub' }, timezoneShort(vm.today.timezone)) : null
        ),
        h('div', { className: 'xwm-card-body' },
          h(SafetyRow, { label: t('safety.browser'), value: browserText + (safety.chromeCheckedAt ? ' · ' + formatClock(safety.chromeCheckedAt) : ''), color: browserColor }),
          h(SafetyRow, { label: t('safety.alerts'), value: alertsText, color: alertsColor }),
          h(SafetyRow, { label: t('safety.egress'), value: egressText, color: egressColor }),
          h(SafetyRow, { label: t('safety.timezone'), value: zone ? zone : t('safety.timezoneUnknown'), color: zone ? T.green : T.orange }),
          h('div', { style: { marginTop: 12 } },
            h('div', { className: 'xwm-subsection-title' }, t('safety.today') + ' · ' + (vm.today.legacy ? t('safety.todayHintLegacy') : t('safety.todayHint'))),
            h('div', { className: 'xwm-today' },
              h('div', { className: 'xwm-today-cell' }, h('span', { className: 'xwm-today-label' }, t('safety.today.follow')), h('span', { className: 'xwm-today-value' }, valueOr(vm.today.follow))),
              h('div', { className: 'xwm-today-cell' }, h('span', { className: 'xwm-today-label' }, t('safety.today.like')), h('span', { className: 'xwm-today-value' }, valueOr(vm.today.like))),
              h('div', { className: 'xwm-today-cell' }, h('span', { className: 'xwm-today-label' }, t('safety.today.reply')), h('span', { className: 'xwm-today-value' }, valueOr(vm.today.reply))),
              h('div', { className: 'xwm-today-cell' }, h('span', { className: 'xwm-today-label' }, t('safety.today.failed')), h('span', { className: 'xwm-today-value' }, valueOr(vm.today.failed))),
              h('div', { className: 'xwm-today-cell' }, h('span', { className: 'xwm-today-label' }, t('safety.today.skipped')), h('span', { className: 'xwm-today-value' }, valueOr(vm.today.skipped)))
            )
          )
        )
      );
    }

    // ---------------------------------------------------------------------
    // P1: run history / reply audit
    // ---------------------------------------------------------------------
    function RunResultLabel({ status, t }) {
      const map = {
        completed: { text: 'status.completed', cls: 'xwm-result-ok' },
        failed: { text: 'status.failed', cls: 'xwm-result-failed' },
        stopped: { text: 'status.stopped', cls: 'xwm-result-skipped' },
        running: { text: 'status.running', cls: 'xwm-result-running' },
        idle: { text: 'table.result.unknown', cls: 'xwm-result-unknown' },
      };
      const item = map[status] || map.idle;
      return h('span', { className: 'xwm-result ' + item.cls }, t(item.text));
    }

    function RunHistoryCard({ vm, t }) {
      const runs = vm.runs;
      return h('div', { className: 'xwm-card', style: { marginTop: 14 } },
        h('div', { className: 'xwm-card-head' },
          h('div', { className: 'xwm-card-title' }, t('history.title'), h('span', { className: 'xwm-card-sub' }, t('history.subtitle')))
        ),
        h('div', { className: 'xwm-card-body', style: { padding: 0 } },
          !vm.runsAvailable ? h('div', { className: 'xwm-empty' }, t('history.unavailable')) :
            !runs || !runs.length ? h('div', { className: 'xwm-empty' }, t('history.empty')) :
              h('div', null,
                h('div', { className: 'xwm-table-head', style: { gridTemplateColumns: 'minmax(90px,1.1fr) 64px 52px 56px minmax(110px,1.2fr) 50px 70px minmax(110px,1.4fr)' } },
                  h('span', { className: 'xwm-tcell' }, t('history.col.start')),
                  h('span', { className: 'xwm-tcell' }, t('history.col.mode')),
                  h('span', { className: 'xwm-tcell' }, t('history.col.rounds')),
                  h('span', { className: 'xwm-tcell' }, t('history.col.checked')),
                  h('span', { className: 'xwm-tcell' }, t('history.col.actions')),
                  h('span', { className: 'xwm-tcell' }, t('history.col.failed')),
                  h('span', { className: 'xwm-tcell' }, t('history.col.result')),
                  h('span', { className: 'xwm-tcell' }, t('history.col.stop'))
                ),
                runs.map((run, index) => h('div', {
                  key: run.run_id || index,
                  className: 'xwm-trow',
                  style: { gridTemplateColumns: 'minmax(90px,1.1fr) 64px 52px 56px minmax(110px,1.2fr) 50px 70px minmax(110px,1.4fr)', cursor: 'default' },
                },
                  h('span', { className: 'xwm-tcell xwm-time' }, formatDateTime(run.started_at)),
                  h('span', { className: 'xwm-tcell' }, run.mode === 'dry-run' ? t('run.mode.dry') : t('run.mode.execute')),
                  h('span', { className: 'xwm-tcell' }, valueOr(run.rounds_planned)),
                  h('span', { className: 'xwm-tcell' }, run.checkedProgress),
                  h('span', { className: 'xwm-tcell' }, valueOr(run.follow_ok) + ' / ' + valueOr(run.like_ok) + ' / ' + valueOr(run.reply_ok)),
                  h('span', { className: 'xwm-tcell' }, valueOr(run.failed)),
                  h('span', { className: 'xwm-tcell' }, h(RunResultLabel, { status: run.status, t })),
                  h('span', { className: 'xwm-tcell', title: run.stop_reason || '' }, run.stop_reason ? describeStopReason(t, run.stop_reason, null) : '—')
                ))
              )
        )
      );
    }

    function ReplyAuditCard({ vm, t }) {
      const items = vm.replyAudit || [];
      return h('div', { className: 'xwm-card', style: { marginTop: 14 } },
        h('div', { className: 'xwm-card-head' },
          h('div', { className: 'xwm-card-title' }, t('audit.title'), h('span', { className: 'xwm-card-sub' }, t('audit.subtitle')))
        ),
        h('div', { className: 'xwm-card-body', style: { padding: 0 } },
          vm.rowSource !== 'actions' ? h('div', { className: 'xwm-empty' }, t('audit.unavailable')) :
            !items.length ? h('div', { className: 'xwm-empty' }, t('audit.empty')) :
              h('div', null,
                h('div', { className: 'xwm-table-head', style: { gridTemplateColumns: '86px minmax(110px,1fr) minmax(220px,3fr) 52px 60px' } },
                  h('span', { className: 'xwm-tcell' }, t('audit.col.time')),
                  h('span', { className: 'xwm-tcell' }, t('audit.col.account')),
                  h('span', { className: 'xwm-tcell' }, t('audit.col.text')),
                  h('span', { className: 'xwm-tcell' }, t('audit.col.chars')),
                  h('span', { className: 'xwm-tcell' }, t('audit.col.status'))
                ),
                items.map((item) => h('div', { key: item.id, className: 'xwm-trow', style: { gridTemplateColumns: '86px minmax(110px,1fr) minmax(220px,3fr) 52px 60px', cursor: 'default' } },
                  h('span', { className: 'xwm-tcell xwm-time' }, item.time ? formatClock(item.time) : '—'),
                  h('span', { className: 'xwm-tcell' }, '@' + item.handle),
                  h('span', { className: 'xwm-tcell', title: item.text }, item.text),
                  h('span', { className: 'xwm-tcell' }, String(Array.from(item.text).length)),
                  h('span', { className: 'xwm-tcell' }, h(ResultLabel, { status: item.result, t }))
                ))
              )
        )
      );
    }

    // ---------------------------------------------------------------------
    // P2 collapsible sections
    // ---------------------------------------------------------------------
    function Section({ title, subtitle, defaultOpen, children, t }) {
      const [open, setOpen] = useState(!!defaultOpen);
      return h('div', { className: 'xwm-section' },
        h('button', { type: 'button', className: 'xwm-section-head', 'aria-expanded': open, onClick: () => setOpen(!open) },
          h('span', { className: 'xwm-section-title' },
            h('span', { className: 'xwm-chevron' + (open ? ' is-open' : '') }, '▾'),
            title,
            subtitle ? h('span', { className: 'xwm-card-sub' }, subtitle) : null
          ),
          h('span', { className: 'xwm-card-sub' }, open ? t('button.collapse') : '')
        ),
        open ? h('div', { className: 'xwm-section-body' }, children) : null
      );
    }

    function LogPanel({ vm, t }) {
      const [autoFollow, setAutoFollow] = useState(true);
      const [errorsOnly, setErrorsOnly] = useState(false);
      const [search, setSearch] = useState('');
      const preRef = useRef(null);
      const allLines = vm.runLogLines || [];
      const filtered = allLines.filter((line) => {
        if (errorsOnly && !/error|fail|失败|异常|stop|traceback|超时|timeout/i.test(line)) return false;
        if (search && !line.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      });
      const shown = filtered.slice(-500);
      const logText = shown.join('\n');
      const lineCount = allLines.length;
      useEffect(() => {
        const node = preRef.current;
        if (!node || !autoFollow) return;
        node.scrollTop = node.scrollHeight;
      }, [logText, autoFollow]);
      const onScroll = () => {
        const node = preRef.current;
        if (!node) return;
        const nearBottom = node.scrollHeight - node.scrollTop - node.clientHeight < 28;
        if (!nearBottom && autoFollow) setAutoFollow(false);
      };
      const download = () => {
        try {
          const blob = new Blob([allLines.join('\n')], { type: 'text/plain;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = 'x-workflow-log-' + (vm.runId || 'latest') + '.txt';
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (err) {
          // Download is a convenience; ignore browser restrictions.
        }
      };
      return h('div', null,
        h('div', { className: 'xwm-log-toolbar' },
          h('label', { className: 'xwm-check' },
            h('input', { type: 'checkbox', checked: autoFollow, onChange: (event) => setAutoFollow(event.target.checked) }),
            t('logs.autoFollow')
          ),
          h('label', { className: 'xwm-check' },
            h('input', { type: 'checkbox', checked: errorsOnly, onChange: (event) => setErrorsOnly(event.target.checked) }),
            t('logs.errorsOnly')
          ),
          h('input', {
            className: 'xwm-input',
            style: { flex: '1 1 150px' },
            type: 'search',
            value: search,
            placeholder: t('logs.search'),
            'aria-label': t('logs.search'),
            onChange: (event) => setSearch(event.target.value),
          }),
          h(Button, { variant: 'secondary', small: true, onClick: download, disabled: !logText }, t('logs.download'))
        ),
        h('pre', { className: 'xwm-log', ref: preRef, onScroll }, logText || t('logs.empty')),
        h('div', { className: 'xwm-log-meta' },
          t('logs.lines', { shown: shown.length, total: lineCount }) +
          (lineCount < 200 ? ' · ' + t('logs.tailNote', { count: lineCount }) : '')
        )
      );
    }

    function validateSettings(roundsText, followsText) {
      const rounds = Number(roundsText);
      const follows = Number(followsText);
      if (String(roundsText).trim() === '' || !Number.isInteger(rounds) || rounds < 1 || rounds > 10) {
        return { settings: null, error: 'settings.invalidRounds' };
      }
      if (String(followsText).trim() === '' || !Number.isInteger(follows) || follows < 0 || follows > 500) {
        return { settings: null, error: 'settings.invalidFollows' };
      }
      return { settings: { rounds, maxNewFollows: follows }, error: '' };
    }

    function SettingsForm({ settings, onChange, t }) {
      const [roundsText, setRoundsText] = useState(String(settings.rounds));
      const [followsText, setFollowsText] = useState(String(settings.maxNewFollows));
      const [error, setError] = useState('');
      useEffect(() => {
        setRoundsText(String(settings.rounds));
        setFollowsText(String(settings.maxNewFollows));
      }, [settings.rounds, settings.maxNewFollows]);
      const emit = (roundsValue, followsValue) => {
        const result = validateSettings(roundsValue, followsValue);
        if (result.settings) {
          setError('');
          onChange(result.settings);
        }
      };
      const commit = () => {
        const result = validateSettings(roundsText, followsText);
        if (!result.settings) {
          setError(t(result.error));
          return;
        }
        setError('');
        setRoundsText(String(result.settings.rounds));
        setFollowsText(String(result.settings.maxNewFollows));
        onChange(result.settings);
      };
      return h('div', null,
        h('div', { className: 'xwm-settings-grid' },
          h('div', { className: 'xwm-field' },
            h('label', { htmlFor: 'xwm-rounds' }, t('settings.rounds')),
            h('input', {
              id: 'xwm-rounds',
              className: 'xwm-input',
              type: 'number',
              min: 1,
              max: 10,
              step: 1,
              value: roundsText,
              onInput: (event) => {
                setRoundsText(event.target.value);
                emit(event.target.value, followsText);
              },
              onBlur: commit,
            }),
            h('span', { className: 'xwm-field-hint' }, t('settings.roundsHint'))
          ),
          h('div', { className: 'xwm-field' },
            h('label', { htmlFor: 'xwm-max-follows' }, t('settings.maxNewFollows')),
            h('input', {
              id: 'xwm-max-follows',
              className: 'xwm-input',
              type: 'number',
              min: 0,
              max: 500,
              step: 1,
              value: followsText,
              onInput: (event) => {
                setFollowsText(event.target.value);
                emit(roundsText, event.target.value);
              },
              onBlur: commit,
            }),
            h('span', { className: 'xwm-field-hint' }, t('settings.maxNewFollowsHint'))
          )
        ),
        h('div', { className: 'xwm-field-hint', style: { marginTop: 10 } }, t('settings.perRound', { count: PER_ROUND })),
        error ? h('div', { className: 'xwm-error-box', style: { marginTop: 10 } }, error) : null
      );
    }

    function SettingsDialog({ settings, onChange, onClose, opener, t }) {
      const dialogRef = useRef(null);
      useEffect(() => {
        const dialog = dialogRef.current;
        const controls = dialog.querySelectorAll('button, input');
        const first = controls[0];
        const last = controls[controls.length - 1];
        const onKey = (event) => {
          if (event.key === 'Escape') {
            onClose();
            return;
          }
          if (event.key !== 'Tab') return;
          const active = document.activeElement;
          if (!dialog.contains(active) || active === (event.shiftKey ? first : last)) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
          }
        };
        document.addEventListener('keydown', onKey);
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        dialog.querySelector('input').focus();
        return () => {
          document.removeEventListener('keydown', onKey);
          document.body.style.overflow = previous;
          opener?.focus();
        };
      }, [onClose, opener]);
      return ReactDOM.createPortal(
        h('div', { className: 'xwm-overlay', onMouseDown: (event) => { if (event.target === event.currentTarget) onClose(); } },
          h('div', { ref: dialogRef, className: 'xwm-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('settings.title') },
            h('div', { className: 'xwm-dialog-head' },
              h('div', { className: 'xwm-dialog-title' }, t('settings.title')),
              h(Button, { variant: 'ghost', small: true, onClick: onClose, ariaLabel: t('button.close') }, '✕')
            ),
            h('div', { className: 'xwm-dialog-body' },
              h(SettingsForm, { settings, onChange, t }),
              h('div', { className: 'xwm-field-hint', style: { marginTop: 14, lineHeight: 1.7 } }, t('settings.note'))
            ),
            h('div', { className: 'xwm-dialog-foot' },
              h(Button, { variant: 'primary', onClick: onClose }, t('button.done'))
            )
          )
        ),
        document.body
      );
    }

    // ---------------------------------------------------------------------
    // Page
    // ---------------------------------------------------------------------
    const SETTINGS_KEY = 'xwm:settings:' + NS;

    function loadSettings() {
      try {
        const raw = window.localStorage.getItem(SETTINGS_KEY);
        if (!raw) return { rounds: 3, maxNewFollows: 0 };
        const parsed = JSON.parse(raw);
        const rounds = Number(parsed.rounds);
        const maxNewFollows = Number(parsed.maxNewFollows);
        return {
          rounds: Number.isInteger(rounds) ? Math.min(10, Math.max(1, rounds)) : 3,
          maxNewFollows: Number.isInteger(maxNewFollows) ? Math.min(500, Math.max(0, maxNewFollows)) : 0,
        };
      } catch (err) {
        return { rounds: 3, maxNewFollows: 0 };
      }
    }

    function ServiceManagement({ statusFeed, controlApi, statusConnected, t }) {
      const [starting, setStarting] = useState(false);
      const [errors, setErrors] = useState({});
      const inFlight = useRef(false);
      const statusOffline = !statusFeed.loading && !statusConnected;
      const controlOffline = !controlApi.loading && !controlApi.connected;
      const offline = statusOffline || controlOffline;
      const detail = [statusOffline && errors.status, controlOffline && errors.control].filter(Boolean).join(' · ');
      useEffect(() => {
        setErrors((previous) => {
          if (!(statusConnected && previous.status) && !(controlApi.connected && previous.control)) return previous;
          return { status: statusConnected ? undefined : previous.status, control: controlApi.connected ? undefined : previous.control };
        });
      }, [statusConnected, controlApi.connected]);
      const startLabel = statusOffline && controlOffline ? 'services.start'
        : statusOffline ? 'services.startStatus' : 'services.startControl';

      const startServices = async () => {
        if (inFlight.current || !offline) return;
        inFlight.current = true;
        setStarting(true);
        const services = [statusOffline && 'status', controlOffline && 'control'].filter(Boolean);
        const refresh = { status: statusFeed.refresh, control: controlApi.refresh };
        setErrors({});
        try {
          const response = await fetch(new URL(SERVICE_START_ENDPOINT, document.baseURI), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ services }),
            redirect: 'error',
            signal: AbortSignal.timeout(20000),
          });
          const payload = await response.json().catch(() => null);
          if (!payload?.services) throw new Error(payload?.error || `HTTP ${response.status}`);
          const failures = await Promise.all(services.map(async (id) => {
            if (await refresh[id]()) return [id, undefined];
            return [id, payload.services[id]?.error || t('services.unreachable', { service: t('services.' + id) })];
          }));
          setErrors(Object.fromEntries(failures));
        } catch (err) {
          setErrors(Object.fromEntries(services.map((id) => [id, err.message || String(err)])));
        } finally {
          inFlight.current = false;
          setStarting(false);
        }
      };

      const indicator = (key, port, loading, connected) => {
        const state = loading ? 'checking' : connected ? 'running' : 'offline';
        const color = loading ? T.muted : connected ? T.green : T.red;
        return h('span', { className: 'xwm-service-state' },
          h('span', { className: 'xwm-pill-dot', 'aria-hidden': true, style: { background: color } }),
          t('services.' + state, { service: t(key) }) + ' · ' + port
        );
      };

      return h('section', { className: 'xwm-services', 'aria-label': t('services.title') },
        h('div', { className: 'xwm-services-row' },
          h('div', { className: 'xwm-service-states', role: 'status' },
            h('strong', null, t('services.title')),
            indicator('services.status', 8787, statusFeed.loading, statusConnected),
            indicator('services.control', 8788, controlApi.loading, controlApi.connected)
          ),
          starting || offline ? h(Button, { variant: 'primary', small: true, disabled: starting, onClick: startServices },
            t(starting ? 'button.starting' : startLabel)
          ) : null
        ),
        detail ? h('p', { className: 'xwm-service-error', role: 'alert' }, t('services.failed', { detail })) : null
      );
    }

    function FollowList({ users, label, t }) {
      const [open, setOpen] = useState(false);
      const [visible, setVisible] = useState(50);
      const nextFocusIndex = useRef(null);
      const focusNextAccount = useCallback((element) => {
        if (element && nextFocusIndex.current !== null) {
          element.focus();
          nextFocusIndex.current = null;
        }
      }, []);
      const showMore = () => {
        nextFocusIndex.current = visible;
        setVisible(visible + 50);
      };
      return h('details', { className: 'xwm-follow-list', onToggle: (event) => setOpen(event.currentTarget.open) },
        h('summary', null, t(label, { count: users.length.toLocaleString() })),
        open && users.length === 0 ? h('p', { className: 'xwm-follow-note' }, t('follows.empty')) : null,
        open && users.length > 0 ? h('ul', null, users.slice(0, visible).map(({ id, username, name }, index) =>
          h('li', { key: id },
            h('a', {
              ref: nextFocusIndex.current === index ? focusNextAccount : undefined,
              href: 'https://x.com/' + encodeURIComponent(username), target: '_blank', rel: 'noopener noreferrer',
            }, '@' + username),
            name ? h('span', null, name) : null
          )
        )) : null,
        open && visible < users.length ? h('div', { className: 'xwm-follow-more' },
          h(Button, { variant: 'secondary', small: true, onClick: showMore }, t('follows.more'))
        ) : null
      );
    }

    function FollowReport({ t }) {
      const url = new URL(FOLLOW_REPORT_ENDPOINT, document.baseURI).href;
      const { data, loading } = useOptionalEndpoint(url, 60_000, true);
      const report = data?.report;
      const snapshot = report?.snapshot;
      const failed = report?.attempt?.error;
      const summary = loading ? t('follows.loading') : !report ? t('follows.unavailable') :
        !report.account ? t('follows.unconfigured') : snapshot ? t('follows.asOf', {
          account: snapshot.account, time: formatDateTime(snapshot.asOf),
        }) : !failed ? t('follows.waiting', { account: report.account }) : null;
      return h('section', { className: 'xwm-card xwm-follow-report', 'aria-labelledby': 'xwm-follow-title' },
        h('div', { className: 'xwm-card-head' },
          h('h2', { id: 'xwm-follow-title', className: 'xwm-card-title' }, t('follows.title')),
          h('span', { className: 'xwm-card-sub' }, t('follows.schedule'))
        ),
        h('div', { className: 'xwm-card-body' },
          h('div', { role: 'status' },
            summary ? h('p', { className: 'xwm-follow-note' }, summary) : null,
            failed ? h('p', { className: 'xwm-follow-note xwm-follow-error' }, t('follows.failed', {
              time: formatDateTime(report.attempt.at), reason: t('follows.error.' + failed),
            })) : null
          ),
          report && !report.account ? h('details', { className: 'xwm-follow-setup' },
            h('summary', null, t('follows.setup')),
            h('p', null, t('follows.setupCommand')),
            h('code', null, 'node scripts/follow-report.mjs configure YOUR_X_USERNAME'),
            h('p', null, t('follows.setupToken')),
            h('p', null, h('a', { href: 'https://console.x.com/', target: '_blank', rel: 'noopener noreferrer' }, t('follows.developerConsole')))
          ) : null,
          snapshot ? h('div', { className: 'xwm-follow-lists', key: snapshot.account },
            h(FollowList, { users: snapshot.following, label: 'follows.following', t }),
            h(FollowList, { users: snapshot.followers, label: 'follows.followers', t })
          ) : null
        )
      );
    }

    function WorkflowPage({ t, onBack }) {
      const titleRef = useRef(null);
      useEffect(() => { titleRef.current?.focus(); }, []);
      const tr = typeof t === 'function' ? t : (key) => key;
      const statusFeed = useStatusFeed();
      const controlApi = useControlStatus();
      const statusConnected = !statusFeed.loading && !statusFeed.error && !!statusFeed.data;
      const [settings, setSettings] = useState(loadSettings);
      const [settingsOpener, setSettingsOpener] = useState(null);
      const closeSettings = useCallback(() => setSettingsOpener(null), []);
      const [drawerOpen, setDrawerOpen] = useState(false);
      const [pendingAction, setPendingAction] = useState('');
      const [actionError, setActionError] = useState('');
      const [toast, setToast] = useState('');

      const control = controlApi.control;
      const running = !!(control && control.running);
      const now = useNow(running);
      const runId = control && control.run_id ? String(control.run_id) : '';
      const actionsUrl = ACTIONS_ENDPOINT + '?limit=100' + (runId ? '&run_id=' + encodeURIComponent(runId) : '');
      const actionsApi = useOptionalEndpoint(actionsUrl, 15000, statusConnected, { parameter: 'before_id', field: 'next_before_id' });
      const runsApi = useOptionalEndpoint(RUNS_ENDPOINT + '?limit=10', OPTIONAL_POLL_MS, statusConnected);
      const pendingApi = useOptionalEndpoint(PENDING_ENDPOINT + '?limit=100', OPTIONAL_POLL_MS, statusConnected, { parameter: 'offset', field: 'next_offset' });

      const vm = useMemo(() => buildViewModel({
        statusFeed,
        control,
        controlConnected: controlApi.connected,
        actionsData: actionsApi.data,
        runsData: runsApi.data,
        pendingData: pendingApi.data,
        now,
      }), [statusFeed, control, controlApi.connected, actionsApi.data, runsApi.data, pendingApi.data, now]);

      useEffect(() => {
        if (!toast) return undefined;
        const timer = setTimeout(() => setToast(''), 2600);
        return () => clearTimeout(timer);
      }, [toast]);

      const saveSettings = useCallback((next) => {
        setSettings(next);
        try { window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next)); } catch (err) { /* ignore */ }
      }, []);

      const postControl = async (url, body, action) => {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const payload = await res.json().catch(() => null);
        const success = res.ok && payload?.ok === true;
        if (payload?.control) controlApi.adopt(payload.control);
        if (payload?.control || success) {
          void controlApi.refresh();
          void statusFeed.refresh();
        }
        if (!success) setActionError(describeControlError(tr, action, payload, res.status));
        return success;
      };

      const canStart = controlApi.connected && !running && !pendingAction;
      const canStop = controlApi.connected && running && !pendingAction;

      const start = async (dryRun) => {
        if (!canStart) return;
        setPendingAction(dryRun ? 'dry' : 'run');
        setActionError('');
        try {
          const started = await postControl(CONTROL_RUN_ENDPOINT, await buildRunRequest(settings, dryRun), 'run');
          if (started) setToast(dryRun ? tr('toast.dryStarted') : tr('toast.started'));
        } catch {
          setActionError('error.controlRequest');
          void controlApi.refresh();
        } finally {
          setPendingAction('');
        }
      };

      const stop = async () => {
        if (!canStop) return;
        setPendingAction('stop');
        setActionError('');
        try {
          if (await postControl(CONTROL_STOP_ENDPOINT, {}, 'stop')) setToast(tr('toast.stopped'));
        } catch {
          setActionError('error.controlRequest');
          void controlApi.refresh();
        } finally {
          setPendingAction('');
        }
      };

      const copyHandle = async (handle) => {
        try {
          await navigator.clipboard.writeText('@' + handle);
          setToast(tr('toast.copied', { handle }));
        } catch (err) {
          try {
            const area = document.createElement('textarea');
            area.value = '@' + handle;
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.appendChild(area);
            area.select();
            document.execCommand('copy');
            area.remove();
            setToast(tr('toast.copied', { handle }));
          } catch (inner) {
            setActionError(tr('error.noClipboard'));
          }
        }
      };

      const account = vm.account;
      const actionErrorText = actionError === 'error.controlRequest'
        ? tr(controlApi.connected ? actionError : 'error.controlUnavailable')
        : actionError;

      let subtitle = tr('header.noRun');
      if (vm.status === 'disconnected') {
        subtitle = tr('header.controlDown');
      } else if (vm.status === 'running') {
        subtitle = tr(vm.dryProgressUnavailable ? 'header.roundLine' : 'header.runningLine', {
          index: vm.roundIndex == null ? '—' : vm.roundIndex,
          total: vm.roundsPlanned == null ? '—' : vm.roundsPlanned,
          elapsed: formatDuration(vm.elapsed),
          eta: vm.eta == null ? tr('header.etaPending') : tr('header.eta', { duration: formatDuration(vm.eta) }),
        });
      } else if (vm.status === 'idle' && vm.startedAt) {
        subtitle = tr('header.lastRun', {
          start: formatClock(vm.startedAt),
          end: formatClock(vm.endedAt),
          duration: formatDuration(vm.elapsed),
        });
      } else if (vm.roundIndex != null && vm.startedAt) {
        subtitle = tr('header.roundLine', {
          index: vm.roundIndex,
          total: vm.roundsPlanned == null ? '—' : vm.roundsPlanned,
          elapsed: formatDuration(vm.elapsed),
        });
        const reason = describeStopReason(tr, vm.stopReasonRaw, vm.log.stop);
        if (reason) subtitle += ' · ' + tr('header.stopReason', { reason });
      } else if (vm.startedAt) {
        subtitle = tr('header.lastRun', {
          start: formatClock(vm.startedAt),
          end: formatClock(vm.endedAt),
          duration: formatDuration(vm.elapsed),
        });
        const reason = describeStopReason(tr, vm.stopReasonRaw, vm.log.stop);
        if (reason) subtitle += ' · ' + tr('header.stopReason', { reason });
      }

      const meta = statusFeed.loading
        ? tr('page.loading')
        : statusFeed.data
          ? (vm.dataAge != null ? tr('page.updatedAge', { time: formatClock(vm.dataUpdatedAt) || '—', age: formatAge(vm.dataAge, tr) }) : tr('page.updated', { time: formatClock(vm.dataUpdatedAt) || '—' }))
          : tr('page.offline');

      return h('div', { className: 'xwm-page' },
        h('style', null, CSS),
        h('header', { className: 'xwm-topbar' },
          h('div', { className: 'xwm-topbar-row' },
            h('div', { className: 'xwm-title-block' },
              h('div', { className: 'xwm-title-line' },
                h('span', { className: 'xwm-pill-dot', style: { width: 9, height: 9, background: statusColor(vm.status) } }),
                h('h1', { ref: titleRef, tabIndex: -1, className: 'xwm-title' }, tr('page.title')),
                account ? h('span', { className: 'xwm-account' }, '@' + account) : null,
                h(StatusPill, { status: vm.status, failures: vm.counts.failed, t: tr })
              ),
              h('div', { className: 'xwm-subtitle' }, subtitle),
              h('div', { className: 'xwm-meta' },
                meta,
                h('span', { style: { marginLeft: 8, opacity: .85 } }, vm.mode === 'v2' ? tr('page.sourceV2') : tr('page.sourceLegacy')),
                h('span', { style: { marginLeft: 8, opacity: .9 } }, tr('page.todaySummary', {
                  follow: valueOr(vm.today.follow), like: valueOr(vm.today.like), reply: valueOr(vm.today.reply),
                }))
              )
            ),
            h('div', { className: 'xwm-actions' },
              h(Button, { variant: 'ghost', onClick: onBack }, tr('panel.back')),
              h(Button, { variant: 'secondary', onClick: (event) => setSettingsOpener(event.currentTarget), title: tr('settings.summary', { rounds: settings.rounds, perRound: PER_ROUND, maxNewFollows: settings.maxNewFollows }) }, tr('button.settings')),
              h(Button, { variant: 'primary', disabled: !canStart, onClick: () => start(false) }, pendingAction === 'run' ? tr('button.starting') : tr('button.start')),
              h(Button, { variant: 'secondary', disabled: !canStart, onClick: () => start(true) }, pendingAction === 'dry' ? tr('button.starting') : tr('button.dryRun')),
              h(Button, { variant: 'danger', disabled: !canStop, onClick: stop }, pendingAction === 'stop' ? tr('button.stopping') : tr('button.stop'))
            )
          ),
          h(ServiceManagement, { statusFeed, controlApi, statusConnected, t: tr })
        ),
        h('div', { className: 'xwm-scroll' },
          h('div', { className: 'xwm-content' },
            actionErrorText ? h('div', { className: 'xwm-banner', role: 'alert' }, h('span', null, actionErrorText)) : null,
            h('div', { className: 'xwm-status-wrap' },
              h(ProgressPanel, { vm, t: tr })
            ),
            h('div', { className: 'xwm-grid' },
              h('div', { className: 'xwm-col' },
                h(TargetTable, { vm, t: tr, maxRows: DEFAULT_TABLE_ROWS, showViewAll: true, onViewAll: () => setDrawerOpen(true) })
              ),
              h('div', { className: 'xwm-col' },
                h(PendingCard, { vm, t: tr, onCopy: copyHandle }),
                h(RunInfoCard, { vm, t: tr }),
                h(SafetyCard, { vm, t: tr })
              )
            ),
            h(RunHistoryCard, { vm, t: tr }),
            h(ReplyAuditCard, { vm, t: tr }),
            h(Section, { t: tr, title: tr('logs.title'), subtitle: tr('logs.subtitle'), defaultOpen: false },
              h(LogPanel, { vm, t: tr })
            ),
            h(FollowReport, { t: tr })
          )
        ),
        settingsOpener ? h(SettingsDialog, { settings, onChange: saveSettings, onClose: closeSettings, opener: settingsOpener, t: tr }) : null,
        drawerOpen ? h(ViewAllDrawer, { vm, t: tr, onClose: () => setDrawerOpen(false) }) : null,
        toast ? h('div', { className: 'xwm-toast', role: 'status' }, toast) : null
      );
    }

    // ---------------------------------------------------------------------
    // Conversation toolbar entry and workflow page registration
    // ---------------------------------------------------------------------
    function PanelIcon({ size = 16 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true,
        style: { display: 'block' },
      },
        h('circle', { cx: 6, cy: 7, r: 2.2, fill: 'currentColor' }),
        h('circle', { cx: 18, cy: 7, r: 2.2, fill: 'currentColor', opacity: 0.65 }),
        h('circle', { cx: 12, cy: 17, r: 2.2, fill: 'currentColor', opacity: 0.85 }),
        h('path', { d: 'M8 8.5l8 0M7.5 9l3.8 6M16.5 9l-3.8 6', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' })
      );
    }

    const ENTRY_CSS = `
.xwm-toolbar-entry{appearance:none;display:inline-grid;place-items:center;flex:none;width:28px;height:28px;padding:0;border:0;border-radius:6px;background:transparent;color:${T.secondary};cursor:pointer}
.xwm-toolbar-entry:hover{background:${T.soft};color:${T.text}}
.xwm-toolbar-entry:focus-visible{outline:2px solid ${T.blue};outline-offset:1px}
.xwm-toolbar-fallback{position:absolute;inset-block-start:11px;inset-inline-end:56px}
header:has(.xwm-toolbar-primary) .xwm-toolbar-fallback{display:none}
`;

    return {
      inject: ['slots', 'locale', 'layout'],
      apply(ctx) {
        const panelId = 'x-workflow-monitor';
        const openWorkflow = () => ctx.layout.selectPanel(panelId);
        const backToConversation = () => ctx.layout.selectPanel(null);

        function WorkflowEntry({ t, fallback }) {
          const label = t('panel.label');
          return h(React.Fragment, null,
            h('style', null, ENTRY_CSS),
            h('button', {
              type: 'button', title: label, 'aria-label': label, onClick: openWorkflow,
              className: classNames('xwm-toolbar-entry', fallback ? 'xwm-toolbar-fallback' : 'xwm-toolbar-primary'),
            }, h(PanelIcon))
          );
        }

        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'x-workflow-monitor: dictionaries');
        ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities', id: panelId, order: -6, locale: NS,
        }, WorkflowEntry));
        ctx.slots.inject('conversation.header.leading', () => ctx.slots.register({
          name: 'conversation.header.leading', locale: NS,
        }, (props) => h(WorkflowEntry, { ...props, fallback: true })));
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: panelId, locale: NS,
        }, (props) => h(WorkflowPage, { ...props, onBack: backToConversation })));
      },
    };
  },
});
