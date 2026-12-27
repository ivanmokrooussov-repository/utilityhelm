import { githubUrl, siteName, siteUrl } from "../config.ts";
import type { ToolAnswer } from "../data/answers.ts";
import type { Tool } from "./tools.ts";

const category: Record<Tool["group"], string> = {
  domain: "UtilitiesApplication",
  seo: "BusinessApplication",
  ai: "DeveloperApplication",
  privacy: "SecurityApplication",
  developer: "DeveloperApplication",
  images: "MultimediaApplication",
};

export function breadcrumbStructuredData(items: { name: string; url: string }[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function toolStructuredData(tool: Tool, answer: ToolAnswer, groupName: string): Record<string, unknown>[] {
  const url = `${siteUrl}/tools/${tool.slug}/`;
  const blocks: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: tool.name,
      url,
      description: answer.answer,
      applicationCategory: category[tool.group],
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript and a modern web browser.",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      provider: { "@type": "Organization", name: siteName, url: `${siteUrl}/` },
      license: "https://opensource.org/licenses/MIT",
      codeRepository: githubUrl,
    },
    breadcrumbStructuredData([
      { name: "Home", url: `${siteUrl}/` },
      { name: groupName, url: `${siteUrl}/groups/${tool.group}/` },
      { name: tool.name, url },
    ]),
  ];
  if (answer.faqs.length > 0) {
    blocks.splice(1, 0, {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: answer.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    });
  }
  return blocks;
}

export function articleStructuredData(page: {
  title: string;
  verdict: string;
  url: string;
  datePublished?: string;
  dateModified?: string;
}): Record<string, unknown>[] {
  const published = page.datePublished ?? "2026-12-19";
  const modified = page.dateModified ?? published;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: page.title,
      description: page.verdict,
      datePublished: published,
      dateModified: modified,
      author: { "@type": "Person", name: "Ivan" },
      publisher: { "@type": "Organization", name: siteName, url: `${siteUrl}/` },
      mainEntityOfPage: page.url,
      license: "https://opensource.org/licenses/MIT",
    },
    breadcrumbStructuredData([
      { name: "Home", url: `${siteUrl}/` },
      { name: "Guides", url: `${siteUrl}/guides/` },
      { name: page.title, url: page.url },
    ]),
  ];
}

export function datasetStructuredData(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "UtilityHelm AI API list prices",
    description:
      "Standard or paid-tier text token list prices and published context windows for selected OpenAI, Anthropic, and Google models, copied from each provider's own pages.",
    url: `${siteUrl}/data/ai-api-prices/`,
    license: "https://opensource.org/licenses/MIT",
    creator: { "@type": "Person", name: "Ivan" },
    publisher: { "@type": "Organization", name: siteName, url: `${siteUrl}/` },
    distribution: [
      {
        "@type": "DataDownload",
        encodingFormat: "application/json",
        contentUrl: `${siteUrl}/data/ai-api-prices.json`,
      },
      {
        "@type": "DataDownload",
        encodingFormat: "text/csv",
        contentUrl: `${siteUrl}/data/ai-api-prices.csv`,
      },
    ],
  };
}
