# Coding Agent 执行协议

实施进度见执行台账。领取一个工单意味着完成其中的整条迁移和验证闭环，不是创建一个新目录或交付半个抽象。`tickets.json` 是计划事实的唯一结构源；`issues/`、`TICKET_INDEX.md`、`DEPENDENCIES.md` 和锁清单由它生成。执行状态只写 `execution-state.json`，由集成 Agent 单写；各执行者写自己的 `results/<ID>.md`。

## 1. 开始工作

阅读仓库根 `AGENTS.md`、`CONTEXT.md`、`docs/README.md`，本包 `REVIEW.md`、`TARGET_ARCHITECTURE.md`、对应 ADR 和工单全文。以集成分支的最新已验证 SHA 创建独立 worktree。审查基线是 `7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`；后续每票的实际起点可能更新，必须重新核对 caller 和路径。

```bash
git fetch origin
git worktree add -b refactor/fe-02 ../polaris-fe-02 <verified-integration-sha>
cd ../polaris-fe-02
corepack pnpm install --frozen-lockfile
```

`<verified-integration-sha>` 是集成者给出的实值，不照抄尖括号。不要在 main 或另一 Agent 的 worktree 编辑。不要复制别的 worktree 的可变 node_modules 或测试数据库。未提供最新整合 SHA 时，可以从本包固定基线开始独立首批票；依赖票必须合并后重新定位。

领取前用调度工具检查依赖、决策门和文件锁。`ready-for-agent` 只表示规格完整，不代表其依赖已完成。每个新文件须登记到 `scope.write` 和 `scope.new_at_baseline`；依赖票已承诺创建的路径则登记 `scope.dependency_created` 并保留相应前置边，不能借新路径绕开共享 owner。

## 2. 实施闭环

1. **重扫和确认范围。** 保存真实生产 caller、测试 caller、动态 import、barrel export、route/Worker/queue/cron、运维脚本和外部契约的清单。当前没有引用，不足以证明可删除持久化 reader 或外部 HTTP 入口。
2. **建立基线。** 运行工单列出的现有测试，记录 SHA、命令、退出码和已知失败。新增能区分本次风险的行为测试：真实入口、授权矩阵、重复投递、中断点、CAS、空/缺失、错误传播或 bundle 贡献。不要只测试刚创建的内部函数是否被调用。
3. **选择最小方案。** 比较本票备选，执行 Deletion Test。解释新接口隐藏了什么复杂性；若只是转发或复制旧接口，缩减设计。目录搬迁必须改善可定位性和依赖方向。
4. **完整迁移。** 新实现开始被真实调用者使用的同一批次内，迁完本票全部旧 caller。需要跨部署兼容时，以具名 adapter 保留明确旧版本，记录实际 owner、契约和退出门。
5. **删除。** 清掉被替代函数、分支、导出、无效配置、测试专用副本、直接依赖和过时说明。不能把旧体系改名成 `legacy2` 留在仓库。仍须保留的兼容项逐项提供证据，不计入“已删除”。
6. **独立复审。** 另一 Agent 查看生产语义、caller closure、数据/授权/恢复不变量、scope 和新复杂性。作者不能代替独立 reviewer 自签。
7. **验证和防回归。** 重跑相关测试和契约门禁；必要时运行下游与全套门禁。新增架构规则必须附正例和负例，能拒绝已消除的问题。报告不能把计划命令记成已执行。
8. **独立提交。** 每个有效闭环一个 Conventional Commit。复杂票可以多个闭环 commit，但不能以“基础框架已建好”完成整票。更新该票 result，由集成者更新状态、进度和决策。

## 3. 每票必须交出的结果

使用 `templates/TICKET_RESULT.md`。至少包含：起止 SHA、修改文件、caller 迁移表、删除清单、兼容保留表、行为前后对照、验证原始退出结果、独立 review 和已解决意见、需要 follow-up 的准确问题。

完成的必要条件：

- 工单 acceptance 全部成立，未悄悄扩大 scope。
- 旧实现已经删除，或保留项对应真实兼容证据和单独退出门。
- 所有本票新增公开接口都有真实 caller；没有孤立脚手架。
- 引入的架构规范已在现有工具链执行，有负例证明。
- 没有改变未经批准的 clinical policy、价格、权限、历史 artifact 或保留规则。
- 本票 tests 通过；集成完整门禁通过或已知基线失败有明确、未扩大的证据。不能用既有红灯掩盖新增红灯。
- 独立 reviewer 已确认；result 中记录自己的 commit、reviewer 和命令证据。

Research/characterization 票的交付是证据、可复现 fixture 和决策输入，不能把它记作生产行为修复。没有需要替换的实现时，deletion 一栏明确“不适用：本票仅建立事实”，不为了凑删除量改代码。

## 4. 文件锁与并行

默认一个集成者加三个执行者。调度器只推荐满足依赖且写集合不相交的候选，不自动领取、修改源代码或推送。集成者还要处理语义冲突：不同文件可能共同改变一个 DTO、数据库写顺序或 release 行为。

共享关键资源包括 `package.json`/lockfile、route 注册、根 layout、schema barrel、queue wire schema、canonical runtime、环境定义、全局测试配置、CI。只有持有对应精确路径锁的票能修改；其他票通过已冻结契约使用。若某家族迁移发现共享 runtime 缺能力，先退回独立共享修复闭环，不把共享写权限授予所有家族。

新增确实必要的路径时，先将明确路径和用途写入该票的 scope amendment，由集成者检查并记录锁冲突，再继续实现。这是日常工程协调；不需要反复向用户询问是否继续。涉及产品/破坏性迁移的事项按决策门处理。

结果文件每票独占；全局 `execution-state.json`、PROGRESS 和 ADR 状态由集成者更新。领取时填写 owner 并设 `locks_held:true`；返工或已开工后阻塞不自动释放，集成者明确释放或成功整合后才改为 false。done 必须有独立 reviewer 和已验证的完整 `integrated_sha`，不是作者分支的暂时完成。合并前 rebase 或 cherry-pick 到最新集成基线，解决冲突后重新跑受影响验证。不要同时修改同一 package lock，然后让整合者盲目选择一边。

## 5. 不可变约束

- 应用代码禁止 D1 batch/transaction；ledger trigger 的单语句原子性不构成豁免。
- 保留 source revision、dirty-head CAS、fence/attempt、durable intent、terminal immutability 和幂等付款。
- 新 phase 校验从 creation 边界开始；历史 dispatcher 必须继续读取已证实合法的旧消息，`version:1` 不是充分的新旧标识。
- 保留旧报告读取和历史 lineage 事实；不能用最新 insight 填造过去 provenance。
- 现有 Manage-off capability 中仍允许的 resolve/document write/recovery 不得误关；request-manage-access 当前固定 403 不得误开。
- MTB/Summary refresh 可能是命令，SO polling 的 candid scope 不同；先保留行为，后经独立证明改变。
- 不启用新的 provider fallback，不切换临床 model、阈值或 report schemaVersion 来完成结构重构。
- 不改已有迁移、不清历史 R2、ledger 或患者数据，不以恢复脚本绕过当前授权。

## 6. 验证分层

每票先跑精确相关 tests。共享 contract/runtime、数据库或权限变化增加下游与 full gate；纯导出删除通过 caller closure、类型和受影响行为验证，不要求重复堆积结构测试。运行时间优化自身必须有可复现 benchmark 和隔离证明。

集成门禁以仓库当前 scripts 为准：`corepack pnpm lint`、`corepack pnpm typecheck`、`corepack pnpm test`、`corepack pnpm build`、`corepack pnpm perf:route-budgets`、`corepack pnpm security:repo-hygiene`、`corepack pnpm security:dependencies`。如拆 CI jobs，必须保持这些检查真实执行且失败可见；普通 PR 不因需要凭据的 staging browser job 合理跳过而永远失败。

环境阻塞记为 `blocked-environment`，保留命令和原因；分项替代验证要准确说明，不能改写原命令退出结果。本轮本地 lint 的 tsx IPC 限制是实例。外部模型、支付、生产数据、远程迁移和部署不包含在本包的本地实施验证中；有独立发布任务与授权时再进行。

## 7. 停止条件和下一轮

一轮结束后重扫全系统，比对 exact import edges、canonical authority、死 symbol、CI、route bytes 与 compat register。把新证据收进 task pool；没有真实消费者的优化不进入高优先队列。所有高价值可安全票完成，或预算耗尽且各已开始批次闭合，或仅剩决策/生产证据阻塞项时结束。不要为了继续工作制造新的抽象。
