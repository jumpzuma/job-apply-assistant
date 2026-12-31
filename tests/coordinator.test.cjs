'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const Progress = require('../src/progress.js')

function loadBackground() {
  const code = fs.readFileSync(path.join(__dirname, '../src/background.js'), 'utf8')
  const store = {}
  const listeners = []
  let nextTabId = 501
  const tabCalls = { created: [], updated: [], removed: [] }
  const chrome = {
    storage: {
      local: {
        async get(key) {
          if (typeof key === 'string') return { [key]: store[key] }
          const out = {}
          for (const k of key || []) out[k] = store[k]
          return out
        },
        async set(obj) {
          Object.assign(store, JSON.parse(JSON.stringify(obj)))
        }
      }
    },
    runtime: {
      onMessage: { addListener(fn) { listeners.push(fn) } },
      openOptionsPage() {}
    },
    tabs: {
      async query() { return [] },
      async sendMessage() { return { ok: true, matched: 0, updated: 0 } },
      async create(options) {
        const tab = { id: nextTabId++, ...options }
        tabCalls.created.push(tab)
        return tab
      },
      async update(id, options) {
        tabCalls.updated.push({ id, ...options })
        return { id, ...options }
      },
      async remove(id) {
        tabCalls.removed.push(id)
      }
    }
  }
  const context = vm.createContext({ chrome, console, setTimeout, clearTimeout, Date, Math, JSON, Promise, Number, String, Object, Array, Error, RegExp, URL, JobMateProgress: Progress })
  vm.runInContext(code, context)
  assert.equal(listeners.length, 1)
  function send(message, sender = {}) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('coordinator timeout')), 3000)
      const returned = listeners[0](message, sender, (response) => {
        clearTimeout(timer)
        resolve(response)
      })
      if (returned !== true) {
        clearTimeout(timer)
        reject(new Error('listener did not keep channel open'))
      }
    })
  }
  return { store, send, tabCalls }
}

function claim(send, id, platform, dailyLimit) {
  return send({
    type: 'JOB_MATE_COORD_CLAIM',
    payload: {
      dailyLimit,
      job: { id, title: id, company: '公司' + id, platform, score: 80, action: '立即沟通' }
    }
  })
}

test('每日上限按平台独立计算，一个平台达到上限不影响其他平台', async () => {
  const { send } = loadBackground()
  let r = await send({ type: 'JOB_MATE_COORD_GET' })
  assert.equal(r.ok, true)
  assert.equal(r.usedByPlatform.boss, 0)
  assert.equal(r.usedByPlatform.liepin, 0)

  r = await claim(send, 'boss-1', 'boss', 2)
  assert.equal(r.ok, true)
  assert.equal(r.usedByPlatform.boss, 1)
  r = await claim(send, 'boss-2', 'boss', 2)
  assert.equal(r.ok, true)
  assert.equal(r.usedByPlatform.boss, 2)
  r = await claim(send, 'boss-3', 'boss', 2)
  assert.equal(r.ok, false)
  assert.equal(r.reason, 'daily_limit')
  assert.equal(r.platform, 'boss')

  r = await claim(send, 'liepin-1', 'liepin', 2)
  assert.equal(r.ok, true)
  assert.equal(r.usedByPlatform.liepin, 1)
  r = await claim(send, 'zhaopin-1', 'zhaopin', 2)
  assert.equal(r.ok, true)
  assert.equal(r.usedByPlatform.zhaopin, 1)
  assert.equal(r.usedByPlatform.boss, 2)
})

test('同一平台多标签页并发抢最后一个名额时只有一个成功', async () => {
  const { send } = loadBackground()
  await claim(send, 'base', 'boss', 2)
  const results = await Promise.all([
    claim(send, 'x', 'boss', 2),
    claim(send, 'y', 'boss', 2),
    claim(send, 'z', 'boss', 2)
  ])
  const ok = results.filter((r) => r.ok)
  const limited = results.filter((r) => !r.ok && r.reason === 'daily_limit')
  assert.equal(ok.length, 1)
  assert.equal(limited.length, 2)
})

test('同一岗位重复申请被拒绝，释放名额后可重新分配', async () => {
  const { send } = loadBackground()
  let r = await claim(send, 'a', '51job', 1)
  assert.equal(r.ok, true)
  r = await claim(send, 'a', '51job', 1)
  assert.equal(r.ok, false)
  assert.equal(r.reason, 'duplicate')

  r = await send({ type: 'JOB_MATE_COORD_RELEASE', payload: { id: 'a' } })
  assert.equal(r.ok, true)
  assert.equal(r.usedByPlatform['51job'], 0)
  assert.equal(r.processed.a, undefined)

  r = await claim(send, 'b', '51job', 1)
  assert.equal(r.ok, true)
  r = await send({ type: 'JOB_MATE_COORD_COMMIT', payload: { id: 'b', status: 'clicked_confirmed', confirm: '确认投递', action: '立即投递' } })
  assert.equal(r.ok, true)
  assert.equal(r.usedByPlatform['51job'], 1)
  assert.equal(r.processed.b.status, 'clicked_confirmed')
  assert.equal(r.processed.b.confirm, '确认投递')

  r = await claim(send, 'c', '51job', 1)
  assert.equal(r.ok, false)
  assert.equal(r.reason, 'daily_limit')
})

test('五个平台默认各 150 独立上限，达到后各自停止', async () => {
  const { send } = loadBackground()
  const platforms = ['boss', 'liepin', '51job', 'zhaopin', 'maimai']
  for (const platform of platforms) {
    for (let i = 0; i < 150; i++) {
      const r = await claim(send, platform + '-' + i, platform, 150)
      assert.equal(r.ok, true, `${platform} #${i}`)
    }
    const blocked = await claim(send, platform + '-overflow', platform, 150)
    assert.equal(blocked.ok, false)
    assert.equal(blocked.reason, 'daily_limit')
    assert.equal(blocked.used, 150)
  }
  const state = await send({ type: 'JOB_MATE_COORD_GET' })
  for (const platform of platforms) assert.equal(state.usedByPlatform[platform], 150)
})

test('同一平台单领跑租约：其他标签页不能并发，不同平台可以并行', async () => {
  const { send } = loadBackground()
  const tab1 = { tab: { id: 101 } }
  const tab2 = { tab: { id: 102 } }
  let r = await send({ type: 'JOB_MATE_COORD_LEASE_ACQUIRE', payload: { platform: 'boss' } }, tab1)
  assert.equal(r.ok, true)
  r = await send({ type: 'JOB_MATE_COORD_LEASE_ACQUIRE', payload: { platform: 'boss' } }, tab2)
  assert.equal(r.ok, false)
  assert.equal(r.reason, 'lease_busy')
  assert.equal(r.holder.tabId, 101)

  r = await send({ type: 'JOB_MATE_COORD_LEASE_ACQUIRE', payload: { platform: 'liepin' } }, tab2)
  assert.equal(r.ok, true)

  r = await send({ type: 'JOB_MATE_COORD_HEARTBEAT', payload: { platform: 'boss' } }, tab2)
  assert.equal(r.ok, false)
  assert.equal(r.reason, 'lease_lost')
  r = await send({ type: 'JOB_MATE_COORD_HEARTBEAT', payload: { platform: 'boss' } }, tab1)
  assert.equal(r.ok, true)

  r = await send({ type: 'JOB_MATE_COORD_LEASE_RELEASE', payload: { platform: 'boss' } }, tab2)
  assert.equal(r.ok, true)
  r = await send({ type: 'JOB_MATE_COORD_LEASE_ACQUIRE', payload: { platform: 'boss' } }, tab2)
  assert.equal(r.ok, false, '非持有者释放不应解除原租约')
  assert.equal(r.reason, 'lease_busy')

  await send({ type: 'JOB_MATE_COORD_LEASE_RELEASE', payload: { platform: 'boss' } }, tab1)
  r = await send({ type: 'JOB_MATE_COORD_LEASE_ACQUIRE', payload: { platform: 'boss' } }, tab2)
  assert.equal(r.ok, true)
})

test('平台熔断后该平台停止领跑和名额申请，手动解除后恢复且不影响其他平台', async () => {
  const { send } = loadBackground()
  const tab1 = { tab: { id: 201 } }
  let r = await send({ type: 'JOB_MATE_COORD_BREAKER_TRIP', payload: { platform: 'boss', reason: '环境异常' } })
  assert.equal(r.ok, true)
  assert.equal(r.breakers.boss.reason, '环境异常')

  r = await send({ type: 'JOB_MATE_COORD_LEASE_ACQUIRE', payload: { platform: 'boss' } }, tab1)
  assert.equal(r.ok, false)
  assert.equal(r.reason, 'breaker_open')
  r = await claim(send, 'boss-breaker-job', 'boss', 150)
  assert.equal(r.ok, false)
  assert.equal(r.reason, 'breaker_open')

  r = await claim(send, 'liepin-ok-job', 'liepin', 150)
  assert.equal(r.ok, true)
  r = await send({ type: 'JOB_MATE_COORD_LEASE_ACQUIRE', payload: { platform: 'liepin' } }, tab1)
  assert.equal(r.ok, true)

  r = await send({ type: 'JOB_MATE_COORD_BREAKER_RESET', payload: { platform: 'boss' } })
  assert.equal(r.ok, true)
  assert.equal(r.breakers.boss, undefined)
  r = await send({ type: 'JOB_MATE_COORD_LEASE_ACQUIRE', payload: { platform: 'boss' } }, tab1)
  assert.equal(r.ok, true)
})

test('两阶段队列：先采集队列，再由后台详情标签逐个投递并更新结果', async () => {
  const { send, tabCalls } = loadBackground()
  const listSender = { tab: { id: 10, windowId: 77 } }
  let r = await send({
    type: 'JOB_MATE_QUEUE_ADD',
    payload: {
      platform: 'boss',
      track: 'data',
      jobs: [
        { id: 'boss-j1', title: '数据运营', company: 'A', url: 'https://www.zhipin.com/job_detail/j1.html', score: 80, text: 'SQL Excel' },
        { id: 'boss-j2', title: '用户研究', company: 'B', url: 'https://www.zhipin.com/job_detail/j2.html', score: 78, text: '用户访谈' }
      ]
    }
  })
  assert.equal(r.ok, true)
  assert.equal(r.added, 2)
  assert.equal(r.queues.boss.pending, 2)

  r = await send({ type: 'JOB_MATE_QUEUE_RUN_START', payload: { platform: 'boss', config: { activeTrack: 'data', autopilot: { delayMinMs: 1500 } } } }, listSender)
  assert.equal(r.ok, true)
  assert.equal(r.task.id, 'boss-j1')
  assert.equal(tabCalls.created.length, 1)
  const detailTabId = tabCalls.created[0].id
  assert.equal(tabCalls.created[0].windowId, 77)
  assert.equal(tabCalls.created[0].active, false)

  r = await send({ type: 'JOB_MATE_DETAIL_READY', payload: { platform: 'boss', url: 'https://www.zhipin.com/job_detail/j1.html' } }, { tab: { id: detailTabId } })
  assert.equal(r.ok, true)
  assert.equal(r.task.id, 'boss-j1')

  r = await send({ type: 'JOB_MATE_DETAIL_DONE', payload: { id: 'boss-j1', result: 'clicked', reason: 'clicked' } }, { tab: { id: detailTabId } })
  assert.equal(r.ok, true)
  assert.equal(r.next.id, 'boss-j2')
  assert.equal(tabCalls.updated.length, 1)
  assert.equal(tabCalls.updated[0].url, 'https://www.zhipin.com/job_detail/j2.html')
  assert.equal(Object.prototype.hasOwnProperty.call(tabCalls.updated[0], 'active'), false)

  r = await send({ type: 'JOB_MATE_DETAIL_READY', payload: { platform: 'boss', url: 'https://www.zhipin.com/job_detail/j2.html' } }, { tab: { id: detailTabId } })
  assert.equal(r.task.id, 'boss-j2')
  r = await send({ type: 'JOB_MATE_DETAIL_DONE', payload: { id: 'boss-j2', result: 'clicked_confirmed', reason: 'confirmed' } }, { tab: { id: detailTabId } })
  assert.equal(r.ok, true)
  assert.equal(r.finished, true)
  assert.equal(r.queues.boss.pending, 0)
  assert.equal(r.queues.boss.done, 2)
  assert.equal(r.run.active, false)
  assert.ok(tabCalls.removed.includes(detailTabId))
})

test('队列达到平台日限或熔断时停止后台详情投递并把当前岗位放回待投', async () => {
  const { send, tabCalls } = loadBackground()
  await send({ type: 'JOB_MATE_QUEUE_ADD', payload: { platform: 'liepin', track: 'data', jobs: [{ id: 'lp1', title: '数据分析', company: 'L', url: 'https://www.liepin.com/job/123.shtml', score: 80 }] } })
  let r = await send({ type: 'JOB_MATE_QUEUE_RUN_START', payload: { platform: 'liepin', config: { activeTrack: 'data' } } }, { tab: { id: 1, windowId: 9 } })
  assert.equal(r.ok, true)
  const tabId = tabCalls.created[0].id
  r = await send({ type: 'JOB_MATE_DETAIL_DONE', payload: { id: 'lp1', result: 'daily_limit', reason: 'limit', stop: true } }, { tab: { id: tabId } })
  assert.equal(r.run.active, false)
  assert.equal(r.queues.liepin.pending, 1)
  assert.equal(r.queues.liepin.done, 0)
})

test('队列按方向隔离：数据方向运行不会取出游戏方向待投岗位', async () => {
  const { send } = loadBackground()
  await send({
    type: 'JOB_MATE_QUEUE_ADD',
    payload: {
      platform: 'boss',
      track: 'game',
      jobs: [{ id: 'game-1', title: '游戏剧情策划', company: 'G', url: 'https://www.zhipin.com/job_detail/g1.html', score: 80 }]
    }
  })
  await send({
    type: 'JOB_MATE_QUEUE_ADD',
    payload: {
      platform: 'boss',
      track: 'data',
      jobs: [{ id: 'data-1', title: '数据分析师', company: 'D', url: 'https://www.zhipin.com/job_detail/d1.html', score: 80 }]
    }
  })

  const r = await send(
    { type: 'JOB_MATE_QUEUE_RUN_START', payload: { platform: 'boss', config: { activeTrack: 'data' } } },
    { tab: { id: 1, windowId: 9 } }
  )
  assert.equal(r.ok, true)
  assert.equal(r.task.id, 'data-1')
  assert.equal(r.task.title, '数据分析师')
})

test('旧版无方向队列会隔离为遗留任务，不会被新一轮自动投递选中', async () => {
  const { store, send } = loadBackground()
  store['jobMate.queue.v1'] = {
    items: {
      boss: [
        { id: 'legacy-pending', title: '旧数据任务', platform: 'boss', url: 'https://www.zhipin.com/job_detail/p.html', status: 'pending' },
        { id: 'legacy-opening', title: '旧游戏任务', platform: 'boss', url: 'https://www.zhipin.com/job_detail/g.html', status: 'opening' }
      ],
      liepin: [],
      '51job': [],
      zhaopin: [],
      maimai: []
    }
  }

  let r = await send({ type: 'JOB_MATE_QUEUE_GET', payload: { track: 'data' } })
  assert.equal(r.queues.boss.pending, 0)
  assert.equal(r.queues.boss.opening, 0)
  assert.equal(r.queues.boss.quarantined, 2)

  r = await send(
    { type: 'JOB_MATE_QUEUE_RUN_START', payload: { platform: 'boss', config: { activeTrack: 'data' } } },
    { tab: { id: 1, windowId: 9 } }
  )
  assert.equal(r.ok, false)
  assert.equal(r.reason, 'queue_empty')
})

test('手动停止时未提交的 opening 岗位退回待投', async () => {
  const { send } = loadBackground()
  await send({
    type: 'JOB_MATE_QUEUE_ADD',
    payload: {
      platform: 'boss',
      track: 'data',
      jobs: [{ id: 'data-stop', title: '数据分析师', company: 'D', url: 'https://www.zhipin.com/job_detail/d-stop.html', score: 80 }]
    }
  })
  let r = await send(
    { type: 'JOB_MATE_QUEUE_RUN_START', payload: { platform: 'boss', config: { activeTrack: 'data' } } },
    { tab: { id: 1, windowId: 9 } }
  )
  assert.equal(r.task.status, 'opening')

  r = await send({ type: 'JOB_MATE_QUEUE_STOP', payload: { track: 'data' } })
  assert.equal(r.run.active, false)
  assert.equal(r.queues.boss.pending, 1)
  assert.equal(r.queues.boss.opening, 0)
})

test('手动停止时已经点击提交的岗位直接收口为完成', async () => {
  const { send } = loadBackground()
  await send({
    type: 'JOB_MATE_QUEUE_ADD',
    payload: {
      platform: 'boss',
      track: 'data',
      jobs: [{ id: 'data-committed', title: '数据分析师', company: 'D', url: 'https://www.zhipin.com/job_detail/d-committed.html', score: 80 }]
    }
  })
  let r = await send(
    { type: 'JOB_MATE_QUEUE_RUN_START', payload: { platform: 'boss', config: { activeTrack: 'data' } } },
    { tab: { id: 1, windowId: 9 } }
  )
  assert.equal(r.task.status, 'opening')
  await claim(send, 'data-committed', 'boss', 150)
  await send({ type: 'JOB_MATE_COORD_COMMIT', payload: { id: 'data-committed', status: 'clicked_unverified', action: '立即沟通' } })

  r = await send({ type: 'JOB_MATE_QUEUE_STOP', payload: { track: 'data' } })
  assert.equal(r.queues.boss.pending, 0)
  assert.equal(r.queues.boss.opening, 0)
  assert.equal(r.queues.boss.done, 1)
  assert.equal(r.queues.boss.unverified, 1)
})

test('停止后才到达的 DETAIL_DONE 仍会更新已退回待投的岗位', async () => {
  const { send, tabCalls } = loadBackground()
  await send({
    type: 'JOB_MATE_QUEUE_ADD',
    payload: {
      platform: 'boss',
      track: 'data',
      jobs: [{ id: 'data-late', title: '数据分析师', company: 'D', url: 'https://www.zhipin.com/job_detail/d-late.html', score: 80 }]
    }
  })
  let r = await send(
    { type: 'JOB_MATE_QUEUE_RUN_START', payload: { platform: 'boss', config: { activeTrack: 'data' } } },
    { tab: { id: 1, windowId: 9 } }
  )
  const detailTabId = tabCalls.created[0].id
  await send({ type: 'JOB_MATE_QUEUE_STOP', payload: { track: 'data' } })
  r = await send(
    { type: 'JOB_MATE_DETAIL_DONE', payload: { id: 'data-late', result: 'clicked_observed', reason: 'success_notice' } },
    { tab: { id: detailTabId } }
  )
  assert.equal(r.queues.boss.pending, 0)
  assert.equal(r.queues.boss.done, 1)
})

test('详情页 URL 与当前岗位不一致时拒绝投递并跳到下一条', async () => {
  const { send, tabCalls } = loadBackground()
  await send({
    type: 'JOB_MATE_QUEUE_ADD',
    payload: {
      platform: 'boss',
      track: 'data',
      jobs: [
        { id: 'boss-a', title: '数据分析', company: 'A', url: 'https://www.zhipin.com/job_detail/a.html', score: 80 },
        { id: 'boss-b', title: '用户研究', company: 'B', url: 'https://www.zhipin.com/job_detail/b.html', score: 79 }
      ]
    }
  })
  let r = await send(
    { type: 'JOB_MATE_QUEUE_RUN_START', payload: { platform: 'boss', config: { activeTrack: 'data' } } },
    { tab: { id: 1, windowId: 9 } }
  )
  assert.equal(r.task.id, 'boss-a')
  const detailTabId = tabCalls.created[0].id

  r = await send(
    { type: 'JOB_MATE_DETAIL_READY', payload: { platform: 'boss', url: 'https://www.zhipin.com/job_detail/other.html' } },
    { tab: { id: detailTabId } }
  )
  assert.equal(r.ok, true)
  assert.equal(r.task, null)
  assert.equal(r.mismatch, true)
  assert.equal(r.next.id, 'boss-b')
  assert.equal(tabCalls.updated.at(-1).url, 'https://www.zhipin.com/job_detail/b.html')

  r = await send({ type: 'JOB_MATE_QUEUE_GET', payload: { track: 'data' } })
  assert.equal(r.queues.boss.failed, 1)
  assert.equal(r.queues.boss.opening, 1)

  r = await send(
    { type: 'JOB_MATE_DETAIL_READY', payload: { platform: 'boss', url: 'https://www.zhipin.com/job_detail/b.html?source=detail' } },
    { tab: { id: detailTabId } }
  )
  assert.equal(r.task.id, 'boss-b')
})

test('详情任务长时间无回报时由 watchdog 收口并释放队列运行锁', async () => {
  const { store, send, tabCalls } = loadBackground()
  await send({
    type: 'JOB_MATE_QUEUE_ADD',
    payload: {
      platform: 'boss',
      track: 'data',
      jobs: [{ id: 'boss-timeout', title: '数据分析', company: 'A', url: 'https://www.zhipin.com/job_detail/timeout.html', score: 80 }]
    }
  })
  let r = await send(
    { type: 'JOB_MATE_QUEUE_RUN_START', payload: { platform: 'boss', config: { activeTrack: 'data' } } },
    { tab: { id: 1, windowId: 9 } }
  )
  assert.equal(r.ok, true)
  const detailTabId = tabCalls.created[0].id
  store['jobMate.queueRun.v1'].currentSince = Date.now() - 5 * 60 * 1000

  r = await send({ type: 'JOB_MATE_QUEUE_GET', payload: { track: 'data' } })
  assert.equal(r.run.active, false)
  assert.equal(r.run.stopReason, 'detail_timeout')
  assert.equal(r.queues.boss.pending, 1)
  assert.equal(r.queues.boss.opening, 0)
  assert.ok(tabCalls.removed.includes(detailTabId))
})

test('清空当前方向队列只删除该方向待投和遗留隔离任务，不碰其他方向与完成记录', async () => {
  const { store, send } = loadBackground()
  store['jobMate.queue.v1'] = {
    schemaVersion: 2,
    items: {
      boss: [
        { id: 'data-pending', track: 'data', status: 'pending', platform: 'boss', url: 'https://www.zhipin.com/job_detail/d1.html' },
        { id: 'data-done', track: 'data', status: 'done', platform: 'boss', url: 'https://www.zhipin.com/job_detail/d2.html' },
        { id: 'game-pending', track: 'game', status: 'pending', platform: 'boss', url: 'https://www.zhipin.com/job_detail/g1.html' },
        { id: 'legacy-old', track: 'legacy', status: 'quarantined', platform: 'boss', url: 'https://www.zhipin.com/job_detail/x.html' }
      ],
      liepin: [],
      '51job': [],
      zhaopin: [],
      maimai: []
    }
  }

  const cleared = await send({ type: 'JOB_MATE_QUEUE_CLEAR', payload: { track: 'data' } })
  assert.equal(cleared.ok, true)
  assert.equal(cleared.queues.boss.pending, 0)
  assert.equal(cleared.queues.boss.done, 1)
  assert.equal(cleared.queues.boss.quarantined, 0)

  const game = await send({ type: 'JOB_MATE_QUEUE_GET', payload: { track: 'game' } })
  assert.equal(game.queues.boss.pending, 1)
})

test('投递进展独立留存：平台明确状态只升级不回退，空扫描不会伪造无回应或拒绝', async () => {
  const { store, send } = loadBackground()
  let r = await send({
    type: 'JOB_MATE_COORD_CLAIM',
    payload: {
      dailyLimit: 10,
      job: {
        id: 'boss-progress-1',
        title: '数据分析师',
        company: '甲科技有限公司',
        platform: 'boss',
        score: 80,
        action: '立即沟通',
        trackId: 'data_analysis',
        trackLabel: '数据分析 / 业务分析',
        resumeLabel: '数据分析 / 业务分析版'
      }
    }
  })
  assert.equal(r.ok, true)
  r = await send({ type: 'JOB_MATE_COORD_COMMIT', payload: { id: 'boss-progress-1', status: 'clicked_confirmed', confirm: '已发送' } })
  assert.equal(r.ok, true)

  r = await send({
    type: 'JOB_MATE_PROGRESS_SYNC',
    payload: {
      platform: 'boss',
      pageUrl: 'https://www.zhipin.com/web/geek/chat',
      pageKind: 'messages',
      observations: [
        { jobId: 'boss-progress-1', status: 'resume_sent', label: '已投递简历', evidence: '已投递简历' },
        { jobId: 'not-clicked', status: 'interview', evidence: '邀请面试' }
      ]
    }
  })
  assert.equal(r.ok, true)
  assert.equal(r.matched, 1)
  assert.equal(r.updated, 1)
  assert.equal(r.skipped, 1)
  assert.equal(r.summary.boss.resume_sent, 1)

  r = await send({
    type: 'JOB_MATE_PROGRESS_SYNC',
    payload: {
      platform: 'boss',
      pageUrl: 'https://www.zhipin.com/web/geek/chat',
      pageKind: 'messages',
      observations: [{ jobId: 'boss-progress-1', status: 'resume_viewed', label: '简历已查看', evidence: '简历已查看' }]
    }
  })
  assert.equal(r.updated, 1)
  assert.equal(r.summary.boss.resume_viewed, 1)

  r = await send({
    type: 'JOB_MATE_PROGRESS_SYNC',
    payload: {
      platform: 'boss',
      pageUrl: 'https://www.zhipin.com/job_detail/1.html',
      pageKind: 'listing',
      observations: [{ jobId: 'boss-progress-1', status: 'resume_sent', label: '已投递简历', evidence: '已投递' }]
    }
  })
  assert.equal(r.updated, 0)
  assert.equal(r.unchanged, 1)

  r = await send({
    type: 'JOB_MATE_PROGRESS_SYNC',
    payload: { platform: 'boss', pageUrl: 'https://www.zhipin.com/web/geek/chat', pageKind: 'messages', observations: [] }
  })
  assert.equal(r.matched, 0)
  assert.equal(r.updated, 0)

  const ledger = await send({ type: 'JOB_MATE_PROGRESS_GET' })
  assert.equal(ledger.ok, true)
  const record = ledger.records['boss-progress-1']
  assert.equal(record.status, 'resume_viewed')
  assert.equal(record.trackId, 'data_analysis')
  assert.equal(record.resumeLabel, '数据分析 / 业务分析版')
  assert.equal(record.history.length, 2)
  assert.equal(ledger.summary.boss.resume_viewed, 1)
  assert.equal(ledger.summary.boss.rejected, undefined)
  assert.equal(ledger.summary.boss.interview, undefined)
  assert.equal(ledger.tracks.boss['数据分析 / 业务分析版'].resume_viewed, 1)
  assert.equal(store['jobMate.coordinator.v2'].processed['boss-progress-1'].status, 'clicked_confirmed')
  assert.equal(store['jobMate.coordinator.v2'].processed['boss-progress-1'].trackId, 'data_analysis')
  assert.equal(store['jobMate.coordinator.v2'].processed['boss-progress-1'].resumeLabel, '数据分析 / 业务分析版')
})

test('旧投递记录缺公司时仍按会话身份写入明确进展，重复扫描复用同一会话', async () => {
  const { send } = loadBackground()
  const observation = {
    jobId: '',
    identity: { contactName: '林女士', company: '星海网络', title: '' },
    status: 'message_read',
    label: '消息已读',
    evidence: '[已读]'
  }
  let r = await send({
    type: 'JOB_MATE_PROGRESS_SYNC',
    payload: {
      platform: 'boss',
      pageUrl: 'https://www.zhipin.com/web/geek/chat?secret=ignored',
      pageKind: 'messages',
      statusHints: 1,
      observations: [observation]
    }
  })
  assert.equal(r.ok, true)
  assert.equal(r.matched, 1)
  assert.equal(r.linked, 0)
  assert.equal(r.created, 1)
  assert.equal(r.updated, 1)

  r = await send({
    type: 'JOB_MATE_PROGRESS_SYNC',
    payload: { platform: 'boss', pageUrl: 'https://www.zhipin.com/web/geek/chat', pageKind: 'messages', observations: [observation] }
  })
  assert.equal(r.matched, 1)
  assert.equal(r.created, 0)
  assert.equal(r.updated, 0)
  assert.equal(r.unchanged, 1)

  const ledger = await send({ type: 'JOB_MATE_PROGRESS_GET' })
  const records = Object.values(ledger.records)
  assert.equal(records.length, 1)
  assert.equal(records[0].company, '星海网络')
  assert.equal(records[0].contactName, '林女士')
  assert.equal(records[0].title, '')
  assert.equal(records[0].status, 'message_read')
  assert.match(records[0].conversationId, /^boss-conversation-/)
  assert.equal(records[0].sourceUrl, 'https://www.zhipin.com/web/geek/chat')
})

test('进展台账清理早期会话解析错误的 BOSS 记录，不影响已识别的智联记录', async () => {
  const { store, send } = loadBackground()
  store['jobMate.progress.v1'] = {
    version: 2,
    records: {
      bad: { id: 'bad', platform: 'boss', company: '[送达]', contactName: '示例联系人HRBP', conversationId: 'boss-conversation-bad', status: 'message_delivered' },
      filter: { id: 'filter', platform: 'boss', company: '有面试', contactName: '有交换', status: 'interested', evidence: '不感兴趣' },
      legacy: { id: 'legacy', platform: 'boss', company: '', title: '管培生', status: 'rejected' },
      good: { id: 'good', platform: 'zhaopin', company: '示例人力', title: '运营策略', status: 'message_read' }
    },
    lastScan: {}
  }
  const r = await send({ type: 'JOB_MATE_PROGRESS_GET' })
  assert.equal(r.ok, true)
  assert.deepEqual(Object.keys(r.records), ['good'])
})
