const { chromium } = require('playwright'); const fs = require('fs');
const out = '/home/user/urbania/assets/';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const png = async (svgFile, size, file, transparent = true) => {
    const svg = fs.readFileSync(svgFile, 'utf8');
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await p.screenshot({ path: out + file, omitBackground: transparent, clip: { x: 0, y: 0, width: size, height: size } });
  };
  await png('icon.svg', 32, 'favicon-32.png');
  await png('icon.svg', 192, 'icon-192.png');
  await png('icon.svg', 512, 'icon-512.png');
  await png('icon-maskable.svg', 192, 'icon-maskable-192.png', false);
  await png('icon-maskable.svg', 512, 'icon-maskable-512.png', false);
  await png('icon-square.svg', 180, 'apple-touch-icon.png', false);
  // OG image 1200 × 630
  const logo = fs.readFileSync('logo.svg', 'utf8');
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=Jost:wght@500&family=Inter:wght@500&display=swap" rel="stylesheet"></head>
  <body style="margin:0;width:1200px;height:630px;background:#F7F4EE;font-family:Inter;position:relative;overflow:hidden">
    <svg viewBox="0 0 96 96" style="position:absolute;right:-150px;bottom:-90px;width:520px;opacity:.09"><g fill="#1F5D6B"><rect x="10" y="10" width="35" height="35" rx="3"/><path d="M71 10 H84 A2 2 0 0 1 86 12 V25 A20 20 0 0 1 66 45 H53 A2 2 0 0 1 51 43 V30 A20 20 0 0 1 71 10 Z"/><rect x="10" y="51" width="35" height="35" rx="3"/><rect x="51" y="51" width="35" height="35" rx="3"/></g></svg>
    <div style="position:absolute;left:88px;top:92px;width:380px">${logo.replace('<svg ', '<svg style="width:380px;height:auto;display:block" ')}</div>
    <div style="position:absolute;left:88px;top:232px;width:820px;font:500 66px/1.08 Jost;color:#14141F;letter-spacing:-.01em">Anything at home, designed by an architect.</div>
    <div style="position:absolute;left:88px;bottom:84px;font:500 24px/1.4 Inter;color:#1F5D6B">Book a free architect visit · District 5, New Cairo</div>
  </body></html>`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(500);
  await p.screenshot({ path: out + 'og.jpg', type: 'jpeg', quality: 86 });
  await b.close();
})();
