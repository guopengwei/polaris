# WF-10-MTB：MTB 生成请求接入已验证 deadline

Status: ready-for-agent  
Priority: P1  
Type: implementation  
Size: M（相对改动规模，不是工期承诺）  
Lane: workflow  
Blocked by: [WF-10-SO](38-wf-10-so.md), [WF-08-MTB](31-wf-08-mtb.md)  
Baseline: `7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`

> 由 `tickets.json` 生成。执行状态以 `execution-state.json` 为准；ready-for-agent 不等于依赖已合并。按 [执行协议](../AGENT_RUNBOOK.md) 在独立 worktree 完成整票闭环。

## 问题与证据

模型默认值与非stream请求的deadline/error机制分散；不同provider能力和已固定model的旧job不能在结构治理中混成一套语义。

- molecular-tumor-board/index.ts:167-179模型调用
- MTB_MAX_PROCESSING_SECONDS+grace已有lease policy

## 选定设计

家族全部现存非stream GenerateContent调用使用同一已验证请求机制，家族输出/缓存/processor语义不变。

### 备选与复杂度

- 把SDK统一成一个万能provider或恢复auto fallback：改变能力/许可语义，拒绝。
- 共享明确同语义的model authority/deadline机制，逐能力真实迁移，采用。

## 独占写范围

- `tests/mtb-provider-deadline.test.ts`
- `workers/molecular-tumor-board/index.ts`
- `workers/molecular-tumor-board/interpretation.ts`
- `tests/molecular-tumor-board.worker.test.ts`

### 固定基线中尚不存在的路径

- `tests/mtb-provider-deadline.test.ts`

### 由依赖票创建的路径

- `workers/shared/gemini-request.ts`

### 只读契约与调用者

- `app/lib/gemini/provider-diagnostics.ts`
- `app/lib/gemini/response.ts`
- `workers/lib/genai/config.ts`
- `workers/shared/gemini-request.ts`
- `workers/shared/llm-jobs/runtime.ts`
- `workers/shared/llm-jobs/terminalizer.ts`
- `tests/molecular-tumor-board-grounded-report.test.ts`
- `tests/workers/molecular-tumor-board/sweeper.test.ts`

### Scope 说明与有条件扩展

无。

新增或扩大的写范围必须先登记精确路径与锁冲突；不得把上述清单解释为无限制重写对应目录。

## Caller inventory

- `workers/molecular-tumor-board/index.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现

## 行为基线

- 逐一冻结请求model/config/tools/schema/finish reason与当前error→retry/terminal映射。
- preserve source package/release gate/partial report；超时不会绕过先验证再读R2/provider的顺序。

## 实施步骤

1. 使用WF-10-SO冻结的helper，不修改公共接口；若发现真实缺口交集成owner先串行补fixture。
2. 迁移scope内已列明全部generateContent点，保留原model和特定config，按剩余job/lease预算设置deadline。
3. 取消/超时/晚到结果进入原family失败路径；不加第二重隐藏重试，不把timeout解释为not_applicable/empty report。
4. 用abortable doubles测试每个调用点与队列恢复，删除家族内已替代手写timer/重复request mechanism。

## 验收

- 已列全部调用点迁移完成，无新旧同类request机制并存。
- 超时停止实际IO并清理timer，lease失效后不发布，既有refund/报告语义保持。
- shared helper只读，model/provider/schema/prompt版本保持。

## 删除清单与退出条件

- 删除已替换的同类request/timer构造；保留不同grounding/Live/files/stream协议，不能仅为SDK统一移除。

## 测试与验证

### 已存在的测试

- `tests/molecular-tumor-board.worker.test.ts`
- `tests/molecular-tumor-board-grounded-report.test.ts`
- `tests/workers/molecular-tumor-board/sweeper.test.ts`

### 计划新增的测试（本包尚未实现）

- `tests/mtb-provider-deadline.test.ts`

### 执行要求

- pnpm test -- tests/molecular-tumor-board.worker.test.ts tests/molecular-tumor-board-grounded-report.test.ts tests/workers/molecular-tumor-board/sweeper.test.ts
- 完成本票fixture后：pnpm test -- tests/mtb-provider-deadline.test.ts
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

- 本家族deadline独立commit回退；shared机制与其他家族不受影响。

## 完成交付

完整 Conventional Commit、caller/deletion manifest、实际验证记录和独立 review；提交 `results/WF-10-MTB.md`，使用 [结果模板](../templates/TICKET_RESULT.md)。由集成者更新执行状态。

## Comments

<!-- comments below this line are preserved by render -->

实施与验证记录见[工单结果](../results/WF-10-MTB.md)。
