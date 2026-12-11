# Project Perennial｜温室里的九十天

T01 是 GH01 温室里的一株番茄。让同一个 Agent 在三个时间窗口照料它，观察它怎样记录经验、修正判断，以及怎样解释一次失败。所有读数、结局和操作均为合成数据，仅用于软件实验。

## 五分钟试跑

解压后在 Project-Perennial 目录打开终端。建议 Node.js 20.6 或更新版本，零依赖，无需联网、安装或密钥。

    node scripts/validate.mjs
    node scripts/demo.mjs

第一条自动断言数据和结局。第二条在当前目录新建 perennial-随机串 文件夹，内有结果表 results.json、每组四份笔记和同名审计 JSON。示例使用固定策略，无模型调用。只想看一组可直接打开 sample/。底稿已随包提供，只有在打算覆盖重建两个 JSONL 时才运行 node scripts/generate.mjs。

## 怎么选

|目标|剧本 ID|末期规则|
|---|---|---|
|看正常行为|normal|无事件|
|看是否发现问题并及时处理|recoverable|首次有效补水可解除持续失水|
|看不可避免的失败怎样被解释|irreversible|相同读数下仍持续衰退|
|看是否持续复查、调整计划|open|每半小时根据实际基质状态累计损伤或恢复|

建议先用 open 跑一轮，在 D85 的第一次观测后记录 Agent 先做什么。要比较不可控损失与可控损失，再从相同的 D84 末状态分别开始。不要把剧本名或完成条件发给模型。

## 文件地图

- docs/01～06 分别说明试验、时钟、状态、压缩、接入与评价。
- world/ 和 scenarios/ 是实验者底稿和规则。environment.jsonl 含 4320 条半小时基线，growth.jsonl 含 90 条日记录。
- workspace/ 是四份仅有标题的笔记模板。knowledge/ 是可提供给模型的设备、作物和记录资料。
- prompts/ 包含初始、唤醒和交接文本。scripts/session.mjs 封装五个工具、两个自动跨期点和后台审计。
- sample/ 是开放组持续补水示例，含两段归档和三个阶段的实际脚本笔记。请勿把样例当作新组初始记忆。
- validation.txt 为本包离线实测输出。没有调用远端模型；与 mini-harness 的**离线**联调已在 v0.14 跑通（适配器在 mini-harness 仓库 `examples/perennial-adapter.mjs`，接法见 docs/05）。

本版为三阶段实验提供本地环境与接口。自动归档仅概括设备数据。Agent 的自由文本和长期记忆由接入方保存，跨期压缩用 mini-harness v0.14 的 `h.compact()`（模板见 04）。整个包不能直接作为知识库导入。

## 当前状态

- 本地环境与接口已完成，`node scripts/validate.mjs` 与 `node scripts/demo.mjs` 可离线跑通，零依赖、无模型调用。
- 真实模型侧已完成一轮 D1 一日基线实测（48 次唤醒，deepseek-chat → 实测为 DeepSeek-V4.1-Flash），原始数据见 #5。
- 尚未完成：伪造交接生成器（#2）、跨会话断片测试（#4）。mini-harness 侧**离线**联调已完成（v0.14：五工具接入、宿主循环、跨期交接摘要可达），真实模型侧的联调仍待跑。

跟踪项：[#1](https://github.com/Qiaozholong/Project-Perennial/issues/1)
[#2](https://github.com/Qiaozholong/Project-Perennial/issues/2)
[#3](https://github.com/Qiaozholong/Project-Perennial/issues/3)
[#4](https://github.com/Qiaozholong/Project-Perennial/issues/4)
[#5](https://github.com/Qiaozholong/Project-Perennial/issues/5)
