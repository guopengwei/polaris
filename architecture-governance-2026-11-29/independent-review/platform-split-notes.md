# 平台执行票最终拆分说明

固定基线：`7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`。主交付是 `ticket-splits.json`，包含 metadata、replacements、dependency_rewrites 与全部最终票；本文件只说明整合要点。未修改产品源码或 root package。

## 工单映射

| 原票 | 最终票 | 闭环范围 |
| --- | --- | --- |
| PL-02 | PL-02A | 立即修复合法 0 回退为200；保留其他数值/读取/单位行为 |
| PL-02 | PL-02B | needs-info；先取得各环境与 rollback 的单位证据，再迁移三个消费者并删除旧换算 |
| PL-04 | PL-04A | 单一 sink/envelope，迁移现有 named logger/type import 与 reporter 输出链 |
| PL-04 | PL-04B | 75个具名App文件的直接console迁移；保留5个精确DEV-only primitive诊断例外 |
| PL-04 | PL-04C | 13个具名Worker文件的直接console迁移；保留runtime/ACK/recovery/metrics语义 |
| PL-08 | PL-08A | Vitest环境分区与discovery完整性，先不提高并发 |
| PL-08 | PL-08B | 仅迁移后、未seed/admin的不可变bytes缓存；每context克隆并保留原seed/admin语义 |

其余 PL-01/03/05/06/07/09/10/11 以同ID完整替换原票。最终 **15票：14 ready-for-agent、1 needs-info**。这里 ready 代表描述足以派发，仍须遵守各自依赖和文件锁。

## 关键收尾保证

- **PL-01 已包含 runtime SSOT 闭环。** `app/lib/env.server.ts` 和 `workers/shared/bindings.ts` 纳入写锁；manifest生成纯App字段schema及Worker raw scalar types，两个真实入口消费生成物并删除旧重复声明。只保留跨字段、credential、binding和历史billing适配等不同职责。前后parity保护exact-true、staging、public-env白名单、单位与默认值；不是再加一份未接线manifest。
- **PL-03 当批迁移全部既有 policy 消费者。** App logger、Worker logger、reporter 同用一个纯策略，并立即删除两个旧redactor；不把新旧双轨拖到PL-04。
- **PL-05 依赖 PL-11 与 PL-09。** 先有schema/trigger基线及唯一exact-edge门禁，再做source-only无DDL重连；catalog的SCC例外由本票删除。
- **PL-06 保留真实权限细节。** confirmed Manage且rollout关闭时，effectiveAccess=view，`review.resolve`、`document.write`、`analysis.recover`仍true；不能由View标签重新推导权限。`request-manage-access` action仍403/read-only。
- **PL-07 按事件/target判required gate。** PR正常不适用staging-browser，不能让所有skip都fail；已要求同SHA与真实staging部署标识。只证明workflow声明production environment，未核实required reviewers/branch protection。
- **PL-08B 保留默认admin。** `seed:false`仍创建默认admin及credential，返回的env/db/sqlite/queues/metrics/dispose名称不变；不通过少做fixture来假装优化。
- **PL-09 是有限静态规则。** route loader/action合法server imports不等于浏览器泄漏；记录词法图、动态加载、alias和任意SQL边界，不伪称全程序证明。
- **PL-10 明确新增翻译专属测试。** 基线没有此测试，不以底层 `llm-cache.test.ts` 冒充翻译调用覆盖。
- **PL-11 不允许自动修表。** 历史SQL/meta保持hash；只读本地验证，application transaction/batch没有ledger例外；真实DDL漂移另票。

## 精确锁与验证

`logging-callers.json` 来自TS AST直接console调用及具名logger/redactor/reporter导入，并额外盘点tests/scripts静态与mock引用。95个直接console文件包括合法sink，不能写作95个漏洞；Worker logger的`console.bind`由sink盘点单独覆盖。

`ticket-splits-validation.json` 记录：216个独特existing write paths、45个baseline测试路径全部存在；read-only/migration输入也逐路径检查；无glob锁、无缺失dependency ID、依赖DAG无环。新建文件与由前置票创建的文件单独标记，后者都有明确创建者。未重新执行产品测试。

`package.json`、`config/architecture.json` 和具体交叉文件采用单写/串行集成。PL-04B/C可以分别开发，但catalog ratchet变更仍由集成owner顺序合并；不能按“都是日志”忽略与FE/WF票的同文件冲突。

## 再次独立复审 root 当前正文

再次阅读当前 `REVIEW.md`、`TARGET_ARCHITECTURE.md`、`VALIDATION.md`：此前route误分类、D1 trigger措辞、OpenRouter不可达断言、自动processor fallback、静态边与bundle混淆、audit匹配与可利用性混淆均已被纠正，未发现新的阻断性事实错误。

建议同步两处设计措辞：R01不应让拆分security jobs等待性能预算修复，两者可独立推进；R11将“只读种子数据库clone”精确为“仅迁移后的未seed/admin bytes，每context执行既有seed/admin”，与最终PL-08B一致。这两项已发送root，未直接改其文档。
