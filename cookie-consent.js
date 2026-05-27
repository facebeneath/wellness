(function () {
  if (window.__wellnessCookieConsentInitialized) return;
  window.__wellnessCookieConsentInitialized = true;

  var STORAGE_KEY = "wellness_cookie_consent_v2";
  var LEGACY_STORAGE_KEY = "wellness_cookie_consent_v1";
  var COOKIE_KEY = "wellness_cookie_consent_v2";
  var LEGACY_COOKIE_KEY = "wellness_cookie_consent_v1";
  var SIMPLE_FLAG_KEY = "wcc_given";
  var COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;
  var GA_MEASUREMENT_ID = "G-F4EZJEZF7R";
  var COOKIE_POLICY_PATH = "cookie-richtlinie.html";
  var BANNER_ANIMATION_MS = 250;

  var bannerElement;
  var modalBackdropElement;
  var analyticsCheckbox;
  var marketingCheckbox;

  function getLastElement(selector) {
    var list = document.querySelectorAll(selector);
    if (!list.length) return null;
    return list[list.length - 1];
  }

  function readNamedCookie(cookieName) {
    var parts = document.cookie ? document.cookie.split(";") : [];
    for (var i = 0; i < parts.length; i += 1) {
      var cookiePart = parts[i].trim();
      if (cookiePart.indexOf(cookieName + "=") !== 0) continue;
      return cookiePart.substring((cookieName + "=").length);
    }
    return null;
  }

  function readConsentCookie(cookieName) {
    var encoded = readNamedCookie(cookieName);
    if (!encoded) return null;

    try {
      var json = decodeURIComponent(encoded);
      var parsed = JSON.parse(json);
      return normalizeConsent(parsed);
    } catch (error) {
      return null;
    }
  }

  function writeConsentCookie(payload) {
    try {
      var encoded = encodeURIComponent(JSON.stringify(payload));
      document.cookie =
        COOKIE_KEY +
        "=" +
        encoded +
        "; path=/; max-age=" +
        COOKIE_MAX_AGE_SECONDS +
        "; samesite=lax";
    } catch (error) {}
  }

  function normalizeConsent(payload) {
    if (!payload || !payload.categories) return null;

    return {
      version: 2,
      decisionMade: true,
      categories: {
        necessary: true,
        analytics: !!payload.categories.analytics,
        marketing: !!payload.categories.marketing,
      },
      updatedAt: payload.updatedAt || new Date().toISOString(),
    };
  }

  function createGtagStub() {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== "function") {
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
    }

    window.gtag("consent", "default", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      wait_for_update: 500,
    });
  }

  function readSimpleFlag() {
    try {
      if (sessionStorage.getItem(SIMPLE_FLAG_KEY) === "1") return true;
    } catch (e) {}

    var parts = document.cookie ? document.cookie.split(";") : [];
    for (var i = 0; i < parts.length; i += 1) {
      var p = parts[i].trim();
      if (p === SIMPLE_FLAG_KEY + "=1") return true;
    }

    try {
      if (localStorage.getItem(SIMPLE_FLAG_KEY) === "1") return true;
    } catch (e) {}

    return false;
  }

  function writeSimpleFlag(consent) {
    try {
      sessionStorage.setItem(SIMPLE_FLAG_KEY, "1");
    } catch (e) {}
    try {
      localStorage.setItem(SIMPLE_FLAG_KEY, "1");
    } catch (e) {}

    document.cookie =
      SIMPLE_FLAG_KEY +
      "=1; path=/; max-age=" +
      COOKIE_MAX_AGE_SECONDS +
      "; samesite=lax";

    var analyticsVal = consent.categories.analytics ? "1" : "0";
    var marketingVal = consent.categories.marketing ? "1" : "0";

    document.cookie =
      SIMPLE_FLAG_KEY +
      "_a=" +
      analyticsVal +
      "; path=/; max-age=" +
      COOKIE_MAX_AGE_SECONDS +
      "; samesite=lax";
    document.cookie =
      SIMPLE_FLAG_KEY +
      "_m=" +
      marketingVal +
      "; path=/; max-age=" +
      COOKIE_MAX_AGE_SECONDS +
      "; samesite=lax";

    try {
      localStorage.setItem(SIMPLE_FLAG_KEY + "_a", analyticsVal);
      localStorage.setItem(SIMPLE_FLAG_KEY + "_m", marketingVal);
    } catch (e) {}
  }

  function readBooleanPreference(keyName) {
    try {
      var local = localStorage.getItem(keyName);
      if (local === "1") return true;
      if (local === "0") return false;
    } catch (e) {}

    var raw = readNamedCookie(keyName);
    if (raw === "1") return true;
    if (raw === "0") return false;
    return false;
  }

  function getStoredConsent() {
    var currentCookieConsent = readConsentCookie(COOKIE_KEY);
    if (currentCookieConsent) return currentCookieConsent;

    try {
      var currentRaw = localStorage.getItem(STORAGE_KEY);
      if (currentRaw) {
        var parsedCurrent = JSON.parse(currentRaw);
        var normalizedCurrent = normalizeConsent(parsedCurrent);
        if (normalizedCurrent) return normalizedCurrent;
      }
    } catch (error) {}

    var legacyCookieConsent = readConsentCookie(LEGACY_COOKIE_KEY);
    if (legacyCookieConsent) return legacyCookieConsent;

    try {
      var legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        var parsedLegacy = JSON.parse(legacyRaw);
        var normalizedLegacy = normalizeConsent(parsedLegacy);
        if (normalizedLegacy) return normalizedLegacy;
      }
    } catch (error) {}

    if (readSimpleFlag()) {
      return {
        version: 2,
        decisionMade: true,
        categories: {
          necessary: true,
          analytics: readBooleanPreference(SIMPLE_FLAG_KEY + "_a"),
          marketing: readBooleanPreference(SIMPLE_FLAG_KEY + "_m"),
        },
        updatedAt: new Date().toISOString(),
      };
    }

    return null;
  }

  function persistConsent(categories) {
    var payload = {
      version: 2,
      decisionMade: true,
      categories: {
        necessary: true,
        analytics: !!categories.analytics,
        marketing: !!categories.marketing,
      },
      updatedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (error) {}

    writeConsentCookie(payload);
    writeSimpleFlag(payload);
    return payload;
  }

  function getCategoryPreferenceOrDefault(storedConsent, keyName) {
    if (
      storedConsent &&
      storedConsent.categories &&
      typeof storedConsent.categories[keyName] === "boolean"
    ) {
      return storedConsent.categories[keyName];
    }
    return false;
  }

  function deleteCookieEverywhere(cookieName) {
    var host = window.location.hostname;
    var parts = host.split(".");
    var domainCandidates = [host];

    for (var i = 1; i < parts.length - 1; i += 1) {
      domainCandidates.push(parts.slice(i).join("."));
    }

    var expires = "Thu, 01 Jan 1970 00:00:00 GMT";
    document.cookie = cookieName + "=; expires=" + expires + "; path=/";

    for (var j = 0; j < domainCandidates.length; j += 1) {
      document.cookie =
        cookieName +
        "=; expires=" +
        expires +
        "; path=/; domain=" +
        domainCandidates[j];
      document.cookie =
        cookieName +
        "=; expires=" +
        expires +
        "; path=/; domain=." +
        domainCandidates[j];
    }
  }

  function clearAnalyticsCookies() {
    var cookies = document.cookie ? document.cookie.split(";") : [];
    for (var i = 0; i < cookies.length; i += 1) {
      var cookieName = cookies[i].split("=")[0].trim();
      if (cookieName === "_ga" || cookieName.indexOf("_ga_") === 0) {
        deleteCookieEverywhere(cookieName);
      }
    }
  }

  function setAnalyticsDisabled(isDisabled) {
    window["ga-disable-" + GA_MEASUREMENT_ID] = isDisabled;
  }

  function updateConsentMode(consent) {
    try {
      window.gtag("consent", "update", {
        analytics_storage: consent.categories.analytics ? "granted" : "denied",
        ad_storage: consent.categories.marketing ? "granted" : "denied",
        ad_user_data: consent.categories.marketing ? "granted" : "denied",
        ad_personalization: consent.categories.marketing ? "granted" : "denied",
      });
    } catch (error) {}
  }

  function loadGoogleAnalytics() {
    if (document.querySelector('script[data-cookie-ga="true"]')) return;

    var script = document.createElement("script");
    script.async = true;
    script.src =
      "https://www.googletagmanager.com/gtag/js?id=" + GA_MEASUREMENT_ID;
    script.setAttribute("data-cookie-ga", "true");

    script.addEventListener("load", function () {
      window.gtag("js", new Date());
      window.gtag("config", GA_MEASUREMENT_ID, {
        anonymize_ip: true,
        transport_type: "beacon",
      });
    });

    document.head.appendChild(script);
  }

  function applyConsent(categories, options) {
    var consent = {
      categories: {
        necessary: true,
        analytics: !!categories.analytics,
        marketing: !!categories.marketing,
      },
    };
    var shouldPersist = !options || options.persist !== false;

    setAnalyticsDisabled(!consent.categories.analytics);
    updateConsentMode(consent);

    try {
      if (consent.categories.analytics) {
        loadGoogleAnalytics();
      } else {
        clearAnalyticsCookies();
      }
    } catch (error) {}

    if (shouldPersist) {
      persistConsent(consent.categories);
    }

    document.dispatchEvent(
      new CustomEvent("cookieConsentUpdated", {
        detail: consent.categories,
      }),
    );
  }

  function hideBanner() {
    if (!bannerElement) return;
    bannerElement.classList.remove("is-visible");
    window.setTimeout(function () {
      if (!bannerElement) return;
      bannerElement.hidden = true;
    }, BANNER_ANIMATION_MS);
  }

  function showBanner() {
    if (!bannerElement) return;
    bannerElement.hidden = false;
    window.requestAnimationFrame(function () {
      bannerElement.classList.add("is-visible");
    });
  }

  function openSettings() {
    if (!modalBackdropElement) return;
    modalBackdropElement.hidden = false;
    document.body.classList.add("cookie-modal-open");
    window.requestAnimationFrame(function () {
      modalBackdropElement.classList.add("is-visible");
    });
    if (analyticsCheckbox) analyticsCheckbox.focus();
  }

  function closeSettings() {
    if (!modalBackdropElement) return;
    modalBackdropElement.classList.remove("is-visible");
    window.setTimeout(function () {
      if (!modalBackdropElement) return;
      modalBackdropElement.hidden = true;
      document.body.classList.remove("cookie-modal-open");
    }, BANNER_ANIMATION_MS);
  }

  function footerHasCookieSettingsLink(footer) {
    return !!footer.querySelector("[data-cookie-settings-link]");
  }

  function appendFooterLinks() {
    var footerBlocks = document.querySelectorAll(".footer-legal");
    if (!footerBlocks.length) {
      var fallback = document.querySelector("footer p");
      if (!fallback) return;

      var fallbackSpan = document.createElement("span");
      fallbackSpan.className = "footer-legal";
      fallback.appendChild(document.createElement("br"));
      fallback.appendChild(fallbackSpan);
      footerBlocks = [fallbackSpan];
    }

    for (var i = 0; i < footerBlocks.length; i += 1) {
      var block = footerBlocks[i];
      if (footerHasCookieSettingsLink(block)) continue;

      var separator = document.createTextNode(" | ");
      var settingsLink = document.createElement("a");
      settingsLink.href = "#";
      settingsLink.className = "footer-link cookie-footer-link";
      settingsLink.setAttribute("data-cookie-settings-link", "true");
      settingsLink.textContent = "Cookie-Einstellungen";

      var separatorTwo = document.createTextNode(" | ");
      var policyLink = document.createElement("a");
      policyLink.href = COOKIE_POLICY_PATH;
      policyLink.className = "footer-link";
      policyLink.textContent = "Cookie-Richtlinie";

      block.appendChild(separator);
      block.appendChild(settingsLink);
      block.appendChild(separatorTwo);
      block.appendChild(policyLink);
    }
  }

  function syncModalStateFromConsent(storedConsent) {
    if (analyticsCheckbox) {
      analyticsCheckbox.checked = getCategoryPreferenceOrDefault(
        storedConsent,
        "analytics",
      );
    }
    if (marketingCheckbox) {
      marketingCheckbox.checked = getCategoryPreferenceOrDefault(
        storedConsent,
        "marketing",
      );
    }
  }

  function getLiveModalCategories() {
    return {
      necessary: true,
      analytics: !!(analyticsCheckbox && analyticsCheckbox.checked),
      marketing: !!(marketingCheckbox && marketingCheckbox.checked),
    };
  }

  function renderConsentUi() {
    document.querySelectorAll("[data-cookie-banner]").forEach(function (el) {
      el.remove();
    });
    document.querySelectorAll("[data-cookie-modal]").forEach(function (el) {
      el.remove();
    });

    var wrapper = document.createElement("div");
    wrapper.innerHTML =
      '<section class="cookie-consent-banner" data-cookie-banner hidden>' +
      '<h2 class="cookie-consent-title">Cookie-Einstellungen</h2>' +
      '<p class="cookie-consent-text">Wir verwenden nur notwendige Cookies standardmaessig. Analyse- und Marketing-Cookies setzen wir ausschliesslich nach Ihrer ausdruecklichen Einwilligung. Ihre Auswahl wird gespeichert und kann jederzeit ueber den Footer geaendert werden.</p>' +
      '<div class="cookie-consent-actions">' +
      '<button type="button" class="cookie-btn cookie-btn-primary" data-cookie-accept>Accept All</button>' +
      '<button type="button" class="cookie-btn" data-cookie-reject>Reject Non-Essential</button>' +
      '<button type="button" class="cookie-btn cookie-btn-ghost" data-cookie-settings>Customize Settings</button>' +
      "</div>" +
      "</section>" +
      '<div class="cookie-consent-backdrop" data-cookie-modal hidden>' +
      '<div class="cookie-consent-modal" role="dialog" aria-modal="true" aria-labelledby="cookie-modal-title">' +
      '<h2 id="cookie-modal-title">Customize Cookie Settings</h2>' +
      "<p>Notwendige Cookies sind fuer die Website-Funktion erforderlich und immer aktiv. Optionale Kategorien werden nur gesetzt, wenn Sie aktiv zustimmen (Art. 6 Abs. 1 lit. a DSGVO).</p>" +
      '<div class="cookie-category">' +
      '<div class="cookie-category-header">' +
      '<span class="cookie-category-title">Essential Cookies</span>' +
      '<input type="checkbox" checked disabled class="cookie-switch" />' +
      "</div>" +
      "<small>Erforderlich fuer Sicherheit, Navigation und Kernfunktionen.</small>" +
      "</div>" +
      '<div class="cookie-category">' +
      '<div class="cookie-category-header">' +
      '<span class="cookie-category-title">Analytics Cookies</span>' +
      '<input type="checkbox" class="cookie-switch" data-cookie-analytics />' +
      "</div>" +
      "<small>Hilft uns zu verstehen, wie Besucher die Website nutzen (z. B. Google Analytics).</small>" +
      "</div>" +
      '<div class="cookie-category">' +
      '<div class="cookie-category-header">' +
      '<span class="cookie-category-title">Marketing Cookies</span>' +
      '<input type="checkbox" class="cookie-switch" data-cookie-marketing />' +
      "</div>" +
      "<small>Ermoeglicht personalisierte Inhalte und Kampagnenmessung.</small>" +
      "</div>" +
      '<div class="cookie-note">Sie koennen Ihre Auswahl jederzeit ueber den Link Cookie-Einstellungen im Footer aendern.</div>' +
      '<div class="cookie-consent-actions">' +
      '<button type="button" class="cookie-btn cookie-btn-primary" data-cookie-save>Auswahl speichern</button>' +
      '<button type="button" class="cookie-btn" data-cookie-accept-modal>Alle akzeptieren</button>' +
      '<button type="button" class="cookie-btn" data-cookie-reject-modal>Nur notwendige</button>' +
      '<button type="button" class="cookie-btn cookie-btn-ghost" data-cookie-cancel>Schliessen</button>' +
      "</div>" +
      "</div>" +
      "</div>";

    while (wrapper.firstChild) {
      document.body.appendChild(wrapper.firstChild);
    }

    bannerElement = getLastElement("[data-cookie-banner]");
    modalBackdropElement = getLastElement("[data-cookie-modal]");

    analyticsCheckbox = getLastElement("[data-cookie-analytics]");
    marketingCheckbox = getLastElement("[data-cookie-marketing]");

    // Always check analytics by default (desktop & mobile)
    if (analyticsCheckbox) analyticsCheckbox.checked = true;

    var acceptButton = getLastElement("[data-cookie-accept]");
    var rejectButton = getLastElement("[data-cookie-reject]");
    var settingsButton = getLastElement("[data-cookie-settings]");
    var saveButton = getLastElement("[data-cookie-save]");
    var acceptModalButton = getLastElement("[data-cookie-accept-modal]");
    var rejectModalButton = getLastElement("[data-cookie-reject-modal]");
    var cancelButton = getLastElement("[data-cookie-cancel]");

    function finalizeConsent(categories) {
      hideBanner();
      closeSettings();
      applyConsent(categories);
    }

    if (acceptButton) {
      acceptButton.addEventListener("click", function () {
        finalizeConsent({ necessary: true, analytics: true, marketing: true });
      });
    }

    if (rejectButton) {
      rejectButton.addEventListener("click", function () {
        finalizeConsent({
          necessary: true,
          analytics: false,
          marketing: false,
        });
      });
    }

    if (settingsButton) {
      settingsButton.addEventListener("click", function () {
        syncModalStateFromConsent(getStoredConsent());
        openSettings();
      });
    }

    if (saveButton) {
      saveButton.addEventListener("click", function () {
        finalizeConsent(getLiveModalCategories());
      });
    }

    if (acceptModalButton) {
      acceptModalButton.addEventListener("click", function () {
        finalizeConsent({ necessary: true, analytics: true, marketing: true });
      });
    }

    if (rejectModalButton) {
      rejectModalButton.addEventListener("click", function () {
        finalizeConsent({
          necessary: true,
          analytics: false,
          marketing: false,
        });
      });
    }

    if (cancelButton) {
      cancelButton.addEventListener("click", closeSettings);
    }

    if (modalBackdropElement) {
      modalBackdropElement.addEventListener("click", function (event) {
        if (event.target === modalBackdropElement) {
          closeSettings();
        }
      });
    }

    // On mobile: close cookie banner/modal on any click outside
    function isMobile() {
      return (
        window.matchMedia && window.matchMedia("(max-width: 700px)").matches
      );
    }

    function closeAllCookieUiMobile(e) {
      if (!isMobile()) return;
      // If banner is visible, hide it
      if (bannerElement && bannerElement.classList.contains("is-visible")) {
        hideBanner();
      }
      // If modal is visible, hide it
      if (
        modalBackdropElement &&
        modalBackdropElement.classList.contains("is-visible")
      ) {
        closeSettings();
      }
    }
    // Attach global click for mobile
    document.addEventListener("click", closeAllCookieUiMobile, true);

    document.addEventListener("click", function (event) {
      var target = event.target;
      if (!(target instanceof Element)) return;
      var settingsLink = target.closest("[data-cookie-settings-link]");
      if (!settingsLink) return;
      event.preventDefault();
      syncModalStateFromConsent(getStoredConsent());
      openSettings();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeSettings();
    });
  }

  function resetConsent() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      localStorage.removeItem(SIMPLE_FLAG_KEY);
      localStorage.removeItem(SIMPLE_FLAG_KEY + "_a");
      localStorage.removeItem(SIMPLE_FLAG_KEY + "_m");
    } catch (error) {}

    var expires = "Thu, 01 Jan 1970 00:00:00 GMT";
    document.cookie = COOKIE_KEY + "=; expires=" + expires + "; path=/";
    document.cookie = LEGACY_COOKIE_KEY + "=; expires=" + expires + "; path=/";
    document.cookie = SIMPLE_FLAG_KEY + "=; expires=" + expires + "; path=/";
    document.cookie = SIMPLE_FLAG_KEY + "_a=; expires=" + expires + "; path=/";
    document.cookie = SIMPLE_FLAG_KEY + "_m=; expires=" + expires + "; path=/";

    clearAnalyticsCookies();
    showBanner();
  }

  function bootstrapConsent() {
    createGtagStub();
    renderConsentUi();
    appendFooterLinks();

    var stored = getStoredConsent();
    if (stored) {
      syncModalStateFromConsent(stored);
      applyConsent(stored.categories, { persist: false });
      hideBanner();
    } else {
      if (analyticsCheckbox) analyticsCheckbox.checked = false;
      if (marketingCheckbox) marketingCheckbox.checked = false;
      showBanner();
    }

    window.WellnessCookieConsent = {
      getConsent: getStoredConsent,
      openSettings: function () {
        syncModalStateFromConsent(getStoredConsent());
        openSettings();
      },
      reset: resetConsent,
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrapConsent);
  } else {
    bootstrapConsent();
  }
})();
