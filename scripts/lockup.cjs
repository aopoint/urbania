const opentype = require('opentype.js'), fs = require('fs');
const f = opentype.loadSync('jost.ttf');
const upm = f.unitsPerEm, text = 'URBANIA', track = 0.14 * upm;
const glyphs = f.stringToGlyphs(text);
// cap height: ink top of B (flat-topped)
const B = f.charToGlyph('B').getBoundingBox(); const capH = B.y2;
let x = 0, paths = [], minX = Infinity, maxX = -Infinity;
glyphs.forEach((g, i) => {
  const p = g.getPath(x, 0, upm); const bb = p.getBoundingBox();
  minX = Math.min(minX, bb.x1); maxX = Math.max(maxX, bb.x2);
  paths.push(p.toPathData(1));
  const kern = i < glyphs.length - 1 ? f.getKerningValue(g, glyphs[i + 1]) : 0;
  x += g.advanceWidth + kern + track;
});
// word ink spans y from -capH (top) to 0 (baseline) in SVG coords (y down)
const markH = 1.5 * capH, s = markH / 76, gap = 0.75 * capH;
const markTop = -capH / 2 - markH / 2; // centred on the caps
const wordShift = -minX + 76 * s + gap; // word starts after mark + gap
const W = 76 * s + gap + (maxX - minX), H = markH;
const r = (n) => Math.round(n * 100) / 100;
const mark = `<g transform="translate(${r(-10 * s)} ${r(-10 * s)}) scale(${s.toFixed(4)})"><rect x="10" y="10" width="35" height="35" rx="3"/><path d="M71 10 H84 A2 2 0 0 1 86 12 V25 A20 20 0 0 1 66 45 H53 A2 2 0 0 1 51 43 V30 A20 20 0 0 1 71 10 Z"/><rect x="10" y="51" width="35" height="35" rx="3"/><rect x="51" y="51" width="35" height="35" rx="3"/></g>`;
const word = `<g transform="translate(${r(wordShift)} ${r(-markTop)})"><path d="${paths.join(' ')}"/></g>`;
const svg = (mc, wc) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(W)} ${Math.ceil(H)}" role="img" aria-label="Urbania"><g fill="${mc}">${mark}</g><g fill="${wc}">${word}</g></svg>`;
fs.writeFileSync('logo.svg', svg('#1F5D6B', '#14141F'));
fs.writeFileSync('logo-white.svg', svg('#FFFFFF', '#FFFFFF'));
fs.writeFileSync('logo-cc.svg', svg('var(--logo-mark,#1F5D6B)', 'currentColor'));
console.log({ upm, capH, kernSample: f.getKerningValue(glyphs[0], glyphs[1]), W: r(W), H: r(H), s: r(s), gap, ratio: r(W / H) });
