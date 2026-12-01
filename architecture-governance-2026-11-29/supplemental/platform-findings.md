# Polaris 平台、数据、授权与工程门禁审查

基线：`7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`。审查日期：2026-11-29（用户时区）。所有源文件路径相对仓库。未修改应用文件，未运行远程操作，未运行全测试套件。下述已运行的验证只涉及纯函数与本地 JSON Schema。

## 结论

Polaris 已经具备重要的可靠性资产：D1 单语句约束与 trigger ledger、持久化派发意图、LLM attempt fencing、Patient Snapshot revision/CAS、报告不可变执行身份、权限 capability map、账户删除清理 manifest、分离的 currentness 与历史结果。应保留这些深模块及生产语义。本轮的主要问题不是缺少框架，而是这些规则之外仍有手写副本、生命周期隐式依赖和不足以表达架构的门禁。

### P-01：配置目录并非完整、可执行的唯一权威

- `config/env.manifest.json` 有 30 个 vars、13 个 secrets；`vars[12..14]`（文件 64–77 行附近）声明 `required:false`。
- `config/env.manifest.schema.json:6–45` 不允许顶层 `$schema`，也没有 var 的 `required` 字段；`additionalProperties:false` 使现有 manifest 不符合自己的 schema。
- 已用 `jsonschema.Draft202012Validator` 对原文件验证：4 个错误，分别为根 `$schema` 和三个 `required`。
- `scripts/env/check.mjs:56–80` 把所有 var 和 secret 变成必填键，完全忽略 `required:false`；只对一个 rollout percent 做值验证（92–101）。`scripts/env/generate.mjs:34–48` 对没有默认值的布尔 flag 生成 `replace-with-*` 字符串。optional 三个 staging flag 因此无法通过 manifest 体现其运行时意义。
- `app/lib/env.server.ts:10–84` 另写 app schema/defaults，`workers/shared/bindings.ts:31–101` 另写 `WorkerEnv`，`scripts/env/push-secrets.mjs:242–300` 另写 worker secret targets，19 个 Wrangler 文件保留各部署环境值。这些层的存在本身合理，但关系缺少机械校验。
- 具体遗漏：`CREDIT_PRICE_CENTS`/`FREE_TRIAL_CREDITS` 在 app schema、Wrangler 中存在，manifest 没有条目。manifest 文档声明的 inventory 与真实应用不一致。

最低复杂度方案：保留 Wrangler 为资源与部署环境 binding 权威，扩展现有 manifest 为运行参数定义（类型、默认、条件必填、目标 Worker、秘密属性）的权威，并让 check/generate/secret targets 使用同一解析器。对 runtime schema 和 Wrangler **校验等价/覆盖关系**，不要一上来构建“统一生成所有配置文件”的大框架。区分值的唯一性与定义的唯一性：staging/production 值可以不同，语义不能不同。

### P-02：计费配置存在两个确切的语义冲突

- `app/lib/env.server.ts:71–72` 的 `FREE_TRIAL_CREDITS` 允许 0；`app/lib/services/credits.server.ts:13–18` 只接纳 `>0`，0 回落到 200。`getCreditBalance` 的 freeTrialRemaining 和 `reserveCredits` 额度检查都调用它（108、241 行）。结果是“关闭免费额度”的配置在 ledger 路径失效。
- `env.server.ts:91–144` 用数值范围推断旧配置单位：price >= 9×100 则除以9，trial 1–20 且不是9倍数则乘9。合法的新配置如每 credit 900 cents 或 free credits 10 会被静默改写。
- `credits.server.ts:33–62` 又从 `globalThis.ENV`、`process.env`、测试注入的 `__CLOUDFLARE_ENV__` 单独读取，绕过上述标准化。Stripe 消费的是 validated env（`stripe.server.ts:171`）。所以 UI/支付/ledger 对同一个配置可能采用不同值。
- 当前 `wrangler.jsonc:186–187,356–357` 是 100/200，不触发该冲突；不能宣称生产已经产生错误扣费。

最低复杂度方案：提供一个返回明确单位的 billing config 值，ledger/Stripe/public env 使用同一结果。按已验证环境 inventory 进行一次显式旧单位转换，转换记录留存后删除猜测规则。产品确认点仅限“是否仍有未纳管的旧单位部署”；本地构造、默认值、0额度与调用方迁移可以先做。

### P-03：两个日志/脱敏系统已经产生可复现行为漂移

- App：`app/lib/utils/logger.server.ts`（169 行）、`redaction.server.ts`（173 行附近）以 JSON 字符串输出，保留 `traceId/jobId/messageTraceId`，删除 query/URL bearer token；敏感键覆盖 prompt/body/text/token/password 等。
- Worker：`workers/shared/logger.ts`（80 行）、`redaction.ts`（111 行）以 `(message,payload)` 输出，保留 requestId/traceId，默认删除其他 `*id`，敏感键集合小得多。`error-reporting.server.ts` 又维护 `safeErrorMessage`、JSON envelope、environment 推断。
- 已直接 import 两套纯函数并使用 synthetic 输入。Worker 原样保留 `prompt`, `body`, `token:'short-synthetic-secret'`, 带 query 的 `requestUrl`；app 将这些删除。Worker 删除 `jobId` 而 app 保留；app 删除 `requestId` 而 Worker 保留。详见 `validation.json`。这证明策略漂移；没有审计真实日志，不能推断已泄漏患者数据。
- `rg` 静态扫描：app/workers 共有 96 个文件包含直接 `console.log/warn/error/info/debug`；这包括合法入口和受控结构化 sink，不能把96全视作违规。需要列出允许 sink + 逐调用方迁移，而不是一键替换。
- `tests/worker-logger.redaction.test.ts` 只证明一组 long-token/PHI-like 输入，无法覆盖 short token、prompt/body、URL query 和循环对象。app redactor 有 WeakSet，Worker 没有；Worker 在序列化前递归可能栈溢出。

最低复杂度方案：先统一安全事件字段、redaction 和 safe error，继续保留 audit trail 与运行日志的语义分离。再完整迁移两个 logger 的真实调用方，删除旧格式 emitter。不把可能含 clinical value 的原始 `Error` 传给 console。trace/request 标识只能从现有验证入口获得（`workers/shared/context.ts:28–61` 已有对应测试）。

### P-04：schema 拆分形成了真实循环，当前 barrel 同时拥有定义和反向依赖

- `app/lib/database/schema.ts` 3703 行；215 个 app/workers 源文件引用它。体积不是问题的充分证据，所有权和循环才是。
- `schema.ts:13,15–17` import/re-export `case-refresh-schema.ts`；后者第10行 import `llmJobs,user` from schema。`llmJobs.releaseSetId` 引用 releaseSets（schema:1221），case refresh item 引用 llmJobs（case-refresh-schema:330）。
- `caregiver-invitation-schema.ts:7`、`snapshot-head-schema.ts:2`、`notification-schema.ts:9`、`llm-terminal-repair-schema.ts:2` 也反向 import aggregate schema。
- FK 使用 deferred callbacks，现有运行并不必然出错；应把它视为结构与并行变更风险，而不是已复现初始化故障。

最低复杂度方案：按 FK 依赖分层提取 identity、release set、snapshot、job 基础定义，再由 case-refresh、reports、其他 feature schema 单向依赖这些表；`schema.ts` 只汇总对外 schema。禁止子 schema import 汇总 barrel，新增 import-cycle gate。先保留同一 public import，避免215调用方无价值搬迁。此次变更不得生成 DDL；migration parity 是验收条件。

### P-05：授权深模块值得保留，但遗留入口和展示投影仍绕回关系字段

- `patient-workspace-access.server.ts` 是能力规则权威，`patient-workspace-access-request.server.ts` 负责请求认证、403/404与本地化，`patient-access.server.ts` 是已认证 actor 的另一种响应适配。这三者不是简单重复，不能为了“统一”破坏 HTTP 语义。
- `support-patient-access.server.ts:159–197` 的 `canManageSupportPatient` 没有生产调用方，只有 tests/mock；它不检查 rollout flag，也不能表达 proxy。直接删除比迁移到另一个“通用布尔权限函数”更好。
- `getSupportPatientAccessSummary`（同文件87–157）重新用关系记录计算 viewer access 和 confirmation；真实调用者是 support patient access route（`app/routes/dashboard/support.patients.$patientId/access.tsx:51`）。显示的“已授予关系”与“当前可执行能力”必须命名区分。当前 summary 不使用 capability resolver，flag 关闭时有展示漂移风险，未发现由此直接绕过 server guard。
- `requireAuth`/`authContext`/`processSession`（`auth-guard.ts:173–202`）只有定义与过时 tests mock，没有生产 middleware 导出/调用；`getServerSession` 仍被 auth/layout 使用，所以不能一起删除。
- `setDbLogger`（db.server:54）无调用方且试图修改 Drizzle内部config，也可直接删除；不需要增加 abstraction。

### P-06：CI 的“通过”含义分裂，失败还会遮挡独立安全结果

- `.github/workflows/verify.yml:23–28` 将 lint→test→build→perf→两项security串在同一 job。
- 基线 GitHub run `44543498892`：lint/test/build通过、perf失败、安全两项skip。这是根 agent 经 GitHub API核对的观测，不能说整套 CI green。
- `prepare-release.yml:26–35` 使用 Node22、另一组 action major，只跑 lint/test/build；verify 使用 Node24，另有 perf和security。release工作流会对生产做 additive migration/deploy，这是现有授权环境步骤，本审查不触发。
- staging-browser仅非PR且配置URL存在时运行（verify:30），因此普通PR不具备真实Cloudflare环境证据。不能把sql.js通过当成D1运行时验证。

最低复杂度方案：一个受版本控制的完整验证入口，由PR与release共用；独立security jobs与其他CPU-heavy jobs并行，最终required aggregator完整判定。release只消费同一commit已合格的构建/验证证据，不跳过现有production环境审核。Node与包管理器版本收敛，不盲目升级所有依赖。

### P-07：测试已有真实行为资产，但 harness 成为每次迭代瓶颈

- `tests/` 中490个`.test.ts[x]`文件；36个测试文件使用readFile/readFileSync，部分为合理config/migration检查，部分用源码字符串锁实现细节；不应一律删掉。
- `vitest.config.ts:28–34` 所有测试均jsdom + maxWorkers:1。tests/utils/test-env.ts:517–525 每个context新SQLite并重放全migration；ensureDefaultAdmin每次hash密码（442–447附近），且seed:false也仍创建admin（635附近）。
- `applyMigrations`（test-env:209–257）仍有“schema-updates.sql”旧顺序特殊分支。当前drizzle文件全为编号migration，最新journal已有一致性测试；可以先验证不存在调用契约再移除特判。
- D1 mock 有SQLite真实触发器行为，值得保留；KV mock不模拟TTL、queue mock不模拟重试/乱序/重复，R2 mock缺少完整metadata/pagination。对于依赖这些语义的路径，需要窄contract/integration tests，不必把所有mock变成Cloudflare全仿真器。

最低复杂度方案：pure/node、UI/jsdom、D1 integration三类Vitest项目；并发上限按项目独立。immutable已迁移SQLite bytes按migration digest缓存、每case克隆，保留专门从零重放migration suite。少数D1/queue/R2关键流程增加真实本地Workers runtime集成门禁。把源码字符串测试替换为能验证行为、又不锁目录名字的测试，仅替换重构受到影响的那部分。

### P-08：现有架构门禁偏文本约束，缺少模块依赖与权威定义约束

- `scripts/db/check-d1-write-model.mjs:8–25` regex寻找`.batch(`、`.transaction(`、BEGIN TRANSACTION/COMMIT，能挡常见回归但不能识别 computed member/alias；也可能命中不相关库方法和注释。
- `check-module-size.mjs:5–45` 单一1000行阈值+baseline例外；不能阻止循环、framework依赖进入纯domain、绕过auth、另写第二套redaction。
- `biome.json` 没有架构边界规则，且vcs.defaultBranch仍master；默认分支已经main。`tsconfig.json`把app/workers/tests一锅编译，严格类型是资产但不是层次约束。

最低复杂度方案：用已安装TypeScript编译器API建立单一AST审查脚本，先检查新/已迁移模块及当前baseline不增；模块catalog声明owner、公有接口、允许依赖、表写owner和临时例外reason/expiry。不要建立微服务、不要添加DI容器。D1禁止手写transaction是repo契约（不是Cloudflare套餐能力断言），文档应去掉retry.server里“basic plan不支持transactions”这类不严谨解释。

### P-09：缓存生命周期需要显式所有权，缓存语义不能机械合并

- `support-ai-report-translation.server.ts:57–63` 缓存一个不区分Env且失败不清理的Promise；若初始化reject，该module生命周期内会重复同一reject。是代码路径级可推导行为，尚未运行故障注入。
- `workers/shared/llm-cache.ts` 已集中加密envelope、版本key ring、TTL；`registry-cache.ts`、`assessment-cache.ts` 是用途不同的策略（15min公开注册库、6h病人候选结果），都复用该底层。保留它们，不强制一个通用CacheService吞并策略。
- Trial checkpoint是D1指针+R2 checksum的可恢复状态；与可丢弃LLM cache语义不同。legacy KV checkpoint只在存在旧持久化状态时可读，不能按“多技术方案”直接删除。
- app db Proxy按binding变化失效（db.server:16–23）；getWorkerDb按binding WeakMap缓存并附加execution fence。未发现证据支持“全局db导致跨患者数据泄漏”，不得作此推断。可在模块接口迁移时显式传入context，但不值得单独新增一层只为合并两个constructor。

## 必须保留的边界

| 语义 | 当前权威 | 保留要求 |
|---|---|---|
| 账户/session认证 | BetterAuth + auth.server/guard | cookie cache disabled、DB session、角色与proxy限制 |
| 病人工作区权限 | patient-workspace-access.server | confirmed Manage、flag、专业身份、proxy、billingOwner；授权与导航分离 |
| 数据形状 | Drizzle schema + append-only SQL migrations | triggers、FK、indexes不被source重构改写 |
| 余额 | credit_transactions trigger ledger | reserve/confirm/refund幂等，不改历史流水 |
| 对象存储 | R2 object+持久化D1 pointer | 不用缓存替代durable manifests；保留erasure recovery与历史报告 |
| snapshot当前性 | patient_snapshot_heads revision | stale/dirty CAS、不从上传时间猜临床日期 |
| LLM cache | EncryptedLlmCache底层、feature cache policy | namespace、exact snapshot/artifact/model/version、TTL；cache miss不能当临床结果 |
| 队列 | D1 durable intent + Queues delivery | replay、fencing、terminal intent，不退化到best-effort send |
| 运维审计 | 各durable audit表 | 与日志脱敏不同，不删除受权限保护的必要审计证明 |

## 推荐顺序

1. P-01 manifest一致性、P-02计费冲突的行为基线、P-03纯redaction合并，可在不同文件域并行。
2. 先部署自动化门禁与数据契约基线，再进行schema依赖拆分、授权遗留清理和日志调用方迁移。
3. 测试harness项目化后再提升并发。CI独立安全jobs不依赖harness重构，可以先落地。
4. 远程配置inventory、计费旧单位清退、任何DDL/数据backfill、release拓扑变更均标为独立可审核步骤；本轮设计包不触发生产动作。

详细PL-01至PL-11工单见同目录tickets.json；根agent可重新编号但应保留证据、删除条件和互斥文件锁。
