# Urbania v1: handoff

## What this is
Urbania is an architect-led home studio for District 5, New Cairo. A senior architect designs and supervises every job and his crews build it. Services: carpentry, finishing & decor, landscaping. One offer: a free architect visit. Flow: free visit → drawing → signed spec + deposit → crew builds (before/after photos) → architect signs off → customer pays the rest.

## What's built
Plain HTML/CSS/JS, one Vercel Node function, Postgres. Same structure as Bianco (`../bianco-app`).
- `index.html` + `assets/site.css` + `assets/site.js`: the landing page at `/` (hero, services, how it works, meet the architect, before/after gallery, how pricing works, FAQ, booking, footer). English is in the HTML; Arabic (MSA) swaps in by `data-t` key from `AR` in site.js. The choice is kept in `localStorage urbania_lang`.
- **Booking** (`#book`): name, mobile, unit code, service, preferred day, optional photo (shrunk to ≤ 1600 px on the phone). `POST /api/bookings` saves it with a code (U1001…), then the page opens `wa.me/<number>` with the details filled in, in the visitor's language. The number is set in /staff → Settings; while it's empty the page just confirms and says we'll message them.
  - Unit codes use Bianco's standard (`api/_lib/units.js` + `d5.js`, copied): `D9A-31`, villas `80C`. Never blocks; unknown units are saved as typed and flagged "check unit".
  - Days: tomorrow and the 13 days after, no Fridays (Cairo dates), from `GET /api/config`.
  - Spam: a hidden honeypot field and at most 5 bookings per hour per connection.
- `staff.html` (`/staff`, `assets/staff.js`): a mini admin, kept small on purpose.
  - **First visit**: no PIN exists yet, so the page asks you to choose one (4–8 digits, stored hashed in `settings.pin_hash`). After that it asks for the PIN; 5 wrong tries = 15-minute lock. Live and test each have their own PIN, because they are separate databases.
  - **Booked**: visits grouped by preferred day (earliest first, "Today" / "Tomorrow", past days in amber), with call, WhatsApp (greeting in the customer's language), the photo, **Done** and **Cancel**. **Done** and **Cancelled** tabs, each with "Back to booked".
  - **Settings**: the WhatsApp number bookings go to, and change PIN.
  - A "Test data" badge shows on any deployment that isn't Production.
- **Gallery**: no admin screen. Upload photos to the Blob store in the Vercel dashboard (Storage → urbania-photos → Upload), named `before-<name>.jpg` and `after-<name>.jpg`, e.g. `before-kitchen-d9a.jpg` + `after-kitchen-d9a.jpg` (a `gallery/` folder works too). `GET /api/gallery` pairs them by `<name>`, newest first, cached at Vercel's edge for 10 minutes. Until there is a pair, the page shows empty placeholders. Booking photos go under `bookings/` and never show.
- **Meet the architect**: static text in `index.html` (EN) and `AR` in `assets/site.js`. Send the bio and a photo and they go in there (`assets/img/`).
- `api/main.js`: routes `GET config`, `GET gallery`, `GET unit_preview`, `POST bookings`, `GET auth`, `POST setup`, `POST login`, `GET bookings`, `PATCH booking`, `GET/POST settings`.
- `api/_lib/db.js`: Neon when `DATABASE_URL` is set, else local PGlite in `.pglite`. Tables are created in code (`SCHEMA`, bump `SCHEMA_V` after adding to it): `bookings`, `settings` (app_secret, pin_hash, whatsapp), `events`, `login_attempts`.
- **No environment variables to enter.** `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN` are added by the Neon and Blob integrations. The signing secret is created on first use and kept in `settings.app_secret`.
- Brand: `assets/brand/` (`logo.svg` teal + ink, `logo-white.svg`, `mark.svg`, `icon.svg`, `lockup.js` for the staff page). The lockup is outlined from Jost Medium: mark height = 1.5 × cap height, centred on the caps, gap = 0.75 × cap height, tracking +14%. "Mark height" is the drawn mark (76 of the 96 grid). Icons: `assets/icon-192/512.png`, `icon-maskable-192/512.png`, `apple-touch-icon.png` (180), `favicon-32.png`; white mark on teal at 64% (maskable 52%, inside the safe zone), radius 23%. Share image: `assets/og.jpg` (1200 × 630, keep under ~300 KB for WhatsApp).
- `scripts/` (not deployed): `lockup.cjs`, `icons.cjs`, `render.cjs` rebuild the brand files. They need `jost.ttf` (Jost Medium) next to them and `npm i opentype.js playwright`.

## Run locally
`npm install && node dev.js`, then http://localhost:3000 and http://localhost:3000/staff (the first visit asks you to choose a PIN).

## Setup on Vercel (once)
1. **Project**: vercel.com → Add New → Project → import `aopoint/urbania`. Framework preset "Other", no build command. Production branch = `main`. Every other branch gets a Preview URL.
2. **Live database**: Project → Storage → Create Database → Neon → name `urbania-db`, region Frankfurt → connect it to this project for **Production only**. That sets `DATABASE_URL` for Production.
3. **Test database**: Storage → Create Database → Neon again → name `urbania-test`, region Frankfurt → connect it for **Preview and Development only**. (If the free plan won't allow a second database: open `urbania-db` in Neon, create a branch `test`, and add its connection string as `DATABASE_URL` for Preview + Development under Settings → Environment Variables.)
4. **Photos**: Storage → Create → Blob → `urbania-photos`, **public** access → connect to all environments (`BLOB_READ_WRITE_TOKEN`).
5. **Open `/staff`** on the preview link, choose the test PIN, and add the WhatsApp number in Settings. Do the same on the live site once it's up (separate database, separate PIN). Nothing to type into Vercel's Environment Variables.
6. **Domain** (after buying it): Settings → Domains → add `geturbania.com` and `www.geturbania.com` (www redirects to the apex). Canonical, og:url and the sitemap already use `https://geturbania.com/`.

Functions run in `fra1` (Frankfurt), next to the Neon region (`vercel.json`).
