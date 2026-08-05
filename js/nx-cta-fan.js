/* ─── Footer CTA icon-fan animation ───────────────────────────────────────────
 *
 * Replaces the container-scoped `at()` in js/nexusos-animations.js for the
 * "Launch your next client engagement today" icon fan, now that the section
 * lives in the persistent footer instead of inside <main>.
 *
 * WHY THIS FILE EXISTS — three separate reasons, all fatal to the old path:
 *
 * 1. SCOPE. `at()` is reached via `Ke(e.next.container)`, which queries inside
 *    the barba container (<main>). The section is now a sibling of <main>, so
 *    that query can never find it again. (This is why the old code needs no
 *    edit: it simply no-ops, and editing that 80KB minified bundle is risky.)
 *
 * 2. LIFETIME. `barba.hooks.afterLeave` runs
 *    `ScrollTrigger.getAll().forEach(t => t.kill())` — it kills every trigger on
 *    the page. The footer is never re-injected (nx-inject.js deletes its slot
 *    IDs after the first run), and the only code that rebuilt triggers was
 *    container-scoped. So a ScrollTrigger living in the footer would be
 *    destroyed by the first navigation and never rebuilt: the fan would animate
 *    once per session, then sit frozen forever. IntersectionObserver is not
 *    ScrollTrigger and is untouched by that purge.
 *
 * 3. THE ACTUAL BUG. Every <section> carried `class="cv-auto"`, i.e.
 *    `content-visibility:auto; contain-intrinsic-size:auto 500px`. While a
 *    section is off-screen the browser SKIPS ITS CONTENTS: descendants are not
 *    laid out, and `getBoundingClientRect()` on them returns zeros. `at()`
 *    derives its whole geometry from those rects, and ScrollTrigger cached
 *    `start:"top 90%"` against a document collapsed to 13 × 500px placeholders.
 *    Both readings were taken while the numbers were meaningless, so the
 *    timeline had already played to completion before the section was ever
 *    scrolled into view. That is exactly the reported symptom: "it animates on
 *    pageload and the user never sees it."
 *
 *    The orphaned `data-refresh-scrolltrigger=""` attribute on `.cta_list` was
 *    the original author's intended remedy — but nothing in the codebase ever
 *    read that attribute, so the refresh never happened.
 *
 * The fix keeps the animation IDENTICAL (same breakpoint constants, same arc
 * math, same back.out(1.4) ease, same centre-outward stagger, same hover pop)
 * and changes only WHEN it fires. Geometry is measured lazily, at the moment
 * the section is about to enter the viewport, so the rects are always real.
 * ────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var SECTION = '.nx-cta-fan';
  var LIST = '.cta_list';
  var ITEM = '.cta_list-item';

  var state = null;   // { list, items, io, placed, played }
  var resizeBound = false;

  function reducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* Breakpoint constants lifted verbatim from at(). Do not "tidy" these —
     the arc only looks right at these exact values. */
  function metrics() {
    var w = window.innerWidth;
    if (w <= 479) { return { maxRotation: 8, arcDrop: 20 }; }
    if (w <= 767) { return { maxRotation: 12, arcDrop: 30 }; }
    if (w <= 991) { return { maxRotation: 15, arcDrop: 38 }; }
    return { maxRotation: 18, arcDrop: 48 };
  }

  /* Per-item geometry, derived from live layout.
     l is the item's normalised position across the row: -1 (far left) → +1.
     pull is how far the item must travel to sit at the list's centre; it is the
     START of the animation, so the icons begin as an overlapping stack and
     spread out to their natural flex positions (x:0) as the timeline runs.
     Mirrors at() exactly: from {x: pull, rotation: rot*0.25, y: drop*0.25}
     to {x: 0, rotation: rot, y: drop}. */
  function geometry(list, items) {
    var m = metrics();
    var lr = list.getBoundingClientRect();
    var cx = lr.left + lr.width / 2;
    var n = items.length;
    var half = (n - 1) / 2;
    var out = [];
    for (var i = 0; i < n; i++) {
      var r = items[i].getBoundingClientRect();
      var l = half > 0 ? (i - half) / half : 0;
      out.push({
        pull: (cx - (r.left + r.width / 2)) * 0.75,
        rotation: l * m.maxRotation,
        y: l * l * m.arcDrop,
        l: l
      });
    }
    return out;
  }

  /* Measurable only when the section is actually laid out. Guards against the
     zero-rect readings that caused the original bug. */
  function measurable(list, items) {
    if (!list || !items.length) { return false; }
    var lr = list.getBoundingClientRect();
    if (!lr.width || !lr.height) { return false; }
    var r0 = items[0].getBoundingClientRect();
    return !!(r0.width && r0.height);
  }

  /* Resting state: the finished fan (x:0 = natural flex position, full
     rotation and arc drop). Used for reduced-motion and after a resize
     re-measure. at() never touches opacity, so neither do we: the icons are
     always visible, only their transform moves. */
  function place(list, items) {
    var g = geometry(list, items);
    for (var i = 0; i < items.length; i++) {
      items[i].style.zIndex = i + 1;
      gsap.set(items[i], { x: 0, y: g[i].y, rotation: g[i].rotation, scale: 1 });
    }
  }

  /* Pre-animation state, verbatim from at(): each item pulled toward the list
     centre into an overlapping stack, with rotation and arc drop at 25% of
     target. The tween then releases them outward to x:0. */
  function collapse(list, items) {
    var g = geometry(list, items);
    for (var i = 0; i < items.length; i++) {
      items[i].style.zIndex = i + 1;
      gsap.set(items[i], {
        x: g[i].pull, y: g[i].y * 0.25, rotation: g[i].rotation * 0.25, scale: 1
      });
    }
  }

  function play(list, items) {
    var g = geometry(list, items);
    var tl = gsap.timeline();
    for (var i = 0; i < items.length; i++) {
      tl.to(items[i], {
        x: 0, y: g[i].y, rotation: g[i].rotation,
        duration: 1, ease: 'back.out(1.4)',
        overwrite: 'auto'
      }, Math.abs(g[i].l) * 0.12);   // centre icons lead, edges follow
    }
    return tl;
  }

  /* Hover pop. Bound once per element, ever — a data flag survives re-arming so
     repeated barba navigations cannot stack duplicate listeners. */
  function bindHover(items) {
    for (var i = 0; i < items.length; i++) {
      (function (el) {
        if (el.getAttribute('data-nx-fan-hover') === '1') { return; }
        el.setAttribute('data-nx-fan-hover', '1');
        el.addEventListener('mouseenter', function () {
          gsap.to(el, { scale: 1.2, duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
        });
        el.addEventListener('mouseleave', function () {
          gsap.to(el, { scale: 1, duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
        });
      })(items[i]);
    }
  }

  function teardown() {
    if (state && state.io) { state.io.disconnect(); state.io = null; }
  }

  function init() {
    if (typeof window.gsap === 'undefined') { return false; }

    var section = document.querySelector(SECTION);
    if (!section) { return true; }           // page genuinely has no fan
    var list = section.querySelector(LIST);
    if (!list) { return true; }
    var items = Array.prototype.slice.call(list.querySelectorAll(ITEM));
    if (!items.length) { return true; }

    teardown();
    state = { list: list, items: items, io: null, placed: false, played: false };

    bindHover(items);

    if (reducedMotion()) {                   // honour the OS setting: no motion
      if (measurable(list, items)) { place(list, items); }
      state.placed = true; state.played = true;
      return true;
    }

    // Arm the from-state as soon as it is safe to measure. If the section is
    // still inside a skipped subtree the rects are zeros, so we defer and let
    // the observer's pre-roll margin handle it instead of baking in bad numbers.
    if (measurable(list, items)) {
      collapse(list, items);
      state.placed = true;
    }

    /* rootMargin fires the callback ~10% of the viewport BEFORE the section
       edge appears, so the from-state can be applied (if it wasn't already) and
       the timeline can start on a frame the user has not seen yet. This is the
       viewport-entry trigger the user asked for — and, unlike the old
       ScrollTrigger, it reads real geometry at reveal time rather than a value
       cached during page boot. */
    state.io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (!entries[i].isIntersecting) { continue; }
        if (state.played) { teardown(); return; }
        if (!measurable(list, items)) { return; }   // wait for a usable frame
        if (!state.placed) { collapse(list, items); state.placed = true; }
        state.played = true;
        // Next frame: guarantees the from-state is committed before the tween,
        // so the fan always animates out of the stack instead of snapping.
        requestAnimationFrame(function () { play(list, items); });
        teardown();
        return;
      }
    }, { root: null, rootMargin: '0px 0px -10% 0px', threshold: 0.01 });

    state.io.observe(section);

    if (!resizeBound) {
      resizeBound = true;
      var t = null;
      window.addEventListener('resize', function () {
        window.clearTimeout(t);
        t = window.setTimeout(function () {
          if (!state || !state.list) { return; }
          // Re-derive geometry for the new breakpoint. Only meaningful once the
          // fan has settled; mid-flight tweens own the transforms themselves.
          if (state.played && measurable(state.list, state.items) && !reducedMotion()) {
            place(state.list, state.items);
          }
        }, 150);
      });
    }

    return true;
  }

  /* GSAP loads deferred; nx-inject.js runs earlier, without defer. Retry until
     it appears, then stop — same pattern as navReset()/fixFavicon(). */
  function boot() {
    var tries = 0;
    (function attempt() {
      if (init()) { return; }
      if (++tries < 80) { window.setTimeout(attempt, 100); }
    })();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  /* The footer persists across barba transitions, so nothing would otherwise
     re-arm the fan. Re-running on afterEnter resets it to the from-state and
     re-observes, so the animation greets the user on every page — which is the
     behaviour they liked on the homepage. Idempotent: teardown() first. */
  (function registerBarba() {
    var tries = 0;
    (function reg() {
      if (window.barba && window.barba.hooks) {
        barba.hooks.afterEnter(function () {
          if (state) { state.played = false; state.placed = false; }
          boot();
        });
        return;
      }
      if (++tries < 60) { window.setTimeout(reg, 200); }
    })();
  })();
})();
