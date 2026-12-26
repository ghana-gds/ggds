// Copies the agent-readable documentation into @ggds/skills: llms.txt, the reference JSON, the website settings
// schema and the Markdown copy of every component and pattern. The site build (docs/agents.mjs) writes them; this
// runs after it, as `pnpm run build -- skills`. references/check.md is written by hand and kept.
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = fileURLToPath(new URL('../../', import.meta.url));
const site = join(root, 'site');
const refs = join(here, 'references');
const files = ['llms.txt', 'ggds-reference.json', 'ggds-site.schema.json'];
for (const f of files) {
  if (!existsSync(join(site, f))) throw new Error(`packages/skills: site/${f} is missing; run pnpm run build first (build:docs writes the agent-readable files)`);
}
const markdown = (dir) => readdirSync(join(site, dir)).filter((f) => f.endsWith('.md')).sort();
const components = markdown('components');
const patterns = markdown('patterns');
if (!components.length || !patterns.length) throw new Error('packages/skills: site/components or site/patterns has no Markdown; run pnpm run build first');

// Replace only the generated files; references/check.md stays.
for (const f of [...files, 'components', 'patterns']) rmSync(join(refs, f), { recursive: true, force: true });
mkdirSync(refs, { recursive: true });
for (const f of files) copyFileSync(join(site, f), join(refs, f));
for (const [dir, list] of [['components', components], ['patterns', patterns]]) {
  mkdirSync(join(refs, dir), { recursive: true });
  for (const f of list) copyFileSync(join(site, dir, f), join(refs, dir, f));
}
console.log(`skills: ${components.length} components, ${patterns.length} patterns, llms.txt, reference and schema → ${relative(root, refs)}`);
