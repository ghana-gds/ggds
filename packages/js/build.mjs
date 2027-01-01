// Builds @ggds/js after tsc: dist/auto.js becomes one minified file holding every module it uses, so a page that
// loads <script type="module" src="auto.js"> makes one request instead of one per module. The other files in dist/
// stay as tsc wrote them, for sites that import what they need through their own bundler.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here = dirname(fileURLToPath(import.meta.url));
const { version } = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8'));
await build({
  entryPoints: [join(here, 'src', 'auto.ts')],
  outfile: join(here, 'dist', 'auto.js'),
  bundle: true,
  minify: true,
  format: 'esm',
  // The same as tsc's target (tsconfig.json), so the bundle changes no syntax: it works where the modules do.
  target: ['es2022'],
  legalComments: 'none',
  banner: { js: `/*! GGDS ${version} | Apache-2.0 | https://github.com/ghana-gds/ggds */` },
  logLevel: 'warning',
});
