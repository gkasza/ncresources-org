#!/usr/bin/env node
/**
 * Deterministic sharded + columnar build pipeline for NC Resources.
 * Reads data.json + details.json and emits content-hashed shards under data/<hash>/
 * plus data/manifest.json.
 *
 * Usage:
 *   node scripts/build-shards.mjs
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_PATH = path.join(ROOT, "data.json");
const DETAILS_PATH = path.join(ROOT, "details.json");
const DATA_DIR = path.join(ROOT, "data");

// ---------------------------------------------------------------------------
// Helpers (slug, normalization, negation-aware SSN rule)
// ---------------------------------------------------------------------------
const SSN_RE =
  /social security\s*(card|cards|number|numbers|num|#|information|info)|\bssn\b|\bssns\b|ss\s*card|ss#|social security or medicard/i;

const SSN_NEGATED_OR_OPTIONAL_RE = new RegExp(
  [
    "\\bno\\s+(?:ssn|social\\s+security)\\b",
    "\\b(?:ssn|social\\s+security(?:\\s+(?:card|cards|number|numbers))?)\\s+(?:is\\s+)?(?:optional,?\\s*)?not\\s+(?:required|needed|necessary|mandatory)\\b",
    "\\b(?:ssn|social\\s+security(?:\\s+(?:card|cards|number|numbers))?)\\s+(?:is\\s+)?optional\\b",
    "\\b(?:ssn|social\\s+security(?:\\s+(?:card|cards|number|numbers))?)(?:\\s+number)?\\s*,?\\s*if\\s+available\\b",
  ].join("|"),
  "i"
);

function requiresSSN(r) {
  if (!r) return false;
  if (r.requires_ssn === false) return false;
  if (r.requires_ssn === true) return true;
  const doc = r.documents;
  if (!doc || !SSN_RE.test(doc)) return false;
  if (SSN_NEGATED_OR_OPTIONAL_RE.test(doc)) return false;
  return true;
}

function slugify(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function normKey(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function phone10(s) {
  const digits = String(s || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function padZip5(z) {
  if (z === null || z === undefined || z === "") return "";
  const s = String(z).trim();
  if (!/^\d{1,5}$/.test(s)) return "";
  const padded = s.padStart(5, "0");
  return /^\d{5}$/.test(padded) ? padded : "";
}

function encodeWebsite(raw) {
  if (!raw) return "";
  const s = String(raw);
  if (s.startsWith("https://")) return "~" + s.slice(8);
  return s;
}

function encodeZip(raw) {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (/^\d+$/.test(trimmed)) return Number(trimmed);
  }
  return "";
}

// ---------------------------------------------------------------------------
// Columnar encoder (Schema v1)
// ---------------------------------------------------------------------------
const STRING_COL_SPEC = [
  ["a", (r) => (r.agency == null ? "" : String(r.agency))],
  ["p", (r) => (r.program == null ? "" : String(r.program))],
  ["b", (r) => (r.bucket == null ? "" : String(r.bucket))],
  ["co", (r) => (r.county == null ? "" : String(r.county))],
  ["ci", (r) => (r.city == null ? "" : String(r.city))],
  ["ad", (r) => (r.address == null ? "" : String(r.address))],
  ["ph", (r) => (r.phone == null ? "" : String(r.phone))],
  ["w", (r) => encodeWebsite(r.website)],
  ["sc", (r) => (r.schedule == null ? "" : String(r.schedule))],
  ["el", (r) => (r.eligibility == null ? "" : String(r.eligibility))],
  ["ap", (r) => (r.apply == null ? "" : String(r.apply))],
  ["do", (r) => (r.documents == null ? "" : String(r.documents))],
  ["no", (r) => (r.notes == null ? "" : String(r.notes))],
  ["lv", (r) => (r.last_verified == null ? "" : String(r.last_verified))],
];

function encodeColumnar(rows) {
  const n = rows.length;
  const freq = new Map();
  const extracted = new Map();

  for (const [col, getter] of STRING_COL_SPEC) {
    const arr = new Array(n);
    for (let i = 0; i < n; i++) {
      const val = getter(rows[i]);
      arr[i] = val;
      if (val !== "") {
        freq.set(val, (freq.get(val) || 0) + 1);
      }
    }
    extracted.set(col, arr);
  }

  // Build shared string table for strings appearing >= 2 times,
  // sorted by descending frequency so hottest strings get 1-2 digit indices.
  const repeated = [];
  for (const [str, count] of freq) {
    if (count >= 2) repeated.push([str, count]);
  }
  repeated.sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));

  const d = new Array(repeated.length);
  const strToIdx = new Map();
  for (let i = 0; i < repeated.length; i++) {
    const s = repeated[i][0];
    d[i] = s;
    strToIdx.set(s, i);
  }

  const encodeCol = (col) => {
    const raw = extracted.get(col);
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      const s = raw[i];
      if (s === "") {
        out[i] = "";
      } else {
        const idx = strToIdx.get(s);
        out[i] = idx !== undefined ? idx : s;
      }
    }
    return out;
  };

  // Delta-encoded IDs preserving row order
  const id = new Array(n);
  let prevId = 0;
  for (let i = 0; i < n; i++) {
    const cur = rows[i].id;
    id[i] = i === 0 ? cur : cur - prevId;
    prevId = cur;
  }

  const z = new Array(n);
  const sn = {};
  for (let i = 0; i < n; i++) {
    const r = rows[i];
    z[i] = encodeZip(r.zip);
    if (r.requires_ssn === true) sn[String(i)] = 1;
    else if (r.requires_ssn === false) sn[String(i)] = 0;
  }

  return {
    v: 1,
    n,
    d,
    id,
    a: encodeCol("a"),
    p: encodeCol("p"),
    b: encodeCol("b"),
    co: encodeCol("co"),
    ci: encodeCol("ci"),
    z,
    ad: encodeCol("ad"),
    ph: encodeCol("ph"),
    w: encodeCol("w"),
    sc: encodeCol("sc"),
    el: encodeCol("el"),
    ap: encodeCol("ap"),
    do: encodeCol("do"),
    no: encodeCol("no"),
    lv: encodeCol("lv"),
    sn,
  };
}

// ---------------------------------------------------------------------------
// Clean geographic mappings (clone-resistant zipToCounty & cityToCounty)
// ---------------------------------------------------------------------------
function buildGeoMappings(rows) {
  // Identify multi-county regional clones: same (normAgency, normAddress) — or
  // (normAgency, phone10) when address is empty — appearing across >= 2 counties.
  const entityCounties = new Map();
  const entityKey = (r) => {
    const na = normKey(r.agency);
    const nad = normKey(r.address);
    return nad ? `${na}|a:${nad}` : `${na}|p:${phone10(r.phone)}`;
  };

  for (const r of rows) {
    if (!r.county || r.county === "Statewide") continue;
    const ek = entityKey(r);
    let set = entityCounties.get(ek);
    if (!set) {
      set = new Set();
      entityCounties.set(ek, set);
    }
    set.add(r.county);
  }

  // Unique (normAgency, normAddress) pairs per county, separated into local-only vs all
  const cityLocal = new Map();
  const cityAll = new Map();
  const zipLocal = new Map();
  const zipAll = new Map();
  const zipCities = new Map();

  const addSite = (outerMap, key, county, siteKey) => {
    let byCounty = outerMap.get(key);
    if (!byCounty) {
      byCounty = new Map();
      outerMap.set(key, byCounty);
    }
    let sites = byCounty.get(county);
    if (!sites) {
      sites = new Set();
      byCounty.set(county, sites);
    }
    sites.add(siteKey);
  };

  for (const r of rows) {
    if (!r.county || r.county === "Statewide") continue;
    const isClone = entityCounties.get(entityKey(r)).size >= 2;
    const siteKey = `${normKey(r.agency)}|${normKey(r.address)}`;

    if (r.city && r.city !== "Statewide") {
      addSite(cityAll, r.city, r.county, siteKey);
      if (!isClone) addSite(cityLocal, r.city, r.county, siteKey);
    }

    const z5 = padZip5(r.zip);
    if (z5) {
      addSite(zipAll, z5, r.county, siteKey);
      if (!isClone) addSite(zipLocal, z5, r.county, siteKey);
      if (r.city && r.city !== "Statewide") {
        let cm = zipCities.get(z5);
        if (!cm) {
          cm = new Map();
          zipCities.set(z5, cm);
        }
        cm.set(r.city, (cm.get(r.city) || 0) + 1);
      }
    }
  }

  const rankedEntries = (byCounty) =>
    [...byCounty.entries()]
      .map(([county, sites]) => [county, sites.size])
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  // First pass: unambiguous primary county winners
  const clearCityCounty = new Map();
  for (const [city, mAll] of cityAll) {
    const arr = rankedEntries(cityLocal.get(city) || mAll);
    if (arr.length === 1 || arr[0][1] > arr[1][1]) {
      clearCityCounty.set(city, arr[0][0]);
    }
  }

  const clearZipCounty = new Map();
  for (const [z5, mAll] of zipAll) {
    const arr = rankedEntries(zipLocal.get(z5) || mAll);
    if (arr.length === 1 || arr[0][1] > arr[1][1]) {
      clearZipCounty.set(z5, arr[0][0]);
    }
  }

  const nearestZipCounty = (z5, allowedSet) => {
    const zn = Number(z5);
    let bestCounty = null;
    let bestDist = Infinity;
    for (const [kz, county] of clearZipCounty) {
      if (allowedSet && !allowedSet.has(county)) continue;
      const dist = Math.abs(Number(kz) - zn);
      if (dist < bestDist || (dist === bestDist && bestCounty && county < bestCounty)) {
        bestDist = dist;
        bestCounty = county;
      }
    }
    return bestCounty;
  };

  // Resolve zipToCounty cleanly (sorted by ZIP)
  const zipToCounty = {};
  for (const z5 of [...zipAll.keys()].sort()) {
    const arr = rankedEntries(zipLocal.get(z5) || zipAll.get(z5));
    if (arr.length === 1 || arr[0][1] > arr[1][1]) {
      zipToCounty[z5] = arr[0][0];
      continue;
    }
    const tiedCounties = new Set(arr.filter((x) => x[1] === arr[0][1]).map((x) => x[0]));
    let picked = null;
    const cm = zipCities.get(z5);
    if (cm) {
      const topCities = [...cm.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      for (const [city] of topCities) {
        const cc = clearCityCounty.get(city);
        if (cc && tiedCounties.has(cc)) {
          picked = cc;
          break;
        }
      }
    }
    if (!picked) {
      picked = nearestZipCounty(z5, tiedCounties) || arr[0][0];
    }
    zipToCounty[z5] = picked;
  }

  // Include Statewide-only ZIPs whose city has an unambiguous county
  const swZips = [];
  for (const r of rows) {
    if (r.county !== "Statewide") continue;
    const z5 = padZip5(r.zip);
    if (z5 && !zipToCounty[z5] && r.city && clearCityCounty.has(r.city)) {
      swZips.push([z5, clearCityCounty.get(r.city)]);
    }
  }
  if (swZips.length > 0) {
    for (const [z5, county] of swZips) {
      if (!zipToCounty[z5]) zipToCounty[z5] = county;
    }
    // Re-sort zipToCounty keys deterministically
    const sorted = {};
    for (const z5 of Object.keys(zipToCounty).sort()) {
      sorted[z5] = zipToCounty[z5];
    }
    Object.keys(zipToCounty).forEach((k) => delete zipToCounty[k]);
    Object.assign(zipToCounty, sorted);
  }

  // Resolve cityToCounty cleanly (sorted by city name)
  const cityToCounty = {};
  for (const city of [...cityAll.keys()].sort((a, b) => a.localeCompare(b))) {
    const arr = rankedEntries(cityLocal.get(city) || cityAll.get(city));
    if (arr.length === 1 || arr[0][1] > arr[1][1]) {
      cityToCounty[city] = arr[0][0];
      continue;
    }
    const tiedCounties = new Set(arr.filter((x) => x[1] === arr[0][1]).map((x) => x[0]));
    const zipVotes = new Map();
    for (const r of rows) {
      if (r.city !== city) continue;
      const z5 = padZip5(r.zip);
      const zc = z5 ? zipToCounty[z5] : null;
      if (zc && tiedCounties.has(zc)) {
        zipVotes.set(zc, (zipVotes.get(zc) || 0) + 1);
      }
    }
    if (zipVotes.size > 0) {
      cityToCounty[city] = [...zipVotes.entries()].sort(
        (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
      )[0][0];
    } else {
      cityToCounty[city] = arr[0][0];
    }
  }

  return { zipToCounty, cityToCounty };
}

// ---------------------------------------------------------------------------
// Deduplicate multi-county city rows by (normAgency, phone10, bucket),
// preferring the city's primary county row over regional clones.
// ---------------------------------------------------------------------------
function dedupeCityRows(cityRows, primaryCounty) {
  const bestByKey = new Map();

  const scoreCandidate = (r) => {
    let score = 0;
    if (primaryCounty && r.county === primaryCounty) score += 1000;
    if (r.county && r.county !== "Statewide") score += 100;
    if (r.address && String(r.address).trim()) score += 10;
    if (r.website && String(r.website).trim()) score += 2;
    if (r.schedule && String(r.schedule).trim()) score += 1;
    return score;
  };

  for (let i = 0; i < cityRows.length; i++) {
    const r = cityRows[i];
    const key = `${normKey(r.agency)}|${phone10(r.phone)}|${r.bucket || ""}`;
    const cand = { row: r, idx: i, score: scoreCandidate(r), lv: r.last_verified || "" };
    const prev = bestByKey.get(key);
    if (
      !prev ||
      cand.score > prev.score ||
      (cand.score === prev.score && cand.lv > prev.lv)
    ) {
      bestByKey.set(key, cand);
    }
  }

  return [...bestByKey.values()]
    .sort((a, b) => a.idx - b.idx)
    .map((entry) => entry.row);
}

// ---------------------------------------------------------------------------
// Main build
// ---------------------------------------------------------------------------
const t0 = performance.now();

const dataBuf = fs.readFileSync(DATA_PATH);
const detailsBuf = fs.readFileSync(DETAILS_PATH);

const hash = crypto
  .createHash("sha256")
  .update(dataBuf)
  .update(detailsBuf)
  .digest("hex")
  .slice(0, 8);

const data = JSON.parse(dataBuf.toString("utf8"));
const details = JSON.parse(detailsBuf.toString("utf8"));
const rows = data.rows;
const bucketOrder = data.facets.buckets;

// Prune stale data/<oldhash>/ directories and recreate current data/<hash>/ cleanly
fs.mkdirSync(DATA_DIR, { recursive: true });
for (const entry of fs.readdirSync(DATA_DIR, { withFileTypes: true })) {
  if (entry.isDirectory() && entry.name !== hash) {
    fs.rmSync(path.join(DATA_DIR, entry.name), { recursive: true, force: true });
  }
}

const OUT_DIR = path.join(DATA_DIR, hash);
fs.rmSync(OUT_DIR, { recursive: true, force: true });
const COUNTIES_DIR = path.join(OUT_DIR, "counties");
const CITIES_DIR = path.join(OUT_DIR, "cities");
const BUCKETS_DIR = path.join(OUT_DIR, "buckets");
const DETAILS_DIR = path.join(OUT_DIR, "details");

fs.mkdirSync(COUNTIES_DIR, { recursive: true });
fs.mkdirSync(CITIES_DIR, { recursive: true });
fs.mkdirSync(BUCKETS_DIR, { recursive: true });
fs.mkdirSync(DETAILS_DIR, { recursive: true });

const writeJson = (filePath, obj) => {
  fs.writeFileSync(filePath, JSON.stringify(obj), "utf8");
};

// Partition rows by county, city, bucket & compute noSsnCount
const rowsByCounty = new Map();
const rowsByCity = new Map();
const rowsByBucket = new Map();
const cityCountySets = new Map();
let noSsnCount = 0;

for (const r of rows) {
  if (!requiresSSN(r)) noSsnCount++;

  const co = r.county || "";
  if (co) {
    let arr = rowsByCounty.get(co);
    if (!arr) {
      arr = [];
      rowsByCounty.set(co, arr);
    }
    arr.push(r);
  }

  const ci = r.city || "";
  if (ci) {
    let arr = rowsByCity.get(ci);
    if (!arr) {
      arr = [];
      rowsByCity.set(ci, arr);
    }
    arr.push(r);

    if (co) {
      let set = cityCountySets.get(ci);
      if (!set) {
        set = new Set();
        cityCountySets.set(ci, set);
      }
      set.add(co);
    }
  }

  const b = r.bucket || "Other";
  let barr = rowsByBucket.get(b);
  if (!barr) {
    barr = [];
    rowsByBucket.set(b, barr);
  }
  barr.push(r);
}

const { zipToCounty, cityToCounty } = buildGeoMappings(rows);

// Build countyBucketCounts (all 101 counties including Statewide)
const countyBucketCounts = {};
for (const county of data.facets.counties) {
  const counts = {};
  const list = rowsByCounty.get(county) || [];
  for (const r of list) {
    const b = r.bucket || "Other";
    counts[b] = (counts[b] || 0) + 1;
  }
  const ordered = {};
  for (const b of bucketOrder) {
    if (counts[b]) ordered[b] = counts[b];
  }
  countyBucketCounts[county] = ordered;
}

// Build cityToCounties, topCityShards (cities spanning >= 2 counties),
// deduplicated city shards, and cityBucketCounts
const cityToCounties = {};
const topCityShards = {};
const cityBucketCounts = {};
const cityRowCounts = new Map();
let cityShardCount = 0;

for (const city of data.facets.cities) {
  const countySet = cityCountySets.get(city) || new Set();
  const primary = cityToCounty[city] || null;
  const countiesList = [...countySet].sort((a, b) => {
    if (a === primary) return -1;
    if (b === primary) return 1;
    if (a === "Statewide") return 1;
    if (b === "Statewide") return -1;
    return a.localeCompare(b);
  });
  cityToCounties[city] = countiesList;

  const rawCityRows = rowsByCity.get(city) || [];
  let effectiveRows = rawCityRows;
  if (countiesList.length >= 2) {
    const slug = slugify(city);
    topCityShards[city] = slug;
    effectiveRows = dedupeCityRows(rawCityRows, primary);
    writeJson(path.join(CITIES_DIR, `${slug}.json`), encodeColumnar(effectiveRows));
    cityShardCount++;
  }

  cityRowCounts.set(city, effectiveRows.length);
  const counts = {};
  for (const r of effectiveRows) {
    const b = r.bucket || "Other";
    counts[b] = (counts[b] || 0) + 1;
  }
  const ordered = {};
  for (const b of bucketOrder) {
    if (counts[b]) ordered[b] = counts[b];
  }
  cityBucketCounts[city] = ordered;
}

// Emit counties/<slug>.json (100 NC counties excluding Statewide)
const ncCounties = data.facets.counties.filter((c) => c !== "Statewide");
for (const county of ncCounties) {
  const slug = slugify(county);
  writeJson(path.join(COUNTIES_DIR, `${slug}.json`), encodeColumnar(rowsByCounty.get(county) || []));
}

// Emit statewide.json
const statewideRows = rowsByCounty.get("Statewide") || [];
writeJson(path.join(OUT_DIR, "statewide.json"), encodeColumnar(statewideRows));

// Emit buckets/<slug>.json (14 buckets)
for (const bucket of bucketOrder) {
  const slug = slugify(bucket);
  writeJson(path.join(BUCKETS_DIR, `${slug}.json`), encodeColumnar(rowsByBucket.get(bucket) || []));
}

// Emit all.json
writeJson(path.join(OUT_DIR, "all.json"), encodeColumnar(rows));

// Emit details/<00..63>.json
const detailBuckets = Array.from({ length: 64 }, () => []);
for (const key of Object.keys(details)) {
  const idNum = Number(key);
  const mod = ((idNum % 64) + 64) % 64;
  detailBuckets[mod].push([idNum, key, details[key]]);
}
for (let i = 0; i < 64; i++) {
  detailBuckets[i].sort((a, b) => a[0] - b[0]);
  const obj = {};
  for (const [, key, val] of detailBuckets[i]) {
    obj[key] = val;
  }
  const fname = `${String(i).padStart(2, "0")}.json`;
  writeJson(path.join(DETAILS_DIR, fname), obj);
}

// Emit boot.json
const bootPayload = {
  generated_at: data.generated_at,
  total: data.total,
  noSsnCount,
  facets: data.facets,
  bucket_counts: data.bucket_counts,
  countyBucketCounts,
  cityBucketCounts,
  cityToCounties,
  topCityShards,
  zipToCounty,
};
writeJson(path.join(OUT_DIR, "boot.json"), bootPayload);

// Emit geo-index.json (for /start triage.js — ordered for optimal LZ77/brotli locality)
const ncCities = data.facets.cities.filter((c) => c !== "Statewide");
const cityToCountyGrouped = {};
for (const city of [...ncCities].sort(
  (a, b) => cityToCounty[a].localeCompare(cityToCounty[b]) || a.localeCompare(b)
)) {
  cityToCountyGrouped[city] = cityToCounty[city];
}

const geoIndexPayload = {
  generated_at: data.generated_at,
  total: data.total,
  noSsnCount,
  counties: ncCounties,
  cities: ncCities,
  cityToCounty: cityToCountyGrouped,
  zipToCounty,
};
writeJson(path.join(OUT_DIR, "geo-index.json"), geoIndexPayload);

// Emit data/manifest.json
const manifest = {
  hash,
  base: `/data/${hash}`,
  generated_at: data.generated_at,
  total: data.total,
};
writeJson(path.join(DATA_DIR, "manifest.json"), manifest);

const elapsedMs = (performance.now() - t0).toFixed(1);
console.log(
  JSON.stringify(
    {
      hash,
      base: manifest.base,
      generated_at: data.generated_at,
      total: data.total,
      noSsnCount,
      shards: {
        counties: ncCounties.length,
        statewide: statewideRows.length,
        cities: cityShardCount,
        buckets: bucketOrder.length,
        details: 64,
      },
      elapsedMs: Number(elapsedMs),
    },
    null,
    2
  )
);
