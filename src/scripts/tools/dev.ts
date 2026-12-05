import { explainCron, nextRuns, parseCron } from "../../lib/cron";
import { escapeHtml } from "../../lib/format";
import { field, formOf, outOf, renderResult } from "../ui";

export function mount(root: HTMLElement): void {
  const slug = root.dataset.tool;
  const form = formOf(root);
  const out = outOf(root);
  if (slug === "unix-time") startClock(root);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const button = event.submitter instanceof HTMLButtonElement ? event.submitter : form.querySelector("button");
    const op = button instanceof HTMLButtonElement ? button.value : "";
    void renderResult(out, button, async () => {
      if (slug === "json-formatter") return formatJson(form);
      if (slug === "base64") return convertBase64(form);
      if (slug === "url-codec") return convertUrl(form, op);
      if (slug === "unix-time") return convertTime(form, op);
      if (slug === "regex-tester") return testRegex(form);
      if (slug === "uuid-generator") return uuids(form);
      if (slug === "cron-explainer") return explain(form);
      return "";
    });
  });
}

function formatJson(form: HTMLFormElement): string {
  const text = field(form, "text");
  if (!text.trim()) throw new Error("Paste JSON.");
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : "Invalid JSON.");
  }
  if (form.querySelector<HTMLInputElement>('input[name="sort"]')?.checked) value = sortKeys(value);
  const pretty = JSON.stringify(value, null, 2);
  const kind = Array.isArray(value) ? "array" : value === null ? "null" : typeof value;
  return `<p>Valid JSON. Root is ${escapeHtml(kind)}.${form.querySelector<HTMLInputElement>('input[name="sort"]')?.checked ? " Object keys were sorted." : ""}</p><pre class="record" data-json>${escapeHtml(pretty)}</pre><p><button type="button" data-copy="[data-json]">Copy</button></p>`;
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    const entries = Object.keys(value as Record<string, unknown>)
      .sort()
      .map((key) => [key, sortKeys((value as Record<string, unknown>)[key])]);
    return Object.fromEntries(entries);
  }
  return value;
}

function convertBase64(form: HTMLFormElement): string {
  const text = field(form, "text");
  const urlSafe = form.querySelector<HTMLInputElement>('input[name="url"]')?.checked ?? false;
  const mode = field(form, "mode") || "encode";
  const result = mode === "decode" ? decodeBase64(text, urlSafe) : encodeBase64(text, urlSafe);
  return `<p>${mode === "decode" ? "Decoded as UTF-8." : "Encoded from UTF-8."} ${urlSafe ? "URL-safe alphabet." : "Standard alphabet."}</p><pre class="record" data-b64>${escapeHtml(result)}</pre><p><button type="button" data-copy="[data-b64]">Copy</button></p>`;
}

function encodeBase64(text: string, urlSafe: boolean): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  const size = 0x8000;
  for (let index = 0; index < bytes.length; index += size) {
    binary += String.fromCharCode(...bytes.subarray(index, index + size));
  }
  const encoded = btoa(binary);
  return urlSafe ? encoded.replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "") : encoded;
}

function decodeBase64(text: string, urlSafe: boolean): string {
  let source = text.replace(/\s+/g, "");
  if (!source) throw new Error("Paste Base64 text.");
  if (urlSafe) source = source.replaceAll("-", "+").replaceAll("_", "/");
  if (source.length % 4 !== 0) source = source.padEnd(source.length + (4 - (source.length % 4)), "=");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(source)) throw new Error("That text is not Base64.");
  let binary: string;
  try {
    binary = atob(source);
  } catch {
    throw new Error("That text is not Base64.");
  }
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

function convertUrl(form: HTMLFormElement, op: string): string {
  const text = field(form, "text");
  if (op === "decode") {
    try {
      return `<p>decodeURIComponent. Plus signs are left as plus signs.</p><pre class="record" data-url>${escapeHtml(decodeURIComponent(text))}</pre><p><button type="button" data-copy="[data-url]">Copy</button></p>`;
    } catch {
      throw new Error("That text is not valid percent-encoding.");
    }
  }
  const encoded = op === "uri" ? encodeURI(text) : encodeURIComponent(text);
  const label = op === "uri" ? "encodeURI leaves URL separators alone." : "encodeURIComponent escapes characters that would break a query value.";
  return `<p>${label}</p><pre class="record" data-url>${escapeHtml(encoded)}</pre><p><button type="button" data-copy="[data-url]">Copy</button></p>`;
}

function startClock(root: HTMLElement): void {
  const node = root.querySelector<HTMLElement>("[data-now]");
  if (!node) return;
  const tick = () => {
    const now = new Date();
    node.textContent = `Now: ${now.toISOString()} · ${Math.floor(now.getTime() / 1000)} seconds · ${now.getTime()} milliseconds.`;
  };
  tick();
  window.setInterval(tick, 1000);
}

function convertTime(form: HTMLFormElement, op: string): string {
  if (op === "from-date") {
    const value = field(form, "local");
    if (!value) throw new Error("Choose a local date and time.");
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) throw new Error("That date is not valid.");
    return timeCard(date, "Interpreted as your local time zone.");
  }
  const raw = field(form, "stamp").trim();
  if (!/^-?\d+$/.test(raw)) throw new Error("Enter a whole number of seconds or milliseconds.");
  const number = Number(raw);
  if (!Number.isSafeInteger(number)) throw new Error("That number is outside the safe integer range.");
  const unit = field(form, "unit") === "milliseconds" ? "milliseconds" : "seconds";
  const hint = unit === "seconds" && raw.replace("-", "").length >= 13 ? " This looks like milliseconds, and seconds were used because that is what you selected." : "";
  const date = new Date(unit === "seconds" ? number * 1000 : number);
  if (Number.isNaN(date.getTime())) throw new Error("That timestamp is not a valid date.");
  return timeCard(date, `Read as ${unit}.${hint}`);
}

function timeCard(date: Date, note: string): string {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "local";
  return `<p>${escapeHtml(note)}</p><table class="facts-table"><tbody>
    <tr><th>UTC</th><td class="mono">${escapeHtml(date.toISOString())}</td></tr>
    <tr><th>Local (${escapeHtml(zone)})</th><td>${escapeHtml(date.toLocaleString())}</td></tr>
    <tr><th>Seconds</th><td class="mono">${Math.floor(date.getTime() / 1000)}</td></tr>
    <tr><th>Milliseconds</th><td class="mono">${date.getTime()}</td></tr>
  </tbody></table>`;
}

function testRegex(form: HTMLFormElement): Promise<string> {
  const pattern = field(form, "pattern");
  const text = field(form, "text");
  if (!pattern) throw new Error("Enter a pattern.");
  if (text.length > 100_000) throw new Error("Keep the text under 100,000 characters.");
  const flags = ["g", ...["i", "m", "s", "u"].filter((flag) => form.querySelector<HTMLInputElement>(`input[name="flag-${flag}"]`)?.checked)].join("");
  return new Promise((resolve, reject) => {
    const worker = new Worker(URL.createObjectURL(new Blob([workerSource()], { type: "text/javascript" })));
    const timer = window.setTimeout(() => {
      worker.terminate();
      reject(new Error("Stopped: the pattern took too long."));
    }, 1200);
    worker.onmessage = (event: MessageEvent<{ ok: boolean; error?: string; matches?: { index: number; text: string; groups: string[] }[] }>) => {
      window.clearTimeout(timer);
      worker.terminate();
      if (!event.data.ok) {
        reject(new Error(event.data.error || "The pattern failed."));
        return;
      }
      const matches = event.data.matches ?? [];
      const items = matches.slice(0, 100).map((match) => `<li>At ${match.index}: <code>${escapeHtml(match.text)}</code>${match.groups.length ? ` · groups ${escapeHtml(match.groups.join(" | "))}` : ""}</li>`).join("");
      resolve(`<p>JavaScript RegExp with flags <code>${escapeHtml(flags)}</code>. ${matches.length} match${matches.length === 1 ? "" : "es"}${matches.length > 100 ? ", showing the first 100" : ""}.</p>${items ? `<ul>${items}</ul>` : "<p>No matches.</p>"}<p class="small">This is your browser's regular expressions, not PCRE or RE2.</p>`);
    };
    worker.onerror = () => {
      window.clearTimeout(timer);
      worker.terminate();
      reject(new Error("The pattern could not run."));
    };
    worker.postMessage({ pattern, flags, text });
  });
}

function workerSource(): string {
  return `self.onmessage = (event) => {
    const started = Date.now();
    try {
      const expression = new RegExp(event.data.pattern, event.data.flags);
      const matches = [];
      let match;
      while ((match = expression.exec(event.data.text))) {
        matches.push({ index: match.index, text: match[0], groups: match.slice(1).map((item) => item ?? "") });
        if (match[0] === "") expression.lastIndex += 1;
        if (matches.length > 500 || Date.now() - started > 800) {
          self.postMessage({ ok: false, error: "Stopped: the pattern took too long or found too many matches." });
          return;
        }
      }
      self.postMessage({ ok: true, matches });
    } catch (error) {
      self.postMessage({ ok: false, error: error && error.message ? error.message : "Invalid pattern." });
    }
  };`;
}

function uuids(form: HTMLFormElement): string {
  if (!globalThis.crypto?.randomUUID) throw new Error("This browser cannot generate a UUID.");
  const count = Math.min(20, Math.max(1, Number(field(form, "count")) || 1));
  const values = Array.from({ length: count }, () => crypto.randomUUID());
  return `<pre class="record" data-uuid>${escapeHtml(values.join("\n"))}</pre><p><button type="button" data-copy="[data-uuid]">Copy</button></p><p class="small">${count} version-4 UUID${count === 1 ? "" : "s"} from crypto.randomUUID. Nothing was registered.</p>`;
}

function explain(form: HTMLFormElement): string {
  const expr = parseCron(field(form, "expr"));
  const lines = explainCron(expr).map((line) => `<li>${escapeHtml(line)}</li>`).join("");
  const runs = nextRuns(expr, new Date(), 8);
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "local";
  const when = runs
    .map((date) => `<li>${escapeHtml(date.toLocaleString())} <span class="small">${escapeHtml(date.toISOString())}</span></li>`)
    .join("");
  return `<p>Read as <code>${escapeHtml(expr.raw)}</code>.</p><ul>${lines}</ul><h3>Next 8 runs</h3><p class="small">Local time (${escapeHtml(zone)}), then UTC.</p><ul>${when}</ul>`;
}
