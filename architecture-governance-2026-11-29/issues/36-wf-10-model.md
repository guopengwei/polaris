# WF-10-MODEL：收敛 MTB 模型默认值并机械校验家族 release 契约

Status: ready-for-agent  
Priority: P1  
Type: implementation  
Size: M（相对改动规模，不是工期承诺）  
Lane: workflow  
Blocked by: [WF-06](26-wf-06.md)  
Baseline: `7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`

> 由 `tickets.json` 生成。执行状态以 `execution-state.json` 为准；ready-for-agent 不等于依赖已合并。按 [执行协议](../AGENT_RUNBOOK.md) 在独立 worktree 完成整票闭环。

## 问题与证据

模型默认值与非stream请求的deadline/error机制分散；不同provider能力和已固定model的旧job不能在结构治理中混成一套语义。

- MTB app service:59和worker constants:12重复同一默认
- config/release-contracts.json各family分别有model合同
- CaseRefresh MTB payload:466显式agent/model；SO prerequisite:336检查model identity

## 选定设计

MTB默认模型只定义一次；其余家族保持自己的语义owner，用release/runtime parity测试阻止无声漂移，不强并同值但不同职责的模型策略。

### 备选与复杂度

- 把SDK统一成一个万能provider或恢复auto fallback：改变能力/许可语义，拒绝。
- 共享明确同语义的model authority/deadline机制，逐能力真实迁移，采用。

## 独占写范围

- `app/lib/constants/molecular-tumor-board.ts`
- `app/lib/services/molecular-tumor-board.server.ts`
- `tests/clinical-model-contracts.test.ts`
- `tests/gemini-model-defaults.test.ts`
- `workers/molecular-tumor-board/constants.ts`
- `workers/molecular-tumor-board/index.ts`

### 固定基线中尚不存在的路径

- `app/lib/constants/molecular-tumor-board.ts`
- `tests/clinical-model-contracts.test.ts`

### 由依赖票创建的路径

无。

### 只读契约与调用者

- `app/lib/case-refresh/workloads.ts`
- `app/lib/constants/deep-search.ts`
- `config/release-contracts.json`
- `workers/guideline/prompts.ts`
- `workers/guideline/shared.ts`
- `workers/second-opinion/shared.ts`
- `workers/trial-matcher/constants.ts`
- `tests/gemini-hydrogen-migration.test.ts`
- `tests/molecular-tumor-board.server.test.ts`
- `tests/molecular-tumor-board.worker.test.ts`
- `tests/case-refresh-mtb-dispatch.test.ts`

### Scope 说明与有条件扩展

无。

新增或扩大的写范围必须先登记精确路径与锁冲突；不得把上述清单解释为无限制重写对应目录。

## Caller inventory

- `app/lib/services/molecular-tumor-board.server.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/molecular-tumor-board/constants.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现
- `workers/molecular-tumor-board/index.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现

## 行为基线

- 当前model值不变；explicit/pinned job agent优先级不变，旧job不能被当前default覆盖。
- DeepSearch round/final override、Trial REST显式modelVersion、AI GEMINI_MODEL配置都不改。

## 实施步骤

1. 把MTB唯一default放到纯constants模块，同时迁移app与worker两个真实caller，删除两处重复值。
2. 为GA recommendation/analysis、SO、MTB、DeepSearch与Trial现有defaults建立release契约对照fixture；没有对应release family的运行能力明确不硬映射。
3. read existing pinned payload/release snapshots只作身份基线；若发现某worker根本不honor历史model，则记录独立行为问题，不新增silent substitution。
4. 保留processor选择与SDK能力，OpenRouter hostname/substring差异登记待决，不当作dead code删。

## 验收

- MTB更新默认只改一个位置；同一值进入app enqueue/worker fallback。
- family release/runtime漂移可在fixture检测；不会把不同family强绑一个全局model。
- 所有当前及explicit model输入行为保持，不改价格、provider、prompt/schema版本。

## 删除清单与退出条件

- 删除两个MTB默认值副本和仅为转发存在的旧model导出；其他不同family配置保留。

## 测试与验证

### 已存在的测试

- `tests/gemini-model-defaults.test.ts`
- `tests/gemini-hydrogen-migration.test.ts`
- `tests/molecular-tumor-board.server.test.ts`
- `tests/molecular-tumor-board.worker.test.ts`
- `tests/case-refresh-mtb-dispatch.test.ts`

### 计划新增的测试（本包尚未实现）

- `tests/clinical-model-contracts.test.ts`

### 执行要求

- pnpm test -- tests/gemini-model-defaults.test.ts tests/gemini-hydrogen-migration.test.ts tests/molecular-tumor-board.server.test.ts tests/molecular-tumor-board.worker.test.ts tests/case-refresh-mtb-dispatch.test.ts
- 完成本票fixture后：pnpm test -- tests/clinical-model-contracts.test.ts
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

- 纯default来源收敛可回退，数值不变，没有重写job payload/release manifest。

## 完成交付

完整 Conventional Commit、caller/deletion manifest、实际验证记录和独立 review；提交 `results/WF-10-MODEL.md`，使用 [结果模板](../templates/TICKET_RESULT.md)。由集成者更新执行状态。

## Comments

<!-- comments below this line are preserved by render -->

实施与验证记录见[工单结果](../results/WF-10-MODEL.md)。
