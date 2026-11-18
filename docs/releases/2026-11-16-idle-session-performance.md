# Idle-session rendering optimization — 2026-11-16

The user reported renewed slowdown after roughly 15–60 minutes while the tab was
idle. This patch addresses measured work-retention/scheduling problems; it does
not claim to reproduce that exact elapsed-time failure in the user's Brave tab.
The Aw, Snap screenshot was taken after manually killing the renderer and is not
independent proof of the preceding cause.

## Reproduced patterns and fixes

- Hidden cached transcripts still incurred style/layout preparation. Reading and
  contrast now check rendering eligibility before geometry, honoring browser-skipped
  content via `checkVisibility({contentVisibilityAuto:true,visibilityProperty:true})`.
  The `display:contents` exception remains supported only under a rendered parent.
- Mark/code tracking retained every connected message visited. It now releases
  marks outside the viewport/look-ahead, bounding strong references and styles.
- Background refresh calls still measured text. Renderers and the page scheduler
  suspend when document.hidden and refresh on visibility return.
- Unchanged root-theme signals emitted callbacks. Those callbacks are deduplicated.
- Any ancestor CSS transition kept the wallpaper RAF loop alive. Following is now
  limited to geometry-changing properties; decorative color transitions settle.
- Native mutation batches now share one provider-surface refresh per animation
  frame. Controller teardown removes listeners and cancels outstanding work.

## Focused source-level evidence

`node --no-warnings scripts/diagnostics/long-session-probe.cjs` drives the actual
source functions in an isolated local Chromium page, without producing a dist build.
Set PLAYWRIGHT_CHROMIUM_EXECUTABLE if using a different installed browser revision.
It requires Node supporting module.stripTypeScriptTypes. Wallpaper classification
is stubbed to isolate rendering work. Background visibility is simulated inside
that test realm. It is accelerated state/event coverage, not an hour-long live soak.

| Signal | Before | After |
| --- | ---: | ---: |
| Style reads, 3 updates / 200 cached hidden turns | 3,972 | 378 |
| Style reads, 3 updates / 800 cached hidden turns | 14,772 | 378 |
| Style reads / 10 background updates | 49,240 | 0 |
| Text ranges / 10 background updates | 360 | 0 |
| Retained text/code marks after visiting 160 turns | 160 / 160 | 24 / 24 |
| Callbacks for 10 unchanged theme signals | 10 | 0 |
| Viewport frames during 250ms of a decorative transition | 15 | 0 |

The probe's assertions failed on preserved pre-patch sources and passed after the
patch. Visible resume restored focused text and adaptive ink. The earlier long-chat
probe also remains relevant to incremental writes, code colors, and cleanup.

The rendering-eligibility API behavior follows the
[CSSOM View working draft](https://drafts.csswg.org/cssom-view/#dom-element-checkvisibility).

## Remaining verification

TypeScript/diff checks and focused source probes were run. The new built-extension
regression (`tests/chatgpt-idle-session.spec.ts`) was added but not run. No extension
build or ZIP was generated. Existing provider CSS, wallpaper framing, preset files,
and the immutable 2026-11-14 checkpoint are retained. The updated viewport module
changes scheduling only, preserving sidebar geometry calculations.

A fresh user-built Brave session still needs the original 15–60 minute idle check,
including foreground/background idle and returning to type/scroll. If the issue
returns, compare CPU after pausing wallpaper without killing the renderer, then
capture a short DevTools CPU profile to distinguish remaining extension work from
native-provider/browser activity.
