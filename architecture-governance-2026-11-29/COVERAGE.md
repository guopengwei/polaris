# 需求、发现与实施覆盖

本文件把用户要求、审查发现和可执行票对应起来。ID的完整正文与依赖见 [TICKET_INDEX](TICKET_INDEX.md)；本文件不另存执行状态。所有拟议测试和目标指标都要在后续实施中证明。

## 1. 七项工程原则

| 原则 | 目标落实 | 主要票 | 可判断的验收 |
| --- | --- | --- | --- |
| Single Source of Truth | config字段/schema/types、报告结构、snapshot publication、状态owner | PL-01/02B、WF-01-A、WF-05-SO/GA、WF-06、PL-09 | 真实消费者迁移、派生parity；修改同概念不再维护平行定义 |
| Canonical Implementation | 一个日志安全策略/入口、生产Trial/PDF、局部query与scheduler | PL-03/04A/B/C、WF-03/04系列/14、FE-01A/B/03 | 旧symbol/import/重复policy退出；没有第三套长期入口 |
| Deep Modules | snapshot/runtime/access/phase封装真实复杂性 | WF-01/04/07/08系列、PL-06、FE-07/08/09 | Deletion Test说明；新接口有真实caller；无纯转发碎片 |
| High Cohesion / Low Coupling | query/command定向、schema leaf、purecontract | WF-02、PL-05/09、WF-05系列 | exact-edge循环消除，contract/server/browser边界有负例fixture |
| Locality of Change | family字段、URL/tab、consume-once、模型/配置 | WF-05/06/10-MODEL、FE-05/06、PL-01 | 同规则在一个逻辑owner修改，其余投影/类型派生 |
| Deletion over Accumulation | 每票caller closure、删除清单、compat台账 | 所有implementation票；WF-09提供退休证明 | 无孤立新抽象；旧实现删除或具名实际契约保留 |
| Enforceable Architecture | 类型、AST、contract、CI、perf/security | PL-07/09/11、FE-11A、SEC-01 | 能用negative fixture拒绝已消除问题；不靠扩大baseline通过 |

## 2. 十二个检查面

| 检查面 | 执行票 |
| --- | --- |
| UI与设计系统 | FE-04B、FE-06/07/08/09/10/11A/11B |
| 业务逻辑与领域模型 | WF-01-A/B、WF-02/03、WF-04-PUB/ASSESS/DISC、WF-05-SO/GA、WF-13-A/B |
| API与数据契约 | WF-05-SO/GA、WF-06/09、FE-01C/D、PL-09 |
| 状态管理与数据流 | FE-01A/B/C/D、FE-02/03/05/06、WF-07/08家族票 |
| 数据访问与缓存 | WF-01-A/B、WF-11/12-FINALIZE、PL-05/08B/10/11 |
| 配置与环境变量 | PL-01、PL-02A/B、WF-10-MODEL |
| 错误处理与重试 | FE-04B、WF-01-B、WF-07/08、WF-10-SO/GA/DS/MTB/TRANSLATE |
| 日志与可观测性 | PL-03/04A/B/C；保留metrics与durable audit |
| 权限与身份认证 | PL-06、SEC-01；全部persona迁移票保持服务端capability |
| 命名、目录与模块边界 | PL-05/09、WF-02/04/05、FE-07/09；不做无价值全库改名 |
| 工具函数与基础设施 | WF-11/12-CONCURRENCY/14、FE-03/06/10/11B |
| 测试、构建与工具链 | PL-07/08A/B/09/11、FE-11A、SEC-01；各闭环迁生产seam测试 |

## 3. 主报告发现

| Finding | 主要工单/处理 |
| --- | --- |
| R01 质量门禁非全绿 | FE-11A修真实bundle；PL-07安全检查独立执行 |
| R02 metadata故障 | FE-04A真实caller+fallback；FE-04B错误安全分类 |
| R03 日志脱敏漂移 | PL-03同批迁三个出口；PL-04A/B/C完成调用者归一 |
| R04 配置与计费单位 | PL-01实际runtime SSOT；PL-02A修0；PL-02B单位决定后迁移 |
| R05 实际依赖环 | WF-01-A、WF-02、PL-05；PL-09防回归，PL-11保零DDL基线 |
| R06 测试专用平行实现 | WF-03、WF-04系列、WF-14、FE-03、WF-06 |
| R07 刷新与SSE | FE-01A/B保callback；FE-01C/D分证明和行为；FE-02独立SSE |
| R08 契约多重描述 | WF-05-SO/GA、WF-06；历史codec由WF-09明确 |
| R09 混合persona/UI职责 | FE-05/06/07/08/09/10；权限PL-06 |
| R10 已有深模块与必要差异 | TARGET/ADR保留约束；WF-07/08/10/11/12、PL-10在真实差异上归一机制 |
| R11 测试成本与入口 | PL-08A/B；WF-03/14迁真实测试；PL-11约束数据库一致性 |
| R12 门禁缺owner | PL-09；PL-07接CI；每票删除所属例外 |
| R13 依赖审计 | SEC-01；不把matching当已证明生产漏洞 |
| R14 旧lineage风险 | WF-13-A复现/清单；WF-13-B独立needs-info决策 |

## 4. 重复清单对应票

| DUP | 工单 |
| --- | --- |
| 01 redaction | PL-03 |
| 02 emitters | PL-04A/B/C |
| 03 env replicas | PL-01 |
| 04 billing读值 | PL-02A/B |
| 05 snapshot发布 | WF-01-A/B |
| 06 query/command barrel | WF-02 |
| 07 test-only trial | WF-03 |
| 08 phase转发 | WF-04-PUB/ASSESS/DISC |
| 09 family结构 | WF-05-SO/GA |
| 10 未接线job元数据 | WF-06 |
| 11 canonical生命周期 | WF-07、WF-08-AI/DS/GA/MTB/TR |
| 12 provider机制 | WF-10-MODEL/SO/GA/DS/MTB/TRANSLATE |
| 13 registry传输 | WF-11 |
| 14 document机制 | WF-12-CONCURRENCY/FINALIZE；既有type SQL权威保留 |
| 15 test-only PDF | WF-14 |
| 16 generic query | FE-03 |
| 17 scheduler | FE-01A/B；FE-01C/D保护命令差异 |
| 18 completion | FE-05 |
| 19 URL/tab | FE-06 |
| 20 primitives | FE-10 |

## 5. 未伪造闭环的事项

以下明确进入BACKLOG而没有伪称纯重构可决定：真实旧消息/历史reader退休、legacy计费单位、缺失lineage策略、Summary自主恢复证明、compat language projection意图、获准provider endpoint、各locale的控件文案审核、部署管理保护和authenticated staging证据。

整个任务的完成范围是**审查与实施设计包**。61票仍是后续工作；不以其中58个ready标签宣称已经修复58个问题。
