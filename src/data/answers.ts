export type ToolFaq = { question: string; answer: string };

export type ToolAnswer = {
  slug: string;
  /** Two or three sentences shown beside the tool. Also the WebApplication description. */
  answer: string;
  exampleIntro: string;
  example: string;
  faqs: ToolFaq[];
};

const local = "It runs in your browser, and nothing you type or choose is uploaded.";

export const answers: ToolAnswer[] = [
  {
    slug: "dns-lookup",
    answer:
      "The DNS lookup asks Cloudflare or Google DNS-over-HTTPS for the public records of a hostname you enter. It shows the status, the records, the TTL, and the authenticated-data flag that resolver returned. It does not read your router's cache, and it does not invent records the response left out.",
    exampleIntro: "A lookup is a hostname, a record type, and a resolver. The page sends only those, then prints the answer section it got back.",
    example: `Hostname: example.com
Type: A
Resolver: Cloudflare

Sent to cloudflare-dns.com: the name example.com and type A.
Status 0 means NOERROR. Status 3 means NXDOMAIN at that resolver.
An empty answer with NOERROR means the name exists and this type has no records.
The page lists only the records in the response, each with its TTL and the AD flag.`,
    faqs: [
      {
        question: "Does a missing A record mean the website is down?",
        answer: "No. An empty answer or NXDOMAIN describes what that resolver returned for that type. It is not an uptime check.",
      },
      {
        question: "What does the AD flag mean?",
        answer: "AD means that resolver says it authenticated the answer with DNSSEC. A missing flag is not, by itself, proof that the zone is unsigned.",
      },
      {
        question: "What is sent when I choose both resolvers?",
        answer: "The hostname and record type are sent once to Cloudflare and once to Google. Each answer is shown as that resolver returned it.",
      },
      {
        question: "Can I look up a URL?",
        answer: "Yes. A URL is reduced to its hostname before the query. The path is not queried.",
      },
    ],
  },
  {
    slug: "rdap-lookup",
    answer:
      "The WHOIS and RDAP lookup reads the registration record the domain registry publishes. It asks IANA's bootstrap file which registry server to use, then requests that server and lists the dates, status, name servers, and entity names the JSON actually contains. Redacted contacts stay redacted, and a registry that blocks the browser is reported as an error.",
    exampleIntro: "Enter a domain, not a URL path. The page does not fill in a record when the registry does not answer.",
    example: `Domain: example.com

First request: data.iana.org, to find the registry RDAP URL for .com.
Second request: that registry's RDAP URL, for example.com.
The page copies registration, expiration, and last-changed dates from the RDAP events.
The raw JSON from the registry is shown under the summary.`,
    faqs: [
      {
        question: "Why are the contact fields empty?",
        answer: "Registries and privacy services often redact contacts in RDAP. The page does not replace a redacted field with a guess.",
      },
      {
        question: "Is the expiration date from my registrar account?",
        answer: "No. Expiration is the registry event date in the RDAP response, not a reminder from a registrar login.",
      },
      {
        question: "What if the registry does not allow a browser request?",
        answer: "Some registries omit the CORS header a browser needs. The page says so and does not invent a record.",
      },
      {
        question: "Is this the old WHOIS text dump?",
        answer: "No. RDAP is the current registration-data protocol. The record is often thinner than an old WHOIS dump because contacts are redacted.",
      },
    ],
  },
  {
    slug: "email-auth",
    answer:
      "The email authentication checker reads SPF and DMARC from DNS, and DKIM TXT records for the selectors you name. SPF is the TXT record that starts with v=spf1, and DMARC is the TXT record at _dmarc. A missing record is reported as missing, and p=none still counts as a published policy.",
    exampleIntro: "Use the domain that sends the mail. The sample below is how the page reads tags, not a live result for example.com.",
    example: `Domain: example.com
Resolver: Cloudflare
DKIM selector: s1

SPF query: TXT at example.com, kept when it starts with v=spf1.
DMARC query: TXT at _dmarc.example.com.
A record v=DMARC1; p=none; rua=mailto:dmarc@example.com is a published policy of none.
DKIM query: TXT at s1._domainkey.example.com.
The page counts include, a, mx, ptr, exists, and redirect in SPF. It does not follow those includes.`,
    faqs: [
      {
        question: "Does p=none mean DMARC is missing?",
        answer: "No. p=none is a published record that asks receivers to deliver mail and still send reports. Only a missing record, or a lookup that failed, is reported as missing.",
      },
      {
        question: "Can this prove a domain has no DKIM?",
        answer: "No. The selector is chosen by the sender. The page can only show the selector names you asked about, including the optional common names.",
      },
      {
        question: "Does the SPF lookup count include the nested lookups?",
        answer: "No. It counts mechanisms on the record it fetched. It does not follow include or redirect, so a nested chain over the limit of 10 will not be fully counted.",
      },
      {
        question: "Does this send a test email?",
        answer: "No. It only reads DNS. It does not deliver mail or read DMARC aggregate reports.",
      },
    ],
  },
  {
    slug: "tls-certificate",
    answer:
      "The certificate tool shows the TLS certificate that the networkcalc lookup receives when it connects to a hostname on port 443. Your browser does not open that socket. Days remaining are calculated on this device from the dates in the response and your clock.",
    exampleIntro: "Enter a public hostname. If networkcalc returns an error or no certificate, that text is the result.",
    example: `Hostname: example.com

Sent to networkcalc.com: the hostname.
Shown from its response: subject, issuer, validity dates, names, serial, and fingerprint.
Days remaining: the not-after date minus your clock, calculated here.
One response is one certificate. It is not a test of every server behind a load balancer.`,
    faqs: [
      {
        question: "Is this a grade of the TLS setup?",
        answer: "No. It shows the certificate fields networkcalc reported. It does not score ciphers or configuration.",
      },
      {
        question: "Why can't the page read the certificate itself?",
        answer: "A web page cannot complete a TLS handshake to an arbitrary host and inspect the certificate. Browsers hide that from scripts.",
      },
      {
        question: "What happens if the host does not complete a handshake?",
        answer: "The error text from the lookup is shown. The page does not invent dates or a fingerprint.",
      },
      {
        question: "Whose clock is used for days remaining?",
        answer: "Yours. The validity dates come from the response, and the subtraction runs on this device.",
      },
    ],
  },
  {
    slug: "http-headers",
    answer:
      "The header checker shows the status lines, redirect hops, and response headers that the HackerTarget header API returns for a URL. Each status block in that text is one hop. A short list then says whether six common security headers were present on the final hop.",
    exampleIntro: "Paste a public http or https URL. The page does not add hops the service left out of its text.",
    example: `URL: https://example.com/

Sent to api.hackertarget.com: that URL.
A response with two status blocks is shown as two hops, for example 301 and then 200, with the headers of each block.
Security-header lines are a presence check on the final block only.
An error string from the API is shown as the error. It is not treated as proof that the site is down.`,
    faqs: [
      {
        question: "Does a missing security header mean the site is unsafe?",
        answer: "No. Absence means that header was not in the final block the API returned. The list is not a score.",
      },
      {
        question: "Are all redirects included?",
        answer: "Only the status blocks included in the HackerTarget text are shown. Hops it does not include are not added.",
      },
      {
        question: "What if the free API is over its quota?",
        answer: "The error string is shown. The same text is not treated as proof that the site is down.",
      },
      {
        question: "Does UtilityHelm request the URL from its own server?",
        answer: "No. Your browser sends the URL to api.hackertarget.com, and that service requests it.",
      },
    ],
  },
  {
    slug: "dnssec-caa",
    answer:
      "The DNSSEC and CAA checker reads DS, DNSKEY, and CAA records from Cloudflare or Google DNS-over-HTTPS, and it shows the authenticated-data flag. Empty answers stay empty. It is not an uptime check.",
    exampleIntro: "Enter the domain. The page requests three record types and prints whatever came back for each.",
    example: `Domain: example.com
Resolver: Cloudflare

Three queries: DS, DNSKEY, and CAA for example.com.
A DS record is what the parent publishes for DNSSEC. No DS means this resolver did not return one.
A DNSKEY is a key the zone publishes. The AD flag means the resolver says it validated that answer.
No CAA record means this lookup did not find a CAA policy.`,
    faqs: [
      {
        question: "Does no DS record prove the zone is unsigned?",
        answer: "No. It means this resolver did not return a DS record. The page does not turn that into a signature verdict.",
      },
      {
        question: "What does an empty CAA answer mean?",
        answer: "This lookup did not find a CAA policy. Certificate authorities treat a confirmed absence of CAA as no CAA restriction.",
      },
      {
        question: "Why is there no 'is the site down' button?",
        answer: "A browser cannot honestly say a site is down for everyone. A failed fetch can be CORS, a blocker, or your network.",
      },
      {
        question: "Which resolver is queried?",
        answer: "The one you pick, Cloudflare or Google. The hostname is sent once per record type.",
      },
    ],
  },
  {
    slug: "link-preview",
    answer:
      "The link preview checker fetches a page's HTML through a public download service and reads the title, description, and Open Graph or Twitter tags in that HTML. Scripts on the other site do not run, so tags filled in by JavaScript after load are not included. Missing tags are listed as missing.",
    exampleIntro: "Enter a public page URL. The card uses the tags that were in the HTML, not a screenshot.",
    example: `Page URL: https://example.com/

Sent to api.allorigins.win: that URL. The service downloads the HTML and may cache it for a few minutes.
Read in this browser: title, meta description, og:* and twitter:* tags.
A relative image URL is resolved against the final URL the fetch service reports.
The page does not call a social network and does not predict how Facebook or X will crop the card.`,
    faqs: [
      {
        question: "Why might the card differ from the live page?",
        answer: "Only the server's HTML is read. Tags that a script adds after the page loads are not in that HTML.",
      },
      {
        question: "Does this ask Facebook or X for the card?",
        answer: "No. It does not call a social network, and it does not tell you how those sites will crop the image.",
      },
      {
        question: "Are images loaded from the other site?",
        answer: "An https image URL is loaded by your browser so you can see it. The tag values themselves are read from the downloaded HTML.",
      },
      {
        question: "What is sent?",
        answer: "The page URL is sent to api.allorigins.win. Tag parsing then happens in your browser.",
      },
    ],
  },
  {
    slug: "meta-tags",
    answer:
      "The meta tag generator builds a title, description, canonical link, and Open Graph and Twitter tags from the fields you type. Quotes are escaped so they do not break an attribute. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "The generator copies your fields into tags. It does not check them against a live site.",
    example: `Title: Example
Description: A short page
Canonical URL: https://example.com/
Image URL: https://example.com/cover.png

The HTML includes a title element, a meta description, a canonical link, and og: and twitter: tags for the same title, description, URL, and image.
Open Graph and Twitter tags are both included because some parsers read only one set.
Refreshing the page clears the form.`,
    faqs: [
      {
        question: "Will a quote in the title break the tag?",
        answer: "No. The generator escapes text you type so a quote does not break the attribute.",
      },
      {
        question: "Why are Open Graph and Twitter tags both present?",
        answer: "Some parsers read only one set. The generator duplicates them on purpose.",
      },
      {
        question: "Does this check my live page?",
        answer: "No. It builds HTML from what you type. Use the link preview checker to read tags from a public URL.",
      },
      {
        question: "Is the HTML stored?",
        answer: "No. Nothing is stored. Refreshing the page clears the form.",
      },
    ],
  },
  {
    slug: "snippet-preview",
    answer:
      "The snippet preview shows a title, URL, and description in a search-result shape and counts the characters as you type. Titles around 50 to 60 characters and descriptions around 140 to 160 often fit on a phone, and search engines still rewrite both. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "Type the title and description you might publish. Switch the width to see wrapping in a narrower column.",
    example: `Title: 58 characters, inside the 50 to 60 guide
URL: https://example.com/tools
Description: 150 characters, inside the 140 to 160 guide
Width: narrow

The preview updates as you type.
The purple title and green URL are a familiar layout. They are not a search engine's interface and not a ranking prediction.`,
    faqs: [
      {
        question: "Will Google use this title and description?",
        answer: "Not necessarily. Google and other engines rewrite both, and they change the width. The character counts are a guide, not a fixed cutoff.",
      },
      {
        question: "Does a short title rank better?",
        answer: "This page does not say that. It only shows wrapping and character counts.",
      },
      {
        question: "What is the narrow column for?",
        answer: "It shows the same text in a narrower measure so you can see wrapping. It is not a particular phone model.",
      },
      {
        question: "Does the preview leave this page?",
        answer: "No. It updates as you type and stays in the browser.",
      },
    ],
  },
  {
    slug: "robots-sitemap",
    answer:
      "The robots and sitemap checker tests a path against robots rules, and it can list loc entries from a sitemap. Pasted text is parsed only on this page. In URL mode the file address is sent to a download service, and a missing file is reported as a fetch error rather than treated as allow-all.",
    exampleIntro: "This pasted file matches the rule the page uses: the longest matching path wins, and Allow wins a tie.",
    example: `Robots text:
User-agent: *
Disallow: /private
Allow: /private/ok

Path: /private/ok
User-agent: *

Decision: allowed, because /private/ok is longer than /private and it is an Allow.
Path /private/secret is disallowed by /private.
A Disallow with an empty value does not block the site.`,
    faqs: [
      {
        question: "Which rule wins when Allow and Disallow both match?",
        answer: "The longest matching path wins. When the lengths are equal, Allow wins. That is the rule Google documents, and other crawlers can disagree.",
      },
      {
        question: "Does a failed fetch mean the site allows everything?",
        answer: "No. A missing robots.txt is reported as a fetch error, because the page did not see the file.",
      },
      {
        question: "Are large sitemaps complete?",
        answer: "Very large files may be truncated by the fetch service. The page shows the text that came back and the count of loc values in that text.",
      },
      {
        question: "Is the path test sent anywhere?",
        answer: "No. The path test stays in the browser. Only URL mode sends the robots.txt or sitemap address to api.allorigins.win.",
      },
    ],
  },
  {
    slug: "json-ld",
    answer:
      "The structured data generator builds JSON-LD for a website, organization, article, FAQ, or breadcrumb list from the fields you fill in. Empty optional fields are left out, and a missing required field stops the generator. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "A WebSite script needs a name and an absolute URL. The page checks that the JSON parses. It does not submit the script to a search engine.",
    example: `Type: WebSite
Name: Example
URL: https://example.com/
Description: A short site

The script is a JSON-LD object with @context https://schema.org and @type WebSite.
A date must look like YYYY-MM-DD. A URL must be absolute.
The page does not invent a logo, an author, or a rating.
Valid JSON-LD is not a promise of a rich result.`,
    faqs: [
      {
        question: "Which types can it build?",
        answer: "WebSite, Organization, Article, FAQPage, and BreadcrumbList. Those are schema.org types search engines commonly read.",
      },
      {
        question: "Will this guarantee a rich result?",
        answer: "No. Eligibility depends on the rest of the page and on the search engine.",
      },
      {
        question: "What if I leave the logo blank?",
        answer: "Empty optional fields are omitted. The generator does not invent a logo, an author, or a rating.",
      },
      {
        question: "How are dates checked?",
        answer: "A date must look like YYYY-MM-DD. Any other shape stops the generator with a message.",
      },
    ],
  },
  {
    slug: "word-counter",
    answer:
      "The word counter counts words, characters, and sentences in text you paste, and it can count a keyword as a case-insensitive substring. Words are split on whitespace, and reading time uses 200 words per minute as a convention. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "Paste a short sentence. The keyword count does not stem words and does not double-count overlaps.",
    example: `Text: Hello world.
Keyword: world

Words: 2
Characters: 12
Sentences: 1
Keyword: 1
Reading time uses 200 words per minute, so two words are a fraction of a minute.
A hyphenated word counts as one word.`,
    faqs: [
      {
        question: "How is a word counted?",
        answer: "Words are split on whitespace. A hyphenated word counts as one.",
      },
      {
        question: "Why can the sentence count look high?",
        answer: "Sentences are split on a period, question mark, or exclamation mark, so abbreviations can inflate the count.",
      },
      {
        question: "Is the keyword count a search-engine count?",
        answer: "No. It is a case-insensitive substring count. Overlapping copies are not double-counted, and words are not stemmed.",
      },
      {
        question: "Is the text sent to a keyword service?",
        answer: "No. The text stays on the page.",
      },
    ],
  },
  {
    slug: "api-cost",
    answer:
      "The API cost calculator estimates a text bill from token counts you supply and the Standard or paid-tier rates stored for the model you pick. The page does not call a provider to tokenize or to price a live request. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "This example uses the Standard short-context rates stored for GPT-6 Luna. Batch, Fast, and cache writes are not added.",
    example: `Model: GPT-6 Luna
Input tokens: 100000
Output tokens: 100000
Cached input tokens: 0

Stored short-context rates: 0.10 USD per million input tokens and 0.50 USD per million output tokens.
Input line: 0.01 USD. Output line: 0.05 USD. Total: 0.06 USD.
The rate card on the page shows the day those figures were checked and the provider page they came from.
Above 272000 input tokens, the stored long-context rates apply to the whole request.`,
    faqs: [
      {
        question: "Does this call the model's API?",
        answer: "No. You type the token counts. The page multiplies them by the rates stored in the site data.",
      },
      {
        question: "Are batch or fast prices included?",
        answer: "No. The total uses the Standard or paid text rate. Batch, Flex, Fast, regional uplifts, and cache writes are not added.",
      },
      {
        question: "How are cached tokens billed?",
        answer: "Cached tokens use the cached-input rate, and the rest of the input uses the normal input rate. Cached tokens cannot exceed input tokens.",
      },
      {
        question: "Why might a Google bill be higher than the output line?",
        answer: "Google output prices include thinking tokens. If you only have the visible answer length, the output line will be short of the real bill.",
      },
    ],
  },
  {
    slug: "model-prices",
    answer:
      "The model price table compares input, cached-input, and output rates and the published context windows stored for each model. Every row links to the provider page the number came from and shows the day it was checked. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "Read a row before you use the number. The three price columns are the short-context or base rate, not a long-context or later calendar rate.",
    example: `Each row shows:
- provider and API id
- input, cached input, and output in USD per 1,000,000 tokens
- context window, and max output when one is stored
- a note when the price changes above a token threshold or on a calendar date
- the price source, the context source, and the checked date

A deprecated model stays in the table when a price is still stored, and it is labelled deprecated.
Sorting a column reorders these stored rows. It does not fetch new prices.`,
    faqs: [
      {
        question: "Are these reseller prices or my account's discount?",
        answer: "No. They are list prices for text tokens on the provider's own API, copied on the date in the table.",
      },
      {
        question: "Do the three columns include long-context prices?",
        answer: "No. Long-context and later calendar rates are in the note, not in the three columns.",
      },
      {
        question: "Does the context window mean my prompt will fit?",
        answer: "No. It is the published limit stored for that model. Use the context-window checker to compare token counts you enter.",
      },
      {
        question: "What if a provider changes a price?",
        answer: "The figure here stays as stored until someone checks the provider page and updates the data file. The row shows the day it was checked.",
      },
    ],
  },
  {
    slug: "token-counter",
    answer:
      "The token counter counts characters, bytes, and words exactly, then shows two labelled token estimates: characters divided by 4, and characters divided by 2 and a half. Neither figure is a provider tokenizer. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "The word hello is short enough to check both estimates by hand. Neither estimate is a provider tokenizer.",
    example: `Text: hello

Characters: 5
Words: 1
Characters divided by 4, rounded up: 2
Characters divided by 2.5, rounded up: 2

The divide-by-4 figure is a rough English rule of thumb used on this site.
The divide-by-2.5 figure is a second labelled estimate used on this site. Anthropic's token counting page says the current Claude tokenizer produces approximately 30 percent more tokens than earlier models.
For a bill, use the token usage the API returns.`,
    faqs: [
      {
        question: "Is this the model's tokenizer?",
        answer: "No. Both figures are labelled estimates. Punctuation, code, and languages other than English move the real count.",
      },
      {
        question: "Which estimate is the Claude one?",
        answer: "Characters divided by 2.5 and rounded up. That is a site estimate, not a provider tokenizer. Anthropic's token counting page says the current Claude tokenizer produces approximately 30 percent more tokens than earlier models.",
      },
      {
        question: "Are the character and word counts estimates too?",
        answer: "No. Characters, UTF-8 bytes, and words are exact for the text in the box. Only the two token lines are estimates.",
      },
      {
        question: "Should I use this number on an invoice?",
        answer: "No. For a bill, use the token usage the API returns.",
      },
    ],
  },
  {
    slug: "context-window",
    answer:
      "The context window checker compares token counts you enter with the context window and max output stored for a model. It uses those published figures and does not invent a combined rule the provider did not state. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "Pick the model, then type counts from a tokenizer or an API response. This sample uses the limits stored for GPT-6 Luna.",
    example: `Model: GPT-6 Luna
Stored context window: 1050000 tokens
Stored max input: not published separately on the GPT-6 Luna model page
Stored max output: 128000 tokens
Input you enter: 10000
Output you enter: 500

Both numbers are under the stored limits, so the page reports that they fit those limits.
The page compares input with the context window, and with a published maximum input only when the model page lists one. Output is compared with the stored max output.
It does not call the provider.`,
    faqs: [
      {
        question: "Where do the limits come from?",
        answer: "From the model table on this site, which records the provider page and the day it was checked. The checker does not fetch a new limit when you press Compare.",
      },
      {
        question: "Which models add input and output together?",
        answer: "Gemini 4 Carbon and Gemini 4 Neon publish one window for input and output together, so those two counts are also summed. Gemini 3.8 Flash publishes separate input and output limits.",
      },
      {
        question: "Does Claude's max output come out of the context window automatically?",
        answer: "The checker compares your numbers with the stored 1000000-token context window and the stored 128000-token max output as separate figures. It does not assume extra headroom.",
      },
      {
        question: "Can I paste a prompt instead of a token count?",
        answer: "This page wants counts you already have. The prompt length estimator is the tool that starts from pasted text.",
      },
    ],
  },
  {
    slug: "prompt-length",
    answer:
      "The prompt length estimator compares both token estimates of pasted text with a model's published context window. If the larger estimate is under the window, the text is likely to fit, and if the smaller estimate is over the window, it does not fit. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "hello world is 11 characters, so the two estimates disagree. That gap is the uncertain band.",
    example: `Text: hello world
Characters: 11
Divide by 4 and round up: 3
Divide by 2.5 and round up: 5

If both 3 and 5 are under the stored window, the text is likely to fit that window.
The page subtracts nothing for a system prompt, an image, a file, or tool definitions you did not paste.
When the two estimates disagree, check with the provider's tokenizer before you rely on it.`,
    faqs: [
      {
        question: "What if one estimate fits and the other does not?",
        answer: "The page leaves that case uncertain on purpose. The estimates are not the model's tokenizer.",
      },
      {
        question: "Does the estimate reserve room for the answer?",
        answer: "No. Output you still plan to generate also needs room. The page only estimates the text in the box.",
      },
      {
        question: "Are images and files included?",
        answer: "No. If they are not in the box, they are not in the estimate.",
      },
      {
        question: "Which estimates are used?",
        answer: "The same two as the token counter: characters divided by 4, and characters divided by 2.5, both rounded up.",
      },
    ],
  },
  {
    slug: "my-ip",
    answer:
      "What's my IP asks a public IP service which address it sees, then shows the location fields that service returns. The request runs when you press the button. If that service does not answer, the page asks a second service for the address only and does not invent a city.",
    exampleIntro: "Press the button on your own connection. A VPN or carrier-grade NAT can make the address differ from the one on your router.",
    example: `Button: Show the IP ipwho.is sees

Shown from ipwho.is, when it answers: IP address, country, region, city, network, and time zone.
The city is an estimate from the network address, not GPS.
If ipwho.is does not answer: the page asks api.ipify.org for the IP address only, and it leaves the city blank rather than guessing one.`,
    faqs: [
      {
        question: "Is the city my GPS location?",
        answer: "No. Treat the city as an estimate from the network address. This page does not add a more precise location.",
      },
      {
        question: "Why might the address differ from my router?",
        answer: "ipwho.is sees the public address of the connection that reached it. A VPN, a mobile carrier, or carrier-grade NAT can change that address.",
      },
      {
        question: "Does the lookup run as soon as I open the page?",
        answer: "No. It runs when you press the button.",
      },
      {
        question: "Does UtilityHelm set a cookie for this lookup?",
        answer: "No. UtilityHelm sets no cookie for this lookup.",
      },
    ],
  },
  {
    slug: "password-generator",
    answer:
      "The password generator draws each character from the browser's cryptographic random source, using the sets you tick, and it shows the entropy of that set. The figure is the length times the base-2 log of the set size. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "Defaults tick lowercase, uppercase, digits, symbols, and at least one character from each set. The page does not store the password.",
    example: `Length: 16
Sets: lowercase, uppercase, digits, and symbols
Ambiguous characters: included, unless you tick exclude
Rule: at least one character from each selected set

The entropy line is 16 times the base-2 log of the combined set size.
That figure holds when every character is chosen independently. The at-least-one rule makes the real entropy a little lower, and the page says so.
Math.random is not used. If the browser has no crypto.getRandomValues, the tool stops.`,
    faqs: [
      {
        question: "Is Math.random used?",
        answer: "No. Each character comes from crypto.getRandomValues. If that function is missing, the tool stops.",
      },
      {
        question: "Why is the real entropy a little lower than the figure?",
        answer: "The figure assumes every character is chosen independently and uniformly. The optional rule that forces one character from each set makes the real entropy a little lower.",
      },
      {
        question: "What happens if I exclude ambiguous characters?",
        answer: "Characters such as 0, O, o, 1, l, and I are left out. The set is smaller, and the entropy figure uses the smaller set.",
      },
      {
        question: "Does this page save the password?",
        answer: "No. Copy it into a password manager. Refreshing or closing the tab drops it.",
      },
    ],
  },
  {
    slug: "password-check",
    answer:
      "The breach check estimates entropy on this page and asks Have I Been Pwned whether the hash prefix appears in breached passwords. The password is hashed with SHA-1 in your browser, and only the first five characters of that hash are sent. The password itself is not sent.",
    exampleIntro: "Type a password only if you accept the prefix lookup. A count of zero is not a recommendation to keep using it.",
    example: `The password stays in the form until you clear it.
The browser computes SHA-1, then sends only the first five hex characters to api.pwnedpasswords.com.
The page searches the range response locally for the rest of the hash.
A count is the number Have I Been Pwned published for that hash.
A count of zero means that hash was not in the range response. It does not mean the password is a good one.`,
    faqs: [
      {
        question: "Is the password sent to Have I Been Pwned?",
        answer: "No. Only the first five characters of the SHA-1 hash are sent. The rest of the hash is compared on this page.",
      },
      {
        question: "Does a zero count mean the password is safe?",
        answer: "No. It means that hash was not in the range response. It does not cover breaches Have I Been Pwned has not loaded, and it is not a strength verdict.",
      },
      {
        question: "What does a high count mean?",
        answer: "That exact password has been seen the number of times Have I Been Pwned published. Do not keep using it.",
      },
      {
        question: "Why might a cookie appear?",
        answer: "Cloudflare, which fronts api.pwnedpasswords.com, may set a cookie on its own domain. This site does not read that cookie.",
      },
    ],
  },
  {
    slug: "browser-privacy",
    answer:
      "The browser privacy check lists values this page can already read, such as the user agent, languages, time zone, and screen size. The WebRTC and canvas steps run only after you press their buttons, and no STUN server is configured. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "Open the page and read the list. It is a reminder of what a script can see, not a tracker score.",
    example: `Filled when the page loads, and not sent:
user agent, languages, time zone, screen size, CPU count, and the Do Not Track or Global Privacy Control flags.

WebRTC button: host candidates only. No STUN server is set, so the test does not ask a relay for your public IP.
A .local name means the browser hid the numeric address in this test.
Canvas button: a short hash of a small drawing, computed here, and not sent.`,
    faqs: [
      {
        question: "Is this a tracker score?",
        answer: "No. It lists values a script on a page can read. It does not rank your browser.",
      },
      {
        question: "Does the WebRTC test reveal my public IP?",
        answer: "No STUN server is configured, so the test does not ask a relay for your public IP. It can still show a local network address, unless the browser substitutes an mDNS name.",
      },
      {
        question: "When is the canvas hash computed?",
        answer: "Only after you press the button. Opening the page does not compute it.",
      },
      {
        question: "Are these values sent to UtilityHelm?",
        answer: "No. The page displays them and does not send them.",
      },
    ],
  },
  {
    slug: "json-formatter",
    answer:
      "The JSON formatter parses text you paste and pretty-prints it with two-space indentation, minifies it to one line, or shows the parser error if the text is not JSON. Sorting object keys is optional and changes only the order. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "Paste the input and press Format. Tick Sort object keys for the second result. Minify writes the same value on one line.",
    example: `Input
{"b":1,"a":[true,null]}

Formatted
{
  "b": 1,
  "a": [
    true,
    null
  ]
}

Formatted with keys sorted
{
  "a": [
    true,
    null
  ],
  "b": 1
}

Minified
{"b":1,"a":[true,null]}

Invalid input
{"b":1,}
The parser rejects the trailing comma. The page shows the engine error and does not invent a repaired document.`,
    faqs: [
      {
        question: "Does it accept trailing commas or comments?",
        answer: "No. Trailing commas, comments, and single quotes are not valid JSON, so the parser rejects them even if some editors accept them.",
      },
      {
        question: "Will every number round-trip exactly?",
        answer: "Numbers that JavaScript cannot represent exactly follow JavaScript's number rules. The page does not pretend otherwise.",
      },
      {
        question: "Does it repair broken JSON?",
        answer: "No. An error means the parser rejected the text. The message is the engine's message.",
      },
      {
        question: "Is the JSON uploaded?",
        answer: "No. The text stays in the browser.",
      },
    ],
  },
  {
    slug: "base64",
    answer:
      "The Base64 tool encodes UTF-8 text or decodes Base64, with an option for the URL-safe alphabet. Encoding uses UTF-8 bytes, and decoding rejects illegal characters instead of returning a partial string. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "Encode turns text into Base64. Decode reverses a padded string. Base64 is an encoding, not encryption.",
    example: `Encode, standard alphabet
Input: Hi
Output: SGk=

URL-safe mode uses - and _ and can decode strings that omit padding.
ASCII whitespace is ignored when decoding.
Any other illegal character produces an error rather than a partial result.`,
    faqs: [
      {
        question: "Is Base64 encryption?",
        answer: "No. Anyone can reverse it. It is an encoding.",
      },
      {
        question: "Which bytes are encoded?",
        answer: "UTF-8 bytes, not the old Latin-1 reading of the JavaScript string.",
      },
      {
        question: "What does URL-safe mode change?",
        answer: "It uses minus and underscore instead of plus and slash, and it can decode strings that omit padding.",
      },
      {
        question: "Why might a large paste still succeed?",
        answer: "Large pastes are handled in chunks so the browser's btoa limit is not the first failure.",
      },
    ],
  },
  {
    slug: "url-codec",
    answer:
      "The URL tool encodes with encodeURIComponent or encodeURI, and it decodes percent-encoding with decodeURIComponent. encodeURIComponent escapes characters that would break a query value, while encodeURI leaves URL separators alone. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "The same text takes two different encodings. A plus sign is not treated as a space.",
    example: `Text: a b/c

encodeURIComponent: a%20b%2Fc
encodeURI: a%20b/c

Spaces become %20, not +.
Decode uses decodeURIComponent and reports a URIError instead of a broken string.
Encoding an already encoded string encodes the percent signs again.`,
    faqs: [
      {
        question: "Why is a space %20 and not a plus sign?",
        answer: "encodeURIComponent uses %20. A form body that uses + for spaces will not round-trip. Decode treats + as a plus sign.",
      },
      {
        question: "When should I use encodeURI instead?",
        answer: "Use encodeURI when you want URL separators such as the slash left alone. Use encodeURIComponent for a query value.",
      },
      {
        question: "What happens if I encode twice?",
        answer: "The percent signs are encoded. Decode once and look at the result before encoding again.",
      },
      {
        question: "What does a bad escape show?",
        answer: "A URIError. The page does not return a broken string in its place.",
      },
    ],
  },
  {
    slug: "unix-time",
    answer:
      "The Unix time converter turns a timestamp into UTC and local time, and it turns a local date into a timestamp. You choose seconds or milliseconds, and a 13-digit number is only flagged as looking like milliseconds. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "Zero seconds is the Unix epoch in UTC. Local labels use your browser's time zone.",
    example: `Timestamp: 0
Unit: seconds

UTC: 1970-01-01 00:00:00Z
Local: that same moment in your browser's time zone.

A 13-digit number is flagged as looking like milliseconds, and the unit you picked is still what gets used.
The date field is interpreted in your local time zone, then shown as a Unix timestamp and as UTC.
Invalid dates and out-of-range numbers produce an error instead of a rolled-over date.`,
    faqs: [
      {
        question: "Are leap seconds included?",
        answer: "No. Unix time here is seconds or milliseconds since 1970-01-01 00:00:00 UTC, excluding leap seconds, which is what JavaScript's Date uses.",
      },
      {
        question: "What if I pick seconds for a 13-digit number?",
        answer: "The page flags that it looks like milliseconds, then uses the unit you chose. It does not switch units on its own.",
      },
      {
        question: "Which time zone is the date field?",
        answer: "Your local time zone. UTC labels end in Z.",
      },
      {
        question: "Where does the current time come from?",
        answer: "Your clock, shown when the page reads it.",
      },
    ],
  },
  {
    slug: "regex-tester",
    answer:
      "The regex tester runs a JavaScript regular expression against text in your browser, adds the global flag, and lists every match. A search that is still running after about a second is stopped. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "This is the browser's RegExp, not Python or PCRE. An invalid pattern is a syntax error, not zero matches.",
    example: `Pattern: cat
Text: catalog cat
Flags: none ticked, and the global flag is added by the tool

Matches: the cat at the start of catalog, then the later cat.
An invalid pattern shows the syntax error.
Input longer than about 100000 characters is refused so a bad pattern cannot lock the page.`,
    faqs: [
      {
        question: "Is this Python or PCRE?",
        answer: "No. It is JavaScript regular expressions, as implemented in your browser. Lookaround, Unicode, and empty-match rules differ in Python, PCRE, and RE2.",
      },
      {
        question: "Why was the search stopped?",
        answer: "A search still running after about a second is stopped. That usually means a pattern that backtracks badly.",
      },
      {
        question: "Does an invalid pattern mean no matches?",
        answer: "No. An invalid pattern shows the syntax error. It is not treated as zero matches.",
      },
      {
        question: "Is there a length limit?",
        answer: "Yes. Keep pastes under about 100000 characters. Longer input is refused.",
      },
    ],
  },
  {
    slug: "uuid-generator",
    answer:
      "The UUID generator creates version-4 UUIDs with the browser UUID function, up to 20 at a time. They are random, not time-ordered, and not a hash of anything you type. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "Each press creates new values. The sample shows the shape, not a UUID the page will repeat.",
    example: `Count: 1

A version-4 UUID has 8-4-4-4-12 hex characters, with a 4 in the version position, for example 550e8400-e29b-41d4-a716-446655440000.
The variant is the one crypto.randomUUID produces.
There is no Math.random fallback. If the browser cannot generate a UUID, the tool says so.
Generating a UUID here does not register it anywhere.`,
    faqs: [
      {
        question: "Which UUID version is this?",
        answer: "Version 4, the layout crypto.randomUUID produces. It is not time-ordered and not a hash of any input.",
      },
      {
        question: "Will the same UUID appear twice?",
        answer: "Each value is newly random. The page does not store them, and it does not register them anywhere.",
      },
      {
        question: "What if the browser has no randomUUID?",
        answer: "The tool says so. It does not fall back to Math.random.",
      },
      {
        question: "How many can I make at once?",
        answer: "Up to 20.",
      },
    ],
  },
  {
    slug: "cron-explainer",
    answer:
      "The cron explainer reads a five-field expression (minute, hour, day of month, month, and day of week) and lists the next run times in your local time zone. A six-field expression with seconds is rejected. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "Names such as MON are accepted. When both the day of month and the day of week are restricted, a date matches if either field matches.",
    example: `Expression: 0 9 * * 1

Minute: 0
Hour: 9
Day of month: any
Month: any
Day of week: Monday

@daily is another way to write 0 0 * * *.
A question mark is read as any.
The next eight runs are calculated from your clock, in local time, and also shown in UTC.`,
    faqs: [
      {
        question: "Can I paste a six-field expression with seconds?",
        answer: "No. A six-field expression is rejected rather than silently dropping a field.",
      },
      {
        question: "What if both the day of month and the day of week are set?",
        answer: "A date matches if either field matches. That is the usual cron behavior.",
      },
      {
        question: "What does @daily mean?",
        answer: "It expands to 0 0 * * *, which is midnight every day.",
      },
      {
        question: "Which list is authoritative?",
        answer: "The run list. The prose describes the same set. The search looks ahead for up to a year.",
      },
    ],
  },
  {
    slug: "qr-code",
    answer:
      "The QR tool draws a code from the text you type and downloads it as a PNG that should scan back to that same text. Very long text can exceed the error-correction level you picked. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "The download includes the quiet margin drawn around the modules. No shortening service is used.",
    example: `Text: https://utility.helmhubtools.com/
Error correction: M

The canvas is drawn in the browser at 320 pixels with a margin of 2 modules.
Higher error correction survives more damage and fits less text.
If the text does not fit, the library error is shown.
The PNG is not uploaded to a tracking redirect.`,
    faqs: [
      {
        question: "What should a scanner return?",
        answer: "Exactly the text you entered, when the code fits the level you picked.",
      },
      {
        question: "What is the difference between L, M, Q, and H?",
        answer: "They are error-correction levels. Higher levels survive more damage and fit less text. M is the default.",
      },
      {
        question: "Is the image sent to a short-link service?",
        answer: "No. The code is drawn here, and the download is a normal PNG.",
      },
      {
        question: "Why did a long string fail?",
        answer: "It exceeded the capacity of the level you picked. The library error is shown.",
      },
    ],
  },
  {
    slug: "image-compressor",
    answer:
      "The image compressor resizes a picture and re-encodes it with the canvas on this device. The longest side you set is a maximum, so a smaller image is not enlarged. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "PNG output is lossless, so the quality number is not used for PNG. JPEG and WebP use the quality you set.",
    example: `File: a 4000 by 2000 image
Longest side: 1600
Format: WebP
Quality: 0.8

Scale: 1600 divided by 4000, which is 0.4.
Result size: 1600 by 800.
The original file stays on this device.
GIF animation is not preserved, because the canvas has a single frame.
If the browser cannot decode the file, or cannot encode the format you picked, the message says that.`,
    faqs: [
      {
        question: "Does the quality slider affect PNG?",
        answer: "No. PNG output is lossless, so the quality number is not used. Use JPEG or WebP for a smaller lossy file.",
      },
      {
        question: "Will an animated GIF stay animated?",
        answer: "No. The canvas has a single frame, so animation is not preserved.",
      },
      {
        question: "Will a small image be enlarged?",
        answer: "No. The longest side is a maximum. The scale never goes above 1.",
      },
      {
        question: "Is the original file uploaded?",
        answer: "No. Decoding, resizing, and encoding happen on this device.",
      },
    ],
  },
  {
    slug: "favicon-generator",
    answer:
      "The favicon generator draws a letter mark, or scales an image you choose, into the common PNG sizes, and it can save a letter mark as SVG. The files are created on this device. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "A letter mark is redrawn at each size. A photograph is scaled with smoothing. The site still needs a link tag after you upload the file yourself.",
    example: `Letters: U
Background: #0b1f33
Foreground: #5eead4

PNG sizes: 16, 32, 48, 180, 192, and 512 pixels.
Letter marks can also be saved as an SVG.
Those sizes cover a browser tab, an apple-touch style icon, and a larger PNG.
Nothing is posted to an icon host.`,
    faqs: [
      {
        question: "Which sizes are created?",
        answer: "16, 32, 48, 180, 192, and 512 pixels.",
      },
      {
        question: "Does the page install the icon on my site?",
        answer: "No. You download the files and add a link tag on your site that points at the file you host.",
      },
      {
        question: "How is a photo handled?",
        answer: "It keeps its own pixels and is scaled into each size with smoothing. Letter marks are drawn at each size so the corners stay sharp.",
      },
      {
        question: "Can I get an SVG?",
        answer: "Yes, for a letter mark. Uploaded photographs are exported as the PNGs.",
      },
    ],
  },
  {
    slug: "social-image",
    answer:
      "The social image maker draws a 1200 by 630 PNG with the title and subtitle you type. Networks still crop, and they will not use the image until it is hosted at a public URL. It runs in your browser, and nothing you type or choose is uploaded.",
    exampleIntro: "The defaults are a black background and an orange accent. The wordmark is optional text, not a check that a network will accept the card.",
    example: `Title: UtilityHelm
Subtitle: Free browser tools
Background: #000000
Accent: #ff962e
Wordmark: on

Canvas: 1200 by 630 pixels.
Download the PNG, put it on your site, and point og:image at that public file.
The title is drawn here and is not sent anywhere.`,
    faqs: [
      {
        question: "What size is the image?",
        answer: "1200 by 630 pixels, a common Open Graph size. Networks still crop.",
      },
      {
        question: "Will a social network use it automatically?",
        answer: "No. The image has to be hosted at a public URL, and og:image has to point at that file.",
      },
      {
        question: "What is the wordmark?",
        answer: "Optional text drawn on the card. It is not a check that the card meets a network's current rules.",
      },
      {
        question: "Is the title sent anywhere?",
        answer: "No. The picture is made with canvas on this page.",
      },
    ],
  },
];

export const answerBySlug = new Map(answers.map((answer) => [answer.slug, answer]));
