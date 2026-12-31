;(function (root) {
  'use strict'

  var REQUIREMENT_GROUPS = [
    {
      key: 'data_analysis',
      label: '数据分析',
      pattern: /数据分析|业务分析|经营分析|商业分析/,
      evidencePattern: /数据分析|业务分析|经营分析|商业分析|数据清洗|数据建模|主题建模|情感分析|统计分析|用户分析|社会调查|指标体系|规则评分|评估标准|可视化/
    },
    { key: 'sql', label: 'SQL', pattern: /\b(?:sql|mysql|postgresql)\b/i },
    { key: 'excel', label: 'Excel', pattern: /\bexcel\b|数据透视表/i },
    { key: 'powerbi', label: 'Power BI', pattern: /\bpower\s*bi\b/i },
    { key: 'tableau', label: 'Tableau', pattern: /\btableau\b/i },
    { key: 'python', label: 'Python', pattern: /\bpython\b/i },
    { key: 'pandas', label: 'Pandas', pattern: /\bpandas\b/i },
    { key: 'spss', label: 'SPSS', pattern: /\bspss\b/i },
    {
      key: 'data_cleaning',
      label: '数据清洗',
      pattern: /数据清洗|数据整理|数据预处理/,
      evidencePattern: /数据清洗|清洗|去重|停用词|数据预处理|格式清洗/
    },
    {
      key: 'visualization',
      label: '数据可视化',
      pattern: /数据可视化|可视化|看板|dashboard/i,
      evidencePattern: /数据可视化|可视化|看板|dashboard|matplotlib|seaborn|wordcloud/i
    },
    {
      key: 'reporting',
      label: '数据报表',
      pattern: /数据报表|销售报表|经营报表|指标体系|报表/,
      evidencePattern: /数据报表|销售报表|经营报表|指标体系|报表|数据透视表|可视化看板|统计表/
    },
    {
      key: 'text_mining',
      label: '文本挖掘',
      pattern: /文本挖掘|文本分析|文本数据/,
      evidencePattern: /文本挖掘|文本分析|文本数据|主题建模|lda|jieba|snownlp|情感分析/i
    },
    { key: 'topic_model', label: '主题模型', pattern: /\blda\b|主题模型/ },
    { key: 'sentiment', label: '情感分析', pattern: /情感分析/ },
    { key: 'interview', label: '用户访谈', pattern: /用户访谈|深度访谈|访谈/ },
    { key: 'questionnaire', label: '问卷', pattern: /问卷/ },
    { key: 'usability', label: '可用性测试', pattern: /可用性测试|可用性研究/ },
    {
      key: 'user_research',
      label: '用户研究',
      pattern: /用户研究|用户洞察|用户调研|用研/,
      evidencePattern: /用户研究|用户洞察|用户调研|用研|用户分析|社会调查研究|访谈|问卷/
    },
    {
      key: 'content_analysis',
      label: '内容分析',
      pattern: /内容分析|内容研究|文本编码/,
      evidencePattern: /内容分析|内容研究|文本编码|主题建模|文本挖掘|用户需求分析|内容洞察/
    },
    {
      key: 'research_report',
      label: '研究报告',
      pattern: /研究报告|研究结论|洞察报告/,
      evidencePattern: /研究报告|研究结论|洞察报告|报告撰写|需求框架|分析流程|结论/
    },
    { key: 'amazon_ops', label: '亚马逊运营', pattern: /亚马逊运营|跨境电商运营|店铺运营|listing/i },
    { key: 'ads', label: '广告投放', pattern: /广告投放|站内广告|站内推广|\bcpc\b|\bacos\b/i },
    { key: 'inventory', label: '库存分析', pattern: /库存分析|库存周转|库存管理/ },
    { key: 'english', label: '英语能力', pattern: /英语(?:四级|六级|读写|沟通|能力)|cet-?[46]|雅思|托福/i },
    {
      key: 'ai_workflow',
      label: '智能体工作流',
      pattern: /智能体|\bagent\b|ai工作流|工作流/,
      evidencePattern: /智能体|\bagent\b|ai工作流|工作流|prompt\s*&\s*workflow|技能规范|插件制作/i
    },
    { key: 'prompt', label: '提示词', pattern: /提示词|\bprompt\b/i },
    { key: 'rag', label: 'RAG', pattern: /\brag\b|知识库/ },
    {
      key: 'evaluation',
      label: '模型评测',
      pattern: /模型评测|人工评估|效果评估|评测/,
      evidencePattern: /模型评测|人工评估|效果评估|评测|评估标准|rubric|加权评分|阈值门控|正反例|边界测试|回归测试|自动化测试/i
    },
    {
      key: 'statistics',
      label: '统计分析',
      pattern: /统计分析|统计建模|定量分析|统计学(?!专业)/,
      evidencePattern: /统计分析|统计表|spss|lda|主题建模|情感分析|scikit-learn|numpy|问卷|社会调查/i
    }
  ]

  var MAJOR_GROUPS = [
    { key: 'major_computer', label: '计算机类', pattern: /计算机|软件工程|人工智能|网络工程|信息工程|数据科学/ },
    { key: 'major_math', label: '数学统计类', pattern: /数学|统计|应用统计/ },
    { key: 'major_econ', label: '经济金融财会类', pattern: /经济|金融|财政|会计|财务/ },
    { key: 'major_business', label: '管理商科类', pattern: /工商管理|市场营销|电子商务|国际贸易|管理科学/ },
    { key: 'major_humanities', label: '人文社科类', pattern: /中文|汉语言|新闻传播|历史|考古|文博|博物馆|文化遗产/ },
    { key: 'major_language', label: '外语类', pattern: /英语|商务英语|翻译/ },
    { key: 'major_psych', label: '心理教育类', pattern: /心理学|教育学/ }
  ]

  var PREFERRED_RE = /优先|加分|更佳|尤佳|best|欢迎|有.{0,16}(?:者|经验)?优先|相关专业优先/i
  var HARD_RE = /必须|仅限|只招|只接受|限.{0,12}(?:专业|学历|本科|硕士|博士)|须(?:具备|持有|通过|为|有)|要求.{0,18}(?:专业|学历|证书|经验|熟悉|掌握)|需(?:具备|持有|通过|为|有)/i
  var SOFT_RE = /沟通(?:能力|表达)?|学习能力|责任心|责任感|抗压|工作压力|积极主动|团队合作|执行力|逻辑思维|细致|耐心|自驱力|热爱|兴趣浓厚|服务意识|职业道德|亲和力/
  var FULL_TIME_RE = /统招|全日制/
  var NON_FULL_TIME_RE = /非全日制|自考|成人本科|成人教育|函授|网络教育/

  function normalize(value) {
    return String(value == null ? '' : value).normalize('NFKC').replace(/\s+/g, ' ').trim()
  }

  function matchedGroups(text, groups, evidenceMode) {
    return (groups || REQUIREMENT_GROUPS).filter(function (group) {
      return (evidenceMode && group.evidencePattern ? group.evidencePattern : group.pattern).test(text)
    })
  }

  function parseYears(value) {
    if (value === '' || value === null || value === undefined) return null
    var n = Number(value)
    return Number.isFinite(n) && n >= 0 ? Math.min(40, n) : null
  }

  function minimumRequiredYears(text) {
    if (/经验不限|无经验|应届|在校|1年以内/.test(text)) return 0
    var range = text.match(/(\d+)\s*[-–—~至到]\s*(\d+)\s*年/)
    if (range) return Number(range[1])
    var above = text.match(/(\d+)\s*年(?:以上|及以上|\+)/)
    if (above) return Number(above[1])
    return null
  }

  function degreeValue(value) {
    var text = normalize(value)
    if (/博士/.test(text)) return 4
    if (/硕士|研究生/.test(text)) return 3
    if (/本科|学士/.test(text)) return 2
    if (/大专|专科/.test(text)) return 1
    return null
  }

  function degreeLevel(text) {
    return degreeValue(text)
  }

  function requiredDegree(text) {
    if (/博士/.test(text)) return { level: 4, label: '博士' }
    if (/硕士|研究生/.test(text)) return { level: 3, label: '硕士' }
    if (/本科|学士/.test(text)) return { level: 2, label: '本科' }
    return null
  }

  function sectionMode(heading) {
    if (/加分项|优先条件/.test(heading)) return 'preferred'
    if (/任职要求|任职资格|岗位要求|职位要求|任职条件|我们希望你/.test(heading)) return 'requirements'
    if (/岗位职责|工作职责|职位描述|工作内容|岗位内容|你将负责/.test(heading)) return 'duties'
    if (/福利待遇|薪资待遇|我们提供/.test(heading)) return 'benefits'
    return 'unknown'
  }

  function jobSections(text) {
    var raw = normalize(text)
    var headingRe = /【?\s*(岗位职责|工作职责|职位描述|工作内容|岗位内容|任职要求|任职资格|岗位要求|职位要求|任职条件|我们希望你|加分项|优先条件|福利待遇|薪资待遇|我们提供)\s*】?[:：]?/g
    var matches = []
    var match
    while ((match = headingRe.exec(raw))) matches.push({ heading: match[1], start: match.index, end: headingRe.lastIndex })
    if (!matches.length) return [{ mode: 'unknown', text: raw }]
    return matches.map(function (item, index) {
      return {
        mode: sectionMode(item.heading),
        text: raw.slice(item.end, index + 1 < matches.length ? matches[index + 1].start : raw.length).trim()
      }
    })
  }

  function splitClauses(text) {
    return normalize(text)
      .split(/\n|[。；;]+|(?=\d+[.、])|[,，]+/)
      .map(function (part) { return part.replace(/^\d+[.、]\s*/, '').trim() })
      .filter(Boolean)
  }

  function classifyClause(clause, mode) {
    if (!clause) return 'ignore'
    if (mode === 'duties' || mode === 'benefits') return 'ignore'
    if (PREFERRED_RE.test(clause) || mode === 'preferred') return 'preferred'
    if (SOFT_RE.test(clause) && !matchedGroups(clause).length && !requiredDegree(clause) && !minimumRequiredYears(clause)) return 'soft'
    if (HARD_RE.test(clause)) return 'hard'
    if (mode === 'requirements') {
      if (requiredDegree(clause) || /英语四级|英语六级|cet-?[46]|雅思|托福/i.test(clause)) return 'hard'
      var years = minimumRequiredYears(clause)
      if (years !== null && years >= 2) return 'hard'
      return 'core'
    }
    var bareYears = minimumRequiredYears(clause)
    if (bareYears !== null && bareYears >= 2) return 'hard'
    if (requiredDegree(clause) || /英语四级|英语六级|cet-?[46]|雅思|托福/i.test(clause)) return 'hard'
    return matchedGroups(clause).length ? 'core' : 'ignore'
  }

  function strengthRank(value) {
    return { hard: 4, core: 3, preferred: 2, soft: 1, ignore: 0 }[value] || 0
  }

  function extractRequirements(job) {
    var out = {}
    var clauses = []
    jobSections(job && job.text).forEach(function (section) {
      splitClauses(section.text).forEach(function (clause) {
        var strength = classifyClause(clause, section.mode)
        clauses.push({ text: clause, mode: section.mode, strength: strength })
        if (strength === 'ignore' || strength === 'soft') return
        matchedGroups(clause).forEach(function (group) {
          var current = out[group.key]
          if (!current || strengthRank(strength) > strengthRank(current.strength)) {
            out[group.key] = { key: group.key, label: group.label, strength: strength, evidence: clause }
          }
        })
      })
    })
    ;(Array.isArray(job && job.tags) ? job.tags : []).forEach(function (tag) {
      var text = normalize(tag)
      if (!text) return
      var strength = classifyClause(text, 'unknown')
      clauses.push({ text: text, mode: 'tag', strength: strength })
      matchedGroups(text).forEach(function (group) {
        if (!out[group.key]) out[group.key] = { key: group.key, label: group.label, strength: strength === 'hard' ? 'hard' : 'core', evidence: text }
      })
    })
    return { requirements: Object.keys(out).map(function (key) { return out[key] }), clauses: clauses }
  }

  function extractBackground(job, clauses) {
    var text = normalize(job && job.text)
    if (/专业不限/.test(text)) return []
    var out = {}
    clauses.forEach(function (clause) {
      if (!clause.text.includes('专业')) return
      var majors = matchedGroups(clause.text, MAJOR_GROUPS)
      if (!majors.length) return
      var explicitHard = HARD_RE.test(clause.text) || /限.{0,16}专业/.test(clause.text)
      var strength = clause.strength === 'preferred' ? 'preferred' : (explicitHard ? 'hard' : (clause.mode === 'requirements' ? 'core' : 'ignore'))
      if (strength === 'ignore') return
      majors.forEach(function (group) {
        if (!out[group.key] || strengthRank(strength) > strengthRank(out[group.key].strength)) {
          out[group.key] = { key: group.key, label: group.label, strength: strength, evidence: clause.text }
        }
      })
    })
    return Object.keys(out).map(function (key) { return out[key] })
  }

  function evaluate(job, evidenceText, options) {
    var evidence = normalize(evidenceText)
    var cfg = options || {}
    if (!evidence) {
      return {
        available: false,
        score: null,
        level: 'unknown',
        label: '待填简历证据',
        requirements: [],
        matched: [],
        missing: [],
        preferredMissing: [],
        blockers: [],
        risks: [],
        softIgnored: [],
        summary: '当前子方向没有简历定位摘要，无法判断资格适配度。'
      }
    }

    var extracted = extractRequirements(job)
    var requirements = extracted.requirements
    var evidenceGroups = matchedGroups(evidence, REQUIREMENT_GROUPS, true)
    var evidenceKeys = {}
    evidenceGroups.forEach(function (group) { evidenceKeys[group.key] = true })
    var evidenceMajors = matchedGroups(normalize(cfg.resumeMajors), MAJOR_GROUPS)
    var evidenceMajorKeys = {}
    evidenceMajors.forEach(function (group) { evidenceMajorKeys[group.key] = true })
    var blockers = []
    var risks = []
    var matched = []
    var missing = []
    var preferredMissing = []

    requirements.forEach(function (req) {
      if (evidenceKeys[req.key]) {
        matched.push(req.label)
      } else if (req.strength === 'preferred') {
        preferredMissing.push(req.label)
      } else {
        missing.push(req.label)
        if (req.strength === 'hard') blockers.push('明确要求“' + req.label + '”，当前摘要没有对应证据')
      }
    })

    var background = extractBackground(job, extracted.clauses)
    background.forEach(function (req) {
      if (evidenceMajorKeys[req.key]) {
        matched.push(req.label)
      } else if (req.strength === 'preferred') {
        preferredMissing.push(req.label)
      } else {
        missing.push(req.label)
        if (req.strength === 'hard') {
          if (evidenceMajors.length) blockers.push('岗位明确限制' + req.label + '，当前填写专业不在对应类别')
          else risks.push('岗位明确限制' + req.label + '，但尚未填写专业信息')
        } else {
          risks.push('岗位提到' + req.label + '专业要求，未明确写“仅限”，建议人工核对')
        }
      }
    })

    var requiredYears = null
    var yearsPreferred = false
    extracted.clauses.forEach(function (clause) {
      var years = minimumRequiredYears(clause.text)
      if (years === null) return
      if (requiredYears === null || years > requiredYears) {
        requiredYears = years
        yearsPreferred = clause.strength === 'preferred'
      }
    })
    var ownYears = parseYears(cfg.resumeYears)
    if (requiredYears !== null && ownYears !== null && requiredYears > ownYears + 0.5) {
      var yearGap = '岗位最低约 ' + requiredYears + ' 年经验，当前简历填写 ' + ownYears + ' 年'
      if (yearsPreferred || requiredYears < 2) risks.push(yearGap)
      else blockers.push(yearGap)
    }

    var structuredDegree = degreeValue(cfg.resumeDegree)
    var candidateDegree = structuredDegree !== null ? structuredDegree : degreeLevel(evidence)
    var degreeRequirements = extracted.clauses.filter(function (clause) { return clause.strength !== 'preferred' && requiredDegree(clause.text) })
    var maxDegree = null
    degreeRequirements.forEach(function (clause) {
      var req = requiredDegree(clause.text)
      if (req && (maxDegree === null || req.level > maxDegree.level)) maxDegree = req
    })
    if (maxDegree) {
      if (candidateDegree !== null && candidateDegree < maxDegree.level) blockers.push('岗位要求' + maxDegree.label + '，当前填写学历不足')
      else if (candidateDegree === null) risks.push('岗位写着' + maxDegree.label + '，尚未填写学历信息')
    }

    var fullTimeClauses = extracted.clauses.filter(function (clause) { return FULL_TIME_RE.test(clause.text) })
    if (fullTimeClauses.length) {
      var preferredFullTime = fullTimeClauses.every(function (clause) { return clause.strength === 'preferred' })
      var eduType = normalize(cfg.resumeEducationType)
      var nonFullTime = NON_FULL_TIME_RE.test(eduType || evidence)
      var fullTime = /统招|全日制/.test(eduType) && !NON_FULL_TIME_RE.test(eduType) || (eduType !== '非全日制' && FULL_TIME_RE.test(evidence))
      if (preferredFullTime) {
        if (!fullTime) preferredMissing.push('统招全日制')
      } else if (nonFullTime) {
        blockers.push('岗位要求统招全日制，当前填写为非全日制学历')
      } else if (!fullTime) {
        risks.push('岗位要求统招全日制，尚未确认当前学历形式')
      }
    }

    var scored = requirements.filter(function (req) { return req.strength === 'hard' || req.strength === 'core' })
    var backgroundCore = background.filter(function (req) { return req.strength === 'hard' || req.strength === 'core' })
    var scoredLabels = scored.map(function (req) { return req.label }).concat(backgroundCore.map(function (req) { return req.label }))
    var matchedScored = scoredLabels.filter(function (label) { return matched.includes(label) })
    var score = scoredLabels.length ? Math.round((matchedScored.length / scoredLabels.length) * 100) : null
    var level = 'unknown'
    var label = scoredLabels.length ? '证据不足' : '要求较宽泛'
    if (blockers.length) {
      level = 'blocked'
      label = '硬性不符'
    } else if (score !== null) {
      if (matchedScored.length >= 2 && score >= 80) {
        level = 'strong'
        label = '适配较强'
      } else if (matchedScored.length >= 1 && score >= 65) {
        level = 'good'
        label = '可以尝试'
      } else if (score >= 45) {
        level = 'exploratory'
        label = '缺口明显'
      } else {
        level = 'gap'
        label = '暂不建议'
      }
    } else if (matched.length) {
      level = 'good'
      label = '有相关证据'
      score = 70
    } else if (preferredMissing.length) {
      label = '仅偏好项'
    }

    var summaryParts = []
    if (matched.length) summaryParts.push('已具备证据：' + matched.slice(0, 4).join('、'))
    if (missing.length) summaryParts.push('摘要未见：' + missing.slice(0, 4).join('、'))
    if (preferredMissing.length) summaryParts.push('加分项未见：' + preferredMissing.slice(0, 3).join('、'))
    if (!summaryParts.length) summaryParts.push('没有识别到明确的硬条件或核心要求，宽泛素质不扣分')
    return {
      available: true,
      score: score,
      level: level,
      label: label,
      requirements: requirements.concat(background),
      matched: matched,
      missing: missing,
      preferredMissing: preferredMissing,
      blockers: blockers,
      risks: risks,
      softIgnored: extracted.clauses.filter(function (clause) { return clause.strength === 'soft' }).map(function (clause) { return clause.text }),
      summary: summaryParts.join('；'),
      requiredYears: requiredYears,
      resumeYears: ownYears
    }
  }

  function gateReason(fit, cfg) {
    var conf = cfg || {}
    if (!conf.resumeFitEnabled || !fit || !fit.available) return ''
    if (fit.blockers && fit.blockers.length) return 'resume_blocker:' + fit.blockers[0]
    var min = Math.max(0, Math.min(100, Math.round(Number(conf.resumeMinScore) || 55)))
    if (fit.score !== null && Number(fit.score) < min) return 'resume_score:' + fit.score + '<' + min
    return ''
  }

  var api = {
    REQUIREMENT_GROUPS: REQUIREMENT_GROUPS,
    MAJOR_GROUPS: MAJOR_GROUPS,
    PREFERRED_RE: PREFERRED_RE,
    HARD_RE: HARD_RE,
    SOFT_RE: SOFT_RE,
    evaluate: evaluate,
    gateReason: gateReason,
    parseYears: parseYears,
    minimumRequiredYears: minimumRequiredYears,
    jobSections: jobSections,
    splitClauses: splitClauses
  }

  root.JobMateResumeFit = api
  if (typeof module !== 'undefined' && module.exports) module.exports = api
})(typeof window !== 'undefined' ? window : globalThis)
