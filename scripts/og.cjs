// Share image (WhatsApp, iMessage, social): 1200 × 630, rendered with Playwright. Text sits in the centre square, which is all
// WhatsApp shows in small previews; the photo shows on both sides in the wide preview. Photo: og-photo.jpg, made with Figma image generation.
// Run: node scripts/og.cjs  →  assets/og.jpg. Bump ?v= on og:image in index.html after changing it, so WhatsApp fetches the new one.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const dir = __dirname, out = process.argv[2] || path.join(dir, '../assets/og.jpg');
const logo = fs.readFileSync(path.join(dir, '../assets/brand/logo-white.svg'), 'utf8');
const photo = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(dir, 'og-photo.jpg')).toString('base64');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500&family=Jost:wght@500&display=swap" rel="stylesheet">
  <style>body{margin:0}</style></head>
  <body><div style="position:relative;width:1200px;height:630px;overflow:hidden;background:#1F5D6B;font-family:Inter">
    <img src="${photo}" style="position:absolute;left:0;top:-190px;width:1200px;height:1200px;object-fit:cover">
    <!-- the centre 630 × 630 is the square WhatsApp shows in small previews: everything that matters sits inside it -->
    <div style="position:absolute;left:285px;top:0;width:630px;height:630px;background:#1F5D6B;box-shadow:0 0 60px rgba(20,20,31,.35)"></div>
    <div style="position:absolute;left:285px;top:0;width:630px;height:630px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:0">
      <div style="width:250px">${logo.replace('<svg ', '<svg style="width:250px;height:auto;display:block" ')}</div>
      <div style="margin-top:44px;width:520px;font:500 52px/1.12 Jost;color:#fff;letter-spacing:-.005em">Anything at home, designed by an architect.</div>
      <div style="margin-top:26px;font:400 23px/1.4 Inter;color:rgba(255,255,255,.86)">Free architect visit · District 5, New Cairo</div>
      <div style="margin-top:34px;font:500 20px/1 Inter;color:#A9D3DB">geturbania.com</div>
    </div>
  </div></body></html>`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(400);
  await p.screenshot({ path: out, type: 'jpeg', quality: 88 });
  await b.close();
})();
