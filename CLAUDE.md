# Urbania · CTO

Urbania is an architect-led home studio for District 5 (New Cairo), a sister brand to Bianco (`../bianco-app`). The code map and setup are in `HANDOFF.md`.

## Rules
- Follow Bianco's patterns: plain HTML/CSS/JS, one API function (`api/main.js`), Neon Postgres, no build step. Read the matching Bianco code before adding something new.
- Two databases always: Production uses the live Neon database, Preview and Development use the test one. Never point a preview at live data.
- No environment variables to enter: the secret, PIN and WhatsApp number live in the settings table. Never print them.
- Show a Vercel preview link and get approval before anything goes live (a merge to `main` = live).
- Ask before anything that costs money.
- Voice: a neighbour talking, not an ad. Short sentences, plain words, no hype, no exclamation marks or emojis. Say what happens. Never give ETAs or claim things we don't have.
- Arabic is MSA (formal). No letter-spacing, line-height +0.2, Latin digits. The header never mirrors; only the content flips. Wrap Latin codes in Arabic text in `<bdi>` or U+2066…U+2069.
- Logo: outlined SVG only, never live text, never mirrored.
- The admin stays mini: booked visits, done, cancelled, settings. Gallery photos go straight into Vercel Blob (before-<name> / after-<name>).
