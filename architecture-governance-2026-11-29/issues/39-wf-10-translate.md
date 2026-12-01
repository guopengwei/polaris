# WF-10-TRANSLATE：报告翻译请求接入 deadline 并保留衍生结果契约

Status: ready-for-agent  
Priority: P1  
Type: implementation  
Size: M（相对改动规模，不是工期承诺）  
Lane: workflow  
Blocked by: [WF-10-SO](38-wf-10-so.md), [WF-05-GA](24-wf-05-ga.md), [PL-10](59-pl-10.md)  
Baseline: `7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`

> 由 `tickets.json` 生成。执行状态以 `execution-state.json` 为准；ready-for-agent 不等于依赖已合并。按 [执行协议](../AGENT_RUNBOOK.md) 在独立 worktree 完成整票闭环。

## 问题与证据

模型默认值与非stream请求的deadline/error机制分散；不同provider能力和已固定model的旧job不能在结构治理中混成一套语义。

- support-ai-report-translation.server.ts:125-127两家族共同generateContent请求
- 同文件:280-296,405-423分别校验Guideline/SO derivative

## 选定设计

两个报告翻译caller使用共同非stream deadline机制；这是同步用户请求的衍生结果，不新增durable LLM job。

### 备选与复杂度

- 把SDK统一成一个万能provider或恢复auto fallback：改变能力/许可语义，拒绝。
- 共享明确同语义的model authority/deadline机制，逐能力真实迁移，采用。

## 独占写范围

- `app/lib/services/support-ai-report-translation.server.ts`
- `tests/support-ai-report-translation-deadline.test.ts`

### 固定基线中尚不存在的路径

- `tests/support-ai-report-translation-deadline.test.ts`

### 由依赖票创建的路径

- `workers/shared/gemini-request.ts`

### 只读契约与调用者

- `app/lib/i18n/translated-derivative.ts`
- `app/routes/api/support.translate-ai-report.ts`
- `workers/shared/gemini-request.ts`
- `workers/shared/llm-cache.ts`
- `tests/llm-cache.test.ts`
- `tests/i18n-translated-derivative.test.ts`
- `tests/guideline-report.test.ts`
- `tests/second-opinion-report.test.ts`

### Scope 说明与有条件扩展

无。

新增或扩大的写范围必须先登记精确路径与锁冲突；不得把上述清单解释为无限制重写对应目录。

## Caller inventory

- `app/lib/services/support-ai-report-translation.server.ts`：migration: 本票真实实现/调用边界；不新增长期并行实现

## 行为基线

- SO/Guideline严格结构与语言检查、source artifact fingerprint、cache TTL/version保持。
- 失败不覆盖原始artifact，不缓存失败，不给同步翻译杜撰queue retry/billing owner。

## 实施步骤

1. 在PL-10 cache生命周期修复后迁移共同provider request到helper，保留两个family解析/验证路径。
2. 采用有界HTTP请求预算，abort cleanup与safe diagnostics遵循已验证helper；不改processor配置。
3. 补超时无cache-write、原artifact未改、下一请求可重新翻译，以及两个family成功结果的fixture。

## 验收

- 同一翻译request机制真实服务两个family，abort时timer与IO清理。
- cache失败/初始化重试与derivative identity保持；没有译文成为canonical clinical source。

## 删除清单与退出条件

- 删除本文件已替代request构造/超时副本；保留两家族内容校验与缓存策略。

## 测试与验证

### 已存在的测试

- `tests/llm-cache.test.ts`
- `tests/i18n-translated-derivative.test.ts`
- `tests/guideline-report.test.ts`
- `tests/second-opinion-report.test.ts`

### 计划新增的测试（本包尚未实现）

- `tests/support-ai-report-translation-deadline.test.ts`

### 执行要求

- pnpm test -- tests/llm-cache.test.ts tests/i18n-translated-derivative.test.ts tests/guideline-report.test.ts tests/second-opinion-report.test.ts
- 完成本票fixture后：pnpm test -- tests/support-ai-report-translation-deadline.test.ts
- pnpm typecheck

删除的测试不能再留在迁移后验证命令中；先运行旧基线，再对替代的真实生产 seam 运行新验证。相关测试通过后，按影响范围运行集成门禁。

## 协调与不变量

- 在独立 worktree 分支工作；每个完整迁移闭环独立 Conventional Commit。
- 只改变本工单列出的行为；不改变临床阈值、支付政策、鉴权与历史 artifact 权利。
- 先扫描新旧实现全部调用方（含动态 import、queue/HTTP/cron、tests/scripts），实现—迁移—删除—独立复审—验证—更新 ADR/进度。
- 先运行相关现存测试；新增测试覆盖具体未知风险，不写只复述实现的测试。
- 完成前迁移全部范围内调用方，禁止新增长期 forwarding barrel 或用永久 feature flag 维持双写。

## 决策门

无产品/破坏性决策阻塞；按既有行为完成。若出现新的语义改变，记录明确问题，不擅自扩大范围。

## 回滚

- 同步翻译adapter单提交回退，无历史artifact/cache格式迁移。

## 完成交付

完整 Conventional Commit、caller/deletion manifest、实际验证记录和独立 review；提交 `results/WF-10-TRANSLATE.md`，使用 [结果模板](../templates/TICKET_RESULT.md)。由集成者更新执行状态。

## Comments

<!-- comments below this line are preserved by render -->

实施与验证记录见[工单结果](../results/WF-10-TRANSLATE.md)。
