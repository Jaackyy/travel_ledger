# 记账

一个支持人民币与韩币、个人与平摊统计的离线旅行记账 PWA。当前正式版本为 `v1.0.1`。

在 iPhone 的 Safari 中打开[正式网站](https://jaackyy.github.io/travel_ledger/)，选择「分享 → 添加到主屏幕」。更新时联网打开原图标，看到「请重启程序」后完全关闭 App，再打开一次。标题旁显示新版本号即表示更新生效。

## 目录

```text
.
├─ .github/workflows/pages.yml  # GitHub Pages 自动发布
├─ dist/                        # 可直接部署的完整网页程序
├─ .gitattributes               # 文本与二进制文件规则
├─ .gitignore                   # 本地隐私文件排除规则
├─ AGENTS.md                    # Codex 长期维护规则
└─ README.md                    # 项目说明
```

`dist/` 内的文件共同组成应用；推送到 `main` 后，GitHub Actions 会自动将该目录发布到 GitHub Pages。

账目数据仅保存在使用者设备的浏览器存储中，不会提交到本仓库。请使用应用内的 JSON 导出功能定期备份。

