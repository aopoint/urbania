# Urbania · CTO

Urbania is an architect-led home studio for District 5 (New Cairo), a sister brand to Bianco (`../bianco-app`). The code map and setup are in `HANDOFF.md`. Bianco is not mentioned anywhere on the site (owner's call, 5 Dec 2026).

## Rules
- Follow Bianco's patterns: plain HTML/CSS/JS, no build step. Read the matching Bianco code before adding something new.
- A static site, no server code, no database, no form. Booking = WhatsApp (pre-written message) or a call, straight to the architect (`PHONE` in site.js).
- We only work in District 5. Keep that clear wherever someone books.
- The repo is public: no private email addresses or secrets in it.
- Deploy directly: push to `main` (= live on geturbania.com) once a change is checked. No preview approval needed (the owner's standing instruction, 5 Dec 2026).
- Ask before anything that costs money.
- Voice: a neighbour talking, not an ad. Short sentences, plain words, no hype, no exclamation marks or emojis. Say what happens. Never give ETAs or claim things we don't have.
- Arabic is MSA (formal). No letter-spacing, line-height +0.2, Latin digits. The header never mirrors; only the content flips. Wrap Latin codes in Arabic text in `<bdi>` or U+2066…U+2069.
- Logo: outlined SVG only, never live text, never mirrored.
- No admin page. Gallery photos are files in `assets/gallery`, each a `<figure class="shot">` in index.html with an Arabic caption in `AR`.
