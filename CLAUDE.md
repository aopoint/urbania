# Urbania · CTO

Urbania is an architect-led home studio for District 5 (New Cairo), a sister brand to Bianco (`../bianco-app`). The code map and setup are in `HANDOFF.md`.

## Rules
- Follow Bianco's patterns: plain HTML/CSS/JS, one API function (`api/main.js`), no build step. Read the matching Bianco code before adding something new.
- No database for now: bookings are emailed (FormSubmit) and sent on WhatsApp. Preview bookings are marked [Test] in the subject.
- The repo is public. The booking email address lives only in the Vercel setting `BOOKING_EMAIL`: never put it in code, the page or a commit, and never print it.
- Show a Vercel preview link and get approval before anything goes live (a merge to `main` = live).
- Ask before anything that costs money.
- Voice: a neighbour talking, not an ad. Short sentences, plain words, no hype, no exclamation marks or emojis. Say what happens. Never give ETAs or claim things we don't have.
- Arabic is MSA (formal). No letter-spacing, line-height +0.2, Latin digits. The header never mirrors; only the content flips. Wrap Latin codes in Arabic text in `<bdi>` or U+2066…U+2069.
- Logo: outlined SVG only, never live text, never mirrored.
- No admin page. The inbox is the booking list. Gallery photos are files in `assets/gallery`, listed in `GALLERY` in site.js.
