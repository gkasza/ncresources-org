#!/usr/bin/env node
/**
 * Submit all URLs in sitemap.xml to IndexNow (Bing, DuckDuckGo, Yahoo, Copilot, ChatGPT Search).
 * Run after deploying changes: `node scripts/ping-indexnow.mjs`
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const HOST = "nc-resources.org";
const KEY = "c7b4e9f2a1d840639e5f1a82d4c6b309";
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;

const xml = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
const urlList = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  }),
});

const text = await res.text();
console.log(`IndexNow status: ${res.status} ${res.statusText} (${urlList.length} URLs submitted)`);
if (text) console.log(text);
if (!res.ok) process.exit(1);
