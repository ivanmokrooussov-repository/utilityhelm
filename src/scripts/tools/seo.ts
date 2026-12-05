import { escapeHtml } from "../../lib/format";
import { parsePublicUrl } from "../../lib/hosts";
import { fetchPublic, readJson } from "../../lib/net";
import { decidePath, parseRobots, summarizeSitemap } from "../../lib/robots";
import { countText, keywordStats } from "../../lib/text";
import { field, formOf, outOf, renderResult, rows } from "../ui";

export function mount(root: HTMLElement): void {
  const slug = root.dataset.tool;
  const form = formOf(root);
  const out = outOf(root);
  if (slug === "meta-tags" || slug === "snippet-preview" || slug === "word-counter") {
    const draw = () => {
      out.innerHTML = slug === "meta-tags" ? metaTags(form) : slug === "snippet-preview" ? snippet(form) : words(form);
    };
    form.addEventListener("input", draw);
    form.addEventListener("submit", (event) => event.preventDefault());
    draw();
    return;
  }
  if (slug === "json-ld") syncKinds(form);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const button = event.submitter instanceof HTMLButtonElement ? event.submitter : form.querySelector("button");
    if (slug === "link-preview") void renderResult(out, button, () => preview(form));
    if (slug === "robots-sitemap") void renderResult(out, button, () => robots(form));
    if (slug === "json-ld") void renderResult(out, button, async () => jsonLd(form));
  });
  if (slug === "json-ld") {
    form.querySelector("select")?.addEventListener("change", () => syncKinds(form));
  }
}

async function pull(target: string): Promise<{ text: string; finalUrl: string; code: number }> {
  let last: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await pullOnce(target);
    } catch (error) {
      last = error;
      const message = error instanceof Error ? error.message : "";
      if (attempt === 1 || !/408|429|502|503|504/.test(message)) throw error;
    }
  }
  throw last instanceof Error ? last : new Error("The fetch service did not return text.");
}

async function pullOnce(target: string): Promise<{ text: string; finalUrl: string; code: number }> {
  const response = await fetchPublic(`https://api.allorigins.win/get?url=${encodeURIComponent(target)}`);
  if (response.status === 408) throw new Error("The fetch service timed out (HTTP 408). Try the URL again.");
  const data = await readJson<{ contents?: unknown; status?: { url?: string; http_code?: number } }>(response);
  if (typeof data.contents !== "string") throw new Error("The fetch service did not return text.");
  if (data.contents.length > 1_500_000) throw new Error(`The response is ${data.contents.length.toLocaleString("en-US")} characters, which is too large to parse here.`);
  const code = data.status?.http_code ?? 0;
  if (code >= 400) throw new Error(`The fetch service reported HTTP ${code} for that URL.`);
  return { text: data.contents, finalUrl: data.status?.url || target, code };
}

async function preview(form: HTMLFormElement): Promise<string> {
  const page = parsePublicUrl(field(form, "url"));
  let pulled: { text: string; finalUrl: string; code: number };
  try {
    pulled = await pull(page.toString());
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("The fetch service did not return a response this browser could read. Try the URL again. No tags were invented.");
    }
    throw error;
  }
  const doc = new DOMParser().parseFromString(pulled.text, "text/html");
  const metas = [...doc.querySelectorAll("meta")];
  const content = (attr: string, key: string) => {
    const found = metas.find((meta) => (meta.getAttribute(attr) || "").toLowerCase() === key);
    return found?.getAttribute("content")?.trim() ?? "";
  };
  const title = doc.querySelector("title")?.textContent?.trim() ?? "";
  const description = content("name", "description");
  const og = {
    title: content("property", "og:title"),
    description: content("property", "og:description"),
    image: content("property", "og:image"),
    url: content("property", "og:url"),
    type: content("property", "og:type"),
    site: content("property", "og:site_name"),
  };
  const twitter = {
    card: content("name", "twitter:card"),
    title: content("name", "twitter:title"),
    description: content("name", "twitter:description"),
    image: content("name", "twitter:image"),
  };
  const cardTitle = og.title || twitter.title || title || "(no title in the HTML)";
  const cardDesc = og.description || twitter.description || description || "(no description in the HTML)";
  const image = absoluteUrl(og.image || twitter.image, pulled.finalUrl);
  const imageHtml = image && image.protocol === "https:" ? `<p><img class="preview-img" alt="" src="${escapeHtml(image.href)}" /></p>` : "";
  const lines: [string, string][] = [
    ["Final URL", escapeHtml(pulled.finalUrl)],
    ["HTTP status from the fetch service", pulled.code ? String(pulled.code) : "not reported"],
    ["title", escapeHtml(title || "missing")],
    ["meta description", escapeHtml(description || "missing")],
    ["og:title", escapeHtml(og.title || "missing")],
    ["og:description", escapeHtml(og.description || "missing")],
    ["og:image", escapeHtml(og.image || "missing")],
    ["og:url", escapeHtml(og.url || "missing")],
    ["og:type", escapeHtml(og.type || "missing")],
    ["og:site_name", escapeHtml(og.site || "missing")],
    ["twitter:card", escapeHtml(twitter.card || "missing")],
    ["twitter:title", escapeHtml(twitter.title || "missing")],
    ["twitter:description", escapeHtml(twitter.description || "missing")],
    ["twitter:image", escapeHtml(twitter.image || "missing")],
  ];
  return `<article class="snippet"><p class="snip-url">${escapeHtml(og.url || pulled.finalUrl)}</p><h3 class="snip-title">${escapeHtml(cardTitle)}</h3><p class="snip-desc">${escapeHtml(cardDesc)}</p></article>${imageHtml}${rows(lines)}<p class="small">Tags added by JavaScript after the page loads are not in this HTML.</p>`;
}

function absoluteUrl(value: string, base: string): URL | null {
  if (!value) return null;
  try {
    return new URL(value, base);
  } catch {
    return null;
  }
}

function metaTags(form: HTMLFormElement): string {
  const title = field(form, "title").trim();
  const description = field(form, "description").trim();
  const url = field(form, "url").trim();
  const image = field(form, "image").trim();
  const site = field(form, "site").trim();
  const card = field(form, "card") || "summary_large_image";
  const lines = [
    title ? `<title>${escapeText(title)}</title>` : "",
    description ? `<meta name="description" content="${escapeAttr(description)}" />` : "",
    url ? `<link rel="canonical" href="${escapeAttr(url)}" />` : "",
    title ? `<meta property="og:title" content="${escapeAttr(title)}" />` : "",
    description ? `<meta property="og:description" content="${escapeAttr(description)}" />` : "",
    url ? `<meta property="og:url" content="${escapeAttr(url)}" />` : "",
    `<meta property="og:type" content="website" />`,
    site ? `<meta property="og:site_name" content="${escapeAttr(site)}" />` : "",
    image ? `<meta property="og:image" content="${escapeAttr(image)}" />` : "",
    `<meta name="twitter:card" content="${escapeAttr(card)}" />`,
    title ? `<meta name="twitter:title" content="${escapeAttr(title)}" />` : "",
    description ? `<meta name="twitter:description" content="${escapeAttr(description)}" />` : "",
    image ? `<meta name="twitter:image" content="${escapeAttr(image)}" />` : "",
  ].filter(Boolean);
  const html = lines.join("\n");
  return `<p class="small">${lines.length} tags. Empty fields are omitted, except og:type and twitter:card.</p><pre class="record" data-meta>${escapeHtml(html)}</pre><p><button type="button" data-copy="[data-meta]">Copy tags</button></p>`;
}

function snippet(form: HTMLFormElement): string {
  const title = field(form, "title").trim();
  const url = field(form, "url").trim();
  const description = field(form, "description").trim();
  const width = [...form.querySelectorAll<HTMLInputElement>('input[name="width"]')].find((input) => input.checked)?.value;
  const titleCount = [...title].length;
  const descCount = [...description].length;
  return `<article class="snippet${width === "narrow" ? " narrow" : ""}"><p class="snip-url">${escapeHtml(url || "No URL yet")}</p><h3 class="snip-title">${escapeHtml(title || "No title yet")}</h3><p class="snip-desc">${escapeHtml(description || "No description yet")}</p></article>
    <p class="small">Title ${titleCount} characters. Description ${descCount} characters. Search engines do not use a fixed cutoff. Titles around 50–60 characters and descriptions around 140–160 characters often fit on a phone, and they are often rewritten.</p>`;
}

function words(form: HTMLFormElement): string {
  const text = field(form, "text");
  const counts = countText(text);
  const keyword = field(form, "keyword");
  const stats = keywordStats(text, keyword);
  const minutes = counts.words / 200;
  const reading = counts.words === 0 ? "No words yet." : minutes < 1 ? "Under a minute at 200 words per minute." : `${minutes.toFixed(1)} minutes at 200 words per minute.`;
  const density = keyword.trim() && stats.words > 0 ? `${stats.occurrences.toLocaleString("en-US")} occurrence${stats.occurrences === 1 ? "" : "s"}. That is ${((stats.occurrences / stats.words) * 100).toFixed(2)} occurrences per 100 words, counting the phrase as a case-insensitive substring.` : "Add a keyword to count it.";
  return rows([
    ["Words", counts.words.toLocaleString("en-US")],
    ["Characters", counts.characters.toLocaleString("en-US")],
    ["Characters without spaces", counts.charactersNoSpaces.toLocaleString("en-US")],
    ["Sentences (approximate)", counts.sentences.toLocaleString("en-US")],
    ["Reading time", escapeHtml(reading)],
    ["Keyword", escapeHtml(density)],
  ]);
}

async function robots(form: HTMLFormElement): Promise<string> {
  const mode = field(form, "mode") || "url";
  let text = field(form, "robots");
  let source = "Pasted text.";
  if (mode === "url") {
    const input = parsePublicUrl(field(form, "url"));
    const robotsUrl = input.pathname.toLowerCase().endsWith("/robots.txt") || input.pathname.toLowerCase().endsWith("robots.txt")
      ? input
      : new URL("/robots.txt", input.origin);
    const pulled = await pull(robotsUrl.toString());
    text = pulled.text;
    source = `Fetched ${pulled.finalUrl} (HTTP ${pulled.code || "status not reported"}).`;
  } else if (!text.trim()) {
    throw new Error("Paste a robots.txt file, or switch to URL mode.");
  }
  const file = parseRobots(text);
  const decision = decidePath(file, field(form, "path") || "/", field(form, "agent") || "*");
  const decisionText = decision.kind === "default"
    ? `No matching Allow or Disallow rule. Path is allowed under the group for ${escapeHtml(decision.agent)}.`
    : `${decision.allowed ? "Allowed" : "Disallowed"} by <code>${escapeHtml(decision.matched)}</code> in the group for ${escapeHtml(decision.agent)}.`;
  let sitemapHtml = "<p>No sitemap URL was fetched.</p>";
  const sitemapInput = field(form, "sitemap").trim();
  const sitemapTarget = sitemapInput || (mode === "url" ? file.sitemaps[0] : "");
  if (sitemapTarget) {
    try {
      const pulled = await pull(parsePublicUrl(sitemapTarget).toString());
      const summary = summarizeSitemap(pulled.text);
      const sample = summary.locs.slice(0, 20).map((loc) => `<li class="mono">${escapeHtml(loc)}</li>`).join("");
      sitemapHtml = `<p>${escapeHtml(summary.kind)} with ${summary.total.toLocaleString("en-US")} loc values. Showing ${Math.min(20, summary.total)}.</p>${sample ? `<ul>${sample}</ul>` : "<p>No loc values in the text that came back.</p>"}`;
    } catch (error) {
      sitemapHtml = `<p class="err">${escapeHtml(error instanceof Error ? error.message : "The sitemap could not be fetched.")}</p>`;
    }
  }
  const groups = file.groups.map((group) => `<li>${escapeHtml(group.agents.join(", ") || "(no user-agent)")}: ${group.allow.length} allow, ${group.disallow.length} disallow</li>`).join("");
  const maps = file.sitemaps.map((item) => `<li class="mono">${escapeHtml(item)}</li>`).join("");
  return `<p>${escapeHtml(source)}</p><p>${decisionText}</p><h3>Groups</h3>${groups ? `<ul>${groups}</ul>` : "<p>No user-agent groups.</p>"}<h3>Sitemap lines</h3>${maps ? `<ul>${maps}</ul>` : "<p>No Sitemap lines.</p>"}<h3>Sitemap document</h3>${sitemapHtml}<details><summary>Robots text used</summary><pre class="record">${escapeHtml(text)}</pre></details>`;
}

function syncKinds(form: HTMLFormElement): void {
  const kind = field(form, "kind");
  form.querySelectorAll<HTMLElement>("[data-kinds]").forEach((element) => {
    element.hidden = !(element.dataset.kinds ?? "").split(" ").includes(kind);
  });
}

function jsonLd(form: HTMLFormElement): string {
  const kind = field(form, "kind");
  let data: Record<string, unknown>;
  if (kind === "WebSite" || kind === "Organization" || kind === "Article") {
    const name = field(form, "name").trim();
    const url = absoluteRequired(field(form, "url"), "URL");
    if (kind !== "Article" && !name) throw new Error("Enter a name.");
    const description = field(form, "description").trim();
    if (kind === "Article") {
      const headline = field(form, "headline").trim();
      if (!headline) throw new Error("Enter a headline.");
      const date = field(form, "date").trim();
      if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Use a date like 2026-12-05, or leave it blank.");
      data = compact({
        "@context": "https://schema.org",
        "@type": "Article",
        headline,
        description,
        datePublished: date,
        author: field(form, "author").trim() ? { "@type": "Person", name: field(form, "author").trim() } : undefined,
        mainEntityOfPage: url,
      });
    } else if (kind === "Organization") {
      const logo = field(form, "logo").trim();
      const sameAs = field(form, "sameAs").trim();
      data = compact({
        "@context": "https://schema.org",
        "@type": "Organization",
        name,
        url,
        description,
        logo: logo ? absoluteRequired(logo, "Logo URL") : undefined,
        sameAs: sameAs ? absoluteRequired(sameAs, "sameAs URL") : undefined,
      });
    } else {
      data = compact({ "@context": "https://schema.org", "@type": "WebSite", name, url, description });
    }
  } else if (kind === "FAQPage") {
    const entities = [1, 2, 3].flatMap((index) => {
      const q = field(form, `q${index}`).trim();
      const a = field(form, `a${index}`).trim();
      if (!q && !a) return [];
      if (!q || !a) throw new Error(`Question ${index} needs both a question and an answer.`);
      return [{ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } }];
    });
    if (entities.length === 0) throw new Error("Enter at least one question and answer.");
    data = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: entities };
  } else {
    const items = [1, 2, 3].flatMap((index) => {
      const name = field(form, `c${index}`).trim();
      const url = field(form, `u${index}`).trim();
      if (!name && !url) return [];
      if (!name || !url) throw new Error(`Crumb ${index} needs both a name and a URL.`);
      return [{ "@type": "ListItem", position: 0, name, item: absoluteRequired(url, `Crumb ${index} URL`) }];
    });
    items.forEach((item, index) => {
      item.position = index + 1;
    });
    if (items.length === 0) throw new Error("Enter at least one breadcrumb.");
    data = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items };
  }
  const json = JSON.stringify(data, null, 2);
  JSON.parse(json);
  const script = `<script type="application/ld+json">\n${json}\n</script>`;
  return `<p>The JSON parses. This does not submit it to a search engine.</p><pre class="record" data-jsonld>${escapeHtml(script)}</pre><p><button type="button" data-copy="[data-jsonld]">Copy script</button></p>`;
}

function absoluteRequired(value: string, label: string): string {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`Enter ${label}.`);
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error(`${label} must be an absolute URL.`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error(`${label} must be http or https.`);
  return url.href;
}

function compact(record: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(record).filter(([, value]) => value !== undefined && value !== ""));
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function escapeText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;");
}
