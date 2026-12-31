#!/usr/bin/env node
/**
 * Comprehensive SEO, Integrity, Hreflang, JSON-LD, Link, and CSP Validator for NC Resources.
 * Run: `node scripts/validate-seo.mjs`
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SITE = "https://nc-resources.org";

const errors = [];
const warnings = [];

function walkHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules" || entry.name === "scripts") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // Check for file/directory collision (e.g. foo.html + foo/)
      if (fs.existsSync(full + ".html")) {
        errors.push(`File/directory collision: ${path.relative(ROOT, full)}.html AND ${path.relative(ROOT, full)}/`);
      }
      walkHtml(full, out);
    } else if (entry.name.endsWith(".html")) {
      out.push(full);
    }
  }
  return out;
}

function urlToLocalExists(urlPath) {
  const clean = urlPath.split("#")[0].split("?")[0];
  if (clean === "/" || clean === "") return fs.existsSync(path.join(ROOT, "index.html"));
  const rel = clean.replace(/^\/+/, "");
  if (fs.existsSync(path.join(ROOT, rel))) return true;
  if (fs.existsSync(path.join(ROOT, rel + ".html"))) return true;
  if (fs.existsSync(path.join(ROOT, rel, "index.html"))) return true;
  return false;
}

function fileToCanonical(filePath) {
  const rel = path.relative(ROOT, filePath).replace(/\\/g, "/");
  if (rel === "index.html") return `${SITE}/`;
  if (rel.endsWith("/index.html")) return `${SITE}/${rel.slice(0, -"/index.html".length)}`;
  return `${SITE}/${rel.replace(/\.html$/, "")}`;
}

const htmlFiles = walkHtml(ROOT);
const sitemapXml = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
const sitemapUrls = new Set([...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]));

const titles = new Map();
const canonicals = new Set();
const hreflangMap = new Map(); // canonical -> Map<lang, href>
let totalInternalLinks = 0;
let longTitles = 0;
let jsonLdCount = 0;

for (const file of htmlFiles) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");
  const html = fs.readFileSync(file, "utf8");
  const expectedCanonical = fileToCanonical(file);

  // 1. Canonical check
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

  // 2. Title & description check
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  if (!titleMatch || !titleMatch[1].trim()) {
    errors.push(`[${rel}] Missing or empty <title>`);
  } else {
    const t = titleMatch[1].trim();
    if (titles.has(t)) {
      errors.push(`[${rel}] Duplicate <title> with ${titles.get(t)}: "${t}"`);
    } else {
      titles.set(t, rel);
    }
    if (t.length > 72) longTitles++;
  }

  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
  if (!descMatch || !descMatch[1].trim()) {
    errors.push(`[${rel}] Missing or empty meta description`);
  }

  // 3. JSON-LD validation
  const ldMatches = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
  if (!ldMatches.length && rel !== "about.html") {
    warnings.push(`[${rel}] No JSON-LD found`);
  }
  for (const m of ldMatches) {
    try {
      JSON.parse(m[1]);
      jsonLdCount++;
    } catch (err) {
      errors.push(`[${rel}] Invalid JSON-LD: ${err.message}`);
    }
  }

  // 4. Strict CSP check (no inline executable scripts, no inline on* handlers, no inline styles)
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

  // 5. Hreflang collection
  const hlMatches = [...html.matchAll(/<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"/gi)];
  if (hlMatches.length && canMatch) {
    const map = new Map();
    for (const m of hlMatches) map.set(m[1], m[2]);
    hreflangMap.set(canMatch[1], map);
  }

  // 6. Internal link integrity check
  const hrefMatches = [...html.matchAll(/\bhref="(\/[^"]*)"/g)];
  for (const m of hrefMatches) {
    const raw = m[1].replace(/&amp;/g, "&");
    totalInternalLinks++;
    if (!urlToLocalExists(raw)) {
      errors.push(`[${rel}] Broken internal link: ${raw}`);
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

console.log(`Validated ${htmlFiles.length} HTML files, ${sitemapUrls.size} sitemap URLs, ${jsonLdCount} JSON-LD blocks, ${totalInternalLinks} internal links, ${hreflangMap.size} hreflang pages.`);
console.log(`Titles > 72 chars: ${longTitles}`);
if (warnings.length) {
  console.log(`\nWarnings (${warnings.length}):`);
  warnings.slice(0, 20).forEach((w) => console.log("  WARN:", w));
}
if (errors.length) {
  console.error(`\nERRORS (${errors.length}):`);
  errors.slice(0, 40).forEach((e) => console.error("  ERR:", e));
  process.exit(1);
}
console.log("ALL SEO, LINK, HREFLANG, JSON-LD & CSP CHECKS PASSED!");
