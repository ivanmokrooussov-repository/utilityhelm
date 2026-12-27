/**
 * Site settings the owner edits.
 *
 * Affiliate links: once a program approves a tracking URL, put it here and
 * nowhere else. A null or blank value renders no button. Tool pages, guides,
 * and the data files must not hard-code a tracking URL.
 */
export const siteName = "UtilityHelm";
export const tagline = "Free browser tools for DNS, SEO, AI costs, and everyday developer work";

/** Keep this in sync with `site` in astro.config.mjs. No trailing slash. */
export const siteUrl = "https://utility.helmhubtools.com";

export const contactUrl = "https://mokrooussov.gumroad.com";
export const contactEmail = "hello@helmhubtools.com";

/** Public source for this site. The MIT license is in the repository. */
export const githubUrl = "https://github.com/ivanmokrooussov-repository/utilityhelm";

/** Sibling sites. These are not affiliate links. */
export const sites = {
  helmHub: "https://helmhubtools.com",
  dataHelm: "https://data.helmhubtools.com",
  statusHelm: "https://status.helmhubtools.com",
  recordHelm: "https://record.helmhubtools.com",
  indexHelm: "https://index.helmhubtools.com",
  aiModelReviewHub: "https://ai.helmhubtools.com",
  privateAsync: "https://async.helmhubtools.com",
} as const;

/**
 * Profiles that already appear in this repo or on the live site.
 * There is no social account or directory listing for UtilityHelm here.
 * The publisher page is the contact link already used on About.
 */
export const sameAsLinks = [contactUrl, githubUrl] as const;

export const alternateNames = ["Utility Helm", "utility.helmhubtools.com", "UtilityHelm free browser tools"] as const;

/**
 * Earning URLs, keyed by a slot id. Tool slots stay null until a program
 * approves a link. `ai-starter-pack` is the starter pack this site was asked
 * to cross-link from the AI tools.
 */
export const affiliateLinks: Record<string, string | null> = {
  /**
   * Mangools documents the tracking link as a Mangools address with the
   * affiliate ID hash on the end: `https://mangools.com#your-affiliate-ID`
   * (Help Center, "The Mangools affiliate program"). No slash before the
   * hash, and not a `?ref=` query. Content links only — not for paid ads.
   */
  mangools: "https://mangools.com#a6b1474db6aee0897b377a64f",
  /** SE Ranking tracking link. Content links only — not for paid ads. */
  seranking: "https://seranking.com/?ga=5366844&source=link",
  /** Namecheap tracking link via Impact. Content links only — not for paid ads. */
  namecheap: "https://namecheap.pxf.io/c/8332463/1632743/5618",
  /** NordPass tracking link on Nord's affiliate network. Content links only — not for paid ads. */
  nordpass: "https://go.nordpass.io/aff_c?offer_id=488&aff_id=162936&url_id=9356",
  "dns-lookup": null,
  "rdap-lookup": null,
  "email-auth": null,
  "tls-certificate": null,
  "http-headers": null,
  "dnssec-caa": null,
  "link-preview": null,
  "meta-tags": null,
  "snippet-preview": null,
  "robots-sitemap": null,
  "json-ld": null,
  "word-counter": null,
  "api-cost": null,
  "model-prices": null,
  "token-counter": null,
  "context-window": null,
  "prompt-length": null,
  "my-ip": null,
  "password-generator": null,
  "password-check": null,
  "browser-privacy": null,
  "json-formatter": null,
  "base64": null,
  "url-codec": null,
  "unix-time": null,
  "regex-tester": null,
  "uuid-generator": null,
  "cron-explainer": null,
  "qr-code": null,
  "image-compressor": null,
  "favicon-generator": null,
  "social-image": null,
  "ai-starter-pack": "https://mokrooussov.gumroad.com/l/onkodbc",
};

export const affiliateLabels: Record<string, string> = {
  mangools: "Mangools",
  seranking: "SE Ranking",
  namecheap: "Namecheap",
  nordpass: "NordPass",
  "ai-starter-pack": "AI model starter pack ($2.99)",
};

/**
 * Outbound earning link for a slot. Visit buttons and other earning links
 * use this so the URL stays in `affiliateLinks` and the anchor is
 * `rel="sponsored noopener"`. A null or blank URL returns null and renders nothing.
 */
export function visitLink(id: string): { href: string; label: string; rel: "sponsored noopener" } | null {
  const href = affiliateLinks[id]?.trim() ?? "";
  if (!href) return null;
  return { href, label: affiliateLabels[id] ?? id, rel: "sponsored noopener" };
}

/** Neutral one-line descriptions. No prices, rankings, or performance claims. */
export const affiliateBlurbs: Record<string, string> = {
  mangools: "Beginner-friendly SEO tools, including KWFinder.",
  seranking: "All-in-one SEO platform for rank tracking and site audits.",
  namecheap: "Domain registrar for registering domain names.",
  nordpass: "Password management tool that stores passwords, passkeys, and payment details.",
};

export const affiliateDisclosure =
  "Some links are affiliate links; we may earn a commission at no cost to you. It does not change the tool results.";
