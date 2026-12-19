import { sites } from "../config.ts";
import { tools } from "../lib/tools.ts";

export const tableChecked = "Checked December 2026";
export const guideCheckedOn = "Checked December 19, 2026.";

export type Cell = string | { label: string; href: string };

export type Guide = {
  slug: string;
  title: string;
  description: string;
  kind: "Best free" | "Alternatives" | "Versus";
  verdict: string;
  sections: { heading: string; paragraphs: string[] }[];
  columns: string[];
  rows: Cell[][];
  /** Tool pages that should link here. */
  toolSlugs: string[];
  related: { href: string; label: string }[];
};

const jsonEditor = "https://jsoneditoronline.org/";
const jsonFormatterOrg = "https://jsonformatter.org/";
const mxtoolbox = "https://mxtoolbox.com/dmarc.aspx";
const dmarcian = "https://dmarcian.com/dmarc-inspector/";
const openaiPricing = "https://developers.openai.com/api/docs/pricing";
const claudePricing = "https://platform.claude.com/docs/en/about-claude/pricing";
const geminiPricing = "https://ai.google.dev/gemini-api/docs/pricing";

const ourJson = { label: "UtilityHelm JSON formatter", href: "/tools/json-formatter/" };
const ourEmail = { label: "UtilityHelm email authentication checker", href: "/tools/email-auth/" };
const ourPrices = { label: "UtilityHelm model price comparison", href: "/tools/model-prices/" };

function browserRows(): Cell[][] {
  return tools.map((tool) => [
    { label: tool.name, href: `/tools/${tool.slug}/` },
    tool.sends === null ? "Yes. Nothing you type or choose is uploaded." : "The page runs here, then asks a public service.",
    tool.sends ?? "Nothing is sent.",
  ]);
}

const localSlugs = tools.filter((tool) => tool.sends === null).map((tool) => tool.slug);
const aiSlugs = tools.filter((tool) => tool.group === "ai").map((tool) => tool.slug);

export const guides: Guide[] = [
  {
    slug: "best-free-json-formatter",
    title: "Best free JSON formatter",
    description:
      "A short verdict on free JSON formatters, with a comparison of what each official page says about formatting, privacy, and price.",
    kind: "Best free",
    verdict:
      "For a free formatter that only parses and pretty-prints, and whose page says the text stays in the browser, use UtilityHelm. JSON Editor Online is the better fit when you also need repair, a tree editor, query, or JSON Schema, which its own page lists and UtilityHelm does not.",
    sections: [
      {
        heading: "What was compared",
        paragraphs: [
          "The question is which free page to open when you have JSON to format. This table uses UtilityHelm's own tool page and two formatter sites, read on December 19, 2026. It does not score speed or popularity.",
          "UtilityHelm pretty-prints with two-space indentation, can sort object keys, and shows the parser error when the text is not JSON. It does not repair JSON or save a document to a cloud.",
        ],
      },
      {
        heading: "How to read the table",
        paragraphs: [
          "A cell about another site is a fact from that site's page, or it is left out. JSON Editor Online says the work stays in the browser except when you save a document in the cloud. jsonformatter.org says validation happens in the browser, and that a document saved for sharing without a login is public.",
        ],
      },
    ],
    columns: ["Tool", "What the page says it does", "Where the page says the data goes", "Price the page states"],
    rows: [
      [
        ourJson,
        "Parses JSON and pretty-prints it with two-space indentation. Optional key sort. Invalid JSON shows the parser error. No repair, query, or cloud save.",
        "The tool page says the text stays in the browser.",
        "Free. No account.",
      ],
      [
        { label: "JSON Editor Online", href: jsonEditor },
        "Its page says you can view, edit, format, repair, compare, query, transform, and validate JSON, with text, tree, and table modes, JSON Schema, CSV conversion, and cloud save. The page states version 7.16.0.",
        "Its FAQ says all you do stays inside your browser, and no data is shared anywhere except when you save a document in the cloud. Public cloud documents are accessible to anyone with the document id. Private cloud documents need a subscription.",
        "The page says the tool is completely free. Without a subscription it says the site uses cookies and similar tracking.",
      ],
      [
        { label: "JSON Formatter (jsonformatter.org)", href: jsonFormatterOrg },
        "Its page says it formats and validates JSON, offers a tree view, indentation of 2, 3, or 4 spaces, file upload and download, and conversion to XML, CSV, and YAML.",
        "The page says your JSON data gets validated in the browser itself, and that the last formatted JSON is stored in the browser's local storage. It also says a document saved for sharing without login will become public.",
        "The page says free JSON formatting online.",
      ],
    ],
    toolSlugs: ["json-formatter"],
    related: [
      { href: "/guides/json-editor-online-alternatives/", label: "Alternatives to JSON Editor Online" },
      { href: "/guides/utilityhelm-vs-json-editor-online/", label: "UtilityHelm vs JSON Editor Online" },
      { href: "/tools/json-formatter/", label: "Open the UtilityHelm JSON formatter" },
    ],
  },
  {
    slug: "json-editor-online-alternatives",
    title: "Alternatives to JSON Editor Online",
    description:
      "Free alternatives to JSON Editor Online, limited to formatters whose own pages state what they do with your JSON.",
    kind: "Alternatives",
    verdict:
      "A free alternative that stays a formatter, with no cloud save, is UtilityHelm's JSON formatter. jsonformatter.org is another free formatter: its page says validation happens in the browser, and that a shared document saved without login is public. Neither one copies JSON Editor Online's tree editor, repair, or schema tools.",
    sections: [
      {
        heading: "What an alternative means here",
        paragraphs: [
          "JSON Editor Online describes itself as an editor: format, repair, compare, query, transform, validate, and optional cloud save. An alternative on this page is another free page that formats JSON, not a clone of every feature.",
          "If you need repair or JSON Schema, stay with JSON Editor Online. Its page lists those features. UtilityHelm's formatter does not.",
        ],
      },
    ],
    columns: ["Tool", "Formats JSON", "Cloud save, as the page describes it", "Price the page states"],
    rows: [
      [
        { label: "JSON Editor Online", href: jsonEditor },
        "Yes. Format is one of the features its page lists, along with repair, compare, query, and JSON Schema.",
        "Yes. The page says data is not shared except when you save a document in the cloud. Private cloud documents require a subscription.",
        "The page says it is completely free, and that the site uses cookies and tracking without a subscription.",
      ],
      [
        ourJson,
        "Yes. Two-space pretty-print, optional key sort, and a parser error when the text is not JSON.",
        "No cloud save. The page says the text stays in the browser.",
        "Free. No account.",
      ],
      [
        { label: "JSON Formatter (jsonformatter.org)", href: jsonFormatterOrg },
        "Yes. Its page also lists a tree view and conversion to XML, CSV, and YAML.",
        "The page says validation runs in the browser and that the last document is kept in local storage. Saving a share link without login makes the document public.",
        "The page says free JSON formatting online.",
      ],
    ],
    toolSlugs: ["json-formatter"],
    related: [
      { href: "/guides/best-free-json-formatter/", label: "Best free JSON formatter" },
      { href: "/guides/utilityhelm-vs-json-editor-online/", label: "UtilityHelm vs JSON Editor Online" },
      { href: sites.dataHelm, label: "DataHelm, free browser tools for CSV and JSON" },
    ],
  },
  {
    slug: "utilityhelm-vs-json-editor-online",
    title: "UtilityHelm JSON formatter vs JSON Editor Online",
    description:
      "A side-by-side of UtilityHelm's JSON formatter and JSON Editor Online, using only what each site says on its own page.",
    kind: "Versus",
    verdict:
      "Use UtilityHelm when you want a pretty-printer that says the text stays in the browser and does not offer cloud save. Use JSON Editor Online when you want the editor features its page lists: tree and table modes, repair, query, compare, and JSON Schema.",
    sections: [
      {
        heading: "The difference in one pass",
        paragraphs: [
          "Both pages describe free JSON formatting. They are not the same kind of tool. UtilityHelm is a parser and pretty-printer. JSON Editor Online's page describes an editor with extra tools and an optional cloud document.",
          "JSON Editor Online's FAQ, read on December 19, 2026, says all you do stays inside your browser, and no data is shared anywhere except when you save a document in the cloud. UtilityHelm's formatter has no save-to-cloud step.",
        ],
      },
    ],
    columns: ["Question", "UtilityHelm JSON formatter", "JSON Editor Online"],
    rows: [
      ["Pretty-print", "Yes. Two-space indentation, with optional key sort.", "Yes. Its page tells you to use the Format button or Copy formatted."],
      ["Repair, query, compare, JSON Schema", "No.", "Yes. The page lists each of those."],
      ["Where the JSON goes", "The page says the text stays in the browser.", "In the browser, except a document you save in the cloud. Public cloud documents are available to anyone with the document id."],
      ["Account", "None.", "Not required for the editor. A subscription is required for private cloud documents, and the page says the site uses cookies and tracking without one."],
      ["Price stated on the page", "Free.", "The page says it is completely free."],
    ],
    toolSlugs: ["json-formatter"],
    related: [
      { href: "/guides/best-free-json-formatter/", label: "Best free JSON formatter" },
      { href: "/tools/json-formatter/", label: "Open the UtilityHelm JSON formatter" },
      { href: jsonEditor, label: "JSON Editor Online" },
    ],
  },
  {
    slug: "free-dmarc-checker",
    title: "Free DMARC checker",
    description:
      "What a free DMARC check can show, and how UtilityHelm's email checker differs from MxToolbox and dmarcian's pages.",
    kind: "Best free",
    verdict:
      "Use UtilityHelm when you want the raw SPF, DMARC, and named DKIM TXT records, with the DNS query sent to the resolver you pick. Use the MxToolbox DMARC checker when you want the DMARC-only flags its page describes: syntax, a missing or unenforced policy, duplicate records, and reporting addresses. They answer different questions.",
    sections: [
      {
        heading: "What UtilityHelm does",
        paragraphs: [
          "The email authentication checker reads SPF and DMARC from DNS, and DKIM TXT records for the selectors you type. A policy of p=none is still a published record. The page does not send a test message and does not read rua XML reports.",
          "RecordHelm is the family's directory of email and DNS tools, including DMARC products other companies offer. This page does not copy that directory.",
        ],
      },
      {
        heading: "What was left out",
        paragraphs: [
          "Other DMARC products are not in the table when their current feature list was not read from their own page on December 19, 2026. dmarcian is included only for what its inspector page said that day, including a maintenance notice.",
        ],
      },
    ],
    columns: ["Tool", "What the page says it checks", "Account", "What it does not claim to do"],
    rows: [
      [
        ourEmail,
        "SPF TXT, DMARC TXT at _dmarc, and DKIM TXT for the selectors you name. Parsed tags, the raw TXT, and a count of SPF lookup mechanisms. Includes are not followed.",
        "None.",
        "It does not send mail, read aggregate reports, or prove that DKIM is absent for a selector you did not ask about.",
      ],
      [
        { label: "MxToolbox DMARC Record Checker", href: mxtoolbox },
        "The page says it looks up the DMARC record, shows each tag, and flags syntax errors, a missing or unenforced policy, duplicate records, and reporting addresses that will not accept reports. The page says it was last updated December 15, 2026.",
        "The page says the checker is free and needs no account.",
        "The page says collecting and reading reports over time is Delivery Center, a paid product. This checker page does not describe an SPF or DKIM lookup.",
      ],
      [
        { label: "dmarcian DMARC Inspector", href: dmarcian },
        "The page describes a diagnostic tool that inspects a domain's DMARC policy and says it will not store what you enter or use it for sales or marketing.",
        "The inspector page does not say an account is required to run a check.",
        "On December 19, 2026 the same page showed a maintenance notice, so this table does not claim the inspector completed a lookup that day.",
      ],
    ],
    toolSlugs: ["email-auth"],
    related: [
      { href: "/guides/dmarc-checker-alternatives/", label: "Alternatives to the MxToolbox DMARC checker" },
      { href: "/guides/utilityhelm-vs-mxtoolbox-dmarc/", label: "UtilityHelm vs MxToolbox DMARC" },
      { href: sites.recordHelm, label: "RecordHelm, a directory of email, DMARC, and DNS tools" },
      { href: "/tools/email-auth/", label: "Open the UtilityHelm email checker" },
    ],
  },
  {
    slug: "dmarc-checker-alternatives",
    title: "Alternatives to the MxToolbox DMARC checker",
    description:
      "Alternatives to MxToolbox's free DMARC record checker, limited to tools whose own pages were read in December 2026.",
    kind: "Alternatives",
    verdict:
      "UtilityHelm is a free alternative when you want SPF and named DKIM records in the same lookup as DMARC, not a DMARC-only syntax report. dmarcian's page describes another DMARC inspector and, on December 19, 2026, also showed a maintenance notice. Neither row claims to replace MxToolbox's reporting-address checks.",
    sections: [
      {
        heading: "Same job, different report",
        paragraphs: [
          "MxToolbox's page says its checker flags syntax, policy, duplicate records, and reporting addresses, and that ongoing report collection is a paid product. UtilityHelm does not do those four flags. It shows the DNS records and the parsed tags.",
        ],
      },
    ],
    columns: ["Tool", "DMARC record", "SPF and DKIM in the same check", "Price the page states"],
    rows: [
      [
        { label: "MxToolbox DMARC Record Checker", href: mxtoolbox },
        "Yes. The page says it looks up the TXT record at _dmarc and flags syntax, policy, duplicates, and reporting addresses.",
        "Not described on this checker page.",
        "The page says the checker is free and needs no account. Report collection over time is described as paid.",
      ],
      [
        ourEmail,
        "Yes. The TXT record at _dmarc is fetched and its tags are parsed. p=none is shown as a published policy.",
        "Yes. SPF on the domain, and DKIM for selectors you name.",
        "Free. No account.",
      ],
      [
        { label: "dmarcian DMARC Inspector", href: dmarcian },
        "The page says it inspects a domain's DMARC policy. A maintenance notice was also on the page on December 19, 2026.",
        "Not described on the inspector page read that day.",
        "The inspector is presented as a public tool. The page does not put a price on a single inspection.",
      ],
    ],
    toolSlugs: ["email-auth"],
    related: [
      { href: "/guides/free-dmarc-checker/", label: "Free DMARC checker" },
      { href: "/guides/utilityhelm-vs-mxtoolbox-dmarc/", label: "UtilityHelm vs MxToolbox DMARC" },
      { href: sites.recordHelm, label: "RecordHelm, a directory of email, DMARC, and DNS tools" },
    ],
  },
  {
    slug: "utilityhelm-vs-mxtoolbox-dmarc",
    title: "UtilityHelm email checker vs MxToolbox DMARC",
    description:
      "UtilityHelm's email authentication checker compared with the MxToolbox DMARC record checker, from each site's own description.",
    kind: "Versus",
    verdict:
      "Pick UtilityHelm to read SPF, DMARC, and the DKIM selectors you name. Pick MxToolbox's DMARC checker for the syntax, duplicate-record, and reporting-address flags its page describes. UtilityHelm does not collect rua reports, and MxToolbox's checker page does not describe an SPF or DKIM lookup.",
    sections: [
      {
        heading: "A record both tools can start from",
        paragraphs: [
          "A published record such as v=DMARC1; p=none; rua=mailto:dmarc@example.com is a policy of none, not a missing record. UtilityHelm shows that raw TXT and the parsed tags. MxToolbox's page says a policy of p=none is flagged because spoofed mail is still delivered, and that moving to quarantine or reject is a later step.",
        ],
      },
    ],
    columns: ["Question", "UtilityHelm email authentication checker", "MxToolbox DMARC Record Checker"],
    rows: [
      ["DMARC TXT at _dmarc", "Yes. Parsed tags and the raw record.", "Yes. The page says it finds the record and shows each tag."],
      ["Syntax, duplicate records, reporting addresses", "Not a separate flag list. You read the tags yourself.", "Yes. The page says it flags those."],
      ["SPF", "Yes, the TXT record that starts with v=spf1, plus a count of lookup mechanisms. Includes are not followed.", "Not described on the DMARC checker page."],
      ["DKIM", "Yes, for the selector names you type. It cannot prove other selectors are absent.", "Not described on the DMARC checker page."],
      ["Account and price", "Free. No account.", "The page says the checker is free and needs no account. It says ongoing report reading is a paid product."],
      ["Test message or rua XML", "No.", "The checker page describes a DNS lookup. It says report collection over time is Delivery Center."],
    ],
    toolSlugs: ["email-auth"],
    related: [
      { href: "/guides/free-dmarc-checker/", label: "Free DMARC checker" },
      { href: "/tools/email-auth/", label: "Open the UtilityHelm email checker" },
      { href: mxtoolbox, label: "MxToolbox DMARC Record Checker" },
    ],
  },
  {
    slug: "browser-tools-without-uploading",
    title: "Free online tools that run in the browser without uploading files",
    description:
      "Which UtilityHelm tools finish on your device, and which ones send a hostname, URL, or hash prefix to a public service.",
    kind: "Best free",
    verdict:
      "Use a UtilityHelm tool whose row says nothing is sent when the text or file has to stay on the device. The other rows name the public service and what is sent. This list is UtilityHelm's own tools, because that is the set whose behavior is stated on this site.",
    sections: [
      {
        heading: "Why this list is only UtilityHelm",
        paragraphs: [
          "A page can say a tool runs in the browser and still offer a cloud save or a share link. JSON Editor Online's FAQ says the work stays in the browser except when you save a document in the cloud. jsonformatter.org says validation happens in the browser and that a share saved without login is public. Those two are not listed as no-upload tools.",
          "Image tools on UtilityHelm decode and encode on the device. The file you choose is not posted to an icon host or a shortening service. Password generation stays on the page. The breach check is different: the password is not sent, and the first five characters of its SHA-1 hash are.",
        ],
      },
    ],
    columns: ["Tool", "Stays on this device", "What leaves the browser"],
    rows: browserRows(),
    toolSlugs: localSlugs,
    related: [
      { href: "/tools/", label: "All UtilityHelm tools" },
      { href: "/privacy/", label: "What gets sent" },
      { href: "/guides/best-free-json-formatter/", label: "Best free JSON formatter" },
    ],
  },
  {
    slug: "cheapest-llm-api",
    title: "Cheapest LLM API",
    description:
      "Standard text token rates from the OpenAI, Anthropic, and Google pricing pages, checked December 19, 2026.",
    kind: "Best free",
    verdict:
      "On the Standard text rates in this table, GPT-6 Luna (short context) and Claude Haiku 5.5 (prompts up to 100,000 tokens) are tied at 0.10 USD per million input tokens and 0.50 USD per million output tokens. That is the lowest pair listed here. It is not a ranking of every model those companies sell, and it leaves out Batch mode, which both vendors price lower.",
    sections: [
      {
        heading: "What cheapest means on this page",
        paragraphs: [
          "The rates were read on December 19, 2026 from the OpenAI API pricing page, the Claude platform pricing page, and the Gemini API pricing page. Figures are USD per 1,000,000 tokens at the Standard or paid-tier text rate. Cache writes, Fast mode, regional uplifts, and tool fees are not in the verdict.",
          "OpenAI's pricing page lists GPT-6 Luna Batch short rates at 0.05 USD input and 0.25 USD output. Anthropic's batch table lists Claude Haiku 5.5 at 0.05 USD input and 0.25 USD output per million tokens for prompts up to 100,000 tokens. Those Batch rates are lower than Standard and are not the ranking above.",
          "A Gemini free tier marked free of charge is not entered as a zero token price, because that cell does not state a token allowance. DeepSeek, xAI, and other vendors are not in the table: their pricing pages were not used for this check. UtilityHelm's own price table was copied on 2026-12-05 and does not include every model id now on those pages, such as GPT-6.1 Terra, GPT-6.3 Astra, and Gemini 3.5 Flash-Lite.",
        ],
      },
      {
        heading: "Rates that change with size or date",
        paragraphs: [
          "OpenAI's page says that above 272,000 input tokens, Long rates apply to the whole request. For GPT-6 Luna those Long rates are 0.20 USD input and 0.75 USD output. Claude Haiku 5.5 moves to 0.50 USD input and 2.50 USD output when the prompt is over 100,000 tokens. Google's page lists Gemini 3.8 Flash and Gemini 3.6 Flash at 0.75 USD input and 3.75 USD output through December 31, 2026, and at 1.50 USD input and 7.50 USD output starting January 1, 2027. Output prices on the Gemini rows include thinking tokens.",
          "Older Claude rows on the same page are higher than Haiku 5.5's short-prompt rates. Claude Haiku 4.5 is listed at 1 USD input and 5 USD output per million tokens, so it is not repeated below.",
        ],
      },
    ],
    columns: ["Model", "Standard input", "Standard output", "Scope stated on the pricing page", "Source"],
    rows: [
      ["GPT-6 Luna", "0.10", "0.50", "Short rates. Above 272,000 input tokens, Long rates are 0.20 input and 0.75 output for the whole request.", { label: "OpenAI API pricing", href: openaiPricing }],
      ["Claude Haiku 5.5", "0.10", "0.50", "Prompts up to 100,000 tokens. Over that, the page lists 0.50 input and 2.50 output.", { label: "Claude platform pricing", href: claudePricing }],
      ["Gemini 3.5 Flash-Lite", "0.30", "2.50", "Paid tier. Input is listed for text, image, video, and audio. Output includes thinking tokens. The free tier cell says free of charge.", { label: "Gemini API pricing", href: geminiPricing }],
      ["Gemini 3.8 Flash", "0.75", "3.75", "Through December 31, 2026. The page lists 1.50 input and 7.50 output starting January 1, 2027. Output includes thinking tokens.", { label: "Gemini API pricing", href: geminiPricing }],
      ["Gemini 3.6 Flash", "0.75", "3.75", "Same December 31, 2026 and January 1, 2027 split as Gemini 3.8 Flash on the pricing page.", { label: "Gemini API pricing", href: geminiPricing }],
      ["GPT-6.1 Terra", "1.00", "5.00", "Short rates. Long rates above 272,000 input tokens are 2.00 input and 7.50 output.", { label: "OpenAI API pricing", href: openaiPricing }],
      ["Gemini Helium", "1.50", "7.50", "Paid tier. The free tier cell says free of charge. Output includes thinking tokens.", { label: "Gemini API pricing", href: geminiPricing }],
      ["Gemini Hydrogen", "1.50", "7.50", "Paid tier. The free tier cell says free of charge. Output includes thinking tokens.", { label: "Gemini API pricing", href: geminiPricing }],
      ["Claude Sonnet 5.5", "2", "10", "Base rates on the model pricing table.", { label: "Claude platform pricing", href: claudePricing }],
      ["GPT-6.2 Sol", "2.00", "10.00", "Short rates. Long rates above 272,000 input tokens are 4.00 input and 15.00 output.", { label: "OpenAI API pricing", href: openaiPricing }],
      ["Gemini 4 Neon", "3.00", "15.00", "Paid tier. The page says there is no free tier. Output includes thinking tokens.", { label: "Gemini API pricing", href: geminiPricing }],
      ["Gemini 4 Carbon", "4.00", "20.00", "Paid tier. The page says there is no free tier. Output includes thinking tokens.", { label: "Gemini API pricing", href: geminiPricing }],
      ["Claude Opus 5.5", "4", "20", "Base rates on the model pricing table.", { label: "Claude platform pricing", href: claudePricing }],
      ["GPT-6.3 Astra", "8.00", "40.00", "Short rates. Long rates above 272,000 input tokens are 16.00 input and 60.00 output.", { label: "OpenAI API pricing", href: openaiPricing }],
      ["Claude Fable 5.2", "8", "40", "Base rates on the model pricing table.", { label: "Claude platform pricing", href: claudePricing }],
    ],
    toolSlugs: aiSlugs,
    related: [
      { href: "/tools/model-prices/", label: "UtilityHelm model price comparison, checked 2026-12-05" },
      { href: "/tools/api-cost/", label: "UtilityHelm API cost calculator" },
      { href: sites.aiModelReviewHub, label: "AI Model & Tool Review Hub, practical AI model comparisons" },
    ],
  },
];

export const guideBySlug = new Map(guides.map((guide) => [guide.slug, guide]));

export function guidesForTool(slug: string): Guide[] {
  return guides.filter((guide) => guide.toolSlugs.includes(slug));
}
