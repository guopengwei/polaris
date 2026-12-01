# Final package independent review

审查日期：2026-11-30 UTC。审查对象为 `/workspace/scratch/76f2245a1e4b/polaris-review/.scratch/architecture-governance-2026-11-29`，路径存在性与既有测试对照 `/workspace/scratch/76f2245a1e4b/polaris-source` 的固定基线 `7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`。

## 结论

**调度工具与前端工单通过本轮复核。** 六张 FE 工单被错误回填的跨 lane 备选已全部替换；全部 16 张 FE 的 selected design 已从“第一步建立基线”改为真正的目标设计，并逐字符串确认进入 `tickets.json` 及生成正文。当前没有遗留的产品语义或写锁阻塞问题。

这里的通过表示实施包具备可派发的规格与约束，不能记为产品重构已实施或测试已通过。`ready-for-agent`、依赖已整合、决策门已批准、文件锁可用仍是不同条件。当前 58 票为 `todo`，3 票为 `blocked-decision`，没有任务被本次检查领取。

本次仅运行包校验、只读调度、文件内容核对及内存负例探针；未运行产品测试，未执行 render，未修改应用源代码、根交付包、Git 状态或远程系统。

## 1. 实际执行结果

在包目录运行：

```bash
python tools/package.py validate --repo /workspace/scratch/76f2245a1e4b/polaris-source
python tools/package.py next --limit 3 --repo /workspace/scratch/76f2245a1e4b/polaris-source
```

两条命令均 exit 0，stderr 为空。完整输出分别保存为本目录的 `final-validate.json` 与 `final-next.json`。

| 校验项 | 实际结果 |
| --- | --- |
| 总工单 | 61 |
| Lane | Frontend 16、Workflow 29、Platform 15、Security 1 |
| 分诊 | ready-for-agent 58、needs-info 3 |
| 执行状态 | todo 58、blocked-decision 3 |
| 依赖边 | 65 |
| 写/写冲突对 | 139 |
| 去重的既有测试路径 | 166 |
| errors / warnings | 0 / 0 |
| 调度模式 | dry_run: true |
| 已持锁任务 | 无 |
| 建议追加任务 | SEC-01、PL-03、FE-04A |

`--limit 3` 明确表示追加推荐上限，不会把当前活动任务从总并行预算中扣除；运行协议要求集成者控制总 Agent/worktree 数。推荐不会自动建 worktree、领取、持锁、修改产品或进行远程操作。

## 2. 首批三票的精确范围

| 工单 | 写路径数 | 直接前置 | 与另外两票的写/写交集 | 与另外两票的声明写/读交集 |
| --- | ---: | --- | --- | --- |
| SEC-01 | 10 | 无 | 空 | 空 |
| PL-03 | 11 | 无 | 空 | 空 |
| FE-04A | 72 | 无 | 空 | 空 |

独立计算三种组合，与调度器结果一致。FE-04A 的 67 个真实 route caller 全部列在独占写范围内，另外五个文件是 metadata/fallback 权威和三个测试文件。所有工单的新增测试均有精确写锁；不能用“新增文件”绕过冲突检查。

这只证明已声明路径不冲突。语义契约、依赖升级对整个构建的影响、集成后验证仍由集成者审查；包中的说明没有把文件不相交夸大为语义完全独立。

## 3. 工具防护复核

在内存中 deepcopy 真实 catalog/state 后调用只读函数；不落盘伪造的 catalog/state，也没有调用 `render`。完整探针记录在 `package-guard-recheck.json`。

| 负例或行为 | 结果 |
| --- | --- |
| 只改 catalog 的 acceptance，生成 issue 保持原样 | 拒绝：stale rendered specification |
| spec_path 改为 `../app/root.tsx` | preflight 拒绝非法输出路径 |
| 两票使用相同 spec_path | preflight 拒绝 duplicate spec paths |
| scope 添加 `app/./root.tsx` | 拒绝非 canonical 精确路径 |
| dependency_created 指向无祖先 producer 的新文件 | 拒绝，没有静默视作合法新路径 |
| FE-04A 为 needs-rework 持锁，FE-02 为 blocked-environment 持锁 | 检出共享 support.queue.tsx 的 held write conflict |
| in-progress 只设置 owner，未显式 locks_held | 拒绝 active ticket must explicitly hold locks |
| done 无 owner | 拒绝 |
| done 无 integrated_sha | 拒绝 |
| reviewer 与 owner 相同 | 拒绝 |
| FE-04A 返工时继续持锁 | next 保留 active 标识并阻塞 FE-02，不自动释放 |
| 首批 SEC-01/PL-03/FE-04A | 三组写/写与声明写/读交集均空 |

代码检查另外确认：render 入口在写入之前执行 preflight；issue 的完整生成正文被比较，Comments marker 后内容按现有内容保留；done 要求 commit 列表、完整 integrated SHA、固定 `results/<ID>.md`、reviewer、acceptance evidence、依赖完成和必要决策证据。held locks 独立于临时状态，done 必须释放。

工具验证的是证据字段存在、路径与结构关系，不能独立判断 commit 是否真正包含修复、review 是否充分或测试证据是否可信。执行协议把这些责任明确留给独立 reviewer 与集成者，未宣称 dry-run 等同实际执行。

## 4. FE catalog 与样例正文

全部 16 个 selected design 与 `normalization-patch.json` 相等；FE-01B/01C/01D、FE-04A/04B、FE-11B 的六组备选也逐字符串相等，原有环境配置/logger/DDL 的跨 lane 污染已清除。校验结果见 `final-content-recheck.json`。

| 范围 | 保留的关键契约与闭环 |
| --- | --- |
| FE-01A/01B | scheduler 拥有机械生命周期；迁移真实消费者后删除旧计时器。MTB 保留 POST refresh 命令，Summary 保留派发/恢复及隐藏页 2 秒 cadence，Support SO 保留 candid 观察集。 |
| FE-01C/01D | characterization 调用真实 loader/service/sweeper 接缝；后续行为迁移仍 needs-info，不能因依赖完成自动解锁。没有预先指定未经证明的新 status endpoint。 |
| FE-02 | SSE 单独治理；稳定 callback/连接生命周期，CONNECTING 使用原生恢复，CLOSED 不额外创建重连循环。 |
| FE-03 | 删除死 use-query 包装和无调用变体；保留 active 文档领域 hook、React Query 缓存及唯一 scheduler。 |
| FE-04A/04B | metadata nullable 合同覆盖 67 caller；安全 error classification 独立于根/嵌套布局职责，没有为合并而丢失 landmark 或恢复能力。 |
| FE-05/06 | 复用现有 consumeFetcherDataOnce、URL builders 与 presentation owner，删除重复算法/映射，能力仍由服务端决定。 |
| FE-07 | 依赖 FE-01B、FE-05、FE-06 与 WF-05-SO；patient/proxy 通过 DTO/capability 输入共享专属 feature，support 的不同流程保留。 |
| FE-08/09/10 | upload session、trial 浏览/复核/呈现、HTML table 各自按真实职责归一，保留 transport、临床规则和不同表格语义。 |
| FE-11A/11B | 实际六条 route 的预算治理与 dead locale loader 清理分离；不把 tree-shaken trial copy 当作首屏超限原因，不提高预算。 |

新文件分类也已复核：FE-01B/FE-03 的 scheduler 是依赖票创建；FE-01D 的 characterization test/ADR 来自 FE-01C；自己的新增观察测试单独加锁。现有测试与计划新增测试没有混写为“已执行”。FE-01C 的 deletion 明确是研究票不适用，未为满足形式制造产品变更。

## 5. 报告与执行协议

REVIEW R07 明确保留 MTB、Summary 和 Support SO 三种不同语义，并将 SSE 独立处理。R09 将 Second Opinion 的 60 个静态值导入目标限定为含 loader/action 服务端边的源码图，不当作浏览器依赖数。Target 2.5 包含恢复证明、candid、独立 SSE 及 upload ownership 约束。

执行协议的计划与状态权威清楚：`tickets.json` 是计划源，issue/索引/依赖图由它生成；`execution-state.json` 由集成者单写；每票 result 独占；返工和阻塞不隐式释锁。done 对应已验证的整合结果，不能只拿作者分支“完成”或临时独立测试替代。

最终读回确认两处文案意见均已闭合：EXECUTION_PLAN 第 7 行是 **65 条边/深度 6**，第 74 行也为 65 条边；Target 2.5 已明确统一生命周期机制、按领域保留可见性与重试策略，并明确纯调度迁移保留 Summary 现有 hidden 刷新行为。**本轮独立 QA 无未解决发现，状态为通过。**

## 6. 本次复核指纹

| 文件 | SHA-256 |
| --- | --- |
| tickets.json | `0e771098dd17f997b2028ee354936ad74a66b176b5bfbebcbc61d6a04ce658b7` |
| tools/package.py | `95717ddd353f8e6c60a1b02173960fa661e35a5d64f0a434467988ae9ac55972` |
| AGENT_RUNBOOK.md | `bd591309d98bd258c1a0c9608a2b5a41d96770a7c524ee580b8ae2d5f365a5a4` |
| EXECUTION_PLAN.md | `6423b53cc9ff244f3c9dfa096e4f01202b6a1d2ba0ba5b0c93210d120a878417` |
| TARGET_ARCHITECTURE.md | `5429ff3d78bfe56cdd9772b718e41a8bc07d9c23de8bfcd5a6a73843763babfc` |
| execution-state.json | `f9f8c5417bfd06941b80061078692067c7e53b03f563de64588f2ed880b4599b` |
| conflicts.json | `de094cc6739d634c35f9dc88a6b724fe2c23fe28d4997a437aa989c987d57fb4` |

完整原始复核证据位于本目录 `final-validate.json`、`final-next.json`、`final-content-recheck.json`、`package-guard-recheck.json`。本笔记是独立 QA 记录，不是新的可领取工单目录或生产实现事实来源。
