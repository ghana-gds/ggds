# GGDS Switch

Turns an existing WordPress website into a [GGDS](https://ghana-gds.github.io/ggds/) government website: the official
banner, a clear header and footer, a homepage built around what people come to do, and pages that are easy to read
on any phone. Your pages, posts, menus and logo come with you. Preview first; undo at any time. It also checks the
website's security against the Volume III Implementation Standards (see [Security](#security)).

**Install the release zip, `ggds-switch-<version>.zip`, from the [releases page](https://github.com/ghana-gds/ggds/releases),
not this folder.** This is the source: it has no GGDS theme or list of sample phrases in it until it is built, so it
cannot switch a website.

Needs WordPress 6.5 or later. **Run live websites on PHP 8.3 or later:** it also works on PHP 8.1 and 8.2, but those no
longer get security fixes ([PHP's supported versions](https://www.php.net/supported-versions.php)), and GGDS > Security
fails a website that runs them.

The GGDS theme is inside the plugin: there is nothing else to download.

## Switch a website

1. Back up the website (your host's backup, or a backup plugin). The switch can be undone, but a backup is the rule
   before any big change.
2. Download `ggds-switch-<version>.zip` from the [releases page](https://github.com/ghana-gds/ggds/releases), and
   upload it in **Plugins > Add New Plugin > Upload Plugin**. Activate it.
3. Activating it opens **GGDS > Switch to GGDS**, in its own place in the sidebar. Nothing changes until you press
   "Switch to GGDS". (Tidy up content first: see below.)
   1. **What we found**: the theme, pages made with a page builder, pages with their own colours, the logo, the
      homepage, widgets, comments, and plugins to check.
   2. **Your institution**: filled in from your website. Check the short name, official address (such as
      `nca.gov.gh`), colour and contact details. Made your website with the
      [GGDS website builder](https://ghana-gds.github.io/ggds/builder.html)? Load its `ggds-site.json` to fill these
      in.
   3. **Menus**: which of your menus goes in each GGDS place.
   4. **Preview**, then **Switch to GGDS**.

   A large website is switched in steps: keep the page open while it counts. If it stops, for example because the
   server is slow, nothing is lost: open the screen again and press **Carry on**, or **Undo the switch** to put every
   page back. This also puts back pages that GGDS Switch 0.6.2 or earlier left half switched.
4. Afterwards the same screen lists what to do next, and each page to look at, with what to check.

Keep the page builder installed until you are happy with your pages, then deactivate it.

## What happens to your pages

The switch takes what visitors see on each page and keeps what carries meaning: headings, paragraphs, lists, links,
images, tables, quotes and embedded videos. It takes away what made the website heavy and hard to read:

- page-builder wrappers, columns and rows;
- inline styles, colours and fonts, so every page keeps GGDS's contrast;
- scripts, and sliders and forms (each one is noted, so a person can put it back the right way).

What it cannot keep as it was, it turns into something plain, and notes it for a person to check: an embedded file (such
as a PDF) becomes a link to it; the button or tab that opened a section becomes a heading over it; other buttons and
labels become text; a menu inside the page becomes a list of links. Charts and drawings with words in them are removed,
and the note says what they said.

It also puts headings in order under the page title, and gives lazy-loaded images their real address.

Pages built with Elementor, WPBakery, Divi, Beaver Builder, Avada, SiteOrigin, Oxygen or Brizy are rendered with
the builder's own code while it is installed. Shortcodes left by a builder that has been removed are unwrapped,
keeping their text, images and buttons, and the titles of accordions, tabs and toggles as headings. Other shortcodes,
such as a contact form's, are left in place.

Every page keeps its original content and builder settings. **Undo the switch** puts back the old theme and every page
exactly as it was.

## Tidy up content

**GGDS > Tidy up content** takes off what should never be on a live government website. It works on any WordPress
website, switched to GGDS or not. Tidy up before you switch, so no sample pages come with you.

It finds:

- sample text, such as lorem ipsum;
- WordPress's own example post, page, comment and tagline ("Hello world!", "Sample Page", "Just another WordPress
  site");
- a theme's demonstration pages, such as "Home Version 4" or "Blog Grid";
- a page builder's example text, such as "Click edit button to change this text";
- published pages with nothing on them, or only headings;
- sample text in sidebar widgets.

For each one it says why it is listed, quoting the words, and where the page is used: the homepage, a menu (and
what is under it there), pages under it, and other pages that link to it.

What to do is chosen for you only where that is safe:

| Found | Chosen for you |
|---|---|
| WordPress's examples, a theme's demonstration pages | Move to the Bin |
| Your own page with sample text, or only headings; a post with nothing on it | Unpublish (keep as a draft, to rewrite) |
| WordPress's example tagline | Clear it |
| "Coming soon", a page with no content of its own (its template or a plugin may fill it in), a page with no title, drafts, your privacy page, a page with others under it in a menu | Leave it: you decide |
| The homepage and the news page | They always stay: rewrite them |

Change any choice, then press the button. It says what it will do, such as "Unpublish 3 items and move 4 items to
the Bin".

**Nothing is deleted for good.** The message afterwards has an undo button, and every change stays in "Recent
changes", with who made it and its own undo. Pages moved to the Bin stay there for 30 days, then WordPress deletes
them; empty the Bin to delete them sooner. Only the status of a page changes: its content, dates and author are never
saved again. An unpublished page leaves the menus, and comes back to them on undo. A removed page's address answers
"410 Gone", so search engines drop it.

The dashboard and the lists of pages and posts say when there is something to tidy up. `@ggds/check` finds the same
things on the live website (`content.placeholder` and `content.wp-sample`), from the same list of phrases.

## Security

**GGDS > Security** checks the website against the Implementation Standards for government websites (*Volume III*,
2026): a hardened website (B2.1), who can get in and how (F2.1, F2.3, F2.4), and the quarterly security review
(F3.3). It works on any WordPress website, switched to GGDS or not. Only administrators (people who may manage
options) can see it. Do it every quarter, and keep the result with your review.

Each item says **Pass**, **Warning** or **Fail**, what was found, what to do, and the Volume III clause:

| Check | What it looks for |
|---|---|
| XML-RPC | On, unless something has turned it off |
| File editor in the dashboard | `DISALLOW_FILE_EDIT` not set |
| Accounts with a default name | An account called "admin" or "administrator" |
| Administrators | How many, and who. A warning above three |
| Administrators who have not logged in for 90 days | From the day GGDS Switch is installed, it records each login. Before 90 days have passed it says "not known yet" |
| Two-step verification | Fails when no two-step plugin is active (Two Factor, Wordfence, miniOrange, WP 2FA, Solid Security and others). Passes only when every administrator is known to use it, which Two Factor, Wordfence and WP 2FA say; it lists those who do not. With any other plugin it is a warning: check it there |
| Updates for plugins and themes | Updates WordPress knows about and has not applied |
| WordPress and PHP versions | Out of support, or an update waiting. PHP warns six months before its support ends |
| Plugins and themes not in use | Installed but not active: delete them |
| Errors shown on pages | `WP_DEBUG` on with errors displayed |
| Finding usernames | `/?author=1` and the public users list (`/wp-json/wp/v2/users`) |
| Activity log | No activity log plugin (Simple History, WP Activity Log, Stream) |

Directory listing cannot be checked from inside WordPress: check it on the server (for Apache, `Options -Indexes`).

**Fix what can be fixed safely** makes only the changes that are safe on any website, and each can be undone from
"Recent changes":

- turns off XML-RPC (it answers "403 Forbidden", and pages stop advertising it);
- turns off the file editor, by defining `DISALLOW_FILE_EDIT`. If `wp-config.php` already sets it to `false`, that
  wins: the check says so, and the line has to be changed there. A site's own code can decide instead, with the
  `ggds_switch_disallow_file_edit` filter (in a must-use plugin, as it runs before other plugins load);
- stops people finding usernames: `/?author=1` answers "page not found", the public users list and the users
  sitemap are closed to people who are not logged in. Author pages found by their address still work, and the
  editor still lists authors.

It never deactivates or deletes plugins, themes or accounts: those are listed for a person to act on.

**Export software record** downloads a spreadsheet (CSV) of WordPress, PHP, the database server, and every theme and
plugin, with its version, whether it is in use and any update waiting: the record of the website's software
components that B2.1 asks for.

## Many websites

The same switch from WP-CLI:

```sh
wp ggds-switch scan                     # what is there, and what the switch proposes
wp ggds-switch show 42                  # page 42 as the switch would clean it
wp ggds-switch run --dry-run            # what would change; nothing is changed
wp ggds-switch run --short_name=NCA --official_host=nca.gov.gh --theme=nca
wp ggds-switch undo                     # also after a run that stopped; or run it again to carry on

wp ggds-switch tidy scan                # what GGDS > Tidy up content lists
wp ggds-switch tidy apply --dry-run     # what the suggested choices would do; nothing is changed
wp ggds-switch tidy apply               # do them
wp ggds-switch tidy undo                # undo the latest change (or: tidy undo <id>, from tidy log)

wp ggds-switch security                 # what GGDS > Security lists (--format=json for scripts)
wp ggds-switch security --fix           # make the safe fixes
wp ggds-switch security --undo          # undo the latest fix (or: --undo=<id>)
wp ggds-switch security --software > software-record.csv
```

## Licence

Apache-2.0. The flag, the coat of arms and institutions' logos are not covered: see `LICENSE.md`.
