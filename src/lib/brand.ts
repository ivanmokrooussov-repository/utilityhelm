import { alternateNames, githubUrl, sameAsLinks, siteName, siteUrl, sites } from "../config.ts";
import { groups, tools } from "./tools.ts";

/** Opening sentence for the homepage and About brand block. */
export const brandLead = "UtilityHelm is a free website that offers small tools you run in a web browser.";

/** Kept separate so a reader does not confuse this site with Kubernetes Helm. */
export const brandNotHelm =
  "It is a website of free browser tools at utility.helmhubtools.com, not the Kubernetes package manager named Helm.";

export const brandPublisher = "Ivan publishes it.";

export const brandFamilyBefore = "UtilityHelm is part of the ";
export const brandFamilyLink = "Helm Hub";
export const brandFamilyAfter = " family of free websites.";

export const helmHubUrl = sites.helmHub;
export const sourceUrl = githubUrl;

export const localToolSentence = "It runs in your browser, and nothing you type or choose is uploaded.";

export function localToolCount(): number {
  return tools.filter((tool) => tool.sends === null).length;
}

export function brandOffer(): string {
  const local = localToolCount();
  const remote = tools.length - local;
  return `It offers ${tools.length} free tools in ${groups.length} groups. ${local} of those tools finish on your device. The other ${remote} name the public service they ask and what is sent.`;
}

export function brandFamilySentence(): string {
  return `${brandFamilyBefore}${brandFamilyLink}${brandFamilyAfter}`;
}

/** Plain text of the visible brand block, used as the WebSite and Organization description. */
export function brandDescription(): string {
  return `${brandLead} ${brandNotHelm} ${brandOffer()} ${brandPublisher} ${brandFamilySentence()}`;
}

export function brandGraph(): Record<string, unknown> {
  const organizationId = `${siteUrl}/#organization`;
  const description = brandDescription();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: siteName,
        alternateName: [...alternateNames],
        url: `${siteUrl}/`,
        description,
        sameAs: [...sameAsLinks],
        founder: { "@type": "Person", name: "Ivan" },
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: siteName,
        alternateName: [...alternateNames],
        url: `${siteUrl}/`,
        description,
        publisher: { "@id": organizationId },
        sameAs: [...sameAsLinks],
      },
    ],
  };
}
