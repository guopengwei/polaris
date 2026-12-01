# Polaris 架构治理与 Coding Agent 实施工单包

**建议保留现有产品与部署拓扑，围绕真实业务权威逐批完成迁移和删除。** 本包交付代码审查、目标架构、61张独立工单、依赖/文件锁、8份ADR草案，以及已经运行的审查验证。本地实施已完成 60 张。SEC-01 的上线仍需安排账户身份迁移。见[进度与验证](PROGRESS.md)和[逐票结果](results/README.md)。

仓库：[guopengwei/polaris](https://github.com/guopengwei/polaris)  
固定基线：[7e092c51a33f51e2673e4ca8d5f7d23b45a57e14](https://github.com/guopengwei/polaris/tree/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14)  
审查日期：2026-11-29（America/Los_Angeles）  
审查分支：`review/architecture-20261129`

下列架构评审、取证和计划保留 2026-11-29 的基线。后续本地实施记录以执行台账及逐票结果为准。

## 快速入口

| 读者/目的 | 先读 |
| --- | --- |
| 结论、最重要缺陷及依据 | [REVIEW.md](REVIEW.md) |
| 当前19目标、执行路径与真实值依赖环 | [CURRENT_ARCHITECTURE.md](CURRENT_ARCHITECTURE.md) |
| 目标职责、接口、依赖方向、Deletion Test | [TARGET_ARCHITECTURE.md](TARGET_ARCHITECTURE.md) |
| 十二个检查面、20类重复与保留差异、技术栈 | [INVENTORIES.md](INVENTORIES.md) |
| 128个表声明的逻辑状态所有权 | [STATE_OWNERSHIP.md](STATE_OWNERSHIP.md) |
| 集成者安排批次、首批3票与完成门 | [EXECUTION_PLAN.md](EXECUTION_PLAN.md) |
| 领取一个完整编码任务 | [TICKET_INDEX.md](TICKET_INDEX.md) → 对应issues正文 |
| 前置关系与共享路径 | [DEPENDENCIES.md](DEPENDENCIES.md)、`conflicts.json` |
| Agent工作协议与结果格式 | [AGENT_RUNBOOK.md](AGENT_RUNBOOK.md)、[启动指令](templates/AGENT_PROMPT.md)、[结果模板](templates/TICKET_RESULT.md) |
| 设计选择和保留契约 | [ADRs](adrs/README.md) |
| 补充证据/产品决定与后续任务池 | [BACKLOG.md](BACKLOG.md) |
| 实际CI/本地验证及方法限制 | [VALIDATION.md](VALIDATION.md) |
| 发现与用户原则如何落实到票 | [COVERAGE.md](COVERAGE.md) |
| 完成记录与接续点 | [PROGRESS.md](PROGRESS.md)、[map.md](map.md) |

## 工单规模

| 工作线 | 数量 | 主要范围 |
| --- | ---: | --- |
| FE | 16 | polling/SSE、metadata、错误、URL与状态、workspace、upload、trial UI、bundle |
| WF | 29 | snapshot/Case Refresh、Trial phases、报告contract、job runtime、provider、document、PDF、lineage |
| PL | 15 | config、billing、logging、schema、auth、CI、测试环境、架构门禁、cache、D1契约 |
| SEC | 1 | 依赖安全适用性和最小兼容修复 |

58张为ready-for-agent规格，但部分有未完成工程前置；3张needs-info对应计费历史单位、缺失lineage处理和Summary读写分离。被替换的过宽父epic不再可领取；替换映射在`tickets.json.replacements`。

## 单一信息源与使用方式

- **计划事实**：`tickets.json`。修改后运行render，更新issues/index/dependencies/conflicts。机器格式见`schemas/tickets.schema.json`。
- **实施进度**：`execution-state.json`，集成者单写；初始58个todo、3个blocked-decision。done必须有作者、不同reviewer、commit、结果、验收和已验证整合SHA。
- **单票结果**：`results/<ID>.md`，执行者独占。完整调用方迁移、删除、验证和复审证据缺一不可。
- **审查证据**：`evidence/`，冻结基线快照。源码更新后重扫，不沿用旧行号或把旧绿色CI当成新改动验证。

压缩包内顶层为`architecture-governance-2026-11-29/`。解压到仓库的`.scratch/`后，即符合本地issue tracker约定。也可直接在包所在目录运行计划校验；`--repo`为可选的源码存在性复核。

```bash
python .scratch/architecture-governance-2026-11-29/tools/package.py validate --repo .
python .scratch/architecture-governance-2026-11-29/tools/package.py next --limit 3
```

默认首批建议SEC-01、PL-03、FE-04A。`next`只推荐，不创建分支、不改源码、不领取任务。实际工作在独立worktree按已验证整合SHA执行。更多说明见 [tools/README.md](tools/README.md)。

## 已知基线

固定提交GitHub CI：490个test files通过、2个跳过；3,247个用例通过、3个跳过。lint/test/build通过，路由预算失败，后续security检查跳过。本地typecheck/build和6文件18用例通过，并复现5/6类route预算超限。本地dependency audit产生29匹配记录/20个advisory ID；匹配与真实可利用性分开判断。

本地整条lint因tsx CLI的IPC限制未成功，其余同一子检查单独通过；未宣称原命令通过。未跑新的本地全套或authenticated staging E2E，也未连接生产数据，详见VALIDATION。

## 退出标准

每票形成“真实caller扫描 → 基线 → 迁移 → 删除 → 独立复审 → 验证 → 防回归”的闭环。新模块和接口必须有真实使用者。仍有历史契约的compat可以保留，但需要owner、实际consumer与可判断退出门。新旧长期并行、空目录搬迁、放宽预算、skip测试或仅重命名重复实现，都不构成完成。
