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
