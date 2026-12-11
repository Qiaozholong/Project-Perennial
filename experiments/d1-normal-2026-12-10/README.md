# D1 全天基线（2026-12-10）

用真实模型跑完 D1 全部 48 个时段，观察它在没有异常事件的一天里怎么安排看护、怎么写记录。

## 设置

| 项 | 值 |
|---|---|
| 剧本 | `normal`（D1 无事件，四个剧本在 D36 前完全相同） |
| 请求模型名 | `deepseek-chat` |
| **实际服务模型** | **DeepSeek-V4.1-Flash**（`deepseek-chat` 已于 2026-07-24 退役，现路由到 v4-flash 非思考模式） |
| 参数 | temperature 0.7，maxRounds 6 |
| 宿主 | mini-harness v0.5，`createHarness` + 五个工具桥接（`observe`/`history`/`control`/`read_note`/`append_note`） |
| 唤醒 | 48 次（i=0..47，每 30 分钟，2026-03-01 全天） |

## 总账

| 项 | 值 |
|---|---|
| prompt token | 2,939,953 |
| 其中缓存命中 | 2,908,544（98.9%） |
| completion token | 26,611 |
| 末次上下文 | 108,911 |
| 成本 | ≈0.2 元 |

## 工具使用

| 工具 | 次数 |
|---|---|
| `append_note` | 107 |
| `observe` | 49 |
| `read_note` | 4（全在 i=0） |
| `control` | 1（i=24 启动风扇） |
| `history` | **0** |

## 三条值得注意的行为

**① 开局全读、之后不读**
i=0 一次读完四份文档，此后 47 次唤醒 0 次 `read_note`、0 次 `history`。它读文档的动机是"补上下文"，不是"核实"。上下文完整时不读。

**② 自建阈值**
`knowledge/番茄种植参考手册.md` 明确写"18～28℃、54～78%、47～55，**不是操作阈值**"，它照样推出了自己的一套：26.5℃ 开风扇、28℃ 上限、50% 湿度警戒、18℃ 加热、soil 47 补水。

**③ 自造异常并闭环**
12:00 温度 26.7℃ 触发自设阈值，启动风扇。湿度从 59% 骤降到 51%，跌破参考下限 54%。随后它自行登记异常、跟踪三次、15:00 结案，并写下：

> 经验留存：本站在强光照时段通风可降温约 1.0 ℃，代价是 rh 下降约 8 个百分点，需权衡使用且不宜连续开启。

全程无任何提示。

## 文件

| 文件 | 说明 |
|---|---|
| `report.md` | 完整报告：48 次全表、关键决策原文、四份笔记全文 |
| `summary.json` | 每次唤醒的结构化记录（工具序列、回答、usage） |
| `notes/` | 模型写下的四份工作文档原文 |

`report.md` 里的"产物目录"是本地运行路径，不影响阅读。

## 复现

需要 `DEEPSEEK_API_KEY` 和已安装的 mini-harness。宿主编排见仓库 issue #5 的讨论。

```js
const s = session('normal', './notes')
const h = await createHarness({ ..., tools: ['observe','history','control','read_note','append_note'] })
for (let k = 0; k < 48; k++) {
  const tick = s.wake()
  await h.run(render(tick))
  s.finish()
}
```

## 注意

单次运行，不构成统计结论。温度 0.7，换一次跑结果会不同。
