# HANDOFF — dsh-downloader

给后续会话的交接摘要。协作与审查流程见 [`docs/development/workflow.md`](development/workflow.md)。

## 1. 仓库与工作区接线

| 项 | 值 |
|---|---|
| 插件仓库 | `~/projects/project/dsh-downloader`（远端 `aaeviru/dsh-downloader`）；任务开发使用独立 worktree |
| DSH 只读参考 | `~/projects/project/deepseek-harness`（可用 `DSH_HARNESS_DIR` 或 `DSH_CHECKOUT` 覆盖，基线 `dsh-v0.3.0-rc.1`，`engines.dsh` `>=0.3.0-rc.1 <0.4.0`）；严禁修改其 workspace、`tsconfig.*.json` 或 `pnpm-lock.yaml` |
| 共享会话工作区 | `/home/aaevi/projects`（入口见该目录 `AGENTS.md`） |

推送（无凭据环境使用 `gh` 凭据助手）：

```sh
git -c credential.helper='!gh auth git-credential' push
```

## 2. 独立构建与门禁命令

前提：只读 `deepseek-harness` 检出已执行过 `pnpm install --frozen-lockfile && pnpm run build:artifacts`。

在干净 worktree 中执行统一验证入口：

```sh
./scripts/verify.sh
# 若无 Playwright/Chromium 环境可跳过第 8 步 Web 冒烟：
./scripts/verify.sh --skip-web
```

`./scripts/verify.sh` 按固定顺序依次执行 8 项检查（默认 `DSH_VERIFY_PORT=3299`）：

1. `git diff --check`；
2. `./scripts/build-bundle.sh` 并核对 `bundle/` 必需运行期文件完整且 `bundle/package.json` 受 git 追踪；
3. `./node_modules/.bin/tsc -p tsconfig.test.json --noEmit`（覆盖 `src/` 与 `tests/`）；
4. `./node_modules/.bin/vitest run --coverage`（单文件 100% 覆盖率门禁）；
5. `oxlint`（读取只读 `$DSH_HARNESS_DIR/.oxlintrc.json`，`--tsconfig ./tsconfig.host.json src`）；
6. `./scripts/pack.sh ./dist`（校验根/bundle 版本一致，离线打包且不删除目标目录已有 `.tgz`）；
7. `./scripts/verify-install.sh`（隔离 profile 冷安装与 ESM 导入回归守卫）；
8. `./scripts/verify-web.sh`（隔离 `web` profile 冷安装、`dsh web` 启动、`/plugins/??...` 200 与 Playwright 面板/设置页冒烟）。

`./scripts/build-bundle.sh` 按顺序完成：

1. 将只读 `deepseek-harness` 依赖软链进本仓 `node_modules/`，并将 `fast-xml-validator@1.4.2` 一次安装到已忽略的 `node_modules/.standalone-deps`；
2. 运行本仓 `scripts/generate-typert.ts` 生成 `lib/typert.*`；
3. 执行 `tsc -b .` 与 `tsdown`（含 `typert.host.js` 自包含 companion）；
4. 同步产物至 `bundle/` 并审计 `bundle/lib/index.js`（仅允许 `@deepseek-ai/cordis` 与 `node:*`）与 `bundle/lib/typert.host.js`（零外部依赖）。

构建产物核对要点：git 仅追踪 `bundle/package.json`，生成物 `bundle/lib/`、`bundle/locale/` 与 `bundle/cordis.patch.yml` 已在 `.gitignore` 中忽略；每次测试、打包或安装前运行 `./scripts/build-bundle.sh` 按需重建。

## 3. 环境事实与沙箱限制

- **aria2**：`10.0.0.7:8082`（RFC1918 内网），WSL 下 TCP 可达；未带 token 时 `aria2.getVersion` 返回 `Unauthorized`。
- **token 来源**：`ARIA2_TOKEN` 环境变量或 `ctx.credentials`（`~/.dsh/.credentials.yaml`）；本地开发 token 保存在 `project/dsh-downloader/.env`（已 gitignore，`0600`）。严禁将 token 写入代码、日志、issue 或仓库。
- **沙箱限制**：受限沙箱若禁止本地端口监听（`server.listen(127.0.0.1)` 报 `EPERM`），`tests/aria2.spec.ts` 需在允许本地回环监听的环境下复跑。
- **首启弹窗**：DSH Web 浏览器验证遇到 "Preview Notice" 遮罩时，不能只依赖 `Escape`，需先点击 `Continue` 按钮。

## 4. 安装布局（两个必须规避的陷阱）

1. **严禁使用 `link:` 目录安装**：执行 `dsh plugin add ./bundle` 会写入 `link:` 依赖，包管理器不会解析依赖，导致桌面端组合挂载失败（`desktop welcome: Web RPC failed`）。安装到 Windows Desktop 前，先启动一次 DSH Desktop 初始化 `desktop` profile 并完全退出，再用 Desktop 自带的 `dsh.cmd`（或 `plugin_manager install_bundle`）传入 `./scripts/pack.sh` 产出的 `.tgz` **绝对路径**：

```sh
./scripts/build-bundle.sh
./scripts/pack.sh
# Windows Desktop 示例（使用 Desktop 自带 resources\runtime\cli\bin\dsh.cmd 并传 .tgz 绝对路径）：
# & '<DSH Desktop 安装目录>\resources\runtime\cli\bin\dsh.cmd' plugin --profile desktop add 'F:\path\to\dist\deepseek-ai-dsh-experimental-downloader-0.7.0.tgz'
```

2. **严禁把宿主包写进 `bundle/package.json` 的 `dependencies`**：引入 `dsh-tools` / `dsh-agent` 等宿主包会在 profile 装进第二套宿主服务图（`deployment:persona-prefix is already registered`）。宿主提供的 `@deepseek-ai/cordis` 放在 `peerDependencies`，其余运行期依赖通过 `tsdown` 内联进 `bundle/lib/`。

`./scripts/verify-install.sh` 回归守卫上述约束：拒绝 `link:` 安装、拒绝宿主包进入 `dependencies`、拒绝 profile 引入额外 `@deepseek-ai/*`，并在隔离 profile 中导入插件输出 `IMPORT_OK`。

## 5. 相关仓库

- [dsh-media-library](https://github.com/aaeviru/dsh-media-library) — 独立构建、打包与冷安装验证参考插件。
- [dsh-plugin-docs](https://github.com/aaeviru/dsh-plugin-docs) — DSH 插件骨架、门禁、打包与踩坑记录。
- [brainstorming](https://github.com/aaeviru/brainstorming) — Agent 协作协议与实证案例。
