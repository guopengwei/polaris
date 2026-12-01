# 可复制的 Agent 启动指令

```text
在独立 Git worktree 中完成 Polaris 工单 <TICKET_ID>。
计划包路径：.scratch/architecture-governance-2026-11-29
实际整合基线：<VERIFIED_SHA>

先读 AGENTS.md、CONTEXT.md、docs/README.md、本包 AGENT_RUNBOOK.md、
对应 issues 文档与 ADR。通过 execution-state.json 确认依赖完成、
decision gate 已关闭、文件锁已分配；ready-for-agent 不等于依赖已完成。

重扫生产 caller 和外部入口，运行现有基线，按票完成真实 caller 迁移、
删除旧实现、独立复审、相关验证和防回归约束。不要只建新抽象；
不要更改其他 Agent 的文件、临床策略、价格、权限、历史数据或部署。

共享路径需要先由集成者登记 scope amendment；有产品/破坏性决策
时记录准确待确认问题并继续其他独立已授权工作。

交付一批闭合的 Conventional Commit，以及 results/<TICKET_ID>.md。
结果必须列起止 SHA、caller/deletion manifest、实际验证结果、reviewer
与回滚方法。不要在没有证据时声称生产状态已验证。
```
