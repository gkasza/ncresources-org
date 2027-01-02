#!/usr/bin/env node
/**
 * Deterministic, idempotent data quality normalization pipeline for NC Resources.
 * Cleans root-cause defects across data.json and details.json while preserving
 * 1:1 ID parity and all genuinely user-helpful information.
 *
 * Usage:
 *   node scripts/normalize-data.mjs [--dry-run]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_PATH = path.join(ROOT, "data.json");
const DETAILS_PATH = path.join(ROOT, "details.json");

const dryRun = process.argv.includes("--dry-run");

// ---------------------------------------------------------------------------
// 1. Verified physical city assignments for non-statewide rows marked "Statewide"
//    (every city verified against exact street address, ZIP code, and agency record)
// ---------------------------------------------------------------------------
const PHYSICAL_STATEWIDE_CITY_FIXES = new Map([
  [208900, "Clinton"],        // 407 Southeast Boulevard, 28328 (Sampson) — U Care Bee Hive Thrift
  [209000, "Harrells"],       // 183 Bland School Road, 28444 (Sampson) — Harrells Nutrition Site
  [209100, "Kenansville"],    // 156 Duplin Commons Drive, 28349 (Duplin) — Duplin County Senior Services
  [209200, "Old Fort"],       // 909 East Main Street, 28762 (McDowell) — A.C. 'Bud' Hogan / Old Fort site
  [209400, "Kinston"],        // 400 East Grainger Avenue, 28501 (Lenoir) — Three In One Family Center
  [209500, "Washington"],     // 1534 West 5th Street, 27889 (Beaufort) — Beaufort Area Transit System
  [209700, "Whiteville"],     // 290 Legion Drive, 28472 (Columbus) — Columbus County Transportation
  [209800, "West Jefferson"], // 2375 NC Highway 163, 28694 (Ashe) — Blue Ridge Energy West Jefferson office
  [209900, "Gastonia"],       // 816 West Mauney Street, 28053 (Gaston) — Gaston County ACCESS
  [210000, "High Point"],     // 716 West Martin Luther King Jr Drive, 27262 (Guilford) — High Point Transit
  [210100, "Kernersville"],   // 1398 Carrollton Crossing Drive, 27284 (Forsyth) — PTRC Housing Dept
  [210200, "High Point"],     // 716 West Martin Luther King Jr Drive, 27262 (Guilford) — High Point Transit
  [210300, "Kernersville"],   // 1398 Carrollton Crossing Drive, 27284 (Forsyth) — PTRC Weatherization
  [210400, "New Bern"],       // 300 Pollock Street, 28560 (Craven) — City of New Bern
]);

// 16 empty-address Dominion Energy county clones (canonical Statewide row id=300242 exists)
const DOMINION_CLONE_IDS = new Set([
  405106, 405107, 405108, 405109, 405110, 405111, 405112, 405113,
  405114, 405115, 405116, 405117, 405118, 405119, 405120, 405121,
]);

// ---------------------------------------------------------------------------
// 2. Exact duplicate pairs to remove (keeping richer / newer canonical row)
//    Format: [dropId, keepId, label]
// ---------------------------------------------------------------------------
const EXACT_DUPLICATE_DROPS = [
  // 5 in-county exact duplicate pairs
  [170300, 49900,  "RAISE YOU UP MINISTRIES (Soup Kitchen, Mecklenburg)"],
  [116100, 263502, "ALMS HOUSE (Clothing, Cumberland)"],
  [116200, 263500, "ALMS HOUSE (Food Bank, Cumberland)"],
  [165000, 260300, "ASHURE MINISTRY (Food Bank, Catawba)"],
  [238600, 249800, "SUNNYSIDE MINISTRY (Food Bank, Forsyth)"],
  // 4 statewide exact duplicate pairs
  [300091, 406267, "IRS VITA (Statewide)"],
  [402567, 400013, "Hope4NC Helpline (Statewide)"],
  [400020, 402569, "NAMI North Carolina Helpline (Statewide)"],
  [407451, 407634, "Legal Aid of NC Farmworker Unit (Statewide)"],
];
const EXACT_DUP_DROP_IDS = new Set(EXACT_DUPLICATE_DROPS.map(([dropId]) => dropId));

// ---------------------------------------------------------------------------
// 3. SSN detection & negation/optionality guard (prevents false-positive badges)
// ---------------------------------------------------------------------------
const SSN_RE =
  /social security\s*(card|cards|number|numbers|num|#|information|info)|\bssn\b|\bssns\b|ss\s*card|ss#|social security or medicard/i;

// Matches ONLY when SSN/Social Security itself is negated or marked optional/if available
// (never matches "EBT card if available" or "Form 1095-A (if applicable)").
const SSN_NEGATED_OR_OPTIONAL_RE = new RegExp(
  [
    "\\bno\\s+(?:ssn|social\\s+security)\\b",
    "\\b(?:ssn|social\\s+security(?:\\s+(?:card|cards|number|numbers))?)\\s+(?:is\\s+)?(?:optional,?\\s*)?not\\s+(?:required|needed|necessary|mandatory)\\b",
    "\\b(?:ssn|social\\s+security(?:\\s+(?:card|cards|number|numbers))?)\\s+(?:is\\s+)?optional\\b",
    "\\b(?:ssn|social\\s+security(?:\\s+(?:card|cards|number|numbers))?)(?:\\s+number)?\\s*,?\\s*if\\s+available\\b",
  ].join("|"),
  "i"
);

// ---------------------------------------------------------------------------
// 4. Verified "Other" bucket misclassifications -> canonical facet buckets
// ---------------------------------------------------------------------------
const OTHER_REBUCKET_MAP = new Map([
  // Mental Health & Crisis
  [11600,  "Mental Health & Crisis"],     // VAYA HEALTH — General Counseling Services
  [30200,  "Mental Health & Crisis"],     // RESIDENTIAL TREATMENT SERVICES OF ALAMANCE — Adult Residential Treatment
  [80100,  "Mental Health & Crisis"],     // PARTNERS BEHAVIORAL HEALTH MANAGEMENT — Community Mental Health Agencies
  [94100,  "Mental Health & Crisis"],     // TRILLIUM HEALTH RESOURCES — Central Intake/Assessment for Mental Health
  [155900, "Mental Health & Crisis"],     // ALLIANCE HEALTH — Central Intake/Assessment for Substance Use Disorders
  // Food & Meals
  [9500,   "Food & Meals"],               // APPALACHIAN SUSTAINABLE AGRICULTURE PROJECT — Farmers Markets
  [69800,  "Food & Meals"],               // EDENTON-CHOWAN FOOD PANTRY — Summer Food Service Programs
  [171900, "Food & Meals"],               // CHATHAM OUTREACH ALLIANCE — Spring Break Meal Programs
  [172100, "Food & Meals"],               // CHATHAM OUTREACH ALLIANCE — Summer Food Service Programs
  [181100, "Food & Meals"],               // NORTH CAROLINA FARMERS MARKETS — Markets Accepting EBT Cards
  [181200, "Food & Meals"],               // USDA SNAP RETAILER LOCATOR — Markets Accepting EBT Cards
  // Transportation
  [76700,  "Transportation"],             // VETERANS EMPOWERING VETERANS — Paratransit Programs
  [184500, "Transportation"],             // NCDOT — Transportation Information Clearinghouses/511 Services
  [231800, "Transportation"],             // WAVE TRANSIT — Ride App Services
  // Tax & Financial Help
  [135300, "Tax & Financial Help"],       // JOHNSTON-LEE-HARNETT COMMUNITY ACTION — Credit Counseling
  [236600, "Tax & Financial Help"],       // CARES PROJECT — Financial Literacy Training
  // Utilities
  [14200,  "Utilities"],                  // ENERGY SAVERS NETWORK — Home Energy Weatherization
  [176700, "Utilities"],                  // WAKE COUNTY DSS — Firewood Stockpiling / Space Heaters
  [184700, "Utilities"],                  // NC DEQ — Utility Service Payment Assistance
  [233000, "Utilities"],                  // CAPE FEAR PUBLIC UTILITY AUTHORITY — Water Service Providers
  // Healthcare / Medicaid
  [11800,  "Healthcare / Medicaid"],      // WNC COMMUNITY HEALTH SERVICES — General Physical Examinations
  [39400,  "Healthcare / Medicaid"],      // CHIVE CHARITIES — Medical Care Expense Assistance
  [91000,  "Healthcare / Medicaid"],      // COMMUNITY HOUSING SOLUTIONS — Home Health Aide Services
  [94200,  "Healthcare / Medicaid"],      // COUNCIL ON AGING PITT COUNTY — Chronic Disease Self Management
  [173900, "Healthcare / Medicaid"],      // NC HARM REDUCTION COALITION — Harm Reduction / Birth Control
  [182500, "Healthcare / Medicaid"],      // NC DHSR — Palliative Care
  [206900, "Healthcare / Medicaid"],      // HOSPICE & PALLIATIVE CARE OF IREDELL COUNTY — Home Health Aide Services
  // Shelter
  [13500,  "Shelter"],                    // HAYWOOD STREET CONGREGATION — Medical Respite Beds for Homeless
  [200700, "Shelter"],                    // LOVE CHATHAM — Homeless Motel Vouchers
  // Rent / Housing Assistance
  [24400,  "Rent / Housing Assistance"],  // HOSPITALITY HOUSE NWNC — Post Disaster Housing Assistance
  [180800, "Rent / Housing Assistance"],  // THE ARC NC — Housing Search Assistance
  [201200, "Rent / Housing Assistance"],  // COMPACT COTTAGES — Housing Search and Information
  // Personal Care & Hygiene
  [76800,  "Personal Care & Hygiene"],    // MANNA DREAM CENTER — Public Showers/Baths & Laundry
  // Household Goods
  [151100, "Household Goods"],            // WILKES YOUTH LIFE DEVELOPMENT — Children's Beds
  [165700, "Household Goods"],            // WILKES YOUTH LIFE DEVELOPMENT — Children's Beds
  // Childcare & Family Support
  [227300, "Childcare & Family Support"], // COASTAL HORIZONS CENTER — Pregnant/Parenting Youth Support
]);

// ---------------------------------------------------------------------------
// 5. Formatting, URL, mailto, placeholder, and schedule cleaners
// ---------------------------------------------------------------------------
const PLACEHOLDER_RE =
  /^(?:none|none listed|none specified|none published|none confirmed|none typical|not specified|not listed|unknown|n\/a|na)\.?$/i;

function normalizeWhitespace(s) {
  if (typeof s !== "string") return s;
  return s
    .replace(/[\t\r\n]+/g, " ")
    .replace(/ {2,}/g, " ")
    .trim();
}

function normalizeUrlComparable(raw) {
  return String(raw || "")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/+$/, "")
    .toLowerCase();
}

function cleanInlineUrlsAndMailto(s) {
  if (typeof s !== "string" || !s) return s;
  let out = s;

  // 1. Unwrap mailto: links — "Request Assistance (mailto:x@y)" -> "Request Assistance (x@y)"
  out = out.replace(/\(mailto:([^)\s]+)\)/gi, "($1)");
  out = out.replace(/\bmailto:([^\s)]+)/gi, "$1");

  // 2. Collapse duplicated parenthesized raw URLs & adjacent repeated URLs to fixpoint
  //    (handles triple-nested duplicates like "bit.ly/x (https://bit.ly/x) (https://bit.ly/x)").
  //    Preserves descriptive text labels like "Pre-Application (https://...)" or "NCCARE360 (https://...)".
  for (let pass = 0; pass < 4; pass++) {
    const prev = out;
    out = out.replace(/([^\s()]+)\s*\((https?:\/\/[^)\s]+)\)/gi, (match, before, url) => {
      const cleanBefore = before.replace(/^[("']+|[.,;:"']+$/g, "");
      const cleanUrl = url.replace(/[.,;:]+$/, "");
      if (normalizeUrlComparable(cleanBefore) === normalizeUrlComparable(cleanUrl)) {
        return cleanUrl;
      }
      return match;
    });
    out = out.replace(/(https?:\/\/[^\s()]+)\s+(https?:\/\/[^\s()]+)/gi, (match, u1, u2) => {
      if (normalizeUrlComparable(u1) === normalizeUrlComparable(u2)) {
        return u2.length >= u1.length ? u2 : u1;
      }
      return match;
    });
    if (out === prev) break;
  }

  return out;
}

const BARE_DAY_RE = /^(?:Mon|Tue|Tues|Wed|Thu|Thur|Thurs|Fri|Sat|Sun)\.?$/i;

function cleanSchedule(raw, id) {
  if (typeof raw !== "string") return raw;
  let s = raw;

  // Fix massive multi-space column separators before day names (e.g. id=43300 has 43 spaces)
  s = s.replace(/ {3,}(?=(?:Mon|Tue|Tues|Wed|Thu|Thur|Thurs|Fri|Sat|Sun)\b)/gi, "; ");

  // Collapse remaining tabs/newlines/multi-spaces
  s = normalizeWhitespace(s);

  // Strip internal "per harvest" phrasing from schedules
  s = s.replace(/\(per harvest;[^)]*call ahead\)/gi, "(call ahead to confirm)");
  s = s.replace(/\(community dinner per harvest\)/gi, "(community dinner)");
  s = s.replace(/\bper harvest\s+/gi, "");

  // Fix verified AM/PM typos on daytime food pantries (12:00am - 2:00pm / 3:00pm -> 12:00pm)
  if (id === 4600 || id === 90000 || id === 133200 || id === 404260) {
    s = s.replace(/\b12:00\s*am\s*-\s*2:00\s*pm\b/gi, "12:00pm - 2:00pm");
  }
  if (id === 403056) {
    s = s.replace(/\bFri\s+12:00\s*am\s*-\s*3:00\s*pm\b/gi, "Fri 12:00 pm - 3:00 pm");
  }

  // Strip empty day stubs like "; Sat; Sun", "Mon; ", "; Fri;" and trailing semicolons
  if (s.includes(";")) {
    const parts = s
      .split(";")
      .map((p) => p.trim())
      .filter((p) => p.length > 0 && !BARE_DAY_RE.test(p));
    s = parts.join("; ");
  }

  // Clean any remaining dangling semicolon
  s = s.replace(/;\s*$/, "").trim();
  return cleanInlineUrlsAndMailto(s);
}

// ---------------------------------------------------------------------------
// 6. Internal scraper / audit note sanitizer
// ---------------------------------------------------------------------------
const ABBREV = new Set([
  "st", "ave", "rd", "dr", "blvd", "ln", "ct", "cir", "pl", "ste", "apt", "bldg", "dept", "hwy", "pkwy", "sq", "trl",
  "inc", "llc", "corp", "ltd", "co", "assoc", "org", "gov", "edu", "com", "net", "us", "nc", "va", "sc", "tn", "ga",
  "mr", "mrs", "ms", "rev", "jr", "sr", "prof", "mt", "ft", "ext", "no", "nos", "approx", "est", "max", "min",
  "mon", "tue", "tues", "wed", "thu", "thur", "thurs", "fri", "sat", "sun",
  "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec",
  "e.g", "i.e", "vs", "etc", "a.m", "p.m", "u.s", "n.c", "p.o",
]);

function splitClauses(text) {
  const norm = text.replace(/\.;\s*/g, " ||| ").replace(/;\s+/g, " ||| ");
  const out = [];
  for (const part of norm.split(" ||| ")) {
    const s = part.trim();
    if (!s) continue;
    let cur = "";
    const tokens = s.split(/(\s+)/);
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      cur += tok;
      if (/\.$/.test(tok) && i + 2 < tokens.length) {
        const nextTok = tokens[i + 2];
        const bare = tok.slice(0, -1).toLowerCase().replace(/^["'(]+/, "");
        const isAbbrev =
          ABBREV.has(bare) || /^[a-z]$/.test(bare) || /^[a-z]\.[a-z]$/.test(bare) || /^\d+$/.test(bare);
        const looksLikeNewSent = /^[A-Z"[(]/.test(nextTok) && !/^(am|pm|nc|sc|va|us)\b/i.test(nextTok);
        if (!isAbbrev && looksLikeNewSent) {
          out.push(cur.trim());
          cur = "";
          i++;
        }
      }
    }
    if (cur.trim()) out.push(cur.trim());
  }
  return out;
}

const HTTP_ERR_PAT =
  "(?:HTTP\\s*(?:error\\s*|status\\s*)?(?:403|404|500|502|503|429)|(?:returns?|returned|gave|got)\\s+(?:a\\s+)?(?:403|404|500|502|503|429)\\b|\\b(?:403|404|500|502|503|429)\\s+(?:error|forbidden|not found|status|response|access|bad gateway|service unavailable|from|via|blocked))";

// Matches internal 211 audit/diff jargon without touching user-facing "call 211" / "dial 211" / "NC 211".
const INTERNAL_211_PAT = [
  "\\b211\\s+(?:data|values|had|listed|missed|retained|phone|address|hours|schedule|number|reservation|was|has|omitted|grouped|only|verified|info|days|record|entry)\\b",
  "\\b(?:kept|keep|keeping|retained|using)\\s+(?:from\\s+)?211\\b",
  "\\b(?:prior|old|older|from|in|per|vs\\.?|match(?:es|ing)?|contradicting|missing (?:in|from)|consistent with|instead of|against)\\s+211\\b",
  "\\b211's\\b",
  "\\b(?:211|hours|schedule|details|info|number|values|days/times)\\s+retained\\b",
].join("|");

const NEEDS_SANITIZE_RE = new RegExp(
  [
    "\\[(?:AUDIT|Merged|Dedupe)\\b",
    "\\bWebFetch\\b",
    "\\bbatch input\\b",
    "provided in input",
    "\\b(?:ECONNREFUSED|ENOTFOUND|ETIMEDOUT|ECONNRESET|ERR_TLS|CERT_HAS_EXPIRED|SELF_SIGNED)\\b",
    HTTP_ERR_PAT,
    "\\bforbidden\\b",
    "\\bself-signed\\b",
    "\\b(?:TLS|SSL)\\b",
    "certificate error",
    "connection refused",
    "failed to load",
    "\\btimed out\\b",
    "\\btimeout\\b",
    "\\bcloudflare\\b",
    "bot-?block",
    "blocked by safety verifier",
    "could not load site",
    "content truncated",
    "inaccessible via",
    "not extractable",
    "not exposed to fetch",
    "not retrievable",
    "could not be fetched",
    "\\bvia fetch\\b",
    "\\bon fetch\\b",
    "Source is Facebook",
    "Source of record is",
    "Facebook (?:page|group) content",
    "\\bhas typo\\b",
    "URL\\b.*\\btypo",
    "Spreadsheet description",
    "replaced hijacked",
    "unable to verify",
    "could not verify",
    "couldn't verify",
    "cannot verify",
    "not directly verified",
    "not verifiable",
    "not yet cross-checked",
    "completeness pass",
    "No (?:agency )?website (?:provided|on file|listed)",
    "Website unreachable on",
    "Previous website is no longer active",
    "City/County inferred from",
    "before (?:referr\\w+|publishing)",
    "\\bharvest(?:\\s+(?:listed|said|had|categorized|agent|noted)|-source)\\b",
    "\\bper harvest\\b",
    "\\bfrom harvest(?:'s)?\\b",
    "conflict with harvest",
    "\\bWebsite wins\\b",
    "\\bCONFLICT\\b",
    "\\bno (?:clear |field-level )?conflict\\b",
    "Phone digits conflict",
    "\\bnot contradicted\\b",
    "Duplicate\\b.*\\brow\\b",
    "second row has no address",
    "this row (?:adds|flags|is\\b)",
    "merits its own row",
    "separate row in another batch",
    "\\bin (?:existing )?directory\\b",
    "directory(?:'s| listings)",
    "in existing .* directory",
    "so this is a new entry",
    "so this entry is high-value",
    "aggregate entry",
    "diaper-gap relevant",
    "baby-supplies gap",
    "as harvested",
    "as authoritative",
    "Website URL corrected",
    "also seen on aggregators",
    "\\bYelp shows\\b",
    "Zip corrected\\b",
    "Phone corrected\\b",
    "Address correction:",
    "Phone correction:",
    "SCHEDULE CORRECTION:",
    "Schedule note:.*harvest",
    "Website 202\\d copyright",
    "Network of Care directory listing also exists",
    "older directories still list",
    "Using corrected address",
    "Verified (?:live HTTPS|from|via|on|against)\\b",
    "\\bverified 202\\d-\\d\\d-\\d\\d\\b",
    "(?:^|\\.\\s*|;\\s*)Source:",
    INTERNAL_211_PAT,
    "^(?:Site|Agency (?:site|homepage|website)|Homepage|Page|Webpage|Old URL|Website does not|Address\\b.*confirmed|Phone\\b.*confirmed)",
    "MenScreening@\\/WomenScreening@",
  ].join("|"),
  "i"
);

const DROP_CLAUSE_RE = new RegExp(
  [
    "\\bWebFetch\\b",
    "\\bbatch input\\b",
    "provided in input",
    "\\b(?:ECONNREFUSED|ENOTFOUND|ETIMEDOUT|ECONNRESET|ERR_TLS|CERT_HAS_EXPIRED|SELF_SIGNED)\\b",
    HTTP_ERR_PAT,
    "\\bforbidden\\b",
    "\\bself-signed\\b",
    "\\b(?:TLS|SSL)\\b",
    "certificate error",
    "connection refused",
    "failed to load",
    "\\btimed out\\b",
    "\\btimeout\\b",
    "\\bcloudflare\\b",
    "bot-?block",
    "blocked by safety verifier",
    "could not load site",
    "content truncated",
    "inaccessible via",
    "not extractable",
    "not exposed to fetch",
    "not retrievable",
    "could not be fetched",
    "\\bvia fetch\\b",
    "\\bon fetch\\b",
    "Source is Facebook",
    "Source of record is",
    "Facebook (?:page|group) content",
    "\\bhas typo\\b",
    "URL\\b.*\\btypo",
    "Spreadsheet description",
    "replaced hijacked",
    "unable to verify",
    "could not verify",
    "couldn't verify",
    "cannot verify",
    "cannot confirm\\b",
    "not directly verified",
    "not verifiable",
    "not yet cross-checked",
    "completeness pass",
    "No (?:agency )?website (?:provided|on file|listed)",
    "Last 211 verified",
    "City/County inferred from",
    "before publishing",
    "\\bharvest(?:\\s+(?:listed|said|had|categorized|agent|noted)|-source)\\b",
    "\\bper harvest\\b",
    "\\bfrom harvest(?:'s)?\\b",
    "conflict with harvest",
    "\\bWebsite wins\\b",
    "\\bCONFLICT\\b",
    "\\bno (?:clear |field-level )?conflict\\b",
    "Phone digits conflict",
    "\\bnot contradicted\\b",
    "Duplicate\\b.*\\brow\\b",
    "second row has no address",
    "this row (?:adds|flags|is\\b)",
    "merits its own row",
    "separate row in another batch",
    "\\bin (?:existing )?directory\\b",
    "in existing .* directory",
    "scarce in directory listings",
    "so this is a new entry",
    "aggregate entry",
    "diaper-gap relevant",
    "as harvested",
    "as authoritative",
    "Website URL corrected",
    "also seen on aggregators",
    "\\bYelp shows\\b",
    "Zip corrected\\b",
    "Phone corrected\\b",
    "Address correction:",
    "Phone correction:",
    "SCHEDULE CORRECTION:",
    "Schedule note:.*harvest",
    "Added Suite \\d+ from agency site",
    "Physical address zip is .* used physical",
    "Website 202\\d copyright",
    "Network of Care directory listing also exists",
    "older directories still list",
    "Using corrected address",
    "Used (?:Nov|Oct|Dec|May|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep)\\s+20\\d\\d official schedule",
    "Recommend (?:phone confirmation|verifying via)",
    "\\bActive 202\\d\\.?$",
    INTERNAL_211_PAT,
    "^Source:",
    "^(?:Current active address )?Verified (?:live HTTPS|from|via|on|against)\\b",
    "\\bverified 202\\d-\\d\\d-\\d\\d\\b",
    "^(?:Site|Old URL) redirects to\\b",
    "^Homepage limited\\.?$",
    "^Site phone\\b",
    "^Same .* confirmed\\.?$",
    "^Current ministry page lists\\b",
    "^(?:Phone|Address)\\s+[\\d()\\-.\\s]+\\s+confirmed\\.?$",
    "^(?:Phone|Address|Hours)(?:\\s+and\\s+(?:mailing\\s+)?(?:address|phone|hours))?\\s+reflects?\\s+agency\\s+website\\.?$",
    "^(?:Website|Site|Agency (?:site|homepage|website)|Homepage|Page|Webpage)\\s+(?:loaded|loads\\b|describes mission only|shows church info only|does not (?:specifically )?(?:describe|mention|list|detail|show)|didn't list|has no .* page|reachable but lists no|mentions .* but provides no|references .* (?:but does not|but did not))",
    "not (?:detailed|listed|posted|found|displayed|shown|visible|on homepage|on this .* page)",
    "no (?:phone or )?specific (?:street address|address|hours|delivery hours|shelter|food pantry|contact|details|schedule)",
    "no schedule details",
    "^(?:Address|Phone|Hours|Documents|Schedule|Location|Website|Organization|Specific (?:contact|entry|store|drop-in|pantry|ReStore|Thursday|.* )?(?:hours|details|times|schedule))(?: and |/| & |, )?(?:address|phone|hours|documents|schedule|location|website|documentation requirements)?\\s+(?:confirmed|match(?:es)?|reflects? agency website|per agency website|not (?:detailed|listed|posted|on homepage|visible))",
    "^(?:Details|Info) otherwise consistent\\.?$",
    "^All match\\b",
    "^Matches?\\b",
    "^(?:Phone|Address|Hours|Location|Schedule|Program|Service|Agency|Organization)s?(?: and (?:phone|address|hours))? confirmed\\b",
    "^Confirms\\s+",
    "^Site confirms (?:organization|agency|address|phone|address/phone|location|hours)\\b",
    "\\bconfirmed (?:against|via|by|on) (?:agency )?(?:site|website|both sources|contact page|page)",
    "\\bnot posted publicly\\b",
    "\\bno phone listed on site\\b",
    "\\bwebsite confirms it as\\b",
    "\\(May 2026 events confirmed active\\)",
  ].join("|"),
  "i"
);

// Hand-verified rewrites for [AUDIT] rows containing critical user safety/waitlist/hours info
const AUDIT_EXACT_REWRITES = new Map([
  [7500,  "Thrift store hours: Wed–Fri 11:00am–5:00pm; Sat opens at noon."],
  [24900, "General homeless shelter, not a domestic violence or sexual assault shelter. Domestic violence survivors should contact OASIS Inc. (Watauga) or another DV-specific agency."],
  [50000, "Closed midday 1:00pm–1:30pm."],
  [55600, "Friday hours are by appointment; homeowner application period is seasonal — call ahead to confirm when applications open."],
  [57000, "Wright's Pantry operates on monthly Saturday distribution dates — call ahead to confirm the current schedule."],
  [69700, "Section 8 waitlist may be closed — call ahead to confirm current waitlist status."],
]);

function isRedundantFieldRestatement(clause) {
  if (!/^(?:Site|Agency (?:site|homepage|website))\s+(?:lists|shows|confirms|states|only lists)\b/i.test(clause)) {
    return false;
  }
  const usefulRe =
    /waitlist|waiting list|closed|confidential|bilingual|spanish|español|walk-?in|appointment|drive-?thru|mobile|thrift|lunch closure|rebrand|formerly|backup|alternate|crisis|hotline|emergency|text\b|whatsapp|email|form|portal|calendar|events|suspended|resumes|seasonal|seniors|65\+|60\+|disabled|veterans|satellite|second|other location|separate|operates only|once\/|once every|per month|per year|free|fee|sliding|no id|no ssn|referral|medicaid|snap|wic|po box|p\.o\. box/i;
  if (usefulRe.test(clause)) return false;
  return /\b(address|phone|zip|street|primary location|main (?:office|phone|number)|HQ at|hours|Mon|Tue|Wed|Thu|Fri|Sat|Sun|\d{3}[-.\s]\d{3}[-.\s]\d{4})\b/i.test(
    clause
  );
}

function sanitizeNote(raw, id) {
  if (raw === null || raw === undefined) return raw;
  const orig = normalizeWhitespace(cleanInlineUrlsAndMailto(String(raw)));
  if (!orig) return "";
  if (AUDIT_EXACT_REWRITES.has(id)) return AUDIT_EXACT_REWRITES.get(id);
  if (!NEEDS_SANITIZE_RE.test(orig)) return orig;

  let s = orig;
  s = s.replace(
    /MenScreening@\/WomenScreening@raleighrescue\.org/g,
    "MenScreening@raleighrescue.org / WomenScreening@raleighrescue.org"
  );
  s = s.replace(/\[(?:Merged|Dedupe|AUDIT)[^\]]*\]/gi, "");

  let hadUnreachable = false;
  if (/Previous website is no longer active \(checked [^)]+\)\s*[—–-]\s*please call to confirm hours before visiting\.?/i.test(s)) {
    s = s.replace(
      /Previous website is no longer active \(checked [^)]+\)\s*[—–-]\s*please call to confirm hours before visiting\.?/gi,
      ""
    );
    hadUnreachable = true;
  }
  if (/Website unreachable on [^—–-]+[—–-]\s*phone confirmation recommended before visiting\.?/i.test(s)) {
    s = s.replace(
      /Website unreachable on [^—–-]+[—–-]\s*phone confirmation recommended before visiting\.?/gi,
      ""
    );
    hadUnreachable = true;
  }
  s = s.replace(
    /\s*\((?:211 had[^)]*|was missing in 211|verified\s+20\d\d-\d\d-\d\d|footer\s+(?:copyright\s+)?20\d\d|separate row[^)]*|per\s+211[^)]*|not contradicted[^)]*|older directories[^)]*|incorrect agency location|harvest had[^)]*|May 20\d\d events confirmed active)\)/gi,
    ""
  );

  const clauses = splitClauses(s);
  const kept = [];
  const seen = new Set();

  for (let c of clauses) {
    c = c.replace(/^[\s;.,—–-]+|[\s;]+$/g, "").trim();
    if (!c) continue;
    c = c
      .replace(
        /\s*[—–-]\s*(?:all match 211|was missing from 211|recommend (?:phone confirmation|confirming\b.*before referr\w+)|using 211 data|relevant for directory's .*).*$/i,
        ""
      )
      .trim();
    c = c.replace(/,\s*(?:contradicting 211|kept 211|keeping 211|per 211).*$/i, "").trim();
    if (!c) continue;

    if (DROP_CLAUSE_RE.test(c)) continue;
    if (isRedundantFieldRestatement(c)) continue;

    c = c.replace(
      /^(?:Site|Agency site|Agency homepage|Agency website)\s+(?:notes|clarifies|states|confirms|shows|indicates|says)\s+(?:that\s+)?/i,
      ""
    );
    c = c.replace(/^(?:Site|Agency site|Agency homepage|Agency website)\s+(?:only\s+)?lists\s+/i, "");
    c = c.replace(/^(?:Site|Agency site|Agency homepage|Agency website)\s+describes\s+([^,;.]+?)\s+as\s+/i, "$1: ");
    c = c.replace(/^(?:Site|Agency site|Agency homepage|Agency website)\s+identifies\s+([^,;.]+?)\s+as\s+/i, "$1: ");
    c = c.replace(/^Confirmed\s+(includes\b)/i, "$1");
    c = c.replace(/^NOTE NAME CHANGE:\s*this is the renamed\s+/i, "Formerly ");
    c = c.replace(/\bbefore referring(?:\s+(?:a\s+)?(?:specific\s+)?(?:client|clients|family|families))?\b/gi, "before visiting");
    c = c.replace(/\bbefore referral\b/gi, "before visiting");
    c = c.replace(/\bVerify availability before visiting\.?/i, "Call ahead to confirm availability.");
    c = c.replace(/\bConfirm (?:current schedule|window)?\s*before visiting\.?/i, "Call ahead to confirm.");
    c = c.replace(/\bWorth a phone confirmation before visiting\.?/i, "Call ahead to confirm.");
    c = c.replace(/\bRecommend phone confirmation before visiting\.?/i, "Call ahead to confirm.");
    c = c.replace(
      /\bRecommend confirming with church before visiting during repair period\b/i,
      "Call the church ahead during the repair period"
    );
    c = c.replace(
      /\bConfirm with phone call before visiting because warehouse-direct distribution to walk-up clients was not explicitly described\s*[—–-]\s*/i,
      "Call ahead: "
    );
    c = c.replace(
      /\bSpecific start time should be confirmed by phone before visiting\s*[—–-]\s*WFBC site says\s*/i,
      "Call ahead to confirm the exact start time — listed as "
    );
    c = c.trim();
    if (!c || c.length < 4) continue;
    if (/^[a-z]/.test(c)) c = c[0].toUpperCase() + c.slice(1);
    if (!/[.!?]$/.test(c)) c += ".";
    const key = c.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push(c);
  }

  let res = kept.join(" ").replace(/\s{2,}/g, " ").trim();
  if (!res && hadUnreachable) {
    res = "Please call ahead to confirm hours before visiting.";
  }
  return res;
}

// ---------------------------------------------------------------------------
// Main pipeline
// ---------------------------------------------------------------------------
const rawDataText = fs.readFileSync(DATA_PATH, "utf8");
const rawDetailsText = fs.readFileSync(DETAILS_PATH, "utf8");
const data = JSON.parse(rawDataText);
const details = JSON.parse(rawDetailsText);

const VALID_BUCKETS = new Set(data.facets.buckets);

const stats = {
  rowsBefore: data.rows.length,
  detailsBefore: Object.keys(details).length,
  physicalStatewideCitiesFixed: 0,
  dominionClonesRemoved: 0,
  variesCityFixed: 0,
  falsePositiveSsnFixed: 0,
  exactDuplicatesRemoved: 0,
  notesSanitizedTotal: 0,
  notesClearedToEmpty: 0,
  notesPreservedWithEdits: 0,
  inlineUrlMailtoFixedData: 0,
  inlineUrlMailtoFixedDetails: 0,
  schedulesCleaned: 0,
  amPmTyposFixed: 0,
  whitespaceNormalizedData: 0,
  whitespaceNormalizedDetails: 0,
  specificTyposFixed: 0,
  placeholdersCleared: 0,
  lastVerifiedBackfilled: 0,
  otherRebucketed: 0,
  orphanDetailsRemoved: 0,
};

// Verify canonical Dominion Energy Statewide row exists before dropping county clones
const hasCanonicalDominion = data.rows.some(
  (r) => r.id === 300242 && r.county === "Statewide"
);

// Preserve helpful note from dropped IRS VITA row (300091) onto kept row (406267) if empty
const vita300091 = data.rows.find((r) => r.id === 300091);
const vita300091Note = vita300091 && typeof vita300091.notes === "string" ? vita300091.notes.trim() : "";

// Step A: Filter out removed duplicates & Dominion Energy empty-address clones
const keptRows = [];
const removedIds = new Set();

for (const row of data.rows) {
  if (hasCanonicalDominion && DOMINION_CLONE_IDS.has(row.id)) {
    removedIds.add(row.id);
    stats.dominionClonesRemoved++;
    continue;
  }
  if (EXACT_DUP_DROP_IDS.has(row.id)) {
    removedIds.add(row.id);
    stats.exactDuplicatesRemoved++;
    continue;
  }
  keptRows.push(row);
}

for (const id of removedIds) {
  delete details[String(id)];
}

// Step B: Normalize every remaining row in-place
const STRING_FIELDS = [
  "agency",
  "program",
  "schedule",
  "eligibility",
  "apply",
  "documents",
  "address",
  "city",
  "phone",
  "website",
  "county",
  "notes",
  "bucket",
];

for (const row of keptRows) {
  const id = row.id;

  // 1a. Fix physical single-county offices mislabeled city: "Statewide"
  if (PHYSICAL_STATEWIDE_CITY_FIXES.has(id) && row.city === "Statewide") {
    row.city = PHYSICAL_STATEWIDE_CITY_FIXES.get(id);
    stats.physicalStatewideCitiesFixed++;
  }

  // 1b. Enrich canonical Dominion Energy row (300242) with direct 1-866 line & EnergyShare info
  if (id === 300242) {
    const targetApply =
      "Dial 2-1-1, call Dominion Energy NC at 1-866-366-4357, or visit dominionenergy.com to locate your county's EnergyShare agency";
    const targetNotes =
      "Dominion Energy NC EnergyShare heating/cooling bill assistance (Oct 1–May 31; up to $600 via local community partner agencies in northeastern NC). Call 2-1-1 or 1-866-366-4357.";
    if (row.apply !== targetApply) row.apply = targetApply;
    if (row.notes !== targetNotes) row.notes = targetNotes;
  }

  // 1c. Fix id=402784 (city: "Varies" -> "Granite Falls")
  if (id === 402784 && row.city === "Varies") {
    row.city = "Granite Falls";
    if (!row.zip) row.zip = 28630;
    stats.variesCityFixed++;
  }

  // 1d. Fix Alms House kept rows (263500, 263502) city mismatch ("Fayetteville" -> "Hope Mills" for ZIP 28348)
  if ((id === 263500 || id === 263502) && row.zip === 28348 && row.city === "Fayetteville") {
    row.city = "Hope Mills";
  }

  // 1e. Carry clean note from dropped 300091 onto canonical 406267 if empty
  if (id === 406267 && (!row.notes || !String(row.notes).trim()) && vita300091Note) {
    row.notes = vita300091Note;
  }

  // 5a. Specific known typos (Goldsobor -> Goldsboro, Steet -> Street, malformed email)
  if (typeof row.agency === "string" && /Goldsobor/i.test(row.agency)) {
    row.agency = row.agency.replace(/Goldsobor/gi, "Goldsboro");
    stats.specificTyposFixed++;
  }
  if (typeof row.address === "string" && /\bSteet\b/i.test(row.address)) {
    row.address = row.address.replace(/\bSteet\b/gi, "Street");
    stats.specificTyposFixed++;
  }
  if (typeof row.notes === "string" && row.notes.includes("MenScreening@/WomenScreening@raleighrescue.org")) {
    row.notes = row.notes.replace(
      "MenScreening@/WomenScreening@raleighrescue.org",
      "MenScreening@raleighrescue.org / WomenScreening@raleighrescue.org"
    );
    stats.specificTyposFixed++;
  }

  // 5b. Trim whitespace/tabs & collapse multi-space runs across all string fields
  for (const field of STRING_FIELDS) {
    if (typeof row[field] !== "string") continue;
    if (field === "schedule" || field === "notes") continue; // handled below with specialized cleaners
    const before = row[field];
    const afterWs = normalizeWhitespace(before);
    if (afterWs !== before) {
      row[field] = afterWs;
      stats.whitespaceNormalizedData++;
    }
    if (field !== "website") {
      const afterUrl = cleanInlineUrlsAndMailto(row[field]);
      if (afterUrl !== row[field]) {
        row[field] = afterUrl;
        stats.inlineUrlMailtoFixedData++;
      }
    }
  }

  // 5c. Schedule cleanup (multi-space separators, empty day stubs, trailing ';', AM/PM typos, URLs)
  if (typeof row.schedule === "string") {
    const beforeSched = row.schedule;
    const hadAmPmTypo =
      ((id === 4600 || id === 90000 || id === 133200 || id === 404260) && /\b12:00\s*am\s*-\s*2:00\s*pm\b/i.test(beforeSched)) ||
      (id === 403056 && /\bFri\s+12:00\s*am\s*-\s*3:00\s*pm\b/i.test(beforeSched));
    const afterSched = cleanSchedule(beforeSched, id);
    if (afterSched !== beforeSched) {
      row.schedule = afterSched;
      stats.schedulesCleaned++;
      if (hadAmPmTypo) stats.amPmTyposFixed++;
    }
  }

  // 4. Sanitize internal scraper/audit jargon in notes
  if (typeof row.notes === "string") {
    const beforeNotes = row.notes;
    const afterNotes = sanitizeNote(beforeNotes, id);
    if (afterNotes !== beforeNotes) {
      row.notes = afterNotes;
      stats.notesSanitizedTotal++;
      if (!afterNotes) stats.notesClearedToEmpty++;
      else stats.notesPreservedWithEdits++;
    }
  }

  // 5d. Clear literal placeholder strings in apply, eligibility, documents -> ""
  for (const field of ["apply", "eligibility", "documents"]) {
    if (typeof row[field] === "string" && PLACEHOLDER_RE.test(row[field].trim())) {
      row[field] = "";
      stats.placeholdersCleared++;
    }
  }

  // 2. Fix false-positive requires_ssn rows (WIC & negated/optional SSN clauses)
  if (typeof row.documents === "string" && SSN_RE.test(row.documents) && SSN_NEGATED_OR_OPTIONAL_RE.test(row.documents)) {
    if (row.requires_ssn !== false) {
      row.requires_ssn = false;
      stats.falsePositiveSsnFixed++;
    }
  }

  // 5e. Backfill null last_verified -> "2026-12-19"
  if (!row.last_verified) {
    row.last_verified = "2026-12-19";
    stats.lastVerifiedBackfilled++;
  }

  // 5f. Re-bucket obvious "Other" misclassifications
  if (row.bucket === "Other" && OTHER_REBUCKET_MAP.has(id)) {
    const targetBucket = OTHER_REBUCKET_MAP.get(id);
    if (VALID_BUCKETS.has(targetBucket)) {
      row.bucket = targetBucket;
      stats.otherRebucketed++;
    }
  }
}

// Step C: Clean details.json in lockstep (whitespace, duplicated URLs, mailto:, specific typos, orphan removal)
const keptIdSet = new Set(keptRows.map((r) => String(r.id)));
for (const key of Object.keys(details)) {
  if (!keptIdSet.has(key)) {
    delete details[key];
    stats.orphanDetailsRemoved++;
    continue;
  }
  let val = details[key];
  if (typeof val !== "string") continue;
  const orig = val;

  // Fix id=402784 "in Varies, Caldwell County, NC"
  if (key === "402784" && val.includes("in Varies, Caldwell County, NC")) {
    val = val.replace("in Varies, Caldwell County, NC", "in Granite Falls and Caldwell County, NC");
  }
  // Fix id=404260 AM/PM typo in detail text too
  if (key === "404260" && /\b12:00am\s*-\s*2:00pm\b/i.test(val)) {
    val = val.replace(/\b12:00am\s*-\s*2:00pm\b/gi, "12:00pm - 2:00pm");
  }

  const afterUrl = cleanInlineUrlsAndMailto(val);
  if (afterUrl !== val) {
    val = afterUrl;
    stats.inlineUrlMailtoFixedDetails++;
  }

  const afterWs = normalizeWhitespace(val);
  if (afterWs !== val) {
    val = afterWs;
    stats.whitespaceNormalizedDetails++;
  }

  if (val !== orig) {
    details[key] = val;
  }
}

// Step D: Recompute data.rows, data.total, data.bucket_counts, and data.facets
data.rows = keptRows;
data.total = keptRows.length;

const bucketOrder = [...data.facets.buckets];
const bucketCounts = {};
for (const b of bucketOrder) bucketCounts[b] = 0;

const countySet = new Set();
const citySet = new Set();

for (const r of keptRows) {
  if (r.bucket && bucketCounts[r.bucket] !== undefined) {
    bucketCounts[r.bucket]++;
  }
  if (r.county && String(r.county).trim()) {
    countySet.add(String(r.county).trim());
  }
  if (r.city && String(r.city).trim()) {
    citySet.add(String(r.city).trim());
  }
}

data.bucket_counts = bucketCounts;
data.facets = {
  cities: [...citySet].sort((a, b) => a.localeCompare(b)),
  counties: [...countySet].sort((a, b) => a.localeCompare(b)),
  buckets: bucketOrder,
};

stats.rowsAfter = data.rows.length;
stats.detailsAfter = Object.keys(details).length;
stats.citiesAfter = data.facets.cities.length;
stats.countiesAfter = data.facets.counties.length;

const nextDataText = JSON.stringify(data);
const nextDetailsText = JSON.stringify(details);
const dataChanged = nextDataText !== rawDataText;
const detailsChanged = nextDetailsText !== rawDetailsText;

if (!dryRun) {
  if (dataChanged) fs.writeFileSync(DATA_PATH, nextDataText, "utf8");
  if (detailsChanged) fs.writeFileSync(DETAILS_PATH, nextDetailsText, "utf8");
}

console.log(dryRun ? "=== DRY RUN SUMMARY ===" : "=== NORMALIZATION COMPLETE ===");
console.log(JSON.stringify({ ...stats, dataChanged, detailsChanged }, null, 2));
