;(function (root) {
  'use strict'

  var REQUIREMENT_GROUPS = [
    { key: 'data_analysis', label: '数据分析', pattern: /数据分析|业务分析|经营分析|商业分析/ },
    { key: 'sql', label: 'SQL', pattern: /\b(?:sql|mysql|postgresql)\b/i },
    { key: 'excel', label: 'Excel', pattern: /\bexcel\b|数据透视表/i },
    { key: 'powerbi', label: 'Power BI', pattern: /\bpower\s*bi\b/i },
    { key: 'tableau', label: 'Tableau', pattern: /\btableau\b/i },
    { key: 'python', label: 'Python', pattern: /\bpython\b/i },
    { key: 'pandas', label: 'Pandas', pattern: /\bpandas\b/i },
    { key: 'spss', label: 'SPSS', pattern: /\bspss\b/i },
    { key: 'data_cleaning', label: '数据清洗', pattern: /数据清洗|数据整理|数据预处理/ },
    { key: 'visualization', label: '数据可视化', pattern: /数据可视化|可视化|看板|dashboard/i },
    { key: 'reporting', label: '数据报表', pattern: /数据报表|销售报表|经营报表|指标体系|报表/ },
    { key: 'text_mining', label: '文本挖掘', pattern: /文本挖掘|文本分析|文本数据/ },
    { key: 'topic_model', label: '主题模型', pattern: /\blda\b|主题模型/ },
    { key: 'sentiment', label: '情感分析', pattern: /情感分析/ },
    { key: 'interview', label: '用户访谈', pattern: /用户访谈|深度访谈|访谈/ },
    { key: 'questionnaire', label: '问卷', pattern: /问卷/ },
    { key: 'usability', label: '可用性测试', pattern: /可用性测试|可用性研究/ },
    { key: 'user_research', label: '用户研究', pattern: /用户研究|用户洞察|用户调研|用研/ },
    { key: 'content_analysis', label: '内容分析', pattern: /内容分析|内容研究|文本编码/ },
    { key: 'research_report', label: '研究报告', pattern: /研究报告|研究结论|洞察报告/ },
    { key: 'amazon_ops', label: '亚马逊运营', pattern: /亚马逊运营|跨境电商运营|店铺运营|listing/i },
    { key: 'ads', label: '广告投放', pattern: /广告投放|站内广告|站内推广|\bcpc\b|\bacos\b/i },
    { key: 'inventory', label: '库存分析', pattern: /库存分析|库存周转|库存管理/ },
    { key: 'english', label: '英语能力', pattern: /英语(?:四级|六级|读写|沟通|能力)|cet-?[46]|雅思|托福/i },
    { key: 'ai_workflow', label: '智能体工作流', pattern: /智能体|\bagent\b|ai工作流|工作流/ },
    { key: 'prompt', label: '提示词', pattern: /提示词|\bprompt\b/i },
    { key: 'rag', label: 'RAG', pattern: /\brag\b|知识库/ },
    { key: 'evaluation', label: '模型评测', pattern: /模型评测|人工评估|效果评估|评测/ }
  ]

  function normalize(value) {
    return String(value == null ? '' : value).normalize('NFKC').replace(/\s+/g, ' ').trim()
  }

  function jobText(job) {
    return normalize([
      job && job.title,
      (job && Array.isArray(job.tags) ? job.tags.join(' ') : ''),
      job && job.text
    ].join(' '))
  }

  function matchedGroups(text) {
    return REQUIREMENT_GROUPS.filter(function (group) { return group.pattern.test(text) })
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

  function degreeLevel(text) {
    if (/博士/.test(text)) return 3
    if (/硕士|研究生/.test(text)) return 2
    if (/本科|学士/.test(text)) return 1
    return null
  }

  function requiredDegree(text) {
    if (/博士/.test(text)) return { level: 3, label: '博士' }
    if (/硕士|研究生/.test(text)) return { level: 2, label: '硕士' }
    if (/本科|学士/.test(text)) return { level: 1, label: '本科' }
    return null
  }

  function evaluate(job, evidenceText, options) {
    var evidence = normalize(evidenceText)
    if (!evidence) {
      return {
        available: false,
        score: null,
        level: 'unknown',
        label: '待填简历证据',
        matched: [],
        missing: [],
        blockers: [],
        risks: [],
        summary: '当前子方向没有简历定位摘要，无法判断资格适配度。'
      }
    }
    var text = jobText(job)
    var jobGroups = matchedGroups(text)
    var evidenceGroups = matchedGroups(evidence)
    var evidenceKeys = {}
    evidenceGroups.forEach(function (group) { evidenceKeys[group.key] = true })
    var matched = jobGroups.filter(function (group) { return evidenceKeys[group.key] }).map(function (group) { return group.label })
    var missing = jobGroups.filter(function (group) { return !evidenceKeys[group.key] }).map(function (group) { return group.label })
    var blockers = []
    var risks = []
    var cfg = options || {}

    var requiredYears = minimumRequiredYears(text)
    var ownYears = parseYears(cfg.resumeYears)
    if (requiredYears !== null && ownYears !== null && requiredYears > ownYears + 0.5) {
      var yearGap = '岗位最低约 ' + requiredYears + ' 年经验，当前简历填写 ' + ownYears + ' 年'
      if (requiredYears >= 2) blockers.push(yearGap)
      else risks.push(yearGap)
    }

    var candidateDegree = degreeLevel(evidence)
    var required = requiredDegree(text)
    if (required && candidateDegree !== null && candidateDegree < required.level) {
      blockers.push('岗位要求' + required.label + '，当前摘要体现的最高学历不足')
    } else if (required && candidateDegree === null) {
      risks.push('岗位写着' + required.label + '，摘要未说明学历，需人工核对')
    }

    if (/英语四级|英语六级|cet-?[46]|雅思|托福/i.test(text) && !evidenceGroups.some(function (group) { return group.key === 'english' })) {
      blockers.push('岗位明确要求英语证书或英语读写，摘要中没有英语能力证据')
    }

    var total = matched.length + missing.length
    var score = total ? Math.round((matched.length / total) * 100) : null
    var level = 'unknown'
    var label = '证据不足'
    if (blockers.length) {
      level = 'blocked'
      label = '硬性不符'
    } else if (score !== null) {
      if (matched.length >= 2 && score >= 80) {
        level = 'strong'
        label = '适配较强'
      } else if (matched.length >= 1 && score >= 65) {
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
    }

    var summaryParts = []
    if (matched.length) summaryParts.push('已具备证据：' + matched.slice(0, 4).join('、'))
    if (missing.length) summaryParts.push('摘要未见：' + missing.slice(0, 4).join('、'))
    if (!summaryParts.length) summaryParts.push('JD 没有识别到明确工具或能力要求，需人工判断')
    return {
      available: true,
      score: score,
      level: level,
      label: label,
      matched: matched,
      missing: missing,
      blockers: blockers,
      risks: risks,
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
    evaluate: evaluate,
    gateReason: gateReason,
    parseYears: parseYears,
    minimumRequiredYears: minimumRequiredYears
  }

  root.JobMateResumeFit = api
  if (typeof module !== 'undefined' && module.exports) module.exports = api
})(typeof window !== 'undefined' ? window : globalThis)
