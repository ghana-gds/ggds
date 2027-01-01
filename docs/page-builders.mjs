// The page for websites that keep their own theme or page builder and use GGDS parts in it (site/page-builders.html).
// version is the release the two stylesheets and the event come in.

export function pageBuildersBody({ since, code, repo }) {
  return `
<h1>GGDS with page builders</h1>
<p class="ggds-lead ggds-measure">Use GGDS parts on a website made with a page builder, such as Bricks, Oxygen or Etch, or with another theme, when you cannot move the whole website to GGDS.</p>

<div class="ggds-notice">
  <p class="ggds-notice__title"><span class="ggds-visually-hidden">Before you start:</span> Can you move the whole website?</p>
  <p>If you can, do. <a href="wordpress.html#switch">GGDS Switch</a> turns a WordPress website into a GGDS one, with undo, and every page then gets GGDS's layout, accessibility and speed. On this page, only the parts you add are GGDS's: the rest of the website is still yours to make accessible and fast.</p>
</div>

<p class="ggds-measure">The WordPress plugin is in GGDS 0.7.0. The stylesheets and the event in steps 1 to 3 come with GGDS ${since} and later.</p>

<h2 id="wordpress">On WordPress: the GGDS Parts plugin</h2>
<p class="ggds-measure">GGDS Parts works with any theme. It loads the right styles and script, and gives you the parts with your own details and menus in them, as blocks and as shortcodes. For these parts you do not need the three steps below.</p>
<ol class="ggds-measure">
<li>Download <code>ggds-parts-&lt;version&gt;.zip</code> from <a href="${repo}/releases/latest">the latest release</a>. Upload it in <strong>Plugins &gt; Add New Plugin &gt; Upload Plugin</strong>, then activate it.</li>
<li>In <strong>Settings &gt; GGDS</strong>, add your short name, official address, colour, logo and contact details.</li>
<li>In <strong>Appearance &gt; Menus</strong>, choose a menu for each GGDS place.</li>
<li>Put the parts in your builder's header and footer templates:</li>
</ol>
<div class="ggds-table-wrap" tabindex="0" role="region" aria-label="The plugin's parts">
<table class="ggds-table">
  <thead><tr><th scope="col">Part</th><th scope="col">Shortcode</th><th scope="col">Where</th></tr></thead>
  <tbody>
    <tr><th scope="row">Banner</th><td><code>[ggds_banner]</code></td><td>First on the page, full width</td></tr>
    <tr><th scope="row">Header</th><td><code>[ggds_header]</code></td><td>Under the banner, full width</td></tr>
    <tr><th scope="row">Breadcrumbs</th><td><code>[ggds_breadcrumbs]</code></td><td>Above the page's title</td></tr>
    <tr><th scope="row">Page last reviewed</th><td><code>[ggds_reviewed]</code></td><td>At the end of a page or post</td></tr>
    <tr><th scope="row">Footer</th><td><code>[ggds_footer]</code></td><td>Last on the page, full width</td></tr>
    <tr><th scope="row">Tab bar</th><td><code>[ggds_tab_bar]</code></td><td>After the footer. It shows on phones only</td></tr>
    <tr><th scope="row">An icon</th><td><code>[ggds_icon name="search"]</code></td><td>Beside words that say the same</td></tr>
  </tbody>
</table>
</div>
<p class="ggds-measure">In WordPress's own editor, search the blocks for "GGDS". The plugin knows that Bricks makes the base text size 10px. If GGDS's text is far too small on another website, choose 10px in Settings &gt; GGDS. For any other GGDS component, follow step 2 below: the styles and the script are there already.</p>

<h2 id="styles">1. Load the right stylesheet</h2>
<p class="ggds-measure">Do not load <code>ggds.css</code>: it also styles the page's own headings, links and tables. Load one of these, after your builder's styles:</p>
<div class="ggds-table-wrap" tabindex="0" role="region" aria-label="Which stylesheet to load">
<table class="ggds-table">
  <thead><tr><th scope="col">Your website</th><th scope="col">Stylesheet</th></tr></thead>
  <tbody>
    <tr><th scope="row">Most websites</th><td><code>ggds-embed.min.css</code></td></tr>
    <tr><th scope="row">The website sets its base text size to 10px (<code>html { font-size: 62.5% }</code>), as Bricks does unless you change it</th><td><code>ggds-embed-10px.min.css</code></td></tr>
  </tbody>
</table>
</div>
<p class="ggds-measure">With the wrong one, GGDS text is far too small or far too big. To find out which you need, open the page in your browser, open its developer tools and type this in the console. It says <code>16px</code> or <code>10px</code>:</p>
${code('Browser console', `getComputedStyle(document.documentElement).fontSize`)}
${code('In the page’s head, after the builder’s styles', `<link rel="stylesheet" href="/ggds/ggds-embed.min.css">
<link rel="stylesheet" href="/ggds/themes/nca.css">   <!-- your institution's theme, if it has one -->
<script type="module" src="/ggds/auto.js"></script>`)}
<p class="ggds-measure">The files are in <a href="${repo}/releases/latest">the download</a>, and in <code>@ggds/css</code>, <code>@ggds/themes</code> and <code>@ggds/js</code> on npm.</p>

<h2 id="parts">2. Add the parts</h2>
<p class="ggds-measure">Copy a part's HTML from its <a href="components/index.html">component page</a> into your builder's code or HTML element.</p>
<ul class="ggds-measure">
<li><strong>Put the banner, the header and the footer in full-width sections</strong>, with no space around them, and outside any column. The header measures its own width, so in a narrow column it shows the phone menu.</li>
<li><strong>Keep one <code>&lt;main&gt;</code> on each page.</strong> Most builders add it already, so leave out the one in GGDS's examples, and point the skip link at your builder's: <code>href="#its-id"</code>.</li>
<li><strong>Keep one <code>&lt;h1&gt;</code> on each page.</strong> The hero and the page heading have one: take your builder's own title away.</li>
<li><strong>Do not put a whole page inside a GGDS class.</strong> What is inside a GGDS part is styled as GGDS, your builder's elements too.</li>
<li><strong>Do not use the app frame or the scroll effects</strong> (<code>ggds-app.css</code>, <code>ggds-motion.css</code>). They need the whole page to be GGDS.</li>
</ul>

<h2 id="later">3. Say when content is added later</h2>
<p class="ggds-measure">GGDS's script starts the menu, the character count and other parts when the page loads. If a filter, a "load more" button or a pop-up adds GGDS parts after that, send a <code>ggds:init</code> event from the new content:</p>
${code('After adding content', `newContent.dispatchEvent(new CustomEvent('ggds:init', { bubbles: true }));

// or, for the whole page:
document.dispatchEvent(new CustomEvent('ggds:init'));`)}
<p class="ggds-measure">Parts that are already working are left as they are. Everything except a dialog and the timeout warning also works without the script.</p>

<h2 id="colours">Use GGDS's colours and sizes in your builder</h2>
<p class="ggds-measure">Either stylesheet gives the page GGDS's <a href="foundations.html">design tokens</a>, as CSS variables. Use them for your builder's own colours, so the two match:</p>
${code('Builder colours', `Text             var(--ggds-color-text)
Muted text       var(--ggds-color-text-muted)
Links            var(--ggds-color-link)
Institution      var(--ggds-color-institution)
Page             var(--ggds-color-surface)
Borders          var(--ggds-color-border-subtle)`)}

<h2 id="clashes">When your builder's styles and GGDS's meet</h2>
<p class="ggds-measure">GGDS's usual stylesheet is in cascade layers, so a website's own CSS always wins. That is right for a GGDS website, but a builder's rule for every link would then recolour GGDS's links. The two stylesheets on this page are not in layers, and each GGDS rule is a little stronger, so rules such as <code>a</code>, <code>h2</code>, <code>p</code>, <code>.content a</code> and <code>.content a:hover</code> do not change a GGDS part.</p>
<p class="ggds-measure">Stronger rules still do: one with an id, with several classes, or with <code>!important</code>. If a GGDS part looks wrong, look for one of those and limit it to your own content. To change GGDS's colours on purpose, use a <a href="themes.html">theme</a>.</p>

<h2 id="security">Security policy</h2>
<p class="ggds-measure">GGDS works under a strict Content Security Policy, with no inline scripts or styles. Many builders do not: they write both into the page. If yours does, use the strictest policy it works with, and ask its maker how to allow its scripts without <code>'unsafe-inline'</code>. Never loosen the policy for GGDS: it does not need it.</p>

<h2 id="check">Check the page</h2>
<ol class="ggds-measure">
<li>At 320 pixels wide, nothing scrolls sideways.</li>
<li>With the Tab key alone, you can reach and use everything, and see where you are.</li>
<li>On a phone, the menu opens, and closes with its button.</li>
<li><code>npx @ggds/check https://your-website.gov.gh</code> finds no failures.</li>
</ol>
`;
}
