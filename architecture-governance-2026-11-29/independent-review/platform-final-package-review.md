# 最终实施包独立 QA

审查基线：`7e092c51a33f51e2673e4ca8d5f7d23b45a57e14`。日期：2026-11-30。审查者：platform reviewer。

审查对象：整合后的 `tickets.json`、`tools/package.py`、`AGENT_RUNBOOK.md`、`EXECUTION_PLAN.md`，以及 PL-01/03/04A/B/C/05/06/07/08A/B/09/10/11 与 SEC-01 的规格及生成正文。没有再次运行产品测试、部署、访问患者数据或远程系统。

## 结论

**实施包的结构验证通过，关键平台约束在归一化与正文生成中没有丢失。** 首批推荐、依赖、精确写锁及 needs-info 门语义正确。没有发现需要增加产品重构工单的新缺口。

本次提出的元数据收尾已经闭环：PL-03/PL-04A 的四个旧文件已填入机器可读 `deletion_inventory.paths`，PL-04B/C 的新日志入口已声明为由依赖创建的只读契约。另增加 PL-04A → WF-04-PUB 的前置约束，避免 logger 迁移和 Engine 退出没有先后顺序。最终只读再验证通过；没有剩余平台规格阻断项。Python缓存不属于交付内容，应在打包时排除。

## 实际验证结果

执行的只读命令：

```bash
python .scratch/architecture-governance-2026-11-29/tools/package.py validate \
  --repo /workspace/scratch/76f2245a1e4b/polaris-source
```

返回 `exit 0`、`ok: true`，没有 errors 或 warnings：

| 项目 | 结果 |
| --- | ---: |
| 工单数 | 61 |
| Frontend / Workflow / Platform / Security | 16 / 29 / 15 / 1 |
| ready-for-agent / needs-info | 58 / 3 |
| todo / blocked-decision | 58 / 3 |
| 前置依赖边 | 65 |
| 精确写冲突对 | 139 |
| 现存测试引用（去重） | 166 |

额外逐项检查全部 scope 中标为基线现存的路径是否真的存在于 `polaris-source`，结果无缺失。对 verification 文本提取的 **235 个不同测试路径**，均为真实基线文件或有明确创建票的计划文件，无未分类测试路径。

该检查只证明计划路径、引用及生成内容一致，不代表这些计划测试已经实现或产品已经重构。原始记录见同目录 `final-package-validation.json`；最终复核 catalog SHA-256 为 `0e771098dd17f997b2028ee354936ad74a66b176b5bfbebcbc61d6a04ce658b7`。

## 规格保真与权限边界

| 重点 | 复审结果 |
| --- | --- |
| PL-01 runtime SSOT | 保留真实生成接线：App server schema、Worker scalar types实际消费manifest派生物；两个运行文件都在写范围；旧重复字段/default删除；exact-true、staging credentials、publicEnv白名单和billing兼容都有parity保护。 |
| PL-02A / PL-02B | 零额度修复可独立执行；历史units切换为needs-info，须有逐环境/rollback证据；不因零值票完成声称全部billing已归一。 |
| PL-03 | 三个真实输出链当批迁移到同一policy；没有把两个旧redactor留给下一票删除。 |
| PL-04A/B/C | 47条named import记录、75个App direct-console文件、13个Worker文件与精确scope保留；五个DEV-only primitive例外与CLI/sink例外没有丢失。 |
| 日志副作用 | error-reporting保留metrics职责，alerts/audit不被当作重复console删掉；provider/terminalizer/ACK/retry顺序保持。 |
| PL-05 | 依赖恰为PL-11和PL-09；catalog属于dependency-created写锁，source-only/零DDL/历史SQL不变要求保留。 |
| PL-06 | confirmed Manage-off仍有review.resolve、document.write、analysis.recover；有效View标签不能推出全只读；request-manage-access保持403/read-only。request与actor的HTTP差异保留。 |
| PL-07 | event/target-specific required gate完整；PR不因正常staging skip永久失败；required reviewers管理设置明确UNVERIFIED，未虚构现有审批。 |
| PL-08A/B | project分类与bytes缓存分开；不直接提高并发；seed:false仍建默认admin；context返回名称和冷迁移路径保持。 |
| PL-09 | lexical graph、React Router export/build边界、非字面量dynamic及任意SQL分析限制明确；没有将词法import closure当完整浏览器可达性证明。 |
| PL-10 | 新翻译专属测试明确是计划新增；底层LLM cache测试不冒充翻译调用覆盖。 |
| PL-11 | 只读结构基线与trigger合同；禁止application transaction/batch，ledger无豁免；不自动修表，不把DDL藏在源代码重组中。 |
| SEC-01 | 匹配记录与可利用性分开；MagicLink配置条件、runtime依赖路径、实施时重新核对补丁版本、最小升级及真实auth回归都有明确要求。未授权真实账号攻击、部署或任意大版本升级。 |

## 调度与执行协议

只读调用调度函数得到首批 **SEC-01、PL-03、FE-04A**，与新 `EXECUTION_PLAN.md` 一致，三者写集合不相交。PL-04A仍因PL-03/PL-09未完成而被阻止，PL-05仍因PL-11/PL-09被阻止；三个needs-info票没有被推荐。

`ready-for-agent` 在runbook、生成正文和计划里均说明为规格充分，不等于依赖已整合。执行状态、锁、独立review、完整integrated SHA及done所需证据被分开管理。新增scope属于集成协调，不要求重复向用户确认普通可逆改动；临床/价格/权限/破坏性迁移仍有明确决策门。

另外核对WF-08五个家族的写集合，确实没有相交。这个结果不代表没有共享语义风险，计划明确让集成者继续审查read/write提醒与公共契约。首批和后续批次不包含远程部署、真实provider调用或患者数据验证的暗含授权。

## 已闭环的元数据收尾

已确认实际值如下：

```json
{
  "PL-03": {
    "deletion_inventory": {
      "paths": [
        "app/lib/utils/redaction.server.ts",
        "workers/shared/redaction.ts"
      ]
    }
  },
  "PL-04A": {
    "deletion_inventory": {
      "paths": [
        "app/lib/utils/logger.server.ts",
        "workers/shared/logger.ts"
      ]
    }
  }
}
```

已遍历整套61票：PL-03后代为PL-04A/B/C，PL-04A后代为PL-04B/C；没有后代的write/read_only/tests依赖这些被删路径。`error-reporting.server.ts`必须保留，不属于删除名单。

PL-04B/C现已各把 `app/lib/observability/logger.ts`、`app/lib/observability/redaction.ts`加入`scope.read_only`及`scope.dependency_created`；两者分别由祖先PL-04A/PL-03创建。这使后续policy变更产生精确read/write提醒，没有新增产品工单或新权限。

此外，`WF-04-PUB.depends_on`现已包含`PL-04A`，使logger调用者迁移先于Engine阶段提取/退出；validator可拒绝无先后关系的删除/使用冲突。其余票数、写冲突数和既有测试数未改变。

审查中观察到 `tools/__pycache__/package.cpython-312.pyc`。它可能由Python模块导入产生，后续验证已使用`python -B`；打包时应排除运行缓存。没有对root文档、产品源文件或执行状态做手动修改。

## 再验证记录

root更新目录并render后，已执行同一只读validator：`exit 0`，61票、65条依赖、139对写冲突、166个既有测试引用，errors/warnings为空。四项元数据修正、WF-04-PUB新增前置、PL-01 runtime写范围及PL-05双依赖均逐项断言通过。

另核对最终源代码一致性：`polaris-source` HEAD仍为固定基线；`polaris-review`相对该基线的diff除审查包路径外为空，app/workers/config/scripts/tests没有未跟踪产品文件。没有应用实现更改，也没有再次运行应用测试。本次平台最终复审状态：**closed / pass**。
