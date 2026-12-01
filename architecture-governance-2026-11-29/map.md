# Polaris architecture governance map

## Notes

固定基线`7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`；产品single-context领域与19部署目标保留。当前交付为系统审查、目标架构和61票实施设计，非产品重构执行结果。主入口为 [README](README.md)。

全量AST/配置/schema盘点在evidence；人工沿真实caller/持久化边界审查，详细三线发现见supplemental。正式分诊采用仓库ready-for-agent/needs-info；执行状态单独在execution-state.json，不把wayfinding讨论状态混作实现完成。

## Decisions-so-far

- [目标架构](TARGET_ARCHITECTURE.md)：模块逻辑owner与依赖方向清晰，保留既有深模块；不重写部署或引入万能框架。
- [八份ADR](adrs/README.md)：family contract、snapshot publication、runtime机械机制、config/logging、UI生命周期、兼容删除和CI约束分别有理由与退出门。
- [批次计划](EXECUTION_PLAN.md)：首批SEC-01、PL-03、FE-04A；65条依赖、精确文件锁；Engine提取先等canonical logging完成。
- [验证](VALIDATION.md)：固定CI的完整tests已通过，但route budgets失败；本地复现主要故障与audit匹配。测试绿色不当作全门禁绿色。
- [工单索引](TICKET_INDEX.md)：58票规格就绪但仍需工程前置，3票等待明确证据/决定。每票必须迁移真实caller并删除旧实现。

## Fog

生产存量与部署管理设置未访问；缺失manifest的恢复策略、legacy billing units、Summary无浏览器恢复尚未形成完整可执行行为契约。具体缺失证据与负责角色见 [BACKLOG](BACKLOG.md)。这些不会阻塞独立已定义的工作。

## Next frontier

由集成者在最新验证SHA调用package.py next，分配三个独立worktree，按每票结果更新execution-state。完成新一轮后重扫架构与caller；新证据进入任务池，不重复创建已消除的抽象。
