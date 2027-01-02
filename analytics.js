/* NC Resources — Strict CSP-compliant GA4 bootstrap & aggregate help-engagement tracking
 * Privacy-first: zero PII, zero ad personalization, tracks only aggregate NC county/category usage.
 */
(function () {
  "use strict";

  var MEASUREMENT_ID = "G-ZEGMQ54LX8";
  var host = window.location.hostname;
  var isDebug = window.location.search.indexOf("ga_debug=1") !== -1;
  var isProd = host === "nc-resources.org" || host === "www.nc-resources.org";

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments);
  };

  function pageContext() {
    var ds = document.documentElement.dataset || {};
    var ctx = {
      ui_language: document.documentElement.lang === "es" ? "es" : "en",
      page_type: ds.pageType || "other",
    };
    if (ds.county) ctx.county = ds.county;
    if (ds.city) ctx.city = ds.city;
    if (ds.category) ctx.help_category = ds.category;
    return ctx;
  }

  function cleanParams(raw) {
    var merged = Object.assign({}, pageContext(), raw || {});
    var out = {};
    Object.keys(merged).forEach(function (k) {
      var v = merged[k];
      if (v !== undefined && v !== null && v !== "") {
        out[k] = typeof v === "string" ? v.slice(0, 100) : v;
      }
    });
    return out;
  }

  window.ncrTrack = function (eventName, params) {
    if (!eventName || (!isProd && !isDebug)) return;
    try {
      window.gtag("event", eventName, cleanParams(params));
    } catch (_) {
      // ignore analytics errors
    }
  };

  if (isProd || isDebug) {
    var config = Object.assign(
      {
        transport_type: "beacon",
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      },
      pageContext()
    );
    if (isDebug) config.debug_mode = true;

    window.gtag("js", new Date());
    window.gtag("config", MEASUREMENT_ID, config);

    var loadGtag = function () {
      if (document.getElementById("ncr-ga4")) return;
      var s = document.createElement("script");
      s.id = "ncr-ga4";
      s.async = true;
      s.src = "https://www.googletagmanager.com/gtag/js?id=" + MEASUREMENT_ID;
      document.head.appendChild(s);
    };

    var scheduleGtag = function () {
      if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(loadGtag, { timeout: 2500 });
      } else {
        window.setTimeout(loadGtag, 1500);
      }
    };

    if (document.readyState === "complete") {
      scheduleGtag();
    } else {
      window.addEventListener("load", scheduleGtag, { once: true });
    }
  }

  var registerServiceWorker = function () {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(function () {});
    }
  };
  if (document.readyState === "complete") {
    registerServiceWorker();
  } else {
    window.addEventListener("load", registerServiceWorker, { once: true });
  }

  function hotlineName(tel) {
    var digits = String(tel || "").replace(/\D/g, "");
    if (digits === "911") return "911";
    if (digits === "211") return "211";
    if (digits === "988") return "988";
    if (digits.indexOf("8007997233") !== -1) return "domestic_violence";
    if (digits.indexOf("8446248387") !== -1) return "nc4vets";
    if (digits.indexOf("8557337762") !== -1) return "nc_peer_warmline";
    return null;
  }

  function safeDomain(href) {
    try {
      return new URL(href).hostname.replace(/^www\./, "");
    } catch (_) {
      return "";
    }
  }

  function cardPosition(card) {
    if (!card) return undefined;
    var container = card.closest(".seo-listings, #results, #statewideList") || card.parentElement;
    if (!container) return undefined;
    var cards = container.querySelectorAll(".card:not(.is-hidden)");
    for (var i = 0; i < cards.length; i++) {
      if (cards[i] === card) return i + 1;
    }
    return undefined;
  }

  document.addEventListener("click", function (e) {
    var link = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!link) return;

    var href = link.getAttribute("href") || "";
    if (href.indexOf("tel:") === 0) {
      var hl = hotlineName(href);
      var inCard = link.closest(".card");
      if (hl && !inCard) {
        window.ncrTrack("urgent_hotline_click", { hotline: hl });
        return;
      }
      if (inCard) {
        if (hl === "211") {
          window.ncrTrack("urgent_hotline_click", {
            hotline: "211",
            county: inCard.dataset.county || undefined,
            city: inCard.dataset.city || undefined,
            help_category: inCard.dataset.bucket || undefined,
            card_position: cardPosition(inCard),
          });
        } else {
          window.ncrTrack("resource_call", {
            county: inCard.dataset.county || undefined,
            city: inCard.dataset.city || undefined,
            help_category: inCard.dataset.bucket || undefined,
            card_position: cardPosition(inCard),
          });
        }
        return;
      }
      var miniSpot = link.closest(".mini-spot");
      if (miniSpot) {
        window.ncrTrack("resource_call", {
          county: "Statewide",
          help_category: "Healthcare / Medicaid",
        });
      }
      return;
    }

    if (href.indexOf("http://") === 0 || href.indexOf("https://") === 0) {
      var card = link.closest(".card");
      if (card) {
        var domain = safeDomain(href);
        var isDirections =
          (link.dataset && link.dataset.action === "directions") ||
          href.indexOf("/maps/") !== -1 ||
          domain.indexOf("maps.apple.com") !== -1 ||
          domain.indexOf("maps.google.com") !== -1;
        if (isDirections) {
          window.ncrTrack("resource_directions", {
            county: card.dataset.county || undefined,
            city: card.dataset.city || undefined,
            help_category: card.dataset.bucket || undefined,
            card_position: cardPosition(card),
          });
        } else {
          window.ncrTrack("resource_website", {
            county: card.dataset.county || undefined,
            city: card.dataset.city || undefined,
            help_category: card.dataset.bucket || undefined,
            link_domain: domain,
            card_position: cardPosition(card),
          });
        }
        return;
      }
      var spot = link.closest(".mini-spot");
      if (spot) {
        window.ncrTrack("resource_website", {
          county: "Statewide",
          link_domain: safeDomain(href),
        });
      }
      return;
    }

    var pageType = (document.documentElement.dataset && document.documentElement.dataset.pageType) || "";
    if (pageType && pageType !== "home" && href.indexOf("/?") === 0) {
      window.ncrTrack("seo_to_app_click", { target_path: href.slice(0, 100) });
    } else if (
      (pageType === "guide" || pageType === "guides_hub") &&
      (href.indexOf("/help/") === 0 || href.indexOf("/local/") === 0 || href.indexOf("/county/") === 0 || href.indexOf("/statewide") === 0 || href.indexOf("/guides/") === 0)
    ) {
      window.ncrTrack("guide_cta_click", { target_path: href.slice(0, 100) });
    }
  });
})();
