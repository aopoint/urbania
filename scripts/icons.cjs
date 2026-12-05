const fs = require('fs');
const M = '<rect x="10" y="10" width="35" height="35" rx="3"/><path d="M71 10 H84 A2 2 0 0 1 86 12 V25 A20 20 0 0 1 66 45 H53 A2 2 0 0 1 51 43 V30 A20 20 0 0 1 71 10 Z"/><rect x="10" y="51" width="35" height="35" rx="3"/><rect x="51" y="51" width="35" height="35" rx="3"/>';
// size 512 units; mark visible 76 units → frac of the square, centred
const icon = (frac, radius) => { const s = (512 * frac) / 76, off = (512 - 76 * s) / 2 - 10 * s;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${radius}" fill="#1F5D6B"/><g fill="#FFFFFF" transform="translate(${off.toFixed(2)} ${off.toFixed(2)}) scale(${s.toFixed(4)})">${M}</g></svg>`; };
fs.writeFileSync('icon.svg', icon(0.64, 118));          // favicon + app icon (radius 23%)
fs.writeFileSync('icon-square.svg', icon(0.64, 0));     // Apple touch (iOS rounds it)
fs.writeFileSync('icon-maskable.svg', icon(0.52, 0));   // Android maskable: mark inside the 80% safe circle
fs.writeFileSync('mark.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><g fill="#1F5D6B">${M}</g></svg>`);
