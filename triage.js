/* NC Resources — Guided Crisis Triage Helper ("Start Here / What Do I Qualify For?")
 * Instant boot via geo-index.json + on-demand county/statewide columnar shards.
 * Pure vanilla JS, zero external dependencies, strict CSP compliant (0 inline styles).
 * Mounts inside #triageApp on /start (start.html).
 */
(function () {
  "use strict";

  const DATA_BASE = (
    document.querySelector('meta[name="ncr-data-base"]')?.getAttribute("content") || ""
  ).replace(/\/+$/, "");

  const SAVED_STORAGE_KEY = "ncresources_saved_v1";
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

  const ALL_NC_COUNTIES = [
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

  const TOP_INITIAL_CITIES = [
    "Raleigh", "Charlotte", "Durham", "Greensboro", "Winston-Salem", "Fayetteville",
    "Cary", "Wilmington", "High Point", "Concord", "Asheville", "Greenville",
    "Gastonia", "Jacksonville", "Chapel Hill", "Burlington", "Rocky Mount", "Hickory",
    "Goldsboro", "Wilson", "New Bern", "Salisbury", "Monroe", "Boone", "Lumberton",
  ];

  const ACRONYMS = new Set([
    "NC", "USA", "US", "YMCA", "YWCA", "DSS", "WIC", "SNAP", "FNS", "VA", "VITA",
    "AARP", "UNC", "ECU", "ESL", "GED", "HIV", "AIDS", "HUD", "SRO", "DV", "EBT",
    "OTC", "LIEAP", "CIP", "SSI", "SSDI", "TEFAP", "DCRC", "CCSA", "NCAFCC", "NCCADV",
    "MANNA", "BRACE", "NC4VETS", "UMC", "AME", "PCUSA", "LGBTQ", "II", "III", "IV",
    "NW", "NE", "SW", "SE", "PO", "LLC", "INC", "MT", "HQ", "CC", "BATS",
    "CARE", "HOPE", "STEP", "ACTS", "SHIIP", "DHS", "HHS", "DHHS", "DPS", "MOM",
    "SHAC", "DEQ", "WAP", "NCHFA", "FCC", "GEM", "MTW", "CVAN", "FQHC", "CSBG",
    "NEMT", "NCDOT", "NCCAA", "NCCHCA", "NCCASA", "NCCEH", "SHP", "SVDP", "NAMI",
    "BHUC", "FBC", "CSLC", "MCO", "LME", "AAA", "VSO", "EBCI", "WDB", "SFMNP",
    "CENC", "NWNC", "SENC", "PHA", "USDA", "SSVF",
    "NCCU", "SDA", "GHA", "DAV", "ELCA", "CDC", "VFW", "WNC",
  ]);
  const MINOR_WORDS = new Set(["of", "the", "and", "in", "for", "at", "by", "to", "on", "a", "an", "or"]);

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

  const NEEDS = [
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

  const QUALIFIERS = [
    { id: "noSsn", en: "No Social Security Number", es: "Sin número de Seguro Social (SSN)" },
    { id: "kidsUnder5", en: "Pregnant or child under 5", es: "Embarazada o niño menor de 5 años" },
    { id: "schoolKids", en: "School-age children", es: "Niños en edad escolar" },
    { id: "senior", en: "Age 60+", es: "Adulto mayor (60+)" },
    { id: "veteran", en: "Veteran / Military family", es: "Veterano / Familia militar" },
  ];

  const COPY = {
    en: {
      pageTitle: "Start Here: Find Free NC Help in 2 Taps | NC Resources",
      skipLink: "Skip to resources",
      urgentBarAria: "24/7 Urgent Help",
      urgentLabel: "Need help right now?",
      urgent911: "Emergency",
      urgent211: "24/7 Referrals",
      urgent988: "Crisis Lifeline",
      brandHomeAria: "NC Resources home",
      brandTagline: "Free community help · All 100 NC counties",
      navPrimaryAria: "Primary",
      navStart: "Start Here",
      navGuides: "Guides",
      navCounties: "Counties",
      navStatewide: "Statewide",
      navEs: "Español",
      navSearch: "Search Directory",
      heroEyebrow: "Free · Private · English & Español · All 100 NC Counties",
      heroSub: "Pick your NC ZIP code or county and what you need today. See which statewide programs you likely qualify for plus verified local offices you can call right now.",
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
      footStart: "Start Here",
      footCounties: "All 100 Counties",
      footStatewide: "Statewide NC",
      footGuides: "Action Guides",
      footDss: "NC DSS",
      footNoSsn: "No-SSN Help",
      footEs: "Español",
      footAbout: "About & Hotlines",
      backToTopAria: "Back to top",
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
      loadingCounty: "Loading verified local agencies…",
      maxNeedsToast: "Select up to 3 urgent needs at a time — tap a selected need to swap.",
      needPlaceError: "Enter a valid North Carolina ZIP code (27000–28999), city, or county first.",
      needChoiceError: "Pick at least 1 urgent need in Step 2 to build your action plan.",
      matchedFrom: "Matched from",
      crisisHeading: "Immediate 24/7 Crisis & Emergency Numbers",
      crisisSub: "Free, confidential help you can call right now:",
      statewideHeading: "Statewide Programs You Likely Qualify For",
      statewideSub: "Official North Carolina benefits & statewide programs matched to your answers:",
      localHeadingPrefix: "Top Verified Local Agencies in",
      localSub: "Call before visiting to confirm hours and funding. Tap Save to add to your shortlist.",
      noSsnActiveNote: "Filtered to listings that do not list a Social Security number requirement.",
      saveAllBtn: "Save All to Shortlist",
      savedAllToast: "Saved all plan listings to your shortlist",
      copyPlanBtn: "Copy / Share Plan",
      copiedPlanToast: "Copied action plan — ready to paste or text",
      copyFailToast: "Could not copy automatically — please select and copy the text.",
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
      howLabel: "How:",
      ssnBadge: "SSN Required",
      verifiedBadge: "Verified",
      statewideBadge: "Statewide NC",
      addrMissing: "Address not listed — call before visiting",
      loadFailTitle: "Could not load the NC directory file.",
      loadFailBody: "Please try again, or dial 2-1-1 right now for free 24/7 referrals.",
      retryBtn: "Try again",
      guideBtn: "Read step-by-step guide",
      hubBtn: "Browse NC hub",
      applyBtn: "Apply / Official info",
      resetAnnounce: "Action plan cleared. Enter your NC location to start over.",
    },
    es: {
      pageTitle: "Comienza Aquí: Ayuda Gratis en NC en 2 Toques | NC Resources",
      skipLink: "Ir a los recursos",
      urgentBarAria: "Ayuda urgente 24/7",
      urgentLabel: "¿Necesitas ayuda ahora?",
      urgent911: "Emergencia",
      urgent211: "Referencias 24/7",
      urgent988: "Línea de Crisis",
      brandHomeAria: "Inicio de NC Resources",
      brandTagline: "Ayuda comunitaria gratis · Los 100 condados de NC",
      navPrimaryAria: "Principal",
      navStart: "Comienza Aquí",
      navGuides: "Guías",
      navCounties: "Condados",
      navStatewide: "Estatal",
      navEs: "Español",
      navSearch: "Buscar Directorio",
      heroEyebrow: "Gratis · Privado · English y Español · Los 100 Condados de NC",
      heroSub: "Elige tu código postal (ZIP) o condado de NC y lo que necesitas hoy. Descubre a qué programas estatales probablemente calificas junto con oficinas locales verificadas para llamar ahora mismo.",
      footUrgentStrong: "¿Necesitas ayuda ahora?",
      footUrgentBody: "Llama al",
      footUrgentOr: "para emergencias,",
      footUrgentCrisis: "para apoyo de salud mental y crisis, o al",
      footUrgent211: "para referencias comunitarias 24/7 en español.",
      footFreeStrong: "Este es un servicio público gratuito.",
      footDisclaimer: "La información fue recopilada de los sitios de cada agencia, directorios de NC DHHS y redes públicas de referencia. Los horarios, teléfonos y fondos cambian con frecuencia.",
      footCallFirst: "Por favor llama antes de ir.",
      footBuilt: "Hecho con",
      footBy: "por Diana K @",
      footUpdated: "Actualizado",
      footStart: "Comienza Aquí",
      footCounties: "Los 100 Condados",
      footStatewide: "Estatal NC",
      footGuides: "Guías de Acción",
      footDss: "DSS de NC",
      footNoSsn: "Ayuda Sin SSN",
      footEs: "Español",
      footAbout: "Acerca y Líneas de Ayuda",
      backToTopAria: "Volver arriba",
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
      loadingCounty: "Cargando agencias locales verificadas…",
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
      copyFailToast: "No se pudo copiar automáticamente — selecciona y copia el texto.",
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
      howLabel: "Cómo:",
      ssnBadge: "Requiere SSN",
      verifiedBadge: "Verificado",
      statewideBadge: "Estatal NC",
      addrMissing: "Dirección no disponible — llama antes de ir",
      loadFailTitle: "No se pudo cargar el directorio de NC.",
      loadFailBody: "Intenta de nuevo o llama gratis al 2-1-1 las 24 horas (atención en español).",
      retryBtn: "Intentar de nuevo",
      guideBtn: "Ver guía paso a paso",
      hubBtn: "Ver categoría en NC",
      applyBtn: "Solicitar / Info oficial",
      resetAnnounce: "Plan reiniciado. Ingresa tu ubicación en NC para empezar de nuevo.",
    },
  };

  const ES_CHROME_GUIDES = {
    "/guides/nc-utility-bill-help-lieap-cip": {
      href: "/ayuda/guia-facturas-luz-gas-lieap-cip",
      label: "Ayuda con Facturas de Luz, Gas y Agua en NC: Guía LIEAP y CIP",
    },
    "/guides/nc-snap-food-stamps-epass": {
      href: "/guides/nc-snap-food-stamps-epass",
      label: "Estampillas de Comida (SNAP), WIC y Comida de Emergencia en NC",
    },
    "/guides/nc-eviction-and-rent-help": {
      href: "/ayuda/guia-renta-vivienda-desalojo",
      label: "Ayuda de Emergencia con Renta, Desalojo y Vivienda en NC",
    },
    "/guides/nc-free-medical-dental-medicaid": {
      href: "/guides/nc-free-medical-dental-medicaid",
      label: "Clínicas Médicas Gratis, Dentista y NC Medicaid",
    },
    "/guides/nc-emergency-shelter-and-housing": {
      href: "/guides/nc-emergency-shelter-and-housing",
      label: "Cómo Encontrar Refugio de Emergencia Esta Noche en NC",
    },
    "/guides/nc-emergency-financial-assistance": {
      href: "/ayuda/guia-ayuda-economica-emergencia",
      label: "Guía de Ayuda Económica de Emergencia en NC",
    },
    "/guides/nc-free-furniture-and-beds": {
      href: "/guides/nc-free-furniture-and-beds",
      label: "Cómo Conseguir Muebles, Camas y Colchones Gratis en NC",
    },
    "/guides/nc-medicaid-medical-transportation-nemt": {
      href: "/guides/nc-medicaid-medical-transportation-nemt",
      label: "Transporte Médico Gratis con NC Medicaid (NEMT) y Tránsito",
    },
    "/guides/nc-daycare-vouchers-childcare-subsidy": {
      href: "/guides/nc-daycare-vouchers-childcare-subsidy",
      label: "Vales de Guardería, Subsidio Infantil y NC Pre-K Gratis",
    },
    "/guides/nc-free-counseling-and-mental-health": {
      href: "/ayuda/guia-salud-mental-crisis",
      label: "Consejería Gratis, Línea 988 y Ayuda de Salud Mental en NC",
    },
  };

  const ES_CHROME_HUBS = {
    "/help/nc-dss-social-services": { href: "/ayuda/servicios-sociales-dss", label: "Oficinas DSS y Servicios Sociales en NC" },
    "/help/nc-wic-offices": { href: "/ayuda/oficinas-wic", label: "Oficinas WIC y Fórmula en NC" },
    "/help/free-tax-prep-vita": { href: "/ayuda/impuestos-y-finanzas", label: "Impuestos Gratis (VITA y Mayores)" },
    "/help/free-dental-clinics": { href: "/ayuda/clinicas-gratis-y-medicaid", label: "Clínicas Dentales y Médicas Gratis" },
    "/help/no-ssn-required": { href: "/ayuda/sin-seguro-social", label: "Ayuda Sin Seguro Social" },
    "/counties": { href: "/counties", label: "Los 100 Condados de NC" },
    "/statewide": { href: "/statewide", label: "Programas Estatales de NC" },
    "/es": { href: "/es", label: "Directorio en Español" },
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
    const str = String(s);
    if (!ACCENT_RE.test(str)) return str.toLowerCase();
    return str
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

  function parseIsoDateMs(s) {
    if (!s) return NaN;
    const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return NaN;
    return Date.UTC(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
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

  function loadSavedIds() {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr.map(Number).filter(Boolean) : []);
    } catch {
      return new Set();
    }
  }

  function persistSavedIds(savedIds) {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(Array.from(savedIds)));
    } catch {
      // ignore storage errors
    }
  }

  function catLabel(bucket, lang) {
    const b = bucket || "Other";
    if (lang === "es" && CATEGORY_META[b] && CATEGORY_META[b].es) {
      return CATEGORY_META[b].es;
    }
    return b;
  }

  /* ---------- Statewide Program Eligibility Rules ---------- */
  function matchStatewidePrograms(needsSet, qualSet, lang, noSsnCount) {
    const es = lang === "es";
    const hasNeed = (id) => needsSet.has(id);
    const hasQ = (id) => qualSet.has(id);
    const programs = [];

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
        guideUrl: es ? "/ayuda/guia-facturas-luz-gas-lieap-cip" : "/guides/nc-utility-bill-help-lieap-cip",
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
        guideUrl: "/guides/nc-daycare-vouchers-childcare-subsidy",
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
        guideUrl: es
          ? (hasNeed("rent") ? "/ayuda/guia-renta-vivienda-desalojo" : "/ayuda/guia-ayuda-economica-emergencia")
          : (hasNeed("rent") ? "/guides/nc-eviction-and-rent-help" : "/guides/nc-emergency-financial-assistance"),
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
        guideUrl: es ? "/ayuda/guia-renta-vivienda-desalojo" : "/guides/nc-eviction-and-rent-help",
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
        guideUrl: es ? "/ayuda/guia-ayuda-economica-emergencia" : "/guides/nc-emergency-financial-assistance",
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
        guideUrl: "/guides/nc-free-furniture-and-beds",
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
        guideUrl: es ? "/ayuda/guia-salud-mental-crisis" : "/guides/nc-free-counseling-and-mental-health",
        hubUrl: es ? "/ayuda/salud-mental-y-crisis" : "/help/mental-health-and-crisis",
      });
    }

    if (hasQ("noSsn")) {
      const countText = noSsnCount > 0 ? noSsnCount.toLocaleString() : "";
      const badge = countText
        ? (es ? `${countText} Programas Sin SSN` : `${countText} No-SSN Programs`)
        : (es ? "Programas Sin SSN en NC" : "No-SSN Programs in NC");
      programs.push({
        id: "nossn_hub",
        badge,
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
    const root = document.getElementById("triageApp");
    if (!root) return;

    const params = new URLSearchParams(window.location.search);
    const state = {
      lang: (params.get("lang") === "es" || document.documentElement.lang === "es") ? "es" : "en",
      placeInput: (params.get("zip") || params.get("city") || params.get("county") || "").trim(),
      selectedNeeds: new Set(),
      qualifiers: new Set(),
      hasSubmitted: false,
      lastRenderedIds: [],
      lastPlanText: "",
    };

    const initialNeeds = (params.get("need") || "").split(",").map((s) => s.trim()).filter(Boolean);
    const validNeedIds = new Set(NEEDS.map((n) => n.id));
    initialNeeds.forEach((nid) => {
      if (validNeedIds.has(nid) && state.selectedNeeds.size < 3) state.selectedNeeds.add(nid);
    });
    if (params.get("nossn") === "1") state.qualifiers.add("noSsn");

    let savedIds = loadSavedIds();
    let activeSubmitToken = 0;

    const dataState = {
      geoLoaded: false,
      geoLoading: false,
      geoError: null,
      geoPromise: null,
      fallbackPromise: null,
      fullFallbackLoaded: false,
      generatedAt: "",
      generatedAtMs: NaN,
      verifiedDateCache: Object.create(null),
      noSsnCount: 0,
      zipToCounty: new Map(),
      cityToCounty: new Map(),
      countyNormToName: new Map(),
      countyToRows: new Map(),
      countyPromises: new Map(),
      statewideRows: null,
      statewidePromise: null,
      allCities: [],
    };

    ALL_NC_COUNTIES.forEach((c) => {
      dataState.countyNormToName.set(normText(c), c);
      dataState.countyNormToName.set(normText(c + " county"), c);
    });

    function setGeneratedAt(dateStr) {
      dataState.generatedAt = dateStr || "";
      dataState.generatedAtMs = parseIsoDateMs(dataState.generatedAt);
      dataState.verifiedDateCache = Object.create(null);
    }

    function isVerified(r) {
      if (!r || !r.last_verified) return false;
      const lv = r.last_verified;
      if (lv in dataState.verifiedDateCache) return dataState.verifiedDateCache[lv];
      const tMs = parseIsoDateMs(lv);
      let ok = false;
      if (!isNaN(tMs)) {
        const ref = !isNaN(dataState.generatedAtMs) ? dataState.generatedAtMs : Date.now();
        const diff = ref - tMs;
        ok = diff >= -86400000 && diff <= NINETY_DAYS_MS;
      }
      dataState.verifiedDateCache[lv] = ok;
      return ok;
    }

    let toastEl = document.getElementById("toast");
    let toastTimer = null;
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
      toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2600);
    }

    function announceStatus(msg) {
      const liveEl = document.getElementById("triageLiveStatus");
      if (!liveEl) return;
      liveEl.textContent = "";
      setTimeout(() => {
        const el = document.getElementById("triageLiveStatus");
        if (el) el.textContent = msg;
      }, 20);
    }

    function t(key) {
      return (COPY[state.lang] && COPY[state.lang][key]) || COPY.en[key] || key;
    }

    /* ---------- Wire #backToTop ---------- */
    const backToTopBtn = document.getElementById("backToTop");
    if (backToTopBtn && !backToTopBtn.dataset.bttBound) {
      backToTopBtn.dataset.bttBound = "1";
      window.addEventListener("scroll", () => {
        backToTopBtn.classList.toggle("is-hidden", window.scrollY < 500);
      }, { passive: true });
      backToTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    /* ---------- Page Chrome Localization (EN/ES) ---------- */
    function swapText(el, esText) {
      if (!el || el.hasAttribute("data-i18n")) return;
      if (el.dataset.enText === undefined) el.dataset.enText = el.textContent;
      el.textContent = state.lang === "es" ? esText : el.dataset.enText;
    }

    function swapHtml(el, esHtml) {
      if (!el || el.hasAttribute("data-i18n") || el.querySelector("[data-i18n]")) return;
      if (el.dataset.enHtml === undefined) el.dataset.enHtml = el.innerHTML;
      el.innerHTML = state.lang === "es" ? esHtml : el.dataset.enHtml;
    }

    function applyPageChromeTranslations() {
      const es = state.lang === "es";
      document.documentElement.lang = state.lang;
      document.title = t("pageTitle");

      document.querySelectorAll("[data-i18n]").forEach((el) => {
        const k = el.getAttribute("data-i18n");
        if (k && COPY[state.lang] && COPY[state.lang][k] !== undefined) {
          el.textContent = t(k);
        }
      });
      document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
        const k = el.getAttribute("data-i18n-aria");
        if (k && COPY[state.lang] && COPY[state.lang][k] !== undefined) {
          el.setAttribute("aria-label", t(k));
        }
      });

      swapText(document.querySelector(".skip-link"), t("skipLink"));

      const urgentLabelSpan = document.querySelector(".urgent-bar .urgent-label > span:last-child");
      swapText(urgentLabelSpan, t("urgentLabel"));
      const urgentPills = document.querySelectorAll(".urgent-bar .urgent-pill");
      urgentPills.forEach((pill) => {
        const href = pill.getAttribute("href") || "";
        const sp = pill.querySelector("span");
        if (href === "tel:911") swapText(sp, t("urgent911"));
        else if (href === "tel:211") swapText(sp, t("urgent211"));
        else if (href === "tel:988") swapText(sp, t("urgent988"));
      });

      swapText(document.querySelector(".brand-text em"), t("brandTagline"));

      const navMap = {
        "/start": "Comienza Aquí",
        "/guides": "Guías",
        "/counties": "Condados",
        "/statewide": "Estatal",
        "/es": "Español",
        "/": "Buscar Directorio",
      };
      document.querySelectorAll(".hero-nav a.nav-link").forEach((a) => {
        if (a.dataset.enHref === undefined) a.dataset.enHref = a.getAttribute("href") || "";
        const baseHref = a.dataset.enHref;
        if (navMap[baseHref]) swapText(a, navMap[baseHref]);
        if (baseHref === "/") a.setAttribute("href", es ? "/?lang=es" : "/");
        if (baseHref === "/start") a.setAttribute("href", es ? "/start?lang=es" : "/start");
      });

      swapText(
        document.querySelector(".hero-eyebrow"),
        "Gratis · Privado · English y Español · Los 100 Condados de NC"
      );
      swapHtml(
        document.querySelector("h1.lede"),
        '¿No sabes por dónde empezar? <span class="lede-accent">Obtén tu plan de ayuda en NC en 2 toques.</span>'
      );
      swapText(
        document.querySelector(".lede-sub"),
        "Elige tu código postal (ZIP) o condado de NC y lo que necesitas hoy. Descubre a qué programas estatales probablemente calificas junto con oficinas locales verificadas para llamar ahora mismo."
      );

      const howBlock = document.querySelector(".seo-directory-block");
      if (howBlock) {
        swapText(howBlock.querySelector("h2"), "Cómo Funciona Esta Guía Gratuita de Carolina del Norte");
        swapHtml(
          howBlock.querySelector("p"),
          "Elige tu código postal (ZIP) o condado de NC y 1–3 necesidades urgentes. Te conectamos con beneficios estatales oficiales para los que puedes calificar hoy — incluyendo <strong>SNAP acelerado en 7 días</strong>, <strong>ayuda CIP y LIEAP contra corte de luz/gas</strong>, <strong>WIC</strong>, <strong>NC Medicaid</strong>, <strong>medicinas gratis de NC MedAssist</strong>, <strong>apoyo escolar McKinney-Vento</strong> y <strong>NC4VETS</strong> — junto con agencias locales verificadas en tu condado. Todo permanece privado en tu dispositivo y se imprime en una hoja limpia."
        );
        howBlock.querySelectorAll(".seo-link-grid a").forEach((a) => {
          if (a.dataset.enHref === undefined) a.dataset.enHref = a.getAttribute("href") || "";
          if (a.dataset.enHtml === undefined) a.dataset.enHtml = a.innerHTML;
          const mapped = ES_CHROME_HUBS[a.dataset.enHref];
          if (!mapped) return;
          if (es) {
            a.setAttribute("href", mapped.href);
            const countSpan = a.querySelector("span");
            const countHtml = countSpan ? ` <span>${escapeHtml(countSpan.textContent)}</span>` : "";
            a.innerHTML = escapeHtml(mapped.label) + countHtml;
          } else {
            a.setAttribute("href", a.dataset.enHref);
            a.innerHTML = a.dataset.enHtml;
          }
        });
      }

      const guidesStrip = document.querySelector(".guides-strip");
      if (guidesStrip) {
        swapText(guidesStrip.querySelector("h2"), "Guías Populares Paso a Paso de NC");
        swapText(guidesStrip.querySelector(".guides-strip-head a"), "Ver las 10 Guías de Acción de NC →");
        guidesStrip.querySelectorAll(".guides-strip-links a").forEach((a) => {
          if (a.dataset.enHref === undefined) a.dataset.enHref = a.getAttribute("href") || "";
          if (a.dataset.enText === undefined) a.dataset.enText = a.textContent;
          const mapped = ES_CHROME_GUIDES[a.dataset.enHref];
          if (!mapped) return;
          if (es) {
            a.setAttribute("href", mapped.href);
            a.textContent = mapped.label;
          } else {
            a.setAttribute("href", a.dataset.enHref);
            a.textContent = a.dataset.enText;
          }
        });
      }

      swapHtml(
        document.querySelector(".foot .urgent-callout p"),
        '<strong>¿Necesitas ayuda ahora?</strong> Llama al <a href="tel:911">911</a> para emergencias, al <a href="tel:988">988</a> para apoyo de salud mental y crisis, o al <a href="tel:211">2-1-1</a> para referencias comunitarias 24/7 en español.'
      );
      swapHtml(
        document.querySelector(".foot .foot-disclaimer p"),
        '<strong>Este es un servicio público gratuito.</strong> La información fue recopilada de los sitios de cada agencia, directorios de NC DHHS y redes públicas de referencia. Los horarios, teléfonos y fondos cambian con frecuencia. <strong>Por favor llama antes de ir.</strong>'
      );

      const footMetaMap = {
        "/start": "Comienza Aquí",
        "/counties": "Los 100 Condados",
        "/statewide": "Estatal NC",
        "/guides": "Guías de Acción",
        "/help/nc-dss-social-services": "DSS de NC",
        "/help/no-ssn-required": "Ayuda Sin SSN",
        "/es": "Español",
        "/about": "Acerca y Líneas de Ayuda",
      };
      document.querySelectorAll(".foot-bottom .meta a").forEach((a) => {
        if (a.dataset.enHref === undefined) a.dataset.enHref = a.getAttribute("href") || "";
        const baseHref = a.dataset.enHref;
        if (footMetaMap[baseHref]) swapText(a, footMetaMap[baseHref]);
      });

      if (backToTopBtn) {
        backToTopBtn.setAttribute("aria-label", t("backToTopAria"));
      }
    }

    /* ---------- Geo-Index Instant Boot + On-Demand County & Statewide Shards ---------- */

    function ingestGeoIndex(geo) {
      setGeneratedAt(geo.generated_at || "");
      dataState.noSsnCount = Number(geo.noSsnCount || geo.no_ssn_count || 0);

      const countiesArr = Array.isArray(geo.counties) && geo.counties.length ? geo.counties : ALL_NC_COUNTIES;
      countiesArr.forEach((c) => {
        if (c && c !== "Statewide") {
          dataState.countyNormToName.set(normText(c), c);
          dataState.countyNormToName.set(normText(c + " county"), c);
        }
      });

      const resolveCountyVal = (v) =>
        typeof v === "number" && countiesArr[v] ? countiesArr[v] : String(v || "");

      dataState.zipToCounty.clear();
      const zMap = geo.zipToCounty || {};
      for (const z in zMap) {
        if (!Object.prototype.hasOwnProperty.call(zMap, z)) continue;
        const cName = resolveCountyVal(zMap[z]);
        if (cName && cName !== "Statewide") {
          dataState.zipToCounty.set(String(z).padStart(5, "0").slice(0, 5), cName);
        }
      }

      dataState.cityToCounty.clear();
      const cityList = [];
      const seenCityNorms = new Set();
      const cMap = geo.cityToCounty || {};
      for (const key in cMap) {
        if (!Object.prototype.hasOwnProperty.call(cMap, key)) continue;
        const val = cMap[key];
        let county = "";
        let label = key;
        let total = 0;
        if (val && typeof val === "object" && !Array.isArray(val)) {
          county = resolveCountyVal(val.county);
          label = val.city || val.label || key;
          total = Number(val.total || val.count || 0);
        } else if (Array.isArray(val)) {
          county = resolveCountyVal(val[0]);
          label = val[1] || key;
          total = Number(val[2] || 0);
        } else {
          county = resolveCountyVal(val);
          label = key;
        }
        if (!county || county === "Statewide") continue;
        const kNorm = normText(key);
        const lNorm = normText(label);
        const entry = { county, city: label };
        dataState.cityToCounty.set(kNorm, entry);
        dataState.cityToCounty.set(lNorm, entry);
        if (!seenCityNorms.has(lNorm)) {
          seenCityNorms.add(lNorm);
          cityList.push({ label, county, total });
        }
      }

      const topRank = new Map();
      TOP_INITIAL_CITIES.forEach((name, idx) => topRank.set(normText(name), idx));
      cityList.sort((a, b) => {
        if (b.total !== a.total) return b.total - a.total;
        const ra = topRank.has(normText(a.label)) ? topRank.get(normText(a.label)) : 9999;
        const rb = topRank.has(normText(b.label)) ? topRank.get(normText(b.label)) : 9999;
        if (ra !== rb) return ra - rb;
        return a.label.localeCompare(b.label);
      });
      dataState.allCities = cityList;

      dataState.geoLoaded = true;
      dataState.geoLoading = false;
      dataState.geoError = null;
      populateDatalist();
      return dataState;
    }

    function loadFullFallbackData() {
      if (dataState.fullFallbackLoaded) return Promise.resolve(dataState);
      if (dataState.fallbackPromise) return dataState.fallbackPromise;
      dataState.fallbackPromise = fetch("/data.json")
        .then((res) => {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then((json) => {
          setGeneratedAt(json.generated_at || "");
          const rows = Array.isArray(json.rows) ? json.rows : hydrateColumnar(json);
          const zipCounts = new Map();
          const cityCounts = new Map();
          const swRows = [];
          let noSsnCount = 0;

          dataState.countyToRows.clear();

          for (let i = 0; i < rows.length; i++) {
            const r = rows[i];
            if (!requiresSSN(r)) noSsnCount++;
            if (r.county === "Statewide") {
              swRows.push(r);
            } else if (r.county) {
              if (!dataState.countyToRows.has(r.county)) {
                dataState.countyToRows.set(r.county, []);
              }
              dataState.countyToRows.get(r.county).push(r);
              dataState.countyNormToName.set(normText(r.county), r.county);
              dataState.countyNormToName.set(normText(r.county + " county"), r.county);

              if (r.zip) {
                const z = String(r.zip).padStart(5, "0").slice(0, 5);
                if (/^\d{5}$/.test(z)) {
                  if (!zipCounts.has(z)) zipCounts.set(z, Object.create(null));
                  const zObj = zipCounts.get(z);
                  zObj[r.county] = (zObj[r.county] || 0) + 1;
                }
              }
              if (r.city && r.city !== "Statewide") {
                const cNorm = normText(r.city);
                if (!cityCounts.has(cNorm)) {
                  cityCounts.set(cNorm, { label: r.city, counties: Object.create(null), total: 0 });
                }
                const cObj = cityCounts.get(cNorm);
                cObj.counties[r.county] = (cObj.counties[r.county] || 0) + 1;
                cObj.total++;
              }
            }
          }

          dataState.statewideRows = swRows;
          if (!dataState.noSsnCount) dataState.noSsnCount = noSsnCount;

          if (!dataState.geoLoaded) {
            zipCounts.forEach((counts, z) => {
              let bestCounty = "";
              let bestN = -1;
              Object.keys(counts).forEach((c) => {
                if (counts[c] > bestN) {
                  bestN = counts[c];
                  bestCounty = c;
                }
              });
              if (bestCounty) dataState.zipToCounty.set(z, bestCounty);
            });

            const cityList = [];
            cityCounts.forEach((entry, cNorm) => {
              let bestCounty = "";
              let bestN = -1;
              Object.keys(entry.counties).forEach((c) => {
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
            cityList.sort((a, b) => b.total - a.total);
            dataState.allCities = cityList;
            dataState.geoLoaded = true;
          }

          dataState.fullFallbackLoaded = true;
          dataState.geoLoading = false;
          dataState.geoError = null;
          dataState.fallbackPromise = null;
          populateDatalist();
          return dataState;
        })
        .catch((err) => {
          dataState.fallbackPromise = null;
          dataState.geoLoading = false;
          dataState.geoError = err && err.message ? err.message : "Fetch failed";
          throw err;
        });
      return dataState.fallbackPromise;
    }

    function ensureGeoIndexLoaded() {
      if (dataState.geoLoaded) return Promise.resolve(dataState);
      if (dataState.geoPromise) return dataState.geoPromise;
      dataState.geoLoading = true;
      dataState.geoError = null;

      if (!DATA_BASE) {
        dataState.geoPromise = loadFullFallbackData().catch((err) => {
          dataState.geoPromise = null;
          throw err;
        });
        return dataState.geoPromise;
      }

      dataState.geoPromise = fetch(`${DATA_BASE}/geo-index.json`)
        .then((res) => {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then((geo) => {
          dataState.geoPromise = null;
          return ingestGeoIndex(geo);
        })
        .catch((err) => {
          dataState.geoPromise = null;
          console.warn("geo-index.json failed, falling back to /data.json:", err);
          return loadFullFallbackData();
        });
      return dataState.geoPromise;
    }

    function loadCountyShard(county) {
      if (dataState.countyToRows.has(county)) {
        return Promise.resolve(dataState.countyToRows.get(county));
      }
      if (dataState.fullFallbackLoaded) {
        return Promise.resolve(dataState.countyToRows.get(county) || []);
      }
      if (dataState.countyPromises.has(county)) {
        return dataState.countyPromises.get(county);
      }
      if (!DATA_BASE) {
        return loadFullFallbackData().then(() => dataState.countyToRows.get(county) || []);
      }
      const url = `${DATA_BASE}/counties/${toSlug(county)}.json`;
      const p = fetch(url)
        .then((res) => {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then((payload) => {
          const rows = hydrateColumnar(payload);
          dataState.countyToRows.set(county, rows);
          dataState.countyPromises.delete(county);
          return rows;
        })
        .catch((err) => {
          dataState.countyPromises.delete(county);
          console.warn(`County shard failed (${county}), falling back to /data.json:`, err);
          return loadFullFallbackData().then(() => dataState.countyToRows.get(county) || []);
        });
      dataState.countyPromises.set(county, p);
      return p;
    }

    function loadStatewideShard() {
      if (dataState.statewideRows) return Promise.resolve(dataState.statewideRows);
      if (dataState.statewidePromise) return dataState.statewidePromise;
      if (!DATA_BASE) {
        return loadFullFallbackData().then(() => dataState.statewideRows || []);
      }
      dataState.statewidePromise = fetch(`${DATA_BASE}/statewide.json`)
        .then((res) => {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then((payload) => {
          const rows = hydrateColumnar(payload).filter((r) => r.county === "Statewide");
          dataState.statewideRows = rows;
          dataState.statewidePromise = null;
          return rows;
        })
        .catch((err) => {
          dataState.statewidePromise = null;
          console.warn("Statewide shard failed, falling back to /data.json:", err);
          return loadFullFallbackData().then(() => dataState.statewideRows || []);
        });
      return dataState.statewidePromise;
    }

    function ensureCountyDataLoaded(county) {
      return Promise.all([loadCountyShard(county), loadStatewideShard()]);
    }

    function rankRow(r, boostCityNorm, boostZip) {
      let score = 0;
      if (boostZip && r.zip && String(r.zip).padStart(5, "0").slice(0, 5) === boostZip) score += 8;
      if (boostCityNorm && r.city && normText(r.city) === boostCityNorm) score += 5;
      if (isVerified(r)) score += 4;
      const hasPhone = Boolean(telHref(r.phone));
      const hasWeb = Boolean(ensureProtocol(r.website));
      if (hasPhone) score += 3;
      if (hasWeb) score += 2;
      if (r.address) score += 2;
      if (r.schedule) score += 1;
      if (flagFor(r.notes, !hasPhone && !hasWeb)) score -= 6;
      return score;
    }

    function resolvePlace(raw) {
      const trimmed = (raw || "").trim();
      if (!trimmed) return null;

      // 1. 5-digit NC ZIP code
      const zipMatch = trimmed.match(/\b(\d{5})\b/);
      if (zipMatch) {
        const z = zipMatch[1];
        if (dataState.zipToCounty.has(z)) {
          return { county: dataState.zipToCounty.get(z), matchLabel: "ZIP " + z, zip: z, cityNorm: "" };
        }
        const zNum = parseInt(z, 10);
        if (zNum >= 27000 && zNum <= 28999 && dataState.zipToCounty.size > 0) {
          const prefix = z.slice(0, 3);
          let nearestCounty = "";
          let bestDist = 40;
          dataState.zipToCounty.forEach((county, keyZip) => {
            if (keyZip.slice(0, 3) === prefix) {
              const dist = Math.abs(parseInt(keyZip, 10) - zNum);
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
      const cleaned = normText(trimmed)
        .replace(/,\s*nc\b/g, "")
        .replace(/\s+nc$/g, "")
        .replace(/^condado de\s+/g, "")
        .trim();
      const withoutCounty = cleaned.replace(/\s+county$/g, "").trim();

      // 2. Exact County match
      if (dataState.countyNormToName.has(cleaned)) {
        const cn = dataState.countyNormToName.get(cleaned);
        return { county: cn, matchLabel: cn + " County", zip: "", cityNorm: "" };
      }
      if (dataState.countyNormToName.has(withoutCounty)) {
        const cn2 = dataState.countyNormToName.get(withoutCounty);
        return { county: cn2, matchLabel: cn2 + " County", zip: "", cityNorm: "" };
      }

      // 3. Exact City match
      if (dataState.cityToCounty.has(cleaned)) {
        const cityHit = dataState.cityToCounty.get(cleaned);
        return { county: cityHit.county, matchLabel: cityHit.city + ", NC", zip: "", cityNorm: cleaned };
      }
      if (dataState.cityToCounty.has(withoutCounty)) {
        const cityHit2 = dataState.cityToCounty.get(withoutCounty);
        return { county: cityHit2.county, matchLabel: cityHit2.city + ", NC", zip: "", cityNorm: withoutCounty };
      }

      // 4. Prefix match on County, then City (minimum 3 chars)
      if (withoutCounty.length >= 3) {
        for (let i = 0; i < ALL_NC_COUNTIES.length; i++) {
          if (normText(ALL_NC_COUNTIES[i]).indexOf(withoutCounty) === 0) {
            return { county: ALL_NC_COUNTIES[i], matchLabel: ALL_NC_COUNTIES[i] + " County", zip: "", cityNorm: "" };
          }
        }
        for (let j = 0; j < dataState.allCities.length; j++) {
          const ci = dataState.allCities[j];
          if (normText(ci.label).indexOf(withoutCounty) === 0) {
            return { county: ci.county, matchLabel: ci.label + ", NC", zip: "", cityNorm: normText(ci.label) };
          }
        }
      }

      return null;
    }

    function populateDatalist() {
      const dl = document.getElementById("triagePlaceList");
      if (!dl) return;
      const opts = [];
      for (let i = 0; i < ALL_NC_COUNTIES.length; i++) {
        opts.push('<option value="' + escapeHtml(ALL_NC_COUNTIES[i]) + ' County"></option>');
      }
      if (dataState.geoLoaded && dataState.allCities.length) {
        for (let j = 0; j < dataState.allCities.length; j++) {
          const c = dataState.allCities[j];
          opts.push('<option value="' + escapeHtml(c.label) + ', NC"></option>');
        }
      } else {
        for (let k = 0; k < TOP_INITIAL_CITIES.length; k++) {
          opts.push('<option value="' + escapeHtml(TOP_INITIAL_CITIES[k]) + ', NC"></option>');
        }
      }
      dl.innerHTML = opts.join("");
    }

    function selectLocalRowsForNeed(needObj, county, noSsnOnly, boostCityNorm, boostZip, usedIds) {
      const pool = dataState.countyToRows.get(county) || [];
      const bucketSet = new Set(needObj.buckets);
      const filtered = pool.filter((r) => {
        if (usedIds.has(r.id)) return false;
        if (noSsnOnly && requiresSSN(r)) return false;
        if (needObj.id === "tax") {
          if (r.bucket === "Tax & Financial Help") return true;
          const txt = normText([r.agency, r.program, r.eligibility].filter(Boolean).join(" "));
          return /\bvita\b|tax|financial|community action|emergency assistance|work first/.test(txt);
        }
        return bucketSet.has(r.bucket || "Other");
      });

      const scored = filtered.map((r) => {
        let s = rankRow(r, boostCityNorm, boostZip);
        if (needObj.id === "tax" && r.bucket === "Tax & Financial Help") s += 6;
        return { r, s };
      });
      scored.sort((a, b) => b.s - a.s);
      const ranked = scored.map((x) => x.r);

      // Diversity pick for multi-bucket needs (family, goods)
      let chosen = [];
      if (needObj.buckets.length > 1 && ranked.length > 4) {
        const seenBuckets = Object.create(null);
        for (let i = 0; i < ranked.length && chosen.length < 4; i++) {
          const b = ranked[i].bucket || "Other";
          if (!seenBuckets[b]) {
            seenBuckets[b] = 1;
            chosen.push(ranked[i]);
          }
        }
        for (let j = 0; j < ranked.length && chosen.length < 4; j++) {
          if (chosen.indexOf(ranked[j]) === -1) chosen.push(ranked[j]);
        }
      } else {
        chosen = ranked.slice(0, 4);
      }

      let isStatewideFallback = false;
      if (chosen.length === 0 && Array.isArray(dataState.statewideRows)) {
        const swFiltered = dataState.statewideRows.filter((r) => {
          if (usedIds.has(r.id)) return false;
          if (noSsnOnly && requiresSSN(r)) return false;
          return bucketSet.has(r.bucket || "Other");
        });
        const swScored = swFiltered.map((r) => ({ r, s: rankRow(r, "", "") }));
        swScored.sort((a, b) => b.s - a.s);
        chosen = swScored.slice(0, 3).map((x) => x.r);
        isStatewideFallback = chosen.length > 0;
      }

      chosen.forEach((r) => usedIds.add(r.id));
      return { rows: chosen, totalLocal: ranked.length, isStatewideFallback };
    }

    function renderAgencyCard(r) {
      const idEsc = escapeHtml(r.id);
      const displayName = formatAgencyName(r.agency);
      const tel = telHref(r.phone);
      const map = mapsHref(r.address, r.city, r.zip);
      const web = ensureProtocol(r.website);
      const noContact = !tel && !web;
      const flag = flagFor(r.notes, noContact);
      const needsSsn = requiresSSN(r);
      const isSw = r.county === "Statewide";
      const isFresh = isVerified(r) && !flag;
      const isSaved = savedIds.has(r.id);
      const meta = CATEGORY_META[r.bucket] || { tone: "blue" };

      const badges = [
        '<span class="badge" data-tone="' + meta.tone + '">' + escapeHtml(catLabel(r.bucket, state.lang)) + "</span>",
      ];
      if (needsSsn) badges.push('<span class="badge badge-ssn">' + escapeHtml(t("ssnBadge")) + "</span>");
      if (isSw) badges.push('<span class="badge badge-statewide">' + escapeHtml(t("statewideBadge")) + "</span>");
      if (isFresh) badges.push('<span class="badge badge-verified">' + escapeHtml(t("verifiedBadge")) + "</span>");
      if (r.program && r.program !== r.bucket) badges.push('<span class="badge badge-prog">' + escapeHtml(r.program) + "</span>");

      const locParts = [r.address, r.city && r.city !== "Statewide" ? r.city : null, r.zip ? String(r.zip) : null].filter(Boolean);
      const loc = isSw && !r.address
        ? (state.lang === "es" ? "Disponible en los 100 condados de NC" : "Serves all 100 NC counties")
        : (locParts.length ? escapeHtml(locParts.join(", ")) : escapeHtml(t("addrMissing")));

      const elig = cleanField(r.eligibility);
      const docs = cleanField(r.documents);
      const apply = cleanField(r.apply);

      const rowsHtml = [];
      if (r.schedule) {
        rowsHtml.push('<div class="row"><span class="row-text">' + escapeHtml(r.schedule) + "</span></div>");
      }
      if (elig) {
        rowsHtml.push('<div class="row"><span class="row-text"><strong>' + escapeHtml(t("whoLabel")) + "</strong> " + escapeHtml(elig) + "</span></div>");
      }
      if (docs) {
        rowsHtml.push('<div class="row"><span class="row-text"><strong>' + escapeHtml(t("bringLabel")) + "</strong> " + escapeHtml(docs) + "</span></div>");
      }
      if (apply) {
        rowsHtml.push('<div class="row"><span class="row-text"><strong>' + escapeHtml(t("howLabel")) + "</strong> " + escapeHtml(apply) + "</span></div>");
      }

      const ctas = [];
      if (tel) {
        ctas.push('<a class="cta" href="' + escapeHtml(tel) + '">' + escapeHtml(t("callLabel")) + " " + escapeHtml(r.phone) + "</a>");
      } else {
        ctas.push('<a class="cta" href="tel:211">' + escapeHtml(t("callLabel")) + " 2-1-1</a>");
      }
      if (map) {
        ctas.push('<a class="cta alt" href="' + escapeHtml(map) + '" data-action="directions" target="_blank" rel="noopener">' + escapeHtml(t("directionsLabel")) + "</a>");
      }
      if (web) {
        ctas.push('<a class="cta alt" href="' + escapeHtml(web) + '" target="_blank" rel="noopener">' + escapeHtml(t("websiteLabel")) + "</a>");
      }
      ctas.push(
        '<button type="button" class="cta alt triage-save-btn' + (isSaved ? " is-saved" : "") + '" data-save-id="' + idEsc + '" aria-pressed="' + (isSaved ? "true" : "false") + '">' +
        escapeHtml(isSaved ? t("savedLabel") : t("saveLabel")) +
        "</button>"
      );

      return (
        '<article class="card"' +
        (flag ? ' data-flag="' + flag + '"' : "") +
        (needsSsn ? ' data-ssn="true"' : "") +
        ' data-listing-id="' + idEsc + '"' +
        (r.county ? ' data-county="' + escapeHtml(r.county) + '"' : "") +
        (r.city ? ' data-city="' + escapeHtml(r.city) + '"' : "") +
        ' data-bucket="' + escapeHtml(r.bucket || "Other") + '">' +
        '<header class="card-head">' +
        '<div class="card-top-row"><div class="card-badges">' + badges.join("") + "</div></div>" +
        '<h5 class="card-name">' + escapeHtml(displayName) + "</h5>" +
        '<div class="card-loc"><span class="card-loc-text"><span>' + loc + "</span></span></div>" +
        "</header>" +
        (rowsHtml.length ? '<div class="card-rows">' + rowsHtml.join("") + "</div>" : "") +
        '<div class="cta-row">' + ctas.join("") + "</div>" +
        "</article>"
      );
    }

    function renderCrisisBar(needsSet, qualSet) {
      const show = needsSet.has("shelter") || needsSet.has("mental") || needsSet.has("rent");
      if (!show) return "";
      const es = state.lang === "es";
      const items = [];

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
        items.map((it) =>
          '<div class="hotline-card' + (it.urgent ? " hotline-urgent" : "") + '">' +
          '<span class="hotline-label">' + escapeHtml(it.label) + "</span>" +
          '<a class="hotline-num" href="' + escapeHtml(it.href) + '">' + escapeHtml(it.num) + "</a>" +
          "<p>" + escapeHtml(it.desc) + "</p>" +
          "</div>"
        ).join("") +
        "</div></section>"
      );
    }

    function renderPlanForResolved(resolved, scrollIntoView, focusHeading) {
      const resultsContainer = root.querySelector(".triage-results");
      if (!resultsContainer) return;

      const county = resolved.county;
      const countySlug = slugify(county);
      const flyerUrl = "/flyer/" + countySlug + "-county-nc";
      const countyPageUrl = "/county/" + countySlug + "-county-nc";
      const shortlistUrl = state.lang === "es" ? "/?lang=es&saved=1" : "/?saved=1";
      const noSsnOnly = state.qualifiers.has("noSsn");

      const programs = matchStatewidePrograms(state.selectedNeeds, state.qualifiers, state.lang, dataState.noSsnCount);
      const usedIds = new Set();
      const localSections = [];
      const allDisplayedIds = [];
      const plainLines = [];
      const es = state.lang === "es";

      plainLines.push(
        (es ? "Plan de Acción de NC Resources — Condado de " : "NC Resources Action Plan — ") +
        county + (es ? "" : " County, NC")
      );
      plainLines.push("nc-resources.org/start · 24/7 Referrals: 2-1-1 · Crisis: 988 · Emergency: 911");
      plainLines.push("");

      if (programs.length) {
        plainLines.push(t("statewideHeading") + ":");
        programs.forEach((p) => {
          plainLines.push("- " + p.title + (p.primaryUrl ? " (" + p.primaryUrl.replace(/^tel:/, "") + ")" : ""));
        });
        plainLines.push("");
      }

      NEEDS.forEach((needObj) => {
        if (!state.selectedNeeds.has(needObj.id)) return;
        const res = selectLocalRowsForNeed(needObj, county, noSsnOnly, resolved.cityNorm, resolved.zip, usedIds);
        res.rows.forEach((r) => allDisplayedIds.push(r.id));
        localSections.push({ need: needObj, data: res });

        plainLines.push((es ? needObj.es : needObj.en) + ":");
        res.rows.forEach((r) => {
          let line = "- " + formatAgencyName(r.agency);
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

      const today = new Date().toLocaleDateString(es ? "es-US" : "en-US", {
        year: "numeric", month: "short", day: "numeric",
      });
      const countyHeading = es
        ? t("localHeadingPrefix") + " " + county
        : t("localHeadingPrefix") + " " + county + " County";
      const flyerBtnLabel = es
        ? t("flyerBtnPrefix") + " " + county
        : t("flyerBtnPrefix") + " " + county + " " + t("flyerBtnSuffix");

      const html = [];

      html.push(
        '<div class="print-header" aria-hidden="true">' +
        "<h2>NC Resources — " + escapeHtml(county) + (es ? " (Plan de Acción)" : " County Action Plan") + "</h2>" +
        "<p>nc-resources.org/start · " + escapeHtml(today) + " · 2-1-1 · 988 · 911</p>" +
        "</div>"
      );

      html.push(
        '<div class="triage-toolbar">' +
        '<div class="triage-toolbar-meta">' +
        '<strong id="triagePlanHeading" tabindex="-1">' + escapeHtml(es ? "Condado de " + county : county + " County, NC") + "</strong>" +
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
        programs.forEach((p) => {
          const links = [];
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

      localSections.forEach((sec) => {
        const needLabel = es ? sec.need.es : sec.need.en;
        const deepParams = new URLSearchParams();
        deepParams.set("place", "county");
        deepParams.set("county", county);
        deepParams.set("need", sec.need.primaryBucket);
        if (es) deepParams.set("lang", "es");
        if (noSsnOnly) deepParams.set("nossn", "1");
        const deepHref = "/?" + deepParams.toString();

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

      const statusMsg = es
        ? `Plan de acción listo para el Condado de ${county}: ${programs.length} programas estatales y ${allDisplayedIds.length} agencias locales.`
        : `Action plan ready for ${county} County: ${programs.length} statewide programs and ${allDisplayedIds.length} local agencies.`;
      announceStatus(statusMsg);

      track("triage_plan_generated", {
        county,
        needs: Array.from(state.selectedNeeds).join(","),
        qualifiers: Array.from(state.qualifiers).join(","),
        local_count: allDisplayedIds.length,
        program_count: programs.length,
        ui_language: state.lang,
      });

      if (focusHeading) {
        const heading = document.getElementById("triagePlanHeading");
        if (heading) heading.focus({ preventScroll: Boolean(scrollIntoView) });
      }
      if (scrollIntoView) {
        resultsContainer.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    function renderResults(scrollIntoView, focusTarget) {
      const resultsContainer = root.querySelector(".triage-results");
      if (!resultsContainer) return;

      if (!state.hasSubmitted) {
        resultsContainer.innerHTML = "";
        resultsContainer.classList.add("is-hidden");
        return;
      }

      const token = ++activeSubmitToken;
      resultsContainer.classList.remove("is-hidden");

      const showErrorBox = (title, body, allowRetry) => {
        resultsContainer.innerHTML =
          '<div class="triage-empty" tabindex="-1" role="alert">' +
          "<p><strong>" + escapeHtml(title) + "</strong></p>" +
          (body ? "<p>" + escapeHtml(body) + "</p>" : "") +
          (allowRetry ? '<p><button type="button" class="tool-btn tool-btn-primary" data-triage-retry="1">' + escapeHtml(t("retryBtn")) + "</button></p>" : "") +
          "</div>";
        announceStatus(title);
        if (focusTarget) {
          const box = resultsContainer.querySelector(".triage-empty");
          if (box) box.focus();
        }
      };

      const runWithGeo = () => {
        if (token !== activeSubmitToken) return;
        const resolved = resolvePlace(state.placeInput);
        if (!resolved) {
          showErrorBox(t("needPlaceError"), "", false);
          return;
        }
        if (state.selectedNeeds.size === 0) {
          showErrorBox(t("needChoiceError"), "", false);
          return;
        }

        const hasCounty = dataState.countyToRows.has(resolved.county);
        const hasSw = Array.isArray(dataState.statewideRows);
        if (hasCounty && hasSw) {
          renderPlanForResolved(resolved, scrollIntoView, focusTarget);
          return;
        }

        resultsContainer.innerHTML = '<div class="triage-empty"><p><strong>' + escapeHtml(t("loadingCounty")) + "</strong></p></div>";
        announceStatus(t("loadingCounty"));
        ensureCountyDataLoaded(resolved.county)
          .then(() => {
            if (token !== activeSubmitToken) return;
            renderPlanForResolved(resolved, scrollIntoView, focusTarget);
          })
          .catch(() => {
            if (token !== activeSubmitToken) return;
            showErrorBox(t("loadFailTitle"), t("loadFailBody"), true);
          });
      };

      if (!dataState.geoLoaded) {
        resultsContainer.innerHTML = '<div class="triage-empty"><p><strong>' + escapeHtml(t("loadingData")) + "</strong></p></div>";
        announceStatus(t("loadingData"));
        ensureGeoIndexLoaded()
          .then(runWithGeo)
          .catch(() => {
            if (token !== activeSubmitToken) return;
            showErrorBox(t("loadFailTitle"), t("loadFailBody"), true);
          });
        return;
      }

      runWithGeo();
    }

    function renderShell(focusSelector) {
      const es = state.lang === "es";
      applyPageChromeTranslations();

      const needChipsHtml = NEEDS.map((n) => {
        const active = state.selectedNeeds.has(n.id);
        return (
          '<button type="button" class="triage-chip' + (active ? " is-active" : "") + '" data-need-id="' + n.id + '" aria-pressed="' + (active ? "true" : "false") + '">' +
          escapeHtml(es ? n.es : n.en) +
          "</button>"
        );
      }).join("");

      const qualChipsHtml = QUALIFIERS.map((q) => {
        const active = state.qualifiers.has(q.id);
        return (
          '<button type="button" class="triage-chip' + (active ? " is-active" : "") + '" data-qual-id="' + q.id + '" aria-pressed="' + (active ? "true" : "false") + '">' +
          escapeHtml(es ? q.es : q.en) +
          "</button>"
        );
      }).join("");

      root.innerHTML =
        '<div class="triage-shell">' +
        '<div id="triageLiveStatus" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></div>' +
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

        '<div class="triage-results is-hidden"></div>' +
        "</div>";

      populateDatalist();
      if (state.hasSubmitted) {
        renderResults(false, false);
      }
      if (focusSelector) {
        const el = root.querySelector(focusSelector);
        if (el) el.focus();
      }
    }

    function maybeLiveUpdate() {
      if (!state.hasSubmitted) {
        if (dataState.geoLoaded && state.selectedNeeds.size > 0 && resolvePlace(state.placeInput)) {
          state.hasSubmitted = true;
          renderResults(false, false);
        }
        return;
      }
      renderResults(false, false);
    }

    function syncShortlistUi() {
      root.querySelectorAll(".triage-save-btn[data-save-id]").forEach((btn) => {
        const id = Number(btn.getAttribute("data-save-id"));
        const saved = savedIds.has(id);
        btn.classList.toggle("is-saved", saved);
        btn.setAttribute("aria-pressed", saved ? "true" : "false");
        btn.textContent = saved ? t("savedLabel") : t("saveLabel");
      });
      root.querySelectorAll("[data-triage-saved-count]").forEach((el) => {
        el.textContent = String(savedIds.size);
      });
    }

    function copyPlanText(text) {
      const onOk = () => showToast(t("copiedPlanToast"));
      const onFail = () => showToast(t("copyFailToast"));
      if (navigator.share) {
        navigator.share({ title: state.lang === "es" ? "Plan de Acción de NC Resources" : "NC Resources Action Plan", text }).catch((err) => {
          if (err && err.name === "AbortError") return;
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
        });
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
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

    let inputDebounce = null;
    root.addEventListener("input", (e) => {
      if (!e.target || e.target.id !== "triagePlaceInput") return;
      state.placeInput = e.target.value;
      clearTimeout(inputDebounce);
      inputDebounce = setTimeout(() => {
        if (state.placeInput.trim().length >= 3) {
          ensureGeoIndexLoaded().then(() => maybeLiveUpdate()).catch(() => {});
        } else if (state.hasSubmitted) {
          renderResults(false, false);
        }
      }, 240);
    });

    root.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target && e.target.id === "triagePlaceInput") {
        e.preventDefault();
        state.placeInput = e.target.value;
        state.hasSubmitted = true;
        renderResults(true, true);
      }
    });

    root.addEventListener("click", (e) => {
      const target = e.target;
      if (!target || !target.closest) return;

      const langBtn = target.closest("[data-triage-lang]");
      if (langBtn) {
        const nextLang = langBtn.getAttribute("data-triage-lang");
        if (nextLang && nextLang !== state.lang) {
          state.lang = nextLang;
          try {
            const u = new URL(window.location.href);
            if (nextLang === "es") u.searchParams.set("lang", "es");
            else u.searchParams.delete("lang");
            history.replaceState(null, "", u.pathname + u.search + u.hash);
          } catch {
            // ignore URL update issues
          }
          track("language_switch", { ui_language: nextLang });
          renderShell('[data-triage-lang="' + nextLang + '"]');
        }
        return;
      }

      const needBtn = target.closest("[data-need-id]");
      if (needBtn) {
        const nid = needBtn.getAttribute("data-need-id");
        if (state.selectedNeeds.has(nid)) {
          state.selectedNeeds.delete(nid);
        } else if (state.selectedNeeds.size >= 3) {
          showToast(t("maxNeedsToast"));
          return;
        } else {
          state.selectedNeeds.add(nid);
        }
        const on = state.selectedNeeds.has(nid);
        needBtn.classList.toggle("is-active", on);
        needBtn.setAttribute("aria-pressed", on ? "true" : "false");
        maybeLiveUpdate();
        return;
      }

      const qualBtn = target.closest("[data-qual-id]");
      if (qualBtn) {
        const qid = qualBtn.getAttribute("data-qual-id");
        if (state.qualifiers.has(qid)) {
          state.qualifiers.delete(qid);
        } else {
          state.qualifiers.add(qid);
        }
        const qOn = state.qualifiers.has(qid);
        qualBtn.classList.toggle("is-active", qOn);
        qualBtn.setAttribute("aria-pressed", qOn ? "true" : "false");
        maybeLiveUpdate();
        return;
      }

      if (target.closest("[data-triage-submit]") || target.closest("[data-triage-retry]")) {
        const inp = root.querySelector("#triagePlaceInput");
        if (inp) state.placeInput = inp.value;
        state.hasSubmitted = true;
        renderResults(true, true);
        return;
      }

      if (target.closest("[data-triage-reset]")) {
        state.placeInput = "";
        state.selectedNeeds.clear();
        state.qualifiers.clear();
        state.hasSubmitted = false;
        state.lastRenderedIds = [];
        state.lastPlanText = "";
        renderShell("#triagePlaceInput");
        announceStatus(t("resetAnnounce"));
        return;
      }

      if (target.closest("[data-triage-save-all]")) {
        if (!state.lastRenderedIds.length) return;
        state.lastRenderedIds.forEach((id) => {
          const n = Number(id);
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
        copyPlanText(state.lastPlanText);
        return;
      }

      if (target.closest("[data-triage-print]")) {
        track("print_list", { page_type: "triage" });
        window.print();
        return;
      }

      const saveBtn = target.closest(".triage-save-btn");
      if (saveBtn) {
        const id = Number(saveBtn.getAttribute("data-save-id"));
        if (!id) return;
        const willSave = !savedIds.has(id);
        if (willSave) {
          savedIds.add(id);
          showToast(t("savedToast"));
        } else {
          savedIds.delete(id);
          showToast(t("removedToast"));
        }
        persistSavedIds(savedIds);
        syncShortlistUi();
        const card = saveBtn.closest(".card");
        track("resource_save", {
          action: willSave ? "save" : "remove",
          listing_id: String(id),
          county: card && card.dataset.county ? card.dataset.county : undefined,
          help_category: card && card.dataset.bucket ? card.dataset.bucket : undefined,
        });
      }
    });

    window.addEventListener("storage", (e) => {
      if (e.key !== SAVED_STORAGE_KEY) return;
      savedIds = loadSavedIds();
      syncShortlistUi();
    });

    renderShell();

    // Instant boot: fetch tiny geo-index.json immediately (fallback to /data.json if needed)
    ensureGeoIndexLoaded()
      .then(() => {
        if (state.placeInput && state.selectedNeeds.size > 0) {
          state.hasSubmitted = true;
          renderResults(false, false);
        }
      })
      .catch(() => {
        if (state.placeInput && state.selectedNeeds.size > 0) {
          state.hasSubmitted = true;
          renderResults(false, false);
        }
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
