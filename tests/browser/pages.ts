// Every page of the built site, relative to site/: documentation pages use their clean folder address, and
// redirect stubs from old .html addresses are left out. Examples, starter, previews and example sites keep .html.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isRedirectStub } from '../../docs/urls.mjs';

const site = fileURLToPath(new URL('../../site/', import.meta.url));
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));

// Every example site uses the same inner-page templates, so the inner pages of one agency (NCA) and the ministry
// (MoCDTI) stand for all twelve; the unit tests check every page's links and markup.
const SAMPLE = /^\/agencies\/(nca|mocdti)\//;
const KEPT = /^\/(?:examples|starter|previews|django)\/|^\/agencies\/(?!index\.html$)|^\/agencies\/[a-z0-9-]+\.html$|^\/404\.html$|^\/index\.html$/;
export const PAGES = walk(site)
  .filter((f) => f.endsWith('.html') && !isRedirectStub(readFileSync(f, 'utf8')))
  .map((f) => {
    const path = `/${relative(site, f)}`;
    return !KEPT.test(path) && path.endsWith('/index.html') ? path.slice(0, -'index.html'.length) : path;
  })
  .filter((p) => !/^\/agencies\/[a-z0-9-]+\//.test(p) || SAMPLE.test(p))
  .sort();

// The example sites are built from docs/example-sites.json. Without it the build skips them, and so do these tests.
export const EXAMPLE_SITES = existsSync(join(site, 'agencies'));
export const NO_EXAMPLE_SITES = 'example sites not built: no docs/example-sites.json';

/** The built file behind a page address. */
export const fileOf = (path: string) => join(site, path.endsWith('/') ? `${path.slice(1)}index.html` : path.slice(1));
