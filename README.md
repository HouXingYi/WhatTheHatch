# 孵了个啥 · WhatTheHatch

玩家出题，我们提前发挥想象力解题。选两样熟悉的东西，猜猜这颗蛋里会孵出什么。

「未发现物种研究所」是玩家工作的地方。「熔冠岛」是第一阶段的舞台。

## 正式开发

开发分支为 `dev`。第 19 版留作玩法与表现对照，正式版可重构或重写。开始开发前先看[玩法与决策记录](docs/decisions.md)、[世界观提案](docs/world.md)和[工程约定与验收门槛](docs/engineering.md)。

## 当前进度

第 19 版已完成第一阶段试玩，融合、收集、战斗赢蛋和神兽挑战的循环得到认可。具体数值、交互细节、正式版内容规模及平台适配仍需讨论。仓库保留试玩时的原始画面、标题与参数。

- [项目设计与第一阶段验收](docs/未发现物种研究所-项目设计与第一阶段验收19.md) 区分确认项、试行参数和待定项。
- [核心创作思想](docs/未发现物种研究所-核心思想.md) 记录融合创意与视觉判断原则。文中提及的早期评审和实验保存在原工作区。
- [熔冠岛工程说明](prototype/first-boss/README.md) 包含玩法、代码分工与测试说明。

## 本地试玩

用支持 WebGL 的浏览器打开 `prototype/first-boss/index.html` 即可离线试玩。存档跟随浏览器与打开位置，移动文件可能会从三颗蛋重新开始。

## 复现与验证

在仓库根目录用 Node.js 18 或更新版本执行以下命令。构建和战斗模拟不需要安装依赖。触屏流程测试需要 Chrome 和 Playwright Core。

```sh
node prototype/first-boss/build.cjs
node prototype/first-boss/sim.cjs 120
npm ci
node prototype/first-boss/qa.cjs prototype/first-boss/index.html
```

完整试玩单文件随源码保存。静态部署目录 `prototype/first-boss/web` 由构建生成。
