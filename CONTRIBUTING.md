# 贡献指南

## 开始之前

这个项目优先保护用户账号、隐私和可停止性。涉及自动点击、权限或数据采集的改动，需要说明：

- 为什么现有实现不够；
- 如何避免重复点击和误点击；
- 是否增加新的浏览器权限或第三方请求；
- 遇到登录、验证码、频控和页面异常时如何停止。

## 开发

项目没有运行时依赖。安装 Git 与 Node.js 后即可：

```powershell
node --test tests/progress.test.cjs tests/matcher.test.cjs tests/coordinator.test.cjs
```

修改 JavaScript 后至少运行：

```powershell
node --check src/autopilot.js
node --check src/progress.js
node --check src/content.js
node --check src/background.js
node --check src/popup.js
```

## 提交原则

- 不提交 API Key、Cookie、真实简历、真实聊天记录或未脱敏截图。
- 新平台或页面改版需要同时给出脱敏后的页面结构与回退行为。
- 高风险点击逻辑必须有明确的硬门槛和停止路径。
- 新增可测试的纯逻辑时优先补充离线测试。
- 用户可见行为变化请更新 `CHANGELOG.md` 和相关文档。
- 不通过伪造 Star、下载量、用户评价或平台授权关系进行推广。

## 问题反馈

- 可复现故障：使用 Bug Report。
- 功能建议：使用 Feature Request，并说明希望解决的真实求职问题。
- 讨论型话题：使用 GitHub Discussions。
- 安全风险：按 [SECURITY.md](SECURITY.md) 私密报告。

提交贡献即表示你同意以项目 MIT License 发布代码。
