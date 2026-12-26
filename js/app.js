(function () {
  /**
   * Hero → corner logo: Lenis + ScrollTrigger scrub (no pin — About scrolls in with the logo).
   */
  var MOTION = {
    /** Horizontal inset from each edge for the hero logo (px) */
    HERO_SIDE_PAD: 20,
    CORNER_WIDTH: 180,
    CORNER_X: 24,
    /** Logo vertical center on splash, as fraction of viewport height (lower = higher on screen) */
    HERO_LOGO_CENTER_Y: 0.36,
    /** Lower = animation follows scroll more tightly (less “one flick = done”) */
    SCRUB: 0.4,
  };

  var brandLogo = document.getElementById("brand-logo");
  var hero = document.querySelector(".hero");
  var introSection = document.getElementById("intro");
  var isHome = document.body.classList.contains("page-home");
  var header = document.getElementById("site-header");
  var heroFooter = document.querySelector(".hero__footer");
  var logoImg = brandLogo && brandLogo.querySelector("img");
  var navToggle = document.getElementById("nav-toggle");
  var nav = document.getElementById("site-nav");
  var yearEl = document.getElementById("year");
  var lenis = null;
  var gsapCtx = null;
  var aboutGsapCtx = null;
  var aboutResizeTimer = null;
  var resizeTimer = null;

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  function logoAspect() {
    if (logoImg && logoImg.naturalWidth > 0) {
      return logoImg.naturalHeight / logoImg.naturalWidth;
    }
    return 0.43;
  }

  function viewportWidth() {
    return document.documentElement.clientWidth;
  }

  function viewportHeight() {
    return window.innerHeight;
  }

  function heroWidth() {
    var vw = viewportWidth();
    return Math.max(0, vw - MOTION.HERO_SIDE_PAD * 2);
  }

  function cornerWidth() {
    return Math.min(MOTION.CORNER_WIDTH, viewportWidth() * 0.28);
  }

  /** Vertically center the corner logo with the fixed header bar */
  function heroLogoCenterY(logoH) {
    return viewportHeight() * MOTION.HERO_LOGO_CENTER_Y - logoH / 2;
  }

  var introMeasureCanvas = null;

  function measureTextWidth(text, font) {
    if (!introMeasureCanvas) {
      introMeasureCanvas = document.createElement("canvas");
    }
    var ctx = introMeasureCanvas.getContext("2d");
    if (!ctx) return 0;
    ctx.font = font;
    return ctx.measureText(text).width;
  }

  function setIntroLineIndents(introText) {
    if (!introText) return;
    var lines = introText.querySelectorAll(".intro-statement__line");
    if (lines.length < 4) return;

    var line2 = lines[1];
    var font =
      getComputedStyle(line2).font ||
      getComputedStyle(line2).fontWeight +
        " " +
        getComputedStyle(line2).fontSize +
        " " +
        getComputedStyle(line2).fontFamily;

    var text2 = line2.textContent.trim();
    var dancersIdx = text2.indexOf("dancers");
    if (dancersIdx < 0) return;

    var prefixBeforeA = text2.slice(0, dancersIdx + 1);
    var indent1 = measureTextWidth(prefixBeforeA, font);
    var text3 = lines[2].textContent.trim();
    var audWord = "audiences";
    var audIdx = text3.indexOf(audWord);
    var dInAudiences = audIdx >= 0 ? audIdx + 2 : text3.indexOf("d");
    var prefixBeforeD = dInAudiences >= 0 ? text3.slice(0, dInAudiences) : "";
    var indent2 = indent1 + measureTextWidth(prefixBeforeD, font);

    introText.style.setProperty("--intro-indent-1", String(indent1) + "px");
    introText.style.setProperty("--intro-indent-2", String(indent2) + "px");
  }

  /**
   * Opacity from each line’s screen position: lines brighten as their bottom edge
   * crosses a band near the viewport bottom, so lower lines stay softer while
   * upper lines (already above the band) read brighter.
   */
  function applyIntroRevealFromBottom(introLines) {
    if (!introLines.length || typeof gsap === "undefined") return;

    var vh = viewportHeight();
    var anchorY = vh * 0.74;
    var fadeSpan = Math.max(140, vh * 0.28);
    var baseOpacity = 0.2;
    var lastIndex = introLines.length - 1;

    introLines.forEach(function (line, i) {
      var lineBottom = line.getBoundingClientRect().bottom;
      var progress = gsap.utils.clamp(0, 1, (anchorY - lineBottom) / fadeSpan);
      var full = i === lastIndex ? 0.93 : 1;
      var opacity = gsap.utils.interpolate(baseOpacity, full, progress);
      gsap.set(line, { opacity: opacity });
    });
  }

  function initIntroLineReveal(introLines) {
    if (!introLines.length || !introSection || typeof ScrollTrigger === "undefined") {
      return;
    }

    var update = function () {
      applyIntroRevealFromBottom(introLines);
    };

    ScrollTrigger.create({
      trigger: introSection,
      start: "top bottom",
      end: "bottom top",
      scrub: 0.35,
      onUpdate: update,
      onRefresh: update,
      invalidateOnRefresh: true,
    });

    update();
  }

  function syncIntroLayout(introText) {
    if (!introText || !introSection) return;

    introText.style.fontSize = "";
    var availH = introSection.clientHeight - 8;
    var availW = introSection.clientWidth;
    var lines = introText.querySelectorAll(".intro-statement__line");
    var size = parseFloat(getComputedStyle(introText).fontSize);
    var minSize = 12;

    while (size >= minSize) {
      introText.style.fontSize = size + "px";
      setIntroLineIndents(introText);

      var fitsHeight = introText.scrollHeight <= availH;
      var fitsWidth = true;
      lines.forEach(function (line) {
        if (line.scrollWidth > availW + 1) {
          fitsWidth = false;
        }
      });

      if (fitsHeight && fitsWidth) {
        return;
      }
      size -= 0.5;
    }
  }

  function cornerLogoY(cornerW) {
    var aspect = logoAspect();
    var logoH = cornerW * aspect;
    var headerH =
      (header && header.offsetHeight) ||
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) ||
      72;
    return Math.max(6, (headerH - logoH) / 2);
  }

  function initLenis() {
    if (typeof Lenis === "undefined") return;

    lenis = new Lenis({
      lerp: 0.08,
      smoothWheel: true,
      wheelMultiplier: 0.75,
    });

    if (typeof ScrollTrigger !== "undefined") {
      lenis.on("scroll", ScrollTrigger.update);
    }

    if (typeof gsap !== "undefined") {
      gsap.ticker.add(function (time) {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    } else {
      function lenisRaf(time) {
        lenis.raf(time);
        requestAnimationFrame(lenisRaf);
      }
      requestAnimationFrame(lenisRaf);
    }

    document.documentElement.classList.add("lenis");
  }

  function destroyMotion() {
    if (gsapCtx) {
      gsapCtx.revert();
      gsapCtx = null;
    }
  }

  function applyReducedMotion() {
    var cw = cornerWidth();
    if (typeof gsap !== "undefined") {
      gsap.set(brandLogo, {
        width: cw,
        x: MOTION.CORNER_X,
        y: cornerLogoY(cw),
        clearProps: "transform",
      });
      gsap.set(header, { opacity: 1 });
      if (heroFooter) gsap.set(heroFooter, { opacity: 0 });
    } else {
      brandLogo.style.width = cw + "px";
    }
    document.body.classList.add("is-scrolled", "nav-ready");
    document.documentElement.style.setProperty("--corner-logo-width", cw + "px");
    if (introSection) {
      var introTextRm = introSection.querySelector(".intro-statement__text");
      if (introTextRm) {
        syncIntroLayout(introTextRm);
        var introLinesRm = introTextRm.querySelectorAll(".intro-statement__line");
        introLinesRm.forEach(function (line) {
          line.style.opacity = "";
          line.style.transform = "";
          line.style.filter = "";
        });
      }
    }
  }

  function buildHeroMotion() {
    if (
      !brandLogo ||
      !hero ||
      !introSection ||
      typeof gsap === "undefined" ||
      typeof ScrollTrigger === "undefined"
    ) {
      return;
    }

    destroyMotion();
    gsap.registerPlugin(ScrollTrigger);

    var vw = viewportWidth();
    var vh = viewportHeight();
    var hw = heroWidth();
    var aspect = logoAspect();
    var hh = hw * aspect;
    var cw = cornerWidth();
    var cornerY = cornerLogoY(cw);

    gsap.set(brandLogo, {
      width: hw,
      x: vw / 2 - hw / 2,
      y: heroLogoCenterY(hh),
      force3D: true,
    });

    gsap.set(header, { opacity: 0 });
    document.body.classList.remove("is-scrolled", "nav-ready");

    if (heroFooter) {
      gsap.set(heroFooter, { opacity: 1 });
    }

    gsapCtx = gsap.context(function () {
      var introText = introSection.querySelector(".intro-statement__text");

      var tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: hero,
          start: "top top",
          endTrigger: introSection,
          end: "top 22%",
          scrub: MOTION.SCRUB,
          invalidateOnRefresh: true,
          onUpdate: function (self) {
            var p = self.progress;
            document.documentElement.style.setProperty("--logo-progress", String(p));
            document.documentElement.style.setProperty("--corner-logo-width", cw + "px");

            if (p > 0.72) {
              document.body.classList.add("is-scrolled");
            } else {
              document.body.classList.remove("is-scrolled");
            }
            if (p > 0.58) {
              document.body.classList.add("nav-ready");
            } else {
              document.body.classList.remove("nav-ready");
            }
          },
        },
      });

      tl.to(
        brandLogo,
        {
          width: cw,
          x: MOTION.CORNER_X,
          y: cornerY,
          ease: "power2.inOut",
          duration: 1,
        },
        0
      );

      if (heroFooter) {
        tl.to(heroFooter, { opacity: 0, ease: "power1.out", duration: 0.3 }, 0);
      }

      if (introText) {
        var introLines = introText.querySelectorAll(".intro-statement__line");
        syncIntroLayout(introText);

        if (introLines.length) {
          gsap.set(introLines, { opacity: 0.2, y: 0 });
          initIntroLineReveal(introLines);
        }
      }

      tl.to(
        header,
        {
          opacity: 1,
          ease: "power2.out",
          duration: 0.35,
        },
        0.45
      );
    }, hero);
  }

  function setPresMarqueeDuration(track) {
    var half = track.scrollWidth / 2;
    var pxPerSec = 24;
    var seconds = Math.max(90, half / pxPerSec);
    track.style.setProperty("--marquee-duration", String(seconds) + "s");
  }

  function loadWorksHubVideo(video) {
    if (!video || video.dataset.loaded === "true") return;
    var src = video.getAttribute("data-src");
    if (!src) return;
    video.src = src;
    video.dataset.loaded = "true";
  }

  function initWorksHubHoverVideos() {
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    document.querySelectorAll("[data-works-video]").forEach(function (tile) {
      var video = tile.querySelector(".works-hub__tile-video");
      var videoWrap = tile.querySelector(".works-hub__tile-video-wrap");
      if (!video) return;

      function revealVideo() {
        tile.classList.remove("works-hub__tile--video-closing");
        tile.classList.remove("works-hub__tile--video-reveal");
        if (videoWrap) {
          void videoWrap.offsetWidth;
        }
        tile.classList.add("works-hub__tile--video-reveal");
        loadWorksHubVideo(video);
        var playPromise = video.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(function () {});
        }
      }

      function hideVideo() {
        tile.classList.remove("works-hub__tile--video-reveal");
        if (reduceMotion) {
          video.pause();
          video.currentTime = 0;
          return;
        }
        tile.classList.add("works-hub__tile--video-closing");
        video.pause();
        video.currentTime = 0;
      }

      if (videoWrap && !reduceMotion) {
        videoWrap.addEventListener("animationend", function (e) {
          if (e.animationName === "works-hub-video-wrap-up") {
            tile.classList.remove("works-hub__tile--video-closing");
          }
        });
      }

      tile.addEventListener("mouseenter", revealVideo);
      tile.addEventListener("mouseleave", hideVideo);
      tile.addEventListener("focusin", revealVideo);
      tile.addEventListener("focusout", function (e) {
        if (!tile.contains(e.relatedTarget)) hideVideo();
      });
    });
  }

  function initPresCarousels() {
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var MARQUEE_MIN_ITEMS = 4;

    document
      .querySelectorAll(".work-entry__presentations, .about-tours__presentations")
      .forEach(function (section) {
      var list = section.querySelector(".work-pres-list");
      if (!list || section.querySelector(".work-pres-carousel")) return;

      var itemCount = list.querySelectorAll(".work-pres-list__item").length;
      section.setAttribute("data-pres-count", String(itemCount));

      list.classList.add("work-pres-list--horizontal");

      var carousel = document.createElement("div");
      carousel.className = "work-pres-carousel";
      carousel.setAttribute("tabindex", "0");

      var track = document.createElement("div");
      track.className = "work-pres-carousel__track";

      section.appendChild(carousel);
      carousel.appendChild(track);
      track.appendChild(list);

      var useStatic = reduceMotion || itemCount < MARQUEE_MIN_ITEMS;
      if (useStatic) {
        carousel.classList.add("work-pres-carousel--static", "work-pres-carousel--align-start");
        if (itemCount < MARQUEE_MIN_ITEMS) {
          carousel.classList.add("work-pres-carousel--few");
          carousel.removeAttribute("tabindex");
        }
        return;
      }

      carousel.classList.add("work-pres-carousel--marquee");

      var clone = list.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      track.appendChild(clone);
      setPresMarqueeDuration(track);

      window.addEventListener("resize", function () {
        setPresMarqueeDuration(track);
      });
    });
  }

  function destroyAboutMotion() {
    if (aboutGsapCtx) {
      aboutGsapCtx.revert();
      aboutGsapCtx = null;
    }
  }

  function initAboutHeroVideo() {
    var hero = document.getElementById("about-hero");
    if (!hero) return;

    var video = hero.querySelector(".about-hero__video");
    var soundBtn = document.getElementById("about-hero-sound");

    function ensurePlay() {
      if (!video) return;
      var playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(function () {});
      }
    }

    if (video) {
      ensurePlay();
      video.addEventListener("loadeddata", ensurePlay);
      document.addEventListener("visibilitychange", function () {
        if (!document.hidden) ensurePlay();
      });
    }

    if (soundBtn && video) {
      soundBtn.addEventListener("click", function () {
        var soundOn = soundBtn.getAttribute("aria-pressed") !== "true";
        soundBtn.setAttribute("aria-pressed", soundOn ? "true" : "false");
        soundBtn.setAttribute(
          "aria-label",
          soundOn ? "Mute intro video" : "Unmute intro video"
        );
        video.muted = !soundOn;
        ensurePlay();
      });
    }
  }

  function initAboutScrollMotion() {
    var aboutArticle = document.querySelector(".about-page");
    var hero = document.getElementById("about-hero");
    var cast = document.getElementById("about-cast");
    if (!aboutArticle) return;

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      document.body.classList.add("is-reduced-motion");
      return;
    }

    if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
      return;
    }

    destroyAboutMotion();
    gsap.registerPlugin(ScrollTrigger);

    aboutGsapCtx = gsap.context(function () {
      if (hero) {
        var heroVideo = hero.querySelector(".about-hero__video");
        if (heroVideo) {
          gsap.to(heroVideo, {
            scale: 1.14,
            y: 48,
            ease: "none",
            scrollTrigger: {
              trigger: hero,
              start: "top top",
              end: "bottom top",
              scrub: 0.55,
            },
          });
        }
      }

      if (cast && viewportWidth() >= 720) {
        gsap.fromTo(
          cast.querySelector("img"),
          { scale: 1.08 },
          {
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: cast,
              start: "top 95%",
              end: "center center",
              scrub: 0.5,
            },
          }
        );
      }
    }, aboutArticle);
  }

  function initAboutPage() {
    document.body.classList.add("is-scrolled", "nav-ready");
    document.documentElement.style.setProperty(
      "--corner-logo-width",
      cornerWidth() + "px"
    );
    initLenis();
    initNav();
    initPresCarousels();
    initWorksHubHoverVideos();
    initAboutHeroVideo();
    initAboutScrollMotion();
    initExperienceLeadFloat();

    window.addEventListener("resize", function () {
      clearTimeout(aboutResizeTimer);
      aboutResizeTimer = setTimeout(function () {
        if (typeof ScrollTrigger !== "undefined") {
          destroyAboutMotion();
          initAboutScrollMotion();
          ScrollTrigger.refresh();
        } else {
          destroyAboutMotion();
        }
      }, 220);
    });
  }

  function initMotion() {
    if (!isHome) {
      initAboutPage();
      return;
    }

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion) {
      applyReducedMotion();
      initNav();
      initLogoClick();
      initWorksHubHoverVideos();
      return;
    }

    initLenis();
    buildHeroMotion();

    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        buildHeroMotion();
        ScrollTrigger.refresh();
      }, 200);
    });

    initNav();
    initLogoClick();
    initPresCarousels();
    initWorksHubHoverVideos();
  }

  function getScrollY() {
    if (lenis && typeof lenis.scroll === "number") {
      return lenis.scroll;
    }
    return window.scrollY;
  }

  function initLogoClick() {
    if (!brandLogo || !isHome) return;

    brandLogo.addEventListener("click", function (e) {
      if (getScrollY() < 40) return;
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(0, { duration: 1.35, easing: function (t) {
          return Math.min(1, 1.001 - Math.pow(2, -10 * t));
        }});
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  function initExternalLinks() {
    document
      .querySelectorAll('a[href^="http://"], a[href^="https://"]')
      .forEach(function (link) {
        link.setAttribute("target", "_blank");
        link.setAttribute("rel", "noopener noreferrer");
      });
  }

  var experienceLeadFloatTimer = null;

  function measureExperienceLeadFloatMargin(lead, floated) {
    floated.style.display = "none";
    var fullHeight = lead.scrollHeight;
    floated.style.display = "";
    return Math.max(0, fullHeight - floated.offsetHeight);
  }

  function syncExperienceLeadFloat() {
    var lead = document.querySelector(".experience-page__lead");
    if (!lead) return;
    var floated = lead.querySelector(".experience-rider__download--floated");
    if (!floated) return;

    floated.style.marginTop = "0";
    var marginTop = measureExperienceLeadFloatMargin(lead, floated);
    floated.style.marginTop = marginTop + "px";

    for (var i = 0; i < 2; i++) {
      var next = measureExperienceLeadFloatMargin(lead, floated);
      if (Math.abs(next - marginTop) < 1) break;
      marginTop = next;
      floated.style.marginTop = marginTop + "px";
    }
  }

  function initExperienceLeadFloat() {
    var lead = document.querySelector(".experience-page__lead");
    if (!lead || lead.dataset.leadFloatInit) return;
    lead.dataset.leadFloatInit = "1";

    function scheduleSync() {
      requestAnimationFrame(function () {
        requestAnimationFrame(syncExperienceLeadFloat);
      });
    }

    scheduleSync();

    window.addEventListener("resize", function () {
      clearTimeout(experienceLeadFloatTimer);
      experienceLeadFloatTimer = setTimeout(syncExperienceLeadFloat, 120);
    });

    if (typeof ResizeObserver !== "undefined" && !lead.dataset.leadFloatObserved) {
      lead.dataset.leadFloatObserved = "1";
      var resizeTimer = null;
      var ro = new ResizeObserver(function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(syncExperienceLeadFloat, 80);
      });
      ro.observe(lead);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleSync);
    }
  }

  function initNav() {
    if (navToggle && nav) {
      navToggle.addEventListener("click", function () {
        var open = nav.classList.toggle("is-open");
        navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }

    document.querySelectorAll(".site-header__nav a[href*='#']").forEach(function (link) {
      link.addEventListener("click", function (e) {
        var href = link.getAttribute("href");
        if (!href || href.indexOf("#") === -1) return;

        var hash = href.slice(href.indexOf("#"));
        if (hash === "#") return;

        var target = document.querySelector(hash);
        if (!target) return;

        e.preventDefault();
        if (lenis) {
          lenis.scrollTo(target, { offset: -72, duration: 1.1 });
        } else {
          target.scrollIntoView({ behavior: "smooth" });
        }

        if (nav) nav.classList.remove("is-open");
        if (navToggle) navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  function start() {
    initExternalLinks();
    initMotion();
  }

  if (!logoImg) {
    start();
  } else if (logoImg.complete) {
    start();
  } else {
    logoImg.addEventListener("load", start);
  }
})();