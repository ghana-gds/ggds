# GGDS Parts

The [Ghana Government Design System](https://ghana-gds.github.io/ggds/)'s banner, header, footer, tab bar,
breadcrumbs and "Page last reviewed" for a WordPress website that keeps its own theme or page builder, such as Bricks.
They come as blocks and as shortcodes, with your institution's details and menus in them.

Can the whole website move to GGDS? Then use [GGDS Switch](../ggds-switch/README.md) and the GGDS theme instead: every
page then gets GGDS's layout, accessibility and speed. With GGDS Parts, only the parts are GGDS's, and the rest of each
page is still yours to make accessible and fast.

Needs WordPress 6.5 or later, and PHP 8.1 or later (run live websites on PHP 8.3 or later).

## Set it up

1. Download `ggds-parts-<version>.zip` from the [releases page](https://github.com/ghana-gds/ggds/releases), then
   **Plugins > Add New Plugin > Upload Plugin**, and **Activate**.
2. **Settings > GGDS**: your short name, official address, colour, logo and contact details. Your institution's name is
   the site title.
3. **Appearance > Menus**: choose a menu for "GGDS: main sections", "GGDS: footer sections" and "GGDS: footer links".
4. Put the parts in your theme's or builder's header and footer templates.

| Part | Block | Shortcode | Where |
|---|---|---|---|
| Banner | GGDS banner | `[ggds_banner]` | First on the page, full width |
| Header | GGDS header | `[ggds_header]` | Under the banner, full width |
| Breadcrumbs | GGDS breadcrumbs | `[ggds_breadcrumbs]` | Above the page's title |
| Page last reviewed | GGDS page last reviewed | `[ggds_reviewed]` | At the end of a page or post |
| Footer | GGDS footer | `[ggds_footer]` | Last on the page, full width |
| Tab bar | GGDS tab bar | `[ggds_tab_bar]` | After the footer. Shows on phones only |
| An icon | | `[ggds_icon name="search"]` | Beside words that say the same. `size="lg"` for a larger one |

In a page builder, put the shortcode in its shortcode element. Put the banner, header and footer in full-width
sections, with no space around them.

## What it does on your website

- **It styles GGDS's parts and nothing else** (`ggds-embed.css`). Your builder's own rules for links, headings and text
  do not change them, unless they have an id, several classes or `!important`.
- **Text size.** Bricks makes 1rem 10px, which would make GGDS's text far too small. The plugin knows Bricks. For
  another website that does this, choose 10px in Settings > GGDS.
- **Parts added later**, by a filter, "load more" or a pop-up, start working by themselves.
- **Every page and post says when it was last saved**, in its head (`dcterms.modified`), for search engines and your own
  content checks.
- **It adds nothing inline**, so it works under a strict Content Security Policy if the rest of your website does.
- **With the GGDS theme, the parts show nothing**, because the theme shows them itself. You can then deactivate the
  plugin.

Your details are kept where the GGDS theme keeps its own. If you move to the GGDS theme later, they are there already;
if you used it before, the plugin has them from the start. They stay when you delete the plugin.

It has not been tested with every theme and builder. Check a page at 320 pixels wide, with the Tab key alone, and with
`npx @ggds/check https://your-website.gov.gh`.

## Develop

The plugin has no copy of its own of what a part looks like: `shared/` is the GGDS theme's `inc/parts.php` and
`inc/settings.php`, and `assets/` its styles, themes, script and icons, all copied by `pnpm run build:wordpress`. Change
them in the theme. `inc/store.php` is what differs: where the details, menus and files are.

`node scripts/test-wordpress.mjs --parts` tests it in a real WordPress: in a stand-in for a page builder that is a
theme, in WordPress's own block theme, and moved to the GGDS theme.

## Licence

Apache-2.0. The flag, the coat of arms and institutions' logos are not covered: see `LICENSE.md`.
