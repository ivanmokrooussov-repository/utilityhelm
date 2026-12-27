# UtilityHelm

UtilityHelm is a static site of small utilities that run in the browser: DNS and registration lookups, SEO previews, AI API prices, password tools, and everyday developer helpers. After you build it, the site is a folder of plain files. There is no server to run and no accounts. This site uses Cloudflare Web Analytics, which sets no cookies and does not track you across sites.

The public address is set to [https://utility.helmhubtools.com](https://utility.helmhubtools.com). The site is not live until it is published. Nothing in this repository deploys it.

The link-preview image is `public/og-sun-v1.png`. Every page points `og:image` and `twitter:image` at `https://utility.helmhubtools.com/og-sun-v1.png`.

## The tools

Each tool is its own page. The tool is at the top. A short explanation is under it. If a tool has to ask a public service, the page says what is sent. If that service fails, the page shows the error. It does not invent a result.

Domain and DNS

- DNS lookup, through Cloudflare or Google DNS-over-HTTPS
- WHOIS / RDAP lookup, from the registry server in IANA's bootstrap file
- Email authentication checker (SPF, DMARC, and DKIM for the selectors you name)
- SSL/TLS certificate info, from the certificate networkcalc.com receives
- HTTP header and redirect checker, from the hops HackerTarget returns
- DNSSEC and CAA checker

There is no "is this website down" tool. A browser cannot tell a CORS failure or a blocked request from an outage, and the header API's error text is the same for a rejected query as for some names that do not resolve. The DNSSEC and CAA checker is in that slot instead.

SEO

- Link preview checker (Open Graph and Twitter tags in the HTML)
- Meta tag generator
- Search snippet preview
- Robots.txt and sitemap checker
- Structured data generator
- Word and keyword counter

AI

- AI API cost calculator
- Model price comparison
- Token counter
- Context window checker
- Prompt length estimator

Prices and context windows live in `src/data/models.ts`. Each row has the page it came from and the day it was checked. The calculator uses the Standard or paid text rate. It does not add batch, fast, regional, or cache-write prices. Token counts you type are yours. The token and prompt tools estimate. They are not a provider's tokenizer.

Privacy and security

- What's my IP, from ipwho.is
- Password generator (`crypto.getRandomValues`)
- Password strength and breach check (Have I Been Pwned range API; the password is not sent)
- Browser privacy check

Developer helpers

- JSON formatter and validator
- Base64 encode and decode
- URL encode and decode
- Unix timestamp converter
- Regex tester
- UUID generator
- Cron expression explainer

Images and sharing

- QR code generator
- Image compressor and resizer
- Favicon generator
- Social preview image maker

Image tools stay on the device. They do not upload the file.

## Add an affiliate URL

Once a program approves you, the tracking URL goes only in `affiliateLinks` in `src/config.ts`. A null or blank value draws no button.

```ts
export const affiliateLinks: Record<string, string | null> = {
  "dns-lookup": null,
  "ai-starter-pack": "https://mokrooussov.gumroad.com/l/onkodbc",
};
```

The visit link then uses that URL, shows an "affiliate" label, and sets `rel="sponsored noopener"`. Slots that are null stay invisible. Do not put a tracking URL in a page or a data file.

`ai-starter-pack` is the starter pack linked from the AI tools. `mangools` and `seranking` are the SEO recommendations. `namecheap` is the domain registrar recommendation. `nordpass` is the password manager recommendation. The other slots are null.

## The folders

- `src/pages` — the home page, each tool, each group, and the short pages (about, privacy, affiliate disclosure).
- `src/components` — the header, the footer, and the tool frame.
- `src/lib` — parsing and the rules the tools share.
- `src/data/models.ts` — AI prices and context windows, with source URLs and the checked date.
- `src/scripts` — the browser code for each tool.
- `src/config.ts` — the site name, the public address, the contact link, related sites, and `affiliateLinks`.
- `public` — the icon, `og-sun-v1.png`, `robots.txt`, and the extra response headers.

`src/layouts` is the frame around every page. `src/styles` is how the site looks.

## Build

You need Node.js 22.

```bash
npm install
npm test
npm run build
```

The finished site is the `dist` folder. Open it locally with:

```bash
npm run preview
```

`npm run dev` is only for editing on your own computer.

## Cloudflare Pages

The public address in the config is [https://utility.helmhubtools.com](https://utility.helmhubtools.com). The site is not live until it is published.

Publishing, when that happens, matches IndexHelm: Cloudflare Pages by **Direct Upload** of the `dist` folder. The project is not Git-connected. Cloudflare does not build this site from GitHub. You build on your computer and upload the result.

1. Install Node.js 22.
2. In this folder, run `npm install`, then `npm run build`.
3. In the Cloudflare dashboard, open the Pages project and upload the **contents** of the `dist` folder (Direct Upload).
4. Leave environment variables empty. The site does not use any.
5. Cloudflare Web Analytics is already in `src/layouts/Base.astro`. It sets no cookies and does not track visitors across sites. Do not paste a second snippet.

There is no build command and no output-directory setting on Cloudflare's side when you use Direct Upload. The output directory matters only on your computer: it is `dist`.

If you later connect the Git repository instead of uploading by hand, the settings are:

- Build command: `npm run build`
- Build output directory: `dist`
- Node.js version: 22 (also recorded in `.node-version`)

The public address is set in two places. If you use a different domain, change both, then build and upload again:

- `site` in `astro.config.mjs`
- `siteUrl` in `src/config.ts`

The social image URL in `src/layouts/Base.astro` is the full `https://utility.helmhubtools.com/og-sun-v1.png` address. Change that too if the domain changes.

Contact already points at `https://mokrooussov.gumroad.com`. Change `contactUrl` in `src/config.ts` if that address changes.
