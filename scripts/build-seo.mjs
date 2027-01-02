#!/usr/bin/env node
/**
 * NC Resources — Static SEO Landing Page, Homepage Pre-render, Sitemap & llms.txt Generator
 * Pure Node.js (zero dependencies). Reads data.json and generates:
 *   - index.html (with pre-rendered discovery grids, Start Here triage banner, county/city/category/special-hub links, FAQ, strict CSP GA4)
 *   - start.html (/start 2-tap Crisis Triage & "What Do I Qualify For?" helper)
 *   - es.html (/es Spanish-language hub with hreflang)
 *   - counties.html (/counties A-Z index of all 100 NC counties)
 *   - statewide.html (/statewide all statewide NC assistance programs)
 *   - help/<slug>.html (14 category hubs + No-SSN hub + 4 specialized directory hubs)
 *   - ayuda/<slug>.html (14 Spanish category hubs + Sin-SSN hub + 2 Spanish specialized hubs + 4 Spanish action guides)
 *   - county/<slug>-county-nc.html (all 100 North Carolina counties)
 *   - flyer/<slug>-county-nc.html (100 printable 1-page Letter county quick-reference flyers with scannable SVG QR codes)
 *   - city/<slug>-nc.html (top NC cities)
 *   - ciudad/<slug>-nc.html (top 25 Spanish NC cities)
 *   - local/<place>-<cat>.html (high-density city x category and county x category landing pages)
 *   - guides/index.html & guides/<slug>.html (all 10 English Action Guides)
 *   - sitemap.xml (every canonical URL with lastmod)
 *   - llms.txt (AI search discovery summary)
 *
 * Run after refreshing data.json: `node scripts/build-seo.mjs`
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ES_CAT_META,
  ES_NO_SSN_META,
  SPECIAL_HUBS,
  NC_GUIDES,
  ES_GUIDES,
} from "./seo-content.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SITE = "https://nc-resources.org";
const CSS_VER = "13";
const JS_VER = "13";
const ANALYTICS_VER = "3";
const SEO_JS_VER = "4";
const TRIAGE_JS_VER = "2";
const GSC_VERIFY = "Ak2MZXGIXGXtaczBUWDLOtoFcAA9dsrB1IQz242LZCw";

let DATA_BASE = "";
try {
  const manifestPath = path.join(ROOT, "data", "manifest.json");
  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    if (manifest && typeof manifest.base === "string") {
      DATA_BASE = manifest.base.replace(/\/+$/, "");
    }
  }
} catch {
  DATA_BASE = "";
}

const data = JSON.parse(fs.readFileSync(path.join(ROOT, "data.json"), "utf8"));
const generatedAt = data.generated_at || new Date().toISOString().slice(0, 10);
const GENERATED_TS = Date.parse(`${generatedAt}T00:00:00Z`) || Date.now();
const VERIFIED_WINDOW_MS = 90 * 24 * 60 * 60 * 1000;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const totalListings = data.total || data.rows.length;
const totalCities = data.facets.cities.filter((c) => c !== "Statewide").length;
const totalBuckets = data.facets.buckets.length;
const allCounties = data.facets.counties.filter((c) => c && c !== "Statewide").sort();

const SSN_RE = /social security\s*(card|cards|number|numbers|num|#|information|info)|\bssn\b|\bssns\b|ss\s*card|ss#|social security or medicard/i;
const SSN_NEGATED_RE = new RegExp(
  [
    "\\b(?:no|not|without|don'?t\\s+need|does\\s+not\\s+require|do\\s+not\\s+require)\\s+(?:a\\s+)?(?:ssn|social\\s+security)\\b",
    "\\b(?:ssn|social\\s+security(?:\\s+(?:card|cards|number|numbers|num|#))?)\\s*(?:is\\s+|are\\s+)?(?:optional,?\\s*)?(?:not\\s+(?:required|needed|necessary|mandatory)|optional)\\b",
    "\\b(?:ssn|social\\s+security(?:\\s+(?:card|cards|number|numbers|num|#))?)(?:\\s+number)?\\s*,?\\s*(?:if\\s+available|optional|not\\s+(?:required|needed))\\b",
  ].join("|"),
  "i"
);
const SHORT_CODES = new Set(["211", "311", "411", "511", "611", "711", "811", "911", "988"]);
const ACRONYMS = new Set([
  "NC", "USA", "US", "YMCA", "YWCA", "DSS", "WIC", "SNAP", "FNS", "VA", "VITA",
  "AARP", "UNC", "ECU", "NCCU", "ESL", "GED", "HIV", "AIDS", "HUD", "SRO", "DV", "EBT", "OTC",
  "LIEAP", "CIP", "SSI", "SSDI", "TEFAP", "DCRC", "CCSA", "NCAFCC", "NCCADV",
  "MANNA", "BRACE", "NC4VETS", "UMC", "AME", "PCUSA", "ELCA", "SDA", "LGBTQ", "II", "III", "IV",
  "NW", "NE", "SW", "SE", "PO", "LLC", "INC", "MT", "HQ", "CC", "BATS",
  "CARE", "HOPE", "STEP", "ACTS", "SHIIP", "DHS", "HHS", "DHHS", "DPS", "CDC",
  "MOM", "SHAC", "DEQ", "WAP", "NCHFA", "FCC", "GEM", "MTW", "CVAN",
  "FQHC", "CSBG", "NEMT", "NCDOT", "NCCAA", "NCCHCA", "NCCASA", "NCCEH",
  "SHP", "SVDP", "NAMI", "BHUC", "FBC", "CSLC", "MCO", "LME", "AAA",
  "VSO", "VFW", "DAV", "GHA", "WNC", "EBCI", "WDB", "SFMNP", "CENC", "NWNC", "SENC", "PHA", "USDA",
  "MCHP", "MCTS", "MCIA", "SSVF",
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
    seoTitle: "Free Food Pantries, Food Banks & SNAP in NC ({{count}} Sites)",
    seoDesc: "Find {{count}} free food pantries, mobile food banks, hot meals & SNAP/EBT offices across {{counties}} NC counties. Walk-in hours & phones — no SSN needed.",
    seoH1: "Free Food Pantries, Food Banks, Hot Meals & SNAP Offices in NC",
    shortTitle: "Food & Meals",
    localTitle: "Free Food Pantries",
    guideSlug: "nc-snap-food-stamps-epass",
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
      },
      {
        q: "What is the 24-hour North Carolina EBT Customer Service phone number?",
        a: "Call NC EBT Customer Service 24 hours a day at 1-888-622-7328 (English & Spanish) to check your SNAP balance, activate a card, change your PIN, or report a lost, stolen, or compromised EBT card immediately."
      }
    ]
  },
  {
    bucket: "Rent / Housing Assistance",
    slug: "rent-and-housing",
    icon: "housing",
    tone: "blue",
    title: "Rent & Housing Assistance Programs in North Carolina",
    seoTitle: "Emergency Rent & Housing Help in NC ({{count}} Programs)",
    seoDesc: "Find {{count}} verified NC rent help programs, eviction prevention grants, housing authorities (Section 8) & emergency deposit aid in {{counties}} counties.",
    seoH1: "Rent & Housing Assistance Programs in North Carolina",
    shortTitle: "Rent / Housing Assistance",
    localTitle: "Emergency Rent & Housing Help",
    guideSlug: "nc-eviction-and-rent-help",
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
    seoTitle: "24-Hour Homeless & Emergency Shelters in NC ({{count}} Sites)",
    seoDesc: "Find {{count}} homeless shelters, 24-hour intake numbers, family & men's shelters, and crisis motel programs across {{counties}} NC counties. Free, 24/7.",
    seoH1: "24-Hour Homeless Shelters, Family & Men's Shelters in North Carolina",
    shortTitle: "Shelter",
    localTitle: "Emergency Homeless Shelters",
    guideSlug: "nc-emergency-shelter-and-housing",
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
    seoTitle: "Electric, Gas & Water Bill Help in NC ({{count}} LIEAP/CIP)",
    seoDesc: "Find {{count}} NC electric, gas & water bill help programs: year-round CIP shutoff aid, winter LIEAP heating grants, Lifeline & local crisis ministries.",
    seoH1: "Electric, Gas & Water Utility Bill Help in North Carolina",
    shortTitle: "Utilities",
    localTitle: "Electric, Gas & Water Bill Help",
    guideSlug: "nc-utility-bill-help-lieap-cip",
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
    seoTitle: "Free Medical Clinics, Dental & Medicaid NC ({{count}} Sites)",
    seoDesc: "Find {{count}} free & sliding-scale medical clinics, health depts, low-cost dental, NC MedAssist free Rx & Medicaid across {{counties}} NC counties.",
    seoH1: "Free Medical Clinics, Dental Care & Medicaid in North Carolina",
    shortTitle: "Healthcare / Medicaid",
    localTitle: "Free Clinics & Medicaid",
    guideSlug: "nc-free-medical-dental-medicaid",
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
    seoTitle: "Free Counseling, 988 Crisis & DV Shelters NC ({{count}} Sites)",
    seoDesc: "Find {{count}} free & low-cost NC counseling clinics, 988 crisis teams, 24/7 DV shelters, peer warmlines & recovery across {{counties}} NC counties.",
    seoH1: "Free Mental Health, Crisis Support & Domestic Violence Help in NC",
    shortTitle: "Mental Health & Crisis",
    localTitle: "Free Counseling & Crisis Help",
    guideSlug: "nc-free-counseling-and-mental-health",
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
    seoTitle: "Daycare Vouchers, WIC, DSS & NC Pre-K ({{count}} Programs)",
    seoDesc: "Find {{count}} NC childcare subsidy & daycare voucher offices, county DSS, WIC, Smart Start, NC Pre-K, Head Start & free NCWorks job training.",
    seoH1: "Childcare, WIC, SNAP & Family Support in North Carolina",
    shortTitle: "Childcare & Family Support",
    localTitle: "Daycare Vouchers & Family Help",
    guideSlug: "nc-daycare-vouchers-childcare-subsidy",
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
    seoTitle: "Free Diaper Banks, Formula & Baby Aid in NC ({{count}} Sites)",
    seoDesc: "Find {{count}} free diaper banks, emergency baby formula, wipes, cribs & car seats across {{counties}} NC counties. Diaper Bank of NC — no SSN needed.",
    seoH1: "Free Diaper Banks, Emergency Baby Formula & Infant Supplies in NC",
    shortTitle: "Diapers & Baby Supplies",
    localTitle: "Free Diapers & Baby Formula",
    esTitle: "Pañales y Artículos de Bebé",
    desc: "Diaper banks, wipes, formula & infant essentials",
    esDesc: "Bancos de pañales, toallitas, fórmula y artículos infantiles",
    seoIntro: "Find free diaper banks, wipes, infant formula, baby clothes, car seats, and parenting support centers across North Carolina.",
    faqs: [
      {
        q: "Where can I get free diapers and wipes in North Carolina?",
        a: "Diaper Bank of North Carolina hubs, local pregnancy resource centers, family resource centers, and community pantries distribute free diapers and wipes. Check your county page below and call before going to confirm sizes in stock."
      },
      {
        q: "Where can I get emergency baby formula near me in North Carolina?",
        a: "Contact your county WIC office for rapid infant formula issuance (pregnant mothers and infants qualify without an SSN), call local pregnancy resource centers and community food banks listed below, or ask your pediatrician's office for immediate emergency sample cans."
      },
      {
        q: "How do free diaper drives and Diaper Bank of NC hubs work?",
        a: "Diaper Bank of North Carolina distributes free diapers, pull-ups, wipes, and period supplies through local community partners across the Triangle, Triad, Greater Charlotte, Lower Cape Fear, and Western NC — browse your county directory below to find pickup sites and monthly diaper drives."
      }
    ]
  },
  {
    bucket: "Clothing",
    slug: "free-clothing",
    icon: "clothing",
    tone: "blue",
    title: "Free Clothing Closets, Winter Coats & School Clothes in NC",
    seoTitle: "Free Clothes Near Me in NC — {{count}} Clothing Closets",
    seoDesc: "Find {{count}} free clothing closets across {{counties}} NC counties: kids' clothes, winter coats, shoes, work attire & thrift vouchers. No SSN needed.",
    seoH1: "Free Clothes, Kids' Clothing Closets, Coats & Shoes in NC",
    shortTitle: "Clothing",
    localTitle: "Free Clothes & Kids' Closets",
    esTitle: "Ropa y Calzado",
    desc: "Free family & school clothing closets, work attire",
    esDesc: "Ropa escolar y familiar gratuita, calzado y vestimenta",
    seoIntro: "Find free community clothing closets, winter coats, children's school clothes, shoes, and job-interview work attire across North Carolina.",
    faqs: [
      {
        q: "Where can families get free clothes or work attire in North Carolina?",
        a: "Community ministries, church clothing closets, thrift voucher programs, and Dress for Success / career closets offer free clothing for children and adults. Most require no appointment — call to check distribution days."
      },
      {
        q: "Where can I get free kids' clothes and school shoes today in NC?",
        a: "Walk-in church clothing closets, regional kids' clothing banks (such as Note in the Pocket in the Triangle and Crisis Assistance Ministry's Free Store in Mecklenburg), and your public school's McKinney-Vento liaison provide free school outfits, coats, and shoes with no SSN required."
      },
      {
        q: "Who gives out free clothing vouchers or thrift store vouchers in North Carolina?",
        a: "Local Salvation Army social service offices, St. Vincent de Paul conferences, Goodwill career centers, and county crisis ministries issue emergency thrift vouchers for work clothes, winter coats, and family essentials after a brief intake."
      }
    ]
  },
  {
    bucket: "Transportation",
    slug: "transportation",
    icon: "transit",
    tone: "blue",
    title: "Free & Low-Cost Medical & Community Transportation in NC",
    seoTitle: "Free Medical Rides (NEMT) & County Transit NC ({{count}})",
    seoDesc: "Find {{count}} free & low-cost NC rides: Medicaid medical transportation (NEMT), county DSS rides, Dial-a-Ride & senior transit in {{counties}} counties.",
    seoH1: "Free Medical Transportation (NEMT), DSS Rides & County Transit in NC",
    shortTitle: "Transportation",
    localTitle: "Free Medical Rides & Transit",
    guideSlug: "nc-medicaid-medical-transportation-nemt",
    esTitle: "Transporte",
    desc: "Medical rides, county transit & community paratransit",
    esDesc: "Transporte médico, tránsito público y viajes comunitarios",
    seoIntro: "Find Medicaid non-emergency medical transportation (NEMT), county rural public transit, senior rides, and discounted bus passes across all 100 North Carolina counties.",
    faqs: [
      {
        q: "How do I get a free ride to a doctor's appointment in North Carolina?",
        a: "NC Medicaid members can schedule free Non-Emergency Medical Transportation (NEMT) through their county DSS or Medicaid health plan (usually 2–3 business days in advance). Rural county transit agencies also offer low-cost demand-response rides."
      },
      {
        q: "How do approved Medicaid and county DSS medical transportation (NEMT) rides work?",
        a: "If you have an NC Medicaid managed care plan (Healthy Blue, WellCare, AmeriHealth Caritas, UnitedHealthcare, Carolina Complete, or a Tailored Plan), call the Member Services / Transportation number on your card at least 2–3 business days before your appointment. Medicaid Direct members book through their county DSS transportation desk."
      },
      {
        q: "How do seniors and people with disabilities book Dial-a-Ride or county transit in NC?",
        a: "Every NC county offers demand-response Dial-a-Ride, ADA paratransit, or Rural Operating Assistance Program (ROAP) rides for seniors 60+, riders with disabilities, and rural commuters. Browse your county directory below for your local transit dispatch phone number."
      }
    ]
  },
  {
    bucket: "Personal Care & Hygiene",
    slug: "personal-care-and-hygiene",
    icon: "hygiene",
    tone: "plum",
    title: "Free Hygiene Supplies, Showers & Laundry in North Carolina",
    seoTitle: "Free Laundry, Hygiene & Incontinence Aid NC ({{count}} Sites)",
    seoDesc: "Find {{count}} free NC programs for laundry vouchers, detergent (Laundry Love), senior incontinence supplies, period products & showers across NC.",
    seoH1: "Free Laundry Vouchers, Detergent, Hygiene & Senior Incontinence Supplies in NC",
    shortTitle: "Personal Care & Hygiene",
    localTitle: "Free Laundry & Hygiene Help",
    esTitle: "Higiene Personal",
    desc: "Toiletries, period products, showers & laundry",
    esDesc: "Artículos de aseo, productos menstruales y lavandería",
    seoIntro: "Find free toiletries, soap, period products, day-center showers, and free laundry services across North Carolina.",
    faqs: [
      {
        q: "Where can I find free hygiene items, showers, or laundry in NC?",
        a: "Local day shelters, Diaper Bank of NC period supply partners, food pantries, and community outreach ministries provide free personal hygiene kits, showers, and laundry vouchers. Browse your county below for hours."
      },
      {
        q: "Where can I get free laundry vouchers or free laundry detergent in North Carolina?",
        a: "Local Laundry Love chapters across NC host free monthly laundromat nights covering quarters, detergent, and dryer sheets with no ID or paperwork required. Day centers, Salvation Army offices, and church crisis ministries also distribute free detergent and laundry vouchers."
      },
      {
        q: "Where can seniors get free incontinence supplies (Depends / adult briefs) in NC?",
        a: "Diaper Bank of North Carolina distributes free adult incontinence briefs and pads through senior centers, Area Agencies on Aging, and community pantry partners statewide. Seniors enrolled in NC Medicaid can also receive monthly incontinence supplies at $0 with a doctor's prescription."
      }
    ]
  },
  {
    bucket: "Household Goods",
    slug: "household-goods",
    icon: "home",
    tone: "amber",
    title: "Free Furniture, Beds & Household Goods in North Carolina",
    seoTitle: "Free Furniture, Beds & Mattresses in NC ({{count}} Programs)",
    seoDesc: "Get free furniture, mattresses, kids' beds & vouchers in NC. {{count}} verified furniture banks, Sleep in Heavenly Peace & Habitat ReStores — no login.",
    seoH1: "Free Furniture, Beds, Mattresses & Household Vouchers in NC",
    shortTitle: "Household Goods",
    localTitle: "Free Furniture & Beds",
    guideSlug: "nc-free-furniture-and-beds",
    esTitle: "Artículos del Hogar",
    desc: "Furniture, beds, kitchenware & home essentials",
    esDesc: "Muebles, camas, utensilios y artículos básicos del hogar",
    seoIntro: "Find free furniture banks, kids' beds, mattresses, kitchenware, and home setup essentials for families transitioning into housing in North Carolina.",
    faqs: [
      {
        q: "How do I get free furniture or a bed for my child in North Carolina?",
        a: "Regional furniture banks, Habitat ReStores, Salvation Army voucher programs, and Sleep in Heavenly Peace chapters provide free beds and household furniture. Some furniture banks ask for a referral from a social worker, case manager, or school counselor."
      },
      {
        q: "How do free furniture referral programs and furniture vouchers work in NC?",
        a: "Major NC furniture banks (like The Green Chair Project, Crisis Assistance Ministry, and Habitat ReStore voucher programs) partner with DSS social workers, school counselors, domestic violence advocates, and St. Vincent de Paul to issue free furniture vouchers for couches, tables, beds, and kitchenware."
      },
      {
        q: "Where can housing authority tenants or low-income families get free twin mattresses?",
        a: "Sleep in Heavenly Peace NC chapters build and deliver completely free twin beds, mattresses, and bedding for children ages 3–17. Local housing authority resident service coordinators, Salvation Army, and county furniture ministries also assist families moving into subsidized housing with free mattresses."
      }
    ]
  },
  {
    bucket: "Tax & Financial Help",
    slug: "tax-and-financial-help",
    icon: "tax",
    tone: "pine",
    title: "Free Tax Prep (VITA) & Emergency Financial Help in North Carolina",
    seoTitle: "Free Tax Prep (VITA) & Emergency Cash Aid NC ({{count}})",
    seoDesc: "Find {{count}} free NC programs for 2027 VITA & AARP senior tax prep, emergency hardship grants, Work First cash aid & free financial counseling.",
    seoH1: "Free Tax Prep (VITA) & Emergency Financial Help in North Carolina",
    shortTitle: "Tax & Financial Help",
    localTitle: "Free Tax Prep & Cash Aid",
    guideSlug: "nc-emergency-financial-assistance",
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
    seoTitle: "Community Aid, Summer Meals & Disaster Help NC ({{count}})",
    seoDesc: "Find {{count}} verified NC community support centers, summer meals, senior services, veterans benefits & disaster recovery across {{counties}} counties.",
    seoH1: "Community Aid, Summer Meals & Disaster Relief in North Carolina",
    shortTitle: "Other",
    localTitle: "Community Aid & Support",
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
const CAT_BY_SLUG = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c]));
const GUIDE_BY_SLUG = new Map(NC_GUIDES.map((g) => [g.slug, g]));
const ES_GUIDE_BY_EN_SLUG = new Map(ES_GUIDES.map((g) => [g.enSlug, g]));
const ES_GUIDE_BY_CAT_SLUG = new Map(ES_GUIDES.map((g) => [g.esCatSlug, g]));
const SPECIAL_HUB_BY_SLUG = new Map(SPECIAL_HUBS.map((h) => [h.slug, h]));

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

function safeH1Html(s) {
  if (s == null) return "";
  return String(s).replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);)/g, "&amp;");
}

function nofollowAttr(href) {
  return String(href || "").includes("?") ? ' rel="nofollow"' : "";
}

function safeJsonLd(obj) {
  return JSON.stringify(obj)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function interpolate(str, vars) {
  if (str == null) return "";
  return String(str).replace(/\{\{(\w+)\}\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m));
}

const RICH_LINK_RE = /\[([^\]]+)\]\((\/(?:help|guides|ayuda|county|city|ciudad|local|flyer|counties|statewide|start|es|about)(?:[a-z0-9\-\/#?=&%]*))\)/gi;

function renderRichTextHtml(s) {
  if (s == null) return "";
  const str = String(s);
  let out = "";
  let last = 0;
  RICH_LINK_RE.lastIndex = 0;
  let m;
  while ((m = RICH_LINK_RE.exec(str)) !== null) {
    out += escapeHtml(str.slice(last, m.index));
    const label = m[1];
    const href = m[2];
    out += `<a href="${escapeHtml(href)}"${nofollowAttr(href)}>${escapeHtml(label)}</a>`;
    last = m.index + m[0].length;
  }
  out += escapeHtml(str.slice(last));
  return out;
}

function stripRichLinks(s) {
  if (s == null) return "";
  return String(s).replace(RICH_LINK_RE, "$1");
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
      if (clean === "MCDOWELL") return part.replace(/mcdowell/i, "McDowell");
      if (ACRONYMS.has(clean)) return part.toUpperCase();
      const lower = part.toLowerCase();
      if (!isFirst && MINOR_WORDS.has(lower)) return lower;
      return lower.replace(/[a-z]/, (c) => c.toUpperCase());
    })
    .join("");
}

function normAgencyKey(name) {
  return String(formatAgencyName(name) || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function phone10(phone) {
  if (!phone) return "";
  const primary = String(phone).split(/\b(?:ext\.?|extension|x)\b|[\/;,]/i)[0];
  const digits = primary.replace(/\D/g, "");
  if (SHORT_CODES.has(digits)) return digits;
  if (digits.length === 11 && digits.startsWith("1")) return digits.slice(1);
  return digits.slice(0, 10);
}

function telHref(phone) {
  if (!phone) return null;
  const primary = String(phone).split(/\b(?:ext\.?|extension|x)\b|[\/;,]/i)[0];
  const digits = primary.replace(/\D/g, "");
  if (SHORT_CODES.has(digits)) return `tel:${digits}`;
  if (digits.length === 10) return `tel:+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `tel:+${digits}`;
  if (digits.length >= 7 && digits.length <= 15) return `tel:${digits}`;
  return null;
}

const NON_PHYSICAL_ADDR_RE = /\b(p\.?\s*o\.?\s*box|post\s+office\s+box|online\s+only|website\s+only|web\s+only|remote|multiple\s+locations|various\s+locations|statewide|visit\s+website|no\s+public\s+office|confidential|undisclosed|call\s+for\s+(?:address|location)|by\s+appointment\s+only|virtual|mobile\s+only|phone\s+only)\b/i;

function isPhysicalStreetAddress(addr) {
  if (!addr) return false;
  const s = String(addr).trim();
  if (!s || s.length < 4) return false;
  if (NON_PHYSICAL_ADDR_RE.test(s)) return false;
  if (!/\d/.test(s)) return false;
  return true;
}

function mapsHref(addr, city, zip) {
  if (!isPhysicalStreetAddress(addr)) return null;
  if (!city || city === "Statewide") return null;
  const parts = [String(addr).trim(), String(city).trim(), "NC", zip ? String(zip).trim() : ""].filter(Boolean);
  if (!parts.length) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.join(", "))}`;
}

function ensureProtocol(url) {
  if (!url) return null;
  const raw = String(url).trim();
  if (!raw || /\s/.test(raw)) return null;
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (!parsed.hostname || !parsed.hostname.includes(".")) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function requiresSSN(r) {
  if (!r) return false;
  if (r.requires_ssn === false) return false;
  if (r.requires_ssn === true) return true;
  if (!r.documents) return false;
  return SSN_RE.test(r.documents) && !SSN_NEGATED_RE.test(r.documents);
}

function isStatewideRow(r) {
  return Boolean(r && r.county === "Statewide");
}

function isVerified(r) {
  if (!r || !r.last_verified) return false;
  const iso = String(r.last_verified).slice(0, 10);
  if (!ISO_DATE_RE.test(iso)) return false;
  const ts = Date.parse(`${iso}T00:00:00Z`);
  if (!Number.isFinite(ts)) return false;
  const diff = GENERATED_TS - ts;
  return diff >= 0 && diff <= VERIFIED_WINDOW_MS;
}

const PLACEHOLDER_RE = /^(?:none|none listed|none specified|none published|none confirmed|none typical|not specified|not listed|unknown|n\/a|na)\.?$/i;

function cleanDisplayField(val) {
  if (val == null) return "";
  const s = String(val).trim();
  if (!s || PLACEHOLDER_RE.test(s)) return "";
  return s;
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

const CRITICAL_NOTE_RE = /\bsafety-critical\b/i;
const CAUTION_CLOSED_RE = /\b(permanently\s+closed|temporarily\s+closed|currently\s+closed\s+to\s+new|closed\s+indefinitely|application\s+period\s+currently\s+closed|wait(?:ing)?\s*list(?:s)?\s+(?:is\s+|are\s+|may\s+be\s+|currently\s+)?closed|program\s+(?:is\s+)?closed|office\s+(?:is\s+)?(?:permanently|temporarily)\s+closed|site\s+(?:is\s+)?(?:permanently|temporarily)\s+closed|funding\s+(?:is\s+)?closed|closed\s+until\s+further\s+notice|office\s+not\s+currently\s+open)\b/i;

function flagFor(notes, noContact) {
  if (noContact) return "caution";
  if (!notes) return null;
  const s = String(notes);
  if (CRITICAL_NOTE_RE.test(s)) return "critical";
  const n = s.toLowerCase();
  if (
    n.includes("phone confirmation") || n.includes("recommend phone") ||
    n.includes("unreachable") || n.includes("no longer active") ||
    n.includes("no longer operating") || n.includes("dead") ||
    n.includes("waitlist") || n.includes("waiting list") ||
    n.includes("audit ") || CAUTION_CLOSED_RE.test(s)
  ) return "caution";
  return null;
}

function rankRow(r) {
  let score = 0;
  if (isVerified(r)) score += 4;
  if (telHref(r.phone)) score += 3;
  if (ensureProtocol(r.website)) score += 2;
  if (isPhysicalStreetAddress(r.address)) score += 2;
  if (r.schedule) score += 1;
  if (flagFor(r.notes, !telHref(r.phone) && !ensureProtocol(r.website))) score -= 5;
  return score;
}

function truncateWordBoundary(str, maxLen = 48) {
  const s = String(str || "").trim();
  if (s.length <= maxLen) return s;
  const slice = s.slice(0, maxLen);
  const lastSpace = slice.lastIndexOf(" ");
  let cut = lastSpace >= Math.floor(maxLen * 0.5) ? slice.slice(0, lastSpace) : slice;
  cut = cut.replace(/[\s&,\-\/;:]+$/g, "").trim();
  return cut ? `${cut}…` : `${slice.trim()}…`;
}

function maxVerifiedDate(rows, fallback = generatedAt) {
  let max = "";
  if (Array.isArray(rows)) {
    for (const r of rows) {
      const d = r && r.last_verified ? String(r.last_verified).slice(0, 10) : "";
      if (ISO_DATE_RE.test(d) && d <= generatedAt && d > max) {
        max = d;
      }
    }
  }
  return max || fallback;
}

function dedupeRows(rows, preferCounty = null) {
  const sorted = rows.slice().sort((a, b) => {
    if (preferCounty) {
      const aPref = a.county === preferCounty ? 1 : 0;
      const bPref = b.county === preferCounty ? 1 : 0;
      if (bPref !== aPref) return bPref - aPref;
    }
    return (b._score ?? 0) - (a._score ?? 0);
  });
  const seen = new Set();
  const out = [];
  for (const r of sorted) {
    const k = `${normAgencyKey(r.agency)}|${phone10(r.phone)}|${r.bucket || "Other"}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(r);
  }
  return out;
}

function fitLocalTitle(cat, placeLabel, count) {
  const localLabel = cat.localTitle || cat.shortTitle;
  const candidates = [
    `${localLabel} in ${placeLabel} (${count} Free)`,
    `${localLabel} in ${placeLabel} (${count})`,
    `${cat.shortTitle} in ${placeLabel} (${count} Free)`,
    `${cat.shortTitle} in ${placeLabel} (${count})`,
    `${cat.shortTitle} — ${placeLabel} (${count})`,
  ];
  for (const c of candidates) {
    if (c.length <= 60) return c;
  }
  return candidates[candidates.length - 1].slice(0, 60);
}

// ---------- Pure-JS ISO/IEC 18004 QR Code SVG Generator (Byte Mode, EC Level M, Versions 2..5) ----------
const QR_GF_EXP = new Uint8Array(512);
const QR_GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    QR_GF_EXP[i] = x;
    QR_GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) QR_GF_EXP[i] = QR_GF_EXP[i - 255];
}

function qrGfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]];
}

function qrRsGenPoly(ecLen) {
  let poly = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = QR_GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= qrGfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function qrRsRemainder(dataBytes, ecLen) {
  const gen = qrRsGenPoly(ecLen);
  const rem = new Uint8Array(ecLen);
  for (const byte of dataBytes) {
    const factor = byte ^ rem[0];
    for (let i = 0; i < ecLen - 1; i++) rem[i] = rem[i + 1];
    rem[ecLen - 1] = 0;
    if (factor !== 0) {
      for (let i = 0; i < ecLen; i++) {
        rem[i] ^= qrGfMul(gen[i + 1], factor);
      }
    }
  }
  return rem;
}

const QR_VERSIONS_M = [
  { version: 2, size: 25, blocks: 1, dataPerBlock: 28, ecPerBlock: 16, align: 18, maxBytes: 26 },
  { version: 3, size: 29, blocks: 1, dataPerBlock: 44, ecPerBlock: 26, align: 22, maxBytes: 42 },
  { version: 4, size: 33, blocks: 2, dataPerBlock: 32, ecPerBlock: 18, align: 26, maxBytes: 62 },
  { version: 5, size: 37, blocks: 2, dataPerBlock: 43, ecPerBlock: 24, align: 30, maxBytes: 84 },
];

function qrFormatBits(ecLevelBits, mask) {
  const val = (ecLevelBits << 3) | mask;
  let rem = val << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
  }
  return ((val << 10) | rem) ^ 0x5412;
}

function qrMaskFn(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function qrPenalty(grid, size) {
  let score = 0;
  for (let r = 0; r < size; r++) {
    let runColor = grid[r][0];
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }
  for (let c = 0; c < size; c++) {
    let runColor = grid[0][c];
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
    }
  }
  const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
  const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c <= size - 11; c++) {
      let m1 = true;
      let m2 = true;
      for (let k = 0; k < 11; k++) {
        if (grid[r][c + k] !== p1[k]) m1 = false;
        if (grid[r][c + k] !== p2[k]) m2 = false;
      }
      if (m1 || m2) score += 40;
    }
  }
  for (let c = 0; c < size; c++) {
    for (let r = 0; r <= size - 11; r++) {
      let m1 = true;
      let m2 = true;
      for (let k = 0; k < 11; k++) {
        if (grid[r + k][c] !== p1[k]) m1 = false;
        if (grid[r + k][c] !== p2[k]) m2 = false;
      }
      if (m1 || m2) score += 40;
    }
  }
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) if (grid[r][c]) dark++;
  }
  const pct = (dark * 100) / (size * size);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

function generateQrMatrix(text) {
  const bytes = Buffer.from(text, "utf8");
  const spec = QR_VERSIONS_M.find((v) => bytes.length <= v.maxBytes);
  if (!spec) throw new Error(`QR payload exceeds Version 5-M capacity (${bytes.length} bytes): ${text}`);

  const totalData = spec.blocks * spec.dataPerBlock;
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  const maxBits = totalData * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCodewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let b = 0; b < 8; b++) val = (val << 1) | bits[i + b];
    dataCodewords.push(val);
  }
  const padBytes = [0xec, 0x11];
  let pi = 0;
  while (dataCodewords.length < totalData) {
    dataCodewords.push(padBytes[pi & 1]);
    pi++;
  }

  const dataBlocks = [];
  const ecBlocks = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = dataCodewords.slice(b * spec.dataPerBlock, (b + 1) * spec.dataPerBlock);
    dataBlocks.push(slice);
    ecBlocks.push(qrRsRemainder(slice, spec.ecPerBlock));
  }

  const finalBytes = [];
  for (let i = 0; i < spec.dataPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) finalBytes.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) finalBytes.push(ecBlocks[b][i]);
  }

  const finalBits = [];
  for (const byte of finalBytes) {
    for (let i = 7; i >= 0; i--) finalBits.push((byte >> i) & 1);
  }
  for (let i = 0; i < 7; i++) finalBits.push(0);

  const size = spec.size;
  const grid = Array.from({ length: size }, () => new Uint8Array(size));
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

  const setFunc = (r, c, val) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      grid[r][c] = val ? 1 : 0;
      isFunc[r][c] = 1;
    }
  };

  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark = inOuter && (
          dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
          (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
        );
        setFunc(r, c, dark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  const ac = spec.align;
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      setFunc(ac + dr, ac + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
    }
  }

  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFunc(8, i, 0);
      setFunc(i, 8, 0);
    }
  }
  for (let i = size - 8; i < size; i++) {
    setFunc(8, i, 0);
    setFunc(i, 8, 0);
  }
  setFunc(size - 8, 8, 1);

  let bitIdx = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (!isFunc[r][c]) {
          grid[r][c] = bitIdx < finalBits.length ? finalBits[bitIdx++] : 0;
        }
      }
    }
    upward = !upward;
  }

  const applyFormat = (g, mask) => {
    const fmt = qrFormatBits(0b00, mask);
    const c1 = [0, 1, 2, 3, 4, 5, 7, 8];
    for (let i = 0; i < 8; i++) g[8][c1[i]] = (fmt >> (14 - i)) & 1;
    const r1 = [7, 5, 4, 3, 2, 1, 0];
    for (let i = 0; i < 7; i++) g[r1[i]][8] = (fmt >> (6 - i)) & 1;
    for (let i = 0; i < 7; i++) g[size - 1 - i][8] = (fmt >> (14 - i)) & 1;
    for (let i = 0; i < 8; i++) g[8][size - 8 + i] = (fmt >> (7 - i)) & 1;
  };

  let bestScore = Infinity;
  let bestGrid = null;
  for (let m = 0; m < 8; m++) {
    const cand = grid.map((row) => new Uint8Array(row));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c] && qrMaskFn(m, r, c)) cand[r][c] ^= 1;
      }
    }
    applyFormat(cand, m);
    const sc = qrPenalty(cand, size);
    if (sc < bestScore) {
      bestScore = sc;
      bestGrid = cand;
    }
  }
  return { grid: bestGrid, size };
}

function renderQrSvg(url, ariaLabel) {
  const { grid, size } = generateQrMatrix(url);
  const quiet = 4;
  const vb = size + quiet * 2;
  const segs = [];
  for (let r = 0; r < size; r++) {
    let c = 0;
    while (c < size) {
      if (!grid[r][c]) {
        c++;
        continue;
      }
      const start = c;
      while (c < size && grid[r][c]) c++;
      const run = c - start;
      segs.push(`M${start + quiet} ${r + quiet}h${run}v1h-${run}z`);
    }
  }
  return `<svg class="flyer-qr" viewBox="0 0 ${vb} ${vb}" role="img" aria-label="${escapeHtml(ariaLabel)}"><rect width="${vb}" height="${vb}" fill="#ffffff"/><path d="${segs.join("")}" fill="#002868"/></svg>`;
}

const CARD_SPRITE_SYMBOLS =
  `<symbol id="ic-phone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></symbol>` +
  `<symbol id="ic-pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></symbol>` +
  `<symbol id="ic-globe" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></symbol>` +
  `<symbol id="ic-share" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/></symbol>` +
  `<symbol id="ic-clock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></symbol>` +
  `<symbol id="ic-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></symbol>` +
  `<symbol id="ic-doc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/></symbol>` +
  `<symbol id="ic-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></symbol>` +
  `<symbol id="ic-ok" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></symbol>`;

const CARD_SPRITE = `<svg class="visually-hidden" aria-hidden="true"><defs>${CARD_SPRITE_SYMBOLS}</defs></svg>`;

const HOME_SPRITE = `<svg class="visually-hidden" aria-hidden="true"><defs>${CARD_SPRITE_SYMBOLS}` +
  `<symbol id="ic-bookmark" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></symbol>` +
  `<symbol id="ic-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></symbol>` +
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
  const isNoSsn = !needsSsn;
  const isStatewide = isStatewideRow(r);
  const isFresh = isVerified(r) && !flag;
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

  const eligClean = cleanDisplayField(r.eligibility);
  const docsClean = cleanDisplayField(r.documents);
  const applyClean = cleanDisplayField(r.apply);

  const rowsHtml = [];
  if (r.schedule) rowsHtml.push(`<div class="row"><span class="row-icon">${useIc("clock")}</span><span class="row-text">${escapeHtml(r.schedule)}</span></div>`);
  if (eligClean || needsSsn) {
    const ssnTag = needsSsn ? `<span class="ssn-check-tag">${useIc("ok", 13)}<span>${isEs ? "Requiere Seguro Social (SSN)" : "SSN / SS card required"}</span></span>` : "";
    const eligText = eligClean ? ` ${escapeHtml(eligClean)}` : "";
    rowsHtml.push(`<div class="row row-who${needsSsn ? " is-ssn" : ""}"><span class="row-icon">${useIc("check")}</span><span class="row-text"><strong>${isEs ? "Quién:" : "Who:"}</strong>${eligText}${ssnTag}</span></div>`);
  }
  if (docsClean) {
    rowsHtml.push(`<div class="row row-docs${needsSsn ? " is-ssn" : ""}"><span class="row-icon">${useIc("doc")}</span><span class="row-text"><strong>${isEs ? "Traer:" : "Bring:"}</strong> ${escapeHtml(docsClean)}</span></div>`);
  }
  if (applyClean) rowsHtml.push(`<div class="row"><span class="row-icon">${useIc("arrow")}</span><span class="row-text"><strong>${isEs ? "Cómo:" : "How:"}</strong> ${escapeHtml(applyClean)}</span></div>`);

  const ctas = [];
  if (tel) ctas.push(`<a class="cta" href="${tel}">${useIc("phone")}<span>${isEs ? "Llamar" : "Call"} ${escapeHtml(r.phone)}</span></a>`);
  if (noContact) ctas.unshift(`<a class="cta" href="tel:211">${useIc("phone")}<span>${isEs ? "Llamar al 2-1-1" : "Call 2-1-1"}</span></a>`);
  if (map) ctas.push(`<a class="cta alt" href="${escapeHtml(map)}" data-action="directions" target="_blank" rel="noopener">${useIc("pin", 15)}<span>${isEs ? "Cómo llegar" : "Directions"}</span></a>`);
  if (web) ctas.push(`<a class="cta alt" href="${escapeHtml(web)}" target="_blank" rel="noopener">${useIc("globe")}<span>${isEs ? "Sitio web" : "Website"}</span></a>`);
  ctas.push(`<button type="button" class="cta alt seo-share-btn">${useIc("share")}<span>${isEs ? "Compartir" : "Share"}</span></button>`);

  const verifiedText = r.last_verified
    ? `<div class="verified">${isEs ? "Verificado:" : "Checked:"} <time datetime="${escapeHtml(r.last_verified)}">${escapeHtml(formatVerifiedDate(r.last_verified, lang))}</time></div>`
    : `<div class="verified"></div>`;
  const saveBtn = `<button type="button" class="seo-save-btn" data-save-id="${escapeHtml(r.id)}" aria-pressed="false">${isEs ? "Guardar" : "Save"}</button>`;
  const flagBtn = `<button type="button" class="report-outdated-btn seo-flag-btn" data-id="${escapeHtml(r.id)}" aria-expanded="false">${isEs ? "¿Info desactualizada?" : "Report outdated info"}</button>`;
  const verified = `<div class="card-foot">${verifiedText}${flagBtn}</div>`;
  const notesHtml = r.notes ? `<div class="notes"><strong>${isEs ? "Nota:" : "Note:"}</strong> ${escapeHtml(r.notes)}</div>` : "";

  return `<article class="card" data-id="${escapeHtml(r.id)}" data-nossn="${isNoSsn ? "1" : "0"}" data-verified="${isFresh ? "1" : "0"}"${flag ? ` data-flag="${flag}"` : ""}${needsSsn ? ' data-ssn="true"' : ""} data-bucket="${escapeHtml(r.bucket || "Other")}" data-county="${escapeHtml(r.county || "")}"${r.city ? ` data-city="${escapeHtml(r.city)}"` : ""}><header class="card-head"><div class="card-top-row"><div class="card-badges">${badges.join("")}</div>${saveBtn}</div><h3 class="card-name">${agencyEsc}</h3><div class="card-loc">${useIc("pin", 15)}<span class="card-loc-text"><span>${loc}</span>${countyTag}</span></div></header>${rowsHtml.length ? `<div class="card-rows">${rowsHtml.join("")}</div>` : ""}<div class="cta-row">${ctas.join("")}</div>${notesHtml}${verified}</article>`;
}

function buildItemListSchema(name, rows) {
  const seen = new Set();
  const uniqueRows = [];
  for (const r of rows) {
    const key = normAgencyKey(r.agency);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    uniqueRows.push(r);
    if (uniqueRows.length >= 15) break;
  }
  const itemListElement = uniqueRows.map((r, i) => {
    const org = {
      "@type": "Organization",
      name: formatAgencyName(r.agency),
    };
    if (r.phone && telHref(r.phone)) org.telephone = String(r.phone).trim();
    const web = ensureProtocol(r.website);
    if (web) org.url = web;
    if (isPhysicalStreetAddress(r.address) && r.city && r.city !== "Statewide") {
      org.address = {
        "@type": "PostalAddress",
        streetAddress: String(r.address).trim(),
        addressLocality: String(r.city).trim(),
        addressRegion: "NC",
        ...(r.zip ? { postalCode: String(r.zip).trim() } : {}),
        addressCountry: "US",
      };
    }
    return {
      "@type": "ListItem",
      position: i + 1,
      name: org.name,
      item: org,
    };
  });
  return {
    "@type": "ItemList",
    name,
    numberOfItems: itemListElement.length,
    itemListElement,
  };
}

function orgGraphBase({ includeWebSite = false } = {}) {
  const nodes = [
    {
      "@type": "Organization",
      "@id": `${SITE}/#organization`,
      name: "NC Resources",
      url: `${SITE}/`,
      logo: {
        "@type": "ImageObject",
        url: `${SITE}/logo-512.png`,
        width: 512,
        height: 512,
      },
      description: `Free, independent public service directory of ${totalListings.toLocaleString()} verified community assistance programs across all 100 North Carolina counties.`,
      areaServed: { "@type": "State", name: "North Carolina" },
      knowsLanguage: ["en", "es"],
    },
  ];
  if (includeWebSite) {
    nodes.push({
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      url: `${SITE}/`,
      name: "NC Resources",
      inLanguage: "en-US",
      isAccessibleForFree: true,
      publisher: { "@id": `${SITE}/#organization` },
    });
  }
  return nodes;
}

function renderFaqSection(faqs, heading = "Frequently Asked Questions", headingAttrs = "") {
  if (!faqs || !faqs.length) return "";
  const attrStr = headingAttrs ? ` ${headingAttrs}` : "";
  return `<section class="seo-faq" aria-label="${escapeHtml(heading)}">
  <h2${attrStr}>${escapeHtml(heading)}</h2>
  ${faqs.map((f, idx) => `<details${idx === 0 ? " open" : ""}>
    <summary>${escapeHtml(f.q)}</summary>
    <p>${renderRichTextHtml(f.a)}</p>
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
      acceptedAnswer: { "@type": "Answer", text: stripRichLinks(f.a) },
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

function renderGuideCalloutCard(guide, lang = "en") {
  if (!guide) return "";
  if (lang === "es") {
    return `<aside class="guide-callout-card" aria-label="Guía Paso a Paso">
    <div class="guide-callout-copy">
      <span class="guide-callout-kicker">Guía Paso a Paso en Español</span>
      <strong>${escapeHtml(guide.title)}</strong>
      <p>${escapeHtml(guide.description)}</p>
    </div>
    <a class="guide-callout-cta" href="/ayuda/${guide.slug}">Leer la guía →</a>
  </aside>`;
  }
  return `<aside class="guide-callout-card" aria-label="Step-by-Step Action Guide">
    <div class="guide-callout-copy">
      <span class="guide-callout-kicker">Step-by-Step Action Guide</span>
      <strong>${escapeHtml(guide.title)}</strong>
      <p>${escapeHtml(guide.description)}</p>
    </div>
    <a class="guide-callout-cta" href="/guides/${guide.slug}">Read the guide →</a>
  </aside>`;
}

function renderGuidesStripHtml({ includeSpecialHubs = false } = {}) {
  const guideLinks = NC_GUIDES.map(
    (g) => `<a href="/guides/${g.slug}">${escapeHtml(g.title)}</a>`
  ).join("\n      ");

  const specialRow = includeSpecialHubs
    ? `<div class="guides-strip-sub">
      <span class="guides-strip-sub-label">Specialized NC Directories:</span>
      ${SPECIAL_HUBS.map((h) => `<a href="/help/${h.slug}">${escapeHtml(h.shortTitle)}</a>`).join("\n      ")}
      <a href="/start">Start Here Crisis Helper</a>
    </div>`
    : "";

  return `<section class="guides-strip" aria-label="Popular NC Step-by-Step Guides">
    <div class="guides-strip-head">
      <h2>Popular NC Step-by-Step Guides</h2>
      <a href="/guides">View all ${NC_GUIDES.length} NC Action Guides →</a>
    </div>
    <div class="guides-strip-links">
      ${guideLinks}
    </div>
    ${specialRow}
  </section>`;
}

function renderQuickTableHtml(qt) {
  if (!qt || !qt.headers || !qt.rows) return "";
  return `<h2>${escapeHtml(qt.heading)}</h2>
    <div class="quick-table-wrap">
      <table class="quick-table">
        <thead>
          <tr>${qt.headers.map((h) => `<th scope="col">${escapeHtml(h)}</th>`).join("")}</tr>
        </thead>
        <tbody>
          ${qt.rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("\n          ")}
        </tbody>
      </table>
    </div>`;
}

function urgentBarHtml(lang = "en", { enableI18n = false } = {}) {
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
  const i = (k) => (enableI18n ? ` data-i18n="${k}"` : "");
  const ia = (k) => (enableI18n ? ` data-i18n-aria="${k}"` : "");
  return `<div class="urgent-bar" role="region" aria-label="24/7 Urgent Help"${ia("urgentBarAria")}>
  <div class="urgent-bar-inner">
    <span class="urgent-label"><span class="live-dot" aria-hidden="true"></span><span${i("urgentLabel")}>Need help right now?</span></span>
    <div class="urgent-links">
      <a href="tel:911" class="urgent-pill urgent-911"><strong>911</strong> <span${i("urgent911")}>Emergency</span></a>
      <a href="tel:211" class="urgent-pill"><strong>2-1-1</strong> <span${i("urgent211")}>24/7 Referrals</span></a>
      <a href="tel:988" class="urgent-pill"><strong>988</strong> <span${i("urgent988")}>Crisis Lifeline</span></a>
    </div>
  </div>
</div>`;
}

function footerHtml(lang = "en", { enableI18n = false } = {}) {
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
      <p class="meta">Actualizado ${escapeHtml(formatVerifiedDate(generatedAt, "es"))} · <a href="/">English Directory</a> · <a href="/start?lang=es" rel="nofollow">Comenzar</a> · <a href="/es">Inicio Español</a> · <a href="/ayuda/servicios-sociales-dss">DSS NC</a> · <a href="/ayuda/oficinas-wic">WIC NC</a> · <a href="/ayuda/sin-seguro-social">Sin Seguro Social</a> · <a href="/counties">100 Condados</a> · <a href="/about">Acerca de</a></p>
    </div>
  </div>
</footer>`;
  }
  const i = (k) => (enableI18n ? ` data-i18n="${k}"` : "");
  return `<footer class="foot">
  <div class="foot-inner">
    <div class="urgent-callout">
      <p><strong${i("footUrgentStrong")}>Need help right now?</strong> <span${i("footUrgentBody")}>Dial</span> <a href="tel:911">911</a> <span${i("footUrgentOr")}>for emergencies,</span> <a href="tel:988">988</a> <span${i("footUrgentCrisis")}>for mental health &amp; crisis support, or</span> <a href="tel:211">2-1-1</a> <span${i("footUrgent211")}>for 24/7 community referrals.</span></p>
    </div>
    <div class="foot-disclaimer">
      <p><strong${i("footFreeStrong")}>This is a free public service.</strong> <span${i("footDisclaimer")}>Information was gathered from each agency's own website, NC DHHS county directories, and public referral networks. Agency hours, phone numbers, and funding change frequently.</span> <strong${i("footCallFirst")}>Please call before going.</strong></p>
    </div>
    <div class="foot-bottom">
      <p class="credit"><span${i("footBuilt")}>Built with</span> <span aria-hidden="true">❤️</span><span class="visually-hidden"> love </span><span${i("footBy")}>by Diana K @</span> <a href="https://raleighwebsitecompany.com/" target="_blank" rel="noopener">Raleigh Website Company</a><svg class="credit-cross" viewBox="0 0 14 18" width="11" height="14" fill="currentColor" aria-hidden="true"><path d="M5.75 1h2.5v4.75H13v2.5H8.25V17h-2.5V8.25H1v-2.5h4.75V1z"/></svg></p>
      <p class="meta"><span${i("footUpdated")}>Updated</span> ${escapeHtml(formatVerifiedDate(generatedAt))} · <a href="/start"${i("footStart")}>Start Here</a> · <a href="/counties"${i("footCounties")}>All 100 Counties</a> · <a href="/statewide"${i("footStatewide")}>Statewide NC</a> · <a href="/guides"${i("footGuides")}>Action Guides</a> · <a href="/help/nc-dss-social-services"${i("footDss")}>NC DSS</a> · <a href="/help/no-ssn-required"${i("footNoSsn")}>No-SSN Help</a> · <a href="/es"${i("footEs")}>Español</a> · <a href="/about"${i("footAbout")}>About &amp; Hotlines</a></p>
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
  extraHeadHtml = "",
  extraScriptsHtml = "",
  includeSeoScript = true,
  hasCards,
  enableI18nChrome = false,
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
  const ogLocaleAltTag = hreflangs.length
    ? `\n<meta property="og:locale:alternate" content="${lang === "es" ? "en_US" : "es_US"}" />`
    : "";
  const ogImgAlt = lang === "es"
    ? "NC Resources — Ayuda comunitaria gratuita en los 100 condados de Carolina del Norte"
    : "NC Resources — Free help across all 100 North Carolina counties";

  const emitSprite = hasCards !== undefined ? Boolean(hasCards) : /class="card"/.test(bodyHtml);
  const i = (k) => (enableI18nChrome ? ` data-i18n="${k}"` : "");
  const ia = (k) => (enableI18nChrome ? ` data-i18n-aria="${k}"` : "");

  const defaultNav = `<a class="nav-link" href="/start"${i("navStart")}>Start Here</a>
      <a class="nav-link" href="/guides"${i("navGuides")}>Guides</a>
      <a class="nav-link" href="/counties"${i("navCounties")}>Counties</a>
      <a class="nav-link" href="/statewide"${i("navStatewide")}>Statewide</a>
      <a class="nav-link" href="/es"${i("navEs")}>Español</a>
      <a class="nav-link" href="/"${i("navSearch")}>Search Directory</a>`;

  return `<!DOCTYPE html>
<html lang="${lang}" ${dsAttrs}>
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#081C36" />
<meta name="color-scheme" content="light" />
<meta name="ncr-data-base" content="${escapeHtml(DATA_BASE)}" />
<meta name="description" content="${escapeHtml(description)}" />
<meta name="robots" content="index, follow" />
<meta property="og:title" content="${escapeHtml(title)}" />
<meta property="og:description" content="${escapeHtml(description)}" />
<meta property="og:type" content="${escapeHtml(ogType)}" />
<meta property="og:url" content="${escapeHtml(canonical)}" />
<meta property="og:site_name" content="NC Resources" />
<meta property="og:locale" content="${ogLocale}" />${ogLocaleAltTag}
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
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.webmanifest" />
<link rel="stylesheet" href="/styles.css?v=${CSS_VER}" />
${extraHeadHtml}
<script src="/analytics.js?v=${ANALYTICS_VER}" defer></script>
<script type="application/ld+json">
${safeJsonLd(jsonLd)}
</script>
</head>
<body>
${emitSprite ? CARD_SPRITE + "\n" : ""}<a class="skip-link" href="#main-content"${i("skipLink")}>${lang === "es" ? "Ir al contenido" : "Skip to resources"}</a>
${urgentBarHtml(lang, { enableI18n: enableI18nChrome })}
<header class="hero hero-compact">
  <div class="hero-accent" aria-hidden="true"></div>
  <div class="hero-glow" aria-hidden="true"></div>
  <div class="hero-inner">
    <a href="${lang === "es" ? "/es" : "/"}" class="brand" aria-label="${lang === "es" ? "Inicio de NC Resources" : "NC Resources home"}"${ia("brandHomeAria")}>
      <span class="brand-halo"><img src="/favicon.svg?v=2" class="brand-logo" width="44" height="44" alt="" aria-hidden="true" /></span>
      <span class="brand-text">
        <strong>NC Resources</strong>
        <em${i("brandTagline")}>${lang === "es" ? "Ayuda comunitaria gratis · Los 100 condados de NC" : "Free community help · All 100 NC counties"}</em>
      </span>
    </a>
    <nav class="hero-nav" aria-label="${lang === "es" ? "Principal" : "Primary"}"${ia("navPrimaryAria")}>
      ${navLinksHtml || defaultNav}
    </nav>
  </div>
  <div class="hero-copy">
    <div class="hero-eyebrow"${i("heroEyebrow")}>${escapeHtml(heroEyebrow)}</div>
    <h1 class="lede">${heroH1Html}</h1>
    <p class="lede-sub"${i("heroSub")}>${escapeHtml(heroSub)}</p>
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
<button type="button" id="backToTop" class="back-to-top is-hidden" aria-label="${lang === "es" ? "Volver arriba" : "Back to top"}"${ia("backToTopAria")}>
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>
</button>
<div id="toast" class="toast" role="status" aria-live="polite" aria-atomic="true"></div>
${footerHtml(lang, { enableI18n: enableI18nChrome })}
${includeSeoScript ? `<script src="/seo-page.js?v=${SEO_JS_VER}" defer></script>` : ""}
${extraScriptsHtml}
</body>
</html>
`;
}

// ---------- Precompute Scores, Regional Clone Detection & City-County Mapping ----------
for (const r of data.rows) {
  r._score = rankRow(r);
}

// Detect regional multi-county clones (same agency + phone10 + street address across >1 county)
const cloneSigCounties = new Map();
for (const r of data.rows) {
  if (!r.county || r.county === "Statewide") continue;
  const sig = `${normAgencyKey(r.agency)}|${phone10(r.phone)}|${String(r.address || "").toLowerCase().trim()}`;
  if (!cloneSigCounties.has(sig)) cloneSigCounties.set(sig, new Set());
  cloneSigCounties.get(sig).add(r.county);
}

const cityUniqueByCounty = new Map();
const cityRawCountyCounts = new Map();
for (const r of data.rows) {
  if (!r.city || r.city === "Statewide" || !r.county || r.county === "Statewide") continue;
  if (!cityRawCountyCounts.has(r.city)) cityRawCountyCounts.set(r.city, new Map());
  const rawM = cityRawCountyCounts.get(r.city);
  rawM.set(r.county, (rawM.get(r.county) || 0) + 1);

  const sig = `${normAgencyKey(r.agency)}|${phone10(r.phone)}|${String(r.address || "").toLowerCase().trim()}`;
  if ((cloneSigCounties.get(sig)?.size || 0) > 1) continue;

  const locKey = `${normAgencyKey(r.agency)}|${phone10(r.phone)}|${r.bucket || "Other"}`;
  if (!cityUniqueByCounty.has(r.city)) cityUniqueByCounty.set(r.city, new Map());
  const cm = cityUniqueByCounty.get(r.city);
  if (!cm.has(r.county)) cm.set(r.county, new Set());
  cm.get(r.county).add(locKey);
}

const primaryCountyForCityMap = new Map();
const cityUniqueTotalMap = new Map();
for (const [city, rawM] of cityRawCountyCounts.entries()) {
  const cm = cityUniqueByCounty.get(city);
  let best = "";
  let bestN = -1;
  let tot = 0;
  if (cm && cm.size) {
    for (const [cnty, set] of cm.entries()) {
      tot += set.size;
      if (set.size > bestN) {
        bestN = set.size;
        best = cnty;
      }
    }
  }
  cityUniqueTotalMap.set(city, tot);
  if (!best) {
    for (const [cnty, n] of rawM.entries()) {
      if (n > bestN) {
        bestN = n;
        best = cnty;
      }
    }
  }
  primaryCountyForCityMap.set(city, best);
}

function primaryCountyForCity(city) {
  return primaryCountyForCityMap.get(city) || "";
}

function cityBelongsToCounty(city, county) {
  if (!city || !county) return false;
  if (primaryCountyForCityMap.get(city) === county) return true;
  const cm = cityUniqueByCounty.get(city);
  const tot = cityUniqueTotalMap.get(city) || 0;
  if (!cm || !tot) return false;
  const cnt = cm.get(county)?.size || 0;
  return cnt / tot >= 0.25;
}

// ---------- Group & Deduplicate Data ----------
const rawRowsByCounty = new Map();
const rawRowsByCity = new Map();
const rawRowsByBucket = new Map();
const rawStatewideRows = [];

for (const r of data.rows) {
  const b = r.bucket || "Other";
  if (!rawRowsByBucket.has(b)) rawRowsByBucket.set(b, []);
  rawRowsByBucket.get(b).push(r);

  if (isStatewideRow(r)) {
    rawStatewideRows.push(r);
  }
  if (r.county && r.county !== "Statewide") {
    if (!rawRowsByCounty.has(r.county)) rawRowsByCounty.set(r.county, []);
    rawRowsByCounty.get(r.county).push(r);
  }
  if (r.city && r.city !== "Statewide") {
    if (!rawRowsByCity.has(r.city)) rawRowsByCity.set(r.city, []);
    rawRowsByCity.get(r.city).push(r);
  }
}

const statewideRows = dedupeRows(rawStatewideRows);
const statewideByBucket = new Map();
for (const r of statewideRows) {
  const b = r.bucket || "Other";
  if (!statewideByBucket.has(b)) statewideByBucket.set(b, []);
  statewideByBucket.get(b).push(r);
}

const rowsByCounty = new Map();
for (const [county, arr] of rawRowsByCounty.entries()) {
  rowsByCounty.set(county, dedupeRows(arr, county));
}

const rowsByCity = new Map();
for (const [city, arr] of rawRowsByCity.entries()) {
  rowsByCity.set(city, dedupeRows(arr, primaryCountyForCity(city)));
}

const rowsByBucket = new Map();
for (const [b, arr] of rawRowsByBucket.entries()) {
  rowsByBucket.set(b, dedupeRows(arr));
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
      arr.sort((a, b) => b._score - a._score);
      ordered.push({ cat: c, rows: arr });
    }
  }
  return ordered;
}

// Select top NC cities (deduped unique listings >= 35 + guaranteed key NC cities with >= 20 unique listings)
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
  if (rows.length >= 35) citySet.add(city);
}
for (const c of GUARANTEED_CITIES) {
  if ((rowsByCity.get(c) || []).length >= 20) citySet.add(c);
}
const topCities = [...citySet].sort((a, b) => (rowsByCity.get(b).length) - (rowsByCity.get(a).length));
const topCitiesSet = new Set(topCities);

// Expand Spanish cities from 20 to 25 (add High Point, Chapel Hill, Wilson, Jacksonville, Concord)
const EXTRA_SPANISH_CITIES = ["High Point", "Chapel Hill", "Wilson", "Jacksonville", "Concord"];
const topSpanishCities = [
  ...new Set([
    ...topCities.slice(0, 20),
    ...EXTRA_SPANISH_CITIES.filter((c) => topCitiesSet.has(c)),
  ]),
];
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
const noSsnRows = dedupeRows(data.rows.filter((r) => !requiresSSN(r)));

function dedupeByAgency(rows, limit = Infinity) {
  const seen = new Set();
  const out = [];
  for (const r of rows) {
    const k = normAgencyKey(r.agency) + "|" + (r.county || "");
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(r);
    if (out.length >= limit) break;
  }
  return out;
}

function pickDiverseLocal(rows, limit = 36) {
  const byCounty = new Map();
  for (const r of rows) {
    if (!r.county || r.county === "Statewide") continue;
    if (!byCounty.has(r.county)) byCounty.set(r.county, []);
    byCounty.get(r.county).push(r);
  }
  for (const arr of byCounty.values()) arr.sort((a, b) => b._score - a._score);
  const entries = [...byCounty.entries()].sort((a, b) => b[1].length - a[1].length);
  const picked = [];
  const seenAgency = new Set();
  let round = 0;
  while (picked.length < limit) {
    let added = false;
    for (const [, arr] of entries) {
      if (arr[round]) {
        const key = `${normAgencyKey(arr[round].agency)}|${phone10(arr[round].phone)}`;
        if (!seenAgency.has(key)) {
          seenAgency.add(key);
          picked.push(arr[round]);
          added = true;
          if (picked.length >= limit) break;
        } else {
          added = true;
        }
      }
    }
    if (!added) break;
    round++;
    if (round > 30) break;
  }
  return picked;
}

// Primary DSS office per county (100/100 counties) + NC ePASS statewide
const DSS_RE_PROG = /^County (DSS|Social Services)\b/i;
const DSS_RE_NAME = /\b(Department of Social Services|Health and Human Services|Human Services Agency)\b/i;
const primaryDssByCounty = new Map();
for (const r of data.rows) {
  if (!r.county || r.county === "Statewide") continue;
  const p = r.program || "";
  const a = r.agency || "";
  const m1 = DSS_RE_PROG.test(p);
  const m2 = DSS_RE_NAME.test(a) || DSS_RE_NAME.test(p);
  if (m1 || m2) {
    const score =
      (m1 ? 100 : 0) +
      (/\bDepartment of Social Services\b/i.test(a) ? 30 : 0) +
      (/\bSocial Services\b/i.test(a) ? 20 : 0) +
      (r.phone ? 5 : 0) +
      (isPhysicalStreetAddress(r.address) ? 5 : 0) +
      r._score;
    const prev = primaryDssByCounty.get(r.county);
    if (!prev || score > prev.score) primaryDssByCounty.set(r.county, { r, score });
  }
}
const epassStatewideRows = statewideRows.filter((r) =>
  /epass/i.test((r.agency || "") + " " + (r.program || "") + " " + (r.website || ""))
);

// Primary WIC / County Health Dept matcher
const WIC_RE = /\bWIC\b/i;
const HEALTH_DEPT_PROG_RE = /^(County Health Department|Public Health)/i;
const primaryWicByCounty = new Map();
for (const r of data.rows) {
  if (!r.county || r.county === "Statewide") continue;
  const blob = `${r.program || ""} ${r.agency || ""} ${r.notes || ""}`;
  const isWic = WIC_RE.test(blob);
  const isHd = HEALTH_DEPT_PROG_RE.test(r.program || "");
  if (isWic || isHd) {
    const score = (isWic ? 100 : 0) + (isHd ? 50 : 0) + r._score;
    const prev = primaryWicByCounty.get(r.county);
    if (!prev || score > prev.score) primaryWicByCounty.set(r.county, { r, score });
  }
}
const wicStatewideRows = statewideRows.filter((r) =>
  WIC_RE.test(`${r.program || ""} ${r.agency || ""} ${r.notes || ""}`)
);

function getSpecialHubData(filterKey) {
  if (filterKey === "dss") {
    const localRows = allCounties
      .map((c) => primaryDssByCounty.get(c)?.r)
      .filter(Boolean);
    const swRows = epassStatewideRows;
    return {
      swRows,
      localRows,
      totalCount: swRows.length + localRows.length,
      countyCount: localRows.length,
      interactiveUrl: "/?q=Department+of+Social+Services",
      interactiveUrlEs: "/?lang=es&q=Social+Services",
    };
  }
  if (filterKey === "wic") {
    const allLocal = allCounties
      .map((c) => primaryWicByCounty.get(c)?.r)
      .filter(Boolean);
    const swRows = wicStatewideRows;
    return {
      swRows,
      localRows: allLocal,
      totalCount: swRows.length + allLocal.length,
      countyCount: allLocal.length,
      interactiveUrl: "/?q=WIC",
      interactiveUrlEs: "/?lang=es&q=WIC",
    };
  }
  if (filterKey === "vita") {
    const vitaRe = /\bVITA\b|Tax-Aide|Tax Preparation|Tax Prep|Tax Filing|MyFreeTaxes|Free Tax|GetYourRefund/i;
    const matchedRaw = data.rows.filter(
      (r) => r.bucket === "Tax & Financial Help" && vitaRe.test(`${r.program || ""} ${r.agency || ""}`)
    );
    const swRows = dedupeRows(matchedRaw.filter(isStatewideRow));
    const localRaw = matchedRaw.filter((r) => r.county && r.county !== "Statewide");
    const localDeduped = dedupeRows(localRaw);
    const counties = new Set(localRaw.map((r) => r.county));
    const localRows = pickDiverseLocal(localDeduped, 45);
    return {
      swRows,
      localRows,
      allLocalRows: localRaw,
      totalCount: swRows.length + localDeduped.length,
      countyCount: counties.size,
      interactiveUrl: `/?need=${encodeURIComponent("Tax & Financial Help")}&q=tax`,
      interactiveUrlEs: `/?lang=es&need=${encodeURIComponent("Tax & Financial Help")}&q=tax`,
    };
  }
  if (filterKey === "dental") {
    const dentalRe = /\bdental\b|\bdentist\b/i;
    const matchedRaw = data.rows.filter((r) => dentalRe.test(`${r.program || ""} ${r.agency || ""}`));
    const swRows = dedupeRows(matchedRaw.filter(isStatewideRow));
    const localRaw = matchedRaw.filter((r) => r.county && r.county !== "Statewide");
    const localDeduped = dedupeRows(localRaw);
    const counties = new Set(localRaw.map((r) => r.county));
    const localRows = pickDiverseLocal(localDeduped, 54);
    return {
      swRows,
      localRows,
      allLocalRows: localRaw,
      totalCount: swRows.length + localDeduped.length,
      countyCount: counties.size,
      interactiveUrl: `/?need=${encodeURIComponent("Healthcare / Medicaid")}&q=dental`,
      interactiveUrlEs: `/?lang=es&need=${encodeURIComponent("Healthcare / Medicaid")}&q=dental`,
    };
  }
  return { swRows: [], localRows: [], totalCount: 0, countyCount: 0, interactiveUrl: "/", interactiveUrlEs: "/?lang=es" };
}

const SPECIAL_HUB_DATA = Object.fromEntries(SPECIAL_HUBS.map((h) => [h.filterKey, getSpecialHubData(h.filterKey)]));
const GLOBAL_COUNT_VARS = {
  totalListings: totalListings.toLocaleString(),
  noSsnCount: noSsnRows.length.toLocaleString(),
  statewideCount: statewideRows.length.toLocaleString(),
  dentalCount: (SPECIAL_HUB_DATA.dental?.totalCount || 0).toLocaleString(),
  dentalCounties: String(SPECIAL_HUB_DATA.dental?.countyCount || 100),
  vitaCount: (SPECIAL_HUB_DATA.vita?.totalCount || 0).toLocaleString(),
  vitaCounties: String(SPECIAL_HUB_DATA.vita?.countyCount || 0),
};

function getGuideListings(guide) {
  const fk = guide.filterKey || "bucket";
  let pool = [];
  if (fk === "financial") {
    const re = /emergency.*financial|cash|work first|hardship|grant|emergency assistance|epass/i;
    pool = data.rows.filter(
      (r) => r.bucket === "Tax & Financial Help" || re.test(`${r.program || ""} ${r.agency || ""}`)
    );
  } else if (fk === "furniture") {
    const re = /furniture|bed|mattress|restore|sleep in heavenly/i;
    pool = data.rows.filter(
      (r) => r.bucket === "Household Goods" || re.test(`${r.program || ""} ${r.agency || ""}`)
    );
  } else if (fk === "nemt") {
    pool = rowsByBucket.get("Transportation") || [];
  } else if (fk === "daycare") {
    const re = /child\s*care|daycare|smart start|pre-k|head start|subsid|voucher/i;
    pool = (rowsByBucket.get("Childcare & Family Support") || []).filter((r) =>
      re.test(`${r.program || ""} ${r.agency || ""} ${r.notes || ""}`)
    );
  } else if (fk === "counseling") {
    pool = rowsByBucket.get("Mental Health & Crisis") || [];
  } else if (fk === "dental") {
    const re = /\bdental\b|\bdentist\b/i;
    pool = data.rows.filter((r) => re.test(`${r.program || ""} ${r.agency || ""}`));
  } else {
    pool = rowsByBucket.get(guide.bucket) || [];
  }

  const sw = dedupeByAgency(dedupeRows(pool.filter(isStatewideRow)), 8);
  if (sw.length >= 6) return { rows: sw, labelType: "statewide" };
  const localNeeded = Math.max(8 - sw.length, 6);
  const local = pickDiverseLocal(dedupeRows(pool), localNeeded);
  return {
    rows: dedupeByAgency([...sw, ...local], 10),
    labelType: sw.length ? "mixed" : "local",
  };
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

const GENERATED_DIRS = ["county", "flyer", "city", "help", "local", "ayuda", "ciudad", "guides"];
for (const dirName of GENERATED_DIRS) {
  ensureDir(path.join(ROOT, dirName));
}

const writtenFiles = new Set();
function writeGenerated(relPath, content) {
  const abs = path.join(ROOT, relPath);
  fs.writeFileSync(abs, content, "utf8");
  writtenFiles.add(path.normalize(abs));
}

const sitemapUrls = [];
const sitemapSeen = new Set();
function registerUrl(loc, priority, changefreq, lastmod = generatedAt) {
  if (sitemapSeen.has(loc)) return;
  sitemapSeen.add(loc);
  sitemapUrls.push({ loc, priority, changefreq, lastmod: lastmod || generatedAt });
}

const datasetMaxVerified = maxVerifiedDate(data.rows, generatedAt);
registerUrl(`${SITE}/`, "1.0", "weekly", datasetMaxVerified);
registerUrl(`${SITE}/start`, "0.95", "weekly", datasetMaxVerified);
registerUrl(`${SITE}/es`, "0.9", "weekly", datasetMaxVerified);
registerUrl(`${SITE}/counties`, "0.9", "weekly", datasetMaxVerified);
registerUrl(`${SITE}/statewide`, "0.9", "weekly", maxVerifiedDate(statewideRows));
registerUrl(`${SITE}/about`, "0.7", "monthly", datasetMaxVerified);

// ---------- 1. Generate 14 Help Category Hub Pages (/help/<slug>) ----------
for (const cat of CATEGORIES) {
  const allCatRows = rowsByBucket.get(cat.bucket) || [];
  const swCatRows = statewideByBucket.get(cat.bucket) || [];

  const localByCounty = new Map();
  for (const county of allCounties) {
    const arr = (rowsByCounty.get(county) || []).filter((r) => (r.bucket || "Other") === cat.bucket);
    if (arr.length) localByCounty.set(county, arr);
  }
  const sortedCountyEntries = [...localByCounty.entries()].sort((a, b) => b[1].length - a[1].length);

  const featuredLocal = pickDiverseLocal(allCatRows, 36);

  const canonical = `${SITE}/help/${cat.slug}`;
  registerUrl(canonical, "0.9", "weekly", maxVerifiedDate(allCatRows));

  const countyCount = localByCounty.size;
  const esMeta = ES_CAT_META[cat.slug];
  const catVars = { count: allCatRows.length.toLocaleString(), counties: String(countyCount) };
  const pageTitle = cat.seoTitle
    ? interpolate(cat.seoTitle, catVars)
    : `${cat.shortTitle} in NC (${allCatRows.length.toLocaleString()} Free)`;
  const pageDesc = cat.seoDesc
    ? interpolate(cat.seoDesc, catVars)
    : `Find ${allCatRows.length.toLocaleString()} verified ${cat.shortTitle.toLowerCase()} programs across ${countyCount} NC counties. Direct phones, addresses & hours — free, no login.`;
  const pageH1 = cat.seoH1 || cat.title;
  const guideObj = cat.guideSlug ? GUIDE_BY_SLUG.get(cat.guideSlug) : null;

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
      buildItemListSchema(`${cat.shortTitle} Programs in North Carolina`, featuredAll),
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

  // Uncapped: link ALL top cities that have a /local/<city>-nc-<cat> page
  const cityCatLinksHtml = topCities
    .filter((city) => cityCatKeys.has(`${city}|${cat.slug}`))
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
        <input id="seoSearchInput" type="search" autocomplete="off" data-total-count="${allCatRows.length}" placeholder="Filter featured ${escapeHtml(cat.shortTitle.toLowerCase())} listings by city, county, ZIP, or name…" aria-label="Filter listings on this page" />
      </div>
      <div class="seo-bar-actions">
        <button type="button" id="seoNoSsnToggle" class="seo-nossn-toggle" aria-pressed="false">No SSN required</button>
        <a class="tool-btn tool-btn-primary" href="${escapeHtml(interactiveUrl)}" rel="nofollow">Search all ${allCatRows.length.toLocaleString()} in directory →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Print list</span></button>
      </div>
    </div>
    <p class="seo-count-line" role="status" aria-live="polite" aria-atomic="true">Showing <strong id="seoVisibleCount">${featuredAll.length}</strong> featured statewide &amp; regional programs out of <strong>${allCatRows.length.toLocaleString()}</strong> total verified NC listings across <strong>${countyCount}</strong> counties.</p>
  </div>

  ${renderGuideCalloutCard(guideObj, "en")}

  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — ${escapeHtml(pageH1)}</h2>
    <p>nc-resources.org/help/${cat.slug} · Please call before going · 24/7 referrals: 2-1-1 · Crisis: 988</p>
  </div>

  <div class="seo-listings">
    ${swCatRows.length ? `<section class="seo-cat-section" id="statewide">
      <div class="seo-cat-head">
        <h2>Statewide North Carolina ${escapeHtml(cat.shortTitle)} Programs (${swCatRows.length})</h2>
        <a href="/statewide">View all ${statewideRows.length} statewide programs →</a>
      </div>
      <div class="results">${swCatRows.map((r) => renderCard(r)).join("\n")}</div>
    </section>` : ""}

    <section class="seo-cat-section" id="featured-local">
      <div class="seo-cat-head">
        <h2>Featured Local ${escapeHtml(cat.shortTitle)} Agencies Across NC (${featuredLocal.length})</h2>
        <a href="${escapeHtml(interactiveUrl)}" rel="nofollow">Browse all ${allCatRows.length.toLocaleString()} →</a>
      </div>
      <div class="results">${featuredLocal.map((r) => renderCard(r)).join("\n")}</div>
    </section>
  </div>

  <div id="seoEmptyState" class="empty is-hidden">
    <p><strong>No featured listings match that search on this page.</strong></p>
    <p>Try <a href="${escapeHtml(interactiveUrl)}" rel="nofollow">searching all ${allCatRows.length.toLocaleString()} ${escapeHtml(cat.shortTitle)} listings</a> across every NC city and county.</p>
  </div>

  ${cityCatLinksHtml ? `<section class="seo-directory-block" id="by-city">
    <h2>North Carolina Cities for ${escapeHtml(cat.shortTitle)}</h2>
    <p>Jump directly to verified ${escapeHtml(cat.shortTitle.toLowerCase())} programs in North Carolina cities:</p>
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
    heroH1Html: escapeHtml(pageH1),
    heroSub: cat.seoIntro,
    navLinksHtml: `<a class="nav-link" href="/start">Start Here</a>
      <a class="nav-link" href="/guides">Guides</a>
      <a class="nav-link" href="/counties">Counties</a>
      ${esMeta ? `<a class="nav-link" href="/ayuda/${esMeta.esSlug}">Español</a>` : `<a class="nav-link" href="/es">Español</a>`}
      <a class="nav-link" href="/">Search Directory</a>`,
    bodyHtml,
  });

  writeGenerated(path.join("help", `${cat.slug}.html`), html);
}

// ---------- 1B. Generate 4 Specialized Directory Hubs (/help/*) & 2 Spanish Pairs (/ayuda/*) ----------
let specialHubEsCount = 0;
for (const hub of SPECIAL_HUBS) {
  const hubData = SPECIAL_HUB_DATA[hub.filterKey];
  const hubVars = {
    ...GLOBAL_COUNT_VARS,
    totalCount: hubData.totalCount.toLocaleString(),
    countyCount: String(hubData.countyCount),
  };
  const hubTitle = interpolate(hub.seoTitle, hubVars);
  const hubDesc = interpolate(hub.seoDesc, hubVars);
  const hubIntro = interpolate(hub.intro, hubVars);
  const hubCallout = hub.callout ? interpolate(hub.callout, hubVars) : "";
  const hubFaqs = (hub.faqs || []).map((f) => ({ q: interpolate(f.q, hubVars), a: interpolate(f.a, hubVars) }));

  const canonical = `${SITE}/help/${hub.slug}`;
  const esCanonical = hub.es ? `${SITE}/ayuda/${hub.es.slug}` : null;
  const hubLastMod = maxVerifiedDate([...hubData.swRows, ...(hubData.allLocalRows || hubData.localRows)]);
  registerUrl(canonical, "0.9", "weekly", hubLastMod);

  const featuredAll = [...hubData.swRows, ...hubData.localRows];
  const relGuide = hub.relatedGuideSlug ? GUIDE_BY_SLUG.get(hub.relatedGuideSlug) : null;
  const otherSpecialHtml = SPECIAL_HUBS.filter((h) => h.slug !== hub.slug)
    .map((h) => `<a class="seo-pill-link" href="/help/${h.slug}">${escapeHtml(h.shortTitle)}</a>`)
    .join("\n      ");

  const countyIndexSource = hubData.allLocalRows || hubData.localRows;
  const hubCountiesMap = new Map();
  for (const r of countyIndexSource) {
    if (r.county && r.county !== "Statewide") {
      hubCountiesMap.set(r.county, (hubCountiesMap.get(r.county) || 0) + 1);
    }
  }
  const hubCountyLinksHtml = [...hubCountiesMap.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([c, n]) => `<a class="seo-pill-link" href="/county/${slugify(c)}-county-nc">${escapeHtml(c)} County <span>${n}</span></a>`)
    .join("\n      ");

  const enJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ...orgGraphBase(),
      {
        "@type": "CollectionPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: hubTitle,
        description: hubDesc,
        dateModified: generatedAt,
        inLanguage: "en-US",
        isAccessibleForFree: true,
        isPartOf: { "@id": `${SITE}/#website` },
        about: { "@id": `${SITE}/#organization` },
      },
      breadcrumbSchema([
        { name: "NC Resources", url: `${SITE}/` },
        { name: "Action Guides & Directories", url: `${SITE}/guides` },
        { name: hub.shortTitle, url: canonical },
      ]),
      buildItemListSchema(hub.shortTitle, featuredAll),
      ...(hubFaqs.length ? [faqSchema(hubFaqs)] : []),
    ],
  };

  const enBodyHtml = `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span>
      <a href="/guides">Directories &amp; Guides</a><span aria-hidden="true">/</span>
      <span>${escapeHtml(hub.shortTitle)}</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearchInput" type="search" autocomplete="off" data-total-count="${hubData.totalCount}" placeholder="Filter ${escapeHtml(hub.shortTitle.toLowerCase())} by county, city, ZIP, or office name…" aria-label="Filter ${escapeHtml(hub.shortTitle)}" />
      </div>
      <div class="seo-bar-actions">
        <button type="button" id="seoNoSsnToggle" class="seo-nossn-toggle" aria-pressed="false">No SSN required</button>
        <a class="tool-btn tool-btn-primary" href="${escapeHtml(hubData.interactiveUrl)}" rel="nofollow">Interactive search →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Print list</span></button>
      </div>
    </div>
    <p class="seo-count-line" role="status" aria-live="polite" aria-atomic="true">Showing <strong id="seoVisibleCount">${featuredAll.length}</strong> verified listings${hubData.totalCount > featuredAll.length ? ` (out of <strong>${hubData.totalCount.toLocaleString()}</strong> total)` : ""} covering <strong>${hubData.countyCount}</strong> North Carolina counties.</p>
  </div>

  ${hubCallout ? `<div class="guide-callout"><strong>Quick Action:</strong> ${renderRichTextHtml(hubCallout)}</div>` : ""}
  ${renderGuideCalloutCard(relGuide, "en")}

  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — ${escapeHtml(hub.shortTitle)}</h2>
    <p>nc-resources.org/help/${hub.slug} · Please call before going · 24/7 referrals: 2-1-1 · Crisis: 988</p>
  </div>

  <div class="seo-listings">
    ${hubData.swRows.length ? `<section class="seo-cat-section" id="statewide">
      <div class="seo-cat-head">
        <h2>Statewide NC Portals &amp; Programs (${hubData.swRows.length})</h2>
        <a href="/statewide">All ${statewideRows.length} statewide programs →</a>
      </div>
      <div class="results">${hubData.swRows.map((r) => renderCard(r)).join("\n")}</div>
    </section>` : ""}

    <section class="seo-cat-section" id="local-offices">
      <div class="seo-cat-head">
        <h2>Verified Local North Carolina Offices (${hubData.localRows.length})</h2>
        <a href="${escapeHtml(hubData.interactiveUrl)}" rel="nofollow">Filter in full directory →</a>
      </div>
      <div class="results">${hubData.localRows.map((r) => renderCard(r)).join("\n")}</div>
    </section>
  </div>

  <div id="seoEmptyState" class="empty is-hidden">
    <p><strong>No matching offices on this page for that filter.</strong></p>
    <p>Try clearing your filter, <a href="${escapeHtml(hubData.interactiveUrl)}" rel="nofollow">searching the interactive directory</a>, or dialing <a href="tel:211"><strong>2-1-1</strong></a>.</p>
  </div>

  ${hubCountyLinksHtml ? `<section class="seo-directory-block">
    <h2>Browse Full County Directories (${hubCountiesMap.size} Counties)</h2>
    <div class="seo-link-grid">
      ${hubCountyLinksHtml}
    </div>
  </section>` : ""}

  ${renderFaqSection(hubFaqs, `${hub.shortTitle} — FAQ`)}

  <section class="seo-directory-block">
    <h2>More Specialized NC Directories &amp; Guides</h2>
    <div class="seo-link-grid">
      ${otherSpecialHtml}
      <a class="seo-pill-link" href="/guides">All ${NC_GUIDES.length} Action Guides</a>
      <a class="seo-pill-link" href="/start">Start Here Crisis Helper</a>
      <a class="seo-pill-link" href="/counties">All 100 NC Counties <span>100</span></a>
    </div>
  </section>
`;

  const enHtml = pageShell({
    pageType: "special_hub",
    title: hubTitle,
    description: hubDesc,
    canonical,
    hreflangs: esCanonical
      ? [
          { lang: "en-US", href: canonical },
          { lang: "es-US", href: esCanonical },
          { lang: "x-default", href: canonical },
        ]
      : [],
    jsonLd: enJsonLd,
    heroEyebrow: `North Carolina Specialized Directory · ${hubData.countyCount} Counties Covered`,
    heroH1Html: safeH1Html(hub.h1),
    heroSub: hubIntro,
    navLinksHtml: `<a class="nav-link" href="/start">Start Here</a>
      <a class="nav-link" href="/guides">Guides</a>
      <a class="nav-link" href="/counties">Counties</a>
      ${esCanonical ? `<a class="nav-link" href="/ayuda/${hub.es.slug}">Español</a>` : `<a class="nav-link" href="/es">Español</a>`}
      <a class="nav-link" href="/">Search Directory</a>`,
    bodyHtml: enBodyHtml,
  });

  writeGenerated(path.join("help", `${hub.slug}.html`), enHtml);

  // Paired Spanish Specialized Hub (/ayuda/<hub.es.slug>)
  if (hub.es && esCanonical) {
    specialHubEsCount++;
    registerUrl(esCanonical, "0.88", "weekly", hubLastMod);
    const relEsGuide = hub.relatedGuideSlug ? ES_GUIDE_BY_EN_SLUG.get(hub.relatedGuideSlug) : null;
    const esTitle = interpolate(hub.es.seoTitle, hubVars);
    const esDesc = interpolate(hub.es.seoDesc, hubVars);
    const esIntro = interpolate(hub.es.intro, hubVars);
    const esCallout = hub.es.callout ? interpolate(hub.es.callout, hubVars) : "";
    const esFaqs = (hub.es.faqs || []).map((f) => ({ q: interpolate(f.q, hubVars), a: interpolate(f.a, hubVars) }));

    const esJsonLd = {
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
          { name: hub.es.shortTitle, url: esCanonical },
        ]),
        buildItemListSchema(hub.es.shortTitle, featuredAll),
        ...(esFaqs.length ? [faqSchema(esFaqs)] : []),
      ],
    };

    const esBodyHtml = `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Ruta de navegación">
      <a href="/es">Español</a><span aria-hidden="true">/</span><span>${escapeHtml(hub.es.shortTitle)}</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearchInput" type="search" autocomplete="off" data-total-count="${hubData.totalCount}" placeholder="Filtrar por condado, ciudad, código postal o nombre…" aria-label="Filtrar ${escapeHtml(hub.es.shortTitle)}" />
      </div>
      <div class="seo-bar-actions">
        <button type="button" id="seoNoSsnToggle" class="seo-nossn-toggle" aria-pressed="false">Sin Seguro Social</button>
        <a class="tool-btn tool-btn-primary" href="${escapeHtml(hubData.interactiveUrlEs)}" rel="nofollow">Buscador interactivo →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Imprimir lista</span></button>
      </div>
    </div>
    <p class="seo-count-line" role="status" aria-live="polite" aria-atomic="true">Mostrando <strong id="seoVisibleCount">${featuredAll.length}</strong> oficinas verificadas en <strong>${hubData.countyCount}</strong> condados de Carolina del Norte.</p>
  </div>

  ${esCallout ? `<div class="guide-callout"><strong>Acción Rápida:</strong> ${renderRichTextHtml(esCallout)}</div>` : ""}
  ${renderGuideCalloutCard(relEsGuide, "es")}

  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — ${escapeHtml(hub.es.shortTitle)}</h2>
    <p>nc-resources.org/ayuda/${hub.es.slug} · Llama antes de ir · Referencias 24/7: 2-1-1</p>
  </div>

  <div class="seo-listings">
    ${hubData.swRows.length ? `<section class="seo-cat-section" id="estatal">
      <div class="seo-cat-head">
        <h2>Portales Estatales de NC (${hubData.swRows.length})</h2>
        <a href="/es">Inicio en Español →</a>
      </div>
      <div class="results">${hubData.swRows.map((r) => renderCard(r, "es")).join("\n")}</div>
    </section>` : ""}

    <section class="seo-cat-section" id="oficinas-locales">
      <div class="seo-cat-head">
        <h2>Oficinas Locales en Carolina del Norte (${hubData.localRows.length})</h2>
        <a href="${escapeHtml(hubData.interactiveUrlEs)}" rel="nofollow">Buscar en el directorio →</a>
      </div>
      <div class="results">${hubData.localRows.map((r) => renderCard(r, "es")).join("\n")}</div>
    </section>
  </div>

  <div id="seoEmptyState" class="empty is-hidden">
    <p><strong>No se encontraron oficinas con ese filtro en esta página.</strong></p>
    <p>Prueba el <a href="${escapeHtml(hubData.interactiveUrlEs)}" rel="nofollow">buscador interactivo en español</a> o llama gratis al <a href="tel:211"><strong>2-1-1</strong></a>.</p>
  </div>

  ${renderFaqSection(esFaqs, `${hub.es.shortTitle} — Preguntas Frecuentes`)}

  <section class="seo-directory-block">
    <h2>Más Recursos en Español en Carolina del Norte</h2>
    <div class="seo-link-grid">
      <a class="seo-pill-link" href="/es">Directorio Principal en Español</a>
      <a class="seo-pill-link" href="/ayuda/sin-seguro-social">Ayuda Sin Seguro Social</a>
      ${SPECIAL_HUBS.filter((h) => h.es && h.slug !== hub.slug).map((h) => `<a class="seo-pill-link" href="/ayuda/${h.es.slug}">${escapeHtml(h.es.shortTitle)}</a>`).join("\n      ")}
      ${ES_GUIDES.map((eg) => `<a class="seo-pill-link" href="/ayuda/${eg.slug}">${escapeHtml(eg.title)}</a>`).join("\n      ")}
    </div>
  </section>
`;

    const esHtml = pageShell({
      lang: "es",
      pageType: "spanish_special_hub",
      title: esTitle,
      description: esDesc,
      canonical: esCanonical,
      hreflangs: [
        { lang: "en-US", href: canonical },
        { lang: "es-US", href: esCanonical },
        { lang: "x-default", href: canonical },
      ],
      jsonLd: esJsonLd,
      heroEyebrow: `Directorio en Español · ${hubData.countyCount} Condados de NC`,
      heroH1Html: safeH1Html(hub.es.h1),
      heroSub: esIntro,
      navLinksHtml: `<a class="nav-link" href="/start?lang=es" rel="nofollow">Comenzar</a>
      <a class="nav-link" href="/es">Inicio Español</a>
      <a class="nav-link" href="/ayuda/sin-seguro-social">Sin Seguro Social</a>
      <a class="nav-link" href="/help/${hub.slug}">English</a>`,
      bodyHtml: esBodyHtml,
    });

    writeGenerated(path.join("ayuda", `${hub.es.slug}.html`), esHtml);
  }
}

// ---------- 2. Generate All 100 County Pages (/county/<slug>-county-nc) & 100 Printable Flyers (/flyer/<slug>-county-nc) ----------
function formatFlyerItemHtml(r) {
  const name = escapeHtml(formatAgencyName(r.agency));
  const tel = telHref(r.phone);
  const phonePart = tel
    ? `<a class="flyer-item-phone" href="${tel}">${escapeHtml(r.phone)}</a>`
    : (r.phone ? `<strong>${escapeHtml(r.phone)}</strong>` : "Call 2-1-1");
  const addrParts = [
    isPhysicalStreetAddress(r.address) ? r.address : null,
    r.city && r.city !== "Statewide" ? r.city : null,
  ].filter(Boolean);
  const addrStr = addrParts.length ? ` · ${escapeHtml(addrParts.join(", "))}` : "";
  const progStr = r.program && r.program !== r.bucket ? ` (${escapeHtml(truncateWordBoundary(r.program, 44))})` : "";
  return `<div class="flyer-item"><span class="flyer-item-name">${name}</span><span class="flyer-item-meta">${phonePart}${addrStr}${progStr}</span></div>`;
}

for (const county of allCounties) {
  const cSlug = `${slugify(county)}-county-nc`;
  const canonical = `${SITE}/county/${cSlug}`;
  const countyRows = rowsByCounty.get(county) || [];
  const countyLastMod = maxVerifiedDate(countyRows);
  registerUrl(canonical, POPULAR_COUNTIES.includes(county) ? "0.9" : "0.8", "weekly", countyLastMod);

  const grouped = groupByCategoryOrder(countyRows);

  const foodCount = countyRows.filter((r) => r.bucket === "Food & Meals").length;
  const housingCount = countyRows.filter((r) => r.bucket === "Rent / Housing Assistance" || r.bucket === "Shelter").length;
  const healthCount = countyRows.filter((r) => r.bucket === "Healthcare / Medicaid").length;
  const utilCount = countyRows.filter((r) => r.bucket === "Utilities").length;

  const localCitiesMap = {};
  for (const r of countyRows) {
    if (r.city && r.city !== "Statewide" && cityBelongsToCounty(r.city, county)) {
      localCitiesMap[r.city] = (localCitiesMap[r.city] || 0) + 1;
    }
  }
  const localCities = Object.entries(localCitiesMap).sort((a, b) => b[1] - a[1]);
  const topCityNames = localCities.slice(0, 4).map(([c]) => c);
  const cityPhrase = topCityNames.length ? ` (including ${topCityNames.join(", ")})` : "";

  const longCountyTitle = `${county} County, NC Free Help — Food, Rent & Aid (${countyRows.length})`;
  const pageTitle = longCountyTitle.length <= 60 ? longCountyTitle : `${county} County, NC Free Help (${countyRows.length} Sites)`;
  const topCityHint = topCityNames.length ? ` (${topCityNames.slice(0, 2).join(", ")})` : "";
  const descWithCities = `${countyRows.length} free programs in ${county} County, NC${topCityHint}: ${foodCount} food pantries, ${housingCount} rent/shelter, ${utilCount} utilities & ${healthCount} clinics.`;
  const pageDesc = descWithCities.length <= 155
    ? descWithCities
    : `${countyRows.length} free programs in ${county} County, NC: ${foodCount} food pantries, ${housingCount} rent/shelter, ${utilCount} utilities & ${healthCount} clinics. No login.`;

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
      a: `All community programs listed in our ${county} County directory are free or sliding-scale public services. Many local food pantries, clothing closets, and clinics do not require a Social Security number — tap the "No SSN required" filter above to view programs open without an SSN in ${county} County.`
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
        countyRows
      ),
      faqSchema(faqs),
    ],
  };

  const interactiveUrl = `/?place=county&county=${encodeURIComponent(county)}`;

  const catFilterButtons = [
    `<button type="button" class="seo-cat-pill is-active" data-seo-cat="" aria-pressed="true">All categories (${countyRows.length})</button>`,
    ...grouped.map(({ cat, rows }) => `<button type="button" class="seo-cat-pill" data-seo-cat="${escapeHtml(cat.bucket)}" aria-pressed="false">${escapeHtml(cat.shortTitle)} (${rows.length})</button>`),
  ].join("\n      ");

  const MAX_PER_CAT = 8;
  const shownCount = grouped.reduce((sum, g) => sum + Math.min(g.rows.length, MAX_PER_CAT), 0);
  const sectionsHtml = grouped.map(({ cat, rows }) => {
    const shown = rows.slice(0, MAX_PER_CAT);
    const more = rows.length - shown.length;
    const hasLocalPage = countyCatKeys.has(`${county}|${cat.slug}`);
    const catTarget = hasLocalPage
      ? `/local/${cSlug}-${cat.slug}`
      : `/?place=county&county=${encodeURIComponent(county)}&need=${encodeURIComponent(cat.bucket)}`;
    const nf = nofollowAttr(catTarget);
    return `
    <section class="seo-cat-section" id="${cat.slug}">
      <div class="seo-cat-head">
        <h2>${escapeHtml(cat.shortTitle)} in ${escapeHtml(county)} County (${rows.length})</h2>
        <a href="${escapeHtml(catTarget)}"${nf}>${hasLocalPage ? `Dedicated ${escapeHtml(cat.shortTitle)} page (${rows.length}) →` : (more > 0 ? `View all ${rows.length} →` : `All NC ${escapeHtml(cat.shortTitle)} →`)}</a>
      </div>
      <div class="results">${shown.map((r) => renderCard(r)).join("\n")}</div>
      ${more > 0 ? `<div class="load-more-wrap"><a class="load-more-btn" href="${escapeHtml(catTarget)}"${nf}>View all ${rows.length} ${escapeHtml(cat.shortTitle)} agencies in ${escapeHtml(county)} County (+${more} more) →</a></div>` : ""}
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
          : `/?city=${encodeURIComponent(city).replace(/'/g, "%27")}`;
        return `<a class="seo-pill-link" href="${escapeHtml(href)}"${nofollowAttr(href)}>${escapeHtml(city)}, NC <span>${n}</span></a>`;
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
        <input id="seoSearchInput" type="search" autocomplete="off" data-place-type="county" data-place-name="${escapeHtml(county)}" data-total-count="${countyRows.length}" placeholder="Search ${countyRows.length} programs in ${escapeHtml(county)} County (e.g. food, rent, WIC, dental, ZIP)…" aria-label="Filter ${escapeHtml(county)} County resources" />
      </div>
      <div class="seo-bar-actions">
        <button type="button" id="seoNoSsnToggle" class="seo-nossn-toggle" aria-pressed="false">No SSN required</button>
        <a class="tool-btn" href="/flyer/${cSlug}">${ICONS.print}<span>1-Page Printable Flyer (QR)</span></a>
        <a class="tool-btn tool-btn-primary" href="${escapeHtml(interactiveUrl)}" rel="nofollow">Open interactive filters →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Print list</span></button>
      </div>
    </div>
    <div class="seo-cat-pills" role="group" aria-label="Filter by help category">
      ${catFilterButtons}
    </div>
    <p class="seo-count-line" role="status" aria-live="polite" aria-atomic="true">Showing <strong id="seoVisibleCount">${shownCount}</strong> featured verified programs (${countyRows.length} total in ${escapeHtml(county)} County, NC) · Plus <a href="/statewide">${statewideRows.length} statewide NC programs</a> · <a href="/flyer/${cSlug}">Print 1-page QR handout →</a></p>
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

  ${renderGuidesStripHtml({ includeSpecialHubs: false })}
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

  writeGenerated(path.join("county", `${cSlug}.html`), html);

  // ---------- 2B. Generate Printable 1-Page County Quick-Reference Flyer (/flyer/<slug>-county-nc) ----------
  const flyerCanonical = `${SITE}/flyer/${cSlug}`;

  const usedInFlyerAgency = new Set();
  const usedInFlyerPhone = new Set();
  const claimFlyerRows = (candidates, limit) => {
    const out = [];
    for (const r of candidates) {
      const k = normAgencyKey(r.agency);
      const p = phone10(r.phone);
      if (!k || usedInFlyerAgency.has(k)) continue;
      if (p && !SHORT_CODES.has(p) && usedInFlyerPhone.has(p)) continue;
      usedInFlyerAgency.add(k);
      if (p && !SHORT_CODES.has(p)) usedInFlyerPhone.add(p);
      out.push(r);
      if (out.length >= limit) break;
    }
    return out;
  };

  const sortedCounty = countyRows;
  const dssEntry = primaryDssByCounty.get(county)?.r;
  const flyerDss = dssEntry ? claimFlyerRows([dssEntry], 1) : [];

  const wicEntry = primaryWicByCounty.get(county)?.r;
  const flyerWic = wicEntry
    ? claimFlyerRows([wicEntry], 1)
    : claimFlyerRows(sortedCounty.filter((r) => r.bucket === "Healthcare / Medicaid"), 1);

  const flyerFood = claimFlyerRows(sortedCounty.filter((r) => r.bucket === "Food & Meals"), 3);

  const rentCands = sortedCounty.filter((r) => r.bucket === "Rent / Housing Assistance");
  const utilCands = sortedCounty.filter((r) => r.bucket === "Utilities");
  const flyerRentUtil = [];
  if (rentCands.length) flyerRentUtil.push(...claimFlyerRows(rentCands, 1));
  if (utilCands.length) flyerRentUtil.push(...claimFlyerRows(utilCands, 1));
  if (flyerRentUtil.length < 2) {
    flyerRentUtil.push(...claimFlyerRows([...rentCands, ...utilCands], 2 - flyerRentUtil.length));
  }

  const shelterCands = sortedCounty.filter((r) => r.bucket === "Shelter");
  const crisisCands = sortedCounty.filter((r) => r.bucket === "Mental Health & Crisis");
  const flyerShelterCrisis = [];
  if (shelterCands.length) flyerShelterCrisis.push(...claimFlyerRows(shelterCands, 1));
  if (crisisCands.length) flyerShelterCrisis.push(...claimFlyerRows(crisisCands, 1));
  if (flyerShelterCrisis.length < 2) {
    flyerShelterCrisis.push(...claimFlyerRows([...shelterCands, ...crisisCands], 2 - flyerShelterCrisis.length));
  }

  const clinicCands = sortedCounty.filter((r) => r.bucket === "Healthcare / Medicaid");
  const isWalkInClinic = (r) =>
    isPhysicalStreetAddress(r.address) &&
    !/charity\s*care|financial\s+assistance|online\s+only|website\s+only|medicaid\s+portal/i.test(
      `${r.agency || ""} ${r.program || ""} ${r.address || ""}`
    );
  const flyerClinics = claimFlyerRows(
    [...clinicCands.filter(isWalkInClinic), ...clinicCands.filter((r) => !isWalkInClinic(r))],
    2
  );
  const flyerTransit = claimFlyerRows(sortedCounty.filter((r) => r.bucket === "Transportation"), 1);

  const allFlyerRows = [
    ...flyerDss, ...flyerWic, ...flyerFood, ...flyerRentUtil,
    ...flyerShelterCrisis, ...flyerClinics, ...flyerTransit,
  ];
  registerUrl(flyerCanonical, "0.75", "monthly", maxVerifiedDate(allFlyerRows.length ? allFlyerRows : countyRows));

  const flyerSections = [
    {
      title: "County DSS / Social Services (SNAP, Medicaid, LIEAP/CIP)",
      items: flyerDss,
      fallback: '<div class="flyer-item"><span class="flyer-item-name">NC ePASS Online Benefits</span><span class="flyer-item-meta">epass.nc.gov · Dial <a class="flyer-item-phone" href="tel:211">2-1-1</a> for local DSS</span></div>',
    },
    {
      title: "County Health Dept & WIC Nutrition",
      items: flyerWic,
      fallback: '<div class="flyer-item"><span class="flyer-item-name">NC WIC Statewide Referral</span><span class="flyer-item-meta"><a class="flyer-item-phone" href="tel:+18003672229">1-800-367-2229</a> · Free food &amp; formula</span></div>',
    },
    {
      title: "Local Food Pantries & Meals",
      items: flyerFood,
      fallback: '<div class="flyer-item"><span class="flyer-item-name">NC 2-1-1 Same-Day Food Referrals</span><span class="flyer-item-meta">Dial <a class="flyer-item-phone" href="tel:211">2-1-1</a> (24/7, English &amp; Español)</span></div>',
    },
    {
      title: "Emergency Rent & Utility Bill Help",
      items: flyerRentUtil,
      fallback: '<div class="flyer-item"><span class="flyer-item-name">NC Crisis Intervention (CIP) &amp; LIEAP</span><span class="flyer-item-meta">Apply at epass.nc.gov or county DSS · Dial <a class="flyer-item-phone" href="tel:211">2-1-1</a></span></div>',
    },
    {
      title: "Emergency Shelter & Crisis Support",
      items: flyerShelterCrisis,
      fallback: '<div class="flyer-item"><span class="flyer-item-name">24/7 Shelter Intake &amp; Crisis Lines</span><span class="flyer-item-meta">Shelter: <a class="flyer-item-phone" href="tel:211">2-1-1</a> · Crisis: <a class="flyer-item-phone" href="tel:988">988</a> · DV: <a class="flyer-item-phone" href="tel:+18007997233">1-800-799-7233</a></span></div>',
    },
    {
      title: "Free & Sliding-Scale Medical / Dental Clinics",
      items: flyerClinics,
      fallback: '<div class="flyer-item"><span class="flyer-item-name">NC MedAssist Free Prescriptions</span><span class="flyer-item-meta"><a class="flyer-item-phone" href="tel:+18663311348">1-866-331-1348</a> · Free Rx statewide</span></div>',
    },
    {
      title: "County Transit & Medical Rides (NEMT)",
      items: flyerTransit,
      fallback: '<div class="flyer-item"><span class="flyer-item-name">NC Medicaid Medical Rides (NEMT)</span><span class="flyer-item-meta">Call your Medicaid plan or county DSS 2–3 days ahead</span></div>',
    },
  ];

  const flyerTitle = `${county} County NC Help Flyer (1-Page Printable)`;
  const flyerDesc = `1-page printable help flyer for ${county} County, NC: local DSS, WIC, food pantries, rent & utility aid, shelters, clinics, 24/7 hotlines & QR code.`;
  const qrSvg = renderQrSvg(canonical, `QR code to ${county} County NC Resources directory`);

  const flyerJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ...orgGraphBase(),
      {
        "@type": "WebPage",
        "@id": `${flyerCanonical}#webpage`,
        url: flyerCanonical,
        name: flyerTitle,
        description: flyerDesc,
        dateModified: generatedAt,
        inLanguage: "en-US",
        isAccessibleForFree: true,
        isPartOf: { "@id": `${SITE}/#website` },
        about: { "@type": "AdministrativeArea", name: `${county} County, North Carolina` },
      },
      breadcrumbSchema([
        { name: "NC Resources", url: `${SITE}/` },
        { name: "All 100 NC Counties", url: `${SITE}/counties` },
        { name: `${county} County`, url: canonical },
        { name: "1-Page Printable Flyer", url: flyerCanonical },
      ]),
    ],
  };

  const flyerHtml = `<!DOCTYPE html>
<html lang="en" data-page-type="flyer" data-county="${escapeHtml(county)}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#081C36" />
<meta name="color-scheme" content="light" />
<meta name="ncr-data-base" content="${escapeHtml(DATA_BASE)}" />
<meta name="description" content="${escapeHtml(flyerDesc)}" />
<meta name="robots" content="index, follow" />
<meta property="og:title" content="${escapeHtml(flyerTitle)}" />
<meta property="og:description" content="${escapeHtml(flyerDesc)}" />
<meta property="og:type" content="website" />
<meta property="og:url" content="${escapeHtml(flyerCanonical)}" />
<meta property="og:site_name" content="NC Resources" />
<meta property="og:locale" content="en_US" />
<meta property="og:image" content="${SITE}/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${escapeHtml(`${county} County, NC 1-page printable community help flyer`)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(flyerTitle)}" />
<meta name="twitter:description" content="${escapeHtml(flyerDesc)}" />
<meta name="twitter:image" content="${SITE}/og-image.png" />
<link rel="canonical" href="${escapeHtml(flyerCanonical)}" />
<title>${escapeHtml(flyerTitle)}</title>
<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.webmanifest" />
<link rel="stylesheet" href="/styles.css?v=${CSS_VER}" />
<script src="/analytics.js?v=${ANALYTICS_VER}" defer></script>
<script type="application/ld+json">
${safeJsonLd(flyerJsonLd)}
</script>
</head>
<body>
<a class="skip-link" href="#flyer-sheet">Skip to printable flyer</a>

<div class="flyer-toolbar" role="region" aria-label="Flyer print controls">
  <div class="flyer-toolbar-actions">
    <button type="button" id="seoPrintBtn" class="btn-primary seo-print-btn" data-print-page="1">${ICONS.print}<span>Print 1-Page Flyer</span></button>
    <a class="tool-btn" href="/county/${cSlug}">← Back to Full ${escapeHtml(county)} County Directory (${countyRows.length})</a>
    <a class="tool-btn" href="/counties">All 100 Counties</a>
  </div>
  <p class="flyer-toolbar-note">Formatted for 1 US Letter page · Bilingual EN/ES · Free to copy &amp; post</p>
</div>

<main id="flyer-sheet">
  <article class="flyer-sheet">
    <header class="flyer-header">
      <div>
        <h1>${escapeHtml(county)} County, NC — Free Community Help</h1>
        <p class="flyer-header-sub">Ayuda Comunitaria Gratis · Condado de ${escapeHtml(county)}, NC · Please call before going / Llama antes de ir</p>
      </div>
      <div class="flyer-header-meta">
        <strong>nc-resources.org/county/${cSlug}</strong>
        <span>${countyRows.length} local listings · Updated ${escapeHtml(formatVerifiedDate(generatedAt))}</span>
      </div>
    </header>

    <section class="flyer-hotlines" aria-label="24/7 Emergency and Statewide Hotlines">
      <span class="flyer-hl-urgent"><strong><a href="tel:911">911</a></strong> Emergency</span>
      <span><strong><a href="tel:211">2-1-1</a></strong> 24/7 Referrals (EN/ES)</span>
      <span><strong><a href="tel:988">988</a></strong> Crisis Lifeline (ES: 2)</span>
      <span><strong><a href="tel:+18007997233">1-800-799-7233</a></strong> Domestic Violence</span>
      <span><strong>epass.nc.gov</strong> SNAP/Medicaid/LIEAP</span>
      <span><strong><a href="tel:+18662195262">1-866-219-5262</a></strong> Legal Aid NC</span>
      <span><strong><a href="tel:+18663311348">1-866-331-1348</a></strong> NC MedAssist Free Rx</span>
    </section>

    <div class="flyer-grid">
      ${flyerSections.map((sec) => `<section class="flyer-section">
        <h2>${escapeHtml(sec.title)}</h2>
        ${sec.items.length ? sec.items.map(formatFlyerItemHtml).join("\n        ") : sec.fallback}
      </section>`).join("\n      ")}
    </div>

    <footer class="flyer-footer">
      <div class="flyer-footer-copy">
        <p><strong>Free Public Service · No Login · No Ads · Many local pantries &amp; clinics require NO SSN.</strong></p>
        <p><strong>Servicio Público Gratuito · Sin Cuenta · Muchas despensas y clínicas NO piden Seguro Social.</strong></p>
        <p>Scan the QR code for all <strong>${countyRows.length}</strong> ${escapeHtml(county)} County listings, live hours, directions &amp; Spanish guides — or visit <strong>nc-resources.org/start</strong> for a 2-tap personalized plan.</p>
      </div>
      <div class="flyer-qr-wrap">
        ${qrSvg}
        <span class="flyer-qr-cap">Scan for all ${countyRows.length} listings</span>
      </div>
    </footer>
  </article>
</main>

<div id="toast" class="toast" role="status" aria-live="polite" aria-atomic="true"></div>
<script src="/seo-page.js?v=${SEO_JS_VER}" defer></script>
</body>
</html>
`;

  writeGenerated(path.join("flyer", `${cSlug}.html`), flyerHtml);
}

// ---------- 3. Generate Top NC City Pages (/city/<slug>-nc) ----------
for (const city of topCities) {
  const slug = `${slugify(city)}-nc`;
  const canonical = `${SITE}/city/${slug}`;
  const cityRows = rowsByCity.get(city) || [];
  registerUrl(canonical, "0.85", "weekly", maxVerifiedDate(cityRows));

  const grouped = groupByCategoryOrder(cityRows);
  const parentCounty = primaryCountyForCity(city);
  const countyRowsCount = parentCounty ? (rowsByCounty.get(parentCounty) || []).length : 0;

  const foodCount = cityRows.filter((r) => r.bucket === "Food & Meals").length;
  const housingCount = cityRows.filter((r) => r.bucket === "Rent / Housing Assistance" || r.bucket === "Shelter").length;
  const healthCount = cityRows.filter((r) => r.bucket === "Healthcare / Medicaid").length;
  const utilCount = cityRows.filter((r) => r.bucket === "Utilities").length;

  const longCityTitle = `${city}, NC Free Help — Food, Rent & Clinics (${cityRows.length})`;
  const pageTitle = longCityTitle.length <= 60 ? longCityTitle : `${city}, NC Free Help (${cityRows.length} Programs)`;
  const cityDescWithCounty = `${cityRows.length} free programs in ${city}, NC (${parentCounty} Co.): ${foodCount} food pantries, ${housingCount} rent/shelter, ${utilCount} utilities & ${healthCount} clinics.`;
  const pageDesc = parentCounty && cityDescWithCounty.length <= 155
    ? cityDescWithCounty
    : `${cityRows.length} free programs in ${city}, NC: ${foodCount} food pantries, ${housingCount} rent/shelter, ${utilCount} utilities & ${healthCount} clinics. No login.`;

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
        cityRows
      ),
      faqSchema(faqs),
    ],
  };

  const interactiveUrl = `/?city=${encodeURIComponent(city)}`;
  const catFilterButtons = [
    `<button type="button" class="seo-cat-pill is-active" data-seo-cat="" aria-pressed="true">All categories (${cityRows.length})</button>`,
    ...grouped.map(({ cat, rows }) => `<button type="button" class="seo-cat-pill" data-seo-cat="${escapeHtml(cat.bucket)}" aria-pressed="false">${escapeHtml(cat.shortTitle)} (${rows.length})</button>`),
  ].join("\n      ");

  const MAX_CITY_PER_CAT = 8;
  const shownCityCount = grouped.reduce((sum, g) => sum + Math.min(g.rows.length, MAX_CITY_PER_CAT), 0);
  const sectionsHtml = grouped.map(({ cat, rows }) => {
    const shown = rows.slice(0, MAX_CITY_PER_CAT);
    const more = rows.length - shown.length;
    const hasLocalPage = cityCatKeys.has(`${city}|${cat.slug}`);
    const catTarget = hasLocalPage
      ? `/local/${slug}-${cat.slug}`
      : `/?city=${encodeURIComponent(city)}&need=${encodeURIComponent(cat.bucket)}`;
    const nf = nofollowAttr(catTarget);
    return `
    <section class="seo-cat-section" id="${cat.slug}">
      <div class="seo-cat-head">
        <h2>${escapeHtml(cat.shortTitle)} in ${escapeHtml(city)}, NC (${rows.length})</h2>
        <a href="${escapeHtml(catTarget)}"${nf}>${hasLocalPage ? `Dedicated ${escapeHtml(cat.shortTitle)} page (${rows.length}) →` : (more > 0 ? `View all ${rows.length} →` : `All NC ${escapeHtml(cat.shortTitle)} →`)}</a>
      </div>
      <div class="results">${shown.map((r) => renderCard(r)).join("\n")}</div>
      ${more > 0 ? `<div class="load-more-wrap"><a class="load-more-btn" href="${escapeHtml(catTarget)}"${nf}>View all ${rows.length} ${escapeHtml(cat.shortTitle)} agencies in ${escapeHtml(city)}, NC (+${more} more) →</a></div>` : ""}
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
        <input id="seoSearchInput" type="search" autocomplete="off" data-place-type="city" data-place-name="${escapeHtml(city)}" data-total-count="${cityRows.length}" placeholder="Search ${cityRows.length} programs in ${escapeHtml(city)}, NC (name, ZIP, keyword)…" aria-label="Filter ${escapeHtml(city)} resources" />
      </div>
      <div class="seo-bar-actions">
        <button type="button" id="seoNoSsnToggle" class="seo-nossn-toggle" aria-pressed="false">No SSN required</button>
        ${parentCounty ? `<a class="tool-btn" href="/county/${slugify(parentCounty)}-county-nc">All ${countyRowsCount} in ${escapeHtml(parentCounty)} County</a>` : ""}
        <a class="tool-btn tool-btn-primary" href="${escapeHtml(interactiveUrl)}" rel="nofollow">Interactive search →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Print list</span></button>
      </div>
    </div>
    <div class="seo-cat-pills" role="group" aria-label="Filter by help category">
      ${catFilterButtons}
    </div>
    <p class="seo-count-line" role="status" aria-live="polite" aria-atomic="true">Showing <strong id="seoVisibleCount">${shownCityCount}</strong> featured verified programs (${cityRows.length} total in ${escapeHtml(city)}, NC)${parentCounty ? ` · See also all <a href="/county/${slugify(parentCounty)}-county-nc">${countyRowsCount} ${escapeHtml(parentCounty)} County programs</a>` : ""} and <a href="/statewide">${statewideRows.length} statewide NC programs</a>.</p>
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

  ${renderGuidesStripHtml({ includeSpecialHubs: false })}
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
    navLinksHtml: `<a class="nav-link" href="/start">Start Here</a>
      <a class="nav-link" href="/guides">Guides</a>
      <a class="nav-link" href="/counties">Counties</a>
      ${hasEsCity ? `<a class="nav-link" href="/ciudad/${slug}">Español</a>` : `<a class="nav-link" href="/es">Español</a>`}
      <a class="nav-link" href="/">Search Directory</a>`,
    bodyHtml,
  });

  writeGenerated(path.join("city", `${slug}.html`), html);
}

// ---------- 4. Generate Statewide Hub Page (/statewide) ----------
{
  const canonical = `${SITE}/statewide`;
  const grouped = groupByCategoryOrder(statewideRows);
  const pageTitle = `NC Government & Emergency Financial Aid (${statewideRows.length} Free)`;
  const pageDesc = `${statewideRows.length} statewide NC government & emergency financial aid programs: NC ePASS, NC MedAssist, NCCARE360, 2-1-1 & 988 across all 100 counties.`;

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
      a: "Every one of North Carolina's 100 counties has its own county DSS office and local food/housing agencies. Visit our NC County DSS Directory or All 100 Counties index to find your county's direct phone numbers and addresses."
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
      buildItemListSchema("Statewide North Carolina Assistance Programs", statewideRows),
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
      <div class="results">${rows.map((r) => renderCard(r)).join("\n")}</div>
    </section>`).join("\n");

  const bodyHtml = `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span><span>Statewide NC Programs</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearchInput" type="search" autocomplete="off" data-total-count="${statewideRows.length}" placeholder="Search ${statewideRows.length} statewide NC programs (e.g. ePASS, SNAP, LIEAP, MedAssist, NCCARE360, veterans)…" aria-label="Filter statewide programs" />
      </div>
      <div class="seo-bar-actions">
        <button type="button" id="seoNoSsnToggle" class="seo-nossn-toggle" aria-pressed="false">No SSN required</button>
        <a class="tool-btn tool-btn-primary" href="/counties">Find local county help →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Print list</span></button>
      </div>
    </div>
    <div class="seo-cat-pills" role="group" aria-label="Filter by help category">
      ${catFilterButtons}
    </div>
    <p class="seo-count-line" role="status" aria-live="polite" aria-atomic="true">Showing <strong id="seoVisibleCount">${statewideRows.length}</strong> verified programs serving every resident across all 100 North Carolina counties.</p>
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

  ${renderGuidesStripHtml({ includeSpecialHubs: true })}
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
    heroH1Html: `Statewide <span class="lede-accent">North Carolina</span> government &amp; emergency assistance.`,
    heroSub: "Emergency cash & hardship help, NC ePASS (SNAP, Medicaid, LIEAP, CIP), NC MedAssist free prescriptions, NCCARE360, NCWorks job training, 2-1-1 & 988 available anywhere in NC.",
    bodyHtml,
  });

  fs.writeFileSync(path.join(ROOT, "statewide.html"), html, "utf8");
}

// ---------- 5. Generate All 100 Counties A-Z Hub (/counties) ----------
{
  const canonical = `${SITE}/counties`;
  const pageTitle = `All 100 NC Counties — Free Community Help | NC Resources`;
  const pageDesc = `Browse ${totalListings.toLocaleString()} free food pantries, rent & utility aid, shelters, DSS offices, printable flyers & clinics across all 100 NC counties.`;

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

  const flyerGridHtml = allCounties.map((county) => {
    return `<a class="seo-pill-link" href="/flyer/${slugify(county)}-county-nc">${escapeHtml(county)} County <span>1-Page Flyer</span></a>`;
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
        <a class="tool-btn" href="/help/nc-dss-social-services">All 100 DSS Offices</a>
        <a class="tool-btn" href="/">Interactive search</a>
      </div>
    </div>
    <p class="seo-count-line" id="countyIndexCount" role="status" aria-live="polite" aria-atomic="true">Showing <strong id="countyVisibleCount">${allCounties.length}</strong> of <strong>${allCounties.length}</strong> North Carolina counties.</p>
  </div>

  <section class="seo-directory-block">
    <h2>All 100 North Carolina Counties (A–Z)</h2>
    <p>Every county page lists verified local food banks, rent &amp; utility assistance, shelters, DSS offices, free clinics, childcare, and a <a href="#printable-flyers"><strong>1-page printable QR flyer</strong></a> for waiting rooms and handouts.</p>
    <div class="seo-link-grid">
      ${countyGridHtml}
    </div>
    <div id="countyIndexEmpty" class="empty is-hidden">
      <p><strong>No North Carolina county matches that search.</strong></p>
      <p>Try clearing your filter above, or search by city, ZIP code, or agency name in the <a href="/">interactive NC Resources directory</a>.</p>
    </div>
  </section>

  <section class="seo-directory-block" id="printable-flyers">
    <h2>1-Page Printable County QR Flyers (All 100 Counties)</h2>
    <p>Free US Letter 1-page handouts with 24/7 hotlines, local DSS, WIC, food pantries, rent/utility aid, shelters, clinics, and a scannable QR code — open any county flyer to print:</p>
    <div class="seo-link-grid">
      ${flyerGridHtml}
    </div>
  </section>

  <section class="seo-directory-block">
    <h2>Major North Carolina Cities (${topCities.length} Cities)</h2>
    <p>Jump straight to verified local help in North Carolina's largest cities and regional hubs:</p>
    <div class="seo-link-grid">
      ${cityGridHtml}
    </div>
  </section>

  ${renderGuidesStripHtml({ includeSpecialHubs: true })}
`;

  const html = pageShell({
    pageType: "counties",
    hasCards: false,
    title: pageTitle,
    description: pageDesc,
    canonical,
    jsonLd,
    heroEyebrow: `100 / 100 North Carolina Counties · ${totalListings.toLocaleString()} Verified Listings`,
    heroH1Html: `Find free help in <span class="lede-accent">your NC county.</span>`,
    heroSub: "From the mountains to the coast, every North Carolina county has verified local food pantries, DSS offices, rent and utility aid, shelters, clinics, and a printable 1-page QR flyer.",
    bodyHtml,
  });

  fs.writeFileSync(path.join(ROOT, "counties.html"), html, "utf8");
}

// ---------- 6. Generate Spanish Landing Page (/es) ----------
{
  const canonical = `${SITE}/es`;
  const pageTitle = `Recursos Gratis en Carolina del Norte — NC Resources`;
  const pageDesc = `Directorio gratuito de ${totalListings.toLocaleString()} recursos verificados en NC: comida, renta, luz/gas, clínicas gratis, DSS, WIC, guardería y refugios.`;

  const faqsEs = [
    {
      q: "¿Dónde puedo conseguir comida gratis hoy en Carolina del Norte?",
      a: "Usa nuestro directorio en español para buscar despensas de alimentos y comedores comunitarios en tu ciudad o condado, o llama gratis al 2-1-1 las 24 horas (atención en español disponible). Muchas despensas locales no piden número de Seguro Social."
    },
    {
      q: "¿Hay programas en Carolina del Norte que no piden Seguro Social (SSN)?",
      a: "Sí. Muchas despensas de comida, clínicas comunitarias, bancos de pañales, oficinas de WIC, ropa escolar y refugios de emergencia no piden número de Seguro Social. Explora nuestra página de Ayuda Sin Seguro Social para verlos."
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

  // Link all 6 Spanish scenario cards directly to canonical Spanish /ayuda/* hubs
  const scenariosEsHtml = SCENARIOS.map((sc) => {
    const cat = CAT_BY_BUCKET[sc.bucket];
    const esMeta = cat && ES_CAT_META[cat.slug];
    const href = esMeta ? `/ayuda/${esMeta.esSlug}` : `/?lang=es&need=${encodeURIComponent(sc.bucket)}`;
    return `
    <a class="scenario-card" href="${escapeHtml(href)}"${nofollowAttr(href)} data-tone="${sc.tone}">
      <span class="scenario-icon">${ICONS[sc.icon] || ICONS.other}</span>
      <span class="scenario-copy">
        <strong>${escapeHtml(sc.titleEs)}</strong>
        <span>${escapeHtml(sc.subEs)}</span>
      </span>
      <span class="scenario-arrow">${ICONS.arrow}</span>
    </a>`;
  }).join("\n");

  const catsEsHtml = CATEGORIES.map((c) => {
    const count = (rowsByBucket.get(c.bucket) || []).length;
    const esMeta = ES_CAT_META[c.slug];
    const href = esMeta ? `/ayuda/${esMeta.esSlug}` : `/?lang=es&need=${encodeURIComponent(c.bucket)}`;
    return `<a class="cat-card" href="${escapeHtml(href)}"${nofollowAttr(href)} data-tone="${c.tone}">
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
    .map((county) => `<a class="seo-pill-link" href="/?lang=es&amp;place=county&amp;county=${encodeURIComponent(county)}" rel="nofollow">Condado de ${escapeHtml(county)} <span>${(rowsByCounty.get(county) || []).length}</span></a>`)
    .join("\n      ");

  const esSpecialHubsHtml = SPECIAL_HUBS.filter((h) => h.es)
    .map((h) => `<a class="seo-pill-link" href="/ayuda/${h.es.slug}">${escapeHtml(h.es.shortTitle)}</a>`)
    .join("\n      ");

  const esGuidesLinksHtml = ES_GUIDES
    .map((eg) => `<a class="seo-pill-link" href="/ayuda/${eg.slug}">${escapeHtml(eg.title)}</a>`)
    .join("\n      ");

  const bodyHtml = `
  <section class="home-discovery">
    <aside class="start-banner" aria-label="Asistente rápido de ayuda">
      <div class="start-banner-copy">
        <span class="start-banner-kicker">Plan Rápido en 2 Pasos</span>
        <strong>¿No sabes por dónde empezar o a qué programas calificas?</strong>
        <p>Ingresa tu código postal o condado y tu necesidad urgente para obtener un plan gratuito en español o inglés — incluye opción Sin Seguro Social.</p>
      </div>
      <a class="start-banner-cta" href="/start?lang=es" rel="nofollow">Comenzar ahora →</a>
    </aside>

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

    <section class="seo-directory-block">
      <h2>Directorios Especializados y Guías Paso a Paso en Español</h2>
      <p>Oficinas oficiales de DSS y WIC en todo NC, ayuda sin Seguro Social y guías prácticas paso a paso:</p>
      <div class="seo-link-grid">
        <a class="seo-pill-link" href="/ayuda/sin-seguro-social">Ayuda Sin Seguro Social <span>${noSsnRows.length.toLocaleString()}</span></a>
        ${esSpecialHubsHtml}
        ${esGuidesLinksHtml}
      </div>
    </section>

    <div class="statewide-spotlight">
      <div class="spotlight-top">
        <div class="spotlight-copy">
          <span class="spotlight-eyebrow">Disponible en los 100 condados de NC</span>
          <h3>Programas estatales que puedes solicitar hoy</h3>
          <p>Sin importar en qué condado vivas, estos programas estatales atienden a residentes elegibles de Carolina del Norte.</p>
        </div>
        <a class="spotlight-btn" href="/?lang=es&amp;city=Statewide" rel="nofollow">Ver todos los programas estatales →</a>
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
      <h2>Buscar ayuda por ciudad en Carolina del Norte (${topSpanishCities.length} Ciudades)</h2>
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
    hasCards: false,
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
    heroSub: `Teléfonos, direcciones y horarios reales para comida, vivienda, facturas de luz y gas, salud, DSS, WIC y apoyo familiar en los 100 condados de NC.`,
    navLinksHtml: `<a class="nav-link" href="/start?lang=es" rel="nofollow">Comenzar</a>
      <a class="nav-link" href="/ayuda/sin-seguro-social">Sin Seguro Social</a>
      <a class="nav-link" href="/?lang=es" rel="nofollow">Buscador interactivo</a>
      <a class="nav-link" href="/">English</a>`,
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
    registerUrl(canonical, "0.8", "weekly", maxVerifiedDate(rows));

    const shown = rows.slice(0, 36);
    const more = rows.length - shown.length;
    const swCatRows = (statewideByBucket.get(cat.bucket) || []).slice(0, 6);
    const noSsnLocal = rows.filter((r) => !requiresSSN(r)).length;
    const interactiveUrl = `/?city=${encodeURIComponent(city)}&need=${encodeURIComponent(cat.bucket)}`;
    const localLabel = cat.localTitle || cat.shortTitle;
    const guideObj = cat.guideSlug ? GUIDE_BY_SLUG.get(cat.guideSlug) : null;

    const pageTitle = fitLocalTitle(cat, `${city}, NC`, rows.length);
    const descLong = `Find ${rows.length} free ${localLabel.toLowerCase()} programs in ${city}, NC: verified phones, addresses, hours & ${noSsnLocal} no-SSN options. Free, no login.`;
    const pageDesc = descLong.length <= 155
      ? descLong
      : `${rows.length} verified ${cat.shortTitle.toLowerCase()} programs in ${city}, NC: phones, addresses, hours & ${noSsnLocal} no-SSN options. Free, no login.`;

    const faqs = [
      {
        q: `Where can I find ${localLabel.toLowerCase()} in ${city}, NC?`,
        a: `NC Resources lists ${rows.length} verified ${localLabel.toLowerCase()} agencies directly in ${city}, NC${parentCounty ? ` (plus additional options across ${parentCounty} County)` : ""}. Call before visiting to confirm hours and eligibility, or dial 2-1-1 for 24/7 referrals.`
      },
      {
        q: `Do ${localLabel.toLowerCase()} programs in ${city}, NC require a Social Security number?`,
        a: `${noSsnLocal} of the ${rows.length} ${localLabel.toLowerCase()} listings in ${city}, NC do not list a Social Security number requirement. Any agency that asks for an SSN is clearly marked on its card.`
      }
    ];

    const crumbs = [
      { name: "NC Resources", url: `${SITE}/` },
      ...(parentCounty ? [{ name: `${parentCounty} County`, url: `${SITE}/county/${slugify(parentCounty)}-county-nc` }] : []),
      { name: `${city}, NC`, url: `${SITE}/city/${cSlug}` },
      { name: localLabel, url: canonical },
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
        buildItemListSchema(`${localLabel} in ${city}, NC`, shown),
        faqSchema(faqs),
      ],
    };

    const siblingCatsHtml = grouped
      .filter((g) => g.cat.slug !== cat.slug)
      .map((g) => {
        const href = cityCatKeys.has(`${city}|${g.cat.slug}`)
          ? `/local/${cSlug}-${g.cat.slug}`
          : `/city/${cSlug}#${g.cat.slug}`;
        return `<a class="seo-pill-link" href="${href}">${escapeHtml(g.cat.localTitle || g.cat.shortTitle)} in ${escapeHtml(city)} <span>${g.rows.length}</span></a>`;
      })
      .join("\n      ");

    const hasCountyCat = parentCounty && countyCatKeys.has(`${parentCounty}|${cat.slug}`);
    const bodyHtml = `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span>
      ${parentCounty ? `<a href="/county/${slugify(parentCounty)}-county-nc">${escapeHtml(parentCounty)} County</a><span aria-hidden="true">/</span>` : ""}
      <a href="/city/${cSlug}">${escapeHtml(city)}, NC</a><span aria-hidden="true">/</span>
      <span>${escapeHtml(localLabel)}</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearchInput" type="search" autocomplete="off" data-place-type="city" data-place-name="${escapeHtml(city)}" data-total-count="${rows.length}" placeholder="Search ${rows.length} ${escapeHtml(localLabel.toLowerCase())} listings in ${escapeHtml(city)}…" aria-label="Filter ${escapeHtml(city)} ${escapeHtml(localLabel)} resources" />
      </div>
      <div class="seo-bar-actions">
        <button type="button" id="seoNoSsnToggle" class="seo-nossn-toggle" aria-pressed="false">No SSN required</button>
        <a class="tool-btn tool-btn-primary" href="${escapeHtml(interactiveUrl)}" rel="nofollow">Filter &amp; save in directory →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Print list</span></button>
      </div>
    </div>
    <p class="seo-count-line" role="status" aria-live="polite" aria-atomic="true">Showing <strong id="seoVisibleCount">${shown.length}</strong> of <strong>${rows.length}</strong> verified ${escapeHtml(localLabel.toLowerCase())} programs in ${escapeHtml(city)}, NC (${noSsnLocal} no-SSN)${hasCountyCat ? ` · See all <a href="/local/${slugify(parentCounty)}-county-nc-${cat.slug}">${escapeHtml(parentCounty)} County ${escapeHtml(localLabel)}</a>` : ""}.</p>
  </div>

  ${renderGuideCalloutCard(guideObj, "en")}

  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — ${escapeHtml(localLabel)} in ${escapeHtml(city)}, NC (${rows.length})</h2>
    <p>nc-resources.org/local/${pageSlug} · Please call before visiting · 24/7 referrals: 2-1-1 · Crisis: 988</p>
  </div>

  <div class="seo-listings">
    <section class="seo-cat-section">
      <div class="seo-cat-head">
        <h2>Verified ${escapeHtml(localLabel)} in ${escapeHtml(city)}, NC (${rows.length})</h2>
        <a href="/help/${cat.slug}">All NC ${escapeHtml(cat.shortTitle)} →</a>
      </div>
      <div class="results">${shown.map((r) => renderCard(r)).join("\n")}</div>
      ${more > 0 ? `<div class="load-more-wrap"><a class="load-more-btn" href="${escapeHtml(interactiveUrl)}" rel="nofollow">View all ${rows.length} ${escapeHtml(localLabel)} agencies in ${escapeHtml(city)}, NC (+${more} more) →</a></div>` : ""}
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

  ${renderFaqSection(faqs, `${localLabel} in ${city}, NC — FAQ`)}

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
      heroH1Html: `${escapeHtml(localLabel)} in <span class="lede-accent">${escapeHtml(city)}, NC.</span>`,
      heroSub: `Verified local phone numbers, addresses, hours, and eligibility for ${rows.length} ${localLabel.toLowerCase()} programs in ${city}, NC — free, private, no login.`,
      bodyHtml,
    });

    writeGenerated(path.join("local", `${pageSlug}.html`), html);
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
    registerUrl(canonical, "0.78", "weekly", maxVerifiedDate(rows));

    const shown = rows.slice(0, 36);
    const more = rows.length - shown.length;
    const swCatRows = (statewideByBucket.get(cat.bucket) || []).slice(0, 6);
    const noSsnLocal = rows.filter((r) => !requiresSSN(r)).length;
    const interactiveUrl = `/?place=county&county=${encodeURIComponent(county)}&need=${encodeURIComponent(cat.bucket)}`;
    const localLabel = cat.localTitle || cat.shortTitle;
    const guideObj = cat.guideSlug ? GUIDE_BY_SLUG.get(cat.guideSlug) : null;

    const pageTitle = fitLocalTitle(cat, `${county} County, NC`, rows.length);
    const descLong = `${rows.length} verified ${localLabel.toLowerCase()} programs in ${county} County, NC: phones, addresses, hours & ${noSsnLocal} no-SSN options. Free, no login.`;
    const pageDesc = descLong.length <= 155
      ? descLong
      : `${rows.length} verified ${cat.shortTitle.toLowerCase()} programs in ${county} County, NC: phones, hours & ${noSsnLocal} no-SSN options. Free, no login.`;

    const faqs = [
      {
        q: `How do I find ${localLabel.toLowerCase()} in ${county} County, NC?`,
        a: `We list ${rows.length} verified ${localLabel.toLowerCase()} agencies serving ${county} County, NC, plus statewide North Carolina programs. Call ahead to confirm hours or dial 2-1-1 for 24/7 referrals.`
      },
      {
        q: `Are there ${localLabel.toLowerCase()} programs in ${county} County without an SSN?`,
        a: `Yes — ${noSsnLocal} of the ${rows.length} listings in ${county} County do not list a Social Security number requirement.`
      }
    ];

    const crumbs = [
      { name: "NC Resources", url: `${SITE}/` },
      { name: "All 100 NC Counties", url: `${SITE}/counties` },
      { name: `${county} County`, url: `${SITE}/county/${cSlug}` },
      { name: localLabel, url: canonical },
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
        buildItemListSchema(`${localLabel} in ${county} County, NC`, shown),
        faqSchema(faqs),
      ],
    };

    const siblingCatsHtml = grouped
      .filter((g) => g.cat.slug !== cat.slug)
      .map((g) => {
        const href = countyCatKeys.has(`${county}|${g.cat.slug}`)
          ? `/local/${cSlug}-${g.cat.slug}`
          : `/county/${cSlug}#${g.cat.slug}`;
        return `<a class="seo-pill-link" href="${href}">${escapeHtml(g.cat.localTitle || g.cat.shortTitle)} <span>${g.rows.length}</span></a>`;
      })
      .join("\n      ");

    const bodyHtml = `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span>
      <a href="/counties">Counties</a><span aria-hidden="true">/</span>
      <a href="/county/${cSlug}">${escapeHtml(county)} County</a><span aria-hidden="true">/</span>
      <span>${escapeHtml(localLabel)}</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearchInput" type="search" autocomplete="off" data-place-type="county" data-place-name="${escapeHtml(county)}" data-total-count="${rows.length}" placeholder="Search ${rows.length} ${escapeHtml(localLabel.toLowerCase())} listings in ${escapeHtml(county)} County…" aria-label="Filter ${escapeHtml(county)} County ${escapeHtml(localLabel)} resources" />
      </div>
      <div class="seo-bar-actions">
        <button type="button" id="seoNoSsnToggle" class="seo-nossn-toggle" aria-pressed="false">No SSN required</button>
        <a class="tool-btn tool-btn-primary" href="${escapeHtml(interactiveUrl)}" rel="nofollow">Filter &amp; save in directory →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Print list</span></button>
      </div>
    </div>
    <p class="seo-count-line" role="status" aria-live="polite" aria-atomic="true">Showing <strong id="seoVisibleCount">${shown.length}</strong> of <strong>${rows.length}</strong> verified ${escapeHtml(localLabel.toLowerCase())} programs in ${escapeHtml(county)} County, NC (${noSsnLocal} no-SSN).</p>
  </div>

  ${renderGuideCalloutCard(guideObj, "en")}

  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — ${escapeHtml(localLabel)} in ${escapeHtml(county)} County, NC (${rows.length})</h2>
    <p>nc-resources.org/local/${pageSlug} · Please call before visiting · 24/7 referrals: 2-1-1 · Crisis: 988</p>
  </div>

  <div class="seo-listings">
    <section class="seo-cat-section">
      <div class="seo-cat-head">
        <h2>Verified ${escapeHtml(localLabel)} in ${escapeHtml(county)} County (${rows.length})</h2>
        <a href="/help/${cat.slug}">All NC ${escapeHtml(cat.shortTitle)} →</a>
      </div>
      <div class="results">${shown.map((r) => renderCard(r)).join("\n")}</div>
      ${more > 0 ? `<div class="load-more-wrap"><a class="load-more-btn" href="${escapeHtml(interactiveUrl)}" rel="nofollow">View all ${rows.length} ${escapeHtml(localLabel)} agencies in ${escapeHtml(county)} County (+${more} more) →</a></div>` : ""}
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

  ${renderFaqSection(faqs, `${localLabel} in ${county} County, NC — FAQ`)}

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
      heroH1Html: `${escapeHtml(localLabel)} in <span class="lede-accent">${escapeHtml(county)} County, NC.</span>`,
      heroSub: `Verified local phone numbers, addresses, and hours for ${rows.length} ${localLabel.toLowerCase()} programs in ${county} County, NC — free, private, no login.`,
      bodyHtml,
    });

    writeGenerated(path.join("local", `${pageSlug}.html`), html);
  }
}

// ---------- 6D. Generate No-SSN Hub Pages (/help/no-ssn-required & /ayuda/sin-seguro-social) ----------
{
  const featuredNoSsn = pickDiverseLocal(noSsnRows, 36);
  const noSsnLastMod = maxVerifiedDate(noSsnRows);
  const enCanonical = `${SITE}/help/no-ssn-required`;
  const esSlugNoSsn = (ES_NO_SSN_META && ES_NO_SSN_META.slug) || "sin-seguro-social";
  const esCanonical = `${SITE}/ayuda/${esSlugNoSsn}`;
  registerUrl(enCanonical, "0.9", "weekly", noSsnLastMod);
  registerUrl(esCanonical, "0.9", "weekly", noSsnLastMod);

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
  const enDesc = `Find ${noSsnRows.length.toLocaleString()} verified NC food pantries, free clinics, diaper banks, shelters, clothing closets & WIC offices with no SSN required.`;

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
        buildItemListSchema("No-SSN Community Assistance Programs in North Carolina", featuredNoSsn),
        faqSchema(enFaqs),
      ],
    },
    heroEyebrow: `North Carolina · ${noSsnRows.length.toLocaleString()} No-SSN Programs`,
    heroH1Html: `Free NC help with <span class="lede-accent">no SSN required.</span>`,
    heroSub: "Local food pantries, free and sliding-scale clinics, WIC, diaper banks, clothing closets, and emergency shelters across all 100 NC counties that do not list a Social Security number requirement.",
    navLinksHtml: `<a class="nav-link" href="/start">Start Here</a>
      <a class="nav-link" href="/guides">Guides</a>
      <a class="nav-link" href="/counties">Counties</a>
      <a class="nav-link" href="/ayuda/${esSlugNoSsn}">Español</a>
      <a class="nav-link" href="/">Search Directory</a>`,
    bodyHtml: `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span><span>No SSN Required</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearchInput" type="search" autocomplete="off" data-total-count="${noSsnRows.length}" placeholder="Filter featured no-SSN listings by city, county, ZIP, or need…" aria-label="Filter no-SSN listings" />
      </div>
      <div class="seo-bar-actions">
        <a class="tool-btn tool-btn-primary" href="/?nossn=1" rel="nofollow">Search all ${noSsnRows.length.toLocaleString()} no-SSN listings →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Print list</span></button>
      </div>
    </div>
    <p class="seo-count-line" role="status" aria-live="polite" aria-atomic="true">Showing <strong id="seoVisibleCount">${featuredNoSsn.length}</strong> featured programs out of <strong>${noSsnRows.length.toLocaleString()}</strong> verified NC listings with no SSN listed. Always call ahead to confirm ID or residency requirements.</p>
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
  writeGenerated(path.join("help", "no-ssn-required.html"), enHtml);

  const esNoSsnTitle = ES_NO_SSN_META && ES_NO_SSN_META.seoTitle
    ? interpolate(ES_NO_SSN_META.seoTitle, GLOBAL_COUNT_VARS)
    : `Ayuda Sin Seguro Social en NC (${noSsnRows.length.toLocaleString()} Programas)`;
  const esNoSsnDesc = ES_NO_SSN_META && ES_NO_SSN_META.seoDesc
    ? interpolate(ES_NO_SSN_META.seoDesc, GLOBAL_COUNT_VARS)
    : `${noSsnRows.length.toLocaleString()} programas gratis en NC sin Seguro Social: despensas de comida, WIC, clínicas comunitarias, pañales, refugios y ropa.`;
  const esNoSsnH1 = (ES_NO_SSN_META && ES_NO_SSN_META.h1) || `Ayuda gratuita en NC <span class="lede-accent">sin Seguro Social.</span>`;
  const esNoSsnIntro = (ES_NO_SSN_META && ES_NO_SSN_META.intro) || "Despensas de comida, clínicas comunitarias, WIC, bancos de pañales, ropa gratis y refugios en los 100 condados de Carolina del Norte que no piden número de Seguro Social.";
  const esNoSsnFaqs = (ES_NO_SSN_META && ES_NO_SSN_META.faqs) || [];

  const esHtml = pageShell({
    lang: "es",
    pageType: "spanish_no_ssn",
    title: esNoSsnTitle,
    description: esNoSsnDesc,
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
          name: esNoSsnTitle,
          description: esNoSsnDesc,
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
        buildItemListSchema("Programas Sin Seguro Social en Carolina del Norte", featuredNoSsn),
        ...(esNoSsnFaqs.length ? [faqSchema(esNoSsnFaqs)] : []),
      ],
    },
    heroEyebrow: `Carolina del Norte · ${noSsnRows.length.toLocaleString()} Programas Sin SSN`,
    heroH1Html: safeH1Html(esNoSsnH1),
    heroSub: esNoSsnIntro,
    navLinksHtml: `<a class="nav-link" href="/start?lang=es" rel="nofollow">Comenzar</a>
      <a class="nav-link" href="/es">Inicio Español</a>
      <a class="nav-link" href="/?lang=es" rel="nofollow">Buscador interactivo</a>
      <a class="nav-link" href="/help/no-ssn-required">English</a>`,
    bodyHtml: `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Ruta de navegación">
      <a href="/es">Español</a><span aria-hidden="true">/</span><span>Sin Seguro Social</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearchInput" type="search" autocomplete="off" data-total-count="${noSsnRows.length}" placeholder="Filtrar por ciudad, condado, código postal o tipo de ayuda…" aria-label="Filtrar programas sin Seguro Social" />
      </div>
      <div class="seo-bar-actions">
        <a class="tool-btn tool-btn-primary" href="/?lang=es&amp;nossn=1" rel="nofollow">Buscar los ${noSsnRows.length.toLocaleString()} sin SSN →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Imprimir lista</span></button>
      </div>
    </div>
    <p class="seo-count-line" role="status" aria-live="polite" aria-atomic="true">Mostrando <strong id="seoVisibleCount">${featuredNoSsn.length}</strong> programas destacados de <strong>${noSsnRows.length.toLocaleString()}</strong> recursos verificados sin requisito de SSN listado.</p>
  </div>
  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — Ayuda Sin Seguro Social en Carolina del Norte</h2>
    <p>nc-resources.org/ayuda/${esSlugNoSsn} · Referencias 24/7: 2-1-1 · Crisis: 988 (opción 2)</p>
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
    <p>Prueba el <a href="/?lang=es" rel="nofollow">buscador interactivo en español</a> o llama al <a href="tel:211"><strong>2-1-1</strong></a>.</p>
  </div>
  ${renderFaqSection(esNoSsnFaqs, "Preguntas Frecuentes — Ayuda Sin Seguro Social en NC")}
`,
  });
  writeGenerated(path.join("ayuda", `${esSlugNoSsn}.html`), esHtml);
}

// ---------- 6E. Generate 14 Spanish Category Pages (/ayuda/<esSlug>) ----------
for (const cat of CATEGORIES) {
  const esMeta = ES_CAT_META[cat.slug];
  if (!esMeta) continue;
  const allCatRows = rowsByBucket.get(cat.bucket) || [];
  const swCatRows = statewideByBucket.get(cat.bucket) || [];
  const localRows = pickDiverseLocal(allCatRows, 30);
  const featuredAll = [...swCatRows, ...localRows];

  const canonical = `${SITE}/ayuda/${esMeta.esSlug}`;
  const enCanonical = `${SITE}/help/${cat.slug}`;
  registerUrl(canonical, "0.85", "weekly", maxVerifiedDate(allCatRows));

  const pageTitle = esMeta.esSeoTitle || `${esMeta.esShort} en Carolina del Norte (${allCatRows.length.toLocaleString()} Gratis)`;
  const pageDesc = esMeta.esSeoDesc || `Encuentra ${allCatRows.length.toLocaleString()} programas gratuitos de ${esMeta.esShort.toLowerCase()} en Carolina del Norte. Teléfonos reales, direcciones y horarios — gratis, sin cuenta.`;
  const matchingEsGuide = ES_GUIDE_BY_CAT_SLUG.get(esMeta.esSlug) || ES_GUIDES.find((g) => g.bucket === cat.bucket);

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
        buildItemListSchema(`${esMeta.esShort} en Carolina del Norte`, featuredAll),
        faqSchema(esMeta.esFaqs),
      ],
    },
    heroEyebrow: `Directorio en Español · ${allCatRows.length.toLocaleString()} Programas Verificados`,
    heroH1Html: safeH1Html(esMeta.esH1),
    heroSub: esMeta.esIntro,
    navLinksHtml: `<a class="nav-link" href="/start?lang=es" rel="nofollow">Comenzar</a>
      <a class="nav-link" href="/es">Inicio Español</a>
      <a class="nav-link" href="/ayuda/sin-seguro-social">Sin Seguro Social</a>
      <a class="nav-link" href="/help/${cat.slug}">English</a>`,
    bodyHtml: `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Ruta de navegación">
      <a href="/es">Español</a><span aria-hidden="true">/</span><span>${escapeHtml(esMeta.esShort)}</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearchInput" type="search" autocomplete="off" data-total-count="${allCatRows.length}" placeholder="Filtrar por ciudad, condado, código postal o nombre…" aria-label="Filtrar programas en esta página" />
      </div>
      <div class="seo-bar-actions">
        <button type="button" id="seoNoSsnToggle" class="seo-nossn-toggle" aria-pressed="false">Sin Seguro Social</button>
        <a class="tool-btn tool-btn-primary" href="/?lang=es&amp;need=${encodeURIComponent(cat.bucket)}" rel="nofollow">Buscar los ${allCatRows.length.toLocaleString()} en el directorio →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Imprimir lista</span></button>
      </div>
    </div>
    <p class="seo-count-line" role="status" aria-live="polite" aria-atomic="true">Mostrando <strong id="seoVisibleCount">${featuredAll.length}</strong> programas destacados de <strong>${allCatRows.length.toLocaleString()}</strong> recursos verificados en Carolina del Norte.</p>
  </div>

  ${renderGuideCalloutCard(matchingEsGuide, "es")}

  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — ${escapeHtml(esMeta.esH1)}</h2>
    <p>nc-resources.org/ayuda/${esMeta.esSlug} · Llama antes de ir · Referencias 24/7: 2-1-1</p>
  </div>
  <div class="seo-listings">
    ${swCatRows.length ? `<section class="seo-cat-section">
      <div class="seo-cat-head">
        <h2>Programas Estatales en Todo NC (${swCatRows.length})</h2>
        <a href="/?lang=es&amp;city=Statewide" rel="nofollow">Ver todos los estatales →</a>
      </div>
      <div class="results">${swCatRows.map((r) => renderCard(r, "es")).join("\n")}</div>
    </section>` : ""}
    <section class="seo-cat-section">
      <div class="seo-cat-head">
        <h2>Agencias Locales Destacadas en Carolina del Norte (${localRows.length})</h2>
        <a href="/?lang=es&amp;need=${encodeURIComponent(cat.bucket)}" rel="nofollow">Explorar los ${allCatRows.length.toLocaleString()} →</a>
      </div>
      <div class="results">${localRows.map((r) => renderCard(r, "es")).join("\n")}</div>
    </section>
  </div>
  <div id="seoEmptyState" class="empty is-hidden">
    <p><strong>No hay programas destacados que coincidan con esa búsqueda.</strong></p>
    <p>Busca en <a href="/?lang=es&amp;need=${encodeURIComponent(cat.bucket)}" rel="nofollow">los ${allCatRows.length.toLocaleString()} programas</a> o llama al <a href="tel:211"><strong>2-1-1</strong></a>.</p>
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

  writeGenerated(path.join("ayuda", `${esMeta.esSlug}.html`), html);
}

// ---------- 6F. Generate Top 25 Spanish City Pages (/ciudad/<city>-nc) ----------
for (const city of topSpanishCities) {
  const slug = `${slugify(city)}-nc`;
  const canonical = `${SITE}/ciudad/${slug}`;
  const enCanonical = `${SITE}/city/${slug}`;
  const cityRows = rowsByCity.get(city) || [];
  registerUrl(canonical, "0.82", "weekly", maxVerifiedDate(cityRows));

  const grouped = groupByCategoryOrder(cityRows);
  const parentCounty = primaryCountyForCity(city);
  const foodCount = cityRows.filter((r) => r.bucket === "Food & Meals").length;
  const housingCount = cityRows.filter((r) => r.bucket === "Rent / Housing Assistance" || r.bucket === "Shelter").length;
  const healthCount = cityRows.filter((r) => r.bucket === "Healthcare / Medicaid").length;

  const esLongTitle = `Ayuda Gratis en ${city}, NC — Comida y Renta (${cityRows.length})`;
  const pageTitle = esLongTitle.length <= 60 ? esLongTitle : `Ayuda Gratis en ${city}, NC (${cityRows.length} Programas)`;
  const pageDesc = `${cityRows.length} programas gratis en ${city}, NC: ${foodCount} despensas de comida, ${housingCount} ayuda de renta y refugio y ${healthCount} clínicas médicas. Gratis, sin cuenta.`;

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
        <a href="${escapeHtml(interactive)}" rel="nofollow">Ver todos (${rows.length}) →</a>
      </div>
      <div class="results">${shown.map((r) => renderCard(r, "es")).join("\n")}</div>
      ${more > 0 ? `<div class="load-more-wrap"><a class="load-more-btn" href="${escapeHtml(interactive)}" rel="nofollow">Ver los ${rows.length} recursos de ${escapeHtml(catName)} en ${escapeHtml(city)} (+${more} más) →</a></div>` : ""}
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
        buildItemListSchema(`Programas de Ayuda en ${city}, NC`, cityRows),
        faqSchema(faqs),
      ],
    },
    heroEyebrow: `${city}, Carolina del Norte · ${cityRows.length} Recursos Verificados`,
    heroH1Html: `Ayuda gratuita en <span class="lede-accent">${escapeHtml(city)}, NC.</span>`,
    heroSub: `Teléfonos, direcciones y horarios verificados para despensas de comida (${foodCount}), renta y refugio (${housingCount}), clínicas (${healthCount}) y apoyo familiar en ${city}.`,
    navLinksHtml: `<a class="nav-link" href="/start?lang=es" rel="nofollow">Comenzar</a>
      <a class="nav-link" href="/es">Inicio Español</a>
      <a class="nav-link" href="/ayuda/sin-seguro-social">Sin Seguro Social</a>
      <a class="nav-link" href="/city/${slug}">English</a>`,
    bodyHtml: `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Ruta de navegación">
      <a href="/es">Español</a><span aria-hidden="true">/</span><span>${escapeHtml(city)}, NC</span>
    </nav>
    <div class="seo-filter-top">
      <div class="seo-search-wrap">
        ${ICONS.search}
        <input id="seoSearchInput" type="search" autocomplete="off" data-place-type="city" data-place-name="${escapeHtml(city)}" data-total-count="${cityRows.length}" placeholder="Buscar en ${cityRows.length} recursos de ${escapeHtml(city)}, NC…" aria-label="Filtrar recursos en ${escapeHtml(city)}" />
      </div>
      <div class="seo-bar-actions">
        <button type="button" id="seoNoSsnToggle" class="seo-nossn-toggle" aria-pressed="false">Sin Seguro Social</button>
        <a class="tool-btn tool-btn-primary" href="/?lang=es&amp;city=${encodeURIComponent(city)}" rel="nofollow">Buscador interactivo →</a>
        <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Imprimir lista</span></button>
      </div>
    </div>
    <p class="seo-count-line" role="status" aria-live="polite" aria-atomic="true">Mostrando <strong id="seoVisibleCount">${shownCount}</strong> programas destacados (${cityRows.length} en total en ${escapeHtml(city)}, NC).</p>
  </div>
  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — Ayuda Gratis en ${escapeHtml(city)}, NC (${cityRows.length})</h2>
    <p>nc-resources.org/ciudad/${slug} · Llama antes de ir · Referencias 24/7: 2-1-1</p>
  </div>
  <div class="seo-listings">${sectionsHtml}</div>
  <div id="seoEmptyState" class="empty is-hidden">
    <p><strong>No hay programas que coincidan con esa búsqueda en ${escapeHtml(city)}.</strong></p>
    <p>Prueba el <a href="/?lang=es&amp;city=${encodeURIComponent(city)}" rel="nofollow">directorio interactivo</a> o llama al <a href="tel:211"><strong>2-1-1</strong></a>.</p>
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

  writeGenerated(path.join("ciudad", `${slug}.html`), html);
}

// ---------- 6G. Generate NC Action Guides Hub (/guides), 10 EN Guide Pages (/guides/<slug>) & 4 ES Guide Pages (/ayuda/<slug>) ----------
{
  const hubCanonical = `${SITE}/guides`;
  registerUrl(hubCanonical, "0.9", "weekly", datasetMaxVerified);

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

  const specialHubCardsHtml = SPECIAL_HUBS.map((h) => {
    const hd = SPECIAL_HUB_DATA[h.filterKey];
    const hVars = { ...GLOBAL_COUNT_VARS, totalCount: hd.totalCount.toLocaleString(), countyCount: String(hd.countyCount) };
    return `<a class="scenario-card" href="/help/${h.slug}" data-tone="${escapeHtml(h.tone || "blue")}">
      <span class="scenario-icon">${ICONS[h.icon] || ICONS.other}</span>
      <span class="scenario-copy">
        <strong>${escapeHtml(h.shortTitle)}</strong>
        <span>${escapeHtml(interpolate(h.seoDesc, hVars))}</span>
      </span>
      <span class="scenario-arrow">${ICONS.arrow}</span>
    </a>`;
  }).join("\n      ");

  const hubTitle = "NC Help Guides & Directories — SNAP, DSS, WIC & Rent";
  const hubDesc = "10 step-by-step NC help guides (SNAP, LIEAP/CIP, eviction, furniture, NEMT rides, daycare, counseling) plus DSS, WIC, VITA & dental hubs.";

  const hubHtml = pageShell({
    pageType: "guides_hub",
    hasCards: false,
    title: hubTitle,
    description: hubDesc,
    canonical: hubCanonical,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        ...orgGraphBase(),
        {
          "@type": "CollectionPage",
          "@id": `${hubCanonical}#webpage`,
          url: hubCanonical,
          name: hubTitle,
          description: hubDesc,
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
    heroEyebrow: `Step-by-Step North Carolina Action Guides · ${NC_GUIDES.length} Guides + ${SPECIAL_HUBS.length} Specialized Hubs`,
    heroH1Html: `How to apply for <span class="lede-accent">NC emergency help.</span>`,
    heroSub: "Plain-language checklists, official portals, documents to bring, and direct local links for North Carolina's biggest assistance programs.",
    bodyHtml: `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span><span>Action Guides &amp; Directories</span>
    </nav>
    <p class="seo-count-line" role="status" aria-live="polite" aria-atomic="true">Every guide pairs official North Carolina programs with verified local agencies across all 100 counties — or try our <a href="/start"><strong>2-tap Start Here Crisis Helper →</strong></a></p>
  </div>

  <section class="home-discovery">
    <div class="scenarios-block">
      <div class="section-head">
        <span class="section-kicker">Step-by-Step Action Guides</span>
        <h2>All ${NC_GUIDES.length} North Carolina Help Guides</h2>
        <p>Checklists, phone numbers, eligibility rules, and what to bring before you call or apply.</p>
      </div>
      <div class="scenarios-grid">${guideCardsHtml}</div>
    </div>

    <div class="scenarios-block">
      <div class="section-head">
        <span class="section-kicker">Specialized NC Directories</span>
        <h2>Direct Statewide Office &amp; Clinic Finders</h2>
        <p>Dedicated directories for NC County DSS offices, WIC clinics, free IRS VITA tax sites, and low-cost dental care.</p>
      </div>
      <div class="scenarios-grid">${specialHubCardsHtml}</div>
    </div>
  </section>

  <section class="seo-directory-block">
    <h2>Guías Paso a Paso en Español &amp; Quick Hubs</h2>
    <div class="seo-link-grid">
      <a class="seo-pill-link" href="/start">Start Here Crisis Triage <span>2-Tap</span></a>
      <a class="seo-pill-link" href="/help/no-ssn-required">No-SSN Assistance in NC <span>${noSsnRows.length.toLocaleString()}</span></a>
      <a class="seo-pill-link" href="/statewide">Statewide NC Programs <span>${statewideRows.length}</span></a>
      <a class="seo-pill-link" href="/counties">All 100 NC Counties <span>100</span></a>
      <a class="seo-pill-link" href="/es">Guía en Español <span>ES</span></a>
      ${ES_GUIDES.map((eg) => `<a class="seo-pill-link" href="/ayuda/${eg.slug}">${escapeHtml(eg.title)} <span>ES</span></a>`).join("\n      ")}
    </div>
  </section>
`,
  });
  writeGenerated(path.join("guides", "index.html"), hubHtml);

  // 10 English Guides (/guides/<slug>.html)
  for (const g of NC_GUIDES) {
    const canonical = `${SITE}/guides/${g.slug}`;
    const cat = CAT_BY_BUCKET[g.bucket];
    const pairedEsGuide = ES_GUIDE_BY_EN_SLUG.get(g.slug) || (g.esSlug ? ES_GUIDES.find((e) => e.slug === g.esSlug) : null);
    const { rows: guideRows, labelType } = getGuideListings(g);
    const pubDate = g.datePublished || "2026-12-20";
    const guideLastMod = maxVerifiedDate(guideRows, generatedAt);
    registerUrl(canonical, "0.88", "weekly", guideLastMod >= pubDate ? guideLastMod : pubDate);

    const stepsHtml = g.steps
      .map((s, idx) => `<div class="guide-step"><span class="guide-step-num">${idx + 1}</span><div><h3>${escapeHtml(s.title)}</h3><p>${renderRichTextHtml(interpolate(s.body, GLOBAL_COUNT_VARS))}</p></div></div>`)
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

    const relatedSpecialHub = g.relatedHubSlug && SPECIAL_HUB_BY_SLUG.get(g.relatedHubSlug);
    const relatedCatHub = g.relatedHubSlug && !relatedSpecialHub ? CAT_BY_SLUG[g.relatedHubSlug] : null;
    const listingsHeading =
      labelType === "statewide"
        ? `Verified Statewide NC Programs (${guideRows.length})`
        : labelType === "mixed"
        ? `Verified Statewide & Featured NC Programs (${guideRows.length})`
        : `Verified NC Agencies & Programs (${guideRows.length})`;

    const guidePageTitle = g.title.length <= 45 ? `${g.title} | NC Resources` : g.title;

    const guideHtml = pageShell({
      ogType: "article",
      pageType: "guide",
      categoryAttr: g.bucket,
      title: guidePageTitle,
      description: g.description,
      canonical,
      hreflangs: pairedEsGuide
        ? [
            { lang: "en-US", href: canonical },
            { lang: "es-US", href: `${SITE}/ayuda/${pairedEsGuide.slug}` },
            { lang: "x-default", href: canonical },
          ]
        : [],
      jsonLd: {
        "@context": "https://schema.org",
        "@graph": [
          ...orgGraphBase(),
          {
            "@type": "WebPage",
            "@id": `${canonical}#webpage`,
            url: canonical,
            name: guidePageTitle,
            description: g.description,
            datePublished: pubDate,
            dateModified: generatedAt,
            inLanguage: "en-US",
            isAccessibleForFree: true,
            isPartOf: { "@id": `${SITE}/#website` },
            about: { "@id": `${SITE}/#organization` },
          },
          {
            "@type": "Article",
            "@id": `${canonical}#article`,
            headline: g.title,
            description: g.description,
            image: `${SITE}/og-image.png`,
            datePublished: pubDate,
            dateModified: generatedAt,
            inLanguage: "en-US",
            author: { "@id": `${SITE}/#organization` },
            publisher: { "@id": `${SITE}/#organization` },
            mainEntityOfPage: { "@id": `${canonical}#webpage` },
          },
          breadcrumbSchema([
            { name: "NC Resources", url: `${SITE}/` },
            { name: "Action Guides", url: hubCanonical },
            { name: g.title, url: canonical },
          ]),
          ...(guideRows.length ? [buildItemListSchema(g.title, guideRows)] : []),
          faqSchema(g.faqs),
        ],
      },
      heroEyebrow: g.eyebrow,
      heroH1Html: safeH1Html(g.h1),
      heroSub: g.intro,
      navLinksHtml: `<a class="nav-link" href="/start">Start Here</a>
      <a class="nav-link" href="/guides">All Guides</a>
      <a class="nav-link" href="/counties">Counties</a>
      ${pairedEsGuide ? `<a class="nav-link" href="/ayuda/${pairedEsGuide.slug}">Español</a>` : `<a class="nav-link" href="/es">Español</a>`}
      <a class="nav-link" href="/">Search Directory</a>`,
      bodyHtml: `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span>
      <a href="/guides">Action Guides</a><span aria-hidden="true">/</span>
      <span>${escapeHtml(g.title)}</span>
    </nav>
    <div class="seo-bar-actions">
      ${relatedSpecialHub ? `<a class="tool-btn tool-btn-primary" href="/help/${relatedSpecialHub.slug}">${escapeHtml(relatedSpecialHub.shortTitle)} →</a>` : ""}
      ${cat && (!relatedSpecialHub || cat.slug !== relatedSpecialHub.slug) ? `<a class="tool-btn${relatedSpecialHub ? "" : " tool-btn-primary"}" href="/help/${cat.slug}">Browse all NC ${escapeHtml(cat.shortTitle)} listings →</a>` : ""}
      ${relatedCatHub && (!cat || relatedCatHub.slug !== cat.slug) ? `<a class="tool-btn" href="/help/${relatedCatHub.slug}">Browse ${escapeHtml(relatedCatHub.shortTitle)} →</a>` : ""}
      <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Print guide</span></button>
    </div>
  </div>

  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — ${escapeHtml(g.title)}</h2>
    <p>nc-resources.org/guides/${g.slug} · 24/7 referrals: 2-1-1 · Crisis: 988</p>
  </div>

  <article class="guide-article">
    <div class="guide-callout"><strong>Quick Action:</strong> ${renderRichTextHtml(interpolate(g.callout, GLOBAL_COUNT_VARS))}</div>
    <h2>Step-by-Step Checklist</h2>
    <div class="guide-steps">
      ${stepsHtml}
    </div>
    ${renderQuickTableHtml(g.quickTable)}
    <h2>What to Have Ready When You Call or Apply</h2>
    <ul>
      ${bringHtml}
    </ul>
  </article>

  ${guideRows.length ? `<div class="seo-listings">
    <section class="seo-cat-section">
      <div class="seo-cat-head">
        <h2>${escapeHtml(listingsHeading)}</h2>
        <a href="${relatedSpecialHub ? `/help/${relatedSpecialHub.slug}` : (cat ? `/help/${cat.slug}` : "/statewide")}">View full directory →</a>
      </div>
      <div class="results">${guideRows.map((r) => renderCard(r)).join("\n")}</div>
    </section>
  </div>` : ""}

  ${topLocalCityLinks ? `<section class="seo-directory-block">
    <h2>Local ${escapeHtml(cat.localTitle || cat.shortTitle)} Pages by NC City</h2>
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

    writeGenerated(path.join("guides", `${g.slug}.html`), guideHtml);
  }

  // 4 Spanish Action Guides (/ayuda/<slug>.html)
  for (const eg of ES_GUIDES) {
    const canonical = `${SITE}/ayuda/${eg.slug}`;
    const enGuide = GUIDE_BY_SLUG.get(eg.enSlug);
    const enCanonical = enGuide ? `${SITE}/guides/${enGuide.slug}` : null;
    const { rows: guideRows } = getGuideListings(enGuide || eg);
    const pubDate = eg.datePublished || "2026-12-28";
    const guideLastMod = maxVerifiedDate(guideRows, generatedAt);
    registerUrl(canonical, "0.86", "weekly", guideLastMod >= pubDate ? guideLastMod : pubDate);

    const stepsHtml = eg.steps
      .map((s, idx) => `<div class="guide-step"><span class="guide-step-num">${idx + 1}</span><div><h3>${escapeHtml(s.title)}</h3><p>${renderRichTextHtml(interpolate(s.body, GLOBAL_COUNT_VARS))}</p></div></div>`)
      .join("\n        ");

    const bringHtml = eg.bringList.map((item) => `<li>${escapeHtml(item)}</li>`).join("\n        ");
    const otherEsGuidesHtml = ES_GUIDES.filter((o) => o.slug !== eg.slug)
      .map((o) => `<a class="seo-pill-link" href="/ayuda/${o.slug}">${escapeHtml(o.title)}</a>`)
      .join("\n      ");

    const esGuideTitle = eg.title.length <= 45 ? `${eg.title} | NC Resources` : eg.title;

    const esGuideHtml = pageShell({
      lang: "es",
      ogType: "article",
      pageType: "spanish_guide",
      categoryAttr: eg.bucket,
      title: esGuideTitle,
      description: eg.description,
      canonical,
      hreflangs: enCanonical
        ? [
            { lang: "en-US", href: enCanonical },
            { lang: "es-US", href: canonical },
            { lang: "x-default", href: enCanonical },
          ]
        : [],
      jsonLd: {
        "@context": "https://schema.org",
        "@graph": [
          ...orgGraphBase(),
          {
            "@type": "WebPage",
            "@id": `${canonical}#webpage`,
            url: canonical,
            name: esGuideTitle,
            description: eg.description,
            datePublished: pubDate,
            dateModified: generatedAt,
            inLanguage: "es-US",
            isAccessibleForFree: true,
            isPartOf: { "@id": `${SITE}/#website` },
            about: { "@id": `${SITE}/#organization` },
          },
          {
            "@type": "Article",
            "@id": `${canonical}#article`,
            headline: eg.title,
            description: eg.description,
            image: `${SITE}/og-image.png`,
            datePublished: pubDate,
            dateModified: generatedAt,
            inLanguage: "es-US",
            author: { "@id": `${SITE}/#organization` },
            publisher: { "@id": `${SITE}/#organization` },
            mainEntityOfPage: { "@id": `${canonical}#webpage` },
          },
          breadcrumbSchema([
            { name: "NC Resources", url: `${SITE}/` },
            { name: "Español", url: `${SITE}/es` },
            { name: eg.title, url: canonical },
          ]),
          ...(guideRows.length ? [buildItemListSchema(eg.title, guideRows)] : []),
          faqSchema(eg.faqs),
        ],
      },
      heroEyebrow: eg.eyebrow,
      heroH1Html: safeH1Html(eg.h1),
      heroSub: eg.intro,
      navLinksHtml: `<a class="nav-link" href="/start?lang=es" rel="nofollow">Comenzar</a>
      <a class="nav-link" href="/es">Inicio Español</a>
      <a class="nav-link" href="/ayuda/sin-seguro-social">Sin Seguro Social</a>
      ${enCanonical ? `<a class="nav-link" href="/guides/${enGuide.slug}">English</a>` : `<a class="nav-link" href="/guides">English</a>`}`,
      bodyHtml: `
  <div class="seo-filter-bar">
    <nav class="seo-crumbs" aria-label="Ruta de navegación">
      <a href="/es">Español</a><span aria-hidden="true">/</span>
      ${eg.esCatSlug ? `<a href="/ayuda/${eg.esCatSlug}">Directorio</a><span aria-hidden="true">/</span>` : ""}
      <span>${escapeHtml(eg.title)}</span>
    </nav>
    <div class="seo-bar-actions">
      ${eg.esCatSlug ? `<a class="tool-btn tool-btn-primary" href="/ayuda/${eg.esCatSlug}">Ver todos los programas verificados →</a>` : ""}
      <a class="tool-btn" href="/ayuda/sin-seguro-social">Sin Seguro Social</a>
      <button type="button" id="seoPrintBtn" class="tool-btn">${ICONS.print}<span>Imprimir guía</span></button>
    </div>
  </div>

  <div class="print-header" aria-hidden="true">
    <h2>NC Resources — ${escapeHtml(eg.title)}</h2>
    <p>nc-resources.org/ayuda/${eg.slug} · Referencias 24/7: 2-1-1 · Crisis: 988 (opción 2)</p>
  </div>

  <article class="guide-article">
    <div class="guide-callout"><strong>Acción Rápida:</strong> ${renderRichTextHtml(interpolate(eg.callout, GLOBAL_COUNT_VARS))}</div>
    <h2>Lista de Pasos a Seguir</h2>
    <div class="guide-steps">
      ${stepsHtml}
    </div>
    ${renderQuickTableHtml(eg.quickTable)}
    <h2>Qué Tener Listo al Llamar o Solicitar</h2>
    <ul>
      ${bringHtml}
    </ul>
  </article>

  ${guideRows.length ? `<div class="seo-listings">
    <section class="seo-cat-section">
      <div class="seo-cat-head">
        <h2>Programas Verificados en Carolina del Norte (${guideRows.length})</h2>
        <a href="${eg.esCatSlug ? `/ayuda/${eg.esCatSlug}` : "/es"}">Ver directorio completo →</a>
      </div>
      <div class="results">${guideRows.map((r) => renderCard(r, "es")).join("\n")}</div>
    </section>
  </div>` : ""}

  ${renderFaqSection(eg.faqs, "Preguntas Frecuentes")}

  <section class="seo-directory-block">
    <h2>Más Guías y Directorios en Español</h2>
    <div class="seo-link-grid">
      ${otherEsGuidesHtml}
      <a class="seo-pill-link" href="/ayuda/servicios-sociales-dss">Oficinas de DSS en NC</a>
      <a class="seo-pill-link" href="/ayuda/oficinas-wic">Oficinas de WIC en NC</a>
      <a class="seo-pill-link" href="/ayuda/sin-seguro-social">Ayuda Sin Seguro Social</a>
      <a class="seo-pill-link" href="/es">Inicio en Español</a>
    </div>
  </section>
`,
    });

    writeGenerated(path.join("ayuda", `${eg.slug}.html`), esGuideHtml);
  }
}

// ---------- 6H. Generate /start Crisis Triage & "What Do I Qualify For?" Page (start.html) ----------
{
  const canonical = `${SITE}/start`;
  const pageTitle = "Start Here: Find Free NC Help in 2 Taps | NC Resources";
  const pageDesc = "Not sure what NC help you qualify for? Enter your ZIP or county & urgent need for a free printable plan: SNAP, CIP/LIEAP, WIC, rent, shelter & clinics.";

  const startJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ...orgGraphBase(),
      {
        "@type": "WebPage",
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
      {
        "@type": "WebApplication",
        "@id": `${canonical}#app`,
        name: "NC Resources Start Here Crisis Triage Helper",
        url: canonical,
        applicationCategory: "PublicService",
        operatingSystem: "Any",
        inLanguage: "en-US",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        publisher: { "@id": `${SITE}/#organization` },
      },
      breadcrumbSchema([
        { name: "NC Resources", url: `${SITE}/` },
        { name: "Start Here", url: canonical },
      ]),
    ],
  };

  const startBodyHtml = `
  <div id="triageApp" aria-label="Personalized NC help finder">
    <div class="triage-shell">
      <div class="triage-empty">
        <p><strong>Loading your 2-tap North Carolina action plan helper…</strong></p>
        <p>Enter your NC ZIP code or county and pick what you need today — food, rent, power shutoff, shelter, medical/dental, childcare, or crisis support — with optional No-SSN, WIC, Senior 60+, and Veteran matching.</p>
      </div>
    </div>
  </div>

  <noscript>
    <div class="noscript-fallback">
      <p><strong>JavaScript is off — use our direct step-by-step NC guides and county directories below.</strong></p>
      <p>For 24/7 live referrals across all 100 NC counties dial <a href="tel:211">2-1-1</a>. For mental health crisis call or text <a href="tel:988">988</a>. For emergencies dial <a href="tel:911">911</a>.</p>
      <ul>
        <li><a href="/guides/nc-snap-food-stamps-epass">NC Food Stamps (SNAP), WIC &amp; Emergency Food Guide</a></li>
        <li><a href="/guides/nc-utility-bill-help-lieap-cip">NC Electric, Gas &amp; Water Bill Help (LIEAP &amp; CIP)</a></li>
        <li><a href="/guides/nc-eviction-and-rent-help">NC Emergency Rent Help &amp; Eviction Defense</a></li>
        <li><a href="/guides/nc-emergency-shelter-and-housing">Emergency Homeless Shelters Tonight in NC</a></li>
        <li><a href="/help/nc-dss-social-services">All 100 NC County DSS &amp; Social Services Offices</a></li>
        <li><a href="/help/no-ssn-required">No-SSN Assistance in NC</a> · <a href="/es">Directorio en Español</a></li>
      </ul>
    </div>
  </noscript>

  <section class="seo-directory-block">
    <h2>How This Free North Carolina Triage Helper Works</h2>
    <p>Choose your NC ZIP code or county and 1–3 urgent needs. We match you with official statewide benefits you may qualify for today — including <strong>7-day Expedited SNAP</strong>, <strong>CIP &amp; LIEAP utility shutoff grants</strong>, <strong>WIC</strong>, <strong>NC Medicaid</strong>, <strong>NC MedAssist free prescriptions</strong>, <strong>McKinney-Vento school support</strong>, and <strong>NC4VETS</strong> — paired with verified local agencies in your county. Everything stays private on your device and prints onto a clean handout.</p>
    <div class="seo-link-grid">
      ${SPECIAL_HUBS.map((h) => `<a class="seo-pill-link" href="/help/${h.slug}">${escapeHtml(h.shortTitle)}</a>`).join("\n      ")}
      <a class="seo-pill-link" href="/help/no-ssn-required">No-SSN Assistance <span>${noSsnRows.length.toLocaleString()}</span></a>
      <a class="seo-pill-link" href="/counties">All 100 NC Counties <span>100</span></a>
      <a class="seo-pill-link" href="/statewide">Statewide NC Programs <span>${statewideRows.length}</span></a>
      <a class="seo-pill-link" href="/es">Ayuda en Español <span>ES</span></a>
    </div>
  </section>

  ${renderGuidesStripHtml({ includeSpecialHubs: false })}
`;

  const startPreloadHref = DATA_BASE ? `${DATA_BASE}/geo-index.json` : "/data.json";
  const startHtml = pageShell({
    pageType: "triage",
    hasCards: false,
    enableI18nChrome: true,
    title: pageTitle,
    description: pageDesc,
    canonical,
    jsonLd: startJsonLd,
    extraHeadHtml: `<link rel="preload" href="${escapeHtml(startPreloadHref)}" as="fetch" type="application/json" crossorigin="anonymous" />`,
    heroEyebrow: "Free · Private · English & Español · All 100 NC Counties",
    heroH1Html: `Not sure where to start? <span class="lede-accent">Get your NC help plan in 2 taps.</span>`,
    heroSub: "Pick your NC ZIP code or county and what you need today. See which statewide programs you likely qualify for plus verified local offices you can call right now.",
    bodyHtml: startBodyHtml,
    includeSeoScript: false,
    extraScriptsHtml: `<script src="/triage.js?v=${TRIAGE_JS_VER}" defer></script>`,
  });

  fs.writeFileSync(path.join(ROOT, "start.html"), startHtml, "utf8");
}

// ---------- 6I. Generate About & 24/7 NC Hotlines Page (about.html) ----------
{
  const canonical = `${SITE}/about`;
  const pageTitle = "About & 24/7 NC Hotlines — NC Resources";
  const pageDesc = `About NC Resources: free directory of ${totalListings.toLocaleString()} verified NC programs (${noSsnRows.length.toLocaleString()} no-SSN) across all 100 counties, plus 24/7 hotlines.`;

  const aboutJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ...orgGraphBase(),
      {
        "@type": "AboutPage",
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
      breadcrumbSchema([
        { name: "NC Resources", url: `${SITE}/` },
        { name: "About & Hotlines", url: canonical },
      ]),
    ],
  };

  const aboutHtml = `<!DOCTYPE html>
<html lang="en" data-page-type="about">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#081C36" />
<meta name="color-scheme" content="light" />
<meta name="ncr-data-base" content="${escapeHtml(DATA_BASE)}" />
<meta name="description" content="${escapeHtml(pageDesc)}" />
<meta name="robots" content="index, follow" />
<meta property="og:title" content="About NC Resources — Free Community Help &amp; 24/7 NC Hotlines" />
<meta property="og:description" content="${escapeHtml(pageDesc)}" />
<meta property="og:type" content="website" />
<meta property="og:url" content="${canonical}" />
<meta property="og:site_name" content="NC Resources" />
<meta property="og:locale" content="en_US" />
<meta property="og:image" content="${SITE}/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="NC Resources — Free help across all 100 North Carolina counties" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="About NC Resources — Free Community Help &amp; 24/7 NC Hotlines" />
<meta name="twitter:description" content="${escapeHtml(pageDesc)}" />
<meta name="twitter:image" content="${SITE}/og-image.png" />
<link rel="canonical" href="${canonical}" />
<title>${escapeHtml(pageTitle)}</title>
<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.webmanifest" />
<link rel="stylesheet" href="/styles.css?v=${CSS_VER}" />
<script src="/analytics.js?v=${ANALYTICS_VER}" defer></script>
<script type="application/ld+json">
${safeJsonLd(aboutJsonLd)}
</script>
</head>
<body>

<a class="skip-link" href="#about-main">Skip to content</a>

${urgentBarHtml("en")}

<header class="hero hero-compact">
  <div class="hero-accent" aria-hidden="true"></div>
  <div class="hero-glow" aria-hidden="true"></div>
  <div class="hero-inner">
    <a href="/" class="brand" aria-label="NC Resources home">
      <span class="brand-halo">
        <img src="/favicon.svg?v=2" class="brand-logo" width="44" height="44" alt="" aria-hidden="true" />
      </span>
      <span class="brand-text">
        <strong>NC Resources</strong>
        <em>Free community help · All 100 NC counties</em>
      </span>
    </a>
    <nav class="hero-nav" aria-label="Primary">
      <a class="nav-link" href="/start">Start Here</a>
      <a class="nav-link" href="/guides">Guides</a>
      <a class="nav-link" href="/counties">All 100 Counties</a>
      <a class="nav-link" href="/statewide">Statewide NC</a>
      <a class="nav-link" href="/es">Español</a>
      <a class="nav-link" href="/">Interactive Search</a>
    </nav>
  </div>
  <div class="hero-copy">
    <div class="hero-eyebrow">Durham, NC · Public Service Directory</div>
    <h1 class="lede">About <span class="lede-accent">NC Resources</span></h1>
    <p class="lede-sub">Built for North Carolina families and the social workers helping them — fast, free, and private.</p>
  </div>
  <svg class="hero-ridge" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
    <path class="ridge-back" d="M0,76 C180,28 340,95 540,62 C760,26 940,86 1160,46 C1290,22 1380,44 1440,58 L1440,120 L0,120 Z"/>
    <path class="ridge-mid" d="M0,92 C220,52 400,104 640,74 C860,46 1060,96 1260,64 C1350,50 1410,64 1440,74 L1440,120 L0,120 Z"/>
    <path class="ridge-front" d="M0,106 C280,82 520,114 820,94 C1060,78 1260,106 1440,92 L1440,120 L0,120 Z"/>
  </svg>
</header>

<main id="about-main">
  <section class="prose">
    <h2>24/7 &amp; Statewide NC Hotlines</h2>
    <div class="hotline-grid">
      <div class="hotline-card hotline-urgent">
        <span class="hotline-label">Life-Threatening Emergency</span>
        <a class="hotline-num" href="tel:911">911</a>
        <p>Police, fire, and emergency medical response.</p>
      </div>
      <div class="hotline-card">
        <span class="hotline-label">24/7 Community Referrals</span>
        <a class="hotline-num" href="tel:211">2-1-1</a>
        <p>Free, confidential referrals for food, rent, shelter &amp; utilities across NC.</p>
      </div>
      <div class="hotline-card">
        <span class="hotline-label">Mental Health &amp; Crisis</span>
        <a class="hotline-num" href="tel:988">988</a>
        <p>Call or text 24/7. Veterans press 1 · Español press 2.</p>
      </div>
      <div class="hotline-card">
        <span class="hotline-label">Domestic Violence (24/7)</span>
        <a class="hotline-num" href="tel:+18007997233">1-800-799-7233</a>
        <p>National Domestic Violence Hotline &amp; <a href="https://nccadv.org" target="_blank" rel="noopener">NCCADV local shelters</a>.</p>
      </div>
      <div class="hotline-card">
        <span class="hotline-label">Veterans Support (NC4VETS)</span>
        <a class="hotline-num" href="tel:+18446248387">1-844-624-8387</a>
        <p>NC Dept. of Military &amp; Veterans Affairs — benefits &amp; crisis connection.</p>
      </div>
      <div class="hotline-card">
        <span class="hotline-label">NC Peer Warmline (24/7)</span>
        <a class="hotline-num" href="tel:+18557337762">1-855-733-7762</a>
        <p>Non-clinical mental health &amp; recovery peer support.</p>
      </div>
    </div>

    <h2>What this is</h2>
    <p>NC Resources is a free, mobile-first directory of <strong>${totalListings.toLocaleString()} verified community help listings</strong> — food banks, shelters, rent and utility assistance, mental health crisis support, childcare and WIC, dental and medical clinics, diaper banks, transportation, free tax prep, and more — covering <strong>all 100 North Carolina counties</strong>. It exists to help families in need (and the social workers supporting them) quickly find a real address, real hours, and a real phone number.</p>

    <p>It is built and maintained by a family in Durham whose loved one works in social services — they kept seeing referrals delayed because existing directories were stale or hard to use on a phone, so they built this. No organization, no donations requested, no ads, no login. Use what's helpful and share it freely.</p>

    <div class="prose-callout">
      <strong>Important:</strong> Information on this site was gathered from each agency's own website, official NC DHHS county directories, food-bank partner networks, and public referral directories. Agency hours, phone numbers, and funding change frequently. <strong>Please call before you go.</strong>
    </div>

    <h2 id="partners">For Social Workers, Libraries, Schools &amp; Churches</h2>
    <p>Every tool on NC Resources is free to print, post in lobbies, attach to discharge packets, or link from your community website — no permission or attribution required.</p>
    <ul>
      <li><strong>Free 1-page printable County QR Flyers</strong> — Visit <a href="/counties">All 100 NC Counties</a> and open any county's dedicated 1-page printable flyer (for example, the <a href="/flyer/wake-county-nc">Wake County 1-page QR flyer</a>) with local DSS, food, shelter, utility, and clinic numbers plus a scannable QR code for waiting rooms, food pantries, libraries, and school front desks.</li>
      <li><strong>Guided Crisis Triage Helper (<a href="/start">/start</a>)</strong> — Walk a client or family through their ZIP code, 1–3 urgent needs, and optional qualifiers (No SSN, child under 5, school-age kids, senior 60+, veteran) to generate a personalized 1-page printable action plan in English or Spanish.</li>
      <li><strong>Shareable Saved Shortlists</strong> — Bookmark agencies from any county, city, or search page, then print a clean handout or copy a formatted SMS-ready shortlist in one tap.</li>
    </ul>

    <div class="prose-callout">
      <p><strong>Link to NC Resources from your website or resource guide:</strong></p>
      <pre><code id="partnerEmbedCode">&lt;a href="https://nc-resources.org"&gt;NC Resources — Free North Carolina Community Help Directory&lt;/a&gt;</code></pre>
      <div class="seo-inline-links">
        <button type="button" class="tool-btn" data-copy-target="partnerEmbedCode">Copy HTML link snippet</button>
        <a class="tool-btn tool-btn-primary" href="/start">Open Crisis Triage Helper →</a>
        <a class="tool-btn" href="/counties">Browse all 100 County QR Flyers</a>
      </div>
    </div>

    <h2 id="suggest">Report Outdated Info or Suggest a Resource</h2>
    <p>Community hours, phone numbers, and emergency funding change fast. If you notice a disconnected phone number, changed pantry hours, a closed program, or a wrong address on any listing:</p>
    <ul>
      <li><strong>Flag it right on the agency card</strong> — Tap <strong>"Report outdated info"</strong> at the bottom of any listing card anywhere on NC Resources, then choose the specific issue (<em>Phone wrong</em>, <em>Hours changed</em>, <em>Closed / out of funds</em>, or <em>Wrong address</em>). Your report is logged anonymously so we can prioritize re-verifying that agency in our next data refresh.</li>
      <li><strong>Keep public records accurate at the source</strong> — For agencies and nonprofits, keeping your hours and eligibility up to date on your own website and with <a href="https://nc211.org/" target="_blank" rel="noopener">NC 2-1-1</a> ensures your program is accurately reflected across NC Resources and statewide referral networks.</li>
      <li><strong>Need help right now because a listing is closed or out of funds?</strong> Dial <a href="tel:211"><strong>2-1-1</strong></a> (24/7, free, English &amp; Español) for live referrals to currently open agencies in your county, or try our <a href="/start">Start Here Crisis Helper</a> to see backup programs.</li>
    </ul>

    <h2>Where the data comes from</h2>
    <ul>
      <li><strong>Each agency's own website &amp; official portals</strong> — we cross-check agency sites, official NC DHHS county Department of Social Services (DSS) and public health directories, and regional food bank hubs to confirm hours, phones, addresses, and eligibility.</li>
      <li><strong>Public referral directories and partner networks</strong> — county human-services pages, Food Bank of Central &amp; Eastern NC, MANNA FoodBank, Second Harvest Metrolina &amp; Northwest NC, Food Bank of the Albemarle, Inter-Faith Food Shuttle, Diaper Bank of NC, Smart Start, ECU/UNC dental clinics, and 2-1-1 aggregators.</li>
      <li><strong>Honest verification dates</strong> — each listing's "Last checked" date reflects when that specific entry was verified. If an agency's website is unreachable, we flag it with a caution banner rather than hiding the problem.</li>
    </ul>

    <h2>Helpful tools built in</h2>
    <ul>
      <li><strong>Start Here Crisis Triage (<a href="/start">/start</a>)</strong> — answer 3 quick steps to match statewide programs (Expedited SNAP, CIP/LIEAP, WIC, NC Medicaid, MedAssist, VITA, McKinney-Vento, NC4VETS) with verified local agencies in your county.</li>
      <li><strong>Save a custom shortlist</strong> — tap the bookmark icon on any listings to build a personal shortlist on your device, then print or copy the entire shortlist to text to a client or family member.</li>
      <li><strong>Share in 1 tap</strong> — every card has a Share button that formats the agency's name, address, phone, and hours cleanly for SMS or messaging apps.</li>
      <li><strong>Print-ready handouts</strong> — tap "Print list" from any filtered view or saved shortlist to print a clean handout with no page clutter.</li>
      <li><strong>Social Security card / SSN indicator</strong> — programs that ask for a Social Security card or number are highlighted in red with a checkmark in "Who can apply", and you can filter them in or out from the results bar or browse our <a href="/help/no-ssn-required">No-SSN Assistance hub (${noSsnRows.length.toLocaleString()} programs)</a>.</li>
      <li><strong>English &amp; Español</strong> — switch the interface between English and Spanish at any time from the top navigation bar, or visit <a href="/es">NC Resources en Español</a>.</li>
    </ul>

    <h2>What this directory is NOT</h2>
    <ul>
      <li>It is not an emergency service. <strong>For emergencies dial <a href="tel:911">911</a>.</strong></li>
      <li>It is not a 24/7 helpline. For 24/7 referrals dial <strong><a href="tel:211">2-1-1</a></strong>; for mental health crisis call or text <strong><a href="tel:988">988</a></strong>.</li>
      <li>It is not endorsed by, affiliated with, or operated by any of the agencies listed here.</li>
      <li>It is not a substitute for calling the agency to confirm availability before traveling.</li>
    </ul>

    <h2>Privacy</h2>
    <p>This site does not require an account and shows no ads. We use Google Analytics to measure anonymous, aggregate traffic so we can keep improving coverage across North Carolina. Any saved shortlist stays strictly in your own browser's local storage and never leaves your device.</p>

    <h2>Terms of use</h2>
    <p>This directory is provided <strong>as-is</strong>, with no warranty of any kind. We work to keep entries current, but agency hours, phone numbers, addresses, and funding change all the time. <strong>Always call the agency before going.</strong></p>
    <p>By using this site you agree that NC Resources, its maintainers, and contributors are not responsible for outcomes resulting from information presented here. If you spot an outdated listing, please flag it on the listing card and contact the agency directly so they can update their information at the source.</p>

    <div class="prose-back">
      <a href="/" class="cta">← Back to the directory</a>
    </div>
  </section>
</main>

<div id="toast" class="toast" role="status" aria-live="polite" aria-atomic="true"></div>

<footer class="foot">
  <div class="foot-inner">
    <div class="foot-bottom">
      <p class="credit">Built with <span aria-hidden="true">❤️</span><span class="visually-hidden"> love </span>by Diana K @ <a href="https://raleighwebsitecompany.com/" target="_blank" rel="noopener">Raleigh Website Company</a><svg class="credit-cross" viewBox="0 0 14 18" width="11" height="14" fill="currentColor" aria-hidden="true"><path d="M5.75 1h2.5v4.75H13v2.5H8.25V17h-2.5V8.25H1v-2.5h4.75V1z"/></svg></p>
      <p class="meta">Updated ${escapeHtml(formatVerifiedDate(generatedAt))} · Free public service · Call before going · <a href="/">Interactive Search</a> · <a href="/start">Start Here</a> · <a href="/guides">Guides</a> · <a href="/counties">All 100 Counties</a> · <a href="/statewide">Statewide NC</a> · <a href="/help/no-ssn-required">No-SSN Help</a> · <a href="/es">Español</a></p>
    </div>
  </div>
</footer>

<script src="/seo-page.js?v=${SEO_JS_VER}" defer></script>
</body>
</html>
`;

  fs.writeFileSync(path.join(ROOT, "about.html"), aboutHtml, "utf8");
}

// ---------- 7. Rebuild index.html with full SEO, pre-rendered grids, Start Here banner, special hubs & strict CSP GA4 ----------
{
  const canonical = `${SITE}/`;
  const pageTitle = "NC Resources — Free Food, Rent, Utility & Clinic Help in NC";
  const pageDesc = `Free directory of ${totalListings.toLocaleString()} verified NC food pantries, rent & utility help, shelters, DSS, WIC & free clinics across all 100 counties.`;

  const homeFaqs = [
    {
      q: "How do I find free food, rent, or utility help near me in North Carolina?",
      a: "Select your city or county above and choose what you need (Food & Meals, Rent / Housing, Utilities, Shelter, Healthcare, or Family Support), try our 2-tap Start Here helper, or browse your county page directly. Every listing shows verified phone numbers, addresses, hours, and eligibility."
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
      ...orgGraphBase({ includeWebSite: true }),
      {
        "@type": "CollectionPage",
        "@id": `${SITE}/#webpage`,
        url: `${SITE}/`,
        name: pageTitle,
        description: pageDesc,
        dateModified: generatedAt,
        inLanguage: "en-US",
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

  const footDirCatsHtml = [
    ...CATEGORIES.map((c) => `<li><a href="/help/${c.slug}">${escapeHtml(c.shortTitle)}</a></li>`),
    ...SPECIAL_HUBS.map((h) => `<li><a href="/help/${h.slug}">${escapeHtml(h.shortTitle)}</a></li>`),
    `<li><a href="/help/no-ssn-required">No-SSN Assistance</a></li>`,
  ].join("\n          ");

  const footDirCountiesHtml = [
    ...POPULAR_COUNTIES.slice(0, 24).map((c) => `<li><a href="/county/${slugify(c)}-county-nc">${escapeHtml(c)}</a></li>`),
    `<li class="foot-dir-more"><a href="/counties">All 100 NC Counties →</a></li>`,
  ].join("\n          ");

  const footDirCitiesHtml = [
    ...topCities.slice(0, 20).map((c) => `<li><a href="/city/${slugify(c)}-nc">${escapeHtml(c)}</a></li>`),
    `<li class="foot-dir-more"><a href="/statewide">All ${statewideRows.length} Statewide Programs →</a></li>`,
  ].join("\n          ");

  const footDirGuidesHtml = [
    `<li><a href="/start">Start Here (2-Tap Triage)</a></li>`,
    ...NC_GUIDES.map((g) => `<li><a href="/guides/${g.slug}">${escapeHtml(g.title)}</a></li>`),
    `<li><a href="/guides">All Guides &amp; Directories →</a></li>`,
    `<li><a href="/es">Guía en Español →</a></li>`,
    `<li><a href="/ayuda/sin-seguro-social">Ayuda Sin Seguro Social (ES)</a></li>`,
  ].join("\n          ");

  const homePreloadHref = DATA_BASE ? `${DATA_BASE}/boot.json` : "/data.json";

  const indexHtml = `<!DOCTYPE html>
<html lang="en" data-page-type="home">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#081C36" />
<meta name="color-scheme" content="light" />
<meta name="ncr-data-base" content="${escapeHtml(DATA_BASE)}" />
<meta name="description" content="${escapeHtml(pageDesc)}" />
<meta name="robots" content="index, follow" />
<meta name="google-site-verification" content="${GSC_VERIFY}" />
<meta property="og:title" content="${escapeHtml(pageTitle)}" />
<meta property="og:description" content="${escapeHtml(pageDesc)}" />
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
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.webmanifest" />
<link rel="stylesheet" href="/styles.css?v=${CSS_VER}" />
<link rel="preload" href="${escapeHtml(homePreloadHref)}" as="fetch" type="application/json" crossorigin="anonymous" />
<script src="/analytics.js?v=${ANALYTICS_VER}" defer></script>
<script type="application/ld+json">
${safeJsonLd(homeJsonLd)}
</script>
</head>
<body>
${HOME_SPRITE}
<a class="skip-link" href="#app" data-i18n="skipLink">Skip to search &amp; filters</a>

<div class="urgent-bar" role="region" aria-label="24/7 Urgent Help" data-i18n-aria="urgentBarAria">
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
    <a href="/" class="brand" aria-label="NC Resources home" data-i18n-aria="brandHomeAria">
      <span class="brand-halo">
        <img src="/favicon.svg?v=2" class="brand-logo" width="44" height="44" alt="" aria-hidden="true" />
      </span>
      <span class="brand-text">
        <strong>NC Resources</strong>
        <em data-i18n="brandTagline">Free community help · All 100 NC counties</em>
      </span>
    </a>
    <nav class="hero-nav" aria-label="Primary" data-i18n-aria="navPrimaryAria">
      <button type="button" class="nav-saved is-hidden" id="navSavedBtn" aria-label="View saved list" data-i18n-aria="navSavedAria">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
        <span data-i18n="navSaved">Saved</span>
        <span class="saved-badge" id="navSavedCount">0</span>
      </button>
      <div class="lang-switch" role="group" aria-label="Language" data-i18n-aria="langSwitchAria">
        <button type="button" class="lang-btn is-active" data-lang="en" aria-pressed="true">EN</button>
        <button type="button" class="lang-btn" data-lang="es" aria-pressed="false">ES</button>
      </div>
      <a class="nav-link" href="/start" data-i18n="navStart">Start Here</a>
      <a class="nav-link" href="/guides" data-i18n="navGuides">Guides</a>
      <a class="nav-link" href="/counties" data-i18n="navCounties">Counties</a>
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

    <div class="hero-metrics" aria-label="Directory coverage" data-i18n-aria="metricsAria">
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

  <section class="filters-shell" aria-label="Filter agencies" data-i18n-aria="filtersAria">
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

      <button id="clear" class="btn-clear" type="button" aria-label="Clear all filters" data-i18n="btnClear" data-i18n-aria="btnClearAria">Clear</button>
    </div>

    <div class="quick-places" id="quickPlaces" aria-label="Quick select area" data-i18n-aria="quickAreasAria">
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
      <div class="quick-toggles" role="group" aria-label="Refine results" data-i18n-aria="refineAria">
        <button type="button" class="refine-pill" id="toggleVerified" aria-pressed="false" data-i18n="refineVerified">Verified recently</button>
        <button type="button" class="refine-pill" id="togglePhone" aria-pressed="false" data-i18n="refinePhone">Has phone</button>
        <button type="button" class="refine-pill" id="toggleWebsite" aria-pressed="false" data-i18n="refineWebsite">Has website</button>
        <button type="button" class="refine-pill" id="toggleNoSsn" aria-pressed="false" data-i18n="refineNoSsn">No SSN required</button>
        <button type="button" class="refine-pill refine-pill-ssn" id="toggleOnlySsn" aria-pressed="false" data-i18n="refineOnlySsn">Requires SSN</button>
      </div>
    </div>
  </section>

  <section class="home-discovery" id="homeDiscovery" aria-label="Explore help" data-i18n-aria="homeDiscoveryAria">
    <aside class="start-banner" aria-label="2-Tap Start Here Helper" data-i18n-aria="startBannerAria">
      <div class="start-banner-copy">
        <span class="start-banner-kicker" data-i18n="startKicker">2-Tap Personalized Action Plan</span>
        <strong data-i18n="startTitle">Not sure what NC help you qualify for?</strong>
        <p data-i18n="startBody">Pick your ZIP code or county and 1–3 urgent needs for a free printable plan — Expedited SNAP, CIP/LIEAP, WIC, Medicaid, rent, shelter &amp; local offices (English &amp; Español).</p>
      </div>
      <a class="start-banner-cta" href="/start" data-i18n="startCta">Start Here →</a>
    </aside>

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
      ${renderFaqSection(homeFaqs, "Frequently Asked Questions", 'data-i18n="faqHeading"')}
    </div>
  </section>

  <h2 class="visually-hidden" data-i18n="resultsHeading">Results</h2>
  <section id="results" class="results"></section>

  <section id="statewideSection" class="statewide-results is-hidden" aria-label="Statewide programs" data-i18n-aria="statewideSectionAria">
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

<button type="button" id="floatingSaved" class="floating-saved is-hidden" aria-label="Open saved shortlist" data-i18n-aria="floatingSavedAria">
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
  <span data-i18n="floatingSavedLabel">Saved list</span>
  <span class="saved-badge" id="floatingSavedCount">0</span>
</button>

<button type="button" id="backToTop" class="back-to-top is-hidden" aria-label="Back to top" data-i18n-aria="backToTopAria">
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

    <nav class="foot-directory" aria-label="Browse NC resources directory" data-i18n-aria="footDirAria">
      <div class="foot-dir-col">
        <h3>Help Categories</h3>
        <ul class="foot-dir-list">
          ${footDirCatsHtml}
        </ul>
      </div>
      <div class="foot-dir-col">
        <h3>Top NC Counties</h3>
        <ul class="foot-dir-list foot-dir-list-2col">
          ${footDirCountiesHtml}
        </ul>
      </div>
      <div class="foot-dir-col">
        <h3>Major NC Cities</h3>
        <ul class="foot-dir-list foot-dir-list-2col">
          ${footDirCitiesHtml}
        </ul>
      </div>
      <div class="foot-dir-col">
        <h3>Action Guides &amp; Español</h3>
        <ul class="foot-dir-list">
          ${footDirGuidesHtml}
        </ul>
      </div>
    </nav>

    <div class="foot-bottom">
      <p class="credit"><span data-i18n="footBuilt">Built with</span> <span aria-hidden="true">❤️</span><span class="visually-hidden"> love </span><span data-i18n="footBy">by Diana K @</span> <a href="https://raleighwebsitecompany.com/" target="_blank" rel="noopener">Raleigh Website Company</a><svg class="credit-cross" viewBox="0 0 14 18" width="11" height="14" fill="currentColor" aria-hidden="true"><path d="M5.75 1h2.5v4.75H13v2.5H8.25V17h-2.5V8.25H1v-2.5h4.75V1z"/></svg></p>
      <p class="meta"><span data-i18n="footUpdated">Updated</span> <span id="data-date" aria-live="polite">${escapeHtml(formatVerifiedDate(generatedAt))}</span> · <a href="/start">Start Here</a> · <a href="/counties">All 100 Counties</a> · <a href="/statewide">Statewide NC</a> · <a href="/guides">Action Guides</a> · <a href="/help/nc-dss-social-services">NC DSS</a> · <a href="/help/no-ssn-required">No-SSN Help</a> · <a href="/es">Español</a> · <a href="/about" data-i18n="footAbout">About this directory &amp; hotlines</a></p>
    </div>
  </div>
</footer>

<script src="/app.js?v=${JS_VER}" defer></script>
</body>
</html>
`;

  fs.writeFileSync(path.join(ROOT, "index.html"), indexHtml, "utf8");
}

// ---------- 7B. Prune Stale Generated HTML Files ----------
let prunedCount = 0;
for (const dirName of GENERATED_DIRS) {
  const dirPath = path.join(ROOT, dirName);
  if (!fs.existsSync(dirPath)) continue;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith(".html")) {
      const full = path.normalize(path.join(dirPath, entry.name));
      if (!writtenFiles.has(full)) {
        fs.unlinkSync(full);
        prunedCount++;
      }
    }
  }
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

> Free, independent, ad-free public service directory of ${totalListings.toLocaleString()} verified community assistance entries (${noSsnRows.length.toLocaleString()} unique no-SSN programs, ${statewideRows.length} statewide NC programs) across all 100 North Carolina counties (${totalCities} cities & towns, ${totalBuckets} help categories, English & Spanish, 100 printable 1-page county QR flyers). Last updated ${generatedAt}.

## Answer-First Summary: North Carolina Public Benefits, Crisis Lines & Eligibility
- **Immediate 24/7 Emergency & Crisis Lines**: Dial **911** for life-threatening emergencies; call or text **988** for free 24/7 Mental Health & Crisis Lifeline (Veterans press 1, Español press 2); dial **2-1-1** (NC 211) for free 24/7 confidential community referrals in English & Spanish; call **1-800-799-7233** for 24/7 National Domestic Violence Hotline; call **1-855-733-7762** for 24/7 NC Peer Warmline; call **1-844-624-8387** for NC4VETS veterans support; call **1-866-219-5262** for Legal Aid of North Carolina; call **1-866-331-1348** for NC MedAssist free mail-order prescriptions.
- **SNAP (Food Stamps) & NC ePASS**: Apply online anytime at https://epass.nc.gov/ or in person at any of North Carolina's 100 County DSS offices (${SITE}/help/nc-dss-social-services). Eligible households in urgent need qualify for **7-day Expedited SNAP**. NC EBT Customer Service (24/7 balance & lost cards): **1-888-622-7328**.
- **Utility Shutoff & Heating Help (CIP & LIEAP)**: North Carolina's **Crisis Intervention Program (CIP)** is open year-round (up to $600/fiscal year) for heating or cooling disconnect notices, and **LIEAP** provides winter heating payments (Dec–Mar). Apply at https://epass.nc.gov/ or county DSS; see ${SITE}/guides/nc-utility-bill-help-lieap-cip.
- **WIC (Women, Infants & Children)**: Free healthy groceries, infant formula, and breastfeeding support for pregnant women, postpartum mothers, and children under 5 across all 100 NC counties — **no SSN required**, and NC Medicaid/SNAP/Work First households auto-qualify by income. Find your county clinic at ${SITE}/help/nc-wic-offices.
- **NC Medicaid & Free Clinics**: NC Medicaid covers eligible adults ages 19–64 up to 138% FPL, includes adult dental care, and includes free Non-Emergency Medical Transportation (**NEMT**, book 2–3 business days ahead — ${SITE}/guides/nc-medicaid-medical-transportation-nemt). NC Medicaid Contact Center: **1-888-245-0179**. Uninsured residents can also visit FQHCs, NCAFCC free clinics, and ${SPECIAL_HUB_DATA.dental.totalCount.toLocaleString()} verified free/low-cost dental clinics across ${SPECIAL_HUB_DATA.dental.countyCount} counties (${SITE}/help/free-dental-clinics).
- **Free Tax Preparation (VITA & AARP Tax-Aide)**: ${SPECIAL_HUB_DATA.vita.totalCount.toLocaleString()} verified IRS VITA and AARP Foundation Tax-Aide locations across ${SPECIAL_HUB_DATA.vita.countyCount} NC counties prepare federal & NC returns 100% free (many accept ITIN & offer Spanish support), alongside MyFreeTaxes.com and GetYourRefund.org (${SITE}/help/free-tax-prep-vita).
- **No-SSN & Immigrant-Friendly Eligibility**: ${noSsnRows.length.toLocaleString()} verified NC programs do not require a Social Security number — including most local food pantries, WIC offices, FQHCs, diaper banks, clothing closets, and emergency shelters (${SITE}/help/no-ssn-required · Español: ${SITE}/ayuda/sin-seguro-social). Non-applicant parents without an SSN may apply for SNAP, NC Medicaid, or childcare subsidies strictly for eligible U.S.-citizen children.

## URL Structure & Sitemap
- Full XML Sitemap (${sitemapUrls.length} canonical URLs): ${SITE}/sitemap.xml
- Interactive Search Directory: \`${SITE}/\`
- 2-Tap Crisis Triage Helper (EN/ES): \`${SITE}/start\`
- Spanish Directory Hub: \`${SITE}/es\`
- All 100 NC Counties Index & QR Flyers: \`${SITE}/counties\`
- County Directory Pages (100 counties): \`${SITE}/county/<county>-county-nc\`
- 1-Page Printable County QR Flyers (100 counties): \`${SITE}/flyer/<county>-county-nc\`
- City Directory Pages (${topCities.length} cities): \`${SITE}/city/<city>-nc\` (Spanish top ${topSpanishCities.length}: \`${SITE}/ciudad/<city>-nc\`)
- Local City x Category Pages (${cityCatCount} pages): \`${SITE}/local/<city>-nc-<category>\`
- Local County x Category Pages (${countyCatCount} pages): \`${SITE}/local/<county>-county-nc-<category>\`
- Category & Specialized Hubs: \`${SITE}/help/<category>\` (Spanish: \`${SITE}/ayuda/<es-category>\`)
- Step-by-Step Action Guides: \`${SITE}/guides/<slug>\` (Spanish guides: \`${SITE}/ayuda/<es-slug>\`)

## Main Directory, Triage Helper & Hub Pages
- [Interactive Directory (English)](${SITE}/): Search and filter ${totalListings.toLocaleString()} listings by city, county, category, keyword, or SSN requirement.
- [Start Here — 2-Tap Crisis Triage Helper](${SITE}/start): Enter your NC ZIP or county and urgent need for a personalized, printable action plan (English & Spanish).
- [Directorio en Español](${SITE}/es): Recursos gratuitos en los 100 condados de Carolina del Norte.
- [All 100 North Carolina Counties](${SITE}/counties): A–Z county directory with local food pantries, DSS offices, rent/utility aid, shelters, clinics, and printable 1-page QR flyers.
- [NC Government & Emergency Financial Assistance (Statewide)](${SITE}/statewide): ${statewideRows.length} statewide assistance programs including NC ePASS (SNAP, Medicaid, LIEAP, CIP), NCWorks, NCCARE360, and NC MedAssist.
- [No-SSN Assistance in North Carolina](${SITE}/help/no-ssn-required): ${noSsnRows.length.toLocaleString()} verified programs with no Social Security number requirement (also in Spanish at ${SITE}/ayuda/sin-seguro-social).
- [Step-by-Step NC Action Guides & Directories](${SITE}/guides): ${NC_GUIDES.length} plain-language checklists plus ${SPECIAL_HUBS.length} specialized directory hubs.
- [About, Partner Kit & 24/7 NC Hotlines](${SITE}/about): Data sources, verification standards, partner flyers, and emergency hotlines.

## Specialized North Carolina Directory Hubs
${SPECIAL_HUBS.map((h) => {
  const hd = SPECIAL_HUB_DATA[h.filterKey];
  const hv = { ...GLOBAL_COUNT_VARS, totalCount: hd.totalCount.toLocaleString(), countyCount: String(hd.countyCount) };
  return `- [${h.shortTitle}](${SITE}/help/${h.slug}): ${interpolate(h.seoDesc, hv)}${h.es ? ` (Español: ${SITE}/ayuda/${h.es.slug})` : ""}`;
}).join("\n")}

## Step-by-Step North Carolina Action Guides (${NC_GUIDES.length} English)
${NC_GUIDES.map((g) => `- [${g.title}](${SITE}/guides/${g.slug}): ${g.description}`).join("\n")}

## Guías Paso a Paso en Español (${ES_GUIDES.length} Spanish Guides)
${ES_GUIDES.map((g) => `- [${g.title}](${SITE}/ayuda/${g.slug}): ${g.description}`).join("\n")}

## Spanish Hubs & Top ${topSpanishCities.length} Spanish City Pages (Español)
- [Directorio Principal en Español](${SITE}/es)
- [Ayuda Sin Seguro Social en NC](${SITE}/ayuda/sin-seguro-social)
${SPECIAL_HUBS.filter((h) => h.es).map((h) => `- [${h.es.shortTitle}](${SITE}/ayuda/${h.es.slug})`).join("\n")}
${CATEGORIES.filter((c) => ES_CAT_META[c.slug]).map((c) => `- [${ES_CAT_META[c.slug].esH1}](${SITE}/ayuda/${ES_CAT_META[c.slug].esSlug})`).join("\n")}
- Top ${topSpanishCities.length} Spanish City Directories: ${topSpanishCities.map((c) => `${SITE}/ciudad/${slugify(c)}-nc`).join(", ")}

## Help Categories (${CATEGORIES.length})
${CATEGORIES.map((c) => `- [${c.seoH1 || c.title}](${SITE}/help/${c.slug}): ${(rowsByBucket.get(c.bucket) || []).length.toLocaleString()} verified programs`).join("\n")}

## 100 Printable 1-Page County Quick-Reference Flyers (With Scannable QR Code)
- Every one of North Carolina's 100 counties has a Letter-size printable 1-page handout at \`${SITE}/flyer/<county>-county-nc\` featuring 24/7 hotlines, local DSS, WIC/Health Dept, top food pantries, rent/utility aid, shelters, clinics, county transit, and a scannable QR code.
${POPULAR_COUNTIES.slice(0, 12).map((c) => `- [${c} County 1-Page Printable Flyer](${SITE}/flyer/${slugify(c)}-county-nc)`).join("\n")}

## Major County Pages (All 100 Available at ${SITE}/county/<county>-county-nc)
${POPULAR_COUNTIES.slice(0, 20).map((c) => `- [${c} County, NC](${SITE}/county/${slugify(c)}-county-nc): ${(rowsByCounty.get(c) || []).length} verified programs`).join("\n")}

## Major City Pages (${topCities.length} Cities)
${topCities.slice(0, 20).map((c) => `- [${c}, NC](${SITE}/city/${slugify(c)}-nc): ${(rowsByCity.get(c) || []).length} verified programs`).join("\n")}
`;
fs.writeFileSync(path.join(ROOT, "llms.txt"), llmsTxt, "utf8");

console.log(`Generated SEO site successfully!`);
console.log(`- Data base: ${DATA_BASE || "(fallback /data.json)"}`);
console.log(`- Categories: ${CATEGORIES.length} (+ No-SSN hub)`);
console.log(`- Specialized Hubs: ${SPECIAL_HUBS.length} EN + ${specialHubEsCount} ES`);
console.log(`- Counties: ${allCounties.length} (+ ${allCounties.length} 1-page printable QR flyers)`);
console.log(`- Top Cities: ${topCities.length}`);
console.log(`- City x Category pages: ${cityCatCount}`);
console.log(`- County x Category pages: ${countyCatCount}`);
console.log(`- Spanish Category pages: ${CATEGORIES.length} (+ Sin-SSN hub)`);
console.log(`- Spanish City pages: ${topSpanishCities.length}`);
console.log(`- Action Guides: ${NC_GUIDES.length} EN (+ hub) + ${ES_GUIDES.length} ES`);
console.log(`- Start Here Triage: /start · About: /about`);
console.log(`- Pruned stale generated HTML files: ${prunedCount}`);
console.log(`- Total Sitemap URLs: ${sitemapUrls.length}`);
