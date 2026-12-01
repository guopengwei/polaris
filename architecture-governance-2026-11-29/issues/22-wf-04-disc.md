# WF-04-DISC：让 Trial discovery 持有检索策略并移除空 Engine

Status: ready-for-agent  
Priority: P2  
Type: implementation  
Size: M（相对改动规模，不是工期承诺）  
Lane: workflow  
Blocked by: [WF-04-ASSESS](21-wf-04-assess.md)  
Baseline: `7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`

> 由 `tickets.json` 生成。执行状态以 `execution-state.json` 为准；ready-for-agent 不等于依赖已合并。按 [执行协议](../AGENT_RUNBOOK.md) 在独立 worktree 完成整票闭环。

## 问题与证据

真实phase wrapper仍委派回巨型Engine，职责与算法所有权分离；按phase迁移才能删掉旧Engine并保留其有效guard。

- engine.ts:469-633 runSearchPhase；:917-1147 search/fetch
- engine.ts:2429-3285 normalize/query/location/raw study映射
- index.ts:1162,1322,1984 真实factory/search/single-trial构造
- checkpoint仍有Engine type依赖，types.ts已有纯owner

## 选定设计

discovery拥有搜索terms/query/location/preassessment逻辑，registry-source拥有原API读映射；runner只编排三个真实深模块，Engine完成退休。

### 备选与复杂度

- 只把Engine拆成多个委托类：复杂性仍集中并增加层数，拒绝。
- 逐phase把逻辑与guard放在真实owner、完整迁caller后删方法，采用。

## 独占写范围

- `tests/trial-discovery-phase-contract.test.ts`
- `tests/trial-match-phase-modules.test.ts`
- `tests/trial-matcher.engine.test.ts`
- `tests/trial-matcher.worker.test.ts`
- `workers/trial-matcher/assessment-phase.ts`
- `workers/trial-matcher/checkpoint.ts`
- `workers/trial-matcher/engine.ts`
- `workers/trial-matcher/index.ts`
- `workers/trial-matcher/registry-source.ts`
- `workers/trial-matcher/runner.ts`
- `workers/trial-matcher/search-discovery.ts`
- `workers/trial-matcher/types.ts`
- `tests/trial-matcher.timeout-recovery.test.ts`
- `workers/trial-matcher/search-criteria.ts`

### 固定基线中尚不存在的路径

- `tests/trial-discovery-phase-contract.test.ts`
- `workers/trial-matcher/registry-source.ts`
- `workers/trial-matcher/search-criteria.ts`

### 由依赖票创建的路径

无。

### 只读契约与调用者

- `workers/trial-matcher/assessment-batching.ts`
- `workers/trial-matcher/ranking-publication.ts`
- `workers/trial-matcher/registry-cache.ts`
- `tests/trial-matcher.parallel.test.ts`
- `tests/trial-match-checkpoint-store.test.ts`

### Scope 说明与有条件扩展

无。

新增或扩大的写范围必须先登记精确路径与锁冲突；不得把上述清单解释为无限制重写对应目录。

## Caller inventory

- `workers/trial-matcher/assessment-phase.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/checkpoint.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/engine.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/index.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/runner.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/search-discovery.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/trial-matcher/types.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现

## 行为基线

- registry query plans、地理/condition匹配、limit、provisional记录和candidate keys不变。
- single-trial需要真实NCT registry读取，不能随Engine删除丢此入口。
- 当前registry-cache公开payload15min/128KB策略不变，WF-11再去除另一个transport副本。

## 实施步骤

1. 迁移剩余search terms/inclusion/location/query逻辑到search-discovery，真实fetch/map进入registry-source；不是把Engine整体改名。
2. discovery直接调用已收敛publication形成provisional records，调用assessment计划batch；禁止反向importEngine。
3. runner和index factory改为显式窄依赖；single-trial流程直接组合registry-source和assessment能力。
4. 将所有checkpoint/测试引用的纯类型迁到types.ts，删除Engine re-export与最后构造caller。
5. 确认Engine无剩余独立职责后删除engine.ts；如果仍有真实职责，列出并在本票完整迁移，不留空壳。

## 验收

- Engine实现/构造/import为零；三个phase模块都持有实际规则，无新委托层。
- 生产所有phase和single-trial入口通过相同有效实现；输入/输出golden fixtures保持。
- checkpoint source manifest/legacy KV reader和parallel lease契约完全保留。

## 删除清单与退出条件

- 删除最后Engine及type re-exports、旧wrapper构造；registry网络仍只有原family一套，另一current source由WF-11合并基础transport。

计划删除文件：

- `workers/trial-matcher/engine.ts`

## 测试与验证

### 已存在的测试

- `tests/trial-matcher.worker.test.ts`
- `tests/trial-match-phase-modules.test.ts`
- `tests/trial-matcher.engine.test.ts`
- `tests/trial-matcher.parallel.test.ts`
- `tests/trial-matcher.timeout-recovery.test.ts`
- `tests/trial-match-checkpoint-store.test.ts`

### 计划新增的测试（本包尚未实现）

- `tests/trial-discovery-phase-contract.test.ts`

### 执行要求

- pnpm test -- tests/trial-matcher.worker.test.ts tests/trial-match-phase-modules.test.ts tests/trial-matcher.engine.test.ts tests/trial-matcher.parallel.test.ts tests/trial-matcher.timeout-recovery.test.ts tests/trial-match-checkpoint-store.test.ts
- 完成本票fixture后：pnpm test -- tests/trial-discovery-phase-contract.test.ts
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

- discovery+Engine删除完整提交可回退；前两票无需回退，数据/临床policy/manifest不变。

## 完成交付

完整 Conventional Commit、caller/deletion manifest、实际验证记录和独立 review；提交 `results/WF-04-DISC.md`，使用 [结果模板](../templates/TICKET_RESULT.md)。由集成者更新执行状态。

## Comments

<!-- comments below this line are preserved by render -->

实施与验证记录见[工单结果](../results/WF-04-DISC.md)。
