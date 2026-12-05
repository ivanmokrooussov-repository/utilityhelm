export type HeaderHop = {
  statusLine: string;
  code: number | null;
  headers: { name: string; value: string }[];
};

export function parseHeaderDump(body: string): { error: string | null; hops: HeaderHop[] } {
  const trimmed = body.trim();
  if (!trimmed) return { error: "The header service returned an empty body.", hops: [] };
  if (!trimmed.startsWith("HTTP/")) return { error: trimmed, hops: [] };
  const lines = trimmed.split(/\r?\n/);
  const hops: HeaderHop[] = [];
  let current: HeaderHop | null = null;
  for (const line of lines) {
    if (/^HTTP\/\d/i.test(line)) {
      if (current) hops.push(current);
      const codeMatch = line.match(/^HTTP\/\d(?:\.\d)?\s+(\d{3})/);
      current = { statusLine: line.trim(), code: codeMatch ? Number(codeMatch[1]) : null, headers: [] };
      continue;
    }
    if (!current || !line.trim()) continue;
    const split = line.indexOf(":");
    if (split === -1) continue;
    current.headers.push({ name: line.slice(0, split).trim(), value: line.slice(split + 1).trim() });
  }
  if (current) hops.push(current);
  return { error: null, hops };
}

export const SECURITY_HEADERS = [
  "strict-transport-security",
  "content-security-policy",
  "x-frame-options",
  "x-content-type-options",
  "referrer-policy",
  "permissions-policy",
];
