;(function () {
  'use strict'

  if (window.top !== window.self) return
  if (document.getElementById('job-mate-assistant-root')) return

  var D = window.JobMateDefaults
  var M = window.JobMateMatcher
  var A = window.JobMateAdapters
  var Auto = window.JobMateAutopilot
  var Progress = window.JobMateProgress
  var R = window.JobMateResumeFit
  if (!D || !M || !A || !Auto || !Progress || !R) return

  var PROCESSED_KEY = 'jobMate.processed.v1'
  var queueFinishResolvers = []

  var state = {
    settings: D.normalizeSettings(null),
    rawJobs: [],
    jobs: [],
    open: false,
    busy: false,
    aiBusy: false,
    progressBusy: false,
    autoRunning: false,
    autoStop: false,
    runTrackId: '',
    processed: {},
    usedByPlatform: {},
    breakers: {},
    onlyRecommended: true,
    status: '点击“扫描当前页”开始。'
  }

  var host = document.createElement('div')
  host.id = 'job-mate-assistant-root'
  var shadow = host.attachShadow({ mode: 'open' })
  shadow.innerHTML = [
    '<style>',
    ':host{all:initial;position:fixed;right:18px;bottom:18px;z-index:2147483646;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif;color:#17201c}',
    '*{box-sizing:border-box}',
    'button,select,textarea,input{font:inherit}',
    '.jm-launcher{border:0;border-radius:999px;padding:12px 18px;background:#146c53;color:#fff;font-weight:700;box-shadow:0 10px 30px rgba(20,108,83,.32);cursor:pointer;letter-spacing:.02em}',
    '.jm-launcher:hover{background:#0f5944}',
    '.jm-panel{display:none;width:min(390px,calc(100vw - 24px));max-height:min(760px,calc(100vh - 32px));background:#f7faf8;border:1px solid #cfe0d8;border-radius:18px;box-shadow:0 20px 55px rgba(18,42,34,.25);overflow:hidden}',
    '.jm-panel.open{display:flex;flex-direction:column}',
    '.jm-head{padding:15px 16px 12px;background:linear-gradient(135deg,#123f34,#176d57);color:#fff}',
    '.jm-head-row{display:flex;align-items:center;justify-content:space-between;gap:10px}',
    '.jm-title{font-size:17px;font-weight:800;letter-spacing:.02em}',
    '.jm-badge{font-size:11px;padding:3px 8px;border-radius:999px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.25)}',
    '.jm-close{border:0;background:transparent;color:#fff;font-size:22px;line-height:1;cursor:pointer;padding:2px 4px}',
    '.jm-sub{margin-top:7px;font-size:12px;color:#d9eee6;line-height:1.55}',
    '.jm-body{padding:12px 14px 14px;overflow:auto}',
    '.jm-controls{display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:center}',
    '.jm-select{width:100%;min-width:0;border:1px solid #bdd4c9;border-radius:9px;padding:8px 9px;background:#fff;color:#18352c}',
    '.jm-btn{border:1px solid #b9cec4;border-radius:9px;padding:8px 11px;background:#fff;color:#173f32;font-weight:650;cursor:pointer;white-space:nowrap}',
    '.jm-btn:hover{border-color:#167158;background:#f0faf5}',
    '.jm-btn:disabled{opacity:.55;cursor:not-allowed}',
    '.jm-btn.primary{background:#14745a;border-color:#14745a;color:#fff}',
    '.jm-btn.primary:hover{background:#0e6049}',
    '.jm-auto-row{display:flex;align-items:center;gap:9px;margin-top:8px}',
    '.jm-progress-row{display:flex;align-items:center;gap:9px;margin-top:8px}',
    '.jm-progress-row .jm-btn{flex:0 0 auto}',
    '.jm-progress-note{font-size:11px;color:#687e74;line-height:1.4}',
    '.jm-btn.auto{flex:1;background:#9a3e1f;border-color:#9a3e1f;color:#fff}',
    '.jm-btn.auto:hover{background:#7f3117}',
    '.jm-btn.auto.running{background:#8a2525;border-color:#8a2525}',
    '.jm-auto-note{font-size:11px;color:#687e74;line-height:1.4}',
    '.jm-score-box{margin-top:8px;border:1px solid #cbdcd4;border-radius:10px;background:#fff;overflow:hidden}',
    '.jm-score-title{padding:7px 9px 5px;font-size:12px;font-weight:700;color:#194c3d}',
    '.jm-score-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:0 9px 8px}',
    '.jm-score-grid label{display:flex;flex-direction:column;gap:3px;font-size:10px;color:#5d766c}',
    '.jm-score-grid input{width:100%;border:1px solid #bfd2c8;border-radius:7px;padding:5px 6px;color:#153b2f;background:#f9fcfb}',
    '.jm-score-save{grid-column:1 / -1;border:0;border-radius:8px;padding:7px 9px;background:#176d57;color:#fff;font-weight:700;cursor:pointer}',
    '.jm-score-save:disabled{opacity:.55;cursor:not-allowed}',
    '.jm-score-hint{grid-column:1 / -1;font-size:10px;color:#6b8177;line-height:1.4}',
    '.jm-link{border:0;background:transparent;color:#0e6a53;padding:7px 2px;cursor:pointer;text-decoration:underline;font-size:12px}',
    '.jm-status{margin-top:10px;padding:8px 10px;border-radius:9px;background:#e8f4ef;color:#174f3d;font-size:12px;line-height:1.5}',
    '.jm-tools{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0 8px}',
    '.jm-tool-links{display:flex;align-items:center;gap:8px}',
    '.jm-check{display:flex;align-items:center;gap:6px;font-size:12px;color:#39574c}',
    '.jm-count{font-size:12px;color:#577267}',
    '.jm-list{display:flex;flex-direction:column;gap:9px}',
    '.jm-card{background:#fff;border:1px solid #d6e3dd;border-radius:12px;padding:11px 12px}',
    '.jm-card-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}',
    '.jm-job-title{font-size:14px;line-height:1.45;font-weight:750;color:#123e32;text-decoration:none;word-break:break-word}',
    'a.jm-job-title:hover{text-decoration:underline}',
    '.jm-score{flex:0 0 auto;border-radius:999px;padding:4px 8px;font-size:11px;font-weight:800;background:#edf1ef;color:#52635c}',
    '.jm-score.high{background:#dff5e8;color:#0a6b45}',
    '.jm-score.mid{background:#fff1cc;color:#805d00}',
    '.jm-company{margin-top:5px;font-size:12px;color:#435d53}',
    '.jm-meta{margin-top:6px;font-size:12px;color:#5c756b;display:flex;flex-wrap:wrap;gap:5px 9px}',
    '.jm-tags{margin-top:7px;display:flex;flex-wrap:wrap;gap:5px}',
    '.jm-tag{font-size:11px;padding:2px 7px;border-radius:6px;background:#eef3f1;color:#496359}',
    '.jm-tag.company{background:#e6f0fb;color:#28527a}',
    '.jm-tag.warntag{background:#fbe8e3;color:#99412f}',
    '.jm-reasons{margin:8px 0 0;padding-left:17px;font-size:12px;line-height:1.55;color:#285845}',
    '.jm-warnings{margin:6px 0 0;padding-left:17px;font-size:12px;line-height:1.5;color:#98620c}',
    '.jm-fit{margin-top:8px;padding:8px 9px;border-radius:9px;background:#eef5f2;border:1px solid #d3e3dc}',
    '.jm-fit-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px}',
    '.jm-fit-head span{font-weight:800;color:#17634d}',
    '.jm-fit p{margin:4px 0 0;font-size:11px;line-height:1.45;color:#516b61}',
    '.jm-fit.strong,.jm-fit.good{border-color:#b9dccd;background:#e7f5ee}',
    '.jm-fit.exploratory,.jm-fit.gap{border-color:#ead2a6;background:#fff7e7}',
    '.jm-fit.blocked{border-color:#e2b5a9;background:#fff0eb}',
    '.jm-fit.blocked .jm-fit-head span{color:#a13d2b}',
    '.jm-fit.confirm{border-color:#e5c890;background:#fff8e8}',
    '.jm-fit.confirm .jm-fit-head span{color:#8a5a06}',
    '.jm-fit.skip{border-color:#e2b5a9;background:#fff0eb}',
    '.jm-fit.skip .jm-fit-head span{color:#a13d2b}',
    '.jm-fit .jm-fit-blocker{color:#9b3b2a;font-weight:650}',
    '.jm-fit .jm-fit-confirm{color:#8a620d;font-weight:650}',
    '.jm-fit .jm-fit-role{color:#315f8a;font-weight:650}',
    '.jm-fit .jm-fit-risk{color:#8a620d}',
    '.jm-actions{display:flex;align-items:center;gap:8px;margin-top:9px}',
    '.jm-actions .jm-btn{padding:6px 10px;font-size:12px}',
    '.jm-greeting{margin-top:8px;font-size:12px;color:#345249;line-height:1.55}',
    '.jm-greeting summary{cursor:pointer;color:#176650;font-weight:650}',
    '.jm-greeting p{margin:6px 0 0;padding:8px 9px;background:#f4f8f6;border-radius:8px;white-space:pre-wrap}',
    '.jm-empty{padding:18px 10px;text-align:center;color:#647a71;font-size:13px;line-height:1.7}',
    '.jm-foot{margin-top:10px;font-size:11px;color:#71867d;line-height:1.5}',
    '@media(max-width:480px){:host{right:10px;bottom:10px}.jm-panel{width:calc(100vw - 20px);max-height:calc(100vh - 20px)}}',
    '</style>',
    '<button class="jm-launcher" id="jm-launcher" type="button">求职助手</button>',
    '<section class="jm-panel" id="jm-panel" aria-label="求职投递助手">',
    '  <header class="jm-head">',
    '    <div class="jm-head-row"><div class="jm-title">求职投递助手</div><div><span class="jm-badge">手动 + 自动双模式</span><button class="jm-close" id="jm-close" type="button" aria-label="关闭">×</button></div></div>',
    '    <div class="jm-sub">手动扫描不发送 · 自动巡航由你启动 · 不读 Cookie · 不绕过验证码</div>',
    '  </header>',
    '  <div class="jm-body">',
    '    <div class="jm-controls">',
    '      <select class="jm-select" id="jm-track" aria-label="投递方向"></select>',
    '      <button class="jm-btn primary" id="jm-scan" type="button">扫描当前页</button>',
    '      <button class="jm-btn" id="jm-ai" type="button">AI精排</button>',
    '    </div>',
    '    <div class="jm-auto-row">',
    '      <button class="jm-btn auto" id="jm-auto" type="button">自动巡航（批量投递）</button>',
    '      <span class="jm-auto-note" id="jm-autonote"></span>',
    '    </div>',
    '    <div class="jm-progress-row">',
    '      <button class="jm-btn" id="jm-progress" type="button">同步投递进展</button>',
    '      <span class="jm-progress-note">BOSS直聘 / 智联招聘 · 只读当前可见页面</span>',
    '    </div>',
    '    <div class="jm-score-box" id="jm-scores">',
    '      <div class="jm-score-title">本平台分数设置</div>',
    '      <div class="jm-score-grid">',
    '        <label>本地相关分<input id="jm-scorelocal" type="number" min="0" max="100" step="1"></label>',
    '        <label>简历适配分<input id="jm-scoreresume" type="number" min="0" max="100" step="1"></label>',
    '        <label>AI 分数<input id="jm-scoreai" type="number" min="0" max="100" step="1"></label>',
    '        <button class="jm-score-save" id="jm-scoresave" type="button">保存本平台阈值</button>',
    '        <div class="jm-score-hint" id="jm-scorehint">只影响当前平台；未保存的其他平台继续使用设置页里的全局默认值。</div>',
    '      </div>',
    '    </div>',
    '    <div class="jm-status" id="jm-status">正在读取设置…</div>',
    '    <div class="jm-tools">',
    '      <label class="jm-check"><input type="checkbox" id="jm-only" checked> 仅看待投/可考虑</label>',
    '      <div class="jm-tool-links"><button class="jm-link" id="jm-copylist" type="button">复制清单</button><button class="jm-link" id="jm-settings" type="button">设置</button></div>',
    '    </div>',
    '    <div class="jm-count" id="jm-count"></div>',
    '    <div class="jm-list" id="jm-list"></div>',
    '    <div class="jm-foot">自动话术可在设置中选择“平台默认”或“自定义追加”。平台默认只点原生按钮；自定义会在点击沟通后尝试发送当前方向填写的话术。核心能力纯本地可用；AI 为可选增强。不读 Cookie、不绕过验证码。</div>',
    '  </div>',
    '</section>'
  ].join('')
  document.documentElement.appendChild(host)

  var el = {}
  ;['launcher', 'panel', 'close', 'track', 'scan', 'ai', 'auto', 'progress', 'scores', 'scorelocal', 'scoreresume', 'scoreai', 'scoresave', 'scorehint', 'status', 'only', 'copylist', 'settings', 'count', 'list'].forEach(function (name) {
    el[name] = shadow.getElementById('jm-' + name)
  })
  el.autonote = shadow.getElementById('jm-autonote')

  function node(tag, className, text) {
    var n = document.createElement(tag)
    if (className) n.className = className
    if (text !== undefined) n.textContent = text
    return n
  }

  function effectiveScore(job) {
    return job.ai && Number.isFinite(job.ai.score) ? job.ai.score : job.local.score
  }

  function sortJobs() {
    state.jobs.sort(function (a, b) {
      return effectiveScore(b) - effectiveScore(a)
    })
  }

  function currentPlatformTrackId() {
    var platform = A.detectPlatform(location.hostname)
    return D.trackForPlatform(state.settings, platform ? platform.key : '')
  }

  function currentPlatformKey() {
    var platform = A.detectPlatform(location.hostname)
    return platform ? platform.key : ''
  }

  function effectiveAutopilotConfig(platformKey) {
    return Object.assign({}, state.settings.autopilot, D.scoreThresholdsForPlatform(state.settings, platformKey || ''))
  }

  function profileForTrack(track) {
    var trackProfile = track && typeof track === 'object' ? String(track.resumeSummary || '').trim() : ''
    return trackProfile || String(state.settings.profileSummary || '').trim()
  }

  function resumeFitOptions(track, platformKey, minScore) {
    var profile = state.settings.candidateProfile || {}
    var policies = state.settings.autopilot.jobPolicies || {}
    function preferGlobal(value, legacy) {
      return value !== undefined && value !== null && String(value).trim() !== '' ? value : legacy
    }
    return {
      resumeYears: preferGlobal(profile.years, track.resumeYears),
      resumeMajors: preferGlobal(profile.majors, track.resumeMajors),
      resumeDegree: preferGlobal(profile.degree, track.resumeDegree),
      resumeEducationType: preferGlobal(profile.educationType, track.resumeEducationType),
      resumeEnglishLevel: preferGlobal(profile.englishLevel, track.resumeEnglishLevel),
      resumeMinScore: minScore,
      enableRolePolicy: platformKey === 'boss',
      skipAlgorithmRd: policies.skipAlgorithmRd !== false,
      allowOpenAiRoles: policies.allowOpenAiRoles !== false,
      allowProjectBased: policies.allowProjectBased === true,
      strictMajorGate: policies.strictMajorGate !== false
    }
  }

  function fillTrackOptions() {
    el.track.textContent = ''
    Object.keys(state.settings.tracks).forEach(function (key) {
      var option = document.createElement('option')
      option.value = key
      option.textContent = state.settings.tracks[key].label
      el.track.appendChild(option)
    })
    el.track.value = state.runTrackId || currentPlatformTrackId()
  }

  function recomputeJobs(trackOverride) {
    var track = trackOverride && typeof trackOverride === 'object'
      ? trackOverride
      : state.settings.tracks[trackOverride || state.runTrackId || currentPlatformTrackId()]
    state.jobs = state.rawJobs.map(function (raw) { return evaluateJob(raw, track) })
    sortJobs()
  }

  function evaluateJob(raw, track) {
    var scoreThresholds = D.scoreThresholdsForPlatform(state.settings, raw.platform || '')
    return {
      id: raw.id,
      platform: raw.platform,
      platformName: raw.platformName,
      title: raw.title,
      company: raw.company,
      salary: raw.salary,
      location: raw.location,
      tags: raw.tags || [],
      text: raw.text || '',
      url: raw.url || '',
      fromDetail: !!raw.fromDetail,
      processed: !!state.processed[raw.id],
      local: M.evaluate(raw, track, profileForTrack(track), {
        staleDays: state.settings.autopilot.zombieDays,
        companyPreferences: state.settings.companyFilters
      }),
      resumeFit: R.evaluate(raw, profileForTrack(track), resumeFitOptions(
        track,
        raw.platform,
        scoreThresholds.resumeMinScore
      )),
      localGreeting: M.greetingFor(raw, track)
    }
  }

  function visibleJobs() {
    if (!state.onlyRecommended) return state.jobs
    var thresholds = D.scoreThresholdsForPlatform(state.settings, currentPlatformKey())
    return state.jobs.filter(function (job) {
      return effectiveScore(job) >= thresholds.minScore && R.isRecommended(job.resumeFit)
    })
  }

  function renderJob(job) {
    var card = node('article', 'jm-card')
    var top = node('div', 'jm-card-top')
    var title
    if (/^https?:\/\//i.test(job.url)) {
      title = node('a', 'jm-job-title', job.title)
      title.href = job.url
      title.target = '_blank'
      title.rel = 'noopener noreferrer'
    } else {
      title = node('div', 'jm-job-title', job.title)
    }
    top.appendChild(title)

    var scoreValue = effectiveScore(job)
    var score = node('span', 'jm-score ' + (scoreValue >= 75 ? 'high' : scoreValue >= 55 ? 'mid' : ''), (job.ai ? 'AI ' : '本地 ') + scoreValue)
    top.appendChild(score)
    card.appendChild(top)

    if (job.company) card.appendChild(node('div', 'jm-company', job.company))
    var meta = node('div', 'jm-meta')
    if (job.salary) meta.appendChild(node('span', '', job.salary))
    if (job.location) meta.appendChild(node('span', '', job.location))
    if (job.platformName) meta.appendChild(node('span', '', job.platformName))
    if (job.processed) meta.appendChild(node('span', '', '已记录处理'))
    if (meta.childNodes.length) card.appendChild(meta)

    if (job.resumeFit) {
      var fit = job.resumeFit
      var fitBox = node('div', 'jm-fit ' + fit.level + ' ' + (fit.decision || ''))
      var fitHead = node('div', 'jm-fit-head')
      fitHead.appendChild(node('strong', '', '简历适配度'))
      var fitTitle = fit.decisionLabel || fit.label
      fitHead.appendChild(node('span', '', fit.score === null ? fitTitle : fitTitle + ' · ' + fit.score))
      fitBox.appendChild(fitHead)
      if (fit.role && fit.role.key !== 'general') fitBox.appendChild(node('p', 'jm-fit-role', '岗位身份：' + fit.role.label))
      if (fit.jobForm && fit.jobForm.key !== 'standard') fitBox.appendChild(node('p', 'jm-fit-role', '岗位形式：' + fit.jobForm.label))
      fitBox.appendChild(node('p', '', fit.summary))
      ;(fit.blockers || []).slice(0, 2).forEach(function (reason) { fitBox.appendChild(node('p', 'jm-fit-blocker', '硬性缺口：' + reason)) })
      ;(fit.unconfirmed || []).slice(0, 2).forEach(function (reason) { fitBox.appendChild(node('p', 'jm-fit-confirm', '先确认：' + reason)) })
      ;(fit.risks || []).slice(0, 2).forEach(function (reason) { fitBox.appendChild(node('p', 'jm-fit-risk', '需核对：' + reason)) })
      card.appendChild(fitBox)
    }

    var companyInfo = job.local && job.local.company
    var hasCompanyChips = companyInfo && (companyInfo.knownOwnership || companyInfo.knownSize || companyInfo.allowed === false)
    if ((job.tags && job.tags.length) || hasCompanyChips) {
      var tagBox = node('div', 'jm-tags')
      if (companyInfo && companyInfo.knownOwnership) tagBox.appendChild(node('span', 'jm-tag company', companyInfo.ownershipLabel))
      if (companyInfo && companyInfo.knownSize) tagBox.appendChild(node('span', 'jm-tag company', companyInfo.sizeLabel))
      if (companyInfo && companyInfo.allowed === false) tagBox.appendChild(node('span', 'jm-tag warntag', '企业筛选不符'))
      job.tags.slice(0, 6).forEach(function (tag) { tagBox.appendChild(node('span', 'jm-tag', tag)) })
      card.appendChild(tagBox)
    }

    var positives = job.ai && job.ai.reasons && job.ai.reasons.length ? job.ai.reasons : job.local.positives
    if (positives && positives.length) {
      var reasons = node('ul', 'jm-reasons')
      positives.slice(0, 4).forEach(function (reason) { reasons.appendChild(node('li', '', reason)) })
      card.appendChild(reasons)
    }
    if (job.local.warnings && job.local.warnings.length) {
      var warnings = node('ul', 'jm-warnings')
      job.local.warnings.slice(0, 3).forEach(function (reason) { warnings.appendChild(node('li', '', reason)) })
      card.appendChild(warnings)
    }

    var greetingMode = state.settings.autopilot.greetingMode === 'custom' ? 'custom' : 'platform'
    var greeting = greetingMode === 'custom'
      ? job.localGreeting
      : (job.ai && job.ai.greeting ? job.ai.greeting : job.localGreeting)
    var actions = node('div', 'jm-actions')
    var copy = node('button', 'jm-btn', '复制参考话术（手动）')
    copy.type = 'button'
    copy.addEventListener('click', async function () {
      var ok = await copyText(greeting)
      state.status = ok
        ? (greetingMode === 'custom'
            ? '已复制当前方向自定义话术；自动巡航开启自定义模式时会尝试发送它。'
            : '已复制参考话术。当前为平台默认模式，自动巡航不会追加这条话术。')
        : '复制失败，请展开参考话术手动复制。'
      renderStatus()
    })
    actions.appendChild(copy)
    if (/^https?:\/\//i.test(job.url)) {
      var open = node('a', 'jm-btn', '打开岗位')
      open.href = job.url
      open.target = '_blank'
      open.rel = 'noopener noreferrer'
      actions.appendChild(open)
    } else {
      actions.appendChild(node('span', 'jm-tag', '请在原页面点击岗位卡片'))
    }
    card.appendChild(actions)

    var details = node('details', 'jm-greeting')
    details.appendChild(node('summary', '', greetingMode === 'custom'
      ? '查看自定义自动话术（点击沟通后尝试发送）'
      : '查看参考话术（平台默认模式下不会追加发送）'))
    details.appendChild(node('p', '', greeting))
    card.appendChild(details)
    return card
  }

  function syncScoreFields(force) {
    var platform = A.detectPlatform(location.hostname)
    var platformKey = platform ? platform.key : ''
    var limits = D.scoreThresholdsForPlatform(state.settings, platformKey)
    var active = shadow.activeElement
    var editing = active === el.scorelocal || active === el.scoreresume || active === el.scoreai
    if (force || !editing) {
      el.scorelocal.value = limits.minScore
      el.scoreresume.value = limits.resumeMinScore
      el.scoreai.value = limits.aiMinScore
    }
    var disabled = state.busy || state.autoRunning || state.aiBusy
    el.scorelocal.disabled = disabled
    el.scoreresume.disabled = disabled
    el.scoreai.disabled = disabled
    el.scoresave.disabled = disabled
    if (!platform) {
      el.scorehint.textContent = '当前页面不在支持的招聘平台内，分数设置不会保存。'
      return
    }
    var override = state.settings.autopilot.platformScores && state.settings.autopilot.platformScores[platformKey]
    el.scorehint.textContent = override
      ? platform.name + '已独立设置；修改后点击保存，只影响本平台。'
      : platform.name + '当前沿用全局默认；保存后只覆盖本平台。'
  }

  function renderStatus() {
    el.status.textContent = state.status
    el.ai.disabled = state.aiBusy || state.busy
    el.scan.disabled = state.busy || state.aiBusy
    el.progress.disabled = state.progressBusy || state.busy || state.aiBusy
    el.progress.textContent = state.progressBusy ? '正在同步…' : '同步投递进展'
    var platform = A.detectPlatform(location.hostname)
    var platformKey = platform ? platform.key : ''
    var breaker = platformKey ? state.breakers[platformKey] : null
    el.auto.disabled = (state.busy && !state.autoRunning) || state.aiBusy || (!!breaker && !state.autoRunning)
    el.track.disabled = state.busy || state.autoRunning || state.aiBusy
    el.auto.classList.toggle('running', state.autoRunning)
    el.auto.textContent = state.autoRunning ? '停止自动巡航' : '自动巡航（批量投递）'
    var hasAiKey = !!String(state.settings.aiApiKey || '').trim()
    el.ai.style.display = hasAiKey ? '' : 'none'
    el.ai.textContent = state.aiBusy ? 'AI评估中…' : 'AI精排'
    var cfg = effectiveAutopilotConfig(platformKey)
    var platformLimit = Number(cfg.platformDailyLimits[platformKey]) || 150
    var platformUsed = Number(state.usedByPlatform[platformKey]) || 0
    var aiModeText = cfg.aiGateEnabled
      ? (hasAiKey ? 'AI闸门≥' + cfg.aiMinScore : 'AI未配置Key→本地规则')
      : '纯本地规则'
    var greetingModeText = cfg.greetingMode === 'custom' ? '自定义追加' : '平台默认'
    syncScoreFields(false)
    el.autonote.textContent = breaker
      ? '本平台今日已熔断：' + (breaker.reason || '风控提示') + '；请在扩展弹窗手动解除'
      : '本平台今日 ' + platformUsed + '/' + platformLimit + ' · 本地≥' + cfg.minScore + ' · 简历≥' + cfg.resumeMinScore + ' · ' + cfg.maxPages + '页 · ' +
        (cfg.delayMinMs / 1000) + '–' + (cfg.delayMaxMs / 1000) + '秒 · ' + aiModeText + ' · 话术:' + greetingModeText + ' · 僵尸>' + cfg.zombieDays + '天'
  }

  function render() {
    el.panel.classList.toggle('open', state.open)
    el.launcher.style.display = state.open ? 'none' : 'block'
    renderStatus()
    el.only.checked = state.onlyRecommended

    var shown = visibleJobs()
    var thresholds = D.scoreThresholdsForPlatform(state.settings, currentPlatformKey())
    var recommended = state.jobs.filter(function (job) {
      return effectiveScore(job) >= thresholds.minScore && R.isRecommended(job.resumeFit)
    }).length
    el.count.textContent = state.jobs.length
      ? ('共 ' + state.jobs.length + ' 个岗位，当前显示 ' + shown.length + ' 个；本地≥' + thresholds.minScore + '、简历≥' + thresholds.resumeMinScore + ' 可投 ' + recommended + ' 个')
      : ''
    el.list.textContent = ''

    if (!shown.length) {
      var text = state.jobs.length
        ? '当前筛选下没有达到本平台阈值的岗位。取消“仅看待投/可考虑”可查看全部岗位和扣分原因。'
        : '还没有扫描结果。请在职位列表页手动加载完成后点击“扫描当前页”。'
      el.list.appendChild(node('div', 'jm-empty', text))
      return
    }
    shown.forEach(function (job) { el.list.appendChild(renderJob(job)) })
  }

  function refreshLiveCard(item) {
    if (!item) return null
    if (item.card && item.card.isConnected !== false) return item.card
    // React 列表常在选中一张卡片后替换节点；旧句柄断开时，按岗位 ID 从当前 DOM 取回新句柄。
    var live = A.scanPageWithHandles(document, location)
    var matched = live.items.find(function (entry) {
      if (!entry.card) return false
      if (entry.job.id === item.job.id) return true
      if (entry.job.url && item.job.url) return entry.job.url === item.job.url
      return entry.job.title === item.job.title && entry.job.company === item.job.company
    })
    if (matched) item.card = matched.card
    return item.card || null
  }

  async function enrichInlineDetails(items, platform, progress) {
    var flow = Auto.getPlatformFlow(platform)
    if (!flow.inlineDetail || !items || !items.length) return items
    for (var i = 0; i < items.length; i++) {
      if (state.autoStop) break
      var item = items[i]
      if (!item || !item.card || !item.job) continue
      item.detailEnriched = false
      if (progress) progress(i + 1, items.length, item.job.title)
      if (!refreshLiveCard(item)) continue
      // 虚拟列表只渲染附近卡片；先把当前候选滚到可视区域，点击和读取才稳定。
      try { item.card.scrollIntoView({ block: 'nearest', behavior: 'auto' }) } catch (e) {}
      await Auto.sleep(80)
      var beforeDetail = A.readDetail(document, platform, location)
      Auto.activateBossCard(item.card, flow.preventNavigation)
      var detail = null
      var startedAt = Date.now()
      while (Date.now() - startedAt < flow.detailWaitMs) {
        if (state.autoStop) break
        await Auto.sleep(flow.detailPollMs)
        if (state.autoStop) break
        var current = A.readDetail(document, platform, location)
        var changedAfterClick = current && (!beforeDetail ||
          beforeDetail.title !== current.title || beforeDetail.company !== current.company)
        if (current && (Auto.detailMatchesJob(current, item.job) ||
            (changedAfterClick && Auto.titlesMatch(item.job.title, current.title)))) {
          detail = current
          break
        }
      }
      if (detail) {
        var merged = A.mergeDetailIntoJob(item.job, detail)
        Object.keys(merged).forEach(function (key) { item.job[key] = merged[key] })
        item.detailEnriched = true
      }
    }
    return items
  }

  async function scanCurrentPage() {
    if (state.busy || state.aiBusy) return
    state.busy = true
    var page = A.scanPageWithHandles(document, location)
    try {
      if (!page.platform) {
        state.status = '当前域名不在支持列表中。'
        return
      }
      if (!page.items.length) {
        state.rawJobs = []
        state.jobs = []
        state.status = '未发现岗位卡片。请确认当前页已加载职位列表。'
        return
      }
      var scanFlow = Auto.getPlatformFlow(page.platform)
      // 手动扫描只做快速卡片初分，不阻塞打开详情。自动巡航会在准备投递当前岗位时读取详情并重评。
      state.rawJobs = page.items.map(function (item) { return item.job })
      recomputeJobs()
      state.status = '已只读扫描 ' + page.platform.name + ' 当前页 ' + state.rawJobs.length + ' 个岗位' +
        (scanFlow.inlineDetail
          ? '，当前为卡片初分；自动巡航会逐岗读取当前详情并重评，达到设定分才投递。'
          : (page.platform.key === '51job'
            ? '，当前显示卡片分；自动巡航会直接在当前新版 51job 岗位卡片上点击“投递/去聊聊”。'
            : '，当前显示卡片初分；未发送任何请求。启动自动巡航后会在后台详情页读取 JD 并统一重评，达到设定分才投递。'))
    } finally {
      state.busy = false
      render()
    }
  }

  async function runAi() {
    if (state.aiBusy || state.busy) return
    if (!state.rawJobs.length) await scanCurrentPage()
    if (!state.jobs.length) return
    var settings = state.settings
    if (!String(settings.aiApiKey || '').trim()) {
      state.status = '尚未配置 AI Key。点击“设置与 AI Key”，可选择 DeepSeek 或 OpenAI 并填写自己的 API Key。'
      renderStatus()
      return
    }

    var candidates = state.jobs.slice().sort(function (a, b) { return b.local.score - a.local.score }).slice(0, 15)
    state.aiBusy = true
    state.status = '正在调用 ' + (settings.aiProvider === 'openai' ? 'OpenAI' : 'DeepSeek') + ' 评估本地分数较高的 ' + candidates.length + ' 个岗位…'
    renderStatus()

    try {
      var track = settings.tracks[currentPlatformTrackId()]
      var response = await chrome.runtime.sendMessage({
        type: 'JOB_MATE_AI_SCORE',
        payload: {
          provider: settings.aiProvider,
          apiKey: settings.aiApiKey,
          model: settings.aiModel,
          profileSummary: profileForTrack(track),
          track: { label: track.label, mustKeywords: track.mustKeywords },
          jobs: candidates
        }
      })
      if (!response || !response.ok) throw new Error((response && response.error) || 'AI 评估失败')
      var byId = {}
      response.results.forEach(function (row) { byId[row.id] = row })
      var count = 0
      state.jobs.forEach(function (job) {
        if (byId[job.id]) {
          job.ai = byId[job.id]
          count++
        }
      })
      sortJobs()
      state.status = 'AI 已评估 ' + count + ' 个岗位。AI 分数与理由仅供参考，请核对原文后由你手动投递。'
    } catch (error) {
      state.status = 'AI 精排失败：' + String(error && error.message ? error.message : error)
    } finally {
      state.aiBusy = false
      render()
    }
  }

  async function coordinator(type, payload) {
    try {
      var response = await chrome.runtime.sendMessage({ type: type, payload: payload || {} })
      return response && typeof response === 'object' ? response : { ok: false, reason: 'no_response' }
    } catch (e) {
      var message = String(e && e.message ? e.message : e)
      if (/Extension context invalidated/i.test(message)) {
        return {
          ok: false,
          reason: 'context_invalidated',
          error: '扩展刚刚被更新或重新加载，当前招聘页面仍在使用旧脚本。请按 Ctrl+R 刷新当前招聘页面后再启动。'
        }
      }
      return { ok: false, reason: 'coordinator_error', error: message }
    }
  }

  function applyCoordinatorState(response) {
    if (!response || typeof response !== 'object') return
    if (response.processed && typeof response.processed === 'object') state.processed = response.processed
    if (response.usedByPlatform && typeof response.usedByPlatform === 'object') {
      state.usedByPlatform = response.usedByPlatform
    }
    if (response.breakers && typeof response.breakers === 'object') state.breakers = response.breakers
  }

  var progressSyncPromise = null

  function progressSummaryText(summary, platformKey) {
    var counts = summary && summary[platformKey] ? summary[platformKey] : {}
    var parts = ['interview', 'rejected', 'interested', 'replied', 'resume_viewed', 'message_read', 'resume_sent', 'message_delivered']
      .filter(function (status) { return Number(counts[status]) > 0 })
      .map(function (status) { return Progress.statusLabel(status) + ' ' + Number(counts[status]) })
    return parts.join(' · ')
  }

  async function syncVisibleProgress(options) {
    options = options || {}
    if (progressSyncPromise) return progressSyncPromise
    var silent = !!options.silent
    var platform = A.detectPlatform(location.hostname)
    var platformKey = platform ? platform.key : ''
    if (!platform || Progress.SUPPORTED_PLATFORMS.indexOf(platformKey) === -1) {
      var unsupported = {
        ok: false,
        reason: 'unsupported_platform',
        error: '投递进展同步目前先支持 BOSS直聘和智联招聘；请在对应平台的沟通、消息或投递记录页操作。'
      }
      if (!silent) {
        state.status = unsupported.error
        renderStatus()
      }
      return unsupported
    }

    progressSyncPromise = (async function () {
      if (!silent) {
        state.progressBusy = true
        renderStatus()
      }
      try {
        var latest = await coordinator('JOB_MATE_COORD_GET')
        if (latest.ok) applyCoordinatorState(latest)
        var scan = Progress.collectVisibleProgress(document, platformKey, state.processed, location.href)
        if (!scan.ok) {
          var scanError = {
            ok: false,
            reason: scan.reason || 'scan_failed',
            error: '当前页面无法读取投递进展，请刷新页面后重试。'
          }
          if (!silent) {
            state.status = scanError.error
            renderStatus()
          }
          return scanError
        }
        var saved = await coordinator('JOB_MATE_PROGRESS_SYNC', {
          platform: platformKey,
          pageUrl: location.href,
          pageKind: scan.pageKind,
          observations: scan.observations,
          statusHints: scan.statusHints,
          unmatched: scan.unmatched,
          ambiguous: scan.ambiguous
        })
        var result = {
          ok: !!(saved && saved.ok),
          platform: platformKey,
          matched: Number(saved && saved.matched) || 0,
          linked: Number(saved && saved.linked) || 0,
          created: Number(saved && saved.created) || 0,
          updated: Number(saved && saved.updated) || 0,
          unchanged: Number(saved && saved.unchanged) || 0,
          statusHints: scan.statusHints,
          unmatched: scan.unmatched,
          ambiguous: scan.ambiguous,
          pageKind: scan.pageKind,
          summary: saved && saved.summary ? saved.summary : {},
          error: saved && (saved.error || saved.reason)
        }
        if (!silent) {
          if (!result.ok) {
            state.status = '同步投递进展失败：' + (result.error || '后台未返回结果')
          } else if (!result.matched) {
            if (scan.statusHints > 0) {
              state.status = platform.name + ' 当前页看到 ' + scan.statusHints + ' 条状态文字，但无法可靠对应到已投记录' +
                (scan.ambiguous ? '（有 ' + scan.ambiguous + ' 条存在多个同名候选）' : '') +
                '。为避免记错，本次没有写入；可打开具体岗位的沟通或申请详情页后再同步。'
            } else {
              state.status = platform.name + ' 当前可见页面没有发现“已读、已投递简历、约面、不合适”等明确状态。' +
                '请打开沟通列表、消息中心或投递/申请记录页后再扫描；扩展不会把没有扫到等同于无回应。'
            }
          } else {
            var totals = progressSummaryText(result.summary, platformKey)
            state.status = '已同步 ' + platform.name + ' 投递进展：写入 ' + result.matched + ' 条明确进展，其中 ' +
              result.linked + ' 条关联到扩展已投记录，新建 ' + result.created + ' 条会话记录；状态更新 ' +
              result.updated + ' 条，' + result.unchanged + ' 条未变化。' +
              (totals ? '当前台账：' + totals + '。' : '') +
              '状态均来自当前页面明确文字；未发现的进展不会推定为拒绝或无回应。'
          }
          renderStatus()
        }
        return result
      } catch (error) {
        var failed = {
          ok: false,
          reason: 'progress_sync_error',
          error: String(error && error.message ? error.message : error)
        }
        if (!silent) {
          state.status = '同步投递进展失败：' + failed.error
          renderStatus()
        }
        return failed
      } finally {
        progressSyncPromise = null
        if (!silent) {
          state.progressBusy = false
          renderStatus()
        }
      }
    })()
    return progressSyncPromise
  }

  async function scanOpenPlatformProgress(reason) {
    try {
      var response = await chrome.runtime.sendMessage({
        type: 'JOB_MATE_PROGRESS_SCAN_OPEN',
        payload: { reason: reason || 'automatic' }
      })
      return response && typeof response === 'object' ? response : { ok: false, reason: 'no_response' }
    } catch (e) {
      return { ok: false, reason: 'scan_open_error', error: String(e && e.message ? e.message : e) }
    }
  }

  async function loadProcessed() {
    var response = await coordinator('JOB_MATE_COORD_GET')
    if (response.ok) {
      applyCoordinatorState(response)
      return
    }
    // 兼容从旧版直接写入的记录；新版以 background 协调器为唯一写入方。
    try {
      var raw = await chrome.storage.local.get(PROCESSED_KEY)
      var value = raw && raw[PROCESSED_KEY]
      state.processed = value && typeof value === 'object' ? value : {}
      var fallbackUsed = {}
      var todayKey = Auto.localDateKey(Date.now())
      Object.keys(state.processed).forEach(function (id) {
        var entry = state.processed[id]
        if (entry && entry.platform && Auto.localDateKey(entry.ts) === todayKey && /^clicked/.test(String(entry.status || ''))) {
          fallbackUsed[entry.platform] = (fallbackUsed[entry.platform] || 0) + 1
        }
      })
      state.usedByPlatform = fallbackUsed
    } catch (e) {
      state.processed = {}
      state.usedByPlatform = {}
    }
  }

  function setAutoProgress(text) {
    state.status = text
    renderStatus()
  }

  async function waitForQueueTick(ms) {
    var resolver = null
    var eventPromise = new Promise(function (resolve) {
      resolver = resolve
      queueFinishResolvers.push(resolve)
    })
    await Promise.race([Auto.sleep(ms || 1400), eventPromise])
    var index = queueFinishResolvers.indexOf(resolver)
    if (index !== -1) queueFinishResolvers.splice(index, 1)
  }

  async function waitForSignatureChange(platform, before, timeoutMs, options) {
    options = options || {}
    var nudgeCount = 0
    return Auto.waitForPageAdvance({
      beforeSignature: before,
      timeoutMs: timeoutMs || 45000,
      pollMs: 500,
      stableMs: 800,
      idleMs: options.idleMs || 1300,
      onIdle: options.scrollOnIdle ? async function () {
        nudgeCount++
        await Auto.nudgeScrollTowardListEnd(document, platform)
        if (typeof options.onNudge === 'function') options.onNudge(nudgeCount)
      } : null,
      isRisk: function () { return Auto.pageHasRiskMessage(document) },
      isCancelled: function () { return state.autoStop },
      read: function () { return A.scanPage(document, location) }
    })
  }

  async function handlePostClickDialogs(platform) {
    var flow = Auto.getPlatformFlow(platform)
    var noticeWindowMs = Math.max(900, Number(flow.postClickNoticeMs) || 1300)
    var dismissedNotice = false
    var confirmText = ''
    var platformLimitText = ''
    var deadline = Date.now() + noticeWindowMs
    while (Date.now() < deadline) {
      var limitNotice = Auto.findPlatformLimitNotice(document)
      if (limitNotice) {
        platformLimitText = limitNotice.text || '页面提示已达到平台当日上限'
        if (Auto.dismissPlatformLimitNotice(document)) {
          dismissedNotice = true
          await Auto.sleep(220)
        }
        break
      }
      if (Auto.pageHasRiskMessage(document)) break
      if (Auto.dismissSuccessNotice(document) || Auto.dismissTransientOverlay(document)) {
        dismissedNotice = true
        await Auto.sleep(220)
        continue
      }
      if (!confirmText) {
        var confirm = Auto.findConfirmButton(document)
        if (confirm) {
          confirmText = confirm.text
          confirm.element.click()
          await Auto.sleep(700)
          deadline = Date.now() + Math.max(900, noticeWindowMs - 400)
          continue
        }
      }
      await Auto.sleep(180)
    }
    return { dismissedNotice: dismissedNotice, confirmText: confirmText, platformLimitText: platformLimitText }
  }

  async function runAutopilotInline(trigger) {
    if (state.autoRunning) {
      state.autoStop = true
      state.status = '正在停止自动巡航…当前步骤结束后停止。'
      renderStatus()
      return
    }
    if (state.busy || state.aiBusy) return

    var cfg = state.settings.autopilot
    var runTrackId = currentPlatformTrackId()
    var runTrack = JSON.parse(JSON.stringify(state.settings.tracks[runTrackId]))
    var greetingMode = cfg.greetingMode === 'custom' ? 'custom' : 'platform'
    var greetingModeText = greetingMode === 'custom'
      ? '自定义追加：点击沟通后尝试发送当前方向模板' + (String(runTrack.greetingTemplate || '').trim() ? '' : '（当前模板为空，将保留平台默认）')
      : '平台默认：扩展不追加任何消息'
    var currentPlatform = A.detectPlatform(location.hostname)
    if (!currentPlatform) {
      state.status = '当前域名不在支持列表，无法启动自动巡航。'
      render()
      return
    }
    var platformKey = currentPlatform.key
    cfg = effectiveAutopilotConfig(platformKey)
    var platformFlow = Auto.getPlatformFlow(currentPlatform)
    var platformLimit = Number(cfg.platformDailyLimits[platformKey]) || 150
    var hasAiKey = !!String(state.settings.aiApiKey || '').trim()
    var aiGateActive = !!(cfg.aiGateEnabled && hasAiKey)
    var aiGateText = aiGateActive
      ? ('开启：本页最多 AI 评估 ' + cfg.aiMaxPerPage + ' 个，AI 分需 ≥ ' + cfg.aiMinScore)
      : (cfg.aiGateEnabled ? '已开启但未配置 API Key，本次降级为仅本地分' : '关闭，仅使用本地分')
    var warning = [
      '自动巡航会在当前职位列表页内逐岗处理：滑到当前岗位，需要时只读当前详情并立即评分；达到最低本地分就点击原生投递按钮，不攒数量、不等批次。',
      '',
      '这会违反部分招聘平台的自动化规则，可能导致限流、降权或封号。你已选择自行承担相关风险。',
      '',
      '投递方向：' + runTrack.label + '（本轮锁定，运行中不可切换）',
      currentPlatform.name + ' 每日最多点击：' + platformLimit + ' 个（各平台独立计数，其他平台不受影响）',
      '最低本地分：' + cfg.minScore,
      '最低简历适配分：' + cfg.resumeMinScore,
      '统一投递规则：先硬跳过明确排除词、僵尸风险和已关闭岗位；通过后本地总分 ≥ ' + cfg.minScore + ' 就投递',
      '自动投递话术：' + greetingModeText +
        (greetingMode === 'custom' ? '；部分平台若已自动发送账号默认招呼语，自定义内容可能作为第二条追加消息' : ''),
      'AI 质量闸门：' + aiGateText,
      '最多翻页：' + cfg.maxPages + ' 页',
      '每次点击间隔：' + (cfg.delayMinMs / 1000) + '–' + (cfg.delayMaxMs / 1000) + ' 秒',
      '僵尸/关闭过滤：中度或高度僵尸风险、已下线/停止招聘/已招满直接跳过（活跃阈值 ' + cfg.zombieDays + ' 天）',
      '',
      '遇到登录失效、验证码、频控或“环境异常”会立即停止，不会尝试绕过。确认开始？'
    ].join('\n')
    if (!(trigger && trigger.confirmedRisk) && !window.confirm(warning)) return

    var initial = await coordinator('JOB_MATE_COORD_GET')
    if (!initial.ok) {
      state.status = '多标签页协调器不可用，已取消启动：' + (initial.error || initial.reason || '未知错误')
      render()
      return
    }
    applyCoordinatorState(initial)
    if (state.breakers[platformKey]) {
      state.status = currentPlatform.name + ' 今日已熔断：' + (state.breakers[platformKey].reason || '风控提示') +
        '。请在扩展工具栏弹窗中确认后手动解除，其他平台不受影响。'
      render()
      return
    }
    var initialUsed = Number(state.usedByPlatform[platformKey]) || 0
    if (initialUsed >= platformLimit) {
      state.status = currentPlatform.name + ' 今日已记录点击 ' + initialUsed + ' 个，达到本平台上限 ' + platformLimit + '，本平台今日停止；其他平台不受影响，明日自动重置。'
      render()
      return
    }

    var lease = await coordinator('JOB_MATE_COORD_LEASE_ACQUIRE', { platform: platformKey })
    if (!lease.ok) {
      applyCoordinatorState(lease)
      if (lease.reason === 'lease_busy') {
        state.status = currentPlatform.name + ' 已有另一个标签页在领跑自动巡航；本标签页保持待命。同一平台只允许一个自动巡航标签页。'
      } else if (lease.reason === 'breaker_open') {
        state.status = currentPlatform.name + ' 已熔断，请到扩展弹窗手动解除后再启动。'
      } else {
        state.status = '无法取得本平台自动巡航租约：' + (lease.error || lease.reason || '未知错误')
      }
      render()
      return
    }

    state.autoRunning = true
    state.autoStop = false
    state.busy = true
    state.runTrackId = runTrackId
    scanOpenPlatformProgress('autopilot_start')
    await coordinator('JOB_MATE_QUEUE_STOP')
    await coordinator('JOB_MATE_QUEUE_CLEAR', { track: runTrackId })
    var pagesDone = 0
    var clicked = 0
    var skippedLow = 0
    var skippedExcluded = 0
    var skippedCompany = 0
    var skippedZombie = 0
    var skippedDone = 0
    var skippedResume = 0
    var skippedAi = 0
    var noButton = 0
    var alreadyContacted = 0
    var bossDetailNoButton = 0
    var stopReason = '达到最多翻页数'
    var visited = {}
    var detailCache = {}
    var detailAttempts = {}
    var heartbeatTimer = null

    function replaceStateJob(evaluated) {
      if (!evaluated) return
      var index = -1
      for (var si = 0; si < state.jobs.length; si++) {
        if (state.jobs[si].id === evaluated.id) {
          index = si
          break
        }
      }
      if (index >= 0) state.jobs[index] = evaluated
      else state.jobs.push(evaluated)
      sortJobs()
    }

    async function tripPlatformBreaker(reason) {
      var result = await coordinator('JOB_MATE_COORD_BREAKER_TRIP', { platform: platformKey, reason: reason })
      applyCoordinatorState(result)
      return result
    }

    try {
      heartbeatTimer = setInterval(function () {
        coordinator('JOB_MATE_COORD_HEARTBEAT', { platform: platformKey }).then(function (hb) {
          if (!state.autoRunning) return
          applyCoordinatorState(hb)
          if (!hb.ok) {
            if (hb.reason === 'breaker_open') stopReason = currentPlatform.name + ' 已被全局熔断'
            else if (hb.reason === 'lease_lost') stopReason = '平台领跑租约已丢失'
            else stopReason = '协调器心跳失败：' + (hb.error || hb.reason || '未知错误')
            state.autoStop = true
          }
        })
      }, 20000)
      while (!state.autoStop && pagesDone < cfg.maxPages) {
        if (Auto.pageHasPlatformLimitMessage(document)) {
          Auto.dismissPlatformLimitNotice(document)
          stopReason = currentPlatform.name + ' 平台页面提示今日投递/沟通已达上限，本平台立即熔断；其他平台不受影响'
          await tripPlatformBreaker(stopReason)
          break
        }
        if (Auto.pageHasRiskMessage(document)) {
          stopReason = '页面出现登录、验证码、频控或环境异常提示'
          await tripPlatformBreaker(stopReason)
          break
        }
        await Auto.sleep(pagesDone === 0 ? 150 : 900)
        var page = A.scanPageWithHandles(document, location)
        if (!page.platform) {
          stopReason = '当前域名不在支持列表'
          break
        }
        if (page.mode === 'detail') {
          stopReason = '自动巡航需从职位列表页启动，当前是详情页'
          break
        }
        if (!page.items.length) {
          stopReason = '当前页未发现可识别的岗位卡片'
          break
        }

        // 本轮已经成功读过的详情直接复用，翻页重排或弹窗后重扫时不再重复点开、重复读取。
        page.items.forEach(function (item) {
          if (detailCache[item.job.id]) item.job = detailCache[item.job.id]
        })
        var jobsForSignature = page.items.map(function (item) { return item.job })
        var signature = Auto.pageSignature(jobsForSignature)
        if (visited[signature]) {
          stopReason = '页面内容未变化，为避免重复操作已停止'
          break
        }
        visited[signature] = true

        state.rawJobs = jobsForSignature
        recomputeJobs(runTrack)
        var evalById = {}
        state.jobs.forEach(function (job) { evalById[job.id] = job })
        var items = page.items.map(function (item) {
          return { card: item.card, job: evalById[item.job.id] }
        }).filter(function (item) { return !!item.job })
        // 智联/猎聘按页面顺序边下滑边处理；直接投递的平台仍优先高分岗位。
        items = Auto.orderCandidates(items, page.platform)

        var pageNo = pagesDone + 1
        var needsRescan = false
        var pageAiCount = 0
        var aiBudgetPerPage = Math.max(1, Number(cfg.aiMaxPerPage) || 15)

        setAutoProgress('自动巡航第 ' + pageNo + ' 页：发现 ' + items.length + ' 个岗位；今日已记录 ' +
          (Number(state.usedByPlatform[platformKey]) || 0) + '/' + platformLimit + '。')
        render()

        for (var i = 0; i < items.length; i++) {
          if (state.autoStop) {
            stopReason = '你已手动停止'
            break
          }
          if (Auto.pageHasPlatformLimitMessage(document)) {
            Auto.dismissPlatformLimitNotice(document)
            stopReason = currentPlatform.name + ' 平台页面提示今日投递/沟通已达上限，本平台立即熔断；其他平台不受影响'
            await tripPlatformBreaker(stopReason)
            state.autoStop = true
            break
          }
          if (Auto.pageHasRiskMessage(document)) {
            stopReason = '页面出现登录、验证码、频控或环境异常提示'
            await tripPlatformBreaker(stopReason)
            state.autoStop = true
            break
          }
          var item = items[i]
          var job = item.job
          if (platformFlow.inlineDetail && clicked > 0 &&
              (Auto.dismissSuccessNotice(document) || Auto.dismissTransientOverlay(document))) {
            // 后台标签的定时器会降频，提醒可能晚于投递后的轮询窗口出现；处理下一个候选前再清一次。
            await Auto.sleep(220)
          }
          if (state.processed[job.id]) {
            skippedDone++
            continue
          }
          var preBlock = Auto.hardBlockReason(job)
          if (preBlock) {
            if (preBlock === 'zombie') skippedZombie++
            else if (preBlock === 'company') skippedCompany++
            else skippedExcluded++
            continue
          }

          // 滑到当前候选时立即处理：有方向潜在证据或卡片分已达标，就只读当前详情并重算。
          var shouldInspectCurrent = Auto.needsDetailEnrichment(job.local) || Auto.passesScoreOnlyGate(job, cfg)
          if (platformFlow.inlineDetail && !detailCache[job.id] && shouldInspectCurrent &&
              (detailAttempts[job.id] || 0) < 2) {
            detailAttempts[job.id] = (detailAttempts[job.id] || 0) + 1
            setAutoProgress('第 ' + pageNo + ' 页 · 正在下滑并评分当前候选：' +
              job.title + ' @ ' + (job.company || '公司未知') + '；合适就立即投递')
            await enrichInlineDetails([item], page.platform, null)
            if (state.autoStop) break
            if (item.detailEnriched) {
              var rawIndex = -1
              for (var ri = 0; ri < state.rawJobs.length; ri++) {
                if (state.rawJobs[ri].id === job.id) {
                  rawIndex = ri
                  break
                }
              }
              var baseRaw = rawIndex >= 0 ? state.rawJobs[rawIndex] : Object.assign({}, item.job)
              ;['company', 'salary', 'location', 'tags', 'text'].forEach(function (field) {
                if (item.job[field] !== undefined) baseRaw[field] = item.job[field]
              })
              detailCache[job.id] = baseRaw
              if (rawIndex >= 0) state.rawJobs[rawIndex] = baseRaw
              var reevaluated = evaluateJob(baseRaw, runTrack)
              item.job = reevaluated
              replaceStateJob(reevaluated)
              job = reevaluated
            }
          }

          var detailBlock = Auto.hardBlockReason(job)
          if (detailBlock) {
            if (detailBlock === 'zombie') skippedZombie++
            else if (detailBlock === 'company') skippedCompany++
            else skippedExcluded++
            continue
          }
          // 详情重评后：硬排除词、僵尸风险和已关闭岗位先跳过，其余按本地总分决定。
          if (!Auto.passesScoreOnlyGate(job, cfg)) {
            skippedLow++
            continue
          }
          var resumeGate = R.gateReason(job.resumeFit, cfg)
          if (resumeGate) {
            skippedResume++
            continue
          }
          if (aiGateActive) {
            if (pageAiCount >= aiBudgetPerPage) {
              skippedAi++
              continue
            }
            pageAiCount++
            setAutoProgress('第 ' + pageNo + ' 页 AI 质量闸门：正在评估当前候选 ' + job.title + '（本页 ' + pageAiCount + '/' + aiBudgetPerPage + '）…')
            try {
              var aiResponse = await chrome.runtime.sendMessage({
                type: 'JOB_MATE_AI_SCORE',
                payload: {
                  provider: state.settings.aiProvider,
                  apiKey: state.settings.aiApiKey,
                  model: state.settings.aiModel,
                  maxJobs: 1,
                  profileSummary: profileForTrack(runTrack),
                  track: { label: runTrack.label, mustKeywords: runTrack.mustKeywords },
                  jobs: [job]
                }
              })
              if (!aiResponse || !aiResponse.ok) throw new Error((aiResponse && aiResponse.error) || 'AI 质量闸门无响应')
              var aiRow = (aiResponse.results || []).find(function (row) {
                return String(row.id) === String(job.id)
              })
              if (aiRow) {
                job.ai = aiRow
                replaceStateJob(job)
              }
            } catch (aiError) {
              stopReason = 'AI 质量闸门失败：' + String(aiError && aiError.message ? aiError.message : aiError)
              state.autoStop = true
              break
            }
            if (!job.ai || Number(job.ai.score) < cfg.aiMinScore) {
              skippedAi++
              continue
            }
          }

          refreshLiveCard(item)
          var control = Auto.findApplyControl(item.card, page.platform, job.title)
          var controlTitle = job.title
          if (!control && platformFlow.inlineDetail) {
            var openedDetail = A.readDetail(document, page.platform, location)
            if (openedDetail && Auto.titlesMatch(job.title, openedDetail.title)) {
              controlTitle = openedDetail.title || job.title
            }
            control = Auto.findApplyControl(document, page.platform, controlTitle)
            // 猎聘/智联左右标题可能存在编号、截断、改写等差异；右侧已切换到详情时，
            // 标题只用于优先定位，找不到时直接识别当前详情里的可见原生投递按钮。
            if (!control) control = Auto.findApplyControl(document, page.platform, '')
          }
          if (!control && Auto.requiresDetailActivation(page.platform)) {
            setAutoProgress('第 ' + pageNo + ' 页 · 正在打开岗位详情：' + job.title + ' @ ' + (job.company || '公司未知'))
            Auto.activateBossCard(item.card, platformFlow.preventNavigation)
            var detailStartedAt = Date.now()
            while (Date.now() - detailStartedAt < platformFlow.detailWaitMs) {
              await Auto.sleep(platformFlow.detailPollMs || 150)
              if (platformFlow.inlineDetail) {
                var currentDetail = A.readDetail(document, page.platform, location)
                if (currentDetail && Auto.titlesMatch(job.title, currentDetail.title)) {
                  controlTitle = currentDetail.title || job.title
                }
              }
              control = page.platform.key === 'boss'
                ? Auto.findBossGlobalApplyControl(document, controlTitle)
                : Auto.findApplyControl(document, page.platform, controlTitle)
              if (!control && platformFlow.inlineDetail) {
                control = Auto.findApplyControl(document, page.platform, '')
              }
              if (control) break
            }
          }
          if (control && control.alreadyContacted) {
            alreadyContacted++
            continue
          }
          if (!control) {
            if (page.platform.key === 'boss') bossDetailNoButton++
            noButton++
            continue
          }

          try {
            control.element.scrollIntoView({ block: 'center', behavior: 'auto' })
          } catch (e) {}
          await Auto.sleep(450)
          if (Auto.isDisabled(control.element) || (!control.forceClick && !Auto.isVisible(control.element))) {
            noButton++
            continue
          }

          var claim = await coordinator('JOB_MATE_COORD_CLAIM', {
            dailyLimit: platformLimit,
            job: {
              id: job.id,
              title: job.title,
              company: job.company || '',
              platform: job.platform,
              score: job.local.score,
              action: control.text,
              trackId: runTrackId,
              trackLabel: runTrack.label,
              resumeLabel: runTrack.resumeLabel || ''
            }
          })
          applyCoordinatorState(claim)
          if (!claim.ok) {
            if (claim.reason === 'duplicate') {
              skippedDone++
              continue
            }
            if (claim.reason === 'daily_limit') {
              stopReason = currentPlatform.name + ' 达到今日自动点击上限 ' + platformLimit + '，本平台今日停止'
              state.autoStop = true
              break
            }
            if (claim.reason === 'breaker_open') {
              stopReason = currentPlatform.name + ' 已触发全局熔断：' + ((claim.breaker && claim.breaker.reason) || '风控提示')
              state.autoStop = true
              break
            }
            stopReason = '协调器拒绝名额：' + (claim.error || claim.reason || '未知错误')
            state.autoStop = true
            break
          }

          setAutoProgress('第 ' + pageNo + ' 页 · 正在点击：' + job.title + ' @ ' + (job.company || '公司未知') + '（' + control.text + '）')
          var hrefBeforeClick = location.href
          try {
            control.element.click()
          } catch (clickError) {
            var released = await coordinator('JOB_MATE_COORD_RELEASE', { id: job.id })
            applyCoordinatorState(released)
            throw clickError
          }
          var provisional = await coordinator('JOB_MATE_COORD_COMMIT', {
            id: job.id,
            status: 'clicked_unverified',
            confirm: '',
            action: control.text
          })
          applyCoordinatorState(provisional)
          await Auto.sleep(platformFlow.postClickSettleMs)
          var dialogResult = await handlePostClickDialogs(page.platform)
          var dismissedNotice = dialogResult.dismissedNotice
          var confirmText = dialogResult.confirmText
          var platformLimitText = dialogResult.platformLimitText || ''

          var limitAfterClick = !!platformLimitText || Auto.pageHasPlatformLimitMessage(document)
          var riskAfterClick = !limitAfterClick && Auto.pageHasRiskMessage(document)
          var greetingSendNote = ''
          var greetingSent = false
          if (!riskAfterClick && !limitAfterClick && greetingMode === 'custom') {
            var customGreeting = M.autoGreetingFor(job, 'custom', runTrack)
            if (!customGreeting) {
              greetingSendNote = '；自定义模板为空，保留平台默认'
            } else {
              setAutoProgress('第 ' + pageNo + ' 页 · 正在追发自定义话术：' + job.title)
              var customSend = await Auto.sendCustomGreeting(document, customGreeting, { timeoutMs: 6500 })
              greetingSent = !!(customSend && customSend.ok)
              greetingSendNote = greetingSent
                ? '；自定义话术已发送'
                : '；自定义话术未发送（' + ((customSend && customSend.reason) || '未找到聊天输入框') + '）'
              limitAfterClick = Auto.pageHasPlatformLimitMessage(document)
              riskAfterClick = !limitAfterClick && (riskAfterClick || Auto.pageHasRiskMessage(document))
            }
          }
          var afterClick = A.scanPage(document, location)
          var listMutated = afterClick.mode === 'list' && Auto.pageSignature(afterClick.jobs) !== signature
          var navigated = afterClick.mode === 'detail' || !afterClick.platform || location.href !== hrefBeforeClick
          var status = riskAfterClick
            ? 'clicked_risk'
            : (navigated
                ? 'clicked_navigated'
                : (confirmText
                    ? 'clicked_confirmed'
                    : ((dismissedNotice || listMutated || greetingSent) ? 'clicked_observed' : 'clicked_unverified')))
          if (limitAfterClick) status = 'clicked_observed'
          var committed = await coordinator('JOB_MATE_COORD_COMMIT', {
            id: job.id,
            status: status,
            confirm: confirmText,
            action: control.text
          })
          applyCoordinatorState(committed)
          if (!state.processed[job.id]) {
            state.processed[job.id] = { ts: Date.now(), status: status, title: job.title, company: job.company || '', platform: job.platform, score: job.local.score }
          }
          job.processed = true
          clicked++
          setAutoProgress('已点击「' + control.text + '」：' + job.title + ' @ ' + (job.company || '公司未知') +
            greetingSendNote +
            '；本次 ' + clicked + ' 个，' + currentPlatform.name + ' 今日共 ' +
            (Number(state.usedByPlatform[platformKey]) || 0) + '/' + platformLimit + '。')
          if (limitAfterClick) {
            stopReason = currentPlatform.name + ' 已达到平台自身投递上限' +
              (platformLimitText ? '（页面提示：' + platformLimitText.slice(0, 80) + '）' : '') +
              '，本平台立即熔断；其他平台不受影响'
            await tripPlatformBreaker(stopReason)
            state.autoStop = true
            break
          }
          if (riskAfterClick) {
            stopReason = '点击后出现登录、验证码、频控或环境异常提示'
            await tripPlatformBreaker(stopReason)
            state.autoStop = true
            break
          }
          if (navigated) {
            stopReason = '点击后页面发生跳转，已停止；请核对平台结果并回到职位列表重新启动'
            state.autoStop = true
            break
          }
          if (listMutated || dismissedNotice || (item.card && item.card.isConnected === false)) {
            needsRescan = true
            await Auto.sleep(Auto.randomDelay(cfg.delayMinMs, cfg.delayMaxMs))
            break
          }
          await Auto.sleep(Auto.randomDelay(cfg.delayMinMs, cfg.delayMaxMs))
        }

        if (state.autoStop) break
        if (needsRescan) {
          delete visited[signature]
          await Auto.sleep(550)
          continue
        }
        pagesDone++
        if (pagesDone >= cfg.maxPages) break

        var current = A.scanPage(document, location)
        var beforeSignature = Auto.pageSignature(current.jobs)
        var next = Auto.findNextButton(document, current.platform)
        if (!next) {
          setAutoProgress(current.platform.key === 'liepin'
            ? '未找到下一页按钮，正在滚动猎聘内层职位列表到底部触发加载…'
            : '未找到明确下一页按钮，正在分段向下滚动职位列表并触发“加载更多”…')
          await Auto.nudgeScrollTowardListEnd(document, current.platform)
          await Auto.sleep(1000)
          next = Auto.findNextButton(document, current.platform)
          if (!next) {
            var scrollChanged = await waitForSignatureChange(current.platform, beforeSignature, 30000, {
              scrollOnIdle: true,
              onNudge: function (count) {
                setAutoProgress('未找到下一页按钮，正在继续分段下滑并等待新岗位加载（第 ' + count + ' 次）…')
              }
            })
            if (scrollChanged.ok) {
              await Auto.sleep(700)
              continue
            }
            if (scrollChanged.cancelled) {
              stopReason = '你已手动停止'
              break
            }
            if (scrollChanged.risk) {
              stopReason = '滚动加载时出现登录、验证码、频控或环境异常提示'
              await tripPlatformBreaker(stopReason)
              break
            }
            stopReason = '未找到下一页/加载更多按钮，滚动后也没有加载出新岗位，已停止；未识别的岗位请手动处理'
            break
          }
        }
        try {
          next.scrollIntoView({ block: 'center', behavior: 'auto' })
        } catch (e) {}
        await Auto.sleep(350)
        if (Auto.isDisabled(next) || !Auto.isVisible(next)) {
          stopReason = '下一页按钮不可点击，已停止'
          break
        }
        setAutoProgress('正在翻到下一页并等待新岗位出现…切换到游戏或后台时可能需要更久，请稍候。')
        next.click()
        var changed = await waitForSignatureChange(current.platform, beforeSignature, 45000)
        if (!changed.ok && !changed.risk && !changed.cancelled && !state.autoStop) {
          setAutoProgress('翻页等待超时，正在分段滚动职位列表并重试一次下一页…')
          for (var scrollTry = 0; scrollTry < 3; scrollTry++) {
            await Auto.nudgeScrollTowardListEnd(document, current.platform)
            await Auto.sleep(650)
          }
          var retryNext = Auto.findNextButton(document, current.platform)
          if (retryNext && !Auto.isDisabled(retryNext) && Auto.isVisible(retryNext)) {
            retryNext.click()
            changed = await waitForSignatureChange(current.platform, beforeSignature, 30000, { scrollOnIdle: true })
          } else {
            changed = await waitForSignatureChange(current.platform, beforeSignature, 20000, { scrollOnIdle: true })
          }
        }
        if (!changed.ok) {
          stopReason = changed.cancelled || state.autoStop
            ? '你已手动停止'
            : (changed.risk
                ? '翻页时出现登录、验证码、频控或环境异常提示'
                : '点击下一页并重试后仍未加载出新岗位，已停止')
          if (changed.risk) await tripPlatformBreaker(stopReason)
          break
        }
        await Auto.sleep(800)
      }
    } catch (error) {
      stopReason = '运行异常：' + String(error && error.message ? error.message : error)
    } finally {
      if (heartbeatTimer) clearInterval(heartbeatTimer)
      await coordinator('JOB_MATE_COORD_LEASE_RELEASE', { platform: platformKey })
      state.busy = false
      state.autoRunning = false
      state.autoStop = false
      state.runTrackId = ''
      var finalCoord = await coordinator('JOB_MATE_COORD_GET')
      applyCoordinatorState(finalCoord)
      await scanOpenPlatformProgress('autopilot_finish')
      state.status = '自动巡航结束（方向：' + runTrack.label + '）：' + stopReason + '。本次点击 ' + clicked +
        ' 个；排除词命中跳过 ' + skippedExcluded + '；企业筛选跳过 ' + skippedCompany +
        '；僵尸/关闭岗位跳过 ' + skippedZombie +
        '；低于设定分跳过 ' + skippedLow + '；简历适配度跳过 ' + skippedResume + '；AI闸门跳过 ' + skippedAi +
        '；已记录跳过 ' + skippedDone + '；无可直投按钮 ' + noButton + '；' + currentPlatform.name + ' 今日已记录 ' +
        (Number(state.usedByPlatform[platformKey]) || 0) + '/' + platformLimit +
        (alreadyContacted ? '；已沟通/继续沟通跳过 ' + alreadyContacted : '') +
        (bossDetailNoButton ? '；BOSS详情未找到可点立即沟通 ' + bossDetailNoButton : '') +
        '。请回到平台人工核对结果。'
      render()
    }
  }

  async function reportQueueDetailDone(task, result, reason, stop) {
    return coordinator('JOB_MATE_DETAIL_DONE', {
      id: task.id,
      result: result,
      reason: reason || '',
      stop: !!stop
    })
  }

  async function runQueuedDetailTask(task, runConfig, platform) {
    var config = runConfig || {}
    var cfg = (config.autopilot && D.normalizeSettings({ autopilot: config.autopilot })).autopilot || state.settings.autopilot
    var limit = Number(cfg.platformDailyLimits && cfg.platformDailyLimits[platform.key]) || 150
    state.open = true
    state.status = '队列详情投递：正在加载 ' + task.title
    render()

    var control = null
    var identityJob = null
    var identityReady = false
    for (var wait = 0; wait < 50; wait++) {
      if (Auto.pageHasRiskMessage(document)) {
        var riskReason = '详情页出现登录、验证码、频控或环境异常提示'
        await coordinator('JOB_MATE_COORD_BREAKER_TRIP', { platform: platform.key, reason: riskReason })
        await reportQueueDetailDone(task, 'risk', riskReason, true)
        state.status = riskReason
        render()
        return
      }
      var detailPage = A.scanPage(document, location)
      identityJob = detailPage.platform && detailPage.mode === 'detail' && detailPage.jobs.length
        ? detailPage.jobs[0]
        : null
      identityReady = !!(identityJob && identityJob.title)
      var detailControlTitle = identityReady ? identityJob.title : task.title
      control = platform.key === 'boss'
        ? Auto.findBossGlobalApplyControl(document, detailControlTitle)
        : Auto.findApplyControl(document, platform, detailControlTitle)
      if (!control && platform.key !== 'boss') control = Auto.findApplyControl(document, platform, '')
      if (identityReady && control) break
      await Auto.sleep(300)
    }

    var finalTitle = task.title || ''
    var finalCompany = task.company || ''
    var finalScore = Number(task.score) || 0
    if (identityReady && identityJob) {
      var taskRaw = {
        id: task.id,
        platform: platform.key,
        platformName: platform.name,
        title: task.title || '',
        company: task.company || '',
        salary: task.salary || '',
        location: task.location || '',
        tags: Array.isArray(task.tags) ? task.tags : [],
        text: task.text || '',
        url: task.url || location.href
      }
      var mergedTask = A.mergeDetailIntoJob(taskRaw, identityJob)
      mergedTask.title = identityJob.title || mergedTask.title
      var scoringTrack = config.track && typeof config.track === 'object'
        ? config.track
        : state.settings.tracks[config.activeTrack || currentPlatformTrackId()]
      var detailLocal = M.evaluate(mergedTask, scoringTrack, profileForTrack(scoringTrack), {
        staleDays: cfg.zombieDays,
        companyPreferences: state.settings.companyFilters
      })
      mergedTask.local = detailLocal
      mergedTask.resumeFit = R.evaluate(
        mergedTask,
        profileForTrack(scoringTrack),
        resumeFitOptions(scoringTrack, mergedTask.platform, cfg.resumeMinScore)
      )
      finalTitle = mergedTask.title
      finalCompany = mergedTask.company || finalCompany
      finalScore = detailLocal.score
      var detailHardBlock = Auto.hardBlockReason(mergedTask)
      if (detailHardBlock) {
        var hardReason = detailHardBlock === 'zombie' ? 'zombie_or_closed' : (detailHardBlock === 'company' ? 'company_filtered' : 'explicit_exclusion')
        var hardResult = detailHardBlock === 'zombie' ? 'zombie' : (detailHardBlock === 'company' ? 'company_filtered' : 'hard_excluded')
        await reportQueueDetailDone(task, hardResult, hardReason, false)
        state.status = (detailHardBlock === 'zombie'
          ? '详情页识别为僵尸/已关闭，已跳过：'
          : (detailHardBlock === 'company' ? '详情识别为企业筛选不符（含微型企业），已跳过：' : '详情命中明确排除词，已跳过：')) + finalTitle
        render()
        return
      }
      if (!Auto.passesScoreOnlyGate(mergedTask, cfg)) {
        var lowReason = 'detail_score_below_min:' + detailLocal.score + '<' + cfg.minScore
        await reportQueueDetailDone(task, 'low_score', lowReason, false)
        state.status = '详情已读并重评：' + detailLocal.score + ' 分，低于设定 ' + cfg.minScore + ' 分，跳过：' + finalTitle
        render()
        return
      }
      var detailResumeGate = R.gateReason(mergedTask.resumeFit, cfg)
      if (detailResumeGate) {
        await reportQueueDetailDone(task, 'low_resume', detailResumeGate, false)
        state.status = '简历适配度不足，已跳过：' + finalTitle + '（' + mergedTask.resumeFit.label +
          (mergedTask.resumeFit.score === null ? '' : ' ' + mergedTask.resumeFit.score) + '）'
        render()
        return
      }
      if (cfg.aiGateEnabled && String(state.settings.aiApiKey || '').trim()) {
        try {
          var detailAi = await chrome.runtime.sendMessage({
            type: 'JOB_MATE_AI_SCORE',
            payload: {
              provider: state.settings.aiProvider,
              apiKey: state.settings.aiApiKey,
              model: state.settings.aiModel,
              maxJobs: 1,
              profileSummary: profileForTrack(scoringTrack),
              track: { label: scoringTrack.label, mustKeywords: scoringTrack.mustKeywords },
              jobs: [mergedTask]
            }
          })
          if (!detailAi || !detailAi.ok) throw new Error((detailAi && detailAi.error) || 'AI 质量闸门无响应')
          var detailAiRow = (detailAi.results || []).find(function (row) { return String(row.id) === String(task.id) })
          if (!detailAiRow || Number(detailAiRow.score) < Number(cfg.aiMinScore)) {
            await reportQueueDetailDone(task, 'low_ai', 'ai_score_below_min', false)
            state.status = '详情已读并重评：AI 分不足，跳过：' + finalTitle
            render()
            return
          }
        } catch (detailAiError) {
          var detailAiReason = 'AI 质量闸门失败：' + String(detailAiError && detailAiError.message ? detailAiError.message : detailAiError)
          await reportQueueDetailDone(task, 'failed', detailAiReason, true)
          state.status = detailAiReason + '；已停止详情队列'
          render()
          return
        }
      }
    }

    if (!identityReady) {
      await reportQueueDetailDone(task, 'failed', 'detail_title_unavailable', false)
      state.status = '详情页未识别到岗位标题或正文，无法完成详情重评，已跳过：' + task.title
      render()
      return
    }
    if (!control) {
      await reportQueueDetailDone(task, 'no_button', 'detail_button_not_found', false)
      state.status = '详情页未找到可点击投递按钮：' + task.title
      render()
      return
    }
    if (control.alreadyContacted) {
      await reportQueueDetailDone(task, 'already_contacted', 'already_contacted', false)
      state.status = '已沟通，跳过：' + task.title
      render()
      return
    }

    var claim = await coordinator('JOB_MATE_COORD_CLAIM', {
      dailyLimit: limit,
      job: {
        id: task.id,
        title: finalTitle,
        company: finalCompany,
        platform: platform.key,
        score: finalScore,
        action: control.text
      }
    })
    applyCoordinatorState(claim)
    if (!claim.ok) {
      var reason = claim.reason || claim.error || 'claim_failed'
      var stop = reason === 'daily_limit' || reason === 'breaker_open'
      await reportQueueDetailDone(task, reason === 'duplicate' ? 'already_contacted' : reason, reason, stop)
      state.status = '队列投递暂停：' + reason
      render()
      return
    }

    state.status = '详情重评 ' + finalScore + ' 分达标：正在点击 ' + finalTitle + '（' + control.text + '）'
    render()
    var hrefBeforeClick = location.href
    try {
      control.element.click()
    } catch (clickError) {
      await coordinator('JOB_MATE_COORD_RELEASE', { id: task.id })
      await reportQueueDetailDone(task, 'failed', String(clickError && clickError.message ? clickError.message : clickError), false)
      return
    }
    var provisional = await coordinator('JOB_MATE_COORD_COMMIT', {
      id: task.id,
      status: 'clicked_unverified',
      confirm: '',
      action: control.text
    })
    applyCoordinatorState(provisional)
    await Auto.sleep(800)
    var dismissedNotice = false
    for (var n = 0; n < 3; n++) {
      if (!Auto.dismissSuccessNotice(document)) break
      dismissedNotice = true
      await Auto.sleep(260)
    }
    var confirmText = ''
    var confirm = Auto.findConfirmButton(document)
    if (confirm) {
      confirmText = confirm.text
      confirm.element.click()
      await Auto.sleep(900)
      for (var n2 = 0; n2 < 3; n2++) {
        if (!Auto.dismissSuccessNotice(document)) break
        dismissedNotice = true
        await Auto.sleep(260)
      }
    }
    var riskAfter = Auto.pageHasRiskMessage(document)
    if (riskAfter) {
      var riskStopReason = '详情页点击后出现登录、验证码、频控或环境异常提示'
      await coordinator('JOB_MATE_COORD_BREAKER_TRIP', { platform: platform.key, reason: riskStopReason })
      await coordinator('JOB_MATE_COORD_COMMIT', { id: task.id, status: 'clicked_risk', confirm: confirmText, action: control.text })
      await reportQueueDetailDone(task, 'risk', riskStopReason, true)
      state.status = riskStopReason
      render()
      return
    }
    var hrefAfterClick = location.href
    var controlAfter = platform.key === 'boss'
      ? Auto.findBossGlobalApplyControl(document, finalTitle)
      : Auto.findApplyControl(document, platform, finalTitle)
    var contactObserved = !!(controlAfter && controlAfter.alreadyContacted)
    var pageChanged = hrefAfterClick !== hrefBeforeClick
    var commitStatus = confirmText
      ? 'clicked_confirmed'
      : (dismissedNotice || pageChanged || contactObserved ? 'clicked_observed' : 'clicked_unverified')
    var resultReason = confirmText
      ? 'confirmed'
      : (dismissedNotice ? 'success_notice' : (pageChanged ? 'page_changed' : (contactObserved ? 'contact_state_changed' : 'unverified_click')))
    var committed = await coordinator('JOB_MATE_COORD_COMMIT', {
      id: task.id,
      status: commitStatus,
      confirm: confirmText,
      action: control.text
    })
    applyCoordinatorState(committed)
    var delay = Auto.randomDelay(cfg.delayMinMs, cfg.delayMaxMs)
    var resultLabel = commitStatus === 'clicked_confirmed'
      ? '已确认'
      : (commitStatus === 'clicked_observed' ? '已观察到状态变化' : '平台结果未能验证')
    state.status = '已点击「' + control.text + '」：' + task.title + '（' + resultLabel + '）；等待 ' + (delay / 1000).toFixed(1) + ' 秒后进入下一岗位'
    render()
    await Auto.sleep(delay)
    await reportQueueDetailDone(task, commitStatus, resultReason, false)
  }

  async function runAutopilotTwoStageLegacy(trigger) {
    if (state.autoRunning) {
      state.autoStop = true
      state.status = '正在停止采集…当前翻页步骤结束后停止（已进入后台详情投递的任务请到指挥台点“全部停止”）。'
      renderStatus()
      return
    }
    if (state.busy || state.aiBusy) return
    var currentPage = A.scanPage(document, location)
    if (!currentPage.platform || currentPage.mode !== 'list') {
      state.status = '请先在职位列表页启动自动巡航。新版会先只翻页采集岗位到队列，再逐个详情投递。'
      render()
      return
    }
    var platform = currentPage.platform
    var platformKey = platform.key
    var cfg = effectiveAutopilotConfig(platformKey)
    var runTrackId = currentPlatformTrackId()
    var runTrack = JSON.parse(JSON.stringify(state.settings.tracks[runTrackId]))
    var platformLimit = Number(cfg.platformDailyLimits[platformKey]) || 150
    var hasAiKey = !!String(state.settings.aiApiKey || '').trim()
    var aiGateActive = !!(cfg.aiGateEnabled && hasAiKey)
    var warning = [
      '统一自动巡航：',
      '1）先在当前列表逐页把未处理岗位加入详情读取队列，不在卡片临时分上直接投递；',
      '2）后台不抢焦点、每次只打开一个岗位详情页，读取完整 JD 并合并卡片信息后重新评分；',
      '3）明确排除词、僵尸/已关闭岗位直接跳过；通过后详情重评分数 ≥ 设定分才点击原生投递/立即沟通按钮。',
      '',
      '平台：' + platform.name,
      '投递方向：' + runTrack.label + '（本轮锁定，运行中不可切换）',
      '采集范围：最多 ' + cfg.maxPages + ' 页；详情重评后最低本地分 ≥ ' + cfg.minScore,
      '简历资格：最低适配分 ≥ ' + cfg.resumeMinScore + '；待确认条件、硬性不符和当前岗位策略不通过时不会自动投递',
      '详情投递：' + platform.name + ' 每日本平台上限 ' + platformLimit + '；点击间隔 ' + (cfg.delayMinMs / 1000) + '–' + (cfg.delayMaxMs / 1000) + ' 秒',
      'AI 闸门：' + (aiGateActive ? '开启，AI≥' + cfg.aiMinScore : (cfg.aiGateEnabled ? '无 Key 降级本地' : '关闭')),
      '',
      '自动投递可能违反平台规则并导致限流、降权或封号。确认开始？'
    ].join('\n')
    if (!(trigger && trigger.confirmedRisk) && !window.confirm(warning)) return

    var initial = await coordinator('JOB_MATE_COORD_GET')
    if (!initial.ok) {
      state.status = '协调器不可用：' + (initial.error || initial.reason || '未知错误')
      render()
      return
    }
    applyCoordinatorState(initial)
    if (state.breakers[platformKey]) {
      state.status = platform.name + ' 今日已熔断，请到扩展指挥台手动解除。'
      render()
      return
    }
    if ((Number(state.usedByPlatform[platformKey]) || 0) >= platformLimit) {
      state.status = platform.name + ' 今日已达上限 ' + platformLimit + '，请明天再投。'
      render()
      return
    }
    var queueState = await coordinator('JOB_MATE_QUEUE_GET')
    if (queueState && queueState.run && queueState.run.active) {
      state.status = '已有后台队列投递正在运行（平台：' + queueState.run.platform + '，当前：' + (queueState.run.currentTitle || '') + '），请等待完成或在指挥台全部停止。'
      render()
      return
    }
    var lease = await coordinator('JOB_MATE_COORD_LEASE_ACQUIRE', { platform: platformKey })
    if (!lease.ok) {
      applyCoordinatorState(lease)
      state.status = lease.reason === 'lease_busy'
        ? platform.name + ' 已有另一个标签页正在领跑采集。'
        : (lease.reason === 'breaker_open' ? platform.name + ' 已熔断，请先手动解除。' : '无法取得采集租约：' + (lease.error || lease.reason))
      render()
      return
    }

    state.autoRunning = true
    state.autoStop = false
    state.busy = true
    state.runTrackId = runTrackId
    await coordinator('JOB_MATE_QUEUE_CLEAR', { track: runTrackId })
    var heartbeatTimer = setInterval(function () {
      coordinator('JOB_MATE_COORD_HEARTBEAT', { platform: platformKey }).then(function (hb) {
        if (!state.autoRunning) return
        applyCoordinatorState(hb)
        if (!hb.ok) {
          state.autoStop = true
          state.status = '采集心跳异常：' + (hb.error || hb.reason || '租约丢失')
          renderStatus()
        }
      })
    }, 20000)

    var pagesDone = 0
    var collected = 0
    var skippedLow = 0
    var skippedDirection = 0
    var skippedExcluded = 0
    var skippedZombie = 0
    var skippedCompany = 0
    var skippedSalary = 0
    var skippedDone = 0
    var skippedAi = 0
    var stopReason = '达到最多翻页数'
    var visited = {}
    var lastQueue = null

    async function tripCollectorBreaker(reason) {
      var result = await coordinator('JOB_MATE_COORD_BREAKER_TRIP', { platform: platformKey, reason: reason })
      applyCoordinatorState(result)
    }

    var runConfig = {
      autopilot: cfg,
      activeTrack: runTrackId,
      track: runTrack
    }

    async function processBatchQueue(pageNo) {
      var started = null
      while (true) {
        if (state.autoStop) {
          await coordinator('JOB_MATE_QUEUE_STOP', { track: runTrackId })
          return { ok: true, stop: true, reason: 'manual_stop' }
        }
        started = await coordinator('JOB_MATE_QUEUE_RUN_START', { platform: platformKey, config: runConfig })
        if (started && started.ok) break
        if (started && started.reason === 'queue_empty') return { ok: true, empty: true }
        if (started && started.reason === 'already_running') {
          setAutoProgress('第 ' + pageNo + ' 页已入队；另一个平台的后台详情投递正在运行，等待它结束后自动继续本页批次…')
          await Auto.sleep(1500)
          continue
        }
        return { ok: false, reason: (started && (started.error || started.reason)) || 'queue_start_failed' }
      }

      while (true) {
        if (state.autoStop) {
          await coordinator('JOB_MATE_QUEUE_STOP', { track: runTrackId })
          return { ok: true, stop: true, reason: 'manual_stop' }
        }
        await waitForQueueTick(1400)
        var poll = await coordinator('JOB_MATE_QUEUE_GET', { track: runTrackId })
        var run = (poll && poll.run) || {}
        if (!run.active || run.platform !== platformKey) {
          var reason = String(run.stopReason || '')
          var stopped = /daily_limit|breaker|risk|manual_stop|detail_timeout|detail_tab_closed/.test(reason)
          return { ok: true, stop: stopped, reason: reason, queue: poll }
        }
        var qs = poll && poll.queues && poll.queues[platformKey]
        setAutoProgress('详情读取与重评 · 第 ' + pageNo + ' 页：' + (run.currentTitle || '加载岗位') +
          '；待投 ' + ((qs && qs.pending) || 0) + '，完成 ' + ((qs && qs.done) || 0) +
          (qs && qs.unverified ? '（未验证 ' + qs.unverified + '）' : '') + '，失败 ' + ((qs && qs.failed) || 0) + '。完成后自动翻下一页。')
        renderStatus()
      }
    }

    try {
      while (!state.autoStop && pagesDone < cfg.maxPages) {
        if (Auto.pageHasRiskMessage(document)) {
          stopReason = '页面出现登录、验证码、频控或环境异常提示'
          await tripCollectorBreaker(stopReason)
          break
        }
        await Auto.sleep(pagesDone === 0 ? 150 : 700)
        var scan = A.scanPage(document, location)
        if (!scan.platform || scan.mode !== 'list') {
          stopReason = scan.mode === 'detail' ? '采集过程中页面跳转到详情页，已停止' : '当前页面不再是可识别的职位列表'
          break
        }
        if (!scan.jobs.length) {
          stopReason = '当前页未发现可识别岗位卡片'
          break
        }
        var signature = Auto.pageSignature(scan.jobs)
        if (visited[signature]) {
          stopReason = '页面内容未变化，已停止采集'
          break
        }
        visited[signature] = true
        state.rawJobs = scan.jobs
        recomputeJobs(runTrack)
        var items = state.jobs.slice()
        var pageNo = pagesDone + 1
        setAutoProgress('详情读取队列：第 ' + pageNo + ' 页，发现 ' + items.length + ' 个岗位；逐个后台读取详情后统一评分…')
        render()

        var toQueue = []
        items.forEach(function (job) {
          if (state.processed[job.id]) { skippedDone++; return }
          var cardBlock = Auto.hardBlockReason(job)
          if (cardBlock) {
            if (cardBlock === 'zombie') skippedZombie++
            else if (cardBlock === 'company') skippedCompany++
            else skippedExcluded++
            return
          }
          if (!/^https?:\/\//i.test(job.url || '')) { return }
          toQueue.push({
            id: job.id,
            title: job.title,
            company: job.company,
            salary: job.salary,
            location: job.location,
            tags: job.tags,
            text: job.text,
            url: job.url,
            score: 0,
            aiScore: null,
            trackId: runTrackId,
            trackLabel: runTrack.label,
            resumeLabel: runTrack.resumeLabel || ''
          })
        })
        if (toQueue.length) {
          lastQueue = await coordinator('JOB_MATE_QUEUE_ADD', { platform: platformKey, track: runTrackId, jobs: toQueue })
          collected += toQueue.length
        } else {
          lastQueue = await coordinator('JOB_MATE_QUEUE_GET', { track: runTrackId })
        }
        var pendingCount = lastQueue && lastQueue.queues && lastQueue.queues[platformKey] ? lastQueue.queues[platformKey].pending : 0
        setAutoProgress('详情读取队列：第 ' + pageNo + ' 页新增 ' + toQueue.length + ' 个；待读详情 ' + pendingCount + ' 个。' + (pendingCount ? '开始逐个读取详情并评分…' : '准备翻页…'))
        render()
        if (pendingCount > 0) {
          var batchResult = await processBatchQueue(pageNo)
          if (!batchResult.ok) {
            stopReason = '后台详情队列启动失败：' + batchResult.reason
            state.autoStop = true
            break
          }
          if (batchResult.stop) {
            stopReason = batchResult.reason === 'daily_limit'
              ? platform.name + ' 达到本平台今日上限，本页批次停止；明日可继续队列'
              : (batchResult.reason === 'manual_stop'
                ? '你已手动停止本页批次'
                : '本页批次因 ' + (batchResult.reason || '平台限制') + ' 停止')
            state.autoStop = true
            break
          }
        }
        pagesDone++
        if (pagesDone >= cfg.maxPages) break

        var beforeSignature = Auto.pageSignature(scan.jobs)
        var next = Auto.findNextButton(document, scan.platform)
        if (!next) {
          setAutoProgress('详情队列采集：未找到下一页按钮，尝试滚动到底部加载更多…')
          Auto.scrollPageToListEnd(document, scan.platform)
          await Auto.sleep(1200)
          next = Auto.findNextButton(document, scan.platform)
          if (!next) {
            var scrollChanged = await waitForSignatureChange(scan.platform, beforeSignature, 25000)
            if (scrollChanged.ok) { await Auto.sleep(600); continue }
            if (scrollChanged.risk) {
              stopReason = '滚动加载时出现风控提示'
              await tripCollectorBreaker(stopReason)
              break
            }
            stopReason = '未找到下一页/加载更多，滚动后也没有新岗位，采集完成'
            break
          }
        }
        try { next.scrollIntoView({ block: 'center', behavior: 'auto' }) } catch (e) {}
        await Auto.sleep(300)
        if (Auto.isDisabled(next) || !Auto.isVisible(next)) {
          stopReason = '下一页按钮不可点击，采集完成'
          break
        }
        next.click()
        var changed = await waitForSignatureChange(scan.platform, beforeSignature, 45000)
        if (!changed.ok) {
          stopReason = changed.risk ? '翻页时出现登录、验证码、频控或环境异常提示' : '点击下一页后页面内容未变化，采集完成'
          if (changed.risk) await tripCollectorBreaker(stopReason)
          break
        }
      }
    } catch (error) {
      stopReason = '采集异常：' + String(error && error.message ? error.message : error)
    } finally {
      clearInterval(heartbeatTimer)
      await coordinator('JOB_MATE_COORD_LEASE_RELEASE', { platform: platformKey })
      state.busy = false
      state.autoRunning = false
      state.autoStop = false
      state.runTrackId = ''
    }

    var q = await coordinator('JOB_MATE_QUEUE_GET', { track: runTrackId })
    var pending = q && q.queues && q.queues[platformKey] ? q.queues[platformKey].pending : 0
    var statsText = '自动巡航结束（方向：' + runTrack.label + '）：' + stopReason + '。已扫描 ' + pagesDone + ' 页；新增候选 ' + collected + ' 个；当前方向队列待投 ' + pending +
      ' 个；已记录跳过 ' + skippedDone + ' 个。每个岗位均先读取详情、合并 JD、重新评分；达到设定分才点击投递。'
    state.status = statsText + (pending > 0 ? ' 当前方向队列仍有待投岗位，可在额度恢复后再次启动自动巡航继续。' : '')
    render()
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text)
        return true
      }
    } catch (e) {}
    try {
      var area = document.createElement('textarea')
      area.value = text
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      var ok = document.execCommand('copy')
      area.remove()
      return ok
    } catch (e) {
      return false
    }
  }

  function buildListText() {
    var rows = visibleJobs()
    if (!rows.length) rows = state.jobs
    var platform = A.detectPlatform(location.hostname)
    var lines = [
      '# 求职岗位清单 · ' + (platform ? platform.name : '未知平台') + ' · ' + Auto.localDateKey(Date.now()),
      ''
    ]
    rows.forEach(function (job, index) {
      var score = effectiveScore(job)
      var extra = []
      if (job.local.company && job.local.company.knownOwnership) extra.push(job.local.company.ownershipLabel)
      if (job.local.company && job.local.company.knownSize) extra.push(job.local.company.sizeLabel)
      if (job.local.zombie && job.local.zombie.level !== 'unknown') extra.push('活跃/发布判断:' + job.local.zombie.level)
      lines.push((index + 1) + '. [' + score + '分] ' + job.title + ' @ ' + (job.company || '公司未知') +
        (job.salary ? ' | ' + job.salary : '') + (job.location ? ' | ' + job.location : '') +
        (extra.length ? ' | ' + extra.join(' · ') : ''))
      if (job.url) lines.push('   ' + job.url)
    })
    return lines.join('\n')
  }

  function runAutopilotForCurrentPlatform(trigger) {
    var platform = A.detectPlatform(location.hostname)
    // 新版 we.51job.com 是卡片直投 SPA；标题/公司链接不是岗位详情 URL，不能送入后台详情页队列。
    if (platform && platform.key === '51job') {
      return runAutopilotInline(trigger)
    }
    if (platform && !Auto.getPlatformFlow(platform).inlineDetail) {
      return runAutopilotTwoStageLegacy(trigger)
    }
    return runAutopilotInline(trigger)
  }

  el.launcher.addEventListener('click', function () {
    state.open = true
    render()
  })
  el.close.addEventListener('click', function () {
    state.open = false
    render()
  })
  el.scan.addEventListener('click', scanCurrentPage)
  el.ai.addEventListener('click', runAi)
  el.auto.addEventListener('click', runAutopilotForCurrentPlatform)
  el.progress.addEventListener('click', function () {
    syncVisibleProgress({ silent: false, reason: 'manual' })
  })
  el.copylist.addEventListener('click', async function () {
    if (!state.jobs.length) {
      state.status = '当前没有可复制的岗位清单，请先扫描当前页。'
      renderStatus()
      return
    }
    var ok = await copyText(buildListText())
    state.status = ok ? '已复制当前显示清单，可直接粘贴到本地文档或交给模型做二次分析。' : '复制清单失败。'
    renderStatus()
  })
  el.only.addEventListener('change', function () {
    state.onlyRecommended = el.only.checked
    render()
  })
  el.track.addEventListener('change', async function () {
    if (state.busy || state.autoRunning || state.aiBusy) {
      fillTrackOptions()
      return
    }
    var platform = A.detectPlatform(location.hostname)
    var platformKey = platform ? platform.key : ''
    if (!state.settings.platformTracks) state.settings.platformTracks = {}
    if (platformKey) state.settings.platformTracks[platformKey] = el.track.value
    try {
      state.settings = await D.saveSettings(state.settings)
    } catch (e) {}
    recomputeJobs()
    state.status = '已切换 ' + (platform ? platform.name : '当前平台') + ' 投递方向：' +
      state.settings.tracks[el.track.value].label + '。其他平台方向不受影响。'
    render()
  })
  el.scoresave.addEventListener('click', async function () {
    if (state.busy || state.autoRunning || state.aiBusy) {
      state.status = '当前正在扫描、自动巡航或 AI 评估，结束运行后再修改本平台分数。'
      renderStatus()
      return
    }
    var platform = A.detectPlatform(location.hostname)
    if (!platform) {
      state.status = '当前页面不在支持的招聘平台内，无法保存平台分数。'
      renderStatus()
      return
    }
    function readScore(input, label) {
      var raw = String(input.value == null ? '' : input.value).trim()
      var value = Number(raw)
      if (raw === '' || !Number.isFinite(value)) throw new Error(label + '必须是 0–100 的整数')
      value = Math.round(value)
      if (value < 0 || value > 100) throw new Error(label + '必须在 0–100 之间')
      return value
    }
    try {
      var next = {
        minScore: readScore(el.scorelocal, '本地相关分'),
        resumeMinScore: readScore(el.scoreresume, '简历适配分'),
        aiMinScore: readScore(el.scoreai, 'AI 分数')
      }
      if (!state.settings.autopilot.platformScores) state.settings.autopilot.platformScores = {}
      state.settings.autopilot.platformScores[platform.key] = next
      state.settings = await D.saveSettings(state.settings)
      recomputeJobs(state.runTrackId || undefined)
      state.status = '已保存' + platform.name + '独立阈值：本地≥' + next.minScore + '，简历适配≥' +
        next.resumeMinScore + '，AI≥' + next.aiMinScore + '。其他平台不受影响。'
      render()
      syncScoreFields(true)
    } catch (error) {
      state.status = '保存本平台分数失败：' + (error && error.message ? error.message : error)
      renderStatus()
    }
  })
  el.settings.addEventListener('click', function () {
    try {
      chrome.runtime.sendMessage({ type: 'JOB_MATE_OPEN_OPTIONS' })
    } catch (e) {}
  })

  chrome.runtime.onMessage.addListener(function (message, _sender, sendResponse) {
    if (!message || typeof message.type !== 'string') return undefined
    if (message.type === 'JOB_MATE_PROGRESS_SCAN') {
      syncVisibleProgress({
        silent: !!(message.payload && message.payload.silent),
        reason: (message.payload && message.payload.reason) || 'background'
      }).then(function (result) {
        sendResponse(result || { ok: false, reason: 'no_progress_result' })
      })
      return true
    }
    if (message.type === 'JOB_MATE_TAB_STATUS') {
      var platform = A.detectPlatform(location.hostname)
      var key = platform ? platform.key : ''
      sendResponse({
        ok: true,
        platform: key,
        platformName: platform ? platform.name : '',
        autoRunning: state.autoRunning,
        busy: state.busy || state.aiBusy,
        status: state.status,
        used: Number(state.usedByPlatform[key]) || 0,
        limit: Number(state.settings.autopilot.platformDailyLimits[key]) || 150,
        breaker: state.breakers[key] || null
      })
      return undefined
    }
    if (message.type === 'JOB_MATE_CONTROL') {
      if (message.action === 'start') {
        if (state.autoRunning) {
          sendResponse({ ok: true, alreadyRunning: true })
        } else {
          runAutopilotForCurrentPlatform({ confirmedRisk: true })
          sendResponse({ ok: true, accepted: true })
        }
        return undefined
      }
      if (message.action === 'stop') {
        if (state.autoRunning) {
          state.autoStop = true
          state.status = '收到指挥台停止指令，当前步骤结束后停止。'
          renderStatus()
          sendResponse({ ok: true, stopping: true })
        } else {
          sendResponse({ ok: true, alreadyStopped: true })
        }
        return undefined
      }
      sendResponse({ ok: false, error: 'unknown_action' })
      return undefined
    }
    if (message.type === 'JOB_MATE_QUEUE_FINISHED') {
      var resolvers = queueFinishResolvers.splice(0)
      resolvers.forEach(function (resolve) { resolve() })
      sendResponse({ ok: true })
      return undefined
    }
    return undefined
  })

  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area !== 'local' || !changes[D.STORAGE_KEY]) return
    state.settings = D.normalizeSettings(changes[D.STORAGE_KEY].newValue)
    fillTrackOptions()
    recomputeJobs(state.runTrackId || undefined)
    render()
  })

  function maybeRunQueueDetailTask() {
    var platform = A.detectPlatform(location.hostname)
    if (!platform) return
    var isDetail = platform.detailPatterns.some(function (re) { return re.test(location.href) })
    if (!isDetail) return
    coordinator('JOB_MATE_DETAIL_READY', { url: location.href, platform: platform.key }).then(function (res) {
      if (res && res.ok && res.task) runQueuedDetailTask(res.task, res.config, platform)
    }).catch(function () {})
  }

  var lastPassiveProgressScan = 0
  function maybeSyncProgressOnVisible() {
    var platform = A.detectPlatform(location.hostname)
    if (!platform || Progress.SUPPORTED_PLATFORMS.indexOf(platform.key) === -1) return
    if (document.visibilityState === 'hidden') return
    if (Date.now() - lastPassiveProgressScan < 5 * 60 * 1000) return
    lastPassiveProgressScan = Date.now()
    syncVisibleProgress({ silent: true, reason: 'page_visible' })
  }

  document.addEventListener('visibilitychange', maybeSyncProgressOnVisible)

  Promise.all([D.loadSettings(), loadProcessed()]).then(function (values) {
    state.settings = values[0]
    fillTrackOptions()
    render()
  }).catch(function () {
    fillTrackOptions()
    render()
  }).then(function () {
    maybeRunQueueDetailTask()
    setTimeout(maybeSyncProgressOnVisible, 1400)
  })
})()
