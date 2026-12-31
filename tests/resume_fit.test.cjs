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

test('明确英语证书要求和硕士学历不符属于硬性缺口', () => {
  const english = R.evaluate({
    title: '亚马逊运营',
    text: '本科，英语四级，负责亚马逊运营、广告投放和库存分析。'
  }, '本科，做过数据分析和数据报表。', { resumeYears: 0 })
  assert.equal(english.level, 'blocked')
  assert.ok(english.blockers.some((line) => line.includes('英语')))
  assert.ok(english.missing.includes('亚马逊运营'))
  assert.match(R.gateReason(english, { resumeFitEnabled: true, resumeMinScore: 0 }), /^resume_blocker:/)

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
  assert.equal(fit.level, 'blocked')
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
  assert.ok(preferred.preferredMissing.includes('英语能力'))
  assert.ok(preferred.preferredMissing.includes('SQL'))
  assert.equal(R.gateReason(preferred, { resumeFitEnabled: true, resumeMinScore: 55 }), '')

  const strict = R.evaluate({
    title: '运营分析',
    text: '【任职要求】仅限计算机、统计学相关专业；必须通过英语四级；必须熟练掌握 SQL。'
  }, evidence, options)
  assert.equal(strict.level, 'blocked')
  assert.ok(strict.blockers.some((line) => line.includes('计算机') || line.includes('统计')))
  assert.ok(strict.blockers.some((line) => line.includes('英语')))
  assert.ok(strict.blockers.some((line) => line.includes('SQL')))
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
