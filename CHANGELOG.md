# Changelog

本文件记录 dsh-openkodo 的显著变更。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

### Changed

- 适配 DSH 0.3 与 pi-ai 1.10.0：插件最低要求 DSH `>=0.3.0-rc.4`、Cordis `~4.2.1`，改用 `TranscriptContext` 流接口；测试迁移到 0.3 的会话构造 API，构建与许可证同步更新到 pi-ai 1.10.0。

## [0.8.3] - 2026-12-12

### Added

- **逐模型默认推理等级**（[#3](https://github.com/miluli-web/dsh-openkodo/issues/3)）。在「模型」中选择模型，再设置「默认推理等级」，改动即时保存。可选项随模型和协议变化，支持思考预算的模型还可以选择已添加的预算预设。
- 会话中手动选择的等级优先，包括 Off。会话选回“默认”后，后续请求会跟随模型设置。模型设置为“不指定”时，使用网关默认值。

### Fixed

- 从 OpenAI Responses 回退到 Chat Completions 时，按 Chat 协议重新校验推理选项。若已保存的默认等级不可用，插件会提示并保留该设置，本次请求使用网关默认值。

## [0.8.2] - 2026-12-10

### Added

- **免费模型**：网关以 0 价格提供的模型（当前为 `subq-savant-1.4`）不再被当成「未公布价格」。模型列表、模型选择器与参数页显示「免费」并配绿色徽章；月度规划按网关公布的开通套餐列出该行，标注「免费」，不占套餐额度、不渲染滑块。
- **套餐归属以网关为准**：新增读取公开目录的 `plan_codes`，模型是否属于某个套餐优先按它判断；为空时仍按该套餐是否公布上限判断。

### Changed

- **网关 5xx 的退避与报错**：响应头没有 `Retry-After` 时改用错误体里的 `retry_after`（上限 1 小时），不再在故障窗口内用约 15 秒耗尽 5 次重试；Cloudflare 的整段 JSON 报错折叠为一行摘要，并保留 `ray_id` 便于报障。

### Fixed

- **零价被误判为无单价**：列表价允许为 0，off-peak 字段仍要求大于 0，避免把「未提供错峰价」当作免费。

## [0.8.1] - 2026-12-08

### Changed

- **侧边栏额度卡片不再被裁剪**：卡片宽度改为按侧栏实测宽度自适应，顶栏拆成「品牌 + 按钮」与「账号控件」两行，标题与账号名不再被压成省略号。
- **月度规划页面的交互与加载**：每行开关默认开启；列表只呈现当前套餐包含的模型，切换 Lite/Go/Pro/Max 即时显隐；用量未就绪时显示「正在读取用量…」与占位符，而不是误导性的 .00。

### Fixed

- **已用模型的滑块可以继续往上加**：月度规划里，用过的模型此前整行锁定（开关与滑块都禁用），无法再为它分配。需求是「下限而非锁定」：已花费金额固定，额度内剩余部分仍可手动滑动（如总额 100、已用 10，剩余 90 可拖）。滑块最小值改为已用金额、值显示「已用 + 追加」，拖动只改追加部分；开关保持锁定，已用部分不能取消勾选；进度条把已花费段与追加段分开绘制。
- **规划金额不再越过新套餐的额度**：切换套餐时保留的分配此前只按「新套餐是否包含该模型」过滤，不做金额截断——在 Go 下给 Haiku 分配 $20，切到上限 $5 的套餐后仍显示 $20，请求数也按四倍于官方公布值计算。现在每次计划变化（切换套餐、额度数据到达、本期花费增长）都会按行序重新截断保留的分配；套餐不包含或目录已下架的模型，其残留分配不再计入总量、进度条与请求数（已花费部分仍计入）。切换账号时规划从空白开始，不再沿用上一个账号的分配与套餐预览。
- **规划的边界情况不再算出错误数字**：官方公布的 0 额度现在按「不包含」处理，不再落到整个池子的分母；用量数字不可用（NaN）时回落到已知值而不是显示 NaN%；目录里重复的模型 id 只规划一次；零费率不再除出 Infinity 次请求；进度条同一模型的已花费段与追加段不再共用 React key。
- **紧凑计数不再显示 1000K**：999,999 此前显示为 `1000K`（一位小数进位后未升单位），现在进位到 `1M`，999,999,999 同理进位到 `1B`。

## [0.8.0] - 2026-12-07

### Added

- **「月度规划」标签页**：把一个月的套餐额度分配到各模型，滑块显示能换回多少次请求。已用过的模型自动勾选并**固定**为实际花费，滑块只能分配剩余额度；官方规划器只能从零手动拖动。固定额按最近 5 小时各模型的请求占比分摊本期花费（网关只提供按模型的 5 小时请求数，不提供按模型的月度花费），界面上写明了这一点。可切换套餐预览升级后的余量。每个模型按自己的额度计算占比，进度条按模型分段显示。

### Fixed

- **新增 Lite 套餐，Max 上限已上调**：`KODO_PLANS` 补入 `lite`（$4.99/月、$40 池、5 小时 $10、每周 $20），Max 的 5 小时上限从 $250 改为 $400、每周从 $500 改为 $625，数值取自官方 `GET /api/public/plans`。此前插件不知道 `lite`，Lite 用户的账号会被 `assertAccounts` 整个拒绝，倍率也按错误的 $100 池计算。
- **未知套餐不再让插件拒绝账号**：套餐校验从「必须命中已知列表」改为「必须是合法套餐码」。官方新增套餐时，账号列表不再整体失效，估算则回落到默认套餐。代价是一个形状合法的拼写错误也会被接受——它只影响估算用的池子，而拒绝真实新套餐会让所有账号不可用。
- **每个模型的额度不再都显示整个池子**：规划器此前把 `plan.poolUsd` 当成每个模型的额度，因此 Haiku 在 Go 套餐下也显示 $100，而官方对它的上限是 $20。现在从 `GET /api/public/plans` 的 `model_allowances` 动态读取每档套餐对每个模型的上限（`openkodoUsage.readAllowances`，带 30 分钟缓存），并按官方的共享池语义计算：用掉某个模型一半的额度，其他每个模型也只剩一半。套餐未列出的模型显示「不包含」且不可分配；读不到额度时退回「每个模型都可用整个池子」并在界面上说明。
- **切换套餐不再清空已分配额度**：切换套餐时按模型保留读者已选的金额（超出新套餐额度的会被截断），新套餐不包含的模型连同其分配一起移除——保留它会声称该套餐根本花不掉的池子。
- **滑块长度不再随其他模型变化**：滑块的取值范围固定为模型自己的额度，其他模型占用池子时滑块长度不变，只在拖过头时停在剩余额度处。此前滑块的 `max` 会被收窄，先拖满一个模型再去看另一个，会发现它的滑块「变短了」。
- **进度条改为按模型分段**：每个已分配模型占一段、按模型列表顺序排列，颜色交替区分；已用（固定）部分用不同色调，让读者看出这 80% 是哪几个模型占的，而不只是一个总量。
- **请求数显示取整到百位**：数值仍按网关公布的每档额度精确计算，仅显示时取整，与官方规划器的观感一致（如 8,835 显示为 8,800）。
- **侧栏额度卡片标题被截断**：卡片头部在 216px 内要放下文字标、账号徽章和两个按钮，15px 时需要约 197px 而实际只有 192px，标题显示成 `OpenKo...`。字号改为 13px（约 188px）。省略号与可收缩宽度保留，侧栏被拖窄时标题仍会让位而不挤走相邻插件。
- **Lite 标签未标注价格**：其他套餐标签都带价格（`Go ($9.9)`、`Pro ($19.9)`、`Max ($99)`），Lite 只写了名称。已改为 `Lite ($4.99)`，并加断言要求每个套餐标签都以价格结尾。
- **`CHANGELOG.en.md` 未随包发布**：`package.json` 的 `files[]` 只列了 `CHANGELOG.md`，英文版一直没进安装包。已补入，`scripts/check-pack.mjs` 的必含路径同步加上一条。
- **发布说明的对比链接不再依赖 git 标签**：`scripts/release-notes.mjs` 改为从 `CHANGELOG.md` 的版本标题推导上一版本，浅克隆（无标签）下也能生成 `Full Changelog` 链接；仓库地址在读不到 git remote 时回退到 `package.json` 的 `repository.url`。`tests/release-notes.spec.ts` 恢复对对比链接的无条件断言并逐版本钉死期望链接；compat 任务不再重复跑发布说明测试。

## [0.7.0] - 2026-12-06

### Added

- **概览页顶部五张用量卡片**：套餐已用、用量余额、请求数、TOKENS、套餐。此前概览页直接进账号卡片，读者要回答「这个月还剩多少」得先滚到额度窗口、再自己把三个窗口的数字相减；现在一眼就能读到。
  每张卡的数字都直接来自网关 `GET /api/plugin/usage` 的 `usage` 子对象与额度字段，插件只做「网关分开给出的部分」的换算：套餐百分比由卡片上显示的两张金额反算，所以 `$6.86 / $100.00` 下面一定是 `6.9%`，不会出现独立计算导致的第三个数。
- **`KodoPeriodTotals`**：契约新增本周期累计（请求数、输入 token、输出 token），由 `src/usage.ts` 从 `usage.requests` / `usage.input_tokens` / `usage.output_tokens` 读出。`usage` 块缺失或字段不是非负整数时只丢弃累计值，不影响窗口读数——窗口是页面上告警的依据，不能被一个统计块拖垮。
- **`src/client/usage-summary.ts`**：把五张卡的换算抽成不依赖渲染的纯函数，`formatCompact` 负责 `2.3K` / `812.8M` 这类压缩显示（千以下精确、千与百万保留一位小数、去掉多余的 `.0`）。

### Changed

- **缺数据的卡片直接不显示，而不是显示 0**：仪表盘上「真的是 0」和「不知道」长得一模一样。钱包账户只有余额、没有套餐池，那里显示 `0%` 会是错的；请求数与 TOKENS 在网关不给 `usage` 时同样缺省。

### Verification

用真实网关返回的载荷实测渲染：`credits_included_micros: 100000000`、`credits_remaining_micros: 93446687`、`input_tokens: 811446030`、`output_tokens: 1317528`、`requests: 2250`，页面得到 `6.6%` / `$6.55 / $100.00` / `$93.45` / `2.3K` / `812.8M` / `811.4M in / 1.3M out`。`tests/overview-summary-live.client.spec.tsx` 把这份真实载荷钉成回归用例。

## [0.6.1] - 2026-12-06

### Changed

- **发布说明改为固定格式**：Release 正文照上游 `deepseek-ai/deepseek-harness` 的形态生成——顶部 `[中文](#cn-vX.Y.Z) | [English](#en-vX.Y.Z)` 锚点链接，中文段落与英文段落各自一套条目，末尾 `Full Changelog` 对比链接。新增 `npm run release:notes <version>` 从 `CHANGELOG.md` / `CHANGELOG.en.md` 渲染正文，不再手写。
- **修复发布正文的段落错位**：缩进续行（同一要点的第二段）曾被当成独立段落，结果被排到 `Full Changelog` 之后；现在并入上一条要点。`tests/release-notes.spec.ts` 加了一条回归断言，逐版本检查正文最后一行只可能是对比链接或要点。
- **`npm run release:publish <version>`** 一步发布：正文写入 UTF-8 临时文件后交给 `gh`，避免 Windows 下经 shell 重定向被改写为 UTF-16 而在页面上变成乱码。
- **新增 `CHANGELOG.en.md`**：12 个版本的条目全部译成英文，与中文版逐版本对齐。`tests/release-notes.spec.ts` 把「两版版本列表一致、小节集合一致、两个锚点都在、中英各自成段、对比链接正确、每个已发布版本都能渲染」钉成断言。
## [0.6.0] - 2026-12-06

### Removed

- **用量历史功能整体移除。** 历史页、`usageHistory` / `usageHistoryDays` 两个设置项、外观页的开关与保留天数输入、`openkodoHistory` 远程命名空间、本机 `${DSH_HOME}/storages/dsh-openkodo/usage-history.json` 落盘，以及配套的 CSV / JSON 导出，全部删除。
  原因：该功能依赖网关的每次请求花费上报，而网关对流式响应只声明 `trailer`、从不真的发送（原始 TCP 字节的结尾是空 trailer 块 `0\r\n\r\n`，`undici` 的 `trailers` 恒为 `{}`）。0.5.2 曾用响应体 `usage` 帧乘目录单价估算，但估算值终究替代不了网关自己的账目，与其长期显示一个「仅供参考」的数字，不如先把这个入口撤下来。
  移除后：控制台页签为**概览 / 账号 / 模型 / 外观 / 高级设置 / 关于**，插件不再向磁盘写任何用量数据。额度透视、单次请求花费（非流式响应头路径）、模型目录、多账号与故障切换均不受影响。

### Changed

- **单次请求花费仍从 `usage` 帧补算**：`creditObservingFetch` 拿不到 trailer 时，`priceOf` 注入点会用已发现目录的单价估算，用于推进额度胶囊的余额——这条路径的估算标记保留，但它不再写入任何历史文件。
- **`check:hygiene` 容忍暂存中的删除**：`git ls-files` 会列出「已 `git add` 但删除尚未提交」的路径，此时文件已不存在；检查器改为跳过这些条目而不是抛 `ENOENT`。
## [0.5.2] - 2026-12-05

### Fixed

- **历史页仍然为空（真正的原因）**：0.5.1 修的 `readConfig` 是一个真实缺陷，但不是这个症状的原因。真正的问题在网关侧——它对流式响应声明了 `trailer: X-Openkodo-Credits-Used-Micros, X-Openkodo-Credits-Remaining-Micros`，但**从不真的发送**：在 TCP 层读原始字节，chunked body 的结尾就是空块 `0\r\n\r\n`，没有任何 trailer 字段；`undici` 的 `res.trailers` 也始终是 `{}`。非流式响应则把积分放在普通响应头里，所以只有流式（也就是实际使用的路径）永远拿不到花费上报。
  现在流式响应结束时，如果没有任何真实上报到达，就用响应体里的 `usage` 帧（`prompt_tokens` / `completion_tokens` / `cached_tokens`）乘以公开目录单价算出这次请求的花费。真实上报优先，估算只在缺失时发生，并带 `estimated: true` 标记。
- **估算值不再冒充网关账目**：历史条目与 `UsageHistory` 汇总都带 `estimated`，历史页在存在估算时显示一条说明（「这 N 次请求中有 M 次按 Token 用量估算」），六种语言均覆盖。

### Added

- **`priceOf` 注入点与 `OpenKodoCatalog.current()`**：请求路径需要模型单价时从已发现的快照同步读取，不会为了取一个价格而触发目录刷新。

### Verification

用真实网关实测：一次流式请求的 `usage` 帧为 `prompt_tokens: 32, completion_tokens: 16`，按 Flash 的 `$0.15 / $0.60` 每百万单价算出 14 micro-credits（约 `$0.000014`），与网关实际扣费量级一致；同一次响应的 `trailers` 仍为 `{}`。
## [0.5.1] - 2026-12-05

### Fixed

- **历史页始终为空**：`readConfig` 对每个声明字段都直接调用其 live reference 的 `.get()`，但已有 profile 是在 `usageHistory` / `usageHistoryDays` 这两个字段加入之前写入的，宿主不会为它们建立引用。于是每次请求都抛 `TypeError: Cannot read properties of undefined (reading 'get')`；请求路径用 `observe()` 包裹观察者、按设计吞掉异常以免诊断影响请求，所以这个错误既没写进日志，也没让请求失败——表现就是「用了一整天，历史一条数据都没有」。
  现在 `readConfig` 通过带 `get` 判断的读取器取值，缺失的字段回落到 schema 默认值。这也让任何今后新增的字段对旧 profile 保持兼容，而不是把对应功能静默关掉。
  回归测试 `tests/stale-config.spec.ts` 用一份「缺字段」的 profile 复现并锁住这条路径：回退修复后该测试以同样的 `TypeError` 失败。

## [0.5.0] - 2026-12-05

### Added

- **上游错误结构化**：一次请求失败现在同时产出一组结构化事实（`KodoFailureFacts`）与原有的一句话描述：上游 HTTP 状态、网关自己的错误码与原文、**request id**、`retryable`、可重试时间、`accountScoped` / `modelScoped`、`providerUnavailable`。控制台「概览 → Provider status」把最近一次失败按字段展示，不再需要从一句长文本里找线索；日志行也按同一组字段拼出。字段与适配器实际采取的恢复路径一一对应，不会承诺代码没有执行的补救。
- **兼容矩阵扩到三条线**：新增 DSH `0.2.3-alpha.3` / Cordis `4.2.0-alpha.2`，与基线和 0.2.2 并列。为此增加 `src/client/primitives.ts` 作为宿主 UI 组件的唯一导入点，由 `scripts/retarget.mjs` 按已安装宿主决定指向包根还是 `./client`。

### Changed

- **输入栏弹层精简**：移除弹层底部「每模型 5 小时请求数」列表与「当前还可调用约 N 次」估算区。弹层现在只有三个额度窗口与上一轮花费——一眼可读的东西不该需要滚动；按模型看容量请到控制台模型页。随之移除 `GuardrailRows`、弹层内已无用的 catalog 拉取与四个孤儿导入。
- **模型选择器标记改为额度倍率**：`≈N/5h`（绝对次数）换成 `×` 倍率——一次标准请求（`100K` 输入、90% 命中缓存 + `500` 输出）占月额度池的比例，`1.00×` 为基准，`10×` 以上转告警色。算法与同网关的参考插件一致（`requestUsd × 50000 / monthlyUsd`）；倍率与套餐档位无关，绝对次数留在模型页。

### Fixed

- **重试策略断言过严**：0.2.3 给可重试代码表加了 `INVALID_TOOL_ARGUMENTS`，原来全等比较会误报；改为校验插件自己配置的那组代码。

## [0.4.0] - 2026-12-05

### Added

- **统计导出**：「历史」页新增 **CSV** / **JSON** 导出。CSV 按 `section,name,date,spent,requests` 分日 / 按模型 / 按账号三节再加一行总计，遵循 RFC 4180 引号规则与 CRLF 换行；以 `= + - @` 开头的单元格会加前导单引号，防止模型 id 之类的外部文本被表格软件当成公式执行。JSON 自带 `format` / `version` / `exportedAt` / `windowDays` / `totals` 头，脚本无需猜结构。导出由浏览器 Blob 直接落盘，不额外请求，数据仍只在本机。
- **多语言：日语、德语、法语、西班牙语**。加上原有中英，界面文案与 `locale/*.json` 的市场描述覆盖 DSH 内置八种语言中的六种。450 个文案键全部翻译、占位符逐条校验；`tests/locales.spec.ts` 把「键集与顺序一致、无空串、占位符不丢、品牌与 `ok_live_` 不译、徽章标题保留两行换行」钉成断言。
- **兼容矩阵进 CI**：新增 `compat` job，用 `scripts/retarget.mjs` 把依赖改挂到 **DSH 0.2.1-rc.5 / Cordis 4.0.5** 与 **DSH 0.2.2-rc.5 / Cordis 4.1.0** 两条已发布线，各跑一遍 typecheck、hygiene、完整测试与安装冒烟。此前「支持到哪个版本」只是文档承诺，现在每一线都被真实安装并执行。
- **`tests/compat.spec.ts`**：登记两条线的已知宿主差异（`SessionStore` fork 头字段、cordis 4.1 的 Loader 组合限制、`LlmError` 代码联合收窄、`settings.section.icon` 由宿主声明、`dsh-error` 成为 0.2.2 的 peer），并记录测试侧的对应处理，避免用一次绿灯掩盖差异。

### Changed

- **`INVALID_CATALOG` 取代本地代码**：模型「广告了但无法配置」原先抛插件自定义的 `MODEL_METADATA_UNAVAILABLE`。DSH 0.2.2 把 `LlmError` 的代码收窄为内置联合类型，自定义码不再通过类型检查；改用两条线都定义、语义也准确的 `INVALID_CATALOG`。
- **`settings.section.icon` 声明与宿主逐字一致**（`inline: true`、`owner: { size, active }`）：0.2.2 自己声明了该槽位，接口合并要求两边完全相同，否则编译失败。旧宿主没有该声明，合并后照样获得该槽位。
- **`installHostSettings` 的 `internal/config` 监听器显式标注 `this: unknown`**：0.2.2 为该监听器补了 `this` 类型，0.2.1 留空，加注解让两条线都能编译。
- **Loader 组合测试改在子 fiber 内挂载 Loader**：cordis 4.1 把 `ctx.parent` 放到注入之后才可读，根上下文没有 fiber 可挂链；两条线共用同一份代码路径。

### Docs

- README 中英双版补充「历史」页、导出、多语言与兼容矩阵说明，`docs/DETAIL` 同步。
- 新增 FAQ：`503 provider_not_configured` 的含义与插件行为。

## [0.3.1] - 2026-12-05

### Added

- **不可服务模型的可见状态**：网关会在 `/v1/models` 里先列出模型、等上游提供方接入后才真正可用。此期间该模型每次请求都返回 503 `provider_not_configured`。插件现在把这次拒绝按模型记录下来：模型页给该行一个「暂不可用」标签并在详情里写明 HTTP 状态与上游原因，开关置灰（无法通过开启它来绕过），批量开启/关闭也会跳过它。

### Fixed

- **把「提供方未配置」当成可重试的服务端错误**：503 `provider_not_configured` 此前走通用 5xx 分支被归类为 `SERVER`，而宿主的重试策略默认重试 `SERVER`，于是选中该模型会在每次退避后重复失败（表现为「重试延迟 8323 毫秒」）。现在这类响应优先归类为 `MODEL_UNSUPPORTED`：不进入重试、不冷却账号、也不触发备用账号切换——换账号或等一会儿都不会让一个尚未接入的上游提供方出现。

## [0.3.0] - 2026-12-05

### Added

- **用量历史看板**：新增 `History` / 「历史」标签页。每次请求上报的 `X-OpenKodo-Credits-Used-Micros` 现在会记录在 `${DSH_HOME}/storages/dsh-openkodo/usage-history.json`，控制台据此画出每日花费柱状图，并按模型、账号拆分排名，给出总花费、请求数、每次平均与最忙的一天。窗口可切 7 / 14 / 30 / 90 天，日期桶按**读者本地时区**切分，空白天也保留，坐标轴不会跳格。
- **可关闭、可清理**：「外观」页新增 **记录用量历史** 开关与 **保留天数**（0 表示只停止记录、不删除已有数据）；历史页提供 **清空历史**，同时清内存与磁盘。默认 30 天、上限 20000 条与 8 MiB，写入走临时文件原子替换，写入失败只影响持久化，不影响页面读到的内存数据。
- **`src/history.ts` / `src/history-service.ts`**：历史缓冲区按 500ms 去抖合并写入；`openkodoHistory` typert 命名空间提供 `read` 与 `clear`，Remote 缺失时历史页降级为说明文案而不是空白图表。
- **布局契约测试**（`tests/layout-contract.client.spec.tsx`）：把这几轮修过的布局问题钉成断言——输入栏弹层必须是 `position: fixed` + `z-index: 1100`、设置页必须隔离层叠并保持标签栏在卡片之上且不被压缩、模型浏览器与容量网格在窄列下堆叠、历史页的网格在窄列下折叠、图表只使用 `--kodo-*` 主题色。这些断言在纯 jsdom 里可跑，不引入浏览器依赖。

### Changed

- 控制台标签顺序改为 概览 → 账号 → 模型 → **历史** → 外观 → 高级设置 → 关于。
- 控制台页面底色改用 `--kodo-page-bg`（主题色叠加不透明兜底），宿主给半透明背景时不再透出会话列。
- 新增配置字段 `usageHistory`（默认 `true`）与 `usageHistoryDays`（默认 30，`0` 关闭记录）。

## [0.2.3] - 2026-12-05

### Changed

- **Host peer ranges cover the 0.2.2 prereleases**：所有 `@deepseek-ai/dsh-*` peer 从 `>=0.2.1-rc.5` 改为 `>=0.2.1-rc.5 <0.2.2-0 || >=0.2.2-rc.1`。node-semver 只在范围里存在**同一 major.minor.patch 元组且自带预发布标签**的比较符时才放行预发布版本，所以原写法虽然看着是开放下界，实际静默排除了全部 `0.2.2-rc.*`——装上 0.2.2-rc.5 的宿主会得到一条本该匹配却匹配不上的 peer 警告，`pnpm peers check` 里表现为 `missing peer`。新增的 `tests/plugin.spec.ts` 用例把这条规则钉住。

### Added

- **`screenshots.json`**：在仓库根声明 6 张截图，供 DSH 市场详情页按固定顺序展示，替代从 README 自动抽取。
- **`assets/icon-180.png`**：由 `assets/icon.svg` 渲染的 180×180 位图。DSH 市场与插件列表只收 GitHub 托管的位图图标，`package.json` 的 `icon` 仍指向 SVG（宿主直接读取，不进 npm 包）。重新生成用 `python scripts/render-icon.py`（需要 `resvg-py`），不要手工改这张图。

## [0.2.2] - 2026-12-05

### Added

- **DSH 插件索引**：`plugin-index/index.json` 与 `scripts/plugin-index.mjs`，把已发布版本整理成 DSH Discover 可用的索引（git 源 + commit，不依赖 npm），并把 `check:index` 接进 `npm run verify`。托管与使用说明见 [plugin-index/README.md](plugin-index/README.md)。
- **安装方式**：README 增加「直接从 GitHub 安装」（`dsh plugin add github:miluli-web/dsh-openkodo`）与 DSH 官方徽章。
- **README 实景截图**：补充控制台概览、账号管理、模型与容量、外观设置、侧边栏额度面板与输入栏额度弹层六张截图（`docs/assets/screenshots/`），中英文 README 各自排在对应章节。

### Changed

- README 移除「私有仓库」说明，补上安装包文件名。
- **设置弹窗内的表面与宿主一致**：设置分区改为延续宿主设置弹窗自身的层表面（经 `presentation.ts` 新增的 `--kodo-sheet-bg` 解析），不再沿用控制台的页面底色。此前它在弹窗里是一块明显更暗、四角带可见接缝的浮板；标签栏遮罩与外观页预览底色同步改用同一 token，滚动时不会露出色带。

### Fixed

- **设置弹窗窄列下的标签栏消失**：标签栏是滚动容器的 flex 子项，而标签面板占 `flex: 1 0 auto`，在弹窗约 440px 的内容盒里被压缩到只剩 1px 边框，四个标签从画面上消失，页面的唯一导航随之不可用。标签栏改为不参与缩放（`flex: none`），由面板自身滚动。
- **设置弹窗窄列下的模型浏览器挤压**：620px 断点把列表与详情堆叠后仍各自保留 240px / 460px 的高度上限并独立滚动，形成页面、列表、详情三层滚动条互相抢高度。堆叠时改为展开到内容高度、只保留页面一个滚动区；440px 断点里重复的同类规则随之删除。
- **账号页脚在窄列下的空档**：`space-between` 在两栏换行后把「添加账号」与「自动使用备用账号」撑到两端，中间留下大片空白；堆叠时改为紧凑排列。

## [0.2.1] - 2026-12-05

### Changed

- **品牌标记**：包图标、侧边栏/设置导航图标与页面头部标记换成新的 K 标记（圆角方块底、米白描边、珊瑚色圆点）；行内图标只保留描边与圆点并继承宿主文字色，页面标记保留珊瑚色圆点。

### Fixed

- **收起状态的额度指示**：新标记不再自带两道弧，收起的侧边栏图标改为在标记下方画一条额度条，长度取 5 小时与 7 天窗口中更紧的那个；窗口拒绝请求时使用告警色调，无障碍标签仍同时报出两个窗口的剩余比例。

## [0.2.0] - 2026-12-04

### Added

- **单次请求花费**：读取上游 `X-OpenKodo-Credits-Used-Micros` / `X-OpenKodo-Credits-Remaining-Micros`（非流式响应头、流式响应的 HTTP trailers），在输入栏胶囊弹层、侧边栏额度卡与控制台概览显示上一轮请求的花费，并在两次额度读取之间据此更新共享额度池余额；新增配置字段 `requestCredits`（默认 `true`，设为 `false` 时所有请求走标准 fetch 传输）。trailers 通过 undici 的请求 API 读取，因为 WHATWG fetch 不暴露 trailers。
- **最近一次账号切换提示**：除输入栏胶囊外，控制台概览、账号页与侧边栏额度卡也会显示最近一次账号切换。
- **收起状态的侧边栏图标**：两道弧分别对应 5 小时与 7 天窗口，达到限额时使用告警色调。

### Changed

- **协议默认值**：公开目录能力包含 `responses` 的模型默认使用 OpenAI Responses（厂商为 Anthropic 的模型仍使用 Anthropic Messages，其余使用 OpenAI Chat Completions）；若 Responses 请求在输出任何内容之前被拒绝（404/405/501，或 400/422 指明不支持的字段或参数），插件会在 Chat Completions 上重试一次并记住该模型。`modelProtocols` 仍可按模型覆盖。
- **可访问性与度量**：可点击区域不小于 24px，输入框与分段控件对齐宿主度量；侧边栏额度卡与概览页的额度失败文案已本地化。

### Notes

- 版本号升至 `0.2.0`，安装包为 `dsh-openkodo-0.2.0.tgz`。
- 需要 DSH `0.2.1-rc.5` 及以上；v0.2 仍不包含历史用量看板与统计导出，也不支持 Google 协议。

## [0.1.0] - 2026-12-04

首个版本。

### Added

- **OpenKodo 模型接入**：注册 `dsh-openkodo` 路由（显示名 `DSH OpenKodo`），仅在插件启用且至少一个账号有可用密钥时注册；模型目录合并带鉴权的 `GET /v1/models`（套餐内模型）与公开的 `GET /api/public/models`（价格、厂商、能力、发布日期），支持 ETag 复验与磁盘缓存。
- **按模型选择协议**：默认 OpenAI Chat Completions；公开目录标记厂商为 Anthropic 的模型使用 Anthropic Messages；可通过配置字段 `modelProtocols` 按模型覆盖（设置页不提供编辑器）。
- **配额透视**：只读 `GET /api/plugin/usage` 的滚动 5 小时 / 7 天 / 月度额度窗口与单模型 5 小时请求护栏；输入栏用量胶囊、侧边栏额度卡与模型选择器预估次数标记；读取失败时给出本地化的原因与下一步（未配置 Key、Key 无效或已吊销、额度耗尽、触发 5 小时或并发限制）。
- **剩余次数估算**：轻度问答 / 标准编码 / 长上下文 Agent 三档画像、瓶颈窗口标注，以及按定价页标准口径换算的 `≈N/5h` 目录标记。
- **多账号管理**：最多 20 个账号，密钥仅保存在宿主凭据服务；支持会话级切号、排序、套餐档位与凭据替换；首次使用时账号卡片自动展开，未配置 Key 的账号提供「配置 Key」入口，Key 需以 `ok_live_` 开头。
- **出词前自动容灾**：额度 / 凭据 / 限流失败在输出任何内容之前按顺序尝试备用账号；被拒绝的密钥冷却 5 分钟，限流遵循上游 `Retry-After`（限制在 1–300 秒）。
- **与其他模型插件共存**：与 `dsh-opencode-go` 同时安装时各自注册设置分区、侧边栏入口、输入栏胶囊与侧边栏额度卡；模型选择器标签插槽只有一个占用者，另一个插件的标记通过宿主模型目录的 `badge` 字段显示。
- **侧边栏控制台（opt-in）**：概览 / 账号 / 模型 / 外观 / 高级设置 / 关于六个子页；设置页保留概览 / 模型 / 外观 / 高级设置分区。
- **插件元数据与文档**：中英双语 locale、插件详情页（`docs/DETAIL.md`、`docs/DETAIL.en.md`）、SVG 包图标与开发说明。
- **构建、校验与 CI**：`scripts/build.mjs`（声明、宿主与浏览器打包、第三方许可证收集、`build-info.json`）、`check:dist`、`check:pack`、`check:hygiene`、安装包冒烟测试，以及 `verify.yml` / `release.yml` 工作流。

### Changed

- 相对上游 `dsh-opencode-go` 0.5.4：移除 OpenCode Go 免费通道与 Google 协议、官方历史用量看板、经典主题与 DSH Go 原生控制台；身份常量、设置命名空间、凭据引用前缀、日志前缀与客户端 CSS 变量（`--go-*` → `--kodo-*`）全部改为 OpenKodo 命名；pi-ai 导入别名由 `opencode-go-pi-ai` 改为 `openkodo-pi-ai`。
- 发布方式：不发布到 npm，改为在 GitHub Release 附上可安装的 `dsh-openkodo-<version>.tgz`，仓库根目录同时提交同一份文件。

### Notes

- 本项目衍生自 [`dsh-opencode-go`](https://github.com/Duskriver/dsh-opencode-go) 0.5.4（MIT，© Duskriver），其适配器、设置界面与 `src/conversion.ts` 又衍生自 DeepSeek Harness（MIT，© DeepSeek）。上游版权声明保留在 `LICENSE` 与 `THIRD_PARTY_NOTICES.md`。
- 本插件是非官方第三方插件，与 OpenKodo、DeepSeek 均无隶属关系，官方不提供支持。
- 需要 DSH `0.2.1-rc.5` 及以上；v0.1 不包含历史用量看板与统计导出。
