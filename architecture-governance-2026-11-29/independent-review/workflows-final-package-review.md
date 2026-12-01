# 最终工单包独立复核：Workflow 29 票

审查时间：2026-11-30 UTC。源码固定于 `7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`。本复核由 Workflow 审查者独立执行，只读取应用源码、规范化工单及生成正文，没有修改产品文件、最终包或运行产品测试。

审查对象：`polaris-review/.scratch/architecture-governance-2026-11-29/tickets.json`，与原始来源 `review-notes/workflows/final-tickets.json` 逐字段比较；同时复核生成的单票正文、`conflicts.json`、`execution-state.json` 以及跨 lane 前置。

最终审查 JSON 的 SHA-256：`0e771098dd17f997b2028ee354936ad74a66b176b5bfbebcbc61d6a04ce658b7`。机械核对结果保存在同目录 `final-package-audit.json`。

## 结论

**在本次审查范围内通过，可以按依赖和精确文件锁派发。** 初次审查发现的一项实际调度缺口和两项执行信息遗漏，均已由集成者修正，并重新读取最终 JSON 与生成正文确认。此结论是工单包的完整性、可调度性和兼容约束审查，不是应用实现完成、产品测试通过或生产迁移可删除历史数据的证明。

最终包共 61 票，其中 Workflow 29 票。Workflow 28 票规格 ready-for-agent，WF-13-B 保持 needs-info；整个包 58 票 ready-for-agent、3 票 needs-info。ready 标签只表示规格充分，仍须满足前置、文件锁、审批证据和基线验收，不等于立即可领取。

## 1. Source 到规范化 JSON 的保真性

逐项核对了全部 29 张 Workflow 票的标题、优先级、大小、目标设计、真实调用方、证据、行为基线、实施步骤、验收、写路径、新路径、依赖创建路径、只读依赖、既有测试、删除路径和符号、决策门与通用约束。

| 项目 | 结果 |
| --- | --- |
| 目标、调用清单、实现及验收 | 全部保留，没有把具体闭环压缩为抽象口号 |
| allowed_write_paths → scope.write | 集合一致；精确写范围没有扩为目录 glob |
| new_paths / paths_from_dependencies | 分别保留为 baseline 新路径与前置产物 |
| read_only_dependencies | 全部保留；规范化还把只运行不修改的既有测试列为只读 |
| 删除路径 / 删除符号 | Workflow 原值逐项保留 |
| 既有测试 | Workflow 86 个唯一现存测试路径保持；全包 166 个唯一现存测试路径均可解析 |
| 依赖 | 保留原 Workflow 依赖；唯一有意增强为 WF-04-PUB 增加 PL-04A 前置 |
| 工单类型 | WF-13-A 从 verification 归一为 characterization，行为仍是复现和盘点，没有授权行为修改 |
| 迁移后保留的测试理由 | 已进入单票 coordination 和生成正文 |
| WF-14 删除前基线 | pre_migration_verification 已保留且单独渲染，没有混入删除后命令 |

原 Workflow 源规格与最终规范化包的依赖差异只有已审核的跨 lane 顺序增强；不是规范化意外丢失。原始旧票拆分映射与被替代工单仍是追溯信息，实际执行以最终 61 票目录为准。

## 2. 本轮发现与关闭

### FP-WF-01：日志迁移与 Engine 删除存在未排序的真实消费者——已修复

PL-04A 的精确写范围和调用清单包含 `workers/trial-matcher/engine.ts`，负责将其旧 Worker logger 类型导入迁至唯一日志入口。WF-04-DISC 则删除这个文件。原来两张票之间只有写冲突，没有前置：如果 DISC 先执行，PL-04A 的调用清单会指向已不存在的文件，phase 提取后的新 logger 消费者也无法按原清单闭环。文件锁只能阻止同时写入，不能保证先迁移消费者再删除。

最终 WF-04-PUB 的前置现在为 `WF-03, PL-04A`，形成 PL-04A → PUB → ASSESS → DISC。日志迁移先在真实 Engine 上完成，随后三个 phase 提取继承正确入口，最后删除 Engine。PL-04A 同时明确列出删除 `app/lib/utils/logger.server.ts`、`workers/shared/logger.ts`。再次扫描全包计划删除路径与全部写/读/测试消费者，无“前置已删除但后续仍要求使用”或“删除与消费者无序”的记录。新增前置没有形成循环。

### FP-WF-02：历史命名测试的保留理由未进入单票——已修复

原始来源对 WF-03、WF-04-PUB/ASSESS/DISC、WF-08-TR、WF-10-SO、WF-11 明确说明：删除 Engine 源码不等于删除 `tests/trial-matcher.engine.test.ts`。有价值的 fixtures 应直接迁移到真实 phase / runner / model-request seam，移除 Engine import、构造和 prototype 委托 mock。timeout-recovery、worker、phase-modules 测试也继续覆盖实际的 fencing、队列、付款及超时行为。

这段说明现已进入各自单票 coordination 和正文。WF-04-DISC 的删除清单只删除 `workers/trial-matcher/engine.ts`；后续 WF-11、WF-10-SO 继续执行历史文件名下的已迁移测试，路径闭合。没有为了文件名一致而新增无价值搬迁。

### FP-WF-03：PDF 删除前的对照测试遗漏——已修复

WF-14 删除旧模板与 `tests/pdf.templates.test.tsx` 之前需要运行对照基线：

```bash
pnpm test -- tests/pdf.templates.test.tsx tests/clinical-pipeline/pdf-rendering.test.ts
```

该命令现已单独保留并渲染为删除前验证。删除后的验证继续使用真实 PDFKit / Worker / CJK / MTB / Markdown 输出测试，不要求已删除的模板测试存在。不会把旧测试仅验证自身等同于真实生产 renderer 的行为基线。

## 3. 兼容与决策门复核

- **WF-06 只严格校验真正的新工作创建。** 前置 WF-09 先盘点 createLlmJob 的实际新请求、repair、backfill 和历史重建。dispatch/retry/sweeper 保留有证据的 legacy codec 与 dispatchGeneration 缺省 1；验收禁止将 current registry 误当所有历史行的真相。未知新组合拒绝，不等于历史消息可以静默 ACK/drop。
- **WF-08 五个家族共享 runtime 只读。** GA、MTB、DS、AI、TR 的写范围不包含 `workers/shared/*`、`app/lib/llm-jobs/definitions.ts` 或 `app/lib/services/llm-jobs.server.ts`。共有机制先由 WF-07 完成真实 SO 纵切并冻结；家族迁移不能在并行工单里各自修改 terminalizer、dispatch、sweeper 或队列协议。
- **命令语义未被“poll”名称掩盖。** MTB 非终态刷新仍是 enqueue poll 的推进命令；Summary 仍有加载时推进语义。原兼容台账与家族票保留这些真实调用方，不授权把 POST 机械改成只读请求。
- **契约迁移顺序明确。** FE-07 现依赖 WF-05-SO，使 UI 共享 workspace 建立在冻结的 SO contract 上；WF-10-TRANSLATE 现依赖 PL-10，避免翻译调用与错误/权限归一同时争用同一服务而缺少语义顺序。
- **待决策票没有被误标 ready。** WF-13-B、FE-01D、PL-02B 的 triage 均为 needs-info，execution-state 均为 blocked-decision。WF-13-A 仍是无前置、可执行的复现/盘点票，不擅自改变 source lineage 或历史报告政策。

## 4. 调度、路径与正文检查

机械核对得到：61 节点、65 条依赖边；有向图无环。最长链是 6 条前置边、7 个节点。`conflicts.json` 中 139 对写冲突覆盖了本次复核涉及的全部实际 Workflow 写交集。五个 WF-08 家族的写范围彼此不相交；共享只读契约的变化仍须由集成者处理 write/read review。

所有声明为现存的写/读/测试路径都能在基线解析；新路径均明确属于本票或可追溯到已列出的前置工单。没有未被前置创建的 future file，没有前置删除后的必需消费者。生成正文中，七组保留测试的说明、WF-04-PUB 新跨 lane 前置和 WF-14 删除前命令均已读取确认。

`EXECUTION_PLAN.md` 把 ready-for-agent 与实际可领取明确区分，要求独立 reviewer、逐票闭环、完整调用方迁移和旧实现删除；并说明临床家族、SDK、缓存、模型和历史格式的必要差异不是统一数量 KPI。本次不把这些差异视为自动删除授权。

## 5. 验证范围与限制

本审查运行的是 JSON 逐字段比较、DAG、路径存在性、前置创建和删除顺序、文件锁覆盖以及生成正文检查。**没有运行应用测试、类型检查、构建、真实队列、生产数据盘点或外部 AI 请求。** 166 个现存测试路径存在不代表 166 个套件已通过；后续编码 Agent 仍须按票先建立行为基线，再实现、迁移、删除、独立复审并执行验证。

最终没有未关闭的 Workflow 包装或调度阻断项。历史存量退出、lineage 政策、生产兼容移除及其他 needs-info 项继续由具体工单的证据门控制，不因本审查通过而自动解锁。
