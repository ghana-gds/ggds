# What's new

## Unreleased

### Prepare your first return

- **A free tool for the framework's first progress return, due by 31 March 2027**: [Prepare your first return](https://ghana-gds.github.io/ggds/first-return.html). It asks 35 questions in plain words, from Volume III (version 1.0), and makes the Implementation Status Reporting Form (G4.5) in Word, and the improvement plan, trackers and registers in Excel, for your institution to review and sign. Add the report from `npx @ggds/check --evidence` and it answers the questions a computer can test. Nothing you type is sent anywhere, and it is a self-assessment, not a certificate. Nothing to do on a website.

### GGDS with page builders

Asked for, tested on a real website and measured by [blissguy](https://github.com/blissguy) ([#8](https://github.com/ghana-gds/ggds/issues/8)). Nothing to do on a website built with GGDS.

- **GGDS parts on a website made with a page builder or another theme**: a new stylesheet, `ggds-embed.css`, styles GGDS parts and nothing else on the page, and a builder's own rules for links, headings and text do not change them. `ggds-embed-10px.css` is the same for a website whose base text size is 10px, as Bricks sets it, where GGDS text was 10.6px in place of 17px. Each is about 14 KB with gzip. A test compares every example with `ggds.css`. New page: [GGDS with page builders](https://ghana-gds.github.io/ggds/page-builders.html).
- **Content added after the page loads** works once the page sends a `ggds:init` event from it, such as after a filter or "load more". Before, a site using `auto.js` had no way to say so.
- **GGDS Parts, a new WordPress plugin for any theme**: the banner, header, footer, tab bar, breadcrumbs and "Page last reviewed" as blocks and as shortcodes (`[ggds_header]`), with your details in Settings > GGDS, on a website that keeps its own theme or page builder. It is the GGDS theme's own code, so the two always match, and it keeps your details where the theme does, so moving to the theme later loses nothing. Tested with a stand-in for Bricks and with WordPress's block theme, not yet in Bricks itself. Download `ggds-parts-<version>.zip`: added to the 0.7.0 release, as a new file beside the others. How to use it: [GGDS with page builders](https://ghana-gds.github.io/ggds/page-builders.html#wordpress).
- **GGDS Switch** takes GGDS Parts' blocks and shortcodes out of the pages it cleans, and proposes the details you have already set for GGDS before its own guesses.
- The footer leaves room for the phone tab bar wherever the two are in the page, not only when they are side by side.

### Contrast themes

- In contrast themes, a double ring marks the current stage on a timeline, and Firefox shows the fill in meters that used to look empty. No changes to your HTML. <!-- components: timeline, meter -->

### Windows

- For contributors: `pnpm test` passes on Windows, not only `pnpm run build` (the Django tests need Python 3.12 or later, for Django 6). Every checkout has Unix line endings (`.gitattributes`), and CI runs the unit tests on Windows as well as the build. Nothing to do on a website.

### Website starter

- The Ghana Card number question accepts spaces anywhere between the numbers, such as `GHA 000 000 000 0`, as the pattern's guidance says. To have this on a website you have already made, copy the new `data-pattern` for the Ghana Card number into `apply.html`, and check your server accepts the same numbers.

### Character count

- In `@ggds/js`, the character count now reflects the text your browser restores when you go back to a form. No changes to your HTML. <!-- components: character-count -->

### Documentation

- New page: [Roadmap to 1.0](https://ghana-gds.github.io/ggds/roadmap.html). What has to happen before GGDS becomes official guidance, version by version, who does each piece of work and where it stands.
- The credit under the map on the regions page wraps into two even lines, with "(ODbL)" kept together, instead of leaving "ODbL)." alone on the second line.
- On the regions page, pointing at a region on the map previews it in pale gold with a navy outline, while the chosen region keeps the navy fill and gold outline; keyboard focus gets a thicker gold outline.
- Choosing a region on the map on the regions page can be undone: choose it again, use Close, press Escape, or click outside. The facts, the highlight on the map and the open row in the list all clear together.

## Version 0.7.0 (draft, 31 December 2026)

The parts the redesigned government websites are built from. 0.7.0 is a minor version before 1.0, so it changes
some components: each change below says what to do. The drawings are a package of their own for the first time,
`@ggds/illustrations`.

### Faster pages

- `ggds.min.css` is smaller than in 0.6.2 (11.7 KB with gzip, from 12.1 KB) although it holds more, because parts only some pages use now come in their own files, loaded after `ggds.css`:
  - **`ggds-motion.css`**: the scroll effects (1.2 KB with gzip). **To do:** a page that uses `ggds-reveal`, `ggds-stagger`, `ggds-parallax`, `ggds-draw` or `ggds-scene` loads `ggds-motion.css` after `ggds.css`. Without it the page is still and complete, never broken. `ggds-css-subset` finds the effects from the page's classes as before. <!-- components: motion -->
  - **`ggds-app.css`**: the app frame (1.6 KB with gzip), below.
- **`auto.js` is one file**: every module bundled and minified, 3.6 KB with gzip, so a page makes one request for GGDS's script instead of one per module. Nothing to do: the address is the same. Sites that import `@ggds/js` through their own bundler still get each module on its own.

### The app frame, for phones (`ggds-app.css`)

- `<body class="ggds-app">` makes a site work like an app on a phone, the same on every government website: the **app bar** at the top in place of the header (the institution's name, or Back and the page's title, and the language), the tab bar at the bottom, and **sheets** that rise from the bottom for Call us, Language, More and a results page's filters. From 48rem the header shows as before. <!-- components: app-bar, sheet, tab-bar -->
- The app bar shows an institution's full name on up to two lines, so a long name is not cut off mid-word. <!-- components: app-bar -->
- The app bar's name link says where it goes to a screen reader ("… – home"), as the header's does. <!-- components: app-bar -->
- On a phone in the app frame, the app bar's Language button takes the place of the banner's languages, so they are not shown twice. <!-- components: app-bar, banner -->
- A page in the app frame with no footer leaves room at its end for the tab bar, so its last line is never behind the bar. <!-- components: app-bar, tab-bar -->
- A sheet is the browser's own `<dialog>`, opened by `@ggds/js` from a link to a page with the same content, so it works without JavaScript. It closes with its Close button, Escape or a tap above it, and focus goes back to what opened it. <!-- components: sheet -->
- The **install card** ("Add to your home screen") is run by `@ggds/js`: it shows only when the browser offers to install the site, Add asks the browser, and Not now is remembered on the device. <!-- components: install -->
- **Rows** for lists people tap on a phone (tasks, results, projects), which can start with a spot drawing; the **action bar**, which keeps a task page's one main action in reach above the tab bar; and the **install card**, "Add to your home screen". <!-- components: row, action-bar, install -->

### New

- **Steps as a list** (`ggds-steps--list`): the steps one under another, each number in a circle joined to the next by a line, with room for a longer answer under the title, for what to do on a task page, such as how to complain ("Complain to the company first, then to us"). Websites had each drawn their own. Nothing to do: the side-by-side steps are unchanged. <!-- components: steps -->
- **List filter** (`ggds-list-filter`): the filters above a list on one line, such as a year, an order or a type, each with its label above it, and the button that applies them. It solves the problem every site met when filtering a list: in a cluster the button lined up with the middle of the label and field together, not with the field, and it was 44px high beside 48px fields, so it sat out of line. Every field and the button are now 48px high with their bottoms in line. On a phone two fields share a row and the buttons take the whole width. A GET form, so it works without JavaScript and the filtered list has an address people can share. React `ListFilter`, Astro `ListFilter.astro`, Django `{% ggds_list_filter %}`. <!-- components: list-filter -->
- **Story** (`ggds-stories`, `ggds-story`): one item in a long list of news, notices or publications, with its tag and date, its title, two lines of summary and its picture beside the words (6rem on a phone, 11rem from 48rem). A story without a picture takes the whole width, with no empty box. It solves the problem of news lists that showed only a tag, a date and a title, so people had to open each story to learn what it said. Cards still suit the three latest stories on a home page, and rows suit task lists. React `Stories` and `Story`, Astro `Story.astro`, Django `{% ggds_stories %}`. Astro `Story.astro` also takes more tags after the kind, such as a "New" tag, in its `tags` slot (React and Django to follow). <!-- components: story -->
- A light page heading for an organisation's own page, such as its About page or one agency of a ministry: `ggds-page-heading--subtle`, on the page's sunken ground with ordinary text and a larger title. `ggds-page-heading__inner` puts a spot drawing (`ggds-page-heading__art`) beside the words from tablets. A button in a page heading now keeps its own colours (before, it took the heading's text colour). <!-- components: page-heading, illustration -->
- **Search suggestions** (`ggds-search-suggestions`): the list of suggestions and recent searches under a search box. The option the keyboard is on is marked as the side navigation marks the current page, so selected looks the same everywhere. The site's script places the list and runs the keyboard. <!-- components: search -->
- Breadcrumbs have room above them, below the header (`padding-block-start`), as the redesign draws every page; inside a page heading they use its own space. **To do:** remove any space a site added above its breadcrumbs. <!-- components: breadcrumbs -->
- A summary list puts each label beside its answer when the list itself is 30rem wide or more, not when the screen is 48rem: in a narrow column, such as an aside or a card, each label stays above its answer instead of being squeezed. Nothing to do. <!-- components: summary-list -->
- A card can start with a spot drawing that shows what its page does: `ggds-card__art` on the drawing, as the card's first child or in an institution card's head. The words stay beside it. <!-- components: card, illustration -->
- A footer column's heading can be plain text: give it no `href` (Astro, React and Django), for a column such as "Help" that has no page of its own. Nothing to do: a heading with `href` is a link as before. <!-- components: footer -->
- The header's Search link can be marked as the page people are on (`aria-current="page"`, Astro and React `search.current`, Django `search_current`), as the section links are, so the search page shows where people are. Nothing to do: without it Search looks as before. <!-- components: header -->
- Every new part has its React, Astro and Django version, each tested to give exactly the markup of its example.
- **Search** (`ggds-search`): one box and its button as one control, for a results page, the Search tab and the hero. **Chips** (`ggds-chips`, `ggds-chip`): a few task links under a search, one row people swipe on phones. <!-- components: search, chips -->
- Buttons: `ggds-button--large` for a page's one main action, and `ggds-button--inverse` on a coloured band. <!-- components: button -->
- Tags stay as wide as their words inside a flex column or a grid, where they used to stretch across. <!-- components: tag -->
- Tags: `ggds-tag--strong` for the one state in a list that must stand out, and `ggds-tag--institution`. <!-- components: tag -->
- Notices: `ggds-notice--plain` for information that is not a warning, `ggds-notice__label`, and a whole notice can be a link. <!-- components: notice -->
- The language switcher with one language a row (`ggds-language-switcher--rows`), for the Language sheet. <!-- components: language-switcher -->
- The banner can list the site's languages beside "How to tell", as its example does: Astro and React `languages` and `current`, Django `languages=` and `current=`, the same page's address in each language. Without them the banner is as before. The language switcher takes a class for its place (Astro `class`, React `className`). <!-- components: banner, language-switcher -->
- Layout: `ggds-column`, `ggds-cluster--nowrap` and `ggds-grid--fit`. <!-- components: layout -->
- A chip with `aria-current="page"` is filled, so chips that filter a page show which list is shown. <!-- components: chips -->
- New `ggds-with-aside--start`: the side column on the left from desktops, for a section's menu or filters. <!-- components: layout -->
- Space classes have the same steps above and below as gaps: new `ggds-mt-1` and `ggds-mt-3`, and `ggds-mb-1` to `ggds-mb-8` beside `ggds-mb-0`. <!-- components: layout -->
- Logos wider than tall, such as a wordmark, keep their shape: `ggds-header__logo--wide`, `ggds-footer__logo--wide` and `ggds-app-bar__logo--wide`, at the usual height and up to three times as wide, not cut into a circle. Django takes `logo_wide=True` (and `GGDS_SITE["logo_wide"]`); WordPress picks it from the logo's own size. <!-- components: header, footer, app-bar -->
- **More drawings** in `@ggds/illustrations`: 12 more spots (a policy, phone networks, online safety, personal data, the weather, post, couriers, website names, rural signal, digital skills, government IT, co-working) and the first three **scenes** (`ggds-illustration--scene`, 360 by 240): people at a trotro stop checking a service, a woman writing to a public office, and one policy reaching a phone mast, a post box and a laptop, for a ministry's homepage. A scene's fills are tokens (`--ggds-color-illustration-tint`, `-hair`, `-skin-2`, `-skin-3`) and its ground is the page's colour, so it sits on any ground, the hero's included, in light and dark mode. Signed off by the GGDS owner on 29 December 2026. Nothing to do. <!-- components: illustration, hero -->
- **The header has no flag-colour rule along its top** any more: under the banner's gold line it made two clashing stripes, and it stayed at the top of the screen when the header stuck while scrolling. The banner's gold line is the national colour, once. Nothing to do. <!-- components: header -->
- **The drawings' credit is now "Illustrations by GGDS, CC BY 4.0"**: they were drawn for GGDS by its owner, and no longer name an outside illustrator. **To do:** a site that credits the drawings changes its credit line to these words. <!-- components: illustration -->
- **Drawings** (`@ggds/illustrations`, new package): the 10 signed-off drawings for moments in a service and 14 region drawings, as tree-shakeable JavaScript, JSON and SVG files, with alt text in English (French once a speaker has checked it), and the **Illustration** component (`ggds-illustration`) that sizes them. Their gold is a token, `--ggds-color-illustration-accent`, that steps down in dark mode; they become plain line drawings in forced colours, and `ggds-draw` draws them on with `ggds-motion.css`. CC BY 4.0: credit "Illustrations by GGDS, CC BY 4.0". The download has them in `illustrations/`. <!-- components: illustration -->
- Tokens: `--ggds-color-surface-page` and `-page-sunken`, a warm page ground, and `--ggds-color-surface-inverse`, the banner's dark band, each with its dark-mode value and contrast checks.

### Changed: what to do

- **Rich text keeps its bullets and numbers**: `.ggds-prose` lists now set their own bullets (and numbers for `<ol>`), so a site's CSS reset or a list round the rich text no longer turns a CMS list into loose lines. Nothing to do. <!-- components: prose -->

- **"Follow us" is a line under the footer's sections**: the official social media accounts now span the sections' full width, their links side by side, instead of standing alone in a row of their own when the sections fill the rows above. Nothing to do. <!-- components: footer -->

- **Breadcrumbs end at the page above**: the trail no longer ends with the current page, because the heading just under it names the page, so people read (and screen readers say) the name twice, three times on a phone where the app bar shows it too. The HTML example, `@ggds/react`'s `Breadcrumbs`, `{% ggds_breadcrumbs %}`, the WordPress theme and GGDS's own pages leave it out. **To do:** in your own HTML, remove the last `<li class="ggds-breadcrumbs__item" aria-current="page">`. With React, `current` is no longer shown; remove it. With Django, nothing: an item without a link is left out. <!-- components: breadcrumbs -->

- **A group of questions in a card**: put the card on a `<div>` around the `<fieldset>`, as the new card example "A group of questions in a card" does. On the `<fieldset>` itself, its `<legend>` sat across the card's top line; Safari keeps it there even when the fieldset is a `ggds-column`. A legend in a `ggds-column` fieldset now has the column's gap under it. **To do:** a site that put `ggds-card` on a `<fieldset>` moves it to a `<div>` around the fieldset. <!-- components: card, layout -->

- **A card shows its drawing or icon beside its words, small**: `ggds-card__art` is now 40px (was 72px), the size of a row's drawing, with a 12px gap, centred on the title and its line; and a `ggds-card--icon` card keeps its icon beside the title on every screen, in a 40px circle (it moved above the title from 48rem, in a 56px circle). So a task looks the same in a card on a computer and in a row on a phone. A new example, "Cards with drawings", shows the card a page of tasks is made of. **To do:** a card with a drawing puts its heading and sentence in one element after the drawing (`<div>`), so they stay together beside it; a site that sized `ggds-card__art` or `ggds-card__icon` itself removes those rules. <!-- components: card, illustration -->

- **Dark mode reads as well as light mode**: an institution's light shade, its name and rule in dark mode, is now lightened until it has the same contrast on the dark page as the institution colour has on white (at least 4.5:1, at most 7:1), not only to 4.5:1, so a name is as clear in dark mode as in light. The default's is now `#80afc7` (was `#4d8fb1`). And a round logo in the header, footer and app bar stays on white in dark mode, as logos are made for white, instead of turning dark and losing a dark seal's edge. Nothing to do: themes built with `institutionPalette` or `@ggds/themes` get the new shade when rebuilt. <!-- components: header, footer, app-bar -->

- **Form fields look like the search box and buttons**: text inputs, text areas, selects, the file button and a prefix or suffix have 8px corners (from 4px) and are 48px high (from 44px), with the search box's padding; the file button changes colour under the pointer as a secondary button does; the error summary has 8px corners. Nothing to do: the classes and markup are the same, so every form built with GGDS changes with it. **To do:** a site that drew its own boxes beside GGDS fields, or set their height, removes those rules so its fields match. <!-- components: field, error-summary, date-input, password-input -->

- **Ghana Card numbers do not always start with GHA**: a non-citizen Ghana Card starts with the holder's own country code (NIA: the PIN is a three-letter country code, 8 or 9 digits and a check character). The Ghana Card pattern's guidance, hint and error messages no longer say it starts with GHA, and its check accepts any three letters, then 8 or 9 digits and a check character; the starter site and the form to try on the home page check it so. **To do:** a site that rejects a Ghana Card number not starting with GHA changes its check to `^([A-Z]{3})(\d{8,9})([0-9A-Z])$` on the number with spaces and hyphens removed and capital letters, and its hint to "It is on the front of your card, such as GHA-000000000-0". <!-- patterns: ghana-card-number -->

- **Text keys**: `hero.search` and `hero.searchLabel` are now `search.button` and `search.label`, used by the Search component and the hero. **To do:** a site that passes its own words through `strings` renames the two keys. New keys: `appBar.back`, `appBar.language`, `sheet.close` and `install.*`, in English and French.

- **The banner names the institution as a sentence does**: a new `theShortName` (Astro, React) or `the_short_name` (Django) gives the short name with its article in the page's language, such as "the NCA" or "la NCA", so French reads "La NCA n’a pas encore confirmé son adresse officielle" rather than "NCA n’a pas…". Without it the banner uses "the" and the short name in English, as before, and the short name alone in other languages. The English of `banner.unofficial` and `banner.otherAddress` now reads "This copy is not the NCA’s official website" and "The NCA’s official website is …", and the three banner texts take `{theShortName}` or `{TheShortName}` in place of `{shortName}`. **To do:** a site in French passes `theShortName`; a site that passes its own words for these three keys through `strings` uses the new placeholders. <!-- components: banner -->

- **French**: a narrow no-break space before `?`, `!` and `;` and a no-break space before `:`, so none starts a line, and the session warning no longer assumes the reader is a man ("Votre session va bientôt se fermer", "Garder ma session ouverte"). The article of the register's link is now in its French label ("le registre des sites officiels du gouvernement"), so a site's own label brings its own ("dans la liste des agences du ministère", not "dans le la liste"). **To do:** a site in French that passes its own `register.label` starts it with its article. <!-- components: banner, timeout-warning -->
- **Hero**: its search and common tasks are now the Search and Chips components. **To do:** rename `ggds-hero__search` to `ggds-search ggds-search--inverse`, `ggds-hero__input` to `ggds-search__input`, `ggds-hero__button` to `ggds-search__button` (its `-icon` and `-label` to `ggds-search__icon` and `ggds-search__label`), `ggds-hero__tasks` to `ggds-chips ggds-chips--inverse`, `ggds-hero__tasks-label` to `ggds-chips__label ggds-chips__label--inverse`, `ggds-hero__task` to `ggds-chip` and `ggds-hero__task-tag` to `ggds-chip__tag`. The React, Astro, Django and WordPress heroes do this for you: each is now built from its own Search and Chips (WordPress gains `ggds_search()` and `ggds_chips()`, with translatable words; Astro's Search takes `formAttrs`, `inputAttrs` and `buttonAttrs`). <!-- components: hero, search, chips -->
- **Banner**: a dark band with a gold line, the same on every government website, and it can hold the site's languages (`ggds-banner__row`, `ggds-banner__languages`). Nothing to do. <!-- components: banner -->
- **Footer**: a gold line in place of the woven band; all its text is full white, and its links are underlined, as links everywhere else. It no longer has space above it: the page's `ggds-main` gives it. **To do:** nothing, unless a page ends without `ggds-main`. New: `ggds-footer__partners` and `ggds-footer__list--inline`. <!-- components: footer -->
- **Header**: stays on one row whenever its sections fit beside the name and Search, and shows the menu button only when they do not. <!-- components: header -->
- **Headings** take the colour of what they sit on (`color: inherit`): the text colour on a page, as before, and white on a coloured band without an extra class.
- **Buttons** have 8px corners. **Tab bar**: the current tab has a line on top. <!-- components: button, tab-bar -->
- **An icon card's title and its line stay together** in a row of cards of equal height: in a taller card, the space was shared between them, so the title sat at the top, its line in the middle and the icon lower still. Nothing to do. <!-- components: card -->

### Fixed: focus, large text and contrast themes

From Aikins Laryea's [#53](https://github.com/ghana-gds/ggds/pull/53), carried over to 0.7.0's header and tab bar. Nothing to do: each is CSS only.

- **The current page's link keeps the dark band of its focus ring**, in the header (its sections and Search) and tab links, and the tab bar's current tab. Its line is a shadow, as the band is, so the line had replaced the band and left a gold outline on white at 1.6:1 (WCAG 1.4.11). A browser test now focuses every part of every example and checks the band is there. <!-- components: header, tab-links, tab-bar -->
- **Without JavaScript the header scrolls away** with the page, so its list of sections never covers a small or zoomed screen (WCAG 2.4.11). Once `@ggds/js` makes the menu collapsible it is sticky, as before. <!-- components: header -->
- **Tab bar labels scroll sideways when they do not fit**, instead of being drawn over each other at 200% text (WCAG 1.4.4). Its focus ring is drawn inside the link, where the scrolling row cannot cut it off. <!-- components: tab-bar -->
- **Tab links: the row that scrolls sideways no longer cuts off the focus ring.** It has room for the ring, and every link stays where it was. As proposed in Emmanuel Kuebu's [#7](https://github.com/ghana-gds/ggds/pull/7). <!-- components: tab-links -->
- **A search box shows focus as one field**: the gold ring and its dark band go round the whole box, and the input no longer draws its own band on the box's edge and the Search button's, which made the button look larger and the input shifted. Nothing to do. <!-- components: search -->
- **The progress bar shows its value in Windows contrast themes.** Chromium filled it in the page's background colour, so it looked empty. <!-- components: progress -->

### Fixed: from contributors

From William M. Tsikata's [#21](https://github.com/ghana-gds/ggds/pull/21), [#22](https://github.com/ghana-gds/ggds/pull/22) and [#23](https://github.com/ghana-gds/ggds/pull/23), Konlan Mikpekoah's [#2](https://github.com/ghana-gds/ggds/pull/2), Emmanuel Kuebu's [#7](https://github.com/ghana-gds/ggds/pull/7) and Fuseini Iddrisu Tahiru's [#18](https://github.com/ghana-gds/ggds/pull/18).

- An error summary link whose field's id has a % in it, such as `href="#rate%"`, now moves to its field like any other, instead of stopping the script with "URI malformed". <!-- components: error-summary -->
- A stacked table with a cell that spans rows (`rowspan`) now names every other cell after its own column. Before, the cells in the rows below it took the name of the column to their left. <!-- components: table -->
- **The phase banner is a landmark** (`<section>`) named "Service status" ("État du service" in French), in HTML, React, Astro and Django, so it is not left outside every landmark. **To do:** a site that writes the phase banner's markup itself changes its `<div class="ggds-phase-banner">` to `<section class="ggds-phase-banner" aria-label="Service status">`. <!-- components: phase-banner -->
- **Preformatted text (`<pre>`) scrolls in its own box** instead of widening the page on a phone (WCAG 1.4.10). <!-- components: page -->
- **A link in a stacked table's row heading is a full-size target** on a phone (WCAG 2.5.8). <!-- components: table -->
- **On a phone, a focused element scrolls clear of the tab bar**, and in the app frame of the action bar above it too, as it already did of the sticky header, so moving down a page with the keyboard never hides what has focus (WCAG 2.4.11). Nothing to do. <!-- components: tab-bar, action-bar -->
- `npx @ggds/create -h` shows the help, as `--help` does. Before, it stopped with "give your settings with --from".
- `npx @ggds/create --update` reads the website's `ggds-site.json` before it changes anything. If it cannot read it, it says so in plain words and leaves `ggds/` as it was, instead of stopping half way with an error from Node.
- `npx @ggds/create --logo` with a file that is not there says so in plain words, instead of an error from Node.
- The `@ggds/create` README lists the `wordpress` stack.

### Fixed: GGDS Switch

Found and reproduced by [bmartey](https://github.com/bmartey). Nothing to do but install this version.

- **A switch that stops part-way can be carried on or undone** ([#41](https://github.com/ghana-gds/ggds/issues/41)). A large website is switched in steps, so a server's time limit is not reached. If it stops all the same, GGDS > Switch to GGDS says so, with Carry on and Undo the switch. This also puts back pages that 0.6.2 or earlier left half switched.
- **Embedded files, buttons, menus and charts no longer go without a word** ([#43](https://github.com/ghana-gds/ggds/issues/43)). An embedded PDF becomes a link to it, the button that opened a section becomes its heading, a menu inside a page becomes a list of links, and a chart is noted with what it said.
- **Block editor pages are cleaned as thoroughly as others** ([#44](https://github.com/ghana-gds/ggds/issues/44)): styles in single quotes, `<font>` and `<center>` go, and headings are in order across the whole page.
- **Two-step verification passes only when every administrator is known to use it** ([#45](https://github.com/ghana-gds/ggds/issues/45)), not because Wordfence or another security plugin is active. **To do:** open GGDS > Security again if you recorded a pass.
- **The titles of accordions, tabs and toggles are kept** ([#46](https://github.com/ghana-gds/ggds/issues/46)), as headings, when the page builder that made them is gone. Questions and answers lost their questions.
- **The PHP version to run is stated** ([#47](https://github.com/ghana-gds/ggds/issues/47)): 8.3 or later on live websites. 8.1 and 8.2 still work, but no longer get security fixes.
- **Tidy up content no longer suggests unpublishing a page that is only empty in the editor** ([#48](https://github.com/ghana-gds/ggds/issues/48)): a page template or a plugin may fill it in, so a person decides.
- **The source folder says it is not the release zip** ([#49](https://github.com/ghana-gds/ggds/issues/49)), on every admin screen, before anyone tries to switch with it.

### Documentation

- **The documentation no longer says `ggds-django` is for Wagtail** ([#50](https://github.com/ghana-gds/ggds/issues/50)). Its template tags and forms work on a Wagtail website's public pages, but it has no theme for Wagtail's editor and no StreamField blocks. The package's README has a Wagtail section that says what works and what does not.
- On a phone, opening a region on the regions page moves focus to its entry, and the entry has a "Back to the map" link that returns to the map you can see. Before, the link pointed into the desktop map, which phones do not show. Also when the entry is opened from the list without JavaScript, and on tablets up to 64rem. From CodeClif's [#28](https://github.com/ghana-gds/ggds/pull/28).
- A region chosen on the desktop map without JavaScript has its "Back to the map" link too, back to that region: it was inside the closed entry, so it could not be reached. It is now the entry's last line, under the facts beside the drawing.
- The package READMEs no longer give an old version number ("Draft, version 0.1"): each says it is a draft, and npm shows its version. `@ggds/js` lists `initStackedTable` and `initInstall` in its API and describes everything the script does; `@ggds/astro` describes all its components, the app frame included. The release steps in `docs/HANDOVER.md` include `illustrations`, `check` and `create`, whose versions the release workflow also checks, and the release now publishes `@ggds/illustrations` to npm.
- Code examples colour an HTML tag correctly when an attribute value has a `<` or `>` in it, such as `href="ggds/themes/<theme>.css"`.
- The patterns index and the starter's news page put their card headings straight under the page's heading (h2, not h3), the showcase's theme picker is a named landmark, and the code examples in the guidance are focusable, labelled code blocks. The accessibility tests also run axe's best-practice rules (landmarks, heading order, one main heading) on whole pages.

## Version 0.6.2 (draft, 26 December 2026)

A new design for the documentation website. Nothing that government websites receive has changed: `ggds.min.css`,
`@ggds/js`, the tokens, themes, templates, the WordPress theme and plugin, and `@ggds/create` are the same as in 0.6.1
apart from the version number. `scripts/compare-docs.mjs` checks this against 0.6.1, and the website builder's zip is
byte for byte the same as 0.6.1's for the same answers. There is nothing to do to update.

### Documentation

- Every page of the documentation website has a new, calmer design: paper, ink, thin lines and the Noto Sans subset that came in 0.6.1. The words on each page are unchanged. GGDS components on the pages keep the system font that government websites get, so they look as they do on your website.
- The homepage says what GGDS is and where to start in its first screen: Build with code, Make a website, Find a component, Follow a pattern. The woven story, the loom and the kente strips are gone.
- A map of Ghana's 16 regions, each drawn the same, opens each region by tap, click or keyboard: its capital, languages, festivals and a craft, tradition or place, gathered from official Government of Ghana sources and state media, with the sources listed. The facts are a draft, to be checked by people from each region, and say so. A plain list under the map gives the same without the map or JavaScript. Region boundaries: geoBoundaries (gbOpen), from © OpenStreetMap contributors (ODbL); simplified, and not an official map.
- Small drawings, at most one in a place: on "Page not found", the homepage's framework countdown, Make a website, Contribute, the Field component and the Addresses pattern, and a drawing for 14 of the regions. Savannah's and Upper West's drawings will come once their custodians agree. Illustrations by Gemini-DNA, CC BY 4.0.
- Contribute is in the menu. On a phone the menu opens without JavaScript, and closes with Escape, a tap outside it, or when focus leaves it.
- Search is on every page and shows a short list as you type. It matches Ghanaian letters to plain ones, so Eʋegbe is found when typed with a plain v, forgives a small misspelling, such as a missing letter, and loads its full text only when you use it. Without JavaScript the search page lists every page from A to Z.
- Component pages put the live example first, then the code with Copy, then Accessibility, split into what GGDS does and what you need to do. "Where it's used" shows the component in real pattern steps. Each example's frame is as tall as the example, on a phone too. The components index has a "Filter by name" box, and a short list on phones.
- Each pattern shows its pages as a strip of small pictures, "What people see".
- The website builder has six steps, with "Check your answers" before the download and "Remove your answers from this device" after it. It makes exactly the same website as before.
- New pages: Colour, Typography and "Page not found". What's new is split in two: this page has the latest versions, and "Earlier versions" has the rest, with every version listed on both.
- Fixes from an independent accessibility review: focus is never hidden under the phone menu, the builder's step links are named with their numbers, pressed switches show in Windows contrast themes, and no documentation page scrolls sideways at 320 px.

## Version 0.6.1 (draft, 25 December 2026)

A documentation release. Nothing that government websites receive has changed: `ggds.min.css`, `@ggds/js`, the
templates and `@ggds/create` are the same as in 0.6.0 apart from the version number, and a new script,
`scripts/compare-docs.mjs`, checks this against the previous release.

### Websites update themselves

- **WordPress**: the GGDS theme and GGDS Switch now update themselves from GGDS's releases on GitHub. Each download is checked against the release's `SHA256SUMS` and refused if it does not match. Patch releases install by themselves; minor and major releases appear in Dashboard > Updates for someone to install. Both now carry `Update URI: https://github.com/ghana-gds/ggds`, so a plugin or theme of the same name on WordPress.org can never be offered in their place. `define( 'GGDS_AUTO_UPDATE', false );` keeps updates offered but never automatic; `define( 'GGDS_UPDATES', false );` stops the checks. Websites on 0.6.0 need updating by hand once, to the first version with this.
- **`npx @ggds/create --check my-website`** says whether a newer GGDS is out for a website made with the builder or `@ggds/create`, and the `--update` command that moves it there. It exits with code 1 when there is one, for CI.
- **Release notifications**: each release sends a `ggds-release` event to the repositories in `consumers.json`, starting with the MoCDTI agency platform, so they can update, test and deploy straight away. It needs the "GGDS updates" GitHub App (see `.github/workflows/release.yml`); without it the release goes ahead and says it skipped.
- "Stay up to date" in Versions and support: how each kind of website gets new versions.

### Dark mode

- **Dark mode, for websites that choose it.** `data-ggds-mode="auto"` on `<html>` follows each person's device setting; `data-ggds-mode="dark"` is dark always; it also works on one element, for a dark section. Without the attribute nothing changes: every colour of every component example and starter page is the same as before. Every colour pair GGDS uses is checked in dark mode too, to the same minimums, and axe passes on every component example and starter page in dark mode. It adds about 0.4 KB to `ggds.min.css`, gzipped. <!-- components: button, card, cookie-banner, dialog, error-summary, feedback, field, header, key-figures, layout, meter, pagination, phase-banner, progress, side-navigation, steps, tab-links, table, tag, timeline -->
- New colour roles in `@ggds/tokens`, with the same values as before in light mode: `--ggds-color-accent` (with `-strong`, `-subtle` and `-muted`) for the government blue as text, lines and tints; `--ggds-color-action` (with `-hover` and `-text`) for filled controls; `--ggds-color-status-<name>-text` for status text; `--ggds-color-status-danger-hover`; and `--ggds-color-overlay` behind a dialog. Components now use these instead of the brand scale. Use them in your own CSS too, so it works in dark mode.
- `tokens.dark.json` (DTCG) and `tokens.dark.flat.json` hold the dark values, for Figma and other tools; `withMode()` in `lib.mjs` reads them.
- Every institution theme now has a light shade, `--ggds-color-institution-light`, that reads on a dark page at 4.5:1 or more. In dark mode it takes the institution colour's place where that is text or a line on the page; the hero and the footer keep the deep shade. `institutionPalette()` and `checkInstitutionColour()` return it as `light`, `institutionTokens()` as `color.institution.light`, and the theme builder checks it.

### Windows

- `pnpm run build` works on Windows. It no longer needs the `zip` command (the agency starter download is written by GGDS's own zip writer, now able to compress), runs TypeScript with Node instead of a shell script, and sets the search path Windows reads. CI now builds on Windows too.

### Documentation

- A new menu, one item for each reason people come: Get started, Make a website, Components, Patterns, Foundations and Standards. Standards is a new section page that leads with the Government Digital Presence Framework, then the Service Standard, social media, the maturity model, buying, conformance and testing with people. Make a website brings together the builder, WordPress, the showcase and building with code. Themes and icons are part of Foundations. Every page marks its section in the menu, and the footer follows the same sections.
- The homepage says what is new: a section on the Government Digital Presence Framework (the pages it asks for, the check's evidence, the registers and forms, and the WordPress security check), "Get ready for the framework" in "Start here", the framework pages in "Make a whole website" and the security check in the WordPress section, and the number of framework clauses mapped in "Proof, not promises".
- The homepage story reads well at every point of the scroll: a pinned scene sits in the middle of the screen and is held a little less long, so no screen is half empty; on a phone each drawing has its first layer as it arrives. The payment form in "Parts become services" is on a solid screen before its words appear, and the numbers in "Proof, not promises" arrive at full strength, in rows of four. As the page opens, the hero's threads arrive and run down to the loom (once, within about a second and a half; never with less motion).
- "Proof, not promises" counts the institutions whose websites are being built with GGDS (MoCDTI and its agencies), and the framework section counts the days until the first progress return (31 March 2027, Volume III H2.2 E).
- Example pages, the showcase, the starter preview and the agency example sites now load only what a government website would: GGDS itself, plus a small sheet of the docs rules they used before. They look exactly as they did; `compare-docs.mjs` checks every element on 383 such pages at desktop and phone widths.
- The docs stylesheet is split into a base and one part for each kind of page, so a component page loads 7.2 KB of docs CSS instead of 10.9 KB, and the homepage and changelog are back under the 30 KB page budget.
- The docs site's menus, contents and headings use a subset of Noto Sans (48 KB, with every Ghanaian letter, the tones and the cedi sign, under the SIL Open Font License), shown only once it has arrived. GGDS components on docs pages keep the system font that government websites get.
- New tests keep the docs and GGDS apart: no docs rule may select or change a GGDS component, no docs colour may copy a GGDS token, docs text meets 4.5:1 contrast, and every docs page stays within its weight budget. The build now stops with an error instead of writing a broken page.

## Version 0.6.0 (draft, 16 December 2026)

### The Government Digital Presence Governance Framework

The Office of the President's framework sets what every government website and official account must do: Volume I
(Website Governance Guidelines), Volume II (Social Media & Digital Presence Guidelines) and Volume III, the
Implementation Standards & Operational Manual. Institutions run a baseline from January 2027 and send their first
return by 31 March 2027. GGDS now gives them what the manual asks a website and its tools to give.

- New page: [Government Digital Presence Framework](https://ghana-gds.github.io/ggds/framework.html). Every clause with a website or tool angle, what GGDS gives you for it, and what your institution must still do itself. GGDS cannot make an institution compliant on its own: naming officers, training and reporting are its own work.
- `@ggds/check` maps every rule to its Volume III clause, and prints the clause on each failure. New checks: the HTTPS certificate is valid and not about to run out (B1.7); pages load within three seconds (B2.7); no more than 1% of links are broken (B3.11); downloadable PDFs have real text and a title (E2.5); videos have captions (E2.4); the website has the Volume I minimum content (B2.2); every page says when it was last reviewed, within six months (B3.8); homepage notices are under four weeks old (B3.5); the Right to Information disclosure log is under a quarter old (B3.6); search has filters (B2.5); the languages offered (B2.6); the official social media accounts linked (D1.4); a dated accessibility statement, within a year (E3.2, E3.4); and a public WordPress sign-in page or XML-RPC (B2.1, F2.1). `--evidence` writes the Website Review Submission Form (G4.1) and Website Compliance Checklist (G5.1) from the results, with a corrective-action table and the duties a check cannot see. Its README says how to run it every week.
- Every website the builder makes now has the pages Volume I asks for: leadership and structure, with an organisational chart; a Client Service Charter, with the time each service takes; Right to Information, with the officer, how to ask, what is published without asking, and the quarterly disclosure log; procurement; laws and regulations; and an archive, where expired news and documents go instead of being deleted. Every page says when it was last reviewed; search has filters; the footer can list verified social media accounts; an emergency notice and other languages are settings; the accessibility statement says how it was checked, the problems known and when it will be checked again; and the privacy page names the Data Protection Officer. The same in Next.js, Astro, Django and the WordPress import.
- Every download carries `governance/`: the Part G registers and trackers as spreadsheets (responsibility record, Official Website Register, Digital Platform & Social Media Register, Administrative Access Register, Content Ownership Register, incident register, corrective-action and accessibility trackers, milestones to 31 March 2027, readiness) and the forms (deployment approval, website review, backup restoration test, security testing, migration plan, incident escalation, access transfer, handover, implementation status report, reporting calendar), filled in as far as the settings allow. The server settings refuse it if it is uploaded by mistake. The hosting guide covers backups and restore tests, yearly security testing, administrator accounts and certificates.
- The footer has a "Follow us" section for verified official accounts (`social`, in HTML, React, Astro and Django: `.ggds-footer__social`), and `.ggds-page-meta` shows when a page was last reviewed. <!-- components: footer, layout -->
- The [maturity model](https://ghana-gds.github.io/ggds/maturity-model.html) now has the framework's five levels, Foundational to Optimised, with its indicators, instead of GGDS's own three.
- New page: [Social media and digital presence](https://ghana-gds.github.io/ggds/digital-presence.html), from account types and administrators to the crisis timeline and the personal-account disclaimer.
- New pattern: [Send people to a national platform](https://ghana-gds.github.io/ggds/patterns/going-to-a-national-platform.html), for handing people to Ghana.gov or another shared platform and back (C1.5, C2.1).
- Publish a document: what makes a document, a video and audio accessible (E2.5, E2.4).
- GGDS's own text in French, for a speaker to check before it is marked checked.
- GGDS Switch has a **Security** screen (GGDS > Security, and `wp ggds-switch security`): a check of a WordPress website against Volume III, each item with its clause and what to do. It covers XML-RPC, the file editor, an account called "admin", how many administrators there are and who has not signed in for 90 days, two-step verification for every administrator (B2.1, F2.4), updates, out-of-support WordPress and PHP, unused plugins and themes, debug display, finding usernames, and an activity log. "Fix what can be fixed safely" turns off XML-RPC, the file editor and finding usernames, with undo. It never deactivates or deletes anything. "Export software record" downloads the B2.1 record of every component and its version.
- GGDS for WordPress: every page says when it was last reviewed (`dcterms.modified` and "Page last reviewed"); search can be filtered by type, without JavaScript; and the Customiser lists official social media accounts in the footer's "Follow us".

### Fixed

- A long email address or web address in running text now wraps instead of making a 320px screen scroll sideways (`overflow-wrap: break-word` on `body`). Found on an agency's customer service page.
- The website builder previews a service's page as soon as you edit it, even one just added or renamed.

### Motion

- On a phone, a pinned scene (`ggds-scene--pinned`) is now a picture book: its drawing stays at the top of the screen, under the header, and builds itself step by step as the words scroll up beneath it. The drawing takes at most 38% of the screen, and the story follows the words, so it plays at reading speed. On a short screen or at high zoom nothing is pinned, as before. Set `--ggds-scene-background` on a scene with its own background, so the words pass cleanly under the drawing. <!-- components: motion -->

### Documentation

- GGDS is now tested in Firefox and in Safari's engine (WebKit, as on an iPhone) as well as Chrome, on every change: keyboard, forms, menus, dialogs, the website builder, scroll effects and the 320px layout. In browsers without scroll-driven animations (Firefox, in 2026) the tests check that scroll effects are still and finished, as GGDS promises.
- Every component example now has reference screenshots, at desktop and phone widths and in Windows contrast themes (forced colours), so a change to how a component looks cannot pass unnoticed. CONTRIBUTING.md says how to update them after an intended change.
- "Stable" now means used on government websites built with GGDS, and not expected to change, rather than on live websites: the 14 government websites built with GGDS (MoCDTI and its 11 agencies, and the CRIC and Constitution Hub websites) all use the six stable components, ahead of their launch. Nothing about the components changes.
- Institution themes and example sites follow the shared platform again: the MoCDTI, DPC, GIFEC and NITA websites are marked live, and the example sites have the Programmes section, complaint forms, procurement and careers.

## Version 0.5.0 (draft, 14 November 2026)

### Motion

- New: [scroll effects](https://ghana-gds.github.io/ggds/components/motion.html), played by the browser from the scroll position, with no script: `ggds-reveal` (rise, fade or grow into view), `ggds-stagger` (a list's items in turn), `ggds-parallax` (layers with depth), `ggds-draw` (SVG lines that draw themselves) and `ggds-scene` (a story that plays as people scroll, pinned on screen with its parts arriving in order). Still and finished for anyone who asks for less motion and in browsers without scroll-driven animations; a pinned scene is an ordinary section on a short screen or at high zoom, so nothing is cut off. Only position, transparency and SVG lines move, so the page never jumps. Under 2 KB with compression. <!-- components: motion -->
- New token: `breakpoint.tall` (36rem), the height from which a scroll scene is pinned.
- A test keeps scroll effects out of every form component and pattern: a service's steps stay still.
- Cards and list items (`ggds-stagger`) rise into place without fading, so their words are at full contrast even half way on screen.
- The Foundations page now says when movement may follow the scroll.

### Make your website

- The [website builder](https://ghana-gds.github.io/ggds/builder.html) is rebuilt so that anyone who runs a government website can make theirs, not only a developer. It is a guided form in five steps: who you are, what people come to do, your other pages, contact details and look, and how it goes online. It checks each step the GGDS way before the next, and keeps what people type on their own device, so they can stop and come back.
- Five kinds of institution, each with its own services, pages and example words: an agency or regulator, a ministry, a district assembly, a hospital or health service, and a school, college or university. Changing the kind changes the example words, never the ones someone has written. An institution GGDS already knows fills in its name, initials and colour.
- People write their own services, each with its own page (who it is for, what they need, how long it takes, what it costs, what to do), choose which ones are common tasks on the homepage, and which one has the online application. They also write their homepage question, about us, fees, news, documents and jobs. No code: plain boxes, a line for each item of a list.
- The preview shows any page of the website, at desktop or phone size, and follows what is being written.
- Before the download, the builder lists the words that are still the example's, so they are rewritten before the website goes live.
- How it goes online, with a guide written for that way:
  - a zip for an IT team or web host, now with `HANDOVER.md`, one page in their words;
  - step-by-step hosting for someone on their own, with cPanel or free hosting;
  - a WordPress import (`wordpress-import.xml`) for the GGDS theme, with the pages, the news as posts and the four menus, tested in a real WordPress;
  - a Next.js, Astro or Django project for a developer, as before.
- `ggds-site.json` keeps the words too (`kind`, `question`, `lede`, `services`, `fees`, `news`, `publications`, `jobs`, `about`, in [its schema](https://ghana-gds.github.io/ggds/ggds-site.schema.json)). Settings files from 0.4.0 still make the same website, with the agency's words.
- `npx @ggds/create` asks for the kind of institution, makes the WordPress import with `--stack wordpress`, and names the pages whose words are still the example's.
- Already have a WordPress website? The builder points to GGDS Switch, which keeps the pages you have.

### WordPress

- New: GGDS Switch (`ggds-switch-<version>.zip`), a plugin that turns an existing WordPress website into a GGDS one. Upload it in Plugins, open **GGDS > Switch to GGDS**, and it:
  - shows what it found: the theme, pages made with a page builder (Elementor, WPBakery, Divi, Beaver Builder, Avada, SiteOrigin, Oxygen, Brizy), pages with their own colours and styles, the logo, the homepage, widgets, comments, and plugins that may break a strict security policy;
  - fills in the institution's details from the website (the short name from the site title, the official address, the institution colour, and the email and phone from the contact page) and the menus from the old theme's places, for a person to check;
  - previews the website with GGDS, every page cleaned, before anyone else sees it;
  - switches: installs the GGDS theme it carries, brings the logo, menus and details over, and cleans every page and post into plain, accessible content. The builder's own rendering is used while it is installed, and a builder that is gone has its shortcodes unwrapped. Wrappers, inline styles, colours, fonts, scripts, sliders and forms are taken out. Headings are put in order under the page title. Lazy-loaded images get their real address. Block content keeps its blocks without their colours. The old homepage layout is kept as a draft;
  - then lists, in plain words, what to do next and each page to look at;
  - undoes the switch at any time: the old theme, and every page's content and page-builder settings exactly as they were.
- GGDS Switch has its own **GGDS** menu in the WordPress sidebar, with "Switch to GGDS" and "Tidy up content" under it (editors, who may tidy up but not change the theme, see Tidy up content). Activating the plugin opens the Switch screen, and the Plugins list links to both. The old addresses under Tools still work.
- The Switch screen fills in the institution's details from the [website builder](https://ghana-gds.github.io/ggds/builder.html)'s `ggds-site.json`, for a person to check: the short name, official address, institution theme, email, phone, address and what the institution does. From WP-CLI: `wp ggds-switch run --from=ggds-site.json`.
- The GGDS theme uses a menu named "Main sections", "Common tasks", "Footer sections" or "Footer links" for that place when none is chosen in Appearance > Menus, so a website imported from the builder needs no menu step.
- `wp ggds-switch scan`, `show <id>`, `run [--dry-run]` and `undo`: the same switch from WP-CLI, for many websites at once.
- New in GGDS Switch: **GGDS > Tidy up content**, for any WordPress website, switched or not. It finds what should never be on a live government website: sample text (lorem ipsum), WordPress's own example post, page, comment and tagline, a theme's demonstration pages ("Home Version 4", "Blog Grid"), page builders' example text, published pages with nothing on them or only headings, pages with no title, "coming soon", and sample text in sidebar widgets. For each it says why, quoting the words, and where the page is used: the homepage, a menu (and what is under it there), pages under it, and other pages that link to it.
  - What to do is chosen for people only where that is safe: WordPress's examples and demonstration pages go to the Bin; an institution's own page with sample text is unpublished, so it can be rewritten; the tagline is cleared. Anything a person should judge is left: "coming soon", pages with no title, drafts, the privacy page, and a page with others under it in a menu. The homepage and news page always stay.
  - One button makes the changes and says what it will do ("Unpublish 3 items, move 4 items to the Bin and clear the tagline"). The message afterwards has an undo button, and every change stays in "Recent changes", with who made it and its own undo. Nothing is deleted for good: WordPress's Bin does that, after 30 days.
  - Only statuses change, written straight to the database: a page's content, dates and author are never saved again. An unpublished page leaves the menus with it, and comes back to them on undo. A removed page's address answers 410 Gone, so search engines drop it.
  - The dashboard and the lists of pages and posts say when there is something to tidy up.
  - `wp ggds-switch tidy scan`, `apply [--dry-run]`, `undo` and `log`: the same from WP-CLI, for many websites at once.
- The WordPress tests now also switch a stand-in heavy website (a heavy theme, a page builder and another's leftovers) from the admin screen. They test every switched page with axe, at desktop and phone widths, under a strict security policy, then undo and check every page is back byte for byte.

### Check

- New: `content.placeholder`, on every page: sample text (lorem ipsum), WordPress's and page builders' example content, and themes' demonstration pages fail; "coming soon" and "under construction" are warnings for a person to check, because they can be real.
- New: `content.wp-sample`, on a live WordPress website: searches the whole website through WordPress's own search for the same phrases, so pages that nothing links to are found too, and reads each page found to confirm it. Not run, never passed, when the website is not WordPress or its search is off.
- The phrases are one list, `@ggds/check/placeholders.json`, shared with GGDS Switch's Tidy up content, so the check and the plugin always find the same things.

### Documentation

- New page: [GGDS for WordPress](https://ghana-gds.github.io/ggds/wordpress.html), in the main navigation. It leads with GGDS Switch (what happens to your pages, before and after, the undo, and Tidy up content first), then the theme for a new website, questions people ask, and the WP-CLI commands. The homepage has an "Already on WordPress?" section with the download.
- The homepage tells GGDS's story as people scroll: "Woven for everyone". Kente and fugu are woven in narrow strips and sewn into one cloth, and GGDS is made the same way. Threads fan into the hero and run straight on into a loom, where the cloth grows and flows down as people scroll. Then six scenes: the basics every website shares, the ready-made parts, whole services, each institution's colours (with the theme picker), the people GGDS is made for, and the proof, counted from the build. Written in plain words for everyone, not only developers. Built only from the new scroll effects, with transform and opacity alone: a steady 60 frames a second, even on a phone with its processor slowed four times. The weave is a simple original placeholder, to be replaced by a pattern drawn by Ghanaian weavers and designers. It replaces the homepage's earlier hero drawing.
- The woven thread runs through the whole documentation site, in small touches: the header stays in place as pages change and the new page settles in; a woven thread under the header fills as people read; a short woven strip under every page title, and a stitch under every section heading; cards arrive in turn and show a woven edge when pointed at; the footer's woven band unrolls; the current page in a menu is marked with a woven thread. Never on examples, showcase services or example sites, which stay still as services must. Nothing moves for people who ask for less motion.

### Fixes

- The ministry's name is "Ministry of Communication, Digital Technology and Innovations", not "Communications": in the MoCDTI theme (`@ggds/themes`), its example site and the themes documentation.

## Version 0.4.0 (draft, 14 November 2026)

### Make your website

- New: the [website builder](https://ghana-gds.github.io/ggds/builder.html). An institution gives its name, initials, address, contact details, colour (a ready-made theme or its own) and logo, chooses the parts it needs (applying online, fees, complaints, news, publications, jobs and tenders), and downloads a complete GGDS website as a zip, made in the browser. Nothing is sent anywhere. Every link works whichever parts are chosen, and the footer always keeps the Accessibility, Privacy and Disclaimer links.
- New: `npm init @ggds` (`@ggds/create`), the same builder on the command line, from the same code. `--from ggds-site.json` makes the same website again with a newer GGDS; `--update <folder>` replaces only a website's `ggds/` folder, so its own pages are kept.
- Every website the starter makes now comes with what it needs to go live: the security headers `@ggds/check` asks for, HTTPS, compression and caching for Apache and cPanel (`.htaccess`), Netlify and Cloudflare Pages (`_headers`) and nginx (`hosting/nginx.conf`), the SPF, DMARC and CAA records for its email domain (`hosting/dns-records.txt`), and a README that says how to put it online on each kind of hosting. A generated website passes `@ggds/check` with no failures.
- Its forms can send to the institution's own server (the builder's "Where your forms send their answers"): they then post there, with the answers from "Check your answers" in hidden fields, and the security policy allows that address. "Ready to go live" removes the line that stops search engines.
- `ggds-site.json` in every website holds its settings, described by [a JSON Schema](https://ghana-gds.github.io/ggds/ggds-site.schema.json).
- The homepage, Get started and the service owners' guide now lead to the builder. The example website, Example Agency, is unchanged and still in every release.
- New: the starter in your framework. `npx @ggds/create --stack next`, `--stack astro` or `--stack django` (and "What your website is made with" in the builder) makes the same website as a Next.js, Astro or Django project, with the same pages, settings and hosting files. The parts around every page come from that framework's new `Page` component, so a newer GGDS package updates them; the words of each page are GGDS markup, ready to edit. Every page of every framework is rendered in the tests and checked, element by element, against the plain HTML starter. Plain HTML stays the default and makes exactly the same files as before. <!-- components: page -->
  - Next.js: `@ggds/react`, exported as a static website (`npm run build` writes `out/`). Next.js puts small scripts in every page, so the build gives each page its own security policy in `_headers` and `.htaccess`, allowing that page's scripts by their hash: the policy stays strict, with no `'unsafe-inline'`, and `@ggds/check` passes. Checked with a real `next build` in Chromium: no blocked script, and the menu, search and form checks work.
  - Astro: `@ggds/astro`, built as a static website with no inline script or style.
  - Django: `ggds-django` and Django 6's own Content Security Policy, with the security settings `@ggds/check` asks for; the project passes `manage.py check --deploy`. Run it with `python manage.py runserver`.
  - `--update` on a framework project says how to move it to a newer GGDS (`npm update` or `pip install --upgrade ggds-django`) instead of looking for a `ggds/` folder.
- Fix: a website made with a logo showed it in the footer with the header's class and size. It now has the footer's own, `ggds-footer__logo` at 48 pixels, as the footer component does. Websites without a logo are unchanged. <!-- components: footer -->

### Themes

- New: a [theme builder](https://ghana-gds.github.io/ggds/themes.html#make-a-theme) on the Themes page. Type or pick an institution's colour, see it on a page with its contrast checks, and copy or download the stylesheet and the design tokens. A colour too light to read gets the nearest shade with the same hue that passes. The address keeps the theme, so it can be shared.
- New: a command line, `npx @ggds/themes '#rrggbb'`, to make a theme with no code (`check`, `list`, `--slug`, `--format css|tokens|json`, `--out`).
- New: every theme as W3C design tokens for Figma, Tokens Studio and Style Dictionary: `@ggds/themes/tokens/<slug>.tokens.json`, `themeTokens(slug)` and `institutionTokens(hex)`.
- New in `@ggds/tokens/institution.mjs`: `checkInstitutionColour()`, `suggestInstitutionColour()`, and `institutionCss(hex, { slug, name })` to scope your own theme to `data-ggds-theme`. The file now has no Node imports, so it runs in the browser. The contrast functions are also in the new `@ggds/tokens/color.mjs`. Existing themes are unchanged.
- The Themes page now says how to use a theme with plain HTML, npm builds, Django and WordPress, and in Figma.

### Online services: sign in, apply, pay

- New components for services that take people from start to payment, in HTML, React, Astro and Django, each checked element by element against its documentation example and with axe on phones and computers. All are alpha. <!-- components: task-list, password-input, code-input, dialog, timeout-warning, field -->
  - [Task list](https://ghana-gds.github.io/ggds/components/task-list.html): the sections of a long application with the status of each ("Completed", "In progress", "Not started", "Cannot start yet") and how many are done. The whole row is the target, and screen readers hear each section's status.
  - [Password input](https://ghana-gds.github.io/ggds/components/password-input.html): a Show button that says what it did, and hides the password again when the form is sent. Django draws every `PasswordInput` this way.
  - [Code input](https://ghana-gds.github.io/ggds/components/code-input.html): one box for a code sent by SMS or email, which phones fill in; text, so leading zeros stay. Django has `OneTimeCodeField`, which removes spaces and dashes.
  - [Dialog](https://ghana-gds.github.io/ggds/components/dialog.html): the browser's own `<dialog>`, to confirm an action such as deleting a draft. Its opener is a link to a confirmation page, so it works without JavaScript, and Cancel always comes first.
  - [Timeout warning](https://ghana-gds.github.io/ggds/components/timeout-warning.html): warns 2 minutes before people are signed out, counts down, and lets them stay signed in with one button or Escape (WCAG 2.2.1). Screen readers hear it when it opens, then each minute and at 30 and 10 seconds, not every second.
  - [Prefix and suffix](https://ghana-gds.github.io/ggds/components/field.html) for text inputs, such as GH₵ or kg: `ggds-input__prefix` and `ggds-input__suffix`, React's `prefix` and `suffix`, and Django's `AffixInput`.
- New patterns: [sign in](https://ghana-gds.github.io/ggds/patterns/sign-in.html) (phone number and password, a code by SMS, the timeout warning, and the signed-out page) and [take a payment](https://ghana-gds.github.io/ggds/patterns/take-a-payment.html) (MTN MoMo, Telecel Cash, AT Money or card; approving on the phone, never typing a PIN on a website; what to say when it fails; the receipt).
- `@ggds/js` runs the password input, dialog and timeout warning. It is about 5 KB with gzip, and every part still works without it except the dialog (whose link goes to a confirmation page instead) and the timeout warning.

### Components

- New: [layout classes](https://ghana-gds.github.io/ggds/components/layout.html), so a government website can arrange its own content with GGDS alone, with no CSS framework. Stacks (`ggds-stack`), rows that wrap (`ggds-cluster`), grids that are one column on phones (`ggds-grid`, `ggds-grid--2` to `--4`), main content with a side column from desktops (`ggds-with-aside`, `ggds-sticky`), gaps from the spacing scale (`ggds-gap-1` to `ggds-gap-12`), and classes for text size, weight and colour, surfaces, borders, corners, touch targets and showing parts on some screens only. They use only GGDS tokens and breakpoints and add about 1 KB with gzip. They are in `ggds.css`, or load `components/layout.css`. <!-- components: layout -->
- GGDS now has three cascade layers: `ggds.base`, `ggds.components` and the new `ggds.utilities`, which holds the layout classes, so a layout class on a component wins over the component's own spacing. Nothing changes for websites that do not name the GGDS layers. If your CSS declares the layer order itself, add `ggds.utilities` after `ggds.components`.
- New components: [back link](https://ghana-gds.github.io/ggds/components/back-link.html), [side navigation](https://ghana-gds.github.io/ggds/components/side-navigation.html), [contents list](https://ghana-gds.github.io/ggds/components/contents-list.html) ("On this page"), [language switcher](https://ghana-gds.github.io/ggds/components/language-switcher.html), [phase banner](https://ghana-gds.github.io/ggds/components/phase-banner.html), [cookie banner](https://ghana-gds.github.io/ggds/components/cookie-banner.html) and [character count](https://ghana-gds.github.io/ggds/components/character-count.html), in HTML, Django, React and (except the character count) Astro. All are alpha: tested automatically, not yet on a live website. The cookie banner needs no JavaScript: its buttons send a form, and both choices look the same. <!-- components: back-link, side-navigation, contents-list, language-switcher, phase-banner, cookie-banner, character-count -->
- Django: a `CharField` with `max_length` and a `Textarea` now gets a character count, and no `maxlength`, which silently cut off pasted text. <!-- components: character-count -->
- React and Astro: the banner's register link and the hero's search label now default to GGDS's own words, so you no longer have to pass them. React has `errorTitle()` for the page title while a form has errors. <!-- components: banner, hero, error-summary -->
- @ggds/astro now has the same test as @ggds/react and ggds-django: its page parts are checked, element by element, against the documentation's HTML.
- New: [page template](https://ghana-gds.github.io/ggds/components/page.html) components: `Page` in React and Astro, and `ggds/page.html` in Django (`{% extends "ggds/page.html" %}`, with your details in `GGDS_SITE` and `ggds_django.context_processors.site`). They put the skip link, banner, header, `<main id="main">`, footer and tab bar in GGDS's order, so a newer GGDS updates the whole frame of a page. React's is a server component; only the header runs in the browser. Django's `{% ggds_tab_bar %}` takes `current=` to mark a tab, as the header already did. <!-- components: page, tab-bar -->
- New: [feedback](https://ghana-gds.github.io/ggds/components/feedback.html) ("Did this page help you?"), in HTML, React, Astro and Django: Yes and No buttons that send an ordinary form with the page's address, a thank-you that screen readers announce, and a link to report a problem. It needs no JavaScript and keeps no personal details, so every page of a website can report the same measure. Alpha. <!-- components: feedback -->

### Languages

- GGDS's own text ("Skip to main content", the banner, "Menu", "There is a problem", "Error:" and the rest: 100 texts in all) is now in one list, ready to translate into Twi, Ewe, Ga, Hausa and Dagbani. Django uses it through gettext, so the GGDS parts follow Django's active language; React and Astro components take a `strings` prop, with `stringsFor('tw')`. No translations are included yet: they must be written or checked by speakers, and until then every text shows in English. See [Languages](https://ghana-gds.github.io/ggds/get-started/developers.html#languages) and the contributing guide's Translations section.
- Nothing changes for English websites: the parts write the same HTML, and the Django tags' `label`, `title` and `country` still change the words for one page.

### The standard

- New, as drafts for NITA to consider: the [Service Standard](https://ghana-gds.github.io/ggds/service-standard.html) (twelve things every government website and service should do, and how to show each), a [maturity model](https://ghana-gds.github.io/ggds/maturity-model.html) in three levels, [Buying a website or service](https://ghana-gds.github.io/ggds/buying.html) (requirements to copy into a tender and contract, including "built with GGDS and passes the GGDS check before handover"), and [Accessibility conformance](https://ghana-gds.github.io/ggds/conformance.html), which shows what has been tested for every component, automatically and by people.
- `@ggds/check` also tests in a real browser: accessibility on a phone as well as a computer, nothing scrolling sideways at 320px, the first Tab reaching a working skip link, the content showing without JavaScript and, on a live site, what the first visit loads from other websites and the cookies it sets (warnings, for a person to judge). `--budget-kb` sets a page-weight budget the homepage must keep to.

### Fast pages

- New: `ggds-css-subset` (in `@ggds/css`, and `subset.mjs` in the download) makes one CSS file holding only the components a website uses, found from the `ggds-` classes in its own files. Pages look exactly the same; a form page loads about half the CSS. New files for it: `base.css` (base styles without the tokens) and `components.json`.
- New: `ggds-icons-subset` (in `@ggds/icons`, and `icons/subset.mjs` in the download) makes a sprite holding only the icons a website uses, instead of all 143.
- The download has every CSS, JavaScript, SVG and JSON file ready-compressed (`.br` and `.gz`), for servers that send compressed files without compressing them each time, and its README says how to let browsers keep the files for a year.
- New guidance: [Fast pages](https://ghana-gds.github.io/ggds/performance.html): caching, compression, loading only what a website uses, and images.
- The documentation's screenshots are AVIF and WebP (less than half the size), with their width and height, so pages load faster and do not move as they load.
- New: `ggds-check` (`@ggds/check`), one command any government website can run to see what it still needs: `npx @ggds/check https://www.example.gov.gh` for the live site, or `npx @ggds/check ./dist` for its built pages in CI. It checks the GGDS page parts and footer links, accessibility (WCAG 2.2 A and AA, with axe-core when Playwright is installed), HTTPS and the six security headers, the email domain's SPF, DMARC and CAA, and speed. Each result names its published source. It is a readiness check, not a statement of NITA compliance: NITA's clauses will be mapped to its rules when the standard is published.
- The agency website starter has a Disclaimer page, linked in its footer as the footer guidance asks (`ggds-check` found it missing).
- For contributors: `pnpm run build` runs independent steps at the same time (about twice as fast), and `pnpm run test:fast` runs the tests without building first.

## Version 0.3.0 (draft, 10 November 2026)

### Documentation

- The homepage now shows GGDS working instead of describing it. Choose an institution and the whole page, the hero drawing included, glides to its colours while buttons and links stay the same (CSS only, no script needed). Try a real form to see the error summary and confirmation panel, and resize a real example page from a 320px phone to a laptop. Animation stops under reduced motion.
- The status “beta” now means a component works, is tested and is ready to use on government websites (it said “already used on government websites”, which is not yet true while the new websites are being built).
- A new README, with pictures drawn from GGDS itself (its own icons, the institution colours, and the real number of components and size of the files), the showcase, the agency website starter, and how to start with any framework. `pnpm run readme:art` redraws the pictures when GGDS changes.
- New: an agency website starter to download (`ggds-agency-starter-<version>.zip`, on the showcase page, the homepage and every GitHub release). It is a complete website for a made-up institution, with 20 pages: a homepage, services, a licence application from start page to confirmation, fees, a complaint form, news, publications, jobs and tenders, about and contact with a message form, search, page not found, an accessibility statement and privacy. Forms check their answers the GGDS way, and search works as you type, with no server. It is plain HTML with GGDS and every theme, works under a strict Content Security Policy, and comes with a README on making it your own and going live. The live preview in the documentation has a bar back to the documentation; the download does not.
- New: the [showcase](https://ghana-gds.github.io/ggds/showcase/index.html), what you can build with GGDS, starting with what institutions build most often: an online service (start page, questions, check your answers, confirmation), paying a fee by mobile money with a receipt, tracking an application, booking an appointment on a phone, checking a licence in a public register, a personal account, a staff tool with the page where an officer decides, and jobs and tenders. Open data and an emergency warning are further examples. Each is its own made-up organisation with its own colour and several pages that work by clicking; each lists the GGDS components and patterns it is built from, what a team still builds behind it, and the HTML of every page to copy. On the homepage, pointing at an example scrolls through its whole page.
- Code stands out: every code block is a dark panel with syntax colours, a bar naming its language (HTML, CSS, JavaScript, Terminal, Python, Django template, Astro) and its Copy button. The colours are added when the site is built, with no script, and each has at least 4.5:1 contrast. Code in sentences is a tinted chip.
- Easier to find your way: breadcrumbs on every inner page, a menu of all patterns beside each pattern, and clearer example links ("Open this example on its own page", "HTML code for …").
- The documentation's cards have icons from GGDS's own icon set: the homepage, Get started, every component and every pattern.
- "Find your setup" in the developers' guide shows each framework's own logo in its colours (from Simple Icons, credited on the page; the logos stay on the documentation website and are not part of GGDS).
- Get started for any stack: the developers' guide shows where the styles, theme and script go in React, Next.js, Vue and Nuxt, Svelte and SvelteKit, Angular, Astro, Django, WordPress, Laravel, PHP and other server-rendered websites.
- The tutorial teaches the ready-made themes: what a theme changes, every theme with its colour, how to add one from the CDN, the download or npm, a live preview, and how to make one for an institution without a theme yet.
- New: a [tutorial](https://ghana-gds.github.io/ggds/get-started/tutorial.html) that sets GGDS up from a CDN, the download or npm, then builds a government page and a sign-in page that shows errors the GGDS way, with a security checklist. Every page in it is a live, tested example.
- "What you can build" on the homepage shows the showcase, not the agency example sites. The MoCDTI and agency example sites are no longer published, until the real sites go live: MoCDTI and its agencies stay as themes, and every template can be seen in their colours. `GGDS_AGENCY_SITES=1 pnpm run build:docs` still builds the example sites.
- The homepage drawing shows what GGDS is, read from the bottom up: foundations (colours, type, icons, spacing, WCAG 2.2 AA), the components built on them, and a government service built from those, on a computer and a phone. It no longer cycles through theme colours. Every part links to its documentation; pointing at it or tabbing to it says what it is and rings where it is used in the service, with no JavaScript. Solid arrows marked "build" draw themselves between the layers, and a light carries the message up from the foundations through the components to the service, lighting each layer as it arrives. It is all still within 4.5 seconds, and none of it moves for people who have asked for less motion.
- Get started is easier to follow: the developers' guide is four numbered steps, and both pages link to where GGDS is published: npm, PyPI, GitHub releases and the GitHub repository.
- The developers' guide puts the quickest way first. It opens with "Try it in one minute": a complete page to save and open that loads GGDS from the jsDelivr CDN, with nothing to install. The ways to add GGDS are ordered quickest first (CDN, download, WordPress, Django, npm), each shows the two lines to put in a page, and the theme step shows the line for the CDN, the download and npm. For a CDN on a live website, it shows where to find the `integrity` values.
- The guidance and code examples no longer name a particular institution: they use "Example Agency" and `<theme>`, so they read the same for every institution.
- The homepage explains what GGDS is, who it is for, whether you have to use it, what it costs and who maintains it, shows screenshots of example sites, and leads with what GGDS does for the people who use government websites.
- The documentation is easier to use on a phone: a component's page starts with the component, not the list of all components; "On this page" comes after the heading on every page and takes one line until opened; the draft notice is one line; the role tabs wrap instead of scrolling; and every page ends with "Back to top".

### React

- New package: `@ggds/react`, GGDS as React components: the page parts (skip link, banner, header, hero, footer, tab bar, breadcrumbs), form fields with their labels, hints and errors wired up for screen readers (text input, textarea, select, radios, checkboxes, error summary), buttons, notices, tags, cards and icons. They render exactly the HTML the documentation tests, checked element by element on every change, and work in Next.js: only the header and the error summary run in the browser.
- Every HTML example in the documentation has a JSX version: switch any code block to **JSX (React)** and the choice is remembered. Every JSX snippet is checked to parse, and every React example to type-check.
- A live example form built with `@ggds/react`, tested for accessibility and behaviour like every other page.

### Icons

- New package: `@ggds/icons`, GGDS's own set of 143 line icons for government services, in 9 categories: navigation, actions, status, people and accounts (including the Ghana Card and passport), communication, documents, money (including the cedi), government, and public services from health and education to farming, fisheries, energy and transport. All are drawn on one 24px grid with a 2px line, so they look like a set.
- Each icon comes as a standalone SVG file, in a sprite, as a JavaScript export (only the icons you import are bundled; about 90 bytes each), and in JSON. Designers get every icon on one labelled sheet, as named layers to import into Figma.
- The build checks every drawing against the icon rules (frame, grid, line, no colours or fills) and stops with the reason if one breaks them.
- The documentation has an [icons page](https://ghana-gds.github.io/ggds/icons.html) with every icon, a search by name or meaning, downloads, and the rules for drawing new ones.
- The GGDS download has the icons in `ggds/icons/`. Django, WordPress and Astro have every icon: `{% ggds_icon "name" %}`, `ggds_icon( 'name' )` and `icon('name')`.
- `@ggds/astro/icons.mjs` now comes from `@ggds/icons`, and `icon()` throws for a name that does not exist instead of drawing the services icon.

### Components

- New: page heading, the top of an inner page in the institution's colour, with the page's `<h1>`, for an account's welcome or a service's start; `ggds-page-heading--danger` for a warning in force. <!-- components: page-heading -->
- New: key figures, the 2 to 4 numbers that matter most on a page, each with what it measures and how it has changed, in words. `ggds-key-figure--danger` for one that needs action, `ggds-key-figures--inverse` on a page heading. <!-- components: key-figures -->
- New: progress, "Question 3 of 4" in words and as a native `<progress>`, so it needs no style attributes. <!-- components: progress -->
- New: timeline, what has happened and what happens next, such as an application's stages; each stage says "Done", "Now" or "Next" to screen readers. <!-- components: timeline -->
- New: meter, an amount as a bar in a table, so a table is also a chart; a native `<meter>`, hidden from screen readers because the number is next to it. <!-- components: meter -->
- New: steps, 3 to 6 numbered things to do, each with an icon; `ggds-steps--urgent` for an emergency. <!-- components: steps -->
- These six came from the showcase, which drew them by hand; they are tested like every other component, and `ggds-django` has a tag for each: `ggds_page_heading`, `ggds_key_figures`, `ggds_progress`, `ggds_timeline`, `ggds_meter` and `ggds_steps`. `ggds.css` grows from 7.6 KB to 8.3 KB minified and gzipped; load only the components you use to keep it smaller.
- New: icon, `ggds-icon` with sizes `ggds-icon--sm`, `--lg` and `--xl`, and `ggds-with-icon` to put an icon and its words side by side. <!-- components: icon -->
- Card: new `ggds-card--icon`, a card with a GGDS icon in a circle tinted with the institution colour, for pages of services or topics; beside the title on phones, above it on wider screens. The documentation's cards use it. <!-- components: card -->
- Table: hidden text for screen readers in a cell (such as “, EX-PA-T-2026-031” after a link) no longer makes a narrow page scroll sideways. <!-- components: table -->
- Card grid: space below it, so the next section's heading is not cramped. <!-- components: card -->
- Button group: space below it, like a form field, so a heading or text after the buttons is not cramped. <!-- components: button -->
- Tab bar: labels are 12px instead of 11.2px, easier to read on a phone. <!-- components: tab-bar -->

## Version 0.2.0 (draft, 10 November 2026)

### Components

- New: summary list, for "Check your answers" pages and records: questions and answers, with Change links that say what they change. <!-- components: summary-list -->
- New: confirmation panel, for the end of a service: that it worked, and the reference number. <!-- components: panel -->
- New: date input, day, month and year boxes for dates people know, such as a date of birth. <!-- components: date-input -->
- New: `ggds-label--page`, for a question that is also the page's heading: `<h1><label class="ggds-label ggds-label--page">`. <!-- components: field -->
- New components start with the status "alpha": tested automatically, but not yet used on a live government website.
- The form patterns use the summary list on their check answers pages and the confirmation panel on their confirmation pages. Their examples use obviously fake phone numbers and references.

### Accessibility

- The hero drawing (`ggds-hero-art`) and the documentation's homepage drawing now stop moving within 5 seconds of loading, so they meet WCAG 2.2.2 (Pause, Stop, Hide) without a pause button. Tests check that nothing animates for ever and time it in the browser. <!-- components: hero -->
- A brief for the external accessibility audit (D-09): [docs/ACCESSIBILITY-AUDIT.md](https://github.com/ghana-gds/ggds/blob/main/docs/ACCESSIBILITY-AUDIT.md).

### Patterns

- New patterns for questions Ghanaian services ask most: a Ghana Card number, a phone number (including a mobile money number and network), and an address with a GhanaPostGPS digital address.

### Packages

- `ggds-django` is on PyPI: `pip install ggds-django`. Earlier versions were only installable from the repository.
- New: **GGDS for WordPress**, a theme with GGDS's own markup: banner, header, homepage hero with search and common tasks, cards, footer, tab bar, pages with breadcrumbs, news, search with pagination, and "page not found". Its front end has no inline scripts or styles, so it runs under a strict Content Security Policy; editors cannot set colours or font sizes that would break contrast; comments are off. Each release has `ggds-wordpress-<version>.zip`. Every template is tested in a real WordPress (Docker): axe at desktop and phone widths, a strict policy, no sideways scrolling, and the same header, banner, footer and tab bar markup as the documentation.
- `ggds-django`: `GGDSDateField` renders as a date input with `GGDSFormRenderer`. It accepts 3, 03, March or Mar for the month, gives GGDS's error messages, marks only the boxes with the problem, and links the error summary to the first of them. New template tags: `{% ggds_summary_list rows %}` and `{% ggds_panel "Complaint sent" reference=ref %}`.
- `@ggds/css`: `components/summary-list.css`, `components/panel.css` and `components/date-input.css`.
- A colour pair is checked for the panel: white text on the success green.

### Documentation

- Get started has a guide for each role: developers, designers, content designers and service owners, with GGDS's principles. The developers' guide leads with installing from npm, now that the packages are published, and shows the download and a CDN for trying it out.
- Patterns: whole tasks put together from components, with live examples: asking for information with a form, helping people find what they came for, and search results.
- Every component page now has: what GGDS does for accessibility and what you need to do; a "Use it" section with its stylesheet and size, any script, and its Astro and Django versions; a table of its classes and states; its accessibility tests, automated and by people; and its changes.
- New examples show the states of buttons, text inputs, radios and checkboxes, and disclosures, including focus.
- Every page links to report a problem, and guidance pages to suggest a change on GitHub.
- The documentation is published at [ghana-gds.github.io/ggds](https://ghana-gds.github.io/ggds/), from `main` after every test has passed. The example sites are left out of the published copy until the wording that marks them as examples is approved.
- More patterns: helping people contact you, making a complaint, publishing notices and documents, and pages for "page not found" and errors.
- Foundations now cover spacing, layout and breakpoints, sizes and touch targets, focus, corners and shadows, motion, layers and icons, with every token's value.
- Fuller guidance for tags, breadcrumbs, disclosures, the skip link, pagination, rich text, tables and tab links. <!-- components: tag, breadcrumbs, disclosure, skip-link, pagination, prose, table, tab-links -->
- New pages: an accessibility statement for GGDS, with what is not tested yet; how to contribute and how NITA decides on new components; and versions and support: what each kind of release can change, how things are removed, and how long a version is supported.
- The repository has a code of conduct, a security policy with private reporting, forms for reporting problems and proposing components, and a pull request checklist.

## Version 0.1.1 (draft, 10 November 2026)

Documentation only: no change to the styles, the script or the components.

- Each npm package's page now explains, with examples, how to install and use it and what it contains: every file and export, the Astro components' props and slots, the script's behaviour, accessibility, browser support and the related packages.
- The npm packages name their authors, link to their own folder in the repository, and describe themselves more clearly in npm search. `@ggds/css` has a `style` field, and `@ggds/astro` exports its `package.json`.

## Version 0.1.0 (draft, 10 November 2026)

The first version of GGDS, a design system for any Government of Ghana institution, built on WCAG 2.2 and on patterns proven by established government design systems.

### Decided on 9 November 2026

- The default government blue palette is approved. The flag colours stay as placeholders until an official specification is published.
- NITA looks after GGDS. Version 1 will be NITA guidance, recommended for all government websites.
- The code is licensed under Apache-2.0, with a sign-off line on every contribution. The flag, the coat of arms and institutions' logos are not part of the licence.
- An accessibility auditor and Ghanaian disability organisations will test GGDS before version 1.0.

### Components

- 20 components in four groups: page structure, navigation, forms and content.
- New: tab bar, for quick links on phones. <!-- components: tab-bar -->
- Header, hero, footer and cards share one design: one-row header with the flag-colour line, woven flag band in the footer, institution cards with a line in each institution's colour. <!-- components: header, hero, footer, card -->
- The phone menu pushes the page down instead of covering it, so keyboard users never land on content they cannot see. <!-- components: header -->
- The error summary no longer scrolls the page around it when shown inside a frame. <!-- components: error-summary -->
- The hero can show a drawing beside the text (`ggds-hero--art`), with a shared animated drawing, `ggds-hero-art`. It moves only for people who have not asked for less motion. <!-- components: hero -->

### Getting GGDS

- Download: each release has `ggds-<version>.zip`, one `ggds` folder to copy into a website, with checksums (`SHA256SUMS`) and `integrity` values for every file (`integrity.json`). It needs no build tools and works under a strict Content Security Policy.
- npm: `@ggds/tokens`, `@ggds/themes`, `@ggds/css`, `@ggds/js` and `@ggds/astro` are published under the `@ggds` organisation, with provenance.
- Every stylesheet has a minified copy (`ggds.min.css` and so on). `ggds.min.css` is 6.9 KB with gzip, against 10.8 KB for `ggds.css`.

### Packages

- New: `@ggds/astro`, the page parts as Astro components (skip link, banner, header, hero, footer, tab bar). <!-- components: skip-link, banner, header, hero, footer, tab-bar -->
- New: `ggds_django.admin_theme` gives Django admin GGDS's colours, type, focus style and header, from the tokens and the institution's theme. Admin keeps its own layout.
- New: `ggds-django`, for Django and Django-based CMSs such as Wagtail: the page parts as template tags, a form renderer that turns any Django form into GGDS markup with an error summary and accessible errors, and the GGDS styles, themes and script as static files. <!-- components: skip-link, banner, header, hero, breadcrumbs, pagination, footer, tab-bar, field, choices, error-summary -->
- `@ggds/css` can be loaded in parts: `core.css`, then one file per component in `components/`.
- Four tokens added: spring easing, stagger, and the bottom sheet's radius and shadow.
- `ggds-container` keeps clear of a phone's notch in landscape. <!-- components: page -->

### Themes

- 12 ready-made institution themes, plus the default.
- `institutionCss('#rrggbb')` makes a theme from any colour that is dark enough to read on white.
- DPC now uses its logo blue `#1276bc` and GDNR its seal blue `#1848f0`. DPC's navy was almost the same as CSA's, and GDNR had NCA's colour, so their sites looked alike. Both colours still need the agencies' approval.

### Documentation

- Every component page now says when to use it, when not to, how to use it and what it does for accessibility, with do and don't examples and related components.
- Search, "On this page" lists, previous and next links, and a copy button on code.
- Get started explains how to use a local build, with a starter page to copy.
- The homepage drawing shows what GGDS is: a page put together from its parts, changing institution theme while links and buttons stay the same.
- The example sites show each institution's own animated drawing (`pnpm run sync:scenes`).
- 12 example government websites, with an example page behind every link. Logos and contact details are left out until each institution confirms them.
