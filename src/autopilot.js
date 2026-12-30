;(function (root) {
  'use strict'

  var APPLY_TEXTS = {
    boss: /^(立即沟通|立即打招呼|继续沟通)$/,
    liepin: /^(聊一聊|继续聊|立即沟通|立即投递|投递简历|申请职位|投递)$/,
    '51job': /^(立即投递|投递简历|申请职位|立即申请|投递)$/,
    zhaopin: /^(立即投递|投递简历|申请职位|立即申请|投递)$/,
    maimai: /^(立即沟通|投递简历|申请职位|立即投递|投递)$/
  }

  var NEXT_SELECTORS = {
    boss: ['a[ka="page-next"]', '.options-pages .next', '.options-pages a[class*="next"]', '.page-next', '[class*="page-next"]', '.next-page', '[class*="pagination"] [class*="next"]', '[class*="pager"] [class*="next"]', '[class*="page"] [class*="next"]', 'button[class*="next"]', 'a[rel="next"]', '[title*="下一页"]'],
    liepin: ['.ant-pagination-next', 'li[class*="next"]', 'a[class*="next"]', '[class*="pagination"] [class*="next"]', '[class*="pager"] [class*="next"]', 'a[rel="next"]'],
    '51job': ['.btn-next', '.el-pagination .btn-next', '[class*="pagination"] [class*="next"]', '[class*="pager"] [class*="next"]', 'button[class*="next"]', 'a[rel="next"]'],
    zhaopin: ['.btn-next', '.ant-pagination-next', '[class*="pagination"] [class*="next"]', '[class*="pager"] [class*="next"]', 'button[class*="next"]', 'a[rel="next"]'],
    maimai: ['[class*="pagination"] [class*="next"]', '[class*="pager"] [class*="next"]', 'button[class*="next"]', 'a[class*="next"]', 'a[rel="next"]']
  }

  // 每个平台只读取自己的流程配置。调用方拿到的是副本，修改一个平台不会污染其他平台。
  var PLATFORM_FLOWS = {
    boss: {
      inlineDetail: true,
      activateDetail: true,
      preventNavigation: true,
      detailPollMs: 250,
      detailWaitMs: 3000,
      postClickSettleMs: 650,
      postClickNoticeMs: 1300,
      order: 'list',
      pagination: 'next',
      scroll: 'inner-list-then-page'
    },
    zhaopin: {
      inlineDetail: true,
      activateDetail: true,
      preventNavigation: false,
      detailPollMs: 150,
      detailWaitMs: 3200,
      postClickSettleMs: 450,
      postClickNoticeMs: 3200,
      order: 'list',
      pagination: 'next',
      scroll: 'inner-list-then-page'
    },
    liepin: {
      inlineDetail: true,
      activateDetail: true,
      preventNavigation: true,
      detailPollMs: 180,
      detailWaitMs: 3600,
      postClickSettleMs: 650,
      postClickNoticeMs: 3200,
      order: 'list',
      pagination: 'next',
      scroll: 'inner-list-then-page'
    },
    '51job': {
      inlineDetail: false,
      activateDetail: false,
      preventNavigation: false,
      detailPollMs: 0,
      detailWaitMs: 0,
      postClickSettleMs: 650,
      postClickNoticeMs: 1300,
      order: 'score',
      pagination: 'numeric',
      scroll: 'page'
    },
    maimai: {
      inlineDetail: false,
      activateDetail: false,
      preventNavigation: false,
      detailPollMs: 0,
      detailWaitMs: 0,
      postClickSettleMs: 650,
      postClickNoticeMs: 1300,
      order: 'score',
      pagination: 'next',
      scroll: 'page'
    }
  }
  var DEFAULT_PLATFORM_FLOW = {
    inlineDetail: false,
    activateDetail: false,
    preventNavigation: false,
    detailPollMs: 0,
    detailWaitMs: 0,
    postClickSettleMs: 650,
    postClickNoticeMs: 1300,
    order: 'score',
    pagination: 'next',
    scroll: 'page'
  }

  function getPlatformFlow(platform) {
    var key = typeof platform === 'string' ? platform : (platform && platform.key) || ''
    var base = PLATFORM_FLOWS[key] || DEFAULT_PLATFORM_FLOW
    var flow = {}
    Object.keys(base).forEach(function (name) { flow[name] = base[name] })
    flow.key = key
    return flow
  }

  var RISK_RE = /您的?环境(?:存在)?异常|环境存在异常|操作(?:过于|太)?频繁|访问(?:过于|太)?频繁|安全验证|请输入验证码|请完成验证|请先登录|登录已过期|今日.{0,8}(?:上限|已满)|已达.{0,8}(?:上限|已满)|账号.{0,6}(?:异常|限制)|系统繁忙/
  var LIMIT_RE = /(?:今日|今天|当日|本日).{0,20}(?:沟通|投递|申请|打招呼|联系|发送).{0,16}(?:上限|已满|用完|达到|已达)|(?:沟通|投递|申请|打招呼|联系|发送).{0,16}(?:次数|人数|数量)?.{0,8}(?:上限|已满|用完)|(?:达到|已达|触及|超过).{0,8}(?:沟通|投递|申请|打招呼|联系).{0,8}上限|(?:沟通|投递|申请|打招呼).{0,10}(?:暂时)?无法继续/
  var LIMIT_COUNT_RE = /(?:今日|今天|当日|本日).{0,24}(?:已|已经)?(?:向.{0,18})?(?:沟通|投递|申请|打招呼|联系|发送).{0,16}(?:1\d{2}|[2-9]\d{2})\s*(?:次|个|位|人)了?|(?:今日|今天|当日|本日).{0,28}(?:1\d{2}|[2-9]\d{2})\s*(?:次|个|位|人).{0,24}(?:沟通|投递|申请|打招呼|联系|发送)/i
  var LIMIT_ACK_RE = /^(好|好的|好吧|我知道了|知道了|确定|确认|关闭|完成|知道了，谢谢|我知道啦)$/

  function compact(value) {
    return String(value == null ? '' : value)
      .normalize('NFKC')
      .replace(/[\u200b-\u200d\ufeff]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false
    try {
      if (el.getClientRects && el.getClientRects().length === 0) return false
      var style = el.ownerDocument.defaultView.getComputedStyle(el)
      if (style && (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0')) return false
    } catch (e) {}
    return true
  }

  function isDisabled(el) {
    if (!el) return true
    if (el.disabled === true) return true
    try {
      if (el.getAttribute && el.getAttribute('aria-disabled') === 'true') return true
      var cls = typeof el.className === 'string' ? el.className : ''
      if (/disabled/i.test(cls)) return true
      var parent = el.parentElement
      if (parent) {
        var pcls = typeof parent.className === 'string' ? parent.className : ''
        if (/disabled/i.test(pcls)) return true
      }
    } catch (e) {}
    return false
  }

  function clickableAncestor(el, root) {
    var cur = el
    while (cur && cur !== root && cur.parentElement) {
      if (/^(BUTTON|A)$/.test(cur.tagName) || cur.getAttribute('role') === 'button') return cur
      cur = cur.parentElement
    }
    return el
  }

  function normalizeTitle(value) {
    return compact(value).toLowerCase()
      .replace(/[\s\u3000·•\-—_/\\|,，.。:：;；!！?？'"“”‘’（）()\[\]【】]/g, '')
  }

  function titlesMatch(expectedTitle, actualTitle) {
    var expectedRaw = compact(expectedTitle)
    var actualRaw = compact(actualTitle)
    var expected = normalizeTitle(expectedRaw)
    var actual = normalizeTitle(actualRaw)
    if (!expected || !actual) return false
    if (expected === actual) return true
    var truncated = /(?:\.{2,}|…)/.test(expectedRaw)
    if (truncated) {
      var prefix = expected.replace(/…/g, '')
      if (prefix.length >= 4 && actual.indexOf(prefix) === 0) return true
    }
    if (expected.length >= 8 && (actual.indexOf(expected) === 0 || expected.indexOf(actual) === 0)) return true
    return false
  }

  function normalizeCompany(value) {
    return normalizeTitle(value)
      .replace(/有限责任公司|股份有限公司|有限公司|集团|公司/g, '')
  }

  function detailMatchesJob(detail, job) {
    if (!detail || !job || !titlesMatch(job.title, detail.title)) return false
    var expected = normalizeCompany(job.company)
    var actual = normalizeCompany(detail.company)
    // 同名岗位很多：两侧都有足够长的公司名时，必须互相匹配，避免把右栏上一个公司的 JD 算到当前岗位。
    if (expected.length >= 2 && actual.length >= 2) {
      return expected.indexOf(actual) !== -1 || actual.indexOf(expected) !== -1
    }
    return true
  }

  function orderCandidates(items, platform) {
    var flow = getPlatformFlow(platform)
    var out = (items || []).slice()
    // 智联/猎聘边下滑边处理：滑到哪个岗位，评分合适就立即投递。
    if (flow.order === 'list') return out
    return out.sort(function (a, b) {
      var as = a && a.job && a.job.local ? Number(a.job.local.score) || 0 : 0
      var bs = b && b.job && b.job.local ? Number(b.job.local.score) || 0 : 0
      return bs - as
    })
  }

  function titleScopeScore(el, root, expectedTitle) {
    var fullTitle = compact(expectedTitle || '').replace(/\s+/g, '')
    if (!fullTitle) return { depth: 0, length: 0 }
    var needle = fullTitle.length > 40 ? fullTitle.slice(0, 30) : fullTitle
    var titlePrefix = fullTitle.slice(0, Math.min(16, fullTitle.length))
    var titleSuffix = fullTitle.length >= 24 ? fullTitle.slice(-8) : ''
    var cur = el
    for (var depth = 0; depth < 12 && cur; depth++) {
      var scopeText = compact(cur.innerText || cur.textContent || '').replace(/\s+/g, '')
      if (scopeText.indexOf(needle) !== -1 ||
          (fullTitle.length >= 16 && scopeText.indexOf(titlePrefix) !== -1 && (!titleSuffix || scopeText.indexOf(titleSuffix) !== -1))) {
        return { depth: depth, length: scopeText.length }
      }
      if (cur === root || cur === docBody(cur)) break
      cur = cur.parentElement
    }
    return null
  }

  function docBody(node) {
    return node && node.ownerDocument ? node.ownerDocument.body : null
  }

  function betterScope(candidate, best) {
    if (!candidate) return false
    if (!best) return true
    if (candidate.depth !== best.depth) return candidate.depth < best.depth
    return candidate.length < best.length
  }

  function findByText(root, regex, includeSpans, expectedTitle) {
    if (!root || !root.querySelectorAll) return null
    var selector = includeSpans
      ? 'button, a, [role="button"], span'
      : 'button, a, [role="button"]'
    var nodes
    try {
      nodes = Array.from(root.querySelectorAll(selector))
    } catch (e) {
      return null
    }
    var best = null
    for (var i = 0; i < nodes.length; i++) {
      var text = compact(nodes[i].innerText || nodes[i].textContent || '')
      if (!text || text.length > 24 || !regex.test(text)) continue
      var target = clickableAncestor(nodes[i], root)
      if (isDisabled(target) || !isVisible(target)) continue
      var scope = expectedTitle ? titleScopeScore(target, root, expectedTitle) : { depth: 0, length: 0 }
      if (!scope) continue
      if (!best || betterScope(scope, best.scope)) {
        best = { element: target, text: text, scope: scope }
      }
      if (!expectedTitle) break
    }
    return best
      ? { element: best.element, text: best.text, alreadyContacted: /继续沟通|已沟通|继续聊|已聊/.test(best.text) }
      : null
  }

  function findBossApplyControl(card) {
    try {
      var view = card.ownerDocument && card.ownerDocument.defaultView
      var MouseEv = (view && view.MouseEvent) || MouseEvent
      card.dispatchEvent(new MouseEv('mouseover', { bubbles: true, cancelable: true }))
      card.dispatchEvent(new MouseEv('mouseenter', { bubbles: false, cancelable: true }))
    } catch (e) {}
    var selectors = [
      '.btn-startchat',
      '[class*="btn-startchat"]',
      '[class*="startchat"]',
      '[class*="start-chat"]',
      '[class*="btn-chat"]',
      '[class*="chat-btn"]',
      '[ka*="startchat"]',
      '[ka*="start_chat"]',
      '[ka="job_card_start_chat"]',
      'a[ka*="chat"]',
      'button[ka*="chat"]'
    ]
    for (var i = 0; i < selectors.length; i++) {
      var nodes
      try { nodes = Array.from(card.querySelectorAll(selectors[i])) } catch (e) { nodes = [] }
      for (var j = 0; j < nodes.length; j++) {
        var el = nodes[j]
        if (isDisabled(el) || el.isConnected === false) continue
        var text = compact(el.innerText || el.textContent || '') || '立即沟通'
        if (!/^(立即沟通|立即打招呼|继续沟通)$/.test(text)) continue
        if (/继续沟通|已沟通/.test(text)) return { element: el, text: text, alreadyContacted: true }
        return { element: el, text: text, forceClick: true }
      }
    }
    return null
  }

  function requiresDetailActivation(platform) {
    return getPlatformFlow(platform).activateDetail === true
  }

  function activateBossCard(card, preventNavigation) {
    if (!card) return false
    var link = null
    try {
      link = card.matches && card.matches('a[href*="job_detail"], a[href*="jobdetail"], a[href*="/job/"], a[href*="/a/"], a[data-nick*="job"]')
        ? card
        : card.querySelector('a[href*="job_detail"], a[href*="jobdetail"], a[href*="/job/"], a[href*="/a/"], a[data-nick*="job"], .job-name a, [class*="job-name"] a, [class*="job-title"] a')
    } catch (e) {}
    if (link && link.getAttribute && link.getAttribute('target')) link.removeAttribute('target')
    var target = null
    try {
      target = card.querySelector('.job-card-left, .job-card-body, .job-title, [class*="job-title"], [class*="job-name"], [class*="job-info"], a[href*="job_detail"], a[href*="jobdetail"], a[href*="/job/"], a[href*="/a/"]') || link || card
    } catch (e) {
      target = link || card
    }
    if (preventNavigation) {
      var innerCard = null
      try {
        innerCard = card.querySelector('[class*="job-card-pc-container"], [class*="job-card-body"], [class*="job-card"], [class*="card-container"]')
      } catch (e) {}
      if (innerCard && String(innerCard.tagName || '').toUpperCase() !== 'A') target = innerCard
      else target = card
    }
    if (preventNavigation && target && target.addEventListener) {
      try {
        target.addEventListener('click', function (event) {
          if (event && event.preventDefault) event.preventDefault()
        }, { capture: true, once: true })
      } catch (e) {}
    }
    try {
      var view = target.ownerDocument && target.ownerDocument.defaultView
      var opts = { bubbles: true, cancelable: true, view: view || window }
      var PointerEv = (view && view.PointerEvent) || PointerEvent
      target.dispatchEvent(new PointerEv('pointerdown', opts))
      target.dispatchEvent(new MouseEvent('mousedown', opts))
      target.dispatchEvent(new PointerEv('pointerup', opts))
      target.dispatchEvent(new MouseEvent('mouseup', opts))
    } catch (e) {}
    try {
      target.click()
      return true
    } catch (e) {
      return false
    }
  }

  function findBossGlobalApplyControl(doc, expectedTitle) {
    if (!doc || !doc.querySelectorAll) return null
    var selectors = [
      '.btn-startchat',
      '[class*="btn-startchat"]',
      '[class*="startchat"]',
      '[class*="btn-chat"]',
      '[class*="chat-btn"]',
      '[ka*="startchat"]',
      '[ka="job_detail_start_chat"]',
      '[ka*="start_chat"]'
    ]
    var fullTitle = compact(expectedTitle || '').replace(/\s+/g, '')
    var best = null
    for (var i = 0; i < selectors.length; i++) {
      var nodes
      try { nodes = Array.from(doc.querySelectorAll(selectors[i])) } catch (e) { nodes = [] }
      for (var j = 0; j < nodes.length; j++) {
        var el = nodes[j]
        if (isDisabled(el) || el.isConnected === false || !isVisible(el)) continue
        var text = compact(el.innerText || el.textContent || '') || '立即沟通'
        if (!/^(立即沟通|立即打招呼|继续沟通)$/.test(text)) continue
        var scope = fullTitle ? titleScopeScore(el, doc, expectedTitle) : { depth: 0, length: 0 }
        if (!scope) continue
        var candidate = {
          element: el,
          text: text,
          forceClick: true,
          alreadyContacted: /继续沟通|已沟通/.test(text),
          scope: scope
        }
        if (!best || betterScope(scope, best.scope)) best = candidate
        if (!fullTitle) break
      }
      if (!fullTitle && best) break
    }
    if (!best) return null
    return best.alreadyContacted
      ? { element: best.element, text: best.text, alreadyContacted: true }
      : { element: best.element, text: best.text, forceClick: true }
  }

  function findApplyControl(card, platform, expectedTitle) {
    if (!card || !platform) return null
    if (platform.key === 'boss') {
      var bossControl = expectedTitle
        ? findBossGlobalApplyControl(card, expectedTitle)
        : findBossApplyControl(card)
      if (bossControl) return bossControl
      // BOSS 改版后右侧可能同时有“投递简历”和“立即沟通”，也可能不再使用旧 btn-startchat 类名。
      // 优先立即沟通/继续沟通；只有沟通入口不存在时才使用投递简历。
      var bossChat = findByText(card, /^(立即沟通|立即打招呼|继续沟通)$/, true, expectedTitle)
      if (bossChat) return bossChat
      return null
    }
    var regex = APPLY_TEXTS[platform.key] || APPLY_TEXTS.boss
    return findByText(card, regex, true, expectedTitle)
  }

  function findConfirmButton(doc) {
    if (!doc || !doc.querySelectorAll) return null
    var scopes = []
    try {
      scopes = Array.from(doc.querySelectorAll('[role="dialog"], dialog, [class*="dialog"], [class*="modal"], [class*="popup"], [class*="confirm"]'))
    } catch (e) {}
    for (var i = 0; i < scopes.length; i++) {
      if (!isVisible(scopes[i])) continue
      var scopeText = compact(scopes[i].innerText || scopes[i].textContent || '')
      if (/验证码|安全验证|环境异常|操作频繁/.test(scopeText)) continue
      var btn = findByText(scopes[i], /^(确定|确认|确认投递|继续投递|立即投递|立即沟通|发送|发送简历)$/, true)
      if (btn) return btn
    }
    return null
  }

  function dismissSuccessNotice(doc) {
    if (!doc || !doc.querySelectorAll) return false
    var scopes = []
    try {
      scopes = Array.from(doc.querySelectorAll('[role="dialog"], dialog, [class*="dialog"], [class*="modal"], [class*="popup"], [class*="toast"], [class*="message"], [class*="notice"], [class*="layer"], [class*="overlay"], [class*="drawer"]'))
    } catch (e) {}
    for (var i = 0; i < scopes.length; i++) {
      var scope = scopes[i]
      if (!isVisible(scope)) continue
      var text = compact(scope.innerText || scope.textContent || '')
      if (!text || !/成功|已向|已发送|已沟通|已投递|已打招呼|已开始沟通/.test(text)) continue
      var close = findByText(scope, /^(我知道了|知道了|好的|确定|确认|关闭|完成|知道了，谢谢)$/, true)
      if (close) {
        close.element.click()
        return true
      }
      var icon = findDismissControl(scope)
      if (icon && !isDisabled(icon) && isVisible(icon)) {
        icon.click()
        return true
      }
    }
    return false
  }

  function findDismissControl(scope) {
    if (!scope || !scope.querySelectorAll) return null
    var nodes
    try {
      nodes = Array.from(scope.querySelectorAll('button, a, [role="button"], span, i, svg, [class*="close"], [class*="guanbi"], [aria-label*="关闭"], [title*="关闭"]'))
    } catch (e) {
      return null
    }
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i]
      if (isDisabled(el) || !isVisible(el)) continue
      var text = compact(el.innerText || el.textContent || '')
      var cls = typeof el.className === 'string' ? el.className : ''
      var hint = (el.getAttribute && [
        el.getAttribute('aria-label'),
        el.getAttribute('title'),
        el.getAttribute('data-action')
      ].filter(Boolean).join(' ')) || ''
      var label = text + ' ' + cls + ' ' + hint
      if (/^[×xX✕✖]$/.test(text) ||
          /^(关闭|关闭弹窗|close|dismiss)$/i.test(text) ||
          /关闭|close|dismiss/i.test(hint) ||
          /(?:^|[-_\s])(close|guanbi|dismiss|cha)(?:[-_\s]|$)/i.test(cls) ||
          /(?:^|[-_\s])(close|guanbi|dismiss|cha)(?:[-_\s]|$)/i.test(label)) {
        return clickableAncestor(el, scope)
      }
    }
    try {
      return scope.querySelector('.icon-close, .dialog-close, .boss-popup__close, .ant-modal-close, .el-dialog__close, [aria-label="关闭"], [class*="close"], [class*="guanbi"]')
    } catch (e) {
      return null
    }
  }

  function dismissTransientOverlay(doc) {
    if (!doc || !doc.querySelectorAll) return false
    var scopes = []
    try {
      scopes = Array.from(doc.querySelectorAll('[role="dialog"], dialog, [class*="popup"], [class*="modal"], [class*="dialog"], [class*="toast"], [class*="notice"], [class*="remind"], [class*="reminder"], [class*="overlay"], [class*="layer"], [class*="chat-panel"], [class*="im-panel"], [class*="im-popup"]'))
    } catch (e) {}
    for (var i = 0; i < scopes.length; i++) {
      var scope = scopes[i]
      if (!isVisible(scope)) continue
      var text = compact(scope.innerText || scope.textContent || '')
      if (!text || text.length > 600) continue
      if (/验证码|安全验证|环境异常|操作频繁|登录已过期/.test(text)) continue
      if (!/提醒|提示|消息|聊天|沟通|投递|简历|对方|继续聊|已发送|已投递|成功|请及时|暂时无法/.test(text)) continue
      var close = findByText(scope, /^(我知道了|知道了|好的|确定|确认|关闭|完成)$/, true)
      if (close) {
        close.element.click()
        return true
      }
      var icon = findDismissControl(scope)
      if (icon && !isDisabled(icon) && isVisible(icon)) {
        icon.click()
        return true
      }
    }
    return false
  }

  function findPlatformLimitNotice(doc) {
    if (!doc) return null
    var bodyText = compact(doc.body ? (doc.body.innerText || doc.body.textContent || '') : '')
    var scopes = []
    try {
      scopes = Array.from(doc.querySelectorAll('[role="dialog"], dialog, [class*="dialog"], [class*="modal"], [class*="popup"], [class*="confirm"], [class*="notice"], [class*="reminder"], [class*="message-box"]'))
    } catch (e) {}
    var seen = []
    for (var i = 0; i < scopes.length; i++) {
      var scope = scopes[i]
      if (!scope || seen.indexOf(scope) !== -1 || !isVisible(scope)) continue
      seen.push(scope)
      var text = compact(scope.innerText || scope.textContent || '')
      if (!text || text.length > 600) continue
      if (!LIMIT_RE.test(text) && !LIMIT_COUNT_RE.test(text)) continue
      var ack = findByText(scope, LIMIT_ACK_RE, true)
      if (ack || LIMIT_RE.test(text)) return { scope: scope, text: text, ack: ack || null, numeric: LIMIT_COUNT_RE.test(text) }
    }
    if (LIMIT_RE.test(bodyText)) return { scope: doc.body || doc, text: bodyText.slice(0, 240), ack: null, numeric: false }
    return null
  }

  function dismissPlatformLimitNotice(doc) {
    var notice = findPlatformLimitNotice(doc)
    if (!notice || !notice.scope) return false
    if (notice.ack && !isDisabled(notice.ack.element) && isVisible(notice.ack.element)) {
      notice.ack.element.click()
      return true
    }
    if (notice.scope !== doc.body && notice.scope !== doc) {
      var icon = findDismissControl(notice.scope)
      if (icon && !isDisabled(icon) && isVisible(icon)) {
        icon.click()
        return true
      }
    }
    return false
  }

  function tokenIsCurrent(el) {
    var cur = el
    for (var depth = 0; depth < 3 && cur; depth++) {
      var cls = typeof cur.className === 'string' ? cur.className : ''
      if (cur.getAttribute && cur.getAttribute('aria-current') === 'page') return true
      if (cur.disabled === true) return true
      if (/(?:^|[-_\s])(?:active|current|selected|cur|on)(?:[-_\s]|$)/i.test(cls)) return true
      cur = cur.parentElement
    }
    return false
  }

  function findNumericNextPage(doc) {
    if (!doc || !doc.querySelectorAll) return null
    var containers = []
    try {
      containers = Array.from(doc.querySelectorAll('.el-pagination, .ant-pagination, [class*="pagination"], [class*="pager"], [class*="paging"], [class*="page-list"]'))
    } catch (e) {}
    var seen = []
    for (var i = 0; i < containers.length; i++) {
      var container = containers[i]
      if (!container || seen.indexOf(container) !== -1 || !isVisible(container)) continue
      seen.push(container)
      var nodes
      try {
        nodes = Array.from(container.querySelectorAll('a, button, span, li'))
      } catch (e) {
        nodes = []
      }
      var targets = {}
      var numbers = {}
      var currentNumber = null
      for (var pass = 0; pass < 2; pass++) {
        for (var j = 0; j < nodes.length; j++) {
          var node = nodes[j]
          var text = compact(node.innerText || node.textContent || '')
          if (!/^\d{1,3}$/.test(text)) continue
          var tag = String(node.tagName || '').toUpperCase()
          if (pass === 0 && tag !== 'A' && tag !== 'BUTTON') continue
          var target = tag === 'A' || tag === 'BUTTON'
            ? node
            : (node.querySelector && node.querySelector('a, button')) || node
          if (!target || isDisabled(target) || !isVisible(target)) continue
          var num = Number(text)
          if (!numbers[num] || pass === 0) {
            numbers[num] = target
            targets[num] = target
          }
          if (currentNumber === null && tokenIsCurrent(node)) currentNumber = num
        }
      }
      if (currentNumber !== null && targets[currentNumber + 1]) return targets[currentNumber + 1]
    }
    return null
  }

  function findNextButton(doc, platform) {
    if (platform && getPlatformFlow(platform).pagination === 'numeric') {
      var numericNext = findNumericNextPage(doc)
      if (numericNext) return numericNext
    }
    var selectors = NEXT_SELECTORS[platform && platform.key] || []
    for (var i = 0; i < selectors.length; i++) {
      var nodes
      try {
        nodes = Array.from(doc.querySelectorAll(selectors[i]))
      } catch (e) {
        nodes = []
      }
      for (var j = 0; j < nodes.length; j++) {
        if (!isDisabled(nodes[j]) && isVisible(nodes[j])) return nodes[j]
      }
    }
    var fallback = findByText(doc, /^(下一页|下一頁|下页|Next|加载更多|查看更多|点击加载更多)$/i, false)
    if (fallback) return fallback.element

    // 某些平台没有固定 next 类名，只在页码容器中给当前页加 active。
    var activeSelectors = [
      '[class*="pagination"] .active',
      '[class*="pagination"] [class*="active"]',
      '[class*="pager"] .active',
      '.ant-pagination-item-active',
      '.el-pager li.active',
      '[aria-current="page"]'
    ]
    for (var a = 0; a < activeSelectors.length; a++) {
      var actives
      try { actives = Array.from(doc.querySelectorAll(activeSelectors[a])) } catch (e) { actives = [] }
      for (var b = 0; b < actives.length; b++) {
        var current = actives[b].closest('li') || actives[b]
        for (var step = 0; step < 3 && current && current.nextElementSibling; step++) {
          current = current.nextElementSibling
          var txt = compact(current.innerText || current.textContent || '')
          if (!txt || /^\.{2,}|…/.test(txt)) continue
          var target = current.matches && current.matches('a,button') ? current : (current.querySelector && current.querySelector('a,button')) || current
          if (!isDisabled(target) && isVisible(target)) return target
        }
      }
    }
    return null
  }

  function pageSignature(jobs) {
    return (jobs || []).map(function (job) {
      return job.url || [job.title, job.company, job.location].join('@')
    }).join('|')
  }

  function pageHasRiskMessage(doc) {
    if (!doc) return false
    var raw = doc.body ? (doc.body.innerText || doc.body.textContent || '') : ''
    var text = compact(raw).slice(0, 120000)
    return RISK_RE.test(text)
  }

  function pageHasPlatformLimitMessage(doc) {
    return !!findPlatformLimitNotice(doc)
  }

  function localDateKey(timestamp) {
    var d = timestamp ? new Date(timestamp) : new Date()
    var m = d.getMonth() + 1
    var day = d.getDate()
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day
  }

  function countToday(processed, now) {
    var key = localDateKey(now)
    var count = 0
    Object.keys(processed || {}).forEach(function (id) {
      var entry = processed[id]
      if (entry && localDateKey(entry.ts) === key && /^clicked/.test(String(entry.status || ''))) count++
    })
    return count
  }

  function randomDelay(minMs, maxMs) {
    var min = Math.max(1500, Number(minMs) || 3500)
    var max = Math.max(min, Number(maxMs) || 8000)
    return Math.round(min + Math.random() * (max - min))
  }

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms) })
  }

  function findScrollableJobList(doc) {
    if (!doc || !doc.querySelectorAll) return null
    var nodes
    try {
      nodes = Array.from(doc.querySelectorAll('div, main, section, ul, ol, aside, article, [role="list"]'))
    } catch (e) {
      return null
    }
    var best = null
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i]
      if (!el || el === doc.body || el === doc.documentElement || !isVisible(el)) continue
      var style = null
      try {
        var view = doc.defaultView || (el.ownerDocument && el.ownerDocument.defaultView)
        style = view && view.getComputedStyle ? view.getComputedStyle(el) : null
      } catch (e) {}
      var cls = typeof el.className === 'string' ? el.className : ''
      var overflowY = style ? String(style.overflowY || style.overflow || '') : ''
      var scrollable = /(auto|scroll|overlay)/i.test(overflowY) ||
        /(job[-_]?list|joblist|list[-_]?scroll|scroll[-_]?list|result[-_]?list)/i.test(cls)
      if (!scrollable) continue
      var scrollHeight = Number(el.scrollHeight) || 0
      var clientHeight = Number(el.clientHeight) || 0
      if (scrollHeight <= clientHeight + 60) continue
      var jobs
      try {
        jobs = Array.from(el.querySelectorAll('a[href*="/job"], a[href*="/a/"], a[data-nick*="job"], [data-jobid], [class*="job-card"], [class*="job-list-item"], [class*="joblist"], [class*="job-item"], [class*="position-card"], [class*="position-item"]'))
      } catch (e) {
        jobs = []
      }
      if (jobs.length < 2) continue
      var score = jobs.length * 10 + Math.min(30, Math.round((scrollHeight - clientHeight) / 100))
      if (/(job[-_]?list|joblist|list[-_]?scroll|scroll[-_]?list|result[-_]?list)/i.test(cls)) score += 35
      if (clientHeight > 0 && clientHeight < (Number(doc.documentElement && doc.documentElement.clientHeight) || 100000)) score += 10
      if (!best || score > best.score) best = { element: el, score: score }
    }
    return best ? best.element : null
  }

  function scrollPageToListEnd(doc, platform) {
    if (!doc) return { scrolledList: false, scrolledPage: false, container: null }
    var view = doc.defaultView || (typeof window !== 'undefined' ? window : null)
    var flow = platform ? getPlatformFlow(platform) : null
    var useInnerList = !flow || flow.scroll.indexOf('inner-list') !== -1
    var useOuterPage = !flow || flow.scroll.indexOf('page') !== -1
    var container = useInnerList ? findScrollableJobList(doc) : null
    var scrolledList = false
    if (container) {
      try {
        if (typeof container.scrollTo === 'function') container.scrollTo({ top: container.scrollHeight, behavior: 'auto' })
        else container.scrollTop = container.scrollHeight
        scrolledList = true
      } catch (e) {
        try { container.scrollTop = container.scrollHeight; scrolledList = true } catch (e2) {}
      }
      try {
        var EventCtor = view && (view.Event || view.UIEvent)
        var scrollEvent = EventCtor ? new EventCtor('scroll', { bubbles: true }) : { type: 'scroll', bubbles: true }
        container.dispatchEvent(scrollEvent)
      } catch (e) {}
    }
    var pageTop = Math.max(
      Number(doc.body && doc.body.scrollHeight) || 0,
      Number(doc.documentElement && doc.documentElement.scrollHeight) || 0,
      Number(doc.scrollingElement && doc.scrollingElement.scrollHeight) || 0
    )
    var scrolledPage = false
    if (!useOuterPage) return { scrolledList: scrolledList, scrolledPage: scrolledPage, container: container }
    try {
      if (view && typeof view.scrollTo === 'function') {
        view.scrollTo({ top: pageTop, behavior: 'auto' })
        scrolledPage = true
      }
    } catch (e) {}
    try {
      var root = doc.scrollingElement || doc.documentElement || doc.body
      if (root) root.scrollTop = pageTop
      if (doc.body) doc.body.scrollTop = pageTop
    } catch (e) {}
    return { scrolledList: scrolledList, scrolledPage: scrolledPage, container: container }
  }

  async function nudgeScrollTowardListEnd(doc, platform, options) {
    var opts = options || {}
    if (!doc) return { moved: false, atEnd: true, scrolledList: false, scrolledPage: false, container: null }
    var view = doc.defaultView || (typeof window !== 'undefined' ? window : null)
    var flow = platform ? getPlatformFlow(platform) : null
    var useInnerList = !flow || flow.scroll.indexOf('inner-list') !== -1
    var useOuterPage = !flow || flow.scroll.indexOf('page') !== -1
    var fraction = Math.max(0.45, Math.min(0.95, Number(opts.viewportFraction) || 0.8))
    var container = useInnerList ? findScrollableJobList(doc) : null
    var scrolledList = false
    var scrolledPage = false
    var listAtEnd = true
    var listMoved = false
    var beforeTop = 0
    var afterTop = 0
    var maxTop = 0

    function dispatchScroll(el, extraWheel) {
      if (!el || !el.dispatchEvent) return
      try {
        var EventCtor = view && (view.Event || view.UIEvent)
        var scrollEvent = EventCtor ? new EventCtor('scroll', { bubbles: true }) : { type: 'scroll', bubbles: true }
        el.dispatchEvent(scrollEvent)
      } catch (e) {}
      if (!extraWheel) return
      try {
        var WheelCtor = view && view.WheelEvent
        if (WheelCtor) el.dispatchEvent(new WheelCtor('wheel', {
          bubbles: true,
          cancelable: true,
          deltaY: Math.max(180, Number(el.clientHeight) || 400) * fraction
        }))
      } catch (e2) {}
    }

    if (container) {
      beforeTop = Number(container.scrollTop) || 0
      maxTop = Math.max(0, (Number(container.scrollHeight) || 0) - (Number(container.clientHeight) || 0))
      var step = Math.max(220, Math.round((Number(container.clientHeight) || 600) * fraction))
      var target = Math.min(maxTop, beforeTop + step)
      try {
        container.scrollTop = target
        afterTop = Number(container.scrollTop) || 0
        if (Math.abs(afterTop - target) > 2 && typeof container.scrollTo === 'function') {
          container.scrollTo({ top: target, behavior: 'auto' })
          afterTop = Number(container.scrollTop) || 0
        }
      } catch (e) {
        try { container.scrollTop = target } catch (e2) {}
      }
      listMoved = afterTop > beforeTop + 1
      listAtEnd = maxTop <= 0 || afterTop >= maxTop - Math.max(3, Math.round((Number(container.clientHeight) || 600) * 0.03))
      if (listMoved) {
        scrolledList = true
        dispatchScroll(container, listAtEnd)
      } else if (listAtEnd) {
        // 到末端后给一次“离开末端再回到底部”的脉冲，重新触发依赖 scroll/轮询的懒加载。
        try {
          container.scrollTop = Math.max(0, maxTop - Math.min(24, maxTop))
          container.scrollTop = maxTop
          afterTop = Number(container.scrollTop) || maxTop
          dispatchScroll(container, true)
          scrolledList = true
        } catch (e3) {}
      }
    }

    var pageNudge = !container || listAtEnd
    var root = doc.scrollingElement || doc.documentElement || doc.body
    var pageBefore = Number(view && view.scrollY != null ? view.scrollY : (root && root.scrollTop) || 0)
    var viewportHeight = Math.max(
      Number(view && view.innerHeight) || 0,
      Number(doc.documentElement && doc.documentElement.clientHeight) || 0,
      Number(doc.body && doc.body.clientHeight) || 0,
      600
    )
    var pageHeight = Math.max(
      Number(doc.body && doc.body.scrollHeight) || 0,
      Number(doc.documentElement && doc.documentElement.scrollHeight) || 0,
      Number(doc.scrollingElement && doc.scrollingElement.scrollHeight) || 0
    )
    var pageMax = Math.max(0, pageHeight - viewportHeight)
    var pageStep = Math.max(260, Math.round(viewportHeight * fraction))
    var pageTarget = Math.min(pageMax, pageBefore + pageStep)
    var pageAtEnd = pageBefore >= pageMax - Math.max(4, Math.round(viewportHeight * 0.03))
    if (useOuterPage && pageNudge) {
      try {
        if (view && typeof view.scrollBy === 'function') view.scrollBy({ top: pageStep, behavior: 'auto' })
        else if (view && typeof view.scrollTo === 'function') view.scrollTo({ top: pageTarget, behavior: 'auto' })
      } catch (e4) {}
      try {
        if (root) root.scrollTop = pageTarget
        if (doc.body && doc.body !== root) doc.body.scrollTop = pageTarget
      } catch (e5) {}
      var pageAfter = Number(view && view.scrollY != null ? view.scrollY : (root && root.scrollTop) || 0)
      if (pageAfter <= pageBefore + 1 && !pageAtEnd) {
        try {
          if (root) root.scrollTop = pageTarget
          pageAfter = Number(root && root.scrollTop) || pageAfter
        } catch (e6) {}
      }
      if (pageAfter > pageBefore + 1) {
        scrolledPage = true
        dispatchScroll(root || doc.body || doc, pageAfter >= pageMax - 3)
      } else if (pageAtEnd) {
        try {
          if (root) root.scrollTop = Math.max(0, pageMax - Math.min(24, pageMax))
          if (root) root.scrollTop = pageMax
          dispatchScroll(root || doc.body || doc, true)
          scrolledPage = true
        } catch (e7) {}
      }
    }

    var reachedEnd = listAtEnd && (!useOuterPage || (pageNudge && (pageAtEnd || pageMax <= 0)))
    return {
      moved: listMoved || scrolledPage,
      atEnd: reachedEnd,
      scrolledList: scrolledList,
      scrolledPage: scrolledPage,
      container: container,
      listPosition: { before: beforeTop, after: afterTop, max: maxTop },
      pagePosition: { before: pageBefore, after: Number(view && view.scrollY != null ? view.scrollY : (root && root.scrollTop) || 0), max: pageMax }
    }
  }

  async function waitForPageAdvance(options) {
    var opts = options || {}
    var before = String(opts.beforeSignature || '')
    var timeoutMs = Math.max(1000, Number(opts.timeoutMs) || 45000)
    var pollMs = Math.max(100, Number(opts.pollMs) || 500)
    var stableMs = Math.max(0, Number(opts.stableMs) || 800)
    var now = typeof opts.now === 'function' ? opts.now : Date.now
    var sleepFn = typeof opts.sleep === 'function' ? opts.sleep : sleep
    var read = typeof opts.read === 'function' ? opts.read : function () { return { jobs: [] } }
    var isRisk = typeof opts.isRisk === 'function' ? opts.isRisk : function () { return false }
    var isCancelled = typeof opts.isCancelled === 'function' ? opts.isCancelled : function () { return false }
    var onIdle = typeof opts.onIdle === 'function' ? opts.onIdle : null
    var idleMs = Math.max(pollMs, Number(opts.idleMs) || 1400)
    var startedAt = now()
    var lastIdleAt = -Infinity
    var candidate = ''
    var candidateSince = 0
    var lastSignature = ''

    while (true) {
      await sleepFn(pollMs)
      if (isCancelled()) return { ok: false, risk: false, cancelled: true, timedOut: false, reason: 'cancelled', waitedMs: now() - startedAt }
      if (isRisk()) return { ok: false, risk: true, timedOut: false, reason: 'risk', waitedMs: now() - startedAt }
      var snapshot = null
      try { snapshot = read() } catch (e) {}
      var jobs = snapshot && Array.isArray(snapshot.jobs) ? snapshot.jobs : []
      var signature = jobs.length ? pageSignature(jobs) : ''
      var at = now()
      lastSignature = signature
      if (!signature || signature === before) {
        if (onIdle && at - lastIdleAt >= idleMs) {
          lastIdleAt = at
          try { await onIdle({ elapsedMs: at - startedAt, signature: signature, now: at }) } catch (e) {}
        }
      } else {
        lastIdleAt = -Infinity
      }
      if (signature && signature !== before) {
        if (signature !== candidate) {
          candidate = signature
          candidateSince = at
        }
        var stable = at - candidateSince >= stableMs
        var elapsed = at - startedAt
        if (stable || elapsed >= timeoutMs) {
          return { ok: true, risk: false, timedOut: false, signature: signature, waitedMs: elapsed }
        }
      } else {
        candidate = ''
        candidateSince = 0
      }
      if (at - startedAt >= timeoutMs) {
        return { ok: false, risk: false, timedOut: true, signature: lastSignature, waitedMs: at - startedAt }
      }
    }
  }

  function passesLocalGate(local, minScore) {
    if (!local || local.directionMatched !== true) return false
    if (local.zombie && (local.zombie.level === 'closed' || local.zombie.level === 'high')) return false
    if (local.company && local.company.allowed === false) return false
    if (local.salaryAllowed === false) return false
    return Number(local.score) >= (Number(minScore) || 0)
  }

  function passesScoreOnlyGate(job, cfg) {
    if (!job || !job.local) return false
    // 自动投递统一只看本地总分是否达到设定值；方向、薪资、企业、活跃度等都已计入该分数。
    return Number(job.local.score) >= (Number(cfg && cfg.minScore) || 0)
  }

  function hardBlockReason(job) {
    var local = job && job.local
    if (!local) return 'invalid'
    if (local.company && local.company.allowed === false) return 'company'
    var zombie = local.zombie && local.zombie.level
    if (zombie === 'closed' || zombie === 'high' || zombie === 'medium') return 'zombie'
    var hits = local.exclusionHits || {}
    if ((Array.isArray(hits.title) && hits.title.length) || (Array.isArray(hits.jd) && hits.jd.length)) {
      return 'excluded'
    }
    var warnings = Array.isArray(local.warnings) ? local.warnings : []
    if (warnings.some(function (text) { return /^命中排除词：|^JD 含风险词：/.test(String(text || '')) })) {
      return 'excluded'
    }
    return ''
  }

  function needsDetailEnrichment(local) {
    if (!local || (local.directionMatched !== true && local.directionPotential !== true)) return false
    if (local.zombie && (local.zombie.level === 'closed' || local.zombie.level === 'high')) return false
    if (local.company && local.company.allowed === false) return false
    if (local.salaryAllowed === false) return false
    return true
  }

  function passesAutomationGate(job, cfg, aiGateActive) {
    if (!job || !passesLocalGate(job.local, cfg && cfg.minScore)) return false
    if (aiGateActive && (!job.ai || Number(job.ai.score) < Number(cfg.aiMinScore))) return false
    return true
  }

  function elementHint(el) {
    if (!el || !el.getAttribute) return ''
    return compact([
      el.getAttribute('placeholder'),
      el.getAttribute('aria-label'),
      el.getAttribute('data-placeholder'),
      el.getAttribute('data-slate-placeholder'),
      typeof el.className === 'string' ? el.className : ''
    ].join(' '))
  }

  function chatInputScore(el, doc) {
    var hint = elementHint(el)
    if (/搜索|search/i.test(hint)) return -1
    var score = 0
    if (/消息|输入|回复|说点|聊天|message|chat|editor|input/i.test(hint)) score += 24
    if (el.isContentEditable || (el.getAttribute && el.getAttribute('contenteditable') === 'true')) score += 20
    if (String(el.tagName || '').toUpperCase() === 'TEXTAREA') score += 10
    var cur = el
    for (var depth = 0; depth < 8 && cur; depth++) {
      var scopeText = compact(cur.innerText || cur.textContent || '')
      if (scopeText.length < 1200 && /发送/.test(scopeText)) {
        score += 45 - depth * 4
        break
      }
      if (cur === doc.body || cur === doc.documentElement) break
      cur = cur.parentElement
    }
    return score
  }

  function findChatInput(doc) {
    if (!doc || !doc.querySelectorAll) return null
    var selectors = [
      '[contenteditable="true"][data-placeholder]',
      '[contenteditable="true"][aria-label*="消息"]',
      '[contenteditable="true"][class*="chat"]',
      '[contenteditable="true"][class*="input"]',
      '[contenteditable="true"][class*="editor"]',
      '[class*="chat"] [contenteditable="true"]',
      '[class*="message"] [contenteditable="true"]',
      'textarea[placeholder*="消息"]',
      'textarea[placeholder*="输入"]',
      'textarea[class*="chat"]',
      'textarea[class*="input"]',
      'input[placeholder*="消息"]',
      'input[class*="chat"]',
      'input[class*="message"]'
    ]
    var best = null
    var seen = []
    for (var i = 0; i < selectors.length; i++) {
      var nodes
      try { nodes = Array.from(doc.querySelectorAll(selectors[i])) } catch (e) { nodes = [] }
      for (var j = 0; j < nodes.length; j++) {
        var el = nodes[j]
        if (!el || seen.indexOf(el) !== -1) continue
        seen.push(el)
        if (isDisabled(el) || el.readOnly || !isVisible(el)) continue
        var score = chatInputScore(el, doc)
        if (score < 30) continue
        if (!best || score > best.score) best = { element: el, score: score }
      }
    }
    return best ? best.element : null
  }

  function findChatSendButton(doc, input) {
    if (!doc || !doc.querySelectorAll) return null
    var cur = input
    for (var depth = 0; depth < 9 && cur; depth++) {
      var nodes
      try { nodes = Array.from(cur.querySelectorAll('button, a, [role="button"], span')) } catch (e) { nodes = [] }
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i]
        var text = compact(el.innerText || el.textContent || '')
        var hint = elementHint(el)
        if (!/^(发送|发送消息|发消息|Send)$/i.test(text) && !/发送|send/i.test(hint)) continue
        var target = clickableAncestor(el, cur)
        if (isDisabled(target) || !isVisible(target)) continue
        return target
      }
      if (cur === doc.body || cur === doc.documentElement) break
      cur = cur.parentElement
    }
    var fallbackSelectors = [
      'button[class*="send"]',
      '[class*="send-btn"]',
      '[class*="btn-send"]',
      '[class*="chat"] button[aria-label*="发送"]'
    ]
    for (var s = 0; s < fallbackSelectors.length; s++) {
      var found
      try { found = Array.from(doc.querySelectorAll(fallbackSelectors[s])) } catch (e) { found = [] }
      for (var j = 0; j < found.length; j++) {
        if (!isDisabled(found[j]) && isVisible(found[j])) return found[j]
      }
    }
    return null
  }

  function setChatInputValue(input, text, doc) {
    if (!input || !String(text || '').trim()) return false
    var value = String(text).trim()
    var documentRef = doc || input.ownerDocument || (typeof document !== 'undefined' ? document : null)
    var view = documentRef && documentRef.defaultView
    try { if (input.focus) input.focus() } catch (e) {}
    var tag = String(input.tagName || '').toUpperCase()
    var editable = input.isContentEditable || (input.getAttribute && input.getAttribute('contenteditable') === 'true')
    if (!editable && (tag === 'TEXTAREA' || tag === 'INPUT' || 'value' in input)) {
      var proto = null
      if (view && tag === 'TEXTAREA' && view.HTMLTextAreaElement) proto = view.HTMLTextAreaElement.prototype
      if (view && tag === 'INPUT' && view.HTMLInputElement) proto = view.HTMLInputElement.prototype
      if (!proto) {
        try { proto = Object.getPrototypeOf(input) } catch (e) {}
      }
      var descriptor = proto && Object.getOwnPropertyDescriptor(proto, 'value')
      try {
        if (descriptor && descriptor.set) descriptor.set.call(input, value)
        else input.value = value
      } catch (e) {
        try { input.value = value } catch (e2) { return false }
      }
    } else {
      var inserted = false
      try {
        if (view && view.getSelection && documentRef.createRange) {
          var range = documentRef.createRange()
          range.selectNodeContents(input)
          var selection = view.getSelection()
          if (selection) {
            selection.removeAllRanges()
            selection.addRange(range)
          }
        }
        if (documentRef.execCommand) inserted = !!documentRef.execCommand('insertText', false, value)
      } catch (e) {}
      var current = compact(input.innerText || input.textContent || '')
      var prefix = compact(value).slice(0, 12)
      if (!inserted || !current || current.indexOf(prefix) === -1) input.textContent = value
    }
    var EventCtor = view && (view.InputEvent || view.Event)
    try {
      if (EventCtor) input.dispatchEvent(new EventCtor('input', { bubbles: true, inputType: 'insertText', data: value }))
      else input.dispatchEvent({ type: 'input', bubbles: true })
    } catch (e) {}
    try {
      var actual = editable ? compact(input.innerText || input.textContent || '') : String(input.value || '').trim()
      var expectedPrefix = editable ? compact(value).slice(0, 12) : value.slice(0, 12)
      return actual.indexOf(expectedPrefix) !== -1
    } catch (e) {
      return true
    }
  }

  async function sendCustomGreeting(doc, text, options) {
    var opts = options || {}
    var value = String(text || '').trim()
    if (!value) return { ok: false, reason: 'empty_greeting' }
    var timeoutMs = Math.max(1000, Number(opts.timeoutMs) || 9000)
    var pollMs = Math.max(100, Number(opts.pollMs) || 300)
    var now = typeof opts.now === 'function' ? opts.now : Date.now
    var sleepFn = typeof opts.sleep === 'function' ? opts.sleep : sleep
    var startedAt = now()
    var input = null
    while (true) {
      input = findChatInput(doc)
      if (input) break
      if (now() - startedAt >= timeoutMs) return { ok: false, reason: 'input_not_found' }
      await sleepFn(pollMs)
    }
    if (!setChatInputValue(input, value, doc)) return { ok: false, reason: 'input_write_failed' }
    await sleepFn(250)
    var button = findChatSendButton(doc, input)
    if (button) {
      try { if (button.scrollIntoView) button.scrollIntoView({ block: 'center' }) } catch (e) {}
      try { button.click() } catch (e) { return { ok: false, reason: 'send_click_failed' } }
      return { ok: true, method: 'send_button' }
    }
    var view = doc && doc.defaultView
    var KeyboardCtor = view && (view.KeyboardEvent || view.Event)
    if (!KeyboardCtor) return { ok: false, reason: 'send_button_not_found' }
    try {
      input.dispatchEvent(new KeyboardCtor('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }))
      input.dispatchEvent(new KeyboardCtor('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }))
      await sleepFn(350)
      var editable = input.isContentEditable || (input.getAttribute && input.getAttribute('contenteditable') === 'true')
      var remaining = editable ? compact(input.innerText || input.textContent || '') : String(input.value || '').trim()
      var prefix = editable ? compact(value).slice(0, 12) : value.slice(0, 12)
      if (remaining.indexOf(prefix) !== -1) return { ok: false, reason: 'send_not_confirmed' }
      return { ok: true, method: 'enter_key' }
    } catch (e) {
      return { ok: false, reason: 'send_button_not_found' }
    }
  }

  var api = {
    APPLY_TEXTS: APPLY_TEXTS,
    RISK_RE: RISK_RE,
    LIMIT_RE: LIMIT_RE,
    getPlatformFlow: getPlatformFlow,
    detailMatchesJob: detailMatchesJob,
    orderCandidates: orderCandidates,
    requiresDetailActivation: requiresDetailActivation,
    isVisible: isVisible,
    isDisabled: isDisabled,
    titlesMatch: titlesMatch,
    needsDetailEnrichment: needsDetailEnrichment,
    passesScoreOnlyGate: passesScoreOnlyGate,
    hardBlockReason: hardBlockReason,
    passesLocalGate: passesLocalGate,
    passesAutomationGate: passesAutomationGate,
    findApplyControl: findApplyControl,
    activateBossCard: activateBossCard,
    findBossGlobalApplyControl: findBossGlobalApplyControl,
    findConfirmButton: findConfirmButton,
    dismissSuccessNotice: dismissSuccessNotice,
    dismissTransientOverlay: dismissTransientOverlay,
    findPlatformLimitNotice: findPlatformLimitNotice,
    dismissPlatformLimitNotice: dismissPlatformLimitNotice,
    findNextButton: findNextButton,
    findNumericNextPage: findNumericNextPage,
    pageSignature: pageSignature,
    pageHasRiskMessage: pageHasRiskMessage,
    pageHasPlatformLimitMessage: pageHasPlatformLimitMessage,
    localDateKey: localDateKey,
    countToday: countToday,
    randomDelay: randomDelay,
    findScrollableJobList: findScrollableJobList,
    scrollPageToListEnd: scrollPageToListEnd,
    nudgeScrollTowardListEnd: nudgeScrollTowardListEnd,
    waitForPageAdvance: waitForPageAdvance,
    findChatInput: findChatInput,
    findChatSendButton: findChatSendButton,
    setChatInputValue: setChatInputValue,
    sendCustomGreeting: sendCustomGreeting,
    sleep: sleep
  }

  root.JobMateAutopilot = api
  if (typeof module !== 'undefined' && module.exports) module.exports = api
})(typeof window !== 'undefined' ? window : globalThis)
