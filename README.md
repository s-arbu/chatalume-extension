<p align="center">
  <img src="public/logo.svg" width="72" alt="Chatalume logo" />
</p>

<h1 align="center">Chatalume</h1>

<p align="center"><strong>Custom wallpapers for ChatGPT, Claude, and Gemini.</strong><br />Make your chats feel like your own workspace.</p>

<p align="center">
  <a href="https://github.com/s-arbu/chatalume-extension/releases/tag/v0.2.0"><strong>Download 0.2.0 beta</strong></a>
  · <a href="https://github.com/s-arbu/chatalume-extension/releases/tag/tester-v0.2.0-1">Tester Edition</a>
  · <a href="https://github.com/s-arbu/chatalume-extension/issues/new/choose">Report a bug</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/editor-dark.jpg" />
  <img src="assets/screenshots/editor-light.jpg" alt="Chatalume wallpaper editor with a sample chat preview, bundled wallpapers, and Reading comfort settings" />
</picture>

- **Pick a look.** Choose a bundled wallpaper or upload your own image or GIF.
- **Keep text readable.** Reading comfort softens the wallpaper behind chat messages.
- **Make it fit.** Adjust blur, opacity, and framing. The wallpaper follows the chat pane as the sidebar opens and closes.
- **Pause in one click.** Turn wallpaper off for one chat site or everywhere.

## Install on Chrome or Brave

1. Download `chatalume-v0.2.0.zip` from the [beta release assets](https://github.com/s-arbu/chatalume-extension/releases/tag/v0.2.0) and extract it.
2. Open **Manage extensions**, enable **Developer mode**, and choose **Load unpacked**. Select the folder containing `manifest.json`.
3. Refresh a supported chat, then open Chatalume from your browser toolbar to choose a wallpaper.

The [Tester Edition](https://github.com/s-arbu/chatalume-extension/releases/tag/tester-v0.2.0-1) adds a first-run hint and optional diagnostics. Disable the regular edition when trying it.

## Privacy

Your wallpaper and settings stay in your browser. Chatalume has no account or upload server. Supported chat sites can read the wallpaper displayed on their page, so use images you’re comfortable showing there.

<details>
<summary>Build from source</summary>

```sh
bun install --frozen-lockfile
bun run build
```

Load `dist/` as an unpacked extension. For tests and the tester build, see [contribution.md](contribution.md).

</details>

[Roadmap](ROADMAP.md) · [Contributing](contribution.md) · [MIT License](LICENSE)
