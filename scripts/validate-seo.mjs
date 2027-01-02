#!/usr/bin/env node
/**
 * Comprehensive SEO, GEO, AEO, A11y, JSON-LD, Link, Orphan, Size & CSP Validator for NC Resources.
 * Run: `node scripts/validate-seo.mjs`
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const t0 = performance.now();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SITE = "https://nc-resources.org";

const errors = [];
const warnings = [];

const SKIP_DIRS = new Set(["node_modules", "scripts"]);
const htmlFiles = [];
const validUrlPaths = new Set(["", "/"]);
const cleanPathToCanonical = new Map();

function walkWorkspace(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    const rel = path.relative(ROOT, full).replace(/\\/g, "/");
    if (entry.isDirectory()) {
      // Check for file/directory collision (e.g. foo.html + foo/)
      if (fs.existsSync(full + ".html")) {
        errors.push(`File/directory collision: ${rel}.html AND ${rel}/`);
      }
      walkWorkspace(full);
    } else {
      validUrlPaths.add("/" + rel);
      if (entry.name.endsWith(".html")) {
        htmlFiles.push(full);
        if (rel === "index.html") {
          validUrlPaths.add("/");
          cleanPathToCanonical.set("/", `${SITE}/`);
        } else if (rel.endsWith("/index.html")) {
          const clean = "/" + rel.slice(0, -"/index.html".length);
          validUrlPaths.add(clean);
          cleanPathToCanonical.set(clean, `${SITE}${clean}`);
        } else {
          const clean = "/" + rel.slice(0, -".html".length);
          validUrlPaths.add(clean);
          cleanPathToCanonical.set(clean, `${SITE}${clean}`);
        }
      }
    }
  }
}

walkWorkspace(ROOT);

const existsMemo = new Map();
function urlToLocalExists(urlPath) {
  const clean = String(urlPath || "").split("#")[0].split("?")[0];
  if (existsMemo.has(clean)) return existsMemo.get(clean);
  const norm = clean === "" ? "/" : (clean.length > 1 ? clean.replace(/\/+$/, "") : clean);
  let ok = validUrlPaths.has(norm);
  if (!ok && norm !== "/") {
    const rel = norm.replace(/^\/+/, "");
    ok =
      fs.existsSync(path.join(ROOT, rel)) ||
      fs.existsSync(path.join(ROOT, rel + ".html")) ||
      fs.existsSync(path.join(ROOT, rel, "index.html"));
  }
  existsMemo.set(clean, ok);
  return ok;
}

function fileToCanonical(filePath) {
  const rel = path.relative(ROOT, filePath).replace(/\\/g, "/");
  if (rel === "index.html") return `${SITE}/`;
  if (rel.endsWith("/index.html")) return `${SITE}/${rel.slice(0, -"/index.html".length)}`;
  return `${SITE}/${rel.replace(/\.html$/, "")}`;
}

function decodeHtmlEntities(s) {
  if (!s) return "";
  return String(s)
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)));
}

function getMetaContent(html, attrName, attrValue) {
  const re = new RegExp(
    `<meta\\b[^>]*\\b${attrName}=["']${attrValue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'][^>]*>`,
    "i"
  );
  const m = html.match(re);
  if (!m) return null;
  const cm = m[0].match(/\bcontent=["']([^"']*)["']/i);
  return cm ? cm[1] : "";
}

const NON_PHYSICAL_SCHEMA_ADDR_RE = /\b(p\.?\s*o\.?\s*box|post\s+office\s+box|online\s+only|website\s+only|web\s+only|remote|multiple\s+locations|statewide|visit\s+website|no\s+public\s+office|confidential)\b/i;

function validateJsonLdNode(node, rel, isHome) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) validateJsonLdNode(item, rel, isHome);
    return;
  }

  const rawType = node["@type"];
  const types = Array.isArray(rawType) ? rawType : (rawType ? [rawType] : []);

  if (Array.isArray(node.inLanguage)) {
    errors.push(`[${rel}] JSON-LD inLanguage must be a single BCP-47 string, got array: ${JSON.stringify(node.inLanguage)}`);
  }

  for (const type of types) {
    if (type === "SearchAction") {
      errors.push(`[${rel}] JSON-LD contains SearchAction contradicting robots.txt Disallow: /*?q=`);
    }
    if (type === "WebSite" && !isHome) {
      errors.push(`[${rel}] JSON-LD WebSite node should only be emitted on index.html`);
    }
    if (type === "Organization" && node.logo) {
      const logoUrl = typeof node.logo === "string" ? node.logo : node.logo.url;
      if (typeof logoUrl === "string" && /\.svg(?:[?#]|$)/i.test(logoUrl)) {
        errors.push(`[${rel}] JSON-LD Organization.logo must be raster PNG/JPG, not SVG: ${logoUrl}`);
      }
    }
    if (type === "ItemList") {
      const listLen = Array.isArray(node.itemListElement) ? node.itemListElement.length : 0;
      if (node.numberOfItems !== undefined && node.numberOfItems !== listLen) {
        errors.push(`[${rel}] JSON-LD ItemList.numberOfItems (${node.numberOfItems}) !== itemListElement.length (${listLen})`);
      }
    }
    if (type === "Article") {
      if (!node.image || (typeof node.image === "string" && !node.image.trim())) {
        errors.push(`[${rel}] JSON-LD Article missing required image property`);
      }
    }
    if (type === "PostalAddress") {
      if (node.streetAddress && NON_PHYSICAL_SCHEMA_ADDR_RE.test(String(node.streetAddress))) {
        errors.push(`[${rel}] JSON-LD PostalAddress.streetAddress contains non-physical value: "${node.streetAddress}"`);
      }
    }
  }

  for (const [key, val] of Object.entries(node)) {
    if (key === "@context" || key === "@type") continue;
    if (val && typeof val === "object") {
      validateJsonLdNode(val, rel, isHome);
    }
  }
}

const sitemapPath = path.join(ROOT, "sitemap.xml");
const sitemapXml = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, "utf8") : "";
if (!sitemapXml) errors.push("Missing sitemap.xml");
const sitemapUrls = new Set([...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]));
for (const lm of sitemapXml.matchAll(/<lastmod>(.*?)<\/lastmod>/g)) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lm[1].trim())) {
    errors.push(`Invalid sitemap.xml <lastmod>: ${lm[1]}`);
  }
}

const titles = new Map();
const descriptions = new Map();
const canonicals = new Set();
const hreflangMap = new Map(); // canonical -> Map<lang, href>
const idsByCanonical = new Map(); // canonical -> Set<id>
const fragmentRefs = []; // { rel, srcCanonical, targetCanonical, fragment, rawHref }
const outLinks = new Map(); // canonical -> Set<targetCanonical>

let totalInternalLinks = 0;
let titlesOver60 = 0;
let titlesOver65 = 0;
let descsOver160 = 0;
let descsOver165 = 0;
let jsonLdCount = 0;
let totalHtmlBytes = 0;
let maxHtmlBytes = 0;
let maxHtmlFile = "";

const REQUIRED_OG_PROPS = [
  "og:title",
  "og:description",
  "og:type",
  "og:url",
  "og:image",
  "og:image:width",
  "og:image:height",
  "og:image:alt",
  "og:locale",
];
const REQUIRED_TWITTER_NAMES = [
  "twitter:card",
  "twitter:title",
  "twitter:description",
  "twitter:image",
];

const ANCHOR_TAG_RE = /<a\b([^>]*)>/gi;
const ATTR_HREF_RE = /\bhref="([^"]*)"/i;
const ATTR_REL_RE = /\brel="([^"]*)"/i;
const ID_ATTR_RE = /\bid="([^"]+)"/gi;
const HEADING_RE = /<h([1-6])\b/gi;

for (const file of htmlFiles) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");
  const isHome = rel === "index.html";
  const html = fs.readFileSync(file, "utf8");
  const byteSize = Buffer.byteLength(html, "utf8");
  totalHtmlBytes += byteSize;
  if (byteSize > maxHtmlBytes) {
    maxHtmlBytes = byteSize;
    maxHtmlFile = rel;
  }

  // HTML size budget
  if (byteSize > 450 * 1024) {
    errors.push(`[${rel}] HTML size ${(byteSize / 1024).toFixed(1)} KB exceeds 450 KB budget`);
  } else if (byteSize > 320 * 1024) {
    warnings.push(`[${rel}] HTML size ${(byteSize / 1024).toFixed(1)} KB exceeds 320 KB advisory threshold`);
  }

  const expectedCanonical = fileToCanonical(file);
  const pageOutLinks = new Set();
  outLinks.set(expectedCanonical, pageOutLinks);

  // Collect all IDs on page for #fragment verification
  const pageIds = new Set();
  ID_ATTR_RE.lastIndex = 0;
  let idm;
  while ((idm = ID_ATTR_RE.exec(html)) !== null) {
    pageIds.add(idm[1]);
  }
  idsByCanonical.set(expectedCanonical, pageIds);

  // 1. Canonical & sitemap check
  const canMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i);
  if (!canMatch) {
    errors.push(`[${rel}] Missing canonical link`);
  } else {
    const can = canMatch[1];
    if (can !== expectedCanonical) {
      errors.push(`[${rel}] Canonical mismatch: got ${can}, expected ${expectedCanonical}`);
    }
    canonicals.add(can);
    if (!sitemapUrls.has(can)) {
      errors.push(`[${rel}] Canonical URL missing from sitemap.xml: ${can}`);
    }
  }

  // 2. Title & description check (entity-decoded)
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  if (!titleMatch || !titleMatch[1].trim()) {
    errors.push(`[${rel}] Missing or empty <title>`);
  } else {
    const t = decodeHtmlEntities(titleMatch[1].trim());
    if (titles.has(t)) {
      errors.push(`[${rel}] Duplicate <title> with ${titles.get(t)}: "${t}"`);
    } else {
      titles.set(t, rel);
    }
    if (t.length > 65) {
      titlesOver65++;
      errors.push(`[${rel}] Decoded <title> too long (${t.length} > 65 chars): "${t}"`);
    } else if (t.length > 60) {
      titlesOver60++;
      warnings.push(`[${rel}] Decoded <title> exceeds ideal 60 chars (${t.length}): "${t}"`);
    }
  }

  const rawDesc = getMetaContent(html, "name", "description");
  if (!rawDesc || !rawDesc.trim()) {
    errors.push(`[${rel}] Missing or empty meta description`);
  } else {
    const desc = decodeHtmlEntities(rawDesc.trim());
    if (descriptions.has(desc)) {
      errors.push(`[${rel}] Duplicate meta description with ${descriptions.get(desc)}: "${desc.slice(0, 80)}..."`);
    } else {
      descriptions.set(desc, rel);
    }
    if (desc.length > 165) {
      descsOver165++;
      errors.push(`[${rel}] Meta description too long (${desc.length} > 165 chars): "${desc.slice(0, 90)}..."`);
    } else if (desc.length > 160) {
      descsOver160++;
      warnings.push(`[${rel}] Meta description exceeds 160 chars (${desc.length})`);
    }
  }

  // 2B. OG / Twitter / head metadata completeness
  for (const prop of REQUIRED_OG_PROPS) {
    const v = getMetaContent(html, "property", prop);
    if (!v || !v.trim()) {
      errors.push(`[${rel}] Missing OpenGraph meta tag: ${prop}`);
    }
  }
  for (const name of REQUIRED_TWITTER_NAMES) {
    const v = getMetaContent(html, "name", name);
    if (!v || !v.trim()) {
      errors.push(`[${rel}] Missing Twitter meta tag: ${name}`);
    }
  }
  if (getMetaContent(html, "name", "ncr-data-base") === null) {
    errors.push(`[${rel}] Missing <meta name="ncr-data-base">`);
  }
  if (!/<link\s+rel="apple-touch-icon"\s+href="\/apple-touch-icon\.png"/i.test(html)) {
    errors.push(`[${rel}] Missing <link rel="apple-touch-icon" href="/apple-touch-icon.png">`);
  }

  // 3. JSON-LD syntax & semantics validation
  const ldMatches = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
  if (!ldMatches.length) {
    warnings.push(`[${rel}] No JSON-LD found`);
  }
  for (const m of ldMatches) {
    try {
      const parsed = JSON.parse(m[1]);
      jsonLdCount++;
      validateJsonLdNode(parsed, rel, isHome);
    } catch (err) {
      errors.push(`[${rel}] Invalid JSON-LD: ${err.message}`);
    }
  }

  // 4. Strict CSP, zero data-search=, and zero raw (/help/...) or (/guides/...) text
  const badInlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>/gi)];
  if (badInlineScripts.length) {
    errors.push(`[${rel}] Inline executable <script> violates strict CSP`);
  }
  if (/\son(?:click|load|error|change|input|submit)=["']/i.test(html)) {
    errors.push(`[${rel}] Inline event handler attribute violates strict CSP`);
  }
  const htmlWithoutJsonLd = html.replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/gi, "");
  const inlineStyleAttr = htmlWithoutJsonLd.match(/<[a-z][a-z0-9:-]*\b[^>]*\sstyle\s*=\s*["'][^"']*["']/i);
  if (inlineStyleAttr) {
    errors.push(`[${rel}] Inline style attribute violates CSP (style-src 'self'): ${inlineStyleAttr[0].slice(0, 120)}`);
  }
  if (/<style(?:\s[^>]*)?>/i.test(htmlWithoutJsonLd)) {
    errors.push(`[${rel}] Inline <style> tag violates CSP (style-src 'self')`);
  }
  if (/\bdata-search\s*=/i.test(htmlWithoutJsonLd)) {
    errors.push(`[${rel}] Bloated data-search= attribute found (should be omitted)`);
  }
  if (/\(\/(?:help|guides|ayuda)\//i.test(html)) {
    errors.push(`[${rel}] Raw parenthesized internal path text found (e.g. (/help/...) or (/guides/...))`);
  }

  // 4B. Heading hierarchy (exactly 1 <h1>, no skipped levels)
  const headingScanHtml = htmlWithoutJsonLd
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<noscript>[\s\S]*?<\/noscript>/gi, "")
    .replace(/<template>[\s\S]*?<\/template>/gi, "");
  let h1Count = 0;
  let prevHeadingLevel = 0;
  HEADING_RE.lastIndex = 0;
  let hm;
  while ((hm = HEADING_RE.exec(headingScanHtml)) !== null) {
    const lvl = Number(hm[1]);
    if (lvl === 1) h1Count++;
    if (prevHeadingLevel > 0 && lvl > prevHeadingLevel + 1) {
      errors.push(`[${rel}] Skipped heading level: <h${prevHeadingLevel}> followed by <h${lvl}>`);
    }
    prevHeadingLevel = lvl;
  }
  if (h1Count !== 1) {
    errors.push(`[${rel}] Expected exactly 1 <h1>, found ${h1Count}`);
  }

  // 5. Hreflang collection & og:locale:alternate check
  const hlMatches = [...html.matchAll(/<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"/gi)];
  if (hlMatches.length) {
    if (canMatch) {
      const map = new Map();
      for (const m of hlMatches) map.set(m[1], m[2]);
      hreflangMap.set(canMatch[1], map);
    }
    const ogAlt = getMetaContent(html, "property", "og:locale:alternate");
    if (!ogAlt || !ogAlt.trim()) {
      errors.push(`[${rel}] Page has hreflang alternates but is missing <meta property="og:locale:alternate">`);
    }
  }

  // 6. Internal link integrity (all href="/..."), <a> policy checks, fragment refs & BFS graph
  const hrefMatches = html.matchAll(/\bhref="(\/[^"]*)"/g);
  for (const m of hrefMatches) {
    const raw = m[1].replace(/&amp;/g, "&");
    totalInternalLinks++;
    if (!urlToLocalExists(raw)) {
      errors.push(`[${rel}] Broken internal link: ${raw}`);
    }
  }

  ANCHOR_TAG_RE.lastIndex = 0;
  let am;
  while ((am = ANCHOR_TAG_RE.exec(htmlWithoutJsonLd)) !== null) {
    const attrs = am[1];
    const hMatch = attrs.match(ATTR_HREF_RE);
    if (!hMatch) continue;
    const raw = decodeHtmlEntities(hMatch[1]).trim();
    if (!raw) continue;

    if (raw.startsWith("#")) {
      const frag = raw.slice(1);
      if (frag) {
        fragmentRefs.push({
          rel,
          srcCanonical: expectedCanonical,
          targetCanonical: expectedCanonical,
          fragment: frag,
          rawHref: raw,
        });
      }
      continue;
    }

    if (!raw.startsWith("/") || raw.startsWith("//")) continue;

    const hashIdx = raw.indexOf("#");
    const withoutHash = hashIdx >= 0 ? raw.slice(0, hashIdx) : raw;
    const fragment = hashIdx >= 0 ? raw.slice(hashIdx + 1) : "";
    const qIdx = withoutHash.indexOf("?");
    const pathOnly = qIdx >= 0 ? withoutHash.slice(0, qIdx) : withoutHash;
    const hasQuery = qIdx >= 0;

    // Query-string links must have rel="nofollow"
    if (hasQuery) {
      const rMatch = attrs.match(ATTR_REL_RE);
      const relTokens = rMatch ? rMatch[1].toLowerCase().split(/\s+/) : [];
      if (!relTokens.includes("nofollow")) {
        errors.push(`[${rel}] Internal query-string link missing rel="nofollow": ${raw}`);
      }
    }

    // Clean URL consistency: no .html suffix and no trailing slash (except "/")
    if (/\.html$/i.test(pathOnly)) {
      errors.push(`[${rel}] Internal page link should not include .html: ${raw}`);
    }
    if (pathOnly.length > 1 && pathOnly.endsWith("/")) {
      errors.push(`[${rel}] Internal page link should not have trailing slash: ${raw}`);
    }

    const normTarget = pathOnly === "" ? "/" : (pathOnly.length > 1 ? pathOnly.replace(/\/+$/, "") : pathOnly);
    const targetCanonical = cleanPathToCanonical.get(normTarget);
    if (targetCanonical) {
      if (!hasQuery) {
        pageOutLinks.add(targetCanonical);
      }
      if (fragment) {
        fragmentRefs.push({
          rel,
          srcCanonical: expectedCanonical,
          targetCanonical,
          fragment,
          rawHref: raw,
        });
      }
    }
  }
}

// 7. Sitemap URLs all correspond to actual files
for (const u of sitemapUrls) {
  if (!canonicals.has(u)) {
    errors.push(`Sitemap URL has no matching HTML file: ${u}`);
  }
}

// 8. Bidirectional hreflang reciprocity check
for (const [srcUrl, map] of hreflangMap.entries()) {
  for (const [lang, targetUrl] of map.entries()) {
    if (lang === "x-default") continue;
    const targetMap = hreflangMap.get(targetUrl);
    if (!targetMap) {
      errors.push(`Hreflang target missing hreflang tags: ${srcUrl} -> (${lang}) ${targetUrl}`);
    } else {
      const pointsBack = [...targetMap.values()].includes(srcUrl);
      if (!pointsBack) {
        errors.push(`Hreflang not reciprocal: ${srcUrl} -> ${targetUrl} does not link back`);
      }
    }
  }
}

// 9. #fragment anchor target verification
for (const ref of fragmentRefs) {
  const targetIds = idsByCanonical.get(ref.targetCanonical);
  if (!targetIds || !targetIds.has(ref.fragment)) {
    errors.push(`[${ref.rel}] Broken #fragment link ${ref.rawHref}: #${ref.fragment} not found on ${ref.targetCanonical}`);
  }
}

// 10. BFS reachability & orphan detection from "/"
const rootCanonical = `${SITE}/`;
const reachable = new Set();
if (canonicals.has(rootCanonical)) {
  const queue = [rootCanonical];
  reachable.add(rootCanonical);
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    const nexts = outLinks.get(cur);
    if (!nexts) continue;
    for (const nxt of nexts) {
      if (!reachable.has(nxt) && canonicals.has(nxt)) {
        reachable.add(nxt);
        queue.push(nxt);
      }
    }
  }
}
let orphanCount = 0;
for (const can of canonicals) {
  if (!reachable.has(can)) {
    orphanCount++;
    errors.push(`Orphan page unreachable from /: ${can}`);
  }
}

// 11. llms.txt URL resolution check
const llmsPath = path.join(ROOT, "llms.txt");
let llmsUrlCount = 0;
if (!fs.existsSync(llmsPath)) {
  errors.push("Missing llms.txt");
} else {
  const llmsTxt = fs.readFileSync(llmsPath, "utf8");
  const llmsMatches = llmsTxt.matchAll(/https:\/\/nc-resources\.org(\/[^\s)\]`",]*)/g);
  for (const m of llmsMatches) {
    let urlPath = m[1].replace(/[.,;:]+$/, "");
    // Skip template placeholder patterns like /flyer/<county>-county-nc
    if (urlPath.includes("<") || urlPath.includes(">")) continue;
    llmsUrlCount++;
    if (!urlToLocalExists(urlPath)) {
      errors.push(`[llms.txt] Unresolved URL: ${SITE}${urlPath}`);
    }
  }
}

const elapsedSec = ((performance.now() - t0) / 1000).toFixed(2);
console.log(
  `Validated ${htmlFiles.length} HTML files (${(totalHtmlBytes / (1024 * 1024)).toFixed(2)} MB total, max ${(maxHtmlBytes / 1024).toFixed(1)} KB at ${maxHtmlFile}) in ${elapsedSec}s.`
);
console.log(
  `- Sitemap URLs: ${sitemapUrls.size} · JSON-LD blocks: ${jsonLdCount} · Internal links: ${totalInternalLinks} · Fragment refs: ${fragmentRefs.length}`
);
console.log(
  `- Hreflang pages: ${hreflangMap.size} · Reachable from /: ${reachable.size}/${canonicals.size} (orphans: ${orphanCount}) · llms.txt URLs: ${llmsUrlCount}`
);
console.log(
  `- Titles > 60 chars: ${titlesOver60} (> 65 err: ${titlesOver65}) · Descriptions > 160 chars: ${descsOver160} (> 165 err: ${descsOver165})`
);

if (warnings.length) {
  console.log(`\nWarnings (${warnings.length}):`);
  warnings.slice(0, 25).forEach((w) => console.log("  WARN:", w));
}
if (errors.length) {
  console.error(`\nERRORS (${errors.length}):`);
  errors.slice(0, 50).forEach((e) => console.error("  ERR:", e));
  process.exit(1);
}
console.log("ALL SEO, GEO, AEO, A11Y, LINK, ORPHAN, SIZE, HREFLANG, JSON-LD & CSP CHECKS PASSED!");
