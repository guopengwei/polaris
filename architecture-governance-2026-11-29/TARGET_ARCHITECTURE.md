# 目标架构、依赖方向与状态所有权

状态：拟议设计。以 `7e092c5` 的业务行为为基线；每张实施票采纳其相关 ADR 后才成为运行规范。当前目录并不等同于目标模块：`app/lib/` 同时包含纯领域代码与服务端代码，不能简单禁止所有 Worker → app 导入。

## 1. 运行拓扑保持稳定，代码所有权变清晰

保留 React Router SSR、现有 19 个 Cloudflare 部署目标、D1/R2/KV/Queues/Analytics Engine。不同 Worker 是运行和负载隔离边界，不意味着每一个都需要独立包、数据库或网络服务。

```mermaid
flowchart TD
  Browser["患者与照护团队 UI"] --> App["React Router 与 API"]
  App --> Storage["D1 与 R2 权威状态"]
  App --> Queues["Queues 投递 durable identifiers"]
  Queues --> Document["文档处理与证据发布"]
  Queues --> Refresh["Case Refresh 规划与准入"]
  Queues --> Families["分析家族 Workers"]
  Document --> Storage
  Document --> Refresh
  Refresh --> Storage
  Refresh --> Families
  Families --> Storage
  Families --> Delivery["PDF 与通知"]
  Families --> Providers["外部生成与研究提供方"]
  Delivery --> Storage
```

图表示核心关系，五个 service bindings、全部 queue/cron 与环境声明见 `evidence/worker-topology.json`。配置声明不是生产已部署版本证明。

代码的目标依赖如下；每个模块按实际功能封装，不强制每层都创建类或文件。

```mermaid
flowchart TD
  UI["UI 与局部交互状态"] --> Transport["HTTP 及浏览器资源契约"]
  Route["Route loader 与 action"] --> Application["业务用例与权限组合"]
  Worker["Worker queue 与 cron adapter"] --> Application
  Transport --> Route
  Application --> Domain["纯领域规则与家族契约"]
  Application --> Runtime["现有 llm_jobs 运行机制"]
  Application --> Persistence["有明确 owner 的存储操作"]
  Runtime --> Domain
  Runtime --> Persistence
  Persistence --> Platform["D1 R2 Queue 与外部 API"]
```

核心规则是消费者依赖稳定能力，不读取模块内部的可变状态。HTTP route 仍负责 request/session/response；Worker adapter 仍负责消息解析/ACK/cron。它们通过窄业务接口调用同一权威实现。

## 2. 模块目录与公开契约

以下名称是逻辑 owner。第一步用机器可读 catalog 映射现有文件，之后只为明确职责迁移目录。没有必要建立 `packages/domain`、`packages/infrastructure` 等新工作区。

| 模块 | 现有权威位置/目标收敛位置 | 对外能力 | 内部隐藏的复杂性 |
| --- | --- | --- | --- |
| Identity / Patient Workspace | `app/lib/auth/`、`patient-workspace-access*.server.ts` | session；actor 对 patient 的 capability 与 billing owner | confirmation、proxy、professional、feature flag、关系来源 |
| Clinical Evidence | `app/lib/documents/`、document services、`workers/doc/` | upload session、accepted source revisions、fact confirmation、archive | extraction attempt fencing、R2/D1 顺序、correction 状态、日期证据 |
| Patient Snapshot | context builder + snapshot reader/store | read current；refresh against revision；read pinned immutable context | accepted sources、manifest、canonical hash、metadata upgrade、CAS、dirty recovery |
| Case Refresh | `case-refresh*.server.ts`、`workers/case-refresh/` | request/plan/reconcile refresh；currentness query | release pointer、planning phases、global admission、dependency progression |
| Needs attention | `patient-actions*` / resolution/recovery | query attention；resolve/retry command | 幂等命令、source fingerprint、证据先应用、阶段收据、后续恢复 |
| LLM Execution | `app/lib/llm-jobs/`、`workers/shared/llm-jobs/` | create/dispatch/claim/fence/terminal/recover | dispatch generation、lease、owner attempt、terminal intent、支付结算恢复 |
| Analysis families | guideline / second-opinion / Deep Search / MTB / trial / pro report 各自目录 | 家族 command、result contract、quality validation、read model | 家族证据规则、prompt/provider request、artifact publication、compat codec |
| Report Presentation | `app/lib/analysis-report/`、PDFKit renderer、family view models | read exact artifact、render derivative、translate derivative | language/version/provenance、font shaping、PDF身份与历史读取 |
| Billing | credits/Stripe/payment gate + SQL ledger triggers | reserve/settle/refund、read balance、checkout | 幂等交易、billing owner、units、补偿，保持账务不可变 |
| Collaboration | messaging/tasks/care team/notification services | scoped messages/tasks/reminders；delivery | message revision/cursors、read state、receipt/lease、重复投递边界 |
| Research | campaigns/consent/cohort/export/reward/payment Workers | consented export、cohort、reward processing | consent proof、resumable export、idempotent external payment |
| Platform | bindings、配置 parser、日志/metrics、安全错误、cache mechanisms | 显式 runtime context；安全 IO；观测机制 | secret injection、env parse、safe metadata、transient classification |
| UI foundation | `app/components/ui/`、layout、styles、i18n | primitive、layout、locale presentation | accessibility、tokens、RTL、visual states |

模块 public interface 应优先是少量函数和明确 DTO。只有有实际多个实现且需要替换的边界才引入 interface；不为“架构整齐”给每个函数加 adapter 或 repository。

### 2.1 Snapshot：一个 publication workflow，多种明确读取需求

保留公开使用语义，内部收敛为三类能力：

- **Store**：读取 head/immutable row、按 revision 发布；不 import builder。
- **Builder**：从 accepted source/fact 构造 canonical snapshot；不决定 UI、付款、队列。
- **Refresh coordinator**：读取 revision → 构建 → 查重/升级 metadata → 发布 → CAS 冲突有界重试。返回是否改变 head 与有效 snapshot。

`read current` 可能根据已有契约修复 dirty head，必须在接口注释与测试里说明；不能承诺无副作用然后内部偷偷构建。需要完全只读的调用者使用 store 的只读接口。locale view 不创建另一临床 head；空 context 与从未有 snapshot 的状态保持区别。

### 2.2 Case Refresh 与 Needs attention：查询不重导出命令

现有问题链：`case-refresh → legacy review → patient-actions → resolution → case-refresh`。目标是让 query/read-model 无 command value import；legacy UI adapter 调用核心 command，核心 Case Refresh 不依赖 legacy UI adapter。resolution command 的输入继续包含 patient、actor、expectedRevision/sourceFingerprint 和幂等身份；应用证据后才关闭 review，保持 durable phase receipts。

### 2.3 LLM runtime：共享机械机制，家族负责临床意义

复用现有 `llm_jobs` 深模块。在 Second Opinion 先完成一个纵切，用生产 seam 的中断/重投递测试证明机械生命周期，再逐家族迁移。运行机制可封装 claim/guard/heartbeat/retry/terminal/ACK 的正确组合，但不能隐藏家族的 input validation、not-applicable、exact prerequisite、PDF requirement、output completeness。

canonical message、legacy family payload 与 retry/DLQ 的识别需要真实版本/来源，不能假设 `version:1` 或缺少 dispatchGeneration 足以判别所有历史消息。新增任务在实际 creation 边界使用权威 family/job 定义；历史解码仍走明确兼容路径，严格化之前必须完成兼容盘点。

### 2.4 家族 contract：一个结构源，多个有意义的边界

Second Opinion 和 Guideline 分别完成一次全消费者迁移：Worker、server reader、UI、PDF、translation 都消费纯 contract。TypeScript type 从 runtime schema 推导；provider JSON schema 是受验证投影；跨字段语义检查仍单独表达；legacy codec 按 schema/version 选择。

`unknown`、`not_assessed`、空数组、缺失 section、截断输出不能通过“统一 parser 默认补齐”被混成正常完成。家族 JSON 形状与 prompt/schemaVersion 在结构重构中保持不变；确需改变时另开版本化迁移票。

### 2.5 UI：一个资源所有者，persona 是能力输入

页面资源由 route loader/fetcher 或 feature-local query 拥有，不能把同一 durable 状态再复制到通用全局 store。复用 Second Opinion workspace 时，view 接收明确 data/capabilities/scope，不能直接 `useLoaderData` 或 import 另一个 route。患者 read-only 历史读取和 caregiver 发起生成是不同 action 契约。

Polling 统一取消、无重叠、session 过期和 completion-once 等生命周期机制，按领域保留可见性与重试策略；每类资源传入自己的 signature/terminal 判定，Summary现有hidden刷新行为在纯调度迁移中保留。MTB refresh 的命令含义，以及 Summary loader 的 snapshot/dispatch 恢复职责，先通过原 callback 保留；命令与观察分离需要独立的无浏览器恢复证明。Support Second Opinion 的 candid assessment 观察范围不能被既有较窄 poll endpoint 替代。SSE 保留独立 transport lifecycle，不包装进轮询框架。上传 session 封装队列、并发、abort 和 patient/token scope；UI 只表达进度与可用动作。

## 3. 状态所有权地图

下面列出现有语义与拟议 ownership 规则。完整 128 个 table declaration 的 owner 分配见 `evidence/state-ownership.json`。该分配是目标责任表，不代表现有所有写者已经受到自动限制。

| 状态/概念 | 权威来源 | 派生或缓存 | 唯一写职责与不变量 |
| --- | --- | --- | --- |
| 身份/session | D1 user/session/account + Better Auth | UI auth view | auth hooks/guard；session revocation 不被 cookie cache 遮挡 |
| 有效权限 | Patient Workspace capability resolver +关系确认记录 | nav/button visibility | grant workflow 与 capability policy；不可由 UI role 猜测 |
| Source document | R2 bytes + documents 元数据/pointers | 列表摘要 | upload/archive/correction 用例；archive 不等于 physical erasure |
| Extraction execution | processing job/attempt owner | progress UI | document Worker；superseded attempt 不发布 |
| Accepted clinical evidence | insight/entity/timeline/lab/self-report 等原记录 | context narrative | 各业务 owner 变更；invalidation trigger 同语句标 dirty |
| Patient Snapshot 内容 | immutable snapshots + exact source/fact manifest | language-specific views | builder/publication workflow；同临床状态语言无关 |
| Current snapshot occurrence | `patient_snapshot_heads` revision/dirty | cached current context | CAS publisher；旧构建不能清除新 dirty |
| Clinical Review Task | review records + command/phase receipts | Needs attention cards | resolution/recovery command；先证据后关闭 |
| Release activation | release_sets/contracts/activation pointer | worker release reads | release administration；不能由 random env truthy 覆盖 |
| Case Refresh | refresh/items/dependencies/events | dashboard projection | planning/admission/reconciler；全局 Worker capacity，不按 release 翻倍 |
| Canonical execution | `llm_jobs` + dispatch/terminal intent | family owner mirrors/status UI | canonical runtime；terminal immutable，replacement 用新身份 |
| Report content | immutable family result + lineage | Reports index、PDF、translation | 家族 publish；相同 contextHash 不允许覆盖另一次 execution |
| Analysis Currentness | `patient_analysis_state` + active release/snapshot/artifact provenance | freshness badges | Case Refresh projection；job completed 不自动等于 current |
| Billing | ledger events + trigger-derived balance + job payment identity | displayed balance | billing service；保留 reserve/confirm/refund 幂等 |
| Checkpoint | D1 metadata + R2 content/checksum | surviving legacy KV read-through | trial checkpoint store；不能作为可丢弃 cache 清理 |
| LLM/registry/translation cache | 可删除的命名空间 cache | UI 加速/生成重用 | 家族 policy；key含确切版本/输入，miss可重算 |
| Messages/read state | thread mutation clock + message rows | SSE/列表 | messaging；只标读本读者实际返回的 IDs |
| Notification delivery | durable notification/reminder + provider receipt | toast/history | notifications owner；发出 email 与存 receipt 非原子 |
| Research consent/export | consent events + campaign/export rows | cohort/ops summary | research owner；不得因 refactor 放宽同意/保留 |
| UI interaction | URL或feature-local state | localStorage preference | selected item/filter/modal 等局部职责；不写入临床结论 |
| 运行配置 | 定义 manifest + parsed values；bindings由Wrangler定义 | generated env示例/types | config descriptor owner；secret值不入生成文件 |
| Design/i18n | styles/tokens、UI primitives、typed dictionaries | route metadata/view文案 | 不用英语完整词典作为普遍客户端fallback |

## 4. 可执行的依赖规则

| Rule ID | 自动化检查 | 初始策略 | 完成条件 |
| --- | --- | --- | --- |
| ARCH-01 | AST 值依赖 SCC，含字面量 dynamic import | 固定现有 exact-edge 例外；拒绝任何新循环边/新 SCC | 两组静态环和 snapshot 动态环消失 |
| ARCH-02 | client/feature value-import closure 不得进入 server/DB/Worker entry | 以真实 React Router build 分界和 route exports 为准 | 已迁移 UI 的非法 value import 为0；type-only单独判断 |
| ARCH-03 | 纯 family contract 不依赖 React/D1/Cloudflare/runtime | 从新迁移家族开始 | 每个已迁移家族通过负例fixture |
| ARCH-04 | schema leaf 不 import aggregate barrel | 精确 legacy 例外，PL-05完成即删 | normalized SQL结构无diff；SCC为0 |
| ARCH-05 | logger/env/provider/access 权威入口 | 固定 legacy call inventory；每批缩减 | 不允许旧实现复活；新caller只进canonical入口 |
| ARCH-06 | D1禁止 client batch/transaction/control SQL | AST识别调用/别名，避免注释误报 | 原有禁止规则保留；账务也无豁免 |
| ARCH-07 | compat adapter 只允许具名入口/版本reader | 每项owner、真实consumer、删除条件 | 新feature不能依赖legacy writer |
| ARCH-08 | 迁移删除清单验证 | old symbol/import、dead dependency、文档/测试逐项闭合 | caller closure完成才done |
| ARCH-09 | 性能预算、类型、schema、contracts、i18n CI | 保留现有阈值，新增规则有negative fixtures | 不以增baseline/continue-on-error消除红灯 |
| ARCH-10 | 外部 API/queue wire contract | versioned fixtures + generation parity | 已持久化合法payload继续可读；新写统一 |

不能仅凭静态 grep 证明授权或所有 D1 写者正确。catalog/AST 提供结构约束；行为契约和 SQL guard tests 证明关键安全语义。AST 的 table-write 检测逐能力引入，不能声称能完美解析 arbitrary SQL。

## 5. Deletion Test

| 抽象 | 删除后的复杂性在哪里 | 决策 |
| --- | --- | --- |
| Patient Workspace capability resolver | confirmation/proxy/professional/billing 会扩散到每条 route | 保留并封闭绕行入口 |
| Snapshot publication coordinator | CAS/dirty/source identity 会在 reader/cron/Worker重复 | 保留一个真正的深模块 |
| llm_jobs attempt fencing/terminalization | 重投递和账务恢复分散到每个Worker | 保留并统一机械调用组合 |
| `use-query` 无消费的通用 helpers | 不扩散；它们本身增加维护与错误表面 | 迁移唯一真实consumer后删除 |
| test-only `matchTrials()` | 生产仍有phase路径；多余算法消失 | 先迁移测试，再删 |
| test-only React PDF templates | 生产PDFKit路径不变；重复呈现来源消失 | 迁移有效验证后删模板/依赖 |
| 仅转发到巨型 Engine 的phase wrapper | 复杂性仍在Engine，并没有减少 | 将真实phase逻辑移入后保留有意义契约，删空转发 |
| 每张表的通用Repository / 万能Report | 临床差异泄露成更多配置/条件和DTO | 不引入 |
| family-specific cache/retry | 删除会把key/TTL/临床错误语义扩散到caller | 共享机制，保留策略 |
| 请求级与actor级授权adapter | HTTP/session响应差异会扩散 | 保留有真实职责的两个入口，权威policy只有一份 |

## 6. 同语义归一与不同语义保留

**应归一**：环境变量的类型/单位、同类日志安全策略、job机械状态迁移、同报告结构、snapshot发布、同一浏览器poll生命周期、标准URL构造、DOM table primitive。

**应保留差异**：clinical currentness与job status；guideline与SO/MTB结果；document cron与dirty-head reconciliation；SSE与polling；显式provider能力；registry cache与durable checkpoint；immutable machine assessment与append-only human disposition；artifact archive与合法erasure；public/managed-patient的授权上下文。

## 7. 总体验收

完成当前可安全实施的工单后，核心概念拥有唯一权威和明确public能力；已确认值循环归零；新增feature在所属模块内完成；旧实现的调用方、测试、依赖、文档同步退出；关键规则以type/AST/contract/CI防回归。仍需保留的compat必须具有真实消费者证据和逐项退出门，不能以“以后再说”永久豁免。

生产盘点未完成、临床语义未确认或破坏性迁移未批准的票保持阻塞，列入 BACKLOG，其他独立票继续。没有剩余安全可实施高价值项时结束本轮，不为了完成度制造新抽象。
