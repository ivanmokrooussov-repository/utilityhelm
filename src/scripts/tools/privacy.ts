import { escapeHtml } from "../../lib/format";
import { fetchPublic } from "../../lib/net";
import { checked, field, formOf, outOf, renderResult, rows } from "../ui";

const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.?";
const AMBIGUOUS = new Set(["0", "O", "o", "1", "l", "I"]);

export function mount(root: HTMLElement): void {
  const slug = root.dataset.tool;
  const form = formOf(root);
  const out = outOf(root);
  if (slug === "browser-privacy") {
    out.innerHTML = `${browserFacts()}<div data-extra></div>`;
    const extra = () => out.querySelector<HTMLElement>("[data-extra]");
    form.querySelector<HTMLButtonElement>("[data-webrtc]")?.addEventListener("click", () => {
      const slot = extra();
      if (slot) void renderResult(slot, form.querySelector("[data-webrtc]"), () => webrtc());
    });
    form.querySelector<HTMLButtonElement>("[data-canvas]")?.addEventListener("click", () => {
      const slot = extra();
      if (!slot) return;
      const hash = canvasHash();
      slot.innerHTML = `<h3>Canvas</h3><p class="mono">${escapeHtml(hash)}</p><p class="small">A short hash of a small drawing, computed here. A site could compute the same kind of hash. This one was not sent.</p>`;
    });
    return;
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const button = event.submitter instanceof HTMLButtonElement ? event.submitter : form.querySelector("button");
    if (slug === "my-ip") void renderResult(out, button, () => ip());
    if (slug === "password-generator") void renderResult(out, button, async () => password(form));
    if (slug === "password-check") void renderResult(out, button, () => breach(form));
  });
  if (slug === "password-check") {
    form.querySelector<HTMLButtonElement>("[data-reveal]")?.addEventListener("click", () => {
      const input = form.querySelector<HTMLInputElement>('input[name="password"]');
      const button = form.querySelector<HTMLButtonElement>("[data-reveal]");
      if (!input || !button) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      button.textContent = show ? "Hide password" : "Show password";
    });
  }
}

async function ip(): Promise<string> {
  const response = await fetchPublic("https://ipwho.is/");
  if (!response.ok) return ipOnly(`ipwho.is returned HTTP ${response.status}, so no location estimate is shown.`);
  const data = (await response.json()) as Record<string, unknown>;
  if (data.success === false) {
    return ipOnly(typeof data.message === "string" ? data.message : "ipwho.is did not return a location.");
  }
  const connection = data.connection && typeof data.connection === "object" ? (data.connection as Record<string, unknown>) : {};
  const timezone = data.timezone && typeof data.timezone === "object" ? (data.timezone as Record<string, unknown>) : {};
  const text = (value: unknown) => (value == null || value === "" ? "not in the response" : escapeHtml(String(value)));
  return `${rows([
    ["IP address", `<strong class="mono">${text(data.ip)}</strong>`],
    ["Type", text(data.type)],
    ["Country", text(data.country)],
    ["Region", text(data.region)],
    ["City", text(data.city)],
    ["Latitude", text(data.latitude)],
    ["Longitude", text(data.longitude)],
    ["Time zone", text(timezone.id)],
    ["ISP", text(connection.isp)],
    ["ASN", text(connection.asn)],
    ["Organization", text(connection.org)],
  ])}<p class="small">The city and coordinates are ipwho.is's estimate from the network address, not GPS. Reported by ipwho.is.</p>`;
}

async function ipOnly(reason: string): Promise<string> {
  const response = await fetchPublic("https://api.ipify.org?format=json");
  if (!response.ok) throw new Error(`${reason} The address service also returned HTTP ${response.status}.`);
  const data = (await response.json()) as { ip?: string };
  if (!data.ip) throw new Error(`${reason} The address service did not return an IP.`);
  return `${rows([["IP address", `<strong class="mono">${escapeHtml(data.ip)}</strong>`]])}<p class="small">${escapeHtml(reason)} The address is the one api.ipify.org saw. No city was added.</p>`;
}

function password(form: HTMLFormElement): string {
  const length = Number(field(form, "length"));
  if (!Number.isInteger(length) || length < 4 || length > 128) throw new Error("Use a length from 4 to 128.");
  const sets: string[][] = [];
  if (checked(form, "lower")) sets.push(filterSet(LOWER, checked(form, "ambiguous")));
  if (checked(form, "upper")) sets.push(filterSet(UPPER, checked(form, "ambiguous")));
  if (checked(form, "digits")) sets.push(filterSet(DIGITS, checked(form, "ambiguous")));
  if (checked(form, "symbols")) sets.push(filterSet(SYMBOLS, checked(form, "ambiguous")));
  const alphabet = sets.join("");
  if (!alphabet) throw new Error("Choose at least one character set.");
  if (checked(form, "each") && length < sets.length) throw new Error("Length is shorter than the number of selected sets.");
  const chars: string[] = [];
  if (checked(form, "each")) {
    for (const set of sets) chars.push(set[randomIndex(set.length)]);
  }
  while (chars.length < length) chars.push(alphabet[randomIndex(alphabet.length)]);
  const value = shuffle(chars).join("");
  const bits = length * Math.log2(alphabet.length);
  const inputType = checked(form, "hide") ? "password" : "text";
  return `<label>Password <input data-secret value="${escapeHtml(value)}" type="${inputType}" readonly /></label>
    <p><button type="button" data-copy="[data-secret]">Copy</button></p>
    <p>About ${bits.toFixed(1)} bits if every character is chosen independently from the ${alphabet.length} character set. ${checked(form, "each") ? "The at-least-one rule makes the real entropy a little lower than that." : "The at-least-one rule is off, so that figure matches the way the characters were drawn."}</p>`;
}

async function breach(form: HTMLFormElement): Promise<string> {
  const password = field(form, "password");
  if (!password) throw new Error("Enter a password.");
  const bits = entropyOf(password);
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(password));
  const hex = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
  const prefix = hex.slice(0, 5);
  const suffix = hex.slice(5);
  const response = await fetchPublic(`https://api.pwnedpasswords.com/range/${prefix}`, {
    headers: { "Add-Padding": "true" },
  });
  if (!response.ok) throw new Error(`Have I Been Pwned returned HTTP ${response.status}.`);
  let count = 0;
  let found = false;
  for (const line of (await response.text()).split(/\r?\n/)) {
    const [rowSuffix, rowCount] = line.trim().split(":");
    if (rowSuffix?.toUpperCase() === suffix) {
      found = true;
      count = Number(rowCount) || 0;
      break;
    }
  }
  const breach = found && count > 0
    ? `This password's hash appears ${count.toLocaleString("en-US")} times in the Pwned Passwords range that came back. Do not keep using it.`
    : "That hash was not in the range response. This is not a promise that the password is a good one, and it does not cover every breach.";
  return `<p>${escapeHtml(breach)}</p><p>From the characters that appear, a uniform draw would be about ${bits.toFixed(1)} bits. Length is ${password.length}. ${password.length < 12 ? "Short passwords are easier to guess even when the mix looks varied." : ""}</p><p class="small">Only the first five characters of the SHA-1 hash were sent. The rest was compared on this page. The password was not sent.</p>`;
}

function entropyOf(password: string): number {
  let size = 0;
  if (/[a-z]/.test(password)) size += 26;
  if (/[A-Z]/.test(password)) size += 26;
  if (/\d/.test(password)) size += 10;
  if (/[^A-Za-z0-9]/.test(password)) size += SYMBOLS.length;
  if (size === 0) return 0;
  return password.length * Math.log2(size);
}

function filterSet(source: string, dropAmbiguous: boolean): string {
  const value = dropAmbiguous ? [...source].filter((char) => !AMBIGUOUS.has(char)).join("") : source;
  if (!value) throw new Error("A selected set became empty after removing ambiguous characters.");
  return value;
}

function randomIndex(limit: number): number {
  if (!globalThis.crypto?.getRandomValues) throw new Error("This browser has no crypto.getRandomValues, so a password was not generated.");
  const max = 256 - (256 % limit);
  const buffer = new Uint8Array(1);
  while (true) {
    crypto.getRandomValues(buffer);
    if (buffer[0] < max) return buffer[0] % limit;
  }
}

function shuffle(chars: string[]): string[] {
  const copy = [...chars];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = randomIndex(index + 1);
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

function browserFacts(): string {
  const nav = navigator as Navigator & { deviceMemory?: number; globalPrivacyControl?: boolean };
  const pairs: [string, string][] = [
    ["User agent", escapeHtml(nav.userAgent || "not set")],
    ["Languages", escapeHtml(nav.languages?.join(", ") || nav.language || "not set")],
    ["Time zone", escapeHtml(Intl.DateTimeFormat().resolvedOptions().timeZone || "not set")],
    ["Cookies enabled", nav.cookieEnabled ? "yes, according to the browser" : "no, according to the browser"],
    ["Do Not Track", escapeHtml(nav.doNotTrack || "not set")],
    ["Global Privacy Control", nav.globalPrivacyControl ? "on" : "not reported by this browser"],
    ["Screen", `${screen.width} × ${screen.height}, ${screen.colorDepth}-bit`],
    ["Device pixel ratio", String(window.devicePixelRatio)],
    ["Hardware concurrency", nav.hardwareConcurrency ? String(nav.hardwareConcurrency) : "not reported"],
    ["Device memory (GB)", nav.deviceMemory ? String(nav.deviceMemory) : "not reported"],
    ["Platform", escapeHtml(nav.platform || "not set")],
    ["WebDriver flag", nav.webdriver ? "true" : "false"],
    ["Secure context", window.isSecureContext ? "yes" : "no"],
  ];
  return `${rows(pairs)}<p class="small">A script on any page can read these. This page lists them and does not send them. The buttons below run only when you press them.</p>`;
}

function canvasHash(): string {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 48;
  const context = canvas.getContext("2d");
  if (!context) return "This browser did not provide a canvas.";
  context.fillStyle = "#0b1f33";
  context.fillRect(0, 0, 240, 48);
  context.fillStyle = "#5eead4";
  context.font = "16px sans-serif";
  context.fillText("UtilityHelm", 12, 30);
  const data = context.getImageData(0, 0, 8, 8).data;
  let hash = 2166136261;
  for (const byte of data) {
    hash ^= byte;
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

async function webrtc(): Promise<string> {
  if (!("RTCPeerConnection" in window)) return "<p>This browser has no RTCPeerConnection.</p>";
  const pc = new RTCPeerConnection({ iceServers: [] });
  const found = new Set<string>();
  try {
    pc.createDataChannel("utilityhelm");
    pc.onicecandidate = (event) => {
      if (event.candidate?.candidate) found.add(event.candidate.candidate);
    };
    await pc.setLocalDescription(await pc.createOffer());
    await new Promise((resolve) => setTimeout(resolve, 1200));
  } finally {
    pc.close();
  }
  if (found.size === 0) {
    return "<p>No host candidate appeared in this test. No STUN server was used, so a public IP was not requested from a relay.</p>";
  }
  const items = [...found].map((line) => `<li class="mono">${escapeHtml(line)}</li>`).join("");
  const hidden = [...found].some((line) => line.includes(".local"));
  return `<p>Host candidates from a connection with no STUN server:</p><ul>${items}</ul><p class="small">${hidden ? "A .local name means the browser substituted an mDNS name for a numeric local address in this test." : "A numeric address here is one the browser put in a host candidate. It was not sent to a STUN server by this test."}</p>`;
}
