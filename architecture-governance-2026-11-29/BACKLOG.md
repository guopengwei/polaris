# 优化任务池与待确认事项

执行票的唯一列表是 [TICKET_INDEX](TICKET_INDEX.md)，计划源为 `tickets.json`。本文件只保存无法从代码审查安全决定的事项，以及下一轮触发条件。缺少一种生产事实，不会阻止不依赖它的本地重构。

## 1. 三个显式决策门

| ID / 对应票 | 尚缺事实或决定 | 可先完成的安全工作 | 解锁证据与决定者 |
| --- | --- | --- | --- |
| DEC-01 / PL-02B | 各环境历史 price/trial 原始值的真实单位；是否仍有依赖按9换算的部署或运营输入 | PL-02A修0额度；PL-01变量定义和runtime parity；建立合成输入矩阵 | Billing/运营owner提供不含secret的环境与单位清单、现行有效单价对照；明确规范per-credit单位与过渡输入策略。新读值必须保持既有有效价格，历史ledger不重算 |
| DEC-02 / WF-13-B | 旧snapshot缺manifest时能否重建精确来源；缺失/空manifest的既有含义；无法恢复时允许新执行还是review/block | WF-13-A做S1→S2合成复现、库存查询定义和历史codec清单 | Clinical/domain owner与维护者确认不可恢复来源的明确状态及新执行规则；保留历史报告阅读和真实provenance；不得把今天最新来源写成过去事实 |
| DEC-03 / FE-01D | 没有浏览器revalidation时Summary是否仍可刷新snapshot、生成并恢复派发；新的观察契约与现行语言/权限/任务范围是否对等 | FE-01A/B只归一调度并保留callback；FE-01C验证真实loader/request/sweeper接缝 | 真实生产seam的无浏览器恢复测试、outbox/cron覆盖、语言和scope对照；维护者确认等价后才能分离命令与观察。不先假定新status endpoint存在 |

这些票为 `needs-info`，初始执行状态 `blocked-decision`。完成前置票不自动解锁。集成者在证据与决定到位后更新 `decision_evidence`，明确采纳的契约，移除已解决的gate并把triage改为ready，再生成工单。保留历史决定记录；不要只改一个状态字使调度器放行。

## 2. 兼容与外部证据任务池

| Backlog ID | 现有证据 | 下一步与退出门 | 当前处理 |
| --- | --- | --- | --- |
| COMPAT-RETIREMENT | 存在run-all v1/v2、runtime flags、legacy queue/checkpoint、report codecs和同步Worker入口 | WF-09记录writer/recovery/reader/rollback；按真实producer停止、inflight/retry/DLQ/drain窗口、release rollback、历史读取约定逐项实例化退休票 | 不提前删除；本地inventory/gate可先完成 |
| COMPAT-LANGUAGE | `case-refresh-run-all-compat.server.ts`中部分投影硬编码en | 确认canonical-English内部表示与对外display contract；用非英语fixture证明是否为缺陷，再建立独立行为修复 | 不混入纯台账票，未认定当前用户语言错误 |
| PROVIDER-ENDPOINT | exact hostname拒绝与URL substring header规则不同；合成URL可进入header分支 | 明确获准的proxy/base URL、header含义及旧客户端；若无真实需求则按caller closure删多余分支，若有需求则统一URL解析契约 | 不称不可达、不恢复auto跨processor fallback |
| FE-I18N-CONTROLS | Trial Results的V4_COPY部分应用控件仍与临床输出fallback混在一起 | 将控件copy迁到唯一dictionary keys，按每个发布locale完成真实文案review与coverage；临床英文产物notice须保留到内容真的翻译 | 需要locale review，独立于FE-11A性能与FE-11B死loader删除 |
| RELEASE-GATES | workflow声明production environment，但管理端required reviewers/branch protection未核验 | 有管理权限时只读核对事件矩阵和实际保护；启用/更改管理设置作为独立动作记录 | PL-07可先修源码CI，不假称保护已开启 |
| BROWSER-BASELINE | 固定CI staging browser为skipped，本轮未持有合成登录/外部服务验证证据 | UI/发布阶段按已有Playwright项目和测试帐号运行375/768/1024/1440、RTL、auth与关键流程；记录实际环境 | 不把unit/build通过当成E2E已通过 |
| DEPENDENCY-EXCEPTION | audit匹配条件与真实运行依赖需要SEC-01逐项核验 | 优先最小兼容补丁；若没有兼容修复，明确advisory、暴露面、缓解方案、owner和复核日后单独决定 | 不默认豁免、不过期ignore、不关闭安全检查 |

## 3. 未选用的方案

当前不建立微服务拆分、新ORM、新全局状态库、通用工作流引擎、每表Repository或万能Report。不同临床家族、SSE与polling、可丢cache与durable checkpoint、request/actor授权adapter分别保留真实职责。这些不是“欠债待统一”，不进入下一轮重复治理。

不重命名所有文件以制造形式一致，不以缩短LOC评估单票。没有具体消费者、风险和可验证收益的新抽象，不纳入任务池。

## 4. 下一轮扫描与收敛标准

在每批整合SHA重扫依赖、配置parity、caller/deletion清单和route budgets。新问题进入任务池时必须包含：真实入口、影响、至少两个方案、选定方案、明确owner、闭环范围、删除目标、测试和阻塞事实。

完成可安全执行的高价值票后，若仅剩以上外部证据或产品决定，结束本轮并给出这些准确阻塞；不因为目标图还有空白继续创造目录。预算到达时优先收尾已开始闭环，记录未领取票和已完成commit，不能把半迁移标done。
