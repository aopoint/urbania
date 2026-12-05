# Urbania v1: handoff

## What this is
Urbania is an architect-led home studio for District 5, New Cairo. A senior architect designs and supervises every job and his crews build it. Services: carpentry, renovation & finishing, landscaping, pools & fountains. One offer: a free architect visit. Flow: free visit → drawing → signed spec + deposit → crew builds (before/after photos) → architect signs off → customer pays the rest.

## What's built
Plain HTML/CSS/JS and one Vercel Node function. Same structure as Bianco (`../bianco-app`), without a database.
- `index.html` + `assets/site.css` + `assets/site.js`: the landing page at `/` (hero, services, how it works, meet the architect, before/after gallery, how pricing works, FAQ, booking, footer). English is in the HTML; Arabic (MSA) swaps in by `data-t` key from `AR` in site.js. The choice is kept in `localStorage urbania_lang`.
- **Booking** (`#book`): name, mobile, unit code, service, preferred day. `POST /api/bookings` checks it, gives it a code (U + 4 digits) and emails it to the team. Then the page opens `wa.me/<number>` with the details filled in, in the visitor's language, and asks for a photo of the space there.
  - **Email**: sent through FormSubmit (free, no account) to the Vercel setting `BOOKING_EMAIL` (all environments). It is never in the code or the page; the repo is public. The very first booking makes FormSubmit send an "Activate form" email to that address: click it once, then every booking arrives (that first booking itself is not delivered). Bookings from previews have "[Test]" in the subject.
  - **WhatsApp number**: `WHATSAPP` at the top of `api/main.js`. While it's empty the page confirms the booking and says we'll message them. If the email fails and there's no WhatsApp number, the visitor is asked to try again, so a booking is never silently lost.
  - Unit codes use Bianco's standard (`api/_lib/units.js` + `d5.js`, copied): `D9A-31`, villas `80C`. Never blocks; unknown units are sent as typed and flagged "check it" in the email.
  - Days: tomorrow and the 13 days after, no Fridays (Cairo dates), from `GET /api/config`.
  - Spam: a hidden honeypot field and at most 5 bookings per hour per connection (in memory, per server instance).
- **Gallery**: put the photos in `assets/gallery/` and add a line per job to `GALLERY` in `assets/site.js` (`{ before: 'kitchen-before.jpg', after: 'kitchen-after.jpg' }`, newest first). Until there is one, the page shows empty placeholders.
- **Meet the architect**: static text in `index.html` (EN) and `AR` in `assets/site.js`. Send the bio and a photo and they go in there (`assets/img/`).
- `api/main.js`: routes `GET config`, `GET unit_preview`, `POST bookings`.
- Brand: `assets/brand/` (`logo.svg` teal + ink, `logo-white.svg`, `mark.svg`, `icon.svg`). The lockup is outlined from Jost Medium: mark height = 1.5 × cap height, centred on the caps, gap = 0.75 × cap height, tracking +14%. "Mark height" is the drawn mark (76 of the 96 grid). Icons: `assets/icon-192/512.png`, `icon-maskable-192/512.png`, `apple-touch-icon.png` (180), `favicon-32.png`; white mark on teal at 64% (maskable 52%, inside the safe zone), radius 23%. Share image: `assets/og.jpg` (1200 × 630, keep under ~300 KB for WhatsApp).
- `scripts/` (not deployed): `lockup.cjs`, `icons.cjs`, `render.cjs` rebuild the brand files. They need `jost.ttf` (Jost Medium) next to them and `npm i opentype.js playwright`.

## Run locally
`node dev.js`, then http://localhost:3000. Without `BOOKING_EMAIL`, bookings are printed in the terminal instead of emailed.

## Setup on Vercel
1. **Project** `urbania`, linked to `aopoint/urbania`. Production branch = `main` (a merge to `main` = live). Every other branch gets a Preview URL.
2. **Setting** `BOOKING_EMAIL` (encrypted, all environments): already added.
3. **Domain** (after buying it): Settings → Domains → add `geturbania.com` and `www.geturbania.com` (www redirects to the apex). Canonical, og:url and the sitemap already use `https://geturbania.com/`.

The Neon database `urbania-db` created during setup isn't used. It's on the free plan; delete it in Storage whenever.

Functions run in `fra1` (Frankfurt) (`vercel.json`).
