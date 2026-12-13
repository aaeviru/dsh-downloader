---
description: "实验性 aria2 下载器：RSS 候选发现、经 JSON-RPC 的受控提交，以及浏览器状态面板。"
kind: "package-reference"
---

# @deepseek-ai/dsh-experimental-downloader

[English](README.md) | 中文

## 概述

在配置好的 RSS 源里搜索下载候选，用解析出的凭证把某一个候选提交给 aria2 JSON-RPC 端点，并回报下载状态。宿主侧提供三个工具和一个 `download` Remote 命名空间；浏览器面板列出候选、按列排序并显示提交结果。候选按 info hash 去重，提交记录写到 harness home 下原子写入的 JSON 文件。aria2 鉴权失败、源不可达、候选 ID 不存在都会以明确的失败返回，而不是静默降级。

搜索框提供由 Host 持久化的收藏和最近 50 条成功执行的非空搜索，保存在 `DSH_HOME/downloader/preferences.json`。关键词保留大小写、内部空格、引号和运算符，仅去除首尾空白。选择已保存的关键词只会填入输入框。收藏、删除和清空操作不会搜索或提交下载；清空历史保留收藏。写入按顺序执行，以原子替换方式保存为仅所有者可读写的文件。加载失败不会覆盖已有数据，保存失败会保留上次已提交的偏好并在面板显示错误。文件由单个 Host 写入，共享文件的多个进程之间不进行协调。

质量过滤（`f`）、分类（`c`）和 aria2 地址可在插件页面实时修改，并保存到当前 profile 补丁中。显式设置之前，`f` 和 `c` 沿用旧 `feedUrl` 中的值。token 由 Host 保管，仅发送给 aria2 用于鉴权，绝不返回浏览器。

## 目录

- [使用本包](#use-this-package)
- [安装到 profile](#install-into-a-profile)
- [理解实现](#understand-the-implementation)
- [进一步探索](#further-exploration)
- [模型体验](#model-experience)
- [已知限制与延期工作](#known-limitations-and-deferred-work)
- [开发备注](#dev-note)

-----

<a id="use-this-package"></a>
## 使用本包

挂载到同时提供 `tools`、`credentials` 和 `typert` 的宿主组合里。所有设置都有默认值，所以空的 `config` 映射也合法；`tokenRef` 指定端点期望的凭证名，token 本身不会出现在配置、日志或提交记录中。

```yaml
- id: downloader
  name: '@deepseek-ai/dsh-experimental-downloader'
  config:
    endpoint: http://10.0.0.7:8082/jsonrpc
    tokenRef: ARIA2_TOKEN
```

搜索和刷新只发现候选，绝不提交下载。刷新仅请求一次最后执行的查询，返回 `candidates`、`discovered`、`known` 和 `unsubmittable`；失败时保留先前的候选和提交记录。面板刷新时忽略尚未执行的搜索草稿。点击未提交的候选行或调用 `download_add` 才会下载；工具重复提交返回已记录的 GID。有宿主提交记录的行按 `dedupeKey` 匹配，显示绿色背景、已提交标签和 GID，翻页、搜索、重新挂载和刷新后仍然有效。点击已提交行只会选中它。选中行的标题旁提供可通过键盘操作的重新下载按钮，操作进行时禁用。显式重新下载仅在成功后替换存储的 GID；失败时保留原记录并显示错误。Remote 命名空间提供 `submissions()` 和 `resubmit(candidateId)`；重新提交先查找最近发现的候选，未找到时请求源一次，仍不存在的 ID 会被拒绝。工具不提供强制提交模式。

面板是可选的：它消费 `download` 命名空间，在 `sidebar.panellist` 占一个图标，并在 `main` 增加一个页面。

-----

<a id="install-into-a-profile"></a>
## 安装到 profile

本包以 DSH bundle 形式安装，`engines.dsh` 兼容范围为 `>=0.3.0-rc.1 <0.4.0`（已在 `dsh-v0.3.0-rc.1` 上验证）。先打包出 `.tgz`（不要直接 `link:` 安装 `./bundle` 目录），用新的 profile 名称从内置 Web 模板做一次性初始化（对已有 profile 重复执行 `--from-default-profile` 会替换整个 profile 目录并清空已装插件与 patch），再安装 tarball 并启动：

```sh
./scripts/pack.sh
# 仅对全新 profile 执行一次初始化（不要对已有 profile 重复执行）
dsh --profile demo --from-default-profile web
dsh plugin --profile demo add ./dist/deepseek-ai-dsh-experimental-downloader-0.7.0.tgz
dsh --profile demo
```

profile 自己的 `cordis.patch.yml` 可以按 id 覆盖任意行。补丁替换整份 `config`，所以要把该行需要的键全部重述：

```yaml
- id: downloader
  config:
    endpoint: http://10.0.0.7:8082/jsonrpc
    tokenRef: ARIA2_TOKEN
    timeoutMs: 15000
    storePath: downloader/submissions.json
    feedUrl: https://sukebei.nyaa.si/?page=rss&q=FC2-PPV&c=0_0&f=2
```

`dsh plugin --profile demo remove @deepseek-ai/dsh-experimental-downloader` 会移除该层并保留 `$DSH_HOME/downloader/submissions.json`。如果某个 DSH 检出仍把本包挂在 `packages/` 下，包名会先解析到那份源码，请把 bundle 装到没有该挂载的宿主。

-----

<a id="understand-the-implementation"></a>
## 理解实现

<details>
<summary>实现细节——点击展开</summary>

| 文件 | 职责 |
| --- | --- |
| `src/config.ts` | `Config` schema 与默认值，插件入口和 Remote 服务共用 |
| `src/index.ts` | 插件入口：`name`、`inject`、`apply`，以及经 `ctx.effect` 的工具注册 |
| `src/aria2.ts` | JSON-RPC 传输、版本与状态调用、带类型的失败 |
| `src/source.ts` | 基于配置源的 RSS 源，按关键词重新划定 |
| `src/rss.ts` | Feed 解析、`nyaa:size` 处理与 enclosure 兜底 |
| `src/candidate.ts` | 候选归一化与 info-hash 去重 |
| `src/coordinator.ts` | 提交与提交存储的契约 |
| `src/store.ts` | 注入式后端之上的持久提交存储 |
| `src/store-json.ts` | 原子写入的 `0600` JSON 后端 |
| `src/poller.ts` | 注入计时器的下载状态轮询 |
| `src/service.ts` | 工具与 Remote 方法共用的服务 |
| `src/remote.ts` | `DownloadRemote`：基于 Typert Remote 的 `download` 命名空间 |
| `src/client/` | 面板、图标、本地化文案与浏览器挂载 |

RSS 的字节数优先取 `nyaa:size`；没有时用 torrent enclosure 里纯数字的 `length`（包含 0）。缺失或非数字的长度保持未知。旧式 magnet feed 保留 torrent enclosure URL，缺失的 swarm 统计保持未知。

</details>

-----

<a id="further-exploration"></a>
## 进一步探索

- [`docs/HANDOFF.md`](docs/HANDOFF.md) —— 独立构建接线、门禁命令与安装布局约束。
- [`docs/development/workflow.md`](docs/development/workflow.md) —— Issue Contract、审查门禁与 worktree 规范（`@deepseek-ai/dsh-typert-protocol` 源码文档位于只读 `deepseek-harness` 检出的 `packages/typert/protocol/`）。

-----

<a id="model-experience"></a>
## 模型体验

### 下载工具与结果

#### 模型看到什么

插件暴露 `download_search`（关键词）、`download_add`（缓存的候选 ID）和 `download_status`（下载 GID），声明与输出定义在 [tools.ts](src/tools.ts)。搜索返回候选 ID、标题、是否可提交、大小和 info hash；提交返回结果、GID、时间戳与调用 ID；状态返回 GID 与状态。渲染摘要分别是 `Found {count} candidates.`、`Download submission: {outcome}.` 和 `Download status: {state}.`。插件不追加任何系统提示词文本。

#### Token 影响

三个工具声明在被暴露期间带来固定的请求开销。工具调用与结果追加进历史；搜索输出随返回候选的数量与标题长度增长，插件侧不设结果上限。提交与状态返回固定字段集合，只是取值长度可变。

#### KV Cache 影响

工具声明不变时请求前缀保持稳定。工具调用与结果追加进历史；候选、时间戳、提交结果或下载状态变化，都会改变新增的结果 token。启用或禁用插件会改变暴露的工具声明，可能使前缀复用失效；provider 侧是否命中缓存不由此插件决定。

## 已知限制与延期工作

<a id="known-limitations-and-deferred-work"></a>

- **默认产品不含本包。** 通过 profile bundle 安装，或用测试 overlay 挂载源码；随产品发布的 Web 组合不包含它。
- **构建需要已预构建的只读 DSH 检出。** `scripts/build-bundle.sh` 通过本地 `scripts/generate-typert.ts` 生成 Typert 元数据，只读软链 `$DSH_HARNESS_DIR`（或 `$DSH_CHECKOUT`，需先在该目录执行过 `pnpm install && pnpm run build:artifacts`）的构建产物，将 `fast-xml-validator` 一次安装到已忽略的 `node_modules/.standalone-deps`，在 `dsh-downloader` 内独立完成 Host、Typert 与 Client 构建，不修改 `deepseek-harness`。
- **发现范围就是源本身。** 关键词搜索只是重新划定配置的 RSS 源，没有独立搜索索引，因此关键词只能找到该源当前提供的内容。
- **每个 profile 一个存储文件。** 提交记录追加到单个 JSON 文件；两个 harness 进程写同一 profile 时既无锁也无事务协调。
- **aria2 token 来自外部。** 端点缺少匹配 `tokenRef` 的凭证时返回 aria2 错误码 1，本包以 `Aria2AuthError` 显式失败，不重试。
- **旧式 magnet feed 丢失 swarm 统计。** 这类 feed 保留 torrent enclosure URL，seeders、leechers、downloads 保持未知，而不是默认成 0。

<a id="dev-note"></a>
### 开发备注

<details>
<summary>维护者工作上下文——点击展开</summary>

本包在 `aaeviru/dsh-downloader` 内独立开发与构建，仅只读引用 `deepseek-harness` 检出（`DSH_HARNESS_DIR` 或 `DSH_CHECKOUT`）。运行 `./scripts/build-bundle.sh` 刷新本地 `node_modules` 软链、生成 `lib/typert.*`、编译打包、审计宿主外部导入并同步 `bundle/`；运行 `./node_modules/.bin/vitest run --coverage` 执行测试与覆盖率，运行 `./scripts/pack.sh` 与 `./scripts/verify-install.sh` 打包和验收隔离 profile 安装。[`docs/HANDOFF.md`](docs/HANDOFF.md) 记录了门禁命令与 issue 优先的协作协议。

</details>
