# 平台工单独立复审与工作流工单拆分

基线：`7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`。复审范围：`review-notes/platform/findings.md`、`tickets.json` 及对应源码；WF-05、WF-08、WF-13 拆分。未修改应用代码、未运行远程操作、未重跑测试。以下命令的“已校验”仅表示脚本与测试文件存在，绝不代表运行通过。源码证据路径相对仓库并固定上述 commit。

## 复审结论

平台方案总体尊重现有深模块：D1 trigger ledger、canonical execution fencing、capability resolver、Wrangler binding、持久化artifact与可丢弃cache均未被要求替换为新框架。未发现建议关闭授权、删历史交易、自动重写数据库或恢复自动跨processor fallback的内容。主要问题在于个别票把可立即做的基线与受部署历史约束的行为变化混成了一个ready任务，以及全仓范围任务尚未达到多Agent可安全分配的粒度。

**交付前应调整 PL-02 的门槛/验收一致性、PL-04 的epic范围、PL-06 的精确能力例外，以及 PL-07 对环境审批的证据用语。** PL-08、PL-09需要收窄到明确可验证的变更闭环。PL-10当前不存在翻译服务专用测试，应明确新增，不能把泛称“现有translation测试”当已覆盖。

## 逐项发现与建议

### IR-01 / P1：PL-02的ready状态与旧单位迁移门槛矛盾

证据成立：`app/lib/env.server.ts:71-72`允许0额度；`credits.server.ts:13-18`只接受大于0并回落200；`env.server.ts:103-139`按数值猜旧per-analysis/运行次数单位；`credits.server.ts:33-62`另走global/process/test环境链；`stripe.server.ts:171`消费规范化env。当前仓库部署默认100/200不受该分叉影响，平台文档已正确没有宣称真实财务损失。

风险来自工单组合：PL-02步骤允许“旧单位inventory未完成时阻塞删除”，但验收同时无条件要求“配置10=10credits，900=900cents”，status仍ready。编码Agent可能理解为直接删猜测并发布，改变仍存在旧单位部署的真实收费/免费额度。

建议把本票内部完成物明确分为两张或两种状态：

1. **可立即执行的基线/解析权威**：纯`BillingConfig`合同，表驱动复现，0额度路径修复；先保持其他部署的既有有效值。建立配置来源与明确单位inventory，不访问真实付款、不改历史流水。通过显式runtime适配注入，不能为得到一个字段让精简Worker强制加载整套app OAuth/Stripe环境验证。
2. **受门槛约束的单位清退**：只在所有适用部署单位已知、转换计划与代码/值回退配对后，让显式per-credit值不被猜测；删除heuristic属于这一闭环。未知部署不能以“仓库默认100/200”代替证明。

如果保持一张票，改成“存在明确per-credit契约时，10/900含义如上；旧环境gate未过时这项验收BLOCKED，其余证据可以完成”。不能出现所有验收均通过但旧猜测仍作为未说明的第二权威。补`tests/env.server.test.ts`和`tests/stripe.webhook.route.test.ts`作为当前env/支付路由回归；新增`tests/billing-config.test.ts`须标NEW。

### IR-02 / P1：PL-04是全仓迁移epic，不宜作为一个ready编码票

PL-04的exclusive_paths包含`app/lib/services/**`和`workers/**`，会与几乎全部WF票争用。它要求迁移96个含console文件，但其中包含合法sink/浏览器用途，实际需要迁移的caller数尚未知。平台findings已经正确区分扫描命中与漏洞，工单仍需落实到文件级。

建议先分为：纯安全内核PL-03；logger envelope及两入口适配的小票；按auth/billing/document/各clinical family的真实caller清单分配的批次；最后删除兼容入口并打开no-console门禁的集成尾票。每批要求删除同语义旧调用，过渡adapter只复用一份安全核心并有明确尾票期限。不要让每个Agent各自发明event metadata。PL-04若暂时不拆，status应为epic/needs-caller-inventory，不得自动领取全仓写锁。

原文“metric/alert能力保留”是必要边界。`error-reporting.server.ts`不是因为第三个函数就整个删除；它仍可决定何时上报告警，只共享sink/redaction。持久化audit表继续独立。当前精确相关测试为`tests/error-reporting.server.test.ts`，不能仅写“error-reporting tests”。

### IR-03 / P1：PL-06应显式冻结三个能力例外与只读Access action

死API证据得到独立验证：`canManageSupportPatient`只有定义、`tests/support-patient-access.server.test.ts`实际测试及`support-workspace-features.server.test.ts`mock；`requireAuth`/`authContext`/`processSession`没有生产route导入，仅旧mock引用。`getServerSession`/`requireUser`/`ensureFreshSession`仍有真实用途，不应一起删除。

不过不能把“Manage release flag=false”机械解释成全部写能力=false。canonical resolver `patient-workspace-access.server.ts:291-300`在effectiveAccess=view时仍为**confirmed Manage**保留`review.resolve`、`document.write`、`analysis.recover`。PL-06应直接投影完整capability map，不从effectiveAccess字符串重算这些例外，也不在重构中判断它们是否合理。保留请求guard和已认证actor guard各自的403/404与billingOwner语义。

`app/routes/dashboard/support.patients.$patientId/access.tsx:68-82`的`request-manage-access`当前固定返回403/read-only。summary有`canRequestElevation`字段并不授权重新开放该action；本票是显示投影/死入口清理，不能顺手恢复权限升级流程。caller迁移可用已有canonical结果或resolver；历史caregiver列表与审计仍表达关系历史，不应改写成当前能力。

PL-06已有matrix测试为合理主基线；补`tests/managed-patient-loader-authorization.test.ts`、`tests/middlewares/proxy-auth-guard.test.ts`与`tests/auth-http-security.test.ts`。当前未找到针对上述Access route完整action的专用测试，若新增应明确NEW，不能虚称现有route覆盖。

### IR-04 / P2：PL-01修复方向正确，注意CLI/环境值所有权和实际测试

独立阅读证实schema根`$schema`及三个required:false不被自身schema允许；`scripts/env/check.mjs:56-80`丢失optional语义。Wrangler部署值保留为其权威、manifest描述参数定义是合理设计，不必将所有Wrangler生成化。

迁移secret targets必须保持原CLI的`--env`、`--secret`与dry-run命令语义，未知target应fail而非将secret推给全部Worker。`scripts/env/push-secrets.mjs:263-320`既有筛选与映射不可仅按名字搬过去。补现存`tests/env-push-secrets.test.ts`；PL-01原命令遗漏这个最直接的回归测试。manifest自身schema/default/optional/targets覆盖测试属于新增，不要假定`tests/env-manifest*.test.ts`已存在。

不需要额外产品审批即可修本地schema和只读checker；实际部署值改变与secret推送不在本审查或这张纯代码票的默认动作中。继续保留staging/production值差异；“unknown key”门禁上线前有inventory和精确例外，不应任意将flag true化或改默认产品开关。

### IR-05 / P2：PL-07应保留环境绑定，但不能声称已证实人工审批规则

`prepare-release.yml:21`确实声明`environment: production`，但YAML不能证明GitHub Environment配置了required reviewers/等待时间。PL-07的“保留production人工审核”可以作为要求，事实用语应改为“保留environment绑定与已经配置的保护规则；required reviewers是否存在需只读核对”。不要据此向用户引入额外审批流程，也不能删掉已有保护。

PR验证Node24、release Node22与verify安全步骤被perf遮挡均有源码证据。独立安全job与共享完整验证是合理改进。编排最终汇总job时区分必需gate和条件化staging-browser：普通PR明确不运行staging-browser；不能让“任一skipped失败”把所有普通PR永久卡死。只有声明为本事件必需的gate缺失/skip才失败。部署workflow不应因增加aggregator而意外在只读验收执行远程D1/migration/deploy步骤（原文件36行以后均有远程副作用）。

新增workflow contract tests要覆盖perf失败时安全仍运行、必需gate失败/缺失、PR无staging许可三种情形；当前没有同名现存workflow合同测试可直接引用。

### IR-06 / P2：PL-08有三个独立风险，建议拆分/顺序实现

当前`vitest.config.ts:28-34`统一jsdom+1 worker，`tests/utils/test-env.ts:208-253`每次重放migration；这些观察支持性能治理。建议拆成测试分类/projects且发现数不变、immutable SQLite schema bytes克隆、admin seed默认行为迁移三个闭环。提高并发不是第一步。每个项目保留必要cloudflare aliases/mocks，project隔离global env；只有schema bytes可共享，connection/可变数据库不能共享。

seed:false仍创建admin可能有大量真实测试依赖。PL-08现有exclusive_paths未列这批caller，应先生成实际fixture调用清单再领取。否则“迁移所有依赖默认admin的test”会超出scope。schema-updates特殊排序可以在确认journal/目录实际无调用后删除；这是窄删除，不需要模拟Cloudflare全部行为。

速度改进属于待测假设，不能从maxWorkers:1直接推断最佳并发；现有方案“三次同机器采样”合理。`tests/harness-contract.test.ts`明确是NEW。

### IR-07 / P2：PL-09应界定AST可证明范围，避免另造全程序静态分析器

使用现有TypeScript编译器而非引入新工具栈是合理选择。runtime/type/dynamic三类边必须分开；本次根scanner还修正了`app/routes/api/notifications.test.ts`是真实route，不是测试。用tsconfig/routes实际包含关系分类，不能按`.test.ts`后缀排除生产文件。生产TS/TSX计数由根汇总校正为1066；本复审不复用1065旧值。

D1约束checker应写清可支持的receiver/import绑定、字面computed member和局部alias样式。不要承诺所有任意动态/跨函数alias均能sound识别；这会超出本票必要复杂度。对不支持的dynamic调用禁止进入受治理边界或要求精确审查例外。需要好/坏fixture区分真正D1 `.batch/.transaction` 与其他合法同名方法、注释/字符串。新规则先ratchet已决定边界；目前app↔workers的共用纯合同和adapter引用不能一刀切禁止。

### IR-08 / P2：PL-10没有当前翻译服务故障测试，生命周期假设需有界

`support-ai-report-translation.server.ts:57-63`确实缓存不清理的初始化Promise，reject后同module重复reject是代码级可推导问题。没有证据证明同一生产isolate混用多环境，因此不能宣传已经发生跨环境数据泄漏；平台票的限制语句正确。

整个tests树未找到`support-ai-report-translation`导入或专用翻译服务测试。现存相关是`tests/llm-cache.test.ts`和`tests/i18n-translated-derivative.test.ts`；后者只验证derivative provenance/key，不覆盖工厂reject、Env切换、provider translate caller。请把这些列为现存基线，另新增`tests/support-ai-report-translation.test.ts`；初次reject后重试、不同bindings、corrupt/TTL/key rotation逐项分配到拥有该语义的套件。

可以优先选择每请求构建轻量cache对象，若无需缓存工厂就删除Promise，不必为统一形式新增复杂WeakMap。翻译schema import与WF-05-SO/GA重叠，该文件需串行锁；本票不改schema、译文临床内容或执行identity。

### IR-09 / P2：PL-05/11可以保留，但首批schema拆分要按循环闭合

6节点value SCC来源真实：`schema.ts` import case-refresh，后者反向import `llmJobs/user`，另有4卫星回指。deferred FK callback并不代表当前故障。先提取identity/release/snapshot/job足以为循环拆解提供方向；PL-05“把剩余定义按owner分组”应限制为消除此SCC需要的表，不把3703行全部重新分区作为硬验收。旧public schema import稳定可避免大批caller无价值搬迁。

PL-11先只读重放并比对Drizzle/SQLite，历史SQL不可修改，发现漂移开独立票，是正确门槛。128指源声明计数，尚不等于已验证生产物理表集；要等待本地parity与已批准环境证据，不能把source inventory当迁移成功。`tests/schema-contract.test.ts`、`tests/migrations-runtime.test.ts`为NEW，本地Workers运行时可用性未知时结果必须NOT RUN而非借sql.js PASS替代。

## 现存测试路径核对与建议命令

以下命令只列本commit确实存在的文件；不会把建议新增套件混入“先跑基线”。`pnpm test`在package.json:24映射`vitest run`。

| 工单 | 可直接运行的现存基线 |
|---|---|
| PL-01 | `pnpm test -- tests/env-push-secrets.test.ts tests/env.server.test.ts tests/operational-worker-config.test.ts tests/wrangler-configs.test.ts tests/gemini-proxy.config.test.ts` |
| PL-02 | `pnpm test -- tests/env.server.test.ts tests/credit-atomicity.server.test.ts tests/run-all-payments.server.test.ts tests/stripe.server.test.ts tests/stripe.webhook.route.test.ts tests/credit-trigger-migration.test.ts` |
| PL-03 | `pnpm test -- tests/log-redaction.test.ts tests/worker-logger.redaction.test.ts tests/worker-context-security.test.ts` |
| PL-04 | `pnpm test -- tests/log-redaction.test.ts tests/worker-logger.redaction.test.ts tests/error-reporting.server.test.ts tests/worker-context-security.test.ts`；每家族迁移另跑真实失败路径suite。 |
| PL-05 / PL-11 | `pnpm test -- tests/drizzle-meta.test.ts tests/data.integration.test.ts tests/credit-trigger-migration.test.ts tests/account-data-deletion.test.ts tests/clinical-pipeline/document-snapshot.test.ts tests/workers/llm-jobs.owner-terminalizers.test.ts` |
| PL-06 | `pnpm test -- tests/patient-workspace-access.server.test.ts tests/support-patient-access.server.test.ts tests/document-upload-access-matrix.test.ts tests/support-workspace-features.server.test.ts tests/managed-patient-loader-authorization.test.ts tests/middlewares/proxy-auth-guard.test.ts tests/auth-http-security.test.ts tests/auth-config.test.ts` |
| PL-07 | `pnpm security:repo-hygiene`、`pnpm security:dependencies`、`pnpm lint`、`pnpm test`、`pnpm build`、`pnpm perf:route-budgets`均为当前脚本；新增workflow测试前不存在专用命令。网络/平台失败单独标记，不能自动忽略。 |
| PL-08 | `pnpm test -- tests/drizzle-meta.test.ts tests/data.integration.test.ts tests/auth.integration.test.ts tests/auth-config.test.ts tests/patient-workspace-access.server.test.ts tests/second-opinion-executive-summary.test.tsx`，结束再做全套发现数/用例结果对照。 |
| PL-09 | `pnpm d1:writes:check`、`pnpm modules:size`、`pnpm check`为现存脚本；AST新门禁和负例套件为本票新增。 |
| PL-10 | `pnpm test -- tests/llm-cache.test.ts tests/i18n-translated-derivative.test.ts tests/guideline-report.test.ts tests/second-opinion-report.test.ts`；翻译服务工厂/两family caller测试须新增。 |

平台JSON明确现存测试命令中的路径全部存在。当前尚不存在、但计划新增的明确路径为`tests/billing-config.test.ts`、`tests/schema-contract.test.ts`、`tests/migrations-runtime.test.ts`、`tests/harness-contract.test.ts`、`tests/architecture-guard.test.ts`；另有`env-manifest*`与`support-ai-report-translation*`未来glob。新旧应使用独立字段，避免Agent以不存在的路径报告基线失败。

## WF拆分包

机器可读建议见同目录`ticket-splits.json`。它替换原WF-05/WF-08/WF-13，不能与原三张同时成为可领取任务。原14张WF最终成为20张；九张replacement票的41个distinct现存测试路径已逐一校验，合并依赖图已检查无环。测试未在本复审中运行。

| 原票 | 新票 | 调度关系 |
|---|---|---|
| WF-05 | WF-05-SO、WF-05-GA | 两家族各自完整合同/所有caller迁移；GA等待SO仅为translation/API共享文件锁。WF-07改依赖WF-05-SO，不必等待GA。 |
| WF-08 | WF-08-GA、WF-08-MTB、WF-08-DS、WF-08-AI、WF-08-TR | 共同依赖WF-07+WF-09。GA另依赖WF-05-GA；Trial另依赖WF-04。没有五家族串联的领域依赖。 |
| WF-13 | WF-13-A复现/inventory、WF-13-B行为迁移 | A立即可执行；B等待A、compat台账、snapshot及相关family迁移和明确兼容决定。只阻塞B。 |

五个family票把`workers/shared/llm-jobs/*`、`app/lib/services/llm-jobs.server.ts`与queue定义列为只读依赖。WF-07拥有最小公共接口扩展；某family如发现接口不足，应提供具体fixture给集成owner，串行修改共享文件，再继续本family，不允许五个Agent同时发明公共机制。各票都列出本家族exclusive文件、差异化baseline、删除条件、独立rollback。

特别保留：MTB refresh的POST/poll是进度命令；Guideline not_applicable refund与authenticated同步POST；Deep Search verified-round fallback；AI SQL级publication fence；Trial parent/batch lease、三类jobType和admission/source digest。Document/PDF不纳入这次canonical family强制统一。

WF-13-A明确现有测试本来期望latest fallback（`analysis-lineage.test.ts:71,273`），因此先复现S→S2并盘点实际legacy状态，而不是宣布它可直接删。B的决定应包括旧队列继续unknown/进入review/停止及completed redelivery补lineage语义；历史artifact仍可读，不根据今日insight重写历史事实。

## 已吸收的独立纠正

OpenRouter专用headers不可被称为不可达：`workers/lib/genai/config.ts:54`精确比较URL hostname，而`:93`使用substring，`https://example.invalid/openrouter.ai`仍会进入headers分支。这是匹配规则不一致和过时Fallback标签问题；自动provider mode继续fail closed到Google，显式OpenAI-compatible传输另有契约。已同步修改本agent的findings、WF-10生成源与tickets JSON/Markdown。没有把医疗数据跨processor自动fallback重新纳入重构方案。
