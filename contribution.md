# Contributing to Chatalume

## Reporting a tester bug

Search [GitHub Issues](https://github.com/s-arbu/chatalume-extension/issues) first. Use the provider bug template and include the extension edition and version, browser version, provider, light or dark mode, and whether the sidebar was open. Give short reproduction steps and say what you expected to happen. A screenshot using a sample conversation can help.

If you have the Tester Edition, open **Need a hand? → Tester diagnostics** in the editor. Start capture, reproduce the bug, then stop capture and preview the report. Share the report only after reviewing it. Keep chat content, private links, wallpaper files, account details, cookies, and stored browser sessions out of public issues and PRs.

## Proposing a change

Open a focused PR for a small fix. Start with an issue for broader UI changes, dependencies, permissions, storage migrations, or support for a new provider. Describe the affected behavior and link an existing issue when available.

1. Fork the repo, branch from `main`, and run `bun install --frozen-lockfile`.
2. Use `bun run build` for the regular edition or `bun run build:tester` for the local Tester Edition. Load `dist` or `dist-testers` as an unpacked extension.
3. Run `bunx tsc --noEmit`, `bun run test:unit`, and the relevant browser checks. Run `bunx playwright install chromium` before your first browser run. `bun run test:browser` uses the regular build.
4. Open a PR with the expected behavior, reproduction, and checks performed. Use a concise Conventional Commit title such as `fix(gemini): respect saved wallpaper fit`.

Keep provider selectors and styles scoped. For shared rendering changes, verify ChatGPT, Claude, and Gemini and follow the checkpoints listed in `AGENTS.md`. Include light and dark results for appearance changes and sidebar open and closed results for layout changes. Keep generated builds, ZIPs, traces, and local recovery copies out of the PR.

## How PRs are reviewed

The project maintainer reviews the scope, behavior, privacy impact, and verification. Expect a request for changes if the reproduction is unclear, the change mixes several unrelated fixes, or it risks a confirmed provider behavior. The maintainer can ask for a live browser check when a fixture cannot verify current provider markup.

The maintainer squash-merges contributor PRs after review feedback is resolved and the required CI checks pass. Passing CI does not determine release timing. The maintainer handles release tags, tester distribution, and public publishing.
