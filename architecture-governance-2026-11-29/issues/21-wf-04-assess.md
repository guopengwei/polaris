# WF-04-ASSESS：让 Trial assessment 持有模型批次与缓存验证

Status: ready-for-agent  
Priority: P2  
Type: implementation  
Size: M（相对改动规模，不是工期承诺）  
Lane: workflow  
Blocked by: [WF-04-PUB](23-wf-04-pub.md)  
Baseline: `7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`

> 由 `tickets.json` 生成。执行状态以 `execution-state.json` 为准；ready-for-agent 不等于依赖已合并。按 [执行协议](../AGENT_RUNBOOK.md) 在独立 worktree 完成整票闭环。

## 问题与证据

真实phase wrapper仍委派回巨型Engine，职责与算法所有权分离；按phase迁移才能删掉旧Engine并保留其有效guard。

- engine.ts:640-670 runAssessBatch包candidate cache
- engine.ts:1695-1822 candidate eligibility SDK/REST与typed输出校验
- engine.ts:1825-2321 eligibility/batch generation/reference validation
- assessment-phase.ts:63,110 真正serial/parallel调用点
- 固定commit assessCandidateEligibilityTasks只有tests/trial-matcher.engine.test.ts:124,196直接caller；生产current candidate consumer调用独立application service，不能把旧SDK shim迁成新权威。

## 选定设计

assessment模块拥有批次输入上界、模型执行与输出引用合法性、candidate cache policy；phase orchestration只提供数据与owned continuation。

### 备选与复杂度

- 只把Engine拆成多个委托类：复杂性仍集中并增加层数，拒绝。
- 逐phase把逻辑与guard放在真实owner、完整迁caller后删方法，采用。

## 独占写范围

- `tests/gemini-decoder-boundaries.test.ts`
- `tests/trial-assessment-phase-contract.test.ts`
- `tests/trial-match-phase-modules.test.ts`
- `tests/trial-matcher.engine.test.ts`
- `tests/trial-matcher.timeout-recovery.test.ts`
- `tests/trial-matcher.worker.test.ts`
- `workers/trial-matcher/assessment-batching.ts`
- `workers/trial-matcher/assessment-cache.ts`
- `workers/trial-matcher/assessment-phase.ts`
- `workers/trial-matcher/batch-response.ts`
- `workers/trial-matcher/engine.ts`
- `workers/trial-matcher/gemini-schemas.ts`
- `workers/trial-matcher/index.ts`
- `workers/trial-matcher/prompts.ts`
- `workers/trial-matcher/runner.ts`
- `workers/trial-matcher/types.ts`

### 固定基线中尚不存在的路径

- `tests/trial-assessment-phase-contract.test.ts`

### 由依赖票创建的路径

无。

### 只读契约与调用者

- `workers/trial-matcher/checkpoint.ts`
- `workers/trial-matcher/model-request.ts`
- `workers/trial-matcher/parallel-assessment.ts`
- `workers/trial-matcher/ranking-publication.ts`
- `app/lib/trial-candidate-assessment/eligibility-assessment.ts`
- `tests/trial-matcher.assessment-cache.test.ts`
- `tests/trial-matcher.parallel.test.ts`

### Scope 说明与有条件扩展

无。

新增或扩大的写范围必须先登记精确路径与锁冲突；不得把上述清单解释为无限制重写对应目录。

## Caller inventory

- `workers/trial-matcher/assessment-batching.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/assessment-cache.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/assessment-phase.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/batch-response.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/engine.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/gemini-schemas.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/index.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/prompts.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/runner.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/types.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现

## 行为基线

- 缓存key包含snapshot/context/model/prompt/registry/reference契约；cache是可丢弃优化，不是checkpoint。
- serial v1与parallel v2 batch lease/cursor不变；重复/未知trialKey仍拒绝。
- single-trial与batch实际结果语义独立；当前candidate application eligibility接口保持。test-only SDK/REST shim不因旧测试而自动成为新权威。

## 实施步骤

1. 将runAssessBatch、batch生成/修复与reference validation的完整私有闭包迁入assessment-batching，或同目录新有实际逻辑模块；本票只批准现有文件路径，若需新文件由scope变更记录明确。
2. 迁移runner、assessment-phase以及single-trial的真实评估调用，调用方不传Engine；assessCandidateEligibilityTasks单独复核全仓动态/外部契约，确认只有测试后把有价值输入/输出fixture移到真实eligibility seam并删除死SDK/REST shim，不能为了保测试另建生产实现。
3. 共享的prompt预算/批次规划留在assessment owner，由discovery输入构造调用；cache读写留在该family策略，公共request helper不接管cache。
4. 保留model-request deadline现有策略与raw REST45s，不同时做provider refactor。
5. 删除Engine已替换assessment方法/helpers与空forwarder；更新prototype-mock测试为行为fixture。

## 验收

- assessment模块不importEngine；serial/parallel/single真实评估caller接入唯一实现；测试专用candidate SDK shim经caller证明后删除而非新建权威。
- 同fixture输出、缓存hit合法性、timeout cleanup、reference rejection一致。
- Engine不再拥有已迁移batch/eligibility算法；checkpoint不进入cache API。

## 删除清单与退出条件

- 删除Engine中已迁移评估逻辑与only-forwarding类；保留serial/parallel调度与持久化manifest。 assessCandidateEligibilityTasks及其prompt/schema/REST helper只在重新验证无生产caller后删除；纯schema若另有真实caller则保留。

计划删除符号/职责：

- workers/trial-matcher/engine.ts#TrialMatcherEngine.runAssessBatch
- workers/trial-matcher/engine.ts#assessment helper implementations
- workers/trial-matcher/engine.ts#TrialMatcherEngine.assessCandidateEligibilityTasks (only after caller gate)

## 测试与验证

### 已存在的测试

- `tests/trial-matcher.worker.test.ts`
- `tests/trial-match-phase-modules.test.ts`
- `tests/trial-matcher.engine.test.ts`
- `tests/trial-matcher.assessment-cache.test.ts`
- `tests/trial-matcher.parallel.test.ts`
- `tests/trial-matcher.timeout-recovery.test.ts`

### 计划新增的测试（本包尚未实现）

- `tests/trial-assessment-phase-contract.test.ts`

### 执行要求

- pnpm test -- tests/trial-matcher.worker.test.ts tests/trial-match-phase-modules.test.ts tests/trial-matcher.engine.test.ts tests/trial-matcher.assessment-cache.test.ts tests/trial-matcher.parallel.test.ts tests/trial-matcher.timeout-recovery.test.ts
- 完成本票fixture后：pnpm test -- tests/trial-assessment-phase-contract.test.ts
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

- assessment单切片回退；cache namespace/TTL/fingerprint和checkpoint编码保持。

## 完成交付

完整 Conventional Commit、caller/deletion manifest、实际验证记录和独立 review；提交 `results/WF-04-ASSESS.md`，使用 [结果模板](../templates/TICKET_RESULT.md)。由集成者更新执行状态。

## Comments

<!-- comments below this line are preserved by render -->

实施与验证记录见[工单结果](../results/WF-04-ASSESS.md)。
