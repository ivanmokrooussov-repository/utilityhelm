import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { affiliateLinks, contactEmail, contactUrl, githubUrl, sameAsLinks, sites } from "../src/config.ts";
import { answers, answerBySlug } from "../src/data/answers.ts";
import { guideCheckedOn, guides, tableChecked } from "../src/data/guides.ts";
import { checkedOn, modelById, models } from "../src/data/models.ts";
import { lastmodForPath } from "../src/lib/lastmod.ts";
import { brandDescription, brandGraph, brandLead, localToolSentence } from "../src/lib/brand.ts";
import { priceDatasetCsv, priceDatasetJson } from "../src/lib/dataset.ts";
import { formatJsonText } from "../src/lib/jsonfmt.ts";
import { toolStructuredData } from "../src/lib/schema.ts";
import { groupById, tools } from "../src/lib/tools.ts";

function sentences(text: string): string[] {
  return text.split(/[.!?]+/).map((part) => part.trim()).filter(Boolean);
}

describe("brand block", () => {
  it("states what the site is, the tool count, the publisher, and the Helm Hub family", () => {
    const text = brandDescription();
    assert.match(text, new RegExp(`^${brandLead.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
    assert.match(text, /not the Kubernetes package manager named Helm/);
    assert.match(text, new RegExp(`${tools.length} free tools in`));
    assert.match(text, /Ivan publishes it/);
    assert.match(text, /part of the Helm Hub family of free websites/);
  });

  it("puts the publisher page and the GitHub repository in sameAs", () => {
    assert.deepEqual([...sameAsLinks], [contactUrl, githubUrl]);
    const graph = brandGraph();
    const encoded = JSON.stringify(graph);
    assert.equal(JSON.parse(encoded)["@graph"].length, 2);
    for (const node of graph["@graph"] as Record<string, unknown>[]) {
      assert.deepEqual(node.sameAs, [contactUrl, githubUrl]);
      assert.ok(Array.isArray(node.alternateName));
      assert.ok((node.alternateName as string[]).includes("utility.helmhubtools.com"));
    }
    assert.equal(encoded.includes("x.com"), false);
    assert.equal(encoded.includes("twitter.com"), false);
    assert.equal(encoded.includes("alternativeto"), false);
    assert.equal(encoded.includes("pages.dev"), false);
  });
});

describe("tool answer pages", () => {
  it("covers every tool with a direct answer, an example, and 3 to 5 FAQs", () => {
    assert.equal(answers.length, tools.length);
    for (const tool of tools) {
      const answer = answerBySlug.get(tool.slug);
      assert.ok(answer, tool.slug);
      const count = sentences(answer.answer).length;
      assert.ok(count >= 2 && count <= 3, `${tool.slug} has ${count} sentences: ${answer.answer}`);
      assert.ok(answer.exampleIntro.length > 20, tool.slug);
      assert.ok(answer.example.length > 20, tool.slug);
      assert.ok(answer.faqs.length >= 3 && answer.faqs.length <= 5, tool.slug);
      if (tool.sends === null) assert.ok(answer.answer.endsWith(localToolSentence), tool.slug);
      else assert.equal(answer.answer.includes("uploaded"), false, tool.slug);
      const blocks = toolStructuredData(tool, answer, groupById(tool.group)?.name ?? "Tools");
      for (const block of blocks) JSON.parse(JSON.stringify(block));
      const webApp = blocks.find((block) => block["@type"] === "WebApplication");
      const faq = blocks.find((block) => block["@type"] === "FAQPage");
      assert.equal(webApp?.description, answer.answer);
      const entities = faq?.mainEntity as { name: string; acceptedAnswer: { text: string } }[];
      assert.equal(entities.length, answer.faqs.length);
      answer.faqs.forEach((item, index) => {
        assert.equal(entities[index].name, item.question);
        assert.equal(entities[index].acceptedAnswer.text, item.answer);
      });
    }
  });
});

describe("guide pages", () => {
  it("includes best, alternatives, versus, and how-to pages with a dated table", () => {
    const kinds = new Set(guides.map((guide) => guide.kind));
    assert.ok(kinds.has("Best free"));
    assert.ok(kinds.has("Alternatives"));
    assert.ok(kinds.has("Versus"));
    assert.ok(kinds.has("How to"));
    const slugs = guides.map((guide) => guide.slug);
    for (const slug of [
      "best-free-json-formatter",
      "free-dmarc-checker",
      "browser-tools-without-uploading",
      "cheapest-llm-api",
      "format-and-validate-json",
      "count-tokens-and-context-window",
      "title-tags-and-open-graph",
    ]) {
      assert.ok(slugs.includes(slug), slug);
    }
    for (const guide of guides) {
      assert.ok(guide.verdict.length > 40, guide.slug);
      assert.equal(tableChecked, "Checked December 2026");
      assert.match(guideCheckedOn, /December 19, 2026/);
      assert.ok(guide.columns.length >= 3, guide.slug);
      assert.ok(guide.rows.length >= 2, guide.slug);
      assert.equal(guide.rows.every((row) => row.length === guide.columns.length), true, guide.slug);
    }
  });
});

describe("preserved tracking and affiliates", () => {
  it("keeps the analytics beacon, Search Console tag, and approved affiliate URLs", () => {
    const layout = readFileSync(new URL("../src/layouts/Base.astro", import.meta.url), "utf8");
    const privacy = readFileSync(new URL("../src/pages/privacy.astro", import.meta.url), "utf8");
    const footer = readFileSync(new URL("../src/components/Footer.astro", import.meta.url), "utf8");
    assert.match(layout, /google-site-verification" content="PF9Xh4hE-6ic0xql30uQrj_NSd4Xw17VSC448TwlFn8"/);
    assert.match(layout, /static\.cloudflareinsights\.com\/beacon\.min\.js/);
    assert.match(layout, /ebac226e4e354549a2a8e839ceb8573b/);
    assert.match(privacy, /This site uses Cloudflare Web Analytics, which sets no cookies and does not track you across sites/);
    assert.match(footer, /This site uses Cloudflare Web Analytics, which sets no cookies and does not track you across sites/);
    assert.equal(affiliateLinks.mangools, "https://mangools.com#a6b1474db6aee0897b377a64f");
    assert.equal(affiliateLinks.seranking, "https://seranking.com/?ga=5366844&source=link");
    assert.equal(affiliateLinks.namecheap, "https://namecheap.pxf.io/c/8332463/1632743/5618");
    assert.equal(affiliateLinks.nordpass, "https://go.nordpass.io/aff_c?offer_id=488&aff_id=162936&url_id=9356");
    assert.equal(affiliateLinks["ai-starter-pack"], "https://mokrooussov.gumroad.com/l/onkodbc");
  });

  it("links the family sites from config", () => {
    assert.equal(sites.helmHub, "https://helmhubtools.com");
    assert.equal(sites.dataHelm, "https://data.helmhubtools.com");
    assert.equal(sites.statusHelm, "https://status.helmhubtools.com");
    assert.equal(sites.recordHelm, "https://record.helmhubtools.com");
    assert.equal(sites.indexHelm, "https://index.helmhubtools.com");
    assert.equal(sites.privateAsync, "https://async.helmhubtools.com");
    assert.equal(sites.aiModelReviewHub, "https://ai.helmhubtools.com");
  });
});

describe("growth files and dataset", () => {
  it("serves the IndexNow key, llms.txt, and a pages.dev redirect", () => {
    const key = readFileSync(new URL("../public/124490f06e19182b89a084390bee1214.txt", import.meta.url), "utf8");
    assert.equal(key, "124490f06e19182b89a084390bee1214");
    const llms = readFileSync(new URL("../public/llms.txt", import.meta.url), "utf8");
    assert.match(llms, /utility\.helmhubtools\.com/);
    assert.match(llms, /json-formatter/);
    const redirects = readFileSync(new URL("../public/_redirects", import.meta.url), "utf8");
    assert.match(redirects, /utilityhelm\.pages\.dev/);
    assert.match(redirects, /utility\.helmhubtools\.com/);
  });

  it("publishes the checked price table as JSON and CSV", () => {
    assert.equal(checkedOn, "2026-12-27");
    assert.ok(models.length >= 15);
    const json = JSON.parse(priceDatasetJson()) as { checkedOn: string; models: unknown[] };
    assert.equal(json.checkedOn, "2026-12-27");
    assert.equal(json.models.length, models.length);
    const csv = priceDatasetCsv();
    assert.match(csv, /^id,provider,name,apiId,/);
    assert.match(csv, /gpt-6.3-astra/);
    const formatted = formatJsonText('{"b":1,"a":[true,null]}', { sort: true });
    assert.match(formatted.output, /"a"/);
    const mini = formatJsonText('{"b":1,"a":[true,null]}', { minify: true });
    assert.equal(mini.output, '{"b":1,"a":[true,null]}');
  });

  it("does not leave pages.dev canonicals or unfinished publishing notes in source pages", () => {
    const files = [
      "../src/config.ts",
      "../src/layouts/Base.astro",
      "../src/pages/about.astro",
      "../src/pages/privacy.astro",
      "../src/pages/index.astro",
      "../README.md",
    ];
    for (const file of files) {
      const text = readFileSync(new URL(file, import.meta.url), "utf8");
      if (file !== "../README.md") assert.equal(text.includes("utilityhelm.pages.dev"), false, file);
      else assert.match(text, /utilityhelm\.pages\.dev/);
      assert.equal(text.includes("not live until it is published"), false, file);
      assert.equal(text.includes("Publishing has not been turned on"), false, file);
    }
    const about = readFileSync(new URL("../src/pages/about.astro", import.meta.url), "utf8");
    assert.match(about, /Ivan publishes it/);
    assert.match(about, /MIT-licensed/);
    assert.match(about, /contactEmail/);
    assert.equal(contactEmail, "hello@helmhubtools.com");
  });

  it("keeps unpublished max-input values out of the model table", () => {
    assert.equal(modelById.get("gpt-6-luna")?.maxInput, null);
    assert.equal(modelById.get("gpt-6.1-terra")?.maxInput, null);
    assert.equal(modelById.get("gpt-6.3-astra")?.maxInput, 922_000);
    assert.equal(modelById.get("gpt-4.1")?.maxInput, null);
    const guide = readFileSync(new URL("../src/data/guides.ts", import.meta.url), "utf8");
    assert.equal(guide.includes("2.5 million Unicode"), false);
    assert.match(guide, /51 characters/);
    assert.equal(lastmodForPath("/guides/best-free-json-formatter/"), "2026-12-19");
    assert.equal(lastmodForPath("/guides/format-and-validate-json/"), "2026-12-27");
    assert.equal(lastmodForPath("/tools/base64/"), "2026-12-19");
    assert.equal(lastmodForPath("/tools/json-formatter/"), "2026-12-27");
    assert.match(guide, /https:\/\/ai\.helmhubtools\.com\/guides\/gemini-price-change-january-2027\//);
  });
});
