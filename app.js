/* NC Resources — Flagship client-side filter, EN/ES UI, scenario shortcuts, saved shortlist & render
 * Pure vanilla JS, zero external dependencies, strict CSP compliant.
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
  const categoryGridEl = $("categoryGrid");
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

  const SAVED_STORAGE_KEY = "ncresources_saved_v1";
  const RENDER_PAGE_SIZE = 100;
  const SSN_RE = /social security\s*(card|cards|number|numbers|num|#|information|info)|\bssn\b|\bssns\b|ss\s*card|ss#|social security or medicard/i;

  let dataset = null;
  let detailsCache = null;
  let detailsPromise = null;
  let currentLang = "en";
  let savedIds = loadSavedIds();
  let viewingSaved = false;
  let refine = { verified: false, phone: false, website: false, noSsn: false, onlySsn: false };
  let toastTimer = null;
  let activeRenderedRows = [];
  let renderedCount = 0;
  let searchTrackTimer = null;
  let lastFilterSig = "";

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
    "NW", "NE", "SW", "SE", "PO", "LLC", "INC", "ST", "MT", "HQ", "CC", "BATS",
    "CARE", "HOPE", "STEP", "ACTS", "SHIIP", "DHS", "HHS", "DHHS", "DPS",
    "MOM", "SHAC", "DEQ", "WAP", "NCHFA", "FCC", "GEM", "MTW", "CVAN",
    "FQHC", "CSBG", "NEMT", "NCDOT", "NCCAA", "NCCHCA", "NCCASA", "NCCEH",
    "SHP", "SVDP", "NAMI", "BHUC", "FBC", "CSLC", "MCO", "LME", "AAA",
    "VSO", "EBCI", "WDB", "SFMNP", "CENC", "NWNC", "SENC", "PHA", "USDA",
  ]);
  const MINOR_WORDS = new Set(["of", "the", "and", "in", "for", "at", "by", "to", "on", "a", "an", "or"]);

  const ICONS = {
    food: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
    housing: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
    shelter: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>',
    utilities: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
    health: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M12 7v6"/><path d="M9 10h6"/></svg>',
    crisis: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>',
    family: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    baby: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 12h.01"/><path d="M15 12h.01"/><path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/></svg>',
    clothing: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>',
    transit: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/></svg>',
    hygiene: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
    home: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3"/><path d="M2 11v5a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v2H6v-2a2 2 0 0 0-4 0Z"/><path d="M4 18v2"/><path d="M20 18v2"/></svg>',
    tax: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/></svg>',
    other: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>',
    phone: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    globe: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>',
    share: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>',
    doc: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    verifiedCheck: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    ssnCheck: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
  };

  const SCENARIOS = [
    {
      bucket: "Food & Meals", icon: "food", tone: "amber",
      titleEn: "Need groceries or a meal today",
      subEn: "Local food pantries, mobile markets & soup kitchens",
      titleEs: "Necesito comida o despensa hoy",
      subEs: "Despensas locales, mercados móviles y comedores",
    },
    {
      bucket: "Rent / Housing Assistance", icon: "housing", tone: "blue",
      titleEn: "Behind on rent or need housing help",
      subEn: "Rent assistance, housing authorities & home repair",
      titleEs: "Atraso en renta o ayuda de vivienda",
      subEs: "Ayuda con alquiler, autoridades de vivienda y reparación",
    },
    {
      bucket: "Utilities", icon: "utilities", tone: "amber",
      titleEn: "Power, heat, or phone shutoff",
      subEn: "Electric/gas bill help, LIEAP, Lifeline & weatherization",
      titleEs: "Aviso de corte de luz, gas o teléfono",
      subEs: "Ayuda con facturas, LIEAP, Lifeline y climatización",
    },
    {
      bucket: "Healthcare / Medicaid", icon: "health", tone: "pine",
      titleEn: "Uninsured medical, dental, or meds",
      subEn: "Free clinics, NC MedAssist pharmacy & low-cost dental",
      titleEs: "Médico, dentista o medicinas sin seguro",
      subEs: "Clínicas gratis, NC MedAssist y clínicas dentales",
    },
    {
      bucket: "Childcare & Family Support", icon: "family", tone: "plum",
      titleEn: "Kids, WIC, SNAP & childcare help",
      subEn: "County DSS, WIC formula, Smart Start & NC Pre-K",
      titleEs: "Niños, WIC, SNAP y cuidado infantil",
      subEs: "DSS del condado, WIC, Smart Start y NC Pre-K",
    },
    {
      bucket: "Mental Health & Crisis", icon: "crisis", tone: "crimson",
      titleEn: "Unsafe at home or in crisis",
      subEn: "24/7 confidential domestic violence shelters, 988 & peers",
      titleEs: "Peligro en casa o crisis emocional",
      subEs: "Refugios confidenciales 24/7, 988 y líneas de apoyo",
    },
  ];

  const CATEGORY_META = {
    "Food & Meals": {
      icon: "food", tone: "amber", es: "Comida y Despensas",
      descEn: "Food pantries, hot meals, mobile markets & groceries",
      descEs: "Despensas de alimentos, comidas calientes y mercados móviles",
    },
    "Rent / Housing Assistance": {
      icon: "housing", tone: "blue", es: "Alquiler y Vivienda",
      descEn: "Rent help, housing authorities, foreclosure & home repair",
      descEs: "Ayuda con alquiler, autoridades de vivienda y reparación",
    },
    "Shelter": {
      icon: "shelter", tone: "indigo", es: "Refugio de Emergencia",
      descEn: "Emergency family & adult shelters, transitional housing",
      descEs: "Refugios familiares y de emergencia, vivienda transicional",
    },
    "Utilities": {
      icon: "utilities", tone: "amber", es: "Luz, Gas y Agua",
      descEn: "Electric, gas, water bills, Lifeline & weatherization",
      descEs: "Facturas de electricidad, gas, agua, Lifeline y climatización",
    },
    "Healthcare / Medicaid": {
      icon: "health", tone: "pine", es: "Salud, Dental y Medicaid",
      descEn: "Free clinics, county health/WIC, dental & free pharmacy",
      descEs: "Clínicas gratuitas, salud del condado, dental y farmacia",
    },
    "Mental Health & Crisis": {
      icon: "crisis", tone: "crimson", es: "Salud Mental y Crisis",
      descEn: "988, 24/7 domestic violence shelters, peer & veteran lines",
      descEs: "988, refugios de violencia doméstica 24/7 y líneas de apoyo",
    },
    "Childcare & Family Support": {
      icon: "family", tone: "pine", es: "Cuidado Infantil y Familia",
      descEn: "County DSS, WIC, NC Pre-K, Smart Start, SUN Bucks & jobs",
      descEs: "DSS del condado, WIC, NC Pre-K, Smart Start y empleo",
    },
    "Diapers & Baby Supplies": {
      icon: "baby", tone: "plum", es: "Pañales y Artículos de Bebé",
      descEn: "Diaper banks, wipes, formula & infant essentials",
      descEs: "Bancos de pañales, toallitas, fórmula y artículos infantiles",
    },
    "Clothing": {
      icon: "clothing", tone: "blue", es: "Ropa y Calzado",
      descEn: "Free family & school clothing closets, work attire",
      descEs: "Ropa escolar y familiar gratuita, calzado y vestimenta",
    },
    "Transportation": {
      icon: "transit", tone: "blue", es: "Transporte",
      descEn: "Medical rides, county transit & community paratransit",
      descEs: "Transporte médico, tránsito público y viajes comunitarios",
    },
    "Personal Care & Hygiene": {
      icon: "hygiene", tone: "plum", es: "Higiene Personal",
      descEn: "Toiletries, period products, showers & laundry",
      descEs: "Artículos de aseo, productos menstruales y lavandería",
    },
    "Household Goods": {
      icon: "home", tone: "amber", es: "Artículos del Hogar",
      descEn: "Furniture, beds, kitchenware & home essentials",
      descEs: "Muebles, camas, utensilios y artículos básicos del hogar",
    },
    "Tax & Financial Help": {
      icon: "tax", tone: "pine", es: "Impuestos y Finanzas",
      descEn: "Free IRS VITA tax prep, MyFreeTaxes & disaster aid",
      descEs: "Declaración de impuestos gratis (VITA) y apoyo financiero",
    },
    "Other": {
      icon: "other", tone: "blue", es: "Otros Recursos",
      descEn: "Summer meals, disaster recovery & local community aid",
      descEs: "Comidas de verano, alivio de desastres y ayuda local",
    },
  };

  const I18N = {
    en: {
      skipLink: "Skip to search & filters",
      urgentLabel: "Need help right now?",
      urgent911: "Emergency",
      urgent211: "24/7 Referrals",
      urgent988: "Crisis Lifeline",
      brandTagline: "Free community help · All 100 NC counties",
      navSaved: "Saved",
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
      scenariosKicker: "Start here",
      scenariosHeading: "What can we help with today?",
      scenariosSub: "One-tap shortcuts for the most urgent needs facing North Carolina families.",
      browseKicker: "Full directory",
      browseHeading: "Browse all 14 help categories",
      browseSub: "Tap any category to explore local offices, pantries, clinics, and statewide programs.",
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
      resultsHeading: "Results",
      statewideBadge: "Statewide NC",
      alsoStatewide: "Also available in every NC county",
      alsoStatewideSub: "These statewide helplines and portals serve residents anywhere in North Carolina.",
      floatingSavedLabel: "Saved list",
      savedHeading: "Your saved shortlist",
      savedEmpty: "You haven't saved any listings yet. Tap the bookmark icon on any agency card to build a printable or shareable shortlist.",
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
      lastChecked: "Checked:",
      verifiedBadge: "Verified",
      copiedToast: "Copied listing details — ready to paste or text",
      copiedListToast: "Copied entire saved shortlist — ready to paste or text",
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
    },
    es: {
      skipLink: "Ir a búsqueda y filtros",
      urgentLabel: "¿Necesitas ayuda ahora?",
      urgent911: "Emergencia",
      urgent211: "Referencias 24/7",
      urgent988: "Línea de Crisis",
      brandTagline: "Ayuda comunitaria gratis · Los 100 condados de NC",
      navSaved: "Guardados",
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
      quickAreas: "Áreas populares:",
      statewideChip: "Todo NC (Estatal)",
      btnAllCategories: "Ver categorías",
      btnCopySaved: "Copiar lista guardada",
      btnPrint: "Imprimir lista",
      refineVerified: "Verificado hoy",
      refinePhone: "Con teléfono",
      refineWebsite: "Con sitio web",
      refineNoSsn: "Sin Seguro Social",
      refineOnlySsn: "Pide Seguro Social",
      scenariosKicker: "Comienza aquí",
      scenariosHeading: "¿En qué podemos ayudarte hoy?",
      scenariosSub: "Accesos rápidos para las necesidades más urgentes de las familias en Carolina del Norte.",
      browseKicker: "Directorio completo",
      browseHeading: "Explora las 14 categorías de ayuda",
      browseSub: "Toca cualquier categoría para ver oficinas locales, despensas, clínicas y programas estatales.",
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
      resultsHeading: "Resultados",
      statewideBadge: "Estatal NC",
      alsoStatewide: "También disponible en todo Carolina del Norte",
      alsoStatewideSub: "Estas líneas de ayuda y portales estatales atienden a residentes en los 100 condados.",
      floatingSavedLabel: "Lista guardada",
      savedHeading: "Tu lista guardada",
      savedEmpty: "Aún no has guardado ningún recurso. Toca el ícono de marcador en cualquier tarjeta para armar tu lista para imprimir o compartir.",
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
      lastChecked: "Verificado:",
      verifiedBadge: "Verificado",
      copiedToast: "Copiado — listo para pegar o enviar por mensaje",
      copiedListToast: "Lista guardada copiada — lista para enviar",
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
    },
  };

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

  function catDesc(bucket) {
    const m = CATEGORY_META[bucket];
    if (!m) return "";
    return currentLang === "es" ? m.descEs : m.descEn;
  }

  function loadDetails() {
    if (detailsCache) return Promise.resolve(detailsCache);
    if (detailsPromise) return detailsPromise;
    detailsPromise = fetch("/details.json", { cache: "default" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data) => {
        detailsCache = data;
        return data;
      })
      .catch((err) => {
        console.error("details.json fetch failed:", err);
        detailsCache = {};
        return detailsCache;
      });
    return detailsPromise;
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
        return lower.replace(/[a-z]/, (c) => c.toUpperCase());
      })
      .join("");
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2600);
  }

  function applyTranslations() {
    document.documentElement.lang = currentLang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (k) el.textContent = t(k);
    });
    if (searchEl) searchEl.placeholder = t("searchPlaceholder");

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      const active = btn.dataset.lang === currentLang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    renderScenarios();
  }

  function renderScenarios() {
    if (!scenariosGridEl) return;
    scenariosGridEl.innerHTML = SCENARIOS.map((sc) => `
      <button type="button" class="scenario-card" data-scenario-bucket="${escapeHtml(sc.bucket)}" data-tone="${sc.tone}">
        <span class="scenario-icon">${ICONS[sc.icon] || ICONS.other}</span>
        <span class="scenario-copy">
          <strong>${escapeHtml(currentLang === "es" ? sc.titleEs : sc.titleEn)}</strong>
          <span>${escapeHtml(currentLang === "es" ? sc.subEs : sc.subEn)}</span>
        </span>
        <span class="scenario-arrow">${ICONS.arrow}</span>
      </button>`).join("");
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
      placeType: placeTypeEl.value,
      placeValue: placeValueEl.value || "",
      bucket: bucketEl.value || "",
      search: (searchEl && searchEl.value || "").trim(),
      lang: currentLang,
    };
  }

  function urlFromState(s) {
    const params = new URLSearchParams();
    if (viewingSaved) {
      if (s.lang === "es") params.set("lang", "es");
      params.set("saved", "1");
      return `?${params.toString()}`;
    }
    if (s.placeType !== "city") params.set("place", s.placeType);
    if (s.placeValue) params.set(s.placeType, s.placeValue);
    if (s.bucket) params.set("need", s.bucket);
    if (s.search) params.set("q", s.search);
    if (s.lang === "es") params.set("lang", "es");
    if (refine.noSsn) params.set("nossn", "1");
    const qs = params.toString();
    return qs ? `?${qs}` : "/";
  }

  function stateFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const s = { placeType: "city", placeValue: "", bucket: "", search: "", lang: "en", saved: false };
    if (params.get("place") === "county") s.placeType = "county";
    s.placeValue = params.get(s.placeType) || "";
    s.bucket = params.get("need") || "";
    s.search = (params.get("q") || "").trim();
    if (params.get("lang") === "es") s.lang = "es";
    if (params.get("saved") === "1") s.saved = true;
    refine.noSsn = params.get("nossn") === "1";
    if (refine.noSsn) refine.onlySsn = false;
    return s;
  }

  function computeFacetCounts(state) {
    const placeKey = state.placeType === "county" ? "county" : "city";
    const buckets = Object.create(null);
    const places = Object.create(null);

    for (const r of dataset.rows) {
      const matchesPlace = !state.placeValue || (r[placeKey] || "") === state.placeValue;
      const matchesBucket = !state.bucket || (r.bucket || "") === state.bucket;
      if (matchesPlace) {
        const b = r.bucket || "Other";
        buckets[b] = (buckets[b] || 0) + 1;
      }
      if (matchesBucket) {
        const p = r[placeKey];
        if (p) places[p] = (places[p] || 0) + 1;
      }
    }
    return { buckets, places };
  }

  function renderQuickPlaces(state) {
    if (!quickPlaceChipsEl || !dataset) return;
    const list = state.placeType === "county" ? POPULAR_COUNTIES : POPULAR_CITIES;
    const avail = new Set(state.placeType === "county" ? dataset.facets.counties : dataset.facets.cities);
    const chips = [];

    for (const name of list) {
      if (!avail.has(name)) continue;
      const active = !viewingSaved && state.placeValue === name ? " is-active" : "";
      chips.push(`<button type="button" class="chip${active}" data-quick-place="${escapeHtml(name)}">${escapeHtml(name)}</button>`);
    }
    const swActive = !viewingSaved && state.placeValue === "Statewide" ? " is-active" : "";
    chips.push(`<button type="button" class="chip chip-statewide${swActive}" data-quick-place="Statewide">${escapeHtml(t("statewideChip"))}</button>`);
    quickPlaceChipsEl.innerHTML = chips.join("");
  }

  function renderCategoryGrid(counts) {
    if (!categoryGridEl || !dataset) return;
    const html = dataset.facets.buckets.map((b) => {
      const meta = CATEGORY_META[b] || { icon: "other", tone: "blue" };
      const count = counts.buckets[b] || 0;
      return `
        <button type="button" class="cat-card" data-bucket="${escapeHtml(b)}" data-tone="${meta.tone}">
          <span class="cat-icon">${ICONS[meta.icon] || ICONS.other}</span>
          <span class="cat-body">
            <span class="cat-top">
              <span class="cat-title">${escapeHtml(catLabel(b))}</span>
              <span class="cat-count">${count.toLocaleString()}</span>
            </span>
            <span class="cat-desc">${escapeHtml(catDesc(b))}</span>
          </span>
        </button>`;
    });
    categoryGridEl.innerHTML = html.join("");
  }

  function populateFacets(state) {
    const facets = dataset.facets;
    const counts = computeFacetCounts(state);

    syncSegmented(state.placeType);
    const placeValueLabel = $("placeValueLabel");
    if (placeValueLabel) {
      placeValueLabel.textContent = state.placeType === "county" ? t("optCounty") : t("optCity");
    }

    const fullList = state.placeType === "county" ? facets.counties : facets.cities;
    const totalForPlaceholder = Object.values(counts.places).reduce((a, b) => a + b, 0);
    const placeholder = state.placeType === "county"
      ? `${t("anyCounty")} (${totalForPlaceholder.toLocaleString()})`
      : `${t("anyCity")} (${totalForPlaceholder.toLocaleString()})`;

    placeValueEl.innerHTML = "";
    const empty = document.createElement("option");
    empty.value = "";
    empty.textContent = placeholder;
    placeValueEl.appendChild(empty);

    for (const v of fullList) {
      const n = counts.places[v] || 0;
      if (n === 0 && v !== state.placeValue) continue;
      const o = document.createElement("option");
      o.value = v;
      const label = v === "Statewide" ? t("statewideChip") : v;
      o.textContent = `${label} (${n})`;
      if (v === state.placeValue) o.selected = true;
      placeValueEl.appendChild(o);
    }

    bucketEl.innerHTML = "";
    const totalAcross = Object.values(counts.buckets).reduce((a, b) => a + b, 0);
    const any = document.createElement("option");
    any.value = "";
    any.textContent = `${t("anyNeed")} (${totalAcross.toLocaleString()})`;
    bucketEl.appendChild(any);

    for (const b of facets.buckets) {
      const n = counts.buckets[b] || 0;
      if (n === 0 && b !== state.bucket) continue;
      const o = document.createElement("option");
      o.value = b;
      o.textContent = `${catLabel(b)} (${n})`;
      bucketEl.appendChild(o);
    }
    bucketEl.value = state.bucket;

    renderQuickPlaces(state);
    renderCategoryGrid(counts);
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
    for (const raw of terms) {
      const term = normText(raw).trim();
      if (!term || seen.has(term)) continue;
      seen.add(term);
      const esc = escapeRegex(term);
      if (isRawToken) {
        if (SHORT_EXACT_WORDS.has(term)) {
          parts.push(`\\b${esc}\\b`);
        } else if (term.length <= 3) {
          parts.push(`\\b${esc}`);
        } else {
          parts.push(esc);
        }
      } else if (SHORT_EXACT_WORDS.has(term) || (term.indexOf(" ") === -1 && term.length <= 4)) {
        parts.push(`\\b${esc}\\b`);
      } else {
        parts.push(`\\b${esc}`);
      }
    }
    if (!parts.length) return null;
    return new RegExp(parts.join("|"));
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

    for (const [phrase, terms] of SEARCH_PHRASES) {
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

    for (const tok of finalTokens) {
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

    return { rawNorm, groups, phoneDigits, zip };
  }

  function precomputeSearchIndex(rows) {
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      r._idx = i;
      const digits = r.phone ? String(r.phone).replace(/\D/g, "") : "";
      const digits10 = digits.length === 11 && digits[0] === "1" ? digits.slice(1) : digits;
      r._phoneDigits = digits10 ? (digits !== digits10 ? `${digits} ${digits10}` : digits10) : "";
      r._zipStr = r.zip ? String(r.zip).padStart(5, "0").slice(0, 5) : "";
      r._nameNorm = normText([r.agency, r.program].filter(Boolean).join(" "));
      r._bucketNorm = normText(r.bucket || "");
      r._locNorm = normText([r.city, r.county, r._zipStr].filter(Boolean).join(" "));
      r._search = normText([
        r.agency,
        r.program,
        r.bucket,
        r.address,
        r.city,
        r.county,
        r._zipStr,
        r.eligibility,
        r.schedule,
        r.apply,
        r.documents,
        r.notes,
        r.phone,
        r._phoneDigits,
      ].filter(Boolean).join(" "));
    }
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
      const exactRe = SHORT_EXACT_WORDS.has(compiled.rawNorm)
        ? new RegExp(`\\b${escapeRegex(compiled.rawNorm)}\\b`)
        : null;
      if (exactRe ? exactRe.test(r._nameNorm) : r._nameNorm.indexOf(compiled.rawNorm) !== -1) score += 60;
      else if (exactRe ? exactRe.test(r._locNorm) : r._locNorm.indexOf(compiled.rawNorm) !== -1) score += 50;
      else if (exactRe ? exactRe.test(r._search) : r._search.indexOf(compiled.rawNorm) !== -1) score += 35;
    }
    for (let i = 0; i < compiled.groups.length; i++) {
      const g = compiled.groups[i];
      if (g.re.test(r._nameNorm)) score += 20;
      if (g.re.test(r._bucketNorm)) score += 12;
      if (g.re.test(r._locNorm)) score += 10;
    }
    return score;
  }

  function requiresSSN(r) {
    return Boolean(r && (r.requires_ssn || (r.documents && SSN_RE.test(r.documents))));
  }

  function matchesRefine(r) {
    if (refine.verified && r.last_verified !== dataset.generated_at) return false;
    if (refine.phone && !telHref(r.phone)) return false;
    if (refine.website && !ensureProtocol(r.website)) return false;
    if (refine.noSsn && requiresSSN(r)) return false;
    if (refine.onlySsn && !requiresSSN(r)) return false;
    return true;
  }

  function filterRows(state) {
    if (viewingSaved) {
      return dataset.rows.filter((r) => savedIds.has(r.id) && matchesRefine(r));
    }
    if (!state.placeValue && !state.bucket && !state.search && !refine.noSsn && !refine.onlySsn) return null;
    const placeKey = state.placeType === "county" ? "county" : "city";
    const compiled = compileSearchQuery(state.search);
    const matched = dataset.rows.filter((r) => {
      if (state.placeValue && (r[placeKey] || "") !== state.placeValue) return false;
      if (state.bucket && (r.bucket || "") !== state.bucket) return false;
      if (!matchesSearch(r, compiled)) return false;
      if (!matchesRefine(r)) return false;
      return true;
    });
    if (compiled && matched.length > 1) {
      matched.sort((a, b) => (scoreSearch(b, compiled) - scoreSearch(a, compiled)) || (a._idx - b._idx));
    }
    return matched;
  }

  function filterStatewideSupplement(state) {
    if (viewingSaved || !state.placeValue || state.placeValue === "Statewide") return [];
    const compiled = compileSearchQuery(state.search);
    const matched = dataset.rows.filter((r) => {
      if (r.county !== "Statewide" && r.city !== "Statewide") return false;
      if (state.bucket && (r.bucket || "") !== state.bucket) return false;
      if (!matchesSearch(r, compiled)) return false;
      if (!matchesRefine(r)) return false;
      return true;
    });
    if (compiled && matched.length > 1) {
      matched.sort((a, b) => (scoreSearch(b, compiled) - scoreSearch(a, compiled)) || (a._idx - b._idx));
    }
    return matched;
  }

  function flagFor(notes, noContact) {
    if (noContact) return "caution";
    if (!notes) return null;
    const n = notes.toLowerCase();
    if (n.includes("critical") || n.includes("safety-critical")) return "critical";
    if (
      n.includes("phone confirmation") ||
      n.includes("recommend phone") ||
      n.includes("unreachable") ||
      n.includes("no longer active") ||
      n.includes("dead") ||
      n.includes("waitlist") ||
      n.includes("closed") ||
      n.includes("audit ")
    ) return "caution";
    return null;
  }

  const SHORT_CODES = new Set(["211", "311", "411", "511", "611", "711", "811", "911", "988"]);
  function telHref(phone) {
    if (!phone) return null;
    const digits = String(phone).replace(/\D/g, "");
    if (SHORT_CODES.has(digits)) return `tel:${digits}`;
    if (digits.length < 7) return null;
    return `tel:${digits.length === 10 ? "+1" + digits : digits}`;
  }

  function mapsHref(addr, city, zip) {
    if (!addr || city === "Statewide") return null;
    const parts = [addr, city, "NC", zip].filter(Boolean);
    if (!parts.length) return null;
    const q = encodeURIComponent(parts.join(", "));
    return `https://www.google.com/maps/search/?api=1&query=${q}`;
  }

  function ensureProtocol(url) {
    if (!url) return null;
    const stripped = String(url).trim().replace(/^https?:\/\//i, "");
    if (/\s/.test(stripped)) return null;
    if (!/^[\w.-]+\.[a-z]{2,}/i.test(stripped)) return null;
    return /^https?:\/\//i.test(url) ? url : `https://${stripped}`;
  }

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
    if (addr) lines.push(`Address: ${addr}`);
    if (row.phone) lines.push(`Phone: ${row.phone}`);
    if (row.schedule) lines.push(`Hours: ${row.schedule}`);
    if (row.website) lines.push(`Website: ${ensureProtocol(row.website) || row.website}`);
    return lines.join("\n");
  }

  function cardHTML(r) {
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
    const isStatewide = r.county === "Statewide" || r.city === "Statewide";
    const isFresh = dataset && r.last_verified === dataset.generated_at && !flag;
    const isSaved = savedIds.has(r.id);
    const meta = CATEGORY_META[r.bucket] || { tone: "blue" };

    const badges = [`<span class="badge" data-tone="${meta.tone}">${escapeHtml(catLabel(r.bucket || "Other"))}</span>`];
    if (needsSsn) {
      badges.push(`<span class="badge badge-ssn">${ICONS.ssnCheck}<span>${escapeHtml(t("ssnBadge"))}</span></span>`);
    }
    if (isStatewide) {
      badges.push(`<span class="badge badge-statewide">${escapeHtml(t("statewideBadge"))}</span>`);
    }
    if (isFresh) {
      badges.push(`<span class="badge badge-verified">${ICONS.verifiedCheck}<span>${escapeHtml(t("verifiedBadge"))}</span></span>`);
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

    const rowsHtml = [];
    if (r.schedule) {
      rowsHtml.push(`<div class="row"><span class="row-icon">${ICONS.clock}</span><span class="row-text">${escapeHtml(r.schedule)}</span></div>`);
    }
    if (r.eligibility || needsSsn) {
      const ssnTag = needsSsn
        ? `<span class="ssn-check-tag">${ICONS.ssnCheck}<span>${escapeHtml(t("ssnWhoTag"))}</span></span>`
        : "";
      const eligText = r.eligibility ? ` ${escapeHtml(r.eligibility)}` : "";
      rowsHtml.push(`<div class="row row-who${needsSsn ? " is-ssn" : ""}"><span class="row-icon">${ICONS.check}</span><span class="row-text"><strong>${escapeHtml(t("whoLabel"))}</strong>${eligText}${ssnTag}</span></div>`);
    }
    if (r.documents && r.documents !== "None") {
      rowsHtml.push(`<div class="row row-docs${needsSsn ? " is-ssn" : ""}"><span class="row-icon">${ICONS.doc}</span><span class="row-text"><strong>${escapeHtml(t("bringLabel"))}</strong> ${escapeHtml(r.documents)}</span></div>`);
    }
    if (r.apply) {
      rowsHtml.push(`<div class="row"><span class="row-icon">${ICONS.arrow}</span><span class="row-text"><strong>${escapeHtml(t("howLabel"))}</strong> ${escapeHtml(r.apply)}</span></div>`);
    }

    const ctas = [];
    if (tel) {
      ctas.push(`<a class="cta" href="${tel}" aria-label="${escapeHtml(t("callBtn"))} ${agencyEsc} ${escapeHtml(r.phone)}">${ICONS.phone}<span>${escapeHtml(t("callBtn"))} ${escapeHtml(r.phone)}</span></a>`);
    }
    if (noContact) {
      ctas.unshift(`<a class="cta" href="tel:211">${ICONS.phone}<span>${escapeHtml(t("call211Btn"))}</span></a>`);
    }
    if (map) {
      ctas.push(`<a class="cta alt" href="${map}" target="_blank" rel="noopener">${ICONS.pin}<span>${escapeHtml(t("directionsBtn"))}</span></a>`);
    }
    if (web) {
      ctas.push(`<a class="cta alt" href="${escapeHtml(web)}" target="_blank" rel="noopener">${ICONS.globe}<span>${escapeHtml(t("websiteBtn"))}</span></a>`);
    }
    ctas.push(`<button type="button" class="cta alt share-btn" data-share-id="${r.id}" aria-label="${escapeHtml(t("shareBtn"))} ${agencyEsc}">${ICONS.share}<span>${escapeHtml(t("shareBtn"))}</span></button>`);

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
      `data-listing-id="${r.id}"`,
      r.county ? `data-county="${escapeHtml(r.county)}"` : "",
      r.city ? `data-city="${escapeHtml(r.city)}"` : "",
      r.bucket ? `data-bucket="${escapeHtml(r.bucket)}"` : "",
    ].filter(Boolean).join(" ");

    return `
    <article class="card" ${flagAttr}${ssnAttr}${dataAttrs ? " " + dataAttrs : ""}>
      <header class="card-head">
        <div class="card-top-row">
          <div class="card-badges">${badges.join("")}</div>
          <button type="button" class="save-btn${isSaved ? " is-saved" : ""}" data-save-id="${r.id}" aria-pressed="${isSaved ? "true" : "false"}" aria-label="${escapeHtml(isSaved ? t("unsaveAria") : t("saveAria"))}">${ICONS.bookmark}</button>
        </div>
        <h3 class="card-name">${agencyEsc}</h3>
        <div class="card-loc">${ICONS.pin}<span class="card-loc-text"><span>${loc}</span>${countyTag ? ` ${countyTag}` : ""}</span></div>
      </header>
      ${rowsHtml.length ? `<div class="card-rows">${rowsHtml.join("")}</div>` : ""}
      <div class="cta-row">${ctas.join("")}</div>
      ${notesHtml}
      <div class="card-foot">
        <button class="expand-toggle" type="button" aria-expanded="false" data-row-id="${r.id}"><span>${escapeHtml(t("detailsOpen"))}</span>${ICONS.chevron}</button>
        ${verified}
        <button type="button" class="report-outdated-btn seo-flag-btn" data-listing-id="${r.id}" data-agency="${agencyEsc}" aria-expanded="false">${escapeHtml(t("reportOutdated"))}</button>
      </div>
      <div class="detail">
        <p data-detail-for="${r.id}"><em>${escapeHtml(t("loadingShort"))}</em></p>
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
      if (state.placeValue) parts.push(state.placeValue === "Statewide" ? "Statewide NC" : state.placeValue);
      if (state.bucket) parts.push(catLabel(state.bucket));
      if (state.search) parts.push(`"${state.search}"`);
    }
    const today = new Date().toLocaleDateString(currentLang === "es" ? "es-US" : "en-US", {
      year: "numeric", month: "short", day: "numeric",
    });
    printHeaderEl.innerHTML = `
      <h2>NC Resources — ${escapeHtml(parts.join(" · ") || "North Carolina Directory")} (${count})</h2>
      <p>nc-resources.org · Printed ${escapeHtml(today)} · Please call agencies before visiting · 24/7 referrals: 2-1-1 · Crisis: 988 · Emergency: 911</p>`;
  }

  function loadMoreMarkup(remaining) {
    if (remaining <= 0) return "";
    const nextBatch = Math.min(RENDER_PAGE_SIZE, remaining);
    return `<div class="load-more-wrap"><button type="button" class="load-more-btn" data-load-more="true">${escapeHtml(t("showMore"))} (+${nextBatch.toLocaleString()} · ${remaining.toLocaleString()} ${escapeHtml(t("remainingLabel"))})</button></div>`;
  }

  function renderMoreResults(expandAll) {
    if (!activeRenderedRows.length || renderedCount >= activeRenderedRows.length) return;
    const existingWrap = resultsEl.querySelector(".load-more-wrap");
    if (existingWrap) existingWrap.remove();
    const nextEnd = expandAll
      ? activeRenderedRows.length
      : Math.min(renderedCount + RENDER_PAGE_SIZE, activeRenderedRows.length);
    const chunkHtml = activeRenderedRows.slice(renderedCount, nextEnd).map(cardHTML).join("");
    renderedCount = nextEnd;
    resultsEl.insertAdjacentHTML("beforeend", chunkHtml + loadMoreMarkup(activeRenderedRows.length - renderedCount));
  }

  function render(state) {
    updateSavedBadges();
    syncRefineButtons();
    const rows = filterRows(state);

    if (rows === null) {
      activeRenderedRows = [];
      renderedCount = 0;
      homeDiscoveryEl.classList.remove("is-hidden");
      toolbarEl.classList.add("is-hidden");
      statewideSectionEl.classList.add("is-hidden");
      if (copyListBtn) copyListBtn.classList.add("is-hidden");
      resultsEl.innerHTML = "";
      statewideListEl.innerHTML = "";
      statusEl.innerHTML = "";
      return;
    }

    homeDiscoveryEl.classList.add("is-hidden");
    toolbarEl.classList.remove("is-hidden");
    if (copyListBtn) copyListBtn.classList.toggle("is-hidden", !viewingSaved || rows.length === 0);
    renderActivePills(state);

    const statewideExtra = filterStatewideSupplement(state);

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
      resultsEl.innerHTML = viewingSaved
        ? `<div class="empty"><p><strong>${escapeHtml(t("savedHeading"))}</strong></p><p>${escapeHtml(t("savedEmpty"))}</p></div>`
        : `<div class="empty">
            <p><strong>${escapeHtml(t("noMatchesTitle"))}</strong></p>
            <p>${escapeHtml(t("noMatchesBody"))}</p>
            <p>${escapeHtml(t("noMatches211"))} <a href="tel:211"><strong>2-1-1</strong></a>.</p>
          </div>`;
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
      const loadMoreBtn = e.target.closest("[data-load-more]");
      if (loadMoreBtn) {
        renderMoreResults(false);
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
          render(readState());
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
        loadDetails().then((cache) => {
          const text = cache[rowId];
          if (text) {
            para.textContent = text;
          } else {
            detail.classList.add("is-hidden");
            toggle.classList.add("is-hidden");
          }
          para.dataset.loaded = "true";
        });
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
          picker.innerHTML = `<span class="report-thanks">${escapeHtml(t("reportThanks"))} <a href="/about#suggest">${escapeHtml(t("reportMoreHelp"))}</a></span>`;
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
        return;
      }

      const shareBtn = e.target.closest(".share-btn");
      if (shareBtn && dataset) {
        const id = Number(shareBtn.dataset.shareId);
        const row = dataset.rows.find((r) => r.id === id);
        if (!row) return;
        const shareCard = shareBtn.closest(".card");
        track("resource_share", {
          county: row.county || "",
          city: row.city || "",
          help_category: row.bucket || "",
          card_position: cardPosition(shareCard),
        });
        const text = formatListingForShare(row) + "\nFound via https://nc-resources.org/ (please call before going)";
        if (navigator.share) {
          navigator.share({ title: formatAgencyName(row.agency), text }).catch(() => {});
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => showToast(t("copiedToast"))).catch(() => {});
        }
      }
    });
  }

  function applyState(state, push) {
    populateFacets(state);
    render(state);
    const titleParts = ["NC Resources"];
    if (viewingSaved) {
      titleParts.push("Saved List");
    } else {
      if (state.placeValue) titleParts.push(state.placeValue);
      if (state.bucket) titleParts.push(catLabel(state.bucket));
      if (state.search) titleParts.push(`"${state.search}"`);
    }
    document.title = titleParts.join(" · ") + " — Free help across North Carolina";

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
    if (push) {
      history.pushState(state, "", newUrl);
    } else {
      history.replaceState(state, "", newUrl);
    }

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

    if (push && state.search && state.search.length >= 2) {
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

  function clearAll() {
    viewingSaved = false;
    refine = { verified: false, phone: false, website: false, noSsn: false, onlySsn: false };
    placeValueEl.value = "";
    bucketEl.value = "";
    if (searchEl) searchEl.value = "";
    applyState(readState(), true);
  }

  function openSavedView() {
    viewingSaved = true;
    applyState(readState(), true);
    toolbarEl.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function bindControls() {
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

    placeValueEl.addEventListener("change", () => {
      viewingSaved = false;
      applyState(readState(), true);
    });
    bucketEl.addEventListener("change", () => {
      viewingSaved = false;
      applyState(readState(), true);
    });

    if (searchEl) {
      let searchTimer = null;
      searchEl.addEventListener("input", () => {
        viewingSaved = false;
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => applyState(readState(), true), 180);
      });
    }

    clearBtn.addEventListener("click", clearAll);
    if (allCategoriesBtn) allCategoriesBtn.addEventListener("click", clearAll);
    if (printBtn) printBtn.addEventListener("click", () => {
      renderMoreResults(true);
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
    window.addEventListener("beforeprint", () => renderMoreResults(true));

    if (copyListBtn) {
      copyListBtn.addEventListener("click", () => {
        if (!dataset) return;
        const savedRows = dataset.rows.filter((r) => savedIds.has(r.id));
        if (!savedRows.length) return;
        const text = "NC Resources Shortlist (nc-resources.org — please call before going)\n\n" +
          savedRows.map(formatListingForShare).join("\n\n---\n\n");
        if (navigator.share) {
          navigator.share({ title: "NC Resources Shortlist", text }).catch(() => {});
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => showToast(t("copiedListToast"))).catch(() => {});
        }
      });
    }

    if (navSavedBtn) navSavedBtn.addEventListener("click", openSavedView);
    if (floatingSavedBtn) floatingSavedBtn.addEventListener("click", openSavedView);

    if (activePillsEl) {
      activePillsEl.addEventListener("click", (e) => {
        const pill = e.target.closest("[data-clear-key]");
        if (!pill) return;
        const k = pill.dataset.clearKey;
        if (k === "saved") viewingSaved = false;
        if (k === "place") placeValueEl.value = "";
        if (k === "bucket") bucketEl.value = "";
        if (k === "search" && searchEl) searchEl.value = "";
        applyState(readState(), true);
      });
    }

    const bindRefine = (btn, key, exclusiveKey) => {
      if (!btn) return;
      btn.addEventListener("click", () => {
        refine[key] = !refine[key];
        if (refine[key] && exclusiveKey) refine[exclusiveKey] = false;
        if (key === "noSsn" || key === "onlySsn") {
          applyState(readState(), true);
        } else {
          render(readState());
        }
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
        const card = e.target.closest("[data-scenario-bucket]");
        if (!card) return;
        viewingSaved = false;
        const s = readState();
        s.bucket = card.dataset.scenarioBucket || "";
        applyState(s, true);
        toolbarEl.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    if (categoryGridEl) {
      categoryGridEl.addEventListener("click", (e) => {
        const card = e.target.closest(".cat-card");
        if (!card) return;
        viewingSaved = false;
        const s = readState();
        s.bucket = card.dataset.bucket || "";
        applyState(s, true);
        toolbarEl.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    if (viewStatewideBtn) {
      viewStatewideBtn.addEventListener("click", () => {
        viewingSaved = false;
        const s = readState();
        s.placeValue = "Statewide";
        s.bucket = "";
        applyState(s, true);
        toolbarEl.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lang = btn.dataset.lang;
        if (!lang || lang === currentLang) return;
        currentLang = lang;
        applyTranslations();
        track("language_switch", { ui_language: lang });
        if (dataset && dataDateEl && dataset.generated_at) {
          dataDateEl.textContent = formatVerifiedDate(dataset.generated_at);
        }
        applyState(readState(), false);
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

    handleCardActions(resultsEl);
    handleCardActions(statewideListEl);

    window.addEventListener("storage", (e) => {
      if (e.key !== SAVED_STORAGE_KEY) return;
      savedIds = loadSavedIds();
      updateSavedBadges();
      if (viewingSaved && dataset) {
        render(readState());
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
      const s = e.state || fromUrl;
      viewingSaved = Boolean(fromUrl.saved);
      currentLang = s.lang === "es" ? "es" : "en";
      applyTranslations();
      placeTypeEl.value = s.placeType || "city";
      placeValueEl.value = s.placeValue || "";
      bucketEl.value = s.bucket || "";
      if (searchEl) searchEl.value = s.search || "";
      applyState(s, false);
    });
  }

  function setLoading(loading) {
    [placeTypeEl, placeValueEl, bucketEl, clearBtn].forEach((el) => {
      if (!el) return;
      el.disabled = loading;
      el.setAttribute("aria-busy", loading ? "true" : "false");
    });
    document.querySelectorAll(".seg-btn").forEach((btn) => { btn.disabled = loading; });
    if (loading) {
      placeValueEl.innerHTML = `<option>${escapeHtml(t("loadingAgencies"))}</option>`;
      bucketEl.innerHTML = `<option>${escapeHtml(t("loadingShort"))}</option>`;
      document.body.classList.add("is-loading");
    } else {
      document.body.classList.remove("is-loading");
    }
  }

  function showFatalError(message) {
    homeDiscoveryEl.classList.add("is-hidden");
    toolbarEl.classList.add("is-hidden");
    resultsEl.innerHTML = `<div class="empty">
      <p><strong>The directory couldn't load.</strong> Please try refreshing the page.</p>
      <p>If the problem continues, dial <a href="tel:211"><strong>2-1-1</strong></a> for 24/7 community help referrals.</p>
      <p class="meta-error">Technical detail: ${escapeHtml(message)}</p>
    </div>`;
  }

  async function init() {
    const initial = stateFromUrl();
    currentLang = initial.lang === "es" ? "es" : "en";
    applyTranslations();
    updateSavedBadges();
    setLoading(true);

    window.addEventListener("error", (e) => {
      console.error("Uncaught error:", e.error || e.message);
      if (!dataset) showFatalError(e.error?.message || e.message || "Unknown error");
    });
    window.addEventListener("unhandledrejection", (e) => {
      console.error("Unhandled rejection:", e.reason);
      if (!dataset) showFatalError(String(e.reason).slice(0, 120));
    });

    try {
      const res = await fetch("/data.json", { mode: "cors", credentials: "omit" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      dataset = await res.json();
      if (dataset && Array.isArray(dataset.rows)) {
        precomputeSearchIndex(dataset.rows);
      }
    } catch (err) {
      console.error("data.json fetch failed:", err);
      showFatalError(err.message || "Could not reach the directory file.");
      if (clearBtn) clearBtn.disabled = false;
      return;
    }

    if (dataDateEl && dataset.generated_at) {
      dataDateEl.textContent = formatVerifiedDate(dataset.generated_at);
    }
    if (statTotalEl && dataset.total) {
      statTotalEl.textContent = dataset.total.toLocaleString();
    }
    if (statCitiesEl && dataset.facets && dataset.facets.cities) {
      statCitiesEl.textContent = String(dataset.facets.cities.filter((c) => c !== "Statewide").length);
    }
    if (statBucketsEl && dataset.facets && dataset.facets.buckets) {
      statBucketsEl.textContent = String(dataset.facets.buckets.length);
    }

    setLoading(false);

    viewingSaved = Boolean(initial.saved);
    placeTypeEl.value = initial.placeType;
    if (searchEl && initial.search) searchEl.value = initial.search;
    bindControls();
    applyState(initial, false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
