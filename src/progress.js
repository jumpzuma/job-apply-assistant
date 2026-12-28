;(function (root) {
  'use strict'

  var SUPPORTED_PLATFORMS = ['boss', 'zhaopin']
  var STATUS_DEFS = [
    {
      status: 'interview',
      rank: 90,
      pattern: /面试邀请|邀请(?:你|您)?(?:参加)?面试|约(?:个|一下)?面试|安排(?:一下)?面试|待面试|面试中|已约面/
    },
    {
      status: 'rejected',
      rank: 95,
      pattern: /不合适|不太合适|不适合|暂不匹配|简历未通过|未通过(?:筛选|初筛)?|已拒绝|拒绝投递|不考虑|不完全相符|不完全匹配|并不完全一致|不能与您共事|看看别的工作机会|以后有机会再合作/
    },
    {
      status: 'interested',
      rank: 70,
      pattern: /(?:^|[^不])感兴趣|有意向|已转给|转给用人(?:部门|主管)|待沟通/
    },
    {
      status: 'replied',
      rank: 60,
      pattern: /对方已回复|hr\s*已回复|招聘方已回复|已收到回复/
    },
    {
      status: 'resume_viewed',
      rank: 50,
      pattern: /简历已查看|简历被查看|简历已被查看|已查看简历|已读简历|简历已读|简历已查阅|已查阅简历/
    },
    {
      status: 'message_read',
      rank: 40,
      pattern: /(?:消息|信息)?已读|对方已读|已查阅/
    },
    {
      status: 'resume_sent',
      rank: 30,
      pattern: /已投递简历|简历已投递|简历已发送|已发送简历|简历已送达|已发送附件简历|附件简历已发送|附件简历.{0,30}已发送|投递成功|已投递/
    },
    {
      status: 'message_delivered',
      rank: 20,
      pattern: /\[?送达\]?|已送达/
    }
  ]

  var STATUS_LABELS = {
    interview: '约面',
    rejected: '不合适',
    interested: '感兴趣',
    replied: '已回复',
    resume_viewed: '简历已查看',
    message_read: '消息已读',
    resume_sent: '已投递简历',
    message_delivered: '消息已送达'
  }

  function normalize(value) {
    return String(value == null ? '' : value)
      .normalize('NFKC')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase()
  }

  function compact(value) {
    return normalize(value).replace(/[\s·•・\-_/\\()（）[\]【】{}<>《》:：,，.。;；|]+/g, '')
  }

  function compactTitle(value) {
    return compact(String(value || '').replace(/[（(【\[][^）)\]】]{0,24}[）)\]】]/g, ''))
  }

  function shortEvidence(value) {
    return String(value == null ? '' : value)
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 180)
  }

  function cleanLine(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim()
  }

  function contextLines(value) {
    return String(value == null ? '' : value)
      .split(/\r?\n/)
      .map(cleanLine)
      .filter(Boolean)
  }

  function conversationId(platform, identity) {
    var source = [
      String(platform || ''),
      compact(identity && identity.contactName || ''),
      compact(identity && identity.company || ''),
      compactTitle(identity && identity.title || '')
    ].join('|')
    var hash = 2166136261
    for (var i = 0; i < source.length; i++) {
      hash ^= source.charCodeAt(i)
      hash = Math.imul(hash, 16777619)
    }
    return String(platform || 'platform') + '-conversation-' + (hash >>> 0).toString(36)
  }

  function parseConversationIdentity(contextText, platform, tokens) {
    var lines = Array.isArray(tokens) && tokens.length
      ? tokens.map(cleanLine).filter(Boolean)
      : contextLines(contextText)
    if (!lines.length) return { ok: false }
    if (platform === 'boss') {
      var times = lines.filter(function (line) { return /^\d{1,2}:\d{2}$/.test(line) })
      if (times.length > 1 || lines.length < 3) return { ok: false }
      var start = times.length === 1 ? lines.indexOf(times[0]) + 1 : 0
      if (times.length === 0 && lines.length > 12) return { ok: false }
      var contactName = cleanLine(lines[start] || '')
      var company = cleanLine(lines[start + 1] || '')
      var role = cleanLine(lines[start + 2] || '')
      if (!contactName || !company || company.length > 80 || /^\d{1,2}:\d{2}$/.test(company)) return { ok: false }
      if (/^(?:\d{4}[-年]|今天|昨天|星期|周[一二三四五六日])/.test(company)) return { ok: false }
      if (times.length === 0 && !/招聘|HR|人事|经理|总监|主管|专员|顾问|董事|创始人|CEO|CTO|COO|产品|运营|行政|BP/i.test(role)) return { ok: false }
      return {
        ok: true,
        platform: platform,
        contactName: contactName.slice(0, 40),
        company: company.slice(0, 80),
        title: '',
        rawLines: lines.slice(start, start + 4)
      }
    }
    if (platform === 'zhaopin') {
      var separators = []
      lines.forEach(function (line, index) {
        if (line === '|' || line.indexOf('|') !== -1) separators.push(index)
      })
      if (separators.length !== 1 || lines.length < 4) return { ok: false }
      var separatorIndex = separators[0]
      var separatorLine = lines[separatorIndex]
      var company = ''
      var title = ''
      if (separatorLine === '|') {
        company = cleanLine(lines[separatorIndex - 1] || '')
        title = cleanLine(lines[separatorIndex + 1] || '')
      } else {
        var parts = separatorLine.split('|').map(cleanLine)
        company = parts[0] || cleanLine(lines[separatorIndex - 1] || '')
        title = parts[1] || cleanLine(lines[separatorIndex + 1] || '')
      }
      if (!company || !title || company.length > 100 || title.length > 120) return { ok: false }
      var contactName = cleanLine(lines[separatorIndex - 2] || '')
      if (!contactName || /^\d{1,2}:\d{2}$/.test(contactName)) contactName = ''
      return {
        ok: true,
        platform: platform,
        contactName: contactName.slice(0, 40),
        company: company.slice(0, 100),
        title: title.slice(0, 120),
        rawLines: lines.slice(Math.max(0, separatorIndex - 2), separatorIndex + 2)
      }
    }
    return { ok: false }
  }

  function statusMeta(status) {
    for (var i = 0; i < STATUS_DEFS.length; i++) {
      if (STATUS_DEFS[i].status === status) return STATUS_DEFS[i]
    }
    return null
  }

  function statusLabel(status) {
    return STATUS_LABELS[status] || ''
  }

  function statusFromText(value) {
    var text = normalize(value)
    if (!text) return null
    for (var i = 0; i < STATUS_DEFS.length; i++) {
      var def = STATUS_DEFS[i]
      if (def.pattern.test(text)) {
        return {
          status: def.status,
          rank: def.rank,
          label: def.status === 'resume_sent' && !/简历/.test(text)
            ? '已投递'
            : (def.status === 'message_delivered' && !/\[?送达\]?/.test(text) ? '已送达' : statusLabel(def.status))
        }
      }
    }
    return null
  }

  function isClickedRecord(entry) {
    return !!(entry && /^clicked/.test(String(entry.status || '')))
  }

  function recordSignature(entry, platform) {
    return [platform, compact(entry.company || ''), compactTitle(entry.title || '')].join('|')
  }

  function companyAliases(company) {
    var full = compact(company || '')
    if (!full) return []
    var core = full.replace(/(?:有限责任公司|股份有限公司|集团有限公司|有限公司|集团公司|集团|公司)$/g, '')
    var withoutRegion = core.replace(/^.{2,6}?[市省区县]/, '')
    var aliases = [full, core, withoutRegion]
    return aliases.filter(function (item, index) {
      return item.length >= 4 && aliases.indexOf(item) === index
    })
  }

  function companyMatchLength(context, company) {
    var full = compact(company || '')
    if (full.length >= 2 && context.indexOf(full) !== -1) return full.length
    var aliases = companyAliases(company)
    for (var i = 0; i < aliases.length; i++) {
      var alias = aliases[i]
      if (context.indexOf(alias) !== -1) return alias.length
      for (var length = alias.length - 1; length >= 4; length--) {
        if (context.indexOf(alias.slice(0, length)) !== -1) return length
      }
    }
    return 0
  }

  function matchRecord(contextText, processed, platform) {
    var context = compact(contextText)
    if (!context) return { ok: false, reason: 'empty' }

    var grouped = {}
    Object.keys(processed || {}).forEach(function (id) {
      var entry = processed[id]
      if (!entry || String(entry.platform || '') !== String(platform || '') || !isClickedRecord(entry)) return
      var title = compact(entry.title || '')
      var bareTitle = compactTitle(entry.title || '')
      var titleHit = !!(title && title.length >= 2 && context.indexOf(title) !== -1)
      var bareTitleHit = !!(bareTitle && bareTitle.length >= 2 && context.indexOf(bareTitle) !== -1)
      var companyMatch = companyMatchLength(context, entry.company || '')
      var companyHit = companyMatch > 0
      var score = 0
      var via = ''
      if (titleHit || bareTitleHit) {
        score = 100 + Math.min(30, (titleHit ? title.length : bareTitle.length))
        via = companyHit ? 'title+company' : 'title'
        if (companyHit) score += 12
      } else if (companyHit) {
        score = 30 + Math.min(18, companyMatch)
        via = 'company'
      }
      if (!score) return
      var signature = recordSignature(entry, platform)
      var current = grouped[signature]
      if (!current || Number(entry.ts || 0) > Number(current.ts || 0)) {
        grouped[signature] = { id: id, entry: entry, score: score, via: via, ts: Number(entry.ts || 0) }
      }
    })

    var rows = Object.keys(grouped).map(function (key) { return grouped[key] })
      .sort(function (a, b) { return b.score - a.score || b.ts - a.ts })
    if (!rows.length) return { ok: false, reason: 'unmatched' }
    if (rows.length > 1 && rows[0].score - rows[1].score < 8) {
      return { ok: false, reason: 'ambiguous', candidates: rows.slice(0, 3).map(function (row) { return row.id }) }
    }
    return {
      ok: true,
      id: rows[0].id,
      entry: rows[0].entry,
      score: rows[0].score,
      via: rows[0].via,
      ambiguous: rows.length > 1
    }
  }

  function visibleText(element) {
    if (!element) return ''
    var text = typeof element.innerText === 'string' ? element.innerText : element.textContent
    return String(text || '')
  }

  function isHiddenElement(element, doc) {
    if (!element) return true
    if (element.hidden || element.getAttribute && element.getAttribute('aria-hidden') === 'true') return true
    var style = element.style || {}
    if (String(style.display || '').toLowerCase() === 'none' ||
        String(style.visibility || '').toLowerCase() === 'hidden') return true
    if (doc && doc.defaultView && typeof doc.defaultView.getComputedStyle === 'function') {
      try {
        var computed = doc.defaultView.getComputedStyle(element)
        if (computed && (computed.display === 'none' || computed.visibility === 'hidden')) return true
      } catch (e) {}
    }
    return false
  }

  function isSkippedParent(element) {
    var tag = String(element && element.tagName || '').toUpperCase()
    return /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|OPTION|TEMPLATE)$/.test(tag)
  }

  function elementTextTokens(element, doc) {
    if (!element || typeof element.querySelectorAll !== 'function' || !doc || typeof doc.createTreeWalker !== 'function') return null
    var showText = typeof root.NodeFilter !== 'undefined' && root.NodeFilter.SHOW_TEXT
      ? root.NodeFilter.SHOW_TEXT
      : (typeof NodeFilter !== 'undefined' && NodeFilter.SHOW_TEXT ? NodeFilter.SHOW_TEXT : 4)
    var tokens = []
    try {
      var walker = doc.createTreeWalker(element, showText, null, false)
      var node = walker.nextNode()
      var count = 0
      while (node && count < 300) {
        count++
        var text = cleanLine(node.nodeValue)
        if (text && text.length <= 300 && !isSkippedParent(node.parentElement) && !isHiddenElement(node.parentElement, doc)) {
          tokens.push(text)
        }
        node = walker.nextNode()
      }
    } catch (e) {
      return null
    }
    return tokens.length ? tokens : null
  }

  function inferPageKind(doc, pageUrl) {
    var path = ''
    try { path = new URL(pageUrl).pathname + ' ' + new URL(pageUrl).search } catch (e) {}
    var title = doc && doc.title ? doc.title : ''
    var sample = visibleText(doc && doc.body).slice(0, 7000)
    var all = normalize([title, path, sample].join(' '))
    if (/消息|沟通|聊天|会话|私信|message|chat|im\//.test(all) && /已读|未读|回复|简历/.test(all)) return 'messages'
    if (/投递记录|申请记录|我的申请|我的投递|应聘记录|求职进展|已投递/.test(all)) return 'progress'
    if (/职位|招聘|搜索|jobs|search/.test(normalize(title + ' ' + path))) return 'listing'
    return 'other'
  }

  function collectVisibleProgress(doc, platform, processed, pageUrl) {
    if (SUPPORTED_PLATFORMS.indexOf(String(platform || '')) === -1) {
      return {
        ok: false,
        reason: 'unsupported_platform',
        observations: [],
        statusHints: 0,
        unmatched: 0,
        ambiguous: 0,
        pageKind: inferPageKind(doc, pageUrl)
      }
    }
    if (!doc || !doc.body || typeof doc.createTreeWalker !== 'function') {
      return { ok: false, reason: 'no_document', observations: [], statusHints: 0, unmatched: 0, ambiguous: 0, pageKind: 'other' }
    }

    var bestByJob = {}
    var tokenCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null
    var statusHints = 0
    var unmatched = 0
    var ambiguous = 0
    var pageKind = inferPageKind(doc, pageUrl)
    var visited = 0
    var maxVisited = 12000
    var showText = typeof root.NodeFilter !== 'undefined' && root.NodeFilter.SHOW_TEXT
      ? root.NodeFilter.SHOW_TEXT
      : (typeof NodeFilter !== 'undefined' && NodeFilter.SHOW_TEXT ? NodeFilter.SHOW_TEXT : 4)
    var walker
    try {
      walker = doc.createTreeWalker(doc.body, showText, null, false)
    } catch (e) {
      return { ok: false, reason: 'walker_failed', observations: [], statusHints: 0, unmatched: 0, ambiguous: 0, pageKind: inferPageKind(doc, pageUrl) }
    }

    var current = walker.currentNode || walker.nextNode()
    while (current && visited < maxVisited) {
      visited++
      var raw = shortEvidence(current.nodeValue)
      if (raw && raw.length <= 180 && !isSkippedParent(current.parentElement)) {
        var status = statusFromText(raw)
        if (status) {
          statusHints++
          var ancestor = current.parentElement
          var matched = null
          var identity = null
          var matchedContext = ''
          var ambiguousHere = false
          var depth = 0
          while (ancestor && ancestor !== doc.body && depth < 10) {
            if (!isHiddenElement(ancestor, doc)) {
              var context = visibleText(ancestor)
              if (context.length > 4500) break
              var tokens = null
              if (tokenCache) {
                tokens = tokenCache.get(ancestor)
                if (tokens === undefined) {
                  tokens = elementTextTokens(ancestor, doc)
                  tokenCache.set(ancestor, tokens)
                }
              } else {
                tokens = elementTextTokens(ancestor, doc)
              }
              var candidateIdentity = parseConversationIdentity(context, platform, tokens)
              var matchText = candidateIdentity.ok
                ? [candidateIdentity.title, candidateIdentity.company, candidateIdentity.contactName].join(' ')
                : ''
              var result = matchText ? matchRecord(matchText, processed, platform) : { ok: false, reason: 'no_identity' }
              if (result.ok) {
                matched = result
                identity = candidateIdentity.ok ? candidateIdentity : null
                matchedContext = context
                break
              }
              if (candidateIdentity.ok) {
                identity = candidateIdentity
                matchedContext = context
                if (result.reason === 'ambiguous') ambiguous++
                else unmatched++
                break
              }
              if (result.reason === 'ambiguous' && !candidateIdentity.ok) {
                ambiguous++
                ambiguousHere = true
                break
              }
            }
            ancestor = ancestor.parentElement
            depth++
          }
          if (matched || identity) {
            var recordKey = matched ? matched.id : conversationId(platform, identity)
            var observation = {
              jobId: matched ? matched.id : '',
              conversationId: identity ? conversationId(platform, identity) : '',
              identity: identity ? {
                contactName: identity.contactName,
                company: identity.company,
                title: identity.title
              } : null,
              platform: platform,
              status: status.status,
              rank: status.rank,
              label: status.label,
              evidence: raw,
              sourceUrl: String(pageUrl || ''),
              pageKind: pageKind,
              observedAt: Date.now(),
              explicit: true
            }
            var previous = bestByJob[recordKey]
            if (!previous || status.rank > previous.rank) bestByJob[recordKey] = observation
          } else if (!ambiguousHere) {
            unmatched++
          }
        }
      }
      current = walker.nextNode()
    }

    return {
      ok: true,
      reason: '',
      observations: Object.keys(bestByJob).map(function (id) { return bestByJob[id] }),
      statusHints: statusHints,
      unmatched: unmatched,
      ambiguous: ambiguous,
      pageKind: pageKind
    }
  }

  var api = {
    SUPPORTED_PLATFORMS: SUPPORTED_PLATFORMS,
    STATUS_DEFS: STATUS_DEFS,
    STATUS_LABELS: STATUS_LABELS,
    normalize: normalize,
    compact: compact,
    statusMeta: statusMeta,
    statusLabel: statusLabel,
    statusFromText: statusFromText,
    matchRecord: matchRecord,
    parseConversationIdentity: parseConversationIdentity,
    conversationId: conversationId,
    inferPageKind: inferPageKind,
    collectVisibleProgress: collectVisibleProgress
  }

  root.JobMateProgress = api
  if (typeof module !== 'undefined' && module.exports) module.exports = api
})(typeof window !== 'undefined' ? window : globalThis)
