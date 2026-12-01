# 验证记录与复现方法

审查日：2026-11-29；基线：`7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`。这里只记录已经发生的验证，不把实施票里的计划当作结果。

本地实施后的全量门禁与待办见 [PROGRESS.md](PROGRESS.md)。以下各节保留固定基线的实测结果。

## 1. 固定提交的 GitHub CI

[Run 44543498892](https://github.com/guopengwei/polaris/actions/runs/44543498892)，verify job `135627768688`，2026-11-19。

| 步骤 | 实际结果 |
| --- | --- |
| frozen pnpm install | pass |
| pnpm lint | pass（存在warning，不是零诊断） |
| pnpm test | 490 files passed / 2 skipped；3,247 tests passed / 3 skipped |
| pnpm build | pass |
| pnpm perf:route-budgets | fail；5类route超过JS gzip限制 |
| pnpm security:repo-hygiene | skipped，前序失败短路 |
| pnpm security:dependencies | skipped，前序失败短路 |
| staging-browser | skipped；不构成浏览器E2E验证 |

完整测试耗时1,158.24秒。所查近期其他 dynamic workflow success 不能替代 verify；也不能拿其他 SHA 的绿色CI替代这份结果。机器可读step结果和安全删减日志节选在 `evidence/github-baseline.json`。

## 2. 本地复验

Node `24.22.3`；通过 Corepack 使用仓库锁定的 pnpm `10.17.1`。第一次用环境默认pnpm11安装后改用锁定版本重新安装；最终验证使用固定lockfile，未改产品依赖。`--ignore-scripts` 仅用于这次审查的安装，避免修改本地Git hooks，不是建议更改项目永久安装策略。

| 命令/验证 | 结果 | 实际界限 |
| --- | --- | --- |
| `CI=true corepack pnpm install --frozen-lockfile --ignore-scripts` | pass | 既有lockfile，无upgrade |
| `corepack pnpm lint` | **environment-blocked** | Biome与i18n字符串扫描通过；tsx CLI创建IPC socket时EPERM |
| Biome子步骤 | pass | 1,720 files，150 warnings，31 infos；没有自动fix |
| i18n字符串扫描 | pass | 既有scan规则的覆盖，不代表语义翻译审核 |
| `node --import tsx scripts/i18n/audit-locale-coverage.ts` | pass | 用无需CLI IPC的入口运行同一脚本；15个其他locale各5,220/5,220 leaves |
| `node scripts/db/check-d1-write-model.mjs` | pass | 既有文本规则，不是所有SQL语义证明 |
| `node scripts/quality/check-module-size.mjs` | pass | 当前grandfathered baseline下通过 |
| `node scripts/security/check-repository-hygiene.mjs` | pass | 扫描原3,178跟踪文件，无该规则的命中；不是完整安全评估 |
| `corepack pnpm typecheck` | pass | React Router typegen + tsc |
| `corepack pnpm build` | pass | 生产client/server产物打包成功，不等于部署runtime验证 |
| `corepack pnpm perf:route-budgets` | **fail-existing** | 数值与固定CI完全一致 |
| 6个重点Vitest文件 | pass | 18用例；未称作本地全套pass |
| dependency audit | **fail-existing-advisory-match** | 29匹配记录/20advisory ID；条件适用性另审 |

重点测试实际命令：

```bash
corepack pnpm exec vitest run \
  tests/patient-attention-polling.test.tsx \
  tests/use-targeted-polling.test.tsx \
  tests/i18n-meta.test.ts \
  tests/error-boundary.test.tsx \
  tests/env.server.test.ts \
  tests/llm-jobs.definitions.test.ts
```

没有为了文档审查再重跑约19分钟的全套测试；已有同SHA的完整CI记录。后续实际产品改动仍必须完成对应full gate。环境中 `pnpm lint` 没有成功，分项成功不会把这条记录改成pass。未申请绕过socket限制。

## 3. 合成复现

| 项目 | 方法 | 已证实 | 未声称 |
| --- | --- | --- | --- |
| Meta fallback | Vite ssrLoadModule加载真实features/contact route，调用exported meta，root数据缺失/无效 | 四种输入均TypeError；旧测试未覆盖caller | 部署端发生过相同事故 |
| Manifest | 原始JSON与原始JSON Schema，Draft202012Validator | 4个schema错误（根$schema+3个required字段） | 全部远程环境值错误 |
| Redaction | 直接调用两个现有纯函数，用明确synthetic prompt/body/token/URL/id | App/Worker输出不同 | 真实患者数据已经泄漏 |
| Provider URL规则 | 真实纯函数，无网络，URL路径含openrouter.ai | substring header检测与exact-host拒绝不一致 | 该分支不可达，或任意真实provider发生错误 |
| Lineage fallback | 阅读已确认的选择逻辑；复现任务另列 | 缺manifest时选择最新insight的规则存在 | 生产旧artifact已错绑来源 |

证据在 `evidence/meta-reproduction.json`、`evidence/platform-validation.json` 与独立复审记录。所有输入为代码或合成fixture，不含患者数据。

## 4. 静态图方法与完整性

运行：

```bash
node .scratch/architecture-governance-2026-11-29/tools/scan-architecture.mjs . /tmp/polaris-architecture-evidence
```

应在干净、明确的代码基线运行。工具记录Git commit/tree、参与扫描文件的SHA-256、组合source digest和scoped tracked changes。相同HEAD但dirty源码不是同一证据。本轮最后的图在原固定clone读取，TypeScript依赖从审查worktree使用，`scoped_tracked_changes=[]`。

方法：TypeScript AST解析import、export-from、type import、require及字面量dynamic import，按tsconfig解析本仓文件，Tarjan分析SCC。类型导入不当成运行时依赖；语法值import未证明编译后一定保留。edge count是**导入记录数**，不是唯一模块对数。

特别校正：`app/routes/api/notifications.test.ts` 由routes.ts注册，是生产API，不是测试文件。工具先读路由注册再分类，因此production=1,066、route modules=180、scope graph=1,072files、edges=5,756。文件名模式识别的实际test/spec文件为495（含E2E），Vitest基线实际搜集492files；这些口径不同。

`unresolved.json` 的172条是103个生成 `+types`、68个Markdown、1个CSS未纳入TS源码图，不是172条broken import。其他非字面量动态加载、框架runtime/外部service调用必须补入每票caller inventory。

配置图解析19个Wrangler JSONC，记录19production、19staging、18development声明。不复制secret值。状态map覆盖128个Drizzle table声明；仅名字匹配的Drizzle write candidates不会覆盖alias/rawSQL/trigger，因此它不是自动授权证明。

## 5. 独立复审的实质修正

审查者彼此复查发现与工单，已纳入以下更正：

- 生产通知API误判为test，已修scanner、digest和所有统计。
- D1 ledger trigger不是允许application transaction/batch的豁免。
- 当前processor auto是Google fail-closed；显式OpenAI-compatible transport不叫自动fallback。
- URL substring分支不能声称不可达。
- MTB POST refresh、summary loader及queued dispatch recovery具有命令语义；scheduler抽取保留callback，读写分离需额外证明。
- Support Second Opinion loader包含candid assessment，而既有poll endpoint不包含；未经对等验证不得直接替换。
- 实测首屏超限来自共享依赖图；trial chunk不在六条initial chain，且英文import已被tree-shake成局部文案，不能用源文件行数推断整个locale入bundle。
- WF-08拆为五个家族票；WF-05按SO/GA拆；lineage调查/决策分开；跨域日志与计费按闭环拆票。
- stricter phase validation不能不经legacy inventory就拒绝旧消息；`version:1`不是充分判别。
- Better Auth critical匹配不等于当前插件配置可利用。

## 6. 未执行与实施时补齐

没有远程D1/KV/R2、真实患者数据、生产或staging部署、真实provider/付款、authenticated browser E2E、生产旧队列存量盘点。未验证GitHub branch protection管理设置。任何依赖这些证据的退休或发布动作都在独立票中保持待确认。

实际实施每票先运行相关旧测试，补能区分新旧/竞争/失败风险的行为测试，完成caller迁移和删除后再运行同样测试。公共runtime/contract变更要求下游回归；UI变更按现有375/768/1024/1440与RTL/accessibility门禁；发布前完整lint/test/build/performance/security及需要的合成staging验证。

## 7. 最终工单包验证

三位独立审查者复核了组装后的工单内容和调度安全性，最终均为pass。校验对象为计划文件，不是产品重构。

| 检查 | 实际结果 |
| --- | --- |
| package.py validate（含固定源码路径复核） | exit0；61票、65依赖、139写冲突、166既有测试引用；errors/warnings为空 |
| JSON Schema | tickets与execution-state的Draft202012 schema及实例均通过 |
| 依赖与未来文件 | 无环；最长6边；dependency-created路径有前置生产者 |
| 删除闭合 | 无删除后必需消费者、无未排序delete/use；旧Engine提取在PL-04A完成后 |
| 生成正文 | 与tickets.json完整一致；保留每票Comments；16个FE设计/6组备选独立比对 |
| dry-run调度 | 推荐SEC-01、PL-03、FE-04A；三票写/写和写/读集合均不相交 |
| 负例探针 | 12项只读内存探针通过：stale spec、非法/重复路径、canonical path、future producer、返工/阻塞持锁、active锁、done作者/整合SHA/独立reviewer等 |
| 源码一致性 | 审查worktree相对基线的改动仅在本审查包；产品目录没有新增未跟踪文件 |

原始独立验证见evidence中的frontend/platform/workflows最终校验JSON，意见和关闭说明见independent-review。没有为文档打包再次运行昂贵的产品全套测试；之前应用基线结果保持其原有范围和限制。
