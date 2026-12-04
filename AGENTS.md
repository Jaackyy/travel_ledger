# 记账项目维护说明

## 项目目标

这是一个为 iPhone 设计的人民币/韩币双币离线旅行记账 PWA。正式网站为：

- https://jaackyy.github.io/travel_ledger/

应用是纯静态网页，正式发布内容全部位于 `dist/`。GitHub Pages 由 `.github/workflows/pages.yml` 自动部署。

## 目录约定

- `dist/`：唯一的正式应用代码与资源。
- `.github/workflows/pages.yml`：GitHub Pages 自动发布。
- `README.md`：面向人的简要说明。
- `AGENTS.md`：Codex 的长期维护规则。
- `.openai/`、`local-iphone/`：仅限本机，包含本地配置或证书材料，严禁提交。
- 账目 JSON 备份、证书、私钥、密码和 `.mobileconfig` 文件严禁提交。

保持根目录简洁，不要添加无用途的临时脚本、截图、日志、构建产物副本或重复文档。

## 数据安全与兼容性

- 账目仅保存在浏览器 `localStorage`，主键名为 `travel-ledger-v1`。
- `trip-ledger-v1` 仅作为旧版本数据迁移与回退兼容键保留，不得移除。
- 不得在没有完整数据迁移逻辑的情况下修改键名、清空数据或改变已有记录结构。
- 程序更新不得覆盖、重置或上传用户账目。
- 备份继续使用 JSON，新根格式标识为 `travel-ledger-backup`，格式版本为 `1`。
- 导入必须继续接受旧根格式标识 `trip-ledger-backup`。
- 导入必须继续兼容所有既有的 v1 备份。
- 导出文件名格式为 `记账备份_YYYYMMDD_HHMM.json`，时间固定使用 `Asia/Shanghai`。
- 不添加服务器端账目同步，除非用户明确要求并确认隐私方案。

## 版本规则

- 当前正式版本为 `v1.0.10`。
- 每次用户可见的正式更新都递增补丁版本：`v1.0.1`、`v1.0.2`……
- 每次发布必须同步更新：
  - `dist/app.js` 中的 `APP_VERSION`；
  - `dist/index.html` 中标题旁的可见版本，按用户要求显示 `v1.0.1`；
  - `dist/index.html` 的 CSS/JS/manifest/font/icon 查询版本；
  - `dist/sw.js` 的缓存名称及资源查询版本；
  - `README.md` 的当前正式版本。
- 可见版本保持黑色华文楷体、非粗体，位于“记账”标题右下角。
- 发布提交使用 `Release vX.Y.Z`；正式发布建立同名 Git 标签。

## 设计与交互约束

- 保持现有 iPhone 竖屏布局、尺寸、间距和华文楷体风格，除非用户明确要求调整。
- `dist/STKaiti.woff2` 是经过优化的应用字体，不要恢复 12MB 的原始 TTF。
- 数字金额继续使用现有数字字体规则，不要套用楷体导致数字基线不齐。
- 底部“记账 / 开销 / 统计”不可长按选中。
- 黑色提示框不可选中，显示约 3 秒，切换页面时立即消失。
- 拖动记录时只有实际改变顺序的落点才显示一条插入线；原位置上下不显示线。
- 平摊金额必须以最小货币单位分配，所有人份额之和必须严格等于原总额。

## 修改与验证

修改前先阅读相关 HTML、CSS 和 JavaScript，不要凭猜测覆盖已有细节。保持用户现有改动，不进行无关重构。

每次发布至少执行：

```text
node --check dist/app.js
node --check dist/ui.js
node --check dist/sw.js
```

同时验证：

- `dist/manifest.webmanifest` 是有效 JSON；
- 新版本号在所有规定位置一致；
- Service Worker 的缓存资源路径全部存在；
- 导入旧备份仍兼容；
- 与本次需求相关的逻辑有针对性测试；
- `git status` 中没有证书、私钥、备份或临时文件。

## 发布流程

每次完成项目更新后，直接同步到 GitHub 并发布到 iPhone 使用的 PWA 正式网站，无需再次确认版本递增或发布。

1. 完成修改与本地验证。
2. 按版本规则递增版本号。
3. 提交到 `main` 并推送 GitHub。
4. 建立并推送同名版本标签。
5. 等待 GitHub Pages Actions 成功。
6. 请求正式网站并确认它已经返回新版本，而不是只确认 Git 推送成功。
7. 最终回复必须明确区分“仅本地完成”与“已同步 GitHub 并正式发布”。

如果云环境没有直接推送权限，创建 PR，并明确提醒用户合并后才会触发正式发布；不要把未合并的 PR 描述成已上线。

