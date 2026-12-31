'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const R = require('../src/resume_fit.js')

test('简历摘要为空时只标记待填证据，不虚构技能也不拦截自动投递', () => {
  const fit = R.evaluate({ title: '数据分析师', text: '要求 SQL、Python 和 Power BI。' }, '', {})
  assert.equal(fit.available, false)
  assert.equal(fit.level, 'unknown')
  assert.equal(fit.score, null)
  assert.equal(R.gateReason(fit, { resumeFitEnabled: true, resumeMinScore: 55 }), '')
})

test('简历证据覆盖主要工具时适配较强，缺口较多时会被适配分闸门跳过', () => {
  const job = {
    title: '业务分析专员',
    text: '要求 SQL、Python、Power BI、数据报表和用户研究；负责销售报表与数据分析。'
  }
  const strong = R.evaluate(job, '熟悉 SQL、Python、Power BI，做过数据分析、销售报表、数据清洗和用户研究。', { resumeYears: 1 })
  assert.equal(strong.available, true)
  assert.equal(strong.level, 'strong')
  assert.ok(strong.score >= 80)
  assert.deepEqual(strong.missing, [])
  assert.equal(R.gateReason(strong, { resumeFitEnabled: true, resumeMinScore: 55 }), '')

  const thin = R.evaluate(job, '会使用 Excel，做过数据报表。', { resumeYears: 0 })
  assert.ok(thin.missing.includes('SQL'))
  assert.ok(thin.score < 55)
  assert.match(R.gateReason(thin, { resumeFitEnabled: true, resumeMinScore: 55 }), /^resume_score:/)
  assert.equal(R.gateReason(thin, { resumeFitEnabled: false, resumeMinScore: 55 }), '')
})

test('英语证书未填写时只提示确认，明确填写四级后才判断是否满足', () => {
  const english = R.evaluate({
    title: '亚马逊运营',
    text: '本科，英语四级，负责亚马逊运营、广告投放和库存分析。'
  }, '本科，做过数据分析和数据报表。', { resumeYears: 0 })
  assert.equal(english.blockers.some((line) => line.includes('英语')), false)
  assert.ok(english.unconfirmed.some((line) => line.includes('英语')))
  assert.equal(english.decision, 'confirm')
  assert.match(R.gateReason(english, { resumeFitEnabled: true, resumeMinScore: 0 }), /^resume_confirm:/)
  assert.ok(english.missing.includes('亚马逊运营'))

  const matched = R.evaluate({
    title: '数据分析师',
    text: '【任职要求】本科，英语四级；负责数据分析和数据报表。'
  }, '本科，英语四级，做过数据分析和数据报表。', { resumeDegree: '本科', resumeEnglishLevel: 'CET4', resumeYears: 0 })
  assert.equal(matched.blockers.some((line) => line.includes('英语')), false)
  assert.equal(matched.unconfirmed.some((line) => line.includes('英语')), false)

  const degree = R.evaluate({
    title: '用户研究员',
    text: '硕士学历，负责用户访谈、问卷和用户研究。'
  }, '本科，做过用户访谈、问卷和用户研究项目。', { resumeYears: 0 })
  assert.equal(degree.level, 'blocked')
  assert.ok(degree.blockers.some((line) => line.includes('学历')))
})

test('较高年限要求形成硬缺口，1-3 年只提示风险', () => {
  const senior = R.evaluate({
    title: '数据运营',
    text: '要求 3-5 年经验，负责数据分析和经营分析。'
  }, '应届，做过数据分析和经营分析项目。', { resumeYears: 0 })
  assert.equal(senior.level, 'blocked')
  assert.ok(senior.blockers.some((line) => line.includes('3 年')))

  const junior = R.evaluate({
    title: '数据运营',
    text: '要求 1-3 年经验，负责数据分析和经营分析。'
  }, '应届，做过数据分析和经营分析项目。', { resumeYears: 0 })
  assert.equal(junior.level, 'good')
  assert.ok(junior.risks.some((line) => line.includes('1 年')))
  assert.equal(junior.blockers.length, 0)
})

test('亚马逊店铺运营不能只凭“数据分析”当作完整资格匹配', () => {
  const job = {
    title: '亚马逊运营-可培养',
    tags: ['数据分析能力'],
    text: '本科，英语四级；负责亚马逊运营、广告投放、库存分析和销售报表。'
  }
  const fit = R.evaluate(job, '做过 Python 文本分析、用户研究和数据可视化项目。', { resumeYears: 0 })
  assert.equal(R.isRecommended(fit), false)
  assert.ok(['confirm', 'skip'].includes(fit.decision))
  assert.equal(fit.blockers.length, 0)
  assert.ok(fit.missing.includes('亚马逊运营'))
  assert.ok(fit.missing.includes('广告投放'))
  assert.ok(fit.missing.includes('库存分析'))
})

test('岗位职责中的工具词不算候选人缺口，沟通学习等宽泛素质不扣分', () => {
  const job = {
    title: '运营专员',
    text: [
      '【岗位职责】',
      '负责数据分析、SQL 报表、用户访谈和亚马逊运营。',
      '【任职要求】',
      '沟通能力强，学习能力好，有责任心，能承受工作压力。'
    ].join('\n')
  }
  const fit = R.evaluate(job, '本科，做过内容项目。', { resumeDegree: '本科', resumeYears: 0 })
  assert.equal(fit.blockers.length, 0)
  assert.equal(fit.missing.includes('SQL'), false)
  assert.equal(fit.missing.includes('亚马逊运营'), false)
  assert.ok(fit.softIgnored.some((line) => line.includes('沟通能力强')))
  assert.equal(fit.score, null)
  assert.equal(R.gateReason(fit, { resumeFitEnabled: true, resumeMinScore: 55 }), '')
})

test('专业、英语和工具写明“优先”时只记加分项，写明“仅限/必须”时才硬跳过', () => {
  const evidence = '硕士，历史学专业，做过数据报表和用户研究。'
  const options = { resumeDegree: '硕士', resumeMajors: '历史学', resumeYears: 0 }
  const preferred = R.evaluate({
    title: '运营分析',
    text: '【任职要求】本科及以上；计算机、统计学相关专业优先；英语四级优先；熟悉 SQL 优先。'
  }, evidence, options)
  assert.equal(preferred.blockers.length, 0)
  assert.ok(preferred.preferredMissing.includes('计算机类') || preferred.preferredMissing.includes('数学统计类'))
  assert.ok(preferred.preferredMissing.includes('英语四级'))
  assert.ok(preferred.preferredMissing.includes('SQL'))
  assert.equal(R.gateReason(preferred, { resumeFitEnabled: true, resumeMinScore: 55 }), '')

  const strict = R.evaluate({
    title: '运营分析',
    text: '【任职要求】仅限计算机、统计学相关专业；必须通过英语四级；必须熟练掌握 SQL。'
  }, evidence, Object.assign({ resumeEnglishLevel: 'CET6' }, options))
  assert.equal(strict.level, 'blocked')
  assert.ok(strict.blockers.some((line) => line.includes('计算机') || line.includes('统计')))
  assert.equal(strict.unconfirmed.some((line) => line.includes('SQL')), true)
  assert.match(R.gateReason(strict, { resumeFitEnabled: true, resumeMinScore: 0 }), /^resume_blocker:/)
})

test('只有填写专业后才能判断专业限制，未填写时只提示人工核对', () => {
  const job = { title: '数据专员', text: '【任职要求】仅限统计学专业，本科及以上。' }
  const evidence = '本科，做过数据分析和用户研究。'
  const unknown = R.evaluate(job, evidence, { resumeDegree: '本科', resumeYears: 0 })
  assert.equal(unknown.blockers.length, 0)
  assert.ok(unknown.risks.some((line) => line.includes('专业')))

  const mismatch = R.evaluate(job, evidence, { resumeDegree: '本科', resumeMajors: '历史学', resumeYears: 0 })
  assert.equal(mismatch.level, 'blocked')
  assert.ok(mismatch.blockers.some((line) => line.includes('数学统计类')))

  const matched = R.evaluate(job, evidence, { resumeDegree: '本科', resumeMajors: '应用统计学', resumeYears: 0 })
  assert.equal(matched.blockers.some((line) => line.includes('专业')), false)
})

test('统招全日制按填写形式判断，优先项与硬门槛不会混淆', () => {
  const evidence = '硕士，做过用户研究和数据分析。'
  const preferred = R.evaluate({
    title: '用户研究员',
    text: '【加分项】统招全日制硕士优先；有 3 年以上经验优先。'
  }, evidence, { resumeDegree: '硕士', resumeEducationType: '非全日制', resumeYears: 0 })
  assert.equal(preferred.blockers.length, 0)
  assert.ok(preferred.preferredMissing.includes('统招全日制'))
  assert.ok(preferred.risks.some((line) => line.includes('3 年')))

  const strict = R.evaluate({
    title: '用户研究员',
    text: '【任职要求】统招全日制硕士，3 年以上相关经验。'
  }, evidence, { resumeDegree: '硕士', resumeEducationType: '非全日制', resumeYears: 0 })
  assert.equal(strict.level, 'blocked')
  assert.ok(strict.blockers.some((line) => line.includes('统招全日制')))
  assert.ok(strict.blockers.some((line) => line.includes('3 年')))
})

test('数据分析按概念证据识别，不要求简历逐字出现“数据分析”', () => {
  const job = {
    title: '运营分析专员',
    text: '【任职要求】本科及以上；具备较强的数据分析能力；能够从数据中发现问题并形成结论。'
  }
  const evidence = '完成 5,405 条评论的相似度去重、停用词过滤与格式清洗；使用 LDA 主题建模、SnowNLP 情感分析和 Seaborn 可视化，并沉淀指标定义与分析流程。'
  const fit = R.evaluate(job, evidence, { resumeDegree: '硕士', resumeYears: 0 })
  assert.ok(fit.matched.includes('数据分析'))
  assert.equal(fit.missing.includes('数据分析'), false)
  assert.equal(fit.blockers.length, 0)
  assert.ok(['good', 'strong'].includes(fit.level))
})

test('评测、用户研究和统计能力可由项目方法证据覆盖', () => {
  const evaluation = R.evaluate({
    title: 'AI 应用评测',
    text: '【任职要求】负责模型评测与效果评估。'
  }, '设计 Rubric、加权评分、阈值门控、正反例、边界测试和回归测试。', { resumeDegree: '硕士' })
  assert.ok(evaluation.matched.includes('模型评测'))
  assert.equal(evaluation.blockers.length, 0)

  const research = R.evaluate({
    title: '用户研究员',
    text: '【任职要求】负责用户研究与需求洞察。'
  }, '接受社会调查研究训练，完成用户分析、访谈、问卷、主题建模与需求框架。', { resumeDegree: '硕士' })
  assert.ok(research.matched.includes('用户研究'))
  assert.equal(research.missing.includes('用户研究'), false)

  const statistics = R.evaluate({
    title: '数据分析师',
    text: '【任职要求】具备统计分析能力，熟悉 SPSS。'
  }, '使用 SPSS 绘制统计表，并用 Python、NumPy、LDA 和 SnowNLP 完成统计分析。', { resumeDegree: '硕士' })
  assert.ok(statistics.matched.includes('统计分析'))
  assert.ok(statistics.matched.includes('SPSS'))
})

test('AI 应用人才招募属于可以尝试的开放岗位，不因职责宽泛被自动拦截', () => {
  const job = {
    title: 'AI应用人才招募(外企双休)',
    text: [
      '【关于机会】目前为开放式人才接触阶段，具体合作方向将结合你的能力、兴趣与业务需求进一步沟通。',
      '【希望你是】AI Native，重视项目、Demo、GitHub、AI成果作品集和自动化工作流。',
      '【招聘要求】本轮招聘面向26届毕业生、27届或28届实习生；岗位需要线下面试。'
    ].join('\n')
  }
  const fit = R.evaluate(job, '硕士，做过AI工作流、提示词、自动化项目和用户研究。', {
    resumeDegree: '硕士',
    resumeYears: 0
  })
  assert.equal(fit.role.key, 'open_ai_application')
  assert.equal(fit.role.autoAllowed, true)
  assert.equal(fit.decision, 'try')
  assert.equal(fit.blockers.length, 0)
  assert.equal(R.gateReason(fit, { resumeFitEnabled: true, resumeMinScore: 55 }), '')
})

test('明确算法和研发岗位自动跳过，不把 AI 应用岗位一并排除', () => {
  const algorithm = R.evaluate({
    title: 'AI研发岗—机器学习方向',
    text: '【岗位职责】负责算法设计、模型训练和深度学习框架开发；【任职要求】计算机专业。'
  }, '硕士，做过AI工作流、数据分析和用户研究。', {
    resumeDegree: '硕士',
    resumeMajors: '文物与博物馆学',
    resumeYears: 0
  })
  assert.equal(algorithm.role.key, 'algorithm_rd')
  assert.equal(algorithm.role.autoAllowed, false)
  assert.equal(algorithm.decision, 'skip')
  assert.match(R.gateReason(algorithm, { resumeFitEnabled: true, resumeMinScore: 0 }), /^resume_role:/)

  const application = R.evaluate({
    title: 'AI应用运营',
    text: '负责AI应用场景、工作流、提示词和用户反馈整理。'
  }, '硕士，做过AI工作流、提示词、用户研究和用户反馈分析。', { resumeDegree: '硕士' })
  assert.notEqual(application.role.key, 'algorithm_rd')
  assert.equal(application.role.autoAllowed, true)

  const product = R.evaluate({
    title: '机器学习产品经理',
    text: '负责需求分析、产品设计和AI应用落地，不承担模型训练或算法开发。'
  }, '硕士，做过产品需求分析、AI工作流和用户研究。', { resumeDegree: '硕士' })
  assert.notEqual(product.role.key, 'algorithm_rd')
  assert.equal(product.role.autoAllowed, true)
})

test('逗号和顿号不会切断“优先”语义，三年以上经验优先不形成硬门槛', () => {
  const fit = R.evaluate({
    title: 'AI 产品用户体验评测',
    text: '职位描述 1、执行医学AI产品的用户体验评测。能力要求描述 学历：本科及以上学历；统计学/数学/计算机背景优先（非医学专业）；经验：有3年以上用户体验评测经验、用户运营或数据分析相关经验优先；能力：有过人工评测、用户调研经验。'
  }, '硕士，做过数据分析、文本分析、用户研究和人工评测。', {
    resumeDegree: '硕士',
    resumeYears: 0
  })
  assert.equal(fit.blockers.some((line) => line.includes('3 年')), false)
  assert.ok(fit.risks.some((line) => line.includes('3 年')))
  assert.notEqual(fit.decision, 'skip')
})

test('满足以下任意一项即可按任选路径处理，不把单条年限直接判成硬拒绝', () => {
  const fit = R.evaluate({
    title: '多模态评测策略 POC',
    text: [
      '【任职要求】教育背景统招本科及以上学历优先，专业不限。',
      '经验要求（满足以下任意一项即可）：',
      '（1）有机审或预标、规则引擎运营经验；',
      '（2）拥有2年以上多模态数据处理、AIGC质检或评测经验；',
      '（3）拥有1年以上AIGC内容专项评测经验；',
      '（4）有电商商品体系或搜索相关性项目经验。'
    ].join('\n')
  }, '硕士，全日制，设计Rubric、正反例、边界测试、回归测试和评估标准。', {
    resumeDegree: '硕士',
    resumeEducationType: '统招全日制',
    resumeYears: 0
  })
  assert.equal(fit.blockers.length, 0)
  assert.equal(fit.decision, 'confirm')
  assert.ok(fit.risks.some((line) => line.includes('任意一项')))
  assert.match(R.gateReason(fit, { resumeFitEnabled: true, resumeMinScore: 0 }), /^resume_confirm:/)
})

test('任职要求中的明确专业范围是硬门槛，专业优先仍只是偏好', () => {
  const strict = R.evaluate({
    title: '业务/数据分析管培生',
    text: '【任职要求】全日制本科学历，统计学、计量经济学、数学计算机专业，研究生以上优先考虑；掌握SQL或Python。'
  }, '硕士，全日制，做过数据分析、SQL和数据可视化。', {
    resumeDegree: '硕士',
    resumeEducationType: '统招全日制',
    resumeMajors: '文物与博物馆学',
    resumeYears: 0
  })
  assert.equal(strict.decision, 'skip')
  assert.ok(strict.blockers.some((line) => line.includes('专业')))
  assert.match(R.gateReason(strict, { resumeFitEnabled: true, resumeMinScore: 0 }), /^resume_blocker:/)

  const preferred = R.evaluate({
    title: '数据分析师',
    text: '【任职要求】统计学、数学或计算机专业优先；负责数据分析和用户反馈整理。'
  }, '硕士，历史学专业，做过数据分析和用户反馈整理。', {
    resumeDegree: '硕士',
    resumeMajors: '历史学',
    resumeYears: 0
  })
  assert.equal(preferred.blockers.some((line) => line.includes('专业')), false)
  assert.ok(preferred.preferredMissing.some((line) => line.includes('数学统计类') || line.includes('计算机类')))
})

test('英语四级满足四级门槛，与明确六级冲突，核心工作语言则提示确认', () => {
  const cet6 = R.evaluate({
    title: '定价分析',
    text: '【任职要求】本科及以上；英语读写熟练，口语日常沟通，英语六级。'
  }, '硕士，全日制，英语四级，做过数据分析和报表。', {
    resumeDegree: '硕士',
    resumeEnglishLevel: 'CET4',
    resumeYears: 3
  })
  assert.equal(cet6.decision, 'skip')
  assert.ok(cet6.blockers.some((line) => line.includes('英语六级')))

  const working = R.evaluate({
    title: '内容质量与评估专家',
    text: '【职位要求】本科及以上；英语可作为核心工作语言，听说读写精通；负责评测集、规则和误判归因。'
  }, '硕士，英语四级，设计Rubric、正反例、边界测试、回归测试和指标归因。', {
    resumeDegree: '硕士',
    resumeEnglishLevel: 'CET4',
    resumeYears: 0
  })
  assert.equal(working.blockers.some((line) => line.includes('英语')), false)
  assert.ok(working.unconfirmed.some((line) => line.includes('英语')))
  assert.equal(working.decision, 'confirm')
})

test('评测集、误判归因、用户反馈和规则运营按概念证据覆盖', () => {
  const fit = R.evaluate({
    title: '内容质量与评估专家',
    text: [
      '【岗位职责】构建内容安全评测集和Ground Truth；分析误判模式；将政策拆成SOP；追踪指标并归因。',
      '【职位要求】熟悉质量保证、AI数据评测或策略运营者优先；有规则拆解、SOP、配置参数校验经验者优先；有用户反馈分析经验。'
    ].join('\n')
  }, '完成用户反馈分类、主题建模、情感分析、需求归纳；设计Rubric、加权评分、阈值门控、正反例、边界测试、回归测试和数据指标归因。', {
    resumeDegree: '硕士',
    resumeYears: 0
  })
  assert.ok(fit.matched.includes('用户反馈洞察'))
  assert.ok(fit.matched.includes('评测集与质量'))
  assert.ok(fit.matched.includes('规则与流程运营'))
})

test('推荐筛选只保留推荐投递和可以尝试，待确认与硬跳过不会进入待投队列', () => {
  const apply = R.evaluate({ title: 'AI应用人才招募', text: '开放式人才接触，重视AI项目和工作流。' }, '做过AI项目和工作流。')
  const confirm = R.evaluate({ title: '内容质量评估', text: '【任职要求】英语可作为核心工作语言，听说读写精通。' }, '英语四级，做过模型评测。', { resumeEnglishLevel: 'CET4' })
  const skip = R.evaluate({ title: '算法工程师', text: '负责模型训练和算法研发。' }, '做过数据分析和用户研究。')
  assert.equal(R.isRecommended(apply), true)
  assert.equal(R.isRecommended(confirm), false)
  assert.equal(R.isRecommended(skip), false)
})

test('正文明确为远程按量、每周最低工时的项目制岗位不会进入自动投递', () => {
  const fit = R.evaluate({
    title: 'AI垂直行业研究员',
    text: '【工作形式】远程线上，每周至少3小时，按量付费；负责专家数据集内容整理与审核。'
  }, '硕士，做过内容分析、主题建模、数据清洗和规则审核。', {
    resumeDegree: '硕士',
    resumeEnglishLevel: 'CET4',
    resumeYears: 0
  })
  assert.equal(fit.jobForm.key, 'part_time')
  assert.equal(fit.jobForm.autoAllowed, false)
  assert.equal(fit.decision, 'skip')
  assert.match(R.gateReason(fit, { resumeFitEnabled: true, resumeMinScore: 0 }), /^resume_form:/)

  const normal = R.evaluate({
    title: 'AI应用运营',
    text: '岗位为标准全职，不接受兼职；负责AI应用工作流和用户反馈整理。'
  }, '硕士，做过AI工作流和用户反馈整理。', { resumeDegree: '硕士', resumeYears: 0 })
  assert.equal(normal.jobForm.key, 'standard')
  assert.equal(normal.jobForm.autoAllowed, true)
})

test('岗位偏好可以按用户选择允许算法研发、开放 AI 岗位和项目制岗位', () => {
  const evidence = '计算机硕士，做过机器学习、模型训练和算法研发。'
  const algorithm = R.evaluate({
    title: '机器学习算法工程师',
    text: '负责模型训练、评估和算法研发。'
  }, evidence, {
    resumeDegree: '硕士',
    resumeMajors: '计算机科学与技术',
    resumeEnglishLevel: 'CET6',
    resumeYears: 2,
    skipAlgorithmRd: false
  })
  assert.equal(algorithm.role.key, 'algorithm_rd')
  assert.equal(algorithm.role.autoAllowed, true)
  assert.notEqual(algorithm.decision, 'skip')

  const nonBossAlgorithm = R.evaluate({
    title: '机器学习算法工程师',
    text: '负责模型训练、评估和算法研发。'
  }, evidence, {
    resumeDegree: '硕士',
    resumeMajors: '计算机科学与技术',
    resumeYears: 2,
    enableRolePolicy: false,
    skipAlgorithmRd: true
  })
  assert.equal(nonBossAlgorithm.role.autoAllowed, true)
  assert.notEqual(nonBossAlgorithm.decision, 'skip')

  const openAi = R.evaluate({
    title: 'AI应用人才招募',
    text: '开放式人才接触，重视AI项目和工作流。'
  }, '硕士，做过AI项目和工作流。', { resumeDegree: '硕士', allowOpenAiRoles: false })
  assert.equal(openAi.role.autoAllowed, false)
  assert.equal(openAi.decision, 'skip')

  const project = R.evaluate({
    title: 'AI垂直行业研究员',
    text: '远程线上，每周至少3小时，按量付费；负责专家数据集整理。'
  }, '硕士，做过内容分析和数据整理。', {
    resumeDegree: '硕士',
    resumeYears: 0,
    allowProjectBased: true
  })
  assert.equal(project.jobForm.autoAllowed, true)
  assert.notEqual(project.decision, 'skip')
})

test('关闭严格专业门槛后，专业范围只作为偏好而不是硬跳过', () => {
  const relaxed = R.evaluate({
    title: '业务/数据分析管培生',
    text: '【任职要求】全日制本科学历，统计学、数学或计算机专业，研究生以上优先；掌握SQL。'
  }, '硕士，全日制，历史学专业，做过数据分析和SQL项目。', {
    resumeDegree: '硕士',
    resumeEducationType: '统招全日制',
    resumeMajors: '历史学',
    resumeEnglishLevel: 'CET4',
    resumeYears: 0,
    strictMajorGate: false
  })
  assert.equal(relaxed.blockers.some((line) => line.includes('专业')), false)
  assert.ok(relaxed.preferredMissing.some((line) => line.includes('数学统计类') || line.includes('计算机类')))
})
