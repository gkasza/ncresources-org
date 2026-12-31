#!/usr/bin/env node
/**
 * NC Resources — Static SEO Landing Page, Homepage Pre-render, Sitemap & llms.txt Generator
 * Pure Node.js (zero dependencies). Reads data.json and generates:
 *   - index.html (with pre-rendered discovery grids, county/city/category links, FAQ, strict CSP GA4)
 *   - es.html (/es Spanish-language hub with hreflang)
 *   - counties.html (/counties A-Z index of all 100 NC counties)
 *   - statewide.html (/statewide all 112 statewide NC assistance programs)
 *   - help/<slug>.html (all 14 help category hubs)
 *   - county/<slug>-county-nc.html (all 100 North Carolina counties)
 *   - city/<slug>-nc.html (top NC cities)
 *   - sitemap.xml (every canonical URL with lastmod)
 *   - llms.txt (AI search discovery summary)
 *
 * Run after refreshing data.json: `node scripts/build-seo.mjs`
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ES_CAT_META, NC_GUIDES } from "./seo-content.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SITE = "https://nc-resources.org";
const CSS_VER = "10";
const JS_VER = "11";
const ANALYTICS_VER = "2";
const SEO_JS_VER = "2";
const GSC_VERIFY = "Ak2MZXGIXGXtaczBUWDLOtoFcAA9dsrB1IQz242LZCw";

const data = JSON.parse(fs.readFileSync(path.join(ROOT, "data.json"), "utf8"));
const generatedAt = data.generated_at || new Date().toISOString().slice(0, 10);
const totalListings = data.total || data.rows.length;
const totalCities = data.facets.cities.filter((c) => c !== "Statewide").length;
const totalBuckets = data.facets.buckets.length;
const allCounties = data.facets.counties.filter((c) => c && c !== "Statewide").sort();

const SSN_RE = /social security\s*(card|cards|number|numbers|num|#|information|info)|\bssn\b|\bssns\b|ss\s*card|ss#|social security or medicard/i;
const SHORT_CODES = new Set(["211", "311", "411", "511", "611", "711", "811", "911", "988"]);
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
  clock: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>',
  doc: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
  verifiedCheck: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
  ssnCheck: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
  search: '<svg class="search-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
  print: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/></svg>',
};

const CATEGORIES = [
  {
    bucket: "Food & Meals",
    slug: "food-and-meals",
    icon: "food",
    tone: "amber",
    title: "Free Food Pantries, Food Banks & Meals in North Carolina",
    shortTitle: "Food & Meals",
    esTitle: "Comida y Despensas",
    desc: "Food pantries, hot meals, mobile markets & groceries",
    esDesc: "Despensas de alimentos, comidas calientes y mercados móviles",
    seoIntro: "Find free groceries, local food pantries, mobile food markets, hot community meals, and SNAP / Food & Nutrition Services offices across all 100 North Carolina counties.",
    faqs: [
      {
        q: "Where can I get free groceries today in North Carolina?",
        a: "Browse your county below for walk-in food pantries, church food closets, and mobile markets, or dial 2-1-1 for same-day pantry referrals. Most local pantries serve residents with no Social Security number required — call ahead to confirm hours."
      },
      {
        q: "How do I apply for SNAP (food stamps) in North Carolina?",
        a: "Apply online anytime through NC ePASS (epass.nc.gov) or in person at your local county Department of Social Services (DSS) office. Families with children under 5 or pregnant mothers can also apply for WIC at their county health department."
      }
    ]
  },
  {
    bucket: "Rent / Housing Assistance",
    slug: "rent-and-housing",
    icon: "housing",
    tone: "blue",
    title: "Rent & Housing Assistance Programs in North Carolina",
    shortTitle: "Rent / Housing Assistance",
    esTitle: "Alquiler y Vivienda",
    desc: "Rent help, housing authorities, foreclosure & home repair",
    esDesc: "Ayuda con alquiler, autoridades de vivienda y reparación",
    seoIntro: "Find emergency rent assistance, deposit help, local housing authorities (Section 8 / public housing), foreclosure prevention, and weatherization / home repair programs across North Carolina.",
    faqs: [
      {
        q: "Where can I get emergency rent assistance in North Carolina?",
        a: "Local Community Action Agencies, Salvation Army offices, St. Vincent de Paul conferences, county crisis ministries, and DSS emergency funds offer rent and eviction-prevention grants. Call 2-1-1 for currently funded agencies in your county."
      },
      {
        q: "How do I apply for subsidized housing or Section 8 in NC?",
        a: "Contact your local city or county Housing Authority listed in your county directory. Each housing authority maintains its own waitlist for Housing Choice Vouchers (Section 8) and public housing."
      }
    ]
  },
  {
    bucket: "Shelter",
    slug: "emergency-shelter",
    icon: "shelter",
    tone: "indigo",
    title: "Emergency Homeless Shelters in North Carolina",
    shortTitle: "Shelter",
    esTitle: "Refugio de Emergencia",
    desc: "Emergency family & adult shelters, transitional housing",
    esDesc: "Refugios familiares y de emergencia, vivienda transicional",
    seoIntro: "Find emergency overnight shelters, family shelters, women's and men's shelters, transitional housing, and coordinated entry intake numbers across North Carolina.",
    faqs: [
      {
        q: "How do I find an open shelter bed tonight in North Carolina?",
        a: "Dial 2-1-1 right now (24/7, free, confidential) or contact your county's Coordinated Entry homelessness helpline. Always call a shelter before traveling to confirm intake hours and bed availability."
      },
      {
        q: "Are there confidential emergency shelters for domestic violence survivors in NC?",
        a: "Yes. Call the 24/7 National Domestic Violence Hotline at 1-800-799-7233 or visit nccadv.org to reach a confidential local domestic violence shelter serving your NC county."
      }
    ]
  },
  {
    bucket: "Utilities",
    slug: "utilities",
    icon: "utilities",
    tone: "amber",
    title: "Electric, Gas & Water Utility Bill Help in North Carolina",
    shortTitle: "Utilities",
    esTitle: "Luz, Gas y Agua",
    desc: "Electric, gas, water bills, Lifeline & weatherization",
    esDesc: "Facturas de electricidad, gas, agua, Lifeline y climatización",
    seoIntro: "Find emergency electric, gas, propane, and water bill payment help, Crisis Intervention Program (CIP), LIEAP heating assistance, Lifeline phone/internet discounts, and home weatherization across NC.",
    faqs: [
      {
        q: "How do I get help paying an electric or heating bill in North Carolina?",
        a: "North Carolina offers two major statewide programs through county DSS and NC ePASS (epass.nc.gov): the Crisis Intervention Program (CIP) year-round for heating/cooling shutoff notices, and LIEAP (Low Income Energy Assistance Program) during winter months."
      },
      {
        q: "What if I have a utility disconnect notice right now?",
        a: "Contact your county Department of Social Services (DSS) about CIP crisis funds, call your utility provider to request a payment extension, and check local crisis ministries and Salvation Army offices in your county directory below."
      }
    ]
  },
  {
    bucket: "Healthcare / Medicaid",
    slug: "healthcare-and-medicaid",
    icon: "health",
    tone: "pine",
    title: "Free Medical Clinics, Dental Care & Medicaid in North Carolina",
    shortTitle: "Healthcare / Medicaid",
    esTitle: "Salud, Dental y Medicaid",
    desc: "Free clinics, county health/WIC, dental & free pharmacy",
    esDesc: "Clínicas gratuitas, salud del condado, dental y farmacia",
    seoIntro: "Find free and sliding-scale medical clinics, community health centers (FQHCs), county health departments, free or low-cost dental clinics, NC MedAssist free prescriptions, and NC Medicaid enrollment across all 100 NC counties.",
    faqs: [
      {
        q: "Where can uninsured North Carolina residents get free medical or dental care?",
        a: "North Carolina has free charitable clinics (NCAFCC), Federally Qualified Health Centers with sliding-fee discounts based on income, county public health departments, and UNC/ECU low-cost dental clinics. Use your county page below to find clinics near you."
      },
      {
        q: "How can I get free prescription medication in North Carolina?",
        a: "NC MedAssist (1-866-331-1348) provides free mail-order prescription medicine to eligible uninsured North Carolina residents statewide, plus regular mobile free OTC medicine giveaways."
      }
    ]
  },
  {
    bucket: "Mental Health & Crisis",
    slug: "mental-health-and-crisis",
    icon: "crisis",
    tone: "crimson",
    title: "Free Mental Health, Crisis Support & Domestic Violence Help in NC",
    shortTitle: "Mental Health & Crisis",
    esTitle: "Salud Mental y Crisis",
    desc: "988, 24/7 domestic violence shelters, peer & veteran lines",
    esDesc: "988, refugios de violencia doméstica 24/7 y líneas de apoyo",
    seoIntro: "Find 24/7 crisis lines, mobile crisis teams, low-cost counseling, substance use recovery programs, domestic violence shelters, peer support warmlines, and veterans crisis help across North Carolina.",
    faqs: [
      {
        q: "Who can I call for a free 24/7 mental health crisis in North Carolina?",
        a: "Call or text 988 anytime (Veterans press 1, Español press 2) for free, confidential 24/7 crisis support. For non-clinical peer support, call the NC Peer Warmline 24/7 at 1-855-733-7762."
      },
      {
        q: "How do I get low-cost mental health care without insurance in NC?",
        a: "North Carolina's regional behavioral health LME/MCOs (Alliance Health, Trillium, Vaya Health, Partners Health Management) and local Behavioral Health Urgent Care centers offer crisis and ongoing care for uninsured residents."
      }
    ]
  },
  {
    bucket: "Childcare & Family Support",
    slug: "childcare-and-family",
    icon: "family",
    tone: "pine",
    title: "Childcare, WIC, SNAP & Family Support in North Carolina",
    shortTitle: "Childcare & Family Support",
    esTitle: "Cuidado Infantil y Familia",
    desc: "County DSS, WIC, NC Pre-K, Smart Start, SUN Bucks & jobs",
    esDesc: "DSS del condado, WIC, NC Pre-K, Smart Start y empleo",
    seoIntro: "Find county DSS offices, childcare subsidies, Smart Start partnerships, NC Pre-K, Head Start, WIC nutrition offices, summer food (SUN Bucks), and free job training via NCWorks across North Carolina.",
    faqs: [
      {
        q: "How do I apply for childcare assistance in North Carolina?",
        a: "Apply for NC Subsidized Child Care Assistance through your county Department of Social Services (DSS) or local Smart Start Partnership for Children. Families with 4-year-olds can also apply for free NC Pre-K."
      },
      {
        q: "How do I apply for WIC in North Carolina?",
        a: "Contact your county public health department's WIC office listed in your county directory below. WIC provides free nutritious food, infant formula, and breastfeeding support for pregnant women, new mothers, and children under age 5."
      }
    ]
  },
  {
    bucket: "Diapers & Baby Supplies",
    slug: "diapers-and-baby-supplies",
    icon: "baby",
    tone: "plum",
    title: "Free Diaper Banks, Formula & Baby Supplies in North Carolina",
    shortTitle: "Diapers & Baby Supplies",
    esTitle: "Pañales y Artículos de Bebé",
    desc: "Diaper banks, wipes, formula & infant essentials",
    esDesc: "Bancos de pañales, toallitas, fórmula y artículos infantiles",
    seoIntro: "Find free diaper banks, wipes, infant formula, baby clothes, car seats, and parenting support centers across North Carolina.",
    faqs: [
      {
        q: "Where can I get free diapers and wipes in North Carolina?",
        a: "Diaper Bank of North Carolina hubs, local pregnancy resource centers, family resource centers, and community pantries distribute free diapers and wipes. Check your county page below and call before going to confirm sizes in stock."
      }
    ]
  },
  {
    bucket: "Clothing",
    slug: "free-clothing",
    icon: "clothing",
    tone: "blue",
    title: "Free Clothing Closets, Winter Coats & School Clothes in NC",
    shortTitle: "Clothing",
    esTitle: "Ropa y Calzado",
    desc: "Free family & school clothing closets, work attire",
    esDesc: "Ropa escolar y familiar gratuita, calzado y vestimenta",
    seoIntro: "Find free community clothing closets, winter coats, children's school clothes, shoes, and job-interview work attire across North Carolina.",
    faqs: [
      {
        q: "Where can families get free clothes or work attire in North Carolina?",
        a: "Community ministries, church clothing closets, thrift voucher programs, and Dress for Success / career closets offer free clothing for children and adults. Most require no appointment — call to check distribution days."
      }
    ]
  },
  {
    bucket: "Transportation",
    slug: "transportation",
    icon: "transit",
    tone: "blue",
    title: "Free & Low-Cost Medical & Community Transportation in NC",
    shortTitle: "Transportation",
    esTitle: "Transporte",
    desc: "Medical rides, county transit & community paratransit",
    esDesc: "Transporte médico, tránsito público y viajes comunitarios",
    seoIntro: "Find Medicaid non-emergency medical transportation (NEMT), county rural public transit, senior rides, and discounted bus passes across all 100 North Carolina counties.",
    faqs: [
      {
        q: "How do I get a free ride to a doctor's appointment in North Carolina?",
        a: "NC Medicaid members can schedule free Non-Emergency Medical Transportation (NEMT) through their county DSS or Medicaid health plan (usually 2–3 business days in advance). Rural county transit agencies also offer low-cost demand-response rides."
      }
    ]
  },
  {
    bucket: "Personal Care & Hygiene",
    slug: "personal-care-and-hygiene",
    icon: "hygiene",
    tone: "plum",
    title: "Free Hygiene Supplies, Showers & Laundry in North Carolina",
    shortTitle: "Personal Care & Hygiene",
    esTitle: "Higiene Personal",
    desc: "Toiletries, period products, showers & laundry",
    esDesc: "Artículos de aseo, productos menstruales y lavandería",
    seoIntro: "Find free toiletries, soap, period products, day-center showers, and free laundry services across North Carolina.",
    faqs: [
      {
        q: "Where can I find free hygiene items, showers, or laundry in NC?",
        a: "Local day shelters, Diaper Bank of NC period supply partners, food pantries, and community outreach ministries provide free personal hygiene kits, showers, and laundry vouchers. Browse your county below for hours."
      }
    ]
  },
  {
    bucket: "Household Goods",
    slug: "household-goods",
    icon: "home",
    tone: "amber",
    title: "Free Furniture, Beds & Household Goods in North Carolina",
    shortTitle: "Household Goods",
    esTitle: "Artículos del Hogar",
    desc: "Furniture, beds, kitchenware & home essentials",
    esDesc: "Muebles, camas, utensilios y artículos básicos del hogar",
    seoIntro: "Find free furniture banks, kids' beds, mattresses, kitchenware, and home setup essentials for families transitioning into housing in North Carolina.",
    faqs: [
      {
        q: "How do I get free furniture or a bed for my child in North Carolina?",
        a: "Regional furniture banks, Habitat ReStores, Salvation Army voucher programs, and Sleep in Heavenly Peace chapters provide free beds and household furniture. Some furniture banks ask for a referral from a social worker, case manager, or school counselor."
      }
    ]
  },
  {
    bucket: "Tax & Financial Help",
    slug: "tax-and-financial-help",
    icon: "tax",
    tone: "pine",
    title: "Free Tax Prep (VITA) & Emergency Financial Help in North Carolina",
    shortTitle: "Tax & Financial Help",
    esTitle: "Impuestos y Finanzas",
    desc: "Free IRS VITA tax prep, MyFreeTaxes & disaster aid",
    esDesc: "Declaración de impuestos gratis (VITA) y apoyo financiero",
    seoIntro: "Find free IRS VITA & AARP Tax-Aide tax preparation, MyFreeTaxes, emergency financial counseling, and disaster recovery assistance across North Carolina.",
    faqs: [
      {
        q: "Where can I file my taxes for free in North Carolina?",
        a: "IRS-certified VITA sites and AARP Foundation Tax-Aide locations across NC prepare federal and state returns completely free for low-to-moderate income households and seniors. You can also file free online via United Way's MyFreeTaxes.com."
      }
    ]
  },
  {
    bucket: "Other",
    slug: "community-aid",
    icon: "other",
    tone: "blue",
    title: "Community Aid, Summer Meals & Disaster Relief in North Carolina",
    shortTitle: "Other",
    esTitle: "Otros Recursos",
    desc: "Summer meals, disaster recovery & local community aid",
    esDesc: "Comidas de verano, alivio de desastres y ayuda local",
    seoIntro: "Find local community support centers, seasonal assistance, summer meals, senior services, veterans benefits, and disaster relief programs across North Carolina.",
    faqs: [
      {
        q: "What if I'm not sure which North Carolina program I qualify for?",
        a: "Dial 2-1-1 anytime (24/7, free, confidential, available in English and Spanish) to speak with a trained NC referral specialist who can match your household to local programs."
      }
    ]
  },
];

const CAT_BY_BUCKET = Object.fromEntries(CATEGORIES.map((c) => [c.bucket, c]));

const SCENARIOS = [
  { bucket: "Food & Meals", icon: "food", tone: "amber", titleEn: "Need groceries or a meal today", subEn: "Local food pantries, mobile markets & soup kitchens", titleEs: "Necesito comida o despensa hoy", subEs: "Despensas locales, mercados móviles y comedores" },
  { bucket: "Rent / Housing Assistance", icon: "housing", tone: "blue", titleEn: "Behind on rent or need housing help", subEn: "Rent assistance, housing authorities & home repair", titleEs: "Atraso en renta o ayuda de vivienda", subEs: "Ayuda con alquiler, autoridades de vivienda y reparación" },
  { bucket: "Utilities", icon: "utilities", tone: "amber", titleEn: "Power, heat, or phone shutoff", subEn: "Electric/gas bill help, LIEAP, Lifeline & weatherization", titleEs: "Aviso de corte de luz, gas o teléfono", subEs: "Ayuda con facturas, LIEAP, Lifeline y climatización" },
  { bucket: "Healthcare / Medicaid", icon: "health", tone: "pine", titleEn: "Uninsured medical, dental, or meds", subEn: "Free clinics, NC MedAssist pharmacy & low-cost dental", titleEs: "Médico, dentista o medicinas sin seguro", subEs: "Clínicas gratis, NC MedAssist y clínicas dentales" },
  { bucket: "Childcare & Family Support", icon: "family", tone: "plum", titleEn: "Kids, WIC, SNAP & childcare help", subEn: "County DSS, WIC formula, Smart Start & NC Pre-K", titleEs: "Niños, WIC, SNAP y cuidado infantil", subEs: "DSS del condado, WIC, Smart Start y NC Pre-K" },
  { bucket: "Mental Health & Crisis", icon: "crisis", tone: "crimson", titleEn: "Unsafe at home or in crisis", subEn: "24/7 confidential domestic violence shelters, 988 & peers", titleEs: "Peligro en casa o crisis emocional", subEs: "Refugios confidenciales 24/7, 988 y líneas de apoyo" },
];

const POPULAR_COUNTIES = [
  "Wake", "Mecklenburg", "Guilford", "Forsyth", "Durham", "Cumberland",
  "Buncombe", "New Hanover", "Gaston", "Catawba", "Orange", "Pitt",
  "Union", "Cabarrus", "Johnston", "Iredell", "Onslow", "Alamance",
  "Rowan", "Robeson", "Davidson", "Henderson", "Randolph", "Wayne"
];

function slugify(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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

function safeJsonLd(obj) {
  return JSON.stringify(obj, null, 2).replace(/<\/script/gi, "<\\/script");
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
  return `https://maps.apple.com/?q=${encodeURIComponent(parts.join(", "))}`;
}

function ensureProtocol(url) {
  if (!url) return null;
  const stripped = String(url).trim().replace(/^https?:\/\//i, "");
  if (/\s/.test(stripped)) return null;
  if (!/^[\w.-]+\.[a-z]{2,}/i.test(stripped)) return null;
  return /^https?:\/\//i.test(url) ? url : `https://${stripped}`;
}

function requiresSSN(r) {
  return Boolean(r && (r.requires_ssn || (r.documents && SSN_RE.test(r.documents))));
}

function formatVerifiedDate(s, lang = "en") {
  if (!s) return "";
  const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return s;
  const mi = parseInt(m[2], 10) - 1;
  if (mi < 0 || mi > 11) return s;
  if (lang === "es") {
    const monthsEs = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    return `${parseInt(m[3], 10)} ${monthsEs[mi]} ${m[1]}`;
  }
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[mi]} ${parseInt(m[3], 10)}, ${m[1]}`;
}

function flagFor(notes, noContact) {
  if (noContact) return "caution";
  if (!notes) return null;
  const n = notes.toLowerCase();
  if (n.includes("critical") || n.includes("safety-critical")) return "critical";
  if (
    n.includes("phone confirmation") || n.includes("recommend phone") ||
    n.includes("unreachable") || n.includes("no longer active") ||
    n.includes("dead") || n.includes("waitlist") || n.includes("closed") ||
    n.includes("audit ")
  ) return "caution";
  return null;
}

function rankRow(r) {
  let score = 0;
  if (r.last_verified === generatedAt) score += 4;
  if (telHref(r.phone)) score += 3;
  if (ensureProtocol(r.website)) score += 2;
  if (r.address) score += 2;
  if (r.schedule) score += 1;
  if (flagFor(r.notes, !telHref(r.phone) && !ensureProtocol(r.website))) score -= 5;
  return score;
}

const CARD_SPRITE = `<svg class="visually-hidden" aria-hidden="true"><defs>` +
  `<symbol id="ic-phone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></symbol>` +
  `<symbol id="ic-pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></symbol>` +
  `<symbol id="ic-globe" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></symbol>` +
  `<symbol id="ic-share" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/></symbol>` +
  `<symbol id="ic-clock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></symbol>` +
  `<symbol id="ic-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></symbol>` +
  `<symbol id="ic-doc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/></symbol>` +
  `<symbol id="ic-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></symbol>` +
  `<symbol id="ic-ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></symbol>` +
  `</defs></svg>`;

function useIc(id, size = 16) {
  return `<svg width="${size}" height="${size}" aria-hidden="true"><use href="#ic-${id}"/></svg>`;
}

function renderCard(r, lang = "en") {
  const isEs = lang === "es";
  const displayName = formatAgencyName(r.agency);
  const agencyEsc = escapeHtml(displayName);
  const tel = telHref(r.phone);
  const map = mapsHref(r.address, r.city, r.zip);
  const web = ensureProtocol(r.website);
  const noContact = !tel && !web;
  const flag = flagFor(r.notes, noContact);
  const needsSsn = requiresSSN(r);
  const isStatewide = r.county === "Statewide" || r.city === "Statewide";
  const isFresh = r.last_verified === generatedAt && !flag;
  const cat = CAT_BY_BUCKET[r.bucket] || { tone: "blue", esTitle: r.bucket || "Otros" };

  const bucketLabel = isEs ? (cat.esTitle || r.bucket || "Otros") : (r.bucket || "Other");
  const badges = [`<span class="badge" data-tone="${cat.tone}">${escapeHtml(bucketLabel)}</span>`];
  if (needsSsn) badges.push(`<span class="badge badge-ssn">${useIc("ok", 13)}<span>${isEs ? "Requiere SSN" : "SSN Required"}</span></span>`);
  if (isStatewide) badges.push(`<span class="badge badge-statewide">${isEs ? "Todo NC" : "Statewide NC"}</span>`);
  if (isFresh) badges.push(`<span class="badge badge-verified">${useIc("ok", 12)}<span>${isEs ? "Verificado" : "Verified"}</span></span>`);
  if (r.program && r.program !== r.bucket) badges.push(`<span class="badge badge-prog">${escapeHtml(r.program)}</span>`);

  const locParts = [r.address, r.city && r.city !== "Statewide" ? r.city : null, r.zip ? String(r.zip) : null].filter(Boolean);
  const loc = isStatewide && !r.address
    ? (isEs ? "Disponible en los 100 condados de Carolina del Norte" : "Serves all 100 North Carolina counties")
    : (locParts.length ? escapeHtml(locParts.join(", ")) : (isEs ? "Dirección no listada — llama antes de ir" : "Address not listed — call before visiting"));
  const countyTag = !isStatewide && r.county ? ` <span class="county-tag">${isEs ? "Condado de " : ""}${escapeHtml(r.county)}${isEs ? "" : " County"}</span>` : "";

  const rowsHtml = [];
  if (r.schedule) rowsHtml.push(`<div class="row"><span class="row-icon">${useIc("clock")}</span><span class="row-text">${escapeHtml(r.schedule)}</span></div>`);
  if (r.eligibility || needsSsn) {
    const ssnTag = needsSsn ? `<span class="ssn-check-tag">${useIc("ok", 13)}<span>${isEs ? "Requiere Seguro Social (SSN)" : "SSN / SS card required"}</span></span>` : "";
    const eligText = r.eligibility ? ` ${escapeHtml(r.eligibility)}` : "";
    rowsHtml.push(`<div class="row row-who${needsSsn ? " is-ssn" : ""}"><span class="row-icon">${useIc("check")}</span><span class="row-text"><strong>${isEs ? "Quién:" : "Who:"}</strong>${eligText}${ssnTag}</span></div>`);
  }
  if (r.documents && r.documents !== "None") {
    rowsHtml.push(`<div class="row row-docs${needsSsn ? " is-ssn" : ""}"><span class="row-icon">${useIc("doc")}</span><span class="row-text"><strong>${isEs ? "Traer:" : "Bring:"}</strong> ${escapeHtml(r.documents)}</span></div>`);
  }
  if (r.apply) rowsHtml.push(`<div class="row"><span class="row-icon">${useIc("arrow")}</span><span class="row-text"><strong>${isEs ? "Cómo:" : "How:"}</strong> ${escapeHtml(r.apply)}</span></div>`);

  const ctas = [];
  if (tel) ctas.push(`<a class="cta" href="${tel}">${useIc("phone")}<span>${isEs ? "Llamar" : "Call"} ${escapeHtml(r.phone)}</span></a>`);
  if (noContact) ctas.unshift(`<a class="cta" href="tel:211">${useIc("phone")}<span>${isEs ? "Llamar al 2-1-1" : "Call 2-1-1"}</span></a>`);
  if (map) ctas.push(`<a class="cta alt" href="${map}" target="_blank" rel="noopener">${useIc("pin", 15)}<span>${isEs ? "Cómo llegar" : "Directions"}</span></a>`);
  if (web) ctas.push(`<a class="cta alt" href="${escapeHtml(web)}" target="_blank" rel="noopener">${useIc("globe")}<span>${isEs ? "Sitio web" : "Website"}</span></a>`);
  ctas.push(`<button type="button" class="cta alt seo-share-btn">${useIc("share")}<span>${isEs ? "Compartir" : "Share"}</span></button>`);

  const verifiedText = r.last_verified
    ? `<div class="verified">${isEs ? "Verificado:" : "Checked:"} <time datetime="${escapeHtml(r.last_verified)}">${escapeHtml(formatVerifiedDate(r.last_verified, lang))}</time></div>`
    : `<div class="verified"></div>`;
  const flagBtn = `<button type="button" class="seo-flag-btn" data-agency="${agencyEsc}">${isEs ? "¿Info desactualizada?" : "Report outdated info"}</button>`;
  const verified = `<div class="card-foot">${verifiedText}${flagBtn}</div>`;
  const notesHtml = r.notes ? `<div class="notes"><strong>${isEs ? "Nota:" : "Note:"}</strong> ${escapeHtml(r.notes)}</div>` : "";

  return `<article class="card"${flag ? ` data-flag="${flag}"` : ""}${needsSsn ? ' data-ssn="true"' : ""} data-bucket="${escapeHtml(r.bucket || "Other")}"${r.county ? ` data-county="${escapeHtml(r.county)}"` : ""}${r.city ? ` data-city="${escapeHtml(r.city)}"` : ""}><header class="card-head"><div class="card-top-row"><div class="card-badges">${badges.join("")}</div></div><h3 class="card-name">${agencyEsc}</h3><div class="card-loc">${useIc("pin", 15)}<span class="card-loc-text"><span>${loc}</span>${countyTag}</span></div></header>${rowsHtml.length ? `<div class="card-rows">${rowsHtml.join("")}</div>` : ""}<div class="cta-row">${ctas.join("")}</div>${notesHtml}${verified}</article>`;
}

function buildItemListSchema(name, totalCount, rows) {
  return {
    "@type": "ItemList",
    name,
    numberOfItems: totalCount,
    itemListElement: rows.slice(0, 15).map((r, i) => {
      const org = {
        "@type": "Organization",
        name: formatAgencyName(r.agency),
      };
      if (r.phone && telHref(r.phone)) org.telephone = String(r.phone).trim();
      const web = ensureProtocol(r.website);
      if (web) org.url = web;
      if (r.address && r.city && r.city !== "Statewide") {
        org.address = {
          "@type": "PostalAddress",
          streetAddress: String(r.address),
          addressLocality: String(r.city),
          addressRegion: "NC",
          ...(r.zip ? { postalCode: String(r.zip) } : {}),
          addressCountry: "US",
        };
      }
      return {
        "@type": "ListItem",
        position: i + 1,
        name: org.name,
        item: org,
      };
    }),
  };
}

function orgGraphBase() {
  return [
    {
      "@type": "Organization",
      "@id": `${SITE}/#organization`,
      name: "NC Resources",
      url: `${SITE}/`,
      logo: { "@type": "ImageObject", url: `${SITE}/favicon.svg` },
      description: `Free, independent public service directory of ${totalListings.toLocaleString()} verified community assistance programs across all 100 North Carolina counties.`,
      areaServed: { "@type": "State", name: "North Carolina" },
      knowsLanguage: ["en", "es"],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      url: `${SITE}/`,
      name: "NC Resources",
      inLanguage: ["en-US", "es-US"],
      isAccessibleForFree: true,
      publisher: { "@id": `${SITE}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${SITE}/?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
  ];
}

function renderFaqSection(faqs, heading = "Frequently Asked Questions") {
  if (!faqs || !faqs.length) return "";
  return `<section class="seo-faq" aria-label="${escapeHtml(heading)}">
  <h2>${escapeHtml(heading)}</h2>
  ${faqs.map((f, idx) => `<details${idx === 0 ? " open" : ""}>
    <summary>${escapeHtml(f.q)}</summary>
    <p>${escapeHtml(f.a)}</p>
  </details>`).join("\n  ")}
</section>`;
}

function faqSchema(faqs) {
  if (!faqs || !faqs.length) return null;
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

function breadcrumbSchema(crumbs) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: c.url,
    })),
  };
}

function urgentBarHtml(lang = "en") {
  if (lang === "es") {
    return `<div class="urgent-bar" role="region" aria-label="Ayuda urgente 24/7">
  <div class="urgent-bar-inner">
    <span class="urgent-label"><span class="live-dot" aria-hidden="true"></span><span>¿Necesitas ayuda ahora?</span></span>
    <div class="urgent-links">
      <a href="tel:911" class="urgent-pill urgent-911"><strong>911</strong> <span>Emergencia</span></a>
      <a href="tel:211" class="urgent-pill"><strong>2-1-1</strong> <span>Referencias 24/7</span></a>
      <a href="tel:988" class="urgent-pill"><strong>988</strong> <span>Línea de Crisis</span></a>
    </div>
  </div>
</div>`;
  }
  return `<div class="urgent-bar" role="region" aria-label="24/7 Urgent Help">
  <div class="urgent-bar-inner">
    <span class="urgent-label"><span class="live-dot" aria-hidden="true"></span><span>Need help right now?</span></span>
    <div class="urgent-links">
      <a href="tel:911" class="urgent-pill urgent-911"><strong>911</strong> <span>Emergency</span></a>
      <a href="tel:211" class="urgent-pill"><strong>2-1-1</strong> <span>24/7 Referrals</span></a>
      <a href="tel:988" class="urgent-pill"><strong>988</strong> <span>Crisis Lifeline</span></a>
    </div>
  </div>
</div>`;
}

function footerHtml(lang = "en") {
  if (lang === "es") {
    return `<footer class="foot">
  <div class="foot-inner">
    <div class="urgent-callout">
      <p><strong>¿Necesitas ayuda ahora?</strong> Llama al <a href="tel:911">911</a> para emergencias, <a href="tel:988">988</a> para crisis de salud mental (opción 2 para español), o al <a href="tel:211">2-1-1</a> para referencias gratuitas 24/7.</p>
    </div>
    <div class="foot-disclaimer">
      <p><strong>Este es un servicio público gratuito.</strong> La información fue recopilada de los sitios de cada agencia, directorios de NC DHHS y redes públicas. Los horarios y teléfonos cambian con frecuencia. <strong>Por favor llama antes de ir.</strong></p>
    </div>
    <div class="foot-bottom">
      <p class="credit">Hecho con <span aria-hidden="true">❤️</span><span class="visually-hidden"> amor </span>por Diana K @ <a href="https://raleighwebsitecompany.com/" target="_blank" rel="noopener">Raleigh Website Company</a><svg class="credit-cross" viewBox="0 0 14 18" width="11" height="14" fill="currentColor" aria-hidden="true"><path d="M5.75 1h2.5v4.75H13v2.5H8.25V17h-2.5V8.25H1v-2.5h4.75V1z"/></svg></p>
      <p class="meta">Actualizado ${escapeHtml(formatVerifiedDate(generatedAt, "es"))} · <a href="/">English Directory</a> · <a href="/es">Inicio Español</a> · <a href="/ayuda/sin-seguro-social">Sin Seguro Social</a> · <a href="/counties">100 Condados</a> · <a href="/statewide">Estatal NC</a> · <a href="/about">Acerca de</a></p>
    </div>
  </div>
</footer>`;
  }
  return `<footer class="foot">
  <div class="foot-inner">
    <div class="urgent-callout">
      <p><strong>Need help right now?</strong> Dial <a href="tel:911">911</a> for emergencies, <a href="tel:988">988</a> for mental health &amp; crisis support, or <a href="tel:211">2-1-1</a> for 24/7 community referrals.</p>
    </div>
    <div class="foot-disclaimer">
      <p><strong>This is a free public service.</strong> Information was gathered from each agency's own website, NC DHHS county directories, and public referral networks. Agency hours, phone numbers, and funding change frequently. <strong>Please call before going.</strong></p>
    </div>
    <div class="foot-bottom">
      <p class="credit">Built with <span aria-hidden="true">❤️</span><span class="visually-hidden"> love </span>by Diana K @ <a href="https://raleighwebsitecompany.com/" target="_blank" rel="noopener">Raleigh Website Company</a><svg class="credit-cross" viewBox="0 0 14 18" width="11" height="14" fill="currentColor" aria-hidden="true"><path d="M5.75 1h2.5v4.75H13v2.5H8.25V17h-2.5V8.25H1v-2.5h4.75V1z"/></svg></p>
      <p class="meta">Updated ${escapeHtml(formatVerifiedDate(generatedAt))} · <a href="/counties">All 100 Counties</a> · <a href="/statewide">Statewide NC</a> · <a href="/guides">Action Guides</a> · <a href="/help/no-ssn-required">No-SSN Help</a> · <a href="/es">Español</a> · <a href="/about">About &amp; Hotlines</a></p>
    </div>
  </div>
</footer>`;
}

function pageShell({
  lang = "en",
  ogType = "website",
  pageType,
  countyAttr = "",
  cityAttr = "",
  categoryAttr = "",
  title,
  description,
  canonical,
  hreflangs = [],
  jsonLd,
  heroEyebrow,
  heroH1Html,
  heroSub,
  navLinksHtml,
  bodyHtml,
}) {
  const dsAttrs = [
    `data-page-type="${escapeHtml(pageType)}"`,
    countyAttr ? `data-county="${escapeHtml(countyAttr)}"` : "",
    cityAttr ? `data-city="${escapeHtml(cityAttr)}"` : "",
    categoryAttr ? `data-category="${escapeHtml(categoryAttr)}"` : "",
  ].filter(Boolean).join(" ");

  const hreflangTags = hreflangs
    .map((h) => `<link rel="alternate" hreflang="${escapeHtml(h.lang)}" href="${escapeHtml(h.href)}" />`)
    .join("\n");

  const ogLocale = lang === "es" ? "es_US" : "en_US";
  const ogImgAlt = lang === "es"
    ? "NC Resources — Ayuda comunitaria gratuita en los 100 condados de Carolina del Norte"
    : "NC Resources — Free help across all 100 North Carolina counties";

  return `<!DOCTYPE html>
<html lang="${lang}" ${dsAttrs}>
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#081C36" />
<meta name="color-scheme" content="light" />
<meta name="description" content="${escapeHtml(description)}" />
<meta name="robots" content="index, follow" />
<meta property="og:title" content="${escapeHtml(title)}" />
<meta property="og:description" content="${escapeHtml(description)}" />
<meta property="og:type" content="${escapeHtml(ogType)}" />
<meta property="og:url" content="${escapeHtml(canonical)}" />
<meta property="og:site_name" content="NC Resources" />
<meta property="og:locale" content="${ogLocale}" />
<meta property="og:image" content="${SITE}/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${escapeHtml(ogImgAlt)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(title)}" />
<meta name="twitter:description" content="${escapeHtml(description)}" />
<meta name="twitter:image" content="${SITE}/og-image.png" />
<link rel="canonical" href="${escapeHtml(canonical)}" />
${hreflangTags}
<title>${escapeHtml(title)}</title>
<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml" />
<link rel="manifest" href="/manifest.webmanifest" />
<link rel="stylesheet" href="/styles.css?v=${CSS_VER}" />
<script src="/analytics.js?v=${ANALYTICS_VER}" defer></script>
<script type="application/ld+json">
${safeJsonLd(jsonLd)}
</script>
</head>
<body>
${CARD_SPRITE}
<a class="skip-link" href="#main-content">${lang === "es" ? "Ir al contenido" : "Skip to resources"}</a>
${urgentBarHtml(lang)}
<header class="hero hero-compact">
  <div class="hero-accent" aria-hidden="true"></div>
  <div class="hero-glow" aria-hidden="true"></div>
  <div class="hero-inner">
    <a href="${lang === "es" ? "/es" : "/"}" class="brand" aria-label="${lang === "es" ? "Inicio de NC Resources" : "NC Resources home"}">
      <span class="brand-halo"><img src="/favicon.svg?v=2" class="brand-logo" width="44" height="44" alt="" aria-hidden="true" /></span>
      <span class="brand-text">
        <strong>NC Resources</strong>
        <em>${lang === "es" ? "Ayuda comunitaria gratis · Los 100 condados de NC" : "Free community help · All 100 NC counties"}</em>
      </span>
    </a>
    <nav class="hero-nav" aria-label="Primary">
      ${navLinksHtml || `<a class="nav-link" href="/counties">All 100 Counties</a>
      <a class="nav-link" href="/statewide">Statewide NC</a>
      <a class="nav-link" href="/about">About</a>
      <a class="nav-link" href="/">Interactive Search</a>`}
    </nav>
  </div>
  <div class="hero-copy">
    <div class="hero-eyebrow">${escapeHtml(heroEyebrow)}</div>
    <h1 class="lede">${heroH1Html}</h1>
    <p class="lede-sub">${escapeHtml(heroSub)}</p>
  </div>
  <svg class="hero-ridge" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
    <path class="ridge-back" d="M0,76 C180,28 340,95 540,62 C760,26 940,86 1160,46 C1290,22 1380,44 1440,58 L1440,120 L0,120 Z"/>
    <path class="ridge-mid" d="M0,92 C220,52 400,104 640,74 C860,46 1060,96 1260,64 C1350,50 1410,64 1440,74 L1440,120 L0,120 Z"/>
    <path class="ridge-front" d="M0,106 C280,82 520,114 820,94 C1060,78 1260,106 1440,92 L1440,120 L0,120 Z"/>
  </svg>
</header>
<main id="main-content">
${bodyHtml}
</main>
<div id="toast" class="toast" role="status" aria-live="polite" aria-atomic="true"></div>
${footerHtml(lang)}
<script src="/seo-page.js?v=${SEO_JS_VER}" defer></script>
</body>
</html>
`;
}

// ---------- Group Data ----------
const rowsByCounty = new Map();
const rowsByCity = new Map();
const rowsByBucket = new Map();
const statewideRows = [];

for (const r of data.rows) {
  const b = r.bucket || "Other";
  if (!rowsByBucket.has(b)) rowsByBucket.set(b, []);
  rowsByBucket.get(b).push(r);

  if (r.county === "Statewide" || r.city === "Statewide") {
    statewideRows.push(r);
  }
  if (r.county && r.county !== "Statewide") {
    if (!rowsByCounty.has(r.county)) rowsByCounty.set(r.county, []);
    rowsByCounty.get(r.county).push(r);
  }
  if (r.city && r.city !== "Statewide") {
    if (!rowsByCity.has(r.city)) rowsByCity.set(r.city, []);
    rowsByCity.get(r.city).push(r);
  }
}

statewideRows.sort((a, b) => {
  const aTrue = a.county === "Statewide" ? 1 : 0;
  const bTrue = b.county === "Statewide" ? 1 : 0;
  if (bTrue !== aTrue) return bTrue - aTrue;
  return rankRow(b) - rankRow(a);
});

// Select top NC cities (every city with >= 40 listings + guaranteed key NC cities with >= 25 listings)
const GUARANTEED_CITIES = [
  "Raleigh", "Charlotte", "Durham", "Greensboro", "Winston-Salem", "Fayetteville",
  "Cary", "Wilmington", "High Point", "Concord", "Asheville", "Greenville",
  "Gastonia", "Jacksonville", "Chapel Hill", "Burlington", "Rocky Mount",
  "Huntersville", "Apex", "Hickory", "Kannapolis", "Goldsboro", "Wilson",
  "New Bern", "Salisbury", "Monroe", "Sanford", "Boone", "Hendersonville",
  "Statesville", "Shelby", "Elizabeth City", "Morganton", "Asheboro", "Kinston",
  "Lenoir", "Henderson", "Washington", "Mooresville", "Lumberton", "Matthews",
  "Wake Forest", "Garner", "Fuquay-Varina", "Holly Springs", "Kernersville", "Thomasville"
];
const citySet = new Set();
for (const [city, rows] of rowsByCity.entries()) {
  if (rows.length >= 40) citySet.add(city);
}
for (const c of GUARANTEED_CITIES) {
  if ((rowsByCity.get(c) || []).length >= 25) citySet.add(c);
}
const topCities = [...citySet].sort((a, b) => (rowsByCity.get(b).length) - (rowsByCity.get(a).length));
const topCitiesSet = new Set(topCities);
const topSpanishCities = topCities.slice(0, 20);
const topSpanishCitiesSet = new Set(topSpanishCities);

// Precompute high-density intersection keys (zero thin pages)
const CITY_CAT_MIN = 8;
const COUNTY_CAT_MIN = 10;
const cityCatKeys = new Set();
const countyCatKeys = new Set();
for (const city of topCities) {
  const grouped = groupByCategoryOrder(rowsByCity.get(city) || []);
  for (const { cat, rows } of grouped) {
    if (rows.length >= CITY_CAT_MIN) cityCatKeys.add(`${city}|${cat.slug}`);
  }
}
for (const county of allCounties) {
  const grouped = groupByCategoryOrder(rowsByCounty.get(county) || []);
  for (const { cat, rows } of grouped) {
    if (rows.length >= COUNTY_CAT_MIN) countyCatKeys.add(`${county}|${cat.slug}`);
  }
}
const noSsnRows = data.rows.filter((r) => !requiresSSN(r)).sort((a, b) => rankRow(b) - rankRow(a));

function primaryCountyForCity(city) {
  const counts = {};
  for (const r of rowsByCity.get(city) || []) {
    if (r.county && r.county !== "Statewide") counts[r.county] = (counts[r.county] || 0) + 1;
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return top ? top[0] : "";
}

function groupByCategoryOrder(rows) {
  const map = new Map();
  for (const r of rows) {
    const b = r.bucket || "Other";
    if (!map.has(b)) map.set(b, []);
    map.get(b).push(r);
  }
  const ordered = [];
  for (const c of CATEGORIES) {
    const arr = map.get(c.bucket);
    if (arr && arr.length) {
      arr.sort((a, b) => rankRow(b) - rankRow(a));
      ordered.push({ cat: c, rows: arr });
    }
  }
  return ordered;
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

ensureDir(path.join(ROOT, "county"));
ensureDir(path.join(ROOT, "city"));
ensureDir(path.join(ROOT, "help"));
ensureDir(path.join(ROOT, "local"));
ensureDir(path.join(ROOT, "ayuda"));
ensureDir(path.join(ROOT, "ciudad"));
ensureDir(path.join(ROOT, "guides"));

const sitemapUrls = [];
function registerUrl(loc, priority, changefreq) {
  sitemapUrls.push({ loc, priority, changefreq, lastmod: generatedAt });
}

registerUrl(`${SITE}/`, "1.0", "weekly");
registerUrl(`${SITE}/es`, "0.9", "weekly");
registerUrl(`${SITE}/counties`, "0.9", "weekly");
registerUrl(`${SITE}/statewide`, "0.9", "weekly");
registerUrl(`${SITE}/about`, "0.7", "monthly");

// ---------- 1. Generate 14 Help Category Hub Pages (/help/<slug>) ----------
for (const cat of CATEGORIES) {
  const allCatRows = rowsByBucket.get(cat.bucket) || [];
  const swCatRows = allCatRows.filter((r) => r.county === "Statewide" || r.city === "Statewide").sort((a, b) => rankRow(b) - rankRow(a));

  // Pick up to 60 diverse high-quality local listings across NC counties (round-robin from largest counties)
  const localByCounty = new Map();
  for (const r of allCatRows) {
    if (!r.county || r.county === "Statewide") continue;
    if (!localByCounty.has(r.county)) localByCounty.set(r.county, []);
    localByCounty.get(r.county).push(r);
  }
  for (const arr of localByCounty.values()) arr.sort((a, b) => rankRow(b) - rankRow(a));
  const sortedCountyEntries = [...localByCounty.entries()].sort((a, b) => b[1].length - a[1].length);

  // Ensure a.load-more-btn looks identical to button.load-more-btn
  const featuredLocal = [];
  let round = 0;
  while (featuredLocal.length < 36) {
    let added = false;
    for (const [, arr] of sortedCountyEntries) {
      if (arr[round]) {
        featuredLocal.push(arr[round]);
        added = true;
        if (featuredLocal.length >= 36) break;
      }
    }
    if (!added) break;
    round++;
  }

  const canonical = `${SITE}/help/${cat.slug}`;
  registerUrl(canonical, "0.9", "weekly");

  const countyCount = localByCounty.size;
  const esMeta = ES_CAT_META[cat.slug];
  const pageTitle = `${cat.shortTitle} in NC (${allCatRows.length.toLocaleString()} Free Programs) | NC Resources`;
  const pageDesc = `Find ${allCatRows.length.toLocaleString()} verified ${cat.shortTitle.toLowerCase()} programs across ${countyCount} North Carolina counties. Real phone numbers, addresses, hours & statewide portals — free, no login.`;

  const crumbs = [
    { name: "NC Resources", url: `${SITE}/` },
    { name: cat.shortTitle, url: canonical },
  ];

  const featuredAll = [...swCatRows, ...featuredLocal];
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ...orgGraphBase(),
      {
        "@type": "CollectionPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: pageTitle,
        description: pageDesc,
        dateModified: generatedAt,
        inLanguage: "en-US",
        isAccessibleForFree: true,
        isPartOf: { "@id": `${SITE}/#website` },
        about: { "@id": `${SITE}/#organization` },
      },
      breadcrumbSchema(crumbs),
      buildItemListSchema(`${cat.shortTitle} Programs in North Carolina`, allCatRows.length, featuredAll),
      ...(cat.faqs ? [faqSchema(cat.faqs)] : []),
    ],
  };

  const interactiveUrl = `/?need=${encodeURIComponent(cat.bucket)}`;

  const countyLinksHtml = [...localByCounty.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([county, arr]) => {
      const hasLocal = countyCatKeys.has(`${county}|${cat.slug}`);
      const href = hasLocal
        ? `/local/${slugify(county)}-county-nc-${cat.slug}`
        : `/county/${slugify(county)}-county-nc#${cat.slug}`;
      return `<a class="seo-pill-link" href="${href}">${escapeHtml(county)} County <span>${arr.length}</span></a>`;
    })
    .join("\n    ");

  const cityCatLinksHtml = topCities
    .filter((city) => cityCatKeys.has(`${city}|${cat.slug}`))
    .slice(0, 24)
    .map((city) => {
      const n = (rowsByCity.get(city) || []).filter((r) => (r.bucket || "Other") === cat.bucket).length;
      return `<a class="seo-pill-link" href="/local/${slugify(city)}-nc-${cat.slug}">${escapeHtml(city)}, NC <span>${n}</span></a>`;
    })
    .join("\n    ");

  const otherCatsHtml = CATEGORIES.filter((c) => c.slug !== cat.slug)
    .map((c) => `<a class="seo-pill-link" href="/help/${c.slug}">${escapeHtml(c.shortTitle)} <span>${(rowsByBucket.get(c.bucket) || []).length.toLocaleString()}</span></a>`)
    .join("\n    ");

  const bodyHtml = `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span><span>${escapeHtml(cat.shortTitle)}</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearch" type="search" autocomplete="off" placeholder="Filter featured ${escapeHtml(cat.shortTitle.toLowerCase())} listings by city, county, or name…" aria-label="Filter listings on this page" />
      </div>
      <div class="seo-bar-actions">
        <a class="tool-btn tool-btn-primary" href="${escapeHtml(interactiveUrl)}">Search all ${allCatRows.length.toLocaleString()} in interactive directory →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Print list</span></button>
      </div>
    </div>
    <p class="seo-count-line">Showing <strong id="seoVisibleCount">${featuredAll.length}</strong> featured statewide &amp; regional programs out of <strong>${allCatRows.length.toLocaleString()}</strong> total verified NC listings across <strong>${countyCount}</strong> counties.</p>
  </div>

  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — ${escapeHtml(cat.title)}</h2>
    <p>nc-resources.org/help/${cat.slug} · Please call before going · 24/7 referrals: 2-1-1 · Crisis: 988</p>
  </div>

  <div class="seo-listings">
    ${swCatRows.length ? `<section class="seo-cat-section" id="statewide">
      <div class="seo-cat-head">
        <h2>Statewide North Carolina ${escapeHtml(cat.shortTitle)} Programs (${swCatRows.length})</h2>
        <a href="/statewide">View all ${statewideRows.length} statewide programs →</a>
      </div>
      <div class="results">${swCatRows.map(renderCard).join("\n")}</div>
    </section>` : ""}

    <section class="seo-cat-section" id="featured-local">
      <div class="seo-cat-head">
        <h2>Featured Local ${escapeHtml(cat.shortTitle)} Agencies Across NC (${featuredLocal.length})</h2>
        <a href="${escapeHtml(interactiveUrl)}">Browse all ${allCatRows.length.toLocaleString()} →</a>
      </div>
      <div class="results">${featuredLocal.map(renderCard).join("\n")}</div>
    </section>
  </div>

  <div id="seoEmptyState" class="empty is-hidden">
    <p><strong>No featured listings match that search on this page.</strong></p>
    <p>Try <a href="${escapeHtml(interactiveUrl)}">searching all ${allCatRows.length.toLocaleString()} ${escapeHtml(cat.shortTitle)} listings</a> across every NC city and county.</p>
  </div>

  ${cityCatLinksHtml ? `<section class="seo-directory-block" id="by-city">
    <h2>Top North Carolina Cities for ${escapeHtml(cat.shortTitle)}</h2>
    <p>Jump directly to verified ${escapeHtml(cat.shortTitle.toLowerCase())} programs in NC's largest cities:</p>
    <div class="seo-link-grid">
    ${cityCatLinksHtml}
    </div>
  </section>` : ""}

  <section class="seo-directory-block" id="by-county">
    <h2>Browse ${escapeHtml(cat.shortTitle)} by North Carolina County (${countyCount} Counties)</h2>
    <p>Select your county to see every verified local ${escapeHtml(cat.shortTitle.toLowerCase())} program, phone number, address, and hours in your area.</p>
    <div class="seo-link-grid">
    ${countyLinksHtml}
    </div>
  </section>

  ${renderFaqSection(cat.faqs, `${cat.shortTitle} in North Carolina — FAQ`)}

  <section class="seo-directory-block">
    <h2>Other Help Categories in North Carolina</h2>
    <div class="seo-link-grid">
    ${otherCatsHtml}
    </div>
  </section>
`;

  const html = pageShell({
    pageType: "category",
    categoryAttr: cat.bucket,
    title: pageTitle,
    description: pageDesc,
    canonical,
    hreflangs: esMeta
      ? [
          { lang: "en-US", href: canonical },
          { lang: "es-US", href: `${SITE}/ayuda/${esMeta.esSlug}` },
          { lang: "x-default", href: canonical },
        ]
      : [],
    jsonLd,
    heroEyebrow: `North Carolina Help Directory · ${allCatRows.length.toLocaleString()} Verified Listings`,
    heroH1Html: `${escapeHtml(cat.title)}`,
    heroSub: cat.seoIntro,
    navLinksHtml: `<a class="nav-link" href="/counties">All 100 Counties</a>
      <a class="nav-link" href="/guides">Guides</a>
      ${esMeta ? `<a class="nav-link" href="/ayuda/${esMeta.esSlug}">Español</a>` : `<a class="nav-link" href="/es">Español</a>`}
      <a class="nav-link" href="/">Interactive Search</a>`,
    bodyHtml,
  });

  fs.writeFileSync(path.join(ROOT, "help", `${cat.slug}.html`), html, "utf8");
}

// ---------- 2. Generate All 100 County Pages (/county/<slug>-county-nc) ----------
for (const county of allCounties) {
  const cSlug = `${slugify(county)}-county-nc`;
  const canonical = `${SITE}/county/${cSlug}`;
  registerUrl(canonical, POPULAR_COUNTIES.includes(county) ? "0.9" : "0.8", "weekly");

  const countyRows = rowsByCounty.get(county) || [];
  const grouped = groupByCategoryOrder(countyRows);

  const foodCount = countyRows.filter((r) => r.bucket === "Food & Meals").length;
  const housingCount = countyRows.filter((r) => r.bucket === "Rent / Housing Assistance" || r.bucket === "Shelter").length;
  const healthCount = countyRows.filter((r) => r.bucket === "Healthcare / Medicaid").length;
  const utilCount = countyRows.filter((r) => r.bucket === "Utilities").length;

  // Cities inside this county
  const localCitiesMap = {};
  for (const r of countyRows) {
    if (r.city && r.city !== "Statewide") localCitiesMap[r.city] = (localCitiesMap[r.city] || 0) + 1;
  }
  const localCities = Object.entries(localCitiesMap).sort((a, b) => b[1] - a[1]);
  const topCityNames = localCities.slice(0, 4).map(([c]) => c);
  const cityPhrase = topCityNames.length ? ` (including ${topCityNames.join(", ")})` : "";

  const pageTitle = `${county} County, NC Free Help — Food, Rent & Clinics (${countyRows.length})`;
  const pageDesc = `${countyRows.length} verified free community resources in ${county} County, NC${cityPhrase}: ${foodCount} food pantries, ${housingCount} rent & shelter programs, ${utilCount} utility aid, and ${healthCount} medical/WIC/dental clinics. No login, no ads.`;

  const faqs = [
    {
      q: `Where can I find free food pantries in ${county} County, NC?`,
      a: `NC Resources lists ${foodCount} verified food pantries, meal sites, and grocery programs in ${county} County${cityPhrase}. Call ahead to confirm pantry hours and eligibility, or dial 2-1-1 for 24/7 free referrals.`
    },
    {
      q: `How do I get emergency rent, utility, or crisis help in ${county} County?`,
      a: `${county} County residents can apply for SNAP, Medicaid, LIEAP heating aid, and Crisis Intervention Program (CIP) utility funds online at NC ePASS (epass.nc.gov) or through the ${county} County Department of Social Services (DSS). We list ${housingCount} local rent/shelter programs and ${utilCount} utility bill assistance listings below.`
    },
    {
      q: `Are ${county} County assistance programs free and available without an SSN?`,
      a: `All community programs listed in our ${county} County directory are free or sliding-scale public services. Many local food pantries, clothing closets, and clinics do not require a Social Security number — use our interactive directory filter to view "No SSN required" programs in ${county} County.`
    }
  ];

  const crumbs = [
    { name: "NC Resources", url: `${SITE}/` },
    { name: "All 100 NC Counties", url: `${SITE}/counties` },
    { name: `${county} County, NC`, url: canonical },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ...orgGraphBase(),
      {
        "@type": "CollectionPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: pageTitle,
        description: pageDesc,
        dateModified: generatedAt,
        inLanguage: "en-US",
        isAccessibleForFree: true,
        isPartOf: { "@id": `${SITE}/#website` },
        about: { "@type": "AdministrativeArea", name: `${county} County, North Carolina` },
      },
      breadcrumbSchema(crumbs),
      buildItemListSchema(
        `Community Assistance Programs in ${county} County, NC`,
        countyRows.length,
        countyRows.slice().sort((a, b) => rankRow(b) - rankRow(a))
      ),
      faqSchema(faqs),
    ],
  };

  const interactiveUrl = `/?place=county&county=${encodeURIComponent(county)}`;

  const catFilterButtons = [
    `<button type="button" class="seo-cat-pill is-active" data-seo-cat="" aria-pressed="true">All categories (${countyRows.length})</button>`,
    ...grouped.map(({ cat, rows }) => `<button type="button" class="seo-cat-pill" data-seo-cat="${escapeHtml(cat.bucket)}" aria-pressed="false">${escapeHtml(cat.shortTitle)} (${rows.length})</button>`),
  ].join("\n      ");

  const MAX_PER_CAT = 12;
  const shownCount = grouped.reduce((sum, g) => sum + Math.min(g.rows.length, MAX_PER_CAT), 0);
  const sectionsHtml = grouped.map(({ cat, rows }) => {
    const shown = rows.slice(0, MAX_PER_CAT);
    const more = rows.length - shown.length;
    const hasLocalPage = countyCatKeys.has(`${county}|${cat.slug}`);
    const catTarget = hasLocalPage
      ? `/local/${cSlug}-${cat.slug}`
      : `/?place=county&county=${encodeURIComponent(county)}&need=${encodeURIComponent(cat.bucket)}`;
    return `
    <section class="seo-cat-section" id="${cat.slug}">
      <div class="seo-cat-head">
        <h2>${escapeHtml(cat.shortTitle)} in ${escapeHtml(county)} County (${rows.length})</h2>
        <a href="${escapeHtml(catTarget)}">${hasLocalPage ? `Dedicated ${escapeHtml(cat.shortTitle)} page (${rows.length}) →` : (more > 0 ? `View all ${rows.length} →` : `All NC ${escapeHtml(cat.shortTitle)} →`)}</a>
      </div>
      <div class="results">${shown.map((r) => renderCard(r)).join("\n")}</div>
      ${more > 0 ? `<div class="load-more-wrap"><a class="load-more-btn" href="${escapeHtml(catTarget)}">View all ${rows.length} ${escapeHtml(cat.shortTitle)} agencies in ${escapeHtml(county)} County (+${more} more) →</a></div>` : ""}
    </section>`;
  }).join("\n");

  const localCitiesHtml = localCities.length
    ? `<section class="seo-directory-block">
    <h2>Cities &amp; Towns in ${escapeHtml(county)} County, NC</h2>
    <p>Filter listings by city or town in ${escapeHtml(county)} County:</p>
    <div class="seo-link-grid">
      ${localCities.slice(0, 18).map(([city, n]) => {
        const href = topCitiesSet.has(city)
          ? `/city/${slugify(city)}-nc`
          : `/?city=${encodeURIComponent(city)}`;
        return `<a class="seo-pill-link" href="${escapeHtml(href)}">${escapeHtml(city)}, NC <span>${n}</span></a>`;
      }).join("\n      ")}
    </div>
  </section>`
    : "";

  const otherCountiesIdx = allCounties.indexOf(county);
  const nearbyLinks = [];
  for (let offset = -3; offset <= 3; offset++) {
    if (offset === 0) continue;
    const idx = (otherCountiesIdx + offset + allCounties.length) % allCounties.length;
    nearbyLinks.push(allCounties[idx]);
  }
  for (const pc of POPULAR_COUNTIES.slice(0, 12)) {
    if (pc !== county && !nearbyLinks.includes(pc)) nearbyLinks.push(pc);
  }

  const bodyHtml = `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span>
      <a href="/counties">Counties</a><span aria-hidden="true">/</span>
      <span>${escapeHtml(county)} County, NC</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearch" type="search" autocomplete="off" placeholder="Search ${countyRows.length} programs in ${escapeHtml(county)} County (e.g. food, rent, WIC, dental)…" aria-label="Filter ${escapeHtml(county)} County resources" />
      </div>
      <div class="seo-bar-actions">
        <a class="tool-btn tool-btn-primary" href="${escapeHtml(interactiveUrl)}">Open interactive filters &amp; shortlist →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Print list</span></button>
      </div>
    </div>
    <div class="seo-cat-pills" role="group" aria-label="Filter by help category">
      ${catFilterButtons}
    </div>
    <p class="seo-count-line">Showing <strong id="seoVisibleCount">${shownCount}</strong> featured verified programs (${countyRows.length} total in ${escapeHtml(county)} County, NC) · Plus <a href="/statewide">${statewideRows.length} statewide NC programs</a>.</p>
  </div>

  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — ${escapeHtml(county)} County, NC (${countyRows.length} Programs)</h2>
    <p>nc-resources.org/county/${cSlug} · Please call before visiting · 24/7 referrals: 2-1-1 · Crisis: 988</p>
  </div>

  <div class="seo-listings">
    ${sectionsHtml}
  </div>

  <div id="seoEmptyState" class="empty is-hidden">
    <p><strong>No matching agencies in ${escapeHtml(county)} County for that filter.</strong></p>
    <p>Clear your search above, view <a href="/statewide">Statewide NC programs</a>, or dial <a href="tel:211"><strong>2-1-1</strong></a> for 24/7 free referrals.</p>
  </div>

  <div class="statewide-spotlight">
    <div class="spotlight-top">
      <div class="spotlight-copy">
        <span class="spotlight-eyebrow">Available to all ${escapeHtml(county)} County residents</span>
        <h3>Statewide NC programs you can apply for today</h3>
        <p>In addition to the ${countyRows.length} local listings above, ${statewideRows.length} statewide NC programs serve every resident of ${escapeHtml(county)} County.</p>
      </div>
      <a class="spotlight-btn" href="/statewide">Browse all ${statewideRows.length} statewide programs →</a>
    </div>
    <div class="spotlight-cards">
      <a href="https://epass.nc.gov/" target="_blank" rel="noopener" class="mini-spot">
        <span class="mini-spot-tag">Online Portal</span>
        <strong>NC ePASS Benefits</strong>
        <span>Apply for SNAP, Medicaid, LIEAP heating aid &amp; Work First.</span>
      </a>
      <a href="https://www.ncworks.gov/" target="_blank" rel="noopener" class="mini-spot">
        <span class="mini-spot-tag">Jobs &amp; Training</span>
        <strong>NCWorks Online</strong>
        <span>Free job search, resume help &amp; career training statewide.</span>
      </a>
      <a href="tel:+18663311348" class="mini-spot">
        <span class="mini-spot-tag">Free Prescriptions</span>
        <strong>NC MedAssist</strong>
        <span>Free mail-order medicine for uninsured NC residents.</span>
      </a>
    </div>
  </div>

  ${localCitiesHtml}
  ${renderFaqSection(faqs, `Getting Help in ${county} County, NC — FAQ`)}

  <section class="seo-directory-block">
    <h2>Browse Other North Carolina Counties</h2>
    <p><a href="/counties">View the complete A–Z index of all 100 North Carolina counties →</a></p>
    <div class="seo-link-grid">
      ${nearbyLinks.slice(0, 16).map((nc) => `<a class="seo-pill-link" href="/county/${slugify(nc)}-county-nc">${escapeHtml(nc)} County <span>${(rowsByCounty.get(nc) || []).length}</span></a>`).join("\n      ")}
    </div>
  </section>
`;

  const html = pageShell({
    pageType: "county",
    countyAttr: county,
    title: pageTitle,
    description: pageDesc,
    canonical,
    jsonLd,
    heroEyebrow: `${county} County, North Carolina · ${countyRows.length} Verified Listings`,
    heroH1Html: `Free community help in <span class="lede-accent">${escapeHtml(county)} County, NC.</span>`,
    heroSub: `Real phone numbers, addresses, and hours for ${foodCount} food pantries, ${housingCount} rent & shelter programs, ${utilCount} utility bill aid, and ${healthCount} medical & dental clinics in ${county} County${cityPhrase}.`,
    bodyHtml,
  });

  fs.writeFileSync(path.join(ROOT, "county", `${cSlug}.html`), html, "utf8");
}

// ---------- 3. Generate Top NC City Pages (/city/<slug>-nc) ----------
for (const city of topCities) {
  const slug = `${slugify(city)}-nc`;
  const canonical = `${SITE}/city/${slug}`;
  registerUrl(canonical, "0.85", "weekly");

  const cityRows = rowsByCity.get(city) || [];
  const grouped = groupByCategoryOrder(cityRows);
  const parentCounty = primaryCountyForCity(city);
  const countyRowsCount = parentCounty ? (rowsByCounty.get(parentCounty) || []).length : 0;

  const foodCount = cityRows.filter((r) => r.bucket === "Food & Meals").length;
  const housingCount = cityRows.filter((r) => r.bucket === "Rent / Housing Assistance" || r.bucket === "Shelter").length;
  const healthCount = cityRows.filter((r) => r.bucket === "Healthcare / Medicaid").length;
  const utilCount = cityRows.filter((r) => r.bucket === "Utilities").length;

  const pageTitle = `${city}, NC Free Help — Food, Rent, Utilities (${cityRows.length})`;
  const pageDesc = `${cityRows.length} verified free assistance programs in ${city}, NC${parentCounty ? ` (${parentCounty} County)` : ""}: ${foodCount} food pantries, ${housingCount} rent & shelter resources, ${utilCount} utility bill programs, and ${healthCount} clinics. Free, no login.`;

  const faqs = [
    {
      q: `Where can I find free food pantries and meals in ${city}, NC?`,
      a: `We list ${foodCount} verified food banks, local pantries, and meal programs directly in ${city}, NC${parentCounty ? `, plus additional programs across ${parentCounty} County` : ""}. Call before visiting to confirm hours and ID guidelines.`
    },
    {
      q: `How do I get emergency rent, utility, or shelter help in ${city}, NC?`,
      a: `Browse our ${housingCount} rent/shelter programs and ${utilCount} utility bill assistance listings in ${city} below. For 24/7 live referrals to open shelter beds and emergency funds, dial 2-1-1.`
    }
  ];

  const crumbs = [
    { name: "NC Resources", url: `${SITE}/` },
    ...(parentCounty ? [{ name: `${parentCounty} County`, url: `${SITE}/county/${slugify(parentCounty)}-county-nc` }] : []),
    { name: `${city}, NC`, url: canonical },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ...orgGraphBase(),
      {
        "@type": "CollectionPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: pageTitle,
        description: pageDesc,
        dateModified: generatedAt,
        inLanguage: "en-US",
        isAccessibleForFree: true,
        isPartOf: { "@id": `${SITE}/#website` },
        about: { "@type": "City", name: `${city}, North Carolina` },
      },
      breadcrumbSchema(crumbs),
      buildItemListSchema(
        `Community Assistance Programs in ${city}, NC`,
        cityRows.length,
        cityRows.slice().sort((a, b) => rankRow(b) - rankRow(a))
      ),
      faqSchema(faqs),
    ],
  };

  const interactiveUrl = `/?city=${encodeURIComponent(city)}`;
  const catFilterButtons = [
    `<button type="button" class="seo-cat-pill is-active" data-seo-cat="" aria-pressed="true">All categories (${cityRows.length})</button>`,
    ...grouped.map(({ cat, rows }) => `<button type="button" class="seo-cat-pill" data-seo-cat="${escapeHtml(cat.bucket)}" aria-pressed="false">${escapeHtml(cat.shortTitle)} (${rows.length})</button>`),
  ].join("\n      ");

  const MAX_CITY_PER_CAT = 12;
  const shownCityCount = grouped.reduce((sum, g) => sum + Math.min(g.rows.length, MAX_CITY_PER_CAT), 0);
  const sectionsHtml = grouped.map(({ cat, rows }) => {
    const shown = rows.slice(0, MAX_CITY_PER_CAT);
    const more = rows.length - shown.length;
    const hasLocalPage = cityCatKeys.has(`${city}|${cat.slug}`);
    const catTarget = hasLocalPage
      ? `/local/${slug}-${cat.slug}`
      : `/?city=${encodeURIComponent(city)}&need=${encodeURIComponent(cat.bucket)}`;
    return `
    <section class="seo-cat-section" id="${cat.slug}">
      <div class="seo-cat-head">
        <h2>${escapeHtml(cat.shortTitle)} in ${escapeHtml(city)}, NC (${rows.length})</h2>
        <a href="${escapeHtml(catTarget)}">${hasLocalPage ? `Dedicated ${escapeHtml(cat.shortTitle)} page (${rows.length}) →` : (more > 0 ? `View all ${rows.length} →` : `All NC ${escapeHtml(cat.shortTitle)} →`)}</a>
      </div>
      <div class="results">${shown.map((r) => renderCard(r)).join("\n")}</div>
      ${more > 0 ? `<div class="load-more-wrap"><a class="load-more-btn" href="${escapeHtml(catTarget)}">View all ${rows.length} ${escapeHtml(cat.shortTitle)} agencies in ${escapeHtml(city)}, NC (+${more} more) →</a></div>` : ""}
    </section>`;
  }).join("\n");

  const bodyHtml = `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span>
      ${parentCounty ? `<a href="/county/${slugify(parentCounty)}-county-nc">${escapeHtml(parentCounty)} County</a><span aria-hidden="true">/</span>` : ""}
      <span>${escapeHtml(city)}, NC</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearch" type="search" autocomplete="off" placeholder="Search ${cityRows.length} programs in ${escapeHtml(city)}, NC…" aria-label="Filter ${escapeHtml(city)} resources" />
      </div>
      <div class="seo-bar-actions">
        ${parentCounty ? `<a class="tool-btn" href="/county/${slugify(parentCounty)}-county-nc">All ${countyRowsCount} in ${escapeHtml(parentCounty)} County</a>` : ""}
        <a class="tool-btn tool-btn-primary" href="${escapeHtml(interactiveUrl)}">Interactive search →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Print list</span></button>
      </div>
    </div>
    <div class="seo-cat-pills" role="group" aria-label="Filter by help category">
      ${catFilterButtons}
    </div>
    <p class="seo-count-line">Showing <strong id="seoVisibleCount">${shownCityCount}</strong> featured verified programs (${cityRows.length} total in ${escapeHtml(city)}, NC)${parentCounty ? ` · See also all <a href="/county/${slugify(parentCounty)}-county-nc">${countyRowsCount} ${escapeHtml(parentCounty)} County programs</a>` : ""} and <a href="/statewide">${statewideRows.length} statewide NC programs</a>.</p>
  </div>

  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — ${escapeHtml(city)}, NC (${cityRows.length} Programs)</h2>
    <p>nc-resources.org/city/${slug} · Please call before visiting · 24/7 referrals: 2-1-1 · Crisis: 988</p>
  </div>

  <div class="seo-listings">
    ${sectionsHtml}
  </div>

  <div id="seoEmptyState" class="empty is-hidden">
    <p><strong>No matching agencies in ${escapeHtml(city)}, NC for that filter.</strong></p>
    <p>${parentCounty ? `Try browsing <a href="/county/${slugify(parentCounty)}-county-nc">all of ${escapeHtml(parentCounty)} County</a>, ` : ""}check <a href="/statewide">Statewide NC programs</a>, or dial <a href="tel:211"><strong>2-1-1</strong></a>.</p>
  </div>

  ${renderFaqSection(faqs, `Finding Free Help in ${city}, NC — FAQ`)}

  <section class="seo-directory-block">
    <h2>Other Major North Carolina Cities</h2>
    <div class="seo-link-grid">
      ${topCities.filter((c) => c !== city).slice(0, 18).map((c) => `<a class="seo-pill-link" href="/city/${slugify(c)}-nc">${escapeHtml(c)}, NC <span>${(rowsByCity.get(c) || []).length}</span></a>`).join("\n      ")}
    </div>
  </section>
`;

  const hasEsCity = topSpanishCitiesSet.has(city);
  const html = pageShell({
    pageType: "city",
    countyAttr: parentCounty,
    cityAttr: city,
    title: pageTitle,
    description: pageDesc,
    canonical,
    hreflangs: hasEsCity
      ? [
          { lang: "en-US", href: canonical },
          { lang: "es-US", href: `${SITE}/ciudad/${slug}` },
          { lang: "x-default", href: canonical },
        ]
      : [],
    jsonLd,
    heroEyebrow: `${city}, North Carolina${parentCounty ? ` · ${parentCounty} County` : ""} · ${cityRows.length} Verified Listings`,
    heroH1Html: `Free community help in <span class="lede-accent">${escapeHtml(city)}, NC.</span>`,
    heroSub: `Verified local phone numbers, addresses, and hours for food pantries (${foodCount}), rent & shelter (${housingCount}), utilities (${utilCount}), healthcare (${healthCount}), and family support in ${city}.`,
    navLinksHtml: `<a class="nav-link" href="/counties">All 100 Counties</a>
      <a class="nav-link" href="/guides">Guides</a>
      ${hasEsCity ? `<a class="nav-link" href="/ciudad/${slug}">Español</a>` : `<a class="nav-link" href="/es">Español</a>`}
      <a class="nav-link" href="/">Interactive Search</a>`,
    bodyHtml,
  });

  fs.writeFileSync(path.join(ROOT, "city", `${slug}.html`), html, "utf8");
}

// ---------- 4. Generate Statewide Hub Page (/statewide) ----------
{
  const canonical = `${SITE}/statewide`;
  const grouped = groupByCategoryOrder(statewideRows);
  const pageTitle = `Statewide NC Assistance Programs (${statewideRows.length} Free) | NC Resources`;
  const pageDesc = `${statewideRows.length} statewide North Carolina assistance programs available in all 100 counties: NC ePASS (SNAP, Medicaid, LIEAP, CIP), emergency financial help, housing, NCWorks, NC MedAssist free prescriptions, 2-1-1 & 988.`;

  const faqs = [
    {
      q: "What emergency financial assistance programs cover all of North Carolina?",
      a: "North Carolina residents in all 100 counties can apply for SNAP food benefits, NC Medicaid, Crisis Intervention Program (CIP) utility shutoff help, LIEAP winter heating aid, and Work First cash assistance through NC ePASS (epass.nc.gov) or their county DSS office."
    },
    {
      q: "What free statewide health and prescription programs exist in North Carolina?",
      a: "NC MedAssist (1-866-331-1348) offers free mail-order prescriptions to eligible uninsured NC residents, NC Medicaid expanded to cover more low-income adults, and 988 / NC Peer Warmline (1-855-733-7762) offer free 24/7 mental health support."
    },
    {
      q: "How do I find local county social services (DSS) in North Carolina?",
      a: "Every one of North Carolina's 100 counties has its own county DSS office and local food/housing agencies. Visit our All 100 Counties directory to find your county's direct phone numbers and addresses."
    }
  ];

  const crumbs = [
    { name: "NC Resources", url: `${SITE}/` },
    { name: "Statewide NC Programs", url: canonical },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ...orgGraphBase(),
      {
        "@type": "CollectionPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: pageTitle,
        description: pageDesc,
        dateModified: generatedAt,
        inLanguage: "en-US",
        isAccessibleForFree: true,
        isPartOf: { "@id": `${SITE}/#website` },
        about: { "@id": `${SITE}/#organization` },
      },
      breadcrumbSchema(crumbs),
      buildItemListSchema("Statewide North Carolina Assistance Programs", statewideRows.length, statewideRows),
      faqSchema(faqs),
    ],
  };

  const catFilterButtons = [
    `<button type="button" class="seo-cat-pill is-active" data-seo-cat="" aria-pressed="true">All statewide (${statewideRows.length})</button>`,
    ...grouped.map(({ cat, rows }) => `<button type="button" class="seo-cat-pill" data-seo-cat="${escapeHtml(cat.bucket)}" aria-pressed="false">${escapeHtml(cat.shortTitle)} (${rows.length})</button>`),
  ].join("\n      ");

  const sectionsHtml = grouped.map(({ cat, rows }) => `
    <section class="seo-cat-section" id="${cat.slug}">
      <div class="seo-cat-head">
        <h2>Statewide ${escapeHtml(cat.shortTitle)} (${rows.length})</h2>
        <a href="/help/${cat.slug}">All local &amp; statewide ${escapeHtml(cat.shortTitle)} →</a>
      </div>
      <div class="results">${rows.map(renderCard).join("\n")}</div>
    </section>`).join("\n");

  const bodyHtml = `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span><span>Statewide NC Programs</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearch" type="search" autocomplete="off" placeholder="Search ${statewideRows.length} statewide NC programs (e.g. ePASS, SNAP, LIEAP, MedAssist, veterans)…" aria-label="Filter statewide programs" />
      </div>
      <div class="seo-bar-actions">
        <a class="tool-btn tool-btn-primary" href="/counties">Find local county help →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Print list</span></button>
      </div>
    </div>
    <div class="seo-cat-pills" role="group" aria-label="Filter by help category">
      ${catFilterButtons}
    </div>
    <p class="seo-count-line">Showing <strong id="seoVisibleCount">${statewideRows.length}</strong> verified programs serving every resident across all 100 North Carolina counties.</p>
  </div>

  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — Statewide North Carolina Assistance Programs (${statewideRows.length})</h2>
    <p>nc-resources.org/statewide · 24/7 referrals: 2-1-1 · Crisis: 988 · Emergency: 911</p>
  </div>

  <div class="seo-listings">
    ${sectionsHtml}
  </div>

  <div id="seoEmptyState" class="empty is-hidden">
    <p><strong>No statewide programs match that search.</strong></p>
    <p>Try searching <a href="/">the full ${totalListings.toLocaleString()}-listing NC directory</a> or dial <a href="tel:211"><strong>2-1-1</strong></a>.</p>
  </div>

  ${renderFaqSection(faqs, "Statewide North Carolina Assistance — FAQ")}
`;

  const html = pageShell({
    pageType: "statewide",
    countyAttr: "Statewide",
    title: pageTitle,
    description: pageDesc,
    canonical,
    jsonLd,
    heroEyebrow: `All 100 North Carolina Counties · ${statewideRows.length} Statewide Programs`,
    heroH1Html: `Statewide <span class="lede-accent">North Carolina</span> assistance programs.`,
    heroSub: "Emergency financial help, food benefits, Medicaid, heating & utility assistance, free prescriptions, job training, and 24/7 crisis lines available anywhere in NC.",
    bodyHtml,
  });

  fs.writeFileSync(path.join(ROOT, "statewide.html"), html, "utf8");
}

// ---------- 5. Generate All 100 Counties A-Z Hub (/counties) ----------
{
  const canonical = `${SITE}/counties`;
  const pageTitle = `All 100 NC Counties — Free Community Help | NC Resources`;
  const pageDesc = `Browse ${totalListings.toLocaleString()} verified free food pantries, rent & utility help, shelters, DSS offices, and medical clinics across every one of North Carolina's 100 counties.`;

  const crumbs = [
    { name: "NC Resources", url: `${SITE}/` },
    { name: "All 100 NC Counties", url: canonical },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ...orgGraphBase(),
      {
        "@type": "CollectionPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: pageTitle,
        description: pageDesc,
        dateModified: generatedAt,
        inLanguage: "en-US",
        isAccessibleForFree: true,
        isPartOf: { "@id": `${SITE}/#website` },
        about: { "@id": `${SITE}/#organization` },
      },
      breadcrumbSchema(crumbs),
    ],
  };

  const countyGridHtml = allCounties.map((county) => {
    const rows = rowsByCounty.get(county) || [];
    return `<a class="seo-pill-link" href="/county/${slugify(county)}-county-nc" data-county-search="${escapeHtml(county.toLowerCase())}">${escapeHtml(county)} County <span>${rows.length}</span></a>`;
  }).join("\n      ");

  const cityGridHtml = topCities.map((city) => {
    const rows = rowsByCity.get(city) || [];
    return `<a class="seo-pill-link" href="/city/${slugify(city)}-nc">${escapeHtml(city)}, NC <span>${rows.length}</span></a>`;
  }).join("\n      ");

  const bodyHtml = `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span><span>All 100 NC Counties</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="countyIndexSearch" type="search" autocomplete="off" placeholder="Find your NC county (e.g. Wake, Mecklenburg, Durham, Buncombe, Robeson)…" aria-label="Filter NC counties" />
      </div>
      <div class="seo-bar-actions">
        <a class="tool-btn tool-btn-primary" href="/statewide">Statewide NC programs (${statewideRows.length})</a>
        <a class="tool-btn" href="/">Interactive search</a>
      </div>
    </div>
  </div>

  <section class="seo-directory-block">
    <h2>All 100 North Carolina Counties (A–Z)</h2>
    <p>Every county page lists verified local food banks, rent &amp; utility assistance, shelters, DSS offices, free clinics, childcare, and crisis support — plus statewide NC programs.</p>
    <div class="seo-link-grid">
      ${countyGridHtml}
    </div>
  </section>

  <section class="seo-directory-block">
    <h2>Major North Carolina Cities (${topCities.length} Cities)</h2>
    <p>Jump straight to verified local help in North Carolina's largest cities and regional hubs:</p>
    <div class="seo-link-grid">
      ${cityGridHtml}
    </div>
  </section>
`;

  const html = pageShell({
    pageType: "counties",
    title: pageTitle,
    description: pageDesc,
    canonical,
    jsonLd,
    heroEyebrow: `100 / 100 North Carolina Counties · ${totalListings.toLocaleString()} Verified Listings`,
    heroH1Html: `Find free help in <span class="lede-accent">your NC county.</span>`,
    heroSub: "From the mountains to the coast, every North Carolina county has verified local food pantries, DSS offices, rent and utility aid, shelters, and clinics.",
    bodyHtml,
  });

  fs.writeFileSync(path.join(ROOT, "counties.html"), html, "utf8");
}

// ---------- 6. Generate Spanish Landing Page (/es) ----------
{
  const canonical = `${SITE}/es`;
  const pageTitle = `Recursos Gratis en Carolina del Norte — 100 Condados | NC Resources`;
  const pageDesc = `Directorio gratuito de ${totalListings.toLocaleString()} recursos verificados en Carolina del Norte: despensas de comida, ayuda de renta y facturas de luz/gas, clínicas gratis, WIC, cuidado infantil y refugios. Sin cuenta ni anuncios.`;

  const faqsEs = [
    {
      q: "¿Dónde puedo conseguir comida gratis hoy en Carolina del Norte?",
      a: "Usa nuestro directorio interactivo en español para buscar despensas de alimentos y comedores comunitarios en tu ciudad o condado, o llama gratis al 2-1-1 las 24 horas (atención en español disponible). Muchas despensas locales no piden número de Seguro Social."
    },
    {
      q: "¿Hay programas en Carolina del Norte que no piden Seguro Social (SSN)?",
      a: "Sí. Muchas despensas de comida, clínicas comunitarias, bancos de pañales, ropa escolar y refugios de emergencia no piden número de Seguro Social. En nuestro directorio interactivo puedes activar el filtro 'Sin Seguro Social' para verlos fácilmente."
    },
    {
      q: "¿Cómo puedo solicitar ayuda para pagar la renta, luz o gas en Carolina del Norte?",
      a: "Puedes solicitar programas estatales como SNAP, Medicaid, LIEAP y ayuda de crisis de servicios públicos (CIP) en línea en NC ePASS (epass.nc.gov) o en el Departamento de Servicios Sociales (DSS) de tu condado. También listamos ministerios y organizaciones locales de emergencia."
    }
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ...orgGraphBase(),
      {
        "@type": "CollectionPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: pageTitle,
        description: pageDesc,
        dateModified: generatedAt,
        inLanguage: "es-US",
        isAccessibleForFree: true,
        isPartOf: { "@id": `${SITE}/#website` },
        about: { "@id": `${SITE}/#organization` },
      },
      breadcrumbSchema([
        { name: "NC Resources", url: `${SITE}/` },
        { name: "Español", url: canonical },
      ]),
      faqSchema(faqsEs),
    ],
  };

  const scenariosEsHtml = SCENARIOS.map((sc) => `
    <a class="scenario-card" href="/?lang=es&amp;need=${encodeURIComponent(sc.bucket)}" data-tone="${sc.tone}">
      <span class="scenario-icon">${ICONS[sc.icon] || ICONS.other}</span>
      <span class="scenario-copy">
        <strong>${escapeHtml(sc.titleEs)}</strong>
        <span>${escapeHtml(sc.subEs)}</span>
      </span>
      <span class="scenario-arrow">${ICONS.arrow}</span>
    </a>`).join("\n");

  const catsEsHtml = CATEGORIES.map((c) => {
    const count = (rowsByBucket.get(c.bucket) || []).length;
    const esMeta = ES_CAT_META[c.slug];
    const href = esMeta ? `/ayuda/${esMeta.esSlug}` : `/?lang=es&amp;need=${encodeURIComponent(c.bucket)}`;
    return `<a class="cat-card" href="${href}" data-tone="${c.tone}">
      <span class="cat-icon">${ICONS[c.icon] || ICONS.other}</span>
      <span class="cat-body">
        <span class="cat-top">
          <span class="cat-title">${escapeHtml(c.esTitle)}</span>
          <span class="cat-count">${count.toLocaleString()}</span>
        </span>
        <span class="cat-desc">${escapeHtml(c.esDesc)}</span>
      </span>
    </a>`;
  }).join("\n");

  const topCitiesEsHtml = topSpanishCities
    .map((city) => `<a class="seo-pill-link" href="/ciudad/${slugify(city)}-nc">${escapeHtml(city)}, NC <span>${(rowsByCity.get(city) || []).length}</span></a>`)
    .join("\n      ");

  const topCountiesEsHtml = POPULAR_COUNTIES.slice(0, 18)
    .map((county) => `<a class="seo-pill-link" href="/?lang=es&amp;place=county&amp;county=${encodeURIComponent(county)}">Condado de ${escapeHtml(county)} <span>${(rowsByCounty.get(county) || []).length}</span></a>`)
    .join("\n      ");

  const bodyHtml = `
  <section class="home-discovery">
    <div class="scenarios-block">
      <div class="section-head">
        <span class="section-kicker">Comienza aquí</span>
        <h2>¿En qué podemos ayudarte hoy?</h2>
        <p>Accesos rápidos en español para las necesidades más urgentes en Carolina del Norte.</p>
      </div>
      <div class="scenarios-grid">${scenariosEsHtml}</div>
    </div>

    <div class="categories-block">
      <div class="section-head">
        <span class="section-kicker">Directorio completo en español</span>
        <h2>Explora las ${totalBuckets} categorías de ayuda (${totalListings.toLocaleString()} recursos)</h2>
        <p>Toca cualquier categoría para ver programas verificados, o explora <a href="/ayuda/sin-seguro-social"><strong>${noSsnRows.length.toLocaleString()} programas que no piden Seguro Social (SSN) →</strong></a></p>
      </div>
      <div class="category-grid">${catsEsHtml}</div>
    </div>

    <div class="statewide-spotlight">
      <div class="spotlight-top">
        <div class="spotlight-copy">
          <span class="spotlight-eyebrow">Disponible en los 100 condados de NC</span>
          <h3>Programas estatales que puedes solicitar hoy</h3>
          <p>Sin importar en qué condado vivas, estos programas estatales atienden a residentes elegibles de Carolina del Norte.</p>
        </div>
        <a class="spotlight-btn" href="/?lang=es&amp;city=Statewide">Ver todos los programas estatales →</a>
      </div>
      <div class="spotlight-cards">
        <a href="https://epass.nc.gov/" target="_blank" rel="noopener" class="mini-spot">
          <span class="mini-spot-tag">Portal en Línea</span>
          <strong>NC ePASS Beneficios</strong>
          <span>Solicita SNAP, Medicaid, ayuda de calefacción LIEAP y Work First.</span>
        </a>
        <a href="https://www.ncworks.gov/" target="_blank" rel="noopener" class="mini-spot">
          <span class="mini-spot-tag">Empleo y Capacitación</span>
          <strong>NCWorks Online</strong>
          <span>Búsqueda de empleo, currículum y capacitación gratuita estatal.</span>
        </a>
        <a href="tel:+18663311348" class="mini-spot">
          <span class="mini-spot-tag">Medicinas Gratis</span>
          <strong>NC MedAssist</strong>
          <span>Farmacia gratuita por correo para residentes sin seguro médico.</span>
        </a>
      </div>
    </div>

    <section class="seo-directory-block">
      <h2>Buscar ayuda por ciudad en Carolina del Norte</h2>
      <div class="seo-link-grid">
      ${topCitiesEsHtml}
      </div>
    </section>

    <section class="seo-directory-block">
      <h2>Buscar ayuda por condado en Carolina del Norte</h2>
      <p><a href="/counties">Ver la lista completa de los 100 condados de Carolina del Norte →</a></p>
      <div class="seo-link-grid">
      ${topCountiesEsHtml}
      </div>
    </section>

    ${renderFaqSection(faqsEs, "Preguntas Frecuentes — Ayuda en Carolina del Norte")}
  </section>
`;

  const html = pageShell({
    lang: "es",
    pageType: "spanish",
    title: pageTitle,
    description: pageDesc,
    canonical,
    hreflangs: [
      { lang: "en-US", href: `${SITE}/` },
      { lang: "es-US", href: `${SITE}/es` },
      { lang: "x-default", href: `${SITE}/` },
    ],
    jsonLd,
    heroEyebrow: "Independiente · Gratis · Sin Cuenta · Sin Anuncios",
    heroH1Html: `Ayuda comunitaria gratuita en <span class="lede-accent">Carolina del Norte.</span>`,
    heroSub: `Teléfonos, direcciones y horarios reales para comida, vivienda, facturas de luz y gas, salud, WIC y apoyo familiar en los 100 condados de NC.`,
    navLinksHtml: `<a class="nav-link" href="/?lang=es">Buscador interactivo</a>
      <a class="nav-link" href="/">English</a>
      <a class="nav-link" href="/about">Acerca de</a>`,
    bodyHtml,
  });

  fs.writeFileSync(path.join(ROOT, "es.html"), html, "utf8");
}

// ---------- 6B. Generate High-Density City x Category Pages (/local/<city>-nc-<cat>) ----------
let cityCatCount = 0;
for (const city of topCities) {
  const cSlug = `${slugify(city)}-nc`;
  const parentCounty = primaryCountyForCity(city);
  const cityRows = rowsByCity.get(city) || [];
  const grouped = groupByCategoryOrder(cityRows);

  for (const { cat, rows } of grouped) {
    if (rows.length < CITY_CAT_MIN) continue;
    cityCatCount++;
    const pageSlug = `${cSlug}-${cat.slug}`;
    const canonical = `${SITE}/local/${pageSlug}`;
    registerUrl(canonical, "0.8", "weekly");

    const shown = rows.slice(0, 36);
    const more = rows.length - shown.length;
    const swCatRows = statewideRows.filter((r) => (r.bucket || "Other") === cat.bucket).slice(0, 6);
    const noSsnLocal = rows.filter((r) => !requiresSSN(r)).length;
    const interactiveUrl = `/?city=${encodeURIComponent(city)}&need=${encodeURIComponent(cat.bucket)}`;

    const pageTitle = `${cat.shortTitle} in ${city}, NC (${rows.length} Free Programs)`;
    const pageDesc = `Find ${rows.length} verified free ${cat.shortTitle.toLowerCase()} programs in ${city}, NC${parentCounty ? ` (${parentCounty} County)` : ""}. Direct phone numbers, addresses, hours & ${noSsnLocal} no-SSN options. Free, no login.`;

    const faqs = [
      {
        q: `Where can I find free ${cat.shortTitle.toLowerCase()} in ${city}, NC?`,
        a: `NC Resources lists ${rows.length} verified ${cat.shortTitle.toLowerCase()} agencies directly in ${city}, NC${parentCounty ? ` (plus additional options across ${parentCounty} County)` : ""}. Call before visiting to confirm hours and eligibility, or dial 2-1-1 for 24/7 referrals.`
      },
      {
        q: `Do ${cat.shortTitle.toLowerCase()} programs in ${city}, NC require a Social Security number?`,
        a: `${noSsnLocal} of the ${rows.length} ${cat.shortTitle.toLowerCase()} listings in ${city}, NC do not list a Social Security number requirement. Any agency that asks for an SSN is clearly marked on its card.`
      }
    ];

    const crumbs = [
      { name: "NC Resources", url: `${SITE}/` },
      ...(parentCounty ? [{ name: `${parentCounty} County`, url: `${SITE}/county/${slugify(parentCounty)}-county-nc` }] : []),
      { name: `${city}, NC`, url: `${SITE}/city/${cSlug}` },
      { name: cat.shortTitle, url: canonical },
    ];

    const jsonLd = {
      "@context": "https://schema.org",
      "@graph": [
        ...orgGraphBase(),
        {
          "@type": "CollectionPage",
          "@id": `${canonical}#webpage`,
          url: canonical,
          name: pageTitle,
          description: pageDesc,
          dateModified: generatedAt,
          inLanguage: "en-US",
          isAccessibleForFree: true,
          isPartOf: { "@id": `${SITE}/#website` },
          about: { "@type": "City", name: `${city}, North Carolina` },
        },
        breadcrumbSchema(crumbs),
        buildItemListSchema(`${cat.shortTitle} in ${city}, NC`, rows.length, shown),
        faqSchema(faqs),
      ],
    };

    const siblingCatsHtml = grouped
      .filter((g) => g.cat.slug !== cat.slug)
      .map((g) => {
        const href = cityCatKeys.has(`${city}|${g.cat.slug}`)
          ? `/local/${cSlug}-${g.cat.slug}`
          : `/city/${cSlug}#${g.cat.slug}`;
        return `<a class="seo-pill-link" href="${href}">${escapeHtml(g.cat.shortTitle)} in ${escapeHtml(city)} <span>${g.rows.length}</span></a>`;
      })
      .join("\n      ");

    const hasCountyCat = parentCounty && countyCatKeys.has(`${parentCounty}|${cat.slug}`);
    const bodyHtml = `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span>
      ${parentCounty ? `<a href="/county/${slugify(parentCounty)}-county-nc">${escapeHtml(parentCounty)} County</a><span aria-hidden="true">/</span>` : ""}
      <a href="/city/${cSlug}">${escapeHtml(city)}, NC</a><span aria-hidden="true">/</span>
      <span>${escapeHtml(cat.shortTitle)}</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearch" type="search" autocomplete="off" placeholder="Search ${rows.length} ${escapeHtml(cat.shortTitle.toLowerCase())} listings in ${escapeHtml(city)}…" aria-label="Filter ${escapeHtml(city)} ${escapeHtml(cat.shortTitle)} resources" />
      </div>
      <div class="seo-bar-actions">
        <a class="tool-btn tool-btn-primary" href="${escapeHtml(interactiveUrl)}">Filter &amp; save in directory →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Print list</span></button>
      </div>
    </div>
    <p class="seo-count-line">Showing <strong id="seoVisibleCount">${shown.length}</strong> of <strong>${rows.length}</strong> verified ${escapeHtml(cat.shortTitle.toLowerCase())} programs in ${escapeHtml(city)}, NC (${noSsnLocal} no-SSN)${hasCountyCat ? ` · See all <a href="/local/${slugify(parentCounty)}-county-nc-${cat.slug}">${escapeHtml(parentCounty)} County ${escapeHtml(cat.shortTitle)}</a>` : ""}.</p>
  </div>

  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — ${escapeHtml(cat.shortTitle)} in ${escapeHtml(city)}, NC (${rows.length})</h2>
    <p>nc-resources.org/local/${pageSlug} · Please call before visiting · 24/7 referrals: 2-1-1 · Crisis: 988</p>
  </div>

  <div class="seo-listings">
    <section class="seo-cat-section">
      <div class="seo-cat-head">
        <h2>Verified ${escapeHtml(cat.shortTitle)} Agencies in ${escapeHtml(city)}, NC (${rows.length})</h2>
        <a href="/help/${cat.slug}">All NC ${escapeHtml(cat.shortTitle)} →</a>
      </div>
      <div class="results">${shown.map((r) => renderCard(r)).join("\n")}</div>
      ${more > 0 ? `<div class="load-more-wrap"><a class="load-more-btn" href="${escapeHtml(interactiveUrl)}">View all ${rows.length} ${escapeHtml(cat.shortTitle)} agencies in ${escapeHtml(city)}, NC (+${more} more) →</a></div>` : ""}
    </section>

    ${swCatRows.length ? `<section class="seo-cat-section">
      <div class="seo-cat-head">
        <h2>Statewide NC ${escapeHtml(cat.shortTitle)} Programs Serving ${escapeHtml(city)}</h2>
        <a href="/statewide">All ${statewideRows.length} statewide programs →</a>
      </div>
      <div class="results">${swCatRows.map((r) => renderCard(r)).join("\n")}</div>
    </section>` : ""}
  </div>

  <div id="seoEmptyState" class="empty is-hidden">
    <p><strong>No matching listings in ${escapeHtml(city)} for that search.</strong></p>
    <p>Browse <a href="/city/${cSlug}">all ${cityRows.length} ${escapeHtml(city)} programs</a> or dial <a href="tel:211"><strong>2-1-1</strong></a>.</p>
  </div>

  ${renderFaqSection(faqs, `${cat.shortTitle} in ${city}, NC — FAQ`)}

  <section class="seo-directory-block">
    <h2>More Free Help in ${escapeHtml(city)}, NC</h2>
    <p><a href="/city/${cSlug}">View all ${cityRows.length} verified resources in ${escapeHtml(city)}, NC →</a></p>
    <div class="seo-link-grid">
      ${siblingCatsHtml}
    </div>
  </section>
`;

    const html = pageShell({
      pageType: "city_category",
      countyAttr: parentCounty,
      cityAttr: city,
      categoryAttr: cat.bucket,
      title: pageTitle,
      description: pageDesc,
      canonical,
      jsonLd,
      heroEyebrow: `${city}, NC${parentCounty ? ` · ${parentCounty} County` : ""} · ${rows.length} Verified Listings`,
      heroH1Html: `${escapeHtml(cat.shortTitle)} in <span class="lede-accent">${escapeHtml(city)}, NC.</span>`,
      heroSub: `Verified local phone numbers, addresses, hours, and eligibility for ${rows.length} ${cat.shortTitle.toLowerCase()} programs in ${city}, NC — free, private, no login.`,
      bodyHtml,
    });

    fs.writeFileSync(path.join(ROOT, "local", `${pageSlug}.html`), html, "utf8");
  }
}

// ---------- 6C. Generate High-Density County x Category Pages (/local/<county>-county-nc-<cat>) ----------
let countyCatCount = 0;
for (const county of allCounties) {
  const cSlug = `${slugify(county)}-county-nc`;
  const countyRows = rowsByCounty.get(county) || [];
  const grouped = groupByCategoryOrder(countyRows);

  for (const { cat, rows } of grouped) {
    if (rows.length < COUNTY_CAT_MIN) continue;
    countyCatCount++;
    const pageSlug = `${cSlug}-${cat.slug}`;
    const canonical = `${SITE}/local/${pageSlug}`;
    registerUrl(canonical, "0.78", "weekly");

    const shown = rows.slice(0, 36);
    const more = rows.length - shown.length;
    const swCatRows = statewideRows.filter((r) => (r.bucket || "Other") === cat.bucket).slice(0, 6);
    const noSsnLocal = rows.filter((r) => !requiresSSN(r)).length;
    const interactiveUrl = `/?place=county&county=${encodeURIComponent(county)}&need=${encodeURIComponent(cat.bucket)}`;

    const pageTitle = `${cat.shortTitle} in ${county} County, NC (${rows.length} Free)`;
    const pageDesc = `${rows.length} verified free ${cat.shortTitle.toLowerCase()} programs in ${county} County, NC. Real phone numbers, addresses, hours & ${noSsnLocal} no-SSN options. Free, no login.`;

    const faqs = [
      {
        q: `How do I find free ${cat.shortTitle.toLowerCase()} in ${county} County, NC?`,
        a: `We list ${rows.length} verified ${cat.shortTitle.toLowerCase()} agencies serving ${county} County, NC, plus statewide North Carolina programs. Call ahead to confirm hours or dial 2-1-1 for 24/7 referrals.`
      },
      {
        q: `Are there ${cat.shortTitle.toLowerCase()} programs in ${county} County without an SSN?`,
        a: `Yes — ${noSsnLocal} of the ${rows.length} listings in ${county} County do not list a Social Security number requirement.`
      }
    ];

    const crumbs = [
      { name: "NC Resources", url: `${SITE}/` },
      { name: "All 100 NC Counties", url: `${SITE}/counties` },
      { name: `${county} County`, url: `${SITE}/county/${cSlug}` },
      { name: cat.shortTitle, url: canonical },
    ];

    const jsonLd = {
      "@context": "https://schema.org",
      "@graph": [
        ...orgGraphBase(),
        {
          "@type": "CollectionPage",
          "@id": `${canonical}#webpage`,
          url: canonical,
          name: pageTitle,
          description: pageDesc,
          dateModified: generatedAt,
          inLanguage: "en-US",
          isAccessibleForFree: true,
          isPartOf: { "@id": `${SITE}/#website` },
          about: { "@type": "AdministrativeArea", name: `${county} County, North Carolina` },
        },
        breadcrumbSchema(crumbs),
        buildItemListSchema(`${cat.shortTitle} in ${county} County, NC`, rows.length, shown),
        faqSchema(faqs),
      ],
    };

    const siblingCatsHtml = grouped
      .filter((g) => g.cat.slug !== cat.slug)
      .map((g) => {
        const href = countyCatKeys.has(`${county}|${g.cat.slug}`)
          ? `/local/${cSlug}-${g.cat.slug}`
          : `/county/${cSlug}#${g.cat.slug}`;
        return `<a class="seo-pill-link" href="${href}">${escapeHtml(g.cat.shortTitle)} <span>${g.rows.length}</span></a>`;
      })
      .join("\n      ");

    const bodyHtml = `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span>
      <a href="/counties">Counties</a><span aria-hidden="true">/</span>
      <a href="/county/${cSlug}">${escapeHtml(county)} County</a><span aria-hidden="true">/</span>
      <span>${escapeHtml(cat.shortTitle)}</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearch" type="search" autocomplete="off" placeholder="Search ${rows.length} ${escapeHtml(cat.shortTitle.toLowerCase())} listings in ${escapeHtml(county)} County…" aria-label="Filter ${escapeHtml(county)} County ${escapeHtml(cat.shortTitle)} resources" />
      </div>
      <div class="seo-bar-actions">
        <a class="tool-btn tool-btn-primary" href="${escapeHtml(interactiveUrl)}">Filter &amp; save in directory →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Print list</span></button>
      </div>
    </div>
    <p class="seo-count-line">Showing <strong id="seoVisibleCount">${shown.length}</strong> of <strong>${rows.length}</strong> verified ${escapeHtml(cat.shortTitle.toLowerCase())} programs in ${escapeHtml(county)} County, NC (${noSsnLocal} no-SSN).</p>
  </div>

  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — ${escapeHtml(cat.shortTitle)} in ${escapeHtml(county)} County, NC (${rows.length})</h2>
    <p>nc-resources.org/local/${pageSlug} · Please call before visiting · 24/7 referrals: 2-1-1 · Crisis: 988</p>
  </div>

  <div class="seo-listings">
    <section class="seo-cat-section">
      <div class="seo-cat-head">
        <h2>Verified ${escapeHtml(cat.shortTitle)} Agencies in ${escapeHtml(county)} County (${rows.length})</h2>
        <a href="/help/${cat.slug}">All NC ${escapeHtml(cat.shortTitle)} →</a>
      </div>
      <div class="results">${shown.map((r) => renderCard(r)).join("\n")}</div>
      ${more > 0 ? `<div class="load-more-wrap"><a class="load-more-btn" href="${escapeHtml(interactiveUrl)}">View all ${rows.length} ${escapeHtml(cat.shortTitle)} agencies in ${escapeHtml(county)} County (+${more} more) →</a></div>` : ""}
    </section>

    ${swCatRows.length ? `<section class="seo-cat-section">
      <div class="seo-cat-head">
        <h2>Statewide NC ${escapeHtml(cat.shortTitle)} Programs</h2>
        <a href="/statewide">All ${statewideRows.length} statewide programs →</a>
      </div>
      <div class="results">${swCatRows.map((r) => renderCard(r)).join("\n")}</div>
    </section>` : ""}
  </div>

  <div id="seoEmptyState" class="empty is-hidden">
    <p><strong>No matching listings in ${escapeHtml(county)} County for that search.</strong></p>
    <p>Browse <a href="/county/${cSlug}">all ${countyRows.length} ${escapeHtml(county)} County programs</a> or dial <a href="tel:211"><strong>2-1-1</strong></a>.</p>
  </div>

  ${renderFaqSection(faqs, `${cat.shortTitle} in ${county} County, NC — FAQ`)}

  <section class="seo-directory-block">
    <h2>More Free Help in ${escapeHtml(county)} County, NC</h2>
    <p><a href="/county/${cSlug}">View all ${countyRows.length} verified resources in ${escapeHtml(county)} County →</a></p>
    <div class="seo-link-grid">
      ${siblingCatsHtml}
    </div>
  </section>
`;

    const html = pageShell({
      pageType: "county_category",
      countyAttr: county,
      categoryAttr: cat.bucket,
      title: pageTitle,
      description: pageDesc,
      canonical,
      jsonLd,
      heroEyebrow: `${county} County, North Carolina · ${rows.length} Verified Listings`,
      heroH1Html: `${escapeHtml(cat.shortTitle)} in <span class="lede-accent">${escapeHtml(county)} County, NC.</span>`,
      heroSub: `Verified local phone numbers, addresses, and hours for ${rows.length} ${cat.shortTitle.toLowerCase()} programs in ${county} County, NC — free, private, no login.`,
      bodyHtml,
    });

    fs.writeFileSync(path.join(ROOT, "local", `${pageSlug}.html`), html, "utf8");
  }
}

// ---------- 6D. Generate No-SSN Hub Pages (/help/no-ssn-required & /ayuda/sin-seguro-social) ----------
{
  const featuredNoSsn = noSsnRows.slice(0, 36);
  const enCanonical = `${SITE}/help/no-ssn-required`;
  const esCanonical = `${SITE}/ayuda/sin-seguro-social`;
  registerUrl(enCanonical, "0.9", "weekly");
  registerUrl(esCanonical, "0.9", "weekly");

  const enFaqs = [
    {
      q: "Which assistance programs in North Carolina do NOT require a Social Security number?",
      a: `Over ${noSsnRows.length.toLocaleString()} listings in NC Resources do not list a Social Security number requirement, including most local food pantries, church food closets, mobile markets, diaper banks, free clothing closets, emergency shelters, WIC offices, and sliding-scale community health centers (FQHCs).`
    },
    {
      q: "Can parents without an SSN apply for help for their U.S.-citizen children in NC?",
      a: "Yes. Parents can apply for SNAP, Medicaid, or WIC on behalf of eligible children as a non-applicant parent without providing an SSN for themselves. Local food banks and clinics also serve families directly."
    }
  ];

  const enTitle = `No-SSN Assistance in NC (${noSsnRows.length.toLocaleString()} Free Programs)`;
  const enDesc = `Find ${noSsnRows.length.toLocaleString()} verified North Carolina food pantries, free clinics, diaper banks, shelters, clothing closets & WIC programs that do not require a Social Security number (SSN).`;

  const enHtml = pageShell({
    pageType: "no_ssn",
    title: enTitle,
    description: enDesc,
    canonical: enCanonical,
    hreflangs: [
      { lang: "en-US", href: enCanonical },
      { lang: "es-US", href: esCanonical },
      { lang: "x-default", href: enCanonical },
    ],
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        ...orgGraphBase(),
        {
          "@type": "CollectionPage",
          "@id": `${enCanonical}#webpage`,
          url: enCanonical,
          name: enTitle,
          description: enDesc,
          dateModified: generatedAt,
          inLanguage: "en-US",
          isAccessibleForFree: true,
          isPartOf: { "@id": `${SITE}/#website` },
          about: { "@id": `${SITE}/#organization` },
        },
        breadcrumbSchema([
          { name: "NC Resources", url: `${SITE}/` },
          { name: "No SSN Required", url: enCanonical },
        ]),
        buildItemListSchema("No-SSN Community Assistance Programs in North Carolina", noSsnRows.length, featuredNoSsn),
        faqSchema(enFaqs),
      ],
    },
    heroEyebrow: `North Carolina · ${noSsnRows.length.toLocaleString()} No-SSN Programs`,
    heroH1Html: `Free NC help with <span class="lede-accent">no SSN required.</span>`,
    heroSub: "Local food pantries, free and sliding-scale clinics, WIC, diaper banks, clothing closets, and emergency shelters across all 100 NC counties that do not list a Social Security number requirement.",
    navLinksHtml: `<a class="nav-link" href="/counties">All 100 Counties</a>
      <a class="nav-link" href="/guides">Guides</a>
      <a class="nav-link" href="/ayuda/sin-seguro-social">Español</a>
      <a class="nav-link" href="/">Interactive Search</a>`,
    bodyHtml: `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span><span>No SSN Required</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearch" type="search" autocomplete="off" placeholder="Filter featured no-SSN listings by city, county, or need…" aria-label="Filter no-SSN listings" />
      </div>
      <div class="seo-bar-actions">
        <a class="tool-btn tool-btn-primary" href="/?nossn=1">Search all ${noSsnRows.length.toLocaleString()} no-SSN listings →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Print list</span></button>
      </div>
    </div>
    <p class="seo-count-line">Showing <strong id="seoVisibleCount">${featuredNoSsn.length}</strong> featured programs out of <strong>${noSsnRows.length.toLocaleString()}</strong> verified NC listings with no SSN listed. Always call ahead to confirm ID or residency requirements.</p>
  </div>
  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — Free Help Without SSN in North Carolina</h2>
    <p>nc-resources.org/help/no-ssn-required · 24/7 referrals: 2-1-1 · Crisis: 988</p>
  </div>
  <div class="seo-listings">
    <section class="seo-cat-section">
      <div class="seo-cat-head">
        <h2>Featured No-SSN Community Programs Across NC (${featuredNoSsn.length})</h2>
        <a href="/counties">Browse by county →</a>
      </div>
      <div class="results">${featuredNoSsn.map((r) => renderCard(r)).join("\n")}</div>
    </section>
  </div>
  <div id="seoEmptyState" class="empty is-hidden">
    <p><strong>No featured listings match that search.</strong></p>
    <p>Browse <a href="/counties">all 100 NC counties</a> or dial <a href="tel:211"><strong>2-1-1</strong></a>.</p>
  </div>
  ${renderFaqSection(enFaqs, "Assistance Without a Social Security Number in NC — FAQ")}
`,
  });
  fs.writeFileSync(path.join(ROOT, "help", "no-ssn-required.html"), enHtml, "utf8");

  const esFaqs = [
    {
      q: "¿Qué programas de ayuda en Carolina del Norte NO piden número de Seguro Social?",
      a: `Más de ${noSsnRows.length.toLocaleString()} programas en nuestro directorio no piden Seguro Social, incluyendo la mayoría de las despensas de comida, iglesias, bancos de pañales, ropa gratis, refugios de emergencia, oficinas de WIC y clínicas comunitarias con tarifa según ingresos (FQHC).`
    },
    {
      q: "¿Pueden padres sin Seguro Social solicitar ayuda para sus hijos ciudadanos en NC?",
      a: "Sí. Los padres sin SSN pueden solicitar SNAP, Medicaid o WIC únicamente para sus hijos elegibles como padres no solicitantes. Además, WIC y las despensas comunitarias atienden directamente a las familias."
    }
  ];
  const esTitle = `Ayuda Sin Seguro Social en NC (${noSsnRows.length.toLocaleString()} Programas Gratis)`;
  const esDesc = `Encuentra ${noSsnRows.length.toLocaleString()} despensas de comida, clínicas gratis, bancos de pañales, WIC, ropa y refugios en Carolina del Norte que no piden número de Seguro Social (SSN).`;

  const esHtml = pageShell({
    lang: "es",
    pageType: "spanish_no_ssn",
    title: esTitle,
    description: esDesc,
    canonical: esCanonical,
    hreflangs: [
      { lang: "en-US", href: enCanonical },
      { lang: "es-US", href: esCanonical },
      { lang: "x-default", href: enCanonical },
    ],
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        ...orgGraphBase(),
        {
          "@type": "CollectionPage",
          "@id": `${esCanonical}#webpage`,
          url: esCanonical,
          name: esTitle,
          description: esDesc,
          dateModified: generatedAt,
          inLanguage: "es-US",
          isAccessibleForFree: true,
          isPartOf: { "@id": `${SITE}/#website` },
          about: { "@id": `${SITE}/#organization` },
        },
        breadcrumbSchema([
          { name: "NC Resources", url: `${SITE}/` },
          { name: "Español", url: `${SITE}/es` },
          { name: "Sin Seguro Social", url: esCanonical },
        ]),
        buildItemListSchema("Programas Sin Seguro Social en Carolina del Norte", noSsnRows.length, featuredNoSsn),
        faqSchema(esFaqs),
      ],
    },
    heroEyebrow: `Carolina del Norte · ${noSsnRows.length.toLocaleString()} Programas Sin SSN`,
    heroH1Html: `Ayuda gratuita en NC <span class="lede-accent">sin Seguro Social.</span>`,
    heroSub: "Despensas de comida, clínicas comunitarias, WIC, bancos de pañales, ropa gratis y refugios en los 100 condados de Carolina del Norte que no piden número de Seguro Social.",
    navLinksHtml: `<a class="nav-link" href="/es">Inicio Español</a>
      <a class="nav-link" href="/?lang=es">Buscador interactivo</a>
      <a class="nav-link" href="/help/no-ssn-required">English</a>`,
    bodyHtml: `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/es">Español</a><span aria-hidden="true">/</span><span>Sin Seguro Social</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearch" type="search" autocomplete="off" placeholder="Filtrar por ciudad, condado o tipo de ayuda…" aria-label="Filtrar programas sin Seguro Social" />
      </div>
      <div class="seo-bar-actions">
        <a class="tool-btn tool-btn-primary" href="/?lang=es&amp;nossn=1">Buscar los ${noSsnRows.length.toLocaleString()} sin SSN →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Imprimir lista</span></button>
      </div>
    </div>
    <p class="seo-count-line">Mostrando <strong id="seoVisibleCount">${featuredNoSsn.length}</strong> programas destacados de <strong>${noSsnRows.length.toLocaleString()}</strong> recursos verificados sin requisito de SSN listado.</p>
  </div>
  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — Ayuda Sin Seguro Social en Carolina del Norte</h2>
    <p>nc-resources.org/ayuda/sin-seguro-social · Referencias 24/7: 2-1-1 · Crisis: 988 (opción 2)</p>
  </div>
  <div class="seo-listings">
    <section class="seo-cat-section">
      <div class="seo-cat-head">
        <h2>Programas Destacados Sin Seguro Social en NC (${featuredNoSsn.length})</h2>
        <a href="/es">Todas las categorías en español →</a>
      </div>
      <div class="results">${featuredNoSsn.map((r) => renderCard(r, "es")).join("\n")}</div>
    </section>
  </div>
  <div id="seoEmptyState" class="empty is-hidden">
    <p><strong>No hay programas destacados que coincidan con esa búsqueda.</strong></p>
    <p>Prueba el <a href="/?lang=es">buscador interactivo en español</a> o llama al <a href="tel:211"><strong>2-1-1</strong></a>.</p>
  </div>
  ${renderFaqSection(esFaqs, "Preguntas Frecuentes — Ayuda Sin Seguro Social en NC")}
`,
  });
  fs.writeFileSync(path.join(ROOT, "ayuda", "sin-seguro-social.html"), esHtml, "utf8");
}

// ---------- 6E. Generate 14 Spanish Category Pages (/ayuda/<esSlug>) ----------
for (const cat of CATEGORIES) {
  const esMeta = ES_CAT_META[cat.slug];
  if (!esMeta) continue;
  const allCatRows = rowsByBucket.get(cat.bucket) || [];
  const swCatRows = allCatRows.filter((r) => r.county === "Statewide" || r.city === "Statewide").sort((a, b) => rankRow(b) - rankRow(a));
  const localRows = allCatRows.filter((r) => r.county && r.county !== "Statewide").sort((a, b) => rankRow(b) - rankRow(a)).slice(0, 30);
  const featuredAll = [...swCatRows, ...localRows];

  const canonical = `${SITE}/ayuda/${esMeta.esSlug}`;
  const enCanonical = `${SITE}/help/${cat.slug}`;
  registerUrl(canonical, "0.85", "weekly");

  const pageTitle = `${esMeta.esShort} en Carolina del Norte (${allCatRows.length.toLocaleString()} Gratis)`;
  const pageDesc = `Encuentra ${allCatRows.length.toLocaleString()} programas gratuitos de ${esMeta.esShort.toLowerCase()} en Carolina del Norte. Teléfonos reales, direcciones y horarios — gratis, sin cuenta.`;

  const otherEsCats = CATEGORIES.filter((c) => c.slug !== cat.slug && ES_CAT_META[c.slug])
    .map((c) => `<a class="seo-pill-link" href="/ayuda/${ES_CAT_META[c.slug].esSlug}">${escapeHtml(ES_CAT_META[c.slug].esShort)} <span>${(rowsByBucket.get(c.bucket) || []).length.toLocaleString()}</span></a>`)
    .join("\n      ");

  const html = pageShell({
    lang: "es",
    pageType: "spanish_category",
    categoryAttr: cat.bucket,
    title: pageTitle,
    description: pageDesc,
    canonical,
    hreflangs: [
      { lang: "en-US", href: enCanonical },
      { lang: "es-US", href: canonical },
      { lang: "x-default", href: enCanonical },
    ],
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        ...orgGraphBase(),
        {
          "@type": "CollectionPage",
          "@id": `${canonical}#webpage`,
          url: canonical,
          name: pageTitle,
          description: pageDesc,
          dateModified: generatedAt,
          inLanguage: "es-US",
          isAccessibleForFree: true,
          isPartOf: { "@id": `${SITE}/#website` },
          about: { "@id": `${SITE}/#organization` },
        },
        breadcrumbSchema([
          { name: "NC Resources", url: `${SITE}/` },
          { name: "Español", url: `${SITE}/es` },
          { name: esMeta.esShort, url: canonical },
        ]),
        buildItemListSchema(`${esMeta.esShort} en Carolina del Norte`, allCatRows.length, featuredAll),
        faqSchema(esMeta.esFaqs),
      ],
    },
    heroEyebrow: `Directorio en Español · ${allCatRows.length.toLocaleString()} Programas Verificados`,
    heroH1Html: escapeHtml(esMeta.esH1),
    heroSub: esMeta.esIntro,
    navLinksHtml: `<a class="nav-link" href="/es">Inicio Español</a>
      <a class="nav-link" href="/ayuda/sin-seguro-social">Sin Seguro Social</a>
      <a class="nav-link" href="/help/${cat.slug}">English</a>`,
    bodyHtml: `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/es">Español</a><span aria-hidden="true">/</span><span>${escapeHtml(esMeta.esShort)}</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearch" type="search" autocomplete="off" placeholder="Filtrar por ciudad, condado o nombre…" aria-label="Filtrar programas en esta página" />
      </div>
      <div class="seo-bar-actions">
        <a class="tool-btn tool-btn-primary" href="/?lang=es&amp;need=${encodeURIComponent(cat.bucket)}">Buscar los ${allCatRows.length.toLocaleString()} en el directorio →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Imprimir lista</span></button>
      </div>
    </div>
    <p class="seo-count-line">Mostrando <strong id="seoVisibleCount">${featuredAll.length}</strong> programas destacados de <strong>${allCatRows.length.toLocaleString()}</strong> recursos verificados en Carolina del Norte.</p>
  </div>
  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — ${escapeHtml(esMeta.esH1)}</h2>
    <p>nc-resources.org/ayuda/${esMeta.esSlug} · Llama antes de ir · Referencias 24/7: 2-1-1</p>
  </div>
  <div class="seo-listings">
    ${swCatRows.length ? `<section class="seo-cat-section">
      <div class="seo-cat-head">
        <h2>Programas Estatales en Todo NC (${swCatRows.length})</h2>
        <a href="/?lang=es&amp;city=Statewide">Ver todos los estatales →</a>
      </div>
      <div class="results">${swCatRows.map((r) => renderCard(r, "es")).join("\n")}</div>
    </section>` : ""}
    <section class="seo-cat-section">
      <div class="seo-cat-head">
        <h2>Agencias Locales Destacadas en Carolina del Norte (${localRows.length})</h2>
        <a href="/?lang=es&amp;need=${encodeURIComponent(cat.bucket)}">Explorar los ${allCatRows.length.toLocaleString()} →</a>
      </div>
      <div class="results">${localRows.map((r) => renderCard(r, "es")).join("\n")}</div>
    </section>
  </div>
  <div id="seoEmptyState" class="empty is-hidden">
    <p><strong>No hay programas destacados que coincidan con esa búsqueda.</strong></p>
    <p>Busca en <a href="/?lang=es&amp;need=${encodeURIComponent(cat.bucket)}">los ${allCatRows.length.toLocaleString()} programas</a> o llama al <a href="tel:211"><strong>2-1-1</strong></a>.</p>
  </div>
  ${renderFaqSection(esMeta.esFaqs, `${esMeta.esShort} en Carolina del Norte — Preguntas Frecuentes`)}
  <section class="seo-directory-block">
    <h2>Otras Categorías de Ayuda en Español</h2>
    <div class="seo-link-grid">
      ${otherEsCats}
    </div>
  </section>
`,
  });

  fs.writeFileSync(path.join(ROOT, "ayuda", `${esMeta.esSlug}.html`), html, "utf8");
}

// ---------- 6F. Generate Top 20 Spanish City Pages (/ciudad/<city>-nc) ----------
for (const city of topSpanishCities) {
  const slug = `${slugify(city)}-nc`;
  const canonical = `${SITE}/ciudad/${slug}`;
  const enCanonical = `${SITE}/city/${slug}`;
  registerUrl(canonical, "0.82", "weekly");

  const cityRows = rowsByCity.get(city) || [];
  const grouped = groupByCategoryOrder(cityRows);
  const parentCounty = primaryCountyForCity(city);
  const foodCount = cityRows.filter((r) => r.bucket === "Food & Meals").length;
  const housingCount = cityRows.filter((r) => r.bucket === "Rent / Housing Assistance" || r.bucket === "Shelter").length;
  const healthCount = cityRows.filter((r) => r.bucket === "Healthcare / Medicaid").length;

  const pageTitle = `Ayuda Gratis en ${city}, NC — Comida, Renta y Clínicas (${cityRows.length})`;
  const pageDesc = `${cityRows.length} programas gratuitos verificados en ${city}, NC: ${foodCount} despensas de comida, ${housingCount} ayuda de renta y refugio, y ${healthCount} clínicas médicas. Gratis, sin cuenta.`;

  const faqs = [
    {
      q: `¿Dónde puedo conseguir comida gratis en ${city}, NC?`,
      a: `Tenemos ${foodCount} despensas de alimentos, bancos de comida y comedores verificados directamente en ${city}, NC. La mayoría no pide Seguro Social; llama antes de ir o marca al 2-1-1 (español disponible).`
    },
    {
      q: `¿Dónde pedir ayuda de renta, facturas o clínicas gratis en ${city}, NC?`,
      a: `Explora los ${housingCount} recursos de renta y refugio y las ${healthCount} clínicas de salud en ${city} en esta página, o usa nuestro buscador interactivo en español.`
    }
  ];

  const MAX_ES_CITY = 8;
  const shownCount = grouped.reduce((sum, g) => sum + Math.min(g.rows.length, MAX_ES_CITY), 0);
  const sectionsHtml = grouped.map(({ cat, rows }) => {
    const shown = rows.slice(0, MAX_ES_CITY);
    const more = rows.length - shown.length;
    const esMeta = ES_CAT_META[cat.slug];
    const catName = esMeta ? esMeta.esShort : cat.esTitle;
    const interactive = `/?lang=es&city=${encodeURIComponent(city)}&need=${encodeURIComponent(cat.bucket)}`;
    return `<section class="seo-cat-section" id="${cat.slug}">
      <div class="seo-cat-head">
        <h2>${escapeHtml(catName)} en ${escapeHtml(city)}, NC (${rows.length})</h2>
        <a href="${escapeHtml(interactive)}">Ver todos (${rows.length}) →</a>
      </div>
      <div class="results">${shown.map((r) => renderCard(r, "es")).join("\n")}</div>
      ${more > 0 ? `<div class="load-more-wrap"><a class="load-more-btn" href="${escapeHtml(interactive)}">Ver los ${rows.length} recursos de ${escapeHtml(catName)} en ${escapeHtml(city)} (+${more} más) →</a></div>` : ""}
    </section>`;
  }).join("\n");

  const html = pageShell({
    lang: "es",
    pageType: "spanish_city",
    countyAttr: parentCounty,
    cityAttr: city,
    title: pageTitle,
    description: pageDesc,
    canonical,
    hreflangs: [
      { lang: "en-US", href: enCanonical },
      { lang: "es-US", href: canonical },
      { lang: "x-default", href: enCanonical },
    ],
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        ...orgGraphBase(),
        {
          "@type": "CollectionPage",
          "@id": `${canonical}#webpage`,
          url: canonical,
          name: pageTitle,
          description: pageDesc,
          dateModified: generatedAt,
          inLanguage: "es-US",
          isAccessibleForFree: true,
          isPartOf: { "@id": `${SITE}/#website` },
          about: { "@type": "City", name: `${city}, North Carolina` },
        },
        breadcrumbSchema([
          { name: "NC Resources", url: `${SITE}/` },
          { name: "Español", url: `${SITE}/es` },
          { name: `${city}, NC`, url: canonical },
        ]),
        buildItemListSchema(`Programas de Ayuda en ${city}, NC`, cityRows.length, cityRows.slice().sort((a, b) => rankRow(b) - rankRow(a))),
        faqSchema(faqs),
      ],
    },
    heroEyebrow: `${city}, Carolina del Norte · ${cityRows.length} Recursos Verificados`,
    heroH1Html: `Ayuda gratuita en <span class="lede-accent">${escapeHtml(city)}, NC.</span>`,
    heroSub: `Teléfonos, direcciones y horarios verificados para despensas de comida (${foodCount}), renta y refugio (${housingCount}), clínicas (${healthCount}) y apoyo familiar en ${city}.`,
    navLinksHtml: `<a class="nav-link" href="/es">Inicio Español</a>
      <a class="nav-link" href="/ayuda/sin-seguro-social">Sin Seguro Social</a>
      <a class="nav-link" href="/city/${slug}">English</a>`,
    bodyHtml: `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/es">Español</a><span aria-hidden="true">/</span><span>${escapeHtml(city)}, NC</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearch" type="search" autocomplete="off" placeholder="Buscar en ${cityRows.length} recursos de ${escapeHtml(city)}, NC…" aria-label="Filtrar recursos en ${escapeHtml(city)}" />
      </div>
      <div class="seo-bar-actions">
        <a class="tool-btn tool-btn-primary" href="/?lang=es&amp;city=${encodeURIComponent(city)}">Buscador interactivo →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Imprimir lista</span></button>
      </div>
    </div>
    <p class="seo-count-line">Mostrando <strong id="seoVisibleCount">${shownCount}</strong> programas destacados (${cityRows.length} en total en ${escapeHtml(city)}, NC).</p>
  </div>
  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — Ayuda Gratis en ${escapeHtml(city)}, NC (${cityRows.length})</h2>
    <p>nc-resources.org/ciudad/${slug} · Llama antes de ir · Referencias 24/7: 2-1-1</p>
  </div>
  <div class="seo-listings">${sectionsHtml}</div>
  <div id="seoEmptyState" class="empty is-hidden">
    <p><strong>No hay programas que coincidan con esa búsqueda en ${escapeHtml(city)}.</strong></p>
    <p>Prueba el <a href="/?lang=es&amp;city=${encodeURIComponent(city)}">directorio interactivo</a> o llama al <a href="tel:211"><strong>2-1-1</strong></a>.</p>
  </div>
  ${renderFaqSection(faqs, `Ayuda Comunitaria en ${city}, NC — Preguntas Frecuentes`)}
  <section class="seo-directory-block">
    <h2>Otras Ciudades en Carolina del Norte (Español)</h2>
    <div class="seo-link-grid">
      ${topSpanishCities.filter((c) => c !== city).map((c) => `<a class="seo-pill-link" href="/ciudad/${slugify(c)}-nc">${escapeHtml(c)}, NC <span>${(rowsByCity.get(c) || []).length}</span></a>`).join("\n      ")}
    </div>
  </section>
`,
  });

  fs.writeFileSync(path.join(ROOT, "ciudad", `${slug}.html`), html, "utf8");
}

// ---------- 6G. Generate NC Action Guides Hub (/guides) & 5 Guide Pages (/guides/<slug>) ----------
{
  const hubCanonical = `${SITE}/guides`;
  registerUrl(hubCanonical, "0.9", "weekly");

  const guideCardsHtml = NC_GUIDES.map((g) => {
    const cat = CAT_BY_BUCKET[g.bucket] || { icon: "other", tone: "blue" };
    return `<a class="scenario-card" href="/guides/${g.slug}" data-tone="${cat.tone}">
      <span class="scenario-icon">${ICONS[cat.icon] || ICONS.other}</span>
      <span class="scenario-copy">
        <strong>${escapeHtml(g.title)}</strong>
        <span>${escapeHtml(g.description)}</span>
      </span>
      <span class="scenario-arrow">${ICONS.arrow}</span>
    </a>`;
  }).join("\n      ");

  const hubHtml = pageShell({
    pageType: "guides_hub",
    title: "North Carolina Help Guides — SNAP, LIEAP, Rent & Clinics",
    description: "Plain-language step-by-step guides to applying for NC SNAP food stamps, LIEAP & CIP utility bill help, emergency rent & eviction defense, free medical/dental care, and homeless shelters.",
    canonical: hubCanonical,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        ...orgGraphBase(),
        {
          "@type": "CollectionPage",
          "@id": `${hubCanonical}#webpage`,
          url: hubCanonical,
          name: "North Carolina Help Guides — SNAP, LIEAP, Rent & Clinics",
          description: "Plain-language step-by-step guides to applying for NC SNAP food stamps, LIEAP & CIP utility bill help, emergency rent & eviction defense, free medical/dental care, and homeless shelters.",
          dateModified: generatedAt,
          inLanguage: "en-US",
          isAccessibleForFree: true,
          isPartOf: { "@id": `${SITE}/#website` },
          about: { "@id": `${SITE}/#organization` },
        },
        breadcrumbSchema([
          { name: "NC Resources", url: `${SITE}/` },
          { name: "Action Guides", url: hubCanonical },
        ]),
      ],
    },
    heroEyebrow: "Step-by-Step North Carolina Action Guides",
    heroH1Html: `How to apply for <span class="lede-accent">NC emergency help.</span>`,
    heroSub: "Plain-language checklists, official portals, documents to bring, and direct local links for North Carolina's biggest assistance programs.",
    bodyHtml: `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span><span>Action Guides</span>
    </nav>
    <p class="seo-count-line">Every guide pairs official North Carolina programs with verified local agencies across all 100 counties.</p>
  </div>
  <section class="home-discovery">
    <div class="scenarios-grid">${guideCardsHtml}</div>
  </section>
  <section class="seo-directory-block">
    <h2>More Quick Hubs</h2>
    <div class="seo-link-grid">
      <a class="seo-pill-link" href="/help/no-ssn-required">No-SSN Assistance in NC <span>${noSsnRows.length.toLocaleString()}</span></a>
      <a class="seo-pill-link" href="/statewide">Statewide NC Programs <span>${statewideRows.length}</span></a>
      <a class="seo-pill-link" href="/counties">All 100 NC Counties <span>100</span></a>
      <a class="seo-pill-link" href="/es">Guía en Español <span>ES</span></a>
    </div>
  </section>
`,
  });
  fs.writeFileSync(path.join(ROOT, "guides", "index.html"), hubHtml, "utf8");

  for (const g of NC_GUIDES) {
    const canonical = `${SITE}/guides/${g.slug}`;
    registerUrl(canonical, "0.88", "weekly");
    const cat = CAT_BY_BUCKET[g.bucket];
    const trueSw = statewideRows.filter((r) => r.county === "Statewide" && (r.bucket || "Other") === g.bucket);
    const swCatRows = (trueSw.length ? trueSw : statewideRows.filter((r) => (r.bucket || "Other") === g.bucket)).slice(0, 8);

    const stepsHtml = g.steps
      .map((s, idx) => `<div class="guide-step"><span class="guide-step-num">${idx + 1}</span><div><h3>${escapeHtml(s.title)}</h3><p>${escapeHtml(s.body)}</p></div></div>`)
      .join("\n        ");

    const bringHtml = g.bringList.map((item) => `<li>${escapeHtml(item)}</li>`).join("\n        ");
    const topLocalCityLinks = topCities
      .filter((c) => cat && cityCatKeys.has(`${c}|${cat.slug}`))
      .slice(0, 16)
      .map((c) => `<a class="seo-pill-link" href="/local/${slugify(c)}-nc-${cat.slug}">${escapeHtml(c)}, NC</a>`)
      .join("\n      ");

    const otherGuidesHtml = NC_GUIDES.filter((o) => o.slug !== g.slug)
      .map((o) => `<a class="seo-pill-link" href="/guides/${o.slug}">${escapeHtml(o.title)}</a>`)
      .join("\n      ");

    const guideHtml = pageShell({
      ogType: "article",
      pageType: "guide",
      categoryAttr: g.bucket,
      title: g.title.length <= 57 ? `${g.title} | NC Resources` : g.title,
      description: g.description,
      canonical,
      jsonLd: {
        "@context": "https://schema.org",
        "@graph": [
          ...orgGraphBase(),
          {
            "@type": "Article",
            "@id": `${canonical}#article`,
            headline: g.title,
            description: g.description,
            datePublished: generatedAt,
            dateModified: generatedAt,
            inLanguage: "en-US",
            author: { "@id": `${SITE}/#organization` },
            publisher: { "@id": `${SITE}/#organization` },
            mainEntityOfPage: canonical,
          },
          breadcrumbSchema([
            { name: "NC Resources", url: `${SITE}/` },
            { name: "Action Guides", url: hubCanonical },
            { name: g.title, url: canonical },
          ]),
          faqSchema(g.faqs),
        ],
      },
      heroEyebrow: g.eyebrow,
      heroH1Html: g.h1,
      heroSub: g.intro,
      navLinksHtml: `<a class="nav-link" href="/guides">All Guides</a>
      <a class="nav-link" href="/counties">All 100 Counties</a>
      <a class="nav-link" href="/help/no-ssn-required">No-SSN Help</a>
      <a class="nav-link" href="/">Interactive Search</a>`,
      bodyHtml: `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span>
      <a href="/guides">Action Guides</a><span aria-hidden="true">/</span>
      <span>${escapeHtml(g.title)}</span>
    </nav>
    <div class="seo-bar-actions">
      ${cat ? `<a class="tool-btn tool-btn-primary" href="/help/${cat.slug}">Browse all NC ${escapeHtml(cat.shortTitle)} listings →</a>` : ""}
      <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Print guide</span></button>
    </div>
  </div>

  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — ${escapeHtml(g.title)}</h2>
    <p>nc-resources.org/guides/${g.slug} · 24/7 referrals: 2-1-1 · Crisis: 988</p>
  </div>

  <article class="guide-article">
    <div class="guide-callout"><strong>Quick Action:</strong> ${escapeHtml(g.callout)}</div>
    <h2>Step-by-Step Checklist</h2>
    <div class="guide-steps">
      ${stepsHtml}
    </div>
    <h2>What to Have Ready When You Call or Apply</h2>
    <ul>
      ${bringHtml}
    </ul>
  </article>

  ${swCatRows.length ? `<div class="seo-listings">
    <section class="seo-cat-section">
      <div class="seo-cat-head">
        <h2>Verified Statewide NC Programs (${swCatRows.length})</h2>
        <a href="/statewide">View all ${statewideRows.length} statewide programs →</a>
      </div>
      <div class="results">${swCatRows.map((r) => renderCard(r)).join("\n")}</div>
    </section>
  </div>` : ""}

  ${topLocalCityLinks ? `<section class="seo-directory-block">
    <h2>Local ${escapeHtml(cat.shortTitle)} Pages by NC City</h2>
    <div class="seo-link-grid">
      ${topLocalCityLinks}
    </div>
  </section>` : ""}

  ${renderFaqSection(g.faqs, "Frequently Asked Questions")}

  <section class="seo-directory-block">
    <h2>More North Carolina Action Guides</h2>
    <div class="seo-link-grid">
      ${otherGuidesHtml}
    </div>
  </section>
`,
    });

    fs.writeFileSync(path.join(ROOT, "guides", `${g.slug}.html`), guideHtml, "utf8");
  }
}

// ---------- 7. Rebuild index.html with full SEO, pre-rendered grids, crawl directory & strict CSP GA4 ----------
{
  const canonical = `${SITE}/`;
  const pageTitle = "NC Resources — Free Food, Rent, Utility & Clinic Help in NC";
  const pageDesc = `Free directory of ${totalListings.toLocaleString()} verified food pantries, emergency rent & utility bill help, shelters, mental health crisis lines, childcare, WIC, dental & medical clinics across all 100 North Carolina counties.`;

  const homeFaqs = [
    {
      q: "How do I find free food, rent, or utility help near me in North Carolina?",
      a: "Select your city or county above and choose what you need (Food & Meals, Rent / Housing, Utilities, Shelter, Healthcare, or Family Support), or browse your county page directly. Every listing shows verified phone numbers, addresses, hours, and eligibility."
    },
    {
      q: "Is NC Resources completely free and private?",
      a: "Yes. NC Resources is an independent, ad-free public service directory with no login required. Your saved shortlist stays strictly on your own device and can be printed or texted in one tap."
    },
    {
      q: "Can I find assistance programs in North Carolina that don't require a Social Security number?",
      a: "Yes. Programs that ask for a Social Security card or SSN are clearly marked in red, and you can tap the 'No SSN required' filter on any search results to find pantries, clinics, and support open without an SSN."
    },
    {
      q: "What if I need emergency help right now in North Carolina?",
      a: "For life-threatening emergencies dial 911. For 24/7 free, confidential community referrals across all 100 NC counties dial 2-1-1. For 24/7 mental health or crisis support call or text 988 (Veterans press 1, Español press 2)."
    }
  ];

  const homeJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ...orgGraphBase(),
      {
        "@type": "CollectionPage",
        "@id": `${SITE}/#webpage`,
        url: `${SITE}/`,
        name: pageTitle,
        description: pageDesc,
        dateModified: generatedAt,
        inLanguage: ["en-US", "es-US"],
        isAccessibleForFree: true,
        isPartOf: { "@id": `${SITE}/#website` },
        about: { "@id": `${SITE}/#organization` },
      },
      faqSchema(homeFaqs),
    ],
  };

  const preRenderedScenarios = SCENARIOS.map((sc) => {
    const cat = CAT_BY_BUCKET[sc.bucket];
    return `<a class="scenario-card" href="/help/${cat.slug}" data-scenario-bucket="${escapeHtml(sc.bucket)}" data-tone="${sc.tone}">
        <span class="scenario-icon">${ICONS[sc.icon] || ICONS.other}</span>
        <span class="scenario-copy">
          <strong>${escapeHtml(sc.titleEn)}</strong>
          <span>${escapeHtml(sc.subEn)}</span>
        </span>
        <span class="scenario-arrow">${ICONS.arrow}</span>
      </a>`;
  }).join("\n        ");

  const preRenderedCategories = CATEGORIES.map((c) => {
    const count = (rowsByBucket.get(c.bucket) || []).length;
    return `<a class="cat-card" href="/help/${c.slug}" data-bucket="${escapeHtml(c.bucket)}" data-tone="${c.tone}">
          <span class="cat-icon">${ICONS[c.icon] || ICONS.other}</span>
          <span class="cat-body">
            <span class="cat-top">
              <span class="cat-title">${escapeHtml(c.shortTitle)}</span>
              <span class="cat-count">${count.toLocaleString()}</span>
            </span>
            <span class="cat-desc">${escapeHtml(c.desc)}</span>
          </span>
        </a>`;
  }).join("\n        ");

  const homeTopCitiesHtml = topCities.slice(0, 20)
    .map((c) => `<a class="seo-pill-link" href="/city/${slugify(c)}-nc">${escapeHtml(c)}, NC <span>${(rowsByCity.get(c) || []).length}</span></a>`)
    .join("\n          ");

  const homeTopCountiesHtml = POPULAR_COUNTIES.slice(0, 24)
    .map((c) => `<a class="seo-pill-link" href="/county/${slugify(c)}-county-nc">${escapeHtml(c)} County <span>${(rowsByCounty.get(c) || []).length}</span></a>`)
    .join("\n          ");

  const homeCatsLinksHtml = CATEGORIES
    .map((c) => `<a class="seo-pill-link" href="/help/${c.slug}">${escapeHtml(c.shortTitle)} <span>${(rowsByBucket.get(c.bucket) || []).length.toLocaleString()}</span></a>`)
    .join("\n          ");

  const indexHtml = `<!DOCTYPE html>
<html lang="en" data-page-type="home">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#081C36" />
<meta name="color-scheme" content="light" />
<meta name="description" content="${escapeHtml(pageDesc)}" />
<meta name="robots" content="index, follow" />
<meta name="google-site-verification" content="${GSC_VERIFY}" />
<meta property="og:title" content="${escapeHtml(pageTitle)}" />
<meta property="og:description" content="Find free food, shelter, rent &amp; utility help, crisis support, childcare, diapers, transportation, and healthcare across all 100 North Carolina counties." />
<meta property="og:type" content="website" />
<meta property="og:url" content="${SITE}/" />
<meta property="og:site_name" content="NC Resources" />
<meta property="og:locale" content="en_US" />
<meta property="og:locale:alternate" content="es_US" />
<meta property="og:image" content="${SITE}/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="NC Resources — Free community help across all 100 North Carolina counties" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
<meta name="twitter:description" content="${escapeHtml(pageDesc)}" />
<meta name="twitter:image" content="${SITE}/og-image.png" />
<link rel="canonical" href="${canonical}" />
<link rel="alternate" hreflang="en-US" href="${SITE}/" />
<link rel="alternate" hreflang="es-US" href="${SITE}/es" />
<link rel="alternate" hreflang="x-default" href="${SITE}/" />
<title>${escapeHtml(pageTitle)}</title>
<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml" />
<link rel="manifest" href="/manifest.webmanifest" />
<link rel="stylesheet" href="/styles.css?v=${CSS_VER}" />
<link rel="preload" href="/data.json" as="fetch" type="application/json" crossorigin="anonymous" />
<script src="/analytics.js?v=${ANALYTICS_VER}" defer></script>
<script type="application/ld+json">
${safeJsonLd(homeJsonLd)}
</script>
</head>
<body>

<a class="skip-link" href="#app" data-i18n="skipLink">Skip to search &amp; filters</a>

<div class="urgent-bar" role="region" aria-label="24/7 Urgent Help">
  <div class="urgent-bar-inner">
    <span class="urgent-label">
      <span class="live-dot" aria-hidden="true"></span>
      <span data-i18n="urgentLabel">Need help right now?</span>
    </span>
    <div class="urgent-links">
      <a href="tel:911" class="urgent-pill urgent-911"><strong>911</strong> <span data-i18n="urgent911">Emergency</span></a>
      <a href="tel:211" class="urgent-pill"><strong>2-1-1</strong> <span data-i18n="urgent211">24/7 Referrals</span></a>
      <a href="tel:988" class="urgent-pill"><strong>988</strong> <span data-i18n="urgent988">Crisis Lifeline</span></a>
    </div>
  </div>
</div>

<header class="hero">
  <div class="hero-accent" aria-hidden="true"></div>
  <div class="hero-glow" aria-hidden="true"></div>

  <div class="hero-inner">
    <a href="/" class="brand" aria-label="NC Resources home">
      <span class="brand-halo">
        <img src="/favicon.svg?v=2" class="brand-logo" width="44" height="44" alt="" aria-hidden="true" />
      </span>
      <span class="brand-text">
        <strong>NC Resources</strong>
        <em data-i18n="brandTagline">Free community help · All 100 NC counties</em>
      </span>
    </a>
    <nav class="hero-nav" aria-label="Primary">
      <button type="button" class="nav-saved is-hidden" id="navSavedBtn" aria-label="View saved list">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
        <span data-i18n="navSaved">Saved</span>
        <span class="saved-badge" id="navSavedCount">0</span>
      </button>
      <div class="lang-switch" role="group" aria-label="Language">
        <button type="button" class="lang-btn is-active" data-lang="en" aria-pressed="true">EN</button>
        <button type="button" class="lang-btn" data-lang="es" aria-pressed="false">ES</button>
      </div>
      <a class="nav-link" href="/counties">Counties</a>
      <a class="nav-link" href="/guides">Guides</a>
      <a class="nav-link" href="/about" data-i18n="navAbout">About</a>
    </nav>
  </div>

  <div class="hero-copy">
    <div class="hero-eyebrow" data-i18n="heroEyebrow">Independent · Free · No Login · No Ads</div>
    <h1 class="lede">
      <span data-i18n="heroTitleLead">Free community help across</span>
      <span class="lede-accent" data-i18n="heroTitleAccent">North Carolina.</span>
    </h1>
    <p class="lede-sub" data-i18n="heroSub">Real phone numbers, addresses, and hours for food, housing, utility bills, healthcare, and family support — built for families and social workers.</p>

    <div class="hero-metrics" aria-label="Directory coverage">
      <div class="metric-card">
        <strong id="statTotal">${totalListings.toLocaleString()}</strong>
        <span data-i18n="statPrograms">Verified listings</span>
      </div>
      <div class="metric-card">
        <strong>100 / 100</strong>
        <span data-i18n="statCounties">NC counties</span>
      </div>
      <div class="metric-card">
        <strong id="statCities">${totalCities}</strong>
        <span data-i18n="statCities">Cities &amp; towns</span>
      </div>
      <div class="metric-card">
        <strong id="statBuckets">${totalBuckets}</strong>
        <span data-i18n="statCategories">Help categories</span>
      </div>
    </div>
  </div>

  <svg class="hero-ridge" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
    <path class="ridge-back" d="M0,76 C180,28 340,95 540,62 C760,26 940,86 1160,46 C1290,22 1380,44 1440,58 L1440,120 L0,120 Z"/>
    <path class="ridge-mid" d="M0,92 C220,52 400,104 640,74 C860,46 1060,96 1260,64 C1350,50 1410,64 1440,74 L1440,120 L0,120 Z"/>
    <path class="ridge-front" d="M0,106 C280,82 520,114 820,94 C1060,78 1260,106 1440,92 L1440,120 L0,120 Z"/>
  </svg>
</header>

<main id="app">
  <noscript>
    <div class="noscript-fallback">
      <p><strong>JavaScript is disabled — browse our static county &amp; category directories below.</strong></p>
      <p>View <a href="/counties">all 100 NC counties</a> or <a href="/statewide">statewide NC programs</a>. For 24/7 free referrals across NC, dial <a href="tel:211">2-1-1</a>. For mental health crisis support, call or text <a href="tel:988">988</a>. For emergencies, dial <a href="tel:911">911</a>.</p>
    </div>
  </noscript>

  <section class="filters-shell" aria-label="Filter agencies">
    <div class="filters">
      <div class="field field-mode">
        <span class="field-label" id="placeTypeLabel" data-i18n="labelWhere">Browse by</span>
        <div class="segmented" role="group" aria-labelledby="placeTypeLabel">
          <button type="button" class="seg-btn is-active" data-place-type="city" aria-pressed="true" data-i18n="optCity">City</button>
          <button type="button" class="seg-btn" data-place-type="county" aria-pressed="false" data-i18n="optCounty">County</button>
        </div>
        <select id="placeType" class="visually-hidden" aria-labelledby="placeTypeLabel" tabindex="-1">
          <option value="city">City</option>
          <option value="county">County</option>
        </select>
      </div>

      <label class="field grow">
        <span class="field-label" id="placeValueLabel" data-i18n="optCity">City</span>
        <select id="placeValue" aria-labelledby="placeValueLabel">
          <option value="">Any city</option>
        </select>
      </label>

      <label class="field grow">
        <span class="field-label" id="bucketLabel" data-i18n="labelNeed">What you need</span>
        <select id="bucket" aria-labelledby="bucketLabel">
          <option value="">Any kind of help</option>
        </select>
      </label>

      <label class="field grow search-field">
        <span class="field-label" id="searchLabel" data-i18n="labelSearch">Search by name, program, or keyword</span>
        <span class="search-wrap">
          <svg class="search-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input id="search" type="search" autocomplete="off" inputmode="search" aria-labelledby="searchLabel" placeholder="e.g. WIC, dental, food bank, rent, shelter" />
        </span>
      </label>

      <button id="clear" class="btn-clear" type="button" aria-label="Clear all filters" data-i18n="btnClear">Clear</button>
    </div>

    <div class="quick-places" id="quickPlaces" aria-label="Quick select area">
      <span class="quick-label" data-i18n="quickAreas">Popular NC areas:</span>
      <div class="quick-chips" id="quickPlaceChips"></div>
    </div>
  </section>

  <div class="print-header" id="printHeader" aria-hidden="true"></div>

  <section class="toolbar is-hidden" id="toolbar">
    <div class="toolbar-top">
      <div class="status" id="status" role="status" aria-live="polite"></div>
      <div class="toolbar-actions">
        <button type="button" id="allCategoriesBtn" class="tool-btn" data-i18n="btnAllCategories">All categories</button>
        <button type="button" id="copyListBtn" class="tool-btn is-hidden" data-i18n="btnCopySaved">Copy saved list</button>
        <button type="button" id="printBtn" class="tool-btn tool-btn-primary">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/></svg>
          <span data-i18n="btnPrint">Print list</span>
        </button>
      </div>
    </div>
    <div class="toolbar-bottom">
      <div class="active-pills" id="activePills"></div>
      <div class="quick-toggles" role="group" aria-label="Refine results">
        <button type="button" class="refine-pill" id="toggleVerified" aria-pressed="false" data-i18n="refineVerified">Verified recently</button>
        <button type="button" class="refine-pill" id="togglePhone" aria-pressed="false" data-i18n="refinePhone">Has phone</button>
        <button type="button" class="refine-pill" id="toggleWebsite" aria-pressed="false" data-i18n="refineWebsite">Has website</button>
        <button type="button" class="refine-pill" id="toggleNoSsn" aria-pressed="false" data-i18n="refineNoSsn">No SSN required</button>
        <button type="button" class="refine-pill refine-pill-ssn" id="toggleOnlySsn" aria-pressed="false" data-i18n="refineOnlySsn">Requires SSN</button>
      </div>
    </div>
  </section>

  <section class="home-discovery" id="homeDiscovery" aria-label="Explore help">
    <div class="scenarios-block">
      <div class="section-head">
        <span class="section-kicker" data-i18n="scenariosKicker">Start here</span>
        <h2 data-i18n="scenariosHeading">What can we help with today?</h2>
        <p data-i18n="scenariosSub">One-tap shortcuts for the most urgent needs facing North Carolina families.</p>
      </div>
      <div class="scenarios-grid" id="scenariosGrid">
        ${preRenderedScenarios}
      </div>
    </div>

    <div class="categories-block">
      <div class="section-head">
        <span class="section-kicker" data-i18n="browseKicker">Full directory</span>
        <h2 data-i18n="browseHeading">Browse all ${totalBuckets} help categories</h2>
        <p data-i18n="browseSub">Tap any category to explore local offices, pantries, clinics, and statewide programs.</p>
      </div>
      <div class="category-grid" id="categoryGrid">
        ${preRenderedCategories}
      </div>
    </div>

    <div class="statewide-spotlight">
      <div class="spotlight-top">
        <div class="spotlight-copy">
          <span class="spotlight-eyebrow" data-i18n="spotlightEyebrow">Available in all 100 NC counties</span>
          <h3 data-i18n="spotlightTitle">Statewide programs you can apply for today</h3>
          <p data-i18n="spotlightSub">Whether you live in a major city or a rural mountain or coastal county, these statewide programs serve every NC resident.</p>
        </div>
        <button type="button" class="spotlight-btn" id="viewStatewideBtn" data-i18n="spotlightBtn">Browse all statewide programs →</button>
      </div>

      <div class="spotlight-cards">
        <a href="https://epass.nc.gov/" target="_blank" rel="noopener" class="mini-spot">
          <span class="mini-spot-tag" data-i18n="spotTag1">Online Portal</span>
          <strong>NC ePASS Benefits</strong>
          <span data-i18n="spotDesc1">Apply for SNAP, Medicaid, LIEAP heating aid &amp; Work First.</span>
        </a>
        <a href="https://www.ncworks.gov/" target="_blank" rel="noopener" class="mini-spot">
          <span class="mini-spot-tag" data-i18n="spotTag2">Jobs &amp; Training</span>
          <strong>NCWorks Online</strong>
          <span data-i18n="spotDesc2">Free job search, resume help &amp; career training statewide.</span>
        </a>
        <a href="tel:+18663311348" class="mini-spot">
          <span class="mini-spot-tag" data-i18n="spotTag3">Free Prescriptions</span>
          <strong>NC MedAssist</strong>
          <span data-i18n="spotDesc3">Free mail-order medicine for uninsured NC residents.</span>
        </a>
      </div>
    </div>

    <div class="home-seo-directory">
      <section class="seo-directory-block">
        <h2>Browse North Carolina Help by County</h2>
        <p>Direct local guides for every NC county — or view the <a href="/counties">complete A–Z index of all 100 North Carolina counties</a> and <a href="/statewide">all ${statewideRows.length} statewide NC programs</a>.</p>
        <div class="seo-link-grid">
          ${homeTopCountiesHtml}
        </div>
      </section>

      <section class="seo-directory-block">
        <h2>Browse Help in Major NC Cities</h2>
        <p>Fast local directories for North Carolina's largest cities and regional hubs:</p>
        <div class="seo-link-grid">
          ${homeTopCitiesHtml}
        </div>
      </section>

      <section class="seo-directory-block">
        <h2>NC Resource Guides by Category</h2>
        <p>Dedicated statewide &amp; county-by-county guides for every type of assistance (<a href="/es">Ver guía en Español →</a>):</p>
        <div class="seo-link-grid">
          ${homeCatsLinksHtml}
        </div>
      </section>

      <section class="seo-directory-block">
        <h2>NC Action Guides &amp; No-SSN Assistance</h2>
        <p>Step-by-step checklists for North Carolina's largest emergency assistance programs, plus programs that do not require a Social Security number:</p>
        <div class="seo-link-grid">
          <a class="seo-pill-link" href="/help/no-ssn-required">No-SSN Assistance in NC <span>${noSsnRows.length.toLocaleString()}</span></a>
          <a class="seo-pill-link" href="/ayuda/sin-seguro-social">Ayuda Sin Seguro Social (ES) <span>ES</span></a>
          ${NC_GUIDES.map((g) => `<a class="seo-pill-link" href="/guides/${g.slug}">${escapeHtml(g.title)}</a>`).join("\n          ")}
        </div>
      </section>

      ${renderFaqSection(homeFaqs, "Frequently Asked Questions")}
    </div>
  </section>

  <h2 class="visually-hidden" data-i18n="resultsHeading">Results</h2>
  <section id="results" class="results"></section>

  <section id="statewideSection" class="statewide-results is-hidden" aria-label="Statewide programs">
    <div class="statewide-results-head">
      <div>
        <span class="statewide-tag" data-i18n="statewideBadge">Statewide NC</span>
        <h3 id="statewideHeading" data-i18n="alsoStatewide">Also available in every NC county</h3>
      </div>
      <p data-i18n="alsoStatewideSub">These statewide helplines and portals serve residents anywhere in North Carolina.</p>
    </div>
    <div id="statewideList" class="results"></div>
  </section>
</main>

<button type="button" id="floatingSaved" class="floating-saved is-hidden" aria-label="Open saved shortlist">
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
  <span data-i18n="floatingSavedLabel">Saved list</span>
  <span class="saved-badge" id="floatingSavedCount">0</span>
</button>

<button type="button" id="backToTop" class="back-to-top is-hidden" aria-label="Back to top">
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>
</button>

<div id="toast" class="toast" role="status" aria-live="polite" aria-atomic="true"></div>

<footer class="foot">
  <div class="foot-inner">
    <div class="urgent-callout">
      <p><strong data-i18n="footUrgentStrong">Need help right now?</strong> <span data-i18n="footUrgentBody">Dial</span> <a href="tel:911">911</a> <span data-i18n="footUrgentOr">for emergencies,</span> <a href="tel:988">988</a> <span data-i18n="footUrgentCrisis">for mental health &amp; crisis support, or</span> <a href="tel:211">2-1-1</a> <span data-i18n="footUrgent211">for 24/7 community referrals.</span></p>
    </div>

    <div class="foot-disclaimer">
      <p><strong data-i18n="footFreeStrong">This is a free public service.</strong> <span data-i18n="footDisclaimer">Information was gathered from each agency's own website, NC DHHS county directories, and public referral networks. Agency hours, phone numbers, and funding change frequently.</span> <strong data-i18n="footCallFirst">Please call before going.</strong></p>
    </div>

    <div class="foot-bottom">
      <p class="credit"><span data-i18n="footBuilt">Built with</span> <span aria-hidden="true">❤️</span><span class="visually-hidden"> love </span><span data-i18n="footBy">by Diana K @</span> <a href="https://raleighwebsitecompany.com/" target="_blank" rel="noopener">Raleigh Website Company</a><svg class="credit-cross" viewBox="0 0 14 18" width="11" height="14" fill="currentColor" aria-hidden="true"><path d="M5.75 1h2.5v4.75H13v2.5H8.25V17h-2.5V8.25H1v-2.5h4.75V1z"/></svg></p>
      <p class="meta"><span data-i18n="footUpdated">Updated</span> <span id="data-date" aria-live="polite">${escapeHtml(formatVerifiedDate(generatedAt))}</span> · <a href="/counties">All 100 Counties</a> · <a href="/statewide">Statewide NC</a> · <a href="/guides">Action Guides</a> · <a href="/help/no-ssn-required">No-SSN Help</a> · <a href="/es">Español</a> · <a href="/about" data-i18n="footAbout">About this directory &amp; hotlines</a></p>
    </div>
  </div>
</footer>

<script src="/app.js?v=${JS_VER}" defer></script>
</body>
</html>
`;

  fs.writeFileSync(path.join(ROOT, "index.html"), indexHtml, "utf8");
}

// ---------- 8. Generate sitemap.xml ----------
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map((u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, "sitemap.xml"), sitemapXml, "utf8");

// ---------- 9. Generate llms.txt ----------
const llmsTxt = `# NC Resources (nc-resources.org)

> Free, independent, ad-free public service directory of ${totalListings.toLocaleString()} verified community assistance programs across all 100 North Carolina counties (${totalCities} cities & towns, ${totalBuckets} help categories, English & Spanish).

## 24/7 Urgent North Carolina Hotlines
- Life-Threatening Emergency: 911
- 24/7 Community Referrals (Food, Rent, Shelter, Utilities): 2-1-1 (NC 211)
- Mental Health & Crisis Lifeline: 988 (Veterans press 1, Español press 2)
- National Domestic Violence Hotline (24/7): 1-800-799-7233
- NC Veterans Support (NC4VETS): 1-844-624-8387
- NC Peer Warmline (24/7): 1-855-733-7762

## Main Directory & Hub Pages
- [Interactive Directory (English)](${SITE}/): Search and filter ${totalListings.toLocaleString()} listings by city, county, category, keyword, or SSN requirement.
- [Directorio en Español](${SITE}/es): Recursos gratuitos en los 100 condados de Carolina del Norte.
- [All 100 North Carolina Counties](${SITE}/counties): A–Z county directory with local food pantries, DSS offices, rent/utility aid, shelters, and clinics.
- [Statewide North Carolina Programs](${SITE}/statewide): ${statewideRows.length} statewide assistance programs including NC ePASS (SNAP, Medicaid, LIEAP, CIP), NCWorks, and NC MedAssist.
- [No-SSN Assistance in North Carolina](${SITE}/help/no-ssn-required): ${noSsnRows.length.toLocaleString()} verified listings with no Social Security number requirement (also in Spanish at ${SITE}/ayuda/sin-seguro-social).
- [Step-by-Step NC Action Guides](${SITE}/guides): Plain-language checklists for LIEAP/CIP utility shutoff help, SNAP/WIC, eviction & rent aid, free medical/dental clinics, and emergency shelter.
- [About & 24/7 NC Hotlines](${SITE}/about): Data sources, verification standards, and emergency hotlines.

## Step-by-Step North Carolina Action Guides
${NC_GUIDES.map((g) => `- [${g.title}](${SITE}/guides/${g.slug}): ${g.description}`).join("\n")}

## Spanish Hubs (Español)
- [Directorio Principal en Español](${SITE}/es)
- [Ayuda Sin Seguro Social en NC](${SITE}/ayuda/sin-seguro-social)
${CATEGORIES.filter((c) => ES_CAT_META[c.slug]).map((c) => `- [${ES_CAT_META[c.slug].esH1}](${SITE}/ayuda/${ES_CAT_META[c.slug].esSlug})`).join("\n")}

## Help Categories
${CATEGORIES.map((c) => `- [${c.title}](${SITE}/help/${c.slug}): ${(rowsByBucket.get(c.bucket) || []).length.toLocaleString()} verified listings`).join("\n")}

## Major County Pages (All 100 Available at ${SITE}/county/<county>-county-nc)
${POPULAR_COUNTIES.slice(0, 20).map((c) => `- [${c} County, NC](${SITE}/county/${slugify(c)}-county-nc): ${(rowsByCounty.get(c) || []).length} verified listings`).join("\n")}

## Major City Pages
${topCities.slice(0, 20).map((c) => `- [${c}, NC](${SITE}/city/${slugify(c)}-nc): ${(rowsByCity.get(c) || []).length} verified listings`).join("\n")}
`;
fs.writeFileSync(path.join(ROOT, "llms.txt"), llmsTxt, "utf8");

console.log(`Generated SEO site successfully!`);
console.log(`- Categories: ${CATEGORIES.length} (+ No-SSN hub)`);
console.log(`- Counties: ${allCounties.length}`);
console.log(`- Top Cities: ${topCities.length}`);
console.log(`- City x Category pages: ${cityCatCount}`);
console.log(`- County x Category pages: ${countyCatCount}`);
console.log(`- Spanish Category pages: ${CATEGORIES.length} (+ Sin-SSN hub)`);
console.log(`- Spanish City pages: ${topSpanishCities.length}`);
console.log(`- Action Guides: ${NC_GUIDES.length} (+ hub)`);
console.log(`- Total Sitemap URLs: ${sitemapUrls.length}`);
