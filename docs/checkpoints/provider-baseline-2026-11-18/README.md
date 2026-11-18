# Provider baseline — 2026-11-18

Immutable source checkpoint taken after the user confirmed the scrolling performance
issue resolved. Supersedes the November 14 checkpoint as the current implementation
reference; the older checkpoint remains intact. No runtime files were reverted.

## Confirmed baseline and shared contract

- ChatGPT wallpaper follows the sidebar and fills the chat pane using the saved fit.
  Preserve footer transparency and the rounded composer card.
- Reading comfort stays behind conversation text, including sent user messages,
  ordinary answers, DIL output, and writing cards. Welcome screens and composers
  remain excluded. Preserve native cards, code styling, and keyboard interaction.
- Automatic text contrast follows the wallpaper while enabled, even when reading
  comfort is off. Editable ProseMirror descendants must not receive ink attributes:
  native editor repairs previously caused a continuous mutation/CPU feedback loop.
- Nearby-message tracking and visibility checks bound measurement to rendered
  content. Background tabs suspend work. Stable markers are not rewritten.
- Shared scroll settling is 250 ms. Do not reintroduce per-frame transcript scans
  or the earlier 100 ms threshold, which rebuilt surfaces between scroll bursts.
  Reading surfaces hide during scrolling and return when it settles.
- Toolbar popup has no duplicate reading-comfort control; quick settings and the
  full editor expose it. The editor contains fine-tuning controls.
- Preserve extension-context invalidation handling and site-specific settings.

## Applying this baseline to other providers

Shared content controllers apply across ChatGPT, Claude, and Gemini. Keep provider
DOM selectors, sidebar geometry, and native-surface overrides in their adapters
and scoped stylesheets. Reuse the shared scheduling, visibility, contrast, and
lifecycle protections rather than copying ChatGPT markup rules to another site.
Any new provider work must preserve this baseline and verify its own message,
sidebar, composer, light/dark, pause/resume, scroll, and idle behavior.

The user's latest confirmation resolves the reported ChatGPT scroll issue.
This is not a new live certification of Claude or Gemini. Those providers still
need their own verification when adjusted. Sidebar transparency is not included.

## Evidence and verification limits

See `docs/releases/2026-11-17-scroll-burst-performance.md` for the measured source
comparison: geometry reads 7,140 to 285, script duration about 80 ms to 5 ms.
The source scroll probe passed, including incoming boxless messages. The editor
repair reproduction remained idle with zero editor resets and scheduled frames.
TypeScript and whitespace checks passed during that repair. The full extension
suite was not run; do not represent saved test files as passed checks.

`node scripts/diagnostics/scroll-burst-probe.cjs` exercises current source without
building or opening the user's browser profile. Source probes supplement live
provider checks; their timings are not total CPU percentages.

## Scope, recovery, and GitHub

`manifest.json` records source paths, byte counts, SHA-256 hashes, and Git HEAD at
capture. HEAD identifies provenance only: the working tree contains newer changes.
`source/` files have `.snapshot` suffixes so tooling does not compile them.
Runtime source, provider CSS, UI entry HTML, dependency/build configuration, focused
tests and diagnostic probes are included. Dependencies, dist, ZIPs, screenshots,
user data, credentials, and wallpaper image assets are excluded. Keep the normal
repository assets alongside these references; this is not a standalone release.

Publish the baseline README and manifest with the actual implementation. The
`source/` snapshot copies are kept locally and excluded from Git. A GitHub checkout
therefore contains the record and checksums, not those recovery copies. After
committing the implementation, a Git tag can identify the complete repository
baseline. The HEAD recorded above predates that commit and is not a restore point
for these uncommitted changes. No commit, tag, or push was performed here.

Verify hashes before recovery. Compare individual snapshots with current files,
then restore only the intended change after reviewing later work. Never bulk-copy
this snapshot over subsequent fixes. Create a new dated folder for future baselines.
