/* NC Resources — Lightweight client-side filter, share & print for static SEO landing pages
 * Zero external dependencies, no 7.5MB data.json fetch required, strict CSP compliant.
 */
(function () {
  "use strict";

  var searchInput = document.getElementById("seoSearch");
  var catBtns = Array.prototype.slice.call(document.querySelectorAll("[data-seo-cat]"));
  var cards = Array.prototype.slice.call(document.querySelectorAll(".seo-listings .card"));
  var sections = Array.prototype.slice.call(document.querySelectorAll(".seo-cat-section"));
  var countEl = document.getElementById("seoVisibleCount");
  var emptyEl = document.getElementById("seoEmptyState");
  var printBtn = document.getElementById("seoPrintBtn");
  var toastEl = document.getElementById("toast");

  var activeCat = "";
  var lastVisibleCount = cards.length;
  var searchTimer = null;
  var toastTimer = null;

  var cardIndex = cards.map(function (card) {
    return {
      el: card,
      bucket: card.dataset.bucket || "",
      text: (card.textContent || "").toLowerCase(),
    };
  });

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, 2400);
  }

  function applyFilter() {
    if (!cardIndex.length) return;
    var q = searchInput ? searchInput.value.trim().toLowerCase() : "";
    var visible = 0;

    for (var i = 0; i < cardIndex.length; i++) {
      var item = cardIndex[i];
      var matchCat = !activeCat || item.bucket === activeCat;
      var matchQ = !q || item.text.indexOf(q) !== -1;
      var show = matchCat && matchQ;
      item.el.classList.toggle("is-hidden", !show);
      if (show) visible++;
    }

    sections.forEach(function (sec) {
      var anyVisible = sec.querySelector(".card:not(.is-hidden)");
      sec.classList.toggle("is-hidden", !anyVisible);
    });

    if (countEl) countEl.textContent = visible.toLocaleString();
    if (emptyEl) emptyEl.classList.toggle("is-hidden", visible > 0);
    lastVisibleCount = visible;
    return visible;
  }

  function getCardPosition(card) {
    var visibleCards = document.querySelectorAll(".seo-listings .card:not(.is-hidden)");
    for (var i = 0; i < visibleCards.length; i++) {
      if (visibleCards[i] === card) return i + 1;
    }
    return undefined;
  }

  catBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var cat = btn.getAttribute("data-seo-cat") || "";
      activeCat = activeCat === cat && cat !== "" ? "" : cat;
      catBtns.forEach(function (b) {
        var on = (b.getAttribute("data-seo-cat") || "") === activeCat;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      var count = applyFilter();
      if (typeof window.ncrTrack === "function" && activeCat) {
        window.ncrTrack("directory_filter", {
          help_category: activeCat,
          result_count: count,
        });
      }
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      applyFilter();
      clearTimeout(searchTimer);
      var q = searchInput.value.trim();
      if (q.length >= 2 && typeof window.ncrTrack === "function") {
        searchTimer = setTimeout(function () {
          var latest = searchInput.value.trim();
          if (latest.length >= 2) {
            window.ncrTrack("directory_search", {
              search_term: latest,
              result_count: lastVisibleCount,
              is_zero_results: lastVisibleCount === 0 ? 1 : 0,
            });
            if (lastVisibleCount === 0) {
              window.ncrTrack("directory_search_empty", {
                search_term: latest,
              });
            }
          }
        }, 900);
      }
    });
  }

  var countySearch = document.getElementById("countyIndexSearch");
  if (countySearch) {
    var countyItems = Array.prototype.slice.call(document.querySelectorAll("[data-county-search]"));
    countySearch.addEventListener("input", function () {
      var q = countySearch.value.trim().toLowerCase();
      countyItems.forEach(function (el) {
        var text = el.getAttribute("data-county-search") || "";
        el.classList.toggle("is-hidden", Boolean(q) && text.indexOf(q) === -1);
      });
    });
  }

  if (printBtn) {
    printBtn.addEventListener("click", function () {
      if (typeof window.ncrTrack === "function") {
        window.ncrTrack("print_list", { help_category: activeCat || undefined });
      }
      window.print();
    });
  }

  function buildShareText(card) {
    var isEs = document.documentElement.lang === "es";
    var lines = [];
    var nameEl = card.querySelector(".card-name");
    var locEl = card.querySelector(".card-loc-text");
    var telEl = card.querySelector('a.cta[href^="tel:"]');
    var webEl = card.querySelector('a.cta[href^="http"]:not([href*="maps."])');
    if (nameEl) lines.push(nameEl.textContent.trim());
    if (locEl) lines.push((isEs ? "Dirección: " : "Address: ") + locEl.textContent.replace(/\s+/g, " ").trim());
    if (telEl) lines.push((isEs ? "Teléfono: " : "Phone: ") + telEl.textContent.replace(/^(Call|Llamar(?:\s+al)?)\s*/i, "").trim());
    if (webEl) lines.push((isEs ? "Sitio web: " : "Website: ") + webEl.getAttribute("href"));
    lines.push(isEs ? "Encontrado en https://nc-resources.org/es (llama antes de ir)" : "Found via https://nc-resources.org/ (please call before going)");
    return {
      title: nameEl ? nameEl.textContent.trim() : "NC Resources",
      text: lines.join("\n"),
    };
  }

  document.addEventListener("click", function (e) {
    var flagBtn = e.target && e.target.closest ? e.target.closest(".seo-flag-btn") : null;
    if (flagBtn && !flagBtn.disabled) {
      var flagCard = flagBtn.closest(".card");
      flagBtn.disabled = true;
      var isEs = document.documentElement.lang === "es";
      flagBtn.textContent = isEs ? "Reportado — gracias" : "Flagged — thank you";
      if (typeof window.ncrTrack === "function") {
        window.ncrTrack("resource_issue_flag", {
          county: flagCard && flagCard.dataset.county ? flagCard.dataset.county : undefined,
          city: flagCard && flagCard.dataset.city ? flagCard.dataset.city : undefined,
          help_category: flagCard && flagCard.dataset.bucket ? flagCard.dataset.bucket : undefined,
          agency_name: (flagBtn.getAttribute("data-agency") || "").slice(0, 100),
        });
      }
      showToast(isEs ? "Gracias — marcado para revisión. Llama al 2-1-1 si necesitas ayuda ahora." : "Thanks — flagged for verification. Dial 2-1-1 for immediate help.");
      return;
    }

    var btn = e.target && e.target.closest ? e.target.closest(".seo-share-btn") : null;
    if (!btn) return;
    var card = btn.closest(".card");
    if (!card) return;
    var payload = buildShareText(card);
    if (typeof window.ncrTrack === "function") {
      window.ncrTrack("resource_share", {
        county: card.dataset.county || undefined,
        city: card.dataset.city || undefined,
        help_category: card.dataset.bucket || undefined,
        card_position: getCardPosition(card),
      });
    }
    if (navigator.share) {
      navigator.share(payload).catch(function () {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(payload.text).then(function () {
        showToast(document.documentElement.lang === "es" ? "Detalles copiados — listos para compartir" : "Copied listing details — ready to paste or text");
      }).catch(function () {});
    }
  });
})();
