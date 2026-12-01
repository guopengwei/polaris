# 独立复审：Workflow 工单、总报告与架构扫描器

审查基线：`7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`。复审者：platform reviewer。日期：2026-11-30。

范围：`review-notes/workflows/findings.md`、`tickets.json` 的 WF-01 至 WF-14，以及 `.scratch/architecture-governance-2026-11-29/REVIEW.md` 和 `tools/scan-architecture.mjs`。只读产品源码，未访问生产资源、未调用模型/支付、未运行全套测试。以下结论区分已证实错误、工单执行风险与扫描方法限制。

## 1. 总体结论

目标架构及大多数迁移边界成立。报告正确保留了 durable intent、execution fence、lease、旧 artifact reader、临床政策及多种 provider 能力，也没有把行数或目录双向引用直接等同于故障。需要修正的重点是一个真实扫描遗漏、一项错误的“不可达”判断、两处容易误导执行者的约束措辞，以及 strict queue 校验的先决条件。WF-08 需要成为明确的 epic 或拆为可执行子票。

已发送 root 的修正中，扫描入口分类与 REVIEW 的 D1/provider 措辞已在复审期间看到更新。Workflow 原始 notes 中的 OpenRouter 断言尚需由包的整合者修正；本复审没有代替 owner 修改候选文档。

## 2. 已证实的扫描口径错误：真实 route 被当作测试排除

**证据：**

- `app/routes.ts:362` 注册 `notifications/test` 到 `routes/api/notifications.test.ts`。
- 该文件有 62 行真实生产 action/loader，POST 调用 `queueTestEmailForUser`，并执行 `requireUser`。
- `vitest.config.ts:45` 特意排除了 `**/app/routes/**/*.test.ts`。
- 原扫描器按 `.test.ts/.spec.ts` 后缀排除 app/workers 生产文件，也把该 route 加进 test_files。

**影响：**原数字 1,065 个生产 TS/TSX、380,021 行、179 route modules、5,752 内部导入边低估了基线。这个遗漏不改变 SCC 的主要结论，但说明不能仅靠命名分类生产边界。

**已看到的修复：**扫描器先从 `app/routes.ts` AST 收集 route module，再把注册 route 从 test-suffix 分类中排除。更新后的报告为 **1,066 个生产 TS/TSX、380,083 行、180 route modules、5,756 内部边（5,028 static、71 dynamic、657 type）**。建议保留 `registered_routes_with_test_suffix` 证据字段，避免未来 regression。

## 3. 已证实的错误断言：OpenRouter headers 分支并非不可达

`workflows/findings.md` 的 BE-F09，以及 WF-10 的 evidence/implementation 将 `resolveOpenAiDefaultHeaders` 的 OpenRouter 分支描述为不可达。

实际代码在 `workers/lib/genai/config.ts` 使用两种不同判断：

- `:54`：`new URL(baseUrl).hostname.toLowerCase() === "openrouter.ai"` 时拒绝配置。
- `:93`：`baseUrl.includes("openrouter.ai")` 时添加 `HTTP-Referer`、`X-Title`。

因此非 OpenRouter hostname 的 URL，只要 path/query 含这个字符串，也会进入 headers 分支。实际函数的纯本地合成复现如下：

```ts
resolveGenaiConfig({
  OPENAI_API_KEY: "synthetic-key",
  OPENAI_BASE_URL: "https://example.invalid/openrouter.ai",
  GENAI_PROVIDER_MODE: "openai",
});
// openAi.defaultHeaders === {
//   "HTTP-Referer": "https://polaris.dpath.ai",
//   "X-Title": "Polaris Gemini Fallback"
// }
```

对照输入 `https://example.invalid/api` 不产生 defaultHeaders，`https://openrouter.ai/api/v1` 返回 `openAi: null`。验证直接 import 真实 `.ts` 模块，没有网络请求或真实 key。

**修正建议：**将 finding 改为“provider URL 识别策略不一致，且默认 URL/文案遗留”；不要以“死代码”证明为由直接删除行为。若确认现行配置没有需要的 metadata caller，可在显式契约测试后删除该部分。这个复现不证明允许了 OpenRouter 实际 processor，也不是数据泄露证据。

另外，`config.ts:82–86` 明确让 legacy `auto` 归到 Google fail-closed。REVIEW R10 原“OpenAI-compatible provider fallback”容易误导为保留自动跨 processor fallback；已看到 root 将其改为显式配置 transport 并说明不得恢复自动 fallback。

## 4. D1 约束措辞

REVIEW 不变量 4 原文“禁止 application transaction/D1 batch 的仓库规则及 credit ledger trigger 例外”容易令 coding agent 把 credit ledger 视为应用 transaction/batch 的例外。

数据库 trigger 保证单条 statement 的余额原子性，并不意味着应用账务代码获准 transaction/batch。已看到 root 将其修正为“所有业务路径继续遵守禁止 application transaction/D1 batch；credit ledger 由单条语句触发数据库 trigger，并不豁免该规则”。这消除了错误实施风险。

Workflow 工单其余 D1 条款没有要求新增事务；WF-01/WF-02/WF-07/WF-12 明确保留 CAS/fence/durable recovery。WF-01 增加有界 CAS 重试属于新运行策略，必须保持 ticket 中所写的独立 commit、dirty 保留和 typed retryable failure；不能在预算耗尽时返回旧临床上下文。建议其并发 fixture 明确覆盖“最后事实撤回时同时新增证据”的空上下文发布竞争。

## 5. 工单依赖与可执行粒度

### WF-06：strict dispatch 校验需要兼容 inventory 作为先决条件

当前 WF-06 `dependencies: []`，但范围包含 `runtime/dispatch/queues`，并要求对新 phase fail closed、为旧 phase 使用 version codec。WF-09 正负责真实兼容 producer/reader、旧消息和存量 inventory。

`workers/shared/queues.ts:80–86` 的当前消息只有 `version: 1`，`dispatchGeneration` 缺省 1；`workers/shared/llm-jobs/types.ts:14–24` 同样如此。dispatchGeneration 是 dispatch 身份，不是新旧 phase schema 的版本标记。不能假设增加 enum 就能自然区分“新的非法消息”和“仍合法的旧队列消息”。

**建议任选其一：**

1. WF-06 添加 WF-09 inventory 完成依赖，且明确远端证据未齐时不得收紧历史 dispatch parser；或
2. 将 WF-06 拆为纯定义/schema inference + 新任务 creation 校验，以及依赖 WF-09 的旧 dispatch/decoder 迁移。

已有工单文本明确“不得先套旧 registry 拒绝存量”，方向正确；依赖图需要把这个文字前置条件变成可调度约束。

### WF-08：五个家族不能作为一张 ready execution ticket

WF-08 是 XL，并在 implementation 中要求“拆子任务（Guideline→MTB→DeepSearch→AI→Trial）”，但候选 JSON 尚未实例化这些子票。其 verification 也是“各 family 现存 tests”，没有可直接执行的精确列表。

建议将 WF-08 标记 epic/non-dispatchable，并建立五张子票，每张有具体入口、旧 canonical 分支删除列表、family 语义不变量、测试文件、完整 migration commit 和回滚点。`workers/shared/llm-jobs/owner-terminalizers.ts` 等必须单写；WF-10 provider 调用点与这些 family 的 index/shared 文件重叠，应通过 exclusive resource locks 或明确依赖调度。

### 依赖图静态核验

候选 14 张 WF ticket 的 dependency ID 全部存在，DAG 无环。此结论只验证语法引用，不代表满足上述隐含业务前置条件。

## 6. 已核验且无需否定的发现

| 审查点 | 结果与边界 |
| --- | --- |
| 显式测试文件路径 | 从 WF tickets 提取 51 个完整 `tests/...test/spec...` 路径，全部在固定基线存在；没有虚构路径。未列出具体文件的 family tests 仍应在子票中补全。 |
| Trial `matchTrials` 删除候选 | 仓内生产无调用、测试继续消费的判断成立；ticket 要求先迁移真实生产 phase fixtures、保留 wrapper guards，删除边界合理。 |
| React PDF 模板退役 | 正式 PDFKit 与测试专用 renderer 路径区分正确；保留 `@react-pdf/pdfkit/textkit` 和现行字体逻辑的要求必要。不能据此删除历史 PDF artifacts。 |
| 历史兼容 | WF-09 有 writer/recovery/reader/rollback 分层和 drain/retention/外部 HTTP gate，未用 active jobs=0 作为历史 reader 的删除证明。 |
| 旧 lineage | BE-F12 明确说明 fallback 选择“当前最新”，但不声称生产已错绑；WF-13 使用单独 decision gate，处理谨慎。 |
| MTB polling | 明确它会发送 `{action:"poll"}` 并推进状态，不能当纯查询删除。 |
| Pipeline/D1 | 没有看到要求删除 attempt fence、迟到写保护、terminal immutability、ledger idempotency 的条款。 |
| 独立策略 | 不同报告家族、provider streaming/Live/files、registry mapper/transport、queue retry/provider deadline 被正确区分，没有为了形式统一粗暴合并。 |

## 7. Scanner 的剩余方法边界

这些大多是工具能力限制，不推翻已有 SCC 证据；应写进 VALIDATION/method，并避免将统计工具冒充全程序证明。

1. **HEAD 与工作区内容。** 当前 scanner 用 `git ls-files` 取文件集合、从工作树读取内容，却只记录 HEAD。对 dirty tracked tree 运行时，输出会与 HEAD 的实际 blob 不同。建议记录工作树 dirty/source digest，或交付复现命令要求从固定提交干净 worktree/archive 扫描。固定基线本次产品 tree 没有因此出现错误的证据。
2. **unresolved 包含非 TS 和生成类型。** 当前输出有 172 条未解析记录：103 条 React Router `+types`、68 条 Markdown、1 条 CSS URL。它们不是“172 个坏 import”。JSON/CSS/Markdown、生成文件、服务 binding 和队列连接本来就不属于内部 TS graph 的完整覆盖。应分 `unresolved`、`excluded-resource`、`generated-type` 或至少在方法解释中注明。
3. **边是语法 import site。** 多个 import declaration 可以构成同一 from/to pair；5,756 是导入记录数，不是独特模块依赖对。fan-in/out 使用 Set 去重，SCC 使用有向边，对此正确。语法 value import 不一定有最终运行时执行；报告已注明 tree-shaking caveat。
4. **有限动态解析。** 仅处理 StringLiteral 的 `import/require`，没有处理非字面量加载；NoSubstitutionTemplateLiteral 也未包含。框架 URL 注册、Worker service bindings、Queue/Cron 和 R2/D1 数据依赖不会自动形成 AST 边。
5. **表声明识别。** 仅识别 callee 名叫 `sqliteTable` 的直接调用，不证明别名/封装、不证明 migrated/live table 数量。报告把 128 写成 declarations 而不是 production tables 是正确的。
6. **引用存活性。** 此 scanner 不能证明某导出无 caller、无跨部署 HTTP 客户端，或已 drain。删除票还需要显式 caller scan 和兼容证据；当前工单大多已经要求这些步骤。

## 8. dependency audit 的证据口径

Root 另行提供的本地 `pnpm audit --prod --audit-level high --json` 返回 1 critical、10 high、15 moderate、3 low，共 29 条匹配记录。这是 dependency/advisory matching，不能全部写成已可利用漏洞。

在本次源码检查中，`app/lib/auth/auth.server.ts:29` 的 `options.plugins` 为空；`:276–279` 创建 serverAuth 时仅复制这份 plugins，没有注入 MagicLink。因而 root 检索的 Better Auth `GHSA-965c-763c-88jm` 需要 MagicLink + OAuth 的条件不能由本仓配置满足。这里没有独立进行攻击验证，也不推断其他 advisory 不可达。

SEC-01 应按 advisory、锁定版本、依赖路径、构建/运行时可达性、启用 feature、修复版本和回归范围逐条 triage。better-auth 下游 vitest/jsdom/undici/Vite 路径可能是打包/依赖分类问题，也可能存在实际暴露，不能仅看 `--prod` 就认定全部进入 Worker runtime。需要保留 fail-closed/security gate，并记录有依据的例外；不能简单升所有包或无期限 ignore。

## 9. 复审退出条件

整合者完成下列事项后，这组文档可以作为 agent 实施输入：

- 更新后的扫描数字与证据一致，真实 `.test.ts` route 被纳入。
- BE-F09/WF-10 移除错误“不可达”断言，保留不恢复跨 processor fallback 的约束。
- D1/trigger 约束采用无歧义表述。
- WF-06 的历史 parser 收紧有明确 inventory 依赖或独立阶段。
- WF-08 不以未拆解 XL 任务直接派发，实例化或明确 epic 状态。
- audit matching 与可利用事实分开，保留 runtime reachability 证据要求。

本复审只对所列文档和重点事实作独立核验，不声称产品已完成重构或已验证生产 backlog、患者数据、现行部署配置。
