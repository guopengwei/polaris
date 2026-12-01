# 审查与工单工具

这些工具不执行产品重构、生产查询、部署或远程issue创建。计划工具使用Python标准库；源码盘点/前端复现使用仓库锁定的TypeScript/Vite依赖。

## package.py

```bash
python tools/package.py validate
python tools/package.py validate --repo /path/to/polaris-at-7e092c51
python tools/package.py next --limit 3
python tools/package.py render
```

包位置从脚本自身确定。validate检查必填项、ID与依赖无环、canonical精确路径、existing/new/dependency-created区分、前置创建者、删除顺序、生成正文一致、持锁冲突、done证据和本地Markdown链接。`--repo`额外检查基线测试文件存在；源码迁移后按实际整合基线维护票，不能忽略真实删除。

next在依赖整合、triage/gate允许、没有写锁冲突时推荐候选。`--limit`是新增建议数量；集成者控制总并发并复核跨文件语义冲突。它不领取、不写状态、不执行命令。

render从tickets.json生成issues、索引、依赖和冲突文件，保留Comments。它先检查ID/依赖和包内唯一路径。执行状态独立保存，不因render自动完成任务。校验通过只说明包的一致性，不证明应用架构已修复。

## scan-architecture.mjs

```bash
node tools/scan-architecture.mjs /path/to/polaris /tmp/polaris-architecture-evidence
```

第三个可选参数是另一个已安装依赖的同项目根目录，仅用于提供TypeScript。工具读取Git跟踪文件、真实route注册、TS AST和tsconfig，写导入边、SCC、exports、schema declarations、模块规模与sha256。记录commit/tree/scoped dirty/digest；dirty源码不能仅凭相同HEAD冒充同一基线。

语法value import不保证构建后运行，type与dynamic分开；未解析的+types/Markdown/CSS不是坏import。nonliteral加载、queue/cron、service binding和持久化调用由人工图与caller inventory补充。它不是未来的架构CI实现；PL-09负责把准确规则接入门禁。

## bundle-contributors.mjs

正常安装固定依赖并完成production build后运行：

```bash
node tools/bundle-contributors.mjs /path/to/polaris /tmp/bundle-contributors.json
```

读取既有React Router manifest，沿当前budget规则统计六类route的JS inclusion、Node gzip和共同assets。没有package级sourcemap归因，不改变阈值/CSS口径。移除某import的收益仍需A/B build证明。

## reproduce-meta.mjs

```bash
node tools/reproduce-meta.mjs /path/to/polaris /tmp/meta-reproduction.json
```

使用Vite加载真实features/contact route的exported meta，分别传缺root与无效root dictionary；捕获异常写JSON。**exit 0只表示表征脚本完成，不表示应用修好。** 固定基线四次调用均TypeError；FE-04A新增回归需要求安全结果。脚本关闭内存middleware server，不调用业务外部服务。

## 文件完整性

`MANIFEST.sha256`列出交付包内文件摘要（不含自身），供解压后校验。它不验证Git远端、真实生产数据或运行时行为。修改计划后重新生成交付清单，不把历史摘要当成后续修改的允许列表。
