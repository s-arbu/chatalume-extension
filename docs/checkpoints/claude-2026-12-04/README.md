# Claude sidebar and wallpaper checkpoint — 2026-12-04

The owner confirmed that the wallpaper expands when Claude’s sidebar closes.
When the sidebar opens, the wallpaper follows the edge of the chat pane. The
saved image fit applies in both states.

Brave showed that Claude’s outer sidebar shrank to zero while its clipped inner
panel retained a width of 288 px. The chat pane expanded to 1,800 px and the
wallpaper still reserved 284 px for the inner panel. The Claude adapter now
measures the containing `aside` when one exists. `.dframe-sidebar` remains a
fallback for layouts where the panel sits outside an `aside`.

A focused Chromium reproduction failed before the fix and passed through open,
closed, and reopened states afterward. The regression lives in
[`tests/wallpaper-viewport.spec.ts`](../../../tests/wallpaper-viewport.spec.ts).
TypeScript and the focused Gemini fit and ChatGPT shell checks also passed.
See the [shared provider baseline](../provider-baseline-2026-11-18/README.md)
and the [Gemini checkpoint](../gemini-2026-12-04/README.md) for related behavior.

The manifest records checksums for the local snapshots. Git excludes `source/`.
Publish the README and manifest alongside the implementation. For recovery,
verify the checksums and compare individual copies with current source before
restoring any files. The manifest’s Git HEAD records where the working tree
started at capture time. The copies include the uncommitted sidebar fix.
