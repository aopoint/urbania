# Urbania v1: handoff

## What this is
Urbania is an architect-led home studio for District 5, New Cairo. A senior architect designs and supervises every job and his crews build it. Services: carpentry, finishing & decor, landscaping. One offer: a free architect visit. Flow: free visit → drawing → signed spec + deposit → crew builds (before/after photos) → architect signs off → customer pays the rest.

## What's built
Plain HTML/CSS/JS, one Vercel Node function, Postgres. Same structure as Bianco (`../bianco-app`).
- `index.html` + `assets/site.css` + `assets/site.js`: the landing page at `/` (hero, services, how it works, meet the architect, before/after gallery, how pricing works, FAQ, booking, footer). English is in the HTML; Arabic (MSA) swaps in by `data-t` key from `AR` in site.js. The choice is kept in `localStorage urbania_lang`.
- **Booking** (`#book`): name, mobile, unit code, service, preferred day, optional photo (shrunk to ≤ 1600 px on the phone). `POST /api/bookings` saves it with a code (U1001…), then the page opens `wa.me/<WHATSAPP_NUMBER>` with the details filled in, in the visitor's language. Without `WHATSAPP_NUMBER` the page just confirms and says we'll message them.
  - Unit codes use Bianco's standard (`api/_lib/units.js` + `d5.js`, copied): `D9A-31`, villas `80C`. Never blocks; unknown units are saved as typed and flagged "check unit".
  - Days: tomorrow and the 13 days after, no Fridays (Cairo dates), from `GET /api/config`.
  - Spam: a hidden honeypot field and at most 5 bookings per hour per connection.
- `staff.html` (`/staff`, `assets/staff.js`): PIN sign-in (`ADMIN_PIN`, 5 wrong tries = 15-minute lock), then
  - **Bookings**: filter by status (New → Visit set → Quoted → Building → Done / Cancelled), call, WhatsApp (greeting in the customer's language), photo, status, team note.
  - **Gallery**: upload before/after pairs to Vercel Blob, captions EN/AR, order, hide, delete. The landing shows them; until there is one it shows empty placeholders.
  - **Architect**: name, title, bio (EN + AR) and photo for "Meet the architect". Empty fields show the default text.
  - A "Test data" badge shows on any deployment that isn't Production.
- `api/main.js`: routes `GET config`, `GET unit_preview`, `POST bookings`, `POST login`, `GET bookings`, `PATCH booking`, `GET/POST/PATCH gallery`, `GET/POST architect`.
- `api/_lib/db.js`: Neon when `DATABASE_URL` is set, else local PGlite in `.pglite`. Tables are created in code (`SCHEMA`, bump `SCHEMA_V` after adding to it): `bookings`, `gallery`, `settings`, `events`, `login_attempts`.
- Brand: `assets/brand/` (`logo.svg` teal + ink, `logo-white.svg`, `mark.svg`, `icon.svg`, `lockup.js` for the staff page). The lockup is outlined from Jost Medium: mark height = 1.5 × cap height, centred on the caps, gap = 0.75 × cap height, tracking +14%. "Mark height" is the drawn mark (76 of the 96 grid). Icons: `assets/icon-192/512.png`, `icon-maskable-192/512.png`, `apple-touch-icon.png` (180), `favicon-32.png`; white mark on teal at 64% (maskable 52%, inside the safe zone), radius 23%. Share image: `assets/og.jpg` (1200 × 630, keep under ~300 KB for WhatsApp).
- `scripts/` (not deployed): `lockup.cjs`, `icons.cjs`, `render.cjs` rebuild the brand files. They need `jost.ttf` (Jost Medium) next to them and `npm i opentype.js playwright`.

## Run locally
`npm install && node dev.js`, then http://localhost:3000 and http://localhost:3000/staff (local PIN 1111).

## Setup on Vercel (once)
1. **Project**: vercel.com → Add New → Project → import `aopoint/urbania`. Framework preset "Other", no build command. Production branch = `main`. Every other branch gets a Preview URL.
2. **Live database**: Project → Storage → Create Database → Neon → name `urbania-db`, region Frankfurt → connect it to this project for **Production only**. That sets `DATABASE_URL` for Production.
3. **Test database**: Storage → Create Database → Neon again → name `urbania-test`, region Frankfurt → connect it for **Preview and Development only**. (If the free plan won't allow a second database: open `urbania-db` in Neon, create a branch `test`, and add its connection string as `DATABASE_URL` for Preview + Development under Settings → Environment Variables.)
4. **Photos**: Storage → Create → Blob → `urbania-photos` → connect to all environments (`BLOB_READ_WRITE_TOKEN`).
5. **Environment variables** (Settings → Environment Variables, all environments unless noted):
   - `APP_SECRET`: a long random string (40+ characters, from a password manager). Signs staff sign-ins.
   - `ADMIN_PIN`: 6 digits for `/staff`. Use a different one for Preview if you like.
   - `WHATSAPP_NUMBER`: the number bookings go to, e.g. `201xxxxxxxxx` or `01xxxxxxxxx`. Optional until you have it.
   - Redeploy after adding variables.
6. **Domain** (after buying it): Settings → Domains → add `geturbania.com` and `www.geturbania.com` (www redirects to the apex). Canonical, og:url and the sitemap already use `https://geturbania.com/`.

Functions run in `fra1` (Frankfurt), next to the Neon region (`vercel.json`).
