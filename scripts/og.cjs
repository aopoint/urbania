// Share image (WhatsApp, iMessage, social): 1200 × 630, rendered with Playwright. Photo: og-photo.jpg, made with Figma image generation.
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
    <img src="${photo}" style="position:absolute;left:540px;top:-20px;width:670px;height:670px;object-fit:cover">
    <div style="position:absolute;left:540px;top:0;width:150px;height:630px;background:linear-gradient(90deg,#1F5D6B,rgba(31,93,107,0))"></div>
    <div style="position:absolute;left:72px;top:78px;width:260px">${logo.replace('<svg ', '<svg style="width:260px;height:auto;display:block" ')}</div>
    <div style="position:absolute;left:72px;top:196px;width:500px;font:500 58px/1.1 Jost;color:#fff;letter-spacing:-.005em">Anything at home, designed by an architect.</div>
    <div style="position:absolute;left:72px;top:414px;width:470px;font:400 24px/1.4 Inter;color:rgba(255,255,255,.86)">Free architect visit · District 5, New Cairo</div>
    <div style="position:absolute;left:72px;bottom:62px;font:500 22px/1 Inter;color:#A9D3DB">geturbania.com</div>
  </div></body></html>`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(400);
  await p.screenshot({ path: out, type: 'jpeg', quality: 88 });
  await b.close();
})();
