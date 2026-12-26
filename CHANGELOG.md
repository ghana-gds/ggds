# What's new

## Unreleased

### Changes you need to make

- If you copy `ggds.css` to your own server, copy its `marks/` folder too. The coat of arms is in it. <!-- components: banner, header, footer -->
- A theme now shows in one place, the institution header. To keep your colour, turn that header on: `institution` in React and Astro, `"header_variant": "institution"` in Django's `GGDS_SITE`, or "Header style" in WordPress. In HTML, add `ggds-header--institution` and `data-ggds-scheme="dark"` to the header. Websites from the website builder and `npx @ggds/create` have it on already. <!-- components: header -->
- The footer no longer takes your institution's colour. Remove any rule of yours that painted it. <!-- components: footer -->
- The hero no longer shows its purpose line (`.ggds-hero__purpose`). Move that sentence into the lede. <!-- components: hero -->

### Tokens and base styles

- New: dark mode. Every colour token now has a light and a dark value, and the browser picks one from `color-scheme`. Put `data-ggds-scheme="auto"` on `<html>` to follow the visitor's phone or computer, or `"dark"` or `"light"` to choose one. On any other element it makes a dark or light island, such as a dark band on a light page. A site without the attribute stays light, exactly as in 0.6. For other tools, `@ggds/tokens/tokens.flat.json` has a new `dark` key holding the dark values: a tool that reads every key as a token should skip it.
- Motion is calmer. The `spring` easing no longer overshoots: `motion.easing.spring` and `motion.easing.standard` are deprecated and now equal `motion.easing.enter`. New: `motion.easing.exit`, for things leaving. `motion.duration.slow` is 300 ms (was 360), and the new `motion.duration.base` is 200 ms.
- The scroll effects no longer move anything. `ggds-reveal`, `ggds-stagger`, `ggds-parallax`, `ggds-draw` and `ggds-scene` still work and show their content in place, for everyone, so no page breaks. Remove them when you next edit a page. <!-- components: motion -->
- Headings have their own line heights, h1 and h2 are set a little tighter, and h1 to h3 have a 650 weight. New classes give the type scale to text that is not a heading: `ggds-display`, `ggds-h1` to `ggds-h4`, `ggds-small`, `ggds-caption` and `ggds-tabular` (numbers that keep their width). `ggds-icon-mask` draws an icon in the colour of the text around it, in contrast themes too. <!-- components: page -->
- Links in running text are told apart by colour and weight, and underlined on hover and focus (WCAG technique G182). In forced colours mode they are always underlined. A link inside a heading or bold text keeps that text's weight.
- New tokens for the components that follow: the action colours (primary, secondary, quiet, neutral, danger), `color.surface.selected`, `color.text.placeholder`, `color.scrim`, `radius.control` (8 px) and `radius.surface` (16 px). `radius.sm`, `radius.md`, `radius.lg` and `radius.sheet` are deprecated.
- The `hidden` attribute always hides, whatever `display` a component or a site gives the element.
- Quotes and tables in `ggds-prose` are flat: a hairline instead of a 4 px bar and a heavy border. <!-- components: prose -->
- The layout classes use logical properties, so they follow the writing direction, and there is a new `ggds-gap-24`. <!-- components: layout -->

### Icons

- Every icon is redrawn on a 1.5 px line (was 2), so icons sit better beside 17 px text. Above 32 px the React `Icon` and Django `{% ggds_icon %}` thin the line (48 ÷ size) so it stays 2 px on screen: give them the size with `size={48}` or `size=48`. Icons inside text sit on the middle of the line. <!-- components: icon -->
- New: 13 icons drawn for Ghanaian services: `ghana-card`, `mobile-money`, `digital-address`, `tro-tro`, `cocoa`, `ussd`, `health-insurance`, `district-assembly`, `pension`, `queue-ticket`, `official`, `sms-code` and `canoe`. And `moon`, for a dark mode switch. 157 icons in all.

### Buttons, cards, notices, tags, tables, panels and summary lists

- Buttons use the action colours, with an 8 px control radius and a 48 px default height. Quiet buttons lose their underline. `--warning` is deprecated: use `--danger`, which looks the same. <!-- components: button -->
- New: six more button variants. `--danger-tonal` for removing one item from a list, `--neutral` grey for tools and secondary controls, `--small` (44 px) for toolbars and dense tables, `--large` (56 px) for a hero action, `--block` for full width, and `--icon`, a 44 px square for an icon-only button with an `aria-label`. Icons sit inside buttons at 20 px (16 px in a small button). <!-- components: button -->
- New: busy and done buttons. Put `data-ggds-states` on the button with stacked `ggds-button__label` spans, and call `setButtonState(button, 'idle' | 'busy' | 'done')` from `@ggds/js`. Busy shows a spinner and keeps focus through `aria-disabled`, done shows a tick, and the shown label is announced in a polite live region. Disabled buttons use a muted fill and text, never opacity. <!-- components: button -->
- Icon cards are redrawn without the tinted circle: a plain 24 px icon in the link colour above the title. New: an optional arrow after the title that appears on hover or focus, and an optional faint watermark of the icon in the card's corner. Both are decorative and hidden from screen readers, and the card works without them. On touch screens the arrow always shows and there is no watermark. <!-- components: card -->
- Institution cards are flat: the 4 px rule in the institution's colour is gone, so a theme shows only in the institution header. The card keeps its logo, names, description and common tasks. <!-- components: card -->
- Notices lose the thick edge bar: each type is a tint with an icon and a 16 px radius. New: `--neutral` for a note that is neither good nor bad news. <!-- components: notice -->
- The confirmation panel is flat: a hairline and a surface instead of the green block, with a 32 px title, muted 20 px body text and a tabular reference number. The words carry the meaning, never the colour alone. <!-- components: panel -->
- Tables are flat: hairlines between rows, more cell padding, and a muted 15 px bold header instead of the 2 px black rule. Numbers use tabular figures. Row actions are ordinary inline links. <!-- components: table -->
- Tags are borderless pills: 28 px high, 13 px bold text on a tint (15 px inside running text). New: `--neutral`, the default for a state that is neither good nor bad, such as "Closed". <!-- components: tag -->
- Summary list and table row actions are ordinary inline links at regular weight. Give each Change link hidden text naming what it changes. <!-- components: summary-list, table -->

### Forms

- Every control is one height, 48 px, with 17 px text, a 1 px control border and the control radius. Hovering darkens the border to the text colour, and an error is a 2 px danger border. Disabled controls get a sunken background and a subtle border. <!-- components: field -->
- Labels are 17 px bold and hints 15 px muted. Error messages are 15 px bold in the danger colour with the danger icon before them. The red bar beside a question with an error is gone: `ggds-field--error` is kept and still marks the question, but draws nothing. <!-- components: field -->
- New: GGDS-drawn radios and checkboxes. Wrap the input in a 24 px `ggds-choice__box` and the chosen control fills with the action colour, with a tick for a checkbox and a dot for a radio. A bare input without the box keeps the browser's own control, enlarged and in the action colour. <!-- components: choices -->
- New: payment marks in a choice's hint. `ggds-pay-marks` shows each accepted card unaltered on a white tile in both schemes, with alt text naming the card. <!-- components: choices -->
- The select draws its own chevron at the inline end. Wrap it in `ggds-select-wrap` and the chevron follows the colour scheme as a mask. A bare select still works. <!-- components: field -->
- Prefixes and suffixes move the border onto the wrapper: put `data-g-field` on `ggds-input-wrapper` and the input inside drops its own border. The password Show button moves inside the field's end as a quiet small button. <!-- components: field, password-input -->
- New: a file upload drop zone. `ggds-file-upload` with `data-ggds-module="file-upload"` shows a dashed zone that takes dropped files and lists each file with its name, size, a progress bar and a Remove button naming the file. Files of the wrong type or over `data-ggds-max-size` get an error row saying why. Without JavaScript the native file input is the whole control. The script sends nothing itself: the site listens for `ggds:file-upload` and reports progress with `ggds:file-upload-progress`. <!-- components: field -->
- Date boxes are sized in `ch`, so they hold their digits as text grows: 7 ch for day and month, 10 ch for the year, in tabular figures. <!-- components: date-input -->
- The error summary is a tinted box with no border, and its title is 20 px. Its links keep their underline at rest, so each one reads as a jump target. Stacked links get an 8 px gap between them. <!-- components: error-summary -->
- The character count message is 15 px muted. The textarea is at least 128 px tall. <!-- components: character-count, field -->

### Data and progress

- Key figures are flat now: no boxes or edges, 1 px hairlines between figures (stacked with hairlines on phones), a 32 px tabular value at 650 weight, and danger shown by a red number instead of a red edge, with the label saying why. <!-- components: key-figures -->
- The meter is a 4 px bar (was 12 px) on the same tint track as progress, and its fill takes a status colour, green in the optimum range, amber in the sub-optimum range and red when poor, from min, max, low, high and optimum; keep the number beside it tabular. <!-- components: meter -->
- The page heading is flat on the page surface with a hairline below, not the deep colour. The line above the title is the service name in quiet 17 px muted text, for pages inside a service only; danger turns the title red; links use the ordinary link colour. Figures inside a heading read as ordinary figures, so they need no inverse class. <!-- components: page-heading, key-figures -->
- Progress is a 4 px tint track with an action-colour fill and pill ends, moving linearly as it changes, with a 15 px muted tabular label. New: a drawn bar option, a div with `role="progressbar"` and a fill child sized by `--ggds-progress-value`, for browsers that will not animate a native bar. <!-- components: progress -->
- Steps are flat with hairlines between them: a small muted number at the end of the first line, 32 px outline icon circles, and urgent steps keeping the danger colours without a tinted box. They stack with hairlines on phones. <!-- components: steps -->
- New: a step-by-step guide variant, `ggds-steps--guide`, where each step is a details element with a numbered 32 px circle on a shared hairline, and/or connectors between steps. The Show all steps button needs `@ggds/js`; without it each step still opens and closes on its own. <!-- components: steps -->
- New: h3 group headings in the task list (`ggds-task-list__heading`), for long applications split in groups. Statuses are pills at the end of the row, green, blue and grey, while Cannot start yet stays plain muted text with no pill; the row-covering link draws the focus ring, and hover uses the highlight tint. <!-- components: task-list -->
- The timeline uses 12 px dots on a 1 px hairline with logical properties, so it mirrors in right-to-left text. Done is a filled green dot, the current stage a ring in the action colour, and dates are 15 px muted and tabular. <!-- components: timeline -->

### Dialogs and accordions

- Dialogs lose the accent bar: a raised surface with surface radius and elevation 3, up to 35 rem wide, actions lined up at the end, and the scrim behind. Opening plays the slow enter; closing adds `ggds-dialog--closing`, plays the exit, then calls `close()`. <!-- components: dialog -->
- Deprecated: `ggds-dialog--warning` no longer draws an orange line; it is accepted for compatibility. Use a danger button for the destructive action. <!-- components: dialog -->
- New: an icon-only close button in every dialog (`ggds-dialog__close`), with an accessible name and a 44 px target; focus starts on the safe choice, and Escape, Close and Cancel all return focus to the link that opened the dialog. <!-- components: dialog -->
- New: the sheet, `ggds-dialog--sheet`: a dialog that sits full width at the bottom edge with a grab handle on phones and stays a centred dialog on wider screens. Sites loading stylesheets one by one need `dialog.css` and `sheet.css`. <!-- components: sheet, dialog -->
- New: toasts through `ggds.toast({ message, tone, action, timeout })`, announced from one polite status region per page. Danger toasts use `role="alert"` and never dismiss on their own; others dismiss after 6 seconds, 8 with an action, pausing on hover or focus. At most three show at once. React gets `ToastProvider` and `useToast`. <!-- components: toast -->
- Disclosures are text toggles with a right chevron before the label (plus `ggds-disclosure--small` beside 15 px text); accordions use ink headings with a down chevron at the end, hairlines between sections, and an animated open height. Show all sections ships hidden and is shown by `@ggds/js`, which keeps its label true. <!-- components: disclosure -->
- The timeout warning ticks every second in tabular numbers but only milestone sentences reach the live region, and Sign out is now a quiet button. <!-- components: timeout-warning, dialog -->
- Feedback sits in a sunken panel with popover corners: a 15 px question with small secondary Yes and No buttons. The answers still post a form, so it works without JavaScript. <!-- components: feedback -->

### Search

- New: `ggds-search`, a website search that is a plain GET form first, so it works without JavaScript and every search keeps an address people can bookmark or share. Call `initSearch(form, { suggest })` from `@ggds/js` to add suggestions (in React, pass `onSuggest`): your function takes what was typed and resolves to `{ text, href? }`. Requests wait 150 ms after typing, and a slow reply never replaces a newer one. <!-- components: search -->
- New: recent searches, off unless you pass `recent: true`. They are kept on the device, newest first, five at most, and search still works when storage is blocked. Leave them off where people search for health, money, legal or other personal matters: on a shared computer the next person would see them. <!-- components: search -->
- Suggestions follow the ARIA 1.2 combobox pattern: Arrow Down and Up move through the options, Enter chooses, Escape closes the panel and then clears the field, and Tab closes the panel. A polite live region announces the count once per result set, and the typed part of each suggestion is bold, not colour alone. <!-- components: search -->
- Panel text comes from `data-ggds-suggestions` (with `{count}`), `data-ggds-suggestions-label`, `data-ggds-recent-label` and `data-ggds-clear-recent`, which React, Astro and Django set from the strings system. A suggestion with an http or https `href` opens that page; other links are ignored, and one without an `href` fills the field and submits the search. <!-- components: search -->
- `ggds-search--hero` caps the form at 640 px for a homepage. On phones the form keeps its Search button at full width, and the icon and the button stay at the inline start and end in right-to-left languages. <!-- components: search -->

### Navigation

- The back link's arrow is drawn in the CSS as a mask, so it flips in right-to-left text and nudges on hover; never draw the arrow yourself. New: `ggds-back-link--small`, 15 px with a 16 px arrow, for header chrome. <!-- components: back-link -->
- Breadcrumbs use chevrons between steps instead of drawn arrows. On narrow phones only the parent step shows, as a back link; the full trail shows on wider screens. New: Astro `<Breadcrumbs>`. <!-- components: breadcrumbs -->
- Pagination Previous and Next take `ggds-pagination__link--prev` and `--next`, with arrow masks before and after. The current page uses the secondary style, not a filled brand block. Where the pagination is under 400 px wide, the numbers hide and a "Page 2 of 9" line (`ggds-pagination__summary`) shows instead. That is a container query, so it follows the component's width, not the screen's. Without that line, the numbers stay. New: Astro `<Pagination>`. <!-- components: pagination -->
- Tab links are muted 15 px at rest and the current tab keeps a 2 px bar (was 4 px). On phones the row scrolls sideways with a fade at the end. New: Astro `<TabLinks>` and a Django `{% ggds_tab_links %}` tag. <!-- components: tab-links -->
- Side navigation links are 15 px in the text colour, and the current page is marked by a 2 px bar at its inline start, with no tint. The contents list has a hairline above it instead of a dash before each link, and marks the section on screen with `aria-current="location"`. <!-- components: side-navigation, contents-list -->
- New: the language switcher opens from a button showing the current language with a globe and a chevron. Without JavaScript the button stays hidden and the list of links shows. <!-- components: language-switcher -->
- New: `ggds-cookie-banner--floating`, which pins the banner to the bottom of the screen with a shadow; only a floating banner casts one. Accept and Reject are equal secondary buttons, and the link now reads "Cookie settings". <!-- components: cookie-banner -->
- The phase banner loses its band: the phase word is a neutral pill, with no uppercase. <!-- components: phase-banner -->
- The skip link looks like a primary button at the top inline start. Tab bar tabs are 56 px tall with a 24 px icon over a 13 px label, and the current tab is bold in the primary colour. <!-- components: skip-link, tab-bar -->
- The header script is now `initHeader`: sticky scrolled state, header search panel, one-open mega menu on wide screens, a Menu tray with drill-down on phones, and language and account popovers. `initMenu` stays as a wrapper, so existing imports keep working.

### Header, banner, hero and footer

- New: the banner, header and footer show the real coat of arms. `.ggds-banner__flag` is another name for the new `.ggds-banner__mark`, and its red, gold, green and star pieces are hidden. To use another picture, set `--ggds-banner-arms`, `--ggds-header-arms` or `--ggds-footer-arms`. <!-- components: banner, header, footer -->
- On phones the banner is one thin row with a short label (`.ggds-banner__short`). Screen readers still get the full sentence, and an unofficial copy keeps its full warning. <!-- components: banner -->
- The header is white, with a 1 px line in the flag's colours at the top, and a thin grey line below in place of the 3 px one in the institution's colour. On phones it is one row: beside a language or account menu the buttons are icons, and they move to a second row when a long word in the name needs the room. `.ggds-header__mark` shows the coat of arms until you add a logo. `.ggds-header__country` no longer shows, and `.ggds-header__monogram` is deprecated. <!-- components: header -->
- New: a section can open a panel of grouped links, which is the second level of the menu on phones. Search opens a panel under the header, and there are small language and account menus. Escape closes each of them and returns focus. Without JavaScript, Search and the sections are links to their own pages, and the two menus still open. <!-- components: header -->
- New: `.ggds-header--institution`, the header on your institution's colour, and `.ggds-header--service`, the header inside a service. <!-- components: header -->
- The hero is white. Deprecated: `.ggds-hero__search`, `.ggds-hero__input` and `.ggds-hero__button` still work, but use `form.ggds-search` in new pages. `.ggds-hero__tasks` and `.ggds-hero__task` are other names for the new `.ggds-hero__links` and `.ggds-hero__link`, and `.ggds-hero--hub` looks like the default hero. <!-- components: hero -->
- New in the hero: the start of a service, a closing date, an urgent message, a photo behind the text, and Ghana's seal beside the heading on wide screens. The old drawing (`.ggds-hero--art`) no longer moves. <!-- components: hero -->
- The footer is navy in light and dark mode, with the coat of arms faint behind it in place of the woven band. It no longer shows the initials. With a mouse its links are closer together. On phones and touch screens every link is at least 44px tall, not only those in the lists. New: `.ggds-footer--service`, one row of links for services. <!-- components: footer -->
- New: the page components take `scheme`: `light`, `auto` (follows the device) or `dark`. In Django it is `"scheme"` in `GGDS_SITE`. <!-- components: page -->
- The WordPress settings for the badge's initials and the line under the name are gone, because nothing shows them any more.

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

### Patterns

- The find-a-service homepage uses the search component in its hero, with a primary Search button, and lists its sections as links under headings instead of cards.
- Search results and page-not-found pages use the search component, so the box looks and works the same as in the header and on the homepage. Results pages put filters beside the results on a computer and in a disclosure above them on a phone, in a form with an "Apply filters" button, so they work without JavaScript. The count comes straight after the search box.
- The no-results page ends with two ways on: "Browse all our services" and "contact us".
- The going-to-a-national-platform journey is laid out as a step-by-step guide, so people open one step at a time, with a Show all / Hide all toggle.
- The complaint pattern uses the file upload field for evidence, and the publish-a-document pattern gains a "Send us a document" example: each file shows its name, size and progress, with a Remove button that names the file, and a file over 5 MB is refused.
- Payment choices carry a hint per option through `aria-describedby`, and the card option says which cards it takes in words. The card marks themselves come later, once the card companies have cleared them. The button on the approve page is a busy button: while it checks, it says "Checking your payment", then "Paid", and it keeps focus. "Pay another way" is a quiet button.
- Sign-in pages use a quiet small Show password toggle, and the timed-out sign-out is a notice. Back links, radios, checkboxes and region selects across the examples use the reworked markup (`ggds-back-link`, `ggds-choice__box`, `ggds-select-wrap`).
- Each pattern's card says what it is in at most 20 words, and its page opens with one sentence of at most 30. A new test keeps them so.
- On the not-found, search, sign-in and payment pages, the words under a button no longer touch it.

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
