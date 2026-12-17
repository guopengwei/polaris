# 进度与完成证据

## 2026-11-30 上线验证

61 张工单已完成。SEC-01 升级 Better Auth 与 gaxios 后，生产依赖审计为零。迁移 0095 保留旧 issuer 键并添加 provider 键，允许新旧版本同时读取账户。发布工单、暂存与生产环境的实际部署状态及线上验证见[发布记录](../docs/validation/architecture-governance-release-2026-11-30.md)。

## 2026-11-30 初次本地实施

集成分支为 `codex/architecture-governance`。61 张工单中，60 张已完成并通过独立复审。[执行台账](execution-state.json)列出每票的分支、提交、复审者和验收证据。

[SEC-01](results/SEC-01.md) 仍处于 blocked-decision。兼容的依赖补丁已合入。Better Auth 1.7.7 的身份映射在本地通过了旧账户登录、新账户注册、重复键识别和回滚测试。上线前需要盘点已部署的 (providerId, accountId) 键及对应账户归属，并协调数据库和应用的切换。当前生产依赖审计在 Better Auth 1.7.1 上仍报告 1 个 critical 和 1 个 high。

| 用户决定 | 实施记录 |
| --- | --- |
| 每个 credit 为 100 美分，免费试用为 200 credits | [PL-02B](results/PL-02B.md) |
| 缺少历史来源清单的已接受任务继续执行，来源明确为未知；新任务固定精确来源 | [WF-13-B](results/WF-13-B.md) |
| Summary 异常派发支持后台恢复；照护者的 Second Opinion 轮询能感知 candid 文本变化并校验权限 | [FE-01D](results/FE-01D.md) |
| Better Auth 账户迁移先本地设计、演练并验证回滚 | [SEC-01](results/SEC-01.md) |

六组原始路由预算均已通过。Drizzle 与迁移后数据库各含 128 张表，54 个触发器通过校验。6 项原有约束差异已单独登记。[路由预算](results/FE-11B.md) · [数据库一致性](results/PL-11.md)

### 最终本地验证

| 门禁 | 结果 |
| --- | --- |
| Vitest 全量 | 3,500 个用例通过，3 个既有跳过；559 个文件通过，2 个跳过 |
| lint 与生产构建 | 配置生成一致性、Biome、国际化、架构检查、模块大小、TypeScript 与 Workers 构建通过 |
| 路由 JavaScript gzip | Assistant 219.8 KiB，public 189.6，patient 216.6，caregiver 217.5，report 206.4，admin 219.7；原预算全部通过 |
| D1 与仓库卫生 | 写入规则、schema parity 与仓库卫生检查通过 |
| 生产依赖审计 | 原 high 门槛仍返回 1；Better Auth 有 1 个 high 和 1 个 critical 匹配 |
| 工单一致性 | 全部 61 张均有结果。60 张已完成工单的集成提交均在本地集成分支历史中 |

产品提交为 `d9bc390c`，精确来源用例在 `4ab017c9` 纳入 D1 测试项目；该用例与项目发现一致性均再次通过。本地 PDF Worker 使用已安装 workerd 支持的 2026-08-27 兼容日期完成混合文字渲染测试。生产配置日期 2026-09-03 需要更新的 runtime 才能作同日期验证。[WF-14 验证](results/WF-14.md)

## 固定基线与规划包交付范围

- [x] 从 GitHub 读取仓库、最新提交、PR 与固定基线 CI。
- [x] 在固定提交创建隔离 worktree；产品源码保持原样。
- [x] 阅读 AGENTS.md、领域词汇、当前产品/架构/存储/运行文档。
- [x] 全量生产 TypeScript AST 依赖、模块规模、schema 与技术栈盘点。
- [x] 前端、异步业务、平台三条独立审查线并行执行。
- [x] 固定依赖安装、重点测试、构建、类型检查与现有静态门禁验证。
- [x] 统一目标架构和8份ADR草案。
- [x] 每个问题映射闭环实施工单；生成61票、65条依赖与精确文件锁清单。
- [x] 三条审查线独立复核内容、路径、验收、删除顺序和可调度性，全部意见闭合。
- [x] 生成文件校验清单、验证压缩包完整性并打包交付。

## 基线结论

固定提交的 GitHub CI：490 个测试文件通过、2 个跳过；3,247 个用例通过、3 个跳过。lint、test、build 通过；性能预算失败，后续安全检查跳过。来源为 run `44543498892` / job `135627768688`，不是别的提交的绿色结果。

本地重点测试：6 文件、18 用例通过；typecheck 与 production build 通过；D1 写模型、模块规模、仓库卫生、国际化扫描与词典覆盖检查通过。`pnpm lint` 的合成命令在 tsx CLI 创建 IPC socket 时被本环境拒绝（EPERM）；改用不创建该 socket 的 `node --import tsx scripts/i18n/audit-locale-coverage.ts` 以及剩余子门禁分别通过。没有将这次分项结果称为原始 lint 命令通过。

本地路由预算失败，与固定提交 CI 同类；详细数值见后续 `VALIDATION.md`。未运行远程 D1、生产/预发布部署、付费模型、真实患者数据或浏览器 E2E。最新远程主分支状态不是生产部署证明。

## 工作批次

1. `docs: record pinned Polaris architecture baseline`：固定证据与只读扫描工具。
2. `b7f0cc1`：目标架构、8份ADR、61张闭环工单和执行协议已完成；计划状态仍为58个todo、3个blocked-decision。
3. 独立复审和包校验已完成，最终交付清单与压缩包已生成并验证。

## 最终计划质量核验

`package.py validate`通过：61票、65条依赖、139对写冲突、166个唯一现存测试引用；无依赖环、无未声明未来路径、无删除后必需消费者、无无序删除/使用、无生成文档漂移。两个JSON Schema与源JSON通过Draft202012验证。独立Agent运行12个只读内存负例探针，确认路径、状态、锁和完成证据防护有效。

前端16个选定设计及6组备选逐字符串比对通过；WF原始29票的核心语义、迁移/删除和测试阶段说明已保留。PL-01的runtime生成接线、PL-03/04A旧日志删除、WF-04-PUB在PL-04A之后进行均已纳入。三份最终独立复审均为pass，记录见independent-review。

以上记录对应规划包交付时的状态。后续代码实施、独立复审与验证见[执行台账](execution-state.json)及[逐票结果](results/README.md)。
