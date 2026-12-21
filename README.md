# dsh-openkodo

**OpenKodo 专属接入、配额透视与多账号管理** —— 面向 [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness) 的插件：把 OpenKodo 模型接入 DSH，在会话内透视额度窗口，并管理多个账号与出词前容灾。

[English](README.en.md) · [核心特性](#核心特性) · [快速开始](#快速开始) · [侧边栏控制台](#侧边栏控制台) · [配额透视](#配额透视) · [多账号与自动容灾](#多账号与自动容灾) · [与其他插件共存](#与其他插件共存) · [设置参考](#设置参考) · [常见问题](#常见问题) · [开发与验证](#开发与验证) · [许可证](#许可证)

> **非官方第三方插件**：本项目与 OpenKodo、DeepSeek 均无隶属或合作关系，官方不提供支持。
>
> **来源说明**：本项目衍生自 [`dsh-opencode-go`](https://github.com/Duskriver/dsh-opencode-go) 0.5.4（MIT，© Duskriver），其适配器、设置界面与 `src/conversion.ts` 又衍生自 DeepSeek Harness（MIT，© DeepSeek）。版权声明保留在 [LICENSE](LICENSE) 与 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。本仓库只实现 OpenKodo 能力，不包含上游项目的 OpenCode Go 通道、免费通道或历史用量看板。

当前版本 `0.8.3`，需要 DSH `0.2.1-rc.5` 及以上。

![OpenKodo 控制台概览：当前账号的三档额度窗口、服务状态与模型统计](docs/assets/screenshots/01-console-overview.png)

## 核心特性

- **单一路由的 OpenKodo 接入**：注册 `dsh-openkodo`（显示名 **DSH OpenKodo**），仅在插件启用且至少一个账号有可用密钥时注册；关闭后立即撤回路由，已开始的流式回复允许完成。
- **双来源模型目录**：带鉴权的 `GET /v1/models` 决定「你的套餐包含哪些模型」，公开的 `GET /api/public/models` 提供价格、厂商、能力与发布日期；带 ETag 复验与磁盘缓存。
- **按模型选择协议**：公开目录能力包含 `responses` 的模型默认使用 OpenAI Responses，厂商为 Anthropic 的模型使用 Anthropic Messages，其余使用 OpenAI Chat Completions；若 Responses 请求在输出任何内容之前被拒绝（404/405/501，或 400/422 指明不支持的字段或参数），插件会在 Chat Completions 上重试一次并记住该模型。可通过配置字段 `modelProtocols` 按模型覆盖。
- **配额透视**：滚动 5 小时 / 7 天 / 月度三个额度窗口，外加单模型 5 小时请求护栏；输入栏用量胶囊、侧边栏额度卡与模型选择器上的额度倍率标记。收起状态的侧边栏图标在品牌标记下方画一条额度条，长度取 5 小时与 7 天窗口中更紧的那个，窗口拒绝请求时使用告警色调。
- **单次请求花费**：读取上游 `X-OpenKodo-Credits-Used-Micros` / `X-OpenKodo-Credits-Remaining-Micros`（非流式响应头、流式响应的 HTTP trailers），在输入栏胶囊弹层、侧边栏额度卡与控制台概览显示上一轮请求的花费，并在两次额度读取之间据此更新共享额度池余额。trailers 通过 undici 的请求 API 读取，因为 WHATWG fetch 不暴露 trailers；配置字段 `requestCredits` 设为 `false` 时关闭该能力，所有请求走标准 fetch 传输。
- **剩余次数估算**：按「轻度问答 / 标准编码 / 长上下文 Agent」三档画像换算「还可调用约 X 次」，并标注瓶颈窗口。
- **多账号与出词前容灾**：最多 20 个账号，密钥交给宿主凭据服务保管；额度、凭据或限流失败可在输出前切换到备用账号，最近一次切换会显示在输入栏胶囊、控制台概览、账号页与侧边栏额度卡。
- **侧边栏控制台（opt-in）**：概览 / 账号 / 模型 / 外观 / 高级设置 / 关于六个子页，与设置页共享同一状态。
- **可访问性与一致性**：可点击区域不小于 24px，输入框与分段控件对齐宿主度量；侧边栏额度卡与概览页的额度失败文案已本地化。
- **安全边界**：密钥不写入设置文档、日志或诊断信息；添加或替换 Key 时，密钥只经本机浏览器 → Host 的 RPC 传递一次并直接进入宿主凭据服务，保存后界面不再回显；额度接口只读；插件不包含任何遥测。

## 快速开始

### 1. 安装插件

仓库为公开仓库。三种方式任选其一：

**方式 A：从 GitHub Release 的安装包安装**

1. 在 Releases 页面下载 `dsh-openkodo-0.8.3.tgz`（仓库根目录也提交了同一份文件）。
2. 命令行安装（把路径换成实际的本地路径）：
   ```sh
   # Web profile
   dsh plugin --profile web add ./dsh-openkodo-0.8.3.tgz

   # Headless profile
   dsh plugin --profile headless add ./dsh-openkodo-0.8.3.tgz
   ```

**方式 B：从本地克隆安装**

1. 克隆仓库；`lib/` 已提交，无需先构建。
2. 在 DSH 中打开 **插件 → 添加插件**，选择该本地目录，安装并启用。

**方式 C：直接从 GitHub 安装**

```sh
dsh plugin --profile web add github:miluli-web/dsh-openkodo
```

这个包自带已构建的 `lib/`，因此不需要允许安装脚本执行。如果 pnpm 仍然提示需要 `allowBuilds`，请按提示把包名写进 profile 的 `pnpm-workspace.yaml`。

插件通常会立即生效（首次安装通过热重载激活）。如果设置或侧边栏中没有出现 OpenKodo 入口，或是从旧版本升级，请重启客户端或 `dsh web`。

### 2. 添加 API Key

1. 打开 **设置 → OpenKodo**。首次使用且尚未配置任何账号时，「概览」页的「账号」卡片会自动展开。
2. 点击 **添加账号**，填写名称与 OpenKodo API Key，并选择套餐档位（Go / Pro / Max）。
   - Key 必须以 `ok_live_` 开头；已添加但还没有 Key 的账号，操作按钮是 **配置 Key**（已有 Key 的账号是 **替换 Key**）。
   - 密钥只经本机浏览器 → Host 的 RPC 传递一次并直接写入宿主凭据服务，保存后界面不再回显；套餐档位只用于界面换算，不影响实际请求或上游计费。
3. *（可选）* 在「概览」中打开 **侧边栏入口**，DSH 侧边栏会出现 OpenKodo 控制台入口（默认关闭）。

### 3. 选择模型

在任意对话的模型选择器中选择 **DSH OpenKodo** 下的模型。列表只包含你的套餐实际包含的模型；价格、能力与上下文窗口来自公开目录。

### 升级与卸载

```sh
# 升级：先移除旧版，再安装新的 .tgz（已保存的密钥与设置会保留）
dsh plugin --profile web remove dsh-openkodo
dsh plugin --profile web add ./dsh-openkodo-<version>.tgz

# 卸载
dsh plugin --profile web remove dsh-openkodo
```

从旧版本升级后请重启客户端或 `dsh web`。卸载插件不会自动吊销密钥；如需彻底失效，请在 OpenKodo 控制台吊销对应的 `ok_live_` 密钥。

## 侧边栏控制台

在 **设置 → OpenKodo → 概览** 打开 **侧边栏入口**（`sidebarEntry`）后，DSH 侧边栏会注册 OpenKodo 入口，点击在主内容区打开控制台。关闭开关时不会注册任何侧边栏条目，设置页仍保留全部能力。

| 子页面 | 内容 |
| --- | --- |
| **概览** | 当前账号的三档额度、上一轮请求的花费、内联切换账号、「自动使用备用账号」开关、账号回退链摘要、最近一次账号切换、插件启用开关与快捷入口 |
| **账号** | 账号增删改、调整优先级（顺序即优先级）、为每个账号选择套餐档位、查看各账号额度、最近一次账号切换 |
| **模型** | 目录刷新与来源状态、搜索与筛选排序、显示开关、批量开启/关闭（可撤销）、价格明细、上下文窗口 / 最大输出 / 思考预算覆盖、默认推理等级、单模型 5 小时请求护栏与满额预估请求数 |
| **外观** | 额度显示模式、输入栏胶囊样式与边框开关、侧边栏额度开关、模型选择器额度倍率开关 |
| **高级设置** | 网关地址、HTTP(S)/SOCKS5 代理、目录刷新与三类超时、请求重试策略、图片预算 |
| **关于** | 版本、包名、最低宿主版本、侧边栏槽位状态、诊断状态与文档链接 |

**单一保存手势**：只有 **高级设置** 需要点击底部「保存」；其余开关、外观、账号与模型改动即时生效。

### 账号

账号顺序即优先级，可以增删改、拖动排序、为每个账号选择套餐档位，并逐个查看额度。

![控制台账号管理：账号列表、优先级顺序与各账号额度](docs/assets/screenshots/02-console-accounts.png)

### 模型与容量

目录刷新与来源状态、搜索与筛选排序、批量开启/关闭、价格明细、上下文窗口 / 最大输出 / 思考预算覆盖、默认推理等级，以及单模型 5 小时请求护栏与满额预估请求数。

在「模型」中选择一个模型，在「默认推理等级」下拉框中选择该模型支持的等级。支持自定义预算的模型可先在「思考预算」中添加预设，再将预设设为默认值。设置即时保存。

会话中手动选择的等级优先，包括 Off（关闭推理）。在会话中选回“默认”后，后续请求跟随模型设置。模型设置中的“不指定”表示使用网关默认值。若切换协议或调整最大输出后原等级不可用，插件会提示并保留原设置，本次请求使用网关默认值。

例如，在配置中设置 `modelLimits.<模型 ID>.defaultReasoningEffort` 为 `high`。自定义预算 `budget:4096` 需要在同一模型的 `thinkingBudgets` 中包含 `4096`。省略字段可继承配置，设为 `null` 可清除默认等级。

![控制台模型管理与容量覆盖](docs/assets/screenshots/03-console-models.png)

### 外观

额度显示模式、输入栏胶囊样式与边框、侧边栏额度开关与模型选择器请求预估开关，改动即时生效。

![控制台外观设置：胶囊样式预览与各开关](docs/assets/screenshots/04-console-appearance.png)

## 配额透视

所有数字来自只读的 `GET /api/plugin/usage`（上游以微美元计价，界面换算为美元）。

| 窗口 | 显示 | 重置方式 |
| --- | --- | --- |
| **5 小时** | `$已用 / $上限` + 百分比 | 滚动窗口：最老一笔消费满 5 小时后额度逐步释放；窗口内没有消费时不显示重置倒计时 |
| **7 天** | `$已用 / $上限` + 百分比 | 滚动窗口：最老一笔消费满 7 天后逐步释放；没有消费时不显示倒计时 |
| **月度** | `$已用 / $上限`（与另外两个窗口一致），剩余额度单独一行 | 计费周期结束时整体重置；没有套餐额度的钱包型账号显示「无月度额度池」（余额仍单独显示），不显示 0% |
| **单模型 5 小时请求数** | `已用 / 上限` 次请求 | 与 5 小时窗口一致，按最老请求老化释放 |

**剩余次数估算**：「当前还可调用约 X 次」= 最紧窗口的剩余额度 ÷ 单次请求估算成本，并标注瓶颈窗口（5 小时 / 7 天 / 月度 / 请求数）。输入栏胶囊的剩余次数固定按 **标准编码** 画像的 token 形状与公开目录价格计算；在 **模型** 页切换使用画像或预览其他套餐，只改变该页的「满额预估请求数」预览：

| 画像 | 输入 | 缓存读 | 输出 |
| --- | --- | --- | --- |
| 轻度问答（chat） | 800 | 4,000 | 350 |
| 标准编码（coding） | 1,000 | 44,000 | 450 |
| 长上下文 Agent（agent） | 2,000 | 120,000 | 900 |

模型选择器上的标记是**额度倍率**：一次标准请求（`100K` 输入、90% 命中缓存 + `500` 输出）占月额度池的比例，`1.00×` 为基准、`0.83×` 更省、`34×` 更贵；达到 `10×` 以上转为告警色。倍率与套餐档位无关（档位只改变池子大小），绝对次数请到控制台的模型页查看。支持高峰计价的模型在峰时倍率更高并以告警色显示，悬停可看平时与高峰两个倍率。关闭「在模型选择器显示请求预估」后不再发布。

**单次请求花费**：除定期读取额度外，插件还读取上游返回的 `X-OpenKodo-Credits-Used-Micros` 与 `X-OpenKodo-Credits-Remaining-Micros`——非流式响应放在响应头里，流式响应放在 HTTP trailers 里——并在输入栏胶囊弹层、侧边栏额度卡与控制台概览显示上一轮请求的花费；两次额度读取之间，共享额度池余额会按这个值更新。trailers 通过 undici 的请求 API 读取，因为 WHATWG fetch 不暴露 trailers；把配置字段 `requestCredits` 设为 `false` 可关闭该能力，此时所有请求都走标准 fetch 传输。

价格取自公开目录：DeepSeek 模型的非高峰价即标准价，模型列表与价格明细同时列出高峰倍数与高峰价（高峰时段为周一至周五 `01:00–04:00`、`06:00–10:00` UTC，其余时间、周末及中国法定节假日按非高峰价）。目录公布折扣（`discount_percent` / `list_*`）时显示折扣标记、折后价与划线原价；`free_until` 尚未到期时标为免费并按免费模型计算，到期后恢复原价。超过阈值的超长提示按高价档计算；未公布价格的模型不显示估算。

估算值仅供选型与规划参考，真实成本取决于每轮对话的上下文长度与缓存命中率。额度缺失时插件会报错而不是显示 0；读取失败时界面会给出本地化的原因与下一步——该账号没有可用的 Key（提供「添加 API Key」入口）、401/403（Key 无效或已吊销，请到 OpenKodo 控制台核对后替换）、402（额度已用尽，可等待下一周期、充值或切换账号）、429（已触发 5 小时或并发上限，可等待额度释放或切换账号）——可重试的失败会保留上一次成功的数据。

额度在三个位置常驻：侧边栏底部的额度面板、输入栏右侧的胶囊与它的弹层。

输入栏额度弹层还提供**本次会话**块：当前对话中本插件已完成回复的请求数、输入/输出 token、缓存命中率与估算花费。花费按本地会话 token 数、公开价格逐请求计算（因此长上下文阶梯按单次请求正确适用），弹层打开时每 4 秒刷新。

![侧边栏额度面板：三档窗口、请求护栏与上一轮花费](docs/assets/screenshots/06-sidebar-quota.png)

![输入栏额度弹层：三个窗口百分比、重置时间与上一轮花费](docs/assets/screenshots/07-composer-quota.png)

## 多账号与自动容灾

- **顺序即优先级**：最多 20 个账号，第一位是新会话的默认账号；从输入栏胶囊切换只影响当前会话。
- **密钥隔离**：账号元数据保存在设置文档中，密钥只保存在宿主凭据服务里（引用形如 `DSH_OPENKODO_ACCOUNT_<32 位十六进制>`，默认账号为 `OPENKODO_API_KEY`）。
- **出词前无感切换**：开启 **自动使用备用账号**（`autoSwitch`）后，在尚未输出任何内容时遇到额度耗尽、凭据失效或限流，会按顺序尝试下一个可用账号。
  - 额度 / 凭据原因：接手的账号成为该会话的主力，被拒绝的密钥冷却 5 分钟。
  - 瞬时限流：只临时借用备用账号，不改顺序；冷却遵循上游 `Retry-After`（限制在 1–300 秒）。
  - 已有输出或已计费用量的请求不会重发。
- **切换提示**：最近一次账号切换会显示在输入栏胶囊、控制台概览、账号页与侧边栏额度卡。
- **模型级错误不切号**：`403 model_not_in_plan`（模型不在套餐内）既不触发切换也不进入冷却。

## 与其他插件共存

同时安装本插件与 `dsh-opencode-go` 时，两者互不覆盖：

- 各自注册自己的设置分区、侧边栏入口、输入栏用量胶囊与侧边栏额度卡；这些条目的排列顺序是固定的，不随两个插件的加载先后而变化。
- 模型选择器上的标签插槽只有一个占用者：其中一个插件渲染自己的标签，另一个插件的标记仍会通过宿主模型目录的 `badge` 字段显示，但没有该插件自己的悬停说明。
- 需要让出标签插槽时，可在「外观」中关闭「在模型选择器显示请求预估」。

## 设置参考

以下字段对应插件的配置（profile patch 的 `config`，或在设置页修改）。除特别说明外，金额单位为美元。只有「高级设置」中的字段需要点击「保存」后生效。

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `enabled` | `true` | 总开关；关闭后撤回路由与模型，设置页仍可用 |
| `sidebarEntry` | `false` | 是否注册侧边栏控制台入口 |
| `usageDisplay` | `auto` | 输入栏胶囊显示模式：`auto`（仅选中 OpenKodo 模型时）/ `always` / `off` |
| `showSidebarQuota` | `false` | 是否在侧边栏显示额度卡 |
| `showModelBadge` | `true` | 是否在模型选择器发布额度倍率标记 |
| `usagePillStyle` | `badge` | 胶囊样式：`badge` / `concentric` / `fill` / `bars` / `rings` |
| `usagePillBorder` | `true` | 胶囊是否带外框与底色 |
| `kodoPlan` | `go` | 默认套餐档位（仅用于估算）：`go` / `pro` / `max` |
| `apiKeyEnv` | `OPENKODO_API_KEY` | 当前账号的凭据引用（环境变量名） |
| `accounts` | `null` | 账号列表：`id` / `name` / `apiKeyEnv` / `plan`，最多 20 个 |
| `autoSwitch` | `false` | 出词前自动使用备用账号 |
| `baseURL` | `https://api.openkodo.dev/v1` | OpenAI 兼容网关地址；额度与公开目录位于同一 origin |
| `proxyURL` | `''` | HTTP / HTTPS / SOCKS5 代理地址 |
| `refreshMinutes` | `60` | 模型目录缓存有效期（分钟） |
| `streamIdleTimeoutMs` | `300000` | 流式响应允许的最大空闲间隔 |
| `requestPreparationTimeoutMs` | `60000` | 目录发现与单次尝试的凭据 / 图片准备超时 |
| `requestTimeoutMs` | `1800000` | 整轮请求总超时（含发现与账号回退） |
| `retryPolicy` | `normal`，最多 5 次，初始 500 ms，上限 300000 ms，抖动 0.1 | 宿主重试策略；可重试码 `EMPTY_RESPONSE` / `RATE_LIMIT` / `SERVER` / `TIMEOUT` / `TRANSPORT` |
| `maxImages` | 不限 | 单次请求保留的图片张数上限 |
| `maxRequestImageBytes` | `20971520` | 单次请求 base64 图片载荷上限（字节） |
| `requestImagePixelBudget` | `4194304` | 单张图片像素预算（2048 × 2048） |
| `requestImageMaxBytes` | `1048576` | 单张图片编码后的字节目标 |
| `modelVisibility` | `{}` | 每个模型的显示开关 |
| `modelLimits` | `{}` | 每个模型的上下文窗口 / 最大输出 / 思考预算覆盖、默认推理等级 |
| `modelProtocols` | `{}` | 每个模型的协议覆盖：`openai-completions` / `openai-responses` / `anthropic-messages`（配置字段，设置页不提供编辑器；未覆盖时按公开目录能力与厂商自动选择） |
| `requestCredits` | `true` | 是否读取 `X-OpenKodo-Credits-*` 响应头与 HTTP trailers 以显示上一轮请求的花费；`false` 时所有请求走标准 fetch 传输 |

Headless profile 的 patch 示例见 [examples/headless.patch.yml](examples/headless.patch.yml)。

## 常见问题

**Q：模型选择器里没有 DSH OpenKodo？**
路由只在插件启用且至少一个账号有可用密钥时注册。请检查 **设置 → OpenKodo → 概览** 中的账号状态，并确认插件已启用；若入口始终没有出现，请重启客户端或 `dsh web`。

**Q：为什么某些模型不在列表里？**
目录来自带鉴权的 `/v1/models`，只包含你套餐内的模型；公开目录中标记为即将上线、非对话或已下线的模型不会提供。直接请求套餐外模型时上游返回 `403 model_not_in_plan`。

**Q：为什么没有显示「预估调用次数」？**
估算需要公开目录公布价格；未公布价格的模型不显示。绝对次数只在控制台的模型页给出——输入栏弹层刻意只保留三个额度窗口与上一轮花费，避免一眼可读变成需要滚动。额度读取失败时界面会说明原因（未配置 Key、Key 无效或已吊销、额度耗尽、触发 5 小时或并发限制）并给出下一步。

**Q：5 小时 / 7 天窗口有时没有重置倒计时？**
两个窗口都是滚动的：只有窗口内存在消费时，才有「最老一笔消费老化」的重置时间。

**Q：月度一栏显示「无月度额度池」？**
没有套餐额度的钱包型账号没有月度额度池，插件会明确显示「无月度额度池」（余额仍单独显示），而不是把它显示成 0%。

**Q：遇到 429 限流怎么办？**
插件遵循上游 `Retry-After`（冷却限制在 1–300 秒），宿主重试策略默认上限 300 秒以覆盖整个范围。仍频繁限流时，建议降低并发 subagent 数量，或配置多个账号并开启「自动使用备用账号」。

**Q：选某个模型一直报 `503 provider_not_configured`？**
这表示网关已经列出该模型，但上游提供方还没接入（例如 Anthropic 系模型在 OpenKodo 侧尚未启用），不是你的 Key 或额度问题，换账号、等一会儿都不会好。插件会把这类拒绝按模型记录：模型页对应行显示「暂不可用」并在详情中给出状态码与上游原因，开关置灰；同时这类响应归类为 `MODEL_UNSUPPORTED`，不进入重试队列，避免反复退避。在上游接入前请选用其他模型。

**Q：长会话偶尔报 400？**
通常是上下文加上输出预算超过了模型的上下文窗口。可在会话中运行 `/compact`，或在 **模型** 页调低该模型的「最大输出」。

**Q：插件会把我的密钥或对话上传到第三方吗？**
不会。请求只发往你配置的 `baseURL`（模型、公开目录、额度与推理）以及你配置的代理；密钥只保存在宿主凭据服务中——添加或替换 Key 时它会经本机浏览器 → Host 的 RPC 传递一次，保存后界面不再回显，也不会写入设置文档、日志或诊断信息。

**Q：支持哪些协议？**
每个模型只使用一种协议，按公开目录自动选择：能力包含 `responses` 的模型使用 OpenAI Responses，厂商为 Anthropic 的模型使用 Anthropic Messages，其余使用 OpenAI Chat Completions。若 Responses 请求在输出任何内容之前被拒绝（404/405/501，或 400/422 指明不支持的字段或参数），插件会在 Chat Completions 上重试一次并记住该模型。需要时仍可通过配置字段 `modelProtocols` 按模型覆盖。本插件不支持 Google 协议。

**Q：上一轮请求花了多少额度？**
插件读取上游返回的 `X-OpenKodo-Credits-Used-Micros` / `X-OpenKodo-Credits-Remaining-Micros`（非流式响应头、流式响应的 HTTP trailers），在输入栏胶囊弹层、侧边栏额度卡与控制台概览显示上一轮请求的花费；trailers 通过 undici 的请求 API 读取，因为 WHATWG fetch 不暴露 trailers。把 `requestCredits` 设为 `false` 可关闭该能力。

**Q：额度接口会修改我的订阅或账单吗？**
不会。`GET /api/plugin/usage` 是只读接口，插件也不会创建、修改或吊销密钥。

### 兼容性

插件的 `engines.dsh` 声明为 `>=0.2.1-rc.5`。CI 的 `compat` job 会把依赖真实改挂到两条已发布线各跑一遍完整测试：

| 线 | DSH | Cordis |
| --- | --- | --- |
| 基线 | `0.2.1-rc.5` | `4.0.5` |
| 当前桌面运行时 | `0.2.2-rc.5` | `4.1.0` |

`scripts/retarget.mjs` 负责改写 devDependencies，peer 范围不动（它描述插件接受什么，不是 CI 装了什么）。两条线的已知宿主差异登记在 `tests/compat.spec.ts`，并在日志里以 skip 形式出现而不是被静默掩盖。

## 开发与验证

需要 Node.js `^22.19.0 || >=24.0.0`；开发依赖锁定 DSH `0.2.1-rc.5`、Cordis `4.0.5`。

```sh
npm ci
npm run typecheck      # 宿主与浏览器两个 TS 工程
npm test               # Vitest
npm run compile        # 生成 lib/（必须提交）
npm run check:dist     # 校验提交的 lib/ 与源码一致
npm run pack:release   # 生成并校验根目录 dsh-openkodo-<version>.tgz
npm run check:pack
npm run verify         # typecheck + check:hygiene + test:ci + verify:installed
```

发布流程：修改源码 → `npm run compile` → 提交 `lib/` → `npm run pack:release` → 提交 tarball → 打标签 `vX.Y.Z` → 发布 GitHub Release（`release.yml` 会重新校验并把 tarball 上传到该 Release）。仓库布局、测试策略与更多说明见 [docs/development.md](docs/development.md)。

## 许可证

[MIT](LICENSE)。第三方声明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)，安全说明见 [SECURITY.md](SECURITY.md)，变更记录见 [CHANGELOG.md](CHANGELOG.md)。

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
