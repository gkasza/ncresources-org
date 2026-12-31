/* NC Resources — Guided Crisis Triage Helper ("Start Here / What Do I Qualify For?")
 * Pure vanilla JS, zero external dependencies, strict CSP compliant (no inline styles or handlers).
 * Mounts inside #triageApp on /start (start.html).
 */
(function () {
  "use strict";

  var SAVED_STORAGE_KEY = "ncresources_saved_v1";
  var SSN_RE = /social security\s*(card|cards|number|numbers|num|#|information|info)|\bssn\b|\bssns\b|ss\s*card|ss#|social security or medicard/i;
  var SHORT_CODES = { 211: 1, 311: 1, 411: 1, 511: 1, 611: 1, 711: 1, 811: 1, 911: 1, 988: 1 };

  var ALL_NC_COUNTIES = [
    "Alamance", "Alexander", "Alleghany", "Anson", "Ashe", "Avery", "Beaufort", "Bertie",
    "Bladen", "Brunswick", "Buncombe", "Burke", "Cabarrus", "Caldwell", "Camden", "Carteret",
    "Caswell", "Catawba", "Chatham", "Cherokee", "Chowan", "Clay", "Cleveland", "Columbus",
    "Craven", "Cumberland", "Currituck", "Dare", "Davidson", "Davie", "Duplin", "Durham",
    "Edgecombe", "Forsyth", "Franklin", "Gaston", "Gates", "Graham", "Granville", "Greene",
    "Guilford", "Halifax", "Harnett", "Haywood", "Henderson", "Hertford", "Hoke", "Hyde",
    "Iredell", "Jackson", "Johnston", "Jones", "Lee", "Lenoir", "Lincoln", "Macon", "Madison",
    "Martin", "McDowell", "Mecklenburg", "Mitchell", "Montgomery", "Moore", "Nash",
    "New Hanover", "Northampton", "Onslow", "Orange", "Pamlico", "Pasquotank", "Pender",
    "Perquimans", "Person", "Pitt", "Polk", "Randolph", "Richmond", "Robeson", "Rockingham",
    "Rowan", "Rutherford", "Sampson", "Scotland", "Stanly", "Stokes", "Surry", "Swain",
    "Transylvania", "Tyrrell", "Union", "Vance", "Wake", "Warren", "Washington", "Watauga",
    "Wayne", "Wilkes", "Wilson", "Yadkin", "Yancey",
  ];

  var TOP_INITIAL_CITIES = [
    "Raleigh", "Charlotte", "Durham", "Greensboro", "Winston-Salem", "Fayetteville",
    "Cary", "Wilmington", "High Point", "Concord", "Asheville", "Greenville",
    "Gastonia", "Jacksonville", "Chapel Hill", "Burlington", "Rocky Mount", "Hickory",
    "Goldsboro", "Wilson", "New Bern", "Salisbury", "Monroe", "Boone", "Lumberton",
  ];

  var ACRONYMS = {
    NC: 1, USA: 1, US: 1, YMCA: 1, YWCA: 1, DSS: 1, WIC: 1, SNAP: 1, FNS: 1, VA: 1, VITA: 1,
    AARP: 1, UNC: 1, ECU: 1, ESL: 1, GED: 1, HIV: 1, AIDS: 1, HUD: 1, SRO: 1, DV: 1, EBT: 1,
    OTC: 1, LIEAP: 1, CIP: 1, SSI: 1, SSDI: 1, TEFAP: 1, DCRC: 1, CCSA: 1, NCAFCC: 1, NCCADV: 1,
    MANNA: 1, BRACE: 1, NC4VETS: 1, UMC: 1, AME: 1, PCUSA: 1, LGBTQ: 1, II: 1, III: 1, IV: 1,
    NW: 1, NE: 1, SW: 1, SE: 1, PO: 1, LLC: 1, INC: 1, ST: 1, MT: 1, HQ: 1, CC: 1, BATS: 1,
    CARE: 1, HOPE: 1, STEP: 1, ACTS: 1, SHIIP: 1, DHS: 1, HHS: 1, DHHS: 1, DPS: 1, MOM: 1,
    SHAC: 1, DEQ: 1, WAP: 1, NCHFA: 1, FCC: 1, GEM: 1, MTW: 1, CVAN: 1, FQHC: 1, CSBG: 1,
    NEMT: 1, NCDOT: 1, NCCAA: 1, NCCHCA: 1, NCCASA: 1, NCCEH: 1, SHP: 1, SVDP: 1, NAMI: 1,
    BHUC: 1, FBC: 1, CSLC: 1, MCO: 1, LME: 1, AAA: 1, VSO: 1, EBCI: 1, WDB: 1, SFMNP: 1,
    CENC: 1, NWNC: 1, SENC: 1, PHA: 1, USDA: 1, SSVF: 1,
  };
  var MINOR_WORDS = { of: 1, the: 1, and: 1, in: 1, for: 1, at: 1, by: 1, to: 1, on: 1, a: 1, an: 1, or: 1 };

  var NEEDS = [
    {
      id: "food",
      en: "Groceries / Food today",
      es: "Comida / Despensa hoy",
      buckets: ["Food & Meals"],
      primaryBucket: "Food & Meals",
      helpSlug: "food-and-meals",
    },
    {
      id: "rent",
      en: "Behind on rent / Eviction notice",
      es: "Atraso en renta / Aviso de desalojo",
      buckets: ["Rent / Housing Assistance"],
      primaryBucket: "Rent / Housing Assistance",
      helpSlug: "rent-and-housing",
    },
    {
      id: "utilities",
      en: "Electric / Gas / Water shutoff",
      es: "Corte de luz / Gas / Agua",
      buckets: ["Utilities"],
      primaryBucket: "Utilities",
      helpSlug: "utilities",
    },
    {
      id: "shelter",
      en: "Safe place to sleep tonight",
      es: "Lugar seguro para dormir hoy",
      buckets: ["Shelter"],
      primaryBucket: "Shelter",
      helpSlug: "emergency-shelter",
    },
    {
      id: "health",
      en: "Uninsured doctor / Dental / Prescriptions",
      es: "Médico / Dentista / Medicinas sin seguro",
      buckets: ["Healthcare / Medicaid"],
      primaryBucket: "Healthcare / Medicaid",
      helpSlug: "healthcare-and-medicaid",
    },
    {
      id: "family",
      en: "Baby / Formula / WIC / Daycare vouchers",
      es: "Bebé / Fórmula / WIC / Guardería",
      buckets: ["Childcare & Family Support", "Diapers & Baby Supplies"],
      primaryBucket: "Childcare & Family Support",
      helpSlug: "childcare-and-family",
    },
    {
      id: "goods",
      en: "Free furniture / Beds / Clothes / Laundry",
      es: "Muebles / Camas / Ropa / Lavandería gratis",
      buckets: ["Household Goods", "Clothing", "Personal Care & Hygiene"],
      primaryBucket: "Household Goods",
      helpSlug: "household-goods",
    },
    {
      id: "mental",
      en: "Free counseling / Crisis / Unsafe at home",
      es: "Consejería gratis / Crisis / Violencia en casa",
      buckets: ["Mental Health & Crisis"],
      primaryBucket: "Mental Health & Crisis",
      helpSlug: "mental-health-and-crisis",
    },
    {
      id: "tax",
      en: "Free 2027 tax filing / Financial hardship",
      es: "Impuestos gratis 2027 / Ayuda económica",
      buckets: ["Tax & Financial Help", "Other"],
      primaryBucket: "Tax & Financial Help",
      helpSlug: "tax-and-financial-help",
    },
  ];

  var QUALIFIERS = [
    { id: "noSsn", en: "No Social Security Number", es: "Sin número de Seguro Social (SSN)" },
    { id: "kidsUnder5", en: "Pregnant or child under 5", es: "Embarazada o niño menor de 5 años" },
    { id: "schoolKids", en: "School-age children", es: "Niños en edad escolar" },
    { id: "senior", en: "Age 60+", es: "Adulto mayor (60+)" },
    { id: "veteran", en: "Veteran / Military family", es: "Veterano / Familia militar" },
  ];

  var COPY = {
    en: {
      topNote: "Private & free · Nothing you enter is stored or sent anywhere.",
      step1Num: "Step 1",
      step1Title: "Where in North Carolina do you live?",
      step1Hint: "Enter a 5-digit NC ZIP code, city, or county name.",
      placeLabel: "NC ZIP code, city, or county",
      placePlaceholder: "e.g. 27701, Raleigh, Charlotte, or Buncombe County",
      step2Num: "Step 2",
      step2Title: "What do you need help with most? (Pick 1–3)",
      step2Hint: "Select up to 3 urgent needs to build a focused 1-page plan.",
      step3Num: "Step 3 (Optional)",
      step3Title: "Do any of these apply to your household?",
      step3Hint: "Helps unlock extra NC programs and filter No-SSN options.",
      showPlanBtn: "Show My Action Plan",
      resetBtn: "Start over",
      loadingData: "Loading verified North Carolina directory…",
      maxNeedsToast: "Select up to 3 urgent needs at a time — tap a selected need to swap.",
      needPlaceError: "Enter a valid North Carolina ZIP code (27000–28999), city, or county first.",
      needChoiceError: "Pick at least 1 urgent need in Step 2 to build your action plan.",
      matchedFrom: "Matched from",
      crisisHeading: "Immediate 24/7 Crisis & Emergency Numbers",
      crisisSub: "Free, confidential help you can call right now:",
      statewideHeading: "Statewide Programs You Likely Qualify For",
      statewideSub: "Official North Carolina benefits & statewide programs matched to your answers:",
      localHeadingPrefix: "Top Verified Local Agencies in",
      localSub: "Call before visiting to confirm hours and funding. Tap the bookmark to add to your shortlist.",
      noSsnActiveNote: "Filtered to listings that do not list a Social Security number requirement.",
      saveAllBtn: "Save All to Shortlist",
      savedAllToast: "Saved all plan listings to your shortlist",
      copyPlanBtn: "Copy / Share Plan",
      copiedPlanToast: "Copied action plan — ready to paste or text",
      printPlanBtn: "Print 1-Page Plan",
      flyerBtnPrefix: "1-Page Printable",
      flyerBtnSuffix: "County QR Flyer",
      viewShortlist: "View Saved Shortlist",
      allCountyLink: "Browse all",
      countyLinkSuffix: "County listings →",
      moreNeedLink: "See all local",
      statewideFallbackNote: "Limited local listings matched in this county — showing verified Statewide NC programs that serve",
      callLabel: "Call",
      directionsLabel: "Directions",
      websiteLabel: "Website",
      saveLabel: "Save",
      savedLabel: "Saved ✓",
      savedToast: "Added to your saved shortlist",
      removedToast: "Removed from your saved shortlist",
      whoLabel: "Who:",
      bringLabel: "Bring:",
      ssnBadge: "SSN Required",
      verifiedBadge: "Verified",
      statewideBadge: "Statewide NC",
      addrMissing: "Address not listed — call before visiting",
      loadFailTitle: "Could not load the NC directory file.",
      loadFailBody: "Please refresh and try again, or dial 2-1-1 right now for free 24/7 referrals.",
      guideBtn: "Read step-by-step guide",
      hubBtn: "Browse NC hub",
      applyBtn: "Apply / Official info",
    },
    es: {
      topNote: "Privado y gratis · Nada de lo que escribes se guarda ni se envía.",
      step1Num: "Paso 1",
      step1Title: "¿En qué parte de Carolina del Norte vives?",
      step1Hint: "Escribe tu código postal (ZIP) de NC, ciudad o condado.",
      placeLabel: "Código postal de NC, ciudad o condado",
      placePlaceholder: "ej. 27701, Raleigh, Charlotte o Wake County",
      step2Num: "Paso 2",
      step2Title: "¿Con qué necesitas ayuda urgente? (Elige 1–3)",
      step2Hint: "Selecciona hasta 3 necesidades para crear un plan de 1 página.",
      step3Num: "Paso 3 (Opcional)",
      step3Title: "¿Aplica alguna de estas situaciones en tu hogar?",
      step3Hint: "Desbloquea programas extra de NC y filtra opciones sin Seguro Social.",
      showPlanBtn: "Ver Mi Plan de Acción",
      resetBtn: "Empezar de nuevo",
      loadingData: "Cargando el directorio verificado de Carolina del Norte…",
      maxNeedsToast: "Selecciona hasta 3 necesidades a la vez — toca una seleccionada para cambiarla.",
      needPlaceError: "Ingresa un código postal válido de NC (27000–28999), ciudad o condado.",
      needChoiceError: "Elige al menos 1 necesidad urgente en el Paso 2 para ver tu plan.",
      matchedFrom: "Encontrado por",
      crisisHeading: "Líneas Inmediatas de Crisis y Emergencia 24/7",
      crisisSub: "Ayuda gratuita y confidencial a la que puedes llamar ahora mismo:",
      statewideHeading: "Programas Estatales para los que Probablemente Calificas",
      statewideSub: "Beneficios oficiales y programas estatales de NC según tus respuestas:",
      localHeadingPrefix: "Principales Agencias Locales Verificadas en el Condado de",
      localSub: "Llama antes de ir para confirmar horarios y fondos. Toca Guardar para añadir a tu lista.",
      noSsnActiveNote: "Filtrado a programas que no requieren número de Seguro Social (SSN).",
      saveAllBtn: "Guardar Todo en Mi Lista",
      savedAllToast: "Todos los recursos del plan se guardaron en tu lista",
      copyPlanBtn: "Copiar / Compartir Plan",
      copiedPlanToast: "Plan copiado — listo para pegar o enviar por mensaje",
      printPlanBtn: "Imprimir Plan de 1 Página",
      flyerBtnPrefix: "Volante QR de 1 Página — Condado de",
      flyerBtnSuffix: "",
      viewShortlist: "Ver Mi Lista Guardada",
      allCountyLink: "Ver todos los recursos del Condado de",
      countyLinkSuffix: "→",
      moreNeedLink: "Ver todos en",
      statewideFallbackNote: "Hay pocos listados locales en este condado — mostrando programas estatales verificados que sirven al Condado de",
      callLabel: "Llamar",
      directionsLabel: "Cómo llegar",
      websiteLabel: "Sitio web",
      saveLabel: "Guardar",
      savedLabel: "Guardado ✓",
      savedToast: "Guardado en tu lista",
      removedToast: "Quitado de tu lista",
      whoLabel: "Quién:",
      bringLabel: "Traer:",
      ssnBadge: "Requiere SSN",
      verifiedBadge: "Verificado",
      statewideBadge: "Estatal NC",
      addrMissing: "Dirección no disponible — llama antes de ir",
      loadFailTitle: "No se pudo cargar el directorio de NC.",
      loadFailBody: "Recarga la página o llama gratis al 2-1-1 las 24 horas (atención en español).",
      guideBtn: "Ver guía paso a paso",
      hubBtn: "Ver categoría en NC",
      applyBtn: "Solicitar / Info oficial",
    },
  };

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

  function slugify(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function formatAgencyName(name) {
    if (!name) return "";
    var letters = name.replace(/[^a-zA-Z]/g, "");
    if (!letters) return name;
    var upperRatio = (letters.match(/[A-Z]/g) || []).length / letters.length;
    if (upperRatio < 0.85 || letters.length < 5) return name;
    var words = name.split(/(\s+|-|\/)/);
    var wordIndex = 0;
    return words
      .map(function (part) {
        if (/^(\s+|-|\/)$/.test(part)) return part;
        var clean = part.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
        var isFirst = wordIndex === 0;
        wordIndex++;
        if (ACRONYMS[clean]) return part.toUpperCase();
        var lower = part.toLowerCase();
        if (!isFirst && MINOR_WORDS[lower]) return lower;
        return lower.replace(/[a-z]/, function (c) { return c.toUpperCase(); });
      })
      .join("");
  }

  function telHref(phone) {
    if (!phone) return null;
    var digits = String(phone).replace(/\D/g, "");
    if (SHORT_CODES[digits]) return "tel:" + digits;
    if (digits.length < 7) return null;
    return "tel:" + (digits.length === 10 ? "+1" + digits : digits);
  }

  function mapsHref(addr, city, zip) {
    if (!addr || city === "Statewide") return null;
    var parts = [addr, city, "NC", zip].filter(Boolean);
    if (!parts.length) return null;
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(parts.join(", "));
  }

  function ensureProtocol(url) {
    if (!url) return null;
    var stripped = String(url).trim().replace(/^https?:\/\//i, "");
    if (/\s/.test(stripped)) return null;
    if (!/^[\w.-]+\.[a-z]{2,}/i.test(stripped)) return null;
    return /^https?:\/\//i.test(url) ? url : "https://" + stripped;
  }

  function requiresSSN(r) {
    return Boolean(r && (r.requires_ssn || (r.documents && SSN_RE.test(r.documents))));
  }

  function flagFor(notes, noContact) {
    if (noContact) return "caution";
    if (!notes) return null;
    var n = notes.toLowerCase();
    if (n.indexOf("critical") !== -1 || n.indexOf("safety-critical") !== -1) return "critical";
    if (
      n.indexOf("phone confirmation") !== -1 ||
      n.indexOf("recommend phone") !== -1 ||
      n.indexOf("unreachable") !== -1 ||
      n.indexOf("no longer active") !== -1 ||
      n.indexOf("dead") !== -1 ||
      n.indexOf("waitlist") !== -1 ||
      n.indexOf("closed") !== -1 ||
      n.indexOf("audit ") !== -1
    ) return "caution";
    return null;
  }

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

  function persistSavedIds(savedIds) {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(Array.from(savedIds)));
    } catch (_) {
      // ignore storage errors
    }
  }

  /* ---------- Statewide Program Eligibility Rules ---------- */
  function matchStatewidePrograms(needsSet, qualSet, lang) {
    var es = lang === "es";
    var hasNeed = function (id) { return needsSet.has(id); };
    var hasQ = function (id) { return qualSet.has(id); };
    var programs = [];

    if (hasNeed("food") || (hasNeed("family") && hasQ("kidsUnder5"))) {
      programs.push({
        id: "snap",
        badge: es ? "Comida · 7 Días de Emergencia" : "Food · 7-Day Emergency Option",
        title: es ? "SNAP Acelerado (7 Días) y NC ePASS" : "Expedited 7-Day SNAP & NC ePASS",
        desc: hasQ("noSsn")
          ? (es
              ? "Los padres sin SSN pueden solicitar SNAP solo para sus hijos ciudadanos (padre no solicitante). Hogares con ingresos muy bajos o renta+servicios mayores a sus ingresos reciben su tarjeta EBT en 7 días."
              : "Parents without an SSN can apply for SNAP strictly for eligible U.S.-citizen children (non-applicant parent). Households with very low income or rent + utilities above monthly income qualify for 7-day Expedited EBT.")
          : (es
              ? "Solicita beneficios mensuales de comida (FNS/SNAP) en línea en epass.nc.gov o en el DSS de tu condado. Si tu renta y servicios superan tus ingresos o tienes menos de $150, NC DSS debe procesar tu tarjeta en 7 días."
              : "Apply online at epass.nc.gov or your county DSS office. If your household has under $150/mo income or your rent + utilities exceed monthly income, NC DSS must issue emergency SNAP within 7 calendar days."),
        primaryUrl: "https://epass.nc.gov/",
        primaryLabel: es ? "Solicitar en NC ePASS" : "Apply at NC ePASS",
        external: true,
        guideUrl: "/guides/nc-snap-food-stamps-epass",
        hubUrl: es ? "/ayuda/comida-y-despensas" : "/help/food-and-meals",
      });
    }

    if (hasNeed("utilities")) {
      programs.push({
        id: "cip_lieap",
        badge: es ? "Luz y Calefacción · Hasta $600" : "Utility Shutoff · Up to $600",
        title: es ? "CIP ($600 por Corte) y LIEAP de Calefacción" : "CIP ($600 Shutoff Aid) & LIEAP Heating Help",
        desc: hasQ("senior")
          ? (es
              ? "CIP paga hasta $600 al año fiscal directo a tu compañía ante un aviso de corte. Como adulto mayor de 60+, tienes prioridad temprana en diciembre para LIEAP (calefacción de invierno)."
              : "NC's Crisis Intervention Program (CIP) pays up to $600/fiscal year directly to your utility for shutoff notices. Households age 60+ also get early December priority for LIEAP winter heating grants.")
          : (es
              ? "El Programa de Intervención de Crisis (CIP) está abierto todo el año y paga hasta $600 directo a tu compañía de luz/gas si tienes aviso de corte. LIEAP ofrece un pago anual adicional de calefacción en invierno."
              : "NC's Crisis Intervention Program (CIP) is open year-round and pays up to $600/fiscal year directly to your utility company for heating/cooling shutoff notices, plus seasonal LIEAP heating payments."),
        primaryUrl: "https://epass.nc.gov/",
        primaryLabel: es ? "Solicitar en NC ePASS" : "Apply at NC ePASS",
        external: true,
        guideUrl: "/guides/nc-utility-bill-help-lieap-cip",
        hubUrl: es ? "/ayuda/luz-gas-y-agua" : "/help/utilities",
      });
    }

    if (hasNeed("health") || hasNeed("mental")) {
      programs.push({
        id: "medicaid",
        badge: es ? "Cobertura Médica y Salud Mental" : "Medical & Behavioral Coverage",
        title: hasQ("noSsn")
          ? (es ? "Clínicas FQHC (Sin SSN) y Medicaid de Emergencia" : "Sliding-Scale FQHCs (No SSN) & Emergency Medicaid")
          : (es ? "Expansión de NC Medicaid (Adultos 19–64)" : "NC Medicaid Expansion (Adults 19–64)"),
        desc: hasQ("noSsn")
          ? (es
              ? "Los Centros de Salud Comunitarios (FQHC) atienden sin seguro y sin pedir SSN usando escala de ingresos. Los hijos ciudadanos califican para NC Medicaid regular y Medicaid de Emergencia cubre emergencias hospitalarias."
              : "Federally Qualified Health Centers (FQHCs) treat patients on a sliding fee scale regardless of insurance or SSN. U.S.-citizen children can enroll in NC Medicaid, and Emergency Medicaid covers emergency hospital care.")
          : (es
              ? "NC Medicaid ahora cubre a adultos de 19 a 64 años con ingresos hasta el 138% del nivel de pobreza — incluye visitas médicas, dentista, recetas, transporte médico gratis (NEMT) y consejería de salud mental."
              : "Expanded NC Medicaid covers adults 19–64 earning up to 138% FPL — including doctor visits, adult dental care, prescriptions, free medical rides (NEMT), and mental health counseling."),
        primaryUrl: "https://epass.nc.gov/",
        primaryLabel: es ? "Verificar en NC ePASS" : "Apply at NC ePASS",
        external: true,
        guideUrl: "/guides/nc-free-medical-dental-medicaid",
        hubUrl: es ? "/ayuda/clinicas-gratis-y-medicaid" : "/help/healthcare-and-medicaid",
      });
    }

    if (hasNeed("health")) {
      programs.push({
        id: "medassist",
        badge: es ? "Farmacia Gratuita por Correo" : "Free Mail-Order Pharmacy",
        title: es ? "NC MedAssist (Medicinas Recetadas Gratis)" : "NC MedAssist (Free Prescriptions Statewide)",
        desc: es
          ? "Medicamentos recetados de marca y genéricos gratis por correo en los 100 condados de NC para residentes sin seguro médico (ingresos ≤ 300% FPL), además de eventos gratuitos de medicinas sin receta."
          : "Free brand-name and generic prescriptions mailed anywhere in all 100 NC counties for uninsured residents at or below 300% FPL, plus mobile free OTC medicine giveaways.",
        primaryUrl: "tel:+18663311348",
        primaryLabel: es ? "Llamar 1-866-331-1348" : "Call 1-866-331-1348",
        external: false,
        guideUrl: "/guides/nc-free-medical-dental-medicaid",
        hubUrl: es ? "/ayuda/clinicas-gratis-y-medicaid" : "/help/healthcare-and-medicaid",
      });
    }

    if (hasQ("kidsUnder5") || hasNeed("family")) {
      programs.push({
        id: "wic",
        badge: es ? "Sin Seguro Social · Bebés y Embarazo" : "No SSN Required · Infants & Pregnancy",
        title: es ? "WIC de Carolina del Norte (Fórmula y Alimentos)" : "NC WIC Nutrition & Infant Formula (No SSN)",
        desc: es
          ? "Alimentos nutritivos gratis, fórmula infantil y apoyo de lactancia a través del departamento de salud de tu condado para mujeres embarazadas, madres recientes y niños menores de 5 años. No pide SSN."
          : "Free healthy groceries, infant formula, and breastfeeding support through your county public health department for pregnant/postpartum women and children under 5. No SSN required.",
        primaryUrl: null,
        primaryLabel: null,
        external: false,
        guideUrl: "/guides/nc-snap-food-stamps-epass",
        hubUrl: es ? "/ayuda/panales-y-bebe" : "/help/diapers-and-baby-supplies",
      });
    }

    if (hasNeed("family")) {
      programs.push({
        id: "childcare",
        badge: es ? "Vales de Guardería y Pre-K" : "Daycare Vouchers & NC Pre-K",
        title: es ? "Subsidio de Cuidado Infantil, Smart Start y NC Pre-K" : "NC Child Care Subsidy, Smart Start & NC Pre-K",
        desc: es
          ? "Solicita vales de guardería subsidiada a través del DSS de tu condado o Smart Start, además de NC Pre-K y Head Start gratuitos para niños de 3 a 4 años."
          : "Apply for NC Subsidized Child Care vouchers through your county DSS or local Smart Start partnership, plus free NC Pre-K and Head Start for eligible 3- and 4-year-olds.",
        primaryUrl: null,
        primaryLabel: null,
        external: false,
        guideUrl: null,
        hubUrl: es ? "/ayuda/cuidado-infantil-y-familia" : "/help/childcare-and-family",
      });
    }

    if (
      (hasQ("schoolKids") && (hasNeed("shelter") || hasNeed("rent") || hasNeed("utilities") || hasNeed("food"))) ||
      (hasNeed("shelter") && hasNeed("family"))
    ) {
      programs.push({
        id: "mckinney_vento",
        badge: es ? "Derecho Federal Escolar · Sin SSN" : "Federal School Right · No SSN",
        title: es ? "Enlace Escolar McKinney-Vento (Transporte y Apoyo)" : "McKinney-Vento School Homeless Liaison",
        desc: es
          ? "Cada distrito escolar público de NC tiene un enlace McKinney-Vento que brinda transporte escolar inmediato, comidas gratis, útiles y referencias de vivienda — incluso si viven en motel o con familiares."
          : "Every NC public school district has a McKinney-Vento liaison who provides immediate school transportation, free meals, supplies, and family housing referrals — even if doubled up or in a motel.",
        primaryUrl: null,
        primaryLabel: null,
        external: false,
        guideUrl: "/guides/nc-emergency-shelter-and-housing",
        hubUrl: es ? "/ayuda/refugios-de-emergencia" : "/help/emergency-shelter",
      });
    }

    if (hasNeed("rent") || hasNeed("tax") || (hasNeed("family") && hasNeed("utilities"))) {
      programs.push({
        id: "work_first",
        badge: es ? "Efectivo de Emergencia · Familias" : "One-Time Crisis Grant · Families",
        title: es ? "Work First Emergency Assistance y Benefit Diversion" : "Work First Benefit Diversion & Emergency Assistance",
        desc: es
          ? "A través del DSS de tu condado, familias con hijos menores que enfrentan un atraso puntual de renta, corte de luz o reparación de auto pueden calificar para un pago único de crisis (Benefit Diversion) sin activar un caso mensual."
          : "Through your county DSS, families with minor children facing a one-time rent, utility, or car-repair crisis may qualify for Work First Emergency Assistance or a lump-sum Benefit Diversion grant.",
        primaryUrl: "https://epass.nc.gov/",
        primaryLabel: es ? "Info en NC ePASS" : "Apply / Check at NC ePASS",
        external: true,
        guideUrl: "/guides/nc-eviction-and-rent-help",
        hubUrl: es ? "/ayuda/renta-y-vivienda" : "/help/rent-and-housing",
      });
    }

    if (hasQ("veteran")) {
      programs.push({
        id: "nc4vets_ssvf",
        badge: es ? "Veteranos y Familias Militares" : "Veterans & Military Families",
        title: es ? "NC4VETS y SSVF (Renta, Depósitos y Crisis)" : "NC4VETS & SSVF Rapid Housing / Financial Aid",
        desc: es
          ? "Fondos dedicados para veteranos en los 100 condados de NC: subvenciones SSVF para renta atrasada, depósitos de seguridad y facturas, además de la línea 24/7 para veteranos sin hogar (1-877-424-3838)."
          : "Dedicated statewide veteran benefits across all 100 NC counties: SSVF rapid re-housing grants for past-due rent, security deposits, and utilities, plus 24/7 VA Homeless support (1-877-424-3838).",
        primaryUrl: "tel:+18446248387",
        primaryLabel: es ? "Llamar NC4VETS 1-844-624-8387" : "Call NC4VETS 1-844-624-8387",
        external: false,
        guideUrl: "/guides/nc-eviction-and-rent-help",
        hubUrl: "/statewide",
      });
    }

    if (hasNeed("tax") || (hasQ("senior") && (hasNeed("utilities") || hasNeed("rent")))) {
      programs.push({
        id: "vita",
        badge: es ? "Impuestos Gratis · Reembolso EITC" : "100% Free Tax Prep · Max Refund",
        title: es ? "IRS VITA, AARP Tax-Aide y MyFreeTaxes" : "IRS VITA, AARP Tax-Aide & MyFreeTaxes",
        desc: es
          ? "Preparadores certificados por el IRS hacen tus impuestos federales y de NC gratis para que reclames el Crédito por Ingreso del Trabajo (EITC) y Crédito Tributario por Hijos. También en línea en MyFreeTaxes.com."
          : "IRS-certified volunteers prepare federal and NC state returns 100% free (including AARP Tax-Aide for adults 50+ and seniors) so you keep every dollar of EITC and Child Tax Credit refunds — or file free online at MyFreeTaxes.com.",
        primaryUrl: "https://myfreetaxes.com/",
        primaryLabel: es ? "Ir a MyFreeTaxes.com" : "File Free at MyFreeTaxes",
        external: true,
        guideUrl: null,
        hubUrl: es ? "/ayuda/impuestos-y-finanzas" : "/help/tax-and-financial-help",
      });
    }

    if (hasNeed("goods")) {
      programs.push({
        id: "shp",
        badge: es ? "Camas Gratis y Bancos de Muebles" : "Free Kids' Beds & Furniture Banks",
        title: es ? "Sleep in Heavenly Peace y Bancos de Muebles en NC" : "Sleep in Heavenly Peace & NC Furniture Banks",
        desc: es
          ? "Capítulos locales de Sleep in Heavenly Peace entregan camas, colchones y sábanas gratis para niños de 3 a 17 años. Además, bancos regionales de muebles, roperos gratis y noches de lavandería gratuita ayudan a equipar tu hogar."
          : "Local Sleep in Heavenly Peace chapters build and deliver free beds, mattresses, and bedding for kids ages 3–17. Regional furniture banks, Habitat ReStores, clothing closets, and free laundry ministries help outfit your home.",
        primaryUrl: null,
        primaryLabel: null,
        external: false,
        guideUrl: null,
        hubUrl: es ? "/ayuda/muebles-y-hogar" : "/help/household-goods",
      });
    }

    if (hasNeed("shelter")) {
      programs.push({
        id: "shelter_ce",
        badge: es ? "Ingreso Coordinado 24/7" : "24/7 Coordinated Entry",
        title: es ? "Refugios de Emergencia y Entrada Coordinada (2-1-1)" : "NC Coordinated Entry & Overnight Shelter Intake",
        desc: es
          ? "Antes de viajar a un refugio, llama al 2-1-1 para conocer camas disponibles hoy, refugios familiares, albergues por clima frío y programas de realojamiento rápido en tu condado."
          : "Call 2-1-1 before traveling to check open shelter beds tonight, family shelter waitlists, cold-weather overflow, and rapid re-housing intake in your county.",
        primaryUrl: "tel:211",
        primaryLabel: es ? "Llamar 2-1-1 ahora" : "Call 2-1-1 now",
        external: false,
        guideUrl: "/guides/nc-emergency-shelter-and-housing",
        hubUrl: es ? "/ayuda/refugios-de-emergencia" : "/help/emergency-shelter",
      });
    }

    if (hasNeed("mental")) {
      programs.push({
        id: "mental_mco",
        badge: es ? "Apoyo Confidencial 24/7" : "24/7 Confidential Support",
        title: es ? "988 (Opción 2 Español), NC Peer Warmline y LME/MCO" : "988 Lifeline, NC Peer Warmline & Regional LME/MCO",
        desc: es
          ? "Llama o escribe al 988 (opción 2 para español), habla con un par las 24 horas en NC Peer Warmline (1-855-733-7762) o acude a atención urgente de salud mental sin seguro a través de tu LME/MCO regional."
          : "Call or text 988 anytime, reach a trained peer 24/7 via NC Peer Warmline (1-855-733-7762), or access uninsured counseling and Mobile Crisis through your regional NC behavioral health LME/MCO.",
        primaryUrl: "tel:+18557337762",
        primaryLabel: es ? "NC Peer Warmline 1-855-733-7762" : "Call NC Peer Warmline",
        external: false,
        guideUrl: null,
        hubUrl: es ? "/ayuda/salud-mental-y-crisis" : "/help/mental-health-and-crisis",
      });
    }

    if (hasQ("noSsn")) {
      programs.push({
        id: "nossn_hub",
        badge: es ? "9,700+ Programas Sin SSN" : "9,700+ No-SSN Programs",
        title: es ? "Directorio de Ayuda Sin Seguro Social en NC" : "No-SSN Community Assistance Across NC",
        desc: es
          ? "La mayoría de las despensas de comida, clínicas comunitarias FQHC, WIC, bancos de pañales, roperos y refugios de emergencia en NC atienden sin pedir número de Seguro Social."
          : "Most local food pantries, sliding-scale FQHCs, WIC clinics, diaper banks, clothing closets, and emergency shelters across North Carolina serve households without requiring a Social Security number.",
        primaryUrl: null,
        primaryLabel: null,
        external: false,
        guideUrl: null,
        hubUrl: es ? "/ayuda/sin-seguro-social" : "/help/no-ssn-required",
      });
    }

    return programs;
  }

  /* ---------- Main Application Mount ---------- */
  function init() {
    var root = document.getElementById("triageApp");
    if (!root) return;

    var params = new URLSearchParams(window.location.search);
    var state = {
      lang: (params.get("lang") === "es" || document.documentElement.lang === "es") ? "es" : "en",
      placeInput: (params.get("zip") || params.get("city") || params.get("county") || "").trim(),
      selectedNeeds: new Set(),
      qualifiers: new Set(),
      hasSubmitted: false,
      lastRenderedIds: [],
      lastPlanText: "",
    };

    var initialNeeds = (params.get("need") || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    var validNeedIds = new Set(NEEDS.map(function (n) { return n.id; }));
    initialNeeds.forEach(function (nid) {
      if (validNeedIds.has(nid) && state.selectedNeeds.size < 3) state.selectedNeeds.add(nid);
    });
    if (params.get("nossn") === "1") state.qualifiers.add("noSsn");

    var savedIds = loadSavedIds();
    var dataState = {
      loaded: false,
      loading: false,
      error: null,
      promise: null,
      generatedAt: "",
      zipToCounty: new Map(),
      cityToCounty: new Map(),
      countyNormToName: new Map(),
      countyToRows: new Map(),
      statewideRows: [],
      allCities: [],
    };

    ALL_NC_COUNTIES.forEach(function (c) {
      dataState.countyNormToName.set(normText(c), c);
      dataState.countyNormToName.set(normText(c + " county"), c);
    });

    var toastEl = document.getElementById("toast");
    var toastTimer = null;
    function showToast(msg) {
      if (!toastEl) {
        toastEl = document.createElement("div");
        toastEl.id = "toast";
        toastEl.className = "toast";
        toastEl.setAttribute("role", "status");
        toastEl.setAttribute("aria-live", "polite");
        toastEl.setAttribute("aria-atomic", "true");
        document.body.appendChild(toastEl);
      }
      toastEl.textContent = msg;
      toastEl.classList.add("is-visible");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toastEl.classList.remove("is-visible");
      }, 2600);
    }

    function t(key) {
      return (COPY[state.lang] && COPY[state.lang][key]) || COPY.en[key] || key;
    }

    function rankRow(r, generatedAt, boostCityNorm, boostZip) {
      var score = 0;
      if (boostZip && r.zip && String(r.zip).padStart(5, "0").slice(0, 5) === boostZip) score += 8;
      if (boostCityNorm && r.city && normText(r.city) === boostCityNorm) score += 5;
      if (generatedAt && r.last_verified === generatedAt) score += 4;
      if (telHref(r.phone)) score += 3;
      if (ensureProtocol(r.website)) score += 2;
      if (r.address) score += 2;
      if (r.schedule) score += 1;
      if (flagFor(r.notes, !telHref(r.phone) && !ensureProtocol(r.website))) score -= 6;
      return score;
    }

    function ensureDataLoaded() {
      if (dataState.loaded) return Promise.resolve(dataState);
      if (dataState.promise) return dataState.promise;
      dataState.loading = true;
      dataState.promise = fetch("/data.json", { mode: "cors", credentials: "omit" })
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then(function (json) {
          dataState.generatedAt = json.generated_at || "";
          var zipCounts = new Map();
          var cityCounts = new Map();
          var rows = Array.isArray(json.rows) ? json.rows : [];

          for (var i = 0; i < rows.length; i++) {
            var r = rows[i];
            var isSw = r.county === "Statewide" || r.city === "Statewide";
            if (isSw) {
              dataState.statewideRows.push(r);
            }
            if (r.county && r.county !== "Statewide") {
              if (!dataState.countyToRows.has(r.county)) {
                dataState.countyToRows.set(r.county, []);
              }
              dataState.countyToRows.get(r.county).push(r);
              dataState.countyNormToName.set(normText(r.county), r.county);
              dataState.countyNormToName.set(normText(r.county + " county"), r.county);

              if (r.zip) {
                var z = String(r.zip).padStart(5, "0").slice(0, 5);
                if (/^\d{5}$/.test(z)) {
                  if (!zipCounts.has(z)) zipCounts.set(z, Object.create(null));
                  var zObj = zipCounts.get(z);
                  zObj[r.county] = (zObj[r.county] || 0) + 1;
                }
              }
              if (r.city && r.city !== "Statewide") {
                var cNorm = normText(r.city);
                if (!cityCounts.has(cNorm)) cityCounts.set(cNorm, { label: r.city, counties: Object.create(null), total: 0 });
                var cObj = cityCounts.get(cNorm);
                cObj.counties[r.county] = (cObj.counties[r.county] || 0) + 1;
                cObj.total++;
              }
            }
          }

          zipCounts.forEach(function (counts, z) {
            var bestCounty = "";
            var bestN = -1;
            Object.keys(counts).forEach(function (c) {
              if (counts[c] > bestN) {
                bestN = counts[c];
                bestCounty = c;
              }
            });
            if (bestCounty) dataState.zipToCounty.set(z, bestCounty);
          });

          var cityList = [];
          cityCounts.forEach(function (entry, cNorm) {
            var bestCounty = "";
            var bestN = -1;
            Object.keys(entry.counties).forEach(function (c) {
              if (entry.counties[c] > bestN) {
                bestN = entry.counties[c];
                bestCounty = c;
              }
            });
            if (bestCounty) {
              dataState.cityToCounty.set(cNorm, { county: bestCounty, city: entry.label });
              cityList.push({ label: entry.label, county: bestCounty, total: entry.total });
            }
          });
          cityList.sort(function (a, b) { return b.total - a.total; });
          dataState.allCities = cityList;

          dataState.loaded = true;
          dataState.loading = false;
          dataState.error = null;
          populateDatalist();
          return dataState;
        })
        .catch(function (err) {
          dataState.loading = false;
          dataState.promise = null;
          dataState.error = err && err.message ? err.message : "Fetch failed";
          throw err;
        });
      return dataState.promise;
    }

    function resolvePlace(raw) {
      var trimmed = (raw || "").trim();
      if (!trimmed) return null;

      // 1. 5-digit NC ZIP code
      var zipMatch = trimmed.match(/\b(\d{5})\b/);
      if (zipMatch) {
        var z = zipMatch[1];
        if (dataState.zipToCounty.has(z)) {
          return { county: dataState.zipToCounty.get(z), matchLabel: "ZIP " + z, zip: z, cityNorm: "" };
        }
        var zNum = parseInt(z, 10);
        if (zNum >= 27000 && zNum <= 28999 && dataState.zipToCounty.size > 0) {
          var prefix = z.slice(0, 3);
          var nearestCounty = "";
          var bestDist = 40;
          dataState.zipToCounty.forEach(function (county, keyZip) {
            if (keyZip.slice(0, 3) === prefix) {
              var dist = Math.abs(parseInt(keyZip, 10) - zNum);
              if (dist < bestDist) {
                bestDist = dist;
                nearestCounty = county;
              }
            }
          });
          if (nearestCounty) {
            return { county: nearestCounty, matchLabel: "ZIP " + z, zip: z, cityNorm: "" };
          }
        }
      }

      // Normalize text, strip trailing ", NC" or "NC"
      var cleaned = normText(trimmed)
        .replace(/,\s*nc\b/g, "")
        .replace(/\s+nc$/g, "")
        .replace(/^condado de\s+/g, "")
        .trim();
      var withoutCounty = cleaned.replace(/\s+county$/g, "").trim();

      // 2. Exact County match
      if (dataState.countyNormToName.has(cleaned)) {
        var cn = dataState.countyNormToName.get(cleaned);
        return { county: cn, matchLabel: cn + " County", zip: "", cityNorm: "" };
      }
      if (dataState.countyNormToName.has(withoutCounty)) {
        var cn2 = dataState.countyNormToName.get(withoutCounty);
        return { county: cn2, matchLabel: cn2 + " County", zip: "", cityNorm: "" };
      }

      // 3. Exact City match
      if (dataState.cityToCounty.has(cleaned)) {
        var cityHit = dataState.cityToCounty.get(cleaned);
        return { county: cityHit.county, matchLabel: cityHit.city + ", NC", zip: "", cityNorm: cleaned };
      }
      if (dataState.cityToCounty.has(withoutCounty)) {
        var cityHit2 = dataState.cityToCounty.get(withoutCounty);
        return { county: cityHit2.county, matchLabel: cityHit2.city + ", NC", zip: "", cityNorm: withoutCounty };
      }

      // 4. Prefix match on County, then City (minimum 3 chars)
      if (withoutCounty.length >= 3) {
        for (var i = 0; i < ALL_NC_COUNTIES.length; i++) {
          if (normText(ALL_NC_COUNTIES[i]).indexOf(withoutCounty) === 0) {
            return { county: ALL_NC_COUNTIES[i], matchLabel: ALL_NC_COUNTIES[i] + " County", zip: "", cityNorm: "" };
          }
        }
        for (var j = 0; j < dataState.allCities.length; j++) {
          var ci = dataState.allCities[j];
          if (normText(ci.label).indexOf(withoutCounty) === 0) {
            return { county: ci.county, matchLabel: ci.label + ", NC", zip: "", cityNorm: normText(ci.label) };
          }
        }
      }

      return null;
    }

    function populateDatalist() {
      var dl = document.getElementById("triagePlaceList");
      if (!dl) return;
      var opts = [];
      for (var i = 0; i < ALL_NC_COUNTIES.length; i++) {
        opts.push('<option value="' + escapeHtml(ALL_NC_COUNTIES[i]) + ' County"></option>');
      }
      if (dataState.loaded && dataState.allCities.length) {
        for (var j = 0; j < dataState.allCities.length; j++) {
          var c = dataState.allCities[j];
          opts.push('<option value="' + escapeHtml(c.label) + ', NC"></option>');
        }
      } else {
        for (var k = 0; k < TOP_INITIAL_CITIES.length; k++) {
          opts.push('<option value="' + escapeHtml(TOP_INITIAL_CITIES[k]) + ', NC"></option>');
        }
      }
      dl.innerHTML = opts.join("");
    }

    function selectLocalRowsForNeed(needObj, county, noSsnOnly, boostCityNorm, boostZip, usedIds) {
      var pool = dataState.countyToRows.get(county) || [];
      var bucketSet = new Set(needObj.buckets);
      var filtered = pool.filter(function (r) {
        if (usedIds.has(r.id)) return false;
        if (noSsnOnly && requiresSSN(r)) return false;
        if (needObj.id === "tax") {
          if (r.bucket === "Tax & Financial Help") return true;
          var txt = normText([r.agency, r.program, r.eligibility].filter(Boolean).join(" "));
          return /\bvita\b|tax|financial|community action|emergency assistance|work first/.test(txt);
        }
        return bucketSet.has(r.bucket || "Other");
      });

      filtered.sort(function (a, b) {
        var scoreA = rankRow(a, dataState.generatedAt, boostCityNorm, boostZip);
        var scoreB = rankRow(b, dataState.generatedAt, boostCityNorm, boostZip);
        if (needObj.id === "tax") {
          if (a.bucket === "Tax & Financial Help") scoreA += 6;
          if (b.bucket === "Tax & Financial Help") scoreB += 6;
        }
        return scoreB - scoreA;
      });

      // Diversity pick for multi-bucket needs (family, goods)
      var chosen = [];
      if (needObj.buckets.length > 1 && filtered.length > 4) {
        var seenBuckets = Object.create(null);
        for (var i = 0; i < filtered.length && chosen.length < 4; i++) {
          var b = filtered[i].bucket || "Other";
          if (!seenBuckets[b]) {
            seenBuckets[b] = 1;
            chosen.push(filtered[i]);
          }
        }
        for (var j = 0; j < filtered.length && chosen.length < 4; j++) {
          if (chosen.indexOf(filtered[j]) === -1) chosen.push(filtered[j]);
        }
      } else {
        chosen = filtered.slice(0, 4);
      }

      var isStatewideFallback = false;
      if (chosen.length === 0) {
        var swFiltered = dataState.statewideRows.filter(function (r) {
          if (usedIds.has(r.id)) return false;
          if (noSsnOnly && requiresSSN(r)) return false;
          return bucketSet.has(r.bucket || "Other");
        });
        swFiltered.sort(function (a, b) {
          return rankRow(b, dataState.generatedAt, "", "") - rankRow(a, dataState.generatedAt, "", "");
        });
        chosen = swFiltered.slice(0, 3);
        isStatewideFallback = chosen.length > 0;
      }

      chosen.forEach(function (r) { usedIds.add(r.id); });
      return { rows: chosen, totalLocal: filtered.length, isStatewideFallback: isStatewideFallback };
    }

    function renderAgencyCard(r) {
      var displayName = formatAgencyName(r.agency);
      var tel = telHref(r.phone);
      var map = mapsHref(r.address, r.city, r.zip);
      var web = ensureProtocol(r.website);
      var needsSsn = requiresSSN(r);
      var isSw = r.county === "Statewide" || r.city === "Statewide";
      var isFresh = dataState.generatedAt && r.last_verified === dataState.generatedAt;
      var isSaved = savedIds.has(r.id);

      var badges = ['<span class="badge">' + escapeHtml(r.bucket || "Other") + "</span>"];
      if (needsSsn) badges.push('<span class="badge badge-ssn">' + escapeHtml(t("ssnBadge")) + "</span>");
      if (isSw) badges.push('<span class="badge badge-statewide">' + escapeHtml(t("statewideBadge")) + "</span>");
      if (isFresh) badges.push('<span class="badge badge-verified">' + escapeHtml(t("verifiedBadge")) + "</span>");
      if (r.program && r.program !== r.bucket) badges.push('<span class="badge badge-prog">' + escapeHtml(r.program) + "</span>");

      var locParts = [r.address, r.city && r.city !== "Statewide" ? r.city : null, r.zip ? String(r.zip) : null].filter(Boolean);
      var loc = isSw && !r.address
        ? (state.lang === "es" ? "Disponible en los 100 condados de NC" : "Serves all 100 NC counties")
        : (locParts.length ? escapeHtml(locParts.join(", ")) : escapeHtml(t("addrMissing")));

      var rowsHtml = [];
      if (r.schedule) {
        rowsHtml.push('<div class="row"><span class="row-text">' + escapeHtml(r.schedule) + "</span></div>");
      }
      if (r.eligibility) {
        rowsHtml.push('<div class="row"><span class="row-text"><strong>' + escapeHtml(t("whoLabel")) + "</strong> " + escapeHtml(r.eligibility) + "</span></div>");
      }
      if (r.documents && r.documents !== "None") {
        rowsHtml.push('<div class="row"><span class="row-text"><strong>' + escapeHtml(t("bringLabel")) + "</strong> " + escapeHtml(r.documents) + "</span></div>");
      }

      var ctas = [];
      if (tel) {
        ctas.push('<a class="cta" href="' + tel + '">' + escapeHtml(t("callLabel")) + " " + escapeHtml(r.phone) + "</a>");
      } else {
        ctas.push('<a class="cta" href="tel:211">' + escapeHtml(t("callLabel")) + " 2-1-1</a>");
      }
      if (map) {
        ctas.push('<a class="cta alt" href="' + map + '" target="_blank" rel="noopener">' + escapeHtml(t("directionsLabel")) + "</a>");
      }
      if (web) {
        ctas.push('<a class="cta alt" href="' + escapeHtml(web) + '" target="_blank" rel="noopener">' + escapeHtml(t("websiteLabel")) + "</a>");
      }
      ctas.push(
        '<button type="button" class="cta alt triage-save-btn' + (isSaved ? " is-saved" : "") + '" data-save-id="' + r.id + '" aria-pressed="' + (isSaved ? "true" : "false") + '">' +
        escapeHtml(isSaved ? t("savedLabel") : t("saveLabel")) +
        "</button>"
      );

      return (
        '<article class="card"' + (needsSsn ? ' data-ssn="true"' : "") +
        ' data-listing-id="' + r.id + '"' +
        (r.county ? ' data-county="' + escapeHtml(r.county) + '"' : "") +
        (r.city ? ' data-city="' + escapeHtml(r.city) + '"' : "") +
        ' data-bucket="' + escapeHtml(r.bucket || "Other") + '">' +
        '<header class="card-head">' +
        '<div class="card-top-row"><div class="card-badges">' + badges.join("") + "</div></div>" +
        '<h4 class="card-name">' + escapeHtml(displayName) + "</h4>" +
        '<div class="card-loc"><span class="card-loc-text"><span>' + loc + "</span></span></div>" +
        "</header>" +
        (rowsHtml.length ? '<div class="card-rows">' + rowsHtml.join("") + "</div>" : "") +
        '<div class="cta-row">' + ctas.join("") + "</div>" +
        "</article>"
      );
    }

    function renderCrisisBar(needsSet, qualSet) {
      var show = needsSet.has("shelter") || needsSet.has("mental") || needsSet.has("rent");
      if (!show) return "";
      var es = state.lang === "es";
      var items = [];

      if (needsSet.has("shelter") || needsSet.has("mental")) {
        items.push({
          label: es ? "Línea de Crisis 24/7" : "24/7 Crisis Lifeline",
          num: "988",
          href: "tel:988",
          desc: es ? "Llama o envía texto · Español opción 2 · Veteranos opción 1" : "Call or text 24/7 · Veterans press 1 · Español press 2",
          urgent: true,
        });
      }
      items.push({
        label: es ? "Referencias Comunitarias 24/7" : "24/7 NC Community Referrals",
        num: "2-1-1",
        href: "tel:211",
        desc: es ? "Camas de refugio abiertas, fondos de renta y ayuda local hoy" : "Open shelter beds tonight, funded rent aid & live local referrals",
        urgent: false,
      });
      if (needsSet.has("mental") || needsSet.has("shelter")) {
        items.push({
          label: es ? "Violencia Doméstica 24/7" : "Domestic Violence (24/7)",
          num: "1-800-799-7233",
          href: "tel:+18007997233",
          desc: es ? "Refugio confidencial y apoyo seguro en español" : "Free, confidential safety planning & local NC shelters",
          urgent: true,
        });
      }
      if (needsSet.has("rent")) {
        items.push({
          label: es ? "Defensa Legal de Desalojos" : "Legal Aid of NC (Eviction Help)",
          num: "1-866-219-5262",
          href: "tel:+18662195262",
          desc: es ? "Abogados gratis de vivienda en los 100 condados de NC" : "Free civil eviction defense & tenant rights across all 100 counties",
          urgent: false,
        });
      }
      if (qualSet.has("veteran") || needsSet.has("shelter") || needsSet.has("rent")) {
        items.push({
          label: es ? "Veteranos sin Hogar (24/7)" : "VA Homeless Veterans (24/7)",
          num: "1-877-424-3838",
          href: "tel:+18774243838",
          desc: es ? "Alojamiento de emergencia y fondos SSVF para veteranos" : "Immediate emergency housing, motel vouchers & SSVF rent aid",
          urgent: false,
        });
      }

      return (
        '<section class="triage-crisis-bar" aria-label="' + escapeHtml(t("crisisHeading")) + '">' +
        "<h3>" + escapeHtml(t("crisisHeading")) + "</h3>" +
        "<p>" + escapeHtml(t("crisisSub")) + "</p>" +
        '<div class="hotline-grid">' +
        items.map(function (it) {
          return (
            '<div class="hotline-card' + (it.urgent ? " hotline-urgent" : "") + '">' +
            '<span class="hotline-label">' + escapeHtml(it.label) + "</span>" +
            '<a class="hotline-num" href="' + it.href + '">' + escapeHtml(it.num) + "</a>" +
            "<p>" + escapeHtml(it.desc) + "</p>" +
            "</div>"
          );
        }).join("") +
        "</div></section>"
      );
    }

    function renderResults(scrollIntoView) {
      var resultsContainer = root.querySelector(".triage-results");
      if (!resultsContainer) return;

      if (!state.hasSubmitted) {
        resultsContainer.innerHTML = "";
        resultsContainer.classList.add("is-hidden");
        return;
      }

      resultsContainer.classList.remove("is-hidden");

      if (dataState.loading) {
        resultsContainer.innerHTML = '<div class="triage-empty"><p><strong>' + escapeHtml(t("loadingData")) + "</strong></p></div>";
        return;
      }

      if (dataState.error) {
        resultsContainer.innerHTML =
          '<div class="triage-empty">' +
          "<p><strong>" + escapeHtml(t("loadFailTitle")) + "</strong></p>" +
          "<p>" + escapeHtml(t("loadFailBody")) + "</p>" +
          "</div>";
        return;
      }

      var resolved = resolvePlace(state.placeInput);
      if (!resolved) {
        resultsContainer.innerHTML =
          '<div class="triage-empty"><p><strong>' + escapeHtml(t("needPlaceError")) + "</strong></p></div>";
        return;
      }

      if (state.selectedNeeds.size === 0) {
        resultsContainer.innerHTML =
          '<div class="triage-empty"><p><strong>' + escapeHtml(t("needChoiceError")) + "</strong></p></div>";
        return;
      }

      var county = resolved.county;
      var countySlug = slugify(county);
      var flyerUrl = "/flyer/" + countySlug + "-county-nc";
      var countyPageUrl = "/county/" + countySlug + "-county-nc";
      var shortlistUrl = state.lang === "es" ? "/?lang=es&saved=1" : "/?saved=1";
      var noSsnOnly = state.qualifiers.has("noSsn");

      var programs = matchStatewidePrograms(state.selectedNeeds, state.qualifiers, state.lang);
      var usedIds = new Set();
      var localSections = [];
      var allDisplayedIds = [];
      var plainLines = [];
      var es = state.lang === "es";

      plainLines.push(
        (es ? "Plan de Acción de NC Resources — Condado de " : "NC Resources Action Plan — ") +
        county + (es ? "" : " County, NC")
      );
      plainLines.push("nc-resources.org/start · 24/7 Referrals: 2-1-1 · Crisis: 988 · Emergency: 911");
      plainLines.push("");

      if (programs.length) {
        plainLines.push(t("statewideHeading") + ":");
        programs.forEach(function (p) {
          plainLines.push("- " + p.title + (p.primaryUrl ? " (" + p.primaryUrl.replace(/^tel:/, "") + ")" : ""));
        });
        plainLines.push("");
      }

      NEEDS.forEach(function (needObj) {
        if (!state.selectedNeeds.has(needObj.id)) return;
        var res = selectLocalRowsForNeed(needObj, county, noSsnOnly, resolved.cityNorm, resolved.zip, usedIds);
        res.rows.forEach(function (r) { allDisplayedIds.push(r.id); });
        localSections.push({ need: needObj, data: res });

        plainLines.push((es ? needObj.es : needObj.en) + ":");
        res.rows.forEach(function (r) {
          var line = "- " + formatAgencyName(r.agency);
          if (r.phone) line += " · " + r.phone;
          if (r.address && r.city && r.city !== "Statewide") line += " · " + r.address + ", " + r.city;
          plainLines.push(line);
        });
        plainLines.push("");
      });

      plainLines.push(
        (es ? "Volante imprimible del condado: " : "1-page printable county flyer: ") +
        "https://nc-resources.org" + flyerUrl
      );
      state.lastRenderedIds = allDisplayedIds;
      state.lastPlanText = plainLines.join("\n");

      var today = new Date().toLocaleDateString(es ? "es-US" : "en-US", {
        year: "numeric", month: "short", day: "numeric",
      });
      var countyHeading = es
        ? t("localHeadingPrefix") + " " + county
        : t("localHeadingPrefix") + " " + county + " County";
      var flyerBtnLabel = es
        ? t("flyerBtnPrefix") + " " + county
        : t("flyerBtnPrefix") + " " + county + " " + t("flyerBtnSuffix");

      var html = [];

      html.push(
        '<div class="print-header" aria-hidden="true">' +
        "<h2>NC Resources — " + escapeHtml(county) + (es ? " (Plan de Acción)" : " County Action Plan") + "</h2>" +
        "<p>nc-resources.org/start · " + escapeHtml(today) + " · 2-1-1 · 988 · 911</p>" +
        "</div>"
      );

      html.push(
        '<div class="triage-toolbar">' +
        '<div class="triage-toolbar-meta">' +
        "<strong>" + escapeHtml(es ? "Condado de " + county : county + " County, NC") + "</strong>" +
        "<span>" + escapeHtml(t("matchedFrom")) + ": " + escapeHtml(resolved.matchLabel) + "</span>" +
        "</div>" +
        '<div class="triage-toolbar-actions">' +
        '<button type="button" class="tool-btn tool-btn-primary" data-triage-save-all="1">' + escapeHtml(t("saveAllBtn")) + " (" + allDisplayedIds.length + ")</button>" +
        '<button type="button" class="tool-btn" data-triage-copy="1">' + escapeHtml(t("copyPlanBtn")) + "</button>" +
        '<button type="button" class="tool-btn" data-triage-print="1">' + escapeHtml(t("printPlanBtn")) + "</button>" +
        '<a class="tool-btn" href="' + escapeHtml(flyerUrl) + '">' + escapeHtml(flyerBtnLabel) + " →</a>" +
        '<a class="tool-btn" href="' + escapeHtml(shortlistUrl) + '">' + escapeHtml(t("viewShortlist")) + ' (<span data-triage-saved-count>' + savedIds.size + "</span>)</a>" +
        "</div>" +
        "</div>"
      );

      html.push(renderCrisisBar(state.selectedNeeds, state.qualifiers));

      if (programs.length) {
        html.push('<section class="triage-programs">');
        html.push("<h3>" + escapeHtml(t("statewideHeading")) + "</h3>");
        html.push("<p>" + escapeHtml(t("statewideSub")) + "</p>");
        html.push('<div class="triage-plan-grid">');
        programs.forEach(function (p) {
          var links = [];
          if (p.primaryUrl && p.primaryLabel) {
            links.push(
              '<a class="cta" href="' + escapeHtml(p.primaryUrl) + '"' +
              (p.external ? ' target="_blank" rel="noopener"' : "") +
              ">" + escapeHtml(p.primaryLabel) + "</a>"
            );
          }
          if (p.guideUrl) {
            links.push('<a class="cta alt" href="' + escapeHtml(p.guideUrl) + '">' + escapeHtml(t("guideBtn")) + "</a>");
          }
          if (p.hubUrl) {
            links.push('<a class="cta alt" href="' + escapeHtml(p.hubUrl) + '">' + escapeHtml(t("hubBtn")) + "</a>");
          }
          html.push(
            '<article class="triage-program-card">' +
            '<span class="badge">' + escapeHtml(p.badge) + "</span>" +
            "<h4>" + escapeHtml(p.title) + "</h4>" +
            "<p>" + escapeHtml(p.desc) + "</p>" +
            '<div class="cta-row">' + links.join("") + "</div>" +
            "</article>"
          );
        });
        html.push("</div></section>");
      }

      html.push('<section class="triage-local-list">');
      html.push('<div class="seo-cat-head">');
      html.push("<h3>" + escapeHtml(countyHeading) + "</h3>");
      html.push('<a href="' + escapeHtml(countyPageUrl) + '">' + escapeHtml(t("allCountyLink")) + " " + escapeHtml(county) + " " + escapeHtml(t("countyLinkSuffix")) + "</a>");
      html.push("</div>");
      html.push("<p>" + escapeHtml(t("localSub")) + (noSsnOnly ? " <strong>" + escapeHtml(t("noSsnActiveNote")) + "</strong>" : "") + "</p>");

      localSections.forEach(function (sec) {
        var needLabel = es ? sec.need.es : sec.need.en;
        var deepParams = new URLSearchParams();
        deepParams.set("place", "county");
        deepParams.set("county", county);
        deepParams.set("need", sec.need.primaryBucket);
        if (es) deepParams.set("lang", "es");
        if (noSsnOnly) deepParams.set("nossn", "1");
        var deepHref = "/?" + deepParams.toString();

        html.push('<div class="triage-need-group">');
        html.push(
          '<div class="seo-cat-head">' +
          "<h4>" + escapeHtml(needLabel) + " (" + sec.data.rows.length + (sec.data.totalLocal > sec.data.rows.length ? " / " + sec.data.totalLocal : "") + ")</h4>" +
          '<a href="' + escapeHtml(deepHref) + '">' + escapeHtml(t("moreNeedLink")) + " " + escapeHtml(county) + " →</a>" +
          "</div>"
        );
        if (sec.data.isStatewideFallback) {
          html.push(
            '<p class="seo-count-line">' +
            escapeHtml(t("statewideFallbackNote")) + " " + escapeHtml(county) + (es ? "." : " County.") +
            "</p>"
          );
        }
        if (sec.data.rows.length) {
          html.push('<div class="results">' + sec.data.rows.map(renderAgencyCard).join("") + "</div>");
        } else {
          html.push(
            '<div class="triage-empty"><p>' +
            (es
              ? 'No se encontraron listados locales con estos filtros. Llama gratis al <a href="tel:211"><strong>2-1-1</strong></a>.'
              : 'No local listings matched these filters. Dial <a href="tel:211"><strong>2-1-1</strong></a> for 24/7 referrals.') +
            "</p></div>"
          );
        }
        html.push("</div>");
      });

      html.push("</section>");

      resultsContainer.innerHTML = html.join("");

      track("triage_plan_generated", {
        county: county,
        needs: Array.from(state.selectedNeeds).join(","),
        qualifiers: Array.from(state.qualifiers).join(","),
        local_count: allDisplayedIds.length,
        program_count: programs.length,
        ui_language: state.lang,
      });

      if (scrollIntoView) {
        resultsContainer.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    function renderShell() {
      var es = state.lang === "es";
      document.documentElement.lang = state.lang;

      var needChipsHtml = NEEDS.map(function (n) {
        var active = state.selectedNeeds.has(n.id);
        return (
          '<button type="button" class="triage-chip' + (active ? " is-active" : "") + '" data-need-id="' + n.id + '" aria-pressed="' + (active ? "true" : "false") + '">' +
          escapeHtml(es ? n.es : n.en) +
          "</button>"
        );
      }).join("");

      var qualChipsHtml = QUALIFIERS.map(function (q) {
        var active = state.qualifiers.has(q.id);
        return (
          '<button type="button" class="triage-chip' + (active ? " is-active" : "") + '" data-qual-id="' + q.id + '" aria-pressed="' + (active ? "true" : "false") + '">' +
          escapeHtml(es ? q.es : q.en) +
          "</button>"
        );
      }).join("");

      root.innerHTML =
        '<div class="triage-shell">' +
        '<div class="triage-toolbar triage-header-bar">' +
        '<span class="seo-count-line">' + escapeHtml(t("topNote")) + "</span>" +
        '<div class="lang-switch" role="group" aria-label="Language">' +
        '<button type="button" class="lang-btn' + (state.lang === "en" ? " is-active" : "") + '" data-triage-lang="en" aria-pressed="' + (state.lang === "en" ? "true" : "false") + '">EN</button>' +
        '<button type="button" class="lang-btn' + (state.lang === "es" ? " is-active" : "") + '" data-triage-lang="es" aria-pressed="' + (state.lang === "es" ? "true" : "false") + '">ES</button>' +
        "</div>" +
        "</div>" +

        '<section class="triage-step">' +
        '<span class="section-kicker">' + escapeHtml(t("step1Num")) + "</span>" +
        "<h2>" + escapeHtml(t("step1Title")) + "</h2>" +
        "<p>" + escapeHtml(t("step1Hint")) + "</p>" +
        '<div class="triage-input-wrap">' +
        '<label class="visually-hidden" for="triagePlaceInput">' + escapeHtml(t("placeLabel")) + "</label>" +
        '<input id="triagePlaceInput" type="search" list="triagePlaceList" autocomplete="postal-code" value="' + escapeHtml(state.placeInput) + '" placeholder="' + escapeHtml(t("placePlaceholder")) + '" />' +
        '<datalist id="triagePlaceList"></datalist>' +
        "</div>" +
        "</section>" +

        '<section class="triage-step">' +
        '<span class="section-kicker">' + escapeHtml(t("step2Num")) + "</span>" +
        "<h2>" + escapeHtml(t("step2Title")) + "</h2>" +
        "<p>" + escapeHtml(t("step2Hint")) + "</p>" +
        '<div class="triage-chips" role="group" aria-label="' + escapeHtml(t("step2Title")) + '">' +
        needChipsHtml +
        "</div>" +
        "</section>" +

        '<section class="triage-step">' +
        '<span class="section-kicker">' + escapeHtml(t("step3Num")) + "</span>" +
        "<h2>" + escapeHtml(t("step3Title")) + "</h2>" +
        "<p>" + escapeHtml(t("step3Hint")) + "</p>" +
        '<div class="triage-qualifiers triage-chips" role="group" aria-label="' + escapeHtml(t("step3Title")) + '">' +
        qualChipsHtml +
        "</div>" +
        "</section>" +

        '<div class="triage-actions">' +
        '<button type="button" class="cta" data-triage-submit="1">' + escapeHtml(t("showPlanBtn")) + "</button>" +
        '<button type="button" class="cta alt" data-triage-reset="1">' + escapeHtml(t("resetBtn")) + "</button>" +
        "</div>" +

        '<div class="triage-results is-hidden" aria-live="polite"></div>' +
        "</div>";

      populateDatalist();
      if (state.hasSubmitted) {
        renderResults(false);
      }
    }

    function maybeLiveUpdate() {
      if (!state.hasSubmitted) {
        // Also live-update automatically once data is loaded, place resolves cleanly, and >=1 need is chosen
        if (dataState.loaded && state.selectedNeeds.size > 0 && resolvePlace(state.placeInput)) {
          state.hasSubmitted = true;
          renderResults(false);
        }
        return;
      }
      if (!dataState.loaded) {
        renderResults(false);
        ensureDataLoaded().then(function () {
          renderResults(false);
        }).catch(function () {
          renderResults(false);
        });
      } else {
        renderResults(false);
      }
    }

    function syncShortlistUi() {
      root.querySelectorAll(".triage-save-btn[data-save-id]").forEach(function (btn) {
        var id = Number(btn.getAttribute("data-save-id"));
        var saved = savedIds.has(id);
        btn.classList.toggle("is-saved", saved);
        btn.setAttribute("aria-pressed", saved ? "true" : "false");
        btn.textContent = saved ? t("savedLabel") : t("saveLabel");
      });
      root.querySelectorAll("[data-triage-saved-count]").forEach(function (el) {
        el.textContent = String(savedIds.size);
      });
    }

    root.addEventListener("focusin", function (e) {
      if (e.target && e.target.id === "triagePlaceInput") {
        ensureDataLoaded().catch(function () {});
      }
    });

    var inputDebounce = null;
    root.addEventListener("input", function (e) {
      if (!e.target || e.target.id !== "triagePlaceInput") return;
      state.placeInput = e.target.value;
      clearTimeout(inputDebounce);
      inputDebounce = setTimeout(function () {
        if (state.placeInput.trim().length >= 3) {
          ensureDataLoaded().then(function () {
            maybeLiveUpdate();
          }).catch(function () {});
        } else if (state.hasSubmitted) {
          renderResults(false);
        }
      }, 240);
    });

    root.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target && e.target.id === "triagePlaceInput") {
        e.preventDefault();
        state.placeInput = e.target.value;
        state.hasSubmitted = true;
        renderResults(false);
        ensureDataLoaded().then(function () {
          renderResults(true);
        }).catch(function () {
          renderResults(false);
        });
      }
    });

    root.addEventListener("click", function (e) {
      var target = e.target;
      if (!target || !target.closest) return;

      var langBtn = target.closest("[data-triage-lang]");
      if (langBtn) {
        var nextLang = langBtn.getAttribute("data-triage-lang");
        if (nextLang && nextLang !== state.lang) {
          state.lang = nextLang;
          track("language_switch", { ui_language: nextLang });
          renderShell();
        }
        return;
      }

      var needBtn = target.closest("[data-need-id]");
      if (needBtn) {
        ensureDataLoaded().catch(function () {});
        var nid = needBtn.getAttribute("data-need-id");
        if (state.selectedNeeds.has(nid)) {
          state.selectedNeeds.delete(nid);
        } else if (state.selectedNeeds.size >= 3) {
          showToast(t("maxNeedsToast"));
          return;
        } else {
          state.selectedNeeds.add(nid);
        }
        var on = state.selectedNeeds.has(nid);
        needBtn.classList.toggle("is-active", on);
        needBtn.setAttribute("aria-pressed", on ? "true" : "false");
        maybeLiveUpdate();
        return;
      }

      var qualBtn = target.closest("[data-qual-id]");
      if (qualBtn) {
        ensureDataLoaded().catch(function () {});
        var qid = qualBtn.getAttribute("data-qual-id");
        if (state.qualifiers.has(qid)) {
          state.qualifiers.delete(qid);
        } else {
          state.qualifiers.add(qid);
        }
        var qOn = state.qualifiers.has(qid);
        qualBtn.classList.toggle("is-active", qOn);
        qualBtn.setAttribute("aria-pressed", qOn ? "true" : "false");
        maybeLiveUpdate();
        return;
      }

      if (target.closest("[data-triage-submit]")) {
        var inp = root.querySelector("#triagePlaceInput");
        if (inp) state.placeInput = inp.value;
        state.hasSubmitted = true;
        renderResults(false);
        ensureDataLoaded().then(function () {
          renderResults(true);
        }).catch(function () {
          renderResults(false);
        });
        return;
      }

      if (target.closest("[data-triage-reset]")) {
        state.placeInput = "";
        state.selectedNeeds.clear();
        state.qualifiers.clear();
        state.hasSubmitted = false;
        state.lastRenderedIds = [];
        state.lastPlanText = "";
        renderShell();
        return;
      }

      if (target.closest("[data-triage-save-all]")) {
        if (!state.lastRenderedIds.length) return;
        state.lastRenderedIds.forEach(function (id) {
          var n = Number(id);
          if (n) savedIds.add(n);
        });
        persistSavedIds(savedIds);
        syncShortlistUi();
        showToast(t("savedAllToast") + " (" + savedIds.size + ")");
        track("triage_save_all", { saved_count: state.lastRenderedIds.length });
        return;
      }

      if (target.closest("[data-triage-copy]")) {
        if (!state.lastPlanText) return;
        track("triage_share_plan", { ui_language: state.lang });
        if (navigator.share) {
          navigator.share({ title: "NC Resources Action Plan", text: state.lastPlanText }).catch(function () {});
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(state.lastPlanText).then(function () {
            showToast(t("copiedPlanToast"));
          }).catch(function () {});
        }
        return;
      }

      if (target.closest("[data-triage-print]")) {
        track("print_list", { page_type: "triage" });
        window.print();
        return;
      }

      var saveBtn = target.closest(".triage-save-btn");
      if (saveBtn) {
        var id = Number(saveBtn.getAttribute("data-save-id"));
        if (!id) return;
        var willSave = !savedIds.has(id);
        if (willSave) {
          savedIds.add(id);
          showToast(t("savedToast"));
        } else {
          savedIds.delete(id);
          showToast(t("removedToast"));
        }
        persistSavedIds(savedIds);
        syncShortlistUi();
        var card = saveBtn.closest(".card");
        track("resource_save", {
          action: willSave ? "save" : "remove",
          listing_id: String(id),
          county: card && card.dataset.county ? card.dataset.county : undefined,
          help_category: card && card.dataset.bucket ? card.dataset.bucket : undefined,
        });
      }
    });

    window.addEventListener("storage", function (e) {
      if (e.key !== SAVED_STORAGE_KEY) return;
      savedIds = loadSavedIds();
      syncShortlistUi();
    });

    renderShell();

    // If URL pre-filled both a place and at least one need, auto-generate the plan immediately
    if (state.placeInput && state.selectedNeeds.size > 0) {
      state.hasSubmitted = true;
      renderResults(false);
      ensureDataLoaded().then(function () {
        renderResults(false);
      }).catch(function () {
        renderResults(false);
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
