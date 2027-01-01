'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const D = require('../src/defaults.js')
const M = require('../src/matcher.js')
const A = require('../src/adapters.js')
const Auto = require('../src/autopilot.js')

test('默认配置保留探索池并新增三个主投子方向，经营只作辅助', () => {
  const s = D.normalizeSettings(null)
  assert.deepEqual(Object.keys(s.tracks).sort(), ['ai_ops', 'content', 'culture', 'data', 'data_analysis', 'game', 'user_research'])
  const direction = s.tracks.data.mustKeywords.split(',')
  assert.ok(direction.includes('AI'))
  assert.ok(direction.includes('数据'))
  assert.ok(direction.includes('用户'))
  assert.ok(!direction.includes('经营'))
  assert.ok(!direction.includes('经营分析'))
  assert.match(s.tracks.data.positiveSkills, /经营/)
  assert.equal(s.tracks.data.label, 'AI / 数据 / 用户')
  assert.equal(s.tracks.data_analysis.label, '数据分析 / 业务分析')
  assert.equal(s.tracks.user_research.label, '用户研究 / 内容研究')
  assert.equal(s.tracks.ai_ops.label, 'AI 应用 / 产品运营')
  assert.match(s.tracks.data_analysis.resumeLabel, /数据分析/)
  assert.equal(s.tracks.data_analysis.resumeEnglishLevel, '')
  assert.deepEqual(s.candidateProfile, {
    degree: '',
    educationType: '',
    majors: '',
    years: '',
    englishLevel: ''
  })
  assert.deepEqual(s.autopilot.jobPolicies, {
    skipAlgorithmRd: true,
    allowOpenAiRoles: true,
    allowProjectBased: false,
    strictMajorGate: true
  })
  const withEnglish = D.normalizeSettings({
    schemaVersion: 2,
    tracks: { data_analysis: { resumeEnglishLevel: 'CET4' } }
  })
  assert.equal(withEnglish.candidateProfile.englishLevel, 'CET4')
  assert.equal(s.directionPackVersion, 2)
  assert.equal(s.activeTrack, 'data')
})

test('旧方向里的个人条件一次性迁移为全局条件，之后不再被单个方向覆盖', () => {
  const migrated = D.normalizeSettings({
    schemaVersion: 2,
    activeTrack: 'data_analysis',
    tracks: {
      data_analysis: {
        resumeDegree: '硕士',
        resumeEducationType: '统招全日制',
        resumeMajors: '文物与博物馆学',
        resumeYears: '0',
        resumeEnglishLevel: 'CET4'
      },
      user_research: {
        resumeDegree: '本科',
        resumeEnglishLevel: 'CET6'
      }
    }
  })
  assert.deepEqual(migrated.candidateProfile, {
    degree: '硕士',
    educationType: '统招全日制',
    majors: '文物与博物馆学',
    years: '0',
    englishLevel: 'CET4'
  })
  assert.equal(migrated.tracks.data_analysis.resumeEnglishLevel, '')

  migrated.candidateProfile.englishLevel = 'CET6'
  const again = D.normalizeSettings(JSON.parse(JSON.stringify(migrated)))
  assert.equal(again.candidateProfile.englishLevel, 'CET6')

  again.candidateProfile.englishLevel = ''
  const cleared = D.normalizeSettings(JSON.parse(JSON.stringify(again)))
  assert.equal(cleared.candidateProfile.englishLevel, '')
})

test('岗位策略可关闭并保留用户选择', () => {
  const customized = D.normalizeSettings({
    autopilot: {
      jobPolicies: {
        skipAlgorithmRd: false,
        allowOpenAiRoles: false,
        allowProjectBased: true,
        strictMajorGate: false
      }
    }
  })
  assert.deepEqual(customized.autopilot.jobPolicies, {
    skipAlgorithmRd: false,
    allowOpenAiRoles: false,
    allowProjectBased: true,
    strictMajorGate: false
  })
  const reopened = D.normalizeSettings(JSON.parse(JSON.stringify(customized)))
  assert.deepEqual(reopened.autopilot.jobPolicies, customized.autopilot.jobPolicies)
})

test('旧设置只补入三个子方向，不覆盖原词表、简历摘要或平台映射', () => {
  const migrated = D.normalizeSettings({
    schemaVersion: 2,
    directionPackVersion: 1,
    activeTrack: 'data',
    profileSummary: '通用摘要',
    platformTracks: { boss: 'data' },
    tracks: {
      data: {
        label: '我的探索池',
        mustKeywords: '数据,研究',
        resumeSummary: '我的综合摘要'
      }
    }
  })
  assert.equal(migrated.tracks.data.label, '我的探索池')
  assert.equal(migrated.tracks.data.mustKeywords, '数据,研究')
  assert.equal(migrated.tracks.data.resumeSummary, '我的综合摘要')
  assert.equal(migrated.platformTracks.boss, 'data')
  assert.ok(migrated.tracks.data_analysis)
  assert.ok(migrated.tracks.user_research)
  assert.ok(migrated.tracks.ai_ops)
  assert.equal(migrated.directionPackVersion, 2)

  delete migrated.tracks.user_research
  const again = D.normalizeSettings(migrated)
  assert.equal(again.tracks.user_research, undefined)
})

test('三个主投子方向按岗位身份区分，亚马逊运营需要明确的数据或研究方向证据', () => {
  const settings = D.normalizeSettings(null)
  const base = { company: '示例公司', salary: '10-15K', location: '南京', tags: [], text: '' }
  const dataJob = M.evaluate({ ...base, title: '业务分析专员', tags: ['SQL', '数据报表'] }, settings.tracks.data_analysis)
  assert.equal(dataJob.directionMatched, true)
  assert.ok(dataJob.positives.some((line) => line.includes('业务分析')))

  const userJob = M.evaluate({ ...base, title: '用户研究员', text: '负责用户访谈、问卷和用户洞察报告。' }, settings.tracks.user_research)
  assert.equal(userJob.directionMatched, true)
  const aiJob = M.evaluate({ ...base, title: 'AI应用运营', text: '负责智能体工作流、提示词和模型评测。' }, settings.tracks.ai_ops)
  assert.equal(aiJob.directionMatched, true)

  const plainStoreOps = M.evaluate({ ...base, title: '亚马逊运营', text: '负责店铺上架、站内推广和库存备货。' }, settings.tracks.data_analysis)
  assert.equal(plainStoreOps.directionMatched, false)
  const dataStoreOps = M.evaluate({ ...base, title: '亚马逊运营', tags: ['数据分析能力'], text: '通过销售报表和库存分析优化运营。' }, settings.tracks.data_analysis)
  assert.equal(dataStoreOps.directionMatched, true)
})

test('设置 v2 完全尊重用户删改，并保留自定义新增方向', () => {
  const settings = D.normalizeSettings(null)
  settings.tracks.data.mustKeywords = '数据,用户'
  settings.tracks.data.positiveSkills = 'Python'
  const again = D.normalizeSettings(JSON.parse(JSON.stringify(settings)))
  assert.equal(again.schemaVersion, 2)
  assert.equal(again.tracks.data.mustKeywords, '数据,用户')
  assert.equal(again.tracks.data.positiveSkills, 'Python')

  const custom = D.normalizeSettings({
    schemaVersion: 2,
    activeTrack: 'custom-research',
    tracks: {
      'custom-research': {
        label: '我的研究方向',
        mustKeywords: '用户研究,访谈',
        potentialKeywords: '研究,访谈',
        positiveSkills: '问卷',
        excludeKeywords: '销售',
        excludeInJd: '培训费',
        cities: '南京',
        salaryMin: '10',
        salaryMax: '20',
        greetingTemplate: '您好，看到{title}'
      }
    }
  })
  assert.deepEqual(Object.keys(custom.tracks), ['custom-research'])
  assert.equal(custom.activeTrack, 'custom-research')
  assert.equal(custom.tracks['custom-research'].label, '我的研究方向')
  assert.equal(custom.tracks['custom-research'].mustKeywords, '用户研究,访谈')
})

test('微型企业默认过滤并一次性迁移，用户之后仍可手动重新开启', () => {
  const defaults = D.normalizeSettings(null)
  assert.equal(defaults.companyFilters.sizes.micro, false)
  const migrated = D.normalizeSettings({
    companyFilters: { sizes: { micro: true, small: true, large: true }, allowUnknown: true }
  })
  assert.equal(migrated.companyFilters.sizes.micro, false)
  assert.equal(migrated.companyFilters.sizes.small, true)
  assert.equal(migrated.companyFilters.sizes.large, true)
  migrated.companyFilters.sizes.micro = true
  const reopened = D.normalizeSettings(JSON.parse(JSON.stringify(migrated)))
  assert.equal(reopened.companyFilters.sizes.micro, true)
})

test('各平台独立保存投递方向，旧设置迁移为原 activeTrack，非法映射自动回退', () => {
  const defaults = D.normalizeSettings(null)
  assert.deepEqual(defaults.platformTracks, {
    boss: 'data',
    liepin: 'data',
    '51job': 'data',
    zhaopin: 'data',
    maimai: 'data'
  })
  const migrated = D.normalizeSettings({ activeTrack: 'content' })
  assert.equal(D.trackForPlatform(migrated, 'liepin'), 'content')
  assert.equal(D.trackForPlatform(migrated, 'boss'), 'content')

  const split = D.normalizeSettings({
    schemaVersion: 2,
    activeTrack: 'data',
    tracks: {
      data: { label: '数据' },
      content: { label: '内容' }
    },
    platformTracks: { boss: 'data', liepin: 'content', zhaopin: 'deleted-track' }
  })
  assert.equal(D.trackForPlatform(split, 'boss'), 'data')
  assert.equal(D.trackForPlatform(split, 'liepin'), 'content')
  assert.equal(D.trackForPlatform(split, 'zhaopin'), 'data')
})

test('旧版默认设置一次迁移到推荐平衡词表，之后不再补回被删除的词', () => {
  const migrated = D.normalizeSettings({
    tracks: {
      data: {
        mustKeywords: 'AI,人工智能,大模型,智能体,提示词,AIGC,机器学习,深度学习,数据,BI,商业智能,统计,用户,用研',
        positiveSkills: 'Python,SQL,Excel,Power BI,SPSS,Pandas,LDA,主题模型,情感分析,数据可视化,用户研究,用户洞察,访谈,问卷,需求分析,RAG,智能体,工作流,Codex,经营,商业分析,业务分析,运营分析',
        excludeKeywords: '实习,兼职,日结,临时,外包,驻场,派遣,销售,电话,客服,催收,地推,招生,课程顾问,保险代理,房产中介,主播,直播,数据标注,数据录入,录入员'
      }
    }
  })
  const tokens = migrated.tracks.data.mustKeywords.split(',')
  assert.ok(tokens.includes('Agent'))
  assert.ok(migrated.tracks.data.excludeKeywords.includes('导师带教'))
  assert.ok(migrated.tracks.data.excludeKeywords.includes('短视频电商'))
  assert.ok(!migrated.tracks.data.positiveSkills.split(',').includes('经营'))

  const older = D.normalizeSettings({
    tracks: {
      data: {
        positiveSkills: 'Python,SQL,Excel,Power BI,SPSS,Pandas,LDA,主题模型,情感分析,数据可视化,用户研究,用户洞察,访谈,问卷,需求分析,RAG,智能体,工作流,Codex'
      }
    }
  })
  assert.ok(older.tracks.data.positiveSkills.includes('用户访谈'))
  assert.ok(!older.tracks.data.positiveSkills.split(',').includes('经营'))

  migrated.tracks.data.mustKeywords = '数据,用户'
  const again = D.normalizeSettings(JSON.parse(JSON.stringify(migrated)))
  assert.equal(again.tracks.data.mustKeywords, '数据,用户')
  assert.ok(!again.tracks.data.mustKeywords.includes('AI'))
})

test('薪资解析支持 K、万、元/天和面议', () => {
  assert.deepEqual(M.parseSalary('10-15K·13薪').min, 10)
  assert.deepEqual(M.parseSalary('10-15K·13薪').max, 15)
  assert.deepEqual(M.parseSalary('1.2-1.8万').min, 12)
  assert.deepEqual(M.parseSalary('1.2-1.8万').max, 18)
  const day = M.parseSalary('200-300元/天')
  assert.ok(Math.abs(day.min - 4.35) < 0.02)
  assert.ok(Math.abs(day.max - 6.525) < 0.02)
  assert.equal(M.parseSalary('薪资面议'), null)
})

test('数据运营岗位在南京、7-15K、应届条件下得到较高分', () => {
  const track = D.normalizeSettings(null).tracks.data
  const result = M.evaluate({
    title: '数据运营专员',
    company: '示例科技',
    salary: '10-15K·13薪',
    location: '南京·建邺区',
    tags: ['应届生', 'SQL', 'Excel'],
    text: '负责业务数据分析、用户研究和可视化报表，使用 Python、SQL、Excel。'
  }, track, D.DEFAULT_PROFILE)
  assert.ok(result.score >= 70, `score=${result.score}`)
  assert.equal(result.verdict, '优先投')
  assert.ok(result.positives.some((x) => x.includes('方向命中')))
  assert.ok(result.positives.some((x) => x.includes('城市符合')))
})

test('用户研究岗位能被数据/用户研究合并方向识别', () => {
  const track = D.normalizeSettings(null).tracks.data
  const result = M.evaluate({
    title: '用户研究员',
    company: '示例咨询',
    salary: '8-12K',
    location: '上海·徐汇区',
    tags: ['1-3年', '用户访谈', '问卷'],
    text: '负责用户研究、深访、问卷设计、需求分析与用户洞察报告。'
  }, track, D.DEFAULT_PROFILE)
  assert.ok(result.score >= 55, `score=${result.score}`)
  assert.ok(result.positives.some((x) => x.includes('用户研究')))
})

test('销售类岗位会被扣分并提示风险', () => {
  const track = D.normalizeSettings(null).tracks.data
  const result = M.evaluate({
    title: '电话销售',
    company: '某销售公司',
    salary: '3-5K',
    location: '南京',
    tags: ['经验不限'],
    text: '主要通过电话销售完成业绩，纯提成，需缴纳培训费。'
  }, track, D.DEFAULT_PROFILE)
  assert.ok(result.score < 35, `score=${result.score}`)
  assert.ok(result.warnings.some((x) => x.includes('排除词')))
  assert.ok(result.warnings.some((x) => x.includes('风险词')))
})

test('公司名称含销售不会把电商数据岗误判成销售岗', () => {
  const track = D.normalizeSettings(null).tracks.data
  const result = M.evaluate({
    title: '数据专员（电商）(J12711)',
    company: '上海上药龙虎医药销售有限公司',
    salary: '8000-12000元',
    location: '上海·静安区',
    tags: ['电商数据分析', '电商数据运营'],
    text: '负责线上经营数据及分析统计、竞品线上经营数据及分析统计。'
  }, track, '')
  assert.equal(result.exclusionHits.title.includes('销售'), false)
  assert.equal(result.warnings.some((x) => x.includes('命中排除词：销售')), false)
  assert.ok(result.score >= 50, `score=${result.score}`)

  const sales = M.evaluate({
    title: '销售专员',
    company: '示例数据科技有限公司',
    salary: '8000-12000元',
    location: '上海·静安区',
    tags: ['销售'],
    text: '负责客户销售和业绩达成。'
  }, track, '')
  assert.ok(sales.exclusionHits.title.includes('销售'))
})

test('高级岗位和偏高经验要求会降低匹配分', () => {
  const track = D.normalizeSettings(null).tracks.data
  const result = M.evaluate({
    title: '高级经营分析总监',
    company: '示例集团',
    salary: '16-25K',
    location: '上海',
    tags: ['5年以上', '硕士'],
    text: '要求 5 年以上经营分析和团队管理经验。'
  }, track, D.DEFAULT_PROFILE)
  assert.ok(result.warnings.some((x) => x.includes('经验要求偏高')))
  assert.ok(result.warnings.some((x) => x.includes('偏资深')))
  assert.equal(result.salaryAllowed, false)
})

test('城市不在优先列表、3-5年经验和资深标题只轻扣分，不再压到低分', () => {
  const track = D.normalizeSettings(null).tracks.data
  const result = M.evaluate({
    title: '高级数据运营专员',
    company: '示例科技',
    salary: '12-18K',
    location: '青岛',
    tags: ['3-5年', 'SQL', 'Excel'],
    text: '负责数据分析、用户研究、Python 和可视化报表。'
  }, track, '', { staleDays: 14 })
  assert.ok(result.score >= 55, `score=${result.score}`)
  assert.ok(result.warnings.some((x) => x.includes('城市不在优先列表')))
  assert.ok(result.warnings.some((x) => x.includes('3-5年')))
  assert.ok(result.warnings.some((x) => x.includes('偏资深')))
})

test('自动巡航对高于薪资上限的岗位硬跳过，区间有交集则允许', () => {
  const track = D.normalizeSettings(null).tracks.data
  const base = {
    title: '数据运营专员',
    company: '示例公司',
    location: '南京',
    tags: ['1-3年', 'SQL', 'Excel'],
    text: '负责数据分析和用户研究。'
  }
  const high = M.evaluate({ ...base, salary: '23-25K' }, track, '', { staleDays: 14 })
  assert.equal(high.salaryAllowed, false)
  assert.ok(high.warnings.some((x) => x.includes('高于你的上限')))

  const overlap = M.evaluate({ ...base, salary: '12-24K' }, track, '', { staleDays: 14 })
  assert.equal(overlap.salaryAllowed, true)
  assert.ok(overlap.positives.some((x) => x.includes('薪资区间有交集')))

  const low = M.evaluate({ ...base, salary: '3-5K' }, track, '', { staleDays: 14 })
  assert.equal(low.salaryAllowed, false)
})

test('默认招呼语模板只做岗位名替换，不夹带任何个人经历', () => {
  const track = D.normalizeSettings(null).tracks.data
  const greeting = M.greetingFor({ title: '数据分析师', company: '示例公司' }, track)
  assert.match(greeting, /数据分析师/)
  assert.doesNotMatch(greeting, /\{title\}/)
  assert.doesNotMatch(greeting, /硕士|大学|个人项目|代表作品/)
})

test('候选人摘要不会给岗位文本无差别增加本地技能分', () => {
  const track = D.normalizeSettings(null).tracks.data
  const job = {
    title: '数据运营专员',
    company: '示例公司',
    salary: '10-12K',
    location: '南京',
    tags: ['1-3年'],
    text: '负责日常运营数据整理。'
  }
  const sampleProfile = '具备数据分析、SQL 与用户研究项目经验。'
  const withProfile = M.evaluate(job, track, sampleProfile)
  const withoutProfile = M.evaluate(job, track, '')
  assert.equal(withProfile.score, withoutProfile.score)
})

test('五个招聘平台域名能被识别', () => {
  assert.equal(A.detectPlatform('www.zhipin.com').key, 'boss')
  assert.equal(A.detectPlatform('www.liepin.com').key, 'liepin')
  assert.equal(A.detectPlatform('we.51job.com').key, '51job')
  assert.equal(A.detectPlatform('www.zhaopin.com').key, 'zhaopin')
  assert.equal(A.detectPlatform('maimai.cn').key, 'maimai')
  assert.equal(A.detectPlatform('example.com'), null)
})

test('文本薪资提取能处理常见招聘卡片样式', () => {
  assert.equal(A.salaryInText('商业分析 12-20K·14薪 上海'), '12-20K·14薪')
  assert.equal(A.salaryInText('运营 1.5-2万 南京'), '1.5-2万')
  assert.equal(A.salaryInText('普通公司 5-8千'), '5-8千')
})

test('BOSS 私有区字体数字可解码，薪资不会再变成空白', () => {
  const encoded = '\uE032-\uE035K·\uE130\uE133薪'
  assert.equal(A.decodeBossFontText(encoded), '2-5K·03薪')
  assert.equal(A.compact('薪资\uE032\uE130-\uE032\uE035K'), '薪资20-25K')
  assert.equal(A.salaryInText(A.compact('岗位 \uE032\uE130-\uE032\uE035K')), '20-25K')
})

test('自动巡航默认参数保守且可配置', () => {
  const s = D.normalizeSettings(null)
  assert.deepEqual(s.autopilot.platformDailyLimits, { boss: 150, liepin: 150, '51job': 150, zhaopin: 150, maimai: 150 })
  assert.equal(s.autopilot.minScore, 55)
  assert.equal(s.autopilot.maxPages, 10)
  assert.equal(s.autopilot.zombieDays, 14)
  assert.equal(s.autopilot.aiGateEnabled, false)
  assert.equal(s.autopilot.aiMinScore, 70)
  assert.equal(s.autopilot.aiMaxPerPage, 15)
  const custom = D.normalizeSettings({ autopilot: { platformDailyLimits: { boss: 120, liepin: 80 }, minScore: 70, maxPages: 25, delayMinMs: 2500, delayMaxMs: 5000, zombieDays: 21, aiGateEnabled: true, aiMinScore: 78, aiMaxPerPage: 25 } })
  assert.equal(custom.autopilot.platformDailyLimits.boss, 120)
  assert.equal(custom.autopilot.platformDailyLimits.liepin, 80)
  assert.equal(custom.autopilot.platformDailyLimits.zhaopin, 150)
  assert.equal(custom.autopilot.minScore, 70)
  assert.equal(custom.autopilot.maxPages, 25)
  assert.equal(custom.autopilot.delayMaxMs, 5000)
  assert.equal(custom.autopilot.zombieDays, 21)
  assert.equal(custom.autopilot.aiGateEnabled, true)
  assert.equal(custom.autopilot.aiMinScore, 78)
  assert.equal(custom.autopilot.aiMaxPerPage, 25)
})

test('各平台可以独立设置本地分、简历适配分和 AI 分，未覆盖平台继承全局默认', () => {
  const settings = D.normalizeSettings({
    autopilot: {
      minScore: 55,
      resumeMinScore: 55,
      aiMinScore: 70,
      platformScores: {
        zhaopin: { minScore: 42, resumeMinScore: 61, aiMinScore: 73 },
        boss: { minScore: 68 }
      }
    }
  })
  assert.deepEqual(settings.autopilot.platformScores.zhaopin, {
    minScore: 42,
    resumeMinScore: 61,
    aiMinScore: 73
  })
  assert.deepEqual(settings.autopilot.platformScores.boss, { minScore: 68 })
  assert.deepEqual(D.scoreThresholdsForPlatform(settings, 'zhaopin'), {
    minScore: 42,
    resumeMinScore: 61,
    aiMinScore: 73
  })
  assert.deepEqual(D.scoreThresholdsForPlatform(settings, 'boss'), {
    minScore: 68,
    resumeMinScore: 55,
    aiMinScore: 70
  })
  assert.deepEqual(D.scoreThresholdsForPlatform(settings, 'liepin'), {
    minScore: 55,
    resumeMinScore: 55,
    aiMinScore: 70
  })

  const zero = D.normalizeSettings({
    autopilot: { platformScores: { boss: { minScore: 0, resumeMinScore: 0, aiMinScore: 0 } } }
  })
  assert.deepEqual(D.scoreThresholdsForPlatform(zero, 'boss'), {
    minScore: 0,
    resumeMinScore: 0,
    aiMinScore: 0
  })
})

test('自动巡航按本地日期统计已点击记录', () => {
  const now = new Date(2026, 11, 18, 15, 0, 0).getTime()
  const old = new Date(2026, 11, 17, 15, 0, 0).getTime()
  const processed = {
    a: { ts: now, status: 'clicked' },
    b: { ts: now, status: 'clicked_confirmed' },
    c: { ts: now, status: 'manual_only' },
    d: { ts: old, status: 'clicked' }
  }
  assert.equal(Auto.countToday(processed, now), 2)
})

test('页面风控与验证码提示可被自动巡航识别并中止', () => {
  assert.equal(Auto.pageHasRiskMessage({ body: { textContent: '您的环境存在异常.' } }), true)
  assert.equal(Auto.pageHasRiskMessage({ body: { textContent: '请输入验证码完成安全验证' } }), true)
  assert.equal(Auto.pageHasRiskMessage({ body: { textContent: '普通职位列表 数据分析师 12-18K' } }), false)
})

test('页面签名变化用于确认翻页成功，随机间隔在设定范围内', () => {
  const a = Auto.pageSignature([{ url: 'https://a/1', title: 'A', company: 'X' }])
  const b = Auto.pageSignature([{ url: 'https://a/2', title: 'B', company: 'Y' }])
  assert.notEqual(a, b)
  for (let i = 0; i < 30; i++) {
    const delay = Auto.randomDelay(3000, 6000)
    assert.ok(delay >= 3000 && delay <= 6000)
  }
})

test('僵尸岗位分析识别明确关闭、长期不活跃和新鲜岗位', () => {
  const closed = M.analyzeFreshness({ title: '数据分析师', text: '该职位已下线，停止招聘' }, 14)
  assert.equal(closed.closed, true)
  assert.equal(closed.level, 'closed')
  assert.equal(closed.score, 100)

  const stale = M.analyzeFreshness({ title: '数据运营', text: 'HR 20天前活跃，职位 25天前发布' }, 14)
  assert.equal(stale.level, 'high')
  assert.ok(stale.score >= 70)
  assert.ok(stale.warnings.some((x) => x.includes('疑似僵尸')))

  const fresh = M.analyzeFreshness({ title: '用户研究员', text: '刚刚活跃，今日发布，岗位职责为用户访谈和问卷研究。' }, 14)
  assert.equal(fresh.level, 'fresh')
  assert.ok(fresh.score <= 5)
  assert.equal(fresh.warnings.length, 0)

  const longTerm = M.analyzeFreshness({ title: '内容运营', text: '长期招聘，薪资 8-12K' }, 14)
  assert.equal(longTerm.level, 'medium')
  assert.ok(longTerm.warnings.some((x) => x.includes('长期')))
})

test('疑似僵尸岗位在本地评分中会被降分并提示', () => {
  const track = D.normalizeSettings(null).tracks.data
  const base = {
    title: '数据运营专员',
    company: '示例公司',
    salary: '10-15K',
    location: '南京',
    tags: ['1-3年', 'SQL', 'Excel'],
    text: '负责数据分析和用户研究。'
  }
  const fresh = M.evaluate({ ...base, text: base.text + ' HR 刚刚活跃，今日发布。' }, track, '', { staleDays: 14 })
  const stale = M.evaluate({ ...base, text: base.text + ' HR 30天前活跃，60天前发布。' }, track, '', { staleDays: 14 })
  assert.ok(stale.score < fresh.score)
  assert.ok(stale.warnings.some((x) => x.includes('疑似僵尸')))
})

test('企业性质与规模可从可见标签识别', () => {
  const jv = M.analyzeCompany({ company: '某某汽车', tags: ['中外合资', '1000-9999人'], text: '汽车零部件' })
  assert.equal(jv.ownership, 'jv')
  assert.equal(jv.ownershipLabel, '合资')
  assert.equal(jv.size, 'large')
  assert.equal(jv.knownOwnership, true)
  assert.equal(jv.knownSize, true)

  const foreign = M.analyzeCompany({ company: '某某软件', tags: ['外企', '20-99人'], text: '' })
  assert.equal(foreign.ownership, 'foreign')
  assert.equal(foreign.size, 'small')

  const central = M.analyzeCompany({ company: '某集团', tags: ['央企', '10000人以上'], text: '' })
  assert.equal(central.ownership, 'central_soe')
  assert.equal(central.size, 'large')

  const unknown = M.analyzeCompany({ company: '某公司', tags: [], text: '负责数据运营' })
  assert.equal(unknown.ownership, 'unknown')
  assert.equal(unknown.size, 'unknown')
})

test('企业筛选可排除特定性质/规模，未知企业按开关决定是否保留', () => {
  const track = D.normalizeSettings(null).tracks.data
  const job = {
    title: '数据运营专员',
    company: '某某软件',
    salary: '10-15K',
    location: '南京',
    tags: ['外企', '20-99人', 'SQL'],
    text: '负责数据分析和用户研究。'
  }
  const allowed = M.evaluate(job, track, '', {
    staleDays: 14,
    companyPreferences: { ownership: { foreign: true, private: true }, sizes: { small: true, large: true }, allowUnknown: true }
  })
  const excluded = M.evaluate(job, track, '', {
    staleDays: 14,
    companyPreferences: { ownership: { foreign: false, private: true }, sizes: { small: true, large: true }, allowUnknown: true }
  })
  assert.equal(allowed.company.allowed, true)
  assert.equal(excluded.company.allowed, false)
  assert.ok(excluded.score < allowed.score)
  assert.ok(excluded.warnings.some((x) => x.includes('企业性质不在筛选范围')))

  const unknownJob = { ...job, tags: ['SQL'], text: '负责数据分析。' }
  const keepUnknown = M.evaluate(unknownJob, track, '', {
    staleDays: 14,
    companyPreferences: { ownership: { foreign: true }, sizes: { small: true }, allowUnknown: true }
  })
  const dropUnknown = M.evaluate(unknownJob, track, '', {
    staleDays: 14,
    companyPreferences: { ownership: { foreign: true }, sizes: { small: true }, allowUnknown: false }
  })
  assert.equal(keepUnknown.company.allowed, true)
  assert.equal(dropUnknown.company.allowed, false)
})

function fakeNode(tag, text, parent, options = {}) {
  const node = {
    tagName: tag.toUpperCase(),
    ownText: text || '',
    className: options.className || '',
    disabled: !!options.disabled,
    isConnected: true,
    parentElement: parent || null,
    children: [],
    attributes: options.attributes || {},
    getAttribute(name) { return this.attributes[name] == null ? null : String(this.attributes[name]) },
    getClientRects() { return [{}] },
    querySelectorAll(selector) {
      const parts = selector.split(',').map((s) => s.trim()).filter(Boolean)
      const out = []
      const visit = (current) => {
        current.children.forEach((child) => {
          const tagMatch = parts.some((p) => /^[a-z]+$/i.test(p) && p.toLowerCase() === child.tagName.toLowerCase())
          const roleMatch = parts.some((p) => p === '[role="button"]' && child.attributes.role === 'button')
          if (tagMatch || roleMatch) out.push(child)
          visit(child)
        })
      }
      visit(this)
      return out
    }
  }
  Object.defineProperty(node, 'innerText', {
    get() { return [this.ownText, ...this.children.map((child) => child.innerText)].filter(Boolean).join(' ') }
  })
  Object.defineProperty(node, 'textContent', {
    get() { return [this.ownText, ...this.children.map((child) => child.textContent)].filter(Boolean).join(' ') }
  })
  if (parent) parent.children.push(node)
  const view = { getComputedStyle() { return { display: 'block', visibility: 'visible', opacity: '1' } } }
  if (parent && parent.ownerDocument) node.ownerDocument = parent.ownerDocument
  else node.ownerDocument = { defaultView: view }
  return node
}

test('详情页存在多个同名投递按钮时，按目标岗位标题选中主岗位而不是推荐卡片', () => {
  const doc = fakeNode('document', '')
  const body = fakeNode('body', '', doc)
  const recSection = fakeNode('section', '', body)
  const recCard = fakeNode('div', '', recSection)
  fakeNode('div', '推荐岗位', recCard)
  const recButton = fakeNode('button', '申请职位', recCard)

  const mainSection = fakeNode('section', '', body)
  fakeNode('h1', '数据分析师', mainSection)
  const actions = fakeNode('div', '', mainSection)
  const mainButton = fakeNode('button', '申请职位', actions)

  const found = Auto.findApplyControl(doc, { key: 'liepin' }, '数据分析师')
  assert.equal(found && found.element, mainButton)
  assert.notEqual(found && found.element, recButton)
})

test('详情标题核对容忍空格标点和列表截断，但拒绝不同岗位', () => {
  assert.equal(Auto.titlesMatch('数据分析师', ' 数据分析师 '), true)
  assert.equal(Auto.titlesMatch('数据分析师（AI方向）', '数据分析师(AI方向)'), true)
  assert.equal(Auto.titlesMatch('数据分析师…', '数据分析师（电商方向）'), true)
  assert.equal(Auto.titlesMatch('AI管培生-Agent Builder(J11320)', 'AI管培生-Agent Builder'), true)
  assert.equal(Auto.titlesMatch('用户运营 (MJ002630)', '用户运营'), true)
  assert.equal(Auto.titlesMatch('数据分析师', '游戏剧情策划'), false)
})

test('自动投递硬过滤未命中当前方向关键词的岗位', () => {
  const dataTrack = D.normalizeSettings(null).tracks.data
  const offDirection = M.evaluate({
    title: '游戏剧情策划',
    company: '游戏公司',
    salary: '10-15K',
    location: '南京',
    tags: ['应届生', 'Python', 'SQL', 'Excel'],
    text: '使用 Excel、SQL、Python 做剧情资料整理和报表维护。'
  }, dataTrack, D.DEFAULT_PROFILE)
  assert.equal(offDirection.directionMatched, false)
  assert.equal(Auto.passesLocalGate(offDirection, 50), false)

  const onDirection = M.evaluate({
    title: '数据分析师',
    company: '科技公司',
    salary: '10-15K',
    location: '南京',
    tags: ['应届生', 'SQL', 'Excel'],
    text: '负责经营分析和数据报表。'
  }, dataTrack, D.DEFAULT_PROFILE)
  assert.equal(onDirection.directionMatched, true)
  assert.equal(Auto.passesLocalGate(onDirection, 50), true)
})

test('自动巡航统一只看本地总分，达到设定分数就进入投递', () => {
  const reached = {
    local: {
      score: 50,
      directionMatched: false,
      salaryAllowed: false,
      company: { allowed: false },
      zombie: { level: 'high' },
      warnings: ['命中排除词：实习']
    }
  }
  assert.equal(Auto.passesScoreOnlyGate(reached, { minScore: 50 }), true)
  assert.equal(Auto.passesScoreOnlyGate({ local: { ...reached.local, score: 49 } }, { minScore: 50 }), false)
  assert.equal(Auto.passesScoreOnlyGate({ local: { ...reached.local, score: 71 } }, { minScore: 70 }), true)
  assert.equal(Auto.passesScoreOnlyGate(null, { minScore: 50 }), false)
})

test('明确排除词和僵尸或关闭岗位在分数之前直接硬跳过', () => {
  const base = {
    local: {
      score: 90,
      zombie: { level: 'fresh' },
      exclusionHits: { title: [], jd: [] },
      warnings: []
    }
  }
  assert.equal(Auto.hardBlockReason(base), '')
  assert.equal(Auto.hardBlockReason({ local: { ...base.local, company: { allowed: false } } }), 'company')
  assert.equal(Auto.hardBlockReason({ local: { ...base.local, exclusionHits: { title: ['实习'], jd: [] } } }), 'excluded')
  assert.equal(Auto.hardBlockReason({ local: { ...base.local, exclusionHits: { title: [], jd: ['培训费'] } } }), 'excluded')
  assert.equal(Auto.hardBlockReason({ local: { ...base.local, warnings: ['命中排除词：高提成'] } }), 'excluded')
  assert.equal(Auto.hardBlockReason({ local: { ...base.local, zombie: { level: 'medium' } } }), 'zombie')
  assert.equal(Auto.hardBlockReason({ local: { ...base.local, zombie: { level: 'high' } } }), 'zombie')
  assert.equal(Auto.hardBlockReason({ local: { ...base.local, zombie: { level: 'closed' } } }), 'zombie')

  const track = D.normalizeSettings(null).tracks.data
  const spam = M.evaluate({
    title: 'AI短视频电商运营 零基础导师带教 高提成',
    company: '示例公司',
    salary: '10-15K',
    location: '南京',
    tags: ['应届', 'Python', 'SQL'],
    text: '使用 AI 工具做短视频电商运营。'
  }, track, D.DEFAULT_PROFILE)
  assert.ok(spam.exclusionHits.title.includes('零基础'))
  assert.equal(Auto.hardBlockReason({ local: spam }), 'excluded')
})

test('翻页等待忽略加载中的空列表，只在稳定出现新岗位后判定成功', async () => {
  let clock = 0
  const pages = [
    { jobs: [] },
    { jobs: [{ title: '旧岗位', company: 'A', url: 'https://example.com/old' }] },
    { jobs: [] },
    { jobs: [{ title: '新岗位', company: 'B', url: 'https://example.com/new-1' }] },
    { jobs: [{ title: '新岗位', company: 'B', url: 'https://example.com/new-1' }] }
  ]
  let reads = 0
  const result = await Auto.waitForPageAdvance({
    beforeSignature: 'https://example.com/old',
    read: () => pages[Math.min(reads++, pages.length - 1)],
    isRisk: () => false,
    timeoutMs: 20000,
    pollMs: 500,
    stableMs: 800,
    now: () => clock,
    sleep: async (ms) => { clock += ms }
  })
  assert.equal(result.ok, true)
  assert.equal(result.risk, false)
  assert.equal(result.signature, 'https://example.com/new-1')
  assert.equal(reads, 6)
})

test('翻页等待按真实经过时间判断超时，浏览器降频时不会多算等待轮次', async () => {
  let clock = 0
  let reads = 0
  const result = await Auto.waitForPageAdvance({
    beforeSignature: 'https://example.com/old',
    read: () => { reads++; return { jobs: [] } },
    isRisk: () => false,
    timeoutMs: 12000,
    pollMs: 500,
    stableMs: 800,
    now: () => clock,
    sleep: async () => { clock += 5000 }
  })
  assert.equal(result.ok, false)
  assert.equal(result.timedOut, true)
  assert.equal(reads, 3)
})

test('翻页等待遇到手动停止会立即返回取消状态', async () => {
  let reads = 0
  let clock = 0
  const result = await Auto.waitForPageAdvance({
    beforeSignature: 'https://example.com/old',
    read: () => { reads++; return { jobs: [{ title: '新岗位', company: 'B', url: 'https://example.com/new' }] } },
    isRisk: () => false,
    isCancelled: () => true,
    timeoutMs: 45000,
    pollMs: 500,
    stableMs: 800,
    now: () => clock,
    sleep: async () => { clock += 500 }
  })
  assert.equal(result.ok, false)
  assert.equal(result.cancelled, true)
  assert.equal(reads, 0)
})

test('无限滚动等待在没有新岗位时会反复分段下滑，加载出现后正常结束', async () => {
  let clock = 0
  let jobs = [{ title: '旧岗位', company: 'A', url: 'https://example.com/old' }]
  let nudges = 0
  const result = await Auto.waitForPageAdvance({
    beforeSignature: 'https://example.com/old',
    read: () => ({ jobs }),
    isRisk: () => false,
    timeoutMs: 12000,
    pollMs: 500,
    stableMs: 800,
    idleMs: 1200,
    onIdle: () => {
      nudges++
      if (nudges >= 2) jobs = [{ title: '新岗位', company: 'B', url: 'https://example.com/new' }]
    },
    now: () => clock,
    sleep: async (ms) => { clock += ms }
  })
  assert.equal(result.ok, true)
  assert.equal(result.signature, 'https://example.com/new')
  assert.equal(nudges, 2)
})

test('自动投递话术默认使用平台，也可切换为自定义当前方向话术', () => {
  const defaults = D.normalizeSettings(null)
  assert.equal(defaults.autopilot.greetingMode, 'platform')
  assert.equal(D.normalizeSettings({ autopilot: { greetingMode: 'custom' } }).autopilot.greetingMode, 'custom')
  assert.equal(D.normalizeSettings({ autopilot: { greetingMode: 'invalid' } }).autopilot.greetingMode, 'platform')

  const track = defaults.tracks.data
  const job = { title: '数据分析师', company: '示例公司' }
  assert.equal(M.autoGreetingFor(job, 'platform', track), '')
  assert.match(M.autoGreetingFor(job, 'custom', track), /数据分析师/)
  assert.doesNotMatch(M.autoGreetingFor(job, 'custom', track), /\{title\}/)
})

test('自定义话术能写入聊天输入框并触发输入事件', () => {
  class FakeEvent {
    constructor(type, options = {}) { this.type = type; this.options = options }
  }
  const proto = {}
  Object.defineProperty(proto, 'value', {
    get() { return this._value || '' },
    set(value) { this._value = value }
  })
  const input = Object.create(proto)
  Object.assign(input, {
    tagName: 'TEXTAREA',
    disabled: false,
    readOnly: false,
    events: [],
    focus() {},
    dispatchEvent(event) { this.events.push(event); return true },
    getAttribute() { return '' }
  })
  const document = {
    defaultView: { Event: FakeEvent, InputEvent: FakeEvent, HTMLTextAreaElement: { prototype: proto } }
  }
  assert.equal(Auto.setChatInputValue(input, '您好，想进一步了解这个岗位。', document), true)
  assert.equal(input.value, '您好，想进一步了解这个岗位。')
  assert.equal(input.events[0].type, 'input')
})

test('智联卡片可从地址行推断地点，详情可补齐标签和完整 JD', () => {
  assert.equal(
    A.inferLocationFromLines(['数据专员', '8000-15000元', '拼多多', '上海·浦东·川沙']),
    '上海·浦东·川沙'
  )

  const cardJob = {
    id: 'zhaopin-card-1',
    platform: 'zhaopin',
    title: '数据专员',
    company: '拼多多',
    salary: '8000-15000元',
    location: '',
    tags: [],
    text: '数据专员 8000-15000元 拼多多',
    url: 'https://www.zhaopin.com/jobdetail/abc.html'
  }
  const merged = A.mergeDetailIntoJob(cardJob, {
    title: '数据专员',
    company: '拼多多',
    salary: '8000-15000元',
    location: '上海·浦东·川沙',
    tags: ['数据挖掘', '1-3年', '本科'],
    text: '岗位职责：使用 Python、SQL 做数据分析和经营分析。'
  })
  assert.equal(merged.id, 'zhaopin-card-1')
  assert.equal(merged.url, 'https://www.zhaopin.com/jobdetail/abc.html')
  assert.equal(merged.location, '上海·浦东·川沙')
  assert.ok(merged.tags.includes('数据挖掘'))
  assert.ok(merged.tags.includes('1-3年'))
  assert.match(merged.text, /Python/)
  assert.match(merged.text, /数据分析/)
})

test('猎聘新版哈希 class 页面可从 h2 读取岗位标题并从“职位描述”读取正文', () => {
  const descBox = fakeNode('div', '')
  fakeNode('div', '职位描述', descBox)
  fakeNode('p', '岗位职责：负责海外用户运营、评论运营和数据复盘，要求逻辑清晰、沟通能力强。', descBox)
  const titleNode = { innerText: '海外DTC用户运营' }
  const doc = {
    body: { innerText: '海外DTC用户运营 7-12k', textContent: '海外DTC用户运营 7-12k' },
    querySelector(selector) {
      return selector === 'h2' ? titleNode : null
    },
    querySelectorAll() {
      return descBox.children
    }
  }
  const detail = A.readDetail(doc, A.detectPlatform('www.liepin.com'), {
    href: 'https://www.liepin.com/zhaopin/?key=%E7%94%A8%E6%88%B7'
  })
  assert.ok(detail)
  assert.equal(detail.title, '海外DTC用户运营')
  assert.match(detail.text, /海外用户运营/)
  assert.match(detail.text, /数据复盘/)
})

test('智联自动巡航只对方向命中且未被硬排除的岗位读取详情', () => {
  assert.equal(Auto.needsDetailEnrichment({
    directionMatched: false,
    score: 54,
    salaryAllowed: true,
    company: { allowed: true },
    zombie: { level: 'unknown' }
  }), false)
  assert.equal(Auto.needsDetailEnrichment({
    directionMatched: true,
    score: 44,
    salaryAllowed: true,
    company: { allowed: true },
    zombie: { level: 'fresh' }
  }), true)
  assert.equal(Auto.needsDetailEnrichment({
    directionMatched: true,
    score: 60,
    salaryAllowed: false,
    company: { allowed: true },
    zombie: { level: 'fresh' }
  }), false)
})

test('智联投递成功弹窗能识别无 aria 的叉号关闭图标并直接关闭', () => {
  let clicked = false
  const closeIcon = {
    tagName: 'I',
    className: 'icon-guanbi',
    innerText: '×',
    textContent: '×',
    isConnected: true,
    parentElement: null,
    getClientRects() { return [{}] },
    getAttribute() { return null },
    click() { clicked = true },
    ownerDocument: { defaultView: { getComputedStyle() { return { display: 'block', visibility: 'visible', opacity: '1' } } } }
  }
  const popup = {
    innerText: '简历投递成功',
    textContent: '简历投递成功',
    isConnected: true,
    getClientRects() { return [{}] },
    getAttribute() { return null },
    querySelectorAll(selector) { return /button|a|span|i|\[role/.test(selector) ? [closeIcon] : [] },
    querySelector() { return null },
    ownerDocument: closeIcon.ownerDocument
  }
  closeIcon.parentElement = popup
  const doc = {
    body: { innerText: '简历投递成功 ×', textContent: '简历投递成功 ×' },
    querySelectorAll() { return [popup] }
  }
  assert.equal(Auto.dismissSuccessNotice(doc), true)
  assert.equal(clicked, true)
})

test('51job 数字页码条能从当前页找到紧邻的下一页数字', () => {
  assert.equal(Auto.APPLY_TEXTS['51job'].test('投递'), true)
  assert.equal(Auto.APPLY_TEXTS['51job'].test('立即投递'), true)
  function paginationItem(label, current) {
    const li = fakeNode('li', '', null, { className: 'number' + (current ? ' current' : '') })
    const link = fakeNode('a', String(label), li)
    li.children = [link]
    link.parentElement = li
    return { li, link }
  }
  const items = [1, 2, 3, 4, 5].map((n) => paginationItem(n, n === 2))
  const container = fakeNode('ul', '', null, { className: 'pagination-list' })
  container.children = items.map((x) => x.li)
  items.forEach((x) => { x.li.parentElement = container })
  const allNodes = items.flatMap((x) => [x.li, x.link])
  container.querySelectorAll = () => allNodes
  const doc = {
    body: container,
    querySelectorAll(selector) {
      return /pagination|pager/.test(selector) && !/next|active|current|selected|aria-current/.test(selector)
        ? [container]
        : []
    }
  }
  assert.equal(Auto.findNumericNextPage(doc), items[2].link)

  items[1].li.className = 'number'
  items[4].li.className = 'number current'
  assert.equal(Auto.findNumericNextPage(doc), null)
})

test('平台自身沟通或投递上限提示与普通岗位文本分开识别', () => {
  assert.equal(Auto.pageHasPlatformLimitMessage({ body: { innerText: '今日沟通人数已达上限，请明天再试' } }), true)
  assert.equal(Auto.pageHasPlatformLimitMessage({ body: { innerText: '抱歉，您今日的投递次数已用完' } }), true)
  assert.equal(Auto.pageHasPlatformLimitMessage({ body: { innerText: '已达到沟通上限，暂时无法继续' } }), true)
  assert.equal(Auto.pageHasPlatformLimitMessage({ body: { innerText: '岗位年龄上限35岁，学历本科' } }), false)
})

test('BOSS 120 次提醒被识别为平台当日上限，并可点击唯一的“好”后立即熔断', () => {
  let clicked = 0
  const dialog = fakeNode('div', '今日已经投递120次了', null, { className: 'boss-popup__wrapper' })
  const ack = fakeNode('button', '好', dialog)
  ack.click = () => { clicked++ }
  dialog.querySelectorAll = (selector) => /button|a|span/.test(selector) ? [ack] : []
  const doc = {
    body: { innerText: '今日已经投递120次了 好', textContent: '今日已经投递120次了 好' },
    querySelectorAll(selector) { return /dialog|popup|confirm/.test(selector) ? [dialog] : [] }
  }
  const notice = Auto.findPlatformLimitNotice(doc)
  assert.ok(notice)
  assert.equal(notice.numeric, true)
  assert.equal(Auto.pageHasPlatformLimitMessage(doc), true)
  assert.equal(Auto.dismissPlatformLimitNotice(doc), true)
  assert.equal(clicked, 1)

  const countBeforeAction = '今日已向120位Boss发起沟通'
  const dialog2 = fakeNode('div', countBeforeAction, null, { className: 'boss-popup__wrapper' })
  const ack2 = fakeNode('button', '好', dialog2)
  dialog2.querySelectorAll = (selector) => /button|a|span/.test(selector) ? [ack2] : []
  assert.equal(Auto.pageHasPlatformLimitMessage({
    body: { innerText: countBeforeAction + ' 好' },
    querySelectorAll(selector) { return /dialog|popup|confirm/.test(selector) ? [dialog2] : [] }
  }), true)

  assert.equal(Auto.pageHasPlatformLimitMessage({
    body: { innerText: '今日已有120人投递该职位' },
    querySelectorAll() { return [] }
  }), false)
})

test('猎聘分开滚动时能找到内层职位列表并滚到底触发加载', () => {
  const view = {
    scrollToCalls: [],
    getComputedStyle(el) {
      return {
        display: el._display || 'block',
        visibility: 'visible',
        opacity: '1',
        overflowY: el._overflowY || 'visible'
      }
    },
    scrollTo(opts) { this.scrollToCalls.push(opts) }
  }
  function scrollNode(className, overflowY, scrollHeight, clientHeight, jobs) {
    const node = {
      className,
      tagName: 'DIV',
      _overflowY: overflowY,
      _display: 'block',
      scrollHeight,
      clientHeight,
      scrollTop: 0,
      isConnected: true,
      parentElement: null,
      ownerDocument: { defaultView: view },
      events: [],
      getClientRects() { return [{}] },
      getAttribute() { return null },
      dispatchEvent(event) { this.events.push(event); return true },
      scrollTo(opts) { this.scrollTop = opts.top },
      querySelectorAll(selector) {
        return /job|card|a\[/.test(selector) ? jobs : []
      }
    }
    return node
  }
  const jobs = [{}, {}, {}]
  const outer = scrollNode('page-wrapper', 'auto', 3200, 900, [])
  const inner = scrollNode('job-list-container', 'auto', 2400, 700, jobs)
  const side = scrollNode('detail-sidebar', 'auto', 1900, 700, [])
  const doc = {
    body: { scrollHeight: 3200, clientHeight: 900, scrollTop: 0, dispatchEvent() {}, ownerDocument: { defaultView: view } },
    documentElement: { scrollHeight: 3200, clientHeight: 900, scrollTop: 0, dispatchEvent() {}, ownerDocument: { defaultView: view } },
    scrollingElement: null,
    defaultView: view,
    querySelectorAll(selector) {
      return /div|main|section|ul/.test(selector) ? [outer, inner, side] : []
    }
  }
  outer.ownerDocument = doc
  inner.ownerDocument = doc
  side.ownerDocument = doc
  assert.equal(Auto.findScrollableJobList(doc), inner)
  const scrolled = Auto.scrollPageToListEnd(doc)
  assert.equal(scrolled.scrolledList, true)
  assert.equal(inner.scrollTop, 2400)
  assert.equal(inner.events[0].type, 'scroll')
  assert.ok(view.scrollToCalls.length >= 1)
})

test('BOSS 与智联分段滚动会先逐屏推进内层岗位列表，到底后再滚动外层页面', async () => {
  const view = {
    innerHeight: 900,
    scrollY: 0,
    getComputedStyle(el) {
      return { display: 'block', visibility: 'visible', opacity: '1', overflowY: el._overflowY || 'visible' }
    },
    scrollBy(opts) { this.scrollY += Number(opts.top) || 0 }
  }
  function node(className, overflowY, scrollHeight, clientHeight, jobs) {
    return {
      className,
      tagName: 'DIV',
      _overflowY: overflowY,
      scrollHeight,
      clientHeight,
      scrollTop: 0,
      isConnected: true,
      ownerDocument: { defaultView: view },
      events: [],
      getClientRects() { return [{}] },
      dispatchEvent(event) { this.events.push(event); return true },
      querySelectorAll(selector) { return /job|card|a\[/.test(selector) ? jobs : [] }
    }
  }
  const inner = node('list-scroll', 'auto', 2200, 600, [{}, {}, {}])
  const side = node('detail-scroll', 'auto', 1800, 600, [])
  const root = { scrollHeight: 3200, clientHeight: 900, scrollTop: 0, dispatchEvent() { return true } }
  const body = { ...root, clientHeight: 900 }
  const doc = {
    body,
    documentElement: root,
    scrollingElement: root,
    defaultView: view,
    querySelectorAll(selector) { return /div|main|section|ul/.test(selector) ? [inner, side] : [] }
  }
  inner.ownerDocument = doc
  side.ownerDocument = doc

  assert.equal(Auto.getPlatformFlow({ key: 'boss' }).scroll, 'inner-list-then-page')
  assert.equal(Auto.getPlatformFlow({ key: 'zhaopin' }).scroll, 'inner-list-then-page')
  const first = await Auto.nudgeScrollTowardListEnd(doc, { key: 'zhaopin' })
  assert.equal(first.scrolledList, true)
  assert.equal(first.scrolledPage, false)
  assert.ok(inner.scrollTop > 0 && inner.scrollTop < 1600)
  assert.equal(view.scrollY, 0)

  for (let i = 0; i < 6; i++) await Auto.nudgeScrollTowardListEnd(doc, { key: 'boss' })
  assert.equal(inner.scrollTop, 1600)
  assert.ok(view.scrollY > 0)
  assert.ok(inner.events.some((event) => event.type === 'scroll'))
})

test('BOSS、智联与猎聘卡片无按钮时需要先激活岗位详情再查找投递按钮', () => {
  assert.equal(Auto.requiresDetailActivation({ key: 'boss' }), true)
  assert.equal(Auto.requiresDetailActivation({ key: 'zhaopin' }), true)
  assert.equal(Auto.requiresDetailActivation({ key: 'liepin' }), true)
  assert.equal(Auto.requiresDetailActivation({ key: '51job' }), false)
  assert.equal(Auto.requiresDetailActivation({ key: 'maimai' }), false)
})

test('五平台分别使用独立流程策略，修改一个平台的配置不会影响其他平台', () => {
  const boss = Auto.getPlatformFlow({ key: 'boss' })
  const zhaopin = Auto.getPlatformFlow({ key: 'zhaopin' })
  const liepin = Auto.getPlatformFlow({ key: 'liepin' })
  const job51 = Auto.getPlatformFlow({ key: '51job' })
  const maimai = Auto.getPlatformFlow({ key: 'maimai' })

  assert.equal(boss.inlineDetail, true)
  assert.equal(boss.activateDetail, true)
  assert.equal(boss.preventNavigation, true)
  assert.equal(boss.order, 'list')
  assert.equal(zhaopin.inlineDetail, true)
  assert.equal(zhaopin.order, 'list')
  assert.equal(zhaopin.postClickNoticeMs, 3200)
  assert.equal(liepin.inlineDetail, true)
  assert.equal(liepin.preventNavigation, true)
  assert.equal(liepin.scroll, 'inner-list-then-page')
  assert.equal(job51.inlineDetail, false)
  assert.equal(job51.pagination, 'numeric')
  assert.equal(maimai.activateDetail, false)

  zhaopin.inlineDetail = false
  zhaopin.postClickNoticeMs = 1
  assert.equal(Auto.getPlatformFlow('zhaopin').inlineDetail, true)
  assert.equal(Auto.getPlatformFlow('zhaopin').postClickNoticeMs, 3200)
  assert.equal(Auto.getPlatformFlow('liepin').inlineDetail, true)
})

test('BOSS、智联和猎聘按页面顺序下滑处理，直投详情队列平台保留分数顺序', () => {
  const input = [
    { job: { id: 'first', local: { score: 41 } } },
    { job: { id: 'second', local: { score: 88 } } }
  ]
  assert.deepEqual(Auto.orderCandidates(input, 'liepin').map((x) => x.job.id), ['first', 'second'])
  assert.deepEqual(Auto.orderCandidates(input, 'zhaopin').map((x) => x.job.id), ['first', 'second'])
  assert.deepEqual(Auto.orderCandidates(input, 'boss').map((x) => x.job.id), ['first', 'second'])
  assert.deepEqual(Auto.orderCandidates(input, '51job').map((x) => x.job.id), ['second', 'first'])
  assert.deepEqual(Auto.orderCandidates(input, 'maimai').map((x) => x.job.id), ['second', 'first'])
  assert.deepEqual(input.map((x) => x.job.id), ['first', 'second'])
})

test('AI、数据、用户任一出现即命中统一方向，经营只作辅助，实习仍被排除', () => {
  const settings = D.normalizeSettings(null)
  const track = settings.tracks.data
  const migrated = D.normalizeSettings({ tracks: { data: { mustKeywords: '数据运营,用户研究' } } })
  assert.ok(migrated.tracks.data.mustKeywords.split(',').includes('用户'))
  const migratedLegacy = D.normalizeSettings({
    tracks: { data: { mustKeywords: '数据专员,数据运营,经营分析,AI产品,用户研究' } }
  })
  const migratedTokens = migratedLegacy.tracks.data.mustKeywords.split(',')
  assert.ok(migratedTokens.includes('AI') && migratedTokens.includes('数据') && migratedTokens.includes('用户'))
  assert.ok(!migratedTokens.includes('经营分析') && !migratedTokens.includes('AI产品') && !migratedTokens.includes('用户研究'))

  const suitable = M.evaluate({
    title: '用户运营',
    company: '示例科技',
    salary: '10-15K',
    location: '南京·建邺区',
    tags: ['应届', '本科'],
    text: '负责用户增长、用户分层与运营策略。'
  }, track, D.DEFAULT_PROFILE)
  assert.equal(suitable.directionMatched, true)
  assert.ok(suitable.positives.some((x) => x.includes('方向命中：用户')))
  assert.ok(suitable.score >= 55, `score=${suitable.score}`)

  const aiRole = M.evaluate({
    title: '大模型应用运营',
    company: '示例科技',
    salary: '10-15K',
    location: '南京·建邺区',
    tags: ['应届', '本科'],
    text: '负责大模型应用落地与效果评估。'
  }, track, D.DEFAULT_PROFILE)
  assert.equal(aiRole.directionMatched, true)
  assert.ok(aiRole.positives.some((x) => x.includes('方向命中：大模型')))
  assert.ok(aiRole.score >= 55, `score=${aiRole.score}`)

  const auxiliary = M.evaluate({
    title: '经营分析专员',
    company: '示例科技',
    salary: '10-15K',
    location: '南京·建邺区',
    tags: ['应届', '本科'],
    text: '负责经营分析、商业分析和业务复盘。'
  }, track, D.DEFAULT_PROFILE)
  assert.equal(auxiliary.directionMatched, false)
  assert.ok(auxiliary.positives.some((x) => x.includes('能力相关：') && x.includes('经营')))
  assert.ok(auxiliary.warnings.some((x) => x.includes('未命中当前方向关键词')))

  const intern = M.evaluate({
    title: '用户运营实习生',
    company: '示例科技',
    salary: '150-200元/天',
    location: '南京·建邺区',
    tags: ['实习', '本科'],
    text: '协助用户运营。'
  }, track, D.DEFAULT_PROFILE)
  assert.ok(intern.warnings.some((x) => x.includes('命中排除词：实习')))
  assert.ok(intern.score < 55, `score=${intern.score}`)
})

test('右侧详情必须同时核对岗位名和公司，避免同名岗位串读', () => {
  const job = { title: '数据分析师', company: '星河科技有限公司' }
  assert.equal(Auto.detailMatchesJob({ title: '数据分析师', company: '星河科技' }, job), true)
  assert.equal(Auto.detailMatchesJob({ title: '数据分析师', company: '远山信息有限公司' }, job), false)
  assert.equal(Auto.detailMatchesJob({ title: '数据分析师', company: '' }, job), true)
  assert.equal(Auto.detailMatchesJob({ title: '游戏剧情策划', company: '星河科技' }, job), false)
})

test('猎聘“继续聊”会识别为已沟通，而不是再次投递', () => {
  const doc = fakeNode('document', '')
  const main = fakeNode('section', '', doc)
  fakeNode('h1', '数据分析师', main)
  const actions = fakeNode('div', '', main)
  fakeNode('button', '继续聊', actions)
  const found = Auto.findApplyControl(doc, { key: 'liepin' }, '数据分析师')
  assert.equal(found && found.text, '继续聊')
  assert.equal(found && found.alreadyContacted, true)
})

test('猎聘左右标题有编号差异时，可不依赖标题直接识别当前详情可见动作按钮', () => {
  const doc = fakeNode('document', '')
  const pane = fakeNode('section', '', doc)
  fakeNode('h2', 'AI管培生-Agent Builder', pane)
  const action = fakeNode('button', '聊一聊', pane)
  const found = Auto.findApplyControl(doc, { key: 'liepin' }, '')
  assert.equal(found && found.element, action)
  assert.equal(found && found.text, '聊一聊')
  assert.equal(found && found.alreadyContacted, false)
})

test('BOSS 右侧详情不依赖旧类名，只识别立即沟通，不点投递简历', () => {
  const withChat = fakeNode('document', '')
  const pane = fakeNode('section', '', withChat)
  fakeNode('h1', '丁香园社区运营', pane)
  fakeNode('a', '投递简历', pane)
  const chat = fakeNode('a', '立即沟通', pane)
  const foundChat = Auto.findApplyControl(withChat, { key: 'boss' }, '')
  assert.equal(foundChat && foundChat.element, chat)
  assert.equal(foundChat && foundChat.text, '立即沟通')

  const sendOnly = fakeNode('document', '')
  const pane2 = fakeNode('section', '', sendOnly)
  fakeNode('h1', '丁香园社区运营', pane2)
  fakeNode('a', '投递简历', pane2)
  const foundSend = Auto.findApplyControl(sendOnly, { key: 'boss' }, '')
  assert.equal(foundSend, null)
})

test('猎聘安全激活详情时点击卡片容器而不是标题链接', () => {
  let cardClicks = 0
  let linkClicks = 0
  const anchor = {
    tagName: 'A',
    getAttribute() { return null },
    removeAttribute() {},
    dispatchEvent() { return true },
    click() { linkClicks++ },
    ownerDocument: { defaultView: {} }
  }
  const card = {
    className: 'job-list-item',
    matches() { return false },
    querySelector() { return anchor },
    dispatchEvent() { return true },
    click() { cardClicks++ },
    ownerDocument: { defaultView: {} }
  }
  assert.equal(Auto.activateBossCard(card, true), true)
  assert.equal(cardClicks, 1)
  assert.equal(linkClicks, 0)
})

test('猎聘点外层虚拟卡片时应优先点击内层真实岗位容器', () => {
  let outerClicks = 0
  let innerClicks = 0
  let linkClicks = 0
  const link = {
    tagName: 'A',
    getAttribute() { return null },
    removeAttribute() {},
    click() { linkClicks++ },
    dispatchEvent() { return true }
  }
  const inner = {
    tagName: 'DIV',
    className: 'job-card-pc-container',
    click() { innerClicks++ },
    dispatchEvent() { return true }
  }
  const card = {
    tagName: 'DIV',
    className: 'job-list-item',
    matches() { return false },
    querySelector(selector) {
      if (/job-card-pc-container/.test(selector)) return inner
      return link
    },
    click() { outerClicks++ },
    dispatchEvent() { return true },
    ownerDocument: { defaultView: {} }
  }
  assert.equal(Auto.activateBossCard(card, true), true)
  assert.equal(innerClicks, 1)
  assert.equal(outerClicks, 0)
  assert.equal(linkClicks, 0)
})

test('猎聘右侧出现无成功字样的提醒浮层时会点击叉号关闭', () => {
  let clicked = false
  const close = {
    tagName: 'I',
    className: 'icon-close',
    innerText: '×',
    textContent: '×',
    isConnected: true,
    parentElement: null,
    getClientRects() { return [{}] },
    getAttribute() { return null },
    click() { clicked = true },
    ownerDocument: { defaultView: { getComputedStyle() { return { display: 'block', visibility: 'visible', opacity: '1' } } } }
  }
  const popup = {
    className: 'im-reminder-popup',
    innerText: '请及时查看对方消息提醒',
    textContent: '请及时查看对方消息提醒',
    isConnected: true,
    getClientRects() { return [{}] },
    getAttribute() { return null },
    querySelectorAll() { return [close] },
    querySelector() { return null },
    ownerDocument: close.ownerDocument
  }
  close.parentElement = popup
  const doc = {
    body: { innerText: '请及时查看对方消息提醒 ×', textContent: '请及时查看对方消息提醒 ×' },
    querySelectorAll() { return [popup] }
  }
  assert.equal(Auto.dismissTransientOverlay(doc), true)
  assert.equal(clicked, true)
})

test('岗位标题未命中但 JD 出现任一 AI/数据/用户方向词即算命中', () => {
  const dataTrack = D.normalizeSettings(null).tracks.data
  const matched = M.evaluate({
    title: '跨境电商运营实习生',
    company: '示例电商',
    salary: '10-15K',
    location: '南京',
    tags: ['实习', '本科'],
    text: '负责运营数据监测、活动营销数据分析、数据统计和优化报告，熟练使用 Excel。'
  }, dataTrack, D.DEFAULT_PROFILE)
  assert.equal(matched.directionMatched, true)
  assert.equal(matched.directionPotential, true)
  assert.ok(matched.positives.some((x) => x.includes('方向命中')))
  assert.ok(!matched.warnings.includes('岗位名未命中当前方向关键词'))
  assert.ok(!matched.warnings.some((x) => x.includes('未命中当前方向关键词')))
})

test('详情正文出现“数据”方向词即命中，不再要求两个完整组合词', () => {
  const dataTrack = D.normalizeSettings(null).tracks.data
  const matched = M.evaluate({
    title: '游戏剧情策划',
    company: '游戏公司',
    salary: '10-15K',
    location: '南京',
    tags: ['应届', '本科'],
    text: '负责世界观和剧情设计，偶尔配合数据分析。'
  }, dataTrack, D.DEFAULT_PROFILE)
  assert.equal(matched.directionMatched, true)
  assert.equal(matched.directionPotential, true)
  assert.ok(matched.positives.some((x) => x.includes('方向命中（详情）：数据')))
  assert.ok(!matched.warnings.some((x) => x.includes('未命中当前方向关键词')))
})
