# Urbania v1: handoff

## What this is
Urbania is an architect-led home studio for District 5, New Cairo. A senior architect designs and supervises every job and his crews build it. Services: renovation & finishing (the main one, shown as a large card first), carpentry, landscaping, pools & fountains. One offer: a free architect visit. Flow: free visit → drawing → signed spec + deposit → crew builds (before/after photos) → architect signs off → customer pays the rest.

## What's built
A static site: plain HTML/CSS/JS, no server code, no database. Same look and structure as Bianco (`../bianco-app`).
- `index.html` + `assets/site.css` + `assets/site.js`: the landing page at `/` (hero, services, how it works, meet the architect, our-work gallery, how pricing works, FAQ, booking, footer). English is in the HTML; Arabic (MSA) swaps in by `data-t` key from `AR` in site.js. The choice is kept in `localStorage urbania_lang`.
- **Booking is a tap.** Every "Book" button opens WhatsApp to the architect with a message already written in the visitor's language ("I'd like a free architect visit for my home in District 5. What I need: … My unit code: … A day that suits me: …"). A service card's button fills in that service. Next to it, **Call** dials the same number. The number is `PHONE` at the top of `assets/site.js`; until it's set, the buttons scroll to the booking section.
- **District 5 only** is said in the hero, in a box above the booking buttons, in the FAQ and in the WhatsApp message.
- On phones, round floating WhatsApp and Call buttons (icons only) appear once the hero buttons scroll away, and hide at the booking section. The number itself is never shown.
- **Pictures**: the hero shows a District 5 garden with a stone fountain and a pool (`assets/img/hero-garden.jpg`, cut from the share-image photo `scripts/og-photo.jpg`, made with Figma image generation). It sets the mood only: never caption it as our job. Real jobs go in the gallery. "How pricing works" is four short price facts (Free, One price, Two payments, Per visit) beside the kitchen elevation drawing (inline SVG; its window is the Urbania mark). It must not repeat the "How it works" steps.
- **Gallery** ("Our work"): real job photos are static `<figure class="shot">` entries in `index.html`, files in `assets/gallery/` (resized, metadata stripped, light/colour/sharpness touched up only, nothing added or removed; pool, walkway and gate were also upscaled with Topaz via Figma Weave), captions by `data-t` key (`g1`…) with Arabic in `AR`. Never put AI or stock images here. A design drawing (not built yet) must be captioned as a design. Layout: phone 2 columns, computer 4; `class="shot wide"` takes two columns and on a computer is cut to the same height as the photos beside it. Keep each computer row full (wide = 2, normal = 1, 4 per row).
- **Meet the architect**: static text in `index.html` (EN) and `AR` in `assets/site.js`. His portrait is `assets/img/architect.jpg` (760×950), with a small "On site" inset (`assets/img/architect-onsite.jpg`, cropped around him; the people with him are not named or described as his crew). Name: Osama Abdelwahab (أسامة عبد الوهاب), Cairo University graduate, 1970, over 50 years of experience.
- Brand: `assets/brand/` (`logo.svg` teal + ink, `logo-white.svg`, `mark.svg`, `icon.svg`). The lockup is outlined from Jost Medium: mark height = 1.5 × cap height, centred on the caps, gap = 0.75 × cap height, tracking +14%. "Mark height" is the drawn mark (76 of the 96 grid). Icons: `assets/icon-192/512.png`, `icon-maskable-192/512.png`, `apple-touch-icon.png` (180), `favicon-32.png`; white mark on teal at 64% (maskable 52%, inside the safe zone), radius 23%. Share image: `assets/og.jpg` (1200 × 630, keep under ~300 KB for WhatsApp): the logo and headline on a teal square in the centre (all WhatsApp shows in small previews), with a District 5 home on both sides: oak carpentry on the left, garden, fountain, pool and villas on the right (`scripts/og-photo.jpg`, made with Figma image generation). Rebuild with `node scripts/og.cjs`, then bump `?v=` on og:image.
- `scripts/` (not deployed): `lockup.cjs`, `icons.cjs`, `render.cjs` rebuild the brand files. They need `jost.ttf` (Jost Medium) next to them and `npm i opentype.js playwright`.

## Run locally
`node dev.js`, then http://localhost:3000.

## Vercel
- Project `urbania`, linked to `aopoint/urbania`. Production branch = `main` (a push to `main` = live; changes go straight there). Every other branch gets a Preview URL.
- Domain `geturbania.com` (bought on Vercel), `www` redirects to it. Canonical, og:url and the sitemap use `https://geturbania.com/`.
- The Neon database `urbania-db` made during setup isn't used. It's on the free plan; delete it in Storage whenever.
