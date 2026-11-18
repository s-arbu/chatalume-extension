# Claude / ChatGPT provider fixes

- Claude: use the composer/content ancestry when main includes sidebar navigation; retain old main-based fallback. Test expanded, compact, hidden and overlay navigation.
- Claude: recognize standard-markdown, font-claude-response-body, font-claude-message and the newer user-bubble attribute alongside legacy selectors.
- ChatGPT: recognize turn and conversation-role attributes, user bubbles and main markdown/prose content alongside legacy role attributes.
- ChatGPT: remove decorative paint on the @container/composer wrapper while preserving the form's background.
- Claude bottom strips: deliberately deferred. The screenshot alone does not identify a safe wrapper, and the guessed parent rule was removed rather than risk stripping native composer paint.

Verification: normal build and TypeScript passed; 26 unit checks and 13 focused browser checks passed. Light/dark screenshots of the newer-layout fixtures were visually inspected. Existing Gemini viewport and conversation-comfort checks passed. No ZIP or publication. Signed-in Brave DOM was not directly available: these checks establish fixture behavior, not confirmed resolution of every live-provider variant.
