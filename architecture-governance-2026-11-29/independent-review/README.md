# 独立复审与纠正记录

三条审查线彼此复核业务语义，并在根代理组装后重新核对可派发性。原审查记录保留发现时上下文；最终结果以各`*-final-package-review.md`、本表和最新包校验为准。没有把计划审查误记为产品测试。

| 发现 | 采取的修正 |
| --- | --- |
| `.test.ts`通知API被文件名误分类 | 从route注册识别生产入口，全部计数/图/digest重算 |
| 把类型环当值环、把60imports当浏览器runtime | type/static/dynamic分图；R09明确含server imports |
| D1 ledger trigger豁免歧义 | 所有票继续禁止application transaction/batch |
| Summary/MTB刷新被误当只读 | scheduler先保callback；Summary读写分离独立needs-info |
| SO既有poll遗漏candid范围 | 保留现有观察，要求权限/语言/candid对等证据 |
| locale源行数被误当首屏根因 | 实际产物验证trial chunk不在六条initial chain；性能与dead locale票分开 |
| 多家族/多阶段票过宽 | 实例化各family/phase/日志/测试环境闭环，父epic不派发 |
| strict phase parser可能拒绝旧消息 | WF-09先inventory，WF-06先约束新producer，历史解码保留 |
| 模型auto/显式provider被混淆 | 保留Google auto fail-closed；不把URL分支称不可达 |
| 配置manifest可能成为第三权威 | PL-01实际生成并迁runtime schema/raw types，删重复定义 |
| Document类型adapter被误列需要新统一层 | 确认已共用SQL权威，撤回无价值抽象，仅迁真实重复机制 |
| 前端6票的备选被组装器误填平台内容 | 按lane/ID采用独立前端设计；16个design和6组备选逐字符串复核 |
| Trial Engine可先删后被logging票引用 | WF-04-PUB增加PL-04A依赖；工具拒绝无顺序delete/use |
| 迁移后测试和删除前PDF基线说明遗漏 | 明确保留已转生产phase的历史test文件名；PDF pre-migration命令单列 |
| 调度只校验状态、返工自动解锁 | 完整生成文档一致性、包内路径、canonical scope、显式locks_held、done整合SHA与独立reviewer |

最后包校验覆盖61票、65条依赖、139对写冲突、166个唯一已有测试引用；DAG无环，前置新文件有生产者，无删除后必需消费者。十二个只读内存负例探针验证了调度/路径/状态防护，见evidence。它们验证工单包，未运行或完成任何产品改动。
