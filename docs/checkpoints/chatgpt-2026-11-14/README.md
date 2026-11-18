# ChatGPT checkpoint — 2026-11-14

Source snapshot saved without changing runtime files or resetting existing work.
This is a working-tree restore reference, not a Git commit or a release package.

## Confirmed in the user's Brave session

- Wallpaper follows the sidebar and fills the chat pane with the saved fit. ChatGPT
  must not introduce the earlier automatic `contain` override or letterboxing.
- Reading comfort covers ordinary answers, including `[data-markdown-text-style]`
  and `[data-dil-response]`, as well as editable writing-block answers.
- Comfort remains localized behind conversation text. New-chat screens and the
  composer are excluded. Preserve provider settings and enable/disable behavior.
- The bottom white strip was the separate native `footer-*` overlay's `::before`
  gradient and `::after` solid surface. Its pointer-events-disabled positioning
  classes identify it; clear those layers while retaining the rounded input card.
- Existing-page callbacks stop using extension APIs after context invalidation.

## Native appearance and verification limits

The user identified ChatGPT's own Purple accent setting during border debugging.
The agreed product direction is to preserve native customization and useful
keyboard focus. The snapshot nevertheless retains the exact current source,
including the latest `.ProseMirror` focus override. That last override was not
visually confirmed. It is captured for recovery, not certified as necessary;
review it separately rather than claiming the entire snapshot is visually verified.
Do not infer that an accent preference alone proves the source of a full-pane ring.

The user builds locally. A stale dist stylesheet previously hid a source fix;
compare source and dist before diagnosing a reported regression. Do not build,
package ZIPs, alter native provider preferences, or run tests without respecting
the user's current workflow instructions.

## Future changes

Before changing ChatGPT integration or shared rendering, storage, theme, or
extension-lifecycle code, consult this checkpoint and review the affected contract.
Keep Gemini/Claude-specific styling scoped to those providers. Preserve unrelated
working-tree edits. Refresh this checkpoint only by creating a new checkpoint
folder; leave this one intact.

`tests/chatgpt-checkpoint.spec.ts` models the actual DOM attributes and footer
structure supplied in the diagnostics. It covers text focus, composer exclusion,
footer transparency, sidebar resizing, and saved cover fit in light/dark themes.
It was added but NOT run when this checkpoint was saved. Once testing is authorized,
use a fresh user-built dist with `bunx playwright test chatgpt-checkpoint.spec.ts`.
Fixture checks do not replace live-provider verification when markup changes.

## Recovery and integrity

`manifest.json` records the original file paths, snapshot paths, Git HEAD and SHA-256
hashes. `source/` contains exact bytes with `.snapshot` suffixes. Compare a live file
with its snapshot before making a targeted repair; review subsequent changes before
restoring anything. Never copy the whole snapshot over newer work indiscriminately.
Dependencies, build output, saved browser settings, credentials, and wallpaper image
assets are not backed up here. This checkpoint contains source only.
