// The files a stylesheet links to. ggds.css shows the coat of arms from marks/ beside it, so a copy of the stylesheet
// without that folder shows no arms, and nothing says so. Checked everywhere GGDS is built into or downloaded from.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** What the stylesheets in a folder link to: { links: how many, missing: ['ggds.min.css: marks/arms.svg', …] }. */
export function cssLinks(dir) {
  const missing = [];
  let links = 0;
  for (const file of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.css'))) {
    const css = readFileSync(join(dir, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, url] of css.matchAll(/url\(\s*["']?([^"')\s]+)/g)) {
      if (/^(data:|https?:|#|%23)/.test(url)) continue;
      links++;
      if (!existsSync(join(dir, dirname(file), url.split(/[?#]/)[0]))) missing.push(`${file}: ${url}`);
    }
  }
  return { links, missing };
}
