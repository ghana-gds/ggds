// Builds the GGDS WordPress theme: copies the built GGDS styles, themes, script and icons into ggds/assets/, and
// sets the theme's version (style.css) to the GGDS version. Run after the CSS, theme and JavaScript builds
// (pnpm run build does). The theme for a website is the ggds/ folder; the release has it as a zip.
// Then GGDS Switch (ggds-switch/), the plugin that turns an existing website into a GGDS one, gets its own copy of
// the theme (ggds-switch/theme/ggds/), so one upload does everything, and the same version.
// And GGDS Parts (ggds-parts/), the plugin for a website that keeps its own theme or page builder, gets the theme's
// own code for the parts and the details they show (ggds-parts/shared/), and ggds-embed.css in place of ggds.css.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'lightningcss';
import { for10px, strengthen } from '../css/embed.mjs';
import { ICONS } from '../icons/dist/all.js';

const here = dirname(fileURLToPath(import.meta.url));
const theme = join(here, 'ggds');
const out = join(theme, 'assets');
const packages = join(here, '..');
const { version } = JSON.parse(readFileSync(join(packages, 'css', 'package.json'), 'utf8'));

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(packages, 'css', 'dist', 'ggds.min.css'), join(out, 'ggds.min.css'));
cpSync(join(packages, 'themes', 'dist'), join(out, 'themes'), { recursive: true });
cpSync(join(packages, 'js', 'dist'), join(out, 'js'), { recursive: true, filter: (f) => !f.endsWith('.d.ts') });
for (const f of ['wordpress.css', 'editor.css']) cpSync(join(here, 'src', f), join(out, f));
// Updates from GGDS's releases (src/updater.php): one file, the same in the theme, GGDS Switch and GGDS Parts.
for (const dir of ['ggds', 'ggds-switch', 'ggds-parts']) cpSync(join(here, 'src', 'updater.php'), join(here, dir, 'inc', 'updater.php'));
writeFileSync(join(out, 'icons.json'), `${JSON.stringify(ICONS)}\n`);

const style = join(theme, 'style.css');
writeFileSync(style, readFileSync(style, 'utf8').replace(/^Version: .*$/m, `Version: ${version}`));

const plugin = join(here, 'ggds-switch');
rmSync(join(plugin, 'theme'), { recursive: true, force: true });
cpSync(theme, join(plugin, 'theme', 'ggds'), { recursive: true, filter: (f) => !basename(f).startsWith('.') });
const main = join(plugin, 'ggds-switch.php');
writeFileSync(main, readFileSync(main, 'utf8').replace(/^( \* Version: +).*$/m, `$1${version}`));
// Tidy up content's phrases: the same list ggds-check uses, so the plugin and the check always agree.
cpSync(join(packages, 'check', 'placeholders.json'), join(plugin, 'placeholders.json'));

const parts = join(here, 'ggds-parts');
for (const dir of ['assets', 'shared']) {
  rmSync(join(parts, dir), { recursive: true, force: true });
  mkdirSync(join(parts, dir));
}
for (const f of ['themes', 'js', 'icons.json']) cpSync(join(out, f), join(parts, 'assets', f), { recursive: true });
for (const f of ['settings.php', 'parts.php']) cpSync(join(theme, 'inc', f), join(parts, 'shared', f));
// ggds-embed.css, then what WordPress adds: "Page last reviewed", as the theme styles it, and src/parts.css.
const [meta] = readFileSync(join(here, 'src', 'wordpress.css'), 'utf8').match(/\.ggds-page-meta \{[^}]*\}/);
const extra = strengthen(`${meta}\n${readFileSync(join(here, 'src', 'parts.css'), 'utf8')}`);
for (const [f, css] of [['ggds-embed', extra], ['ggds-embed-10px', for10px(extra)]]) {
  const min = transform({ filename: 'parts.css', code: Buffer.from(css), minify: true }).code;
  writeFileSync(join(parts, 'assets', `${f}.min.css`), `${readFileSync(join(packages, 'css', 'dist', `${f}.min.css`), 'utf8')}${min}`);
}
const partsMain = join(parts, 'ggds-parts.php');
writeFileSync(partsMain, readFileSync(partsMain, 'utf8').replace(/^( \* Version: +).*$/m, `$1${version}`));
console.log(`wordpress: theme, GGDS Switch and GGDS Parts ${version} → ${theme}, ${plugin}, ${parts}`);
