<p align="center">
  <a href="https://ghana-gds.github.io/ggds/"><img src=".github/assets/banner.svg" alt="GGDS: Ghana Government Design System, draft 0.6.1. The design system for Government of Ghana websites. Build government websites people can trust. A map of all 16 regions of Ghana." width="100%"></a>
</p>

<p align="center">
  <a href="https://github.com/ghana-gds/ggds/actions/workflows/ci.yml"><img src="https://github.com/ghana-gds/ggds/actions/workflows/ci.yml/badge.svg" alt="Tests"></a>
  <a href="https://www.npmjs.com/org/ggds"><img src="https://img.shields.io/npm/v/@ggds/css?label=npm%20%40ggds&color=005f8f" alt="npm"></a>
  <a href="https://pypi.org/project/ggds-django/"><img src="https://img.shields.io/pypi/v/ggds-django?label=PyPI%20ggds-django&color=006b3f" alt="PyPI"></a>
  <a href="https://ghana-gds.github.io/ggds/accessibility.html"><img src="https://img.shields.io/badge/WCAG_2.2-AA-fcd116" alt="WCAG 2.2 AA"></a>
  <a href="LICENSE.md"><img src="https://img.shields.io/badge/licence-Apache--2.0-ce1126" alt="Licence: Apache-2.0"></a>
</p>

<p align="center">
  <b><a href="https://ghana-gds.github.io/ggds/get-started.html">Get started</a></b> ·
  <b><a href="https://ghana-gds.github.io/ggds/make-a-website.html">Make a website</a></b> ·
  <b><a href="https://ghana-gds.github.io/ggds/components/index.html">Components</a></b> ·
  <b><a href="https://ghana-gds.github.io/ggds/patterns/index.html">Patterns</a></b> ·
  <b><a href="https://ghana-gds.github.io/ggds/foundations.html">Foundations</a></b> ·
  <b><a href="https://ghana-gds.github.io/ggds/standards.html">Standards</a></b> ·
  <b><a href="https://ghana-gds.github.io/ggds/contribute.html">Contribute</a></b>
</p>

---

**GGDS is the shared way to build Government of Ghana websites and services.** It gives every ministry,
department and agency the same tested building blocks (styles, page parts, forms, icons and guidance), so that
every government website looks familiar, works on a low-cost phone on a slow connection, and can be used by
everyone, including disabled people.

Use it with plain HTML or any framework. Give it your institution's colour. Spend your time on your service, not
on rebuilding a header for the hundredth time.

## Start here

| | |
|---|---|
| **[Build with code →](https://ghana-gds.github.io/ggds/get-started/developers.html)**<br>From a CDN link, the download or npm. | **[Make a website →](https://ghana-gds.github.io/ggds/make-a-website.html)**<br>A complete website in about five minutes. |
| **[Find a component →](https://ghana-gds.github.io/ggds/components/index.html)**<br>45 tested parts, each with an example, code and guidance. | **[Follow a pattern →](https://ghana-gds.github.io/ggds/patterns/index.html)**<br>13 whole tasks, such as asking for an address. |

<p align="center"><img src=".github/assets/stats.svg" alt="45 components, 13 patterns, 143 icons, 12 institution themes, WCAG 2.2 AA on every change, 11.3 KB of CSS and 6.5 KB of optional JavaScript, gzipped" width="100%"></p>

## See what you can build

The things government institutions build again and again, made with GGDS. Each is a working example you can click
through, read the code of, and copy.

<p align="center"><a href="https://ghana-gds.github.io/ggds/showcase/index.html"><img src=".github/assets/showcase.jpg" alt="The showcase: an online service, paying a fee, tracking an application, booking an appointment, checking a licence, a personal account, a staff tool, and jobs and tenders" width="100%"></a></p>

| Example | What it shows |
|---|---|
| [Apply for a licence](https://ghana-gds.github.io/ggds/showcase/apply-start.html) | Start page, questions, check your answers, confirmation and what happens next |
| [Pay a fee](https://ghana-gds.github.io/ggds/showcase/pay.html) | What you owe, mobile money (and "we never ask for your PIN"), a receipt |
| [Track an application](https://ghana-gds.github.io/ggds/showcase/track.html) | Enter a reference, see every step on a timeline |
| [Book an appointment](https://ghana-gds.github.io/ggds/showcase/book.html) | Made for a phone: a place, a time, a booking code |
| [Check a licence](https://ghana-gds.github.io/ggds/showcase/check.html) | A public register people can search, with a way to report fakes |
| [Personal account](https://ghana-gds.github.io/ggds/showcase/account.html) · [Staff tool](https://ghana-gds.github.io/ggds/showcase/staff.html) · [Jobs and tenders](https://ghana-gds.github.io/ggds/showcase/jobs.html) | Both sides of a service, and what every institution publishes |

Every example lists the GGDS parts it is built from and what your team still has to build behind it.

## Make your institution's website

<a href="https://ghana-gds.github.io/ggds/builder.html"><img src=".github/assets/starter.jpg" alt="A website made with GGDS: an agency homepage, with search and common tasks" width="100%"></a>

**[Make your website](https://ghana-gds.github.io/ggds/builder.html)**: give your institution's name, address,
contact details and colour, choose what it needs, and download a complete government website. It has a homepage,
services, an application from start to confirmation, a complaint form, news, publications, jobs, about, contact,
search with filters, the accessibility, privacy and disclaimer pages, and everything Volume I of the
[Government Digital Presence Governance Framework](https://ghana-gds.github.io/ggds/framework.html) asks a government
website for: leadership and structure, a Client Service Charter, Right to Information with its disclosure log,
procurement, laws and regulations, an archive, and "Page last reviewed" on every page. It takes about five minutes, in
the browser, and nothing you type leaves it.

Every website comes with what it takes to go live: the server settings for security and speed (Apache and cPanel,
nginx, Netlify, Cloudflare Pages), the DNS records for your email domain, a guide to hosting it, and `governance/`: the registers and forms Volume III
asks your institution to keep, filled in as far as your settings allow. It passes [`@ggds/check`](packages/check) as
it is. Its `ggds-site.json` makes the same website again with a newer GGDS.

Plain HTML by default, or the same website as a **Next.js, Astro or Django** project, with GGDS's own components
around every page. GGDS's tests check every page of each against the plain HTML.

```sh
npm init @ggds                              # the same questions, on the command line
npx @ggds/create --from ggds-site.json      # the same website again, with this GGDS
npx @ggds/create --stack next               # in Next.js (or astro, django)
npx @ggds/create --update my-website        # a newer GGDS for a website you have changed: your pages are kept
npx @ggds/check https://www.example.gov.gh  # when it is online: what it still needs
```

**[See an example](https://ghana-gds.github.io/ggds/starter/index.html)** ·
**[Download the example](https://github.com/ghana-gds/ggds/releases/latest)** (`ggds-agency-starter-<version>.zip`, with every release)

## Already on WordPress? Switch to GGDS

Most government websites in Ghana already run on WordPress, often with a heavy theme, a page builder and the
sample pages they came with. **[GGDS Switch](packages/wordpress/ggds-switch)** turns that website into a GGDS one
without rebuilding it. It is one plugin, `ggds-switch-<version>.zip`, with the GGDS theme inside.

1. **Tidy up content.** It finds what should never be live, such as lorem ipsum, "Hello world!", "Sample Page", the
   theme's demonstration pages and empty pages, and takes them off. It shows where each one is used, chooses the safe
   action, and can undo it.
2. **Switch to GGDS.** It fills in your institution's details and menus from the website for you to check, and
   previews every page before anyone else sees it. Then it switches: page-builder layouts, inline styles, sliders and
   scripts become plain, accessible pages, and your pages, posts, menus and logo come with you.
3. **Undo at any time.** Your old theme, and every page exactly as it was.

The same from WP-CLI, for many websites at once: `wp ggds-switch run --dry-run`, `wp ggds-switch tidy apply`.

**[How it works](https://ghana-gds.github.io/ggds/wordpress.html)** ·
**[Download GGDS Switch](https://github.com/ghana-gds/ggds/releases/latest)** (`ggds-switch-<version>.zip`, with every release)

## Start in one minute

Put two lines in the `<head>` of any page:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@ggds/css@0.6.0/dist/ggds.min.css">
<script type="module" src="https://cdn.jsdelivr.net/npm/@ggds/js@0.6.0/dist/auto.js"></script>
```

Then copy the HTML for any part from the [components](https://ghana-gds.github.io/ggds/components/index.html). For a
live government website, serve the files yourself: download `ggds-<version>.zip` from the
[releases](https://github.com/ghana-gds/ggds/releases) and copy its `ggds` folder into your website, or install from
npm. New to GGDS? The [tutorial](https://ghana-gds.github.io/ggds/get-started/tutorial.html) builds a page and a
sign-in form, step by step.

```sh
npm install @ggds/css @ggds/js @ggds/themes   # any website
npm install @ggds/react @ggds/css             # React and Next.js
npm install @ggds/astro                       # Astro
pip install ggds-django                       # Django and Wagtail
```

## Works with your stack

<p align="center"><img src=".github/assets/stack.svg" alt="Works with HTML, React, Next.js, Vue, Svelte, Angular, Astro, Django, WordPress and Laravel" width="100%"></p>

GGDS is plain HTML and CSS, so it works anywhere that makes web pages. Some frameworks get more:

| You build with | You get |
|---|---|
| **React, Next.js** | [`@ggds/react`](packages/react): page parts and form fields with errors wired up for screen readers, server components where possible, and a JSX version of every example in the docs |
| **Django, Wagtail** | [`ggds-django`](packages/django): one setting renders every form the GGDS way, template tags for each part, and a GGDS theme for Django admin |
| **WordPress** | [GGDS Switch](packages/wordpress/ggds-switch) turns an existing website into a GGDS one, with undo; [the GGDS theme](packages/wordpress) for a new one |
| **Astro** | [`@ggds/astro`](packages/astro): the page parts as components |
| **Vue, Svelte, Angular, Laravel, PHP, Rails…** | The HTML pastes in as it is: [where the styles and script go](https://ghana-gds.github.io/ggds/get-started/developers.html#frameworks) in each |

## How it fits together

<p align="center"><img src=".github/assets/layers.svg" alt="Tokens, then styles, then components, then patterns, then your website" width="100%"></p>

**Tokens** hold every colour, size and space. **Styles** turn them into one small stylesheet. **Components** are
the tested parts: header, banner, forms, error summary, cards, tables and more. **Patterns** put them together into
whole tasks: ask for information, make a complaint, show search results. **Your website** uses all of it, in your
colour.

## Your institution's colour

<p align="center"><img src=".github/assets/themes.svg" alt="12 institution themes" width="100%"></p>

A theme changes one thing, the institution's colour, in five places: the line under the header, the name, the
homepage hero, the footer and its card in a list. Links, buttons, forms and messages stay the same on every
government website, so people recognise them wherever they are. Every colour is checked for contrast before it can
be a theme. [Choose your theme](https://ghana-gds.github.io/ggds/themes.html), or make one from your colour.

## Built to a high bar

Every claim here is checked automatically on every change:

- **Everyone can use it.** Every component, pattern and example is tested against WCAG 2.2 AA with
  [axe](https://github.com/dequelabs/axe-core), on desktop and phone. Every colour pair is measured. An audit with
  disabled people in Ghana comes before version 1.0 ([brief](docs/ACCESSIBILITY-AUDIT.md)).
- **Any phone, any connection.** No page scrolls sideways on a 320px screen, even with a wide font. The whole
  system is about 8 KB of CSS and under 2 KB of optional JavaScript, gzipped.
- **Works without JavaScript.** Every part works with the script switched off; the script only adds the phone menu
  and moves focus to errors.
- **Secure by default.** No inline scripts or styles anywhere, so websites can run a strict Content Security
  Policy (`style-src 'self'; script-src 'self'`).
- **One source of truth.** The React and Django parts are compared, element by element, with the HTML the
  documentation tests. Every JSX snippet in the docs is checked to parse, and every React example to type-check.

## Packages

| Package | What it is |
|---|---|
| [`@ggds/css`](packages/css) | The styles for every part, in one file or one per component |
| [`@ggds/js`](packages/js) | The small optional script: phone menu, error summary, character count, password Show button, dialogs and timeout warning |
| [`@ggds/themes`](packages/themes) | The ready-made institution themes |
| [`@ggds/tokens`](packages/tokens) | The design tokens as CSS custom properties and W3C JSON, and the colour rule |
| [`@ggds/icons`](packages/icons) | 143 line icons for government services: SVG files, a sprite, JavaScript and JSON |
| [`@ggds/react`](packages/react) | Page parts and form fields as React components, for React and Next.js |
| [`@ggds/astro`](packages/astro) | The page parts as Astro components |
| [`@ggds/check`](packages/check) | `npx @ggds/check <address or folder>`: what a government website still needs (page parts, content, links, accessibility, security headers, email domain, speed), each rule with its source and its Volume III clause; `--evidence` writes the website review form |
| [`@ggds/create`](packages/create) | `npm init @ggds`: makes a complete government website from your institution's details, as the [website builder](https://ghana-gds.github.io/ggds/builder.html) does |
| [`ggds-django`](packages/django) | Template tags, a form renderer, a Django admin theme and the static files |
| [GGDS Switch](packages/wordpress/ggds-switch) | A WordPress plugin that switches an existing website to GGDS and tidies up its sample content, with undo: `ggds-switch-<version>.zip` from the releases |
| [GGDS for WordPress](packages/wordpress) | A WordPress theme, `ggds-wordpress-<version>.zip` from the releases |
| [`@ggds/html`](packages/html) | The HTML and guidance for every component and pattern: the documentation is built from it (not published) |

## Status

**Draft, version 0.6.0.** The documentation's new design, shown in the pictures here, arrives with 0.6.1. GGDS is maintained by the National Information Technology Agency (NITA). Version 1.0 will
be NITA guidance, recommended for every government website, after the independent accessibility audit. Until then
names may change; every change is in [`CHANGELOG.md`](CHANGELOG.md), and
[Versions and support](https://ghana-gds.github.io/ggds/versions.html) says how long each version is supported.

## Contribute

Report a problem, share research, or propose a component: see
[Contribute](https://ghana-gds.github.io/ggds/contribute.html). To change the code, see
[`CONTRIBUTING.md`](CONTRIBUTING.md). Everyone follows the [code of conduct](CODE_OF_CONDUCT.md). Report security
problems privately: [`SECURITY.md`](SECURITY.md).

## Develop

Node (the version in `.nvmrc`), pnpm, and [uv](https://docs.astral.sh/uv/) for the Django package.

```sh
pnpm install
pnpm run build        # every package, then the documentation in site/: independent steps at the same time (scripts/build.mjs)
pnpm run serve        # http://localhost:4173, with a strict Content Security Policy
pnpm test             # build, Django tests, unit tests, then accessibility and behaviour tests (desktop and phone)
pnpm run test:fast    # the same tests without building first
pnpm run screenshots  # the showcase pictures, after a build (and their AVIF and WebP copies: pnpm run images)
pnpm run readme:art   # this README's pictures, drawn from GGDS's own icons, themes and sizes
```

### Release

Set the same version in each `packages/*/package.json`, `packages/django/pyproject.toml` and
`packages/django/src/ggds_django/__init__.py`, add it to `CHANGELOG.md`, then push a tag such as `v0.3.0`. The
release workflow tests the build, publishes the npm packages under `@ggds` with provenance and `ggds-django` to
PyPI, and makes a GitHub release with the GGDS zip, the WordPress theme, GGDS Switch and the agency website starter. The
documentation is published from `main`. Details: [`docs/HANDOVER.md`](docs/HANDOVER.md#release).

### Taking over GGDS

[`docs/HANDOVER.md`](docs/HANDOVER.md) is for the team that maintains GGDS: where everything is, how to build, test
and release it, what has been decided, and what is still open.

## How GGDS was designed

GGDS is built on standards and on what established government design systems have proven with their users:

- **Accessibility.** [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA is the baseline, tested automatically, with
  an audit by disabled users before version 1.0.
- **Government design systems.** Where a problem has a well-tested answer, GGDS uses it: the error summary, date
  input, confirmation panel, summary list, disclosure and skip link follow the
  [GOV.UK Design System](https://design-system.service.gov.uk/), and the official-website banner follows the
  [U.S. Web Design System](https://designsystem.digital.gov/components/banner/).
- **Phones first.** Most people in Ghana use the internet on a phone, so every part fits a 320px screen and the
  phone tab bar keeps three to five destinations within reach of a thumb, as
  [Material Design](https://m3.material.io/components/navigation-bar/guidelines) and Apple's
  [Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/tab-bars) advise.
- **Ghana's own rules.** The footer carries the links NITA's Systems and Applications Standard expects on every
  public website.

The organisations in the showcase and the starter are made up. The MoCDTI and agency example sites are published
when the real sites go live: until then `GGDS_AGENCY_SITES=1` builds them from `docs/example-sites.json`
(`pnpm run sync:examples`), with no logos, contact details or web addresses.

## Licence

The code is free to use, change and share under [Apache-2.0](LICENSE). The national flag, the coat of arms and
institutions' logos are not part of the licence: see [`LICENSE.md`](LICENSE.md). Framework logos in this README are
trademarks of their owners, shown to say GGDS works with them; their shapes are from
[Simple Icons](https://simpleicons.org/) (Angular's logo CC BY 4.0, Vue's CC BY-NC-SA 4.0).

The map in the banner: region boundaries from [geoBoundaries](https://www.geoboundaries.org/) (gbOpen), from
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) ([ODbL](https://opendatacommons.org/licenses/odbl/1-0/)).
It is a picture of the 16 regions, not an official boundary map. The pictures use
[Noto Sans](https://notofonts.github.io/), under the SIL Open Font License 1.1. Both are described in
[`.github/assets/src`](.github/assets/src/README.md).

<p align="center"><img src=".github/assets/made-in-ghana.svg" alt="Made in Ghana"></p>
