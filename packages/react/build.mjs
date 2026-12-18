// Builds @ggds/react: the components (src/ → dist/, with TypeScript), then the live example for the documentation
// (demo/ → demo-dist/, with Vite), which docs/build.mjs copies to site/examples/react/.
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const here = dirname(fileURLToPath(import.meta.url));
rmSync(join(here, 'dist'), { recursive: true, force: true });
// Run TypeScript's own entry point with this Node: node_modules/.bin/tsc is a shell script, which Windows cannot spawn.
// Node finds it the way it finds any import, so it does not matter which node_modules holds it.
const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');
execFileSync(process.execPath, [tsc, '-p', here], { stdio: 'inherit' });

await build({
  root: join(here, 'demo'),
  base: './',
  logLevel: 'error', // quiet: the bundle ignores "use client", which only matters to Next.js
  build: { outDir: join(here, 'demo-dist'), emptyOutDir: true, modulePreload: { polyfill: false } },
});
console.log(`react: components → ${join(here, 'dist')}, live example → ${join(here, 'demo-dist')}`);
