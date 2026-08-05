(function(){
  'use strict';

  // Relative prefix for a given folder depth: 0 -> '', 1 -> '../', 2 -> '../../'.
  // Generalised (the old inline form capped at '../../'); real depth maxes at 2,
  // so behaviour is identical today but no longer silently wrong if a page is
  // ever nested deeper.
  function prefixFor(depth) {
    var p = '';
    for (var i = 0; i < depth; i++) { p += '../'; }
    return p;
  }

  // A URL we are allowed to re-prefix: document-relative only.
  // Excludes absolute URLs, protocol-relative, root-absolute, fragments
  // (the inert de/fr/nl/es locale links are href="#" and must stay inert),
  // mailto/tel/data/javascript, and empty hrefs.
  function isRelativeUrl(v) {
    if (!v) { return false; }
    if (v.charAt(0) === '#' || v.charAt(0) === '/') { return false; }
    return !/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(v);
  }

  function fixPaths(html, depth) {
    var p = prefixFor(depth);
    // Fix src and href (single URL attributes)
    html = html.replace(/(src|href)="\.\//g, '$1="' + p);
    html = html.replace(/(src|href)="cdn\.prod\./g, '$1="' + p + 'cdn.prod.');
    // Local assets/ folder (renamed from the old cdn.prod.* mirror). Matches only
    // bare "assets/…" so an already-prefixed "../assets/…" is left alone.
    html = html.replace(/(src|href)="assets\//g, '$1="' + p + 'assets/');
    // Fix srcset (multi-URL attribute) — handle ALL URLs inside
    html = html.replace(/srcset="[^"]*"/g, function(m) {
      return m
        .replace(/cdn\.prod\./g, p + 'cdn.prod.')
        .replace(/(^srcset="|,\s*)assets\//g, '$1' + p + 'assets/');
    });
    return html;
  }

  function fixLocale(html) {
    var lang = (document.documentElement.getAttribute('lang') || 'en').split('-')[0];
    // Only touch links with hreflang — leave all other w--current/aria-current alone
    html = html.replace(/(<a[^>]*hreflang="[^"]*"[^>]*)(\s+aria-current="page")/g, '$1');
    html = html.replace(/(<a[^>]*hreflang="[^"]*"[^>]*)\s+w--current/g, '$1');
    var re = new RegExp('(<a[^>]*hreflang="' + lang + '"[^>]*)(class="[^"]*)', 'g');
    html = html.replace(re, '$1$2 w--current" aria-current="page');
    return html;
  }

  // Inject immediately — DOM is available at this point (bottom of <body>)
  // This MUST run before deferred scripts (GSAP, bundle with nt())
  var navSlot = document.getElementById('nx-nav-slot');
  var ftrSlot = document.getElementById('nx-footer-slot');
  if (navSlot && ftrSlot) {
    var depth = parseInt(navSlot.getAttribute('data-depth') || '0', 10);
    navSlot.innerHTML = fixPaths(NX.nav, depth);
    ftrSlot.innerHTML = fixLocale(fixPaths(NX.footer, depth));
    navSlot.removeAttribute('id');
    ftrSlot.removeAttribute('id');

    // Load nav JS to enable mobile drawer and dropdown interactions
    var p = prefixFor(depth);
    var navScriptPath = p + 'js/nx-nav-footer.js';
    console.log('[nx-inject] Loading nav script:', navScriptPath);
    var s = document.createElement('script');
    s.src = navScriptPath;
    s.async = false;
    s.onload = function () { console.log('[nx-inject] nav script loaded OK'); };
    s.onerror = function () { console.error('[nx-inject] nav script FAILED to load:', navScriptPath); };
    document.body.appendChild(s);

    /* Footer CTA icon-fan animation. Loaded from here (rather than a <script>
       tag in all 46 pages) because the section it animates now lives in the
       injected footer, so it must run after that markup exists. Depth-aware
       path, same as the nav script above. See js/nx-cta-fan.js for why the
       original container-scoped at() can no longer drive it. */
    var fanScriptPath = p + 'js/nx-cta-fan.js';
    var fs = document.createElement('script');
    fs.src = fanScriptPath;
    fs.async = false;
    fs.onerror = function () { console.error('[nx-inject] CTA fan script FAILED to load:', fanScriptPath); };
    document.body.appendChild(fs);
  }

  /* ─── Keep persistent nav/footer links valid across barba transitions ───
     The nav and footer live OUTSIDE [data-barba="container"], so barba never
     replaces them — which is what makes them persist smoothly. But their hrefs
     are document-relative and were prefixed once, for the depth of the page that
     first loaded. The block above then deletes both slot IDs, so injection can
     never run again.

     Consequence: land on "/", navigate to "/about/", and the nav still says
     "pricing/index.html" — which now resolves to "/about/pricing/index.html".
     25 of 26 nav links 404. Barba's failure path is `window.location.assign`,
     a hard navigation, so the next click produced a full reload instead of a
     transition. That is exactly the "smooth from the homepage, not after"
     asymmetry: at depth 0 the prefix is '' so nothing looked wrong.

     Fix: remember each link's canonical (depth-0) href once, then re-prefix for
     the incoming page's depth on every transition.

     Deliberately anchors only. img src/srcset are NOT touched: those URLs were
     already resolved against the document at inject time, so they stay correct
     forever, and re-setting src on the 32 lazy images would re-trigger fetches
     and flicker the chrome mid-transition. */
  (function retargetChromeLinks() {
    var CANON = 'data-nx-canonical-href';
    var currentDepth = null;

    // Strictly the two injected chrome elements — held by reference, since their
    // IDs are removed above and they survive every transition. Must NOT be a
    // document-wide 'nav, footer' query: a page may author its own <nav>/<footer>
    // inside the barba container, and those hrefs are already correct for that
    // page. Re-prefixing them would break exactly what this fix is meant to protect.
    function scope() {
      var out = [], i;
      var a = navSlot.querySelectorAll('a[href]');
      for (i = 0; i < a.length; i++) { out.push(a[i]); }
      var b = ftrSlot.querySelectorAll('a[href]');
      for (i = 0; i < b.length; i++) { out.push(b[i]); }
      return out;
    }

    // Record the depth-0 form of every chrome link, by removing the prefix that
    // was applied at injection. Runs once, at the depth the page loaded with.
    function capture(depth) {
      var pfx = prefixFor(depth);
      var links = scope();
      for (var i = 0; i < links.length; i++) {
        var a = links[i];
        if (a.hasAttribute(CANON)) { continue; }
        var raw = a.getAttribute('href');
        if (!isRelativeUrl(raw)) { continue; }
        var canon = (pfx && raw.indexOf(pfx) === 0) ? raw.slice(pfx.length) : raw;
        a.setAttribute(CANON, canon);
      }
      currentDepth = depth;
    }

    function applyDepth(depth) {
      if (depth === currentDepth) { return 0; }
      var pfx = prefixFor(depth);
      var links = scope(), n = 0;
      for (var i = 0; i < links.length; i++) {
        var a = links[i];
        var canon = a.getAttribute(CANON);
        if (canon === null) { continue; }
        var next = pfx + canon;
        if (a.getAttribute('href') !== next) { a.setAttribute('href', next); n++; }
      }
      currentDepth = depth;
      return n;
    }

    // Authoritative: every page carries data-depth on its nav slot, and barba
    // hands us the incoming page's raw HTML.
    function depthFromHtml(html) {
      if (!html) { return null; }
      var m = /id="nx-nav-slot"[^>]*data-depth="(\d+)"/.exec(html);
      if (!m) { m = /data-depth="(\d+)"[^>]*id="nx-nav-slot"/.exec(html); }
      return m ? parseInt(m[1], 10) : null;
    }

    // Fallback: count path segments relative to the site root, which we derive
    // from the depth the first page declared. Handles sub-directory hosting.
    var rootSegs = null;
    function dirSegs(pathname) {
      var segs = pathname.split('/').filter(Boolean);
      // drop a trailing filename (anything containing a dot, e.g. index.html)
      if (segs.length && segs[segs.length - 1].indexOf('.') !== -1) { segs.pop(); }
      return segs;
    }
    function depthFromUrl(url) {
      if (rootSegs === null) { return null; }
      try {
        var p = new URL(url, window.location.href).pathname;
        var d = dirSegs(p).length - rootSegs;
        return d >= 0 ? d : null;
      } catch (e) { return null; }
    }

    function sync(data) {
      var d = depthFromHtml(data && data.next && data.next.html);
      if (d === null) {
        d = depthFromUrl((data && data.next && data.next.url && data.next.url.href) || window.location.href);
      }
      if (d === null) { return; }
      applyDepth(d);
    }

    function start() {
      if (!navSlot || !ftrSlot) { return; }
      var d0 = parseInt(navSlot.getAttribute('data-depth') || '0', 10);
      rootSegs = dirSegs(window.location.pathname).length - d0;
      if (rootSegs < 0) { rootSegs = 0; }
      capture(d0);

      (function reg() {
        if (window.barba && window.barba.hooks) {
          // beforeEnter: links are corrected before the new page is interactive.
          barba.hooks.beforeEnter(sync);
          // afterEnter too — idempotent (applyDepth no-ops when depth matches),
          // and covers any hook-ordering surprise.
          barba.hooks.afterEnter(sync);
        } else {
          setTimeout(reg, 200);
        }
      })();
    }

    start();
  })();

  // Override template CSS that conflicts with GSAP nav animations
  // The template hides .mega-nav__bar-inner with display:none on mobile,
  // which breaks GSAP's ability to animate visibility for the mobile drawer
  (function fixNavCSS(){
    var st = document.createElement('style');
    st.textContent =
      '.mega-nav__bg { pointer-events: none; }' +
      '@media (max-width: 991px) { ' +
        '.mega-nav__bar-inner { display: flex !important; flex-direction: column; } ' +
        '.mega-nav__burger { display: flex !important; } ' +
        '.mega-nav__bar-list { flex-direction: column; width: 100%; } ' +
        '.mega-nav__bar-list.is--actions { flex-direction: column; width: 100%; padding: var(--_sizes---padding-global, 2.5rem); border-top: 1px solid var(--shade--5, rgba(0,0,0,0.05)); background-color: rgba(255,255,255,0.8); margin-top: auto; } ' +
      '}';
    document.head.appendChild(st);
  })();

  /* ─── Keep the barba container ABOVE the footer ───────────────────────
     The barba wrapper is <body>, and barba appends every incoming
     [data-barba="container"] with wrapper.appendChild() — i.e. to the END
     of <body>, AFTER the persistent <footer> (and the script tags). The
     enter animation masks this by holding the new container position:fixed,
     but the moment those props are cleared at "pageReady" the new <main>
     renders at its true DOM position: below the footer. Symptom: after any
     successful barba transition the footer sits above the page content.
     Hard loads are unaffected (static HTML order is correct), which is why
     it only happens "sometimes".

     Fix: on beforeEnter — while the container is still fixed and invisible
     (autoAlpha 0, so the move can't flicker or restart any media) — put it
     back where the static HTML has it: immediately before the footer slot.
     Guarded so it's a no-op when the container is already in place (e.g.
     the `once` first-load pass, or if a future barba version changes its
     insertion point). */
  (function keepContainerBeforeFooter() {
    function reorder(data) {
      var c = data && data.next && data.next.container;
      if (!c || !ftrSlot || !ftrSlot.parentNode) { return; }
      if (c.nextElementSibling === ftrSlot) { return; } // already in place
      ftrSlot.parentNode.insertBefore(c, ftrSlot);
    }
    function reg() {
      if (window.barba && window.barba.hooks) {
        barba.hooks.beforeEnter(reorder);
        // afterEnter too, as a safety net; the guard above makes it a
        // no-op whenever beforeEnter already did the move.
        barba.hooks.afterEnter(reorder);
      } else {
        setTimeout(reg, 200);
      }
    }
    if (ftrSlot) { reg(); }
  })();

  /* ─── Stabilize the backdrop during barba transitions ──────────────────
     The leave animation removes the old <main> the moment its fade completes,
     while the incoming <main> stays position:fixed until "pageReady". For that
     window the in-flow document is only the fixed nav + the footer, which
     produces three stacked artifacts on every animated transition:
       1. the footer leaps to the top of the page and shows through the
          incoming container while it is still fading in from autoAlpha 0
          (severity varies with page height — the "inconsistent" feel);
       2. any scroll offset is clamped against the collapsed document,
          jolting the backdrop mid-fade;
       3. the collapsed document is often shorter than the viewport, so the
          scrollbar vanishes and the whole layout shifts ~15px wider, then
          shifts back — the left-right "jar".
     All three share one root cause: the document collapses mid-transition.

     Fix: freeze the document's height for the duration of the transition and
     keep the footer invisible so nothing shows through the cross-fade. The
     hooks are transition-only (barba does not fire `before`/`afterEnter`
     around `once`), so first paint is untouched. Registration order puts this
     afterEnter AFTER the animation bundle's own (which runs Lenis resize +
     ScrollTrigger.refresh while the freeze is still applied), so we refresh
     ScrollTrigger once more after releasing — measurements then reflect the
     true page height. */
  (function stabilizeTransitionBackdrop() {
    function freeze() {
      document.body.style.minHeight = document.documentElement.scrollHeight + 'px';
      if (ftrSlot) { ftrSlot.style.visibility = 'hidden'; }
    }
    function release() {
      document.body.style.minHeight = '';
      if (ftrSlot) { ftrSlot.style.visibility = ''; }
      if (window.ScrollTrigger) {
        try { window.ScrollTrigger.refresh(); } catch (e) { /* non-fatal */ }
      }
    }
    function reg() {
      if (window.barba && window.barba.hooks) {
        barba.hooks.before(freeze);
        barba.hooks.afterEnter(release);
      } else {
        setTimeout(reg, 200);
      }
    }
    reg();
  })();

  // Reset nav state on barba page transitions
  (function navReset() {
    function reset() {
      var w = document.querySelector('[data-menu-wrap]');
      if (w) { w.setAttribute('data-menu-open', 'false'); }
      document.body.style.overflow = '';
    }
    function reg() {
      if (window.barba && window.barba.hooks) {
        barba.hooks.beforeEnter(reset);
      } else {
        setTimeout(reg, 200);
      }
    }
    reg();
  })();

  // About page content reveal — make nx-reveal elements visible immediately
  // Disable CSS transitions to avoid "squeeze" artifacts from 0.6s transition
  (function revealAboutContent(){
    if (document.querySelector('.nx-reveal')) {
      window.scrollTo(0, 0);
      if ('scrollRestoration' in history) { history.scrollRestoration = 'manual'; }
      document.querySelectorAll('.nx-reveal').forEach(function(el) {
        el.style.transition = 'none';
        el.style.opacity = '1';
        el.style.transform = 'none';
        el.style.visibility = 'visible';
      });
      document.querySelectorAll('.nx-reveal-child').forEach(function(el) {
        el.style.transition = 'none';
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      document.querySelectorAll('.nx-reveal-child > *').forEach(function(el) {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
    }
  })();

  // Favicon fix — persists across barba page transitions
  // Uses data URIs to bypass all path/resolution issues
  (function fixFavicon(){
    var ICON = 'https://res.cloudinary.com/dden4hawr/image/upload/v1785310582/nexusos-favicon_ntwi0q.png';
    var WEBCLIP = 'https://res.cloudinary.com/dden4hawr/image/upload/v1785310582/nexusos-webclip_oyurwb.png';
    function update(){
      var head = document.head;
      // Remove ALL existing favicon and apple-touch-icon links
      var old = head.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]');
      for (var i = old.length - 1; i >= 0; i--) {
        old[i].parentNode.removeChild(old[i]);
      }
      // Add path-independent data URI favicon
      var icon = document.createElement('link');
      icon.rel = 'icon';
      icon.type = 'image/png';
      icon.sizes = '32x32';
      icon.href = ICON;
      head.appendChild(icon);
      // Add apple-touch-icon for mobile bookmarks
      var webclip = document.createElement('link');
      webclip.rel = 'apple-touch-icon';
      webclip.href = WEBCLIP;
      head.appendChild(webclip);
    }
    update();
    function tryRegister(){
      if (window.barba && window.barba.hooks) {
        barba.hooks.beforeEnter(update);
        barba.hooks.afterEnter(update);
      } else {
        setTimeout(tryRegister, 200);
      }
    }
    tryRegister();
  })();
})();
