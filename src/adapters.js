;(function (root) {
  'use strict'

  var PLATFORMS = [
    {
      key: 'boss',
      name: 'BOSS直聘',
      hostPatterns: [/zhipin\.com$/i],
      detailPatterns: [/\/job_detail\//i],
      cards: ['.job-card-wrapper', '.job-card-box', 'li.job-card-wrapper', '.job-list-box > li', '.recommend-card-wrap', '[class*="job-card"]'],
      title: ['.job-name a', '.job-name', '.job-title', '[class*="job-name"]', 'h3'],
      company: ['.company-name a', '.company-name', '[class*="company-name"]'],
      salary: ['.job-salary', '.salary', '[class*="job-salary"]', '[class*="salary"]', '[class*="red"]'],
      location: ['.job-area', '.job-area-wrapper', '[class*="job-area"]'],
      tags: ['.job-card-footer .tag-list li', '.job-info .tag-list li', '.tag-list li', '.tag-list span'],
      detailTitle: ['.job-banner .name h1', '.job-detail-box .name h1', 'h1'],
      detailSalary: ['.job-banner .salary', '.job-detail-box .salary', '.salary'],
      detailCompany: ['.sider-company .company-name', '.company-info a', '.company-name'],
      detailLocation: ['.location-address', '.job-banner .text-city', '[class*="location-address"]'],
      detailDesc: ['.job-sec-text', '.job-detail-section [class*="text"]', '[class*="job-sec-text"]', '[class*="job-desc"]']
    },
    {
      key: 'liepin',
      name: '猎聘',
      hostPatterns: [/liepin\.com$/i],
      detailPatterns: [/\/job\/\d+\.shtml/i, /\/a\/\d+\//i],
      cards: ['.job-list-item', '[class*="job-card-pc-container"]', 'li[class*="job-card"]', '[class*="job-card"]', 'a[data-nick="job-detail-job-info"]'],
      title: ['.job-title', '[class*="job-title"]', '.ellipsis-1', 'h3'],
      company: ['[data-nick="job-detail-company-info"]', '.company-name', '[class*="company-name"]'],
      salary: ['.job-salary', '[class*="job-salary"]', '[class*="salary"]'],
      location: ['.job-dq-box', '[class*="job-dq"]', '[class*="area"]'],
      tags: ['.job-labels-box span', '.tag-list span', '.labels span', '[class*="label"] span'],
      detailTitle: ['h2', 'h1', '[class*="job-title"]', '[data-nick="job-detail-job-info"]'],
      detailSalary: ['[class*="job-salary"]', '[class*="salary"]'],
      detailCompany: ['[data-nick="job-detail-company-info"]', '[class*="company-name"]'],
      detailLocation: ['[class*="job-dq"]', '[class*="address"]'],
      detailDesc: ['[class*="job-description"]', '[class*="job-detail"]', '[class*="description"]']
    },
    {
      key: '51job',
      name: '前程无忧',
      hostPatterns: [/51job\.com$/i],
      detailPatterns: [/jobs\.51job\.com\/[^/]+\/\d+\.html/i],
      cards: ['.joblist-item', '[class*="joblist-item"]', '[class*="job-card"]', '[class*="job-item"]'],
      title: ['.joblist-item-jobname', '.job-info.text-cut', '[class*="jobname"]', '[class*="job-name"]'],
      company: ['.joblist-item-right .company_name', '.company_name', '[class*="company-name"]', '[class*="companyName"]'],
      salary: ['.joblist-item-salary', '.joblist-item-jobinfo', '[class*="salary"]'],
      location: ['.joblist-item-area', '[class*="area"]', '[class*="location"]'],
      tags: ['.joblist-item-tags span', '[class*="tag"] span', '[class*="tag"] em'],
      detailTitle: ['.tJobName', '.job-title', '[class*="job-name"] h1', 'h1'],
      detailSalary: ['.job-money', '.sal', '[class*="salary"]'],
      detailCompany: ['.cname', '.company-name', '[class*="company-name"]'],
      detailLocation: ['.job-location', '[class*="address"]'],
      detailDesc: ['.job_msg', '.bmsg', '#jobdesc', '[class*="job-description"]', '[class*="jobDescription"]', '[class*="job-desc"]']
    },
    {
      key: 'zhaopin',
      name: '智联招聘',
      hostPatterns: [/zhaopin\.com$/i],
      detailPatterns: [/zhaopin\.com\/(?:job|jobs)\/\d+/i],
      cards: ['.job-card', '[class*="job-card"]'],
      title: ['.job-card__title-main', '.job-card__title-row', '[class*="job-card__title"]'],
      company: ['a[href*="companydetail"]', '.job-card__company-row', '.job-card__company', '[class*="company-name"] a', '[class*="company"] a', '[class*="company"]'],
      salary: ['.job-card__salary', '[class*="salary"]'],
      location: ['.job-card__info__address', '[class*="address"]', '[class*="area"]'],
      tags: ['.job-card__skill-tags .job-card__skill-tag', '.job-card__skill-tags span', '[class*="skill-tag"]', '[class*="job-card"] [class*="tag"] span'],
      detailTitle: ['.job-detail-summary__title-text', '[class*="job-detail"] h1', '[class*="job-title"]', 'h1'],
      detailSalary: ['.job-detail-summary__salary', '[class*="job-detail"] [class*="salary"]', '[class*="salary"]'],
      detailCompany: ['[class*="job-detail"] a[href*="companydetail"]', '.job-detail-summary__company', '[class*="company-name"]', 'a[href*="companydetail"]'],
      detailLocation: ['.job-detail-summary__info', '[class*="job-detail"] [class*="address"]', '[class*="job-detail"] [class*="location"]', '[class*="job-detail"] [class*="city"]', '[class*="address"]'],
      detailTags: ['[class*="job-detail"] [class*="skill"] span', '[class*="job-detail"] [class*="tag"] span', '[class*="job-detail"] [class*="label"] span'],
      detailDesc: ['.job-detail-modules__detail [class*="description"]', '.job-detail-modules__detail [class*="desc"]', '[class*="job-description"]', '[class*="job-detail"] [class*="description"]', '[class*="job-detail"] [class*="desc"]', '.job-detail-modules__detail', '[class*="job-detail"]']
    },
    {
      key: 'maimai',
      name: '脉脉',
      hostPatterns: [/maimai\.cn$/i],
      detailPatterns: [/maimai\.cn\/(?:web\/)?(?:job|jobs)\//i],
      cards: ['[class*="job-card"]', '[class*="jobCard"]', '[class*="position-card"]', '[class*="rec-card"]'],
      title: ['[class*="job-title"]', '[class*="jobName"]', '[class*="position-name"]', 'h3'],
      company: ['[class*="company"]', '[class*="corp"]', '[class*="org"]'],
      salary: ['[class*="salary"]', '[class*="money"]', '[class*="pay"]'],
      location: ['[class*="location"]', '[class*="city"]'],
      tags: ['[class*="tag"] span', '[class*="label"] span'],
      detailTitle: ['[class*="job-title"]', 'h1'],
      detailSalary: ['[class*="salary"]'],
      detailCompany: ['[class*="company"]'],
      detailLocation: ['[class*="location"]'],
      detailDesc: ['[class*="job-detail"]', '[class*="description"]', '[class*="desc"]']
    }
  ]

  var PUA_RE = /[\uE000-\uF8FF]/g
  var glyphRefs = null
  var glyphCache = {}

  function decodePuaBasic(text, keepUnknown) {
    return String(text == null ? '' : text).replace(PUA_RE, function (ch) {
      var code = ch.charCodeAt(0)
      if (code >= 0xe030 && code <= 0xe039) return String(code - 0xe030)
      if (code >= 0xee00 && code <= 0xee09) return String(code - 0xee00)
      if (code >= 0xe130 && code <= 0xe139) return String(code - 0xe130)
      return keepUnknown ? ch : ''
    })
  }

  function cleanFontFamily(fontFamily) {
    var first = String(fontFamily || '').split(',')[0] || ''
    first = first.replace(/["']/g, '').trim()
    return first || 'sans-serif'
  }

  function fontOf(el) {
    try {
      var view = el && el.ownerDocument && el.ownerDocument.defaultView
      return view && view.getComputedStyle ? view.getComputedStyle(el).fontFamily : 'sans-serif'
    } catch (e) {
      return 'sans-serif'
    }
  }

  function renderGlyph(ch, fontFamily, size) {
    try {
      if (typeof document === 'undefined' || !document.createElement) return null
      var canvas = document.createElement('canvas')
      var s = size || 32
      canvas.width = s
      canvas.height = s
      var ctx = canvas.getContext('2d')
      if (!ctx) return null
      ctx.clearRect(0, 0, s, s)
      ctx.fillStyle = '#000'
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      ctx.font = 'bold ' + s + 'px ' + cleanFontFamily(fontFamily) + ', sans-serif'
      ctx.fillText(ch, s / 2, s / 2)
      return ctx.getImageData(0, 0, s, s)
    } catch (e) {
      return null
    }
  }

  function getDigitRefs() {
    if (glyphRefs) return glyphRefs
    glyphRefs = []
    for (var n = 0; n <= 9; n++) {
      var img = renderGlyph(String(n), 'Arial', 32)
      if (img) glyphRefs.push({ digit: String(n), img: img })
    }
    return glyphRefs
  }

  function glyphSimilarity(a, b) {
    var same = 0
    var intersection = 0
    var union = 0
    var total = a.data.length / 4
    for (var i = 0; i < a.data.length; i += 4) {
      var pa = a.data[i + 3] > 40 ? 1 : 0
      var pb = b.data[i + 3] > 40 ? 1 : 0
      if (pa === pb) same++
      if (pa && pb) intersection++
      if (pa || pb) union++
    }
    var pixelMatch = same / total
    var foregroundIoU = union ? intersection / union : 1
    return pixelMatch * 0.35 + foregroundIoU * 0.65
  }

  function decodeBossFontText(text, fontFamily) {
    var raw = String(text == null ? '' : text)
    if (!/[\uE000-\uF8FF]/.test(raw)) return raw
    if (typeof document === 'undefined') return decodePuaBasic(raw, false)
    var refs = getDigitRefs()
    if (!refs.length) return decodePuaBasic(raw, false)
    var font = cleanFontFamily(fontFamily)
    var out = ''
    for (var i = 0; i < raw.length; i++) {
      var ch = raw[i]
      if (ch < '\uE000' || ch > '\uF8FF') {
        out += ch
        continue
      }
      var cacheKey = font + '|' + ch
      if (glyphCache[cacheKey] !== undefined) {
        out += glyphCache[cacheKey]
        continue
      }
      var target = renderGlyph(ch, font, 32)
      if (!target) continue
      var best = ''
      var bestScore = -1
      for (var j = 0; j < refs.length; j++) {
        var score = glyphSimilarity(target, refs[j].img)
        if (score > bestScore) {
          bestScore = score
          best = refs[j].digit
        }
      }
      var guess = bestScore >= 0.6 ? best : ''
      glyphCache[cacheKey] = guess
      out += guess || decodePuaBasic(ch, false)
    }
    return out
  }

  function compact(value) {
    return decodePuaBasic(value)
      .normalize('NFKC')
      .replace(/[\u200b-\u200d\ufeff]/g, '')
      .replace(/\u00a0/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  }

  function detectPlatform(hostname) {
    var host = compact(hostname).toLowerCase()
    for (var i = 0; i < PLATFORMS.length; i++) {
      for (var j = 0; j < PLATFORMS[i].hostPatterns.length; j++) {
        if (PLATFORMS[i].hostPatterns[j].test(host)) return PLATFORMS[i]
      }
    }
    return null
  }

  function textOf(scope, selectors, platform) {
    if (!scope || !selectors) return ''
    for (var i = 0; i < selectors.length; i++) {
      try {
        var el = scope.querySelector(selectors[i])
        if (el) {
          var raw = el.innerText || el.textContent || ''
          if (platform && platform.key === 'boss') raw = decodeBossFontText(raw, fontOf(el))
          var text = compact(raw)
          if (text) return text
        }
      } catch (e) {}
    }
    return ''
  }

  function textsOf(scope, selectors, max, platform) {
    var out = []
    if (!scope || !selectors) return out
    for (var i = 0; i < selectors.length; i++) {
      try {
        var nodes = scope.querySelectorAll(selectors[i])
        for (var j = 0; j < nodes.length; j++) {
          var raw = nodes[j].innerText || nodes[j].textContent || ''
          if (platform && platform.key === 'boss') raw = decodeBossFontText(raw, fontOf(nodes[j]))
          var text = compact(raw)
          if (text && text.length <= 40 && out.indexOf(text) === -1) out.push(text)
          if (out.length >= (max || 8)) return out
        }
      } catch (e) {}
    }
    return out
  }

  function salaryInText(text) {
    var s = compact(text).replace(/\s+/g, '')
    var m = s.match(/\d+(?:\.\d+)?[-~—–至]\d+(?:\.\d+)?(?:[kK千万元](?:·\d+薪)?(?:\/天)?|元(?:\/天|\/月)?)/)
    if (m) return m[0]
    var single = s.match(/\d+(?:\.\d+)?[kK千万元](?:·\d+薪)?/)
    return single ? single[0] : ''
  }

  function inferLocationFromLines(lines) {
    var cityPattern = /^(?:北京|上海|天津|重庆|广州|深圳|杭州|南京|苏州|成都|武汉|西安|郑州|长沙|青岛|宁波|合肥|厦门|福州|济南|无锡|东莞|佛山|珠海|沈阳|大连|哈尔滨|昆明|贵阳|南宁|南昌|太原|石家庄|长春|海口|兰州|银川|西宁|乌鲁木齐|呼和浩特|香港|澳门|台北)(?:[·\s/-]|$)/
    var list = Array.isArray(lines) ? lines : [String(lines || '')]
    for (var i = 0; i < list.length; i++) {
      var line = compact(list[i])
      if (!line || line.length > 48) continue
      if (cityPattern.test(line)) return line
    }
    for (var j = 0; j < list.length; j++) {
      var candidate = compact(list[j])
      if (/^[\u4e00-\u9fa5]{2,6}(?:·[\u4e00-\u9fa5]{1,10}){1,3}$/.test(candidate)) return candidate
    }
    return ''
  }

  function normalizeHref(href, base) {
    try {
      var url = new URL(href, base)
      if (url.protocol === 'http:' || url.protocol === 'https:') return url.href
    } catch (e) {}
    return ''
  }

  function firstLink(card, platform, base) {
    if (!card || !card.querySelectorAll) return ''
    if (card.matches && card.matches('a[href]')) {
      var own = normalizeHref(card.getAttribute('href'), base)
      if (own) return own
    }
    var anchors = Array.from(card.querySelectorAll('a[href]'))
    for (var i = 0; i < anchors.length; i++) {
      var href = normalizeHref(anchors[i].getAttribute('href'), base)
      if (!href) continue
      if (platform.detailPatterns.some(function (re) { return re.test(href) })) return href
    }
    for (var j = 0; j < anchors.length; j++) {
      var fallback = normalizeHref(anchors[j].getAttribute('href'), base)
      if (fallback) return fallback
    }
    return ''
  }

  function hashString(text) {
    var h = 2166136261
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i)
      h = Math.imul(h, 16777619)
    }
    return (h >>> 0).toString(36)
  }

  function rawLines(card, platform) {
    var raw = String((card && (card.innerText || card.textContent)) || '')
    if (platform && platform.key === 'boss') raw = decodeBossFontText(raw, fontOf(card))
    return raw.split(/\n+/).map(compact).filter(Boolean)
  }

  function titleOf(card, platform) {
    if (platform && platform.key === 'boss') {
      var candidates = platform.title || []
      for (var i = 0; i < candidates.length; i++) {
        var el = null
        try { el = card.querySelector(candidates[i]) } catch (e) {}
        if (!el) continue
        var raw = ''
        if (el.cloneNode) {
          var clone = el.cloneNode(true)
          try {
            clone.querySelectorAll('.job-salary, [class*="salary"], [class*="red"]').forEach(function (node) { node.remove() })
          } catch (e) {}
          raw = clone.textContent || ''
        } else {
          raw = el.textContent || ''
        }
        raw = decodeBossFontText(raw, fontOf(el))
        var clean = compact(raw)
        if (clean) return clean
      }
    }
    return textOf(card, platform && platform.title, platform)
  }

  function salaryOf(card, platform, lines) {
    var selectors = (platform && platform.salary) || []
    for (var i = 0; i < selectors.length; i++) {
      var el = null
      try { el = card.querySelector(selectors[i]) } catch (e) {}
      if (!el) continue
      var alt = el.getAttribute && (el.getAttribute('title') || el.getAttribute('data-salary') || el.getAttribute('data-text') || '')
      if (alt && /\d/.test(alt) && /[Kk千万元天]/.test(alt)) return compact(alt)
      var raw = el.innerText || el.textContent || ''
      if (platform.key === 'boss') raw = decodeBossFontText(raw, fontOf(el))
      var text = compact(raw)
      if (text) return text
    }
    return salaryInText((lines || []).join(' '))
  }

  function parseCard(card, platform, pageLocation) {
    if (!card) return null
    var lines = rawLines(card, platform)
    var title = titleOf(card, platform)
    if (!title && card.getAttribute) title = compact(card.getAttribute('title') || '')
    if (!title) {
      title = lines.find(function (line) {
        return line.length >= 2 && line.length <= 48 && !salaryInText(line) && !/^\d+-\d+年|本科|硕士|大专|学历不限|经验不限/.test(line)
      }) || ''
    }
    if (!title || title.length > 120) return null

    var company = textOf(card, platform.company, platform)
    if (!company && card.parentElement) company = textOf(card.parentElement, platform.company, platform)
    var salary = salaryOf(card, platform, lines)
    var location = textOf(card, platform.location, platform)
    if (!location) location = inferLocationFromLines(lines)
    if (platform.key === 'zhaopin' && company && location && company.indexOf(location) !== -1) {
      company = compact(company.replace(location, ''))
    }
    var tags = textsOf(card, platform.tags, 8, platform)
    var excluded = [title, company, location, salary]
    lines.forEach(function (line) {
      if (tags.length < 8 && line.length <= 16 && excluded.indexOf(line) === -1 && !salaryInText(line)) {
        if (tags.indexOf(line) === -1) tags.push(line)
      }
    })

    var url = firstLink(card, platform, pageLocation.href)
    var text = compact(lines.join(' ')).slice(0, 1200)
    var identity = [platform.key, url, title, company].join('|')
    return {
      id: platform.key + '-' + hashString(identity),
      platform: platform.key,
      platformName: platform.name,
      title: title,
      company: company,
      salary: salary,
      location: location,
      tags: tags.slice(0, 8),
      text: text,
      url: url,
      capturedAt: Date.now()
    }
  }

  function uniqueOutermost(nodes) {
    return nodes.filter(function (node) {
      return !nodes.some(function (other) {
        return other !== node && other.contains && other.contains(node)
      })
    })
  }

  function sectionByLabel(doc, label) {
    if (!doc || !doc.querySelectorAll) return ''
    var nodes
    try {
      nodes = Array.from(doc.querySelectorAll('h1, h2, h3, h4, div, span, p, strong'))
    } catch (e) {
      return ''
    }
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i]
      var ownText = compact(node.innerText || node.textContent || '')
      if (ownText !== label) continue
      var parent = node.parentElement
      for (var depth = 0; depth < 4 && parent; depth++) {
        var text = compact(parent.innerText || parent.textContent || '')
        if (text.length >= label.length + 20) return text.slice(0, 5000)
        parent = parent.parentElement
      }
    }
    return ''
  }

  function parseDetail(doc, platform, pageLocation) {
    var title = textOf(doc, platform.detailTitle, platform)
    if (!title) return null
    var company = textOf(doc, platform.detailCompany, platform)
    var detailSalaryEl = null
    for (var ds = 0; ds < platform.detailSalary.length; ds++) {
      try { detailSalaryEl = doc.querySelector(platform.detailSalary[ds]) } catch (e) {}
      if (detailSalaryEl) break
    }
    var salary = ''
    if (detailSalaryEl) {
      var salaryRaw = detailSalaryEl.innerText || detailSalaryEl.textContent || ''
      if (platform.key === 'boss') salaryRaw = decodeBossFontText(salaryRaw, fontOf(detailSalaryEl))
      salary = compact(salaryRaw)
    }
    if (!salary) salary = salaryInText(compact((doc.body && (doc.body.innerText || doc.body.textContent)) || ''))
    var location = textOf(doc, platform.detailLocation, platform)
    var tags = platform.detailTags ? textsOf(doc, platform.detailTags, 10, platform) : []
    var desc = textOf(doc, platform.detailDesc, platform)
    if (!desc && (platform.key === 'liepin' || platform.key === 'boss')) desc = sectionByLabel(doc, '职位描述')
    var identity = [platform.key, pageLocation.href, title, company].join('|')
    return {
      id: platform.key + '-' + hashString(identity),
      platform: platform.key,
      platformName: platform.name,
      title: compact(title),
      company: compact(company),
      salary: compact(salary),
      location: compact(location),
      tags: tags,
      text: compact(desc || (doc.body ? doc.body.textContent : '')).slice(0, 2400),
      url: pageLocation.href,
      capturedAt: Date.now(),
      fromDetail: true
    }
  }

  function mergeDetailIntoJob(job, detail) {
    if (!job || !detail) return job
    var out = Object.assign({}, job)
    if (detail.company && (!out.company || out.company.length < detail.company.length)) out.company = detail.company
    if (detail.salary && !out.salary) out.salary = detail.salary
    if (detail.location) out.location = detail.location
    var mergedTags = []
    ;(detail.tags || []).concat(out.tags || []).forEach(function (tag) {
      var clean = compact(tag)
      if (clean && mergedTags.indexOf(clean) === -1) mergedTags.push(clean)
    })
    out.tags = mergedTags.slice(0, 12)
    var detailText = compact(detail.text || '')
    var cardText = compact(out.text || '')
    out.text = compact([detailText, cardText].filter(Boolean).join(' ')).slice(0, 2400)
    return out
  }

  function scanPageWithHandles(doc, pageLocation) {
    var platform = detectPlatform(pageLocation.hostname)
    if (!platform) return { platform: null, mode: 'unsupported', items: [] }

    var path = String(pageLocation.pathname || '')
    var onDetail = platform.detailPatterns.some(function (re) { return re.test(pageLocation.href || path) })
    if (onDetail) {
      var detail = parseDetail(doc, platform, pageLocation)
      return { platform: platform, mode: 'detail', items: detail ? [{ job: detail, card: null }] : [] }
    }

    var items = []
    var seen = {}
    for (var i = 0; i < platform.cards.length; i++) {
      var found
      try {
        found = Array.from(doc.querySelectorAll(platform.cards[i]))
      } catch (e) {
        found = []
      }
      if (!found.length) continue
      var outer = uniqueOutermost(found)
      for (var j = 0; j < outer.length; j++) {
        var job = parseCard(outer[j], platform, pageLocation)
        if (!job) continue
        var key = job.url ? 'u:' + job.url : 't:' + job.title + '|' + job.company
        if (seen[key]) continue
        seen[key] = true
        items.push({ job: job, card: outer[j] })
      }
      if (items.length) break
    }

    if (!items.length) {
      var anchors = Array.from(doc.querySelectorAll('a[href]')).filter(function (a) {
        var href = normalizeHref(a.getAttribute('href'), pageLocation.href)
        return href && platform.detailPatterns.some(function (re) { return re.test(href) })
      })
      for (var k = 0; k < anchors.length; k++) {
        var card = anchors[k].closest && anchors[k].closest(platform.cards.join(','))
        if (!card) card = anchors[k].parentElement
        var fallbackJob = parseCard(card, platform, pageLocation)
        if (!fallbackJob) continue
        var fallbackKey = fallbackJob.url || (fallbackJob.title + '|' + fallbackJob.company)
        if (seen[fallbackKey]) continue
        seen[fallbackKey] = true
        items.push({ job: fallbackJob, card: card })
      }
    }

    if (!items.length) {
      var inline = parseDetail(doc, platform, pageLocation)
      if (inline) items.push({ job: inline, card: null })
    }

    return {
      platform: platform,
      mode: items.length && items[0].job.fromDetail && !items.some(function (item) { return !item.job.fromDetail }) ? 'detail' : 'list',
      items: items
    }
  }

  function scanPage(doc, pageLocation) {
    var result = scanPageWithHandles(doc, pageLocation)
    return {
      platform: result.platform,
      mode: result.mode,
      jobs: result.items.map(function (item) { return item.job })
    }
  }

  var api = {
    PLATFORMS: PLATFORMS,
    detectPlatform: detectPlatform,
    compact: compact,
    decodeBossFontText: decodeBossFontText,
    salaryInText: salaryInText,
    inferLocationFromLines: inferLocationFromLines,
    scanPage: scanPage,
    scanPageWithHandles: scanPageWithHandles,
    readDetail: parseDetail,
    mergeDetailIntoJob: mergeDetailIntoJob
  }

  root.JobMateAdapters = api
  if (typeof module !== 'undefined' && module.exports) module.exports = api
})(typeof window !== 'undefined' ? window : globalThis)
