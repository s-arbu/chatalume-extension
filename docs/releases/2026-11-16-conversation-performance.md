# Conversation performance repair — 2026-11-16

The adaptive text pass reset and reapplied every conversation ink/code marker on
ordinary page mutations, interleaving style reads and DOM writes. Reading comfort
also measured text ranges across off-screen history. The local reproduction did
not demonstrate a self-sustaining idle loop; both versions settled at idle.

The repair keeps stable marks in place, captures native code ink only when needed,
and scans visible/nearby conversation text. Scroll events refresh newly visible
ink; detached/ineligible marks and paused-wallpaper state still clean up. Reading
comfort skips off-screen messages and caches eligibility per visible text parent.
The wallpaper appearance, user-bubble treatment, sidebar sizing, and footer CSS
were not changed.

A source-level isolated Chromium reproduction used 60 messages, 8 paragraphs per
message, inline code, and 10 identical native-style updates after settling:

| Metric | Before | After |
| --- | ---: | ---: |
| Computed-style reads | 42,040 | 690 |
| Text-range measurements | 14,400 | 350 |
| Marker sets | 14,400 | 0 |
| Marker removals | 9,600 | 0 |
| Measured animation-callback JS work | 97.9 ms | 12.6 ms |

Scrolling preserved text focus and adaptive ink; code retained its original red;
cleanup removed every added text/code marker. Idle measurements were zero in both
versions. These are local reproduction measurements, not production CPU estimates
or proof that every native-provider layout is fast. Wallpaper analysis was stubbed
to a fixed dark palette to isolate DOM/rendering work. The before baseline used the
preserved reading-comfort source and reconstructed the original ink pass in temp
files. No extension build, packaging, or full suite was run.

`tests/chatgpt-performance.spec.ts` adds an unrun long-history regression covering
zero stable marker rewrites, incoming text on scroll, native code colors, visible
reading surfaces, and cleanup. TypeScript and diff checks pass. A fresh user-built
Brave check is still needed for the reported native-chat performance problem.
