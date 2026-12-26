// Where the documentation's pages live and how their links are written. Every documentation page is a folder
// index (components/button/index.html at /components/button/), except the home page (index.html at /). The
// example components, the starter preview and the full example sites keep their .html files: they are websites
// shown or downloaded as they are, not pages of the documentation.
import { posix } from 'node:path';

const KEPT = /^(?:examples|starter|previews)(?:\/|\.html$)|^404\.html$/;

/** Whether an old site-relative .html address is a documentation page that moves to a folder. */
export function isDocsPage(url) {
  if (!url.endsWith('.html') || KEPT.test(url)) return false;
  if (url.startsWith('agencies/') && url !== 'agencies/index.html') return false;
  return true;
}

/** The file a documentation page is written to, relative to site/: old URL -> folder index. */
export function docOutput(url) {
  if (!isDocsPage(url) || url === 'index.html' || url.endsWith('/index.html')) return url;
  return `${url.slice(0, -'.html'.length)}/index.html`;
}

/** The public directory of a documentation page, relative to site/, with a trailing slash (root: ''). */
export function publicDirOfPage(url) {
  const out = docOutput(url);
  if (out === 'index.html') return '';
  return `${posix.dirname(out)}/`;
}

/** The public URL of a built HTML file: index pages use their folder, other pages keep their path. */
export function publicUrlOfFile(file) {
  if (file === 'index.html') return './';
  if (file.endsWith('/index.html')) return file.slice(0, -'index.html'.length);
  return file;
}

/** The old .html path that a documentation page redirects from, or null when it needs no stub. */
export function redirectOutput(oldUrl) {
  if (!isDocsPage(oldUrl) || oldUrl === 'index.html' || oldUrl.endsWith('/index.html')) return null;
  return oldUrl;
}

/** Whether built HTML is a redirect stub from an old .html address. */
export const isRedirectStub = (html) => /<meta http-equiv="refresh" content="0; url=/.test(html);

/** A small page at an old documentation address that sends people to its clean folder address. */
export function redirectStub(oldUrl) {
  const target = `${posix.basename(oldUrl, '.html')}/`;
  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Page moved | GGDS</title>
  <meta name="robots" content="noindex">
  <meta http-equiv="refresh" content="0; url=${target}">
</head>
<body>
<main>
<h1>This page has moved</h1>
<p><a href="${target}">Continue to the new page</a></p>
</main>
</body>
</html>
`;
}

/** The old .html address of a built HTML file, for stable ordering. */
export function oldUrlOfOutput(file) {
  if (file === 'index.html' || /^(?:components|patterns|showcase|agencies)\/index\.html$/.test(file)) return file;
  if (file.endsWith('/index.html')) return `${file.slice(0, -'/index.html'.length)}.html`;
  return file;
}

/** The directory a built page is served from, relative to site/ (root: ''). */
export const dirOfFile = (file) => {
  const dir = posix.dirname(file);
  return dir === '.' ? '' : `${dir}/`;
};

/** The link from one built page to a target path or directory (site-relative). */
function relativeUrl(fromDir, target, isDir) {
  const from = fromDir.replace(/\/$/, '') || '.';
  const to = (isDir ? target.replace(/\/$/, '') : target) || '.';
  let rel = posix.relative(from, to);
  if (rel === '') rel = '.';
  if (isDir && !rel.endsWith('/')) rel += '/';
  return rel;
}

/** Rewrite one relative URL in a page whose old address was oldUrl. */
function rewriteValue(oldUrl, newDir, value) {
  // Outside links, root links and fragments stay as they are.
  if (!value || /^(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(value)) return value;
  const m = value.match(/^([^?#]*)([\s\S]*)$/);
  const path = m[1], suffix = m[2];
  if (!path) return value;
  const oldDir = posix.dirname(oldUrl);
  const base = oldDir === '.' ? '' : oldDir;
  const trailing = path.endsWith('/');
  const joined = base ? `${base}/${path}` : path;
  let resolved = posix.normalize(joined);
  if (resolved === '.' || resolved === './') resolved = '';
  if (resolved.startsWith('./')) resolved = resolved.slice(2);
  if (trailing && resolved && !resolved.endsWith('/')) resolved += '/';

  const isDir = resolved === '' || resolved.endsWith('/');
  let target, targetIsDir;
  if (isDir) {
    target = resolved;
    targetIsDir = true;
  } else if (isDocsPage(resolved)) {
    target = publicDirOfPage(resolved);
    targetIsDir = true;
  } else {
    target = resolved;
    targetIsDir = false;
  }
  const rel = relativeUrl(newDir, target, targetIsDir);
  const next = `${rel}${suffix}`;
  return next === value ? value : next;
}

/** Rewrites the relative href, src and action links of a page built at its old URL to its new folder address. */
export function rewriteDocLinks(html, oldUrl) {
  const newDir = dirOfFile(docOutput(oldUrl));
  let skip = 0;
  return html.replace(/<[^>]+>|[^<]+/g, (token) => {
    if (token[0] !== '<' || token.startsWith('<!--')) return token;
    if (/^<(?:pre|code)\b/i.test(token)) { skip++; return token; }
    if (/^<\/(?:pre|code)\s*>/i.test(token)) { skip = Math.max(0, skip - 1); return token; }
    if (skip) return token;
    return token.replace(/(\s)(href|src|action|srcset|data-previews|data-files)="([^"]*)"/g, (whole, space, attr, value) => {
      if (attr === 'srcset') {
        const next = value.split(',').map((part) => {
          const m = part.trim().match(/^(\S+)([\s\S]*)$/);
          return m ? `${rewriteValue(oldUrl, newDir, m[1])}${m[2]}` : part;
        }).join(', ');
        return next === value ? whole : `${space}${attr}="${next}"`;
      }
      const next = rewriteValue(oldUrl, newDir, value);
      return next === value ? whole : `${space}${attr}="${next}"`;
    });
  });
}
