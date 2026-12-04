# Gemini sidebar and wallpaper checkpoint — 2026-12-04

The owner confirmed Gemini works after the wallpaper fit correction. This
checkpoint records the affected integration. For shared rendering behavior, see
the [November provider baseline](../provider-baseline-2026-11-18/README.md).

Gemini follows the width of the chat pane as its sidebar opens or collapses.
The saved image fit applies in both states. Cover fills the pane to its edges.
Contain shows the whole image and can leave margins when aspect ratios differ.

The expanded sidebar previously forced Contain even when the saved setting was
Cover. Brave showed both white bands with the sidebar expanded. Restoring the
saved Cover fit in that tab removed both bands and kept the wallpaper aligned
to the sidebar. A focused Chromium check passed for both sidebar widths and
gave the expected result for each fit. TypeScript also passed.

ChatGPT shell styling and its regression fixture were left intact. Its December
fix is already in Git at `aad5457`. The viewport regression in
[`tests/wallpaper-viewport.spec.ts`](../../../tests/wallpaper-viewport.spec.ts)
checks the saved Cover and Contain modes with an expanded sidebar.

The manifest records checksums of the local source copies. Git excludes the
`source/` directory, so publish the README and manifest alongside the actual
implementation. The manifest's Git HEAD is capture provenance for this working
copy. For local recovery, verify the checksums and compare individual files
against current source before restoring any changes.
