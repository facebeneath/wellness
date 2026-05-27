(function () {
  function setDynamicViewportUnit() {
    var vh = window.innerHeight * 0.01;
    document.documentElement.style.setProperty("--parallax-vh", vh + "px");
  }

  setDynamicViewportUnit();

  var sections = Array.prototype.slice.call(
    document.querySelectorAll(".parallax-section"),
  );
  if (!sections.length) return;

  var reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  var supportsSticky =
    !!window.CSS &&
    (window.CSS.supports("position", "sticky") ||
      window.CSS.supports("position", "-webkit-sticky"));
  var supportsFixedAttachment =
    !!window.CSS && window.CSS.supports("background-attachment", "fixed");
  var ua = navigator.userAgent || "";
  var isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var unsupportedFixedScene =
    !supportsSticky || !supportsFixedAttachment || isIOS;

  var contentItems = Array.prototype.slice.call(
    document.querySelectorAll(".parallax-content"),
  );

  if ("IntersectionObserver" in window) {
    var sectionObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          entry.target.classList.toggle("is-active", entry.isIntersecting);
        });
      },
      {
        threshold: 0.2,
        rootMargin: "-10% 0px -10% 0px",
      },
    );

    sections.forEach(function (section) {
      sectionObserver.observe(section);
    });
  } else {
    sections.forEach(function (section) {
      section.classList.add("is-active");
    });
  }

  if ("IntersectionObserver" in window) {
    var contentObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            contentObserver.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.35,
        rootMargin: "0px 0px -10% 0px",
      },
    );

    contentItems.forEach(function (item) {
      contentObserver.observe(item);
    });
  } else {
    contentItems.forEach(function (item) {
      item.classList.add("in-view");
    });
  }

  if (reduceMotion) {
    document.body.classList.add("parallax-fallback-scene");
  }

  if (unsupportedFixedScene) {
    document.body.classList.add("parallax-fallback-scene");
  }

  window.addEventListener("resize", setDynamicViewportUnit, { passive: true });
  window.addEventListener("orientationchange", setDynamicViewportUnit, {
    passive: true,
  });
})();
