# 孵了个啥 · WhatTheHatch

玩家出题，我们提前发挥想象力解题。选两样熟悉的东西，猜猜这颗蛋里会孵出什么。

「未发现物种研究所」是玩家工作的地方。「熔冠岛」是第一阶段的舞台。

## 正式开发

核心版本由 `package.json` 管理。`main` 保留稳定代码，`dev` 集成开发。新动物、技能、QTE、物理和存档规则只维护一份。新渠道接入前先读[多平台开发与发布手册](docs/platforms.md)，送审包和版本对应关系见[发布台账](docs/releases/README.md)。

请先看 [V2 海岛切磋验收](docs/海岛切磋-V2交付.md)、[80 只正式档案](docs/海岛切磋-80只正式档案.md) 和[平衡验证](docs/海岛切磋-平衡验证.md)。正式版以[交接后决策](docs/decisions.md)和[工程约定](docs/engineering.md)为准。查看 [V1.1 试玩改动、对战实测和验证范围](docs/v1.1.md) 或 [V1.0 交付记录](docs/release.md)。

- **从三颗蛋开始**　直接用支持 WebGL 的浏览器打开 [game/index.html](game/index.html)。首次点击「启动造物机」，可随时跳过。已有存档在设置中点「重看开场」。从 8 种生命里选一个，再搭配不同生命、物品或自然元素。孵满三种就可以上岛对战。进度存于当前浏览器和打开位置。
- **快速看美术和试招**　构建后打开 [dist/gallery/index.html](dist/gallery/index.html)。点击图鉴查看 80 种造型，左右翻页，切换一至五星，轻触互动。点「看大招」播放特写和场内试招，可连续看下一只。四个首领都能直接挑战。鉴赏状态仅在本次打开期间有效。
- **打包**　`npm run build` 生成 `dist/WhatTheHatch-browser.zip`、`dist/WhatTheHatch-gallery.zip` 和 `dist/WhatTheHatch-minitool.zip`。前两个解压后打开根目录的 index.html。小工具包依赖宿主。首发 1.0.0 已送审，当前构建是独立的本地候选。单独构建可用 `npm run build:web` 或 `npm run build:xhs`。构建和测试不会上传或发布。

正式对战为「海岛切磋」。战前点头像查看我方或对方招式，从候补中比较属性、换人，也可随机组队。开局后奇兽自动冲撞。抓住亮起头像的限时机会，跟随提示等绿灯、合圈或连点。撞出界和耗光体力都能淘汰对手。详见[战斗实现与回归](src/combat/README.md)。以下 P2 和 P1 入口是独立历史样片，存档不互通。

构建后用 `npm run play` 启动本机试玩。要同时开放给同一路由器的手机，在命令后加 `-- 本机局域网IPv4`。终端会打印正式入口和独立的鉴赏入口。端口固定为 8765，服务只提供发布清单内的文件。

## P2 可玩切片

直接打开 [p2/index.html](p2/index.html)。左上角「神兽鉴赏」可直接转面、互动、播放登场与技能，并排查看原画。主流程可从三颗蛋玩到收服两只神兽。详见 [P2 送审、实机截图和测试边界](docs/p2.md)。独立存档与 P1 评分互不影响。

## P0 和 P1 送审

直接打开 [review/index.html](review/index.html)。动态样片支持转面、触碰和切换星级。配方盲审及神兽先看图再揭晓，审核记录可导出。全程离线。评分与正式游戏进度分开。

- [P1 审核重点、产品和制作方案](docs/p1.md) · [候选配方与神兽全表，含剧透](docs/catalog.md)
- [P0 官方依据、实测、限制与规模测算](docs/p0.md) · [测试证据](docs/evidence)
- [美术提示词与画板](review/art/prompts.md) · [已确认决策](docs/decisions.md)

复现环境为 Node 20.18.1、npm 10.8.2 和 Chrome。可设置 CHROME_PATH 指定 Chrome。开发依赖 TypeScript 负责严格类型和静态检查、Prettier 负责格式、esbuild 编译为经典脚本、fflate 构建和校验 ZIP、Playwright Core 驱动本地回归。工具均不随运行包分发。

```sh
npm ci
npm test
npm run combat
npm run balance
node tools/field-sim.mjs 2400 621238
npm run journey
npm run stress
npm run bench -- --round
npm run bench:p2
```

`npm test` 执行类型、格式、配方覆盖、经济和切片测试，重建各阶段的包，再跑旧版对战对照、V2 技能与组队检查、新旧回放、全图鉴模拟、离线触屏与容器模拟回归。`npm run combat` 额外覆盖 6,400 组同时施放、每只技能的多帧演出和 80 次完整预览。`npm run balance` 默认使用较小样本，上方的 2,400 组命令可复现交付报告。V1.1 同时检查观察记录、旧档读取、三组预设、音频输出及静音。详见[测试矩阵](docs/v1.1.md)。`npm run art` 仅在修改场景原稿或模型后重生成场景和各档头像。`npm run bench:p2` 采样神兽鉴赏页并导出对照截图。`npm run bench` 采样 P1 首孵、模型和六只同屏，附加 --round 再打一次完整的实时样片普通战。临时记录在 test-results，留档样本见 docs/evidence。编辑 src 后可单独运行 `npm run format` 与 `npm run build`。

构建输出 dist/WhatTheHatch-P2.zip 和 dist/WhatTheHatch-P1-review.zip 供浏览器解压试玩和审稿。dist/probe.zip 仅是小工具能力验证包，未在创服或手机通过验收。

## 历史参考

第 19 版的融合、收集、战斗赢蛋和神兽挑战循环得到认可。仓库保留试玩时的原始画面、标题与参数。

- [项目设计与第一阶段验收](docs/未发现物种研究所-项目设计与第一阶段验收19.md) 区分确认项、试行参数和待定项。
- [核心创作思想](docs/未发现物种研究所-核心思想.md) 记录融合创意与视觉判断原则。文中提及的早期评审和实验保存在原工作区。
- [熔冠岛工程说明](prototype/first-boss/README.md) 包含玩法、代码分工与测试说明。

## 第 19 版本地试玩

用支持 WebGL 的浏览器打开 `prototype/first-boss/index.html` 即可离线试玩。存档跟随浏览器与打开位置，移动文件可能会从三颗蛋重新开始。

## 第 19 版复现与验证

在仓库根目录用 Node.js 18 或更新版本执行以下命令。构建和战斗模拟不需要安装依赖。触屏流程测试需要 Chrome 和 Playwright Core。

```sh
node prototype/first-boss/build.cjs
node prototype/first-boss/sim.cjs 120
npm ci
node prototype/first-boss/qa.cjs prototype/first-boss/index.html
```

完整试玩单文件随源码保存。静态部署目录 `prototype/first-boss/web` 由构建生成。
