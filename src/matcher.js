;(function (root) {
  'use strict'

  function normalize(value) {
    return String(value == null ? '' : value)
      .normalize('NFKC')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase()
  }

  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  }

  function keywordOccurs(haystack, word) {
    var needle = normalize(word)
    if (!needle) return false
    // 短英文方向词按词边界匹配，避免把 retail 等普通英文单词误认成 AI；SQL 等技能仍保留子串兼容。
    if (needle === 'ai' || needle === 'bi') {
      return new RegExp('(?:^|[^a-z0-9])' + escapeRegExp(needle) + '(?:$|[^a-z0-9])').test(haystack)
    }
    return haystack.indexOf(needle) !== -1
  }

  function toList(value) {
    if (Array.isArray(value)) {
      return value.map(function (v) { return String(v).trim() }).filter(Boolean)
    }
    return String(value == null ? '' : value)
      .split(/[,，\n;；]+/)
      .map(function (v) { return v.trim() })
      .filter(Boolean)
  }

  function unique(values) {
    var seen = {}
    return values.filter(function (v) {
      if (!v || seen[v]) return false
      seen[v] = true
      return true
    })
  }

  function findSalaryText(value) {
    var text = String(value == null ? '' : value).normalize('NFKC').replace(/\s+/g, '')
    var patterns = [
      /\d+(?:\.\d+)?[-~—–至]\d+(?:\.\d+)?(?:[kK千万元])(?:·\d+薪)?(?:\/天)?/,
      /\d+(?:\.\d+)?[-~—–至]\d+(?:\.\d+)?元(?:\/天|\/月)?/,
      /\d+(?:\.\d+)?[kK千万元](?:·\d+薪)?/,
      /面议/
    ]
    for (var i = 0; i < patterns.length; i++) {
      var m = text.match(patterns[i])
      if (m) return m[0]
    }
    return ''
  }

  function parseSalary(value) {
    var text = normalize(value).replace(/\s+/g, '')
    if (!text || /面议/.test(text)) return null

    var perDay = /元\/天|\/天|每天/.test(text)
    var perMonthYuan = /元\/月/.test(text)
    var head = text.split(/[·•]/)[0]
    var m = head.match(/(\d+(?:\.\d+)?)\s*[k千万元]?\s*[-~—–至]\s*(\d+(?:\.\d+)?)/)
    var min
    var max

    if (m) {
      min = parseFloat(m[1])
      max = parseFloat(m[2])
    } else {
      var single = head.match(/(\d+(?:\.\d+)?)/)
      if (!single) return null
      min = max = parseFloat(single[1])
    }
    if (!isFinite(min) || !isFinite(max)) return null
    if (max < min) {
      var swap = min
      min = max
      max = swap
    }

    if (perDay) {
      min = (min * 21.75) / 1000
      max = (max * 21.75) / 1000
    } else if (/万/.test(head)) {
      min *= 10
      max *= 10
    } else if (perMonthYuan || (/元/.test(head) && !/[k千]/.test(head))) {
      min /= 1000
      max /= 1000
    }

    return { min: min, max: max, raw: String(value) }
  }

  function hitKeywords(text, keywords) {
    var haystack = normalize(text)
    return unique(toList(keywords).filter(function (word) {
      return keywordOccurs(haystack, word)
    }))
  }

  function analyzeCompany(job) {
    var companyText = normalize([job.company, (job.tags || []).join(' '), job.text || ''].join(' '))
    var ownership = 'unknown'
    var ownershipLabel = '企业性质未知'
    var evidence = []
    var ownershipPatterns = [
      ['central_soe', '央企', /央企|中央企业|中央直属|国资委直属|国央企/],
      ['soe', '国企', /国企|国有企业|国有控股|国有独资|国资背景|省属国企|市属国企/],
      ['jv', '合资', /中外合资|合资企业|合资公司|合资/],
      ['foreign', '外企', /外商独资|外资企业|外资公司|外企|欧美外企|日资企业|日企|韩资企业|韩企/],
      ['private', '民营/其他', /民营|民企|私营企业|私营公司|私营/]
    ]
    for (var i = 0; i < ownershipPatterns.length; i++) {
      var om = companyText.match(ownershipPatterns[i][2])
      if (om) {
        ownership = ownershipPatterns[i][0]
        ownershipLabel = ownershipPatterns[i][1]
        evidence.push(om[0])
        break
      }
    }

    var size = 'unknown'
    var sizeLabel = '规模未知'
    var sizePatterns = [
      ['micro', '微型（<20人）', /少于15人|0-20人|10人以下|20人以下|1-20人|10-20人|少于20人/],
      ['small', '小型（20-99人）', /20-99人|20-50人|50-99人|50-100人|15-50人|30-60人/],
      ['medium', '中型（100-999人）', /100-499人|300-499人|150-500人|50-150人|100-1000人|100-999人|500-999人|500-1000人/],
      ['large', '大型（1000人以上）', /1000-9999人|10000人以上|1000人以上|5000-10000人|2000人以上|500-2000人|万人以上/]
    ]
    // 从大型到小型匹配，避免 “500-999人” 同时命中较小的数字范围。
    for (var j = sizePatterns.length - 1; j >= 0; j--) {
      var sm = companyText.match(sizePatterns[j][2])
      if (sm) {
        size = sizePatterns[j][0]
        sizeLabel = sizePatterns[j][1]
        evidence.push(sm[0])
        break
      }
    }

    return {
      ownership: ownership,
      ownershipLabel: ownershipLabel,
      size: size,
      sizeLabel: sizeLabel,
      knownOwnership: ownership !== 'unknown',
      knownSize: size !== 'unknown',
      evidence: unique(evidence),
      allowed: true
    }
  }

  function analyzeFreshness(job, staleDays) {
    var text = normalize([job.title, job.company, (job.tags || []).join(' '), job.text || ''].join(' '))
    var threshold = Math.max(3, Number(staleDays) || 14)
    var result = {
      level: 'unknown',
      score: 20,
      activeDays: null,
      postedDays: null,
      closed: false,
      signals: [],
      warnings: []
    }

    if (/职位已下线|该职位已下线|已下线|停止招聘|暂停招聘|已招满|招聘结束|职位已关闭|该岗位已关闭|不再招聘/.test(text)) {
      result.closed = true
      result.level = 'closed'
      result.score = 100
      result.signals.push('页面出现已下线/停止招聘/已招满等明确信号')
      result.warnings.push('疑似僵尸/关闭岗位：页面文字显示已下线、停止招聘或已招满')
      return result
    }

    var active = null
    var m
    if (/刚刚活跃|今日活跃|今天活跃|刚刚在线|当前在线|在线/.test(text)) active = 0
    else if ((m = text.match(/(\d+)\s*(?:天|日|周|个月|月)前活跃/))) {
      var n = parseFloat(m[1])
      if (/周前/.test(m[0])) n *= 7
      if (/个月前|月前/.test(m[0])) n *= 30
      active = n
    } else if ((m = text.match(/(\d+)\s*(?:天|日)内活跃/))) active = parseFloat(m[1])
    else if ((m = text.match(/(\d+)\s*周内活跃/))) active = parseFloat(m[1]) * 7
    else if (/本周活跃/.test(text)) active = 7
    else if ((m = text.match(/(\d+)\s*月内活跃/))) active = parseFloat(m[1]) * 30
    else if (/本月活跃/.test(text)) active = 30
    else if (/近半年|半年内|半年前活跃/.test(text)) active = 180
    else if ((m = text.match(/(\d+)\s*年内活跃/))) active = parseFloat(m[1]) * 365
    else if (/一年前活跃|年前活跃/.test(text)) active = 365

    var posted = null
    if (/刚刚发布|刚刚更新|今天发布|今日发布|今天更新/.test(text)) posted = 0
    else if ((m = text.match(/(\d+)\s*(?:天|日|周|个月|月)前(?:发布|更新|刊登)/))) {
      var p = parseFloat(m[1])
      if (/周前/.test(m[0])) p *= 7
      if (/个月前|月前/.test(m[0])) p *= 30
      posted = p
    }

    if (active !== null) {
      result.activeDays = active
      result.signals.push(active === 0 ? 'HR 刚刚/今日活跃' : 'HR 约 ' + active + ' 天前仍活跃')
    }
    if (posted !== null) {
      result.postedDays = posted
      result.signals.push(posted === 0 ? '职位刚刚/今日发布' : '职位约 ' + posted + ' 天前发布')
    }

    var risk = 20
    if (active !== null) {
      if (active > threshold * 2) {
        risk = Math.max(risk, 90)
        result.level = 'high'
        result.warnings.push('疑似僵尸岗位：HR 超过 ' + Math.round(threshold * 2) + ' 天未活跃')
      } else if (active > threshold) {
        risk = Math.max(risk, 70)
        result.level = 'high'
        result.warnings.push('疑似僵尸岗位：HR 最近活跃距今约 ' + active + ' 天，超过 ' + threshold + ' 天阈值')
      } else if (active > Math.max(3, Math.floor(threshold / 2))) {
        risk = Math.max(risk, 42)
        if (result.level !== 'high') result.level = 'medium'
        result.warnings.push('活跃度偏低：HR 约 ' + active + ' 天前活跃')
      } else {
        risk = Math.min(risk, 5)
        result.level = 'fresh'
      }
    }
    if (posted !== null) {
      if (posted > Math.max(30, threshold * 2)) {
        risk = Math.max(risk, 88)
        result.level = 'high'
        result.warnings.push('疑似僵尸岗位：职位已发布约 ' + posted + ' 天')
      } else if (posted > threshold) {
        risk = Math.max(risk, 68)
        result.level = 'high'
        result.warnings.push('职位发布时间较早：约 ' + posted + ' 天前')
      } else if (posted > Math.ceil(threshold / 2)) {
        risk = Math.max(risk, 38)
        if (result.level !== 'high') result.level = 'medium'
        result.warnings.push('职位发布时间偏久：约 ' + posted + ' 天前')
      } else {
        risk = Math.min(risk, 5)
        if (result.level !== 'medium') result.level = 'fresh'
      }
    }
    if (/长期有效|长期招聘|常年招聘|长期急招/.test(text)) {
      risk = Math.max(risk, 35)
      if (result.level !== 'high' && result.level !== 'medium') result.level = 'medium'
      result.signals.push('页面标注长期招聘/长期有效')
      result.warnings.push('活跃时间不明确：页面标注长期招聘/长期有效')
    }
    if (active === null && posted === null && result.level !== 'medium') {
      result.level = 'unknown'
      risk = Math.max(risk, 20)
    }
    result.score = Math.min(100, Math.round(risk))
    return result
  }

  function evaluate(job, track, profileSummary, options) {
    var t = track || {}
    var title = String(job.title || '')
    var company = String(job.company || '')
    var location = String(job.location || '')
    var tags = (job.tags || []).join(' ')
    var salaryText = String(job.salary || findSalaryText(job.text || '') || '')
    var body = String(job.text || '')
    var titleZone = normalize([title, tags].join(' '))
    var bodyZone = normalize(body)
    var companyZone = normalize([title, company, tags].join(' '))
    // 本地技能命中只看岗位自身文本；候选人摘要只作为可选 AI 精排的参考，不能给每个岗位无差别加分。
    var allZone = normalize([title, company, salaryText, location, tags, body].join(' '))

    var positives = []
    var warnings = []
    var score = 0

    var must = toList(t.mustKeywords)
    var titleMustHits = unique(must.filter(function (word) {
      return keywordOccurs(titleZone, word)
    }))
    var bodyOnlyHits = unique(must.filter(function (word) {
      return !keywordOccurs(titleZone, word) && keywordOccurs(bodyZone, word)
    }))
    var bodyMatched = !titleMustHits.length && bodyOnlyHits.length >= 1
    var directionMatched = !must.length || titleMustHits.length > 0 || bodyMatched
    var potentialHits = hitKeywords(titleZone, t.potentialKeywords)
    if (titleMustHits.length || bodyMatched) {
      score += 32
      positives.push((bodyMatched ? '方向命中（详情）：' : '方向命中：') +
        (titleMustHits.length ? titleMustHits : bodyOnlyHits).slice(0, 3).join('、'))
    } else if (must.length) {
      warnings.push('岗位名/详情未命中当前方向关键词')
    }

    var skillHits = hitKeywords(allZone, t.positiveSkills)
    if (skillHits.length) {
      score += Math.min(24, skillHits.length * 4)
      positives.push('能力相关：' + skillHits.slice(0, 4).join('、'))
    }

    var cities = toList(t.cities)
    if (cities.length && location) {
      var cityHits = cities.filter(function (city) {
        return normalize(location).indexOf(normalize(city)) !== -1
      })
      if (cityHits.length) {
        score += 10
        positives.push('城市符合：' + cityHits[0])
      } else {
        warnings.push('城市不在优先列表（不加分，不扣分）：' + location)
      }
    }

    var wantedMin = Number(t.salaryMin) || 0
    var wantedMax = Number(t.salaryMax) || 0
    var salary = parseSalary(salaryText)
    var salaryAllowed = true
    if (salary && (wantedMin > 0 || wantedMax > 0)) {
      if (wantedMin > 0 && salary.max < wantedMin) {
        score -= 16
        warnings.push('薪资上限低于期望：' + salaryText)
        salaryAllowed = false
      } else if (wantedMax > 0 && salary.min > wantedMax) {
        score -= 14
        warnings.push('薪资范围高于你的上限：' + salaryText + '，自动巡航将跳过')
        salaryAllowed = false
      } else {
        score += 12
        positives.push('薪资区间有交集：' + salaryText)
      }
    } else if ((wantedMin > 0 || wantedMax > 0) && !salary) {
      warnings.push('薪资未知或无法解析')
    }

    var experienceText = normalize([title, tags, body].join(' '))
    if (/应届|经验不限|1年以内|无经验/.test(experienceText)) {
      score += 6
      positives.push('经验门槛较友好')
    } else if (/1-3年|一到三年/.test(experienceText)) {
      score += 3
      positives.push('经验要求 1-3 年')
    } else if (/3-5年|三到五年/.test(experienceText)) {
      warnings.push('经验要求偏高（3-5年，可能为复制模板，仅提示不扣分）')
    } else if (/5-10年|5年以上|10年以上/.test(experienceText)) {
      score -= 4
      warnings.push('经验要求偏高（5年以上，可能为复制模板，仅小幅降分）')
    }
    if (/资深|高级|主管|总监|负责人|专家/.test(title)) {
      score -= 2
      warnings.push('标题偏资深或管理（可能为模板文案，仅微幅降分）')
    }

    var titleExcludes = hitKeywords(companyZone, t.excludeKeywords)
    if (titleExcludes.length) {
      score -= 34
      warnings.push('命中排除词：' + titleExcludes.slice(0, 3).join('、'))
    }
    var jdExcludes = hitKeywords(body, t.excludeInJd)
    if (jdExcludes.length) {
      score -= 12
      warnings.push('JD 含风险词：' + jdExcludes.slice(0, 3).join('、'))
    }

    var zombie = analyzeFreshness(job, options && options.staleDays)
    if (zombie.level === 'closed' || zombie.level === 'high') {
      score -= 22
      warnings.push.apply(warnings, zombie.warnings)
    } else if (zombie.level === 'medium') {
      score -= 8
      warnings.push.apply(warnings, zombie.warnings)
    }

    var companyInfo = analyzeCompany(job)
    var cf = options && options.companyPreferences
    if (cf) {
      if (companyInfo.knownOwnership && cf.ownership && cf.ownership[companyInfo.ownership] === false) {
        companyInfo.allowed = false
        score -= 28
        warnings.push('企业性质不在筛选范围：' + companyInfo.ownershipLabel)
      } else if (!companyInfo.knownOwnership && cf.allowUnknown === false) {
        companyInfo.allowed = false
        score -= 18
        warnings.push('页面未显示企业性质，且已关闭“保留未知企业”')
      }
      if (companyInfo.knownSize && cf.sizes && cf.sizes[companyInfo.size] === false) {
        companyInfo.allowed = false
        score -= 22
        warnings.push('企业规模不在筛选范围：' + companyInfo.sizeLabel)
      } else if (!companyInfo.knownSize && cf.allowUnknown === false) {
        companyInfo.allowed = false
        score -= 12
        warnings.push('页面未显示企业规模，且已关闭“保留未知企业”')
      }
    }

    score = Math.max(0, Math.min(100, Math.round(score)))
    var verdict = score >= 75 ? '优先投' : score >= 55 ? '可考虑' : score >= 35 ? '备选' : '不匹配'
    return {
      score: score,
      verdict: verdict,
      directionMatched: directionMatched,
      directionPotential: directionMatched || potentialHits.length > 0 || skillHits.length > 0,
      positives: unique(positives),
      warnings: unique(warnings),
      salary: salary,
      salaryAllowed: salaryAllowed,
      zombie: zombie,
      company: companyInfo,
      exclusionHits: {
        title: unique(titleExcludes),
        jd: unique(jdExcludes)
      }
    }
  }

  function greetingFor(job, track) {
    var template = String((track && track.greetingTemplate) || '').trim()
    if (!template) template = '您好，看到贵司的{title}，我的经历与该岗位较为相关，期待进一步沟通，谢谢！'
    return template
      .replace(/\{title\}/g, String(job.title || '该岗位'))
      .replace(/\{company\}/g, String(job.company || '贵司'))
  }

  function autoGreetingFor(job, mode, track) {
    if (mode !== 'custom') return ''
    return greetingFor(job, track)
  }

  var api = {
    normalize: normalize,
    toList: toList,
    findSalaryText: findSalaryText,
    parseSalary: parseSalary,
    hitKeywords: hitKeywords,
    analyzeCompany: analyzeCompany,
    analyzeFreshness: analyzeFreshness,
    evaluate: evaluate,
    greetingFor: greetingFor,
    autoGreetingFor: autoGreetingFor
  }

  root.JobMateMatcher = api
  if (typeof module !== 'undefined' && module.exports) module.exports = api
})(typeof window !== 'undefined' ? window : globalThis)
