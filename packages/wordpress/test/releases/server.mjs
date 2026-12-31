// A stand-in for GitHub's releases, for the update tests (update-tests.mjs): /latest is GitHub's
// "latest release" answer, /download/<name> a file of that release. Both are read from /data at each request, so the
// tests change the release between checks. Not for production.
import { createReadStream, existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { basename, join } from 'node:path';

createServer((req, res) => {
  const path = new URL(req.url, 'http://releases').pathname;
  if (path === '/latest') {
    res.writeHead(200, { 'content-type': 'application/json' }).end(readFileSync('/data/latest.json'));
    return;
  }
  const file = join('/data', basename(path));
  if (path.startsWith('/download/') && existsSync(file)) {
    res.writeHead(200, { 'content-type': 'application/octet-stream' });
    createReadStream(file).pipe(res);
    return;
  }
  res.writeHead(404).end();
}).listen(8080);
