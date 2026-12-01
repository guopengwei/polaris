# WF-04-PUB：让 Trial publication 持有结果组装与持久化规则

Status: ready-for-agent  
Priority: P2  
Type: implementation  
Size: M（相对改动规模，不是工期承诺）  
Lane: workflow  
Blocked by: [WF-03](20-wf-03.md), [PL-04A](50-pl-04a.md)  
Baseline: `7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`

> 由 `tickets.json` 生成。执行状态以 `execution-state.json` 为准；ready-for-agent 不等于依赖已合并。按 [执行协议](../AGENT_RUNBOOK.md) 在独立 worktree 完成整票闭环。

## 问题与证据

真实phase wrapper仍委派回巨型Engine，职责与算法所有权分离；按phase迁移才能删掉旧Engine并保留其有效guard。

- engine.ts:676-769 runFinalizePhase；:2322-2428 enrich/ranking/records/replace
- engine.ts:547-579 discovery也生成provisional records并调用同一持久化
- ranking-publication.ts:19-51 校验后只回调Engine

## 选定设计

publication模块真正拥有deferred/fallback/enrichment/ranking/records/immutable write规则；discovery provisional与final publication复用这份规则。

### 备选与复杂度

- 只把Engine拆成多个委托类：复杂性仍集中并增加层数，拒绝。
- 逐phase把逻辑与guard放在真实owner、完整迁caller后删方法，采用。

## 独占写范围

- `tests/trial-match-phase-modules.test.ts`
- `tests/trial-matcher.engine.test.ts`
- `tests/trial-matcher.worker.test.ts`
- `tests/trial-publication-phase-contract.test.ts`
- `workers/trial-matcher/engine.ts`
- `workers/trial-matcher/index.ts`
- `workers/trial-matcher/persistence.ts`
- `workers/trial-matcher/ranking-publication.ts`
- `workers/trial-matcher/runner.ts`
- `workers/trial-matcher/types.ts`

### 固定基线中尚不存在的路径

- `tests/trial-publication-phase-contract.test.ts`

### 由依赖票创建的路径

无。

### 只读契约与调用者

- `workers/trial-matcher/checkpoint.ts`
- `workers/trial-matcher/parallel-assessment.ts`
- `tests/clinical-trial-results-execution.test.ts`

### Scope 说明与有条件扩展

无。

新增或扩大的写范围必须先登记精确路径与锁冲突；不得把上述清单解释为无限制重写对应目录。

## Caller inventory

- `workers/trial-matcher/engine.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/index.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/persistence.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/ranking-publication.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/runner.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/types.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现

## 行为基线

- 同fixture排序、decision、分数、manual-review fallback、resultSetId/context/version完全相同。
- beforePersist ownership fence与R2 manifest先后不变；provisional不能冒充完整发布。

## 实施步骤

1. 先把final/provisional共同记录形成规则移入ranking-publication的实际实现，维持现有policy数值。
2. 将runFinalizePhase完整实现与私有仅publication helpers迁入；发现仍给discovery使用的helper提供窄数据操作，不接受Engine或可任意执行的callback。
3. 迁移runner/index finalize真实入口与Engine剩余discovery的provisional调用；删除Engine对应方法/helper。
4. 保留wrapper现有index/key契约校验，改为验证实际publication输入；测试从prototype spy改为真实模块行为或显式IO依赖。

## 验收

- publication没有Engine value/type依赖；不再是委托wrapper。
- 相同输入产生相同record identity/order/score；原SQL fencing仍执行。
- Engine对应publication旧实现删除；其他未迁phase明确等待后续票，无双实现。

## 删除清单与退出条件

- 删除Engine.runFinalizePhase及已迁移的记录/排序/持久化helper；删除原委托class逻辑，保留真实模块接口。

计划删除符号/职责：

- workers/trial-matcher/engine.ts#TrialMatcherEngine.runFinalizePhase
- workers/trial-matcher/engine.ts#publication-only helper implementations

## 测试与验证

### 已存在的测试

- `tests/trial-matcher.worker.test.ts`
- `tests/trial-match-phase-modules.test.ts`
- `tests/trial-matcher.engine.test.ts`
- `tests/clinical-trial-results-execution.test.ts`

### 计划新增的测试（本包尚未实现）

- `tests/trial-publication-phase-contract.test.ts`

### 执行要求

- pnpm test -- tests/trial-matcher.worker.test.ts tests/trial-match-phase-modules.test.ts tests/trial-matcher.engine.test.ts tests/clinical-trial-results-execution.test.ts
- 完成本票fixture后：pnpm test -- tests/trial-publication-phase-contract.test.ts
- pnpm typecheck

删除的测试不能再留在迁移后验证命令中；先运行旧基线，再对替代的真实生产 seam 运行新验证。相关测试通过后，按影响范围运行集成门禁。

## 协调与不变量

- 保留历史命名的测试文件，但断言必须迁到真实生产phase seam：{"tests/trial-matcher.engine.test.ts": "保留此历史文件名以减少无价值搬迁；WF-03/04完整把fixture改为生产PhaseRunner/discovery/assessment/publication seam，不再import或构造Engine。Engine source删除不等于测试文件删除。", "tests/trial-matcher.timeout-recovery.test.ts": "WF-04-ASSESS迁移到真实assessment/model-request seam；后续provider票继续复用，不能保留Engine import。", "tests/trial-matcher.worker.test.ts": "WF-04按真实phase seam迁移prototype spies；保留完整queue/payment/fencing行为套件。", "tests/trial-match-phase-modules.test.ts": "替换Engine委托mock为真实deep-phase合同fixture，保留文件。"}
- 在独立 worktree 分支工作；每个完整迁移闭环独立 Conventional Commit。
- 只改变本工单列出的行为；不改变临床阈值、支付政策、鉴权与历史 artifact 权利。
- 先扫描新旧实现全部调用方（含动态 import、queue/HTTP/cron、tests/scripts），实现—迁移—删除—独立复审—验证—更新 ADR/进度。
- 先运行相关现存测试；新增测试覆盖具体未知风险，不写只复述实现的测试。
- 完成前迁移全部范围内调用方，禁止新增长期 forwarding barrel 或用永久 feature flag 维持双写。

## 决策门

无产品/破坏性决策阻塞；按既有行为完成。若出现新的语义改变，记录明确问题，不擅自扩大范围。

## 回滚

- publication单切片回退；checkpoint/persisted records不迁移、临床policy版本不变。

## 完成交付

完整 Conventional Commit、caller/deletion manifest、实际验证记录和独立 review；提交 `results/WF-04-PUB.md`，使用 [结果模板](../templates/TICKET_RESULT.md)。由集成者更新执行状态。

## Comments

<!-- comments below this line are preserved by render -->

实施与验证记录见[工单结果](../results/WF-04-PUB.md)。
