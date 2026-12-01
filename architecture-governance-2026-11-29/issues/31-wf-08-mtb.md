# WF-08-MTB：MTB 独立迁移 canonical 消费与恢复生命周期

Status: ready-for-agent  
Priority: P2  
Type: implementation  
Size: M（相对改动规模，不是工期承诺）  
Lane: workflow  
Blocked by: [WF-07](27-wf-07.md), [WF-09](33-wf-09.md)  
Baseline: `7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`

> 由 `tickets.json` 生成。执行状态以 `execution-state.json` 为准；ready-for-agent 不等于依赖已合并。按 [执行协议](../AGENT_RUNBOOK.md) 在独立 worktree 完成整票闭环。

## 问题与证据

家族Worker保留重复canonical生命周期，恢复正确性在多个入口实现；共同机械能力与家族临床策略必须分开。

- workers/molecular-tumor-board/index.ts:256-390 canonical claim/lease/terminal
- index.ts:670-727 canonical+legacy sweeper
- app/lib/services/molecular-tumor-board.server.ts:1006-1012 非终态poll主动enqueue

## 选定设计

MTB family adapter拥有source package/release gate/partial report结果语义，机械canonical处理复用shared runtime。

### 备选与复杂度

- 所有家族一次重写：共享文件争抢且回归范围难隔离，拒绝。
- 在冻结共享接口后逐家族闭合迁移，保留临床策略，采用。

## 独占写范围

- `tests/molecular-tumor-board.worker.test.ts`
- `tests/mtb-canonical-delivery-contract.test.ts`
- `tests/workers/molecular-tumor-board/sweeper.test.ts`
- `workers/molecular-tumor-board/index.ts`
- `workers/molecular-tumor-board/sweeper.ts`

### 固定基线中尚不存在的路径

- `tests/mtb-canonical-delivery-contract.test.ts`

### 由依赖票创建的路径

无。

### 只读契约与调用者

- `app/lib/llm-jobs/definitions.ts`
- `app/lib/services/llm-jobs.server.ts`
- `workers/shared/llm-jobs/dispatch.ts`
- `workers/shared/llm-jobs/owner-terminalizers.ts`
- `workers/shared/llm-jobs/runtime.ts`
- `workers/shared/llm-jobs/sweeper.ts`
- `workers/shared/llm-jobs/terminalizer.ts`
- `workers/shared/queues.ts`
- `tests/molecular-tumor-board.server.test.ts`
- `tests/case-refresh-mtb-dispatch.test.ts`
- `tests/molecular-tumor-board-grounded-report.test.ts`
- `tests/workers/llm-jobs.owner-terminalizers.test.ts`

### Scope 说明与有条件扩展

无。

新增或扩大的写范围必须先登记精确路径与锁冲突；不得把上述清单解释为无限制重写对应目录。

## Caller inventory

- `workers/molecular-tumor-board/index.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/molecular-tumor-board/sweeper.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现

## 行为基线

- release未批准必须在R2/model读取前拒绝并保留既有refund。
- source revision pin、combined document双角色去重、partial report、stale completion/failure fencing保持。
- POST refresh会发送action:poll推动执行；本票保持app service及POST兼容，不能用GET轮询替代该命令。

## 实施步骤

1. 先运行现存测试并画本家族parse/claim/early delivery/guard/persist/terminal/payment/event/ACK顺序；记录真实生产legacy入口，基线表不是按文件名推测。
2. 调用WF-07已经稳定的最小公共生命周期操作；family只提供payload hydration、执行、语义错误分类与既有owner terminalizer。不得新建通用插件框架。
3. 此票不编辑shared_read_only清单。若共享契约缺能力，提交具体失败fixture与最小接口变更由集成owner串行修改WF-07/core，再rebase；不得五个agent同时改runtime。
4. 迁移全部本家族canonical入口，保留实际legacy codec/consumer与WF-09登记的真实兼容caller；已替换机械流程必须在同一迁移提交删除。
5. 独立复审duplicate delivery、attempt fencing、terminal mirror失败、payment幂等、dispatch recovery；记录删除清单并更新架构门禁例外。
6. 租约仍由MTB_MAX_PROCESSING_SECONDS+grace规则得出；不把SO固定lease直接套用。
7. 保留legacy sweeper只扫无canonical owner rows，发送失败可再次恢复；poll/start等实际action由MTB payload adapter保持。

## 验收

- canonical execution authority仍是llm_jobs；owner rows/artifacts只承担既有projection/结果职责，不能通过只读查询偷偷创建新执行权威。
- 没有新增开关保留两份canonical机械实现；legacy只因实际兼容契约存在，并有明确owner/退出条件。
- 无消息格式、表结构、payment政策、临床policy或processor选择变化；所有范围内caller完整迁移。
- 未批准release不访问患者artifact/model；stale attempt既不能发布也不能覆盖failure。
- 前端刷新命令仍能推进非终态；后台自主推进若以后改造需独立等价证据票。

## 删除清单与退出条件

- 仅删除MTB已替换canonical机械分支；poll command、runtime flag、真实legacy sweep在各自门槛满足前保留。

## 测试与验证

### 已存在的测试

- `tests/molecular-tumor-board.worker.test.ts`
- `tests/workers/molecular-tumor-board/sweeper.test.ts`
- `tests/molecular-tumor-board.server.test.ts`
- `tests/case-refresh-mtb-dispatch.test.ts`
- `tests/molecular-tumor-board-grounded-report.test.ts`
- `tests/workers/llm-jobs.owner-terminalizers.test.ts`

### 计划新增的测试（本包尚未实现）

- `tests/mtb-canonical-delivery-contract.test.ts`

### 执行要求

- pnpm test -- tests/molecular-tumor-board.worker.test.ts tests/workers/molecular-tumor-board/sweeper.test.ts tests/molecular-tumor-board.server.test.ts tests/case-refresh-mtb-dispatch.test.ts tests/molecular-tumor-board-grounded-report.test.ts tests/workers/llm-jobs.owner-terminalizers.test.ts
- 完成新fixture后：pnpm test -- tests/mtb-canonical-delivery-contract.test.ts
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

- MTB单提交回退；app poll协议、source package/报告版本、payment与queue payload不变。

## 完成交付

完整 Conventional Commit、caller/deletion manifest、实际验证记录和独立 review；提交 `results/WF-08-MTB.md`，使用 [结果模板](../templates/TICKET_RESULT.md)。由集成者更新执行状态。

## Comments

<!-- comments below this line are preserved by render -->

实施与验证记录见[工单结果](../results/WF-08-MTB.md)。
