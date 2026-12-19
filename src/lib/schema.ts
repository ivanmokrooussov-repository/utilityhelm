import { siteName, siteUrl } from "../config.ts";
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

export function toolStructuredData(tool: Tool, answer: ToolAnswer, groupName: string): Record<string, unknown>[] {
  const url = `${siteUrl}/tools/${tool.slug}/`;
  return [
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
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: answer.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
        { "@type": "ListItem", position: 2, name: groupName, item: `${siteUrl}/groups/${tool.group}/` },
        { "@type": "ListItem", position: 3, name: tool.name, item: url },
      ],
    },
  ];
}

export function articleStructuredData(page: {
  title: string;
  verdict: string;
  url: string;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: page.title,
    description: page.verdict,
    datePublished: "2026-12-19",
    dateModified: "2026-12-19",
    author: { "@type": "Organization", name: siteName, url: `${siteUrl}/` },
    publisher: { "@type": "Organization", name: siteName, url: `${siteUrl}/` },
    mainEntityOfPage: page.url,
  };
}
