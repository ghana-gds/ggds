// Serves the built documentation site (site/) under the strict Content Security Policy GGDS promises to work
// with: no inline scripts, no inline styles, no style attributes. The browser tests run against this server, so
// a component that needs 'unsafe-inline' fails them. No dependencies.
//
//   pnpm run serve            http://localhost:4173
//   PORT=8080 pnpm run serve
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../site', import.meta.url)));
const port = Number(process.env.PORT ?? 4173);

export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "frame-src 'self'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  "base-uri 'none'",
  "object-src 'none'",
].join('; ');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

if (!existsSync(root)) {
  console.error(`serve: ${root} does not exist; run pnpm run build first`);
  process.exit(1);
}

createServer((req, res) => {
  const headers = {
    'Content-Security-Policy': CSP,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': 'no-store',
  };
  let url, path;
  try {
    url = new URL(req.url ?? '/', 'http://localhost');
    path = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400, headers).end('Bad request');
    return;
  }
  // /ggds/… is served from site/ as well, as GitHub Pages serves https://ghana-gds.github.io/ggds/, so 404.html (whose
  // links start at /ggds/) works locally; a missing /ggds/… address gets 404.html, as on GitHub Pages. Every other
  // path is served as before.
  const pages = path === '/ggds' || path.startsWith('/ggds/');
  if (pages) path = path.slice('/ggds'.length) || '/';
  let file = normalize(join(root, path));
  if (file !== root && !file.startsWith(root + sep)) {
    res.writeHead(403, headers).end('Forbidden');
    return;
  }
  if (existsSync(file) && statSync(file).isDirectory()) {
    // A folder's index page needs its trailing slash, as GitHub Pages redirects to: relative links in the page
    // otherwise resolve from its parent folder.
    if (!url.pathname.endsWith('/')) {
      res.writeHead(308, { ...headers, Location: `${url.pathname}/${url.search}` }).end();
      return;
    }
    file = join(file, 'index.html');
  }
  if (!existsSync(file) && pages && existsSync(join(root, '404.html'))) {
    res.writeHead(404, { ...headers, 'Content-Type': TYPES['.html'] });
    if (req.method === 'HEAD') res.end();
    else createReadStream(join(root, '404.html')).pipe(res);
    return;
  }
  if (!existsSync(file)) {
    res.writeHead(404, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
    return;
  }
  res.writeHead(200, { ...headers, 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).pipe(res);
}).listen(port, () => console.log(`serve: http://localhost:${port} (strict CSP) from ${root}`));
