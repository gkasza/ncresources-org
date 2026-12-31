#!/usr/bin/env node
/**
 * Strict validator, deduplicator, live-URL checker & merger for verified Helium batch JSON files.
 * Usage: node scripts/merge-helium-batch.mjs <batch-dir> [--dry-run] [--skip-url-check]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const args = process.argv.slice(2);
const batchDir = args.find((a) => !a.startsWith("--"));
const dryRun = args.includes("--dry-run");
const skipUrlCheck = args.includes("--skip-url-check");

if (!batchDir || !fs.existsSync(batchDir)) {
  console.error("Usage: node scripts/merge-helium-batch.mjs <batch-dir> [--dry-run] [--skip-url-check]");
  process.exit(1);
}

const dataPath = path.join(ROOT, "data.json");
const detailsPath = path.join(ROOT, "details.json");
const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const details = JSON.parse(fs.readFileSync(detailsPath, "utf8"));

const VALID_BUCKETS = new Set(data.facets.buckets);
const VALID_COUNTIES = new Set(data.facets.counties);
const COUNTY_LOOKUP = new Map([...VALID_COUNTIES].map((c) => [c.toLowerCase(), c]));

const SHORT_CODES = new Set(["211", "311", "411", "511", "611", "711", "811", "911", "988"]);

function normText(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function normDigits(s) {
  return String(s || "").replace(/\D+/g, "");
}

function cleanCounty(raw) {
  let s = String(raw || "").trim().replace(/\s+county$/i, "").trim();
  if (!s) return null;
  if (/^statewide|all nc|north carolina$/i.test(s)) return "Statewide";
  const exact = COUNTY_LOOKUP.get(s.toLowerCase());
  if (exact) return exact;
  // Common variants
  if (/^mcdowell$/i.test(s)) return "McDowell";
  if (/^new hanover$/i.test(s)) return "New Hanover";
  return null;
}

function cleanPhone(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const d = normDigits(s);
  if (SHORT_CODES.has(d)) return d === "211" ? "2-1-1" : d;
  const ten = d.length === 11 && d.startsWith("1") ? d.slice(1) : d;
  if (ten.length !== 10) return "";
  // Reject obvious fake/placeholder numbers
  if (/^(\d)\1{9}$/.test(ten)) return "";
  if (ten.slice(3, 6) === "555" && /^55501\d\d$/.test(ten.slice(3))) return "";
  if (ten === "1234567890" || ten === "0000000000") return "";
  // Format cleanly
  const area = ten.slice(0, 3);
  const pre = ten.slice(3, 6);
  const line = ten.slice(6);
  if (/^(800|888|877|866|855|844|833)$/.test(area)) {
    return `1-${area}-${pre}-${line}`;
  }
  return `(${area}) ${pre}-${line}`;
}

function cleanZip(raw) {
  const d = normDigits(raw);
  if (!d) return "";
  const five = d.slice(0, 5);
  const num = Number(five);
  if (five.length === 5 && num >= 27000 && num <= 28999) return num;
  return "";
}

function cleanUrl(raw) {
  let s = String(raw || "").trim();
  if (!s) return "";
  if (!/^https?:\/\//i.test(s)) {
    if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(s)) s = "https://" + s;
    else return "";
  }
  try {
    const u = new URL(s);
    if (u.protocol !== "http:" && u.protocol !== "https:") return "";
    return u.toString();
  } catch {
    return "";
  }
}

// Build dedupe indices from existing data.json
const seenAgencyCounty = new Set();
const seenAgencyProgCounty = new Set();
const seenPhoneProgCounty = new Set();
const seenPhoneAgencyStem = new Set();

function stemAgency(a) {
  return normText(a)
    .replace(/\b(inc|llc|corp|corporation|of|the|and|for|in|nc|north carolina|county|center|services|program|office|ministry|ministries|church)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function indexRow(r) {
  const c = normText(r.county);
  const a = normText(r.agency);
  const p = normText(r.program);
  const d = normDigits(r.phone);
  const stem = stemAgency(r.agency);
  if (a) {
    seenAgencyCounty.add(`${a}|${c}`);
    if (p) seenAgencyProgCounty.add(`${a}|${p}|${c}`);
  }
  if (d.length >= 10) {
    const ten = d.slice(-10);
    if (p) seenPhoneProgCounty.add(`${ten}|${p}|${c}`);
    if (stem.length >= 5) seenPhoneAgencyStem.add(`${ten}|${stem.slice(0, 20)}|${c}`);
  }
}

for (const r of data.rows) indexRow(r);

function isDuplicate(r) {
  const c = normText(r.county);
  const a = normText(r.agency);
  const p = normText(r.program);
  const d = normDigits(r.phone);
  const stem = stemAgency(r.agency);
  if (seenAgencyProgCounty.has(`${a}|${p}|${c}`)) return "exact agency+program+county";
  if (d.length >= 10) {
    const ten = d.slice(-10);
    if (seenPhoneProgCounty.has(`${ten}|${p}|${c}`)) return "phone+program+county";
    // Same agency+phone+county in same bucket is a duplicate
    if (stem.length >= 5 && seenPhoneAgencyStem.has(`${ten}|${stem.slice(0, 20)}|${c}`)) {
      // Allow distinct specialty programs (e.g. WIC vs Dental vs DSS vs VITA) at same county building
      if (!/\b(wic|dental|vita|tax|legal|eviction|diaper|laundry|furniture|orange card|nemt|counseling|therapy)\b/i.test(p)) {
        return "phone+agencyStem+county";
      }
    }
  }
  return null;
}

// Read all batch JSON files
const files = fs.readdirSync(batchDir).filter((f) => f.endsWith(".json")).sort();
console.log(`Found ${files.length} batch files in ${batchDir}`);

const candidates = [];
const stats = { totalRaw: 0, rejected: 0, duplicates: 0, perFile: {} };
const rejectionReasons = {};

for (const file of files) {
  const full = path.join(batchDir, file);
  let arr;
  try {
    arr = JSON.parse(fs.readFileSync(full, "utf8"));
  } catch (err) {
    console.error(`FAILED TO PARSE ${file}: ${err.message}`);
    continue;
  }
  if (!Array.isArray(arr)) {
    console.error(`SKIPPING ${file}: root is not a JSON array`);
    continue;
  }
  const fstat = { raw: arr.length, accepted: 0, dup: 0, rej: 0 };
  for (const raw of arr) {
    stats.totalRaw++;
    const agency = String(raw.agency || "").trim();
    const program = String(raw.program || "").trim();
    const county = cleanCounty(raw.county);
    const bucket = VALID_BUCKETS.has(raw.bucket) ? raw.bucket : null;
    const phone = cleanPhone(raw.phone);
    const website = cleanUrl(raw.website);
    const zip = cleanZip(raw.zip);
    const city = String(raw.city || "").trim() || (county === "Statewide" ? "Statewide" : "");

    const reject = (reason) => {
      stats.rejected++;
      fstat.rej++;
      rejectionReasons[reason] = (rejectionReasons[reason] || 0) + 1;
    };

    if (!agency || agency.length < 3) { reject("missing_agency"); continue; }
    if (!program || program.length < 3) { reject("missing_program"); continue; }
    if (!county) { reject(`invalid_county:${raw.county}`); continue; }
    if (!bucket) { reject(`invalid_bucket:${raw.bucket}`); continue; }
    if (!phone && !website) { reject("no_phone_or_website"); continue; }

    const cleaned = {
      agency,
      program,
      schedule: String(raw.schedule || "").trim(),
      eligibility: String(raw.eligibility || "").trim(),
      apply: String(raw.apply || "").trim(),
      documents: String(raw.documents || "").trim(),
      address: String(raw.address || "").trim(),
      city,
      zip,
      phone,
      website,
      county,
      last_verified: "2026-12-31",
      notes: String(raw.notes || "").trim(),
      bucket,
      _details: String(raw.details || "").trim(),
      _file: file,
    };

    const dup = isDuplicate(cleaned);
    if (dup) {
      stats.duplicates++;
      fstat.dup++;
      continue;
    }

    indexRow(cleaned);
    candidates.push(cleaned);
    fstat.accepted++;
  }
  stats.perFile[file] = fstat;
}

console.log("\n--- PRE-URL-CHECK SUMMARY ---");
console.log(`Raw: ${stats.totalRaw} | Accepted: ${candidates.length} | Duplicates skipped: ${stats.duplicates} | Rejected: ${stats.rejected}`);
if (Object.keys(rejectionReasons).length) console.log("Rejections:", rejectionReasons);
for (const [f, s] of Object.entries(stats.perFile)) {
  console.log(`  ${f.padEnd(28)} raw=${String(s.raw).padStart(3)}  accepted=${String(s.accepted).padStart(3)}  dup=${String(s.dup).padStart(2)}  rej=${String(s.rej).padStart(2)}`);
}

// Optional concurrent live URL check (only clears confirmed NXDOMAIN / 404 / 410 URLs; keeps 403/429 bot-walled sites)
if (!skipUrlCheck && candidates.length) {
  const uniqueUrls = [...new Set(candidates.map((c) => c.website).filter(Boolean))];
  console.log(`\nChecking ${uniqueUrls.length} unique URLs (concurrency 16, 7s timeout)...`);
  const urlStatus = new Map();
  let idx = 0;
  async function worker() {
    while (idx < uniqueUrls.length) {
      const url = uniqueUrls[idx++];
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 7000);
      try {
        let res = await fetch(url, {
          method: "HEAD",
          redirect: "follow",
          signal: ctrl.signal,
          headers: { "User-Agent": "Mozilla/5.0 (compatible; NCResourcesBot/1.0; +https://nc-resources.org)" },
        });
        if (res.status === 405 || res.status === 400 || res.status === 403 || res.status === 501) {
          res = await fetch(url, {
            method: "GET",
            redirect: "follow",
            signal: ctrl.signal,
            headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
          });
        }
        urlStatus.set(url, res.status);
      } catch (err) {
        urlStatus.set(url, err.name === "AbortError" ? "TIMEOUT" : `ERR:${err.cause?.code || err.code || err.message.slice(0, 30)}`);
      } finally {
        clearTimeout(timer);
      }
    }
  }
  await Promise.all(Array.from({ length: 16 }, () => worker()));

  let deadCleaned = 0;
  let droppedNoContact = 0;
  const deadSamples = [];
  for (let i = candidates.length - 1; i >= 0; i--) {
    const c = candidates[i];
    if (!c.website) continue;
    const st = urlStatus.get(c.website);
    // Treat confirmed 404/410 or DNS NXDOMAIN (ENOTFOUND) as dead link
    const isHardDead = st === 404 || st === 410 || (typeof st === "string" && /ENOTFOUND|EAI_AGAIN/i.test(st));
    if (isHardDead) {
      deadSamples.push(`${st} ${c.website}`);
      // Try root domain fallback if deep path 404'd? No — safer to clear dead URL and note it, or drop if no phone
      if (c.phone) {
        c.website = "";
        deadCleaned++;
      } else {
        candidates.splice(i, 1);
        droppedNoContact++;
      }
    }
  }
  console.log(`URL audit complete: ${deadCleaned} dead URLs stripped (phone kept), ${droppedNoContact} web-only dead rows dropped.`);
  if (deadSamples.length) {
    console.log("Sample dead URLs handled:", deadSamples.slice(0, 15));
  }
}

if (dryRun) {
  console.log("\nDRY RUN complete — no files modified.");
  process.exit(0);
}

// Assign sequential integer IDs & write data.json + details.json
let nextId = Math.max(...data.rows.map((r) => Number(r.id) || 0)) + 1;
const addedByBucket = {};
for (const c of candidates) {
  const id = nextId++;
  const { _details, _file, ...rowFields } = c;
  const row = { id, ...rowFields };
  data.rows.push(row);
  if (_details) details[String(id)] = _details;
  addedByBucket[row.bucket] = (addedByBucket[row.bucket] || 0) + 1;
}

// Recompute metadata, facets, bucket_counts
data.generated_at = "2026-12-31";
data.total = data.rows.length;

const citySet = new Set();
const bucketCounts = {};
for (const b of data.facets.buckets) bucketCounts[b] = 0;
for (const r of data.rows) {
  if (r.city && String(r.city).trim()) citySet.add(String(r.city).trim());
  if (r.bucket && bucketCounts[r.bucket] !== undefined) bucketCounts[r.bucket]++;
}
data.facets.cities = [...citySet].sort((a, b) => a.localeCompare(b));
data.bucket_counts = bucketCounts;

fs.writeFileSync(dataPath, JSON.stringify(data), "utf8");
fs.writeFileSync(detailsPath, JSON.stringify(details), "utf8");

console.log(`\nMERGED ${candidates.length} NEW VERIFIED LISTINGS!`);
console.log(`New total in data.json: ${data.total} rows across ${data.facets.cities.length} cities.`);
console.log("Added by bucket:", addedByBucket);
