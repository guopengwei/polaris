# <ID> 实施结果

执行者：<agent>  
独立复审者：<different agent>  
起始 SHA：<sha>  
完成 commit：<sha(s)>  
结论：<done / blocked-decision / blocked-environment / needs-rework>

## 问题、选择与实际改动

说明真实行为、为何选择该方案、Deletion Test 结果；列出新增接口及真实 caller。

## Caller closure

| 原入口/消费者 | 新入口/处理 | 证据与测试 |
| --- | --- | --- |
| <path:symbol> | <migrated/deleted/retained with reason> | <path/test/output> |

## 删除与兼容

| 旧实现/依赖/配置 | 删除结果 | 必须保留的消费者/退出门 |
| --- | --- | --- |
| <item> | <removed or retained> | <exact evidence> |

## 验证

| 命令 | SHA/环境 | 退出码与结果 | 证据文件 |
| --- | --- | --- | --- |
| <actual command> | <sha/runtime> | <pass/fail/blocked/not run> | <log> |

不要把计划、未执行、远程 CI 其他提交或 mock 替代验证写作本地通过。

## 不变量与边界

说明授权、临床输出、数据/wire 兼容、恢复、付款、性能和并发中适用的验证；不适用项写理由。

## 独立复审和回滚

记录 reviewer 的具体问题与处理；回滚 commit/顺序、是否涉及已写数据、为何没有破坏性迁移。

## 后续与决策

只记录新证据产生的任务；不要把本票未完成的迁移转成“以后优化”然后标 done。
