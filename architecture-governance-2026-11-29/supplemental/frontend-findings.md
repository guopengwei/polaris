# Polaris 前端架构审查

基线：`7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`。本子审查覆盖 UI、状态所有权、路由、页面数据契约、轮询、i18n 和设计基础设施；没有改变应用代码，没有调用生产接口。代码路径与行号均相对该提交。下列“确定缺陷”表示从代码或合成调用可确定的问题，不等于已经证实发生了线上事故。

## 1. 首要结论

当前代码已经有可复用的核心：`patient-workspace-access.server.ts` 授权能力结果、`report-index.server.ts` 读模型、`patient-workspace-presentation.ts` 导航字典、`useTargetedPolling`、`consumeFetcherDataOnce`、共享报告展示壳，以及 Radix/Tailwind 组件。目标应是完成这些权威实现的调用方迁移，而不是另起一个前端框架、全局状态库或通用工作流组件体系。

主要熵源是：同一患者工作区以 patient/support/proxy 三种路由进入时，部分页面真正复用 feature，部分直接导入其他 route，部分重新实现相似 loader/action 和状态反应；几种异步刷新机制同时存在；大量状态和副作用都留在页面文件里；已存在的设计/质量规则没有覆盖所有自有代码。

## 2. 证据分级和发现

### F-FE-01：meta 的虚假完整类型使恢复路径再次抛错（高优先级，已复现）

- `app/lib/i18n/meta.ts:8` 用 `{}` 强转 `TranslationDictionary`，`:30` 在 root dictionary 缺失/非法时返回它。
- `app/routes/features.tsx:33-36` 直接读取 `dictionary.staticPages.features`；`app/routes/contact.tsx:10-13` 同样读取 contact。
- 通过 Vite `ssrLoadModule` 加载真实上述路由，调用其真实导出 `meta({matches:[]})` 和 `meta({matches:[{id:'root',data:{dictionary:'invalid'}}]})`，4/4 返回 `TypeError: Cannot read properties of undefined (reading 'features'/'contact')`。证据文件 `meta-reproduction.json`。
- `tests/i18n-meta.test.ts:7-12,28-42` 断言回退为 `{}`；`tests/root-error-fallback.test.tsx:35` 将 `Meta` mock 为 null，因此绿色测试不能证明真实 meta 恢复路径可用。
- 最小方案：让词典缺失在类型上可见，所有 meta 调用方显式回退到小型安全标题/description；保留正常字典的本地化。不把完整英文词典塞进根 client bundle。
- GitHub：<https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/app/lib/i18n/meta.ts#L8>；<https://github.com/guopengwei/polaris/blob/7e092c51a33f51e2673e4ca8d5f7d23b45a57e14/app/routes/features.tsx#L33>。

### F-FE-02：Queue SSE 生命周期由 render 驱动，瞬断后没有恢复（高优先级，代码确认，未部署验证）

- `app/routes/dashboard/support.queue.tsx:141` 每次 render 传入新 callback；`:575-588` 的 `scheduleUpdate` 依赖此 callback；`:590-614` 的 EventSource effect 依赖 `scheduleUpdate`。因此输入、loading 或 revalidation 引发 render 时会关闭并新建连接。
- `:605-607` onerror 主动 `stream.close()`，没有重连定时器或降级路径；若随后没有 render，连接永久停止，页面不再自动更新。
- 服务端 `app/routes/api.caregiver.queue.stream.ts:69-82,90-117` 每条连接先读取状态，再每 5 秒读状态。无谓重连增加初始化开销，并削弱稳定 cursor 的作用。
- 解决：保留 SSE；将 callback 放 ref，连接生命周期由 endpoint/actor scope/visibility 决定；明确断线退避重连/恢复后的单次 revalidation，避免另建 SSE 与 polling 双活系统。
- 这与 job polling 传输语义不同，不能为了“统一”替换成同一个轮询 hook。

### F-FE-03：轮询策略并行，已有修复未覆盖所有入口（高优先级，架构债务及行为差异）

| 实现 | 调用方 | 独有行为/缺口 |
| --- | --- | --- |
| `app/lib/hooks/use-targeted-polling.ts`（223 行） | guideline、trials、second-opinion、deep-search、explore、document jobs、message updates、PDF state | plain fetch、单请求、abort、过期响应保护、visibility、signature 后 revalidate；所有 non-OK 与 parse failure 都忽略；没有统一会话过期处理 |
| `app/lib/hooks/use-adaptive-polling.ts`（111 行） | MTB 和 support second-opinion | 重复相同 30/90 秒阈值及 2/4/8 秒间隔；直接回调，无请求互斥或 abort；无时间戳时停止而 targeted 仍中速轮询 |
| `useForegroundPolling`，`use-documents.ts:24-74` | documents | setTimeout、online/offline、visibility；通过 React Query refetch |
| `use-trial-assessment-job.ts:23-76` | patient/support/proxy trials | 独立退避、终态回调；取消标记，无 AbortController |
| `workspace-attention.tsx:31-72` | 所有 workspaces | 最新修复采用 plain fetch，显式保留 sign-in returnTo；独立 15 秒定时器 |
| support trials `:386-392`、support summary `:150-166` | caregiver patient workspace | 裸 setInterval revalidator；无 hidden/offline guard |

MTB `molecular-tumor-board.tsx:812-819,848-852` 自动发送 `POST refresh`，服务端 `molecular-tumor-board.server.ts:1006-1012` 将 `action:poll` 入队，是推进命令。Support Summary 也不是纯读：`summary.tsx:94-129` 调用 `ensureLatestSnapshot` 和 `requestClinicalSummary`，后者 `clinical-summary-request.server.ts:149-157` 对 queued canonical job 调用 `dispatchLlmJob`。在证明浏览器停止刷新后现有 durable/sweeper 恢复对等前，必须保留两处 command callback，不能换只读 GET。

Support SO 的观察集也不同：该页面 loader 使用 `includeCandidAssessment:true`，而现有 `api/poll.second-opinion-jobs.ts:59` 固定 `false`。直接换 endpoint 会遗漏 candid task 更新。先统一 scheduler，观察 API 的范围与语言/授权对等另以 fixture 证明。

最小总复杂度方案是在已有 targeted polling 上收敛一个 scheduler/transport 生命周期；领域 hook 仍保留完成事件、signature 和队列年龄计算，作为真正封装差异的深模块。禁止全局事件总线、通用缓存管理器或把整个 React Router loader 周期藏进 polling。

### F-FE-04：文档缓存周围有无调用方的通用框架（中优先级，可直接删除的债务）

- `use-query.ts` 302 行只由 `use-documents.ts` 导入；`useSmartMutation`、`useCacheUtils` 无生产调用。
- `use-documents.ts` 导出多套 list/summary/infinite/prefetch hook；生产实际使用的是 `useInfiniteDocumentsWithStatusSummary`（`documents-client.tsx:114`）；`useDocumentsWithStatusSummary` 仅见测试调用；其余旧版本及 prefetch 也没有生产调用。
- 旧 `useInfiniteScroll` `:190-199` 每次最多读前 5 页，`:215-223` 的 loadMore 请求下一页后抛弃结果并重新读前 5 页；这是闲置实现的缺陷，不应描述为当前文档 UI 的翻页故障。
- `useSmartMutation:131-141` 只把 `rollbackCache` 是否存在当开关，不调用该回调；同样没有生产调用，应删除而不是花成本修复。
- React Query 当前仅为患者和 proxy documents 路由 scoped provider（各 route `:67` / `:90`），不存在全站服务端状态重复缓存的证据。保留这个有效范围，直接使用库的已知 API，删除薄包装和废弃导出。

### F-FE-05：mutation 结果“只消费一次”的规则没有完成迁移（中高优先级，待针对性回归验证）

- `app/lib/fetcher/consume-fetcher-data-once.ts` 已提供对象身份消费规则，患者 guidelines、admin caregivers 和编辑 caregiver dialog 在使用。
- `support.../second-opinion.tsx:494-513` 和 `support.../deep-search.tsx:182-200` 在 `fetcher idle && data` 时 toast + revalidate，effect 又依赖 revalidator 和词典；旧 data 在后续 revalidation/语言切换 render 仍保留，可能重复 toast/revalidation。
- `CaregiverGuidelinesContent.tsx:154-195` 内联重写了同一 lastDataRef 规则，说明已有标准实现可迁移，没必要发明“mutation 管理器”。
- 分类：前两处是待行为测试证实的重复副作用风险，内联 helper 是确定重复。并非所有读取 fetcher.data 的 render 都错误，不能 AST 一刀切禁止。

### F-FE-06：路由模块成为共享 UI 的公开接口（高价值架构债务）

- 检索到 24 条 `from '~/routes/...'` 引用，包含 type-only，不能全计运行时耦合。多数 proxy 页面直接 re-export/import patient route component，例如 biomarkers `:146`、self-reports `:120`、second-opinion `:33,371`、trials `:59`。
- patient second-opinion `:414-430` 自己从 useParams 判别 proxy，`useLoaderData<typeof loader>()` 的编译契约只引用 patient loader，实际却在 proxy loader 下执行。许多其他 feature 同样把 persona 分支藏在 route UI。
- patient second-opinion 1,716 行、support second-opinion 973 行、proxy adapter 373 行。共享 display shell 已存在，最安全试点是仅提取 patient/proxy 的客户端 workspace 与共享 DTO，保留 support 的不同工作流和授权界面，通过 existing display shell 复用真正相同的部分。
- 后续按 feature 独立 ticket 收敛 assistant、biomarkers、自述、timeline、trials 等；不要一个 mega ticket 重写所有入口。

### F-FE-07：导航已有权威词汇，但调用方仍手写平行段映射（中优先级，直接归一价值）

- `patient-workspace-presentation.ts:4-25` 定义 `PATIENT_WORKSPACE_TAB_SEGMENTS`。
- `workspace-sidebar.tsx:64-86` 逐项重新定义相同映射。
- `breadcrumbs.tsx:82-92` 桌面使用 canonical helper，但 `:103-112` mobile 又自行 parse path + 直接词典 tabs 取值；reports/professional-tools 的特殊 labels 路径因此不一致。
- `app/lib/routes.ts` 具有 patient/support/managed 三组 builder，但 feature 和侧栏各自拼 URL；`use-assistant-scope.ts` 又自行构建 scope/basePath。
- 应使 URL builder、tab segment/label、workspace scope 各有一个 owner。display capability 继续来自授权服务，不能只根据 URL 可达性允许行为。保留现有 legacy redirect，其存在有 bookmarks、邮件、支付返回等真实契约。

### F-FE-08：两个高复杂度组件同时持有业务状态机、传输及展示（高价值设计债务）

- `document-upload-panel.tsx` 1,417 行：`:123-138` 九类 refs/状态集合，`:259` 和 `:688` 两套 XHR 生命周期，HEIC 串行转换、并发调度、retry、cancel、duplicate、payment-required、receipt、拖拽及多页恢复 UI 同居。
- 它已经有 `DocumentUploadPanelProps`、`upload-concurrency.ts`、`upload-receipt.ts`、`ingest-strategy.ts`；应利用这些边界提取 session 生命周期，保留 XHR 的进度能力。`DocumentUploadPanel` 以 scope key remount 是隔离患者/上传 token 的有效保护，不能机械消除。
- `clinical-trial-results-experience.tsx` 2,291 行：FindingList `:333`，StructuredClinicalReviewDialog `:501`，CandidateCard `:632`（直到 1272），公共 root `:1273` 内又有过滤/分页/请求/selection/export/review 逻辑。
- 选用 feature 内三个深模块：candidate browsing 状态、criterion review 事务 UI、candidate presentation；不引入跨领域“通用 clinical card”或新的全局状态库，不改变 ranking/eligibility 的临床语义。

### F-FE-09：i18n loading 和 copy 还有可删除的历史路径（中优先级）

- `clinical-trial-results-experience.tsx:22,104-108` 从 `locales/en.ts` 作运行时 import，取得 resultsExperience fallback，形成第二 copy 来源。**实际生产产物已 tree-shake 成这个 feature subtree；不是把整份英文词典全部打入首屏。** `clinical-trial-results-experience-B_2t72zm.js` 不在六个预算代表 route 的 initial chain 中。删除这条 import 是权威来源/边界治理，不能声称它解决 public/admin 首屏预算。详见 `bundle-contributors.json`。
- `dictionaries.ts:38` 的异步 loader 没有运行时调用；只有四个 type-only 导入消费其重导出类型。改用 types.ts 后可删整个历史动态 loader；server 同步字典与 root SSR 当前才是实际机制。
- `V4_COPY:56-95` 是硬编码英文应用控件及解释文案；`:1689-1699` 又明确给 v4/v5 非英文用户 fallback notice。注意当前 accessibility 文档规定非英文应用控件必须本地化，而导出的英文临床内容可带明确 notice；因此须区分 application controls 与 retained clinical artifact language，不能去掉 notice 假装输出已翻译。
- `formatCopy:97-102` 与 `app/lib/i18n/format.ts:4-10` 的 `formatTranslation` 相同，可迁移并删除本地实现。

### F-FE-10：UI primitive 存在精确重复，质量门又跳过整个自有组件目录（中优先级）

- `ui/data-table.tsx:178-196` AnimatedDataTableRow 与普通 DataTableRow 相同、index 被弃用；`:202-230` AnimatedMobileRecord 与 MobileRecord 相同。无生产调用，直接删除。
- `ui/data-table.tsx` 的 DataTableHeader/Body/Row/Head/Cell 与 `ui/table.tsx` 都实现 HTML table primitives；前者只有 patient/support research-contribution 两个真实桌面表调用方，mobileLabel 无调用方。可迁移这两条完整调用链，保留必要 class 样式后删除前者桌面重复层，mobile record 保留独立语义。
- `admin/data-table.tsx` 封装 TanStack sorting/rendering，`ui/virtual-table.tsx` 封装大列表测量/虚拟化，职责与 HTML primitives 不同，不能强并成含几十种 flags 的超级表格。
- `biome.json:files.includes` 排除整个 components/ui 和 app.css，包含并非原封不动第三方生成代码的 markdown、virtual table、status、错误、导航等自有代码。应按受治理的子集逐批加入检查，避免一轮对所有文件产生格式化噪声；纯静态格式化不算架构改进。

## 3. 现有状态所有权地图

| 状态 | 当前 owner | 读写者 | 建议权威位置/约束 |
| --- | --- | --- | --- |
| session、actor、患者能力、billing owner | server auth + patient-workspace-access | loaders/actions，UI serialized capabilities | server 唯一权威；UI 只消费 capabilities，不重推权限 |
| 文档、报告、snapshot、jobs、currentness | D1/R2 + server services | loaders，poll endpoints | UI observation 不拥有生命周期；保留 immutable report identity |
| route filters、page、report ID、attention issue | URL | React Router、Reports/Queue/attention | URL 是可分享状态 authority；localStorage 只可在 URL 空时播种偏好 |
| documents list cache | 局部 QueryClient provider | DocumentsClient | 只一个 active query family；key 包含患者、status、limit；session/patient切换不保留前一患者数据 |
| 当前表单草稿、dialog、tab、selected rows | React local state | feature component | feature scope owner；不搬入全局store；可分享/需历史导航的选择再用 URL |
| queue SSE connection | support.queue 内 hook | EventSource -> revalidate | 用稳定 scope 生命周期；transport不得成为患者队列业务状态的另一来源 |
| upload session | DocumentUploadPanel 的 refs + state | XHR、normalizer、UI | 一个 session module，scope切换销毁排队任务但保留已接受receipt的语义 |
| UI language | account preference/root loader | context、少量 clientAction runtime bridge | 保留 context 和 runtime bridge 的真实边界；server完整词典，client不另载全英文词典 |
| 报告 Effective Language | immutable report manifest | viewers/PDF/export | 与 UI language分离；UI重构不能静默翻译历史结果 |
| color scheme/text size | cookie server parser + root UI | settings/root shell | 已有独立 authority，无需造新的 design config service |

## 4. 需要保留的有价值区别

1. Root 与嵌套 ErrorBoundary 可共享分类规则，但 root 需 main landmark 和无词典 fallback，嵌套页面不能加第二个 main。不能为了一个文件强合两种渲染上下文。
2. Router loader/action 与局部 documents React Query 不是天然冲突；当前 scope清楚，优先删除无用包装，不全站更换数据框架。
3. SSE 与 advisory job polling、mutation refresh 不是同一语义。可以共享小型 backoff/visibility 计算，不强改传输。
4. HTML primitives、TanStack table、virtualized document list、移动 record card各有不同职责；只收敛真正重复的HTML primitive。
5. Legacy report formats、version flags、redirects、proxy受限能力要先建立真实数据/调用者清单再删除，不以“canonical”之名破坏历史契约。
6. `.server.ts` 的 type-only import 不会泄漏 server runtime；它可能是所有权债务，但不能与 value import安全问题混为一谈。
7. `ReportViewModeToggle` 封装翻译和固定合法 modes，`MessageResponse` 封装SSR/streaming/plaintext→Markdown规则，虽然文件小但不是无价值转发；删除会把真实复杂度扩散给调用者。

## 5. 最小目标依赖结构

`route adapter → feature workspace → presentational components → ui primitives`；route adapter 使用既有 server services 和 capabilities，feature workspace 接受明确 DTO/scope/action URL；feature不得反向导入其他route的 runtime component、loader/action。pure view models/selection policy留在当前领域 `app/lib/<feature>`，不要建立一个万能 shared/utils 层。跨 feature共享只通过稳定契约；纯ReactUI不得依赖数据库行结构作为对外协议。

最初只试点 second-opinion 和两个复杂组件；治理扩展须以 import graph及实际change locality改善为标准，不以文件数/行数为完成标准。

## 6. 验证边界

本子审查实际运行：真实 features/contact meta 合成调用，共四个异常复现；静态导入/调用方搜索、行数统计。主审查负责 lint/test/build/性能结果。没有运行浏览器、staging、production、完整suite或任何临床质量评估。

建议新增行为测试而非复制实现的 tests：轮询断网不卸载工作区、患者scope切换丢弃旧response、SSE输入不重连且网络恢复后更新、mutation结果反复render只toast一次、root缺失时所有真实route meta不抛错、upload旧患者队列不漂移到新scope、trial分页不混入另一assessment以及review保留lineage。现有 test文件在 tickets.json 中逐个标识；新增文件名明确标成新增。

## 独立复审后的实施更正

FE-01、FE-04、FE-11 原父票过宽，由 `ticket-splits.json` 的 8 个闭环子票替代。FE-01C 表征测试可立即实施；FE-01D Summary command/observation 分离在恢复对等证明前为 `needs-info`。FE-01B 只统一调度，不删除 Summary/MTB 推进命令，不把 Support SO 换成观察范围更窄的现有 API。

当前实际 manifest 的六 route 共同闭包为 39 JS assets、184,145 gzip bytes（179.8 KiB）。公共 UI 定位项包括 root 全局 TooltipProvider → Radix Popper/FloatingUI、theme dropdown、language select 和混合 utils。框架 entry/Router 是大头但不是已证实可删除项；名为 initial-shell-icons 的 chunk 也包含 React runtime。FE-11A 必须用可逆 A/B 构建证明因果；不能按文件名或源码行数分摊大小。
