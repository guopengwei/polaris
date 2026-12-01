# Package 工具与执行协议独立复审

审阅范围：主包 `tools/package.py`、`AGENT_RUNBOOK.md`、`templates/TICKET_RESULT.md`；同时核对主报告 R07/R09 与 TARGET_ARCHITECTURE §2.5。只读审阅，未执行任务领取、工具测试、应用修改或 root artifact 修改。此记录中的行号对应根代理开始修正前的工具快照；根代理已确认将实施下述四类主要修正，最终结果待其修正后重验。

## 结论

核心分工正确：`tickets.json` 拥有计划，`execution-state.json` 拥有执行状态，结果分票写入；`next` 不领取、不改源码、不调用 shell/network。当前代码也正确地把 **分诊 ready** 与 **依赖 done** 分开，并检查新增测试必须列入写范围。交付前需要补足生成文档一致性、写路径约束、完成证据与持锁生命周期这四个约束，避免规则只存在于 prose。

## 主要发现与最小修正

### PKG-01：生成 issue 的内容漂移没有被 validate 拒绝

**位置：** `package.py:109-113`。

目前只检查 spec 存在及包含 `Status: <triage>`。若在 `tickets.json` 修改 implementation、acceptance、scope、tests 或 decision gate，只要 triage 未变，旧 issue 仍能通过 validate；agent 会按陈旧步骤实施，与 SSOT 承诺相反。

**最小修法：** 对生成正文使用与 `render` 同一纯 renderer，比较完整预期正文；comments marker 以下保留原评论，或只比较 marker 以上生成区。对 TICKET_INDEX、DEPENDENCIES 和 conflicts 使用同样的生成内容一致性原则。`validate/next` 报错要求 render，不能在 validate 中偷偷覆写。

**验收含义：** 改 JSON 任一实施/验收/锁字段而不 render 必须失败；只追加允许的 comments 不应失败；再次 render 后通过。

### PKG-02：render 的写目标未被限制在生成文件目录

**位置：** `package.py:202-207,280-284`。

`ROOT / t['spec_path']` 直接写入，render 前仅做 cycle check。`spec_path` 没有相对目录/命名/唯一性限制，错误的绝对路径或 `../` 可以把“只生成包内文档”变成包外写入；两个票声明相同路径还会后写覆盖前写。未知 dependency/缺字段也可能在写了一部分 issues 后才报错。

**最小修法：** 任何写入前做纯结构 preflight：必需字段/类型、唯一 ID、已知依赖、无环、唯一且规范的 `issues/<ordinal>-<id>.md` 目标。解析后的目标必须位于包的 issues 目录内。结果路径同样限制为 `results/<ID>.md`，不能让任意现有文件充当 done result。preflight 完成后再写生成物。

**额外精确路径约束：** scope 的字符串集合运算要求 canonical POSIX spelling；拒绝 `./`、重复 `/`、空路径、尾 `/`、绝对路径、`..` 和 glob。否则两个“新路径”如 `app/new.ts` / `app/./new.ts` 指向同一文件，却不会产生 write/write intersection。对 new/dependency-created 分类同样应用规则。

### PKG-03：done 的独立复审与依赖整合证据不完整

**位置：** `package.py:119-131`；Runbook §1、§3、§4；结果模板没有 integrated SHA。

当前要求 commits/result/reviewer/acceptance_evidence 非空，但未要求 owner 非空。`owner:null`、`reviewer:'agent-b'` 会通过“不等于作者”的判断。另一个缺口是：一个 ticket 在独立 worktree 已提交不等于其代码已进入下一票的 integration base；`next` 只认 dependency state `done`。

**最小修法：** done 必须有非空 owner、不同的非空 reviewer、非空 commit SHA 列表、受限且存在的 result、acceptance evidence，并要求 `integrated_sha`。Runbook 明确：独立 review/commit 可先完成，只有集成者合并并记录验证后的 integration SHA 才将状态改为 done、释放锁和开放下游。保留工具不能自行证明 review 内容质量的诚实边界。

结果模板建议同时记录执行者完成 commit 与集成 SHA，避免把尚未合并的 worktree SHA 当作可用前置。decision evidence 和原决定理由继续留在状态/ADR；批准后由集成者明确修订分诊，不自动因依赖完成批准行为改变。

### PKG-04：needs-rework / blocked 状态会意外释放已持有文件锁

**位置：** `package.py:242-268`。

当前 held 集合仅包含 in-progress/review。Review 退回 needs-rework 或已开工票转 blocked-environment 时，代码/worktree 可能仍在，调度器却会把它的写路径分给另一张票。此外 validate 没有拒绝当前已经同时持锁的两个票发生 write/write 重叠，只在选择新票时阻挡后续冲突。

**最小修法：** 执行状态明确保存 `locks_held`，由单一集成者维护；状态改为 needs-rework/blocked 不隐式解锁。validate 对所有实际持锁票检测重叠；next 排除其他 ticket 的 held locks，恢复原 owner 的 needs-rework 时不与自己的锁冲突。释放只发生在已集成 done，或有说明的停工/放弃并确认无后续编辑时。

`next` 继续只给 dry-run 建议，不自动 claim。已有代码对写/读交集只发审查提醒是合理选择，Runbook 已明确这些交集仍需人工语义复核。

## 小型一致性修正

1. **Runbook §1 字段名不匹配。** 第18行写 `new_paths`，实际工具使用 `scope.write` + `scope.new_at_baseline` / `scope.dependency_created`。修改说明，要求所有新增测试也同时进入 write；不能只登记“新文件分类”而漏掉锁。
2. **dependency-created 不能仅凭字符串自报。** 对每条此类路径，验证 depends_on 的传递闭包里确有生产者声明该路径为 write/new；否则可能在创建票完成前派发引用不存在文件的下游票。分类不得与 tracked baseline 自相矛盾。
3. **`--limit` 含义需明确。** 当前为“额外最多推荐 N 张”，不减 active 数量；默认三个执行者已有两个活跃时仍会推荐三张。可改为剩余 slot 上限，或明确这是额外候选数、集成者另行控制总并发，避免文档把它理解成容量管理。
4. **基础 schema 验证应先于使用。** 现在在 REQUIRED 检查前调用 `t['id']`/cycle_check，嵌套 scope/tests/state 也直接索引。输入错误应形成可读 validation errors，而不是 KeyError 或部分 render；不需要新 JSON schema 框架，少量类型/必需字段 preflight 足够。

## 已满足的调度与 SSOT 设计

- `next` 先 validate，再检查 triage、decision evidence、每个 dependency 的 done、以及当前/本批写集合；**没有把 ready-for-agent 当成依赖已完成**。
- `next` 返回 `dry_run:true`，函数没有 worktree/git/network/shell/claim 操作；validate 也仅只读。render 的文档写入是已声明行为，PKG-02 要求让边界真正可执行。
- 新测试必须不存在于固定 baseline 且必须列入 write scope；existing tests 可用 `--repo` 核对实际文件。
- `conflicts.json` 会与重新计算结果比较；类型和新旧源码的 caller closure 保留给每票结果，不把路径交集误当完整语义分析。
- Runbook 明确独立 reviewer、完整迁移、删除、实际验证、Conventional Commit 和结果记录；characterization 不能伪报产品修复；环境阻塞不能改写真实退出码。

## 主报告强制更正核对

| 项目 | 当前结果 |
| --- | --- |
| REVIEW R07：MTB POST 入队推进 | 已明确保留 |
| REVIEW R07：Summary ensure snapshot + request/queued dispatch | 已明确写出，要求无浏览器恢复证明后再分离 |
| REVIEW R07：Support SO candid scope 与较窄 API 不等价 | 已明确写出，不允许直接换 endpoint |
| REVIEW R09：60 条 static imports 不是 browser runtime fan-out | 已修正；AST再核实为60条static边、60个不同目标，含server边 |
| TARGET §2.5：Summary/MTB callback、SO观察范围、独立SSE | 已包含三个保护点与独立证明门 |

§2.5 的“统一可见性”可进一步精确为“统一调度机制，按经验证的领域契约选择 hidden/offline 策略”。FE-01B 已说明 Summary 在恢复对等证明前保持原命令性 cadence，目标架构不要被理解为立即暂停所有 hidden command。

根代理已确认将实施 PKG-01～04 的修复。此复审不把尚未完成的修复或工具测试写成已通过；最终交付前应再次检查修正版脚本与正式组装目录。
