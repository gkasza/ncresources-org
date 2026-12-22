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
      applyFilter();
      if (typeof window.ncrTrack === "function" && activeCat) {
        window.ncrTrack("directory_filter", { help_category: activeCat });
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
            window.ncrTrack("directory_search", { search_term: latest });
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
    var lines = [];
    var nameEl = card.querySelector(".card-name");
    var locEl = card.querySelector(".card-loc-text");
    var telEl = card.querySelector('a.cta[href^="tel:"]');
    var webEl = card.querySelector('a.cta[href^="http"]:not([href*="maps."])');
    if (nameEl) lines.push(nameEl.textContent.trim());
    if (locEl) lines.push("Address: " + locEl.textContent.replace(/\s+/g, " ").trim());
    if (telEl) lines.push("Phone: " + telEl.textContent.replace(/^Call\s*/i, "").trim());
    if (webEl) lines.push("Website: " + webEl.getAttribute("href"));
    lines.push("Found via https://nc-resources.org/ (please call before going)");
    return {
      title: nameEl ? nameEl.textContent.trim() : "NC Resources",
      text: lines.join("\n"),
    };
  }

  document.addEventListener("click", function (e) {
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
      });
    }
    if (navigator.share) {
      navigator.share(payload).catch(function () {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(payload.text).then(function () {
        showToast("Copied listing details — ready to paste or text");
      }).catch(function () {});
    }
  });
})();
