// Local server that mimics Vercel: static files, /api/* and the /m/:id rewrite.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { generate, share } from '../server/handler.ts';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const request = new Request(url, { method: req.method, headers: req.headers, body: req.method === 'GET' ? undefined : Buffer.concat(chunks) });
    const handler = { '/api/generate': generate, '/api/share': share }[url.pathname];
    const out = handler ? await handler(request, process.env) : new Response('Not found', { status: 404 });
    res.writeHead(out.status, Object.fromEntries(out.headers)); return res.end(await out.text());
  }
  let file = normalize(url.pathname).replace(/^\/+/, '');
  if (!file || file.startsWith('m/')) file = 'index.html';
  try { const data = await readFile(join('dist', file)); res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }); res.end(data); }
  catch { res.writeHead(404); res.end('Not found'); }
}).listen(process.env.PORT || 3000, () => console.log(`http://localhost:${process.env.PORT || 3000}`));
