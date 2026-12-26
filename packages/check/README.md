# @ggds/check

One command any Government of Ghana website can run to see what it still needs before it goes live, and to keep
checking afterwards. It reports on the GGDS page parts and footer links, the content every government website must
have and how current it is, broken links and documents, accessibility, HTTPS and security headers, the email domain,
and speed. Every result names the published source it comes from and the Volume III clauses it gives evidence for,
and `--evidence` writes the review form an institution files.

```sh
npx @ggds/check https://www.example.gov.gh     # the live site: pages, server, email domain and speed
npx @ggds/check ./dist                         # the built pages in a folder, for CI
npx @ggds/check https://www.example.gov.gh --evidence --institution "National Communications Authority" > review.md
```

It exits with 1 when a check fails, so a CI job can stop on it.

**Mapped to Volume III, and still a readiness check.** Every rule names the clauses of *Volume III: Implementation
Standards & Operational Manual* (Office of the President, 2026) it gives evidence for, the third volume of the
Government Digital Presence Governance Framework (Volume I: Website Governance Guidelines for Public Institutions;
Volume II: Social Media & Digital Presence Guidelines). Each rule also names its other published sources: WCAG 2.2,
the GGDS guidance, the OWASP Secure Headers Project, the RFCs for SPF, DMARC and CAA, and the checks the MoCDTI agency
websites were audited against in October 2026.

It finds what can be tested automatically. It is not a certificate of compliance: much of the manual is about people,
registers and the systems behind the website, and your institution must do and evidence those parts itself
(`--evidence` lists them). Automated checks find only some problems, accessibility ones especially: test with people too.

## What it checks

Clauses are Volume III's.

| Group | Rule | Checks | Clauses |
|---|---|---|---|
| Every page | `page.lang`, `page.title` | The page says its language, and has a title | E2.1 |
| | `page.zoom` | People can zoom | E2.1, B2.3 |
| | `page.alt` | Every image has alternative text | E2.1, E3.1 |
| | `page.skip-link` | A skip link to the main content comes first | E2.1, B2.4 |
| | `page.banner` | The government website banner | B1.2, D1.4 |
| | `page.header` | The GGDS header | B2.4 |
| | `page.main` | One main landmark | E2.1 |
| | `page.footer` | The GGDS footer | B2.2 |
| | `page.footer-links` | The footer links Accessibility, Privacy and Disclaimer | B2.2, E3.4 |
| | `page.tab-bar` | The phone tab bar | B2.3, B2.4 |
| | `media.captions` | Videos have captions (a failure without them); embedded YouTube, Vimeo or Facebook videos and audio without a transcript are warnings, for a person to check | E2.4, E3.1 |
| | `page.image-size` | Images have a width and height | B2.7 |
| Content | `content.placeholder` | No sample text (lorem ipsum), example content or demonstration pages; "coming soon" is a warning | B3.7, B3.8 |
| | `content.wp-sample` | On a live WordPress website, its whole search too, so pages nothing links to are found | B3.8 |
| | `content.pages` | The pages every government website must have (Volume I): leadership, organisation structure, contact details, publications, news and notices, services, service charter, right to information, procurement, laws and regulations, archive. Found in the links' words and addresses. Three or more missing fail; one or two warn | B2.2 |
| | `content.reviewed` | Every page says when it was last reviewed, within six months: `<meta name="dcterms.modified">`, or a date next to "Page last reviewed" or "Last updated" | B3.8, B3.5 |
| | `content.notices` | The newest dated item (`<time datetime>`) on the homepage is less than four weeks old | B3.5 |
| | `content.rti-log` | A Right to Information page, with a disclosure log (`id="disclosure-log"`, each entry with `<time datetime>`) updated in the last quarter (92 days). No page is a failure | B3.6 |
| | `content.search` | A search (`<form role="search">` or a search box), with filters (a `<select>`, checkboxes or radios) on it or its results page | B2.5 |
| | `content.languages` | Information: the languages offered (`<html lang>`, `<link rel="alternate" hreflang>`, a language switcher); a warning when an alternate version does not load | B2.6 |
| | `content.social` | Information: the social media accounts the footer links; a warning when a link shares a page instead of going to an account. Link only verified official accounts, and record them in the Digital Platform & Social Media Register (G2.2) | D1.4 |
| Links and files | `links.broken` | Links work. A live site: up to 150 links, on the website and to others (HEAD, then GET); 404, 410, server errors, no such address and refused connections are broken; 401, 403 and 429 are not counted. A folder: every link to a file in the folder. More than 1% broken fails (Volume I); any broken warns | B3.11 |
| | `files.documents` | Up to 10 linked PDFs: each has a text layer (not only a scanned image) and a document title | E2.5 |
| GGDS | `ggds.css` | The site uses GGDS | B2.1 |
| | `ggds.version` | GGDS is up to date | B2.1, F3.3 |
| Accessibility | `a11y.axe` | WCAG 2.2 A and AA rules with [axe-core](https://github.com/dequelabs/axe-core) in a real browser, on a computer | E3.1, B2.7 |
| | `a11y.axe-phone` | The same, on a phone | E3.1, E4.1 |
| | `a11y.reflow` | Nothing scrolls sideways at 320px (WCAG 1.4.10) | B2.3, E4.1 |
| | `a11y.focus-start` | The first Tab goes to a working skip link (WCAG 2.4.1) | E2.1, B2.4 |
| | `a11y.statement` | The footer links an accessibility statement that is dated within the last year (Volume I: an annual audit, and a published report) | E3.2, E3.4 |
| | `a11y.no-javascript` | The main content shows without JavaScript | E1.2 |
| Address and server | `web.domain` | A `.gov.gh` address | B1.2, B1.3 |
| | `web.tls` | A live https site: the certificate is valid for the address, and does not expire within 30 days | B1.7 |
| | `web.https`, `web.hsts` | HTTPS only, and Strict-Transport-Security for a year | B1.7 |
| | `web.csp`, `web.frames`, `web.nosniff`, `web.referrer`, `web.permissions`, `web.server-version` | The security headers, and no software version announced | B2.1, F3.3 |
| | `web.wp-users` | No public list of WordPress user accounts | F2.1, F3.3 |
| | `web.admin` | A live site: the WordPress sign-in page is not open to everyone, and XML-RPC is off | B2.1, F2.1 |
| Email domain | `dns.spf`, `dns.dmarc`, `dns.caa` | SPF, DMARC (quarantine or reject), CAA | B1.5 |
| Privacy (a live site) | `privacy.third-parties`, `privacy.cookies` | What the first visit loads from other websites, and the cookies it sets before people agree: warnings for a person to judge | C3.4 |
| Speed | `fast.compression`, `fast.cache` | Compression, browser caching | B2.7 |
| | `fast.load` | A live site: every page loads fully within three seconds (Volume I), measured in a browser on a computer, from where the check runs | B2.7 |
| | `fast.weight` | What the homepage downloads (information, or a failure over the budget you set with `--budget-kb`) | B2.7 |

A live check looks at the homepage and up to 9 more pages it links to, under the address it started from, and reads
the pages they link to when a rule needs one (the Right to Information page, the accessibility statement, the search
results page, other language versions). A folder check looks at every `.html` file, and checks links to files in the
folder only.

### What GGDS pages say, so the checks can read them

GGDS's starter website writes these; any website can.

```html
<meta name="dcterms.modified" content="2026-12-16">
<p class="ggds-page-meta">Page last reviewed: <time datetime="2026-12-16">16 December 2026</time></p>
<time datetime="2026-12-02">2 December 2026</time>                  <!-- each news item, notice and tender -->
<section id="disclosure-log"> … <time datetime="2026-11-20"> … </section>   <!-- the Right to Information page -->
<form role="search"> … <select> or a <fieldset> of checkboxes … </form>
<ul class="ggds-footer__social"> … </ul>                              <!-- in the footer -->
<link rel="alternate" hreflang="tw" href="/tw/">                      <!-- other languages -->
```

## The evidence report

`--evidence` writes Markdown shaped as Volume III's Website Review Submission Form (G4.1) and Website Compliance
Checklist (G5.1), for the baseline self-assessment (January to March 2027) and the first return (by 31 March 2027):

- the institution, website, date and review type (`--institution "<name>"` fills in the name);
- each review area (Domain, Hosting, Content Currency, RTI/Disclosure, Accessibility, Security, Mobile Usability,
  Broken Links, Services/Forms, Interoperability) marked Compliant, Partial, Non-Compliant or Not checked
  automatically, from its rules, with what was found and the clauses;
- a corrective action plan: a row for each failure and warning, with a responsible officer and target date to fill in;
- what the check cannot see, for your institution to evidence: the designated Website Administrator (A6), the Content
  Ownership Register (B3.3), two-step verification for administrators (B2.1, F2.4), backups and a twice-yearly
  restore test (B1.8), the annual penetration test and vulnerability scan (B2.9), access reviews (F2.2), the incident
  register (F4.4), the Digital Platform & Social Media Register (G2.2), social media multi-factor authentication and
  no more than three administrators (D2.2, D5.2), the quarterly social media archive (D3.4), and the annual internal
  compliance review (F5.2).

Which rules make up each area is `AREAS` in `@ggds/check/rules`; the institutional list is `INSTITUTIONAL`.

## Options

| Option | |
|---|---|
| `--pages <n>` | How many pages to check (default 10 for a live site; every page in a folder) |
| `--json` | The results as JSON |
| `--evidence` | The results as the Markdown evidence report (not with `--json`) |
| `--institution "<name>"` | The institution's name, for the evidence report |
| `--no-dns` | Skip the email domain checks |
| `--strict` | Warnings fail too |
| `--budget-kb <n>` | Fail when the homepage downloads more than this many KB. No published budget exists, so without it the weight is information |

## For tools: the JSON result

`--json` prints one object:

```json
{
  "target": "./my-website",
  "kind": "folder",
  "checked": "2026-12-26T12:00:00.000Z",
  "checker": "0.6.2",
  "pages": ["index.html", "services.html"],
  "results": {
    "page.title": { "status": "pass", "detail": "Every page has a title" },
    "content.placeholder": { "status": "fail", "detail": "lorem ipsum on services.html", "pages": ["services.html"] }
  },
  "summary": { "pass": 38, "fail": 1, "warn": 2, "info": 1, "skip": 4 }
}
```

- `kind` is `site` for an address and `folder` for built pages.
- `results` maps every rule id that ran to `{ status, detail }`, plus `pages` when the rule names pages. `status` is
  `pass`, `fail`, `warn`, `info` or `skip`; `warn` and `info` need a person's judgement, and `skip` means the check
  did not run.
- `summary` counts the results by status. Exit code `0` means no failures (and no warnings with `--strict`), `1` a
  failure (or a warning with `--strict`), and `2` that the check could not run.

The [GGDS documentation for agents](https://ghana-gds.github.io/ggds/agents.html) has the same in context.

## Every week

Volume III asks for broken links to be reviewed every week (B3.11), and dates on the website age every day. Run the
check weekly, and keep each report.

With cron, on a server (every Monday at 06:00):

```sh
0 6 * * 1  npx --yes @ggds/check https://www.example.gov.gh --evidence --institution "Example Agency" > "$HOME/ggds-check/$(date +\%F).md"
```

With GitHub Actions (`.github/workflows/ggds-check.yml`):

```yaml
name: Weekly website check
on:
  schedule:
    - cron: '0 6 * * 1'   # every Monday at 06:00 UTC
  workflow_dispatch:
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm install @ggds/check @playwright/test @axe-core/playwright && npx playwright install --with-deps chromium
      - run: npx ggds-check https://www.example.gov.gh --evidence --institution "Example Agency" > review.md || true
      - run: npx ggds-check https://www.example.gov.gh
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: website-review
          path: review.md
```

The last check step fails the job when a check fails, so GitHub emails the people who watch the repository.

## The browser checks

It runs when the site has Playwright and the axe-core plugin installed, and says it did not run otherwise:

```sh
npm install --save-dev @playwright/test @axe-core/playwright
npx playwright install chromium
```

## In a build script

```js
import { check, evidence, report } from '@ggds/check';

const result = await check('https://www.example.gov.gh', { pages: 20 });
console.log(report(result));          // or result.results: { 'web.csp': { status, detail }, ... }
console.log(evidence(result, { institution: 'Example Agency' }));   // the Markdown evidence report
```

`check()` also takes `now`, the date the website's dates are measured from (the day of the check, unless given).
The rules, their sources and clauses, the review areas (`AREAS`) and the institutional requirements
(`INSTITUTIONAL`) are in `@ggds/check/rules`.

## Licence

[Apache-2.0](https://github.com/ghana-gds/ggds/blob/main/LICENSE).
