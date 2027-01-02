/* NC Resources — Flagship client-side filter, progressive columnar shard loader,
 * EN/ES UI, scenario shortcuts, saved shortlist & render.
 * Pure vanilla JS, zero external dependencies, strict CSP compliant (0 inline styles).
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const placeTypeEl = $("placeType");
  const placeValueEl = $("placeValue");
  const bucketEl = $("bucket");
  const searchEl = $("search");
  const clearBtn = $("clear");
  const statusEl = $("status");
  const toolbarEl = $("toolbar");
  const activePillsEl = $("activePills");
  const resultsEl = $("results");
  const homeDiscoveryEl = $("homeDiscovery");
  const scenariosGridEl = $("scenariosGrid");
  const quickPlaceChipsEl = $("quickPlaceChips");
  const statewideSectionEl = $("statewideSection");
  const statewideListEl = $("statewideList");
  const statewideHeadingEl = $("statewideHeading");
  const viewStatewideBtn = $("viewStatewideBtn");
  const allCategoriesBtn = $("allCategoriesBtn");
  const copyListBtn = $("copyListBtn");
  const printBtn = $("printBtn");
  const printHeaderEl = $("printHeader");
  const dataDateEl = $("data-date");
  const statTotalEl = $("statTotal");
  const statCitiesEl = $("statCities");
  const statBucketsEl = $("statBuckets");
  const navSavedBtn = $("navSavedBtn");
  const navSavedCount = $("navSavedCount");
  const floatingSavedBtn = $("floatingSaved");
  const floatingSavedCount = $("floatingSavedCount");
  const toggleVerifiedBtn = $("toggleVerified");
  const togglePhoneBtn = $("togglePhone");
  const toggleWebsiteBtn = $("toggleWebsite");
  const toggleNoSsnBtn = $("toggleNoSsn");
  const toggleOnlySsnBtn = $("toggleOnlySsn");
  const backToTopBtn = $("backToTop");
  const toastEl = $("toast");

  const DATA_BASE = (
    document.querySelector('meta[name="ncr-data-base"]')?.getAttribute("content") || ""
  ).replace(/\/+$/, "");

  const SAVED_STORAGE_KEY = "ncresources_saved_v1";
  const RENDER_PAGE_SIZE = 40;
  const NINETY_DAYS_MS = 90 * 86400000;

  const ACCENT_RE = /[\u00c0-\u024f]/;
  const SSN_RE = /social security\s*(card|cards|number|numbers|num|#|information|info)|\bssn\b|\bssns\b|ss\s*card|ss#|social security or medicard/i;
  const SSN_NEG_RE = /(?:no\s+(?:ssn|social\s+security)\b|(?:ssn|social\s+security(?:\s*(?:card|cards|number|numbers|num|#))?)(?:\s+number)?\s*,?\s*(?:is\s+)?(?:(?:optional,?\s*)?not\s+(?:required|needed|necessary|mandatory)|optional|\(?\s*if\s+available\s*\)?))/i;
  const CRITICAL_FLAG_RE = /\bsafety-critical\b|\bpermanently\s+closed\b/i;
  const CAUTION_FLAG_RE = /permanently\s+closed|wait(?:ing)?\s*lists?.{0,20}closed|temporarily\s+closed|suspended|no\s+longer\s+active|out\s+of\s+funds|funding\s+exhausted|unreachable/i;
  const PO_BOX_RE = /^\s*(?:p\.?\s*o\.?\s*box|post\s+office\s+box)\b/i;
  const NON_PHYSICAL_ADDR_RE = /\b(?:online\s+only|website\s+only|remote|multiple\s+locations|statewide|visit\s+website|no\s+public\s+office|confidential|mailing\s+only)\b/i;
  const PLACEHOLDER_RE = /^(?:none(?:\s+listed)?|unknown|n\/?a)\.?$/i;
  const SHORT_CODES = new Set(["211", "311", "411", "511", "611", "711", "811", "911", "988"]);

  const toSlug = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  let boot = null;
  let bootPromise = null;
  let generatedAtMs = NaN;
  let verifiedDateCache = Object.create(null);
  let countySet = new Set();
  let citySet = new Set();

  const shardCache = new Map();
  const shardPromises = new Map();
  const rowsById = new Map();
  const indexedRows = new WeakSet();
  let allRowsCache = null;
  let statewideRowsCache = null;
  let fallbackDataPromise = null;
  let nextRowIdx = 0;

  const detailShardCache = new Map();
  const detailShardPromises = new Map();
  let detailsFallbackCache = null;
  let detailsFallbackPromise = null;

  let currentLang = "en";
  let lastUrlLangParam = "";
  let savedIds = loadSavedIds();
  let viewingSaved = false;
  let refine = { verified: false, phone: false, website: false, noSsn: false, onlySsn: false };
  let toastTimer = null;
  let activeRenderedRows = [];
  let renderedCount = 0;
  let searchTrackTimer = null;
  let lastFilterSig = "";
  let lastFacetKey = "";
  let activeRenderToken = 0;
  let controlsBound = false;

  function track(eventName, params) {
    if (typeof window.ncrTrack === "function") {
      window.ncrTrack(eventName, params);
    } else if (typeof window.ncTrack === "function") {
      window.ncTrack(eventName, params);
    } else if (typeof window.gtag === "function") {
      window.gtag("event", eventName, params);
    }
  }

  const POPULAR_CITIES = [
    "Raleigh",
    "Durham",
    "Charlotte",
    "Greensboro",
    "Asheville",
    "Fayetteville",
    "Winston-Salem",
    "Wilmington",
    "Chapel Hill",
    "Greenville",
  ];

  const POPULAR_COUNTIES = [
    "Wake",
    "Durham",
    "Mecklenburg",
    "Guilford",
    "Buncombe",
    "Cumberland",
    "Forsyth",
    "New Hanover",
    "Orange",
    "Pitt",
  ];

  const ACRONYMS = new Set([
    "NC", "USA", "US", "YMCA", "YWCA", "DSS", "WIC", "SNAP", "FNS", "VA", "VITA",
    "AARP", "UNC", "ECU", "ESL", "GED", "HIV", "AIDS", "HUD", "SRO", "DV", "EBT", "OTC",
    "LIEAP", "CIP", "SSI", "SSDI", "TEFAP", "DCRC", "CCSA", "NCAFCC", "NCCADV",
    "MANNA", "BRACE", "NC4VETS", "UMC", "AME", "PCUSA", "LGBTQ", "II", "III", "IV",
    "NW", "NE", "SW", "SE", "PO", "LLC", "INC", "MT", "HQ", "CC", "BATS",
    "CARE", "HOPE", "STEP", "ACTS", "SHIIP", "DHS", "HHS", "DHHS", "DPS",
    "MOM", "SHAC", "DEQ", "WAP", "NCHFA", "FCC", "GEM", "MTW", "CVAN",
    "FQHC", "CSBG", "NEMT", "NCDOT", "NCCAA", "NCCHCA", "NCCASA", "NCCEH",
    "SHP", "SVDP", "NAMI", "BHUC", "FBC", "CSLC", "MCO", "LME", "AAA",
    "VSO", "EBCI", "WDB", "SFMNP", "CENC", "NWNC", "SENC", "PHA", "USDA",
    "NCCU", "SDA", "GHA", "DAV", "ELCA", "CDC", "VFW", "WNC", "SSVF",
  ]);
  const MINOR_WORDS = new Set(["of", "the", "and", "in", "for", "at", "by", "to", "on", "a", "an", "or"]);

  const SCENARIOS = [
    {
      bucket: "Food & Meals", icon: "food", tone: "amber",
      hrefEn: "/help/food-and-meals",
      hrefEs: "/ayuda/comida-y-despensas",
      titleEn: "Need groceries or a meal today",
      subEn: "Local food pantries, mobile markets & soup kitchens",
      titleEs: "Necesito comida o despensa hoy",
      subEs: "Despensas locales, mercados móviles y comedores",
    },
    {
      bucket: "Rent / Housing Assistance", icon: "housing", tone: "blue",
      hrefEn: "/help/rent-and-housing",
      hrefEs: "/ayuda/renta-y-vivienda",
      titleEn: "Behind on rent or need housing help",
      subEn: "Rent assistance, housing authorities & home repair",
      titleEs: "Atraso en renta o ayuda de vivienda",
      subEs: "Ayuda con alquiler, autoridades de vivienda y reparación",
    },
    {
      bucket: "Utilities", icon: "utilities", tone: "amber",
      hrefEn: "/help/utilities",
      hrefEs: "/ayuda/luz-gas-y-agua",
      titleEn: "Power, heat, or phone shutoff",
      subEn: "Electric/gas bill help, LIEAP, Lifeline & weatherization",
      titleEs: "Aviso de corte de luz, gas o teléfono",
      subEs: "Ayuda con facturas, LIEAP, Lifeline y climatización",
    },
    {
      bucket: "Healthcare / Medicaid", icon: "health", tone: "pine",
      hrefEn: "/help/healthcare-and-medicaid",
      hrefEs: "/ayuda/clinicas-gratis-y-medicaid",
      titleEn: "Uninsured medical, dental, or meds",
      subEn: "Free clinics, NC MedAssist pharmacy & low-cost dental",
      titleEs: "Médico, dentista o medicinas sin seguro",
      subEs: "Clínicas gratis, NC MedAssist y clínicas dentales",
    },
    {
      bucket: "Childcare & Family Support", icon: "family", tone: "plum",
      hrefEn: "/help/childcare-and-family",
      hrefEs: "/ayuda/cuidado-infantil-y-familia",
      titleEn: "Kids, WIC, SNAP & childcare help",
      subEn: "County DSS, WIC formula, Smart Start & NC Pre-K",
      titleEs: "Niños, WIC, SNAP y cuidado infantil",
      subEs: "DSS del condado, WIC, Smart Start y NC Pre-K",
    },
    {
      bucket: "Mental Health & Crisis", icon: "crisis", tone: "crimson",
      hrefEn: "/help/mental-health-and-crisis",
      hrefEs: "/ayuda/salud-mental-y-crisis",
      titleEn: "Unsafe at home or in crisis",
      subEn: "24/7 confidential domestic violence shelters, 988 & peers",
      titleEs: "Peligro en casa o crisis emocional",
      subEs: "Refugios confidenciales 24/7, 988 y líneas de apoyo",
    },
  ];
  const SCENARIO_BY_BUCKET = Object.create(null);
  SCENARIOS.forEach((sc) => { SCENARIO_BY_BUCKET[sc.bucket] = sc; });

  const CATEGORY_META = {
    "Food & Meals": { tone: "amber", es: "Comida y Despensas" },
    "Rent / Housing Assistance": { tone: "blue", es: "Alquiler y Vivienda" },
    "Shelter": { tone: "indigo", es: "Refugio de Emergencia" },
    "Utilities": { tone: "amber", es: "Luz, Gas y Agua" },
    "Healthcare / Medicaid": { tone: "pine", es: "Salud, Dental y Medicaid" },
    "Mental Health & Crisis": { tone: "crimson", es: "Salud Mental y Crisis" },
    "Childcare & Family Support": { tone: "pine", es: "Cuidado Infantil y Familia" },
    "Diapers & Baby Supplies": { tone: "plum", es: "Pañales y Artículos de Bebé" },
    "Clothing": { tone: "blue", es: "Ropa y Calzado" },
    "Transportation": { tone: "blue", es: "Transporte" },
    "Personal Care & Hygiene": { tone: "plum", es: "Higiene Personal" },
    "Household Goods": { tone: "amber", es: "Artículos del Hogar" },
    "Tax & Financial Help": { tone: "pine", es: "Impuestos y Finanzas" },
    "Other": { tone: "blue", es: "Otros Recursos" },
  };

  const SPRITE_SYMBOLS = {
    "ic-phone": '<symbol id="ic-phone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></symbol>',
    "ic-pin": '<symbol id="ic-pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></symbol>',
    "ic-globe": '<symbol id="ic-globe" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></symbol>',
    "ic-share": '<symbol id="ic-share" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/></symbol>',
    "ic-clock": '<symbol id="ic-clock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></symbol>',
    "ic-check": '<symbol id="ic-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></symbol>',
    "ic-doc": '<symbol id="ic-doc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/></symbol>',
    "ic-arrow": '<symbol id="ic-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></symbol>',
    "ic-ok": '<symbol id="ic-ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></symbol>',
    "ic-bookmark": '<symbol id="ic-bookmark" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></symbol>',
    "ic-chevron": '<symbol id="ic-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></symbol>',
  };

  function ensureCardSprite() {
    const bmSym = document.getElementById("ic-bookmark");
    if (bmSym && bmSym.getAttribute("fill") === "none") {
      bmSym.removeAttribute("fill");
    }
    const missing = [];
    for (const id in SPRITE_SYMBOLS) {
      if (Object.prototype.hasOwnProperty.call(SPRITE_SYMBOLS, id) && !document.getElementById(id)) {
        missing.push(SPRITE_SYMBOLS[id]);
      }
    }
    if (!missing.length) return;
    const holder = document.createElement("div");
    holder.innerHTML = `<svg class="visually-hidden" aria-hidden="true"><defs>${missing.join("")}</defs></svg>`;
    if (holder.firstElementChild) {
      document.body.insertBefore(holder.firstElementChild, document.body.firstChild);
    }
  }

  function useIc(id, size, extraAttrs) {
    const extra = extraAttrs ? " " + extraAttrs : "";
    return `<svg width="${size}" height="${size}" aria-hidden="true"${extra}><use href="#ic-${id}"/></svg>`;
  }

  const I18N = {
    en: {
      skipLink: "Skip to search & filters",
      urgentLabel: "Need help right now?",
      urgent911: "Emergency",
      urgent211: "24/7 Referrals",
      urgent988: "Crisis Lifeline",
      brandTagline: "Free community help · All 100 NC counties",
      navSaved: "Saved",
      navSavedAria: "View saved list",
      navStart: "Start Here",
      navGuides: "Guides",
      navCounties: "Counties",
      navAbout: "About",
      heroEyebrow: "Independent · Free · No Login · No Ads",
      heroTitleLead: "Free community help across",
      heroTitleAccent: "North Carolina.",
      heroSub: "Real phone numbers, addresses, and hours for food, housing, utility bills, healthcare, and family support — built for families and social workers.",
      statPrograms: "Verified listings",
      statCounties: "NC counties",
      statCities: "Cities & towns",
      statCategories: "Help categories",
      labelWhere: "Browse by",
      optCity: "City",
      optCounty: "County",
      labelNeed: "What you need",
      labelSearch: "Search by name, program, or keyword",
      searchPlaceholder: "e.g. WIC, dental, food bank, rent, shelter",
      btnClear: "Clear",
      btnClearAria: "Clear all filters",
      quickAreas: "Popular NC areas:",
      statewideChip: "Statewide NC",
      btnAllCategories: "All categories",
      btnCopySaved: "Copy saved list",
      btnPrint: "Print list",
      refineVerified: "Verified recently",
      refinePhone: "Has phone",
      refineWebsite: "Has website",
      refineNoSsn: "No SSN required",
      refineOnlySsn: "Requires SSN",
      startKicker: "2-Tap Personalized Action Plan",
      startTitle: "Not sure what NC help you qualify for?",
      startBody: "Pick your ZIP code or county and 1–3 urgent needs for a free printable plan — Expedited SNAP, CIP/LIEAP, WIC, Medicaid, rent, shelter & local offices (English & Español).",
      startCta: "Start Here →",
      scenariosKicker: "Start here",
      scenariosHeading: "What can we help with today?",
      scenariosSub: "One-tap shortcuts for the most urgent needs facing North Carolina families.",
      spotlightEyebrow: "Available in all 100 NC counties",
      spotlightTitle: "Statewide programs you can apply for today",
      spotlightSub: "Whether you live in a major city or a rural mountain or coastal county, these statewide programs serve every NC resident.",
      spotlightBtn: "Browse all statewide programs →",
      spotTag1: "Online Portal",
      spotDesc1: "Apply for SNAP, Medicaid, LIEAP heating aid & Work First.",
      spotTag2: "Jobs & Training",
      spotDesc2: "Free job search, resume help & career training statewide.",
      spotTag3: "Free Prescriptions",
      spotDesc3: "Free mail-order medicine for uninsured NC residents.",
      faqHeading: "Frequently Asked Questions",
      resultsHeading: "Results",
      statewideBadge: "Statewide NC",
      alsoStatewide: "Also available in every NC county",
      alsoStatewideSub: "These statewide helplines and portals serve residents anywhere in North Carolina.",
      floatingSavedLabel: "Saved list",
      floatingSavedAria: "Open saved shortlist",
      backToTopAria: "Back to top",
      urgentBarAria: "Urgent crisis and help lines",
      brandHomeAria: "NC Resources home",
      navPrimaryAria: "Primary",
      langSwitchAria: "Language",
      metricsAria: "Directory coverage summary",
      filtersAria: "Filter North Carolina resources",
      quickAreasAria: "Quick North Carolina counties and cities",
      refineAria: "Refine results",
      homeDiscoveryAria: "Quick ways to find help",
      startBannerAria: "Guided two-step help finder",
      statewideSectionAria: "Statewide North Carolina programs",
      footDirAria: "North Carolina resource directories",
      savedHeading: "Your saved shortlist",
      savedEmpty: "You haven't saved any listings yet. Tap the bookmark icon on any agency card to build a printable or shareable shortlist.",
      savedFilteredEmpty: "None of your saved listings match the active refine filters.",
      resetRefineBtn: "Reset refine filters",
      anyCity: "Any city",
      anyCounty: "Any county",
      anyNeed: "Any kind of help",
      loadingAgencies: "Loading agencies…",
      loadingShort: "Loading…",
      agencySingular: "agency",
      agencyPlural: "agencies",
      inPlace: "in",
      inAnyCounty: "in any NC county",
      acrossNC: "across NC",
      matching: "matching",
      noMatchesTitle: "No local matches found.",
      noMatchesBody: "Try switching between City and County, turning off a refine toggle, or clearing your search.",
      noMatches211: "For 24/7 free referrals across NC, dial",
      addrMissing: "Address not listed — call before visiting",
      whoLabel: "Who can apply:",
      bringLabel: "Bring:",
      howLabel: "How:",
      noteLabel: "Note:",
      ssnBadge: "SSN / SS Card Required",
      ssnWhoTag: "Social Security card / SSN required",
      callBtn: "Call",
      call211Btn: "Call 2-1-1 first",
      directionsBtn: "Directions",
      websiteBtn: "Website",
      shareBtn: "Share",
      saveAria: "Save to shortlist",
      unsaveAria: "Remove from shortlist",
      detailsOpen: "Program details",
      detailsHide: "Hide details",
      detailError: "Couldn't load extra details right now.",
      retryBtn: "Try again",
      lastChecked: "Checked:",
      verifiedBadge: "Verified",
      copiedToast: "Copied listing details — ready to paste or text",
      copiedListToast: "Copied entire saved shortlist — ready to paste or text",
      copyFailToast: "Could not copy automatically — please select and copy the text.",
      savedToast: "Added to your saved shortlist",
      removedToast: "Removed from your saved shortlist",
      noContactWarn: "We don't have a phone or website for this location. Call 2-1-1 to verify before going.",
      footUrgentStrong: "Need help right now?",
      footUrgentBody: "Dial",
      footUrgentOr: "for emergencies,",
      footUrgentCrisis: "for mental health & crisis support, or",
      footUrgent211: "for 24/7 community referrals.",
      footFreeStrong: "This is a free public service.",
      footDisclaimer: "Information was gathered from each agency's own website, NC DHHS county directories, and public referral networks. Agency hours, phone numbers, and funding change frequently.",
      footCallFirst: "Please call before going.",
      footBuilt: "Built with",
      footBy: "by Diana K @",
      footUpdated: "Updated",
      footAbout: "About this directory & hotlines",
      showMore: "Show more agencies",
      remainingLabel: "remaining",
      reportOutdated: "Report outdated info",
      reportFlagged: "Flagged — thank you",
      reportPhone: "Phone wrong",
      reportHours: "Hours changed",
      reportClosed: "Closed / out of funds",
      reportAddress: "Wrong address",
      reportThanks: "Thanks for flagging this — we review reports to keep NC listings accurate.",
      reportMoreHelp: "More ways to help",
      reportToast: "Thanks — flagged for verification. Dial 2-1-1 for immediate help.",
      titleSuffix: "Free help across North Carolina",
      titleSaved: "Saved List",
      printDirectoryName: "North Carolina Directory",
      printMetaPrefix: "nc-resources.org · Printed",
      printMetaSuffix: "Please call agencies before visiting · 24/7 referrals: 2-1-1 · Crisis: 988 · Emergency: 911",
      shareAddr: "Address:",
      sharePhone: "Phone:",
      shareHours: "Hours:",
      shareWeb: "Website:",
      shareSuffix: "Found via https://nc-resources.org/ (please call before going)",
      shareListTitle: "NC Resources Shortlist",
      shareListHeader: "NC Resources Shortlist (nc-resources.org — please call before going)",
      fatalTitle: "The interactive directory couldn't load.",
      fatalBody: "You can still use the county, category, and statewide links below, or try again.",
      fatal211: "For 24/7 free community referrals across NC, dial",
      fatalDetail: "Technical detail:",
    },
    es: {
      skipLink: "Ir a búsqueda y filtros",
      urgentLabel: "¿Necesitas ayuda ahora?",
      urgent911: "Emergencia",
      urgent211: "Referencias 24/7",
      urgent988: "Línea de Crisis",
      brandTagline: "Ayuda comunitaria gratis · Los 100 condados de NC",
      navSaved: "Guardados",
      navSavedAria: "Ver lista guardada",
      navStart: "Comienza Aquí",
      navGuides: "Guías",
      navCounties: "Condados",
      navAbout: "Acerca de",
      heroEyebrow: "Independiente · Gratis · Sin Cuenta · Sin Anuncios",
      heroTitleLead: "Ayuda comunitaria gratuita en",
      heroTitleAccent: "Carolina del Norte.",
      heroSub: "Teléfonos, direcciones y horarios reales para comida, vivienda, facturas, salud y apoyo familiar — hecho para familias y trabajadores sociales.",
      statPrograms: "Recursos verificados",
      statCounties: "Condados de NC",
      statCities: "Ciudades y pueblos",
      statCategories: "Categorías de ayuda",
      labelWhere: "Buscar por",
      optCity: "Ciudad",
      optCounty: "Condado",
      labelNeed: "Qué necesitas",
      labelSearch: "Buscar por nombre, programa o palabra clave",
      searchPlaceholder: "ej. WIC, dental, comida, renta, refugio",
      btnClear: "Limpiar",
      btnClearAria: "Limpiar todos los filtros",
      quickAreas: "Áreas populares:",
      statewideChip: "Todo NC (Estatal)",
      btnAllCategories: "Ver categorías",
      btnCopySaved: "Copiar lista guardada",
      btnPrint: "Imprimir lista",
      refineVerified: "Verificado reciente",
      refinePhone: "Con teléfono",
      refineWebsite: "Con sitio web",
      refineNoSsn: "Sin Seguro Social",
      refineOnlySsn: "Pide Seguro Social",
      startKicker: "Plan de Acción Personalizado en 2 Toques",
      startTitle: "¿No sabes a qué ayuda de NC calificas?",
      startBody: "Elige tu código postal (ZIP) o condado y 1–3 necesidades urgentes para un plan imprimible gratis — SNAP acelerado, CIP/LIEAP, WIC, Medicaid, renta, refugio y oficinas locales (English y Español).",
      startCta: "Comienza Aquí →",
      scenariosKicker: "Comienza aquí",
      scenariosHeading: "¿En qué podemos ayudarte hoy?",
      scenariosSub: "Accesos rápidos para las necesidades más urgentes de las familias en Carolina del Norte.",
      spotlightEyebrow: "Disponible en los 100 condados de NC",
      spotlightTitle: "Programas estatales que puedes solicitar hoy",
      spotlightSub: "Sin importar en qué condado vivas, estos programas estatales atienden a todos los residentes elegibles de NC.",
      spotlightBtn: "Ver todos los programas estatales →",
      spotTag1: "Portal en Línea",
      spotDesc1: "Solicita SNAP, Medicaid, ayuda de calefacción LIEAP y Work First.",
      spotTag2: "Empleo y Capacitación",
      spotDesc2: "Búsqueda de empleo, currículum y capacitación gratuita estatal.",
      spotTag3: "Medicinas Gratis",
      spotDesc3: "Farmacia gratuita por correo para residentes sin seguro.",
      faqHeading: "Preguntas Frecuentes",
      resultsHeading: "Resultados",
      statewideBadge: "Estatal NC",
      alsoStatewide: "También disponible en todo Carolina del Norte",
      alsoStatewideSub: "Estas líneas de ayuda y portales estatales atienden a residentes en los 100 condados.",
      floatingSavedLabel: "Lista guardada",
      floatingSavedAria: "Abrir lista guardada",
      backToTopAria: "Volver arriba",
      urgentBarAria: "Líneas urgentes de crisis y ayuda",
      brandHomeAria: "Inicio de NC Resources",
      navPrimaryAria: "Principal",
      langSwitchAria: "Idioma",
      metricsAria: "Resumen de cobertura del directorio",
      filtersAria: "Filtrar recursos de Carolina del Norte",
      quickAreasAria: "Condados y ciudades frecuentes de Carolina del Norte",
      refineAria: "Refinar resultados",
      homeDiscoveryAria: "Formas rápidas de encontrar ayuda",
      startBannerAria: "Asistente guiado de ayuda en 2 pasos",
      statewideSectionAria: "Programas estatales de Carolina del Norte",
      footDirAria: "Directorios de recursos de Carolina del Norte",
      savedHeading: "Tu lista guardada",
      savedEmpty: "Aún no has guardado ningún recurso. Toca el ícono de marcador en cualquier tarjeta para armar tu lista para imprimir o compartir.",
      savedFilteredEmpty: "Ninguno de tus recursos guardados coincide con los filtros rápidos activos.",
      resetRefineBtn: "Quitar filtros rápidos",
      anyCity: "Cualquier ciudad",
      anyCounty: "Cualquier condado",
      anyNeed: "Cualquier tipo de ayuda",
      loadingAgencies: "Cargando agencias…",
      loadingShort: "Cargando…",
      agencySingular: "agencia",
      agencyPlural: "agencias",
      inPlace: "en",
      inAnyCounty: "en cualquier condado de NC",
      acrossNC: "en todo NC",
      matching: "con",
      noMatchesTitle: "No se encontraron resultados locales.",
      noMatchesBody: "Prueba cambiar entre Ciudad y Condado, quitar un filtro rápido o borrar tu búsqueda.",
      noMatches211: "Para referencias gratuitas 24/7 en español, llama al",
      addrMissing: "Dirección no disponible — llama antes de ir",
      whoLabel: "Quiénes pueden aplicar:",
      bringLabel: "Llevar:",
      howLabel: "Cómo:",
      noteLabel: "Nota:",
      ssnBadge: "Requiere Seguro Social",
      ssnWhoTag: "Requiere tarjeta / número de Seguro Social",
      callBtn: "Llamar",
      call211Btn: "Llama al 2-1-1",
      directionsBtn: "Cómo llegar",
      websiteBtn: "Sitio web",
      shareBtn: "Compartir",
      saveAria: "Guardar en mi lista",
      unsaveAria: "Quitar de mi lista",
      detailsOpen: "Ver detalles",
      detailsHide: "Ocultar detalles",
      detailError: "No se pudieron cargar los detalles en este momento.",
      retryBtn: "Intentar de nuevo",
      lastChecked: "Verificado:",
      verifiedBadge: "Verificado",
      copiedToast: "Copiado — listo para pegar o enviar por mensaje",
      copiedListToast: "Lista guardada copiada — lista para enviar",
      copyFailToast: "No se pudo copiar automáticamente — selecciona y copia el texto.",
      savedToast: "Guardado en tu lista",
      removedToast: "Quitado de tu lista",
      noContactWarn: "No tenemos teléfono ni sitio web para este lugar. Llama al 2-1-1 para confirmar antes de ir.",
      footUrgentStrong: "¿Necesitas ayuda ahora?",
      footUrgentBody: "Llama al",
      footUrgentOr: "para emergencias,",
      footUrgentCrisis: "para crisis de salud mental, o al",
      footUrgent211: "para referencias 24/7 en español.",
      footFreeStrong: "Este es un servicio público gratuito.",
      footDisclaimer: "La información fue recopilada de los sitios de cada agencia, directorios de NC DHHS y redes públicas. Los horarios y teléfonos cambian con frecuencia.",
      footCallFirst: "Por favor llama antes de ir.",
      footBuilt: "Hecho con",
      footBy: "por Diana K @",
      footUpdated: "Actualizado",
      footAbout: "Acerca del directorio y líneas de ayuda",
      showMore: "Mostrar más agencias",
      remainingLabel: "más",
      reportOutdated: "¿Info desactualizada?",
      reportFlagged: "Reportado — gracias",
      reportPhone: "Teléfono incorrecto",
      reportHours: "Horario cambió",
      reportClosed: "Cerrado / sin fondos",
      reportAddress: "Dirección incorrecta",
      reportThanks: "Gracias por avisarnos — revisamos los reportes para mantener el directorio al día.",
      reportMoreHelp: "Más formas de ayudar",
      reportToast: "Gracias — marcado para revisión. Llama al 2-1-1 si necesitas ayuda ahora.",
      titleSuffix: "Ayuda comunitaria gratuita en Carolina del Norte",
      titleSaved: "Lista Guardada",
      printDirectoryName: "Directorio de Carolina del Norte",
      printMetaPrefix: "nc-resources.org · Impreso",
      printMetaSuffix: "Por favor llama antes de ir · Referencias 24/7: 2-1-1 · Crisis: 988 · Emergencias: 911",
      shareAddr: "Dirección:",
      sharePhone: "Teléfono:",
      shareHours: "Horario:",
      shareWeb: "Sitio web:",
      shareSuffix: "Encontrado en https://nc-resources.org/?lang=es (por favor llama antes de ir)",
      shareListTitle: "Lista Guardada de NC Resources",
      shareListHeader: "Lista Guardada de NC Resources (nc-resources.org — por favor llama antes de ir)",
      fatalTitle: "No se pudo cargar el directorio interactivo.",
      fatalBody: "Todavía puedes usar los enlaces por condado, categoría y estatales de abajo, o intentar de nuevo.",
      fatal211: "Para referencias gratuitas 24/7 en español en NC, llama al",
      fatalDetail: "Detalle técnico:",
    },
  };

  const ES_FAQ_FALLBACK = [
    {
      q: "¿Cómo encuentro comida gratis, ayuda con renta o facturas cerca de mí en Carolina del Norte?",
      a: "Selecciona tu ciudad o condado arriba y elige lo que necesitas (Comida y Despensas, Alquiler y Vivienda, Luz/Gas/Agua, Refugio, Salud o Apoyo Familiar), prueba nuestra guía rápida Comienza Aquí o explora tu condado directamente. Cada recurso incluye teléfonos, direcciones, horarios y requisitos verificados.",
    },
    {
      q: "¿NC Resources es completamente gratis y privado?",
      a: "Sí. NC Resources es un servicio público independiente, sin anuncios y sin registro. Tu lista guardada se mantiene únicamente en tu dispositivo y puedes imprimirla o compartirla por mensaje en un toque.",
    },
    {
      q: "¿Puedo encontrar programas de ayuda en Carolina del Norte sin número de Seguro Social (SSN)?",
      a: "Sí. Los programas que piden tarjeta o número de Seguro Social están marcados claramente en rojo, y puedes activar el filtro «Sin Seguro Social» en cualquier búsqueda para ver despensas, clínicas y ayudas abiertas sin SSN.",
    },
    {
      q: "¿Qué hago si necesito ayuda de emergencia ahora mismo en Carolina del Norte?",
      a: "Para emergencias que pongan en peligro la vida llama al 911. Para referencias comunitarias gratuitas y confidenciales 24/7 en los 100 condados de NC llama al 2-1-1. Para crisis de salud mental llama o envía mensaje al 988 (Español opción 2, Veteranos opción 1).",
    },
  ];

  const ES_FOOT_HEADS = {
    "Help Categories": "Categorías de Ayuda",
    "Top NC Counties": "Condados Principales de NC",
    "Major NC Cities": "Ciudades Principales de NC",
    "Action Guides & Español": "Guías de Acción y Español",
  };

  function hydrateColumnar(p) {
    if (!p) return [];
    if (Array.isArray(p.rows)) return p.rows;
    const d = p.d || [];
    const n = p.n || 0;
    const dec = (col, i) => {
      if (!col) return "";
      const v = col[i];
      return typeof v === "number" ? d[v] : (v || "");
    };
    const sn = p.sn || {};
    const rows = new Array(n);
    let id = 0;
    for (let i = 0; i < n; i++) {
      id += p.id[i];
      let w = dec(p.w, i);
      if (w && w.charCodeAt(0) === 126) w = "https://" + w.slice(1);
      const row = {
        id,
        agency: dec(p.a, i),
        program: dec(p.p, i),
        bucket: dec(p.b, i),
        county: dec(p.co, i),
        city: dec(p.ci, i),
        zip: p.z && p.z[i] !== "" && p.z[i] != null ? p.z[i] : null,
        address: dec(p.ad, i),
        phone: dec(p.ph, i),
        website: w,
        schedule: dec(p.sc, i),
        eligibility: dec(p.el, i),
        apply: dec(p.ap, i),
        documents: dec(p.do, i),
        notes: dec(p.no, i),
        last_verified: dec(p.lv, i),
      };
      if (Object.prototype.hasOwnProperty.call(sn, i)) {
        row.requires_ssn = sn[i] === 1;
      }
      rows[i] = row;
    }
    return rows;
  }

  function registerRows(rows) {
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r._idx === undefined) r._idx = nextRowIdx++;
      rowsById.set(r.id, r);
    }
  }

  function parseIsoDateMs(s) {
    if (!s) return NaN;
    const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return NaN;
    return Date.UTC(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
  }

  function setGeneratedAt(dateStr) {
    generatedAtMs = parseIsoDateMs(dateStr);
    verifiedDateCache = Object.create(null);
  }

  function isVerified(r) {
    if (!r || !r.last_verified) return false;
    const lv = r.last_verified;
    if (lv in verifiedDateCache) return verifiedDateCache[lv];
    const tMs = parseIsoDateMs(lv);
    let ok = false;
    if (!isNaN(tMs)) {
      const ref = !isNaN(generatedAtMs) ? generatedAtMs : Date.now();
      const diff = ref - tMs;
      ok = diff >= -86400000 && diff <= NINETY_DAYS_MS;
    }
    verifiedDateCache[lv] = ok;
    return ok;
  }

  function loadSavedIds() {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr.map(Number).filter(Boolean) : []);
    } catch {
      return new Set();
    }
  }

  function persistSavedIds() {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify([...savedIds]));
    } catch {
      // ignore storage errors in private browsing
    }
    updateSavedBadges();
  }

  function updateSavedBadges() {
    const n = savedIds.size;
    if (navSavedCount) navSavedCount.textContent = String(n);
    if (floatingSavedCount) floatingSavedCount.textContent = String(n);
    if (navSavedBtn) navSavedBtn.classList.toggle("is-hidden", n === 0);
    if (floatingSavedBtn) floatingSavedBtn.classList.toggle("is-hidden", n === 0 || viewingSaved);
  }

  function t(key) {
    return (I18N[currentLang] && I18N[currentLang][key]) || I18N.en[key] || key;
  }

  function catLabel(bucket) {
    if (currentLang === "es" && CATEGORY_META[bucket] && CATEGORY_META[bucket].es) {
      return CATEGORY_META[bucket].es;
    }
    return bucket;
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
    const str = String(s);
    if (!ACCENT_RE.test(str)) return str.toLowerCase();
    return str
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function cleanField(val) {
    if (!val) return "";
    const s = String(val).trim();
    return !s || PLACEHOLDER_RE.test(s) ? "" : s;
  }

  function formatAgencyName(name) {
    if (!name) return "";
    const letters = name.replace(/[^a-zA-Z]/g, "");
    if (!letters) return name;
    const upperRatio = (letters.match(/[A-Z]/g) || []).length / letters.length;
    if (upperRatio < 0.85 || letters.length < 5) return name;

    const words = name.split(/(\s+|-|\/)/);
    let wordIndex = 0;
    return words
      .map((part) => {
        if (/^(\s+|-|\/)$/.test(part)) return part;
        const clean = part.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
        const isFirst = wordIndex === 0;
        wordIndex++;
        if (ACRONYMS.has(clean)) return part.toUpperCase();
        const lower = part.toLowerCase();
        if (!isFirst && MINOR_WORDS.has(lower)) return lower;
        if (/^mc[a-z]{2,}/.test(lower)) {
          return "Mc" + lower.charAt(2).toUpperCase() + lower.slice(3);
        }
        return lower.replace(/[a-z]/, (c) => c.toUpperCase());
      })
      .join("");
  }

  function requiresSSN(r) {
    if (!r) return false;
    if (r.requires_ssn === false) return false;
    if (r.requires_ssn === true) return true;
    const docs = r.documents;
    if (!docs || !SSN_RE.test(docs)) return false;
    if (SSN_NEG_RE.test(docs)) return false;
    return true;
  }

  function flagFor(notes, noContact) {
    if (noContact) return "caution";
    if (!notes) return null;
    if (CRITICAL_FLAG_RE.test(notes)) return "critical";
    if (CAUTION_FLAG_RE.test(notes)) return "caution";
    return null;
  }

  function telHref(phone) {
    if (!phone) return null;
    const primary = String(phone)
      .replace(/(\d)\s*x\s*\d+.*$/i, "$1")
      .split(/\b(?:ext\.?|extension|or)\b|[\/;]/i)[0]
      .trim();
    const digits = primary.replace(/\D/g, "");
    if (SHORT_CODES.has(digits)) return "tel:" + digits;
    if (digits.length === 10) return "tel:+1" + digits;
    if (digits.length === 11 && digits[0] === "1") return "tel:+" + digits;
    const nanp = primary.match(/(?:\+?1[-.\s]?)?\(?([2-9]\d{2})\)?[-.\s]?(\d{3})[-.\s]?(\d{4})/);
    if (nanp) return "tel:+1" + nanp[1] + nanp[2] + nanp[3];
    if (digits.length === 7) return "tel:" + digits;
    return null;
  }

  function mapsHref(addr, city, zip) {
    if (!addr || city === "Statewide") return null;
    const a = String(addr).trim();
    if (!a || PO_BOX_RE.test(a) || NON_PHYSICAL_ADDR_RE.test(a)) return null;
    const physicalPart = a
      .replace(/\(?\s*(?:mailing:?\s*)?(?:p\.?\s*o\.?\s*box|post\s+office\s+box)\s*#?\s*\d[\w-]*[^)]*\)?/gi, "")
      .trim();
    if (!physicalPart || !/\d/.test(physicalPart)) return null;
    const parts = [a, city, "NC", zip].filter(Boolean);
    if (!parts.length) return null;
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(parts.join(", "));
  }

  function ensureProtocol(url) {
    if (!url) return null;
    const trimmed = String(url).trim();
    if (!trimmed || /\s/.test(trimmed)) return null;
    const candidate = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : "https://" + trimmed;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
      if (!parsed.hostname || parsed.hostname.indexOf(".") === -1) return null;
      return parsed.href;
    } catch {
      return null;
    }
  }

  function fallbackExecCopy(text) {
    let ta = null;
    try {
      ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.className = "visually-hidden";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch {
      if (ta && ta.parentNode) ta.parentNode.removeChild(ta);
      return false;
    }
  }

  function copyText(text, successMsg) {
    const onOk = () => showToast(successMsg);
    const onFail = () => showToast(t("copyFailToast"));
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onOk, () => {
        if (fallbackExecCopy(text)) onOk();
        else onFail();
      });
    } else if (fallbackExecCopy(text)) {
      onOk();
    } else {
      onFail();
    }
  }

  function shareOrCopy(title, text, successMsg) {
    if (navigator.share) {
      navigator.share({ title, text }).catch((err) => {
        if (err && err.name === "AbortError") return;
        copyText(text, successMsg);
      });
    } else {
      copyText(text, successMsg);
    }
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2600);
  }

  /* ---------- Progressive Shard & Fallback Data Loader ---------- */

  function buildBootFromFullData(data) {
    const rows = Array.isArray(data.rows) ? data.rows : [];
    const countyBucketCounts = Object.create(null);
    const cityBucketCounts = Object.create(null);
    const cityCountiesSets = Object.create(null);

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const b = r.bucket || "Other";
      if (r.county) {
        if (!countyBucketCounts[r.county]) countyBucketCounts[r.county] = Object.create(null);
        countyBucketCounts[r.county][b] = (countyBucketCounts[r.county][b] || 0) + 1;
      }
      if (r.city) {
        if (!cityBucketCounts[r.city]) cityBucketCounts[r.city] = Object.create(null);
        cityBucketCounts[r.city][b] = (cityBucketCounts[r.city][b] || 0) + 1;
        if (r.county && r.county !== "Statewide") {
          if (!cityCountiesSets[r.city]) cityCountiesSets[r.city] = new Set();
          cityCountiesSets[r.city].add(r.county);
        }
      }
    }

    const cityToCounties = Object.create(null);
    for (const c in cityCountiesSets) {
      if (Object.prototype.hasOwnProperty.call(cityCountiesSets, c)) {
        cityToCounties[c] = Array.from(cityCountiesSets[c]);
      }
    }

    return {
      generated_at: data.generated_at || "",
      total: data.total || rows.length,
      facets: data.facets || {
        counties: Object.keys(countyBucketCounts).sort(),
        cities: Object.keys(cityBucketCounts).sort(),
        buckets: Object.keys(CATEGORY_META),
      },
      countyBucketCounts,
      cityBucketCounts,
      topCityShards: Object.create(null),
      cityToCounties,
    };
  }

  function ingestBoot(b) {
    boot = b;
    setGeneratedAt(boot.generated_at || "");
    countySet = new Set((boot.facets && boot.facets.counties) || []);
    citySet = new Set((boot.facets && boot.facets.cities) || []);
    if (dataDateEl && boot.generated_at) {
      dataDateEl.textContent = formatVerifiedDate(boot.generated_at);
    }
    if (statTotalEl && boot.total) {
      statTotalEl.textContent = Number(boot.total).toLocaleString();
    }
    if (statCitiesEl && boot.facets && boot.facets.cities) {
      statCitiesEl.textContent = String(boot.facets.cities.filter((c) => c !== "Statewide").length);
    }
    if (statBucketsEl && boot.facets && boot.facets.buckets) {
      statBucketsEl.textContent = String(boot.facets.buckets.length);
    }
    return boot;
  }

  function loadFullFallbackData() {
    if (allRowsCache) return Promise.resolve(allRowsCache);
    if (fallbackDataPromise) return fallbackDataPromise;
    fallbackDataPromise = fetch("/data.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        const rows = Array.isArray(data.rows) ? data.rows : hydrateColumnar(data);
        registerRows(rows);
        allRowsCache = rows;
        statewideRowsCache = rows.filter((r) => r.county === "Statewide");
        shardCache.set("all.json", allRowsCache);
        shardCache.set("statewide.json", statewideRowsCache);
        if (!boot) ingestBoot(buildBootFromFullData(data));
        fallbackDataPromise = null;
        return allRowsCache;
      })
      .catch((err) => {
        fallbackDataPromise = null;
        throw err;
      });
    return fallbackDataPromise;
  }

  function loadBoot() {
    if (boot) return Promise.resolve(boot);
    if (bootPromise) return bootPromise;
    if (!DATA_BASE) {
      bootPromise = loadFullFallbackData()
        .then(() => boot)
        .catch((err) => {
          bootPromise = null;
          throw err;
        });
      return bootPromise;
    }
    bootPromise = fetch(`${DATA_BASE}/boot.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        bootPromise = null;
        return ingestBoot(data);
      })
      .catch((err) => {
        console.warn("boot.json fetch failed, falling back to /data.json:", err);
        return loadFullFallbackData()
          .then(() => {
            bootPromise = null;
            return boot;
          })
          .catch((fallbackErr) => {
            bootPromise = null;
            throw fallbackErr;
          });
      });
    return bootPromise;
  }

  function extractFromAll(relPath) {
    if (!allRowsCache) return [];
    if (relPath === "all.json") return allRowsCache;
    if (relPath === "statewide.json") return statewideRowsCache || [];
    const slug = relPath.replace(/^[^/]+\//, "").replace(/\.json$/, "");
    let extracted;
    if (relPath.startsWith("counties/")) {
      extracted = allRowsCache.filter((r) => toSlug(r.county) === slug);
    } else if (relPath.startsWith("cities/")) {
      extracted = allRowsCache.filter((r) => toSlug(r.city) === slug);
    } else if (relPath.startsWith("buckets/")) {
      extracted = allRowsCache.filter((r) => toSlug(r.bucket) === slug);
    } else {
      extracted = allRowsCache;
    }
    shardCache.set(relPath, extracted);
    return extracted;
  }

  function fetchShard(relPath) {
    if (shardCache.has(relPath)) return Promise.resolve(shardCache.get(relPath));
    if (allRowsCache) return Promise.resolve(extractFromAll(relPath));
    if (shardPromises.has(relPath)) return shardPromises.get(relPath);
    if (!DATA_BASE) {
      return loadFullFallbackData().then(() => extractFromAll(relPath));
    }
    const p = fetch(`${DATA_BASE}/${relPath}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((payload) => {
        let rows = hydrateColumnar(payload);
        if (relPath === "statewide.json") {
          rows = rows.filter((r) => r.county === "Statewide");
          statewideRowsCache = rows;
        } else if (relPath === "all.json") {
          allRowsCache = rows;
          if (!statewideRowsCache) {
            statewideRowsCache = rows.filter((r) => r.county === "Statewide");
            shardCache.set("statewide.json", statewideRowsCache);
          }
        }
        registerRows(rows);
        shardCache.set(relPath, rows);
        shardPromises.delete(relPath);
        return rows;
      })
      .catch((err) => {
        shardPromises.delete(relPath);
        console.warn(`Shard fetch failed (${relPath}), falling back to /data.json:`, err);
        return loadFullFallbackData().then(() => extractFromAll(relPath));
      });
    shardPromises.set(relPath, p);
    return p;
  }

  function getTopCitySlug(city) {
    if (!boot || !boot.topCityShards) return "";
    if (Array.isArray(boot.topCityShards)) {
      return boot.topCityShards.includes(city) ? toSlug(city) : "";
    }
    const v = boot.topCityShards[city];
    if (!v) return "";
    return typeof v === "string" ? v : toSlug(city);
  }

  function getCityCounties(city) {
    if (!boot || !boot.cityToCounties) return null;
    const raw = boot.cityToCounties[city];
    if (!Array.isArray(raw) || !raw.length) return null;
    const countiesList = (boot.facets && boot.facets.counties) || [];
    return raw
      .map((c) => (typeof c === "number" ? countiesList[c] : c))
      .filter((c) => c && c !== "Statewide");
  }

  function planShardsForState(state) {
    if (viewingSaved) {
      if (savedIds.size === 0) return { mode: "saved-empty", paths: [], needStatewide: false };
      let allLoaded = true;
      for (const id of savedIds) {
        if (!rowsById.has(id)) {
          allLoaded = false;
          break;
        }
      }
      if (allLoaded) return { mode: "saved-local", paths: [], needStatewide: false };
      return { mode: "all", paths: ["all.json"], needStatewide: false };
    }

    if (!state.placeValue && !state.bucket && !state.search && !refine.noSsn && !refine.onlySsn) {
      return { mode: "home", paths: [], needStatewide: false };
    }

    if (state.placeValue === "Statewide") {
      return { mode: "statewide", paths: ["statewide.json"], needStatewide: false };
    }

    if (state.placeValue && state.placeType === "county") {
      if (!countySet.has(state.placeValue)) {
        return { mode: "empty-place", paths: ["statewide.json"], needStatewide: true };
      }
      return {
        mode: "county",
        paths: [`counties/${toSlug(state.placeValue)}.json`, "statewide.json"],
        needStatewide: true,
      };
    }

    if (state.placeValue && state.placeType === "city") {
      const topSlug = getTopCitySlug(state.placeValue);
      if (topSlug) {
        return {
          mode: "city",
          paths: [`cities/${topSlug}.json`, "statewide.json"],
          needStatewide: true,
        };
      }
      const counties = getCityCounties(state.placeValue);
      if (counties && counties.length) {
        const paths = counties.map((c) => `counties/${toSlug(c)}.json`);
        paths.push("statewide.json");
        return { mode: "city-counties", paths, needStatewide: true };
      }
      if (citySet.has(state.placeValue)) {
        return { mode: "all", paths: ["all.json"], needStatewide: true };
      }
      return { mode: "empty-place", paths: ["statewide.json"], needStatewide: true };
    }

    if (!state.placeValue && state.bucket) {
      return {
        mode: "bucket",
        paths: [`buckets/${toSlug(state.bucket)}.json`, "statewide.json"],
        needStatewide: false,
      };
    }

    return { mode: "all", paths: ["all.json"], needStatewide: false };
  }

  function mergeUniqueById(arrays) {
    if (arrays.length === 1) return arrays[0];
    const seen = new Set();
    const out = [];
    for (let a = 0; a < arrays.length; a++) {
      const arr = arrays[a];
      for (let i = 0; i < arr.length; i++) {
        const r = arr[i];
        if (!seen.has(r.id)) {
          seen.add(r.id);
          out.push(r);
        }
      }
    }
    return out;
  }

  function assemblePlanData(plan, loadedArrays) {
    if (plan.mode === "home") return null;
    if (plan.mode === "saved-empty") return { primary: [], statewide: [] };
    if (plan.mode === "saved-local") {
      const rows = [];
      for (const id of savedIds) {
        const r = rowsById.get(id);
        if (r) rows.push(r);
      }
      return { primary: rows, statewide: [] };
    }
    if (plan.mode === "statewide") {
      return { primary: loadedArrays[0] || [], statewide: [] };
    }
    if (plan.mode === "empty-place") {
      return { primary: [], statewide: loadedArrays[0] || [] };
    }
    if (plan.mode === "county") {
      return { primary: loadedArrays[0] || [], statewide: loadedArrays[1] || [] };
    }
    if (plan.mode === "city" || plan.mode === "city-counties") {
      const sw = loadedArrays[loadedArrays.length - 1] || [];
      const primaryParts = loadedArrays.slice(0, loadedArrays.length - 1);
      primaryParts.push(sw);
      return { primary: mergeUniqueById(primaryParts), statewide: sw };
    }
    if (plan.mode === "bucket") {
      return { primary: mergeUniqueById(loadedArrays), statewide: [] };
    }
    return {
      primary: loadedArrays[0] || [],
      statewide: statewideRowsCache || [],
    };
  }

  function getCachedRowsForPlan(plan) {
    if (plan.mode === "home") return null;
    if (plan.mode === "saved-empty" || plan.mode === "saved-local") {
      return assemblePlanData(plan, []);
    }
    const arrays = new Array(plan.paths.length);
    for (let i = 0; i < plan.paths.length; i++) {
      const p = plan.paths[i];
      if (shardCache.has(p)) {
        arrays[i] = shardCache.get(p);
      } else if (allRowsCache) {
        arrays[i] = extractFromAll(p);
      } else {
        return undefined;
      }
    }
    return assemblePlanData(plan, arrays);
  }

  function loadRowsForPlan(plan) {
    const sync = getCachedRowsForPlan(plan);
    if (sync !== undefined) return Promise.resolve(sync);
    return Promise.all(plan.paths.map(fetchShard)).then((arrays) => assemblePlanData(plan, arrays));
  }

  /* ---------- Sharded Detail Loader (64 buckets + retryable fallback) ---------- */

  function loadDetailsFallback() {
    if (detailsFallbackCache) return Promise.resolve(detailsFallbackCache);
    if (detailsFallbackPromise) return detailsFallbackPromise;
    detailsFallbackPromise = fetch("/details.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data) => {
        detailsFallbackCache = data || {};
        detailsFallbackPromise = null;
        return detailsFallbackCache;
      })
      .catch((err) => {
        detailsFallbackPromise = null;
        throw err;
      });
    return detailsFallbackPromise;
  }

  function loadDetailText(rowId) {
    const keyStr = String(rowId);
    if (detailsFallbackCache) {
      return Promise.resolve(detailsFallbackCache[keyStr] || "");
    }
    const numId = Number(rowId);
    if (!DATA_BASE || !Number.isFinite(numId)) {
      return loadDetailsFallback().then((cache) => cache[keyStr] || "");
    }
    const shardKey = String(((numId % 64) + 64) % 64).padStart(2, "0");
    if (detailShardCache.has(shardKey)) {
      return Promise.resolve(detailShardCache.get(shardKey)[keyStr] || "");
    }
    let p = detailShardPromises.get(shardKey);
    if (!p) {
      p = fetch(`${DATA_BASE}/details/${shardKey}.json`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then((data) => {
          detailShardCache.set(shardKey, data || {});
          detailShardPromises.delete(shardKey);
          return data || {};
        })
        .catch((err) => {
          detailShardPromises.delete(shardKey);
          console.warn(`Detail shard ${shardKey} failed, falling back to /details.json:`, err);
          return loadDetailsFallback();
        });
      detailShardPromises.set(shardKey, p);
    }
    return p.then((cache) => cache[keyStr] || "");
  }

  /* ---------- Translations (EN/ES) & Non-Destructive Scenarios ---------- */

  function setLocalizedNode(el, esText) {
    if (!el || el.hasAttribute("data-i18n")) return;
    if (el.dataset.enText === undefined) el.dataset.enText = el.textContent;
    el.textContent = currentLang === "es" ? esText : el.dataset.enText;
  }

  function syncScenariosLanguage() {
    if (!scenariosGridEl) return;
    const existing = scenariosGridEl.querySelectorAll(".scenario-card[data-scenario-bucket]");
    if (existing.length > 0) {
      if (currentLang === "en" && !scenariosGridEl.dataset.translated) return;
      scenariosGridEl.dataset.translated = "1";
      existing.forEach((card) => {
        const sc = SCENARIO_BY_BUCKET[card.dataset.scenarioBucket];
        if (!sc) return;
        const href = currentLang === "es" ? sc.hrefEs : sc.hrefEn;
        if (card.tagName === "A") card.setAttribute("href", href);
        const strong = card.querySelector(".scenario-copy strong");
        const sub = card.querySelector(".scenario-copy span");
        if (strong) strong.textContent = currentLang === "es" ? sc.titleEs : sc.titleEn;
        if (sub) sub.textContent = currentLang === "es" ? sc.subEs : sc.subEn;
      });
      return;
    }
    scenariosGridEl.innerHTML = SCENARIOS.map((sc) => `
      <a class="scenario-card" href="${escapeHtml(currentLang === "es" ? sc.hrefEs : sc.hrefEn)}" data-scenario-bucket="${escapeHtml(sc.bucket)}" data-tone="${sc.tone}">
        <span class="scenario-copy">
          <strong>${escapeHtml(currentLang === "es" ? sc.titleEs : sc.titleEn)}</strong>
          <span>${escapeHtml(currentLang === "es" ? sc.subEs : sc.subEn)}</span>
        </span>
        <span class="scenario-arrow">${useIc("arrow", 16)}</span>
      </a>`).join("");
  }

  function translateStaticHomeChrome() {
    const navLinks = document.querySelectorAll(".hero-nav a.nav-link");
    navLinks.forEach((a) => {
      const href = a.getAttribute("href") || "";
      if (href === "/start" || href === "/start?lang=es") {
        setLocalizedNode(a, t("navStart"));
        a.setAttribute("href", currentLang === "es" ? "/start?lang=es" : "/start");
      } else if (href === "/guides") {
        setLocalizedNode(a, t("navGuides"));
      } else if (href === "/counties") {
        setLocalizedNode(a, t("navCounties"));
      }
    });

    const startBanner = document.querySelector(".start-banner");
    if (startBanner) {
      setLocalizedNode(startBanner.querySelector(".start-banner-kicker"), t("startKicker"));
      setLocalizedNode(startBanner.querySelector("strong"), t("startTitle"));
      setLocalizedNode(startBanner.querySelector("p"), t("startBody"));
      const cta = startBanner.querySelector(".start-banner-cta");
      if (cta) {
        setLocalizedNode(cta, t("startCta"));
        cta.setAttribute("href", currentLang === "es" ? "/start?lang=es" : "/start");
      }
    }

    const faqSec = document.querySelector(".seo-faq");
    if (faqSec) {
      setLocalizedNode(faqSec.querySelector("h2"), t("faqHeading"));
      const details = faqSec.querySelectorAll("details");
      details.forEach((det, idx) => {
        const item = ES_FAQ_FALLBACK[idx];
        if (!item) return;
        setLocalizedNode(det.querySelector("summary"), item.q);
        setLocalizedNode(det.querySelector("p"), item.a);
      });
    }

    document.querySelectorAll(".foot-dir-col h3").forEach((h3) => {
      if (h3.hasAttribute("data-i18n")) return;
      if (h3.dataset.enText === undefined) h3.dataset.enText = h3.textContent;
      const es = ES_FOOT_HEADS[h3.dataset.enText];
      if (es) h3.textContent = currentLang === "es" ? es : h3.dataset.enText;
    });

    const footMetaMap = {
      "/start": "Comienza Aquí",
      "/counties": "Los 100 Condados",
      "/statewide": "Estatal NC",
      "/guides": "Guías de Acción",
      "/help/nc-dss-social-services": "DSS de NC",
      "/help/no-ssn-required": "Ayuda Sin SSN",
    };
    document.querySelectorAll(".foot-bottom .meta a").forEach((a) => {
      if (a.hasAttribute("data-i18n")) return;
      const href = a.getAttribute("href") || "";
      if (footMetaMap[href]) setLocalizedNode(a, footMetaMap[href]);
    });

    if (clearBtn && !clearBtn.hasAttribute("data-i18n-aria")) {
      clearBtn.setAttribute("aria-label", t("btnClearAria"));
    }
    if (navSavedBtn && !navSavedBtn.hasAttribute("data-i18n-aria")) {
      navSavedBtn.setAttribute("aria-label", t("navSavedAria"));
    }
    if (floatingSavedBtn && !floatingSavedBtn.hasAttribute("data-i18n-aria")) {
      floatingSavedBtn.setAttribute("aria-label", t("floatingSavedAria"));
    }
    if (backToTopBtn && !backToTopBtn.hasAttribute("data-i18n-aria")) {
      backToTopBtn.setAttribute("aria-label", t("backToTopAria"));
    }
  }

  function applyTranslations() {
    document.documentElement.lang = currentLang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (k && I18N[currentLang] && I18N[currentLang][k] !== undefined) {
        el.textContent = t(k);
      }
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const k = el.getAttribute("data-i18n-aria");
      if (k && I18N[currentLang] && I18N[currentLang][k] !== undefined) {
        el.setAttribute("aria-label", t(k));
      }
    });
    if (searchEl) searchEl.placeholder = t("searchPlaceholder");

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      const active = btn.dataset.lang === currentLang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    syncScenariosLanguage();
    translateStaticHomeChrome();
  }

  function syncSegmented(placeType) {
    document.querySelectorAll(".seg-btn").forEach((btn) => {
      const active = btn.dataset.placeType === placeType;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function syncRefineButtons() {
    if (toggleVerifiedBtn) {
      toggleVerifiedBtn.classList.toggle("is-active", refine.verified);
      toggleVerifiedBtn.setAttribute("aria-pressed", refine.verified ? "true" : "false");
    }
    if (togglePhoneBtn) {
      togglePhoneBtn.classList.toggle("is-active", refine.phone);
      togglePhoneBtn.setAttribute("aria-pressed", refine.phone ? "true" : "false");
    }
    if (toggleWebsiteBtn) {
      toggleWebsiteBtn.classList.toggle("is-active", refine.website);
      toggleWebsiteBtn.setAttribute("aria-pressed", refine.website ? "true" : "false");
    }
    if (toggleNoSsnBtn) {
      toggleNoSsnBtn.classList.toggle("is-active", refine.noSsn);
      toggleNoSsnBtn.setAttribute("aria-pressed", refine.noSsn ? "true" : "false");
    }
    if (toggleOnlySsnBtn) {
      toggleOnlySsnBtn.classList.toggle("is-active", refine.onlySsn);
      toggleOnlySsnBtn.setAttribute("aria-pressed", refine.onlySsn ? "true" : "false");
    }
  }

  function readState() {
    return {
      placeType: placeTypeEl ? placeTypeEl.value : "city",
      placeValue: placeValueEl ? placeValueEl.value || "" : "",
      bucket: bucketEl ? bucketEl.value || "" : "",
      search: (searchEl && searchEl.value || "").trim(),
      lang: currentLang,
      saved: viewingSaved,
      refine: {
        verified: refine.verified,
        phone: refine.phone,
        website: refine.website,
        noSsn: refine.noSsn,
        onlySsn: refine.onlySsn,
      },
    };
  }

  function urlFromState(s) {
    const params = new URLSearchParams();
    if (viewingSaved) {
      if (s.lang === "es") params.set("lang", "es");
      params.set("saved", "1");
    } else {
      if (s.placeType !== "city") params.set("place", s.placeType);
      if (s.placeValue) params.set(s.placeType, s.placeValue);
      if (s.bucket) params.set("need", s.bucket);
      if (s.search) params.set("q", s.search);
      if (s.lang === "es") params.set("lang", "es");
    }
    if (refine.verified) params.set("verified", "1");
    if (refine.phone) params.set("phone", "1");
    if (refine.website) params.set("website", "1");
    if (refine.noSsn) params.set("nossn", "1");
    if (refine.onlySsn) params.set("onlyssn", "1");
    const qs = params.toString();
    return qs ? `?${qs}` : "/";
  }

  function stateFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const placeType = params.get("place") === "county" ? "county" : "city";
    const noSsn = params.get("nossn") === "1";
    const onlySsn = !noSsn && params.get("onlyssn") === "1";
    return {
      placeType,
      placeValue: params.get(placeType) || "",
      bucket: params.get("need") || "",
      search: (params.get("q") || "").trim(),
      lang: params.get("lang") === "es" ? "es" : "en",
      hasLangParam: params.has("lang"),
      saved: params.get("saved") === "1",
      refine: {
        verified: params.get("verified") === "1",
        phone: params.get("phone") === "1",
        website: params.get("website") === "1" || params.get("web") === "1",
        noSsn,
        onlySsn,
      },
    };
  }

  /* ---------- O(Facets) Boot-Based Facet Population ---------- */

  function computeFacetCounts(state) {
    const buckets = Object.create(null);
    const places = Object.create(null);
    if (!boot) return { buckets, places };

    const map = state.placeType === "county" ? boot.countyBucketCounts : boot.cityBucketCounts;
    const swCounts = boot.countyBucketCounts && boot.countyBucketCounts.Statewide;

    if (map) {
      if (state.placeType === "city" && state.placeValue === "Statewide" && swCounts) {
        for (const b in swCounts) {
          if (Object.prototype.hasOwnProperty.call(swCounts, b)) {
            buckets[b] = swCounts[b];
          }
        }
      }
      for (const place in map) {
        if (!Object.prototype.hasOwnProperty.call(map, place)) continue;
        const bMap = map[place];
        const matchesPlace = !state.placeValue || place === state.placeValue;
        const skipStatewideCityBuckets = state.placeType === "city" && state.placeValue === "Statewide" && swCounts;
        if (state.bucket) {
          const n = bMap[state.bucket] || 0;
          if (n > 0) places[place] = n;
          if (matchesPlace && !skipStatewideCityBuckets) {
            for (const b in bMap) {
              if (Object.prototype.hasOwnProperty.call(bMap, b)) {
                buckets[b] = (buckets[b] || 0) + bMap[b];
              }
            }
          }
        } else {
          let placeTotal = 0;
          for (const b in bMap) {
            if (!Object.prototype.hasOwnProperty.call(bMap, b)) continue;
            const n = bMap[b];
            placeTotal += n;
            if (matchesPlace && !skipStatewideCityBuckets) {
              buckets[b] = (buckets[b] || 0) + n;
            }
          }
          if (placeTotal > 0) places[place] = placeTotal;
        }
      }
    }

    return { buckets, places };
  }

  function renderQuickPlaces(state) {
    if (!quickPlaceChipsEl || !boot) return;
    const list = state.placeType === "county" ? POPULAR_COUNTIES : POPULAR_CITIES;
    const avail = state.placeType === "county" ? countySet : citySet;
    const chips = [];

    for (let i = 0; i < list.length; i++) {
      const name = list[i];
      if (!avail.has(name)) continue;
      const active = !viewingSaved && state.placeValue === name ? " is-active" : "";
      chips.push(`<button type="button" class="chip${active}" data-quick-place="${escapeHtml(name)}">${escapeHtml(name)}</button>`);
    }
    const swActive = !viewingSaved && state.placeValue === "Statewide" ? " is-active" : "";
    chips.push(`<button type="button" class="chip chip-statewide${swActive}" data-quick-place="Statewide">${escapeHtml(t("statewideChip"))}</button>`);
    quickPlaceChipsEl.innerHTML = chips.join("");
  }

  function populateFacets(state, force) {
    if (!boot || !placeValueEl || !bucketEl) return;
    const facetKey = `${state.placeType}|${state.placeValue}|${state.bucket}|${currentLang}|${viewingSaved ? 1 : 0}`;
    if (!force && facetKey === lastFacetKey) return;
    lastFacetKey = facetKey;

    const facets = boot.facets;
    const counts = computeFacetCounts(state);

    syncSegmented(state.placeType);
    const placeValueLabel = $("placeValueLabel");
    if (placeValueLabel) {
      placeValueLabel.textContent = state.placeType === "county" ? t("optCounty") : t("optCity");
    }

    const fullList = state.placeType === "county" ? facets.counties : facets.cities;
    let totalForPlaceholder = 0;
    for (const k in counts.places) {
      if (Object.prototype.hasOwnProperty.call(counts.places, k)) totalForPlaceholder += counts.places[k];
    }
    const placeholder = state.placeType === "county"
      ? `${t("anyCounty")} (${totalForPlaceholder.toLocaleString()})`
      : `${t("anyCity")} (${totalForPlaceholder.toLocaleString()})`;

    const placeFrag = document.createDocumentFragment();
    const emptyOpt = document.createElement("option");
    emptyOpt.value = "";
    emptyOpt.textContent = placeholder;
    placeFrag.appendChild(emptyOpt);

    for (let i = 0; i < fullList.length; i++) {
      const v = fullList[i];
      const n = counts.places[v] || 0;
      if (n === 0 && v !== state.placeValue) continue;
      const o = document.createElement("option");
      o.value = v;
      const label = v === "Statewide" ? t("statewideChip") : v;
      o.textContent = `${label} (${n})`;
      if (v === state.placeValue) o.selected = true;
      placeFrag.appendChild(o);
    }
    placeValueEl.innerHTML = "";
    placeValueEl.appendChild(placeFrag);
    placeValueEl.value = state.placeValue;

    let totalAcross = 0;
    for (const k in counts.buckets) {
      if (Object.prototype.hasOwnProperty.call(counts.buckets, k)) totalAcross += counts.buckets[k];
    }
    const bucketFrag = document.createDocumentFragment();
    const anyOpt = document.createElement("option");
    anyOpt.value = "";
    anyOpt.textContent = `${t("anyNeed")} (${totalAcross.toLocaleString()})`;
    bucketFrag.appendChild(anyOpt);

    for (let i = 0; i < facets.buckets.length; i++) {
      const b = facets.buckets[i];
      const n = counts.buckets[b] || 0;
      if (n === 0 && b !== state.bucket) continue;
      const o = document.createElement("option");
      o.value = b;
      o.textContent = `${catLabel(b)} (${n})`;
      bucketFrag.appendChild(o);
    }
    bucketEl.innerHTML = "";
    bucketEl.appendChild(bucketFrag);
    bucketEl.value = state.bucket;

    renderQuickPlaces(state);
  }

  /* ---------- Hot-Path Search, Scoring, Schwartzian Sort & Clone Dedup ---------- */

  const SHORT_EXACT_WORDS = new Set([
    "gas", "cip", "wic", "ebt", "fns", "dss", "bed", "beds", "pad", "pads",
    "rent", "car", "bus", "va", "id", "tax", "food", "coat", "baby", "vita",
    "nemt", "snap", "tanf", "ssvf", "fqhc", "wap", "meal", "care", "free",
    "shoe", "luz", "agua", "salud",
  ]);

  const SEARCH_STOPWORDS = new Set([
    "help", "free", "near", "me", "in", "nc", "for", "of", "a", "an", "the",
    "my", "to", "with", "and", "or", "need", "get", "find",
    "de", "la", "el", "en", "para", "por", "gratis", "ayuda", "con", "un",
    "una", "los", "las", "del", "al", "necesito",
  ]);

  const SEARCH_PHRASES = [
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

  const SEARCH_SYNONYMS = {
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
    const parts = [];
    const seen = new Set();
    for (let i = 0; i < terms.length; i++) {
      const term = normText(terms[i]).trim();
      if (!term || seen.has(term)) continue;
      seen.add(term);
      const esc = escapeRegex(term);
      if (isRawToken) {
        if (SHORT_EXACT_WORDS.has(term)) parts.push(`\\b${esc}\\b`);
        else if (term.length <= 3) parts.push(`\\b${esc}`);
        else parts.push(esc);
      } else if (SHORT_EXACT_WORDS.has(term) || (term.indexOf(" ") === -1 && term.length <= 4)) {
        parts.push(`\\b${esc}\\b`);
      } else {
        parts.push(`\\b${esc}`);
      }
    }
    return parts.length ? new RegExp(parts.join("|")) : null;
  }

  function compileSearchQuery(rawQuery) {
    const rawNorm = normText(rawQuery).trim();
    if (!rawNorm) return null;

    let remaining = rawNorm
      .replace(/(?:\+?1[-.\s]?)?\(?(\d{3})\)?[-.\s]?(\d{3})[-.\s]?(\d{4})/g, " $1$2$3 ")
      .replace(/\b(\d{3})[-.\s](\d{4})\b/g, " $1$2 ");

    const groups = [];
    let phoneDigits = "";
    let zip = "";

    for (let i = 0; i < SEARCH_PHRASES.length; i++) {
      const phrase = SEARCH_PHRASES[i][0];
      const terms = SEARCH_PHRASES[i][1];
      const phraseRe = new RegExp(`(?:^|[\\s,/()]+)${escapeRegex(phrase)}(?=$|[\\s,/()]+)`);
      if (phraseRe.test(remaining)) {
        const re = buildGroupRegex([phrase].concat(terms), false);
        if (re) groups.push({ type: "phrase", phrase, re });
        remaining = remaining.replace(phraseRe, " ");
      }
    }

    const rawTokens = remaining.split(/[\s,/()]+/).filter(Boolean);
    const meaningful = rawTokens.filter((tok) => !SEARCH_STOPWORDS.has(tok));
    const finalTokens = meaningful.length > 0 || groups.length > 0 ? meaningful : rawTokens;

    for (let i = 0; i < finalTokens.length; i++) {
      const tok = finalTokens[i];
      if (/^\d{7,11}$/.test(tok)) {
        const digits = tok.length === 11 && tok[0] === "1" ? tok.slice(1) : tok;
        phoneDigits = digits;
        groups.push({ type: "phone", digits, re: new RegExp(escapeRegex(digits)) });
      } else if (/^\d{5}$/.test(tok)) {
        zip = tok;
        groups.push({ type: "zip", zip: tok, re: new RegExp(`\\b${tok}\\b`) });
      } else if (SEARCH_SYNONYMS[tok]) {
        const re = buildGroupRegex([tok].concat(SEARCH_SYNONYMS[tok]), false);
        if (re) groups.push({ type: "syn", raw: tok, re });
      } else {
        const re = buildGroupRegex([tok], true);
        if (re) groups.push({ type: "raw", raw: tok, re });
      }
    }

    const exactRe = rawNorm.length >= 2 && SHORT_EXACT_WORDS.has(rawNorm)
      ? new RegExp(`\\b${escapeRegex(rawNorm)}\\b`)
      : null;
    const singleRawOnly = groups.length === 1 && groups[0].type === "raw" && groups[0].raw === rawNorm;

    return { rawNorm, exactRe, singleRawOnly, groups, phoneDigits, zip };
  }

  function precomputeSearchIndex(rows) {
    if (!rows || !rows.length || indexedRows.has(rows)) return;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r._search !== undefined) continue;
      if (r._idx === undefined) r._idx = nextRowIdx++;
      const digits = r.phone ? String(r.phone).replace(/\D/g, "") : "";
      const digits10 = digits.length === 11 && digits[0] === "1" ? digits.slice(1) : digits;
      r._phoneDigits = digits10 ? (digits !== digits10 ? `${digits} ${digits10}` : digits10) : "";
      r._zipStr = r.zip ? String(r.zip).padStart(5, "0").slice(0, 5) : "";
      r._nameNorm = normText(r.program ? `${r.agency || ""} ${r.program}` : (r.agency || ""));
      r._bucketNorm = normText(r.bucket || "");
      r._locNorm = normText(`${r.city || ""} ${r.county || ""} ${r._zipStr}`);
      r._search = `${r._nameNorm} ${r._bucketNorm} ${normText(r.address)} ${r._locNorm} ${normText(r.eligibility)} ${normText(r.schedule)} ${normText(r.apply)} ${normText(r.documents)} ${normText(r.notes)} ${normText(r.phone)} ${r._phoneDigits}`;
    }
    indexedRows.add(rows);
  }

  function matchesSearch(r, compiled) {
    if (!compiled || !compiled.groups.length) return true;
    const hay = r._search || "";
    for (let i = 0; i < compiled.groups.length; i++) {
      const g = compiled.groups[i];
      if (g.type === "phone") {
        if ((!r._phoneDigits || r._phoneDigits.indexOf(g.digits) === -1) && !g.re.test(hay)) {
          return false;
        }
      } else if (!g.re.test(hay)) {
        return false;
      }
    }
    return true;
  }

  function scoreSearch(r, compiled) {
    if (!compiled) return 0;
    let score = 0;
    if (compiled.phoneDigits && r._phoneDigits && r._phoneDigits.indexOf(compiled.phoneDigits) !== -1) {
      score += 100;
    }
    if (compiled.zip && r._zipStr === compiled.zip) {
      score += 90;
    }
    if (compiled.rawNorm.length >= 2) {
      const exactRe = compiled.exactRe;
      if (exactRe ? exactRe.test(r._nameNorm) : r._nameNorm.indexOf(compiled.rawNorm) !== -1) {
        score += 60;
      } else if (exactRe ? exactRe.test(r._locNorm) : r._locNorm.indexOf(compiled.rawNorm) !== -1) {
        score += 50;
      } else if (
        compiled.singleRawOnly ||
        (exactRe ? exactRe.test(r._search) : r._search.indexOf(compiled.rawNorm) !== -1)
      ) {
        score += 35;
      }
    }
    for (let i = 0; i < compiled.groups.length; i++) {
      const g = compiled.groups[i];
      if (g.re.test(r._nameNorm)) score += 20;
      if (g.re.test(r._bucketNorm)) score += 12;
      if (g.re.test(r._locNorm)) score += 10;
    }
    return score;
  }

  function schwartzianSort(rows, compiled) {
    if (!compiled || rows.length <= 1) return rows;
    const n = rows.length;
    const scored = new Array(n);
    for (let i = 0; i < n; i++) {
      const r = rows[i];
      scored[i] = { r, s: scoreSearch(r, compiled), idx: r._idx || 0 };
    }
    scored.sort((a, b) => (b.s - a.s) || (a.idx - b.idx));
    for (let i = 0; i < n; i++) rows[i] = scored[i].r;
    return rows;
  }

  function rowPhone10(r) {
    if (r._phone10 !== undefined) return r._phone10;
    const digits = r.phone ? String(r.phone).replace(/\D/g, "") : "";
    const p10 = digits.length === 11 && digits[0] === "1" ? digits.slice(1) : digits.slice(0, 10);
    r._phone10 = p10;
    return p10;
  }

  function rowAgencyKey(r) {
    if (r._agencyKey !== undefined) return r._agencyKey;
    const k = normText(r.agency || "").replace(/[^a-z0-9]+/g, " ").trim();
    r._agencyKey = k;
    return k;
  }

  function deduplicateRegionalClones(rows) {
    if (rows.length <= 1) return rows;
    const seen = new Set();
    const out = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const key = `${rowAgencyKey(r)}|${rowPhone10(r)}|${r.bucket || ""}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push(r);
      }
    }
    return out;
  }

  function matchesRefine(r) {
    if (refine.verified && !isVerified(r)) return false;
    if (refine.phone && !telHref(r.phone)) return false;
    if (refine.website && !ensureProtocol(r.website)) return false;
    if (refine.noSsn && requiresSSN(r)) return false;
    if (refine.onlySsn && !requiresSSN(r)) return false;
    return true;
  }

  function filterRows(state, primaryRows, compiled) {
    if (viewingSaved) {
      return primaryRows.filter((r) => savedIds.has(r.id) && matchesRefine(r));
    }
    if (!state.placeValue && !state.bucket && !state.search && !refine.noSsn && !refine.onlySsn) {
      return null;
    }
    if (compiled) precomputeSearchIndex(primaryRows);

    const isStatewideSel = state.placeValue === "Statewide";
    const placeKey = state.placeType === "county" ? "county" : "city";
    const matched = [];
    for (let i = 0; i < primaryRows.length; i++) {
      const r = primaryRows[i];
      if (state.placeValue) {
        if (isStatewideSel) {
          if (r.county !== "Statewide") continue;
        } else if ((r[placeKey] || "") !== state.placeValue) {
          continue;
        }
      }
      if (state.bucket && (r.bucket || "") !== state.bucket) continue;
      if (compiled && !matchesSearch(r, compiled)) continue;
      if (!matchesRefine(r)) continue;
      matched.push(r);
    }

    if (compiled && matched.length > 1) {
      schwartzianSort(matched, compiled);
    }

    const shouldDedupe = !state.placeValue || (state.placeType === "city" && !isStatewideSel);
    return shouldDedupe ? deduplicateRegionalClones(matched) : matched;
  }

  function filterStatewideSupplement(state, swRows, compiled, primaryIds) {
    if (viewingSaved || !state.placeValue || state.placeValue === "Statewide" || !swRows || !swRows.length) {
      return [];
    }
    if (compiled) precomputeSearchIndex(swRows);
    const matched = [];
    for (let i = 0; i < swRows.length; i++) {
      const r = swRows[i];
      if (r.county !== "Statewide") continue;
      if (primaryIds && primaryIds.has(r.id)) continue;
      if (state.bucket && (r.bucket || "") !== state.bucket) continue;
      if (compiled && !matchesSearch(r, compiled)) continue;
      if (!matchesRefine(r)) continue;
      matched.push(r);
    }
    if (compiled && matched.length > 1) {
      schwartzianSort(matched, compiled);
    }
    return matched;
  }

  /* ---------- Formatting & Card Rendering (Sprite Icons, 40/page) ---------- */

  function formatVerifiedDate(s) {
    if (!s) return "";
    const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return s;
    const months = currentLang === "es"
      ? ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]
      : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const mi = parseInt(m[2], 10) - 1;
    if (mi < 0 || mi > 11) return s;
    return currentLang === "es"
      ? `${parseInt(m[3], 10)} ${months[mi]} ${m[1]}`
      : `${months[mi]} ${parseInt(m[3], 10)}, ${m[1]}`;
  }

  function formatListingForShare(row) {
    const lines = [formatAgencyName(row.agency)];
    if (row.program) lines.push(row.program);
    const addr = [row.address, row.city && row.city !== "Statewide" ? row.city : null, row.zip].filter(Boolean).join(", ");
    if (addr) lines.push(`${t("shareAddr")} ${addr}`);
    if (row.phone) lines.push(`${t("sharePhone")} ${row.phone}`);
    if (row.schedule) lines.push(`${t("shareHours")} ${row.schedule}`);
    const web = ensureProtocol(row.website);
    if (web) lines.push(`${t("shareWeb")} ${web}`);
    return lines.join("\n");
  }

  function cardHTML(r) {
    const idEsc = escapeHtml(r.id);
    const displayName = formatAgencyName(r.agency);
    const agencyEsc = escapeHtml(displayName);
    const tel = telHref(r.phone);
    const map = mapsHref(r.address, r.city, r.zip);
    const web = ensureProtocol(r.website);
    const noContact = !tel && !web;
    const flag = flagFor(r.notes, noContact);
    const flagAttr = flag ? `data-flag="${flag}"` : "";
    const needsSsn = requiresSSN(r);
    const ssnAttr = needsSsn ? ' data-ssn="true"' : "";
    const isStatewide = r.county === "Statewide";
    const isFresh = isVerified(r) && !flag;
    const isSaved = savedIds.has(r.id);
    const meta = CATEGORY_META[r.bucket] || { tone: "blue" };

    const badges = [`<span class="badge" data-tone="${meta.tone}">${escapeHtml(catLabel(r.bucket || "Other"))}</span>`];
    if (needsSsn) {
      badges.push(`<span class="badge badge-ssn">${useIc("ok", 13)}<span>${escapeHtml(t("ssnBadge"))}</span></span>`);
    }
    if (isStatewide) {
      badges.push(`<span class="badge badge-statewide">${escapeHtml(t("statewideBadge"))}</span>`);
    }
    if (isFresh) {
      badges.push(`<span class="badge badge-verified">${useIc("ok", 12)}<span>${escapeHtml(t("verifiedBadge"))}</span></span>`);
    }
    if (r.program && r.program !== r.bucket) {
      badges.push(`<span class="badge badge-prog">${escapeHtml(r.program)}</span>`);
    }

    const locParts = [r.address, r.city && r.city !== "Statewide" ? r.city : null, r.zip ? String(r.zip) : null].filter(Boolean);
    const loc = isStatewide && !r.address
      ? (currentLang === "es" ? "Disponible en los 100 condados de Carolina del Norte" : "Serves all 100 North Carolina counties")
      : (locParts.length ? escapeHtml(locParts.join(", ")) : escapeHtml(t("addrMissing")));
    const countyTag = !isStatewide && r.county
      ? `<span class="county-tag">${escapeHtml(r.county)} ${currentLang === "es" ? "Co." : "County"}</span>`
      : "";

    const elig = cleanField(r.eligibility);
    const docs = cleanField(r.documents);
    const apply = cleanField(r.apply);

    const rowsHtml = [];
    if (r.schedule) {
      rowsHtml.push(`<div class="row"><span class="row-icon">${useIc("clock", 16)}</span><span class="row-text">${escapeHtml(r.schedule)}</span></div>`);
    }
    if (elig || needsSsn) {
      const ssnTag = needsSsn
        ? `<span class="ssn-check-tag">${useIc("ok", 13)}<span>${escapeHtml(t("ssnWhoTag"))}</span></span>`
        : "";
      const eligText = elig ? ` ${escapeHtml(elig)}` : "";
      rowsHtml.push(`<div class="row row-who${needsSsn ? " is-ssn" : ""}"><span class="row-icon">${useIc("check", 16)}</span><span class="row-text"><strong>${escapeHtml(t("whoLabel"))}</strong>${eligText}${ssnTag}</span></div>`);
    }
    if (docs) {
      rowsHtml.push(`<div class="row row-docs${needsSsn ? " is-ssn" : ""}"><span class="row-icon">${useIc("doc", 16)}</span><span class="row-text"><strong>${escapeHtml(t("bringLabel"))}</strong> ${escapeHtml(docs)}</span></div>`);
    }
    if (apply) {
      rowsHtml.push(`<div class="row"><span class="row-icon">${useIc("arrow", 16)}</span><span class="row-text"><strong>${escapeHtml(t("howLabel"))}</strong> ${escapeHtml(apply)}</span></div>`);
    }

    const ctas = [];
    if (tel) {
      ctas.push(`<a class="cta" href="${escapeHtml(tel)}" aria-label="${escapeHtml(t("callBtn"))} ${agencyEsc} ${escapeHtml(r.phone)}">${useIc("phone", 16)}<span>${escapeHtml(t("callBtn"))} ${escapeHtml(r.phone)}</span></a>`);
    }
    if (noContact) {
      ctas.unshift(`<a class="cta" href="tel:211">${useIc("phone", 16)}<span>${escapeHtml(t("call211Btn"))}</span></a>`);
    }
    if (map) {
      ctas.push(`<a class="cta alt" href="${escapeHtml(map)}" data-action="directions" target="_blank" rel="noopener">${useIc("pin", 15)}<span>${escapeHtml(t("directionsBtn"))}</span></a>`);
    }
    if (web) {
      ctas.push(`<a class="cta alt" href="${escapeHtml(web)}" target="_blank" rel="noopener">${useIc("globe", 16)}<span>${escapeHtml(t("websiteBtn"))}</span></a>`);
    }
    ctas.push(`<button type="button" class="cta alt share-btn" data-share-id="${idEsc}" aria-label="${escapeHtml(t("shareBtn"))} ${agencyEsc}">${useIc("share", 16)}<span>${escapeHtml(t("shareBtn"))}</span></button>`);

    let notesText = r.notes || "";
    if (noContact) {
      const warning = t("noContactWarn");
      notesText = notesText ? `${warning} ${notesText}` : warning;
    }
    const notesHtml = notesText
      ? `<div class="notes"${noContact ? ' data-strong="true"' : ""}><strong>${escapeHtml(t("noteLabel"))}</strong> ${escapeHtml(notesText)}</div>`
      : "";

    const verified = r.last_verified
      ? `<div class="verified">${escapeHtml(t("lastChecked"))} <time datetime="${escapeHtml(r.last_verified)}">${escapeHtml(formatVerifiedDate(r.last_verified))}</time></div>`
      : "";

    const dataAttrs = [
      `data-listing-id="${idEsc}"`,
      r.county ? `data-county="${escapeHtml(r.county)}"` : "",
      r.city ? `data-city="${escapeHtml(r.city)}"` : "",
      r.bucket ? `data-bucket="${escapeHtml(r.bucket)}"` : "",
    ].filter(Boolean).join(" ");

    return `
    <article class="card" ${flagAttr}${ssnAttr}${dataAttrs ? " " + dataAttrs : ""}>
      <header class="card-head">
        <div class="card-top-row">
          <div class="card-badges">${badges.join("")}</div>
          <button type="button" class="save-btn${isSaved ? " is-saved" : ""}" data-save-id="${idEsc}" aria-pressed="${isSaved ? "true" : "false"}" aria-label="${escapeHtml(isSaved ? t("unsaveAria") : t("saveAria"))}">${useIc("bookmark", 17, 'fill="none"')}</button>
        </div>
        <h3 class="card-name">${agencyEsc}</h3>
        <div class="card-loc">${useIc("pin", 15)}<span class="card-loc-text"><span>${loc}</span>${countyTag ? ` ${countyTag}` : ""}</span></div>
      </header>
      ${rowsHtml.length ? `<div class="card-rows">${rowsHtml.join("")}</div>` : ""}
      <div class="cta-row">${ctas.join("")}</div>
      ${notesHtml}
      <div class="card-foot">
        <button class="expand-toggle" type="button" aria-expanded="false" data-row-id="${idEsc}"><span>${escapeHtml(t("detailsOpen"))}</span>${useIc("chevron", 15)}</button>
        ${verified}
        <button type="button" class="report-outdated-btn seo-flag-btn" data-listing-id="${idEsc}" data-agency="${agencyEsc}" aria-expanded="false">${escapeHtml(t("reportOutdated"))}</button>
      </div>
      <div class="detail">
        <p data-detail-for="${idEsc}"><em>${escapeHtml(t("loadingShort"))}</em></p>
      </div>
    </article>`;
  }

  function renderActivePills(state) {
    if (!activePillsEl) return;
    const pills = [];
    if (viewingSaved) {
      pills.push(`<button type="button" class="active-pill" data-clear-key="saved">${escapeHtml(t("savedHeading"))} <span class="x" aria-hidden="true">×</span></button>`);
    } else {
      if (state.placeValue) {
        const lbl = state.placeValue === "Statewide" ? t("statewideChip") : state.placeValue;
        pills.push(`<button type="button" class="active-pill" data-clear-key="place">${escapeHtml(lbl)} <span class="x" aria-hidden="true">×</span></button>`);
      }
      if (state.bucket) {
        pills.push(`<button type="button" class="active-pill" data-clear-key="bucket">${escapeHtml(catLabel(state.bucket))} <span class="x" aria-hidden="true">×</span></button>`);
      }
      if (state.search) {
        pills.push(`<button type="button" class="active-pill" data-clear-key="search">"${escapeHtml(state.search)}" <span class="x" aria-hidden="true">×</span></button>`);
      }
    }
    activePillsEl.innerHTML = pills.join("");
  }

  function updatePrintHeader(state, count) {
    if (!printHeaderEl) return;
    const parts = [];
    if (viewingSaved) {
      parts.push(t("savedHeading"));
    } else {
      if (state.placeValue) parts.push(state.placeValue === "Statewide" ? t("statewideBadge") : state.placeValue);
      if (state.bucket) parts.push(catLabel(state.bucket));
      if (state.search) parts.push(`"${state.search}"`);
    }
    const today = new Date().toLocaleDateString(currentLang === "es" ? "es-US" : "en-US", {
      year: "numeric", month: "short", day: "numeric",
    });
    printHeaderEl.innerHTML = `
      <h2>NC Resources — ${escapeHtml(parts.join(" · ") || t("printDirectoryName"))} (${count})</h2>
      <p>${escapeHtml(t("printMetaPrefix"))} ${escapeHtml(today)} · ${escapeHtml(t("printMetaSuffix"))}</p>`;
  }

  function loadMoreMarkup(remaining) {
    if (remaining <= 0) return "";
    const nextBatch = Math.min(RENDER_PAGE_SIZE, remaining);
    return `<div class="load-more-wrap"><button type="button" class="load-more-btn" data-load-more="true">${escapeHtml(t("showMore"))} (+${nextBatch.toLocaleString()} · ${remaining.toLocaleString()} ${escapeHtml(t("remainingLabel"))})</button></div>`;
  }

  function renderMoreResults(expandAll, focusNewCard) {
    if (!activeRenderedRows.length || renderedCount >= activeRenderedRows.length) return;
    const firstNewIdx = renderedCount;
    const existingWrap = resultsEl.querySelector(".load-more-wrap");
    if (existingWrap) existingWrap.remove();
    const nextEnd = expandAll
      ? activeRenderedRows.length
      : Math.min(renderedCount + RENDER_PAGE_SIZE, activeRenderedRows.length);
    const chunkHtml = activeRenderedRows.slice(renderedCount, nextEnd).map(cardHTML).join("");
    renderedCount = nextEnd;
    resultsEl.insertAdjacentHTML("beforeend", chunkHtml + loadMoreMarkup(activeRenderedRows.length - renderedCount));
    if (focusNewCard) {
      const cards = resultsEl.querySelectorAll(".card");
      const firstNew = cards[firstNewIdx];
      if (firstNew) {
        firstNew.setAttribute("tabindex", "-1");
        firstNew.focus();
      }
    }
  }

  function renderWithLoadedData(state, loaded) {
    updateSavedBadges();
    syncRefineButtons();

    if (loaded === null) {
      activeRenderedRows = [];
      renderedCount = 0;
      if (homeDiscoveryEl) homeDiscoveryEl.classList.remove("is-hidden");
      if (toolbarEl) toolbarEl.classList.add("is-hidden");
      if (statewideSectionEl) statewideSectionEl.classList.add("is-hidden");
      if (copyListBtn) copyListBtn.classList.add("is-hidden");
      if (resultsEl) resultsEl.innerHTML = "";
      if (statewideListEl) statewideListEl.innerHTML = "";
      if (statusEl) statusEl.innerHTML = "";
      return;
    }

    const compiled = state.search ? compileSearchQuery(state.search) : null;
    const rows = filterRows(state, loaded.primary, compiled);

    if (rows === null) {
      activeRenderedRows = [];
      renderedCount = 0;
      if (homeDiscoveryEl) homeDiscoveryEl.classList.remove("is-hidden");
      if (toolbarEl) toolbarEl.classList.add("is-hidden");
      if (statewideSectionEl) statewideSectionEl.classList.add("is-hidden");
      if (copyListBtn) copyListBtn.classList.add("is-hidden");
      if (resultsEl) resultsEl.innerHTML = "";
      if (statewideListEl) statewideListEl.innerHTML = "";
      if (statusEl) statusEl.innerHTML = "";
      return;
    }

    if (homeDiscoveryEl) homeDiscoveryEl.classList.add("is-hidden");
    if (toolbarEl) toolbarEl.classList.remove("is-hidden");
    if (copyListBtn) copyListBtn.classList.toggle("is-hidden", !viewingSaved || rows.length === 0);
    renderActivePills(state);

    let primaryIds = null;
    if (loaded.statewide && loaded.statewide.length && rows.length) {
      primaryIds = new Set();
      for (let i = 0; i < rows.length; i++) primaryIds.add(rows[i].id);
    }
    const statewideExtra = filterStatewideSupplement(state, loaded.statewide, compiled, primaryIds);

    if (viewingSaved) {
      const word = rows.length === 1 ? t("agencySingular") : t("agencyPlural");
      statusEl.innerHTML = `<span class="count">${rows.length.toLocaleString()}</span> ${word} · <strong>${escapeHtml(t("savedHeading"))}</strong>`;
    } else {
      const parts = [];
      if (state.placeValue) {
        const placeDisplay = state.placeValue === "Statewide" ? t("statewideChip") : state.placeValue;
        parts.push(`${t("inPlace")} <strong>${escapeHtml(placeDisplay)}</strong>`);
      } else if (state.bucket || state.search || refine.noSsn || refine.onlySsn) {
        parts.push(state.placeType === "county" ? t("inAnyCounty") : t("acrossNC"));
      }
      if (state.bucket) parts.push(escapeHtml(catLabel(state.bucket)));
      if (state.search) parts.push(`${t("matching")} <strong>"${escapeHtml(state.search)}"</strong>`);
      if (refine.noSsn) parts.push(`<strong>${escapeHtml(t("refineNoSsn"))}</strong>`);
      if (refine.onlySsn) parts.push(`<strong>${escapeHtml(t("refineOnlySsn"))}</strong>`);
      const word = rows.length === 1 ? t("agencySingular") : t("agencyPlural");
      statusEl.innerHTML = `<span class="count">${rows.length.toLocaleString()}</span> ${word} ${parts.join(" · ")}`;
    }

    updatePrintHeader(state, rows.length + statewideExtra.length);

    if (rows.length === 0) {
      activeRenderedRows = [];
      renderedCount = 0;
      if (viewingSaved) {
        if (savedIds.size === 0) {
          resultsEl.innerHTML = `<div class="empty"><p><strong>${escapeHtml(t("savedHeading"))}</strong></p><p>${escapeHtml(t("savedEmpty"))}</p></div>`;
        } else {
          resultsEl.innerHTML = `<div class="empty">
            <p><strong>${escapeHtml(t("savedHeading"))} (${savedIds.size})</strong></p>
            <p>${escapeHtml(t("savedFilteredEmpty"))}</p>
            <p><button type="button" class="tool-btn tool-btn-primary" data-clear-refine="true">${escapeHtml(t("resetRefineBtn"))}</button></p>
          </div>`;
        }
      } else {
        resultsEl.innerHTML = `<div class="empty">
          <p><strong>${escapeHtml(t("noMatchesTitle"))}</strong></p>
          <p>${escapeHtml(t("noMatchesBody"))}</p>
          <p>${escapeHtml(t("noMatches211"))} <a href="tel:211"><strong>2-1-1</strong></a>.</p>
        </div>`;
      }
    } else {
      activeRenderedRows = rows;
      renderedCount = Math.min(RENDER_PAGE_SIZE, rows.length);
      resultsEl.innerHTML = rows.slice(0, renderedCount).map(cardHTML).join("") + loadMoreMarkup(rows.length - renderedCount);
    }

    if (statewideExtra.length > 0 && (state.bucket || state.search || rows.length < 15)) {
      statewideSectionEl.classList.remove("is-hidden");
      if (statewideHeadingEl) {
        statewideHeadingEl.textContent = `${t("alsoStatewide")} (${statewideExtra.length})`;
      }
      statewideListEl.innerHTML = statewideExtra.map(cardHTML).join("");
    } else {
      statewideSectionEl.classList.add("is-hidden");
      statewideListEl.innerHTML = "";
    }
  }

  function showFatalError(message, keepHomeVisible) {
    if (!keepHomeVisible && homeDiscoveryEl) {
      // Keep static discovery links accessible even on error!
      homeDiscoveryEl.classList.remove("is-hidden");
    }
    if (toolbarEl) toolbarEl.classList.add("is-hidden");
    if (statewideSectionEl) statewideSectionEl.classList.add("is-hidden");
    if (resultsEl) {
      resultsEl.innerHTML = `<div class="empty" role="alert">
        <p><strong>${escapeHtml(t("fatalTitle"))}</strong></p>
        <p>${escapeHtml(t("fatalBody"))}</p>
        <p>${escapeHtml(t("fatal211"))} <a href="tel:211"><strong>2-1-1</strong></a>.</p>
        <p><button type="button" class="tool-btn tool-btn-primary" data-retry-load="true">${escapeHtml(t("retryBtn"))}</button></p>
        ${message ? `<p class="meta-error">${escapeHtml(t("fatalDetail"))} ${escapeHtml(message)}</p>` : ""}
      </div>`;
    }
  }

  function loadDetailForCard(rowId, detail, toggle, para) {
    para.innerHTML = `<em>${escapeHtml(t("loadingShort"))}</em>`;
    loadDetailText(rowId)
      .then((text) => {
        if (text) {
          para.textContent = text;
          para.dataset.loaded = "true";
        } else {
          detail.classList.add("is-hidden");
          toggle.classList.add("is-hidden");
          para.dataset.loaded = "true";
        }
      })
      .catch(() => {
        para.innerHTML = `${escapeHtml(t("detailError"))} <button type="button" class="tool-btn" data-retry-detail="${escapeHtml(rowId)}">${escapeHtml(t("retryBtn"))}</button>`;
      });
  }

  function cardPosition(cardEl) {
    if (!cardEl) return undefined;
    const parent = cardEl.closest("#results, #statewideList") || cardEl.parentElement;
    if (!parent) return undefined;
    const cards = parent.querySelectorAll(".card");
    for (let i = 0; i < cards.length; i++) {
      if (cards[i] === cardEl) return i + 1;
    }
    return undefined;
  }

  function handleCardActions(container) {
    if (!container) return;
    container.addEventListener("click", (e) => {
      const retryLoadBtn = e.target.closest("[data-retry-load]");
      if (retryLoadBtn) {
        retryLoadBtn.disabled = true;
        loadBoot()
          .then(() => {
            populateFacets(readState(), true);
            applyState(readState(), false);
          })
          .catch((err) => showFatalError(err && err.message ? err.message : "", true));
        return;
      }

      const clearRefineBtn = e.target.closest("[data-clear-refine]");
      if (clearRefineBtn) {
        refine = { verified: false, phone: false, website: false, noSsn: false, onlySsn: false };
        applyState(readState(), false);
        return;
      }

      const loadMoreBtn = e.target.closest("[data-load-more]");
      if (loadMoreBtn) {
        renderMoreResults(false, true);
        return;
      }

      const retryDetailBtn = e.target.closest("[data-retry-detail]");
      if (retryDetailBtn) {
        const card = retryDetailBtn.closest(".card");
        const detail = card && card.querySelector(".detail");
        const toggle = card && card.querySelector(".expand-toggle");
        const para = detail && detail.querySelector("p[data-detail-for]");
        const rowId = retryDetailBtn.dataset.retryDetail;
        if (detail && toggle && para && rowId) {
          loadDetailForCard(rowId, detail, toggle, para);
        }
        return;
      }

      const saveBtn = e.target.closest(".save-btn");
      if (saveBtn) {
        const id = Number(saveBtn.dataset.saveId);
        if (!id) return;
        const willSave = !savedIds.has(id);
        const cardEl = saveBtn.closest(".card");
        if (willSave) {
          savedIds.add(id);
          showToast(t("savedToast"));
        } else {
          savedIds.delete(id);
          showToast(t("removedToast"));
        }
        track("resource_save", {
          action: willSave ? "save" : "remove",
          county: cardEl && cardEl.dataset.county,
          city: cardEl && cardEl.dataset.city,
          help_category: cardEl && cardEl.dataset.bucket,
          card_position: cardPosition(cardEl),
        });
        persistSavedIds();
        if (viewingSaved) {
          applyState(readState(), false);
        } else {
          document.querySelectorAll(`.save-btn[data-save-id="${id}"]`).forEach((b) => {
            b.classList.toggle("is-saved", willSave);
            b.setAttribute("aria-pressed", willSave ? "true" : "false");
            b.setAttribute("aria-label", willSave ? t("unsaveAria") : t("saveAria"));
          });
        }
        return;
      }

      const toggle = e.target.closest(".expand-toggle");
      if (toggle) {
        const card = toggle.closest(".card");
        const detail = card && card.querySelector(".detail");
        if (!detail) return;
        const open = detail.classList.toggle("open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        const span = toggle.querySelector("span");
        if (span) span.textContent = open ? t("detailsHide") : t("detailsOpen");
        if (!open) return;

        track("resource_details_open", {
          county: card && card.dataset.county,
          city: card && card.dataset.city,
          help_category: card && card.dataset.bucket,
          card_position: cardPosition(card),
        });

        const rowId = toggle.dataset.rowId;
        const para = detail.querySelector("p[data-detail-for]");
        if (!para || !rowId || para.dataset.loaded === "true") return;
        loadDetailForCard(rowId, detail, toggle, para);
        return;
      }

      const reportIssueBtn = e.target.closest(".report-issue-btn");
      if (reportIssueBtn) {
        const picker = reportIssueBtn.closest(".report-picker");
        const card = reportIssueBtn.closest(".card");
        const trigger = card && card.querySelector(".report-outdated-btn");
        const issueType = reportIssueBtn.dataset.issueType || "other";
        const listingId = (card && card.dataset.listingId) || (trigger && trigger.dataset.listingId) || "";
        const agencyName = (trigger && trigger.dataset.agency) || "";
        track("resource_issue_flag", {
          issue_type: issueType,
          listing_id: listingId || undefined,
          agency_name: agencyName.slice(0, 100) || undefined,
          county: (card && card.dataset.county) || undefined,
          city: (card && card.dataset.city) || undefined,
          help_category: (card && card.dataset.bucket) || undefined,
        });
        if (trigger) {
          trigger.disabled = true;
          trigger.textContent = t("reportFlagged");
          trigger.setAttribute("aria-expanded", "false");
        }
        if (picker) {
          picker.innerHTML = `<span class="report-thanks" tabindex="-1" role="status">${escapeHtml(t("reportThanks"))} <a href="/about#suggest">${escapeHtml(t("reportMoreHelp"))}</a></span>`;
          const thanksEl = picker.querySelector(".report-thanks");
          if (thanksEl) thanksEl.focus();
        }
        showToast(t("reportToast"));
        return;
      }

      const reportBtn = e.target.closest(".report-outdated-btn");
      if (reportBtn && !reportBtn.disabled) {
        const card = reportBtn.closest(".card");
        if (!card) return;
        const existing = card.querySelector(".report-picker");
        if (existing) {
          existing.remove();
          reportBtn.setAttribute("aria-expanded", "false");
          return;
        }
        const picker = document.createElement("div");
        picker.className = "report-picker";
        picker.setAttribute("role", "group");
        picker.setAttribute("aria-label", t("reportOutdated"));
        picker.innerHTML = [
          `<button type="button" class="report-issue-btn" data-issue-type="phone_wrong">${escapeHtml(t("reportPhone"))}</button>`,
          `<button type="button" class="report-issue-btn" data-issue-type="hours_changed">${escapeHtml(t("reportHours"))}</button>`,
          `<button type="button" class="report-issue-btn" data-issue-type="closed_or_no_funds">${escapeHtml(t("reportClosed"))}</button>`,
          `<button type="button" class="report-issue-btn" data-issue-type="wrong_address">${escapeHtml(t("reportAddress"))}</button>`,
        ].join("");
        const foot = card.querySelector(".card-foot");
        if (foot && foot.parentNode) {
          foot.insertAdjacentElement("afterend", picker);
        } else {
          card.appendChild(picker);
        }
        reportBtn.setAttribute("aria-expanded", "true");
        const firstOpt = picker.querySelector(".report-issue-btn");
        if (firstOpt) firstOpt.focus();
        return;
      }

      const shareBtn = e.target.closest(".share-btn");
      if (shareBtn) {
        const id = Number(shareBtn.dataset.shareId);
        const row = rowsById.get(id);
        if (!row) return;
        const shareCard = shareBtn.closest(".card");
        track("resource_share", {
          county: row.county || "",
          city: row.city || "",
          help_category: row.bucket || "",
          card_position: cardPosition(shareCard),
        });
        const text = formatListingForShare(row) + "\n" + t("shareSuffix");
        shareOrCopy(formatAgencyName(row.agency), text, t("copiedToast"));
      }
    });
  }

  function updateDocumentMeta(state, push) {
    const titleParts = ["NC Resources"];
    if (viewingSaved) {
      titleParts.push(t("titleSaved"));
    } else {
      if (state.placeValue) {
        titleParts.push(state.placeValue === "Statewide" ? t("statewideChip") : state.placeValue);
      }
      if (state.bucket) titleParts.push(catLabel(state.bucket));
      if (state.search) titleParts.push(`"${state.search}"`);
    }
    document.title = `${titleParts.join(" · ")} — ${t("titleSuffix")}`;

    if (state.placeType === "county" && state.placeValue) {
      document.documentElement.dataset.county = state.placeValue;
      delete document.documentElement.dataset.city;
    } else if (state.placeType === "city" && state.placeValue) {
      document.documentElement.dataset.city = state.placeValue;
      delete document.documentElement.dataset.county;
    } else {
      delete document.documentElement.dataset.county;
      delete document.documentElement.dataset.city;
    }
    if (state.bucket) {
      document.documentElement.dataset.category = state.bucket;
    } else {
      delete document.documentElement.dataset.category;
    }

    const newUrl = urlFromState(state);
    lastUrlLangParam = currentLang === "es" ? "es" : "";
    const historyState = {
      placeType: state.placeType,
      placeValue: state.placeValue,
      bucket: state.bucket,
      search: state.search,
      lang: currentLang,
      saved: viewingSaved,
      refine: {
        verified: refine.verified,
        phone: refine.phone,
        website: refine.website,
        noSsn: refine.noSsn,
        onlySsn: refine.onlySsn,
      },
    };
    if (push) {
      history.pushState(historyState, "", newUrl);
    } else {
      history.replaceState(historyState, "", newUrl);
    }
  }

  function trackAfterRender(state, push) {
    if (push && (state.placeValue || state.bucket)) {
      const sig = `${state.placeType}|${state.placeValue}|${state.bucket}`;
      if (sig !== lastFilterSig) {
        lastFilterSig = sig;
        track("directory_filter", {
          place_type: state.placeType,
          county: state.placeType === "county" ? state.placeValue : (state.placeValue === "Statewide" ? "Statewide" : ""),
          city: state.placeType === "city" ? state.placeValue : "",
          help_category: state.bucket,
          result_count: activeRenderedRows.length,
        });
      }
    }

    if (state.search && state.search.length >= 2) {
      clearTimeout(searchTrackTimer);
      searchTrackTimer = setTimeout(() => {
        const cur = readState();
        if (cur.search && cur.search.length >= 2) {
          const count = activeRenderedRows.length;
          track("directory_search", {
            search_term: cur.search,
            county: cur.placeType === "county" ? cur.placeValue : "",
            city: cur.placeType === "city" ? cur.placeValue : "",
            help_category: cur.bucket,
            result_count: count,
            is_zero_results: count === 0 ? 1 : 0,
          });
          if (count === 0) {
            track("directory_search_empty", {
              search_term: cur.search,
              county: cur.placeType === "county" ? cur.placeValue : "",
              city: cur.placeType === "city" ? cur.placeValue : "",
              help_category: cur.bucket,
            });
          }
        }
      }, 900);
    }
  }

  function applyState(state, push, forceFacets) {
    const token = ++activeRenderToken;
    updateDocumentMeta(state, push);

    if (!boot) {
      loadBoot()
        .then(() => {
          if (token !== activeRenderToken) return;
          applyState(state, false, true);
        })
        .catch((err) => {
          if (token !== activeRenderToken) return;
          showFatalError(err && err.message ? err.message : "", true);
        });
      return;
    }

    populateFacets(state, Boolean(forceFacets));

    const plan = planShardsForState(state);
    const cached = getCachedRowsForPlan(plan);
    if (cached !== undefined) {
      renderWithLoadedData(state, cached);
      trackAfterRender(state, push);
      return;
    }

    // Async shard load — lightweight inline status without hiding controls
    if (homeDiscoveryEl) homeDiscoveryEl.classList.add("is-hidden");
    if (toolbarEl) toolbarEl.classList.remove("is-hidden");
    if (statusEl) statusEl.textContent = t("loadingAgencies");
    renderActivePills(state);
    syncRefineButtons();
    if (resultsEl) {
      resultsEl.innerHTML = `<div class="empty"><p><em>${escapeHtml(t("loadingAgencies"))}</em></p></div>`;
    }

    loadRowsForPlan(plan)
      .then((loaded) => {
        if (token !== activeRenderToken) return;
        renderWithLoadedData(state, loaded);
        trackAfterRender(state, push);
      })
      .catch((err) => {
        if (token !== activeRenderToken) return;
        showFatalError(err && err.message ? err.message : "", true);
      });
  }

  function clearAll() {
    viewingSaved = false;
    refine = { verified: false, phone: false, website: false, noSsn: false, onlySsn: false };
    if (placeValueEl) placeValueEl.value = "";
    if (bucketEl) bucketEl.value = "";
    if (searchEl) searchEl.value = "";
    applyState(readState(), true);
  }

  function openSavedView() {
    viewingSaved = true;
    applyState(readState(), true);
    if (toolbarEl) toolbarEl.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function bindControls() {
    if (controlsBound) return;
    controlsBound = true;

    document.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextType = btn.dataset.placeType;
        if (!nextType || placeTypeEl.value === nextType) return;
        viewingSaved = false;
        placeTypeEl.value = nextType;
        const s = readState();
        s.placeValue = "";
        applyState(s, true);
      });
    });

    if (placeValueEl) {
      placeValueEl.addEventListener("change", () => {
        viewingSaved = false;
        applyState(readState(), true);
      });
    }
    if (bucketEl) {
      bucketEl.addEventListener("change", () => {
        viewingSaved = false;
        applyState(readState(), true);
      });
    }

    if (searchEl) {
      let searchTimer = null;
      searchEl.addEventListener("input", () => {
        viewingSaved = false;
        clearTimeout(searchTimer);
        if (searchEl.value.trim() === "") {
          applyState(readState(), false);
        } else {
          searchTimer = setTimeout(() => applyState(readState(), false), 150);
        }
      });
      searchEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          clearTimeout(searchTimer);
          viewingSaved = false;
          applyState(readState(), false);
        }
      });
    }

    if (clearBtn) clearBtn.addEventListener("click", clearAll);
    if (allCategoriesBtn) allCategoriesBtn.addEventListener("click", clearAll);

    if (printBtn) {
      printBtn.addEventListener("click", () => {
        renderMoreResults(true, false);
        const s = readState();
        track("print_list", {
          county: s.placeType === "county" ? s.placeValue : "",
          city: s.placeType === "city" ? s.placeValue : "",
          help_category: s.bucket,
          result_count: activeRenderedRows.length,
          viewing_saved: viewingSaved ? "yes" : "no",
        });
        window.print();
      });
    }
    window.addEventListener("beforeprint", () => renderMoreResults(true, false));

    if (copyListBtn) {
      copyListBtn.addEventListener("click", () => {
        const savedRows = activeRenderedRows.length
          ? activeRenderedRows
          : [...savedIds].map((id) => rowsById.get(id)).filter(Boolean);
        if (!savedRows.length) return;
        const text = t("shareListHeader") + "\n\n" +
          savedRows.map(formatListingForShare).join("\n\n---\n\n");
        shareOrCopy(t("shareListTitle"), text, t("copiedListToast"));
      });
    }

    if (navSavedBtn) navSavedBtn.addEventListener("click", openSavedView);
    if (floatingSavedBtn) floatingSavedBtn.addEventListener("click", openSavedView);

    if (activePillsEl) {
      activePillsEl.addEventListener("click", (e) => {
        const pill = e.target.closest("[data-clear-key]");
        if (!pill) return;
        const pillsBefore = Array.from(activePillsEl.querySelectorAll(".active-pill"));
        const removedIdx = pillsBefore.indexOf(pill);
        const k = pill.dataset.clearKey;
        if (k === "saved") viewingSaved = false;
        if (k === "place" && placeValueEl) placeValueEl.value = "";
        if (k === "bucket" && bucketEl) bucketEl.value = "";
        if (k === "search" && searchEl) searchEl.value = "";
        applyState(readState(), true);
        const remaining = activePillsEl.querySelectorAll(".active-pill");
        if (remaining.length > 0) {
          remaining[Math.min(Math.max(removedIdx, 0), remaining.length - 1)].focus();
        } else if (searchEl) {
          searchEl.focus();
        }
      });
    }

    const bindRefine = (btn, key, exclusiveKey) => {
      if (!btn) return;
      btn.addEventListener("click", () => {
        refine[key] = !refine[key];
        if (refine[key] && exclusiveKey) refine[exclusiveKey] = false;
        const push = (key === "noSsn" || key === "onlySsn") && !activeRenderedRows.length;
        applyState(readState(), push);
      });
    };
    bindRefine(toggleVerifiedBtn, "verified");
    bindRefine(togglePhoneBtn, "phone");
    bindRefine(toggleWebsiteBtn, "website");
    bindRefine(toggleNoSsnBtn, "noSsn", "onlySsn");
    bindRefine(toggleOnlySsnBtn, "onlySsn", "noSsn");

    if (quickPlaceChipsEl) {
      quickPlaceChipsEl.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-quick-place]");
        if (!chip) return;
        viewingSaved = false;
        const target = chip.dataset.quickPlace;
        const s = readState();
        s.placeValue = s.placeValue === target ? "" : target;
        applyState(s, true);
      });
    }

    if (scenariosGridEl) {
      scenariosGridEl.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        const card = e.target.closest("[data-scenario-bucket]");
        if (!card) return;
        e.preventDefault();
        viewingSaved = false;
        const s = readState();
        s.bucket = card.dataset.scenarioBucket || "";
        applyState(s, true);
        if (toolbarEl) toolbarEl.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    if (viewStatewideBtn) {
      viewStatewideBtn.addEventListener("click", () => {
        viewingSaved = false;
        if (placeTypeEl) placeTypeEl.value = "county";
        const s = readState();
        s.placeType = "county";
        s.placeValue = "Statewide";
        s.bucket = "";
        applyState(s, true);
        if (toolbarEl) toolbarEl.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lang = btn.dataset.lang;
        if (!lang || lang === currentLang) return;
        currentLang = lang;
        applyTranslations();
        track("language_switch", { ui_language: lang });
        if (boot && dataDateEl && boot.generated_at) {
          dataDateEl.textContent = formatVerifiedDate(boot.generated_at);
        }
        applyState(readState(), false, true);
      });
    });

    if (backToTopBtn) {
      window.addEventListener("scroll", () => {
        backToTopBtn.classList.toggle("is-hidden", window.scrollY < 500);
      }, { passive: true });
      backToTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const active = document.activeElement;
      let targetPicker =
        active && active.closest ? active.closest(".report-picker") : null;
      if (targetPicker && !targetPicker.querySelector(".report-issue-btn")) {
        targetPicker = null;
      }
      if (!targetPicker) {
        const pickers = document.querySelectorAll(".card .report-picker");
        for (let i = 0; i < pickers.length; i++) {
          if (pickers[i].querySelector(".report-issue-btn")) {
            targetPicker = pickers[i];
            break;
          }
        }
      }
      if (!targetPicker) return;
      const card = targetPicker.closest(".card");
      const trigger = card && card.querySelector(".report-outdated-btn");
      targetPicker.remove();
      if (trigger) {
        trigger.setAttribute("aria-expanded", "false");
        trigger.focus();
      }
    });

    handleCardActions(resultsEl);
    handleCardActions(statewideListEl);

    window.addEventListener("storage", (e) => {
      if (e.key !== SAVED_STORAGE_KEY) return;
      savedIds = loadSavedIds();
      updateSavedBadges();
      if (viewingSaved) {
        applyState(readState(), false);
      } else {
        document.querySelectorAll(".save-btn[data-save-id]").forEach((b) => {
          const id = Number(b.dataset.saveId);
          const isSaved = savedIds.has(id);
          b.classList.toggle("is-saved", isSaved);
          b.setAttribute("aria-pressed", isSaved ? "true" : "false");
          b.setAttribute("aria-label", isSaved ? t("unsaveAria") : t("saveAria"));
        });
      }
    });

    window.addEventListener("popstate", (e) => {
      const fromUrl = stateFromUrl();
      const s = e.state && typeof e.state === "object" ? e.state : fromUrl;
      viewingSaved = Boolean(fromUrl.saved);
      refine = s.refine
        ? {
            verified: Boolean(s.refine.verified),
            phone: Boolean(s.refine.phone),
            website: Boolean(s.refine.website),
            noSsn: Boolean(s.refine.noSsn),
            onlySsn: Boolean(s.refine.onlySsn),
          }
        : { ...fromUrl.refine };

      const urlLangParam = new URLSearchParams(window.location.search).get("lang") || "";
      if (urlLangParam !== lastUrlLangParam) {
        lastUrlLangParam = urlLangParam;
        const nextLang = urlLangParam === "es" ? "es" : "en";
        if (nextLang !== currentLang) {
          currentLang = nextLang;
          applyTranslations();
          if (boot && dataDateEl && boot.generated_at) {
            dataDateEl.textContent = formatVerifiedDate(boot.generated_at);
          }
        }
      }

      if (placeTypeEl) placeTypeEl.value = s.placeType || "city";
      if (placeValueEl) placeValueEl.value = s.placeValue || "";
      if (bucketEl) bucketEl.value = s.bucket || "";
      if (searchEl) searchEl.value = s.search || "";
      applyState({
        placeType: s.placeType || "city",
        placeValue: s.placeValue || "",
        bucket: s.bucket || "",
        search: s.search || "",
        lang: currentLang,
      }, false, true);
    });
  }

  async function init() {
    ensureCardSprite();

    const initial = stateFromUrl();
    currentLang = initial.lang === "es" ? "es" : "en";
    lastUrlLangParam = initial.hasLangParam ? initial.lang : "";
    viewingSaved = Boolean(initial.saved);
    refine = { ...initial.refine };

    if (currentLang !== "en") {
      applyTranslations();
    }
    updateSavedBadges();
    syncRefineButtons();
    if (placeTypeEl) placeTypeEl.value = initial.placeType;
    if (searchEl && initial.search) searchEl.value = initial.search;
    bindControls();

    try {
      await loadBoot();
    } catch (err) {
      console.error("Boot load failed:", err);
      showFatalError(err && err.message ? err.message : "Could not reach the directory file.", true);
      return;
    }

    populateFacets(initial, true);

    const hasActiveView = Boolean(
      viewingSaved ||
      initial.placeValue ||
      initial.bucket ||
      initial.search ||
      refine.noSsn ||
      refine.onlySsn
    );

    if (hasActiveView) {
      applyState(initial, false, false);
    } else {
      updateDocumentMeta(initial, false);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
