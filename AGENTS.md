# CLAUDE.md

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:

- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:

- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:

- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:

- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:

```text
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.

## Agent skills

### Design

Before creating, changing, or reviewing extension UI, read [DESIGN.md](DESIGN.md).
Apply its tokens, component rules, and visual acceptance checks within the requested scope.
For the legacy prerelease website in `site/`, use the website project's design guide at
`../chatalume-site/DESIGN.md`; do not apply extension layout rules to marketing pages.

### Issue tracker

Issues are tracked in GitHub Issues using the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses the default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, and `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

This is a single-context repository with `CONTEXT.md` and ADRs under `docs/adr/`. See `docs/agents/domain.md`.

### Commit messages

Use concise Conventional Commit messages focused on intent rather than a long change inventory. See `docs/agents/commit-messages.md` when writing or reviewing a commit message.

### Provider checkpoints

Before changing ChatGPT or shared content rendering, read
[the current provider baseline](docs/checkpoints/provider-baseline-2026-11-18/README.md)
and [the older ChatGPT checkpoint](docs/checkpoints/chatgpt-2026-11-14/README.md).
Preserve its confirmed behavior, review the affected regression coverage, and keep
checkpoint snapshots intact. Respect the current user instructions about builds/testing.

Before changing Gemini sidebar geometry or shared wallpaper fit, also read
[the Gemini checkpoint](docs/checkpoints/gemini-2026-12-04/README.md).
Preserve the saved image fit at every sidebar width.

Before changing Claude sidebar geometry, read
[the Claude checkpoint](docs/checkpoints/claude-2026-12-04/README.md).
Use the visible sidebar wrapper for the wallpaper boundary when it clips an inner panel.
