;(function (root) {
  'use strict'

  var STORAGE_KEY = 'jobMate.settings.v1'

  var DATA_DIRECTION_KEYWORDS = 'AI,人工智能,大模型,智能体,Agent,提示词,AIGC,机器学习,深度学习,数据,BI,商业智能,统计,用户,用研'

  var DEFAULT_TRACKS = {
    data: {
      label: 'AI / 数据 / 用户',
      potentialKeywords: 'AI,人工智能,大模型,智能体,Agent,提示词,AIGC,机器学习,深度学习,数据,BI,商业智能,统计,用户,用研,分析,产品,运营,研究,增长,策略,经营,商业',
      mustKeywords: DATA_DIRECTION_KEYWORDS,
      positiveSkills: 'Python,SQL,Excel,Power BI,SPSS,Pandas,LDA,主题模型,文本挖掘,情感分析,数据可视化,用户研究,用户访谈,问卷,可用性测试,用户洞察,需求分析,原型,RAG,智能体,工作流,Codex,经营分析,商业分析,业务分析,运营分析',
      excludeKeywords: '实习,兼职,日结,临时,外包,驻场,派遣,销售,电话,客服,催收,地推,招生,课程顾问,保险代理,房产中介,主播,直播,数据标注,数据录入,录入员,零基础,导师带教,高提成,纯提成,包就业,保offer,副业,变现,训练营,速成班,短视频带货,短视频电商,直播带货,带货主播,电商带货,微商,代理加盟,拉人头',
      excludeInJd: '电话销售,地推,陌拜,催收,贷款中介,保险代理,房产经纪,课程顾问,招生专员,直播带货,带货主播,刷单,打字员,日结兼职,纯提成,押金,培训费,报名费,分期学费,培训贷,发展下线,拉人头,代理加盟,承诺收益,轻松月入,零基础可学,包就业,推荐就业',
      cities: '南京,上海,苏州,杭州,北京,深圳,广州,武汉,成都,西安,合肥,无锡,宁波',
      salaryMin: 7,
      salaryMax: 15,
      resumeLabel: '综合探索版（不作为主投简历）',
      resumeSummary: '',
      resumeYears: '',
      resumeMajors: '',
      resumeDegree: '',
      resumeEducationType: '',
      resumeEnglishLevel: '',
      greetingTemplate: '您好，看到贵司的{title}，我对数据分析和用户研究方向很感兴趣，愿意结合自己的项目经历进一步沟通，谢谢！'
    },
    data_analysis: {
      label: '数据分析 / 业务分析',
      potentialKeywords: '数据,分析,运营,商业,经营,报表,指标,销售,库存,广告,增长,BI,Excel,SQL',
      mustKeywords: '数据分析,业务分析,经营分析,运营分析,商业分析,销售分析,库存分析,市场分析,数据运营,数据专员,BI,商业智能',
      positiveSkills: 'SQL,Excel,Power BI,Tableau,Python,Pandas,数据清洗,数据可视化,数据报表,数据透视表,指标体系,统计,ACOS,CPC,库存周转,销售报表,A/B测试,AB测试',
      excludeKeywords: '实习,兼职,日结,临时,外包,驻场,派遣,销售,电话,客服,催收,地推,招生,课程顾问,保险代理,房产中介,主播,直播,数据标注,数据录入,录入员,零基础,导师带教,高提成,纯提成,包就业,副业,变现,训练营,速成班,短视频带货,直播带货,带货主播,微商,代理加盟,拉人头',
      excludeInJd: '电话销售,地推,陌拜,催收,贷款中介,保险代理,房产经纪,课程顾问,招生专员,直播带货,带货主播,刷单,打字员,日结兼职,纯提成,押金,培训费,报名费,分期学费,培训贷,发展下线,拉人头,代理加盟,承诺收益,轻松月入,零基础可学,包就业,推荐就业',
      cities: '南京,上海,苏州,杭州,北京,深圳,广州,武汉,成都,西安,合肥,无锡,宁波',
      salaryMin: 7,
      salaryMax: 15,
      resumeLabel: '数据分析 / 业务分析版',
      resumeSummary: '',
      resumeYears: '',
      resumeMajors: '',
      resumeDegree: '',
      resumeEducationType: '',
      resumeEnglishLevel: '',
      greetingTemplate: '您好，看到贵司的{title}，我对数据分析和业务分析方向很感兴趣，愿意结合自己的数据分析与用户研究项目进一步沟通，谢谢！'
    },
    user_research: {
      label: '用户研究 / 内容研究',
      potentialKeywords: '用户,用研,研究,洞察,访谈,问卷,文本,内容,受众,体验,评论,报告',
      mustKeywords: '用户研究,用研,用户洞察,用户分析,用户调研,内容研究,文本研究,受众研究,体验研究,可用性研究,访谈研究',
      positiveSkills: '用户访谈,深度访谈,问卷,可用性测试,LDA,主题模型,情感分析,文本挖掘,内容分析,用户画像,用户旅程,研究报告,Python,数据可视化,样本设计,编码分析',
      excludeKeywords: '实习,兼职,日结,临时,外包,驻场,派遣,销售,电话,客服,催收,地推,招生,课程顾问,保险代理,房产中介,主播,直播,数据标注,数据录入,录入员,零基础,导师带教,高提成,纯提成,包就业,副业,变现,训练营,速成班,短视频带货,直播带货,带货主播,微商,代理加盟,拉人头',
      excludeInJd: '电话销售,地推,陌拜,催收,贷款中介,保险代理,房产经纪,课程顾问,招生专员,直播带货,带货主播,刷单,打字员,日结兼职,纯提成,押金,培训费,报名费,分期学费,培训贷,发展下线,拉人头,代理加盟,承诺收益,轻松月入,零基础可学,包就业,推荐就业',
      cities: '南京,上海,苏州,杭州,北京,深圳,广州,武汉,成都,西安,合肥,无锡,宁波',
      salaryMin: 6,
      salaryMax: 14,
      resumeLabel: '用户研究 / 内容研究版',
      resumeSummary: '',
      resumeYears: '',
      resumeMajors: '',
      resumeDegree: '',
      resumeEducationType: '',
      resumeEnglishLevel: '',
      greetingTemplate: '您好，看到贵司的{title}，我对用户研究和内容研究方向很感兴趣，愿意结合自己的访谈、文本分析与研究报告经历进一步沟通，谢谢！'
    },
    ai_ops: {
      label: 'AI 应用 / 产品运营',
      potentialKeywords: 'AI,人工智能,大模型,智能体,Agent,提示词,AIGC,工作流,RAG,知识库,模型评测,内容生成,产品,运营',
      mustKeywords: 'AI产品,AI运营,AI应用,人工智能产品,人工智能运营,大模型产品,大模型运营,智能体产品,智能体运营,AI解决方案,生成式AI应用,提示词运营',
      positiveSkills: '需求分析,原型,用户研究,场景设计,Prompt,提示词,工作流,RAG,知识库,模型评测,人工评估,产品运营,数据分析,内容策略,Codex,用户反馈,产品文档',
      excludeKeywords: '实习,兼职,日结,临时,外包,驻场,派遣,销售,电话,客服,催收,地推,招生,课程顾问,保险代理,房产中介,主播,直播,数据标注,数据录入,录入员,零基础,导师带教,高提成,纯提成,包就业,副业,变现,训练营,速成班,短视频带货,直播带货,带货主播,微商,代理加盟,拉人头',
      excludeInJd: '电话销售,地推,陌拜,催收,贷款中介,保险代理,房产经纪,课程顾问,招生专员,直播带货,带货主播,刷单,打字员,日结兼职,纯提成,押金,培训费,报名费,分期学费,培训贷,发展下线,拉人头,代理加盟,承诺收益,轻松月入,零基础可学,包就业,推荐就业,算法开发,模型训练,深度学习框架',
      cities: '南京,上海,苏州,杭州,北京,深圳,广州,武汉,成都,西安,合肥,无锡,宁波',
      salaryMin: 7,
      salaryMax: 18,
      resumeLabel: 'AI 应用 / 产品运营版',
      resumeSummary: '',
      resumeYears: '',
      resumeMajors: '',
      resumeDegree: '',
      resumeEducationType: '',
      resumeEnglishLevel: '',
      greetingTemplate: '您好，看到贵司的{title}，我对AI应用与产品运营方向很感兴趣，愿意结合自己的AI工作流、内容生成与用户研究经历进一步沟通，谢谢！'
    },
    culture: {
      label: '文化策划 / 公共文化 / 内容研究',
      potentialKeywords: '文化,文博,博物,策展,展陈,文旅,遗产,非遗,考古,文物,传播,内容,策划,研究,公共文化',
      mustKeywords: '文化策划,文化项目,文化运营,文化内容,公共文化,文博,博物馆,策展,展陈,文旅,文化遗产,非遗,考古,文物,文化传播,文化活动,内容研究,内容策划',
      positiveSkills: '中国古代史,古文字,博物馆学,文化遗产,非遗,考古,资料整理,考据,名词注疏,内容审校,策展大纲,展陈设计,用户调研,Python,数据可视化,文案写作',
      excludeKeywords: '实习,兼职,日结,临时,外包,驻场,派遣,销售,电话,客服,催收,地推,招生,课程顾问,保险代理,房产中介,主播,直播,企业文化,员工关系,人力资源,HR,招聘专员,行政,前台,活动执行,会务执行,广告投放,零基础,高提成,训练营',
      excludeInJd: '电话销售,地推,陌拜,催收,贷款中介,保险代理,房产经纪,课程顾问,招生专员,直播带货,带货主播,刷单,押金,培训费,报名费,发展下线,拉人头,代理加盟',
      cities: '南京,上海,苏州,杭州,北京,深圳,广州,武汉,成都,西安,合肥,无锡,宁波',
      salaryMin: 6,
      salaryMax: 14,
      resumeLabel: '文化策划 / 公共文化版',
      resumeSummary: '',
      resumeYears: '',
      resumeMajors: '',
      resumeDegree: '',
      resumeEducationType: '',
      resumeEnglishLevel: '',
      greetingTemplate: '您好，看到贵司的{title}，我对文化策划与公共文化方向很感兴趣，愿意结合自己的研究和项目经历进一步沟通，谢谢！'
    },
    content: {
      label: '内容运营 / 小说短篇',
      potentialKeywords: '内容,运营,编辑,文案,小说,网文,短篇,故事,剧本,短剧,漫剧,选题,策划,阅读,审校',
      mustKeywords: '内容运营,融合运营,短篇,网文,小说,故事编辑,内容编辑,内容审核,选题策划,文案策划,文学编辑,签约编辑,内容策划,故事策划,剧本,短剧,漫剧',
      positiveSkills: '网文,小说,短篇,故事,剧本,短剧,内容策划,选题,审校,文本分析,Python,数据可视化,开篇,情绪价值,人物设定,伏笔,大纲,分镜,编辑,签约作者',
      excludeKeywords: '实习,兼职,日结,临时,外包,驻场,派遣,销售,电话,客服,催收,地推,招生,课程顾问,保险代理,房产中介,主播,直播带货,小说推文,广告投放,短视频剪辑,带货,零基础,导师带教,高提成,训练营,副业,变现',
      excludeInJd: '电话销售,地推,陌拜,催收,贷款中介,保险代理,房产经纪,课程顾问,招生专员,直播带货,带货主播,刷单,打字员,日结兼职,纯提成,押金,培训费,报名费,代写,洗稿,拉人头,发展下线',
      cities: '南京,上海,苏州,杭州,北京,深圳,广州,武汉,成都,西安,合肥,无锡,宁波',
      salaryMin: 5,
      salaryMax: 14,
      resumeLabel: '内容运营 / 内容研究版',
      resumeSummary: '',
      resumeYears: '',
      resumeMajors: '',
      resumeDegree: '',
      resumeEducationType: '',
      resumeEnglishLevel: '',
      greetingTemplate: '您好，看到贵司的{title}，我对内容策划与故事编辑方向很感兴趣，愿意结合自己的文本分析和内容研究经历进一步沟通，谢谢！'
    },
    game: {
      label: '游戏世界观 / 叙事 / 历史考据',
      potentialKeywords: '游戏,策划,剧情,叙事,文案,世界观,设定,故事,考据,历史,剧本,角色,任务,关卡,神话',
      mustKeywords: '世界观,剧情策划,叙事策划,文案策划,游戏文案,游戏策划,历史考据,剧情编辑,设定策划,故事策划,叙事设计,剧情文案,任务策划,关卡叙事',
      positiveSkills: '世界观,剧情,叙事,历史考据,古文字,中国古代史,设定审校,名词注疏,角色,伏笔,大纲,分镜,剧本,任务设计,角色设定,文明考据,神话,历史,资料整理',
      excludeKeywords: '实习,兼职,日结,临时,外包,驻场,派遣,销售,电话,客服,催收,地推,招生,课程顾问,保险代理,房产中介,主播,直播,游戏运营,游戏推广,游戏客服,GS,陪玩,代练,买量,投放,零基础,导师带教,高提成,训练营',
      excludeInJd: '电话销售,地推,陌拜,催收,贷款中介,保险代理,房产经纪,课程顾问,招生专员,直播带货,带货主播,刷单,押金,培训费,报名费,发展下线,拉人头,代理加盟,游戏代练,陪玩',
      cities: '南京,上海,苏州,杭州,北京,深圳,广州,武汉,成都,西安,合肥,无锡,宁波',
      salaryMin: 6,
      salaryMax: 15,
      resumeLabel: '游戏叙事 / 历史考据版',
      resumeSummary: '',
      resumeYears: '',
      resumeMajors: '',
      resumeDegree: '',
      resumeEducationType: '',
      resumeEnglishLevel: '',
      greetingTemplate: '您好，看到贵司的{title}，我对世界观、叙事策划与历史考据方向很感兴趣，愿意结合自己的设定研究和项目经历进一步沟通，谢谢！'
    }
  }

  // v0.9.26 及以前的默认词表。仅用于旧设置一次性迁移；schemaVersion=2 后不再强制覆盖用户编辑。
  var LEGACY_TRACK_FIELDS = {
    data: {
      potentialKeywords: 'AI,人工智能,大模型,智能体,提示词,AIGC,机器学习,深度学习,数据,BI,商业智能,统计,用户,用研,分析,运营,产品,研究,市场,商业,增长,策略,智能',
      mustKeywords: 'AI,人工智能,大模型,智能体,提示词,AIGC,机器学习,深度学习,数据,BI,商业智能,统计,用户,用研',
      positiveSkills: 'Python,SQL,Excel,Power BI,SPSS,Pandas,LDA,主题模型,情感分析,数据可视化,用户研究,用户洞察,访谈,问卷,需求分析,RAG,智能体,工作流,Codex,经营,商业分析,业务分析,运营分析',
      excludeKeywords: '实习,兼职,日结,临时,外包,驻场,派遣,销售,电话,客服,催收,地推,招生,课程顾问,保险代理,房产中介,主播,直播,数据标注,数据录入,录入员',
      excludeInJd: '电话销售,地推,陌拜,催收,贷款中介,保险代理,房产经纪,课程顾问,招生专员,直播带货,带货主播,刷单,打字员,日结兼职,纯提成,押金,培训费'
    },
    culture: {
      potentialKeywords: '文化,文博,博物,策展,展陈,文旅,遗产,传播,内容,策划,研究',
      mustKeywords: '文化策划,文化项目,文化运营,文化内容,内容研究,内容策划,公共文化,文博,博物馆,策展,展陈,文旅策划,文旅运营,文化传播,文化活动,文化遗产',
      positiveSkills: '中国古代史,古文字,博物馆学,文化遗产,资料整理,考据,名词注疏,内容审校,用户调研,Python,数据可视化',
      excludeKeywords: '实习,兼职,日结,临时,外包,驻场,派遣,销售,电话,客服,催收,地推,招生,课程顾问,保险代理,房产中介,主播,直播',
      excludeInJd: '电话销售,地推,陌拜,催收,贷款中介,保险代理,房产经纪,招生专员,直播带货,刷单,押金,培训费'
    },
    content: {
      potentialKeywords: '内容,运营,编辑,文案,小说,网文,短篇,故事,选题,策划,阅读',
      mustKeywords: '内容运营,融合运营,短篇,网文,小说,故事编辑,内容编辑,内容审核,选题策划,文案策划,文学编辑,签约编辑',
      positiveSkills: '网文,小说,短篇,内容策划,选题,审校,用户研究,文本分析,Python,数据可视化,开篇,情绪价值',
      excludeKeywords: '实习,兼职,日结,临时,外包,驻场,派遣,销售,电话,客服,催收,地推,招生,课程顾问,保险代理,房产中介,主播,直播带货,小说推文,广告投放',
      excludeInJd: '电话销售,地推,陌拜,催收,贷款中介,保险代理,房产经纪,课程顾问,招生专员,直播带货,带货主播,刷单,打字员,日结兼职,纯提成,押金,培训费'
    },
    game: {
      potentialKeywords: '游戏,策划,剧情,叙事,文案,世界观,设定,故事,考据,历史',
      mustKeywords: '世界观,剧情策划,叙事策划,文案策划,游戏文案,游戏策划,历史考据,剧情编辑,设定策划,故事策划',
      positiveSkills: '世界观,剧情,叙事,历史考据,古文字,中国古代史,设定审校,名词注疏,角色,伏笔,大纲,分镜',
      excludeKeywords: '实习,兼职,日结,临时,外包,驻场,派遣,销售,电话,客服,催收,地推,招生,课程顾问,保险代理,房产中介,主播,直播',
      excludeInJd: '电话销售,地推,陌拜,催收,贷款中介,保险代理,房产经纪,招生专员,直播带货,刷单,押金,培训费'
    }
  }

  var CUSTOM_TRACK_TEMPLATE = {
    label: '自定义方向',
    potentialKeywords: '',
    mustKeywords: '',
    positiveSkills: '',
    excludeKeywords: '实习,兼职,日结,临时,外包,驻场,派遣,销售,电话,客服,催收,地推,招生,课程顾问,主播,直播',
    excludeInJd: '电话销售,地推,陌拜,催收,贷款中介,课程顾问,招生专员,刷单,押金,培训费',
    cities: '南京,上海,苏州,杭州,北京,深圳,广州,武汉,成都,西安,合肥,无锡,宁波',
    salaryMin: 0,
    salaryMax: 0,
    resumeLabel: '',
    resumeSummary: '',
    resumeYears: '',
    resumeMajors: '',
    resumeDegree: '',
    resumeEducationType: '',
    resumeEnglishLevel: '',
    greetingTemplate: '您好，看到贵司的{title}，我的经历与该岗位较为相关，期待进一步沟通，谢谢！'
  }

  // 默认留空，避免开源版本夹带任何真实个人经历。用户只需填写自己愿意提供给模型的内容。
  var DEFAULT_PROFILE = ''

  var DEFAULT_SETTINGS = {
    schemaVersion: 2,
    companyFilterVersion: 2,
    directionPackVersion: 2,
    activeTrack: 'data',
    platformTracks: {
      boss: 'data',
      liepin: 'data',
      '51job': 'data',
      zhaopin: 'data',
      maimai: 'data'
    },
    profileSummary: DEFAULT_PROFILE,
    candidateProfileVersion: 1,
    candidateProfile: {
      degree: '',
      educationType: '',
      majors: '',
      years: '',
      englishLevel: ''
    },
    aiProvider: 'deepseek',
    aiApiKey: '',
    aiModel: 'deepseek-chat',
    companyFilters: {
      ownership: {
        central_soe: true,
        soe: true,
        foreign: true,
        jv: true,
        private: true
      },
      sizes: {
        micro: false,
        small: true,
        medium: true,
        large: true
      },
      allowUnknown: true
    },
    autopilot: {
      platformDailyLimits: {
        boss: 150,
        liepin: 150,
        '51job': 150,
        zhaopin: 150,
        maimai: 150
      },
      minScore: 55,
      delayMinMs: 3500,
      delayMaxMs: 8000,
      maxPages: 10,
      zombieDays: 14,
      greetingMode: 'platform',
      resumeFitEnabled: true,
      resumeMinScore: 55,
      jobPolicies: {
        skipAlgorithmRd: true,
        allowOpenAiRoles: true,
        allowProjectBased: false,
        strictMajorGate: true
      },
      platformScores: {},
      aiGateEnabled: false,
      aiMinScore: 70,
      aiMaxPerPage: 15
    },
    tracks: JSON.parse(JSON.stringify(DEFAULT_TRACKS))
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value))
  }

  function normalizeSettings(stored) {
    var out = clone(DEFAULT_SETTINGS)
    if (!stored || typeof stored !== 'object') return out

    function splitTokens(value) {
      return String(value || '').split(/[,，\n;；]+/).map(function (word) { return word.trim() }).filter(Boolean)
    }
    var isSchemaV2 = Number(stored.schemaVersion) >= 2
    function normalizeStoredTrack(key, src, legacy) {
      var template = clone(DEFAULT_TRACKS[key] || CUSTOM_TRACK_TEMPLATE)
      var legacyFields = (LEGACY_TRACK_FIELDS[key] || {})
      Object.keys(template).forEach(function (field) {
        if (src[field] === undefined || src[field] === null) return
        var value = src[field]
        if (legacy && field === 'mustKeywords' && key === 'data') {
          var currentTokens = splitTokens(value)
          var oldBase = splitTokens(legacyFields.mustKeywords)
          var newBase = splitTokens(DEFAULT_TRACKS.data.mustKeywords)
          var hasOldBase = oldBase.length && oldBase.every(function (word) { return currentTokens.indexOf(word) !== -1 })
          if (hasOldBase) {
            var extras = currentTokens.filter(function (word) {
              return oldBase.indexOf(word) === -1 && newBase.indexOf(word) === -1
            })
            value = newBase.concat(extras).filter(function (word, index, list) {
              return list.indexOf(word) === index
            }).join(',')
          } else if (currentTokens.indexOf('数据专员') !== -1 || currentTokens.indexOf('数据运营') !== -1) {
            value = DEFAULT_TRACKS.data.mustKeywords
          }
        } else if (legacy && field === 'positiveSkills' && key === 'data') {
          var skillTokens = splitTokens(value)
          var legacySkillTokens = splitTokens(legacyFields.positiveSkills)
          var oldCore = legacySkillTokens.filter(function (word) {
            return ['经营', '商业分析', '业务分析', '运营分析'].indexOf(word) === -1
          })
          var hasOldCore = oldCore.length && oldCore.every(function (word) { return skillTokens.indexOf(word) !== -1 })
          if (hasOldCore) {
            var newSkills = splitTokens(DEFAULT_TRACKS.data.positiveSkills)
            var skillExtras = skillTokens.filter(function (word) { return legacySkillTokens.indexOf(word) === -1 })
            value = newSkills.concat(skillExtras).filter(function (word, index, list) {
              return list.indexOf(word) === index
            }).join(',')
          }
        } else if (legacy && legacyFields[field] !== undefined && String(value) === String(legacyFields[field])) {
          value = clone(DEFAULT_TRACKS[key][field])
        }
        template[field] = value
      })
      if (key === 'data' && legacy && /经营/.test(String(template.label || ''))) template.label = DEFAULT_TRACKS.data.label
      if (!String(template.label || '').trim()) template.label = key
      return template
    }
    if (stored.tracks && typeof stored.tracks === 'object') {
      var nextTracks = {}
      var trackKeys = isSchemaV2 ? Object.keys(stored.tracks) : Object.keys(DEFAULT_TRACKS)
      trackKeys.forEach(function (key) {
        if (!/^[A-Za-z0-9_-]{1,40}$/.test(key)) return
        var src = stored.tracks[key]
        if (!src || typeof src !== 'object') return
        nextTracks[key] = normalizeStoredTrack(key, src, !isSchemaV2)
      })
      if (Number(stored.directionPackVersion || 1) < 2 && nextTracks.data) {
        ['data_analysis', 'user_research', 'ai_ops'].forEach(function (key) {
          if (!nextTracks[key]) nextTracks[key] = clone(DEFAULT_TRACKS[key])
        })
      }
      if (Object.keys(nextTracks).length) out.tracks = nextTracks
    }
    out.schemaVersion = 2
    out.directionPackVersion = 2

    var rawCandidateProfile = stored.candidateProfile && typeof stored.candidateProfile === 'object'
      ? stored.candidateProfile
      : {}
    var candidateFields = {
      degree: 'resumeDegree',
      educationType: 'resumeEducationType',
      majors: 'resumeMajors',
      years: 'resumeYears',
      englishLevel: 'resumeEnglishLevel'
    }
    Object.keys(candidateFields).forEach(function (field) {
      var explicit = rawCandidateProfile[field]
      var hasExplicit = explicit !== undefined && explicit !== null && String(explicit).trim() !== ''
      if (hasExplicit) {
        out.candidateProfile[field] = String(explicit).trim()
        return
      }
      if (Number(stored.candidateProfileVersion) >= 1) {
        out.candidateProfile[field] = explicit === undefined || explicit === null ? '' : String(explicit).trim()
        return
      }
      var trackKeys = [stored.activeTrack].concat(Object.keys(out.tracks))
      for (var i = 0; i < trackKeys.length; i++) {
        var key = trackKeys[i]
        var track = key && out.tracks[key]
        var legacyValue = track && track[candidateFields[field]]
        if (legacyValue !== undefined && legacyValue !== null && String(legacyValue).trim() !== '') {
          out.candidateProfile[field] = String(legacyValue).trim()
          return
        }
      }
      out.candidateProfile[field] = explicit === undefined || explicit === null ? '' : String(explicit).trim()
    })
    out.candidateProfileVersion = 1
    Object.keys(out.tracks).forEach(function (key) {
      Object.keys(candidateFields).forEach(function (field) {
        out.tracks[key][candidateFields[field]] = ''
      })
    })

    if (stored.activeTrack && out.tracks[stored.activeTrack]) out.activeTrack = stored.activeTrack
    var platformKeys = ['boss', 'liepin', '51job', 'zhaopin', 'maimai']
    var storedPlatformTracks = stored.platformTracks && typeof stored.platformTracks === 'object' ? stored.platformTracks : null
    platformKeys.forEach(function (platform) {
      var mapped = storedPlatformTracks ? storedPlatformTracks[platform] : stored.activeTrack
      out.platformTracks[platform] = mapped && out.tracks[mapped] ? mapped : out.activeTrack
    })
    if (typeof stored.profileSummary === 'string') out.profileSummary = stored.profileSummary.trim()
    if (stored.aiProvider === 'openai' || stored.aiProvider === 'deepseek') out.aiProvider = stored.aiProvider
    if (typeof stored.aiApiKey === 'string') out.aiApiKey = stored.aiApiKey
    if (typeof stored.aiModel === 'string' && stored.aiModel.trim()) out.aiModel = stored.aiModel.trim()
    var companyFilterVersion = Number(stored.companyFilterVersion) || 1
    if (stored.companyFilters && typeof stored.companyFilters === 'object') {
      var cf = stored.companyFilters
      if (cf.ownership && typeof cf.ownership === 'object') {
        Object.keys(out.companyFilters.ownership).forEach(function (key) {
          if (typeof cf.ownership[key] === 'boolean') out.companyFilters.ownership[key] = cf.ownership[key]
        })
      }
      if (cf.sizes && typeof cf.sizes === 'object') {
        Object.keys(out.companyFilters.sizes).forEach(function (key) {
          if (typeof cf.sizes[key] === 'boolean') out.companyFilters.sizes[key] = cf.sizes[key]
        })
      }
      if (typeof cf.allowUnknown === 'boolean') out.companyFilters.allowUnknown = cf.allowUnknown
    }
    if (companyFilterVersion < 2) out.companyFilters.sizes.micro = false
    out.companyFilterVersion = 2
    if (stored.autopilot && typeof stored.autopilot === 'object') {
      Object.keys(out.autopilot).forEach(function (field) {
        if (stored.autopilot[field] !== undefined && stored.autopilot[field] !== null) {
          out.autopilot[field] = stored.autopilot[field]
        }
      })
    }
    out.autopilot.jobPolicies = clone(DEFAULT_SETTINGS.autopilot.jobPolicies)
    if (stored.autopilot && stored.autopilot.jobPolicies && typeof stored.autopilot.jobPolicies === 'object') {
      Object.keys(out.autopilot.jobPolicies).forEach(function (field) {
        var value = stored.autopilot.jobPolicies[field]
        if (value === undefined || value === null) return
        out.autopilot.jobPolicies[field] = !(value === false || value === 'false' || value === 0 || value === '0')
      })
    }
    out.autopilot.platformScores = {}
    if (stored.autopilot && stored.autopilot.platformScores && typeof stored.autopilot.platformScores === 'object') {
      ['boss', 'liepin', '51job', 'zhaopin', 'maimai'].forEach(function (platform) {
        var source = stored.autopilot.platformScores[platform]
        if (!source || typeof source !== 'object') return
        var override = {}
        ;['minScore', 'resumeMinScore', 'aiMinScore'].forEach(function (field) {
          if (source[field] === undefined || source[field] === null || source[field] === '') return
          var number = Number(source[field])
          if (!Number.isFinite(number)) return
          override[field] = Math.max(0, Math.min(100, Math.round(number)))
        })
        if (Object.keys(override).length) out.autopilot.platformScores[platform] = override
      })
    }
    var legacyLimit = stored && stored.autopilot && stored.autopilot.dailyLimit
    out.autopilot.platformDailyLimits = clone(DEFAULT_SETTINGS.autopilot.platformDailyLimits)
    if (stored && stored.autopilot && stored.autopilot.platformDailyLimits && typeof stored.autopilot.platformDailyLimits === 'object') {
      Object.keys(DEFAULT_SETTINGS.autopilot.platformDailyLimits).forEach(function (platform) {
        var raw = stored.autopilot.platformDailyLimits[platform]
        out.autopilot.platformDailyLimits[platform] = Math.max(1, Math.min(200, Math.round(Number(raw)) || 150))
      })
    } else if (legacyLimit !== undefined && legacyLimit !== null) {
      var migrated = Math.max(1, Math.min(200, Math.round(Number(legacyLimit)) || 150))
      Object.keys(DEFAULT_SETTINGS.autopilot.platformDailyLimits).forEach(function (platform) {
        out.autopilot.platformDailyLimits[platform] = migrated
      })
    }
    out.autopilot.minScore = Math.max(0, Math.min(100, Math.round(Number(out.autopilot.minScore)) || 55))
    out.autopilot.maxPages = Math.max(1, Math.min(50, Math.round(Number(out.autopilot.maxPages)) || 10))
    out.autopilot.zombieDays = Math.max(3, Math.min(90, Math.round(Number(out.autopilot.zombieDays)) || 14))
    out.autopilot.greetingMode = out.autopilot.greetingMode === 'custom' ? 'custom' : 'platform'
    out.autopilot.resumeFitEnabled = !(out.autopilot.resumeFitEnabled === false || out.autopilot.resumeFitEnabled === 'false' || out.autopilot.resumeFitEnabled === 0)
    out.autopilot.resumeMinScore = Math.max(0, Math.min(100, Math.round(Number(out.autopilot.resumeMinScore) || 55)))
    out.autopilot.aiGateEnabled = out.autopilot.aiGateEnabled !== false && out.autopilot.aiGateEnabled !== 'false' && out.autopilot.aiGateEnabled !== 0
    out.autopilot.aiMinScore = Math.max(0, Math.min(100, Math.round(Number(out.autopilot.aiMinScore)) || 70))
    out.autopilot.aiMaxPerPage = Math.max(1, Math.min(30, Math.round(Number(out.autopilot.aiMaxPerPage)) || 15))
    out.autopilot.delayMinMs = Math.max(1500, Math.round(Number(out.autopilot.delayMinMs)) || 3500)
    out.autopilot.delayMaxMs = Math.min(60000, Math.max(out.autopilot.delayMinMs, Math.round(Number(out.autopilot.delayMaxMs)) || 8000))

    Object.keys(out.tracks).forEach(function (key) {
      var t = out.tracks[key]
      t.salaryMin = Math.max(0, Number(t.salaryMin) || 0)
      t.salaryMax = Math.max(0, Number(t.salaryMax) || 0)
      if (t.salaryMax > 0 && t.salaryMax < t.salaryMin) {
        var swap = t.salaryMin
        t.salaryMin = t.salaryMax
        t.salaryMax = swap
      }
    })

    return out
  }

  function loadSettings() {
    return chrome.storage.local.get(STORAGE_KEY).then(function (raw) {
      return normalizeSettings(raw && raw[STORAGE_KEY])
    })
  }

  function trackForPlatform(settings, platformKey) {
    var s = settings || {}
    var tracks = s.tracks || {}
    var mapped = s.platformTracks && s.platformTracks[platformKey]
    if (mapped && tracks[mapped]) return mapped
    if (s.activeTrack && tracks[s.activeTrack]) return s.activeTrack
    return Object.keys(tracks)[0] || 'data'
  }

  function scoreThresholdsForPlatform(settings, platformKey) {
    var autopilot = settings && settings.autopilot ? settings.autopilot : {}
    var override = autopilot.platformScores && autopilot.platformScores[platformKey]
      ? autopilot.platformScores[platformKey]
      : {}
    function pick(field, fallback) {
      var value = override[field] !== undefined && override[field] !== null && override[field] !== ''
        ? Number(override[field])
        : Number(fallback)
      return Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : fallback
    }
    return {
      minScore: pick('minScore', autopilot.minScore !== undefined ? autopilot.minScore : 55),
      resumeMinScore: pick('resumeMinScore', autopilot.resumeMinScore !== undefined ? autopilot.resumeMinScore : 55),
      aiMinScore: pick('aiMinScore', autopilot.aiMinScore !== undefined ? autopilot.aiMinScore : 70)
    }
  }

  function saveSettings(settings) {
    var normalized = normalizeSettings(settings)
    var payload = {}
    payload[STORAGE_KEY] = normalized
    return chrome.storage.local.set(payload).then(function () {
      return normalized
    })
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    DEFAULT_TRACKS: DEFAULT_TRACKS,
    DEFAULT_PROFILE: DEFAULT_PROFILE,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    trackForPlatform: trackForPlatform,
    scoreThresholdsForPlatform: scoreThresholdsForPlatform,
    normalizeSettings: normalizeSettings,
    loadSettings: loadSettings,
    saveSettings: saveSettings
  }

  root.JobMateDefaults = api
  if (typeof module !== 'undefined' && module.exports) module.exports = api
})(typeof window !== 'undefined' ? window : globalThis)
