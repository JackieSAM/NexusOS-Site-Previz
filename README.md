# NexusOS — Marketing Site

The static marketing site for **NexusOS**, the operating system for modern agencies.

46 hand-authored pages. No build step, no bundler, no framework, no CMS. Open a file,
edit the HTML, refresh the browser. That is the whole workflow.

---

## Quick start

```bash
# from the repository root
python3 -m http.server 8000      # Python
npx http-server -p 8000          # Node
php -S localhost:8000            # PHP
```

Then open <http://localhost:8000/>.

**You must serve it over HTTP.** Opening `index.html` with `file://` breaks the shared
nav/footer injection and page transitions, because both rely on document-relative paths
and on script execution order that `file://` handles differently.

---

## The brand

Sourced from `_brand/brand-context.json`, the single source of truth for voice and
messaging. Read it before writing any new copy.

| | |
|---|---|
| **Name** | NexusOS |
| **Tagline** | The operating system for modern agencies |
| **Hero line** | Run your whole agency like one OS |
| **Company** | NexusOS Technologies Pvt Ltd, Bengaluru |
| **Site** | https://www.nexusos.io |
| **App** | https://www.nexpmx.com |

### Voice

Confident, direct, India-first. An expert peer, not a vendor — we've run agencies
ourselves and we know the pain of juggling ten tools.

- **India-first.** Features, examples, pricing and compliance (GST, UPI, Tally) are
  built for Indian agencies specifically, not localised as an afterthought.
- **Operators talking to operators.** No generic SaaS speak.
- **Clear over clever.** Headlines say exactly what the product does.
- **Benefit-driven.** Every feature is explained by the problem it solves.

**Never ship these words:** leverage, synergy, paradigm shift, best-in-class,
cutting-edge, game-changer, revolutionary, next-gen, seamless, robust, enterprise-grade.

**Reach for these instead:** "Built for", "Actually works", "In one place", "No more",
"Designed for Indian agencies", "GST-compliant", "UPI", "Tally export".

---

## How the tech works

Five ideas explain nearly every file in the repo. Learn these and the codebase stops
being surprising.

### 1. Shared chrome is injected, not copy-pasted

The nav and footer exist exactly once, as strings, in `js/nx-global.js`
(`NX.nav` and `NX.footer`). Every page carries two empty slots:

```html
<nav id="nx-nav-slot" data-depth="2"></nav>
...
<footer id="nx-footer-slot"></footer>
```

`js/nx-inject.js` fills them at parse time, rewrites the relative paths inside to match
the page's `data-depth` (`0` = root, `1` = `/about/`, `2` = `/solutions/finance/`), then
**deletes both slot IDs** so injection can never run twice.

Change the nav or footer in `nx-global.js` and all 46 pages update. Never edit chrome
markup inside a page — it gets overwritten.

> **Note:** `nx-global.js` stores that HTML escaped. Angle brackets are `<` /
> `>` and quotes are `\"`. A literal `<div class="foo">` in that file matches
> nothing. Copy the escaping style of the surrounding markup exactly.

### 2. The chrome lives *outside* the page-transition container

```html
<body data-barba="wrapper">
  <nav id="nx-nav-slot">…</nav>                              <!-- persists -->
  <main data-barba="container" class="main-wrapper">…</main>  <!-- swapped  -->
  <footer id="nx-footer-slot"></footer>                      <!-- persists -->
</body>
```

Barba.js swaps only `<main>`. That is what keeps the header and footer in place across
navigations instead of flashing.

It also creates one trap. Chrome links get prefixed once, for the depth of the page that
first loaded. Land on `/`, click through to `/about/`, and a nav link still reading
`pricing/index.html` now resolves to `/about/pricing/index.html` — a 404, which Barba
recovers from with a hard reload. So `nx-inject.js` records each link's canonical depth-0
href in `data-nx-canonical-href` and re-prefixes on every transition.

**Consequence for any JS you add:** page scripts parse once, but `<main>` is replaced
repeatedly. Your code needs to be idempotent and should re-run on `barba.hooks.afterEnter`.

### 3. Interactivity is progressive enhancement

The inline `#nx-ui-bootstrap` script in the `<head>` of all 45 subpages adds `nx-js` to
`<html>`, then **removes it** if `js/nx-ui.js` hasn't booted within 3 seconds. (The
homepage is the exception — it ships its own inline styles and doesn't use the gate.)

Every hidden-by-default state — scroll reveals, FAQ accordions, tab panes — sits behind
`html.nx-js`. If JavaScript fails, the class disappears and all content renders visible
and static.

> **Note:** adding a `display:none` or `opacity:0` initial state *without* the
> `html.nx-js` gate turns that section into a blank void for anyone whose JS didn't load.

### 4. Three stylesheets, loaded in a fixed order

| Order | File | Role |
|---|---|---|
| 1 | `assets/css/nexusos-shared.7263db368.min.css` | Vendored base sheet. **Do not edit.** |
| 2 | `css/nexusos-animations.css` | Keyframes, tab panes, transition states |
| 3 | `css/nx-pages.css` | Everything hand-written. **Edit this one.** |

The base sheet globally zeroes text margins, so *every* gap on the site is something
`nx-pages.css` restores. Spacing between a heading and the paragraph after it comes from
one deliberately low-specificity baseline:

```css
:where(.main-wrapper) :is(h1, h2):has(+ p) { margin-bottom: 1rem; }
```

`:where()` contributes 0 and `:is(…):has(…)` contributes (0,0,2) — one notch above the
bare-element reset, below every class rule, so any component can override it without
`!important`. It is deliberately **fail-closed**: unknown containers get correct spacing
by default. The previous version was an allowlist of container-name substrings, and
anything not on the list silently rendered at 0px.

The one exception is `.nx-test-left h2`, a flex parent where margins add to `row-gap`
instead of collapsing. It is commented in place.

Worth knowing: the homepage carries twelve inline `<style>` blocks and styles its own
sections, so it is largely independent of `nx-pages.css`. A change that fixes every other
page may well not touch `index.html`, and vice versa — check both.

### 5. Third-party libraries are vendored, not CDN-loaded

`vendor/` holds pinned copies of jQuery, Barba.js, hls.js, and GSAP with its Flip,
ScrollTrigger, Observer and CustomEase plugins. Nothing is fetched from a CDN at runtime,
so the site loads identically offline and can't break when someone else's CDN does.

The only external requests a page makes are Google Fonts (Inter, Plus Jakarta Sans),
Unsplash/Cloudinary imagery, and the homepage module GIFs.

**No analytics, tracking or session-recording scripts run on any page.** No Google
Analytics, no Tag Manager, no Hotjar, no Intercom. Worth keeping it that way unless
someone deliberately asks otherwise.

---

## File structure

```
├── index.html                     Homepage (depth 0)
├── about/  pricing/  faq/  contact/  affiliate/  blog/  university/
├── privacy-policy/  cookie-policy/  terms-and-conditions/        (depth 1)
├── solutions/     11 module pages — finance, projects, gst-invoicing, …
├── blog/          11 posts        (depth 2)
├── videos/         7 tutorials    (depth 2)
├── free-tools/     6 calculators  (depth 2)
│
├── css/
│   ├── nx-pages.css               ← all hand-written styling
│   └── nexusos-animations.css     keyframes + tab pane states
│
├── js/
│   ├── nx-global.js               ← nav + footer markup (escaped HTML strings)
│   ├── nx-inject.js               injects chrome, fixes depth, survives transitions
│   ├── nx-nav-footer.js           mega-nav panels, mobile drawer
│   ├── nx-ui.js                   scroll reveal, FAQ accordion, tool calculators
│   ├── nx-cta-fan.js              footer CTA icon-fan
│   ├── nx-about.js                about-page reveal override
│   └── nexusos-animations.js      minified bundle: homepage tabs + barba.init()
│
├── vendor/                        jQuery, Barba, GSAP (+4 plugins), hls.js
├── assets/                        images, SVG icons, favicons, base stylesheet
├── _brand/                        brand-context.json — voice + messaging source of truth
└── _parts/                        authoring scaffold (templates, nav/footer snapshots)
                                   not referenced by any page
```

Script order matters and is identical on every page: `vendor/*` → `nexusos-animations.js`
→ `nx-global.js` → `nx-inject.js`. The last two are **not** deferred, because injection
has to finish before the deferred bundle looks for the chrome.

---

## How to edit things

### Change copy on a page

Open that page's `index.html` and edit it. Content lives inside
`<main data-barba="container" class="main-wrapper">`. Everything above and below that is
injected — editing there does nothing.

### Change the nav or the footer

Edit the `NX.nav` / `NX.footer` strings in `js/nx-global.js`, minding the `<`
escaping. Run `node --check js/nx-global.js` before reloading — a broken string literal
takes down the chrome on all 46 pages at once.

The footer's second column is **Tools**, currently seven `href="#"` placeholders waiting
on their pages. `href="#"` is deliberate: `isRelativeUrl()` in `nx-inject.js` skips
`#`-prefixed hrefs and Barba ignores hash-only links, so they stay inert rather than
navigating somewhere wrong.

### Add a new page

1. Copy the nearest existing page at the same folder depth — it already has the right
   number of `../` in every path.
2. Set `data-depth` on the nav slot to the folder depth (`0`, `1`, or `2`).
3. Update `<title>`, the meta description, the `og:`/`twitter:` tags and the canonical URL.
4. Link to it from `NX.nav` or `NX.footer` in `js/nx-global.js`.

`_parts/template.html` is the original scaffold if you'd rather start from scratch.

### Change styling

Add to `css/nx-pages.css`. Two traps worth knowing:

- **Substring selectors outrank you.** `[class*="blog-"] h3` scores (0,1,1) and silently
  beats `.nx-blog-card-title` at (0,1,0). Qualify component rules rather than assuming a
  class name wins.
- **CTA colour comes from a gradient.** Button colour lives in a `background-image`
  gradient on `.button-wrap`. Setting `background-image: none` without a
  `background-color` fallback makes the button invisible, not plain.

### Swap an image

Images use `object-fit: cover` inside fixed-aspect wrappers, so source dimensions don't
affect layout — any reasonably-sized replacement drops in cleanly. Always write real
`alt` text.

The ten homepage module GIFs are hotlinked from Cloudinary. Only the active tab's image
downloads on load, because inactive `[data-tab-pane]` elements are `display:none`, and
that suppresses the lazy fetch.

---

## Provenance and credits

All site content is original NexusOS work: every page, all marketing copy, the eleven
blog posts, the module and tutorial pages, the free-tool calculators, plus the entire
custom JavaScript layer (`js/nx-*.js`) and hand-written stylesheet (`css/nx-pages.css`).

Standing on the shoulders of others, as credited:

- **Open-source libraries** in `vendor/` — jQuery, Barba.js, GSAP, hls.js — under their
  respective licences.
- **`assets/css/nexusos-shared.7263db368.min.css`** is a vendored base stylesheet
  originally exported from Webflow. That is why some markup still carries `w-*` utility
  class names such as `w-inline-block` and `w-richtext`. It is treated as read-only
  vendor code; all custom styling layers on top of it in `css/nx-pages.css`.
- **Imagery** from Unsplash and Cloudinary.
- **Fonts:** Inter and Plus Jakarta Sans, via Google Fonts.

---

## Housekeeping

Cleaned up on 2026-08-03: legacy CDN mirror folders (`cdn.jsdelivr.net/`,
`cdn.prod.website-files.com/`, `d3e54v103j8qbb.cloudfront.net/`, `cdnjs.cloudflare.com/`),
root scratch files (`_diagnose.html`, `old_svg.txt`, `nexusos-content.json`, `0`,
`ai-crew-section (1).html`, `nexusos-crew-section.html`, `instructions.md`),
`_deploy-preview/`, `assets/New folder/`, orphaned pre-rebrand "Home Tab" screenshots,
and stray `.fuse_hidden*` temp files — ~4.7 MB total. All 1,522 internal refs verified
intact after removal. Pre-cleanup snapshot preserved in git commit `09da983`.

---

## Before you ship

- [ ] `node --check js/nx-global.js` if you touched the chrome
- [ ] Click through depth 0 → 1 → 2 and back; nav links must not 404
- [ ] Disable JavaScript and reload — no section should be blank
- [ ] Check a page at 375px, 768px and 1440px
- [ ] Confirm no analytics or tracking scripts crept in

