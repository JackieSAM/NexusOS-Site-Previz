(function() {
  'use strict';
  window.scrollTo(0, 0);
  if ('scrollRestoration' in history) { history.scrollRestoration = 'manual'; }

  var reveals = document.querySelectorAll('.nx-reveal');
  var childs = document.querySelectorAll('.nx-reveal-child');
  var childItems = document.querySelectorAll('.nx-reveal-child > *');

  // Immediately make content visible — disable CSS transition to avoid
  // the 0.6s CSS transition on .nx-reveal creating a "squeeze" artifact
  reveals.forEach(function(el) {
    el.style.transition = 'none';
    el.style.opacity = '1';
    el.style.transform = 'none';
    el.style.visibility = 'visible';
  });
  childs.forEach(function(el) {
    el.style.transition = 'none';
    el.style.opacity = '1';
    el.style.transform = 'none';
  });
  childItems.forEach(function(el) {
    el.style.opacity = '1';
    el.style.transform = 'none';
  });

  // If GSAP is available, add scroll-triggered y-position animation only.
  // Do NOT touch opacity (content stays visible from reveal above).
  function setupGSAP(r, c) {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;
    gsap.registerPlugin(ScrollTrigger);
    r.forEach(function(el) {
      el.style.transform = '';
      gsap.fromTo(el, { y: 40 }, { y: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    });
    c.forEach(function(el) {
      el.style.transform = '';
      gsap.fromTo(el.children, { y: 30 }, { y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    });
  }
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    setupGSAP(reveals, childs);
  } else {
    document.addEventListener('DOMContentLoaded', function() { setupGSAP(reveals, childs); });
  }

  // Nav setup
  var nav = document.querySelector('.mega-nav');
  if (nav) { window.addEventListener('scroll', function() { nav.classList.toggle('is-scrolled', window.scrollY > 20); }, { passive: true }); }
  var mobileLinks = document.querySelectorAll('.mega-nav__mobile-overlay a');
  mobileLinks.forEach(function(link) {
    link.addEventListener('click', function() {
      var navEl = document.querySelector('.mega-nav');
      if (navEl) { navEl.setAttribute('data-menu-open', 'false'); var btn = navEl.querySelector('.mega-nav__hamburger'); if (btn) btn.setAttribute('aria-expanded', 'false'); }
    });
  });
})();
