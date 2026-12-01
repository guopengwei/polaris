# WF-12-CONCURRENCY：文档队列复用现有 bounded concurrency 并删除本地副本

Status: ready-for-agent  
Priority: P2  
Type: implementation  
Size: M（相对改动规模，不是工期承诺）  
Lane: workflow  
Blocked by: 无代码依赖  
Baseline: `7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`

> 由 `tickets.json` 生成。执行状态以 `execution-state.json` 为准；ready-for-agent 不等于依赖已合并。按 [执行协议](../AGENT_RUNBOOK.md) 在独立 worktree 完成整票闭环。

## 问题与证据

文档入口同时承担队列并发和attempt finalization，存在可删的本地并发副本；恢复/发布顺序需要明确owner。

- doc/index.ts:316-336本地helper；:142-155已经规范化正整数limit；:1436真实queue caller

## 选定设计

唯一现有runWithConcurrencyLimit服务文档队列，保留配置和逐消息ACK/retry。

### 备选与复杂度

- 新建通用document workflow框架：增加机制与迁移负担，拒绝。
- 复用已有并发helper并按attempt封装finalization，保留SQL权威和恢复顺序，采用。

## 独占写范围

- `tests/document-queue-concurrency.test.ts`
- `workers/doc/index.ts`

### 固定基线中尚不存在的路径

- `tests/document-queue-concurrency.test.ts`

### 由依赖票创建的路径

无。

### 只读契约与调用者

- `app/lib/services/bounded-concurrency.ts`
- `tests/bounded-concurrency.test.ts`
- `tests/clinical-pipeline/document-attempts.test.ts`
- `tests/document-recovery.worker.test.ts`
- `tests/doc-worker-bundle.test.ts`

### Scope 说明与有条件扩展

无。

新增或扩大的写范围必须先登记精确路径与锁冲突；不得把上述清单解释为无限制重写对应目录。

## Caller inventory

- `workers/doc/index.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现

## 行为基线

- limit已经在doc resolver截断/规范化，共用helper的严格整数检查不会改变有效配置行为。
- 单message错误隔离由当前handler负责，不能因Promise.all行为变化丢余下消息。

## 实施步骤

1. 用真实queue多消息fixture记录最大活跃数、乱序完成与一条失败的ACK/retry。
2. 将handleQueue导入既有bounded-concurrency，不新增helper。
3. 删除index本地实现并保留resolver规范化；不顺带拆ingestion/provider或status模块。

## 验收

- 仅一个并发算法，最大活跃数遵守当前配置；空batch/失败消息行为相同。
- 生产handleQueue已迁移且本地副本删除。

## 删除清单与退出条件

- 删除doc本地runWithConcurrencyLimit；不新建兼容wrapper。

计划删除符号/职责：

- workers/doc/index.ts#runWithConcurrencyLimit

## 测试与验证

### 已存在的测试

- `tests/bounded-concurrency.test.ts`
- `tests/clinical-pipeline/document-attempts.test.ts`
- `tests/document-recovery.worker.test.ts`
- `tests/doc-worker-bundle.test.ts`

### 计划新增的测试（本包尚未实现）

- `tests/document-queue-concurrency.test.ts`

### 执行要求

- pnpm test -- tests/bounded-concurrency.test.ts tests/clinical-pipeline/document-attempts.test.ts tests/document-recovery.worker.test.ts tests/doc-worker-bundle.test.ts
- 完成本票fixture后：pnpm test -- tests/document-queue-concurrency.test.ts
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

- 单小提交回退，无消息/状态/格式变化。

## 完成交付

完整 Conventional Commit、caller/deletion manifest、实际验证记录和独立 review；提交 `results/WF-12-CONCURRENCY.md`，使用 [结果模板](../templates/TICKET_RESULT.md)。由集成者更新执行状态。

## Comments

<!-- comments below this line are preserved by render -->

实施与验证记录见[工单结果](../results/WF-12-CONCURRENCY.md)。
