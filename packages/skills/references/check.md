# Checking a GGDS website with @ggds/check

`@ggds/check` checks a live Government of Ghana website, or a folder of its built pages, for what every government
website needs. It is a readiness check, not a certificate: it finds what can be tested automatically, and its
results name the rule's published source and its Volume III clauses.

```sh
npx @ggds/check ./my-website --json                 # built pages in a folder (after @ggds/create, or the framework's build)
npx @ggds/check ./out --json                        # Next.js or Astro build output (or ./dist, ./public, depending on the stack)
npx @ggds/check https://www.example.gov.gh --json   # the live website: pages, server, email domain and speed
```

Options:

- `--json`: print the results as JSON.
- `--pages <n>`: how many pages to check, following links from the homepage (default 10 on a live site; a folder checks all its `.html` files).
- `--strict`: warnings fail too, so the exit code is 1 for warnings.
- `--budget-kb <n>`: fail when the homepage downloads more than this many KB.
- `--no-dns`: skip the email domain checks.
- `--evidence` with `--institution "<name>"`: write the Markdown evidence report (Volume III's Website Review Submission Form and Website Compliance Checklist), instead of `--json`. `--json` and `--evidence` cannot be combined.
- `--help`: list the options.

Exit codes: `0` means no `fail` results (and no `warn` with `--strict`); `1` means at least one failure (or warning with `--strict`); `2` means the check could not run, such as an unknown option or a folder with no HTML.

## The JSON result

`npx @ggds/check <target> --json` prints one object:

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
- `pages` lists the pages checked: addresses on a live site, paths relative to the folder for a folder.
- `results` maps each rule id that ran to `{ status, detail }` and, when a rule reports pages, `pages`. `status` is `pass`, `fail`, `warn`, `info` or `skip`; `detail` is a short plain-text explanation. `warn` and `info` need a person's judgement; `skip` means the check did not run.
- `summary` counts the results by status.

## Rule ids

The rule id starts with its group:

| Prefix | What it covers |
|---|---|
| `page.` | Each page's language, title, skip link, banner, header, one main landmark, footer, footer links, phone tab bar, images, zoom, table markup |
| `content.` | No sample text or demonstration pages, required pages, last-reviewed dates, fresh homepage notices, Right to Information log, search with filters, languages, linked social accounts |
| `links.` | Links that do not work (up to 150 on a live site; every link to a file in a folder) |
| `files.` | Linked PDFs: a text layer and a document title |
| `ggds.` | The website uses GGDS, and its version is current |
| `a11y.` | axe WCAG 2.2 A and AA checks at desktop and phone widths, no horizontal scroll at 320px, the first Tab reaching the skip link, an accessibility statement, the main content showing without JavaScript |
| `web.` | Live site only: `.gov.gh` address, HTTPS, certificate, HSTS and the security headers, no WordPress user list or open sign-in/XML-RPC |
| `dns.` | Live site only: SPF, DMARC and CAA records for the email domain |
| `privacy.` | Live site only: third-party requests and cookies set before agreement (warnings for a person to judge) |
| `fast.` | Compression, caching; live site only: load time within three seconds and homepage download weight |

## What a folder check does and does not check

A folder check reads every `.html` file and linked files inside the folder. It does not check a server, the domain,
email records or live load time, so those rules are `skip` or absent. Browser checks (axe, 320px, skip-link focus,
JavaScript off) run when `@playwright/test` and `@axe-core/playwright` are installed where the check runs; without
them, those rules are `skip`. A live check also crawls up to 10 pages from the homepage by link and checks the server,
DNS, privacy and speed.

## What to do with the result

1. Fix every `fail` first. Common ones: a missing GGDS banner/header/footer or skip link, sample text or demonstration
   pages, missing last-reviewed dates, broken links, failed axe checks, missing security headers on a live site.
2. Review every `warn` and `info`: usually a person decides (content wording, social accounts, privacy, speed).
3. Do not hide a `skip`: it means that check did not run. Record what was not checked and run it where it can run
   (for example a live check with Playwright installed).
4. Run the check again after the fix until there are no failures.
5. Report honestly: automated checks find only some problems. Test with disabled people too.

The full rule list and each rule's published source is in the package README:
<https://github.com/ghana-gds/ggds/blob/main/packages/check/README.md>
