# 当前架构地图与依赖证据

固定代码基线：`7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`。本地图描述仓库中的配置与代码关系，不声称验证了生产部署或实际数据。目标模块和改动方案见 [TARGET_ARCHITECTURE](TARGET_ARCHITECTURE.md)。

## 1. 产品执行路径

```mermaid
flowchart TD
  Personas["患者、授权照护者与专业用户"] --> HTTP["Route loader/action 与 API"]
  HTTP --> Auth["Session 与 workspace capability"]
  HTTP --> Read["报告、工作区与任务读模型"]
  HTTP --> Intent["保存命令和派发意图"]
  Intent --> Queue["Queues 至少一次投递"]
  Queue --> Doc["文档提取与证据发布"]
  Doc --> Snapshot["Snapshot head 与内容身份"]
  Snapshot --> Refresh["Case Refresh 规划与准入"]
  Queue --> Jobs["家族 Worker 与 llm_jobs"]
  Refresh --> Jobs
  Jobs --> Reports["不可变报告和来源"]
  Reports --> Derivative["PDF、翻译与通知"]
  Reports --> Read
  Recovery["Cron 与 sweeper"] --> Intent
  Recovery --> Refresh
  Recovery --> Jobs
```

箭头是核心责任/数据关系，省略部分直接API与同步兼容路径。D1保存状态与身份，R2保存文档/产物/checkpoint内容，KV承载明确可丢弃或仍需兼容的读路径；它们不是三个可互换状态仓库。队列ACK也不是业务完成的权威。

## 2. 19个声明的生产部署目标

入口来自对应Wrangler JSONC。表中“—”表示该配置未声明queue consumer/cron，不推断其没有HTTP/service入口。56个全部环境声明、producer bindings、services和存储binding names在 `evidence/worker-topology.json`。

| Wrangler | 当前职责 | 入口 | Queue consumer | Cron（配置原值） |
| --- | --- | --- | --- | --- |
| `wrangler.ai.jsonc` | AI任务、Clinical Summary等执行与恢复 | `workers/ai/index.ts` | `polaris-ai-tasks` | `* * * * *` |
| `wrangler.analytics.jsonc` | 运行指标、成本与异常观测 | `workers/analytics/index.ts` | — | `0 * * * *`, `*/30 * * * *`, `*/15 * * * *` |
| `wrangler.case-refresh.jsonc` | 当前release的规划、准入、依赖推进和dirty-head恢复 | `workers/case-refresh/index.ts` | `polaris-case-refresh` | `* * * * *` |
| `wrangler.cleanup.jsonc` | 保留策略下的清理任务 | `workers/cleanup/index.ts` | — | `0 2 * * *` |
| `wrangler.cohorts.jsonc` | 研究cohort处理 | `workers/cohorts/index.ts` | — | `0 4 * * *` |
| `wrangler.deep-search.jsonc` | Deep Search家族 | `workers/deep-search/index.ts` | `polaris-deep-search-tasks` | `* * * * *` |
| `wrangler.doc.jsonc` | 上传文档提取、attempt发布和pending snapshot恢复 | `workers/doc/index.ts` | `polaris-documents` | `* * * * *` |
| `wrangler.exports.jsonc` | 研究同意范围内的export任务 | `workers/exports/index.ts` | `polaris-campaign-exports` | `* * * * *` |
| `wrangler.gemini-proxy.jsonc` | Gemini代理能力 | `workers/gemini-proxy/index.ts` | — | — |
| `wrangler.guideline.jsonc` | Guideline Analysis家族 | `workers/guideline/index.ts` | `polaris-guideline` | `* * * * *` |
| `wrangler.jsonc` | Web SSR/API、身份、用户命令和orchestration events | `workers/app.ts` | `polaris-analysis-orchestration-events` | `* * * * *` |
| `wrangler.molecular-tumor-board.jsonc` | MTB source package、交互生成和恢复 | `workers/molecular-tumor-board/index.ts` | `polaris-molecular-tumor-board` | `* * * * *` |
| `wrangler.notifications.jsonc` | 通知、提醒和邮件交付 | `workers/notifications/index.ts` | `polaris-notifications` | `*/15 * * * *` |
| `wrangler.payments.jsonc` | 支付任务 | `workers/payments/index.ts` | `polaris-payments` | — |
| `wrangler.payouts.jsonc` | 研究奖励/payout恢复 | `workers/payouts/index.ts` | — | `*/30 * * * *` |
| `wrangler.pdf.jsonc` | 报告PDF衍生呈现 | `workers/pdf/index.ts` | `polaris-report-pdf` | — |
| `wrangler.pro-reports.jsonc` | 专业报告任务 | `workers/pro-reports/index.ts` | `polaris-pro-reports-queue` | `* * * * *` |
| `wrangler.second-opinion.jsonc` | Second Opinion与candid等家族路径 | `workers/second-opinion/index.ts` | `polaris-second-opinion` | `* * * * *` |
| `wrangler.trials.jsonc` | Trial Candidate Assessment多阶段执行 | `workers/trial-matcher/index.ts` | `polaris-trial-matching` | `* * * * *` |

## 3. 当前代码依赖热点

`app/lib/`同时存在纯规则和服务端能力；`workers/shared/`同时存在运行机制和可被App使用的纯类型。因此“禁止所有App/Worker交叉import”会错误否定现有合理共享。应按逻辑owner、type/value和实际运行闭包判断。

| 热点 | 具体问题 | 收敛方向 |
| --- | --- | --- |
| `app/lib/database/schema.ts` | 基础表定义与反向re-export形成SCC；多个satellite依赖barrel | 无环leaf table定义；barrel仅聚合；SQL形状不变 |
| `patient-actions*`与`case-refresh*` | 查询入口重导出resolution/recovery命令，形成业务值环 | query/read model不依赖command；恢复通过明确用例 |
| `patient-context`与snapshot reader | 发布逻辑重复，reader/builder回边 | 一个publication coordinator，store只提供明确存取 |
| `workers/trial-matcher/engine.ts` | 旧完整编排只在tests消费；真实phase仍绕回Engine | 迁移测试后删除旧入口，逐阶段移入真实职责 |
| 报告family types | Worker、provider schema、serializer/UI/PDF重复结构 | 家族纯contract与有意义的compat codec |
| `app/routes/dashboard/second-opinion.tsx` | 60个静态值import目标，混合server/UI；跨route复用 | route保留框架职责，共享workspace移到feature能力 |
| 全局UI shell | 6个预算route共同39assets/184,145 gzip bytes | 从真实构建闭包选候选，每次A/B验证，不能凭locale源行数归因 |

## 4. 值导入强连通分量

以下为静态值图两组SCC。引用来自AST；外键回调可能延迟求值，因此schema环是结构性耦合，不是已证明的运行初始化异常。

### 静态SCC-1

- `app/lib/services/case-refresh-retry.server.ts`
- `app/lib/services/case-refresh.server.ts`
- `app/lib/services/patient-action-legacy-review.server.ts`
- `app/lib/services/patient-action-recovery.server.ts`
- `app/lib/services/patient-action-resolution.server.ts`
- `app/lib/services/patient-actions.server.ts`
- `app/lib/services/patient-case-recovery-successor.server.ts`

| From | To | 行号 |
| --- | --- | ---: |
| `case-refresh-retry.server.ts` | `patient-case-recovery-successor.server.ts` | 21 |
| `case-refresh.server.ts` | `patient-action-legacy-review.server.ts` | 47 |
| `patient-action-legacy-review.server.ts` | `patient-actions.server.ts` | 8 |
| `patient-action-recovery.server.ts` | `case-refresh-retry.server.ts` | 7 |
| `patient-action-resolution.server.ts` | `case-refresh.server.ts` | 26 |
| `patient-action-resolution.server.ts` | `case-refresh-retry.server.ts` | 27 |
| `patient-action-resolution.server.ts` | `patient-actions.server.ts` | 37 |
| `patient-actions.server.ts` | `patient-action-recovery.server.ts` | 37 |
| `patient-actions.server.ts` | `patient-action-resolution.server.ts` | 38 |
| `patient-case-recovery-successor.server.ts` | `case-refresh.server.ts` | 8 |
### 静态SCC-2

- `app/lib/database/caregiver-invitation-schema.ts`
- `app/lib/database/case-refresh-schema.ts`
- `app/lib/database/llm-terminal-repair-schema.ts`
- `app/lib/database/notification-schema.ts`
- `app/lib/database/schema.ts`
- `app/lib/database/snapshot-head-schema.ts`

| From | To | 行号 |
| --- | --- | ---: |
| `caregiver-invitation-schema.ts` | `schema.ts` | 7 |
| `case-refresh-schema.ts` | `schema.ts` | 10 |
| `llm-terminal-repair-schema.ts` | `schema.ts` | 2 |
| `notification-schema.ts` | `schema.ts` | 9 |
| `schema.ts` | `case-refresh-schema.ts` | 13 |
| `schema.ts` | `caregiver-invitation-schema.ts` | 15 |
| `schema.ts` | `case-refresh-schema.ts` | 16 |
| `schema.ts` | `snapshot-head-schema.ts` | 17 |
| `schema.ts` | `llm-terminal-repair-schema.ts` | 2943 |
| `schema.ts` | `notification-schema.ts` | 2944 |
| `snapshot-head-schema.ts` | `schema.ts` | 2 |

加入字面量动态import后，Case Refresh组加入`document-actions.server.ts`，并新增`patient-context.server.ts ↔ patient-snapshot-read.server.ts`。类型图另有16组SCC；不能称为16个运行时循环。完整集合见 `evidence/cycles.json`，完整5,756条导入记录与原specifier见 `evidence/edges.json`。

## 5. 状态和写职责

128个Drizzle table declaration均已分配拟议逻辑owner，见 [STATE_OWNERSHIP](STATE_OWNERSHIP.md) 与 `evidence/state-ownership.json`。当前table write candidate来自受限AST/词法识别；raw SQL、别名、trigger、外部服务与部署状态需另核验。目标owner是设计责任，不等于当前已经建立写权限门禁。

每票接手时同时查调用依赖和数据依赖：两个文件不互相import，也可能修改同一job、head、receipt或artifact。精确文件锁只能控制同时编辑，不能替代状态不变量测试。
