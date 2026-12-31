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
    {
      key: 'user_feedback',
      label: '用户反馈洞察',
      pattern: /用户反馈(?:分类|整理|分析)?|反馈(?:分类|聚类)|问题聚类|体验洞察|满意度(?:评测|指标)|用户痛点/,
      evidencePattern: /用户反馈|反馈(?:分类|整理)|需求归纳|用户分析|用户研究|主题建模|情感分析|文本挖掘|用户洞察|评论分析/
    },
    {
      key: 'evaluation_set',
      label: '评测集与质量',
      pattern: /golden\s*set|ground\s*truth|金标|评测集|长尾样本|边缘样本|边界样本|误判(?:模式|分析)?|质量保证|\bqa\b|质量把控/i,
      evidencePattern: /rubric|正反例|边界测试|回归测试|评估标准|评测集|金标|误判|一致性|加权评分|阈值门控/i
    },
    {
      key: 'rule_operations',
      label: '规则与流程运营',
      pattern: /规则拆解|规则运营|标准化规则|政策.{0,12}(?:规则|sop)|配置.{0,12}校验|参数核对|批量名单核对|\bsop\b/i,
      evidencePattern: /rubric|正反例|边界测试|回归测试|规则评分|阈值门控|技能规范|流程|一致性|校验/i
    },
    {
      key: 'ux_evaluation',
      label: '用户体验评测',
      pattern: /用户体验评测|人工评测|端到端体验量化|体验指标|满意度评测/,
      evidencePattern: /人工评测|用户分析|用户反馈|用户研究|满意度|评估标准|rubric|走查/i
    },
    { key: 'amazon_ops', label: '亚马逊运营', pattern: /亚马逊运营|跨境电商运营|店铺运营|listing/i },
    { key: 'ads', label: '广告投放', pattern: /广告投放|站内广告|站内推广|\bcpc\b|\bacos\b/i },
    { key: 'inventory', label: '库存分析', pattern: /库存分析|库存周转|库存管理/ },
    { key: 'english', label: '英语能力', pattern: /英语|英文|cet-?[46]|雅思|托福|tem-?[48]/i },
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
  var ALTERNATIVE_RE = /满足以下任意一项|以下任.{0,4}(?:一项|之一)|任选其一|其中之一即可|至少满足其中一项/
  var ALGORITHM_RD_RE = /算法(?:工程师|研究员|专家|研发|岗)|(?:机器学习|深度学习)(?:工程师|研发|研究员|算法|方向)|模型(?:训练|研发)(?:工程师|岗|方向)?|推荐算法|搜索算法|\bnlp\s*算法\b|计算机视觉算法|数据开发|数据工程师|基础设施工程师|前端部署工程师|智能体开发工程师|ai应用开发工程师|agent开发工程师|ai研发岗|\bfde\b/i
  var OPEN_AI_ROLE_RE = /ai.{0,10}(?:应用)?人才(?:招募|库|储备)|人工智能.{0,10}人才(?:招募|库|储备)/i
  var OPEN_CALL_RE = /开放式人才接触|开放式人才库|人才储备库|岗位方向待定|具体合作方向.{0,18}沟通/
  var PART_TIME_RE = /每周\s*(?:≥|至少|不少于)?\s*3\s*小时|按量付费|远程线上.{0,20}(?:按量|每周)|项目制/

  function normalize(value) {
    return String(value == null ? '' : value).normalize('NFKC').replace(/\s+/g, ' ').trim()
  }

  function matchedGroups(text, groups, evidenceMode) {
    return (groups || REQUIREMENT_GROUPS).filter(function (group) {
      return (evidenceMode && group.evidencePattern ? group.evidencePattern : group.pattern).test(text)
    })
  }

  function analyzeRole(job) {
    var title = normalize(job && job.title)
    var text = normalize(job && job.text)
    if (ALGORITHM_RD_RE.test(title)) {
      return {
        key: 'algorithm_rd',
        label: '算法/研发岗位',
        autoAllowed: false,
        evidence: title
      }
    }
    if (OPEN_AI_ROLE_RE.test(title) && OPEN_CALL_RE.test(text)) {
      return {
        key: 'open_ai_application',
        label: '开放式 AI 应用人才',
        autoAllowed: true,
        evidence: title
      }
    }
    return {
      key: 'general',
      label: '通用岗位',
      autoAllowed: true,
      evidence: ''
    }
  }

  function analyzeJobForm(job) {
    var text = normalize([job && job.title, job && job.text].join(' '))
    if (PART_TIME_RE.test(text) && /远程|按量|每周|兼职|项目制/.test(text)) {
      return { key: 'part_time', label: '兼职/项目制', autoAllowed: false }
    }
    return { key: 'standard', label: '标准岗位', autoAllowed: true }
  }

  function englishLevel(value) {
    var text = normalize(value).toUpperCase().replace(/\s+/g, '')
    if (/CET-?6|英语六级|大学英语六级|TEM-?8|专八|雅思|IELTS|托福|TOEFL/.test(text)) return 6
    if (/CET-?4|英语四级|大学英语四级|TEM-?4|专四/.test(text)) return 4
    return null
  }

  function explicitEnglishLevel(text) {
    var raw = normalize(text)
    if (/英语六级|大学英语六级|cet-?6|专业八级|专八|tem-?8|雅思|托福|ielts|toefl/i.test(raw)) return 6
    if (/英语四级|大学英语四级|cet-?4|专业四级|专四|tem-?4/i.test(raw)) return 4
    return null
  }

  function englishRequirement(clause) {
    var text = normalize(clause && clause.text)
    if (!/英语|英文|cet-?[46]|雅思|托福|tem-?[48]/i.test(text)) return null
    var level = explicitEnglishLevel(text)
    var working = /英语.{0,12}工作语言|英文.{0,12}工作语言|听说读写(?:精通|熟练)|英语(?:读写|口语|听说).{0,10}熟练|英语流利|英文沟通|英语日常沟通/.test(text)
    if (!level && working) level = 2
    if (!level) level = 2
    var label = level === 6 ? '英语六级' : (level === 4 ? '英语四级' : '英语工作交流')
    return { level: level, label: label, strength: clause.strength, evidence: text }
  }

  function evidenceShowsWorkingEnglish(evidence) {
    return /英语.{0,12}(?:工作语言|流利|听说读写|读写熟练|口语熟练|工作沟通)|全英文工作|英文汇报|英文文献/.test(evidence)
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
    if (/任职要求|任职资格|岗位要求|职位要求|任职条件|能力要求描述|能力要求|任职能力|我们希望你/.test(heading)) return 'requirements'
    if (/岗位职责|工作职责|职位描述|工作内容|岗位内容|你将负责/.test(heading)) return 'duties'
    if (/福利待遇|薪资待遇|我们提供/.test(heading)) return 'benefits'
    return 'unknown'
  }

  function jobSections(text) {
    var raw = normalize(text)
    var headingRe = /【?\s*(岗位职责|工作职责|职位描述|工作内容|岗位内容|任职要求|任职资格|岗位要求|职位要求|任职条件|能力要求描述|能力要求|任职能力|我们希望你|加分项|优先条件|福利待遇|薪资待遇|我们提供)\s*】?[:：]?/g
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
      var alternativeMode = false
      splitClauses(section.text).forEach(function (clause) {
        if (ALTERNATIVE_RE.test(clause)) alternativeMode = true
        var strength = classifyClause(clause, section.mode)
        clauses.push({ text: clause, mode: section.mode, strength: strength, alternative: alternativeMode })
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
      clauses.push({ text: text, mode: 'tag', strength: strength, alternative: false })
      matchedGroups(text).forEach(function (group) {
        if (!out[group.key]) out[group.key] = { key: group.key, label: group.label, strength: strength === 'hard' ? 'hard' : 'core', evidence: text }
      })
    })
    return { requirements: Object.keys(out).map(function (key) { return out[key] }), clauses: clauses }
  }

  function extractBackground(job, clauses, strictMajor) {
    var text = normalize(job && job.text)
    if (/专业不限/.test(text)) return []
    var out = {}
    clauses.forEach(function (clause) {
      if (!clause.text.includes('专业')) return
      var majors = matchedGroups(clause.text, MAJOR_GROUPS)
      if (!majors.length) return
      var explicitHard = HARD_RE.test(clause.text) || /限.{0,16}专业/.test(clause.text)
      var strength = !strictMajor || clause.strength === 'preferred'
        ? 'preferred'
        : (explicitHard || clause.mode === 'requirements' ? 'hard' : 'ignore')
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
    var role = analyzeRole(job)
    var jobForm = analyzeJobForm(job)
    if (cfg.enableRolePolicy !== false) {
      if (role.key === 'algorithm_rd' && cfg.skipAlgorithmRd === false) {
        role.autoAllowed = true
        role.label = '算法/研发岗位（已允许）'
      }
      if (role.key === 'open_ai_application' && cfg.allowOpenAiRoles === false) {
        role.autoAllowed = false
      }
    } else {
      role.autoAllowed = true
      jobForm.autoAllowed = true
    }
    if (cfg.allowProjectBased === true) jobForm.autoAllowed = true
    if (!evidence) {
      return {
        available: false,
        score: null,
        level: 'unknown',
        label: '待填简历证据',
        decision: 'unknown',
        decisionLabel: '待填简历证据',
        role: role,
        jobForm: jobForm,
        requirements: [],
        matched: [],
        missing: [],
        preferredMissing: [],
        unconfirmed: [],
        confirmationReasons: [],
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
    var unconfirmed = []
    var confirmationReasons = []

    var genericRequirements = requirements.filter(function (req) { return req.key !== 'english' })
    requirements = genericRequirements.slice()

    genericRequirements.forEach(function (req) {
      if (evidenceKeys[req.key]) {
        matched.push(req.label)
      } else if (req.strength === 'preferred') {
        preferredMissing.push(req.label)
      } else {
        missing.push(req.label)
        if (req.strength === 'hard') unconfirmed.push('明确要求“' + req.label + '”，当前简历证据未确认')
      }
    })

    var background = extractBackground(job, extracted.clauses, cfg.strictMajorGate !== false)
    background.forEach(function (req) {
      if (evidenceMajorKeys[req.key]) {
        matched.push(req.label)
      } else if (req.strength === 'preferred') {
        preferredMissing.push(req.label)
      } else {
        missing.push(req.label)
        if (req.strength === 'hard') {
          if (evidenceMajors.length) blockers.push('岗位明确限制' + req.label + '，当前填写专业不在对应类别')
          else {
            risks.push('岗位明确限制' + req.label + '，但尚未填写专业信息')
            unconfirmed.push('岗位明确限制' + req.label + '，尚未填写专业')
          }
        } else {
          risks.push('岗位提到' + req.label + '专业要求，未明确写“仅限”，建议人工核对')
        }
      }
    })

    var requiredYears = null
    var yearsPreferred = false
    var alternativeYears = false
    extracted.clauses.forEach(function (clause) {
      if (clause.strength === 'ignore' || clause.strength === 'soft') return
      var years = minimumRequiredYears(clause.text)
      if (years === null) return
      if (clause.alternative) {
        alternativeYears = true
        return
      }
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
    } else if (requiredYears !== null && ownYears === null && !yearsPreferred && requiredYears >= 2) {
      unconfirmed.push('岗位要求约 ' + requiredYears + ' 年以上经验，尚未填写真实经验年限')
    }
    if (alternativeYears) {
      var alternativeMessage = '岗位给出多条“满足任意一项即可”的路径，当前证据不能确认是否符合其中一条'
      risks.push(alternativeMessage)
      confirmationReasons.push(alternativeMessage)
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
      else if (candidateDegree === null) {
        risks.push('岗位写着' + maxDegree.label + '，尚未填写学历信息')
        unconfirmed.push('岗位有' + maxDegree.label + '学历要求，尚未填写学历')
      }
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
        unconfirmed.push('岗位要求统招全日制，尚未填写学历形式')
      }
    }

    var ownEnglish = englishLevel(cfg.resumeEnglishLevel)
    if (ownEnglish === null) ownEnglish = explicitEnglishLevel(evidence)
    var englishClauses = extracted.clauses.filter(function (clause) {
      return clause.mode !== 'duties' && clause.mode !== 'benefits' && /英语|英文|cet-?[46]|雅思|托福|tem-?[48]/i.test(clause.text)
    })
    var englishReq = null
    englishClauses.forEach(function (clause) {
      var candidate = englishRequirement(clause)
      if (!candidate) return
      if (!englishReq ||
          (englishReq.strength === 'preferred' && candidate.strength !== 'preferred') ||
          (candidate.strength !== 'preferred' && candidate.level > englishReq.level)) {
        englishReq = candidate
      }
    })
    if (englishReq) {
      var englishLabel = englishReq.label
      var englishMatched = false
      requirements.push({
        key: 'english',
        label: englishLabel,
        strength: englishReq.strength,
        evidence: englishReq.evidence
      })
      if (englishReq.level === 6) {
        if (ownEnglish !== null && ownEnglish >= 6) englishMatched = true
      } else if (englishReq.level === 4) {
        if (ownEnglish !== null && ownEnglish >= 4) englishMatched = true
      } else if (evidenceShowsWorkingEnglish(evidence)) {
        englishMatched = true
      }
      if (englishMatched) {
        matched.push(englishReq.level === 6 ? '英语六级' : (englishReq.level === 4 ? '英语四级' : '英语工作交流'))
      } else if (englishReq.strength === 'preferred') {
        preferredMissing.push(englishLabel)
      } else {
        missing.push(englishLabel)
        if (englishReq.level === 6 && ownEnglish !== null && ownEnglish === 4) {
          blockers.push('明确要求英语六级，当前填写英语四级')
        } else if (englishReq.level === 6) {
          unconfirmed.push('岗位明确要求英语六级或同等水平，尚未填写英语等级')
        } else if (englishReq.level === 4) {
          unconfirmed.push('岗位明确要求英语四级，尚未填写英语等级')
        } else if (ownEnglish === 4) {
          unconfirmed.push('岗位要求英语工作交流或听说读写熟练，当前为英语四级，需确认口语和实际工作沟通')
        } else {
          unconfirmed.push('岗位要求英语工作交流或听说读写熟练，尚未填写英语等级或工作交流证据')
        }
      }
    }

    if (extracted.clauses.some(function (clause) { return clause.alternative })) {
      if (!confirmationReasons.length) confirmationReasons.push('岗位存在“满足以下任意一项即可”的多路径条件，需要确认符合哪一条')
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

    var decision = 'try'
    var decisionLabel = '可以尝试'
    var minimumResumeScore = Math.max(0, Math.min(100, Math.round(Number(cfg.resumeMinScore) || 55)))
    if (!role.autoAllowed) {
      decision = 'skip'
      decisionLabel = '不适合自动投递'
      level = 'blocked'
      label = role.label
    } else if (blockers.length) {
      decision = 'skip'
      decisionLabel = '不适合自动投递'
      level = 'blocked'
      label = '硬性不符'
    } else if (!jobForm.autoAllowed) {
      decision = 'skip'
      decisionLabel = '岗位形式需人工确认'
      level = 'exploratory'
      label = jobForm.label
    } else if (unconfirmed.length || confirmationReasons.length) {
      decision = 'confirm'
      decisionLabel = '先确认条件'
    } else if (level === 'strong') {
      decision = 'apply'
      decisionLabel = '推荐投递'
    } else if (level === 'good') {
      decision = 'try'
      decisionLabel = '可以尝试'
    } else if (score !== null && score < minimumResumeScore) {
      decision = 'skip'
      decisionLabel = '暂不建议自动投递'
    } else if (role.key === 'open_ai_application') {
      decision = 'try'
      decisionLabel = '可以尝试'
      label = role.label
    }

    var summaryParts = []
    if (role.key === 'open_ai_application') summaryParts.push('开放式 AI 应用岗位，不因职责宽泛直接跳过')
    if (matched.length) summaryParts.push('已具备证据：' + matched.slice(0, 4).join('、'))
    if (missing.length) summaryParts.push('摘要未见：' + missing.slice(0, 4).join('、'))
    if (preferredMissing.length) summaryParts.push('加分项未见：' + preferredMissing.slice(0, 3).join('、'))
    if (confirmationReasons.length) summaryParts.push('待确认：' + confirmationReasons.slice(0, 2).join('；'))
    if (!summaryParts.length) summaryParts.push('没有识别到明确的硬条件或核心要求，宽泛素质不扣分')
    return {
      available: true,
      score: score,
      level: level,
      label: label,
      decision: decision,
      decisionLabel: decisionLabel,
      role: role,
      jobForm: jobForm,
      requirements: requirements.concat(background),
      matched: matched,
      missing: missing,
      preferredMissing: preferredMissing,
      unconfirmed: uniqueStrings(unconfirmed),
      confirmationReasons: uniqueStrings(confirmationReasons),
      blockers: blockers,
      risks: risks,
      softIgnored: extracted.clauses.filter(function (clause) { return clause.strength === 'soft' }).map(function (clause) { return clause.text }),
      summary: summaryParts.join('；'),
      requiredYears: requiredYears,
      resumeYears: ownYears
    }
  }

  function uniqueStrings(values) {
    var seen = {}
    return (values || []).filter(function (value) {
      if (!value || seen[value]) return false
      seen[value] = true
      return true
    })
  }

  function gateReason(fit, cfg) {
    var conf = cfg || {}
    if (!conf.resumeFitEnabled || !fit || !fit.available) return ''
    if (fit.role && fit.role.autoAllowed === false) return 'resume_role:' + (fit.role.label || fit.role.key)
    if (fit.blockers && fit.blockers.length) return 'resume_blocker:' + fit.blockers[0]
    if (fit.decision === 'confirm' || (fit.unconfirmed && fit.unconfirmed.length) || (fit.confirmationReasons && fit.confirmationReasons.length)) {
      var reason = (fit.unconfirmed && fit.unconfirmed[0]) || (fit.confirmationReasons && fit.confirmationReasons[0]) || '岗位仍有需要确认的条件'
      return 'resume_confirm:' + reason
    }
    if (fit.jobForm && fit.jobForm.autoAllowed === false) return 'resume_form:' + (fit.jobForm.label || fit.jobForm.key)
    var min = Math.max(0, Math.min(100, Math.round(Number(conf.resumeMinScore) || 55)))
    if (fit.score !== null && Number(fit.score) < min) return 'resume_score:' + fit.score + '<' + min
    return ''
  }

  function isRecommended(fit) {
    if (!fit || fit.available === false) return true
    return fit.decision === 'apply' || fit.decision === 'try'
  }

  var api = {
    REQUIREMENT_GROUPS: REQUIREMENT_GROUPS,
    MAJOR_GROUPS: MAJOR_GROUPS,
    PREFERRED_RE: PREFERRED_RE,
    HARD_RE: HARD_RE,
    SOFT_RE: SOFT_RE,
    evaluate: evaluate,
    gateReason: gateReason,
    isRecommended: isRecommended,
    parseYears: parseYears,
    minimumRequiredYears: minimumRequiredYears,
    jobSections: jobSections,
    splitClauses: splitClauses
  }

  root.JobMateResumeFit = api
  if (typeof module !== 'undefined' && module.exports) module.exports = api
})(typeof window !== 'undefined' ? window : globalThis)
