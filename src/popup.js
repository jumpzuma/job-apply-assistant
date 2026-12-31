'use strict'

const D = window.JobMateDefaults
const A = window.JobMateAdapters
const Progress = window.JobMateProgress
const PLATFORM_ORDER = ['boss', 'liepin', '51job', 'zhaopin', 'maimai']
const PLATFORM_NAMES = {
  boss: 'BOSS直聘',
  liepin: '猎聘',
  '51job': '前程无忧',
  zhaopin: '智联招聘',
  maimai: '脉脉'
}

let settings = D.normalizeSettings(null)
let coordinatorState = { processed: {}, usedByPlatform: {}, breakers: {}, leases: {} }
let queueState = { queues: {}, run: { active: false } }
let progressState = { records: {}, lastScan: {}, summary: {}, tracks: {} }
let supportedTabs = []
let selectedTabs = new Set()
let selectionInitialized = false
let refreshing = false

const $ = (id) => document.getElementById(id)

function setTip(text, isError) {
  const el = $('actionTip')
  el.textContent = text || ''
  el.className = 'tip' + (isError ? ' error' : '')
}

function node(tag, className, text) {
  const el = document.createElement(tag)
  if (className) el.className = className
  if (text !== undefined) el.textContent = text
  return el
}

function sendRuntime(message) {
  return chrome.runtime.sendMessage(message).catch((error) => ({ ok: false, error: String(error && error.message ? error.message : error) }))
}

function tabPlatform(tab) {
  try {
    return A.detectPlatform(new URL(tab.url).hostname)
  } catch (e) {
    return null
  }
}

async function getTabStatus(tab) {
  try {
    return await chrome.tabs.sendMessage(tab.id, { type: 'JOB_MATE_TAB_STATUS' })
  } catch (e) {
    return { ok: false, error: '页面尚未加载新版内容脚本，请刷新该招聘页' }
  }
}

function formatClock(ts) {
  if (!ts) return ''
  const d = new Date(Number(ts))
  if (!Number.isFinite(d.getTime())) return ''
  const two = (value) => String(value).padStart(2, '0')
  return two(d.getMonth() + 1) + '-' + two(d.getDate()) + ' ' + two(d.getHours()) + ':' + two(d.getMinutes())
}

function progressLine(platform) {
  if (!Progress || Progress.SUPPORTED_PLATFORMS.indexOf(platform) === -1) return ''
  const counts = progressState.summary && progressState.summary[platform] ? progressState.summary[platform] : {}
  const parts = Progress.STATUS_DEFS
    .filter((def) => Number(counts[def.status]) > 0)
    .map((def) => Progress.statusLabel(def.status) + ' ' + Number(counts[def.status]))
  const last = progressState.lastScan && progressState.lastScan[platform]
  const scan = last ? ' · 最近扫描 ' + formatClock(last.at) : ''
  const trackCounts = progressState.tracks && progressState.tracks[platform] ? progressState.tracks[platform] : {}
  const trackParts = Object.keys(trackCounts).map((label) => {
    const total = Object.values(trackCounts[label] || {}).reduce((sum, value) => sum + Number(value || 0), 0)
    return total ? label + ' ' + total : ''
  }).filter(Boolean).slice(0, 3)
  const trackText = trackParts.length ? ' · 子方向：' + trackParts.join(' / ') : ''
  return parts.length ? '进展：' + parts.join(' · ') + trackText + scan : '进展：尚无明确状态' + trackText + scan
}

function renderPlatforms() {
  const box = $('platformGrid')
  box.textContent = ''
  $('directionLine').textContent = '各平台独立投递方向：' +
    PLATFORM_ORDER.map((key) => PLATFORM_NAMES[key] + '「' + settings.tracks[D.trackForPlatform(settings, key)].label + '」').join(' · ')
  PLATFORM_ORDER.forEach((key) => {
    const limit = Number(settings.autopilot.platformDailyLimits[key]) || 150
    const used = Number(coordinatorState.usedByPlatform && coordinatorState.usedByPlatform[key]) || 0
    const breaker = coordinatorState.breakers && coordinatorState.breakers[key]
    const card = node('div', 'platform-card' + (breaker ? ' tripped' : ''))
    const head = node('div', 'platform-head')
    head.appendChild(node('span', '', PLATFORM_NAMES[key]))
    head.appendChild(node('span', '', breaker ? '已熔断' : used + '/' + limit))
    card.appendChild(head)
    const quota = node('div', 'quota', '今日 ' + used + ' / ' + limit + ' · 方向：' + settings.tracks[D.trackForPlatform(settings, key)].label)
    card.appendChild(quota)
    const progress = progressLine(key)
    if (progress) card.appendChild(node('div', 'progress-line', progress))
    const q = queueState && queueState.queues && queueState.queues[key]
    if (q && (q.pending || q.done || q.failed || q.skipped || q.quarantined)) {
      card.appendChild(node('div', 'quota', '旧版队列记录：待投 ' + q.pending + ' · 完成 ' + q.done +
        (q.unverified ? '（未验证 ' + q.unverified + '）' : '') + ' · 跳过 ' + q.skipped + ' · 失败 ' + q.failed))
    }
    if (q && q.quarantined) {
      card.appendChild(node('div', 'breaker-text', '旧版无方向遗留任务 ' + q.quarantined + ' 条已隔离，不会自动投递；可点“清空旧版队列”移除。'))
    }
    if (queueState && queueState.run && queueState.run.active && queueState.run.platform === key) {
      const runTrack = queueState.run.track || (queueState.run.config && queueState.run.config.activeTrack)
      if (!runTrack || runTrack === D.trackForPlatform(settings, key)) {
        card.appendChild(node('div', 'breaker-text', '旧版后台队列仍在运行：' + (queueState.run.currentTitle || '')))
      } else {
        const runLabel = settings.tracks[runTrack] ? settings.tracks[runTrack].label : runTrack
        card.appendChild(node('div', 'breaker-text', '后台正在处理其他方向「' + runLabel + '」：' + (queueState.run.currentTitle || '')))
      }
    }
    const bar = node('div', 'bar')
    const fill = document.createElement('i')
    fill.style.width = Math.min(100, Math.round((used / Math.max(1, limit)) * 100)) + '%'
    bar.appendChild(fill)
    card.appendChild(bar)
    if (breaker) {
      card.appendChild(node('div', 'breaker-text', '原因：' + (breaker.reason || '风控提示') + '（今日该平台已停止）'))
      const reset = node('button', 'reset-one', '解除该平台熔断')
      reset.type = 'button'
      reset.addEventListener('click', () => resetBreaker(key))
      card.appendChild(reset)
    }
    box.appendChild(card)
  })
}

function renderTabs() {
  const box = $('tabList')
  box.textContent = ''
  if (!supportedTabs.length) {
    box.appendChild(node('div', 'empty', '没有检测到已打开的招聘职位页。请先打开支持平台并刷新页面。'))
    return
  }
  supportedTabs.forEach((entry) => {
    const row = node('div', 'tab-row')
    const check = document.createElement('input')
    check.type = 'checkbox'
    check.checked = selectedTabs.has(entry.tab.id)
    check.addEventListener('change', () => {
      if (check.checked) selectedTabs.add(entry.tab.id)
      else selectedTabs.delete(entry.tab.id)
    })
    row.appendChild(check)
    const text = node('div')
    text.appendChild(node('div', 'tab-title', entry.tab.title || entry.tab.url))
    const status = entry.status && entry.status.ok
      ? (entry.status.autoRunning ? '自动巡航运行中 · ' : '待命 · ') + (entry.status.status || '').slice(0, 52)
      : (entry.status && entry.status.error) || '状态未知'
    text.appendChild(node('div', 'tab-status', status))
    row.appendChild(text)
    row.appendChild(node('span', 'platform-pill', entry.platform.name))
    box.appendChild(row)
  })
}

async function refresh() {
  if (refreshing) return
  refreshing = true
  try {
    settings = await D.loadSettings()
    const coord = await sendRuntime({ type: 'JOB_MATE_COORD_GET' })
    if (coord && coord.ok) coordinatorState = coord
    const queue = await sendRuntime({ type: 'JOB_MATE_QUEUE_GET', payload: {} })
    if (queue && queue.ok) queueState = queue
    const progress = await sendRuntime({ type: 'JOB_MATE_PROGRESS_GET' })
    if (progress && progress.ok) {
      progressState = {
        records: progress.records || {},
        lastScan: progress.lastScan || {},
        summary: progress.summary || {},
        tracks: progress.tracks || {}
      }
    }
    const allTabs = await chrome.tabs.query({})
    const rows = []
    for (const tab of allTabs) {
      const platform = tabPlatform(tab)
      if (!platform || tab.id == null) continue
      rows.push({ tab, platform })
    }
    supportedTabs = rows
    if (!selectionInitialized && rows.length) {
      const chosen = new Set()
      rows.forEach((entry) => {
        if (!chosen.has(entry.platform.key)) {
          chosen.add(entry.platform.key)
          selectedTabs.add(entry.tab.id)
        }
      })
      selectionInitialized = true
    } else {
      const valid = new Set(rows.map((entry) => entry.tab.id))
      selectedTabs = new Set([...selectedTabs].filter((id) => valid.has(id)))
    }
    for (const entry of supportedTabs) entry.status = await getTabStatus(entry.tab)
    renderPlatforms()
    renderTabs()
  } catch (error) {
    setTip('刷新失败：' + String(error && error.message ? error.message : error), true)
  } finally {
    refreshing = false
  }
}

async function resetBreaker(platform) {
  const result = await sendRuntime({ type: 'JOB_MATE_COORD_BREAKER_RESET', payload: platform ? { platform } : {} })
  if (result && result.ok) {
    setTip(platform ? '已解除 ' + PLATFORM_NAMES[platform] + ' 的熔断' : '已解除全部平台熔断')
    await refresh()
  } else {
    setTip('解除熔断失败：' + ((result && (result.error || result.reason)) || '未知错误'), true)
  }
}

async function startSelected() {
  if (!supportedTabs.length) {
    setTip('没有可启动的招聘标签页', true)
    return
  }
  const chosen = supportedTabs.filter((entry) => selectedTabs.has(entry.tab.id))
  const firstPerPlatform = new Map()
  chosen.forEach((entry) => {
    if (!firstPerPlatform.has(entry.platform.key)) firstPerPlatform.set(entry.platform.key, entry)
  })
  const targets = [...firstPerPlatform.values()]
  if (!targets.length) {
    setTip('请先勾选至少一个招聘标签页', true)
    return
  }
  const lines = targets.map((entry) => entry.platform.name + ' 上限 ' +
    settings.autopilot.platformDailyLimits[entry.platform.key] + '/日 · 方向「' +
    settings.tracks[D.trackForPlatform(settings, entry.platform.key)].label + '」')
  const ok = confirm(
    '将通过扩展指挥台启动 ' + targets.length + ' 个平台标签页的自动巡航。\n\n' + lines.join('\n') +
    '\n\n每个平台会分别使用上面列出的自己的方向。' +
    '\n运行中方向会锁定；修改某平台方向不会影响其他平台。' +
    '\n同一平台只启动一个领跑标签页。自动巡航会批量点击投递，可能导致限流、降权或封号。确认继续？'
  )
  if (!ok) return

  const started = []
  const failed = []
  for (const entry of targets) {
    let result
    try {
      result = await chrome.tabs.sendMessage(entry.tab.id, { type: 'JOB_MATE_CONTROL', action: 'start' })
    } catch (error) {
      result = { ok: false, error: '内容脚本未就绪，请刷新该标签页' }
    }
    if (result && result.ok) started.push(entry.platform.name)
    else failed.push(entry.platform.name + '：' + ((result && (result.error || result.reason)) || '启动失败'))
  }
  setTip('已发送启动指令：' + (started.join('、') || '无') + (failed.length ? '；失败：' + failed.join('；') : ''), failed.length > 0)
  setTimeout(refresh, 1200)
}

async function syncOpenProgress() {
  const targets = supportedTabs.filter((entry) => Progress.SUPPORTED_PLATFORMS.indexOf(entry.platform.key) !== -1)
  if (!targets.length) {
    setTip('没有检测到已打开的 BOSS直聘或智联招聘页面。请先登录并打开沟通、消息或投递记录页。', true)
    return
  }
  const button = $('syncProgress')
  button.disabled = true
  button.textContent = '正在同步…'
  let scanned = 0
  let matched = 0
  let linked = 0
  let created = 0
  let updated = 0
  let hints = 0
  let ambiguous = 0
  let unmatched = 0
  let failed = 0
  for (const entry of targets) {
    try {
      const result = await chrome.tabs.sendMessage(entry.tab.id, {
        type: 'JOB_MATE_PROGRESS_SCAN',
        payload: { reason: 'popup', silent: true }
      })
      if (result && result.ok) {
        scanned++
        matched += Number(result.matched) || 0
        linked += Number(result.linked) || 0
        created += Number(result.created) || 0
        updated += Number(result.updated) || 0
        hints += Number(result.statusHints) || 0
        ambiguous += Number(result.ambiguous) || 0
        unmatched += Number(result.unmatched) || 0
      } else {
        failed++
      }
    } catch (e) {
      failed++
    }
  }
  button.disabled = false
  button.textContent = '同步已打开页面进展'
  if (scanned && matched) {
    setTip('已扫描 ' + scanned + ' 个 BOSS/智联页面，写入 ' + matched + ' 条明确进展（关联已投记录 ' + linked +
      ' 条，新建会话 ' + created + ' 条），状态更新 ' + updated + ' 条' +
      (failed ? '；' + failed + ' 个页面脚本未就绪，请刷新后重试' : ''))
  } else if (scanned) {
    setTip('已扫描 ' + scanned + ' 个页面：看到 ' + hints + ' 条状态文字，其中 ' + ambiguous + ' 条因同名/同公司多岗位无法确定，' +
      unmatched + ' 条未能对应到本扩展的已投记录。为避免记错，本次没有强行写入。', failed > 0)
  } else {
    setTip('未完成扫描：' + failed + ' 个页面脚本未就绪，请刷新招聘页后重试', true)
  }
  await refresh()
}

async function stopAll() {
  let stopped = 0
  try { await sendRuntime({ type: 'JOB_MATE_QUEUE_STOP' }) } catch (e) {}
  for (const entry of supportedTabs) {
    try {
      const result = await chrome.tabs.sendMessage(entry.tab.id, { type: 'JOB_MATE_CONTROL', action: 'stop' })
      if (result && result.ok) stopped++
    } catch (e) {}
  }
  setTip('已停止旧版后台队列，并向 ' + stopped + ' 个招聘标签页发送停止指令')
  setTimeout(refresh, 900)
}

async function clearCurrentQueue() {
  const pairs = PLATFORM_ORDER.map((platform) => ({ platform, track: D.trackForPlatform(settings, platform) }))
  const labels = [...new Set(pairs.map((x) => settings.tracks[x.track].label))]
  if (!confirm('清空各平台当前方向对应的旧版队列待投与失败任务？\n\n涉及方向：' + labels.join('、') +
    '\n不会删除已完成/已投记录，也不会影响未配置的其他方向。')) return
  let ok = true
  for (const pair of pairs) {
    try {
      const result = await sendRuntime({ type: 'JOB_MATE_QUEUE_CLEAR', payload: pair })
      if (!result || !result.ok) ok = false
    } catch (e) { ok = false }
  }
  if (ok) {
    setTip('已清空旧版队列待投与遗留隔离任务')
    await refresh()
  } else {
    setTip('清空队列失败：' + ((result && (result.error || result.reason)) || '未知错误'), true)
  }
}

$('refreshBtn').addEventListener('click', refresh)
$('startSelected').addEventListener('click', startSelected)
$('syncProgress').addEventListener('click', syncOpenProgress)
$('stopAll').addEventListener('click', stopAll)
$('clearQueue').addEventListener('click', clearCurrentQueue)
$('resetAll').addEventListener('click', () => resetBreaker(null))
$('openOptions').addEventListener('click', () => chrome.runtime.openOptionsPage())

refresh()
setInterval(refresh, 2500)
