/* NC Resources — Smart search, No-SSN filter, shortlist sync, outdated-info picker, share & print for static SEO pages
 * Zero external dependencies, no 7.5MB data.json fetch required, strict CSP compliant.
 */
(function () {
  "use strict";

  var SAVED_STORAGE_KEY = "ncresources_saved_v1";
  var isEs = document.documentElement.lang === "es";

  var searchInput = document.getElementById("seoSearchInput") || document.getElementById("seoSearch");
  var filterBar = document.querySelector(".seo-filter-bar");
  var noSsnBtn = document.getElementById("seoNoSsnToggle");
  var catBtns = Array.prototype.slice.call(document.querySelectorAll("[data-seo-cat]"));
  var cards = Array.prototype.slice.call(document.querySelectorAll(".seo-listings .card"));
  var sections = Array.prototype.slice.call(document.querySelectorAll(".seo-cat-section"));
  var countEl = document.getElementById("seoVisibleCount");
  var emptyEl = document.getElementById("seoEmptyState");
  var toastEl = document.getElementById("toast");

  var activeCat = "";
  var noSsnOnly = false;
  var lastVisibleCount = cards.length;
  var searchTimer = null;
  var toastTimer = null;
  var savedIds = loadSavedIds();

  function track(eventName, params) {
    if (typeof window.ncrTrack === "function") {
      window.ncrTrack(eventName, params);
    } else if (typeof window.ncTrack === "function") {
      window.ncTrack(eventName, params);
    } else if (typeof window.gtag === "function") {
      window.gtag("event", eventName, params);
    }
  }

  function escapeHtml(s) {
    if (s == null) return "";
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normText(s) {
    if (!s) return "";
    return String(s)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  var SHORT_EXACT_WORDS = {
    gas: 1, cip: 1, wic: 1, ebt: 1, fns: 1, dss: 1, bed: 1, beds: 1, pad: 1, pads: 1,
    rent: 1, car: 1, bus: 1, va: 1, id: 1, tax: 1, food: 1, coat: 1, baby: 1, vita: 1,
    nemt: 1, snap: 1, tanf: 1, ssvf: 1, fqhc: 1, wap: 1, meal: 1, care: 1, free: 1,
    shoe: 1, luz: 1, agua: 1, salud: 1,
  };

  var SEARCH_STOPWORDS = {
    help: 1, free: 1, near: 1, me: 1, in: 1, nc: 1, for: 1, of: 1, a: 1, an: 1, the: 1,
    my: 1, to: 1, with: 1, and: 1, or: 1, need: 1, get: 1, find: 1,
    de: 1, la: 1, el: 1, en: 1, para: 1, por: 1, gratis: 1, ayuda: 1, con: 1, un: 1,
    una: 1, los: 1, las: 1, del: 1, al: 1, necesito: 1,
  };

  var SEARCH_PHRASES = [
    ["medicaid transportation", ["medical transportation", "nemt", "transit", "transportation", "paratransit"]],
    ["medical transportation", ["medical transportation", "nemt", "transit", "transportation", "paratransit"]],
    ["childcare assistance", ["childcare", "child care", "smart start", "pre-k", "prek", "head start", "dss"]],
    ["child care assistance", ["childcare", "child care", "smart start", "pre-k", "prek", "head start", "dss"]],
    ["financial assistance", ["financial", "work first", "crisis", "community action", "emergency assistance", "rent", "utilities"]],
    ["emergency financial", ["financial", "work first", "crisis", "community action", "emergency assistance", "benefit diversion", "hardship"]],
    ["marriage counseling", ["counseling", "therapy", "therapist", "mental health", "behavioral health"]],
    ["violencia domestica", ["domestic violence", "shelter", "crisis", "nccadv"]],
    ["childcare subsidy", ["childcare", "child care", "smart start", "pre-k", "prek", "head start", "dss"]],
    ["child care subsidy", ["childcare", "child care", "smart start", "pre-k", "prek", "head start", "dss"]],
    ["furniture voucher", ["furniture", "household goods", "bed", "beds", "mattress", "sleep in heavenly peace", "habitat"]],
    ["rental assistance", ["eviction", "rent", "rental", "housing", "section 8", "housing authority", "legal aid", "deposit"]],
    ["housing assistance", ["eviction", "rent", "rental", "housing", "section 8", "housing authority", "legal aid", "deposit"]],
    ["benefit diversion", ["benefit diversion", "work first", "dss", "department of social services", "emergency assistance", "community action", "financial"]],
    ["domestic violence", ["domestic violence", "shelter", "crisis", "nccadv"]],
    ["servicios sociales", ["dss", "department of social services", "human services", "social services"]],
    ["sin seguro social", ["food pantry", "pantry", "wic", "fqhc", "community health", "diaper", "clothing", "shelter"]],
    ["day care voucher", ["childcare", "child care", "smart start", "pre-k", "prek", "head start", "dss"]],
    ["cuidado infantil", ["childcare", "child care", "smart start", "pre-k", "prek", "head start", "dss"]],
    ["daycare voucher", ["childcare", "child care", "smart start", "pre-k", "prek", "head start", "dss"]],
    ["social services", ["dss", "department of social services", "human services", "social services"]],
    ["rent assistance", ["eviction", "rent", "rental", "housing", "section 8", "housing authority", "legal aid", "deposit"]],
    ["cash assistance", ["financial", "work first", "crisis", "community action", "emergency assistance", "benefit diversion", "tanf", "dss"]],
    ["tax preparation", ["vita", "tax-aide", "tax aide", "tax preparation", "myfreetaxes", "tax & financial"]],
    ["electric bill", ["utilities", "electric", "energy", "lieap", "cip", "crisis intervention", "water"]],
    ["heating bill", ["utilities", "electric", "energy", "lieap", "cip", "crisis intervention", "gas", "heating"]],
    ["utility bill", ["utilities", "electric", "energy", "lieap", "cip", "crisis intervention", "water", "gas"]],
    ["mental health", ["mental health", "behavioral health", "counseling", "therapy", "therapist", "crisis"]],
    ["charity care", ["charity", "free clinic", "sliding", "fqhc", "community health", "medicaid", "healthcare"]],
    ["food stamps", ["snap", "food and nutrition", "social services", "dss", "food & meals", "ebt", "fns", "epass"]],
    ["food pantry", ["food pantry", "food pantries", "food bank", "food & meals", "groceries", "pantry"]],
    ["dial-a-ride", ["dial-a-ride", "dial a ride", "medical transportation", "nemt", "transit", "transportation", "paratransit"]],
    ["dial a ride", ["dial-a-ride", "dial a ride", "medical transportation", "nemt", "transit", "transportation", "paratransit"]],
    ["free clinic", ["free clinic", "sliding", "fqhc", "community health", "charity", "medicaid", "healthcare", "clinic"]],
    ["orange card", ["orange card", "free clinic", "sliding", "fqhc", "community health", "charity", "medicaid", "healthcare"]],
    ["salud mental", ["mental health", "behavioral health", "counseling", "therapy", "therapist", "crisis"]],
    ["food stamp", ["snap", "food and nutrition", "social services", "dss", "food & meals", "ebt", "fns", "epass"]],
    ["power bill", ["utilities", "electric", "energy", "lieap", "cip", "crisis intervention", "water"]],
    ["light bill", ["utilities", "electric", "energy", "lieap", "cip", "crisis intervention"]],
    ["water bill", ["utilities", "water", "crisis intervention", "electric", "energy", "lieap", "cip"]],
    ["senior tax", ["vita", "tax-aide", "tax aide", "tax preparation", "myfreetaxes", "aarp", "tax & financial"]],
    ["work first", ["work first", "benefit diversion", "dss", "department of social services", "emergency assistance", "financial"]],
    ["child care", ["childcare", "child care", "smart start", "pre-k", "prek", "head start", "dss"]],
    ["section 8", ["section 8", "housing authority", "housing choice", "public housing", "subsidized housing", "rent / housing"]],
    ["rent help", ["eviction", "rent", "rental", "housing", "section 8", "housing authority", "legal aid", "deposit"]],
    ["food bank", ["food bank", "food pantry", "food pantries", "food & meals", "groceries", "pantry"]],
    ["dss-8560", ["dss", "department of social services", "human services", "snap", "food and nutrition"]],
    ["dss 8560", ["dss", "department of social services", "human services", "snap", "food and nutrition"]],
    ["day care", ["childcare", "child care", "smart start", "pre-k", "prek", "head start", "dss"]],
    ["gas bill", ["utilities", "gas", "energy", "lieap", "cip", "crisis intervention", "heating", "propane"]],
    ["free tax", ["vita", "tax-aide", "tax aide", "tax preparation", "myfreetaxes", "tax & financial"]],
    ["tax prep", ["vita", "tax-aide", "tax aide", "tax preparation", "myfreetaxes", "tax & financial"]],
    ["no ssn", ["food pantry", "pantry", "wic", "fqhc", "community health", "diaper", "clothing", "shelter"]],
  ];

  var SEARCH_SYNONYMS = {
    daycare: ["childcare", "child care", "smart start", "pre-k", "prek", "head start", "dss"],
    childcare: ["childcare", "child care", "smart start", "pre-k", "prek", "head start", "dss"],
    preschool: ["pre-k", "prek", "head start", "smart start", "childcare", "child care"],
    guarderia: ["childcare", "child care", "smart start", "pre-k", "prek", "head start", "dss"],
    couch: ["couch", "sofa", "furniture", "household goods", "bed", "beds", "mattress", "sleep in heavenly peace", "habitat"],
    sofa: ["sofa", "couch", "furniture", "household goods", "bed", "beds", "mattress", "sleep in heavenly peace", "habitat"],
    mattress: ["mattress", "bed", "beds", "sleep in heavenly peace", "furniture", "household goods", "habitat"],
    bed: ["bed", "beds", "mattress", "sleep in heavenly peace", "furniture", "household goods", "habitat"],
    beds: ["beds", "bed", "mattress", "sleep in heavenly peace", "furniture", "household goods", "habitat"],
    furniture: ["furniture", "household goods", "bed", "beds", "mattress", "sleep in heavenly peace", "habitat"],
    muebles: ["furniture", "household goods", "bed", "beds", "mattress", "sleep in heavenly peace", "habitat"],
    cama: ["bed", "beds", "mattress", "sleep in heavenly peace", "furniture", "household goods"],
    camas: ["bed", "beds", "mattress", "sleep in heavenly peace", "furniture", "household goods"],
    colchon: ["mattress", "bed", "beds", "sleep in heavenly peace", "furniture", "household goods"],
    uninsured: ["free clinic", "sliding", "fqhc", "community health", "charity", "medicaid", "healthcare", "medassist"],
    doctor: ["free clinic", "sliding", "fqhc", "community health", "charity", "medicaid", "healthcare", "clinic", "medical"],
    clinic: ["clinic", "free clinic", "sliding", "fqhc", "community health", "healthcare", "health department"],
    clinica: ["clinic", "free clinic", "sliding", "fqhc", "community health", "charity", "medicaid", "healthcare", "health department"],
    medico: ["medical", "free clinic", "sliding", "fqhc", "community health", "charity", "medicaid", "healthcare", "clinic"],
    dentista: ["dental", "dentist", "tooth", "teeth"],
    dental: ["dental", "dentist", "tooth", "teeth"],
    salud: ["healthcare", "health", "free clinic", "sliding", "fqhc", "community health", "medicaid", "health department"],
    medicinas: ["medassist", "prescription", "pharmacy", "medication", "medicine", "free clinic", "healthcare"],
    medicina: ["medassist", "prescription", "pharmacy", "medication", "medicine", "free clinic", "healthcare"],
    farmacia: ["pharmacy", "medassist", "prescription", "medication", "healthcare"],
    prescriptions: ["prescription", "medassist", "pharmacy", "medication", "healthcare"],
    prescription: ["prescription", "medassist", "pharmacy", "medication", "healthcare"],
    ebt: ["ebt", "snap", "food and nutrition", "social services", "dss", "food & meals"],
    snap: ["snap", "food and nutrition", "social services", "dss", "food & meals", "ebt", "fns"],
    fns: ["fns", "snap", "food and nutrition", "social services", "dss", "food & meals"],
    comida: ["food", "pantry", "pantries", "meal", "meals", "groceries", "grocery", "food & meals", "snap"],
    despensa: ["pantry", "pantries", "food bank", "food & meals", "groceries", "food"],
    despensas: ["pantry", "pantries", "food bank", "food & meals", "groceries", "food"],
    alimentos: ["food", "pantry", "pantries", "groceries", "food & meals", "snap", "nutrition"],
    groceries: ["groceries", "grocery", "food pantry", "food bank", "food & meals", "pantry"],
    dss: ["dss", "department of social services", "human services", "social services"],
    nemt: ["nemt", "medical transportation", "transit", "transportation", "paratransit"],
    transporte: ["transportation", "transit", "medical transportation", "nemt", "paratransit"],
    transportation: ["transportation", "transit", "medical transportation", "nemt", "paratransit"],
    rides: ["transportation", "transit", "medical transportation", "nemt", "paratransit"],
    eviction: ["eviction", "legal aid", "rent", "rental", "housing", "section 8", "housing authority"],
    desalojo: ["eviction", "legal aid", "rent", "rental", "housing", "section 8", "housing authority"],
    deposit: ["deposit", "rent", "rental", "housing", "eviction", "section 8", "housing authority"],
    rent: ["rent", "rental", "housing", "eviction", "section 8", "housing authority", "deposit"],
    renta: ["rent", "rental", "housing", "eviction", "section 8", "housing authority", "deposit"],
    alquiler: ["rent", "rental", "housing", "eviction", "section 8", "housing authority", "deposit"],
    vivienda: ["housing", "rent", "rental", "section 8", "housing authority", "eviction", "shelter"],
    refugio: ["shelter", "shelters", "homeless", "transitional housing", "emergency shelter"],
    albergue: ["shelter", "shelters", "homeless", "transitional housing", "emergency shelter"],
    homeless: ["shelter", "homeless", "transitional housing", "coordinated entry", "rapid re-housing"],
    shutoff: ["shutoff", "disconnect", "utilities", "electric", "energy", "lieap", "cip", "crisis intervention", "water"],
    disconnect: ["disconnect", "shutoff", "utilities", "electric", "energy", "lieap", "cip", "crisis intervention"],
    lieap: ["lieap", "utilities", "electric", "energy", "cip", "crisis intervention", "heating", "dss"],
    cip: ["cip", "crisis intervention", "utilities", "electric", "energy", "lieap", "dss"],
    electric: ["electric", "utilities", "energy", "lieap", "cip", "crisis intervention"],
    luz: ["utilities", "electric", "energy", "lieap", "cip", "crisis intervention"],
    agua: ["utilities", "water", "crisis intervention", "utility"],
    gas: ["utilities", "gas", "energy", "lieap", "cip", "crisis intervention", "heating", "propane"],
    energia: ["utilities", "energy", "electric", "lieap", "cip", "crisis intervention"],
    factura: ["utilities", "electric", "energy", "lieap", "cip", "crisis intervention", "water"],
    facturas: ["utilities", "electric", "energy", "lieap", "cip", "crisis intervention", "water"],
    laundry: ["laundry", "detergent", "hygiene", "personal care", "shower", "incontinence", "menstrual"],
    detergent: ["detergent", "laundry", "hygiene", "personal care"],
    depends: ["depends", "incontinence", "hygiene", "personal care", "diaper", "menstrual"],
    incontinence: ["incontinence", "depends", "hygiene", "personal care", "diaper"],
    pads: ["pads", "menstrual", "period", "hygiene", "personal care", "tampon"],
    tampons: ["tampon", "menstrual", "period", "hygiene", "personal care", "pads"],
    shower: ["shower", "showers", "hygiene", "personal care", "laundry", "day shelter"],
    showers: ["shower", "showers", "hygiene", "personal care", "laundry", "day shelter"],
    lavanderia: ["laundry", "detergent", "hygiene", "personal care", "shower"],
    higiene: ["hygiene", "personal care", "toiletries", "incontinence", "menstrual", "shower", "laundry"],
    duchas: ["shower", "showers", "hygiene", "personal care", "laundry"],
    ducha: ["shower", "showers", "hygiene", "personal care", "laundry"],
    vita: ["vita", "tax-aide", "tax aide", "tax preparation", "myfreetaxes", "tax & financial"],
    taxes: ["vita", "tax-aide", "tax aide", "tax preparation", "myfreetaxes", "tax & financial"],
    tax: ["tax", "vita", "tax-aide", "tax preparation", "myfreetaxes", "tax & financial"],
    impuestos: ["vita", "tax-aide", "tax aide", "tax preparation", "myfreetaxes", "tax & financial"],
    counseling: ["counseling", "therapy", "therapist", "mental health", "behavioral health"],
    therapy: ["therapy", "therapist", "counseling", "mental health", "behavioral health"],
    therapist: ["therapist", "therapy", "counseling", "mental health", "behavioral health"],
    consejeria: ["counseling", "therapy", "therapist", "mental health", "behavioral health"],
    terapia: ["therapy", "therapist", "counseling", "mental health", "behavioral health"],
    formula: ["formula", "diaper", "diapers", "wic", "baby", "infant"],
    diapers: ["diaper", "diapers", "formula", "wic", "baby", "infant"],
    diaper: ["diaper", "diapers", "formula", "wic", "baby", "infant"],
    baby: ["baby", "diaper", "diapers", "formula", "wic", "infant"],
    panales: ["diaper", "diapers", "formula", "wic", "baby", "infant"],
    bebe: ["baby", "diaper", "diapers", "formula", "wic", "infant"],
    ropa: ["clothing", "clothes", "coat", "coats", "shoes", "attire", "closet"],
    zapatos: ["shoes", "clothing", "clothes", "footwear", "closet"],
    abrigos: ["coat", "coats", "clothing", "winter", "clothes", "closet"],
    clothes: ["clothing", "clothes", "coat", "shoes", "closet"],
    hardship: ["hardship", "financial", "work first", "crisis", "community action", "emergency assistance"],
    dinero: ["financial", "work first", "crisis", "community action", "emergency assistance", "rent", "utilities"],
    economica: ["financial", "work first", "crisis", "community action", "emergency assistance", "tax & financial"],
    emergencia: ["emergency", "crisis", "emergency assistance", "financial", "work first", "community action", "shelter"],
    veterano: ["veteran", "nc4vets", "ssvf", "va", "military"],
    veteranos: ["veteran", "nc4vets", "ssvf", "va", "military"],
  };

  function buildGroupRegex(terms, isRawToken) {
    var parts = [];
    var seen = Object.create(null);
    for (var i = 0; i < terms.length; i++) {
      var term = normText(terms[i]).trim();
      if (!term || seen[term]) continue;
      seen[term] = 1;
      var esc = escapeRegex(term);
      if (isRawToken) {
        if (SHORT_EXACT_WORDS[term]) parts.push("\\b" + esc + "\\b");
        else if (term.length <= 3) parts.push("\\b" + esc);
        else parts.push(esc);
      } else if (SHORT_EXACT_WORDS[term] || (term.indexOf(" ") === -1 && term.length <= 4)) {
        parts.push("\\b" + esc + "\\b");
      } else {
        parts.push("\\b" + esc);
      }
    }
    return parts.length ? new RegExp(parts.join("|")) : null;
  }

  function compileSearchQuery(rawQuery) {
    var rawNorm = normText(rawQuery).trim();
    if (!rawNorm) return null;

    var remaining = rawNorm
      .replace(/(?:\+?1[-.\s]?)?\(?(\d{3})\)?[-.\s]?(\d{3})[-.\s]?(\d{4})/g, " $1$2$3 ")
      .replace(/\b(\d{3})[-.\s](\d{4})\b/g, " $1$2 ");

    var groups = [];
    for (var i = 0; i < SEARCH_PHRASES.length; i++) {
      var phrase = SEARCH_PHRASES[i][0];
      var terms = SEARCH_PHRASES[i][1];
      var phraseRe = new RegExp("(?:^|[\\s,/()]+)" + escapeRegex(phrase) + "(?=$|[\\s,/()]+)");
      if (phraseRe.test(remaining)) {
        var re = buildGroupRegex([phrase].concat(terms), false);
        if (re) groups.push({ type: "phrase", re: re });
        remaining = remaining.replace(phraseRe, " ");
      }
    }

    var rawTokens = remaining.split(/[\s,/()]+/).filter(Boolean);
    var meaningful = rawTokens.filter(function (tok) { return !SEARCH_STOPWORDS[tok]; });
    var finalTokens = meaningful.length > 0 || groups.length > 0 ? meaningful : rawTokens;

    for (var j = 0; j < finalTokens.length; j++) {
      var tok = finalTokens[j];
      if (/^\d{7,11}$/.test(tok)) {
        var digits = tok.length === 11 && tok[0] === "1" ? tok.slice(1) : tok;
        groups.push({ type: "phone", digits: digits, re: new RegExp(escapeRegex(digits)) });
      } else if (/^\d{5}$/.test(tok)) {
        groups.push({ type: "zip", re: new RegExp("\\b" + tok + "\\b") });
      } else if (SEARCH_SYNONYMS[tok]) {
        var synRe = buildGroupRegex([tok].concat(SEARCH_SYNONYMS[tok]), false);
        if (synRe) groups.push({ type: "syn", re: synRe });
      } else {
        var rawRe = buildGroupRegex([tok], true);
        if (rawRe) groups.push({ type: "raw", re: rawRe });
      }
    }

    return groups;
  }

  function matchesCompiled(item, groups) {
    if (!groups || !groups.length) return true;
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i];
      if (g.type === "phone") {
        if ((!item.phoneDigits || item.phoneDigits.indexOf(g.digits) === -1) && !g.re.test(item.text)) {
          return false;
        }
      } else if (!g.re.test(item.text)) {
        return false;
      }
    }
    return true;
  }

  var cardIndex = cards.map(function (card) {
    var telEl = card.querySelector('a[href^="tel:"]');
    var rawDigits = telEl ? (telEl.getAttribute("href") || "").replace(/\D/g, "") : "";
    var d10 = rawDigits.length === 11 && rawDigits[0] === "1" ? rawDigits.slice(1) : rawDigits;
    var phoneDigits = d10 ? (rawDigits !== d10 ? rawDigits + " " + d10 : d10) : "";
    var baseSearch = card.dataset.search || card.textContent || "";
    var fullSearch = normText(baseSearch + " " + (card.dataset.bucket || "") + " " + (card.dataset.county || "") + " " + (card.dataset.city || "") + " " + phoneDigits);
    var isNoSsn = card.dataset.nossn !== undefined
      ? card.dataset.nossn === "1"
      : card.dataset.ssn !== "true";
    return {
      el: card,
      bucket: card.dataset.bucket || "",
      isNoSsn: isNoSsn,
      phoneDigits: phoneDigits,
      text: fullSearch,
    };
  });

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, 2600);
  }

  /* ---------- Save-to-Shortlist Sync (shared ncresources_saved_v1) ---------- */
  function loadSavedIds() {
    try {
      var raw = localStorage.getItem(SAVED_STORAGE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      var set = new Set();
      if (Array.isArray(arr)) {
        arr.forEach(function (v) {
          var n = Number(v);
          if (n) set.add(n);
        });
      }
      return set;
    } catch (_) {
      return new Set();
    }
  }

  function persistSavedIds() {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(Array.from(savedIds)));
    } catch (_) {
      // ignore storage errors in private browsing
    }
    syncSaveButtons();
    updateFloatingSavedPill();
  }

  function updateSingleSaveBtn(btn, isSaved) {
    btn.classList.toggle("is-saved", isSaved);
    btn.setAttribute("aria-pressed", isSaved ? "true" : "false");
    btn.setAttribute(
      "aria-label",
      isSaved
        ? (isEs ? "Quitar de mi lista" : "Remove from shortlist")
        : (isEs ? "Guardar en mi lista" : "Save to shortlist")
    );
    var labelSpan = btn.querySelector("[data-save-label]") || btn.querySelector("span");
    var savedText = isEs ? "Guardado ✓" : "Saved ✓";
    var unsavedText = isEs ? "Guardar" : "Save";
    if (labelSpan) {
      labelSpan.textContent = isSaved ? savedText : unsavedText;
    } else if (!btn.querySelector("svg")) {
      btn.textContent = isSaved ? savedText : unsavedText;
    }
  }

  function syncSaveButtons() {
    var btns = document.querySelectorAll(".seo-save-btn[data-save-id], .save-btn[data-save-id]");
    for (var i = 0; i < btns.length; i++) {
      var id = Number(btns[i].getAttribute("data-save-id"));
      if (!id) continue;
      updateSingleSaveBtn(btns[i], savedIds.has(id));
    }
  }

  var floatingSavedEl = null;
  function updateFloatingSavedPill() {
    if (document.getElementById("floatingSaved")) return; // homepage owns its own pill
    var count = savedIds.size;
    if (count === 0) {
      if (floatingSavedEl) floatingSavedEl.classList.add("is-hidden");
      return;
    }
    if (!floatingSavedEl) {
      floatingSavedEl = document.createElement("a");
      floatingSavedEl.id = "seoFloatingSaved";
      floatingSavedEl.className = "floating-saved";
      floatingSavedEl.href = isEs ? "/?lang=es&saved=1" : "/?saved=1";
      floatingSavedEl.setAttribute("aria-label", isEs ? "Abrir lista guardada" : "Open saved shortlist");
      floatingSavedEl.innerHTML =
        '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>' +
        '<span>' + escapeHtml(isEs ? "Lista guardada" : "Saved list") + "</span>" +
        '<span class="saved-badge" id="seoFloatingSavedCount">0</span>';
      document.body.appendChild(floatingSavedEl);
    }
    var countNode = floatingSavedEl.querySelector("#seoFloatingSavedCount");
    if (countNode) countNode.textContent = String(count);
    floatingSavedEl.classList.remove("is-hidden");
  }

  syncSaveButtons();
  updateFloatingSavedPill();

  window.addEventListener("storage", function (e) {
    if (e.key !== SAVED_STORAGE_KEY) return;
    savedIds = loadSavedIds();
    syncSaveButtons();
    updateFloatingSavedPill();
  });

  /* ---------- Zero / Low Results Deep-Link CTA on /county/* and /city/* ---------- */
  function readPlaceMeta() {
    var src = (searchInput && (searchInput.dataset.placeType || searchInput.dataset.placeName))
      ? searchInput.dataset
      : (filterBar && (filterBar.dataset.placeType || filterBar.dataset.placeName) ? filterBar.dataset : null);

    var placeType = src && src.placeType ? src.placeType : "";
    var placeName = src && src.placeName ? src.placeName : "";
    var totalCount = src && src.totalCount ? src.totalCount : "";

    if (!placeType || !placeName) {
      var docDs = document.documentElement.dataset || {};
      var pt = docDs.pageType || "";
      if (pt === "county" && docDs.county) {
        placeType = "county";
        placeName = docDs.county;
      } else if ((pt === "city" || pt === "spanish_city") && docDs.city) {
        placeType = "city";
        placeName = docDs.city;
      }
    }

    if (!totalCount && filterBar) {
      var countLine = filterBar.querySelector(".seo-count-line");
      if (countLine) {
        var m = countLine.textContent.match(/\(([\d,]+)\s+(?:total|en total)/i);
        if (m) totalCount = m[1];
      }
    }

    return placeType && placeName
      ? { placeType: placeType, placeName: placeName, totalCount: totalCount }
      : null;
  }

  var placeMeta = readPlaceMeta();
  var deepLinkCtaEl = document.getElementById("seoDeepLinkCta") || document.getElementById("seoZeroCta");

  function updateDeepLinkCta(rawQuery, visibleCount) {
    if (!placeMeta) return;
    var q = (rawQuery || "").trim();
    var shouldShow = q.length > 0 && visibleCount < 3;
    if (!shouldShow) {
      if (deepLinkCtaEl) deepLinkCtaEl.classList.add("is-hidden");
      return;
    }

    if (!deepLinkCtaEl) {
      deepLinkCtaEl = document.createElement("div");
      deepLinkCtaEl.id = "seoDeepLinkCta";
      deepLinkCtaEl.className = "seo-zero-cta seo-deep-cta";
      if (filterBar && filterBar.parentNode) {
        filterBar.insertAdjacentElement("afterend", deepLinkCtaEl);
      } else {
        var listings = document.querySelector(".seo-listings");
        if (listings && listings.parentNode) listings.insertAdjacentElement("beforebegin", deepLinkCtaEl);
      }
    }

    var params = new URLSearchParams();
    if (placeMeta.placeType === "county") {
      params.set("place", "county");
      params.set("county", placeMeta.placeName);
    } else {
      params.set("city", placeMeta.placeName);
    }
    params.set("q", q);
    if (isEs) params.set("lang", "es");
    if (noSsnOnly) params.set("nossn", "1");
    var href = "/?" + params.toString();

    var placeDisplay = placeMeta.placeType === "county" && !/county$/i.test(placeMeta.placeName)
      ? placeMeta.placeName + " County"
      : placeMeta.placeName;
    var totalNum = placeMeta.totalCount ? Number(String(placeMeta.totalCount).replace(/,/g, "")) : 0;
    var totalText = totalNum ? totalNum.toLocaleString() : "";

    var linkLabel = isEs
      ? "Buscar \"" + q + "\" en todos los " + (totalText ? totalText + " " : "") + "recursos de " + placeDisplay + " →"
      : "Search all " + (totalText ? totalText + " " : "") + placeDisplay + " listings for '" + q + "' →";

    var subText = isEs
      ? (visibleCount === 0
          ? "Esta página solo muestra programas destacados. Busca en el directorio completo:"
          : "Solo se muestran " + visibleCount + " destacados en esta página:")
      : (visibleCount === 0
          ? "This page only shows featured cards. Search the complete local directory:"
          : "Only " + visibleCount + " featured " + (visibleCount === 1 ? "card matches" : "cards match") + " on this page:");

    deepLinkCtaEl.innerHTML =
      "<p>" + escapeHtml(subText) + "</p>" +
      '<a class="tool-btn tool-btn-primary" href="' + escapeHtml(href) + '">' + escapeHtml(linkLabel) + "</a>";
    deepLinkCtaEl.classList.remove("is-hidden");
  }

  /* ---------- Filter Execution ---------- */
  function applyFilter() {
    if (!cardIndex.length) return 0;
    var rawQ = searchInput ? searchInput.value.trim() : "";
    var compiled = compileSearchQuery(rawQ);
    var visible = 0;

    for (var i = 0; i < cardIndex.length; i++) {
      var item = cardIndex[i];
      var matchCat = !activeCat || item.bucket === activeCat;
      var matchNoSsn = !noSsnOnly || item.isNoSsn;
      var matchQ = !compiled || matchesCompiled(item, compiled);
      var show = matchCat && matchNoSsn && matchQ;
      item.el.classList.toggle("is-hidden", !show);
      if (show) visible++;
    }

    sections.forEach(function (sec) {
      var anyVisible = sec.querySelector(".card:not(.is-hidden)");
      sec.classList.toggle("is-hidden", !anyVisible);
    });

    if (countEl) countEl.textContent = visible.toLocaleString();
    if (emptyEl) emptyEl.classList.toggle("is-hidden", visible > 0);
    updateDeepLinkCta(rawQ, visible);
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
      if (activeCat) {
        track("directory_filter", {
          help_category: activeCat,
          result_count: count,
        });
      }
    });
  });

  if (noSsnBtn) {
    noSsnBtn.addEventListener("click", function () {
      noSsnOnly = !noSsnOnly;
      noSsnBtn.classList.toggle("is-active", noSsnOnly);
      noSsnBtn.setAttribute("aria-pressed", noSsnOnly ? "true" : "false");
      var count = applyFilter();
      track("directory_filter", {
        filter_type: "no_ssn",
        filter_active: noSsnOnly ? 1 : 0,
        result_count: count,
      });
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      applyFilter();
      clearTimeout(searchTimer);
      var q = searchInput.value.trim();
      if (q.length >= 2) {
        searchTimer = setTimeout(function () {
          var latest = searchInput.value.trim();
          if (latest.length >= 2) {
            track("directory_search", {
              search_term: latest,
              result_count: lastVisibleCount,
              is_zero_results: lastVisibleCount === 0 ? 1 : 0,
            });
            if (lastVisibleCount === 0) {
              track("directory_search_empty", { search_term: latest });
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
      var q = normText(countySearch.value.trim());
      countyItems.forEach(function (el) {
        var text = normText(el.getAttribute("data-county-search") || "");
        el.classList.toggle("is-hidden", Boolean(q) && text.indexOf(q) === -1);
      });
    });
  }

  /* ---------- Back-to-Top Auto-Injected Button ---------- */
  if (!document.getElementById("backToTop")) {
    var btt = document.createElement("button");
    btt.type = "button";
    btt.id = "seoBackToTop";
    btt.className = "back-to-top is-hidden";
    btt.setAttribute("aria-label", isEs ? "Volver arriba" : "Back to top");
    btt.innerHTML =
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>';
    document.body.appendChild(btt);

    window.addEventListener("scroll", function () {
      btt.classList.toggle("is-hidden", window.scrollY <= 700);
    }, { passive: true });

    btt.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------- Share Text Helper ---------- */
  function buildShareText(card) {
    var lines = [];
    var nameEl = card.querySelector(".card-name");
    var locEl = card.querySelector(".card-loc-text");
    var telEl = card.querySelector('a.cta[href^="tel:"]');
    var webEl = card.querySelector('a.cta[href^="http"]:not([href*="maps."]):not([href*="/maps/"])');
    if (nameEl) lines.push(nameEl.textContent.trim());
    if (locEl) lines.push((isEs ? "Dirección: " : "Address: ") + locEl.textContent.replace(/\s+/g, " ").trim());
    if (telEl) lines.push((isEs ? "Teléfono: " : "Phone: ") + telEl.textContent.replace(/^(Call|Llamar(?:\s+al)?)\s*/i, "").trim());
    if (webEl) lines.push((isEs ? "Sitio web: " : "Website: ") + webEl.getAttribute("href"));
    lines.push(
      isEs
        ? "Encontrado en https://nc-resources.org/es (llama antes de ir)"
        : "Found via https://nc-resources.org/ (please call before going)"
    );
    return {
      title: nameEl ? nameEl.textContent.trim() : "NC Resources",
      text: lines.join("\n"),
    };
  }

  /* ---------- Delegated Click Handlers ---------- */
  document.addEventListener("click", function (e) {
    var target = e.target;
    if (!target || !target.closest) return;

    // 1. Print triggers (#seoPrintBtn, .seo-print-btn, [data-print-page])
    var printTrigger = target.closest("#seoPrintBtn, .seo-print-btn, [data-print-page]");
    if (printTrigger) {
      track("print_list", { help_category: activeCat || undefined });
      window.print();
      return;
    }

    // 2. Copy snippet button (e.g. partner embed snippet on about.html)
    var copyBtn = target.closest("[data-copy-target]");
    if (copyBtn) {
      var srcEl = document.getElementById(copyBtn.getAttribute("data-copy-target") || "");
      var textToCopy = srcEl ? srcEl.textContent.trim() : "";
      if (textToCopy && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(textToCopy).then(function () {
          showToast(isEs ? "Código HTML copiado" : "Copied HTML link snippet");
        }).catch(function () {});
      }
      return;
    }

    // 3. Save-to-Shortlist button (.seo-save-btn)
    var saveBtn = target.closest(".seo-save-btn");
    if (saveBtn) {
      var saveId = Number(saveBtn.getAttribute("data-save-id"));
      if (!saveId) return;
      var saveCard = saveBtn.closest(".card");
      var willSave = !savedIds.has(saveId);
      if (willSave) {
        savedIds.add(saveId);
        showToast(isEs ? "Guardado en tu lista" : "Added to your saved shortlist");
      } else {
        savedIds.delete(saveId);
        showToast(isEs ? "Quitado de tu lista" : "Removed from your saved shortlist");
      }
      persistSavedIds();
      track("resource_save", {
        action: willSave ? "save" : "remove",
        listing_id: String(saveId),
        county: saveCard && saveCard.dataset.county ? saveCard.dataset.county : undefined,
        city: saveCard && saveCard.dataset.city ? saveCard.dataset.city : undefined,
        help_category: saveCard && saveCard.dataset.bucket ? saveCard.dataset.bucket : undefined,
        card_position: saveCard ? getCardPosition(saveCard) : undefined,
      });
      return;
    }

    // 4. Structured "Report outdated info" issue choice (.report-issue-btn)
    var issueBtn = target.closest(".report-issue-btn");
    if (issueBtn) {
      var picker = issueBtn.closest(".report-picker");
      var issueCard = issueBtn.closest(".card");
      var flagTrigger = issueCard ? issueCard.querySelector(".report-outdated-btn, .seo-flag-btn") : null;
      var issueType = issueBtn.getAttribute("data-issue-type") || "other";
      var listingId = (issueCard && issueCard.dataset.listingId) || (flagTrigger && flagTrigger.getAttribute("data-listing-id")) || "";
      var agencyName = (flagTrigger && flagTrigger.getAttribute("data-agency")) ||
        (issueCard && issueCard.querySelector(".card-name") ? issueCard.querySelector(".card-name").textContent.trim() : "");

      track("resource_issue_flag", {
        issue_type: issueType,
        listing_id: listingId || undefined,
        agency_name: agencyName.slice(0, 100) || undefined,
        county: issueCard && issueCard.dataset.county ? issueCard.dataset.county : undefined,
        city: issueCard && issueCard.dataset.city ? issueCard.dataset.city : undefined,
        help_category: issueCard && issueCard.dataset.bucket ? issueCard.dataset.bucket : undefined,
      });

      if (flagTrigger) {
        flagTrigger.disabled = true;
        flagTrigger.textContent = isEs ? "Reportado — gracias" : "Flagged — thank you";
        flagTrigger.setAttribute("aria-expanded", "false");
      }
      if (picker) {
        var thanksText = isEs
          ? "Gracias por avisarnos — revisamos los reportes para mantener el directorio al día."
          : "Thanks for flagging this — we review reports to keep NC listings accurate.";
        var moreText = isEs ? "Más formas de ayudar" : "More ways to help";
        picker.innerHTML =
          '<span class="report-thanks">' +
          escapeHtml(thanksText) +
          ' <a href="/about#suggest">' + escapeHtml(moreText) + "</a></span>";
      }
      showToast(
        isEs
          ? "Gracias — marcado para revisión. Llama al 2-1-1 si necesitas ayuda ahora."
          : "Thanks — flagged for verification. Dial 2-1-1 for immediate help."
      );
      return;
    }

    // 5. Toggle structured "Report outdated info" inline picker (.report-outdated-btn / .seo-flag-btn)
    var flagBtn = target.closest(".report-outdated-btn, .seo-flag-btn");
    if (flagBtn && !flagBtn.disabled) {
      var flagCard = flagBtn.closest(".card");
      if (!flagCard) return;
      var existingPicker = flagCard.querySelector(".report-picker");
      if (existingPicker) {
        existingPicker.remove();
        flagBtn.setAttribute("aria-expanded", "false");
        return;
      }
      var newPicker = document.createElement("div");
      newPicker.className = "report-picker";
      newPicker.setAttribute("role", "group");
      newPicker.setAttribute("aria-label", isEs ? "Reportar información desactualizada" : "Report outdated info");
      newPicker.innerHTML = [
        '<button type="button" class="report-issue-btn" data-issue-type="phone_wrong">' + escapeHtml(isEs ? "Teléfono incorrecto" : "Phone wrong") + "</button>",
        '<button type="button" class="report-issue-btn" data-issue-type="hours_changed">' + escapeHtml(isEs ? "Horario cambió" : "Hours changed") + "</button>",
        '<button type="button" class="report-issue-btn" data-issue-type="closed_or_no_funds">' + escapeHtml(isEs ? "Cerrado / sin fondos" : "Closed / out of funds") + "</button>",
        '<button type="button" class="report-issue-btn" data-issue-type="wrong_address">' + escapeHtml(isEs ? "Dirección incorrecta" : "Wrong address") + "</button>",
      ].join("");
      var foot = flagCard.querySelector(".card-foot");
      if (foot && foot.parentNode) {
        foot.insertAdjacentElement("afterend", newPicker);
      } else {
        flagCard.appendChild(newPicker);
      }
      flagBtn.setAttribute("aria-expanded", "true");
      return;
    }

    // 6. Share button (.seo-share-btn)
    var shareBtn = target.closest(".seo-share-btn");
    if (shareBtn) {
      var shareCard = shareBtn.closest(".card");
      if (!shareCard) return;
      var payload = buildShareText(shareCard);
      track("resource_share", {
        county: shareCard.dataset.county || undefined,
        city: shareCard.dataset.city || undefined,
        help_category: shareCard.dataset.bucket || undefined,
        card_position: getCardPosition(shareCard),
      });
      if (navigator.share) {
        navigator.share(payload).catch(function () {});
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(payload.text).then(function () {
          showToast(
            isEs
              ? "Detalles copiados — listos para compartir"
              : "Copied listing details — ready to paste or text"
          );
        }).catch(function () {});
      }
    }
  });
})();
