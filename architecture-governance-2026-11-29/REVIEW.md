# Polaris：系统性架构审查与重构设计

**结论：保留现有 Cloudflare 部署拓扑和已经建立的临床数据保护机制，以业务概念的权威实现为中心进行逐批收敛。优先修复已复现的行为缺口、移除只被测试调用的平行实现、拆开真实依赖环，再把模块所有权变成 CI 约束。**

仓库：[guopengwei/polaris](https://github.com/guopengwei/polaris)  
审查基线：[7e092c51a33f51e2673e4ca8d5f7d23b45a57e14](https://github.com/guopengwei/polaris/tree/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14)  
日期：2026-11-29；文档状态：实施设计，尚未实施产品重构。

## 1. 审查范围与可信度

本轮通过 GitHub 连接读取仓库、提交历史、PR 与固定提交的 CI；在隔离 worktree 中完成全量生产 TypeScript AST 盘点，并行审查前端、业务执行链、数据与运行平台。已阅读当前产品、架构、临床证据、存储、配置、部署、恢复及测试文档，历史计划只用来解释演进，不作为当前行为的权威来源。

| 指标 | 固定基线实测 | 解释 |
| --- | ---: | --- |
| Git 跟踪文件 | 3,178 | 含文档、历史交付、测试、资源 |
| 生产 TS/TSX | 1,066 | `app/`、`workers/`；按路由注册识别真正的生产入口 |
| 生产 TS/TSX 行数 | 380,083 | 其中 132,530 行是 locale 字典；不能将字典长度等同于业务复杂度 |
| 生产 route modules | 180 | 实际 URL 树以 `app/routes.ts` 为准 |
| D1 table declarations | 128 | 全表声明清单随包提供，不等同于已核验生产数据库 |
| SQL migration files | 95 | 旧迁移是部署历史，不允许为“整洁”改写 |
| Wrangler deployment targets | 19 | 当前顶层配置的生产目标；另盘点 staging/development 声明 |
| AST 内部导入边 | 5,756 | 5,028 静态值边、71 字面量动态边、657 类型边 |
| 静态值导入强连通分量 | 2 | Case Refresh/Patient Actions 与 schema 两组 |
| 计入动态导入后的强连通分量 | 3 | 新增 Patient Snapshot 读取/构建环 |
| 含类型导入的强连通分量 | 16 | 不得误报为 16 个运行时循环 |

复现命令与机器可读证据见 `VALIDATION.md`、`evidence/summary.json`、`evidence/edges.json`、`evidence/cycles.json`。扫描说明包含其边界：语法值导入可能被 tree shaking 删除；未解析非字面量动态加载、生产外部调用与部署中的旧队列。`app/routes/api/notifications.test.ts` 虽名为 `.test.ts`，实际是注册的通知测试邮件 API，已计入生产入口；不能按文件名误删。人工重点审查覆盖关键入口和持久化边界，不声称逐行证明 38 万行代码没有缺陷。

## 2. 产品的真实形态和必须保留的约束

Polaris 是患者与授权照护团队协作的临床决策支持系统，包含病历上传与结构化、Patient Snapshot、Guideline Analysis、Second Opinion、Deep Search、Trial Candidate Assessment、Molecular Tumor Board、专业报告、PDF、通知、研究同意/导出及计费。患者、View caregiver、已确认 Manage caregiver、proxy owner、verified professional、administrator 的权限和费用归属不同。

系统已经确立以下高价值约束，本次设计将它们视作迁移不变量：

1. **授权由服务端 Patient Workspace capability policy 决定。** UI 隐藏按钮不是权限边界；未完成 Manage Confirmation 的历史 Manage grant 仍是 View。不同 persona 可以共享呈现，但不能共享未经授权的 action。
2. **临床来源、执行身份和展示语言互相区分。** Patient Snapshot 身份跨语言稳定；未知证据不转成肯定结论；报告保存原始来源、版本和 lineage。
3. **已完成报告、canonical terminal job 和历史账务保持不可变。** 重新执行产生新的身份；旧报告可读取不等于当前可用；PDF/翻译是 presentation derivative。
4. **D1 工作流允许在任意两条语句之间停止。** 先保存 durable intent，再发队列；用 conditional update、execution fence、lease、outbox、terminal intent 与 sweeper 恢复。所有业务路径继续遵守禁止 application transaction/D1 batch 的仓库规则；credit ledger 由单条语句触发数据库 trigger 来保证余额原子性，并不豁免该规则。
5. **Queues 是至少一次投递。** 旧消息、重复投递、dispatch generation、owner attempt 和迟到写入都必须继续受约束。
6. **Case Refresh 是当前 release-aware orchestration 权威。** `llm_jobs` 负责执行；`patient_analysis_state` 是受控投影。保留仍有持久化实例和读取契约的 v1/v2 adapter。
7. **临床策略、定价、保留规则和发布开关不在纯重构中偷偷改变。** 单元测试通过不代表模型临床有效，也不代表部署激活已获准。

来源：[产品概述](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/docs/product/overview.md)、[当前架构](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/docs/architecture/overview.md)、[数据与存储](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/docs/architecture/data-and-storage.md)、[领域词汇](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/CONTEXT.md)。

## 3. 最重要的发现

### R01：当前主分支的质量门禁并未全部通过

固定提交的 GitHub run `44543498892` 中，lint、test、build 成功，route performance budget 失败，随后 repository hygiene 和 dependency audit 被跳过。完整测试为 **490 个文件通过、2 个跳过；3,247 个用例通过、3 个跳过；耗时 1,158.24 秒**。本地 production build 与相同预算检查复现了相同数值。

| 路由 | 初始 JS gzip | 现行限额 | 结果 |
| --- | ---: | ---: | --- |
| Assistant | 227.6 KiB | 220 KiB | 超限 |
| Public | 197.8 KiB | 200,524 bytes（既有基线的 105%） | 超限 |
| Patient | 221.9 KiB | 220 KiB | 超限 |
| Caregiver | 225.2 KiB | 220 KiB | 超限 |
| Reports | 212.5 KiB | 220 KiB | 通过 |
| Admin | 227.2 KiB | 220 KiB | 超限 |

定位 shared route chunks 和 eager dependencies，使现行预算恢复；同时将 security checks 放到不被性能失败短路的独立 job，两项可以独立推进。不能用调高预算或删除检查代替治理。该门禁是打包估算，不能代替真实浏览器性能；当前实现汇总 CSS 的方式也需在改动计量方法前单独说明。

证据：[固定 CI run](https://github.com/guopengwei/polaris/actions/runs/44543498892)、[预算程序](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/scripts/perf/check-route-budgets.mjs)、[verify workflow](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/.github/workflows/verify.yml)。

### R02：meta fallback 的类型承诺与真实行为相反

`app/lib/i18n/meta.ts` 将空对象强制断言为完整 Dictionary；当 root loader 数据不存在或无效时返回该对象。`features.tsx`、`contact.tsx` 的真实 `meta()` 立即访问嵌套文案。本轮加载真实 route module，对两种缺失场景共四次调用，全部复现 TypeError。现有 `tests/i18n-meta.test.ts` 验证返回 `{}`，而根错误页测试把 Meta mock 掉，因此绿色测试没有覆盖故障传播链。

方案是建立小而完整的 metadata fallback 契约，让真实 route meta 和真实错误页调用链接受缺失 root data；优先使用有限 metadata 文案/显式 optional state，避免为兜底把所有 locale 拉入浏览器。必须先加入会失败的真实调用者测试，再迁移全部 meta caller。

证据：[meta helper](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/app/lib/i18n/meta.ts)、[现有测试](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/tests/i18n-meta.test.ts)、包内合成复现证据。它证明函数级故障路径，不声称已在生产制造了该故障。

### R03：日志和脱敏有两套真实实现，策略已经漂移

App 与 Worker 分别维护 logger/redaction。合成输入验证显示：Worker 实现对 `prompt`、`body`、短 token、带 query 的 request URL 等字段处理与 App 不同；两边对 requestId/jobId 的处理也不一致。这是**可复现的保护语义差异**，不是已证实的患者数据泄漏事件。

应提取一份纯脱敏策略与允许字段契约；保留 App/Worker 对接各自运行时的薄 adapter。迁移结构化日志调用者，清除替代掉的策略副本，并用 AST 规则限制生产 `console`。异常的消息、cause、嵌套对象与 URL query 也要进入合成敏感值测试；不能只合并 logger 的函数名称。

证据：[App redaction](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/app/lib/utils/redaction.server.ts)、[Worker redaction](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/workers/shared/redaction.ts)。

### R04：配置“有清单”，但尚未形成可执行的权威定义

`env.manifest.json`、它的 JSON Schema、App 的 Zod env schema、WorkerEnv、Wrangler、secret-to-worker mapping、部署列表分别手写。不同文件并非都应合并成一张万能表：变量语义、资源绑定、secret 分发和部署次序是不同职责。问题在于同一事实被重复保存且没有一致性验证。

已验证 manifest 无法通过自己声明的 JSON Schema；`env:check` 不按 optional/required 语义处理。计费配置还存在历史单位猜测：某些价格自动除以 9，某些试用额度自动乘以 9；`FREE_TRIAL_CREDITS` 的 schema 允许 0，credit helper 却将 0 回退为 200。当前 Wrangler 的默认 100/200 不触发这些分支，不能据此推断当前用户账单错误。

先明确变量的类型、默认值、单位、optional 规则与 worker 作用域，再生成派生类型/检查结果；保留 Wrangler 作为绑定部署权威。计费的历史单位退役须先盘点各环境，保持现行有效价格，再移除隐式转换。不得重算既有 ledger。

证据：[manifest/schema](https://github.com/guopengwei/polaris/tree/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/config)、[env server](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/app/lib/env.server.ts)、[credit service](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/app/lib/services/credits.server.ts)。

### R05：真实依赖环集中在可识别的业务边界

第一组是 Case Refresh 与 Patient Actions：refresh service 调用 legacy review，后者经过 patient-actions 的重导出进入 resolution/recovery，最终又调用 refresh/retry。第二组是 `schema.ts` 同时定义基础表和重导出依赖它的 satellite schema。动态导入再引入 `patient-context.server.ts` 与 `patient-snapshot-read.server.ts` 的相互调用。

解决方式分别是：拆开查询投影与显式恢复命令；把基础 identity/snapshot/release table 定义下沉为无环 leaf schema；把 snapshot store、builder 与 orchestration 的职责定向。不能只通过 `import()` 延后循环，也不能把循环藏进 barrel。

Schema 重构以生成 SQL 无变化、既有迁移 hash 不变为验收；snapshot 重构以 dirty-head CAS、最后一条事实撤回、A→B→A、语言稳定身份、竞争发布不变为验收。

证据：`evidence/cycles.json` 列出完整文件集合；`evidence/edges.json` 列出每条边的行号、类型和原始 specifier。

### R06：测试覆盖了不再是生产入口的平行实现

两项可以实质性降低复杂度：

- `workers/trial-matcher/engine.ts` 的 `matchTrials()` 保留完整旧编排，但生产 index 已经使用 phase runner；旧入口主要由自身测试继续消费。先将有意义的 fixtures 和行为断言迁移到实际 phase runner/Worker 接缝，再删旧编排及仅为它服务的转发。
- `workers/pdf/templates/*.tsx` 的 React PDF 模板仅由模板测试引用；生产 queue renderer 与 Trial Candidate Assessment export 都调用 PDFKit renderer。可以迁移有价值的布局断言后退役孤立模板及不再使用的直接依赖；必须保留实际使用的 `@react-pdf/pdfkit`、`@react-pdf/textkit` 和字体适配逻辑。

此外，文档 query 的通用 wrapper 导出了没有真实调用者的 mutation/infinite/cache helpers；LLM job definitions 保存了并不约束生产执行的 queue/phase/default 信息。这里应先做 caller closure，再删除或把真正必要的验证接入执行边界。单纯让旧测试继续变绿会延长平行体系的寿命。

证据：[trial engine](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/workers/trial-matcher/engine.ts)、[phase runner](https://github.com/guopengwei/polaris/tree/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/workers/trial-matcher)、[PDF generator](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/workers/pdf/generator.ts)、[job definitions](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/app/lib/llm-jobs/definitions.ts)。

### R07：实时更新缺少统一的传输行为，却包含不同业务语义

targeted polling、adaptive polling、document foreground polling、WorkspaceAttention 内联 polling、TrialAssessment polling、裸 interval 和 caregiver SSE 分散维护 visibility、401、错误、请求重叠、取消和重连策略。最新提交修复了 attention polling 传输失败导致整页 error boundary 的问题，但其他调用方并未获得同一保护。

Caregiver Queue 的 callback 每次 render 改变，导致 EventSource effect 重建；onerror 直接 close 且没有恢复路径。应单独修复 SSE 的订阅生命周期和断线恢复。**SSE 与任务 polling 不需要共用一个万能 transport 框架。**

还必须保留三个区别：MTB 的 POST refresh 会发 `{action:'poll'}` 队列消息，是推进命令；Support Summary 的 loader 会调用 `ensureLatestSnapshot`、`requestClinicalSummary`，后者还恢复 queued job 的 dispatch；Support Second Opinion 的 loader 包含 candid assessment，而既有 polling API 固定排除它。仅因浏览器正在 polling 就改成只读 GET、删除 callback 或切到另一个 endpoint，会改变任务推进或观察范围。先统一 scheduler 的机械行为，保留这些 callback；只有无浏览器刷新时的恢复能力，以及权限、语言、任务范围对等都被证明后，才能进行独立的读写分离迁移。

证据：[最新修复提交](https://github.com/guopengwei/polaris/commit/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14)、[caregiver queue](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/app/routes/dashboard/support.queue.tsx)、[MTB service](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/app/lib/services/molecular-tumor-board.server.ts)。

### R08：类型与运行时契约存在相同语义的重复描述

Second Opinion 的 type、provider response schema、serializer 各自重述结构/枚举；UI/PDF 消费 Worker 目录中的类型。Queue schema 允许任意 jobType/phase，而独立 definitions 表的 validator 并未在实际入口形成约束。

方案是按报告家族建立纯 contract：运行时 schema 产生 TypeScript type、provider schema 使用明确映射、serializer 做版本兼容和跨字段约束。生成输入限制与存储完整性验证并不总是同一件事，不能把两者粗暴合并。阶段校验必须基于真实现行与持久化历史 phase 盘点，避免拒绝仍在队列中的旧消息。

### R09：多 persona UI 应复用展示与命令契约，不能复用权限假设

Second Opinion route 约 1,716 行、60 个静态值导入目标（包含 loader/action 的服务端边，不能当作浏览器运行时依赖数）；trial results experience 约 2,291 行；upload panel 约 1,417 行。文件大只是定位信号。真正的问题是 layout、API response mapping、动作发起、polling、错误、persona capability、费用说明和局部 UI 状态集中在一个地方，复制到多个患者入口后同一变化需要多处修改。

按稳定职责提取：共享 report workspace view model + family content；上传控制器封装选择/校验/取消/进度/上下文切换；trial list、filters、candidate detail、export 各自承担一个可说明的职责。保留 route loader/action 的授权组合。table primitive 只统一结构、可访问性和基本交互，不将 clinical candidate、notification、document 的不同状态模型合并。

### R10：已建立的优秀模块应成为收敛起点

Patient Workspace access、Reports index、Support Queue read model、LLM execution fence、immutable report publication、document source revisions、durable dispatch 已经封装了真正的复杂性。它们的公开接口与回归测试可以直接成为其他迁移的参照。

尤其不能误删：document cron 的 pending extraction snapshot stage 与 Case Refresh cron 的 dirty patient heads 是不同恢复输入；不同报告家族的质量规则有不同临床语义；Google GenAI、AI SDK streaming、显式配置的 OpenAI-compatible transport 与 Live API 的用途不同。当前 auto processor 对 Google 路径采用 fail-closed，不应恢复跨 processor 自动 fallback；不同 payment、email、provider retry budget 不能强制成一套参数。

### R11：测试规模充分，但执行成本和“是否测到真实入口”需要治理

当前默认所有 Vitest 文件使用 jsdom、forks、maxWorkers=1；D1 fixture 初始化会重复完整迁移和认证 fixture。应先做基准和隔离检查，按纯 domain、node service、jsdom UI、sql.js D1 分项目；只缓存应用迁移后、尚未执行 seed/admin fixture 的不可变 SQLite bytes，每个测试 clone 后独立执行现有 seed/admin 流程。验证连接、clock、global env、provider mock 不共享后再提高并行度。不能直接把 maxWorkers 调大，尤其不能掩盖现有时序/隔离依赖。

把结构性测试逐渐替换为生产 seam 测试：迁移兼容、授权矩阵、CAS、重复消息、迟到完成、PDF Unicode/链接/分页、账务 idempotency。既有 full-suite 跳过项和浏览器凭据依赖要单独记录。

### R12：架构门禁目前主要管格式、字符串和规模，尚未管所有权

已有 Biome、i18n、D1 write-model、module-size、strict TypeScript 和 route budgets，应该扩展这套门禁。建议加入值导入环 ratchet、browser/server import closure、family contract ownership、direct SDK/logger/env access、caller deletion inventory、模块 public import policy。

门禁不能只比较“循环数量不增加”：一个旧环消失同时加入新环也应失败。exception 必须记录具体 edge、owner、原因、到期工单。现有所有超长模块不得仅拆成几百行的无语义碎片来规避 size check；验收看职责和调用者是否简化。

### R13：依赖审计补跑后，确认安全门禁还有独立的未解决项

本轮执行 `corepack pnpm audit --prod --audit-level high --json`，得到 **29 条匹配记录、20 个不同 advisory ID：1 critical、10 high、15 moderate、3 low**。记录包含同一 advisory 在不同版本分支的重复匹配，也包含通过生产包的依赖链引入的测试/开发工具，不能把数量直接当作生产可利用漏洞数。

`better-auth@1.7.1` 匹配 critical `GHSA-965c-763c-88jm`；维护者公告要求 Magic Link 与 OAuth 等组合条件。当前 `app/lib/auth/auth.server.ts` 的 `plugins: []` 不满足 Magic Link 条件，所以本审查不宣称存在已可利用的账户接管。Undici 的部分条目也依赖特定 Agent/interceptor/TLS 调用方式；Vite 的该项路径是 `better-auth → vitest → vite`。需要核对真实产物、调用配置和运行环境。

新增 SEC-01：按 advisory 精确判定适用性，采用最小兼容升级/依赖收敛，冻结 auth/session/account-linking 与流式请求行为，重新运行 audit、构建、相关测试。不直接合并已有 Dependabot 批量更新，不用关闭安全检查解决红灯。修复版本以实施时维护者公告和 registry 可用版本重新确认。

证据：`evidence/dependency-audit.json`；[Better Auth 维护者公告](https://github.com/better-auth/better-auth/security/advisories/GHSA-965c-763c-88jm)、[Undici 维护者公告](https://github.com/nodejs/undici/security/advisories/GHSA-4w7w-5xrc-9h26)、[当前 auth 配置](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/app/lib/auth/auth.server.ts)。

### R14：旧快照缺失精确来源时，lineage 回退需要独立验证

`workers/shared/analysis-lineage.ts` 优先使用 pinned snapshot 的 `sourceInsights`，这是正确主路径；缺失该 manifest 时，会根据 document 查询最新 insight。若旧快照 S1 缺少 manifest、同一文档后来修订为 S2，再执行旧 S1，可能把 S2 的来源写到旧执行的 lineage。

当前已确认选择规则，尚未验证生产存在这种输入组合。先建立 S1→S2 合成 fixture、识别历史行形态与已有兼容承诺；再由明确决策选择如何标记不可恢复 lineage、拒绝新执行或进入 review。不得为让报表看起来完整而捏造历史来源，也不得不经确认让所有历史报告突然不可读。调查与行为改动是两张不同工单。

证据：[analysis lineage](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/workers/shared/analysis-lineage.ts)。

## 4. 方案比较与选择

| 方案 | 好处 | 总复杂度和迁移成本 | 决策 |
| --- | --- | --- | --- |
| 全面重写/重新切分服务 | 可重新命名和建模 | 同时承受数据兼容、分布式边界、双系统、临床回归与发布风险 | 不采用 |
| 按 controller/service/repository 大规模搬目录 | 文件表面规整 | 增加转发层，业务改动仍跨多层；容易长期保留旧入口 | 不采用 |
| 围绕业务能力做闭环迁移，保留部署拓扑 | 每批可建立行为基线并删旧实现 | 需要认真识别调用方和兼容窗口，但每批收益可验证 | 采用 |

目标是**单领域上下文、模块化应用、现有异步 Worker 执行面**。不新增微服务，不引入全局依赖注入容器，不为每张表创建 generic repository，不把所有 family 结果压成一个宽泛 DTO。目录只在落实职责与依赖方向时改变。

具体模块/API、依赖规则、状态所有权和 Deletion Test 见 `TARGET_ARCHITECTURE.md`；实施依赖、并行锁、验收和回滚见 `EXECUTION_PLAN.md` 与 `issues/`。

## 5. 本次结论的边界

本轮未连接生产 D1/KV/R2、未读取真实患者数据、未调用付费生成或支付、未部署，也未运行需要合成帐号的 staging browser E2E。生产中的旧任务数量、消息保留期、外部同步调用者、历史数据保留要求和发布开关退役条件因此属于待盘点事实，不能凭仓库字符串推断为零。

软件结构变更的临床语义以现有契约和既有判定 fixtures 为基线；需要改变 ranking、模型、病种规则、权限矩阵、价格或保留政策的事项进入单独决策队列。`BACKLOG.md` 记录这些阻塞，不会使独立的安全重构停工。

交付完成的定义是：审查证据充分、目标架构可解释、工单具备调用方迁移和删除闭环、依赖可调度、验证要求可执行。后续产品代码实施完成必须逐工单提供新的 commit、验证和独立复审记录。

## 6. 实施工单包与启动顺序

最终工单包包含 **61张独立工单、8份ADR草案、65条前置依赖**。工作线分配为16张前端、29张业务与异步流程、15张平台治理、1张依赖安全。58张规格为ready-for-agent，3张needs-info；ready仍须等待前置整合和文件锁，不代表产品改动已经开始。

每票包含问题与源码证据、方案比较、目标接口/职责、真实caller、精确可写/只读/新增路径、迁移步骤、删除清单、现存与计划测试、验收、回滚和决策门。结构化`tickets.json`生成Markdown正文与依赖/锁清单；`execution-state.json`单独保存实施进度。包校验检查了166个唯一现存测试路径、139对写冲突、前置新文件、删除顺序及生成文档一致性，三条独立复审线均通过。

建议一个集成者和三个编码Agent，首批并行完成：

| 工单 | 完整闭环 |
| --- | --- |
| SEC-01 | 精确核验安全公告与运行时条件，做最小兼容升级并验证auth/provider契约 |
| PL-03 | 单一纯redaction接入三个真实日志出口，同时删除两个旧策略副本 |
| FE-04A | 修正metadata fallback契约，迁移67个真实route caller，验证缺root恢复路径 |

这三票声明的写/写与写/读集合两两不相交。随后优先修真实route预算、配置和CI，建立架构/DDL/兼容基线，再按snapshot、Trial phase、report contract和canonical runtime纵切收敛。WF-08五个家族在共享接口冻结后拥有互不相交的写范围。需要确认的仅隔离到PL-02B（历史计费单位）、WF-13-B（缺失lineage策略）、FE-01D（Summary命令与观察分离），其余独立工作继续。

压缩包内README为总入口，EXECUTION_PLAN说明批次，TICKET_INDEX连接61张正文，AGENT_RUNBOOK定义闭环与结果模板。包解压至仓库`.scratch/`后，可以运行`tools/package.py validate`和`next --limit 3`获得只读校验与候选推荐；工具不自动领取、改源码或部署。
