# Adaptive conversation contrast — 2026-11-16

User-authorized changes after the preserved 2026-11-14 ChatGPT checkpoint:

- Preset selections hide the redundant source thumbnail beneath the gallery;
  the large preview remains. Uploaded-image thumbnails and toolbar images retain
  their existing behavior.
- Wallpaper classification uses a local 64×64 sample of the displayed image,
  matching cover/contain, image position, visibility, blend strength/tone and the
  provider light/dark backdrop. It compares relative-luminance contrast for the
  light/dark ink candidates. No image or message data is transmitted.
- Conversation text directly over wallpaper adapts even with reading comfort off,
  per the user's explicit choice. Code colors, links, controls and opaque native
  cards keep their native treatment. Pausing/removing wallpaper clears added marks
  and styles. Animated wallpapers are sampled without a per-frame analysis loop.
- Reading comfort uses the classified palette when available. Sent ChatGPT user
  bubbles receive the feathered reading surface while comfort is active; native
  bubble backgrounds return when it is off. The composer stays excluded.
- The settings conversation preview reflects the selected palette.

Whole-pane classification is a readability aid, not a per-pixel contrast guarantee
for images containing both very light and very dark areas. If local decoding or
canvas sampling fails, keep native text colors. The original checkpoint snapshots
remain intact. ChatGPT sidebar sizing and decorative-footer fixes are unchanged.

Validation: TypeScript static check and diff/whitespace inspection. New classifier
unit coverage and expanded ChatGPT fixture coverage were added but not run, matching
user instructions. No extension build, ZIP, or live-provider success is claimed.
User-built Brave verification remains required for dark/light wallpaper swaps,
comfort on/off, native bubble restoration, collapsed/expanded sent messages, and
provider-specific opaque code/cards.
