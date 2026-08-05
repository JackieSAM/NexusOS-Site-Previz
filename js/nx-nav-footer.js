/**
 * NexusOS Standalone Nav + Footer Interactions
 * Drives the shared header panels and the footer local-link handler.
 * Requires GSAP (gsap core) loaded on the page.
 */
(function () {
  "use strict";

  /* ─── Footer local-link handler ───
     The de/fr/nl/es locales don't exist yet, so these links are inert
     placeholders (href="#"). Clicking one just scrolls back to the top rather
     than navigating to a 404. preventDefault also stops the "#" being appended
     to the URL. Restore real navigation here when the locales ship. */
  function initFooterLinks() {
    document.addEventListener("click", function (e) {
      var link = e.target.closest(".footer_local-link");
      if (link) {
        e.preventDefault();
        e.stopPropagation();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  /* ─── Mega-nav interactions ─── */
  function initNav() {
    var e = document.querySelector(".mega-nav__bg"),
      i = 0,
      t = false,
      c = e
        ? gsap.quickTo(e, "opacity", { duration: 0.35, ease: "power2.out" })
        : function () {};

    if (e) {
      gsap.set(e, { opacity: 0 });
      var u = function () {
        var E = Math.min(
          window.scrollY / (window.innerHeight * 0.1),
          1
        );
        E !== i && (i = E, t || c(i));
      };
      window.addEventListener("scroll", u, { passive: true });
      window.addEventListener("resize", u, { passive: true });
      u();
    }

    var g = {
        show: function () {
          t = true;
          c(1);
        },
        hide: function () {
          t = false;
          c(i);
        },
      },
      f = {
        bgMorph: 0.4,
        contentIn: 0.3,
        contentOut: 0.2,
        stagger: 0.25,
        backdropIn: 0.3,
        backdropOut: 0.2,
        openScale: 0.35,
        closeScale: 0.25,
      },
      h = 120,
      p = 150,
      y = document.querySelector("[data-menu-wrap]"),
      s = document.querySelector("[data-nav-list]"),
      d = document.querySelector("[data-dropdown-wrapper]"),
      n = document.querySelector("[data-dropdown-container]"),
      l = document.querySelector("[data-dropdown-bg]"),
      a = document.querySelector("[data-menu-backdrop]"),
      v = [].concat(
        Array.prototype.slice.call(
          document.querySelectorAll("[data-dropdown-toggle]")
        )
      ),
      k = [].concat(
        Array.prototype.slice.call(
          document.querySelectorAll("[data-nav-content]")
        )
      ),
      S = document.querySelector("[data-burger-toggle]"),
      w = document.querySelector("[data-mobile-back]"),
      m = document.querySelector("[data-menu-logo]"),
      burgerParts = ["top", "mid", "bot"].map(function (u) {
        return document.querySelector("[data-burger-line='" + u + "']");
      }),
      b = burgerParts[0],
      x = burgerParts[1],
      M = burgerParts[2],
      r = {
        isOpen: false,
        activePanel: null,
        activePanelIndex: -1,
        isMobile: window.innerWidth <= 991,
        mobileMenuOpen: false,
        mobilePanelActive: null,
        hoverTimer: null,
        leaveTimer: null,
        tl: null,
        mobileTl: null,
        mobilePanelTl: null,
      };

    var activeNavWrap = null;
    var L = function (u) {
        var scope = activeNavWrap || document;
        return scope.querySelector("[data-nav-content='" + u + "']");
      },
      _ = function (u) {
        var scope = activeNavWrap || document;
        return scope.querySelector("[data-dropdown-toggle='" + u + "']");
      },
      G = function (u) {
        return u.querySelectorAll("[data-menu-fade]");
      },
      I = function () {
        return s.querySelectorAll("[data-nav-list-item]");
      },
      V = function (u) {
        return v.indexOf(_(u));
      },
      Z = function (u) {
        return u <= 1 ? 0 : { amount: f.stagger };
      };

    function oe() {
      clearTimeout(r.hoverTimer);
      clearTimeout(r.leaveTimer);
      r.hoverTimer = r.leaveTimer = null;
    }

    function be(u) {
      r[u] && (r[u].kill(), (r[u] = null));
    }

    function D() {
      be("tl");
      gsap.killTweensOf(n);
      gsap.killTweensOf(a);
      k.forEach(function (u) {
        gsap.killTweensOf(u);
        gsap.killTweensOf(G(u));
      });
    }

    function de() {
      be("mobileTl");
      gsap.killTweensOf([s, b, x, M]);
    }

    function ce() {
      be("mobilePanelTl");
      gsap.killTweensOf(I());
      gsap.killTweensOf([w, m]);
      k.forEach(function (u) {
        gsap.killTweensOf(u);
        gsap.killTweensOf(G(u));
      });
    }

    function fe() {
      v.forEach(function (u) {
        u.setAttribute("aria-expanded", "false");
      });
    }

    function me() {
      k.forEach(function (u) {
        gsap.set(u, {
          visibility: "hidden",
          opacity: 0,
          pointerEvents: "none",
          xPercent: 0,
        });
        gsap.set(G(u), { autoAlpha: 0, x: 0, y: 0 });
      });
      gsap.set(n, { height: 0 });
      gsap.set(a, { autoAlpha: 0 });
      y.setAttribute("data-menu-open", "false");
      fe();
    }

    function O() {
      k.forEach(function (u) {
        gsap.set(u, {
          autoAlpha: 0,
          xPercent: 0,
          visibility: "visible",
          pointerEvents: "none",
        });
        gsap.set(G(u), { xPercent: 20, autoAlpha: 0 });
      });
      gsap.set(I(), { xPercent: 0, y: 0, autoAlpha: 1 });
      gsap.set(s, { autoAlpha: 0, x: 0 });
      gsap.set(w, { autoAlpha: 0 });
      gsap.set(m, { autoAlpha: 1 });
      gsap.set(n, { clearProps: "height" });
      gsap.set(a, { autoAlpha: 0 });
    }

    function W(u) {
      var E = L(u);
      if (!E) return 0;
      var q = E.style,
        B = [q.visibility, q.opacity, q.pointerEvents];
      Object.assign(q, {
        visibility: "visible",
        opacity: "0",
        pointerEvents: "none",
      });
      var X = E.getBoundingClientRect().height;
      (q.visibility = B[0]), (q.opacity = B[1]), (q.pointerEvents = B[2]);
      return X;
    }

    function z(u) {
      if (r.isOpen && r.activePanel === u) return;
      if (r.isOpen) return ee(r.activePanel, u);
      var E = W(u);
      if (!E) return;
      D();
      me();
      var q = L(u),
        B = G(q),
        X = _(u);
      r.isOpen = true;
      r.activePanel = u;
      r.activePanelIndex = V(u);
      y.setAttribute("data-menu-open", "true");
      X && X.setAttribute("aria-expanded", "true");
      gsap.set(n, { height: 0 });
      var ue = gsap.timeline();
      r.tl = ue;
      ue.to(a, { autoAlpha: 1, duration: f.backdropIn, ease: "power2.out" }, 0);
      ue.to(n, { height: E, duration: f.openScale, ease: "power3.out" }, 0);
      ue.set(q, { visibility: "visible", opacity: 1, pointerEvents: "auto" }, 0.05);
      B.length &&
        ue.fromTo(
          B,
          { autoAlpha: 0, y: 8 },
          {
            autoAlpha: 1,
            y: 0,
            duration: f.contentIn,
            stagger: Z(B.length),
            ease: "power3.out",
          },
          0.1
        );
    }

    function Q() {
      if (!r.isOpen) return;
      var u = L(r.activePanel),
        E = u ? G(u) : [];
      D();
      var q = gsap.timeline({
        onComplete: function () {
          r.isOpen = false;
          r.activePanel = null;
          r.activePanelIndex = -1;
          r.tl = null;
          me();
          g.hide();
        },
      });
      r.tl = q;
      E.length &&
        q.to(
          E,
          { autoAlpha: 0, y: -4, duration: f.contentOut * 0.7, ease: "power2.in" },
          0
        );
      q.to(n, { height: 0, duration: f.closeScale, ease: "power2.in" }, 0.05);
      q.to(
        a,
        { autoAlpha: 0, duration: f.backdropOut, ease: "power2.out" },
        0
      );
      u &&
        q.set(u, {
          visibility: "hidden",
          opacity: 0,
          pointerEvents: "none",
        });
    }

    function ee(u, E) {
      var q = V(E) > V(u) ? 1 : -1,
        B = L(u),
        X = L(E);
      if (!B || !X) return;
      var ue = G(B),
        ke = G(X),
        Me = W(E);
      if (!Me) return;
      D();
      k.forEach(function (A) {
        gsap.set(A, {
          visibility: "hidden",
          opacity: 0,
          pointerEvents: "none",
          xPercent: 0,
        });
        gsap.set(G(A), { autoAlpha: 0, x: 0, y: 0 });
      });
      gsap.set(B, {
        visibility: "visible",
        opacity: 1,
        pointerEvents: "auto",
        x: 0,
      });
      ue.length && gsap.set(ue, { autoAlpha: 1, x: 0, y: 0 });
      gsap.set(a, { autoAlpha: 1 });
      var _e = _(E);
      r.activePanel = E;
      r.activePanelIndex = V(E);
      fe();
      _e && _e.setAttribute("aria-expanded", "true");
      var Ie = q * -30,
        Oe = q * 30,
        o = gsap.timeline();
      r.tl = o;
      ue.length &&
        o.to(
          ue,
          { autoAlpha: 0, x: Ie, duration: f.contentOut, ease: "power2.in" },
          0
        );
      o.set(B, {
        visibility: "hidden",
        opacity: 0,
        pointerEvents: "none",
        xPercent: 0,
      }, f.contentOut);
      ue.length && o.set(ue, { x: 0 }, f.contentOut);
      o.to(
        n,
        { height: Me, duration: f.bgMorph, ease: "power3.out" },
        0.05
      );
      o.set(X, {
        visibility: "visible",
        opacity: 1,
        pointerEvents: "auto",
        xPercent: 0,
      }, f.contentOut * 0.5);
      ke.length &&
        o.fromTo(
          ke,
          { autoAlpha: 0, x: Oe },
          {
            autoAlpha: 1,
            x: 0,
            duration: f.contentIn,
            stagger: Z(ke.length),
            ease: "power3.out",
          },
          f.contentOut * 0.6
        );
    }

    function pe(u) {
      if (r.isMobile) return;
      var E = u.currentTarget.getAttribute("data-dropdown-toggle");
      if (E) {
        clearTimeout(r.leaveTimer);
        r.leaveTimer = null;
        clearTimeout(r.hoverTimer);
        g.show();
        r.hoverTimer = setTimeout(function () {
          z(E);
        }, r.isOpen ? 0 : h);
      }
    }

    function te() {
      if (r.isMobile) return;
      clearTimeout(r.hoverTimer);
      r.hoverTimer = null;
      r.leaveTimer = setTimeout(function () {
        r.isOpen ? Q() : g.hide();
      }, p);
    }

    function we() {
      if (r.isMobile) return;
      clearTimeout(r.leaveTimer);
      r.leaveTimer = null;
    }

    function Ee() {
      if (r.isMobile) return;
      r.leaveTimer = setTimeout(Q, p);
    }

    function ve(u) {
      if (u.key === "Escape") {
        if (r.isMobile) {
          r.mobilePanelActive ? K() : r.mobileMenuOpen && ae();
          return;
        }
        if (r.isOpen) {
          var E = _(r.activePanel);
          Q();
          E && E.focus();
        }
      }
    }

    function he(u) {
      r.isMobile ||
        !r.isOpen ||
        u.target.closest("[data-menu-wrap]") ||
        Q();
    }

    function C(u) {
      setTimeout(function () {
        var E = L(u);
        if (!E) return;
        var q = E.querySelector("a");
        q && (gsap.set(q, { visibility: "visible" }), q.focus());
      }, 80);
    }

    function F(u) {
      if (r.isMobile) return;
      var E = u.currentTarget.getAttribute("data-dropdown-toggle");
      if (u.key === "Enter" || u.key === " ") {
        u.preventDefault();
        r.isOpen && r.activePanel === E ? Q() : (z(E), C(E));
        return;
      }
      if (
        u.key === "ArrowDown" &&
        (u.preventDefault(), (!r.isOpen || r.activePanel !== E) && z(E), C(E)),
          u.key === "Tab" &&
            !u.shiftKey &&
            r.isOpen &&
            r.activePanel === E
      ) {
        u.preventDefault();
        var q = L(E);
        if (q) {
          var focusTarget = q.querySelector("a");
          focusTarget && focusTarget.focus();
        }
      }
    }

    function J(u) {
      if (r.isMobile || !r.isOpen) return;
      var E = L(r.activePanel);
      if (!E) return;
      var q = [].concat(Array.prototype.slice.call(E.querySelectorAll("a"))),
        B = q.indexOf(document.activeElement);
      if (
        (u.key === "ArrowDown" &&
          (u.preventDefault(), q[(B + 1) % q.length].focus()),
        u.key === "ArrowUp")
      )
        if (
          (u.preventDefault(), B <= 0)
        ) {
          var X = _(r.activePanel);
          X && X.focus();
        } else q[B - 1].focus();
      if (u.key === "Tab" && !u.shiftKey && B === q.length - 1) {
        u.preventDefault();
        var X2 = v.indexOf(_(r.activePanel)),
          ue = X2 < v.length - 1 ? v[X2 + 1] : null;
        Q();
        ue && ue.focus();
      }
      if (u.key === "Tab" && u.shiftKey && B === 0) {
        u.preventDefault();
        var X3 = _(r.activePanel);
        X3 && X3.focus();
      }
    }

    function $(u) {
      var E = gsap.timeline({ defaults: { ease: "power2.inOut" } });
      if (u) {
        E.to(b, { y: "0.3125em", duration: 0.15 }, 0);
        E.to(M, { y: "-0.3125em", duration: 0.15 }, 0);
        E.to(x, { autoAlpha: 0, duration: 0.1 }, 0.1);
        E.to(b, { rotation: 45, duration: 0.2 }, 0.15);
        E.to(M, { rotation: -45, duration: 0.2 }, 0.15);
      } else {
        E.to(b, { rotation: 0, duration: 0.2 }, 0);
        E.to(M, { rotation: 0, duration: 0.2 }, 0);
        E.to(b, { y: 0, duration: 0.15 }, 0.15);
        E.to(M, { y: 0, duration: 0.15 }, 0.15);
        E.to(x, { autoAlpha: 1, duration: 0.1 }, 0.15);
      }
      return E;
    }

    function ne() {
      de();
      r.mobileMenuOpen = true;
      y.setAttribute("data-menu-open", "true");
      S.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      g.show();
      var u = I(),
        E = gsap.timeline();
      r.mobileTl = E;
      E.add($(true), 0);
      E.to(s, { autoAlpha: 1, duration: 0.3, ease: "power2.out" }, 0);
      u.length &&
        E.fromTo(
          u,
          { autoAlpha: 0, y: 12 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.3,
            stagger: 0.04,
            ease: "power3.out",
          },
          0.15
        );
    }

    function ae() {
      var u = r.mobilePanelActive,
        E = u ? L(u) : null;
      de();
      ce();
      y.setAttribute("data-menu-open", "false");
      r.mobileMenuOpen = false;
      r.mobilePanelActive = null;
      S.setAttribute("aria-expanded", "false");
      var q = gsap.timeline({
        onComplete: function () {
          document.body.style.overflow = "";
          r.mobileTl = null;
          O();
          g.hide();
        },
      });
      r.mobileTl = q;
      q.add($(false), 0);
      u &&
        E &&
        (q.to(E, { autoAlpha: 0, duration: 0.3, ease: "power2.inOut" }, 0.05),
        q.to(w, { autoAlpha: 0, duration: 0.2, ease: "power2.in" }, 0.05));
      q.to(s, { autoAlpha: 0, duration: 0.3, ease: "power2.inOut" }, 0.05);
    }

    function se(u) {
      var E = L(u);
      if (!E) return;
      ce();
      r.mobilePanelActive = u;
      var q = I(),
        B = G(E),
        X = gsap.timeline();
      r.mobilePanelTl = X;
      q.length &&
        X.to(q, {
          xPercent: -10,
          autoAlpha: 0,
          duration: 0.35,
          stagger: 0.03,
          ease: "power2.in",
        }, 0);
      X.to(m, { autoAlpha: 0, duration: 0.2, ease: "power2.in" }, 0);
      X.to(w, { autoAlpha: 1, duration: 0.25, ease: "power2.inOut" }, 0.15);
      X.set(E, { autoAlpha: 1, xPercent: 0, pointerEvents: "auto" }, 0.2);
      B.length &&
        X.fromTo(
          B,
          { xPercent: 8, autoAlpha: 0 },
          {
            xPercent: 0,
            autoAlpha: 1,
            duration: 0.3,
            stagger: Z(B.length),
            ease: "power3.out",
          },
          0.25
        );
    }

    function K() {
      if (!r.mobilePanelActive) return;
      var u = L(r.mobilePanelActive);
      if (!u) return;
      ce();
      var E = I(),
        q = G(u),
        B = gsap.timeline({
          onComplete: function () {
            r.mobilePanelActive = null;
            r.mobilePanelTl = null;
          },
        });
      r.mobilePanelTl = B;
      q.length &&
        B.to(u, {
          xPercent: 20,
          autoAlpha: 0,
          duration: 0.3,
          stagger: 0.02,
          ease: "power2.in",
        }, 0);
      B.set(u, { autoAlpha: 0, pointerEvents: "none" }, 0.25);
      B.to(w, { autoAlpha: 0, duration: 0.2, ease: "power2.in" }, 0);
      B.to(m, { autoAlpha: 1, duration: 0.25, ease: "power2.out" }, 0.15);
      E.length &&
        B.fromTo(
          E,
          { xPercent: -20, autoAlpha: 0 },
          {
            xPercent: 0,
            autoAlpha: 1,
            duration: 0.35,
            stagger: 0.03,
            ease: "power3.out",
          },
          0.25
        );
    }

    function ge(u) {
      if (!r.isMobile || !r.mobileMenuOpen) return;
      var E = u.currentTarget.getAttribute("data-dropdown-toggle");
      if (E) {
        u.preventDefault();
        se(E);
      }
    }

    var Y = null,
      re = window.innerWidth;

    function le() {
      var u = window.innerWidth;
      u !== re &&
        ((re = u),
        clearTimeout(Y),
        (Y = setTimeout(function () {
          var E = r.isMobile;
          r.isMobile = window.innerWidth <= 991;
          E &&
            !r.isMobile &&
            (de(),
            ce(),
            gsap.set(s, { clearProps: "all" }),
            gsap.set(I(), { clearProps: "all" }),
            gsap.set(w, { autoAlpha: 0 }),
            gsap.set(m, { clearProps: "all" }),
            gsap.set([b, x, M], {
              rotation: 0,
              y: 0,
              autoAlpha: 1,
            }),
            S.setAttribute("aria-expanded", "false"),
            (r.mobileMenuOpen = false),
            (r.mobilePanelActive = null),
            (document.body.style.overflow = ""),
            me());
          !E &&
            r.isMobile &&
            (D(),
            (r.isOpen = false),
            (r.activePanel = null),
            (r.activePanelIndex = -1),
            oe(),
            y.setAttribute("data-menu-open", "false"),
            fe(),
            O());
        }, 150)));
    }

    /* ─── Bind events ─── */
    v.forEach(function (u) {
      u.addEventListener("mouseenter", pe);
      u.addEventListener("mouseleave", te);
      u.addEventListener("keydown", F);
      u.addEventListener("click", ge);
    });
    d.addEventListener("mouseenter", we);
    d.addEventListener("mouseleave", Ee);
    k.forEach(function (u) {
      u.addEventListener("keydown", J);
    });
    a.addEventListener("click", Q);
    document.addEventListener("keydown", ve);
    document.addEventListener("click", he);
    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-burger-toggle]");
      if (!btn) return;
      if (!r) return;
      S = btn;
      var lines = btn.parentElement.querySelectorAll("[data-burger-line]");
      if (lines.length >= 3) { b = lines[0]; x = lines[1]; M = lines[2]; }
      var wrap = btn.closest("[data-menu-wrap]");
      if (wrap) { y = wrap; activeNavWrap = wrap; }
      var navList = wrap ? wrap.querySelector("[data-nav-list]") : null;
      if (navList) s = navList;
      r.mobileMenuOpen ? ae() : ne();
    });
    document.addEventListener("click", function (e) {
      var toggle = e.target.closest("[data-dropdown-toggle]");
      if (!toggle || !r || !r.isMobile || !r.mobileMenuOpen) return;
      e.preventDefault();
      var wrap = toggle.closest("[data-menu-wrap]");
      if (wrap) {
        activeNavWrap = wrap;
        var nav = wrap.querySelector("[data-nav-list]");
        if (nav) s = nav;
        var back = wrap.querySelector("[data-mobile-back]");
        if (back) w = back;
        var logo = wrap.querySelector("[data-menu-logo]");
        if (logo) m = logo;
      }
      var key = toggle.getAttribute("data-dropdown-toggle");
      if (key) { se(key); }
    });
    document.addEventListener("click", function (e) {
      var back = e.target.closest("[data-mobile-back]");
      if (!back || !r) return;
      var wrap = back.closest("[data-menu-wrap]");
      if (wrap) activeNavWrap = wrap;
      K();
    });
    w.addEventListener("click", K);
    window.addEventListener("resize", le);

    /* ─── Initial state ─── */
    r.isMobile ? O() : me();
  }

  /* ─── Boot: wait for GSAP, then init ─── */
  function boot() {
    if (typeof gsap === "undefined") {
      setTimeout(boot, 50);
      return;
    }
    try {
      initNav();
    } catch (e) {
      console.error("[nx-nav-footer] initNav() FAILED:", e);
    }
    try {
      initFooterLinks();
    } catch (e) {
      console.error("[nx-nav-footer] initFooterLinks() FAILED:", e);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      boot();
    });
  } else {
    boot();
  }
})();
