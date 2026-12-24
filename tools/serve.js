// A tiny local web server for trying the app on this computer: `node tools/serve.js`, then open http://localhost:8080
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';

const ROOT = resolve('.');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.webm': 'audio/webm', '.mp4': 'audio/mp4', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml', '.png': 'image/png' };

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = resolve(join(ROOT, normalize(path.endsWith('/') ? path + 'index.html' : path)));
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; } // never serve files outside the project
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(8080, '127.0.0.1', () => console.log('Rihla is running at http://localhost:8080  (Ctrl+C to stop)'));
