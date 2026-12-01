# WF-12-FINALIZE：封装普通文档 attempt 完成与下游恢复顺序

Status: ready-for-agent  
Priority: P2  
Type: implementation  
Size: M（相对改动规模，不是工期承诺）  
Lane: workflow  
Blocked by: [WF-12-CONCURRENCY](41-wf-12-concurrency.md), [WF-01-B](18-wf-01-b.md), [WF-06](26-wf-06.md)  
Baseline: `7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`

> 由 `tickets.json` 生成。执行状态以 `execution-state.json` 为准；ready-for-agent 不等于依赖已合并。按 [执行协议](../AGENT_RUNBOOK.md) 在独立 worktree 完成整票闭环。

## 问题与证据

文档入口同时承担队列并发和attempt finalization，存在可删的本地并发副本；恢复/发布顺序需要明确owner。

- doc/index.ts:623-672 completeJob执行status→job snapshot_refresh_pending→payment
- doc/index.ts:1251-1379 insight/structured persistence/manual review/terminal type/snapshot/followup顺序
- recovery.ts:346-420自身approval/batch状态与普通upload不同
- 两套type wrappers已共用status.writeLatestDocumentType，SQL规则没有两份

## 选定设计

一个普通document attempt finalization模块封装owned完成、manual-review分支、snapshot恢复标志及AI followup顺序；不强并recovery/manual来源策略。

### 备选与复杂度

- 新建通用document workflow框架：增加机制与迁移负担，拒绝。
- 复用已有并发helper并按attempt封装finalization，保留SQL权威和恢复顺序，采用。

## 独占写范围

- `tests/document-attempt-finalization.test.ts`
- `workers/doc/attempt.ts`
- `workers/doc/finalization.ts`
- `workers/doc/index.ts`
- `workers/doc/insight-publication.ts`

### 固定基线中尚不存在的路径

- `tests/document-attempt-finalization.test.ts`
- `workers/doc/finalization.ts`

### 由依赖票创建的路径

无。

### 只读契约与调用者

- `app/lib/services/document-structured-data.server.ts`
- `workers/doc/manual-review.ts`
- `workers/doc/recovery.ts`
- `workers/doc/snapshot-refresh.ts`
- `workers/doc/status.ts`
- `workers/shared/patient-snapshot.ts`
- `tests/clinical-pipeline/document-attempts.test.ts`
- `tests/document-recovery.worker.test.ts`
- `tests/document-upload-sweeper.test.ts`
- `tests/document-status-writes.test.ts`
- `tests/document-upload-atomicity.server.test.ts`
- `tests/clinical-pipeline/document-snapshot.test.ts`

### Scope 说明与有条件扩展

无。

新增或扩大的写范围必须先登记精确路径与锁冲突；不得把上述清单解释为无限制重写对应目录。

## Caller inventory

- `workers/doc/attempt.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/doc/index.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/doc/insight-publication.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现

## 行为基线

- R2 insight bytes先于D1 pointer；模糊D1异常不删除successor字节；保留既有insight-publication深模块。
- 普通complete currentStage=snapshot_refresh_pending与recovery currentStage=completed不同语义保持。
- manual review支付、no-chunks不followup、superseded attempt无写权保持。

## 实施步骤

1. 围绕现有已发布insight后的普通完成流程建立一个finalizeAttempt输入/结果合同，携带DocumentAttempt与必要revision，不暴露无guard mutator。
2. 将completeJob、普通superseded收尾和其owned post-publication顺序整体移入finalization；index真实caller接入并删除原实现。
3. 保留status与insight-publication的既有SQL guard；finalization组合这些能力，不复制SQL/新增repository。
4. type message adapter若仍减少调用方重复可以保留；不以删除两个薄wrapper为目标新建第三层。
5. recovery保持自己的source approval/batch完成规则，只跑回归确认没被共享low-level更改影响；不顺带抽provider IO/sweeper。

## 验收

- 普通完成/失败/needs-review/快照延后恢复在一个owned流程可理解；index不含被提取实现副本。
- stale attempt无法写ready/type/facts/支付或触发后续AI；dirty恢复仍有效。
- recovery与手动review的既有语义/状态不被形式统一改变。

## 删除清单与退出条件

- 删除index普通完成流程与其已迁移helpers；保留真正封装SQL fencing的attempt/status/insight-publication和不同recovery状态机。

## 测试与验证

### 已存在的测试

- `tests/clinical-pipeline/document-attempts.test.ts`
- `tests/document-recovery.worker.test.ts`
- `tests/document-upload-sweeper.test.ts`
- `tests/document-status-writes.test.ts`
- `tests/document-upload-atomicity.server.test.ts`
- `tests/clinical-pipeline/document-snapshot.test.ts`

### 计划新增的测试（本包尚未实现）

- `tests/document-attempt-finalization.test.ts`

### 执行要求

- pnpm test -- tests/clinical-pipeline/document-attempts.test.ts tests/document-recovery.worker.test.ts tests/document-upload-sweeper.test.ts tests/document-status-writes.test.ts tests/document-upload-atomicity.server.test.ts tests/clinical-pipeline/document-snapshot.test.ts
- 完成本票fixture后：pnpm test -- tests/document-attempt-finalization.test.ts
- pnpm typecheck

删除的测试不能再留在迁移后验证命令中；先运行旧基线，再对替代的真实生产 seam 运行新验证。相关测试通过后，按影响范围运行集成门禁。

## 协调与不变量

- 在独立 worktree 分支工作；每个完整迁移闭环独立 Conventional Commit。
- 只改变本工单列出的行为；不改变临床阈值、支付政策、鉴权与历史 artifact 权利。
- 先扫描新旧实现全部调用方（含动态 import、queue/HTTP/cron、tests/scripts），实现—迁移—删除—独立复审—验证—更新 ADR/进度。
- 先运行相关现存测试；新增测试覆盖具体未知风险，不写只复述实现的测试。
- 完成前迁移全部范围内调用方，禁止新增长期 forwarding barrel 或用永久 feature flag 维持双写。

## 决策门

无产品/破坏性决策阻塞；按既有行为完成。若出现新的语义改变，记录明确问题，不擅自扩大范围。

## 回滚

- 普通finalization单提交回退；没有DDL、job-stage语义或R2/source格式迁移。

## 完成交付

完整 Conventional Commit、caller/deletion manifest、实际验证记录和独立 review；提交 `results/WF-12-FINALIZE.md`，使用 [结果模板](../templates/TICKET_RESULT.md)。由集成者更新执行状态。

## Comments

<!-- comments below this line are preserved by render -->

实施与验证记录见[工单结果](../results/WF-12-FINALIZE.md)。
