# 《孵了个啥》发布台账

当前分支上的构建结果可能领先于各平台。复查送审内容请按下表取包。新版本追加一行，保留已提交的原始记录。平台状态按记录时间解读。

| 渠道 | 渠道版本 | 核心 | 源码 | 状态与归档 |
| --- | --- | --- | --- | --- |
| 小红书 | 1.0.0 | 2.0.0 | `xhs/v1.0.0` · `f3598c7` | 2026-12-29 17:47 北京时间已送审。17:48 列表与详情均为审核中。[原包](xhs/1.0.0/WhatTheHatch-minitool.zip) · [图标](xhs/1.0.0/icon.png) · [封面](xhs/1.0.0/cover.png) · [回执摘要与校验值](xhs/1.0.0/record.json) |

玩法基线是 `core/v2.0.0`（`79c5a4a`）。小红书 1.0.0 含专用适配与手动赞赏入口。送审代码最初在工作区内，送审后补固化到 Git，随后从独立检出重建成功。此前版本历史接口曾返回找不到小工具，保留列表与详情的实际结果。此处没有记录审核通过或上线。

重构后的首个本地候选为小红书 `1.0.1`，见[渠道配置](../../channels/xhs/publish.json)和[回归记录](platform-regression.md)。未上传、未送审、未打正式渠道标签。后续发版前核对平台可用版本号。Web 和鉴赏版仅供本地验证。

## 恢复与验证

1. 在新的空工作树检出对应渠道标签，保留当前开发目录。原包可直接从 `docs/releases/xhs/1.0.0/` 读取。
2. 使用 Node 20.18.1、npm 10.8.2。在对应标签安装锁定的依赖，运行该版本自己的构建命令。首次送审的 ZIP 使用了本地时区的时间字段，原环境为 UTC+8。
3. 比对 SHA-256。历史原件和重建产物放在不同目录。哈希不一致时先检查依赖、时区、资源和换行，再判断差异。

```powershell
git worktree add --detach ../hatch-xhs-100 xhs/v1.0.0
Set-Location ../hatch-xhs-100
npm.cmd ci
node tools/release.mjs --mini
Get-FileHash -Algorithm SHA256 docs/releases/xhs/1.0.0/WhatTheHatch-minitool.zip
Get-FileHash -Algorithm SHA256 dist/WhatTheHatch-minitool.zip
```

两个值均应为 `554c986821a83b59cf68c6522d073accfacd85da0cdbc1a3d4b3a42266007209`。新构建命令及回滚流程见[多平台手册](../platforms.md)。

## 后续记录模板

- 渠道、应用 ID、核心版本、渠道版本、Git 提交及不可移动的渠道标签。
- 私有归档位置、原始 ZIP、图标、封面和文件摘要。保留 `dist/manifests/<id>.json`，记录 Node、npm 和构建命令。
- 预览结果、真实受理时间、审核及上线状态、费用、权限和能力选择。收到新状态后追加时间与依据。
- 受影响的存档或回放规则、兼容验证、异常处置和可恢复的上个稳定版本。
