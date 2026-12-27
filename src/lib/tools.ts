export const groups = [
  {
    id: "domain",
    name: "Domain & DNS",
    blurb: "Public DNS, registration data, mail records, certificates, and response headers.",
  },
  {
    id: "seo",
    name: "SEO",
    blurb: "Previews, meta tags, structured data, robots rules, and word counts.",
  },
  {
    id: "ai",
    name: "AI",
    blurb: "API prices and context windows copied from provider pages, plus rough token estimates.",
  },
  {
    id: "privacy",
    name: "Privacy & security",
    blurb: "Your public IP, passwords, breach ranges, and what this page can see.",
  },
  {
    id: "developer",
    name: "Developer helpers",
    blurb: "JSON, Base64, URLs, time, regular expressions, UUIDs, and cron.",
  },
  {
    id: "images",
    name: "Images & sharing",
    blurb: "QR codes, resized images, favicons, and social cards. All of it stays on this device.",
  },
] as const;

export type GroupId = (typeof groups)[number]["id"];

export type Tool = {
  slug: string;
  name: string;
  group: GroupId;
  summary: string;
  steps: string[];
  paragraphs: string[];
  /** What leaves the browser. Null means the tool stays on the page. */
  sends: string | null;
};

export const tools: Tool[] = [
  {
    slug: "dns-lookup",
    name: "DNS lookup",
    group: "domain",
    summary: "Look up public DNS records through Cloudflare or Google DNS-over-HTTPS.",
    sends: "The hostname and record type are sent to Cloudflare (cloudflare-dns.com) or Google (dns.google), whichever resolver you pick. Choosing both sends the query to each of them.",
    steps: [
      "Enter a public hostname. A URL is reduced to its hostname.",
      "Pick a record type. For PTR, an IPv4 address is turned into the in-addr.arpa name and that name is what gets queried.",
      "Choose Cloudflare, Google, or both. The answers are shown as the resolver returned them, including TTL and the authenticated-data flag.",
    ],
    paragraphs: [
      "This asks a public DNS-over-HTTPS resolver for the records it has for a name. It does not query your router, and it does not prove what every resolver on earth has cached.",
      "Status 0 is NOERROR. Status 3 is NXDOMAIN, which means this resolver does not have that name. An empty answer with NOERROR means the name exists in DNS but this type has no records.",
      "The AD flag means that resolver says it authenticated the answer with DNSSEC. A missing flag is not, by itself, a statement that the zone is unsigned.",
    ],
  },
  {
    slug: "rdap-lookup",
    name: "WHOIS / RDAP lookup",
    group: "domain",
    summary: "Read a domain's registration record from the registry RDAP server listed by IANA.",
    sends: "The domain name is sent to data.iana.org to find the registry server, then to that registry's RDAP URL. Registrars and privacy services often redact contact fields.",
    steps: [
      "Enter a domain name.",
      "The page loads IANA's RDAP bootstrap and requests the matching registry server directly.",
      "Registration dates, status, name servers, and published entity names are listed. The raw JSON from the registry is included below that.",
    ],
    paragraphs: [
      "RDAP is the current registration-data protocol. It is the record the registry publishes, which is often thinner than an old WHOIS dump because contacts are redacted.",
      "Some registries do not send the CORS header a browser needs. When that happens the page says so and does not fill in a guessed record.",
      "Dates are copied from the RDAP events. Expiration is the registry's event date, not a reminder from a registrar account.",
    ],
  },
  {
    slug: "email-auth",
    name: "Email authentication checker",
    group: "domain",
    summary: "Read SPF and DMARC from DNS, and DKIM TXT records for the selectors you name.",
    sends: "The domain and any DKIM selector names are sent to the DNS resolver you choose (Cloudflare or Google).",
    steps: [
      "Enter the domain that sends the mail, not the marketing site if those differ.",
      "Add DKIM selectors if you know them. The optional list tries a few common selector names and reports which names had no TXT record.",
      "Read the parsed tags, then the raw TXT strings. A missing record is a missing record, not a pass.",
    ],
    paragraphs: [
      "SPF is a TXT record on the domain that starts with v=spf1. DMARC is a TXT record at _dmarc. The page counts SPF mechanisms that trigger extra DNS lookups (include, a, mx, ptr, exists, redirect). It does not follow those includes, so a nested SPF lookup over the limit of 10 will not be fully counted.",
      "DKIM public keys live at selector._domainkey. The selector is chosen by the sender, so a short list of common names cannot prove that DKIM is absent. It can only show the names you asked about.",
      "DMARC policy p=none still publishes a record. Only a missing record, or a record the resolver failed to return, is reported as missing.",
    ],
  },
  {
    slug: "tls-certificate",
    name: "SSL/TLS certificate info",
    group: "domain",
    summary: "Show the certificate networkcalc.com receives when it connects to a hostname on port 443.",
    sends: "The hostname is sent to networkcalc.com. That service opens the TLS connection and returns the certificate it was served. This page does not open a TLS socket itself.",
    steps: [
      "Enter a public hostname.",
      "The certificate fields come back from networkcalc: subject, issuer, validity, names, serial, and fingerprint.",
      "Days remaining are calculated on this device from the validity dates in that response and your clock.",
    ],
    paragraphs: [
      "A static page cannot complete a TLS handshake to an arbitrary host and read the certificate. Browsers hide that from scripts. The fields here are what networkcalc reports, not a handshake from your browser.",
      "The result is one certificate from one lookup. It does not test every server behind a load balancer, and it does not grade the configuration.",
      "If the service is rate limited or the host does not complete a handshake, the error text is shown and nothing is invented.",
    ],
  },
  {
    slug: "http-headers",
    name: "HTTP header and redirect checker",
    group: "domain",
    summary: "Show the status lines, redirect hops, and response headers returned by the HackerTarget header API.",
    sends: "The URL is sent to api.hackertarget.com. That service requests it and returns the header blocks it received, including redirect hops.",
    steps: [
      "Enter a public http or https URL.",
      "Each HTTP status block in the response is shown as one hop, with its headers.",
      "A short list marks whether six common security headers were present on the final hop. Absence means they were not in that response.",
    ],
    paragraphs: [
      "The hop list is parsed from the text HackerTarget returns. If the service follows a redirect, each status block it includes is shown. Hops it does not include are not added.",
      "Security-header lines are a presence check on the final block only. They are not a score and they do not mean the rest of the site is safe or unsafe.",
      "The free API has a quota. When it returns an error string, that string is shown as the error. It is not treated as proof that the site is down.",
    ],
  },
  {
    slug: "dnssec-caa",
    name: "DNSSEC and CAA checker",
    group: "domain",
    summary: "Read DS, DNSKEY, and CAA records, plus the resolver's authenticated-data flag.",
    sends: "The hostname is sent to Cloudflare or Google DNS-over-HTTPS, once per record type you ask for.",
    steps: [
      "Enter a domain.",
      "The page requests DS, DNSKEY, and CAA from the resolver you choose.",
      "Read the records and the AD flag. Empty answers are shown as empty.",
    ],
    paragraphs: [
      "This is not an uptime check. A browser cannot honestly say a site is down for everyone: a failed fetch can be CORS, a blocker, or your network, and the header API we use returns the same error text for a rejected query as it does for some names that do not resolve.",
      "A DS record is what the parent publishes for DNSSEC. No DS in the answer means this resolver did not return one. A DNSKEY is a key the zone publishes. The AD flag is the resolver saying it validated the answer.",
      "CAA records name certificate authorities allowed to issue for the name. No CAA record means this lookup did not find a CAA policy. CAs treat a confirmed absence of CAA as no CAA restriction.",
    ],
  },
  {
    slug: "link-preview",
    name: "Link preview checker",
    group: "seo",
    summary: "Fetch a page's HTML and read the title, description, and Open Graph or Twitter tags in it.",
    sends: "The URL is sent to api.allorigins.win, which downloads the HTML and returns it. Tags are read in your browser. That service may cache a response for a few minutes.",
    steps: [
      "Enter a public page URL.",
      "The HTML that comes back is parsed for title, meta description, og:* and twitter:* tags.",
      "A card shows the title, description, and image URL that were actually present. Missing tags are listed as missing.",
    ],
    paragraphs: [
      "Scripts on the other site do not run. If a page fills its tags with JavaScript after load, those tags will not be here. The card is the server's HTML, not a screenshot of the rendered page.",
      "Relative image URLs are resolved against the final URL the fetch service reports. Images are loaded by your browser only when the URL is https.",
      "This does not call a social network. It does not tell you how Facebook or X will crop the card.",
    ],
  },
  {
    slug: "meta-tags",
    name: "Meta tag generator",
    group: "seo",
    summary: "Build title, description, canonical, Open Graph, and Twitter meta tags from the fields you type.",
    sends: null,
    steps: [
      "Fill in the title, description, and URL you intend to publish.",
      "Add an image URL and site name if you want the social tags.",
      "Copy the HTML. It is generated on this page and not checked against a live site.",
    ],
    paragraphs: [
      "The generator escapes text you type so a quote in a title does not break the attribute. It does not decide whether the title is a good one.",
      "Open Graph and Twitter tags are duplicated on purpose. Some parsers read only one set.",
      "Nothing is stored. Refreshing the page clears the form.",
    ],
  },
  {
    slug: "snippet-preview",
    name: "Search snippet preview",
    group: "seo",
    summary: "Preview a title, URL, and description in a search-result shape, with character counts.",
    sends: null,
    steps: [
      "Type the title, the URL, and the description you might publish.",
      "Switch the width to see a narrower column.",
      "Use the character counts as a guide. Search engines do not publish a fixed cutoff.",
    ],
    paragraphs: [
      "Titles around 50–60 characters and descriptions around 140–160 characters often fit on a phone. Google and other engines rewrite both, and they change the width.",
      "The purple title and green URL are a familiar layout so you can see wrapping. They are not Google's interface and not a prediction of ranking.",
      "The preview updates as you type and does not leave this page.",
    ],
  },
  {
    slug: "robots-sitemap",
    name: "Robots.txt and sitemap checker",
    group: "seo",
    summary: "Fetch robots.txt or a sitemap, or paste the file, then test a path against the rules.",
    sends: "In URL mode, the robots.txt or sitemap address is sent to api.allorigins.win, which downloads the file. Pasted text is parsed only on this page. The path test never leaves the browser.",
    steps: [
      "Paste rules, or enter a site URL to fetch /robots.txt.",
      "Optionally give a sitemap URL. Otherwise the first Sitemap line in the file is fetched.",
      "Enter a path and a user-agent. The decision uses the longest matching Allow or Disallow, and Allow wins a tie.",
    ],
    paragraphs: [
      "The path test follows the rule Google documents: the most specific user-agent group, then the longest matching path, with Allow beating Disallow when the lengths are equal. Other crawlers can disagree.",
      "Sitemap support reads loc entries from a urlset or a sitemap index. Very large files may be truncated by the fetch service; the page shows what came back and the count of loc values in that text.",
      "A Disallow with an empty value does not block the site. A missing robots.txt is reported as a fetch error, not as an allow-all policy, because we did not see the file.",
    ],
  },
  {
    slug: "json-ld",
    name: "Structured data generator",
    group: "seo",
    summary: "Build JSON-LD for a website, organization, article, FAQ, or breadcrumb list.",
    sends: null,
    steps: [
      "Pick a type and fill the fields you want in the script.",
      "Empty optional fields are left out. Required fields stop the generator with a message.",
      "Copy the script tag. This checks that the JSON parses. It does not submit it to Google.",
    ],
    paragraphs: [
      "The shapes follow schema.org types that search engines commonly read: WebSite, Organization, Article, FAQPage, and BreadcrumbList.",
      "A date must look like YYYY-MM-DD. A URL must be absolute. The page does not invent a logo, author, or rating.",
      "Rich-result eligibility depends on the rest of the page and on the search engine. Valid JSON-LD is not a promise of a rich result.",
    ],
  },
  {
    slug: "word-counter",
    name: "Word and keyword counter",
    group: "seo",
    summary: "Count words, characters, sentences, and how often a keyword appears in text you paste.",
    sends: null,
    steps: [
      "Paste or type the text.",
      "Add a keyword or phrase if you want a count.",
      "Reading time uses 200 words per minute, which is a convention, not a measurement of a particular reader.",
    ],
    paragraphs: [
      "Words are split on whitespace. A hyphenated word counts as one. Sentences are split on period, question mark, and exclamation mark, so abbreviations can inflate the count.",
      "The keyword count is a case-insensitive substring count, not a stemmed search. Overlapping copies are not double-counted.",
      "The text stays in the page. It is not sent to a keyword API.",
    ],
  },
  {
    slug: "api-cost",
    name: "AI API cost calculator",
    group: "ai",
    summary: "Estimate a Standard or paid-tier text bill from token counts and the checked provider rates.",
    sends: null,
    steps: [
      "Pick a model. The rate card shows the date it was checked and the page the numbers came from.",
      "Enter input tokens, output tokens, and cached input tokens if you have them from a provider usage report.",
      "The total uses that model's Standard or paid text rate. Batch, Flex, Fast, regional uplifts, and cache writes are not added.",
    ],
    paragraphs: [
      "You supply the token counts. This page does not call an API to tokenize or to price a live request. If your prompt crossed the model's long-context threshold, the higher rate is applied to the whole request, which is what those providers' pages describe.",
      "Cached tokens are billed at the cached-input rate and the rest of the input at the normal input rate. Cached tokens cannot exceed input tokens.",
      "Google output prices include thinking tokens. If you only have the visible answer length, the output line will be short of the real bill.",
    ],
  },
  {
    slug: "model-prices",
    name: "Model price comparison",
    group: "ai",
    summary: "Compare checked input, cached-input, and output prices and the published context windows.",
    sends: null,
    steps: [
      "Read the table. Every row links to the page the price came from and the page the context window came from.",
      "Sort a column if you want the cheapest input or the largest window first.",
      "Open a row's note before you use the number in a budget. Several models change price above a token threshold or on a calendar date.",
    ],
    paragraphs: [
      "The figures are list prices for text tokens on the provider's own API, checked on the date in the table. They are not reseller prices and not a quote for your account's discounts.",
      "A deprecated model stays in the table when the provider still publishes a price, and it is labelled deprecated.",
      "Context windows are the published limits, not a measurement of how much of your prompt will fit. Use the context-window checker for that comparison.",
    ],
  },
  {
    slug: "token-counter",
    name: "Token counter",
    group: "ai",
    summary: "Count characters and words, then estimate tokens with two labelled heuristics.",
    sends: null,
    steps: [
      "Paste the text.",
      "Read the character, byte, and word counts. Those are exact for the text in the box.",
      "Read the two estimates separately. Neither one is a provider tokenizer.",
    ],
    paragraphs: [
      "One estimate divides Unicode characters by 4 and rounds up. That is a rough English rule of thumb used on this site. It is not published by a provider as their tokenizer.",
      "The other divides Unicode characters by 2.5 and rounds up. That is a second labelled estimate used on this site, not a figure published on Anthropic's models overview. Anthropic's token counting page says Claude 4.7 and later models use a newer tokenizer, and that the same text produces approximately 30 percent more tokens than on earlier models. The glossary says that on those earlier models a token represents approximately 3.5 English characters.",
      "Punctuation, code, and languages other than English move the real count. For a bill, use the token usage the API returns.",
    ],
  },
  {
    slug: "context-window",
    name: "Context window checker",
    group: "ai",
    summary: "Compare token counts you enter with the context window and max output published for a model.",
    sends: null,
    steps: [
      "Pick a model and enter an input token count from a tokenizer or an API response.",
      "Enter an output token count if you have one.",
      "The page compares those numbers with the limits stored for that model. It does not invent a combined rule the provider did not state.",
    ],
    paragraphs: [
      "Where OpenAI publishes a maximum input, your input is compared with that number and with the context window. Output is compared with the published max output.",
      "Gemini 4 Carbon and Gemini 4 Neon publish one window for input and output together, so those two are also summed. Gemini 3.8 Flash publishes separate input and output limits.",
      "Claude's overview lists a 1,000,000-token context window and a 128,000-token max output as separate figures. This checker compares your numbers with those figures and does not assume extra headroom.",
    ],
  },
  {
    slug: "prompt-length",
    name: "Prompt length estimator",
    group: "ai",
    summary: "Estimate whether pasted text is inside a model's published context window.",
    sends: null,
    steps: [
      "Paste a prompt and pick a model.",
      "Compare both estimates with the published window. If the larger estimate is under the window, the text is likely to fit. If the smaller estimate is over, it does not fit that window.",
      "When the two estimates disagree, check with the provider's tokenizer before you rely on it.",
    ],
    paragraphs: [
      "The estimates are the same two used by the token counter. They are not the model's tokenizer, so a value between them is uncertain on purpose.",
      "Output you still plan to generate also needs room. The page subtracts nothing for a hidden system prompt you did not paste.",
      "Images, files, and tool definitions are not in the box, so they are not in the estimate.",
    ],
  },
  {
    slug: "my-ip",
    name: "What's my IP",
    group: "privacy",
    summary: "Ask ipwho.is which public IP address it sees, and show the location estimate it returns.",
    sends: "Your browser contacts ipwho.is, which sees the public IP of your connection and returns a location estimate. If that service does not answer, the page asks api.ipify.org for the IP address only and does not invent a city.",
    steps: [
      "Open the tool. The request runs when you press the button, not before.",
      "The IP, country, region, city, network, and time zone are whatever ipwho.is returned.",
      "Treat the city as an estimate from the network address, not as GPS.",
    ],
    paragraphs: [
      "The address is the one seen by ipwho.is. A VPN, a mobile carrier, or a carrier-grade NAT can make it differ from the address on your router.",
      "The map coordinates, when present, come from that response. This page does not add a more precise location.",
      "No account and no cookie are set by UtilityHelm for this lookup.",
    ],
  },
  {
    slug: "password-generator",
    name: "Password generator",
    group: "privacy",
    summary: "Generate a password with crypto.getRandomValues and show the entropy of the set you chose.",
    sends: null,
    steps: [
      "Choose a length and which character sets to include.",
      "Generate. Each character is taken from the selected set with the browser's cryptographic random source.",
      "Copy it into a password manager. This page does not store it.",
    ],
    paragraphs: [
      "The entropy figure is length times the base-2 log of the set size, which holds when every character is chosen independently and uniformly. The optional rule that forces one character from each set makes the real entropy a little lower than that figure.",
      "Ambiguous characters (0, O, o, 1, l, I) can be left out. That shrinks the set and is reflected in the entropy.",
      "Math.random is not used. If the browser has no crypto.getRandomValues, the tool stops.",
    ],
  },
  {
    slug: "password-check",
    name: "Password strength and breach check",
    group: "privacy",
    summary: "Estimate entropy locally and ask Have I Been Pwned whether the hash prefix appears in breached passwords.",
    sends: "The password is hashed with SHA-1 in your browser. Only the first five characters of that hash are sent to api.pwnedpasswords.com. The password is not sent. Cloudflare, which fronts that API, may set a cookie on its own domain.",
    steps: [
      "Type a password. It stays in the form until you clear it.",
      "The strength line is the same entropy estimate as the generator, using the character set that actually appears.",
      "The breach line searches the range response for the rest of the hash. A count is the number HIBP published for that hash.",
    ],
    paragraphs: [
      "This is the Pwned Passwords range API, also called k-anonymity. Many other hashes share your five-character prefix, and the page looks for yours locally. Add-Padding is set so the response includes dummy rows.",
      "A count of zero in this result means that hash was not in the range response. It does not mean the password is a good one, and it does not cover breaches HIBP has not loaded.",
      "A high count means that exact password has been seen. Do not keep using it. The page does not say a password is safe.",
    ],
  },
  {
    slug: "browser-privacy",
    name: "Browser privacy check",
    group: "privacy",
    summary: "List values this page can already read, and optionally show WebRTC host candidates.",
    sends: null,
    steps: [
      "Read the list. It is filled from this browser when the page loads.",
      "Press the WebRTC button if you want host candidates. No STUN server is configured, so the test does not ask a relay for your public IP.",
      "Use the list as a reminder of what a script on a page can see. It is not a tracker score.",
    ],
    paragraphs: [
      "User agent, languages, time zone, screen size, CPU count, and the Do Not Track or Global Privacy Control flags are readable by any page. This one displays them and does not send them.",
      "WebRTC without a STUN server can still reveal a local network address, unless the browser substitutes an mDNS name. If you see a .local name, the browser hid the numeric address in this test.",
      "A canvas hash is included only after you press the button, so a fingerprint is not computed just by opening the page.",
    ],
  },
  {
    slug: "json-formatter",
    name: "JSON formatter and validator",
    group: "developer",
    summary: "Parse JSON and pretty-print or minify it, or show the parser error.",
    sends: null,
    steps: [
      "Paste JSON, or press Load sample to fill the worked example.",
      "Format it with two-space indentation, or minify it to one line. Sorting keys is optional and changes the order.",
      "An error means JSON.parse rejected the text. The message is the engine's message.",
    ],
    paragraphs: [
      "Trailing commas, comments, and single quotes are not valid JSON, so they fail here even if some editors accept them.",
      "Numbers that cannot be represented exactly in IEEE-754 will round-trip the way JavaScript numbers do. The page does not pretend otherwise.",
      "The text stays in the browser.",
    ],
  },
  {
    slug: "base64",
    name: "Base64 encode and decode",
    group: "developer",
    summary: "Encode or decode UTF-8 text as Base64, with an option for the URL-safe alphabet.",
    sends: null,
    steps: [
      "Choose encode or decode.",
      "Paste the text. Encode uses UTF-8 bytes, not the old Latin-1 reading of the string.",
      "URL-safe mode uses - and _ and can decode strings that omit padding.",
    ],
    paragraphs: [
      "Base64 is an encoding, not encryption. Anyone can reverse it.",
      "Decoding ignores ASCII whitespace. Other illegal characters produce an error rather than a partial result.",
      "Large pastes are handled in chunks so the browser's btoa limit is not the first failure.",
    ],
  },
  {
    slug: "url-codec",
    name: "URL encode and decode",
    group: "developer",
    summary: "Encode with encodeURIComponent or encodeURI, and decode percent-encoding.",
    sends: null,
    steps: [
      "Paste the text to encode or the percent-encoded text to decode.",
      "encodeURIComponent escapes characters that would break a query value. encodeURI leaves URL separators alone.",
      "Decode uses decodeURIComponent and reports a URIError instead of returning a broken string.",
    ],
    paragraphs: [
      "Spaces become %20, not +. A form body that uses + for spaces will not round-trip through encodeURIComponent. The decode step treats + as a plus sign.",
      "Already-encoded text encoded a second time will encode the percent signs. Decode once and look at the result before encoding again.",
      "The work stays on this page.",
    ],
  },
  {
    slug: "unix-time",
    name: "Unix timestamp converter",
    group: "developer",
    summary: "Convert Unix timestamps to UTC and local time, and convert a local date to a timestamp.",
    sends: null,
    steps: [
      "The current time is shown from your clock.",
      "Paste a timestamp and choose seconds or milliseconds. A 13-digit number is flagged as looking like milliseconds, and the choice you made is what gets used.",
      "The date field is interpreted in your local time zone, then shown as a Unix timestamp and as UTC.",
    ],
    paragraphs: [
      "Unix time here is seconds or milliseconds since 1970-01-01 00:00:00 UTC, excluding leap seconds, which is what JavaScript's Date uses.",
      "Local labels use your browser's time zone. UTC labels end in Z.",
      "Invalid dates and out-of-range numbers produce an error instead of a rolled-over date.",
    ],
  },
  {
    slug: "regex-tester",
    name: "Regex tester",
    group: "developer",
    summary: "Test a JavaScript regular expression against text, and stop the search if it runs too long.",
    sends: null,
    steps: [
      "Enter a pattern, flags, and the text to search.",
      "Matches are found with the browser's RegExp. The global flag is added so every match can be listed.",
      "A search that is still running after about a second is stopped. That usually means a pattern that backtracks badly.",
    ],
    paragraphs: [
      "This is JavaScript regular expressions, as implemented in your browser. Python, PCRE, and RE2 differ in lookaround, Unicode, and the empty-match rules.",
      "An invalid pattern shows the syntax error. It is not treated as zero matches.",
      "The text is not sent anywhere. Keep huge pastes under about 100,000 characters; longer input is refused so a bad pattern cannot lock the page.",
    ],
  },
  {
    slug: "uuid-generator",
    name: "UUID generator",
    group: "developer",
    summary: "Generate version-4 UUIDs with crypto.randomUUID.",
    sends: null,
    steps: [
      "Choose how many you want, up to 20.",
      "Generate. Each value comes from the browser's UUID function.",
      "Copy one or all of them.",
    ],
    paragraphs: [
      "These are UUID version 4, variant 1, which is the layout crypto.randomUUID produces. They are not time-ordered and not a hash of any input.",
      "There is no fallback to Math.random. If the browser cannot generate a UUID, the tool says so.",
      "Generating a UUID here does not register it anywhere.",
    ],
  },
  {
    slug: "cron-explainer",
    name: "Cron expression explainer",
    group: "developer",
    summary: "Explain a five-field cron expression and list the next run times in your local time zone.",
    sends: null,
    steps: [
      "Paste a five-field expression, or one of the @daily style macros.",
      "Read the field breakdown. Names such as MON and JAN are accepted.",
      "The next eight runs are calculated from your clock, in local time, and also shown in UTC.",
    ],
    paragraphs: [
      "Fields are minute, hour, day of month, month, and day of week. A six-field expression with seconds is rejected rather than silently dropping a field.",
      "When both the day of month and the day of week are restricted, a date matches if either field matches. That is the usual cron behavior. A question mark is read as any, which is how Quartz uses it.",
      "Ranges, lists, and steps are expanded and then matched minute by minute for up to a year. The run list is the authority; the prose describes the same set.",
    ],
  },
  {
    slug: "qr-code",
    name: "QR code generator",
    group: "images",
    summary: "Draw a QR code on a canvas from text you type, then download the PNG.",
    sends: null,
    steps: [
      "Enter the text or URL the code should contain.",
      "Pick an error-correction level. Higher levels survive more damage and fit less text.",
      "Download the PNG. The code is drawn in the browser.",
    ],
    paragraphs: [
      "The image is a normal QR symbol. Scanning it should return exactly the text you entered. Very long text can exceed the capacity of the level you picked, and the library error is shown when that happens.",
      "No QR image is uploaded to a shortening service or a tracking redirect.",
      "Leave a quiet margin. The download includes the margin drawn around the modules.",
    ],
  },
  {
    slug: "image-compressor",
    name: "Image compressor and resizer",
    group: "images",
    summary: "Resize an image and re-encode it with the canvas on this device.",
    sends: null,
    steps: [
      "Choose an image. PNG, JPEG, WebP, and GIF (first frame) are the formats browsers can usually decode.",
      "Set the longest side and, for JPEG or WebP, a quality.",
      "Compare the byte sizes and download the result. The original file is not uploaded.",
    ],
    paragraphs: [
      "PNG output is lossless, so the quality slider does not apply to it. Use JPEG or WebP when you want a smaller lossy file.",
      "GIF animation is not preserved. The canvas has a single frame.",
      "If the browser cannot decode the file, or cannot encode the format you picked, the message says that. A broken image is not offered as a download.",
    ],
  },
  {
    slug: "favicon-generator",
    name: "Favicon generator",
    group: "images",
    summary: "Draw a letter mark or scale an image into common favicon sizes and download the PNGs.",
    sends: null,
    steps: [
      "Type one or two letters, or upload an image.",
      "Pick colors for a letter mark. Uploaded images keep their own pixels and are scaled into each size.",
      "Download the sizes you need. Letter marks can also be saved as an SVG.",
    ],
    paragraphs: [
      "The sizes are 16, 32, 48, 180, 192, and 512 pixels. Those cover browser tabs, apple-touch style icons, and a larger PNG. A site still needs a link tag pointing at the file you upload to it.",
      "Letter marks are drawn at each size so the corners stay sharp. Photographs are scaled with smoothing.",
      "The files are created on this device. Nothing is posted to an icon host.",
    ],
  },
  {
    slug: "social-image",
    name: "Social preview image maker",
    group: "images",
    summary: "Draw a 1200 by 630 image with your title and subtitle, then download the PNG.",
    sends: null,
    steps: [
      "Type a title and a shorter subtitle.",
      "Pick a background and an accent. The default is a black background.",
      "Download the PNG. Put it on your site and point og:image at that file.",
    ],
    paragraphs: [
      "1200 by 630 is a common Open Graph size. Networks still crop, and they will not use this image until it is hosted at a public URL.",
      "The wordmark is optional text drawn on the card. It is not a check that the card meets a network's current rules.",
      "The picture is made with canvas on this page. The title you type is not sent anywhere.",
    ],
  },
];

export function groupById(id: string) {
  return groups.find((group) => group.id === id);
}

export function toolsInGroup(id: GroupId) {
  return tools.filter((tool) => tool.group === id);
}

const extraRelated: Record<string, string[]> = {
  "json-formatter": ["base64", "json-ld", "word-counter"],
  "token-counter": ["prompt-length", "context-window", "api-cost"],
  "context-window": ["token-counter", "prompt-length", "model-prices"],
  "prompt-length": ["token-counter", "context-window", "api-cost"],
  "api-cost": ["model-prices", "token-counter", "context-window"],
  "model-prices": ["api-cost", "context-window", "token-counter"],
  "meta-tags": ["snippet-preview", "link-preview", "social-image"],
  "snippet-preview": ["meta-tags", "link-preview", "word-counter"],
  "link-preview": ["meta-tags", "snippet-preview", "social-image"],
  "json-ld": ["meta-tags", "json-formatter", "snippet-preview"],
};

export function relatedTools(tool: Tool, count = 3) {
  const preferred = (extraRelated[tool.slug] ?? [])
    .map((slug) => tools.find((item) => item.slug === slug))
    .filter((item): item is Tool => item != null);
  const rest = tools.filter((item) => item.group === tool.group && item.slug !== tool.slug && !preferred.includes(item));
  return [...preferred, ...rest].slice(0, count);
}
