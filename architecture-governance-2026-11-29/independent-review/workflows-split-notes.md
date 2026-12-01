# Workflow 工单最终拆分说明

基线：`7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`。本轮依据Frontend独立复审进一步收窄可派发范围；未修改应用、未运行测试或远程操作。

**最终唯一派发输入是`final-tickets.json`：29张WF票，28张可执行或等待工程前置依赖，1张needs-info。** 其中27张implementation（含needs-info的WF-13-B）、1张governance（WF-09）、1张verification（WF-13-A）。所以未被产品/兼容决定阻塞的28张包含26张代码迁移、1张可独立完成的治理交付、1张复现调查。三个未形成安全行为契约的事项单列non_dispatchable_backlog，不计入可领取票。

`ticket-splits.json`记录替换与依赖历史；根集成应读取完整final文件，避免原父票和子票同时成为权威。保留票WF-02/03/06/07/09/11/14的scope也已转换为具体路径，未保留`相关tests`、目录glob、`或提取后的模块`等开放写范围。

## 为什么在这些边界拆分

| 原票 | 最终票 | 闭环与顺序理由 |
|---|---|---|
| WF-01 | WF-01-A、WF-01-B | A统一现有publish算法并消除reader/storage回边；不混改CAS耗尽行为。B只对唯一算法建立有限争用预算和dirty恢复。A没有新旧publisher共存。 |
| WF-04 | WF-04-PUB、WF-04-ASSESS、WF-04-DISC | 先publication，因为discovery也生成provisional records并调用ranking/persistence；再assessment；最后discovery与registry读取并删除Engine。每票迁真实caller、删对应Engine方法，三票因共享Engine/runner文件串行。 |
| WF-05 | WF-05-SO、WF-05-GA | 每家族的字段/type/runtime validator/provider projection与全部UI/query/translation/PDF消费者同票迁移。GA只因两个共享translation/API文件等待SO。 |
| WF-08 | WF-08-GA/MTB/DS/AI/TR | 家族各自有完整queue/sweeper/terminal语义，五票文件锁无交集。shared runtime由WF-07冻结，family不得顺手重写公共协议。 |
| WF-10 | WF-10-MODEL、WF-10-SO、WF-10-GA、WF-10-MTB、WF-10-DS、WF-10-TRANSLATE | default权威与deadline行为不同。SO+Trial同票验证并真实使用一个非stream Gemini请求机制；其余家族在自己的回归边界内迁移。同步翻译有不同失败/缓存语义，独立一票。 |
| WF-12 | WF-12-CONCURRENCY、WF-12-FINALIZE | 第一票复用现有并发helper并删本地副本；第二票封装普通attempt完成、snapshot恢复与AI followup的有序guard流程。不是把ingestion/provider/cron整套再拆一遍。 |
| WF-13 | WF-13-A、WF-13-B | A立刻可做synthetic复现、empty/missing区分和inventory。只有B需要legacy执行许可与redelivery补lineage的明确决定。 |

## 复审后撤回的过度统一

### Document type两个adapter已经共享SQL权威

`workers/doc/index.ts:598-621`、`workers/doc/recovery.ts:566-589`均调用`writeLatestDocumentType`。实际差别是普通documentId与recoveredDocumentId以及日志上下文，没有第二套SQL规则。因此没有把“合并两个薄wrapper”另列ready票，也没有规定新增第三层publication wrapper。它们只在owned finalization重构时接受Deletion Test：删掉后调用方复杂性是否反而扩散。

普通完成将job置为`snapshot_refresh_pending`，recovery另有batch approval/warnings/完成状态（`index.ts:655`、`recovery.ts:346-420`）。WF-12-FINALIZE保留这种语义差异，不把全部路径强并为一个ingest mode。provider IO和sweeper拆目录若没有额外复杂性收益，本轮不新增任务。

### 不同family的同值模型不是同一业务概念

确认重复的是MTB app default与worker default（`app/lib/services/molecular-tumor-board.server.ts:59`、`workers/molecular-tumor-board/constants.ts:12`）。WF-10-MODEL完整迁移这两个caller到一个纯权威，并为现有family/runtime与release合同建立对照；没有为所有同为`gemini-4-hydrogen`的功能制造全局万能model。

显式job agent、release-bound model、DeepSearch round/final override、Trial REST的显式modelVersion与AI环境默认各有契约，不能用“canonical default”覆盖历史输入。若某条旧执行从未honor pinned model，应另记录行为缺口，不能在默认值重构中静默改写。`config/release-contracts.json`在这批票中是只读对照源，不改实际release配置。

### Gemini非stream请求机制没有吞并其他SDK能力

WF-10-SO引入的机制只负责`GenerateContent` deadline/Abort/timer清理，保留SDK响应供family继续校验finish reason、schema、evidence与grounding。Trial cache仍拥有namespace/TTL/fingerprint与合法性校验；公共request机制不做业务cache或新transport retry。SO真实接入与Trial原timer删除同票完成，不交付孤立helper。

后续GA覆盖recommendation与analysis；MTB保留release gate/source package；DeepSearch只迁移三个已定位的generateContent点（final、legacy grounded round、language translation）。GoogleInteractions collector、chat streamText、Live、files/OCR保持各自能力和生命周期，不做SDK数量KPI。同步report translation不被改造成新的计费/队列任务。

OpenRouter hostname精确拒绝与headers substring检测不一致是真实代码观察，不能称为死分支。端点/header兼容依赖未核实，留在needs-info backlog，不在执行票中恢复自动processor fallback或宣布删除成功。

## WF-06与WF-09的边界

WF-09现在是纯governance票：真实caller、writer/recovery/reader/rollback、worker/jobType/phase与queue版本清单，synthetic只读inventory及退出门。不再把台账完成宣称为compat已删，也不顺手修改language projection。

WF-06明确依赖WF-09。所有`createLlmJob`真实生产调用文件已列入精确caller manifest，但每个调用点必须区分**新请求创建**与**repair/backfill/既有行重建**。只有前者使用新合同的严格known phase断言。dispatch/retry/sweeper必须继续接受有证据的旧row/message，保留`dispatchGeneration`缺省1与明确version codec。未知历史phase是needs-info，不是可静默ACK/drop的垃圾数据。

保留schema形状的一个权威并不等于当前registry枚举能代表全部历史。此次没有要求给所有dispatch添加`assertKnownLlmJobPhase`。

## 新发现的test-only评估入口处理

固定commit全仓搜索显示`TrialMatcherEngine.assessCandidateEligibilityTasks`仅有`tests/trial-matcher.engine.test.ts:124,196`直接caller；current candidate queue consumer实际调用独立application service。WF-04-ASSESS增加了明确出口：重新确认动态/外部契约后，有价值fixture迁到真实eligibility seam，删除无生产caller的SDK/REST shim，而非把它迁成第二个新权威。相关prompt/schema只有在重新确认无其他真实caller后删除。此观察不是生产故障结论。

## 精确执行与验证字段

每张票包含：

- `allowed_existing_write_paths`：固定commit已存在、可写的精确文件。
- `new_paths`：本票批准的新文件/新fixture路径。
- `paths_from_dependencies`：由前置票创建后本票消费/修改的具体路径和owner。
- `read_only_dependencies`：引用但不在本票改写的实现/契约。
- `caller_manifest`：真实入口/消费者及迁移含义。
- `test_files_existing`与`authored_test_paths`：现存基线与本票需编写/修改的fixture分开；运行基线不等于拿到其写锁。
- `shared_file_locks`与`conflicts_with`：物理文件争用，独立于业务依赖。无DAG依赖不代表可以同时编辑同文件。

最终29票的source/test/new路径已经机械校验，**86个distinct现存测试文件**均存在。所有scope都是字面路径，无glob、brace或中文范围占位。五个WF-08家族写范围无交集；依赖图无环。`PL-10`作为WF-10-TRANSLATE的外部平台前置由根总图解析。没有执行这些运行时测试，结果始终标NOT RUN。

WF-13-A保持`ready-for-agent`；WF-13-B为`needs-info`。最终清单不含原WF-01/04/05/08/10/12/13父epic，避免“接单后再拆子任务”的责任后移。

## 删除后的路径闭合审计

已增加每票`planned_deleted_paths`、`planned_deleted_symbols`、`paths_from_dependencies`与后置命令闭合检查。WF-04-DISC删除的是`workers/trial-matcher/engine.ts`；`tests/trial-matcher.engine.test.ts`保留历史文件名，内容在WF-03/04完整迁往真实生产phase seam，不再import/构造Engine。因此WF-11/后续票可以继续执行这个有价值的套件，不依赖已删除源码。timeout、worker、phase-module测试也逐一注明迁移后保留原因。没有声称这些测试整文件删除。

WF-14仅在迁移重要fixture后删除旧templates树与`tests/pdf.templates.test.tsx`；原测试只出现在pre-migration命令，后置命令均使用正式PDFKit套件。按全部前置依赖的传递闭包检查，后续写/读/测试路径没有引用已经删除的文件；所有由前置票创建的路径，其creator确实在依赖闭包内。审计摘要见`path-audit.json`。
