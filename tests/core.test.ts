import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { affiliateLinks, visitLink } from "../src/config.ts";
import { modelById } from "../src/data/models.ts";
import { explainCron, nextRuns, parseCron } from "../src/lib/cron.ts";
import { parsePublicHost } from "../src/lib/hosts.ts";
import { parseHeaderDump } from "../src/lib/httpparse.ts";
import { parseSpf } from "../src/lib/mail.ts";
import { quote } from "../src/lib/pricing.ts";
import { decidePath, parseRobots } from "../src/lib/robots.ts";
import { renderInlineLinks } from "../src/lib/format.ts";
import { countText } from "../src/lib/text.ts";

describe("affiliate links", () => {
  it("keeps the approved Namecheap and NordPass URLs exact", () => {
    assert.equal(affiliateLinks.namecheap, "https://namecheap.pxf.io/c/8332463/1632743/5618");
    assert.equal(affiliateLinks.nordpass, "https://go.nordpass.io/aff_c?offer_id=488&aff_id=162936&url_id=9356");
    const namecheap = visitLink("namecheap");
    const nordpass = visitLink("nordpass");
    assert.equal(namecheap?.href, "https://namecheap.pxf.io/c/8332463/1632743/5618");
    assert.equal(nordpass?.href, "https://go.nordpass.io/aff_c?offer_id=488&aff_id=162936&url_id=9356");
    assert.equal(namecheap?.rel, "sponsored noopener");
    assert.equal(nordpass?.rel, "sponsored noopener");
    assert.equal(namecheap?.label, "Namecheap");
    assert.equal(nordpass?.label, "NordPass");
  });

  it("renders no visit link for a null slot", () => {
    assert.equal(affiliateLinks["dns-lookup"], null);
    assert.equal(affiliateLinks["password-generator"], null);
    assert.equal(visitLink("dns-lookup"), null);
    assert.equal(visitLink("password-generator"), null);
  });
});

describe("prices", () => {
  it("prices short-context GPT-6 Luna tokens", () => {
    const model = modelById.get("gpt-6-luna");
    assert.ok(model);
    const result = quote(model, { input: 100_000, output: 100_000, cached: 0 });
    assert.equal(result.long, false);
    assert.ok(Math.abs(result.total - 0.06) < 1e-12);
  });

  it("uses the long rate for the whole Luna request above 272k input", () => {
    const model = modelById.get("gpt-6-luna");
    assert.ok(model);
    const result = quote(model, { input: 300_000, output: 1_000, cached: 0 });
    assert.equal(result.long, true);
    assert.equal(result.inputRate, 0.2);
    assert.equal(result.outputRate, 0.75);
  });

  it("bills cached Luna tokens at the cached rate", () => {
    const model = modelById.get("gpt-6-luna");
    assert.ok(model);
    const result = quote(model, { input: 100_000, output: 0, cached: 50_000 });
    assert.equal(result.long, false);
    assert.equal(result.total, 0.0055);
  });

  it("uses Haiku's higher rate above 100k input tokens", () => {
    const model = modelById.get("claude-haiku-5-5");
    assert.ok(model);
    const result = quote(model, { input: 150_000, output: 0, cached: 0 });
    assert.equal(result.long, true);
    assert.equal(result.inputRate, 0.5);
  });
});

describe("cron", () => {
  it("finds the next Monday 09:00 after Saturday 5 December 2026 noon", () => {
    const expr = parseCron("0 9 * * 1");
    const [next] = nextRuns(expr, new Date(2026, 11, 5, 12, 0, 30), 1);
    assert.equal(next.getFullYear(), 2026);
    assert.equal(next.getMonth(), 11);
    assert.equal(next.getDate(), 7);
    assert.equal(next.getHours(), 9);
    assert.equal(next.getMinutes(), 0);
    assert.ok(explainCron(expr).some((line) => line.includes("Monday")));
  });

  it("rejects a six-field expression", () => {
    assert.throws(() => parseCron("0 0 9 * * 1"), /five fields/);
  });

  it("expands @daily", () => {
    const expr = parseCron("@daily");
    assert.equal(expr.raw, "0 0 * * *");
  });
});

describe("robots", () => {
  it("lets the longer allow rule win", () => {
    const file = parseRobots("User-agent: *\nDisallow: /private\nAllow: /private/ok\nSitemap: https://utility.helmhubtools.com/sitemap-index.xml\n");
    assert.equal(decidePath(file, "/private/secret", "*").allowed, false);
    assert.equal(decidePath(file, "/private/ok", "*").allowed, true);
    assert.equal(file.sitemaps[0], "https://utility.helmhubtools.com/sitemap-index.xml");
  });
});

describe("headers and mail", () => {
  it("splits redirect hops", () => {
    const parsed = parseHeaderDump("HTTP/1.1 301 Moved\nLocation: https://utility.helmhubtools.com/\n\nHTTP/1.1 200 OK\nContent-Type: text/html\n");
    assert.equal(parsed.error, null);
    assert.equal(parsed.hops.length, 2);
    assert.equal(parsed.hops[0].code, 301);
    assert.equal(parsed.hops[1].code, 200);
  });

  it("counts SPF lookup mechanisms and does not count ip4", () => {
    const view = parseSpf("v=spf1 include:_spf.google.com ip4:1.2.3.4 -all");
    assert.equal(view.lookups, 1);
    assert.equal(view.all, "-all");
  });
});

describe("text and hosts", () => {
  it("counts characters and both estimates", () => {
    const counts = countText("hello");
    assert.equal(counts.characters, 5);
    assert.equal(counts.words, 1);
    assert.equal(counts.estimateCharsOver4, 2);
    assert.equal(counts.estimateClaude, 2);
  });

  it("reduces a URL to its hostname and blocks loopback", () => {
    assert.equal(parsePublicHost("https://Cloudflare.com/path"), "cloudflare.com");
    assert.throws(() => parsePublicHost("http://127.0.0.1"), /public hostname/);
  });

  it("turns a markdown https link into an escaped anchor", () => {
    const html = renderInlineLinks(
      'See [Gemini price change in January 2027](https://ai.helmhubtools.com/guides/gemini-price-change-january-2027/).',
    );
    assert.equal(
      html,
      'See <a href="https://ai.helmhubtools.com/guides/gemini-price-change-january-2027/" rel="noopener" target="_blank">Gemini price change in January 2027</a>.',
    );
    assert.equal(renderInlineLinks("1 < 2"), "1 &lt; 2");
  });
});
