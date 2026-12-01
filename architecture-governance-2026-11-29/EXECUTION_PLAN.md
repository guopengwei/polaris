# 分批实施、并行调度与验收计划

## 1. 计划规模与状态

固定基线：`7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`。本包包含 **61张独立工单**：Frontend 16、Workflow 29、Platform 15、Security 1。58张规格为ready-for-agent，3张needs-info；当前没有任何产品实施票已开始或完成。ready标签表示设计充分，实际领取还须满足依赖、文件锁和决策门。

完整计划源为 `tickets.json`；61份可单独交给Agent的正文位于 `issues/`。前置关系共65条，DAG最大深度为6；同一文件的写冲突有139对。数量是本次静态计划快照，计划更改后应重新生成，不把它们作为需要维护的新业务常量。

S/M/L是相对改动面：S通常是一个局部行为；M是一项模块能力或单家族迁移；L涉及多个真实消费者或关键共享机制。它们不承诺小时或天数。不得把L票的中间脚手架当成一个已完成工单。

## 2. 推荐首批

建议一个集成者加三个执行者，首先并行领取以下三个写范围互不相交的票：

| Agent | 工单 | 第一批交付 | 为什么先做 |
| --- | --- | --- | --- |
| Security | SEC-01 | 逐advisory核对、最小兼容补丁、auth/provider回归、lockfile | 已有真实audit红灯；先占依赖文件，避免后续多票同时改lockfile |
| Platform | PL-03 | 一个纯redaction policy接入三个真实日志出口、删除两个旧副本 | 保护语义差异已用合成输入复现，闭环独立且有清晰比较基线 |
| Frontend | FE-04A | 安全metadata contract、67个真实route caller迁移、真实恢复路径测试 | 四个真实meta调用复现TypeError；先结束广泛route小改动，释放后续UI文件锁 |

这是写锁可并行的初始批次，不是假定三个任务工期相同。集成者还要看 `conflicts.json.write_read_review`，保持公开契约；每票完成即独立整合与释放锁，无需等待整批齐步完成。PL-07的独立安全CI改进与FE-11A性能修复没有功能依赖，可在共享package路径可用后并行推进。

```bash
python .scratch/architecture-governance-2026-11-29/tools/package.py validate --repo .
python .scratch/architecture-governance-2026-11-29/tools/package.py next --limit 3
```

`next`只推荐，不领取、不创建worktree、不执行产品代码。`--limit`是额外候选数；总活跃数由集成者按预算控制。开始前在 `execution-state.json`填写owner/worktree/branch，设置in-progress和locks_held。对其他Agent持有的文件不自动扩权。

## 3. 逐步收敛的工作面

阶段是推荐优先级，不是整系统的锁步里程碑。一个晚阶段票如果前置完成、写锁可用且没有语义冲突，可以提前开展。

| 阶段 | 主要任务 | 完成后得到的能力 | 同阶段并行注意 |
| --- | --- | --- | --- |
| 0：真实缺陷与可信门禁 | SEC-01；PL-01/02A/03/07/09/10/11；FE-02/04A/04B/11A；FE-01C；WF-09/13-A | 修复已确认缺口；配置/依赖/DDL/compat可检查；性能与安全结果独立可见 | package、root fallback、auth相关测试等单写；复现票不算产品修复 |
| 1：删除和边界收敛 | WF-01-A/B、WF-02/03/14、WF-12-CONCURRENCY；PL-04A/B/C、PL-05/06/08A/B；FE-01A/B/03/05/06/10/11B | publication权威、业务环减少、死实现退出、真实资源生命周期统一 | 每批先真实迁移再删；大范围App console迁移和UI/contract编辑通过精确路径串行 |
| 2：深模块纵切 | WF-04-PUB/ASSESS/DISC；WF-05-SO/GA、WF-06/07/11、WF-12-FINALIZE；FE-07/08/09 | phase拥有真实逻辑、家族contract、SO运行机制、共享workspace | SO先冻结契约；Trial三阶段串行；schema/runtime/translation公共文件单写 |
| 3：复用已验证机制 | WF-08-AI/DS/GA/MTB/TR；WF-10-MODEL/SO/GA/DS/MTB/TRANSLATE | 各家族canonical机械生命周期及同语义deadline逐批收敛 | 五个WF-08家族写范围互不相交；共享runtime只读，新增需求先独立修共享能力 |
| 4：证据到位后的行为决策 | FE-01D、PL-02B、WF-13-B | Summary读写分离、明确计费单位、缺失lineage兼容策略 | 不自动解锁，不改变历史报告、价格或来源；具体条件见BACKLOG |

## 4. 关键依赖链

### Snapshot与文档发布

```mermaid
flowchart TD
  SA["WF-01-A 发布权威"] --> SB["WF-01-B CAS预算"]
  SA --> Q["WF-02 查询与命令"]
  C["WF-12-CONCURRENCY"] --> F["WF-12-FINALIZE"]
  SB --> F
  D["WF-06 新工作契约"] --> F
```

先固定同一发布算法，再独立改变争用耗尽行为。文档finalization只能复用已经明确的snapshot/creation契约，不能把多个持久化步骤假设成原子事务。

### 家族运行机制

```mermaid
flowchart TD
  Compat["WF-09 兼容台账"] --> Definition["WF-06 新producer契约"]
  Contract["WF-05-SO"] --> Pilot["WF-07 SO真实纵切"]
  Definition --> Pilot
  Contract --> GAContract["WF-05-GA"]
  Pilot --> A["WF-08-AI"]
  Pilot --> D["WF-08-DS"]
  Pilot --> G["WF-08-GA"]
  Pilot --> M["WF-08-MTB"]
  Pilot --> T["WF-08-TR"]
  GAContract --> G
  Trial["WF-04-DISC"] --> T
```

图只画主前置；五张家族票还明确依赖兼容台账，完整65条边见 [DEPENDENCIES](DEPENDENCIES.md)。shared runtime、queues、owner-terminalizers不归五个家族同时编辑。

PL-04A先完成Engine等具名logger调用者迁移，WF-04-PUB才开始phase提取，避免先删Engine后再派发迁移旧caller的工单。

Trial本身按 `WF-03 → WF-04-PUB → WF-04-ASSESS → WF-04-DISC` 完成：先删测试专用编排，再逐阶段迁移真实规则，最后删除Engine。历史命名的engine测试文件保留，但其中有效fixtures必须直接覆盖phase seam；不能让它继续import已删除的Engine。

### Provider机制与UI

WF-10-MODEL仅归一既有模型默认值/版本关系，不改变旧job pinned model。WF-10-SO在SO和Trial的真实调用完成deadline纵切后，GA/MTB/DS/translation分别迁移；stream、Live、files、Interactions仍保持实际能力接口。UI方面，FE-01B先保留Summary/MTB命令与SO candid范围；FE-07再依赖已冻结SO contract、URL映射和consume-once。

## 5. 每次整合的完成门

集成者检查以下证据后才写done并填完整integrated_sha：

1. scope与实际diff一致；新旧caller清单闭合。
2. 相关原测试/新增行为fixture通过；清楚区分基线失败、新失败和环境阻塞。
3. 旧实现、旧export、平行配置、无效依赖和测试专用算法已经删除；保留兼容有事实理由。
4. 独立Agent已完成review并解决意见；作者与reviewer不同。
5. type/AST/contract/CI规则覆盖本次消除的问题；已移除不再需要的exact-edge例外。
6. 最新集成基线上受影响的下游和完整门禁满足要求；生产外部验证尚未做时，不把部署状态写为通过。
7. 更新结果、ADR状态、进度和剩余任务；释放精确写锁后再派发下游。

源文件重组、删除与配置生成通常可直接revert完整commit；涉及新失败行为、读取格式或持久化写入则依各票独立回滚方案，不能用全局git revert假定已写数据自动恢复。此计划不包含破坏性DDL或历史账务重算。

## 6. 收敛指标

| 指标 | 本次基线 | 收敛目标 | 证据 |
| --- | --- | --- | --- |
| 静态值SCC | 2组 | 两组消除；没有新exact cycle edge | AST图、负例、PL-09例外表 |
| 含字面量dynamic的值SCC | 3组 | Snapshot回边也消除 | WF-01/WF-02/PL-05后重扫 |
| metadata缺root真实调用 | 4/4 TypeError | 四个故障输入和真实错误页均安全 | FE-04A生产caller fixtures |
| manifest自校验 | 4项schema错误 | 0错误，字段schema/types实际派生且无平行定义 | PL-01生成一致性/parity |
| 显式0试用额度 | 被helper回退200 | 0保持0，其他输入语义不变 | PL-02A表驱动行为测试 |
| route JS预算 | 6类中5类超限 | 原限额下6类全部通过 | 相同预算程序和build资产A/B |
| redaction策略 | App/Worker已证实差异 | 单一纯policy；三个出口及caller迁移 | 合成敏感字段和AST旁路门禁 |
| test-only Trial/PDF | 两套孤立实现仍存 | 生产seam验证保留，旧源码/无用直接依赖退出 | caller/deletion manifest |
| dependency audit | 29匹配记录，20ID | 按原high阈值通过；逐项可达性/补丁证据 | SEC-01输出与固定lockfile |
| 全套测试 | 3,247 pass、3 skipped，同SHA远程CI | 改动后真实全套通过，原skip有原因且不扩散 | 每票相关测试、集成完整运行 |
| 测试速度 | 远程全套1,158.24秒 | 本地同机同命令A/B证明改善且不牺牲隔离 | PL-08单独benchmark，不将远程/本地直接比较 |
| 兼容保留项 | 消费/退出证据分散 | 每项owner、writer/recovery/reader/rollback和退出门 | WF-09；不强求未经证实的零legacy |

没有把减少总文件数、LOC或SDK数量设为单独KPI。locale字典长度、临床家族差异和版本化历史契约都可能是必要复杂性。

## 7. 如何维护计划

编辑`tickets.json`后运行render，再validate；不要直接编辑生成的实施正文。每票Comments区域可附讨论且render会保留。执行状态与实际证据写execution-state/results，不把结果回写成“审查时已通过”。新需求改变范围时先登记scope amendment、重新算冲突并复审依赖。

需要产品决定或真实存量的事项按 [BACKLOG](BACKLOG.md) 继续；其他独立票持续执行，不按每轮重复询问是否继续。预算结束时交付已经闭环的commit和明确未完成项。
