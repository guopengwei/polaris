# Polaris 后端、领域与异步流程审查

基线：`7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`。范围：`workers/`、`app/lib/services/`、Patient Snapshot、Case Refresh、LLM jobs、Document、报告、Trial Candidate Assessment 相关当前架构文档、调用图及测试。未改应用、未访问生产 D1/R2/Queues、未重跑全套测试。本文件为根代理汇总用审查材料。

## 结论

现有系统不是缺乏架构；它已具有深模块的核心：Case Refresh 公共入口、LLM job fencing/terminalization、受保护的文档发布、dirty snapshot heads、immutable artifact 与发布门。主要问题是这些良好机制周围仍积累了同语义多入口、平行状态镜像、只覆盖旧入口的测试、业务循环依赖和静态契约多处维护。建议保留单一业务上下文与现有 19 Worker 部署形态，沿实际业务边界做完整迁移；不引入新工作流引擎、微服务框架、依赖注入容器或一套包级架构。

## 已确认值得保留的架构

| 领域能力 | 权威数据/实现 | 必须保留的行为 |
|---|---|---|
| 已接受临床证据 | ready 文档 + 最新 processing job、`patient-context-eligibility.ts`、受控人工事实 | 被取代/失败/未确认来源不可进入当前快照；历史 source bytes 不随当前事实变化而消失 |
| Patient Snapshot | `patient_context_snapshots` 内容身份 + `patient_snapshot_heads` occurrence/revision/dirty | A→B→A 可复用内容身份但推进 head；语言不能改变临床身份；CAS 失败重新构建；空证据不能留下旧事实 |
| Case Refresh | `caseRefreshes/items/dependencies/events`、`case-refresh.server.ts`、`workers/case-refresh/*` | planning/initialized revision 边界、请求幂等、按 Worker 共享容量、精确依赖结果、可重入计划恢复 |
| canonical 执行 | `llm_jobs` + `workers/shared/llm-jobs/*` | dispatch generation、claim/attempt/trace fencing、终态不重开、queue ACK 非权威记录、cron 补偿 |
| 报告家族 | 家族 owner rows、R2 manifests、analysis provenance/lineage | 新执行有新 artifact ID；历史报告不可覆盖；PDF/邮件为受鉴权的衍生呈现，不是新分析 |
| 历史兼容 | persisted v1/v2 jobs、旧 trial manifests、旧报告 viewer、legacy release pointer | 保留实际历史阅读和回滚契约；不能按文件名含 legacy/v1/v2 就删除 |
| Trial Candidate Assessment | `app/lib/trial-candidate-assessment/` 与版本化 registry/patient manifests | 不把 Legacy Assessment 分数迁成新 Clinical Relevance/Review Tier；不改临床排序政策 |

出处：当前 `docs/architecture/{overview,clinical-evidence,clinical-analysis-contracts,case-refresh,workers}.md`，并与下述具体实现交叉验证。

## 具体发现（证据与影响）

### BE-F01：业务命令/查询重导出造成真实运行时循环（高价值治理，非已证实故障）

- `app/lib/services/case-refresh.server.ts:47` 引入 `resolveLegacyGuidedReview`。
- `patient-action-legacy-review.server.ts:8-11` 从 `patient-actions.server` 同时导入 query 与 resolve command。
- `patient-actions.server.ts:37-41` 将 recovery/resolution 重导出为混合入口。
- `patient-action-resolution.server.ts:26-37` 再依赖 Case Refresh、retry 和同一个 actions 查询入口。
- `patient-action-recovery.server.ts:85` 用动态 import 回读 actions；`case-refresh-retry.server.ts:21`→`patient-case-recovery-successor.server.ts:8`→Case Refresh。
- 根代理 TypeScript AST 已确认 7 文件静态 value-import SCC；动态图增加 `document-actions.server.ts`。不是仅靠目录之间互相 import 推断的“环”。

影响：修改一个 resolve/retry 流程会触及“查询入口→命令→Case Refresh→兼容→查询”的完整闭环，单元测试要模拟越来越大的关联图。首选方案是提取 query-only `patient-action-read.server.ts`，把 Case Refresh request 与 legacy resolve 边界分开，使兼容适配器依赖两个单向应用服务。不要在这些对象上再包一个通用 WorkflowService。

### BE-F02：Patient Snapshot 的两套发布流程及读写环（高价值治理，存在具体漂移风险）

- `patient-context.server.ts:192-265` 的 `updatePatientContextSnapshot` 与 `:267-422` 的 `ensureLatestSnapshot` 都读 head、构建 context、找/建 snapshot、CAS publish 并递归重试。
- `ensureLatestSnapshot:298-346` 会补齐 metadata/condition/schema；另一条路径不是同一段实现。
- context builder 在 `:50-53` import reader 的 `readSnapshotPublication/publishSnapshotHead`；reader 在 `patient-snapshot-read.server.ts:43,97` 动态 import builder。
- `workers/shared/patient-snapshot.ts:12-18` 的“load latest”总是执行 ensure/build；应用 reader 仅 dirty 时 rebuild。语义是否需要不同没有显式 API 表达。
- 两个发布入口在 CAS 冲突时用递归重新聚合（`:236,259,353,418`），没有可见的重试次数/时间预算。

首选：一个 `refreshPatientSnapshot(db, patientId, options)` 负责聚合/metadata upgrade/写入/head CAS；query-only 存储模块不 import builder。`readCurrent` 和 `refreshCurrent` 的强度区别显式化。保留两种返回视图没有问题，但不能保留两套 SQL 发布算法。CAS 冲突退出必须留下 durable dirty；任何限制重试的改变先以并发 interleaving 测试确定，不静默返回旧 snapshot。

### BE-F03：TrialMatcherEngine.matchTrials 没有生产调用，而大量测试仍以它为入口（最高优先级删除候选）

- `workers/trial-matcher/engine.ts:254-463` 是完整旧流程：搜索、临时记录、评估、排序、持久化。
- 生产 `workers/trial-matcher/index.ts:1322,1656,1917` 分别调用 `TrialMatchPhaseRunner.runSearch/runPublication/runCanonical`；`assessment-phase.ts:63,110` 使用其 runAssessment。
- 全仓 `.matchTrials(` 调用只见于 `tests/trial-matcher.engine.test.ts`（18 个匹配）；不能用这些测试通过来证明生产 phase 路径全覆盖。
- `assessment-batching.ts:4-15` 的 `runTrialAssessmentBatch` 和 `ranking-publication.ts:4-15` 的 `runTrialRankingPublication` 导出没有仓内调用。
- `runner.ts` 与 phase wrappers 大部分转发回 3,540 行 engine；但 wrappers 有真实验证（重复 key、输出 key 越界、pending index、batch key），不可随包装删除。

先将行为 fixtures 跑过实际 runner/phase API，比较排序、持久化、异常/部分结果语义，随后删除无生产调用旧实现和无调用 exports。此项无证据要求新的历史数据迁移；移除的是进程内未用代码，不是历史 artifact reader。

### BE-F04：phase 名称已拆出，复杂性仍在巨型 Engine（架构债）

- Engine 持有 GoogleGenAI、D1、logger、rate limiter、encrypted cache（`:122-129`）。
- Registry IO：`:859,973,1059,2975`；registry payload mapping `:3167`；搜索/地理规范化 `:2429-2974`；ranking `:1148,2346`；model assessment `:1695,1782,1825,1965,2127`；persistence `:2379,2410`。
- 这些方法不是因为单文件长就该移动。真实 change locality 是 registry 接口变更、地理解释、model batch、临床排序各有独立验证与消费者。

分成少量有行为的模块：registry adapter、discovery、assessment、publication；保留单一 phase runner 编排。不要生成每个私有方法一个文件；也不要让新模块依赖 engine 再委派回来。

### BE-F05：报告契约由多份手写结构维持，UI/PDF 依赖 Worker 目录（架构债）

- SO：`workers/second-opinion/types.ts` 定义报告形状/enum；`response-schema.ts` 再定义 provider JSON schema；`serialize.ts:110` 起再手写完整验证与 exact enums。
- `app/components/second-opinion/*`、`app/components/patient/second-opinion/*`、`app/lib/second-opinion/report.ts`、`app/lib/services/support-ai-report-translation.server.ts`、`workers/pdf/utils/second-opinion-markdown.ts` 都是消费者。
- Guideline：类型在 `workers/guideline/types.ts`，应用规范化在 `app/lib/guideline/report.ts`，provider schema/prompt 又在 worker。

首选每家族一个纯 contract 模块，运行时 schema 推导 TS 类型，provider JSON schema 为其受支持投影；业务完整性/证据绑定校验仍作为家族语义规则。历史兼容 normalizer 作为显式 codec 保留。不要强行把 GA/SO/MTB 变成一个 `UniversalReport`。改变 parser 宽容度是行为改变，先冻结 fixtures。

### BE-F06：LLM job definitions 部分是未接线的平行规范（已确认调用事实）

- `app/lib/llm-jobs/definitions.ts:26-178` 包含 queue 字符串、default phase、phase 枚举、maxAttempts。
- `getLlmJobDefinition/assertKnownLlmJobPhase`（`:186-217`）除本文件互调外仅测试调用；运行时 create/dispatch 没有使用它来约束 phase。
- canonical queue schema `workers/shared/queues.ts:73-89` 接受任意 jobType/phase string；`LlmJobMessage` 又在 `workers/shared/llm-jobs/types.ts:14-24` 手写定义。
- `app/lib/case-refresh/workloads.ts:123-131` 再按 Worker 推导 default phase 并硬编码 maxAttempts；`:597-673` 是实际 workload 注册表。

选择：把确需约束的 worker/jobType/phase/default/retry metadata 归为纯、可执行的家族定义；运行时调用；无消费者 queue 名称 metadata 删除（实际名称由 Wrangler 管理）。不得直接套用旧枚举拒绝所有历史 messages，先 inventory 实际使用/持久化 phases，显式 legacy codec。队列 input 和 parsed output 类型可以不同（dispatchGeneration 默认1），用 schema infer 的 input/output 表达，不丢兼容默认。

### BE-F07：canonical job 外壳在每个 Worker 手写，容易形成 retry/ack/settlement 漂移（架构债）

- SO `index.ts:400-764` 内处理 canonical parse/claim/stale ACK/payload translation/execution/terminalization/retry/DLQ；`795-849` 同时跑 canonical 与 legacy sweep。
- MTB `index.ts:256-634` 同样组合上述机械步骤，但错误分支和 status settlement 排序不同；`:670-727` 亦有双 sweep。
- 共享 `workers/shared/llm-jobs/{runtime,dispatch,terminalizer,owner-terminalizers,sweeper}.ts` 已解决真正难点。

先以 SO 做纵切：收敛公共 transport/claim/guard 机械部分到现有 runtime，保持家族 executor/result validator/retry classification；证明 queue redelivery、终态、payment outcomes 后删除该 Worker 内重复机械流程。不同 workload 的 applicability、not-applicable、PDF、parallel batches、document revisions 不能统一成一个 status machine。各家族依次迁移，禁止只加新基类但保留全部老分支。

### BE-F08：多代编排与历史读者必须以消费证据分离退休（真实兼容，不自动认定重复）

- `run-all-orchestrator.server.ts:361` 先尝试 Case Refresh cutover，之后仍保留 v1/v2；`:555-580` 则将 current Case Refresh 映射为旧 read shape。
- `case-refresh-run-all-compat.server.ts:19-76` 明确 work→tool/service/status 映射；`:111-131` 映射 `language: "en"`，即使 refresh 自身语言已 pinned。属适配器投影漂移；目前未证实下游发生错误语言报告，应补 fixture 验证所有暴露字段。
- `workers/trial-matcher/checkpoint.ts:214,263,412,663,816` 支持旧 KV/单体 artifacts 与新分片 manifests；当前 docs 明确 v1 manifests serial drain 与 v2 batch leases。
- `workers/guideline/index.ts:94-98`、SO `index.ts:110-115` 仍有 authenticated 同步生成 HTTP 和 job HTTP；暂停队列不足以消除写者。

需要兼容台账逐行区分：生产新写、在途恢复、历史只读、回滚路径、无调用死代码。只读 inventory 应输出 count/status/version/high-watermark/last-use 聚合证据，不能把病例或prompt导出。删除写者须 drain+dispatch retry/DLQ+release rollback+外部service caller 窗口共同满足；删除历史 reader 不能只看 active jobs=0。旧表/历史 R2 保留与可执行旧代码退休是两件事。

### BE-F09：模型/传输策略多点定义，机械部分可收敛，能力差异必须保留（架构债）

- MTB model 默认分别在 `workers/molecular-tumor-board/constants.ts:12` 和 `app/lib/services/molecular-tumor-board.server.ts:59`。
- GA/SO provider calls 使用各自 model constant（`workers/guideline/shared.ts:949`、`workers/second-opinion/shared.ts:856`），Case Refresh release contract model 存在且 SO prerequisite 会校验 `analysis.model !== contract.model`（`workloads.ts:336`）。当前值相同；更换 release/model 时需多点同步，是未来漂移风险，不是当前错误模型已发生。
- `workers/shared/gemini.ts` 只做 key check+constructor，MTB `index.ts:132-143`、Deep Search `index.ts:1318-1325`、Trials `index.ts:2155-2163` 重复构造。
- Trials `model-request.ts:61-90` 有 AbortController 与 HTTP timeout；SO `shared.ts:855-865`、MTB `index.ts:171-179` 没有等价显式请求 deadline。不能把 job retry budget 当 provider call deadline。
- `workers/lib/genai/config.ts:18,54,93` 默认 URL 是 OpenRouter，`resolveOpenAiConfig` 按 URL hostname 精确拒绝 `openrouter.ai`；但 `resolveOpenAiDefaultHeaders` 使用 `baseUrl.includes("openrouter.ai")`，匹配域名、路径或 query 的规则不一致，因此该 metadata 分支不能称为不可达（例如 `https://example.invalid/openrouter.ai`）。应明确已批准 endpoint/headers 规则并补 URL 边界测试，清理过时 Fallback 标签；自动 provider 选择必须继续 fail closed 到 Google，显式配置 OpenAI-compatible 传输是另一能力，不在重构中恢复自动跨 processor fallback。
- AI SDK streaming chat、Google files/OCR、Google Live、grounded interactions、OpenAI-compatible explicit mode 有真实不同调用契约。保留这些能力，归一 credential/model selection、deadline、safe diagnostics、completion envelope；不把所有调用改成 `generateText(string)`。

### BE-F10：ClinicalTrials.gov 有两种当前/兼容抓取与映射；共享 transport，不混合临床语义（架构债）

- `workers/trial-matcher/engine.ts:859-915,1059-1146,2975-3014,3167-3242` 构造并获取 registry payload，再产生 legacy `ClinicalTrial`。
- `app/lib/services/clinical-trials-gov-candidate-source.server.ts:6-17,281-389,391-472` 另有 URL/fields/fetch/retry/parser，产出版本化 `RegistryVersion` 和 lane provenance。
- `workers/trial-matcher/registry-cache.ts` 已封装公共 registry page 缓存（15分钟、128KB上限），但新 candidate source 自有 fetch。

最小方案：共享 bounded registry transport 与基础 source decoder；保留两个明确的版本化 domain mappers 与查询计划策略。若改变 pagination/source freshness/digest 输入，会影响候选集身份，必须 freeze fixture/hash 并保留旧编码。不要将旧排名迁成新的 Review Tier。

### BE-F11：文档所有权 fence 很强，但大入口仍混合流程/基础设施，存在可安全删除的重复

- `workers/doc/index.ts` 2,041 行：env parse、retry、binary ingestion、claim、structured persistence、R2 publication、follow-up、sweep 同处。
- `attempt.ts`、`insight-publication.ts` 已封装 expected revision/attempt 与 R2/D1 publish。应作为保留的核心，而非为“简化”拿掉 fence。
- `doc/index.ts:316-336` 手写 `runWithConcurrencyLimit` 与 `app/lib/services/bounded-concurrency.ts` 重复；doc 的 `resolveQueueConcurrency:142-155` 已将配置归为有界正整数，因此可在保留该 config normalize 后迁入现有 strict helper。
- `writeTerminalDocumentType:598-621` 与 recovery `writeRecoveredDocumentType:566-589` 同语义调用 `writeLatestDocumentType`，仅 message 字段/log context 不同；可在文档 publication API 内统一显式 `{documentId,jobId,expectedAttempt}` 输入。
- 普通 upload、multipage recovery、manual correction 有不同来源/审批语义，不可合并成一个未区分的 ingest mode。

### BE-F12：缺失精确 manifest 的旧快照 lineage 会选“今天最新”的 insight（需专门行为审查的具体风险）

- `workers/shared/analysis-lineage.ts:68-74` 正确优先使用快照 sourceInsights。
- manifest 无 sourceInsights 时，`:76-112` 根据 document IDs 查询所有 insight 并按 updatedAt/createdAt/jobId DESC 选最新；没有 pinned source/job 或 snapshot 时间约束。
- GA `workers/guideline/shared.ts:1168`、SO `shared.ts:458`、Deep Search `index.ts:1300`、Trials `index.ts:1131` 调用 `recordAnalysisLineage`。
- 这足以证明 fallback 的选择规则；不能据此声称生产历史报告已错绑。需要 fixture：旧 snapshot S→后续 correction S2→旧 S 消费执行/lineage；验证是否错误记录 S2。

建议精确 lineage 写入只接受 immutable source manifest；缺失则显式 `legacy_unknown`/待审查处理，由治理契约规定哪些运行可继续，不能用当前 facts 伪造过去 provenance。历史报告保持可读取与现有安全门。此项若改变 legacy 执行许可，应作为独立有说明的行为修复而非混入格式重构。

## Deletion Test 与替代方案

| 问题 | 被否决方案 | 首选方案及删除条件 |
|---|---|---|
| 业务循环 | 在现有 services 外再包通用 facade | query/command/application seam 单向拆分；迁移所有进口后删混合重导出与动态回边 |
| 快照两条路径 | 仅合并文件、复用几个 helper | 单一 publication workflow；保留外部 view shape；两套 SQL 写路径消失 |
| Trial engine | 继续增加 wrapper 类 | phase 模块持有真实逻辑；删除 test-only matchTrials；wrapper guards 进入真实边界 |
| 多家族队列 | 所有业务塞通用 workflow engine | 扩展已有 llm-jobs 深模块；每家族 executor；逐家族删除机械重复 |
| report contracts | 万能 Report/任意 JSON | 家族单一结构源，provider投影、持久化语义、legacy codec 显式区分 |
| provider SDK | 所有代码用一个 string-in/string-out | 按能力保留接口；唯一模型/credential/deadline/diagnostic policy |
| 兼容 | 过了7天或代码叫legacy就删除 | 每个 caller/存量/回滚证据满足对应 gate；历史 readers 单独处理 |
| registry | 合并旧匹配和新临床评估算法 | 合并 transport/基础解析；版本化 mapping/决策算法保留 |

## 并行实施约束

Snapshot、Patient Actions、Job Runtime、Trial、Doc、Provider、Reports 可以设不同 ownership，但以下文件必须串行持有：`app/lib/case-refresh/workloads.ts`、`workers/shared/queues.ts`、`workers/shared/llm-jobs/*`、`app/lib/database/schema.ts`、`config/release-contracts.json`、`app/lib/analysis-report/versioning.ts`。兼容 inventory 可以与纯重构并行；compat writer deletion 在证据冻结之后单独开展。不要让每个 Worker agent 都各自修改 shared queue schema / model defaults。

## 独立复审重点

1. 所谓 shared 抽象是否只是把复杂参数搬到调用方？
2. 是否仍有第二套旧生产路径？若留存，其独立兼容消费者与到期条件是否明确？
3. 测试是否运行生产入口，而不是仅跑旧 helper？
4. SQL statement 内 fence 是否保留；R2 模糊失败时是否误删已引用 artifact？
5. 终态 retry 是否创建新 generation/job/artifact，计费是否恰好一次？
6. phase/codec 合并是否误把临床含义不同的旧算法统一？
7. 公开接口变化是否包括同步 HTTP writer、cron、queue backlog、PDF/邮件与 operator scripts 的所有调用方？

### BE-F13：PDF React 模板是测试专用孤岛；正式 PDF 路径已是 PDFKit（已确认调用事实）

- `workers/pdf/index.ts:76`→`generator.ts:44`→`renderPdfWithPdfKit`（`generator.ts:28`）；`app/lib/services/trial-candidate-assessment-pdf.server.tsx:49` 同样走 PDFKit。
- `workers/pdf/templates/{guideline-report,second-opinion-report,deep-search-report,mtb-report,trial-search-report}.tsx` 及 shared 组件使用 `@react-pdf/renderer`，直接入口仅 `tests/pdf.templates.test.tsx:2-7`；应用、Worker、scripts 未检出调用。
- `@react-pdf/font` 在源码只有 `pdf-font-adapter.ts:22-25` 的注释，说明为 Workers 运行兼容已替换；`package.json` 仍留直接依赖。
- 应把有价值的文本/多语言/分页 fixtures 迁到真实 `tests/clinical-pipeline/pdf-rendering.test.ts` / PDFKit 路径，后删除测试专用模板与不再使用的 renderer/font 直接依赖。
- 保留 `@react-pdf/pdfkit` 和 `@react-pdf/textkit`，它们不是冗余方案，而是正式 PDF/字体引擎。该删除不意味着删除旧已生成 PDF、报告模板语义或 presentationVersion。实际 PDF 输出无需改变。

### 必须额外保护的调用方：MTB “poll” 是推进命令

`app/lib/services/molecular-tumor-board.server.ts:1006-1012` 在 nonterminal 状态为 `{action: "poll"}` 入队，前端自动刷新并非纯 GET 轮询。兼容台账与生命周期迁移须纳入此 producer；先证明 Worker 自主推进/cron 能覆盖相同状态推进与恢复契约，再考虑删除该 POST/入队路径。仅因函数名 poll 不能认定没有业务副作用。
