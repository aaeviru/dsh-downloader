# `dsh-downloader` Agent Navigation

Standalone DSH plugin (`@deepseek-ai/dsh-experimental-downloader`) for RSS candidate discovery, aria2 JSON-RPC submission, and a browser status/settings panel.

## Context Pointers

- **Workflow, Contracts, Review Gate, and worktrees**: Read [docs/development/workflow.md](docs/development/workflow.md) before drafting an Issue Contract, editing code, or opening a PR.
- **Build wiring, gate commands, and install rules**: Read [docs/HANDOFF.md](docs/HANDOFF.md) for environment facts, sandbox limits, and Desktop/Web tarball installation constraints.
- **Package behavior & tools**: See [README.md](README.md) (or [README.zh.md](README.zh.md)) for user-facing behavior and tool contracts.

## Hard Rules

- **Read-only `deepseek-harness`**: Never modify the reference `deepseek-harness` checkout (`DSH_HARNESS_DIR` / `DSH_CHECKOUT`), its workspace, `tsconfig.*.json`, or `pnpm-lock.yaml`. Keep `dsh-downloader` 100% self-contained.
- **No `link:` installs or Host packages in `bundle/package.json` `dependencies`**: Always pack with `./scripts/pack.sh` and install the `.tgz`.
- **Single verification entrypoint**: In a fresh worktree, run `./scripts/verify.sh` (or `./scripts/verify.sh --skip-web` if headless Chromium is unavailable) before committing or opening a PR.
