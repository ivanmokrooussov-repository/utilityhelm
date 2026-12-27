#!/usr/bin/env node
/**
 * Submit UtilityHelm sitemap URLs to IndexNow.
 *
 * This script is documented for the site owner. Do not run it from CI unless
 * you intend to notify IndexNow. The IndexNow key file must already be live at
 * https://utility.helmhubtools.com/124490f06e19182b89a084390bee1214.txt
 *
 * Usage:
 *   node scripts/submit-indexnow.mjs
 *
 * The script reads dist/sitemap-0.xml when that file exists, otherwise it
 * fetches the live sitemap. It POSTs to https://api.indexnow.org/indexnow.
 */
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const host = "utility.helmhubtools.com";
const key = "124490f06e19182b89a084390bee1214";
const keyLocation = `https://${host}/${key}.txt`;
const endpoint = "https://api.indexnow.org/indexnow";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const localSitemap = join(root, "dist", "sitemap-0.xml");

function urlsFromSitemap(xml) {
  return [...xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map((match) => match[1].trim());
}

async function loadUrls() {
  if (existsSync(localSitemap)) return urlsFromSitemap(readFileSync(localSitemap, "utf8"));
  const response = await fetch(`https://${host}/sitemap-0.xml`);
  if (!response.ok) throw new Error(`Could not read the sitemap (${response.status}).`);
  return urlsFromSitemap(await response.text());
}

const urlList = await loadUrls();
if (urlList.length === 0) throw new Error("The sitemap contained no URLs.");

const response = await fetch(endpoint, {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key, keyLocation, urlList }),
});

console.log(`IndexNow responded ${response.status} for ${urlList.length} URLs.`);
if (!response.ok) {
  console.error(await response.text());
  process.exit(1);
}
