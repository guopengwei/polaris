# 架构盘点、重复实现、技术方案与规范偏离

基线：`7e092c5`。`REVIEW.md` 是审查结论；本文件是分类索引。数字来自本包的 AST/配置扫描，业务判断来自真实调用方和当前系统文档。生成的 JSON 是审查快照，不能作为将来运行环境配置的新权威。

## 1. 十二个检查面覆盖

| 检查面 | 已检查的主要入口 | 主要发现/保留项 | 工单族 |
| --- | --- | --- | --- |
| UI 与设计系统 | root/layout、ui primitives、table、report workspace、upload、trial results、app.css | 布局/语义职责混合；重复HTML primitives；保留mobile/virtual/TanStack不同职责 | FE |
| 业务与领域模型 | CONTEXT、Patient Snapshot、Case Refresh、Needs attention、Trial/Report families | snapshot发布重复、query/command环、旧trial编排；保留临床术语/排序/未知证据规则 | WF |
| API 与数据契约 | routes.ts、API handlers、shared queues、report types/schema/serialize | 结构重复、phase定义未接线；wire defaults与历史codec必须保留 | WF/FE/PL |
| 状态与数据流 | React loader/fetcher、feature query、SSE/polling、canonical job/owner projections | completion重复、polling side effects、scope取消；不新增全局store | FE/WF |
| 访问与缓存 | Drizzle schema/services、raw SQL guards、R2 checkpoints、LLM/registry/translation caches | schema环、translation rejected-promise cache；D1/R2 durable与可丢cache区别 | PL/WF |
| 配置与环境 | manifest/schema/check/generate/push、WorkerEnv、Wrangler、billing config | manifest自校验失败、optional漂移、单位猜测、0额度冲突 | PL |
| 错误与重试 | error boundaries、provider errors/deadlines、queue budgets、D1 retry | 安全错误与显示策略分叉；不同retry预算不能统一常量 | FE/WF/PL |
| 日志与观测 | App/Worker logger/redactor、metrics/analytics、error-reporting | 已复现redaction差异；保留durable audit与runtime log区别 | PL |
| 权限与认证 | Better Auth、auth guard、Patient Workspace capability、support/access | canonical policy已有；死导出与展示重算；依赖安全公告需适用性判断 | PL/SEC |
| 命名、目录、边界 | 全量AST、routes、services、workers、schema | 2静态值SCC+1动态snapshot SCC；目录搬迁必须改善职责 | PL/WF |
| 工具与基础设施 | concurrency、URL/navigation、SDK adapters、PDF render、env scripts | 有死wrapper和重复mechanism；保留真实capability adapters | FE/WF/PL |
| 测试、构建、工具链 | Vitest/fixtures、E2E、Biome/tsc、CI/release、route budgets、audit | 当前性能/依赖门禁失败；tests部分消费旧入口；runtime版本分裂 | FE/PL/SEC |

## 2. 真实重复与保留的多样性

| ID | 同语义候选 | 当前真实消费者 | 选择 | 删除或保留的证明 |
| --- | --- | --- | --- | --- |
| DUP-01 | App/Worker redactor | 两套logger、error reporter | 一份纯安全策略 | 相同synthetic事件输出等价；删除两套regex/key表 |
| DUP-02 | App/Worker log emitter | auth、services、Workers、ops | 单一安全envelope/sink，runtime adapter | caller inventory闭合，旧emit逻辑和裸console移出生产 |
| DUP-03 | env定义与脚本parse副本 | env check/generate/secret mapping/runtime | 现有manifest扩展为定义，派生校验 | 可选/单位/default tests；binding仍由Wrangler拥有 |
| DUP-04 | billing配置读取/单位猜测 | public env、credits、Stripe | 明确per-credit读取结果 | 先验证实际环境单位，禁止修改历史账务 |
| DUP-05 | snapshot update/ensure发布 | app reader、Workers、cron | 单一publication workflow | CAS/metadata/source manifest fixtures；删重复SQL |
| DUP-06 | Needs attention混合barrel | refresh/legacy resolver/query routes | query与command单向 | exact cycle边消失，幂等phase receipt不变 |
| DUP-07 | test-only matchTrials | 旧engine tests | 移fixture到真实phase runner | 全仓和导出入口闭合后删除旧编排 |
| DUP-08 | phase forwarding wrappers | phase runner | 真实phase逻辑与guard归属 | 消除“新模块再委派回旧Engine”；保留key/index校验 |
| DUP-09 | SO/GA types+provider schema+serializer | Worker/UI/PDF/translation | 每家族一个结构源 | strict/legacy不同语义保留；类型与provider投影parity |
| DUP-10 | 未接线job metadata | definitions自测，workloads自有规则 | 使用真实producer契约；删闲置字段 | 新任务validation接实际入口；历史phase不能盲收紧 |
| DUP-11 | canonical lifecycle机械代码 | SO、GA、MTB、DS、AI、Trial | 现有llm_jobs深模块逐家族迁移 | 每票实际迁caller并删mechanical重复；legacy单列 |
| DUP-12 | provider模型/deadline/error构造 | 各生成家族 | 共享policy和机制 | 不改变auto fail-closed；不同能力接口保留 |
| DUP-13 | ClinicalTrials.gov transport/decode | Engine与candidate source | 共享有界transport/基础decode | 两种版本化domain mapping/ranking保持不同 |
| DUP-14 | document并发helper/attempt finalization | normal ingest与recovery | 复用已存在strict helper、按attempt所有权封装finalization | 类型发布已共用writeLatestDocumentType这一SQL权威，不为日志/message差异再造抽象；保留config clamp和来源审批语义 |
| DUP-15 | React PDF templates | 模板tests | 正式PDFKit作为唯一生产renderer | 真renderer Unicode/分页/链接fixture通过后删孤立代码/直接依赖 |
| DUP-16 | generic query unused helpers | documents唯一有用consumer | 局部query/cache模型 | 删除无消费smart mutation/infinite/prefetch导出 |
| DUP-17 | polling scheduler | attention、docs、trial、report、summary | 一份机械lifecycle，各资源adapter | summary/MTB有命令副作用，先保持callback；SSE独立 |
| DUP-18 | fetcher response effect | patient/support/proxy reports | 既有consume-once机制 | 相同response不重复toast/revalidate；新响应可消费 |
| DUP-19 | URL/tab/breadcrumb映射 | workspace/nav/mobile | app/lib/routes +一个presentation映射 | 既有URL/query/persona能力不变 |
| DUP-20 | table/Animated伪包装 | research等页面 | HTML primitive复用 | 不强行合并TanStack、virtual与mobile列表 |

### 不应列为“重复删除”的机制

- `llm_jobs` 的执行状态与 artifact/currentness/presentation 状态具有不同意义。
- 旧 payload 的恢复适配、历史 report reader、rollback contract 不能以“7天已过”或“无新写”直接删除。
- Patient Workspace request adapter 和 actor-aware adapter 处理不同认证与HTTP上下文。
- Document snapshot-pending recovery 与 dirty patient-head recovery 是不同输入。
- Google generation/files/Live、AI SDK streaming、显式 OpenAI-compatible transport 具有不同能力；auto 不允许悄悄换processor。
- Registry公共缓存、patient assessment缓存、translation缓存、durable R2 checkpoint分别有不同key、TTL与丢失语义。
- Rule定义、数据库形状、append-only迁移历史、trigger行为分别有权威；它们之间需要一致性验证，不是删除到只剩一个文件。

## 3. 技术方案盘点

版本为本轮 frozen lock 安装实际解析值，**不是建议升级目标**。完整依赖与生产import消费者见 `evidence/installed-versions.json`、`evidence/external_usage.json`。

| 能力 | 当前技术 | 保留/收敛方向 |
| --- | --- | --- |
| Web runtime | React 19.3.1、React Router 7.18.2、Cloudflare Workers | 保留；route仅做授权/传输与页面组合 |
| Build | Vite 7.3.6、Cloudflare Vite plugin、TypeScript 5.9.3 | 保留；修实际bundle，版本安全补丁独立验证 |
| Data | Drizzle 0.45.4、D1 SQL、R2、KV | 不引入新ORM/数据层；结构与迁移parity |
| Auth | Better Auth 1.7.1 | 保留产品认证契约；SEC-01做最小兼容安全升级 |
| Validation | Zod 4.6.7 | 作为runtime contract来源，避免type/schema手写并行 |
| Client query | React Router loader/fetcher + TanStack Query 5.104.3 | 不全局替换；每个资源只保留一个必要owner |
| UI | Radix、Tailwind、cva、Lucide、TanStack Table | 保留既有系统；清自有重复primitives和无意义包装 |
| I18n | typed TS字典、server dictionary、context、meta helper | 保留当前SSR模式；修safe fallback和unused loader |
| AI generation | @google/genai 2.28.0 | 保留Google能力；model/credential/deadline policy收敛 |
| AI streaming | ai 7.0.142 + @ai-sdk/google 4.0.98 | chat streamText独立能力，不能按依赖数量删除 |
| Explicit alternate transport | openai 7.34.0 | 只保留明确配置的调用能力；无自动跨provider回退 |
| PDF production | @react-pdf/pdfkit 4.1.0、textkit 6.4.2、自有font adapter | 唯一生产render路径，保留Unicode/Workers兼容 |
| PDF孤立模板 | @react-pdf/renderer 4.9.0、font直接依赖 | 真实入口查证后迁tests并删unused直接依赖 |
| Test | Vitest 4.1.11、jsdom 30.0.1、sql.js 1.13.0、Playwright | 分环境/隔离fixture；保留真实关键接口与E2E |
| Style/CI | Biome 2.5.11、Conventional Commits、现有quality scripts | 扩展AST/contract门禁；修defaultBranch和验证分裂 |

## 4. 规范偏离登记

| 用户要求 | 当前偏离 | 可验证收敛指标 |
| --- | --- | --- |
| Single Source of Truth | 配置单位/required、schema/结构/phase、snapshot重复路径 | 每概念owner与canonical writer/reader；派生数据有来源 |
| Canonical Implementation | test-only编排/PDF、query helpers、logger副本 | 调用方迁移后旧symbol与直接依赖为0 |
| Deep Modules | 巨型Engine外包浅phase、route混合业务+UI | 删除包装不会失去复杂性封装；公开接口更稳定 |
| High Cohesion/Low Coupling | 确认值环、UI跨route依赖、schema反向barrel | exact-edge ratchet下降；无新循环/越层 |
| Locality of Change | 同一报告字段/工作区tab需多点同步 | 新字段/状态在owner处定义，其他视图派生 |
| Deletion over Accumulation | 旧代码仅靠旧tests继续存在 | 每票deletion manifest清零或有真实兼容证据 |
| Enforceable Architecture | 只有格式/文本/尺寸门禁 | 类型、AST、负例fixture、contract、CI均有执行入口 |

## 5. 数据和调用图文件

- `evidence/files.json`：1,072 个参与图分析的生产/配置/类型文件，含exports、lines、hash。
- `evidence/edges.json`：值/类型/动态import record及行号。
- `evidence/cycles.json`：静态值、含动态、含类型三种SCC，不混淆风险。
- `evidence/group_dependencies.json`：目录级边的聚合；目录名不是领域边界。
- `evidence/unresolved.json`：图未纳入的生成route types/Markdown/CSS；不是失败import清单。
- `evidence/schemas.json`、`evidence/state-ownership.json`：全表声明及拟议职责。
- `evidence/worker-topology.json`：19目标、56环境声明，含services/queues/cron/binding names。
- `evidence/external_usage.json`：外部包的production value/type使用。
- `evidence/bundle-contributors.json`：本地build的initial route实际gzip贡献；6类路由共同39assets约179.8KiB。trial结果chunk不在这6条initial chain，不能把locale import当已证明公共超限根因。

这些证据供每票开始时重扫和diff。已经改变的代码不能沿用旧行号当作验收；由集成Agent固定新的 SHA 并记录差异。
