# 求职投递助手

![求职投递助手：本地优先的五平台筛岗与进展助手](docs/assets/banner.svg)

**在 BOSS直聘、智联招聘、猎聘、前程无忧和脉脉页面里本地筛岗、降低误投风险，并把“已读、简历已投、约面、不合适”等明确进展留在自己的浏览器里。**

[![Version](https://img.shields.io/badge/version-v0.9.44-16745a?style=flat-square)](https://github.com/jumpzuma/job-apply-assistant/releases)
[![License](https://img.shields.io/badge/license-MIT-16745a?style=flat-square)](LICENSE)
[![Manifest](https://img.shields.io/badge/manifest-v3-16745a?style=flat-square)](manifest.json)
[![Privacy](https://img.shields.io/badge/data-local--first-16745a?style=flat-square)](docs/PRIVACY.md)

<p>
  <a href="https://github.com/jumpzuma/job-apply-assistant/releases/latest"><strong>下载安装包</strong></a>
  ·
  <a href="https://jumpzuma.github.io/job-apply-assistant/">产品介绍页</a>
  ·
  <a href="docs/REFERENCE.md">完整使用说明</a>
  ·
  <a href="docs/PRIVACY.md">隐私与权限</a>
</p>

> [!WARNING]
> 自动投递属于高风险自动化，可能违反招聘平台规则并导致限流、降权或账号处罚。扩展默认不会启动，必须由你阅读提示并手动确认；任何结果请以招聘平台为准。

## 它解决什么问题

求职真正消耗精力的地方，往往不是“点一下投递”，而是：

- 薪资、城市、企业规模、疑似低活跃岗位和明确排除词混在一起，很难逐条判断。
- 只看岗位标题容易误判，读完详情后又已经浪费几分钟。
- 多个平台各自计数，批量操作容易失控、重复或误点。
- 投过哪些岗位、哪些已读、哪些已投简历，很快散落在不同消息列表里。
- 把简历交给第三方云服务，隐私和 API 成本都不可控。

这个项目把能力分成两层：**本地筛选与可观察操作**负责每一步是否值得做、是否应该停；**进展台账**负责把平台明确显示的后续状态保存在本机。

## 核心能力

| 能力 | 说明 |
| --- | --- |
| 五平台页面适配 | BOSS直聘、智联招聘、猎聘、前程无忧、脉脉；各平台独立方向、额度和状态 |
| 本地筛选评分 | 方向、能力、城市、薪资、经验、企业性质与规模、疑似低活跃信号共同参与评分 |
| 硬门槛护栏 | 排除词、疑似关闭/长期低活跃岗位、企业筛选不符会在点击前跳过 |
| 逐岗读取详情 | 智联、猎聘等左右分栏页面只读取当前候选详情，合并 JD 后重新评分 |
| 自动投递可控运行 | 手动启动、单平台单标签页运行、每日额度、随机间隔、租约、平台熔断 |
| 投递进展同步 | BOSS直聘和智联招聘当前可见的消息/申请页中，识别明确状态并记录变化 |
| 本地数据台账 | 运行协调与进展台账分开保存；不保存整页正文、Cookie 或账号凭据 |
| AI 完全可选 | 不填 API Key 也能使用核心能力；需要时再使用自己的 DeepSeek 或 OpenAI Key |
| 子方向与简历定位 | 探索池用于发现候选，三个主投子方向分别保存词表、简历版本名称和定位摘要 |
| 简历适配度 | 用当前子方向的真实摘要对照 JD 工具、语言、学历与年限，单独判断资格缺口 |

## 子方向与简历定位

“AI / 数据 / 用户”适合作为探索池，不适合让一份简历同时承担所有定位。v0.9.42 新增三个主投方向：

| 子方向 | 简历主线 | 数据与运营证据的位置 |
| --- | --- | --- |
| 数据分析 / 业务分析 | 数据清洗、报表、指标、可视化与业务结论 | 数据是核心能力，运营经历用于说明业务理解 |
| 用户研究 / 内容研究 | 访谈、问卷、文本分析、研究报告与内容判断 | 数据是研究方法，内容与叙事是表达出口 |
| AI 应用 / 产品运营 | 工作流、提示词、RAG、评测、场景设计与落地 | 数据与用户研究用于定义场景和评估效果 |

每个方向可以填写独立的“简历定位摘要”。AI 评估会优先使用当前方向的摘要；留空时再回退到通用个人摘要。投递记录和进展台账会保存方向及简历版本名称，方便后续比较不同定位的真实反馈。

旧设置升级时只会补入三个新方向，不覆盖原词表、摘要、简历定位或平台映射。建议先为每个平台选择本期真正要投的主方向，再把原“AI / 数据 / 用户”保留为探索池。

### 简历适配度怎么计算

- 只读取当前子方向的简历定位摘要；为空时再使用通用摘要；两者都为空时显示“待填简历证据”，不推断能力。
- 先识别 `岗位职责 / 任职要求 / 加分项 / 优先条件` 等段落；岗位职责里出现的工具不算候选人缺口。
- 能力要求分为“硬条件、核心能力、加分偏好、宽泛素质”。只有“必须、仅限、只接受、要求”等明确强度才进入硬门槛。
- “优先、加分、更佳、欢迎”等表达只记加分项，不因缺少证据直接跳过。
- 沟通、学习、责任心、抗压、团队合作等宽泛素质不扣分。
- 专业、最高学历、统招/全日制形式、相关全职年限由设置页结构化填写；未填写时只提示人工核对，不凭猜测硬拦。
- 只有明确限定专业、学历/学历形式、英语证书或较高年限且实际不符时，才形成硬性缺口。
- 1–3 年等边界要求只提示风险，不直接当成硬拒绝。

自动巡航默认启用简历适配度闸门，默认最低适配分为 `55`。摘要为空时不会拦截；摘要已填写时，硬性缺口直接跳过，其余低于阈值跳过。以上判断只基于你填写的摘要，不是对真实能力的认证。

## 进展同步能读到什么

当前优先适配 BOSS直聘和智联招聘。扩展只会把当前登录页面上**明确出现**的文字识别为进展：

- 已投递简历、附件简历已发送
- 消息已送达、消息已读
- 简历已查看、已回复
- 感兴趣、约面
- 不合适、婉拒或未通过

“没有扫到新状态”只会保持原状，**不会推断成无回应或拒绝**。邮件、短信、微信和电话通知不在浏览器页面能力范围内。

## 隐私边界

- 所有设置、运行记录和进展台账都保存在本机 `chrome.storage.local`。
- 不调用招聘平台内部接口，不读取 Cookie，不绕过验证码或风控提示。
- 默认个人摘要为空；用户只填写自己愿意交给模型分析的内容。
- API Key 仅在主动配置可选 AI 能力时使用，不会发送到扩展作者服务器。
- 权限只有 `storage`、`tabs` 与按需申请的可选模型域名。

完整说明见 [docs/PRIVACY.md](docs/PRIVACY.md)。

## 安装

### 从 Release 安装

1. 打开 [最新 Release](https://github.com/jumpzuma/job-apply-assistant/releases/latest)，下载 `job-apply-assistant-v0.9.44.zip`。
2. 解压到长期保留的文件夹，例如 `D:\Extensions\job-apply-assistant`。
3. 在 Edge 打开 `edge://extensions/`，或在 Chrome 打开 `chrome://extensions/`。
4. 开启“开发人员模式”。
5. 点击“加载解压缩的扩展”，选择直接包含 `manifest.json` 的文件夹。
6. 登录招聘平台并刷新页面，右下角会出现“求职助手”悬浮球。

### 从源码运行

```powershell
git clone https://github.com/jumpzuma/job-apply-assistant.git
cd job-apply-assistant
node --test tests/resume_fit.test.cjs tests/progress.test.cjs tests/matcher.test.cjs tests/coordinator.test.cjs
```

扩展本身不需要 Node。Node 只用于离线测试。

## 首次配置

1. 打开扩展设置，为每个平台选择自己的投递方向。
2. 填写你愿意交给模型使用的个人经历摘要；不要填写手机号、邮箱、身份证号、密码或 Cookie。
3. 检查方向词、能力词、排除词、城市、薪资和企业筛选。
4. 先手动“扫描当前页”，确认字段、薪资和企业信息读取正常。
5. 如需自动投递，先用很低的平台每日上限观察，并随时准备停止。
6. 在 BOSS/智联消息页点击“同步投递进展”，确认状态与页面一致。

## 真实验证范围

- 已在本机 Edge 真实登录页面验证 BOSS 消息页与智联 `i.zhaopin.com/im` 的进展提取。
- BOSS 和智联的列表滚动链路覆盖内层列表、外层页面、持续加载与超时恢复。
- 不同账号、地区、平台灰度和网页改版仍可能产生差异；发现识别不到或误识别时请附平台、页面类型和脱敏后的状态文字反馈。
- 自动投递不能保证在所有页面版本中找到正确按钮；找不到时会保守跳过。

## 测试与文档

```powershell
node --test tests/resume_fit.test.cjs tests/progress.test.cjs tests/matcher.test.cjs tests/coordinator.test.cjs
```

当前共 **98** 项离线测试。

- [完整使用说明与平台差异](docs/REFERENCE.md)
- [架构与数据流](docs/ARCHITECTURE.md)
- [隐私与权限](docs/PRIVACY.md)
- [更新日志](CHANGELOG.md)
- [产品介绍页源码](docs/index.html)
- [发布与社区分享素材](docs/LAUNCH_KIT.md)
- [贡献指南](CONTRIBUTING.md)
- [安全问题报告](SECURITY.md)

## 项目结构

```text
src/
  adapters.js      五平台域名、卡片和详情 DOM 解析
  matcher.js       本地评分、过滤与招呼语
  autopilot.js     按钮识别、滚动、弹窗、分页与风控停止
  progress.js      BOSS/智联进展识别与会话身份
  resume_fit.js    简历证据与 JD 要求的独立适配判断
  content.js       页内面板、手动扫描和自动巡航
  background.js    多标签页协调、额度、租约、熔断和进展台账
  popup.*          五平台指挥台
  options.*        方向、筛选、模型和自动运行设置
tests/             离线逻辑与并发协调测试
docs/              使用说明、隐私、架构、Landing Page 和发布素材
```

## 参与

- 发现可复现问题：使用仓库的 Bug Report 模板，并移除姓名、公司、岗位链接和聊天隐私。
- 想讨论工作方式或新平台：欢迎在 Discussions 发起话题。
- 提交代码前请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)，并保持“只读可见 DOM、默认不自动点击、隐私本地优先”的设计边界。

## 许可证

[MIT](LICENSE)。第三方研究来源和兼容性说明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
