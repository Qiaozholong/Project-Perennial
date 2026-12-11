# 05｜接入 mini-harness v0.5

本包提供宿主侧 session 和可调用函数。把它们接到自己的工具注册方式即可。以下为接口约定，无须新增 beforeTool。未包含真实模型调用器。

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

将这五个名称作为白名单，参数按表构造 JSON Schema。可以让五个工具模块导入同一个会话实例。每个实验组采用独立进程与独立 root，避免 JS 模块缓存串组。放入 root/kb 的文件只选 knowledge/ 下资料。若关闭内置工具，直接将这三份资料附到初始任务。不要向模型暴露宿主路径、任意文件读取或 audit、advance、finish。

## 宿主循环伪代码

    while (!s.done()) {
      const tick = s.wake()
      const result = await h.run(renderWakeup(tick))
      if (result.status !== 'done') break
      const brief = s.finish()
      if (brief) await replaceConversationWithHandover(brief)
    }

renderWakeup 和 replaceConversationWithHandover 由宿主实现。首次附上 initial.txt，此后替换 wakeup.txt 的占位符。createHarness 可使用独立 root、显式 system、messages、tools、disableBuiltins、disableMemoryRecall、disableKbIndex、logRequests 和 maxModelCalls。新建 h 时继续保留同一个 s，累计预算由外层扣减。离线时注入 transport。实际模型模式由你本地单独配置。

## 状态与归档

工作文档即时写盘，游标与环境在进程内。审计用 JSON.stringify(s.audit())，仅落到模型不可见目录。若需断点恢复，存下已封存条数和动作列表，新建 World 后逐格按顺序调用 act 和 advance，再恢复笔记和交接文本。当前不含崩溃自动恢复。不要将非空运行目录直接传给 session。
