# 独立复审：主审报告、Workflow 与 Frontend 工单

基线：`7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`。本轮只读应用源码与当前 build，未实施产品代码修改。审阅了主报告 `REVIEW.md`、Workflow findings/14 张票，以及 Frontend findings/11 张父票；补充了真实 manifest 贡献表与已加载 route metadata 的再次复现。

## 结论

主设计的方向与用户保留约束相符：沿现有能力收敛，保留 Cloudflare 拓扑、历史读取、临床排序与 durable execution。需要在交给 coding agents 前修正的重点是 **把过宽父票变成真实可独立完成的子票**，以及不把“浏览器正在 polling”误判为“服务端只是查询”。Frontend 的危险步骤已更正并在 `ticket-splits.json` 提供 8 张闭环替代票。

## 1. 必须采用的更正

### IR-01：Summary 刷新也参与业务推进，不能直接删除

`app/routes/dashboard/support.patients.$patientId/summary.tsx:94-129` 的 loader 会 `ensureLatestSnapshot`，并在缺少摘要时 `requestClinicalSummary`。`app/lib/services/clinical-summary-request.server.ts:149-157` 对 queued canonical job 调用 `dispatchLlmJob`，返回 `dispatchPending`。因此当前两秒 revalidation 涉及快照刷新和派发恢复。

修正后的 FE-01B 只迁移调度机制，保留原 callback。FE-01C 是可立即执行的真实 loader/service/sweeper 表征测试；FE-01D 为 `needs-info`，只有证明无浏览器重验证也可恢复、语言/快照触发规则相同后，才实施读写分离。当前不能先新建一个猜测性的 status endpoint，再假定它可以替代命令。

Sources: [Summary loader](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/app/routes/dashboard/support.patients.$patientId/summary.tsx#L94)、[dispatch/recovery](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/app/lib/services/clinical-summary-request.server.ts#L149)。

### IR-02：既有 Support SO polling endpoint 的观察范围不对等

Support Second Opinion loader 的 `fetchSecondOpinionReports/fetchSecondOpinionJobs` 使用 `includeCandidAssessment:true`。`app/routes/api/poll.second-opinion-jobs.ts:56-60` 固定 `includeCandidAssessment:false`。简单替换现有 revalidation 会漏掉 candid task 状态变化。保留原观察 callback，先做包含 candid、患者语言、权限的 scope fixture，再决定契约改进。

Sources: [Support SO loader](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/app/routes/dashboard/support.patients.$patientId/second-opinion.tsx#L149)、[poll projection](https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/app/routes/api/poll.second-opinion-jobs.ts#L56)。

### IR-03：Trial 英文 fallback 不是这六个首屏预算的已证实根因

源文件确实有 `en` value import，但生产构建把它 tree-shake 成 `resultsExperience` feature subtree，内联在 `clinical-trial-results-experience-B_2t72zm.js`。这个 trial chunk **不在任何六条代表 route 的 initial chain**。另一个名为 `en-Cu37yxY1.js` 的 17,014 raw bytes chunk 导出的是 `legalDocuments`，也不在这六条 initial chain，不能凭命名混为完整字典。

因此 FE-11 分为真实 shared-shell 性能票 FE-11A 与无用 loader/重复 copy authority 清理票 FE-11B。删除 locale import 的规范收益成立；“全英文词典导致 public/admin 首屏失败”不成立。`findings.md` 已更正，不把源码 132,530 行 locale 当成浏览器字节。

## 2. 真实构建贡献证据

`bundle-contributors.mjs` 复用现有预算程序的 JS manifest inclusion 和 Node `gzipSync` 规则；不改应用、不重建、不改变阈值。读到的 React Router manifest 为 `manifest-b2357ad4.js`。完整输出见 `bundle-contributors.json`。

| 代表 route | JS files | JS gzip bytes | 现有上限 | 结果 |
| --- | ---: | ---: | ---: | --- |
| public | 56 | 202,596 | 200,524 | 超限 2,072 |
| assistant | 72 | 233,029 | 225,280 | 超限 7,749 |
| patient | 79 | 227,275 | 225,280 | 超限 1,995 |
| caregiver | 80 | 230,654 | 225,280 | 超限 5,374 |
| reports | 68 | 217,600 | 225,280 | 通过 |
| admin | 74 | 232,661 | 225,280 | 超限 7,381 |

共同闭包为 **39 个 JS assets、184,145 gzip bytes（179.8 KiB）**。这是每条代表 route 都计入的同一组 bytes，不应相加成六倍。

| 公共 asset | gzip bytes | 可以据此得出的结论 |
| --- | ---: | --- |
| `entry.client-3Z0eKsGJ.js` | 66,564 | 主要框架/entry成本，不是已证明可删除量 |
| `chunk-62JRHF6Z-ClP-xtlJ.js` | 41,374 | Router shared runtime，需保留契约 |
| `utils-Hox38BQ_.js` | 11,407 | 编译内容同时含 class merge、i18n metadata/context/date；可测 utility module boundary，不能直接声称全部冗余 |
| `index-BWp9biKc.js` | 10,708 | Radix Popper / Floating UI geometry，root TooltipProvider 是确实存在的 eager edge |
| `initial-shell-icons-By_Z4JYa.js` | 7,810 | manualChunks 形成的共享 chunk 中还包含 React runtime；不能把整个体积都称为 icons |
| `Combination-BkefVtu6.js` | 5,222 | focus/scroll/overlay shared mechanism，主题 dropdown 等现有消费者需要 |
| `dropdown-menu-GX0qGrvx.js` | 5,102 | theme toggle等实际跨shell使用；可验证意图加载是否减少首屏闭包 |
| `tooltip-D0Y1cmbr.js` | 3,579 | root `app/root.tsx:17,227` 直接使用同模块的 Provider |

进一步定位：public/admin 含 `select-BOmTCpA6.js`（8,157 bytes）；admin 还有 `index-Dqq-xkTi.js`（9,781 bytes，需追溯实际 importer 后再命名归因）。这批构建没有 sourcemap，所以表中库角色来自实际 chunk 内容与源 import 路径，**没有精确 package-level contribution 分摊，更没有证明移除某 import 可省相同字节**。

FE-11A 给出这些具体候选的 A/B 构建流程和受控文件范围。若拆 Provider/overlay/utility 没有真实收益，删除实验层。不要为预算删除可访问交互、升级框架、改 CSS 统计口径或提高阈值。

## 3. Frontend 子票闭环与冲突

| 父票 | 替代子票 | 完成界限 |
| --- | --- | --- |
| FE-01 | FE-01A | 新 scheduler 同时接入 targeted + attention，删除这两处旧 timer；不是只交付抽象 |
| FE-01 | FE-01B | document/assessment/adaptive/裸 interval 全部迁移；删除旧 adaptive 与本地 scheduler；保留 MTB/Summary 命令、SO candid scope |
| FE-01 | FE-01C | 只读行为表征与恢复证据，是 discovery/verification 票，不能记作产品重构完成 |
| FE-01 | FE-01D | 恢复/触发对等证明后迁移 Summary 的命令与观察；当前 needs-info |
| FE-04 | FE-04A | 修复 nullable metadata 契约，一次迁移固定基线全部 67 个 route caller |
| FE-04 | FE-04B | 一个纯错误分类器同时迁移两个边界，删除重复 parser；布局继续分工 |
| FE-11 | FE-11A | 真实 shared-shell 修改 + 删除 eager path + 六路预算按原阈值全通过 |
| FE-11 | FE-11B | 四个 type caller 迁移 + 删除死字典 loader + trial copy 单一权威 |

`ticket-splits.json` 包含实际路径列表、测试、步骤、deletion/rollback、API parity gate。全部列为 `tests_existing` 的路径已检查存在。明确新增测试在 `tests_new`，不能报告为当前已通过。

依赖同步：FE-03→FE-01B；FE-07→FE-01B/FE-05/FE-06；FE-09→FE-11B。FE-04A 广泛编辑 route 的 meta，必须先短批次合并或逐文件锁；不能把 FE-05/07/10 与它无条件并行。FE-11B 与 FE-10 共享 research contribution route；FE-11A 独占 Vite/perf gate。V4_COPY 应用控件本地化独立进入 `FE-I18N-CONTROLS`，不可借删 notice 冒充临床内容已翻译。

## 4. Workflow 工单需要的进一步切片

| 父票 | 风险 | 建议可独立执行的闭环 |
| --- | --- | --- |
| WF-01 | 归一 publication 算法和“无限递归→有限预算”同时做，会混合纯重构与失败行为变化 | 第一票保留现行语义，统一两套发布 + 消除回边；第二票基于持续CAS冲突fixture治理重试预算，证明dirty留存/可恢复，再独立commit |
| WF-04 | 同票迁移 discovery/assessment/publication、多个fence、巨型Engine，L仍过宽 | 将票内既有三个阶段正式展开为子票；每一票迁移 phase 的真实caller并删除对应Engine方法，不能先生成三个委托wrapper |
| WF-05 | SO和Guideline两家族、UI/PDF/translation全部consumer共享一票 | 分为SO contract和Guideline contract两票；每家族字段/type/provider projection/strict parser+全部consumer一次闭合，不许仅建`contracts/`目录 |
| WF-08 | XL多家族且仍标ready，`每家族拆子任务`要求被推迟到接单agent | 父票改epic/non-dispatchable；至少GA、MTB、DeepSearch、AI、Trial五个子票，分别列精确runtime/sweeper fixtures与shared-file锁 |
| WF-09 | inventory/retirement gate与language投影修复混合 | 台账+只读脚本是可完成的治理交付，不伪称已删compat；确认language drift后单独adapter行为票；真实旧代码退休只有生产证据到齐才ready |
| WF-10 | `各provider调用点`是开放范围，不适合多个agent直接拿来实施 | 先一票唯一model authority并迁移明确默认值caller；再SO deadline纵切（fake abort/provider）；各能力按同等签名逐批迁移，不抹去stream/Live/files语义。旧job继续用pinned model |
| WF-12 | 低风险并发helper删除与doc ingestion/publication/recovery多阶段重构绑一起 | 第一票仅迁移bounded-concurrency并删本地helper；第二票统一terminal type publication双wrapper；第三票才按attempt/revision所有权提取阶段，整批验证fence |
| WF-13 | 整票blocked会把安全可做的repro也阻塞 | 先ready reproduction/empty-vs-missing inventory；legacy执行许可改变单独needs-info。绝不根据今天最新insight重写过去provenance |

WF-03 的 dead `matchTrials` 删除与 WF-14 的 PDF test-only templates 删除已经具备较好的闭环：先把有价值 fixtures 转到真实生产 seam，再删旧实现/unused direct dependency。不要让“保存旧测试”变成保留死实现的理由。WF-14 必须继续保留正式 `@react-pdf/pdfkit`、`@react-pdf/textkit` 和 fonts adapter。WF-07 以一个 SO family 做 pilot 合理，但新增共享运行时操作也必须同票真实使用并删 SO duplicate branches。

Workflow findings 的 source/semantic区分总体正确：lineage fallback 只证明 latest-source选择规则，未证明生产已错绑；MTB默认model多处但当前值相同是未来漂移风险；registry mapper的临床语义不应合并；历史reader不能由active jobs=0推断可删。没有发现需要推翻主架构的事实错误。

## 5. 主报告证据与措辞核对

- 最新 `REVIEW.md` 已同步 **1,066 production files / 380,083 lines / 180 route modules / 5,756 edges（5,028 static values +71 literal dynamic +657 type）**，与修正后 summary 一致。`app/routes/api/notifications.test.ts` 是真实注册API route，不能按后缀排除。测试源码文件数是495；CI的490pass+2skip是实际执行结果，两个口径不同。
- 提取的19个固定提交GitHub源码/目录链接均存在。主要发现建议继续用固定commit措辞，避免把旧快照称为任何时刻的“当前主分支”。
- R09的 Second Opinion 路由 `60` 确实是60条语法静态值导入，另有1条type。它包含loader/action服务端边；建议写“60条静态值导入”，不能解释为60个浏览器运行时依赖或直接包体根因。
- `tests/root-error-fallback.test.tsx` 真正的 `Meta: () => null` 在第35行。再次运行 `reproduce-meta.mjs`，两真实exported meta×缺失/无效root共4个TypeError，结果与首次证据相同。它证明函数故障链，未在生产制造故障。
- 根 `tests/error-boundary.test.tsx` 当前只有一条 `GeneralErrorBoundary` 的401恢复测试，mock了Router hooks；未验证 `components/ui/error-boundary.tsx` 的unknown Error生产分支。新增nested/真实Meta测试必须明确标新增。
- 性能门禁给每个route加全部CSS；这不是精确首屏CSS依赖测量。报告已正确限定为打包预算估算，FE-11A不顺带改计量来“通过”。

## 6. 独立复审完成标准

报告可进入最终打包，条件是：采用Frontend split与上述三项语义/因果更正；将Workflow XL/多家族父票标为epic并实际列出可派发子票，或明确不可直接领取的拆票门；把当前尚未执行的新测试/兼容库存调查与已经通过的基线分开。不需要因这些设计完善去访问真实患者数据、暂停队列或执行生产迁移。
