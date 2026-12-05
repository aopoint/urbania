// Local dev server: static files + /api/* through the same handler Vercel runs. Not deployed. Same as Bianco's dev.js.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import handler from './api/main.js';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain', '.ico': 'image/x-icon' };
const PORT = process.env.PORT || 3000;

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname.startsWith('/api/')) {
    req.query = { ...Object.fromEntries(u.searchParams), path: u.pathname.slice(5) };
    return handler(req, res);
  }
  if (u.pathname === '/staff') u.pathname = '/staff.html'; // same rewrite as vercel.json
  if (u.pathname === '/book') { res.statusCode = 302; res.setHeader('Location', '/#book'); return res.end(); }
  let p = path.join(ROOT, decodeURIComponent(u.pathname));
  if (u.pathname.endsWith('/')) p = path.join(p, 'index.html');
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; return res.end('Not found'); }
  res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream');
  fs.createReadStream(p).pipe(res);
}).listen(PORT, () => console.log('http://localhost:' + PORT));
