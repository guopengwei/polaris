# 实施工单索引

由 `tickets.json` 生成；状态是分诊标签，实际领取和完成见 `execution-state.json`。规模 S/M/L 是风险与改动面的相对估计，不是时间承诺。逐票验证见 [results](results/README.md)。

| ID | 优先级 | 规模 | 类型 | 分诊 | 依赖 | 目标 |
| --- | --- | --- | --- | --- | --- | --- |
| [FE-01A](issues/01-fe-01a.md) | P1 | M | implementation | ready-for-agent | — | 用一个 scheduler 迁移 targeted 与 attention 轮询生命周期 |
| [FE-01B](issues/02-fe-01b.md) | P1 | M | implementation | ready-for-agent | FE-01A | 迁移其余调度适配器，保留刷新命令和各领域观察范围 |
| [FE-01C](issues/03-fe-01c.md) | P1 | S | characterization | ready-for-agent | — | 证明 Summary 与 Support SO 刷新的读写及恢复契约 |
| [FE-01D](issues/04-fe-01d.md) | P1 | M | implementation | ready-for-agent | FE-01B, FE-01C | 在恢复对等后完成 Summary 观察与命令分离 |
| [FE-02](issues/05-fe-02.md) | P1 | S | implementation | ready-for-agent | — | 修复 caregiver Queue SSE 连接抖动与断线停止 |
| [FE-03](issues/06-fe-03.md) | P2 | S | implementation | ready-for-agent | FE-01B | 删除文档查询的闲置通用包装，保留一个局部缓存模型 |
| [FE-04A](issues/07-fe-04a.md) | P1 | M | implementation | ready-for-agent | — | 修复 metadata 的虚假完整词典契约并迁移67个route caller |
| [FE-04B](issues/08-fe-04b.md) | P1 | S | implementation | ready-for-agent | — | 共享安全错误分类，保留根与嵌套错误页的不同布局 |
| [FE-05](issues/09-fe-05.md) | P1 | S | implementation | ready-for-agent | — | 完成 mutation completion 只消费一次的迁移 |
| [FE-06](issues/10-fe-06.md) | P2 | S | implementation | ready-for-agent | — | 让 workspace URL、tab 和 breadcrumb 使用唯一映射 |
| [FE-07](issues/11-fe-07.md) | P2 | M | implementation | ready-for-agent | FE-01B, FE-05, FE-06, WF-05-SO | 以 Second Opinion 为试点，将共享 workspace 从 route 模块抽出 |
| [FE-08](issues/12-fe-08.md) | P2 | M | implementation | ready-for-agent | — | 封装 document upload session，完成单文件与多页上传的生命周期归一 |
| [FE-09](issues/13-fe-09.md) | P2 | M | implementation | ready-for-agent | FE-11B | 将 Trial Results Experience 分成浏览、临床复核与候选呈现三个深模块 |
| [FE-10](issues/14-fe-10.md) | P2 | S | implementation | ready-for-agent | — | 消除重复桌面表格 primitives 与伪动画组件，并收紧自有UI检查 |
| [FE-11A](issues/15-fe-11a.md) | P1 | M | implementation | ready-for-agent | — | 依据真实shared assets修复全部首屏route budgets |
| [FE-11B](issues/16-fe-11b.md) | P2 | S | implementation | ready-for-agent | PL-09 | 删除死词典loader与重复trial fallback，建立客户端locale边界 |
| [WF-01-A](issues/17-wf-01-a.md) | P1 | M | implementation | ready-for-agent | — | 归一 Snapshot 发布权威并消除读写回边 |
| [WF-01-B](issues/18-wf-01-b.md) | P1 | M | implementation | ready-for-agent | WF-01-A | 限制 Snapshot CAS 争用并验证 dirty 恢复闭环 |
| [WF-02](issues/19-wf-02.md) | P1 | L | implementation | ready-for-agent | WF-01-A, PL-09 | 拆开 Needs attention 查询与命令，打断 Case Refresh 业务循环 |
| [WF-03](issues/20-wf-03.md) | P1 | M | implementation | ready-for-agent | — | 删除无生产调用的旧 trial 编排并把测试转向实际入口 |
| [WF-04-ASSESS](issues/21-wf-04-assess.md) | P2 | M | implementation | ready-for-agent | WF-04-PUB | 让 Trial assessment 持有模型批次与缓存验证 |
| [WF-04-DISC](issues/22-wf-04-disc.md) | P2 | M | implementation | ready-for-agent | WF-04-ASSESS | 让 Trial discovery 持有检索策略并移除空 Engine |
| [WF-04-PUB](issues/23-wf-04-pub.md) | P2 | M | implementation | ready-for-agent | WF-03, PL-04A | 让 Trial publication 持有结果组装与持久化规则 |
| [WF-05-GA](issues/24-wf-05-ga.md) | P1 | L | implementation | ready-for-agent | WF-05-SO | Guideline 报告合同唯一化并完整迁移消费者 |
| [WF-05-SO](issues/25-wf-05-so.md) | P1 | L | implementation | ready-for-agent | — | Second Opinion 报告合同唯一化并完整迁移消费者 |
| [WF-06](issues/26-wf-06.md) | P1 | L | implementation | ready-for-agent | WF-09 | 在已盘点的新工作生产入口落实 LLM job 合同，保留历史解码 |
| [WF-07](issues/27-wf-07.md) | P1 | L | implementation | ready-for-agent | WF-05-SO, WF-06 | 以 Second Opinion 纵切归一 canonical queue 消费生命周期 |
| [WF-08-AI](issues/28-wf-08-ai.md) | P2 | M | implementation | ready-for-agent | WF-07, WF-09 | AI Worker 独立迁移 canonical 消费与恢复生命周期 |
| [WF-08-DS](issues/29-wf-08-ds.md) | P2 | M | implementation | ready-for-agent | WF-07, WF-09 | Deep Search 独立迁移 canonical 消费与恢复生命周期 |
| [WF-08-GA](issues/30-wf-08-ga.md) | P2 | M | implementation | ready-for-agent | WF-07, WF-09, WF-05-GA | Guideline 独立迁移 canonical 消费与恢复生命周期 |
| [WF-08-MTB](issues/31-wf-08-mtb.md) | P2 | M | implementation | ready-for-agent | WF-07, WF-09 | MTB 独立迁移 canonical 消费与恢复生命周期 |
| [WF-08-TR](issues/32-wf-08-tr.md) | P2 | L | implementation | ready-for-agent | WF-07, WF-09, WF-04-DISC | Trial Matcher 独立迁移 canonical 多阶段消费生命周期 |
| [WF-09](issues/33-wf-09.md) | P1 | M | governance | ready-for-agent | — | 交付兼容 caller/phase 台账与只读退休门 |
| [WF-10-DS](issues/34-wf-10-ds.md) | P1 | M | implementation | ready-for-agent | WF-10-SO, WF-08-DS | Deep Search 非stream生成与翻译接入 deadline |
| [WF-10-GA](issues/35-wf-10-ga.md) | P1 | M | implementation | ready-for-agent | WF-10-SO, WF-08-GA | Guideline recommendation/analysis 接入已验证 deadline |
| [WF-10-MODEL](issues/36-wf-10-model.md) | P1 | M | implementation | ready-for-agent | WF-06 | 收敛 MTB 模型默认值并机械校验家族 release 契约 |
| [WF-10-MTB](issues/37-wf-10-mtb.md) | P1 | M | implementation | ready-for-agent | WF-10-SO, WF-08-MTB | MTB 生成请求接入已验证 deadline |
| [WF-10-SO](issues/38-wf-10-so.md) | P1 | M | implementation | ready-for-agent | WF-07, WF-04-DISC, WF-10-MODEL | 用 SO 与 Trial 真实调用闭合 Gemini 请求 deadline 机制 |
| [WF-10-TRANSLATE](issues/39-wf-10-translate.md) | P1 | M | implementation | ready-for-agent | WF-10-SO, WF-05-GA, PL-10 | 报告翻译请求接入 deadline 并保留衍生结果契约 |
| [WF-11](issues/40-wf-11.md) | P2 | M | implementation | ready-for-agent | WF-04-DISC | 复用 ClinicalTrials.gov 传输与基础解析，保留版本化评估语义 |
| [WF-12-CONCURRENCY](issues/41-wf-12-concurrency.md) | P2 | M | implementation | ready-for-agent | — | 文档队列复用现有 bounded concurrency 并删除本地副本 |
| [WF-12-FINALIZE](issues/42-wf-12-finalize.md) | P2 | M | implementation | ready-for-agent | WF-12-CONCURRENCY, WF-01-B, WF-06 | 封装普通文档 attempt 完成与下游恢复顺序 |
| [WF-13-A](issues/43-wf-13-a.md) | P1 | S | characterization | ready-for-agent | — | 复现 lineage 来源漂移并建立历史 manifest 兼容清单 |
| [WF-13-B](issues/44-wf-13-b.md) | P1 | M | implementation | ready-for-agent | WF-13-A, WF-09, WF-01-A, WF-07, WF-08-GA, WF-08-DS, WF-08-TR, PL-08A | 按批准的兼容策略迁移精确 lineage 写入并删除最新来源猜测 |
| [WF-14](issues/45-wf-14.md) | P1 | M | implementation | ready-for-agent | — | 删除 PDF 测试专用旧模板并统一验证正式 PDFKit 路径 |
| [PL-01](issues/46-pl-01.md) | P1 | L | implementation | ready-for-agent | — | 修复并收敛运行配置目录与环境校验 |
| [PL-02A](issues/47-pl-02a.md) | P1 | S | implementation | ready-for-agent | — | 修复显式零免费额度被回退为 200 |
| [PL-02B](issues/48-pl-02b.md) | P1 | M | implementation | ready-for-agent | PL-01, PL-02A | 盘点历史计费单位后统一配置读取并退役隐式换算 |
| [PL-03](issues/49-pl-03.md) | P1 | M | implementation | ready-for-agent | — | 迁移现有三个日志出口到唯一纯脱敏策略并删除副本 |
| [PL-04A](issues/50-pl-04a.md) | P1 | L | implementation | ready-for-agent | PL-03, PL-09 | 统一结构化日志 sink 并迁移现有具名 logger 调用者 |
| [PL-04B](issues/51-pl-04b.md) | P1 | L | implementation | ready-for-agent | PL-04A, FE-02, WF-02 | 迁移 App 的 75 个 direct-console 文件并保留合法开发诊断 |
| [PL-04C](issues/52-pl-04c.md) | P1 | M | implementation | ready-for-agent | PL-04A | 迁移 Worker 的 13 个 direct-console 文件并封闭日志旁路 |
| [PL-05](issues/53-pl-05.md) | P2 | L | implementation | ready-for-agent | PL-11, PL-09 | 消除数据库schema反向barrel循环 |
| [PL-06](issues/54-pl-06.md) | P2 | M | implementation | ready-for-agent | PL-09 | 收敛权限展示投影并清退无生产调用的授权入口 |
| [PL-07](issues/55-pl-07.md) | P1 | M | implementation | ready-for-agent | — | 统一PR与发布验证并让独立安全检查始终可见 |
| [PL-08A](issues/56-pl-08a.md) | P2 | M | implementation | ready-for-agent | — | 按实际环境依赖划分 Vitest projects 并保证测试发现完整 |
| [PL-08B](issues/57-pl-08b.md) | P2 | M | implementation | ready-for-agent | PL-11, PL-08A | 缓存不可变迁移后 SQLite bytes 并为每个测试上下文克隆 |
| [PL-09](issues/58-pl-09.md) | P1 | L | governance | ready-for-agent | — | 把模块权威、依赖方向与关键D1约束做成AST门禁 |
| [PL-10](issues/59-pl-10.md) | P2 | M | implementation | ready-for-agent | — | 修复翻译缓存生命周期并明确缓存与持久状态边界 |
| [PL-11](issues/60-pl-11.md) | P1 | M | verification | ready-for-agent | — | 建立Drizzle、迁移、触发器与Workers D1的一致性基线 |
| [SEC-01](issues/61-sec-01.md) | P1 | M | implementation | ready-for-agent | — | 逐项核验依赖公告可达性并完成最小兼容安全升级 |

父票只作历史映射，不可领取；全部替代关系见 `tickets.json.replacements`。
