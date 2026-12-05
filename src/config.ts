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
export const siteUrl = "https://utilityhelm.pages.dev";

export const contactUrl = "https://mokrooussov.gumroad.com";

/** Sibling sites. These are not affiliate links. */
export const sites = {
  indexHelm: "https://indexhelm.pages.dev",
  aiModelReviewHub: "https://ai-model-review-hub.pages.dev",
  privateAsync: "https://privateasync.pages.dev",
} as const;

/**
 * Earning URLs, keyed by a slot id. Tool slots stay null until a program
 * approves a link. `ai-starter-pack` is the starter pack this site was asked
 * to cross-link from the AI tools.
 */
export const affiliateLinks: Record<string, string | null> = {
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
  "ai-starter-pack": "AI model starter pack ($2.99)",
};

export const affiliateDisclosure =
  "A link labelled affiliate may earn UtilityHelm a commission if you buy. It does not change the tool results.";
