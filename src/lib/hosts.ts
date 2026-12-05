const BLOCKED_HOSTS = new Set(["localhost", "localhost.localdomain", "0.0.0.0", "::", "::1"]);

export function parsePublicUrl(raw: string): URL {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error("Enter a URL.");
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new Error("That URL is not valid.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Use an http or https URL.");
  if (url.username || url.password) throw new Error("Remove the username and password from the URL.");
  if (isBlockedHost(url.hostname)) {
    throw new Error("Enter a public hostname. Local and private addresses are not queried.");
  }
  return url;
}

export function parsePublicHost(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error("Enter a hostname.");
  const url = parsePublicUrl(trimmed.includes("://") || trimmed.includes("/") ? trimmed : `https://${trimmed}`);
  const host = url.hostname.replace(/\.$/, "").toLowerCase();
  if (!host.includes(".") && !isIpv4(host)) throw new Error("Enter a full hostname, such as a domain with a dot.");
  if (host.length > 253) throw new Error("That hostname is too long.");
  return host;
}

export function isIpv4(host: string): boolean {
  const match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!match) return false;
  return match.slice(1).every((part) => Number(part) <= 255);
}

export function ipv4ToPtr(ip: string): string {
  if (!isIpv4(ip)) throw new Error("Enter an IPv4 address for a reverse lookup.");
  return `${ip.split(".").reverse().join(".")}.in-addr.arpa`;
}

export function isBlockedHost(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase().replace(/\.$/, "");
  if (!host) return true;
  if (BLOCKED_HOSTS.has(host) || host.endsWith(".localhost") || host.endsWith(".local")) return true;
  if (isIpv4(host)) {
    const [a, b] = host.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (host.includes(":")) {
    const compact = host.split("%")[0];
    if (compact === "::1" || compact === "::") return true;
    if (compact.startsWith("fe80:") || compact.startsWith("fc") || compact.startsWith("fd")) return true;
    return true;
  }
  return false;
}
