'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const P = require('../src/progress.js')

function clicked(id, platform, title, company, ts) {
  return {
    id,
    processed: {
      [id]: { platform, title, company, status: 'clicked_confirmed', ts: ts || 1 }
    }
  }
}

test('进展词只识别明确状态，不把未读、普通职位词或空白当成进展', () => {
  assert.equal(P.statusFromText('简历已查看').status, 'resume_viewed')
  assert.equal(P.statusFromText('对方已读').status, 'message_read')
  assert.equal(P.statusFromText('已投递简历').status, 'resume_sent')
  assert.equal(P.statusFromText('邀请参加面试').status, 'interview')
  assert.equal(P.statusFromText('暂不合适').status, 'rejected')
  assert.equal(P.statusFromText('HR已回复').status, 'replied')
  assert.equal(P.statusFromText('不太合适哦').status, 'rejected')
  assert.equal(P.statusFromText('工作背景不完全相符').status, 'rejected')
  assert.equal(P.statusFromText('已发送附件简历').status, 'resume_sent')
  assert.equal(P.statusFromText('您的附件简历 示例候选人-简历.pdf 已发送给Boss').status, 'resume_sent')
  assert.equal(P.statusFromText('[送达]').status, 'message_delivered')
  assert.equal(P.statusFromText('[已读]').status, 'message_read')
  assert.equal(P.statusFromText('不感兴趣'), null)
  assert.equal(P.statusFromText('感兴趣').status, 'interested')
  assert.equal(P.statusFromText('未读'), null)
  assert.equal(P.statusFromText('立即沟通'), null)
  assert.equal(P.statusFromText(''), null)
})

test('同名岗位必须结合公司匹配，只有标题且存在多个候选时保持歧义', () => {
  const records = {
    ...clicked('a', 'boss', '数据分析师', '甲公司', 1).processed,
    ...clicked('b', 'boss', '数据分析师', '乙公司', 2).processed
  }
  const exact = P.matchRecord('数据分析师 乙公司 简历已查看', records, 'boss')
  assert.equal(exact.ok, true)
  assert.equal(exact.id, 'b')
  assert.equal(exact.via, 'title+company')

  const ambiguous = P.matchRecord('数据分析师 简历已查看', records, 'boss')
  assert.equal(ambiguous.ok, false)
  assert.equal(ambiguous.reason, 'ambiguous')

  const otherPlatform = P.matchRecord('数据分析师 乙公司', records, 'zhaopin')
  assert.equal(otherPlatform.ok, false)
})

test('只有唯一公司候选时可以按公司匹配，其他平台或未点击记录不参与', () => {
  const processed = {
    ...clicked('a', 'zhaopin', '用户研究员', '丙科技有限公司').processed,
    claimed: { platform: 'zhaopin', title: '数据运营', company: '丁科技有限公司', status: 'claimed', ts: 3 }
  }
  const match = P.matchRecord('丙科技有限公司 已投递', processed, 'zhaopin')
  assert.equal(match.ok, true)
  assert.equal(match.id, 'a')
  assert.equal(match.via, 'company')
  assert.equal(P.matchRecord('丁科技有限公司 已投递', processed, 'zhaopin').ok, false)
})

test('BOSS 会话只显示公司简称时可用去后缀和地区前缀的唯一候选匹配', () => {
  const processed = {
    ...clicked('boss-short', 'boss', '数据分析师', '星海网络科技有限公司').processed
  }
  const match = P.matchRecord('林女士 星海网络 HRTA [已读] 您好，我有信心能够胜任这个职位', processed, 'boss')
  assert.equal(match.ok, true)
  assert.equal(match.id, 'boss-short')
  assert.equal(match.via, 'company')

  const multiple = {
    ...processed,
    ...clicked('boss-short-2', 'boss', '用户运营', '星海网络科技有限公司').processed
  }
  const ambiguous = P.matchRecord('林女士 星海网络 HRTA [已读] 您好', multiple, 'boss')
  assert.equal(ambiguous.ok, false)
  assert.equal(ambiguous.reason, 'ambiguous')
})

test('真实消息列表可解析为会话身份，BOSS 没有岗位名时也能独立留痕', () => {
  const bossText = ['16:29', '林女士', '星海网络', 'HRTA', '[已读]', '您好，我有信心能够胜任这个职位'].join('\n')
  const boss = P.parseConversationIdentity(bossText, 'boss')
  assert.equal(boss.ok, true)
  assert.equal(boss.contactName, '林女士')
  assert.equal(boss.company, '星海网络')
  assert.equal(boss.title, '')
  const bossFromTokens = P.parseConversationIdentity('页面整块文本没有换行', 'boss', ['09:55', '林女士', '星海网络', 'HRTA', '[已读]', '您好'])
  assert.equal(bossFromTokens.ok, true)
  assert.equal(bossFromTokens.contactName, '林女士')
  assert.equal(bossFromTokens.company, '星海网络')
  const bossWithoutTime = P.parseConversationIdentity('', 'boss', ['李女士', '青禾', 'HR', '抱歉，我们目前优先招技术研发岗管培生'])
  assert.equal(bossWithoutTime.ok, true)
  assert.equal(bossWithoutTime.company, '青禾')

  const zhaopinText = ['赵先生', '示例人力', '|', '运营策略（示例项目）', '1.2-2.4万', '[已读]', '好的，麻烦您了', '09:39'].join('\n')
  const zhaopin = P.parseConversationIdentity(zhaopinText, 'zhaopin')
  assert.equal(zhaopin.ok, true)
  assert.equal(zhaopin.contactName, '赵先生')
  assert.equal(zhaopin.company, '示例人力')
  assert.equal(zhaopin.title, '运营策略（示例项目）')
  assert.equal(P.conversationId('boss', boss), P.conversationId('boss', { ...boss }))
})

test('无法关联旧投递记录时，明确进展仍写入带身份字段的会话观察', () => {
  const body = { tagName: 'BODY', parentElement: null, innerText: '', textContent: '' }
  const card = {
    tagName: 'DIV',
    parentElement: body,
    innerText: ['09:55', '林女士', '星海网络', 'HRTA', '[已读]', '您好，我有信心能够胜任这个职位'].join('\n'),
    textContent: ''
  }
  const texts = [{ nodeValue: '[已读]', parentElement: card }]
  let index = 0
  const doc = {
    title: '消息',
    body,
    createTreeWalker() {
      return { currentNode: null, nextNode() { return texts[index++] || null } }
    }
  }
  const result = P.collectVisibleProgress(doc, 'boss', {}, 'https://www.zhipin.com/web/geek/chat')
  assert.equal(result.ok, true)
  assert.equal(result.observations.length, 1)
  assert.equal(result.observations[0].jobId, '')
  assert.equal(result.observations[0].status, 'message_read')
  assert.equal(result.observations[0].identity.company, '星海网络')
  assert.equal(result.observations[0].identity.contactName, '林女士')
})

test('BOSS 婉拒消息中的岗位词不会越过会话身份误配到另一投递岗位', () => {
  const body = { tagName: 'BODY', parentElement: null, innerText: '', textContent: '' }
  const card = {
    tagName: 'DIV',
    parentElement: body,
    innerText: ['14:00', '李女士', '青禾', 'HR', '抱歉，我们目前优先招技术研发岗管培生，您可以看看别的工作机会'].join('\n'),
    textContent: ''
  }
  const texts = [{ nodeValue: '抱歉，我们目前优先招技术研发岗管培生，您可以看看别的工作机会', parentElement: card }]
  let index = 0
  const doc = {
    title: '消息',
    body,
    createTreeWalker() { return { currentNode: null, nextNode() { return texts[index++] || null } } }
  }
  const processed = clicked('wrong', 'boss', '管培生(AI产品方向)', '').processed
  const result = P.collectVisibleProgress(doc, 'boss', processed, 'https://www.zhipin.com/web/geek/chat')
  assert.equal(result.observations.length, 1)
  assert.equal(result.observations[0].jobId, '')
  assert.equal(result.observations[0].identity.company, '青禾')
  assert.equal(result.observations[0].status, 'rejected')
})

test('从页面文本节点读取进展时，只写入能够对应到已投记录的明确状态', () => {
  const processed = {
    ...clicked('z1', 'zhaopin', '用户研究员', '甲科技有限公司').processed,
    ...clicked('z2', 'zhaopin', '内容运营', '乙文化有限公司').processed
  }
  const body = { tagName: 'BODY', parentElement: null, innerText: '', textContent: '' }
  const viewedCard = {
    tagName: 'DIV',
    parentElement: body,
    innerText: ['甲先生', '甲科技有限公司', '|', '用户研究员', '简历已查看'].join('\n'),
    textContent: ''
  }
  const rejectedCard = {
    tagName: 'DIV',
    parentElement: body,
    innerText: ['乙先生', '乙文化有限公司', '|', '内容运营', '暂不合适'].join('\n'),
    textContent: ''
  }
  const unrelated = { tagName: 'DIV', parentElement: body, innerText: '推荐职位 数据分析 已读', textContent: '' }
  const texts = [
    { nodeValue: '简历已查看', parentElement: viewedCard },
    { nodeValue: '暂不合适', parentElement: rejectedCard },
    { nodeValue: '已读', parentElement: unrelated }
  ]
  let index = 0
  const doc = {
    title: '我的申请记录',
    body,
    createTreeWalker() {
      return {
        currentNode: null,
        nextNode() { return texts[index++] || null }
      }
    }
  }
  const result = P.collectVisibleProgress(doc, 'zhaopin', processed, 'https://www.zhaopin.com/applications')
  assert.equal(result.ok, true)
  assert.equal(result.observations.length, 2)
  const byJob = Object.fromEntries(result.observations.map((row) => [row.jobId, row]))
  assert.equal(byJob.z1.status, 'resume_viewed')
  assert.equal(byJob.z2.status, 'rejected')
  assert.equal(result.statusHints, 3)
  assert.ok(result.unmatched >= 1)
})

test('进度同步当前只开放 BOSS直聘和智联招聘', () => {
  const result = P.collectVisibleProgress(null, 'liepin', {}, 'https://www.liepin.com')
  assert.equal(result.ok, false)
  assert.equal(result.reason, 'unsupported_platform')
})

test('页面类型判断能区分投递记录、消息和普通职位列表', () => {
  assert.equal(P.inferPageKind({ title: '我的申请记录', body: { innerText: '已投递 已查看' } }, 'https://www.zhaopin.com/applications'), 'progress')
  assert.equal(P.inferPageKind({ title: '消息中心', body: { innerText: '对方已读 回复' } }, 'https://www.zhipin.com/web/geek/chat'), 'messages')
  assert.equal(P.inferPageKind({ title: '职位搜索', body: { innerText: '数据分析师 10-15K' } }, 'https://www.zhaopin.com/sou/jobs'), 'listing')
})
