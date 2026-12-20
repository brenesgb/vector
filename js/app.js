(function () {
  var SPLASH_KEY = "vector-splash-seen";
  var splash = document.getElementById("splash");
  var enterBtn = document.getElementById("splash-enter");
  var main = document.getElementById("main-content");
  var header = document.getElementById("site-header");
  var footer = document.querySelector(".site-footer");
  var navToggle = document.getElementById("nav-toggle");
  var nav = document.getElementById("site-nav");
  var yearEl = document.getElementById("year");

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  function revealSite() {
    if (!splash || !main || !header || !footer) return;

    document.body.classList.remove("splash-active");
    document.body.classList.add("site-revealed");
    splash.classList.add("splash--hidden");
    splash.setAttribute("aria-hidden", "true");

    main.setAttribute("aria-hidden", "false");
    header.removeAttribute("hidden");
    footer.removeAttribute("hidden");

    try {
      sessionStorage.setItem(SPLASH_KEY, "1");
    } catch (_e) {
      /* ignore */
    }
  }

  function showSplash() {
    document.body.classList.add("splash-active");
  }

  function initSplash() {
    var skipSplash = false;
    try {
      skipSplash = sessionStorage.getItem(SPLASH_KEY) === "1";
    } catch (_e) {
      /* ignore */
    }

    if (skipSplash) {
      if (splash) {
        splash.classList.add("splash--hidden");
        splash.setAttribute("aria-hidden", "true");
      }
      document.body.classList.add("site-revealed");
      main.setAttribute("aria-hidden", "false");
      header.removeAttribute("hidden");
      footer.removeAttribute("hidden");
      return;
    }

    showSplash();

    if (enterBtn) {
      enterBtn.addEventListener("click", revealSite);
    }
  }

  function initNav() {
    if (navToggle && nav) {
      navToggle.addEventListener("click", function () {
        var open = nav.classList.toggle("is-open");
        navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }

    document.querySelectorAll('.site-header__nav a[href^="#"]').forEach(function (link) {
      link.addEventListener("click", function () {
        if (nav) nav.classList.remove("is-open");
        if (navToggle) navToggle.setAttribute("aria-expanded", "false");
      });
    });

    var scrollTop = document.querySelector("[data-scroll-top]");
    if (scrollTop) {
      scrollTop.addEventListener("click", function (e) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  initSplash();
  initNav();
})();