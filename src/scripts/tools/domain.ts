import { DNS_STATUS, dohQuery, resolverLabel, txtValue, type DohResponse, type ResolverId } from "../../lib/doh";
import { escapeHtml, integer } from "../../lib/format";
import { ipv4ToPtr, isIpv4, parsePublicHost, parsePublicUrl } from "../../lib/hosts";
import { parseHeaderDump, SECURITY_HEADERS } from "../../lib/httpparse";
import { isDmarc, isSpf, parseDmarc, parseSpf } from "../../lib/mail";
import { fetchPublic, readJson } from "../../lib/net";
import { fetchRdap, viewRdap } from "../../lib/rdap";
import { checked, field, formOf, outOf, renderResult, rows } from "../ui";

const COMMON_SELECTORS = ["google", "selector1", "selector2", "k1", "s1", "s2", "default", "mail"];

export function mount(root: HTMLElement): void {
  const slug = root.dataset.tool;
  const form = formOf(root);
  const out = outOf(root);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const button = event.submitter instanceof HTMLButtonElement ? event.submitter : form.querySelector("button");
    if (slug === "dns-lookup") void renderResult(out, button, () => lookupDns(form));
    if (slug === "rdap-lookup") void renderResult(out, button, () => lookupRdap(form));
    if (slug === "email-auth") void renderResult(out, button, () => lookupMail(form));
    if (slug === "tls-certificate") void renderResult(out, button, () => lookupCert(form));
    if (slug === "http-headers") void renderResult(out, button, () => lookupHeaders(form));
    if (slug === "dnssec-caa") void renderResult(out, button, () => lookupDnssec(form));
  });
}

async function lookupDns(form: HTMLFormElement): Promise<string> {
  const type = field(form, "type") || "A";
  let host = parsePublicHost(field(form, "host"));
  let note = "";
  if (type === "PTR" && isIpv4(host)) {
    const ptr = ipv4ToPtr(host);
    note = `<p>Queried <code>${escapeHtml(ptr)}</code> for ${escapeHtml(host)}.</p>`;
    host = ptr;
  }
  const choice = field(form, "resolver");
  const resolvers: ResolverId[] = choice === "both" ? ["cloudflare", "google"] : [choice === "google" ? "google" : "cloudflare"];
  const blocks = await Promise.all(resolvers.map(async (resolver) => renderDoh(resolver, host, type, await dohQuery(resolver, host, type))));
  return note + blocks.join("");
}

function renderDoh(resolver: ResolverId, host: string, type: string, data: DohResponse): string {
  const status = DNS_STATUS[data.Status] ?? `code ${data.Status}`;
  const answers = data.Answer ?? [];
  const authority = data.Authority ?? [];
  const list = (records: typeof answers) =>
    records.length === 0
      ? "<p>No records in this section.</p>"
      : `<table class="facts-table"><thead><tr><th>Name</th><th>TTL</th><th>Data</th></tr></thead><tbody>${records
          .map((record) => `<tr><td>${escapeHtml(record.name)}</td><td>${integer(record.TTL)}</td><td class="mono">${escapeHtml(txtValue(record.data))}</td></tr>`)
          .join("")}</tbody></table>`;
  return `<article class="result-card"><h3>${escapeHtml(resolverLabel(resolver))}</h3>
    <p>Query <code>${escapeHtml(host)}</code> ${escapeHtml(type)}. Status <strong>${escapeHtml(status)}</strong>. Authenticated data (AD): <strong>${data.AD ? "yes" : "no"}</strong>.</p>
    ${data.Comment ? `<p class="small">${escapeHtml(data.Comment)}</p>` : ""}
    <h3>Answers</h3>${list(answers)}
    ${authority.length ? `<h3>Authority</h3>${list(authority)}` : ""}
  </article>`;
}

async function lookupRdap(form: HTMLFormElement): Promise<string> {
  const host = parsePublicHost(field(form, "host"));
  const { url, data } = await fetchRdap(host);
  const view = viewRdap(data);
  const events = view.events.map((event) => `<li><strong>${escapeHtml(event.action || "event")}</strong> ${escapeHtml(event.date)}</li>`).join("");
  const servers = view.nameservers.map((name) => `<li><code>${escapeHtml(name)}</code></li>`).join("");
  const entities = view.entities.map((entity) => `<li>${escapeHtml(entity.roles)}: ${escapeHtml(entity.name)}</li>`).join("");
  return `${rows([
    ["Name", escapeHtml(view.name || host)],
    ["Unicode name", escapeHtml(view.unicodeName || "not provided")],
    ["Handle", escapeHtml(view.handle || "not provided")],
    ["RDAP URL", `<a href="${escapeHtml(url)}" rel="noopener" target="_blank">${escapeHtml(url)}</a>`],
  ])}
  <h3>Status</h3>${view.statuses.length ? `<ul>${view.statuses.map((status) => `<li>${escapeHtml(status)}</li>`).join("")}</ul>` : "<p>No status values in the response.</p>"}
  <h3>Events</h3>${events ? `<ul>${events}</ul>` : "<p>No events in the response.</p>"}
  <h3>Name servers</h3>${servers ? `<ul>${servers}</ul>` : "<p>No name servers in the response.</p>"}
  <h3>Entities</h3>${entities ? `<ul>${entities}</ul>` : "<p>No entity names were published.</p>"}
  <details><summary>Raw RDAP JSON</summary><pre class="record">${escapeHtml(JSON.stringify(data, null, 2))}</pre></details>`;
}

async function lookupMail(form: HTMLFormElement): Promise<string> {
  const host = parsePublicHost(field(form, "host"));
  const resolver: ResolverId = field(form, "resolver") === "google" ? "google" : "cloudflare";
  const selectors = new Set(
    field(form, "selectors")
      .split(/[\s,]+/)
      .map((item) => item.trim().toLowerCase())
      .filter((item) => /^[a-z0-9._-]+$/.test(item)),
  );
  if (checked(form, "common")) for (const name of COMMON_SELECTORS) selectors.add(name);
  if (selectors.size > 12) throw new Error("Use at most 12 DKIM selectors at a time.");
  const [apex, dmarc] = await Promise.all([
    dohQuery(resolver, host, "TXT"),
    dohQuery(resolver, `_dmarc.${host}`, "TXT"),
  ]);
  const spfRecords = (apex.Answer ?? []).map((record) => txtValue(record.data)).filter(isSpf);
  const dmarcRecords = (dmarc.Answer ?? []).map((record) => txtValue(record.data)).filter(isDmarc);
  const dkim = await Promise.all(
    [...selectors].map(async (selector) => {
      const name = `${selector}._domainkey.${host}`;
      const response = await dohQuery(resolver, name, "TXT");
      const texts = (response.Answer ?? []).map((record) => txtValue(record.data));
      return { selector, name, status: DNS_STATUS[response.Status] ?? String(response.Status), texts };
    }),
  );
  const spfHtml = spfRecords.length
    ? spfRecords.map((record) => {
        const parsed = parseSpf(record);
        return `<article class="result-card"><p class="mono">${escapeHtml(record)}</p><p>Mechanisms that cause a DNS lookup: ${parsed.lookups}. ${parsed.lookups > 10 ? "That is already over the usual limit of 10, and includes are not expanded here, so the real total can be higher." : "Includes are not expanded, so nested lookups are not included in this count."}</p><p>All mechanism: ${escapeHtml(parsed.all ?? "none in this record")}.</p></article>`;
      }).join("")
    : `<p>No TXT record starting with v=spf1 was returned for ${escapeHtml(host)}. Status ${escapeHtml(DNS_STATUS[apex.Status] ?? String(apex.Status))}.</p>`;
  const dmarcHtml = dmarcRecords.length
    ? dmarcRecords.map((record) => {
        const tags = parseDmarc(record);
        const interesting = ["v", "p", "sp", "pct", "adkim", "aspf", "rua", "ruf", "fo"]
          .filter((key) => tags[key])
          .map((key) => `<li><code>${key}</code> = ${escapeHtml(tags[key])}</li>`)
          .join("");
        return `<article class="result-card"><p class="mono">${escapeHtml(record)}</p><ul>${interesting}</ul></article>`;
      }).join("")
    : `<p>No TXT record starting with v=DMARC1 was returned for _dmarc.${escapeHtml(host)}. Status ${escapeHtml(DNS_STATUS[dmarc.Status] ?? String(dmarc.Status))}.</p>`;
  const dkimHtml = dkim.length
    ? dkim.map((row) => `<article class="result-card"><h3>${escapeHtml(row.selector)}</h3><p><code>${escapeHtml(row.name)}</code> · ${escapeHtml(row.status)}</p>${row.texts.length ? row.texts.map((text) => `<pre class="record">${escapeHtml(text)}</pre>`).join("") : "<p>No TXT record at this name.</p>"}</article>`).join("")
    : "<p>No DKIM selector was requested. A missing selector list is not evidence that DKIM is absent.</p>";
  return `<p class="small">Resolver: ${escapeHtml(resolverLabel(resolver))}.</p><h3>SPF</h3>${spfHtml}<h3>DMARC</h3>${dmarcHtml}<h3>DKIM</h3>${dkimHtml}`;
}

type CertResponse = {
  status?: string;
  message?: string;
  certificate?: {
    hostname?: string;
    port?: number;
    issued_to?: string;
    issued_by?: string;
    valid_from?: string;
    valid_to?: string;
    alternate_names?: string[];
    serial_number?: string;
    fingerprint?: string;
    protocol?: string;
  };
};

async function lookupCert(form: HTMLFormElement): Promise<string> {
  const host = parsePublicHost(field(form, "host"));
  const response = await fetchPublic(`https://networkcalc.com/api/security/certificate/${encodeURIComponent(host)}`, {
    headers: { accept: "application/json" },
  });
  const data = await readJson<CertResponse>(response);
  if (data.status !== "OK" || !data.certificate) {
    throw new Error(data.message || `networkcalc did not return a certificate (status ${data.status ?? "unknown"}).`);
  }
  const cert = data.certificate;
  const from = cert.valid_from ? new Date(cert.valid_from) : null;
  const to = cert.valid_to ? new Date(cert.valid_to) : null;
  let life = "The response did not include a validity end.";
  if (to && !Number.isNaN(to.getTime())) {
    const days = Math.floor((to.getTime() - Date.now()) / 86_400_000);
    life = days >= 0 ? `${integer(days)} days until the not-after date, by this device's clock.` : `The not-after date is ${integer(Math.abs(days))} days in the past, by this device's clock.`;
  }
  const names = (cert.alternate_names ?? []).map((name) => `<li><code>${escapeHtml(name)}</code></li>`).join("");
  return `${rows([
    ["Hostname asked", escapeHtml(host)],
    ["Issued to", escapeHtml(cert.issued_to || "not provided")],
    ["Issued by", escapeHtml(cert.issued_by || "not provided")],
    ["Not before", escapeHtml(from && !Number.isNaN(from.getTime()) ? from.toISOString() : "not provided")],
    ["Not after", escapeHtml(to && !Number.isNaN(to.getTime()) ? to.toISOString() : "not provided")],
    ["Serial", `<span class="mono">${escapeHtml(cert.serial_number || "not provided")}</span>`],
    ["Fingerprint", `<span class="mono">${escapeHtml(cert.fingerprint || "not provided")}</span>`],
    ["Protocol", escapeHtml(cert.protocol || "not provided")],
  ])}<p>${escapeHtml(life)}</p><h3>Names on the certificate</h3>${names ? `<ul>${names}</ul>` : "<p>No subject alternative names were in the response.</p>"}<p class="small">These fields are what networkcalc.com reported. This page did not open its own TLS socket.</p>`;
}

async function lookupHeaders(form: HTMLFormElement): Promise<string> {
  const url = parsePublicUrl(field(form, "url"));
  const response = await fetchPublic(`https://api.hackertarget.com/httpheaders/?q=${encodeURIComponent(url.toString())}`);
  if (!response.ok) throw new Error(`The header service returned HTTP ${response.status}.`);
  const body = await response.text();
  const parsed = parseHeaderDump(body);
  if (parsed.error) throw new Error(parsed.error);
  const hops = parsed.hops.map((hop, index) => {
    const location = hop.headers.find((header) => header.name.toLowerCase() === "location");
    const headerRows = hop.headers.map((header) => `<tr><th>${escapeHtml(header.name)}</th><td class="mono">${escapeHtml(header.value)}</td></tr>`).join("");
    return `<article class="hop"><h3>Hop ${index + 1}: ${escapeHtml(hop.statusLine)}</h3>${location ? `<p>Location: <code>${escapeHtml(location.value)}</code></p>` : ""}<table class="facts-table"><tbody>${headerRows}</tbody></table></article>`;
  }).join("");
  const last = parsed.hops[parsed.hops.length - 1];
  const present = new Set(last.headers.map((header) => header.name.toLowerCase()));
  const checklist = SECURITY_HEADERS.map((name) => `<li>${escapeHtml(name)}: <strong>${present.has(name) ? "present on the final response" : "not in the final response"}</strong></li>`).join("");
  return `<p>${parsed.hops.length === 1 ? "One response was returned. No earlier redirect hop was included." : `${parsed.hops.length} response blocks were returned.`}</p>${hops}<h3>Common headers on the final response</h3><ul>${checklist}</ul><p class="small">Presence is not a security grade. The list is only what was in the last block.</p>`;
}

async function lookupDnssec(form: HTMLFormElement): Promise<string> {
  const host = parsePublicHost(field(form, "host"));
  const resolver: ResolverId = field(form, "resolver") === "google" ? "google" : "cloudflare";
  const types = ["DS", "DNSKEY", "CAA"] as const;
  const results = await Promise.all(types.map(async (type) => ({ type, data: await dohQuery(resolver, host, type) })));
  const blocks = results.map(({ type, data }) => {
    const records = data.Answer ?? [];
    const status = DNS_STATUS[data.Status] ?? String(data.Status);
    const body = records.length
      ? `<ul>${records.map((record) => `<li class="mono">${escapeHtml(txtValue(record.data))} <span class="small">TTL ${integer(record.TTL)}</span></li>`).join("")}</ul>`
      : "<p>No answer records.</p>";
    return `<article class="result-card"><h3>${type}</h3><p>Status ${escapeHtml(status)}. AD flag: <strong>${data.AD ? "yes" : "no"}</strong>.</p>${body}</article>`;
  }).join("");
  return `<p class="small">Resolver: ${escapeHtml(resolverLabel(resolver))}. An empty section means this resolver returned no records of that type. It is not a worldwide uptime result.</p>${blocks}`;
}
