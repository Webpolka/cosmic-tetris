#!/usr/bin/env node
import { createServer } from 'node:http';
import { readdirSync, stat, createReadStream, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT || 5180);
const SUBPATH = process.env.SUBPATH || '/cosmic-tetris';
const ROOT = resolve(process.env.DOCS_ROOT || join(process.cwd(), 'docs'));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ogg': 'audio/ogg',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function serve(req, res) {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  let path = decodeURIComponent(url.pathname);
  if (path.endsWith('/')) path += 'index.html';

  const docPath = resolve(ROOT, path);

  if (!docPath.startsWith(ROOT + '/') && docPath !== ROOT) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  let finalPath = docPath;
  try {
    const st = stat(docPath);
    if (st.isDirectory()) {
      const indexPath = join(docPath, 'index.html');
      if (existsSync(indexPath)) finalPath = indexPath;
    }
  } catch {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  if (!existsSync(finalPath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  const ext = '.' + finalPath.split('.').pop().split('?')[0].split('#')[0].toLowerCase();
  const stream = createReadStream(finalPath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  stream.pipe(res);
}

const server = createServer(serve);
server.listen(PORT, () => {
  console.log(`Subpath server: http://localhost:${PORT}${SUBPATH}/  (root: ${ROOT})`);
  const files = [];
  try {
    for (const d of readdirSync(ROOT, { withFileTypes: true })) {
      const name = d.name;
      if (d.isDirectory()) {
        try {
          for (const sub of readdirSync(join(ROOT, name))) files.push(`${name}/${sub}`);
        } catch {}
      } else files.push(name);
    }
  } catch {}
  console.log('Top-level docs files:', files.slice(0, 40).join(', ').slice(0, 200));
  if (files.length > 40) console.log('...and', files.length - 40, 'more');
});

process.on('SIGINT', () => { server.close(() => process.exit(0)); });
process.on('SIGTERM', () => { server.close(() => process.exit(0)); });
