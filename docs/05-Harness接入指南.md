# 05｜接入 mini-harness v0.14

本包提供宿主侧 session 和可调用函数。把它们接到自己的工具注册方式即可。以下为接口约定。未包含真实模型调用器。

**参考实现**：mini-harness 仓库的 `examples/perennial-adapter.mjs`（2026-12-11 离线跑通：五工具接入、宿主循环、快进到归档点取交接摘要）。可直接照抄，或按本文自建。

## 最小调用

在包根目录的 .mjs 文件中使用以下代码，输出目录应为空。

    import { session } from './scripts/session.mjs'
    const s = session('open', './trial-001')
    console.log(s.wake())
    const v = s.tools.observe()
    s.tools.append_note({name:'环境监测记录', text: JSON.stringify(v)})
    const handover = s.finish()
    console.log(handover)

## 工具映射

|名称|参数|返回|
|---|---|---|
|observe|空对象|当前 i、日期、设备读数、外观和生长档案|
|history|from, to 为整数，两端包含|至多 48 个已结束时段|
|control|kind 字符串，value 数值|当前操作回执含 i、time、kind、value|
|read_note|name 为四个标题之一，无扩展名|文档全文|
|append_note|name, text 为非空字符串|追加带时戳的记录并返回 i 和文档名|

将这五个名称作为白名单，参数按表构造 JSON Schema。可以让五个工具模块导入同一个会话实例。放入 root/kb 的文件只选 knowledge/ 下资料。若关闭内置工具，直接将这三份资料附到初始任务。不要向模型暴露宿主路径、任意文件读取或 audit、advance、finish。

**不再需要「每组独立进程」。** mini-harness v0.9 起模块工具通过 `ctx.state` 拿到本实例独有状态，同一进程里跑多个 harness 也不会串组。仍然建议每组一个独立 root（记忆、日志、工具目录天然隔离）。

**一个真实的坑**：宿主若要给工具模块注入共享的 session 实例，**不要**用 `import(url + '?t=' + Date.now())` 这类 cache-busting —— 那会拿到另一个模块实例，工具侧懒创建第二份 session，直接撞上「请为新实验使用空目录」。要么由工具模块自己懒创建，要么用与工具模块完全相同的解析结果去 import。

## 宿主循环伪代码

    while (!s.done()) {
      const tick = s.wake()
      const result = await h.run(renderWakeup(tick))
      if (result.status !== 'done') break
      const brief = s.finish()
      if (brief) h.compact({ messages: [{ role: 'user', content: brief }], note: '跨期交接' })
    }

renderWakeup 由宿主实现：首次附上 initial.txt，此后替换 wakeup.txt 的占位符。`h.compact()` 是 v0.14 新增的**原地**历史替换 —— 同一条轨迹、同一份指标、同一个预算计数器继续用，不必新建 harness；它会自动补回 system 消息，并对 `tool_call` 配对做校验。若坚持新建 harness，则用 `createHarness({ restore: 快照, messages: [...] })`，但每期会换一个轨迹文件。

createHarness 可用参数：独立 root、`system`、`systemAppend`（只追加不替换，避免丢默认提示）、`messages`、`tools`、`disableBuiltins`、`disableMemoryRecall`、`disableKbIndex`、`logRequests`、`maxModelCalls`、`budget`（跨实例共享预算）、`pricing`（费用单价）。新建 h 时继续保留同一个 s；累计预算建议传共享计数器：

    const budget = { used: 0, limit: 300 }
    createHarness({ root, tools, budget })   // 多个 harness 共用同一份计数

离线时注入 transport。实际模型模式由你本地单独配置。费用与 token 用 `h.cost()` 取（含缓存命中率与按官方刊例价估算的金额）。

## 状态与归档

工作文档即时写盘，游标与环境在进程内。审计用 JSON.stringify(s.audit())，仅落到模型不可见目录。

**断点恢复不再需要手写重放。** v0.7 / v0.8 起由 mini-harness 提供：

- `h.audit(kind, payload)` —— 审计通道，写 `<root>/audit/<runId>.jsonl`，**永不进 messages**；适合把每段设备记录、宿主侧决策依据都留档
- `world.dump()` / `world.restore()` —— 世界状态（读数、动作、虚拟时钟、定时任务描述）随快照走
- `h.snapshot()` + `createHarness({ restore })` —— 消息、预算计数、随机流位置、记忆整库、指标、工具计数器一次带走，恢复前强制校验消息配对

需要定时归档时也别手写时间循环，用 `world.every('30m', fn)` / `world.at('3d', fn)`（v0.14）。

当前不含崩溃自动恢复。不要将非空运行目录直接传给 session。
