'use strict'

const D = window.JobMateDefaults
const $ = (id) => document.getElementById(id)

let settings = D.normalizeSettings(null)

const TRACK_FIELDS = [
  'resumeLabel',
  'resumeSummary',
  'potentialKeywords',
  'mustKeywords',
  'positiveSkills',
  'excludeKeywords',
  'excludeInJd',
  'cities',
  'salaryMin',
  'salaryMax',
  'greetingTemplate'
]

const PROFILE_FIELDS = {
  resumeDegree: 'degree',
  resumeEducationType: 'educationType',
  resumeMajors: 'majors',
  resumeYears: 'years',
  resumeEnglishLevel: 'englishLevel'
}

const PLATFORM_TRACK_SELECTS = {
  boss: 'platformTrackBoss',
  liepin: 'platformTrackLiepin',
  '51job': 'platformTrack51job',
  zhaopin: 'platformTrackZhaopin',
  maimai: 'platformTrackMaimai'
}

function setTip(id, text, isError) {
  const el = $(id)
  el.textContent = text
  el.className = 'tip' + (isError ? ' error' : '')
  if (!isError && text) {
    setTimeout(() => {
      if (el.textContent === text) el.textContent = ''
    }, 2200)
  }
}

function fillTrackSelect() {
  const select = $('activeTrack')
  select.textContent = ''
  Object.keys(settings.tracks).forEach((key) => {
    const option = document.createElement('option')
    option.value = key
    option.textContent = settings.tracks[key].label
    select.appendChild(option)
  })
  select.value = settings.activeTrack
  Object.keys(PLATFORM_TRACK_SELECTS).forEach((platform) => {
    const platformSelect = $(PLATFORM_TRACK_SELECTS[platform])
    platformSelect.textContent = ''
    Object.keys(settings.tracks).forEach((key) => {
      const option = document.createElement('option')
      option.value = key
      option.textContent = settings.tracks[key].label
      platformSelect.appendChild(option)
    })
    platformSelect.value = D.trackForPlatform(settings, platform)
  })
}

function fillTrackForm() {
  const track = settings.tracks[settings.activeTrack]
  $('trackHeading').textContent = '方向规则 · ' + track.label
  $('trackLabel').value = track.label || ''
  TRACK_FIELDS.forEach((field) => {
    $(field).value = track[field] == null ? '' : track[field]
  })
  Object.keys(PROFILE_FIELDS).forEach((id) => {
    const value = settings.candidateProfile[PROFILE_FIELDS[id]]
    $(id).value = value == null ? '' : value
  })
  $('profileSummary').value = settings.profileSummary || ''
}

function fillAiForm() {
  $('aiProvider').value = settings.aiProvider
  $('aiModel').value = settings.aiModel || ''
  $('aiApiKey').value = settings.aiApiKey || ''
}

function fillAutoForm() {
  const cfg = settings.autopilot
  $('autoLimitBoss').value = cfg.platformDailyLimits.boss
  $('autoLimitLiepin').value = cfg.platformDailyLimits.liepin
  $('autoLimit51job').value = cfg.platformDailyLimits['51job']
  $('autoLimitZhaopin').value = cfg.platformDailyLimits.zhaopin
  $('autoLimitMaimai').value = cfg.platformDailyLimits.maimai
  $('autoMinScore').value = cfg.minScore
  $('autoGreetingMode').value = cfg.greetingMode === 'custom' ? 'custom' : 'platform'
  $('autoMaxPages').value = cfg.maxPages
  $('autoZombieDays').value = cfg.zombieDays
  $('autoDelayMin').value = cfg.delayMinMs
  $('autoDelayMax').value = cfg.delayMaxMs
  $('autoResumeGate').checked = cfg.resumeFitEnabled !== false
  $('autoResumeMinScore').value = cfg.resumeMinScore
  $('autoPolicySkipAlgorithmRd').checked = cfg.jobPolicies.skipAlgorithmRd !== false
  $('autoPolicyAllowOpenAiRoles').checked = cfg.jobPolicies.allowOpenAiRoles !== false
  $('autoPolicyAllowProjectBased').checked = cfg.jobPolicies.allowProjectBased === true
  $('autoPolicyStrictMajorGate').checked = cfg.jobPolicies.strictMajorGate !== false
  $('autoAiGate').checked = cfg.aiGateEnabled !== false
  $('autoAiMinScore').value = cfg.aiMinScore
  $('autoAiMaxPerPage').value = cfg.aiMaxPerPage
}

function fillCompanyForm() {
  const cf = settings.companyFilters
  $('cfCentralSoe').checked = !!cf.ownership.central_soe
  $('cfSoe').checked = !!cf.ownership.soe
  $('cfForeign').checked = !!cf.ownership.foreign
  $('cfJv').checked = !!cf.ownership.jv
  $('cfPrivate').checked = !!cf.ownership.private
  $('cfMicro').checked = !!cf.sizes.micro
  $('cfSmall').checked = !!cf.sizes.small
  $('cfMedium').checked = !!cf.sizes.medium
  $('cfLarge').checked = !!cf.sizes.large
  $('cfUnknown').checked = !!cf.allowUnknown
}

async function persist() {
  settings = await D.saveSettings(settings)
}

async function init() {
  settings = await D.loadSettings()
  fillTrackSelect()
  fillTrackForm()
  fillCompanyForm()
  fillAutoForm()
  fillAiForm()
}

$('activeTrack').addEventListener('change', async (event) => {
  settings.activeTrack = event.target.value
  fillTrackForm()
  await persist()
  setTip('trackTip', '已切换正在编辑的方向规则；各平台投递方向由上方独立下拉决定')
})

Object.keys(PLATFORM_TRACK_SELECTS).forEach((platform) => {
  $(PLATFORM_TRACK_SELECTS[platform]).addEventListener('change', async (event) => {
    try {
      settings.platformTracks[platform] = event.target.value
      await persist()
      fillTrackSelect()
      setTip('trackTip', '已保存该平台的独立投递方向')
    } catch (error) {
      setTip('trackTip', '保存失败：' + error.message, true)
    }
  })
})

$('saveTrackBtn').addEventListener('click', async () => {
  try {
    const track = settings.tracks[settings.activeTrack]
    track.label = $('trackLabel').value.trim() || track.label || '未命名方向'
    TRACK_FIELDS.forEach((field) => {
      track[field] = $(field).value
    })
    Object.keys(PROFILE_FIELDS).forEach((id) => {
      settings.candidateProfile[PROFILE_FIELDS[id]] = $(id).value
    })
    settings.profileSummary = $('profileSummary').value.trim()
    await persist()
    fillTrackForm()
    fillTrackSelect()
    setTip('trackTip', '已保存，返回招聘页面后立即生效')
  } catch (error) {
    setTip('trackTip', '保存失败：' + error.message, true)
  }
})

$('addTrackBtn').addEventListener('click', async () => {
  try {
    const source = settings.tracks[settings.activeTrack]
    const label = prompt('请输入新方向名称。将复制当前方向的词表，之后可继续修改：', '新方向')
    if (label === null) return
    let key = 'custom-' + Date.now().toString(36)
    let suffix = 1
    while (settings.tracks[key]) key = 'custom-' + Date.now().toString(36) + '-' + suffix++
    settings.tracks[key] = Object.assign({}, JSON.parse(JSON.stringify(source)), {
      label: String(label || '').trim() || '新方向'
    })
    settings.activeTrack = key
    await persist()
    fillTrackSelect()
    fillTrackForm()
    setTip('trackTip', '已新增方向，可直接修改名称和词表后保存')
  } catch (error) {
    setTip('trackTip', '新增失败：' + error.message, true)
  }
})

$('deleteTrackBtn').addEventListener('click', async () => {
  try {
    const keys = Object.keys(settings.tracks)
    if (keys.length <= 1) {
      setTip('trackTip', '至少需要保留一个投递方向', true)
      return
    }
    const current = settings.tracks[settings.activeTrack]
    if (!confirm('删除方向“' + current.label + '”？该方向的词表会一并删除。')) return
    delete settings.tracks[settings.activeTrack]
    settings.activeTrack = Object.keys(settings.tracks)[0]
    await persist()
    fillTrackSelect()
    fillTrackForm()
    setTip('trackTip', '已删除方向并切换当前方向')
  } catch (error) {
    setTip('trackTip', '删除失败：' + error.message, true)
  }
})

$('aiProvider').addEventListener('change', () => {
  const provider = $('aiProvider').value
  const model = $('aiModel').value.trim()
  if (!model || model === 'deepseek-chat' || model === 'gpt-4.1-mini') {
    $('aiModel').value = provider === 'openai' ? 'gpt-4.1-mini' : 'deepseek-chat'
  }
})

$('saveAutoBtn').addEventListener('click', async () => {
  try {
    settings.autopilot.platformDailyLimits = {
      boss: $('autoLimitBoss').value,
      liepin: $('autoLimitLiepin').value,
      '51job': $('autoLimit51job').value,
      zhaopin: $('autoLimitZhaopin').value,
      maimai: $('autoLimitMaimai').value
    }
    settings.autopilot.minScore = $('autoMinScore').value
    settings.autopilot.greetingMode = $('autoGreetingMode').value === 'custom' ? 'custom' : 'platform'
    settings.autopilot.maxPages = $('autoMaxPages').value
    settings.autopilot.zombieDays = $('autoZombieDays').value
    settings.autopilot.delayMinMs = $('autoDelayMin').value
    settings.autopilot.delayMaxMs = $('autoDelayMax').value
    settings.autopilot.resumeFitEnabled = $('autoResumeGate').checked
    settings.autopilot.resumeMinScore = $('autoResumeMinScore').value
    settings.autopilot.jobPolicies = {
      skipAlgorithmRd: $('autoPolicySkipAlgorithmRd').checked,
      allowOpenAiRoles: $('autoPolicyAllowOpenAiRoles').checked,
      allowProjectBased: $('autoPolicyAllowProjectBased').checked,
      strictMajorGate: $('autoPolicyStrictMajorGate').checked
    }
    settings.autopilot.aiGateEnabled = $('autoAiGate').checked
    settings.autopilot.aiMinScore = $('autoAiMinScore').value
    settings.autopilot.aiMaxPerPage = $('autoAiMaxPerPage').value
    await persist()
    fillAutoForm()
    setTip('autoTip', '自动巡航设置已保存；下一次点击“自动巡航”时生效')
  } catch (error) {
    setTip('autoTip', '保存失败：' + error.message, true)
  }
})

$('saveCompanyBtn').addEventListener('click', async () => {
  try {
    settings.companyFilters = {
      ownership: {
        central_soe: $('cfCentralSoe').checked,
        soe: $('cfSoe').checked,
        foreign: $('cfForeign').checked,
        jv: $('cfJv').checked,
        private: $('cfPrivate').checked
      },
      sizes: {
        micro: $('cfMicro').checked,
        small: $('cfSmall').checked,
        medium: $('cfMedium').checked,
        large: $('cfLarge').checked
      },
      allowUnknown: $('cfUnknown').checked
    }
    await persist()
    fillCompanyForm()
    setTip('companyTip', '企业类型与规模筛选已保存')
  } catch (error) {
    setTip('companyTip', '保存失败：' + error.message, true)
  }
})

$('saveAiBtn').addEventListener('click', async () => {
  try {
    const provider = $('aiProvider').value === 'openai' ? 'openai' : 'deepseek'
    const key = $('aiApiKey').value.trim()
    const origin = provider === 'openai' ? 'https://api.openai.com/*' : 'https://api.deepseek.com/*'
    const otherOrigin = provider === 'openai' ? 'https://api.deepseek.com/*' : 'https://api.openai.com/*'
    if (key) {
      const granted = await chrome.permissions.request({ origins: [origin] })
      if (!granted) {
        setTip('aiTip', '未授予所选模型 API 域名权限；AI 为可选功能，核心自动投递仍可正常使用', true)
        return
      }
      if (chrome.permissions.remove) {
        try { await chrome.permissions.remove({ origins: [otherOrigin] }) } catch (e) {}
      }
    } else if (chrome.permissions.remove) {
      try { await chrome.permissions.remove({ origins: ['https://api.deepseek.com/*', 'https://api.openai.com/*'] }) } catch (e) {}
    }
    settings.aiProvider = provider
    settings.aiModel = $('aiModel').value.trim()
    settings.aiApiKey = key
    await persist()
    fillAiForm()
    setTip('aiTip', settings.aiApiKey ? 'AI 设置已保存到本机' : '已保存；未填写 Key 时仅使用本地规则')
  } catch (error) {
    setTip('aiTip', '保存失败：' + error.message, true)
  }
})

$('resetBtn').addEventListener('click', async () => {
  if (!confirm('恢复默认配置？自定义方向、摘要、模型设置和 API Key 都会被清空。')) return
  settings = D.normalizeSettings(null)
  await persist()
  if (chrome.permissions.remove) {
    try { await chrome.permissions.remove({ origins: ['https://api.deepseek.com/*', 'https://api.openai.com/*'] }) } catch (e) {}
  }
  fillTrackSelect()
  fillTrackForm()
  fillCompanyForm()
  fillAutoForm()
  fillAiForm()
  setTip('trackTip', '已恢复默认配置')
})

init().catch((error) => {
  setTip('trackTip', '加载设置失败：' + error.message, true)
})
