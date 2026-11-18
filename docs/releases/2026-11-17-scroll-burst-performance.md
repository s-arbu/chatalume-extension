# Scroll burst scheduling — 2026-11-17

Idle is confirmed fixed by the user following the editor attribute-repair fix.
The remaining work concerns scrolling, not a reproduced idle loop.

In the live Brave conversation, an eight-second sequence of 48 scroll steps
160 ms apart caused 407 extension-related attribute writes with wallpaper on,
and zero with it paused. Both sequences recorded zero long tasks. This does
not establish total renderer CPU cost or imply native ChatGPT scrolling is free.

The 100 ms debounce expired between scroll steps and repeatedly measured glyphs,
updated adaptive ink, and restored blurred surfaces. Shared scroll settling is
now 250 ms for page reconciliation, reading comfort and text contrast. Existing
behavior hides reading surfaces while scrolling and restores them on settling;
no provider CSS, wallpaper fit, sidebar behavior, or saved settings changed.

The actual source pipeline in isolated Brave, with 1,500 messages and 24 wheel
steps 160 ms apart, measured:

| Metric | Before | After |
| --- | ---: | ---: |
| Geometry reads | 7,140 | 285 |
| Style reads | 6,577 | 275 |
| Text-range reads | 2,098 | 84 |
| Scheduled frame callbacks | 144 | 6 |
| Script duration | 79.5 ms | 4.7 ms |

Wall-clock timings vary. The regression probe asserts fewer than 1,500 geometry
reads and verifies new display:contents messages receive both ink and comfort
following scrolling. Run `node scripts/diagnostics/scroll-burst-probe.cjs`.
The pre-change measurement exceeds the assertion threshold. TypeScript passed.
This source probe does not certify live-provider CPU usage after deployment.
No extension build or ZIP was created; the user builds and reloads.
